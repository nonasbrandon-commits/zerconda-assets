import { BufferAttribute, MathUtils, Raycaster, Vector3 } from "three";

export function fitOptionFourCrewNeck(root,moveProfileNeckVertices){
 const shirt=root.getObjectByName("option742_top_tee");
 if(shirt?.isSkinnedMesh&&shirt.material?.userData.optionFourSourceBodyTee){
  fitSourceBodyCrewNeck(root,shirt,moveProfileNeckVertices);
  return;
 }
 if(shirt?.material?.userData.optionFourSourceGeometry){
  root.updateMatrixWorld(true);
  fitSourceTeeDrape(root,shirt,moveProfileNeckVertices);
  return;
 }
 if(!shirt?.isSkinnedMesh||shirt.geometry.attributes.position.count!==902||shirt.geometry.hasAttribute("profileCrewRib"))return;
 // The two native collar loops are fitted in bind space to Option 4's scan neck.
 // Displacements are followed by the two angular rib coordinates and band weight.
 const fittedRows=[
  [88,0.008721,-0.0068746,0.0016729,-0.982095,-0.188388,0.78],
  [89,0.0088719,-0.0059012,-0.0003799,-0.999084,0.042785,0.78],
  [90,0.0215227,-0.0109536,-0.0009804,-0.998964,0.045506,1],
  [91,0.0213591,-0.0134204,0.0038749,-0.98394,-0.178501,1],
  [92,0.0056668,-0.0056716,0.0029354,-0.887944,-0.459952,0.78],
  [93,0.0069405,-0.0104631,0.0035796,-0.888755,-0.458382,1],
  [94,-1.45e-05,-0.0030521,-1.45e-05,-0.708441,-0.70577,0.78],
  [95,-0.0017504,-0.003921,-0.0017369,-0.70983,-0.704373,1],
  [96,-0.0,-0.0007559,-0.0,-0.430125,-0.902769,0.78],
  [97,-0.0,0.0018446,-0.0,-0.431264,-0.902226,1],
  [98,-0.0,0.0003544,-0.0,-0.036177,-0.999345,0.78],
  [99,-0.0,0.0046312,-0.0,-0.04047,-0.999181,1],
  [100,0.0,-0.0004512,-0.0,0.369454,-0.929249,0.78],
  [101,0.0,0.0026776,-0.0,0.364551,-0.931183,1],
  [102,-5.9e-05,-0.0026416,6.5e-05,0.671697,-0.740826,0.78],
  [103,0.001139,-0.002704,-0.0012757,0.66601,-0.745943,1],
  [104,-0.0023244,-0.0052916,0.0013469,0.865231,-0.501374,0.78],
  [105,0.0028949,-0.0094479,-0.0016833,0.864482,-0.502664,1],
  [106,-0.0055587,-0.0068686,0.0012688,0.974925,-0.222535,0.78],
  [107,-0.0060553,-0.0134358,0.0013257,0.976863,-0.213867,1],
  [108,-0.0062935,-0.0060728,-0.0001149,0.999833,0.018261,0.78],
  [109,-0.0055397,-0.0113908,-0.0001147,0.999786,0.020698,1],
  [442,0.0053307,-0.0012047,-0.0046695,-0.752213,0.65892,0.78],
  [443,0.0005947,-0.0001292,-0.0012633,-0.425904,0.904768,0.78],
  [444,6.4e-06,0.0002489,-0.0004174,-0.015303,0.999883,0.78],
  [445,-0.001162,-8.47e-05,-0.002652,0.40132,0.915938,0.78],
  [446,-0.0032404,-0.0011662,-0.0028974,0.74546,0.666551,0.78],
  [447,-0.0049094,-0.0026188,-0.0023481,0.902128,0.431468,0.78],
  [448,-0.0034574,-0.0027177,-0.0016737,0.900083,0.435718,1],
  [449,3.34e-05,0.0011185,3.18e-05,0.724126,0.689667,1],
  [450,0.0005214,0.0035556,0.0012043,0.397317,0.917681,1],
  [451,-9.66e-05,0.004372,0.0059992,-0.016099,0.99987,1],
  [452,-0.0024521,0.0034213,0.0051909,-0.427131,0.90419,1],
  [453,0.0050612,0.0009806,-0.0046727,-0.734744,0.678344,1],
  [454,0.007999,-0.002598,-0.0038561,-0.900793,0.43425,0.78],
  [455,0.0137942,-0.0026985,-0.0066971,-0.899583,0.436749,1],
  [456,0.0086197,-0.0042242,-0.0021344,-0.970683,0.240361,0.78],
  [457,0.017097,-0.0067175,-0.0043111,-0.969649,0.244503,1],
  [458,0.0088719,-0.0059012,-0.0003799,-0.999084,0.042785,0.78],
  [459,0.0215227,-0.0109536,-0.0009804,-0.998964,0.045506,1],
  [601,-0.0054572,-0.0043444,-0.001272,0.973894,0.227001,0.78],
  [602,-0.0062935,-0.0060728,-0.0001149,0.999833,0.018261,0.78],
  [603,-0.0055397,-0.0113908,-0.0001147,0.999786,0.020698,1],
  [604,-0.0034667,-0.0069978,-0.0008269,0.972709,0.232029,1]
 ];
 root.updateMatrixWorld(true);
 const sourceShirt=shirt.material.userData.optionFourSourceShirt===true;
 if(sourceShirt)fitSourceTeeDrape(root,shirt,moveProfileNeckVertices);
 moveProfileNeckVertices(shirt,fittedRows);
 const coordinates=new Float32Array(shirt.geometry.attributes.position.count*3);
 for(const [index,,,,u,v,weight] of fittedRows)coordinates.set([u,v,weight],index*3);
 shirt.geometry.setAttribute("profileCrewRib",new BufferAttribute(coordinates,3));

 const material=shirt.material.clone();
 material.roughness=.93;
 if(material.normalMap)material.normalScale.multiplyScalar(sourceShirt?.56:.74);
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace("#include <common>","#include <common>\nattribute vec3 profileCrewRib;\nvarying vec3 vProfileCrewRib;")
   .replace("#include <begin_vertex>","#include <begin_vertex>\nvProfileCrewRib=profileCrewRib;");
  shader.fragmentShader=shader.fragmentShader
   .replace("#include <common>","#include <common>\nvarying vec3 vProfileCrewRib;")
   .replace("#include <map_fragment>",`#include <map_fragment>
#ifdef USE_MAP
vec2 jersey=vMapUv*vec2(2630.0,2570.0);
float grainDetail=1.0-smoothstep(.70,2.4,max(fwidth(jersey.x),fwidth(jersey.y)));
float knit=sin(jersey.x)*sin(jersey.y)*grainDetail;
#else
float knit=0.0;
#endif
float band=smoothstep(.58,.78,vProfileCrewRib.z);
float angle=atan(vProfileCrewRib.x,vProfileCrewRib.y+1e-7);
float phase=angle*152.0;
float ribDetail=1.0-smoothstep(.70,2.55,fwidth(phase));
float rib=cos(phase)*ribDetail;
float bindingShadow=smoothstep(.89,1.0,vProfileCrewRib.z);
diffuseColor.rgb*=${sourceShirt?"vec3(1.)*(1.0+.020*knit)":"vec3(.51,.55,.45)*(1.0+.038*knit)"};
diffuseColor.rgb*=mix(1.0,${sourceShirt?".86+.034*rib-.042*bindingShadow":".72+.16*rib-.10*bindingShadow"},band);
`);
 };
 material.customProgramCacheKey=()=>sourceShirt?"profile-four-source-cotton-crew":"profile-four-fitted-cotton-crew";
 shirt.material=material;
}

