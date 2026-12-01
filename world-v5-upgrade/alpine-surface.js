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
   .replace('#include <common>',`#include <common>
varying vec3 alpinePosition; varying vec3 alpineNormal;
float alpineHash(vec3 p){
 p=fract(p*.3183099+vec3(.11,.31,.53));p*=17.0;
 return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float alpineNoise(vec3 p){
 vec3 a=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(alpineHash(a),alpineHash(a+vec3(1,0,0)),f.x),
                mix(alpineHash(a+vec3(0,1,0)),alpineHash(a+vec3(1,1,0)),f.x),f.y),
            mix(mix(alpineHash(a+vec3(0,0,1)),alpineHash(a+vec3(1,0,1)),f.x),
                mix(alpineHash(a+vec3(0,1,1)),alpineHash(a+vec3(1,1,1)),f.x),f.y),f.z);
}`)
   .replace('#include <map_fragment>',`
vec3 slopeNormal=normalize(alpineNormal);
vec3 weights=pow(abs(slopeNormal),vec3(4.0));
weights/=max(dot(weights,vec3(1.0)),.0001);
vec3 cliff=alpinePosition*vec3(.046,.041,.046);
vec3 granite=texture2D(map,cliff.yz).rgb*weights.x+
 texture2D(map,cliff.xz).rgb*weights.y+texture2D(map,cliff.xy).rgb*weights.z;
float grain=dot(granite,vec3(.299,.587,.114));
float scarp=1.0-abs(slopeNormal.y);
vec3 drift=vec3(alpinePosition.x+alpinePosition.y*.69,alpinePosition.y,alpinePosition.z-alpinePosition.y*.45);
float broad=alpineNoise(drift*vec3(.019,.009,.022));
float layers=alpineNoise(drift*vec3(.093,.022,.079));
float fracture=alpineNoise(alpinePosition*.13);
float textureFissure=smoothstep(.50,.82,layers*.51+fracture*.26+grain*.23);
float forest=(1.0-smoothstep(24.0,78.0,alpinePosition.y+broad*35.0))*
 (1.0-smoothstep(.22,.64,scarp));
float snow=smoothstep(152.0,270.0,alpinePosition.y+(broad-.55)*80.0)*
 (1.0-smoothstep(.28,.95,scarp))*smoothstep(.27,.72,broad*.45+layers*.36+grain*.19);
vec3 slate=vec3(.089,.124,.153)*mix(.44,1.66,grain)*(1.0-textureFissure*.44);
vec3 foothills=vec3(.070,.104,.083)*mix(.68,1.37,grain);
vec3 snowRock=vec3(.53,.63,.73)*mix(.62,1.13,grain);
diffuseColor.rgb=mix(mix(slate,foothills,forest),snowRock,snow);
float sheer=smoothstep(.47,.82,scarp)*(1.0-smoothstep(210.0,295.0,alpinePosition.y));
vec2 strike=vec2(alpinePosition.x+alpinePosition.y*.19,alpinePosition.z-alpinePosition.y*.27);
float columns=alpineNoise(vec3(strike*.244,alpinePosition.y*.014));
float cleavage=alpineNoise(vec3(strike*.78,alpinePosition.y*.038));
float seams=smoothstep(.65,.88,columns*.73+cleavage*.27);
vec3 limestone=mix(vec3(.102,.111,.116),vec3(.265,.202,.139),smoothstep(.27,.78,broad));
limestone*=mix(.52,1.57,grain)*(1.0-seams*.70);
diffuseColor.rgb=mix(diffuseColor.rgb,limestone,sheer*.90);
vec2 groundXZ=alpinePosition.xz;
float eastWoods=smoothstep(650.0,663.0,groundXZ.x)*(1.0-smoothstep(880.0,920.0,groundXZ.x))*
 smoothstep(-1350.0,-1310.0,groundXZ.y)*(1.0-smoothstep(116.0,151.0,groundXZ.y))*
 (1.0-smoothstep(.20,.60,scarp));
if(eastWoods>.001){
 float patches=alpineNoise(vec3(groundXZ*.27,2.5))*.69+alpineNoise(vec3(groundXZ*1.8,4.1))*.31;
 vec3 humus=vec3(.081,.049,.025);
 vec3 grassy=vec3(.100,.171,.048);
 vec3 woodland=mix(humus,grassy,smoothstep(.26,.61,patches))*mix(.65,1.58,grain);
 diffuseColor.rgb=mix(diffuseColor.rgb,woodland,eastWoods);
}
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
 material.customProgramCacheKey=()=> 'zerconda-alpine-surface-v578';
 material.needsUpdate=true;
 return material;
}
