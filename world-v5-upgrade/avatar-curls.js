// Curly hair for the shared male body: springy ringlets grown from the scalp.
// The roots are sampled on the body's scalp (scalp-mask.webp, R channel, in
// the body's UV layout) after the preset's morphs, so the curls sit on every
// head shape. The mesh is built in the head bone's space and rides on it.
import {BufferGeometry, Color, Float32BufferAttribute, Matrix3, Matrix4, Mesh, MeshStandardMaterial, Uint32BufferAttribute, Vector3} from "three";

const HEAD_BONE = "Bip01_Head";
export const CURLS_MESH = "zm_curls";

let maskData = null;
function readMask(image) {
 if (maskData?.image === image) return maskData;
 const canvas = document.createElement("canvas");
 canvas.width = image.width; canvas.height = image.height;
 const context = canvas.getContext("2d", {willReadFrequently: true});
 context.drawImage(image, 0, 0);
 maskData = {image, width: image.width, height: image.height, pixels: context.getImageData(0, 0, image.width, image.height).data};
 return maskData;
}
// glTF UVs: v = 0 is the top row of the image (textures load with flipY off).
function maskAt(mask, u, v) {
 const x = Math.min(mask.width - 1, Math.max(0, Math.floor(u * mask.width)));
 const y = Math.min(mask.height - 1, Math.max(0, Math.floor(v * mask.height)));
 return mask.pixels[(y * mask.width + x) * 4] / 255;
}

function random(seed) {
 return () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
 };
}
// Curl length: fullest on the crown, short at the sides, nape and hairline.
const curlLength = (top, coverage) => (.016 + .022 * smooth(-.3, .75, top)) * (.5 + .5 * smooth(.45, .85, coverage));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Build (or rebuild) the curls on a shared-body avatar.
 * Returns false when the body, head bone or mask is not ready.
 */
