// Retarget the "Hands model rigged" arms (SomeOne34321, CC BY 4.0) onto the
// Zerconda starter arm skeleton used by assets/starter-profile-anatomy-arms.glb.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import * as THREE from 'three';
import fs from 'fs';
import sharp from 'sharp';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const [srcPath, targetPath, outPath] = process.argv.slice(2);
const HAND_SCALE_BIAS = +(process.env.HAND_SCALE ?? 1);
const src = await io.read(srcPath);
const tgt = await io.read(targetPath);
const V = (...a) => new THREE.Vector3(...a);

// ---------- source skeleton (bind pose from inverse bind matrices) ----------
const sSkin = src.getRoot().listSkins()[0];
const sJoints = sSkin.listJoints();
const ibm = sSkin.getInverseBindMatrices();
const sBind = new Map();
sJoints.forEach((joint, i) => {
  const m = new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert();
  sBind.set(joint.getName(), V().setFromMatrixPosition(m));
});
const sIndexOf = new Map(sJoints.map((j, i) => [j.getName(), i]));
const children = name => sJoints.find(j => j.getName() === name).listChildren().map(c => c.getName());
function chainFrom(name) { // follow single-child chain to the end bone
  const out = [name];
  let cur = name;
  for (;;) { const c = children(cur); if (c.length !== 1) break; out.push(c[0]); cur = c[0]; }
  return out;
}
const sourceArms = [
  {upper: 'Bone_02', fore: ['Bone.001_03', 'Bone.018_04'], foreEnd: 'Bone.018_end_041', hand: ['Bone.020_024', 'Bone.002_025'], palm: 'Bone.002_025', extra: []},
  {upper: 'Bone1_05', fore: ['Bone.0011_06', 'Bone.0181_00'], foreEnd: 'Bone.0181_end_042', hand: ['Bone.182_07', 'Bone.0021_08'], palm: 'Bone.0021_08', extra: []},
];
for (const arm of sourceArms) {
  arm.fingers = children(arm.palm).map(chainFrom); // [b0,b1,b2,end]
  arm.wrist = sBind.get(arm.palm);
  arm.shoulder = sBind.get(arm.upper);
  arm.elbow = sBind.get(arm.fore[0]);
  // Thumb: the finger whose base sits closest to the wrist.
  arm.fingers.sort((a, b) => sBind.get(a[0]).distanceTo(arm.wrist) - sBind.get(b[0]).distanceTo(arm.wrist));
  const thumb = arm.fingers.shift();
  const t0 = sBind.get(thumb[0]);
  arm.fingers.sort((a, b) => sBind.get(a[0]).distanceTo(t0) - sBind.get(b[0]).distanceTo(t0));
  arm.fingers.unshift(thumb); // thumb, index, middle, ring, pinky
}

// ---------- target skeleton ----------
const tSkins = tgt.getRoot().listSkins();
const tBind = new Map();
for (const skin of tSkins) {
  const acc = skin.getInverseBindMatrices();
  skin.listJoints().forEach((joint, i) => {
    tBind.set(joint.getName(), V().setFromMatrixPosition(new THREE.Matrix4().fromArray(acc.getElement(i, [])).invert()));
  });
}
function targetArm(side) {
  const g = n => tBind.get(n);
  const fingers = [0, 1, 2, 3, 4].map(d => [0, 1, 2].map(k => `Starter_${side}_Finger${d}${k ? k : ''}`));
  return {side, shoulder: g(`Bip01_${side}_UpperArm`), elbow: g(`Bip01_${side}_Forearm`), wrist: g(`Bip01_${side}_Hand`), fingers};
}
const targets = {L: targetArm('L'), R: targetArm('R')};

// ---------- frames ----------
function handFrame(wrist, middle, index, pinky) {
  const a = middle.clone().sub(wrist).normalize();
  const b = index.clone().sub(pinky); b.addScaledVector(a, -b.dot(a)).normalize();
  const c = a.clone().cross(b);
  return {a, b, c};
}
const basis = (o, x, y, z) => new THREE.Matrix4().makeBasis(x, y, z).setPosition(o);
function chirality(wrist, f, pos) {
  const fr = handFrame(wrist, pos(f[2][0]), pos(f[1][0]), pos(f[4][0]));
  return Math.sign(fr.c.dot(pos(f[0][0]).clone().sub(wrist)));
}
const sPos = n => sBind.get(n);
const tPos = n => tBind.get(n);
for (const arm of sourceArms) arm.chir = chirality(arm.wrist, arm.fingers, sPos);
const tChirL = chirality(targets.L.wrist, targets.L.fingers, tPos);
const pairing = sourceArms[0].chir === tChirL ? {L: sourceArms[0], R: sourceArms[1]} : {L: sourceArms[1], R: sourceArms[0]};
console.log('chirality', sourceArms.map(a => a.chir), 'target L', tChirL);

