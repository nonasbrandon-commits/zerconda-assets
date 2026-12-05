import {
 Float32BufferAttribute, MathUtils, Matrix3, Vector3,
} from "three";
import {createOptionThreeHair} from "./male-option-three-hair.js";

const {smoothstep}=MathUtils;
const HEAD_CROP="Option 3 fitted close curls";
const interval=(value,low,high,end,finish)=>smoothstep(value,low,high)*(1-smoothstep(value,end,finish));

function refitFace(point, shift) {
 const x=Math.abs(point.x), y=point.y, z=point.z;
 const front=smoothstep(z,.035,.118);
 const side=Math.sign(point.x);

 // Add volume along the masseter and carry the curve into the chin.
 // The ear attachment, neck collar and scalp keep their native shape.
 const sideJaw=interval(x,.022,.042,.057,.072)
  *interval(y,1.491,1.521,1.555,1.585)*front;
 const outerChin=interval(x,.010,.023,.036,.052)
  *interval(y,1.493,1.514,1.531,1.550)*smoothstep(z,.090,.132);
 const chin=(1-smoothstep(x,.016,.041))*interval(y,1.489,1.508,1.525,1.548)
  *smoothstep(z,.077,.113);
 const underChin=(1-smoothstep(x,.032,.073))*interval(y,1.477,1.494,1.502,1.520)
  *smoothstep(z,.062,.104);
 shift.x=side*(.0059*sideJaw+.0035*outerChin);
 shift.y=-.0024*sideJaw-.0018*chin;
 shift.z=.0046*sideJaw+.0015*outerChin+.0013*chin+.0038*underChin;
 const cheekWidth=interval(x,.025,.040,.058,.074);
 const cheekDepth=interval(z,.064,.095,.126,.147);
 const cheekbone=cheekWidth*cheekDepth*interval(y,1.578,1.594,1.602,1.615);
 const cheekHollow=cheekWidth*cheekDepth*interval(y,1.541,1.556,1.571,1.588);
 const jawAngle=interval(x,.036,.050,.063,.074)*interval(z,.045,.065,.102,.129)
  *interval(y,1.505,1.520,1.537,1.556);
 shift.x+=side*(.00165*jawAngle-.00125*cheekHollow);
 shift.z+=.0019*cheekbone-.00155*cheekHollow;

 // Support the nasal dorsum through the tip, tapering into the nasal
 // sidewalls while leaving the nostril sill and philtrum out of the fit.
 const radix=(1-smoothstep(x,.007,.022))
  *interval(y,1.594,1.605,1.617,1.640)*smoothstep(z,.129,.153);
 const dorsum=(1-smoothstep(x,.008,.023))
  *interval(y,1.578,1.590,1.604,1.621)*smoothstep(z,.134,.153);
 const tip=(1-smoothstep(x,.0055,.0185))
  *interval(y,1.573,1.581,1.586,1.601)*smoothstep(z,.148,.163);
 const alarShoulder=interval(x,.009,.013,.017,.024)
  *interval(y,1.575,1.582,1.590,1.603)*smoothstep(z,.138,.154);
 shift.z+=.0022*radix+.0036*dorsum+.0027*tip+.0007*alarShoulder;
 shift.y+=.00025*tip;
 shift.x-=side*.00038*alarShoulder;

 // Shorten the protruding lips together around their native part line.
 const lips=(1-smoothstep(x,.018,.043))*interval(y,1.525,1.539,1.555,1.570)
  *smoothstep(z,.134,.151);
 const corners=interval(x,.010,.019,.026,.038)
  *interval(y,1.535,1.542,1.551,1.564)*smoothstep(z,.128,.143);
 shift.x-=point.x*(.060*lips+.105*corners);
 const upperLip=(1-smoothstep(Math.abs(y-1.5529),.0022,.0060))*smoothstep(y,1.5503,1.5520);
 const lowerLip=(1-smoothstep(Math.abs(y-1.5446),.0022,.0066))*(1-smoothstep(y,1.5473,1.5491));
 shift.y+=lips*(-(y-1.5484)*.10-.0010*upperLip+.0011*lowerLip);
 shift.z-=.0054*lips;

 // Keep the skinned eyeballs exactly in place and relax the upper lid
 // over the iris instead of making the full eyeball rim visible.
 const lids=(1-smoothstep(Math.abs(x-.0308),.0095,.0168))*smoothstep(z,.123,.138);
 const upper=(1-smoothstep(Math.abs(y-1.6230),.0015,.0069))*smoothstep(y,1.6192,1.6215);
 const lower=(1-smoothstep(Math.abs(y-1.6144),.0016,.0069))*(1-smoothstep(y,1.6163,1.6190));
 shift.y+=lids*(.00091*upper+.00042*lower);
 // Bring the lower lid forward only along its inner roll.
 shift.z+=lids*.00058*lower;
 return shift;
}

