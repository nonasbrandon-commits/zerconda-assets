import {BufferAttribute, MathUtils, SkinnedMesh, Vector3} from "three";
import {clipStarterSurface} from "./starter-profile-head.js";
import {setStarterArmOutfit} from "./starter-profile-hands.js?v=20261205-anatomy-arm";

export const profileOliveShirtAsset="./assets/olive-profile-long-sleeve.glb";
export const profileDenimPantsAsset="./assets/profile-scan-denim.glb";

const fittedByRoot=new WeakMap();
const physicalSleeves=new WeakMap();
const component=["getX","getY","getZ","getW"];
const names={shirt:"Fitted Olive Long-sleeve Shirt",pants:"Fitted Uploaded Denim Pants"};
const oldShirts=/^(?:option742_top_(?:tee|long)|Uploaded Wardrobe (?:tee|long|arms))$/;
const oldPants=/^(?:option742_bottom_(?:jeans|shorts)|Uploaded Wardrobe (?:pants|shorts|legs))$/;
const roleAliases={pelvis:"pelvis",spine01:"spine",spine02:"spine1",spine03:"spine2",neck01:"neck"};

function role(name) {
 const clean=name.toLowerCase().replace(/[ _]/g,"").replace(/^bip0?1/,"");
 return roleAliases[clean]||clean;
}

function findBody(root) {
 let body,priority=-1;
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||mesh.userData.profileScanClothing||/profile head|FittedScanHead|starter head|fitted starter hand|Uploaded Wardrobe|option742_|Hair|Eyes/i.test(mesh.name))return;
  if([mesh.material].flat().some(material=>material?.name==="Fitted Scan Face"))return;
  if(!mesh.geometry.index||!mesh.geometry.attributes.skinWeight)return;
  if(!mesh.skeleton.bones.some(bone=>role(bone.name)==="lupperarm"))return;
  const candidate=/^(?:Body|Profile[_ ]Scan|Reference_main_character_v181)$/i.test(mesh.name)?1:0;
  if(candidate>priority || candidate===priority&&mesh.geometry.attributes.position.count>body.geometry.attributes.position.count){
   body=mesh;priority=candidate;
  }
 });
 return body;
}

function restRig(mesh) {
 const points=new Map();
 const indices=new Map();
 const inverseBind=mesh.bindMatrix.clone().invert();
 const boneRoles=mesh.skeleton.bones.map((bone,index)=>{
  const key=role(bone.name);
  const bind=mesh.skeleton.boneInverses[index].clone().invert();
  const point=new Vector3().setFromMatrixPosition(bind).applyMatrix4(inverseBind);
  points.set(key,point);
  indices.set(key,index);
  return key;
 });
 const pelvis=points.get("pelvis");
 const neck=points.get("neck")??points.get("spine2");
 const left=points.get("lupperarm")??points.get("lthigh");
 const right=points.get("rupperarm")??points.get("rthigh");
 if(!pelvis||!left||!right)return;
 const width=left.clone().sub(right);
 const pantsHeight=points.get("lcalf") ? left.distanceTo(points.get("lcalf"))*1.46 : 0;
 const up=neck ? neck.clone().sub(pelvis) : new Vector3(0,pantsHeight,0);
 if(up.length()<.20||width.length()<.10)return;
 const height=up.length();
 up.normalize();
 width.addScaledVector(up,-width.dot(up)).normalize();
 const forward=width.clone().cross(up).normalize();
 return {points,indices,boneRoles,origin:pelvis,up,width,forward,height};
}

function framePoint(frame,point,output) {
 output.copy(point).sub(frame.origin);
 const x=output.dot(frame.width),y=output.dot(frame.up),z=output.dot(frame.forward);
 return output.set(x,y,z);
}

