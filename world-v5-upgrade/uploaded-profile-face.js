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
  original: 0, none: 0, stubble: 2, 'heavy-stubble': 3, mustache: 4, goatee: 5,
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

const shavedNormalAttribute = 'uploadedShavedNormal';

function addShavedNormals(geometry, reference, landmarkOffset) {
  if (geometry.hasAttribute(shavedNormalAttribute)) return;
  const { position, normal } = geometry.attributes;
  // Scan triangulation was hidden by the captured beard. Soften its lower
  // jaw normals under the new surface without moving any likeness geometry.
  const normals = new Float32Array(position.count * 3);
  const bins = new Map();
  const affected = [];
  const spacing = .014;
  const index = (x, y, z) => x * 16384 + y * 128 + z;
  const limit = .034 ** 2;
  const [mx, my, mz] = reference.mouth;
  const source = new Vector3();
  for (let vertex = 0; vertex < position.count; vertex++) {
    source.fromBufferAttribute(normal, vertex).toArray(normals, vertex * 3);
    const x = position.getX(vertex), y = position.getY(vertex) - landmarkOffset, z = position.getZ(vertex);
    if (Math.abs(x - mx) > .105 || y < my - .123 || y > my + .018 || z < mz - .119) continue;
    const bx = Math.floor(x / spacing), by = Math.floor(y / spacing), bz = Math.floor(z / spacing);
    const point = { vertex, x, y, z, bx, by, bz, normal: source.clone() };
    const cell = index(bx, by, bz);
    if (!bins.has(cell)) bins.set(cell, []);
    bins.get(cell).push(point);
    affected.push(point);
  }
  const smooth = new Vector3();
  for (const point of affected) {
    const { vertex, x, y, z, bx, by, bz, normal: native } = point;
    const side = Math.abs(x - mx);
    const distance = my - y;
    const strength = Math.min(1, Math.max(0, (distance - .015) / .023),
      Math.max(0, (.094 - side) / .024), Math.max(0, (z - mz + .109) / .033),
      Math.max(0, (.113 - distance) / .022));
    if (!strength) continue;
    smooth.set(0, 0, 0);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
      for (const near of bins.get(index(bx + dx, by + dy, bz + dz)) ?? []) {
        const squared = (x - near.x) ** 2 + (y - near.y) ** 2 + (z - near.z) ** 2;
        if (squared >= limit) continue;
        smooth.addScaledVector(near.normal, (1 - squared / limit) ** 2 * Math.max(0, native.dot(near.normal)));
      }
    }
    if (smooth.lengthSq() > 1e-6) smooth.normalize().lerp(native, 1 - strength * .82).normalize().toArray(normals, vertex * 3);
  }
  geometry.setAttribute(shavedNormalAttribute, new BufferAttribute(normals, 3));
}

