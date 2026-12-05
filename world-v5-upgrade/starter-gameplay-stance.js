import { MathUtils } from "three";

// The fitted starter hands use the profile rig's actual palm and knuckle axes.
export function createStarterGameplayStance(actor, poseArms) {
 const bones = new Set();
 for (const side of ["L","R"]) {
  const mesh = actor.root.getObjectByName("Fitted starter hand " + side);
  const wrist = mesh?.skeleton?.getBoneByName("Bip01_" + side + "_Hand");
  if (!wrist?.parent?.parent) return null;
  bones.add(wrist).add(wrist.parent).add(wrist.parent.parent);
  for (const bone of mesh.skeleton.bones) {
   if (bone.name.startsWith("Starter_" + side + "_Finger")) bones.add(bone);
  }
 }
 const joints = [...bones].map(bone => ({
  bone, animated: bone.quaternion.clone(), resting: bone.quaternion.clone(),
 }));
 let weight = 0;
 let applied = false;
 let restingPoseReady = false;

 function restore() {
  if (!applied) return;
  for (const {bone,animated} of joints) bone.quaternion.copy(animated);
  applied = false;
 }

 function apply(dt, enabled, ordinaryWorldIdle) {
  if (!enabled || !ordinaryWorldIdle) {
   weight = 0;
   restingPoseReady = false;
   return;
  }
  weight = MathUtils.damp(weight, 1, 12, Math.min(dt, .15));
  if (weight < .001) return;
  for (const {bone,animated} of joints) animated.copy(bone.quaternion);
  applied = true;
  if (!restingPoseReady) {
   if (!poseArms(actor)) {
    restore();
    return;
   }
   for (const {bone,resting} of joints) resting.copy(bone.quaternion);
   restingPoseReady = true;
  }
  for (const {bone,animated,resting} of joints) bone.quaternion.copy(animated).slerp(resting,weight);
 }

 return {restore,apply};
}
