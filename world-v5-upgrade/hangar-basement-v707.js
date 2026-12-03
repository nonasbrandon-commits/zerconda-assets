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

export function buildHangarBasement(scene,{getPlayer,getCamera,getCanvas}){
 const root=new T.Group();
 root.name='Hangar hidden bookshelf and stairwell';
 root.userData.customInterior=true;
 scene.add(root);
 const neutral=new T.MeshStandardMaterial({color:'#565750',roughness:.92});
 const frame=new T.MeshStandardMaterial({color:'#262522',roughness:.83});
 let seed=72419;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const grain=document.createElement('canvas');grain.width=512;grain.height=384;
 const g=grain.getContext('2d');
 const base=g.createLinearGradient(0,0,0,384);
 base.addColorStop(0,'#70472f');base.addColorStop(.38,'#916044');base.addColorStop(.76,'#50341f');base.addColorStop(1,'#765137');
 g.fillStyle=base;g.fillRect(0,0,512,384);
 for(let i=0;i<2100;i++){
  const y=random()*384,x=random()*512;
  g.strokeStyle=i%3?'rgba(37,18,9,.13)':'rgba(224,175,124,.16)';
  g.lineWidth=.25+random()*1.05;g.beginPath();g.moveTo(x,y);
  g.bezierCurveTo(x+28,y+5*Math.sin(y*.035),x+72,y+5*Math.cos(y*.04),x+110+random()*190,y+random()*2.8);
  g.stroke();
 }
 const map=new T.CanvasTexture(grain);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const wood=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.012,roughness:.56});
 const walnutDark=wood.clone();walnutDark.color.set('#755749');
 const paper=new T.MeshStandardMaterial({color:'#bbaa87',roughness:.91});
 const leather=['#52462f','#5d3025','#343c38','#383140','#705841'].map(color=>new T.MeshStandardMaterial({color,roughness:.83}));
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
 const shelfWidth=3.82;
 box(shelf,'Paneled walnut back',.17,3.11,shelfWidth,-.112,1.555,0,walnutDark);
 for(const [y,d,h] of [[.06,3.94,.12],[.15,3.88,.065],[3.07,3.88,.074],[3.15,4.04,.10],[3.22,4.12,.07]])
  box(shelf,'Stepped walnut moulding',.60,h,d,.045,y,0,wood);
 for(const z of [-1.88,-.94,0,.94,1.88]){
  box(shelf,'Walnut pilaster',.42,2.95,.115,.046,1.59,z,wood);
  for(const flute of [-.034,0,.034])box(shelf,'Pilaster bead',.026,2.76,.013,.268,1.60,z+flute,walnutDark);
  for(const y of [.25,2.98])box(shelf,'Pilaster cap',.48,.057,.155,.06,y,z,wood);
 }
 const lens=new T.MeshBasicMaterial({color:'#ffce8b'});
 const deskArt=new T.TextureLoader().load(new URL('./assets/home-sunset-v464.jpg',import.meta.url).href);
 deskArt.colorSpace=T.SRGBColorSpace;
 let releaseBook;
 for(let bay=0;bay<4;bay++){
  const middle=-1.41+bay*.94;
  for(const y of [.70,1.27,1.84,2.41,2.99]){
   box(shelf,'Walnut shelf board',.42,.053,.83,.04,y,middle,wood);
   if(y>.71){
    box(shelf,'Recessed shelf light',.060,.012,.21,.12,y-.031,middle,lens);
    if(bay%2===0){
     const glow=new T.PointLight(0xffb96c,1.6,1.35,2);
     glow.position.set(.17,y-.117,middle);shelf.add(glow);
    }
   }
  }
  for(const hand of [-1,1]){
   const z=middle+hand*.213;
   box(shelf,'Lower cabinet door rail',.064,.52,.405,.262,.391,z,wood);
   box(shelf,'Inset lower cabinet panel',.041,.412,.302,.303,.391,z,walnutDark);
   box(shelf,'Cabinet pull',.055,.16,.027,.359,.42,z-hand*.13,brass);
  }
  for(let row=0;row<4;row++){
   const y=.735+row*.57;
   if((bay===2&&row===3)||(bay===3&&row===2))continue;
   let z=middle-.36+(bay%2===0?.035:0);
   for(let i=0;i<8;i++){
    const isRelease=bay===1&&row===1&&i===5;
    if(!isRelease&&(i+bay*2+row)%8===0){z+=.072;continue;}
    const width=.068+random()*.025,h=isRelease?.338:.20+random()*.18;
    const x=isRelease?.152:.12+random()*.018;
    const book=box(shelf,isRelease?'Burgundy release book':'Leather-bound volume',.225,h,width,x,y+h/2,z,leather[isRelease?1:(i+bay+row)%leather.length]);
    box(shelf,'Gilt page block',.188,.011,width-.011,x-.005,y+h+.002,z,paper);
    for(const line of [.19,.26,.78,.85])box(shelf,'Gilt spine rule',.008,.008,width*.77,x+.116,y+h*line,z,brass);
    if(isRelease){
     releaseBook=book;
     box(shelf,'Release book spine medallion',.009,.061,width*.73,x+.118,y+h*.57,z,brass);
    }
    z+=width+.007;
   }
  }
 }
 box(shelf,'Brass picture frame',.064,.375,.68,.043,2.69,.47,brass);
 const artwork=new T.Mesh(new T.PlaneGeometry(.608,.307),new T.MeshStandardMaterial({map:deskArt,roughness:.7}));
 artwork.position.set(.078,2.69,.47);artwork.rotation.y=Math.PI/2;shelf.add(artwork);
 const globe=new T.Mesh(new T.SphereGeometry(.15,24,16),brass);
 globe.position.set(.09,2.05,1.41);shelf.add(globe);
 for(const a of [0,Math.PI/2]){
  const ring=new T.Mesh(new T.TorusGeometry(.179,.008,8,36),brass);
  ring.position.copy(globe.position);ring.rotation.y=a;shelf.add(ring);
 }
 box(shelf,'Globe pedestal',.14,.064,.14,.09,1.897,1.41,walnutDark);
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
 const ray=new T.Raycaster();
 function press(clientX,clientY){
  const player=getPlayer(),camera=getCamera(),canvas=getCanvas();
  const world=releaseBook.getWorldPosition(new T.Vector3());
  if(below||player.x<partition+.15||Math.hypot(player.x-world.x,player.z-world.z)>2.45)return false;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return false;
  ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),camera);
  const hit=ray.intersectObject(releaseBook,false)[0];
  if(!hit)return false;
  open=!open;
  return true;
 }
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
  shelf.position.z=centerZ+3.20*slide;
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
 return {root,update,canWalk,press,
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
