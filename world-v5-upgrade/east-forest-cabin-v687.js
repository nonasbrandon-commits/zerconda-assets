import * as T from 'three';

const cabinX=891,cabinZ=-274;
const halfWidth=3.7,halfDepth=2.75,porchFront=4.7,stairEnd=6.15;
let floor=null, stairGround=0;
const local=(x,z)=>[z-cabinZ,cabinX-x];
export const inCabinClearing=(x,z)=>Math.abs(x-887)<11&&Math.abs(z-cabinZ)<7;
export function cabinBlocks(x,z){
 const [u,v]=local(x,z),a=Math.abs(u);
 return (a>3.48&&a<3.93&&Math.abs(v)<3.02)||
  (a<3.93&&v>-3.02&&v<-2.52)||
  (a>.68&&a<3.93&&v>2.49&&v<3.01)||
  (a>1.12&&a<3.83&&v>4.5&&v<4.96)||
  (a>3.48&&a<3.93&&v>=2.75&&v<4.96);
}
export function cabinWalkHeight(x,z){
 if(floor===null)return null;
 const [u,v]=local(x,z);
 if(Math.abs(u)<halfWidth&&v>=-halfDepth&&v<=porchFront)return floor;
 if(Math.abs(u)<=1.15&&v>porchFront&&v<stairEnd){
  const step=Math.max(0,Math.ceil(4*(stairEnd-v)/(stairEnd-porchFront))-1);
  return T.MathUtils.lerp(stairGround,floor,(step+1)/5);
 }
 return null;
}

