import {BufferAttribute, MathUtils, Matrix4, SkinnedMesh, Vector3} from "three";
import {fitProfileDenimHems} from "./profile-denim-fit.js?v=20261205-wardrobe-tailoring";
import {clipStarterSurface} from "./starter-profile-head.js";
import {poseMaleProfileArms} from "./male-profile-standing-arms.js?v=20261205-hero-portrait";
import {setStarterArmOutfit} from "./starter-profile-hands.js?v=20261205-anatomy-arm";

export const profileOliveShirtAsset="./assets/olive-profile-long-sleeve.glb";
export const profileLongSleeveShirtAsset="./assets/profile-long-sleeve-jersey-matte.glb";
export const profileDenimPantsAsset="./assets/profile-straight-leg-denim.glb";

const fittedByRoot=new WeakMap();
const physicalSleeves=new WeakMap();
const component=["getX","getY","getZ","getW"];
const names={shirt:"Fitted Olive Long-sleeve Shirt",pants:"Fitted Uploaded Denim Pants"};
const oldShirts=/^(?:option742_top_(?:tee|long)|Uploaded Wardrobe (?:tee|long|arms))$/;
const oldPants=/^(?:option742_bottom_(?:jeans|shorts)|Uploaded Wardrobe (?:pants|shorts|legs))$/;
// These avatars have cuffs baked into their original body meshes.
const nativeCuffOverlap={classic:.022,"resident-1":.024,"resident-3":.021,"resident-6":.040,"resident-8":.024};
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

function fittedGarment(root,body,asset,slot,target,modelId) {
 let donor;
 asset?.scene?.traverse(mesh=>{if(!donor&&mesh.isSkinnedMesh&&mesh.geometry.index)donor=mesh});
 if(!donor)return;
 const suppliedShirt=slot==="shirt"&&(donor.userData.sourceShirt==="eliascoptere-long-sleeve"||donor.name==="Source_Long_Sleeve_Shirt");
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
 if(slot==="shirt"&&modelId==="profile-4"&&!suppliedShirt)fitOptionFourOliveCollar(vertices,target);
 if(slot==="pants")waist=fitProfileDenimHems({body,target,vertices,indices,weights,targetSegments,modelId})??waist;
 const starterShirt=suppliedShirt&&body.name==="Reference_main_character_v181";
 if(suppliedShirt){
  if(modelId==="resident-10")fitOptionThreeCrewOpening(root,body,donor,vertices,target);
  if(starterShirt||["resident-10","profile-4","profile-5"].includes(modelId))fitLongSleeveUpperArms(body,vertices,indices,weights,target,targetSegments);
  if(starterShirt)fitStarterShirtTorso(body,vertices,indices,weights,target);
  if(starterShirt||modelId==="resident-10")fitContinuousShirtSleeves(root,body,vertices,indices,weights,target);
  if(starterShirt)relaxHeroSleeveJunction(root,body,donor.geometry,vertices,indices,weights);
  hem=fitSuppliedShirtHem(body,target,vertices,indices,weights,hem,modelId);
 }
 const cuffs=slot==="shirt" ? alignCuffs(body,vertices,indices,weights,target,targetSegments,suppliedShirt,modelId,starterShirt) : null;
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
 mesh.userData.profileScanClothing=slot==="pants" ? "denim" : suppliedShirt ? "long-sleeve" : "olive";
 if(suppliedShirt)mesh.userData.profileScanClothingSource="eliascoptere-long-sleeve";
 mesh.userData.uploadedWardrobeSharedTextures=true;
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.position.copy(body.position);mesh.quaternion.copy(body.quaternion);mesh.scale.copy(body.scale);
 body.parent.add(mesh);
 mesh.bind(body.skeleton,body.bindMatrix);
 return {mesh,asset,hem,waist,geometry,cuffs,suppliedShirt};
}

