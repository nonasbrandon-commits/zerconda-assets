import {
 BoxGeometry, BufferGeometry, DataTexture, Float32BufferAttribute, Group, Matrix4, Mesh,
 LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat,
 RepeatWrapping, RGBAFormat, SRGBColorSpace, Vector3,
} from "three";
import {STARTER_LEFT_HAND} from "./starter-profile-hands.js";

const WATCH_NAME="Starter fitted watch";
const TURN=2*Math.PI;
const SEGMENTS=64;
const BAND_PROFILE=[
 [-.0095,.00075],[-.00865,.00175],[-.0068,.00195],[0,.0017],
 [.0068,.00195],[.00865,.00175],[.0095,.00075],
];

function strapSkin() {
 const width=512,height=96;
 const grainPixels=new Uint8Array(width*height);
 const leatherPixels=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x;
  const noise=(Math.imul(i+1,2654435761)>>>24)/255-.5;
  const edge=Math.min(y,height-1-y);
  const stitched=Math.abs(edge-10)<=2 && x%11>=3 && x%11<=6;
  const channel=23+Math.round(4*noise)+(edge<6?3:0)-(edge===13?3:0);
  leatherPixels[4*i]=stitched?52:channel+1;
  leatherPixels[4*i+1]=stitched?49:channel;
  leatherPixels[4*i+2]=stitched?46:channel-1;
  leatherPixels[4*i+3]=255;
  grainPixels[i]=128+Math.round(noise*19)+(stitched?9:0);
 }
 const color=new DataTexture(leatherPixels,width,height,RGBAFormat);
 color.colorSpace=SRGBColorSpace;
 const grain=new DataTexture(grainPixels,width,height,RedFormat);
 for(const texture of [color,grain]){
  texture.wrapS=RepeatWrapping;
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
 }
 return new MeshStandardMaterial({
  name:"Stitched black leather",color:"#ffffff",roughness:.62,metalness:0,
  map:color,bumpMap:grain,bumpScale:.000055,
 });
}

/** Place the watch case and wrap the strap around the left wrist's skinned surface. */
export function fitStarterWatch(root, caseScene) {
 const hand=root.getObjectByName(STARTER_LEFT_HAND);
 const wrist=hand?.skeleton.getBoneByName("Bip01_L_Hand");
 const forearm=wrist?.parent;
 const previous=root.getObjectByName(WATCH_NAME);
 if(!forearm||(!caseScene&&!previous?.userData.fittedWatch))return false;

 root.updateMatrixWorld(true);
 const wristPoint=wrist.getWorldPosition(new Vector3());
 const axis=wristPoint.clone().sub(forearm.getWorldPosition(new Vector3())).normalize();
 const outward=new Vector3(1,0,0).transformDirection(root.matrixWorld);
 outward.addScaledVector(axis,-outward.dot(axis)).normalize();
 if(axis.lengthSq()<.5||outward.lengthSq()<.5)return false;
 const across=axis.clone().cross(outward).normalize();
 const basis=new Matrix4().makeBasis(across,axis,outward);
 const scale=root.getWorldScale(new Vector3()).y;
 const origin=wristPoint.clone().addScaledVector(axis,-.0165*scale);
 const sections=wristSections(hand,basis,origin,scale);
 const middle=sections[Math.floor(sections.length/2)];
 if(middle.length<8)return false;

 // Center the face over the measured dorsal surface, leaving the strap between steel and skin.
 const center=middle.reduce((sum,point)=>sum.add(point),new Vector3()).divideScalar(middle.length);
 const contours=sections.map(section=>sectionProfile(section.length>=8?section:middle,center));
 const strapGeometry=buildStrap(contours);
 const dorsal=contours[Math.floor(contours.length/2)](0);
 if(!(dorsal>.007&&dorsal<.07)){
  strapGeometry.dispose();
  return false;
 }

 let watch=previous;
 if(!watch?.userData.fittedWatch){
  watch=new Group();
  watch.name=WATCH_NAME;
  watch.userData.fittedWatch=true;
  const watchCase=caseScene.clone(true);
  watchCase.name="Graphite field watch and crystal";
  // The glTF dial faces up. Point it outward and place its lugs along the strap.
  watchCase.rotation.set(Math.PI/2,0,Math.PI/2,"ZYX");
  watch.add(watchCase);
  const strap=new Mesh(strapGeometry,strapSkin());
  strap.name="Wrist-fitted rubber strap";
  watch.add(strap);
  const clasp=new Mesh(new BoxGeometry(.0062,.0198,.0024),
   new MeshStandardMaterial({name:"Brushed stainless strap clasp",color:"#8a8b8d",roughness:.37,metalness:.54}));
  clasp.name="Strap clasp";
  watch.add(clasp);
  previous?.removeFromParent();
 }else{
  const strap=watch.getObjectByName("Wrist-fitted rubber strap");
  strap.geometry.dispose();
  strap.geometry=strapGeometry;
 }

 watch.getObjectByName("Graphite field watch and crystal").position.z=dorsal+.00175;
 const claspAngle=2.8;
 const claspRadius=contours[Math.floor(contours.length/2)](claspAngle)+.00175;
 const clasp=watch.getObjectByName("Strap clasp");
 clasp.rotation.y=claspAngle;
 clasp.position.set(Math.sin(claspAngle)*claspRadius,0,Math.cos(claspAngle)*claspRadius);
 watch.removeFromParent();
 watch.position.copy(origin).addScaledVector(across,center.x*scale).addScaledVector(outward,center.z*scale);
 watch.quaternion.setFromRotationMatrix(basis);
 watch.scale.setScalar(scale);
 watch.updateMatrixWorld(true);
 forearm.attach(watch);
 return true;
}

