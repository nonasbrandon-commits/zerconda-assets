import { Matrix3, Vector3, MathUtils } from "three";

const { smoothstep } = MathUtils;
const COMPONENTS = ["getX","getY","getZ","getW"];
const MAXIMUM_TRIM = .022;
const SKIN_CLEARANCE = .009;
const FOREARM_LENGTH_SCALE = .925;

// CC0 MakeHuman Original surface, as shaped by the supplied Dionysus URL.
// Sections store progress, sagittal diameter, outward diameter, and their
// centers in millimeters. Use the settled pose for the elbow cut, where a
// bend in the project's bind pose would overlap the adjacent arm section.
const CREATOR_HEIGHT = 1728.02;
const CREATOR_UPPER_ARM = [
 [.25,98.6,93.2,-8.7,44.2], [.3,99,92.3,-7.4,44], [.4,100.4,89.5,-3.1,44.4],
 [.5,100.7,86.4,.4,45.2], [.6,99.5,84.6,3,45.1], [.7,92.6,83.3,6.6,44.1],
 [.8,81.3,80,10.6,45.1], [.9,79.9,80,15.1,45.5], [1,81.5,80,20.6,46.4],
];
const CREATOR_FOREARM = [
 [0,82.8,80,21.4,46.7], [.1,78,80.4,18.7,47], [.2,76.5,79,18.4,47],
 [.3,73.8,75.8,17.8,47], [.4,69.2,70.7,16.6,48], [.5,64.6,65,16.6,49.5],
 [.6,60.8,59.1,17.1,51.3], [.7,56.3,52,18.7,52.8], [.8,53.6,46.2,20.6,53.8],
 [.9,51.8,41.8,22.7,55], [1,51,38,23.9,55.1], [1.1,51,38,23.9,55.1],
];

function armSegment(mesh, side, start, end, fromWorld) {
 const shoulder = mesh.skeleton.getBoneByName("Bip01_" + side + "_" + start);
 const elbow = mesh.skeleton.getBoneByName("Bip01_" + side + "_" + end);
 if (!shoulder || !elbow) return null;

 const origin = shoulder.getWorldPosition(new Vector3()).applyMatrix4(fromWorld);
 const direction = elbow.getWorldPosition(new Vector3()).applyMatrix4(fromWorld).sub(origin);
 const length = direction.length();
 if (length < .1) return null;

 direction.divideScalar(length);
 const rear = new Vector3(0, 0, -1).addScaledVector(direction, direction.z).normalize();
 return {
  joint:mesh.skeleton.bones.indexOf(shoulder), origin, direction, length, rear,
  lateral:direction.clone().cross(rear).normalize(), cloth:[], skin:[],
 };
}

function gatherSamples(mesh, arms, geometry, toRoot, isCloth) {
 const {position,skinIndex,skinWeight} = geometry.attributes;
 const posed = new Vector3();
 const relative = new Vector3();
 for (let vertex = 0; vertex < position.count; vertex++) {
  for (const arm of arms) {
   let weight = 0;
   for (const component of COMPONENTS) {
    if (skinIndex[component](vertex) === arm.joint)weight += skinWeight[component](vertex);
   }
   if (weight < .35) continue;
   mesh.getVertexPosition(vertex, posed).applyMatrix4(toRoot);
   relative.copy(posed).sub(arm.origin);
   const along = relative.dot(arm.direction)/arm.length;
   if (along <= .12 || along >= .98) continue;
   const rear = relative.dot(arm.rear);
   const lateral = relative.dot(arm.lateral);
   const cloth=isCloth(vertex);
   const points=cloth?arm.cloth:arm.skin;
   points.push({vertex,weight,along,rear,lateral,cloth});
  }
 }
}

