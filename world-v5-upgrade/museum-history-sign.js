import * as THREE from 'three';

export function createMuseumHistorySign(tv){
 const plaque=new THREE.Group();
 plaque.name='Zerconda History';
 plaque.position.set(0,6.65,0);
 tv.root.add(plaque);

 const width=11.4,height=1.58;
 const backing=new THREE.Mesh(new THREE.BoxGeometry(width,height,.14),new THREE.MeshStandardMaterial({
  color:'#9d7945',roughness:.38,metalness:.56
 }));
 plaque.add(backing);

 const canvas=document.createElement('canvas');
 canvas.width=1024;
 canvas.height=144;
 const ctx=canvas.getContext('2d');
 const background=ctx.createLinearGradient(0,0,0,144);
 background.addColorStop(0,'#2c302c');
 background.addColorStop(1,'#161c1c');
 ctx.fillStyle=background;
 ctx.fillRect(0,0,1024,144);
 ctx.strokeStyle='#b58d53';
 ctx.lineWidth=2;
 ctx.strokeRect(10,10,1004,124);
 ctx.strokeStyle='#68593d';
 ctx.lineWidth=1;
 ctx.strokeRect(16,16,992,112);

 ctx.fillStyle='#d4b981';
 for(const x of [124,900]){
  ctx.beginPath();
  ctx.moveTo(x,66);ctx.lineTo(x+7,72);ctx.lineTo(x,78);ctx.lineTo(x-7,72);
  ctx.closePath();ctx.fill();
 }
 ctx.fillStyle='#f5e4b9';
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.font='600 77px Georgia, "Times New Roman", serif';
 ctx.fillText('Zerconda History',512,75,690);

 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=4;
 texture.userData.keepSharp=true;
 texture.userData.sharpLimit=1024;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.07,height-.07),new THREE.MeshBasicMaterial({
  map:texture,toneMapped:false
 }));
 face.position.z=.072;
 plaque.add(face);
 return plaque;
}