function clipGarmentSurface(geometry,distances,minimumRemoved) {
 const separated=Object.entries(geometry.attributes).filter(([,attribute])=>attribute.isInterleavedBufferAttribute||attribute.normalized);
 const source=separated.length ? geometry.clone() : geometry;
 for(const [name,attribute] of separated){
  const Type=name==="skinIndex" ? Uint16Array : Float32Array;
  const array=new Type(attribute.count*attribute.itemSize);
  for(let vertex=0;vertex<attribute.count;vertex++)for(let slot=0;slot<attribute.itemSize;slot++){
   array[vertex*attribute.itemSize+slot]=attribute[component[slot]](vertex);
  }
  source.setAttribute(name,new BufferAttribute(array,attribute.itemSize));
 }
 const clipped=clipStarterSurface(source,distances,{},minimumRemoved);
 if(source!==geometry)source.dispose();
 return clipped;
}

function percentile(values,p) {
 if(!values.length)return 0;
 values.sort((a,b)=>a-b);
 return values[Math.floor((values.length-1)*p)];
}

function widthOfTorso(mesh,rig,pants) {
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 const sample=new Vector3(), local=new Vector3();
 const width=[],front=[],back=[];
 for(let i=0;i<position.count;i++){
  let torso=0;
  for(const channel of component){
   if(/^(?:pelvis|spine[12]?)$/.test(rig.boneRoles[skinIndex[channel](i)]))torso+=skinWeight[channel](i);
  }
  if(torso<.55)continue;
  framePoint(rig,sample.fromBufferAttribute(position,i),local);
  if(local.y<(pants ? -.16 : .025)*rig.height || local.y>(pants ? .15 : .83)*rig.height)continue;
  width.push(Math.abs(local.x));
  front.push(Math.max(0,local.z));back.push(Math.max(0,-local.z));
 }
 return [percentile(width,.99),percentile(front,.981),percentile(back,.981)];
}

function boneSegments(rig,slot) {
 const segments=new Map();
 const keys=slot==="shirt" ? ["upperarm","forearm","hand"] : ["thigh","calf","foot"];
 for(const side of ["l","r"]){
  for(let i=0;i<keys.length-1;i++){
   const first=rig.points.get(side+keys[i]),last=rig.points.get(side+keys[i+1]);
   if(!first||!last)continue;
   const axis=last.clone().sub(first);
   const length=axis.length();
   if(length<.04)continue;
   axis.divideScalar(length);
   const front=rig.forward.clone().addScaledVector(axis,-rig.forward.dot(axis)).normalize();
   const other=axis.clone().cross(front).normalize();
   const segment={first,axis,length,front,other};
   segments.set(side+keys[i],segment);
   if(i===keys.length-2)segments.set(side+keys.at(-1),segment);
  }
 }
 return segments;
}

function segmentWidths(mesh,rig,segments) {
 const samples=new Map([...segments.values()].map(segment=>[segment,{depth:[],width:[]}]));
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 const point=new Vector3(), relative=new Vector3();
 for(let vertex=0;vertex<position.count;vertex++){
  for(const channel of component){
   if(skinWeight[channel](vertex)<.50)continue;
   const segment=segments.get(rig.boneRoles[skinIndex[channel](vertex)]);
   if(!segment)continue;
   relative.copy(point.fromBufferAttribute(position,vertex)).sub(segment.first);
   const t=relative.dot(segment.axis)/segment.length;
   if(t<.13||t>.87)continue;
   const result=samples.get(segment);
   result.depth.push(Math.abs(relative.dot(segment.front)));
   result.width.push(Math.abs(relative.dot(segment.other)));
  }
 }
 return new Map([...samples].map(([segment,value])=>[segment,[percentile(value.depth,.96),percentile(value.width,.96)]]));
}

