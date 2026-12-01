import {mountOutfitViews} from './boutique-outfit-views.js?v=601';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {WINDOW_OUTFITS,createWindowCap} from './fashion-outfits.js?v=600';

export function createBoutiqueDisplays(parent, {interior=false}={}){
 const root=new THREE.Group();
 root.name=interior?'Thread & Coast perimeter displays':'Thread & Coast storefront outfit displays';
 parent.add(root);
 const mat=(color,roughness=.64,metalness=.04)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const charcoal=mat('#232323'),walnut=mat('#5e402e'),brass=mat('#b68850',.35,.6),porcelain=mat('#e7e2d9',.42);
 const glow=new THREE.MeshBasicMaterial({color:'#ffcb88'}),blue=new THREE.MeshBasicMaterial({color:'#5ab4f3'});
 const rounded=new RoundedBoxGeometry(1,1,1,1,.075),ball=new THREE.SphereGeometry(1,16,12);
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
 const fabricCanvas=document.createElement('canvas');fabricCanvas.width=fabricCanvas.height=64;
 const fabricCtx=fabricCanvas.getContext('2d'),pixels=fabricCtx.createImageData(64,64);
 for(let i=0;i<64*64;i++){
  const x=i%64,y=i>>6;
  const grain=240+((x*19+y*37+x*y)%16)-(x%3===0?9:0)-(y%3===0?5:0);
  pixels.data.set([grain,grain,grain,255],i*4);
 }
 fabricCtx.putImageData(pixels,0,0);
 const weave=new THREE.CanvasTexture(fabricCanvas);weave.colorSpace=THREE.SRGBColorSpace;
 weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(2.4,2.4);
 function mannequin(g,outfit){
  const top=mat(outfit.shirt,outfit.cut==='jacket'?.38:.76),pants=mat(outfit.pants,.79),shoes=mat(outfit.shoes,.51);
  top.map=weave;pants.map=weave;
  const light=mat('#eae5d9'),stitch=mat(new THREE.Color(outfit.shirt).multiplyScalar(1.55));
  const female=outfit.collection==='Women',waist=female?.24:outfit.cut==='hoodie'?.34:.30;
  const denim=outfit.cut==='jacket'||outfit.cut==='wrap';
  const fitted=outfit.cut==='wrap'||outfit.cut==='active';
  const cuff=outfit.cut==='hoodie'||outfit.cut==='track';
  const legProfile=new THREE.LatheGeometry([
   new THREE.Vector2(.085,0),new THREE.Vector2(cuff?.098:.108,.07),new THREE.Vector2(fitted?.095:.113,.30),
   new THREE.Vector2(fitted?.111:.124,.51),new THREE.Vector2(cuff?.144:.133,.79),
   new THREE.Vector2(.144,1.00),new THREE.Vector2(.131,1.07),
  ],16);
  const belt=mat('#48342c');
  const seam=mat(new THREE.Color(outfit.pants).multiplyScalar(1.42));
  const cuffMaterial=mat(new THREE.Color(outfit.shirt).multiplyScalar(.77));
  const torsoBase=fitted?1.43:1.18;
  const torso=new THREE.LatheGeometry([
   new THREE.Vector2(0,0),new THREE.Vector2(waist,.015),new THREE.Vector2(waist*.94,.16),
   new THREE.Vector2(.37,.48),new THREE.Vector2(.35,.59),new THREE.Vector2(.16,.65),new THREE.Vector2(0,.66),
  ],20);
  oval(g,0,1.13,0,.275,.157,.154,pants);
  if(female)oval(g,0,1.36,0,.26,.25,.16,porcelain);
  shape(g,torso,top,0,torsoBase,0,1,fitted?.68:1,.57);
  oval(g,0,1.89,0,.115,.15,.11,porcelain);
  oval(g,0,2.10,0,.162,.22,.15,porcelain);
  const cap=createWindowCap(outfit);
  if(cap){cap.scale.setScalar(1.34);cap.position.set(0,2.205,0);g.add(cap);}
  for(const s of [-1,1]){
   const arm=oval(g,s*.376,1.53,0,cuff?.117:fitted?.081:.097,.326,.098,top);arm.rotation.z=s*.16;
   oval(g,s*.442,1.17,.012,.067,.12,.051,porcelain);
   const leg=shape(g,legProfile,pants,s*.148,.14,0,1,1,1.03);leg.rotation.z=s*.039;
   if(cuff)oval(g,s*.154,.166,.009,.10,.055,.112,pants);
   if(denim){
    box(g,s*.235,.84,.101,.012,.46,.019,seam).rotation.z=s*.13;
    for(let i=0;i<4;i++)oval(g,s*.153,.57+i*.022,.151,.051-i*.004,.006,.006,seam);
   }
   if(outfit.cut==='jacket'||cuff)oval(g,s*.415,1.249,.008,.108,.049,.102,cuffMaterial);
   box(g,s*.155,.106,.066,.237,.14,.34,shoes);
   box(g,s*.155,.033,.066,.241,.039,.357,light);
   if(outfit.cut==='jacket'||outfit.cut==='formal'){
    const lapel=box(g,s*.118,1.65,.179,.077,.29,.020,stitch);lapel.rotation.z=s*.37;
   }
   if(outfit.cut==='track'||outfit.cut==='active'){
    box(g,s*.469,1.50,.06,.018,.42,.025,light);
    box(g,s*.262,.67,.09,.020,.74,.025,light);
   }
   if(denim){
    const fray=oval(g,s*.155,.62,.133,.081,.036,.018,light);
    fray.rotation.z=s*.09;
    oval(g,s*.155,.62,.147,.061,.021,.009,porcelain);
   }
   if(outfit.cut==='hoodie')box(g,s*.209,.89,.091,.089,.171,.099,pants);
  }
  if(outfit.cut==='jacket'||outfit.cut==='formal'){
   box(g,0,1.58,.19,.15,.38,.028,light);
   for(let i=0;i<3;i++)oval(g,.085,1.22+i*.09,.202,.015,.015,.012,brass);
   if(outfit.cut==='jacket')for(const side of [-1,1]){
    box(g,side*.162,1.33,.172,.128,.022,.027,stitch).rotation.z=side*.31;
    box(g,side*.148,1.56,.186,.142,.017,.022,brass);
   }
  }
  if(denim||outfit.cut==='formal'){
   box(g,0,1.225,.154,.395,.039,.032,belt);
   box(g,0,1.226,.18,.061,.039,.015,brass);
  }
  if(outfit.cut==='formal')box(g,.163,1.64,.204,.085,.022,.010,light);
  if(outfit.cut==='wrap'){
   const knot=oval(g,0,1.44,.202,.071,.045,.03,top);knot.rotation.z=.35;
  }
  if(cuff){
   oval(g,0,1.83,-.086,.206,.16,.14,top);
   if(outfit.cut==='hoodie'){
    oval(g,0,1.36,.16,.155,.081,.044,top);
    for(const x of [-.046,.046])box(g,x,1.67,.201,.015,.24,.014,stitch);
   }else box(g,0,1.51,.215,.012,.56,.012,stitch);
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
  box(bay,0,.105,.02,1.28,.18,.83,charcoal);
  box(bay,0,.045,.436,1.25,.025,.022,glow);
  box(bay,0,2.85,-.455,trim-.42,.035,.035,glow);
  box(bay,0,.045,.407,1.1,.045,.027,glow);
  const figure=new THREE.Group();figure.name='Mannequin · '+outfit.name;figure.position.set(0,.19,.02);bay.add(figure);
  mountOutfitViews(figure,outfit,()=>mannequin(figure,outfit));
  label(bay,outfit.name,0,2.93,-.76,2.05,.28);
  box(bay,0,.27,-.817,trim-.38,.025,.025,blue);
 }
 return root;
}