function fitLongSleeveUpperArms(body,vertices,indices,weights,rig,segments) {
 const point=new Vector3(),relative=new Vector3(),local=new Vector3();
 const {position,skinIndex,skinWeight}=body.geometry.attributes;
 for(const side of ["l","r"]){
  const upper=rig.indices.get(side+"upperarm"),lower=rig.indices.get(side+"forearm");
  const arm=segments.get(side+"upperarm");
  const sign=side==="l"?1:-1;
  const shoulder=framePoint(rig,arm.first,new Vector3());
  const outward=arm.other.clone();
  if(outward.dot(rig.width)*(side==="l" ? 1 : -1)<0)outward.negate();
  const nativeOut=[],nativeDepth=[],fittedOut=[],fittedDepth=[];
  for(let vertex=0;vertex<position.count;vertex++){
   let influence=0;
   for(const channel of component)if(skinIndex[channel](vertex)===upper)influence+=skinWeight[channel](vertex);
   if(influence<.57)continue;
   relative.fromBufferAttribute(position,vertex).sub(arm.first);
   const u=relative.dot(arm.axis)/arm.length;
   if(u<.14||u>.55)continue;
   nativeOut.push(relative.dot(outward));nativeDepth.push(relative.dot(arm.front));
  }
  const upperArm=[];
  for(let vertex=0;vertex<vertices.length/3;vertex++){
   let influence=0;
   for(let slot=0;slot<4;slot++)if(indices[vertex*4+slot]===upper)influence+=weights[vertex*4+slot];
   let forearm=0;
   for(let slot=0;slot<4;slot++)if(indices[vertex*4+slot]===lower)forearm+=weights[vertex*4+slot];
   point.fromArray(vertices,vertex*3);
   framePoint(rig,point,local);
   relative.copy(point).sub(arm.first);
   const u=relative.dot(arm.axis)/arm.length;
   const shoulderCloth=MathUtils.smoothstep(sign*(local.x-shoulder.x),-.105,-.026)*MathUtils.smoothstep(local.y-shoulder.y,-.105,-.018);
   if(u<-.45||u>1.22||Math.max(influence,forearm*.61,shoulderCloth)<.07)continue;
   const width=relative.dot(outward),depth=relative.dot(arm.front);
   upperArm.push({vertex,u,width,depth,influence:Math.max(influence,forearm*.53,shoulderCloth),shoulderCloth});
   if(u<.14||u>.55||influence<.57)continue;
   fittedOut.push(width);fittedDepth.push(depth);
  }
  const measure=values=>[percentile(values,.06),percentile(values,.94)];
  const native=[measure(nativeOut),measure(nativeDepth)],fitted=[measure(fittedOut),measure(fittedDepth)];
  if(nativeOut.length<12||fittedOut.length<12)continue;
  // The rig pivots are offset from the visible arm. Center the sleeve on
  // the measured arm surface before tapering its outer upper-arm contour.
  const spans=native.map(([lo,hi],i)=>{
   const [first,last]=fitted[i];
   const scale=MathUtils.clamp((hi-lo+.022)/Math.max(last-first,.03),i===0?.66:.72,1);
   const center=(lo+hi)*.5;
   const estimate=(first+last)*.5;
   return {scale,center,estimate,outer:hi};
  });
  for(const {vertex,u,width,depth,influence,shoulderCloth} of upperArm){
   const cover=MathUtils.smoothstep(u,-.42,-.073)*(1-MathUtils.smoothstep(u,.63,1.22))*MathUtils.smoothstep(influence,.045,.60);
   if(cover<.001)continue;
   const [across,fore]=spans;
   const widthDelta=MathUtils.clamp(across.center+(width-across.estimate)*across.scale-width,-.058,.011)*cover;
   const upperArm=MathUtils.smoothstep(u,.04,.23)*(1-MathUtils.smoothstep(u,.57,.84))*MathUtils.smoothstep(influence,.20,.71);
   const excess=MathUtils.clamp(width+widthDelta-across.outer-.014,0,.044);
   const radiusDelta=widthDelta-excess*.60*upperArm;
   const shoulderDrop=shoulderCloth*.014*(1-MathUtils.smoothstep(u,.1,.45));
   const depthDelta=fore.center+(depth-fore.estimate)*fore.scale-depth;
   point.fromArray(vertices,vertex*3)
    .addScaledVector(outward,radiusDelta)
    .addScaledVector(arm.front,MathUtils.clamp(depthDelta,-.032,.040)*cover)
    .addScaledVector(rig.up,-shoulderDrop*cover)
    .toArray(vertices,vertex*3);
  }
 }
}

const starterTorsoStations=[.13,.27,.42,.58,.72,.86];
const sleeveStations=[.19,.31,.43,.55,.67,.79,.90];

function nearbyStations(stations,value,callback) {
 for(const [index,station] of stations.entries())if(Math.abs(value-station)<.115)callback(index);
}

function visitProfile(stations,profile,station,key) {
 const end=stations.findIndex(t=>t>station);
 if(end===-1)return profile.at(-1)[key];
 if(!end)return profile[0][key];
 const blend=MathUtils.smoothstep(station,stations[end-1],stations[end]);
 return MathUtils.lerp(profile[end-1][key],profile[end][key],blend);
}

