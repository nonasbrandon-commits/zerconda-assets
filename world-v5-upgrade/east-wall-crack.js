import * as THREE from 'three';

export function addEastWallCrack(scene){
 const canvas=document.createElement('canvas');
 canvas.width=640;canvas.height=1600;
 const ctx=canvas.getContext('2d');
 let seed=4504;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const anchors=[300,308,284,292,323,319,304,285,311,315,301,326,321,335,314,324,310];
 const trunk=[];
 for(let y=0;y<=1600;y+=8){
  const i=Math.min(15,Math.floor(y/100)),t=(y-i*100)/100;
  trunk.push([anchors[i]+(anchors[i+1]-anchors[i])*t+(random()-.5)*11,y]);
 }
 function stroke(points,color,width,xOffset=0){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x+xOffset,y):ctx.moveTo(x+xOffset,y));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
 }
 for(const [row,dir,length] of [[36,-1,143],[61,1,102],[87,-1,116],[111,1,146],[137,-1,121],[148,1,71],[174,-1,75]]){
  const [x,y]=trunk[row];
  const points=[[x,y]];
  for(let i=1;i<12;i++)points.push([x+dir*length*i/11,y+(dir===1?-.18:.30)*length*i/11+(random()-.5)*14]);
  for(let i=0;i<points.length-1;i++){
   const taper=1-i/(points.length-1);
   stroke(points.slice(i,i+2),'rgba(194,185,167,.75)',1+6*taper,2);
   stroke(points.slice(i,i+2),'rgba(42,35,30,.94)',.65+4*taper);
  }
  const [bx,by]=points[5];
  stroke([[bx,by],[bx+dir*15,by-14],[bx+dir*32,by-17],[bx+dir*49,by-29]],'rgba(54,47,40,.7)',1.7);
 }
 stroke(trunk,'rgba(62,56,47,.44)',27);
 stroke(trunk,'rgba(169,158,144,.9)',19,6);
 stroke(trunk,'#302923',13);
 stroke(trunk,'#191716',7,-2);
 for(const [x,y] of trunk){
  const side=random()<.5?-1:1;
  ctx.fillStyle=random()<.55?'rgba(205,194,177,.65)':'rgba(58,49,43,.75)';
  ctx.fillRect(x+side*(7+random()*13),y+(random()-.5)*14,1+random()*6,1+random()*7);
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const material=new THREE.MeshStandardMaterial({map,transparent:true,alphaTest:.06,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2});
 const crack=new THREE.Mesh(new THREE.PlaneGeometry(5,12.5),material);
 crack.name='Branching crack in east perimeter concrete';
 crack.position.set(617.075,6.25,-450.4);
 crack.rotation.y=-Math.PI/2;
 crack.userData.cameraPassThrough=true;
 scene.add(crack);
 return crack;
}
