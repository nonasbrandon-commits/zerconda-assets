import {MathUtils, Quaternion, Vector3} from "three";

// Measurements from the supplied standing reference, adjusted to the
// characters' adult proportions and applied only to the Profile portrait.
export const MALE_STANDING_REACH = {lateral:.146, forward:.015};
const ANKLE_SPACING=.226;
const TOE_OUT=[26,-19];
export const STARTER_RELAXED_STANCE = {
 ankleSpacing:.108, toeOut:[4,-13], stagger:.027, lateralBias:-.010,
};
export const STARTER_RELAXED_REACH = {
 lateral:.113, forward:.151, reach:.980, elbowLateral:.029, elbowDepth:-.112,
};
export const OPTION_FOUR_STANDING_STANCE = {
 ankleSpacing:.113, toeOut:[9,-7], stagger:.012,
};
export const OPTION_FOUR_STANDING_REACH = {
 lateral:.095, forward:.073, reach:.990, elbowLateral:.045, elbowDepth:-.088,
};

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


export function poseMaleProfileStance(model, {
 ankleSpacing=ANKLE_SPACING, toeOut=TOE_OUT, stagger=0, lateralBias=0, modelHeight=1.86,
}={}) {
 const root=model.root;
 root.updateWorldMatrix(true,true);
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
 if(legs.some(leg=>!leg||leg.upper<.08||leg.lower<.08))return false;

 const rootRotation=root.getWorldQuaternion(new Quaternion());
 const forward=new Vector3(0,0,1).applyQuaternion(rootRotation);
 const lateral=new Vector3(1,0,0).applyQuaternion(rootRotation);
 const up=new Vector3(0,1,0);
 const center=legs[0].ankle.clone().add(legs[1].ankle).multiplyScalar(.5);
 const hips=legs[0].hip.clone().add(legs[1].hip).multiplyScalar(.5);
 center.addScaledVector(lateral,hips.clone().sub(center).dot(lateral)+modelHeight*lateralBias);

 const spacing=modelHeight*ankleSpacing;
 const footDepth=modelHeight*stagger*.5;
 let lowering=0;
 for(const leg of legs){
  leg.target=center.clone().addScaledVector(lateral,leg.sign*spacing/2)
   .addScaledVector(forward,leg.sign*footDepth);
  leg.target.y=leg.ankle.y;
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
  let direction=leg.toe?.getWorldPosition(new Vector3()).sub(leg.ankle)??forward.clone();
  direction.y=0;
  if(direction.lengthSq()<.0001)direction=forward.clone();
  const desired=forward.clone().applyAxisAngle(up,MathUtils.degToRad(toeOut[index]));
  const turn=Math.atan2(up.dot(new Vector3().crossVectors(direction,desired)),direction.dot(desired));
  leg.footRotation.premultiply(new Quaternion().setFromAxisAngle(up,turn));
  solveLeg(leg,leg.target,desired);
 }
 root.updateWorldMatrix(true,true);
 return true;
}
