import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const furnitureBounds=[
 [-7.88,-1,-1.53,1.0], // sectional
 [-7.88,-5.88,1.0,3.0], // chaise extension
 [-1.37,.63,1.12,3.84], // armchair
 [-4.97,-2.37,1.81,3.43] // ottoman
];

export function createPowersportsLounge(parent,solids){
 const seats=[];
 let loading=false,ready=false,disposed=false,retryAt=0;
 const url=new URL('./assets/powersports-sofa-set-v544.glb',import.meta.url).href;

 async function load(){
  loading=true;
  try{
   const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
   if(disposed)return;
   // The uploaded set includes a studio wall and floor. Keep the rug and furniture.
   const studio=[];
   scene.traverse(o=>{if(o.isMesh&&/^Plane004/.test(o.name))studio.push(o);});
   for(const mesh of studio)mesh.removeFromParent();
   const size=new T.Box3().setFromObject(scene,true);
   const center=size.getCenter(new T.Vector3());
   const scale=.60;
   const modelToRoom=new T.Vector3();
   for(const side of [-1,1]){
    const lounge=new T.Group();
    lounge.name=side<0?'Powersports · west lounge set':'Powersports · east lounge set';
    lounge.position.set(side*11.18,.006,.48);
    lounge.rotation.y=-side*Math.PI/2;
    const model=scene.clone(true);
    model.scale.setScalar(scale);
    model.position.set(-center.x*scale,-size.min.y*scale,-center.z*scale);
    model.traverse(o=>{if(o.isMesh){o.castShadow=!o.name.startsWith('Plane');o.receiveShadow=true;}});
    lounge.add(model);parent.add(lounge);
    const room=(x,y,z)=>parent.worldToLocal(model.localToWorld(modelToRoom.set(x,y,z))).clone();
    for(const [x0,x1,z0,z1] of furnitureBounds){
     const a=room(x0,0,z0),b=room(x1,0,z1);
     solids.push({x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:Math.abs(a.x-b.x),d:Math.abs(a.z-b.z)});
    }
    for(const x of [-4.88,-2.88]){
     const location=model.localToWorld(new T.Vector3(x,.74,.48));
     seats.push({x:location.x,z:location.z,sitHeight:location.y,hipOffset:.11,facing:parent.rotation.y+lounge.rotation.y,kind:'Powersports sofa'});
    }
   }
   ready=true;
  }catch(error){
   retryAt=performance.now()+15000;
   console.warn('Powersports lounge:',error.message);
  }finally{loading=false;}
 }

 return {
  seats,
  update(near){
   if(near&&!loading&&!ready&&!disposed&&performance.now()>=retryAt)void load();
  },
  dispose(){disposed=true;seats.length=0;}
 };
}
