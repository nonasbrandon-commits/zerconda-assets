import * as T from 'three';

export function createPowersportsLighting(room){
 const housing=new T.MeshStandardMaterial({color:'#171d25',roughness:.43,metalness:.45});
 const bronze=new T.MeshStandardMaterial({color:'#9a7957',roughness:.29,metalness:.78});
 const white=new T.MeshBasicMaterial({color:'#fff0d5',toneMapped:false});
 const blue=new T.MeshBasicMaterial({color:'#278dff',toneMapped:false});
 const sconceHousing=new T.MeshStandardMaterial({color:'#242325',roughness:.37,metalness:.45});
 const mount=(geometry,material,x,y,z)=>{
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);room.add(mesh);return mesh;
 };
 const box=(w,h,d,material,x,y,z)=>mount(new T.BoxGeometry(w,h,d),material,x,y,z);
 function glowMap(color,line){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const gradient=line?ctx.createLinearGradient(0,0,0,128):ctx.createRadialGradient(64,64,1,64,64,64);
  if(line){
   gradient.addColorStop(0,`${color}00`);
   gradient.addColorStop(.5,`${color}88`);
   gradient.addColorStop(1,`${color}00`);
  }else{
   gradient.addColorStop(0,`${color}b0`);
   gradient.addColorStop(.42,`${color}4a`);
   gradient.addColorStop(1,`${color}00`);
  }
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 }
 const blueGlow=glowMap('#1879ff',true),warmGlow=glowMap('#db8e45',false);
 function tray(halfX,halfZ,y){
  for(const side of [-1,1]){
   box(2*halfX+.15,.13,.22,housing,0,y,side*halfZ);
   box(2*halfX-.10,.037,.045,blue,0,y-.063,side*(halfZ-.16));
   box(.22,.13,2*halfZ-.21,housing,side*halfX,y,0);
   box(.045,.037,2*halfZ-.315,blue,side*(halfX-.16),y-.063,0);
   const horizontal=mount(new T.PlaneGeometry(2*halfX-.15,.8),blueGlow,0,6.186,side*(halfZ-.36));
   horizontal.rotation.x=Math.PI/2;
   const vertical=mount(new T.PlaneGeometry(2*halfZ-.22,.8),blueGlow,side*(halfX-.36),6.185,0);
   vertical.rotation.x=Math.PI/2;vertical.rotation.z=Math.PI/2;
  }
 }
 tray(13.49,10.47,6.125);tray(7.45,5.58,6.115);

 for(const x of [-10.8,-5.4,0,5.4,10.8])for(const z of [-8.4,8.4]){
  mount(new T.CylinderGeometry(.215,.215,.085,18),housing,x,6.147,z);
  mount(new T.CylinderGeometry(.145,.145,.03,20),white,x,6.093,z);
  const wash=mount(new T.PlaneGeometry(.87,.87),warmGlow,x,6.179,z);
  wash.rotation.x=Math.PI/2;
 }
 for(const x of [-10.9,10.9]){
  mount(new T.CylinderGeometry(.215,.215,.085,18),housing,x,6.147,0);
  mount(new T.CylinderGeometry(.145,.145,.03,20),white,x,6.093,0);
 }

 const centerZ=.85;
 mount(new T.CylinderGeometry(.69,.76,.12,36),housing,0,6.13,centerZ);
 function wire(a,b){
  const axis=b.clone().sub(a),middle=a.clone().lerp(b,.5);
  const mesh=mount(new T.CylinderGeometry(.013,.013,axis.length(),6),bronze,middle.x,middle.y,middle.z);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 }
 for(const [radius,y,twist] of [[1.62,5.57,0],[1.15,5.05,.43],[.72,4.64,.86]]){
  const rim=mount(new T.TorusGeometry(radius,.055,10,64),bronze,0,y,centerZ);
  rim.rotation.x=Math.PI/2;
  const diffuser=mount(new T.TorusGeometry(radius,.042,10,64),white,0,y-.037,centerZ);
  diffuser.rotation.x=Math.PI/2;
  for(let i=0;i<3;i++){
   const a=twist+i*Math.PI*2/3,x=Math.cos(a),z=Math.sin(a);
   wire(new T.Vector3(x*.55,6.071,centerZ+z*.55),new T.Vector3(x*radius,y+.032,centerZ+z*radius));
  }
 }
 for(const x of [-13.5,13.5]){
  const z=10.57;
  box(.30,1.21,.15,sconceHousing,x,3.85,z);
  for(const y of [3.48,4.22])box(.175,.50,.12,white,x,y,z-.11);
  box(.37,.26,.24,sconceHousing,x,3.85,z-.10);
  const wash=mount(new T.PlaneGeometry(1.03,2.65),warmGlow,x,3.85,10.604);
  wash.rotation.y=Math.PI;
 }
 // Two unshadowed fixtures provide local floor light. The visible bulbs
 // and cove diffusion are geometry, keeping the active light count low.
 const fixtures=[];
 for(const [x,z,power] of [[0,centerZ,420],[0,8.05,285]]){
  const light=new T.SpotLight('#ffead1',power,15,.94,.62,2);
  light.position.set(x,5.95,z);light.target.position.set(x,0,z);
  light.name='Powersports showroom · warm downlight';
  light.visible=false;
  room.add(light,light.target);fixtures.push(light);
 }
 return {update(near){for(const fixture of fixtures)fixture.visible=near;}};
}
