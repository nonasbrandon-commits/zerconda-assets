import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function addHangarMaintenance(hangar) {
 const bay = new THREE.Group();
 bay.name = 'North Airfield maintenance bay';
 bay.position.set(19.49,.16,11);
 bay.rotation.y = -Math.PI/2;
 hangar.add(bay);
 const batches = new Map();
 const metal = (color, metalness=.15, roughness=.57) =>
  new THREE.MeshStandardMaterial({color,metalness,roughness});
 const steel=metal('#292e33',.55), black=metal('#15191e'), drawer=metal('#2a3038',.32);
 const aluminum=metal('#b4bec5',.68,.29), rubber=metal('#202124'), back=metal('#333435');
 const ribs=metal('#42484e',.56,.42), channels=metal('#1a2027',.45);
 const yellow=metal('#dfa522'), red=metal('#aa2229'), blue=metal('#244c77');
 const white=metal('#dadad1'), gray=metal('#50565b');
 const led=new THREE.MeshBasicMaterial({color:'#ffe1ac',toneMapped:false});
 const edge=new THREE.MeshBasicMaterial({color:'#32aaff',toneMapped:false});
 function add(geometry, material, x,y,z,rx=0,ry=0,rz=0){
  geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const buffer=geometry.index?geometry.toNonIndexed():geometry;
  if(buffer!==geometry)geometry.dispose();
  if(!batches.has(material))batches.set(material,[]);
  batches.get(material).push(buffer);
 }
 function box(w,h,d,x,y,z,material,radius=0){
  add(radius?new RoundedBoxGeometry(w,h,d,2,radius):new THREE.BoxGeometry(w,h,d),material,x,y,z);
 }
 function tube(radius,length,x,y,z,material,rx=0,rz=0){
  add(new THREE.CylinderGeometry(radius,radius,length,12),material,x,y,z,rx,0,rz);
 }
 function ring(radius,thickness,x,y,z,material,arc=Math.PI*2,rotation=0){
  add(new THREE.TorusGeometry(radius,thickness,6,16,arc),material,x,y,z,0,0,rotation);
 }
 function canvasTexture(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  texture.userData.preserveDetail=true;
  return texture;
 }
 function collider(name,x,z,w,d,h){
  const body=new THREE.Group();body.name=name;body.position.set(x,0,z);
  body.userData.playerCollider={shape:'box',halfX:w/2,halfZ:d/2,minY:0,maxY:h};
  bay.add(body);
 }

 const wallWidth=9.45;
 box(wallWidth,4.35,.065,0,2.175,-.043,back);
 for(let i=0;i<57;i++)box(.052,4.30,.044,-4.57+i*.163,2.18,.003,ribs);
 box(wallWidth,.13,.088,0,.066,.025,channels);
 for(const x of [-4.66,4.66])box(.15,4.36,.13,x,2.18,.035,channels);
 box(wallWidth,.09,.105,0,4.34,.028,channels);

 const oak=metal('#ffffff',.04,.43);
 oak.map=canvasTexture(1024,256,(ctx,w,h)=>{
  let seed=153;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let band=0;band<8;band++){
   const y=band*h/8;
   ctx.fillStyle=['#9e7047','#b48756','#b18a60','#956840'][band%4];
   ctx.fillRect(0,y,w,h/8);
   for(let i=0;i<80;i++){
    const offset=y+random()*h/8;
    ctx.strokeStyle=random()>.5?'rgba(67,36,18,.17)':'rgba(222,173,111,.24)';
    ctx.lineWidth=.35+random()*1.4;
    ctx.beginPath();ctx.moveTo(0,offset);
    ctx.bezierCurveTo(w*.36,offset+random()*5,w*.74,offset-random()*5,w,offset+2);ctx.stroke();
   }
  }
 });
 const peg=metal('#ffffff',.24,.67);
 peg.map=canvasTexture(1024,256,(ctx,w,h)=>{
  ctx.fillStyle='#35322e';ctx.fillRect(0,0,w,h);
  for(let y=8;y<h;y+=16)for(let x=8;x<w;x+=16){
   ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);
   ctx.fillStyle='#151413';ctx.fill();
  }
 });
 const bench=.87;
 box(4.83,.82,.72,bench,.52,.46,black,.04);
 box(4.97,.093,.82,bench,.991,.49,oak,.024);
 for(const x of [bench-1.61,bench,bench+1.61]){
  for(let i=0;i<5;i++){
   const y=.24+.142*i;
   box(1.54,.119,.047,x,y,.838,drawer,.012);
   box(1.29,.024,.068,x,y+.029,.866,aluminum,.009);
  }
  box(.24,.029,.009,x,.918,.871,aluminum);
 }
 for(const x of [bench-2.18,bench+2.18])for(const z of [.19,.72]){
  box(.10,.073,.068,x,.112,z,aluminum);
  tube(.057,.041,x,.057,z,rubber,Math.PI/2);
 }
 box(4.86,1.18,.065,bench,1.67,.131,peg);
 for(const x of [bench-2.44,bench+2.44])box(.095,1.29,.22,x,1.69,.14,channels);
 box(4.99,.072,.45,bench,2.275,.262,steel,.015);
 box(4.67,.029,.102,bench,2.232,.391,channels);
 box(4.55,.014,.065,bench,2.211,.392,led);

 for(let i=0;i<10;i++){
  const x=-1.28+i*.196, size=.046-i*.0019, length=.68-i*.032, top=2.08;
  ring(size,.009,x,top,.19,aluminum,Math.PI*1.55,Math.PI*.72);
  box(.021,length,.023,x,top-length/2-.028,.188,aluminum,.007);
  ring(size*.85,.009,x,top-length-.059,.192,aluminum);
 }
 for(let i=0;i<6;i++){
  const x=.72+i*.16;
  box(.066,.199,.058,x,1.981,.204,red,.02);
  tube(.011,.245,x,1.77,.205,aluminum);
 }
 for(let i=0;i<4;i++){
  const x=1.8+i*.255, top=2.06-(i%2)*.05;
  box(.049,.37,.055,x,top-.184,.202,oak,.014);
  box(.20,.066,.081,x+.01,top,.205,aluminum,.018);
  box(.056,.13,.062,x,top-.32,.205,rubber,.014);
 }
 for(let i=0;i<6;i++){
  const x=.52+i*.31;
  ring(.021,.008,x,1.428,.207,aluminum);
  for(const side of [-1,1]){
   add(new THREE.CylinderGeometry(.015,.020,.16,10),i%2?red:yellow,x+side*.035,1.30,.208,0,0,side*.30);
   add(new THREE.CylinderGeometry(.009,.018,.093,10),aluminum,x+side*.025,1.471,.208,0,0,-side*.32);
  }
 }
 box(.115,.51,.057,3.05,1.81,.207,yellow,.018);
 for(const y of [1.65,1.81,1.97])ring(.025,.010,3.05,y,.245,black);
 for(const x of [-1.23,-.83,-.43]){
  box(.30,.046,.06,x,1.21,.211,aluminum,.012);
  ring(.023,.008,x+.155,1.21,.22,aluminum);
 }
 collider('Rolling workbench',bench,.47,4.97,.84,1.05);

 const shelfX=-3.14;
 for(const x of [shelfX-.84,shelfX+.84])for(const z of [.14,.68]){
  box(.058,2.54,.058,x,1.27,z,steel,.008);
  box(.103,.024,.105,x,.012,z,black);
  if(z>.6)for(let i=0;i<21;i++)box(.019,.025,.009,x,.19+i*.105,z+.031,black);
 }
 for(const y of [.16,.69,1.23,1.77,2.49]){
  box(1.76,.075,.65,shelfX,y,.383,steel,.011);
  box(1.66,.024,.58,shelfX,y+.047,.382,gray);
 }
 for(const y of [1.2,1.74,2.46])box(1.55,.018,.062,shelfX,y-.02,.61,led);
 collider('Maintenance shelving',shelfX,.40,1.77,.66,2.54);

 function caseBox(x,y,z,w,h,d,body,lid){
  box(w,h*.79,d,x,y+h*.395,z,body,.038);
  box(w+.025,h*.21,d+.023,x,y+h*.88,z,lid,.02);
  box(w*.30,.044,.054,x,y+h*.91,z,rubber,.014);
  for(const side of [-1,1])box(.045,.063,.027,x+side*w*.27,y+h*.77,z+d*.51,aluminum,.010);
 }
 function bottle(x,y,z,material,cap=black,h=.26){
  box(.116,h*.76,.089,x,y+h*.38,z,material,.019);
  tube(.029,h*.13,x,y+h*.82,z,material);
  tube(.032,h*.145,x,y+h*.952,z,cap);
  box(.076,h*.30,.004,x,y+h*.42,z+.046,white,.002);
  box(.058,.016,.005,x,y+h*.47,z+.048,material,.002);
 }
 for(const x of [shelfX-.42,shelfX+.40])caseBox(x,.219,.39,.71,.34,.49,gray,black);
 caseBox(shelfX-.38,.749,.40,.83,.22,.46,black,gray);
 for(let i=0;i<3;i++)caseBox(shelfX+.48,.749+i*.082,.40,.56,.076,.33,red,red);
 caseBox(shelfX-.39,1.289,.40,.81,.35,.48,red,white);
 caseBox(shelfX-.39,1.829,.39,.82,.44,.48,black,yellow);
 for(const y of [1.29,1.829])for(let i=0;i<3;i++)bottle(shelfX+.15+i*.21,y,.52,[yellow,blue,red][i]);
 caseBox(-.83,2.315,.26,.80,.32,.37,blue,blue);
 caseBox(.03,2.315,.25,.51,.22,.32,gray,black);
 caseBox(.80,2.315,.26,.82,.32,.38,red,red);
 caseBox(2.32,2.315,.26,1.30,.34,.39,black,yellow);
 for(const x of [2.15,2.46,2.77,3.02])bottle(x,1.04,.54,x<2.5?white:x<2.8?yellow:red);

 const stoolX=2.52, stoolZ=1.32;
 tube(.038,.46,stoolX,.32,stoolZ,aluminum);
 tube(.31,.11,stoolX,.60,stoolZ,rubber);
 tube(.297,.026,stoolX,.659,stoolZ,rubber);
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5, x=Math.sin(angle), z=Math.cos(angle);
  add(new THREE.BoxGeometry(.043,.04,.36),aluminum,stoolX+x*.17,.102,stoolZ+z*.17,0,angle);
  tube(.045,.031,stoolX+x*.33,.049,stoolZ+z*.33,rubber,Math.PI/2);
 }
 collider('Workshop stool',stoolX,stoolZ,.68,.68,.68);
 tube(.091,1.10,4.14,.568,.52,yellow);
 tube(.123,.035,4.14,.018,.52,steel);
 tube(.088,.029,4.14,1.127,.52,yellow);
 collider('Wall protection bollard',4.14,.52,.24,.24,1.15);
 const paint=metal('#b98a27',.04,.93);
 for(const x of [-4.35,4.41])box(.075,.0008,2.15,x,.003,1.44,paint);

 const signX=-.34, signY=3.34, signWidth=7.85;
 box(signWidth,1.08,.135,signX,signY,.123,channels,.035);
 for(const side of [-1,1]){
  box(signWidth-.06,.023,.023,signX,signY+side*.504,.202,edge);
  box(.023,1.03,.023,signX+side*(signWidth/2-.034),signY,.202,edge);
 }
 const sign=canvasTexture(2048,256,(ctx,w,h)=>{
  const gradient=ctx.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'#17222e');gradient.addColorStop(1,'#0d141d');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#edf2f6';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.font='700 108px Arial';ctx.fillText('NORTH AIRFIELD',1195,96);
  ctx.font='600 42px Arial';ctx.fillText('M A I N T E N A N C E',1195,192);
  ctx.fillRect(550,191,220,3);ctx.fillRect(1620,191,220,3);
  ctx.save();ctx.translate(278,126);
  for(const side of [-1,1]){
   ctx.save();ctx.scale(side,1);
   for(let i=0;i<3;i++){
    ctx.beginPath();ctx.moveTo(22,12+i*21);ctx.lineTo(155-i*16,-37+i*31);
    ctx.quadraticCurveTo(150-i*16,-9+i*33,30,29+i*18);ctx.fill();
   }
   ctx.restore();
  }
  ctx.beginPath();ctx.moveTo(0,-72);ctx.quadraticCurveTo(13,-66,13,-37);
  ctx.lineTo(9,40);ctx.lineTo(30,57);ctx.lineTo(30,68);ctx.lineTo(0,59);
  ctx.lineTo(-30,68);ctx.lineTo(-30,57);ctx.lineTo(-9,40);ctx.lineTo(-13,-37);
  ctx.quadraticCurveTo(-13,-66,0,-72);ctx.fill();ctx.restore();
 });
 add(new THREE.PlaneGeometry(signWidth-.10,.98),
  new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),signX,signY,.197);
 for(const x of [-3.85,3.54]){
  box(.22,.14,.11,x,4.06,.115,channels);
  box(.07,.075,.40,x,4.07,.30,steel);
  add(new THREE.CylinderGeometry(.139,.225,.17,24),channels,x,4.01,.54);
  tube(.187,.019,x,3.924,.54,led);
  const wash=new THREE.PointLight('#ffd7a6',15,5.7,2);
  wash.position.set(x,3.79,.65);bay.add(wash);
 }
 const task=new THREE.PointLight('#ffd5a0',5,3.0,2);
 task.position.set(bench,2.12,.51);bay.add(task);

 for(const [material,geometries] of batches){
  const mesh=new THREE.Mesh(mergeGeometries(geometries),material);
  mesh.castShadow=!material.isMeshBasicMaterial;
  mesh.receiveShadow=!material.isMeshBasicMaterial;
  bay.add(mesh);
  for(const geometry of geometries)geometry.dispose();
 }
 return bay;
}
