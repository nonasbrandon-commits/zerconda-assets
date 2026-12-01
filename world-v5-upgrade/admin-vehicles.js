import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export function collectAdminVehicles(groups){
 const rows=new Map();
 for(const [category,vehicles] of groups){
  for(const vehicle of Array.isArray(vehicles)?vehicles:Object.values(vehicles||{})){
   if(!vehicle)continue;
   const model=[vehicle.group,vehicle.model,vehicle.root,vehicle].find(node=>node?.isObject3D);
   if(!model||rows.has(model.uuid))continue;
   const kind=typeof vehicle.type==='string'?vehicle.type:typeof vehicle.kind==='string'?vehicle.kind:model.userData.vehicleType;
   const actualName=vehicle.label||vehicle.name||model.name;
   const name=actualName&&!/^Drivable passenger car$/i.test(actualName)?actualName:
    kind?kind.replace(/(^|[-_ ])([a-z])/g,(_,prefix,c)=>(prefix?' ':'')+c.toUpperCase()):category;
   rows.set(model.uuid,{id:model.uuid,name,category,model});
  }
 }
 return [...rows.values()].sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
}

export function createVehicleThumbnails(renderer){
 const cache=new WeakMap();
 let queue=Promise.resolve();
 return function thumbnail({model}){
  if(cache.has(model))return cache.get(model);
  const task=queue.then(()=>new Promise(resolve=>setTimeout(resolve,30))).then(()=>{
   const vehicle=clone(model);
   vehicle.position.set(0,0,0);vehicle.quaternion.identity();vehicle.visible=true;
   const studio=new THREE.Scene();studio.background=new THREE.Color('#233e4b');
   studio.add(vehicle,new THREE.HemisphereLight(0xf4faff,0x657388,2.35));
   const light=new THREE.DirectionalLight(0xfff0db,3.1);light.position.set(3,5,5);studio.add(light);
   vehicle.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(vehicle,true);
   if(bounds.isEmpty())return null;
   const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
   const extent=Math.max(size.x,size.y,size.z);
   if(!Number.isFinite(extent)||extent<=0)return null;
   const width=192,height=116,halfHeight=extent*.43,halfWidth=halfHeight*width/height;
   const camera=new THREE.OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.01,extent*10);
   camera.position.copy(center).addScaledVector(new THREE.Vector3(1,.54,1.25),extent*2);camera.lookAt(center);
   const target=new THREE.WebGLRenderTarget(width,height);target.texture.colorSpace=THREE.SRGBColorSpace;
   const previous=renderer.getRenderTarget(),xr=renderer.xr.enabled;
   try{
    renderer.xr.enabled=false;renderer.setRenderTarget(target);renderer.clear();renderer.render(studio,camera);
    const pixels=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height),stride=width*4;
    for(let y=0;y<height;y++)image.data.set(pixels.subarray((height-1-y)*stride,(height-y)*stride),y*stride);
    ctx.putImageData(image,0,0);return canvas.toDataURL('image/webp',.84);
   }finally{renderer.setRenderTarget(previous);renderer.xr.enabled=xr;target.dispose();vehicle.traverse(node=>node.skeleton?.dispose());}
  }).catch(()=>null);
  cache.set(model,task);queue=task.then(()=>{});
  task.then(src=>{if(!src)cache.delete(model);});
  return task;
 };
}

export function renderAdminVehicles(body,getVehicles,thumbnail){
 const rows=getVehicles();
 const el=(tag,parent,text)=>{const node=document.createElement(tag);parent.append(node);if(text)node.textContent=text;return node;};
 const search=el('input',body);search.type='search';search.placeholder='Find a vehicle';search.setAttribute('aria-label','Find a vehicle');
 const total=el('p',body);total.setAttribute('aria-live','polite');
 const list=el('div',body);
 const previews=new Map();
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   observer.unobserve(entry.target);previews.get(entry.target)?.();previews.delete(entry.target);
  }
 },{root:body,rootMargin:'90px'}):null;
 const update=()=>{
  observer?.disconnect();previews.clear();list.replaceChildren();
  const query=search.value.trim().toLowerCase();
  const shown=rows.filter(row=>(row.name+' '+row.category).toLowerCase().includes(query));
  total.textContent=shown.length+' of '+rows.length+' vehicles';
  for(const row of shown){
   const card=el('article',list);card.className='admin-property';card.style.cssText='display:flex;align-items:center;gap:14px;margin-bottom:8px';
   const picture=el('div',card);picture.style.cssText='width:112px;min-width:112px;height:68px;display:grid;place-items:center;background:#233e4b;border-radius:6px';
   const meta=el('div',card);el('strong',meta,row.name);el('div',meta,row.category);
   const load=async()=>{
    const src=await thumbnail(row);
    if(!picture.isConnected)return;
    if(!src){picture.textContent='No preview';return;}
    const img=el('img',picture);img.src=src;img.alt=row.name;img.width=112;img.height=68;img.style.borderRadius='6px';
   };
   if(observer){previews.set(card,load);observer.observe(card);}else load();
  }
 };
 search.addEventListener('input',update);update();
 const cleanup=new MutationObserver(()=>{
  if(list.isConnected)return;
  observer?.disconnect();previews.clear();cleanup.disconnect();
 });
 cleanup.observe(body,{childList:true});if(body.parentElement)cleanup.observe(body.parentElement.parentElement||document.body,{childList:true,subtree:true});
}
