/**
 * The replacement head is exported in the body scene's rest coordinates.
 * Bind its neck and skull separately so it follows the existing player rig.
 */
export function attachStarterProfileHead(root, replacement) {
 const body = root.getObjectByName("Reference_main_character_v181");
 const model = replacement?.scene;
 if (!body?.isSkinnedMesh || !body.geometry.index || !model) return false;

 const neck = body.skeleton.bones.find(bone => bone.name === "Bip01_Neck");
 const skull = body.skeleton.bones.find(bone => bone.name === "Bip01_Head");
 const parts = [];
 model.traverse(object => {
  if (object.isMesh) parts.push(object);
 });
 if (!neck || !skull || parts.length !== 1) return false;

 const [part] = parts;
 if (Array.isArray(part.material) || !part.material.map) return false;
 root.updateMatrixWorld(true);
 model.updateMatrixWorld(true);
 const position = body.geometry.attributes.position;
 const point = root.position.clone();
 const sceneFromBody = root.matrixWorld.clone().invert().multiply(body.matrixWorld);
 const depths = new Float32Array(position.count);
 const distances = new Float32Array(position.count);
 body.skeleton.update();
 for (let vertex = 0; vertex < position.count; vertex++) {
  body.getVertexPosition(vertex, point).applyMatrix4(sceneFromBody);
  // Match Blender's neck plane and keep a slight skin overlap at the join.
  const depth = point.y + .46*(point.z + .018) - 1.555;
  depths[vertex] = depth;
  distances[vertex] = depth - .001 - 1.6*Math.max(0, Math.abs(point.x) - .074);
 }
 const Attribute = body.geometry.attributes.position.constructor;
 const remaining = clipStarterSurface(body.geometry,distances,{starterNeckDepth:new Attribute(depths,1)},1000);
 if (!remaining) return false;
 remaining.userData.starterNeckClipped=true;

 const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
 body.geometry = remaining;
 fitNeckToBody(root,body,geometry,position.count,skull);
 const material = part.material;
 material.metalness = 0;
 material.metalnessMap = null;
 material.roughness = .78;
 material.roughnessMap = null;
 material.normalScale.multiplyScalar(.46);
 const head = new body.constructor(geometry, material);
 head.name = "Fitted starter profile head";
 head.frustumCulled = false;
 head.castShadow = true;
 head.receiveShadow = body.receiveShadow;
 head.position.copy(body.position);
 head.quaternion.copy(body.quaternion);
 head.scale.copy(body.scale);
 body.parent.add(head);
 head.updateMatrixWorld(true);
 head.bind(body.skeleton,body.bindMatrix);
 return true;
}

