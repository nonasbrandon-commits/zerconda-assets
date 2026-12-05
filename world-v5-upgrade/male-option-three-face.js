import {
 BufferGeometry, DoubleSide, Float32BufferAttribute, Group, MathUtils, Matrix3, Mesh,
 MeshBasicMaterial, MeshStandardMaterial, Raycaster, Vector3,
} from "three";

const {smoothstep}=MathUtils;
const HEAD_CROP="Option 3 fitted close curls";
const FULL_TURN=Math.PI*2;
const interval=(value,low,high,end,finish)=>smoothstep(value,low,high)*(1-smoothstep(value,end,finish));

function lowerFaceAndLids(point, shift) {
 const x=Math.abs(point.x), y=point.y, z=point.z;
 const forward=smoothstep(z,.023,.112);
 const jaw=interval(y,1.482,1.511,1.529,1.563)*smoothstep(x,.026,.054)*forward;
 shift.x=Math.sign(point.x)*.0042*jaw;
 shift.y=-.0013*jaw;
 shift.z=.0017*jaw;

 const chin=(1-smoothstep(x,.017,.043))*interval(y,1.489,1.514,1.526,1.542)*forward;
 shift.z+=.0022*chin;
 shift.y-=.0017*chin;

 const bridge=(1-smoothstep(x,.004,.015))*interval(y,1.572,1.592,1.618,1.637)*smoothstep(z,.121,.159);
 shift.z+=.0016*bridge;

 // Lift the central upper lid and relax the lower lid. The eyeball, cornea,
 // iris atlas, and corners retain their original mesh, weights, and gaze.
 const lateral=1-smoothstep(Math.abs(x-.0307),.0105,.018);
 const exposed=lateral*smoothstep(z,.123,.137);
 const upper=(1-smoothstep(Math.abs(y-1.6225),.0017,.0095))*smoothstep(y,1.617,1.6205);
 const lower=(1-smoothstep(Math.abs(y-1.6145),.0019,.0092))*(1-smoothstep(y,1.617,1.619));
 shift.y+=exposed*(.00165*upper-.00085*lower);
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
  for(let i=0;i<normals.count;i++)if(!dirty.has(i))normals.setXYZ(i,priorNormals.getX(i),priorNormals.getY(i),priorNormals.getZ(i));
 }
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 mesh.geometry=geometry;
}

function designBrow(point,shift) {
 const x=Math.abs(point.x), y=point.y;
 const envelope=interval(x,.012,.025,.047,.059);
 shift.y=(y-1.6278)*.24*envelope+.00055*envelope;
 return shift;
}

function fitCollar(point,shift) {
 const x=Math.abs(point.x),y=point.y;
 shift.y=.0024*interval(y,1.433,1.459,1.493,1.500)*(1-smoothstep(x,.066,.118));
 return shift;
}

function sampleScalp(body) {
 const source=body.geometry;
 const vertices=[];
 const point=new Vector3();
 body.skeleton.update();
 for(let i=0;i<source.attributes.position.count;i++){
  vertices.push(body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld).clone());
 }
 const triangles=[], map=new Map(),xyz=[];
 for(let i=0;i<source.index.count;i+=3){
  const a=source.index.getX(i),b=source.index.getX(i+1),c=source.index.getX(i+2);
  if(Math.min(vertices[a].y,vertices[b].y,vertices[c].y)<1.594)continue;
  for(const v of [a,b,c]){
   if(!map.has(v)){
    map.set(v,xyz.length/3);
    xyz.push(...vertices[v].toArray());
   }
   triangles.push(map.get(v));
  }
 }
 const geometry=new BufferGeometry();
 geometry.setAttribute("position",new Float32BufferAttribute(xyz,3));
 geometry.setIndex(triangles);
 const surface=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}));
 const ray=new Raycaster();
 return {
  point(theta,y) {
   const outward=new Vector3(Math.sin(theta),0,Math.cos(theta));
   const origin=new Vector3(0,y,.049).addScaledVector(outward,.24);
   ray.set(origin,outward.clone().negate());
   const hit=ray.intersectObject(surface,false).find(hit=>hit.distance<.28);
   if(!hit)return null;
   const normal=hit.face.normal.clone();
   if(normal.dot(outward)<0)normal.negate();
   return {point:hit.point,normal,outward};
  },
  dispose(){geometry.dispose();surface.material.dispose()},
 };
}

function lowerHairline(theta) {
 const sweep=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
 return 1.6785-.0095*smoothstep(sweep,.53,.98)-.031*smoothstep(sweep,.94,1.40)
  -.015*smoothstep(sweep,1.83,2.88)+.00085*Math.sin(theta*15)+.00048*Math.sin(theta*33);
}

