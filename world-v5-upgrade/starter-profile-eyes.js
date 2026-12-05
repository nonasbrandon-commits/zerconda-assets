// The reconstructed head has painted eyes on the same mesh as the lids.
// Keep color changes inside each eye opening and retain the original optical details.
export const starterEyeMaskShader = `
vec2 fittedEyeMasks(vec3 position, float luminance) {
 bool left=position.x<0.;
 float x=abs(position.x);
 float y=position.y;
 float across=(x-(left?.0328:.0332))/.0145;
 float arch=max(0.,1.-across*across);
 float corners=1.66635-.00040*across;
 float lowerLid=corners-(left?.00345:.00355)*arch;
 float upperLid=corners+(left?.0050:.0049)*arch;
 float opening=(1.-smoothstep(.91,1.,abs(across)))
  *smoothstep(lowerLid,lowerLid+.00055,y)
  *(1.-smoothstep(upperLid-.00075,upperLid,y))
  *smoothstep(.079,.087,position.z);

 // Both original highlights belong to the surface of the same dark pupil.
 // Recolor the surrounding fibers while retaining the dark and bright extremes.
 vec2 center=left?vec2(.0332,1.6690):vec2(.03335,1.6692);
 vec2 irisOffset=(vec2(x,y)-center)/vec2(.00645,.00635);
 float ring=length(irisOffset);
 float iris=smoothstep(.30,.52,ring)*(1.-smoothstep(.83,1.03,ring))
  *smoothstep(.008,.027,luminance)*(1.-smoothstep(.115,.24,luminance));
 return vec2(opening,opening*iris);
}
`;
