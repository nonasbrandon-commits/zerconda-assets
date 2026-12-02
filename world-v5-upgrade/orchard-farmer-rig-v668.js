import * as T from 'three';

const stride=.76;
const stance=.62;
const smooth=(low,high,value)=>T.MathUtils.smoothstep(value,low,high);

// The scan stands off-center, with one boot behind the other.
function legSeam(y){
 return -.08+.02*smooth(0,.42,y)+.027*smooth(.42,.61,y)+.023*smooth(.61,.79,y);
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
 ].map(points=>{
  const [hip,knee,ankle]=points.map(point=>new T.Vector3(...point));
  const thigh=new T.Bone(),shin=new T.Bone(),boot=new T.Bone();
  thigh.position.copy(hip);
  shin.position.copy(knee).sub(hip);
  boot.position.copy(ankle).sub(knee);
  pelvis.add(thigh);thigh.add(shin);shin.add(boot);
  const index=bones.length;
  bones.push(thigh,shin,boot);
  const upper=knee.clone().sub(hip),lower=ankle.clone().sub(knee);
  const thighLength=upper.length(),shinLength=lower.length();
  const restAxis=ankle.clone().sub(hip).normalize();
  const restBend=upper.clone().addScaledVector(restAxis,-upper.dot(restAxis)).normalize();
  return {hip,ankle,thigh,shin,boot,index,thighLength,shinLength,upper:upper.normalize(),lower:lower.normalize(),restBend};
 });
 const skin=new T.Skeleton(bones);
 model.traverse(source=>{
  if(!source.isMesh)return;
  const geo=source.geometry.clone();
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,source.matrixWorld));
  const p=geo.attributes.position,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),leg=legs[x<legSeam(y)?0:1];
   const body=smooth(.70,.93,y),knee=leg.hip.y+leg.shin.position.y;
   const thigh=(1-body)*smooth(knee-.082,knee+.096,y);
   const boot=(1-body)*(1-smooth(.127,.211,y));
   ids.set([0,leg.index,leg.index+1,leg.index+2],i*4);
   weights.set([body,thigh,Math.max(0,1-body-thigh-boot),boot],i*4);
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,source.material);
  mesh.frustumCulled=false;mesh.receiveShadow=true;
  rig.add(mesh);
 });
 actor.updateMatrixWorld(true);
 for(const child of rig.children)if(child.isSkinnedMesh)child.bind(skin);
 model.removeFromParent();

 let distance=0,blend=0;
 const axis=new T.Vector3(),pole=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3();
 const q1=new T.Quaternion(),q2=new T.Quaternion(),direction=new T.Vector3();
 const tilt=new T.Quaternion(),pitch=new T.Vector3(1,0,0),forwardAxis=new T.Vector3(0,0,1);
 function update(dt,moved){
  distance+=moved;
  blend=T.MathUtils.damp(blend,T.MathUtils.clamp(moved/(dt||1)/.75,0,1),6,dt);
  pelvis.position.y=-blend*(.014+.013*(.5-.5*Math.cos(distance/stride*4*Math.PI)));
  legs.forEach((leg,i)=>{
   const phase=(distance/stride+i*.5)%1;
   const swing=Math.max(0,(phase-stance)/(1-stance));
   const reach=stance*stride*.5;
   const easing=swing*swing*(3-2*swing);
   const tangent=(1-stance)*stride*(2*swing**3-3*swing**2+swing);
   const forward=phase<stance?reach-stride*phase:-reach+2*reach*easing-tangent;
   const lift=.063*Math.sin(Math.PI*swing)**2;
   ankle.copy(leg.ankle);
   ankle.y+=lift*blend-pelvis.position.y;
   ankle.z+=forward*blend;
   axis.subVectors(ankle,leg.hip);
   const length=Math.min(axis.length(),leg.thighLength+leg.shinLength-.0001);
   axis.normalize();
   pole.copy(leg.restBend).lerp(forwardAxis,blend*.55);
   pole.addScaledVector(axis,-pole.dot(axis)).normalize();
   const along=(leg.thighLength**2-leg.shinLength**2+length**2)/(2*length);
   const bend=Math.sqrt(Math.max(0,leg.thighLength**2-along**2));
   knee.copy(leg.hip).addScaledVector(axis,along).addScaledVector(pole,bend);
   ankle.copy(leg.hip).addScaledVector(axis,length);
   q1.setFromUnitVectors(leg.upper,direction.subVectors(knee,leg.hip).normalize());
   q2.setFromUnitVectors(leg.lower,direction.subVectors(ankle,knee).normalize());
   leg.thigh.quaternion.copy(q1);
   leg.shin.quaternion.copy(q1).invert().multiply(q2);
   tilt.setFromAxisAngle(pitch,-.14*Math.sin(swing*2*Math.PI)*blend);
   leg.boot.quaternion.copy(q2).invert().multiply(tilt);
  });
  actor.updateMatrixWorld(true);
  skin.update();
 }
 return {update};
}
