import {applyAlpineSurface} from './alpine-surface.js?v=565';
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

export function ridgeHeight(x,z) {
 const d = ridgeDistance(x,z);
 if (z > shore+8 || d < -apron || d > outer) return null;
 const height = 122 + 32*Math.sin(x*.021+z*.017) + 22*Math.cos(x*.039-z*.028);
 const face = smooth(d,-apron,-48)*.13 + smooth(d,-48,-10)*.87;
 const crest = 1-smooth(d,12,outer);
 return .03+height*face*crest;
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

export function createPerimeterMountains(scene, grassMaterial) {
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
 tile(east-apron,east+outer,north+apron,shore+8,true);
 tile(west+apron,east-apron,north+apron,wall.north,false);
 tile(west+apron,wall.west,wall.north,shore,false);
 tile(wall.east,east-apron,wall.north,shore,false);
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
