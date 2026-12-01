import {styleClair} from './clair-uniform.js?v=600';
import {createRealisticHuman} from './player-human.js?v=600';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';

const greeting='Welcome to Thread & Coast! Look around and let me know if you have any questions.';
const recording=new URL('./clair-welcome-v596.mp3',import.meta.url);

export function addBoutiqueClair(parent,worldOrigin,onMessage){
 const station={x:-.49,z:-10.96};
 const position={x:worldOrigin.x+station.x,z:worldOrigin.z+station.z};
 const button=document.createElement('button');
 button.textContent='Hear Clair’s welcome';
 button.style.display='none';
 document.body.appendChild(button);
 registerTownAction(button,{id:'clothing-clair',label:button.textContent,target:()=>({...position,y:1.45}),priority:115});

 const AudioContext=globalThis.AudioContext||globalThis.webkitAudioContext;
 let context,buffer,source,actor;
 let near=false,greeted=false,spoken=false,visit=0,playing=false,animate=true;
 function unlock(){
  if(!AudioContext)return Promise.resolve();
  try{
   context??=new AudioContext();
   return context.state==='running'?Promise.resolve():context.resume();
  }catch{return Promise.resolve();}
 }
 function unlockFromInput(){
  void unlock().then(()=>{
   if(context?.state!=='running')return;
   for(const event of ['pointerup','touchend','keydown'])removeEventListener(event,unlockFromInput,true);
   if(near&&greeted&&!spoken)void play();
  }).catch(()=>{});
 }
 for(const event of ['pointerup','touchend','keydown'])addEventListener(event,unlockFromInput,true);
 async function play(manual=false){
  if(!near||playing||(!manual&&spoken))return;
  const currentVisit=visit;
  if(manual)onMessage('Clair: '+greeting);
  if(manual){
   try{await unlock();}catch{}
  }
  if(!near||currentVisit!==visit||playing||context?.state!=='running')return;
  playing=true;
  try{
   buffer??=fetch(recording).then(response=>{
    if(!response.ok)throw Error('Clair’s greeting could not be loaded');
    return response.arrayBuffer();
   }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{buffer=null;throw error;});
   const clip=await buffer;
   if(!near||currentVisit!==visit)return;
   source=context.createBufferSource();
   source.buffer=clip;
   source.connect(context.destination);
   source.start();
   spoken=true;
   source.onended=()=>{if(visit===currentVisit){playing=false;source=null;}};
  }catch{
   if(visit===currentVisit)playing=false;
  }
 }
 button.onclick=()=>void play(true);
 return function update(player,inside,dt){
  const distance=Math.hypot(player.x-position.x,player.z-position.z);
  if(distance<24&&!actor){
   actor=createRealisticHuman({modelUrl:'./assets/citizen-20-v196.glb',initialOutfit:{native:true},onReady:()=>styleClair(actor.root)});
   actor.root.position.set(station.x,0,station.z);
   actor.root.userData.npcIdentity='Clair';
   actor.root.userData.cameraPassThrough=true;
   parent.add(actor.root);
   actor.readyPromise.catch(()=>{animate=false;});
  }
  near=inside&&distance<6.7;
  button.style.display=near?'block':'none';
  if(near&&!greeted){
   greeted=true;
   onMessage('Clair: '+greeting);
   void play();
  }
  if(!inside&&greeted){
   visit++;greeted=false;spoken=false;playing=false;
   source?.stop();source=null;
  }
  if(actor&&animate&&inside&&distance<12)actor.update(dt,0);
 };
}