function fitStarterShirtTorso(body,vertices,indices,weights,rig) {
 const stacks=()=>starterTorsoStations.map(()=>[[],[],[]]);
 const actual=stacks(),cloth=stacks(),fitted=[];
 const {position,skinIndex,skinWeight}=body.geometry.attributes;
 const point=new Vector3(),local=new Vector3();
 for(let vertex=0;vertex<position.count;vertex++){
  let torso=0;
  for(const channel of component)if(waistRole(rig.boneRoles[skinIndex[channel](vertex)]))torso+=skinWeight[channel](vertex);
  if(torso<.66)continue;
  framePoint(rig,point.fromBufferAttribute(position,vertex),local);
  nearbyStations(starterTorsoStations,local.y/rig.height,index=>{
   actual[index][0].push(Math.abs(local.x));
   actual[index][local.z>0 ? 1 : 2].push(Math.abs(local.z));
  });
 }
 for(let vertex=0;vertex<vertices.length/3;vertex++){
  let torso=0;
  for(let slot=0;slot<4;slot++)if(waistRole(rig.boneRoles[indices[vertex*4+slot]]))torso+=weights[vertex*4+slot];
  if(torso<.51)continue;
  framePoint(rig,point.fromArray(vertices,vertex*3),local);
  const height=local.y/rig.height;
  const strength=MathUtils.smoothstep(torso,.51,.94)*MathUtils.smoothstep(height,.025,.21)*(1-MathUtils.smoothstep(height,.81,.96));
  const depth=local.z>0 ? 1 : 2;
  if(strength>.001)fitted.push({vertex,height,strength,x:local.x,z:local.z,depth});
  if(torso<.73)continue;
  nearbyStations(starterTorsoStations,height,index=>{
   cloth[index][0].push(Math.abs(local.x));
   cloth[index][depth].push(Math.abs(local.z));
  });
 }
 const profile=actual.map((section,i)=>section.map((samples,j)=>{
  if(samples.length<8||cloth[i][j].length<8)return 1;
  const native=percentile(samples,.97), shirt=percentile(cloth[i][j],.97);
  const ease=(j===2?.006:.013);
  const shape=j===2 ? .91 : j===0&&i<4 ? .96 : 1;
  return MathUtils.clamp((native*shape+ease)/Math.max(shirt,.04),j===0?.81:.71,1);
 }));
 for(const {vertex,height,strength,x,z,depth} of fitted){
  const width=visitProfile(starterTorsoStations,profile,height,0)-1;
  const back=visitProfile(starterTorsoStations,profile,height,depth)-1;
  point.fromArray(vertices,vertex*3).addScaledVector(rig.width,x*width*strength)
   .addScaledVector(rig.forward,z*back*strength).toArray(vertices,vertex*3);
 }
}

