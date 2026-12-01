const graniteUrl=new URL('./assets/alpine-granite-v259.webp',import.meta.url).href;

export function applyAlpineSurface(THREE,material){
 if(!material.map){
  material.map=new THREE.TextureLoader().load(graniteUrl);
  material.map.wrapS=material.map.wrapT=THREE.RepeatWrapping;
  material.map.colorSpace=THREE.SRGBColorSpace;
  material.map.anisotropy=8;
 }
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 alpinePosition; varying vec3 alpineNormal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nalpinePosition=(modelMatrix*vec4(position,1.0)).xyz; alpineNormal=normalize(mat3(modelMatrix)*normal);');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 alpinePosition; varying vec3 alpineNormal;')
   .replace('#include <map_fragment>',`
vec3 slopeNormal=normalize(alpineNormal);
vec3 weights=pow(abs(slopeNormal),vec3(4.0));
weights/=max(dot(weights,vec3(1.0)),.0001);
vec3 cliff=alpinePosition*vec3(.031,.023,.031);
vec3 granite=texture2D(map,cliff.yz).rgb*weights.x+
 texture2D(map,cliff.xz).rgb*weights.y+texture2D(map,cliff.xy).rgb*weights.z;
float grain=dot(granite,vec3(.299,.587,.114));
float scarp=1.0-abs(slopeNormal.y);
float folds=sin(alpinePosition.x*.081+alpinePosition.y*.135+sin(alpinePosition.z*.047)*2.0);
float seams=smoothstep(.74,.97,folds);
float snowBreak=sin(alpinePosition.x*.043+sin(alpinePosition.z*.018)*2.1)*16.0+
 sin(alpinePosition.z*.13+alpinePosition.y*.08)*6.0;
float forest=(1.0-smoothstep(27.0,85.0,alpinePosition.y+snowBreak))*
 (1.0-smoothstep(.24,.62,scarp));
float snow=smoothstep(82.0,167.0,alpinePosition.y+snowBreak+grain*20.0)*
 (1.0-smoothstep(.44,.98,scarp))*(.67+.33*max(folds,0.0));
vec3 slate=vec3(.088,.143,.207)*mix(.56,1.58,grain)*(1.0-seams*.27);
vec3 foothills=vec3(.071,.115,.111)*mix(.7,1.3,grain);
vec3 snowRock=vec3(.65,.76,.86)*mix(.62,1.09,grain);
diffuseColor.rgb=mix(mix(slate,foothills,forest),snowRock,snow);
`)
   .replace('#include <fog_fragment>',`
#if defined(USE_FOG) && defined(FOG_EXP2)
 float alpineHaze=.40*(1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.26));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,alpineHaze);
#else
 #include <fog_fragment>
#endif
`);
 };
 material.customProgramCacheKey=()=> 'zerconda-alpine-surface-v565';
 material.needsUpdate=true;
 return material;
}
