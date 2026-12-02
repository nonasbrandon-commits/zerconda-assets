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

function lowerForearms(scene){
 const arms=[-1,1].map(side=>{
  const elbow=new THREE.Vector3(side*.182,-.076,-.047);
  const direction=new THREE.Vector3(side*.105,.048,.171).normalize();
  const resting=new THREE.Vector3(side*.041,-.20,.032).normalize();
  const rotation=new THREE.Quaternion().setFromUnitVectors(direction,resting);
  return {elbow,rotation,resting,side};
 });
 const position=new THREE.Vector3(),rest=new THREE.Vector3(),normal=new THREE.Vector3(),turnedNormal=new THREE.Vector3();
 const turn=new THREE.Quaternion();
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const geometry=mesh.geometry;
  const vertices=geometry.attributes.position,normals=geometry.attributes.normal;
  for(let i=0;i<vertices.count;i++){
   position.fromBufferAttribute(vertices,i);
   const lateral=Math.abs(position.x);
   if(lateral<.155||position.y>.075||position.y<-.16||position.z<-.06)continue;
   const {elbow,rotation,resting,side}=arms[position.x<0?0:1];
   const forward=THREE.MathUtils.smoothstep(position.z,-.060,.072);
   const outer=THREE.MathUtils.smoothstep(lateral,.153,.217);
   const sleeve=THREE.MathUtils.smoothstep(position.y,-.16,-.10)
    *(1-THREE.MathUtils.smoothstep(position.y,.025,.075));
   const weight=forward*outer*sleeve;
   const wrist=THREE.MathUtils.smoothstep(lateral,.205,.274)
    *THREE.MathUtils.smoothstep(position.z,.017,.090);
   turn.setFromAxisAngle(resting,side*wrist*1.30).multiply(rotation);
   rest.copy(position).sub(elbow).applyQuaternion(turn).add(elbow);
   position.lerp(rest,weight);
   vertices.setXYZ(i,position.x,position.y,position.z);
   if(normals){
    normal.fromBufferAttribute(normals,i);
    turnedNormal.copy(normal).applyQuaternion(turn);
    normal.lerp(turnedNormal,weight).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
   }
  }
  vertices.needsUpdate=true;
  if(normals)normals.needsUpdate=true;
 });
}

export function completeAirfieldAttendant(scene){
 lowerForearms(scene);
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