function fitNeckToBody(root,body,geometry,firstSeamVertex,skull) {
 const source = body.geometry.attributes;
 const positions = geometry.attributes.position;
 const normals = geometry.attributes.normal;
 const headIndex = body.skeleton.bones.indexOf(skull);
 const Attribute = source.position.constructor;
 const restPosition = new Float32Array(positions.array);
 const joints = new Uint16Array(positions.count*4);
 const weights = new Float32Array(positions.count*4);
 const rootFromBody = root.matrixWorld.clone().invert().multiply(body.matrixWorld);
 const bodyFromRoot = rootFromBody.clone().invert();
 const scratch = body.matrixWorld.clone();
 const point = root.position.clone();
 const normal = point.clone();
 const fullTurn = Math.PI*2;
 const samples = [];

 function skinMatrix(influences) {
  const blend = body.bindMatrix.clone();
  blend.elements.fill(0);
  for (const [joint,weight] of influences) {
   scratch.fromArray(body.skeleton.boneMatrices,joint*16);
   for (let item=0;item<16;item++)blend.elements[item]+=scratch.elements[item]*weight;
  }
  return blend.premultiply(body.bindMatrixInverse).multiply(body.bindMatrix);
 }

 for (let index=firstSeamVertex;index<source.position.count;index++) {
  if (source.starterNeckDepth.getX(index)>.006)continue;
  const position = body.getVertexPosition(index,point).applyMatrix4(rootFromBody).clone();
  const influences=[];
  for (let channel=0;channel<4;channel++) {
   const weight=source.skinWeight.array[index*4+channel];
   if (weight>0)influences.push([source.skinIndex.array[index*4+channel],weight]);
  }
  samples.push({influences,angle:Math.atan2(position.z+.018,position.x)});
 }
 samples.sort((a,b)=>a.angle-b.angle);
 const last=samples.at(-1),first=samples[0];
 if (samples.length) {
  samples.unshift({...last,angle:last.angle-fullTurn});
  samples.push({...first,angle:first.angle+fullTurn});
 }

 const headOnly=[[headIndex,1]];
 const headFromRoot=skinMatrix(headOnly).invert().multiply(bodyFromRoot);
 for(let index=0;index<positions.count;index++) {
  point.fromBufferAttribute(positions,index);
  normal.fromBufferAttribute(normals,index);
  const depth=point.y+.46*(point.z+.018)-1.555;
  const t=Math.max(0,Math.min(1,(depth-.001)/.035));
  const blend=(1-t*t*(3-2*t))*Number(samples.length>2);
  let influences=headOnly,matrix=headFromRoot;
  if(blend>.001) {
   const angle=Math.atan2(point.z+.018,point.x);
   let low=0,high=samples.length-1;
   while(high-low>1) {
    const mid=(low+high)>>1;
    if(samples[mid].angle<=angle)low=mid;
    else high=mid;
   }
   const a=samples[low],b=samples[high];
   const ratio=(angle-a.angle)/Math.max(.00001,b.angle-a.angle);
   const sum=new Map([[headIndex,1-blend]]);
   for(const [sample,value] of [[a,1-ratio],[b,ratio]])for(const [joint,weight] of sample.influences) {
    sum.set(joint,(sum.get(joint)||0)+weight*value*blend);
   }
   influences=[...sum].filter(([,weight])=>weight>.0001).sort((left,right)=>right[1]-left[1]).slice(0,4);
   const total=influences.reduce((acc,[,weight])=>acc+weight,0);
   influences=influences.map(([joint,weight])=>[joint,weight/total]);
   matrix=skinMatrix(influences).invert().multiply(bodyFromRoot);
  }
  // Store the unskinned scene coordinates separately for appearance masks.
  restPosition.set(point.toArray(),index*3);
  point.applyMatrix4(matrix);
  normal.transformDirection(matrix);
  positions.setXYZ(index,point.x,point.y,point.z);
  normals.setXYZ(index,normal.x,normal.y,normal.z);
  for (const [slot,[joint,weight]] of influences.entries()) {
   joints[index*4+slot]=joint;
   weights[index*4+slot]=weight;
  }
 }
 geometry.setAttribute("starterRestPosition",new Attribute(restPosition,3));
 geometry.setAttribute("skinIndex",new Attribute(joints,4));
 geometry.setAttribute("skinWeight",new Attribute(weights,4));
 geometry.computeBoundingSphere();
}