function axisScale(dir, ratio) {
  const m = new THREE.Matrix4();
  const e = m.elements; const d = dir;
  const k = ratio - 1;
  m.set(1 + k * d.x * d.x, k * d.x * d.y, k * d.x * d.z, 0,
        k * d.y * d.x, 1 + k * d.y * d.y, k * d.y * d.z, 0,
        k * d.z * d.x, k * d.z * d.y, 1 + k * d.z * d.z, 0, 0, 0, 0, 1);
  return m;
}
const translate = v => new THREE.Matrix4().makeTranslation(v.x, v.y, v.z);

const centroid = new Map();
{
  const prim = src.getRoot().listMeshes()[0].listPrimitives()[0];
  const P0 = prim.getAttribute('POSITION'), J0 = prim.getAttribute('JOINTS_0'), W0 = prim.getAttribute('WEIGHTS_0');
  const j = [], w = [], sums = new Map();
  for (let v = 0; v < P0.getCount(); v++) {
    J0.getElement(v, j); W0.getElement(v, w);
    let b = 0; for (let c = 1; c < 4; c++) if (w[c] > w[b]) b = c;
    if (w[b] < .6) continue;
    const name = sJoints[j[b]].getName();
    const e = sums.get(name) ?? {p: V(), n: 0, far: V(), d: 0};
    const p = V(...P0.getElement(v, []));
    e.p.add(p); e.n++;
    sums.set(name, e);
  }
  for (const [k, e] of sums) centroid.set(k, e.p.multiplyScalar(1 / e.n));
}
function buildTransforms(sa, ta) {
  const sf = sa.fingers, tf = ta.fingers;
  const sH = handFrame(sa.wrist, sPos(sf[2][0]), sPos(sf[1][0]), sPos(sf[4][0]));
  const tH = handFrame(ta.wrist, tPos(tf[2][0]), tPos(tf[1][0]), tPos(tf[4][0]));
  const palmS = sPos(sf[2][0]).distanceTo(sa.wrist), palmT = tPos(tf[2][0]).distanceTo(ta.wrist);
  const widthS = sPos(sf[1][0]).distanceTo(sPos(sf[4][0])), widthT = tPos(tf[1][0]).distanceTo(tPos(tf[4][0]));
  const s = (palmT / palmS * .5 + widthT / widthS * .5) * HAND_SCALE_BIAS;
  console.log(ta.side, 'palm', palmS.toFixed(3), palmT.toFixed(3), 'width', widthS.toFixed(3), widthT.toFixed(3), 'scale', s.toFixed(3));
  const Fs = basis(sa.wrist, sH.a, sH.b, sH.c), Ft = basis(ta.wrist, tH.a, tH.b, tH.c);
  const hand = Ft.clone().multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(Fs.clone().invert());
  const out = new Map();
  out.set(`Bip01_${ta.side}_Hand`, hand);
  // Fingers: rigid hand map, then bend each segment onto the target joint line.
  for (let d = 0; d < 5; d++) {
    const sc = sf[d], tc = tf[d];
    const sJ = sc.slice(0, 3).map(n => sPos(n).clone().applyMatrix4(hand));
    // The source tip bones do not follow the nail; extend the last joint
    // through the centre of the vertices it carries instead.
    const tipCentre = (centroid.get(sc[2]) ?? sPos(sc[3])).clone().applyMatrix4(hand);
    sJ.push(sJ[2].clone().add(tipCentre.sub(sJ[2]).multiplyScalar(2)));
    const tJ = tc.map(tPos);
    tJ.push(tJ[2].clone().add(tJ[2].clone().sub(tJ[1]).multiplyScalar(.85)));
    for (let k = 0; k < 3; k++) {
      const from = sJ[k + 1].clone().sub(sJ[k]), to = tJ[k + 1].clone().sub(tJ[k]);
      const ls = from.length(), lt = to.length();
      from.normalize(); to.normalize();
      const rot = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(from, to));
      const ratio = k === 2 ? 1 : THREE.MathUtils.clamp(lt / ls, .7, 1.4);
      const m = translate(tJ[k]).multiply(rot).multiply(axisScale(from, ratio)).multiply(translate(sJ[k].clone().negate())).multiply(hand);
      out.set(tc[k], m);
    }
  }
  // Forearm: elbow->wrist with roll from the palm-width axis, radial scale = hand scale.
  const seg = (o1, e1, roll1, o2, e2, roll2, radial) => {
    const u1 = e1.clone().sub(o1), u2 = e2.clone().sub(o2);
    const l1 = u1.length(), l2 = u2.length(); u1.normalize(); u2.normalize();
    const v1 = roll1.clone().addScaledVector(u1, -roll1.dot(u1)).normalize(), v2 = roll2.clone().addScaledVector(u2, -roll2.dot(u2)).normalize();
    const F1 = basis(o1, u1, v1, u1.clone().cross(v1)), F2 = basis(o2, u2, v2, u2.clone().cross(v2));
    return F2.multiply(new THREE.Matrix4().makeScale(l2 / l1, radial, radial)).multiply(F1.invert());
  };
  out.set(`Bip01_${ta.side}_Forearm`, seg(sa.elbow, sa.wrist, sH.b, ta.elbow, ta.wrist, tH.b, s));
  // Upper arm: roll from the elbow bend plane where defined.
  const bend = (sh, el, wr) => { const n = el.clone().sub(sh).cross(wr.clone().sub(el)); return n.length() > 1e-4 ? n.normalize() : null; };
  const bs = bend(sa.shoulder, sa.elbow, sa.wrist), bt = bend(ta.shoulder, ta.elbow, ta.wrist);
  out.set(`Bip01_${ta.side}_UpperArm`, seg(sa.shoulder, sa.elbow, bs ?? sH.b, ta.shoulder, ta.elbow, bt ?? tH.b, s * 1.0));
  return out;
}

