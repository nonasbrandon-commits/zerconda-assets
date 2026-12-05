// Original scan landmarks in the body rig's bind space. Retain the
// source complexion and high-frequency detail through the beard cleanup.
export const optionFiveScanSurface = `
float optionFiveHeight=fittedPosition.y;
float optionFiveDepth=fittedPosition.z;
float optionFiveOffset=fittedPosition.x-.0124;
float optionFiveSide=abs(optionFiveOffset);
float optionFiveLuma=dot(faceBase,vec3(.2126,.7152,.0722));

float neckFront=smoothstep(.022,.095,optionFiveDepth);
float jawBottom=mix(1.435,1.441,neckFront);
float cheekTop=mix(1.600,1.584,smoothstep(.073,.139,optionFiveDepth));
float jawMask=smoothstep(jawBottom,jawBottom+.043,optionFiveHeight)
 *(1.-smoothstep(cheekTop-.019,cheekTop+.017,optionFiveHeight))
 *smoothstep(.020,.068,optionFiveDepth)
 *(1.-smoothstep(.080,.098,optionFiveSide));
float stubblePigment=1.-smoothstep(.179,.344,optionFiveLuma);
float oldMouth=(1.-smoothstep(.035,.046,optionFiveSide))
 *smoothstep(.107,.135,optionFiveDepth)*smoothstep(1.538,1.553,optionFiveHeight)
 *(1.-smoothstep(1.573,1.590,optionFiveHeight));
float neckBlend=smoothstep(1.426,1.457,optionFiveHeight)
 *(1.-smoothstep(1.483,1.516,optionFiveHeight))*neckFront;
float skinHeight=smoothstep(1.451,1.565,optionFiveHeight);
float depthShade=mix(.90,1.02,smoothstep(.041,.121,optionFiveDepth));
float skinTone=mix(.84,1.,skinHeight)*depthShade;
float jowlLight=smoothstep(.049,.068,optionFiveSide)*smoothstep(1.481,1.521,optionFiveHeight);
vec3 replacingSkin=vec3(.670,.294,.189)*(skinTone+.08*jowlLight);
float skinGrain=(groomHash(floor(fittedPosition*6800.).xy).x-.5)*.055;
float follicleGrain=(groomHash(floor(fittedPosition.zy*4100.)).y-.5)*.038;
float scanDetail=clamp((optionFiveLuma-.24)*.35,-.036,.05);
replacingSkin+=replacingSkin*(skinGrain+follicleGrain)+vec3(scanDetail);
float neutralCoverage=max(max(jawMask*stubblePigment*.98,oldMouth*.88),neckBlend*stubblePigment*.79);
vec3 bare=mix(faceBase,replacingSkin,neutralCoverage);

// Follow the measured lip corners and centreline. A single narrow mouth
// crease and two distinct lip surfaces replace the irregular baked pigment.
float lipWidth=mix(.0326,.0305,smoothstep(-.006,.006,optionFiveOffset));
float lipX=optionFiveSide/lipWidth;
float lipGate=(1.-smoothstep(.85,1.04,lipX))*smoothstep(.117,.133,optionFiveDepth);
float seam=1.55965-.00260*pow(lipX,1.6)+.020*optionFiveOffset
 +.00108*exp(-pow((lipX-.32)/.24,2.));
float lipY=optionFiveHeight-seam;
float upperBow=(.0059+.0025*exp(-pow((lipX-.28)/.29,2.)))*sqrt(max(0.,1.-lipX*lipX));
float lowerCurve=.0104*sqrt(max(0.,1.-lipX*lipX));
float upperLip=lipGate*smoothstep(-.00070,.00075,lipY)
 *(1.-smoothstep(upperBow-.0015,upperBow+.0013,lipY));
float lowerLip=lipGate*(1.-smoothstep(-.0007,.0007,lipY))
 *smoothstep(-lowerCurve-.001,-lowerCurve+.0021,lipY);
float lipCrease=lipGate*(1.-smoothstep(.00045,.00130,abs(lipY)));
float lipStriation=(sin(optionFiveOffset*3900.+sin(optionFiveHeight*550.)*.44)*.012+skinGrain*.30);
vec3 upperLipTone=vec3(.346,.124,.092)+vec3(lipStriation);
vec3 lowerLipTone=vec3(.421,.168,.122)+vec3(lipStriation);
float lowerHighlight=exp(-pow((lipY+.0046)/.0028,2.))*(1.-smoothstep(.40,.85,lipX));
lowerLipTone+=vec3(.032,.023,.018)*lowerHighlight;
bare=mix(bare,upperLipTone,upperLip*.86);
bare=mix(bare,lowerLipTone,lowerLip*.93);
bare=mix(bare,vec3(.187,.070,.049),lipCrease*.82);
`;

