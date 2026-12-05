import {MathUtils, Quaternion, Vector3} from "three";

// Measurements from the supplied standing reference, adjusted to the
// characters' adult proportions and applied only to the Profile portrait.
export const MALE_STANDING_REACH = {lateral:.146, forward:.015};
export const MALE_PROFILE_STANCE = {
 ankleSpacing:.113, toeOut:[9,-7], stagger:.012, forwardBias:.010,
};
export const STARTER_RELAXED_STANCE = MALE_PROFILE_STANCE;
export const STARTER_RELAXED_REACH = {
 lateral:.113, forward:.151, reach:.980, elbowLateral:.029, elbowDepth:-.112,
};
export const OPTION_FOUR_STANDING_STANCE = MALE_PROFILE_STANCE;
export const OPTION_FOUR_STANDING_REACH = {
 lateral:.095, forward:.073, reach:.990, elbowLateral:.045, elbowDepth:-.088,
};

const profileStances=new WeakMap();

function joint(bones, side, name) {
 const ending=new RegExp(`${side}[ _]${name}$`,"i");
 return bones.find(bone=>ending.test(bone.name));
}

function rotateInWorld(bone,rotation) {
 const parent=bone.parent.getWorldQuaternion(new Quaternion());
 bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
 bone.updateWorldMatrix(false,true);
}

function aimBone(bone,child,target) {
 const origin=bone.getWorldPosition(new Vector3());
 const current=child.getWorldPosition(new Vector3()).sub(origin).normalize();
 const desired=target.clone().sub(origin).normalize();
 rotateInWorld(bone,new Quaternion().setFromUnitVectors(current,desired));
}

function sampleFeet(root,legs,modelHeight) {
 const channels=["getX","getY","getZ","getW"];
 const soles=legs.map(()=>[]);
 const point=new Vector3();
 root.traverseVisible(mesh=>{
  const {position,skinIndex,skinWeight}=mesh.geometry?.attributes??{};
  if(!mesh.isSkinnedMesh||!position||!skinIndex||!skinWeight)return;
  const joints=legs.map(leg=>new Set(mesh.skeleton.bones.flatMap((bone,index)=>
   bone.name===leg.foot.name||bone.name===leg.toe?.name?[index]:[])));
  if(!joints.some(set=>set.size))return;
  const {index:triangles,drawRange}=mesh.geometry;
  let visibleVertices;
  if(triangles){
   // Wardrobe cuts can leave unused shoe or foot positions in the attributes.
   visibleVertices=new Uint8Array(position.count);
   const end=Math.min(triangles.count,drawRange.start+drawRange.count);
   for(let face=drawRange.start;face<end;face++)visibleVertices[triangles.getX(face)]=1;
  }
  mesh.skeleton.update();
  for(let index=0;index<position.count;index++) {
   if(visibleVertices&&!visibleVertices[index])continue;
   let left=0,right=0;
   for(const channel of channels) {
    const bone=skinIndex[channel](index), weight=skinWeight[channel](index);
    if(joints[0].has(bone))left+=weight;
    if(joints[1].has(bone))right+=weight;
   }
   if(Math.max(left,right)<.55)continue;
   const side=left>right?0:1;
   mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld);
   const offset=legs[side].ankle.y-point.y;
   if(offset>=0&&offset<modelHeight*.16)soles[side].push(point.clone());
  }
 });
 return soles;
}

function lowerSurface(heights, fraction) {
 heights.sort((a,b)=>a-b);
 return heights[Math.floor(heights.length*fraction)];
}

function soleRoll(points,sagittal,rear,length,axis,up,modelHeight) {
 const across=new Vector3().crossVectors(up,axis);
 const band=points.filter((_,index)=>sagittal[index]>=rear+length*.56&&sagittal[index]<=rear+length*.77);
 if(band.length<20)return 0;
 const lateral=band.map(point=>point.dot(across));
 const edge=Math.min(...lateral),width=Math.max(...lateral)-edge;
 if(width<modelHeight*.03)return 0;
 const heights=(low,high)=>band.filter((_,i)=>lateral[i]>=edge+width*low&&lateral[i]<=edge+width*high).map(p=>p.y);
 const inside=heights(.12,.38),outside=heights(.62,.88);
 if(inside.length<8||outside.length<8)return 0;
 const rise=lowerSurface(outside,.05)-lowerSurface(inside,.05);
 return Math.abs(rise)>modelHeight*.00375?MathUtils.clamp(Math.atan2(-rise,width*.5),-.18,.18):0;
}

