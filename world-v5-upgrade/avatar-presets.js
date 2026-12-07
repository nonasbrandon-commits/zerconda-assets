// Shared-body avatars. Every preset uses the same rigged body
// (assets/zerconda-male-v2.glb, MakeHuman/MPFB, CC0) and differs only in morph
// settings, skin texture, eyes, hair and facial hair, so every clothing item
// fits every preset.
import {Color, NoColorSpace, SRGBColorSpace, TextureLoader, Vector3} from "three";
import {buildSharedCurls, removeSharedCurls, CURLS_MESH} from "./avatar-curls.js?v=20261207-curls";

export const SHARED_MALE_ASSET = "./assets/zerconda-male-v2.glb?v=20261207-visitor2";
export const SHARED_TEMPLATE_MODEL = "resident-10";

// Test switch: ?avatars=shared (remembered) shows the presets in the profile.
export function sharedAvatarsEnabled() {
 try {
  const value = new URLSearchParams(location.search).get("avatars");
  if (value === "shared") localStorage.setItem("zerconda-shared-avatars", "1");
  if (value === "legacy") localStorage.removeItem("zerconda-shared-avatars");
  return localStorage.getItem("zerconda-shared-avatars") === "1";
 } catch { return false; }
}

// MakeHuman community skins (Skins 02 pack, all CC0).
const SKIN_DIR = "./assets/avatar-skins/";
export const SHARED_SKINS = {
 africanMiddleage: {map: "male-african-middleage.webp", normal: "male-african-middleage-normal.webp", tone: "#ffffff", credit: "Mindfront"},
 bronze: {map: "male-light-bronze.webp", tone: "#ffffff", credit: "MargaretToigo"},
 freckles: {map: "male-light-freckles.webp", tone: "#ffffff", credit: "MargaretToigo"},
 ginger: {map: "male-light-ginger.webp", tone: "#ffffff", credit: "MargaretToigo"},
 oldEurasian: {map: "male-old-eurasian.webp", tone: "#ffffff", credit: "OnlyTheGhosts"},
 slavicMiddleage: {map: "male-slavic-middleage.webp", tone: "#ffffff", credit: "jartur69"},
 slavicOld: {map: "male-slavic-old.webp", tone: "#ffffff", credit: "jartur69"},
};

// Face shapes: each preset gets its own combination of face sliders so the
// fifteen read as different people, not one face with different skins.
const FACES = {
 "zm-01": {cheekbones_high: .6, brow_ridge_low: .4, nose_width_high: .4, lips_high: .3, head_width_high: .3},
 "zm-02": {head_round_low: .5, nose_length_high: .4, nose_bridge_high: .3, eye_spacing_low: .3, mouth_width_low: .3, jaw_width_high: .2},
 "zm-03": {cheekbones_high: .5, nose_bridge_low: .5, eye_height_high: .3, jaw_width_low: .4, chin_height_low: .3, forehead_high: .3},
 "zm-04": {head_round_high: .5, nose_width_high: .3, nostrils_high: .4, chin_width_high: .5, cheek_volume_high: .5, eye_size_low: .3},
 "zm-05": {head_width_high: .4, chin_forward_low: .3, nose_width_high: .5, lips_high: .5, cheekbones_low: .3},
 "zm-06": {head_round_low: .6, chin_height_high: .4, nose_tip_high: .4, eye_size_high: .3, ears_high: .4, cheek_volume_low: .5},
 "zm-07": {jaw_width_high: .6, chin_forward_high: .4, nose_length_high: .3, eye_spacing_high: .3, brow_ridge_low: .5, forehead_low: .3},
 "zm-08": {nose_length_high: .5, nose_width_high: .3, chin_height_low: .4, ears_high: .5, eye_size_low: .4, mouth_width_high: .3},
 "zm-09": {nose_bridge_high: .6, nose_tip_low: .3, cheekbones_high: .4, eye_size_high: .3, jaw_width_low: .3, lips_high: .3},
 "zm-10": {head_round_low: .4, cheekbones_high: .7, chin_forward_high: .3, nose_width_high: .3, eye_spacing_high: .2, forehead_high: .4},
 "zm-11": {head_width_high: .3, nose_bridge_high: .4, mouth_width_high: .4, chin_width_high: .4, cheek_volume_high: .3, brow_ridge_low: .3},
 "zm-12": {jaw_width_high: .5, chin_height_high: .3, eye_height_low: .3, nose_bridge_low: .3, mouth_width_low: .3, head_round_high: .3},
 "zm-13": {nose_width_high: .4, nose_tip_low: .4, brow_ridge_low: .6, head_width_high: .4, eye_size_low: .3, chin_forward_low: .3},
 "zm-14": {jaw_width_high: .8, chin_width_high: .6, cheekbones_high: .5, brow_ridge_low: .4, nose_width_high: .3, neck_thickness_high: .5},
 "zm-15": {head_round_low: .3, eye_size_high: .4, nose_length_low: .4, lips_low: .3, chin_height_high: .3, ears_low: .3},
};

