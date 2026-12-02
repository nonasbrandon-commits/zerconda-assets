import {addOrchardProduceVisitor} from './orchard-produce-visitor-v671.js';
import {addOrchardFarmer} from './orchard-farmer-v669.js';
import {createOrchardTractor} from './orchard-tractor-v658.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const site={x:-312.5,z:-600};
export const orchardGround={west:site.x-38,east:site.x+38,north:-633,south:-568};
export const orchardClearing=(x,z,margin=0)=>Math.abs(x-site.x)<40+margin&&z>-634-margin&&z<-568+margin;

export function createOrchardFarm(world){
 const farm=new T.Group();
 farm.name='Zerconda Orchard Farm';
 farm.userData.customInterior=true;
 farm.position.set(site.x,.02,site.z);
 world.add(farm);
 const batches=new Map(), instances=new Map();
 let seed=42370;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const span=(min,max)=>min+(max-min)*random();
 function finish(color,roughness=.86,metalness=0){
  return new T.MeshStandardMaterial({color,roughness,metalness});
 }
 function texture(base,shades,mode){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  for(let i=0;i<8500;i++){
   ctx.fillStyle=shades[i%shades.length];
   const x=span(0,256),y=span(0,256);
   if(mode==='wood')ctx.fillRect(x,y,span(1,3),span(5,64));
   else {
    ctx.beginPath();ctx.ellipse(x,y,span(.45,mode==='gravel'?3.1:2),span(.38,1.8),span(0,Math.PI),0,Math.PI*2);ctx.fill();
   }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  map.userData.preserveDetail=true;
  return map;
 }
 function mapped(base,shades,mode,roughness){
  const material=finish('white',roughness);material.map=texture(base,shades,mode);return material;
 }
 const turf=mapped('#515e31',['#697a43','#465633','#76804b','#5d6b39'],'soil',1);
 const path=mapped('#b5a28a',['#a38e73','#c2b29b','#8e7c64','#d1bd9e','#998772'],'gravel',.95);
 const dirt=mapped('#554133',['#65503a','#42332a','#78614a','#4b3b2e'],'soil',1);
 const oak=mapped('#7e5536',['#8f6541','#5c3b28','#795135','#a2754a'],'wood',.85);
 const red=mapped('#933e31',['#aa4e3b','#84352d','#ac5441','#782f26'],'wood',.81);
 const bark=mapped('#68503b',['#795e42','#483324','#835d3f'],'wood',1);
 const cream=finish('#dfd8c0'),steel=finish('#56616c',.44,.48),zinc=finish('#8b9290',.48,.62);
 const black=finish('#263033',.7,.21),stone=finish('#8b8170',.95),mortar=finish('#554a40');
 const lamp=new T.MeshBasicMaterial({color:'#ffd79b',toneMapped:false});
 const apple=finish('#b52723',.39),plum=finish('#65356d',.56),grape=finish('#53346b',.46);
 const corn=finish('#d2ad37',.54),potato=finish('#aa8151',.83);
 const fruitShape=new T.SphereGeometry(1,10,7), twig=new T.CylinderGeometry(.65,1,1,7);
 const leafShape=new T.BufferGeometry();
 leafShape.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.21,.075,.38,0,.14,.5,.21,.075,.38,-.15,.058,.73,.15,.058,.73,0,-.05,1],3));
 leafShape.setIndex([0,2,1,0,3,2,1,2,4,2,3,5,2,5,4,4,5,6]);leafShape.computeVertexNormals();
 const leaves=finish('#ffffff');leaves.side=T.DoubleSide;
 const transform=new T.Object3D();
 function plantPart(geometry,material,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,color=null){
  let group=instances.get(material);
  if(!group){group={geometry,placements:[]};instances.set(material,group);}
  transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(sx,sy,sz);transform.updateMatrix();
  group.placements.push({matrix:transform.matrix.clone(),color});
 }
 function stamp(geometry,material,x,y,z,rx=0,ry=0,rz=0){
  geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const buffer=geometry.index?geometry.toNonIndexed():geometry;
  if(buffer!==geometry)geometry.dispose();
  if(!batches.has(material))batches.set(material,[]);
  batches.get(material).push(buffer);
 }
 function box(w,h,d,x,y,z,material,rx=0,ry=0,rz=0){
  stamp(new T.BoxGeometry(w,h,d),material,x,y,z,rx,ry,rz);
 }
 function cylinder(rt,rb,h,x,y,z,material,segments=12){
  stamp(new T.CylinderGeometry(rt,rb,h,segments),material,x,y,z);
 }
 function beam(a,b,width,depth,material){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),vector=end.clone().sub(start);
  const geo=new T.BoxGeometry(width,vector.length(),depth);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize()));
  const middle=start.add(end).multiplyScalar(.5);
  stamp(geo,material,middle.x,middle.y,middle.z);
 }
 const paving=[];
 function ground(x,z,w,d,material){
  paving.push({west:x-w/2,east:x+w/2,north:z-d/2,south:z+d/2,material});
 }
 function finishGround(){
  const xs=[...new Set(paving.flatMap(rect=>[rect.west,rect.east]))].sort((a,b)=>a-b);
  const zs=[...new Set(paving.flatMap(rect=>[rect.north,rect.south]))].sort((a,b)=>a-b);
  for(let column=0;column<xs.length-1;column++)for(let row=0;row<zs.length-1;row++){
   const w=xs[column+1]-xs[column],d=zs[row+1]-zs[row];
   const x=xs[column]+w/2,z=zs[row]+d/2;
   const tile=paving.findLast(rect=>x>rect.west&&x<rect.east&&z>rect.north&&z<rect.south);
   if(!tile)continue;
   const shape=new T.PlaneGeometry(w,d);
   const uv=shape.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*w)/4,(z+(uv.getY(i)-.5)*d)/4);
   stamp(shape,tile.material,x,.004,z,-Math.PI/2);
  }
 }
 function collide(name,x,z,w,d,h){
  const solid=new T.Group();solid.name=name;solid.position.set(x,0,z);
  solid.userData.playerCollider={shape:'box',halfX:w/2,halfZ:d/2,minY:0,maxY:h};
  farm.add(solid);
 }
 function fence(x1,z1,x2,z2){
  const d=Math.hypot(x2-x1,z2-z1),steps=Math.ceil(d/3);
  for(let i=0;i<=steps;i++){
   const p=i/steps,x=T.MathUtils.lerp(x1,x2,p),z=T.MathUtils.lerp(z1,z2,p);
   box(.18,1.09,.18,x,.545,z,oak);
   box(.208,.055,.208,x,1.11,z,oak);
  }
  for(const h of [.36,.74])beam([x1,h,z1],[x2,h,z2],.105,.105,oak);
  collide('Orchard rail fence',(x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)+.17,Math.abs(z2-z1)+.17,1.13);
 }
 function sign(title,x,y,z,w,h,subtitle=null){
  box(w+.13,h+.13,.15,x,y,z-.07,oak);
  const c=document.createElement('canvas');c.width=1024;c.height=subtitle?300:200;
  const ctx=c.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,c.height);
  gradient.addColorStop(0,'#553727');gradient.addColorStop(1,'#322318');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#b59160';ctx.lineWidth=5;ctx.strokeRect(17,17,c.width-34,c.height-34);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fbf0d4';
  ctx.font=subtitle?'bold 83px Georgia':'bold 103px Georgia';
  ctx.fillText(title,512,subtitle?101:102,947);
  if(subtitle){ctx.font='bold 109px Georgia';ctx.fillText(subtitle,512,203,947);}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.userData.preserveDetail=true;map.userData.readableSign=true;
  stamp(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z+.009);
 }
 function lantern(x,y,z){
  box(.25,.34,.25,x,y,z,lamp);
  for(const dx of [-.129,.129])for(const dz of [-.129,.129])box(.024,.36,.024,x+dx,y,z+dz,black);
  box(.32,.058,.32,x,y-.19,z,black);
  cylinder(.067,.25,.17,x,y+.258,z,black,4);
 }
 function column(x,z){
  box(.87,1.53,.87,x,.766,z,mortar);
  for(let row=0;row<6;row++){
   for(let i=0;i<3;i++){
    const d=i*.27-.27+span(-.022,.022),y=.13+row*.247;
    for(const side of [-1,1]){
     box(.244,.213,.09,x+d,y,z+side*.441,stone,0,0,span(-.04,.04));
     box(.09,.213,.244,x+side*.441,y,z+d,stone);
    }
   }
  }
  box(1.00,.13,.98,x,1.55,z,stone);box(.31,2.0,.33,x,2.54,z,oak);
  lantern(x,2.22,z+.27);collide('Stone gate pier',x,z,.92,.92,3.6);
 }
 const south=29.5,north=-33,west=-38,east=38;
 ground(0,-.5,76,65,turf);
 const borderWalk=3,midZ=(south+north)/2;
 for(const x of [west+borderWalk/2,east-borderWalk/2]){
  ground(x,midZ,borderWalk,south-north,path);
 }
 ground(0,north+borderWalk/2,east-west,borderWalk,path);
 ground(0,south-borderWalk/2,east-west,borderWalk,path);
 ground(0,17.8,5.5,28.4,path);
 ground(0,-9.2,5.5,25.6,path);
 const crossPathZ=3,crossPathDepth=3.4;
 ground(0,crossPathZ,east-west,crossPathDepth,path);
 const barnPathZ=-13.65,barnPathDepth=3.15;
 ground(0,barnPathZ,east-west,barnPathDepth,path);
 const yardWest=-11,yardEast=12,yardNorth=-30,yardSouth=barnPathZ+barnPathDepth/2;
 ground((yardWest+yardEast)/2,(yardNorth+yardSouth)/2,yardEast-yardWest,yardSouth-yardNorth,path);
 ground(0,9.5,18.1,12,path);
 const connectorStart=crossPathZ-crossPathDepth/2,connectorEnd=south;
 for(const x of [-10.5,10.5]){
  ground(x,(connectorStart+connectorEnd)/2,3,connectorEnd-connectorStart,path);
 }
 // Gravel meets the existing sidewalk at the road edge.
 fence(west,south,-3.6,south);fence(3.6,south,east,south);
 fence(west,north,east,north);fence(west,north,west,south);fence(east,north,east,south);
 for(const x of [-3.5,3.5])column(x,south);
 beam([-4,3.54,south],[0,4.48,south],.30,.29,oak);
 beam([0,4.48,south],[4,3.54,south],.30,.29,oak);
 for(const side of [-1,1])beam([side*3.5,2.59,south],[side*2.55,3.56,south],.14,.15,oak);
 sign('Zerconda',0,3.69,south+.19,5.25,1.22,'Orchard Farm');

 function plot(name,x0,x1,z0,z1){
  ground((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,dirt);
  fence(x0,z0,x1,z0);fence(x0,z0,x0,z1);fence(x1,z0,x1,z1);
  const mid=(x0+x1)/2;
  fence(x0,z1,mid-2.05,z1);fence(mid+2.05,z1,x1,z1);
  const signX=mid+3.4;
  sign(name,signX,1.02,z1+.155,2.45,.56);
 }
 plot('Apples',-35,-11,-30,-16);
 plot('Plums',-35,-12,-10,1);
 plot('Potatoes',-35,-12,7,26.5);
 plot('Corn',12,35,-30,1);
 plot('Grapes',12,35,6,26.5);

 const greens=[0x517435,0x6b853d,0x7c9747,0x416633,0x879b4e].map(c=>new T.Color(c));
 const leaf=(x,y,z,w,l,heading,tilt=0,roll=0,index=0)=>plantPart(leafShape,leaves,x,y,z,w,1,l,tilt,heading,roll,greens[index%greens.length]);
 function fruit(material,x,y,z,w,h=w,d=w){
  plantPart(fruitShape,material,x,y,z,w,h,d,0,span(-Math.PI,Math.PI));
 }
 function branch(x,y,z,tx,ty,tz,r){
  const start=new T.Vector3(x,y,z),end=new T.Vector3(tx,ty,tz),v=end.clone().sub(start);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()),rot=new T.Euler().setFromQuaternion(q);
  plantPart(twig,bark,(x+tx)/2,(y+ty)/2,(z+tz)/2,r,v.length(),r,rot.x,rot.y,rot.z);
 }
 function orchardTree(x,z,kind){
  const scale=span(.82,1.02),height=kind===apple?3.6:3.15;
  branch(x,0,z,x+.06,2.37*scale,z-.03,.14*scale);
  for(let n=0;n<8;n++){
   const theta=n*2.399,reach=n===0?.18:span(.63,1.26);
   const tx=x+Math.cos(theta)*reach,tz=z+Math.sin(theta)*reach,ty=(height-span(.18,.86))*scale;
   branch(x,(1.12+n%3*.22)*scale,z,tx,ty-.23,tz,.067*scale);
   for(let j=0;j<92;j++){
    const angle=span(0,Math.PI*2),radius=Math.sqrt(random())*.81*scale;
    const px=tx+Math.cos(angle)*radius,pz=tz+Math.sin(angle)*radius;
    leaf(px,ty+span(-.5,.5)*scale,pz,span(.23,.47),span(.23,.47),span(0,Math.PI*2),span(-.80,.65),span(-.7,.7),j+n);
   }
   for(let j=0;j<6;j++){
    const angle=span(0,Math.PI*2),r=span(.42,.84)*scale;
    const px=tx+r*Math.cos(angle),pz=tz+r*Math.sin(angle);
    const y=ty+span(-.52,.25)*scale;
    if(kind===apple){
     fruit(kind,px,y,pz,.085,.077,.083);
     branch(px,y+.06,pz,px+.008,y+.113,pz,.008);
    }else fruit(kind,px,y,pz,.053,.065,.050);
   }
  }
  collide('Orchard tree trunk',x,z,.37,.37,2.4);
 }
 for(const z of [-27,-22.5,-18.5])for(const x of [-32.5,-27.8,-23,-18.3,-13.6])orchardTree(x,z,apple);
 for(const z of [-7.3,-2.0])for(const x of [-32.1,-27,-21.9,-16.6])orchardTree(x,z,plum);
 for(let line=0;line<5;line++){
  const z=9+line*3.8;
  box(20.5,.045,.95,-23.8,.026,z,dirt);
  for(let x=-33.25;x<-13;x+=1.45){
   for(let i=0;i<15;i++)leaf(x+span(-.23,.23),span(.13,.31),z+span(-.18,.18),span(.41,.64),span(.39,.61),i*2.399,span(-.40,.40),span(-.4,.4),i);
   for(let i=0;i<2;i++)fruit(potato,x+span(-.25,.25),.067,z+span(.31,.47),span(.060,.092),.050,.063);
  }
 }
 const stalk=finish('#638044');
 for(let line=0;line<8;line++){
  const x=13.8+line*2.77;
  for(let z=-28.2;z<-.3;z+=1.17){
   const h=span(1.43,2.04);
   plantPart(twig,stalk,x,h/2,z,.032,h,.032,0,0,span(-.05,.05));
   for(let i=0;i<7;i++)leaf(x,h*(.21+i*.091),z,.46,span(.55,.79),i*2.399,span(-.52,-.21),span(-.21,.21),i);
   fruit(corn,x+.046,h*.63,z,.046,.145,.045);
   for(let i=0;i<4;i++)plantPart(twig,corn,x+(i-1.5)*.025,h+.095,z,.012,.22,.012,0,0,(i-1.5)*.25);
  }
 }
 for(const z of [8.8,13.2,17.6,22]){
  for(let x=13.6;x<35;x+=3.38)box(.133,1.84,.143,x,.92,z,oak);
  for(const y of [1.12,1.63])box(20.45,.023,.028,24,y,z,zinc);
  for(let x=14;x<34.7;x+=1.02){
   branch(x,0,z,x+.1,1.55,z,.049);
   branch(x-.32,1.51,z,x+.64,1.66,z,.032);
   for(let i=0;i<24;i++)leaf(x+span(-.46,.46),span(1.43,1.77),z+span(-.25,.25),span(.24,.40),span(.24,.44),i*2.399,span(-.55,.42),span(-.6,.6),i);
   for(let k=0;k<2;k++){
    const gx=x+(k-.5)*.49,gz=z+(k===0?-.29:.31);
    for(let j=0;j<12;j++)fruit(grape,gx+Math.cos(j*2.399)*(.105-j*.005),1.42-j*.024,gz+Math.sin(j*2.399)*(.105-j*.005),.043);
   }
  }
 }
 function roof(x,z,w,d,eave,rise){
  const half=w/2,angle=Math.atan2(rise,half);
  for(const side of [-1,1]){
   box(Math.hypot(half,rise)+.16,.12,d,x+side*half/2,eave+rise/2,z,steel,0,0,-side*angle);
   for(let i=0;i<=13;i++){
    const p=i/13;
    box(.032,.035,d+.036,x+side*half*p,eave+rise*(1-p)+.079,z,zinc);
   }
  }
  box(.14,.12,d+.12,x,eave+rise+.08,z,zinc);
 }
 const barnZ=-25,barnFront=-20.04,openingHalf=1.74;
 const roofHalf=6.38,roofEave=4.28,roofRise=2.91;
 const roofLine=x=>roofEave+roofRise*(1-Math.abs(x)/roofHalf);
 const wallDepth=.21;
 ground(0,barnZ,11.80,9.92,stone);
 box(11.83,4.32,wallDepth,0,2.16,-29.86,red);
 for(const side of [-1,1]){
  box(wallDepth,4.32,9.81,side*5.805,2.16,barnZ,red);
  const width=5.915-openingHalf;
  box(width,4.32,wallDepth,side*(openingHalf+width/2),2.16,barnFront,red);
  collide('Barn side wall',side*5.805,barnZ,.28,9.81,4.32);
  collide('Barn front wall',side*(openingHalf+width/2),barnFront,width,.25,4.32);
 }
 box(2*openingHalf,1.33,wallDepth,0,3.655,barnFront,red);
 collide('Barn back wall',0,-29.86,11.83,.25,4.32);
 box(3.49,.006,.31,0,.007,barnFront,stone);
 const barnDoors=[];
 const doorZ=-19.79,doorWidth=1.74;
 const track=finish('#303638',.38,.58);
 box(7.14,.09,.09,0,3.025,doorZ+.039,track);
 for(const x of [-3.47,-2.38,-1.18,0,1.18,2.38,3.47])box(.105,.15,.087,x,3.023,doorZ-.038,track);
 for(const side of [-1,1]){
  const end=5.93,gable=new T.Shape();
  gable.moveTo(-end,4.12);gable.lineTo(end,4.12);
  gable.lineTo(end,roofLine(end));gable.lineTo(0,roofLine(0));gable.lineTo(-end,roofLine(end));
  gable.closePath();
  const gableMaterial=finish('#943b30');gableMaterial.side=T.DoubleSide;
  stamp(new T.ShapeGeometry(gable),gableMaterial,0,0,barnZ+side*4.923);
  for(let i=-13;i<=13;i++){
   const x=i*.435;
   if(side<0||Math.abs(x)>=openingHalf)box(.045,4.08,.041,x,2.23,barnZ+side*4.948,red);
   else box(.045,1.27,.041,x,3.65,barnZ+side*4.948,red);
   const cap=roofLine(x)-4.28-.035;
   box(.04,cap,.039,x,4.28+cap/2,barnZ+side*4.953,red);
  }
  for(let z=barnZ-4.6;z<barnZ+4.8;z+=.445)box(.038,4.08,.046,side*5.93,2.23,z,red);
  for(const z of [barnZ-4.98,barnZ+4.98])box(.15,4.28,.13,side*5.92,2.2,z,cream);
  box(.145,2.84,.104,side*1.76,1.55,-19.965,cream);
  const leaf=new T.Group();
  leaf.name=side<0?'Left sliding barn door':'Right sliding barn door';
  leaf.userData.dynamicScenery=true;
  leaf.position.set(side*doorWidth/2,0,doorZ);
  farm.add(leaf);barnDoors.push({leaf,side});
  function part(w,h,d,x,y,z,material,angle=0){
   const object=new T.Mesh(new T.BoxGeometry(w,h,d),material);
   object.position.set(x,y,z);object.rotation.z=angle;
   object.castShadow=object.receiveShadow=true;
   leaf.add(object);
  }
  part(doorWidth-.012,2.83,.09,0,1.435,0,red);
  for(const x of [-.798,.798])part(.10,2.79,.06,x,1.435,.053,cream);
  for(const y of [.083,1.445,2.785])part(1.65,.104,.069,0,y,.054,cream);
  for(const brace of [-1,1])part(Math.hypot(1.56,2.52),.083,.061,0,1.44,.059,cream,brace*Math.atan2(2.52,1.56));
  part(.055,.29,.072,-side*.72,1.46,.095,black);
  for(const x of [-.57,.57]){
   part(.082,.244,.072,x,2.88,.061,track);
   const wheel=new T.Mesh(new T.CylinderGeometry(.058,.058,.041,12),track);
   wheel.rotation.x=Math.PI/2;wheel.position.set(x,3.017,.089);leaf.add(wheel);
  }
  lantern(side*4.95,2.22,-19.86);
 }
 box(3.65,.15,.13,0,2.96,-19.94,cream);
 // The return overlaps the leaf tops in silhouette while clearing the sliding track.
 box(3.64,.27,.24,0,2.90,-20.02,oak);
 for(const side of [-1,1])box(.113,2.79,.23,side*1.76,1.39,-20.05,oak);
 function barnWindow(x,y,z){
  box(1.09,1.02,.072,x,y,z,cream);
  box(.87,.80,.085,x,y,z+.016,black);
  box(.075,.79,.10,x,y,z+.032,cream);
  box(.89,.073,.10,x,y,z+.032,cream);
  box(1.18,.09,.16,x,y-.51,z+.023,cream);
 }
 barnWindow(0,4.91,-19.98);
 barnWindow(-3.95,1.92,-20.04);
 barnWindow(3.95,1.92,-20.04);
 roof(0,barnZ,roofHalf*2,10.67,roofEave,roofRise);
 box(1.35,.96,1.55,0,7.35,-25,red);
 for(let i=0;i<4;i++)box(.89,.067,.025,0,7.17+i*.12,-24.215,black);
 roof(0,-25,1.72,1.95,7.84,.48);
 for(const x of [-5.47,5.47]){
  for(const z of [-28.5,-25.15,-21.8]){
   box(.19,4.29,.20,x,2.145,z,oak);
   beam([x,3.28,z],[x*.78,4.08,z],.13,.15,oak);
  }
 }
 for(const z of [-28.5,-25.15,-21.8])box(11.2,.18,.22,0,4.13,z,oak);
 for(const z of [-25.15,-21.8]){
  box(.18,.052,.17,0,4.024,z,black);
  cylinder(.024,.024,.139,0,3.948,z,black,12);
  lantern(0,3.595,z);
 }
 const barnFill=new T.PointLight('#ffdfb4',23,13,2);
 barnFill.position.set(0,3.42,-25);farm.add(barnFill);
 farm.userData.updateDoors=(dt,player)=>{
  const x=player.x-site.x,z=player.z-site.z;
  const near=Math.abs(x)<2.35&&Math.abs(z-doorZ)<3.7;
  for(const {leaf,side} of barnDoors){
   const target=side*(doorWidth/2+(near?doorWidth+.014:0));
   leaf.position.x=T.MathUtils.damp(leaf.position.x,target,8,dt);
  }
 };
 farm.userData.doorBlocks=(x,z)=>Math.abs(z-site.z-doorZ)<.31&&barnDoors.some(({leaf})=>
  Math.abs(x-site.x-leaf.position.x)<doorWidth/2+.19);


 const siloX=-8.3,siloZ=-27.1;
 cylinder(1.52,1.60,.20,siloX,.10,siloZ,stone,26);
 cylinder(1.40,1.40,5.87,siloX,3.11,siloZ,zinc,32);
 stamp(new T.SphereGeometry(1.42,32,12,0,Math.PI*2,0,Math.PI/2),steel,siloX,6.045,siloZ);
 for(let y=.55;y<6.05;y+=.54)stamp(new T.TorusGeometry(1.407,.023,6,32),steel,siloX,y,siloZ,Math.PI/2);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  box(.026,5.81,.028,siloX+Math.cos(a)*1.409,3.12,siloZ+Math.sin(a)*1.409,steel);
 }
 box(.55,.73,.07,siloX,.62,siloZ+1.419,black);
 for(const x of [siloX+.63,siloX+1.00])box(.039,5.82,.041,x,3.04,siloZ+1.24,steel);
 for(let y=.34;y<6;y+=.27)box(.39,.04,.03,siloX+.815,y,siloZ+1.25,steel);
 collide('Grain silo',siloX,siloZ,2.9,2.9,7.5);

 const millX=8.4,millZ=-26;
 for(const dx of [-1,1])for(const dz of [-1,1]){
  beam([millX+dx*.99,0,millZ+dz*.99],[millX+dx*.22,6.24,millZ+dz*.22],.094,.094,steel);
  for(let j=0;j<4;j++){
   const y=j*1.5,a=.99-j*.176,b=a-.176;
   beam([millX+dx*a,y,millZ+dz*a],[millX-dx*b,y+1.5,millZ+dz*b],.044,.044,zinc);
   beam([millX+dx*b,y+1.5,millZ+dz*b],[millX-dx*b,y+1.5,millZ+dz*b],.052,.052,steel);
  }
 }
 const rotor=new T.Group();rotor.name='Windpump rotor';rotor.position.set(millX,6.62,millZ+.53);
 rotor.userData.dynamicScenery=true;farm.add(rotor);
 let windTime=0;
 farm.userData.updateWind=dt=>{
  windTime+=Math.min(.1,Math.max(0,dt));
  const turn=.46*windTime+.14*Math.sin(.6*windTime)+.085*Math.sin(1.37*windTime);
  rotor.rotation.z=-(turn%(2*Math.PI));
 };
 for(let i=0;i<15;i++){
  const vane=new T.Mesh(new T.BoxGeometry(.207,.74,.05),i===0?red:zinc);
  const angle=i*Math.PI*2/15;
  vane.position.set(-Math.sin(angle)*1.05,Math.cos(angle)*1.05,0);
  vane.rotation.set(.17,0,angle+.21);rotor.add(vane);
 }
 const rim=new T.Mesh(new T.TorusGeometry(.91,.02,5,48),steel);rotor.add(rim);
 cylinder(.19,.20,.56,millX,6.5,millZ,steel);
 stamp(new T.CylinderGeometry(.20,.20,.22,12),steel,millX,6.62,millZ+.48,Math.PI/2);
 collide('Windpump tower',millX,millZ,2.15,2.15,6.3);

 // The equipment bay and compact tractor sit off the gravel walkway.
 const shedX=9.1,shedZ=-17.9;
 for(const dx of [-1.42,1.42])for(const dz of [-1.17,1.17]){
  box(.135,2.15,.135,shedX+dx,1.08,shedZ+dz,oak);
  beam([shedX+dx,1.8,shedZ+dz],[shedX+dx*.70,2.15,shedZ+dz],.087,.086,oak);
 }
 box(2.93,1.95,.08,shedX,1.01,shedZ-1.13,oak);
 roof(shedX,shedZ,3.34,2.76,2.16,.62);
 const hay=mapped('#9e793f',['#c6a058','#8b6a37','#b48946','#ac8840'],'wood',.96);
 for(const [x,y] of [[8.6,.24],[9.55,.24],[9.03,.73]]){
  box(.85,.47,.63,x,y,shedZ-.33,hay);
  for(const dx of [-.22,.22])box(.018,.473,.638,x+dx,y,shedZ-.33,oak);
 }
 collide('Hay shed',shedX,shedZ,2.9,2.33,2.2);
 const tx=-7.2,tz=-16.9;
 const tractor=createOrchardTractor();
 tractor.position.set(tx,.004,tz);
 farm.add(tractor);
 collide('Parked orchard tractor',tx,tz,1.82,3.1,2.42);

 function crate(x,y,z,w,h,d){
  box(w,.084,d,x,y+.042,z,oak);
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const level=y+.086+(i+.5)*(h-.086)/3;
    box(w,.88*(h-.086)/3,.065,x,level,z+side*(d/2-.032),oak);
    box(.059,.88*(h-.086)/3,d-.11,x+side*(w/2-.03),level,z,oak);
   }
   for(const end of [-1,1])box(.073,h+.024,.077,x+side*(w/2-.054),y+h/2,z+end*(d/2-.04),oak);
  }
 }
 for(const x of [-4.44,4.44]){
  for(const z of [-28.0,-26.6,-25.2])crate(x,0,z,1.05,.68,1.05);
  crate(x,.68,-28,.96,.55,.92);
  collide('Barn storage crates',x,-26.6,1.06,3.9,1.24);
 }
 const stallZ=9.4;
 for(const x of [-3.46,3.46])for(const z of [7.83,10.92]){
  box(.19,2.83,.19,x,1.46,z,oak);
  beam([x,2.59,z],[x*.78,2.99,z],.11,.13,oak);
 }
 box(7.06,.125,.18,0,2.94,11.01,oak);
 box(7.06,.125,.18,0,2.94,7.74,oak);
 // Rotate the produce canopy so its ridge runs along the display.
 for(const side of [-1,1]){
  box(7.77,.115,2.2,0,3.33,stallZ+side*.96,steel,side*.295);
  for(let i=0;i<16;i++)box(.027,.042,2.2,-3.68+i*.49,3.405,stallZ+side*.96,zinc,side*.295);
 }
 box(7.87,.085,.125,0,3.68,stallZ,zinc);
 for(const x of [-2.6,2.6])lantern(x,2.68,11.0);
 sign('Farm Produce',0,2.36,11.04,2.72,.46);
 box(7.04,.75,1.38,0,.42,10.11,oak);
 for(let i=0;i<5;i++){
  const x=-2.78+i*1.39;
  crate(x,.83,10.24,1.31,.40,1.22);
  for(let j=0;j<45;j++){
   const produce=[apple,potato,corn,plum,grape][i];
   fruit(produce,x+span(-.54,.54),span(1.12,1.29),10.24+span(-.48,.48),span(.065,.10),produce===corn?.17:.075,.078);
  }
 }
 collide('Produce counter',0,10.15,7.1,1.45,1.35);
 function barrel(x,z){
  stamp(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.31,0),new T.Vector2(.37,.37),new T.Vector2(.31,.76),new T.Vector2(0,.76)],20),oak,x,0,z);
  for(const y of [.12,.62])stamp(new T.TorusGeometry(.338,.023,6,24),steel,x,y,z,Math.PI/2);
  collide('Wooden barrel',x,z,.73,.73,.79);
 }
 for(const x of [-3.95,3.95])barrel(x,11.02);
 for(const [x,z] of [[-8.4,-20.4],[7.8,-19.5],[7.4,-20.2]]){
  crate(x,0,z,.66,.53,.64);crate(x,.55,z,.61,.47,.57);
  collide('Produce crates',x,z,.67,.65,1.04);
 }
 const seats=[];
 for(const x of [-5.85,5.85]){
  for(let i=0;i<5;i++)box(2.63,.055,.083,x,.49,20.38+i*.086,oak);
  for(let i=0;i<3;i++)box(2.63,.082,.047,x,.72+i*.105,20.78,oak);
  for(const side of [-1,1]){
   box(.066,.49,.42,x+side*1.0,.245,20.55,black);
   box(.061,.66,.073,x+side*1.0,.68,20.80,black);
  }
  collide('Orchard bench',x,20.6,2.64,.53,1.0);
  for(const offset of [-.58,.58]){
   seats.push({x:site.x+x+offset,z:site.z+20.55,sitHeight:farm.position.y+.5175,facing:Math.PI,kind:'orchard bench'});
  }
  box(.11,2.13,.11,x+Math.sign(x)*2,1.07,19.2,black);
  lantern(x+Math.sign(x)*2,2.30,19.2);
 }
 const flowers=[finish('#a84e73'),finish('#d5aa3e'),finish('#9c719c')];
 for(const [x,z] of [[-4.43,30.13],[4.43,30.13],[-3.76,-19.75],[3.76,-19.75],[-4.4,8.2],[4.4,8.2]]){
  cylinder(.29,.19,.33,x,.166,z,oak,16);
  for(let i=0;i<24;i++){
   const angle=span(0,Math.PI*2),r=span(.02,.25);
   leaf(x,.26,z,.18,.27,angle,-.69,0,i);
   fruit(flowers[i%3],x+Math.cos(angle)*r,span(.38,.55),z+Math.sin(angle)*r,.04,.035,.042);
  }
 }

 finishGround();
 for(const [material,geometries] of batches){
  const model=new T.Mesh(mergeGeometries(geometries),material);
  model.receiveShadow=true;
  model.castShadow=!material.isMeshBasicMaterial&&![path,turf,dirt].includes(material);
  farm.add(model);geometries.forEach(geometry=>geometry.dispose());
 }
 for(const [material,{geometry,placements}] of instances){
  const model=new T.InstancedMesh(geometry,material,placements.length);
  placements.forEach(({matrix,color},i)=>{model.setMatrixAt(i,matrix);if(color)model.setColorAt(i,color);});
  model.receiveShadow=true;model.castShadow=material===bark||material===leaves;
  model.computeBoundingSphere();farm.add(model);
 }
 farm.userData.nearestSeat=(x,z)=>{
  let nearest=null,limit=2.1;
  for(const seat of seats){
   const distance=Math.hypot(x-seat.x,z-seat.z);
   if(distance<limit){nearest=seat;limit=distance;}
  }
  return nearest;
 };
 farm.userData.updateFarmer=addOrchardFarmer(farm);
 farm.userData.updateVisitor=addOrchardProduceVisitor(farm).userData.updateIdle;
 farm.userData.harvest=['Apples','Potatoes','Corn','Plums','Grapes'];
 return farm;
}
