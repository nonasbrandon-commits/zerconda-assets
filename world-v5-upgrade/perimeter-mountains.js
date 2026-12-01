import {applyAlpineSurface} from './alpine-surface.js?v=574';
import {upgradePineMeshes} from './realistic-forest-pines.js?v=20261121-forest-airfield-v193';
import {treeOverlapsRoad} from './tree-road-clearance.js?v=20261118-clear-roads-v112';
import * as THREE from 'three';

export const ridgeLimits = {west: -1070, east: 968, north: -1748, shore: 175};
const wall = {west: -720, east: 618, north: -1398};
const {west, east, north, shore} = ridgeLimits;
const apron = 92;
const outer = 84;
const smooth = (x, start, end) => {
 const t = Math.max(0, Math.min(1, (x-start)/(end-start)));
 return t*t*(3-2*t);
};

function ridgeDistance(x,z) {
 return Math.max(west-x, x-east, north-z);
}

function ridgeNoise(t){
 const i=Math.floor(t),f=t-i;
 const sample=n=>THREE.MathUtils.euclideanModulo(Math.sin(n*79.17)*18979.71,1);
 return THREE.MathUtils.lerp(sample(i),sample(i+1),f*f*(3-2*f));
}

export function ridgeHeight(x,z) {
 const d = ridgeDistance(x,z);
 if (z > shore+8 || d < -apron || d > outer) return null;
 const along=x*.81+z*.57;
 const massif=ridgeNoise(along/310+2.7);
 const shoulder=ridgeNoise(along/114+d*.007+11.3);
 const spurs=ridgeNoise(along/47+d*.019);
 const height=91+59*massif+22*shoulder+7*spurs;
 const face = smooth(d,-apron,-48)*.13 + smooth(d,-48,-10)*.87;
 const crest = 1-smooth(d,12,outer);
 const coastalTaper=1-smooth(z,-50,shore);
 return .03+height*face*crest*coastalTaper;
}

// Build the east face into the wilderness mesh so the two surfaces cannot
// cross or expose a vertical cut where the raised perimeter tile used to end.
export function blendEastRidge(x,z,terrain){
 if(x<=east-apron||z<=north+apron)return terrain;
 const ridge=ridgeHeight(x,z)??.03;
 const width=12;
 const blend=Math.max(0,width-Math.abs(terrain-ridge))/width;
 const join=smooth(x,east-apron,east-apron+35)*(1-smooth(x,east+outer-30,east+outer));
 return THREE.MathUtils.lerp(terrain,Math.max(terrain,ridge)+blend*blend*width*.25,join);
}

export function outsidePerimeterWalkable(x,z) {
 const beyondWall = x < wall.west-2 || x > wall.east+2 || z < wall.north-2;
 if (!beyondWall) return null;
 if (z >= shore || ridgeDistance(x,z) >= -23) return false;
 const h = ridgeHeight(x,z);
 if (h === null) return true;
 const dx = (ridgeHeight(x+1,z) ?? .03) - (ridgeHeight(x-1,z) ?? .03);
 const dz = (ridgeHeight(x,z+1) ?? .03) - (ridgeHeight(x,z-1) ?? .03);
 return Math.hypot(dx,dz)*.5 < .93;
}

// The eastern wilderness mesh uses this grid and triangle split. Sample the
// visible triangles so the player and the trees meet the same ground.
export function eastForestGround(x,z,wildernessHeight) {
 if(x<=wall.east+37||x>east||z<wall.north+50||z>=shore)return null;
 const x0=568.9,z0=-1348.9,dx=(1750-x0)/90,dz=(350-z0)/70;
 const u=(x-x0)/dx,v=(z-z0)/dz,i=Math.floor(u),j=Math.floor(v);
 const a=u-i,b=v-j,left=x0+i*dx,top=z0+j*dz;
 const upperRight=wildernessHeight(left+dx,top),lowerLeft=wildernessHeight(left,top+dz);
 const ground=a+b<=1
  ? (1-a-b)*wildernessHeight(left,top)+a*upperRight+b*lowerLeft
  : (a+b-1)*wildernessHeight(left+dx,top+dz)+(1-b)*upperRight+(1-a)*lowerLeft;
 return Math.max(.03,ground);
}