// Skin and eye values come from the profile's swatch palettes.
const preset = (id, label, morphs, look) => ({id, label, morphs, ...look});
// Hair colours are the profile's Hair Color swatches so the right one is ticked.
// Hair types: straight (Crew Cut / Textured Crop), wavy (Curls) and tightly
// curled (Curly Top with a skin fade) are spread across the presets.
export const MALE_PRESETS = [
 preset("zm-01", "Marcus", {heritage_african: 1, muscle_high: 1.25, muscle_bulk: .8, shoulders_high: .35, jaw_width_high: .7, arm_upper_shape: 1, arm_lower_shape: .9}, {skinMap: "africanMiddleage", tint: "#f2e6df", skin: "#784a32", eyes: "#58402e", hair: "afro", hairColor: "#211c1a", facialHair: "stubble"}),
 preset("zm-02", "Ethan", {heritage_european: 1, muscle_high: .5, muscle_bulk: .3, chin_forward_high: .3, arm_upper_shape: .6}, {skinMap: "freckles", skin: "#e0b89e", eyes: "#526f8b", hair: "short", hairColor: "#4a3224", facialHair: "none"}),
 preset("zm-03", "Kenji", {heritage_asian: 1, build_thin: .5, eye_size_low: .2}, {skinMap: "bronze", tint: "#f4e3cf", skin: "#cf9b7d", eyes: "#58402e", hair: "short", hairColor: "#211c1a", facialHair: "none"}),
 preset("zm-04", "Diego", {heritage_european: .5, heritage_african: .2, build_heavy: 1, body_fat: .45, nose_width_high: .3}, {skinMap: "bronze", tint: "#e2c1a6", skin: "#b98260", eyes: "#58402e", hair: "fade", hairColor: "#211c1a", facialHair: "full"}),
 preset("zm-05", "Andre", {heritage_african: 1, build_heavy: 1, body_fat: 1, belly_high: .25, neck_thickness_high: .4, cheek_volume_high: .6}, {skinMap: "africanMiddleage", tint: "#e0cfc4", skin: "#573724", eyes: "#58402e", hair: "afro", hairColor: "#211c1a", facialHair: "goatee"}),
 preset("zm-06", "Liam", {heritage_european: 1, muscle_high: 1.3, muscle_bulk: .9, shoulders_high: .4, arm_upper_shape: 1.05, arm_lower_shape: .9, neck_thickness_high: .25, nose_length_high: .3}, {skinMap: "ginger", skin: "#e0b89e", eyes: "#657348", hair: "textured", hairColor: "#8a4430", facialHair: "none"}),
 preset("zm-07", "Omar", {heritage_african: .3, heritage_european: .5, muscle_high: 1.15, muscle_bulk: .85, shoulders_high: .25, nose_bridge_high: .5, arm_upper_shape: .9}, {skinMap: "bronze", tint: "#d1a98c", skin: "#986647", eyes: "#58402e", hair: "fade", hairColor: "#211c1a", facialHair: "medium-beard"}),
 preset("zm-08", "Walter", {heritage_european: 1, build_heavy: 1, body_fat: 1.15, belly_high: .3, age_old: .9, neck_thickness_high: .4, cheek_volume_high: .7}, {skinMap: "slavicOld", skin: "#e0b89e", eyes: "#526f8b", hair: "slick", hairColor: "#bdc0b8", facialHair: "heavy-stubble"}),
 preset("zm-09", "Raj", {heritage_asian: .5, heritage_european: .3, muscle_high: .3, nose_tip_low: .3}, {skinMap: "bronze", tint: "#c99c7e", skin: "#986647", eyes: "#58402e", hair: "short", hairColor: "#211c1a", facialHair: "heavy-stubble"}),
 preset("zm-10", "Jamal", {heritage_african: 1, build_thin: .4, muscle_high: .5, lips_high: .4}, {skinMap: "africanMiddleage", tint: "#cdb9ab", skin: "#573724", eyes: "#58402e", hair: "afro", hairColor: "#211c1a", facialHair: "stubble"}),
 preset("zm-11", "Mateo", {heritage_european: .7, heritage_african: .1, build_heavy: .4, body_fat: .25, chin_width_high: .4}, {skinMap: "bronze", tint: "#e8cbb2", skin: "#cf9b7d", eyes: "#58402e", hair: "curls", hairColor: "#4a3224", facialHair: "mustache-goatee"}),
 preset("zm-12", "Hiro", {heritage_asian: 1, muscle_high: 1.1, muscle_bulk: .6, shoulders_high: .2, jaw_width_high: .3, arm_upper_shape: .7}, {skinMap: "oldEurasian", skin: "#cf9b7d", eyes: "#58402e", hair: "fade", hairColor: "#211c1a", facialHair: "stubble"}),
 preset("zm-13", "Frank", {heritage_european: 1, build_heavy: 1, body_fat: .8, belly_high: .15, age_old: .5, nose_width_high: .4, cheek_volume_high: .4}, {skinMap: "slavicMiddleage", skin: "#e0b89e", eyes: "#526f8b", hair: "fade", hairColor: "#4a3224", facialHair: "thick-beard"}),
 preset("zm-14", "Malik", {heritage_african: .8, muscle_high: 1.5, muscle_bulk: 1.1, shoulders_high: .6, arm_upper_shape: 1.2, arm_lower_shape: 1.1, neck_thickness_high: .4}, {skinMap: "africanMiddleage", skin: "#784a32", eyes: "#58402e", hair: "afro", hairColor: "#211c1a", facialHair: "full"}),
 preset("zm-15", "Noah", {heritage_european: .6, heritage_asian: .3, build_thin: .3, eye_spacing_high: .2}, {skinMap: "freckles", tint: "#f6eadf", skin: "#e0b89e", eyes: "#657348", hair: "short", hairColor: "#79543a", facialHair: "none"}),
].map((entry, index) => ({...entry, morphs: {...FACES[entry.id], ...entry.morphs}, option: `Male Option ${index + 1}`}));

