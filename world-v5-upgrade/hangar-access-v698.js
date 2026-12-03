const storageKey='zerconda.hangar-3.approved-codes.v1';
const validCode=code=>/^\d{5}$/.test(code);

export function createHangarAccess({getPlayer,verifyAdmin,register,hinge,canUse}){
 const x=-270,z=-341;
 const statusText={unlock:'Hangar 3 keypad',manage:'Manage Hangar 3 codes'};
 let angle=0,hold=0,panel=null,verifiedAdmin=false;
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
 const onInside=()=>getPlayer().x>x+.36;
 function open(){hold=7;}
 function dialog(mode){
  if(panel||!closeEnough())return;
  const ui=document.createElement('dialog');
  panel=ui;verifiedAdmin=false;
  ui.style.cssText='background:#13232e;color:#f1f7ff;border:1px solid #758c9b;border-radius:10px;padding:20px;max-width:min(90vw,400px);font:15px system-ui';
  const title=document.createElement('h2');
  title.textContent=statusText[mode];title.id='hangar-3-code-title';title.style.margin='0 0 12px';
  ui.setAttribute('aria-labelledby',title.id);
  const form=document.createElement('form');
  const label=document.createElement('label');
  label.htmlFor='hangar-3-code';label.textContent=mode==='manage'?'Admin code':'Access code';
  const input=document.createElement('input');
  input.id='hangar-3-code';input.type='password';input.inputMode='numeric';input.maxLength=5;
  input.autocomplete='off';input.required=true;input.pattern='[0-9]{5}';
  input.style.cssText='display:block;padding:8px;margin:8px 0 12px;font:inherit';
  const feedback=document.createElement('p');feedback.setAttribute('role','status');
  const submit=document.createElement('button');submit.type='submit';submit.textContent=mode==='manage'?'Verify admin code':'Unlock door';
  const remove=document.createElement('button');remove.type='submit';remove.textContent='Revoke code';remove.hidden=true;
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Close';cancel.onclick=()=>ui.close();
  form.append(label,input,feedback,submit,' ',remove,' ',cancel);
  ui.append(title,form);
  ui.onclose=()=>{ui.remove();panel=null;verifiedAdmin=false;};
  form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled||!validCode(input.value))return;
   const code=input.value;
   submit.disabled=remove.disabled=true;
   try{
    if(mode==='manage'&&verifiedAdmin){
     const hash=await digest(code);
     if(!ui.open)return;
     const codes=read();
     const revoking=event.submitter===remove;
     const next=revoking?codes.filter(value=>value!==hash):[...new Set([...codes,hash])];
     localStorage.setItem(storageKey,JSON.stringify(next));
     feedback.textContent=revoking?'Code revoked in this browser.':'Code approved in this browser.';
    }else if(mode==='manage'){
     const allowed=await verifyAdmin(code);
     if(!ui.open)return;
     if(!allowed){feedback.textContent='Admin code was not recognized.';return;}
     verifiedAdmin=true;
     label.textContent='Five-digit hangar code';
     submit.textContent='Approve code';
     remove.hidden=false;
     feedback.textContent='You can approve or revoke codes for this browser.';
    }else{
     const allowed=read().includes(await digest(code))||await verifyAdmin(code);
     if(!ui.open)return;
     if(!allowed){feedback.textContent='Code was not recognized.';return;}
     if(closeEnough())open();
     ui.close();
    }
   }catch{if(ui.open)feedback.textContent='The code could not be checked or saved.';}
   finally{if(ui.open){submit.disabled=remove.disabled=false;input.value='';input.focus();}}
  };
  document.body.append(ui);ui.showModal();input.focus();
 }
 function action(id,label,run,when){
  const button=document.createElement('button');
  button.textContent=label;button.type='button';button.onclick=run;
  document.body.append(button);
  register(button,{id,label,when,priority:129,target:()=>({x,y:1.35,z})});
 }
 action('hangar-3-keypad','Enter hangar code',()=>dialog('unlock'),()=>!panel&&closeEnough()&&!onInside()&&hold<=0);
 action('hangar-3-approve','Manage hangar codes',()=>dialog('manage'),()=>!panel&&closeEnough()&&!onInside());
 action('hangar-3-exit','Open exit door',open,()=>!panel&&closeEnough()&&onInside()&&hold<=0);
 return {
  update(dt){
   hold=Math.max(0,hold-dt);
   const p=getPlayer(),inFrame=Math.abs(p.x-x)<.85&&Math.abs(p.z-z)<.96;
   const target=hold>0||(angle>.9&&inFrame)?1.66:0;
   angle+=Math.sign(target-angle)*Math.min(Math.abs(target-angle),dt*3);
   hinge.rotation.y=angle;
  },
  blocks(px,pz){
   if(px<=-270.4||px>=-229.6||Math.abs(pz+328)>=18.4)return false;
   const throat=px<-269.36&&Math.abs(pz-z)<.58;
   if(throat)return angle<1.28;
   return px<=-269.36||px>=-230.62||Math.abs(pz+328)>=17.35;
  }
 };
}
