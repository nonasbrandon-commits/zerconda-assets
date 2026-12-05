// Landmarks from the rest-pose face and both views of its lip and jawline.
const shape = `
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x),y=p.y,z=p.z;
 float lipX=clamp(x/.027,0.,1.);
 float lipArc=sqrt(max(0.,1.-lipX*lipX));
 float upper=1.6046+.0050*lipArc;
 float lower=1.6046-.0108*lipArc;
 float front=smoothstep(.081,.103,z);
 float noise=.00057*sin(x*1148.+z*707.)*sin(y*1323.-z*272.);
 float lipMask=(1.-smoothstep(.023,.029,x))*smoothstep(lower-.001,lower+.001,y)
  *(1.-smoothstep(upper-.0004,upper+.001,y))*front;
 // The broad midsection follows the mouth, with softer tapered edges and a narrow philtrum.
 float taper=1.-smoothstep(.016,.031,x);
 float mustacheLower=upper+.00065+.0008*(1.-taper);
 float mustacheTop=mustacheLower+.0018+.0052*taper-.0013*exp(-x/.004);
 float pucker=noise*.38;
 float mustache=smoothstep(mustacheLower-.0014,mustacheLower+.0009,y)
  *(1.-smoothstep(mustacheTop-.0016+pucker,mustacheTop+.0014+pucker,y))
  *(1.-smoothstep(.025,.033,x))*front*(1.-lipMask);

 float chinTop=mix(1.581,1.572,smoothstep(.005,.024,x));
 float chinBottom=1.545+.11*x;
 float chinWidth=.014+.008*smoothstep(1.548,1.563,y)-.004*smoothstep(1.566,1.582,y);
 float chin=smoothstep(chinBottom-.002,chinBottom+.006,y)
  *(1.-smoothstep(chinTop-.002,chinTop+.0038,y))
  *(1.-smoothstep(chinWidth-.002,chinWidth+.003,x))*front;
 float soul=1.-smoothstep(.46,1.04,length(vec2(x/.0074,(y-1.5828)/.0057)));
 float goatee=max(chin,soul*.9*front)*(1.-lipMask);

 float cheek=mix(1.630,1.584,smoothstep(.029,.107,z))+noise;
 float chinLength=smoothstep(5.5,8.,starterBeard);
 float jawBottom=mix(1.571,1.548,smoothstep(.018,.095,z))-.003*chinLength;
 float cheekSide=smoothstep(.024,.040,z)*(1.-smoothstep(.073,.084,x)*(1.-smoothstep(.033,.050,z)));
 float jaw=smoothstep(jawBottom-.004,jawBottom+.005,y)
  *(1.-smoothstep(cheek-.006,cheek+.006,y))*cheekSide;
 float burnZ=mix(.039,.030,smoothstep(1.610,1.652,y));
 float sideburn=(1.-smoothstep(.007,.015,abs(z-burnZ)))
  *smoothstep(.048,.068,x)*smoothstep(1.599,1.625,y)*(1.-smoothstep(1.640,1.662,y));
 float connector=smoothstep(.019,.026,x)*(1.-smoothstep(.034,.042,x))
  *smoothstep(1.570,1.584,y)*(1.-smoothstep(1.607,1.611,y))*front;
 return vec3(mustache,goatee,max(mustache,max(max(jaw,sideburn),max(goatee,connector))*(1.-lipMask)));
}
float groomStyleCoverage(vec3 masks,float style) {
 if(style<.5)return 0.;
 if(style<2.5)return masks.z;
 if(style<3.5)return masks.x;
 if(style<4.5)return masks.y;
 if(style<5.5)return max(masks.x,masks.y);
 return masks.z;
}
`;

const skin = `
if(starterBeard>.5 && starterPosition.y<1.667 && starterPosition.z>.006) {
 float coverage=groomStyleCoverage(groomCoverage(starterPosition),starterBeard);
 if(coverage>0.){
  vec3 fibers=groomFibers(starterPosition,starterBeard<1.5?1.:starterBeard<2.5?.81:.38);
  float density=starterBeard<1.5?(.022+.145*fibers.x):
   starterBeard<2.5?(.074+.347*fibers.x):(.11+.29*fibers.x);
  vec3 tone=groomPigment(starterHair,starterHairActive)*mix(.78,1.28,fibers.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*coverage);
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.00098:starterBeard<5.5?.002:
 starterBeard<6.5?.0033:starterBeard<7.5?.0095:.0172;
float chin=(1.-smoothstep(1.558,1.600,groomPosition.y))*smoothstep(.046,.104,groomPosition.z);
float lowerCheek=(1.-smoothstep(1.600,1.644,groomPosition.y))*.23;
float growth=mix(lengthInMeters,.00072,groomZones.x*.98)*(.42+.61*chin+lowerCheek);
transformed+=normal*starterBeardScale*(.00015+growth*smoothstep(.24,.88,coverage));
`;

const strands = `
float coverage=groomStyleCoverage(groomCoverage(groomPosition),starterBeard);
vec3 fibers=groomFibers(groomPosition,starterBeard<6.5?.31:.03);
float edge=starterBeard<3.5?.17+.34*fibers.y+.17*(1.-fibers.x):.23+.41*fibers.y+.20*(1.-fibers.x);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float gloss=.48+.88*fibers.x+.40*fibers.y+.30*fibers.z;
diffuseColor.rgb=tone*gloss*mix(1.33,1.,smoothstep(.44,.95,coverage));
`;

export const optionTwoGrooming={id:"option-two",shape,skin,volume,strands};

export const optionTwoFaceColor = `
float height=fittedPosition.y;
float depth=fittedPosition.z;
float width=abs(fittedPosition.x);
float jaw=smoothstep(1.524,1.572,height)*(1.-smoothstep(1.584,1.613,height))
 *smoothstep(.034,.097,depth)*(1.-smoothstep(.056,.075,width));
float lipPlane=smoothstep(.104,.125,depth)*(1.-smoothstep(.028,.037,width))
 *smoothstep(1.592,1.604,height)*(1.-smoothstep(1.615,1.626,height));
float alarPlane=smoothstep(.112,.141,depth)*smoothstep(.005,.014,width)
 *(1.-smoothstep(.026,.041,width))*smoothstep(1.630,1.637,height)*(1.-smoothstep(1.644,1.653,height));
vec3 bare=faceBase*(1.+jaw*.085+lipPlane*.065+alarPlane*.085);
`;

export const optionTwoFaceNormal = `
// Keep the photographed skin detail while reducing the coarse lip embossing.
float lipNoise=(1.-smoothstep(.018,.036,width))*smoothstep(.098,.125,depth)
 *smoothstep(1.593,1.605,height)*(1.-smoothstep(1.620,1.636,height));
normal=normalize(mix(normal,nonPerturbedNormal,max(lipNoise*.64,alarPlane*.25)));
`;
