import {requestRiderHornYield,stepRiderHornYield} from './rider-horn-yield.js?v=528';
import {vehicleDescriptor,vehicleEscapeClearance} from './vehicle-collision.js?v=533';
import {beachPassingStep,pedestrianStaticEscapeStep} from './beach-passing.js?v=467';
import {createResidentBreaks} from './resident-breaks.js?v=467';
import {stepPedestrianYield} from './pedestrian-traffic.js?v=425';
import {clearSegment,createPedestrianDetourSearch} from './pedestrian-detour.js?v=20261122-hitch-v252';
import * as THREE from 'three';
import {createResidentHuman} from './resident-human.js?v=20261122-hitch-v252';
import {residentProfiles} from './resident-profiles.js?v=20261118-residents-v97';
import {createResidentVehicle} from './resident-vehicles.js?v=20261120-bikes-v180';
// Articulated human-shaped characters and animated pedestrian NPCs.
// Adult resident meshes are adapted from the MIT-licensed Microsoft Rocketbox collection.
export function createPedestrians(scene,{count=20,groundHeightAt=()=>0,canWalk=()=>true,getPlayer=()=>null,getPeople=()=>[],getSeats=()=>[],getOccupiedSeat=()=>null,getVehicles=()=>[]}={}){
 const root=new THREE.Group();root.name='Animated Zerconda pedestrians';scene.add(root);
 const skin=[0xe7b58d,0x9d6345,0xc78d68,0xf0c9a6,0x69432f].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88}));
 const shirts=[0x7731a1,0x171d23,0x52705c,0xd0c7b8,0x444b64,0x9b8665,0x9b3652,0x336d96].map(color=>new THREE.MeshStandardMaterial({color,roughness:.91}));
 const pants=[0x244e82,0x2e5a87,0x465263,0x75695b,0x27344c].map(color=>new THREE.MeshStandardMaterial({color,roughness:.95}));
 const hair=[0x242020,0x593e30,0x171819,0x9e7144].map(color=>new THREE.MeshStandardMaterial({color,roughness:.95}));
 const shoes=[0xf2f2ed,0x25282b,0xeeeeee,0x413f40].map(color=>new THREE.MeshStandardMaterial({color,roughness:.85}));
 function part(parent,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
 function createHuman(i=0){
  const root=new THREE.Group();root.name='Animated human '+i;
  const shirt=shirts[i%shirts.length],trousers=pants[i%pants.length],face=skin[i%skin.length];
  const torso=new THREE.Group();root.add(torso);
  const female=i%3!==0;
  const chest=part(torso,new THREE.SphereGeometry(1,18,12),shirt,0,1.32,0);chest.scale.set(female?.235:.27,.37,.155);
  const waist=part(torso,new THREE.CylinderGeometry(female?.18:.23,.21,.39,14),shirt,0,1.01,0);waist.scale.z=.78;
  const hips=part(torso,new THREE.SphereGeometry(1,16,10),trousers,0,.89,0);hips.scale.set(female?.235:.24,.17,.16);
  const head=part(torso,new THREE.SphereGeometry(1,18,14),face,0,1.78,0);head.scale.set(.145,.205,.155);
  const hairCap=part(torso,new THREE.SphereGeometry(.151,18,10,0,Math.PI*2,0,Math.PI*.53),hair[i%hair.length],0,1.835,0);
  if(female){const pony=part(torso,new THREE.CapsuleGeometry(.075,.28,5,9),hair[i%hair.length],0,1.57,-.12);pony.rotation.x=-.15;}
  part(torso,new THREE.CylinderGeometry(.085,.10,.19,10),face,0,1.65,0);
  // Face points along local +Z, same as walking forward.
  for(const side of [-1,1]){
   part(torso,new THREE.SphereGeometry(.017,8,6),hair[2],side*.064,1.79,.147);
   part(torso,new THREE.SphereGeometry(.055,8,6),face,side*.145,1.75,0);
  }
  const arms=[],legs=[];
  for(const side of [-1,1]){
   const shoulder=new THREE.Group();shoulder.position.set(side*.24,1.51,0);torso.add(shoulder);
   part(shoulder,new THREE.CapsuleGeometry(.07,.28,5,10),shirt,0,-.22,0);
   part(shoulder,new THREE.CapsuleGeometry(.052,.22,4,8),face,0,-.56,0);
   arms.push(shoulder);
   const hip=new THREE.Group();hip.position.set(side*.125,.84,0);root.add(hip);
   part(hip,new THREE.CapsuleGeometry(.105,.29,6,10),trousers,0,-.20,0);
   const knee=new THREE.Group();knee.position.y=-.41;hip.add(knee);
   part(knee,new THREE.CapsuleGeometry(.088,.27,5,10),trousers,0,-.19,0);
   const foot=part(knee,new THREE.BoxGeometry(.19,.105,.34),shoes[i%shoes.length],0,-.395,.09);
   legs.push({hip,knee,foot});

  }
  return {root,torso,arms,legs,animate(t,speed=0){
   const intensity=THREE.MathUtils.clamp(speed/2.5,0,1.3);
   const cycle=t*7.2;
   arms.forEach((a,n)=>a.rotation.x=-Math.sin(cycle+n*Math.PI)*.42*intensity);
   legs.forEach((leg,n)=>{const phase=Math.sin(cycle+n*Math.PI);
    leg.hip.rotation.x=phase*.44*intensity;
    leg.knee.rotation.x=Math.max(0,-phase)*.72*intensity;
    leg.foot.rotation.x=-leg.hip.rotation.x-leg.knee.rotation.x*.65;});
   torso.position.y=Math.abs(Math.sin(cycle))*.017*intensity;
   torso.rotation.z=Math.sin(cycle)*.025*intensity;
  }};
 }
 const mobile=matchMedia('(pointer:coarse)').matches;let loading=false;
 const agents=[];let searchCursor=0,agentCursor=0,simulationTime=0;let runIndex=0,walkIndex=0,bikeIndex=0,scooterIndex=0;
 function ellipse(cx,cz,rx,rz){return new THREE.CatmullRomCurve3(Array.from({length:64},(_,i)=>{const a=i*Math.PI/32;return new THREE.Vector3(cx+Math.cos(a)*rx,0,cz+Math.sin(a)*rz)}),true,'centripetal');}
 // Zoe (id 9) wears heeled boots: permanently exclude this runner from the town population.
 for(const profile of residentProfiles.filter(profile=>profile.id!==9)){const group=new THREE.Group();group.name=profile.name+' · '+profile.activity;group.userData.dynamicScenery=true;group.visible=false;root.add(group);const human=createResidentHuman(profile,{defer:mobile});group.add(human.root);let vehicle=null,route=null,position=0,direction=1,speed=2.15+(profile.id%4)*.10;
  if(profile.activity==='run'){position=runIndex*190;route={kind:'boardwalk',z:183+runIndex*2};runIndex++;speed=5.1+(profile.id%3)*.16;}
  else if(profile.activity==='walk'){const lanes=[-109.2,109.2,-13.1,13.1];route={kind:'sidewalk',x:lanes[walkIndex%4]};position=-76+(walkIndex%2)*130;direction=walkIndex%2?-1:1;walkIndex++;}
  else{vehicle=createResidentVehicle(profile.activity,0x547c88+(profile.id%3)*0x191306);group.add(vehicle.root);if(profile.activity==='bike'){route=ellipse(bikeIndex%2?96:-96,0,4,76);position=(bikeIndex<2?0:.5)*route.getLength();bikeIndex++;speed=6.2;}else{route=scooterIndex<2?ellipse(0,0,4,77):ellipse(65,0,132,4);position=(scooterIndex%2)*route.getLength()/2;scooterIndex++;speed=5.2;}}
  const a={profile,group,human,realistic:human,vehicle,route,position,direction,speed,distance:0,phase:profile.id*.31,waiting:false};agents.push(a);if(route.kind==='sidewalk')group.position.set(route.x,groundHeightAt(route.x,position),position);else if(route.kind==='boardwalk')group.position.set(-266+position,groundHeightAt(-266+position,route.z),route.z);else{const p=route.getPointAt(position/route.getLength());group.position.set(p.x,groundHeightAt(p.x,p.z),p.z);}if(!mobile)human.readyPromise.then(()=>group.visible=true);
 }
 function routePoint(a,advance){
  if(a.route.kind==='boardwalk'){const position=(a.position+advance)%1648,t=position<=824?position:1648-position;return{x:-266+t,z:a.route.z,position};}
  if(a.route.kind==='sidewalk')return{x:a.route.x,z:THREE.MathUtils.clamp(a.position+a.direction*advance,-80,80),position:THREE.MathUtils.clamp(a.position+a.direction*advance,-80,80)};
  const length=a.route.getLength(),position=(a.position+advance*(a.routeDirection||1)+length)%length,p=a.route.getPointAt(position/length);return{x:p.x,z:p.z,position};
 }
 function curbGoal(a,old){
  const xs=[-418,-96,0,96],zs=[-96,0,96],xRoad=xs.reduce((a,b)=>Math.abs(old.x-a)<Math.abs(old.x-b)?a:b),zRoad=zs.reduce((a,b)=>Math.abs(old.z-a)<Math.abs(old.z-b)?a:b),vertical=Math.abs(old.x-xRoad)<Math.abs(old.z-zRoad),choices=[];
  for(const sign of[-1,1])for(const offset of[0,2,-2,4,-4,8,-8,12,-12,16,-16]){const goal=vertical?{x:xRoad+sign*11.8,z:old.z+offset}:{x:old.x+offset,z:zRoad+sign*11.8};if(xs.every(x=>Math.abs(goal.x-x)>10.2)&&zs.every(z=>Math.abs(goal.z-z)>10.2)&&clearSegment(goal,goal,canWalk,.48))choices.push(goal);}
  return choices.sort((a,b)=>Math.hypot(a.x-old.x,a.z-old.z)-Math.hypot(b.x-old.x,b.z-old.z))[0];
 }
 const breaks=createResidentBreaks({getSeats,getOccupiedSeat,canWalk,getHeight:groundHeightAt,getPeople:()=>[...getPeople(),...agents.filter(a=>a.human.ready&&a.group.visible).map(a=>a.group.position)],getPlayer});
 function update(dt,time){simulationTime+=dt;const player=getPlayer();if(mobile&&player){const near=[...agents].sort((a,b)=>Math.hypot(a.group.position.x-player.x,a.group.position.z-player.z)-Math.hypot(b.group.position.x-player.x,b.group.position.z-player.z)).filter(a=>Math.hypot(a.group.position.x-player.x,a.group.position.z-player.z)<65).slice(0,4);for(const a of agents){if(!near.includes(a)&&a.human.ready){a.human.dispose();a.group.visible=false;}}if(!loading){const a=near.find(a=>!a.human.ready);if(a){loading=true;a.human.load().then(()=>{a.group.visible=true}).catch(console.warn).finally(()=>loading=false);}}}const actorDeadline=performance.now()+4;let actorVisits=0;while(actorVisits++<agents.length&&performance.now()<actorDeadline){const a=agents[agentCursor++%agents.length];if(!a.human.ready)continue;const stepDt=Math.min(.15,simulationTime-(a.lastSimulationTime??simulationTime-dt));a.lastSimulationTime=simulationTime;const distance2=player?(a.group.position.x-player.x)**2+(a.group.position.z-player.z)**2:0;a.group.visible=distance2<180*180;if(!a.group.visible)continue;if(!a.vehicle&&breaks.update(a,stepDt,simulationTime))continue;if(!a.vehicle&&stepPedestrianYield(a,stepDt,groundHeightAt,canWalk))continue;if(a.parkLeft>0){a.parkLeft=Math.max(0,a.parkLeft-stepDt);a.human.update(stepDt,0,{vehicle:a.profile.activity,phase:a.phase,detailed:distance2<70*70});continue;}const movingSpeed=a.speed*(a.vehicle?1:(a.group.userData.crowdSpeedFactor??1)),old=a.group.position.clone(),advance=Math.min(stepDt,.15)*movingSpeed;a.waiting=false;
  if(a.route.kind==='sidewalk'&&(a.position>=79.99&&a.direction>0||a.position<=-79.99&&a.direction<0))a.direction*=-1;
  const radius=a.vehicle?.48:.28;
  // An overlapping spawn must be able to separate before normal clearance applies.
  const obstacles=agents.filter(other=>other!==a&&other.human.ready).map(other=>({x:other.group.position.x,z:other.group.position.z,r:.94}));
  for(const p of getPeople())obstacles.push({x:p.x,z:p.z,r:.94});
  if(player)obstacles.push({x:player.x,z:player.z,r:a.vehicle?1.5:.94});
  const escapeClear=(x,z)=>obstacles.every(o=>{const before=Math.hypot(old.x-o.x,old.z-o.z),after=Math.hypot(x-o.x,z-o.z);return after>=o.r||before<o.r+radius&&after>=before-.000001;});
  const roadVehicles=a.vehicle?getVehicles().filter(v=>v.group||v.root).map(v=>v.footprint?v:vehicleDescriptor(THREE,v.group||v.root)):[],own=a.vehicle?vehicleDescriptor(THREE,a.group):null;const carClear=own?vehicleEscapeClearance(own,roadVehicles):()=>true;const routeClear=own?(x,z)=>canWalk(x,z)&&carClear(x,z):canWalk;
  // Check body clearance against scenery, but center separation against people.
  const segment=(from,to)=>clearSegment(from,to,canWalk,radius)&&clearSegment(from,to,escapeClear,0)&&clearSegment(from,to,carClear,0);

  let next=routePoint(a,advance);if(a.vehicle&&a.riderYield&&stepRiderHornYield(a,{dt:stepDt,speed:movingSpeed,base:next,clearSegment:segment,getHeight:groundHeightAt}))continue;
  if(!a.vehicle){const target=routePoint(a,4),recovery=pedestrianStaticEscapeStep({id:a.profile.id,here:old,canWalk,speed:movingSpeed,dt:stepDt,people:obstacles.map((o,i)=>({...o,id:10000+i})),memory:a.staticEscape||(a.staticEscape={}),radius}),point=recovery.active?recovery.point:beachPassingStep({id:a.profile.id,here:old,target,speed:movingSpeed,dt:stepDt,people:obstacles.map((o,i)=>({...o,id:10000+i})),staticClear:(from,to)=>clearSegment(from,to,canWalk,radius),memory:a.passing||(a.passing={})});if(point){a.group.position.set(point.x,groundHeightAt(point.x,point.z),point.z);if(a.route.kind==='sidewalk')a.position=point.z;else if(a.route.kind==='boardwalk'){const goingEast=a.position<824;a.position=goingEast?point.x+266:1648-(point.x+266);}a.detour=null;a.search=null;}else{a.blockedFor=(a.blockedFor||0)+stepDt;if(a.blockedFor>2&&a.route.kind==='sidewalk'){a.direction*=-1;a.blockedFor=0;a.passing={};}a.human.update(stepDt,0);a.waiting=true;continue;}}
  const escaped=a.group.position.distanceTo(old)>.0001;
  next=routePoint(a,advance);const directClear=!escaped&&!a.detour&&Math.hypot(next.x-old.x,next.z-old.z)<=advance+.02&&segment(old,next);a.retry=Math.max(0,(a.retry||0)-stepDt);
  if(!escaped&&!a.detour&&!directClear&&!a.retry){
   if(!a.search){const goal=routePoint(a,12);a.search={goal,work:createPedestrianDetourSearch({x:old.x,z:old.z},goal,routeClear,{radius})};}
   a.retry=.65;
  }
  if(escaped){a.waiting=false;}else if(a.detour){const waypoint=a.detour.path[0],d=Math.hypot(waypoint.x-old.x,waypoint.z-old.z),step=Math.min(advance,d);next={x:old.x+(waypoint.x-old.x)*step/(d||1),z:old.z+(waypoint.z-old.z)*step/(d||1)};
   if(segment(old,next)){a.group.position.set(next.x,groundHeightAt(next.x,next.z),next.z);if(d<=advance+.001){a.detour.path.shift();if(!a.detour.path.length){if(a.detour.curb){a.parkLeft=.8;a.pulledOver=true;a.pullingOver=false;}else{a.position=a.detour.position;a.pulledOver=false;}a.detour=null;}}}
   else{a.detour=null;a.retry=0;a.waiting=true;}
  }else if(directClear){a.search=null;a.group.position.set(next.x,groundHeightAt(next.x,next.z),next.z);a.position=next.position;}
  else a.waiting=true;
  let moved=a.group.position.distanceTo(old);a.waiting=moved<.0001;
  a.blockedFor=a.waiting?(a.blockedFor||0)+stepDt:0;
  if(a.blockedFor>.55&&a.vehicle&&!a.route.kind&&!a.pullingOver&&!a.pulledOver){const goal=curbGoal(a,old);if(goal){a.pullingOver=true;a.detour=null;a.search={goal:{...goal,position:a.position,curb:true},work:createPedestrianDetourSearch(old,goal,routeClear,{radius})};a.retry=.3;}}
  if(a.vehicle&&a.waiting){const tangent=a.route.getTangentAt(a.position/a.route.getLength()),sign=a.routeDirection||1;for(const angle of[.45,-.45,1.0,-1.0,1.57,-1.57,Math.PI]){const dx=(tangent.x*Math.cos(angle)-tangent.z*Math.sin(angle))*sign,dz=(tangent.x*Math.sin(angle)+tangent.z*Math.cos(angle))*sign,candidate={x:old.x+dx*advance,z:old.z+dz*advance};if(segment(old,candidate)){a.group.position.set(candidate.x,groundHeightAt(candidate.x,candidate.z),candidate.z);a.waiting=false;break;}}}
  if(a.blockedFor>5&&a.vehicle&&!a.route.kind){a.pullingOver=false;a.detour=null;a.search=null;a.retry=0;a.routeDirection=-(a.routeDirection||1);a.blockedFor=0;}if(a.blockedFor>2&&a.route.kind==='sidewalk'){a.direction*=-1;a.detour=null;a.search=null;a.retry=0;a.blockedFor=0;}moved=a.group.position.distanceTo(old);a.waiting=moved<.0001;if(!a.waiting){const heading=Math.atan2(a.group.position.x-old.x,a.group.position.z-old.z);if(carClear(a.group.position.x,a.group.position.z,heading))a.group.rotation.y=heading;a.distance+=moved;}
  const moving=!a.waiting;a.phase+=moving?stepDt*(a.profile.activity==='bike'?7.4:1):0;a.human.update(stepDt,moving?a.speed:0,{vehicle:a.vehicle?a.profile.activity:null,phase:a.phase,detailed:distance2<70*70});a.vehicle?.update(a.distance,a.phase);
 }
 const deadline=performance.now()+2;let visited=0;while(visited++<agents.length&&performance.now()<deadline){const a=agents[searchCursor++%agents.length],job=a.search;if(!job)continue;job.work.step(deadline);if(job.work.done){if(job.work.path)a.detour={path:job.work.path,position:job.goal.position,curb:job.goal.curb};a.search=null;if(!job.work.path)a.pullingOver=false;a.retry=job.work.path?0:1.5;}}
 }
 return{root,createHuman,update,agents,requestHornYield:(source,network)=>requestRiderHornYield(source,agents,network),count:20,profiles:residentProfiles,readyPromise:Promise.all(agents.map(a=>a.human.readyPromise))};
}