function sleeveTrim(sample, arm) {
 // Fade out around the shoulder, the cuff, and each side of the sleeve.
 const longitudinal = smoothstep(sample.along, .16, .44) * (1 - smoothstep(sample.along, .68, .90));
 const posterior = smoothstep(sample.rear, .045, .095);
 const weighted = smoothstep(sample.weight, .35, .78);
 if (longitudinal*posterior*weighted === 0) return 0;

 // Preserve the original fabric edge next to visible skin and leave clearance.
 let distanceSquared = Infinity;
 let limit = .1;
 for (const skin of arm.skin) {
  const across = Math.abs(sample.lateral-skin.lateral);
  const height = Math.abs(sample.along-skin.along)*arm.length;
  if (height > .035 || across > .04) continue;
  const depth = sample.rear-skin.rear;
  distanceSquared = Math.min(distanceSquared, across*across+height*height+depth*depth);
  if (height < .027 && across < .018)limit = Math.max(limit, skin.rear+SKIN_CLEARANCE);
 }
 const edge = smoothstep(Math.sqrt(distanceSquared), .006, .023);
 return Math.min(Math.max(0, sample.rear-limit), MAXIMUM_TRIM*longitudinal*posterior*weighted*edge);
}

function shapeUpperArmContour(sample, arm, delta) {
 if(sample.cloth)return delta.copy(arm.rear).multiplyScalar(-sleeveTrim(sample,arm));
 const volume=smoothstep(sample.along,.37,.61)*(1-smoothstep(sample.along,.76,.97));
 const weight=smoothstep(sample.weight,.35,.73);
 const depth=sample.rear>=0 ? .185 : .105;
 return delta.copy(arm.rear).multiplyScalar(-sample.rear*depth*volume*weight)
  .addScaledVector(arm.lateral,-sample.lateral*.075*volume*weight);
}

function updateNormals(geometry, changed) {
 const original = geometry.attributes.normal?.clone();
 geometry.computeVertexNormals();
 if (!original) return;

 const normals = geometry.attributes.normal;
 const affected = new Set(changed);
 const {index} = geometry;
 const count = index?.count ?? normals.count;
 for (let triangle = 0; triangle < count; triangle += 3) {
  const a = index ? index.getX(triangle) : triangle;
  const b = index ? index.getX(triangle+1) : triangle+1;
  const c = index ? index.getX(triangle+2) : triangle+2;
  if (changed.has(a) || changed.has(b) || changed.has(c)) {
   affected.add(a); affected.add(b); affected.add(c);
  }
 }
 const before=new Vector3(), after=new Vector3();
 for (let vertex = 0; vertex < normals.count; vertex++) {
  before.fromBufferAttribute(original,vertex);
  if(affected.has(vertex)){
   after.fromBufferAttribute(normals,vertex);
   before.lerp(after,changed.has(vertex)?.70:.33).normalize();
  }
  normals.setXYZ(vertex,before.x,before.y,before.z);
 }
 normals.needsUpdate = true;
}

function restVertexShift(mesh, toRoot) {
 const rest=new Vector3(), origin=new Vector3();
 const x=new Vector3(), y=new Vector3(), z=new Vector3();
 const basis=new Matrix3();
 return (position,vertex,delta)=>{
  rest.fromBufferAttribute(position,vertex);
  mesh.applyBoneTransform(vertex,origin.copy(rest)).applyMatrix4(toRoot);
  mesh.applyBoneTransform(vertex,x.copy(rest).setX(rest.x+1)).applyMatrix4(toRoot).sub(origin);
  mesh.applyBoneTransform(vertex,y.copy(rest).setY(rest.y+1)).applyMatrix4(toRoot).sub(origin);
  mesh.applyBoneTransform(vertex,z.copy(rest).setZ(rest.z+1)).applyMatrix4(toRoot).sub(origin);
  basis.set(x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z);
  if(Math.abs(basis.determinant())<1e-12)return false;
  rest.add(delta.applyMatrix3(basis.invert()));
  position.setXYZ(vertex,rest.x,rest.y,rest.z);
  return true;
 };
}

