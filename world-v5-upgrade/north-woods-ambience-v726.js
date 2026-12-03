const bankUrl=new URL('./north-woods-distant-cues-v726.mp3',import.meta.url);
const cues=[
 {offset:.12,duration:2.53,gain:.106,distance:[11,26]},
 {offset:3.12,duration:3.45,gain:.096,distance:[10,22]},
 {offset:7.12,duration:3.05,gain:.086,distance:[14,32]},
 {offset:11.12,duration:3.75,gain:.074,distance:[25,44]},
 {offset:15.12,duration:3.35,gain:.097,distance:[11,23]}
];
const footstepsAndSnaps=[0,1,4];
const incidental=[2,3];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function createNorthWoodsAmbience({
 getContext,getPlayer,getYaw,canHear,documentRef=globalThis.document,
 random=Math.random,now=()=>performance.now(),fetchAudio=url=>fetch(url)
}){
 let context,buffer,loading=false,retryAt=0,unlocked=false;
 let lastTime=null,forestTime=0,nextMain=0,nextIncidental=0,previousMain=-1,voice=null;
 let wasInForest=false;
 function stop(){
  if(!voice)return;
  const current=voice;
  voice=null;
  current.level.gain.setTargetAtTime(0,context.currentTime,.065);
  try{current.source.stop(context.currentTime+.24);}catch{}
 }
 function unlock(){
  try{
   context??=getContext();
   if(!context)return;
   unlocked=true;
   if(context.state==='suspended')void context.resume().catch(()=>{});
  }catch{}
 }
 function load(stamp){
  if(!context||buffer||loading||stamp<retryAt)return;
  loading=true;
  void fetchAudio(bankUrl).then(response=>{
   if(!response.ok)throw new Error('Forest ambience audio is unavailable');
   return response.arrayBuffer();
  }).then(bytes=>context.decodeAudioData(bytes)).then(decoded=>{
   buffer=decoded;
  }).catch(error=>{
   retryAt=now()+30000;
   console.warn('North Woods ambience:',error);
  }).finally(()=>{loading=false;});
 }
 function plan(at){
  const interval=155+random()*50;
  nextMain=at+interval;
  nextIncidental=at+interval*(.37+random()*.29);
 }
 function play(index,player){
  stop();
  const cue=cues[index],gain=context.createGain();
  const panner=context.createStereoPanner?.();
  const source=context.createBufferSource();
  source.buffer=buffer;
  source.playbackRate.value=.92+random()*.15;
  const angle=getYaw()+(random()<.5?-1:1)*(1.02+random()*1.63);
  const distance=cue.distance[0]+random()*(cue.distance[1]-cue.distance[0]);
  const sound={source,level:gain,panner,x:player.x+Math.sin(angle)*distance,z:player.z+Math.cos(angle)*distance,gain:cue.gain};
  voice=sound;
  source.connect(gain);
  if(panner){gain.connect(panner);panner.connect(context.destination);}
  else gain.connect(context.destination);
  gain.gain.value=0;
  mix(sound,player,true);
  source.onended=()=>{
   source.disconnect();gain.disconnect();panner?.disconnect();
   if(voice===sound)voice=null;
  };
  source.start(0,cue.offset,cue.duration);
 }
 function mix(sound,player,initial=false){
  const dx=sound.x-player.x,dz=sound.z-player.z;
  const distance=Math.max(1,Math.hypot(dx,dz)),yaw=getYaw();
  const pan=clamp((-Math.cos(yaw)*dx+Math.sin(yaw)*dz)/distance,-1,1)*.77;
  const gain=sound.gain/(1+(distance/28)**1.6);
  sound.panner?.pan.setTargetAtTime(pan,context.currentTime,initial?.012:.10);
  sound.level.gain.setTargetAtTime(gain,context.currentTime,.06);
 }
 for(const event of ['pointerdown','keydown'])documentRef?.addEventListener(event,unlock,{capture:true,passive:true});
 documentRef?.addEventListener('visibilitychange',()=>{
  lastTime=null;
  if(documentRef.hidden)stop();
 });
 return {
  update(){
   const stamp=now(),player=getPlayer();
   const inForest=!!player&&!documentRef?.hidden&&canHear(player);
   const elapsed=lastTime==null?0:clamp((stamp-lastTime)/1000,0,3);
   lastTime=stamp;
   if(!inForest){
    if(wasInForest)stop();
    wasInForest=false;
    return;
   }
   if(!wasInForest){
    wasInForest=true;forestTime=0;plan(0);
   }
   if(!unlocked)return;
   load(stamp);
   if(context.state!=='running')return;
   forestTime+=elapsed;
   if(voice)mix(voice,player);
   if(!buffer)return;
   if(forestTime>=nextMain){
    const candidates=footstepsAndSnaps.filter(index=>index!==previousMain);
    previousMain=candidates[Math.floor(random()*candidates.length)];
    play(previousMain,player);
    plan(forestTime);
   }else if(forestTime>=nextIncidental){
    play(incidental[Math.floor(random()*incidental.length)],player);
    nextIncidental=Infinity;
   }
  }
 };
}
