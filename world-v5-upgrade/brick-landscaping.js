import * as THREE from 'three';

const trees=[[-638,-492,6.4],[-637,-514,6.8],[-643,-503,7.5],[-656,-503,7],[-634,-538,5.8],[-634,-467,6]];
const bushes=[[-628,-491],[-630,-495],[-629,-501],[-628,-509],[-630,-513],[-633,-539],[-634,-535],[-630,-470],[-631,-466],[-639,-500],[-639,-506],[-650,-506]];

export function brickTreeBlocks(x,z){
 return trees.some(([tx,tz])=>(x-tx)**2+(z-tz)**2<.55**2);
}

export function createBrickLandscaping(scene){
 const group=new THREE.Group();
 group.name='Brick Apartments lawn trees and shrubs';
 const bark=new THREE.MeshStandardMaterial({color:0x674932,roughness:1});
 const leaves=[0x35532b,0x476b2d,0x547838,0x6b883f].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
 const crown=new THREE.IcosahedronGeometry(1,1);
 const trunk=new THREE.CylinderGeometry(.11,.22,1,7);
 function plant(geometry,material,x,y,z,sx,sy,sz,angle=0){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.y=angle;
  mesh.receiveShadow=true;
  group.add(mesh);
 }
 for(const [x,z,height] of trees){
  plant(trunk,bark,x,height*.31+.02,z,1,height*.62,1);
  for(let i=0;i<6;i++){
   const a=i*2.399, spread=i===0?0:1.05;
   plant(crown,leaves[i%4],x+Math.cos(a)*spread,height*(i===0?.82:.69)+Math.sin(i)*.42,z+Math.sin(a)*spread,1.43,1.6,1.34,a);
  }
 }
 for(const [x,z] of bushes){
  for(let i=0;i<3;i++)plant(crown,leaves[(i+2)%4],x+(i-1)*.52,.49+i*.08,z+Math.sin(i*3.4)*.28,.67,.58,.62,i);
 }
 scene.add(group);
 return group;
}