function fittedGarment(body,asset,slot,target,modelId) {
 let donor;
 asset?.scene?.traverse(mesh=>{if(!donor&&mesh.isSkinnedMesh&&mesh.geometry.index)donor=mesh});
 if(!donor)return;
 const source=restRig(donor);
 if(!source)return;
 const sourceSegments=boneSegments(source,slot),targetSegments=boneSegments(target,slot);
 if(!sourceSegments.size||sourceSegments.size!==targetSegments.size)return;
 const sourceWidths=segmentWidths(donor,source,sourceSegments),targetWidths=segmentWidths(body,target,targetSegments);
 const {position,skinIndex,skinWeight}=donor.geometry.attributes;
 const torsoA=widthOfTorso(donor,source,slot==="pants"),torsoB=widthOfTorso(body,target,slot==="pants");
 const ratio=(wanted,actual,clearance,fallback)=>actual>.025 && wanted>.025 ? MathUtils.clamp((wanted+clearance)/actual,.67,1.68) : fallback;
 const heightRatio=target.height/source.height;
 const torso=torsoA.map((size,i)=>ratio(torsoB[i],size,.016,heightRatio));
 const shoulders=rig=>rig.points.get("lupperarm").distanceTo(rig.points.get("rupperarm"));
 const shoulderRatio=slot==="shirt" ? ratio(shoulders(target),shoulders(source),.012,heightRatio) : 1;
 const segmentFit=new Map([...sourceSegments].map(([key,from])=>{
  const to=targetSegments.get(key);
  const fromWidth=sourceWidths.get(from),toWidth=targetWidths.get(to);
  return [key,{from,to,depth:ratio(toWidth[0],fromWidth[0],.011,heightRatio),width:ratio(toWidth[1],fromWidth[1],.011,heightRatio)}];
 }));
 const vertices=new Float32Array(position.count*3),indices=new Uint16Array(position.count*4),weights=new Float32Array(position.count*4);
 const point=new Vector3(), sum=new Vector3(), mapped=new Vector3(), torsoPoint=new Vector3(), local=new Vector3(), relative=new Vector3();
 const fallback=target.indices.get("spine2")??target.indices.get("pelvis");
 let hem=Infinity,waist=-Infinity;
 for(let vertex=0;vertex<position.count;vertex++){
  point.fromBufferAttribute(position,vertex);
  framePoint(source,point,local);
  const torsoWidth=slot==="shirt" ? MathUtils.lerp(torso[0],shoulderRatio,MathUtils.smoothstep(local.y/source.height,.54,.84)) : torso[0];
  torsoPoint.copy(target.origin).addScaledVector(target.width,local.x*torsoWidth)
   .addScaledVector(target.up,local.y*heightRatio)
   .addScaledVector(target.forward,local.z*(local.z>0?torso[1]:torso[2]));
  sum.set(0,0,0);
  let total=0, bodyBlend=0;
  for(const [slotIndex,channel] of component.entries()){
   const key=source.boneRoles[skinIndex[channel](vertex)];
   const amount=skinWeight[channel](vertex);
   if(!amount)continue;
   const fit=segmentFit.get(key);
   if(fit){
    const {from,to}=fit;
    relative.copy(point).sub(from.first);
    const axial=relative.dot(from.axis)/from.length;
    mapped.copy(to.first).addScaledVector(to.axis,axial*to.length)
     .addScaledVector(to.front,relative.dot(from.front)*fit.depth)
     .addScaledVector(to.other,relative.dot(from.other)*fit.width);
    if(key.endsWith("upperarm"))mapped.lerp(torsoPoint,1-MathUtils.smoothstep(axial,-.06,.26));
    if(key.endsWith("thigh"))mapped.lerp(torsoPoint,1-MathUtils.smoothstep(axial,-.07,.21));
   }else{
    mapped.copy(torsoPoint);
    bodyBlend+=amount;
   }
   sum.addScaledVector(mapped,amount);
   indices[vertex*4+slotIndex]=target.indices.get(key)??fallback;
   weights[vertex*4+slotIndex]=amount;
   total+=amount;
  }
  if(total<.001)return;
  sum.divideScalar(total).toArray(vertices,vertex*3);
  for(let channel=0;channel<4;channel++)weights[vertex*4+channel]/=total;
  const y=framePoint(target,sum,local).y;
  if(bodyBlend>.64){hem=Math.min(hem,y);waist=Math.max(waist,y);}
 }
 if(slot==="shirt"&&modelId==="profile-4")fitOptionFourOliveCollar(vertices,target);
 const cuffs=slot==="shirt" ? alignCuffs(body,vertices,indices,weights,target,targetSegments) : null;
 const geometry=donor.geometry.clone();
 geometry.setAttribute("position",new BufferAttribute(vertices,3));
 geometry.setAttribute("skinIndex",new BufferAttribute(indices,4));
 geometry.setAttribute("skinWeight",new BufferAttribute(weights,4));
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 const material=donor.material.clone();
 material.userData.uploadedWardrobeSharedTextures=true;
 const mesh=new SkinnedMesh(geometry,material);
 mesh.name=names[slot];
 mesh.userData.profileScanClothing=slot==="shirt" ? "olive" : "denim";
 mesh.userData.uploadedWardrobeSharedTextures=true;
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.position.copy(body.position);mesh.quaternion.copy(body.quaternion);mesh.scale.copy(body.scale);
 body.parent.add(mesh);
 mesh.bind(body.skeleton,body.bindMatrix);
 return {mesh,asset,hem,waist,geometry,cuffs};
}

