import * as T from 'three';

export function createPowersportsFloor(parent){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=768;
 const ctx=canvas.getContext('2d');
 const tile=192;
 let seed=545;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 ctx.fillStyle='#49494a';ctx.fillRect(0,0,768,768);
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=col*tile,y=row*tile,shade=36+Math.floor(random()*13);
  const gradient=ctx.createLinearGradient(x,y,x+tile,y+tile);
  gradient.addColorStop(0,`rgb(${shade+8},${shade+9},${shade+10})`);
  gradient.addColorStop(.6,`rgb(${shade},${shade+2},${shade+4})`);
  gradient.addColorStop(1,`rgb(${shade-4},${shade-2},${shade})`);
  ctx.fillStyle=gradient;ctx.fillRect(x+1,y+1,tile-2,tile-2);
  ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,tile-4,tile-4);ctx.clip();
  for(let i=0;i<65;i++){
   const px=x+random()*tile,py=y+random()*tile,r=3+random()*37;
   const spot=ctx.createRadialGradient(px,py,0,px,py,r);
   spot.addColorStop(0,i%2?'#77859117':'#0207102b');spot.addColorStop(1,'#15171900');
   ctx.fillStyle=spot;ctx.fillRect(px-r,py-r,r*2,r*2);
  }
  for(let i=0;i<2700;i++){
   ctx.fillStyle=i%7===0?'#d4d9db55':i%2?'#82909b26':'#0d101833';
   ctx.fillRect(x+random()*tile,y+random()*tile,.4+random()*1.5,.4+random()*1.2);
  }
  ctx.restore();
  ctx.fillStyle='#82939c55';ctx.fillRect(x+1,y+1,tile-2,1);
  ctx.fillStyle='#0a1116a0';ctx.fillRect(x+1,y+tile-2,tile-2,1);
 }
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(5,4);map.anisotropy=4;
 const floor=new T.MeshPhysicalMaterial({color:'#ffffff',map,bumpMap:map,bumpScale:.016,roughness:.31,metalness:.13,clearcoat:.55,clearcoatRoughness:.22,emissive:'#252a31',emissiveMap:map,emissiveIntensity:.4});
 const steel=new T.MeshStandardMaterial({color:'#8a929a',roughness:.31,metalness:.67,polygonOffset:true,polygonOffsetFactor:-3});
 const red=new T.MeshStandardMaterial({color:'#a71c21',roughness:.28,metalness:.24,emissive:'#490d0c',emissiveIntensity:.35,polygonOffset:true,polygonOffsetFactor:-4});
 function inlay(width,length,x,z,y,material,name){
  const mesh=new T.Mesh(new T.PlaneGeometry(width,length),material);
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.name=name;mesh.receiveShadow=true;
  parent.add(mesh);
 }
 for(const side of [-1,1]){
  inlay(.42,17.67,side*5.65,.715,.003,steel,'Powersports floor · brushed metal trim');
  inlay(.29,17.68,side*5.65,.66,.006,red,'Powersports floor · red aisle inlay');
 }
 inlay(11.72,.34,0,-8.29,.003,steel,'Powersports floor · brushed metal header');
 inlay(11.55,.22,0,-8.29,.006,red,'Powersports floor · red aisle header');

 const stamp=document.createElement('canvas');stamp.width=1024;stamp.height=512;
 const ink=stamp.getContext('2d');
 const silver=ink.createLinearGradient(0,25,0,390);
 silver.addColorStop(0,'#e6eaee');silver.addColorStop(.65,'#b7c2c9');silver.addColorStop(1,'#f4f3ef');
 ink.fillStyle=silver;
 function polygon(points,color){
  ink.fillStyle=color;ink.beginPath();
  points.forEach(([x,y],i)=>i?ink.lineTo(x,y):ink.moveTo(x,y));
  ink.closePath();ink.fill();
 }
 polygon([[192,226],[358,108],[435,145],[541,44],[797,224],[627,161],[541,91],[468,177],[369,143]],silver);
 polygon([[425,209],[672,162],[800,208],[651,192]],'#c53634');
 ink.textBaseline='middle';ink.textAlign='center';
 ink.fillStyle=silver;ink.font='italic 900 117px Arial, sans-serif';
 ink.fillText('ZERCONDA',512,305,963);
 ink.font='italic 800 50px Arial, sans-serif';
 ink.fillText('POWERSPORTS',512,405,720);
 ink.fillStyle='#c53634';ink.fillRect(78,402,138,7);ink.fillRect(808,402,138,7);
 const logoMap=new T.CanvasTexture(stamp);logoMap.colorSpace=T.SRGBColorSpace;logoMap.anisotropy=4;
 logoMap.userData.keepSharp=true;logoMap.userData.sharpLimit=1024;
 const logo=new T.MeshStandardMaterial({map:logoMap,transparent:true,depthWrite:false,roughness:.47,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-4,emissive:'#59636b',emissiveMap:logoMap,emissiveIntensity:.17});
 inlay(7.8,3.9,0,1.25,.013,logo,'Zerconda Powersports · floor logo');
 return floor;
}
