import * as THREE from 'three';
export function styleClair(root){
 root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert();
 const point=new THREE.Vector3();
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(/Claire opacity/i.test(mesh.material?.name)){
   mesh.material=mesh.material.clone();
   mesh.material.color.set('#806047');
  }
  if(!/Claire body/i.test(mesh.material?.name))return;
  mesh.geometry=mesh.geometry.clone();
  const position=mesh.geometry.attributes.position,coords=new Float32Array(position.count*3);
  const transform=inverse.clone().multiply(mesh.matrixWorld);
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(transform);
   coords.set([point.x,point.y,point.z],i*3);
  }
  mesh.geometry.setAttribute('clairFit',new THREE.BufferAttribute(coords,3));
  mesh.material=mesh.material.clone();
  mesh.material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 clairFit; varying vec3 uniformPoint;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nuniformPoint=clairFit;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 uniformPoint;')
    .replace('#include <map_fragment>',`#include <map_fragment>
   float x=abs(uniformPoint.x),y=uniformPoint.y;
   vec3 base=diffuseColor.rgb;
   bool shirt=y>1.02&&y<1.58&&x<.255&&(base.r>base.g*1.55&&base.b>base.g*.78);
   bool chest=y>1.37&&y<1.58&&x<.115&&uniformPoint.z>.045;
   if(shirt||chest){
    float lightness=max(.32,dot(base,vec3(.21,.72,.07)));
    vec3 fabric=vec3(.031,.066,.158)*(.76+.56*lightness);
    if(chest&&abs(x-(1.59-y)*.58)<.026)fabric*=1.48;
    if(chest&&x<.013&&y<1.51)fabric*=.57;
    if(chest&&x<.007&&(abs(y-1.445)<.008||abs(y-1.49)<.007))fabric=vec3(.72,.54,.30);
    if(uniformPoint.x>.07&&uniformPoint.x<.115&&abs(y-1.385)<.005&&uniformPoint.z>.05)fabric=vec3(.62,.45,.31);
    if(chest&&y>1.48&&x<.074&&uniformPoint.z>.06)fabric=vec3(.54,.072,.075);
    diffuseColor.rgb=fabric;
   }`);
  };
  mesh.material.customProgramCacheKey=()=>'airfield-navy-uniform';
 });
}