// ---------- map source bones -> target bones ----------
function boneMap(sa, ta) {
  const m = new Map();
  m.set(sa.upper, `Bip01_${ta.side}_UpperArm`);
  for (const b of sa.fore) m.set(b, `Bip01_${ta.side}_Forearm`);
  m.set(sa.foreEnd, `Bip01_${ta.side}_Forearm`);
  for (const b of sa.hand) m.set(b, `Bip01_${ta.side}_Hand`);
  sa.fingers.forEach((chain, d) => chain.forEach((b, k) => m.set(b, ta.fingers[d][Math.min(k, 2)])));
  return m;
}

// ---------- geometry ----------
const sPrim = src.getRoot().listMeshes()[0].listPrimitives()[0];
const A = n => sPrim.getAttribute(n);
const P = A('POSITION'), N = A('NORMAL'), UV = A('TEXCOORD_0'), J = A('JOINTS_0'), W = A('WEIGHTS_0');
const I = sPrim.getIndices();
const count = P.getCount();
const armOfBone = new Map();
for (const [side, sa] of Object.entries(pairing)) for (const b of boneMap(sa, targets[side]).keys()) armOfBone.set(b, side);

const results = {};
for (const side of ['L', 'R']) {
  const sa = pairing[side], ta = targets[side];
  const T = buildTransforms(sa, ta), map = boneMap(sa, ta);
  // target joint order from the target skin for this side
  const tSkin = tSkins.find(s => s.listJoints()[0].getName().includes(`_${side}_`));
  const tOrder = tSkin.listJoints().map(j => j.getName());
  const keep = new Int32Array(count).fill(-1);
  const pos = [], nor = [], uvs = [], jo = [], we = [];
  const p = V(), n = V(), q = V(), m3 = new THREE.Matrix3();
  const j4 = [], w4 = [];
  let k = 0;
  for (let v = 0; v < count; v++) {
    J.getElement(v, j4); W.getElement(v, w4);
    let best = 0; for (let c = 1; c < 4; c++) if (w4[c] > w4[best]) best = c;
    const name = sJoints[j4[best]].getName();
    if (armOfBone.get(name) !== side) continue;
    P.getElement(v, j4.slice()); // noop to keep shape
    const pa = P.getElement(v, []), na = N.getElement(v, []);
    p.set(0, 0, 0); n.set(0, 0, 0);
    const tw = new Map();
    for (let c = 0; c < 4; c++) {
      if (!w4[c]) continue;
      const bn = sJoints[j4[c]].getName();
      const tn = map.get(bn) ?? `Bip01_${side}_UpperArm`;
      const M = T.get(tn);
      q.fromArray(pa).applyMatrix4(M); p.addScaledVector(q, w4[c]);
      m3.getNormalMatrix(M); q.fromArray(na).applyMatrix3(m3); n.addScaledVector(q, w4[c]);
      tw.set(tn, (tw.get(tn) ?? 0) + w4[c]);
    }
    n.normalize();
    const ws = [...tw].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const tot = ws.reduce((s, [, x]) => s + x, 0);
    keep[v] = k++;
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uvs.push(...UV.getElement(v, []));
    for (let c = 0; c < 4; c++) { jo.push(ws[c] ? tOrder.indexOf(ws[c][0]) : 0); we.push(ws[c] ? ws[c][1] / tot : 0); }
  }
  const idx = [];
  for (let t = 0; t < I.getCount(); t += 3) {
    const a = keep[I.getScalar(t)], b = keep[I.getScalar(t + 1)], c = keep[I.getScalar(t + 2)];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, b, c);
  }
  results[side] = {pos, nor, uvs, jo, we, idx, tSkin};
  console.log(side, 'verts', k, 'tris', idx.length / 3, 'bad joints', jo.filter(x => x < 0).length);
}

