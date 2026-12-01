import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Extend the original textured cloth from mid-thigh and shape it around the shoes.
function extendTrousers(scene){
 const seam=-.40, originalHem=-.50108, hem=-.889;
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const geometry=mesh.geometry;
  const vertices=geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const y=vertices.getY(i);
   if(y>=seam)continue;
   const x=vertices.getX(i),z=vertices.getZ(i);
   const span=THREE.MathUtils.clamp((seam-y)/(seam-originalHem),0,1);
   const weight=span*span*(3-2*span);
   const centerX=x<0?-.095:.073;
   const centerZ=x<0?-.012:-.031;
   vertices.setXYZ(i,centerX+(x-centerX)*(1-.37*weight),
    THREE.MathUtils.lerp(y,THREE.MathUtils.lerp(seam,hem,span),THREE.MathUtils.smoothstep(span,0,.3)),
    centerZ+(z-centerZ)*(1-.37*weight)+.008*weight);
  }
  vertices.needsUpdate=true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
 });
}

export function completeAirfieldAttendant(scene){
 extendTrousers(scene);
 const leather=new THREE.MeshStandardMaterial({color:'#171619',roughness:.48});
 const sole=new THREE.MeshStandardMaterial({color:'#111113',roughness:.83});
 for(const [side,x,z,rotation] of [['left',-.099,-.010,-.10],['right',.071,-.030,.09]]){
  const shoe=new THREE.Group();
  shoe.name=side+' grounded shoe';
  shoe.position.set(x+.005,0,z+.038);
  shoe.rotation.y=rotation;
  const shoeBody=new THREE.Mesh(new RoundedBoxGeometry(.091,.063,.159,4,.026),leather);
  shoeBody.position.y=-.904;
  const outsole=new THREE.Mesh(new RoundedBoxGeometry(.094,.018,.165,4,.008),sole);
  outsole.position.y=-.938;
  shoe.add(shoeBody,outsole);
  scene.add(shoe);
 }
}
