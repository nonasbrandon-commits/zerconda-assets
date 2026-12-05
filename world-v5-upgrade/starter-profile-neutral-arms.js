import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { fitCreatorStandingArms } from "./starter-profile-sleeves.js?v=20261205-creator-arm";
import { fitStarterWatch } from "./starter-profile-watch.js?v=20261205-anatomy-arm";

// The standing profile shows the fitted starter in a low-flexion neutral pose.
// Gameplay uses its own idle, movement and interaction poses.
export function poseStarterProfileArms(model,reachDirection={lateral:.039,forward:.211}) {
 const root = model.root;
 const arms = [["L",1],["R",-1]].map(([side,sign]) => {
  const mesh = root.getObjectByName("Fitted starter hand " + side);
  if (!mesh?.isSkinnedMesh) return null;
  const joint = name => mesh.skeleton.getBoneByName(name);
  const wrist = joint("Bip01_" + side + "_Hand");
  const index = joint("Starter_" + side + "_Finger1");
  const middle = joint("Starter_" + side + "_Finger2");
  const little = joint("Starter_" + side + "_Finger4");
  if (!wrist?.parent?.parent || !index || !middle || !little) return null;
  return {side,sign,mesh,wrist,elbow:wrist.parent,shoulder:wrist.parent.parent,index,middle,little,joint};
 });
 if (!arms.every(Boolean)) return false;

 const uploaded=arms.every(({wrist})=>wrist.userData.uploadedArm);
 // The authored palm is wider at the thumb. Clear the cargo pocket by
 // moving the resting wrists a little forward, preserving the uploaded fingers.
 if(uploaded)reachDirection={...reachDirection,lateral:.148,forward:.224};
 root.updateWorldMatrix(true, true);
 const rotation = root.getWorldQuaternion(new Quaternion());
 const forward = new Vector3(0,0,1).applyQuaternion(rotation);
 const lateral = new Vector3(1,0,0).applyQuaternion(rotation);
 const targets = {};
 for (const {side,sign,wrist,elbow,shoulder} of arms) {
  const top = shoulder.getWorldPosition(new Vector3());
  const hinge = elbow.getWorldPosition(new Vector3());
  const end = wrist.getWorldPosition(new Vector3());
  const reach = top.distanceTo(hinge) + hinge.distanceTo(end);
  const lateralReach = reachDirection.sideLateral?.[side] ?? reachDirection.lateral;
  const hangingReach = new Vector3(sign*lateralReach,-1,reachDirection.forward).normalize().applyQuaternion(rotation);
  const elbowPole = new Vector3(sign*(reachDirection.elbowLateral??.067),-.45,reachDirection.elbowDepth??-.052)
   .multiplyScalar(reach).applyQuaternion(rotation);
  targets[side] = top.clone().addScaledVector(hangingReach,reach*(reachDirection.reach??.991));
  targets[side+"Elbow"] = top.clone().add(elbowPole);
 }
 model.poseBasketball(targets);

 for (const {side,sign,wrist,elbow,index,middle,little,joint} of arms) {
  const point = wrist.getWorldPosition(new Vector3());
  const forearm = point.clone().sub(elbow.getWorldPosition(new Vector3())).normalize();
  const along = forearm.clone().addScaledVector(forward,wrist.userData.referenceFingers ? -.103 : .014).normalize();
  const across = forward.clone().addScaledVector(lateral,-sign*(wrist.userData.referenceFingers ? .72 : .07));
  across.addScaledVector(along,-across.dot(along)).normalize();
  // Distribute the turn into the forearm so the wrist graft doesn't take the whole twist.
  const palmWidth = () => index.getWorldPosition(new Vector3()).sub(little.getWorldPosition(new Vector3()));
  const oldWidth = palmWidth();
  oldWidth.addScaledVector(forearm,-oldWidth.dot(forearm)).normalize();
  const twist = Math.atan2(forearm.dot(oldWidth.clone().cross(across)), oldWidth.dot(across));
  turnJoint(elbow,forearm,MathUtils.clamp(twist*.85,-.92,.92));
  const fittedAlong = middle.getWorldPosition(new Vector3()).sub(point).normalize();
  const fittedAcross = palmWidth();
  const before = orientation(fittedAlong,fittedAcross);
  const after = orientation(along,across);
  turnJointBy(wrist,after.multiply(before.invert()));
  const palmward = along.clone().cross(across).normalize().multiplyScalar(sign);
  if(!wrist.userData.uploadedArm)relaxFingers(side,joint,along,across,palmward,wrist.userData.referenceFingers);
 }
 if(arms.every(({wrist})=>wrist.userData.referenceFingers && !wrist.userData.uploadedArm) && fitCreatorStandingArms(arms.map(({mesh})=>mesh))){
  fitStarterWatch(root);
 }
 return true;
}

