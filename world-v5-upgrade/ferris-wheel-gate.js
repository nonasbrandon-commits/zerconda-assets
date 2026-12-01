import * as THREE from 'three';

export function createFerrisWheelGate(){
 const root=new THREE.Group();
 root.name='Ferris wheel entrance marquee and double gate';
 root.position.set(253,.16,158.85);
 const material=(color,metalness=.12)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.46});
 const blue=material('#12365c',.43),red=material('#b32230'),cream=material('#f5e3b5');
 const gold=material('#d49831',.52),silver=material('#b3babc',.72),soil=material('#352a21');
 const amber=new THREE.MeshBasicMaterial({color:'#ffd488'});
 const greens=['#30490d','#506f1e','#7a8a2b'].map(color=>material(color));
 const blossoms=['#a72454','#d94478','#f68bb2'].map(color=>material(color));
 function mesh(parent,geometry,paint,x,y,z){
  const part=new THREE.Mesh(geometry,paint);
  part.position.set(x,y,z);
  part.receiveShadow=true;
  parent.add(part);
  return part;
 }
 const cube=new THREE.BoxGeometry(),ball=new THREE.SphereGeometry(1,9,6);
 function box(parent,w,h,d,x,y,z,paint){
  const part=mesh(parent,cube,paint,x,y,z);
  part.scale.set(w,h,d);
  return part;
 }
 function sphere(parent,r,x,y,z,paint){
  const part=mesh(parent,ball,paint,x,y,z);
  part.scale.setScalar(r);
  return part;
 }
 function tube(parent,points,radius,paint){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  mesh(parent,new THREE.TubeGeometry(curve,Math.max(8,points.length*2),radius,6,false),paint,0,0,0);
 }

 const halfWidth=1.83,leaves=[];
 for(const side of [-1,1]){
  const x=side*2.09;
  box(root,.61,.18,.64,x,.03,0,blue);
  box(root,.48,2.76,.48,x,1.48,0,red);
  for(const z of [-.246,.246])for(const shift of [-.134,0,.134]){
   box(root,.052,2.66,.015,x+shift,1.48,z,cream);
  }
  box(root,.56,.13,.56,x,2.86,0,gold);
  box(root,.61,.20,.61,x,2.98,0,blue);
  box(root,.063,.89,.063,x,3.57,0,gold);
  sphere(root,.086,x,4.02,0,amber);
  const pennant=new THREE.BufferGeometry();
  pennant.setAttribute('position',new THREE.Float32BufferAttribute([x,3.94,0,x,3.57,0,x+side*.58,3.78,0],3));
  pennant.computeVertexNormals();
  mesh(root,pennant,new THREE.MeshStandardMaterial({color:'#b32230',side:THREE.DoubleSide}),0,0,0);

  const leaf=new THREE.Group();
  leaf.name=side<0?'Left Ferris wheel gate leaf':'Right Ferris wheel gate leaf';
  leaf.position.x=side*halfWidth;
  root.add(leaf);
  leaves.push({leaf,side});
  const span=halfWidth-.028,dir=-side;
  for(const dx of [0,span])box(leaf,.09,1.52,.085,dir*dx,.79,0,blue);
  for(const y of [.12,.41,.88])box(leaf,span,.065,.070,dir*span/2,y,0,blue);
  const crown=[];
  for(let i=0;i<=12;i++){
   const t=i/12,px=dir*t*span,top=1.42+.24*t*t;
   crown.push([px,top,0]);
   if(i>0&&i<12)box(leaf,.030,top-.14,.038,px,(top+.14)/2,0,blue);
  }
  tube(leaf,crown,.044,blue);
  tube(leaf,crown.map(([px,y,z])=>[px,y+.022,z+.028]),.012,gold);
  sphere(leaf,.051,dir*(span-.15),.92,.055,gold);
 }

 const sign=new THREE.Shape();
 sign.moveTo(-2.33,2.85);
 sign.quadraticCurveTo(0,3.42,2.33,2.85);
 sign.lineTo(2.42,3.42);
 sign.quadraticCurveTo(1.27,3.82,.64,3.81);
 sign.quadraticCurveTo(0,4.78,-.64,3.81);
 sign.quadraticCurveTo(-1.27,3.82,-2.42,3.42);
 sign.closePath();
 const fascia=new THREE.ExtrudeGeometry(sign,{depth:.17,bevelEnabled:false,curveSegments:24});
 mesh(root,fascia,blue,0,0,0);
 const border=sign.getPoints(24);
 tube(root,border.map(p=>[p.x,p.y,.196]),.037,gold);
 const outline=new THREE.CurvePath();
 for(let i=1;i<border.length;i++)outline.add(new THREE.LineCurve3(
  new THREE.Vector3(border[i-1].x,border[i-1].y,.229),new THREE.Vector3(border[i].x,border[i].y,.229)));
 const count=Math.round(outline.getLength()/.155);
 for(let i=0;i<count;i++){
  const p=outline.getPointAt(i/count);
  sphere(root,.041,p.x,p.y,p.z,amber);
 }
 const label=document.createElement('canvas');
 label.width=1024;label.height=168;
 const context=label.getContext('2d');
 context.textAlign='center';context.textBaseline='middle';
 context.font='bold 108px Georgia, serif';context.lineWidth=9;
 context.strokeStyle='#8e2925';context.fillStyle='#fff0c6';
 context.strokeText('FERRIS WHEEL',512,86);context.fillText('FERRIS WHEEL',512,86);
 const texture=new THREE.CanvasTexture(label);
 texture.colorSpace=THREE.SRGBColorSpace;
 mesh(root,new THREE.PlaneGeometry(4.28,.52),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),0,3.44,.214);
 const badge=mesh(root,new THREE.TorusGeometry(.25,.022,8,32),gold,0,4.01,.224);
 for(let i=0;i<8;i++){
  const spoke=box(root,.017,.48,.025,0,4.01,.223,gold);
  spoke.rotation.z=i*Math.PI/8;
 }
 sphere(root,.045,badge.position.x,badge.position.y,.258,amber);

 const posts=[],planters=[];
 for(const side of [-1,1]){
  const x=side*2.05;
  for(let i=0;i<4;i++){
   const z=1.24+i*1.28;
   posts.push([x,z]);
   mesh(root,new THREE.CylinderGeometry(.17,.21,.065,14),silver,x,.01,z);
   mesh(root,new THREE.CylinderGeometry(.039,.047,.94,12),silver,x,.51,z);
   sphere(root,.079,x,1.025,z,silver);
   if(i<3)tube(root,[[x,.87,z],[x,.60,z+.32],[x,.48,z+.64],[x,.60,z+.96],[x,.87,z+1.28]],.033,red);
  }
  const px=side*2.80,pz=.48;
  planters.push([px,pz]);
  mesh(root,new THREE.CylinderGeometry(.48,.33,.52,18),blue,px,.24,pz);
  mesh(root,new THREE.CylinderGeometry(.43,.43,.045,18),soil,px,.51,pz);
  for(let i=0;i<20;i++){
   const a=i*2.399,rad=.09+.31*Math.sqrt(i/20),y=.56+(i%4)*.043;
   const leaf=sphere(root,.12,px+Math.cos(a)*rad,y,pz+Math.sin(a)*rad,greens[i%3]);
   leaf.scale.set(.12,.10,.12);
   sphere(root,.052,leaf.position.x,y+.105,leaf.position.z,blossoms[i%3]);
  }
 }
 let swing=0;
 return {
  root,
  get open(){return swing>1.43;},
  get closed(){return swing<.06;},
  update(dt,open){
   swing=THREE.MathUtils.damp(swing,open?1.54:0,12,dt);
   for(const {leaf,side} of leaves)leaf.rotation.y=-side*swing;
  },
  blocks(x,z){
   x-=root.position.x;z-=root.position.z;
   if(Math.abs(z)<.24&&Math.abs(x)<halfWidth&&!this.open)return true;
   if(Math.abs(Math.abs(x)-2.09)<.42&&Math.abs(z)<.43)return true;
   if(posts.some(([px,pz])=>Math.hypot(x-px,z-pz)<.27))return true;
   return planters.some(([px,pz])=>Math.hypot(x-px,z-pz)<.53)||
    (Math.abs(Math.abs(x)-2.05)<.16&&z>1.24&&z<5.08);
  }
 };
}
