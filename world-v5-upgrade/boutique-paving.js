import * as THREE from 'three';

export function createBoutiquePaving(){
 const size=512;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');
 const lightCanvas=document.createElement('canvas');
 lightCanvas.width=lightCanvas.height=128;
 const light=lightCanvas.getContext('2d');
 let seed=18874;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const tones=['#9b8a78','#a18f7a','#a79885','#938372','#988778','#ab9a86'];
 const joint='#6f665c';
 ctx.fillStyle=joint;
 ctx.fillRect(0,0,size,size);
 function stone(x,y,w,h){
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const palette=tones[Math.floor(random()*tones.length)];
  ctx.fillStyle=palette;ctx.fillRect(x,y,w,h);
  for(let i=0;i<8;i++){
   const px=x+random()*w,py=y+random()*h,r=15+random()*39;
   const cloud=ctx.createRadialGradient(px,py,0,px,py,r);
   cloud.addColorStop(0,i%2?'#4f433420':'#eddbc040');cloud.addColorStop(1,'#a9968100');
   ctx.fillStyle=cloud;ctx.fillRect(x,y,w,h);
  }
  for(let i=0;i<115;i++){
   ctx.fillStyle=i%2?'#523e2d21':'#f9ead526';
   ctx.fillRect(x+random()*w,y+random()*h,.35+random()*2,.3+random()*1.4);
  }
  ctx.fillStyle='#f6e5cd4d';ctx.fillRect(x,y,w,1);
  ctx.fillStyle='#50403064';ctx.fillRect(x,y+h-1,w,1);
  ctx.restore();
 }
 for(let row=0;row<10;row++){
  for(let col=-1;col<8;col++){
   const x=16+col*64+(row%2)*32;
   const left=Math.max(x,16),right=Math.min(x+62.5,496);
   if(right>left)stone(left,1+row*51.2,right-left,49.7);
  }
  stone(1,1+row*51.2,13,49.8);
  stone(498,1+row*51.2,13,49.8);
 }
 light.fillStyle='#000';light.fillRect(0,0,128,128);
 light.globalCompositeOperation='screen';
 for(const [x,y,rx,ry,strength] of [[31,8,27,68,.74],[66,14,24,55,.88],[97,7,24,65,.74],[67,52,19,34,.32]]){
  light.save();light.translate(x,y);light.scale(rx,ry);
  const halo=light.createRadialGradient(0,0,0,0,0,1);
  halo.addColorStop(0,'rgba(255,165,72,'+strength+')');
  halo.addColorStop(.31,'rgba(230,136,57,'+strength*.69+')');
  halo.addColorStop(1,'rgba(0,0,0,0)');
  light.fillStyle=halo;light.fillRect(-1,-1,2,2);light.restore();
 }
 const map=new THREE.CanvasTexture(canvas);
 const glow=new THREE.CanvasTexture(lightCanvas);
 for(const texture of [map,glow]){texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;}
 return new THREE.MeshStandardMaterial({
  name:'Thread & Coast warm stone entrance paving',
  map,roughness:.49,metalness:.04,emissive:'#e9b073',emissiveMap:glow,emissiveIntensity:.40,
 });
}
