import { BufferAttribute, Matrix4, Quaternion, SkinnedMesh, Vector3, MathUtils } from 'three';
import { clipStarterSurface } from './starter-profile-head.js';
import { fitUploadedShirt, fitUploadedArmSkin } from './uploaded-profile-shirt.js';

export const uploadedWardrobeAsset = './assets/uploaded-wardrobe-templates.glb';

const stateByMesh = new WeakMap();
const sourceStates = new WeakMap();
const donorPieces = {
 pants:'option742_bottom_jeans',
 shorts:'option742_bottom_shorts', shoes:'option742_shoes', skin:'Body',
};
const sides = ['L','R'];
const channels = ['getX','getY','getZ','getW'];
const scanFit = {
 'profile-scan-gangster': { waist:.883, foot:.119, torso:.189, frontDepth:.142, backDepth:.116, chest:1.05, depth:1.19, arm:1.04, leg:1.11, skin:'#be9075', wristL:[-.013,.009,.034], wristR:[-.002,.004,.020] },
 'profile-scan-beige-tee': { waist:.878, foot:.117, brownShoes:true, torso:.256, frontDepth:.206, backDepth:.158, chest:1.26, depth:1.54, arm:1.29, leg:1.27, skin:'#cba48a', wristL:[-.024,.008,.021], wristR:[.003,-.001,-.003] },
 'profile-scan-beige-knit': { waist:.965, foot:.116, brownShoes:true, torso:.192, frontDepth:.141, backDepth:.118, chest:1.06, depth:1.18, arm:1.06, leg:1.13, skin:'#b6886a', wristL:[-.003,-.008,.018], wristR:[.004,-.002,.002], originalSweater:true },
 'profile-scan-casual-confidence': { waist:.920, foot:.125, pocketWrist:'R', torso:.226, frontDepth:.162, backDepth:.149, chest:1.17, depth:1.38, arm:1.19, leg:1.19, skin:'#d3aa95', wristL:[-.015,-.004,.001], wristR:[.018,.012,.047] },
};
const fallbackFit = scanFit['profile-scan-gangster'];
const rigAliases = { Root:'Bip01', pelvis:'Bip01_Pelvis', spine_01:'Bip01_Spine', spine_02:'Bip01_Spine1', spine_03:'Bip01_Spine2', clavicle_l:'Bip01_L_Clavicle', clavicle_r:'Bip01_R_Clavicle', ball_l:'Bip01_L_Toe0', ball_r:'Bip01_R_Toe0' };
const altToe = { L:['Bip01_L_Toe0','ball_l'], R:['Bip01_R_Toe0','ball_r'] };
const vector = new Vector3();
const other = new Vector3();
const matrix = new Matrix4();

function nativeMesh(root) {
 let match;
 root.traverse(object=>{if(object.isSkinnedMesh && object.name==='Profile_Scan') match=object;});
 return match || root.getObjectByName('Profile Scan');
}

function restJoints(mesh) {
 return new Map(mesh.skeleton.bones.map((joint,index)=>[
  joint.name, new Vector3().setFromMatrixPosition(matrix.copy(mesh.skeleton.boneInverses[index]).invert()),
 ]));
}

function sourceJoints(root, mesh) {
 root.updateMatrixWorld(true);
 return new Map(mesh.skeleton.bones.map(joint=>[joint.name,joint.getWorldPosition(new Vector3())]));
}

function limb(rig, side, kind) {
 const get = names=>names.map(name=>rig.get(`Bip01_${side}_${name}`));
 if(kind==='arm') return get(['UpperArm','Forearm','Hand']);
 const [thigh,knee,ankle] = get(['Thigh','Calf','Foot']);
 const toe = altToe[side].map(name=>rig.get(name)).find(Boolean) || ankle.clone().add(new Vector3(0,-.06,.115));
 return [thigh,knee,ankle,toe];
}

function axisFor(start,end) {
 const along=end.clone().sub(start), length=along.length();
 return { start, axis:along.divideScalar(Math.max(length,.001)), length };
}

function makeTransform(source,target,width) {
 const from=axisFor(...source), to=axisFor(...target);
 const rotation=new Quaternion().setFromUnitVectors(from.axis,to.axis);
 const length=to.length/from.length;
 return point=>{
  const delta=point.clone().sub(from.start);
  const distance=delta.dot(from.axis);
  delta.addScaledVector(from.axis,-distance).multiplyScalar(width).applyQuaternion(rotation);
  return delta.add(to.start).addScaledVector(to.axis,distance*length);
 };
}

