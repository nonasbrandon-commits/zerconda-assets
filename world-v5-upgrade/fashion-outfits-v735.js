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
 const starter=outfit.id==='starter-clothing'&&/Main character original clothing/i.test(mesh.material?.name||'');
 if((!starter&&!WINDOW_OUTFITS.some(look=>look.id===outfit.id))||!mesh.isSkinnedMesh||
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
 const colorKey=[outfit.id,outfit.shirt,outfit.pants,outfit.shoes,outfit.tee,outfit.shorts].join(':');
 mesh.userData.storeMaterials??=new Map();
 if(mesh.userData.storeMaterials.has(colorKey)){
  mesh.material=mesh.userData.storeMaterials.get(colorKey);
  return true;
 }
 const material=base.clone();
 if(starter){
  const sleeves=outfit.tee===false,pants=outfit.shorts===false;
  const top=new THREE.Color(outfit.shirt),bottom=new THREE.Color(outfit.pants),shoe=new THREE.Color(outfit.shoes);
  const customShoes=outfit.shoes.toLowerCase()!=='#ffffff';
  material.onBeforeCompile=shader=>{
   shader.uniforms.starterTop={value:top};
   shader.uniforms.starterBottom={value:bottom};
   shader.uniforms.starterShoes={value:shoe};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 storeClothFrame; varying vec4 starterCloth;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
starterCloth=storeClothFrame;
float sleeve=smoothstep(.13,.67,starterCloth.w);
float leg=smoothstep(.076,.094,starterCloth.y)*(1.-smoothstep(.31,.42,starterCloth.y))*(1.-step(.15,starterCloth.w));
float drape=.82+.18*sin(starterCloth.y*52.+starterCloth.z*35.);
transformed+=normalize(normal)*(${sleeves?'.007*sleeve':'0.'}+${pants?'.022*leg*drape':'0.'});
`);
   // Other material hooks add their own variables to this fragment shader.
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 starterCloth; uniform vec3 starterTop,starterBottom,starterShoes;')
    .replace('#include <map_fragment>',`#include <map_fragment>
{
float y=starterCloth.y;
float arm=starterCloth.w;
float x=abs(starterCloth.x);
float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
float weave=.98+.02*sin(x*1800.)*sin(y*1630.);
float skin=smoothstep(.075,.19,diffuseColor.r-diffuseColor.b);
${sleeves?`
float sleeve=smoothstep(.16,.52,arm)*skin;
float cuff=.84+.16*smoothstep(.48,.74,arm);
diffuseColor.rgb=mix(diffuseColor.rgb,starterTop*(.85+.44*sqrt(luminance))*cuff*weave,sleeve);
`:''}
${pants?`
float trouser=smoothstep(.075,.092,y)*(1.-smoothstep(.34,.40,y))*(1.-smoothstep(.0,.3,arm))*skin;
float seam=1.-.13*exp(-1100.*abs(x-.124));
float drape=.92+.08*sin(x*75.+y*22.);
diffuseColor.rgb=mix(diffuseColor.rgb,starterBottom*(.74+.30*sqrt(luminance))*seam*drape*weave,trouser);
`:''}
${customShoes?`diffuseColor.rgb=mix(diffuseColor.rgb,starterShoes*(.42+.58*sqrt(luminance)),1.-smoothstep(.075,.10,y));`:''}
}
`);
  };
  material.customProgramCacheKey=()=>colorKey;
  mesh.userData.storeMaterials.set(colorKey,material);
  mesh.material=material;
  return true;
 }
 const outfitCut=WINDOW_OUTFITS.find(item=>item.id===outfit.id).cut;
 material.roughness=outfitCut==='jacket'?.48:.83;
 const colors=[outfit.shirt,outfit.pants,outfit.shoes].map(color=>new THREE.Color(color));
 const cut=WINDOW_OUTFITS.findIndex(o=>o.id===outfit.id);
 material.onBeforeCompile=shader=>{
  for(const [i,name] of ['storeTop','storeBottom','storeShoes'].entries())shader.uniforms[name]={value:colors[i]};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 storeClothFrame; varying vec4 storeCloth;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
storeCloth=storeClothFrame;
float garmentY=storeClothFrame.y;
float armMask=smoothstep(.23,.66,storeClothFrame.w);
float sleeve=armMask*smoothstep(.51,.565,garmentY);
float waist=smoothstep(.49,.61,garmentY)*(1.-smoothstep(.76,.83,garmentY));
float leg=smoothstep(.07,.13,garmentY)*(1.-smoothstep(.48,.55,garmentY))*(1.-armMask);
float cut=${cut}.0;
float bulk=cut==2.0 ? .027 : cut==3.0 ? .020 : (cut==0.0||cut==5.0) ? .015 : .004;
float folds=.0018*sin(118.*garmentY+26.*abs(storeClothFrame.x))*max(waist,sleeve);
transformed+=normalize(normal)*(bulk*max(waist,sleeve)+folds+leg*(cut==2.0?.013:cut==4.0?.001:.007));
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 storeCloth; uniform vec3 storeTop,storeBottom,storeShoes;')
   .replace('#include <map_fragment>',`#include <map_fragment>
{
float x=abs(storeCloth.x),y=storeCloth.y,z=storeCloth.z;
float original=max(.0,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
float weave=.94+.06*sin(storeCloth.x*2120.)*sin(y*1750.);
float cut=${cut}.0;
bool arms=storeCloth.w>.24;
bool torso=y>.52&&y<.81&&x<.19&&storeCloth.w>-.22;
vec3 cloth=storeTop;
bool front=z>0.;
if(torso&&front){
 if(cut==0.0||cut==5.0){
  float opening=max(.014,(y-(cut==0.0?.55:.61))*.45);
  if(x<opening)cloth=vec3(.78,.76,.70);
  if(abs(x-opening)<.012)cloth=storeTop*1.65+vec3(.025);
  if(cut==5.0&&abs(y-.675)<.008&&abs(storeCloth.x-.11)<.028)cloth=vec3(.78);
  if(abs(y-.632)<.003&&abs(x-.112)<.025)cloth=storeTop*1.38;
 }
 if(cut==1.0||cut==4.0){
  if(y<(cut==1.0?.60:.584))cloth=vec3(.43,.267,.18);
  if(cut==1.0&&x<max(.0,(y-.67)*.48))cloth=vec3(.43,.267,.18);
  if(cut==1.0&&abs(y-.617-x*.27)<.007)cloth=storeTop*.54;
 }
 if(cut==2.0||cut==3.0){
  float zip=abs(storeCloth.x);
  if(cut==3.0&&zip<.004)cloth=storeTop*.46;
  if(cut==2.0&&abs(x-.034)<.004&&y>.665&&y<.754)cloth=storeTop*.52;
  if(cut==2.0&&y>.55&&y<.606&&x<.115&&abs(y-.55-x*.48)<.007)cloth*=.72;
  if(cut==2.0&&y>.55&&y<.614&&x<.115&&y<.57+x*.34)cloth*=.87;
  if(y>.528&&y<.549)cloth*=.75+.13*cos(storeCloth.x*780.);
 }
}
if((cut==3.0||cut==4.0)&&arms&&abs(z-.025)<.010)cloth=vec3(.73,.75,.76);
if(arms&&y<.665&&y>.53)cloth*=.93+.09*sin(y*290.+x*47.);
if(arms||torso)diffuseColor.rgb=cloth*weave*(.80+.30*original);
if(y<.53&&y>.070&&x<.20&&storeCloth.w<.24&&storeCloth.w>-.22){
 vec3 trousers=storeBottom;
 if(cut<2.0){
  trousers*=.82+.15*sin(9.*y)+.10*cos(210.*storeCloth.x);
  float knee=length(vec2((x-.066)/.038,(y-.27)/.012));
  if(front&&knee<1.22)trousers=mix(trousers,knee<.83?vec3(.42,.25,.17):vec3(.55,.58,.54),.78);
  if(abs(x-.108)<.003)trousers=mix(trousers,vec3(.49,.36,.21),.46);
  if(front&&y>.413&&y<.476)trousers*=.93+.11*sin(420.*y+42.*x);
 }
 if((cut==3.0||cut==4.0)&&x>.093&&x<.106)trousers=vec3(.77,.76,.72);
 if(cut==2.0&&x>.087&&y>.332&&y<.419)trousers*=1.19;
 if(cut==5.0&&front&&abs(x-.064)<.003)trousers*=1.25;
 diffuseColor.rgb=trousers*weave*(.80+.28*original);
}
if(y<.072&&x<.23)diffuseColor.rgb=storeShoes*(.63+.53*original);
}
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
