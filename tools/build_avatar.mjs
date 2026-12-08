// Build the shared Zerconda male avatar: take the Option 3 MakeHuman character
// (body + eyes/brows/lashes/teeth/tongue + beards + hair + clothes + shoes +
// clips) and replace its body with the MPFB base body that carries the build,
// age, heritage and face morph targets. Every other mesh follows the body
// through the same morphs, so clothes fit every preset.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';
import {prune, dedup, dequantize, sparse, quantize, meshopt, weld, simplify} from '@gltf-transform/functions';
import * as THREE from 'three';
import fs from 'fs';

await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const [templatePath, basePath, outPath] = process.argv.slice(2, 5);
const A = await io.read(templatePath);
const B = await io.read(basePath);
await A.transform(dequantize());
await B.transform(dequantize());
// gltfpack folds the position quantization of skinned meshes into their
// inverse bind matrices. Bake it back into the vertices so every mesh is in
// plain bind space (IBMs are recomputed at the end).
for (const doc of [A, B]) for (const node of doc.getRoot().listNodes()) {
  const skin = node.getSkin(), mesh = node.getMesh();
  if (!skin || !mesh) continue;
  const j0 = skin.listJoints()[0];
  const Q = new THREE.Matrix4().fromArray(j0.getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(skin.getInverseBindMatrices().getElement(0, [])));
  const isIdentity = Q.elements.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-5);
  if (isIdentity) continue;
  const N = new THREE.Matrix3().getNormalMatrix(Q), v = new THREE.Vector3();
  for (const prim of mesh.listPrimitives()) {
    const P = prim.getAttribute('POSITION'), Nn = prim.getAttribute('NORMAL');
    const pa2 = new Float32Array(P.getCount() * 3);
    for (let i = 0; i < P.getCount(); i++) v.fromArray(P.getElement(i, [])).applyMatrix4(Q).toArray(pa2, i * 3);
    P.setArray(pa2).setNormalized(false);
    if (Nn) { const na = new Float32Array(Nn.getCount() * 3); for (let i = 0; i < Nn.getCount(); i++) v.fromArray(Nn.getElement(i, [])).applyMatrix3(N).normalize().toArray(na, i * 3); Nn.setArray(na).setNormalized(false); }
    for (const t of prim.listTargets()) { const tp = t.getAttribute('POSITION'); if (!tp) continue; const L = new THREE.Matrix3().setFromMatrix4(Q); const ta = new Float32Array(tp.getCount() * 3); for (let i = 0; i < tp.getCount(); i++) v.fromArray(tp.getElement(i, [])).applyMatrix3(L).toArray(ta, i * 3); tp.setArray(ta); }
  }
  console.log('baked quantization for', node.getName());
}
for (const doc of [A, B]) for (const node of doc.getRoot().listNodes()) if (node.getMesh() && node.getSkin()) {
  const m = node.getMatrix(); if (m.some((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) > 1e-6)) console.log('non-identity skinned node', node.getName(), m.map(v => +v.toFixed(3)).join(','));
}

const bodyMeshOf = doc => doc.getRoot().listNodes().find(n => n.getName() === 'Body' && n.getMesh()).getMesh();
const bodyPrim = doc => bodyMeshOf(doc).listPrimitives()[0];
const pa = bodyPrim(A), pb = bodyPrim(B);
const arr = (p, s) => p.getAttribute(s)?.getArray();
const aPos = arr(pa, 'POSITION'), bPos = arr(pb, 'POSITION');
const aUV = arr(pa, 'TEXCOORD_0'), bUV = arr(pb, 'TEXCOORD_0');
const n = aPos.length / 3;
if (bPos.length / 3 !== n) throw new Error('vertex count mismatch ' + n + ' vs ' + bPos.length / 3);

// --- correspondence by UV (same MakeHuman UV map), nearest position on ties ---
const uvA = pa.getAttribute('TEXCOORD_0'), uvB = pb.getAttribute('TEXCOORD_0');
const ea = [], eb = [];
const uvKey = (u, v) => `${Math.round(u * 2000)},${Math.round(v * 2000)}`;
const byUV = new Map();
for (let i = 0; i < n; i++) { uvB.getElement(i, eb); const k = uvKey(eb[0], eb[1]); (byUV.get(k) ?? byUV.set(k, []).get(k)).push(i); }
const match = new Int32Array(n).fill(-1);
let worst = 0, missingUV = 0;
for (let i = 0; i < n; i++) {
  uvA.getElement(i, ea);
  const u = Math.round(ea[0] * 2000), v = Math.round(ea[1] * 2000);
  let best = -1, bd = Infinity;
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) for (const j of byUV.get(`${u + du},${v + dv}`) ?? []) {
    const dx = aPos[i*3]-bPos[j*3], dy = aPos[i*3+1]-bPos[j*3+1], dz = aPos[i*3+2]-bPos[j*3+2];
    const d = dx*dx+dy*dy+dz*dz; if (d < bd) { bd = d; best = j; }
  }
  if (best < 0) { missingUV++; continue; }
  match[i] = best; worst = Math.max(worst, Math.sqrt(bd));
}
console.log('uv matched', n - missingUV, 'of', n, 'worst position gap', worst.toFixed(3));
// Reorder B's body attributes into A's vertex order.
const reorder = (array, size) => { const out = new Float32Array(n * size); for (let i = 0; i < n; i++) { const j = match[i] < 0 ? 0 : match[i]; for (let c = 0; c < size; c++) out[i*size+c] = array[j*size+c]; } return out; };
// Both documents are in glTF Y-up metres. Body displacement A -> B:
const D = new Float32Array(n * 3);
const bPosA = reorder(bPos, 3);
for (let i = 0; i < n * 3; i++) D[i] = bPosA[i] - aPos[i];
const morphNames = bodyMeshOf(B).getExtras()?.targetNames;
const morphs = pb.listTargets().map(t => reorder(t.getAttribute('POSITION').getArray(), 3));
console.log('morphs', morphs.length, (morphNames || []).slice(0, 5));

// --- skeleton: move template joints to the base rig's rest ---
const jointsA = new Map(), jointsB = new Map();
for (const s of A.getRoot().listSkins()) for (const j of s.listJoints()) jointsA.set(j.getName(), j);
for (const s of B.getRoot().listSkins()) for (const j of s.listJoints()) jointsB.set(j.getName(), j);
const worldB = new Map();
for (const [name, j] of jointsB) worldB.set(name, new THREE.Matrix4().fromArray(j.getWorldMatrix()));
// Template armature parent world matrix (joint parents above the skeleton root).
let moved = 0;
// Set local transforms so each A joint's world matches B's world.
const order = [...jointsA.values()].sort((x, y) => depth(x) - depth(y));
function depth(node) { let d = 0, p = node.getParentNode(); while (p) { d++; p = p.getParentNode(); } return d; }
// Keep the template's joint orientations (the idle/walk/run clips were
// authored against them) and take only the joint positions from the base rig.
const worldA0 = new Map(order.map(j => [j.getName(), new THREE.Matrix4().fromArray(j.getWorldMatrix())]));
for (const j of order) {
  const wbB = worldB.get(j.getName());
  if (!wbB) { console.log('no base joint for', j.getName()); continue; }
  const ta = new THREE.Vector3(), qa = new THREE.Quaternion(), sa = new THREE.Vector3(), tb = new THREE.Vector3();
  worldA0.get(j.getName()).decompose(ta, qa, sa); tb.setFromMatrixPosition(wbB);
  const wb = new THREE.Matrix4().compose(tb, qa, sa);
  const parent = j.getParentNode();
  const pw = parent ? new THREE.Matrix4().fromArray(parent.getWorldMatrix()) : new THREE.Matrix4();
  const local = pw.clone().invert().multiply(wb);
  const t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  local.decompose(t, q, s);
  j.setTranslation(t.toArray()).setRotation(q.toArray()).setScale(s.toArray());
  moved++;
}
console.log('joints moved', moved);

// --- body: B geometry, B weights remapped to A joint order, B morphs ---
const skinA = A.getRoot().listSkins()[0];
const nameIndexA = new Map(skinA.listJoints().map((j, i) => [j.getName(), i]));
const skinB = B.getRoot().listSkins()[0];
const jointNamesB = skinB.listJoints().map(j => j.getName());
const bJ = pb.getAttribute('JOINTS_0'), bW = pb.getAttribute('WEIGHTS_0');
const newJ = new Uint16Array(n * 4), newW = new Float32Array(n * 4);
const tj = [], tw = [];
for (let i = 0; i < n; i++) {
  bJ.getElement(Math.max(0, match[i]), tj); bW.getElement(Math.max(0, match[i]), tw);
  for (let c = 0; c < 4; c++) { newJ[i * 4 + c] = tw[c] ? nameIndexA.get(jointNamesB[tj[c]]) ?? 0 : 0; newW[i * 4 + c] = tw[c]; }
}
const bufA = A.getRoot().listBuffers()[0];
const acc = (type, array) => A.createAccessor().setType(type).setArray(array).setBuffer(bufA);
pa.setAttribute('POSITION', acc('VEC3', bPosA))
  .setAttribute('NORMAL', acc('VEC3', reorder(arr(pb, 'NORMAL'), 3)))
  .setAttribute('JOINTS_0', acc('VEC4', newJ))
  .setAttribute('WEIGHTS_0', acc('VEC4', newW));
for (const t of pa.listTargets()) pa.removeTarget(t);
const addTargets = (prim, deltas) => {
  deltas.forEach((d, k) => prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', d))));
};
addTargets(pa, morphs);
const bodyMeshA = bodyMeshOf(A);
bodyMeshA.setWeights(new Array(morphs.length).fill(0)).setExtras({...bodyMeshA.getExtras(), targetNames: morphNames});

// --- every other mesh follows the body ---
// Spatial hash over the template body's original positions.
const cell = 0.03, grid = new Map();
const key = (x, y, z) => `${x},${y},${z}`;
for (let i = 0; i < n; i++) {
  const k = key(Math.floor(aPos[i * 3] / cell), Math.floor(aPos[i * 3 + 1] / cell), Math.floor(aPos[i * 3 + 2] / cell));
  (grid.get(k) ?? grid.set(k, []).get(k)).push(i);
}
function nearest(x, y, z, k = 6) {
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
  for (let r = 1; r <= 6; r++) {
    const found = [];
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) {
      for (const v of grid.get(key(cx + i, cy + j, cz + l)) ?? []) {
        const dx = aPos[v * 3] - x, dy = aPos[v * 3 + 1] - y, dz = aPos[v * 3 + 2] - z;
        found.push([dx * dx + dy * dy + dz * dz, v]);
      }
    }
    if (found.length >= k) { found.sort((a, b) => a[0] - b[0]); return found.slice(0, k); }
  }
  return [];
}
for (const mesh of A.getRoot().listMeshes()) {
  if (mesh === bodyMeshA) continue;
  for (const prim of mesh.listPrimitives()) {
    const P = prim.getAttribute('POSITION');
    if (!P) continue;
    const src = P.getArray(), out = new Float32Array(src.length);
    const deltas = morphs.map(() => new Float32Array(src.length));
    for (let v = 0; v < src.length / 3; v++) {
      const x = src[v * 3], y = src[v * 3 + 1], z = src[v * 3 + 2];
      const near = nearest(x, y, z);
      let tot = 0; const d = [0, 0, 0]; const md = morphs.map(() => [0, 0, 0]);
      for (const [dist, i] of near) {
        const w = 1 / (dist + 1e-8); tot += w;
        for (let c = 0; c < 3; c++) { d[c] += D[i * 3 + c] * w; morphs.forEach((m, k) => { md[k][c] += m[i * 3 + c] * w; }); }
      }
      for (let c = 0; c < 3; c++) {
        out[v * 3 + c] = src[v * 3 + c] + (tot ? d[c] / tot : 0);
        morphs.forEach((m, k) => { deltas[k][v * 3 + c] = tot ? md[k][c] / tot : 0; });
      }
    }
    prim.setAttribute('POSITION', acc('VEC3', out));
    for (const t of prim.listTargets()) prim.removeTarget(t);
    addTargets(prim, deltas);
  }
  mesh.setWeights(new Array(morphs.length).fill(0)).setExtras({...mesh.getExtras(), targetNames: morphNames});
}

