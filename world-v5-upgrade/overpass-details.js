import * as THREE from 'three';

export function addOverpassSign(parent,x,y,z,facing){
 const sign=new THREE.Group();sign.name='Zerconda Pedestrian Overpass illuminated plaque';
 sign.position.set(x,y,z);sign.rotation.y=facing;parent.add(sign);
 const silver=new THREE.MeshStandardMaterial({color:'#aebac8',metalness:.73,roughness:.31});
 const metal=new THREE.MeshStandardMaterial({color:'#121922',metalness:.65,roughness:.37});
 const navy=new THREE.MeshStandardMaterial({color:'#102438',metalness:.40,roughness:.37});
 const neon=new THREE.MeshBasicMaterial({color:'#47d4ff',toneMapped:false});
 const warm=new THREE.MeshBasicMaterial({color:'#ffe1a6',toneMapped:false});
 const outline=new THREE.Shape();
 outline.moveTo(-6.55,-.39);outline.lineTo(6.55,-.39);outline.lineTo(6.85,-.22);
 outline.lineTo(6.85,.36);outline.lineTo(6.55,.50);outline.lineTo(3.96,.50);
 outline.lineTo(3.36,.73);outline.lineTo(2.28,.73);
 outline.quadraticCurveTo(0,1.35,-2.28,.73);
 outline.lineTo(-3.36,.73);outline.lineTo(-3.96,.50);outline.lineTo(-6.55,.50);
 outline.lineTo(-6.85,.36);outline.lineTo(-6.85,-.22);outline.closePath();

 function place(geometry,material,x,y,z){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);
  mesh.receiveShadow=true;sign.add(mesh);return mesh;
 }
 function plate(material,depth,scale,z){
  const mesh=place(new THREE.ExtrudeGeometry(outline,{depth,curveSegments:25,bevelEnabled:true,bevelSize:.027,bevelThickness:.025,bevelSegments:2}),material,0,0,z);
  mesh.scale.set(scale,scale,1);
 }
 plate(metal,.24,1.025,-.12);
 plate(silver,.07,1,.10);
 plate(navy,.055,.972,.163);
 const textureCanvas=document.createElement('canvas');textureCanvas.width=2048;textureCanvas.height=240;
 const ctx=textureCanvas.getContext('2d');
 ctx.textAlign='center';ctx.textBaseline='middle';
 const line=(text,y,size)=>{
  ctx.font='italic 800 '+size+'px system-ui';
  ctx.fillStyle='#050811';ctx.fillText(text,1028,y+6,1580);
  const ink=ctx.createLinearGradient(0,y-size/2,0,y+size/2);
  ink.addColorStop(0,'#fcfcff');ink.addColorStop(.48,'#e4eafa');ink.addColorStop(1,'#9aaabf');
  ctx.fillStyle=ink;ctx.fillText(text,1024,y,1580);
 };
 line('Zerconda',69,112);
 line('Pedestrian Overpass',171,72);
 const map=new THREE.CanvasTexture(textureCanvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 place(new THREE.PlaneGeometry(11.7,.83),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),0,.08,.260);
 for(const side of [-1,1])place(new THREE.BoxGeometry(1.61,.026,.028),neon,side*5.31,.127,.233);
 place(new THREE.BoxGeometry(4.15,.019,.026),neon,0,-.303,.233);
 place(new THREE.BoxGeometry(2.17,.020,.024),neon,0,.65,.233);
 const skyline=[.11,.19,.15,.27,.17,.35,.20,.28,.17,.22,.13];
 for(let i=0;i<skyline.length;i++){
  const height=skyline[i],x=(i-5)*.162;
  place(new THREE.BoxGeometry(.124,height,.035),silver,x,.661+height/2,.233);
  if(height>.25)place(new THREE.BoxGeometry(.017,.07,.025),silver,x,.67+height+.035,.233);
 }
 for(const x of [-4.3,0,4.3]){
  place(new THREE.BoxGeometry(.48,.039,.20),metal,x,-.379,.006);
  place(new THREE.BoxGeometry(.35,.014,.13),warm,x,-.405,.010);
 }
 return sign;
}

export function addOverpassApproaches(course,origin,locations,pathCurves,stone,edging){
 const existing=pathCurves.flatMap(({curve})=>curve.getSpacedPoints(Math.ceil(curve.getLength()/.75)));
 const paths=[];
 for(const crossing of locations)for(const side of [-1,1]){
  const edge=crossing.x+32.2,center=crossing.z+side*16.8;
  const local=(x,y,z)=>new THREE.Vector3(x-origin.x,y,z-origin.z);
  const start=local(edge-.025,.239,center);
  const seam=local(edge+1.9,.182,center);
  let goal=null,best=Infinity;
  for(const point of existing){
   const outward=(point.z+origin.z-crossing.z)*side;
   if(outward<15.9||outward>80||point.x<seam.x+1.4)continue;
   const score=Math.hypot(point.x-seam.x,point.z-seam.z);
   if(score<best){goal=point;best=score;}
  }
  if(!goal)continue;
  const finish=goal.clone();finish.y=.021;
  const curve=new THREE.CatmullRomCurve3([start,seam,finish]);
  const count=Math.max(20,Math.ceil(curve.getLength()/.22));
  for(const [extra,material,offset] of [[.14,edging,-.002],[0,stone,0]]){
   const vertices=[],uv=[],indices=[];
   for(let i=0;i<=count;i++){
    const t=i/count,p=curve.getPoint(t),dir=curve.getTangent(t);
    const half=THREE.MathUtils.lerp(2.35,1.90,THREE.MathUtils.smoothstep(t,.10,.87))+extra;
    const across=new THREE.Vector3(-dir.z,0,dir.x).normalize();
    for(const edge of [-1,1]){
     const v=p.clone().addScaledVector(across,edge*half);
     const gap=(v.z+origin.z-crossing.z)*side;
     if(gap<14.1)v.z+=side*(14.1-gap);
     if(gap>81.9)v.z-=side*(gap-81.9);
     vertices.push(v.x,v.y+offset,v.z);
     uv.push(edge<0?0:1,t*curve.getLength()/4.7);
    }
    if(i<count){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name=crossing.name+' '+(side>0?'stairs':'ramp')+' approach';
   mesh.userData.golfPath=true;mesh.receiveShadow=true;
   // Floor indexing reads the course-local geometry directly.
   course.add(mesh);
   paths.push(mesh);
  }
  pathCurves.push({curve,width:4.7});
 }
 return paths;
}