function jointTypes(source,target,fit) {
 const pairs=new Map();
 const rebind=new Map();
 for(const side of sides) {
  const fromArm=limb(source,side,'arm'), toArm=limb(target,side,'arm');
  const fromLeg=limb(source,side,'leg'), toLeg=limb(target,side,'leg');
  const armWidth=fit.arm;
  pairs.set(`Bip01_${side}_UpperArm`,makeTransform(fromArm.slice(0,2),toArm.slice(0,2),armWidth));
  pairs.set(`Bip01_${side}_Forearm`,makeTransform(fromArm.slice(1,3),toArm.slice(1,3),armWidth));
  pairs.set(`Bip01_${side}_Hand`,makeTransform(fromArm.slice(1,3),toArm.slice(1,3),armWidth));
  pairs.set(`Bip01_${side}_Thigh`,makeTransform(fromLeg.slice(0,2),toLeg.slice(0,2),fit.leg));
  pairs.set(`Bip01_${side}_Calf`,makeTransform(fromLeg.slice(1,3),toLeg.slice(1,3),fit.leg));
  const shoe=makeTransform(fromLeg.slice(2,4),toLeg.slice(2,4),Math.max(1.03,fit.leg*.94));
  pairs.set(`Bip01_${side}_Foot`,shoe);pairs.set(`Bip01_${side}_Toe0`,shoe);
 }
 for(const name of source.keys()) {
  let mapped=rigAliases[name] || name;
  if(!target.has(mapped)) {
   const finger=/(?:index|middle|pinky|ring|thumb)_\d+_([lr])/.exec(name);
   mapped=finger?`Bip01_${finger[1].toUpperCase()}_Hand`:'Bip01_Pelvis';
  }
  rebind.set(name,mapped);
 }
 return {pairs,rebind};
}

function torsoMap(source,destination,fit,piece) {
 const fromNeck=source.get('Bip01_Neck');
 const toNeck=destination.get('Bip01_Neck');
 const fromWaist=source.get('pelvis');
 const toWaist=destination.get('Bip01_Pelvis');
 const shoulders=rig=>rig.get('Bip01_L_UpperArm').distanceTo(rig.get('Bip01_R_UpperArm'));
 const shoulderWidth=shoulders(destination)/shoulders(source);
 const width=shoulderWidth*fit.chest;
 const origin = piece==='tee'?.89:piece==='long'?.915:.94;
 const hem=fit.waist-.021;
 const neck=toNeck.y+.008;
 return point=>{
  const height=(point.y-origin)/(fromNeck.y-origin);
  const torsoBlend=MathUtils.clamp(height,0,1);
  const spineX=MathUtils.lerp(toWaist.x,toNeck.x,torsoBlend);
  const spineZ=MathUtils.lerp(toWaist.z,toNeck.z,torsoBlend);
  const sourceZ=MathUtils.lerp(fromWaist.z,fromNeck.z,torsoBlend);
  // Preserve a proportionate crew neckline on broader torsos.
  const chestWidth=MathUtils.lerp(width,Math.min(width,1.09),MathUtils.smoothstep(height,.79,1.03));
  return new Vector3(point.x*chestWidth+spineX,MathUtils.lerp(hem,neck,height),(point.z-sourceZ)*fit.depth+spineZ);
 };
}

function rgbaData(material) {
 const image=material.map?.image;
 if(!image?.width || typeof document==='undefined') return;
 const canvas=document.createElement('canvas');
 canvas.width=Math.min(image.width,512);canvas.height=Math.min(image.height,512);
 const context=canvas.getContext('2d',{willReadFrequently:true});
 if(!context)return;
 try {
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const {data,width,height}=context.getImageData(0,0,canvas.width,canvas.height);
  return (u,v)=>{
   const x=MathUtils.clamp(Math.floor(u*width),0,width-1), y=MathUtils.clamp(Math.floor(v*height),0,height-1);
   const at=(y*width+x)*4, r=data[at], g=data[at+1], b=data[at+2];
   return {skin:r>42&&r-b>15&&r-g>Math.max(7,(g-b)*.91+3),leather:r>42&&r-g>22&&r-b>27,knit:r>65&&g>44&&r>g&&r-b>18,palm:r>53&&r-g>6&&r-b>14};
  };
 } catch { return undefined; }
}

function distanceAlong(point,seg) {
 other.copy(point).sub(seg.start);
 const t=other.dot(seg.axis);
 const radial=other.addScaledVector(seg.axis,-MathUtils.clamp(t,0,seg.length)).length();
 return {t,radial};
}

