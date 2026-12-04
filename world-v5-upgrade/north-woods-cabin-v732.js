import * as T from 'three';

const site={x:-312,z:-919,y:.022,yaw:Math.PI-.76,width:9.76,depth:11.27};
const sin=Math.sin(site.yaw),cos=Math.cos(site.yaw);
const porchY=.208,wallFront=4.198,porchFront=5.62;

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
 const traveler=new T.Group();
 traveler.name='Rugged winter traveler';
 traveler.position.set(1.58,porchY,4.57);
 traveler.rotation.y=.06;
 root.add(traveler);
 let loaded=false,travelerLoaded=false;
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
 traveler.userData.ready=loadModel(new URL('./north-woods-traveler-v731.glb',import.meta.url).href).then(({scene})=>{
  const bounds=new T.Box3().setFromObject(scene);
  const height=bounds.max.y-bounds.min.y;
  if(!(height>0))throw new Error('Traveler has no renderable geometry');
  const scale=1.84/height,center=bounds.getCenter(new T.Vector3());
  scene.scale.multiplyScalar(scale);
  scene.position.sub(new T.Vector3(center.x,bounds.min.y,center.z).multiplyScalar(scale));
  scene.traverse(node=>{
   if(!node.isMesh)return;
   node.castShadow=true;
   node.receiveShadow=true;
  });
  const lean=new T.Group();
  lean.rotation.x=-.137;
  lean.add(scene);
  const leaningBounds=new T.Box3().setFromObject(lean);
  lean.position.y=-leaningBounds.min.y;
  traveler.add(lean);
  travelerLoaded=true;
 }).catch(error=>console.warn('North Woods traveler:',error));
 const travelerX=site.x+traveler.position.x*cos+traveler.position.z*sin;
 const travelerZ=site.z-traveler.position.x*sin+traveler.position.z*cos;
 return {
  blocks(x,z){
   const dx=x-site.x,dz=z-site.z;
   const localX=dx*cos-dz*sin,localZ=dx*sin+dz*cos;
   return (loaded&&Math.abs(localX)<site.width*.45&&localZ>-site.depth*.47&&localZ<wallFront)||
    (travelerLoaded&&(x-travelerX)**2+(z-travelerZ)**2<.40**2);
  },
  heightAt(x,z){
   const dx=x-site.x,dz=z-site.z,localZ=dx*sin+dz*cos;
   if(loaded&&Math.abs(dx*cos-dz*sin)<4.8&&localZ>=wallFront&&localZ<=porchFront)return site.y+porchY;
   return null;
  },
  travelerPosition:()=>travelerLoaded?{x:travelerX,z:travelerZ}:null
 };
}
