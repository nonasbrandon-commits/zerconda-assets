
const styles = [
 "none", "stubble", "heavy-stubble", "mustache", "goatee",
 "mustache-goatee", "full", "medium-beard", "thick-beard",
];

export function starterGroomingStyle(style) {
 return Math.max(0,styles.indexOf(style));
}

// Fit the cheek line to the sideburns, mouth corners, jaw and underside of this head.
const groomShape = `
float starterGroomNeckline(vec3 p) {
 return 1.542+.034*(1.-smoothstep(.021,.103,p.z))+.010*smoothstep(.042,.073,abs(p.x));
}
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x);
 float y=p.y;
 float z=p.z;
 float front=smoothstep(.077,.100,z);
 float philtrum=1.-smoothstep(.001,.006,x);
 float sweep=clamp(x/.032,0.,1.);
 float center=1.6138-.0069*sweep*sweep+.0009*philtrum;
 float thickness=(.0031+.0011*smoothstep(.004,.016,x))
  *(1.-.82*smoothstep(.019,.034,x))*(1.-.24*philtrum);
 float mustache=(1.-smoothstep(thickness-.0009,thickness+.0012,abs(y-center)))
  *(1.-smoothstep(.028,.035,x))*front;

 float chinTop=1.582-.014*smoothstep(.006,.033,x);
 float chin=smoothstep(1.542+.20*x,1.551+.20*x,y)
  *(1.-smoothstep(chinTop-.0035,chinTop+.004,y))
  *(1.-smoothstep(.019,.033,x))*smoothstep(.064,.096,z);
 float soulPatch=(1.-smoothstep(.54,1.05,length(vec2(x/.010,(y-1.586)/.005))))*front*.75;
 float goatee=max(chin,soulPatch);

 float contourWave=.0010*sin(p.x*709.+z*930.)+.00055*sin(z*1540.-p.x*1713.);
 float cheekLine=mix(1.640,1.587,smoothstep(.033,.104,z))+contourWave;
 float neckline=starterGroomNeckline(p);
 float earEdge=mix(.018,.036,smoothstep(1.591,1.638,y));
 float earKeep=1.-smoothstep(.074,.080,x)*(1.-smoothstep(.036,.051,z));
 float jaw=smoothstep(neckline-.002,neckline+.005,y)
  *(1.-smoothstep(cheekLine-.0037,cheekLine+.0047,y))
  *smoothstep(earEdge-.0035,earEdge+.008,z)*earKeep;
 float sideburnSpine=mix(.042,.039,smoothstep(1.626,1.657,y));
 float sideburn=(1.-smoothstep(.006,.014,abs(z-sideburnSpine)))
  *smoothstep(.055,.071,x)*smoothstep(1.613,1.630,y)
  *(1.-smoothstep(1.644,1.667,y))*earKeep;
 float cornerLine=1.6085-.29*abs(x-.029);
 float mouthCorner=smoothstep(.018,.027,x)*(1.-smoothstep(.040,.053,x))
  *smoothstep(1.569,1.582,y)*(1.-smoothstep(cornerLine-.002,cornerLine+.0045,y))*front;
 float lipOpen=length(vec2(x/.029,(y-1.601)/.0072));
 float mouthOpening=smoothstep(.85,1.26,lipOpen);
 return vec3(mustache,goatee,max(max(max(max(jaw,sideburn),mouthCorner),goatee)*mouthOpening,mustache));
}
float groomStyleCoverage(vec3 masks, float style) {
 if(style<.5)return 0.;
 if(style<2.5)return masks.z;
 if(style<3.5)return masks.x;
 if(style<4.5)return masks.y;
 if(style<5.5)return max(masks.x,masks.y);
 return masks.z;
}
`;

