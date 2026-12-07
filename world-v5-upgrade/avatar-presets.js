// Shared-body avatars. Every preset uses the same rigged body
// (assets/zerconda-male-v1.glb, MakeHuman/MPFB, CC0) and differs only in morph
// settings, skin texture, eyes, hair and facial hair, so every clothing item
// fits every preset.
import {Color, SRGBColorSpace, TextureLoader} from "three";

export const SHARED_MALE_ASSET = "./assets/zerconda-male-v1.glb?v=20261206-skins";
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

// Skin and eye values come from the profile's swatch palettes.
const preset = (id, label, morphs, look) => ({id, label, morphs, ...look});
export const MALE_PRESETS = [
 preset("zm-01", "Marcus", {heritage_african: 1, muscle_high: .8, jaw_width_high: .7, arm_upper_shape: .8, arm_lower_shape: .8}, {skinMap: "africanMiddleage", tint: "#f2e6df", skin: "#784a32", eyes: "#58402e", hair: "crop", hairColor: "#141210", facialHair: "stubble"}),
 preset("zm-02", "Ethan", {heritage_european: 1, muscle_high: .4, chin_forward_high: .3, arm_upper_shape: .6}, {skinMap: "freckles", skin: "#e0b89e", eyes: "#526f8b", hair: "original", hairColor: "#5a3c22", facialHair: "none"}),
 preset("zm-03", "Kenji", {heritage_asian: 1, build_thin: .5, eye_size_low: .2}, {skinMap: "bronze", tint: "#f4e3cf", skin: "#cf9b7d", eyes: "#58402e", hair: "original", hairColor: "#0c0b0a", facialHair: "none"}),
 preset("zm-04", "Diego", {heritage_european: .5, heritage_african: .2, build_heavy: 1.2, nose_width_high: .3}, {skinMap: "bronze", tint: "#e2c1a6", skin: "#b98260", eyes: "#58402e", hair: "crop", hairColor: "#1b1410", facialHair: "full"}),
 preset("zm-05", "Andre", {heritage_african: 1, build_heavy: 2.6, belly_high: .9, cheek_volume_high: .5}, {skinMap: "africanMiddleage", tint: "#e0cfc4", skin: "#573724", eyes: "#58402e", hair: "curls", hairColor: "#0e0c0b", facialHair: "goatee"}),
 preset("zm-06", "Liam", {heritage_european: 1, build_thin: .8, nose_length_high: .3}, {skinMap: "ginger", skin: "#e0b89e", eyes: "#657348", hair: "original", hairColor: "#9b5a2a", facialHair: "none"}),
 preset("zm-07", "Omar", {heritage_african: .3, heritage_european: .5, muscle_high: .6, nose_bridge_high: .5, arm_upper_shape: .7}, {skinMap: "bronze", tint: "#d1a98c", skin: "#986647", eyes: "#58402e", hair: "crop", hairColor: "#100d0b", facialHair: "medium-beard"}),
 preset("zm-08", "Walter", {heritage_european: 1, build_heavy: 3, belly_high: 1.2, age_old: .9, cheek_volume_high: .6}, {skinMap: "slavicOld", skin: "#e0b89e", eyes: "#526f8b", hair: "crop", hairColor: "#9a958e", facialHair: "mustache"}),
 preset("zm-09", "Raj", {heritage_asian: .5, heritage_european: .3, muscle_high: .3, nose_tip_low: .3}, {skinMap: "bronze", tint: "#c99c7e", skin: "#986647", eyes: "#58402e", hair: "original", hairColor: "#0c0b0a", facialHair: "heavy-stubble"}),
 preset("zm-10", "Jamal", {heritage_african: 1, build_thin: .4, muscle_high: .5, lips_high: .4}, {skinMap: "africanMiddleage", tint: "#cdb9ab", skin: "#573724", eyes: "#58402e", hair: "curls", hairColor: "#0b0a09", facialHair: "stubble"}),
 preset("zm-11", "Mateo", {heritage_european: .7, heritage_african: .1, build_heavy: .3, chin_width_high: .4}, {skinMap: "bronze", tint: "#e8cbb2", skin: "#cf9b7d", eyes: "#58402e", hair: "original", hairColor: "#24180f", facialHair: "mustache-goatee"}),
 preset("zm-12", "Hiro", {heritage_asian: 1, muscle_high: .7, jaw_width_high: .3}, {skinMap: "oldEurasian", skin: "#cf9b7d", eyes: "#58402e", hair: "crop", hairColor: "#0c0b0a", facialHair: "stubble"}),
 preset("zm-13", "Frank", {heritage_european: 1, build_heavy: 2.2, age_old: .5, nose_width_high: .4}, {skinMap: "slavicMiddleage", skin: "#e0b89e", eyes: "#526f8b", hair: "crop", hairColor: "#3a2c22", facialHair: "thick-beard"}),
 preset("zm-14", "Malik", {heritage_african: .8, muscle_high: 1, shoulders_high: .4, arm_upper_shape: 1, arm_lower_shape: 1}, {skinMap: "africanMiddleage", skin: "#784a32", eyes: "#58402e", hair: "crop", hairColor: "#0c0b0a", facialHair: "full"}),
 preset("zm-15", "Noah", {heritage_european: .6, heritage_asian: .3, build_thin: .3, eye_spacing_high: .2}, {skinMap: "freckles", tint: "#f6eadf", skin: "#e0b89e", eyes: "#657348", hair: "original", hairColor: "#6b4a2c", facialHair: "none"}),
].map((entry, index) => ({...entry, option: `Male Option ${index + 1}`}));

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
function texture(file) {
 if (!textures.has(file)) {
  const map = new TextureLoader().load(SKIN_DIR + file);
  map.flipY = false;
  textures.set(file, map);
 }
 return textures.get(file);
}

