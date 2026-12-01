import * as THREE from 'three';

const footClearance=new WeakMap();

export function poseBeachVisitorOnLounger(model,bones,seat,settledPose=true){
 const find=(side,part)=>{
  const mixamo=(side==='L'?'Left':'Right')+({Thigh:'UpLeg',Calf:'Leg',UpperArm:'Arm',Forearm:'ForeArm',Toe:'ToeBase'}[part]||part);
  return bones.find(b=>{
   const name=b.name.replace(/[^a-z0-9]/gi,'');
   return name.endsWith(side+part)||name.endsWith(mixamo);
  });
 };
 const hips=bones.find(b=>/pelvis$|hips$/i.test(b.name));
 if(!hips||!model.parent)return;
 const yaw=seat.facing??0;
 const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 const across=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const up=new THREE.Vector3(0,1,0);
 const target=(x,y,z)=>new THREE.Vector3(seat.x,seat.sitHeight+y,seat.z).addScaledVector(across,x).addScaledVector(forward,z);
 const position=bone=>bone.getWorldPosition(new THREE.Vector3());
 function aim(joint,from,to){
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
  const parent=joint.parent.getWorldQuaternion(new THREE.Quaternion());
  const rotation=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
  joint.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
  joint.updateWorldMatrix(false,true);
 }
 function reach(first,middle,end,goal,pole){
  const a=position(first),b=position(middle),c=position(end),upper=a.distanceTo(b),lower=b.distanceTo(c);
  if(upper<.01||lower<.01)return;
  const axis=goal.clone().sub(a),length=THREE.MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.01,upper+lower-.005);
  axis.normalize();
  const along=(upper**2-lower**2+length**2)/(2*length);
  const offset=Math.sqrt(Math.max(0,upper**2-along**2));
  const bend=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize();
  const joint=a.clone().addScaledVector(axis,along).addScaledVector(bend,offset);
  const reached=a.clone().addScaledVector(axis,length);
  aim(first,b.sub(a),joint.sub(a));
  const now=position(middle);
  aim(middle,position(end).sub(now),reached.sub(now));
 }
 model.updateWorldMatrix(true,true);
 const current=model.parent.worldToLocal(position(hips));
 const settled=model.parent.worldToLocal(target(0,.125,.045));
 model.position.add(settled.sub(current));
 model.updateWorldMatrix(false,true);
 const spine=bones.find(b=>/spine$/i.test(b.name));
 const chest=bones.find(b=>/spine2$|chest$/i.test(b.name))||bones.find(b=>/neck$/i.test(b.name));
 if(spine&&chest)aim(spine,position(chest).sub(position(spine)),up.clone().addScaledVector(forward,-.63));
 let clearance=footClearance.get(model);
 if(!clearance){clearance={};footClearance.set(model,clearance);}
 for(const side of ['L','R']){
  const thigh=find(side,'Thigh'),calf=find(side,'Calf'),foot=find(side,'Foot');
  if(!thigh||!calf||!foot)continue;
  const sign=Math.sign(position(thigh).sub(position(hips)).dot(across))||(side==='L'?1:-1);
  const length=position(thigh).distanceTo(position(calf))+position(calf).distanceTo(position(foot));
  const toe=find(side,'Toe')||foot.children.find(b=>b.isBone&&/toe/i.test(b.name));
  const extend=height=>{
   reach(thigh,calf,foot,target(sign*.125,height,Math.min(.94,.045+length*.93)),up.clone().addScaledVector(across,sign*.10));
   if(toe)aim(foot,position(toe).sub(position(foot)),forward.clone().addScaledVector(up,.12).addScaledVector(across,sign*.07));
  };
  extend(clearance[side]??(settledPose?.095:.145));
  if(settledPose&&clearance[side]===undefined){
   // The imported rigs have different ankle pivots and sole thicknesses.
   // Calibrate against the posed mesh once per loaded character.
   let sole=Infinity;
   model.updateMatrixWorld(true);
   const vertex=new THREE.Vector3();
   model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    const footIndex=mesh.skeleton.bones.indexOf(foot),toeIndex=toe?mesh.skeleton.bones.indexOf(toe):-1;
    if(footIndex<0)return;
    for(let i=0;i<position.count;i++){
     let weight=0;
     for(let j=0;j<4;j++){
      const index=skinIndex.getComponent(i,j);
      if(index===footIndex||index===toeIndex)weight+=skinWeight.getComponent(i,j);
     }
     if(weight>.65)sole=Math.min(sole,mesh.getVertexPosition(i,vertex).applyMatrix4(mesh.matrixWorld).y);
    }
   });
   clearance[side]=Number.isFinite(sole)?THREE.MathUtils.clamp(.095+seat.sitHeight+.018-sole,.065,.20):.115;
   extend(clearance[side]);
  }
  const arm=find(side,'UpperArm'),elbow=find(side,'Forearm'),hand=find(side,'Hand');
  if(arm&&elbow&&hand){
   const palm=position(thigh).lerp(position(calf),.64).addScaledVector(up,.11);
   reach(arm,elbow,hand,palm,across.clone().multiplyScalar(sign).addScaledVector(up,-.35));
   const fingers=hand.children.find(b=>b.isBone&&/middle|index|finger/i.test(b.name));
   if(fingers)aim(hand,position(fingers).sub(position(hand)),forward.clone().addScaledVector(up,-.09));
  }
 }
 model.updateWorldMatrix(false,true);
}
