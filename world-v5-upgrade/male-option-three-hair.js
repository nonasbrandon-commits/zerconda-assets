import {
 BufferGeometry, DoubleSide, Float32BufferAttribute, Group, MathUtils,
 Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, Vector3,
} from "three";

const { smoothstep } = MathUtils;
const TURN = 2*Math.PI;
const CROP = "Option 3 fitted close curls";
const CENTER_Z = .049;
const CROWN_Y = 1.7269;
const SAMPLES = 72;
const PROFILE_ROWS = 20;

function angleMagnitude(theta) {
 return Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
}

function hairline(theta) {
 const turn=angleMagnitude(theta);
 return 1.6768
  -.0108*smoothstep(turn,.68,.95)
  -.0240*smoothstep(turn,.94,1.37)
  -.0211*smoothstep(turn,1.68,2.62)
  +.00033*Math.sin(theta*9)
  +.00017*Math.sin(theta*17);
}

function fadeWidth(theta) {
 return .0021+.0125*smoothstep(angleMagnitude(theta),.61,1.18);
}

function sourceScalp(body) {
 const raw=body.geometry;
 const posed=[];
 const point=new Vector3();
 body.skeleton.update();
 for(let vertex=0;vertex<raw.attributes.position.count;vertex++){
  posed.push(body.getVertexPosition(vertex,point).applyMatrix4(body.matrixWorld).clone());
 }

 const vertices=[],triangles=[];
 const indices=raw.index;
 const mapped=new Map();
 for(let offset=0;offset<indices.count;offset+=3){
  const ids=[indices.getX(offset),indices.getX(offset+1),indices.getX(offset+2)];
  if(ids.some(id=>posed[id].y<1.576))continue;
  for(const id of ids){
   if(!mapped.has(id)){
    mapped.set(id,vertices.length/3);
    vertices.push(...posed[id].toArray());
   }
   triangles.push(mapped.get(id));
  }
 }

 const geometry=new BufferGeometry();
 geometry.setAttribute("position",new Float32BufferAttribute(vertices,3));
 geometry.setIndex(triangles);
 const surface=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}));
 const ray=new Raycaster();
 function sample(theta,y) {
  const outward=new Vector3(Math.sin(theta),0,Math.cos(theta));
  const start=new Vector3(0,y,CENTER_Z).addScaledVector(outward,.23);
  ray.set(start,outward.clone().negate());
  const towardEar=angleMagnitude(theta)>1.12&&angleMagnitude(theta)<2.05;
  const hit=ray.intersectObject(surface,false).find(item=>{
   if(item.distance>=.237||item.face.normal.dot(outward)<.08)return false;
   // The visible skin of the ear should occlude the fade naturally.
   return !(towardEar&&y<1.644&&Math.abs(item.point.x)>.0745);
  });
  if(hit)return {point:hit.point,normal:hit.face.normal.clone().normalize()};
  return null;
 }
 return { sample, dispose(){geometry.dispose();surface.material.dispose()} };
}

function ringSamples(pick,span,rows) {
 const columns=[];
 for(let column=0;column<SAMPLES;column++){
  const theta=TURN*column/SAMPLES;
  const [minimum,maximum]=span(theta);
  const ring=[];
  for(let row=0;row<=rows;row++){
   const level=MathUtils.lerp(minimum,maximum,row/rows);
   ring.push(pick(theta,level));
  }
  columns.push(ring);
 }
 // At the ear rim or crown, a missed sample uses the neighboring scalp
 // cross-section, avoiding projections across the ear or through its folds.
 for(let column=0;column<SAMPLES;column++){
  const theta=TURN*column/SAMPLES;
  const [minimum,maximum]=span(theta);
  const ring=columns[column];
  for(let row=0;row<=rows;row++)if(!ring[row]){
   let source=null;
   for(let near=1;near<=4&&!source;near++){
    source=columns[(column+near)%SAMPLES][row]||columns[(column-near+SAMPLES)%SAMPLES][row];
   }
   if(source){
    ring[row]={point:source.point.clone().setY(MathUtils.lerp(minimum,maximum,row/rows)),normal:source.normal.clone()};
   }else{
    const level=MathUtils.lerp(minimum,maximum,row/rows);
    const radius=.052*Math.sqrt(Math.max(.013,1-Math.pow((level-1.626)/.104,2)));
    const normal=new Vector3(Math.sin(theta),0,Math.cos(theta));
    ring[row]={point:new Vector3(0,level,CENTER_Z).addScaledVector(normal,radius),normal};
   }
  }
 }
 return columns;
}

function sampleRing(columns,theta,height,rows) {
 const turn=(theta/TURN*SAMPLES+SAMPLES)%SAMPLES;
 const left=Math.floor(turn), right=(left+1)%SAMPLES;
 const depth=MathUtils.clamp(height*rows,0,rows);
 const low=Math.floor(depth), high=Math.min(rows,low+1);
 const lerpColumn=(column,key)=>columns[column][low][key].clone().lerp(columns[column][high][key],depth-low);
 return {
  point:lerpColumn(left,"point").lerp(lerpColumn(right,"point"),turn-left),
  normal:lerpColumn(left,"normal").lerp(lerpColumn(right,"normal"),turn-left).normalize(),
 };
}

function hash(a,b,c,salt) {
 let n=Math.imul(a,1597334677)^Math.imul(b,3812015801)^Math.imul(c,958689203)^salt;
 n=Math.imul((n^(n>>>16)),2246822519);
 n=Math.imul((n^(n>>>13)),3266489917);
 return ((n^(n>>>16))>>>0)/4294967296;
}

