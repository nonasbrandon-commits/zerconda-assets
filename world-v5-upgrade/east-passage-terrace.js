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
 const greens=['#3d632c','#547934','#6d8739','#355432'].map(c=>material(c));
 const flowers=['#bc6496','#d681af','#ede1c2','#a64737'].map(c=>material(c));
 const obstacles=[],cube=new THREE.BoxGeometry(),foliage=new THREE.IcosahedronGeometry(1,1),flowerGeo=new THREE.IcosahedronGeometry(1,0);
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
 function planter(x,z,index,wide=2.55){
  box(wide,.50,1.85,x,.29,z,stone,true);
  box(wide+.15,.09,1.98,x,.55,z,cap);
  box(wide-.24,.015,1.52,x,.607,z,dirt);
  for(let i=-1;i<=1;i++){
   const cx=x+i*wide*.27,cz=z+(i===0?-.11:.18);
   mesh(foliage,greens[(index+i+5)%4],cx,.84,cz,.43,.34,.35);
   for(let j=0;j<10;j++){
    const a=j*2.399,rad=.14+random()*.26;
    mesh(flowerGeo,flowers[(index+(i===0?2:0))%4],cx+Math.cos(a)*rad,1.02+random()*.19,cz+Math.sin(a)*rad,.095,.075,.093);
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
 function tree(x,z,height){
  box(2.15,.35,2.15,x,.21,z,stone,true);
  box(1.9,.06,1.9,x,.40,z,dirt);
  const trunk=new THREE.CylinderGeometry(.14,.28,1,9),bark=material('#6b4d34');
  mesh(trunk,bark,x,.38+height*.31,z,1,height*.62,1);
  for(let i=0;i<14;i++){
   const a=i*2.399,spread=i===0?0:.64+random()*1.27,y=.38+height*(.66+random()*.22);
   mesh(foliage,greens[i%4],x+Math.cos(a)*spread,y,z+Math.sin(a)*spread,1.22+random()*.53,1.02+random()*.44,1.18+random()*.55);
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
