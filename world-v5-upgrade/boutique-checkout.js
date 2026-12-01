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
  caption(ctx,'APPAREL   ·   PHONES   ·   ACCESSORIES',512,123,'bold 22px system-ui','#e3bb82');
 });
 block(5.34,1.68,.105,0,2.16,-12.21,brass);
 panel(5.18,1.55,0,2.16,-12.15,896,272,ctx=>{
  const bg=ctx.createRadialGradient(448,170,10,448,170,465);
  bg.addColorStop(0,'#164788');bg.addColorStop(.54,'#071624');bg.addColorStop(1,'#030711');
  ctx.fillStyle=bg;ctx.fillRect(0,0,896,272);
  ctx.strokeStyle='#1c74cf';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(6,164);ctx.lineTo(370,246);ctx.lineTo(890,101);ctx.stroke();
  for(const [index,[x,tilt,tint]] of [[316,-.25,'#7953d3'],[447,.01,'#417ada'],[572,.22,'#74bdd8']].entries()){
   ctx.save();ctx.translate(x,138);ctx.rotate(tilt);
   const body=ctx.createLinearGradient(-46,-102,54,105);
   body.addColorStop(0,tint);body.addColorStop(.65,'#172446');body.addColorStop(1,'#040911');
   ctx.beginPath();ctx.roundRect(-47,-108,94,216,16);ctx.fillStyle=body;ctx.fill();
   ctx.lineWidth=3;ctx.strokeStyle=tint;ctx.stroke();
   ctx.beginPath();ctx.roundRect(-36,-95,35,53,9);ctx.fillStyle='#1c253c';ctx.fill();
   for(const [lx,ly] of [[-25,-84],[-10,-68],[-26,-57]]){
    ctx.beginPath();ctx.arc(lx,ly,6.2,0,Math.PI*2);ctx.fillStyle='#080c18';ctx.fill();ctx.strokeStyle='#90a6c0';ctx.lineWidth=1;ctx.stroke();
   }
   if(index===1)caption(ctx,'Z',14,31,'bold 15px system-ui','#a8c6e0');
   ctx.restore();
  }
 });
 for(const side of [-1,1]){
  const x=side*5.79;
  block(2.83,3.98,.24,x,2.17,-12.43,wood);
  for(let i=-8;i<=8;i++)block(.064,3.90,.055,x+i*.15,2.18,-12.275,slat);
  for(const y of [.74,1.59,2.44,3.29]){
   block(2.61,.076,.54,x,y,-12.04,wood);
   block(2.49,.022,.036,x,y-.049,-11.797,light);
   for(const offset of [-.76,0,.76]){
    const finish=offset===0?brass:dark;
    block(.31,.46,.18,x+offset,y+.27,-11.97,finish);
    block(.235,.328,.024,x+offset,y+.29,-11.865,stone);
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
