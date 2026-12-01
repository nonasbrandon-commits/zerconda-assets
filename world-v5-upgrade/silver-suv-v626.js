const paints=new WeakMap();
let sideReference,endReference;
function loadEndReference(THREE){
 if(endReference)return endReference;
 endReference=new THREE.TextureLoader().load(new URL('./assets/silver-suv-end-reference-v626.webp',import.meta.url).href);
 endReference.colorSpace=THREE.SRGBColorSpace;
 endReference.anisotropy=4;
 return endReference;
}

function loadSideReference(THREE){
 if(sideReference)return sideReference;
 sideReference=new THREE.TextureLoader().load(new URL('./assets/silver-suv-side-reference-v625.webp',import.meta.url).href);
 sideReference.colorSpace=THREE.SRGBColorSpace;
 sideReference.anisotropy=4;
 return sideReference;
}

export function silverSuvPaint(mesh, root, THREE){
 const original=mesh.material;
 let paint=paints.get(original);
 if(!paint){
  paint=original.clone();
  paint.name='Satin silver metallic body';
  paint.envMapIntensity=1.05;
  const localToSuv=new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  const reference=loadSideReference(THREE);
  const ends=loadEndReference(THREE);
  paint.onBeforeCompile=shader=>{
   shader.uniforms.suvEndReference={value:ends};
   shader.uniforms.suvSideReference={value:reference};
   shader.uniforms.localToSuv={value:localToSuv};
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nuniform mat4 localToSuv; varying vec3 suvPosition;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nsuvPosition=(localToSuv*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 suvPosition; uniform sampler2D suvSideReference; uniform sampler2D suvEndReference;')
    .replace('#include <map_fragment>',`#include <map_fragment>
vec3 sourceColor=diffuseColor.rgb;
float luminance=dot(sourceColor,vec3(.2126,.7152,.0722));
float chroma=max(max(sourceColor.r,sourceColor.g),sourceColor.b)-min(min(sourceColor.r,sourceColor.g),sourceColor.b);
float axleDistance=min(length(suvPosition.yz-vec2(.419,-1.38)),
 length(suvPosition.yz-vec2(.419,1.575)));
float wheelOpening=mix(1.0,smoothstep(.40,.50,axleDistance),smoothstep(.64,.94,abs(suvPosition.x)));
float panel=smoothstep(.38,.57,suvPosition.y)*(1.0-smoothstep(1.16,1.40,suvPosition.y))*wheelOpening;
// Preserve the grille and lower black trim while removing baked contrast from the doors.
float front=smoothstep(1.74,2.10,suvPosition.z);
float grille=front*(1.0-smoothstep(.59,.74,abs(suvPosition.x)))*
 (1.0-smoothstep(.91,1.04,suvPosition.y));
float sidePanel=smoothstep(.60,.91,abs(suvPosition.x))*
 (1.0-smoothstep(1.80,2.20,abs(suvPosition.z)));
float neutral=1.0-smoothstep(.085,.22,chroma);
float rearHatch=(1.0-smoothstep(-2.29,-2.05,suvPosition.z))*
 smoothstep(.59,.78,suvPosition.y)*(1.0-smoothstep(1.22,1.36,suvPosition.y));
float paintMask=max(panel*(1.0-grille)*neutral*mix(smoothstep(.012,.08,luminance),1.0,sidePanel),rearHatch*.97);
float shading=smoothstep(.02,.57,luminance)*.32+
 smoothstep(.48,1.14,suvPosition.y)*.68;
vec3 silver=mix(vec3(.39,.43,.48),vec3(.64,.68,.73),shading);
diffuseColor.rgb=mix(sourceColor,silver,paintMask*.98);
float sideU=clamp(suvPosition.z/5.4+.5,.001,.999);
float sideV=clamp(suvPosition.y/2.15,.004,.996)*.5+step(0.0,suvPosition.x)*.5;
vec4 sideDetail=texture2D(suvSideReference,vec2(sideU,sideV));
vec3 facing=abs(normalize(cross(dFdx(suvPosition),dFdy(suvPosition))));
float outward=facing.x;
float sideBlend=smoothstep(.40,.74,outward)*smoothstep(.46,.74,abs(suvPosition.x))*
 smoothstep(.45,.57,axleDistance)*smoothstep(.77,.99,sideDetail.a)*
 smoothstep(.24,.45,suvPosition.y);
diffuseColor.rgb=mix(diffuseColor.rgb,sideDetail.rgb,sideBlend*.98);
bool nose=suvPosition.z>0.0;
float endU=clamp((nose?-suvPosition.x:suvPosition.x)/2.52+.5,.003,.997);
float endV=clamp(suvPosition.y/2.15,.004,.996)*.5+(nose?.5:0.0);
vec4 endDetail=texture2D(suvEndReference,vec2(endU,endV));
float endZone=smoothstep(1.65,nose?2.20:2.16,abs(suvPosition.z));
float endBlend=smoothstep(.31,.72,facing.z)*endZone*
 smoothstep(.76,.99,endDetail.a)*smoothstep(.26,.39,suvPosition.y);
diffuseColor.rgb=mix(diffuseColor.rgb,endDetail.rgb,endBlend*.99);
paintMask=max(paintMask,max(sideBlend*.94,endBlend));`)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.24,paintMask);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.40,paintMask);');
  };
  paint.customProgramCacheKey=()=> 'silver-suv-body-v626';
  paints.set(original,paint);
 }
 mesh.material=paint;
}

