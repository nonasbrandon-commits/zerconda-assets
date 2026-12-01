import * as THREE from 'three';
import {createRealisticHuman} from './player-human.js?v=600';
import {styleClair} from './airfield-uniform-v635.js';

export function createAirfieldReception(root,{getPlayer,register,startJump,canTalk=()=>true}){
 const dark=new THREE.MeshStandardMaterial({color:'#202830',roughness:.42});
 const keys=new THREE.MeshStandardMaterial({color:'#6d7984',roughness:.49});
 const display=new THREE.MeshBasicMaterial({color:'#44a1cf'});
 const cube=new THREE.BoxGeometry(1,1,1);
 function box(parent,w,h,d,x,y,z,material){
  const mesh=new THREE.Mesh(cube,material);
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 for(const x of [-8.68,-5.31]){
  box(root,.32,.075,.25,x,1.25,-3.78,dark);
  box(root,.085,.061,.24,x-.108,1.305,-3.78,dark);
  box(root,.123,.006,.057,x+.051,1.292,-3.852,display);
  for(let row=0;row<3;row++)for(let column=0;column<3;column++)
   box(root,.026,.006,.022,x+.01+column*.038,1.291,-3.80+row*.032,keys);
 }
 const television=box(root,.105,1.88,3.36,-11.19,2.57,1.13,dark);
 television.name='Flight information wall television';
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=432;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#101e34';ctx.fillRect(0,0,768,432);
 ctx.fillStyle='#193d59';ctx.fillRect(0,0,768,84);
 ctx.fillStyle='#edf5f8';ctx.font='bold 36px system-ui';ctx.fillText('NORTH AIRFIELD',38,54);
 ctx.font='23px system-ui';
 for(const [index,label,status] of [[0,'Operations desk','OPEN'],[1,'Scenic skydive','ASK AT DESK'],[2,'Outbound flights','UNAVAILABLE']]){
  const y=124+index*83;
  ctx.fillStyle='#172941';ctx.fillRect(28,y-17,712,64);
  ctx.fillStyle='#e0e9f0';ctx.textAlign='left';ctx.fillText(label,47,y+23);
  ctx.textAlign='right';ctx.fillStyle='#9cc8dc';ctx.fillText(status,718,y+23);
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 const tvScreen=new THREE.Mesh(new THREE.PlaneGeometry(3.22,1.74),new THREE.MeshBasicMaterial({map}));
 tvScreen.rotation.y=Math.PI/2;tvScreen.position.set(-11.132,2.57,1.13);root.add(tvScreen);

 const station={x:root.position.x-7,z:root.position.z-4.82};
 const talkTarget={x:station.x,z:root.position.z-2.77};
 const button=document.createElement('button');button.textContent='Talk to the flight attendant';button.style.display='none';document.body.append(button);
 const dialog=document.createElement('dialog');
 dialog.className='airfield-reception-dialog';
 dialog.setAttribute('aria-labelledby','airfield-dialog-title');
 dialog.innerHTML='<h2 id="airfield-dialog-title">Flight attendant</h2><p aria-live="polite"></p><div></div>';
 document.body.append(dialog);
 const style=document.createElement('style');
 style.textContent='.airfield-reception-dialog{box-sizing:border-box;width:min(480px,calc(100% - 32px));padding:22px;background:#122535;color:#eef7fb;border:1px solid #80abc2;border-radius:12px;font:500 15px/1.55 system-ui;z-index:30000}.airfield-reception-dialog::backdrop{background:#00121a88}.airfield-reception-dialog h2{margin:0;font-size:19px}.airfield-reception-dialog div{display:flex;flex-wrap:wrap;gap:8px}.airfield-reception-dialog button{padding:9px 13px;border-radius:6px;border:1px solid #86b8d1;background:#214560;color:#fff;font:600 14px system-ui;cursor:pointer}';
 document.head.append(style);
 const copy=dialog.querySelector('p'),choices=dialog.querySelector('div');
 function speak(line){
  if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance)return;
  try{
   speechSynthesis.cancel();
   const speech=new SpeechSynthesisUtterance(line);
   speech.lang='en-US';speech.rate=.97;
   const voice=speechSynthesis.getVoices().find(v=>/^en[-_]US$/i.test(v.lang)&&/samantha|zira|jenny|aria|female/i.test(v.name));
   if(voice)speech.voice=voice;
   speechSynthesis.speak(speech);
  }catch{}
 }
 function show(line,options,spoken=line){
  copy.textContent=line;choices.replaceChildren();speak(spoken);
  for(const [label,action] of options){
   const choice=document.createElement('button');choice.textContent=label;choice.onclick=action;choices.append(choice);
  }
  choices.firstElementChild?.focus();
 }
 dialog.addEventListener('close',()=>globalThis.speechSynthesis?.cancel());
 function close(){dialog.close()}
 function ask(){show('How can I help you?',[
  ['Can you fly me out of Zerconda?',outbound],['What options do I have?',options],['Close',close],
 ])}
 function outbound(){
  show('She laughs. “No, there’s nowhere safe for us to fly right now. We need to make contact with other parts of the world first. Our military is working on it.”',[
   ['What options do I have?',options],['Back',ask],['Close',close],
  ], 'Ha! No, there’s nowhere safe for us to fly right now. We need to make contact with other parts of the world first. Our military is working on it.');
 }
 function options(){
  show('You can skydive! We’ll take you up, and you can make your way down by parachute. It’s a lot of fun. We’ve only had one or two deaths. Would you like to skydive?',[
   ['Yes',()=>{if(startJump())close()}],['No',close],
  ]);
 }
 function open(){
  if(button.style.display==='none'||dialog.open||!canTalk())return;
  dialog.showModal();ask();
 }
 button.onclick=open;
 register(button,{id:'airfield-reception',label:button.textContent,target:()=>({...talkTarget,y:1.45}),priority:135});
 let actor;
 return {
  get open(){return dialog.open},
  update(dt){
   const player=getPlayer();
   if(!player)return;
   const distance=Math.hypot(player.x-talkTarget.x,player.z-talkTarget.z);
   const near=distance<3&&canTalk();
   button.style.display=near&&!dialog.open?'block':'none';
   if(dialog.open&&distance>4)dialog.close();
   if(distance<23&&!actor){
    actor=createRealisticHuman({modelUrl:'./assets/citizen-20-v196.glb',initialOutfit:{native:true},
     onReady:()=>styleClair(actor.root)});
    actor.root.name='North Airfield flight attendant';
    actor.root.position.set(-7,.10,-4.82);
    actor.root.userData.cameraPassThrough=true;
    root.add(actor.root);
    actor.readyPromise.catch(()=>{});
   }
   if(actor?.ready&&distance<23)actor.update(dt,0);
  },
 };
}
