const shape = `
float optionFourBeardEdgeDrift(vec3 p) {
 return .00056*sin(536.*p.x+531.*p.z)*sin(697.*p.y-149.*p.z)
  +.00026*sin(1430.*p.y+688.*p.z);
}

vec3 groomCoverage(vec3 p) {
 float x=abs(p.x), y=p.y, z=p.z;
 float front=smoothstep(.078,.104,z);
 float mouth=clamp(x/.032,0.,1.);
 float cupid=smoothstep(.001,.007,x)*(1.-smoothstep(.008,.019,x));
 float upperLip=1.6115+.0021*cupid-.0108*mouth*mouth;
 float lowerLip=1.6002-.0107*(1.-mouth*mouth);
 float lip=(1.-smoothstep(.029,.033,x))*smoothstep(.095,.105,z)
  *smoothstep(lowerLip-.0017,lowerLip+.0012,y)
  *(1.-smoothstep(upperLip-.0009,upperLip+.0007,y));
 float edgeDrift=optionFourBeardEdgeDrift(p);

 // The existing scan supplies the default Mustache. For dyed mustaches
 // and combined styles, track the photographed lip line and taper both ends.
 float mustachePath=1.6163+.00105*cupid-.0106*pow(mouth,2.05)+edgeDrift*.43;
 float mustacheWidth=mix(.00248,.00073,smoothstep(.016,.031,x));
 mustacheWidth*=mix(.80,1.,smoothstep(.001,.006,x));
 float mustache=(1.-smoothstep(mustacheWidth-.0007,mustacheWidth+.0013,abs(y-mustachePath)))
  *(1.-smoothstep(.026,.033,x))*front*(1.-lip);

 // Grow the goatee from the center beneath the lower lip into a rounded
 // chin footprint. Narrow near the lip and curve back under the chin.
 float isolatedChin=smoothstep(3.5,4.,starterBeard)*(1.-smoothstep(5.,5.5,starterBeard));
 float lowerChin=isolatedChin*smoothstep(1.540,1.556,y)*(1.-smoothstep(1.570,1.585,y));
 float goateeWidth=.0150+.0018*smoothstep(1.554,1.565,y)
  -.0105*smoothstep(1.565,1.588,y)+.0050*lowerChin;
 float chinCurve=.0019*isolatedChin*smoothstep(.011,.027,x);
 float chinFade=smoothstep(1.541+.21*x+chinCurve,1.554+.12*x+chinCurve,y);
 float goatee=(1.-smoothstep(goateeWidth-.0028,goateeWidth+.0038+.0010*lowerChin,x))
  *chinFade*(1.-smoothstep(1.5837+edgeDrift,1.5882+edgeDrift,y))
  *smoothstep(.078,.101-.0030*lowerChin,z);
 float soulPatch=(1.-smoothstep(.58,1.16,length(vec2(x/.0060,(y-1.5820)/.0074))))
  *front*.79;
 goatee=max(goatee,soulPatch)*(1.-lip);

 // The cheek boundary descends smoothly from beneath the sideburn to
 // beside the mouth. Short has a lower edge, while medium and thick grow
 // from the same cheek line and differ chiefly in silhouette.
 float fullGrowth=smoothstep(5.6,6.94,starterBeard);
 float shortEdge=1.-fullGrowth;
 float cheekLine=1.600+.031*(1.-smoothstep(.037,.096,z))
  -.008*smoothstep(.090,.112,z)-.0055*shortEdge+edgeDrift;
 float cheek=1.-smoothstep(cheekLine-.0050,cheekLine+.0036,y);
 float jawDepth=starterBeard>7.5?.0034:starterBeard>6.5?.0017:0.;
 float rear=.026+.016*(1.-smoothstep(1.569,1.613,y))
  +.005*smoothstep(1.621,1.655,y)-jawDepth;
 float rearFade=smoothstep(rear-.006,rear+.009,z);
 float earKeep=1.-smoothstep(.079,.088,x)*(1.-smoothstep(.029,.049,z));
 float lower=1.542+.029*(1.-smoothstep(.016,.104,z))
  +.006*smoothstep(.035,.068,x)-.0025*fullGrowth;
 float neckline=smoothstep(lower-.005,lower+.0084,y);
 float jaw=cheek*rearFade*earKeep*neckline;

 // Blend into the buzz cut through a narrow band in front of the ear.
 // Its upper hairs get shorter and sparser, and curve into the jaw.
 float taperHeight=smoothstep(1.620,1.669,y);
 float burnCenter=mix(.037,.0295,taperHeight);
 float burnWidth=mix(.0103,.0066,taperHeight);
 float burnZ=1.-smoothstep(burnWidth*.26,burnWidth,abs(z-burnCenter));
 float burnHeight=smoothstep(1.609,1.627,y)*(1.-smoothstep(1.649,1.672,y));
 float burn=burnZ*burnHeight*smoothstep(.060,.077,x)*earKeep;
 float sideburn=burn*mix(.79,.39,taperHeight);

 // Join the upper and lower facial hair outside the mouth corners with a
 // rounded, sparse bend. The vermilion keeps its original shape and color.
 float cornerWidth=smoothstep(.021,.030,x)*(1.-smoothstep(.039,.053,x));
 float cornerEnd=1.596+.0052*(1.-smoothstep(.026,.042,x));
 float corner=cornerWidth*smoothstep(1.565,1.588,y)
  *(1.-smoothstep(cornerEnd-.0015,cornerEnd+.0025,y))*front;
 float beard=max(max(jaw,sideburn),max(corner,goatee))*(1.-lip);
 return vec3(mustache,goatee,max(beard,mustache));
}

float groomStyleCoverage(vec3 masks, float style) {
 if(style<.5)return 0.;
 if(style<2.5)return masks.z;
 if(style<3.5)return masks.x;
 if(style<4.5)return masks.y;
 if(style<5.5)return max(masks.x,masks.y);
 return masks.z;
}
`;

