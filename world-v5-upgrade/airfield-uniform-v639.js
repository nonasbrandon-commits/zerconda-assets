import * as THREE from 'three';

export function fitAirfieldUniform(root){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),point=new THREE.Vector3();
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const name=mesh.material?.name??'';
  if(/woven skirt/i.test(name)){
   mesh.material=mesh.material.clone();
   mesh.material.color.set('#435576');
   mesh.material.roughness=.83;
  }
  if(!/Claire body/i.test(name))return;
  const geometry=mesh.geometry.clone(),positions=mesh.geometry.attributes.position;
  const coordinates=new Float32Array(positions.count*3);
  const transform=inverse.clone().multiply(mesh.matrixWorld);
  for(let i=0;i<positions.count;i++){
   mesh.getVertexPosition(i,point).applyMatrix4(transform);
   coordinates.set([point.x,point.y,point.z],i*3);
  }
  geometry.setAttribute('uniformRest',new THREE.BufferAttribute(coordinates,3));mesh.geometry=geometry;
  const fabric=mesh.material.clone();mesh.material=fabric;
  fabric.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 uniformRest; varying vec3 uniformPoint;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nuniformPoint=uniformRest;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 uniformPoint;')
    .replace('#include <map_fragment>',`#include <map_fragment>
vec3 base=diffuseColor.rgb;
float y=uniformPoint.y, x=abs(uniformPoint.x);
float luminance=dot(base,vec3(.21,.72,.07));
bool burgundy=base.r>base.g*1.45 && base.b>base.g*.68 && luminance<.32;
bool bodice=y>1.02&&y<1.61&&x<.28;
bool front=uniformPoint.z>.028;
if(bodice&&burgundy){
 vec3 wool=vec3(.031,.055,.104)*(.72+2.6*luminance);
 if(front&&abs(x-.48*(1.61-y))<.022&&y>1.34)wool*=1.65;
 if(front&&uniformPoint.x>.082&&uniformPoint.x<.135&&y>1.394&&y<1.407)wool=vec3(.66,.50,.23);
 diffuseColor.rgb=wool;
}
if(front&&y>1.47&&y<1.575&&x<.094&&abs(uniformPoint.x-(1.53-y)*.87)<.041)
 diffuseColor.rgb=vec3(.29,.036,.062)*(.9+.17*sin(y*580.));
if(y<.46&&base.r>base.b*1.7&&luminance<.25)
 diffuseColor.rgb=vec3(.026,.026,.032)*(.8+2.0*luminance);`);
  };
  fabric.customProgramCacheKey=()=> 'airfield-tailored-navy-uniform-v639';
 });
}
