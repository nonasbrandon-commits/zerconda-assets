import {createHospitalAmbulancePair} from './hospital-ambulance-pair.js?v=507';
import{createHospitalLaboratory}from'./hospital-laboratory.js?v=504';
import {createHospitalStaffRoom} from './hospital-staff-room.js?v=501';
import {createHospitalLobbyUpgrade} from './hospital-lobby-upgrade.js?v=501';
import {createHospitalEmergencyRoom} from './hospital-emergency-room.js?v=501';
import {createHospitalWelcomePoster} from './hospital-welcome-poster.js?v=501';
import {createHospitalAdministration} from './hospital-administration.js?v=494';
import {HOSPITAL_GROUND_RECTS} from './hospital-ground-layout.js?v=494';
import {createHospitalStorage} from './hospital-storage.js?v=494';
import {createHospitalPharmacy} from './hospital-pharmacy.js?v=493';
import {createHospitalXrayRoom} from './hospital-xray-room.js?v=492';
import {createHospitalPatientRooms} from './hospital-patient-rooms.js?v=497';
import {createHospitalRestroom} from './hospital-restroom.js?v=492';
import {createHospitalDeskPhone} from './hospital-desk-phones.js?v=497';
import {createSuppliedHospitalDoctors} from './hospital-supplied-doctors.js?v=491';
import{createHospitalWaitingRow}from'./hospital-waiting-chair.js?v=502';
import {createHospitalLobbySeating} from './hospital-lobby-seating.js?v=20261125-lobby-v410';
import {createHospitalRounds} from './hospital-rounds.js?v=20261125-rounds-v410';
import {createHospitalVisitors} from './hospital-visitors.js?v=20261125-waiting-v410';
import {createHospitalPrivacyDoors} from './hospital-privacy-doors.js?v=20261125-rounds-v410';
import {createHospitalStaff} from './hospital-staff.js?v=20261125-desk-v410';
import {createHospitalWayfindingSign} from './hospital-wayfinding-sign.js?v=20261125-graphics-v409';
import {createHospitalAmbulance} from './hospital-ambulance.js?v=20261125-graphics-v409';
import {createEmergencyEntry} from './hospital-emergency-entry.js?v=20261125-front-parking-v396';
import {createHospitalPlanter,createHospitalEntryPlant} from './hospital-landscaping.js?v=20261125-boxwood-v410';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GROUND_LEVEL as G} from './ground-level.js?v=20261119-level-ground-v117';
export const HOSPITAL_SITE={x:-545,z:-360,width:56,depth:36,angle:Math.PI/2,entry:{x:-518,z:-360},lot:{x0:-590,x1:-490,z0:-410,z1:-326}};
export function createZercondaHospital(scene,{getPlayer,canEnter=()=>true,onStop=()=>{},canTalk=()=>true,roadMaterial=null,walkMaterial=null}={}){
 const S=HOSPITAL_SITE,root=new THREE.Group(),cameraShell=new THREE.Group();cameraShell.name='Hospital precise camera walls';cameraShell.position.set(S.x,G,S.z);cameraShell.rotation.y=S.angle;root.name='Zerconda Hospital';root.userData.customInterior=true;root.position.set(S.x,G,S.z);root.rotation.y=S.angle;scene.add(root);const world=(x,z)=>({x:S.x+z,z:S.z-x}),local=(x,z)=>({x:-(z-S.z),z:x-S.x}),bins=new Map(),obstacles=[],seats=[],rooms=[],doorways=[],beds=[],wallArt=[],ceilingLights=[],walls=new Set();let active=false,opening=0;
 const material=(color,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const m={clad:material('#c6c9c6'),inside:material('#e3e4dd'),trim:material('#28333b',.4,.5),stone:material('#8a8b80'),floor:material('#a4a7aa',.28,.08),asphalt:material('#383e42',.95),pave:material('#b8b9ac'),white:material('#f4f4ed'),teal:material('#437b82'),blue:material('#225b9b'),wood:material('#a48258'),metal:material('#b6c4c7',.3,.7),rubber:material('#22282a'),leaf:material('#3b6536'),leaf2:material('#719246'),purple:material('#945ac2'),soil:material('#514537'),red:new THREE.MeshBasicMaterial({color:'#ec2639'}),glow:new THREE.MeshBasicMaterial({color:'#fff2d0'}),led:new THREE.MeshBasicMaterial({color:'#237bff'}),glass:new THREE.MeshStandardMaterial({color:'#809fa9',transparent:true,opacity:.28,roughness:.18,metalness:.12,depthWrite:false,side:THREE.DoubleSide})};
 m.asphalt=roadMaterial||m.asphalt;m.pave.polygonOffset=true;m.pave.polygonOffsetFactor=-1;m.pave.polygonOffsetUnits=-2;
 // Consistent polished stone tiles across the hospital floor.
 const tile=document.createElement('canvas');tile.width=tile.height=512;const tp=tile.getContext('2d');tp.fillStyle='#aaaead';tp.fillRect(0,0,512,512);let ts=396;for(let i=0;i<18000;i++){ts=(Math.imul(ts,1664525)+1013904223)>>>0;const x=ts%512;ts=(Math.imul(ts,1664525)+1013904223)>>>0;tp.fillStyle=i%2?'#e3e5e515':'#30394312';tp.fillRect(x,ts%512,2,2);}tp.strokeStyle='#657078';tp.lineWidth=1;for(let i=0;i<=512;i+=64){tp.beginPath();tp.moveTo(i,0);tp.lineTo(i,512);tp.moveTo(0,i);tp.lineTo(512,i);tp.stroke();}const ft=new THREE.CanvasTexture(tile);ft.colorSpace=THREE.SRGBColorSpace;ft.wrapS=ft.wrapT=THREE.RepeatWrapping;m.floor.map=ft;m.floor.roughness=.20;m.floor.metalness=.12;
 // One shared stone atlas, rather than a new texture per pillar.
 const c=document.createElement('canvas');c.width=c.height=512;const cx=c.getContext('2d');cx.fillStyle='#545b57';cx.fillRect(0,0,512,512);for(let y=0;y<16;y++)for(let x=-1;x<6;x++){const w=100+(x+y)%3*7,left=x*105+(y%2)*52;cx.fillStyle=['#898b7d','#a2a191','#767d75','#b1ac98'][(x+y+8)%4];cx.fillRect(left+2,y*32+2,w-4,28);}const stone=new THREE.CanvasTexture(c);stone.colorSpace=THREE.SRGBColorSpace;stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.repeat.set(2,2);m.stone.map=stone;
 function add(geo,mat,x=0,y=0,z=0,ry=0,rx=0){geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0)),new THREE.Vector3(1,1,1)));if(mat===m.floor){const uv=geo.attributes.uv,p=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/6,p.getZ(i)/6);}const g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();const list=bins.get(mat)||[];list.push(g);bins.set(mat,list);}
 const cameraWallMaterial=new THREE.MeshBasicMaterial();
 const box=(w,h,d,x,y,z,mat=m.clad,ry=0)=>{if(h>2.4&&(w<.65||d<.65)&&[m.clad,m.inside,m.stone,m.trim].includes(mat)){const wall=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),cameraWallMaterial);wall.position.set(x,y,z);wall.rotation.y=ry;cameraShell.add(wall);}return mat===m.asphalt&&h<.3?add(new THREE.PlaneGeometry(w,d),mat,x,0,z,ry,-Math.PI/2):add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,ry);};
 const cylinder=(r,h,x,y,z,mat=m.metal)=>add(new THREE.CylinderGeometry(r,r,h,12),mat,x,y,z);
 function block(x,z,w,d){obstacles.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});}
 function text(label,x,y,z,w,h,{color='#f8faf8',bg='#183b43',ry=0,rx=0,font=64}={}){if(rx===0&&(rooms.some(r=>r.name===label)||label==='CHECK-IN'||label==='SERVICE ACCESS'||label==='MAIN ENTRANCE'||label.startsWith('Welcome to Zerconda Hospital'))){const sign=createHospitalWayfindingSign(label,w,h);sign.position.set(x,y,z);sign.rotation.y=ry;root.add(sign);return sign;}const c=document.createElement('canvas');c.width=1024;c.height=128;const p=c.getContext('2d');if(bg){p.fillStyle=bg;p.fillRect(0,0,1024,128);}p.fillStyle=color;p.font='700 '+Math.min(font,110)+'px system-ui';p.textAlign='center';p.textBaseline='middle';p.fillText(label,512,66,990);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:t,transparent:!bg,side:THREE.DoubleSide,depthWrite:!!bg});add(new THREE.PlaneGeometry(w,h),mat,x,y,z,ry,rx);}
 function cross(x,y,z,size=1,mat=m.red){box(size*.32,size,.15,x,y,z,mat);box(size,size*.32,.15,x,y,z,mat);}
 function wall(x1,z1,x2,z2,gap=null,width=1.8){const key=[[x1,z1],[x2,z2]].sort().flat().join(',');if(walls.has(key))return;walls.add(key);const horizontal=z1===z2,len=Math.hypot(x2-x1,z2-z1),ux=(x2-x1)/len,uz=(z2-z1)/len;function part(a,b,y=2.485,h=4.97){if(b-a<.01)return;const x=x1+ux*(a+b)/2,z=z1+uz*(a+b)/2,w=horizontal?b-a:.18,d=horizontal?.18:b-a;box(w,h,d,x,y,z,m.inside);if(y-h/2<.1)block(x,z,w,d);}if(gap===null)part(0,len);else{const t=gap;part(0,t-width/2);part(t+width/2,len);part(t-width/2,t+width/2,3.845,2.25);const x=x1+ux*t,z=z1+uz*t;box(horizontal?width+.14:.14,2.8,horizontal?.14:width+.14,x,1.4,z,m.trim);box(horizontal?width:.20,2.6,horizontal?.20:width,x,1.3,z,m.inside); // Frame sides are redrawn around a clear opening below.
 // Remove the two temporary full slabs from the batch; leave only jambs and lintel.
 bins.get(m.trim).pop().dispose();bins.get(m.inside).pop().dispose();for(let i=0;i<2;i++){const o=cameraShell.children.pop();if(o)o.geometry.dispose();}for(const side of [-1,1])box(.10,2.7,.10,x+ux*side*width/2,1.35,z+uz*side*width/2,m.trim);box(horizontal?width+.15:.15,.10,horizontal?.15:width+.15,x,2.73,z,m.trim);}}
 function room(name,x0,z0,x1,z1,doorSide='right',doorOptions={}){const doorWidth=doorOptions.width??1.8,midx=(x0+x1)/2,midz=(z0+z1)/2;roomWalls:for(const [side,a,b,c,d]of [['back',x0,z0,x1,z0],['front',x0,z1,x1,z1],['left',x0,z0,x0,z1],['right',x1,z0,x1,z1]]){if((name==='EXAM 3'&&side==='front')||(side==='left'&&x0===-28)||(side==='right'&&x1===28)||(side==='back'&&z0===-18)||(side==='front'&&z1===18))continue;wall(a,b,c,d,side===doorSide?(doorOptions.offset??Math.hypot(c-a,d-b)/2):null,doorWidth);}rooms.push({name,x:midx,z:midz,x0,z0,x1,z1});const side=doorSide;const sx=side==='left'?x0-.12:side==='right'?x1+.12:midx,sz=side==='front'?z1+.12:side==='back'?z0-.12:(doorOptions.offset===undefined?midz:z0+doorOptions.offset);const ry=side==='left'?-Math.PI/2:side==='right'?Math.PI/2:side==='back'?Math.PI:0;text(name,sx,3.14,name==='BATHROOMS'&&side==='left'?Math.max(sz,z0+Math.min(3.7,x1-x0-.3)/2+.18):sz,Math.min(3.7,x1-x0-.3),.55,{ry,font:60});doorways.push({name,x:side==='left'?x0:side==='right'?x1:midx,z:side==='front'?z1:side==='back'?z0:(doorOptions.offset===undefined?midz:z0+doorOptions.offset),ry,width:doorWidth,...doorOptions});return {x:midx,z:midz,x0,z0,x1,z1};}
 function windowBay(x,z,w,ry=0){const win=new THREE.Group();const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,2.7),m.glass);panel.name='Hospital lightly tinted front window';panel.position.set(x,2.18,z);panel.rotation.y=ry;panel.userData.cameraPassThrough=true;root.add(panel);for(const side of [-1,1])box(.12,2.9,.12,x+Math.cos(ry)*side*w/2,2.18,z-Math.sin(ry)*side*w/2,m.trim);box(ry?.12:w,.13,ry?w:.12,x,.74,z,m.trim);box(ry?.12:w,.13,ry?w:.12,x,3.57,z,m.trim);for(let i=-1;i<=1;i++)box(.08,2.7,.08,x+Math.cos(ry)*i*w/4,2.18,z-Math.sin(ry)*i*w/4,m.trim);}
 // Flush building floor and a generous, unobstructed forecourt connection to the road.
 for(const slab of HOSPITAL_GROUND_RECTS){const h=slab.kind==='floor'?.12:.08;box(slab.w,h,slab.d,slab.x,-h/2,slab.z,m[slab.kind]);}
 // Low wings, central glazed arrival hall and raised sign tower.
 // Front glazing follows room boundaries: partitions terminate behind solid piers.
 for(const side of [-1,1]){box(20,.85,.36,side*18,.425,18);box(20,1.62,.36,side*18,4.34,18);block(side*18,18,20,.4);if(side<0){for(const z of[-14,-6,2]){box(.4,1.0,8,-28,.5,z);box(.4,2.10,8,-28,4.05,z);for(const dz of[-2.75,2.75])box(.4,2.0,2.5,-28,2.0,z+dz);}box(.4,5.1,12,-28,2.55,12);const cameraGlass=new THREE.Mesh(new THREE.BoxGeometry(.4,5.1,36),cameraWallMaterial);cameraGlass.position.set(-28,2.55,0);cameraShell.add(cameraGlass);}else{box(.4,5.1,19,28,2.55,-8.5);box(.4,5.1,13,28,2.55,11.5);box(.4,2.3,4,28,3.95,3);}box(56,5.1,.4,0,2.55,-18);}
 windowBay(-19,18.2,16);
 for(const[c,w]of[[16.5,5.8],[24,6.8]])windowBay(c,18.2,w);
 // Bathroom privacy: sealed solid facade, with no exterior glazing or mullions.
 box(1.4,3.05,.42,11.7,2.18,18,m.clad);
 for(const[a,b]of[[-28,-27],[-11,-8],[8,11],[12.4,13.6],[19.4,20.6],[27.4,28]])box(b-a,3.05,.42,(a+b)/2,2.18,18);
 box(56.8,.36,36.8,0,5.28,0,m.trim);box(56.4,.12,36.4,0,3.76,0,m.inside);const continuousCeiling=new THREE.Mesh(new THREE.BoxGeometry(56.4,.12,36.4),cameraWallMaterial);continuousCeiling.position.set(0,3.76,0);cameraShell.add(continuousCeiling);box(16,.4,8,0,6.5,17,m.trim);box(16,2.2,.5,0,7.36,20.5);box(.55,6.5,2,-8,3.25,20);box(.55,6.5,2,8,3.25,20);block(-8,20,.55,2);block(8,20,.55,2);box(26,.32,5,0,5.3,22,m.trim);box(26,.11,.15,0,5.18,24.55,m.led);box(26,.2,4.8,0,5.05,22,m.wood);
 for(const x of [-12.4,12.4]){box(.7,5.2,.7,x,2.6,23.7,m.clad);box(.85,1.05,.85,x,.525,23.7,m.stone);block(x,23.7,.85,.85);}
 cross(-6.5,7.36,20.85,1.6);text('Zerconda Hospital',1.2,7.36,20.82,12.4,1.4,{bg:null,font:85});
 for(const x of [-9.5,9.5]){box(2.6,5.1,.65,x,2.55,18.5,m.stone);box(.22,.4,.22,x,3.5,18.92,m.glow);}
 // Glazed vestibule. Sliding leaves move independently; all geometry is local.
 for(const side of [-1,1]){windowBay(side*4.825,20.15,5.55);block(side*5.1,20.15,6.2,.2);box(.20,3.05,.34,side*7.66,2.18,20.05,m.clad);}for(const x of [-1.85,1.85])box(.10,3.7,.10,x,1.85,20.15,m.trim);box(3.8,.13,.13,0,3.75,20.15,m.trim);
 // Continuous vestibule envelope ties glazing to the ceiling and wing walls.
 for(const x of[-8.18,8.18]){box(.20,5.1,2.2,x,2.55,19.1,m.inside);block(x,19.1,.20,2.2);}
 box(16.56,.12,2,0,5.03,19.2,m.inside);
 for(const x of[-5.1,5.1]){box(6.2,.85,.24,x,.425,20,m.clad);box(6.2,1.72,.24,x,4.39,20,m.clad);}
 box(3.8,1.435,.24,0,4.5325,20,m.clad);for(const x of[-1.95,1.95]){box(.14,5.1,.34,x,2.55,20.05,m.clad);block(x,20.05,.14,.34);}
 const leaves=[];for(const side of [-1,1]){const g=new THREE.Group(),pane=new THREE.Mesh(new THREE.BoxGeometry(1.82,3.65,.08),m.glass),edge=new THREE.Mesh(new THREE.BoxGeometry(.08,3.65,.12),m.trim);pane.position.y=edge.position.y=1.825;edge.position.x=side*.87;g.add(pane,edge);g.position.set(side*.925,0,20.15);root.add(g);leaves.push({g,side});}
 text('MAIN ENTRANCE',0,4.0,20.3,3.6,.55,{font:65});
 // Emergency arrival bay and clear side entrance.
 box(17.2,.4,17,36.6,4.8,12,m.trim);box(17.2,.16,17,36.6,4.53,12,m.wood);for(const z of [4,20]){box(.55,4.5,.55,44.7,2.25,z);box(.75,.9,.75,44.7,.45,z,m.stone);block(44.7,z,.75,.75);}text('EMERGENCY',33.5,4.95,20.6,10,1,{color:'#ff3744',bg:'#252e35',font:84});
 // Side wall section at the emergency door is opened through the solid wall shell.
 // Dedicated annex opening faces the front and leads down a short connecting passage.
 box(.25,4.3,8,35,2.15,1);box(7,4.3,.25,31.5,2.15,-3);box(7,.2,8,31.5,4.4,1,m.trim);block(35,1,.25,8);block(31.5,-3,7,.25);const emergencyEntry=createEmergencyEntry(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),canEnter,addBlock:block});
 // Parked ambulance under the emergency canopy; no additional dynamic lights.
 const serviceAmbulances=createHospitalAmbulancePair(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),addBlock:block});
 const ambulance=serviceAmbulances;
 // Front and rear service details, parking lines, accessible spaces and crossing.
 // Flush paint sits just above the aggregate, rather than raised blue slabs.
 function paintRect(w,d,x,z,mat=m.white){add(new THREE.PlaneGeometry(w,d),mat,x,.002,z,0,-Math.PI/2);}
 for(let x=-25;x<=25;x+=5){if(x> -15&&Math.abs(x)>2)paintRect(.10,7,x,27.8);if(Math.abs(x)>2)paintRect(.10,7,x,51.3);}
 const bayCanvas=document.createElement('canvas');bayCanvas.width=512;bayCanvas.height=768;const bc=bayCanvas.getContext('2d');let grainSeed=391;const rnd=()=>((grainSeed=Math.imul(grainSeed,1664525)+1013904223>>>0)/4294967296);bc.fillStyle='#285c89';bc.fillRect(0,0,512,768);for(let i=0;i<48000;i++){bc.fillStyle=i%2?'#c8d5dd28':'#0c233b38';bc.fillRect(rnd()*512,rnd()*768,.5+rnd()*2,.5+rnd()*2);}bc.strokeStyle='#f3f2e6';bc.lineWidth=10;bc.beginPath();bc.moveTo(5,763);bc.lineTo(5,5);bc.lineTo(507,5);bc.lineTo(507,763);bc.stroke();
 // Standard seated-person pictogram, drawn as paint rather than a text label.
 function wheelchair(ctx,x,y,size){ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.strokeStyle=ctx.fillStyle='#f5f3e8';ctx.lineWidth=.075;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.arc(-.06,-.37,.10,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(-.16,.17,.29,-.15,Math.PI*1.63);ctx.stroke();ctx.beginPath();ctx.moveTo(-.08,-.20);ctx.lineTo(-.08,.12);ctx.lineTo(.23,.12);ctx.lineTo(.39,.43);ctx.lineTo(.55,.35);ctx.moveTo(-.07,-.04);ctx.lineTo(.23,-.04);ctx.stroke();ctx.restore();}
 wheelchair(bc,246,405,220);const bayTex=new THREE.CanvasTexture(bayCanvas);bayTex.colorSpace=THREE.SRGBColorSpace;bayTex.anisotropy=4;const bayPaint=new THREE.MeshStandardMaterial({map:bayTex,roughness:.96,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const stopMat=material('#a1a298',.95);for(const x of[-22.5,-17.5]){paintRect(4.9,6.8,x,27.8,bayPaint);box(2.5,.13,.30,x,.065,25.05,stopMat);for(const dx of[-.86,.86])cylinder(.025,.008,x+dx,.134,25.05,m.trim);block(x,25.05,2.5,.30);}
 // Front bays meet the sidewalk; keep the central entrance corridor open.
 for(let x=-12.5;x<=22.5;x+=5){if(Math.abs(x)<5)continue;box(2.5,.13,.30,x,.065,25.05,stopMat);for(const dx of[-.86,.86])cylinder(.025,.008,x+dx,.134,25.05,m.trim);block(x,25.05,2.5,.30);}
 for(let x=-22.5;x<=22.5;x+=5){if(Math.abs(x)<5)continue;box(2.5,.13,.30,x,.065,54.05,stopMat);for(const dx of[-.86,.86])cylinder(.025,.008,x+dx,.134,54.05,m.trim);block(x,54.05,2.5,.30);}
 // Posted sign is behind the bays, leaving the pedestrian route clear.
 cylinder(.035,2.4,-20,1.2,24.05,m.metal);const signCanvas=document.createElement('canvas');signCanvas.width=256;signCanvas.height=320;const sc=signCanvas.getContext('2d');sc.fillStyle='#164f8b';sc.fillRect(0,0,256,320);sc.strokeStyle='#f5f3e8';sc.lineWidth=7;sc.strokeRect(5,5,246,310);wheelchair(sc,119,115,140);sc.fillStyle='#fff';sc.textAlign='center';sc.font='bold 25px Arial';sc.fillText('ACCESSIBLE',128,247);sc.fillText('PARKING',128,282);const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;add(new THREE.PlaneGeometry(.62,.78),new THREE.MeshBasicMaterial({map:signTex,side:THREE.DoubleSide}),-20,2.12,24.10);
 // Two ambulance-only bays on the existing rear court, clear of the service shutter.
 const ambulanceBayCenters=[-4,3],ambulanceBayWidth=6,ambulanceBayDepth=9;
 const reservedCanvas=document.createElement('canvas');reservedCanvas.width=384;reservedCanvas.height=512;
 const rc=reservedCanvas.getContext('2d');rc.fillStyle='#f5f4ec';rc.fillRect(0,0,384,512);rc.strokeStyle='#c32027';rc.lineWidth=18;rc.strokeRect(10,10,364,492);rc.fillStyle='#c32027';rc.fillRect(18,18,348,100);rc.fillStyle='#fff';rc.textAlign='center';rc.font='bold 48px Arial';rc.fillText('RESERVED',192,86);
 rc.save();rc.translate(192,222);rc.fillStyle='#215d9a';for(let k=0;k<3;k++){rc.save();rc.rotate(k*Math.PI/3);rc.fillRect(-25,-78,50,156);rc.restore();}rc.restore();rc.fillStyle='#16212b';rc.font='bold 40px Arial';for(const [t,y] of [['FOR',344],['AMBULANCES',398],['ONLY',452]])rc.fillText(t,192,y,340);
 const reservedTexture=new THREE.CanvasTexture(reservedCanvas);reservedTexture.colorSpace=THREE.SRGBColorSpace;
 const reservedMaterial=new THREE.MeshStandardMaterial({map:reservedTexture,roughness:.7});
 const markingCanvas=document.createElement('canvas');markingCanvas.width=512;markingCanvas.height=768;const mc=markingCanvas.getContext('2d');mc.clearRect(0,0,512,768);mc.strokeStyle='#f4f3e9';mc.lineWidth=10;mc.strokeRect(8,8,496,752);mc.fillStyle='#f4f3e9';mc.textAlign='center';mc.font='bold 54px Arial';mc.fillText('AMBULANCE',256,510,470);mc.fillText('ONLY',256,580);mc.save();mc.translate(256,310);for(let k=0;k<3;k++){mc.save();mc.rotate(k*Math.PI/3);mc.fillRect(-20,-70,40,140);mc.restore();}mc.restore();
 const markingTexture=new THREE.CanvasTexture(markingCanvas);markingTexture.colorSpace=THREE.SRGBColorSpace;
 const markingMaterial=new THREE.MeshStandardMaterial({map:markingTexture,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const x of ambulanceBayCenters){
  add(new THREE.PlaneGeometry(ambulanceBayWidth,ambulanceBayDepth).rotateZ(Math.PI),markingMaterial,x,.006,-24,0,-Math.PI/2);
  box(.08,2.8,.08,x,1.4,-19.25,m.metal);block(x,-19.25,.08,.08);
  box(.98,1.28,.075,x,2.4,-19.25,m.trim);
  add(new THREE.PlaneGeometry(.92,1.22),reservedMaterial,x,2.4,-19.30,Math.PI);
  box(2.7,.15,.34,x,.075,-20.1,m.trim);block(x,-20.1,2.7,.34);
  for(let k=0;k<7;k++)box(.22,.008,.35,x-1.17+k*.39,.154,-20.1,k%2?m.trim:material('#e4bc27'),-.32);
 }
 root.userData.ambulanceBays=ambulanceBayCenters.map(x=>({center:world(x,-24),width:ambulanceBayWidth,depth:ambulanceBayDepth}));
 // Service canopy uses the same stone, brushed metal and illuminated wayfinding as the arrival wing.
 box(15,.35,10,-18,3.6,-23,m.trim);box(15.1,.12,10.1,-18,3.83,-23,m.metal);box(14.6,.1,9.6,-18,3.37,-23,m.inside);
 for(const x of[-25,-11]){box(.4,3.4,.4,x,1.7,-27,m.stone);box(.4,.18,.4,x,.09,-27,m.trim);box(.4,.14,.4,x,3.28,-27,m.metal);block(x,-27,.4,.4);}
 // Dark framed brushed-aluminium shutter, stone jambs and a matching stone lintel.
 for(const x of[-22.35,-13.65])box(.5,3.3,.28,x,1.65,-18.42,m.stone);
 box(9.2,.28,.28,-18,3.26,-18.42,m.stone);box(8.2,3.16,.12,-18,1.58,-18.20,m.trim);
 box(8,3.1,.2,-18,1.55,-18.3,m.metal);for(let i=0;i<18;i++)box(8,.025,.035,-18,.12+i*.17,-18.415,m.trim);
 box(1.0,.07,.08,-18,.95,-18.48,m.metal);box(8,.1,.08,-18,.05,-18.43,m.trim);
 for(const x of[-22,-14]){box(1.6,.08,.48,x,3.29,-24.6,m.trim);box(1.4,.035,.32,x,3.235,-24.6,m.glow);}
 for(const x of[-23,-13]){box(.32,.65,.16,x,2.4,-18.45,m.trim);box(.20,.45,.04,x,2.4,-18.55,m.glow);}
 text('SERVICE ACCESS',-18,3.85,-28.2,12,1,{ry:Math.PI});for(const x of [-8,8])for(const z of [-8,7]){box(3.1,1.1,2.4,x,6.0,z,m.metal);for(let i=0;i<7;i++)box(2.9,.05,.05,x,5.65+i*.13,z+1.22,m.trim);}
 // Rooftop helipad is decorative and does not imply a helicopter minigame.
 const ring=new THREE.RingGeometry(6.3,6.55,48);add(ring,m.white,2,5.48,-2,0,-Math.PI/2);text('H',2,5.5,-2,8,8,{bg:null,rx:-Math.PI/2,font:190});
 const lobbySeating=createHospitalLobbySeating({add,block,world,seats,angle:S.angle,ground:G});
 // Interior layout follows the supplied single-level plan.
 // Expand the waiting lounge into the former Exam 5 footprint, with an open circulation gallery.
 room('WAITING ROOM',-28,6,-9,18,'right');
 function cushion(w,h,d,x,y,z){add(new RoundedBoxGeometry(w,h,d,2,.055),m.rubber,x,y,z);}
 function loungeSeat(x,z,front=true){return createHospitalWaitingRow({add,block,world,seats,angle:S.angle,ground:G,x,z,count:3,rotation:front?0:Math.PI});}
 for(let i=0;i<6;i++)for(const z of[8.55,15.45])loungeSeat(-24.5+i*2.4,z,z<12);
 // Four centered patient photographs share one small atlas and one draw call.
 const atlas=new THREE.TextureLoader().load(new URL('./assets/hospital-patient-portraits-v400.webp',import.meta.url).href);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
 const photoMaterial=new THREE.MeshBasicMaterial({map:atlas,toneMapped:false});
 for(let i=0;i<4;i++){const x=-24.2+i*3.8,y=2.35,z=6.15,size=2.2;box(size+.16,size+.16,.10,x,y,z-.045,m.trim);for(const dx of[-1,1])box(.035,size+.08,.025,x+dx*(size/2+.04),y,z+.015,m.metal);for(const dy of[-1,1])box(size+.08,.035,.025,x,y+dy*(size/2+.04),z+.015,m.metal);const g=new THREE.PlaneGeometry(size,size),uv=g.attributes.uv,col=i%2,row=Math.floor(i/2);for(let j=0;j<uv.count;j++)uv.setXY(j,(col+.006+uv.getX(j)*.988)/2,(1-row+.006+uv.getY(j)*.988)/2);add(g,photoMaterial,x,y,z+.035);wallArt.push({x,y,z,width:size,height:size,portrait:i});}
 // A single baked garden backdrop is visible only from the waiting room.
 const gardenTexture=new THREE.TextureLoader().load(new URL('./assets/hospital-garden-view-v400.webp',import.meta.url).href);gardenTexture.colorSpace=THREE.SRGBColorSpace;gardenTexture.anisotropy=4;const gardenGeometry=new THREE.PlaneGeometry(16,2.7),guv=gardenGeometry.attributes.uv;for(let i=0;i<guv.count;i++)guv.setY(i,.247+guv.getY(i)*.506);const garden=new THREE.Mesh(gardenGeometry,new THREE.MeshBasicMaterial({map:gardenTexture,toneMapped:false}));garden.name='Waiting room baked neutral garden view';garden.position.set(-19,2.18,18.30);garden.rotation.y=Math.PI;garden.userData.cameraPassThrough=true;root.add(garden);
 // Quiet seating occupies the removed exam room; the former Treatment footprint stays open for emergency circulation.
 for(const z of[-2,2])loungeSeat(-15,z,z<0);
 const loungeTables=[[-13.65,-2],[-13.65,2]];for(let i=0;i<5;i++)for(const z of[8.55,15.45])loungeTables.push([-23.3+i*2.4,z]);for(const [x,z]of loungeTables){box(.44,.06,.65,x,.61,z,m.wood);for(const dx of[-.16,.16])box(.035,.58,.5,x+dx,.29,z,m.metal);block(x,z,.44,.65);}
 for(const[x,z]of[[-10.4,7.4],[-10.4,16.6],[-10.4,4.7]]){createHospitalEntryPlant(root,{x,z,seed:Math.round(x*9+z*5+900)});block(x,z,.9,.9);}
 const exam=[];for(let i=0;i<3;i++)exam.push(room('EXAM '+(i+1),-28,-18+i*8,-20,-10+i*8,'right'));exam.push(room('EXAM 4',-16,-18,-8,-10,'front'));
 const lab=room('LAB',-8,-18,0,-10,'front'),imaging=room('IMAGING · X-RAY',0,-18,9,-10,'front'),pharmacy=room('PHARMACY',9,-18,19,-10,'front');room('STAFF BREAK ROOM',19,-18,28,-10,'front');room('EMERGENCY ROOM',20,-6.5,28,6.5,'left');room('BATHROOMS',9,10,13,18,'left',{offset:1.1,width:1.2,single:true,slideSign:1,depthOffset:-.12});room('ADMINISTRATION',13,10,20,18,'back');room('STORAGE',20,10,28,18,'back');
 const administrationRoom=createHospitalAdministration(root,{addBlock:block,cameraShell});const storageRoom=createHospitalStorage(root,{addBlock:block,cameraShell});const restroom=createHospitalRestroom(root,{addBlock:block,cameraShell});
 const privacyDoors=createHospitalPrivacyDoors(root,{doorways,cameraShell,getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),getLocalPeople:()=>[...rounds.openers,...suppliedDoctors.positions],canEnter});
 function bed(x,z,ry=0){const g=new THREE.Group();function b(w,h,d,dx,y,dz,mat){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(dx,y,dz);g.add(o);}b(1.05,.15,2.4,0,.7,0,m.metal);b(.98,.17,2.25,0,.86,0,m.white);b(.96,.05,1.35,0,.97,.35,m.teal);b(.65,.13,.4,0,.99,-.77,m.white);for(const sx of [-1,1])for(const sz of [-1,1]){b(.07,.6,.07,sx*.46,.35,sz*1.02,m.metal);b(.16,.16,.16,sx*.46,.12,sz*1.02,m.rubber);}b(1.06,.65,.07,0,.84,-1.2,m.metal);beds.push({x,z,angle:ry,head:{x:x-Math.sin(ry)*1.2,z:z-Math.cos(ry)*1.2}});g.position.set(x,0,z);g.rotation.y=ry;g.updateMatrixWorld();g.traverse(o=>{if(o.isMesh)add(o.geometry.clone().applyMatrix4(o.matrixWorld),o.material)});block(x,z,Math.abs(Math.sin(ry))> .5?2.7:1.35,Math.abs(Math.sin(ry))>.5?1.35:2.7);}
 const patientRooms=createHospitalPatientRooms(root,{rooms:exam,addBlock:block,cameraShell});seats.push(...patientRooms.seats.map(s=>({...s,...world(s.x,s.z),facing:S.angle+s.facing,sitHeight:G+s.sitHeight})));beds.push(...patientRooms.beds);const emergencyRoom=createHospitalEmergencyRoom(root,{addBlock:block,cameraShell});for(const x of[21.7,25.0])for(const side of[-1,1])beds.push({x,z:side*5,angle:side<0?0:Math.PI,head:{x,z:side*6.2}});
 // Unified walnut reception with stainless trim, blue edge lighting and warm toe lights.
 for(const[x,z]of[[-3.3,1],[0,1.6],[3.3,1]]){box(3.3,1.0,.12,x,.5,z+.39,m.wood);for(const side of[-1,1])box(.55,.98,.76,x+side*1.32,.49,z-.03,m.wood);box(3.42,.1,1.02,x,1.05,z,m.white);box(3.3,.08,.04,x,.97,z+.47,m.led);box(3.3,.065,.04,x,.12,z+.47,m.glow);box(3.3,.36,.035,x,.57,z+.47,m.trim);block(x,z,3.42,1.02);box(.65,.40,.10,x,1.32,z,m.trim);box(.22,.05,.32,x,1.12,z,m.metal);}cross(0,.57,2.11,.55);text('CHECK-IN',0,2.5,2.3,6.8,.7);for(const x of[-2.8,2.8])cylinder(.012,.85,x,3.275,2.3,m.trim);text('Welcome to Zerconda Hospital',0,3.05,8,8.5,.8);for(const x of[-3.4,3.4])cylinder(.012,.25,x,3.575,8,m.trim);
 // Staff-side task chairs, with padded backs, adjustable columns and five castors.
 for(const[x,z]of[[-3.3,.23],[0,.65],[3.3,.23]]){const lift=x===-3.3?.08:0;cushion(.59,.12,.58,x,.55+lift,z);cushion(.58,.58,.12,x,.94+lift,z-.29);cylinder(.055,.43+lift,x,.29+lift/2,z);for(const side of[-1,1]){box(.045,.27,.045,x+side*.32,.69+lift,z);box(.07,.06,.42,x+side*.32,.83+lift,z);}for(let i=0;i<5;i++){const a=i*Math.PI*2/5,dx=Math.sin(a),dz=Math.cos(a);box(.04,.045,.35,x+dx*.17,.11,z+dz*.17,m.metal,a);box(.10,.10,.10,x+dx*.34,.075,z+dz*.34,m.rubber);}block(x,z,.75,.85);}
 // Central storage wall leaves both side corridors and the rear cross-hall open.
 box(9.9,3.55,.15,0,1.775,-3.42,m.inside);block(0,-3.12,9.9,.75);
 // Framed humorous welcome banner on the marked blank rear face of the storage wall.
 const hospitalPoster=createHospitalWelcomePoster(root);
 const folders=[m.teal,m.blue,m.white,m.wood];for(let c=0;c<6;c++){const x=-4.125+c*1.65;box(1.61,.94,.66,x,.47,-3.10,m.wood);box(1.65,.07,.72,x,.975,-3.07,m.white);for(let d=0;d<3;d++){box(1.52,.265,.045,x,.19+d*.28,-2.75,m.clad);box(.32,.035,.055,x,.22+d*.28,-2.71,m.metal);box(.18,.07,.012,x,.11+d*.28,-2.72,m.white);}box(1.61,1.78,.50,x,2.08,-3.15,m.wood);for(const side of[-1,1])box(.045,1.75,.57,x+side*.79,2.08,-3.12,m.white);for(const y of[1.19,1.78,2.37,2.97])box(1.57,.045,.57,x,y,-3.10,m.white);for(let shelf=0;shelf<3;shelf++)for(let f=0;f<9;f++){const fx=x-.65+f*.16,fy=1.40+shelf*.59;box(.12,.39,.30,fx,fy,-3.00,folders[(c+shelf+f)%folders.length]);box(.065,.12,.012,fx,fy+.02,-2.843,m.white);}}
 // Detailed keyboards, mice and multiline desk phones are part of the existing static batches.
 for(const[x,z]of[[-3.3,1],[0,1.6],[3.3,1]]){box(.67,.035,.25,x,1.123,z-.30,m.rubber);for(let row=0;row<5;row++)for(let col=0;col<14;col++){if(row===4&&col>3&&col<10)continue;box(.038,.012,.031,x-.30+col*.046,1.146,z-.395+row*.043,m.trim);}box(.27,.012,.031,x,1.146,z-.223,m.trim);add(new THREE.SphereGeometry(.055,10,6),m.trim,x+.47,1.14,z-.30);box(.012,.015,.025,x+.47,1.19,z-.30,m.metal);createHospitalDeskPhone(root,{x:x+(x===0?-.58:1.05),y:1.10,z:x===0?1.25:z-.10,offHook:x===0,facing:Math.PI});box(.025,.025,.008,x-.25,1.34,z-.057,m.led);}
 const rounds=createHospitalRounds(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),canWalk:(x,z)=>{const p=world(x,z);return api.canWalk(p.x,p.z,false,true)===true;}});
 const suppliedDoctors=createSuppliedHospitalDoctors(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),getPeople:()=>rounds.openers,canWalk:(x,z)=>{const p=world(x,z);return api.canWalk(p.x,p.z,false,true)===true;}});
 const visitors=createHospitalVisitors(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),world});
 const staffRoom=createHospitalStaffRoom(root,{addBlock:block,cameraShell,seats,world,ground:G,angle:S.angle});
 const lobbyUpgrade=createHospitalLobbyUpgrade(root,{addBlock:block,cameraShell,seats,world,ground:G,angle:S.angle});
 const staff=createHospitalStaff(root,{getLocalPlayer:()=>local(getPlayer().x,getPlayer().z),addBlock:block,onStop,canTalk});
 // Lightweight ceiling grid and integrated lighting, all static and batched.
 for(let x=-26;x<=26;x+=2)box(.018,.012,34,x,3.685,0,m.metal);for(let z=-16;z<=16;z+=2)box(54,.012,.018,0,3.685,z,m.metal);
 // Keep the complete fixture footprint clear of every partition and its doorway lintel.
 function lightClear(x,z){const margin=.82;return rooms.every(r=>!(((Math.abs(x-r.x0)<margin||Math.abs(x-r.x1)<margin)&&z>r.z0-margin&&z<r.z1+margin)||((Math.abs(z-r.z0)<margin||Math.abs(z-r.z1)<margin)&&x>r.x0-margin&&x<r.x1+margin)))&&ceilingLights.every(p=>Math.hypot(p.x-x,p.z-z)>1.6);}
 for(let gx=-24;gx<=24;gx+=6)for(let gz=-14;gz<=16;gz+=6){const options=[];for(let dx=-1.5;dx<=1.5;dx+=.5)for(let dz=-1.5;dz<=1.5;dz+=.5)options.push({x:gx+dx,z:gz+dz,d:dx*dx+dz*dz});const p=options.sort((a,b)=>a.d-b.d).find(p=>Math.abs(p.x)<27.2&&Math.abs(p.z)<17.2&&lightClear(p.x,p.z));if(!p)continue;ceilingLights.push({x:p.x,z:p.z,width:1.15,depth:1.15});box(1.15,.035,1.15,p.x,3.66,p.z,m.white);box(.9,.012,.9,p.x,3.635,p.z,m.glow);}
 const laboratory=createHospitalLaboratory(root,{room:lab,addBlock:block,cameraShell});const pharmacyRoom=createHospitalPharmacy(root,{room:pharmacy,addBlock:block,cameraShell});const xrayRoom=createHospitalXrayRoom(root,{room:imaging,addBlock:block,cameraShell});beds.push({...xrayRoom.table,head:{x:xrayRoom.table.x-1.2,z:xrayRoom.table.z}});
 // Landscaped islands and low planting beds share all geometry and materials.
 function planter(x,z,w,d){createHospitalPlanter(root,{x,z,width:w,depth:d,seed:Math.round(x*7+z*3+1000)});block(x,z,w,d);}
 for(const x of [-20.5,20.5])planter(x,23,14,2);for(const x of [-25,25])planter(x,41,5,3);for(const x of [-6,6]){createHospitalEntryPlant(root,{x,z:19,seed:x+30});block(x,19,1.1,1.1);}for(const z of [-14,0,14]){planter(-31,z,2,6);planter(47,z,2,6);}for(const x of [-4,4])cylinder(.12,1.05,x,.525,23.4);
 for(const [mat,list]of bins){const geo=mergeGeometries(list);list.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geo,mat);mesh.name=mat===m.glass?'Hospital glass':'Hospital static surfaces';mesh.receiveShadow=true;if(mat===m.asphalt)mesh.userData.drivewaySurface=true;if(mat===m.pave)mesh.userData.roadEdge=true;root.add(mesh);}root.updateMatrixWorld(true);cameraShell.updateMatrixWorld(true);
 // Keep a continuous camera boom through the porch while the render context changes.
 function cameraBlend(x,z){const p=local(x,z);if(inside(p))return 1;if(Math.abs(p.x)<8.5&&p.z>=20.5&&p.z<27)return 1-THREE.MathUtils.smoothstep(p.z,20.5,27);if(p.x>28&&p.x<36&&p.z>=4.9&&p.z<11)return 1-THREE.MathUtils.smoothstep(p.z,4.9,11);return 0;}
 const inside=(p)=>Math.abs(p.x)<27.8&&p.z>-17.8&&p.z<17.8||Math.abs(p.x)<7.8&&p.z>=17.8&&p.z<20.5||p.x>28&&p.x<34.9&&p.z>-2.8&&p.z<4.9;
 function update(dt){laboratory.update(local(getPlayer().x,getPlayer().z));staffRoom.update(local(getPlayer().x,getPlayer().z));lobbyUpgrade.update(local(getPlayer().x,getPlayer().z));emergencyRoom.update(dt,local(getPlayer().x,getPlayer().z));administrationRoom.update(local(getPlayer().x,getPlayer().z));storageRoom.update(local(getPlayer().x,getPlayer().z));pharmacyRoom.update(local(getPlayer().x,getPlayer().z));restroom.update(local(getPlayer().x,getPlayer().z),dt);patientRooms.update(dt,local(getPlayer().x,getPlayer().z));xrayRoom.update(local(getPlayer().x,getPlayer().z));suppliedDoctors.update(dt);rounds.update(dt);privacyDoors.update(dt);staff.update(dt);visitors.update(dt);ambulance.update(dt);emergencyEntry.update(dt);const p=local(getPlayer().x,getPlayer().z);active=inside(p);const want=canEnter()&&Math.abs(p.x)<5&&Math.abs(p.z-20.1)<6;opening=THREE.MathUtils.damp(opening,want?1:0,5,dt);for(const {g,side}of leaves)g.position.x=side*(.925+opening*1.75);}
 const api={root,site:S,rooms,beds,laboratory,wallArt,ceilingLights,cameraShell,seats,world,local,update,cameraBlend,staff,visitors,rounds,suppliedDoctors,restroom,patientRooms,xrayRoom,pharmacyRoom,storageRoom,administrationRoom,emergencyRoom,staffRoom,lobbyUpgrade,lobbySeating,privacyDoors,ambulance,serviceAmbulances,emergencyEntry,contains(x,z){return inside(local(x,z))},get panelOpen(){return staff.conversation.panelOpen},get active(){return active},get doorOpen(){return opening},canWalk(x,z,vehicle=false,ignoreDoctor=false){const p=local(x,z);if(!ignoreDoctor&&suppliedDoctors.positions.some(d=>Math.hypot(p.x-d.x,p.z-d.z)<.55))return false;if(!ignoreDoctor&&rounds.ready&&Math.hypot(p.x-rounds.position.x,p.z-rounds.position.z)<.55)return false;if(p.z>55&&p.z<=118&&Math.abs(p.x)<4.5)return true;if(p.x< -34||p.x>50||p.z< -45||p.z>55)return null;if(vehicle&&inside(p))return false;if(emergencyEntry.blocks(p)||privacyDoors.blocks(p))return false;const r=.27;for(const o of obstacles)if(p.x>o.x0-r&&p.x<o.x1+r&&p.z>o.z0-r&&p.z<o.z1+r)return false;if(Math.abs(p.x)<1.8&&Math.abs(p.z-20.15)<.4&&opening<.72)return false;const body=Math.abs(p.x)<28.2&&p.z>-18.2&&p.z<18.2;if(body&&((Math.abs(p.x)>27.7&&!(p.x>0&&Math.abs(p.z-3)<1.1))||p.z< -17.7))return false;return true;},heightAt(x,z){const p=local(x,z);if(patientRooms.contains(p.x,p.z)||xrayRoom.contains(p.x,p.z)||pharmacyRoom.contains(p.x,p.z)||storageRoom.contains(p.x,p.z)||administrationRoom.contains(p.x,p.z))return G+.008;if(p.x>9.1&&p.x<12.9&&p.z>10.1&&p.z<17.9)return G+.008;return (p.x>-34&&p.x<50&&p.z>-45&&p.z<55||Math.abs(p.x)<4.5&&p.z>=55&&p.z<118)?G:null},nearestSeat(x,z,r=2){let best=null,d=r;for(const s of seats){if(visitors.reservedSeats.some(p=>Math.hypot(p.x-s.x,p.z-s.z)<.2))continue;const q=Math.hypot(x-s.x,z-s.z);if(q<d){best=s;d=q;}}return best;},cameraRootAt(x,z){const p=local(x,z);return inside(p)||Math.abs(p.x)<9&&p.z>16&&p.z<32||p.x>27&&p.x<38&&p.z>0&&p.z<15?cameraShell:null}};return api;
}
