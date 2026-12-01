export const airfieldParkingRows=[
 {x:-106,z:-329.4,width:5.55,length:27.3},
 {x:-82,z:-329.4,width:5.55,length:27.3},
];

export function addAirfieldParking(THREE,parent,{asphalt,paving,merge}){
 const root=new THREE.Group();
 root.name='North Airfield visitor parking';
 parent.add(root);
 const chalk=new THREE.MeshStandardMaterial({color:'#eee9d9',roughness:.83});
 const blue=new THREE.MeshStandardMaterial({color:'#32639b',roughness:.82});
 const concrete=new THREE.MeshStandardMaterial({color:'#77746b',roughness:.94});
 const amber=new THREE.MeshStandardMaterial({color:'#c79647',roughness:.69});
 const batches=new Map(),bays=[],stops=[];
 function batch(geometry,material){
  const parts=batches.get(material)??[];
  parts.push(geometry);batches.set(material,parts);
 }
 const wheelStop=new THREE.BoxGeometry(.28,.065,1.79);
 const vertices=wheelStop.attributes.position;
 for(let i=0;i<vertices.count;i++){
  if(vertices.getY(i)>0)vertices.setXYZ(i,vertices.getX(i)*.52,vertices.getY(i),vertices.getZ(i)*.92);
 }
 wheelStop.computeVertexNormals();
 function surface(width,length,x,y,z,material){
  const geometry=new THREE.PlaneGeometry(width,length).rotateX(-Math.PI/2).translate(x,y,z);
  batch(geometry,material);
 }
 for(const {x,z,width,length} of airfieldParkingRows){
  surface(width,length,x,.024,z,asphalt);
  for(let i=0;i<9;i++){
   const spotZ=z+12-i*3;
   const accessible=x>-96&&i===0;
   if(accessible)surface(width-.30,2.83,x,.026,spotZ,blue);
   surface(width-.16,.095,x,.027,spotZ+1.5,chalk);
   if(i===8)surface(width-.16,.095,x,.027,spotZ-1.5,chalk);
   const stopX=x+(x<-96?-1:1)*2.12;
   batch(wheelStop.clone().translate(stopX,.0545,spotZ),concrete);
   for(const offset of [-.63,.63])surface(.133,.16,stopX,.088,spotZ+offset,amber);
   stops.push({x:stopX,z:spotZ});
   bays.push({x,z:spotZ,accessible});
  }
 }
 surface(22,1.64,-72.1,.025,-313.4,paving);
 surface(1.62,4.75,-62.6,.025,-311.32,paving);
 wheelStop.dispose();
 for(const [material,parts] of batches){
  const geometry=merge(parts);
  parts.forEach(part=>part.dispose());
  const mesh=new THREE.Mesh(geometry,material);
  if(material===concrete)mesh.name="Individual concrete parking wheel stops";
  mesh.receiveShadow=true;root.add(mesh);
 }
 root.userData.parkingBays=bays;
 root.userData.wheelStops=stops;
 return {root,blocks(x,z){
  return stops.some(stop=>Math.abs(x-stop.x)<.23&&Math.abs(z-stop.z)<1.01);
 }};
}
