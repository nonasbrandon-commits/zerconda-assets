import {WINDOW_OUTFITS} from './fashion-outfits.js?v=588';
import {createBoutiqueDisplays} from './boutique-displays.js?v=588';
import {createBoutiqueExterior} from './boutique-exterior.js?v=588';
import {createPhotoPlanter} from './photo-planter.js?v=20261119-performance-v147';
import {GROUND_LEVEL} from './ground-level.js?v=20261119-level-ground-v117';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';
const men=[['City Classic','#447e9b','#a78e67'],['Coastal Linen','#e0d7bd','#9e9b86'],['Nightfall','#293b53','#434b53'],['Stone & Sage','#7d9685','#b5aa91'],['Club Indigo','#4b587c','#3a414b'],['Weekend Sport','#9caeb5','#414e5a',1],['Sandstone','#b9a17a','#776451',1],['Harbor Blue','#508eac','#d1c5a4',1],['Olive Trail','#6c8061','#796e54',1],['Midnight Luxe','#2d4856','#676875']];
const women=[['Pearl Lounge','#dfd5c8','#8e9d9a'],['Rose City','#b77e88','#535866'],['Ocean Breeze','#72adb8','#ddd5bf',1],['Sage Weekend','#9ba78b','#777a68',1],['Midnight Chic','#454b65','#303d46'],['Sunset Walk','#c38c71','#ac9c81',1],['Lavender Street','#a193b1','#596478'],['Sand & Sky','#9cb9c5','#bba589'],['Emerald Evening','#427e71','#485b57'],['Soft Coral','#c9978f','#b2b5a5']];
export const CLOTHING_CATALOG=[...men.map((a,i)=>({id:'men-'+(i+1),collection:'Men',name:a[0],shirt:a[1],pants:a[2],shorts:!!a[3],tee:!!a[3],shoes:i%2?'#e0ddd1':'#303b40',hat:'none',glasses:i===9,bag:'none',accessoryColor:'#826544'})),...women.map((a,i)=>({id:'women-'+(i+1),collection:'Women',name:a[0],shirt:a[1],pants:a[2],shorts:!!a[3],tee:!!a[3],shoes:i%2?'#bda78f':'#e0ddd1',hat:'none',glasses:i===4||i===8,bag:i%3===0?'purse':i%3===1?'crossbody':'none',accessoryColor:i%2?'#b49476':'#574a46'})),...WINDOW_OUTFITS];
export function createClothingBoutique(scene,{getPlayer,canEnter=()=>true,applyOutfit=()=>{},onTeleport=()=>{},onMessage=()=>{}}={}){
 const root=new THREE.Group();root.name='Zerconda Thread & Coast boutique';root.userData.customInterior=true;scene.add(root);const interior=new THREE.Group();interior.name='Thread & Coast showroom';interior.position.set(3000,.32,3000);interior.visible=false;interior.userData.customInterior=true;scene.add(interior);const bounds={x:188,z:61,w:30,d:26},entry={x:188,z:76},key='zerconda-player-wardrobe-v1';
 const M=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),stone=M(0xd8d2c3),dark=M(0x354841),gold=M(0xb39464,.35),wood=M(0x94765b),cream=M(0xf0eadd),rose=M(0xb68e88),glass=new THREE.MeshPhysicalMaterial({color:0x93b5b2,roughness:.12,transparent:true,opacity:.45});
 function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=h>.16;o.receiveShadow=true;g.add(o);return o;}
 function sign(g,s,x,y,z,w,h,angle=0){const c=document.createElement('canvas');c.width=1024;c.height=256;const a=c.getContext('2d');a.fillStyle='#354b44';a.fillRect(0,0,1024,256);a.fillStyle='#eee2c7';a.textAlign='center';a.textBaseline='middle';a.font='60px Georgia';a.fillText(s,512,128,990);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));p.position.set(x,y,z);p.rotation.y=angle;g.add(p);}
 function batch(g){const bins=new Map();for(const o of [...g.children])if(o.isMesh&&!o.material.isMeshBasicMaterial){o.updateMatrix();const geo=o.geometry.clone().applyMatrix4(o.matrix),a=bins.get(o.material)||[];a.push(geo.index?geo.toNonIndexed():geo);bins.set(o.material,a);g.remove(o);o.geometry.dispose();}for(const [m,a]of bins){const o=new THREE.Mesh(mergeGeometries(a),m);o.castShadow=true;o.receiveShadow=true;g.add(o);a.forEach(g=>g.dispose());}}
 const exterior=createBoutiqueExterior(root);
 const charcoal=M(0x222421,.87),bronze=M(0x8a633c,.35),floorPaint=M(0xa48e75,.55);
 const warm=new THREE.MeshBasicMaterial({color:0xffc383});
 box(interior,22,.18,20,0,-.09,0,floorPaint);
 for(let i=-12;i<=12;i++)box(interior,.012,.004,19.9,i*.85,.004,0,bronze);
 box(interior,22,.18,20,0,4.1,0,charcoal);
 for(const x of [-11,11]){
  box(interior,.18,4.1,20,x,2.05,0,charcoal);
  box(interior,.035,.04,19.5,x*.986,3.58,0,warm);
 }
 box(interior,22,4.1,.18,0,2.05,-10,charcoal);
 for(let i=-15;i<=15;i++)box(interior,.052,3.8,.075,i*.65,1.94,-9.86,wood);
 box(interior,20,.035,.05,0,3.58,-9.81,warm);
 sign(interior,'THREAD & COAST',0,3.10,-9.68,9,.75);
 sign(interior,'FITTING STUDIO',0,2.54,-9.65,4.3,.42);
 box(interior,3.8,.15,2.42,0,.075,-3,wood);
 box(interior,3.72,.024,2.34,0,.162,-3,rose);
 const links=[];
 for(const side of [-1,1]){
  const x=side*7.0;
  box(interior,7.8,3.3,.045,x,1.72,9.55,glass);
  box(interior,7.85,.055,.13,x,.12,9.53,dark);box(interior,7.85,.055,.13,x,3.39,9.53,dark);
  for(const dx of [-3.83,0,3.83])box(interior,.10,3.34,.16,x+dx,1.73,9.53,dark);
  const leaf=new THREE.Group();leaf.name='Showroom glass exit door';leaf.position.set(side*1.51,0,9.50);interior.add(leaf);
  box(leaf,3.01,3.28,.043,0,1.72,0,glass);
  for(const dx of [-1.48,1.48])box(leaf,.075,3.35,.12,dx,1.72,0,dark);
  for(const y of [.095,3.38])box(leaf,3.03,.078,.12,0,y,0,dark);
  box(leaf,.055,.52,.12,-side*1.20,1.52,-.055,bronze);
  links.push({leaf,side});
  box(interior,1.45,.43,1.11,side*6.6,.215,7.9,wood);
  box(interior,1.35,.14,1.02,side*6.6,.49,7.9,rose);
 }
 sign(interior,'EXIT',0,3.59,9.47,1.05,.35,Math.PI);
 createBoutiqueDisplays(interior,{interior:true});
 batch(interior);
 for(const x of [-6,0,6])for(const z of [-5,4]){
  const light=new THREE.PointLight(0xffe0ad,10,15,2);light.position.set(x,3.6,z);interior.add(light);
  box(interior,.55,.043,.55,x,3.98,z,warm);
 }
 let exitDoorSlide=0;

 let previewOffset=false,active=false,editing=false,back=null,saved={...CLOTHING_CATALOG[0]},draft=null,collection='Men';const hidden=new Map();
 const validColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);function sanitize(o){const base=CLOTHING_CATALOG.find(x=>x.id===o?.id)||CLOTHING_CATALOG[0];return {...base,...Object.fromEntries(['shirt','pants','shoes','accessoryColor'].filter(k=>validColor(o?.[k])).map(k=>[k,o[k]])),shorts:typeof o?.shorts==='boolean'?o.shorts:base.shorts,tee:typeof o?.tee==='boolean'?o.tee:base.tee,hat:'none',glasses:typeof o?.glasses==='boolean'?o.glasses:base.glasses,bag:['none','purse','crossbody'].includes(o?.bag)?o.bag:base.bag};}
 try{const s=JSON.parse(localStorage.getItem(key)||'null');if(s)saved=sanitize(s);}catch{}applyOutfit(saved);
 function focus(){for(const o of scene.children)if(o!==interior&&!o.isLight&&!/avatar|player/i.test(o.name)){if(!hidden.has(o))hidden.set(o,o.visible);o.visible=false;}}
 function teleport(px,pz,yaw=0){const p=getPlayer();p.x=3000+px;p.z=3000+pz;onTeleport(p.x,heightAt(p.x,p.z),p.z,yaw);}
 function enter(){if(active||!canEnter())return;back={...getPlayer()};active=true;interior.visible=true;focus();teleport(0,6.65,Math.PI);}
 function exit(){if(!active)return;cancel();active=false;interior.visible=false;for(const [o,v]of hidden)o.visible=v;hidden.clear();const p=getPlayer();p.x=entry.x;p.z=entry.z+2;onTeleport(p.x,0,p.z,0);}
 const panel=document.createElement('section');panel.id='zerconda-wardrobe';panel.setAttribute('aria-label','Clothing and accessories');panel.style.cssText='display:none;position:fixed;z-index:17500;right:12px;top:76px;width:min(390px,calc(100vw - 32px));max-height:78dvh;overflow:auto;box-sizing:border-box;padding:16px;background:#263e36f5;color:#f7eddb;border:1px solid #c4a875;border-radius:14px;font:14px system-ui;touch-action:pan-y';document.body.appendChild(panel);const responsive=document.createElement('style');responsive.textContent='@media(max-width:700px){#zerconda-wardrobe{top:auto!important;bottom:10px;max-height:45dvh!important}#zerconda-wardrobe button,#zerconda-wardrobe select{min-height:44px;font-size:16px}}';document.head.appendChild(responsive);
 function el(tag,s,parent=panel){const e=document.createElement(tag);e.textContent=s||'';parent.appendChild(e);return e;}function button(s,fn,parent=panel){const b=el('button',s,parent);b.type='button';b.style.cssText='min-height:44px;padding:9px 12px;margin:4px;border:1px solid #b8aa89;border-radius:7px;background:#e0d6bd;color:#233e33;cursor:pointer;font:600 14px system-ui';b.onclick=fn;return b;}
 let previewName,grid,feedback;function apply(){applyOutfit(draft);if(previewName)previewName.textContent=draft.name+' · '+(draft.shorts?'Shorts':'Pants');}
 function choose(id){const o=CLOTHING_CATALOG.find(o=>o.id===id);if(!o)return false;draft={...o};apply();render();return true;}
 function select(title,field,choices){const l=el('label',title+' ');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0';const e=el('select','',l);e.style.cssText='padding:8px;max-width:64%;font-size:16px';e.setAttribute('aria-label',title);for(const [v,t]of choices){const o=el('option',t,e);o.value=String(v);}e.value=String(draft[field]);e.onchange=()=>{draft[field]=field==='shorts'||field==='tee'||field==='glasses'?e.value==='true':e.value;apply();};}
 function render(){panel.replaceChildren();el('h3','Thread & Coast · Fitting studio');el('p','Browse the fitting studio and window collection.');previewName=el('p',draft.name);const tabs=el('div');button('Men',()=>{collection='Men';render();},tabs);button('Women',()=>{collection='Women';render();},tabs);grid=el('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';for(const o of CLOTHING_CATALOG.filter(o=>o.collection===collection)){const b=button(o.name,()=>choose(o.id),grid);b.style.borderLeft='8px solid '+o.shirt;b.setAttribute('aria-pressed',draft.id===o.id?'true':'false');}el('h4','Mix & match');for(const [field,title]of [['shirt','Shirt color'],['pants','Pants / shorts color'],['shoes','Shoe color'],['accessoryColor','Accessory color']]){const row=el('label',title+' ');row.style.cssText='display:flex;justify-content:space-between;align-items:center;margin:10px 0';const input=el('input','',row);input.type='color';input.value=draft[field];input.setAttribute('aria-label',title);input.style.cssText='height:36px;width:70px';input.oninput=()=>{draft[field]=input.value;apply();};}
 select('Top','tee',[[false,'Collared shirt'],[true,'Short-sleeve top']]);select('Bottom','shorts',[[false,'Pants'],[true,'Shorts']]);select('Sunglasses','glasses',[[false,'None'],[true,'Wear sunglasses']]);select('Bag','bag',[['none','No bag'],['purse','Purse'],['crossbody','Crossbody bag']]);button('Save & wear outfit',save);button('Cancel changes',cancel);feedback=el('p','Changes save in this browser. No payment is charged.');apply();}
 function open(){if(!active)return;editing=true;draft={...saved};collection=draft.collection;teleport(0,-3,0);panel.style.display='block';render();}
 function save(){if(!editing)return false;saved=sanitize(draft);let persisted=true;try{localStorage.setItem(key,JSON.stringify(saved));}catch{persisted=false;}editing=false;panel.style.display='none';applyOutfit(saved);onMessage(persisted?'Outfit saved. You are wearing it now.':'Outfit applied for this visit; browser storage is unavailable.');return true;}
 function cancel(){if(editing)applyOutfit(saved);editing=false;draft=null;panel.style.display='none';}
 panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape')cancel();});
 const sources=[];function action(id,label,target,when,fn,priority=110){const b=document.createElement('button');b.style.display='none';document.body.appendChild(b);b.onclick=fn;registerTownAction(b,{id:'clothing-'+id,label,target:()=>({...target,y:1.4}),priority});sources.push({b,when:id==='enter'||id==='exit'?()=>false:when});}
 action('enter','Enter Thread & Coast · Clothing',entry,()=>!active&&canEnter()&&Math.hypot(getPlayer().x-entry.x,getPlayer().z-entry.z)<5,enter,125);action('exit','Exit clothing boutique',{x:3000,z:3008},()=>active&&!editing,exit,90);action('fit','Try outfits · Fitting studio',{x:3000,z:2997},()=>active&&!editing,open,120);
 function contains(x,z){
  const px=x-3000,pz=z-3000;
  if(Math.abs(px)>10.5||pz< -9.5||pz>9.7)return false;
  if(pz>9.18)return Math.abs(px)<1.27&&exitDoorSlide>.66;
  if(Math.abs(px)>7.45&&pz>=-6&&pz<=7.1)return false;
  if(Math.abs(Math.abs(px)-6.6)<.91&&Math.abs(pz-7.9)<.68)return false;
  return true;
 }
 function heightAt(x,z){
  if(active)return interior.position.y+(Math.abs(x-3000)<1.87&&Math.abs(z-2997)<1.18?.174:0);
  return Math.abs(x-188)<4&&z>74&&z<82?GROUND_LEVEL:null;
 }
 return {root,exterior,ready:exterior.ready,interior,entry,bounds,enter,exit,open,save,cancel,choose,contains,get active(){return active},get panelOpen(){return editing},get saved(){return {...saved}},get draft(){return draft?{...draft}:null},heightAt,blocks(x,z){return Math.abs(x-188)<15.4&&Math.abs(z-61)<13.4},update(dt=.016){const p=getPlayer();exterior.update?.(dt,p);if(!active&&canEnter()&&Math.abs(p.x-188)<1.2&&p.z<75.25&&p.z>74.3)enter();if(active){
 const nearDoor=Math.abs(p.x-3000)<2.35&&p.z>3007.05;
 exitDoorSlide=THREE.MathUtils.damp(exitDoorSlide,nearDoor?1:0,10,dt);
 for(const {leaf,side} of links)leaf.position.x=side*(1.51+exitDoorSlide*2.9);
 if(!editing&&exitDoorSlide>.66&&Math.abs(p.x-3000)<1.25&&p.z>3009.30)exit();
 }if(active)focus();for(const o of sources)o.b.style.display=o.when()?'block':'none';},clampCamera(p){p.x=THREE.MathUtils.clamp(p.x,2989.5,3010.5);p.z=THREE.MathUtils.clamp(p.z,2990.5,3009.5);p.y=THREE.MathUtils.clamp(p.y,1.6+interior.position.y,3.5+interior.position.y);},updateCamera(camera,dt){if(!editing){if(previewOffset){camera.clearViewOffset();previewOffset=false;}return;}if(innerWidth<700){camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.23,innerWidth,innerHeight);previewOffset=true;}else if(previewOffset){camera.clearViewOffset();previewOffset=false;}const p=getPlayer();camera.position.lerp(new THREE.Vector3(p.x+1.1,1.35+interior.position.y,p.z+3.4),Math.min(1,dt*10));camera.lookAt(p.x,1.05+interior.position.y,p.z);}};
}
