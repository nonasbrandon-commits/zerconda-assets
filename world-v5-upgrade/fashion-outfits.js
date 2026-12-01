import * as THREE from 'three';

const styles=[
 ['leather','Leather & Denim','Men','#171b20','#35516b','#efebe3','jacket'],
 ['scarlet','Scarlet & Denim','Women','#a41b26','#35516b','#c08e50','wrap'],
 ['hoodie','Cloud Streetwear','Men','#e0ded8','#212225','#f2efea','hoodie'],
 ['track','Graphite Track Set','Men','#464a50','#464a50','#f0eee9','track'],
 ['studio','Studio Activewear','Women','#181b20','#262a30','#e9ecef','active'],
 ['formal','Midnight Tailoring','Men','#192c4b','#192c4b','#794c2d','formal'],
];
export const WINDOW_OUTFITS=styles.map(([id,name,collection,shirt,pants,shoes,cut])=>({
 id:'window-'+id,name,collection,shirt,pants,shoes,cut,shorts:false,tee:false,
 native:false,hat:'none',glasses:false,bag:'none',accessoryColor:'#bd9858',
}));

// Keep the pattern in the model's rest frame so it follows the skinned mesh.
export function applyWindowOutfit(mesh,outfit){
 if(!WINDOW_OUTFITS.some(look=>look.id===outfit.id)||!mesh.isSkinnedMesh||
  !/body|Main character original clothing/i.test(mesh.material?.name||''))return false;
 let frame=mesh.geometry.getAttribute('storeClothFrame');
 if(!frame){
  const geometry=mesh.geometry.clone();
  const source=geometry.attributes.position,weight=geometry.attributes.skinWeight,index=geometry.attributes.skinIndex;
  let actor=mesh;
  while(actor.parent&&actor.name!=='Textured realistic human')actor=actor.parent;
  mesh.updateWorldMatrix(true,false);
  const transform=actor.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const point=new THREE.Vector3(),bounds=new THREE.Box3(),points=[];
  for(let i=0;i<source.count;i++){
   points.push(point.fromBufferAttribute(source,i).applyMatrix4(transform).clone());
   bounds.expandByPoint(point);
  }
  const center=bounds.getCenter(new THREE.Vector3()),height=bounds.max.y-bounds.min.y;
  if(height<.0001)return false;
  const values=[];
  const components=['getX','getY','getZ','getW'];
  for(let i=0;i<points.length;i++){
   const p=points[i];
   let arm=0,exposed=0;
   for(let j=0;j<4;j++){
    const name=mesh.skeleton.bones[index[components[j]](i)]?.name||'';
    const value=weight[components[j]](i);
    if(/upperarm|forearm|leftarm|rightarm/i.test(name))arm+=value;
    if(/hand|finger|thumb|index|middle|pinky|head|neck/i.test(name))exposed+=value;
   }
   values.push((p.x-center.x)/height,(p.y-bounds.min.y)/height,(p.z-center.z)/height,arm-exposed);
  }
  frame=new THREE.Float32BufferAttribute(values,4);
  geometry.setAttribute('storeClothFrame',frame);
  mesh.geometry=geometry;
 }
 const base=mesh.material;
 const colorKey=[outfit.id,outfit.shirt,outfit.pants,outfit.shoes].join(':');
 mesh.userData.storeMaterials??=new Map();
 if(mesh.userData.storeMaterials.has(colorKey)){
  mesh.material=mesh.userData.storeMaterials.get(colorKey);
  return true;
 }
 const material=base.clone();
 const colors=[outfit.shirt,outfit.pants,outfit.shoes].map(color=>new THREE.Color(color));
 const cut=WINDOW_OUTFITS.findIndex(o=>o.id===outfit.id);
 material.onBeforeCompile=shader=>{
  for(const [i,name] of ['storeTop','storeBottom','storeShoes'].entries())shader.uniforms[name]={value:colors[i]};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 storeClothFrame; varying vec4 storeCloth;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nstoreCloth=storeClothFrame;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 storeCloth; uniform vec3 storeTop,storeBottom,storeShoes;')
   .replace('#include <map_fragment>',`#include <map_fragment>
float x=abs(storeCloth.x),y=storeCloth.y,z=storeCloth.z;
float original=max(.0,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
float weave=.94+.06*sin(storeCloth.x*2120.)*sin(y*1750.);
float cut=${cut}.0;
bool arms=storeCloth.w>.24;
bool torso=y>.52&&y<.81&&x<.19&&storeCloth.w>-.22;
vec3 cloth=storeTop;
if(cut==1.0&&torso&&y<.585)cloth=vec3(.40,.225,.147);
if((cut==0.0||cut==5.0)&&torso&&z>0.&&x<max(.025,(y-.57)*.37))
 cloth=vec3(.78,.76,.69);
if((cut==0.0||cut==5.0)&&torso&&z>0.&&abs(x-max(.025,(y-.57)*.37))<.009)
 cloth*=1.38;
if(cut==2.0&&torso&&z>0.&&abs(x-.033)<.003&&y>.63)cloth*=.51;
if((cut==3.0||cut==4.0)&&arms&&z>0.06)cloth=vec3(.64,.66,.67);
if(arms||torso)diffuseColor.rgb=cloth*weave*(.65+.52*original);
if(y<.53&&y>.070&&x<.20&&storeCloth.w<.24&&storeCloth.w>-.22){
 vec3 denim=storeBottom;
 if(cut<2.0){
  denim*=.84+.22*sin(9.*y)+.14*cos(210.*storeCloth.x);
  if(z>0.&&abs(y-.263)<.009&&abs(x-.065)<.050)denim=mix(denim,vec3(.44,.38,.28),.68);
 }
 if((cut==3.0||cut==4.0)&&x>.092&&x<.106)denim=vec3(.77,.76,.72);
 diffuseColor.rgb=denim*weave*(.67+.47*original);
}
if(y<.072&&x<.23)diffuseColor.rgb=storeShoes*(.63+.53*original);
`);
 };
 material.customProgramCacheKey=()=>colorKey;
 mesh.userData.storeMaterials.set(colorKey,material);
 mesh.material=material;
 return true;
}

export function createWindowCap(outfit){
 if(outfit.native||!['window-hoodie','window-track','window-studio'].includes(outfit.id))return null;
 const cap=new THREE.Group();cap.name='Window collection baseball cap';
 const fabric=new THREE.MeshStandardMaterial({color:'#191b21',roughness:.94});
 const crown=new THREE.Mesh(new THREE.SphereGeometry(.126,20,12,0,Math.PI*2,0,Math.PI/2),fabric);
 crown.scale.set(1,.77,1.08);
 cap.add(crown);
 const brim=new THREE.Mesh(new THREE.SphereGeometry(1,18,10),fabric.clone());
 brim.scale.set(.123,.011,.103);
 brim.position.set(0,-.005,.105);
 cap.add(brim);
 return cap;
}
