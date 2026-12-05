import {optionFiveReconstructedGrooming} from "./male-option-five-grooming.js";

// The eye settings follow the replacement asset in its unscaled bind space.
// The original scan retains its own regions and appearance settings.
export const optionFiveHeadLook = {
 mouth:[.0141,1.55565,.15188],
 chinY:1.50985,
 mouthHalfWidth:.0303,
 eyes:[
  {opening:[-.0223,1.6280],halfWidth:.0174,lids:[.0050,.00494],tilt:-.00110,
   iris:[-.02159,1.62803],radius:[.0059,.0056],depth:.1254,brow:[-.02475,1.64494]},
  {opening:[.0465,1.6292],halfWidth:.0175,lids:[.00557,.00521],tilt:.00140,
   iris:[.04726,1.62898],radius:[.0060,.0057],depth:.12128,brow:[.04668,1.64683]},
 ],
 grade:[.92,.90,.87],
};

const number = value => value.toFixed(5);
const vector = values => `vec${values.length}(${values.map(number).join(",")})`;

export function makeOptionFiveHeadReference(base) {
 const {mouth,chinY,mouthHalfWidth,eyes,grade}=optionFiveHeadLook;
 const [left,right]=eyes;
 return {
  material:base.material,
  skin:base.skin,
  center:mouth,
  scale:[.030/mouthHalfWidth,.049/(mouth[1]-chinY),1.08],
  eyes,
  eyeRoughness:.39,
  normalStrength:.48,
  grooming:optionFiveReconstructedGrooming,
  color:`
float warmSkinArea=smoothstep(1.490,1.542,fittedPosition.y)*smoothstep(.035,.110,fittedPosition.z);
vec2 poreRaster=vec2(.103*atan(fittedPosition.x,fittedPosition.z+.039),fittedPosition.y)
 *vec2(1950.,2190.);
vec2 poreIndex=floor(poreRaster);
vec2 poreOffset=fract(poreRaster)-mix(vec2(.27),vec2(.73),groomHash(poreIndex));
float porePace=max(length(dFdx(poreRaster)),length(dFdy(poreRaster)));
float follicleShade=(1.-smoothstep(.13,.42,length(poreOffset)))
 *(1.-smoothstep(.8,2.6,porePace));
vec3 bare=faceBase*${vector(grade)}*(1.-.039*follicleShade*warmSkinArea);
`,
  hairMask:`
float maleBrowSide=step(${number(mouth[0])},fittedPosition.x);
vec2 maleBrowCenter=mix(${vector(left.brow)},${vector(right.brow)},maleBrowSide);
float maleBrowX=fittedPosition.x-maleBrowCenter.x;
float maleBrowY=maleBrowCenter.y-7.5*maleBrowX*maleBrowX;
float maleBrowLuma=dot(faceBase,vec3(.2126,.7152,.0722));
float maleBrowArea=(1.-smoothstep(.016,.023,abs(maleBrowX)))
 *(1.-smoothstep(.0027,.0065,abs(fittedPosition.y-maleBrowY)))
 *smoothstep(.085,.110,fittedPosition.z);
float maleHairMask=maleBrowArea*(1.-smoothstep(.075,.205,maleBrowLuma));
`,
  hairTint:`
vec3 maleReplacementBrow=fittedScalp*mix(.26,.53,smoothstep(.010,.16,maleBrowLuma));
diffuseColor.rgb=mix(diffuseColor.rgb,maleReplacementBrow,maleHairMask*fittedHairActive*.91);
`,
  eye:`
vec2 replacementOptics=maleScanEyeOptics(fittedPosition);
float maleEyeMask=replacementOptics.x;
vec2 eyeCenter=mix(${vector(left.iris)},${vector(right.iris)},maleBrowSide);
vec2 eyeSize=mix(${vector(left.radius)},${vector(right.radius)},maleBrowSide);
vec2 irisXY=(fittedPosition.xy-eyeCenter)/eyeSize;
float irisRadius=length(irisXY);
float irisRim=1.-smoothstep(.86,1.04,irisRadius);
float pupil=1.-smoothstep(.34,.49,irisRadius);
float eyeAngle=atan(irisXY.y,irisXY.x);
float fibers=1.+.085*sin(eyeAngle*47.+irisRadius*13.)+.065*cos(eyeAngle*75.-irisRadius*29.);
vec3 irisPigment=mix(vec3(.104,.048,.022),fittedIris,fittedIrisActive);
vec3 irisTone=irisPigment*fibers*mix(.99,.64,smoothstep(.64,1.03,irisRadius));
vec3 irisSurface=mix(irisTone,vec3(.014,.010,.008),pupil);
float catchlight=smoothstep(.40,.68,maleBrowLuma)*(1.-smoothstep(.60,.97,irisRadius));
vec3 eyeResult=mix(faceBase,mix(irisSurface,faceBase,catchlight),irisRim*.89);
diffuseColor.rgb=mix(tonedSkin,eyeResult,maleEyeMask);
`,
  jawLight:`
float relativeHeight=fittedPosition.y-${number(chinY)};
float jawFill=smoothstep(-.055,-.020,relativeHeight)*(1.-smoothstep(.018,.035,relativeHeight));
float frontNeck=smoothstep(.007,.085,fittedPosition.z);
vec2 orbit=fittedPosition.xy-eyeCenter;
float orbitFill=(1.-smoothstep(.35,1.,length((orbit+vec2(0.,.002))/vec2(.023,.020))))
 *smoothstep(.100,.119,fittedPosition.z)*(1.-max(maleEyeMask,maleHairMask));
totalEmissiveRadiance+=diffuseColor.rgb*(.18*jawFill*frontNeck+.125*orbitFill);
`,
 };
}
