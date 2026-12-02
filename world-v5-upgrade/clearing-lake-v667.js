import * as T from 'three';

export const clearingLake={name:'Forest Clearing Lake',x:-859,z:-770,rx:15.4,rz:11.8};
export function lakeRadius(x,z,lake=clearingLake){
 const dx=(x-lake.x)/lake.rx,dz=(z-lake.z)/lake.rz,angle=Math.atan2(dz,dx);
 return Math.hypot(dx,dz)/(1+.065*Math.sin(angle*3)+.04*Math.cos(angle*5));
}
export function clearingLakeGround(x,z,ground,baseHeight){
 const radius=lakeRadius(x,z);
 if(radius>=1.38)return ground;
 const level=baseHeight(clearingLake.x,clearingLake.z);
 if(radius<=1)return level-1.28+1.33*radius**4;
 return T.MathUtils.lerp(level+.05,ground,T.MathUtils.smoothstep(radius,1,1.38));
}
export function dressClearingLake(root,shore,heightAt,waterHeight){
 let seed=12077;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const grass=new T.MeshStandardMaterial({color:'#686f23',roughness:1,side:T.DoubleSide});
 const pads=new T.MeshStandardMaterial({color:'#678632',roughness:.48,side:T.DoubleSide});
 const pink=new T.MeshStandardMaterial({color:'#da91ad',roughness:.69});
 const gold=new T.MeshStandardMaterial({color:'#e7bf55',roughness:.76});
 const head=new T.MeshStandardMaterial({color:'#6d452b',roughness:1});
 const blades=[];
 for(const angle of [.22,.79,1.54,2.39,3.12,3.61,4.75,5.7]){
  const p=shore(angle,1.06);
  for(let i=0;i<15;i++){
   const x=p.x+(random()-.5)*1.02,z=p.z+(random()-.5)*.92,y=heightAt(x,z)+.025;
   const lean=(random()-.5)*.34,height=.34+random()*.59,width=.035+random()*.035;
   blades.push(x-width,y,z,x+width,y,z,x+lean,y+height,z+.14,x,y,z-width,x,y,z+width,x+lean,y+height,z+.14);
   if(i%5===0){
    const stalk=new T.Mesh(new T.CylinderGeometry(.023,.026,.17,8),head);
    stalk.position.set(x+lean*.76,y+height*.79,z+.10);
    root.add(stalk);
   }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(blades,3));
 geometry.computeVertexNormals();
 root.add(new T.Mesh(geometry,grass));
 const pad=new T.Shape();
 for(let i=0;i<=25;i++){
  const theta=.22+i*(Math.PI*2-.44)/25,x=Math.cos(theta),y=Math.sin(theta)*.84;
  if(!i)pad.moveTo(x,y);else pad.lineTo(x,y);
 }
 pad.lineTo(0,0);pad.closePath();
 const padShape=new T.ShapeGeometry(pad).rotateX(-Math.PI/2);
 const petal=new T.SphereGeometry(1,8,5);
 for(const angle of [1.06,2.71,5.46]){
  const p=shore(angle,.78);
  for(let i=0;i<6;i++){
   const x=p.x+(random()-.5)*2.9,z=p.z+(random()-.5)*2.25;
   if(lakeRadius(x,z)>.94)continue;
   const leaf=new T.Mesh(padShape,pads);
   leaf.position.set(x,waterHeight+.009+i*.001,z);leaf.scale.setScalar(.16+random()*.19);leaf.rotation.y=random()*Math.PI*2;
   root.add(leaf);
   if(i%4!==0)continue;
   for(let j=0;j<7;j++){
    const theta=j*Math.PI*2/7;
    const flower=new T.Mesh(petal,pink);
    flower.position.set(x+Math.cos(theta)*.069,waterHeight+.043,z+Math.sin(theta)*.069);
    flower.scale.set(.083,.028,.038);flower.rotation.y=-theta;
    root.add(flower);
   }
   const center=new T.Mesh(petal,gold);
   center.position.set(x,waterHeight+.063,z);center.scale.setScalar(.038);
   root.add(center);
  }
 }
}