// The template tee's sleeve and shoulder weights come from a different body,
// so when the arms hang down in play the sleeves stay out like boxy wings and
// the armpits open. Re-skin the tee from the body underneath it: each tee
// vertex takes the blended weights of the nearest body vertices.
{
  const teeNd = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_top_tee');
  const bodyNd = A.getRoot().listNodes().find(nd => nd.getMesh() === bodyMeshA);
  const tSkin = teeNd?.getSkin(), bSkin = bodyNd?.getSkin();
  if (teeNd && tSkin && bSkin) {
    const tp = teeNd.getMesh().listPrimitives()[0], TP = tp.getAttribute('POSITION').getArray();
    const JA = tp.getAttribute('JOINTS_0'), WA = tp.getAttribute('WEIGHTS_0');
    const BJ = pa.getAttribute('JOINTS_0').getArray(), BW = pa.getAttribute('WEIGHTS_0').getArray();
    const tJoints = tSkin.listJoints(), bJoints = bSkin.listJoints();
    const toTee = bJoints.map(j => tJoints.indexOf(j));
    const bc = 0.02, bg = new Map();
    for (let i = 0; i < n; i++) { const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(bPosA[i*3+1]/bc), Math.floor(bPosA[i*3+2]/bc)); (bg.get(k) ?? bg.set(k, []).get(k)).push(i); }
    const J = new Uint16Array(JA.getArray().length), W = new Float32Array(WA.getArray().length);
    let missing = 0, done = 0;
    for (let v = 0; v < TP.length / 3; v++) {
      const x = TP[v*3], y = TP[v*3+1], z = TP[v*3+2];
      let found = [];
      for (let r = 1; r <= 5 && found.length < 4; r++) { found = []; for (let a2 = -r; a2 <= r; a2++) for (let b2 = -r; b2 <= r; b2++) for (let c2 = -r; c2 <= r; c2++) for (const i of bg.get(key(Math.floor(x/bc)+a2, Math.floor(y/bc)+b2, Math.floor(z/bc)+c2)) ?? []) found.push([(bPosA[i*3]-x)**2 + (bPosA[i*3+1]-y)**2 + (bPosA[i*3+2]-z)**2, i]); }
      found.sort((a, b) => a[0] - b[0]); found = found.slice(0, 4);
      const acc2 = new Map();
      for (const [d2, i] of found) { const w0 = 1 / (Math.sqrt(d2) + 0.004); for (let c = 0; c < 4; c++) { const wt = BW[i*4+c]; if (wt <= 0) continue; const tj = toTee[BJ[i*4+c]]; if (tj < 0) { missing++; continue; } acc2.set(tj, (acc2.get(tj) ?? 0) + wt * w0); } }
      const top = [...acc2].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((a, b) => a + b[1], 0);
      if (!tot) { for (let c = 0; c < 4; c++) { J[v*4+c] = JA.getArray()[v*4+c]; W[v*4+c] = WA.getArray()[v*4+c]; } continue; }
      top.forEach(([j, w], c) => { J[v*4+c] = j; W[v*4+c] = w / tot; }); done++;
    }
    tp.setAttribute('JOINTS_0', acc('VEC4', J));
    tp.setAttribute('WEIGHTS_0', acc('VEC4', W));
    console.log('tee reskinned', done, 'missing joint refs', missing, 'joints tee/body', tJoints.length, bJoints.length);
    {
      // Fitted cut: the tee follows the body (a little looser on men) so it shows
      // the shoulders and back the body has, with no lumps of its own.
      const CL = process.env.ZPREFIX && process.env.ZPREFIX !== 'zm' ? .012 : .009;
      const PA2 = tp.getAttribute('POSITION'), Q = PA2.getArray().slice(), nV = Q.length / 3; let fitted = 0;
      for (let v = 0; v < nV; v++) {
        const x = Q[v*3], y = Q[v*3+1], z = Q[v*3+2]; let best = Infinity, bi = -1;
        for (let r = 1; r <= 4 && bi < 0; r++) for (let a2 = -r; a2 <= r; a2++) for (let b2 = -r; b2 <= r; b2++) for (let c2 = -r; c2 <= r; c2++) for (const i of bg.get(key(Math.floor(x/bc)+a2, Math.floor(y/bc)+b2, Math.floor(z/bc)+c2)) ?? []) { const d = (bPosA[i*3]-x)**2 + (bPosA[i*3+1]-y)**2 + (bPosA[i*3+2]-z)**2; if (d < best) { best = d; bi = i; } }
        if (bi < 0) continue; const d = Math.sqrt(best);
        // men: snug over the chest and back, roomier at the hem so belts and waistbands stay under it
        let armW = 0; for (let c = 0; c < 4; c++) if (/upperarm|forearm/i.test(tJoints[J[v*4+c]]?.getName().replace(/[ _]/g, '') ?? '')) armW += W[v*4+c];
        const sleeve = CL === .009 && armW > .35;  // men's sleeves: snug round the arm, no puffed shoulder caps
        const cl = sleeve ? .007 : CL === .009 ? .009 + .009 * Math.min(1, Math.max(0, (1.16 - y) / .12)) : CL; if (d <= cl) continue;
        const nd = cl + (d - cl) * (sleeve ? .1 : .25), f = nd / d;
        for (let c = 0; c < 3; c++) Q[v*3+c] = bPosA[bi*3+c] + (Q[v*3+c] - bPosA[bi*3+c]) * f; fitted++;
      }
      PA2.setArray(Q); { let lo = 9, hi = -9; for (let v = 0; v < nV; v++) { lo = Math.min(lo, Q[v*3+1]); hi = Math.max(hi, Q[v*3+1]); } console.log('tee fitted', fitted, 'y', lo.toFixed(2), hi.toFixed(2)); }
    }
    if (process.env.ZPREFIX && process.env.ZPREFIX !== 'zm') {
      // Women's slim jeans: high-waisted and close through the hips and legs,
      // a few millimetres off the skin, straight down to the ankle.
      for (const name of ['option742_bottom_jeans']) {
        const jn = A.getRoot().listNodes().find(nd => nd.getName() === name); if (!jn) continue;
        for (const jp of jn.getMesh().listPrimitives()) {
          const PJ = jp.getAttribute('POSITION'), Q = PJ.getArray().slice(), nV = Q.length / 3; let fitted = 0;
          for (let v = 0; v < nV; v++) {
            const x = Q[v*3], y = Q[v*3+1], z = Q[v*3+2]; let best = Infinity, bi = -1;
            for (let r = 1; r <= 4 && bi < 0; r++) for (let a2 = -r; a2 <= r; a2++) for (let b2 = -r; b2 <= r; b2++) for (let c2 = -r; c2 <= r; c2++) for (const i of bg.get(key(Math.floor(x/bc)+a2, Math.floor(y/bc)+b2, Math.floor(z/bc)+c2)) ?? []) { const d = (bPosA[i*3]-x)**2 + (bPosA[i*3+1]-y)**2 + (bPosA[i*3+2]-z)**2; if (d < best) { best = d; bi = i; } }
            if (bi < 0) continue; const d = Math.sqrt(best), cl = .006; if (d <= cl) continue;
            const nd = cl + (d - cl) * .12, f = nd / d;
            for (let c = 0; c < 3; c++) Q[v*3+c] = bPosA[bi*3+c] + (Q[v*3+c] - bPosA[bi*3+c]) * f; fitted++;
          }
          PJ.setArray(Q); PJ.setNormalized(false); console.log('slim jeans fitted', name, fitted, 'of', nV);
        }
      }
    }
    if (process.env.TEE_STRAIGHTEN)
    // Let the tee fall straight from the armpit like real cotton instead of
    // shrink-wrapping in under the shoulder blades: below the armpit, the sides
    // keep (almost) the armpit width.
    {
      const PA2 = tp.getAttribute('POSITION'), Q = PA2.getArray().slice(), nV = Q.length / 3;
      const armIdx = new Set(tJoints.map((j, i) => /upperarm|forearm|clavicle/i.test(j.getName().replace(/[ _]/g, '')) ? i : -1).filter(i => i >= 0));
      const armW = new Float32Array(nV); for (let v = 0; v < nV; v++) for (let c = 0; c < 4; c++) if (armIdx.has(J[v*4+c])) armW[v] += W[v*4+c];
      const band = new Map(); for (let v = 0; v < nV; v++) { if (armW[v] > .15) continue; const b = Math.round(Q[v*3+1] / .01); band.set(b, Math.max(band.get(b) ?? 0, Math.abs(Q[v*3]))); }
      const ys = [...band.keys()].sort((a, b) => a - b), top = ys[ys.length - 1];
      // armpit: widest torso band in the upper third
      let armB = top, armWd = 0; for (const b of ys) if (b > top - 22 && b < top - 6 && band.get(b) > armWd) { armWd = band.get(b); armB = b; }
      let moved2 = 0;
      for (let v = 0; v < nV; v++) {
        const y = Q[v*3+1], b = Math.round(y / .01); if (b >= armB || armW[v] > .3) continue;
        const w = band.get(b); if (!w) continue;
        const target = Math.max(w, armWd * (1 - 0.18 * (armB - b) / 100) - .004);
        const side = Math.min(1, Math.max(0, (Math.abs(Q[v*3]) / w - .45) / .4));
        const free = 1 - armW[v] / .3;
        const k = 1 + (target / w - 1) * side * side * free;
        // broad back: the lats fill the shirt out below the armpit
        const sm2 = (a, c, x) => { const t = Math.min(1, Math.max(0, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
        const lat = sm2(armB - 30, armB - 12, b) * (1 - sm2(armB - 5, armB, b));
        const out = 0 * lat;  // no padding: the sides just hang straight
        if (k > 1.001 || out > 1e-4) { Q[v*3] = Q[v*3] * k + Math.sign(Q[v*3]) * out; if (Q[v*3+2] < -.02) Q[v*3+2] -= .4 * out; moved2++; }
      }
      PA2.setArray(Q);
      console.log('tee sides straightened', moved2, 'armpit width', armWd.toFixed(3));
    }
  }
}

// Skin under the short-sleeve tee (zone bit 8) also covers the armpits and the
// upper arms inside the sleeves, so no skin shows through there when he moves.
{
  const teeNd = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_top_tee');
  const zone = pa.getAttribute('_CCZONE');
  if (teeNd && zone) {
    const tp = teeNd.getMesh().listPrimitives()[0], TP = tp.getAttribute('POSITION').getArray(), TN = tp.getAttribute('NORMAL')?.getArray();
    const tc = 0.03, tg = new Map();
    for (let v = 0; v < TP.length / 3; v++) { const k2 = key(Math.floor(TP[v*3]/tc), Math.floor(TP[v*3+1]/tc), Math.floor(TP[v*3+2]/tc)); (tg.get(k2) ?? tg.set(k2, []).get(k2)).push(v); }
    const z = zone.getArray().slice(); let added = 0;
    for (let i = 0; i < n; i++) {
      if (z[i] & 8) continue;
      const x = bPosA[i*3], y = bPosA[i*3+1], zz = bPosA[i*3+2];
      let best = Infinity, bv = -1;
      for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) for (let c2 = -1; c2 <= 1; c2++) for (const v of tg.get(key(Math.floor(x/tc)+a2, Math.floor(y/tc)+b2, Math.floor(zz/tc)+c2)) ?? []) { const d = (TP[v*3]-x)**2 + (TP[v*3+1]-y)**2 + (TP[v*3+2]-zz)**2; if (d < best) { best = d; bv = v; } }
      if (bv < 0 || best > 0.03 * 0.03) continue;
      const inside = !TN || (x - TP[bv*3]) * TN[bv*3] + (y - TP[bv*3+1]) * TN[bv*3+1] + (zz - TP[bv*3+2]) * TN[bv*3+2] < 0.002;
      if (inside) { z[i] |= 8; added++; }
    }
    zone.setArray(z); console.log('tee zone added', added);
  }
}

// The template trousers and shorts pinch into a crumpled fly once fitted to the
// base body; relax that patch so the front hangs loose.
{
  const thighY = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_L_Thigh')).y;
  for (const nd of A.getRoot().listNodes()) {
    if (!/^option742_bottom_(jeans|shorts)$/.test(nd.getName()) || !nd.getMesh()) continue;
    for (const prim of nd.getMesh().listPrimitives()) {
      const P = prim.getAttribute('POSITION').getArray().slice(), I = prim.getIndices()?.getArray(); if (!I) continue;
      const count = P.length / 3, nb = Array.from({length: count}, () => new Set());
      // UV seams split vertices that share a position; smooth them as one so the
      // seams (inseam, fly) cannot pull apart into holes
      const canon = new Int32Array(count), seen = new Map();
      for (let v = 0; v < count; v++) { const k = Math.round(P[v*3]*1e5)+','+Math.round(P[v*3+1]*1e5)+','+Math.round(P[v*3+2]*1e5); if (!seen.has(k)) seen.set(k, v); canon[v] = seen.get(k); }
      for (let t = 0; t < I.length; t += 3) for (let a2 = 0; a2 < 3; a2++) { const a = canon[I[t+a2]]; nb[a].add(canon[I[t+(a2+1)%3]]); nb[a].add(canon[I[t+(a2+2)%3]]); }
      for (let v = 0; v < count; v++) nb[v].delete(v);
      const w = new Float32Array(count); let hits = 0;
      for (let v = 0; v < count; v++) { const x = Math.abs(P[v*3]), y = P[v*3+1];
        if (x < 0.09 && y > thighY - 0.17 && y < thighY + 0.08) { w[v] = Math.min(1, (0.09 - x) / 0.03) * Math.min(1, (y - thighY + 0.17) / 0.04, (thighY + 0.08 - y) / 0.04); hits++; } }
      for (let it = 0; it < 30; it++) { const S = P.slice(); for (let v = 0; v < count; v++) { if (!w[v] || !nb[v].size) continue; let a0 = 0, a1 = 0, a3 = 0; for (const j of nb[v]) { a0 += P[j*3]; a1 += P[j*3+1]; a3 += P[j*3+2]; } const k = nb[v].size, f = 0.55 * w[v]; S[v*3] += f * (a0/k - P[v*3]); S[v*3+1] += f * (a1/k - P[v*3+1]); S[v*3+2] += f * (a3/k - P[v*3+2]); } P.set(S); }
      for (let v = 0; v < count; v++) if (canon[v] !== v) { P[v*3] = P[canon[v]*3]; P[v*3+1] = P[canon[v]*3+1]; P[v*3+2] = P[canon[v]*3+2]; }
      prim.setAttribute('POSITION', acc('VEC3', P));
      console.log('relaxed fly', nd.getName(), hits);
    }
  }
}

// --- sneakers (original geometry built around each foot, CC0) ---
// A lofted upper and sole sized from the body's own foot sections; vertices
// take skin weights and morph deltas from the nearest body vertices so the
// shoes follow every preset's feet.
{
  const shoesNode = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_shoes');
  const sneakerTexture = process.argv[6];
  if (shoesNode && sneakerTexture && fs.existsSync(sneakerTexture)) {
    const P = [], UV = [], I = [];
    const footJoints = new Set(['Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Toe0', 'Bip01_R_Toe0'].map(nm => nameIndexA.get(nm)).filter(v => v !== undefined));
    const R = 30, N = 56;  // profile points, sections
    for (const sideSign of [1, -1]) {
      // body vertices of this foot and ankle
      const foot = [];
      for (let i = 0; i < n; i++) {
        const x = bPosA[i*3], y = bPosA[i*3+1], z = bPosA[i*3+2];
        if (x * sideSign < 0.08 || y > 0.14) continue;
        let fw = 0; for (let c = 0; c < 4; c++) if (footJoints.has(newJ[i*4+c])) fw += newW[i*4+c];
        if (fw > 0.3 || y < 0.1) foot.push([x, y, z]);
      }
      const zs = foot.map(p => p[2]);
      const zHeel = Math.min(...zs) - 0.016, zToe = Math.max(...zs) + 0.030;
      const sections = [];
      for (let s = 0; s < N; s++) {
        const t = s / (N - 1), z = zHeel + (zToe - zHeel) * t;
        let xmin = Infinity, xmax = -Infinity, ymax = 0;
        for (const p of foot) if (Math.abs(p[2] - z) < 0.009) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); ymax = Math.max(ymax, p[1]); }
        sections.push({t, z, xmin, xmax, ymax});
      }
      // fill the empty end sections from their neighbours
      for (const order of [sections, [...sections].reverse()]) { let last = null; for (const sc of order) { if (sc.xmin === Infinity) { if (last) Object.assign(sc, {xmin: last.xmin, xmax: last.xmax, ymax: last.ymax, filled: true}); } else last = sc; } }
      // smooth widths and centre lines along the foot
      const sm = k => sections.map((sc, i) => { let a = 0, c = 0; for (let d = -2; d <= 2; d++) { const o = sections[i + d]; if (o) { a += o[k]; c++; } } return a / c; });
      const xmin = sm('xmin'), xmax = sm('xmax'), ymax = sm('ymax');
      const end = t => { const a = Math.max(0, (t - 0.78) / 0.22), b = Math.max(0, (0.07 - t) / 0.07); return Math.sqrt(Math.max(0.03, 1 - a * a)) * Math.sqrt(Math.max(0.3, 1 - b * b)); };  // round toe: the loft closes itself
      const loft = (shape) => {
        const base = P.length / 3;
        for (let s = 0; s < N; s++) {
          const sc = sections[s], t = sc.t, f = end(t);
          const cx = (xmin[s] + xmax[s]) / 2, {half, y0, y1} = shape(s, t);
          const hw = half * Math.max(f, shape.endMin ?? 0.12), top = y0 + (y1 - y0) * (t > 0.78 ? (shape.toeHeight ?? 0.3) + (1 - (shape.toeHeight ?? 0.3)) * f : 1);
          for (let r = 0; r <= R; r++) {
            const ang = r / R * Math.PI * 2;              // 0 = bottom centre, PI = top centre
            const cs = -Math.cos(ang), sn = Math.sin(ang);
            const ex = shape.ex ?? 3.2, px = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / ex), py = Math.sign(cs) * Math.pow(Math.abs(cs), 2 / ex);
            const spring = (shape.spring ?? 0.013) * Math.pow(Math.max(0, (t - 0.80) / 0.20), 2);  // toe spring: the sole curves up at the front
            const yy = y0 + (py * 0.5 + 0.5) * (top - y0), mid = (y0 + top) / 2;
            const tipV = shape.roundTip ? Math.sqrt(Math.max(0.15, 1 - Math.pow(Math.max(0, (t - 0.93) / 0.07), 2))) : 1;  // round the front edge vertically too
            P.push(cx + px * hw * sideSign, mid + (yy - mid) * tipV + spring, sc.z - (shape.zInset ?? 0) * Math.max(0, (t - 0.6) / 0.4));
            UV.push(shape.u0 + shape.du * (r / R), t);
          }
        }
        for (let s = 0; s < N - 1; s++) for (let r = 0; r < R; r++) {
          const a = base + s * (R + 1) + r, b = a + R + 1;
          if (sideSign > 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1);
        }
        // end caps (fans to the section centre)
        for (const s of [0, N - 1]) {
          const c = P.length / 3, ring = base + s * (R + 1);
          let mx = 0, my = 0, mz = 0; for (let r = 0; r < R; r++) { mx += P[(ring + r)*3]; my += P[(ring + r)*3+1]; mz += P[(ring + r)*3+2]; }
          P.push(mx / R, my / R, mz / R + (s ? (shape.u0 ? 0 : 0.0015) : -0.002)); UV.push(shape.u0 + shape.du * (shape.u0 ? 0.3 : 0.5), s ? 0.98 : 0.02);  // cap colour: the sole side wall, not the seam line
          for (let r = 0; r < R; r++) { const flip = (s === 0) !== (sideSign < 0); flip ? I.push(c, ring + r + 1, ring + r) : I.push(c, ring + r, ring + r + 1); }
        }
      };
      const upper = (s, t) => {
        // a court shoe: collar under the ankle, a padded tongue over the instep, a full rounded toe box
        const collar = t < 0.38 ? 0.078 : 0.078 + Math.min(1, (t - 0.38) / 0.08) * 0.02;
        return {half: (xmax[s] - xmin[s]) / 2 + 0.011, y0: 0.012, y1: Math.max(0.052, Math.min(ymax[s] + 0.013, collar))};
      };
      upper.u0 = 0; upper.du = 0.75; upper.ex = 3.6; upper.zInset = 0.006; upper.endMin = 0.1; upper.toeHeight = 0.5;  // the upper toe stays inside the sole front
      const sole = (s, t) => ({half: (xmax[s] - xmin[s]) / 2 + 0.0155, y0: -0.004, y1: 0.022 + 0.005 * Math.max(0, 1 - t * 1.6)});  // a slim cupsole with a small lip
      sole.u0 = 0.75; sole.du = 0.25; sole.ex = 6; sole.endMin = 0.08; sole.spring = 0.006; sole.roundTip = true;  // the sole keeps a broad rounded front
      loft(upper); loft(sole);
    }
    const count = P.length / 3;
    // weights and morphs from the nearest body vertices
    const J = new Uint16Array(count * 4), W = new Float32Array(count * 4);
    const deltas = morphs.map(() => new Float32Array(count * 3));
    const bc = 0.02, grid = new Map();
    for (let i = 0; i < n; i++) { if (bPosA[i*3+1] > 0.2) continue; const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(bPosA[i*3+1]/bc), Math.floor(bPosA[i*3+2]/bc)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
    for (let v = 0; v < count; v++) {
      const x = P[v*3], y = P[v*3+1], z = P[v*3+2];
      const cx = Math.floor(x/bc), cy = Math.floor(y/bc), cz = Math.floor(z/bc), found = [];
      for (let r = 1; r <= 3 && found.length < 6; r++) { found.length = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) for (const b of grid.get(key(cx+i, cy+j, cz+l)) ?? []) { const dx = bPosA[b*3]-x, dy = bPosA[b*3+1]-y, dz = bPosA[b*3+2]-z; found.push([dx*dx+dy*dy+dz*dz, b]); } }
      found.sort((a, b) => a[0] - b[0]); const near = found.slice(0, 6);
      const acc4 = new Map(); let tot = 0;
      for (const [d, b] of near) { const w = 1 / (d + 1e-6); tot += w;
        for (let c = 0; c < 4; c++) if (newW[b*4+c]) acc4.set(newJ[b*4+c], (acc4.get(newJ[b*4+c]) ?? 0) + newW[b*4+c] * w);
        morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] += m[b*3+c] * w; }); }
      morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] /= tot; });
      const top = [...acc4].sort((a, b) => b[1] - a[1]).slice(0, 4); const sw = top.reduce((a, e) => a + e[1], 0);
      top.forEach(([jn, w], c) => { J[v*4+c] = jn; W[v*4+c] = w / sw; });
    }
    // Taubin-smooth the shoe so the toe and the sole front read as one rounded shape
    { const grp = new Map(), gid = new Int32Array(count);
      for (let v = 0; v < count; v++) { const k2 = `${Math.round(P[v*3]*1e5)},${Math.round(P[v*3+1]*1e5)},${Math.round(P[v*3+2]*1e5)}`; let g = grp.get(k2); if (g === undefined) { g = grp.size; grp.set(k2, g); } gid[v] = g; }
      const G = grp.size, nbs = Array.from({length: G}, () => new Set());
      for (let t = 0; t < I.length; t += 3) for (let a2 = 0; a2 < 3; a2++) { const u = gid[I[t+a2]], w = gid[I[t+(a2+1)%3]]; if (u !== w) { nbs[u].add(w); nbs[w].add(u); } }
      const Q = new Float64Array(G * 3); for (let v = 0; v < count; v++) for (let c = 0; c < 3; c++) Q[gid[v]*3+c] = P[v*3+c];
      for (let it = 0; it < 6; it++) for (const f of [0.5, -0.53]) { const S = new Float64Array(Q); for (let g = 0; g < G; g++) { const k = nbs[g].size; if (!k) continue; let a0 = 0, a1 = 0, a3 = 0; for (const h of nbs[g]) { a0 += Q[h*3]; a1 += Q[h*3+1]; a3 += Q[h*3+2]; } S[g*3] += f * (a0/k - Q[g*3]); S[g*3+1] += f * (a1/k - Q[g*3+1]); S[g*3+2] += f * (a3/k - Q[g*3+2]); } Q.set(S); }
      for (let v = 0; v < count; v++) for (let c = 0; c < 3; c++) P[v*3+c] = Q[gid[v]*3+c]; }
    // smooth normals per loft
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const image = A.createTexture('Sneaker').setImage(fs.readFileSync(sneakerTexture)).setMimeType('image/jpeg').setURI('sneaker.jpg');
    const mat = A.createMaterial('Sneaker').setBaseColorTexture(image).setRoughnessFactor(0.62).setMetallicFactor(0).setDoubleSided(false);
    const prim = A.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(geo.getAttribute('normal').array)))
      .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
      .setAttribute('JOINTS_0', acc('VEC4', J)).setAttribute('WEIGHTS_0', acc('VEC4', W))
      .setIndices(acc('SCALAR', new Uint32Array(I)));
    deltas.forEach((d, k) => prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', d))));
    const mesh = shoesNode.getMesh();
    for (const old of mesh.listPrimitives()) mesh.removePrimitive(old);
    mesh.addPrimitive(prim).setWeights(new Array(morphs.length).fill(0)).setExtras({...mesh.getExtras(), targetNames: morphNames});
    console.log('sneakers', count, 'verts', I.length / 3, 'tris');
    // The template's shoe zone (bit 1) also hid the socks up the shin. The
    // sneakers are low, so only the skin inside them is masked now.
    const zone = pa.getAttribute('_CCZONE');
    if (zone) {
      const z = zone.getArray().slice(); let inside = 0;
      for (let i = 0; i < n; i++) {
        const y = bPosA[i*3+1], x = bPosA[i*3];
        let fw = 0; for (let c = 0; c < 4; c++) if (footJoints.has(newJ[i*4+c])) fw += newW[i*4+c];
        const hide = Math.abs(x) > 0.08 && y < 0.058 && (fw > 0.3 || y < 0.04);
        z[i] = hide ? (z[i] | 1) : (z[i] & ~1); if (hide) inside++;
      }
      zone.setArray(z); console.log('shoe zone vertices', inside);
    }
  }
}

