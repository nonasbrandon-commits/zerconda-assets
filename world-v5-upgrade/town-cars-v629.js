// Models by vinish.dev. See town-cars-credits-v629.txt for CC BY 4.0 attribution.
export const townCarModels=[
 {id:'executive-sedan',name:'Executive Sedan',x:30,z:88,eyeHeight:1.20},
 {id:'sport-sedan',name:'Sport Sedan',x:96,z:-56,eyeHeight:1.16},
 {id:'luxury-limousine',name:'Luxury Limousine',x:-49,z:-8,eyeHeight:1.25},
 {id:'boxy-off-roader',name:'Boxy Off-Roader',x:-100,z:-53,eyeHeight:1.68},
 {id:'luxury-suv',name:'Luxury SUV',x:143,z:95,eyeHeight:1.50},
 {id:'rear-engine-sports-coupe',name:'Rear-Engine Sports Coupe',x:3,z:-54,eyeHeight:1.02},
];

export function prepareTownCar(THREE,asset,spec){
 const root=new THREE.Group();
 root.name='Drivable '+spec.name;
 root.userData.vehicleType=spec.id;
 root.userData.vehicleWheelsInstalled=true;
 root.userData.cabinImproved=true;
 root.userData.dynamicScenery=true;
 root.add(asset.clone(true));
 for(const wheelName of ['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR']){
  const wheel=root.getObjectByName(wheelName);
  const steer=new THREE.Group();
  steer.name=wheelName+' steering pivot';
  steer.position.copy(wheel.position);
  steer.userData.vehicleWheelSteer=true;
  steer.userData.vehicleWheelFront=wheelName.startsWith('Wheel_F');
  const roll=new THREE.Group();
  roll.userData.vehicleWheelRoll=true;
  roll.userData.vehicleWheelRadius=wheel.position.y;
  wheel.parent.add(steer);
  steer.add(roll);
  roll.add(wheel);
  wheel.position.set(0,0,0);
 }
 return root;
}
