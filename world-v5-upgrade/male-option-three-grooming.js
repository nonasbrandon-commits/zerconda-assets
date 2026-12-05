// The clean modular face has no baked beard. Keep the other looks aligned to
// the upper lip, compact chin, and the gradual falloff on the lower cheek.
const shape = `
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x), y=p.y, z=p.z;
 float front=smoothstep(.079,.102,z);
 float mouthWidth=clamp(x/.030,0.,1.);
 float arch=smoothstep(.001,.007,x)*(1.-smoothstep(.010,.021,x));
 float upperLip=1.6097+.0021*arch-.0079*mouthWidth*mouthWidth;
 float lowerLip=1.5985-.0089*(1.-mouthWidth*mouthWidth);
 float lipMask=(1.-smoothstep(.027,.032,x))
  *smoothstep(lowerLip-.0013,lowerLip+.0010,y)
  *(1.-smoothstep(upperLip-.0007,upperLip+.0011,y));
 float mouthClear=1.-lipMask;
 float ripple=.00045*sin(889.*p.x+451.*z)*cos(991.*y-143.*z);
 float center=1.6126-.0042*mouthWidth*mouthWidth+ripple*.73;
 float breadth=mix(.00405,.00105,smoothstep(.013,.032,x))
  *mix(.75,1.,smoothstep(.001,.007,x));
 float top=center+breadth;
 float bottom=max(center-breadth,upperLip+.00023);
 float mustacheBand=smoothstep(bottom-.00065,bottom+.00120,y)
  *(1.-smoothstep(top-.00080,top+.00150,y));
 float philtrum=mix(.76,1.,smoothstep(.0012,.0072,x));
 float mustache=mustacheBand*philtrum*(1.-smoothstep(.024,.032,x))*mouthClear*front;

 float chinWidth=.014+.010*smoothstep(1.546,1.561,y)-.015*smoothstep(1.568,1.585,y);
 float chinTop=1.577-.008*smoothstep(.005,.025,x)+ripple;
 float chin=(1.-smoothstep(chinWidth-.0018,chinWidth+.0033,x))
  *smoothstep(1.544+.075*x,1.552+.075*x,y)
  *(1.-smoothstep(chinTop-.0018,chinTop+.0035,y))
  *smoothstep(.067,.106,z)*mouthClear;
 float soul=(1.-smoothstep(.48,1.,length(vec2(x/.006,(y-1.584)/.0028))))
  *front*mouthClear*.32;
 float goatee=max(chin,soul);

 float trace=.0011*sin(483.*z+211.*p.x)+.00072*sin(839.*x+635.*z);
 float cheekTop=mix(1.631,1.586,smoothstep(.035,.106,z))+trace;
 float neckline=1.540+.031*(1.-smoothstep(.019,.102,z))+.007*smoothstep(.044,.075,x);
 float rearEdge=.025+.008*smoothstep(1.584,1.638,y);
 float earClear=1.-smoothstep(.071,.082,x)*(1.-smoothstep(.037,.054,z));
 float jaw=smoothstep(neckline-.004,neckline+.006,y)
  *(1.-smoothstep(cheekTop-.008,cheekTop+.004,y))
  *smoothstep(rearEdge-.004,rearEdge+.009,z)*earClear;
 float spine=.048-.006*smoothstep(1.617,1.668,y);
 float sideburn=(1.-smoothstep(.0055,.0145,abs(z-spine)))*
  smoothstep(.052,.069,x)*smoothstep(1.602,1.619,y)
  *(1.-smoothstep(1.632,1.663,y))*earClear*.76;
 float corner=smoothstep(.022,.033,x)*(1.-smoothstep(.037,.050,x))*
  smoothstep(1.569,1.584,y)*(1.-smoothstep(upperLip-.007,upperLip+.001,y))*front;
 return vec3(mustache,goatee,max(max(max(jaw,sideburn),corner)*mouthClear,max(mustache,goatee)));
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
if(starterBeard>.5&&starterPosition.y<1.669&&starterPosition.z>.009){
 vec3 masks=groomCoverage(starterPosition);
 float coverage=groomStyleCoverage(masks,starterBeard);
 bool stubble=starterBeard<2.5;
 if(stubble){
  float lowerCheek=1.-smoothstep(1.590,1.625,starterPosition.y);
  coverage*=max(.34+.66*lowerCheek,masks.x*.86);
 }
 if(coverage>.0001){
  vec3 fibers=groomFibers(starterPosition,stubble?1.:.39);
  vec3 mustachePosition=vec3(starterPosition.x*1.12,
   starterPosition.y+.18*abs(starterPosition.x),starterPosition.z);
  vec3 upperLipFibers=groomFibers(mustachePosition,.72);
  fibers=mix(fibers,upperLipFibers,smoothstep(.17,.72,masks.x));
  float density=starterBeard<1.5?(.013+.119*fibers.x):
   starterBeard<2.5?(.060+.275*fibers.x):(.18+.28*fibers.x);
  if(!stubble)density=mix(density,.19+.36*fibers.x,smoothstep(.12,.74,masks.x));
  vec3 pigment=groomPigment(starterHair,starterHairActive)*mix(.90,1.43,fibers.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,pigment,density*coverage);
 }
}
`;

const volume = `
float lengthInMeters=starterBeard<3.5?.00048:starterBeard<5.5?.00155:
 starterBeard<6.5?.00290:starterBeard<7.5?.0075:.0142;
float underChin=(1.-smoothstep(1.553,1.598,groomPosition.y))*
 smoothstep(.048,.105,groomPosition.z);
float softSide=1.-smoothstep(.035,.088,groomPosition.z);
float taper=(.37+.78*underChin+.14*softSide)*(1.-.62*smoothstep(1.612,1.660,groomPosition.y));
float groomLength=mix(lengthInMeters,.0005,groomZones.x*.99);
float texture=.93+.07*sin(1553.*groomPosition.x+1099.*groomPosition.y);
transformed+=normal*starterBeardScale*(.00015+groomLength*taper*texture*smoothstep(.25,.91,coverage));
`;

const strands = `
vec3 groomMasks=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(groomMasks,starterBeard);
vec3 fibers=groomFibers(groomPosition,starterBeard<6.5?.41:.11);
vec3 mustachePosition=vec3(groomPosition.x*1.12,groomPosition.y+.18*abs(groomPosition.x),groomPosition.z);
float upperLipZone=smoothstep(.1,.68,groomMasks.x);
fibers=mix(fibers,groomFibers(mustachePosition,.72),upperLipZone);
float shortFull=step(5.5,starterBeard)*(1.-step(6.5,starterBeard));
float goatee=step(3.5,starterBeard)*(1.-step(5.5,starterBeard));
float edge=.20+(.445+.09*shortFull)*fibers.y+(.18+.13*shortFull+.06*goatee)*(1.-fibers.x);
// The skin pass carries the roots. Leave small spaces between individual
// strands through the center as well as along the edge.
edge=mix(edge,.38+.61*(1.-fibers.x)+.13*fibers.y,upperLipZone);
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float highlight=.67+.68*fibers.x+.27*fibers.y+.34*fibers.z;
highlight*=mix(1.21,1.,smoothstep(.43,.92,coverage))*(1.+.33*shortFull+.14*goatee);
diffuseColor.rgb=tone*highlight*mix(1.,1.04+.29*fibers.y,upperLipZone);
`;

export const optionThreeGrooming={id:"option-three",shape,skin,volume,strands};