const groomTexture = `
vec2 groomHash(vec2 p) {
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.xx+h.yz)*h.zy);
}
vec3 groomFibers(vec3 p, float shortHair) {
 float angle=atan(p.x,p.z+.029);
 vec2 uv=vec2(.095*angle,p.y);
 uv.x+=.0011*sin(70.*angle+uv.y*400.)
       +.0005*sin(143.*angle-uv.y*690.);
 float clump=.5+.24*sin(92.*angle+p.y*474.)+.21*cos(31.*angle-p.y*785.);
 uv*=mix(vec2(1800.,590.),vec2(1930.,2030.),shortHair);
 vec2 cell=floor(uv);
 vec2 local=fract(uv);
 float closest=8.;
 float variation=.5;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 tile=vec2(float(i),float(j));
  vec2 r=groomHash(cell+tile);
  vec2 d=tile+.18+.65*r-local;
  d.x+=(r.x-.5)*d.y*.54;
  float dist=dot(d,d*mix(vec2(1.25,.62),vec2(1.,1.),shortHair));
  if(dist<closest){closest=dist;variation=r.y;}
 }
 float fiber=1.-smoothstep(.075,.295,closest);
 return vec3(fiber,variation,clamp(clump,0.,1.));
}
vec3 groomPigment(vec3 tint, float tintAmount) {
 return mix(vec3(.037,.027,.021),max(vec3(.009,.006,.004),tint*.63),tintAmount);
}
`;

export const starterGroomingDeclarations = groomShape + groomTexture;

export function starterGroomingDeclarationsFor(profile) {
 return profile?profile.shape+groomTexture:starterGroomingDeclarations;
}

export const starterGroomingSkin = `
if (starterBeard>.5 && starterPosition.y<1.668 && starterPosition.z>-.010) {
 float coverage=groomStyleCoverage(groomCoverage(starterPosition),starterBeard);
 if(coverage>.0001){
  bool stubble=starterBeard<2.5;
  vec3 fibers=groomFibers(starterPosition,stubble?1.:.38);
  float density = starterBeard<1.5 ? (.096+.28*fibers.x) :
   starterBeard<2.5 ? (.22+.39*fibers.x) : (.36+.34*fibers.x);
  vec3 tone=groomPigment(starterHair,starterHairActive)*(.62+.35*fibers.y);
  float guard=stubble ? 1. : .89;
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*coverage*guard);
 }
}
`;

const coatByHead=new WeakMap();

export function setStarterGroomingCoat(head, settings, restPosition=head.geometry.attributes.starterRestPosition, lengthScale=1, profile=null) {
 const useCoat=settings.style.value>=3;
 let coat=coatByHead.get(head);
 if(!coat&&useCoat) {
  coat=createCoat(head,settings,restPosition,lengthScale,profile);
  coatByHead.set(head,coat);
 }
 if(coat)coat.visible=useCoat;
}