function fitOptionFourOliveCollar(vertices,rig) {
 const joint=rig.points.get("neck");
 if(!joint)return;
 const neck=framePoint(rig,joint,new Vector3());
 const point=new Vector3(), local=new Vector3();
 for(let vertex=0;vertex<vertices.length/3;vertex++){
  point.fromArray(vertices,vertex*3);
  framePoint(rig,point,local);
  const x=local.x-neck.x,z=local.z-neck.z;
  const radius=Math.hypot(x,z);
  if(radius>.218)continue;
  const front=MathUtils.smoothstep(z/Math.max(radius,.001),-.10,.98);
  const edge=neck.y+.029-.084*front;
  const width=.080+.048*front;
  const blend=MathUtils.smoothstep(local.y,edge-.110,edge-.003)*(1-MathUtils.smoothstep(radius,width,width+.069));
  if(blend<.001)continue;
  point.addScaledVector(rig.up,(.009+.039*front)*blend)
   .addScaledVector(rig.forward,.014*front*blend)
   .addScaledVector(rig.width,-x*.087*blend);
  point.toArray(vertices,vertex*3);
 }
}

function wristCenter(body,rig,segment,side) {
 const {position,skinIndex,skinWeight}=body.geometry.attributes;
 const wrist=segment.first.clone().addScaledVector(segment.axis,segment.length);
 const point=new Vector3();
 const front=[],across=[];
 for(let vertex=0;vertex<position.count;vertex++){
  let arm=0;
  for(const channel of component){
   const name=rig.boneRoles[skinIndex[channel](vertex)];
   if(name===side+"forearm"||name===side+"hand")arm+=skinWeight[channel](vertex);
  }
  if(arm<.68)continue;
  point.fromBufferAttribute(position,vertex).sub(wrist);
  if(point.length()>.105||Math.abs(point.dot(segment.axis))>.041)continue;
  front.push(point.dot(segment.front));across.push(point.dot(segment.other));
 }
 return wrist.addScaledVector(segment.front,sectionCenter(front)).addScaledVector(segment.other,sectionCenter(across));
}

function sectionCenter(values) {
 return (percentile(values,.09)+percentile(values,.91))*.5;
}

