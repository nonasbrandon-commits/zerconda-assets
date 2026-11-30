import * as T from 'three';

const stops=[[-6,.8],[-5,3.2],[-3.3,3.2],[-1.8,3.2],[-1,-2.5],[1,-2.5],[3,-2.5],[-1,2],[2,4.8],[4.2,.1],[11.5,.1],[11.4,6.2],[8.4,5.95],[8.4,3.5],[11.2,-6.7],[4.2,-6.7],[0,-6.7],[-6,6],[-11,4.6]];
const walkSpeed=1.25;

export function createLevel10GuestRoaming(actor,{solids,collider,seats=[],getPeople=()=>[]}) {
 let seed=9831,path=[],wait=1,blocked=0,visits=0,sits=0;
 let nextSeat=0,destination=null,seated=null,seatTime=0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clear=(x,z)=>x>-12.5&&x<12&&z>-8.1&&z<8.2&&!solids.some(s=>s!==collider&&Math.abs(x-s.x)<s.w/2+.34&&Math.abs(z-s.z)<s.d/2+.34);
 const candidates=['chaise','sectional','leather reading chair'].map(kind=>{
  const seat=seats.find(s=>s.kind===kind&&(kind!=='sectional'||s.z===3.5));
  if(!seat)return null;
  const dx=Math.sin(seat.facing),dz=Math.cos(seat.facing);
  for(let reach=.55;reach<=1.9;reach+=.1){
   const point=[seat.x+dx*reach,seat.z+dz*reach];
   if(clear(...point))return {seat,point,offset:[dx*.15,dz*.15]};
  }
  return null;
 }).filter(Boolean);
 const points=[...stops,...candidates.map(c=>c.point)];
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function segment(a,b){
  const count=Math.max(1,Math.ceil(distance(a,b)/.12));
  for(let i=0;i<=count;i++)if(!clear(a[0]+(b[0]-a[0])*i/count,a[1]+(b[1]-a[1])*i/count))return false;
  return true;
 }
 const graph=points.map((a,i)=>points.flatMap((b,j)=>i!==j&&segment(a,b)?[{j,d:distance(a,b)}]:[]));
 const move=(x,z)=>{actor.position.set(x,0,z);collider.x=x;collider.z=z;};
 function routeTo(start,target){
  const dist=points.map(p=>segment(start,p)?distance(p,start):Infinity),prev=points.map(()=>-1),open=new Set(points.keys());
  while(open.size){
   let k=-1;
   for(const i of open)if(k<0||dist[i]<dist[k])k=i;
   if(k===target||!Number.isFinite(dist[k]))break;
   open.delete(k);
   for(const e of graph[k])if(dist[k]+e.d<dist[e.j]){dist[e.j]=dist[k]+e.d;prev[e.j]=k;}
  }
  if(!Number.isFinite(dist[target]))return false;
  const route=[];
  for(let i=target;i!==-1;i=prev[i])route.unshift(points[i]);
  path=route;
  return true;
 }
 const personNear=(x,z,r,player)=>[...getPeople(),...(player?[player]:[])].some(p=>Math.hypot(x-p.x,z-p.z)<r);
 function choose(player){
  const start=[actor.position.x,actor.position.z];
  if(visits>sits&&candidates.length){
   for(let i=0;i<candidates.length;i++){
    const index=nextSeat++%candidates.length,candidate=candidates[index],{seat}=candidate;
    if(!seats.includes(seat)||seat.npcOccupied||personNear(seat.x,seat.z,1,player))continue;
    if(routeTo(start,stops.length+index)){destination=candidate;return;}
   }
  }
  for(let i=0;i<stops.length;i++){
   const target=Math.floor(random()*stops.length);
   if(distance(stops[target],start)>=2&&routeTo(start,target))return;
  }
  wait=1;
 }
 function reset(){
  if(seated){seated.seat.npcOccupied=false;move(...seated.point);}
  seated=destination=null;seatTime=0;path=[];wait=1;blocked=0;
 }
 function update(dt,player){
  if(seated){
   seatTime+=dt;
   const {seat,point,offset}=seated;
   const turn=seat.facing-actor.rotation.y;
   actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*10);
   const blend=T.MathUtils.smoothstep(Math.min(seatTime,8-seatTime),0,.65);
   move(T.MathUtils.lerp(point[0],seat.x+offset[0],blend),T.MathUtils.lerp(point[1],seat.z+offset[1],blend));
   if(seatTime>=8){seat.npcOccupied=false;seated=null;wait=.35;}
   return 0;
  }
  wait=Math.max(0,wait-dt);
  if(wait)return 0;
  if(!path.length)choose(player);
  if(!path.length)return 0;
  const [x,z]=path[0],dx=x-actor.position.x,dz=z-actor.position.z,d=Math.hypot(dx,dz);
  if(d<.05){
   path.shift();
   if(path.length)return 0;
   if(destination){
    const {seat}=destination;
    if(!seat.npcOccupied&&!personNear(seat.x,seat.z,1,player)){
     seated=destination;seat.npcOccupied=true;seatTime=0;sits++;
    }
    destination=null;
   }else{visits++;wait=1+random();}
   return 0;
  }
  const desired=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(desired-actor.rotation.y),Math.cos(desired-actor.rotation.y));
  actor.rotation.y+=T.MathUtils.clamp(turn,-dt*5,dt*5);
  if(Math.abs(turn)>.55)return 0;
  const step=Math.min(d,walkSpeed*dt),nx=actor.position.x+dx/d*step,nz=actor.position.z+dz/d*step;
  if(!clear(nx,nz)||personNear(nx,nz,.64,player)){
   blocked+=dt;
   if(blocked>1.8){path=[];destination=null;wait=.6;blocked=0;}
   return 0;
  }
  move(nx,nz);blocked=0;return step;
 }
 return {update,reset,clear,get seated(){return seated?.seat;},stats:()=>({path,wait,visits,sits,blocked,seat:seated?.seat.kind,walkSpeed})};
}
