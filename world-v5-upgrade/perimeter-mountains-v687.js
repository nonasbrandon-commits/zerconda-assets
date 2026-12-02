import {inCabinClearing} from './east-forest-cabin-v687.js';
import {nearCaveApproach} from './east-hidden-cave-v687.js';
import {addEastMountainTunnel,eastTunnel} from './east-mountain-tunnel-v685.js';
import {applyAlpineSurface} from './alpine-surface-v686.js';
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
 const height=135+61*massif+24*shoulder+11*spurs;
 // Buttresses shift the face laterally. The lower apron remains shallow.
 const offset=(ridgeNoise(along/68+8)-.5)*10+(ridgeNoise(along/21)-.5)*3.5;
 const faceDepth=d+offset;
 const apronRise=smooth(d,-apron,-42)*.085;
 const lowerLedge=smooth(faceDepth,-46,-33)*.065;
 const cliffRise=smooth(faceDepth,-35,-13)*.85;
 const face=apronRise+lowerLedge+cliffRise;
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
 if (z >= shore || ridgeDistance(x,z) >= -30) return false;
 const h = ridgeHeight(x,z);
 if (h === null) return true;
 const dx = (ridgeHeight(x+1,z) ?? .03) - (ridgeHeight(x-1,z) ?? .03);
 const dz = (ridgeHeight(x,z+1) ?? .03) - (ridgeHeight(x,z-1) ?? .03);
 return Math.hypot(dx,dz)*.5 < .93;
}

// The eastern wilderness mesh uses this grid and triangle split. Sample the
// visible triangles so the player and the trees meet the same ground.
export function eastForestGround(x,z,wildernessHeight,minX=wall.east+37) {
 if(x<minX||x>east||z<wall.north+50||z>=shore)return null;
 const x0=568.9,z0=-1348.9,dx=(1750-x0)/90,dz=(350-z0)/70;
 const u=(x-x0)/dx,v=(z-z0)/dz,i=Math.floor(u),j=Math.floor(v);
 const a=u-i,b=v-j,left=x0+i*dx,top=z0+j*dz;
 const upperRight=wildernessHeight(left+dx,top),lowerLeft=wildernessHeight(left,top+dz);
 const ground=a+b<=1
  ? (1-a-b)*wildernessHeight(left,top)+a*upperRight+b*lowerLeft
  : (a+b-1)*wildernessHeight(left+dx,top+dz)+(1-b)*upperRight+(1-a)*lowerLeft;
 return Math.max(.03,ground);
}

function atGateWoodland(x,z){
 return x>=624&&x<925&&Math.abs(z)<125;
}
function gatePathDistance(x,z){
 return Math.abs(z+Math.max(0,x-618)*.042);
}
function gateWoodlandHeight(x,z,height){
 return eastForestGround(x,z,height,atGateWoodland(x,z)?618:wall.east+37)??(atGateWoodland(x,z)?.024:null);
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
   if((x<663&&Math.abs(z+657)<15)||(atGateWoodland(x,z)?gatePathDistance(x,z)<6:Math.abs(z+Math.max(0,x-610)*.075)<18))continue;
   const y=eastForestGround(x,z,wildernessHeight);
   if(y===null)continue;
   const slope=Math.hypot(
    eastForestGround(x+2,z,wildernessHeight)-eastForestGround(x-2,z,wildernessHeight),
    eastForestGround(x,z+2,wildernessHeight)-eastForestGround(x,z-2,wildernessHeight)
   )/4;
   if(slope>.92||(slope>.58&&random()<.6))continue;
   const turn=random()*Math.PI*2,shade=.70+random()*.30;
   if(!inCabinClearing(x,z)&&!nearCaveApproach(x,z))trees.push({x,y,z,height,turn,shade});
  }
 }
 for(let row=-49;row<=49;row+=10){
  for(let column=628;column<=654;column+=10){
   const x=column+(random()-.5)*4,z=row+(random()-.5)*5;
   if(gatePathDistance(x,z)<6.5||!outsidePerimeterWalkable(x,z)||treeOverlapsRoad(x,z,2))continue;
   trees.push({x,y:gateWoodlandHeight(x,z,wildernessHeight),z,height:6+random()*11,turn:random()*Math.PI*2,shade:.77+random()*.23});
  }
 }
 root.userData.gateWoodlandTrees=trees.filter(tree=>atGateWoodland(tree.x,tree.z)).length;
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

