export const airfieldParkingRows=[
 {x:-106,z:-329.4,width:5.55,length:27.3},
 {x:-82,z:-329.4,width:5.55,length:27.3},
];

export function addAirfieldParking(THREE,parent,{asphalt,paving,grass,merge}){
 const root=new THREE.Group();
 root.name='North Airfield visitor parking';
 parent.add(root);
 const chalk=new THREE.MeshStandardMaterial({color:'#eee9d9',roughness:.83});
 const blue=new THREE.MeshStandardMaterial({color:'#32639b',roughness:.82});
 const chock=new THREE.MeshStandardMaterial({color:'#a19785',roughness:.95});
 const colliders=[],batches=new Map();
 function slab(w,h,d,x,y,z,material,rotation=0){
  const geometry=new THREE.BoxGeometry(w,h,d).rotateY(rotation).translate(x,y,z);
  const batch=batches.get(material)??[];
  batch.push(geometry);
  batches.set(material,batch);
 }
 const bays=[];
 for(const row of airfieldParkingRows){
  const {x,z,width,length}=row;
  slab(width,.012,length,x,.126,z,asphalt);
  const west=x<-96;
  const outer=x+(west?-1:1)*width/2;
  slab(.16,.074,length,outer,.158,z,paving);
  for(let i=0;i<9;i++){
   const spotZ=z+12.0-i*3;
   const accessible=!west&&i===0;
   if(accessible)slab(width-.30,.006,2.83,x,.138,spotZ,blue);
   slab(width-.16,.005,.095,x,.144,spotZ+1.5,chalk);
   if(i===8)slab(width-.16,.005,.095,x,.144,spotZ-1.5,chalk);
   const stop=x+(west?-1:1)*2.06;
   slab(.20,.11,1.8,stop,.182,spotZ,chock);
   colliders.push([stop,spotZ,.10,.90]);
   bays.push({x,z:spotZ,accessible});
  }
  for(const end of [-1,1]){
   const curbZ=z+end*(length/2+.33);
   slab(width,.11,.62,x,.176,curbZ,paving);
   if(grass)slab(width-.26,.012,.37,x,.237,curbZ,grass);
  }
 }
 // A marked crossing joins both banks of bays and meets the terminal-side pavement.
 const crossingZ=-313.4;
 for(let x=-102.55;x<-84.9;x+=1.02)slab(.49,.006,2.05,x,.139,crossingZ,chalk);
 slab(22,.034,1.64,-72.1,.135,-313.4,paving);
 slab(1.62,.032,4.75,-62.6,.137,-311.32,paving);
 for(const [material,parts] of batches){
  const geometry=merge(parts);
  parts.forEach(part=>part.dispose());
  const mesh=new THREE.Mesh(geometry,material);
  mesh.receiveShadow=true;
  root.add(mesh);
 }
 root.userData.parkingBays=bays;
 return {root,blocks(x,z){
  return colliders.some(([cx,cz,hx,hz])=>Math.abs(x-cx)<hx+.13&&Math.abs(z-cz)<hz+.13);
 }};
}
