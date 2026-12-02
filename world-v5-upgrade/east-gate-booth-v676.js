import * as T from 'three';

const metal=new T.MeshStandardMaterial({color:'#28323a',roughness:.68,metalness:.3});
const frame=new T.MeshStandardMaterial({color:'#171f25',roughness:.72});
const base=new T.MeshStandardMaterial({color:'#777d77',roughness:.95});
const desktop=new T.MeshStandardMaterial({color:'#757065',roughness:.76});
const glass=new T.MeshStandardMaterial({color:'#9cc3cf',transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide,roughness:.21});
const keys=new T.MeshStandardMaterial({color:'#77858b',roughness:.9});
const glow=new T.MeshBasicMaterial({color:'#73cfdf'});
const white=new T.MeshBasicMaterial({color:'#d4e0d9'});

export function eastGateBoothFootprint(x,z,margin=0){
 return Math.abs(x-609.6)<3.15+margin&&Math.abs(Math.abs(z)-21.5)<2.73+margin;
}

export function createEastGateBooth(z){
 const root=new T.Group();
 root.name='East gate security booth';
 root.position.set(-8.4,0,z);
 const solid=[];
 function box(name,w,h,d,x,y,z,material,parent=root){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.name=name;
  mesh.position.set(x,y,z);
  mesh.receiveShadow=!material.transparent;
  parent.add(mesh);
  return mesh;
 }
 function obstacle(x,z,w,d){solid.push({x,z,w,d});}
 function window(x,depth,center){
  box('Glazing',.048,2.02,depth,x,2.00,center,glass);
  box('Lower sill',.13,.09,depth,x,.99,center,frame);
  box('Upper frame',.13,.10,depth,x,3.02,center,frame);
 }
 box('Flush interior floor',6.10,.045,5.36,0,.0015,0,base);
 box('Roof',6.78,.26,6.03,0,3.49,0,frame);
 box('Roof fascia',6.57,.15,5.78,0,3.29,0,metal);
 box('Rear wall',.15,3.20,5.4,2.93,1.62,0,metal);
 obstacle(2.93,0,.19,5.44);
 for(const side of [-1,1]){
  const end=side*2.65;
  box('Side window',5.78,2.05,.046,0,2.00,end,glass);
  box('Side plinth',5.95,.95,.14,0,.498,end,base);
  box('Header',6.0,.16,.16,0,3.08,end,metal);
  obstacle(0,end,6.05,.18);
  for(const x of [-2.94,0,2.94])box('Corner mullion',.13,3.22,.14,x,1.63,end,frame);
 }
 const wallX=-2.99,opening=1.48,doorWidth=1.64;
 const doorLeft=opening-doorWidth/2,doorRight=opening+doorWidth/2;
 for(const [start,end] of [[-2.66,doorLeft],[doorRight,2.66]]){
  const depth=end-start,mid=(start+end)/2;
  box('Front plinth',.14,.95,depth,wallX,.498,mid,base);
  window(wallX,depth,mid);
  obstacle(wallX,mid,.19,depth);
 }
 for(const jamb of [-2.66,-1.20,doorLeft,doorRight,2.66])box('Mullion',.12,3.08,.10,wallX,1.56,jamb,frame);
 box('Door transom',.14,.72,doorWidth,wallX,2.67,opening,glass);
 box('Sliding door track',.19,.11,3.20,wallX-.065,2.30,.59,frame);
 const door=new T.Group();
 door.name='Sliding security door';
 door.position.set(wallX-.112,0,opening);
 root.add(door);
 box('Door glass',.042,1.76,doorWidth-.15,0,1.34,0,glass,door);
 box('Door kick plate',.064,.36,doorWidth-.10,0,.216,0,metal,door);
 for(const edge of [-1,1]){
  box('Door stile',.091,2.22,.082,0,1.134,edge*(doorWidth-.075)/2,frame,door);
  box('Door rail',.091,.09,doorWidth,0,1.134+edge*1.067,0,frame,door);
  box('Door pull',.105,.26,.047,edge*.069,1.17,.46,metal,door);
 }
 const workX=-1.85,workZ=-1.38;
 box('Desk worktop',1.24,.072,2.12,workX,.80,workZ,desktop);
 for(const end of [-1,1])box('Desk pedestal',1.10,.74,.36,workX,.397,workZ+end*.83,metal);
 obstacle(workX,workZ,1.24,2.12);
 box('Monitor foot',.28,.034,.38,-2.16,.853,-1.56,frame);
 box('Monitor stand',.076,.19,.09,-2.16,.955,-1.56,metal);
 box('Monitor enclosure',.086,.40,.66,-2.15,1.20,-1.56,frame);
 box('Monitor display',.006,.349,.611,-2.102,1.201,-1.56,glow);
 for(let i=0;i<4;i++)box('Monitor status line',.007,.015,.24-(i%2)*.07,-2.097,1.30-i*.053,-1.68,white);
 box('Keyboard deck',.25,.023,.53,-1.68,.853,-1.58,metal);
 for(let row=0;row<4;row++)for(let column=0;column<12;column++)
  box('Key',.035,.009,.032,-1.764+row*.049,.869,-1.802+column*.04,keys);
 box('Mouse',.11,.033,.067,-1.66,.855,-1.215,frame);
 box('Phone base',.25,.042,.22,-1.99,.858,-.63,frame);
 box('Telephone handset',.21,.065,.055,-1.99,.896,-.705,metal);
 box('Phone LCD',.050,.004,.084,-2.05,.883,-.589,glow);
 for(let row=0;row<3;row++)for(let column=0;column<3;column++)
  box('Phone key',.017,.007,.017,-2.006+row*.035,.884,-.619+column*.032,keys);
 let openness=0;
 return {root,update(dt,player){
  const near=Math.abs(player.x-(582-8.4+wallX))<2.1&&Math.abs(player.z-(z+opening))<1.45;
  openness=T.MathUtils.damp(openness,near?1:0,8,dt);
  door.position.z=opening-1.98*openness;
 },contains(x,wz){return Math.abs(x+8.4)<3.38&&Math.abs(wz-z)<2.9;},blocks(x,wz,radius){
  x+=8.4;
  const zLocal=wz-z;
  return solid.some(s=>Math.abs(x-s.x)<s.w/2+radius&&Math.abs(zLocal-s.z)<s.d/2+radius)||
   (Math.abs(x-door.position.x)<.068+radius&&Math.abs(zLocal-door.position.z)<doorWidth/2+radius);
 }};
}
