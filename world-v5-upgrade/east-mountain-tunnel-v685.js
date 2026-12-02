import * as T from 'three';

export const eastTunnel={entrance:912,exit:1048,z:-11.85,radius:5.5,spring:2.85};
export const eastTunnelFloors=new Float32Array([-1000,-1000]);

const playerRadius=.3;
let rockFootprints=[];
let rockGround=()=>0;

function makeFootprint(positions,matrix){
 const points=[],v=new T.Vector3();
 let bottom=Infinity,top=-Infinity;
 for(let i=0;i<positions.count;i++){
  v.fromBufferAttribute(positions,i).applyMatrix4(matrix);
  points.push({x:v.x,z:v.z});
  bottom=Math.min(bottom,v.y);
  top=Math.max(top,v.y);
 }
 points.sort((a,b)=>a.x-b.x||a.z-b.z);
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 function chain(sorted){
  const hull=[];
  for(const p of sorted){
   while(hull.length>1&&cross(hull.at(-2),hull.at(-1),p)<=0)hull.pop();
   hull.push(p);
  }
  hull.pop();
  return hull;
 }
 const hull=[...chain(points),...chain(points.slice().reverse())];
 const edges=hull.map(({x,z},i)=>{
  const next=hull[(i+1)%hull.length];
  const dx=next.x-x,dz=next.z-z;
  return {x,z,dx,dz,padding:playerRadius*Math.hypot(dx,dz)};
 });
 return {left:points[0].x,right:points.at(-1).x,
  near:Math.min(...hull.map(p=>p.z)),far:Math.max(...hull.map(p=>p.z)),bottom,top,edges};
}

export function eastTunnelRockfallBlocks(x,z){
 if(x>=909&&x<=919&&Math.abs(z-eastTunnel.z)<=6.6)return true;
 if(x<896||x>925||Math.abs(z-eastTunnel.z)>12)return false;
 const ground=rockGround(x,z);
 return rockFootprints.some(({left,right,near,far,bottom,top,edges})=>
  x>=left-playerRadius&&x<=right+playerRadius&&z>=near-playerRadius&&z<=far+playerRadius&&
  top>ground+.12&&bottom<ground+1.85&&
  edges.every(edge=>edge.dx*(z-edge.z)-edge.dz*(x-edge.x)>=-edge.padding));
}

