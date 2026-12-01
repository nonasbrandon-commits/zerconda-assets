import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const modelLabel=kind=>kind.replace(/[-_]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
const trafficModels={
 'graphite-sedan':'Graphite Luxury Sedan','luxury-sedan':'Luxury Sedan',sport:'Red Sports Car',
 'pickup-blue':'Blue Pickup','pickup-olive':'Olive Pickup',
 'road-motorcycle-red':'Red Road Motorcycle','road-motorcycle-blue':'Blue Road Motorcycle',
 'road-motorcycle-graphite':'Graphite Road Motorcycle'
};

const vehicleTypes=['All vehicle types','Vehicle','Motorcycle','4 Wheeler','Helicopter','Airplane','Scooter','Boat','Service vehicle','Other'];
function vehicleType(name,kind,type,category){
 const label=[name,kind,type,category].join(' ');
 if(/helicopter|rotorcraft/i.test(label))return 'Helicopter';
 if(/airplane|passenger plane|fixed.wing|aircraft/i.test(label))return 'Airplane';
 if(/\b(atv|quad)\b|four.wheel/i.test(label))return '4 Wheeler';
 if(/motorcycle|dirt.bike|motorbike/i.test(label))return 'Motorcycle';
 if(/scooter/i.test(label))return 'Scooter';
 if(/boat|watercraft/i.test(label))return 'Boat';
 if(/sanitation|ambulance|emergency|taxi|military|street sweeper/i.test(label))return 'Service vehicle';
 if(/vehicle|sedan|suv|pickup|sports car|showroom/i.test(label))return 'Vehicle';
 return 'Other';
}

function isOccupant(node){
 return !!node.userData.vehicleOccupant||/^(?:Resident motorcycle helmet|Realistic human|Driver|Rider)(?:$|[ ·])/i.test(node.name);
}

function vehicleParts(model,excluded){
 const meshes=[];
 function visit(node){
  if(excluded.has(node)||isOccupant(node))return;
  if(node.isMesh&&node.geometry?.attributes.position)meshes.push(node);
  if(node.isLOD){if(node.levels[0])visit(node.levels[0].object);return;}
  for(const child of node.children)visit(child);
 }
 visit(model);
 return meshes;
}

export function collectAdminVehicles(groups){
 const rows=new Map(),seen=new Set();
 for(const [category,vehicles] of groups){
  for(const vehicle of Array.isArray(vehicles)?vehicles:Object.values(vehicles||{})){
   if(!vehicle)continue;
   const model=[vehicle.group,vehicle.model,vehicle.root,vehicle].find(node=>node?.isObject3D);
   if(!model||seen.has(model.uuid))continue;
   const excluded=new Set([vehicle.driver?.root,vehicle.rider?.root,vehicle.helmet].filter(Boolean));
   const meshes=vehicleParts(model,excluded);
   if(!meshes.length)continue;
   const type=vehicle.catalogType||model.userData.catalogType;
   const kind=typeof vehicle.type==='string'?vehicle.type:typeof vehicle.kind==='string'?vehicle.kind:model.userData.vehicleType;
   const original=vehicle.label||vehicle.name||model.name;
   const rawName=trafficModels[type]||(original&&!/^Drivable passenger car$/i.test(original)?original:kind?modelLabel(kind):category);
   const name=rawName.replace(/^(Passenger plane|Helicopter|Zerconda stealth helicopter|Armored military vehicle) \d+$/i,"$1");
   const group=vehicleType(name,kind,type,category);
   // Geometry sizes and paint separate variants even when traffic instances share a name.
   const appearance=[...new Set(meshes.map(mesh=>{
    const paint=[mesh.material].flat().map(m=>[m?.color?.getHexString(),m?.map?.uuid]);
    return JSON.stringify([mesh.geometry.type,mesh.geometry.attributes.position.count,paint]);
   }))].sort().join('|');
   const key=type?'traffic:'+type:JSON.stringify([name,kind,appearance]);
   if(!rows.has(key))rows.set(key,{id:model.uuid,name,category,group,model,excluded});
   seen.add(model.uuid);
  }
 }
 return [...rows.values()].sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
}

function isolateVehicle(source,copy,excluded){
 for(let i=source.children.length-1;i>=0;i--){
  const original=source.children[i],child=copy.children[i];
  if(excluded.has(original)||isOccupant(original)||(source.isLOD&&original!==source.levels[0]?.object)){child.removeFromParent();continue;}
  isolateVehicle(original,child,excluded);
 }
 if(copy.isLOD)copy.autoUpdate=false;
 copy.visible=true;
}
export function createVehicleThumbnails(renderer){
 const cache=new WeakMap();
 let queue=Promise.resolve();
 return function thumbnail({model,excluded=new Set()}){
  if(cache.has(model))return cache.get(model);
  const task=queue.then(()=>new Promise(resolve=>setTimeout(resolve,30))).then(()=>{
   const vehicle=clone(model);
   isolateVehicle(model,vehicle,excluded);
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
 const filters=el('div',body);filters.className='admin-toolbar';filters.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap';
 const search=el('input',filters);search.type='search';search.placeholder='Find a vehicle';search.setAttribute('aria-label','Find a vehicle');
 const type=el('select',filters);type.setAttribute('aria-label','Vehicle type');
 for(const group of vehicleTypes){const option=el('option',type,group);option.value=group;}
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
  const shown=rows.filter(row=>(type.selectedIndex===0||row.group===type.value)&&(row.name+' '+row.category+' '+row.group).toLowerCase().includes(query));
  total.textContent=shown.length+' of '+rows.length+' vehicle models';
  if(!shown.length)el('p',list,'No matching vehicle models.');
  for(const row of shown){
   const card=el('article',list);card.className='admin-property';card.style.cssText='display:flex;align-items:center;gap:14px;margin-bottom:8px';
   const picture=el('div',card);picture.style.cssText='width:160px;min-width:160px;height:97px;display:grid;place-items:center;background:#233e4b;border-radius:6px';
   const meta=el('div',card);el('strong',meta,row.name);el('div',meta,row.group+' · '+row.category);
   const load=async()=>{
    const src=await thumbnail(row);
    if(!picture.isConnected)return;
    if(!src){picture.textContent='No preview';return;}
    const img=el('img',picture);img.src=src;img.alt=row.name;img.width=160;img.height=97;img.style.borderRadius='6px';
   };
   if(observer){previews.set(card,load);observer.observe(card);}else load();
  }
 };
 search.addEventListener('input',update);type.addEventListener('change',update);update();
 const cleanup=new MutationObserver(()=>{
  if(list.isConnected)return;
  observer?.disconnect();previews.clear();cleanup.disconnect();
 });
 cleanup.observe(body,{childList:true});if(body.parentElement)cleanup.observe(body.parentElement.parentElement||document.body,{childList:true,subtree:true});
}
