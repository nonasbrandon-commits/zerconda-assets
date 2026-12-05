const shape = `
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x), y=p.y, z=p.z;
 float front=smoothstep(.073,.104,z);
 float mouthWidth=clamp(x/.033,0.,1.);
 float lipBelly=max(0.,1.-mouthWidth*mouthWidth);
 float lipPeak=smoothstep(.001,.007,x)*(1.-smoothstep(.008,.020,x));
 float upperLip=1.6104+.0025*lipPeak-.0104*mouthWidth*mouthWidth;
 float lowerLip=1.599-.0107*lipBelly;
 float mouthClear=1.-(1.-smoothstep(.030,.034,x))
  *smoothstep(lowerLip-.0017,lowerLip+.0012,y)
  *(1.-smoothstep(upperLip-.0011,upperLip+.00085,y));

 // Follow the lip without copying its narrow, sharply peaked silhouette.
 float beardNoise=.0007*sin(713.*p.x+496.*z)*sin(947.*y-129.*z);
 float tipTaper=smoothstep(.018,.032,x);
 float mustachePath=1.6155+.0016*smoothstep(.003,.012,x)
  -.0083*pow(mouthWidth,2.25)+beardNoise*.42;
 float mustacheWidth=mix(.0033,.00145,tipTaper);
 mustacheWidth*=mix(.71,1.,smoothstep(.001,.007,x));
 float mustache=(1.-smoothstep(mustacheWidth-.001, mustacheWidth+.0019, abs(y-mustachePath)))
  *(1.-smoothstep(.026,.034,x))*front*mouthClear;

 // The upper strands taper from the chin crown toward the cleft and leave lip skin visible.
 float chinWidth=.010+.0096*smoothstep(1.548,1.562,y)-.0132*smoothstep(1.562,1.585,y);
 float chinTop=1.584-.010*smoothstep(.006,.026,x)+beardNoise;
 float chin=(1.-smoothstep(chinWidth-.0015,chinWidth+.0031,x))
  *smoothstep(1.544+.13*x,1.551+.13*x,y)
  *(1.-smoothstep(chinTop-.0028,chinTop+.0025,y))
  *smoothstep(.077,.104,z)*mouthClear;

 // A curved cheek edge meets the sideburn just in front of the ear.
 float fullness=smoothstep(5.5,8.,starterBeard);
 float cheekTop=mix(1.641,1.590,smoothstep(.032,.113,z))
  +.0040*fullness*(1.-smoothstep(.057,.106,z)) + beardNoise;
 float neckCurve=1.539+.037*(1.-smoothstep(.019,.110,z))+.008*smoothstep(.043,.076,x)
  -.0028*fullness*smoothstep(.038,.102,z);
 float rearEdge=.014+.013*smoothstep(1.576,1.635,y);
 float earClear=1.-smoothstep(.068,.080,x)*(1.-smoothstep(.035,.049,z));
 float jaw=smoothstep(neckCurve-.0032,neckCurve+.0054,y)
  *(1.-smoothstep(cheekTop-.0072,cheekTop+.0057,y))
  *smoothstep(rearEdge-.0035,rearEdge+.011,z)*earClear;
 float sideburnCenter=.045-.0065*smoothstep(1.613,1.659,y);
 float sideburn=(1.-smoothstep(.008,.018,abs(z-sideburnCenter)))
  *smoothstep(.053,.065,x)*smoothstep(1.602,1.625,y)
  *(1.-smoothstep(1.644,1.665,y))*earClear;
 float cornerZone=smoothstep(.018,.026,x)*(1.-smoothstep(.037,.054,x))
  *smoothstep(1.567,1.588,y)*(1.-smoothstep(upperLip+.0005,upperLip+.006,y))*front;
 float beard=max(max(max(jaw,sideburn),cornerZone),chin)*mouthClear;
 return vec3(mustache,chin,max(beard,mustache));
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
if(starterBeard>.5 && starterPosition.y<1.669 && starterPosition.z>.011) {
 vec3 masks=groomCoverage(starterPosition);
 float coverage=groomStyleCoverage(masks,starterBeard);
 bool stubble=starterBeard<2.5;
 if(coverage>.0001){
  vec3 fibers=groomFibers(starterPosition,starterBeard<1.5?1.:stubble?.75:.42);
  float density=starterBeard<1.5?(.024+.145*fibers.x):
   starterBeard<2.5?(.064+.305*fibers.x):(.205+.34*fibers.x);
  vec3 tone=groomPigment(starterHair,starterHairActive)*
   (stubble?mix(.94,1.34,fibers.y):mix(.66,1.12,fibers.y));
  if(starterBeard>1.5&&stubble)tone=mix(tone,vec3(dot(tone,vec3(.2126,.7152,.0722))),.28);
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*coverage);
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.0006:starterBeard<5.5?.0016:
 starterBeard<6.5?.0022:starterBeard<7.5?.0062:.0128;
float chinCrown=(1.-smoothstep(1.553,1.594,groomPosition.y))*
 smoothstep(.053,.103,groomPosition.z);
float cheekSurface=(1.-smoothstep(.009,.075,groomPosition.z))*.59;
float jawVolume=(.36+.76*chinCrown+cheekSurface*.39)
 *(1.-.59*smoothstep(1.612,1.655,groomPosition.y));
float upperLipLength=mix(lengthInMeters,.00095,smoothstep(.06,.76,groomZones.x)*.99);
float clumps=.93+.07*sin(groomPosition.x*1617.+groomPosition.y*943.);
transformed+=normal*starterBeardScale*(.00014+upperLipLength*jawVolume*clumps*smoothstep(.22,.91,coverage));
`;

const strands = `
vec3 groomMasks=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(groomMasks,starterBeard);
float upperLipHair=smoothstep(.20,.85,groomMasks.x);
vec3 fibers=groomFibers(groomPosition,mix(starterBeard<6.5?.31:.06,.65,upperLipHair));
float edge=.21+.49*fibers.y+mix(.18,.30,upperLipHair)*(1.-fibers.x);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float strand=.56+.52*fibers.x+.31*fibers.y;
float grouping=mix(.88,1.23,fibers.z);
float feather=mix(1.23,1.,smoothstep(.48,.94,coverage));
diffuseColor.rgb=tone*strand*grouping*feather;
`;

export const optionFourGrooming={id:"option-four",shape,skin,volume,strands};
