import { BufferAttribute, Color, Vector3 } from 'three';

// Landmarks in each scan's original, unposed mesh coordinates. Preserve the
// painted eyes, eyebrows, lips, and native hairline while tinting each region.
const scanFaces = {
  'profile-scan-gangster': {
    mouth: [-.016, 1.712, .222], chin: 1.657, eyeL: [-.053, 1.783, .197], eyeR: [.022, 1.785, .195],
    scalp: [-.018, 1.868, .157], neck: 1.618, bindNeckY: 1.594706915, skin: '#bc8a72', sleeves: 'short',
  },
  'profile-scan-beige-tee': {
    mouth: [-.078, 1.679, .179], chin: 1.608, eyeL: [-.118, 1.751, .160], eyeR: [-.043, 1.756, .161],
    scalp: [-.075, 1.841, .106], neck: 1.588, skin: '#bf8c78', sleeves: 'short', nativeBeard: true,
  },
  'profile-scan-beige-knit': {
    mouth: [.075, 1.676, .249], chin: 1.629, eyeL: [.041, 1.750, .239], eyeR: [.109, 1.750, .229],
    scalp: [.067, 1.807, .208], neck: 1.596, skin: '#a47760', sleeves: 'long',
  },
  'profile-scan-casual-confidence': {
    mouth: [-.055, 1.683, .185], chin: 1.617, eyeL: [-.105, 1.751, .159], eyeR: [-.028, 1.761, .148],
    scalp: [-.074, 1.838, .112], neck: 1.592, skin: '#bd8a78', sleeves: 'short',
  },
};

const facialHairStyles = {
  original: 0, none: 1, stubble: 2, 'heavy-stubble': 3, mustache: 4, goatee: 5,
  'mustache-goatee': 6, full: 7, 'medium-beard': 8, 'thick-beard': 9,
};

const faceState = new WeakMap();
const colorValue = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '';
const skinZoneAttribute = 'uploadedSkinZone';

function addNativeSkinZone(mesh, reference) {
  const geometry = mesh.geometry;
  if (geometry.hasAttribute(skinZoneAttribute)) return;
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const names = mesh.skeleton.bones.map(bone => bone.name);
  const indices = mesh.skeleton.bones.map((bone, index) => ({ bone, index }));
  const bindPoint = new Vector3();
  const arm = ['L', 'R'].map(side => {
    const elbow = indices.find(({ bone }) => bone.name === `Bip01_${side}_Forearm`);
    const wrist = indices.find(({ bone }) => bone.name === `Bip01_${side}_Hand`);
    if (!elbow || !wrist) return null;
    // GLTFLoader keeps the inverse bind transforms in native mesh space.
    const start = new Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[elbow.index].clone().invert());
    const end = new Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[wrist.index].clone().invert());
    const axis = end.clone().sub(start);
    const length = axis.length();
    return { side, end, axis: axis.normalize(), length };
  });
  const armNames = arm.map(region => names.map(name => region && new RegExp(`^Bip01_${region.side}_(UpperArm|Forearm|Hand|Finger)`).test(name)));
  const mask = new Float32Array(position.count);
  const channels = ['getX', 'getY', 'getZ', 'getW'];
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  for (let vertex = 0; vertex < position.count; vertex++) {
    for (const [i, region] of arm.entries()) {
      if (!region) continue;
      let weight = 0;
      for (const channel of channels) {
        if (armNames[i][skinIndex[channel](vertex)]) weight += skinWeight[channel](vertex);
      }
      if (weight < .35) continue;
      const distanceFromWrist = bindPoint.fromBufferAttribute(position, vertex).sub(region.end).dot(region.axis);
      const sleeve = reference.sleeves === 'short' ? region.length + .055 : .021;
      mask[vertex] = Math.max(mask[vertex], ease((weight - .35) / .45) * ease((distanceFromWrist + sleeve) / .026));
    }
  }
  geometry.setAttribute(skinZoneAttribute, new BufferAttribute(mask, 1));
}