export function buildSharedCurls(root, maskImage, {color = "#211c1a", seed = 7} = {}) {
 let body = null;
 root.traverse(mesh => { if (!body && mesh.isSkinnedMesh && mesh.name === "Body") body = mesh; });
 if (!body || !maskImage?.width) return false;
 const boneIndex = body.skeleton.bones.findIndex(bone => bone.name === HEAD_BONE);
 if (boneIndex < 0) return false;
 const bone = body.skeleton.bones[boneIndex];
 removeSharedCurls(root);

 const mask = readMask(maskImage);
 const geometry = body.geometry;
 const position = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv;
 const index = geometry.index;
 if (!index || !uv) return false;

 // Morphed rest positions of the body, in the head bone's space.
 const toBone = new Matrix4().multiplyMatrices(body.skeleton.boneInverses[boneIndex], body.bindMatrix);
 const toBoneNormal = new Matrix3().getNormalMatrix(toBone);
 const targets = geometry.morphAttributes.position ?? [];
 const influences = body.morphTargetInfluences ?? [];
 const active = influences.map((value, at) => [at, value]).filter(([, value]) => value);
 const vertexCount = position.count;
 const points = new Float32Array(vertexCount * 3), normals = new Float32Array(vertexCount * 3);
 const scratch = new Vector3();
 const scalpVertex = new Uint8Array(vertexCount);
 const skinIndex = geometry.attributes.skinIndex, skinWeight = geometry.attributes.skinWeight;
 // only the head itself: other body parts whose UVs overlap the scalp area
 // would otherwise sprout stray curls in the air around the body
 const onHead = i => { if (!skinIndex || !skinWeight) return true; let w = 0; for (let c = 0; c < 4; c++) { const j = skinIndex.getComponent(i, c); if (j === boneIndex || /head/i.test(body.skeleton.bones[j]?.name || "")) w += skinWeight.getComponent(i, c); } return w > .5; };
 for (let i = 0; i < vertexCount; i++) {
  if (maskAt(mask, uv.getX(i), uv.getY(i)) < .2 || !onHead(i)) continue;
  scalpVertex[i] = 1;
  scratch.fromBufferAttribute(position, i);
  for (const [target, value] of active) {
   const delta = targets[target];
   scratch.x += delta.getX(i) * value; scratch.y += delta.getY(i) * value; scratch.z += delta.getZ(i) * value;
  }
  scratch.applyMatrix4(toBone);
  points[i * 3] = scratch.x; points[i * 3 + 1] = scratch.y; points[i * 3 + 2] = scratch.z;
  scratch.fromBufferAttribute(normal, i).applyMatrix3(toBoneNormal).normalize();
  normals[i * 3] = scratch.x; normals[i * 3 + 1] = scratch.y; normals[i * 3 + 2] = scratch.z;
 }

 // "Up" and "down" of the head in bone space (the body is modelled Y-up).
 const up = new Vector3(0, 1, 0).applyMatrix3(toBoneNormal).normalize();
 const front = new Vector3(0, 0, 1).applyMatrix3(toBoneNormal).normalize();
 const earAxis = new Vector3().crossVectors(up, front).normalize();

 // Scalp triangles, weighted by area.
 const triangles = [], areas = [];
 let total = 0;
 const a = new Vector3(), b = new Vector3(), c = new Vector3();
 for (let at = 0; at < index.count; at += 3) {
  const i0 = index.getX(at), i1 = index.getX(at + 1), i2 = index.getX(at + 2);
  if (!(scalpVertex[i0] || scalpVertex[i1] || scalpVertex[i2])) continue;
  if (!(scalpVertex[i0] && scalpVertex[i1] && scalpVertex[i2])) continue;
  a.fromArray(points, i0 * 3); b.fromArray(points, i1 * 3); c.fromArray(points, i2 * 3);
  const area = b.sub(a).cross(c.sub(a)).length() / 2;
  total += area; triangles.push(i0, i1, i2); areas.push(total);
 }
 if (!areas.length) return false;

 // Head centre (for the outward direction) from the scalp vertices.
 const centre = new Vector3();
 let scalpCount = 0;
 for (let i = 0; i < vertexCount; i++) if (scalpVertex[i]) { centre.x += points[i * 3]; centre.y += points[i * 3 + 1]; centre.z += points[i * 3 + 2]; scalpCount++; }
 centre.divideScalar(scalpCount);
 let crown = -Infinity, low = Infinity;
 for (let i = 0; i < vertexCount; i++) if (scalpVertex[i]) {
  const height = points[i * 3] * up.x + points[i * 3 + 1] * up.y + points[i * 3 + 2] * up.z;
  crown = Math.max(crown, height); low = Math.min(low, height);
 }
 centre.addScaledVector(up, -(crown - low) * .55);

 const rand = random(seed);
 const STRANDS = 1700, SEGMENTS = 13, SIDES = 3;
 const positionsOut = [], normalsOut = [], colorsOut = [], indicesOut = [];
 const base = new Color(color);
 const rootPoint = new Vector3(), rootNormal = new Vector3(), axis = new Vector3(), side1 = new Vector3(), side2 = new Vector3();
 const outward = new Vector3();
 const path = Array.from({length: SEGMENTS + 1}, () => new Vector3());
 const tangent = new Vector3(), frameN = new Vector3(), frameB = new Vector3(), helper = new Vector3();

 for (let strand = 0; strand < STRANDS; strand++) {
  // area-weighted triangle + uniform barycentric point
  const pick = rand() * total;
  let lo = 0, hi = areas.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < pick) lo = mid + 1; else hi = mid; }
  const [i0, i1, i2] = [triangles[lo * 3], triangles[lo * 3 + 1], triangles[lo * 3 + 2]];
  let r1 = rand(), r2 = rand();
  if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
  const w0 = 1 - r1 - r2;
  const u = uv.getX(i0) * w0 + uv.getX(i1) * r1 + uv.getX(i2) * r2;
  const v = uv.getY(i0) * w0 + uv.getY(i1) * r1 + uv.getY(i2) * r2;
  const coverage = maskAt(mask, u, v);
  if (coverage < .45) { strand--; if (rand() < .02) break; continue; }
  rootPoint.set(0, 0, 0).addScaledVector(a.fromArray(points, i0 * 3), w0).addScaledVector(b.fromArray(points, i1 * 3), r1).addScaledVector(c.fromArray(points, i2 * 3), r2);
  rootNormal.set(0, 0, 0).addScaledVector(a.fromArray(normals, i0 * 3), w0).addScaledVector(b.fromArray(normals, i1 * 3), r1).addScaledVector(c.fromArray(normals, i2 * 3), r2).normalize();
  outward.subVectors(rootPoint, centre).normalize();

  // Longer on top, shorter at the sides, nape and hairline.
  const top = rootNormal.dot(up);
  const frontness = rootNormal.dot(front);
  // Keep the ears clear: no curls rooted low on the sides of the head, shorter ones just above.
  const lateral = Math.abs(rootNormal.dot(earAxis));
  const rise = ((rootPoint.x * up.x + rootPoint.y * up.y + rootPoint.z * up.z) - low) / Math.max(1e-6, crown - low);
  if (lateral > .42 && rise < .6 && frontness > -.65) { strand--; if (rand() < .02) break; continue; }
  let length = curlLength(top, coverage) * (.8 + .4 * rand());
  if (lateral > .38 && rise < .78 && frontness > -.65) length *= .42;
  if (frontness > .3 && top < .55) length *= .85;
  // Grows out of the scalp, the ringlet springs outward and settles a little.
  axis.copy(rootNormal).addScaledVector(outward, .3).addScaledVector(up, -.1 * (1 - top)).normalize();
  helper.set(rand() - .5, rand() - .5, rand() - .5);
  side1.crossVectors(axis, helper).normalize();
  side2.crossVectors(axis, side1).normalize();
  const coil = .0026 + .0016 * rand();
  const turns = 1.8 + length * 70 + rand() * .8;
  const phase = rand() * Math.PI * 2;
  const droop = .15 * length * (1 - Math.max(0, top)) * (lateral > .4 ? .2 : 1);
  for (let s = 0; s <= SEGMENTS; s++) {
   const t = s / SEGMENTS;
   const radius = coil * smooth(0, .25, t);
   const angle = phase + t * turns * Math.PI * 2;
   path[s].copy(rootPoint).addScaledVector(rootNormal, -.002)
    .addScaledVector(axis, length * t)
    .addScaledVector(up, -droop * t * t)
    .addScaledVector(side1, Math.cos(angle) * radius)
    .addScaledVector(side2, Math.sin(angle) * radius);
  }

  // Tube along the helix (parallel-transported frame).
  const first = positionsOut.length / 3;
  const thick = .0016 + .0008 * rand();
  const shade = .75 + .3 * rand();
  tangent.subVectors(path[1], path[0]).normalize();
  frameN.crossVectors(tangent, side1).normalize();
  for (let s = 0; s <= SEGMENTS; s++) {
   const t = s / SEGMENTS;
   const next = path[Math.min(SEGMENTS, s + 1)], previous = path[Math.max(0, s - 1)];
   const newTangent = helper.subVectors(next, previous).normalize();
   frameN.addScaledVector(newTangent, -frameN.dot(newTangent)).normalize();
   tangent.copy(newTangent);
   frameB.crossVectors(tangent, frameN);
   const width = thick * (1 - .4 * t * t);
   // darker at the roots (shadowed under the curls), lighter at the tips
   const tone = shade * (.4 + .45 * smooth(0, .7, t));
   for (let k = 0; k < SIDES; k++) {
    const theta = k / SIDES * Math.PI * 2;
    const cx = Math.cos(theta), sy = Math.sin(theta);
    const nx = frameN.x * cx + frameB.x * sy, ny = frameN.y * cx + frameB.y * sy, nz = frameN.z * cx + frameB.z * sy;
    positionsOut.push(path[s].x + nx * width, path[s].y + ny * width, path[s].z + nz * width);
    normalsOut.push(nx, ny, nz);
    colorsOut.push(base.r * tone, base.g * tone, base.b * tone);
   }
  }
  for (let s = 0; s < SEGMENTS; s++) for (let k = 0; k < SIDES; k++) {
   const p0 = first + s * SIDES + k, p1 = first + s * SIDES + (k + 1) % SIDES;
   const q0 = p0 + SIDES, q1 = p1 + SIDES;
   indicesOut.push(p0, q0, p1, p1, q0, q1);
  }
 }

 // A dark inner volume under the ringlets, so the head reads as a full head of
 // curls without needing a strand for every hair. It thins to the scalp at the edges.
 const shellIndex = new Int32Array(vertexCount).fill(-1);
 const earVertex = new Uint8Array(vertexCount), ev = new Vector3();
 for (let at = 0; at < triangles.length; at++) { const vtx = triangles[at]; ev.fromArray(normals, vtx * 3); const rs = ((points[vtx * 3] * up.x + points[vtx * 3 + 1] * up.y + points[vtx * 3 + 2] * up.z) - low) / Math.max(1e-6, crown - low); earVertex[vtx] = Math.abs(ev.dot(earAxis)) > .42 && rs < .6 && ev.dot(front) > -.65 ? 1 : 0; }
 for (let at = 0; at < triangles.length; at++) {
  // the dark under-volume stops above the ears too
  if (at % 3 === 0 && (earVertex[triangles[at]] || earVertex[triangles[at + 1]] || earVertex[triangles[at + 2]])) { at += 2; continue; }
  const vertex = triangles[at];
  if (shellIndex[vertex] < 0) {
   shellIndex[vertex] = positionsOut.length / 3;
   rootNormal.fromArray(normals, vertex * 3);
   const coverage = maskAt(mask, uv.getX(vertex), uv.getY(vertex));
   const towardFace = Math.max(0, rootNormal.dot(front)) * (1 - Math.max(0, rootNormal.dot(up)));
   const shellRise = ((points[vertex * 3] * up.x + points[vertex * 3 + 1] * up.y + points[vertex * 3 + 2] * up.z) - low) / Math.max(1e-6, crown - low), earSide = Math.abs(rootNormal.dot(earAxis)) > .42 && shellRise < .6 && rootNormal.dot(front) > -.65;
   const lift = curlLength(rootNormal.dot(up), coverage) * (.4 + .12 * smooth(.2, -.6, rootNormal.dot(front))) * smooth(.45, .9, coverage) * (1 - .8 * smooth(.1, .5, towardFace));
   rootPoint.fromArray(points, vertex * 3).addScaledVector(rootNormal, earSide ? 0 : lift);
   positionsOut.push(rootPoint.x, rootPoint.y, rootPoint.z);
   normalsOut.push(rootNormal.x, rootNormal.y, rootNormal.z);
   const speck = .24 + .12 * rand();
   colorsOut.push(base.r * speck, base.g * speck, base.b * speck);
  }
  indicesOut.push(shellIndex[vertex]);
 }

 const curls = new BufferGeometry();
 curls.setAttribute("position", new Float32BufferAttribute(positionsOut, 3));
 curls.setAttribute("normal", new Float32BufferAttribute(normalsOut, 3));
 curls.setAttribute("color", new Float32BufferAttribute(colorsOut, 3));
 curls.setIndex(new Uint32BufferAttribute(indicesOut, 1));
 curls.computeBoundingSphere();
 const material = new MeshStandardMaterial({name: "Curls", vertexColors: true, roughness: .82, metalness: 0});
 const mesh = new Mesh(curls, material);
 mesh.name = CURLS_MESH;
 mesh.frustumCulled = false;
 mesh.castShadow = true;
 mesh.userData.curlsOwner = root.uuid;
 bone.add(mesh);
 return mesh;
}

export function removeSharedCurls(root) {
 const old = [];
 root.traverse(mesh => { if (mesh.name === CURLS_MESH) old.push(mesh); });
 for (const mesh of old) {
  mesh.parent?.remove(mesh);
  // A cloned avatar shares its source's curls geometry; only the builder frees it.
  if (mesh.userData.curlsOwner === root.uuid) { mesh.geometry.dispose(); mesh.material.dispose(); }
 }
}
