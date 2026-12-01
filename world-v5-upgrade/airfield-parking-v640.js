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
 const [west,east]=airfieldParkingRows;
 const left=west.x+west.width/2,right=east.x-east.width/2;
 const near=-309,transition=-315.75,far=west.z-west.length/2-1.8;
 const entrance=new THREE.BufferGeometry();
 entrance.setAttribute('position',new THREE.Float32BufferAttribute([
  -108,.0235,near,-84,.0235,near,left,.0235,transition,right,.0235,transition,left,.0235,far,right,.0235,far,
 ],3));
 entrance.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,.2,1,.2,0,1,1,1],2));
 entrance.setIndex([0,1,2,2,1,3,2,3,4,4,3,5]);
 entrance.computeVertexNormals();
 const aisle=drive.clone();
 aisle.onBeforeCompile=drive.onBeforeCompile;
 aisle.customProgramCacheKey=drive.customProgramCacheKey;
 aisle.polygonOffset=true;aisle.polygonOffsetFactor=-2;aisle.polygonOffsetUnits=-6;
 const driveMesh=new THREE.Mesh(entrance,aisle);
 driveMesh.name='Continuous North Airfield entrance asphalt';
 driveMesh.receiveShadow=true;
 root.add(driveMesh);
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