const byId = new Map(MALE_PRESETS.map(entry => [entry.id, entry]));
export const isSharedAvatar = id => byId.has(id);
export const sharedAvatarPreset = id => byId.get(id);
// The shared body uses the Option 3 template's wardrobe and hair code.
export const avatarBaseModel = id => (byId.has(id) ? SHARED_TEMPLATE_MODEL : id);

function strandMeshes(root) {
 const out = [];
 root.traverse(mesh => {if (mesh.isMesh && mesh.name.startsWith("zm_strands_")) out.push(mesh);});
 return out;
}

/** Apply a preset's body and face shape to every morph-capable mesh. */
export function applySharedAvatarShape(root, id, overrides = {}) {
 const entry = byId.get(id);
 if (!root || !entry) return false;
 const morphs = {...entry.morphs, ...overrides};
 let body = null;
 root.traverse(mesh => {
  if (mesh.isMesh && mesh.name === "Body") body = mesh;
  const dictionary = mesh.morphTargetDictionary;
  if (!dictionary || !mesh.morphTargetInfluences) return;
  mesh.morphTargetInfluences.fill(0);
  for (const [name, value] of Object.entries(morphs)) {
   const index = dictionary[name];
   if (index !== undefined) mesh.morphTargetInfluences[index] = value;
  }
 });
 if (body) followBodyShape(root, body);
 root.userData.sharedAvatar = id;
 // The curls are grown on the shaped head; regrow them for the new shape.
 if (root.userData.zmCurls) { root.userData.zmCurls.key = null; updateCurls(root); }
 return true;
}

