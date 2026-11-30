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
  startOpening:{x0:-468.5,x1:-464,z0:-143.1,z1:-137.9},
  apronRects:[[-468.5,-464,-143.1,-137.9],[-432,-427.5,-143.1,-137.9]],
  fillRects:[[-464,-432,-145.3,-135.7]]
 }:{shareRoadId:'real-estate-alley'})
}));