function soleYaw(points,sagittal,rear,length,axis,up,modelHeight) {
 const across=new Vector3().crossVectors(up,axis);
 const underside=lowerSurface(points.map(point=>point.y),.015)+modelHeight*.031;
 const center=(low,high)=>{
  const band=points.filter((point,index)=>point.y<underside&&sagittal[index]>=rear+length*low&&sagittal[index]<=rear+length*high);
  if(band.length<12)return;
  return [lowerSurface(band.map(point=>point.dot(axis)),.5),lowerSurface(band.map(point=>point.dot(across)),.5)];
 };
 const heel=center(.07,.30),forefoot=center(.73,.95);
 if(!heel||!forefoot)return 0;
 const angle=Math.atan2(forefoot[1]-heel[1],forefoot[0]-heel[0]);
 return Math.abs(angle)>MathUtils.degToRad(2)?MathUtils.clamp(angle,-.76,.76):0;
}

function groundFoot(leg,points,forward,up,modelHeight,levelSoleRoll,alignSoleYaw) {
 const toe=leg.toe?.getWorldPosition(new Vector3()).sub(leg.ankle)??forward.clone();
 const axis=toe.clone().setY(0).normalize();
 let sagittal=points.map(point=>point.dot(axis));
 let rear=Math.min(...sagittal),length=Math.max(...sagittal)-rear;
 if(alignSoleYaw&&length>modelHeight*.06){
  const angle=soleYaw(points,sagittal,rear,length,axis,up,modelHeight);
  if(angle){
   toe.applyAxisAngle(up,angle);axis.applyAxisAngle(up,angle);
   sagittal=points.map(point=>point.dot(axis));
   rear=Math.min(...sagittal);length=Math.max(...sagittal)-rear;
  }
 }
 const shell=new Quaternion();
 const point=new Vector3();
 if(length>modelHeight*.06) {
  if(levelSoleRoll) shell.setFromAxisAngle(axis,soleRoll(points,sagittal,rear,length,axis,up,modelHeight));
  const floorBand=(low,high)=>points.filter((_,index)=>{
   const section=(sagittal[index]-rear)/length;
   return section>=low&&section<=high;
  }).map(p=>point.copy(p).sub(leg.ankle).applyQuaternion(shell).y+leg.ankle.y);
  const heel=floorBand(.17,.35), ball=floorBand(.61,.79);
  const rise=lowerSurface(ball,.05)-lowerSurface(heel,.05);
  if(Math.abs(rise)>modelHeight*.0032) {
   const pitch=MathUtils.clamp(Math.atan2(rise,length*.44),-.22,.22);
   shell.premultiply(new Quaternion().setFromAxisAngle(new Vector3().crossVectors(up,axis).normalize(),pitch));
  }
 }
 leg.footRotation.premultiply(shell);
 leg.toeDirection=toe.applyQuaternion(shell).setY(0);
 const floor=points.map(p=>point.copy(p).sub(leg.ankle).applyQuaternion(shell).y+leg.ankle.y);
 // A small contact patch is more stable than a single scanned vertex.
 return {before:lowerSurface(points.map(p=>p.y),.015),after:lowerSurface(floor,.015)};
}

function solveLeg(leg,target,forward) {
 const {thigh,calf,foot}=leg;
 const hip=thigh.getWorldPosition(new Vector3());
 const axis=target.clone().sub(hip);
 const distance=MathUtils.clamp(axis.length(),Math.abs(leg.upper-leg.lower)+.002,leg.upper+leg.lower-.001);
 axis.normalize();
 const kneeDepth=(leg.upper**2+distance**2-leg.lower**2)/(2*distance);
 const kneeHeight=Math.sqrt(Math.max(0,leg.upper**2-kneeDepth**2));
 const towardKnee=forward.clone().addScaledVector(axis,-forward.dot(axis)).normalize();
 const knee=hip.clone().addScaledVector(axis,kneeDepth).addScaledVector(towardKnee,kneeHeight);
 const ankle=hip.clone().addScaledVector(axis,distance);
 aimBone(thigh,calf,knee);
 aimBone(calf,foot,ankle);
 const parent=foot.parent.getWorldQuaternion(new Quaternion());
 foot.quaternion.copy(parent.invert().multiply(leg.footRotation));
 foot.updateWorldMatrix(false,true);
}

function balanceKnee(leg,modelHeight) {
 const hip=leg.thigh.getWorldPosition(new Vector3());
 const horizontal=Math.hypot(leg.target.x-hip.x,leg.target.z-hip.z);
 const bend=MathUtils.degToRad(16);
 const reachSquared=leg.upper**2+leg.lower**2+2*leg.upper*leg.lower*Math.cos(bend);
 const desiredHeight=leg.target.y+Math.sqrt(Math.max(0,reachSquared-horizontal**2));
 const limit=modelHeight*.025;
 // Correct the scan's uneven thigh attachment while keeping both shoes planted.
 hip.y+=MathUtils.clamp(desiredHeight-hip.y,-limit,limit);
 leg.thigh.position.copy(leg.thigh.parent.worldToLocal(hip));
 leg.thigh.updateWorldMatrix(false,true);
}