// --- crew-neck tee ("T-SHIRT 3D Model Free", Mohammad Rajabloo, CC BY 4.0) ---
// Simplified, scaled to the base body, settled onto the skin, then rigged and
// given the body's morphs like every other garment.
{
  const teePath = process.argv[7], cottonPath = process.argv[8];
  const teeNode0 = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_top_tee');
  if (teePath && fs.existsSync(teePath) && teeNode0) {
    const T = await io.read(teePath);
    // Merge the scan's chunks, weld its sewn panel seams, then simplify.
    const raw = [], rawI = [];
    for (const nd of T.getRoot().listNodes()) {
      const m = nd.getMesh(); if (!m) continue;
      const Wm = new THREE.Matrix4().fromArray(nd.getWorldMatrix()), e = [], v = new THREE.Vector3();
      for (const p of m.listPrimitives()) {
        const base = raw.length / 3, pos = p.getAttribute('POSITION');
        for (let i = 0; i < pos.getCount(); i++) { v.fromArray(pos.getElement(i, e)).applyMatrix4(Wm); raw.push(v.x, v.y, v.z); }
        for (const k of p.getIndices().getArray()) rawI.push(base + k);
      }
    }
    const cell = 0.0025, slot = new Map(), remap = new Int32Array(raw.length / 3), Pw = [];
    for (let i = 0; i < raw.length / 3; i++) {
      const k = `${Math.round(raw[i*3]/cell)},${Math.round(raw[i*3+1]/cell)},${Math.round(raw[i*3+2]/cell)}`;
      let s2 = slot.get(k); if (s2 === undefined) { s2 = Pw.length / 3; slot.set(k, s2); Pw.push(raw[i*3], raw[i*3+1], raw[i*3+2]); }
      remap[i] = s2;
    }
    const Iw = [];
    for (let t = 0; t < rawI.length; t += 3) { const a = remap[rawI[t]], b = remap[rawI[t+1]], c = remap[rawI[t+2]]; if (a !== b && b !== c && a !== c) Iw.push(a, b, c); }
    const [simple] = MeshoptSimplifier.simplify(new Uint32Array(Iw), new Float32Array(Pw), 3, 3 * 28000, 0.01, ['LockBorder']);
    const used = new Map(), P = [], UV = [], I = [];
    for (const k of simple) { let v2 = used.get(k); if (v2 === undefined) { v2 = P.length / 3; used.set(k, v2); P.push(Pw[k*3], Pw[k*3+1], Pw[k*3+2]); UV.push(Pw[k*3] * 2, Pw[k*3+1] * 2); } I.push(v2); }
    console.log('tee weld', raw.length / 3, '->', Pw.length / 3, 'simplified tris', I.length / 3);
    const count = P.length / 3;
    // tee landmarks
    let tmin = [Infinity, Infinity, Infinity], tmax = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) { tmin[c] = Math.min(tmin[c], P[i*3+c]); tmax[c] = Math.max(tmax[c], P[i*3+c]); }
    const tH = tmax[1] - tmin[1], band = tmin[1] + tH * 0.4;
    let tW = 0, tz0 = Infinity, tz1 = -Infinity;
    for (let i = 0; i < count; i++) if (Math.abs(P[i*3+1] - band) < tH * 0.03) { tW = Math.max(tW, Math.abs(P[i*3])); tz0 = Math.min(tz0, P[i*3+2]); tz1 = Math.max(tz1, P[i*3+2]); }
    // body landmarks (B space): chest band without the arms
    const neckY = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_Neck')).y;
    const thighY = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_L_Thigh')).y;
    const topY = neckY - 0.012, hemY = thighY - 0.05;
    const chestY = hemY + (topY - hemY) * 0.4;
    let bW = 0, bz0 = Infinity, bz1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = bPosA[i*3], y = bPosA[i*3+1], z = bPosA[i*3+2]; if (Math.abs(y - chestY) < 0.02 && Math.abs(x) < 0.2) { bW = Math.max(bW, Math.abs(x)); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); } }
    const sx = (bW + 0.03) / tW, sy = (topY - hemY) / tH, sz = ((bz1 - bz0) / 2 + 0.03) / ((tz1 - tz0) / 2);
    const cz = (bz0 + bz1) / 2, tcz = (tz0 + tz1) / 2;
    for (let i = 0; i < count; i++) { P[i*3] *= sx; P[i*3+1] = hemY + (P[i*3+1] - tmin[1]) * sy; P[i*3+2] = cz + (P[i*3+2] - tcz) * sz; }
    console.log('tee', count, 'verts; scale', sx.toFixed(3), sy.toFixed(3), sz.toFixed(3));
    // body normals
    const bIdx = pa.getIndices().getArray(), bN = new Float32Array(n * 3);
    { const q = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), f = new THREE.Vector3();
      for (let t = 0; t < bIdx.length; t += 3) { const [a, b, c] = [bIdx[t], bIdx[t+1], bIdx[t+2]]; q.fromArray(bPosA, a*3); e1.fromArray(bPosA, b*3).sub(q); e2.fromArray(bPosA, c*3).sub(q); f.crossVectors(e1, e2); for (const v of [a, b, c]) for (let x = 0; x < 3; x++) bN[v*3+x] += f.getComponent(x); }
      for (let v = 0; v < n; v++) q.fromArray(bN, v*3).normalize().toArray(bN, v*3); }
    const bc = 0.025, grid = new Map();
    for (let i = 0; i < n; i++) { if (bPosA[i*3+1] < hemY - 0.15) continue; const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(bPosA[i*3+1]/bc), Math.floor(bPosA[i*3+2]/bc)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
    const nearestK = (x, y, z, k) => { const cx = Math.floor(x/bc), cy = Math.floor(y/bc), cz2 = Math.floor(z/bc), found = [];
      for (let r = 1; r <= 4 && found.length < k; r++) { found.length = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) for (const b of grid.get(key(cx+i, cy+j, cz2+l)) ?? []) { const dx = bPosA[b*3]-x, dy = bPosA[b*3+1]-y, dz = bPosA[b*3+2]-z; found.push([dx*dx+dy*dy+dz*dz, b]); } }
      return found.sort((a, b) => a[0] - b[0]).slice(0, k); };
    // neighbours for smoothing
    const nb = Array.from({length: count}, () => new Set());
    for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) { nb[I[t+a]].add(I[t+(a+1)%3]); nb[I[t+a]].add(I[t+(a+2)%3]); }
    // settle onto the body: keep 5 mm off the skin, draw loose cloth in (looser at the hem and sleeves)
    for (let pass = 0; pass < 4; pass++) {
      const D = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const x = P[i*3], y = P[i*3+1], z = P[i*3+2], near = nearestK(x, y, z, 5); if (!near.length) continue;
        let sx2 = 0, sy2 = 0, sz2 = 0, nx = 0, ny = 0, nz = 0;
        for (const [, b] of near) { sx2 += bPosA[b*3]; sy2 += bPosA[b*3+1]; sz2 += bPosA[b*3+2]; nx += bN[b*3]; ny += bN[b*3+1]; nz += bN[b*3+2]; }
        const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        const d = (x - sx2 / near.length) * nx + (y - sy2 / near.length) * ny + (z - sz2 / near.length) * nz;
        const hem = Math.max(0, Math.min(1, (hemY + 0.12 - y) / 0.12));
        const loose = 0.022 + 0.018 * hem;
        let move = 0;
        const snug = 0.005 + 0.011 * hem;  // clear the jeans waistband at the hem
        if (d < snug) move = snug - d; else if (d > loose) move = -(d - loose) * 0.5;
        D[i*3] = nx * move; D[i*3+1] = ny * move; D[i*3+2] = nz * move;
      }
      for (let it = 0; it < 6; it++) { const S = new Float32Array(D); for (let i = 0; i < count; i++) { if (!nb[i].size) continue; let a0 = 0, a1 = 0, a2 = 0; for (const j of nb[i]) { a0 += D[j*3]; a1 += D[j*3+1]; a2 += D[j*3+2]; } const k = nb[i].size; S[i*3] = D[i*3]*.5 + a0/k*.5; S[i*3+1] = D[i*3+1]*.5 + a1/k*.5; S[i*3+2] = D[i*3+2]*.5 + a2/k*.5; } D.set(S); }
      for (let i = 0; i < count * 3; i++) P[i] += D[i];
    }
    const armJoints = new Set([...nameIndexA].filter(([nm]) => /UpperArm|Forearm/.test(nm)).map(([, ix]) => ix));
    // Taubin smoothing removes the lumps the settling leaves (boundaries kept)
    { const edgeCount = new Map(); for (let t = 0; t < I.length; t += 3) for (let a2 = 0; a2 < 3; a2++) { const u = I[t+a2], w = I[t+(a2+1)%3], k2 = u < w ? u + ',' + w : w + ',' + u; edgeCount.set(k2, (edgeCount.get(k2) ?? 0) + 1); }
      const border = new Uint8Array(count); for (const [k2, c] of edgeCount) if (c === 1) { const [u, w] = k2.split(',').map(Number); border[u] = border[w] = 1; }
      for (let it = 0; it < 8; it++) for (const f of [0.5, -0.53]) { const S = new Float32Array(P); for (let i = 0; i < count; i++) { if (!nb[i].size) continue; let a0 = 0, a1 = 0, a2 = 0; const lim = border[i] ? [...nb[i]].filter(j => border[j]) : [...nb[i]]; if (!lim.length) continue; for (const j of lim) { a0 += P[j*3]; a1 += P[j*3+1]; a2 += P[j*3+2]; } const k = lim.length; S[i*3] += f * (a0/k - P[i*3]); S[i*3+1] += f * (a1/k - P[i*3+1]); S[i*3+2] += f * (a2/k - P[i*3+2]); } for (let i = 0; i < count * 3; i++) P[i] = S[i]; } }
    // final hard push so nothing sits inside the skin (more room at the hem for the waistband)
    for (let i = 0; i < count; i++) { const near = nearestK(P[i*3], P[i*3+1], P[i*3+2], 3); if (!near.length) continue; const b = near[0][1];
      const d = (P[i*3]-bPosA[b*3])*bN[b*3] + (P[i*3+1]-bPosA[b*3+1])*bN[b*3+1] + (P[i*3+2]-bPosA[b*3+2])*bN[b*3+2];
      let armW = 0; for (let c = 0; c < 4; c++) if (armJoints.has(newJ[b*4+c])) armW += newW[b*4+c];
      const need = Math.max(0.004 + 0.014 * Math.max(0, Math.min(1, (hemY + 0.10 - P[i*3+1]) / 0.10)), armW > 0.5 ? 0.010 : 0);
      if (d < need) for (let c = 0; c < 3; c++) P[i*3+c] += bN[b*3+c] * (need - d); }
    // rig + morphs
    const Jt = new Uint16Array(count * 4), Wt = new Float32Array(count * 4), deltas = morphs.map(() => new Float32Array(count * 3));
    for (let v = 0; v < count; v++) {
      const near = nearestK(P[v*3], P[v*3+1], P[v*3+2], 6), acc4 = new Map(); let tot = 0;
      for (const [d, b] of near) { const w = 1 / (d * d + 1e-10); tot += w; for (let c = 0; c < 4; c++) if (newW[b*4+c]) acc4.set(newJ[b*4+c], (acc4.get(newJ[b*4+c]) ?? 0) + newW[b*4+c] * w);  // favour the nearest skin so sleeves follow the arm
        morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] += m[b*3+c] * w; }); }
      if (tot) morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] /= tot; });
      const top = [...acc4].sort((a, b) => b[1] - a[1]).slice(0, 4), sw = top.reduce((a, e) => a + e[1], 0) || 1;
      top.forEach(([jn, w], c) => { Jt[v*4+c] = jn; Wt[v*4+c] = w / sw; });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const tex = A.createTexture('Cotton').setImage(fs.readFileSync(cottonPath)).setMimeType('image/jpeg').setURI('cotton.jpg');
    const mat = A.createMaterial('Crew tee').setBaseColorTexture(tex).setRoughnessFactor(0.9).setMetallicFactor(0).setDoubleSided(true);
    const prim = A.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(geo.getAttribute('normal').array)))
      .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
      .setAttribute('JOINTS_0', acc('VEC4', Jt)).setAttribute('WEIGHTS_0', acc('VEC4', Wt))
      .setIndices(acc('SCALAR', new Uint32Array(I)));
    deltas.forEach((d, k) => prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', d))));
    const mesh = A.createMesh('option742_top_crew').addPrimitive(prim).setWeights(new Array(morphs.length).fill(0)).setExtras({targetNames: morphNames});
    const node = A.createNode('option742_top_crew').setMesh(mesh).setSkin(teeNode0.getSkin());
    (teeNode0.getParentNode() ?? A.getRoot().listScenes()[0]).addChild(node);
    console.log('crew tee', count, 'verts', I.length / 3, 'tris');
  }
}