let hardware;
export function detailSilverSuvWheels(root, THREE, merge){
 if(!hardware){
  const mounting=new THREE.MeshStandardMaterial({color:'#20242a',metalness:.35,roughness:.44});
  const rotor=new THREE.MeshStandardMaterial({color:'#515860',metalness:.58,roughness:.48});
  const caliper=new THREE.MeshStandardMaterial({color:'#c31b16',emissive:'#380300',roughness:.37});
  const alloy=new THREE.MeshStandardMaterial({color:'#505963',metalness:.58,roughness:.28});
  const face=new THREE.MeshStandardMaterial({color:'#b4bec7',metalness:.65,roughness:.3});
  const cylinder=(radius,depth,segments)=>new THREE.CylinderGeometry(radius,radius,depth,segments).rotateX(Math.PI/2);
  const pieces=[];
  const facePieces=[];
  for(let i=0;i<10;i++){
   const angle=i*Math.PI/5;
   pieces.push(new THREE.BoxGeometry(.025,.196,.032).translate(.015,.168,0).rotateZ(angle));
   facePieces.push(new THREE.BoxGeometry(.009,.184,.005).translate(.025,.172,.018).rotateZ(angle));
  }
  const rim=new THREE.TorusGeometry(.268,.011,6,36);
  const hub=cylinder(.062,.048,18);
  pieces.push(hub);
  facePieces.push(rim);
  const rubber=new THREE.MeshStandardMaterial({color:'#292a2c',roughness:.89});
  const tireProfile=[
   [.27,-.117],[.33,-.126],[.378,-.123],[.400,-.109],[.416,-.078],
   [.419,-.058],[.414,-.043],[.419,-.033],[.419,-.012],[.415,0],
   [.419,.012],[.419,.034],[.414,.044],[.419,.055],[.416,.079],
   [.400,.101],[.378,.117],[.33,.125],[.27,.120],
  ].map(([radius,axial])=>new THREE.Vector2(radius,axial));
  const tire=new THREE.LatheGeometry(tireProfile,48).rotateX(Math.PI/2);
  hardware={
   tire:[tire,rubber],
   backing:[cylinder(.28,.018,36),mounting], rotor:[cylinder(.217,.018,32),rotor],
   brake:[new THREE.BoxGeometry(.077,.144,.035).rotateZ(-.27),caliper],
   spokes:[merge(pieces),alloy], highlights:[merge(facePieces),face],
  };
  [...pieces,...facePieces].forEach(part=>part.dispose());
 }
 for(const steer of root.children){
  if(!steer.userData.vehicleWheelSteer)continue;
  const roll=steer.children.find(node=>node.userData.vehicleWheelRoll);
  if(!roll)continue;
  const side=Math.sign(steer.position.x);
  steer.position.x-=side*.145;
  const add=(name,parent,x,y,z)=>{
   const mesh=new THREE.Mesh(...hardware[name]);
   mesh.name='Silver SUV '+name;
   mesh.position.set(side*x,y*1.1,z*1.1);
   if(name!=='tire')mesh.scale.set(1.1,1.1,1);
   else mesh.scale.z=.92;
   mesh.rotation.y=side*Math.PI/2;
   parent.add(mesh);
  };
  for(const mesh of [...roll.children]){
   if(mesh.name==='Authored tire and rim')mesh.removeFromParent();
  }
  add('tire',roll,0,0,0);
  add('backing',roll,.045,0,0);
  add('rotor',roll,.058,0,0);
  add('brake',steer,.077,.05,-.168);
  add('spokes',roll,.103,0,0);
  add('highlights',roll,.109,0,0);
 }
}
