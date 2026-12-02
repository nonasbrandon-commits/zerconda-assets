const closed='This gate is closed.';
const challenge='Enter your authorization code.';
const code='58217';
const key='zerconda-east-gate-authorized-v1';

export function createEastGateDialogue(verifyAdmin){
 const panel=document.createElement('section');
 panel.hidden=true;
 panel.setAttribute('aria-label','East gate guard');
 panel.style.cssText='position:fixed;left:50%;top:122px;transform:translateX(-50%);max-width:90vw;padding:12px 16px;border:1px solid #8a9ba5;border-radius:12px;background:#12232ef5;color:#f2f4f5;z-index:9999;font:15px system-ui;text-align:center';
 const line=document.createElement('div');
 line.setAttribute('role','status');
 const button=document.createElement('button');
 button.type='button';
 button.style.cssText='margin-top:9px;min-height:42px;padding:7px 14px;border:1px solid #a6c9d8;border-radius:7px;background:#245269;color:white;font:600 15px system-ui';
 const form=document.createElement('form');
 form.hidden=true;
 const input=document.createElement('input');
 input.type='password';
 input.inputMode='numeric';
 input.maxLength=5;
 input.autocomplete='off';
 input.setAttribute('aria-label','East gate code');
 input.style.cssText='margin:9px 6px;width:9ch;padding:8px';
 const submit=document.createElement('button');
 submit.type='submit';
 submit.textContent='Verify code';
 form.append(input,submit);
 form.addEventListener('keydown',event=>event.stopPropagation());
 panel.addEventListener('pointerdown',event=>event.stopPropagation());
 panel.append(line,button,form);
 document.body.append(panel);
 const closedVoice=new Audio(new URL('./east-gate-closed-v675.mp3',import.meta.url));
 const codeVoice=new Audio(new URL('./east-gate-code-v675.mp3',import.meta.url));
 let near=false,greeted=false,heardGreeting=false,step='talk',authorized=false,adminClearance=false,attempts=0,cooldown=0,visit=0;
 try{authorized=localStorage.getItem(key)==='1';}catch{}
 function speak(audio){
  audio.currentTime=0;
  audio.play().then(()=>{if(audio===closedVoice)heardGreeting=true;}).catch(()=>{});
 }
 function reset(){
  line.textContent=closed;
  button.textContent='Talk to guard';
  button.hidden=false;
  form.hidden=true;
  input.value='';
  step='talk';
 }
 button.onclick=()=>{
  if(step==='talk'){
   if(!heardGreeting)speak(closedVoice);
   step='authorization';
   button.textContent='I have authorization';
   return;
  }
  closedVoice.pause();
  line.textContent=challenge;
  speak(codeVoice);
  button.hidden=true;
  form.hidden=false;
  input.focus();
 };
 form.onsubmit=async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  const candidate=input.value.trim();
  if(!/^\d{5}$/.test(candidate)){line.textContent='Enter five digits.';return;}
  if(performance.now()<cooldown){line.textContent='Please wait before trying again.';return;}
  const currentVisit=visit;
  submit.disabled=true;
  input.value='';
  let accepted=false;
  try{accepted=candidate!==code&&await verifyAdmin(candidate);}catch{}
  finally{submit.disabled=false;}
  if(currentVisit!==visit)return;
  if(candidate!==code&&!accepted){
   if(++attempts>=5){attempts=0;cooldown=performance.now()+30_000;}

   line.textContent='Code not recognized. Try again.';
   input.value='';
   input.focus();
   return;
  }
  attempts=0;
  if(accepted)adminClearance=true;
  else{authorized=true;try{localStorage.setItem(key,'1');}catch{}}
  input.value='';
  form.hidden=true;
  line.textContent='Authorization accepted. The gate is opening.';
 };
 reset();
 return {get authorized(){return authorized||adminClearance;},update(player){
  const active=Math.min(Math.hypot(player.x-574,Math.abs(player.z)-17.4),Math.hypot(player.x-577,player.z))<7;
  if(active===near)return;
  near=active;
  visit++;
  panel.hidden=!near;
  if(near){
   reset();
   if(authorized||adminClearance){line.textContent='Authorization recognized.';button.hidden=true;return;}
   if(!greeted){greeted=true;speak(closedVoice);}
  }else{closedVoice.pause();codeVoice.pause();}
 }};
}
