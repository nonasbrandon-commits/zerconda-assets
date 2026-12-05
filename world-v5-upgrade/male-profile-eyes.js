// Scan eyes are part of the face atlas. Fit each aperture around its own
// eyelids in unscaled scene coordinates so the iris color follows the scan.
const scannedEyes = {
 "profile-4": [
  {opening:[-.0322,1.6128], halfWidth:.0138, lids:[.00445,.00465], tilt:-.0009,
   iris:[-.0328,1.6124], radius:[.0063,.00585]},
  {opening:[.0400,1.6127], halfWidth:.0137, lids:[.0044,.00488], tilt:.00115,
   iris:[.0421,1.6099], radius:[.0065,.0059]},
 ],
 "profile-5": [
  {opening:[-.0194,1.6296], halfWidth:.0125, lids:[.0048,.00515], tilt:.00035,
   iris:[-.0193,1.6290], radius:[.0061,.00565]},
  {opening:[.04116,1.6300], halfWidth:.0129, lids:[.0050,.0050], tilt:-.00062,
   iris:[.0415,1.63045], radius:[.0064,.00565]},
 ],
};

const glslFloat = value => value.toFixed(5);
const glslVec2 = values => `vec2(${values.map(glslFloat).join(",")})`;

const pigmentHelpers = `
float maleEyeLuminance(vec3 color) {
 return dot(color,vec3(.2126,.7152,.0722));
}
vec3 maleShadedIris(vec3 eyeBase,float band,float minimumShade){
 float source=maleEyeLuminance(eyeBase);
 float pigmentLuma=max(.025,maleEyeLuminance(fittedIris));
 vec3 pigment=mix(vec3(1.),fittedIris/pigmentLuma,.80);
 // The scanned iris can be nearly black. Lift the fibers only enough to read
 // the chosen hue, and leave the pupil and original bright reflections intact.
 float paletteLight=mix(.91,1.12,smoothstep(.040,.185,pigmentLuma));
 float light=max(source,minimumShade)*paletteLight;
 float reflections=1.-smoothstep(.10,.22,source);
 return mix(eyeBase,pigment*light,band*fittedIrisActive*reflections*.86);
}
`;

function scanOptics(eyes) {
 const [left,right]=eyes;
 const measuredDepth=Number.isFinite(left.depth)&&Number.isFinite(right.depth);
 const depthGate=measuredDepth?`(left?${glslFloat(left.depth)}:${glslFloat(right.depth)})`:null;
 return `
vec2 maleScanEyeOptics(vec3 point){
 bool left=point.x<0.;
 vec2 openingCenter=left?${glslVec2(left.opening)}:${glslVec2(right.opening)};
 float halfWidth=left?${glslFloat(left.halfWidth)}:${glslFloat(right.halfWidth)};
 vec2 lidHeights=left?${glslVec2(left.lids)}:${glslVec2(right.lids)};
 float tilt=left?${glslFloat(left.tilt)}:${glslFloat(right.tilt)};
 float across=(point.x-openingCenter.x)/halfWidth;
 float arch=max(0.,1.-across*across);
 float lidCenter=openingCenter.y+tilt*across;
 float upperLid=lidCenter+lidHeights.x*arch;
 float lowerLid=lidCenter-lidHeights.y*arch;
 float opening=(1.-smoothstep(.91,1.,abs(across)))
  *smoothstep(lowerLid-.00020,lowerLid+.00055,point.y)
  *(1.-smoothstep(upperLid-.00065,upperLid+.00013,point.y))
  *${depthGate?`smoothstep(${depthGate}-.023,${depthGate}-.010,point.z)`:"smoothstep(.108,.118,point.z)"};
 vec2 irisCenter=left?${glslVec2(left.iris)}:${glslVec2(right.iris)};
 vec2 irisRadius=left?${glslVec2(left.radius)}:${glslVec2(right.radius)};
 float ring=length((point.xy-irisCenter)/irisRadius);
 float iris=smoothstep(.36,.56,ring)*(1.-smoothstep(.79,1.01,ring));
 return vec2(opening,iris);
}
`;
}

export function maleProfileEyeDeclarations(model,eyes=scannedEyes[model]) {
 if(eyes)return pigmentHelpers+scanOptics(eyes);
 return model==="classic"?pigmentHelpers:"";
}

// Inputs: original faceBase albedo, tonedSkin, and the existing iris swatch
// uniforms. Use maleEyeMask to exclude these pixels from any later face effects.
// The modular avatar's separate Iris material already isolates both eyes.
export function maleProfileEyeColor(model) {
 if(scannedEyes[model])return `
vec2 maleEyeOptics=maleScanEyeOptics(fittedPosition);
float maleEyeMask=maleEyeOptics.x;
float maleProtectedIris=maleEyeOptics.y*smoothstep(.995,1.,maleEyeMask);
vec3 maleEyeRgb=maleShadedIris(faceBase,maleProtectedIris,.018);
diffuseColor.rgb=mix(tonedSkin,maleEyeRgb,maleEyeMask);
`;
 if(model==="classic")return `
float maleEyeMask=0.;
#ifdef USE_MAP
// Both skinned eyeballs use this island. Their gaze and blinking retain the rig's weights.
vec2 maleIrisOffset=vMapUv-vec2(.2631,.9322);
maleEyeMask=1.-smoothstep(.83,1.,length(maleIrisOffset/vec2(.066,.078)));
float maleIrisRadius=length(maleIrisOffset/vec2(.0182,.0182));
float maleIrisBand=smoothstep(.32,.49,maleIrisRadius)*(1.-smoothstep(.82,1.,maleIrisRadius));
vec3 maleEyeRgb=maleShadedIris(faceBase,maleIrisBand,0.);
diffuseColor.rgb=mix(tonedSkin,maleEyeRgb,maleEyeMask);
#endif
`;
 return `
float maleEyeMask=0.;
`;
}
