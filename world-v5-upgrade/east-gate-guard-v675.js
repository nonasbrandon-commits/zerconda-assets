import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

let source;

export function createEastGateGuard(){
 const root=new T.Group();
 root.name='Tactical guard · east gate';
 root.userData.dynamicScenery=true;
 let mixer,ready;
 const load=()=>ready??=(source??=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .loadAsync(new URL('./east-gate-guard-v675.glb',import.meta.url).href)).then(asset=>{
  const model=clone(asset.scene);
  const fitting=new T.Group();
  fitting.add(model);
  mixer=new T.AnimationMixer(model);
  const idle=asset.animations[0];
  if(idle){mixer.clipAction(idle).play();mixer.update(0);}
  fitting.updateMatrixWorld(true);
  model.traverse(mesh=>{
   if(!mesh.isMesh)return;
   if(mesh.material?.name==="HeadphonesT")mesh.visible=false;
   mesh.frustumCulled=false;
   mesh.receiveShadow=true;
   for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
    for(const texture of Object.values(material)){
     if(!texture?.isTexture)continue;
     texture.userData.preserveAuthoredAtlas=true;
     texture.anisotropy=8;
    }
   }
  });
  const bounds=new T.Box3().setFromObject(fitting,true);
  const center=bounds.getCenter(new T.Vector3());
  const scale=1.84/(bounds.max.y-bounds.min.y);
  if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid gate guard dimensions');
  fitting.scale.setScalar(scale);
  fitting.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  root.add(fitting);
  return true;
 }).catch(error=>{console.warn('East gate guard:',error);return false;});
 return {root,load,update(dt){load();mixer?.update(Math.min(dt,.08));}};
}