function createCurlHair(body) {
 const skull=sampleScalp(body);
 const cap={positions:[],indices:[],colors:[]};
 const coils={positions:[],indices:[],colors:[]};
 const transverse=60,vertical=17;
 const top=1.7274;
 const local=body.skeleton.getBoneByName("Bip01_Head");
 if(!local){skull.dispose();return}
 let seed=736289;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296};
 const shade=(target,point,tone)=>{
  target.positions.push(point.x,point.y,point.z);
  target.colors.push(tone,tone,tone);
  return target.positions.length/3-1;
 };

 for(let row=0;row<=vertical;row++){
  const progress=row/vertical;
  for(let col=0;col<transverse;col++){
   const theta=FULL_TURN*col/transverse;
   const low=lowerHairline(theta);
   const y=MathUtils.lerp(low,top,progress);
   const sample=skull.point(theta,y);
   const bulge=MathUtils.lerp(-.0003,.0021,smoothstep(progress,0,.40));
   const point=sample?sample.point.addScaledVector(sample.normal,bulge):new Vector3(0,y,.051);
   const brightness=.72+.23*(1-smoothstep(progress,0,.16));
   shade(cap,point,brightness);
   if(row===0)continue;
   const a=(row-1)*transverse+col,b=(row-1)*transverse+(col+1)%transverse;
   const c=row*transverse+col,d=row*transverse+(col+1)%transverse;
   cap.indices.push(a,b,c,b,d,c);
  }
 }
 const pole=shade(cap,new Vector3(0,1.7313,.051),.72);
 for(let i=0;i<transverse;i++)cap.indices.push(vertical*transverse+i,vertical*transverse+(i+1)%transverse,pole);

 for(let row=-4;row<14;row++){
  const fading=row<0;
  const sites=fading?86:48+(row<7?10:0);
  for(let col=0;col<sites;col++){
   const theta=FULL_TURN*(col+(row%2)*.5+(random()-.5)*.70)/sites;
   const progress=(row+.38+random()*.42)/14;
   const low=lowerHairline(theta);
   const sweep=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
   const taper=smoothstep(sweep,.71,1.07);
   if(fading&&(taper<.1||random()>taper*(.15+(row+4)*.20)))continue;
   const level=fading?low+progress*.047*taper:MathUtils.lerp(low,top,progress);
   const sample=skull.point(theta,level);
   if(!sample)continue;
   const {point,normal,outward}=sample;
   // Skip the ear rim while placing the short follicles at the fade edge.
   if(fading&&Math.abs(point.x)>.074&&level<1.641)continue;
   const span=new Vector3(outward.z,0,-outward.x);
   span.addScaledVector(normal,-span.dot(normal)).normalize();
   const cross=new Vector3().crossVectors(normal,span).normalize();
   const growth=smoothstep(progress,.015,.37);
   const radius=fading?.00042+.00052*random():(.0015+.00165*random())*(.46+.81*growth);
   const height=fading?.00065+.0008*random():(.0024+.0048*random())*(.34+.83*growth);
   const roll=(random()-.5)*1.8;
   const start=coils.positions.length/3;
   const tip=.56+random()*.35;
   const sides=5, steps=9;
   const center=point.clone().addScaledVector(normal,.00035+.0012*growth);
   for(let step=0;step<=steps;step++){
    const age=step/steps;
    const phase=roll+age*FULL_TURN*(.69+.11*tip);
    const waist=radius*(.65+.35*Math.sin(Math.PI*age));
    const direction=span.clone().multiplyScalar(Math.cos(phase)).addScaledVector(cross,Math.sin(phase));
    const knot=center.clone().addScaledVector(direction,waist).addScaledVector(normal,height*(.2+.8*Math.sin(Math.PI*age)));
    const tube=(fading?.00020+.00014*tip:(.0004+.00046*tip)*(.64+.40*growth))*(.80+.20*Math.sin(Math.PI*age));
    for(let s=0;s<sides;s++){
     const around=FULL_TURN*s/sides;
     shade(coils,knot.clone().addScaledVector(direction,tube*Math.cos(around)).addScaledVector(normal,tube*Math.sin(around)),
      tip*(.81+.22*Math.sin(Math.PI*age)));
     if(step===0)continue;
     const a=start+(step-1)*sides+s,b=start+(step-1)*sides+(s+1)%sides;
     const c=start+step*sides+s,d=start+step*sides+(s+1)%sides;
     coils.indices.push(a,c,b,b,c,d);
    }
   }
  }
 }
 skull.dispose();
 local.updateWorldMatrix(true,false);
 const fromWorld=local.matrixWorld.clone().invert();
 const group=new Group();
 group.name=HEAD_CROP;
 group.visible=false;
 local.add(group);
 for(const [label,part] of [["Close tapered scalp",cap],["Short curl fibers",coils]]){
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(part.positions,3));
  geometry.setAttribute("color",new Float32BufferAttribute(part.colors,3));
  geometry.setIndex(part.indices);
  geometry.applyMatrix4(fromWorld);
  geometry.computeVertexNormals();
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
   color:"#151515",roughness:.76,metalness:0,vertexColors:true,side:DoubleSide,
  }));
  mesh.name=label;
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  group.add(mesh);
 }
}

export function prepareOptionThreeLikeness(root) {
 if(root.userData.optionThreeReference)return;
 const body=root.getObjectByName("Body");
 if(!body?.isSkinnedMesh||body.material?.name!=="Skin")return;
 root.updateWorldMatrix(true,true);
 reshapeSkinnedMesh(body,lowerFaceAndLids);
 const brows=root.getObjectByName("Eyebrows");
 if(brows?.isSkinnedMesh)reshapeSkinnedMesh(brows,designBrow);
 const tee=root.getObjectByName("option742_top_tee");
 if(tee?.isSkinnedMesh)reshapeSkinnedMesh(tee,fitCollar);
 body.material=body.material.clone();
 body.material.color.multiply({r:.88,g:.83,b:.71});
 body.material.userData.optionThreeDefault=body.material.color.toArray();
 body.material.roughness=.69;
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  if(mesh.material?.name==="Iris"){
   mesh.material=mesh.material.clone();
   mesh.material.color.set("#6e4b2b").multiplyScalar(1.95);
   mesh.material.userData.optionThreeDefault=mesh.material.color.toArray();
  }else if(mesh.material?.name==="Eyebrow"){
   mesh.material=mesh.material.clone();
   mesh.material.color.set("#35221a");
   mesh.material.userData.optionThreeDefault=mesh.material.color.toArray();
  }
 });
 createCurlHair(body);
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
