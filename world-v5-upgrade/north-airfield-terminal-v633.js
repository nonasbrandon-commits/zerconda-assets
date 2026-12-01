import * as THREE from 'three';

export function createNorthAirfieldTerminal(parent,{getPlayer=()=>null,grassMaterial}={}){
 const root=new THREE.Group();root.name='Zerconda North Airfield terminal';root.position.set(-49,.12,-319);parent.add(root);
 const make=(color,roughness=.78)=>new THREE.MeshStandardMaterial({color,roughness});
 const shell=make('#212933'),steel=make('#27333d'),oak=make('#806043'),stone=make('#676d72'),floor=make('#99918a',.36);
 const caramel=make('#a16d4c'),leather=make('#303844'),green=make('#476e39'),pot=make('#30363a');
 const glass=new THREE.MeshPhysicalMaterial({color:'#73a8b8',roughness:.15,transparent:true,opacity:.18,depthWrite:false});
 const blue=new THREE.MeshBasicMaterial({color:'#327ffb'}),warm=new THREE.MeshBasicMaterial({color:'#ffe0af'});
 const solid=[];
 const cube=new THREE.BoxGeometry(1,1,1);
 function block(w,h,d,x,y,z,material,collision=false){
  const mesh=new THREE.Mesh(cube,material);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true;root.add(mesh);
  if(collision)solid.push([x,z,w/2,d/2]);
  return mesh;
 }
 function sign(words,w,h,x,y,z,background,letter='#f3f4f7'){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,128);
  ctx.fillStyle=letter;ctx.font='bold 64px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,512,64,975);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));mesh.position.set(x,y,z);root.add(mesh);
 }
 block(23,.10,13.4,0,.05,0,floor);
 block(25.4,.32,15.9,0,4.25,-.2,shell);
 block(21,.56,1.2,0,4.50,7.10,shell);
 block(25.2,.065,.10,0,4.15,7.76,blue);
 block(.10,.065,15.8,-12.59,4.15,-.2,blue);block(.10,.065,15.8,12.59,4.15,-.2,blue);
 sign('ZERCONDA NORTH AIRFIELD',19.9,.44,0,4.51,7.81,'#222a34');
 sign('HANGARS   •   HELIPADS   •   TERMINAL',13.5,.40,0,3.54,6.75,'#18242c');
 for(const side of [-1,1]){
  block(9.55,2.95,.09,side*6.65,1.70,6.58,glass,true);
  block(9.55,.18,.22,side*6.65,3.26,6.58,steel,true);
  for(const x of [2,4.28,6.56,8.84,11.35])block(.13,3.4,.20,side*x,1.8,6.61,steel);
  block(.28,3.95,12.9,side*11.45,2.0,0,shell,true);
  for(let z=-5.9;z<=6;z+=.55)block(.055,3.75,.10,side*11.60,2.0,z,steel);
  block(9.6,3.95,.24,side*6.65,2,-6.53,shell,true);
  block(.64,3.95,.66,side*10.55,2,6.98,stone,true);
  for(let row=0;row<7;row++)block(.67,.036,.69,side*10.55,.35+row*.53,6.98,steel);
  block(.22,.64,.12,side*10.55,2.56,7.38,warm);
  block(.78,.45,.76,side*8.83,.30,7.05,pot,true);
  block(.66,.48,.53,side*8.83,.74,7.05,green);
  block(3.0,.14,.58,side*6.18,.52,7.11,oak,true);
  for(const leg of [-1,1])block(.10,.48,.37,side*6.18+leg*1.15,.27,7.11,steel);
 }

 const doors=[];
 const doorGlass=new THREE.MeshPhysicalMaterial({
  color:'#8dc5d5',roughness:.17,transparent:true,opacity:.36,depthWrite:false,
 });
 for(const z of [6.56,-6.53]){
  block(3.76,.18,.22,0,3.16,z,steel);
  const entry={z,leaves:[],amount:0};
  for(const side of [-1,1]){
   const leaf=new THREE.Group();
   leaf.name=(z>0?'Front':'Rear')+' terminal sliding door';
   leaf.userData.dynamicScenery=true;
   leaf.position.set(side*.91,0,z);
   root.add(leaf);
   function part(w,h,d,x,y,z,material){
    leaf.add(block(w,h,d,x,y,z,material));
   }
   part(1.74,2.69,.075,0,1.55,0,doorGlass);
   for(const x of [-.87,.87])part(.065,2.80,.12,x,1.55,0,steel);
   for(const y of [.16,2.94])part(1.81,.095,.12,0,y,0,steel);
   part(1.75,.04,.085,0,1.38,0,steel);
   entry.leaves.push({side,leaf});
  }
  doors.push(entry);
 }
 if(grassMaterial){
  for(const side of [-1,1]){
   // Leave the central approach and the bench pads paved.
   const verge=block(12,.018,2.68,side*7.86,.027,8.95,grassMaterial);
   verge.name='North Airfield terminal entrance grass verge';
  }
 }
 for(let x=-11;x<=11;x+=.55)block(.17,.10,12.7,x,4.02,0,oak);
 for(const x of [-9,-5,-1,3,7,11]){
  block(.34,.035,.28,x,3.98,7.04,warm);
  block(.09,.032,10.6,x,3.98,-.20,warm);
 }
 // Operations counter and lounge follow the two interior reference images.
 block(4.2,1.02,.88,-7.0,.59,-3.9,oak,true);
 block(4.36,.095,1.02,-7,1.145,-3.9,stone);
 for(const x of [-8,-6.2])block(.72,.47,.09,x,1.43,-4.06,steel);
 sign('FLIGHT OPERATIONS',4.5,.48,-7,2.62,-6.36,'#173777');
 block(5.4,.018,3.75,7,.116,-1.7,stone);
 for(const x of [5.3,8.7]){
  block(1.25,.45,1.07,x,.4,-2.95,caramel,true);
  block(1.25,.53,.18,x,.72,-3.43,caramel);
  for(const side of [-1,1])block(.16,.35,1.05,x+side*.55,.62,-2.95,caramel);
 }
 block(1.58,.32,.72,7,.30,-1.93,oak,true);
 block(4.55,.14,.63,7,.54,3.20,leather,true);
 block(4.55,.43,.15,7,.76,3.47,leather);
 return {
  root,
  update(dt){
   const player=getPlayer();
   for(const door of doors){
    const near=!!player&&Math.abs(player.x-root.position.x)<2.85&&
     Math.abs(player.z-root.position.z-door.z)<3.25;
    door.amount=THREE.MathUtils.damp(door.amount,near?1:0,9,Math.min(.1,Math.max(0,dt)));
    for(const {side,leaf} of door.leaves)leaf.position.x=side*(.91+door.amount*1.82);
   }
  },
  blocks(x,z){
   const localX=x-root.position.x,localZ=z-root.position.z;
   if(solid.some(([cx,cz,hx,hz])=>Math.abs(localX-cx)<hx+.22&&Math.abs(localZ-cz)<hz+.22))return true;
   return Math.abs(localX)<1.85&&doors.some(door=>Math.abs(localZ-door.z)<.27&&
    door.leaves.some(({leaf})=>Math.abs(localX-leaf.position.x)<1.12));
  },
 };
}