// Suppress the normal map's baked coarse beard and jaw border while
// recovering finer pore detail from the scan above and beside the groom.
export const optionFiveScanNormal=`
float optionFiveLowerNormal=max(jawMask*(.32+.62*stubblePigment),
 max(oldMouth*.88,neckBlend*.52));
normal=normalize(mix(normal,nonPerturbedNormal,optionFiveLowerNormal));
`;

// Calibrated iris shapes follow the scan apertures. Restore the ochre
// midtones as well as the near-black pupil, including with no swatch set.
export const optionFiveIris=`
vec2 irisCenter=fittedPosition.x<0.?vec2(-.0193,1.6290):vec2(.0415,1.63045);
vec2 irisRadius=fittedPosition.x<0.?vec2(.00655,.00615):vec2(.00690,.00615);
vec2 irisLocal=(fittedPosition.xy-irisCenter)/irisRadius;
float irisRadiusAtPixel=length(irisLocal);
float irisClipping=smoothstep(.72,.98,maleEyeMask);
float irisInside=1.-smoothstep(.89,1.03,irisRadiusAtPixel);
float irisFibers=smoothstep(.33,.53,irisRadiusAtPixel)*(1.-smoothstep(.77,1.02,irisRadiusAtPixel));
float irisAngle=atan(irisLocal.y,irisLocal.x);
float irisTexture=sin(irisAngle*33.+irisRadiusAtPixel*10.)*.085
 +sin(irisAngle*57.-irisRadiusAtPixel*19.)*.065;
vec3 eyePigment=mix(vec3(.081,.040,.021),max(fittedIris,vec3(.018))*.72,fittedIrisActive);
float eyeLight=max(.031,optionFiveLuma);
vec3 liftedEyePigment=eyePigment*mix(.87,1.21,smoothstep(.021,.105,eyeLight));
float irisHighlights=smoothstep(.122,.273,optionFiveLuma);
vec3 irisSurface=mix(vec3(.015,.009,.006),liftedEyePigment*(1.+irisTexture),irisFibers);
diffuseColor.rgb=mix(diffuseColor.rgb,irisSurface,irisInside*irisClipping*(1.-.86*irisHighlights));
`;

// A small diffuse fill approximates light scattered through the jaw and
// upper neck, where the captured scan otherwise reads as a hard dark shelf.
export const optionFiveJawLight=`
float underJaw=smoothstep(1.420,1.460,optionFiveHeight)
 *(1.-smoothstep(1.487,1.533,optionFiveHeight))
 *smoothstep(.028,.089,optionFiveDepth)*(1.-smoothstep(.063,.094,optionFiveSide));
float lowerCheek=smoothstep(1.463,1.493,optionFiveHeight)
 *(1.-smoothstep(1.506,1.549,optionFiveHeight))
 *smoothstep(.029,.073,optionFiveDepth)*smoothstep(.025,.056,optionFiveSide);
totalEmissiveRadiance+=diffuseColor.rgb*(.29*underJaw+.13*lowerCheek);
`;
