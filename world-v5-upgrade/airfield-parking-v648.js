// The terminal's west wall and the entrance lane define the ends of this row.
export const terminalParkingEnd=-60.59;
const entranceLaneEdge=-84;
const driveWestEdge=-108;

function row(start,z,stallCount,stopSide,accessibleBay){
 return {x:(start+terminalParkingEnd)/2,z,width:terminalParkingEnd-start,length:5.55,stallCount,stopSide,accessibleBay};
}
export const airfieldParkingRows=[
 row(driveWestEdge,-350.5,18,-1),
 row(entranceLaneEdge,-337.85,9,1,0),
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
 for(const {x,z,width,length,stallCount,stopSide,accessibleBay} of airfieldParkingRows){
  surface(width,length,x,.024,z,asphalt);
  const accessibleWidth=3;
  const regularWidth=(width-.30-(accessibleBay===undefined?0:accessibleWidth))/(accessibleBay===undefined?stallCount:stallCount-1);
  let stallEdge=x-width/2+.15;
  for(let i=0;i<stallCount;i++){
   const accessible=i===accessibleBay;
   const stallWidth=accessible?accessibleWidth:regularWidth;
   const spotX=stallEdge+stallWidth/2;
   if(accessible)surface(stallWidth-.17,length-.30,spotX,.026,z,blue);
   surface(.095,length-.16,stallEdge,.027,z,chalk);
   stallEdge+=stallWidth;
   if(i===stallCount-1)surface(.095,length-.16,stallEdge,.027,z,chalk);
   const stopZ=z+stopSide*2.12;
   batch(wheelStop.clone().rotateY(Math.PI/2).translate(spotX,.0545,stopZ),concrete);
   for(const offset of [-.63,.63])surface(.16,.133,spotX+offset,.088,stopZ,amber);
   stops.push({x:spotX,z:stopZ});
   bays.push({x:spotX,z,accessible,heading:stopSide<0?Math.PI:0});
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
  return stops.some(stop=>Math.abs(x-stop.x)<1.01&&Math.abs(z-stop.z)<.23);
 }};
}
