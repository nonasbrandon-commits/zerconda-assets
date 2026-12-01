import * as THREE from 'three';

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
 for(const side of [-1,1]){
  const x=side*5.79;
  block(2.83,3.98,.24,x,2.17,-12.43,wood);
  for(let i=-8;i<=8;i++)block(.064,3.90,.055,x+i*.15,2.18,-12.275,slat);
  for(const y of [.74,1.59,2.44,3.29]){
   block(2.61,.076,.54,x,y,-12.04,wood);
   block(2.49,.022,.036,x,y-.049,-11.797,light);
   for(const offset of [-.76,0,.76]){
    const finish=offset===0?brass:dark;
    for(let layer=0;layer<3;layer++)block(.49,.063,.30,x+offset,y+.08+layer*.071,-11.97,layer%2?ivory:finish);
   }
  }
 }
 const counter={x:0,z:-10,w:9.4,d:1.51};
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
 batch(root);
 return counter;
}