const faceShader = `
float uploadedOval(vec2 p, vec2 center, vec2 radius) {
 return 1.-smoothstep(.75,1.,length((p-center)/radius));
}
float uploadedIrisMask(vec3 p, vec3 eye) {
 vec2 point=p.xy-eye.xy;
 float d=length(point/vec2(.0065,.0059));
 float pupil=smoothstep(.28,.46,d);
 return pupil*(1.-smoothstep(.74,1.0,d))*(1.-smoothstep(.007,.019,abs(p.z-eye.z)));
}
vec3 uploadedProfileColor(vec3 nativeColor, float emissivePass) {
 if(uploadedSkinActive+uploadedHairActive+uploadedEyesActive+uploadedFacialHair<.5) return nativeColor;
 vec3 p=uploadedRestPosition;
 p.y-=uploadedLandmarkOffset;
 float shade=dot(nativeColor,vec3(.2126,.7152,.0722));
 float neckWidth=1.-smoothstep(.076,.115,abs(p.x-uploadedScalp.x));
 float head=smoothstep(uploadedNeck-.007,uploadedNeck+.023,p.y)*mix(neckWidth,1.,smoothstep(uploadedNeck+.030,uploadedNeck+.079,p.y));
 float faceFront=smoothstep(uploadedScalp.z-.055,uploadedScalp.z+.005,p.z);
 float temple=smoothstep(.040,.090,abs(p.x-uploadedScalp.x));
 float hairline=mix(uploadedScalp.y-.079,uploadedScalp.y-.059*temple,faceFront);
 float hairEdge=smoothstep(hairline-.006,hairline+.006,p.y);
 float darkHair=(1.-smoothstep(.055,.30,shade));
 float hairCore=smoothstep(hairline+.008,hairline+.027,p.y);
 float hairMask=hairEdge*max(darkHair,hairCore);
 vec2 mouth=p.xy-uploadedMouth.xy;
 mouth.y-=mouth.x*uploadedMouthSlope;
 float forward=smoothstep(uploadedMouth.z-.090,uploadedMouth.z-.041,p.z);
 float lip=uploadedOval(mouth,vec2(0.,-.002),vec2(.036,.011));
 float nose=smoothstep(.024,.033,mouth.y)*(1.-smoothstep(.014,.025,abs(mouth.x)));
 float noseExclusion=1.-nose;
 float aboveChin=smoothstep(uploadedChin-.012,uploadedChin+.006,p.y);
 float moustacheWing=abs(mouth.x);
 float moustacheWidth=1.-smoothstep(.023,.037,moustacheWing);
 float moustacheTop=.019+.006*uploadedOval(vec2(moustacheWing,0.),vec2(.014,0.),vec2(.024,1.));
 float moustacheBottom=.006-.004*smoothstep(.018,.039,moustacheWing);
 float mustache=moustacheWidth*smoothstep(moustacheBottom-.002,moustacheBottom+.003,mouth.y)*
  (1.-smoothstep(moustacheTop-.004,moustacheTop+.003,mouth.y))*noseExclusion;
 mustache*=mix(.74,1.,smoothstep(.001,.008,moustacheWing));
 float goatee=uploadedOval(mouth,vec2(0.,-.026),vec2(.026,.033))*(1.-smoothstep(-.011,-.001,mouth.y));
 float jaw=uploadedOval(mouth,vec2(0.,-.022),vec2(.064,.049));
 float sideburn=uploadedOval(vec2(abs(mouth.x),mouth.y),vec2(.062,.022),vec2(.016,.047));
 float beardArea=max(jaw,sideburn);
 float eyeMask=max(uploadedIrisMask(p,uploadedEyeL),uploadedIrisMask(p,uploadedEyeR));
 float brow=(1.-smoothstep(.07,.14,shade))*smoothstep(.009,.018,p.y-.5*(uploadedEyeL.y+uploadedEyeR.y))*(1.-smoothstep(.027,.039,p.y-.5*(uploadedEyeL.y+uploadedEyeR.y)))*smoothstep(uploadedMouth.z-.085,uploadedMouth.z-.034,p.z);
 float exposedArm=uploadedArmSkin*smoothstep(.020,.085,shade)*smoothstep(.006,.035,nativeColor.r-nativeColor.b);
 // Keep the lips' own hue and texture, but carry the complexion through
 // their soft edge so choosing a deeper tone does not leave a pale ring.
 float skinMask=max(head*(1.-max(hairMask,brow))*(1.-max(lip*.07,eyeMask)),exposedArm);
 vec3 toned=nativeColor*uploadedSkinGain/(1.+max(uploadedSkinGain-1.,vec3(0.))*nativeColor*.34);
 vec3 result=mix(nativeColor,toned,skinMask*uploadedSkinActive);
 const vec3 luminance=vec3(.2126,.7152,.0722);
 vec3 hairColor=uploadedHairColor/max(.085,dot(uploadedHairColor,luminance));
 float hairLift=emissivePass>.5 ? 0. : dot(uploadedHairColor,luminance)*.18;
 vec3 hairPigment=hairColor*(shade*.85+hairLift);
 result=mix(result,clamp(hairPigment,0.,1.),hairMask*uploadedHairActive*.84);
 if(emissivePass>.5) return result;
 if(uploadedEyesActive>.5) {
  float iris=eyeMask*smoothstep(.008,.032,shade)*(1.-smoothstep(.29,.55,shade));
  float eyeLight=dot(uploadedEyeColor,luminance);
  vec3 eyeHue=mix(vec3(eyeLight),uploadedEyeColor,.76)/max(.040,eyeLight);
  vec3 eyePigment=eyeHue*(shade*.89+.012);
  result=mix(result,eyePigment,iris*.68);
 }
 if(uploadedFacialHair>.5) {
  float area=(1.-lip)*aboveChin*forward*head;
  float fade=uploadedNativeBeard*area*max(max(mustache,goatee),beardArea*.84)*(.74+.21*(1.-smoothstep(.045,.23,shade)));
  vec3 cleanSkin=uploadedBareSkin*mix(.72,1.09,smoothstep(.025,.48,shade));
  cleanSkin=mix(cleanSkin,cleanSkin*uploadedSkinGain,uploadedSkinActive);
  result=mix(result,cleanSkin,fade);
  float style=uploadedFacialHair;
  float density=0.;
  if(style>1.5&&style<3.5) density=max(beardArea,mustache)*mix(.36,.61,step(2.5,style));
  if(style>3.5&&style<4.5) density=mustache*.96;
  if(style>4.5&&style<5.5) density=goatee*.89;
  if(style>5.5&&style<6.5) density=max(mustache,goatee)*.94;
  if(style>6.5) {
   float thick=smoothstep(7.,9.,style);
   float coat=uploadedOval(mouth,vec2(0.,-.028),vec2(.064+.009*thick,.045+.015*thick));
   density=max(max(coat,jaw*.63),max(mustache,sideburn*.75))*mix(.68,.88,thick);
  }
  // Fine strand breakup in rest coordinates follows the head during animation.
  vec2 cell=floor(mouth*vec2(1700.,790.));
  float grain=fract(sin(dot(cell,vec2(41.13,19.87)))*9271.57);
  float strand=mix(.56,1.,smoothstep(.16,.76,grain));
  vec3 pigment=mix(vec3(.045,.025,.016),uploadedHairColor,uploadedHairActive*.27);
  float pigmentLight=max(.015,dot(pigment,luminance));
  vec3 hairHue=mix(vec3(1.),pigment/pigmentLight,.66);
  vec3 beardLight=result*mix(vec3(.44),hairHue*.59,.48);
  result=mix(result,beardLight,clamp(density*area*strand,0.,.91));
 }
 return result;
}
`;

