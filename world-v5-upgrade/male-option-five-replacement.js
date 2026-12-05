import {bitmapDimensions} from './mobile-bitmap-sizing.js';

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

const uploadedAvatarPath = /\/assets\/profile-scan-(gangster|beige-tee|beige-knit|casual-confidence)(?:-standing|-refined)?\.glb$/;
const optionFourAvatarPath = /\/assets\/(?:male-option-4-v762|mobile-male-option-4)\.glb$/;
const starterPortraitPath = /\/assets\/starter-profile-(anatomy-arms|head)\.glb$/;
const authoredTextureFields = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'];

function loadAvatarImageElement(blob, limit) {
 const address = URL.createObjectURL(blob);
 const image = new Image();
 return new Promise((resolve, reject) => {
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('The authored avatar atlas could not be decoded.'));
  image.src = address;
 }).then(decoded => {
  const width = decoded.naturalWidth || decoded.width;
  const height = decoded.naturalHeight || decoded.height;
  const largest = Math.max(width, height);
  if (largest <= limit) return decoded;
  const scale = limit / largest;
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const bounded = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  bounded.width = w;
  bounded.height = h;
  const context = bounded.getContext('2d');
  if (!context) throw new Error('The authored avatar atlas could not be resized.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(decoded, 0, 0, w, h);
  return bounded;
 }).finally(() => URL.revokeObjectURL(address));
}

function avatarBitmapLoader(parser, atlasLimit, supportLimit = 1024, imageLimits) {
 const loadImageSource = parser.loadImageSource;
 if (typeof loadImageSource !== 'function') return;
 const textureIndex = texture => parser.json.textures?.[texture?.index]?.source;
 const albedo = new Set((parser.json.materials || []).map(material =>
  textureIndex(material.pbrMetallicRoughness?.baseColorTexture)).filter(Number.isInteger));
 const emissive = new Set((parser.json.materials || []).map(material =>
  textureIndex(material.emissiveTexture)).filter(Number.isInteger));
 // The shared world decoder downsizes mobile atlases. Preserve the
 // face-defining color atlas while bounding the supporting maps for this scan.
 parser.loadImageSource = function (sourceIndex, source) {
  if (!source || imageLimits && !imageLimits.has(sourceIndex)) return loadImageSource.call(this, sourceIndex, source);
  const canUseBitmap = source.isImageBitmapLoader && typeof createImageBitmap === 'function';
  const limit = imageLimits?.get(sourceIndex) ?? (albedo.has(sourceIndex) ? atlasLimit : emissive.has(sourceIndex) ? 256 : supportLimit);
  const scoped = Object.create(source);
  scoped.isImageBitmapLoader = true; // Let GLTFLoader create the texture after the image is exempted.
  scoped.load = function (url, onLoad, _onProgress, onError) {
   const address = this.manager.resolveURL((this.path || '') + url);
   const credentials = this.crossOrigin === 'anonymous' ? 'same-origin' : 'include';
   const options = {...this.options, colorSpaceConversion:'none'};
   this.manager.itemStart(address);
   fetch(address, {credentials, headers:this.requestHeader}).then(async response => {
    if (!response.ok) throw new Error(`Avatar texture could not load (${response.status}).`);
    const blob = await response.blob();
    if (!canUseBitmap) return loadAvatarImageElement(blob, limit);
    const dimensions = bitmapDimensions(new Uint8Array(await blob.slice(0, 65536).arrayBuffer()));
    if (dimensions && Math.max(...dimensions) > limit) {
     const scale = limit / Math.max(...dimensions);
     const [width, height] = dimensions.map(value => Math.max(1, Math.round(value * scale)));
     try {
      const resized = await createImageBitmap(blob, {...options, resizeWidth:width, resizeHeight:height, resizeQuality:'high'});
      if (Math.max(resized.width, resized.height) <= limit) return resized;
      resized.close();
     } catch {
      // Older browsers can reject ImageBitmap resize options.
     }
     return loadAvatarImageElement(blob, limit);
    }
    try {
     const decoded = await createImageBitmap(blob, options);
     if (Math.max(decoded.width, decoded.height) <= limit) return decoded;
     decoded.close();
    } catch {
     // Fall back to a bounded HTML image when bitmap decoding is unavailable.
    }
    return loadAvatarImageElement(blob, limit);
   }).then(image => {
    (globalThis.zercondaAvatarTextureImages ??= new WeakSet()).add(image);
    onLoad(image);
   }).catch(error => {
    this.manager.itemError(address);
    onError?.(error);
   }).finally(() => this.manager.itemEnd(address));
  };
  return loadImageSource.call(this, sourceIndex, scoped);
 };
}