export function fitStarterRearSleeves(root, mesh, isCloth) {
 if (!mesh?.isSkinnedMesh || !mesh.userData.clothingFit?.sleeves || mesh.userData.starterRearSleeves) return;
 const source = mesh.geometry;
 if (!source.attributes.skinIndex || !source.attributes.skinWeight || !source.attributes.uv || !isCloth) return;

 root.updateWorldMatrix(true, true);
 mesh.skeleton.update();
 const fromWorld = root.matrixWorld.clone().invert();
 const toRoot = fromWorld.clone().multiply(mesh.matrixWorld);
 const sides=["L","R"];
 const upperArms=sides.map(side=>armSegment(mesh,side,"UpperArm","Forearm",fromWorld)).filter(Boolean);
 const uv = source.attributes.uv;
 gatherSamples(mesh, upperArms, source, toRoot, vertex => isCloth(uv.getX(vertex), uv.getY(vertex)));

 const geometry = source.clone();
 const position = geometry.attributes.position;
 const transformed = new Set();
 const delta=new Vector3();
 const shiftVertex=restVertexShift(mesh,toRoot);
 for (const arm of upperArms) {
  for (const sample of [...arm.cloth,...arm.skin]) {
   shapeUpperArmContour(sample,arm,delta);
   if (delta.lengthSq() < .00025**2) continue;
   // Transform the desired posed correction back into the vertex's skinned rest space.
   if(shiftVertex(position,sample.vertex,delta))transformed.add(sample.vertex);
  }
 }

 if (!transformed.size) {
  geometry.dispose();
  return;
 }
 position.needsUpdate = true;
 updateNormals(geometry, transformed);
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 mesh.geometry = geometry;
 mesh.userData.starterRearSleeves = true;
}

function shortenForearmSurface(mesh, forearm, wrist, fromWorld, origin, direction, length) {
 const toRoot=fromWorld.clone().multiply(mesh.matrixWorld);
 const shiftVertex=restVertexShift(mesh,toRoot);
 const forearmIndex=mesh.skeleton.bones.indexOf(forearm);
 const wristIndices=new Set();
 wrist.traverse(bone=>{
  const index=mesh.skeleton.bones.indexOf(bone);
  if(index>=0)wristIndices.add(index);
 });
 const geometry=mesh.geometry;
 const {position,skinIndex,skinWeight}=geometry.attributes;
 const point=new Vector3(), delta=new Vector3();
 const changed=new Set();
 const reduction=length*(1-FOREARM_LENGTH_SCALE);
 mesh.skeleton.update();
 for(let vertex=0;vertex<position.count;vertex++){
  let forearmWeight=0, wristWeight=0;
  for(const component of COMPONENTS){
   const index=skinIndex[component](vertex);
   const weight=skinWeight[component](vertex);
   if(index===forearmIndex)forearmWeight+=weight;
   if(wristIndices.has(index))wristWeight+=weight;
  }
  if(forearmWeight<.001 && wristWeight<.001)continue;
  mesh.getVertexPosition(vertex,point).applyMatrix4(toRoot).sub(origin);
  // The wrist and graft move together below the last part of the taper.
  const progress=MathUtils.smootherstep(point.dot(direction)/length,0,1);
  const coverage=smoothstep(forearmWeight+wristWeight,.12,.89);
  const restShift=progress*coverage-wristWeight;
  if(Math.abs(restShift)<.001)continue;
  delta.copy(direction).multiplyScalar(-reduction*restShift);
  if(shiftVertex(position,vertex,delta))changed.add(vertex);
 }
 if(!changed.size)return;
 position.needsUpdate=true;
 updateNormals(geometry,changed);
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
}

