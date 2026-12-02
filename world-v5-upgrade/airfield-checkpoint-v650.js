import * as THREE from 'three';
import {createRealisticHuman} from './player-human.js?v=600';

export function finishAirfieldCheckpoint(booth,{stone,steel,glass,wood,getPlayer,flowers}){
 const body=new THREE.BoxGeometry(1,1,1);
 const trim=new THREE.MeshStandardMaterial({color:'#313941',roughness:.37,metalness:.5});
 const brass=new THREE.MeshStandardMaterial({color:'#aa8755',roughness:.36,metalness:.63});
 const warm=new THREE.MeshBasicMaterial({color:'#ffd096'});
 const screen=new THREE.MeshBasicMaterial({color:'#8fb8cd'});
 function mesh(geometry,material,x,y,z,parent=booth){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);
  object.receiveShadow=true;
  parent.add(object);return object;
 }
 function box(w,h,d,x,y,z,material,parent=booth){
  const object=mesh(body.clone(),material,x,y,z,parent);
  object.scale.set(w,h,d);return object;
 }
 // Split the rear wall and its trim around the opening.
 const halfOpening=.61, rear=-1.97;
 const doorFloor=.004;
 const rearSections=(width,build)=>{
  const pier=(width-2*halfOpening)/2;
  for(const side of [-1,1])build(pier,side*(halfOpening+pier/2));
 };
 delete booth.userData.playerCollider;
 box(2.33,.032,4.04,0,doorFloor-.016,0,trim);
 for(const x of [-1.23,1.23])box(.12,.14,4.36,x,.079,0,stone);
 box(2.46,.14,.16,0,.079,2.10,stone);
 rearSections(2.46,(width,x)=>box(width,.14,.16,x,.079,-2.10,stone));
 for(const x of [-1.108,1.108])box(.124,.88,4.04,x,.57,0,stone);
 box(2.10,.88,.124,0,.57,1.958,stone);
 rearSections(2.10,(width,x)=>box(width,.88,.124,x,.57,-1.958,stone));
 const staffFloor=new THREE.Group();
 staffFloor.name='Checkpoint guard floor anchor';
 staffFloor.position.set(-.24,doorFloor,.57);
 staffFloor.userData.dynamicScenery=true;
 booth.add(staffFloor);
 for(const [width,height,depth,y,material] of [[2.45,.09,4.17,1.035,trim],[2.48,.10,4.20,1.128,steel]]){
  for(const side of [-1,1]){
   box(.17,height,depth,side*(width-.17)/2,y,0,material);
   const z=side*(depth-.17)/2;
   if(side>0)box(width-.34,height,.17,0,y,z,material);
   else rearSections(width-.34,(span,x)=>box(span,height,.17,x,y,z,material));
  }
 }
 box(2.81,.31,4.58,0,3.13,0,steel);
 box(2.70,.16,4.46,0,2.97,0,wood);
 box(2.27,1.74,.036,0,2.04,1.97,glass);
 box(2.35,.032,.041,0,1.111,2.084,warm);
 for(const x of [-1.135,0,1.135])box(.074,1.83,.095,x,2.03,1.97,steel);
 for(const z of [rear,1.97])box(2.35,.075,.085,0,2.90,z,trim);
 rearSections(2.27,(width,x)=>{
  box(width,1.74,.036,x,2.04,rear,glass);
  box(width,.032,.041,x,1.111,-2.084,warm);
 });
 for(const x of [-halfOpening,halfOpening])box(.093,2.86,.15,x,1.44,rear,steel);
 box(1.23,.18,.14,0,2.41,rear,steel);
 box(1.13,.40,.035,0,2.68,rear,glass);
 box(1.14,.006,.19,0,.003,rear,trim);
 const door=new THREE.Group();
 door.name='Checkpoint rear exit door';
 door.position.set(halfOpening-.047,0,rear-.055);
 door.userData.dynamicScenery=true;
 booth.add(door);
 const leafWidth=1.116, leafHeight=2.29;
 const leafCenter=-leafWidth/2;
 box(leafWidth-.10,1.69,.036,leafCenter,1.316,0,glass,door);
 for(const x of [-.027,-leafWidth+.027])box(.054,leafHeight,.069,x,1.155,0,steel,door);
 for(const y of [.411,2.27])box(leafWidth-.062,.061,.069,leafCenter,y,0,steel,door);
 box(leafWidth-.052,.40,.065,leafCenter,.213,0,steel,door);
 box(leafWidth-.052,.04,.062,leafCenter,1.041,0,steel,door);
 for(const z of [-.066,.066]){
  box(.044,.24,.048,-leafWidth+.15,1.07,z,brass,door);
  for(const y of [.978,1.16])box(.045,.032,.071,-leafWidth+.15,y,z*.71,brass,door);
 }
 for(const y of [.27,1.17,2.02])mesh(new THREE.CylinderGeometry(.023,.023,.105,12),trim,halfOpening-.055,y,rear-.08);
 for(const x of [-1.135,1.135]){
  box(.035,1.74,3.94,x,2.04,0,glass);
  box(.095,.075,4.03,x,2.90,0,trim);
  box(.040,.026,4.10,x*1.061,1.105,0,warm);
  for(const z of [-1.97,-.64,.65,1.97])box(.079,1.83,.08,x,2.03,z,steel);
 }
 // Course joints break up the foundation at the scale of individual stone blocks.
 const joint=new THREE.MeshStandardMaterial({color:'#4b4640',roughness:1});
 for(let row=0;row<4;row++){
  const y=.25+row*.185;
  for(const x of [-1.173,1.173]){
   box(.009,.014,4.03,x,y,0,joint);
   for(let z=-1.78+(row%2)*.27;z<1.9;z+=.55)box(.009,.166,.014,x,y+.087,z,joint);
  }
  for(const z of [-2.024,2.024]){
   if(z>0)box(2.34,.014,.009,0,y,z,joint);
   else rearSections(2.34,(width,x)=>box(width,.014,.009,x,y,z,joint));
   for(let x=-.90+(row%2)*.23;x<1.02;x+=.46)
    if(z>0||Math.abs(x)>halfOpening)box(.013,.166,.009,x,y+.087,z,joint);
  }
 }
 const canvas=document.createElement('canvas');
 canvas.width=640;canvas.height=256;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#171c21';ctx.fillRect(0,0,640,256);
 ctx.strokeStyle='#b7905a';ctx.lineWidth=3;ctx.strokeRect(9,9,622,238);
 ctx.fillStyle='#dec89f';ctx.textAlign='center';ctx.font='bold 37px system-ui';ctx.fillText('ZERCONDA',320,55);
 for(const d of [-1,1])for(let band=0;band<3;band++){
  const inner=360+band*7,outer=515-band*22,y=82+band*21;
  ctx.beginPath();ctx.moveTo(320+d*(inner-320),y);ctx.lineTo(320+d*(outer-320),y);
  ctx.lineTo(320+d*(outer-320-19),y+13);ctx.lineTo(320+d*(inner-320),y+13);ctx.fill();
 }
 ctx.strokeStyle='#dec89f';ctx.lineWidth=5;ctx.beginPath();ctx.arc(320,111,43,0,Math.PI*2);ctx.stroke();
 ctx.font='bold 58px system-ui';ctx.fillText('Z',320,132);
 ctx.font='bold 50px system-ui';ctx.fillText('AIRFIELD',320,212);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const sign=new THREE.MeshBasicMaterial({map});
 for(const [x,z,angle] of [[0,2.051,0],[1.19,.28,Math.PI/2],[-1.19,-.28,-Math.PI/2]]){
  const plaque=mesh(new THREE.PlaneGeometry(1.65,.66),sign,x,.635,z);
  plaque.rotation.y=angle;
  plaque.name='Zerconda Airfield checkpoint plaque';
 }
 box(1.63,.10,.60,0,1.24,1.32,wood);
 box(1.49,.75,.57,0,.815,1.32,trim);
 for(const x of [-.34,.34]){
  box(.40,.025,.22,x,1.30,1.38,steel);
  box(.055,.21,.055,x,1.42,1.42,trim);
  box(.49,.31,.055,x,1.56,1.44,steel);
  box(.44,.26,.008,x,1.56,1.407,screen);
 }
 box(.52,.11,.49,.47,.61,.20,trim);
 box(.52,.51,.11,.47,.84,-.06,trim);
 mesh(new THREE.CylinderGeometry(.04,.065,.49,12),steel,.47,.27,.20);
 mesh(new THREE.CylinderGeometry(.22,.24,.04,16),steel,.47,.029,.20);
 const downlight=new THREE.CylinderGeometry(.083,.083,.018,16);
 for(const x of [-.7,.7])for(const z of [-1.45,0,1.45]){
  mesh(downlight.clone(),warm,x,2.884,z);
 }
 for(const x of [-.99,.99])for(const z of [-1.89,1.89]){
  box(.17,.09,.18,x,2.86,z,steel);
  const camera=mesh(new THREE.CylinderGeometry(.067,.067,.23,16),trim,x,2.765,z);
  camera.rotation.x=Math.PI/2+Math.sign(z)*.20;
  const lens=mesh(new THREE.CylinderGeometry(.050,.050,.018,16),steel,x,2.741,z+Math.sign(z)*.119);
  lens.rotation.x=camera.rotation.x;
 }
 const localLight=new THREE.PointLight('#ffe1bf',11,7,2);
 localLight.name='Steady checkpoint interior lighting';
 localLight.position.set(0,2.70,.35);booth.add(localLight);
 for(const [x,z] of [[-.95,1.68],[.95,1.68],[-.93,-1.69]]){
  box(.36,.25,.36,x,1.20,z,brass);
  const leaves=flowers?.({width:.40,height:.42,seed:26+Math.round((z+x)*10)});
  if(leaves){leaves.position.set(x,1.34,z);booth.add(leaves)}
 }
 let guard;
 const update=dt=>{
  const player=getPlayer?.();
  if(!player)return;
  const x=player.x-booth.parent.position.x-booth.position.x;
  const z=player.z-booth.parent.position.z-booth.position.z;
  const nearDoor=Math.abs(x)<1.08&&z>rear-2.05&&z<rear+1.21;
  door.rotation.y=THREE.MathUtils.damp(door.rotation.y,nearDoor?-Math.PI*.53:0,9,dt);
  const distance=Math.hypot(x,z);
  if(distance<25&&!guard){
   guard=createRealisticHuman({
    modelUrl:'./assets/citizen-25-v196.glb',shirt:0x151b24,pants:0x252a30,
    initialOutfit:{shirt:'#151b24',pants:'#252a30'},
   });
   guard.root.name='North Airfield security officer';
   guard.root.position.set(0,0,0);
   guard.root.rotation.y=.67;
   guard.root.userData.dynamicScenery=true;
   guard.root.userData.cameraPassThrough=true;
   staffFloor.add(guard.root);
   guard.readyPromise.catch(()=>{});
  }
  if(guard){
   guard.root.visible=distance<27;
   if(guard.ready&&guard.root.visible)guard.update(dt,0);
  }
 };
 update.blocks=(worldX,worldZ)=>{
  const x=worldX-booth.parent.position.x-booth.position.x;
  const z=worldZ-booth.parent.position.z-booth.position.z;
  const sideWall=Math.abs(Math.abs(x)-1.14)<.26&&Math.abs(z)<2.19;
  const frontWall=Math.abs(z-1.97)<.25&&Math.abs(x)<1.34;
  const rearPier=Math.abs(z-rear)<.25&&Math.abs(x)>.43&&Math.abs(x)<1.34;
  const desk=Math.abs(x)<.99&&Math.abs(z-1.32)<.48;
  const dx=x-door.position.x,dz=z-door.position.z;
  const angle=door.rotation.y,cos=Math.cos(angle),sin=Math.sin(angle);
  const leafX=dx*cos-dz*sin,leafZ=dx*sin+dz*cos;
  const hitsDoor=leafX>-leafWidth-.19&&leafX<.19&&Math.abs(leafZ)<.22;
  return sideWall||frontWall||rearPier||desk||hitsDoor;
 };
 return update;
}
