import * as T from 'three';

export function addNorthWoodsSnags(forest, positions, load){
 const stand=new T.Group();
 stand.name='North Woods weathered standing snags';
 forest.add(stand);
 stand.userData.ready=load(new URL('./north-woods-snags-v724.glb',import.meta.url).href).then(({scene})=>{
  scene.updateMatrixWorld(true);
  const samples=[];
  scene.traverse(mesh=>{
   if(!mesh.isMesh||!/Tree_Trunk/i.test(mesh.name))return;
   const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
   geometry.computeBoundingBox();
   const bounds=geometry.boundingBox,center=bounds.getCenter(new T.Vector3());
   geometry.translate(-center.x,-bounds.min.y,-center.z);
   samples.push({geometry,material:mesh.material,height:bounds.max.y-bounds.min.y});
  });
  if(!samples.length)throw new Error('No trunk meshes in the snag asset');
  const dummy=new T.Object3D();
  samples.forEach(({geometry,material,height},variant)=>{
   const placements=positions.filter((_,index)=>index%samples.length===variant);
   if(!placements.length){geometry.dispose();return;}
   const mesh=new T.InstancedMesh(geometry,material,placements.length);
   mesh.name='Weathered snag '+(variant+1);
   placements.forEach(({x,z,h,angle},index)=>{
    dummy.position.set(x,.026,z);dummy.rotation.y=angle;
    dummy.scale.setScalar(h/height);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
   });
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;
   stand.add(mesh);
  });
 }).catch(error=>console.warn('North Woods snag asset:',error));
 return stand;
}
