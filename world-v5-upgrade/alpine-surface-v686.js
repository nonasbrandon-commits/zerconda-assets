import {eastTunnel,eastTunnelFloors} from './east-mountain-tunnel-v685.js';
const graniteUrl=new URL('./assets/alpine-granite-v259.webp',import.meta.url).href;

export function applyAlpineSurface(THREE,material){
 if(!material.map){
  material.map=new THREE.TextureLoader().load(graniteUrl);
  material.map.wrapS=material.map.wrapT=THREE.RepeatWrapping;
  material.map.colorSpace=THREE.SRGBColorSpace;
  material.map.anisotropy=8;
 }
 material.onBeforeCompile=shader=>{
  shader.uniforms.eastTunnelFloors={value:eastTunnelFloors};
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 alpinePosition; varying vec3 alpineNormal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nalpinePosition=(modelMatrix*vec4(position,1.0)).xyz; alpineNormal=normalize(mat3(modelMatrix)*normal);');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
varying vec3 alpinePosition; varying vec3 alpineNormal;
uniform vec2 eastTunnelFloors;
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
float tunnelRun=clamp((alpinePosition.x-${eastTunnel.entrance.toFixed(1)})/${(eastTunnel.exit-eastTunnel.entrance).toFixed(1)},0.0,1.0);
float tunnelFloor=mix(eastTunnelFloors.x,eastTunnelFloors.y,tunnelRun);
float tunnelY=alpinePosition.y-tunnelFloor;
float tunnelZ=abs(alpinePosition.z-(${eastTunnel.z.toFixed(2)}));
float tunnelRadius=${eastTunnel.radius.toFixed(1)};
float tunnelSpring=${eastTunnel.spring.toFixed(2)};
if(alpinePosition.x>${(eastTunnel.entrance-.9).toFixed(1)}&&alpinePosition.x<${(eastTunnel.exit+.9).toFixed(1)}&&tunnelY>-.08&&
 tunnelZ<tunnelRadius&&length(vec2(tunnelZ,max(0.0,tunnelY-tunnelSpring)))<tunnelRadius)discard;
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
// The forest follows valleys and lower slopes, with a broken natural tree line.
float height=alpinePosition.y;
float treeline=155.0+(broad-.5)*116.0+(layers-.5)*28.0;
float forest=(1.0-smoothstep(treeline-22.0,treeline+33.0,height))*
 (1.0-smoothstep(.44,.83,scarp));
float drainage=alpineNoise(drift*vec3(.052,.012,.062));
float crown=alpineNoise(vec3(alpinePosition.xz*.43,6.5));
float snowline=193.0+(broad-.50)*95.0;
float snow=smoothstep(snowline-28.0,snowline+65.0,height)*
 (1.0-smoothstep(.38,.91,scarp))*smoothstep(.32,.62,drainage*.64+layers*.26+grain*.10);
vec3 slate=mix(vec3(.078,.115,.158),vec3(.25,.32,.39),grain)*
 (1.0-textureFissure*.40);
vec3 pine=mix(vec3(.023,.057,.039),vec3(.177,.231,.087),
 smoothstep(.20,.73,broad*.48+drainage*.30+crown*.22));
pine*=mix(.77,1.25,grain);
vec3 snowRock=vec3(.79,.87,.94)*mix(.71,1.15,grain);
diffuseColor.rgb=mix(mix(slate,pine,forest),snowRock,snow);
float sheer=smoothstep(.59,.93,scarp)*(1.0-snow);
vec3 exposedRock=mix(vec3(.094,.121,.139),vec3(.236,.207,.157),smoothstep(.25,.80,broad));
diffuseColor.rgb=mix(diffuseColor.rgb,exposedRock*mix(.59,1.36,grain),sheer*.55);
// Light aerial perspective is local to the terrain material.
float distanceHaze=smoothstep(250.0,2600.0,distance(cameraPosition,alpinePosition));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.41,.52),distanceHaze*.36);
vec2 groundXZ=alpinePosition.xz;
float eastWoods=smoothstep(650.0,663.0,groundXZ.x)*(1.0-smoothstep(880.0,920.0,groundXZ.x))*
 smoothstep(-1350.0,-1310.0,groundXZ.y)*(1.0-smoothstep(116.0,151.0,groundXZ.y))*
 (1.0-smoothstep(.20,.60,scarp));
