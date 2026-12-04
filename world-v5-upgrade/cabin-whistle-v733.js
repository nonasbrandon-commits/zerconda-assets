// “Whistle 01” by HOrvi64, CC0. Trimmed and leveled for positional playback.
// https://freesound.org/people/HOrvi64/sounds/832319/
const asset=new URL('./cabin-whistle-v733.mp3',import.meta.url);

export function createCabinWhistle({getContext,getPlayer,getYaw,getSource,documentRef=globalThis.document}){
 let context,buffer,loading=false,retry=0,voice=null,next=0,near=false;
 function unlock(){
  try{
   context??=getContext();
   if(context?.state==='suspended')void context.resume().catch(()=>{});
  }catch{}
 }
 function stop(){
  if(!voice)return;
  const current=voice;
  voice=null;
  current.gain.gain.setTargetAtTime(0,context.currentTime,.08);
  try{current.source.stop(context.currentTime+.28);}catch{}
 }
 function load(now){
  if(buffer||loading||now<retry)return;
  loading=true;
  void fetch(asset).then(response=>{
   if(!response.ok)throw new Error('Cabin whistle is unavailable');
   return response.arrayBuffer();
  }).then(bytes=>context.decodeAudioData(bytes)).then(audio=>{buffer=audio;})
   .catch(error=>{retry=performance.now()+30000;console.warn('Cabin whistle:',error);})
   .finally(()=>{loading=false;});
 }
 function play(){
  const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner?.();
  source.buffer=buffer;
  source.connect(gain);gain.gain.value=0;
  if(pan){gain.connect(pan);pan.connect(context.destination);}
  else gain.connect(context.destination);
  const current={source,gain,pan};voice=current;
  source.onended=()=>{
   source.disconnect();gain.disconnect();pan?.disconnect();
   if(voice===current)voice=null;
  };
  source.start();
 }
 for(const type of ['pointerdown','keydown'])documentRef?.addEventListener(type,unlock,{capture:true,passive:true});
 documentRef?.addEventListener('visibilitychange',()=>{
  if(documentRef.hidden){stop();near=false;}
 });
 return {update(){
  if(!context||documentRef?.hidden)return;
  const origin=getSource();
  if(!origin){stop();near=false;return;}
  const player=getPlayer(),dx=origin.x-player.x,dz=origin.z-player.z,distance=Math.hypot(dx,dz);
  if(distance>22){stop();near=false;return;}
  const now=performance.now();
  if(!near){near=true;next=now+2600+Math.random()*2600;}
  load(now);
  if(!voice&&buffer&&context.state==='running'&&now>=next){
   play();next=now+17000+Math.random()*19000;
  }
  if(!voice)return;
  const yaw=getYaw(),direction=distance>0?(-Math.cos(yaw)*dx+Math.sin(yaw)*dz)/distance:0;
  voice.pan?.pan.setTargetAtTime(direction*.80,context.currentTime,.10);
  voice.gain.gain.setTargetAtTime(.16*(1-distance/22)**1.40,context.currentTime,.12);
 }};
}
