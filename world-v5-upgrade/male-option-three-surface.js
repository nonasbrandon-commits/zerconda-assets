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
vec3 lidTone=faceBase*vec3(.94,1.028,1.054);
vec3 bare=mix(faceBase,lipNatural,lipBody*lipRed*.74);
bare=mix(bare,lidTone,lid*.63);
`;

export const optionThreeSkinNormal=`
float jawSoft=smoothstep(1.480,1.505,optionThreeFaceY)
 *(1.-smoothstep(1.543,1.570,optionThreeFaceY))*smoothstep(.005,.100,optionThreeFaceZ);
normal=normalize(mix(normal,nonPerturbedNormal,jawSoft*.54));
`;

export const optionThreeJawLight=`
float jawScatter=smoothstep(1.475,1.505,optionThreeFaceY)
 *(1.-smoothstep(1.518,1.545,optionThreeFaceY))*smoothstep(.022,.106,optionThreeFaceZ);
totalEmissiveRadiance+=diffuseColor.rgb*(.17*jawScatter);
`;