function fitContinuousShirtSleeves(root,body,vertices,indices,weights,rig) {
 const offset=new Vector3(),point=new Vector3();
 for(const side of ["l","r"]){
  const shoulder=rig.points.get(side+"upperarm"),wrist=rig.points.get(side+"hand");
  if(!shoulder||!wrist)continue;
  const axis=wrist.clone().sub(shoulder);
  const length=axis.length();
  axis.divideScalar(length);
  const front=rig.forward.clone().addScaledVector(axis,-rig.forward.dot(axis)).normalize();
  const across=axis.clone().cross(front).normalize();
  const mesh=root.getObjectByName("Fitted starter hand "+side.toUpperCase());
  const arm=mesh?.userData.armSource==="anatomy-male-arm.glb" ? mesh : null;
  const intoBody=arm ? body.matrixWorld.clone().invert().multiply(arm.matrixWorld) : null;
  const stack=()=>sleeveStations.map(()=>[[],[]]);
  const native=stack(),cloth=stack(),fitted=[];
  const upper=rig.indices.get(side+"upperarm"),lower=rig.indices.get(side+"forearm");
  const sampleArm=(low=0,high=1)=>{
   const height=offset.dot(axis)/length;
   if(height<low||height>high)return;
   nearbyStations(sleeveStations,height,index=>{
    native[index][0].push(offset.dot(front));native[index][1].push(offset.dot(across));
   });
  };
  if(arm){
   const positions=arm.geometry.attributes.position;
   for(let vertex=0;vertex<positions.count;vertex++){
    offset.fromBufferAttribute(positions,vertex).applyMatrix4(intoBody).sub(shoulder);
    sampleArm();
   }
  }
  if(!arm||!native.some(section=>section[0].length>=16)){
   const {position,skinIndex,skinWeight}=body.geometry.attributes;
   for(let vertex=0;vertex<position.count;vertex++){
    let influence=0;
    for(const channel of component){
     const joint=skinIndex[channel](vertex);
     if(joint===upper||joint===lower)influence+=skinWeight[channel](vertex);
    }
    if(influence<.64)continue;
    offset.fromBufferAttribute(position,vertex).sub(shoulder);
    sampleArm();
   }
  }
  for(let vertex=0;vertex<vertices.length/3;vertex++){
   let influence=0;
   for(let slot=0;slot<4;slot++){
    const joint=indices[vertex*4+slot];
    if(joint===upper||joint===lower)influence+=weights[vertex*4+slot];
   }
   if(influence<.31)continue;
   offset.fromArray(vertices,vertex*3).sub(shoulder);
   const height=offset.dot(axis)/length;
   if(height<.025||height>1)continue;
   const depth=offset.dot(front),width=offset.dot(across);
   fitted.push({vertex,height,influence,depth,width});
   if(influence<.69)continue;
   nearbyStations(sleeveStations,height,index=>{cloth[index][0].push(depth);cloth[index][1].push(width);});
  }
  const profile=native.map((section,i)=>section.flatMap((samples,j)=>{
   const fit=cloth[i][j];
   if(samples.length<12||fit.length<12)return [0,1];
   const low=percentile(samples,.045),high=percentile(samples,.95);
   const start=percentile(fit,.053),end=percentile(fit,.947);
   const ease=MathUtils.lerp(.022,.014,sleeveStations[i]);
   const scale=MathUtils.clamp((high-low+ease)/Math.max(end-start,.04),.58,1);
   const center=MathUtils.clamp((high+low-(end+start)*scale)*.5,-.050,.050);
   return [center,scale];
  }));
  // Average neighboring changes rather than fitting the elbow as independent tubes.
  const continuous=profile.map((values,i)=>values.map((value,j)=>value*.60+(profile[Math.max(0,i-1)][j]+profile[Math.min(i+1,profile.length-1)][j])*.20));
  for(const {vertex,height,influence,depth,width} of fitted){
   const strength=MathUtils.smoothstep(height,.21,.44)*(1-MathUtils.smoothstep(height,.91,1.0))*MathUtils.smoothstep(influence,.30,.83);
   const dd=visitProfile(sleeveStations,continuous,height,0)+depth*(visitProfile(sleeveStations,continuous,height,1)-1);
   const dw=visitProfile(sleeveStations,continuous,height,2)+width*(visitProfile(sleeveStations,continuous,height,3)-1);
   point.fromArray(vertices,vertex*3).addScaledVector(front,dd*strength).addScaledVector(across,dw*strength).toArray(vertices,vertex*3);
  }
 }
}