// The solid cap has overlapping curl-shaped relief. Each lobe is part of the
// continuous surface, so the hairline never depends on isolated strands.
function curlRelief(point) {
 const x=point.x/.0076;
 const y=(point.y+point.z*.13)/.0071;
 const z=point.z/.0081;
 const cellX=Math.floor(x),cellY=Math.floor(y),cellZ=Math.floor(z);
 let closest=Infinity, offsetX=0,offsetY=0,offsetZ=0,variation=0;
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(let w=-1;w<=1;w++){
  const i=cellX+u,j=cellY+v,k=cellZ+w;
  const dx=x-i-(.18+.64*hash(i,j,k,113));
  const dy=y-j-(.18+.64*hash(i,j,k,471));
  const dz=z-k-(.18+.64*hash(i,j,k,953));
  const distance=dx*dx+dy*dy+dz*dz;
  if(distance<closest){
   closest=distance;offsetX=dx;offsetY=dy;offsetZ=dz;variation=hash(i,j,k,286);
  }
 }
 const whorl=Math.atan2(offsetY+.52*offsetZ,offsetX-.21*offsetZ);
 const root=1-smoothstep(Math.sqrt(closest),.165,.88);
 const arc=.66+.34*Math.cos(whorl*1.04+Math.sqrt(closest)*4.8+variation*TURN);
 const ridges=.5+.5*Math.cos(whorl*1.8+Math.sqrt(closest)*19.0+variation*TURN);
 return {
  relief:root*(.00235+variation*.00385)*arc,
  brightness:.60+root*.27+.13*variation+.09*ridges,
 };
}

function addSurface(body,part,group,settings) {
 const geometry=new BufferGeometry();
 geometry.setAttribute("position",new Float32BufferAttribute(part.xyz,3));
 geometry.setAttribute("color",new Float32BufferAttribute(part.colors,part.channels));
 geometry.setIndex(part.indices);
 geometry.applyMatrix4(body.skeleton.getBoneByName("Bip01_Head").matrixWorld.clone().invert());
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 const material=new MeshStandardMaterial({
  color:"#151515",vertexColors:true,roughness:settings.fade?.86:.68,metalness:0,side:DoubleSide,
  transparent:settings.fade,depthWrite:!settings.fade,
 });
 const mesh=new Mesh(geometry,material);
 mesh.name=settings.name;
 mesh.castShadow=!settings.fade;
 mesh.receiveShadow=true;
 group.add(mesh);
}

function indexGrid(indices,rows,columns) {
 for(let y=0;y<rows;y++){
  for(let x=0;x<columns;x++){
   const a=y*columns+x,b=y*columns+(x+1)%columns;
   const c=a+columns,d=b+columns;
   indices.push(a,b,c,b,d,c);
  }
 }
}

export function createOptionThreeHair(body) {
 const head=body.skeleton.getBoneByName("Bip01_Head");
 if(!head||!body.geometry.index)return;
 head.updateWorldMatrix(true,false);
 const scalp=sourceScalp(body);
 const capGuide=ringSamples(scalp.sample,theta=>[hairline(theta),CROWN_Y],PROFILE_ROWS);
 const fadeGuide=ringSamples(scalp.sample,theta=>[hairline(theta)-fadeWidth(theta),hairline(theta)+.0028],5);
 scalp.dispose();

 const crop=new Group();
 crop.name=CROP;
 crop.visible=false;
 head.add(crop);
 const crest={xyz:[],colors:[],indices:[],channels:3};
 const crestColumns=256,crestRows=45;
 for(let row=0;row<=crestRows;row++){
  const height=row/crestRows;
  for(let col=0;col<crestColumns;col++){
   const theta=TURN*col/crestColumns;
   const {point,normal}=sampleRing(capGuide,theta,height,PROFILE_ROWS);
   const fibers=curlRelief(point);
   const fullness=smoothstep(height,0,.26);
   const interference=.95+.05*Math.sin(theta*11+height*9);
   point.addScaledVector(normal,.0010+fullness*.00185+fibers.relief*(.34+.83*fullness)*interference);
   crest.xyz.push(...point.toArray());
   crest.colors.push(fibers.brightness,fibers.brightness,fibers.brightness);
  }
 }
 indexGrid(crest.indices,crestRows,crestColumns);
 const summit=crest.xyz.length/3;
 crest.xyz.push(0,CROWN_Y+.0067,CENTER_Z);
 crest.colors.push(.76,.76,.76);
 for(let i=0;i<crestColumns;i++)crest.indices.push(crestRows*crestColumns+i,crestRows*crestColumns+(i+1)%crestColumns,summit);

 const fade={xyz:[],colors:[],indices:[],channels:4};
 const fadeColumns=144,fadeRows=9;
 for(let row=0;row<=fadeRows;row++){
  const height=row/fadeRows;
  for(let col=0;col<fadeColumns;col++){
   const theta=TURN*col/fadeColumns;
   const {point,normal}=sampleRing(fadeGuide,theta,height,5);
   const detail=curlRelief(point);
   const alpha=smoothstep(height,.08,.87)*(.84+.16*detail.brightness);
   point.addScaledVector(normal,.00070+.00065*height);
   fade.xyz.push(...point.toArray());
   fade.colors.push(.88,.88,.88,alpha);
  }
 }
 indexGrid(fade.indices,fadeRows,fadeColumns);

 addSurface(body,crest,crop,{name:"Connected short curl cap",fade:false});
 addSurface(body,fade,crop,{name:"Continuous temple and nape taper",fade:true});
}
