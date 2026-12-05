// Landmarks from the rest-pose face and both views of its lip and jawline.
const shape = `
float optionTwoFullCheekHeight(float z){
 float height=mix(1.645,1.602,smoothstep(.027,.113,z));
 if(starterBeard>=6.5){
  float cheek=smoothstep(.036,.062,z)*(1.-smoothstep(.078,.107,z));
  height-=.0041*cheek;
 }
 return height;
}

float optionTwoBeardAttachment(vec3 p){
 float x=abs(p.x),y=p.y,z=p.z;
 float flecks=.00057*sin(p.x*1157.+z*713.)*sin(y*1223.-z*284.);
 float cheekLine=optionTwoFullCheekHeight(z)+flecks;
 float keepEar=1.-smoothstep(.074,.088,x)*(1.-smoothstep(.032,.056,z));
 float cheekSide=smoothstep(.021,.044,z)*keepEar;
 float lipSide=mix(1.,smoothstep(.018,.032,x),smoothstep(.090,.119,z));
 float cheek=smoothstep(1.554,1.577,y)
  *(1.-smoothstep(cheekLine-.0048,cheekLine+.0049,y))*cheekSide*lipSide;

 // Carry the roots from the cropped hair into the cheek line. A slightly
 // wider base fans into the beard next to the ear before the contour tapers.
 float burnCenter=mix(.041,.028,smoothstep(1.599,1.662,y));
 float burnWidth=mix(.022,.011,smoothstep(1.617,1.668,y));
 if(starterBeard>=6.5){
  float temple=smoothstep(1.633,1.666,y);
  burnCenter-=.0022*temple;
  burnWidth*=mix(1.,.74,temple);
 }
 float burnDepth=1.-smoothstep(burnWidth-.005,burnWidth+.006,abs(z-burnCenter));
 float burn=burnDepth*smoothstep(.047,.067,x)*smoothstep(1.585,1.616,y)
  *(1.-smoothstep(1.662,1.674,y))*keepEar;
 return max(cheek,burn);
}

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
 float mustacheCenter=upper+.0031-.0015*exp(-x/.004)+noise*.35;
 float mustacheRadius=mix(.0027,.0007,smoothstep(.016,.030,x));
 float mustache=(1.-smoothstep(mustacheRadius-.0006,mustacheRadius+.0013,abs(y-mustacheCenter)))
  *(1.-smoothstep(.022,.029,x))*front*(1.-lipMask);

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
 float faceRoot=starterBeard>=5.5?optionTwoBeardAttachment(p):0.;
 float beard=max(max(jaw,sideburn),max(goatee,connector));
 if(starterBeard>=6.5){
  float belowLip=smoothstep(1.573,1.580,y)*(1.-smoothstep(lower-.0048,lower-.0013,y));
  float soulRoot=1.-smoothstep(.006,.013,x);
  float innerBeard=belowLip*(1.-smoothstep(.019,.032,x))*front*mix(.76,.98,soulRoot);
  beard=max(beard,innerBeard);
 }
 return vec3(mustache,goatee,max(mustache,max(beard,faceRoot)*(1.-lipMask)));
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
if(starterBeard>.5 && starterPosition.y<(starterBeard>=5.5?1.675:1.667) && starterPosition.z>.006) {
 float coverage=groomStyleCoverage(groomCoverage(starterPosition),starterBeard);
 if(coverage>0.){
  vec3 fibers=groomFibers(starterPosition,starterBeard<1.5?1.:starterBeard<2.5?.81:.38);
  float density=starterBeard<1.5?(.022+.145*fibers.x):
   starterBeard<2.5?(.074+.347*fibers.x):(.11+.29*fibers.x);
  if(starterBeard>=5.5){
   // A visible root field keeps the contact edge connected underneath
   // the strand mesh, including across the lowest-density tip pixels.
   float attachment=optionTwoBeardAttachment(starterPosition);
   density=max(density,(.39+.32*fibers.x)*smoothstep(.07,.69,attachment));
   if(starterBeard>=6.5){
    float beneathLip=smoothstep(1.575,1.584,starterPosition.y)
     *(1.-smoothstep(1.595,1.601,starterPosition.y))*smoothstep(.091,.112,starterPosition.z);
    density=max(density,beneathLip*(.37+.40*fibers.x));
   }
  }
  vec3 tone=groomPigment(starterHair,starterHairActive)*mix(.78,1.28,fibers.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*coverage);
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.00064:starterBeard<5.5?.002:
 starterBeard<6.5?.0033:starterBeard<7.5?.0095:.0172;
float chin=(1.-smoothstep(1.558,1.600,groomPosition.y))*smoothstep(.046,.104,groomPosition.z);
float lowerCheek=(1.-smoothstep(1.600,1.644,groomPosition.y))*.23;
float growth=mix(lengthInMeters,.00072,groomZones.x*.98)*(.42+.61*chin+lowerCheek);
if(starterBeard>=5.5){
 float cheekHeight=optionTwoFullCheekHeight(groomPosition.z);
 float edgeRoot=smoothstep(cheekHeight-.022,cheekHeight-.003,groomPosition.y);
 float sideburnRoot=(1.-smoothstep(.044,.083,groomPosition.z))*smoothstep(1.590,1.632,groomPosition.y);
 // Keep the rim of the mouth opening against the native face, including
 // when the thick beard projects in front of the chin in a side view.
 float mouthRoot=smoothstep(.074,.093,groomPosition.z)*smoothstep(1.550,1.578,groomPosition.y);
 float attachment=max(edgeRoot,sideburnRoot)*(1.-.83*groomZones.x);
 growth*=mix(1.,.12,attachment);
 growth=mix(growth,min(growth,.00022),mouthRoot);
 if(starterBeard>=6.5){
  float underJaw=(1.-smoothstep(1.542,1.566,groomPosition.y))*smoothstep(.047,.092,groomPosition.z);
  growth*=1.-.20*underJaw;
 }
}
transformed+=normal*starterBeardScale*(.00015+growth*smoothstep(.24,.88,coverage));
`;