const faceShader = `
float uploadedOval(vec2 p, vec2 center, vec2 radius) {
 return 1.-smoothstep(.75,1.,length((p-center)/radius));
}
float uploadedHairHash(vec2 p) {
 vec3 value=fract(vec3(p.xyx)*.1031);
 value+=dot(value,value.yzx+33.33);
 return fract((value.x+value.y)*value.z);
}
vec2 uploadedMouthPoint(vec3 p) {
 vec2 mouth=p.xy-uploadedMouth.xy;
 mouth.y-=mouth.x*uploadedMouthSlope;
 return mouth;
}
float uploadedLips(vec2 mouth) {
 float width=mix(.036,.032,uploadedNativeBeard);
 float lipHeight=mix(.010,.012,uploadedNativeBeard);
 return uploadedOval(mouth,vec2(0.,-.003),vec2(width,lipHeight));
}
float uploadedShaveMask(vec3 p,vec2 mouth,float lip) {
 if(uploadedNativeBeard<.5) return 0.;
 float side=abs(mouth.x);
 float front=smoothstep(uploadedMouth.z-.102,uploadedMouth.z-.042,p.z);
 float cheek=1.-smoothstep(.69,1.,length((mouth-vec2(-.001,-.039))/vec2(.076,.068)));
 float chin=1.-smoothstep(.67,1.,length((mouth-vec2(-.003,-.069))/vec2(.073,.044)));
 float corner=uploadedOval(vec2(side,mouth.y),vec2(.035,-.013),vec2(.016,.037));
 float strip=(1.-smoothstep(.029,.048,side))*smoothstep(.003,.011,mouth.y)*(1.-smoothstep(.026,.033,mouth.y));
 float nostril=smoothstep(.026,.035,mouth.y)*(1.-smoothstep(.009,.024,side));
 return max(max(cheek,chin),max(corner,strip))*front*(1.-lip)*(1.-nostril);
}
vec3 uploadedShavedColor(vec3 original,vec2 mouth,float shave) {
 if(shave<.001) return original;
 // Borrow only visible, clean cheek skin from the same photograph. The two
 // patches supply native pore pigment and keep this scan's warm age tones.
 vec2 spread=clamp(mouth*vec2(7.,5.),vec2(-.42,-.46),vec2(.42,.19));
 vec2 left=vec2(.1986,.1368)+vec2(spread.y*.007,-spread.x*.010);
 vec2 right=vec2(.2594,.3404)+vec2(spread.x*.009,-spread.y*.012);
 vec3 donor=mix(texture2D(uploadedOriginalMap,left).rgb,texture2D(uploadedOriginalMap,right).rgb,smoothstep(-.055,.055,mouth.x));
 float warmth=1.-smoothstep(-.081,-.038,mouth.y);
 float cheek=1.-smoothstep(.024,.080,abs(mouth.x));
 float underNose=uploadedOval(mouth,vec2(-.001,.020),vec2(.023,.014));
 float lowerLip=uploadedOval(mouth,vec2(-.001,-.018),vec2(.025,.009));
 float corner=uploadedOval(vec2(abs(mouth.x),mouth.y),vec2(.035,-.005),vec2(.010,.022));
 vec3 shade=mix(vec3(.82,.78,.78),vec3(.80,.76,.77),warmth)*(1.-.13*lowerLip-.068*corner-.13*underNose+.04*cheek);
 float grain=mix(.988,1.015,uploadedHairHash(floor((mouth+vec2(.2))*5200.)));
 return mix(original,donor*shade*grain,shave);
}
float uploadedWhiskers(vec3 p,vec2 mouth,float density) {
 // Use rest coordinates, including the wrapped side depth, so the pattern
 // follows the skin and stays finely spaced from the jaw to the upper lip.
 vec2 coords=vec2(mouth.x+(uploadedMouth.z-p.z)*sign(mouth.x)*.44,mouth.y);
 vec2 q=coords*vec2(1770.,1360.);
 vec2 cell=floor(q);
 vec2 within=fract(q)-.5;
 float seed=uploadedHairHash(cell);
 float slope=mix(-.48,.48,uploadedHairHash(cell+vec2(12.,7.)))-sign(coords.x)*.30;
 float strandX=abs(within.x-within.y*slope-(seed-.5)*.42);
 float strandLength=mix(.12,.36,seed);
 float antialias=clamp(max(length(fwidth(q)),.06)*.45,.035,.32);
 float strand=(1.-smoothstep(.015,.094+antialias,strandX))*
  (1.-smoothstep(strandLength,strandLength+antialias,abs(within.y+.05)));
 float aggregate=mix(strand,.20,clamp(antialias*2.,0.,.61));
 return clamp(density*(aggregate*.62+(density*density)*(.48+seed*.17)),0.,.91);
}
float uploadedIrisMask(vec3 p, vec3 eye) {
 vec2 point=p.xy-eye.xy;
 float d=length(point/vec2(.0065,.0059));
 float pupil=smoothstep(.28,.46,d);
 return pupil*(1.-smoothstep(.74,1.0,d))*(1.-smoothstep(.007,.019,abs(p.z-eye.z)));
}
vec3 uploadedProfileColor(vec3 nativeColor, float emissivePass) {
 if(uploadedSkinActive+uploadedHairActive+uploadedEyesActive+uploadedFacialHair+uploadedNativeBeard<.5) return nativeColor;
 vec3 p=uploadedRestPosition;
 p.y-=uploadedLandmarkOffset;
 vec2 mouth=uploadedMouthPoint(p);
 float lip=uploadedLips(mouth);
 float shave=uploadedShaveMask(p,mouth,lip);
 if(emissivePass<.5) nativeColor=uploadedShavedColor(nativeColor,mouth,shave);
 else nativeColor*=1.-shave;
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
 float forward=smoothstep(uploadedMouth.z-.114,uploadedMouth.z-.045,p.z);
 float nose=smoothstep(.024,.033,mouth.y)*(1.-smoothstep(.014,.025,abs(mouth.x)));
 float noseExclusion=1.-nose;
 float aboveChin=smoothstep(uploadedChin-.022,uploadedChin+.002,p.y);
 float moustacheWing=abs(mouth.x);
 float moustacheWidth=1.-smoothstep(.024,.039,moustacheWing);
 float moustacheTop=.019+.006*uploadedOval(vec2(moustacheWing,0.),vec2(.014,0.),vec2(.024,1.));
 float moustacheBottom=.006-.004*smoothstep(.018,.039,moustacheWing);
 float mustache=moustacheWidth*smoothstep(moustacheBottom-.002,moustacheBottom+.003,mouth.y)*
  (1.-smoothstep(moustacheTop-.004,moustacheTop+.003,mouth.y))*noseExclusion;
 mustache*=mix(.74,1.,smoothstep(.001,.008,moustacheWing));
 float goateeWidth=mix(.020,.032,smoothstep(.015,.044,-mouth.y));
 float goatee=(1.-smoothstep(goateeWidth*.68,goateeWidth,abs(mouth.x)))*
  smoothstep(-.073,-.059,mouth.y)*(1.-smoothstep(-.020,-.011,mouth.y));
 float jaw=uploadedOval(mouth,vec2(0.,-.028),vec2(.068,.052));
 float sideburn=uploadedOval(vec2(abs(mouth.x)-max(mouth.y+.017,0.)*.36,mouth.y),vec2(.054,.022),vec2(.017,.043));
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
  float area=(1.-lip)*aboveChin*head;
  float style=uploadedFacialHair;
  float density=0.;
  if(style>1.5&&style<3.5) density=max(beardArea,mustache)*mix(.31,.58,step(2.5,style));
  if(style>3.5&&style<4.5) density=mustache*.99;
  if(style>4.5&&style<5.5) density=goatee*.95;
  if(style>5.5&&style<6.5) density=max(mustache,goatee)*.99;
  if(style>6.5) {
   float thick=smoothstep(7.,9.,style);
   float coat=uploadedOval(mouth,vec2(0.,-.032),vec2(.064+.012*thick,.049+.013*thick));
   density=max(max(coat,jaw*.65),max(mustache,sideburn*.84))*mix(.87,1.,thick);
  }
  float side=1.-smoothstep(.079,.102,abs(mouth.x));
  float dark=uploadedWhiskers(p,mouth,density*area*side*forward);
  vec3 pigment=mix(vec3(.037,.020,.014),uploadedHairColor,uploadedHairActive*.34);
  float pigmentLight=max(.022,dot(pigment,luminance));
  vec3 hairHue=mix(vec3(1.),pigment/pigmentLight,.49);
  float hairLight=mix(.18,.47,smoothstep(.075,.45,pigmentLight));
  vec3 beardLight=result*hairHue*hairLight;
  result=mix(result,beardLight,dark);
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
    uploadedOriginalMap: { value: source.map },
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
    if (reference.nativeBeard) shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 ${shavedNormalAttribute};\nuniform float uploadedNativeBeard;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,${shavedNormalAttribute},uploadedNativeBeard);`);
    const declarations = Object.entries(uniforms).map(([key, uniform]) => `uniform ${uniform.value.isTexture ? 'sampler2D' : typeof uniform.value === 'number' ? 'float' : 'vec3'} ${key};`).join('\n');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 uploadedRestPosition;\nvarying float uploadedArmSkin;\n${declarations}\n${faceShader}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=uploadedProfileColor(diffuseColor.rgb,0.);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance=uploadedProfileColor(totalEmissiveRadiance,1.);\n#endif');
    if (reference.nativeBeard) shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 uploadedBasePosition=uploadedRestPosition-vec3(0.,uploadedLandmarkOffset,0.);
vec2 uploadedBaseMouth=uploadedMouthPoint(uploadedBasePosition);
float uploadedShavedNormalMix=uploadedShaveMask(uploadedBasePosition,uploadedBaseMouth,uploadedLips(uploadedBaseMouth));
if(uploadedShavedNormalMix>.001) normal=normalize(mix(normal,nonPerturbedNormal,uploadedShavedNormalMix*.30));`);
  };
  material.customProgramCacheKey = () => `${source.customProgramCacheKey()}-uploaded-clean-face-${model}`;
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
    if (!state && !reference.nativeBeard && !skin && !hairColor && !eyes && !groom) return;
    addNativeSkinZone(mesh, reference);
    if (!state || (mesh.material !== state.material && mesh.material !== state.source)) {
      state?.material.dispose();
      state = makeFaceState(mesh, model, reference);
      faceState.set(mesh, state);
    } else if (mesh.material === state.source) mesh.material = state.material;
    const { uniforms } = state;
    if (reference.nativeBeard) addShavedNormals(mesh.geometry, reference, uniforms.uploadedLandmarkOffset.value);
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
