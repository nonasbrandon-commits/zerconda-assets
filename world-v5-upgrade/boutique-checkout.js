import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addBoutiqueCheckout(parent,box,batch){
 const root=new THREE.Group();
 root.name='Thread & Coast checkout and product wall';
 parent.add(root);
 const material=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const dark=material('#17191a'),wood=material('#63422c'),slat=material('#8c603d');
 const brass=material('#b68e56',.32,.55),stone=material('#776f67',.29,.08);
 const light=new THREE.MeshBasicMaterial({color:'#ffd798',toneMapped:false});
 const block=(w,h,d,x,y,z,m)=>box(root,w,h,d,x,y,z,m);
 function panel(w,h,x,y,z,width,height,draw){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true}));
  mesh.position.set(x,y,z);root.add(mesh);
 }
 function caption(ctx,label,x,y,font,color){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font;ctx.fillStyle=color;ctx.fillText(label,x,y);
 }
 block(8.4,3.92,.26,0,2.20,-12.43,dark);
 block(8.4,.038,.047,0,4.12,-12.26,light);
 block(8.4,.034,.047,0,.31,-12.26,light);
 panel(7.65,1.03,0,3.55,-12.285,1024,144,ctx=>{
  ctx.strokeStyle='#dcac6a';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(441,27);ctx.bezierCurveTo(487,7,523,7,589,23);ctx.bezierCurveTo(544,26,526,32,494,42);ctx.stroke();
  caption(ctx,'THREAD & COAST',512,77,'bold 63px Georgia','#fff0d8');
  caption(ctx,'CLOTHING  &  ACCESSORIES',512,123,'bold 22px system-ui','#e3bb82');
 });
 const fabric=material('#652a37',.84),ink=material('#171e32',.86);
 const ivory=material('#ded6c3',.89),leather=material('#2d2728',.48);
 block(8.02,2.02,.15,0,2.17,-12.15,wood);
 for(const y of [1.15,3.19]){
  block(8.03,.052,.38,0,y,-11.97,brass);
  block(7.93,.023,.024,0,y-.035,-11.76,light);
 }
 for(const x of [-3.98,-1.34,1.34,3.98]){
  block(.052,2,.36,x,2.17,-11.98,brass);
  block(.019,1.94,.023,x,2.17,-11.77,light);
 }
 function relief(points,mat,x,y,z,depth=.10){
  const shape=new THREE.Shape();
  points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{
   depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.018,bevelThickness:.018,
  }),mat);
  mesh.position.set(x,y,z);root.add(mesh);
 }
 function top(x,color,style){
  const cuff=style==='polo'?.11:-.43;
  relief([[-.13,.62],[-.36,.54],[-.53,.31],[-.54,cuff],[-.39,cuff],
   [-.30,.06],[-.28,-.56],[.28,-.56],[.30,.06],[.39,cuff],
   [.54,cuff],[.53,.31],[.36,.54],[.13,.62]],color,x,2.16,-11.87);
  relief([[-.17,.61],[-.23,.46],[-.06,.23],[0,.43],[.06,.23],[.23,.46],[.17,.61]],
   style==='jacket'?ivory:color,x,2.16,-11.75,.038);
  if(style==='hoodie')for(const dx of [-.075,.075])block(.020,.31,.02,x+dx,2.45,-11.69,ivory);
  else block(.018,style==='jacket'?.91:.27,.026,x,style==='jacket'?2.19:2.43,-11.685,brass);
 }
 top(-3.24,leather,'jacket');top(-2.04,fabric,'polo');top(3.22,ink,'hoodie');
 relief([[-.25,.47],[-.12,.51],[-.10,.22],[.10,.22],[.12,.51],[.25,.47],[.27,-.10],[-.27,-.10]],ivory,2.02,2.38,-11.86);
 relief([[-.31,.22],[.31,.22],[.30,-.32],[.07,-.32],[0,-.09],[-.07,-.32],[-.30,-.32]],ivory,2.02,1.68,-11.86);
 const globe=new THREE.SphereGeometry(1,12,7);
 const dome=new THREE.SphereGeometry(1,14,7,0,Math.PI*2,0,Math.PI/2);
 function oval(geo,mat,x,y,z,sx,sy,sz){
  const mesh=new THREE.Mesh(geo,mat);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);root.add(mesh);
 }
 for(const y of [1.39,2.03,2.63]){
  block(2.6,.057,.39,0,y,-11.92,wood);
  block(2.54,.022,.030,0,y-.036,-11.717,light);
 }
 for(const [x,mat] of [[-.82,ivory],[0,ink],[.82,brass]]){
  oval(dome,mat,x,2.1,-11.87,.24,.25,.21);
  oval(globe,mat,x,2.085,-11.68,x>.5?.32:.24,.042,.17);
 }
 for(const [x,mat] of [[-.56,ivory],[.57,leather]]){
  oval(globe,mat,x,1.57,-11.88,.36,.15,.16);
  oval(globe,ivory,x,1.47,-11.80,.39,.047,.17);
 }
 for(const x of [-.83,-.55])oval(globe,ink,x,2.87,-11.79,.14,.097,.026);
 block(.125,.022,.023,-.69,2.91,-11.756,brass);
 const watch=new THREE.Mesh(new THREE.CylinderGeometry(.138,.138,.042,16),brass);
 watch.rotation.x=Math.PI/2;watch.position.set(.06,2.91,-11.80);root.add(watch);
 oval(globe,ink,.06,2.91,-11.77,.099,.099,.012);
 block(.11,.012,.016,.057,2.94,-11.753,ivory).rotation.z=.84;
 for(const x of [.54,.86])block(.21,.36,.16,x,2.85,-11.86,leather);
 const shelvingWood=material('#7c4f30',.64);
 const foldedGeometry=new RoundedBoxGeometry(1,1,1,2,.19);
 const sand=material('#a58355',.91),navy=material('#25334b',.91),coal=material('#242628',.91);
 const heather=material('#8b8982',.92),cream=material('#ded7c8',.91);
 const stacks=[[coal,heather,coal],[cream,sand,sand],[cream,navy,navy]];
 const tag=material('#272523'),stitch=material('#c0ac8e');
 const spotGeometry=new THREE.CylinderGeometry(.085,.095,.032,16);
 const lining=new THREE.MeshBasicMaterial({color:'#ffc887'});
 const plywood=document.createElement('canvas');plywood.width=256;plywood.height=384;
 const grain=plywood.getContext('2d');
 let seed=146;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let slatIndex=0;slatIndex<24;slatIndex++){
  const x=slatIndex*256/24,w=256/24;
  const shade=Math.round(53+random()*28);
  grain.fillStyle='rgb('+shade+','+Math.round(shade*.63)+','+Math.round(shade*.38)+')';
  grain.fillRect(x,0,w,384);
  for(let line=0;line<12;line++){
   grain.strokeStyle=line%2?'#f0a56222':'#240e0743';grain.lineWidth=random()*.8+.24;
   const px=x+random()*w;grain.beginPath();grain.moveTo(px,0);
   grain.bezierCurveTo(px+(random()-.5)*2,120,px+(random()-.5)*2,270,px,384);grain.stroke();
  }
  grain.fillStyle='#22160f';grain.fillRect(x,0,1,384);
  grain.fillStyle='#ce8f5250';grain.fillRect(x+1.2,0,.75,384);
 }
 grain.globalCompositeOperation='screen';
 for(const y of [4,93,173,253,333]){
  const glow=grain.createLinearGradient(0,y,0,y+54);
  glow.addColorStop(0,'#ce7a48ba');glow.addColorStop(.22,'#a4562c65');glow.addColorStop(1,'#a4562c00');
  grain.fillStyle=glow;grain.fillRect(0,y,256,54);
 }
 const walnutMap=new THREE.CanvasTexture(plywood);walnutMap.colorSpace=THREE.SRGBColorSpace;walnutMap.anisotropy=4;
 const cabinetBacking=new THREE.MeshStandardMaterial({map:walnutMap,roughness:.76});
 for(const side of [-1,1]){
  const x=side*5.79;
  const backing=block(2.83,3.98,.19,x,2.17,-12.43,cabinetBacking);
  backing.name='Slatted walnut cabinet';
  for(const edge of [-1,1]){
   block(.105,4.02,.57,x+edge*1.40,2.18,-12.12,shelvingWood);
   block(.017,3.86,.022,x+edge*1.327,2.17,-11.85,light);
  }
  block(2.83,.108,.60,x,4.17,-12.12,shelvingWood);
  for(const dx of [-.89,0,.89]){
   const lamp=new THREE.Mesh(spotGeometry,lining);
   lamp.position.set(x+dx,4.104,-11.94);root.add(lamp);
  }
  for(const y of [.62,1.47,2.32,3.17]){
   block(2.73,.098,.61,x,y,-12.09,shelvingWood);
   block(2.62,.017,.029,x,y-.052,-11.81,light);
   for(const [column,palette] of stacks.entries())for(const [layer,textile] of palette.entries()){
    const px=x+(column-1)*.846+(layer-1)*.017;
    const py=y+.098+layer*.092;
    const cloth=new THREE.Mesh(foldedGeometry,textile);
    cloth.scale.set(.63-layer*.019,.099,.355-layer*.011);
    cloth.position.set(px,py,-12.012);cloth.rotation.y=(layer-1)*.026;
    cloth.name='Folded clothing';root.add(cloth);
    block(.54,.012,.012,px,py-.017,-11.835+layer*-.003,textile);
    block(.075,.035,.012,px,py+.008,-11.823+layer*-.003,tag);
    block(.036,.006,.006,px,py+.012,-11.816+layer*-.003,stitch);
   }
  }
 }
 const counter={x:0,z:-10,w:9.4,d:1.51};
 const counterStart=root.children.length;
 block(9.16,1.06,1.24,0,.56,counter.z,dark);
 block(9.40,.13,1.51,0,1.15,counter.z,stone);
 block(9.34,.034,.043,0,1.084,counter.z+.668,light);
 block(9.26,.043,.052,0,.134,counter.z+.654,brass);
 for(let i=-34;i<=34;i++)block(.076,.88,.08,i*.132,.61,counter.z+.65,i%3===0?slat:wood);
 const potGeometry=new THREE.CylinderGeometry(.19,.13,.26,12),leafGeometry=new THREE.SphereGeometry(1,9,6);
 const pot=material('#928778'),leaf=material('#628737'),leafLight=material('#87a747');
 for(const x of [-4.09,4.09]){
  const planter=new THREE.Mesh(potGeometry,pot);
  planter.position.set(x,1.349,counter.z+.18);root.add(planter);
  for(let i=0;i<8;i++){
   const angle=i*Math.PI*.25;
   const blade=new THREE.Mesh(leafGeometry,i%2?leaf:leafLight);
   blade.scale.set(.045,.18,.019);
   blade.position.set(x+Math.sin(angle)*.11,1.59,counter.z+.18+Math.cos(angle)*.11);
   blade.rotation.set(Math.cos(angle)*.70,angle,-Math.sin(angle)*.70);
   root.add(blade);
  }
 }
 for(const [x,icon] of [[-3.24,'shirt'],[3.24,'pants']]){
  block(1.02,.70,.049,x,.61,counter.z+.706,dark);
  panel(.69,.54,x,.61,counter.z+.736,128,96,ctx=>{
   ctx.strokeStyle='#ffcf8b';ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';
   ctx.beginPath();
   if(icon==='shirt'){
    ctx.moveTo(37,30);ctx.lineTo(55,19);ctx.quadraticCurveTo(64,31,73,19);ctx.lineTo(91,30);ctx.lineTo(102,46);ctx.lineTo(84,57);ctx.lineTo(80,50);ctx.lineTo(80,78);ctx.lineTo(48,78);ctx.lineTo(48,50);ctx.lineTo(44,57);ctx.lineTo(26,46);ctx.closePath();
   }else{
    ctx.moveTo(48,19);ctx.lineTo(80,19);ctx.lineTo(90,79);ctx.lineTo(73,79);
    ctx.lineTo(64,46);ctx.lineTo(55,79);ctx.lineTo(38,79);ctx.closePath();
    ctx.moveTo(47,30);ctx.lineTo(81,30);
   }
   ctx.stroke();
  });
 }
 for(const x of [-2.36,2.36]){
  block(.53,.061,.40,x,1.25,counter.z-.19,dark);
  block(.085,.26,.09,x,1.41,counter.z-.23,dark);
  block(.82,.46,.095,x,1.64,counter.z-.26,dark);
  block(.72,.36,.014,x,1.65,counter.z-.207,material('#24384d',.34));

 }
 // Put both display phones on the staff-facing side of the checkout.
 const screen=material('#3d5972',.31);
 for(const x of [.22,.62]){
  block(.18,.045,.29,x,1.237,counter.z-.53,dark);
  block(.145,.004,.245,x,1.262,counter.z-.53,screen);
 }
 const station=new THREE.Group();
 station.name='Clair’s checkout counter';
 for(const piece of root.children.slice(counterStart)){
  piece.position.z-=counter.z;
  station.add(piece);
 }
 batch(station);
 station.position.z=counter.z;
 station.scale.set(.74,.82,.86);
 root.add(station);
 batch(root);
 return {...counter,w:counter.w*station.scale.x,d:counter.d*station.scale.z};
}
