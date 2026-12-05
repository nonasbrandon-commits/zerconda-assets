// Keep the native skin map and tone down the red/pink lip and lid edges.
export const optionThreeSkinColor=`
float optionThreeFaceX=abs(fittedPosition.x);
float optionThreeFaceY=fittedPosition.y;
float optionThreeFaceZ=fittedPosition.z;
float lipBody=(1.-smoothstep(.018,.028,optionThreeFaceX))
 *smoothstep(1.533,1.541,optionThreeFaceY)
 *(1.-smoothstep(1.554,1.564,optionThreeFaceY))
 *smoothstep(.135,.148,optionThreeFaceZ);
float lipRed=smoothstep(.08,.27,(faceBase.r-faceBase.g)/max(.035,faceBase.r));
vec3 lipNatural=faceBase*vec3(.91,1.018,1.008);
float eyeSide=abs(optionThreeFaceX-.0307);
float lid=(1.-smoothstep(.009,.016,eyeSide))
 *(1.-smoothstep(.0044,.0088,abs(optionThreeFaceY-1.6195)))
 *smoothstep(.126,.143,optionThreeFaceZ);
vec3 lidTone=faceBase*vec3(.92,1.048,1.084);
float innerCorner=1.-smoothstep(.004,.012,eyeSide);
float lowerRoll=1.-smoothstep(.0015,.0058,abs(optionThreeFaceY-1.6144));
float eyelidWarmth=innerCorner*lowerRoll*smoothstep(.130,.143,optionThreeFaceZ);
float lidRedness=clamp(faceBase.r-faceBase.g,0.,.13);
vec3 waterline=faceBase+lidRedness*vec3(-.17,.048,.069);
float facePlane=smoothstep(.021,.043,optionThreeFaceX)*(1.-smoothstep(.063,.079,optionThreeFaceX))
 *smoothstep(.070,.110,optionThreeFaceZ);
float cheekRosy=facePlane*smoothstep(1.557,1.584,optionThreeFaceY)
 *(1.-smoothstep(1.599,1.618,optionThreeFaceY));
float cheekDepth=facePlane*smoothstep(1.521,1.545,optionThreeFaceY)
 *(1.-smoothstep(1.563,1.585,optionThreeFaceY));
float skinNoise=(groomHash(floor(fittedPosition.xy*2190.)).x-.5)
 *(1.-smoothstep(.0003,.0011,length(fwidth(fittedPosition.xy))));
vec3 bare=mix(faceBase,lipNatural,lipBody*lipRed*.74);
bare=mix(bare,lidTone,lid*.50);
bare=mix(bare,waterline,eyelidWarmth*.76);
bare*=1.+cheekRosy*vec3(.019,-.021,-.024)-cheekDepth*vec3(.033,.047,.035)
 +skinNoise*facePlane*.054;
`;

export const optionThreeSkinNormal=`
float jawSoft=smoothstep(1.480,1.505,optionThreeFaceY)
 *(1.-smoothstep(1.543,1.570,optionThreeFaceY))*smoothstep(.005,.100,optionThreeFaceZ);
normal=normalize(mix(normal,nonPerturbedNormal,jawSoft*.43));
`;

export const optionThreeJawLight=`
float jawScatter=smoothstep(1.475,1.505,optionThreeFaceY)
 *(1.-smoothstep(1.518,1.545,optionThreeFaceY))*smoothstep(.022,.106,optionThreeFaceZ);
totalEmissiveRadiance+=diffuseColor.rgb*(.113*jawScatter);
`;
