import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addRealisticPlanterFoliage } from './realistic-planter-foliage.js?v=20261118-wall-mystery-v111';

const FOUNTAIN = { x: 48, z: 48, radius: 10.95 };
const WALK_BOUNDS = { min: -7, max: 103 };
const ROAD_CENTERS = [0, 96];
const ROAD_WIDTH = 19;
const TREE_LOCATIONS = [
  [16.8, 18, 10.1], [24, 14, 9.4], [72, 15, 10.9],
  [80, 28, 8.6], [82, 71, 10.4], [72, 81, 9.3],
  [19, 73, 10.5], [15, 61, 8.9],
];

function makeSurface(THREE, ground, { tiles = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const data = ctx.createImageData(128, 128);
  let seed = 314728;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = (seed >>> 28) - 7;
      const course = y >> 5;
      const staggered = (x + (course % 2 ? 32 : 0)) % 64;
      const joint = tiles && (y % 32 === 0 || staggered === 0);
      const variation = tiles ? ((course * 7 + Math.floor(x / 32)) % 5 - 2) * 2 : 0;
      const shade = joint ? -23 : noise + variation;
      const index = (y * 128 + x) * 4;
      for (let channel = 0; channel < 3; channel++) data.data[index + channel] = ground[channel] + shade;
      data.data[index + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 2;
  return texture;
}

function sizeColorMap(texture) {
  const image = texture?.image;
  if (!image?.width || Math.max(image.width, image.height) <= 512) return;
  const ratio = 512 / Math.max(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * ratio);
  canvas.height = Math.round(image.height * ratio);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  texture.image = canvas;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  image.close?.();
}

async function addStreetTrees(THREE, group, circularObstacles) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // This authored tree has separate bark and leaf geometry with opaque color
  // maps. Decode only those maps for the plaza and instance the geometry.
  loader.register(parser => ({
    name: 'Mobile plaza tree materials',
    beforeRoot() {
      for (const material of parser.json.materials) {
        delete material.normalTexture;
        delete material.occlusionTexture;
        delete material.pbrMetallicRoughness?.metallicRoughnessTexture;
        material.alphaMode = 'OPAQUE';
      }
    },
  }));
  const url = new URL('./assets/street-tree-small-v249.glb', import.meta.url);
  const { scene } = await loader.loadAsync(url.href);
  scene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(scene);
  const center = bounds.getCenter(new THREE.Vector3());
  const height = bounds.max.y - bounds.min.y;
  if (!(height > 0)) return;
  const origin = new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z);
  const model = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const material = mesh.material;
    sizeColorMap(material.map);
    const grove = new THREE.InstancedMesh(mesh.geometry, material, TREE_LOCATIONS.length);
    grove.name = material.name;
    for (let index = 0; index < TREE_LOCATIONS.length; index++) {
      const [x, z, h] = TREE_LOCATIONS[index];
      model.position.set(x, 0, z);
      model.rotation.y = index * 1.81;
      model.scale.setScalar(h / height);
      model.updateMatrix();
      matrix.copy(model.matrix).multiply(origin).multiply(mesh.matrixWorld);
      grove.setMatrixAt(index, matrix);
    }
    grove.computeBoundingSphere();
    group.add(grove);
  });
  for (const [x, z] of TREE_LOCATIONS) circularObstacles.push([x, z, .58]);
}

