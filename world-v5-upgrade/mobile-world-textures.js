const textureFields = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'envMap'];

export function budgetMobileWorldTextures({ scene, renderer, getPlayer, mobile }) {
 const textures = new WeakSet();
 const knownBuildings = new WeakSet();
 const buildings = [];
 let pending = [];
 let discoveryTimer = 0;
 let visibilityTimer = 0;

 function trim(texture) {
  const image = texture?.image;
  if (!texture?.isTexture || texture.userData.preserveAuthoredAtlas ||
      texture.isCompressedTexture || !image?.width || !image.height || textures.has(texture)) return;
  textures.add(texture);
  if (texture.userData.readableSign || (texture.isCanvasTexture && image.width > image.height * 2.2)) {
   texture.anisotropy = 4;
   return;
  }
  const limit = texture.userData.preserveDetail ? 1024 : 384;
  const scale = Math.min(limit / image.width, limit / image.height);
  if (scale < 1) {
   const canvas = document.createElement('canvas');
   canvas.width = Math.max(1, Math.round(image.width * scale));
   canvas.height = Math.max(1, Math.round(image.height * scale));
   try {
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    texture.image = canvas;
    texture.needsUpdate = true;
   } catch {
    // Data textures and video frames can have a width but cannot be copied here.
   }
  }
  texture.anisotropy = 1;
 }

 function scan() {
  if (mobile && pending.length === 0) pending.push(scene);
 }

 function update(seconds) {
  if (!mobile) return;
  discoveryTimer += seconds;
  visibilityTimer += seconds;
  if (discoveryTimer > 2) {
   discoveryTimer = 0;
   scan();
  }

  const deadline = performance.now() + 1.6;
  let visited = 0;
  while (pending.length && visited++ < 225 && performance.now() < deadline) {
   const node = pending.pop();
   if (node.userData.localPlayer) continue;
   for (let index = node.children.length - 1; index >= 0; index--) pending.push(node.children[index]);
   if (node.isMesh) {
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
     for (const field of textureFields) trim(material?.[field]);
    }
   }
   if (node.isGroup && !knownBuildings.has(node) && node.children.length > 2 &&
       !node.userData.customInterior && !node.userData.wilderness && !node.userData.dynamicScenery &&
       node.name !== 'Animated Zerconda pedestrians' &&
       node.parent?.name === 'Zerconda city depth and streetscape') {
    knownBuildings.add(node);
    buildings.push(node);
   }
  }
  if (visibilityTimer > .75) {
   visibilityTimer = 0;
   const { x, z } = getPlayer();
   for (const building of buildings) {
    building.visible = Math.hypot(building.position.x - x, building.position.z - z) < 300;
   }
  }
 }

 return {
  scan,
  update,
  stats: () => ({
   mobile,
   pixelRatio: renderer.getPixelRatio(),
   shadows: renderer.shadowMap.enabled,
   culledBuildings: buildings.length,
  }),
 };
}