export function clipStarterSurface(geometry, distances, extraAttributes, minimumRemoved) {
 const seam = [];
 const kept = [];
 const edges = new Map();
 const originalCount = distances.length;
 const indices = geometry.index.array;
 let removed = 0;
 function boundary(a, b) {
  const key = Math.min(a,b)*originalCount + Math.max(a,b);
  let vertex = edges.get(key);
  if (vertex === undefined) {
   vertex = originalCount+seam.length;
   edges.set(key,vertex);
   seam.push({a,b,t:distances[a]/(distances[a]-distances[b])});
  }
  return vertex;
 }
 for (let offset = 0; offset < indices.length; offset += 3) {
  const a=indices[offset], b=indices[offset+1], c=indices[offset+2];
  if (distances[a] <= 0 && distances[b] <= 0 && distances[c] <= 0) {
   kept.push(a,b,c);
   continue;
  }
  removed++;
  if (distances[a] > 0 && distances[b] > 0 && distances[c] > 0) continue;
  const face = [];
  for (const [start,end] of [[a,b],[b,c],[c,a]]) {
   const inside = distances[start] <= 0;
   if (inside) face.push(start);
   if (inside !== (distances[end] <= 0)) face.push(boundary(start,end));
  }
  for (let corner = 1; corner + 1 < face.length; corner++) kept.push(face[0],face[corner],face[corner+1]);
 }
 if (removed < minimumRemoved || !seam.length) return null;

 const clipped = geometry.clone();
 const attributes = {...geometry.attributes,...extraAttributes};
 const count = originalCount + seam.length;
 for (const [name, original] of Object.entries(attributes)) {
  const size = original.itemSize;
  const array = new original.array.constructor(count*size);
  array.set(original.array);
  if (name !== "skinIndex" && name !== "skinWeight") {
   for (const [index,{a,b,t}] of seam.entries())for (let channel=0;channel<size;channel++) {
    const first = original.array[a*size+channel];
    const second = original.array[b*size+channel];
    array[(originalCount+index)*size+channel] = first+(second-first)*t;
   }
  }
  clipped.setAttribute(name,new original.constructor(array,size,original.normalized));
 }
 const joints = attributes.skinIndex.array, weights = attributes.skinWeight.array;
 const newJoints = clipped.attributes.skinIndex.array, newWeights = clipped.attributes.skinWeight.array;
 for (const [index,{a,b,t}] of seam.entries()) {
  const influences = new Map();
  for (const [vertex,mix] of [[a,1-t],[b,t]])for (let i=0;i<4;i++) {
   const joint=joints[vertex*4+i];
   const weight=weights[vertex*4+i]*mix;
   if (weight > 0) influences.set(joint, (influences.get(joint)||0)+weight);
  }
  const used = [...influences.entries()].sort((left,right)=>right[1]-left[1]).slice(0,4);
  const total = used.reduce((sum,[,weight])=>sum+weight,0);
  for (const [slot,[joint,weight]] of used.entries()) {
   newJoints[(originalCount+index)*4+slot]=joint;
   newWeights[(originalCount+index)*4+slot]=weight/total;
  }
 }
 clipped.setIndex(kept);
 return clipped;
}

const appearanceByHead = new WeakMap();
const beardStyles = ["none", "stubble", "goatee", "full", "mustache"];