if(eastWoods>.001){
 float patches=alpineNoise(vec3(groundXZ*.27,2.5))*.69+alpineNoise(vec3(groundXZ*1.8,4.1))*.31;
 vec3 humus=vec3(.081,.049,.025);
 vec3 grassy=vec3(.100,.171,.048);
 vec3 woodland=mix(humus,grassy,smoothstep(.26,.61,patches))*mix(.65,1.58,grain);
 float gateWoods=(1.0-smoothstep(846.0,933.0,groundXZ.x))*(1.0-smoothstep(85.0,143.0,abs(groundXZ.y)));
 vec3 gateGrass=mix(vec3(.096,.159,.028),vec3(.172,.289,.062),patches)*mix(.77,1.24,grain);
 woodland=mix(woodland,gateGrass,gateWoods);
 diffuseColor.rgb=mix(diffuseColor.rgb,woodland,eastWoods);
}
float eastFace=smoothstep(897.0,925.0,alpinePosition.x)*(1.0-smoothstep(972.0,1010.0,alpinePosition.x))
 *smoothstep(10.0,24.0,height)*max(1.0-smoothstep(80.0,180.0,abs(alpinePosition.z)),
 smoothstep(-275.0,-224.0,alpinePosition.z)*(1.0-smoothstep(-83.0,-55.0,alpinePosition.z)));
if(eastFace>.001){
 vec3 p=alpinePosition+vec3(.0,.0,height*.28);
 float joints=alpineNoise(p*vec3(.092,.069,.12));
 float beds=.5+.5*sin(height*.77+p.z*.14+4.0*alpineNoise(p*.052));
 float seams=pow(beds,14.0)*smoothstep(.28,.72,joints);
 float veins=alpineNoise(p*vec3(.18,.14,.25));
 vec3 rock=mix(vec3(.17,.163,.147),vec3(.54,.49,.40),smoothstep(.08,.76,grain*.78+veins*.22));
 float northWall=smoothstep(-250.0,-207.0,alpinePosition.z)*(1.0-smoothstep(-86.0,-59.0,alpinePosition.z));
 float ledgeVeins=alpineNoise(vec3(p.x*.17,height*.15,(p.z-height*.43)*.23));
 float clefts=smoothstep(.51,.72,joints*.62+ledgeVeins*.38);
 rock*=1.14-.52*seams-northWall*clefts*.26;
 rock=mix(rock,rock*vec3(1.25,1.16,1.03),northWall*smoothstep(.49,.72,veins)*.50);
 float moss=smoothstep(.51,.75,joints*.61+drainage*.35+.1*(1.0-scarp))*smoothstep(.09,.32,beds);
 rock=mix(rock,mix(vec3(.09,.15,.038),vec3(.21,.26,.071),grain),moss*.88);
 diffuseColor.rgb=mix(diffuseColor.rgb,rock,eastFace*.95);
 totalEmissiveRadiance+=rock*eastFace*.14;
}
#ifdef NORTH_CLIFF_SHELF
 float shelfCracks=smoothstep(.42,.74,alpineNoise(alpinePosition*vec3(.31,.44,.62)));
 vec3 shelfGranite=mix(vec3(.08,.075,.064),vec3(.35,.308,.246),smoothstep(.12,.78,grain));
 diffuseColor.rgb=shelfGranite*mix(1.08,.59,shelfCracks);
 totalEmissiveRadiance*=.28;
#endif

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
 material.customProgramCacheKey=()=> material.defines?.NORTH_CLIFF_SHELF?'zerconda-alpine-shelves-v686':'zerconda-alpine-surface-v686';
 material.needsUpdate=true;
 return applyHillRange(material);
}

// Keep the near-ground surface and reveal the raised terrain across a short distance band.
export function applyHillRange(material){
 const previousCompile=material.onBeforeCompile;
 const previousKey=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,renderer){
  previousCompile.call(this,shader,renderer);
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 hillWorldPosition;')
   .replace('#include <project_vertex>',`hillWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;
#include <project_vertex>`);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 hillWorldPosition;')
   .replace('#include <color_fragment>',`#include <color_fragment>
float hillRange=distance(cameraPosition.xz,hillWorldPosition.xz);
float hillHeight=smoothstep(1.0,12.0,hillWorldPosition.y);
float hillCoverage=1.0-hillHeight*smoothstep(340.0,490.0,hillRange);
if(hillCoverage<.001)discard;
diffuseColor.a*=hillCoverage;`);
 };
 material.transparent=true;
 material.customProgramCacheKey=()=>previousKey+'|hill-range-v663';
 material.needsUpdate=true;
 return material;
}
