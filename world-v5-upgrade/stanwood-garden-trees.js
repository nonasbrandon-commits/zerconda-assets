import * as T from 'three';
import {loadStreetTree} from './street-tree-assets.js?v=20261122-street-v249';
// Reuse the town's detailed tree asset, with two different sizes and rotations.
export function createStanwoodGardenTrees(parent){
 const specs=[{x:-2.2,z:18.2,height:3.1,angle:.35},{x:-5.25,z:17.6,height:2.8,angle:2.1}],root=new T.Group();root.name='Two natural front garden trees';parent.add(root);let loaded=false,error=null;
 const ready=loadStreetTree('small').then(source=>{for(const s of specs){const model=source.clone(true),fit=new T.Group();model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model,true),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),k=s.height/size.y;model.scale.multiplyScalar(k);model.position.set(-center.x*k,-b.min.y*k,-center.z*k);fit.position.set(s.x,.03,s.z);fit.rotation.y=s.angle;fit.add(model);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});root.add(fit);}loaded=true;}).catch(e=>{error=String(e);console.warn('Stanwood garden trees',e)});
 return{root,ready,specs,stats:()=>({loaded,error,count:root.children.length})};
}