// ---------- write into the target document ----------
const buffer = tgt.getRoot().listBuffers()[0];
const acc = (type, arr, T) => tgt.createAccessor().setType(type).setArray(new T(arr)).setBuffer(buffer);
// textures
const sMat = sPrim.getMaterial();
const tex = async (t, size, q) => new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(size, size, {fit: 'inside'}).webp({quality: q}).toBuffer());
const baseImg = await tex(sMat.getBaseColorTexture(), 2048, 88);
const normImg = await tex(sMat.getNormalTexture(), 2048, 92);
const ormImg = await tex(sMat.getMetallicRoughnessTexture(), 1024, 85);
const material = tgt.getRoot().listMaterials()[0];
const mk = (img, name) => tgt.createTexture(name).setImage(img).setMimeType('image/webp');
material.setName('Rigged Hands Skin')
  .setBaseColorTexture(mk(baseImg, 'hands-base'))
  .setNormalTexture(mk(normImg, 'hands-normal'))
  .setMetallicRoughnessTexture(mk(ormImg, 'hands-orm'))
  .setOcclusionTexture(null)
  .setMetallicFactor(sMat.getMetallicFactor()).setRoughnessFactor(sMat.getRoughnessFactor())
  .setDoubleSided(true);
for (const node of tgt.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const side = node.getName().endsWith('_L') ? 'L' : 'R';
  const r = results[side];
  const prim = mesh.listPrimitives()[0];
  for (const sem of prim.listSemantics()) prim.setAttribute(sem, null);
  prim.setAttribute('POSITION', acc('VEC3', r.pos, Float32Array))
    .setAttribute('NORMAL', acc('VEC3', r.nor, Float32Array))
    .setAttribute('TEXCOORD_0', acc('VEC2', r.uvs, Float32Array))
    .setAttribute('JOINTS_0', acc('VEC4', r.jo, Uint16Array))
    .setAttribute('WEIGHTS_0', acc('VEC4', r.we, Float32Array))
    .setIndices(acc('SCALAR', r.idx, Uint32Array))
    .setMaterial(material);
  mesh.setName(`Starter arm ${side} • rigged hands`);
  const extras = {...node.getExtras(), referenceFingers: true, sourceAnatomy: false, sourceVertexCount: r.pos.length / 3, sourceTriangleCount: r.idx.length / 3, mirrored: false};
  node.setExtras(extras);
}
// drop unused textures from the old material
for (const t of tgt.getRoot().listTextures()) if (!t.listParents().some(p => p.propertyType === 'Material')) t.dispose();
tgt.getRoot().getAsset().copyright = 'SomeOne34321, CC BY 4.0';
tgt.getRoot().getAsset().generator = 'Zerconda rigged-hands retarget';
tgt.getRoot().getAsset().extras = {
  author: 'SomeOne34321 (https://sketchfab.com/nikita887H)', license: 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
  source: 'https://sketchfab.com/3d-models/hands-model-rigged-cbefd9fe847541dd8192e3281adf1bce', title: 'Hands model rigged',
  modifications: 'Arms split, retargeted onto the Zerconda starter arm and finger joints, rescaled to the starter hand, textures converted to WebP.',
};
for (const a of tgt.getRoot().listAccessors()) if (!a.listParents().some(p => p.propertyType !== 'Root')) a.dispose();
await io.write(outPath, tgt);
console.log('wrote', outPath, fs.statSync(outPath).size);
