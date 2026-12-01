export const airfieldParkingRows=[
 {x:-106,z:-329.4,width:5.55,length:27.3},
 {x:-82,z:-329.4,width:5.55,length:27.3},
];

export function addAirfieldParking(THREE,parent,{asphalt,drive=asphalt,paving,merge}){
 const root=new THREE.Group();
 root.name='North Airfield visitor parking';
 parent.add(root);
 const chalk=new THREE.MeshStandardMaterial({color:'#eee9d9',roughness:.83});
 const blue=new THREE.MeshStandardMaterial({color:'#32639b',roughness:.82});
 const batches=new Map(),bays=[];
 function surface(width,length,x,y,z,material){
  const geometry=new THREE.PlaneGeometry(width,length).rotateX(-Math.PI/2).translate(x,y,z);
  const batch=batches.get(material)??[];
  batch.push(geometry);batches.set(material,batch);
 }
 const [west,east]=airfieldParkingRows;
 const left=west.x+west.width/2,right=east.x-east.width/2;
 const near=-312.8,far=west.z-west.length/2;
 surface(right-left+.014,near-far,(left+right)/2,.1215,(near+far)/2,drive);
 for(const {x,z,width,length} of airfieldParkingRows){
  surface(width,length,x,.121,z,asphalt);
  for(let i=0;i<9;i++){
   const spotZ=z+12-i*3;
   const accessible=x>-96&&i===0;
   if(accessible)surface(width-.30,2.83,x,.123,spotZ,blue);
   surface(width-.16,.095,x,.124,spotZ+1.5,chalk);
   if(i===8)surface(width-.16,.095,x,.124,spotZ-1.5,chalk);
   bays.push({x,z:spotZ,accessible});
  }
 }
 surface(22,1.64,-72.1,.122,-313.4,paving);
 surface(1.62,4.75,-62.6,.122,-311.32,paving);
 for(const [material,parts] of batches){
  const geometry=merge(parts);
  parts.forEach(part=>part.dispose());
  const mesh=new THREE.Mesh(geometry,material);
  mesh.receiveShadow=true;root.add(mesh);
 }
 root.userData.parkingBays=bays;
 return root;
}
