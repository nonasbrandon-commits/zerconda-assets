import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export function addOrchardProduceVisitor(farm){
 const visitor=new T.Group();
 visitor.name='Orchard produce stand visitor';
 visitor.position.set(-4.83,.003,8.91);
 visitor.rotation.y=.47;
 visitor.userData.dynamicScenery=true;
 farm.add(visitor);
 visitor.userData.ready=new GLTFLoader().loadAsync(new URL('./orchard-produce-visitor-v670.glb',import.meta.url).href).then(({scene})=>{
  const bounds=new T.Box3().setFromObject(scene),center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(height)||height<.1)throw Error('Invalid visitor dimensions');
  const scale=1.69/height;
  const model=new T.Group();
  model.scale.setScalar(scale);
  model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  model.add(scene);

  scene.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.receiveShadow=true;
   for(const texture of Object.values(mesh.material)){
    if(!texture?.isTexture)continue;
    texture.anisotropy=8;
    texture.userData.preserveAuthoredAtlas=true;
   }
  });
  visitor.add(model);
  return true;
 }).catch(error=>{console.warn('Orchard visitor:',error);return false;});
 return visitor;
}