const skin = `
if(starterBeard>.5 && starterPosition.y<1.673 && starterPosition.z>.010) {
 vec3 masks=groomCoverage(starterPosition);
 float coverage=groomStyleCoverage(masks,starterBeard);
 bool light=starterBeard<1.5;
 bool stubble=starterBeard<2.5;
 bool goateeOnly=starterBeard>3.5 && starterBeard<4.5;
 float legibleEdge=stubble?smoothstep(.05,.91,coverage):coverage;
 if(coverage>.0001 || goateeOnly&&masks.x>.0001) {
  vec3 fibers=groomFibers(starterPosition,light?1.:stubble?.79:.49);
  float resolved=(1.-smoothstep(.00046,.0015,length(fwidth(starterPosition.xy))));
  float follicles=mix(.32,fibers.x,resolved);
  float growth=light?(.045+.181*follicles):
   stubble?(.103+.351*follicles):(.12+.23*follicles);
  float sideAngle=smoothstep(.034,.080,abs(starterPosition.x));
  float chinDensity=1.+.20*(1.-sideAngle)*(1.-smoothstep(1.574,1.60,starterPosition.y));
  vec3 tone=groomPigment(starterHair,starterHairActive);
  vec3 naturalGray=mix(tone,vec3(dot(tone,vec3(.2126,.7152,.0722))),.25);
  tone=mix(tone,naturalGray,stubble?.65:.14)*mix(.78,1.30,fibers.y);
  float lipShadow=goateeOnly?.073*masks.x:0.;
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,max(lipShadow,legibleEdge*growth*chinDensity));
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.00071:starterBeard<5.5?.00175:
 starterBeard<6.5?.0028:starterBeard<7.5?.0072:.0109;
float chinBand=(1.-smoothstep(1.559,1.604,groomPosition.y));
float underJaw=chinBand*smoothstep(.044,.101,groomPosition.z);
float rearJaw=chinBand*(1.-smoothstep(.067,.115,groomPosition.z))
 *smoothstep(.030,.063,abs(groomPosition.x));
float highCheek=1.-.77*smoothstep(1.605,1.660,groomPosition.y);
float lipContact=smoothstep(1.578,1.605,groomPosition.y)*smoothstep(.078,.109,groomPosition.z);
float cheekVolume=(.24+.75*underJaw+.63*rearJaw)*highCheek*(1.-.48*lipContact);
float upperLipLength=mix(lengthInMeters,.00082,smoothstep(.095,.79,groomZones.x));
float clumps=.970+.023*sin(groomPosition.x*1049.+groomPosition.y*827.)
 +.016*sin(groomPosition.z*1213.-groomPosition.y*617.);
float lengthMask=smoothstep(.15,.92,coverage);
float bottomFall=starterBeard>7.5?.0035:starterBeard>6.5?.0018:starterBeard>5.5?.00040:0.;
float downward=bottomFall*max(underJaw,.68*rearJaw)*lengthMask;
transformed+=starterBeardScale*(normal*(.00010+upperLipLength*cheekVolume*clumps*lengthMask)
 -vec3(0.,downward,0.));
`;

const strands = `
vec3 groomMasks=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(groomMasks,starterBeard);
float upperLipHair=smoothstep(.24,.83,groomMasks.x);
float smallHair=starterBeard<3.5?.70:starterBeard<5.5?.47:starterBeard<6.5?.34:starterBeard<7.5?.18:.03;
vec3 hairFlow=groomPosition;
hairFlow.x+=.0014*sin(groomPosition.y*442.+groomPosition.z*211.)
 +.00056*sin(groomPosition.y*1123.-groomPosition.z*556.);
vec3 fibers=groomFibers(hairFlow,mix(smallHair,.74,upperLipHair));
float roots=smoothstep(.12,.84,coverage);
float shortBeard=1.-smoothstep(6.0,6.8,starterBeard);
float edge=mix(.76,.10,roots)+.085*shortBeard*(1.-roots);
float chinOnly=smoothstep(3.5,4.0,starterBeard)*(1.-smoothstep(5.0,5.5,starterBeard));
float textureSpace=1.-.17*chinOnly*(1.-upperLipHair)*(1.-roots);
float trace=(.23+.61*fibers.x+.16*fibers.y)*textureSpace;
if(trace<edge || coverage<.18+.10*fibers.y)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float grouping=mix(.83,1.22,fibers.z);
float strands=.58+.73*fibers.x+.38*fibers.y+.13*fibers.z;
float contact=mix(1.24,.97,smoothstep(.36,.85,coverage));
float reflected=.96+.13*smoothstep(1.553,1.604,groomPosition.y);
float chinLight=1.+chinOnly*(1.-upperLipHair)*(.15+.19*(1.-smoothstep(1.552,1.579,groomPosition.y)));
diffuseColor.rgb=tone*strands*grouping*contact*reflected*chinLight;
`;

export const optionFourGrooming={id:"option-four-reference",shape,skin,volume,strands};
