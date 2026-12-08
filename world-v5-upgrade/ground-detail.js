// Ground detail: large flat lawns, sand and asphalt are plain colours, which look
// like flat paint from above (the Z-View deck especially). Give them a fine,
// world-scaled grain (grass blades, sand grain, asphalt aggregate) plus soft
// large-scale patches so big areas never look like one flat colour. The texture
// is sampled in world space, so it has the same scale on every lawn and road.
const seen = new WeakSet();
const textures = {};
function noiseCanvas(kind) {
  const n = 512, c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d"), img = g.createImageData(n, n), d = img.data;
  // tileable value noise, several octaves
  const rnd = (x, y, s) => { const h = Math.sin((x * 127.1 + y * 311.7 + s * 74.7)) * 43758.5453; return h - Math.floor(h); };
  const vnoise = (x, y, cells, s) => {
    const fx = x / n * cells, fy = y / n * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const w = (a, b) => rnd(((a % cells) + cells) % cells, ((b % cells) + cells) % cells, s);
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (w(x0, y0) * (1 - sx) + w(x0 + 1, y0) * sx) * (1 - sy) + (w(x0, y0 + 1) * (1 - sx) + w(x0 + 1, y0 + 1) * sx) * sy;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v;
    if (kind === "grass") {
      const blades = rnd(x, y >> 1, 3);                     // short streaks like blades seen from above
      v = .55 * vnoise(x, y, 8, 1) + .25 * vnoise(x, y, 32, 2) + .2 * blades;
      v = .72 + .5 * (v - .5) * 1.4;
    } else if (kind === "sand") {
      v = .4 * vnoise(x, y, 6, 4) + .25 * vnoise(x, y, 48, 5) + .35 * rnd(x, y, 6);
      v = .86 + .26 * (v - .5);
    } else {                                                // asphalt
      v = .5 * vnoise(x, y, 10, 7) + .5 * rnd(x, y, 8);
      v = .84 + .34 * (v - .5) + (rnd(x, y, 9) > .985 ? .22 : 0);
    }
    const i = (y * n + x) * 4, b = Math.max(0, Math.min(255, v * 200));
    if (kind === "grass") { d[i] = b * .97; d[i + 1] = b; d[i + 2] = b * .9; } else { d[i] = d[i + 1] = d[i + 2] = b; }
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function texture(kind, Texture) {
  if (textures[kind]) return textures[kind];
  const t = new Texture(noiseCanvas(kind));
  t.wrapS = t.wrapT = 1000;            // RepeatWrapping
  t.anisotropy = 8;
  t.needsUpdate = true;
  return (textures[kind] = t);
}
function kindOf(material, name) {
  if (/water|sky|cloud|glass|window|line|stripe|marking|crosswalk|paint/i.test(name + " " + (material.name || ""))) return null;
  const c = material.color, max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b), lum = .2126 * c.r + .7152 * c.g + .0722 * c.b;
  if (c.g > c.r * 1.15 && c.g > c.b * 1.2 && max - min > .04) return "grass";
  if (c.r > c.b * 1.12 && c.g > c.b * 1.05 && lum > .35 && max - min < .45) return "sand";
  if (max - min < .03 && lum < .08) return "asphalt";
  return null;
}
function flatAndLarge(mesh) {
  const g = mesh.geometry; if (!g) return false;
  if (!g.boundingBox) g.computeBoundingBox();
  const s = g.boundingBox.getSize(new (g.boundingBox.min.constructor)()).multiply(mesh.getWorldScale(new (g.boundingBox.min.constructor)()));
  const horiz = Math.max(s.x, s.z);
  return horiz > 6 && s.y < horiz * .25;
}
function patch(material, kind, Texture) {
  const tex = texture(kind, Texture);
  const scale = kind === "grass" ? .18 : kind === "sand" ? .25 : .3;   // texture repeats every few metres
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.zgDetail = {value: tex};
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 zgWorld;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nzgWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 zgWorld; uniform sampler2D zgDetail;")
      .replace("#include <map_fragment>", `#include <map_fragment>
  {
    vec3 fine = texture2D(zgDetail, zgWorld.xz * ${scale.toFixed(3)}).rgb;
    float macro = texture2D(zgDetail, zgWorld.xz * ${(scale / 9).toFixed(4)} + .37).g;
    diffuseColor.rgb *= fine * (0.86 + 0.3 * macro);
  }`);
  };
  material.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "|zg-" + kind;
  material.needsUpdate = true;
}
function sweep() {
  const scene = globalThis.zercondaViewerScene;
  if (!scene) return;
  let Texture = null;
  scene.traverse(o => { if (!Texture && o.material && !Array.isArray(o.material) && o.material.map?.isTexture) Texture = o.material.map.constructor; });
  if (!Texture) return;
  scene.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;
    const m = o.material;
    if (!m || Array.isArray(m) || seen.has(m)) return;
    if (!m.isMeshStandardMaterial || m.map || m.transparent || !m.color) return;
    const kind = kindOf(m, o.name || "");
    if (!kind || !flatAndLarge(o)) return;
    seen.add(m);
    patch(m, kind, Texture);
  });
}
setInterval(sweep, 3000);
setTimeout(sweep, 1500);
