import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createHouseScanRig} from './house-scan-rig.js?v=534';

const route=[
 [-10.5,17],[-10.5,3],[-36.5,3],[-36.5,-31.5],[36.5,-31.5],
 [36.5,3],[10.5,3],[10.5,28],[-10.5,28],
];
const stops=new Map([[0,1.8],[2,.9],[4,1.3],[6,1.5]]);

export function addOrchardFarmer(farm){
 const actor=new T.Group();
 actor.name='Straw hat orchard farmer';
 actor.userData.dynamicScenery=true;
 actor.position.set(route[0][0],.004,route[0][1]);
 actor.rotation.y=Math.PI;
 farm.add(actor);
 let rig,loading=false,index=1,wait=.8;
 function load(){
  loading=true;
  new GLTFLoader().loadAsync(new URL('./orchard-farmer-v662.glb',import.meta.url).href).then(({scene})=>{
   const bounds=new T.Box3().setFromObject(scene);
   const height=bounds.max.y-bounds.min.y;
   if(!Number.isFinite(height)||height<.1)throw Error('Invalid farmer dimensions');
   const center=bounds.getCenter(new T.Vector3()),scale=1.86/height;
   const model=new T.Group();
   model.scale.setScalar(scale);
   model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
   model.add(scene);actor.add(model);
   scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
     if(material.map){material.map.anisotropy=8;material.map.userData.preserveDetail=true;}
    }
   });
   rig=createHouseScanRig(model,actor,{stride:1.03,footLift:.075});
   actor.userData.walkReady=true;
  }).catch(error=>{console.warn('Orchard farmer:',error);});
 }
 return (dt,player)=>{
  const localX=player.x-farm.position.x,localZ=player.z-farm.position.z;
  const nearby=Math.abs(localX)<145&&Math.abs(localZ)<145;
  if(!nearby)return;
  if(!loading)load();
  if(!rig)return;
  dt=Math.min(.08,Math.max(dt,0));
  let moved=0;
  if(wait>0)wait=Math.max(0,wait-dt);
  else {
   const [x,z]=route[index],dx=x-actor.position.x,dz=z-actor.position.z;
   const remainder=Math.hypot(dx,dz);
   if(remainder<.005){
    wait=stops.get(index)??0;
    index=(index+1)%route.length;
   }else{
    const heading=Math.atan2(dx,dz);
    const delta=Math.atan2(Math.sin(heading-actor.rotation.y),Math.cos(heading-actor.rotation.y));
    actor.rotation.y+=T.MathUtils.clamp(delta,-2.8*dt,2.8*dt);
    const ahead=(localX-actor.position.x)*dx+(localZ-actor.position.z)*dz>0;
    const yielding=ahead&&Math.hypot(localX-actor.position.x,localZ-actor.position.z)<.73;
    if(!yielding&&Math.abs(delta)<.46){
     moved=Math.min(remainder,.98*dt);
     actor.position.x+=dx/remainder*moved;
     actor.position.z+=dz/remainder*moved;
    }
   }
  }
  rig.update(dt,moved);
 };
}
