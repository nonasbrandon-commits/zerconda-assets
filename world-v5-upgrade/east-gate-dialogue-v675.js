const closed='This gate is closed.';
const challenge='Enter your authorization code.';

export function createEastGateDialogue(requestAccess){
 const panel=document.createElement('section');
 panel.hidden=true;
 panel.setAttribute('aria-label','East gate guard');
 panel.style.cssText='position:fixed;left:50%;top:122px;transform:translateX(-50%);max-width:90vw;padding:12px 16px;border:1px solid #8a9ba5;border-radius:12px;background:#12232ef5;color:#f2f4f5;z-index:9999;font:15px system-ui;text-align:center';
 const line=document.createElement('div');
 line.setAttribute('role','status');
 line.textContent=closed;
 const button=document.createElement('button');
 button.type='button';
 button.textContent='I have authorization';
 button.style.cssText='margin-top:9px;min-height:42px;padding:7px 14px;border:1px solid #a6c9d8;border-radius:7px;background:#245269;color:white;font:600 15px system-ui';
 panel.append(line,button);
 document.body.append(panel);
 const closedVoice=new Audio(new URL('./east-gate-closed-v675.mp3',import.meta.url));
 const codeVoice=new Audio(new URL('./east-gate-code-v675.mp3',import.meta.url));
 let near=false,blocked=false;
 function speak(audio){
  audio.currentTime=0;
  return audio.play().catch(()=>{if(near&&audio===closedVoice)blocked=true;});
 }
 function retry(){
  if(!near||!blocked)return;
  blocked=false;
  speak(closedVoice);
 }
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,retry,{passive:true});
 button.onclick=()=>{
  blocked=false;
  closedVoice.pause();
  line.textContent=challenge;
  speak(codeVoice);
  requestAccess(()=>{line.textContent='Authorization verified. This gate remains closed.';});
 };
 return {update(player){
  const active=Math.min(Math.hypot(player.x-574,Math.abs(player.z)-17.4),Math.hypot(player.x-577,player.z))<7;
  if(active===near)return;
  near=active;
  panel.hidden=!near;
  if(near){line.textContent=closed;speak(closedVoice);}
  else{blocked=false;closedVoice.pause();codeVoice.pause();}
 }};
}