function profileLegs(root) {
 const bones=[];
 root.traverse(bone=>{if(bone.isBone)bones.push(bone)});
 const legs=["L","R"].map((side,index)=>{
  const thigh=joint(bones,side,"Thigh");
  const calf=joint(bones,side,"Calf");
  const foot=joint(bones,side,"Foot");
  if(!thigh||!calf||!foot||calf.parent!==thigh||foot.parent!==calf)return null;
  const toe=joint(bones,side,"Toe0?")??bones.find(bone=>bone.name==="ball_"+side.toLowerCase());
  const hip=thigh.getWorldPosition(new Vector3());
  const knee=calf.getWorldPosition(new Vector3());
  const ankle=foot.getWorldPosition(new Vector3());
  return {thigh,calf,foot,toe,ankle,hip,upper:hip.distanceTo(knee),lower:knee.distanceTo(ankle),
   sign:index===0?1:-1,footRotation:foot.getWorldQuaternion(new Quaternion())};
 });
 return legs.every(leg=>leg&&leg.upper>=.08&&leg.lower>=.08)?legs:null;
}

function aimFootFacing(leg, forward, up, angle) {
 const direction=leg.toeDirection;
 if(direction.lengthSq()<.0001)direction.copy(forward);
 const desired=forward.clone().applyAxisAngle(up,angle);
 const turn=Math.atan2(up.dot(new Vector3().crossVectors(direction,desired)),direction.dot(desired));
 leg.footRotation.premultiply(new Quaternion().setFromAxisAngle(up,turn));
 return desired;
}

// The shoe shell can have a different direction from its toe bone. The last
// yaw correction uses the actual lower silhouette after leg posing.
function alignShoeSilhouettes(root, legs, forward, up, height) {
 const across=new Vector3().crossVectors(up,forward);
 const soles=sampleFeet(root,legs,height);
 let moved=false;
 for(const [i,points] of soles.entries()) {
  if(points.length<20)continue;
  const floor=lowerSurface(points.map(point=>point.y),.015);
  const low=points.filter(point=>point.y<floor+height*.0114);
  if(low.length<20)continue;
  const depth=low.map(point=>point.dot(forward));
  const rear=lowerSurface(depth.slice(),.10);
  const front=lowerSurface(depth.slice(),.91);
  const length=front-rear;
  if(length<height*.059)continue;
  const heel=low.filter((_,index)=>depth[index]<rear+length*.27);
  const toe=low.filter((_,index)=>depth[index]>rear+length*.67);
  if(heel.length<8||toe.length<8)continue;
  const center=(band,axis)=>lowerSurface(band.map(point=>point.dot(axis)),.5);
  const yaw=Math.atan2(center(toe,across)-center(heel,across),center(toe,forward)-center(heel,forward));
  if(Math.abs(yaw)<MathUtils.degToRad(.5))continue;
  rotateInWorld(legs[i].foot,new Quaternion().setFromAxisAngle(up,MathUtils.clamp(-yaw,-.44,.44)));
  moved=true;
 }
 return moved;
}

function settleShoeHeading(root, legs, forward, up, height) {
 // Re-sample after a turn because part of the upper may blend into the shin.
 if(alignShoeSilhouettes(root,legs,forward,up,height))alignShoeSilhouettes(root,legs,forward,up,height);
}

function replantProfileShoes(root,legs,forward,height,floor) {
 const worldFloor=new Vector3(0,floor,0).applyMatrix4(root.matrixWorld).y;
 for(let pass=0;pass<2;pass++) {
  const feet=sampleFeet(root,legs,height);
  let adjusted=false;
  for(const [index,leg] of legs.entries()) {
   const samples=feet[index];
   if(samples.length<16)continue;
   const contact=lowerSurface(samples.map(point=>point.y),.008);
   const offset=worldFloor-contact;
   if(Math.abs(offset)<.001||Math.abs(offset)>height*.035)continue;
   const target=leg.foot.getWorldPosition(new Vector3());
   target.y+=offset;
   leg.foot.getWorldQuaternion(leg.footRotation);
   solveLeg(leg,target,forward);
   adjusted=true;
  }
  if(!adjusted)break;
 }
}