// The scanner offsets the visible right hand forward of its bones where the
// fingers rest on the pocket. Test the captured skin surface in mesh space.
function capturedPocketHand(point, sample) {
 if(point.y<.803||point.y>.990||point.z<.201||point.z>.318)return false;
 const rise=MathUtils.smoothstep(point.y,.846,.980);
 const center=MathUtils.lerp(-.168,-.219,rise);
 const outer=Math.abs(point.x-center);
 const spread=MathUtils.lerp(.067,.056,rise);
 if(outer>spread)return false;
 const shadow=point.z>.223&&outer<spread-.012;
 return Boolean(sample?.skin||(shadow&&sample?.palm));
}

function originalCuts(mesh,rig,fit) {
 const {position,skinIndex,skinWeight,uv}=mesh.geometry.attributes;
 const cutByPart={topShort:new Float32Array(position.count),topLong:new Float32Array(position.count),bottom:new Float32Array(position.count),shorts:new Float32Array(position.count),shoes:new Float32Array(position.count)};
 const footwear=sides.map(side=>{
  const [,,ankle,toe]=limb(rig,side,'leg');
  return {ankle,forward:toe.clone().sub(ankle).setY(0).normalize()};
 });
 const arms=sides.map(side=>{
  const [shoulder,elbow,wrist]=limb(rig,side,'arm');
  const fallback=wrist.clone().add(wrist.clone().sub(elbow).normalize().multiplyScalar(.13));
  const palm=rig.get(`Bip01_${side}_Finger2`) || fallback;
  const fittedWrist=wrist.clone().add(new Vector3().fromArray(fit[`wrist${side}`]||[0,0,0]));
  return {side,wrist,upper:axisFor(shoulder,elbow),lower:axisFor(elbow,wrist),hand:axisFor(fittedWrist,palm)};
 });
 const neck=rig.get('Bip01_Neck');
 const skin=rgbaData(mesh.material);
 for(let vertex=0;vertex<position.count;vertex++) {
  const point=vector.fromBufferAttribute(position,vertex);
  const sample=skin?.(uv.getX(vertex),uv.getY(vertex));
  const exposed=sample?.skin;
  let hasNativeArm=false,hasNativeHand=false,keepShortsHand=false;
  for(const arm of arms) {
   const lower=distanceAlong(point,arm.lower), upper=distanceAlong(point,arm.upper), hand=distanceAlong(point,arm.hand);
   let weight=0;
   for(const channel of channels) {
    const name=mesh.skeleton.bones[skinIndex[channel](vertex)]?.name || '';
    if(name.startsWith(`Bip01_${arm.side}_`)&&/(UpperArm|Forearm|Hand|Finger)/.test(name))weight+=skinWeight[channel](vertex);
   }
   const handRegion=hand.radial<.053&&hand.t>.006&&hand.t<arm.hand.length+.064;
   const handSide=Math.abs(point.x)<.074&&hand.radial<.037 ? fit.originalSweater : Math.sign(point.x) === (arm.side==='L'?1:-1);
   const closeToSkin=exposed ?? weight>.62;
   const outer=(point.x-arm.lower.start.x)*(arm.side==='L'?1:-1);
   hasNativeHand ||= handRegion&&handSide&&(closeToSkin||hand.radial<.041&&weight>.48);
   // A captured hand can be fused to a pocket. Keep exposed fingers when
   // the trousers are replaced without carrying fabric attached to them.
   keepShortsHand ||= handRegion&&handSide&&closeToSkin;
   if(fit.originalSweater&&handSide) {
    const cuff=lower.t-arm.lower.length;
    const knitCuff=cuff>-.097&&cuff<.021&&lower.radial<.064&&(sample?.knit||lower.radial<.036);
    const wrist=hand.t>-.018&&hand.t<.061&&hand.radial<.046&&closeToSkin;
    keepShortsHand ||= knitCuff||wrist;
   }
   hasNativeArm ||= !fit.originalSweater&&(
    lower.radial<.080&&lower.t>-.056&&(closeToSkin||outer>.015&&weight>.65) ||
    upper.radial<.082&&upper.t>arm.upper.length*.62&&(closeToSkin||outer>.013&&weight>.61)
   );
  }
  const front=MathUtils.clamp((point.z-neck.z)*.18,-.027,.028);
  const back=neck.z-point.z;
  const neckCut=neck.y-(exposed?.030:-.068)-front+Math.max(0,back-.06)*1.3;
  const neckWidth=(exposed?.088:.063)+Math.max(0,point.y-neck.y)*.38;
  const neckDistance=Math.max(neckCut-point.y,Math.abs(point.x-neck.x)-neckWidth);
  const headDistance=Math.min(neckDistance,neck.y+.115-point.y);
  const top=Math.min(point.y-(fit.waist-.043),headDistance);
  cutByPart.topShort[vertex]=hasNativeHand?-.012:top;
  cutByPart.topLong[vertex]=hasNativeHand?-.012:top;
  cutByPart.bottom[vertex]=hasNativeHand||hasNativeArm?-.012:Math.min(fit.waist+.018-point.y,point.y-(fit.foot-.013));
  if(fit.pocketWrist==='R')keepShortsHand ||= capturedPocketHand(point,sample);
  const [left,right]=footwear;
  const nearLeft=(point.x-left.ankle.x)**2+(point.z-left.ankle.z)**2;
  const nearRight=(point.x-right.ankle.x)**2+(point.z-right.ankle.z)**2;
  const {ankle,forward}=nearLeft<nearRight?left:right;
  const forefoot=other.copy(point).sub(ankle).dot(forward);
  const toeCoverage=.021*MathUtils.smoothstep(forefoot,.024,.085);
  const leatherCoverage=fit.brownShoes&&sample?.leather ? .035 : 0;
  const shoeSeam=ankle.y-.036+Math.max(toeCoverage,leatherCoverage);
  cutByPart.shorts[vertex]=keepShortsHand||hasNativeArm?-.012:Math.min(fit.waist+.018-point.y,point.y-shoeSeam);
  cutByPart.shoes[vertex]=fit.foot-point.y;
 }
 return cutByPart;
}