function makeFaceState(mesh, model, reference) {
  const source = mesh.material;
  const material = source.clone();
  // Foot-contact revisions can translate the full head and its bind rig.
  const neck = mesh.skeleton.bones.findIndex(bone => bone.name === 'Bip01_Neck');
  const landmarkOffset = reference.bindNeckY !== undefined && neck >= 0
    ? mesh.skeleton.boneInverses[neck].clone().invert().elements[13] - reference.bindNeckY : 0;
  const uniforms = {
    uploadedMouth: { value: new Vector3(...reference.mouth) },
    uploadedScalp: { value: new Vector3(...reference.scalp) },
    uploadedChin: { value: reference.chin },
    uploadedNeck: { value: reference.neck },
    uploadedLandmarkOffset: { value: landmarkOffset },
    uploadedMouthSlope: { value: (reference.eyeR[1] - reference.eyeL[1]) / (reference.eyeR[0] - reference.eyeL[0]) * .45 },
    uploadedEyeL: { value: new Vector3(...reference.eyeL) },
    uploadedEyeR: { value: new Vector3(...reference.eyeR) },
    uploadedBareSkin: { value: new Color(reference.skin) },
    uploadedSkinGain: { value: new Color(1, 1, 1) },
    uploadedHairColor: { value: new Color() },
    uploadedEyeColor: { value: new Color() },
    uploadedSkinActive: { value: 0 },
    uploadedHairActive: { value: 0 },
    uploadedEyesActive: { value: 0 },
    uploadedFacialHair: { value: 0 },
    uploadedNativeBeard: { value: reference.nativeBeard ? 1 : 0 },
  };
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ${skinZoneAttribute};\nvarying vec3 uploadedRestPosition;\nvarying float uploadedArmSkin;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nuploadedRestPosition=position;\nuploadedArmSkin=${skinZoneAttribute};`);
    const declarations = Object.entries(uniforms).map(([key, uniform]) => `uniform ${typeof uniform.value === 'number' ? 'float' : 'vec3'} ${key};`).join('\n');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 uploadedRestPosition;\nvarying float uploadedArmSkin;\n${declarations}\n${faceShader}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=uploadedProfileColor(diffuseColor.rgb,0.);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance=uploadedProfileColor(totalEmissiveRadiance,1.);\n#endif');
  };
  material.customProgramCacheKey = () => `${source.customProgramCacheKey()}-uploaded-face-${model}`;
  mesh.material = material;
  return { source, material, uniforms };
}

/** Apply reversible grooming to the existing scanned surface. */
export function setUploadedProfileFace(root, model, details = {}, hair = {}) {
  const reference = scanFaces[model];
  if (!reference) return;
  const skin = colorValue(details?.skin);
  const hairColor = colorValue(hair?.color);
  const eyes = colorValue(details?.eyes);
  const groom = facialHairStyles[details?.facialHair] ?? 0;
  root?.traverse(mesh => {
    if (!mesh.isSkinnedMesh || !mesh.material?.map || mesh.material.name !== 'Material_0') return;
    let state = faceState.get(mesh);
    if (!state && !skin && !hairColor && !eyes && !groom) return;
    addNativeSkinZone(mesh, reference);
    if (!state || (mesh.material !== state.material && mesh.material !== state.source)) {
      state?.material.dispose();
      state = makeFaceState(mesh, model, reference);
      faceState.set(mesh, state);
    } else if (mesh.material === state.source) mesh.material = state.material;
    const { uniforms } = state;
    uniforms.uploadedSkinActive.value = skin ? 1 : 0;
    if (skin) {
      const color = uniforms.uploadedSkinGain.value.set(skin);
      const original = uniforms.uploadedBareSkin.value;
      color.setRGB(color.r / original.r, color.g / original.g, color.b / original.b);
    }
    uniforms.uploadedHairActive.value = hairColor ? 1 : 0;
    if (hairColor) uniforms.uploadedHairColor.value.set(hairColor);
    uniforms.uploadedEyesActive.value = eyes ? 1 : 0;
    if (eyes) uniforms.uploadedEyeColor.value.set(eyes);
    uniforms.uploadedFacialHair.value = groom;
  });
}
