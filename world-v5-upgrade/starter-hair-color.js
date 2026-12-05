// Fitted head coordinates and the baked atlas identify the dense curls, temple
// fade, and short hair at the nape. The atlas supplies the soft hair boundary.
export const starterHairMask = `
float curlCoverage=smoothstep(1.720,1.740,headY);
float templeHeight=mix(1.626,1.680,smoothstep(-.066,.034,headZ));
float templeCoverage=smoothstep(.050,.072,headX)*(1.-smoothstep(.057,.073,headZ))
 *smoothstep(templeHeight-.008,templeHeight+.020,headY);
float napeCoverage=(1.-smoothstep(-.041,.013,headZ))*smoothstep(1.615,1.655,headY);
float scalpPigment=1.-smoothstep(.050,.245,shade);
scalpPigment*=1.-.40*smoothstep(.020,.135,headColor.r-headColor.b);
float hairMask=max(curlCoverage,max(templeCoverage,napeCoverage))*scalpPigment;
`;

export const starterHairTint = `
// Accent the curl relief and keep short roots slightly darker than the top.
float curlDensity=smoothstep(1.708,1.752,headY);
float hairRelief=smoothstep(.002,.060,shade);
vec3 tintedScalp=starterHair*mix(.26,.92,hairRelief)*mix(.76,1.,curlDensity);
diffuseColor.rgb=mix(diffuseColor.rgb,tintedScalp,hairMask*starterHairActive*.96);

// Color the brow hairs within their texture boundary, following the arch above
// the eyelid. Brows read a shade deeper than the corresponding scalp color.
float browHeight=1.677+.005*smoothstep(.019,.037,headX)-.008*smoothstep(.046,.064,headX);
float browCoverage=(1.-smoothstep(.003,.008,abs(headY-browHeight)))
 *smoothstep(.014,.023,headX)*(1.-smoothstep(.052,.065,headX))
 *smoothstep(.076,.091,headZ)*smoothstep(1.674,1.677,headY);
float browPigment=1.-smoothstep(.024,.131,shade);
vec3 tintedBrow=starterHair*mix(.23,.42,hairRelief);
diffuseColor.rgb=mix(diffuseColor.rgb,tintedBrow,browCoverage*browPigment*starterHairActive*.91);
`;