// --- cargo shorts (from the project's own reference hero scan, hero-rigged-v181) ---
// The white cargo shorts are cut out of the hero's surface by texture colour,
// mapped onto the base body, settled off the skin and rigged like the tee.
{
  const heroPath = process.argv[9];
  const shortsNode0 = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_bottom_shorts');
  if (heroPath && fs.existsSync(heroPath) && shortsNode0) {
    const sharp = (await import('sharp')).default;
    const Hd = await io.read(heroPath); await Hd.transform(dequantize());
    const hn = Hd.getRoot().listNodes().find(nd => nd.getMesh() && nd.getSkin()), hs = hn.getSkin();
    const Q = new THREE.Matrix4().fromArray(hs.listJoints()[0].getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(hs.getInverseBindMatrices().getElement(0, [])));
    const hp = hn.getMesh().listPrimitives()[0], hmat = hp.getMaterial();
    const baseImg = hmat.getBaseColorTexture().getImage(), normImg = hmat.getNormalTexture()?.getImage();
    const {data: px, info} = await sharp(Buffer.from(baseImg)).removeAlpha().raw().toBuffer({resolveWithObject: true});
    const texel = (u, v) => { const x = Math.min(info.width - 1, Math.max(0, Math.floor(u * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(v * info.height))); const o = (y * info.width + x) * 3; return [px[o], px[o+1], px[o+2]]; };
    const HP = hp.getAttribute('POSITION'), HUV = hp.getAttribute('TEXCOORD_0'), HI = hp.getIndices().getArray();
    const hpos = [], huv = [], e = [], v = new THREE.Vector3();
    for (let i = 0; i < HP.getCount(); i++) { v.fromArray(HP.getElement(i, e)).applyMatrix4(Q); hpos.push(v.x, v.y, v.z); huv.push(...HUV.getElement(i, [])); }
    const heroJ = Object.fromEntries(hs.listJoints().map(j => [j.getName(), j.getWorldTranslation()]));
    const keep = [];
    for (let t = 0; t < HI.length; t += 3) {
      const [a, b, c] = [HI[t], HI[t+1], HI[t+2]];
      const y = (hpos[a*3+1] + hpos[b*3+1] + hpos[c*3+1]) / 3;
      if (y < 0.40 || y > 1.06) continue;
      const u = (huv[a*2] + huv[b*2] + huv[c*2]) / 3, w = (huv[a*2+1] + huv[b*2+1] + huv[c*2+1]) / 3;
      const [r, g, bl] = texel(u, w), bright = (r + g + bl) / 3;
      if (r - bl < 38 && bright > 95) keep.push(a, b, c);
    }
    // drop small islands (the hero's light watch strap and stray specks matched the colour)
    { const par = new Map(); const f = x => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
      for (const k of keep) if (!par.has(k)) par.set(k, k);
      for (let t = 0; t < keep.length; t += 3) { const r0 = f(keep[t]); for (const q of [keep[t+1], keep[t+2]]) { const r1 = f(q); if (r1 !== r0) par.set(r1, r0); } }
      const size = new Map(); for (let t = 0; t < keep.length; t += 3) { const r = f(keep[t]); size.set(r, (size.get(r) || 0) + 1); }
      const big = Math.max(...size.values()), bigRoot = [...size].find(([, n]) => n === big)[0];
      let bx = 0; const cx = new Map(), cn = new Map(), cy = new Map();
      for (let t = 0; t < keep.length; t += 3) { const r = f(keep[t]); const x = Math.abs(hpos[keep[t]*3]); if (r === bigRoot) bx = Math.max(bx, x); cx.set(r, (cx.get(r) || 0) + x); cy.set(r, (cy.get(r) || 0) + hpos[keep[t]*3+1]); cn.set(r, (cn.get(r) || 0) + 1); }
      const kept = [];
      for (let t = 0; t < keep.length; t += 3) { const r = f(keep[t]); if (r !== bigRoot && size.get(r) < 400 && cx.get(r) / cn.get(r) > bx * 0.97 && cy.get(r) / cn.get(r) > 0.78) continue; kept.push(keep[t], keep[t+1], keep[t+2]); }
      console.log('cargo islands', size.size, 'tris kept', kept.length / 3, 'of', keep.length / 3);
      keep.length = 0; keep.push(...kept); }
    // compact
    const map = new Map(), P = [], UV = [], I = [];
    for (const k of keep) { let n2 = map.get(k); if (n2 === undefined) { n2 = P.length / 3; map.set(k, n2); P.push(hpos[k*3], hpos[k*3+1], hpos[k*3+2]); UV.push(huv[k*2], huv[k*2+1]); } I.push(n2); }
    const count = P.length / 3;
    // map hero -> base body: heights piecewise by thigh and knee, widths by hips
    const bThigh = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_L_Thigh')), bKnee = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_L_Calf'));
    const hThigh = heroJ['Bip01_L_Thigh'], hKnee = heroJ['Bip01_L_Calf'];
    const mapY = y => y >= hThigh[1] ? bThigh.y + (y - hThigh[1]) * (bThigh.y - bKnee.y) / (hThigh[1] - hKnee[1]) : bKnee.y + (y - hKnee[1]) * (bThigh.y - bKnee.y) / (hThigh[1] - hKnee[1]);
    const hipBand = (pos, y0, xs) => { let w = 0, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < pos.length / 3; i++) if (Math.abs(pos[i*3+1] - y0) < 0.02 && Math.abs(pos[i*3]) < xs) { w = Math.max(w, Math.abs(pos[i*3])); z0 = Math.min(z0, pos[i*3+2]); z1 = Math.max(z1, pos[i*3+2]); } return [w, z0, z1]; };
    const [hw, hz0, hz1] = hipBand(hpos, hThigh[1], 0.3), [bw, bz0, bz1] = hipBand(bPosA, bThigh.y, 0.3);
    const sx = bw / hw, sz = (bz1 - bz0) / (hz1 - hz0), hcz = (hz0 + hz1) / 2, bcz = (bz0 + bz1) / 2;
    for (let i = 0; i < count; i++) { P[i*3] *= sx; P[i*3+1] = mapY(P[i*3+1]); P[i*3+2] = bcz + (P[i*3+2] - hcz) * sz; }
    console.log('cargo', count, 'verts', I.length / 3, 'tris; scale', sx.toFixed(3), sz.toFixed(3));
    // settle and rig (same as the tee)
    const bIdx = pa.getIndices().getArray(), bN = new Float32Array(n * 3);
    { const q = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), f = new THREE.Vector3();
      for (let t = 0; t < bIdx.length; t += 3) { const [a, b, c] = [bIdx[t], bIdx[t+1], bIdx[t+2]]; q.fromArray(bPosA, a*3); e1.fromArray(bPosA, b*3).sub(q); e2.fromArray(bPosA, c*3).sub(q); f.crossVectors(e1, e2); for (const vv of [a, b, c]) for (let x = 0; x < 3; x++) bN[vv*3+x] += f.getComponent(x); }
      for (let vv = 0; vv < n; vv++) q.fromArray(bN, vv*3).normalize().toArray(bN, vv*3); }
    const bc = 0.025, grid = new Map();
    for (let i = 0; i < n; i++) { const y = bPosA[i*3+1]; if (y < 0.3 || y > 1.3) continue; const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(y/bc), Math.floor(bPosA[i*3+2]/bc)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
    const nearestK = (x, y, z, k) => { const cx = Math.floor(x/bc), cy = Math.floor(y/bc), cz2 = Math.floor(z/bc), found = [];
      for (let r = 1; r <= 4 && found.length < k; r++) { found.length = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) for (const b of grid.get(key(cx+i, cy+j, cz2+l)) ?? []) { const dx = bPosA[b*3]-x, dy = bPosA[b*3+1]-y, dz = bPosA[b*3+2]-z; found.push([dx*dx+dy*dy+dz*dz, b]); } }
      return found.sort((a, b) => a[0] - b[0]).slice(0, k); };
    const nb = Array.from({length: count}, () => new Set());
    for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) { nb[I[t+a]].add(I[t+(a+1)%3]); nb[I[t+a]].add(I[t+(a+2)%3]); }
    for (let pass = 0; pass < 4; pass++) {
      const D = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const near = nearestK(P[i*3], P[i*3+1], P[i*3+2], 5); if (!near.length) continue;
        let sx2 = 0, sy2 = 0, sz2 = 0, nx = 0, ny = 0, nz = 0;
        for (const [, b] of near) { sx2 += bPosA[b*3]; sy2 += bPosA[b*3+1]; sz2 += bPosA[b*3+2]; nx += bN[b*3]; ny += bN[b*3+1]; nz += bN[b*3+2]; }
        const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        const d = (P[i*3] - sx2 / near.length) * nx + (P[i*3+1] - sy2 / near.length) * ny + (P[i*3+2] - sz2 / near.length) * nz;
        let move = 0; if (d < 0.009) move = 0.009 - d; else if (d > 0.045) move = -(d - 0.045) * 0.5;
        D[i*3] = nx * move; D[i*3+1] = ny * move; D[i*3+2] = nz * move;
      }
      for (let it = 0; it < 4; it++) { const S = new Float32Array(D); for (let i = 0; i < count; i++) { if (!nb[i].size) continue; let a0 = 0, a1 = 0, a2 = 0; for (const j of nb[i]) { a0 += D[j*3]; a1 += D[j*3+1]; a2 += D[j*3+2]; } const k = nb[i].size; S[i*3] = D[i*3]*.5 + a0/k*.5; S[i*3+1] = D[i*3+1]*.5 + a1/k*.5; S[i*3+2] = D[i*3+2]*.5 + a2/k*.5; } D.set(S); }
      for (let i = 0; i < count * 3; i++) P[i] += D[i];
    }
    // smooth out the scan's bunching (crotch and fly) before the final push
    { const ec = new Map(); for (let t = 0; t < I.length; t += 3) for (let a2 = 0; a2 < 3; a2++) { const u = I[t+a2], w = I[t+(a2+1)%3], k2 = u < w ? u + ',' + w : w + ',' + u; ec.set(k2, (ec.get(k2) ?? 0) + 1); }
      const border = new Uint8Array(count); for (const [k2, c] of ec) if (c === 1) { const [u, w] = k2.split(',').map(Number); border[u] = border[w] = 1; }
      // the crotch and fly of the scan are crumpled: relax that patch much harder
      const crotch = new Uint8Array(count);
      for (let i = 0; i < count; i++) if (Math.abs(P[i*3]) < 0.075 && P[i*3+1] > bThigh.y - 0.16 && P[i*3+1] < bThigh.y + 0.07 || Math.abs(P[i*3]) < 0.11 && P[i*3+2] < bcz && P[i*3+1] > bThigh.y - 0.12 && P[i*3+1] < bThigh.y + 0.2) crotch[i] = 1;
      for (let it = 0; it < 40; it++) { const S = new Float32Array(P); for (let i = 0; i < count; i++) { if (!crotch[i] || !nb[i].size || border[i]) continue; let a0 = 0, a1 = 0, a2 = 0; for (const j of nb[i]) { a0 += P[j*3]; a1 += P[j*3+1]; a2 += P[j*3+2]; } const k = nb[i].size; S[i*3] += 0.6 * (a0/k - P[i*3]); S[i*3+1] += 0.6 * (a1/k - P[i*3+1]); S[i*3+2] += 0.6 * (a2/k - P[i*3+2]); } P.splice(0, P.length, ...S); }
      for (let it = 0; it < 10; it++) for (const f of [0.5, -0.53]) { const S = new Float32Array(P); for (let i = 0; i < count; i++) { if (!nb[i].size || border[i]) continue; let a0 = 0, a1 = 0, a2 = 0; for (const j of nb[i]) { a0 += P[j*3]; a1 += P[j*3+1]; a2 += P[j*3+2]; } const k = nb[i].size; S[i*3] += f * (a0/k - P[i*3]); S[i*3+1] += f * (a1/k - P[i*3+1]); S[i*3+2] += f * (a2/k - P[i*3+2]); } for (let i = 0; i < count * 3; i++) P[i] = S[i]; } }
    for (let i = 0; i < count; i++) { const near = nearestK(P[i*3], P[i*3+1], P[i*3+2], 3); if (!near.length) continue; const b = near[0][1];
      const d = (P[i*3]-bPosA[b*3])*bN[b*3] + (P[i*3+1]-bPosA[b*3+1])*bN[b*3+1] + (P[i*3+2]-bPosA[b*3+2])*bN[b*3+2];
      if (d < 0.007) for (let c = 0; c < 3; c++) P[i*3+c] += bN[b*3+c] * (0.007 - d); }
    const Jt = new Uint16Array(count * 4), Wt = new Float32Array(count * 4), deltas = morphs.map(() => new Float32Array(count * 3));
    for (let vv = 0; vv < count; vv++) {
      const near = nearestK(P[vv*3], P[vv*3+1], P[vv*3+2], 6), acc4 = new Map(); let tot = 0;
      for (const [d, b] of near) { const w = 1 / (d + 1e-6); tot += w; for (let c = 0; c < 4; c++) if (newW[b*4+c]) acc4.set(newJ[b*4+c], (acc4.get(newJ[b*4+c]) ?? 0) + newW[b*4+c] * w);
        morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][vv*3+c] += m[b*3+c] * w; }); }
      if (tot) morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][vv*3+c] /= tot; });
      const top = [...acc4].sort((a, b) => b[1] - a[1]).slice(0, 4), sw = top.reduce((a, q) => a + q[1], 0) || 1;
      top.forEach(([jn, w], c) => { Jt[vv*4+c] = jn; Wt[vv*4+c] = w / sw; });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const jpg = async img => await sharp(Buffer.from(img)).resize(1024, 1024).jpeg({quality: 86}).toBuffer();
    const cleanBase = async img => {
      const {data, info: inf} = await sharp(Buffer.from(img)).removeAlpha().raw().toBuffer({resolveWithObject: true});
      for (let o = 0; o < data.length; o += 3) if (data[o] - data[o+2] > 40 || (data[o] + data[o+1] + data[o+2]) < 150) { data[o] = 226; data[o+1] = 225; data[o+2] = 221; }
      return await sharp(data, {raw: {width: inf.width, height: inf.height, channels: 3}}).resize(1024, 1024).jpeg({quality: 86}).toBuffer();
    };
    const base = A.createTexture('Cargo shorts').setImage(await cleanBase(baseImg)).setMimeType('image/jpeg').setURI('cargo.jpg');
    const mat = A.createMaterial('Cargo shorts').setBaseColorTexture(base).setRoughnessFactor(0.88).setMetallicFactor(0).setDoubleSided(true);
    if (normImg) mat.setNormalTexture(A.createTexture('Cargo shorts normal').setImage(await jpg(normImg)).setMimeType('image/jpeg').setURI('cargo-n.jpg'));
    const prim = A.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(geo.getAttribute('normal').array)))
      .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
      .setAttribute('JOINTS_0', acc('VEC4', Jt)).setAttribute('WEIGHTS_0', acc('VEC4', Wt))
      .setIndices(acc('SCALAR', new Uint32Array(I)));
    deltas.forEach((d, k) => prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', d))));
    const mesh = A.createMesh('option742_bottom_cargo').addPrimitive(prim).setWeights(new Array(morphs.length).fill(0)).setExtras({targetNames: morphNames});
    const node = A.createNode('option742_bottom_cargo').setMesh(mesh).setSkin(shortsNode0.getSkin());
    (shortsNode0.getParentNode() ?? A.getRoot().listScenes()[0]).addChild(node);
  }
}

