import { Matrix3, Vector3, MathUtils } from "three";

const { smoothstep } = MathUtils;
const COMPONENTS = ["getX","getY","getZ","getW"];
const MAXIMUM_TRIM = .022;
const SKIN_CLEARANCE = .009;

function localArm(mesh, side, fromWorld) {
 const shoulder = mesh.skeleton.getBoneByName("Bip01_" + side + "_UpperArm");
 const elbow = mesh.skeleton.getBoneByName("Bip01_" + side + "_Forearm");
 if (!shoulder || !elbow) return null;

 const origin = shoulder.getWorldPosition(new Vector3()).applyMatrix4(fromWorld);
 const direction = elbow.getWorldPosition(new Vector3()).applyMatrix4(fromWorld).sub(origin);
 const length = direction.length();
 if (length < .1) return null;

 direction.divideScalar(length);
 const rear = new Vector3(0, 0, -1).addScaledVector(direction, direction.z).normalize();
 return {
  joint:mesh.skeleton.bones.indexOf(shoulder), origin, direction, length, rear,
  lateral:direction.clone().cross(rear).normalize(), cloth:[], skin:[],
 };
}

function gatherSamples(mesh, arms, geometry, toRoot, isCloth) {
 const {position,skinIndex,skinWeight} = geometry.attributes;
 const posed = new Vector3();
 const relative = new Vector3();
 for (let vertex = 0; vertex < position.count; vertex++) {
  for (const arm of arms) {
   let weight = 0;
   for (const component of COMPONENTS) {
    if (skinIndex[component](vertex) === arm.joint)weight += skinWeight[component](vertex);
   }
   if (weight < .35) continue;
   mesh.getVertexPosition(vertex, posed).applyMatrix4(toRoot);
   relative.copy(posed).sub(arm.origin);
   const along = relative.dot(arm.direction)/arm.length;
   if (along <= .12 || along >= .98) continue;
   const rear = relative.dot(arm.rear);
   const lateral = relative.dot(arm.lateral);
   const cloth=isCloth(vertex);
   const points=cloth?arm.cloth:arm.skin;
   points.push({vertex,weight,along,rear,lateral,cloth});
  }
 }
}

function sleeveTrim(sample, arm) {
 // Fade out around the shoulder, the cuff, and each side of the sleeve.
 const longitudinal = smoothstep(sample.along, .16, .44) * (1 - smoothstep(sample.along, .68, .90));
 const posterior = smoothstep(sample.rear, .045, .095);
 const weighted = smoothstep(sample.weight, .35, .78);
 if (longitudinal*posterior*weighted === 0) return 0;

 // Preserve the original fabric edge next to visible skin and leave clearance.
 let distanceSquared = Infinity;
 let limit = .1;
 for (const skin of arm.skin) {
  const across = Math.abs(sample.lateral-skin.lateral);
  const height = Math.abs(sample.along-skin.along)*arm.length;
  if (height > .035 || across > .04) continue;
  const depth = sample.rear-skin.rear;
  distanceSquared = Math.min(distanceSquared, across*across+height*height+depth*depth);
  if (height < .027 && across < .018)limit = Math.max(limit, skin.rear+SKIN_CLEARANCE);
 }
 const edge = smoothstep(Math.sqrt(distanceSquared), .006, .023);
 return Math.min(Math.max(0, sample.rear-limit), MAXIMUM_TRIM*longitudinal*posterior*weighted*edge);
}

function softenTriceps(sample) {
 // Take a small amount off the muscle belly and fade before the elbow.
 const belly=smoothstep(sample.along,.42,.63)*(1-smoothstep(sample.along,.75,.90));
 const rear=smoothstep(sample.rear,.034,.084);
 const weight=smoothstep(sample.weight,.38,.73);
 return .007*belly*rear*weight;
}

function updateNormals(geometry, changed) {
 const original = geometry.attributes.normal?.clone();
 geometry.computeVertexNormals();
 if (!original) return;

 const normals = geometry.attributes.normal;
 const affected = new Set(changed);
 const {index} = geometry;
 const count = index?.count ?? normals.count;
 for (let triangle = 0; triangle < count; triangle += 3) {
  const a = index ? index.getX(triangle) : triangle;
  const b = index ? index.getX(triangle+1) : triangle+1;
  const c = index ? index.getX(triangle+2) : triangle+2;
  if (changed.has(a) || changed.has(b) || changed.has(c)) {
   affected.add(a); affected.add(b); affected.add(c);
  }
 }
 for (let vertex = 0; vertex < normals.count; vertex++) {
  if (!affected.has(vertex))normals.setXYZ(vertex, original.getX(vertex), original.getY(vertex), original.getZ(vertex));
 }
 normals.needsUpdate = true;
}

export function fitStarterRearSleeves(root, mesh, isCloth) {
 if (!mesh?.isSkinnedMesh || !mesh.userData.clothingFit?.sleeves || mesh.userData.starterRearSleeves) return;
 const source = mesh.geometry;
 if (!source.attributes.skinIndex || !source.attributes.skinWeight || !source.attributes.uv || !isCloth) return;

 root.updateWorldMatrix(true, true);
 mesh.skeleton.update();
 const fromWorld = root.matrixWorld.clone().invert();
 const toRoot = fromWorld.clone().multiply(mesh.matrixWorld);
 const arms = ["L","R"].map(side => localArm(mesh, side, fromWorld)).filter(Boolean);
 const uv = source.attributes.uv;
 gatherSamples(mesh, arms, source, toRoot, vertex => isCloth(uv.getX(vertex), uv.getY(vertex)));

 const geometry = source.clone();
 const position = geometry.attributes.position;
 const transformed = new Set();
 const rest = new Vector3(), origin = new Vector3();
 const x = new Vector3(), y = new Vector3(), z = new Vector3(), delta = new Vector3();
 const skinBasis = new Matrix3();
 for (const arm of arms) {
  for (const sample of [...arm.cloth,...arm.skin]) {
   const trim=sample.cloth?sleeveTrim(sample,arm):softenTriceps(sample);
   if (trim < .00025) continue;
   const vertex = sample.vertex;
   // Transform the desired posed correction back into the vertex's skinned rest space.
   rest.fromBufferAttribute(position, vertex);
   mesh.applyBoneTransform(vertex,origin.copy(rest)).applyMatrix4(toRoot);
   mesh.applyBoneTransform(vertex,x.copy(rest).setX(rest.x+1)).applyMatrix4(toRoot).sub(origin);
   mesh.applyBoneTransform(vertex,y.copy(rest).setY(rest.y+1)).applyMatrix4(toRoot).sub(origin);
   mesh.applyBoneTransform(vertex,z.copy(rest).setZ(rest.z+1)).applyMatrix4(toRoot).sub(origin);
   skinBasis.set(x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z);
   if (Math.abs(skinBasis.determinant()) < 1e-12) continue;
   delta.copy(arm.rear).multiplyScalar(-trim).applyMatrix3(skinBasis.invert());
   rest.add(delta);
   position.setXYZ(vertex,rest.x,rest.y,rest.z);
   transformed.add(vertex);
  }
 }

 if (!transformed.size) {
  geometry.dispose();
  return;
 }
 position.needsUpdate = true;
 updateNormals(geometry, transformed);
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 mesh.geometry = geometry;
 mesh.userData.starterRearSleeves = true;
}
