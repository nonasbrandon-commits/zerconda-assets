import * as THREE from 'three';

export const EAST_PASSAGE={x:618,z:-657};
export function addEastPassageTerrace(root){
 const slate=new THREE.MeshStandardMaterial({color:0x414a4d,roughness:.88});
 const stone=new THREE.MeshStandardMaterial({color:0x716b61,roughness:.94});
 const gravel=new THREE.MeshStandardMaterial({color:0x82776a,roughness:1});
 const leaves=new THREE.MeshStandardMaterial({color:0x465d36,roughness:1,flatShading:true});
 const light=new THREE.MeshBasicMaterial({color:0xffcf8b});
 const obstacles=[];
 const box=(w,h,d,x,y,z,material,solid=false)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.receiveShadow=true;root.add(m);
  if(solid)obstacles.push([x,z,w/2,d/2]);
 };
 box(4.5,.08,8,0,.015,-15.9,slate);
 box(18,.09,20,0,.014,-28.2,gravel);
 for(let row=0;row<11;row++)for(let side=-1;side<=1;side++){
  box(1.18,.05,1.42,side*1.21,.067,-19.2-row*1.62,slate);
 }
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const z=-21-i*4.4,x=side*(i%2?5.4:6.2);
  box(2.2,.52,1.6,x,.26,z,stone,true);
  for(let j=-1;j<2;j++){
   const plant=new THREE.Mesh(new THREE.IcosahedronGeometry(.62,1),leaves);
   plant.position.set(x+j*.55,.76,z+Math.sin(j*2+i)*.24);plant.scale.y=1.25;root.add(plant);
  }
  box(.18,.88,.18,side*2.2,.44,z,slate,true);
  box(.24,.16,.24,side*2.2,.9,z,light);
 }
 // An open overlook framed by low stone walls leaves the center of the trail free.
 for(const side of [-1,1]){
  box(3.1,.75,.40,side*5.8,.375,-36.5,stone,true);
  box(2.5,.14,.55,side*4.5,.49,-32,stone,true);
 }
 return {blocks(x,z){return obstacles.some(([cx,cz,hx,hz])=>Math.abs(x-cx)<hx+.28&&Math.abs(z-cz)<hz+.28);}};
}
