const nativeOptionFive = '/assets/male-option-5-v762.glb';
const replacementAsset = './assets/male-option-5-head-replacement-v769.glb';
const wardrobeMeshes = ['Body', 'option742_top_tee', 'option742_top_long',
 'option742_bottom_jeans', 'option742_bottom_shorts', 'option742_shoes'];
const playerClips = ['idle', 'walk', 'run', 'dance'];

export function isOptionFiveReplacementMaterial(material) {
 return material?.name === 'Fitted Scan Face' && material.userData?.optionFiveReplacement === true;
}

function hasNativeRig(asset) {
 if (!asset?.scene || !Array.isArray(asset.animations)) return false;
 const {scene, animations} = asset;
 if (!wardrobeMeshes.every(name => scene.getObjectByName(name)?.isSkinnedMesh) ||
     !playerClips.every(name => animations.some(clip => clip.name === name && clip.tracks.length))) return false;
 let head = false;
 let neck = false;
 scene.traverse(mesh => {
  if (!mesh.isSkinnedMesh || mesh.material?.name !== 'Fitted Scan Face') return;
  const {position, normal, uv, skinIndex, skinWeight} = mesh.geometry.attributes;
  if (!position || !normal || !uv || !skinIndex || !skinWeight ||
      ![normal, uv, skinIndex, skinWeight].every(attribute => attribute.count === position.count) ||
      !mesh.skeleton.bones.some(bone => /head$/i.test(bone.name))) return;
  if (isOptionFiveReplacementMaterial(mesh.material)) head = true;
  else neck = true;
 });
 return head && neck;
}

export async function loadProfileAvatarModel(loader, url, runtimeUrl) {
 if (!url.pathname.endsWith(nativeOptionFive)) return loader.loadAsync(url.href);
 try {
  const replacement = await loader.loadAsync(new URL(replacementAsset, runtimeUrl).href);
  if (!hasNativeRig(replacement)) throw new Error('Replacement is missing its fitted head or native rig.');
  return replacement;
 } catch (error) {
  console.warn('Male Option 5 replacement could not load. Using the fitted scan.', error.message);
  return loader.loadAsync(url.href);
 }
}
