// Shapes are in the groom's fitted mouth-centred frame so each style
// follows the bald avatar's cheek, lips and rounded chin at every angle.
const shape = `
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x), y=p.y, z=p.z;
 float whiskerEdge=.00071*sin(p.x*1294.+z*533.)*cos(y*973.-z*303.);
 float lipU=clamp(x/.034,0.,1.);
 float lipPeak=exp(-pow((x-.009)/.007,2.));
 float lipTop=1.6062+.0024*lipPeak-.0057*lipU*lipU;
 float lipBottom=1.5933+.004*lipU*lipU;
 float mouthGap=(1.-smoothstep(.030,.036,x))*smoothstep(lipBottom-.0013,lipBottom+.0010,y)
  *(1.-smoothstep(lipTop-.0005,lipTop+.0019,y));
 float keepLips=1.-mouthGap;

 float moustacheY=lipTop+.0049-.0008*lipU+.35*whiskerEdge;
 float moustacheWidth=(.00345-.00255*smoothstep(.013,.032,x))
  *(.83+.17*smoothstep(.0007,.006,x));
 float moustache=(1.-smoothstep(moustacheWidth-.0011,moustacheWidth+.00155,abs(y-moustacheY)))
  *(1.-smoothstep(.026,.033,x))*smoothstep(.085,.102,z)*keepLips;

 // Taper the longer strands inwards under the lower lip and let them widen
 // into the chin before falling away over the lower curve.
 float chinWidth=.013+.011*smoothstep(1.543,1.558,y)-.014*smoothstep(1.563,1.584,y);
 float chinBottom=1.543+.22*x;
 float chinTop=1.583-.015*smoothstep(.004,.029,x)+whiskerEdge;
 float chin=(1.-smoothstep(chinWidth-.0028,chinWidth+.0036,x))
  *smoothstep(chinBottom-.003,chinBottom+.008,y)
  *(1.-smoothstep(chinTop-.0040,chinTop+.0029,y))*smoothstep(.067,.100,z);
 float soul=(1.-smoothstep(.45,1.04,length(vec2(x/.0085,(y-1.5853)/.0058))))
  *smoothstep(.081,.101,z)*.58;
 float goatee=max(chin,soul)*keepLips;

 // The rear edge fades in front of the ear. There is no high sideburn on
 // this bald head. Keep coverage under the jaw smooth through the thicknesses.
 float top=mix(1.620,1.589,smoothstep(.027,.105,z))+.90*whiskerEdge;
 float bottom=1.537+.034*(1.-smoothstep(.018,.105,z))+.008*smoothstep(.047,.076,x);
 float rearThreshold=.022+.008*smoothstep(1.584,1.638,y);
 float jaw=smoothstep(bottom-.004,bottom+.008,y)
  *(1.-smoothstep(top-.0075,top+.0055,y))*smoothstep(rearThreshold-.006,rearThreshold+.011,z)
  *(1.-smoothstep(.075,.092,x));
 float cornerX=.028+.0021*smoothstep(1.590,1.606,y);
 float mouthCorners=smoothstep(cornerX-.007,cornerX-.003,x)*(1.-smoothstep(cornerX+.006,cornerX+.016,x))
  *smoothstep(1.564,1.582,y)*(1.-smoothstep(lipTop+.0002,lipTop+.008,y))
  *smoothstep(.076,.100,z);
 float beard=max(max(jaw,mouthCorners),goatee)*keepLips;
 return vec3(moustache,goatee,max(beard,moustache));
}
float groomStyleCoverage(vec3 masks,float style){
 if(style<.5)return 0.;
 if(style<2.5)return masks.z;
 if(style<3.5)return masks.x;
 if(style<4.5)return masks.y;
 if(style<5.5)return max(masks.x,masks.y);
 return masks.z;
}
`;

const skin = protectScanLip => `
if(starterBeard>.5&&starterPosition.y<1.654&&starterPosition.z>.014){
 vec3 p=starterPosition;
 float coverage=groomStyleCoverage(groomCoverage(p),starterBeard);
 ${protectScanLip?"coverage*=1.-.86*max(max(upperLip,lowerLip),lipCrease);":""}
 if(coverage>.0001){
  bool shortStubble=starterBeard<2.5;
  bool croppedGoatee=starterBeard>=3.5&&starterBeard<5.5;
  vec3 fibers=groomFibers(p,shortStubble?1.:croppedGoatee?.80:.42);
  float follicles=fibers.x*smoothstep(.17,.49,fibers.y);
  float density=starterBeard<1.5?(.005+.19*follicles):
   starterBeard<2.5?(.020+.38*follicles):croppedGoatee?(.13+.43*fibers.x):(.11+.36*fibers.x);
  vec3 tone=groomPigment(starterHair,starterHairActive)*
   (shortStubble?mix(.91,1.50,fibers.y):mix(.64,1.16,fibers.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*coverage);
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.00032:starterBeard<5.5?.00064:
 starterBeard<6.5?.0035:starterBeard<7.5?.0080:.0151;
float chinCrown=(1.-smoothstep(1.555,1.597,groomPosition.y))*smoothstep(.048,.100,groomPosition.z);
float lowerJaw=(1.-smoothstep(1.578,1.617,groomPosition.y))*smoothstep(.030,.072,groomPosition.z);
float volume=(.28+.72*chinCrown+.48*lowerJaw)
 *(1.-.63*smoothstep(1.597,1.633,groomPosition.y));
float upperLipLength=mix(lengthInMeters,.00040,groomZones.x*.99);
float clumps=.92+.08*sin(groomPosition.x*1639.+groomPosition.y*619.);
transformed+=normal*starterBeardScale*(.00013+upperLipLength*volume*clumps*smoothstep(.25,.92,coverage));
`;

const strands = `
vec3 masks=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(masks,starterBeard);
bool croppedGoatee=starterBeard>=3.5&&starterBeard<5.5&&masks.y>masks.x;
vec3 fibers=groomFibers(groomPosition,croppedGoatee?.79:starterBeard<6.5?.41:.11);
float edge=croppedGoatee?.41+.44*fibers.y+.31*(1.-fibers.x):.23+.49*fibers.y+.18*(1.-fibers.x);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float looseTips=mix(1.33,1.,smoothstep(.47,.93,coverage));
float light=.55+.65*fibers.x+.27*fibers.y+.35*fibers.z;
light*=croppedGoatee?mix(1.03,1.32,fibers.y):1.;
float chinBlend=smoothstep(1.546,1.581,groomPosition.y);
diffuseColor.rgb=tone*light*looseTips*mix(.92,1.13,chinBlend);
`;

export const optionFiveGrooming={id:"option-five",shape,skin:skin(true),volume,strands};
export const optionFiveReconstructedGrooming={id:"option-five-reconstructed",shape,skin:skin(false),volume,strands};