// Strand hair has no morph targets; move each strand with the body vertex at
// its root so beards and brows follow the face sliders.
function followBodyShape(root, body) {
 const targets = body.geometry.morphAttributes.position ?? [];
 const influences = body.morphTargetInfluences ?? [];
 const active = influences.map((value, index) => [index, value]).filter(([, value]) => value);
 for (const mesh of strandMeshes(root)) {
  if (!mesh.geometry.attributes.position || !mesh.geometry.attributes._root) continue;
  if (!mesh.userData.ownGeometry) {
   // Clones share geometry; give each avatar its own strand positions.
   mesh.geometry = mesh.geometry.clone();
   mesh.userData.ownGeometry = true;
   mesh.userData.restPositions = null;
  }
  const position = mesh.geometry.attributes.position;
  const rootIndex = mesh.geometry.attributes._root;
  if (!mesh.userData.restPositions) {
   const rest = new Float32Array(position.count * 3);
   for (let i = 0; i < position.count; i++) {
    rest[i * 3] = position.getX(i); rest[i * 3 + 1] = position.getY(i); rest[i * 3 + 2] = position.getZ(i);
   }
   mesh.userData.restPositions = rest;
  }
  const rest = mesh.userData.restPositions;
  const cache = new Map();
  for (let vertex = 0; vertex < position.count; vertex++) {
   const index = Math.round(rootIndex.getX(vertex));
   let offset = cache.get(index);
   if (!offset) {
    offset = [0, 0, 0];
    for (const [target, value] of active) {
     const delta = targets[target];
     offset[0] += delta.getX(index) * value; offset[1] += delta.getY(index) * value; offset[2] += delta.getZ(index) * value;
    }
    cache.set(index, offset);
   }
   position.setXYZ(vertex, rest[vertex * 3] + offset[0], rest[vertex * 3 + 1] + offset[1], rest[vertex * 3 + 2] + offset[2]);
  }
  position.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
 }
}

const textures = new Map();
function texture(file, color = true) {
 if (!textures.has(file)) {
  const map = new TextureLoader().load(SKIN_DIR + file + "?v=20261207-visitor2", () => {
   // Views that only draw on demand redraw once the image is in.
   try { dispatchEvent(new Event("zerconda-avatar-texture")); } catch {}
  });
  map.flipY = false;
  if (!color) map.colorSpace = NoColorSpace;
  textures.set(file, map);
 }
 return textures.get(file);
}

// Facial hair styles -> strand groups (MPFB hair-editor grooms, CC0).
const STRANDS = {
 none: [], stubble: [], "heavy-stubble": [],
 mustache: ["wild_moustache"], goatee: ["goatee"], "mustache-goatee": ["wild_moustache", "goatee"],
 full: ["short_beard", "short_moustache"],  // short and neatly trimmed "medium-beard": ["wild_beard", "wild_moustache"], "thick-beard": ["wild_thick_beard", "wild_thick_moustache"],
};

// Beard shadow and stubble on the skin. The mask is in the body's UV layout:
// R = whole beard area, G = moustache, B = goatee (built from the planted
// strand roots by tools/avatar-pipeline/make_beard_mask.py).
const BEARD_SKIN = {
 none: [[0, 0, 0], 0, 0],
 stubble: [[1, 0, 0], .16, .55],
 "heavy-stubble": [[1, 0, 0], .32, .8],
 mustache: [[0, 1, 0], .3, .35],
 goatee: [[0, 0, 1], .3, .35],
 "mustache-goatee": [[0, 1, 1], .3, .35],
 full: [[1, 1, 1], 1.05, .25],  // dense: the skin under a trimmed beard reads as beard
 "medium-beard": [[1, 1, 1], .42, .45],
 "thick-beard": [[1, 1, 1], .5, .5],
};
function beardSkin(material) {
 if (material.userData.zmBeard) return material.userData.zmBeard;
 const uniforms = {
  zmBeardMask: {value: texture("beard-mask.webp", false)},
  zmBeardWeights: {value: new Vector3()},
  zmBeardShade: {value: 0}, zmBeardDots: {value: 0},
  zmBeardColor: {value: new Color("#1b1410")},
  zmScalp: {value: 0}, zmScalpColor: {value: new Color("#1b1410")}, zmScalpMask: {value: texture("scalp-mask.webp", false)}, zmFadeMask: {value: texture("fade-mask.webp", false)}, zmFade: {value: 0}, zmBrowShade: {value: .8},
 };
 const previous = material.onBeforeCompile, previousKey = material.customProgramCacheKey.bind(material);
 material.onBeforeCompile = (shader, renderer) => {
  previous?.call(material, shader, renderer);
  Object.assign(shader.uniforms, uniforms);
  shader.fragmentShader = shader.fragmentShader
   .replace("#include <common>", `#include <common>
uniform sampler2D zmBeardMask; uniform vec3 zmBeardWeights; uniform float zmBeardShade; uniform float zmBeardDots; uniform vec3 zmBeardColor; uniform float zmScalp; uniform vec3 zmScalpColor; uniform sampler2D zmScalpMask; uniform sampler2D zmFadeMask; uniform float zmFade; uniform float zmBrowShade;`)
   .replace("#include <map_fragment>", `#include <map_fragment>
#ifdef USE_MAP
 {
  vec4 mask = texture2D(zmBeardMask, vMapUv);
  vec3 bm = mask.rgb;
  float area = max(max(bm.r * zmBeardWeights.x, bm.g * zmBeardWeights.y), bm.b * zmBeardWeights.z);
  vec2 cell = vMapUv * 2600.0;
  float seed = fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453);
  float hair = smoothstep(.42, .16, length(fract(cell) - .5)) * step(.38, seed);
  float amount = clamp(area * (zmBeardShade + zmBeardDots * hair), 0.0, .95);
  diffuseColor.rgb = mix(diffuseColor.rgb, zmBeardColor * .45 + diffuseColor.rgb * .12, amount);
  // short head hair: the scalp takes the hair colour under the strands
  vec3 head = texture2D(zmScalpMask, vMapUv).rgb;
  // soft shadow under the brow hairs so they read as one brow
  diffuseColor.rgb = mix(diffuseColor.rgb, zmBeardColor * .5 + diffuseColor.rgb * .25, head.g * zmBrowShade);
  vec3 fadeMask = texture2D(zmFadeMask, vMapUv).rgb;
  float cover = zmFade < .5 ? head.r : zmFade < 1.5 ? fadeMask.r : fadeMask.g;
  float scalp = clamp(cover * zmScalp * (.84 + .16 * hair), 0.0, .97);
  diffuseColor.rgb = mix(diffuseColor.rgb, zmScalpColor * .36, scalp);  // dense, dark short hair
 }
#endif`);
 };
 material.customProgramCacheKey = () => previousKey() + "|zm-beard-skin";
 material.userData.zmBeard = uniforms;
 material.needsUpdate = true;
 return uniforms;
}

