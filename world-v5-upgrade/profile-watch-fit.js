import { Matrix4, Raycaster, Vector3 } from 'three';

const bandRadius = .028;
const wristOffset = .021;
const caseBed = .025;
const skinComponents = ['getX', 'getY', 'getZ', 'getW'];
const originalParts = new WeakMap();

export function profileHasNativeWatch(modelId) {
 return modelId === 'profile-scan-gangster';
}

function quantile(samples, fraction) {
 return samples[Math.round((samples.length - 1) * fraction)];
}

function clamp(value, lower, upper) {
 return Math.min(Math.max(value, lower), upper);
}

function wristSurface(root, wrist, hand, axis, across, outward, scale) {
 const samples = [], surfaces = [];
 const vertex = new Vector3();
 root.traverseVisible(mesh => {
  if (!mesh.isSkinnedMesh || mesh.userData.profileScanClothing === 'denim') return;
  const geometry = mesh.geometry;
  const { position, skinIndex, skinWeight } = geometry.attributes;
  if (!position || !skinIndex || !skinWeight) return;
  const skeleton = mesh.skeleton;
  const joint = skeleton.bones.indexOf(wrist);
  const arm = skeleton.bones.indexOf(wrist.parent);
  if (joint < 0 || arm < 0) return;
  const usedVertices = geometry.index ? new Uint8Array(position.count) : null;
  if (usedVertices) for (const index of geometry.index.array) usedVertices[index] = 1;
  surfaces.push(mesh);
  skeleton.update();
  for (let index = 0; index < position.count; index++) {
   if (usedVertices && !usedVertices[index]) continue;
   let weight = 0;
   for (const component of skinComponents) {
    const bound = skinIndex[component](index);
    if (bound === joint || bound === arm) weight += skinWeight[component](index);
   }
   if (weight < .7) continue;
   mesh.getVertexPosition(index, vertex).applyMatrix4(mesh.matrixWorld).sub(hand).divideScalar(scale);
   const y = vertex.dot(axis);
   if (Math.abs(y + wristOffset) > .020 || vertex.lengthSq() > .075 ** 2) continue;
   samples.push([vertex.dot(across), y, vertex.dot(outward)]);
  }
 });
 return { samples, surfaces };
}

function section(samples, plane) {
 const points = samples.filter(point => Math.abs(point[1] - plane) < .009);
 if (points.length < 8) return null;
 const initialCenter = [0, 2].map(component => {
  const values = points.map(point => point[component]).sort((a, b) => a - b);
  return clamp(quantile(values, .5), -.035, .035);
 });
 const aroundCenter = points.filter(([x, , z]) => Math.hypot(x - initialCenter[0], z - initialCenter[1]) < .045);
 const fit = [0, 2].map(component => {
  const values = (aroundCenter.length >= 8 ? aroundCenter : points).map(point => point[component]).sort((a, b) => a - b);
  const low = quantile(values, .06), high = quantile(values, .94);
  return [clamp((low + high) / 2, -.035, .035), clamp((high - low) / 2, .019, .028)];
 });
 return { fit, plane };
}

function visibleWristDepth(surfaces, center, outward, scale) {
 const origin = center.clone().addScaledVector(outward, .095 * scale);
 const ray = new Raycaster(origin, outward.clone().negate(), .019 * scale, .098 * scale);
 const hit = ray.intersectObjects(surfaces, false)[0];
 return hit ? hit.point.clone().sub(center).dot(outward) / scale : 0;
}

/** Fit the existing watch prop to the active forearm and leave scanned jewelry alone. */
export function fitProfileWristwatch(root, watch, wrist, modelId) {
 const forearm = wrist?.parent;
 if (!forearm) return false;
 if (profileHasNativeWatch(modelId)) {
  watch.visible = false;
  forearm.add(watch);
  return true;
 }
 // Keep the dial at its physical size when the strap conforms to a new wrist.
 const band = watch.children.find(part => part.geometry?.type === 'TorusGeometry');
 if (!band) return false;

 root.updateMatrixWorld(true);
 const hand = wrist.getWorldPosition(new Vector3());
 const axis = hand.clone().sub(forearm.getWorldPosition(new Vector3())).normalize();
 const scale = root.getWorldScale(new Vector3()).y;
 const side = Math.sign(root.worldToLocal(hand.clone()).x) || 1;
 const outward = new Vector3(side, 0, 0).transformDirection(root.matrixWorld);
 outward.addScaledVector(axis, -outward.dot(axis)).normalize();
 if (axis.lengthSq() < .5 || outward.lengthSq() < .5 || scale <= 0) return false;
 const across = new Vector3().crossVectors(axis, outward).normalize();
 const { samples, surfaces } = wristSurface(root, wrist, hand, axis, across, outward, scale);
 const measured = section(samples, -wristOffset) || section(samples, -.012) || section(samples, -.030);
 const { fit: [[u, width], [v, depth]], plane } = measured ?? { fit: [[0, .024], [0, .020]], plane: -wristOffset };
 const center = hand.clone().addScaledVector(axis, plane * scale)
  .addScaledVector(across, u * scale).addScaledVector(outward, v * scale);
 // Casual Confidence's native Profile surface is displaced by its standing shader.
 const dorsal = modelId === 'profile-scan-casual-confidence' && !surfaces.some(mesh => mesh.userData.profileScanClothing)
  ? depth : visibleWristDepth(surfaces, center, outward, scale);
 const rise = clamp(dorsal - depth - .002, 0, .030);
 const dialSeat = Math.max(depth + .003, dorsal - rise + .0015);

 band.scale.set((width + .001) / bandRadius, (depth + .001) / bandRadius, 2.4);
 for (const part of watch.children) {
  if (part === band) continue;
  if (!originalParts.has(part)) originalParts.set(part, part.position.clone());
  const original = originalParts.get(part);
  part.position.set(original.x * .9, original.y * .9, original.z + dialSeat - caseBed);
  part.scale.set(.9, .9, 1);
 }
 watch.removeFromParent();
 watch.position.copy(center).addScaledVector(outward, rise * scale);
 watch.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(across, axis, outward));
 watch.scale.setScalar(scale);
 watch.updateMatrixWorld(true);
 forearm.attach(watch);
 return true;
}
