import * as THREE from 'three';

export function solveHospitalArm(group,side,upper,fore,hand,goal,rotate){
 const position=node=>node.getWorldPosition(new THREE.Vector3());
 const shoulder=position(upper), elbow=position(fore), wrist=position(hand);
 const upperLength=shoulder.distanceTo(elbow), foreLength=elbow.distanceTo(wrist);
 if(upperLength<.001||foreLength<.001)return;
 const direction=goal.clone().sub(shoulder);
 const reach=direction.length();
 if(reach<.001)return;
 direction.divideScalar(reach);
 const distance=THREE.MathUtils.clamp(reach,Math.abs(upperLength-foreLength)+.001,(upperLength+foreLength)*.97);
 // Bias the elbow down and a little away from the torso.
 const pole=new THREE.Vector3(side==='L'?.36:-.36,-1,-.16).applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
 pole.addScaledVector(direction,-pole.dot(direction)).normalize();
 const along=(upperLength**2-foreLength**2+distance**2)/(2*distance);
 const across=Math.sqrt(Math.max(0,upperLength**2-along**2));
 const desiredElbow=shoulder.clone().addScaledVector(direction,along).addScaledVector(pole,across);
 const desiredHand=shoulder.clone().addScaledVector(direction,distance);
 rotate(upper,elbow.clone().sub(shoulder),desiredElbow.sub(shoulder));
 const movedElbow=position(fore);
 rotate(fore,position(hand).sub(movedElbow),desiredHand.sub(movedElbow));
}
