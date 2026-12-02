import * as T from 'three';
import {walkFrames} from './orchard-farmer-walk-v669.js';

const smooth=(low,high,value)=>T.MathUtils.smoothstep(value,low,high);
const mix=T.MathUtils.lerp;
const restFoot=new T.Vector3(0,-.37,.929).normalize();
const down=new T.Vector3(0,-1,0);

function legSeam(y){
 return -.08+.02*smooth(0,.42,y)+.027*smooth(.42,.61,y)+.023*smooth(.61,.79,y);
}

function createChain(parent,bones,points){
 const [joint,hinge,end]=points.map(point=>new T.Vector3(...point));
 const upper=new T.Bone(),lower=new T.Bone(),tip=new T.Bone();
 upper.position.copy(joint);
 lower.position.copy(hinge).sub(joint);
 tip.position.copy(end).sub(hinge);
 parent.add(upper);upper.add(lower);lower.add(tip);
 const index=bones.length;
 bones.push(upper,lower,tip);
 return {index,upper,lower,tip,hinge,restUpper:lower.position.clone().normalize(),restLower:tip.position.clone().normalize()};
}

function repairWaist(pelvis){
 const layers=[
  {low:.90,high:1.012,color:'#4a493b'},
  {low:1.007,high:1.035,color:'#32271e'},
  {low:1.030,high:1.146,color:'#625b4f'}
 ];
 for(const {low,high,color} of layers){
  const geo=new T.CylinderGeometry(1,1,high-low,28,1,true);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)+(low+high)/2;
   const width=.177+.018*smooth(1.01,1.14,y);
   p.setXYZ(i,p.getX(i)*width-.014,y,p.getZ(i)*.142-.033);
  }
  geo.computeVertexNormals();
  const patch=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.97,side:T.DoubleSide}));
  pelvis.add(patch);
 }
}

