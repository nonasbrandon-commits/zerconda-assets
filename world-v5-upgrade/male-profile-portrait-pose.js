import {Matrix4, Quaternion, Vector3} from "three";
import {poseMaleProfileArms} from "./male-profile-standing-arms.js?v=20261205-profile-balance";
import {MALE_PROFILE_STANCE, poseMaleProfileStance} from "./male-profile-standing-pose.js?v=20261205-wardrobe-fitting";

function levelShoulders(root,joinedWrist) {
 const bones=[];
 root.traverse(bone=>{if(bone.isBone)bones.push(bone)});
 // On the Bip01 scans, the lowest spine joint also carries both thighs.
 // The Casual Confidence scan needs the pelvis and torso to turn together.
 const pivot=bones.find(bone=>(joinedWrist?/[ _]pelvis$/i:/(?:[ _]spine1|^spine_01)$/i).test(bone.name));
 const left=bones.find(bone=>/L[ _]UpperArm$/i.test(bone.name));
 const right=bones.find(bone=>/R[ _]UpperArm$/i.test(bone.name));
 const head=bones.find(bone=>/(?:[ _]head|^head)$/i.test(bone.name));
 if(!pivot?.parent||!left||!right)return;

 const leftShoulder=left.getWorldPosition(new Vector3());
 const rightShoulder=right.getWorldPosition(new Vector3());
 const center=leftShoulder.clone().lerp(rightShoulder,.5);
 if(head)center.lerp(head.getWorldPosition(new Vector3()),.65);
 const up=center.sub(pivot.getWorldPosition(new Vector3())).normalize();
 const across=leftShoulder.sub(rightShoulder).projectOnPlane(up).normalize();
 if(up.lengthSq()<.9||across.lengthSq()<.9)return;

 const forward=across.clone().cross(up);
 const torso=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,up,forward));
 const turn=root.getWorldQuaternion(new Quaternion()).multiply(torso.invert());
 const shoes=joinedWrist?bones.filter(bone=>/[LR][ _]Foot$/i.test(bone.name))
  .map(foot=>[foot,foot.getWorldQuaternion(new Quaternion())]):[];
 const parent=pivot.parent.getWorldQuaternion(new Quaternion());
 pivot.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
 pivot.updateWorldMatrix(false,true);
 for(const [foot,rotation] of shoes){
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(rotation));
  foot.updateWorldMatrix(false,true);
 }
}

export function poseMaleProfilePortrait(root,{modelId,stanceBaked=false}={}) {
 const joinedWrist=modelId==="profile-scan-casual-confidence";
 root.updateWorldMatrix(true,true);
 levelShoulders(root,joinedWrist);
 if(!stanceBaked){
  const stance=joinedWrist?{...MALE_PROFILE_STANCE,balanceKnees:true,floorLevel:0,levelSoleRoll:true,alignSoleYaw:true}:MALE_PROFILE_STANCE;
  poseMaleProfileStance({root},stance);
 }
 poseMaleProfileArms(root,{modelId});
}