/** Update just the visible footwear after a Profile wardrobe replacement. */
export function alignMaleProfileFootwear(root,modelHeight=1.86) {
 const stance=profileStances.get(root);
 // Begin each fit from the portrait stance so swapping and repeating are stable.
 for(const [bone,rotation] of stance?.rotations??[])bone.quaternion.copy(rotation);
 root.updateWorldMatrix(true,true);
 const legs=profileLegs(root);
 if(!legs)return false;
 const forward=new Vector3(0,0,1).applyQuaternion(root.getWorldQuaternion(new Quaternion()));
 const up=new Vector3(0,1,0);
 const feet=sampleFeet(root,legs,modelHeight);
 for(const [index,leg] of legs.entries()) {
  if(!feet[index].length)continue;
  groundFoot(leg,feet[index],forward,up,modelHeight,true,true);
  aimFootFacing(leg,forward,up,0);
  const parent=leg.foot.parent.getWorldQuaternion(new Quaternion());
  leg.foot.quaternion.copy(parent.invert().multiply(leg.footRotation));
  leg.foot.updateWorldMatrix(false,true);
 }
 settleShoeHeading(root,legs,forward,up,modelHeight);
 if(stance)replantProfileShoes(root,legs,forward,modelHeight,stance.floor);
 return true;
}


export function poseMaleProfileStance(model, {
 ankleSpacing=MALE_PROFILE_STANCE.ankleSpacing, toeOut=MALE_PROFILE_STANCE.toeOut,
 stagger=MALE_PROFILE_STANCE.stagger, forwardBias=MALE_PROFILE_STANCE.forwardBias, lateralBias=0, modelHeight=1.86,
 balanceKnees=false, floorLevel, levelSoleRoll=false, alignSoleYaw=false,
}={}) {
 const root=model.root;
 root.updateWorldMatrix(true,true);
 const legs=profileLegs(root);
 if(!legs)return false;

 const rootRotation=root.getWorldQuaternion(new Quaternion());
 const forward=new Vector3(0,0,1).applyQuaternion(rootRotation);
 const lateral=new Vector3(1,0,0).applyQuaternion(rootRotation);
 const up=new Vector3(0,1,0);
 const center=legs[0].ankle.clone().add(legs[1].ankle).multiplyScalar(.5);
 const hips=legs[0].hip.clone().add(legs[1].hip).multiplyScalar(.5);
 center.addScaledVector(lateral,hips.clone().sub(center).dot(lateral)+modelHeight*lateralBias);
 center.addScaledVector(forward,hips.clone().sub(center).dot(forward)+modelHeight*forwardBias);

 const spacing=modelHeight*ankleSpacing;
 const footDepth=modelHeight*stagger*.5;
 const feet=sampleFeet(root,legs,modelHeight);
 const soles=legs.map((leg,index)=>groundFoot(leg,feet[index],forward,up,modelHeight,levelSoleRoll,alignSoleYaw));
 const hasSoles=soles.every(({before,after})=>Number.isFinite(before)&&Number.isFinite(after));
 const floor=Number.isFinite(floorLevel)?floorLevel:Math.min(...soles.map(sole=>sole.before));
 let lowering=0;
 for(const [index,leg] of legs.entries()){
  leg.target=center.clone().addScaledVector(lateral,leg.sign*spacing/2)
   .addScaledVector(forward,leg.sign*footDepth);
  leg.target.y=leg.ankle.y+(hasSoles?floor-soles[index].after:0);
  const toFoot=leg.target.clone().sub(leg.hip);
  const horizontal=Math.hypot(toFoot.x,toFoot.z);
  const extension=leg.upper+leg.lower-.004;
  const kneeRoom=Math.sqrt(Math.max(.001,extension**2-horizontal**2));
  lowering=Math.max(lowering,-toFoot.y-kneeRoom);
 }
 const pelvis=legs[0].thigh.parent;
 if(pelvis?.isBone&&pelvis===legs[1].thigh.parent&&lowering>.001){
  const pelvisWorld=pelvis.getWorldPosition(new Vector3());
  pelvisWorld.y-=Math.min(lowering,modelHeight*.034);
  pelvis.position.copy(pelvis.parent.worldToLocal(pelvisWorld));
  pelvis.updateWorldMatrix(false,true);
 }
 for(const [index,leg] of legs.entries()){
  if(balanceKnees)balanceKnee(leg,modelHeight);
  const desired=aimFootFacing(leg,forward,up,MathUtils.degToRad(toeOut[index]));
  solveLeg(leg,leg.target,desired);
 }
 if(alignSoleYaw)settleShoeHeading(root,legs,forward,up,modelHeight);
 root.updateWorldMatrix(true,true);
 if(hasSoles){
  const localFloor=root.worldToLocal(root.getWorldPosition(new Vector3()).setY(floor)).y;
  if(root.getObjectByName("Uploaded Wardrobe shoes")?.visible){
   replantProfileShoes(root,legs,forward,modelHeight,localFloor);
  }
  const rotations=legs.flatMap(({thigh,calf,foot})=>
   [thigh,calf,foot].map(bone=>[bone,bone.quaternion.clone()]));
  profileStances.set(root,{floor:localFloor,rotations});
 }
 return true;
}