function addEastForestFloor(root,wildernessHeight){
 const grass=new THREE.BufferGeometry(),positions=[];
 for(let i=0;i<8;i++){
  const a=i*2.399,x=Math.cos(a)*.14,z=Math.sin(a)*.14;
  const width=.022+(i%3)*.006,tip=.17+(i%4)*.046;
  const dx=-Math.sin(a)*width,dz=Math.cos(a)*width;
  positions.push(x-dx,0,z-dz,x+dx,0,z+dz,x*2,tip,z*2);
 }
 grass.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 grass.computeVertexNormals();
 const leaf=new THREE.IcosahedronGeometry(1,0);
 const stick=new THREE.CylinderGeometry(.46,1,1,5).rotateZ(Math.PI/2);
 const tuftMaterial=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.98});
 const litterMaterial=new THREE.MeshStandardMaterial({roughness:1});
 const woodMaterial=new THREE.MeshStandardMaterial({roughness:1,color:'#644327'});
 const dummy=new THREE.Object3D(),color=new THREE.Color(),cache=new Map();
 const sample=(x,z)=>{
  const key=x+','+z;
  if(!cache.has(key))cache.set(key,wildernessHeight(x,z));
  return cache.get(key);
 };
 let seed=65702;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const mobile=matchMedia('(pointer:coarse)').matches,spacing=mobile?7:5.2;
 const floor=new THREE.Group();floor.name='Eastern woods grass and forest litter';root.add(floor);
 for(let z0=-1346;z0<145;z0+=100){
  for(let x0=z0<=62&&z0+100>=-62?625:655.2;x0<930;x0+=90){
   const tufts=[],leaves=[],twigs=[];
   const mountainTile=x0>=797&&z0>=-246&&z0<145;
   const tileSpacing=mountainTile?(mobile?3.9:2.6):spacing;
   for(let vz=z0;vz<Math.min(145,z0+100);vz+=tileSpacing){
    for(let vx=x0;vx<Math.min(927,x0+90);vx+=tileSpacing){
     const x=vx+random()*tileSpacing*.88,z=vz+random()*tileSpacing*.88;
     if(!outsidePerimeterWalkable(x,z)||treeOverlapsRoad(x,z,1))continue;
     if((x<657&&Math.abs(z+657)<11)||(atGateWoodland(x,z)?gatePathDistance(x,z)<3.4:Math.abs(z+Math.max(0,x-610)*.075)<18))continue;
     const y=gateWoodlandHeight(x,z,sample);
     if(y===null||(x>900&&y>46)||x>903&&Math.abs(z-eastTunnel.z)<8.7)continue;
     if(random()<(atGateWoodland(x,z)?1:.79))for(let n=0;n<(atGateWoodland(x,z)?8:mobile?2:4);n++){
      const px=x+random()*1.4,pz=z+random()*1.4;
      if(!atGateWoodland(px,pz)||gatePathDistance(px,pz)>3.2)tufts.push([px,gateWoodlandHeight(px,pz,sample)??y,pz,.62+random()*.76,random()]);
     }
     for(let n=0;n<3;n++){
      const px=x+.5+random()*1.6,pz=z+.5+random()*1.3;
      if(!atGateWoodland(px,pz)||gatePathDistance(px,pz)>3)leaves.push([px,gateWoodlandHeight(px,pz,sample)??y,pz,.08+random()*.14,random()]);
     }
     if(random()<(atGateWoodland(x,z)?.63:.22))twigs.push([x,y,z,.28+random()*(atGateWoodland(x,z)?1.3:.74),random()]);
    }
   }
   for(const [items,geometry,material,kind] of [[tufts,grass,tuftMaterial,'Grass tufts'],[leaves,leaf,litterMaterial,'Fallen leaves'],[twigs,stick,woodMaterial,'Fallen twigs']]){
    if(!items.length)continue;
    const instances=new THREE.InstancedMesh(geometry,material,items.length);
    instances.name=kind;instances.receiveShadow=true;
    if(mountainTile)floor.userData.mountainUnderstory=(floor.userData.mountainUnderstory??0)+items.length;
    items.forEach(([x,y,z,size,tone],i)=>{
     dummy.position.set(x,y+(kind==='Grass tufts'?.012:kind==='Fallen leaves'?.027:.043),z);
     dummy.rotation.set(0,tone*6.283,0);
     if(kind==='Grass tufts'){
      dummy.scale.set(size,size,size);
      color.setHSL(.19+tone*.071,.38+tone*.20,.23+tone*.14);
      instances.setColorAt(i,color);
     }else if(kind==='Fallen leaves'){
      dummy.scale.set(size,.016+tone*.009,size*.50);
      color.setHSL(.039+tone*.105,.44+tone*.19,.21+tone*.13);
      instances.setColorAt(i,color);
     }else dummy.scale.set(size,.045+tone*.074,.045+tone*.074);
     dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);
    });
    instances.computeBoundingSphere();floor.add(instances);
   }
  }
 }
}

