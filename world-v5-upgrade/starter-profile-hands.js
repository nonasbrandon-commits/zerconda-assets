import {fitStarterForearmLength, fitStarterRearSleeves} from "./starter-profile-sleeves.js";
import {clipStarterSurface} from "./starter-profile-head.js";

export const STARTER_LEFT_HAND = "Fitted starter hand L";

const planeForPart = part => {
 const values = part?.userData.wristPlane;
 return values?.length===6 && values.every(Number.isFinite) ? values : null;
};

/** Replace the scan hands with an independently articulated skin on the same wrists. */
export function attachStarterProfileHands(root, asset, animationBones) {
 const body = root.getObjectByName("Reference_main_character_v181");
 if (!body?.isSkinnedMesh || !body.geometry.index || !asset?.scene) return false;
 const sides = ["L","R"];
 const parts = sides.map(side => asset.scene.getObjectByName("Starter_hand_"+side));
 const planes = parts.map(planeForPart);
 const originals = new Map(body.skeleton.bones.map(bone=>[bone.name,bone]));
 if (parts.some(part=>!part?.isSkinnedMesh||!part.geometry.index) || planes.some(plane=>!plane)) return false;
 if (sides.some(side=>!originals.has("Bip01_"+side+"_Hand") || !originals.has("Bip01_"+side+"_Forearm"))) return false;

 const digitNames = sides.map(side=>Array.from({length:5},(_,digit)=>Array.from({length:3},(_,joint)=>
  "Starter_"+side+"_Finger"+digit+(joint||""))));
 const allowed = new Set([...originals.keys(),...digitNames.flat(2),"neutral_bone"]);
 const sourceBones = parts.map(part=>new Map(part.skeleton.bones.map(bone=>[bone.name,bone])));
 if(parts.some((part,i)=>part.skeleton.bones.some(bone=>!allowed.has(bone.name))
  || digitNames[i].flat().some(name=>!sourceBones[i].has(name)))) return false;

 root.updateMatrixWorld(true);
 asset.scene.updateMatrixWorld(true);
 const position = body.geometry.attributes.position;
 const sceneFromBody = root.matrixWorld.clone().invert().multiply(body.matrixWorld);
 const point = root.position.clone();
 const distances = new Float32Array(position.count);
 const graftDepth = new Float32Array(position.count);
 body.skeleton.update();
 for (let vertex=0;vertex<position.count;vertex++) {
  body.getVertexPosition(vertex,point).applyMatrix4(sceneFromBody);
  const [x,y,z,u,v,w]=planes[point.x<0 ? 1 : 0];
  const length=(point.x-x)*u+(point.y-y)*v+(point.z-z)*w;
  const across=Math.abs(point.x);
  distances[vertex]=Math.min(length-.0006,across-.41);
  graftDepth[vertex]=across>.43?length:-.14;
 }
 const GraftDepth=position.constructor;
 const clipped=clipStarterSurface(body.geometry,distances,{starterGraftDepth:new GraftDepth(graftDepth,1)},300);
 if(!clipped)return false;

 body.geometry=clipped;
 const wardrobe=body.userData.wardrobeBase??body.material;
 const wardrobeSampler=skinAtlasSampler(wardrobe);
 fitStarterRearSleeves(root.parent??root,body,wardrobeSampler?.isCloth);
 const readSkin=wardrobe===body.material?wardrobeSampler:skinAtlasSampler(body.material);
 const wristSamples=planes.map((plane,index)=>sampleWrist(body,sceneFromBody,position.count,plane,sides[index],readSkin));
 const joinSkin=prepareWristSkin(wristSamples);
 const fitted = new Map();
 const modelPoint = point.clone();
 for(const [index,side] of sides.entries()){
  const palm = originals.get("Bip01_"+side+"_Hand");
  const digits = [];
  for(let digit=0;digit<5;digit++){
   const points=[],bones=[];
   let parent=palm;
   for(let joint=0;joint<3;joint++){
    const name=digitNames[index][digit][joint];
    const source=sourceBones[index].get(name);
    source.getWorldPosition(modelPoint);
    root.localToWorld(modelPoint);
    points.push(palm.worldToLocal(modelPoint.clone()));
    const bone = new palm.constructor();
    bone.name=name;
    bone.userData.softFingerJoint=true;
    bone.position.copy(parent.worldToLocal(modelPoint.clone()));
    parent.add(bone);
    bone.updateWorldMatrix(true,false);
    animationBones.push(bone);
    fitted.set(name,bone);
    bones.push(bone);
    parent=bone;
   }
   if(digit>0)digits.push({points,bones});
  }
  palm.userData.softFingerDigits=digits;
 }

 const hands=[];
 const cuffAngles=[];
 for(const [index,side] of sides.entries()){
  const part=parts[index];
  const forearm=originals.get("Bip01_"+side+"_Forearm");
  const bindBones=part.skeleton.bones.map(bone=>bone.name==="neutral_bone"?forearm:
   fitted.get(bone.name)||originals.get(bone.name));
  const geometry=part.geometry.clone().applyMatrix4(part.matrixWorld);
  cuffAngles.push(fitWristJoin(geometry,bindBones,wristSamples[index]));
  const skeleton=new body.skeleton.constructor(bindBones);
  const material=part.material.clone();
  material.color.setRGB(material.color.r*1.13,material.color.g*.91,material.color.b*.65);
  material.name="Starter hand skin";
  const baseColor=material.color.clone();
  material.onBeforeCompile=shader=>{
   shader.uniforms.starterHandColor={value:baseColor};
   shader.vertexShader=shader.vertexShader
    .replace("#include <common>","#include <common>\nattribute vec4 starterCuffColor; varying vec4 fittedCuffColor;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nfittedCuffColor=starterCuffColor;");
   shader.fragmentShader=shader.fragmentShader
    .replace("#include <common>","#include <common>\nvarying vec4 fittedCuffColor; uniform vec3 starterHandColor;")
    .replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,fittedCuffColor.rgb*(diffuse/starterHandColor),fittedCuffColor.a);`);
   if(joinSkin)applyWristSkin(shader,joinSkin);
  };
  const replacement=new body.constructor(geometry,material);
  replacement.name="Fitted starter hand "+side;
  replacement.frustumCulled=false;
  replacement.castShadow=true;
  replacement.receiveShadow=body.receiveShadow;
  root.add(replacement);
  replacement.updateMatrixWorld(true);
  replacement.bind(skeleton);
  handBaseColor.set(replacement,{baseColor,joinSkin});
  hands.push(replacement);
 }
 fitStarterForearmLength(root,body,hands);
 for(const [index,hand] of hands.entries()){
  alignWristNormals(root,body,hand,wristSamples[index].samples,cuffAngles[index]);
 }
 return true;
}
function skinAtlasSampler(material) {
 const texture=material.map;
 const source=texture?.image;
 if(!source?.width||!source.height)return null;
 const canvas=document.createElement("canvas");
 canvas.width=Math.min(2048,source.width);
 canvas.height=Math.max(1,Math.round(source.height*canvas.width/source.width));
 const context=canvas.getContext("2d",{willReadFrequently:true});
 if(!context)return null;
 try {
  context.drawImage(source,0,0,canvas.width,canvas.height);
  const {width,height,data}=context.getImageData(0,0,canvas.width,canvas.height);
  const pixelOffset=(u,v)=>{
   const x=Math.min(width-1,Math.max(0,Math.floor(u*width)));
   const y=Math.min(height-1,Math.max(0,Math.floor((texture.flipY?1-v:v)*height)));
   return (y*width+x)*4;
  };
  const sample=(u,v)=>{
   const offset=pixelOffset(u,v);
   return material.color.clone().setRGB(data[offset]/255,data[offset+1]/255,data[offset+2]/255,texture.colorSpace)
    .multiply(material.color);
  };
  sample.isCloth=(u,v)=>{
   const offset=pixelOffset(u,v);
   const red=data[offset];
   return data[offset+3]>128&&!(red>76&&red>data[offset+1]*1.18&&red>data[offset+2]*1.25);
  };
  return sample;
 } catch {
  return null;
 }
}

function sampleWrist(body,sceneFromBody,start,plane,side,readSkin) {
 const origin = body.position.clone().fromArray(plane);
 const axis = body.position.clone().fromArray(plane,3);
 const first = body.position.clone().set(0,0,1);
 first.addScaledVector(axis,-first.dot(axis)).normalize();
 const second=axis.clone().cross(first).normalize();
 const position=origin.clone();
 const rawNormal=origin.clone();
 const modelNormal=origin.clone();
 const samples=[];
 for(let index=start;index<body.geometry.attributes.position.count;index++) {
  body.getVertexPosition(index,position).applyMatrix4(sceneFromBody);
  if((side==="L"?position.x:-position.x)<.43)continue;
  const radial=position.clone().sub(origin);
  if(Math.abs(radial.dot(axis))>.006)continue;
  const attrs=body.geometry.attributes;
  rawNormal.fromBufferAttribute(attrs.normal,index);
  modelNormal.fromBufferAttribute(attrs.position,index).add(rawNormal);
  body.applyBoneTransform(index,modelNormal);
  modelNormal.applyMatrix4(sceneFromBody).sub(position).normalize();
  const influences=[];
  for(let channel=0;channel<4;channel++) {
   const weight=attrs.skinWeight.array[index*4+channel];
   if(weight>0)influences.push([body.skeleton.bones[attrs.skinIndex.array[index*4+channel]],weight]);
  }
  const color=attrs.uv&&readSkin?.(attrs.uv.getX(index),attrs.uv.getY(index));
  samples.push({vertex:index,p:position.clone(),n:modelNormal.clone(),influences,color,angle:Math.atan2(radial.dot(second),radial.dot(first))});
 }
 samples.sort((a,b)=>a.angle-b.angle);
 if(samples.length>2){
  samples.unshift({...samples.at(-1),angle:samples.at(-1).angle-Math.PI*2});
  samples.push({...samples[1],angle:samples[1].angle+Math.PI*2});
 }
 return {origin,axis,first,second,samples};
}

function fitWristJoin(geometry,bindBones,{origin,axis,first,second,samples}) {
 const attrs=geometry.attributes;
 const count=attrs.position.count;
 const BufferAttribute=attrs.position.constructor;
 const joints=new Uint16Array(count*4);
 const weights=new Float32Array(count*4);
 const cuffColors=new Float32Array(count*4);
 const cuffAngles=new Float32Array(count);
 const joinDepth=new Float32Array(count);
 const channels=["getX","getY","getZ","getW"];
 const point=origin.clone(), normal=origin.clone();
 const boneIndex=new Map(bindBones.map((bone,index)=>[bone,index]));
 for(let vertex=0;vertex<count;vertex++){
  point.fromBufferAttribute(attrs.position,vertex);
  const radial=point.clone().sub(origin);
  const depth=radial.dot(axis);
  joinDepth[vertex]=depth;
  const t=Math.min(1,Math.max(0,depth/.041));
  const seam=samples.length>=4?1-t*t*(3-2*t):0;
  const influences=new Map();
  for(const channel of channels){
   const joint=attrs.skinIndex[channel](vertex);
   const weight=attrs.skinWeight[channel](vertex)*(1-seam);
   if(weight>0)influences.set(joint,(influences.get(joint)||0)+weight);
  }
  if(seam>.001){
   const angle=Math.atan2(radial.dot(second),radial.dot(first));
   cuffAngles[vertex]=angle;
   const [a,b,blend]=bracketWristSamples(samples,angle);
   point.lerp(a.p.clone().lerp(b.p,blend).addScaledVector(axis,depth-.0006),seam);
   attrs.position.setXYZ(vertex,point.x,point.y,point.z);
   normal.fromBufferAttribute(attrs.normal,vertex).lerp(a.n.clone().lerp(b.n,blend),seam).normalize();
   attrs.normal.setXYZ(vertex,normal.x,normal.y,normal.z);
   if(a.color&&b.color){
    const color=a.color.clone().lerp(b.color,blend);
    cuffColors.set([color.r,color.g,color.b,seam],vertex*4);
   }
   for(const [sample,amount] of [[a,1-blend],[b,blend]])for(const [bone,weight] of sample.influences){
    if(!boneIndex.has(bone)){
     boneIndex.set(bone,bindBones.length);
     bindBones.push(bone);
    }
    const joint=boneIndex.get(bone);
    influences.set(joint,(influences.get(joint)||0)+weight*amount*seam);
   }
  }
  const use=[...influences.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const total=use.reduce((sum,[,weight])=>sum+weight,0);
  for(const [slot,[joint,weight]] of use.entries()){
   joints[vertex*4+slot]=joint;weights[vertex*4+slot]=weight/total;
  }
 }
 geometry.setAttribute("skinIndex",new BufferAttribute(joints,4));
 geometry.setAttribute("skinWeight",new BufferAttribute(weights,4));
 geometry.setAttribute("starterCuffColor",new BufferAttribute(cuffColors,4));
 geometry.setAttribute("starterGraftDepth",new BufferAttribute(joinDepth,1));
 geometry.computeBoundingSphere();
 return cuffAngles;
}

function bracketWristSamples(samples,angle) {
 let low=0,high=samples.length-1;
 while(high-low>1){
  const mid=(low+high)>>1;
  if(samples[mid].angle<=angle)low=mid;else high=mid;
 }
 const a=samples[low],b=samples[high];
 return [a,b,(angle-a.angle)/Math.max(.00001,b.angle-a.angle)];
}

function alignWristNormals(root,body,hand,samples,cuffAngles) {
 if(samples.length<4)return;
 root.updateWorldMatrix(true,true);
 const fromWorld=root.matrixWorld.clone().invert();
 const bodyNormal=body.geometry.attributes.normal;
 const {normal,starterCuffColor}=hand.geometry.attributes;
 const bodyToRoot=fromWorld.clone().multiply(body.matrixWorld);
 const handToRoot=fromWorld.clone().multiply(hand.matrixWorld);
 const transform=fromWorld.clone();
 const scratch=fromWorld.clone();
 const vertexNormal=root.position.clone();
 const targetNormal=vertexNormal.clone();
 function skinDirection(mesh,vertex,toRoot) {
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  transform.elements.fill(0);
  for(const channel of ["getX","getY","getZ","getW"]){
   const weight=skinWeight[channel](vertex);
   if(!weight)continue;
   scratch.fromArray(mesh.skeleton.boneMatrices,skinIndex[channel](vertex)*16);
   for(let cell=0;cell<16;cell++)transform.elements[cell]+=scratch.elements[cell]*weight;
  }
  return transform.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix).premultiply(toRoot);
 }
 body.skeleton.update();
 hand.skeleton.update();
 const ring=samples.map(sample=>({angle:sample.angle,normal:sample.n.clone().fromBufferAttribute(bodyNormal,sample.vertex)
  .transformDirection(skinDirection(body,sample.vertex,bodyToRoot))}));
 for(let vertex=0;vertex<normal.count;vertex++){
  const blend=starterCuffColor.getW(vertex);
  if(blend<.001)continue;
  const [a,b,t]=bracketWristSamples(ring,cuffAngles[vertex]);
  targetNormal.copy(a.normal).lerp(b.normal,t).transformDirection(skinDirection(hand,vertex,handToRoot).invert());
  vertexNormal.fromBufferAttribute(normal,vertex).lerp(targetNormal,blend).normalize();
  normal.setXYZ(vertex,vertexNormal.x,vertexNormal.y,vertexNormal.z);
 }
 normal.needsUpdate=true;
}

// The graft shares one skin response with the scan exactly at the join. Both
// original maps and normal detail come back gradually away from the border.
function prepareWristSkin(wrists) {
 const colors=wrists.flatMap(wrist=>wrist.samples.map(sample=>sample.color)).filter(color=>color?.r>.12);
 if(colors.length<8)return null;
 colors.sort((a,b)=>a.r-b.r);
 const central=colors.slice(Math.floor(colors.length*.23),Math.ceil(colors.length*.78));
 const baseline=central[0].clone().setRGB(0,0,0);
 for(const color of central)baseline.add(color);
 baseline.multiplyScalar(1/central.length);
 return {baseline,color:baseline.clone()};
}

function applyWristSkin(shader,state) {
 shader.uniforms.starterGraftColor={value:state.color};
 shader.vertexShader=shader.vertexShader
  .replace("#include <common>","#include <common>\nattribute float starterGraftDepth; varying float starterGraftDistance;")
  .replace("#include <begin_vertex>","#include <begin_vertex>\nstarterGraftDistance=starterGraftDepth;");
 shader.fragmentShader=shader.fragmentShader
  .replace("#include <common>","#include <common>\nvarying float starterGraftDistance; uniform vec3 starterGraftColor;")
  .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
float starterGraftBlend=smoothstep(-.076,-.004,starterGraftDistance)*(1.-smoothstep(.002,.035,starterGraftDistance));
diffuseColor.rgb=mix(diffuseColor.rgb,starterGraftColor,starterGraftBlend);
roughnessFactor=mix(roughnessFactor,.68,starterGraftBlend);`)
  .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nmetalnessFactor*=1.-starterGraftBlend;")
  .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,starterGraftBlend));");
}