// --- tight curly top (the reference hero's own hair, hero-rigged-v181) ---
// Dark hair texels on the crown are cut out, mapped head-to-head onto the base
// body and kept just off the scalp; the texture becomes a tintable grey.
{
  const heroPath = process.argv[9];
  const shortsNode0 = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_hair_curls');
  if (heroPath && fs.existsSync(heroPath) && shortsNode0) {
    const sharp = (await import('sharp')).default;
    const Hd = await io.read(heroPath); await Hd.transform(dequantize());
    const hn = Hd.getRoot().listNodes().find(nd => nd.getMesh() && nd.getSkin()), hs = hn.getSkin();
    const Q = new THREE.Matrix4().fromArray(hs.listJoints()[0].getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(hs.getInverseBindMatrices().getElement(0, [])));
    const hp = hn.getMesh().listPrimitives()[0], hmat = hp.getMaterial();
    const baseImg = hmat.getBaseColorTexture().getImage(), normImg = hmat.getNormalTexture()?.getImage();
    const {data: px, info} = await sharp(Buffer.from(baseImg)).removeAlpha().raw().toBuffer({resolveWithObject: true});
    const texel = (u, v) => { const x = Math.min(info.width - 1, Math.max(0, Math.floor(u * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(v * info.height))); const o = (y * info.width + x) * 3; return [px[o], px[o+1], px[o+2]]; };
    const HP = hp.getAttribute('POSITION'), HUV = hp.getAttribute('TEXCOORD_0'), HI = hp.getIndices().getArray();
    const hpos = [], huv = [], e = [], v = new THREE.Vector3();
    for (let i = 0; i < HP.getCount(); i++) { v.fromArray(HP.getElement(i, e)).applyMatrix4(Q); hpos.push(v.x, v.y, v.z); huv.push(...HUV.getElement(i, [])); }
    const heroJ = Object.fromEntries(hs.listJoints().map(j => [j.getName(), j.getWorldTranslation()]));
    const keep = [];
    for (let t = 0; t < HI.length; t += 3) {
      const [a, b, c] = [HI[t], HI[t+1], HI[t+2]];
      const y = (hpos[a*3+1] + hpos[b*3+1] + hpos[c*3+1]) / 3;
      if (y < 1.695) continue;
      const u = (huv[a*2] + huv[b*2] + huv[c*2]) / 3, w = (huv[a*2+1] + huv[b*2+1] + huv[c*2+1]) / 3;
      const [r, g, bl] = texel(u, w), bright = (r + g + bl) / 3;
      if (bright < 75) keep.push(a, b, c);
    }
    // compact
    const map = new Map(), P = [], UV = [], I = [];
    for (const k of keep) { let n2 = map.get(k); if (n2 === undefined) { n2 = P.length / 3; map.set(k, n2); P.push(hpos[k*3], hpos[k*3+1], hpos[k*3+2]); UV.push(huv[k*2], huv[k*2+1]); } I.push(n2); }
    const count = P.length / 3;
    // map hero head -> base head: joint to joint, scaled by skull width
    const hHead = new THREE.Vector3(...heroJ['Bip01_Head']), bHead = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_Head'));
    const skull = (pos, c) => { let w = 0; for (let i = 0; i < pos.length / 3; i++) if (Math.abs(pos[i*3+1] - (c.y + 0.08)) < 0.01) w = Math.max(w, Math.abs(pos[i*3] - c.x)); return w; };
    let bTop = 0, hTop = 0; for (let i = 1; i < bPosA.length; i += 3) bTop = Math.max(bTop, bPosA[i]); for (let i = 1; i < hpos.length; i += 3) hTop = Math.max(hTop, hpos[i]);
    const sc = (bTop - bHead.y + 0.012) / (hTop - hHead.y);  // crown height above the head joint, hair included
    for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) P[i*3+c] = bHead.getComponent(c) + (P[i*3+c] - hHead.getComponent(c)) * sc;
    console.log('curly top', count, 'verts', I.length / 3, 'tris; scale', sc.toFixed(3));
    // settle and rig (same as the tee)
    const bIdx = pa.getIndices().getArray(), bN = new Float32Array(n * 3);
    { const q = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), f = new THREE.Vector3();
      for (let t = 0; t < bIdx.length; t += 3) { const [a, b, c] = [bIdx[t], bIdx[t+1], bIdx[t+2]]; q.fromArray(bPosA, a*3); e1.fromArray(bPosA, b*3).sub(q); e2.fromArray(bPosA, c*3).sub(q); f.crossVectors(e1, e2); for (const vv of [a, b, c]) for (let x = 0; x < 3; x++) bN[vv*3+x] += f.getComponent(x); }
      for (let vv = 0; vv < n; vv++) q.fromArray(bN, vv*3).normalize().toArray(bN, vv*3); }
    const bc = 0.025, grid = new Map();
    for (let i = 0; i < n; i++) { const y = bPosA[i*3+1]; if (y < 1.45) continue; const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(y/bc), Math.floor(bPosA[i*3+2]/bc)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
    const nearestK = (x, y, z, k) => { const cx = Math.floor(x/bc), cy = Math.floor(y/bc), cz2 = Math.floor(z/bc), found = [];
      for (let r = 1; r <= 4 && found.length < k; r++) { found.length = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) for (const b of grid.get(key(cx+i, cy+j, cz2+l)) ?? []) { const dx = bPosA[b*3]-x, dy = bPosA[b*3+1]-y, dz = bPosA[b*3+2]-z; found.push([dx*dx+dy*dy+dz*dz, b]); } }
      return found.sort((a, b) => a[0] - b[0]).slice(0, k); };
    const nb = Array.from({length: count}, () => new Set());
    for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) { nb[I[t+a]].add(I[t+(a+1)%3]); nb[I[t+a]].add(I[t+(a+2)%3]); }
    for (let pass = 0; pass < 4; pass++) {
      const D = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const near = nearestK(P[i*3], P[i*3+1], P[i*3+2], 5); if (!near.length) continue;
        let sx2 = 0, sy2 = 0, sz2 = 0, nx = 0, ny = 0, nz = 0;
        for (const [, b] of near) { sx2 += bPosA[b*3]; sy2 += bPosA[b*3+1]; sz2 += bPosA[b*3+2]; nx += bN[b*3]; ny += bN[b*3+1]; nz += bN[b*3+2]; }
        const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
        const d = (P[i*3] - sx2 / near.length) * nx + (P[i*3+1] - sy2 / near.length) * ny + (P[i*3+2] - sz2 / near.length) * nz;
        let move = 0; if (d < 0.004) move = 0.004 - d; else if (d > 0.022) move = -(d - 0.022) * 0.5;
        D[i*3] = nx * move; D[i*3+1] = ny * move; D[i*3+2] = nz * move;
      }
      for (let it = 0; it < 4; it++) { const S = new Float32Array(D); for (let i = 0; i < count; i++) { if (!nb[i].size) continue; let a0 = 0, a1 = 0, a2 = 0; for (const j of nb[i]) { a0 += D[j*3]; a1 += D[j*3+1]; a2 += D[j*3+2]; } const k = nb[i].size; S[i*3] = D[i*3]*.5 + a0/k*.5; S[i*3+1] = D[i*3+1]*.5 + a1/k*.5; S[i*3+2] = D[i*3+2]*.5 + a2/k*.5; } D.set(S); }
      for (let i = 0; i < count * 3; i++) P[i] += D[i];
    }
    for (let i = 0; i < count; i++) { const near = nearestK(P[i*3], P[i*3+1], P[i*3+2], 3); if (!near.length) continue; const b = near[0][1];
      const d = (P[i*3]-bPosA[b*3])*bN[b*3] + (P[i*3+1]-bPosA[b*3+1])*bN[b*3+1] + (P[i*3+2]-bPosA[b*3+2])*bN[b*3+2];
      if (d < 0.003) for (let c = 0; c < 3; c++) P[i*3+c] += bN[b*3+c] * (0.003 - d); }
    const Jt = new Uint16Array(count * 4), Wt = new Float32Array(count * 4), deltas = morphs.map(() => new Float32Array(count * 3));
    for (let vv = 0; vv < count; vv++) {
      const near = nearestK(P[vv*3], P[vv*3+1], P[vv*3+2], 6), acc4 = new Map(); let tot = 0;
      for (const [d, b] of near) { const w = 1 / (d + 1e-6); tot += w; for (let c = 0; c < 4; c++) if (newW[b*4+c]) acc4.set(newJ[b*4+c], (acc4.get(newJ[b*4+c]) ?? 0) + newW[b*4+c] * w);
        morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][vv*3+c] += m[b*3+c] * w; }); }
      if (tot) morphs.forEach((m, k) => { for (let c = 0; c < 3; c++) deltas[k][vv*3+c] /= tot; });
      const top = [...acc4].sort((a, b) => b[1] - a[1]).slice(0, 4), sw = top.reduce((a, q) => a + q[1], 0) || 1;
      top.forEach(([jn, w], c) => { Jt[vv*4+c] = jn; Wt[vv*4+c] = w / sw; });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const jpg = async img => await sharp(Buffer.from(img)).resize(1024, 1024).jpeg({quality: 86}).toBuffer();
    const base = A.createTexture('Curly top').setImage(await jpg(baseImg)).setMimeType('image/jpeg').setURI('curly.jpg');
    const mat = A.createMaterial('Curly top').setBaseColorTexture(base).setRoughnessFactor(0.8).setMetallicFactor(0).setDoubleSided(true);
    if (normImg) mat.setNormalTexture(A.createTexture('Curly top normal').setImage(await jpg(normImg)).setMimeType('image/jpeg').setURI('curly-n.jpg'));
    const prim = A.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(geo.getAttribute('normal').array)))
      .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
      .setAttribute('JOINTS_0', acc('VEC4', Jt)).setAttribute('WEIGHTS_0', acc('VEC4', Wt))
      .setIndices(acc('SCALAR', new Uint32Array(I)));
    deltas.forEach((d, k) => prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', d))));
    const mesh = A.createMesh('option742_hair_coils').addPrimitive(prim).setWeights(new Array(morphs.length).fill(0)).setExtras({targetNames: morphNames});
    const node = A.createNode('option742_hair_coils').setMesh(mesh).setSkin(shortsNode0.getSkin());
    (shortsNode0.getParentNode() ?? A.getRoot().listScenes()[0]).addChild(node);
  }
}

