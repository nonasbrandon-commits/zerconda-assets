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
const warehouseGrove=[
 {x:-464,z:-425,height:8.7},{x:-454,z:-430,height:10.4},{x:-444,z:-429,height:8.5},{x:-436,z:-431,height:7.3},
 {x:-464,z:-414,height:7.6},{x:-454,z:-416,height:9.2},{x:-444,z:-415,height:10.5},{x:-435,z:-413,height:8}
];

export function hospitalGardenBlocks(x,z){
 return [...trees,...warehouseGrove].some(tree=>(x-tree.x)**2+(z-tree.z)**2<.65**2);
}

function plantBatch(root,template,placements,label){
 template.updateMatrixWorld(true);
 const batches=new Map();
 const anchor=new THREE.Object3D();
 template.traverse(mesh=>{
  if(!mesh.isMesh)return;
  let byMaterial=batches.get(mesh.geometry);
  if(!byMaterial){byMaterial=new Map();batches.set(mesh.geometry,byMaterial);}
  let transforms=byMaterial.get(mesh.material);
  if(!transforms){transforms=[];byMaterial.set(mesh.material,transforms);}
  for(const {x,y,z,yaw,scale,center} of placements){
   anchor.position.set(x,y,z);anchor.rotation.y=yaw;anchor.scale.fromArray(scale);
   anchor.updateMatrix();
   const recentre=new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
   transforms.push(anchor.matrix.clone().multiply(recentre).multiply(mesh.matrixWorld));
  }
 });
 for(const [geometry,byMaterial] of batches){
  for(const [material,transforms] of byMaterial){
   const plants=new THREE.InstancedMesh(geometry,material,transforms.length);
   plants.name=label;
   for(let i=0;i<transforms.length;i++)plants.setMatrixAt(i,transforms[i]);
   plants.instanceMatrix.needsUpdate=true;
   plants.receiveShadow=true;
   plants.computeBoundingSphere();
   root.add(plants);
  }
 }
}

export function createHospitalDrivewayLandscape(scene,{loadTree,createShrub}){
 const root=new THREE.Group();
 root.name='Hospital and Tag Warehouse realistic landscaping';
 scene.add(root);
 const beds=[-370,-350].flatMap((z,side)=>Array.from({length:7},(_,i)=>({x:-483+i*7.2,z:z+Math.sin(i*1.7+side)*.75})));
 const mulch=new THREE.InstancedMesh(
  new THREE.CylinderGeometry(1,1,.035,32),
  new THREE.MeshStandardMaterial({color:'#514133',roughness:.98}),beds.length
 );
 mulch.name='Hospital planting beds';
 const anchor=new THREE.Object3D();
 beds.forEach(({x,z},i)=>{
  anchor.position.set(x,.024,z);anchor.scale.set(2.43,1,1.38);
  anchor.updateMatrix();mulch.setMatrixAt(i,anchor.matrix);
 });
 mulch.instanceMatrix.needsUpdate=true;mulch.computeBoundingSphere();
 mulch.receiveShadow=true;root.add(mulch);

 for(const variant of [0,1]){
  const shrub=createShrub({width:1.6,height:1.02,seed:183+variant*761});
  const placements=beds.flatMap(({x,z},i)=>[-1,0,1].flatMap(side=>{
   if(((side+1+i)%2)!==variant)return [];
   const size=.82+.15*Math.cos(i*2.1+side);
   return [{x:x+side*1.13,y:.045,z:z+.25*Math.sin(i+side),yaw:i*2.399+side,
    scale:[size,size*(side===0?1.15:.88),size],center:new THREE.Vector3()}];
  }));
  plantBatch(root,shrub,placements,'Hospital layered broadleaf shrubs');
 }

 root.userData.ready=Promise.all(['small','island'].map(async(species,variant)=>{
  const tree=await loadTree(species);
  const bounds=new THREE.Box3().setFromObject(tree),center=bounds.getCenter(new THREE.Vector3());
  center.y=bounds.min.y;
  const groups=[...lawns.map((_,lawn)=>trees.slice(lawn*15,(lawn+1)*15)),warehouseGrove];
  for(let lawn=0;lawn<groups.length;lawn++){
   const placements=groups[lawn].flatMap(({x,z,height},i)=>{
    if((i%3===0?1:0)!==variant)return [];
    const size=height/(bounds.max.y-bounds.min.y);
    const spread=.81+.19*Math.abs(Math.sin(i*2.1+lawn));
    return [{x,y:.022,z,yaw:(i+lawn*15)*2.399,scale:[size*spread,size,size*spread],center}];
   });
   plantBatch(root,tree,placements,(lawn===2?'Tag Warehouse':'Hospital')+' textured broadleaf '+species);
  }
 })).catch(error=>console.warn('Hospital broadleaf trees:',error));
 return root;
}
