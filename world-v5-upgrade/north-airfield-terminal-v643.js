import * as THREE from 'three';

export function createNorthAirfieldTerminal(parent,{getPlayer=()=>null,marbleMaterial,woodMaterial,createSofa,makeFlowers}={}){
 const root=new THREE.Group();root.name='Zerconda North Airfield terminal';root.position.set(-49,.022,-319);parent.add(root);
 const make=(color,roughness=.78)=>new THREE.MeshStandardMaterial({color,roughness});
 const shell=make('#212933'),steel=make('#27333d'),oak=make('#806043'),stone=make('#676d72'),floor=make('#99918a',.36);
 const pot=make('#272b2e',.48);
 const wood=woodMaterial??oak;
 const marble=marbleMaterial??floor;
 const graniteMap=new THREE.TextureLoader().load(new URL('./assets/alpine-granite-v259.webp',import.meta.url).href);
 graniteMap.colorSpace=THREE.SRGBColorSpace;
 graniteMap.anisotropy=4;
 stone.map=graniteMap;
 const cream=make('#c3b3a0',.32);
 const brass=new THREE.MeshStandardMaterial({color:'#b99454',roughness:.35,metalness:.52});
 const amber=new THREE.MeshBasicMaterial({color:'#ffc777'});
 const upholstery=make('#795036',.43);
 const screen=new THREE.MeshBasicMaterial({color:'#8cc3e3'});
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
 function plant(x,y,z,height,seed){
  if(!makeFlowers)return;
  const foliage=makeFlowers({width:height*1.08,height,seed});
  foliage.position.set(x,y,z);
  root.add(foliage);
 }
 function sign(words,w,h,x,y,z,background,letter='#f3f4f7'){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,128);
  ctx.fillStyle=letter;ctx.font='bold 64px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,512,64,975);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));mesh.position.set(x,y,z);root.add(mesh);
 }
 const floorTile=new THREE.Mesh(new THREE.PlaneGeometry(23,13.4).rotateX(-Math.PI/2),marble);
 floorTile.name='Level terminal stone floor';
 floorTile.position.y=.001;floorTile.receiveShadow=true;root.add(floorTile);
 block(25.4,.32,15.9,0,4.25,-.2,shell);
 block(21,.56,1.2,0,4.50,7.10,shell);
 block(25.2,.065,.10,0,4.15,7.76,blue);
 block(.10,.065,15.8,-12.59,4.15,-.2,blue);block(.10,.065,15.8,12.59,4.15,-.2,blue);
 sign('ZERCONDA NORTH AIRFIELD',19.9,.44,0,4.51,7.81,'#222a34');
 sign('HANGARS   •   HELIPADS   •   TERMINAL',13.5,.40,0,3.54,6.81,'#18242c');
 for(const side of [-1,1]){
  block(9.55,3.06,.09,side*6.65,1.62,6.58,glass,true);
  block(9.55,.16,.18,side*6.65,.084,6.58,steel);
  block(9.55,.18,.22,side*6.65,3.26,6.58,steel,true);
  for(const x of [2,4.28,6.56,8.84,11.35])block(.13,3.4,.20,side*x,1.8,6.61,steel);
  block(.28,3.95,12.9,side*11.45,2.0,0,shell,true);
  for(let z=-5.9;z<=6;z+=.55)block(.055,3.75,.10,side*11.60,2.0,z,steel);
  block(9.6,3.95,.24,side*6.65,2,-6.53,shell,true);
  block(.64,3.95,.66,side*10.55,2,6.98,stone,true);
  for(let row=0;row<7;row++)block(.67,.036,.69,side*10.55,.35+row*.53,6.98,steel);
  block(.22,.64,.12,side*10.55,2.56,7.38,steel);
  for(const y of [2.31,2.81])block(.17,.10,.10,side*10.55,y,7.44,warm);
  block(.78,.45,.76,side*8.83,.30,7.05,pot,true);
  plant(side*8.83,.53,7.05,.89,side+30);
  block(3.0,.08,.60,side*6.18,.49,7.11,steel,true);
  for(let slat=0;slat<6;slat++){
   block(3.0,.061,.079,side*6.18,.55,6.86+slat*.10,wood);
   block(3.0,.075,.055,side*6.18,.66+slat*.075,6.85,wood);
  }
  for(const leg of [-1,1])block(.10,.48,.37,side*6.18+leg*1.15,.27,7.11,steel);
  for(const leg of [-1,1])block(.09,.53,.13,side*6.18+leg*1.15,.77,6.85,steel);
 }

 // Continuous glazing and mullions fill the space below the roof.
 block(22.98,.33,.24,0,4.01,6.58,steel);
 block(22.89,.60,.075,0,3.62,6.58,glass);
 for(const x of [-11.42,-8.84,-6.56,-4.28,-1.88,1.88,4.28,6.56,8.84,11.42])
  block(.12,.74,.16,x,3.64,6.58,steel);
 block(3.95,.43,.24,0,3.172,6.58,steel);
 // The rear entry has its own transom and continuous wall-to-soffit trim.
 block(22.98,.33,.24,0,4.01,-6.53,steel);
 block(3.66,.75,.055,0,3.54,-6.53,glass);
 for(const x of [-1.81,0,1.81])block(.082,.78,.13,x,3.54,-6.53,steel);
 block(3.96,.33,.26,0,3.128,-6.53,steel);
 for(const side of [-1,1]){
  block(9.6,.17,.25,side*6.65,3.99,-6.53,shell);
  block(.31,.17,13.15,side*11.45,3.99,0,shell);
 }
 for(const x of [-8.75,-4.7,4.7,8.75]){
  block(.34,.10,.32,x,3.92,-7.20,steel);
  block(.18,.023,.17,x,3.86,-7.20,warm);
 }
 // The rear path is a finish applied at apron height.
 const rearPath=new THREE.Mesh(new THREE.PlaneGeometry(3.74,5.40).rotateX(-Math.PI/2),marble);
 rearPath.name='Flush rear terminal walkway';
 rearPath.position.set(0,.002,-9.21);
 rearPath.receiveShadow=true;
 root.add(rearPath);
 const post=new THREE.CylinderGeometry(.046,.055,.82,14);
 const base=new THREE.CylinderGeometry(.14,.158,.045,16);
 const cap=new THREE.SphereGeometry(.072,12,8);
 const rope=new THREE.MeshStandardMaterial({color:'#554033',roughness:.90});
 for(const side of [-1,1]){
  const x=side*2.04;
  const positions=[-7.14,-9.06,-10.98];
  for(const z of positions){
   for(const [geometry,y,material] of [[post,.422,steel],[base,.025,steel],[cap,.865,brass]]){
    const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);root.add(part);
   }
  }
  for(let i=1;i<positions.length;i++){
   const z=positions[i-1],end=positions[i];
   const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(x,.77,z),new THREE.Vector3(x,.59,(z+end)/2),new THREE.Vector3(x,.77,end),
   ]);
   root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,12,.028,6),rope));
   solid.push([x,(z+end)/2,.11,Math.abs(z-end)/2+.07]);
  }
  const potShape=new THREE.CylinderGeometry(.39,.29,.66,24);
  const planter=new THREE.Mesh(potShape,pot);
  planter.position.set(side*3.3,.33,-7.40);root.add(planter);
  solid.push([side*3.3,-7.40,.40,.40]);
  plant(side*3.3,.64,-7.40,1.12,side+67);
  block(.19,.46,.17,side*3.45,2.55,-6.705,steel);
  for(const y of [2.34,2.76])block(.13,.050,.10,side*3.45,y,-6.802,warm);
 }
 const lights=[[-6.8,1.0],[6.4,.1],[-3.45,-7.12],[3.45,-7.12]].map(([x,z])=>{
  const light=new THREE.PointLight('#ffe0b5',39,12,2);
  light.position.set(x,z<-6?2.53:3.62,z);
  light.visible=false;
  root.add(light);
  return light;
 });

 const doors=[];
 const doorGlass=new THREE.MeshPhysicalMaterial({
  color:'#8dc5d5',roughness:.17,transparent:true,opacity:.36,depthWrite:false,
 });
 for(const facadeZ of [6.58,-6.53]){
  const sideOfBuilding=Math.sign(facadeZ);
  const z=facadeZ-sideOfBuilding*.155;
  // The header overlaps the leaf tops. Jamb stops cover the leaf edges on the facade side.
  for(const side of [-1,1])block(.165,2.99,.11,side*1.865,1.503,facadeZ-.015*sideOfBuilding,steel,true);
  block(3.86,.095,.105,0,2.995,facadeZ-.08*sideOfBuilding,steel);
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
   part(1.74,2.83,.075,0,1.475,0,doorGlass);
   for(const x of [-.87,.87])part(.065,2.95,.12,x,1.475,0,steel);
   for(const y of [.053,2.94])part(1.81,.095,.12,0,y,0,steel);
   part(1.75,.04,.085,0,1.38,0,steel);
   if(side===-1)part(.016,2.94,.076,.91,1.477,0,steel);
   entry.leaves.push({side,leaf});
  }
  doors.push(entry);
 }
 for(let x=-11;x<=11;x+=.55)block(.17,.15,12.7,x,4.02,0,wood);
 for(const x of [-9,-5,-1,3,7,11]){
  block(.39,.064,.34,x,3.928,7.04,steel);
  block(.27,.023,.22,x,3.887,7.04,warm);
  block(.09,.022,10.6,x,3.914,-.20,warm);
 }

 // Layered millwork, glass and warm fixtures define the terminal's two public rooms.
 const ring=new THREE.TorusGeometry(.79,.029,6,48);
 for(const x of [-7,0,7]){
  const lamp=new THREE.Mesh(ring,amber);
  lamp.name='Suspended warm ring light';
  lamp.rotation.x=-Math.PI/2;
  lamp.position.set(x,3.75,.7);
  root.add(lamp);
  for(const dx of [-.68,.68])block(.015,.30,.015,x+dx,3.91,.7,steel);
 }
 const glowCanvas=document.createElement('canvas');
 glowCanvas.width=glowCanvas.height=128;
 const glow=glowCanvas.getContext('2d');
 const halo=glow.createRadialGradient(64,64,0,64,64,64);
 halo.addColorStop(0,'rgba(250,163,66,.28)');
 halo.addColorStop(.4,'rgba(250,163,66,.14)');
 halo.addColorStop(1,'rgba(250,163,66,0)');
 glow.fillStyle=halo;glow.fillRect(0,0,128,128);
 const glowMap=new THREE.CanvasTexture(glowCanvas);
 glowMap.colorSpace=THREE.SRGBColorSpace;
 const pools=new THREE.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 for(const [x,z,w,d] of [[-7,-2.65,6.8,3.8],[0,.7,6,5],[7,.4,6,5]]){
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),pools);
  pool.position.set(x,.004,z);root.add(pool);
 }
 for(let x=-11.1;x<-2.1;x+=.24)block(.095,3.65,.10,x,1.98,-6.34,wood);
 block(4.36,1.01,.94,-7,.61,-3.9,marble,true);
 block(4.53,.10,1.06,-7,1.162,-3.9,cream);
 for(const y of [.15,1.10])block(4.40,.025,.032,-7,y,-3.408,amber);
 block(4.28,.05,.07,-7,.25,-3.403,brass);
 for(const x of [-8.25,-7.63,-5.82]){
  block(.46,.024,.30,x,1.224,-3.99,steel);
  block(.045,.19,.055,x,1.31,-4.04,steel);
  block(.52,.32,.045,x,1.47,-4.04,steel);
  block(.48,.27,.012,x,1.47,-4.068,screen);
 }
 block(5.2,.88,.12,-7,2.81,-6.26,steel);
 sign('FLIGHT OPERATIONS',5.03,.73,-7,2.81,-6.187,'#102859');
 block(5.15,.021,.035,-7,3.25,-6.18,blue);
 for(const x of [-10.30,-3.52,3.35,10.42]){
  block(.60,.66,.59,x,.43,-5.68,pot,true);
  plant(x,.74,-5.68,1.19,Math.round((x+11)*4)+40);
 }
 const rugCanvas=document.createElement('canvas');
 rugCanvas.width=256;rugCanvas.height=192;
 const rugContext=rugCanvas.getContext('2d');
 rugContext.fillStyle='#64554a';rugContext.fillRect(0,0,256,192);
 for(let y=0;y<192;y+=4)for(let x=0;x<256;x+=4){
  const pattern=(x*13+y*27+x*y)%31;
  rugContext.fillStyle=pattern<8?'#9c8671':pattern<18?'#796557':'#69594f';
  rugContext.fillRect(x,y,3,3);
 }
 for(const inset of [5,11,16]){
  rugContext.strokeStyle=inset===11?'#a1907b':'#b6a48b';
  rugContext.strokeRect(inset,inset,256-inset*2,192-inset*2);
 }
 const rugMap=new THREE.CanvasTexture(rugCanvas);rugMap.colorSpace=THREE.SRGBColorSpace;
 block(6.6,.006,4.9,7,.005,-.86,new THREE.MeshStandardMaterial({map:rugMap,roughness:1}));
 for(const [x,z,width,angle] of [[7,-2.95,4.6,0],[9.82,-.37,3.28,-Math.PI/2],[5.95,2.06,3.18,Math.PI]]){
  if(createSofa)createSofa(root,{x,y:.009,z,width,angle});
  else block(width,.8,1.25,x,.5,z,upholstery);
  const turned=Math.abs(angle)===Math.PI/2;
  solid.push([x,z,turned?.66:width/2,turned?width/2:.66]);
 }
 block(2.08,.39,1.04,6.8,.31,-.78,marble,true);
 block(2.14,.07,1.1,6.8,.534,-.78,marble);
 block(2.04,.033,.99,6.8,.145,-.78,brass);
 block(.36,.073,.34,6.8,.608,-.76,pot);
 plant(6.8,.635,-.76,.25,92);
 for(const [x,z] of [[4.1,-2.95],[8.6,2.03]]){
  block(.73,.54,.68,x,.37,z,wood,true);
  block(.18,.045,.18,x,.677,z,brass);
  block(.035,.30,.035,x,.82,z,brass);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.14,.24,.27,20),cream);
  shade.position.set(x,1.04,z);root.add(shade);
  block(.24,.018,.24,x,.908,z,warm);
 }
 for(const mesh of root.children){
  if(mesh.isMesh&&mesh!==floorTile&&mesh.position.y>=.08&&mesh.position.y<=1.47&&mesh.position.z<5.8){
   mesh.position.y-=.09;
  }
 }
 return {
  root,
  update(dt){
   const player=getPlayer();
   const distance=player?Math.hypot(player.x-root.position.x,player.z-root.position.z):Infinity;
   const lampLevel=1-THREE.MathUtils.smoothstep(distance,10,24);
   for(const light of lights){
    light.visible=lampLevel>0;
    light.intensity=(light.position.z<-6?15:39)*lampLevel;
   }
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