function dressEastGateReturn(root,height){
 const cover=new THREE.Group();
 cover.name='Forest floor on the outside approach to the east gate';
 root.add(cover);
 const shrubs=[],branches=[];
 let seed=47082;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let x=626;x<678;x+=4.2)for(const side of [-1,1]){
  for(let offset=7;offset<=27;offset+=5){
   const px=x+random()*3;
   const pz=side*(offset+random()*3)-(px-618)*.042;
   if(treeOverlapsRoad(px,pz,2)||!outsidePerimeterWalkable(px,pz))continue;
   const y=gateWoodlandHeight(px,pz,height);
   if(y===null)continue;
   const size=.32+random()*.72;
   (random()<.65?shrubs:branches).push({x:px,y,z:pz,size,turn:random()*Math.PI*2});
  }
 }
 const leaves=[],leafNormals=[];
 const leaf=new THREE.IcosahedronGeometry(1,0);
 const transform=new THREE.Object3D();
 for(let i=0;i<96;i++){
  const angle=i*2.399,r=Math.sqrt(random())*.79;
  transform.position.set(Math.cos(angle)*r,.12+Math.sqrt(1-r*r)*random()*.57,Math.sin(angle)*r);
  transform.rotation.set(random()*2,angle,random());
  transform.scale.set(.075+random()*.074,.032+random()*.045,.10+random()*.085);
  transform.updateMatrix();
  const sprig=leaf.clone().applyMatrix4(transform.matrix);
  for(const value of sprig.attributes.position.array)leaves.push(value);
  for(const value of sprig.attributes.normal.array)leafNormals.push(value);
  sprig.dispose();
 }
 leaf.dispose();
 const rock=new THREE.BufferGeometry();
 rock.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));
 rock.setAttribute('normal',new THREE.Float32BufferAttribute(leafNormals,3));
 const twigs=new THREE.CylinderGeometry(.28,1,1,6).rotateZ(Math.PI/2);
 for(const [items,geometry,material,name] of [
  [shrubs,rock,new THREE.MeshStandardMaterial({roughness:1}),'Return-road shrubs'],
  [branches,twigs,new THREE.MeshStandardMaterial({roughness:1,color:'#62432e'}),'Return-road fallen branches']
 ]){
  const mesh=new THREE.InstancedMesh(geometry,material,items.length);
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  mesh.name=name;
  mesh.receiveShadow=true;
  items.forEach(({x,y,z,size,turn},index)=>{
   dummy.position.set(x,y+(items===shrubs?size*.24:.07),z);
   dummy.rotation.y=turn;
   dummy.scale.set(items===shrubs?size:size*2.7,items===shrubs?size*.67:.08,items===shrubs?size*.82:.08);
   dummy.updateMatrix();
   mesh.setMatrixAt(index,dummy.matrix);
   if(items===shrubs)mesh.setColorAt(index,color.setHSL(.245+turn*.004,.56,.095+turn*.011));
  });
  mesh.computeBoundingSphere();
  cover.add(mesh);
 }
}