export function setStarterProfileHeadAppearance(root, {skin, eyes, facialHair, hair}) {
 const head = root.getObjectByName("Fitted starter profile head");
 if (!head) return;
 let appearance = appearanceByHead.get(head);
 if (!appearance) {
  const material = head.material;
  const Color = material.color.constructor;
  appearance = {
   skin: {value: new Color(1, 1, 1)},
   iris: {value: new Color()},
   hair: {value: new Color()},
   irisActive: {value: 0},
   hairActive: {value: 0},
   style: {value: 0}
  };
  const settings = appearance;
  material.onBeforeCompile = shader => {
   shader.uniforms.starterSkin = settings.skin;
   shader.uniforms.starterIris = settings.iris;
   shader.uniforms.starterHair = settings.hair;
   shader.uniforms.starterIrisActive = settings.irisActive;
   shader.uniforms.starterHairActive = settings.hairActive;
   shader.uniforms.starterBeard = settings.style;
   shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec3 starterRestPosition; varying vec3 starterPosition;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nstarterPosition=starterRestPosition;");
   shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 starterPosition;
uniform vec3 starterSkin;
uniform vec3 starterIris;
uniform vec3 starterHair;
uniform float starterIrisActive;
uniform float starterHairActive;
uniform float starterBeard;`).replace("#include <color_fragment>", `#include <color_fragment>
vec3 headColor=diffuseColor.rgb;
float shade=dot(headColor,vec3(.2126,.7152,.0722));
float headX=abs(starterPosition.x);
float headY=starterPosition.y;
float headZ=starterPosition.z;
float neckDepth=headY+.46*(headZ+.018)-1.555;
float scalp=max(smoothstep(1.694,1.758,headY),smoothstep(1.598,1.679,headY)*(1.-smoothstep(-.050,.017,headZ)));
float hairMask=scalp*(1.-smoothstep(.040,.160,shade));
float skinMask=smoothstep(.014,.115,headColor.r-headColor.b)*(1.-hairMask);
vec3 skinColor=headColor*starterSkin/(1.+max(starterSkin-1.,vec3(0.))*headColor*.40);
float seamBlend=1.-smoothstep(.018,.047,neckDepth);
vec3 seamSkin=vec3(.495,.254,.145)*starterSkin;
float skinGrain=fract(sin(dot(floor(starterPosition.xy*9800.),vec2(32.41,61.82)))*5678.92)-.5;
float neckContour=1.-.11*smoothstep(.018,.075,headX)+.024*skinGrain;
skinColor=mix(skinColor,seamSkin*neckContour,seamBlend);
diffuseColor.rgb=mix(headColor,skinColor,max(skinMask,seamBlend));
diffuseColor.rgb=mix(diffuseColor.rgb,starterHair*mix(.22,.88,smoothstep(.008,.09,shade)),hairMask*starterHairActive*.90);

float ring=length(vec2((headX-.033)/.0065,(headY-1.670)/.0065));
float irisMask=smoothstep(.26,.45,ring)*(1.-smoothstep(.75,1.04,ring))*smoothstep(.069,.105,headZ)
 *(1.-smoothstep(.14,.25,shade))*smoothstep(.008,.022,shade);
vec3 irisTint=starterIris*shade/max(.03,dot(starterIris,vec3(.2126,.7152,.0722)));
diffuseColor.rgb=mix(diffuseColor.rgb,irisTint,irisMask*starterIrisActive*.75);

float lipY=headY-1.603;
float front=smoothstep(.025,.078,headZ);
float mustacheArch=.013-5.2*headX*headX;
float mustache=(1.-smoothstep(.0021,.0061,abs(lipY-mustacheArch)))
 *smoothstep(.001,.006,headX)*(1.-smoothstep(.019,.034,headX))*front;
float lips=1.-smoothstep(.74,1.10,length(vec2(headX/.034,lipY/.008)));
float chin=(1.-smoothstep(.66,1.13,length(vec2(headX/.037,(lipY+.030)/.020))))*front;
float cheek=smoothstep(-.053,-.027,lipY)*(1.-smoothstep(-.019+10.*headX*headX,-.008+12.*headX*headX,lipY))
 *(1.-smoothstep(.063,.092,headX))*smoothstep(-.014,.038,headZ);
float fibers=fract(sin(dot(floor(vec2(starterPosition.x+lipY*.35,lipY)*vec2(6320.,3340.)),vec2(32.14,89.26)))*43758.55);
float pigment=0.;
if(starterBeard>.5&&starterBeard<1.5)pigment=max(max(mustache,chin),cheek)*(.10+.29*step(.54,fibers));
if(starterBeard>1.5&&starterBeard<2.5)pigment=max(mustache,chin)*(.68+.27*fibers);
if(starterBeard>2.5&&starterBeard<3.5)pigment=max(max(mustache,chin),cheek)*(.70+.27*fibers);
if(starterBeard>3.5)pigment=mustache*(.67+.30*fibers);
vec3 beard=mix(vec3(.030,.021,.016),starterHair*.28,starterHairActive*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,beard,pigment*(1.-lips)*skinMask);
`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
normal=normalize(mix(normal,nonPerturbedNormal,seamBlend));
`);
  };
  material.customProgramCacheKey = () => "starter-profile-reconstructed-v1";
  material.needsUpdate = true;
  appearanceByHead.set(head, appearance);
 }

 appearance.skin.value.set(skin || "#bc9476");
 const red = appearance.skin.value.r, green = appearance.skin.value.g, blue = appearance.skin.value.b;
 const baseline = appearance.iris.value.set("#bc9476");
 appearance.skin.value.setRGB(red/baseline.r, green/baseline.g, blue/baseline.b);
 appearance.iris.value.set(eyes || "#58402e");
 appearance.hair.value.set(hair || "#151515");
 appearance.irisActive.value = Number(Boolean(eyes));
 appearance.hairActive.value = Number(Boolean(hair && hair !== "#151515"));
 appearance.style.value = beardStyles.indexOf(facialHair);
}
