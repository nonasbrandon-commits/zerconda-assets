import * as T from 'three';

const site={x:-312,z:-919,y:.022,yaw:Math.PI-.76,width:9.76,depth:11.27};
const sin=Math.sin(site.yaw),cos=Math.cos(site.yaw);

function within(x,z,halfWidth,halfDepth){
 const dx=x-site.x,dz=z-site.z;
 return Math.abs(dx*cos-dz*sin)<halfWidth&&Math.abs(dx*sin+dz*cos)<halfDepth;
}

export function northWoodsCabinClears(x,z,pad=0){
 return within(x,z,site.width/2+pad+.6,site.depth/2+pad+.7);
}

export function installNorthWoodsCabin(forest,loadModel){
 const root=new T.Group();
 root.name='North Woods uploaded cabin';
 root.position.set(site.x,site.y,site.z);
 root.rotation.y=site.yaw;
 forest.add(root);
 let loaded=false;
 root.userData.ready=loadModel(new URL('./north-woods-cabin-v729.glb',import.meta.url).href).then(({scene})=>{
  const bounds=new T.Box3().setFromObject(scene);
  if(bounds.isEmpty())throw new Error('Cabin has no renderable geometry');
  const center=bounds.getCenter(new T.Vector3());
  scene.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));
  scene.traverse(node=>{
   if(!node.isMesh)return;
   node.castShadow=true;
   node.receiveShadow=true;
  });
  root.add(scene);
  loaded=true;
 }).catch(error=>console.warn('North Woods cabin:',error));
 return {blocks:(x,z)=>loaded&&within(x,z,site.width*.45,site.depth*.47)};
}