/** Borrow the original shorts UVs and seams while mapping their waist and
 * fork as one surface, with each leg departing below the crotch. */
function shortsHem(rig) {
 return (rig.get('Bip01_L_Calf').y+rig.get('Bip01_R_Calf').y)*.5+.072;
}

function fitShortShape(point, mapped, source, target, fit) {
 const sourcePelvis=source.get('pelvis');
 const pelvis=target.get('Bip01_Pelvis');
 const relativeX=point.x-sourcePelvis.x;
 const hem=shortsHem(target);

 const height=Math.max(0,(point.y-.619)/(.995-.619));
 const waist=fit.waist+.041;
 const legHeight=1-MathUtils.smoothstep(point.y,.725,.850);
 const split=MathUtils.smoothstep(Math.abs(relativeX),.015,.082);
 const leg=legHeight*split;
 const depth=fit.depth*.80;
 mapped.x=MathUtils.lerp(pelvis.x+relativeX*fit.leg*.96,mapped.x,leg);
 mapped.y=MathUtils.lerp(hem,waist,height);
 mapped.z=MathUtils.lerp(pelvis.z+(point.z-sourcePelvis.z)*depth,mapped.z,leg);
}

function weldClothNormals(geometry) {
 const {position,normal}=geometry.attributes;
 const groups=new Map();
 for(let i=0;i<position.count;i++) {
  const key=[position.getX(i),position.getY(i),position.getZ(i)].map(value=>Math.round(value*20000)).join(',');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(i);
 }
 const combined=new Vector3();
 for(const group of groups.values()) {
  if(group.length<2)continue;
  combined.set(0,0,0);
  for(const i of group)combined.add(vector.fromBufferAttribute(normal,i));
  if(combined.lengthSq()<.00001)continue;
  combined.normalize();
  for(const i of group)normal.setXYZ(i,...combined.toArray());
 }
}


function shoeOpenings(mesh, rig) {
 const {position}=mesh.geometry.attributes;
 const point=new Vector3();
 const offset=new Vector3();
 const percentile=(values,rank)=>values.sort((a,b)=>a-b)[Math.floor((values.length-1)*rank)];
 return new Map(sides.map(side=>{
  const [,,ankle,toe]=limb(rig,side,'leg');
  const forward=toe.clone().sub(ankle).setY(0).normalize();
  const lateral=new Vector3(forward.z,0,-forward.x);
  const width=[],depth=[];
  for(let i=0;i<position.count;i++) {
   point.fromBufferAttribute(position,i);
   if(Math.abs(point.y-ankle.y+.041)>.011)continue;
   offset.copy(point).sub(ankle);
   const across=offset.dot(lateral), along=offset.dot(forward);
   if(Math.abs(across)>.087||along<-.084||along>.061)continue;
   width.push(across);depth.push(along);
  }
  const center=ankle.clone();
  let radiusX=.034, radiusZ=.038;
  if(width.length>10) {
   const loX=percentile(width,.10),hiX=percentile(width,.90);
   const loZ=percentile(depth,.09),hiZ=percentile(depth,.88);
   center.addScaledVector(lateral,(loX+hiX)*.5);
   center.addScaledVector(forward,(loZ+hiZ)*.5+.011);
   radiusX=MathUtils.clamp((hiX-loX)*.29,.024,.039);
   radiusZ=MathUtils.clamp((hiZ-loZ)*.30,.028,.045);
  }
  return [side,{ankle,center,radiusX,radiusZ,cutHeight:ankle.y+.022}];
 }));
}

