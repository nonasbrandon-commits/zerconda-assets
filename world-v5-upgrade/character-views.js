import * as THREE from 'three';
// Character inspection leaves the walking camera and avatar heading independent.
export function createCharacterViews({canvas,canUse=()=>true,onStop=()=>{},firstPersonEnabled=false}){
 const presets=[{id:'back',label:'Back',angle:Math.PI},{id:'front',label:'Front',angle:0},{id:'left',label:'Left side',angle:Math.PI/2},{id:'right',label:'Right side',angle:-Math.PI/2}];let index=0,open=false;
 if(firstPersonEnabled)presets.push({id:'first-person',label:'First person'});
 const firstPerson=()=>presets[index].id==='first-person';
 const inspecting=()=>index!==0&&!firstPerson();
 const style=document.createElement('style');style.textContent='#z-character-views{position:fixed;right:14px;top:118px;z-index:18400;font:600 14px system-ui;color:#effaff}#z-character-views button{min-height:42px;padding:9px 15px;border:1px solid #93b8ca;border-radius:8px;background:#153444;color:inherit;font:inherit;cursor:pointer}#z-character-views button:disabled{opacity:.5;cursor:default}#z-character-view-menu{margin-top:5px;display:grid;gap:4px;background:#102733f5;border:1px solid #87aabc;border-radius:9px;padding:6px;max-height:calc(100dvh - 184px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}#z-character-view-menu[hidden]{display:none}#z-character-view-menu button[aria-pressed=true]{background:#146387}@media(max-width:700px){#z-character-views{top:176px;right:12px}#z-character-views button{padding:8px 12px}#z-character-view-menu{max-height:calc(100dvh - 242px)}}';document.head.append(style);
 const root=document.createElement('div');root.id='z-character-views';const button=document.createElement('button');button.type='button';button.id='z-character-view-button';button.setAttribute('aria-controls','z-character-view-menu');const menu=document.createElement('div');menu.id='z-character-view-menu';menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','Character camera views');const done=document.createElement('button');done.type='button';done.textContent='Done';done.id='z-character-view-done';done.onclick=()=>select('back');root.append(button,done,menu);document.body.append(root);
 function refresh(){root.hidden=!open&&index===0;button.textContent='View: '+presets[index].label+' ▾';button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label','Character view: '+presets[index].label);menu.hidden=!open;for(const b of menu.children)b.setAttribute('aria-pressed',String(b.dataset.view===presets[index].id));}
 function select(id){const next=presets.findIndex(p=>p.id===id);if(next<0||next!==0&&!canUse())return false;index=next;open=false;onStop();refresh();canvas.focus({preventScroll:true});return true;}
 for(const preset of presets){const b=document.createElement('button');b.type='button';b.dataset.view=preset.id;b.textContent=preset.label;b.onclick=()=>select(preset.id);menu.append(b);}
 button.onclick=()=>{if(!canUse())return;open=!open;refresh();};for(const event of ['pointerdown','pointerup','click','wheel','keydown','keyup'])root.addEventListener(event,e=>e.stopPropagation());
 document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||[...document.querySelectorAll('[role=dialog]')].some(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'))return;if(e.code==='Escape'&&(index!==0||open)){e.preventDefault();e.stopImmediatePropagation();select('back');}else if(e.code==='KeyV'&&!e.repeat&&canUse()){e.preventDefault();select(presets[(index+1)%presets.length].id);}},true);
 const target=new THREE.Vector3();function update(){button.disabled=!canUse();if(button.disabled&&(index!==0||open))select('back');}
 let lastProbe=-Infinity,chosenOffset=0,lastMode=-1,lastYaw=0;const candidate=new THREE.Vector3(),best=new THREE.Vector3();
 function apply(camera,player,yaw,ground,resolve){if(!inspecting())return null;const preset=presets[index],desiredAngle=yaw+preset.angle;target.set(player.x,ground+1.14,player.z);const probe=offset=>{const a=desiredAngle+offset;camera.position.set(player.x+Math.sin(a)*3.3,ground+1.58,player.z+Math.cos(a)*3.3);resolve?.(camera,target);return camera.position.distanceTo(target);};
  if(index!==lastMode||Math.abs(yaw-lastYaw)>.03||performance.now()-lastProbe>400){let distance=probe(0);chosenOffset=0;best.copy(camera.position);if(distance<1.7)for(const offset of[Math.PI/2,-Math.PI/2,Math.PI]){const d=probe(offset);if(d>distance){distance=d;chosenOffset=offset;best.copy(camera.position);}}lastProbe=performance.now();lastMode=index;lastYaw=yaw;camera.position.copy(best);}else probe(chosenOffset);
  camera.lookAt(target);if(camera.fov!==46){camera.fov=46;camera.updateProjectionMatrix();}return{heading:yaw+chosenOffset};}

 function applyFirstPerson(camera,player,yaw,pitch,eyeHeight){
  if(!firstPerson())return false;
  camera.position.set(player.x,eyeHeight,player.z);
  const horizontal=Math.cos(pitch);
  target.set(player.x+Math.sin(yaw)*horizontal,eyeHeight+Math.sin(pitch),player.z+Math.cos(yaw)*horizontal);
  camera.lookAt(target);
  return true;
 }

 refresh();return{root,update,apply,applyFirstPerson,select,open(){if(canUse()){open=true;refresh();menu.querySelector('button')?.focus();}},get active(){return index!==0},get inspecting(){return inspecting()},get firstPerson(){return firstPerson()},get menuOpen(){return open},get mode(){return presets[index].id}};
}
