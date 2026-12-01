import * as THREE from 'three';

export const EAST_PASSAGE={x:618,z:-657};

export function addEastPassageTerrace(root){
 const group=new THREE.Group();group.name='East wall garden terrace';root.add(group);
 const material=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
 let seed=657;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function masonry(columns,rows,colors){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'),w=512/columns,h=512/rows;
  ctx.fillStyle='#625d58';ctx.fillRect(0,0,512,512);
  for(let y=0;y<rows;y++)for(let x=-1;x<columns;x++){
   const left=(x+(y%2)*.5)*w;
   ctx.fillStyle=colors[Math.floor(random()*colors.length)];ctx.fillRect(left+1,y*h+1,w-2,h-2);
   ctx.fillStyle='#ffffff28';ctx.fillRect(left+2,y*h+2,w-4,2);
  }
  for(let i=0;i<13000;i++){
   ctx.fillStyle=random()<.52?'#271d171b':'#fff0d219';
   ctx.fillRect(random()*512,random()*512,1+random()*3,1+random()*2);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
  return map;
 }
 const tiles=masonry(8,11,['#978b80','#aaa094','#827d76','#8f8885','#766f69','#a29b94']);tiles.repeat.set(5,5);
 const bricks=masonry(7,5,['#8e8171','#766d64','#a09683','#62594f','#8f8980']);
 const pavers=new THREE.MeshStandardMaterial({map:tiles,roughness:.74});
 const stone=new THREE.MeshStandardMaterial({map:bricks,roughness:.91});
 const cap=material('#918778'),dirt=material('#43372a'),wood=material('#9b5b2f'),iron=material('#252722');
 const lamp=new THREE.MeshBasicMaterial({color:'#ffcf96'});
 const leafMaterial=color=>new THREE.MeshStandardMaterial({color,roughness:.79,side:THREE.DoubleSide});
 const greens=['#263815','#415621','#587231','#6c8131','#82943b'].map(leafMaterial);
 const reds=['#661723','#981f32','#b93847'].map(leafMaterial);
 const flowers=['#e685b2','#a92b68','#fff0ce','#d7b77d','#e7ab41'].map(color=>material(color,.74));
 const leaf=new THREE.BufferGeometry();
 leaf.setAttribute('position',new THREE.Float32BufferAttribute([
  0,0,0, -.20,.31,.09, .20,.31,.09, -.17,.72,.16, .17,.72,.16, 0,1,.34, 0,.48,.20,
 ],3));
 leaf.setIndex([0,1,6,0,6,2,1,3,6,6,4,2,3,5,6,6,5,4]);
 leaf.computeVertexNormals();
 const barkCanvas=document.createElement('canvas');barkCanvas.width=256;barkCanvas.height=256;
 const barkDraw=barkCanvas.getContext('2d');
 barkDraw.fillStyle='#67462d';barkDraw.fillRect(0,0,256,256);
 for(let i=0;i<950;i++){
  const x=random()*256,y=random()*256,len=8+random()*72;
  barkDraw.strokeStyle=['#35211690','#ad845b78','#513322aa','#c4986950'][i%4];
  barkDraw.lineWidth=.6+random()*4;
  barkDraw.beginPath();barkDraw.moveTo(x,y);
  barkDraw.bezierCurveTo(x+9,y+len*.30,x-6,y+len*.59,x+2,y+len);
  barkDraw.stroke();
 }
 const barkMap=new THREE.CanvasTexture(barkCanvas);
 barkMap.colorSpace=THREE.SRGBColorSpace;barkMap.anisotropy=4;
 const bark=new THREE.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.125,roughness:.98});
 const obstacles=[],cube=new THREE.BoxGeometry(),petal=new THREE.SphereGeometry(1,7,5);
 const branch=new THREE.CylinderGeometry(.56,1,1,8),trunk=new THREE.CylinderGeometry(.61,1,1,11);
 const up=new THREE.Vector3(0,1,0);
 function mesh(geo,mat,x,y,z,sx,sy,sz){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.receiveShadow=true;group.add(m);return m;
 }
 function box(w,h,d,x,y,z,mat,solid=false){
  const m=mesh(cube,mat,x,y,z,w,h,d);
  if(solid)obstacles.push([x,z,w/2,d/2]);
  return m;
 }
 box(18,.09,24,0,.015,-24,pavers);
 box(3.4,.055,1.1,0,.028,-11.7,pavers);
 for(const side of [-1,1])box(.18,.08,24,side*8.93,.025,-24,cap);
 for(const z of [-12.1,-35.9])box(17.9,.08,.18,0,.025,z,cap);
 function blades(x,y,z,yaw,length,width,pitch,shade){
  const blade=mesh(leaf,shade,x,y,z,width,length,length);
  blade.rotation.set(pitch,yaw,(random()-.5)*.8,'YXZ');
 }
 function blossom(x,y,z,white){
  const start=random()*Math.PI*2;
  for(let layer=0;layer<2;layer++){
   const count=layer===0?8:5, radius=layer===0?.071:.04;
   for(let i=0;i<count;i++){
    const angle=start+i*Math.PI*2/count;
    const floret=mesh(petal,flowers[white?2+((i+layer)%4===0?1:0):((i+layer)%3===0?1:0)],
     x+Math.cos(angle)*radius,y+layer*.026,z+Math.sin(angle)*radius,.047,.026,.034);
    floret.rotation.y=-angle;
   }
  }
  mesh(petal,flowers[4],x,y+.052,z,.023,.019,.023);
 }
 function planter(x,z,index,wide=2.55){
  box(wide,.50,1.85,x,.29,z,stone,true);
  box(wide+.15,.09,1.98,x,.55,z,cap);
  box(wide-.24,.015,1.52,x,.607,z,dirt);
  const accent=x+(index%2?-.64:.64);
  for(let i=0;i<24;i++){
   const angle=i*2.399;
   blades(accent+(random()-.5)*.16,.61+(i%4)*.04,z+.18,angle,.45+random()*.46,.19+random()*.10, .34+random()*1.05,reds[i%3]);
  }
  for(let i=0;i<2;i++){
   const cx=x+(i===0?0:(x-accent)),cz=z+(i===0?.26:-.20);
   for(let j=0;j<47;j++){
    const angle=j*2.399,rad=.15+random()*.32;
    blades(cx+Math.cos(angle)*rad,.64+random()*.28,cz+Math.sin(angle)*rad,angle,.18+random()*.23,.18+random()*.18,.30+random()*1.46,greens[j%4]);
   }
   for(let j=0;j<9;j++){
    const angle=j*2.399,rad=j===0?0:.14+random()*.26;
    blossom(cx+Math.cos(angle)*rad,1.02+random()*.16-rad*.25,cz+Math.sin(angle)*rad,i===0);
   }
  }
  for(let i=0;i<12;i++){
   const start=x+(index%2?1:-1)*(.60+random()*.46);
   for(let j=0;j<8;j++){
    const t=j/7;
    blades(start+Math.sin(t*5+i)*.069,.76-t*(.47+i%3*.078),z+.85+.17*Math.sin(t*2.3),i*2.399+j,.14+random()*.09,.16,1.85+t*.73,greens[3+i%2]);
   }
  }
  box(.40,.075,.018,x,.32,z+.936,lamp);
 }
 function bench(x,z){
  for(let i=0;i<5;i++)box(2.38,.065,.085,x,.53,z-.22+i*.104,wood);
  for(let i=0;i<4;i++)box(2.38,.083,.07,x,.74+i*.104,z+.25,wood);
  for(const side of [-1,1]){
   const bx=x+side*1.00;
   box(.065,.46,.08,bx,.29,z-.22,iron);
   box(.065,.98,.08,bx,.56,z+.24,iron);
   box(.064,.065,.51,bx,.77,z,iron);
  }
  obstacles.push([x,z,1.19,.33]);
 }
 function bollard(x,z){
  box(.25,.81,.25,x,.465,z,iron,true);
  box(.23,.17,.23,x,.87,z,lamp);
  box(.27,.065,.27,x,.98,z,iron);
 }
 function limb(geometry,start,end,radius){
  const direction=end.clone().sub(start);
  const mid=start.clone().addScaledVector(direction,.5);
  const woodMesh=mesh(geometry,bark,mid.x,mid.y,mid.z,radius,direction.length(),radius);
  woodMesh.quaternion.setFromUnitVectors(up,direction.normalize());
 }
 function tree(x,z,height){
  box(2.15,.35,2.15,x,.21,z,stone,true);
  box(1.9,.06,1.9,x,.40,z,dirt);
  const p=(dx,y,dz)=>new THREE.Vector3(x+dx,.40+y*height,z+dz);
  const base=p(0,0,0),fork=p(.10,.43,-.05);
  limb(trunk,base,fork,.28);
  limb(branch,fork,p(.19,.77,.05),.18);
  for(let i=0;i<6;i++){
   const yaw=i*2.399,dx=Math.cos(yaw),dz=Math.sin(yaw);
   limb(branch,base.clone().add(new THREE.Vector3(0,.22,0)),p(dx*.63,.005,dz*.63),.115);
   const reach=1.19+random()*.69;
   const elbow=p(dx*reach*.52,.59+random()*.08,dz*reach*.52);
   limb(branch,fork,elbow,.135);
   for(let j=0;j<4;j++){
    const heading=yaw+(j-1.5)*.57;
    const spread=reach+.23+random()*.46;
    const tip=p(Math.cos(heading)*spread,.70+random()*.23,Math.sin(heading)*spread);
    limb(branch,elbow,tip,.067);
    for(let k=0;k<67;k++){
     const angle=k*2.399,rad=Math.sqrt(random())*.93;
     blades(tip.x+Math.cos(angle)*rad,tip.y+(random()-.42)*.77,tip.z+Math.sin(angle)*rad,
      angle,.24+random()*.32,.16+random()*.28,.38+random()*1.82,greens[(i+j+k)%greens.length]);
    }
   }
  }
 }
 for(const side of [-1,1]){
  tree(side*7,-16.5,6.1);
  tree(side*7.25,-29,6.8);
  for(const [i,z] of [-14,-21.7,-26.5,-33.5].entries()){
   planter(side*(i===0?5.65:6.9),z,i+(side===1?1:0));
   bollard(side*3.45,z-.86);
  }
  bench(side*5.25,-19);bench(side*5.05,-24.2);bench(side*5.15,-31);
  box(.42,.83,.42,side*7.0,.5,-19,iron,true);
  for(const z of [-15,-31]){
   const glow=new THREE.PointLight('#ffb86d',10,6,2);glow.position.set(side*4.7,.83,z);group.add(glow);
  }
 }
 // Stack irregular stones over a recessed mortar backing around the opening.
 const mortar=material('#4b4034'),trim=material('#383731');
 const fieldstone=['#51483d','#716052','#8c7660','#a38b71','#625b51','#796c5f'].map(color=>material(color,.95));
 const rock=new THREE.DodecahedronGeometry(1);
 let stoneSeed=620;
 const variation=()=>((stoneSeed=(Math.imul(stoneSeed,1664525)+1013904223)>>>0)/4294967296);
 function stonePanel(left,right,bottom,top){
  const depth=-12.03;
  box(right-left,top-bottom,.41,(left+right)/2,(bottom+top)/2,depth,mortar,bottom===0);
  const rows=Math.round((top-bottom)/.19),rowHeight=(top-bottom)/rows;
  for(let row=0;row<rows;row++){
   let start=left;
   while(start<right-.015){
    const span=Math.min(right-start,.22+variation()*.38);
    const shade=fieldstone[Math.floor(variation()*fieldstone.length)];
    const y=bottom+(row+.5)*rowHeight;
    const block=mesh(rock,shade,start+span/2,y,-12.24-variation()*.025,span*.55,rowHeight*.55,.07+variation()*.035);
    block.rotation.z=(variation()-.5)*.075;
    start+=span;
   }
  }
 }
 stonePanel(-2.88,-1.30,0,3.76);
 stonePanel(1.30,2.88,0,3.76);
 stonePanel(-1.30,1.30,3.23,3.76);
 box(5.92,.12,.59,0,3.82,-12.06,cap);
 box(2.66,.16,.41,0,3.16,-12.06,trim);
 for(const side of [-1,1]){
  const x=side*2.12;
  box(.24,.40,.12,x,2.39,-12.40,iron);
  for(const y of [2.22,2.55]){
   box(.20,.075,.14,x,y,-12.45,lamp);
   const wash=new THREE.SpotLight('#ffbd79',14,3,Math.PI/3,.67,2);
   wash.position.set(x,y,-12.71);
   wash.target.position.set(x,y+(y>2.4?.63:-.63),-12.25);
   group.add(wash,wash.target);
  }
 }
 const batches=new Map();
 for(const child of group.children){
  if(!child.isMesh)continue;
  const key=child.geometry.uuid+'/'+child.material.uuid;
  const batch=batches.get(key)??[];
  batch.push(child);
  batches.set(key,batch);
 }
 for(const batch of batches.values()){
  if(batch.length<2)continue;
  const first=batch[0];
  const instances=new THREE.InstancedMesh(first.geometry,first.material,batch.length);
  instances.castShadow=first.castShadow;
  instances.receiveShadow=first.receiveShadow;
  batch.forEach((child,i)=>{
   child.updateMatrix();
   instances.setMatrixAt(i,child.matrix);
   group.remove(child);
  });
  instances.computeBoundingSphere();
  group.add(instances);
 }
 return {root:group,blocks(x,z){return obstacles.some(([cx,cz,hx,hz])=>Math.abs(x-cx)<hx+.28&&Math.abs(z-cz)<hz+.28);}};
}
