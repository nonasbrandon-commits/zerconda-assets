import {MathUtils, Matrix4, Quaternion, Vector3} from "three";
import {OPTION_FOUR_STANDING_REACH} from "./male-profile-standing-pose.js?v=20261205-hero-portrait";
import {poseStarterProfileArms} from "./starter-profile-neutral-arms.js?v=20261205-relaxed-reference";

const guardedScans=new Set(["profile-scan-gangster","profile-scan-beige-knit","profile-scan-casual-confidence"]);
// Reference wrist width at the normalized Profile height (1.86 m). The
// arms on narrow scans move slightly outward while keeping a natural hang.
const referenceWristSpan=1.86*.315;
const referenceLateral={L:.136,R:.148};
const referenceForward={L:.241,R:.226};
const rigName=name=>name.toLowerCase().replace(/[ _]/g,"");

function turnWorld(bone,rotation) {
 const parent=bone.parent.getWorldQuaternion(new Quaternion());
 bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
 bone.updateWorldMatrix(false,true);
}

function aimBone(bone,child,target) {
 const origin=bone.getWorldPosition(new Vector3());
 const from=child.getWorldPosition(new Vector3()).sub(origin).normalize();
 const to=target.clone().sub(origin).normalize();
 turnWorld(bone,new Quaternion().setFromUnitVectors(from,to));
}

function solveArm({shoulder,elbow,wrist},target,pole) {
 const upper=shoulder.getWorldPosition(new Vector3());
 const hinge=elbow.getWorldPosition(new Vector3());
 const hand=wrist.getWorldPosition(new Vector3());
 const upperLength=upper.distanceTo(hinge),lowerLength=hinge.distanceTo(hand);
 const axis=target.clone().sub(upper);
 const distance=MathUtils.clamp(axis.length(),Math.abs(upperLength-lowerLength)+.002,upperLength+lowerLength-.002);
 axis.normalize();
 const bend=pole.clone().sub(upper);
 bend.addScaledVector(axis,-bend.dot(axis)).normalize();
 const depth=(upperLength**2-lowerLength**2+distance**2)/(2*distance);
 const height=Math.sqrt(Math.max(0,upperLength**2-depth**2));
 aimBone(shoulder,elbow,upper.clone().addScaledVector(axis,depth).addScaledVector(bend,height));
 aimBone(elbow,wrist,target);
}

function neutralPalm(arm,forward,lateral) {
 const {digits,wrist,elbow,sign}=arm;
 const {index,middle,pinky}=digits;
 if(!index||!middle||!pinky)return;
 const origin=wrist.getWorldPosition(new Vector3());
 const forearm=origin.clone().sub(elbow.getWorldPosition(new Vector3())).normalize();
 const across=forward.clone().addScaledVector(lateral,-sign*.64).projectOnPlane(forearm).normalize();
 const palmWidth=()=>index.getWorldPosition(new Vector3()).sub(pinky.getWorldPosition(new Vector3()));
 const oldAcross=palmWidth().projectOnPlane(forearm).normalize();
 const twist=Math.atan2(forearm.dot(oldAcross.clone().cross(across)),oldAcross.dot(across));
 turnWorld(elbow,new Quaternion().setFromAxisAngle(forearm,MathUtils.clamp(twist*.61,-.62,.62)));
 const direction=middle.getWorldPosition(new Vector3()).sub(origin).normalize();
 const width=palmWidth().projectOnPlane(direction).normalize();
 const current=new Matrix4().makeBasis(direction,width,new Vector3().crossVectors(direction,width));
 const desired=new Matrix4().makeBasis(forearm,across,new Vector3().crossVectors(forearm,across));
 turnWorld(wrist,new Quaternion().setFromRotationMatrix(desired.multiply(current.invert())));
 for(const digit of [index,digits.ring,pinky]){
  const next=digit?.children.find(bone=>bone.isBone);
  if(!next)continue;
  const start=digit.getWorldPosition(new Vector3());
  const along=next.getWorldPosition(new Vector3()).sub(start).normalize();
  aimBone(digit,next,start.clone().add(along.lerp(forearm,.46).normalize()));
 }
}

export function poseMaleProfileArms(root,{modelId}={}) {
 if(guardedScans.has(modelId))return false;
 const bones=new Map();
 root.updateWorldMatrix(true,true);
 root.traverse(node=>{if(node.isBone)bones.set(rigName(node.name),node)});
 const arms=[["L",1],["R",-1]].map(([side,sign])=>{
  const key=side.toLowerCase();
  const shoulder=bones.get(`bip01${key}upperarm`);
  const elbow=bones.get(`bip01${key}forearm`);
  const wrist=bones.get(`bip01${key}hand`);
  if(!shoulder||elbow?.parent!==shoulder||wrist?.parent!==elbow)return null;
  const digits=Object.fromEntries(["thumb","index","middle","ring","pinky"].map((name,index)=>[
   name,bones.get(`${name}01${key}`)??bones.get(`bip01${key}finger${index}`),
  ]));
  return {side,sign,shoulder,elbow,wrist,digits};
 });
 if(!arms.every(Boolean))return false;

 const reach=OPTION_FOUR_STANDING_REACH;
 if(modelId==="reference-hero-v180" && poseStarterProfileArms({
  root,poseBasketball:targets=>{
   for(const arm of arms)solveArm(arm,targets[arm.side],targets[arm.side+"Elbow"]);
  },
 },reach))return true;

 const rotation=root.getWorldQuaternion(new Quaternion());
 const forward=new Vector3(0,0,1).applyQuaternion(rotation);
 const lateral=new Vector3(1,0,0).applyQuaternion(rotation);
 const shoulders=arms[0].shoulder.getWorldPosition(new Vector3()).sub(arms[1].shoulder.getWorldPosition(new Vector3()));
 const shoulderWidth=Math.abs(shoulders.dot(lateral));
 for(const arm of arms){
  const {side,sign,shoulder,elbow,wrist}=arm;
  const upper=shoulder.getWorldPosition(new Vector3());
  const hinge=elbow.getWorldPosition(new Vector3());
  const length=upper.distanceTo(hinge)+hinge.distanceTo(wrist.getWorldPosition(new Vector3()));
  const match=(referenceWristSpan-shoulderWidth)/(2*length);
  const outward=MathUtils.clamp(MathUtils.lerp(referenceLateral[side],match,.62),.117,.257);
  const direction=new Vector3(sign*outward,-1,referenceForward[side]).normalize().applyQuaternion(rotation);
  const target=upper.clone().addScaledVector(direction,length*reach.reach);
  const pole=new Vector3(sign*reach.elbowLateral,-.45,reach.elbowDepth).multiplyScalar(length).applyQuaternion(rotation).add(upper);
  solveArm(arm,target,pole);
  neutralPalm(arm,forward,lateral);
 }
 return true;
}