// The game tints shoes by multiplying the chosen colour by 1.44. The sneaker
// texture already has its own light and shade, so take the tint back to the
// chosen colour and keep the rubber sole (right quarter of the texture) as is.
function sneakerShader(material, gain = 1.44, keepSole = true) {
 if (material.userData.zmSneaker) return;
 material.userData.zmSneaker = true;
 const previous = material.onBeforeCompile, previousKey = material.customProgramCacheKey.bind(material);
 material.onBeforeCompile = (shader, renderer) => {
  previous?.call(material, shader, renderer);
  shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `#ifdef USE_MAP
 {
  vec4 texel = texture2D(map, vMapUv);
  vec3 tint = min(diffuse / ${gain.toFixed(3)}, vec3(1.0));
  float sole = ${keepSole ? "step(.75, vMapUv.x)" : "0.0"};
  diffuseColor.rgb = texel.rgb * mix(tint, vec3(1.0), sole);
 }
#endif`);
 };
 material.customProgramCacheKey = () => previousKey() + `|zm-tint-${gain}-${keepSole}`;
 material.needsUpdate = true;
}

// Clones share materials with every other avatar from the same file.
function ownMaterials(mesh) {
 if (mesh.userData.sharedAvatarMaterials) return;
 mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
 mesh.userData.sharedAvatarMaterials = true;
}

// Fetch every skin up front so switching presets never shows an unloaded map.
if (sharedAvatarsEnabled()) for (const spec of Object.values(SHARED_SKINS)) { texture(spec.map); if (spec.normal) texture(spec.normal); }
texture("beard-mask.webp", false); texture("scalp-mask.webp", false); texture("fade-mask.webp", false);

// Brow shape per preset (Mindfront 05 natural straight, 07 bushy, 08 soft arch, 14 thick straight).
const BROW_SHAPES = {"zm-01": "07", "zm-02": "08", "zm-03": "05", "zm-04": "14", "zm-05": "07", "zm-06": "08", "zm-07": "14", "zm-08": "05",
 "zm-09": "14", "zm-10": "07", "zm-11": "14", "zm-12": "05", "zm-13": "07", "zm-14": "14", "zm-15": "08"};

