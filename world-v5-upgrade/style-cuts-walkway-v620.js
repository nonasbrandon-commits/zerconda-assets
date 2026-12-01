export const styleCutsWalkway={west:-82.2,east:-13.8,z:-33.6,width:1.78,y:.046};

export function addStyleCutsWalkway(THREE, scene){
 const {west,east,z,width,y}=styleCutsWalkway;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const context=canvas.getContext('2d');
 context.fillStyle='#5e5c55';
 context.fillRect(0,0,256,256);
 let seed=148;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let row=0;row<3;row++){
  const height=256/3;
  const top=row*height;
  for(let col=-1;col<4;col++){
   const left=col*64+(row%2)*32;
   const shade=130+Math.floor(random()*32);
   context.fillStyle=`rgb(${shade+10},${shade+7},${shade})`;
   context.fillRect(left+1,top+1,62,height-2);
   context.fillStyle='#ffffff32';
   context.fillRect(left+2,top+2,60,1);
   context.fillStyle='#25201c42';
   context.fillRect(left+2,top+height-3,60,1);
   for(let i=0;i<90;i++){
    context.fillStyle=i%2?'#3a322825':'#fff1d437';
    context.fillRect(left+3+random()*58,top+3+random()*(height-6),random()*2.2,random()*1.4);
   }
  }
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=THREE.RepeatWrapping;
 map.repeat.x=28;
 map.anisotropy=4;
 const mesh=new THREE.Mesh(
  new THREE.PlaneGeometry(east-west,width).rotateX(-Math.PI/2),
  new THREE.MeshStandardMaterial({map,roughness:.92})
 );
 mesh.name='Style Cuts stone walkway to Club Zerconda sidewalks';
 mesh.position.set((west+east)/2,y,z);
 mesh.receiveShadow=true;
 mesh.userData.walkway={...styleCutsWalkway};
 scene.add(mesh);
 return mesh;
}
