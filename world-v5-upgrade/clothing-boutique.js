import {WINDOW_OUTFITS} from './fashion-outfits.js?v=588';
import {createBoutiqueDisplays} from './boutique-displays.js?v=588';
import {createBoutiqueExterior} from './boutique-exterior.js?v=590';
import {createPhotoPlanter} from './photo-planter.js?v=20261119-performance-v147';
import {GROUND_LEVEL} from './ground-level.js?v=20261119-level-ground-v117';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';
const men=[['City Classic','#447e9b','#a78e67'],['Coastal Linen','#e0d7bd','#9e9b86'],['Nightfall','#293b53','#434b53'],['Stone & Sage','#7d9685','#b5aa91'],['Club Indigo','#4b587c','#3a414b'],['Weekend Sport','#9caeb5','#414e5a',1],['Sandstone','#b9a17a','#776451',1],['Harbor Blue','#508eac','#d1c5a4',1],['Olive Trail','#6c8061','#796e54',1],['Midnight Luxe','#2d4856','#676875']];
const women=[['Pearl Lounge','#dfd5c8','#8e9d9a'],['Rose City','#b77e88','#535866'],['Ocean Breeze','#72adb8','#ddd5bf',1],['Sage Weekend','#9ba78b','#777a68',1],['Midnight Chic','#454b65','#303d46'],['Sunset Walk','#c38c71','#ac9c81',1],['Lavender Street','#a193b1','#596478'],['Sand & Sky','#9cb9c5','#bba589'],['Emerald Evening','#427e71','#485b57'],['Soft Coral','#c9978f','#b2b5a5']];
export const CLOTHING_CATALOG=[...men.map((a,i)=>({id:'men-'+(i+1),collection:'Men',name:a[0],shirt:a[1],pants:a[2],shorts:!!a[3],tee:!!a[3],shoes:i%2?'#e0ddd1':'#303b40',hat:'none',glasses:i===9,bag:'none',accessoryColor:'#826544'})),...women.map((a,i)=>({id:'women-'+(i+1),collection:'Women',name:a[0],shirt:a[1],pants:a[2],shorts:!!a[3],tee:!!a[3],shoes:i%2?'#bda78f':'#e0ddd1',hat:'none',glasses:i===4||i===8,bag:i%3===0?'purse':i%3===1?'crossbody':'none',accessoryColor:i%2?'#b49476':'#574a46'})),...WINDOW_OUTFITS];
export function createClothingBoutique(scene,{getPlayer,canEnter=()=>true,applyOutfit=()=>{},onMessage=()=>{}}={}){
 const root=new THREE.Group();
 root.name='Zerconda Thread & Coast boutique';
 root.userData.customInterior=true;
 scene.add(root);
 const bounds={x:188,z:61,w:30,d:26},entry={x:188,z:74.18},key='zerconda-player-wardrobe-v1';
 const floorY=.055,interior=new THREE.Group();
 interior.name='Thread & Coast walk-in showroom';
 interior.position.set(bounds.x,floorY,bounds.z);
 root.add(interior);
 const M=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
 const wood=M(0x674735),rose=M(0x8b685f);
 function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=h>.16;o.receiveShadow=true;g.add(o);return o;}
 function sign(g,s,x,y,z,w,h,angle=0){const c=document.createElement('canvas');c.width=1024;c.height=256;const a=c.getContext('2d');a.fillStyle='#354b44';a.fillRect(0,0,1024,256);a.fillStyle='#eee2c7';a.textAlign='center';a.textBaseline='middle';a.font='60px Georgia';a.fillText(s,512,128,990);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));p.position.set(x,y,z);p.rotation.y=angle;g.add(p);}
 function batch(g){const bins=new Map();for(const o of [...g.children])if(o.isMesh&&!o.material.isMeshBasicMaterial){o.updateMatrix();const geo=o.geometry.clone().applyMatrix4(o.matrix),a=bins.get(o.material)||[];a.push(geo.index?geo.toNonIndexed():geo);bins.set(o.material,a);g.remove(o);o.geometry.dispose();}for(const [m,a]of bins){const o=new THREE.Mesh(mergeGeometries(a),m);o.castShadow=true;o.receiveShadow=true;g.add(o);a.forEach(g=>g.dispose());}}
 const exterior=createBoutiqueExterior(root);
 const charcoal=M(0x262322,.83),bronze=M(0xa67749,.45);
 const warm=new THREE.MeshBasicMaterial({color:0xffca88});
 const tileCanvas=document.createElement('canvas');tileCanvas.width=256;tileCanvas.height=256;
 const tile=tileCanvas.getContext('2d');
 let seed=188;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const tone=['#79665a','#8b7463','#756158','#9b8470','#806e62'];
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  tile.fillStyle='#4c4139';tile.fillRect(col*64,row*64,64,64);
  tile.fillStyle=tone[Math.floor(random()*tone.length)];tile.fillRect(col*64+1,row*64+1,62,62);
 }
 for(let i=0;i<2700;i++){tile.fillStyle=i%2?'#ebcfac16':'#3d2b2416';tile.fillRect(random()*256,random()*256,random()*6+1,random()*2+1);}
 const map=new THREE.CanvasTexture(tileCanvas);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(6,5);map.anisotropy=4;
 box(interior,29.6,.04,25.5,0,-.02,.08,new THREE.MeshStandardMaterial({map,roughness:.47}));
 box(interior,29.65,.15,25.5,0,4.51,.06,charcoal);
 for(const x of [-9,-4.1,4.1,9])box(interior,.18,.16,25.25,x,4.36,0,wood);
 for(const z of [-8,-2,4,10])box(interior,29.25,.14,.14,0,4.36,z,wood);
 for(const [x,z,w,d] of [[0,2,6.6,6.1],[0,-6.5,6.6,4.2],[-9.8,1.4,5.3,13],[9.8,1.4,5.3,13]]){
  for(const sign of [-1,1]){
   box(interior,w,.038,.056,x,4.25,z+sign*d/2,warm);
   box(interior,.056,.038,d,x+sign*w/2,4.25,z,warm);
  }
 }
 for(let i=-20;i<=20;i++)box(interior,.066,4.0,.10,i*.70,2,-12.70,wood);
 box(interior,28.9,.045,.05,0,3.94,-12.57,warm);
 sign(interior,'THREAD & COAST',0,3.28,-12.49,8.2,.70);
 sign(interior,'FITTING STUDIO',0,2.45,-12.45,4.4,.46);
 sign(interior,'EXIT',0,3.86,12.85,1.12,.36,Math.PI);
 const furniture=[];
 function displayTable(x,z){
  box(interior,3.1,.70,1.41,x,.35,z,charcoal);
  box(interior,3.24,.09,1.52,x,.74,z,wood);
  box(interior,3.08,.026,.025,x,.12,z+.72,warm);
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   const outfit=WINDOW_OUTFITS[(j+k*2)%WINDOW_OUTFITS.length];
   box(interior,.49,.067,.38,x+(j-1.5)*.70,.82+k*.077,z+(j%2?.19:-.19),M(outfit.shirt));
  }
  furniture.push({x,z,w:3.24,d:1.54});
 }
 displayTable(-4.55,-.5);
 displayTable(4.55,-.5);
 createBoutiqueDisplays(interior,{interior:true});
 for(const x of [-10.3,10.3]){
  box(interior,2.8,.39,1.15,x,.195,-9.45,wood);
  box(interior,2.77,.16,1.10,x,.46,-9.45,rose);
  furniture.push({x,z:-9.45,w:2.8,d:1.15});
 }
 box(interior,3.2,.013,2.3,0,.006,10.65,charcoal);
 box(interior,3.6,.012,2.8,0,.006,-8.3,charcoal);
 batch(interior);
 for(const x of [-9,0,9])for(const z of [-7,3]){
  const light=new THREE.PointLight(0xffe0bd,12,12,2);light.position.set(x,3.8,z);interior.add(light);
 }
 let active=false,editing=false,saved={...CLOTHING_CATALOG[0]},draft=null,collection='Men';
 const validColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);function sanitize(o){const base=CLOTHING_CATALOG.find(x=>x.id===o?.id)||CLOTHING_CATALOG[0];return {...base,...Object.fromEntries(['shirt','pants','shoes','accessoryColor'].filter(k=>validColor(o?.[k])).map(k=>[k,o[k]])),shorts:typeof o?.shorts==='boolean'?o.shorts:base.shorts,tee:typeof o?.tee==='boolean'?o.tee:base.tee,hat:'none',glasses:typeof o?.glasses==='boolean'?o.glasses:base.glasses,bag:['none','purse','crossbody'].includes(o?.bag)?o.bag:base.bag};}
 try{const s=JSON.parse(localStorage.getItem(key)||'null');if(s)saved=sanitize(s);}catch{}applyOutfit(saved);
 function exit(){cancel();active=false;}
 const panel=document.createElement('section');panel.id='zerconda-wardrobe';panel.setAttribute('aria-label','Clothing and accessories');panel.style.cssText='display:none;position:fixed;z-index:17500;right:12px;top:76px;width:min(390px,calc(100vw - 32px));max-height:78dvh;overflow:auto;box-sizing:border-box;padding:16px;background:#263e36f5;color:#f7eddb;border:1px solid #c4a875;border-radius:14px;font:14px system-ui;touch-action:pan-y';document.body.appendChild(panel);const responsive=document.createElement('style');responsive.textContent='@media(max-width:700px){#zerconda-wardrobe{top:auto!important;bottom:10px;max-height:45dvh!important}#zerconda-wardrobe button,#zerconda-wardrobe select{min-height:44px;font-size:16px}}';document.head.appendChild(responsive);
 function el(tag,s,parent=panel){const e=document.createElement(tag);e.textContent=s||'';parent.appendChild(e);return e;}function button(s,fn,parent=panel){const b=el('button',s,parent);b.type='button';b.style.cssText='min-height:44px;padding:9px 12px;margin:4px;border:1px solid #b8aa89;border-radius:7px;background:#e0d6bd;color:#233e33;cursor:pointer;font:600 14px system-ui';b.onclick=fn;return b;}
 let previewName,grid,feedback;function apply(){applyOutfit(draft);if(previewName)previewName.textContent=draft.name+' · '+(draft.shorts?'Shorts':'Pants');}
 function choose(id){const o=CLOTHING_CATALOG.find(o=>o.id===id);if(!o)return false;draft={...o};apply();render();return true;}
 function select(title,field,choices){const l=el('label',title+' ');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0';const e=el('select','',l);e.style.cssText='padding:8px;max-width:64%;font-size:16px';e.setAttribute('aria-label',title);for(const [v,t]of choices){const o=el('option',t,e);o.value=String(v);}e.value=String(draft[field]);e.onchange=()=>{draft[field]=field==='shorts'||field==='tee'||field==='glasses'?e.value==='true':e.value;apply();};}
 function render(){panel.replaceChildren();el('h3','Thread & Coast · Fitting studio');el('p','Browse the fitting studio and window collection.');previewName=el('p',draft.name);const tabs=el('div');button('Men',()=>{collection='Men';render();},tabs);button('Women',()=>{collection='Women';render();},tabs);grid=el('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';for(const o of CLOTHING_CATALOG.filter(o=>o.collection===collection)){const b=button(o.name,()=>choose(o.id),grid);b.style.borderLeft='8px solid '+o.shirt;b.setAttribute('aria-pressed',draft.id===o.id?'true':'false');}el('h4','Mix & match');for(const [field,title]of [['shirt','Shirt color'],['pants','Pants / shorts color'],['shoes','Shoe color'],['accessoryColor','Accessory color']]){const row=el('label',title+' ');row.style.cssText='display:flex;justify-content:space-between;align-items:center;margin:10px 0';const input=el('input','',row);input.type='color';input.value=draft[field];input.setAttribute('aria-label',title);input.style.cssText='height:36px;width:70px';input.oninput=()=>{draft[field]=input.value;apply();};}
 select('Top','tee',[[false,'Collared shirt'],[true,'Short-sleeve top']]);select('Bottom','shorts',[[false,'Pants'],[true,'Shorts']]);select('Sunglasses','glasses',[[false,'None'],[true,'Wear sunglasses']]);select('Bag','bag',[['none','No bag'],['purse','Purse'],['crossbody','Crossbody bag']]);button('Save & wear outfit',save);button('Cancel changes',cancel);feedback=el('p','Changes save in this browser. No payment is charged.');apply();}
 function open(){if(!active)return;editing=true;draft={...saved};collection=draft.collection;panel.style.display='block';render();}
 function save(){if(!editing)return false;saved=sanitize(draft);let persisted=true;try{localStorage.setItem(key,JSON.stringify(saved));}catch{persisted=false;}editing=false;panel.style.display='none';applyOutfit(saved);onMessage(persisted?'Outfit saved. You are wearing it now.':'Outfit applied for this visit; browser storage is unavailable.');return true;}
 function cancel(){if(editing)applyOutfit(saved);editing=false;draft=null;panel.style.display='none';}
 panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape')cancel();});
 const fittingPoint={x:bounds.x,z:bounds.z-8.2};
 const fittingButton=button('Try outfits · Fitting studio',open,document.body);
 fittingButton.style.display='none';
 registerTownAction(fittingButton,{id:'clothing-fit',label:'Try outfits · Fitting studio',target:()=>({...fittingPoint,y:1.4}),priority:120});
 function contains(x,z){
  return Math.abs(x-bounds.x)<14.5&&z>48.42&&z<73.88;
 }
 function canWalk(x,z){
  const px=x-bounds.x;
  if(Math.abs(px)>15.12||z<47.86||z>75.35)return null;
  if(z>=73.7){
   if(z>74.48)return Math.abs(px)<2.44&&canEnter()?true:null;
   return Math.abs(px)<Math.min(2.43,exterior.doorClearance-.24)&&canEnter();
  }
  if(!contains(x,z)||!canEnter())return false;
  if(z>70.98&&Math.abs(px)>2.54)return false;
  if(Math.abs(px)>7.42&&Math.abs(px)<10.15&&z>55.1&&z<68.15)return false;
  return !furniture.some(item=>Math.abs(px-item.x)<item.w/2+.25&&Math.abs(z-bounds.z-item.z)<item.d/2+.25);
 }
 function heightAt(x,z){
  if(contains(x,z)||Math.abs(x-bounds.x)<2.5&&z>=73.88&&z<74.45)return floorY;
  return Math.abs(x-bounds.x)<4&&z>=74.45&&z<82?GROUND_LEVEL:null;
 }
 return {root,exterior,ready:exterior.ready,interior,entry,bounds,exit,open,save,cancel,choose,contains,canWalk,
  get active(){return active},get panelOpen(){return editing},
  get saved(){return {...saved}},get draft(){return draft?{...draft}:null},heightAt,
  update(dt=.016){
   const player=getPlayer();
   exterior.update(dt,player);
   const inside=contains(player.x,player.z);
   if(active&&!inside)cancel();
   active=inside;
   fittingButton.style.display=active&&!editing&&Math.hypot(player.x-fittingPoint.x,player.z-fittingPoint.z)<4.8?'block':'none';
  }
 };
}