function relaxHeroSleeveJunction(root,body,donor,vertices,joints,weights) {
 const source=donor.attributes.position,index=donor.index;
 const groups=[],ids=new Uint16Array(source.count),keys=new Map();
 for(let vertex=0;vertex<source.count;vertex++){
  const x=source.getX(vertex),y=source.getY(vertex),z=source.getZ(vertex);
  const key=[x,y,z].map(value=>Math.round(value*5000)).join(",");
  let id=keys.get(key);
  if(id===undefined){
   id=groups.length;keys.set(key,id);
   const side=MathUtils.smoothstep(Math.abs(x),.119,.219)*(1-MathUtils.smoothstep(Math.abs(x),.316,.411));
   const height=MathUtils.smoothstep(y,1.343,1.419)*(1-MathUtils.smoothstep(y,1.517,1.585));
   const rear=1-MathUtils.smoothstep(z,-.069,-.017);
   // Keep the torso-side cloth just under the sleeve edge where the
   // two silhouettes meet when the arm hangs.
   const underarm=MathUtils.smoothstep(Math.abs(x),.111,.142)*(1-MathUtils.smoothstep(Math.abs(x),.155,.204))
    *MathUtils.smoothstep(y,1.288,1.333)*(1-MathUtils.smoothstep(y,1.365,1.413));
   groups.push({neighbors:new Set(),point:new Vector3(),start:new Vector3(),count:0,strength:side*height*rear,overlap:Math.sign(x)*.0115*underarm});
  }
  ids[vertex]=id;
 }
 for(let triangle=0;triangle<index.count;triangle+=3){
  const a=ids[index.getX(triangle)],b=ids[index.getX(triangle+1)],c=ids[index.getX(triangle+2)];
  if(a!==b){groups[a].neighbors.add(b);groups[b].neighbors.add(a);}
  if(a!==c){groups[a].neighbors.add(c);groups[c].neighbors.add(a);}
  if(b!==c){groups[b].neighbors.add(c);groups[c].neighbors.add(b);}
 }
 const bones=[];
 root.traverse(node=>{if(node.isBone)bones.push([node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]);});
 try{
  body.skeleton.pose();
  if(!poseMaleProfileArms(root,{modelId:"reference-hero-v180"}))return;
  root.updateWorldMatrix(true,true);
  body.skeleton.update();
  const matrix=new Matrix4(),joint=new Matrix4(),point=new Vector3(),offset=new Vector3();
  const next=groups.map(()=>new Vector3());
  function skin(vertex){
   matrix.elements.fill(0);
   for(let slot=0;slot<4;slot++){
    const weight=weights[vertex*4+slot];
    if(!weight)continue;
    joint.fromArray(body.skeleton.boneMatrices,joints[vertex*4+slot]*16);
    for(let component=0;component<16;component++)matrix.elements[component]+=joint.elements[component]*weight;
   }
   return matrix.premultiply(body.bindMatrixInverse).multiply(body.bindMatrix);
  }
  for(let vertex=0;vertex<source.count;vertex++){
   const group=groups[ids[vertex]];
   group.point.add(point.fromArray(vertices,vertex*3).applyMatrix4(skin(vertex)));
   group.count++;
  }
  for(const group of groups)group.start.copy(group.point.divideScalar(group.count));
  // Relax the posterior seam in the neutral worn pose, then return the
  // correction to the binding space so the original rig still animates it.
  for(let step=0;step<13;step++){
   for(const [id,group] of groups.entries()){
    const goal=next[id].copy(group.point);
    if(group.strength<.001||!group.neighbors.size)continue;
    point.set(0,0,0);let total=0;
    for(const peer of group.neighbors){
     const neighbor=groups[peer];
     const weight=1/Math.max(.009,group.start.distanceTo(neighbor.start));
     point.addScaledVector(neighbor.point,weight);total+=weight;
    }
    goal.lerp(point.divideScalar(total),.55*group.strength);
    offset.copy(goal).sub(group.start).clampLength(0,.053);
    goal.copy(group.start).add(offset);
   }
   for(const [id,group] of groups.entries())group.point.copy(next[id]);
  }
  for(let vertex=0;vertex<source.count;vertex++){
   const group=groups[ids[vertex]];
   if(group.strength<.001&&Math.abs(group.overlap)<.0001)continue;
   offset.copy(group.point).sub(group.start);
   offset.x+=group.overlap;
   point.fromArray(vertices,vertex*3).applyMatrix4(skin(vertex)).add(offset)
    .applyMatrix4(matrix.invert()).toArray(vertices,vertex*3);
  }
 }finally{
  for(const [bone,position,rotation,scale] of bones){bone.position.copy(position);bone.quaternion.copy(rotation);bone.scale.copy(scale);}
  root.updateWorldMatrix(true,true);
  body.skeleton.update();
 }
}

function waistRole(role) {
 return role==="pelvis"||role==="spine"||role==="spine1"||role==="spine2";
}

function fitSuppliedShirtHem(body,rig,vertices,indices,weights,hem,modelId) {
 if(!Number.isFinite(hem))return hem;
 const point=new Vector3(),local=new Vector3();
 // Bring the starter jersey in toward the waistband through the lower torso.
 const widthEase=modelId==="reference-hero-v180" ? -.065 : modelId==="profile-4" ? .217 : .090;
 let drop=modelId==="profile-4" ? .026 : 0;
 if(modelId?.startsWith("profile-scan-")){
  const {position,skinIndex,skinWeight}=body.geometry.attributes;
  const waistband=[];
  for(const vertex of new Set(body.geometry.index.array)){
   framePoint(rig,point.fromBufferAttribute(position,vertex),local);
   if(local.y<-.42||local.y>.125||Math.abs(local.x)>.186)continue;
   let support=0;
   for(const channel of component)if(waistRole(rig.boneRoles[skinIndex[channel](vertex)]))support+=skinWeight[channel](vertex);
   if(support>.19)waistband.push(local.y);
  }
  const edge=percentile(waistband,.96);
  if(waistband.length>15)drop=MathUtils.clamp(hem-edge+.032,0,.145);
  // This scan's original pants slope down at the front under the folded hem.
  if(modelId==="profile-scan-gangster")drop=Math.max(drop,.079);
 }
 for(let vertex=0;vertex<vertices.length/3;vertex++){
  let pelvis=0;
  for(let slot=0;slot<4;slot++)if(waistRole(rig.boneRoles[indices[vertex*4+slot]]))pelvis+=weights[vertex*4+slot];
  if(pelvis<.50)continue;
  point.fromArray(vertices,vertex*3);
  framePoint(rig,point,local);
  const ease=(1-MathUtils.smoothstep(local.y,hem+.014,hem+(modelId==="profile-4"?.239:.157)))*MathUtils.smoothstep(pelvis,.50,.90);
  if(ease<.001)continue;
  point.addScaledVector(rig.up,-drop*ease)
   .addScaledVector(rig.width,local.x*widthEase*ease)
   .addScaledVector(rig.forward,local.z*(modelId==="profile-4"?.126:.071)*ease);
  point.toArray(vertices,vertex*3);
 }
 return hem-drop;
}