function alignCuffs(body,vertices,indices,weights,rig,segments) {
 const cuffs={};
 const relative=new Vector3();
 for(const side of ["l","r"]){
  const segment=segments.get(side+"forearm");
  const forearm=rig.indices.get(side+"forearm"),hand=rig.indices.get(side+"hand");
  const ends=new Float32Array(16).fill(-Infinity);
  const sleeve=[];
  for(let vertex=0;vertex<vertices.length/3;vertex++){
   let lowerArm=0;
   for(let slot=0;slot<4;slot++){
    const offset=vertex*4+slot;
    if(indices[offset]===forearm||indices[offset]===hand)lowerArm+=weights[offset];
   }
   if(lowerArm<.36)continue;
   relative.fromArray(vertices,vertex*3).sub(segment.first);
   const depth=relative.dot(segment.axis);
   if(depth<segment.length*.12||depth>segment.length+.063)continue;
   const radial=relative.addScaledVector(segment.axis,-depth);
   if(radial.length()>.135)continue;
   const angle=Math.atan2(radial.dot(segment.other),radial.dot(segment.front));
   const bin=Math.min(15,Math.floor((angle+Math.PI)/(2*Math.PI)*16));
   ends[bin]=Math.max(ends[bin],depth-segment.length);
   sleeve.push({vertex,depth});
  }
  const tips=Array.from(ends).filter(Number.isFinite);
  if(!tips.length){cuffs[side]=-.060;continue;}
  // Preserve the donor's folds, but fit its two original sleeve lengths to
  // the destination wrists, including their offset from the rig pivots.
  const terminal=percentile(tips,.65);
  const shift=MathUtils.clamp(.016-terminal,-.026,.210);
  const measuredEnd=segment.length+terminal;
  const front=[],across=[];
  for(const {vertex,depth} of sleeve){
   if(Math.abs(depth-measuredEnd)>.036)continue;
   relative.fromArray(vertices,vertex*3).sub(segment.first);
   front.push(relative.dot(segment.front));across.push(relative.dot(segment.other));
  }
  const offset=wristCenter(body,rig,segment,side).sub(segment.first)
   .addScaledVector(segment.axis,-segment.length)
   .addScaledVector(segment.front,-sectionCenter(front))
   .addScaledVector(segment.other,-sectionCenter(across))
   .clampLength(0,.072).addScaledVector(segment.axis,shift);
  for(const {vertex,depth} of sleeve){
   const amount=MathUtils.smoothstep(depth,Math.max(segment.length*.13,measuredEnd-.145),measuredEnd-.011);
   relative.fromArray(vertices,vertex*3).addScaledVector(offset,amount).toArray(vertices,vertex*3);
  }
  cuffs[side]=MathUtils.clamp(percentile(tips,.15)+shift-.048,-.120,-.043);
 }
 return cuffs;
}

function nativeSweaterHem(root,state,modelId) {
 if(modelId!=="profile-scan-beige-knit")return;
 if(root.getObjectByName("Uploaded Wardrobe tee")?.visible||root.getObjectByName("Uploaded Wardrobe long")?.visible)return;
 const {body,rig}=state;
 const {position,skinIndex,skinWeight}=body.geometry.attributes;
 const point=new Vector3(),local=new Vector3();
 const heights=[];
 for(const vertex of new Set(body.geometry.index.array)){
  framePoint(rig,point.fromBufferAttribute(position,vertex),local);
  if(local.y<-.075||local.y>.14||Math.abs(local.x)>.155)continue;
  let torso=0;
  for(const channel of component){
   if(/^(?:pelvis|spine[12]?)$/.test(rig.boneRoles[skinIndex[channel](vertex)]))torso+=skinWeight[channel](vertex);
  }
  if(torso>.69)heights.push(local.y);
 }
 if(heights.length>12)return percentile(heights,.06);
}

function tuckDenim(state,hem,pants) {
 if(!pants)return;
 if(!Number.isFinite(hem)){
  pants.mesh.geometry=pants.geometry;
  return;
 }
 if(pants.tuckHeight!==hem){
  pants.tucked?.dispose();
  const positions=pants.geometry.attributes.position;
  const depths=new Float32Array(positions.count);
  const point=new Vector3(), local=new Vector3();
  for(let i=0;i<positions.count;i++)depths[i]=framePoint(state.rig,point.fromBufferAttribute(positions,i),local).y-hem-.018;
  pants.tucked=clipGarmentSurface(pants.geometry,depths,1);
  pants.tuckHeight=hem;
 }
 pants.mesh.geometry=pants.tucked??pants.geometry;
}

