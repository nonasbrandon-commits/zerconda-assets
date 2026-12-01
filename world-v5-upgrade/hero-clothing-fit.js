import * as THREE from 'three';
// Relax cloth vertices in the character's own frame; exposed skin and shoes stay fixed.
export function fitHeroClothing(mesh,root){if(mesh.userData.relaxedClothing||!mesh.geometry.attributes.uv||!/Main character original clothing/i.test(mesh.material?.name||''))return;mesh.userData.relaxedClothing=true;mesh.geometry=mesh.geometry.clone();root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,frame=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld),inverse=frame.clone().invert(),points=[],bounds=new THREE.Box3(),v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(frame);points.push(v.clone());bounds.expandByPoint(v);}const height=bounds.max.y-bounds.min.y;if(height<.1)return;const restHeight=points.map(p=>(p.y-bounds.min.y)/height);mesh.geometry.userData.clothingRestHeights=restHeight;const image=mesh.material.map?.image;let pixels,w=0,h=0,canvas,ctx;try{if(image){canvas=document.createElement('canvas');w=canvas.width=Math.min(2048,image.width);h=canvas.height=Math.round(image.height*w/image.width);ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,w,h);pixels=ctx.getImageData(0,0,w,h).data;}}catch{}
 const skin=i=>{if(!pixels)return false;const x=Math.min(w-1,Math.max(0,Math.floor(uv.getX(i)*w))),y=Math.min(h-1,Math.max(0,Math.floor((mesh.material.map.flipY?1-uv.getY(i):uv.getY(i))*h))),k=(y*w+x)*4;return pixels[k]>76&&pixels[k]>pixels[k+1]*1.18&&pixels[k]>pixels[k+2]*1.25;};let shirt=0,shorts=0,pockets=0;
 // Widen only the shirt vertices weighted to an upper arm. The shoulder
 // transition and the exposed arm stay anchored as the sleeve drapes.
 const armBones=mesh.skeleton?.bones||[],skinIndices=mesh.geometry.attributes.skinIndex,
  skinWeights=mesh.geometry.attributes.skinWeight;
 const rootInverse=root.matrixWorld.clone().invert();
 const arms=['L','R'].map(side=>{
  const index=armBones.findIndex(b=>b.name.endsWith(side+'_UpperArm'));
  const elbow=armBones.find(b=>b.name.endsWith(side+'_Forearm'));
  if(index<0||!elbow)return null;
  const shoulder=armBones[index].getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInverse);
  const axis=elbow.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInverse).sub(shoulder);
  return {index,shoulder,axis,lengthSquared:axis.lengthSq()};
 }).filter(arm=>arm&&arm.lengthSquared>.001);
 const components=['getX','getY','getZ','getW'];
 const radial=new THREE.Vector3(),center=new THREE.Vector3(),posed=new THREE.Vector3();
 const origin=new THREE.Vector3(),base=new THREE.Vector3(),xAxis=new THREE.Vector3(),yAxis=new THREE.Vector3(),zAxis=new THREE.Vector3(),basis=new THREE.Matrix3();
 let sleeves=0;
 function relaxSleeve(i){
  if(!pixels||!skinIndices||!skinWeights)return null;
  for(const arm of arms){
   let influence=0;
   for(const component of components){
    if(skinIndices[component](i)===arm.index)influence+=skinWeights[component](i);
   }
   if(influence<.35)continue;
   mesh.getVertexPosition(i,posed).applyMatrix4(frame);
   const along=radial.copy(posed).sub(arm.shoulder).dot(arm.axis)/arm.lengthSquared;
   const amount=.012*THREE.MathUtils.smoothstep(along,.09,.48)
    *(1-THREE.MathUtils.smoothstep(along,.65,1.03))*THREE.MathUtils.smoothstep(influence,.35,.82);
   if(amount<.0001)continue;
   center.copy(arm.shoulder).addScaledVector(arm.axis,along);
   radial.copy(posed).sub(center);
   if(radial.lengthSq()<.00004)continue;
   radial.normalize().multiplyScalar(amount);
   // Map the width change back from the posed arm into the skinned mesh.
   base.fromBufferAttribute(pos,i);
   mesh.applyBoneTransform(i,origin.copy(base)).applyMatrix4(frame);
   mesh.applyBoneTransform(i,xAxis.set(base.x+1,base.y,base.z)).applyMatrix4(frame).sub(origin);
   mesh.applyBoneTransform(i,yAxis.set(base.x,base.y+1,base.z)).applyMatrix4(frame).sub(origin);
   mesh.applyBoneTransform(i,zAxis.set(base.x,base.y,base.z+1)).applyMatrix4(frame).sub(origin);
   basis.set(xAxis.x,yAxis.x,zAxis.x,xAxis.y,yAxis.y,zAxis.y,xAxis.z,yAxis.z,zAxis.z);
   if(Math.abs(basis.determinant())<1e-12)continue;
   sleeves++;
   return radial.applyMatrix3(basis.invert());
  }
  return null;
 }
 for(let i=0;i<pos.count;i++){const p=points[i],y=(p.y-bounds.min.y)/height;if(skin(i))continue;const sleeve=relaxSleeve(i);const x=p.x,z=p.z;if(y>.515&&y<.83){const ease=THREE.MathUtils.smoothstep(y,.515,.555);p.x+=Math.sign(x)*(Math.abs(x)>.23?.012:.020)*ease;p.z+=Math.sign(z)*.020*ease;if(y<.58)p.y-=.008*ease;shirt++;}else if(y>.29&&y<=.515){if(Math.abs(x)>.04){const leg=Math.sign(x)*.105;p.x=leg+(x-leg)*1.065;}p.z*=1.025;if(Math.abs(p.x)>.205&&y<.48){p.x=Math.sign(p.x)*(.205+(Math.abs(p.x)-.205)*.48);p.z*=.96;pockets++;}shorts++;}else if(!sleeve)continue;v.copy(p).applyMatrix4(inverse);if(sleeve)v.add(sleeve);pos.setXYZ(i,v.x,v.y,v.z);}
 pos.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 // Replace the gray exposed waistband strip with the polo hem, not an added belt.
 if(ctx&&pixels){const mask=document.createElement('canvas');mask.width=w;mask.height=h;const mc=mask.getContext('2d'),idx=mesh.geometry.index;mc.fillStyle='#fff';for(let i=0;i<(idx?.count||pos.count);i+=3){const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);let poly=ids.map(id=>({u:uv.getX(id)*w,v:(mesh.material.map.flipY?1-uv.getY(id):uv.getY(id))*h,y:restHeight[id]}));for(const[cut,above]of[[.505,true],[.565,false]]){const out=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],ai=above?a.y>=cut:a.y<=cut,bi=above?b.y>=cut:b.y<=cut;if(ai)out.push(a);if(ai!==bi){const t=(cut-a.y)/(b.y-a.y);out.push({u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t,y:cut});}}poly=out;}if(poly.length<3)continue;mc.beginPath();poly.forEach((p,j)=>j?mc.lineTo(p.u,p.v):mc.moveTo(p.u,p.v));mc.closePath();mc.fill();}const fill=mc.getImageData(0,0,w,h);const raw=fill.data,coverage=new Uint8ClampedArray(raw);for(let yy=1;yy<h-1;yy++)for(let xx=1;xx<w-1;xx++){const k=(yy*w+xx)*4;if(raw[k+3]>=128)continue;if(raw[k-4+3]>=128||raw[k+4+3]>=128||raw[k-w*4+3]>=128||raw[k+w*4+3]>=128)coverage[k+3]=255;}const data=ctx.getImageData(0,0,w,h);for(let i=0;i<data.data.length;i+=4){if(coverage[i+3]<128)continue;const r=data.data[i],g=data.data[i+1],b=data.data[i+2];if(r>76&&r>g*1.18&&r>b*1.25)continue;const shade=.75+(r+g+b)/765*.45;data.data[i]=Math.round(21*shade);data.data[i+1]=Math.round(21*shade);data.data[i+2]=Math.round(21*shade);}ctx.putImageData(data,0,0);const texture=new THREE.CanvasTexture(canvas);texture.flipY=mesh.material.map.flipY;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;mesh.material=mesh.material.clone();mesh.material.map=texture;}
 mesh.userData.clothingFit={shirt,shorts,pockets,sleeves,relaxed:true,cleanHem:true,textureWidth:w};}