function neckOpening(index,positions,rig,toBody) {
 const joint=rig.points.get("neck");
 if(!joint)return;
 const neck=framePoint(rig,joint,new Vector3());
 const points=[],ids=[],welded=new Map(),point=new Vector3(),local=new Vector3();
 for(let vertex=0;vertex<positions.count;vertex++){
  point.fromBufferAttribute(positions,vertex);
  if(toBody)point.applyMatrix4(toBody);
  framePoint(rig,point,local);
  const key=local.toArray().map(value=>Math.round(value*5000)).join(",");
  if(!welded.has(key)){welded.set(key,points.length);points.push(local.clone());}
  ids[vertex]=welded.get(key);
 }
 const edges=new Map();
 for(let corner=0;corner<index.count;corner+=3){
  const a=ids[index.getX(corner)],b=ids[index.getX(corner+1)],c=ids[index.getX(corner+2)];
  for(const [from,to] of [[a,b],[b,c],[c,a]]){
   if(from===to)continue;
   const key=Math.min(from,to)*points.length+Math.max(from,to);
   edges.set(key,(edges.get(key)??0)+1);
  }
 }
 const boundary=new Map();
 for(const [key,count] of edges){
  if(count!==1)continue;
  const a=Math.floor(key/points.length),b=key%points.length;
  if(!boundary.has(a))boundary.set(a,[]);
  if(!boundary.has(b))boundary.set(b,[]);
  boundary.get(a).push(b);boundary.get(b).push(a);
 }
 const visited=new Set();
 let rim, highest=neck.y-.10;
 for(const start of boundary.keys()){
  if(visited.has(start))continue;
  const loop=[start];
  visited.add(start);
  for(const vertex of loop)for(const next of boundary.get(vertex)){
   if(!visited.has(next)){visited.add(next);loop.push(next);}
  }
  if(loop.length<12)continue;
  const samples=loop.map(vertex=>points[vertex]);
  const center=samples.reduce((point,sample)=>point.add(sample),new Vector3()).divideScalar(samples.length);
  if(Math.abs(center.x-neck.x)>.06||center.y<=highest||samples.some(sample=>Math.abs(sample.x-neck.x)>.141))continue;
  highest=center.y;
  rim={center, samples:samples.map(sample=>({point:sample,angle:Math.atan2(sample.z-center.z,sample.x-center.x)})).sort((a,b)=>a.angle-b.angle)};
 }
 return rim;
}

function sampleNeckOpening(opening,angle,result) {
 const {samples}=opening;
 const after=samples.findIndex(sample=>sample.angle>angle);
 const left=after<=0?samples.at(-1):samples[after-1];
 const right=after<0?samples[0]:samples[after];
 const end=after<=0?right.angle+2*Math.PI:right.angle;
 const value=after===0?angle+2*Math.PI:angle;
 return result.copy(left.point).lerp(right.point,(value-left.angle)/(end-left.angle));
}

function stockShoulderSurface(stock,rig,toBody,neckHeight) {
 const position=stock.geometry.attributes.position,index=stock.geometry.index;
 const point=new Vector3();
 const vertices=Array.from({length:position.count},(_,vertex)=>{
  point.fromBufferAttribute(position,vertex).applyMatrix4(toBody);
  return framePoint(rig,point,new Vector3());
 });
 const surface=[];
 for(let corner=0;corner<index.count;corner+=3){
  const [a,b,c]=[0,1,2].map(i=>vertices[index.getX(corner+i)]);
  if(Math.max(a.y,b.y,c.y)<neckHeight-.108)continue;
  const abx=b.x-a.x,abz=b.z-a.z,acx=c.x-a.x,acz=c.z-a.z;
  const determinant=abx*acz-abz*acx;
  if(Math.abs(determinant)<.000001)continue;
  surface.push({a,b,c,abx,abz,acx,acz,determinant});
 }
 return surface;
}

