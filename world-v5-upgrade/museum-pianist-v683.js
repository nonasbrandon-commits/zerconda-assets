import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const digits=['Thumb','Index','Middle','Ring','Pinky'];
const fingering=[1,2,3,2,4,2,1,3];
const melody=[[76,79,77,76],[74,71,74],[72,76,74,72],[71,67,71],[69,72,74,72],[67,64,67],[69,77,76,74],[71,74,79],[76,79,84,79],[79,76,74],[72,77,81,77],[74,69,72],[71,74,79,77],[76,72,69],[77,76,74,72],[71,74,67],[76,79,77,76],[74,71,67],[72,76,81,79],[76,71,67],[69,72,77,76],[74,69,72],[71,74,77,74],[72]];
const harmony=[[48,55,60,64],[47,55,59,62],[45,52,57,60],[43,50,55,59],[41,48,53,57],[40,48,52,55],[38,45,53,57],[43,50,55,59],[48,55,60,64],[52,55,60,67],[41,48,57,60],[42,48,57,62],[43,50,55,59],[45,52,57,60],[38,45,53,60],[43,50,55,62],[48,55,60,64],[47,50,55,62],[45,52,57,64],[40,47,55,59],[41,48,53,60],[38,45,53,57],[43,50,59,62],[48,55,60,64]];

