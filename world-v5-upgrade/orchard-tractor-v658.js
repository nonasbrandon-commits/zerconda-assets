import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function createOrchardTractor(){
 const root=new T.Group();root.name='Zerconda Farms orchard tractor';
 const batches=new Map();
 const material=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const lacquer=new T.MeshPhysicalMaterial({color:'#d02225',roughness:.26,metalness:.27,clearcoat:.82,clearcoatRoughness:.21});
 const rubber=material('#242423',.96),tread=material('#30302d',.91),black=material('#171b1d',.55,.25);
 const grille=material('#0f1316',.55,.26),steel=material('#555b5d',.48,.63),chrome=material('#b9bfbd',.30,.71);
 const upholstery=material('#212225',.76),seam=material('#39383a',.8);
 const warm=new T.MeshBasicMaterial({color:'#fff1ce',toneMapped:false});
 const amber=new T.MeshBasicMaterial({color:'#ec941f'}),rearRed=new T.MeshBasicMaterial({color:'#971321'});
 function add(geometry,m,x,y,z,rx=0,ry=0,rz=0){
  geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const flat=geometry.index?geometry.toNonIndexed():geometry;
  if(flat!==geometry)geometry.dispose();
  if(!batches.has(m))batches.set(m,[]);
  batches.get(m).push(flat);
 }
 function box(w,h,d,m,x,y,z,r=.018,rx=0,ry=0,rz=0){
  add(r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
 }
 function cylinder(rt,rb,h,m,x,y,z,rx=0,rz=0,segments=24){
  add(new T.CylinderGeometry(rt,rb,h,segments),m,x,y,z,rx,0,rz);
 }
 function tube(points,radius,m){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(curve,Math.max(14,points.length*3),radius,8),m,0,0,0);
 }
 function bar(start,end,r,m){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),d=b.clone().sub(a);
  const shape=new T.CylinderGeometry(r,r,d.length(),9);
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
  const c=a.add(b).multiplyScalar(.5);
  add(shape,m,c.x,c.y,c.z);
 }
 const wheels=[
  {z:-.84,r:.74,width:.395,x:.685},
  {z:.88,r:.48,width:.287,x:.653},
 ];
 for(const {z,r,width,x} of wheels){
  const radial=r-.058;
  const ax=width/2;
  const profile=[[-ax,.60],[-ax*1.04,.69],[-ax*1.01,.82],[-ax*.89,.94],[-ax*.66,1],
   [ax*.66,1],[ax*.89,.94],[ax*1.01,.82],[ax*1.04,.69],[ax,.60],[-ax,.60]]
   .map(([u,v])=>new T.Vector2(v*radial,u));
  cylinder(.073,.073,x*2,steel,0,r,z,0,Math.PI/2);
  for(const side of [-1,1]){
   const cx=side*x;
   add(new T.LatheGeometry(profile,40),rubber,cx,r,z,0,0,-Math.PI/2);
   const treadCount=r>.6?25:21;
   for(let i=0;i<treadCount;i++)for(const half of [-1,1]){
    const a=(i+(half>0?.155:0))*2*Math.PI/treadCount,contact=radial+.026;
    const lug=new RoundedBoxGeometry(width*.56,.06,r*.149,2,.012);
    lug.rotateY(half*side*.51).rotateX(a).translate(cx+half*width*.245,r+Math.cos(a)*contact,z+Math.sin(a)*contact);
    add(lug,tread,0,0,0);
   }
   const outer=cx+side*(ax+.019),rim=r*.515;
   cylinder(rim,rim,.058,steel,outer,r,z,0,Math.PI/2,36);
   add(new T.TorusGeometry(rim*.98,.023,8,36),chrome,outer+side*.034,r,z,0,Math.PI/2);
   add(new T.TorusGeometry(rim*.71,.013,6,32),chrome,outer+side*.037,r,z,0,Math.PI/2);
   cylinder(rim*.45,rim*.45,.079,black,outer+side*.034,r,z,0,Math.PI/2);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cylinder(r*.026,r*.026,.036,chrome,outer+side*.05,r+Math.sin(a)*rim*.57,z+Math.cos(a)*rim*.57,0,Math.PI/2,6);
   }
   if(r<.6)continue;
   const fender=new T.BufferGeometry(),positions=[],index=[];
   const widthF=width+.09;
   for(let i=0;i<=28;i++){
    const a=-1.03+i*2.03/28;
    for(const edge of [-1,1])positions.push(cx+edge*widthF/2,r+Math.cos(a)*(r+.105),z+Math.sin(a)*(r+.105));
    if(i<28){const v=i*2;index.push(v,v+2,v+1,v+1,v+2,v+3);}
   }
   fender.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   fender.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
   fender.setIndex(index);fender.computeVertexNormals();lacquer.side=T.DoubleSide;
   add(fender,lacquer,0,0,0);
   for(const edge of [-1,1]){
    const points=[];
    for(let i=0;i<=10;i++){
     const a=-1.03+i*2.03/10;
     points.push([cx+edge*widthF/2,r+Math.cos(a)*(r+.105),z+Math.sin(a)*(r+.105)]);
    }
    tube(points,.031,lacquer);
   }
   box(.215,.115,.09,black,cx,1.294,z-.665,.023);
   box(.148,.081,.034,rearRed,cx-.025,1.295,z-.719,.012);
   box(.059,.080,.035,amber,cx+.078,1.295,z-.719,.011);
  }
 }
 box(.82,.24,2.62,black,0,.51,-.04,.068);
 box(.68,.49,1.37,steel,0,.755,.455,.064);
 for(const side of [-1,1]){
  box(.032,.37,.98,black,side*.352,.795,.415,.010);
  for(let i=0;i<8;i++)box(.053,.022,.82,steel,side*.369,.658+i*.028,.428,.005);
  for(const z of [.15,.38,.76])cylinder(.043,.043,.24,black,side*.41,.64,z,Math.PI/2);
  box(.23,.086,.50,steel,side*.463,.771,-.257,.021);
  box(.22,.067,.37,steel,side*.489,.505,-.25,.018);
  for(const z of [-.388,-.105])bar([side*.48,.49,z],[side*.44,.78,z],.033,black);
  for(let i=0;i<5;i++)box(.20,.011,.027,chrome,side*.487,.547,-.37+i*.057,.003);
 }
 const stages=[
  [-.208,.455,.889,1.455],[-.11,.458,.85,1.485],[.12,.452,.84,1.49],
  [.53,.424,.855,1.472],[.93,.383,.874,1.41],[1.148,.351,.905,1.34],[1.223,.304,.943,1.283],
 ];
 const shell=new T.BufferGeometry(),v=[],uv=[],indices=[],samples=28;
 for(const [z,half,bottom,top] of stages){
  for(let i=0;i<samples;i++){
   const a=i*2*Math.PI/samples;
   const soft=n=>Math.sign(n)*Math.pow(Math.abs(n),.49);
   v.push(half*soft(Math.cos(a)),(top+bottom)/2+(top-bottom)/2*soft(Math.sin(a)),z);
   uv.push(i/samples,(z+.208)/1.431);
  }
 }
 for(let j=0;j<stages.length-1;j++)for(let i=0;i<samples;i++){
  const a=j*samples+i,b=j*samples+(i+1)%samples;
  indices.push(a,b,a+samples,b,b+samples,a+samples);
 }
 for(let i=1;i<samples-1;i++){
  const last=(stages.length-1)*samples;
  indices.push(0,i+1,i,last,last+i,last+i+1);
 }
 shell.setAttribute('position',new T.Float32BufferAttribute(v,3));shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 shell.setIndex(indices);shell.computeVertexNormals();add(shell,lacquer,0,0,0);
 box(.603,.486,.075,grille,0,1.111,1.219,.047,-.13);
 for(let i=0;i<5;i++)box(.532-i*.019,.021,.023,steel,0,.933+i*.053,1.263,.007);
 for(const side of [-1,1]){
  box(.205,.106,.03,chrome,side*.172,1.232,1.271,.016,0,side*.12);
  box(.183,.085,.019,warm,side*.171,1.234,1.292,.012,0,side*.12);
 }
 cylinder(.043,.043,.015,chrome,0,1.228,1.289,Math.PI/2);
 box(.698,.12,.287,black,0,.537,1.278,.023);
 for(let i=-3;i<=3;i++)box(.083,.23,.242,steel,i*.093,.481,1.39,.012);
 box(.59,.237,.232,black,0,1.246,-.263,.04,-.22);
 box(.39,.108,.425,upholstery,0,1.019,-.635,.041);
 box(.401,.413,.093,upholstery,0,1.239,-.842,.044,-.12);
 box(.276,.255,.021,seam,0,1.258,-.785,.016,-.12);
 for(const x of [-.252,.252])box(.064,.073,.208,upholstery,x,1.152,-.674,.023);
 bar([0,1.23,-.251],[0,1.55,-.356],.034,steel);
 add(new T.TorusGeometry(.176,.023,8,32),black,0,1.558,-.354,-1.03);
 for(const angle of [-.90,.90,Math.PI]){
  const end=[Math.sin(angle)*.151,1.557+Math.cos(angle)*.079,-.354+Math.cos(angle)*.129];
  bar([0,1.558,-.354],end,.011,black);
 }
 tube([[-.51,1.17,-.88],[-.495,2.04,-.89],[-.438,2.29,-.89],[-.30,2.346,-.89],
  [.30,2.346,-.89],[.438,2.29,-.89],[.495,2.04,-.89],[.51,1.17,-.88]],.051,black);
 for(const side of [-1,1]){
  box(.126,.143,.097,black,side*.56,2.112,-.885,.025);
  box(.103,.112,.069,amber,side*.571,2.112,-.84,.021);
  box(.103,.112,.063,amber,side*.571,2.112,-.941,.020);
  bar([side*.365,.525,-1.054],[side*.348,.39,-1.426],.035,steel);
  bar([side*.209,.794,-1.11],[side*.348,.397,-1.426],.022,chrome);
  cylinder(.056,.056,.08,black,side*.35,.392,-1.451,Math.PI/2);
 }
 box(.37,.49,.126,black,0,.524,-1.185,.029);
 bar([0,.785,-1.226],[0,.548,-1.394],.039,chrome);
 cylinder(.079,.079,.084,steel,0,.489,-1.267,Math.PI/2);
 cylinder(.035,.035,.091,black,0,.489,-1.316,Math.PI/2);

 const decal=document.createElement('canvas');decal.width=768;decal.height=192;
 const ctx=decal.getContext('2d');
 ctx.fillStyle='#161c20';ctx.fillRect(0,0,768,192);
 ctx.strokeStyle='#dcab4c';ctx.lineWidth=7;ctx.strokeRect(8,8,752,176);
 ctx.strokeStyle='#e3b944';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(47,151);ctx.quadraticCurveTo(108,107,172,47);ctx.stroke();
 for(let i=0;i<6;i++){
  ctx.fillStyle='#e1b649';ctx.beginPath();ctx.ellipse(79+i*15,132-i*13,16,5,-.62,0,Math.PI*2);ctx.fill();
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 66px Arial';ctx.fillStyle='#f3e8d3';ctx.fillText('Zerconda Farms',464,96,548);
 const texture=new T.CanvasTexture(decal);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 texture.userData.preserveDetail=true;
 const label=new T.MeshStandardMaterial({map:texture,roughness:.45});
 for(const side of [-1,1])add(new T.PlaneGeometry(.72,.158),label,side*.452,1.176,.39,0,side*(Math.PI/2-.079));

 for(const [m,geometries] of batches){
  const mesh=new T.Mesh(mergeGeometries(geometries),m);
  mesh.castShadow=!m.isMeshBasicMaterial;
  mesh.receiveShadow=true;root.add(mesh);
  for(const geometry of geometries)geometry.dispose();
 }
 return root;
}
