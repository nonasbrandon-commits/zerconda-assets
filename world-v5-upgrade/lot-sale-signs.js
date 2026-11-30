import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

let parts;
function makeParts(){
 const byMaterial=new Map();
 function add(geometry,material,x,y,z,rx=0,ry=0,rz=0){
  geometry.rotateX(rx);geometry.rotateY(ry);geometry.rotateZ(rz);geometry.translate(x,y,z);
  const list=byMaterial.get(material)||[];list.push(geometry);byMaterial.set(material,list);
 }
 const standard=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const white=standard('#e8e3d3',.53),panel=standard('#d6cdb8',.68),metal=standard('#181c20',.38,.62),silver=standard('#bebdc0',.41,.57);
 const glow=new T.MeshBasicMaterial({color:'#ffe4a2',toneMapped:false});
 const soil=standard('#382a20',.99),leafA=standard('#83a539'),leafB=standard('#b9ad42'),leafC=standard('#b9532c');
 const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(r1,r2,h,m,x,y,z,n=12)=>add(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
 const torus=(radius,tube,m,x,y,z,rx=0,ry=0)=>add(new T.TorusGeometry(radius,tube,6,18),m,x,y,z,rx,ry);
 const stoneShades=['#5c5e60','#6d6863','#78736d','#89857e'].map(shade=>standard(shade));
 box(.57,.62,.57,stoneShades[0],0,.31,0);
 for(let row=0;row<5;row++)for(const side of [-1,1])for(let i=0;i<2;i++){
  const y=.067+row*.12,offset=(i-.5)*.285+(row%2?.025:-.025),m=stoneShades[(row*3+i+(side>0?1:0))%4];
  box(.264,.106,.035,m,offset,y,side*.285);
  box(.035,.106,.264,m,side*.285,y,offset);
 }
 box(.66,.11,.66,white,0,.65,0);box(.54,.075,.54,panel,0,.739,0);
 box(.43,1.96,.43,white,0,1.72,0);
 for(const side of [-1,1]){
  box(.29,1.23,.017,panel,0,1.49,side*.218);
  box(.017,1.23,.29,panel,side*.218,1.49,0);
 }
 for(const [y,w,h] of [[2.20,.52,.10],[2.66,.54,.072],[2.74,.62,.091],[2.82,.67,.07]])box(w,h,w,white,0,y,0);
 add(new T.ConeGeometry(.475,.20,4),white,0,2.95,0,0,Math.PI/4);
 box(2.55,.20,.32,white,1.12,2.42,0);
 box(2.48,.035,.29,panel,1.13,2.308,0);
 for(const x of [.60,1.99]){
  torus(.060,.013,metal,x,2.259,0);
  torus(.05,.013,silver,x,2.185,0,0,Math.PI/2);
  for(const side of [-1,1]){
   const z=side*.20;
   torus(.09,.017,metal,x,2.67,z,0,Math.PI/2);
   cyl(.055,.15,.086,metal,x,2.57,z);
   cyl(.11,.11,.025,glow,x,2.515,z);
  }
 }
 for(const side of [-1,1]){
  box(.23,.43,.106,metal,0,1.91,side*.283);
  box(.128,.326,.026,glow,0,1.91,side*.35);
  for(const x of [-.075,.075])box(.017,.36,.028,metal,x,1.91,side*.373);
  for(const y of [1.70,2.12])box(.252,.053,.15,metal,0,y,side*.28);
 }
 const board=new T.Shape();
 const corners=[[-1.01,-.67],[1.01,-.67],[1.15,-.53],[1.15,.53],[1.01,.67],[-1.01,.67],[-1.15,.53],[-1.15,-.53]];
 corners.forEach(([x,y],i)=>i?board.lineTo(x,y):board.moveTo(x,y));board.closePath();
 const frame=new T.ExtrudeGeometry(board,{depth:.075,bevelEnabled:true,bevelSize:.018,bevelThickness:.014,bevelSegments:1,steps:1});
 add(frame,silver,1.297,1.477,-.0375);

 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=596;
 const ctx=canvas.getContext('2d');
 ctx.beginPath();ctx.moveTo(49,0);ctx.lineTo(975,0);ctx.lineTo(1024,48);ctx.lineTo(1024,548);ctx.lineTo(975,596);ctx.lineTo(49,596);ctx.lineTo(0,548);ctx.lineTo(0,48);ctx.closePath();ctx.clip();
 const back=ctx.createLinearGradient(0,0,0,596);
 back.addColorStop(0,'#11171c');back.addColorStop(.72,'#050a10');back.addColorStop(1,'#12334c');
 ctx.fillStyle=back;ctx.fillRect(0,0,1024,596);
 for(const x of [199,823]){
  const light=ctx.createRadialGradient(x,-6,8,x,-6,160);
  light.addColorStop(0,'#f6b85f80');light.addColorStop(1,'#f6b85f00');
  ctx.fillStyle=light;ctx.fillRect(x-160,0,320,150);
 }
 ctx.fillStyle='#5ac5ef';ctx.fillRect(76,211,872,9);
 const heights=[16,24,33,19,44,52,73,43,35,54,26,30,19,13];
 for(const [index,h] of heights.entries()){
  const x=300+index*31;
  ctx.fillStyle=index%3===0?'#4bb6e0':'#afc9d4';ctx.fillRect(x,115-h,22,h);
  ctx.fillStyle='#0d334a';for(let row=0;row<h-4;row+=9)ctx.fillRect(x+3,118-h+row,11,3);
 }
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#f8f6eb';
 ctx.shadowColor='#050708';ctx.shadowOffsetY=6;ctx.shadowBlur=6;
 ctx.font='italic 900 98px Arial,sans-serif';ctx.fillText('ZERCONDA',512,163,876);
 ctx.font='italic 900 99px Arial,sans-serif';ctx.fillText('LOT',512,283);
 const red=ctx.createLinearGradient(0,340,0,486);
 red.addColorStop(0,'#df2528');red.addColorStop(1,'#aa1013');
 ctx.fillStyle=red;ctx.fillRect(34,337,956,151);
 ctx.strokeStyle='#ff7567';ctx.lineWidth=3;ctx.strokeRect(34,337,956,151);
 ctx.fillStyle='#fff7ed';ctx.font='italic 900 129px Arial,sans-serif';ctx.fillText('FOR SALE',512,422,890);
 ctx.font='bold 62px Arial,sans-serif';ctx.fillText('realestate@Zerconda.com',512,540,901);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 map.userData.keepSharp=true;map.userData.sharpLimit=1024;
 const face=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.35,toneMapped:false});
 add(new T.PlaneGeometry(2.23,1.28),face,1.297,1.477,.053);
 add(new T.PlaneGeometry(2.23,1.28),face,1.297,1.477,-.053,0,Math.PI);

 const bed=new T.CircleGeometry(1,20);bed.scale(1.46,.51,1);
 add(bed,soil,.95,.022,0,-Math.PI/2);
 let seed=547;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const [x,z,height,material] of [[.48,.25,.27,leafC],[.90,-.23,.38,leafA],[1.37,.21,.31,leafC],[1.88,-.10,.48,leafB]]){
  for(let i=0;i<14;i++){
   const a=i*2.399,stretch=height*(.60+random()*.53),lean=.15+random()*.19;
   const geometry=new T.BufferGeometry(),points=[];
   for(let j=0;j<=5;j++){
    const t=j/5,w=.043*Math.sin(Math.PI*t);
    for(const side of [-1,1])points.push(side*w,stretch*Math.sin(t*1.85),lean*t*t);
   }
   const indices=[];for(let j=0;j<5;j++){const k=2*j;indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+1,k,k+2,k+3,k+1);}
   geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(indices);geometry.computeVertexNormals();
   const uv=new Float32Array(points.length/3*2);
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   add(geometry,material,x,.018,z,0,a);
  }
 }
 const result=[];
 for(const [material,geometries] of byMaterial){
  const compatible=geometries.map(g=>g.index?g.toNonIndexed():g);
  const geometry=mergeGeometries(compatible);
  for(const g of new Set([...geometries,...compatible]))g.dispose();
  if(geometry)result.push({geometry,material});
 }
 return result;
}

export function createLotCornerSigns(parent,lot){
 if(lot.id===4)return [];
 parts??=makeParts();
 const group=new T.Group();
 group.name=`Lot ${lot.id} · four illuminated for-sale corner signs`;
 group.userData.lotMarker=lot.id;
 const placements=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>{
  const matrix=new T.Matrix4().makeRotationY(x<0?0:Math.PI);
  matrix.setPosition(lot.x+x*(lot.width/2-.51),0,lot.z+z*(lot.depth/2-.75));return matrix;
 });
 for(const {geometry,material} of parts){
  const mesh=new T.InstancedMesh(geometry,material,placements.length);
  placements.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;
  group.add(mesh);
 }
 parent.add(group);
 return [group];
}
