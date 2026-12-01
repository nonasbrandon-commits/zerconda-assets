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
const coat=profile([[-.048,.25],[-.128,.19],[-.175,.06],[-.163,-.20],[-.105,-.21],[-.096,-.12],[-.094,-.24],[.098,-.24],[.099,-.11],[.112,-.21],[.165,-.20],[.175,.06],[.128,.19],[.048,.25],[0,.205]],.058);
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
  const textile=fabrics[(i+index)%fabrics.length];
  mount(garment,coat,textile,0,0,0);
  const hanger=mount(garment,hangerShoulder,hangerMaterial,0,hangerY,-.014);
  hanger.name='Wooden clothes hanger';
  // The hook stays perpendicular to the rail while the hanger swivels below it.
  const hook=mount(bay,clothesHook,hookMaterial,x,railY,railZ);
  hook.name='Clothes hanger hook';
  const placket=mount(garment,fold,textile,.03,-.01,.066,.021,.42,.02);
  placket.rotation.z=.06;
 }
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const textile=fabrics[(i+index+(side+1))%fabrics.length];
   const item=mount(bay,fold,textile,side*.77+i*.014,.62+i*.061,-.58,.46,.069,.30);
   item.name='Folded garment';
   item.rotation.y=(i-1)*.047;
   mount(bay,fold,textile,side*.77+.06,.619+i*.061,-.423,.23,.048,.037);
  }
 }
 const bag=mount(bay,fold,bagMaterial,.47,2.78,-.62,.40,.23,.22);
 bag.name='Leather display bag';
 for(const z of [-.71,-.50])mount(bay,strap,bagMaterial,.47,2.884,z,1.15,1,1);
 mount(bay,clasp,railMaterial,.47,2.841,-.499);
}