// Facial hair styles -> strand groups (MPFB hair-editor grooms, CC0).
const STRANDS = {
 none: [], stubble: [], "heavy-stubble": [],
 mustache: ["wild_moustache"], goatee: ["goatee"], "mustache-goatee": ["wild_moustache", "goatee"],
 full: ["wild_beard"], "medium-beard": ["wild_beard", "wild_moustache"], "thick-beard": ["wild_thick_beard", "wild_thick_moustache"],
};

// Clones share materials with every other avatar from the same file.
function ownMaterials(mesh) {
 if (mesh.userData.sharedAvatarMaterials) return;
 mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
 mesh.userData.sharedAvatarMaterials = true;
}

/** Skin texture, tone, eyes, brows and strand facial hair for a preset. */
export function applySharedAvatarLook(root, id, {skin, eyes, facialHair, hairColor} = {}) {
 const entry = byId.get(id);
 if (!root || !entry) return false;
 const skinSpec = SHARED_SKINS[entry.skinMap];
 const style = facialHair ?? entry.facialHair;
 const strands = new Set((STRANDS[style] ?? []).map(name => "zm_strands_" + name));
 const brows = "zm_strands_wild_eyebrow";
 const hairTone = new Color(hairColor || entry.hairColor || "#1b1410");
 root.traverse(mesh => {
  if (!mesh.isMesh) return;
  if (mesh.name.startsWith("option742_beard_")) mesh.visible = false;
  ownMaterials(mesh);
  if (mesh.name.startsWith("zm_strands_")) {
   mesh.visible = strands.has(mesh.name) || mesh.name === brows;
   mesh.frustumCulled = false;
   mesh.material.color.copy(hairTone).multiplyScalar(.8);
   return;
  }
  if (mesh.name === "Eyebrows") mesh.visible = false;
  if (mesh.name === "Eyelashes") mesh.visible = true;
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const material of materials) {
   if (material?.name === "Skin" && skinSpec) {
    const map = texture(skinSpec.map);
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
    material.needsUpdate = true;
   }
   if (material?.name === "Iris" && (eyes || entry.eyes)) material.color.set(eyes || entry.eyes);
  }
 });
 return true;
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
