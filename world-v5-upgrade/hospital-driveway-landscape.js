import * as THREE from 'three';

const lawns=[[-399,-371],[-349,-329]];
const trees=lawns.flatMap(([low,high],side)=>
 Array.from({length:15},(_,i)=>{
  const row=Math.floor(i/5),col=i%5;
  return {
   x:-484+col*10.2+Math.sin(i*2.1+side)*1.2,
   z:low+3+row*(high-low-6)/2+Math.cos(i*2.5)*.8,
   height:(i%3===0?12.5:7.2)+Math.sin(i*5.2+side)*1.35
  };
 })
);
export function hospitalGardenBlocks(x,z){
 return trees.some(tree=>(x-tree.x)**2+(z-tree.z)**2<.65**2);
}

export function createHospitalDrivewayLandscape(scene){
 const root=new THREE.Group();
 root.name='Hospital driveway landscaped lawns';
 const dummy=new THREE.Object3D();
 const make=(geometry,count,color)=>{
  const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.96,flatShading:true}),count);
  mesh.receiveShadow=true;root.add(mesh);return mesh;
 };
 const assign=(mesh,i,x,y,z,sx,sy,sz,color,angle=0)=>{
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,angle,0);dummy.updateMatrix();
  mesh.setMatrixAt(i,dummy.matrix);
  if(color)mesh.setColorAt(i,new THREE.Color(color));
 };
 const trunks=make(new THREE.CylinderGeometry(.13,.27,1,7),trees.length,'#73543a');
 const crowns=make(new THREE.IcosahedronGeometry(1,1),trees.length*6,0xffffff);
 const leaf=['#466d34','#577c3d','#688742','#3d6231','#6b8d48','#507639'];
 trees.forEach(({x,z,height},i)=>{
  assign(trunks,i,x,height*.32,z,1,height*.64,1);
  for(let j=0;j<6;j++){
   const angle=j*2.399+i,spread=j===0?0:1.25;
   assign(crowns,i*6+j,x+Math.cos(angle)*spread,height*(j===0?.80:.66)+Math.sin(j)*.58,z+Math.sin(angle)*spread,1.60,height*.23,1.62,leaf[(i+j)%6],angle);
  }
 });
 const beds=[-370,-350].flatMap((z,side)=>Array.from({length:7},(_,i)=>({x:-483+i*7.2,z:z+Math.sin(i*1.7+side)*.75})));
 const mulch=make(new THREE.CylinderGeometry(1,1,.05,20),beds.length,'#4c3829');
 const bushes=make(new THREE.IcosahedronGeometry(1,1),beds.length*7,0xffffff);
 beds.forEach(({x,z},i)=>{
  assign(mulch,i,x,.04,z,2.65,1,1.56);
  for(let j=0;j<7;j++){
   const angle=j*2.399,spread=j===0?0:1.18;
   assign(bushes,i*7+j,x+Math.cos(angle)*spread,.50+.15*Math.cos(j),z+Math.sin(angle)*spread*.55,.84,.62,.74,
    (i+j)%9===0?'#876a8a':leaf[(i+j+2)%6],angle);
  }
 });
 for(const mesh of root.children){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
 scene.add(root);
 return root;
}
