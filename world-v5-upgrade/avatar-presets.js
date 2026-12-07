// Shared-body avatars. Every preset uses the same rigged body
// (assets/zerconda-male-v1.glb, MakeHuman/MPFB, CC0) and differs only in morph
// settings, skin tone, eyes, hair and facial hair, so every clothing item fits
// every preset.

export const SHARED_MALE_ASSET = "./assets/zerconda-male-v1.glb";
export const SHARED_TEMPLATE_MODEL = "resident-10";

// Skin and eye values come from the profile's swatch palettes.
// Test switch: ?avatars=shared (remembered) shows the presets in the profile.
export function sharedAvatarsEnabled() {
 try {
  const value = new URLSearchParams(location.search).get("avatars");
  if (value === "shared") localStorage.setItem("zerconda-shared-avatars", "1");
  if (value === "legacy") localStorage.removeItem("zerconda-shared-avatars");
  return localStorage.getItem("zerconda-shared-avatars") === "1";
 } catch { return false; }
}

const preset = (id, label, morphs, look) => ({id, label, morphs, ...look});
export const MALE_PRESETS = [
 preset("zm-01", "Marcus", {heritage_african: 1, muscle_high: .8, jaw_width_high: .7}, {skin: "#986647", eyes: "#58402e", hair: "crop", hairColor: "#141210", facialHair: "stubble"}),
 preset("zm-02", "Ethan", {heritage_european: 1, muscle_high: .4, chin_forward_high: .3}, {skin: "#e0b89e", eyes: "#526f8b", hair: "original", hairColor: "#5a3c22", facialHair: "none"}),
 preset("zm-03", "Kenji", {heritage_asian: 1, build_thin: .5, eye_size_low: .2}, {skin: "#cf9b7d", eyes: "#58402e", hair: "original", hairColor: "#0c0b0a", facialHair: "none"}),
 preset("zm-04", "Diego", {heritage_european: .5, heritage_african: .2, build_heavy: 1.2, nose_width_high: .3}, {skin: "#b98260", eyes: "#58402e", hair: "crop", hairColor: "#1b1410", facialHair: "full"}),
 preset("zm-05", "Andre", {heritage_african: 1, build_heavy: 2.6, belly_high: .9, cheek_volume_high: .5}, {skin: "#784a32", eyes: "#58402e", hair: "curls", hairColor: "#0e0c0b", facialHair: "goatee"}),
 preset("zm-06", "Liam", {heritage_european: 1, build_thin: .8, nose_length_high: .3}, {skin: "#e0b89e", eyes: "#657348", hair: "original", hairColor: "#b07a3f", facialHair: "none"}),
 preset("zm-07", "Omar", {heritage_african: .3, heritage_european: .5, muscle_high: .6, nose_bridge_high: .5}, {skin: "#b98260", eyes: "#58402e", hair: "crop", hairColor: "#100d0b", facialHair: "medium-beard"}),
 preset("zm-08", "Walter", {heritage_european: 1, build_heavy: 3, belly_high: 1.2, age_old: .9, cheek_volume_high: .6}, {skin: "#e0b89e", eyes: "#526f8b", hair: "crop", hairColor: "#9a958e", facialHair: "mustache"}),
 preset("zm-09", "Raj", {heritage_asian: .5, heritage_european: .3, muscle_high: .3, nose_tip_low: .3}, {skin: "#986647", eyes: "#58402e", hair: "original", hairColor: "#0c0b0a", facialHair: "heavy-stubble"}),
 preset("zm-10", "Jamal", {heritage_african: 1, build_thin: .4, muscle_high: .5, lips_high: .4}, {skin: "#573724", eyes: "#58402e", hair: "curls", hairColor: "#0b0a09", facialHair: "stubble"}),
 preset("zm-11", "Mateo", {heritage_european: .7, heritage_african: .1, build_heavy: .3, chin_width_high: .4}, {skin: "#cf9b7d", eyes: "#58402e", hair: "original", hairColor: "#24180f", facialHair: "mustache-goatee"}),
 preset("zm-12", "Hiro", {heritage_asian: 1, muscle_high: .7, jaw_width_high: .3}, {skin: "#e0b89e", eyes: "#58402e", hair: "crop", hairColor: "#0c0b0a", facialHair: "stubble"}),
 preset("zm-13", "Frank", {heritage_european: 1, build_heavy: 2.2, age_old: .5, nose_width_high: .4}, {skin: "#e0b89e", eyes: "#526f8b", hair: "crop", hairColor: "#3a2c22", facialHair: "thick-beard"}),
 preset("zm-14", "Malik", {heritage_african: .8, muscle_high: 1, shoulders_high: .4}, {skin: "#784a32", eyes: "#58402e", hair: "crop", hairColor: "#0c0b0a", facialHair: "full"}),
 preset("zm-15", "Noah", {heritage_european: .6, heritage_asian: .3, build_thin: .3, eye_spacing_high: .2}, {skin: "#e0b89e", eyes: "#657348", hair: "original", hairColor: "#6b4a2c", facialHair: "none"}),
].map((entry, index) => ({...entry, option: `Male Option ${index + 1}`}));

const byId = new Map(MALE_PRESETS.map(entry => [entry.id, entry]));
export const isSharedAvatar = id => byId.has(id);
export const sharedAvatarPreset = id => byId.get(id);
// The shared body uses the Option 3 template's wardrobe, hair and grooming code.
export const avatarBaseModel = id => (byId.has(id) ? SHARED_TEMPLATE_MODEL : id);

/** Apply a preset's body and face shape to every morph-capable mesh. */
export function applySharedAvatarShape(root, id, overrides = {}) {
 const entry = byId.get(id);
 if (!root || !entry) return false;
 const morphs = {...entry.morphs, ...overrides};
 root.traverse(mesh => {
  const dictionary = mesh.morphTargetDictionary;
  if (!dictionary || !mesh.morphTargetInfluences) return;
  mesh.morphTargetInfluences.fill(0);
  for (const [name, value] of Object.entries(morphs)) {
   const index = dictionary[name];
   if (index !== undefined) mesh.morphTargetInfluences[index] = value;
  }
 });
 root.userData.sharedAvatar = id;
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
