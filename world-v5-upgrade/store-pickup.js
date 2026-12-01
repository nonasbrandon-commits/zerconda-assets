const truckPoints=[
 [-617.7,-345],[-617.7,-370],[-632,-370],[-632,-347.8],
 [-681.35,-347.8],[-681.35,-393.1],[-632,-393.1],[-632,-370],
 [-614.3,-370],[-614.3,-345]
];
export const STORE_PICKUP={
 id:'guns-ammo-side-pickup',
 name:'Guns & Ammo Side Pickup',
 width:4.2,
 points:[[-632,-347.8],[-681.35,-347.8]],
 truckPoints,
 stop:[-664,-347.8],
 side:-1,
 existingSurface:true,
 existingWall:true,
 startFromRoad:true,
 initialPickup:-3,
 roads:['Hospital access road','Store driveway']
};