function reshapeSkinnedMesh(mesh, displacement) {
 const old=mesh.geometry;
 const source=old.attributes.position;
 const geometry=old.clone();
 const position=new Float32BufferAttribute(source.count*3,3);

 const matrix=new Matrix3();
 const vertex=new Vector3(),posed=new Vector3(),delta=new Vector3(),origin=new Vector3();
 const ax=new Vector3(),ay=new Vector3(),az=new Vector3();
 const changed=new Set();
 mesh.skeleton.update();

 for (let i=0;i<source.count;i++) {
  vertex.fromBufferAttribute(source,i);
  mesh.getVertexPosition(i,posed).applyMatrix4(mesh.matrixWorld);
  displacement(posed,delta.set(0,0,0));
  if(delta.lengthSq()>1e-11){
   mesh.applyBoneTransform(i,origin.copy(vertex)).applyMatrix4(mesh.matrixWorld);
   mesh.applyBoneTransform(i,ax.copy(vertex).setX(vertex.x+1)).applyMatrix4(mesh.matrixWorld).sub(origin);
   mesh.applyBoneTransform(i,ay.copy(vertex).setY(vertex.y+1)).applyMatrix4(mesh.matrixWorld).sub(origin);
   mesh.applyBoneTransform(i,az.copy(vertex).setZ(vertex.z+1)).applyMatrix4(mesh.matrixWorld).sub(origin);
   matrix.set(ax.x,ay.x,az.x,ax.y,ay.y,az.y,ax.z,ay.z,az.z);
   if(Math.abs(matrix.determinant())>1e-10){
    vertex.add(delta.applyMatrix3(matrix.invert()));
    changed.add(i);
   }
  }
  position.setXYZ(i,vertex.x,vertex.y,vertex.z);
 }
 if(!changed.size){geometry.dispose();return}
 geometry.setAttribute("position",position);
 const priorNormals=geometry.attributes.normal?.clone();
 if(priorNormals){
  geometry.setAttribute("normal",new Float32BufferAttribute(source.count*3,3));
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  const index=geometry.index;
  const dirty=new Set(changed);
  const count=index?.count??source.count;
  for(let i=0;i<count;i+=3){
   const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
   if(changed.has(a)||changed.has(b)||changed.has(c)){dirty.add(a);dirty.add(b);dirty.add(c)}
  }
  // glTF repeats positions at atlas seams. Smooth the recalculated
  // normal across those repeats without changing their texture islands.
  const seams=new Map();
  for(const i of dirty){
   const key=[source.getX(i),source.getY(i),source.getZ(i)].map(value=>Math.round(value*95000)).join(",");
   const group=seams.get(key);
   if(group)group.push(i);
   else seams.set(key,[i]);
  }
  const summed=new Vector3(),spare=new Vector3();
  for(const group of seams.values()){
   summed.set(0,0,0);
   for(const i of group)summed.add(spare.fromBufferAttribute(normals,i));
   summed.normalize();
   for(const i of group){
    spare.fromBufferAttribute(priorNormals,i).lerp(summed,.76).normalize();
    normals.setXYZ(i,spare.x,spare.y,spare.z);
   }
  }
  for(let i=0;i<normals.count;i++)if(!dirty.has(i))normals.setXYZ(i,priorNormals.getX(i),priorNormals.getY(i),priorNormals.getZ(i));
 }
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 mesh.geometry=geometry;
}

