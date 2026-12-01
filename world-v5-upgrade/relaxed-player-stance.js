import * as T from 'three';

export function createRelaxedPlayerStance(root,bones,poseArms){
 const saved=new Map();
 const find=(side,part)=>bones.find(b=>b.name.endsWith(side+'_'+part)||b.name.endsWith(side+' '+part));
 const arms=[['L',1],['R',-1]].map(([side,sign])=>({
  side,sign,hand:find(side,'Hand'),clavicle:find(side,'Clavicle')
 }));
 const curl=[[.06,.09,.06],[.15,.23,.14],[.20,.29,.18],[.23,.34,.21],[.28,.39,.24]];
 let weight=0;

 function restore(){
  for(const [bone,rotation] of saved)bone.quaternion.copy(rotation);
  saved.clear();
 }
 function apply(dt,enabled){
  weight=enabled?T.MathUtils.damp(weight,1,12,Math.min(dt,.15)):0;
  if(!enabled||weight<.001)return;
  for(const bone of bones){
   if(/Clavicle|UpperArm|Forearm|Hand|Finger/i.test(bone.name))saved.set(bone,bone.quaternion.clone());
  }
  root.updateWorldMatrix(true,true);
  const frame=root.getWorldQuaternion(new T.Quaternion());
  const targets={};
  for(const {side,sign,clavicle,hand} of arms){
   if(clavicle){
    const axis=new T.Vector3(0,0,1).applyQuaternion(frame)
     .applyQuaternion(clavicle.parent.getWorldQuaternion(new T.Quaternion()).invert());
    clavicle.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,-sign*.16*weight));
    clavicle.updateWorldMatrix(false,true);
   }
   if(!hand)continue;
   targets[side]=hand.getWorldPosition(new T.Vector3()).lerp(root.localToWorld(new T.Vector3(sign*.267,.875,.034)),weight);
   targets[side+'Elbow']=root.localToWorld(new T.Vector3(sign*.258,1.16,-.062));
  }
  poseArms(targets);
  for(const {sign,hand} of arms){
   if(!hand)continue;
   // The hand rig uses +X along the fingers and +Y toward the palm.
   const along=new T.Vector3(-sign*.09,-1,.08).normalize();
   const inward=new T.Vector3(-sign,0,.10);
   inward.addScaledVector(along,-inward.dot(along)).normalize();
   const across=new T.Vector3().crossVectors(along,inward);
   const orientation=frame.clone().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(along,inward,across)));
   hand.quaternion.slerp(hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation),weight);
   for(const base of hand.children){
    const digit=base.name.match(/Finger([0-4])$/);
    if(!digit)continue;
    let joint=base;
    for(const bend of curl[Number(digit[1])]){
     if(!joint)break;
     joint.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),bend*weight));
     joint=joint.children.find(child=>child.isBone);
    }
   }
  }
  root.updateWorldMatrix(true,true);
 }
 return {restore,apply};
}
