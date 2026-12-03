export const hangarWorkroom={x:-254.8,z:-319,left:-15.15,right:5.48,depth:8.85,height:5.7,cabinet:{x:3.5,z:8.34}};
const storageKey='zerconda.hangar-3.approved-codes.v1';
const validCode=code=>/^\d{5}$/.test(code);

export function createHangarAccess({getPlayer,verifyAdmin,register,hinge,canUse,interiorRoom=false}){
 const x=interiorRoom?hangarWorkroom.x:-270,z=interiorRoom?hangarWorkroom.z:-341;
 const ahead=p=>interiorRoom?p.z-z:p.x-x;
 const lateral=p=>interiorRoom?x-p.x:p.z-z;
 let angle=0,hold=0,panel=null,openedFromInside=false;
 function read(){
  try{
   const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
   return Array.isArray(saved)?saved.filter(value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)):[];
  }catch{return [];}
 }
 async function digest(code){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('zerconda:hangar-3:'+code));
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
 }
 const closeEnough=()=>{
  const p=getPlayer();
  return canUse()&&Math.hypot(p.x-x,p.z-z)<2.65;
 };
 const onInside=()=>ahead(getPlayer())>(interiorRoom?0:.36);
 const roomLights=interiorRoom?hinge.parent?.getObjectByName("Workroom interior lights"):null;
 function open(){openedFromInside=onInside();hold=7;}
 const canEnter=()=>!panel&&closeEnough()&&!onInside()&&hold<=0;
 const canExit=()=>!panel&&closeEnough()&&onInside()&&hold<=0;
 function openExit(){
  if(canExit())open();
 }
 function dialog(){
  if(!canEnter())return;
  const ui=document.createElement('dialog');
  panel=ui;
  ui.style.cssText='background:#13232e;color:#f1f7ff;border:1px solid #758c9b;border-radius:10px;padding:20px;max-width:min(90vw,400px);font:15px system-ui';
  const title=document.createElement('h2');
  title.textContent=interiorRoom?'Hangar workroom keypad':'Hangar 3 keypad';title.id='hangar-3-code-title';title.style.margin='0 0 12px';
  ui.setAttribute('aria-labelledby',title.id);
  const form=document.createElement('form');
  const label=document.createElement('label');
  label.htmlFor='hangar-3-code';label.textContent='Access code';
  const input=document.createElement('input');
  input.id='hangar-3-code';input.type='password';input.inputMode='numeric';input.maxLength=5;
  input.autocomplete='off';input.required=true;input.pattern='[0-9]{5}';
  input.style.cssText='display:block;padding:8px;margin:8px 0 12px;font:inherit';
  const feedback=document.createElement('p');feedback.setAttribute('role','status');
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Unlock door';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Close';cancel.onclick=()=>ui.close();
  form.append(label,input,feedback,submit,' ',cancel);
  ui.append(title,form);
  ui.onclose=()=>{ui.remove();panel=null;};
  form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled||!validCode(input.value))return;
   const code=input.value;
   submit.disabled=true;
   try{
     const approved=interiorRoom?code==='42683':read().includes(await digest(code));
     const allowed=approved||await verifyAdmin(code);
     if(!ui.open)return;
     if(!allowed){feedback.textContent='Code was not recognized.';return;}
     if(closeEnough()&&!onInside())open();
     ui.close();
   }catch{if(ui.open)feedback.textContent='The code could not be checked.';}
   finally{if(ui.open){submit.disabled=false;input.value='';input.focus();}}
  };
  document.body.append(ui);ui.showModal();input.focus();
 }
 function action(id,label,run,when){
  const button=document.createElement('button');
  button.textContent=label;button.type='button';button.onclick=run;
  document.body.append(button);
  register(button,{id,label,when,priority:129,target:()=>({x,y:1.35,z})});
 }
 action(interiorRoom?'hangar-3-room-keypad':'hangar-3-keypad',interiorRoom?'Enter workroom code':'Enter hangar code',dialog,canEnter);
 action(interiorRoom?'hangar-3-room-exit':'hangar-3-exit',interiorRoom?'Open workroom door':'Open exit door',openExit,canExit);
 return {
  update(dt){
   hold=Math.max(0,hold-dt);
   const p=getPlayer();
   const depth=ahead(p),offset=lateral(p);
   if(roomLights)roomLights.visible=depth>=0&&depth<=hangarWorkroom.depth&&
    p.x>=x+hangarWorkroom.left&&p.x<=x+hangarWorkroom.right;
   const doorwayOccupied=Math.abs(depth)<.85&&Math.abs(offset)<.96;
   const swingOccupied=depth>=0&&Math.hypot(depth,offset+.88)<1.95;
   const crossed=openedFromInside?depth<-.85:depth>.85&&!swingOccupied;
   if(crossed)hold=0;
   const target=hold>0||(angle>.9&&(doorwayOccupied||swingOccupied))?1.66:0;
   angle+=Math.sign(target-angle)*Math.min(Math.abs(target-angle),dt*4.5);
   hinge.rotation.y=angle;
  },
  blocks(px,pz){
   if(interiorRoom){
    const side=px-x,depth=pz-z;
    const {left,right,depth:back}=hangarWorkroom;
    if(side<left-.35||side>right+.35||depth<-.33||depth>back+.35)return false;
    if(side>right-.34)return true;
    if(depth<.34)return Math.abs(side)>=.58||angle<1.28;
    return (Math.abs(side+3.6)<2.14&&Math.abs(depth-4.5)<1.03)||
      (Math.abs(side+3.62)<.67&&Math.abs(depth-6.09)<.72)||
      (Math.abs(side+3.55)<3.16&&Math.abs(depth-8.102)<.61)||
      (Math.abs(side+11.2)<.57&&Math.abs(depth-7.44)<.57)||
      (Math.abs(side-hangarWorkroom.cabinet.x)<1.12&&Math.abs(depth-hangarWorkroom.cabinet.z)<.69);
   }
   if(px<=-270.4||px>=-229.6||Math.abs(pz+328)>=18.4)return false;
   const throat=px<-269.36&&Math.abs(pz-z)<.58;
   if(throat)return angle<1.28;
   return px<=-269.36||px>=-230.62||Math.abs(pz+328)>=17.35;
  }
 };
}
