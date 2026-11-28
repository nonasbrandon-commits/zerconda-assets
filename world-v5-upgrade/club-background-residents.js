import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {loadNewResidentBytes} from './new-resident-assets.js?v=491';
export function createClubBackgroundResidents(parent){
 const root=new T.Group();root.name='Club · animated background people';root.position.set(-10.5,.258,0);parent.add(root);root.visible=false;
 let active=false,pending=null,loaded=false,error=null,mixer,count=0,time=0;
 async function load(){if(loaded)return;if(pending)return pending;pending=(async()=>{try{const bytes=await loadNewResidentBytes('club-background'),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'');const remove=[];g.scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)remove.push(o);if(o.isSkinnedMesh){count++;o.frustumCulled=false;}});remove.forEach(o=>o.removeFromParent());g.scene.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(g.scene),size=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());const fit=new T.Group();fit.position.set(-c.x,-bounds.min.y,-c.z);fit.add(g.scene);root.add(fit);mixer=new T.AnimationMixer(g.scene);g.animations.forEach(a=>mixer.clipAction(a).play());loaded=true;}catch(e){error=String(e);}finally{pending=null;}})();return pending;}
 return{root,load,setActive(v){active=!!v;root.visible=active;if(active)load();},update(dt){if(active&&mixer){time+=dt;mixer.update(dt);}},stats:()=>({loaded,error,count,time})};
}
