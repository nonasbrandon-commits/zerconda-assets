// The source portrait is Casual Confidence by restore50 (CC BY 4.0).
// Keep the supplied texture and facial geometry for the default native look.
export function makeOptionFourSourceFace(base) {
 return {
  ...base,
  sourceMustache:true,
  normalStrength:1,
  eyeRoughness:null,
  eyes:[
   {opening:[-.03179,1.61237],halfWidth:.01174,lids:[.00415,.00463],tilt:-.00150,
    iris:[-.03120,1.61210],radius:[.00618,.00592],depth:.13665},
   {opening:[.03864,1.60954],halfWidth:.01080,lids:[.00386,.00612],tilt:.00057,
    iris:[.03905,1.60898],radius:[.00698,.00596],depth:.13289},
  ],
  normal:null,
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
float originalIris=scanEye.y*smoothstep(.91,1.,maleEyeMask);
vec3 nativeEye=maleShadedIris(faceBase,originalIris,.041);
diffuseColor.rgb=mix(tonedSkin,nativeEye,maleEyeMask);
`,
 };
}
