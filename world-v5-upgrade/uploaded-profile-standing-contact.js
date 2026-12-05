const fittedMaterials=new WeakSet();

// The scan captures the left hand resting against the trousers and shares
// triangles at the contact. A smooth displacement moves the nearby fabric
// with the hand, preserving its closed surface, textures and skin binding.
const gangster=`
vec3 uploadedArmStandingOffset(vec3 p) {
 float left = smoothstep(.013,.092,p.x) * smoothstep(.072,.157,p.z)
   * smoothstep(.674,.784,p.y) * (1.-smoothstep(.944,1.392,p.y));
 float right = smoothstep(.164,.232,-p.x) * smoothstep(.675,.796,p.y)
   * (1.-smoothstep(.902,1.345,p.y));
 vec2 grip=p.xy-vec2(.170,.947);
 const mat2 relax=mat2(.97789,.20911,-.20911,.97789);
 float hand=1.-smoothstep(.952,1.042,p.y);
 vec3 leftShift=vec3(.068,-.018,-.049)+vec3((relax*grip-grip)*hand,0.);
 return left*leftShift + right*vec3(.035,-.010,-.015);
}
`;

// The captured right wrist and adjoining pocket must move together.
const casualConfidence=`
vec3 uploadedArmStandingOffset(vec3 p) {
 float right = smoothstep(.104,.205,-p.x) * smoothstep(.112,.255,p.z)
   * smoothstep(.773,.847,p.y) * (1.-smoothstep(.997,1.327,p.y));
 float left = smoothstep(.167,.237,p.x) * smoothstep(.730,.832,p.y)
   * (1.-smoothstep(1.011,1.353,p.y));
 return right*vec3(-.047,-.023,-.031) + left*vec3(.013,-.014,.014);
}
`;

// Both knit wrists share part of their captured cuff/waist surface. Relax
// each cuff outward a little without pulling fingers off that surface.
const beigeKnit=`
vec3 uploadedArmStandingOffset(vec3 p) {
 float hanging = smoothstep(.166,.239,abs(p.x)) * smoothstep(.778,.864,p.y)
   * (1.-smoothstep(1.025,1.365,p.y));
 return hanging*vec3(sign(p.x)*.030,-.008,.010);
}
`;

const offsets = new Map([
 ["profile-scan-gangster",gangster],
 ["profile-scan-beige-knit",beigeKnit],
 ["profile-scan-casual-confidence",casualConfidence],
]);

const normalAdjustment=`
vec3 uploadedArmStandingNormal(vec3 p,vec3 normal) {
 const float sampleOffset=.001;
 vec3 x=vec3(sampleOffset,0.,0.);
 vec3 y=vec3(0.,sampleOffset,0.);
 vec3 z=vec3(0.,0.,sampleOffset);
 vec3 dx=2.*x+uploadedArmStandingOffset(p+x)-uploadedArmStandingOffset(p-x);
 vec3 dy=2.*y+uploadedArmStandingOffset(p+y)-uploadedArmStandingOffset(p-y);
 vec3 dz=2.*z+uploadedArmStandingOffset(p+z)-uploadedArmStandingOffset(p-z);
 return normalize(cross(dy,dz)*normal.x+cross(dz,dx)*normal.y+cross(dx,dy)*normal.z);
}
`;

/** Keep the original scan and animation intact outside the Profile preview. */
export function fitUploadedProfileStanding(root,modelId) {
 const displacement=offsets.get(modelId);
 if(!displacement)return;
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||!(mesh.name==='Profile_Scan'||mesh.name==='Profile Scan'||mesh.name.startsWith('Uploaded Wardrobe ')))return;
  const material=mesh.material;
  if(!material?.isMeshStandardMaterial||fittedMaterials.has(material))return;
  fittedMaterials.add(material);
  const before=material.onBeforeCompile;
  const cacheKey=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   if(shader.vertexShader.includes("vec3 uploadedArmStandingOffset("))return;
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${displacement}${normalAdjustment}`)
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=uploadedArmStandingNormal(position,objectNormal);')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=uploadedArmStandingOffset(position);');
  };
  material.customProgramCacheKey=()=>`${cacheKey}|${modelId.slice("profile-scan-".length)}-profile-standing`;
  material.needsUpdate=true;
 });
}
