import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
export function addBoutiqueMirrors(parent,box,getPlayer,origin){
 const brass=new THREE.MeshStandardMaterial({color:'#ad8150',roughness:.4,metalness:.55});
 const warm=new THREE.MeshBasicMaterial({color:'#ffcf90'});
 const reflectedScene=new THREE.Scene();
 reflectedScene.add(new THREE.HemisphereLight(0xffeddd,0x665143,1.8));
 const fill=new THREE.DirectionalLight(0xffe2b9,1.6);
 fill.position.set(origin.x,7,origin.z+4);reflectedScene.add(fill);
 const lights=[...reflectedScene.children];
 let reflecting=false;
 for(const side of [-1,1]){
  const x=side*10.55,z=-12.39;
  box(parent,2.47,3.40,.11,x,2.04,z-.06,brass);
  for(const edge of [-1,1])box(parent,.025,3.20,.02,x+edge*1.18,2.04,z,warm);
  const mirror=new Reflector(new THREE.PlaneGeometry(2.28,3.21),{
   color:0xa39d97,textureWidth:128,textureHeight:192,multisample:0,clipBias:.004,
  });
  mirror.name='Thread & Coast '+(side<0?'left':'right')+' fitting mirror';
  mirror.position.set(x,2.04,z+.012);
  mirror.userData.cameraPassThrough=true;
  parent.add(mirror);
  const draw=mirror.onBeforeRender.bind(mirror);
  let last=-Infinity;
  mirror.onBeforeRender=(renderer,scene,camera)=>{
   const player=getPlayer(),now=performance.now();
   if(reflecting||!player||Math.sign(player.x-origin.x)!==side||
      Math.hypot(player.x-origin.x-x,player.z-origin.z-z)>5.3||now-last<700)return;
   last=now;reflecting=true;
   const avatar=scene.children.find(node=>node.userData.localPlayer);
   reflectedScene.children=[...lights,parent,...(avatar?[avatar]:[])];
   try{draw(renderer,reflectedScene,camera);}finally{
    reflectedScene.children=lights;reflecting=false;
   }
  };
 }
}