/** Skin texture, tone, eyes, brows and strand facial hair for a preset. */
export function applySharedAvatarLook(root, id, {skin, eyes, facialHair, hairColor} = {}) {
 const entry = byId.get(id);
 if (!root || !entry) return false;
 const skinSpec = SHARED_SKINS[entry.skinMap];
 const style = facialHair ?? entry.facialHair;
 const strands = new Set((STRANDS[style] ?? []).map(name => "zm_strands_" + name));
 // Geometry brows (Mindfront Eyebrows 01, CC0); the strand brow is the fallback.
 const browMesh = "zm_brows_" + (BROW_SHAPES[id] ?? "08");
 const hasBrowMesh = !!root.getObjectByName(browMesh);
 const brows = hasBrowMesh ? browMesh : "zm_strands_wild_eyebrow";
 const hairTone = new Color(hairColor || entry.hairColor || "#1b1410");
 root.traverse(mesh => {
  // The template's card beards (groups of "Fitted_*_strands" meshes) stay off.
  if (mesh.name.startsWith("option742_beard_")) { mesh.visible = false; return; }
  if (!mesh.isMesh) return;
  ownMaterials(mesh);
  if (mesh.name.startsWith("zm_brows_")) {
   mesh.visible = mesh.name === brows;
   mesh.frustumCulled = false;
   mesh.material.color.copy(hairTone).multiplyScalar(.85);
   return;
  }
  if (mesh.name.startsWith("zm_strands_")) {
   mesh.visible = strands.has(mesh.name) || mesh.name === brows;
   mesh.frustumCulled = false;
   mesh.material.color.copy(hairTone).multiplyScalar(.6);
   mesh.material.roughness = .78; mesh.material.metalness = 0;
   return;
  }
  if (mesh.name === "Eyebrows") mesh.visible = false;
  if (mesh.name === "Eyelashes") mesh.visible = true;
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const material of materials) {
   if (material?.name === "Skin" && skinSpec) {
    const map = texture(skinSpec.map);
    if (!map.image) {
     // Not loaded yet: apply the look again as soon as it is, keep the current skin meanwhile.
     const retry = () => { removeEventListener("zerconda-avatar-texture", retry); applySharedAvatarLook(root, id, {skin, eyes, facialHair, hairColor}); };
     addEventListener("zerconda-avatar-texture", retry);
     continue;
    }
    const previous = material.userData.sharedOriginalMap ??= material.map;
    if (previous) { map.offset.copy(previous.offset); map.repeat.copy(previous.repeat); }
    map.colorSpace = SRGBColorSpace;
    material.map = map;
    if (skinSpec.normal) {
     const normal = texture(skinSpec.normal);
     if (previous) { normal.offset.copy(previous.offset); normal.repeat.copy(previous.repeat); }
     material.normalMap = normal;
    }
    // The texture carries the complexion; a chosen swatch only nudges it.
    const base = new Color(entry.tint ?? skinSpec.tone);
    if (skin && skin !== entry.skin) base.lerp(new Color(skin).multiplyScalar(1.25), .35);
    material.color.copy(base);
    material.roughness = .58;
    const [weights, shade, dots] = BEARD_SKIN[style] ?? BEARD_SKIN.none;
    const beard = beardSkin(material);
    beard.zmBeardWeights.value.set(...weights);
    beard.zmBeardShade.value = shade; beard.zmBeardDots.value = dots;
    beard.zmBeardColor.value.copy(hairTone);
    beard.zmBrowShade.value = hasBrowMesh ? .22 : .8;  // a light base under the geometry brows
    const scalp = root.userData.zmHair;
    beard.zmScalp.value = scalp?.amount ?? 0; beard.zmFade.value = scalp?.fade ?? 0;
    if (scalp?.color) beard.zmScalpColor.value.set(scalp.color);
    material.needsUpdate = true;
   }
   if (material?.name === "Iris" && (eyes || entry.eyes)) material.color.set(eyes || entry.eyes);
   if (material?.name === "Sneaker") sneakerShader(material);
   // the cargo shorts keep their own white cloth texture under the chosen colour
   if (material?.name === "Cargo shorts") sneakerShader(material, 2, false);
  }
 });
 return true;
}