export function addEastForestCabin(scene,terrain){
 const root=new T.Group();
 root.name='Abandoned east forest cabin';
 const ground=[];
 for(const x of [886.3,889,893.75])for(const z of [-277.7,-274,-270.3])ground.push(terrain(x,z));
 floor=Math.max(...ground)+.34;
 stairGround=terrain(cabinX-stairEnd,cabinZ);
 root.position.set(cabinX,floor,cabinZ);
 root.rotation.y=-Math.PI/2;
 scene.add(root);
 let seed=781;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const grain=document.createElement('canvas');grain.width=256;grain.height=96;
 const ctx=grain.getContext('2d');
 ctx.fillStyle='#8d806e';ctx.fillRect(0,0,256,96);
 for(let i=0;i<1600;i++){
  const x=rand()*256,y=rand()*96;
  ctx.strokeStyle=rand()<.54?'rgba(37,24,15,.21)':'rgba(228,220,193,.17)';
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+22,y+rand()*3-1.5,x+6+rand()*125,y+rand()*2);ctx.stroke();
 }
 const woodMap=new T.CanvasTexture(grain);woodMap.colorSpace=T.SRGBColorSpace;woodMap.anisotropy=8;
 const stoneMap=new T.TextureLoader().load(new URL('./assets/alpine-granite-v155.png',import.meta.url).href);
 stoneMap.colorSpace=T.SRGBColorSpace;
 const material=(color,map=null)=>new T.MeshStandardMaterial({color,map,roughness:.95,bumpMap:map,bumpScale:.032,side:T.DoubleSide});
 const boards=['#9d8b70','#79674f','#857965','#aa9b80','#685e51','#93866d'].map(c=>material(c,woodMap));
 const trim=material('#68533d',woodMap),dark=material('#2b2117',woodMap);
 const slate=['#494940','#5b5c50','#6c6958','#454842','#817762','#424338'].map(c=>material(c,stoneMap));
 const moss=material('#536034',stoneMap),stone=material('#9c8b70',stoneMap);
 const iron=material('#6f412b',stoneMap),hoop=material('#343430'),glass=material('#394b49');
 const boxGeometry=new T.BoxGeometry(1,1,1),batches=new Map();
 const temp=new T.Object3D();
 function box(w,h,d,x,y,z,mat,rx=0,ry=0,rz=0){
  temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix();
  const list=batches.get(mat)||[];list.push(temp.matrix.clone());batches.set(mat,list);
 }
 const wood=()=>boards[Math.floor(rand()*boards.length)];
 const shingle=()=>slate[Math.floor(rand()*slate.length)];
 for(const u of [-3.48,0,3.48])for(const v of [-2.45,2.55,4.45]){
  if(u===0&&v>4)continue;
  const y=terrain(cabinX-v,cabinZ+u)-floor;
  box(.43,-y+.12,.48,u,y*.5-.06,v,stone);
 }
 for(let i=0;i<34;i++)box(.207,.12,7.44,-3.56+i*.216,-.06,.98,wood());
 for(let step=0;step<4;step++){
  const y=T.MathUtils.lerp(stairGround,floor,(4-step)/5)-floor;
  box(2.28,.14,.39,0,y-.07,porchFront+(step+.5)*(stairEnd-porchFront)/4,wood());
 }
 for(const side of [-1,1]){
  box(.19,2.64,.19,side*3.5,1.32,4.52,trim);
  box(.2,2.94,.22,side*3.6,1.47,2.72,trim);
  box(.12,.11,1.66,side*3.55,.88,3.59,trim);
  box(2.3,.12,.13,side*2.33,.88,4.53,trim);
  for(let j=0;j<8;j++)box(.075,.65,.08,side*(1.24+j*.31),.48,4.53,wood(),0,0,(rand()-.5)*.14);
 }
 function wall(z,turn,isFront){
  for(let row=0;row<13;row++){
   const y=.125+row*.22;
   const gaps=isFront?[[-.74,.74,0,9],[-2.96,-1.82,4,9],[1.77,2.98,4,9]]:[[.9,2.2,4,9]];
   let start=-3.69;
   for(const [l,r,lo,hi] of gaps){
    if(row<lo||row>hi)continue;
    board(start,l);start=r;
   }
   board(start,3.69);
   function board(a,b){if(b-a>.07)box(b-a-.014,.213,.145,(a+b)/2,y,z,wood(),0,turn,(rand()-.5)*.012)}
  }
 }
 wall(2.75,0,true);wall(-2.75,0,false);
 for(const side of [-1,1]){
  for(let row=0;row<13;row++){
   const y=.125+row*.22;
   for(let col=0;col<4;col++){
    if((col===1&&row>=5&&row<=8)||(col===0&&row===3))continue;
    box(.145,.205,1.37,side*3.68,y,-2.065+col*1.38,wood(),0,(rand()-.5)*.022,(rand()-.5)*.015);
   }
  }
  for(let i=0;i<20;i++){
   const v=(i-9.5)*.272,h=1.62*(1-Math.abs(v)/2.82);
   if(Math.abs(v)<.42) {if(h>.98)box(.12,h-.98,.26,side*3.69,3.78+(h-.98)*.5,v,wood());}
   else box(.13,h,.257,side*3.68,2.82+h/2,v,wood());
  }
  box(.17,.15,5.64,side*3.72,2.82,0,trim);
 }
 for(const x of [-2.39,2.37]){
  for(const side of [-1,1]){
   box(.093,1.43,.19,x+side*.62,1.48,2.82,trim);
   box(1.33,.095,.19,x,1.48+side*.67,2.82,trim);
  }
  box(.053,1.27,.1,x,1.48,2.87,trim);
  box(1.19,.052,.09,x,1.47,2.87,trim);
  for(let i=0;i<7;i++)box(.12+rand()*.2,.10+rand()*.22,.025,x+(rand()-.5)*.93,1.07+rand()*.84,2.85,glass,0,0,rand()*1.5);
 }
 for(const x of [-.82,.82])box(.15,2.29,.24,x,1.145,2.74,trim);
 box(1.78,.16,.25,0,2.31,2.74,trim);
 box(.82,2.0,.11,-.63,1.01,2.25,trim,0,-1.06);
 const roofAngle=Math.atan2(1.66,3.01);
 for(const side of [-1,1]){
  for(let r=0;r<9;r++)for(let c=0;c<26;c++){
   const x=(c-12.5)*.305+(r%2)*.11,v=(r+.65)*.35;
   if(side===1&&((r>=3&&r<=5&&c>=9&&c<=12)||(r>=6&&r<=7&&c>=20&&c<=22)))continue;
   if(side===-1&&r>=3&&r<=4&&c>=13&&c<=16)continue;
   const y=4.55-v*Math.tan(roofAngle);
   box(.31,.062,.457,x,y,side*v,shingle(),side*roofAngle,0,(rand()-.5)*.045);
   if(rand()<.13)box(.24,.027,.29,x,y+.042,side*v,moss,side*roofAngle);
  }
  for(let u=-3.58;u<3.8;u+=.79)box(.12,.15,3.43,u,3.64,side*1.48,trim,side*roofAngle);
  for(const u of [-3.94,3.94])box(.12,.18,3.57,u,3.69,side*1.56,trim,side*roofAngle);
 }
 for(let i=0;i<25;i++)box(.35,.085,.37,-3.85+i*.32,4.58,0,shingle(),0,0,(rand()-.5)*.08);
 for(let r=0;r<6;r++)for(let c=0;c<24;c++){
  const v=2.74+r*.36,x=(c-11.5)*.326;
  if((r===2||r===3)&&c>=12&&c<=15)continue;
  box(.34,.068,.447,x,3.01-r*.055,v,shingle(),.153);
 }
 box(7.9,.16,.17,0,2.67,4.54,trim);
 for(let row=0;row<23;row++){
  for(let i=0;i<3;i++)box(.31,.204,.74,-2.53+i*.304+(row%2)*.065,.1+row*.217,-.61+(rand()-.5)*.04,[stone,...slate][Math.floor(rand()*7)],0,0,(rand()-.5)*.09);
 }
 box(1.15,.15,.98,-2.19,5.12,-.61,stone);
 // Rocking chair and discarded crate.
 for(const x of [-2.29,-1.78]){
  box(.095,.10,.83,x,.12,3.58,trim,.08);
  box(.095,.56,.10,x,.36,3.83,trim,-.16);
  box(.095,1.05,.10,x,.62,3.29,trim,-.23);
 }
 for(let i=0;i<5;i++)box(.091,.05,.53,-2.26+i*.113,.52,3.57,wood());
 box(.62,.08,.11,-2.04,1.17,3.17,trim);
 for(let i=0;i<5;i++)box(.063,.62,.07,-2.25+i*.108,.86,3.23,wood(),-.23);
 const barrel=new T.Mesh(new T.CylinderGeometry(.33,.29,.82,16),iron);
 barrel.position.set(2.55,.41,3.5);root.add(barrel);
 for(const y of [.12,.43,.73]){
  const ring=new T.Mesh(new T.CylinderGeometry(.334,.334,.05,16,1,true),hoop);
  ring.position.set(2.55,y,3.5);root.add(ring);
 }
 box(.63,.5,.58,-3.0,.25,3.67,wood());
 for(let i=0;i<10;i++){
  const x=i<5?-3.45:3.44;
  for(let j=0;j<12;j++)box(.075+rand()*.10,.06+rand()*.08,.025,x+(rand()-.5)*.42,2.93-j*.13+(rand()-.5)*.12,2.85+(i%5)*.017,moss,0,rand(),rand());
 }
 const stain=document.createElement('canvas');stain.width=128;stain.height=128;
 const draw=stain.getContext('2d');draw.fillStyle='#c8b9a1';draw.fillRect(0,0,128,128);
 draw.fillStyle='#70271c';
 for(let i=0;i<110;i++){
  const x=63+(rand()-.5)*81,y=49+(rand()-.5)*65;
  draw.beginPath();draw.ellipse(x,y,1+rand()*8,1+rand()*13,rand(),0,Math.PI*2);draw.fill();
  if(i%8===0)draw.fillRect(x,y,1+rand()*2,15+rand()*48);
 }
 const ragMap=new T.CanvasTexture(stain);ragMap.colorSpace=T.SRGBColorSpace;
 const rag=new T.Mesh(new T.PlaneGeometry(.67,.78,8,7),material('#c1b082',ragMap));
 const vertices=rag.geometry.attributes.position;
 for(let i=0;i<vertices.count;i++)vertices.setXYZ(i,vertices.getX(i),vertices.getY(i)+(vertices.getY(i)<-.26?rand()*.12:0),Math.sin(vertices.getX(i)*21)*.06);
 rag.geometry.computeVertexNormals();rag.position.set(-2.69,.54,4.61);root.add(rag);
 for(const [mat,matrices] of batches){
  const batch=new T.InstancedMesh(boxGeometry,mat,matrices.length);
  matrices.forEach((m,i)=>batch.setMatrixAt(i,m));
  batch.receiveShadow=true;
  root.add(batch);
 }
 return root;
}
