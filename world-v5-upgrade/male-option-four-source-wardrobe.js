import {Color, MathUtils} from "three";

const sourceSwatches=[
 ["optionFourSourceShirt","#204454"],
 ["optionFourSourcePants","#19191b"],
 ["optionFourSourceShoes","#98634b"],
];

const clothing=new WeakMap();

// Leave the supplied albedo intact at the native swatches. Apply user tint
// relative to those swatches while preserving the photographed color variation.
export function tintOptionFourSourceClothing(mesh, color) {
 const source=mesh.material;
 const swatch=sourceSwatches.find(([mark])=>source?.userData[mark]);
 if(!swatch)return false;
 const [type,original]=swatch;
 let state=clothing.get(mesh);
 if(state?.material!==source){
  const tint={value:new Color(1,1,1)};
  const material=source.clone();
  const leather=type==="optionFourSourceShoes";
  material.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile(shader,renderer);
   shader.uniforms.optionFourClothTint=tint;
   shader.fragmentShader=shader.fragmentShader
    .replace("#include <common>","#include <common>\nuniform vec3 optionFourClothTint;")
    .replace("#include <color_fragment>",`#include <color_fragment>
#ifdef USE_MAP
float tintOpacity=${leather?"smoothstep(.023,.11,diffuseColor.r-diffuseColor.b)":"1."};
diffuseColor.rgb*=mix(vec3(1.),optionFourClothTint,tintOpacity);
#endif
`);
  };
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+"-source-cloth-"+type;
  mesh.material=material;
  state={material,tint,baseline:new Color(original)};
  clothing.set(mesh,state);
 }
 const chosen=state.tint.value;
 if(!/^#[\da-f]{6}$/i.test(color||"")||color.toLowerCase()===original)chosen.setRGB(1,1,1);
 else{
  chosen.set(color);
  for(const channel of ["r","g","b"]){
   chosen[channel]=MathUtils.clamp(chosen[channel]/Math.max(.005,state.baseline[channel]),.20,3.35);
  }
 }
 return true;
}