const strands = `
float coverage=groomStyleCoverage(groomCoverage(groomPosition),starterBeard);
vec3 fibers=groomFibers(groomPosition,starterBeard<6.5?.31:.03);
float edge=.23+.41*fibers.y+.20*(1.-fibers.x);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float gloss=.48+.88*fibers.x+.40*fibers.y+.30*fibers.z;
if(starterBeard>=6.5){
 float angle=atan(groomPosition.x,groomPosition.z+.029);
 float clump=sin(125.*angle+groomPosition.y*147.)*sin(groomPosition.y*337.-29.*angle);
 gloss*=.96+.12*fibers.z+.08*clump;
 tone*=mix(vec3(1.11,1.025,.95),vec3(1.),starterHairActive);
}
diffuseColor.rgb=tone*gloss*mix(1.33,1.,smoothstep(.44,.95,coverage));
`;

export const optionTwoGrooming={id:"option-two",shape,skin,volume,strands};

export const optionTwoFaceColor = `
float height=fittedPosition.y;
float depth=fittedPosition.z;
float width=abs(fittedPosition.x);
float jaw=smoothstep(1.524,1.572,height)*(1.-smoothstep(1.584,1.613,height))
 *smoothstep(.034,.097,depth)*(1.-smoothstep(.056,.075,width));
vec3 bare=faceBase*(1.+jaw*.085);
`;

export const optionTwoFaceNormal = `
// Keep the photographed skin detail while reducing the coarse lip embossing.
float lipNoise=(1.-smoothstep(.018,.036,width))*smoothstep(.098,.125,depth)
 *smoothstep(1.593,1.605,height)*(1.-smoothstep(1.620,1.636,height));
normal=normalize(mix(normal,nonPerturbedNormal,lipNoise*.41));
`;