function designBrow(point,shift) {
 const x=Math.abs(point.x), y=point.y;
 const envelope=interval(x,.010,.025,.046,.059);
 const ridge=1.6288+.0015*(1-smoothstep(Math.abs(x-.032),.006,.019));
 const inner=1-smoothstep(.019,.040,x);
 const tail=smoothstep(.039,.057,x);
 shift.y=envelope*((y-ridge)*.075+.0006+.00035*inner+.0007*tail);
 return shift;
}

function fitCollar(point,shift) {
 const x=Math.abs(point.x),y=point.y;
 shift.y=.0024*interval(y,1.433,1.459,1.493,1.500)*(1-smoothstep(x,.066,.118));
 return shift;
}

function prepareNaturalBrows(mesh) {
 const material=mesh.material.clone();
 material.color.set("#433024");
 material.userData.optionThreeDefault=material.color.toArray();
 material.roughness=.82;
 material.opacity=.97;
 material.transparent=true;
 material.depthWrite=false;
 material.alphaTest=.055;
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
#ifdef USE_MAP
float browDense=smoothstep(.13,.58,diffuseColor.a);
float browAngle=1137.*vMapUv.x+1564.*vMapUv.y+.44*sin(171.*vMapUv.y);
float browFiber=smoothstep(-.71,.64,sin(browAngle));
diffuseColor.a=mix(diffuseColor.a,browDense,.67)*mix(.76,1.,browFiber);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*mix(.77,1.10,browFiber),.60);
#endif
`);
 };
 material.customProgramCacheKey=()=>"option-three-natural-brows";
 mesh.material=material;
}

export function prepareOptionThreeLikeness(root) {
 if(root.userData.optionThreeReference)return;
 const body=root.getObjectByName("Body");
 if(!body?.isSkinnedMesh||body.material?.name!=="Skin")return;
 root.updateWorldMatrix(true,true);
 reshapeSkinnedMesh(body,refitFace);
 const brows=root.getObjectByName("Eyebrows");
 if(brows?.isSkinnedMesh)reshapeSkinnedMesh(brows,designBrow);
 const tee=root.getObjectByName("option742_top_tee");
 if(tee?.isSkinnedMesh)reshapeSkinnedMesh(tee,fitCollar);
 body.material=body.material.clone();
 body.material.color.multiply({r:.735,g:.638,b:.539});
 body.material.userData.optionThreeDefault=body.material.color.toArray();
 body.material.roughness=.72;
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(mesh.material?.name==="Iris"){
   mesh.material=mesh.material.clone();
   mesh.material.color.set("#634325").multiplyScalar(1.95);
   mesh.material.userData.optionThreeDefault=mesh.material.color.toArray();
  }else if(mesh.material?.name==="Eye"){
   mesh.material=mesh.material.clone();
   mesh.material.color.multiply({r:.95,g:.87,b:.81});
   mesh.material.roughness=.41;
  }else if(mesh.material?.name==="Eyebrow"){
   prepareNaturalBrows(mesh);
  }
 });
 createOptionThreeHair(body);
 root.userData.optionThreeReference=true;
}

export function applyOptionThreeReferenceHair(root,hair) {
 const crop=root.getObjectByName(HEAD_CROP);
 if(!crop)return;
 crop.visible=hair.style==="original";
 if(!crop.visible)return;
 const previous=root.getObjectByName("option742_hair_crop");
 if(previous)previous.visible=false;
 for(const mesh of crop.children)mesh.material.color.set(hair.color||"#151515").multiplyScalar(1.65);
}
