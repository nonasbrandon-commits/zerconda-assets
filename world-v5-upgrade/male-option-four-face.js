// Pigment and eye fit for the scanned head used by Male Option 4.
// Coordinates are measured in the unposed scan shared by the profile and player.
export const optionFourFaceColor = `
float faceShade=dot(faceBase,vec3(.2126,.7152,.0722));
float mouthX=fittedPosition.x-.0018;
float mouthY=fittedPosition.y;
float mouthZ=fittedPosition.z;
float acrossMouth=abs(mouthX);
float mouthWidth=smoothstep(.002,.033,acrossMouth);
float mouthSeam=1.541-.0035*mouthWidth;
float cupid=.0015*exp(-abs(acrossMouth-.0075)/.004);
float upperRim=mouthSeam+.0086*(1.-mouthWidth)+cupid;
float lowerRim=mouthSeam-.0115*(1.-mouthWidth);
float lipSpan=(1.-smoothstep(.027,.033,acrossMouth))*smoothstep(.128,.145,mouthZ);
float lipColor=lipSpan*smoothstep(lowerRim-.0012,lowerRim+.002,mouthY)
 *(1.-smoothstep(upperRim-.0015,upperRim+.0018,mouthY));
float mouthOpening=lipSpan*(1.-smoothstep(.0016,.0038,abs(mouthY-mouthSeam)));

// Replace the photographed moustache and its colour fringe without bleaching
// the philtrum or painting over the lips and nostrils.
float aboveLip=1.-smoothstep(1.559+.0018*mouthWidth,1.568+.0018*mouthWidth,mouthY);
float muzzleSpan=(1.-smoothstep(.037,.052,acrossMouth))*smoothstep(.104,.139,mouthZ);
float outerLip=smoothstep(.018,.040,acrossMouth);
float muzzleBottom=mix(1.535,1.517,outerLip);
float oldMuzzle=muzzleSpan*aboveLip*smoothstep(muzzleBottom,muzzleBottom+.009,mouthY);
float oldStubble=(1.-smoothstep(.017,.040,acrossMouth))*smoothstep(.109,.148,mouthZ)
 *smoothstep(1.494,1.516,mouthY)*(1.-smoothstep(1.524,1.536,mouthY));
float lipProtection=max(lipColor,mouthOpening);
float cleanWeight=max(oldMuzzle,oldStubble*.55)*(1.-lipProtection);
float mouthDarkness=1.-smoothstep(.141,.231,faceShade);
float moustacheFringe=smoothstep(.092,.194,faceShade)*.49;
float midlineShade=.05*exp(-acrossMouth/.008)*smoothstep(1.545,1.568,mouthY);
float contour=.85+.126*smoothstep(1.522,1.575,mouthY)-midlineShade;
float sourceGrain=clamp((faceShade-.150)*.21,-.025,.035);
float poreResolution=1.-smoothstep(.0003,.0011,length(fwidth(fittedPosition.xy)));
float poreTexture=(groomHash(floor(fittedPosition.xy*3270.)).x-.5)*poreResolution;
float pores=poreTexture*.08;
vec3 skinColor=vec3(.347,.152,.100)*(contour+sourceGrain+pores);
vec3 bare=mix(faceBase,skinColor,cleanWeight*max(.14,mouthDarkness*.91+moustacheFringe));
vec3 vermilion=faceBase*vec3(1.018,.861,.87)+vec3(.007,.001,.001);
bare=mix(bare,vermilion,lipColor*(1.-mouthOpening)*.68);

// Reduce the dark scan rim just under the lower eyelids, retaining the natural crease.
bool leftEye=fittedPosition.x<0.;
vec2 eyeFit=leftEye?vec2(-.0321,1.6124):vec2(.0405,1.6124);
vec2 underEye=(fittedPosition.xy-eyeFit+vec2(0.,.009))/vec2(.018,.0084);
float orbitFill=(1.-smoothstep(.12,1.07,length(underEye)))
 *smoothstep(.106,.124,fittedPosition.z)*(1.-smoothstep(.11,.215,faceShade));
vec3 orbitSkin=vec3(.294,.127,.085);
bare=mix(bare,max(bare,orbitSkin),orbitFill*(leftEye?.54:.74));
// Skin replaces the old sclera crescent exposed below the refitted lower lid.
vec2 openingCenter=leftEye?vec2(-.0322,1.6128):vec2(.0400,1.6127);
float eyeAcross=(fittedPosition.x-openingCenter.x)/.0138;
float eyeArch=max(0.,1.-eyeAcross*eyeAcross);
float lidEdge=openingCenter.y-(leftEye?.00465:.00488)*eyeArch
 +(leftEye?-.0009:.00115)*eyeAcross;
float belowLid=lidEdge-fittedPosition.y;
// This eye's atlas places a pale rim partly on the lower lid rather than
// inside the aperture. Fit the skin feather to the measured boundary.
float lidStart=leftEye?smoothstep(.00007,.0006,belowLid):smoothstep(-.00042,.00018,belowLid);
float lidFade=leftEye?1.-smoothstep(.0035,.0058,belowLid):1.-smoothstep(.0043,.0066,belowLid);
float lidSurface=lidStart*lidFade*(1.-smoothstep(.76,1.18,abs(eyeAcross)))
 *smoothstep(.107,.123,fittedPosition.z);
float formerSclera=lidSurface*(leftEye?smoothstep(.215,.385,faceShade):smoothstep(.151,.323,faceShade));
vec3 lidSkin=vec3(.295,.139,.100)*(.87+.13*smoothstep(.001,.0027,belowLid));
bare=mix(bare,lidSkin,formerSclera*.99);

// Blend the photographed color ridge on the outer nose into the surrounding
// pigment. Keep the rim and nostril below it, and let geometry shade the tip.
vec3 alaPoint=vec3(abs(fittedPosition.x-.0018),fittedPosition.y,fittedPosition.z);
vec3 alaOffset=(alaPoint-vec3(.0200,1.5821,.1495))/vec3(.0097,.0085,.0077);
float alaFeather=1.-smoothstep(.38,1.,length(alaOffset));
vec3 alaPigment=vec3(.357,.136,.082);
float alaLuma=dot(alaPigment,vec3(.2126,.7152,.0722));
alaPigment*=mix(faceShade,alaLuma,.29)/alaLuma;
bare=mix(bare,alaPigment,alaFeather*.74);

float faceDetail=smoothstep(.079,.127,fittedPosition.z)
 *smoothstep(1.48,1.52,fittedPosition.y)*(1.-smoothstep(1.666,1.696,fittedPosition.y));
bare*=1.+poreTexture*.055*faceDetail;
`;