function alignReplacementSoles(mesh, rig, sideByVertex, positions) {
 const {position}=mesh.geometry.attributes;
 const ankles=sides.map(side=>limb(rig,side,'leg')[2]);
 const soles=sides.map(()=>[]);
 const replacements=sides.map(()=>[]);
 const lowSurface=values=>values.sort((a,b)=>a-b)[Math.floor(values.length*.015)];
 for(let i=0;i<position.count;i++) {
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  if(y>.104)continue;
  const [l,r]=ankles;
  const left=(x-l.x)**2+(z-l.z)**2;
  const right=(x-r.x)**2+(z-r.z)**2;
  soles[left<right?0:1].push(y);
 }
 for(let vertex=0;vertex<sideByVertex.length;vertex++)replacements[sideByVertex[vertex]].push(positions[vertex*3+1]);
 const offsets=soles.map((heights,side)=>{
  if(!heights.length||!replacements[side].length)return 0;
  return MathUtils.clamp(lowSurface(heights)-lowSurface(replacements[side]),-.060,.045);
 });
 for(let vertex=0;vertex<sideByVertex.length;vertex++)positions[vertex*3+1]+=offsets[sideByVertex[vertex]];
}

function insertAnkleCuffs(geometry, openings, targetBones) {
 const {position}=geometry.attributes;
 const indices=Array.from(geometry.index.array);
 const boundary=new Map();
 for(let i=0;i<indices.length;i+=3) {
  const face=indices.slice(i,i+3);
  for(let k=0;k<3;k++) {
   const a=face[k], b=face[(k+1)%3];
   const side=position.getX(a)<0?'R':'L';
   const height=openings.get(side).cutHeight;
   if(Math.abs(position.getY(a)-height)>.0015||Math.abs(position.getY(b)-height)>.0015)continue;
   const key=Math.min(a,b)*position.count+Math.max(a,b);
   if(boundary.has(key))boundary.delete(key);
   else boundary.set(key,[a,b,side]);
  }
 }
 if(!boundary.size)return;
 const originalCount=position.count;
 const added=[];
 const copies=new Map();
 const shaftCenters=new Map(sides.map(side=>[side,new Vector3()]));
 const counts={L:0,R:0};
 for(const [a,b,side] of boundary.values())for(const vertex of [a,b]) {
  shaftCenters.get(side).add(vector.fromBufferAttribute(position,vertex));
  counts[side]++;
 }
 for(const side of sides)shaftCenters.get(side).divideScalar(Math.max(1,counts[side]));
 function rings(vertex,side) {
  if(copies.has(vertex))return copies.get(vertex);
  const source=new Vector3().fromBufferAttribute(position,vertex);
  const opening=openings.get(side);
  const radial=source.clone().sub(shaftCenters.get(side)).setY(0);
  // A small round inner cuff does not follow the toe silhouette of the
  // donor foot. It stays inside the captured shoe even when it turns.
  const limit=Math.min(.026,(opening.radiusX+opening.radiusZ)*.40);
  if(radial.length()>limit)radial.setLength(limit);
  const end=opening.center.clone().add(radial);
  end.y=opening.ankle.y-.053;
  const result=[vertex];
  for(const t of [.23,.52,.80,1]) {
   result.push(originalCount+added.length);
   const shift=MathUtils.smoothstep(t,.03,1.0);
   const point=source.clone().lerp(end,shift);
   point.y=MathUtils.lerp(source.y,end.y,t);
   added.push({vertex,point,side,weight:MathUtils.smoothstep(t,.26,.79)});
  }
  copies.set(vertex,result);
  return result;
 }
 for(const [a,b,side] of boundary.values()) {
  const A=rings(a,side),B=rings(b,side);
  for(let ring=0;ring<A.length-1;ring++)indices.push(B[ring],A[ring],A[ring+1],B[ring],A[ring+1],B[ring+1]);
 }
 for(const [name,attribute] of Object.entries(geometry.attributes)) {
  const {array,itemSize,normalized}=attribute;
  const next=new array.constructor((originalCount+added.length)*itemSize);
  next.set(array);
  for(let i=0;i<added.length;i++) {
   const first=added[i].vertex*itemSize;
   const dest=(originalCount+i)*itemSize;
   next.set(array.subarray(first,first+itemSize),dest);
   if(name==='position')added[i].point.toArray(next,dest);
  }
  geometry.setAttribute(name,new BufferAttribute(next,itemSize,normalized));
 }
 const joints=geometry.attributes.skinIndex.array;
 const weights=geometry.attributes.skinWeight.array;
 for(let i=0;i<added.length;i++) {
  const {side,weight}=added[i];
  blendGarmentWeights(joints,weights,originalCount+i,targetBones.get(`Bip01_${side}_Foot`),weight);
 }
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 weldClothNormals(geometry);
}