function fitSourceBodyCrewNeck(root,shirt,moveProfileNeckVertices){
 if(shirt.geometry.hasAttribute("sourceCrewBand"))return;
 root.updateMatrixWorld(true);
 shirt.skeleton.update();
 const count=shirt.geometry.attributes.position.count;
 const band=new Float32Array(count*2);
 const point=new Vector3();
 const rows=[];
 for(let vertex=0;vertex<count;vertex++){
  shirt.getVertexPosition(vertex,point).applyMatrix4(shirt.matrixWorld);
  const x=Math.abs(point.x);
  const front=MathUtils.smoothstep(point.z,.040,.088);
  const center=1-MathUtils.smoothstep(x,.025,.092);
  const neckline=MathUtils.smoothstep(point.y,1.391,1.465);
  const scoop=front*center*neckline;
  const shoulder=MathUtils.smoothstep(x,.070,.145)*MathUtils.smoothstep(point.y,1.376,1.442);
  const drop=.004*scoop+.003*shoulder;
  // The scan's jersey hangs loosely through the waist. Fade the ease out
  // before the sleeves and hem so their clearance and skin weights stay intact.
  const ease=MathUtils.smoothstep(point.y,.939,1.041)*(1-MathUtils.smoothstep(point.y,1.126,1.263));
  if(drop>.00004||ease>.002)rows.push([vertex,point.x*.043*ease,-drop,(point.z-.021)*.102*ease]);

  const radial=Math.hypot(point.x/.084,(point.z-.014)/.087);
  const rib=(1-MathUtils.smoothstep(radial,.95,1.14))*MathUtils.smoothstep(point.y,1.433,1.465);
  band.set([rib,shoulder],vertex*2);
 }
 if(rows.length)moveProfileNeckVertices(shirt,rows);
 fitSourceNeckOverlap(root,moveProfileNeckVertices);
 shirt.geometry.setAttribute("sourceCrewBand",new BufferAttribute(band,2));
 const material=shirt.material.clone();
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
   .replace("#include <common>","#include <common>\nattribute vec2 sourceCrewBand; varying vec2 vSourceCrewBand;")
   .replace("#include <begin_vertex>","#include <begin_vertex>\nvSourceCrewBand=sourceCrewBand;");
  shader.fragmentShader=shader.fragmentShader
   .replace("#include <common>","#include <common>\nvarying vec2 vSourceCrewBand;")
   .replace("#include <map_fragment>",`#include <map_fragment>
diffuseColor.rgb*=1.0-.08*vSourceCrewBand.x;`)
   .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
normal=normalize(mix(normal,nonPerturbedNormal,.48*vSourceCrewBand.y));`);
 };
 material.customProgramCacheKey=()=>"option-four-source-crew-neck";
 shirt.material=material;
}

// The older fitted collar panels overlap the source head. Ease their upper
// edge into the head so turning the portrait does not expose its cut lip.
function fitSourceNeckOverlap(root,moveProfileNeckVertices){
 const point=new Vector3();
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||!mesh.material?.userData.optionFourExactNeck)return;
  mesh.skeleton.update();
  const patch=[];
  for(let vertex=0;vertex<mesh.geometry.attributes.position.count;vertex++){
   mesh.getVertexPosition(vertex,point).applyMatrix4(mesh.matrixWorld);
   const overlap=MathUtils.smoothstep(point.y,1.461,1.497);
   if(overlap<.001)continue;
   patch.push([vertex,-(point.x-.005)*.073*overlap,0,-(point.z-.025)*.069*overlap]);
  }
  if(patch.length)moveProfileNeckVertices(mesh,patch);
 });
}

// Continue the source's untucked lower drape in the character's upright bind pose.
// The amount fades within the supported sleeve and torso weights.
function fitSourceTeeDrape(root,shirt,moveProfileNeckVertices){
 const position=shirt.geometry.attributes.position;
 const point=new Vector3();
 const rows=[];
 const clothes=["option742_bottom_jeans","option742_bottom_shorts"].map(name=>root.getObjectByName(name)).filter(Boolean);
 const radial=new Vector3();
 const center=new Vector3();
 const outerLayer=new Raycaster();
 const hits=[];
 outerLayer.far=.40;
 for(const item of clothes)item.skeleton.update();
 shirt.skeleton.update();
 for(let vertex=0;vertex<position.count;vertex++){
  shirt.getVertexPosition(vertex,point).applyMatrix4(shirt.matrixWorld);
  const hem=1-MathUtils.smoothstep(point.y,.934,1.055);
  const cuff=MathUtils.smoothstep(Math.abs(point.x),.174,.235)*(1-MathUtils.smoothstep(point.y,1.244,1.333));
  if(hem+cuff<.001)continue;
  const outer=point.x*Math.abs(point.x);
  const uprightHem=.034+.008*MathUtils.smoothstep(point.z,-.075,.12);
  const y=-uprightHem*hem-.0085*cuff;
  let x=point.x*hem*.034+outer*cuff*.035;
  let z=(point.z-.021)*hem*.070;
  if(hem>.02&&clothes.length){
   center.set(0,point.y+y,.021);
   radial.set(point.x+x,0,point.z-.021+z);
   const radius=radial.length();
   outerLayer.set(center,radial.divideScalar(Math.max(radius,1e-5)));
   hits.length=0;
   outerLayer.intersectObjects(clothes,false,hits);
   const underlayer=hits.at(-1)?.distance||0;
   const clearance=.013*MathUtils.smoothstep(hem,.02,.58);
   const extra=Math.max(0,underlayer+clearance-radius);
   x+=radial.x*extra;
   z+=radial.z*extra;
  }
  rows.push([vertex,x,y,z]);
 }
 if(rows.length)moveProfileNeckVertices(shirt,rows);
}