function createCoat(head,settings,restPosition,lengthScale,profile) {
 // Keep only lower-face triangles. Share the same weights and pose as the skin underneath.
 const geometry=new head.geometry.constructor();
 for(const name of ["position","normal","skinIndex","skinWeight"])
  geometry.setAttribute(name,head.geometry.attributes[name]);
 geometry.setAttribute("starterRestPosition",restPosition);
 const rest=restPosition;
 const indices=head.geometry.index;
 const band=[];
 const covers=vertex=>rest.getY(vertex)>1.538 && rest.getY(vertex)<1.671 && rest.getZ(vertex)>-.012;
 for(let start=0;start<indices.count;start+=3) {
  const a=indices.getX(start),b=indices.getX(start+1),c=indices.getX(start+2);
  if(covers(a)||covers(b)||covers(c))band.push(a,b,c);
 }
 geometry.setIndex(band);

 const material=new head.material.constructor({name:"Textured facial hair",roughness:.74,metalness:0});
 material.onBeforeCompile=shader=>{
  const uniforms=`
varying vec3 groomPosition;
uniform vec3 starterHair;
uniform float starterHairActive;
uniform float starterBeard;`;
  shader.uniforms.starterHair=settings.hair;
  shader.uniforms.starterHairActive=settings.hairActive;
  shader.uniforms.starterBeard=settings.style;
  shader.uniforms.starterBeardScale={value:lengthScale};
  shader.vertexShader=shader.vertexShader
   .replace("#include <common>",`#include <common>
attribute vec3 starterRestPosition;
uniform float starterBeardScale;
${uniforms}
${profile?.shape??groomShape}`)
   .replace("#include <begin_vertex>",`#include <begin_vertex>
groomPosition=starterRestPosition;
vec3 groomZones=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(groomZones,starterBeard);
${profile?.volume??`
float lengthInMeters=starterBeard<3.5?.00075:starterBeard<5.5?.0011:
 starterBeard<6.5?.0030:starterBeard<7.5?.0087:.0165;
float nearChin=(1.-smoothstep(1.557,1.610,groomPosition.y))*smoothstep(.031,.099,groomPosition.z);
float sideburnHeight=smoothstep(1.612,1.646,groomPosition.y)*(1.-smoothstep(.043,.082,groomPosition.z));
float jawVolume=(.53+.61*nearChin)*(1.-.69*sideburnHeight);
// Keep the shell against the skin where the rear beard turns under the jaw.
if(starterBeard>5.5){
 float neckline=starterGroomNeckline(groomPosition);
 float rooted=smoothstep(neckline+.004,neckline+.027,groomPosition.y);
 float rearJaw=1.-smoothstep(.085,.112,groomPosition.z);
 jawVolume*=mix(1.,rooted,rearJaw);
}
float mustacheLength=mix(lengthInMeters,.0009,groomZones.x*.99);
float whiskers=.92+.08*sin(groomPosition.x*1791.+groomPosition.y*935.);
transformed+=normal*starterBeardScale*(.00018+mustacheLength*jawVolume*whiskers*smoothstep(.29,.85,coverage));
`}
`);
  shader.fragmentShader=shader.fragmentShader
   .replace("#include <common>",`#include <common>
${uniforms}
${profile?.shape??groomShape}
${groomTexture}`)
   .replace("#include <color_fragment>",`#include <color_fragment>
${profile?.strands??`
float coverage=groomStyleCoverage(groomCoverage(groomPosition),starterBeard);
vec3 fibers=groomFibers(groomPosition,starterBeard<6.5?.22:0.);
float edge=.26+.34*fibers.y+.20*(1.-fibers.x);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float highlight=.32+.64*fibers.x+.34*fibers.y+.30*fibers.z;
highlight*=mix(1.11,1.,smoothstep(.40,.91,coverage));
diffuseColor.rgb=tone*highlight;
`}
`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
vec3 groomU=dFdx(-vViewPosition),groomV=dFdy(-vViewPosition);
vec3 groomR1=cross(groomV,normal),groomR2=cross(normal,groomU);
float groomDet=dot(groomU,groomR1);
float groomHeight=.000095*fibers.x+.000045*fibers.z;
vec3 groomSlope=sign(groomDet)*(dFdx(groomHeight)*groomR1+dFdy(groomHeight)*groomR2);
normal=normalize(max(abs(groomDet),1e-10)*normal-groomSlope);
`);
 };
 material.customProgramCacheKey=()=>profile?"starter-textured-beard-v1-"+profile.id:"starter-textured-beard-v2";
 const coat=new head.constructor(geometry,material);
 coat.name="Starter fitted facial hair";
 coat.frustumCulled=false;
 coat.receiveShadow=head.receiveShadow;
 coat.position.copy(head.position);
 coat.rotation.copy(head.rotation);
 coat.scale.copy(head.scale);
 head.parent.add(coat);
 coat.updateMatrixWorld(true);
 coat.bind(head.skeleton,head.bindMatrix);
 return coat;
}
