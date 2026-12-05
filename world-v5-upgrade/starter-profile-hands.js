import {fitStarterForearmLength, fitStarterRearSleeves} from "./starter-profile-sleeves.js?v=20261205-creator-arm";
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
 const planes = parts.map(planeForPart).map(plane=>{
  if(!plane)return null;
  const [x,y,z,u,v,w]=plane;
  // Keep the scanned forearm longer and stop before the original watch on the left.
  const offset=x<0 ? .027 : .024;
  return [x+offset*u,y+offset*v,z+offset*w,u,v,w];
 });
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
 const handSurfaces=parts.map((part,index)=>{
  const surface=part.geometry.clone().applyMatrix4(part.matrixWorld);
  const positions=surface.attributes.position;
  const [x,y,z,u,v,w]=planes[index];
  const cuts=new Float32Array(positions.count);
  for(let vertex=0;vertex<positions.count;vertex++){
   cuts[vertex]=-(positions.getX(vertex)-x)*u-(positions.getY(vertex)-y)*v-(positions.getZ(vertex)-z)*w;
  }
  const clipped=clipStarterSurface(surface,cuts,{},1);
  surface.dispose();
  return clipped;
 });
 if(handSurfaces.some(surface=>!surface))return false;
 const position = body.geometry.attributes.position;
 const sceneFromBody = root.matrixWorld.clone().invert().multiply(body.matrixWorld);
 const point = root.position.clone();
 const distances = new Float32Array(position.count);
 body.skeleton.update();
 for (let vertex=0;vertex<position.count;vertex++) {
  body.getVertexPosition(vertex,point).applyMatrix4(sceneFromBody);
  const [x,y,z,u,v,w]=planes[point.x<0 ? 1 : 0];
  const length=(point.x-x)*u+(point.y-y)*v+(point.z-z)*w;
  distances[vertex]=Math.min(length-.0006,Math.abs(point.x)-.41);
 }
 const clipped=clipStarterSurface(body.geometry,distances,{},300);
 if(!clipped)return false;

 body.geometry=clipped;
 const wardrobe=body.userData.wardrobeBase??body.material;
 const wardrobeSampler=skinAtlasSampler(wardrobe);
 fitStarterRearSleeves(root.parent??root,body,wardrobeSampler?.isCloth);
 const readSkin=wardrobe===body.material?wardrobeSampler:skinAtlasSampler(body.material);
 const readSurface=surfaceAtlasSampler(body.material);
 const wristSamples=planes.map((plane,index)=>sampleWrist(body,sceneFromBody,position.count,plane,sides[index],readSkin,readSurface));
 const shapeHands=sides.map((side,index)=>{
  const wrist=originals.get("Bip01_"+side+"_Hand");
  const pivot=root.worldToLocal(wrist.getWorldPosition(point.clone()));
  return parts[index].userData.referenceFingers ? () => {} : handFit(pivot,wristSamples[index].axis);
 });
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
    shapeHands[index](modelPoint);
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
  palm.userData.referenceFingers=parts[index].userData.referenceFingers===true;
 }

 const hands=[];
 for(const [index,side] of sides.entries()){
  const part=parts[index];
  const forearm=originals.get("Bip01_"+side+"_Forearm");
  const bindBones=part.skeleton.bones.map(bone=>bone.name==="neutral_bone"?forearm:
   fitted.get(bone.name)||originals.get(bone.name));
  const geometry=handSurfaces[index];
  const vertices=geometry.attributes.position;
  const normals=geometry.attributes.normal;
  const normal=point.clone();
  for(let vertex=0;vertex<vertices.count;vertex++){
   point.fromBufferAttribute(vertices,vertex);
   normal.fromBufferAttribute(normals,vertex);
   shapeHands[index](point,normal);
   vertices.setXYZ(vertex,point.x,point.y,point.z);
   normals.setXYZ(vertex,normal.x,normal.y,normal.z);
  }
  const referenceCuffStart=part.userData.referenceFingers ? part.geometry.attributes.position.count : null;
  fitWristJoin(geometry,bindBones,wristSamples[index],referenceCuffStart);
  const skeleton=new body.skeleton.constructor(bindBones);
  const material=part.material.clone();
  const skinSamples=wristSamples[index].samples.filter(sample=>sample.color);
  if(part.userData.referenceFingers && skinSamples.length){
   material.color.setRGB(0,0,0);
   for(const sample of skinSamples)material.color.add(sample.color);
   material.color.multiplyScalar(1/skinSamples.length);
  }else material.color.setRGB(material.color.r*1.13,material.color.g*.91,material.color.b*.65);
  material.name="Starter hand skin";
  const baseColor=material.color.clone();
  material.onBeforeCompile=shader=>{
   shader.uniforms.starterHandColor={value:baseColor};
   shader.vertexShader=shader.vertexShader
    .replace("#include <common>","#include <common>\nattribute vec4 starterCuffColor; varying vec4 fittedCuffColor; attribute vec2 starterCuffSurface; varying vec2 fittedCuffSurface;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nfittedCuffColor=starterCuffColor; fittedCuffSurface=starterCuffSurface;");
   shader.fragmentShader=shader.fragmentShader
    .replace("#include <common>","#include <common>\nvarying vec4 fittedCuffColor; varying vec2 fittedCuffSurface; uniform vec3 starterHandColor;")
    .replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,fittedCuffColor.rgb*(diffuse/starterHandColor),fittedCuffColor.a);`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,fittedCuffSurface.x,fittedCuffColor.a);")
    .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,fittedCuffSurface.y,fittedCuffColor.a);");
  };
  const replacement=new body.constructor(geometry,material);
  replacement.name="Fitted starter hand "+side;
  replacement.frustumCulled=false;
  replacement.castShadow=true;
  replacement.receiveShadow=body.receiveShadow;
  root.add(replacement);
  replacement.updateMatrixWorld(true);
  replacement.bind(skeleton);
  handBaseColor.set(replacement,baseColor);
  hands.push(replacement);
 }
 fitStarterForearmLength(root,body,hands,parts.every(part=>part.userData.referenceFingers));
 return true;
}

// Resize the sculpt and its joint locations together. Release the fit before
// the forearm cuff so the two meshes still meet at the original seam.
function handFit(pivot,axis) {
 const radial=pivot.clone();
 const lengthReduction=.225;
 const widthReduction=.175;
 const transition=.070;
 return (point,normal)=>{
  radial.copy(point).sub(pivot);
  const depth=radial.dot(axis);
  if(depth<=0)return;
  radial.addScaledVector(axis,-depth);
  const t=Math.min(1,depth/transition);
  const blend=t*t*(3-2*t);
  point.addScaledVector(axis,-depth*lengthReduction*blend);
  point.addScaledVector(radial,-widthReduction*blend);
  if(!normal)return;
  // Transform normals by the inverse transpose of the local deformation.
  const slope=6*t*(1-t)/transition;
  const axial=normal.dot(axis);
  const width=1-widthReduction*blend;
  const length=1-lengthReduction*(blend+depth*slope);
  normal.addScaledVector(axis,-axial).divideScalar(width);
  normal.addScaledVector(axis,(axial+widthReduction*slope*normal.dot(radial))/length).normalize();
 };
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

function surfaceAtlasSampler(material) {
 const texture=material.roughnessMap||material.metalnessMap;
 const source=texture?.image;
 const fallback=[material.roughness,material.metalness];
 if(!source?.width||!source.height)return ()=>fallback;
 const canvas=document.createElement("canvas");
 canvas.width=Math.min(1024,source.width);
 canvas.height=Math.max(1,Math.round(source.height*canvas.width/source.width));
 const context=canvas.getContext("2d",{willReadFrequently:true});
 if(!context)return ()=>fallback;
 try {
  context.drawImage(source,0,0,canvas.width,canvas.height);
  const {data,width,height}=context.getImageData(0,0,canvas.width,canvas.height);
  return (u,v)=>{
   const x=Math.min(width-1,Math.max(0,Math.floor(u*width)));
   const y=Math.min(height-1,Math.max(0,Math.floor((texture.flipY?1-v:v)*height)));
   const offset=(y*width+x)*4;
   return [material.roughness*(material.roughnessMap?data[offset+1]/255:1),
    material.metalness*(material.metalnessMap?data[offset+2]/255:1)];
  };
 } catch { return ()=>fallback; }
}

function sampleWrist(body,sceneFromBody,start,plane,side,readSkin,readSurface) {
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
  const surface=attrs.uv&&readSurface(attrs.uv.getX(index),attrs.uv.getY(index));
  samples.push({p:position.clone(),n:modelNormal.clone(),influences,color,surface,angle:Math.atan2(radial.dot(second),radial.dot(first))});
 }
 samples.sort((a,b)=>a.angle-b.angle);
 if(samples.length>2){
  samples.unshift({...samples.at(-1),angle:samples.at(-1).angle-Math.PI*2});
  samples.push({...samples[1],angle:samples[1].angle+Math.PI*2});
 }
 return {origin,axis,first,second,samples};
}

function fitWristJoin(geometry,bindBones,{origin,axis,first,second,samples},referenceCuffStart) {
 const attrs=geometry.attributes;
 const count=attrs.position.count;
 const BufferAttribute=attrs.position.constructor;
 const joints=new Uint16Array(count*4);
 const weights=new Float32Array(count*4);
 const cuffColors=new Float32Array(count*4);
 const cuffSurface=new Float32Array(count*2);
 const channels=["getX","getY","getZ","getW"];
 const point=origin.clone(), normal=origin.clone();
 const boneIndex=new Map(bindBones.map((bone,index)=>[bone,index]));
 const cuffCenter=origin.clone();
 const isReference=referenceCuffStart!==null;
 if(isReference){
  // The reference skin and the scanned arm have different offsets from
  // their wrist bones. Match their cut rings by angle around the skin itself.
  cuffCenter.set(0,0,0);
  for(let vertex=referenceCuffStart;vertex<count;vertex++){
   cuffCenter.add(point.fromBufferAttribute(attrs.position,vertex));
  }
  cuffCenter.divideScalar(count-referenceCuffStart);
 }
 const joinLength=isReference ? .095 : .049;
 const colorLength=isReference ? .106 : .069;
 for(let vertex=0;vertex<count;vertex++){
  point.fromBufferAttribute(attrs.position,vertex);
  const radial=point.clone().sub(origin);
  const depth=radial.dot(axis);
  const t=Math.min(1,Math.max(0,depth/joinLength));
  const seam=samples.length>=4?1-t*t*(3-2*t):0;
  const skinT=Math.min(1,Math.max(0,depth/colorLength));
  const skinBlend=samples.length>=4?1-skinT*skinT*(3-2*skinT):0;
  const influences=new Map();
  for(const channel of channels){
   const joint=attrs.skinIndex[channel](vertex);
   const weight=attrs.skinWeight[channel](vertex)*(1-seam);
   if(weight>0)influences.set(joint,(influences.get(joint)||0)+weight);
  }
  if(skinBlend>.001){
   radial.copy(point).sub(cuffCenter);
   const angle=Math.atan2(radial.dot(second),radial.dot(first));
   let low=0,high=samples.length-1;
   while(high-low>1){
    const mid=(low+high)>>1;
    if(samples[mid].angle<=angle)low=mid;else high=mid;
   }
   const a=samples[low],b=samples[high];
   const blend=(angle-a.angle)/Math.max(.00001,b.angle-a.angle);
   const boundaryNormal=a.n.clone().lerp(b.n,blend).normalize();
   const normalAlong=boundaryNormal.dot(axis);
   const continuation=axis.clone().addScaledVector(boundaryNormal,-normalAlong);
   continuation.multiplyScalar(1/Math.max(.75,continuation.dot(axis)));
   point.lerp(a.p.clone().lerp(b.p,blend).addScaledVector(continuation,depth-.0006),seam);
   attrs.position.setXYZ(vertex,point.x,point.y,point.z);
   normal.fromBufferAttribute(attrs.normal,vertex).lerp(boundaryNormal,seam).normalize();
   attrs.normal.setXYZ(vertex,normal.x,normal.y,normal.z);
   if(a.surface&&b.surface){
    cuffSurface.set(a.surface.map((value,index)=>value+(b.surface[index]-value)*blend),vertex*2);
   }
   if(a.color&&b.color){
    const color=a.color.clone().lerp(b.color,blend);
    cuffColors.set([color.r,color.g,color.b,skinBlend],vertex*4);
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
 geometry.setAttribute("starterCuffSurface",new BufferAttribute(cuffSurface,2));
 geometry.computeBoundingSphere();
}

const handBaseColor=new WeakMap();

export function setStarterHandTone(root,skin) {
 for(const side of ["L","R"]){
  const hand=root.getObjectByName("Fitted starter hand "+side);
  const original=hand&&handBaseColor.get(hand);
  if(!original)continue;
  const color=hand.material.color;
  if(!skin){
   color.copy(original);
   continue;
  }
  const tone=color.clone().set(skin);
  const baseline=color.clone().set("#bc9476");
  color.setRGB(original.r*tone.r/baseline.r,original.g*tone.g/baseline.g,original.b*tone.b/baseline.b);
 }
}
