// The fitted starter head has its own lip and beard contour. Other male
// profiles continue to supply their existing shapes and coefficients.
export const starterHeroGrooming={
 id:"starter-fitted-groom",
 shape:`
vec3 groomCoverage(vec3 p) {
 float x=abs(p.x);
 float y=p.y;
 float z=p.z;
 float front=smoothstep(.077,.100,z);
 float philtrum=1.-smoothstep(.0007,.0050,x);
 float sweep=clamp(x/.034,0.,1.);
 float center=1.61355-.00815*sweep*sweep+.00070*philtrum;
 float width=.00375*sqrt(max(.055,1.-sweep*sweep))*(1.-.31*philtrum);
 float edgeGrain=.00022*sin(p.x*3018.+z*1780.)+.00016*sin(p.x*4740.-z*3190.);
 float ridge=(x-.008)/.0045;
 float upper=center+width+edgeGrain+.00060*exp(-ridge*ridge);
 float lower=center-.83*width+edgeGrain*.65;
 float mustache=smoothstep(lower-.00072,lower+.00056,y)
  *(1.-smoothstep(upper-.00076,upper+.00089,y))*(1.-smoothstep(.030,.0365,x))*front;

 float chinTop=1.5835-.013*smoothstep(.006,.033,x);
 float chin=smoothstep(1.542+.20*x,1.551+.20*x,y)
  *(1.-smoothstep(chinTop-.0035,chinTop+.004,y))
  *(1.-smoothstep(.019,.033,x))*smoothstep(.064,.096,z);
 float soulPatch=(1.-smoothstep(.54,1.05,length(vec2(x/.011,(y-1.587)/.0055))))*front*.75;
 float goatee=max(chin,soulPatch);

 float contourWave=.0010*sin(p.x*709.+z*930.)+.00055*sin(z*1540.-p.x*1713.);
 float cheekLine=mix(1.642,1.588,smoothstep(.033,.104,z))+contourWave;
 float neckline=1.542+.034*(1.-smoothstep(.021,.103,z))+.010*smoothstep(.042,.073,x);
 float earEdge=mix(.018,.036,smoothstep(1.591,1.638,y));
 float earKeep=1.-smoothstep(.074,.080,x)*(1.-smoothstep(.036,.051,z));
 float jaw=smoothstep(neckline-.002,neckline+.005,y)
  *(1.-smoothstep(cheekLine-.0045,cheekLine+.0052,y))
  *smoothstep(earEdge-.0035,earEdge+.008,z)*earKeep;
 float sideburnSpine=mix(.042,.039,smoothstep(1.626,1.657,y));
 float sideburn=(1.-smoothstep(.006,.014,abs(z-sideburnSpine)))
  *smoothstep(.051,.070,x)*smoothstep(1.611,1.626,y)
  *(1.-smoothstep(1.639,1.667,y))*earKeep;
 float cornerLine=1.6085-.29*abs(x-.029);
 float mouthCorner=smoothstep(.018,.027,x)*(1.-smoothstep(.040,.053,x))
  *smoothstep(1.569,1.582,y)*(1.-smoothstep(cornerLine-.002,cornerLine+.0045,y))*front;
 float lipOpen=length(vec2(x/.029,(y-1.601)/.0072));
 float mouthOpening=smoothstep(.85,1.26,lipOpen);
 return vec3(mustache,goatee,max(max(max(max(jaw,sideburn),mouthCorner),goatee)*mouthOpening,mustache));
}
float groomStyleCoverage(vec3 masks, float style) {
 if(style<.5)return 0.;
 if(style<2.5)return masks.z;
 if(style<3.5)return masks.x;
 if(style<4.5)return masks.y;
 if(style<5.5)return max(masks.x,masks.y);
 return masks.z;
}

vec3 heroFiberPosition(vec3 p,float mustache) {
 float flow=2.*smoothstep(-.0017,.0017,p.x)-1.;
 float alongLip=clamp(1.614-p.y,-.005,.010);
 float spread=1.-smoothstep(.023,.035,abs(p.x));
 p.x-=flow*alongLip*(.34+.29*spread)*mustache;
 p.y+=sin(p.x*448.+p.z*392.)*.00039*mustache;
 return p;
}
`,
 skin:`
if(starterBeard>.5&&starterPosition.y<1.668&&starterPosition.z>-.010){
 vec3 zones=groomCoverage(starterPosition);
 float coverage=groomStyleCoverage(zones,starterBeard);
 if(coverage>.0001){
  bool stubble=starterBeard<2.5;
  float fiberGuide=stubble?0.:smoothstep(.10,.73,zones.x);
  vec3 fibers=groomFibers(heroFiberPosition(starterPosition,fiberGuide),stubble?1.:.29);
  float density=starterBeard<1.5?(.076+.235*fibers.x):
   starterBeard<2.5?(.172+.415*fibers.x):(.24+.39*fibers.x);
  float fade=smoothstep(.025,.82,coverage);
  vec3 tone=groomPigment(starterHair,starterHairActive)*(.59+.42*fibers.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,density*fade);
 }
}
`,
 volume:`
float lengthInMeters=starterBeard<3.5?.0011:starterBeard<5.5?.0016:
 starterBeard<6.5?.0023:starterBeard<7.5?.0068:.0148;
float nearChin=(1.-smoothstep(1.555,1.615,groomPosition.y))*smoothstep(.031,.099,groomPosition.z);
float sideburnHeight=smoothstep(1.607,1.646,groomPosition.y)*(1.-smoothstep(.043,.082,groomPosition.z));
float jawVolume=(.53+.65*nearChin)*(1.-.75*sideburnHeight);
float mustacheLength=mix(lengthInMeters*jawVolume,.00125,smoothstep(.32,.91,groomZones.x));
float whiskers=.89+.11*sin(groomPosition.x*1850.+groomPosition.y*1135.);
transformed+=normal*starterBeardScale*(.00015+mustacheLength*whiskers*smoothstep(.21,.91,coverage));
`,
 strands:`
vec3 zones=groomCoverage(groomPosition);
float coverage=groomStyleCoverage(zones,starterBeard);
float fiberGuide=smoothstep(.10,.73,zones.x);
float shortBeard=starterBeard>5.5 && starterBeard<6.5?1.:0.;
vec3 fibers=groomFibers(heroFiberPosition(groomPosition,fiberGuide),mix(.17,.50,shortBeard));
float shortEdge=shortBeard*(.10+.12*(1.-fibers.x))*(1.-.76*fiberGuide);
float edge=.27+.38*fibers.y+.20*(1.-fibers.x)+shortEdge;
if(coverage<edge)discard;
vec3 tone=groomPigment(starterHair,starterHairActive);
float highlight=.33+.76*fibers.x+.31*fibers.y+.22*fibers.z;
float feather=mix(1.24,.92,smoothstep(.43,.93,coverage));
diffuseColor.rgb=tone*highlight*feather;
`,
};
