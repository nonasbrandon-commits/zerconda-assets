import * as T from 'three';
import {createReferencePowersportsVehicle} from './reference-powersports-vehicles.js?v=20261124-driving-v339';
import {createRealisticHuman} from './realistic-human.js?v=20261117-realistic-human-v68';
import {applyPowersportsRiderPose} from './powersports-rider-pose.js?v=20261124-driving-v339';
import {installVehicleWheelRig,animateVehicleWheels} from './vehicle-wheel-animation.js?v=424';
export const CAMP_ATV_POINTS=[[-155,-185],[-193,-193],[-232,-185],[-251,-202],[-248,-225],[-230,-238],[-195,-233],[-157,-235],[-135,-219],[-137,-193]];
export function createCampATVs(parent,{getPlayer,getHeight=()=>.028,canWalk=()=>true,createModel=(color)=>createReferencePowersportsVehicle('ATV',color),makeHuman=createRealisticHuman}={}){
 const root=new T.Group();root.name='Two campground four-wheeler residents';root.userData.dynamicScenery=true;parent.add(root);const curve=new T.CatmullRomCurve3(CAMP_ATV_POINTS.map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal'),length=curve.getLength(),seat={sitHeight:.89,legSpread:.43,footY:.45,footZ:.10,handX:.35,handY:1.22,handZ:.30};let time=0;
 const agents=['#b93d2d','#416e99'].map((color,i)=>{const group=createModel(color),human=makeHuman({shirt:i?0x3d5143:0x97603b,pants:i?0x293746:0x46433d});group.name='Campground ATV rider '+(i+1);root.add(group);const a={group,human,progress:i*length/2,travel:0,speed:0,ready:false};place(a);group.visible=false;Promise.resolve(group.userData.readyPromise).then(()=>{installVehicleWheelRig(group,'atv');group.add(human.root);a.ready=true;}).catch(()=>{});return a;});
 function point(progress){return curve.getPointAt((progress%length)/length);}
 function place(a){const p=point(a.progress),ahead=point(a.progress+.8);a.group.position.set(p.x,getHeight(p.x,p.z)??.028,p.z);a.group.rotation.y=Math.atan2(ahead.x-p.x,ahead.z-p.z);}
 function footprint(x,z,angle){const c=Math.cos(angle),s=Math.sin(angle);return [[0,0],[-.70,-.92],[.70,-.92],[-.70,.92],[.70,.92]].every(([lx,lz])=>canWalk(x+c*lx+s*lz,z-s*lx+c*lz));}
 function update(dt){dt=Math.min(.1,Math.max(0,dt));time+=dt;const player=getPlayer();for(const a of agents){a.group.visible=a.ready&&a.human.ready;if(!a.group.visible)continue;const next=point(a.progress+2),clear=footprint(next.x,next.z,a.group.rotation.y)&&Math.hypot(next.x-player.x,next.z-player.z)>3.4&&agents.every(b=>b===a||Math.hypot(next.x-b.group.position.x,next.z-b.group.position.z)>4);a.speed=T.MathUtils.damp(a.speed,clear?2.2:0,clear?2:12,dt);const distance=clear?a.speed*dt:0;a.progress=(a.progress+distance)%length;a.travel+=distance;place(a);animateVehicleWheels(a.group,dt);a.human.update(dt,0,{seated:true,driving:true});applyPowersportsRiderPose(a.human,seat,time);}}
 return{root,agents,curve,length,update,readyPromise:Promise.all(agents.map(a=>a.group.userData.readyPromise)),blocks(x,z){return agents.some(a=>a.group.visible&&Math.hypot(x-a.group.position.x,z-a.group.position.z)<1.5);},footprint};
}
