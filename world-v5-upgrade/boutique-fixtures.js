import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const headGeometry=new THREE.LatheGeometry([
 [0,-1],[.44,-.94],[.66,-.80],[.79,-.59],[.88,-.23],[.95,.15],
 [1,.48],[.91,.73],[.67,.91],[.35,.99],[0,1],
].map(([radius,y])=>new THREE.Vector2(radius,y)),28);
const positions=headGeometry.attributes.position;
for(let i=0;i<positions.count;i++){
 const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
 const forward=Math.max(0,z);
 const nose=.155*Math.exp(-((x*x*34)+((y+.15)**2)*32))*forward;
 const brow=.047*Math.exp(-((y-.20)**2)*50)*forward;
 positions.setXYZ(i,x,y,z+(nose+brow)*forward);
}
headGeometry.computeVertexNormals();
const sphere=new THREE.SphereGeometry(1,14,9);

export function addMannequinHead(parent,material,{height,width,depth,x=0,y,z=0}){
 const head=new THREE.Mesh(headGeometry,material);
 head.name='Sculpted mannequin head';
 head.position.set(x,y,z);head.scale.set(width,height,depth);parent.add(head);
 for(const side of [-1,1]){
  const ear=new THREE.Mesh(sphere,material);
  ear.position.set(x+width*.92*side,y-height*.13,z-depth*.05);
  ear.scale.set(width*.14,height*.18,depth*.23);parent.add(ear);
 }
}

const railMaterial=new THREE.MeshStandardMaterial({color:'#b58b53',metalness:.58,roughness:.38});
const bagMaterial=new THREE.MeshStandardMaterial({color:'#352921',roughness:.67});
const hangerMaterial=new THREE.MeshStandardMaterial({color:'#a37350',roughness:.66});
const fold=new RoundedBoxGeometry(1,1,1,1,.11);
function profile(points,depth){
 const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
 return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,bevelThickness:.018,bevelSize:.018});
}
const strap=new THREE.TorusGeometry(.091,.011,6,14,Math.PI);
const rod=new THREE.CylinderGeometry(.022,.022,1,10);
const railY=2.39,railZ=-.53;
const garmentY=1.94,hangerY=.25;
const hookPoints=[
 new THREE.Vector3(0,garmentY+hangerY+.050-railY,0),
 new THREE.Vector3(0,-.094,.011),
 new THREE.Vector3(0,-.066,.035),
];
for(let i=0;i<=14;i++){
 const angle=(-36+254*i/14)*Math.PI/180;
 hookPoints.push(new THREE.Vector3(0,.035*Math.sin(angle),.035*Math.cos(angle)));
}
const clothesHook=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hookPoints),24,.007,7);
const hookMaterial=new THREE.MeshStandardMaterial({color:'#d8bb85',metalness:.56,roughness:.31});
const hangerShoulder=profile([[-.153,-.053],[-.145,-.033],[0,.054],[.145,-.033],[.153,-.053],[0,.025]],.028);
const clasp=new THREE.BoxGeometry(.047,.034,.016);
function mount(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1){
 const mesh=new THREE.Mesh(geometry,material);
 mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
}

const rackPhotos=[
 ['black-leather-jacket',.76],['cream-hoodie',.60],['red-top',.75],
 ['black-top',.84],['white-hoodie',.71],['red-hoodie',.59],
];
const photoLoader=new THREE.TextureLoader();
const detailedFold=new RoundedBoxGeometry(1,1,1,2,.20);
const labelMaterial=new THREE.MeshStandardMaterial({color:'#2b2824',roughness:.89});
const hangingLooks=rackPhotos.map(([name,ratio])=>{
 const height=.59,width=height*ratio;
 const geometry=new THREE.PlaneGeometry(width,height,6,8);
 const vertices=geometry.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const across=2*vertices.getX(i)/width;
  vertices.setZ(i,.021*(1-across*across)+.004*Math.sin(across*8+vertices.getY(i)*6));
 }
 geometry.computeVertexNormals();
 const map=photoLoader.load(new URL('./rack-'+name+'-v607.webp',import.meta.url).href);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const material=new THREE.MeshStandardMaterial({
  map,alphaTest:.5,side:THREE.DoubleSide,roughness:.91,
 });
 return {geometry,material,height};
});

export function addDisplayStock(bay,trim,fabrics,index){
 const rail=mount(bay,rod,railMaterial,0,railY,railZ,1,trim-.46,1);
 rail.name='Clothing rail';
 rail.rotation.z=Math.PI*.5;
 for(let i=0;i<6;i++){
  const x=(i-2.5)*(trim-.52)/6;
  const garment=new THREE.Group();
  garment.name='Hanging garment';
  garment.position.set(x,garmentY,railZ);garment.rotation.y=.38+i*.11;
  bay.add(garment);
  const {geometry,material,height}=hangingLooks[(i+index)%hangingLooks.length];
  const cloth=mount(garment,geometry,material,0,hangerY-.022-height/2,.027);
  cloth.name='Textured hanging clothing';
  const hanger=mount(garment,hangerShoulder,hangerMaterial,0,hangerY,-.014);
  hanger.name='Wooden clothes hanger';
  // The hook stays perpendicular to the rail while the hanger swivels below it.
  const hook=mount(bay,clothesHook,hookMaterial,x,railY,railZ);
  hook.name='Clothes hanger hook';
 }
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const textile=fabrics[(i+index+(side+1))%fabrics.length];
   const item=mount(bay,detailedFold,textile,side*.77+i*.014,.627+i*.069,-.56,.49-i*.021,.077,.33-i*.016);
   item.name='Folded garment';
   item.rotation.y=(i-1)*.047;
   mount(bay,fold,textile,side*.77+i*.014,.616+i*.069,-.395-i*.008,.39-i*.021,.013,.012);
   mount(bay,fold,labelMaterial,side*.77+i*.014,.635+i*.069,-.391-i*.008,.051,.023,.009);
  }
 }
 const bag=mount(bay,fold,bagMaterial,.47,2.78,-.62,.40,.23,.22);
 bag.name='Leather display bag';
 for(const z of [-.71,-.50])mount(bay,strap,bagMaterial,.47,2.884,z,1.15,1,1);
 mount(bay,clasp,railMaterial,.47,2.841,-.499);
}