export function createMuseumPianist(parent,{colliders}){
 const stage=new T.Group();
 stage.name='Museum · resident pianist and grand piano';
 stage.position.set(16.4,1.44,41.7);
 stage.rotation.y=-.56;
 parent.add(stage);
 const blocker={x:stage.position.x,z:stage.position.z+.30,w:3.35,d:4.15};
 colliders.push(blocker);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 let rig=null,loading=false,ready=false,retryAt=0,error=null,lastPlaying=null,lastTime=-1;
 const bench=new T.Group();
 bench.position.z=1.33;
 const cushion=new T.MeshStandardMaterial({color:'#24211e',roughness:.72}),wood=new T.MeshStandardMaterial({color:'#1d1815',roughness:.33});
 function piece(w,h,d,x,y,z,material){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);bench.add(mesh);
 }
 piece(.83,.09,.42,0,.515,0,cushion);
 piece(.81,.075,.40,0,.432,0,wood);
 for(const x of [-.34,.34])for(const z of [-.14,.14])piece(.075,.40,.075,x,.20,z,wood);

 const vector=new T.Vector3(),position=new T.Vector3(),goal=new T.Vector3(),angle=new T.Quaternion(),parentAngle=new T.Quaternion();
 function localPoint(node){
  return stage.worldToLocal(node.getWorldPosition(new T.Vector3()));
 }
 function aim(node,child,target){
  node.getWorldPosition(position);
  child.getWorldPosition(vector).sub(position).normalize();
  goal.copy(target);stage.localToWorld(goal);goal.sub(position).normalize();
  angle.setFromUnitVectors(vector,goal);
  node.parent.getWorldQuaternion(parentAngle);
  node.quaternion.premultiply(parentAngle.clone().invert().multiply(angle).multiply(parentAngle));
  node.updateWorldMatrix(false,true);
 }
 function prepareRig(person){
  const bones=new Map();
  person.traverse(node=>{
   if(node.isBone)bones.set(node.name.replace(/^mixamorig:?/,'').replace(/_\d+$/,''),node);
   if(node.isSkinnedMesh)node.frustumCulled=false;
  });
  const hips=bones.get('Hips');
  if(!hips)throw Error('Pianist rig is missing its hips');
  const performer=new T.Group();
  performer.rotation.y=Math.PI;
  performer.position.set(0,0,1.35);
  performer.add(person);stage.add(performer);
  stage.updateWorldMatrix(true,true);
  performer.position.y+=.555-localPoint(hips).y;
  stage.updateWorldMatrix(true,true);

  const arms=[];
  for(const side of ['Left','Right']){
   const sign=side==='Left'?-1:1;
   const thigh=bones.get(side+'UpLeg'),shin=bones.get(side+'Leg'),foot=bones.get(side+'Foot');
   const toe=bones.get(side+'ToeBase');
   aim(thigh,shin,new T.Vector3(sign*.17,.50,1.035));
   aim(shin,foot,new T.Vector3(sign*.17,.10,1.03));
   if(toe)aim(foot,toe,new T.Vector3(sign*.17,.025,.85));
   const upper=bones.get(side+'Arm'),fore=bones.get(side+'ForeArm'),hand=bones.get(side+'Hand'),finger=bones.get(side+'HandMiddle1');
   const fingers=digits.map(digit=>[1,2,3].map(joint=>bones.get(side+'Hand'+digit+joint)).filter(Boolean)
    .map(bone=>({bone,rest:bone.quaternion.clone()})));
   arms.push({sign,upper,fore,hand,finger,fingers,rest:[upper,fore,hand].map(b=>b.quaternion.clone())});
  }
  return {arms};
 }
 const stageRotation=new T.Quaternion(),fingerRotation=new T.Quaternion(),fingerAxis=new T.Vector3();
 function curl(bone,amount){
  bone.parent.getWorldQuaternion(parentAngle).invert();
  fingerAxis.set(1,0,0).applyQuaternion(stageRotation).applyQuaternion(parentAngle);
  fingerRotation.setFromAxisAngle(fingerAxis,amount);
  bone.quaternion.premultiply(fingerRotation);
  bone.updateWorldMatrix(false,true);
 }
 function pose(time,playing){
  if(!rig||playing===lastPlaying&&(!playing||Math.abs(time-lastTime)<1/32))return;
  lastPlaying=playing;lastTime=time;
  const beat=time/.64,bar=Math.floor(beat/4)%melody.length,part=beat%4;
  stage.getWorldQuaternion(stageRotation);
  for(const {sign,upper,fore,hand,finger,fingers,rest} of rig.arms){
   upper.quaternion.copy(rest[0]);fore.quaternion.copy(rest[1]);hand.quaternion.copy(rest[2]);upper.updateWorldMatrix(true,true);
   const right=sign>0;
   const notes=melody[bar];
   const pulse=right?part%1:part*2%1;
   const pitch=right?notes[Math.min(notes.length-1,Math.floor(part))]:harmony[bar][[0,1,2,3,2,1,2,3][Math.floor(part*2)]];
   const nextPart=part+(right?1:.5);
   const upcoming=right?notes[Math.min(notes.length-1,Math.floor(nextPart))]:harmony[bar][[0,1,2,3,2,1,2,3][Math.floor(nextPart*2)%8]];
   const x=(T.MathUtils.lerp(pitch,upcoming,T.MathUtils.smoothstep(pulse,.55,1))-65)*.022;
   const wrist=new T.Vector3(playing?x:sign*.20,playing?1.008+.031*Math.sin(pulse*Math.PI):1.075,playing?1.025:1.14);
   // Solve the elbow first so palms can reach the keys without stretching.
   const shoulder=localPoint(upper),foreStart=localPoint(fore),handStart=localPoint(hand);
   const a=shoulder.distanceTo(foreStart),b=foreStart.distanceTo(handStart);
   const toward=wrist.clone().sub(shoulder),d=T.MathUtils.clamp(toward.length(),Math.abs(a-b)+.001,a+b-.001);
   toward.normalize();
   const along=(a*a+d*d-b*b)/(2*d),offset=Math.sqrt(Math.max(0,a*a-along*along));
   const pole=new T.Vector3(sign*.54,-1,.23);
   pole.addScaledVector(toward,-pole.dot(toward)).normalize();
   const elbow=shoulder.clone().addScaledVector(toward,along).addScaledVector(pole,offset);
   aim(upper,fore,elbow);
   aim(fore,hand,wrist);
   // keep the hand in line with the forearm (only a slight natural drop) instead of a sharp wrist bend
   if(finger){const along2=wrist.clone().sub(elbow).normalize();aim(hand,finger,wrist.clone().addScaledVector(along2,.18).add(new T.Vector3(0,playing?-.012-.012*Math.sin(pulse*Math.PI):-.01,0)))}
   const note=Math.floor(beat*(right?1:2));
   const lead=fingering[(note+(right?0:3))%fingering.length];
   const strike=playing?Math.sin(pulse*Math.PI)**2:0;
   fingers.forEach((chain,digit)=>{
    const active=digit===lead?1:Math.abs(digit-lead)===1?.20:0;
    const curlDepth=.10+strike*active*.38;
    chain.forEach(({bone,rest},joint)=>{
     bone.quaternion.copy(rest);
     curl(bone,-curlDepth*[.82,1,.66][joint]);
    });
   });
  }
 }

 async function load(){
  loading=true;
  try{
   const [piano,person]=await Promise.all(['museum-grand-piano','museum-pianist'].map(name=>
    loader.loadAsync(new URL('./assets/'+name+'-v540.glb',import.meta.url).href)));
   piano.scene.scale.setScalar(.43);
   piano.scene.position.set(-.118,.897,0);
   stage.add(piano.scene,bench);
   rig=prepareRig(person.scene);
   pose(0,false);
   ready=true;error=null;
  }catch(e){
   stage.clear();error=String(e);retryAt=performance.now()+20000;
  }finally{loading=false;}
 }

 return {
  update(inside,music){
   if(!inside)return;
   if(!ready&&!loading&&performance.now()>=retryAt)void load();
   pose(music.time,music.playing);
  },
  stats:()=>({ready,error})
 };
}
