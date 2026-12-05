import { Matrix4, Quaternion, Vector3 } from "three";

// The standing profile shows the fitted starter in a low-flexion neutral pose.
// Gameplay uses its own idle, movement and interaction poses.
export function poseStarterProfileArms(model) {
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
  return {side,sign,wrist,elbow:wrist.parent,shoulder:wrist.parent.parent,index,middle,little};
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
  const hangingReach = new Vector3(sign*.078,-1,.258).normalize().applyQuaternion(rotation);
  const elbowPole = new Vector3(sign*.11,-.45,-.12).multiplyScalar(reach).applyQuaternion(rotation);
  targets[side] = top.clone().addScaledVector(hangingReach,reach*.992);
  targets[side+"Elbow"] = top.clone().add(elbowPole);
 }
 model.poseBasketball(targets);

 for (const {sign,wrist,elbow,index,middle,little} of arms) {
  const point = wrist.getWorldPosition(new Vector3());
  const fittedAlong = middle.getWorldPosition(new Vector3()).sub(point).normalize();
  const fittedAcross = index.getWorldPosition(new Vector3()).sub(little.getWorldPosition(new Vector3()));
  const forearm = point.clone().sub(elbow.getWorldPosition(new Vector3())).normalize();
  const along = forearm.addScaledVector(forward,-.065).normalize();
  const across = forward.clone().addScaledVector(lateral,sign*.09);
  const before = orientation(fittedAlong,fittedAcross);
  const after = orientation(along,across);
  const parent = wrist.parent.getWorldQuaternion(new Quaternion());
  wrist.quaternion.premultiply(parent.clone().invert().multiply(after.multiply(before.invert())).multiply(parent));
  wrist.updateWorldMatrix(false,true);
 }
 return true;
}

function orientation(along,across) {
 const width = across.addScaledVector(along,-across.dot(along)).normalize();
 const normal = new Vector3().crossVectors(along,width).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along,width,normal));
}