export function addEastMountainTunnel(root,terrain){
 const {entrance,exit,z,radius,spring}=eastTunnel;
 const entranceFloor=terrain(entrance,z),exitFloor=terrain(exit,z);
 eastTunnelFloors.set([entranceFloor,exitFloor]);
 const tunnel=new T.Group();
 tunnel.name='East mountain tunnel and rockfall';
 tunnel.userData.customInterior=true;
 root.add(tunnel);
 const granite=new T.TextureLoader().load(new URL('./assets/alpine-granite-v155.png',import.meta.url).href);
 granite.colorSpace=T.SRGBColorSpace;
 granite.wrapS=granite.wrapT=T.RepeatWrapping;
 granite.anisotropy=8;
 const face=new T.MeshStandardMaterial({map:granite,bumpMap:granite,bumpScale:.19,color:'#b6a797',roughness:.94});
 const interior=face.clone();
 interior.color.set('#484440');
 interior.side=T.DoubleSide;
 const road=new T.MeshStandardMaterial({color:'#544637',roughness:1});
 function add(geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.receiveShadow=true;
  tunnel.add(mesh);
  return mesh;
 }
 const verts=[],uv=[],indices=[];
 for(let row=0;row<=24;row++){
  const u=row/24,x=T.MathUtils.lerp(entrance,exit,u),floor=T.MathUtils.lerp(entranceFloor,exitFloor,u);
  for(let col=0;col<=30;col++){
   const a=Math.PI*col/30;
   verts.push(x,floor+spring+Math.sin(a)*radius,z+Math.cos(a)*radius);
   uv.push(x*.22,a*radius*.22);
   if(row&&col){
    const k=row*31+col;
    indices.push(k,k-1,k-31,k-31,k-1,k-32);
   }
  }
 }
 const vault=new T.BufferGeometry();
 vault.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 vault.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 vault.setIndex(indices);
 vault.computeVertexNormals();
 add(vault,interior,0,0,0).name='Continuous stone tunnel vault';
 function panel(points,material){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,24,0,24,2,0,2],2));
  geo.setIndex([0,1,2,0,2,3]);
  geo.computeVertexNormals();
  add(geo,material,0,0,0);
 }
 for(const side of [-1,1]){
  const wall=z+side*radius;
  panel([[entrance,entranceFloor,wall],[exit,exitFloor,wall],[exit,exitFloor+spring,wall],[entrance,entranceFloor+spring,wall]],interior);
 }
 road.side=T.DoubleSide;
 panel([[entrance,entranceFloor,z-radius],[exit,exitFloor,z-radius],[exit,exitFloor,z+radius],[entrance,entranceFloor,z+radius]],road);

 function portal(x,y,turn){
  const portal=new T.Group();
  portal.position.set(x,y,z);
  portal.rotation.y=turn;
  tunnel.add(portal);
  const depth=2.9,archWidth=.92;
  for(let i=0;i<17;i++){
   const a=i*Math.PI/17+.008,b=(i+1)*Math.PI/17-.008;
   const shape=new T.Shape();
   shape.moveTo(Math.cos(a)*radius,Math.sin(a)*radius);
   shape.absarc(0,0,radius,a,b,false);
   shape.lineTo(Math.cos(b)*(radius+archWidth),Math.sin(b)*(radius+archWidth));
   shape.absarc(0,0,radius+archWidth,b,a,true);
   shape.closePath();
   const geo=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelThickness:.085,bevelSize:.08,bevelSegments:1});
   const stone=new T.Mesh(geo,face);
   stone.position.set(0,spring,-depth*.5);
   stone.receiveShadow=true;
   portal.add(stone);
  }
  for(const side of [-1,1])for(let row=0;row<4;row++){
   const pier=new T.Mesh(new T.BoxGeometry(archWidth,.71,depth),face);
   pier.position.set(side*(radius+archWidth/2),.34+row*.71,0);
   pier.receiveShadow=true;
   portal.add(pier);
  }
 }
 portal(entrance-.6,entranceFloor,-Math.PI/2);
 portal(exit+.3,exitFloor,Math.PI/2);

 let seed=22757;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const debris=new T.IcosahedronGeometry(1,1);
 const positions=debris.attributes.position;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
  const noise=1+.18*Math.sin(7*x+4*z)*Math.cos(8*y+2*z);
  positions.setXYZ(i,x*noise,y*noise,z*noise);
 }
 debris.computeVertexNormals();
 // Interlocking boulders fill the lower opening, shoulders and crown.
 const packedRubble=[
  [-.5,1.25,-4.25,1.9],[-1,1.1,-1.7,1.65],[-1.2,1.0,2.2,1.55],[-.4,1.25,4.35,1.8],
  [1.1,3.45,-4.15,1.75],[.6,3.25,4.25,1.8],[1.1,2.35,0,1.85],
  [1.05,5.2,-3.6,1.72],[.75,5.1,3.75,1.65],[1.5,5.3,.25,2.1],
  [1.35,6.8,-2.65,1.65],[1.55,6.85,2.5,1.6],[.8,7.65,-.6,1.45],
  [1.3,7.72,1.35,1.3],[1.7,8.55,.25,1.14],[1.7,4.25,-5,1.25],[1.8,4.05,4.95,1.25],
  [2.65,6.75,-4.2,2.0],[2.6,6.8,4.15,2.05],[2.9,8.15,-2.7,1.85],
  [2.85,8.2,2.65,1.85],[2.9,9.15,0,1.45],[2.6,4.35,-4.9,1.45],[2.6,4.35,4.9,1.45]
 ];
 const originalCount=121;
 const pile=new T.InstancedMesh(debris,face,originalCount+packedRubble.length);
 pile.name='Collapsed tunnel rockfall';
 pile.receiveShadow=true;
 pile.castShadow=true;
 const matrix=new T.Object3D(),color=new T.Color();
 const large=[[0,2.7,0,2.55],[0,2.1,-3.1,2.35],[0,1.8,3.3,2.4],
  [1,4.7,-1.8,2.38],[1,4.7,1.65,2.15],[1,6.0,.3,1.42],[-2,1.1,.9,1.8]];
 const footprints=[];
 for(let index=0;index<pile.count;index++){
  const stacked=large[index]??(index>=originalCount?packedRubble[index-originalCount]:undefined);
  const [dx,dy,dz,size]=stacked??[-10*next(),0,(next()-.5)*17,.17+next()**2*1.3];
  const x=entrance-2+dx,pz=z+dz;
  matrix.position.set(x,stacked?entranceFloor+dy-1:terrain(x,pz)+size*.23,pz);
  matrix.scale.set(size*(.76+next()*.38),size*(.66+next()*.53),size*(.77+next()*.41));
  matrix.rotation.set(next()*2,next()*6.283,next()*2);
  matrix.updateMatrix();
  pile.setMatrixAt(index,matrix.matrix);
  footprints.push(makeFootprint(positions,matrix.matrix));
  pile.setColorAt(index,color.setScalar(.68+next()*.32));
 }
 rockFootprints=footprints;
 rockGround=terrain;
 pile.computeBoundingSphere();
 tunnel.add(pile);
}