function maskOriginalBody(state,shirt,pants,modelId) {
 const {body,rig}=state;
 resetMask(state);
 if(!shirt&&!pants)return;
 const original=body.geometry;
 const {position,skinIndex,skinWeight,profileRestFace}=original.attributes;
 const separateNeck=shirt&&modelId==="profile-4"&&profileRestFace;
 const point=new Vector3(), local=new Vector3(), relative=new Vector3();
 const neck=rig.points.get("neck")??rig.points.get("spine2");
 const collar=framePoint(rig,neck,new Vector3());
 const edges=boneSegments(rig,"shirt");
 const cuffs=["l","r"].filter(side=>edges.has(side+"forearm")).map(side=>({side,segment:edges.get(side+"forearm")}));
 const shoulders=["lupperarm","rupperarm"].map(key=>edges.get(key)).filter(Boolean);
 const ankles=["lfoot","rfoot"].map(key=>rig.points.get(key));
 const footHeight=Math.max(...ankles.filter(Boolean).map(point=>framePoint(rig,point,local).y))-.015;
 const distances=new Float32Array(position.count);
 for(let vertex=0;vertex<position.count;vertex++){
  point.fromBufferAttribute(position,vertex);
  framePoint(rig,point,local);
  let arm=0,handWeight=0;
  for(const channel of component){
   const key=rig.boneRoles[skinIndex[channel](vertex)];
   if(/^[lr](?:clavicle|upperarm|forearm|hand|finger)/.test(key)||/^clavicle[lr]$/.test(key))arm+=skinWeight[channel](vertex);
   if(/^[lr](?:hand|finger)/.test(key)||/^(?:thumb|index|middle|ring|pinky)\d+[lr]$/.test(key))handWeight+=skinWeight[channel](vertex);
  }
  let beyondCuff=false;
  const armCut=cuffs.reduce((cut,{side,segment})=>{
   relative.copy(point).sub(segment.first);
   const depth=relative.dot(segment.axis);
   const radius=relative.addScaledVector(segment.axis,-depth).length();
   if(depth<-.12||radius>.145)return cut;
   if(depth>segment.length-.020 && depth<segment.length+.17)beyondCuff=true;
   return Math.max(cut,Math.min(segment.length+(shirt?.cuffs?.[side]??-.024)-depth,(arm-.18)*.09));
  },-.10);
  const upperCut=shoulders.reduce((cut,segment)=>{
   relative.copy(point).sub(segment.first);
   const depth=relative.dot(segment.axis);
   const radius=relative.addScaledVector(segment.axis,-depth).length();
   return Math.max(cut,Math.min(depth+.042,segment.length+.052-depth,.146-radius,(arm-.19)*.12));
  },-.10);
  const neckRadius=Math.hypot(local.x-collar.x,(local.z-collar.z)*.87);
  const fittedNeck=state.fittedNeck;
  const neckClearance=Math.max(collar.y-local.y-(fittedNeck ? .018 : .050),neckRadius-(fittedNeck ? .089 : .129)*rig.height);
  const torsoCut=Math.min(local.y-(shirt?.hem??-.050)+.005,collar.y-local.y+.054,neckClearance,
   .47*rig.height-Math.abs(local.x));
  // The separately fitted scan already supplies the neck. Hide the old body
  // rim exposed by the wider Olive collar and leave all head meshes intact.
  const neckline=separateNeck?Math.min(profileRestFace.getY(vertex)-1.373,.142-Math.abs(profileRestFace.getX(vertex))):-.10;
  const hand=handWeight>.28 || beyondCuff&&arm>.40;
  const shirtCut=shirt&&!hand?Math.max(armCut,upperCut,torsoCut,neckline):-.10;
  const pantsCut=pants&&!hand&&arm<.48 ? Math.min((pants.waist??.06)-.015-local.y,local.y-footHeight-.018) : -.10;
  distances[vertex]=Math.max(shirtCut,pantsCut);
 }
 const clipped=clipGarmentSurface(original,distances,12);
 if(clipped){body.geometry=clipped;state.original=original;state.mask=clipped;}
}

function resetMask(state) {
 if(!state.mask)return;
 if(state.body.geometry===state.mask)state.body.geometry=state.original;
 state.mask.dispose();
 state.mask=null;
}