// --- eyebrows (Mindfront "Eyebrows 01", CC0): geometry brows fitted by MPFB to
// the neutral body (build_male.py), welded, rigged and morphed from the face.
{
  const browPath = process.argv[10], headNode0 = A.getRoot().listNodes().find(nd => nd.getName() === 'option742_top_tee');
  if (browPath && fs.existsSync(browPath) && headNode0) {
    const Bd = await io.read(browPath);
    const bc = 0.01, grid = new Map();
    const PFX = process.env.ZPREFIX || 'zm', FULL = PFX !== 'zm';
    for (let i = 0; i < n; i++) { const y = bPosA[i*3+1]; if (y < 1.55 && !FULL) continue; const k = key(Math.floor(bPosA[i*3]/bc), Math.floor(y/bc), Math.floor(bPosA[i*3+2]/bc)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
    const jn = headNode0.getSkin().listJoints().map(j => j.getName());
    const jHead = jn.findIndex(x => /Head$/.test(x)), jNeck = jn.findIndex(x => /Neck$/.test(x)), jChest = jn.findIndex(x => /Spine2$|spine_03$/.test(x));
    const neckY0 = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_Neck')).y;
    const mhmatTex = (dir) => { const mf = fs.readdirSync(dir).find(f => f.endsWith('.mhmat')); if (!mf) return null; const line = fs.readFileSync(dir + '/' + mf, 'utf8').split('\n').find(l => /^diffuseTexture\s/.test(l)); if (!line) return null; const f = line.trim().split(/\s+/)[1]; return fs.existsSync(dir + '/' + f) ? dir + '/' + f : fs.existsSync(dir + '/' + f.split('/').pop()) ? dir + '/' + f.split('/').pop() : null; };
    const assetDirs = new Map(); for (const d0 of (process.env.ASSET_DIRS || '').split(',').filter(Boolean)) for (const sub of fs.readdirSync(d0)) assetDirs.set(sub, d0 + '/' + sub);
    const nearestK = (x, y, z, k) => { const cx = Math.floor(x/bc), cy = Math.floor(y/bc), cz = Math.floor(z/bc), found = [];
      for (let r = 1; r <= 4 && found.length < k; r++) { found.length = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) for (const b of grid.get(key(cx+i, cy+j, cz+l)) ?? []) { const dx = bPosA[b*3]-x, dy = bPosA[b*3+1]-y, dz = bPosA[b*3+2]-z; found.push([dx*dx+dy*dy+dz*dz, b]); } }
      return found.sort((a, b) => a[0] - b[0]).slice(0, k); };
    const mat = A.createMaterial('Brow hair').setBaseColorFactor([0.09, 0.07, 0.06, 1]).setRoughnessFactor(0.75).setMetallicFactor(0).setDoubleSided(true);
    for (const nd of Bd.getRoot().listNodes()) {
      const m = nd.getMesh(); if (!m) continue;
      const hairName = nd.getName().startsWith(PFX + '_hair_') ? nd.getName().slice(PFX.length + 6) : null;
      const clothName = nd.getName().startsWith(PFX + '_cloth_') ? nd.getName().slice(PFX.length + 7) : null;
      if (!hairName && !clothName && !(FULL ? nd.getName().startsWith(PFX + '_brows_') : ['zm_brows_05', 'zm_brows_07', 'zm_brows_08', 'zm_brows_14'].includes(nd.getName()))) continue;
      const texName = hairName || clothName;
      const p = m.listPrimitives()[0], pos = p.getAttribute('POSITION'), idx = p.getIndices().getArray();
      // weld split vertices (positions only)
      const slot = new Map(), P = [], UVh = [], remap = new Int32Array(pos.getCount()), e = [], uvA = p.getAttribute('TEXCOORD_0');
      for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, e); const uvi = texName && uvA ? uvA.getElement(i, []) : null; const k2 = e.map(v => Math.round(v * 2e5)).join(',') + (uvi ? '|' + uvi.map(v => Math.round(v * 1e4)).join(',') : ''); let s2 = slot.get(k2); if (s2 === undefined) { s2 = P.length / 3; slot.set(k2, s2); P.push(...e); if (uvi) UVh.push(...uvi); } remap[i] = s2; }
      const I = []; for (let t = 0; t < idx.length; t += 3) { const a = remap[idx[t]], b = remap[idx[t+1]], c = remap[idx[t+2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
      const count = P.length / 3;
      if (clothName && /skirt/.test(clothName)) {
        // tuck the waistband in so a tee hem always sits over it
        const pelvisY = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_L_Thigh')).y + 0.07;
        let tucked = 0;
        const lo = pelvisY - 0.1; for (let v = 0; v < count; v++) { const y = P[v*3+1]; if (y < lo) continue; const t = Math.min(1, (y - lo) / 0.1); const near = nearestK(P[v*3], P[v*3+1], P[v*3+2], 1); if (!near.length) continue; const b = near[0][1], d = Math.sqrt(near[0][0]); if (d < .003) continue; const f = 1 + (.003 / d - 1) * t; for (let c = 0; c < 3; c++) P[v*3+c] = bPosA[b*3+c] + (P[v*3+c] - bPosA[b*3+c]) * f; tucked++; }
        console.log('skirt waist tucked', clothName, tucked);
      }
      const Jt = new Uint16Array(count * 4), Wt = new Float32Array(count * 4), deltas = morphs.map(() => new Float32Array(count * 3));
      for (let v = 0; v < count; v++) {
        const near = nearestK(P[v*3], P[v*3+1], P[v*3+2], 4), acc4 = new Map(); let tot = 0;
        for (const [d, b] of near) { const w = 1 / (d + 1e-8); tot += w; for (let c = 0; c < 4; c++) if (newW[b*4+c]) acc4.set(newJ[b*4+c], (acc4.get(newJ[b*4+c]) ?? 0) + newW[b*4+c] * w);
          morphs.forEach((mm, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] += mm[b*3+c] * w; }); }
        if (tot) morphs.forEach((mm, k) => { for (let c = 0; c < 3; c++) deltas[k][v*3+c] /= tot; });
        const top = [...acc4].sort((a, b) => b[1] - a[1]).slice(0, 4), sw = top.reduce((a, q) => a + q[1], 0) || 1;
        top.forEach(([jn2, w], c) => { Jt[v*4+c] = jn2; Wt[v*4+c] = w / sw; });
        if (hairName && FULL) {
          // hair hangs from the head: head above the neck, then neck and upper back
          const y = P[v*3+1], sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
          const h = sm(neckY0 - 0.04, neckY0 + 0.06, y), nk = (1 - h) * sm(neckY0 - 0.22, neckY0 - 0.06, y), ch = 1 - h - nk;
          Jt.fill(0, v*4, v*4+4); Wt.fill(0, v*4, v*4+4);
          Jt[v*4] = jHead; Wt[v*4] = h; Jt[v*4+1] = jNeck; Wt[v*4+1] = nk; Jt[v*4+2] = jChest; Wt[v*4+2] = ch;
        }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
      // Fade versions: the cut keeps its top and front; the back and sides below
      // the fade line are left to the painted skin fade.
      const fadeCopies = !FULL && (hairName === 'short01' || hairName === 'afro01') ? [true, false] : [false];
      for (const fadeCut of fadeCopies) {
      let If = I;
      if (fadeCut) {
        const bp = Bd.getRoot().listNodes().find(q => q.getName() === 'zm_brows_08').getMesh().listPrimitives()[0].getAttribute('POSITION');
        const browY = (bp.getMin([])[1] + bp.getMax([])[1]) / 2;
        let cx = 0, cz = 0, cnt = 0; for (let v = 0; v < count; v++) if (P[v*3+1] > browY + 0.06) { cx += P[v*3]; cz += P[v*3+2]; cnt++; } cx /= cnt; cz /= cnt;
        If = [];
        for (let t = 0; t < I.length; t += 3) {
          let y = 0, x = 0, z = 0; for (let c = 0; c < 3; c++) { y += P[I[t+c]*3+1] / 3; x += P[I[t+c]*3] / 3; z += P[I[t+c]*3+2] / 3; }
          const ang = Math.abs(Math.atan2(x - cx, z - cz)) * 180 / Math.PI;      // 0 = front
          const line = browY + (ang < 40 ? -1 : ang < 70 ? 0.03 + (ang - 40) / 30 * 0.02 : 0.05);
          if (y > line) If.push(I[t], I[t+1], I[t+2]);
        }
      }
      let useMat = mat;
      if (clothName) {
        const dir = assetDirs.get(clothName), png = dir && mhmatTex(dir);
        const sharpMod = (await import('sharp')).default;
        let cm = A.createMaterial('MH cloth ' + clothName).setRoughnessFactor(0.85).setMetallicFactor(0).setDoubleSided(true);
        if (png) { const img = await sharpMod(fs.readFileSync(png)).resize(1024, 1024, {fit: 'inside'}).jpeg({quality: 86}).toBuffer(); cm.setBaseColorTexture(A.createTexture(clothName).setImage(img).setMimeType('image/jpeg').setURI(clothName + '.jpg')); }
        useMat = cm;
      } else if (hairName) {
        // MakeHuman hair cards: their own diffuse+alpha texture, alpha-tested
        const hdir = FULL ? assetDirs.get(hairName) : `${process.argv[11]}/${hairName}`;
        const png = FULL ? mhmatTex(hdir) : `${process.argv[11]}/${hairName}/` + (fs.readdirSync(`${process.argv[11]}/${hairName}`).find(f => /diffuse\.png$/.test(f)));
        // Grey the hair texture around 0.5 (alpha kept) so the game's hair-colour tint
        // (colour x 2) gives the chosen colour with the strand detail intact.
        const sharpMod = (await import('sharp')).default;
        const {data: hd, info: hi} = await sharpMod(fs.readFileSync(png)).resize(1024, 1024, {fit: 'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject: true});
        let sum = 0, cnt = 0; for (let o = 0; o < hd.length; o += 4) if (hd[o+3] > 128) { sum += (hd[o] + hd[o+1] + hd[o+2]) / 3; cnt++; }
        const mean = sum / Math.max(1, cnt);
        for (let o = 0; o < hd.length; o += 4) { const L = (hd[o] + hd[o+1] + hd[o+2]) / 3; const g = Math.max(0, Math.min(255, Math.round(128 * Math.pow(L / mean, 0.8)))); hd[o] = hd[o+1] = hd[o+2] = g; }
        const small = await sharpMod(hd, {raw: {width: hi.width, height: hi.height, channels: 4}}).png({compressionLevel: 9, palette: true, quality: 90}).toBuffer();
        const tex = A.createTexture(hairName).setImage(small).setMimeType('image/png').setURI(hairName + '.png');
        useMat = A.createMaterial('MH hair ' + hairName).setBaseColorTexture(tex).setAlphaMode('MASK').setAlphaCutoff(0.4).setRoughnessFactor(0.7).setMetallicFactor(0).setDoubleSided(true);
      }
      const prim = A.createPrimitive().setMaterial(useMat)
        .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
        .setAttribute('NORMAL', acc('VEC3', new Float32Array(geo.getAttribute('normal').array)))
        .setAttribute('JOINTS_0', acc('VEC4', Jt)).setAttribute('WEIGHTS_0', acc('VEC4', Wt))
        .setIndices(acc('SCALAR', new Uint32Array(If)));
      if (texName && UVh.length) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UVh)));
      // only the face morphs move the brows; skip the rest to keep the file small
      deltas.forEach((d, k) => { let any = false; for (let i = 0; i < d.length && !any; i++) if (Math.abs(d[i]) > 1e-5) any = true; prim.addTarget(A.createPrimitiveTarget(morphNames[k]).setAttribute('POSITION', acc('VEC3', any ? d : new Float32Array(count * 3)))); });
      const outName = clothName ? PFX + '_cloth_' + clothName : hairName ? (FULL ? PFX + '_hair_' + hairName : 'option742_hair_mh_' + hairName + (fadeCut ? '_fade' : '')) : nd.getName();
      const mesh = A.createMesh(outName).addPrimitive(prim).setWeights(new Array(morphs.length).fill(0)).setExtras({targetNames: morphNames});
      const node = A.createNode(outName).setMesh(mesh).setSkin(headNode0.getSkin());
      (headNode0.getParentNode() ?? A.getRoot().listScenes()[0]).addChild(node);
      console.log('brows', outName, count, 'verts', If.length / 3, 'tris');
      }
    }
  }
}

// --- strand facial hair (MPFB hair-editor grooms, CC0) ---
// Ribbons follow the body through a per-strand root vertex; the game moves
// them with the body's morphs on the CPU instead of storing 58 morph targets.
const strandsPath = process.argv[5];
if (strandsPath && fs.existsSync(strandsPath)) {
  const grooms = JSON.parse(fs.readFileSync(strandsPath, 'utf8'));
  const head = new THREE.Vector3().setFromMatrixPosition(worldB.get('Bip01_Head'));
  const bodyNode = A.getRoot().listNodes().find(nd => nd.getName() === 'Body' && nd.getMesh());
  const parent = bodyNode.getParentNode();
  const material = A.createMaterial('Strand facial hair').setBaseColorFactor([0.045, 0.03, 0.022, 1])
    .setRoughnessFactor(0.62).setMetallicFactor(0).setDoubleSided(true);
  // Body vertex lookup in the male (B) space, A vertex order.
  const bcell = 0.02, bgrid = new Map();
  for (let i = 0; i < n; i++) {
    const k = key(Math.floor(bPosA[i*3]/bcell), Math.floor(bPosA[i*3+1]/bcell), Math.floor(bPosA[i*3+2]/bcell));
    (bgrid.get(k) ?? bgrid.set(k, []).get(k)).push(i);
  }
  const nearestBody = (x, y, z) => {
    const cx = Math.floor(x/bcell), cy = Math.floor(y/bcell), cz = Math.floor(z/bcell);
    let best = -1, bd = Infinity;
    for (let r = 1; r <= 4 && best < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++)
      for (const v of bgrid.get(key(cx+i, cy+j, cz+l)) ?? []) { const dx = bPosA[v*3]-x, dy = bPosA[v*3+1]-y, dz = bPosA[v*3+2]-z, d = dx*dx+dy*dy+dz*dz; if (d < bd) { bd = d; best = v; } }
    return best;
  };
  // Vertex normals of the male body (A vertex order) for snapping roots.
  const bIdx = pa.getIndices().getArray(), bNorm = new Float32Array(n * 3);
  { const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3(), q = new THREE.Vector3();
    for (let f = 0; f < bIdx.length; f += 3) {
      const [a, b, c] = [bIdx[f], bIdx[f+1], bIdx[f+2]];
      q.fromArray(bPosA, a*3); e1.fromArray(bPosA, b*3).sub(q); e2.fromArray(bPosA, c*3).sub(q); fn.crossVectors(e1, e2);
      for (const v of [a, b, c]) for (let x = 0; x < 3; x++) bNorm[v*3+x] += fn.getComponent(x);
    }
    for (let v = 0; v < n; v++) { q.fromArray(bNorm, v*3).normalize().toArray(bNorm, v*3); } }
  // Signed distance of a point to the skin, measured along the normal of the nearest body vertex.
  const skinDistance = (x, y, z) => {
    const v = nearestBody(x, y, z); if (v < 0) return [Infinity, -1];
    return [(x - bPosA[v*3]) * bNorm[v*3] + (y - bPosA[v*3+1]) * bNorm[v*3+1] + (z - bPosA[v*3+2]) * bNorm[v*3+2], v];
  };
  // Plant every strand in the skin: move it along the skin normal so the root
  // sits just under the surface, then keep the rest of the strand outside.
  const plant = (strands, inset, lift) => {
    const before = [];
    const out = strands.map(st => {
      const [d, v] = skinDistance(...st[0]); if (v < 0) return null;
      before.push(d);
      const nx = bNorm[v*3], ny = bNorm[v*3+1], nz = bNorm[v*3+2], s = -(d + inset);
      const moved = st.map(([x, y, z]) => [x + nx * s, y + ny * s, z + nz * s]);
      for (let i = 1; i < moved.length; i++) {
        const [di, vi] = skinDistance(...moved[i]); const want = lift * Math.min(1, i / 2);
        if (vi >= 0 && di < want) for (let c = 0; c < 3; c++) moved[i][c] += bNorm[vi*3+c] * (want - di);
      }
      return moved;
    }).filter(Boolean);
    before.sort((a, b) => a - b);
    const q = f => before.length ? (before[Math.floor(f * (before.length - 1))] * 1000).toFixed(1) : '-';
    return [out, `root gap mm p10 ${q(.1)} p50 ${q(.5)} p90 ${q(.9)}`];
  };
  const sets = {};
  for (const [name, strands] of Object.entries(grooms)) {
    const brow = /eyebrow/.test(name), scalp = /^hair_/.test(name);
    // Brows: the groom sits low on this face; raise it onto the brow ridge.
    const source = brow ? strands.map(st => st.map(([x, y, z]) => [x, y + 0.0045, z + 0.0008])) : strands;
    let [planted, info] = plant(source, brow ? 0.0003 : 0.0006, brow ? 0.0008 : scalp ? 0.0022 : 0.0015);
    if (brow) {
      // lay the hairs along the skin instead of standing off it
      planted = planted.map(st => { const [, v] = skinDistance(...st[0]); if (v < 0) return st;
        const nx = bNorm[v*3], ny = bNorm[v*3+1], nz = bNorm[v*3+2], r = st[0];
        return st.map((p, i) => { if (!i) return p; const dx = p[0]-r[0], dy = p[1]-r[1], dz = p[2]-r[2], dn = (dx*nx + dy*ny + dz*nz) * 0.7; return [p[0]-nx*dn, p[1]-ny*dn, p[2]-nz*dn]; }); });
      // no hair hangs below its root toward the eye
      planted = planted.map(st => st.map((p, i) => i ? [p[0], Math.max(p[1], st[0][1] - 0.0006), p[2]] : p));
      // shorter hairs: the brow reads as a soft shape (painted under it), not spikes
      planted = planted.map(st => st.map(p => p.map((v, c) => st[0][c] + (v - st[0][c]) * 0.65)));
      [planted] = plant(planted, 0.0002, 0.0006);
    }
    sets[name] = planted; console.log('planted', name, info);
  }
  // A goatee: the chin patch and the strip under the lower lip, kept short so
  // it stays on the chin instead of trailing onto the neck.
  sets.goatee = sets.wild_beard.filter(st => {
    const [x, y, z] = st[0];
    const half = 0.017 + Math.max(0, y - 1.505) * 0.25;  // narrow at the chin tip, wider toward the lip corners
    return (y > 1.503 && y < 1.536 && z > 0.135 && Math.abs(x) < half) || (y >= 1.525 && y < 1.545 && z > 0.142 && Math.abs(x) < 0.01);
  }).map((st, i) => st.slice(0, 3 + ((i * 2654435761) >>> 0) % 3));  // ragged, natural lower edge
  console.log('goatee strands', sets.goatee.length);
  // The hedgehog groom is long and wild; keep it as a short spiky cut.
  // a short, neatly trimmed full beard: the thick groom cut down close to the skin
  const trim = (st, f) => st.map(p => p.map((v, c) => st[0][c] + (v - st[0][c]) * f));
  sets.short_beard = sets.wild_thick_beard.map(st => trim(st, 0.32));
  sets.short_moustache = sets.wild_thick_moustache.map(st => trim(st, 0.4));
  if (sets.hair_spiky) sets.hair_spiky = sets.hair_spiky.map(st => st.map(p => p.map((v, c) => st[0][c] + (v - st[0][c]) * 0.5)));
  const widths = {short_beard: .0008, short_moustache: .0006, hair_buzz: .0006, hair_short: .00075, hair_spiky: .0008, wild_beard: .00042, wild_thick_beard: .00045, wild_moustache: .00036, wild_thick_moustache: .0004, goatee: .00042, wild_eyebrow: .00022, wild_thick_eyebrow: .00026};
  for (const [name, strands] of Object.entries(sets)) {
    const P = [], UV = [], J = [], W = [], R = [], I = [];
    const t = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
    for (const st of strands) {
      const root = nearestBody(...st[0]);
      if (root < 0) continue;
      const base = P.length / 3, k = st.length;
      for (let i = 0; i < k; i++) {
        p.fromArray(st[i]);
        t.fromArray(st[Math.min(k - 1, i + 1)]).sub(new THREE.Vector3().fromArray(st[Math.max(0, i - 1)])).normalize();
        out.copy(p).sub(head).normalize();
        side.crossVectors(t, out); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize();
        const half = (widths[name] ?? .0004) * (1 - 0.8 * i / (k - 1));
        for (const sgn of [-1, 1]) {
          P.push(p.x + side.x * half * sgn, p.y + side.y * half * sgn, p.z + side.z * half * sgn);
          UV.push(sgn < 0 ? 0 : 1, i / (k - 1));
          for (let c = 0; c < 4; c++) { J.push(newJ[root*4+c]); W.push(newW[root*4+c]); }
          R.push(root);
        }
        if (i < k - 1) { const a = base + i*2; I.push(a, a+1, a+2, a+1, a+3, a+2); }
      }
    }
    const prim = A.createPrimitive().setMaterial(material)
      .setAttribute('POSITION', acc('VEC3', new Float32Array(P)))
      .setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV)))
      .setAttribute('JOINTS_0', acc('VEC4', new Uint16Array(J)))
      .setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(W)))
      .setAttribute('_ROOT', acc('SCALAR', new Float32Array(R)))
      .setIndices(acc('SCALAR', new Uint32Array(I)));
    const mesh = A.createMesh('zm_strands_' + name).addPrimitive(prim);
    const node = A.createNode('zm_strands_' + name).setMesh(mesh).setSkin(bodyNode.getSkin());
    (parent ?? A.getRoot().listScenes()[0]).addChild(node);
    console.log('strands', name, strands.length, 'verts', P.length / 3);
  }
}