// Use the same taper across both surfaces so the graft and scanned arm meet at
// the wrist with an identical correction. The elbow and wrist joint itself
// remain unmodified, with continuous falloff on both sides of the muscle.
function taperForearmSurface(mesh, forearm, wrist, fromWorld, origin, direction, length, side) {
 const toRoot=fromWorld.clone().multiply(mesh.matrixWorld);
 const shift=restVertexShift(mesh,toRoot);
 const forearmIndex=mesh.skeleton.bones.indexOf(forearm);
 if(forearmIndex<0)return;
 const wristIndex=mesh.skeleton.bones.indexOf(wrist);
 const posterior=new Vector3(0,0,-1).addScaledVector(direction,direction.z).normalize();
 const width=new Vector3().crossVectors(direction,posterior).normalize();
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 const point=new Vector3(), delta=new Vector3();
 const changed=new Set();
 mesh.skeleton.update();
 for(let vertex=0;vertex<position.count;vertex++){
  let blend=0, wristBlend=0;
  for(const component of COMPONENTS){
   const index=skinIndex[component](vertex);
   const weight=skinWeight[component](vertex);
   if(index===forearmIndex)blend+=weight;
   if(index===wristIndex)wristBlend+=weight;
  }
  if(blend+wristBlend<.12)continue;
  mesh.getVertexPosition(vertex,point).applyMatrix4(toRoot).sub(origin);
  const t=point.dot(direction)/length;
  const coverage=smoothstep(blend,.12,.48);
  const base=smoothstep(t,.04,.18)*(1-smoothstep(t,.65,1.00));
  const muscle=smoothstep(t,.025,.37)*(1-smoothstep(t,.38,.96));
  // The width falls steadily from the elbow pad to the wrist. Release the
  // correction before the carpal bones rather than creating a second bulge.
  const depth=(.070*base+.130*muscle)*coverage;
  const breadth=(.065*base+.165*muscle)*coverage;
  delta.copy(posterior).multiplyScalar(-point.dot(posterior)*depth);
  delta.addScaledVector(width,-point.dot(width)*breadth);

  // The scan and graft share a second swollen contour before the wrist.
  // Shape this continuous band on both skinned surfaces. Keep the knuckles,
  // watch fit, joint pivots, skinning and the natural upper forearm volume.
  const distal=smoothstep(t,.44,.82)*(1-smoothstep(t,.83,1.16));
  const transitionWeight=distal*smoothstep(blend+wristBlend,.12,.45);
  const forearmDepth=-(point.dot(posterior)+delta.dot(posterior));
  const front=smoothstep(forearmDepth,.020,.074);
  const rear=1-smoothstep(forearmDepth,.016,.042);
  const flare=(.023*front-.004*rear)*transitionWeight;
  delta.addScaledVector(posterior,flare);
  const crossCenter=(side==="L"?1:-1)*(t-.43)*.055;
  const across=point.dot(width)+delta.dot(width)-crossCenter;
  delta.addScaledVector(width,-across*.18*transitionWeight);

  if(delta.lengthSq()<.00020**2)continue;
  if(shift(position,vertex,delta))changed.add(vertex);
 }
 if(!changed.size)return;
 position.needsUpdate=true;
 updateNormals(mesh.geometry,changed);
 mesh.geometry.computeBoundingBox();
 mesh.geometry.computeBoundingSphere();
}

function measureArmVertices(mesh, side, fromWorld) {
 const toRoot=fromWorld.clone().multiply(mesh.matrixWorld);
 const jointIndices=new Set(mesh.skeleton.bones.flatMap((bone,index)=>
  bone.name.startsWith(`Starter_${side}_Finger`) || ["UpperArm","Forearm","Hand"].some(part=>bone.name===`Bip01_${side}_${part}`) ? [index] : []));
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 const used=new Uint8Array(position.count);
 for(const index of mesh.geometry.index.array)used[index]=1;
 mesh.skeleton.update();
 const vertices=[];
 for(let vertex=0;vertex<position.count;vertex++){
  if(!used[vertex])continue;
  let weight=0;
  for(const component of COMPONENTS){
   if(jointIndices.has(skinIndex[component](vertex)))weight+=skinWeight[component](vertex);
  }
  if(weight>.35){
   const point=mesh.getVertexPosition(vertex,new Vector3()).applyMatrix4(toRoot);
   vertices.push({vertex,weight,point});
  }
 }
 return {mesh,vertices,shift:restVertexShift(mesh,toRoot)};
}