function addGateRockLedges(root, height){
 const rockGeometry=new THREE.IcosahedronGeometry(1,1);
 const shelfGeometry=new THREE.IcosahedronGeometry(1,4);
 for(const geometry of [rockGeometry,shelfGeometry]){
 const rockPositions=geometry.attributes.position;
 for(let i=0;i<rockPositions.count;i++){
  const x=rockPositions.getX(i),y=rockPositions.getY(i),z=rockPositions.getZ(i);
  const fracture=.83+.23*Math.sin(7*x+9*y+5*z)*Math.cos(5*y-6*z);
  rockPositions.setXYZ(i,x*fracture,y*fracture+.18*x,z*fracture);
 }
 geometry.computeVertexNormals();
 }
 const foliageGeometry=new THREE.IcosahedronGeometry(1,0);
 const stone=new THREE.MeshStandardMaterial({roughness:1});
 applyAlpineSurface(THREE,stone);
 const shelfStone=new THREE.MeshStandardMaterial({roughness:1,defines:{NORTH_CLIFF_SHELF:1}});
 applyAlpineSurface(THREE,shelfStone);
 const plant=new THREE.MeshStandardMaterial({roughness:1,color:'#5b7337'});
 const rocks=[],plants=[],northShelves=[];
 let seed=61179;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let z=-95;z<95;z+=7){
  for(let x=926;x<954;x+=5){
   const px=x+(next()-.5)*4,pz=z+(next()-.5)*4;
   const y=eastForestGround(px,pz,height);
   if(y===null||y<24||y>142||(Math.abs(pz-eastTunnel.z)<10&&px<938&&y<54))continue;
   const span=2.4+next()*3.6;
   rocks.push([px+.65,y-1.1,pz,span,2.9+next()*4.8,2.6+next()*4.4,next()]);
   if(next()<.7)plants.push([px-.15,y+.54,pz+.6,span*.55,.46+next()*.62,1.3+next(),next()]);
  }
 }
 // Follow the visible terrain triangles so the shelves stay buried in the slope.
 for(let z=-238;z<=-69;z+=8){
  const seam=z*.09;
  for(const band of [0,1,2,3,4,5]){
   if(next()<.16)continue;
   const pz=z+(next()-.5)*6+band*1.5;
   const px=922+band*5.6+Math.sin(seam+band*.7)*2.8+(next()-.5)*4;
   const y=eastForestGround(px,pz,height);
   if(y===null||y<22)continue;
   const width=4.8+next()*7;
   northShelves.push([px+1.15,y-1.5,pz,2.4+next()*2.7,3.3+next()*5,width,(next()-.5)*.12]);
   if(next()<.42)plants.push([px-1.2,y-.65,pz+width*.44,1.7,.44+next()*.55,2.1,next()]);
  }
 }
 // Bake outcrop positions into the shared geometry for world-space rock shading.
 function batch(items,source,material,name){
  const positions=[],normals=[],uv=[];
  const geometry=source.index?source.toNonIndexed():source;
  const transform=new THREE.Object3D();
  for(const [x,y,z,sx,sy,sz,turn] of items){
   transform.position.set(x,y,z);
   transform.rotation.set(.14,turn*6.283,.28);
   transform.scale.set(sx,sy,sz);
   transform.updateMatrix();
   const part=geometry.clone().applyMatrix4(transform.matrix);
   for(const value of part.attributes.position.array)positions.push(value);
   for(const value of part.attributes.normal.array)normals.push(value);
   for(const value of part.attributes.uv.array)uv.push(value);
   part.dispose();
  }
  const joined=new THREE.BufferGeometry();
  joined.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  joined.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  joined.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const mesh=new THREE.Mesh(joined,material);
  mesh.name=name;
  mesh.receiveShadow=true;
  root.add(mesh);
 }
 batch(rocks,rockGeometry,stone,'East cliff rock ledges');
 batch(northShelves,shelfGeometry,shelfStone,'North approach fractured cliff shelves');
 root.userData.northCliffShelves=northShelves.length;
 batch(plants,foliageGeometry,plant,'East cliff ledge greenery');
 rockGeometry.dispose();
 shelfGeometry.dispose();
 foliageGeometry.dispose();
 root.userData.eastCliffLedges=rocks.length;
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
 if(wildernessHeight){
  addEastForest(root,wildernessHeight);
  addEastForestFloor(root,wildernessHeight);
  addGateRockLedges(root,wildernessHeight);
  dressEastGateReturn(root,wildernessHeight);
  addEastMountainTunnel(root,(x,z)=>eastForestGround(x,z,wildernessHeight,618)??.024);
 }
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
