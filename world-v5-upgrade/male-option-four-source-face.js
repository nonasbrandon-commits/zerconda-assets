// The source portrait is Casual Confidence by restore50 (CC BY 4.0).
// Retain the supplied face mesh and atlas, with independently shaded irises.
export function makeOptionFourSourceFace(base) {
 return {
  ...base,
  sourceMustache:true,
  normalStrength:1,
  eyeRoughness:.86,
  eyes:[
   {opening:[-.03179,1.61237],halfWidth:.01174,lids:[.00415,.00463],tilt:-.00150,
    iris:[-.03120,1.61210],radius:[.00618,.00592],depth:.13665},
   {opening:[.03864,1.60954],halfWidth:.01080,lids:[.00386,.00612],tilt:.00057,
    iris:[.03905,1.60898],radius:[.00698,.00596],depth:.13289},
  ],
  normal:`
float neckNormal=1.-smoothstep(1.482,1.517,fittedPosition.y);
normal=normalize(mix(normal,nonPerturbedNormal,max(maleEyeMask*.88,neckNormal*.82)));
`,
  color:`
vec3 bare=faceBase;
// Match the fitted collar panel to the scan's own continuous upper-neck skin.
float collarSkin=1.-smoothstep(1.476,1.510,fittedPosition.y);
if(collarSkin>.001){
 vec2 around=normalize(fittedPosition.xz-vec2(.005,.025)+vec2(.00001,0.));
 float textureHeight=clamp((fittedPosition.y-1.468)/.043,0.,1.);
 vec2 grain=vec2(around.x*.0023+around.y*.0015,textureHeight*.004);
 vec3 front=texture2D(map,vec2(.2931,.9640)+grain).rgb;
 vec3 right=texture2D(map,vec2(.6551,.4521)+grain).rgb;
 vec3 back=texture2D(map,vec2(.6993,.2217)+grain).rgb;
 vec3 left=texture2D(map,vec2(.7848,.1759)+grain).rgb;
 vec2 blend=around*around;
 vec3 scanNeck=blend.x*mix(left,right,smoothstep(-.07,.07,around.x))
  +blend.y*mix(back,front,smoothstep(-.07,.07,around.y));
 float light=mix(.93,1.02,textureHeight);
 bare=mix(faceBase,scanNeck*light,collarSkin*.95);
}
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
{
 bool leftEye=fittedPosition.x<0.;
 vec2 eyeCenter=leftEye?vec2(-.03179,1.61237):vec2(.03864,1.60954);
 float horizontal=(fittedPosition.x-eyeCenter.x)/(leftEye?.01174:.01080);
 float arch=max(0.,1.-horizontal*horizontal);
 float lidCenter=eyeCenter.y+(leftEye?-.00150:.00057)*horizontal;
 float lower=lidCenter-(leftEye?.00463:.00612)*arch;
 float upper=lidCenter+(leftEye?.00415:.00386)*arch;
 float edgeDepth=smoothstep(leftEye?.11365:.10989,leftEye?.12665:.12289,fittedPosition.z);
 float underLid=(1.-smoothstep(.73,1.04,abs(horizontal)))
  *smoothstep(lower-.0044,lower-.0017,fittedPosition.y)
  *(1.-smoothstep(lower-.0007,lower+.0015,fittedPosition.y))*edgeDepth;
 float lidShadow=1.-smoothstep(.033,.17,maleEyeLuminance(tonedSkin));
 vec3 relaxedLid=tonedSkin*(1.+.36*lidShadow*underLid);
 float relaxedOpening=smoothstep(lower+.00047,lower+.00140,fittedPosition.y)
  *(1.-smoothstep(upper-.00077,upper+.00008,fittedPosition.y));
 vec2 opticalCenter=leftEye?vec2(-.03113,1.61216):vec2(.03886,1.60958);
 vec2 irisSize=leftEye?vec2(.00617,.00577):vec2(.00642,.00582);
 vec2 irisUv=(fittedPosition.xy-opticalCenter)/irisSize;
 float irisRadius=length(irisUv);
 float irisDisk=(1.-smoothstep(.89,1.05,irisRadius))*smoothstep(.49,.92,maleEyeMask);
 float pupil=1.-smoothstep(.35,.45,irisRadius);
 float angle=atan(irisUv.y,irisUv.x+.000001);
 float fibers=1.+.074*sin(angle*39.+irisRadius*13.)+.046*sin(angle*67.-irisRadius*19.);
 float ring=smoothstep(.38,.66,irisRadius)*(1.-smoothstep(.74,.98,irisRadius));
 vec3 swatch=mix(vec3(.111,.086,.042),fittedIris,fittedIrisActive);
 float swatchLight=max(.018,maleEyeLuminance(swatch));
 float cool=smoothstep(.044,.16,swatch.b-swatch.r);
 vec3 pigment=mix(vec3(1.),swatch/swatchLight,.87-.32*cool);
 float light=clamp(.040+.31*swatchLight,.065,mix(.132,.106,cool));
 vec3 iris=pigment*light*(.60+.39*ring)*fibers;
 iris=mix(iris,vec3(.017,.013,.010),smoothstep(.77,1.02,irisRadius)*.86);
 iris=mix(iris,vec3(.010,.008,.007),pupil);
 float catchlight=1.-smoothstep(.057,.143,length((irisUv-vec2(-.22,.27))*vec2(1.14,1.)));
 iris=mix(iris,vec3(.45,.44,.40),catchlight*.39);
 float bright=smoothstep(.095,.49,maleEyeLuminance(faceBase));
 vec3 sclera=faceBase*mix(vec3(.89,.86,.84),vec3(.69,.65,.63),bright);
 vec3 eye=mix(sclera,iris,irisDisk);
 vec3 softLid=mix(relaxedLid,mix(relaxedLid,vec3(.195,.086,.062)*fittedSkin,.52),(1.-smoothstep(.85,1.,relaxedOpening))*.55);
 diffuseColor.rgb=mix(relaxedLid,mix(softLid,eye,relaxedOpening),maleEyeMask);
}
`,
 };
}