const handBaseColor=new WeakMap();
const graftMaterials=new WeakSet();

function fitWristMaterial(body,state) {
 const material=body?.material;
 if(!material || graftMaterials.has(material))return;
 const program=material.customProgramCacheKey();
 const existing=material.onBeforeCompile.bind(material);
 material.onBeforeCompile=(shader,renderer)=>{
  existing(shader,renderer);
  applyWristSkin(shader,state);
 };
 material.customProgramCacheKey=()=>program+":starter-wrist-skin";
 material.needsUpdate=true;
 graftMaterials.add(material);
}

export function setStarterHandTone(root,skin) {
 const leftHand=root.getObjectByName(STARTER_LEFT_HAND);
 const joinSkin=leftHand&&handBaseColor.get(leftHand)?.joinSkin;
 if(joinSkin)fitWristMaterial(root.getObjectByName("Reference_main_character_v181"),joinSkin);
 for(const side of ["L","R"]){
  const hand=root.getObjectByName("Fitted starter hand "+side);
  const state=hand&&handBaseColor.get(hand);
  if(!state)continue;
  const {baseColor,joinSkin}=state;
  const color=hand.material.color;
  if(!skin){
   color.copy(baseColor);
   if(joinSkin)joinSkin.color.copy(joinSkin.baseline);
   continue;
  }
  const tone=color.clone().set(skin);
  const baseline=color.clone().set("#bc9476");
  const scale=tone.setRGB(tone.r/baseline.r,tone.g/baseline.g,tone.b/baseline.b);
  color.copy(baseColor).multiply(scale);
  if(joinSkin)joinSkin.color.copy(joinSkin.baseline).multiply(scale);
 }
}
