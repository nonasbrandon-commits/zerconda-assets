import {Mesh,PlaneGeometry} from 'three';
const laneZ=-140.5;
const alleyPoints=[[-478,laneZ],[-418,laneZ]];
const truckPoints=[[-474.7,-165],[-474.7,laneZ],[-421.3,laneZ],[-421.3,-115]];

export const REAL_ESTATE_ALLEYS=[1,-1].map((side,index)=>({
 id:index===0?'real-estate-alley':'real-estate-alley-south',
 name:index===0?'Real Estate Service Alley':'Real Estate South Pickup',
 points:alleyPoints,
 width:5.2,
 stop:[index===0?-454:-442,laneZ],
 side,
 existingWall:true,
 startFromRoad:true,
 truckPoints,
 initialPickup:-2+index,
 roads:['Westhaven Avenue','Museum approach'],
 ...(index===0?{
  startOpening:{x0:-468.5,x1:-464,z0:-145.3,z1:-135.7},
  apronRects:[[-468.5,-464,-145.3,-135.7],[-432,-427.5,-145.3,-135.7]],
  fillRects:[[-464,-432,-146.4,-135.1]]
 }:{shareRoadId:'real-estate-alley'})
}));

// Lay the crossings flush with the surrounding paving. Asphalt beneath each
// curb line joins the approach to the street without an exposed strip of lawn.
export function addRealEstateCrossings(root,{asphalt,paving,ground}){
 if(!asphalt||!paving)return;
 const crossingMaterial=paving.clone();
 crossingMaterial.polygonOffset=true;
 crossingMaterial.polygonOffsetFactor=-1;
 crossingMaterial.polygonOffsetUnits=-1;
 crossingMaterial.userData.stableGround=true;
 function surface(x0,x1,z0,z1,y,material,name){
  const geometry=new PlaneGeometry(x1-x0,z1-z0);
  geometry.rotateX(-Math.PI/2);
  const mesh=new Mesh(geometry,material);
  mesh.position.set((x0+x1)/2,y,(z0+z1)/2);
  mesh.name=name;mesh.receiveShadow=true;root.add(mesh);
 }
 for(const [x0,x1,curbX] of [[-468.5,-464,-468.5],[-432,-427.5,-427.5]]){
  surface(curbX-.32,curbX+.32,-145.32,-135.68,ground-.003,asphalt,'Real estate alley · sealed road join');
  surface(x0,x1,-145.32,-135.68,ground+.001,crossingMaterial,'Real estate alley · level sidewalk crossing');/* full-width driveway: the alley meets the street across its whole width */
 }
}