function orientation(along,across) {
 const width = across.clone().addScaledVector(along,-across.dot(along)).normalize();
 const normal = new Vector3().crossVectors(along,width).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along,width,normal));
}


function relaxFingers(side,joint,along,across,palmward,reference) {
 const digit=(finger,section=0)=>joint(`Starter_${side}_Finger${finger}${section||""}`);
 const flexAxis=new Vector3().crossVectors(along,palmward).normalize();
 // Aim each knuckle from the same hand frame, so the pose doesn't compound
 // the bends already present in the sculpted rest shape.
 const restingBends=reference ? [
  [1,.10,.32,.085,.072,.07],
  [2,.14,.35,.021,.012,.09],
  [3,.18,.39,-.028,-.024,.11],
  [4,.23,.44,-.063,-.049,.12],
 ] : [
  [1,.08,.23,-.39,-.39,.08],
  [2,.10,.26,-.105,-.11,.09],
  [3,.14,.30,-.020,.043,.10],
  [4,.17,.34,.25,.28,.11],
 ];
 const target = (curl,spread) => along.clone().addScaledVector(palmward,curl).addScaledVector(across,spread).normalize();
 for(const [finger,baseCurl,midCurl,baseSpread,midSpread,tipCurl] of restingBends) {
  aimSegment(digit(finger),digit(finger,1),target(baseCurl,baseSpread));
  aimSegment(digit(finger,1),digit(finger,2),target(midCurl,midSpread));
  turnJoint(digit(finger,2),flexAxis,tipCurl);
 }
 const thumb=digit(0), thumbBend=digit(0,1), thumbTip=digit(0,2), indexBase=digit(1);
 if(!thumb||!thumbBend||!thumbTip||!indexBase)return;
 const point=thumb.getWorldPosition(new Vector3());
 const tip=thumbTip.getWorldPosition(new Vector3());
 const targetPoint=indexBase.getWorldPosition(new Vector3())
  .addScaledVector(across,reference ? .011 : .018).addScaledVector(along,.005).addScaledVector(palmward,.009);
 const current=tip.sub(point).normalize();
 const desired=targetPoint.sub(point).normalize();
 const bend=new Vector3().crossVectors(current,desired).normalize();
 turnJoint(thumb,bend,Math.min(.60,current.angleTo(desired)*.9));
 turnJoint(thumbBend,flexAxis,.10);
 if(reference){
  const tipside=indexBase.getWorldPosition(new Vector3()).lerp(digit(1,1).getWorldPosition(new Vector3()),.35)
   .addScaledVector(across,.012).addScaledVector(palmward,.014);
  const middle=thumbBend.getWorldPosition(new Vector3());
  const direction=thumbTip.getWorldPosition(new Vector3()).sub(middle).normalize()
   .lerp(tipside.sub(middle).normalize(),.52).normalize();
  aimSegment(thumbBend,thumbTip,direction);
 }
}

function aimSegment(joint,next,direction) {
 if(!joint||!next)return;
 const current=next.getWorldPosition(new Vector3()).sub(joint.getWorldPosition(new Vector3())).normalize();
 turnJointBy(joint,new Quaternion().setFromUnitVectors(current,direction));
}

function turnJoint(joint,worldAxis,radians) {
 if(!joint?.parent||!radians||worldAxis.lengthSq()<.95)return;
 turnJointBy(joint,new Quaternion().setFromAxisAngle(worldAxis,radians));
}

function turnJointBy(joint,worldRotation) {
 const parent=joint.parent.getWorldQuaternion(new Quaternion());
 joint.quaternion.premultiply(parent.clone().invert().multiply(worldRotation).multiply(parent));
 joint.updateWorldMatrix(false,true);
}
