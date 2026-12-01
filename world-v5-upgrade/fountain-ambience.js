const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

const MAX_FOUNTAIN_GAIN=.009;
const museumFountain={x:-346,z:-124,radius:4.75},plazaFountain={x:48,z:48,radius:10.95};

export function fountainAmbienceGain(player,sources){
 let gain=0;
 for(const {x,z,radius} of sources){
  const edge=Math.max(0,Math.hypot(player.x-x,player.z-z)-radius);
  const fade=1-clamp((edge-1.5)/15,0,1);
  gain=Math.max(gain,fade*fade*(3-2*fade));
 }
 return gain;
}

function createSplashLoop(context){
 const {sampleRate}=context,frames=sampleRate*12,buffer=context.createBuffer(1,frames,sampleRate);
 const samples=buffer.getChannelData(0);
 let seed=718,mid=0,low=0,drop=0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const response=frequency=>1-Math.exp(-2*Math.PI*frequency/sampleRate);
 const midRate=response(3550),lowRate=response(870),decay=Math.exp(-1/(sampleRate*.024));
 for(let i=0;i<frames;i++){
  const noise=random()*2-1;
  mid+=(noise-mid)*midRate;low+=(mid-low)*lowRate;
  if(random()<23/sampleRate)drop=.19+random()*.35;
  drop*=decay;
  const phase=i/frames*2*Math.PI;
  samples[i]=(mid-low)*(.24+.032*Math.sin(phase*5)+.028*Math.sin(phase*13)+drop);
 }
 const fadeLength=Math.floor(sampleRate*.02),end=frames-fadeLength;
 for(let i=0;i<fadeLength;i++){
  const mix=i/fadeLength;
  samples[end+i]=samples[end+i]*(1-mix)+samples[0]*mix;
 }
 const source=context.createBufferSource(),gain=context.createGain();
 source.buffer=buffer;source.loop=true;
 gain.gain.value=0;
 source.connect(gain);gain.connect(context.destination);source.start();
 return gain.gain;
}

export function createFountainAmbience({documentRef=globalThis.document,contextFactory}={}){
 let context=null,gain=null,wanted=0,lastGain=0,quietTime=0;
 function unlock(){
  if(context){
   if(wanted>0&&context.state==='suspended')void context.resume().catch(()=>{});
   return;
  }
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!contextFactory&&!Audio)return;
  try{context=contextFactory?contextFactory():new Audio();}catch{return;}
  void context.resume().catch(()=>{});
 }
 for(const type of ['pointerdown','keydown'])documentRef?.addEventListener(type,unlock,{capture:true,passive:true});
 function apply(target,seconds){
  if(!gain||target===lastGain)return;
  lastGain=target;
  gain.setTargetAtTime(target,context.currentTime,seconds);
 }
 documentRef?.addEventListener('visibilitychange',()=>{
  if(documentRef.hidden){
   apply(0,.035);
   if(context?.state==='running')void context.suspend().catch(()=>{});
  }
 });
 return {
  update(dt,player,{museum=false,plaza=false,indoors=false}={}){
   wanted=0;
   if(!indoors&&!documentRef?.hidden){
    const locations=[];
    if(museum)locations.push(museumFountain);
    if(plaza)locations.push(plazaFountain);
    wanted=fountainAmbienceGain(player,locations)*MAX_FOUNTAIN_GAIN;
   }
   if(!context)return;
   if(wanted>.0001){
    quietTime=0;
    gain??=createSplashLoop(context);
    if(context.state==='suspended')void context.resume().catch(()=>{});
    apply(wanted,.19);
   }else{
    apply(0,.22);
    quietTime+=dt;
    if(quietTime>2&&context.state==='running')void context.suspend().catch(()=>{});
   }
  }
 };
}
