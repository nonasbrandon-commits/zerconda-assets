import {createCarnivalGameAttendants} from './carnival-game-attendants.js?v=469';
import {createCarnivalSportsBooth} from './carnival-sports-booths.js?v=469';
import {createSportsThrowGame} from './carnival-throw-3d.js?v=1';
import {createRingTossBooth} from './ring-toss-booth.js?v=467';
import {createBalloonDarts3D} from './balloon-darts-3d.js?v=20261121-cab-v188';
import {createRealisticHuman} from './realistic-human.js?v=20261118-ride-attendants-v95';
import {GROUND_LEVEL} from './ground-level.js?v=20261119-level-ground-v117';
import {createCarouselSign,createMidwayBench} from './carnival-details.js?v=20261121-cab-v188';
import {createCarnivalRideModels} from './carnival-ride-models.js?v=584';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';
import {createCarnivalGames} from './carnival-games.js?v=20261118-carnival-v93';
export function createSeasideCarnival(scene,{getPlayer,getCamera=()=>null,getCanvas=()=>null,canUse=()=>true,onTeleport=()=>{},onStop=()=>{},onMessage=()=>{}}={}){
 const root=new THREE.Group();root.name='Zerconda Seaside Carnival';root.userData.customInterior=true;const CARNIVAL_GROUND=.095;root.position.y=CARNIVAL_GROUND-.155;scene.add(root);const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.65}),cream=M(0xf2dfb4),red=M(0xb95558),teal=M(0x458d90),gold=M(0xd7ad61),dark=M(0x334957),wood=M(0x927352),paving=M(0xc7b798),colors=[red,teal,gold,M(0x8584ad)];const parts=new Map(),seats=[],sources=[],booths=[];let ride=null,time=0;
 function mesh(geo,mat,pos=[0,0,0],rot=[0,0,0],parent=null){const o=new THREE.Mesh(geo,mat);o.position.set(...pos);o.rotation.set(...rot);if(parent){parent.add(o);return o;}o.updateMatrix();const g=geo.clone().applyMatrix4(o.matrix),list=parts.get(mat)||[];list.push(g.index?g.toNonIndexed():g);parts.set(mat,list);geo.dispose();return o;}
 const box=(w,h,d,x,y,z,m=cream,p=null)=>mesh(new THREE.BoxGeometry(w,h,d),m,[x,y,z],[0,0,0],p);
 const cyl=(r,h,x,y,z,m=gold,p=null)=>mesh(new THREE.CylinderGeometry(r,r,h,32),m,[x,y,z],[0,0,0],p);
 function beam(a,b,r=.1,m=gold,p=null){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,va.distanceTo(vb),10),m);o.position.copy(va).add(vb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vb.sub(va).normalize());if(p)p.add(o);else{o.updateMatrix();const list=parts.get(m)||[];list.push(o.geometry.clone().applyMatrix4(o.matrix).toNonIndexed());parts.set(m,list);}return o;}
 function sign(text,x,y,z,w=6,angle=0){const c=document.createElement('canvas');c.width=1024;c.height=200;const a=c.getContext('2d');a.fillStyle='#263f51';a.fillRect(0,0,1024,200);a.strokeStyle='#e8c886';a.lineWidth=8;a.strokeRect(5,5,1014,190);a.fillStyle='#ffedbf';a.font='bold 58px system-ui';a.textAlign='center';a.textBaseline='middle';a.fillText(text,512,100,980);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const board=box(w+.12,w/5.12+.12,.20,x,y,z,dark,root);board.name='Solid opaque carnival sign back';board.rotation.y=angle;const face=mesh(new THREE.PlaneGeometry(w,w/5.12),new THREE.MeshBasicMaterial({map:t,side:THREE.FrontSide}),[x+Math.sin(angle)*.111,y,z+Math.cos(angle)*.111],[0,angle,0],root);face.name=text+' · front lettering';return face;}
 const near=(p,d=3.4)=>Math.hypot(getPlayer().x-p.x,getPlayer().z-p.z)<d;
 function action(id,label,p,when,fn,priority=130){const b=document.createElement('button');b.style.display='none';b.onclick=fn;document.body.appendChild(b);registerTownAction(b,{id:'carnival-'+id,label,priority,target:()=>typeof p==='function'?p():({...p,y:p.y??1.5})});sources.push({b,when});}
 const concrete=new THREE.TextureLoader().load(new URL('./assets/carnival-concrete-v188.webp',import.meta.url).href);concrete.colorSpace=THREE.SRGBColorSpace;concrete.wrapS=concrete.wrapT=THREE.RepeatWrapping;concrete.anisotropy=8;paving.color.set('#ffffff');paving.map=concrete;paving.bumpMap=concrete;paving.bumpScale=.008;paving.roughness=.84;
 function concretePad(w,d,x,z){const geometry=new THREE.BoxGeometry(w,.18,d),pos=geometry.attributes.position,uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+x)/8,(pos.getZ(i)+z)/8);const pad=mesh(geometry,paving,[x,.065,z]);return pad;}
 concretePad(86,62,231,143);const streetJoin=new THREE.BufferGeometry();streetJoin.setAttribute('position',new THREE.Float32BufferAttribute([222,GROUND_LEVEL-root.position.y,110,230,GROUND_LEVEL-root.position.y,110,222,.155,112,230,.155,112],3));streetJoin.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));streetJoin.setIndex([0,2,1,1,2,3]);streetJoin.computeVertexNormals();mesh(streetJoin,paving);
 // The only higher neighbour is the existing boardwalk: meet it with a gentle, flush approach.
 const approach=new THREE.BufferGeometry();approach.setAttribute('position',new THREE.Float32BufferAttribute([227,.155,174,235,.155,174,227,.155,181,235,.155,181],3));approach.setAttribute('uv',new THREE.Float32BufferAttribute([227/8,174/8,235/8,174/8,227/8,181/8,235/8,181/8],2));approach.setIndex([0,2,1,1,2,3]);approach.computeVertexNormals();mesh(approach,paving);
 // A wide central midway connects the street, games, rides, and beach.
 for(const x of [188.5,273.5])for(let z=114;z<=172;z+=5){cyl(.07,1,x,.65,z,dark);if(z<172)beam([x,1.1,z],[x,1.1,z+5],.045,wood);}
 for(const x of [190,272]){cyl(.18,11.6,x,5.95,114,dark);mesh(new THREE.SphereGeometry(.38,12,8),gold,[x,11.9,114]);}beam([190,11.3,114],[272,11.3,114],.08,gold);for(const x of[221,241])beam([x,11.3,114],[x,11.03,114.2],.05,gold);sign('ZERCONDA · SEASIDE CARNIVAL',231,8.6,114.2,25,Math.PI);
 const models=createCarnivalRideModels();root.add(models.root);
 const {carousel,rotor,wheel,wheelRotor,horses,gondolas}=models;
 const carouselEntry={x:207,z:160.5},wheelEntry={x:253,z:160.2};
 const carouselSign=createCarouselSign();carouselSign.position.set(201.8,.155,160.7);root.add(carouselSign);
 const ferrisSign=models.ferrisGate.root;
 const states={carousel:{mode:'idle',angle:.2,selected:0,elapsed:0},wheel:{mode:'idle',angle:.15,selected:6,elapsed:0}};
 const carouselMusic=new Audio(new URL('./carousel-organ-v584.mp3',import.meta.url).href);
 carouselMusic.loop=true;
 carouselMusic.preload='none';
 carouselMusic.volume=0;
 let musicRetry=0,musicPending=false;
 function updateCarouselMusic(dt){
  const player=getPlayer(),distance=Math.hypot(player.x-207,player.z-149);
  const mode=states.carousel.mode;
  const rolling=mode!=='boarding'&&mode!=='closing';
  const range=1-THREE.MathUtils.smoothstep(distance,9,39);
  const gain=rolling&&!document.hidden?range*.19:0;
  carouselMusic.volume=THREE.MathUtils.damp(carouselMusic.volume,gain,4,dt);
  if(gain>.005&&carouselMusic.paused&&!musicPending&&time>=musicRetry){
   musicPending=true;
   carouselMusic.play().catch(()=>{musicRetry=time+2;}).finally(()=>{musicPending=false;});
  }else if(gain===0&&carouselMusic.volume<.003&&!carouselMusic.paused)carouselMusic.pause();
 }
 const notice=document.createElement('div');notice.setAttribute('role','status');notice.style.cssText='position:fixed;left:12px;top:75px;z-index:14000;max-width:min(310px,80vw);padding:12px;border-radius:10px;background:#193a42ed;color:#fff3d7;font:14px system-ui;pointer-events:none;display:none';document.body.appendChild(notice);
 const balloonGame=createBalloonDarts3D({getCamera,getCanvas,onClose:onStop});balloonGame.root.position.set(235,.155,122);root.add(balloonGame.root);
 const gameAttendants=createCarnivalGameAttendants(root,{getPlayer});const dartsPost={x:240.2,z:127.0};
 const dartsAttendant=new THREE.Group();dartsAttendant.name='Balloon Darts attendant';dartsAttendant.position.set(dartsPost.x,.155,dartsPost.z);root.add(dartsAttendant);const dartsHuman=createRealisticHuman({shirt:0x386786,pants:0x303b48});dartsAttendant.add(dartsHuman.root);
 // Four individual game stalls with recognizable physical targets.
 for(const [i,type]of ['basketball','baseball','darts','rings'].entries()){const x=199+i*18,z=122,m=colors[i];if(type==='darts'){booths.push({x,z,type});const point={x:dartsPost.x,z:dartsPost.z+1.1};action('game-darts','Talk to Balloon Darts attendant',point,()=>canUse()&&!ride&&!games.active&&!balloonGame.active&&!dartsInvitationOpen&&near(point,4),askDarts);continue;}if(type==='basketball'||type==='baseball'){const model=createCarnivalSportsBooth(root,{x,z,game:type});booths.push({x,z,type,model});const point={x,z:128.8};action('game-'+type,type==='basketball'?'Play basketball':'Play baseball knockdown',()=>gameAttendants.target(type,point),()=>canUse()&&!ride&&!games.active&&(near(point,3.8)||gameAttendants.near(type,3.1)),()=>{onStop();games.open(type);});continue;}if(type==='rings'){const model=createRingTossBooth(root,{x,z});booths.push({x,z,type,model});const point={x,z:128.8};action('game-rings','Play ring toss',()=>gameAttendants.target('rings',point),()=>canUse()&&!ride&&!games.active&&(near(point,3.8)||gameAttendants.near('rings',3.1)),()=>{onStop();games.open('rings');});continue;}const g=new THREE.Group();g.position.set(x,0,z);root.add(g);box(13,.2,9,0,.22,0,wood,g);box(13,3.8,.2,0,2.15,-4.4,m,g);for(const side of [-1,1]){box(.16,3.8,9,side*6.4,2.15,0,m,g);box(.16,4.5,.16,side*6.35,2.5,4.3,gold,g);}box(13,.2,9.6,0,4.6,0,cream,g);box(12,.16,1.2,0,1.1,3.2,m,g);sign({basketball:'BASKETBALL',baseball:'BASEBALL KNOCKDOWN',darts:'BALLOON DARTS',rings:'RING TOSS'}[type],x,4.25,z+4.9,12);booths.push({x,z,type});
 if(type==='basketball'){box(3,1.8,.14,0,2.9,-3.5,cream,g);mesh(new THREE.TorusGeometry(.55,.055,8,32),red,[0,2.4,-2.7],[Math.PI/2,0,0],g);for(let j=0;j<6;j++)beam([Math.cos(j)*.5,2.4,-2.7+Math.sin(j)*.5],[Math.cos(j)*.3,1.8,-2.7+Math.sin(j)*.3],.015,cream,g);}else if(type==='baseball'){for(let row=0;row<3;row++)for(let j=0;j<3-row;j++)cyl(.22,.5,-.6+j*.6+row*.3,1.2+row*.52,-1,gold,g);}else{for(let row=0;row<2;row++)for(let col=0;col<3;col++){cyl(.15,.6,-1.5+col*1.5,1.3,-2+row*1.5,teal,g);cyl(.065,.25,-1.5+col*1.5,1.72,-2+row*1.5,gold,g);}}
 const p={x,z:128.8};action('game-'+type,'Play '+{basketball:'basketball',baseball:'baseball knockdown',darts:'balloon darts',rings:'ring toss'}[type],p,()=>canUse()&&!ride&&!games.active&&near(p,3.8),()=>{onStop();games.open(type);});}
 for(const x of [222,234]){const bench=createMidwayBench();bench.position.set(x,.155,167);root.add(bench);for(const dx of [-.75,.75])seats.push({x:x+dx,z:167,facing:Math.PI,sitHeight:.77,kind:'carnival midway bench'});}
 const legacyGames=createCarnivalGames({onClose:()=>onStop()});
 const sportGames={};for(const b of booths)if(b.type==='basketball'||b.type==='baseball')sportGames[b.type]=createSportsThrowGame(b.model,{game:b.type,getCamera,getCanvas,onClose:()=>onStop()});
 const sportActive=()=>Object.values(sportGames).find(g=>g.active);
 const games={open(t){if(sportGames[t])sportGames[t].open();else legacyGames.open(t);},close(){legacyGames.close();for(const g of Object.values(sportGames))g.close();},get active(){return legacyGames.active||!!sportActive()},update(dt){legacyGames.update(dt);for(const g of Object.values(sportGames))g.update(dt);},sport:sportGames,legacy:legacyGames};
 const TAU=Math.PI*2,step=TAU/8,ease=t=>t*t*(3-2*t);
 const invitation=document.createElement('section');invitation.id='carousel-ride-invitation';invitation.setAttribute('role','dialog');invitation.setAttribute('aria-modal','false');invitation.dataset.walkThrough='true';invitation.setAttribute('aria-label','Carousel attendant');invitation.style.cssText='display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:21000;box-sizing:border-box;width:min(360px,calc(100vw - 32px));padding:24px;background:#17333af5;color:#fff3d4;border:2px solid #d7ad61;border-radius:14px;font:18px system-ui;text-align:center';const question=document.createElement('p');question.textContent='Do you want to take a ride?';invitation.append(question);document.body.append(invitation);
 const invitationVoice=new Audio(new URL('./assets/carousel-invitation-v188.mp3',import.meta.url).href);invitationVoice.preload='auto';invitationVoice.volume=.85;let invitationOpen=false,invitedRide=null,ridePromptOrigin=null,dartsPromptOrigin=null;
 const askedThisVisit=new Set();
 const walkedAway=origin=>origin&&Math.hypot(getPlayer().x-origin.x,getPlayer().z-origin.z)>1.2;
 function closeInvitation(){invitationOpen=false;invitation.style.display='none';invitationVoice.pause();ridePromptOrigin=null;invitedRide=null;}
 function askRide(type='carousel'){
  const state=states[type];
  if(!state||ride||!canUse()||games.active||balloonGame.active||invitationOpen||dartsInvitationOpen||
   (state.mode!=='idle'&&state.mode!=='boarding'))return;
  askedThisVisit.add(type);
  invitedRide=type;
  ridePromptOrigin={...getPlayer()};
  invitation.setAttribute('aria-label',type==='wheel'?'Ferris wheel attendant':'Carousel attendant');
  invitationOpen=true;
  invitation.style.display='block';
  invitationVoice.currentTime=0;
  invitationVoice.play().catch(()=>{});
 }
 for(const [label,yes] of [['Yes',true],['No',false]]){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;
  button.style.cssText='min-height:48px;min-width:100px;margin:6px;padding:10px 20px;background:#e8d6a5;color:#17333a;border:0;border-radius:8px;font:600 16px system-ui;cursor:pointer';
  button.onclick=()=>{
   const type=invitedRide;
   closeInvitation();
   if(!type)return;
   if(!yes)onMessage('No problem. Enjoy the carnival!');
   else if(states[type].mode==='idle')requestStop(type);
   else if(states[type].mode==='boarding')onMessage('Approach the gate and choose Board when it opens.');
  };
  invitation.append(button);
 }
 for(const type of['pointerdown','pointerup','click','wheel'])invitation.addEventListener(type,e=>{e.stopPropagation();});
 const dartsInvitation=document.createElement('section');dartsInvitation.id='darts-play-invitation';dartsInvitation.setAttribute('role','dialog');dartsInvitation.setAttribute('aria-modal','false');dartsInvitation.dataset.walkThrough='true';dartsInvitation.setAttribute('aria-label','Balloon Darts attendant');dartsInvitation.style.cssText=invitation.style.cssText;const dartsQuestion=document.createElement('p');dartsQuestion.textContent='Do you want to play?';dartsInvitation.append(dartsQuestion);document.body.append(dartsInvitation);const dartsVoice=new Audio(new URL('./assets/darts-invitation-v188.mp3',import.meta.url).href);dartsVoice.preload='auto';dartsVoice.volume=.85;let dartsInvitationOpen=false,dartsAsked=false;
 function closeDartsInvitation(){dartsInvitationOpen=false;dartsInvitation.style.display='none';dartsVoice.pause();dartsPromptOrigin=null;}
 function askDarts(){if(ride||!canUse()||games.active||balloonGame.active||invitationOpen||dartsInvitationOpen)return;dartsAsked=true;dartsPromptOrigin={...getPlayer()};dartsInvitationOpen=true;dartsInvitation.style.display='block';dartsVoice.currentTime=0;dartsVoice.play().catch(()=>{});}
 for(const[label,yes]of[['Yes',true],['No',false]]){const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText=invitation.querySelector('button').style.cssText;button.onclick=()=>{closeDartsInvitation();if(yes){onStop();balloonGame.open();}else onMessage('No problem. Have fun at the carnival!');};dartsInvitation.append(button);}
 for(const event of['pointerdown','pointerup','click','wheel'])dartsInvitation.addEventListener(event,e=>{e.stopPropagation();});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(invitationOpen)closeInvitation();
  if(dartsInvitationOpen)closeDartsInvitation();
 });
 function requestStop(type){if(ride||!canUse()||games.active)return;const s=states[type];s.from=s.angle;s.to=Math.ceil((s.angle+1e-7)/step)*step;s.elapsed=0;s.duration=type==='wheel'?2.0:1.6;s.mode='stopping';onMessage('The attendant is stopping the ride at the boarding gate.');}
 const gateOpen=type=>type==='carousel'?models.carouselGateOpen:models.ferrisGate.open;
 const gateClosed=type=>type==='carousel'?models.carouselGateClosed:models.ferrisGate.closed;
 function start(type){
 const s=states[type];
 if(ride||!canUse())return;
 if(s.mode==='boarding'){
  if(!gateOpen(type))return;
  s.mode='closing';
  closeInvitation();
  onMessage('The attendant is closing the gate.');
  return;
 }
 if(s.mode!=='closing'||!gateClosed(type))return;
 onStop();ride={type};s.mode='riding';s.from=s.angle;s.to=s.angle+TAU;s.elapsed=0;s.duration=type==='wheel'?45:30;onMessage('Gate closed. Enjoy the ride! Drag to look around.');}
 function stop(){if(!ride)return;const type=ride.type,s=states[type],p=type==='wheel'?wheelEntry:carouselEntry;s.angle=s.to;s.mode='boarding';s.elapsed=0;ride=null;getPlayer().x=p.x;getPlayer().z=p.z;onTeleport(p.x,GROUND_LEVEL,p.z,Math.PI);onStop();onMessage('The attendant has stopped the ride and opened the gate.');}
 function returnToGate(){if(!ride)return;const s=states[ride.type];if(s.mode==='returning')return;s.from=s.angle;s.to=Math.ceil((s.angle+1e-6)/TAU)*TAU+(ride.type==='wheel'?((6-s.selected+8)%8)*step:((8-s.selected)%8)*step);if(s.to<s.angle+.05)s.to+=TAU;while(s.to-s.angle>TAU)s.to-=TAU;s.elapsed=0;s.duration=Math.max(2,Math.min(5,(s.to-s.from)/.8));s.mode='returning';onMessage('The attendant is bringing you back to the gate. Please stay seated.');}
 for(const type of ['carousel','wheel']){const name=type==='wheel'?'Ferris wheel':'merry-go-round',entry=type==='wheel'?wheelEntry:carouselEntry;action('request-'+type,'Ask attendant to stop '+name,entry,()=>canUse()&&!ride&&!games.active&&states[type].mode==='idle'&&near(entry,4.2),()=>askRide(type));action('board-'+type,'Board '+name,entry,()=>canUse()&&!ride&&!games.active&&states[type].mode==='boarding'&&near(entry,2.7)&&gateOpen(type),()=>start(type),150);}
 action('leave','End carnival ride',()=>({...getPlayer(),y:riderY()+1}),()=>!!ride&&states[ride.type].mode==='riding',returnToGate,180);
 const bulbMats=[0xffd879,0xf29698,0x85dfce].map(color=>new THREE.MeshBasicMaterial({color}));
 for(let i=0;i<27;i++)mesh(new THREE.SphereGeometry(.12,8,6),bulbMats[i%3],[192+i*3,11.32,114.1]);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;mesh(new THREE.SphereGeometry(.14,8,6),bulbMats[i%3],[Math.cos(a)*10.5,Math.sin(a)*10.5,1.8],[0,0,0],wheelRotor);}
 for(const [m,list]of parts){const o=new THREE.Mesh(mergeGeometries(list),m);o.receiveShadow=true;root.add(o);list.forEach(g=>g.dispose());}
 function pose(){return ride?models.pose(ride.type,states[ride.type].selected):null;}
 function riderY(){return pose()?.y??.16;}
 function update(dt){time+=dt;updateCarouselMusic(dt);gameAttendants.update(dt);balloonGame.update(dt);dartsHuman.update(dt,0);const dartsDistance=Math.hypot(getPlayer().x-dartsPost.x,getPlayer().z-dartsPost.z);if(dartsDistance>7&&!balloonGame.active){dartsAsked=false;if(dartsInvitationOpen)closeDartsInvitation();}if(dartsDistance<3.1&&!dartsAsked&&!ride&&canUse()&&!games.active&&!invitationOpen)askDarts();if(dartsDistance<7)dartsAttendant.rotation.y=Math.atan2(getPlayer().x-dartsPost.x,getPlayer().z-dartsPost.z);for(const operator of models.operators){
 const {type}=operator;
 const distance=Math.hypot(getPlayer().x-operator.x,getPlayer().z-operator.z);
 const queueEntry=type==='wheel'?wheelEntry:carouselEntry,queueDistance=Math.hypot(getPlayer().x-queueEntry.x,getPlayer().z-queueEntry.z);
 if(distance>7&&queueDistance>7&&!ride){
  askedThisVisit.delete(type);
  if(invitedRide===type)closeInvitation();
 }
 if(!askedThisVisit.has(type)&&(distance<3.1||queueDistance<3.8))askRide(type);
}
if(invitationOpen&&(walkedAway(ridePromptOrigin)||!canUse()))closeInvitation();if(dartsInvitationOpen&&(walkedAway(dartsPromptOrigin)||!canUse()))closeDartsInvitation();games.update(dt);models.update(dt);let message='';for(const type of ['carousel','wheel']){const s=states[type],entry=type==='wheel'?wheelEntry:carouselEntry;if(s.mode==='closing'){
  if(!near(entry,3.5))s.mode='boarding';
  else start(type);
 }else if(s.mode==='idle')s.angle=(s.angle+dt*(type==='wheel'?.08:.16))%TAU;else if(s.mode==='boarding'){s.elapsed+=dt;if(s.elapsed>45&&!near(entry,8)){s.mode='idle';s.elapsed=0;}}else{s.elapsed+=dt;const t=Math.min(1,s.elapsed/s.duration);s.angle=s.from+(s.to-s.from)*ease(t);if(t>=1){if(s.mode==='stopping'){s.angle=s.to;s.selected=type==='wheel'?(6-Math.round(s.angle/step)%8+8)%8:(8-Math.round(s.angle/step)%8)%8;s.mode='boarding';s.elapsed=0;onMessage('The ride is stopped. Use Board at the gate when it opens.');}else stop();}}
 models.setPose(type,s.angle,s.mode==='riding'||s.mode==='returning'?time:0,s.mode==='boarding',s.selected);
 if(near(entry,5)&&s.mode==='stopping')message='The attendant is stopping the '+(type==='wheel'?'Ferris wheel':'merry-go-round')+'. Wait for the gate to open.';}
 if(ride){const p=pose();getPlayer().x=p.x;getPlayer().z=p.z;if(states[ride.type].mode==='returning')message='Returning to the boarding gate. The attendant will open it once the ride stops.';}
 notice.textContent=message;notice.style.display=message?'block':'none';for(const s of sources)s.b.style.display=s.when()?'block':'none';}
 const inArea=(x,z)=>x>=188&&x<=274&&z>=112&&z<=183;
 function blocks(x,z){if(!inArea(x,z))return false;if(ride||models.ferrisGate.blocks(x,z))return true;
 const queue=Math.abs(x-207);
 if(Math.abs(queue-1.73)<.64&&Math.abs(z-159.38)<.52)return true;
 if(z>=160.65&&z<=163.45&&Math.abs(queue-(1.48+(z-160.65)*.55/2.8))<.14)return true;if(gameAttendants.blocks(x,z)||Math.hypot(x-dartsPost.x,z-dartsPost.z)<.5)return true;if(Math.abs(x-201.8)<2.9&&Math.abs(z-160.7)<.45)return true;if(models.operators.some(o=>Math.hypot(x-o.x,z-o.z)<.5||Math.abs(x-o.x)<.75&&Math.abs(z-(o.z-1))<.65))return true;if([222,234].some(xx=>Math.abs(x-xx)<1.75&&Math.abs(z-167)<.65))return true;if(Math.abs(x-253)<1.95&&z>154&&z<157.95)return true;if(Math.hypot(x-207,z-149)<10.24&&!(states.carousel.mode==='boarding'&&models.carouselGateOpen&&Math.abs(x-207)<.78&&z>158.15))return true;if(Math.abs(x-253)<12&&Math.abs(z-149)<5)return true;if(booths.some(b=>Math.abs(x-b.x)<6.9&&Math.abs(z-b.z)<4.9))return true;if((Math.abs(x-188.5)<.4||Math.abs(x-273.5)<.4)&&z<173&&z>113)return true;return false;}
 for(const seat of seats)seat.sitHeight+=root.position.y;
 return{root,seats,booths,gameAttendants,dartsPost,models,states,balloonGame,dartsAttendant,askDarts,requestStop,askRide,carouselSign,ferrisSign,carouselEntry,wheelEntry,games,gondolas,horses,update,stop,close(){balloonGame.close();closeDartsInvitation();closeInvitation();for(const state of Object.values(states))if(state.mode==='closing')state.mode='boarding';games.close();stop();notice.style.display='none'},inArea,blocks,heightAt(x,z){if(ride&&Math.hypot(x-getPlayer().x,z-getPlayer().z)<.5)return riderY();
 if(Math.abs(x-207)<1.07&&z>=158.24&&z<=159.78){
  const step=Math.min(3,Math.floor((159.78-z)/.51)+1);
  return CARNIVAL_GROUND+.17*step;
 }
 if(x>=222&&x<=230&&z>=110&&z<112)return THREE.MathUtils.lerp(GROUND_LEVEL,CARNIVAL_GROUND,(z-110)/2);if(x>=227&&x<=235&&z>=174&&z<=181)return CARNIVAL_GROUND;return x>=188&&x<=274&&z>=112&&z<=174?CARNIVAL_GROUND:null},get riding(){return !!ride},get rideType(){return ride?.type},get invitationOpen(){return invitationOpen||dartsInvitationOpen},get gameOpen(){return games.active||balloonGame.active},get riderY(){return riderY()},nearestSeat(x,z,max=2.5){if(ride||games.active)return null;return seats.find(s=>Math.hypot(x-s.x,z-s.z)<max)||null},updateCamera(camera){if(balloonGame.active){balloonGame.updateCamera(camera);return;}const sg=sportActive();if(sg){sg.updateCamera(camera);return;}if(ride){const p=pose();camera.position.set(p.x,p.y+1.3,p.z);}}};
}