// Head-hair styles for the shared body: the template's three cuts plus a
// buzz cut and a shaved head painted on the scalp (hairline mask built by
// tools/avatar-pipeline/make_beard_mask.py).
export const SHARED_HAIR_STYLES = [
 ["short", "Short"], ["textured", "Textured Quiff"], ["fade", "Fade"], ["slick", "Slicked Back"], ["curls", "Curls"], ["afro", "Afro Fade"],
 ["buzz", "Buzz Cut"], ["shaved", "Shaved"],
];
// MakeHuman system hair (CC0) fitted to the shared body; the fade cuts drop
// the back and sides, where the painted skin fade takes over.
const HAIR_MESH = {textured: "mh_short02", short: "mh_short01", fade: "mh_short01_fade", slick: "mh_short04", afro: "mh_afro01_fade"};
// Older saved styles map onto the new cuts.
const OLD_STYLE = {original: "short", crop: "fade", coils: "afro"};
export function sharedHairStyle(style) { return HAIR_MESH[style] || PAINT_ONLY.has(style) || style === "curls" ? style : OLD_STYLE[style] ?? "short"; }
/** The option742_hair_* mesh suffix to show for a style on the shared body. */
export function sharedHairMesh(style) { return HAIR_MESH[sharedHairStyle(style)] ?? null; }
// Scalp paint under each style: it carries the buzz cut and the shaved head on
// its own, and softens the hairline under the cut meshes (the curly top has a fade).
const PAINTED_HAIR = {buzz: 1, shaved: .3, fade: .97, afro: .97, short: .9, slick: .9, textured: .9, curls: .9};
// Short back and sides: the paint under the cut fades toward the ears and nape,
// so the cut's edge sits on hair, not on bare skin.
// 1 = full fade (the curly top), 2 = back and sides only under the cut meshes
const FADED = {fade: 1, afro: 1, short: 2, slick: 2, textured: 2, curls: 2};
const PAINT_ONLY = new Set(["buzz", "shaved"]);

/** Buzz cut / shaved: hide the cut meshes and paint the scalp. */
export function applySharedAvatarHair(root, hair = {}) {
 if (!root?.getObjectByName("zm_strands_wild_eyebrow")) return false;
 const style = sharedHairStyle(hair.style);
 const amount = PAINTED_HAIR[style] ?? 0;
 const color = hair.color || "#1b1410";
 root.userData.zmHair = {amount, color, fade: FADED[style] ?? 0};
 // Curls: ringlets grown from the scalp replace the old hair-card cut.
 if (style === "curls") {
  root.userData.zmCurls = {color, key: root.userData.zmCurls?.key ?? null};
  updateCurls(root);
 } else if (root.userData.zmCurls) {
  root.userData.zmCurls = null;
  removeSharedCurls(root);
 }
 root.traverse(mesh => {
  if ((PAINT_ONLY.has(style) || style === "curls") && mesh.isMesh && mesh.name.startsWith("option742_hair_")) mesh.visible = false;
  // soften the cut-out edge of the hair cards (alpha to coverage on MSAA)
  if (mesh.isMesh && mesh.name.startsWith("option742_hair_")) for (const m of [mesh.material].flat()) if (m && !m.alphaToCoverage && m.alphaTest > 0) { m.alphaToCoverage = true; m.needsUpdate = true; }
  for (const material of [mesh.material].flat()) {
   const beard = material?.userData?.zmBeard;
   if (!beard) continue;
   beard.zmScalp.value = amount; beard.zmFade.value = root.userData.zmHair.fade;
   beard.zmScalpColor.value.set(color);
  }
 });
 return PAINT_ONLY.has(style);
}

// Build the curls once the scalp mask is in; rebuild only when the shape or colour changes.
function updateCurls(root) {
 const state = root.userData.zmCurls;
 if (!state) return;
 const mask = texture("scalp-mask.webp", false).image;
 if (!mask?.width) {
  const retry = () => { removeEventListener("zerconda-avatar-texture", retry); updateCurls(root); };
  addEventListener("zerconda-avatar-texture", retry);
  return;
 }
 const key = `${root.userData.sharedAvatar}|${state.color}`;
 let present = false;
 root.traverse(mesh => { if (mesh.name === CURLS_MESH) present = true; });
 if (present && state.key === key) return;
 try {
  if (buildSharedCurls(root, mask, {color: state.color})) state.key = key;
 } catch (error) { console.warn("Curls could not be built", error); }
}

/** Default profile look for a preset (skin, eyes, hair, facial hair). */
export function sharedAvatarDefaults(id) {
 const entry = byId.get(id);
 if (!entry) return null;
 return {
  hair: {style: entry.hair, color: entry.hairColor},
  details: {skin: entry.skin, eyes: entry.eyes, facialHair: entry.facialHair},
 };
}
