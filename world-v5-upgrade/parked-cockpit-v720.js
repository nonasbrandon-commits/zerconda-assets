import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function buildParkedCockpit(){
 const panels=new T.Group();
 panels.name='Detailed parked cockpit';
 panels.visible=false;
 const paint=(w,h,draw)=>{
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.userData.preserveDetail=true;
  return map;
 };
 const display=paint(1536,640,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#091821');bg.addColorStop(.6,'#050d12');bg.addColorStop(1,'#0b1d23');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  const text=(label,x,y,size=24,color='#a1d7c5')=>{
   c.fillStyle=color;c.font=`600 ${size}px monospace`;c.fillText(label,x,y);
  };
  const line=(points,color='#4d8690',size=2)=>{
   c.beginPath();c.strokeStyle=color;c.lineWidth=size;
   points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  };
  for(const [x,width] of [[24,428],[468,594],[1078,434]]){
   c.strokeStyle='#417c93';c.lineWidth=3;c.strokeRect(x,70,width,467);
   c.fillStyle='#112b36';c.fillRect(x+2,72,width-4,50);
  }
  text('GROUND STATUS',22,47,30,'#c3e9de');
  text('PARKED  /  EXTERNAL POWER',947,46,24,'#a3d3a9');
  text('AIRFRAME',42,104,24);text('SYSTEMS OVERVIEW',488,104,24);text('SERVICE CHECK',1097,104,24);
  for(const [i,name,value] of [[0,'GROUND SPEED','0 KT'],[1,'LANDING GEAR','DOWN'],[2,'PARK BRAKE','SET'],[3,'CANOPY','CLOSED'],[4,'EXTERNAL PWR','AVAIL']]){
   const y=158+i*72;
   text(name,45,y+21,22);text(value,300,y+21,22,'#90dea3');
   line([[46,y+43],[427,y+43]],'#244d56');
  }
  for(let x=501;x<=1024;x+=39)line([[x,138],[x,498]],'#193541',1);
  for(let y=144;y<=500;y+=33)line([[494,y],[1036,y]],'#193541',1);
  const outline=[[769,153],[785,206],[793,258],[899,335],[905,383],[808,367],[815,414],[852,449],[852,468],[793,451],[769,479]];
  line(outline.concat(outline.slice(0,-1).reverse().map(([x,y])=>[1538-x,y]),[[769,153]]),'#a1c7d0',3);
  line([[769,158],[769,473]],'#416f78');
  line([[693,337],[744,310],[795,310],[844,337]],'#5e8c96');
  for(const [i,name] of ['DC BUS','CABIN LIGHT','SERVICE LINK','DISPLAY TEST'].entries()){
   const y=167+i*77;
   text(name,1102,y,22);
   c.fillStyle='#192f38';c.fillRect(1104,y+14,365,11);
   c.fillStyle=i===3?'#9b9e64':'#589783';c.fillRect(1104,y+14,[302,223,345,150][i],11);
   line([[1104,y+36],[1471,y+36]],'#244d56');
  }
  for(const [x,textLabel] of [[38,'HOME'],[292,'GROUND'],[547,'SYSTEM'],[803,'DISPLAY'],[1066,'STATUS'],[1321,'MENU']]){
   c.fillStyle='#102630';c.fillRect(x,574,184,40);text(textLabel,x+13,602,22);
  }
 });
 const hudMap=paint(512,384,(c,w,h)=>{
  c.fillStyle='#83e5a0';c.strokeStyle='#86e79d';c.lineWidth=3;
  c.font='500 23px monospace';c.textAlign='center';
  c.fillText('GROUND',w/2,67);c.fillText('0 KT',95,135);c.fillText('PARK',417,135);
  c.beginPath();c.moveTo(93,232);c.lineTo(193,232);c.lineTo(211,257);c.moveTo(419,232);c.lineTo(319,232);c.lineTo(301,257);
  c.moveTo(256,154);c.lineTo(256,181);c.moveTo(244,168);c.lineTo(268,168);c.stroke();
  c.font='500 18px monospace';c.fillText('EXT PWR',w/2,319);
 });
 const steel=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const frame=steel('#343c40',.45,.47),rubber=steel('#16191a',.06,.67),switches=steel('#7d8688',.35,.49),fasteners=steel('#9dacab',.55,.42);
 const red=steel('#a83a30',.24,.47);
 const edge=new T.MeshBasicMaterial({color:'#608879'});
 const face=new T.MeshBasicMaterial({map:display,toneMapped:false});
 const bands=new Map();
 function mesh(geometry,material,x,y,z){
  const item=geometry.index?geometry.toNonIndexed():geometry;
  if(item!==geometry)geometry.dispose();
  item.translate(x,y,z);
  if(!bands.has(material))bands.set(material,[]);
  bands.get(material).push(item);
 }
 const box=(w,h,d,x,y,z,material)=>mesh(new T.BoxGeometry(w,h,d),material,x,y,z);
 box(.711,.307,.045,0,-.225,-.722,frame);
 box(.666,.269,.010,0,-.225,-.694,rubber);
 mesh(new T.PlaneGeometry(.635,.237),face,0,-.225,-.687);
 box(.737,.021,.099,0,-.067,-.724,rubber);
 for(const y of [-.366,-.083])for(let i=0;i<15;i++){
  const x=-.283+i*.0404;
  box(.025,.013,.009,x,y,-.692,switches);
  box(.008,.002,.0015,x,y+.0005,-.6865,fasteners);
 }
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const y=-.121-i*.034;
   box(.016,.020,.009,side*.340,y,-.693,switches);
  }
  for(const y of [-.365,-.086]){
   const stud=new T.CylinderGeometry(.0056,.0056,.0045,8);
   stud.rotateX(Math.PI/2);
   mesh(stud,fasteners,side*.348,y,-.688);
  }
  box(.039,.090,.052,side*.398,-.243,-.690,frame);
  box(.025,.051,.018,side*.399,-.231,-.656,red);
  box(.008,.152,.027,side*.125,.005,-.655,rubber);
  box(.0025,.135,.003,side*.120,.011,-.639,edge);
 }
 box(.251,.012,.032,0,-.065,-.656,rubber);
 const glassOutline=new T.Shape();
 glassOutline.moveTo(-.121,-.067);glassOutline.lineTo(.121,-.067);
 glassOutline.lineTo(.114,.072);glassOutline.lineTo(.079,.097);
 glassOutline.lineTo(-.079,.097);glassOutline.lineTo(-.114,.072);glassOutline.closePath();
 const glass=new T.Mesh(new T.ShapeGeometry(glassOutline),new T.MeshBasicMaterial({
  color:'#749e8f',transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide
 }));
 glass.position.set(0,0,-.651);panels.add(glass);
 const symbology=new T.Mesh(new T.PlaneGeometry(.229,.158),new T.MeshBasicMaterial({
  map:hudMap,transparent:true,depthWrite:false,toneMapped:false
 }));
 symbology.position.set(0,.005,-.648);symbology.renderOrder=2;panels.add(symbology);
 for(const [material,parts] of bands){
  panels.add(new T.Mesh(mergeGeometries(parts),material));
  parts.forEach(part=>part.dispose());
 }
 return panels;
}