function stockShoulderHeight(surface,point) {
 let height=-Infinity;
 for(const {a,b,c,abx,abz,acx,acz,determinant} of surface){
  const dx=point.x-a.x,dz=point.z-a.z;
  const u=(dx*acz-dz*acx)/determinant,v=(abx*dz-abz*dx)/determinant;
  if(u<-.001||v<-.001||u+v>1.001)continue;
  height=Math.max(height,a.y+(b.y-a.y)*u+(c.y-a.y)*v);
 }
 return height;
}

function fitOptionThreeCrewOpening(root,body,donor,vertices,rig) {
 const stock=root.getObjectByName("option742_top_tee");
 if(!stock?.geometry.index)return;
 const toBody=body.matrixWorld.clone().invert().multiply(stock.matrixWorld);
 const reference=neckOpening(stock.geometry.index,stock.geometry.attributes.position,rig,toBody);
 const opening=neckOpening(donor.geometry.index,new BufferAttribute(vertices,3),rig);
 if(!reference||!opening)return;
 const shoulder=stockShoulderSurface(stock,rig,toBody,reference.center.y);
 const point=new Vector3(),local=new Vector3(),from=new Vector3(),to=new Vector3();
 for(let vertex=0;vertex<vertices.length/3;vertex++){
  point.fromArray(vertices,vertex*3);
  framePoint(rig,point,local);
  const angle=Math.atan2(local.z-opening.center.z,local.x-opening.center.x);
  sampleNeckOpening(opening,angle,from);
  const distance=local.distanceTo(from);
  const influence=1-MathUtils.smoothstep(distance,.003,.178);
  if(influence<.001)continue;
  sampleNeckOpening(reference,angle,to).sub(from).multiplyScalar(influence);
  local.add(to);
  const wrap=(1-MathUtils.smoothstep(distance,.093,.192))*MathUtils.smoothstep(local.y,reference.center.y-.192,reference.center.y-.090);
  const guideHeight=stockShoulderHeight(shoulder,local);
  const lift=wrap*MathUtils.clamp(guideHeight+.005-local.y,0,.083);
  point.addScaledVector(rig.width,to.x)
   .addScaledVector(rig.up,to.y+lift)
   .addScaledVector(rig.forward,to.z).toArray(vertices,vertex*3);
 }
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

function wristSection(body,rig,segment,side) {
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
 const center=wrist.addScaledVector(segment.front,sectionCenter(front)).addScaledVector(segment.other,sectionCenter(across));
 const opening=ring=>ring.length>8?MathUtils.clamp((percentile(ring,.91)-percentile(ring,.09))*.5+.011,.027,.071):.042;
 return {center,depth:opening(front),width:opening(across)};
}

function sectionCenter(values) {
 return (percentile(values,.09)+percentile(values,.91))*.5;
}

function alignCuffs(body,vertices,indices,weights,rig,segments,tailored,modelId,starterShirt) {
 const cuffs={};
 const relative=new Vector3();
 const overlap=nativeCuffOverlap[modelId]??0;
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
  const shift=MathUtils.clamp((tailored&&modelId==="resident-10" ? -.020 : starterShirt ? -.010 : tailored ? .006+overlap : .016)-terminal,-.026,.210);
  const measuredEnd=segment.length+terminal;
  const front=[],across=[];
  for(const {vertex,depth} of sleeve){
   if(Math.abs(depth-measuredEnd)>.036)continue;
   relative.fromArray(vertices,vertex*3).sub(segment.first);
   front.push(relative.dot(segment.front));across.push(relative.dot(segment.other));
  }
  const wrist=wristSection(body,rig,segment,side);
  const centerDepth=sectionCenter(front),centerWidth=sectionCenter(across);
  const offset=wrist.center.sub(segment.first)
   .addScaledVector(segment.axis,-segment.length)
   .addScaledVector(segment.front,-centerDepth)
   .addScaledVector(segment.other,-centerWidth)
   .clampLength(0,.072).addScaledVector(segment.axis,shift);
  for(const {vertex,depth} of sleeve){
   const amount=MathUtils.smoothstep(depth,Math.max(segment.length*.13,measuredEnd-.145),measuredEnd-.011);
   relative.fromArray(vertices,vertex*3).sub(segment.first);
   if(tailored){
    const depthRadius=relative.dot(segment.front)-centerDepth;
    const widthRadius=relative.dot(segment.other)-centerWidth;
    const allowance=overlap ? .008 : 0;
    const opening=Math.hypot(depthRadius/(wrist.depth+allowance),widthRadius/(wrist.width+allowance));
    const ease=MathUtils.smoothstep(depth,measuredEnd-.078,measuredEnd-.006);
    const reduction=opening>1 ? ((starterShirt||modelId==="resident-10") ? .89 : .77)*ease*(1-1/opening) : 0;
    relative.addScaledVector(segment.front,-depthRadius*reduction).addScaledVector(segment.other,-widthRadius*reduction);
   }
   relative.add(segment.first).addScaledVector(offset,amount).toArray(vertices,vertex*3);
  }
  cuffs[side]=MathUtils.clamp(percentile(tips,.15)+shift-.048,-.120,-.043);
 }
 return cuffs;
}