function coverOriginalStarterSleeves(root,shirt) {
 if(shirt)setStarterArmOutfit(root,null);
 root.traverse(mesh=>{
  if(mesh.userData.armSource!=="anatomy-male-arm.glb")return;
  const side=mesh.name.at(-1).toLowerCase();
  for(const material of [mesh.material,mesh.customDepthMaterial]){
   if(!material)continue;
   let uniform=physicalSleeves.get(material);
   if(!uniform){
    if(!shirt)continue;
    uniform={enabled:{value:0},boundary:{value:-.05}};
    physicalSleeves.set(material,uniform);
    const compile=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
     compile.call(this,shader,renderer);
     shader.uniforms.profilePhysicalSleeve=uniform.enabled;
     shader.uniforms.profilePhysicalSleeveBoundary=uniform.boundary;
     shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nuniform float profilePhysicalSleeve; uniform float profilePhysicalSleeveBoundary;")
      .replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nif(profilePhysicalSleeve>.5&&sleeveDepth.y<profilePhysicalSleeveBoundary)discard;");
    };
    material.customProgramCacheKey=()=>`${key}|source-clothing-sleeves`;
    material.needsUpdate=true;
   }
   uniform.enabled.value=shirt ? 1 : 0;
   if(shirt)uniform.boundary.value=shirt.cuffs?.[side]??-.055;
  }
 });
}

/** Call after the existing wardrobe selection has applied its usual layers. */
export function setProfileScanClothing(root,{shirt,pants,modelId}={}) {
 let state=fittedByRoot.get(root);
 if(!state && !shirt && !pants)return {shirt:false,pants:false};
 if(!state){
  const body=findBody(root);
  const rig=body&&restRig(body);
  if(!rig)return {shirt:false,pants:false};
  state={body,rig,pieces:{},fittedNeck:Boolean(root.getObjectByName("Fitted starter profile head"))};
  fittedByRoot.set(root,state);
 }
 for(const [slot,asset] of Object.entries({shirt,pants})){
  if(asset===undefined)continue;
  let piece=state.pieces[slot];
  if(asset && piece?.asset!==asset){
   const next=fittedGarment(state.body,asset,slot,state.rig,modelId);
   if(next){
    if(piece){piece.mesh.removeFromParent();piece.geometry.dispose();piece.tucked?.dispose();piece.mesh.material.dispose();}
    state.pieces[slot]=piece=next;
   }
  }
  if(piece)piece.mesh.visible=Boolean(asset && piece.asset===asset);
 }
 const resolvedShirt=state.pieces.shirt?.mesh.visible?state.pieces.shirt:null;
 const resolvedPants=state.pieces.pants?.mesh.visible?state.pieces.pants:null;
 if(resolvedPants)tuckDenim(state,resolvedShirt?.hem??nativeSweaterHem(root,state,modelId),resolvedPants);
 // Uploaded scans already run the proven wardrobe transition cut, including
 // their fused hands. Native rigs need a mask under the real garment shell.
 if(!modelId?.startsWith("profile-scan-"))maskOriginalBody(state,resolvedShirt,resolvedPants,modelId);
 root.traverse(mesh=>{
  if(resolvedShirt && oldShirts.test(mesh.name) || resolvedPants && oldPants.test(mesh.name))mesh.visible=false;
 });
 coverOriginalStarterSleeves(root,resolvedShirt);
 return {shirt:Boolean(resolvedShirt),pants:Boolean(resolvedPants)};
}

/** Restore the prior rest geometry before the base wardrobe changes. */
export function restoreProfileScanBody(root) {
 const state=fittedByRoot.get(root);
 if(state)resetMask(state);
}

export function disposeProfileScanClothing(root) {
 const state=fittedByRoot.get(root);
 if(!state)return;
 resetMask(state);
 coverOriginalStarterSleeves(root,null);
 for(const piece of Object.values(state.pieces)){
  piece.mesh.removeFromParent();
  piece.geometry.dispose();
  piece.tucked?.dispose();
  piece.mesh.material.dispose();
 }
 fittedByRoot.delete(root);
}