// The shirt's torso hangs from the spine: below the armpit and inside the
// shoulder line no tee vertex follows the arm bones, so the sides stay straight
// (instead of pinching in) when the arms hang down or swing.
for (const teeName of ['option742_top_tee', 'option742_top_crew']) {
  const nd = A.getRoot().listNodes().find(x => x.getName() === teeName); if (!nd?.getSkin()) continue;
  // men: the tee keeps the body's own weights so the back and armpits move like the skin under it
  if (!process.env.ZPREFIX || process.env.ZPREFIX === 'zm') continue;
  const joints = nd.getSkin().listJoints(), jn = joints.map(j => j.getName());
  const armSet = new Set(jn.map((n2, i) => /upperarm|forearm|clavicle/i.test(n2.replace(/[ _]/g, '')) ? i : -1).filter(i => i >= 0));
  let chest = jn.findIndex(n2 => /spine_03|spine2$/i.test(n2)); if (chest < 0) chest = jn.findIndex(n2 => /spine/i.test(n2));
  const sh = {}; jn.forEach((n2, i) => { if (/upperarm/i.test(n2.replace(/[ _]/g, ''))) { const t = joints[i].getWorldTranslation(); sh[t[0] > 0 ? 1 : -1] = t; } });
  if (!sh[1] || !sh[-1] || chest < 0) { console.log('tee torso weights: skipped', teeName); continue; }
  const sm3 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const prim of nd.getMesh().listPrimitives()) {
    const P2 = prim.getAttribute('POSITION'), JA2 = prim.getAttribute('JOINTS_0'), WA2 = prim.getAttribute('WEIGHTS_0');
    const Jn = Array.from(JA2.getArray()), Wn = Array.from(WA2.getArray()), pe = []; let changed = 0;
    for (let v = 0; v < P2.getCount(); v++) {
      P2.getElement(v, pe); const s0 = sh[pe[0] >= 0 ? 1 : -1], xs = Math.abs(s0[0]), ys = s0[1];
      const keep = Math.max(sm3(xs - .04, xs + .005, Math.abs(pe[0])), sm3(ys - .07, ys + .01, pe[1]));
      if (keep > .999) continue;
      let moved = 0, chestSlot = -1;
      for (let c = 0; c < 4; c++) { const j = Jn[v*4+c]; if (j === chest) chestSlot = c; if (armSet.has(j) && Wn[v*4+c] > 0) { const m = Wn[v*4+c] * (1 - keep); Wn[v*4+c] -= m; moved += m; } }
      if (moved < 1e-4) continue;
      if (chestSlot < 0) { let lo = 0; for (let c = 1; c < 4; c++) if (Wn[v*4+c] < Wn[v*4+lo]) lo = c; chestSlot = lo; if (Jn[v*4+lo] !== chest) { moved += Wn[v*4+lo]; Wn[v*4+lo] = 0; Jn[v*4+lo] = chest; } }
      Wn[v*4+chestSlot] += moved; changed++;
    }
    JA2.setArray(new (JA2.getArray().constructor)(Jn)); WA2.setArray(new (WA2.getArray().constructor)(Wn));
    console.log('tee torso weights', teeName, 'verts freed from the arms', changed);
  }
}
// Smooth the shirts' skin weights over the cloth (positions welded across UV
// seams) so the sleeve and the side of the body bend together under the arm
// instead of folding into a notch at the armpit.
for (const teeName of ['option742_top_tee', 'option742_top_crew']) {
  if (process.env.ZPREFIX && process.env.ZPREFIX !== 'zm') break;
  const nd = A.getRoot().listNodes().find(x => x.getName() === teeName); if (!nd?.getSkin()) continue;
  for (const prim of nd.getMesh().listPrimitives()) {
    const P2 = prim.getAttribute('POSITION'), JA2 = prim.getAttribute('JOINTS_0'), WA2 = prim.getAttribute('WEIGHTS_0');
    const nV = P2.getCount(), pe = [], weld = new Int32Array(nV), keyMap = new Map();
    for (let v = 0; v < nV; v++) { P2.getElement(v, pe); const k = pe.map(x => Math.round(x * 2000)).join(','); if (!keyMap.has(k)) keyMap.set(k, v); weld[v] = keyMap.get(k); }
    const adj = Array.from({length: nV}, () => new Set()); const idx = prim.getIndices().getArray();
    for (let t = 0; t < idx.length; t += 3) for (let a2 = 0; a2 < 3; a2++) for (let b2 = 0; b2 < 3; b2++) if (a2 !== b2) adj[weld[idx[t+a2]]].add(weld[idx[t+b2]]);
    const Jn = JA2.getArray(), Wn = WA2.getArray();
    let w = Array.from({length: nV}, (_, v) => { const m = new Map(); for (let c = 0; c < 4; c++) if (Wn[v*4+c] > 0) m.set(Jn[v*4+c], (m.get(Jn[v*4+c]) ?? 0) + Wn[v*4+c]); return m; });
    const iters = +(process.env.TEE_SMOOTH ?? 6);
    for (let it = 0; it < iters; it++) {
      const nw = w.map((m, v) => { if (weld[v] !== v) return m; const s2 = new Map(); for (const [j, x] of m) s2.set(j, x * .5); const nb = adj[v]; if (!nb.size) return m; for (const u of nb) for (const [j, x] of w[u]) s2.set(j, (s2.get(j) ?? 0) + x * .5 / nb.size); return s2; });
      w = nw.map((m, v) => nw[weld[v]]);
    }
    const J2 = new (Jn.constructor)(Jn.length), W2 = new (Wn.constructor)(Wn.length);
    for (let v = 0; v < nV; v++) { const top = [...w[v]].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((a3, x) => a3 + x[1], 0) || 1; top.forEach(([j, x], c) => { J2[v*4+c] = j; W2[v*4+c] = x / tot; }); }
    JA2.setArray(J2); WA2.setArray(W2);
    console.log('shirt weights smoothed', teeName, nV, 'verts', iters, 'passes');
  }
}
// --- inverse bind matrices from the moved joints ---
for (const skin of A.getRoot().listSkins()) {
  const ibm = new Float32Array(skin.listJoints().length * 16);
  skin.listJoints().forEach((j, i) => new THREE.Matrix4().fromArray(j.getWorldMatrix()).invert().toArray(ibm, i * 16));
  skin.setInverseBindMatrices(acc('MAT4', ibm));
}
A.getRoot().getAsset().generator = 'Zerconda avatar builder (MPFB base + MakeHuman proxies)';
A.getRoot().getAsset().copyright = 'MakeHuman community, CC0 1.0';
// meshopt reorders every mesh's vertices. Tag the body's vertices with their
// original index so the strand root indices can be remapped afterwards, and
// quantize every mesh in one shared volume so body and strands share a space.
const bodyPrimA = bodyMeshA.listPrimitives()[0];
bodyPrimA.setAttribute('_VID', acc('SCALAR', Float32Array.from({length: n}, (_, i) => i + 2)));
// Women's file: drop the template's card beards and head-hair cuts (never shown there).
if (process.env.ZPREFIX && process.env.ZPREFIX !== 'zm') {
  const drop = nd => { for (const c of nd.listChildren()) drop(c); nd.dispose(); };
  for (const nd of A.getRoot().listNodes()) if (!nd.isDisposed() && /^option742_(beard_|hair_)/.test(nd.getName())) drop(nd);
}
await A.transform(prune(), dedup(), sparse({ratio: 1 / 3}), meshopt({encoder: MeshoptEncoder, level: 'medium', quantizationVolume: 'scene', quantizeNormal: 10, quantizeTexcoord: 12}));
{
  const vid = bodyPrimA.getAttribute('_VID'), remap = new Map();
  for (let i = 0; i < vid.getCount(); i++) remap.set(Math.round(vid.getScalar(i)) - 2, i);
  for (const node of A.getRoot().listNodes()) {
    if (!node.getName().startsWith('zm_strands_') || !node.getMesh()) continue;
    const prim = node.getMesh().listPrimitives()[0], r = prim.getAttribute('_ROOT');
    const roots = new Float32Array(r.getCount()); let missing = 0;
    for (let i = 0; i < r.getCount(); i++) { const v = remap.get(Math.round(r.getScalar(i))); if (v === undefined) missing++; roots[i] = v ?? 0; }
    r.setArray(roots); console.log('roots', node.getName(), 'unresolved', missing);
  }
  bodyPrimA.setAttribute('_VID', null); vid.dispose();
  console.log('body vertices', vid.getCount ? n : n, '->', bodyPrimA.getAttribute('POSITION').getCount());
}
// Normals of non-body meshes are fine as authored (proxies follow the body).
await io.write(outPath, A);
console.log('wrote', outPath, fs.statSync(outPath).size);