export const optionFourFaceNormal = `
float lowerFaceNormal=(1.-smoothstep(1.559,1.589,fittedPosition.y))
 *smoothstep(1.461,1.505,fittedPosition.y)*smoothstep(.077,.136,fittedPosition.z);
normal=normalize(mix(normal,nonPerturbedNormal,lowerFaceNormal*.43));
`;

export const optionFourEyeColor = `
vec2 eyeOptics=maleScanEyeOptics(fittedPosition);
float maleEyeMask=eyeOptics.x;
vec2 eyeCenter=fittedPosition.x<0.?vec2(-.0322,1.6129):vec2(.0403,1.6127);
vec2 pupilUV=(fittedPosition.xy-eyeCenter)/vec2(.0061,.00565);
float irisDistance=length(pupilUV);
float irisEdge=1.-smoothstep(.88,1.11,irisDistance);
float core=1.-smoothstep(.38,.54,irisDistance);
float angle=atan(pupilUV.y,pupilUV.x);
float irisFiber=.95+.09*sin(angle*51.+irisDistance*14.)+.06*sin(angle*79.+irisDistance*23.);
float irisFalloff=mix(1.04,.61,smoothstep(.65,1.02,irisDistance));
vec3 chosenIris=mix(vec3(.097,.044,.025),fittedIris,fittedIrisActive);
float pigmentLuma=max(.025,maleEyeLuminance(chosenIris));
vec3 irisTone=chosenIris/pigmentLuma*max(.053,pigmentLuma*.93)*irisFalloff*irisFiber;
float eyeShine=smoothstep(.30,.62,faceShade)*(1.-smoothstep(.52,.87,irisDistance));
vec3 pupilTone=mix(vec3(.012,.009,.007),faceBase,.11);
// Preserve the photographed eyelid and the natural crescent of the eye.
// An opaque sclera over this approximate aperture would paint over its dark edge.
float scleraCorner=smoothstep(.76,1.90,abs(pupilUV.x));
float scleraPigment=smoothstep(.082,.255,faceShade);
vec3 scleraGrade=mix(vec3(.90,.855,.82),vec3(.71,.635,.59),scleraCorner);
vec3 nativeSclera=mix(faceBase,faceBase*scleraGrade,scleraPigment);
float rimProtection=smoothstep(.52,1.,maleEyeMask);
vec3 formedEye=mix(nativeSclera,mix(irisTone,pupilTone,core),irisEdge);
formedEye=mix(formedEye,faceBase,eyeShine*.93);
vec3 eyeTone=mix(faceBase,formedEye,rimProtection*.97);
diffuseColor.rgb=mix(tonedSkin,eyeTone,maleEyeMask);
`;
