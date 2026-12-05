import { BufferAttribute, BufferGeometry, Color, MathUtils, MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three';

const circumference=40;
const textileShade = new Color();
const across=new Vector3();
const forward=new Vector3(0,0,1);
const ringPoint=new Vector3();
const temp=new Vector3();

function armJoints(rig, side) {
 return ['UpperArm','Forearm','Hand'].map(part=>rig.get(`Bip01_${side}_${part}`));
}

function garmentProfile(point, frame, arm) {
 const axis=frame.clone().sub(point).normalize();
 const front=forward.clone().addScaledVector(axis,-forward.dot(axis)).normalize();
 return {axis,front,outer:new Vector3().crossVectors(axis,front).normalize(),arm};
}

function sleeveColor(angle, ratio) {
 return .969+.021*Math.sin(angle*8+ratio*19)+.010*Math.cos(angle*13-ratio*12);
}

function wristPinFraction(native, wrist, elbow, pelvisJoint) {
 const {position,skinIndex,skinWeight}=native.geometry.attributes;
 const along=wrist.clone().sub(elbow).normalize(), channels=['getX','getY','getZ','getW'];
 let total=0, vertices=0;
 for(let i=0;i<position.count;i++) {
  across.fromBufferAttribute(position,i).sub(wrist);
  const length=across.dot(along);
  if(length<.016||length>.050||across.addScaledVector(along,-length).lengthSq()>.053**2)continue;
  for(const channel of channels)if(skinIndex[channel](i)===pelvisJoint)total+=skinWeight[channel](i);
  vertices++;
 }
 return MathUtils.smoothstep(total/Math.max(vertices,1),.48,.90);
}

/** Fit a sewn shirt shell around the existing articulated scan. Sleeve openings
 * are connected to the torso topology, and the cuffs and collar have thickness. */
export function fitUploadedShirt(native,rig,fit,short) {
 const p=[],indices=[],colors=[],uv=[],weights=[],joints=[];
 const meshBones=new Map(native.skeleton.bones.map((bone,index)=>[bone.name,index]));
 const joint=name=>meshBones.get(name);
 const pelvis=rig.get('Bip01_Pelvis'), neck=rig.get('Bip01_Neck'), chest=rig.get('Bip01_Spine2');
 const armLeft=armJoints(rig,'L'),armRight=armJoints(rig,'R');
 const [shoulderL]=armLeft,[shoulderR]=armRight;
 const shoulderY=(shoulderL.y+shoulderR.y)/2;
 const centerX=(shoulderL.x+shoulderR.x)/2;
 const hem=fit.waist-.045;
 const shoulder=Math.max(shoulderY,neck.y-.089);
 const width=fit.torso;
 const shoulderHalf=Math.max(.141,Math.abs(shoulderL.x-shoulderR.x)*.5+.021);
 const frontDepth=fit.frontDepth, backDepth=fit.backDepth;
 const torsoBones=['Bip01_Pelvis','Bip01_Spine','Bip01_Spine1','Bip01_Spine2','Bip01_Neck'];
 const torsoBlend=y=>{
  const blend=4*MathUtils.clamp((y-hem)/(neck.y+.17-hem),0,.749);
  const low=Math.floor(blend), weight=blend-low;
  return [[joint(torsoBones[low]),1-weight],[joint(torsoBones[low+1]),weight]];
 };
 function point(x,y,z,shade,textureU,textureV,skin) {
  const index=p.length/3;
  p.push(x,y,z);colors.push(shade,shade,shade);uv.push(textureU,textureV);
  for(let slot=0;slot<4;slot++) {
   joints.push(skin[slot]?.[0]||0);weights.push(skin[slot]?.[1]||0);
  }
  return index;
 }
 function strip(lower,upper) {
  for(let at=0;at<lower.length;at++) {
   const next=(at+1)%lower.length;
   indices.push(lower[at],lower[next],upper[next],lower[at],upper[next],upper[at]);
  }
 }
 const torsoRings=[];
 const rows=[
  [hem-.005,1.042,1.088],[hem,1.070,1.116],[hem+.026,1.067,1.108],
  [MathUtils.lerp(hem,shoulder,.30),.962,.984],[MathUtils.lerp(hem,shoulder,.52),.957,.985],
  [MathUtils.lerp(hem,shoulder,.70),.997,.998],
  [shoulder-.162,1.01,1.02],[shoulder-.116,1.029,1.035],[shoulder-.051,1.033,1.02],
  [shoulder+.025,1.01,.97],[shoulder+.046,.93,.83],
  [neck.y+.007,.56,.62],[neck.y+.032,.415,.49],[neck.y+.030,.383,.45],
 ];
 for(const [row,[height,lateral,depth]] of rows.entries()) {
  const ring=[];
  const proportion=MathUtils.clamp((height-hem)/(neck.y-hem),0,1);
  const xCenter=MathUtils.lerp(pelvis.x, centerX,proportion);
  const zCenter=MathUtils.lerp(pelvis.z,neck.z-.014,proportion);
  for(let step=0;step<circumference;step++) {
   const theta=step/circumference*2*Math.PI;
   const sin=Math.sin(theta), cos=Math.cos(theta);
   const collar=row>=11;
   const folds=collar ? 0 : .0048*Math.sin(theta*5+row*.74)*MathUtils.smoothstep(row,1,6)*(.74+.26*Math.cos(theta*2));
   const shoulderSlope=row>=9 ? .052*Math.abs(sin)**2*(1-MathUtils.smoothstep(row,9,12.5)) : 0;
   const neckDip=collar?.038*Math.max(cos,0)**1.94:.004*Math.max(cos,0)*proportion;
   const shade=row>=12?.85:row<=1?.92:.97+.025*Math.sin(theta*7+row*.57);
   const center=collar ? neck.x : xCenter;
   const z=collar?neck.z:zCenter;
   const radiusZ=(cos>0?frontDepth:backDepth)*depth;
   const shoulderWidth=row>=8&&row<=10?Math.min(width*lateral,shoulderHalf):width*lateral;
   ring.push(point(center+sin*(shoulderWidth+folds),height-shoulderSlope-neckDip,z+cos*(radiusZ+folds),shade,step/circumference,proportion,torsoBlend(height)));
  }
  torsoRings.push(ring);
 }
 for(let row=0;row<torsoRings.length-1;row++)strip(torsoRings[row],torsoRings[row+1]);
 for(const [side,arm] of [['L',armLeft],['R',armRight]]) {
  const [origin,elbow,wrist]=arm;
  const sign=side==='L'?1:-1;
  const root=garmentProfile(origin,elbow,arm);
  const topJoint=joint(`Bip01_${side}_UpperArm`),lowJoint=joint(`Bip01_${side}_Forearm`),handJoint=joint(`Bip01_${side}_Hand`);
  const pelvisJoint=joint('Bip01_Pelvis'), wristPin=wristPinFraction(native,wrist,elbow,pelvisJoint);
  const scale=fit.arm;
  const end=short?(fit.originalSweater?.64:.78):1.97;
  const shoulderPanels=[[-.10,.045,.042],[.045,.065,.062],[.23,.078,.073],[.41,.077,.070]];
  const sections=short?[...shoulderPanels,[end-.095,.072,.065],[end-.017,.067,.061],[end,.070,.064],[end+.012,.062,.057]]:
   [...shoulderPanels,[.62,.070,.066],[.84,.062,.059],[1,.058,.056],[1.20,.057,.054],[1.46,.048,.048],[1.72,.042,.041],[1.88,.039,.040],[1.935,.040,.041],[1.952,.035,.036]];
  const seamOffset=new Vector3().fromArray(fit[`wrist${side}`]||[0,0,0]);
  const seam=24;
  let prior;

  for(const [segment,radiusDepth,radiusWidth] of sections) {
   const at=segment<1?temp.copy(origin).lerp(elbow,segment):temp.copy(elbow).lerp(wrist,segment-1);
   at.x-=sign*.045*(1-MathUtils.smoothstep(segment,-.1,.44));
   at.addScaledVector(seamOffset,MathUtils.smoothstep(segment,1.58,1.94));
   const orientation=segment<.96?root:garmentProfile(elbow,wrist,arm);
   const elbowWeight=MathUtils.smoothstep(segment,.80,1.14), wristWeight=MathUtils.smoothstep(segment,1.78,1.97);
   const support=wristPin*MathUtils.smoothstep(segment,-.10,.47);
   const shoulderBlend=(1-MathUtils.smoothstep(segment,-.1,.40))*.62;
   const skin=shoulderBlend>.001?[[topJoint,1-shoulderBlend],[joint('Bip01_Spine2'),shoulderBlend]]:
    [[topJoint,(1-elbowWeight)*(1-wristWeight)*(1-support)],[lowJoint,elbowWeight*(1-wristWeight)*(1-support)],
     [handJoint,wristWeight*(1-support)],[pelvisJoint,support]];
   const sleeve=[];
   for(let step=0;step<seam;step++) {
    const angle=step/seam*Math.PI*2;
    const weave=.96+.035*Math.sin(angle*3+segment*9);
    ringPoint.copy(at).addScaledVector(orientation.front,Math.cos(angle)*radiusDepth*scale*weave).addScaledVector(orientation.outer,Math.sin(angle)*radiusWidth*scale*weave);
    const inside = segment>sections.at(-2)[0];
    sleeve.push(point(ringPoint.x,ringPoint.y,ringPoint.z,inside?.9:sleeveColor(angle,segment),step/seam,segment,skin));
   }
   if(prior)strip(prior,sleeve);
   prior=sleeve;
  }
 }
 const geometry=new BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
 geometry.setAttribute('normal',new BufferAttribute(new Float32Array(p.length),3));
 geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
 geometry.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
 geometry.setAttribute('skinWeight',new BufferAttribute(new Float32Array(weights),4));
 geometry.setAttribute('skinIndex',new BufferAttribute(new Uint16Array(joints),4));
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 const material=new MeshStandardMaterial({color:textileShade.set('#243847'),vertexColors:true,roughness:.90,side:2});
 const mesh=new SkinnedMesh(geometry,material);
 mesh.name=`Uploaded Wardrobe ${short?'tee':'long'}`;
 mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.position.copy(native.position);mesh.quaternion.copy(native.quaternion);mesh.scale.copy(native.scale);
 mesh.bind(native.skeleton,native.bindMatrix);
 native.parent.add(mesh);
 return mesh;
}

/** Skinned inner arm surface for changing sleeve length over a fused clothing scan. */
export function fitUploadedArmSkin(native,rig,fit) {
 const p=[],indices=[],joints=[],weights=[];
 const meshBones=new Map(native.skeleton.bones.map((bone,index)=>[bone.name,index]));
 const material=new MeshStandardMaterial({color:fit.skin,roughness:.64,side:2});
 const anatomy=[
  [.48,.049,.054],[.59,.053,.056],[.70,.051,.054],[.81,.047,.050],[.91,.043,.046],
  [1,.042,.043],[1.10,.044,.045],[1.22,.048,.044],[1.35,.045,.042],[1.49,.041,.038],
  [1.62,.036,.034],[1.75,.032,.031],[1.88,.029,.029],[1.96,.028,.027],[2.05,.028,.029],[2.115,.026,.027],
 ];
 const start=new Vector3(), finish=new Vector3();
 const steps=28;
 for(const side of ['L','R']) {
  const [shoulder,elbow,wrist]=armJoints(rig,side);
  const upper=garmentProfile(shoulder,elbow), lower=garmentProfile(elbow,wrist);
  const upperJoint=meshBones.get(`Bip01_${side}_UpperArm`);
  const lowerJoint=meshBones.get(`Bip01_${side}_Forearm`);
  const handJoint=meshBones.get(`Bip01_${side}_Hand`);
  const pelvisJoint=meshBones.get('Bip01_Pelvis'), wristPin=wristPinFraction(native,wrist,elbow,pelvisJoint);
  const startIndex=p.length/3;
  const seamOffset=new Vector3().fromArray(fit[`wrist${side}`]||[0,0,0]);
  for(const [ratio,depth,width] of anatomy) {
   const elbowWeight=MathUtils.smoothstep(ratio,.83,1.16);
   const wristWeight=MathUtils.smoothstep(ratio,1.77,2.05);
   const support=wristPin;
   const blend=ratio>=.89&&ratio<=1.11?(ratio-.89)/.22:null;
   const offset=ratio<=1?temp.copy(shoulder).lerp(elbow,ratio):temp.copy(elbow).lerp(wrist,ratio-1);
   if(blend!==null) {
    start.copy(shoulder).lerp(elbow,.89).lerp(elbow,blend);
    finish.copy(elbow).lerp(wrist,.11*blend);
    offset.copy(start).lerp(finish,blend);
   }
   offset.addScaledVector(seamOffset,MathUtils.smoothstep(ratio,1.42,2.02));
   across.copy(upper.axis).lerp(lower.axis,elbowWeight).normalize();
   const face=forward.clone().addScaledVector(across,-across.dot(forward)).normalize();
   const outer=new Vector3().crossVectors(across,face).normalize();
   for(let step=0;step<steps;step++) {
    const angle=step/steps*Math.PI*2;
    ringPoint.copy(offset).addScaledVector(face,depth*fit.arm*Math.cos(angle)).addScaledVector(outer,width*fit.arm*Math.sin(angle));
    p.push(...ringPoint.toArray());
    joints.push(upperJoint,lowerJoint,handJoint,pelvisJoint);
    weights.push((1-elbowWeight)*(1-wristWeight)*(1-support),elbowWeight*(1-wristWeight)*(1-support),wristWeight*(1-support),support);
   }
  }
  for(let row=0;row<anatomy.length-1;row++)for(let step=0;step<steps;step++) {
   const next=(step+1)%steps, at=startIndex+row*steps;
   indices.push(at+step,at+steps+next,at+next,at+step,at+steps+step,at+steps+next);
  }
 }
 const geometry=new BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
 geometry.setAttribute('skinWeight',new BufferAttribute(new Float32Array(weights),4));
 geometry.setAttribute('skinIndex',new BufferAttribute(new Uint16Array(joints),4));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const mesh=new SkinnedMesh(geometry,material);
 mesh.name='Uploaded Wardrobe arms';
 mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.position.copy(native.position);mesh.quaternion.copy(native.quaternion);mesh.scale.copy(native.scale);
 mesh.bind(native.skeleton,native.bindMatrix);
 native.parent.add(mesh);
 return mesh;
}
