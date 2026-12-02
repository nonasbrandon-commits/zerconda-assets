import * as T from 'three';

const trees=[[-638,-492,6.4],[-637,-514,6.8],[-643,-503,7.5],[-656,-503,7],[-634,-538,5.8],[-634,-467,6]];
const bushes=[[-628,-491],[-630,-495],[-629,-501],[-628,-509],[-630,-513],[-633,-539],[-634,-535],[-630,-470],[-631,-466],[-639,-500],[-639,-506],[-650,-506]];

export function brickTreeBlocks(x,z){
 return trees.some(([tx,tz])=>(x-tx)**2+(z-tz)**2<.55**2);
}

export function createBrickLandscaping(scene,{loadTree,createShrub}){
 const group=new T.Group();
 group.name='Brick Apartments detailed trees and shrubs';
 group.userData.customInterior=true;
 scene.add(group);
 for(let i=0;i<bushes.length;i++){
  const shrub=createShrub({width:1.65+(i%3)*.14,height:.85+(i%4)*.08,seed:733+i*29});
  shrub.position.set(bushes[i][0],.022,bushes[i][1]);
  shrub.rotation.y=i*2.399;
  group.add(shrub);
 }
 async function plant(species,indices){
  const template=await loadTree(species);
  const bounds=new T.Box3().setFromObject(template);
  const center=bounds.getCenter(new T.Vector3()),height=bounds.max.y-bounds.min.y;
  for(const i of indices){
   const [x,z,size]=trees[i],scale=size/height;
   const mature=template.clone(true),anchor=new T.Group();
   anchor.name='Brick Apartments broadleaf tree';
   anchor.position.set(x,.022,z);anchor.rotation.y=i*2.399;
   mature.scale.multiplyScalar(scale);
   mature.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
   anchor.add(mature);group.add(anchor);
  }
 }
 group.userData.ready=Promise.all([plant('small',[1,4,5]),plant('island',[0,2,3])]).catch(error=>{
  console.warn('Brick Apartments trees:',error);
 });
 return group;
}
