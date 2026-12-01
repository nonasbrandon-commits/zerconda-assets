const paints=new WeakMap();

export function silverSuvPaint(mesh, root, THREE){
 const original=mesh.material;
 let paint=paints.get(original);
 if(!paint){
  paint=original.clone();
  paint.name='Satin silver metallic body';
  paint.envMapIntensity=1.05;
  const localToSuv=new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  paint.onBeforeCompile=shader=>{
   shader.uniforms.localToSuv={value:localToSuv};
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nuniform mat4 localToSuv; varying vec3 suvPosition;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nsuvPosition=(localToSuv*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 suvPosition;')
    .replace('#include <map_fragment>',`#include <map_fragment>
vec3 sourceColor=diffuseColor.rgb;
float luminance=dot(sourceColor,vec3(.2126,.7152,.0722));
float chroma=max(max(sourceColor.r,sourceColor.g),sourceColor.b)-min(min(sourceColor.r,sourceColor.g),sourceColor.b);
float axleDistance=min(length(suvPosition.yz-vec2(.419,-1.38)),
 length(suvPosition.yz-vec2(.419,1.575)));
float wheelOpening=mix(1.0,smoothstep(.40,.50,axleDistance),smoothstep(.64,.94,abs(suvPosition.x)));
float panel=smoothstep(.38,.57,suvPosition.y)*(1.0-smoothstep(1.16,1.40,suvPosition.y))*wheelOpening;
float paintMask=panel*smoothstep(.010,.056,luminance)*(1.0-smoothstep(.11,.29,chroma));
vec3 silver=mix(vec3(.44,.49,.55),vec3(.84,.87,.90),smoothstep(.024,.45,luminance));
diffuseColor.rgb=mix(sourceColor,silver,paintMask*.94);`)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.42,paintMask);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.31,paintMask);');
  };
  paint.customProgramCacheKey=()=> 'silver-suv-body-v620';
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
  hardware={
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
  const add=(name,parent,x,y,z)=>{
   const mesh=new THREE.Mesh(...hardware[name]);
   mesh.name='Silver SUV '+name;
   mesh.position.set(side*x,y,z);
   mesh.rotation.y=side*Math.PI/2;
   parent.add(mesh);
  };
  add('backing',roll,.045,0,0);
  add('rotor',roll,.058,0,0);
  add('brake',steer,.077,.05,-.168);
  add('spokes',roll,.103,0,0);
  add('highlights',roll,.109,0,0);
 }
}