export function createOrchardFarmerRig(model,actor){
 const rig=new T.Group();
 rig.name='Orchard farmer walking rig';
 actor.add(rig);
 actor.updateWorldMatrix(true,true);
 const inverse=actor.matrixWorld.clone().invert();
 const pelvis=new T.Bone();
 rig.add(pelvis);
 const bones=[pelvis];
 const legs=[
  [[-.125,.849,-.016],[-.199,.459,.004],[-.239,.132,.009]],
  [[.074,.849,-.038],[.075,.453,-.102],[.071,.132,-.105]]
 ].map(points=>createChain(pelvis,bones,points));
 const arms=[
  [[-.232,1.435,-.071],[-.316,1.217,-.099],[-.253,1.05,-.016]],
  [[.206,1.429,-.076],[.306,1.221,-.102],[.231,1.054,-.026]]
 ].map(points=>createChain(pelvis,bones,points));
 const diffusePixels=new Map();
 function handTone(source,uv,index){
  const image=source.material.map?.image;
  if(!image||!uv)return false;
  if(!diffusePixels.has(image)){
   const canvas=document.createElement('canvas');
   canvas.width=image.width;canvas.height=image.height;
   const context=canvas.getContext('2d',{willReadFrequently:true});
   context.drawImage(image,0,0);
   diffusePixels.set(image,context.getImageData(0,0,image.width,image.height).data);
  }
  const x=Math.max(0,Math.min(image.width-1,Math.floor(uv.getX(index)*image.width)));
  const y=Math.max(0,Math.min(image.height-1,Math.floor(uv.getY(index)*image.height)));
  const offset=(y*image.width+x)*4,data=diffusePixels.get(image);
  return data[offset]-data[offset+1]>18&&data[offset+1]-data[offset+2]>8;
 }
 const skin=new T.Skeleton(bones);
 const soles=[];
 model.traverse(source=>{
  if(!source.isMesh)return;
  const geo=source.geometry.clone();
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,source.matrixWorld));
  const p=geo.attributes.position,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  const heelAndToe=[],armSide=new Int8Array(p.count);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=x<-.016?0:1;
   const arm=arms[side],width=Math.abs(x+.016);
   const hand=y>.912&&y<1.085&&z>-.032&&width>.113&&handTone(source,geo.attributes.uv,i);
   const cuff=y>1.003&&y<1.16&&width>mix(.193,.223,smooth(1.02,1.12,y))&&z>-.137;
   const sleeve=y>=1.10&&width>.219;
   const onArm=hand||cuff||sleeve;
   armSide[i]=onArm?side+1:0;
   const armWeight=(y<1.33?Number(onArm):smooth(.191,.255,width))*(1-smooth(1.40,1.52,y));
   if(armWeight>.001){
    const elbow=smooth(arm.hinge.y-.093,arm.hinge.y+.075,y);
    const wrist=1-smooth(1.009,1.081,y);
    ids.set([0,arm.index,arm.index+1,arm.index+2],i*4);
    weights.set([1-armWeight,armWeight*elbow,armWeight*(1-elbow-wrist),armWeight*wrist],i*4);
   }else{
    const leg=legs[x<legSeam(y)?0:1],body=smooth(.70,.93,y);
    const thigh=(1-body)*smooth(leg.hinge.y-.082,leg.hinge.y+.096,y);
    const boot=(1-body)*(1-smooth(.127,.211,y));
    ids.set([0,leg.index,leg.index+1,leg.index+2],i*4);
    weights.set([body,thigh,Math.max(0,1-body-thigh-boot),boot],i*4);
   }
   if(y<.055)heelAndToe.push(i);
  }
  const index=geo.index,triangles=[];
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   const mixed=armSide[a]!==armSide[b]||armSide[a]!==armSide[c];
   if(mixed&&Math.max(p.getY(a),p.getY(b),p.getY(c))<1.33)continue;
   triangles.push(a,b,c);
  }
  geo.setIndex(triangles);
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,source.material);
  mesh.frustumCulled=false;mesh.receiveShadow=true;
  rig.add(mesh);
  if(heelAndToe.length)soles.push({mesh,indices:Array.from({length:Math.min(40,heelAndToe.length)},(_,i)=>heelAndToe[Math.floor(i*heelAndToe.length/Math.min(40,heelAndToe.length))])});
 });
 actor.updateMatrixWorld(true);
 for(const child of rig.children)if(child.isSkinnedMesh)child.bind(skin);
 repairWaist(pelvis);
 model.removeFromParent();

 let distance=0,blend=0;
 const vectors=Array.from({length:3},()=>new T.Vector3());
 const temp=new T.Vector3(),point=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),tip=new T.Quaternion();
 function aim(chain,a,b,end){
  q1.setFromUnitVectors(chain.restUpper,a);
  q2.setFromUnitVectors(chain.restLower,b);
  chain.upper.quaternion.copy(q1);
  chain.lower.quaternion.copy(q1).invert().multiply(q2);
  if(end)chain.tip.quaternion.copy(q2).invert().multiply(end);
 }
 function update(dt,moved){
  distance+=moved;
  blend=T.MathUtils.damp(blend,T.MathUtils.clamp(moved/(dt||1)/.70,0,1),7,dt);
  const phase=distance/.99*walkFrames.length;
  const frame=Math.floor(phase)%walkFrames.length,next=(frame+1)%walkFrames.length,alpha=phase%1;
  const sample=(side,joint,out)=>out.fromArray(walkFrames[frame][side][joint]).lerp(temp.fromArray(walkFrames[next][side][joint]),alpha);
  pelvis.position.y=0;
  for(let side=0;side<2;side++){
   const sign=side===0?-1:1;
   const a=sample(side,0,vectors[0]),b=sample(side,1,vectors[1]);
   a.set(sign*Math.max(.14,Math.abs(a.x)),a.y,a.z*blend*.78).normalize();
   b.set(sign*.039,b.y,mix(.10,b.z,blend*.8)).normalize();
   aim(arms[side],a,b);
   sample(side,2,a).lerp(down,1-blend*.82);
   sample(side,3,b).lerp(down,1-blend*.82);
   a.x=a.x*.40+sign*.075;b.x=b.x*.40+sign*.035;
   const toe=sample(side,4,vectors[2]).lerp(restFoot,1-blend*.74).normalize();
   tip.setFromUnitVectors(restFoot,toe);
   aim(legs[side],a.normalize(),b.normalize(),tip);
  }
  actor.updateMatrixWorld(true);
  skin.update();
  let bottom=Infinity;
  for(const {mesh,indices} of soles)for(const index of indices)bottom=Math.min(bottom,mesh.getVertexPosition(index,point).y);
  pelvis.position.y=T.MathUtils.clamp(-bottom+.003,-.083,.095);
  actor.updateMatrixWorld(true);
  skin.update();
 }
 update(0,0);
 return {update};
}
