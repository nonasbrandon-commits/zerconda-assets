import * as THREE from "three";
const line='Welcome to Thread and Coast.';

export function createFloorGreeting(name,notify){
 let clip,near=false;
 const say=()=>{
  if(!clip){
   clip=new Audio(new URL('./floor-welcome-v609.mp3',import.meta.url).href);
   clip.preload='none';
  }
  if(!clip.paused)return;
  notify(name+': '+line);
  clip.currentTime=0;
  clip.play()?.catch(()=>{});
 };
 return {
  say,
  update(distance,present){
   if(!present||distance>5.5){near=false;return;}
   if(distance<3.5&&!near){near=true;say();}
  },
 };
}

let faceTexture;

export function refineStylistFace(model){
 const targets=[];
 model.traverse(mesh=>{
  if(mesh.isMesh&&/Lindsey face head/i.test(mesh.material?.name))targets.push(mesh);
 });
 if(!targets.length)return;
 if(!faceTexture){
  faceTexture=new Promise((resolve,reject)=>{
   const artwork=new Image();
   artwork.onload=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=artwork.naturalWidth;
    canvas.height=artwork.naturalHeight;
    canvas.getContext('2d').drawImage(artwork,0,0);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.flipY=false;
    map.anisotropy=4;
    map.userData.keepSharp=true;
    resolve(map);
   };
   artwork.onerror=reject;
   artwork.src=new URL('./claire-face-v609.webp',import.meta.url).href;
  });
 }
 faceTexture.then(map=>{
  for(const mesh of targets){
   const material=mesh.material.clone();
   material.map=map;
   material.emissive.set('#eac4a2');
   material.emissiveMap=map;
   material.emissiveIntensity=.07;
   mesh.material=material;
  }
 }).catch(()=>{});
}