function nativeTopHem(root,state,modelId) {
 if(modelId!=="profile-scan-beige-knit"&&modelId!=="profile-scan-beige-tee")return;
 if(root.getObjectByName("Uploaded Wardrobe tee")?.visible||root.getObjectByName("Uploaded Wardrobe long")?.visible)return;
 // Conceal the denim waistband beneath the lower seam of the scanned tee.
 if(modelId==="profile-scan-beige-tee")return framePoint(state.rig,new Vector3(0,.888,.014),new Vector3()).y;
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
 const separateNeck=shirt&&(modelId==="profile-4"||shirt.suppliedShirt&&modelId==="profile-5")&&profileRestFace;
 const originalCollar=shirt?.suppliedShirt&&modelId==="resident-10"&&profileRestFace;
 const hideNativeCuffs=shirt?.suppliedShirt&&Boolean(nativeCuffOverlap[modelId]);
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
  let beyondCuff=false,nativeCuffCut=-.10;
  const armCut=cuffs.reduce((cut,{side,segment})=>{
   relative.copy(point).sub(segment.first);
   const depth=relative.dot(segment.axis);
   const radius=relative.addScaledVector(segment.axis,-depth).length();
   if(depth<-.12||radius>.145)return cut;
   if(depth>segment.length-.020 && depth<segment.length+.17)beyondCuff=true;
   if(hideNativeCuffs){
    const underSleeve=Math.min(depth-segment.length*.63,segment.length+.004-depth,.099-radius,(arm-.24)*.10);
    nativeCuffCut=Math.max(nativeCuffCut,underSleeve);
   }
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
  let keepNeck=false;
  const neckline=separateNeck?Math.min(profileRestFace.getY(vertex)-1.373,.142-Math.abs(profileRestFace.getX(vertex))):-.10;
  if(originalCollar){
   const height=profileRestFace.getY(vertex);
   const across=Math.abs(profileRestFace.getX(vertex));
   // Retain the original neck beneath the crew opening and let the usual
   // shirt mask hide the shoulder outside it.
   keepNeck=height>1.365&&across<(height<1.468 ? .084 : .105);
  }
  const hand=handWeight>.28 || beyondCuff&&arm>.40;
  const shirtCut=shirt&&!hand&&!keepNeck?Math.max(armCut,upperCut,torsoCut,neckline):-.10;
  const pantsCut=pants&&!hand&&arm<.48 ? Math.min((pants.waist??.06)-.015-local.y,local.y-footHeight-.018) : -.10;
  distances[vertex]=Math.max(shirtCut,pantsCut,nativeCuffCut);
 }
 const clipped=clipGarmentSurface(original,distances,12);
 if(clipped){
  body.geometry=clipped;state.original=original;state.mask=clipped;
 }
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
   const next=fittedGarment(root,state.body,asset,slot,state.rig,modelId);
   if(next){
    if(piece){piece.mesh.removeFromParent();piece.geometry.dispose();piece.tucked?.dispose();piece.mesh.material.dispose();}
    state.pieces[slot]=piece=next;
   }
  }
  if(piece)piece.mesh.visible=Boolean(asset && piece.asset===asset);
 }
 const resolvedShirt=state.pieces.shirt?.mesh.visible?state.pieces.shirt:null;
 const resolvedPants=state.pieces.pants?.mesh.visible?state.pieces.pants:null;
 if(resolvedPants)tuckDenim(state,resolvedShirt?.hem??nativeTopHem(root,state,modelId),resolvedPants);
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
