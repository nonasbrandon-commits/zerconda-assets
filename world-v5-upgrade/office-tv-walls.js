import {paintSaleMap} from './sale-map.js?v=541';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';
import * as THREE from 'three';
import {getCraftedWoodMaterials} from './crafted-coffee-table.js?v=20261122-walnut-v221';
// Two matching side-wall showcases. Static trim is batched by the office;
// only shared screen maps change, once per nine seconds while the office is nearby.
export function createOfficeTVWalls(parent,{getPlayer=()=>({x:0,z:0}),getListings=()=>[],onStop=()=>{},registerAction=registerTownAction,woodMaterials=getCraftedWoodMaterials}={}){const root=new THREE.Group();root.name='Two marble and walnut property TV walls';parent.add(root);const{walnut}=woodMaterials(),black=new THREE.MeshStandardMaterial({color:0x111418,roughness:.54}),gold=new THREE.MeshStandardMaterial({color:0xb4965f,metalness:.72,roughness:.28}),warm=new THREE.MeshBasicMaterial({color:0xffc26a,toneMapped:false});
 const c=document.createElement('canvas');c.width=c.height=512;const a=c.getContext('2d');a.fillStyle='#131619';a.fillRect(0,0,512,512);let seed=236;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<60;i++){let x=rnd()*600-50,y=rnd()*512;a.beginPath();a.moveTo(x,y);for(let j=0;j<12;j++){x+=22+rnd()*25;y+=(rnd()-.5)*70;a.lineTo(x,y);}a.lineWidth=i%5===0?1.2:.4;a.strokeStyle=i%5===0?'#ae9673':'#4d4d49';a.stroke();}const marbleMap=new THREE.CanvasTexture(c);marbleMap.colorSpace=THREE.SRGBColorSpace;const marble=new THREE.MeshPhysicalMaterial({map:marbleMap,roughness:.31,clearcoat:.35});
 let listings=[],slide=0,elapsed=0,refreshTime=0,atlasReady=false;const atlas=new Image();const canvases=[0,1].map(()=>{const c=document.createElement('canvas');c.width=1024;c.height=576;return c;}),textures=canvases.map(c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}),materials=textures.map(map=>new THREE.MeshBasicMaterial({map,toneMapped:false}));
 function wrap(a,text,x,y,width,lineHeight){let line='';for(const word of text.split(' ')){const n=line?line+' '+word:word;if(a.measureText(n).width>width&&line){a.fillText(line,x,y);y+=lineHeight;line=word;}else line=n;}if(line)a.fillText(line,x,y);return y;}
 function paint(){for(let i=0;i<1;i++){const c=canvases[i],a=c.getContext('2d'),p=listings[(slide+i)%listings.length];a.fillStyle='#122b2a';a.fillRect(0,0,1024,576);if(p){if(atlasReady)a.drawImage(atlas,p.photo%7*640,Math.floor(p.photo/7)*360,640,360,0,0,1024,576);const g=a.createLinearGradient(0,290,0,576);g.addColorStop(0,'#102d2900');g.addColorStop(.32,'#102d29d9');g.addColorStop(1,'#102d29ff');a.fillStyle=g;a.fillRect(0,290,1024,286);a.fillStyle='#ecddba';a.font='600 24px sans-serif';a.fillText('ZERCONDA REAL ESTATE',28,39);a.textAlign='right';a.fillText(((slide+i)%listings.length+1)+' / '+listings.length,994,39);a.textAlign='left';a.fillStyle='#ffffff';a.font='bold 32px sans-serif';const y=wrap(a,p.title,28,385,970,36);a.font='22px sans-serif';a.fillStyle='#ede8d9';wrap(a,p.features,28,y+34,970,28);a.font='20px sans-serif';a.fillStyle='#d4dccd';a.fillText(p.location,28,514);a.fillText('Visit and tour the property · Purchase at its location',28,552);}else{a.fillStyle='#f4ebd5';a.font='bold 34px sans-serif';a.fillText('ZERCONDA PROPERTY LISTINGS',40,240);a.font='24px sans-serif';a.fillText('Loading available homes…',40,290);}textures[i].needsUpdate=true;} paintSaleMap(canvases[1],listings,officePosition());textures[1].needsUpdate=true;}
 atlas.onload=()=>{atlasReady=true;paint();};atlas.src=new URL('./assets/property-atlas-v238.webp',import.meta.url).href;
 const world=new THREE.Vector3();
 function officePosition(){parent.getWorldPosition(world);return {x:world.x,z:world.z};}
 const mapPanel=document.createElement('section');
 mapPanel.hidden=true;
 mapPanel.id='zerconda-sale-map';
 mapPanel.setAttribute('role','dialog');
 mapPanel.setAttribute('aria-label','Areas with homes for sale');
 mapPanel.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:16000;width:min(850px,92vw);max-height:82dvh;overflow:auto;padding:12px;background:#142627;color:#f4e6c7;border:1px solid #78948f;border-radius:12px;box-shadow:0 15px 45px #0009;text-align:right';
 const map=document.createElement('canvas');map.width=1024;map.height=576;map.style.cssText='display:block;width:100%;height:auto';map.setAttribute('aria-label','Map of sale locations and the real estate office');
 const closeButton=document.createElement('button');closeButton.type='button';closeButton.textContent='Close map';
 closeButton.style.cssText='padding:9px 15px;min-height:42px;margin:4px;color:#edf2e8;background:#284341;border:1px solid #71938d;border-radius:6px;cursor:pointer';
 closeButton.onclick=()=>close();
 mapPanel.append(map,closeButton);document.body.append(mapPanel);
 mapPanel.addEventListener('pointerdown',event=>event.stopPropagation());
 mapPanel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape')close();});
 function close(){mapPanel.hidden=true;elapsed=0;}
 function change(n){if(!listings.length)return;slide=(slide+n+listings.length)%listings.length;elapsed=0;paint();}
 function refresh(){
  const next=getListings().filter(p=>p&&p.id&&Number.isFinite(p.x)&&Number.isFinite(p.z));
  if(next.map(p=>p.id).join('|')===listings.map(p=>p.id).join('|'))return;
  const id=listings[slide]?.id;listings=next;slide=Math.max(0,next.findIndex(p=>p.id===id));paint();
  if(!mapPanel.hidden)paintSaleMap(map,listings,officePosition());
 }
 function open(){refresh();onStop();paintSaleMap(map,listings,officePosition());mapPanel.hidden=false;closeButton.focus();}
 refresh();paint();

 for(const[side,index]of[[-1,0],[1,1]]){const panel=new THREE.Group();panel.position.set(side*12.72,0,.30);panel.rotation.y=-side*Math.PI/2;root.add(panel);const box=(w,h,d,x,y,z,m=black)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);panel.add(o);return o;};box(16,4.93,.12,0,3.66,0,marble);for(const s of[-1,1]){for(let i=0;i<10;i++)box(.095,4.87,.14,s*(5.50+i*.14),3.66,.10,walnut);box(.025,4.85,.025,s*7.62,3.66,.12,warm);const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.65,20),black);lamp.position.set(s*6.17,3.68,.35);panel.add(lamp);for(const y of[3.45,3.91]){const band=new THREE.Mesh(new THREE.CylinderGeometry(.135,.135,.075,20),warm);band.position.set(s*6.17,y,.35);panel.add(band);}}
 box(16.25,.18,.55,0,6.21,.12,walnut);box(16.1,.12,.48,0,1.19,.12,black);box(15.9,.035,.035,0,1.12,.38,warm);box(15.95,.025,.035,0,6.09,.36,warm);for(const x of[-6.8,-3.4,0,3.4,6.8]){const light=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.02,16),warm);light.position.set(x,6.11,.29);panel.add(light);}
 box(8.08,4.57,.05,0,3.59,.14,warm);box(7.98,4.47,.12,0,3.59,.19,black);const tv=new THREE.Mesh(new THREE.PlaneGeometry(7.74,4.35375),materials[index]);tv.name=side<0?'West Zerconda property TV':'East Zerconda property TV';tv.position.set(0,3.59,.258);panel.add(tv);box(.025,.025,.01,3.84,1.39,.264,warm);
 }
 for(const[side,label]of[[-1,'west'],[1,'east']]){const b=document.createElement('button');b.textContent=side<0?'Next available home':'Open property map';b.style.display='none';document.body.append(b);const world=new THREE.Vector3();const target=()=>root.localToWorld(new THREE.Vector3(side*11.7,0,.3));registerAction(b,{id:'estate-tv-'+label,priority:114,when:()=>{const p=getPlayer(),t=target();return Math.hypot(p.x-t.x,p.z-t.z)<5;},target:()=>{const t=target();return{x:t.x,y:3,z:t.z};}});b.onclick=side<0?()=>change(1):open;}
 root.userData.tvWalls=2;return{root,open,close,next:()=>change(1),refresh,get listings(){return listings;},get slide(){return slide;},get loaded(){return atlasReady?2:0;},get panelOpen(){return !mapPanel.hidden;},update(dt,active=true){if(!active){if(!mapPanel.hidden)close();return;}refreshTime+=Math.min(dt,.25);if(refreshTime>=2){refreshTime=0;refresh();}if(!mapPanel.hidden)return;elapsed+=Math.min(dt,.25);if(elapsed>=9){elapsed=0;change(1);}}};
}