function addEastForest(root,wildernessHeight) {
 const trees=[];
 let seed=646;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spacing=matchMedia('(pointer:coarse)').matches?16:13;
 for(let row=-1347;row<150;row+=spacing){
  for(let column=660;column<east-23;column+=spacing){
   const x=column+(random()-.5)*spacing*.8,z=row+(random()-.5)*spacing*.8;
   const height=random()<.7?15+random()*15:4+random()*9;
   if(!outsidePerimeterWalkable(x,z)||treeOverlapsRoad(x,z,height*.22+1))continue;
   // Keep both the terrace and the eastbound creek corridor clear.
   if((x<663&&Math.abs(z+657)<15)||Math.abs(z+Math.max(0,x-610)*.075)<18)continue;
   const y=eastForestGround(x,z,wildernessHeight);
   if(y===null)continue;
   const slope=Math.hypot(
    eastForestGround(x+2,z,wildernessHeight)-eastForestGround(x-2,z,wildernessHeight),
    eastForestGround(x,z+2,wildernessHeight)-eastForestGround(x,z-2,wildernessHeight)
   )/4;
   if(slope>.92||(slope>.58&&random()<.6))continue;
   trees.push({x,y,z,height,turn:random()*Math.PI*2,shade:.70+random()*.30});
  }
 }
 const crowns=new THREE.InstancedMesh(undefined,undefined,trees.length);
 const trunks=new THREE.InstancedMesh(undefined,undefined,trees.length);
 crowns.name='East foothill forest canopy';
 trunks.name='East foothill forest trunks';
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 trees.forEach(({x,y,z,height,turn,shade},i)=>{
  dummy.position.set(x,y-.12,z);
  dummy.rotation.y=turn;
  dummy.scale.set(height,height,height);
  dummy.updateMatrix();
  crowns.setMatrixAt(i,dummy.matrix);
  crowns.setColorAt(i,color.setRGB(shade*.89,shade,shade*.83));
  dummy.position.y+=height*.5;
  dummy.updateMatrix();
  trunks.setMatrixAt(i,dummy.matrix);
 });
 upgradePineMeshes(crowns,trunks);
 root.add(crowns,trunks);
}

export function createPerimeterMountains(scene, grassMaterial, wildernessHeight) {
 const root = new THREE.Group();
 root.name = 'Perimeter Mountains and foothills';
 scene.add(root);
 const rock = applyAlpineSurface(THREE,new THREE.MeshStandardMaterial({roughness:1}));
 const earth = new THREE.Color('#60764b');
 const slate = new THREE.Color('#626362');
 const pale = new THREE.Color('#a4a29a');
 function tile(x0,x1,z0,z1,raised) {
  const w=x1-x0, d=z1-z0;
  const geometry=new THREE.PlaneGeometry(w,d,raised?Math.ceil(w/7):1,raised?Math.ceil(d/7):1).rotateX(-Math.PI/2);
  const positions=geometry.attributes.position;
  const colors=[];
  const color=new THREE.Color();
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i)+(x0+x1)/2, z=positions.getZ(i)+(z0+z1)/2;
   if(!raised)continue;
   const h=ridgeHeight(x,z)??.03;
   positions.setY(i,h);
   color.copy(earth).lerp(slate,smooth(h,6,62)).lerp(pale,smooth(h,88,164)*.64);
   color.multiplyScalar(.91+.09*Math.sin(x*.33+z*.38)*Math.cos(x*.18-z*.27));
   colors.push(color.r,color.g,color.b);
  }
  if(raised){geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();}
  const mesh=new THREE.Mesh(geometry,raised?rock:grassMaterial);
  mesh.position.set((x0+x1)/2,raised?0:.021,(z0+z1)/2);
  root.add(mesh);
 }
 tile(west-outer,east+outer,north-outer,north+apron,true);
 tile(west-outer,west+apron,north+apron,shore+8,true);
 if(!wildernessHeight)tile(east-apron,east+outer,north+apron,shore+8,true);
 tile(west+apron,east-apron,north+apron,wall.north,false);
 tile(west+apron,wall.west,wall.north,shore,false);
 tile(wall.east,east-apron,wall.north,shore,false);
 if(wildernessHeight)addEastForest(root,wildernessHeight);
 return root;
}

export function drawPerimeterMountains(ctx,sx,sz) {
 ctx.save();
 ctx.lineJoin='round';
 for(const [offset,color] of [[82,'#717b65'],[58,'#858579'],[22,'#9a998f']]){
  ctx.strokeStyle=color;
  ctx.lineWidth=Math.max(1,Math.abs(sx(offset)-sx(0))*1.6);
  ctx.beginPath();
  ctx.moveTo(sx(west),sz(shore));
  ctx.lineTo(sx(west),sz(north));
  ctx.lineTo(sx(east),sz(north));
  ctx.lineTo(sx(east),sz(shore));
  ctx.stroke();
 }
 ctx.restore();
}
