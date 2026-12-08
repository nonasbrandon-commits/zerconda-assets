// Anti-glare: under bright sun with ACES tone-mapping, plain white lit surfaces
// (building walls, trim, signs) clip to glowing white. Bring near-white,
// untextured lit materials down to a soft off-white once, as they appear.
const seen = new WeakSet();
const SKIP = /sky|cloud|dome|sun|light|lamp|glow|neon|screen|window|glass|water|snow/i;
function soften(material, name) {
  if (!material || seen.has(material)) return;
  seen.add(material);
  if (!material.isMeshStandardMaterial || material.map || material.transparent || !material.color) return;
  if (material.emissive && material.emissive.getHex() !== 0 && material.emissiveIntensity > 0) return;
  if (SKIP.test(name) || SKIP.test(material.name || "")) return;
  const c = material.color, lum = .2126 * c.r + .7152 * c.g + .0722 * c.b;
  if (lum <= .62) return;
  c.multiplyScalar(.62 / lum);   // linear .62 ≈ sRGB #cfcfcf: still reads as white, no longer blinding
  if (material.roughness < .85) material.roughness = Math.min(.92, material.roughness + .15);
}
function sweep() {
  const scene = globalThis.zercondaViewerScene;
  if (!scene) return;
  scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) for (const m of [o.material].flat()) soften(m, o.name || ""); });
}
setInterval(sweep, 2500);
setTimeout(sweep, 800);
