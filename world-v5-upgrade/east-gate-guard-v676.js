import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

let source;

function stabilizeHead(model){
 let head;
 const headMeshes=[];
 model.traverse(node=>{
  if(node.isBone&&/Head_06$/.test(node.name))head=node;
  if(node.isSkinnedMesh&&node.material?.name==='Mil_Suit_R5_Head')headMeshes.push(node);
 });
 if(!head||!headMeshes.length)throw Error('Gate guard head rig was not found');
 const inverse=head.matrixWorld.clone().invert();
 const point=new T.Vector3();
 for(const source of headMeshes){
  const geometry=source.geometry.clone();
  const positions=geometry.attributes.position;
  const transform=new T.Matrix4().multiplyMatrices(inverse,source.matrixWorld);
  for(let i=0;i<positions.count;i++){
   source.getVertexPosition(i,point).applyMatrix4(transform);
   positions.setXYZ(i,point.x,point.y,point.z);
  }
  geometry.deleteAttribute('skinIndex');
  geometry.deleteAttribute('skinWeight');
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const replacement=new T.Mesh(geometry,source.material);
  replacement.name='Gate guard head · attached to head joint';
  replacement.frustumCulled=false;
  head.add(replacement);
  source.removeFromParent();
 }
 model.updateMatrixWorld(true);
}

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
  stabilizeHead(model);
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
