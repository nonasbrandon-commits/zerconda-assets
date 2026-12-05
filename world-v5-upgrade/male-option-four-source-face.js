// The source portrait is Casual Confidence by restore50 (CC BY 4.0).
// Retain the supplied face mesh and atlas, with independently shaded irises.
export function makeOptionFourSourceFace(base) {
 return {
  ...base,
  sourceMustache:true,
  normalStrength:1,
  eyeRoughness:.74,
  eyes:[
   {opening:[-.03179,1.61237],halfWidth:.01174,lids:[.00415,.00463],tilt:-.00150,
    iris:[-.03120,1.61210],radius:[.00618,.00592],depth:.13665},
   {opening:[.03864,1.60954],halfWidth:.01080,lids:[.00386,.00612],tilt:.00057,
    iris:[.03905,1.60898],radius:[.00698,.00596],depth:.13289},
  ],
  normal:`
normal=normalize(mix(normal,nonPerturbedNormal,optionFourCoreEye*.72));
`,
  color:`
vec3 bare=faceBase;
if(keepSourceMustache<.5) {
 float x=abs(fittedPosition.x-.0018);
 float y=fittedPosition.y;
 float z=fittedPosition.z;
 float edge=smoothstep(.002,.033,x);
 float lipLine=1.541-.0035*edge;
 float lipTop=lipLine+.0086*(1.-edge)+.0015*exp(-abs(x-.0075)/.004);
 float lipLow=lipLine-.0115*(1.-edge);
 float lip=(1.-smoothstep(.027,.033,x))*smoothstep(.128,.145,z)
  *smoothstep(lipLow-.0012,lipLow+.002,y)*(1.-smoothstep(lipTop-.0015,lipTop+.0018,y));
 float upperLipZone=(1.-smoothstep(.033,.051,x))*smoothstep(.112,.142,z)
  *smoothstep(mix(1.541,1.525,smoothstep(.021,.038,x)),1.551,y)
  *(1.-smoothstep(1.559+.0018*edge,1.568+.0018*edge,y));
 float solePatch=(1.-smoothstep(.016,.037,x))*smoothstep(.112,.145,z)
  *smoothstep(1.499,1.515,y)*(1.-smoothstep(1.524,1.533,y))*.59;
 float beardSignal=1.-smoothstep(.135,.232,dot(faceBase,vec3(.2126,.7152,.0722)));
 float amount=max(upperLipZone,solePatch)*(1.-lip)*(.46+.45*beardSignal);
 float warmth=.86+.10*smoothstep(1.531,1.562,y);
 float noise=(groomHash(floor(fittedPosition.xy*2900.)).x-.5)*
  (1.-smoothstep(.00038,.0010,length(fwidth(fittedPosition.xy))))*.075;
 vec3 unshavenPigment=vec3(.345,.152,.099)*(warmth+noise);
 bare=mix(faceBase,unshavenPigment,amount);
}
`,
  eye:`
vec2 scanEye=maleScanEyeOptics(fittedPosition);
float maleEyeMask=scanEye.x;
float optionFourCoreEye=0.;
{
// Keep the scanned eyelids, sclera and eye spacing. Rebuild the iris pigment
// so the uneven gray reflections baked into the scan share a single light.
bool leftScanEye=fittedPosition.x<0.;
vec2 opticalCenter=leftScanEye?vec2(-.03120,1.61215):vec2(.03905,1.60943);
vec2 irisSize=leftScanEye?vec2(.00635,.00598):vec2(.00688,.00608);
vec2 irisUv=(fittedPosition.xy-opticalCenter)/irisSize;
float irisRadius=length(irisUv);
float irisDisk=1.-smoothstep(.93,1.09,irisRadius);
optionFourCoreEye=irisDisk*smoothstep(.54,.94,maleEyeMask);
float pupil=1.-smoothstep(.32,.44,irisRadius);
float angle=atan(irisUv.y,irisUv.x+.000001);
float fibers=1.+.096*sin(angle*39.+irisRadius*13.)+.053*sin(angle*67.-irisRadius*19.);
float pigmentRadius=smoothstep(.36,.62,irisRadius)*(1.-smoothstep(.72,.97,irisRadius));
vec3 swatch=mix(vec3(.122,.064,.037),fittedIris,fittedIrisActive);
float swatchLight=max(.018,maleEyeLuminance(swatch));
float coolSwatch=smoothstep(.045,.16,swatch.b-swatch.r);
vec3 pigment=mix(vec3(1.),swatch/swatchLight,.92-.34*coolSwatch);
float irisLight=clamp(.060+.32*swatchLight,.077,mix(.140,.102,coolSwatch));
vec3 irisColor=pigment*irisLight*(.52+.54*pigmentRadius)*fibers;
vec3 limbalColor=vec3(.015,.011,.008);
irisColor=mix(irisColor,limbalColor,smoothstep(.77,1.03,irisRadius)*.92);
irisColor=mix(irisColor,vec3(.0085,.0065,.0055),pupil);
float catchlight=1.-smoothstep(.075,.158,length((irisUv-vec2(-.23,.28))*vec2(1.13,1.)));
irisColor=mix(irisColor,vec3(.57,.59,.57),catchlight*.72);
vec3 nativeEye=mix(faceBase,irisColor,optionFourCoreEye);
diffuseColor.rgb=mix(tonedSkin,nativeEye,maleEyeMask);
}
`,
 };
}
