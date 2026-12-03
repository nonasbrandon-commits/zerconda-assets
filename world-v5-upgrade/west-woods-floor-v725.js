import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function addWestWoodsFloor(forest, clear){
 const group=new T.Group();
 group.name='West North Woods forest floor and deadwood';
 forest.add(group);
 let seed=182701;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const soilCanvas=document.createElement('canvas');soilCanvas.width=512;soilCanvas.height=512;
 const ctx=soilCanvas.getContext('2d');
 ctx.fillStyle='#494337';ctx.fillRect(0,0,512,512);
 for(let i=0;i<19000;i++){
  const x=random()*512,y=random()*512;
  ctx.strokeStyle=['#36312950','#64574578','#7b624853','#343a2c59','#8b72584f'][i%5];
  ctx.lineWidth=.45+random()*1.8;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*6-3,y+random()*5-2.5);ctx.stroke();
 }
 const soil=new T.CanvasTexture(soilCanvas);soil.colorSpace=T.SRGBColorSpace;
 soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(5,8);soil.anisotropy=8;
 const edgeCanvas=document.createElement('canvas');edgeCanvas.width=128;edgeCanvas.height=128;
 const mask=edgeCanvas.getContext('2d');
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const distance=Math.min(x,y,127-x,127-y);
  const a=Math.round(255*Math.min(1,Math.max(0,(distance-1)/16)));
  mask.fillStyle=`rgb(${a},${a},${a})`;mask.fillRect(x,y,1,1);
 }
 const edge=new T.CanvasTexture(edgeCanvas);
 const ground=new T.Mesh(new T.PlaneGeometry(86,142),new T.MeshStandardMaterial({
  map:soil,alphaMap:edge,transparent:true,depthWrite:false,roughness:.97
 }));
 ground.name='Needle and leaf litter ground';
 ground.position.set(-461,.035,-876);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);
 const bark=new T.MeshStandardMaterial({color:'#46352a',roughness:1,vertexColors:true});
 const parts=[];
 function wood(a,b,width,tip,color){
  const delta=b.clone().sub(a),length=delta.length();
  const geometry=new T.CylinderGeometry(tip,width,length,7,3).toNonIndexed();
  const positions=geometry.attributes.position,colors=[],c=new T.Color(color);
  for(let i=0;i<positions.count;i++){
   const y=positions.getY(i),v=.76+.19*Math.sin(Math.atan2(positions.getZ(i),positions.getX(i))*6)+.15*Math.sin(y*11);
   colors.push(c.r*v,c.g*v,c.b*v);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
  geometry.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);parts.push(geometry);
 }
 const logs=[];
 for(let i=0;i<96;i++){
  const x=-496+random()*66,z=-937+random()*124,angle=random()*Math.PI*2;
  const long=i%5===0,length=long?2.6+random()*4.3:.65+random()*1.5,d=long?.134+random()*.125:.03+random()*.06;
  const bx=x+Math.cos(angle)*length,bz=z+Math.sin(angle)*length;
  if(clear(x,z,2.2)||clear(bx,bz,2.2))continue;
  const start=new T.Vector3(x,.05+d,z),end=new T.Vector3(bx,.05+d*.62,bz);
  wood(start,end,d,d*.48,0xb69c78);
  for(let branch=0;branch<(long?4:2);branch++){
   const origin=start.clone().lerp(end,.24+branch*.17);
   const direction=angle+(branch%2?1:-1)*(.65+random()*.42),size=long?.38+random()*.90:.14+random()*.27;
   wood(origin,new T.Vector3(origin.x+Math.cos(direction)*size,origin.y+.08,origin.z+Math.sin(direction)*size),d*.38,d*.07,0xb29b7b);
  }
  if(long)logs.push({x,z,bx,bz,r:d+.20});
 }
 const litter=new T.Mesh(mergeGeometries(parts),bark);
 litter.name='Fallen logs and snapped branches';litter.receiveShadow=true;group.add(litter);
 parts.forEach(part=>part.dispose());
 group.userData.logs=logs;
 return logs;
}
