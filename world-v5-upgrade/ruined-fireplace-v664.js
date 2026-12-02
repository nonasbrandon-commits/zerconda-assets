import * as T from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function createRuinedFireplace(){
 const root=new T.Group();
 root.name='Ruined cabin stone fireplace';
 const materials=new Map(),loader=new T.TextureLoader();
 let seed=97033;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const range=(min,max)=>min+(max-min)*random();
 function photo(name){
  const texture=loader.load(new URL('./assets/'+name,import.meta.url).href);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;
  return texture;
 }
 const granite=photo('alpine-granite-v155.png'),grain=photo('weathered-wood-v447.jpg'),oxide=photo('rusted-metal-v447.jpg');
 const surface=(color,map=null,bumpScale=.036)=>new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale,roughness:.94});
 const rocks=['#a6a095','#897f71','#7d7e70','#9a9789','#69695f'].map(c=>surface(c,granite));
 const bricks=['#986350','#7b4c3e','#ad725b','#705044'].map(c=>surface(c,granite,.024));
 const char=['#332c28','#44312b','#4e392f'].map(c=>surface(c,granite,.022));
 const mortar=surface('#4f4b44',granite),wood=surface('#b29270',grain,.033),rust=surface('#966747',oxide,.018);
 const moss=surface('#505a32',granite,.019),vine=surface('#504a34');
 const leaves=['#66783b','#879353','#435630'].map(c=>surface(c));
 for(const m of leaves)m.side=T.DoubleSide;
 const randomFrom=list=>list[Math.floor(random()*list.length)];
 function stamp(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz);
  const p=g.attributes.position,n=g.attributes.normal;
  if(m.map){
   const use=p.array.length/3,uv=[];
   const zoom=m===wood?.71:1.65;
   for(let i=0;i<use;i++){
    const side=Math.abs(n.getX(i))>.65,top=Math.abs(n.getY(i))>.65;
    const u=side?p.getZ(i):p.getX(i),v=top?p.getZ(i):p.getY(i);
    uv.push(u*zoom+.2,v*zoom+.3);
   }
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  g.translate(x,y,z);
  if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const draw=g.index?g.toNonIndexed():g;
  if(draw!==g)g.dispose();
  if(!materials.has(m))materials.set(m,[]);
  materials.get(m).push(draw);
 }
 function box(w,h,d,m,x,y,z,angle=0){
  stamp(new T.BoxGeometry(w,h,d),m,x,y,z,0,0,angle);
 }
 function chip(w,h,d,m,x,y,z,ry=0,rz=0){
  const points=[];
  for(const X of [-1,1])for(const Y of [-1,1])for(const Z of [-1,1]){
   points.push(new T.Vector3(X*w*range(.39,.54),Y*h*range(.39,.54),Z*d*range(.39,.54)));
   points.push(new T.Vector3(X*w*range(.18,.43),Y*h*range(.47,.54),Z*d*range(.47,.54)));
  }
  stamp(new ConvexGeometry(points),m,x,y,z,0,ry,rz);
 }
 function rod(a,b,r,m){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start);
  const geom=new T.CylinderGeometry(r*.93,r,v.length(),7);
  geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
  const p=start.add(end).multiplyScalar(.5);
  stamp(geom,m,p.x,p.y,p.z);
 }
 // A raised stone hearth surrounds a recessed, soot-darkened brick opening.
 box(2.40,.24,1.12,mortar,0,.116,.09);
 for(let row=0;row<2;row++)for(let i=0;i<7;i++){
  chip(.323,.148,.25,randomFrom(rocks),-1.02+i*.34,.092+row*.138,.57,0,range(-.03,.03));
 }
 for(let i=0;i<6;i++)chip(.415,.10,.64,randomFrom(rocks),-.985+i*.394,.258,.34);
 box(1.83,1.96,.18,mortar,0,1.17,-.39);
 for(let row=0;row<13;row++)for(let i=0;i<10;i++){
  const x=(i-4.5)*.174+(row%2?.075:0);
  if(Math.abs(x)>.86)continue;
  box(.167,.104,.042,randomFrom(char),x,.329+row*.108,-.282);
 }
 for(const side of [-1,1]){
  box(.43,1.72,.78,mortar,side*.945,1.095,-.067);
  for(let row=0;row<10;row++){
   const y=.35+row*.164;
   for(const x of [side*.825,side*1.05]){
    const weathered=(row+Math.round(x*10))%6===0;
    chip(.222,.155,.20,weathered?randomFrom(bricks):randomFrom(rocks),x,y,.379,range(-.045,.045),range(-.035,.035));
   }
   for(const z of [-.32,-.063,.193])chip(.204,.157,.25,randomFrom(rocks),side*1.16,y,z);
  }
  for(let row=0;row<8;row++)for(let col=0;col<4;col++){
   box(.035,.119,.145,randomFrom(char),side*.711,.327+row*.124,-.244+col*.152);
  }
 }
 const archSpring=1.16,innerX=.72,innerY=.525,outerX=.99,outerY=.765;
 function voussoir(theta,end){
  const verts=[];
  for(const z of [.24,.465])for(const angle of [theta,end]){
   verts.push(new T.Vector3(Math.cos(angle)*innerX,archSpring+Math.sin(angle)*innerY,z));
   verts.push(new T.Vector3(Math.cos(angle)*outerX,archSpring+Math.sin(angle)*outerY,z));
  }
  stamp(new ConvexGeometry(verts),randomFrom(rocks));
 }
 for(let i=0;i<14;i++)voussoir(i*Math.PI/14+.013,(i+1)*Math.PI/14-.013);
 // Opaque rubble backing above the arch closes the firebox without covering the recess.
 const surround=new T.Shape();
 surround.moveTo(-1.12,1.16);surround.lineTo(-1.12,2.03);
 surround.lineTo(1.12,2.03);surround.lineTo(1.12,1.16);surround.lineTo(.718,1.16);
 for(let i=1;i<=24;i++){
  const theta=i*Math.PI/24;
  surround.lineTo(.718*Math.cos(theta),archSpring+.522*Math.sin(theta));
 }
 surround.closePath();
 mortar.side=T.DoubleSide;
 stamp(new T.ShapeGeometry(surround),mortar,0,0,.235);
 chip(2.51,.223,.56,wood,0,2.02,.445,0,.008);
 for(const x of [-.93,.93]){
  chip(.139,.29,.25,wood,x,1.804,.435);
  rod([x,1.68,.37],[x,1.91,.65],.061,wood);
 }
 // Uneven chimney courses expose the original brick infill through eroded stone.
 for(let row=0;row<15;row++){
  const y=2.13+row*.154,t=row/14,half=1.055-.365*Math.min(1,t*1.5);
  const count=Math.ceil(half*2/.23),width=(2*half)/count;
  box(half*1.93,.153,.60,mortar,0,y,-.04);
  for(let i=0;i<count;i++){
   const x=-half+(i+.5)*width;
   for(const side of [-1,1]){
    const cut=Math.abs(x-(side===1?.24:-.22)+.12*Math.sin(row*.73))<.27&&row>=2&&row<=10;
    if(cut){
     box(width*.94,.070,.078,randomFrom(bricks),x,y-.039,side*.302);
     box(width*.94,.070,.077,randomFrom(bricks),x+(i%2?.008:-.008),y+.039,side*.302);
    }else if(row!==14||i!==1)chip(width*.98,.15,.168,randomFrom(rocks),x,y+range(-.009,.01),side*.353,range(-.09,.09),range(-.055,.05));
   }
  }
  for(const side of [-1,1])for(const z of [-.215,.043,.245]){
   if(row===14&&side===1&&z>.20)continue;
   chip(.18,.157,.23,randomFrom(rocks),side*half*.91,y,z);
  }
 }
 for(const x of [-.55,-.28,.11,.48])chip(.27,.15,.27,randomFrom(rocks),x,4.398+range(-.045,.05),.183);
 // A corroded log grate, loose chips and several rooted ivy runners.
 for(const x of [-.48,.48]){
  rod([x,.285,-.10],[x,.52,.225],.019,rust);
  rod([x,.287,.322],[x,.52,.225],.017,rust);
 }
 for(const y of [.45,.52])rod([-.55,y,.232],[.55,y,.232],.017,rust);
 for(let i=0;i<11;i++){
  const x=-.5+i*.10;
  rod([x,.394,-.182],[x,.462,.254],.012,rust);
  rod([x,.451,.243],[x,.596+range(-.035,.023),.247],.012,rust);
 }
 for(let i=0;i<106;i++){
  const side=i%2?-1:1,x=side*range(.89,1.49),z=range(-.29,.69);
  const h=range(.037,.19),y=h*.37+(Math.abs(x)<1.12?range(0,.10):0);
  chip(range(.06,.24),h,range(.055,.20),random()<.51?randomFrom(rocks):randomFrom(bricks),x,y,z,range(-3,3),range(-.32,.32));
 }
 for(let i=0;i<31;i++){
  const side=i%2?-1:1,x=side*range(.84,1.19),y=range(.33,1.69);
  chip(range(.046,.17),range(.025,.086),range(.009,.03),moss,x,y,.482,range(-.15,.15),range(-.2,.2));
 }
 function leaflet(x,y,z,angle,size,m){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.40,-.35,.06,.36,-.31,.07,0,-1,.035,0,-.41,.18],3));
  geo.setIndex([0,1,4,0,4,2,1,3,4,4,3,2]);geo.computeVertexNormals();geo.scale(size,size,size);
  stamp(geo,m,x,y,z,range(-.33,.33),range(-.55,.55),angle);
 }
 for(const side of [-1,1])for(let strand=0;strand<4;strand++){
  let prev=null;
  const length=side<0?range(30,48):range(17,35);
  for(let j=0;j<length;j++){
   const y=4.27-j*.066;
   const x=side*(.61+.29*(1-Math.min(1,(y-2.02)/2.25)))+(strand-1.5)*.043+.045*Math.sin(j*.58+strand);
   const z=.411+.038*Math.sin(j*.87+strand);
   if(prev)rod(prev,[x,y,z],.008,vine);
   prev=[x,y,z];
   leaflet(x+range(-.069,.064),y,z+.025,range(-.94,.94),range(.08,.155),randomFrom(leaves));
  }
 }
 for(const [material,geometries] of materials){
  const model=new T.Mesh(mergeGeometries(geometries),material);
  model.receiveShadow=true;
  root.add(model);
  geometries.forEach(g=>g.dispose());
 }
 return root;
}