function measureArmSections(segment, reference, surfaces, unitsPerMillimeter, upperSleeve) {
 const forward=segment.rear.clone().negate();
 const outward=segment.lateral.clone().multiplyScalar(segment.origin.x>0?1:-1);
 const relative=new Vector3();
 const pointAt=point=>{
  relative.copy(point).sub(segment.origin);
  return {time:relative.dot(segment.direction)/segment.length,depth:relative.dot(forward),width:relative.dot(outward)};
 };
 const points=surfaces.flatMap(surface=>surface.vertices.map(({point})=>pointAt(point)))
  .filter(({time,depth,width})=>time>=-.05 && time<=1.22 && Math.hypot(depth,width)<.165);
 const sections=[];
 for(const [time,depthMm,widthMm,centerDepthMm,centerWidthMm] of reference){
  const ring=points.filter(point=>Math.abs(point.time-time)<.058);
  if(ring.length<12)continue;
  const span=key=>{
   const coordinates=ring.map(point=>point[key]).sort((a,b)=>a-b);
   const low=coordinates[Math.floor((coordinates.length-1)*.03)];
   const high=coordinates[Math.ceil((coordinates.length-1)*.97)];
   return {center:(low+high)*.5,diameter:high-low};
  };
  // A sleeve sits around the measured arm and keeps its seam and folds.
  const fabric=upperSleeve ? (20-15*smoothstep(time,.50,.75))*unitsPerMillimeter : 0;
  const depth=span("depth"),width=span("width");
  if(Math.min(depth.diameter,width.diameter)<.020)continue;
  sections.push({time,depth,width,centerDepthMm,centerWidthMm,
   depthRatio:MathUtils.clamp((depthMm*unitsPerMillimeter+fabric)/depth.diameter,.51,1.06),
   widthRatio:MathUtils.clamp((widthMm*unitsPerMillimeter+fabric)/width.diameter,.51,1.06),
  });
 }
 const anchor=sections.find(section=>section.time>=(upperSleeve ? .5 : .3));
 return {pointAt,forward,outward,sections,anchor,unitsPerMillimeter,upperSleeve};
}

function armSectionOffset(fit,{time,depth,width},vector) {
 const {sections,anchor,forward,outward,unitsPerMillimeter,upperSleeve}=fit;
 if(sections.length<2 || !anchor)return vector.set(0,0,0);
 const bound=MathUtils.clamp(time,sections[0].time,sections.at(-1).time);
 const next=Math.max(1,sections.findIndex(section=>section.time>=bound));
 const a=sections[next-1], b=sections[next];
 const blend=(bound-a.time)/(b.time-a.time);
 const midDepth=MathUtils.lerp(a.depth.center,b.depth.center,blend);
 const midWidth=MathUtils.lerp(a.width.center,b.width.center,blend);
 const depthDrift=(MathUtils.lerp(a.centerDepthMm,b.centerDepthMm,blend)-anchor.centerDepthMm)*unitsPerMillimeter;
 const widthDrift=(MathUtils.lerp(a.centerWidthMm,b.centerWidthMm,blend)-anchor.centerWidthMm)*unitsPerMillimeter;
 const centerInfluence=upperSleeve ? .22 : .35;
 const depthOffset=(depth-midDepth)*(MathUtils.lerp(a.depthRatio,b.depthRatio,blend)-1)
  +(anchor.depth.center+depthDrift-midDepth)*centerInfluence;
 const widthOffset=(width-midWidth)*(MathUtils.lerp(a.widthRatio,b.widthRatio,blend)-1)
  +(anchor.width.center+widthDrift-midWidth)*centerInfluence;
 return vector.copy(forward).multiplyScalar(depthOffset).addScaledVector(outward,widthOffset);
}