function wristSections(hand,basis,origin,scale) {
 // Intersect the posed triangles with the cross-sections across the band's width.
 const localFromMesh=basis.clone().setPosition(origin).invert().multiply(hand.matrixWorld);
 const point=new Vector3();
 const positions=[];
 hand.skeleton.update();
 for(let vertex=0;vertex<hand.geometry.attributes.position.count;vertex++){
  hand.getVertexPosition(vertex,point).applyMatrix4(localFromMesh).divideScalar(scale);
  positions.push(point.clone());
 }
 const cuts=BAND_PROFILE.map(([height])=>height);
 const sections=cuts.map(()=>[]);
 const triangles=hand.geometry.index.array;
 for(let i=0;i<triangles.length;i+=3){
  const a=positions[triangles[i]],b=positions[triangles[i+1]],c=positions[triangles[i+2]];
  const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y);
  if(low>cuts.at(-1)||high<=cuts[0])continue;
  for(const [index,plane] of cuts.entries()){
   if(plane<low||plane>=high)continue;
   for(const [start,end] of [[a,b],[b,c],[c,a]]){
    if((start.y<=plane)===(end.y<=plane))continue;
    sections[index].push(start.clone().lerp(end,(plane-start.y)/(end.y-start.y)));
   }
  }
 }
 return sections;
}

function sectionProfile(points,center) {
 const samples=points.map(({x,z})=>{
  const u=x-center.x,v=z-center.z;
  return {angle:Math.atan2(u,v),radius:Math.hypot(u,v)};
 }).sort((a,b)=>a.angle-b.angle);
 samples.unshift({...samples.at(-1),angle:samples.at(-1).angle-TURN});
 samples.push({...samples[1],angle:samples[1].angle+TURN});
 return theta=>{
  const angle=theta>Math.PI?theta-TURN:theta;
  let lo=0,hi=samples.length-1;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(samples[mid].angle<=angle)lo=mid;else hi=mid;
  }
  const a=samples[lo],b=samples[hi];
  const ratio=(angle-a.angle)/Math.max(1e-7,b.angle-a.angle);
  return a.radius+(b.radius-a.radius)*ratio;
 };
}

function buildStrap(contours) {
 const points=[],uvs=[],triangles=[];
 const ringSize=SEGMENTS+1;
 const outerRows=BAND_PROFILE.map(([y,thickness],index)=>({y,thickness,index}));
 // Close the inner surface. A rounded edge meets the very slight space under the band.
 const last=outerRows.at(-1);
 const rows=[...outerRows,{...last,y:last.y-.00032,thickness:.00016},
  ...outerRows.slice(1,-1).reverse().map(row=>({...row,thickness:.00016})),
  {...outerRows[0],y:outerRows[0].y+.00032,thickness:.00016}];
 for(const {y,thickness,index} of rows){
  const radiusAt=contours[index];
  for(let i=0;i<=SEGMENTS;i++){
   const angle=i*TURN/SEGMENTS;
   const radius=radiusAt(angle)+thickness;
   points.push(Math.sin(angle)*radius,y,Math.cos(angle)*radius);
   uvs.push(i/SEGMENTS,y/.019+.5);
  }
 }
 for(let row=0;row<rows.length;row++){
  for(let column=0;column<SEGMENTS;column++){
   const a=row*ringSize+column,b=((row+1)%rows.length)*ringSize+column;
   triangles.push(a,a+1,b+1,a,b+1,b);
  }
 }
 const geometry=new BufferGeometry();
 geometry.setAttribute("position",new Float32BufferAttribute(points,3));
 geometry.setAttribute("uv",new Float32BufferAttribute(uvs,2));
 geometry.setIndex(triangles);
 geometry.computeVertexNormals();
 return geometry;
}