function compactLegSurface(geometry) {
 const oldIndex=geometry.index.array;
 const remap=new Int32Array(geometry.attributes.position.count).fill(-1);
 const used=[];
 const index=Array.from(oldIndex,vertex=>{
  if(remap[vertex]<0){remap[vertex]=used.length;used.push(vertex);}
  return remap[vertex];
 });
 for(const [name,attribute] of Object.entries(geometry.attributes)) {
  const {array,itemSize,normalized}=attribute;
  const compact=new array.constructor(used.length*itemSize);
  for(let i=0;i<used.length;i++)for(let slot=0;slot<itemSize;slot++) {
   compact[i*itemSize+slot]=array[used[i]*itemSize+slot];
  }
  geometry.setAttribute(name,new BufferAttribute(compact,itemSize,normalized));
 }
 geometry.setIndex(index);
}

function copiedMaterial(source, piece) {
 const material=source.clone();
 if(piece==='arms'||piece==='legs')return material;
 const diffuse=material.onBeforeCompile;
 // Light Fabric retains grain/creases from the existing atlas when color is changed.
 material.onBeforeCompile = function(shader, renderer) {
  diffuse?.call(this,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
#include <map_fragment>
#ifdef USE_MAP
 float scanFabricLuminance=dot(sampledDiffuseColor.rgb,vec3(.2126,.7152,.0722));
 diffuseColor.rgb=diffuse*(${piece==='shorts'?'.710+.350*pow(scanFabricLuminance,.56)':'.47+.68*pow(scanFabricLuminance,.45)'});
#endif
`);
 };
 material.customProgramCacheKey=()=>`uploaded-wardrobe-${piece}`;
 return material;
}

function blendGarmentWeights(joints, weights, vertex, bone, amount) {
 const current=new Map([[bone,amount]]);
 for(let slot=0;slot<4;slot++) {
  const at=vertex*4+slot;
  const index=joints[at];
  current.set(index,(current.get(index)||0)+weights[at]*(1-amount));
 }
 const kept=[...current].filter(([,weight])=>weight>.00001).sort((a,b)=>b[1]-a[1]).slice(0,4);
 const total=kept.reduce((value,[,weight])=>value+weight,0);
 for(let slot=0;slot<4;slot++) {
  joints[vertex*4+slot]=kept[slot]?.[0]??0;
  weights[vertex*4+slot]=(kept[slot]?.[1]??0)/total;
 }
}

function fitPiece(template, piece, rootMesh, source, target, fit, mapping) {
 const original=template.geometry;
 if(!original.index) return null;
 const { position, skinIndex, skinWeight }=original.attributes;
 let garment=original.clone();
 const positions=new Float32Array(position.count*3), joints=new Uint16Array(position.count*4), weights=new Float32Array(position.count*4);
 const legDistances=piece==='legs'?new Float32Array(position.count):null;
 const openings=legDistances&&shoeOpenings(rootMesh,target);
 const shoeSides=piece==='shoes'?new Uint8Array(position.count):null;

 const torso=torsoMap(source,target,fit,piece);
 const targetBones=new Map(rootMesh.skeleton.bones.map((bone,i)=>[bone.name,i]));
 const pelvisJoint=targetBones.get('Bip01_Pelvis');
 const names=template.skeleton.bones.map(bone=>mapping.rebind.get(bone.name));
 const toWorld=template.matrixWorld;
 const point=new Vector3(), saved=new Vector3(), patched=new Vector3();
 template.skeleton.update();
 for(let i=0;i<position.count;i++) {
  template.getVertexPosition(i,point).applyMatrix4(toWorld);
  const side=point.x<0?'R':'L';
  if(shoeSides)shoeSides[i]=side==='L'?0:1;

  const bodyPoint=torso(point);
  saved.set(0,0,0);
  let sum=0;
  for(const [slot,key] of channels.entries()) {
   const name=names[skinIndex[key](i)] || 'Bip01_Pelvis';
   const amount=skinWeight[key](i);
   if(!amount)continue;
   const transform=mapping.pairs.get(name);
   const forceShoe=piece==='shoes'&&mapping.pairs.get(point.x<0?'Bip01_R_Foot':'Bip01_L_Foot');
   patched.copy(forceShoe?forceShoe(point):transform?transform(point):bodyPoint);
   if(piece==='pants'&&point.y>.81) {
    const pelvisSource=source.get('pelvis'),pelvisTarget=target.get('Bip01_Pelvis');
    saved.addScaledVector(patched,amount*(1-MathUtils.smoothstep(point.y,.816,.922)));
    const transition=MathUtils.smoothstep(point.y,.816,.922);
    patched.set((point.x-pelvisSource.x)*fit.leg*.91+pelvisTarget.x,fit.waist+.018+(point.y-.96)*1.05,(point.z-pelvisSource.z)*fit.depth*.82+pelvisTarget.z);
    saved.addScaledVector(patched,amount*transition);
   }else{
    saved.addScaledVector(patched,amount);
   }
   joints[i*4+slot]=targetBones.get(name) ?? targetBones.get('Bip01_Pelvis');
   weights[i*4+slot]=amount;
   sum+=amount;
  }
  if(sum>.0001)saved.divideScalar(sum);else saved.copy(bodyPoint);
  for(let slot=0;slot<4;slot++) weights[i*4+slot]/=sum||1;
  if(piece==='shorts') {
   fitShortShape(point,saved,source,target,fit);
   const up=MathUtils.smoothstep(point.y,.734,.918);
   blendGarmentWeights(joints,weights,i,pelvisJoint,up);
  }
  if(legDistances) {
   const opening=openings.get(side);
   const upperLeg=saved.y-(shortsHem(target)+.024);
   legDistances[i]=Math.max(upperLeg,opening.cutHeight-saved.y);
  }
  saved.toArray(positions,i*3);
 }
 if(shoeSides)alignReplacementSoles(rootMesh,target,shoeSides,positions);
 garment.setAttribute('position',new BufferAttribute(positions,3));
 garment.setAttribute('skinIndex',new BufferAttribute(joints,4));
 garment.setAttribute('skinWeight',new BufferAttribute(weights,4));
 garment.computeVertexNormals();
 if(piece==='shorts')weldClothNormals(garment);
 if(legDistances) {
  const cutter=cutterInput(garment);
  const clipped=clipStarterSurface(cutter,legDistances,{},1);
  cutter.dispose();
  if(clipped){
   garment.dispose();
   garment=clipped;
   // The Profile stance measures all mesh vertices when it finds the shoe
   // sole. Do not leave unused donor-body feet in the exposed leg mesh.
   insertAnkleCuffs(garment,openings,targetBones);
   compactLegSurface(garment);
  }
 }
 garment.computeBoundingBox();
 garment.computeBoundingSphere();
 const mesh=new SkinnedMesh(garment,copiedMaterial(template.material,piece));
 mesh.name=`Uploaded Wardrobe ${piece}`;
 mesh.userData.uploadedWardrobeSharedTextures=true;
 mesh.visible=false;
 mesh.frustumCulled=false;
 mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.position.copy(rootMesh.position);mesh.quaternion.copy(rootMesh.quaternion);mesh.scale.copy(rootMesh.scale);
 mesh.bind(rootMesh.skeleton,rootMesh.bindMatrix);
 rootMesh.parent.add(mesh);
 return mesh;
}

function cutterInput(geometry) {
 const target=geometry.clone();
 for(const [name,attribute] of Object.entries(geometry.attributes)) {
  if(!attribute.isInterleavedBufferAttribute&&!attribute.normalized)continue;
  const ArrayType=name==='skinIndex'?Uint16Array:Float32Array;
  const data=new ArrayType(attribute.count*attribute.itemSize);
  for(let i=0;i<attribute.count;i++)for(let slot=0;slot<attribute.itemSize;slot++) {
   data[i*attribute.itemSize+slot]=attribute[channels[slot]](i);
  }
  target.setAttribute(name,new BufferAttribute(data,attribute.itemSize));
 }
 return target;
}

function removePocketScraps(geometry, wrist) {
 const {position}=geometry.attributes;
 const indices=geometry.index.array;
 const roots=new Int32Array(position.count).fill(-1);
 const welded=new Map();
 const point=new Vector3();
 function group(vertex) {
  while(roots[vertex]!==vertex){
   roots[vertex]=roots[roots[vertex]];
   vertex=roots[vertex];
  }
  return vertex;
 }
 function join(a,b){roots[group(a)]=group(b);}
 for(const vertex of indices) {
  if(roots[vertex]>=0)continue;
  roots[vertex]=vertex;
  point.fromBufferAttribute(position,vertex);
  const key=[point.x,point.y,point.z].map(value=>Math.round(value*15000)).join(',');
  if(welded.has(key))join(vertex,welded.get(key));
  else welded.set(key,vertex);
 }
 for(let i=0;i<indices.length;i+=3){
  join(indices[i],indices[i+1]);
  join(indices[i+1],indices[i+2]);
 }
 const sizes=new Map();
 for(let i=0;i<indices.length;i+=3) {
  const root=group(indices[i]);
  sizes.set(root,(sizes.get(root)||0)+1);
 }
 const keep=[];
 for(let i=0;i<indices.length;i+=3) {
  const root=group(indices[i]);
  point.fromBufferAttribute(position,indices[i]);
  const fallsNearPocket=point.y<wrist.y+.012&&point.distanceToSquared(wrist)<.151**2;
  if(sizes.get(root)>420||!fallsNearPocket)keep.push(indices[i],indices[i+1],indices[i+2]);
 }
 if(keep.length<indices.length)geometry.setIndex(keep);
}

function donorSource(asset) {
 const root=asset?.scene || asset;
 if(!root)return;
 let state=sourceStates.get(root);
 if(state)return state;
 const meshes=Object.fromEntries(Object.entries(donorPieces).map(([piece,name])=>[piece,root.getObjectByName(name)]));
 if(Object.values(meshes).some(mesh=>!mesh?.isSkinnedMesh))return;
 // The glTF export already contains the store's standing display pose.
 const joints=sourceJoints(root,meshes.skin);
 state={meshes,joints};sourceStates.set(root,state);
 return state;
}

export function prepareUploadedWardrobe(root, donor, model) {
 const mesh=nativeMesh(root);
 if(!mesh?.isSkinnedMesh||!mesh.geometry.index)return false;
 if(stateByMesh.has(mesh))return true;
 const source=donorSource(donor);
 if(!source)return false;
 const fit=scanFit[model] || fallbackFit;
 const joints=restJoints(mesh);
 const state={ original:mesh.geometry, fit, source, joints, pieces:{}, mask:null, cuts:null, cutter:null };
 stateByMesh.set(mesh,state);
 return true;
}

export function setUploadedWardrobe(root, outfit, details={}) {
 const mesh=nativeMesh(root), state=mesh&&stateByMesh.get(mesh);
 if(!state)return false;
 const {top,bottom,shoes}=outfit?.scanOverrides || {};
 const short=outfit?.tee!==false;
 const shorts=!!outfit?.shorts;
 const {fit,source,joints,pieces}=state;
 const options={tee:top&&short,long:top&&!short,pants:bottom&&!shorts,shorts:bottom&&shorts,shoes,arms:top&&short,legs:bottom&&shorts};
 const active=Object.entries(options).filter(([,enabled])=>enabled).map(([piece])=>piece);
 if(active.some(piece=>!pieces[piece])) {
  const mapping=jointTypes(source.joints,joints,fit);
  for(const piece of active) if(!pieces[piece]) {
   pieces[piece]=piece==='tee'||piece==='long'?fitUploadedShirt(mesh,joints,fit,piece==='tee'):
    piece==='arms'?fitUploadedArmSkin(mesh,joints,fit):fitPiece(source.meshes[piece]||source.meshes.skin,piece,mesh,source.joints,joints,fit,mapping);
  }
 }
 const mask=active.join(',');
 if(mask!==state.mask) {
  const previous=mesh.geometry;
  mesh.geometry=state.original;
  if(active.length) {
   state.cuts ||= originalCuts(mesh,joints,fit);
   state.cutter ||= cutterInput(state.original);
   const layers=[top&&state.cuts[short?'topShort':'topLong'],bottom&&state.cuts[shorts?'shorts':'bottom'],shoes&&state.cuts.shoes].filter(Boolean);
   const distances=layers[0].map((_,index)=>Math.max(...layers.map(layer=>layer[index])));
   mesh.geometry=clipStarterSurface(state.cutter,distances,{},1) || state.original;
   if(bottom&&shorts&&fit.pocketWrist&&mesh.geometry!==state.original){
    removePocketScraps(mesh.geometry,joints.get(`Bip01_${fit.pocketWrist}_Hand`));
   }
  }
  if(previous!==state.original&&previous!==mesh.geometry)previous.dispose();
  state.mask=mask;
 }
 for(const [piece,garment] of Object.entries(pieces)) if(garment) {
  garment.visible=!!options[piece];
  const color=piece==='tee'||piece==='long'?outfit.shirt:piece==='pants'||piece==='shorts'?outfit.pants:piece==='shoes'?outfit.shoes:details.skin||fit.skin;
  if(/^#[\da-f]{6}$/i.test(color || ''))garment.material.color.set(color);
  if(piece==='legs')garment.material.color.multiplyScalar(1.65);
 }
 return true;
}

export function disposeUploadedWardrobe(root) {
 const mesh=nativeMesh(root), state=mesh&&stateByMesh.get(mesh);
 if(!state)return;
 if(state.cutter&&state.cutter!==state.original&&state.cutter!==mesh.geometry)state.cutter.dispose();
 if(mesh.geometry!==state.original)state.original.dispose();
 stateByMesh.delete(mesh);
}