export function createMobilePlaza(THREE, scene) {
  const district = new THREE.Group();
  district.name = 'Zerconda fountain plaza and surrounding streets';
  scene.add(district);
  const batches = new Map();
  const circularObstacles = [[FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.radius + .45]];
  const boxObstacles = [];
  const plantingLocations = [];
  scene.background = new THREE.Color(0xb7d2e0);
  scene.fog = new THREE.Fog(0xb7d2e0, 67, 150);
  scene.add(new THREE.HemisphereLight(0xe7f1ff, 0x9f916f, 1.52));
  const sun = new THREE.DirectionalLight(0xffeed6, 1.45);
  sun.position.set(-60, 92, -42);
  scene.add(sun);
  const material = parameters => new THREE.MeshLambertMaterial(parameters);
  const limestone = material({ map: makeSurface(THREE, [214, 204, 186]), color: 0xd9d2c7 });
  const stairStone = material({ color: 0xa29a8a });
  const plazaPavers = material({ map: makeSurface(THREE, [164, 151, 137], { tiles: true }) });
  const sidewalk = material({ map: plazaPavers.map, color: 0xb7babe });
  const asphalt = material({ map: makeSurface(THREE, [65, 65, 64]) });
  const grass = material({ map: makeSurface(THREE, [83, 105, 68]) });
  const marble = material({ color: 0xe2dace });
  const palePaint = material({ color: 0xdad9ca });
  const yellowPaint = material({ color: 0xc0a450 });
  const iron = material({ color: 0x333d3e });
  const timber = material({ color: 0x79583f });
  const glass = material({ color: 0x35474f });
  const brightGlass = material({ color: 0x7d9295 });
  const brick = material({ map: makeSurface(THREE, [122, 79, 64], { tiles: true }) });
  const paleBrick = material({ map: brick.map, color: 0xb1ada0 });
  const basinWater = material({ color: 0x5c9da3 });
  const waterStreams = new THREE.MeshBasicMaterial({ color: 0xc7e0df });

  function add(geometry, finish, x, y, z) {
    geometry.translate(x, y, z);
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish).push(geometry);
  }
  function box(w, h, d, finish, x, y, z) {
    add(new THREE.BoxGeometry(w, h, d), finish, x, y, z);
  }
  function plane(w, d, finish, x, y, z, tileSize = 3) {
    const shape = new THREE.PlaneGeometry(w, d);
    shape.rotateX(-Math.PI / 2);
    const uv = shape.attributes.uv;
    uv.setXY(0, 0, d / tileSize);
    uv.setXY(1, w / tileSize, d / tileSize);
    uv.setXY(2, 0, 0);
    uv.setXY(3, w / tileSize, 0);
    add(shape, finish, x, y, z);
  }
  function column(top, bottom, height, finish, x, y, z, open = false, segments = 48) {
    add(new THREE.CylinderGeometry(top, bottom, height, segments, 1, open), finish, x, y, z);
  }

  plane(150, 150, grass, 48, -.04, 48, 4);
  for (const road of ROAD_CENTERS) {
    plane(ROAD_WIDTH, 132, asphalt, road, -.021, 48, 5);
    plane(132, ROAD_WIDTH, asphalt, 48, -.02, road, 5);
    for (const side of [-1, 1]) {
      const curb = road + side * 9.6;
      const walk = road + side * 11.9;
      box(.20, .14, 77, limestone, curb, -.027, 48);
      box(77, .14, .20, limestone, 48, -.027, curb);
      plane(4.35, 77, sidewalk, walk, .037, 48, 2);
      plane(77, 4.35, sidewalk, 48, .038, walk, 2);
    }
    for (const crosswalk of [14, 82]) {
      for (let stripe = -3; stripe <= 3; stripe++) {
        plane(.81, 2.35, palePaint, road + stripe * 2.4, -.010, crosswalk);
        plane(2.35, .81, palePaint, crosswalk, -.009, road + stripe * 2.4);
      }
    }
    for (let step = 22; step <= 76; step += 9) {
      plane(.12, 4.25, yellowPaint, road, -.013, step);
      plane(4.25, .12, yellowPaint, step, -.012, road);
    }
  }

  plane(54, 54, plazaPavers, FOUNTAIN.x, .02, FOUNTAIN.z, 2.5);
  for (const position of [16.8, 79.2]) {
    plane(4.4, 8.8, plazaPavers, 48, .021, position, 2.5);
    plane(8.8, 4.4, plazaPavers, position, .021, 48, 2.5);
  }
  for (const side of [20.8, 75.2]) {
    box(.35, .055, 54.6, marble, side, -.004, 48);
    box(54.6, .055, .35, marble, 48, -.004, side);
  }

  // The walkable limestone plaza uses the live fountain's basin, upper
  // tiers and seating rim, with fewer radial segments and opaque water.
  const { x: cx, z: cz } = FOUNTAIN;
  column(11.15, 11.15, .18, stairStone, cx, .01, cz);
  column(10.87, 10.87, .43, limestone, cx, .32, cz, true);
  column(10.91, 10.91, .14, marble, cx, .53, cz, true);
  column(10.21, 10.21, .25, stairStone, cx, .42, cz, true);
  const rim = new THREE.RingGeometry(10.20, 10.97, 64);
  rim.rotateX(-Math.PI / 2);
  add(rim, marble, cx, .60, cz);
  column(10.23, 10.23, .035, basinWater, cx, .399, cz);
  column(3.34, 3.49, 2.22, limestone, cx, 1.26, cz);
  column(1.49, 2.10, 3.40, limestone, cx, 3.95, cz);
  column(4.34, 3.70, .38, limestone, cx, 5.50, cz);
  column(4.36, 4.30, .50, marble, cx, 5.87, cz, true);
  column(4.04, 4.04, .05, basinWater, cx, 5.95, cz);
  column(.92, 1.41, 2.50, limestone, cx, 7.05, cz);
  column(2.50, 2.17, .32, limestone, cx, 8.30, cz);
  column(2.52, 2.45, .42, marble, cx, 8.55, cz, true);
  column(2.29, 2.29, .05, basinWater, cx, 8.67, cz);
  column(.33, .56, 2.15, limestone, cx, 9.75, cz);
  add(new THREE.SphereGeometry(.48, 16, 12), stairStone, cx, 10.91, cz);
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI / 10;
    column(.13, .19, 1.8, stairStone, cx + Math.cos(angle) * 3.1, 2.30, cz + Math.sin(angle) * 3.1, false, 8);
  }

  const streams = [];
  function ringJets(count, startRadius, endRadius, startY, endY, rise, offset = 0) {
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count + offset;
      const points = [];
      for (let step = 0; step <= 9; step++) {
        const t = step / 9;
        const radius = startRadius + (endRadius - startRadius) * t;
        points.push(new THREE.Vector3(Math.cos(angle) * radius,
          startY + (endY - startY) * t + Math.sin(t * Math.PI) * rise, Math.sin(angle) * radius));
      }
      const path = new THREE.CatmullRomCurve3(points);
      streams.push(path);
      add(new THREE.TubeGeometry(path, 12, .035, 3, false), waterStreams, cx, 0, cz);
    }
  }
  ringJets(16, 9.8, 5.4, .52, .42, 3.0);
  ringJets(10, 3.75, 7.4, 6.18, .43, 1.5, .28);
  ringJets(8, 2.04, 3.55, 8.7, 6.08, .85);

  for (const z of [27, 69]) {
    for (const x of [26.5, 37, 59, 69.5]) {
      box(2.1, .13, .57, timber, x, .52, z);
      box(2.1, .45, .10, timber, x, .83, z + (z > 48 ? .28 : -.28));
      for (const offset of [-.75, .75]) box(.09, .54, .55, iron, x + offset, .26, z);
      boxObstacles.push([x, z, 1.36, .48]);
    }
  }
  for (const x of [23, 73]) {
    for (const z of [31, 65]) {
      column(.93, 1.06, .58, limestone, x, .29, z, false, 14);
      column(.84, .84, .09, stairStone, x, .58, z, false, 14);
      circularObstacles.push([x, z, 1.20]);
      plantingLocations.push([x, z]);
    }
  }
  for (const [x, z] of [[14, 24], [14, 72], [82, 24], [82, 72], [24, 14], [72, 14], [24, 82], [72, 82]]) {
    column(.065, .09, 4.1, iron, x, 2.09, z, false, 8);
    box(.38, .29, .38, glass, x, 4.20, z);
    box(.46, .12, .46, iron, x, 4.37, z);
    box(.30, .18, .30, marble, x, 4.20, z);
  }

  // Use curb-aligned street frontages to keep the approaches framed. The
  // accessible district ends at the street edge before these buildings.
  for (const [x, z, side, height] of [
    [-23, 27, 'east', 10.4], [-23, 68, 'east', 13.7], [119, 35, 'west', 11.9],
    [119, 72, 'west', 9.0], [27, -23, 'south', 12.6], [67, -23, 'south', 10.2],
    [27, 119, 'north', 10.2], [67, 119, 'north', 12.5],
  ]) {
    const acrossX = side === 'north' || side === 'south';
    const forward = side === 'east' || side === 'south' ? 1 : -1;
    box(acrossX ? 29 : 15, height, acrossX ? 15 : 29, brick, x, height / 2, z);
    box(acrossX ? 29.5 : 15.5, .32, acrossX ? 15.5 : 29.5, limestone, x, height, z);
    box(acrossX ? 29.2 : 15.2, .43, acrossX ? 15.2 : 29.2, paleBrick, x, 3.12, z);
    for (let row = 0; row < Math.floor((height - 1.9) / 2.8); row++) {
      for (let offset = -11; offset <= 11; offset += 3.66) {
        const windowX = acrossX ? x + offset : x + forward * 7.55;
        const windowZ = acrossX ? z + forward * 7.55 : z + offset;
        const paneY = 1.7 + row * 2.8;
        box(acrossX ? 2.03 : .14, row ? 1.55 : 2.19, acrossX ? .14 : 2.03, limestone, windowX, paneY, windowZ);
        box(acrossX ? 1.73 : .16, row ? 1.27 : 1.94, acrossX ? .16 : 1.73, row % 2 ? brightGlass : glass, windowX, paneY, windowZ);
      }
    }
  }

  for (const [finish, pieces] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), finish);
    district.add(mesh);
    for (const geometry of pieces) geometry.dispose();
  }

  const droplets = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(streams.length * 6), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  droplets.setAttribute('position', positions);
  const splash = new THREE.Points(droplets, new THREE.PointsMaterial({ color: 0xf2ffff, size: .08 }));
  splash.position.set(cx, 0, cz);
  splash.frustumCulled = false;
  district.add(splash);
  const drop = new THREE.Vector3();
  let time = 0;
  let requestedTrees = false;
  function update(dt) {
    time += dt;
    for (let index = 0; index < streams.length; index++) {
      for (let dropIndex = 0; dropIndex < 2; dropIndex++) {
        streams[index].getPoint((time * .68 + index * .38 + dropIndex * .5) % 1, drop);
        positions.setXYZ(index * 2 + dropIndex, drop.x, drop.y, drop.z);
      }
    }
    positions.needsUpdate = true;
    if (requestedTrees) return;
    requestedTrees = true;
    requestAnimationFrame(() => {
      setTimeout(() => {
        for (const [index, [x, z]] of plantingLocations.entries()) {
          const planter = new THREE.Group();
          planter.position.set(x, 0, z);
          district.add(planter);
          addRealisticPlanterFoliage(planter, { width: 1.18, depth: 1.18, soilY: .63, height: .36, count: 3, seed: 40 + index });
        }
        addStreetTrees(THREE, district, circularObstacles).catch(error => console.warn('Plaza trees could not load', error));
      }, 0);
    });
  }

  function canWalk(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        x < WALK_BOUNDS.min || x > WALK_BOUNDS.max || z < WALK_BOUNDS.min || z > WALK_BOUNDS.max) return false;
    return !circularObstacles.some(([cx, cz, radius]) => (x - cx) ** 2 + (z - cz) ** 2 < radius * radius) &&
      !boxObstacles.some(([cx, cz, halfWidth, halfDepth]) => Math.abs(x - cx) < halfWidth && Math.abs(z - cz) < halfDepth);
  }

  return { canWalk, update, spawn: { x: 34, z: 34 } };
}