function keepAuthoredAtlases(scene, include = () => true) {
 scene.traverse(object => {
  if (!object.isMesh) return;
  for (const material of [].concat(object.material || [])) {
   if (!include(material.userData)) continue;
   for (const name of authoredTextureFields) {
    const texture = material[name];
    if (texture) texture.userData.preserveAuthoredAtlas = true;
   }
  }
 });
}

function optionFourFace(tags) {
 return tags?.optionFourExactHead || tags?.optionFourExactNeck;
}

function optionFourAtlases(parser, portrait, reduced) {
 const limits = new Map();
 const support = reduced ? 512 : 1024;
 const include = (texture, limit) => {
  const def = parser.json.textures?.[texture?.index];
  for (const source of [def?.source, def?.extensions?.EXT_texture_webp?.source]) {
   if (Number.isInteger(source)) limits.set(source, Math.max(limit, limits.get(source) ?? 0));
  }
 };
 for (const material of parser.json.materials ?? []) {
  const face = optionFourFace(material.extras);
  if (!face && !material.extras?.optionFourSourceBodyTee) continue;
  include(material.pbrMetallicRoughness?.baseColorTexture, face && portrait ? 2048 : 1024);
  include(material.normalTexture, support);
  include(material.pbrMetallicRoughness?.metallicRoughnessTexture, support);
  include(material.emissiveTexture, 256);
 }
 avatarBitmapLoader(parser, 2048, support, limits);
 return {name:'ZercondaOptionFourAtlases', afterRoot:asset => keepAuthoredAtlases(asset.scene, tags =>
  optionFourFace(tags) || tags?.optionFourSourceBodyTee)};
}

export function loadProfileGarmentAsset(loader, url) {
 loader.register(parser => {
  avatarBitmapLoader(parser, 1024, 512);
  return {name:'ZercondaProfileGarmentAtlases', afterRoot:asset => keepAuthoredAtlases(asset.scene)};
 });
 return loader.loadAsync(url.href);
}

/** Load only the chosen starter portrait pieces with a larger mobile texture budget. */
export function loadStarterProfilePortraitAsset(loader, url) {
 const mobile = globalThis.document?.documentElement.dataset.zercondaMobile === 'true' ||
  (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches);
 if (mobile && starterPortraitPath.test(url.pathname)) {
  loader.register(parser => {
   avatarBitmapLoader(parser, 1024, 512);
   return {name:'ZercondaStarterPortraitAtlases', afterRoot:asset => keepAuthoredAtlases(asset.scene)};
  });
 }
 return loader.loadAsync(url.href);
}

export async function loadProfileAvatarModel(loader, url, runtimeUrl, {profilePortrait = false} = {}) {
 if (optionFourAvatarPath.test(url.pathname)) {
  const reduced = globalThis.document?.documentElement.dataset.zercondaMobile === 'true' ||
   (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) ||
   new URLSearchParams(globalThis.location?.search).get('graphics') === 'low';
  if (profilePortrait || reduced) loader.register(parser => optionFourAtlases(parser, profilePortrait, reduced));
  return loader.loadAsync(url.href);
 }
 if (uploadedAvatarPath.test(url.pathname)) {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  loader.register(parser => {
   if (profilePortrait || coarse) avatarBitmapLoader(parser, profilePortrait ? 2048 : 1024);
   return {name:'ZercondaUploadedAvatarAtlases', afterRoot:asset => keepAuthoredAtlases(asset.scene)};
  });
  return loader.loadAsync(url.href);
 }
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
