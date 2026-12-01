import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {WINDOW_OUTFITS,createWindowCap} from './fashion-outfits.js?v=588';

export function createBoutiqueDisplays(parent, {interior=false}={}){
 const root=new THREE.Group();
 root.name=interior?'Thread & Coast perimeter displays':'Thread & Coast storefront outfit displays';
 parent.add(root);
 const mat=(color,roughness=.64,metalness=.04)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const charcoal=mat('#232323'),walnut=mat('#5e402e'),brass=mat('#b68850',.35,.6),porcelain=mat('#e7e2d9',.42);
 const glow=new THREE.MeshBasicMaterial({color:'#ffcb88'}),blue=new THREE.MeshBasicMaterial({color:'#5ab4f3'});
 const rounded=new RoundedBoxGeometry(1,1,1,2,.075),ball=new THREE.SphereGeometry(1,16,12);
 function shape(g,geometry,material,x,y,z,sx,sy,sz){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
  mesh.receiveShadow=true;g.add(mesh);return mesh;
 }
 const box=(g,x,y,z,w,h,d,m)=>shape(g,rounded,m,x,y,z,w,h,d);
 const oval=(g,x,y,z,w,h,d,m)=>shape(g,ball,m,x,y,z,w,h,d);
 function label(g,text,x,y,z,width,height){
  const c=document.createElement('canvas');c.width=512;c.height=128;
  const a=c.getContext('2d');a.fillStyle='#101d29';a.fillRect(0,0,512,128);
  a.strokeStyle='#66aadc';a.lineWidth=4;a.strokeRect(6,6,500,116);
  a.textAlign='center';a.textBaseline='middle';a.fillStyle='#f4ece1';a.font='bold 42px system-ui';
  a.fillText(text,256,64,472);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  shape(g,new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}),x,y,z,1,1,1);
 }
 function mannequin(g,outfit){
  const top=mat(outfit.shirt,outfit.cut==='jacket'?.38:.76),pants=mat(outfit.pants,.79),shoes=mat(outfit.shoes,.51);
  const light=mat('#eae5d9'),stitch=mat(new THREE.Color(outfit.shirt).multiplyScalar(1.55));
  const female=outfit.collection==='Women',waist=female?.27:.32;
  const torso=new THREE.LatheGeometry([
   new THREE.Vector2(0,0),new THREE.Vector2(waist,.015),new THREE.Vector2(waist*.94,.16),
   new THREE.Vector2(.37,.48),new THREE.Vector2(.35,.59),new THREE.Vector2(.16,.65),new THREE.Vector2(0,.66),
  ],20);
  oval(g,0,1.12,0,.30,.20,.17,pants);
  if(female)oval(g,0,1.36,0,.26,.25,.16,porcelain);
  shape(g,torso,top,0,female?1.40:1.18,0,1,female?.71:1,.57);
  oval(g,0,1.89,0,.115,.15,.11,porcelain);
  oval(g,0,2.10,0,.162,.22,.15,porcelain);
  const cap=createWindowCap(outfit);
  if(cap){cap.scale.setScalar(1.34);cap.position.set(0,2.205,0);g.add(cap);}
  for(const s of [-1,1]){
   const arm=oval(g,s*.385,1.52,0,.102,.35,.104,top);arm.rotation.z=s*.16;
   oval(g,s*.442,1.17,.012,.067,.12,.051,porcelain);
   const leg=oval(g,s*.148,.685,0,.142,.57,.15,pants);leg.rotation.z=s*.039;
   box(g,s*.155,.106,.066,.237,.14,.34,shoes);
   box(g,s*.155,.033,.066,.241,.039,.357,light);
   if(outfit.cut==='jacket'||outfit.cut==='formal'){
    const lapel=box(g,s*.118,1.65,.179,.077,.29,.020,stitch);lapel.rotation.z=s*.37;
   }
   if(outfit.cut==='track'||outfit.cut==='active'){
    box(g,s*.469,1.50,.06,.018,.42,.025,light);
    box(g,s*.262,.67,.09,.020,.74,.025,light);
   }
   if(outfit.cut==='jacket'||outfit.cut==='wrap'){
    box(g,s*.146,.62,.135,.145,.045,.025,mat('#8a99a0'));
   }
  }
  if(outfit.cut==='jacket'||outfit.cut==='formal'){
   box(g,0,1.58,.19,.15,.38,.028,light);
   for(let i=0;i<3;i++)oval(g,.085,1.22+i*.09,.202,.015,.015,.012,brass);
  }
  if(outfit.cut==='wrap'){
   const knot=oval(g,0,1.44,.202,.071,.045,.03,top);knot.rotation.z=.35;
  }
  if(outfit.cut==='hoodie'||outfit.cut==='track'){
   oval(g,0,1.83,-.086,.206,.16,.14,top);
   for(const x of [-.046,.046])box(g,x,1.67,.201,.015,.24,.014,stitch);
  }
 }
 for(let index=0;index<WINDOW_OUTFITS.length;index++){
  const outfit=WINDOW_OUTFITS[index],side=index<3?-1:1,i=index%3;
  const bay=new THREE.Group();bay.name=outfit.name+' storefront outfit';
  root.add(bay);
  if(interior){bay.position.set(side*8.8,0,5.7-i*5.2);bay.rotation.y=-side*Math.PI*.5;}
  else bay.position.set(side*7.55+(i-1)*3.06,.33,-.98);
  const trim=interior?2.48:2.84;
  box(bay,0,1.51,-.94,trim,3.06,.12,charcoal);
  for(const sign of [-1,1]){
   box(bay,sign*(trim/2-.075),1.52,-.86,.08,3.05,.16,walnut);
   box(bay,sign*(trim/2-.17),1.55,-.797,.014,2.87,.018,glow);
  }
  for(const shelf of [.54,1.79,2.64]){
   box(bay,0,shelf,-.68,trim-.36,.075,.42,walnut);
   box(bay,0,shelf-.049,-.47,trim-.39,.022,.019,glow);
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*.39;
   const garment=mat(WINDOW_OUTFITS[(index+j+1)%6].shirt);
   box(bay,x,2.19,-.62,.27,.49,.106,garment);
   box(bay,x,.69,-.56,.31,.10,.23,garment);
  }
  box(bay,0,.105,.02,1.09,.18,.76,charcoal);
  box(bay,0,.045,.407,1.1,.045,.027,glow);
  const figure=new THREE.Group();figure.name='Mannequin · '+outfit.name;figure.position.set(0,.19,.02);bay.add(figure);
  mannequin(figure,outfit);
  label(bay,outfit.name,0,2.93,-.76,2.05,.28);
  box(bay,0,.27,-.817,trim-.38,.025,.025,blue);
 }
 return root;
}
