export const uploadedCharacterCredit = {
 author: "restore50",
 license: "CC BY 4.0",
 licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

export const starterProfileArmAsset = "./assets/starter-profile-anatomy-arms.glb";

const starterProfileArmCredit = {
 label: "Anatomy – Male Arm",
 source: "https://sketchfab.com/3d-models/anatomy-male-arm-af9a4101fa2c483cab363cf0a629762f",
 credit: { ...uploadedCharacterCredit, author: "3dmaven" },
 adaptation: " · fitted and rigged for Zerconda",
};

const refinedFaces = new Set(["beige-tee", "casual-confidence"]);

export const uploadedProfileCharacters = [
 ["gangster", "Gangster Style", "gangster-style-portrait-c850a31353a747d89e7fcbc78aa4b121"],
 ["beige-tee", "Beige T-Shirt", "casual-portrait-of-a-man-in-a-beige-t-shirt-dd932052623843d0bf5de660974d84d3"],
 ["beige-knit", "Beige Knit", "casual-beige-knit-look-e92cefa2b26e47dc953cfdd16dbc076b"],
 ["casual-confidence", "Casual Confidence", "casual-confidence-603d1c4ca26b43458a992827579e05da"],
].map(([name, label, source], index) => ({
 id: `profile-scan-${name}`,
 label,
 option: `Male Option ${index + 6}`,
 asset: `./assets/profile-scan-${name}${refinedFaces.has(name) ? "-refined" : ""}.glb${name === "gangster" ? "?v=20261205-level-sneakers" : ""}`,
 source: `https://sketchfab.com/3d-models/${source}`,
 ...(name === "beige-knit" && {portraitAsset:"./assets/profile-scan-beige-knit-standing.glb?v=20261205-collar"}),
}));

export function uploadedProfileCharacter(id) {
 return uploadedProfileCharacters.find(character => character.id === id);
}

export function profileModelAssetCredit(id) {
 return id === "reference-hero-v180" ? starterProfileArmCredit : uploadedProfileCharacter(id);
}

export function initializeUploadedLook(appearance) {
 if (!uploadedProfileCharacter(appearance.model)) return appearance;
 if (appearance.outfit?.scanOverrides) {
  const style = appearance.details?.facialHair;
  return style && style !== "original" ? appearance : {
   ...appearance,
   details: { ...appearance.details, facialHair: "none" },
  };
 }
 return {
  ...appearance,
  outfit: { ...appearance.outfit, scanOverrides: {} },
  hair: { ...appearance.hair, style: "original", color: "" },
  details: { ...appearance.details, eyes: "", skin: "", facialHair: "none" },
 };
}

export function uploadedPlayerClips(asset) {
 const clips = ["idle", "walk", "run", "dance"].map(name =>
  asset?.animations?.find(clip => clip.name === name && clip.tracks.length));
 if (clips.some(clip => !clip)) throw new Error("The character is missing a movement animation.");
 return clips;
}

export function writeUploadedCharacterCredit(element, character) {
 const link = (label, url) => {
  const anchor = document.createElement("a");
  anchor.textContent = label;
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener";
  return anchor;
 };
 const { author, license, licenseUrl } = character.credit ?? uploadedCharacterCredit;
 element.replaceChildren(link(character.label, character.source), ` by ${author} · `,
  link(license, licenseUrl), character.adaptation ?? " · optimized and rigged for Zerconda");
}
