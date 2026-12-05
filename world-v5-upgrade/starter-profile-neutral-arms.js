import { Matrix4, Quaternion, Vector3 } from "three";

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
  const elbowPole = new Vector3(sign*.059,-.45,-.10).multiplyScalar(reach).applyQuaternion(rotation);
  targets[side] = top.clone().addScaledVector(hangingReach,reach*.998);
  targets[side+"Elbow"] = top.clone().add(elbowPole);
 }
 model.poseBasketball(targets);

 for (const {side,sign,wrist,elbow,index,middle,little,joint} of arms) {
  const point = wrist.getWorldPosition(new Vector3());
  const fittedAlong = middle.getWorldPosition(new Vector3()).sub(point).normalize();
  const fittedAcross = index.getWorldPosition(new Vector3()).sub(little.getWorldPosition(new Vector3()));
  const forearm = point.clone().sub(elbow.getWorldPosition(new Vector3())).normalize();
  // Offset the relaxed finger curl so the fingertips fall nearly below the wrist in profile.
  const along = forearm.addScaledVector(forward,.123).addScaledVector(lateral,sign*.078).normalize();
  // Let the palms face inward and slightly back as the arms hang.
  // This exposes the knuckles in the front view without flexing the wrists.
  const across = forward.clone().addScaledVector(lateral,-sign*.77);
  const before = orientation(fittedAlong,fittedAcross);
  const after = orientation(along,across);
  const parent = wrist.parent.getWorldQuaternion(new Quaternion());
  wrist.quaternion.premultiply(parent.clone().invert().multiply(after.multiply(before.invert())).multiply(parent));
  wrist.updateWorldMatrix(false,true);
  const palmward = along.clone().cross(across).normalize().multiplyScalar(sign);
  relaxFingers(side,joint,along,across,palmward);
 }
 return true;
}

function orientation(along,across) {
 const width = across.addScaledVector(along,-across.dot(along)).normalize();
 const normal = new Vector3().crossVectors(along,width).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along,width,normal));
}


// Only the static profile pose takes these mild, individual finger bends.
// The original authored hand skin and the live animation tracks are retained.
function relaxFingers(side,joint,along,across,palmward) {
 const digit=(finger,section=0)=>joint(`Starter_${side}_Finger${finger}${section||""}`);
 const spreadAxis=new Vector3().crossVectors(along,across).normalize();
 const flexAxis=new Vector3().crossVectors(along,palmward).normalize();
 // Converge gradually in both joints, retaining the knuckle spacing and mild curl.
 for(const [finger,baseAdduction,midAdduction] of [[1,-.109,-.118],[2,-.015,-.028],[3,.036,.028],[4,.153,.128]]) {
  turnJoint(digit(finger),spreadAxis,baseAdduction);
  turnJoint(digit(finger,1),spreadAxis,midAdduction);
  turnJoint(digit(finger,1),flexAxis,.075);
  turnJoint(digit(finger,2),flexAxis,.032);
 }
 const thumb=digit(0), tip=digit(0,2), neighbor=digit(1,1);
 if(!thumb||!tip||!neighbor)return;
 const root=thumb.getWorldPosition(new Vector3());
 const end=tip.getWorldPosition(new Vector3());
 const limb=end.clone().sub(root);
 const towards=neighbor.getWorldPosition(new Vector3()).sub(end);
 const bend=new Vector3().crossVectors(limb,towards).normalize();
 turnJoint(thumb,bend,.172);
}

function turnJoint(joint,worldAxis,radians) {
 if(!joint?.parent||!radians||worldAxis.lengthSq()<.95)return;
 const axis=worldAxis.clone().applyQuaternion(joint.parent.getWorldQuaternion(new Quaternion()).invert());
 joint.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis,radians));
 joint.updateWorldMatrix(false,true);
}
