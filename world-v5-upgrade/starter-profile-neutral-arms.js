import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";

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
  return {side,sign,wrist,elbow:wrist.parent,shoulder:wrist.parent.parent,index,middle,little,joint};
 });
 if (!arms.every(Boolean)) return false;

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
  const elbowPole = new Vector3(sign*.057,-.45,-.10).multiplyScalar(reach).applyQuaternion(rotation);
  targets[side] = top.clone().addScaledVector(hangingReach,reach*.991);
  targets[side+"Elbow"] = top.clone().add(elbowPole);
 }
 model.poseBasketball(targets);

 for (const {side,sign,wrist,elbow,index,middle,little,joint} of arms) {
  const point = wrist.getWorldPosition(new Vector3());
  const forearm = point.clone().sub(elbow.getWorldPosition(new Vector3())).normalize();
  const along = forearm.clone().addScaledVector(forward,.032).normalize();
  const across = forward.clone().addScaledVector(lateral,-sign*.32);
  across.addScaledVector(along,-across.dot(along)).normalize();
  // Distribute the turn into the forearm so the wrist graft doesn't take the whole twist.
  const palmWidth = () => index.getWorldPosition(new Vector3()).sub(little.getWorldPosition(new Vector3()));
  const oldWidth = palmWidth();
  oldWidth.addScaledVector(forearm,-oldWidth.dot(forearm)).normalize();
  const twist = Math.atan2(forearm.dot(oldWidth.clone().cross(across)), oldWidth.dot(across));
  turnJoint(elbow,forearm,MathUtils.clamp(twist*.6,-.40,.40));
  const fittedAlong = middle.getWorldPosition(new Vector3()).sub(point).normalize();
  const fittedAcross = palmWidth();
  const before = orientation(fittedAlong,fittedAcross);
  const after = orientation(along,across);
  turnJointBy(wrist,after.multiply(before.invert()));
  const palmward = along.clone().cross(across).normalize().multiplyScalar(sign);
  relaxFingers(side,joint,along,across,palmward);
 }
 return true;
}

function orientation(along,across) {
 const width = across.clone().addScaledVector(along,-across.dot(along)).normalize();
 const normal = new Vector3().crossVectors(along,width).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along,width,normal));
}


function relaxFingers(side,joint,along,across,palmward) {
 const digit=(finger,section=0)=>joint(`Starter_${side}_Finger${finger}${section||""}`);
 const flexAxis=new Vector3().crossVectors(along,palmward).normalize();
 // Aim each knuckle from the same hand frame, so the pose doesn't compound
 // the bends already present in the sculpted rest shape.
 const restingBends=[
  [1,.10,.31,-.26,-.34],
  [2,.12,.32,-.105,-.10],
  [3,.15,.36,-.045,.028],
  [4,.18,.42,.16,.22],
 ];
 const target = (curl,spread) => along.clone().addScaledVector(palmward,curl).addScaledVector(across,spread).normalize();
 for(const [finger,baseCurl,midCurl,baseSpread,midSpread] of restingBends) {
  aimSegment(digit(finger),digit(finger,1),target(baseCurl,baseSpread));
  aimSegment(digit(finger,1),digit(finger,2),target(midCurl,midSpread));
  turnJoint(digit(finger,2),flexAxis,.027);
 }
 const thumb=digit(0), tip=digit(0,2), neighbor=digit(1,1);
 if(!thumb||!tip||!neighbor)return;
 const root=thumb.getWorldPosition(new Vector3());
 const end=tip.getWorldPosition(new Vector3());
 const limb=end.clone().sub(root);
 const towards=neighbor.getWorldPosition(new Vector3()).sub(end);
 const bend=new Vector3().crossVectors(limb,towards).normalize();
 turnJoint(thumb,bend,.18);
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
