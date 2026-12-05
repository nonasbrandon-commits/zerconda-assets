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
 'profile-scan-beige-tee': { waist:.878, foot:.117, torso:.256, frontDepth:.206, backDepth:.158, chest:1.26, depth:1.54, arm:1.29, leg:1.27, skin:'#cba48a', wristL:[-.024,.008,.021], wristR:[.003,-.001,-.003] },
 'profile-scan-beige-knit': { waist:.965, foot:.116, torso:.192, frontDepth:.141, backDepth:.118, chest:1.06, depth:1.18, arm:1.06, leg:1.13, skin:'#b6886a', wristL:[-.003,-.008,.018], wristR:[.004,-.002,.002], originalSweater:true },
 'profile-scan-casual-confidence': { waist:.920, foot:.125, torso:.226, frontDepth:.162, backDepth:.149, chest:1.17, depth:1.38, arm:1.19, leg:1.19, skin:'#d3aa95', wristL:[-.015,-.004,.001], wristR:[.018,.012,.047] },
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
   return r>42&&r-b>15&&r-g>Math.max(7,(g-b)*.91+3);
  };
 } catch { return undefined; }
}

function distanceAlong(point,seg) {
 other.copy(point).sub(seg.start);
 const t=other.dot(seg.axis);
 const radial=other.addScaledVector(seg.axis,-MathUtils.clamp(t,0,seg.length)).length();
 return {t,radial};
}

function originalCuts(mesh,rig,fit) {
 const {position,skinIndex,skinWeight,uv}=mesh.geometry.attributes;
 const cutByPart={topShort:new Float32Array(position.count),topLong:new Float32Array(position.count),bottom:new Float32Array(position.count),shoes:new Float32Array(position.count)};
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
  const exposed=skin?.(uv.getX(vertex),uv.getY(vertex));
  let hasNativeArm=false,hasNativeHand=false;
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
  cutByPart.shoes[vertex]=fit.foot-point.y;
 }
 return cutByPart;
}

function donorRegion(piece, point, source) {
 return piece==='legs'&&point.y<.675&&point.y>.047;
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
 diffuseColor.rgb=diffuse*(.47+.68*pow(scanFabricLuminance,.45));
#endif
`);
 };
 material.customProgramCacheKey=()=>`uploaded-wardrobe-${piece}`;
 return material;
}

function fitPiece(template, piece, rootMesh, source, target, fit, mapping) {
 const original=template.geometry;
 if(!original.index) return null;
 const { position, skinIndex, skinWeight }=original.attributes;
 const garment=original.clone();
 const positions=new Float32Array(position.count*3), joints=new Uint16Array(position.count*4), weights=new Float32Array(position.count*4);
 const skinPiece=piece==='arms'||piece==='legs';
 const keeps=new Uint8Array(position.count);
 const torso=torsoMap(source,target,fit,piece);
 const targetBones=new Map(rootMesh.skeleton.bones.map((bone,i)=>[bone.name,i]));
 const names=template.skeleton.bones.map(bone=>mapping.rebind.get(bone.name));
 const toWorld=template.matrixWorld;
 const point=new Vector3(), saved=new Vector3(), patched=new Vector3();
 template.skeleton.update();
 for(let i=0;i<position.count;i++) {
  template.getVertexPosition(i,point).applyMatrix4(toWorld);
  keeps[i]=Number(!skinPiece||donorRegion(piece,point,source));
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
   if((piece==='pants'||piece==='shorts')&&point.y>.81) {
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
  saved.toArray(positions,i*3);
 }
 if(skinPiece) {
  const index=[];
  const sourceIndex=original.index.array;
  for(let at=0;at<sourceIndex.length;at+=3) {
   const a=sourceIndex[at],b=sourceIndex[at+1],c=sourceIndex[at+2];
   if(keeps[a]&&keeps[b]&&keeps[c])index.push(a,b,c);
  }
  garment.setIndex(index);
 }
 garment.setAttribute('position',new BufferAttribute(positions,3));
 garment.setAttribute('skinIndex',new BufferAttribute(joints,4));
 garment.setAttribute('skinWeight',new BufferAttribute(weights,4));
 garment.computeVertexNormals();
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
   const layers=[top&&state.cuts[short?'topShort':'topLong'],bottom&&state.cuts.bottom,shoes&&state.cuts.shoes].filter(Boolean);
   const distances=layers[0].map((_,index)=>Math.max(...layers.map(layer=>layer[index])));
   mesh.geometry=clipStarterSurface(state.cutter,distances,{},1) || state.original;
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
