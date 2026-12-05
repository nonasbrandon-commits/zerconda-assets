import { Matrix3, Vector3, MathUtils } from "three";

const { smoothstep } = MathUtils;
const COMPONENTS = ["getX","getY","getZ","getW"];
const MAXIMUM_TRIM = .022;
const SKIN_CLEARANCE = .009;
const FOREARM_LENGTH_SCALE = .925;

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

export function fitStarterForearmLength(root, body, hands) {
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
  for(const mesh of [body,hand])taperForearmSurface(mesh,forearm,wrist,fromWorld,elbow,direction,length*FOREARM_LENGTH_SCALE,side);
 }
}
