const atlasHair = /* glsl */ `
vec2 maleHairUV=vMapUv;
float maleScalpSpan=abs(maleHairUV.x-.500);
// The center hairline, sideburns and full-width back of the m025 atlas.
float maleAtlasHairline=.124+.050*smoothstep(.007,.133,maleScalpSpan)
 +.155*smoothstep(.129,.204,maleScalpSpan)+.095*smoothstep(.265,.371,maleScalpSpan);
float maleScalpArea=1.-smoothstep(maleAtlasHairline-.012,maleAtlasHairline+.023,maleHairUV.y);
float maleDarkHair=(1.-smoothstep(.078,.247,maleHairShade))
 *(1.-smoothstep(.070,.239,maleHairWarmth));
float maleScalpMask=maleScalpArea*maleDarkHair;

// Both brows are on the face island. The eye and mouth islands are lower down.
float maleBrowCurve=maleScalpSpan-.065;
float maleBrowHeight=.245+4.40*maleBrowCurve*maleBrowCurve;
float maleBrowX=smoothstep(.021,.035,maleScalpSpan)*(1.-smoothstep(.100,.117,maleScalpSpan));
float maleBrowArea=maleBrowX*(1.-smoothstep(.0045,.0105,abs(maleHairUV.y-maleBrowHeight)));
float maleBrowMask=maleBrowArea*(1.-smoothstep(.069,.201,maleHairShade))
 *(1.-smoothstep(.130,.315,maleHairWarmth));
`;

const scanBuzz = /* glsl */ `
// The scalp on the scan is behind the forehead and follows the original fade
// above the ears. The iris, ear folds and forehead are outside the pigment area.
float maleBuzzHeight=1.606+.060*smoothstep(.021,.114,fittedPosition.z)
 +.021*smoothstep(.093,.131,fittedPosition.z);
float maleBuzzArea=smoothstep(maleBuzzHeight-.018,maleBuzzHeight+.014,fittedPosition.y);
float maleBuzzPigment=(1.-smoothstep(.044,.171,maleHairShade))
 *(1.-smoothstep(.066,.184,maleHairWarmth));
float maleScalpMask=maleBuzzArea*maleBuzzPigment;
`;

function scanBrows(bald) {
 const centers=bald?["-.0187",".0460"]:["-.0330",".0385"];
 const heights=bald?["1.6444","1.6422"]:["1.6258","1.6234"];
 const front=bald?[".092",".109"]:[".088",".108"];
 const shadow=bald?[".098",".276"]:[".043",".159"];
 const warmth=bald?[".140",".351"]:[".098",".244"];
 return /* glsl */ `
float maleBrowSide=step(.009,fittedPosition.x);
float maleBrowOffset=fittedPosition.x-mix(${centers[0]},${centers[1]},maleBrowSide);
float maleBrowY=mix(${heights[0]},${heights[1]},maleBrowSide)-4.8*maleBrowOffset*maleBrowOffset;
float maleBrowArea=(1.-smoothstep(.016,.026,abs(maleBrowOffset)))
 *(1.-smoothstep(.0038,.0074,abs(fittedPosition.y-maleBrowY)))
 *smoothstep(${front[0]},${front[1]},fittedPosition.z);
float maleBrowMask=maleBrowArea*(1.-smoothstep(${shadow[0]},${shadow[1]},maleHairShade))
 *(1.-smoothstep(${warmth[0]},${warmth[1]},maleHairWarmth));
`;
}

/**
 * Head-shader insertion before skin tint. faceBase is the untouched linear
 * albedo. Scans use the same fittedPosition as their facial grooming shader.
 */
export function maleHairMaskGLSL(model) {
 const isClassic=model==="classic";
 const isBuzz=model==="profile-4";
 const isBald=model==="profile-5";
 if(!isClassic&&!isBuzz&&!isBald)return "float maleHairMask=0.;";
 const pigmentation=isClassic?atlasHair:(isBuzz?scanBuzz:"float maleScalpMask=0.;")+scanBrows(isBald);
 return /* glsl */ `
float maleHairShade=dot(faceBase,vec3(.2126,.7152,.0722));
float maleHairWarmth=faceBase.r-faceBase.b;
${pigmentation}
float maleHairMask=max(maleScalpMask,maleBrowMask);
`;
}

/**
 * Head-shader insertion after skin tint, outside any eye/beard masks.
 * Surviving baked hair under a barber mesh follows the swatch too.
 */
export function maleHairTintGLSL(model) {
 if(model!=="classic"&&model!=="profile-4"&&model!=="profile-5")return "";
 const buzz=model==="profile-4";
 return /* glsl */ `
float maleScalpRelief=smoothstep(.0045,.115,maleHairShade);
vec3 maleScalpTint=fittedScalp*mix(${buzz?".24,.68":".28,1.18"},maleScalpRelief);
diffuseColor.rgb=mix(diffuseColor.rgb,maleScalpTint,maleScalpMask*fittedHairActive*.96);
vec3 maleBrowTint=fittedScalp*mix(.23,.46,smoothstep(.009,.175,maleHairShade));
diffuseColor.rgb=mix(diffuseColor.rgb,maleBrowTint,maleBrowMask*fittedHairActive*.90);
`;
}

/**
 * Option 3 has eyebrow cards with a greyscale alpha atlas. Preserve the iris
 * and eyelash materials and use the startup brow color for the default swatch.
 */
export function applyMaleModularBrows(root, hair) {
 const mesh=root.getObjectByName("Eyebrows");
 if(!mesh?.isSkinnedMesh)return;
 const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const color=hair?.color;
 for(const material of materials) {
  if(material.name!=="Eyebrow")continue;
  if(/^#[\da-f]{6}$/i.test(color||"")&&color!=="#151515") {
   material.color.set(color).multiplyScalar(.66);
  } else if(material.userData.optionThreeDefault) {
   material.color.fromArray(material.userData.optionThreeDefault);
  }
 }
}
