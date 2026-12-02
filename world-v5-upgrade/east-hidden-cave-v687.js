import * as T from 'three';

const exterior={x:917.2,z:-379.1};
const room={start:946,end:970,z:exterior.z};
const caveCode='7316';
export const nearCaveApproach=(x,z)=>Math.abs(x-916)<5&&Math.abs(z-exterior.z)<2.6;
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;

export function addHiddenCave(scene,{terrain,player,teleport,verifyAdmin}){
 const mouth=terrain(exterior.x-.6,exterior.z);
 const floor=mouth-4;
 const cliff=new T.Group();
 cliff.name='Concealed cave door';
 cliff.position.set(exterior.x,mouth,exterior.z);
 scene.add(cliff);
 const rockMap=new T.TextureLoader().load(new URL('./assets/alpine-granite-v155.png',import.meta.url).href);
 rockMap.colorSpace=T.SRGBColorSpace;
 rockMap.wrapS=rockMap.wrapT=T.RepeatWrapping;
 const material=(color,extra={})=>new T.MeshStandardMaterial({map:rockMap,color,roughness:.98,...extra});
 const rock=material('#615c45'),dark=material('#514d3d'),moss=material('#535d31');
 const black=new T.MeshBasicMaterial({color:'#080a08'});
 const hinge=new T.Group();
 hinge.position.set(-.18,0,-.72);cliff.add(hinge);
 function slab(parent,x,y,z,sx,sy,sz,mat,turn=0){
  const geometry=new T.IcosahedronGeometry(1,2);
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.x=turn;
  mesh.receiveShadow=true;
  parent.add(mesh);
 }
 function box(parent,x,y,z,sx,sy,sz,mat){
  const mesh=new T.Mesh(new T.BoxGeometry(sx,sy,sz),mat);
  mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);
 }
 box(cliff,-.17,1.02,0,.08,2.1,1.51,black);
 slab(hinge,-.13,1.02,.73,.29,1.25,.79,rock,.13);
 slab(hinge,-.15,.48,.78,.22,.52,.71,dark,-.31);
 slab(hinge,-.23,1.39,.51,.13,.37,.28,moss,.16);
 const grip=new T.Mesh(new T.TorusGeometry(.065,.013,6,14),new T.MeshStandardMaterial({color:'#463d2c',metalness:.55,roughness:.7}));
 grip.rotation.y=Math.PI/2;grip.position.set(-.42,.94,1.2);hinge.add(grip);
 for(const side of [-1,1]){
  slab(cliff,.05,.68,side*1.2,.81,1.08,.66,rock,side*.55);
  slab(cliff,-.35,.27,side*1.77,.56,.48,.60,moss,side*.2);
 }
 slab(cliff,.25,2.05,.07,.96,.68,1.42,rock,-.15);
 slab(cliff,-.15,2.34,-.58,.57,.38,.7,moss,.43);

 const cave=new T.Group();
 cave.name='Hidden mountain cave';
 cave.visible=false;
 scene.add(cave);
 const darkness=new T.MeshStandardMaterial({map:rockMap,color:'#4e4940',roughness:1,side:T.DoubleSide});
 const sediment=new T.MeshStandardMaterial({map:rockMap,color:'#6f6050',roughness:.98});
 box(cave,(room.start+room.end)/2,floor-.15,room.z,room.end-room.start,.3,9.5,sediment);
 box(cave,room.start+.10,floor+2.28,room.z,.31,4.62,9.5,darkness);
 box(cave,room.end-.1,floor+2.28,room.z,.31,4.62,9.5,darkness);
 const points=[],uv=[],triangles=[];
 for(let row=0;row<=16;row++){
  const x=T.MathUtils.lerp(room.start,room.end,row/16);
  for(let col=0;col<=20;col++){
   const a=Math.PI*col/20;
   const wave=Math.sin(row*1.7+col*.75)*.18+Math.cos(row*.5-col*.83)*.23;
   points.push(x,floor+Math.sin(a)*(4+wave),room.z+Math.cos(a)*(4.55+wave));
   uv.push(x*.18,col*.22);
   if(row&&col){
    const k=row*21+col;
    triangles.push(k,k-1,k-21,k-21,k-1,k-22);
   }
  }
 }
 const shell=new T.BufferGeometry();
 shell.setAttribute('position',new T.Float32BufferAttribute(points,3));
 shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 shell.setIndex(triangles);shell.computeVertexNormals();
 cave.add(new T.Mesh(shell,darkness));
 for(let i=0;i<24;i++){
  const x=room.start+1.7+(i*1.71)%20,z=room.z+(i%2===0?1:-1)*(2.6+(i*.31)%1.6);
  slab(cave,x,floor+.10,z,.24+(i*.35)%1.1,.21+(i*.16)%.73,.28+(i*.22)%.94,dark,i*.7);
 }
 for(const x of [949,961,967]){
  const lamp=new T.PointLight(0xe4af68,20,12,2);
  lamp.position.set(x,floor+2.0,room.z+2.5);cave.add(lamp);
  box(cave,x,floor+1.94,room.z+2.71,.14,.34,.14,new T.MeshStandardMaterial({color:'#d39e51',emissive:'#835221',emissiveIntensity:1.3}));
 }
 box(cave,947,floor+1.08,room.z,.17,2.15,1.49,black);

 let inside=false,busy=false,panel=null;
 const access=()=>{
  if(inside)return near(player(),948,room.z,2.15)?'Leave cave':null;
  return !busy&&near(player(),exterior.x-.7,exterior.z,2.3)?'Inspect stone seam':null;
 };
 function leave(){
  teleport(exterior.x-1.55,exterior.z,-Math.PI/2,mouth);
  cave.visible=false;inside=false;hinge.rotation.y=0;
 }
 function enter(){
  cave.visible=true;inside=true;
  teleport(room.start+3.1,room.z,Math.PI/2,floor);
 }
 function prompt(){
  if(!access())return;
  if(inside){leave();return;}
  if(panel||busy)return;
  const dialog=document.createElement('dialog');
  panel=dialog;
  dialog.setAttribute('aria-labelledby','cave-code-title');
  dialog.style.cssText='background:#15232a;color:#f2efe6;border:1px solid #7f8c8d;border-radius:12px;padding:20px;max-width:90vw;box-sizing:border-box;font:15px system-ui;z-index:15000;';
  dialog.innerHTML='<form><h2 id="cave-code-title" style="margin:0 0 14px">Stone door</h2><label for="cave-code">Access code</label><input id="cave-code" type="password" inputmode="numeric" autocomplete="off" maxlength="5" pattern="[0-9]{4,5}" required style="display:block;margin:8px 0 12px;padding:8px;font:inherit"><p role="status" style="min-height:1em"></p><button type="submit">Unlock door</button> <button type="button">Cancel</button></form>';
  const form=dialog.querySelector('form'),input=dialog.querySelector('input'),status=dialog.querySelector('p'),submit=dialog.querySelector('[type=submit]');
  dialog.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.onclose=()=>{dialog.remove();panel=null;};
  form.onsubmit=async event=>{
   event.preventDefault();
   submit.disabled=true;
   const code=input.value.trim();
   let authorized=code===caveCode;
   if(!authorized&&/^\d{5}$/.test(code)){
    try{authorized=await verifyAdmin(code)}catch{}
   }
   if(!dialog.open)return;
   if(!authorized){status.textContent='That code did not open the door.';submit.disabled=false;input.select();return;}
   busy=true;
   dialog.close();
   const start=performance.now();
   const swing=now=>{
    const t=Math.min(1,(now-start)/490);
    hinge.rotation.y=-1.4*t;
    if(t<1){requestAnimationFrame(swing);return;}
    enter();busy=false;
   };
   requestAnimationFrame(swing);
  };
  document.body.append(dialog);dialog.showModal();input.focus();
 }
 return {access,prompt,
  get modalOpen(){return !!panel?.open},
  get inside(){return inside},
  heightAt(){return inside?floor:null},
  canWalk(x,z){
   if(inside)return x>room.start+.49&&x<room.end-.49&&Math.abs(z-room.z)<3.65;
   return near({x,z},exterior.x+.18,exterior.z,1.05)?false:null;
  }
 };
}