function fitCreatorArmSurface(body, hand, side, fromWorld) {
 const upper=armSegment(body,side,"UpperArm","Forearm",fromWorld);
 const lower=armSegment(body,side,"Forearm","Hand",fromWorld);
 if(!upper || !lower)return;
 body.geometry.computeBoundingBox();
 const bodyHeight=body.geometry.boundingBox.clone().applyMatrix4(fromWorld.clone().multiply(body.matrixWorld))
  .getSize(new Vector3()).y;
 const unitsPerMillimeter=bodyHeight/CREATOR_HEIGHT;
 const surfaces=[measureArmVertices(body,side,fromWorld),measureArmVertices(hand,side,fromWorld)];
 const upperFit=measureArmSections(upper,CREATOR_UPPER_ARM,surfaces,unitsPerMillimeter,true);
 const lowerFit=measureArmSections(lower,CREATOR_FOREARM,surfaces,unitsPerMillimeter,false);
 const delta=new Vector3(), elbow=new Vector3();
 for(const {mesh,vertices,shift} of surfaces){
  const position=mesh.geometry.attributes.position;
  const changed=new Set();
  for(const {vertex,weight,point} of vertices){
   const start=upperFit.pointAt(point);
   const end=lowerFit.pointAt(point);
   if(start.time<.16 || end.time>1.25)continue;
   const lowerMix=smoothstep(end.time,-.095,.17);
   const upperMix=(1-lowerMix)*smoothstep(start.time,.16,.46);
   const wristMix=lowerMix*(1-smoothstep(end.time,1.04,1.25));
   armSectionOffset(upperFit,start,delta).multiplyScalar(upperMix);
   delta.addScaledVector(armSectionOffset(lowerFit,end,elbow),wristMix);
   delta.multiplyScalar(smoothstep(weight,.35,.81));
   if(delta.lengthSq()>.00020**2 && shift(position,vertex,delta))changed.add(vertex);
  }
  if(!changed.size)continue;
  position.needsUpdate=true;
  updateNormals(mesh.geometry,changed);
  mesh.geometry.computeBoundingBox();
  mesh.geometry.computeBoundingSphere();
 }
}

const fittedCreatorArms=new WeakSet();

export function fitCreatorStandingArms(hands) {
 const root=hands[0]?.parent;
 if(!root || fittedCreatorArms.has(root))return;
 const body=root.getObjectByName("Reference_main_character_v181");
 if(!body?.isSkinnedMesh)return;
 fittedCreatorArms.add(root);
 root.updateWorldMatrix(true,true);
 const fromWorld=root.matrixWorld.clone().invert();
 // The actual standing arm axes include forearm roll. Fit that skin shape
 // once and transform its offsets back into the shared animated rest mesh.
 for(const hand of hands)fitCreatorArmSurface(body,hand,hand.name.at(-1),fromWorld);
 return true;
}

export function fitStarterForearmLength(root, body, hands, creatorFit=false) {
 root.updateWorldMatrix(true,true);
 const fromWorld=root.matrixWorld.clone().invert();
 for(const hand of hands){
  const side=hand.name.at(-1);
  const forearm=body.skeleton.getBoneByName(`Bip01_${side}_Forearm`);
  const wrist=body.skeleton.getBoneByName(`Bip01_${side}_Hand`);
  if(!forearm || wrist?.parent!==forearm)continue;
  const elbow=forearm.getWorldPosition(new Vector3()).applyMatrix4(fromWorld);
  const direction=wrist.getWorldPosition(new Vector3()).applyMatrix4(fromWorld).sub(elbow);
  const length=direction.length();
  if(length<.1)continue;
  direction.divideScalar(length);
  for(const mesh of [body,hand])shortenForearmSurface(mesh,forearm,wrist,fromWorld,elbow,direction,length);
  wrist.position.multiplyScalar(FOREARM_LENGTH_SCALE);
  wrist.updateWorldMatrix(true,true);
  if(!creatorFit)for(const mesh of [body,hand])taperForearmSurface(mesh,forearm,wrist,fromWorld,elbow,direction,length*FOREARM_LENGTH_SCALE,side);
 }
}
