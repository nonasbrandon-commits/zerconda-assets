import * as T from 'three';

const shaft={west:-269.35,east:-264.83,north:-317.03,south:-314.55};
const room={west:-269.45,east:-244,north:-314.55,south:-304.3};
const top=.16,bottom=-3.12,partition=-264.62,stepCount=18;
const installed=new WeakSet();
const inside=(box,x,z,pad=0)=>x>box.west-pad&&x<box.east+pad&&z>box.north-pad&&z<box.south+pad;

// Cut only the stair opening out of the three surface layers above it.
export function cutHangarStairOpening(material){
 if(!material||installed.has(material))return;
 installed.add(material);
 const previous=material.onBeforeCompile;
 const key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 hangarStairWorld;')
   .replace('#include <project_vertex>','hangarStairWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 hangarStairWorld;')
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if (hangarStairWorld.x > ${shaft.west} && hangarStairWorld.x < ${shaft.east}
    && hangarStairWorld.z > ${shaft.north} && hangarStairWorld.z < ${shaft.south}
    && hangarStairWorld.y > -0.6 && hangarStairWorld.y < 0.19) discard;`);
 };
 material.customProgramCacheKey=()=>key+'|hangar-stair-opening';
 material.needsUpdate=true;
}

export function buildHangarBasement(scene,{getPlayer,register}){
 const root=new T.Group();
 root.name='Hangar hidden bookshelf and stairwell';
 root.userData.customInterior=true;
 scene.add(root);
 const neutral=new T.MeshStandardMaterial({color:'#565750',roughness:.92});
 const frame=new T.MeshStandardMaterial({color:'#262522',roughness:.83});
 const wood=new T.MeshStandardMaterial({color:'#60412e',roughness:.76});
 const brass=new T.MeshStandardMaterial({color:'#a78550',metalness:.36,roughness:.64});
 const stone=new T.MeshStandardMaterial({color:'#555958',roughness:.93});
 const edge=new T.MeshStandardMaterial({color:'#9b8a69',roughness:.92});
 const warm=new T.MeshBasicMaterial({color:'#ffdfa4'});
 const black=new T.MeshStandardMaterial({color:'#1c2122',roughness:.84});
 function box(parent,name,w,h,d,x,y,z,material){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.name=name;mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
 }
 const centerZ=(shaft.north+shaft.south)/2;
 const shelf=new T.Group();
 shelf.name='Sliding bookshelf';
 shelf.position.set(partition,top,centerZ);
 root.add(shelf);
 box(shelf,'Solid bookshelf back',.19,2.88,2.52,-.12,1.44,0,wood);
 for(const z of [-1.22,1.22])box(shelf,'Bookshelf upright',.40,2.88,.09,.06,1.44,z,frame);
 for(const y of [.18,.73,1.28,1.83,2.38,2.82])box(shelf,'Timber bookshelf ledge',.45,.065,2.48,.085,y,0,wood);
 for(let level=0;level<4;level++)for(let i=0;i<11;i++){
  if((i+level*3)%5===0)continue;
  const size=.23+((i*11+level*5)%8)*.024;
  const book=box(shelf,'Bound book',.25,size,.09+((i*3)%4)*.015,.17,.765+level*.55+size*.5,-1.03+i*.194,[black,neutral,brass,frame][(i+level)%4]);
  book.rotation.x=((i%3)-1)*.07;
 }
 for(const [from,to] of [[-318.86,shaft.north],[shaft.south,-310.18]]){
  box(root,'Bookshelf partition',.23,5.7,to-from,partition,2.85+top,(from+to)/2,neutral);
 }
 box(root,'Bookshelf opening header',.23,2.8,shaft.south-shaft.north,partition,4.45,centerZ,neutral);
 for(const z of [shaft.north,shaft.south])box(root,'Opening jamb',.30,2.92,.09,partition,1.62,z,frame);
 // The north panel sits behind the shelf track so the bookcase can roll past it.
 root.children.filter(mesh=>mesh.name==='Bookshelf partition').forEach(mesh=>mesh.position.x-=.40);
 const run=4.16;
 for(let i=0;i<stepCount;i++){
  const east=shaft.east-i*run/stepCount;
  const y=top-(i+1)*(top-bottom)/stepCount;
  const width=i===stepCount-1?east-shaft.west:run/stepCount;
  box(root,'Concrete stair tread',width,.16,shaft.south-shaft.north,east-width/2,y-.08,centerZ,stone);
  box(root,'Stair tread nosing',.047,.025,shaft.south-shaft.north-.10,east-.027,y+.008,centerZ,edge);
 }
 // Retaining walls close the stair shaft, leaving a side exit at the landing.
 box(root,'Stair north retaining wall',4.66,3.44,.18,(shaft.east+shaft.west)/2,-1.48,shaft.north-.09,neutral);
 box(root,'Stair west retaining wall',.18,3.44,2.60,shaft.west-.08,-1.48,centerZ,neutral);
 box(root,'Stair south retaining wall',3.04,3.44,.18,shaft.east-1.52,-1.48,shaft.south+.09,neutral);
 box(root,'Upper stairwell barrier',4.58,1.05,.16,(shaft.east+shaft.west)/2,top+.525,shaft.south+.09,frame);
 box(root,'Stair handrail',4.49,.055,.05,(shaft.east+shaft.west)/2,-.52,shaft.north+.14,brass).rotation.z=Math.atan2(top-bottom,run);
 for(const x of [-268.7,-266.8,-265.1]){
  const lamp=new T.PointLight(0xffcb82,8,4,2);lamp.position.set(x,-.70,shaft.north+.29);root.add(lamp);
 }
 const basement=new T.Group();
 basement.name='Hangar underground room';
 const cx=(room.west+room.east)/2,cz=(room.north+room.south)/2;
 basement.position.set(cx,bottom,cz);root.add(basement);
 const width=room.east-room.west,depth=room.south-room.north;
 box(basement,'Basement floor',width,.22,depth,0,-.11,0,stone);
 box(basement,'Basement ceiling',width,.17,depth,0,3.02,0,frame);
 box(basement,'Basement south wall',width,3.05,.18,0,1.51,depth/2,neutral);
 box(basement,'Basement north wall',width-1.30,3.05,.18,.65,1.51,-depth/2,neutral);
 for(const x of [-width/2,width/2])box(basement,'Basement end wall',.18,3.05,depth,x,1.51,0,neutral);
 box(basement,'Basement stair landing',1.42,.18,.66,-width/2+.71,-.09,-depth/2-.25,stone);
 for(const x of [-8.5,-3,3,8.5])for(const z of [-2.6,2.6]){
  box(basement,'Recessed utility light',1.34,.055,.35,x,2.92,z,warm);
  const lamp=new T.PointLight(0xffe3b3,24,8,2);lamp.position.set(x,2.77,z);basement.add(lamp);
 }
 for(const x of [-9,0,9]){
  box(basement,'Basement storage worktop',2.8,.10,.78,x,.94,depth/2-.55,wood);
  for(const dx of [-1.24,1.24])box(basement,'Worktop end support',.11,.91,.71,x+dx,.46,depth/2-.55,black);
 }
 let open=false,slide=0,below=false;
 const shelfButton=document.createElement('button');
 shelfButton.type='button';
 const label=()=>open?'Close bookshelf':'Slide bookshelf open';
 shelfButton.textContent=label();
 document.body.append(shelfButton);
 const near=()=>{
  const p=getPlayer();
  return !below&&p.x>partition+.22&&Math.hypot(p.x-partition,p.z-centerZ)<2.60;
 };
 shelfButton.onclick=()=>{if(near()){open=!open;shelfButton.textContent=label();}};
 register(shelfButton,{id:'hangar-secret-bookshelf',label,when:near,priority:131,target:()=>({x:partition,y:1.45,z:centerZ})});
 const stepHeight=x=>top-Math.min(stepCount,Math.max(1,Math.floor((shaft.east-x)/run*stepCount)+1))*(top-bottom)/stepCount;
 const inStairs=(x,z)=>inside(shaft,x,z,.03);
 const landing=(x,z)=>x>shaft.west+.20&&x<shaft.west+1.22&&Math.abs(z-shaft.south)<.37;
 const onFloor=(x,z)=>inside(room,x,z,-.25);
 function update(dt){
  const p=getPlayer();
  if(landing(p.x,p.z)&&p.z>=shaft.south-.08)below=true;
  if(below&&p.x>shaft.east+.12&&p.z<shaft.south-.22&&p.z>shaft.north+.22)below=false;
  if(below&&!inside(room,p.x,p.z,.4)&&!inside(shaft,p.x,p.z,.4)&&!landing(p.x,p.z))below=false;
  const target=open?1:0;
  slide+=Math.sign(target-slide)*Math.min(Math.abs(target-slide),Math.min(.12,dt)*1.55);
  shelf.position.z=centerZ-2.60*slide;
 }
 function canWalk(x,z){
  const p=getPlayer();
  if(landing(x,z)&&inStairs(p.x,p.z)&&p.x<shaft.west+1.22)return true;
  if(below){
   if(p.x>shaft.east-.35&&p.x<partition+.55&&Math.abs(p.z-centerZ)<1&&x<partition+.55&&x>shaft.east-.12&&
      z>shaft.north+.24&&z<shaft.south-.24)return true;
   if(onFloor(x,z))return !(z>room.south-1.12&&[-9,0,9].some(dx=>Math.abs(x-cx-dx)<1.62));
   if(landing(x,z))return true;
   if(z>shaft.south-.24&&x>shaft.west+.2&&x<shaft.west+1.22&&p.z>=shaft.south-.24&&z<room.south-.25)return true;
   if(x>shaft.east||z>shaft.south+.12||z<shaft.north+.22||x<shaft.west+.22)return false;
  }
  const inDoor=z>shaft.north+.24&&z<shaft.south-.24;
  if(x<=partition+.27&&x>shaft.west-.45&&z>-319.0&&z<-310.12){
   if(!inDoor)return false;
   if(x<shaft.west+.22)return false;
   // Keep a returning player from being locked behind a closed shelf.
   return slide>.91||inStairs(p.x,p.z);
  }
  return below?false:null;
 }
 return {root,update,canWalk,
  underground(x,z){return below||inStairs(x,z)&&x<shaft.east-.14;},
  heightAt(x,z){
   if(landing(x,z)||below&&z>=shaft.south-.08)return bottom;
   return inStairs(x,z)?stepHeight(x):null;
  },
  clampCamera(camera,p){
   if(inStairs(p.x,p.z)){
    camera.x=T.MathUtils.clamp(camera.x,shaft.west+.24,shaft.east-.10);
    camera.z=T.MathUtils.clamp(camera.z,shaft.north+.23,shaft.south-.23);
    camera.y=Math.max(camera.y,stepHeight(p.x)+1.52);
   }else if(below){
    camera.x=T.MathUtils.clamp(camera.x,room.west+.32,room.east-.32);
    camera.z=T.MathUtils.clamp(camera.z,room.north+.30,room.south-.30);
    camera.y=T.MathUtils.clamp(camera.y,bottom+1.15,bottom+2.77);
   }
  }
 };
}
