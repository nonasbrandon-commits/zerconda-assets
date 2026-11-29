import * as T from 'three';
import{createHospitalCenterLounge}from'./hospital-center-lounge.js?v=502';
import{createHospitalWaitingRow}from'./hospital-waiting-chair.js?v=502';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createHospitalIndoorPlant} from './hospital-indoor-plant.js?v=501';
import {setHospitalRoomLight} from './hospital-room-light.js?v=501';
export function createHospitalLobbyUpgrade(parent,{addBlock,cameraShell,seats,world,ground,angle}){
 const root=new T.Group();root.name='Hospital lobby · warm clinical gallery';parent.add(root);const bins=new Map(),lights=[],white=new T.MeshStandardMaterial({color:0xe9e7e1,roughness:.65}),metal=new T.MeshStandardMaterial({color:0xa9b5ba,metalness:.7,roughness:.3}),navy=new T.MeshStandardMaterial({color:0x164867,roughness:.5}),dark=new T.MeshStandardMaterial({color:0x28333b,roughness:.7}),warm=new T.MeshBasicMaterial({color:0xffe7bd}),blue=new T.MeshBasicMaterial({color:0x6dd9fa});
 function add(g,m,x,y,z,ry=0){g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,ry),new T.Vector3(1,1,1)));const list=bins.get(m)||[];list.push(g.index?g.toNonIndexed():g);if(g.index)g.dispose();bins.set(m,list);}
 const box=(w,h,d,x,y,z,m=white,ry=0)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(.025,w/4,h/4,d/4)),m,x,y,z,ry);
 function plaque(x,y,z,w,h,ry,paint,name){box(w+.10,h+.10,.065,x,y,z,metal,ry);const c=document.createElement('canvas');c.width=1536;c.height=Math.round(1536*h/w);paint(c.getContext('2d'),c.width,c.height);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.userData.keepSharp=true;t.userData.sharpLimit=1536;const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}));mesh.position.set(x+Math.sin(ry)*.04,y,z+Math.cos(ry)*.04);mesh.rotation.y=ry;mesh.name=name;mesh.userData.readableSign=true;root.add(mesh);return mesh;}
 function sconce(x,z,ry){box(.17,.65,.12,x,2.6,z,dark,ry);box(.11,.46,.14,x+Math.sin(ry)*.035,2.6,z+Math.cos(ry)*.035,warm,ry);box(.21,.045,.18,x,2.94,z,metal,ry);box(.21,.045,.18,x,2.26,z,metal,ry);}
 // The main hospital supplies one continuous ceiling above this gallery.
 for(const x of[11.4,17.2])sconce(x,-9.85,0);for(const z of[-2.7,2.7])sconce(19.85,z,-Math.PI/2);
 // Continuous gallery trim, split only at pharmacy and staff door jambs.
 const trimSegments=[[-15.90,-12.96],[-11.04,-4.96],[-3.04,3.54],[5.46,13.04],[14.96,22.54],[24.46,27.90]];
 for(const [a,b]of trimSegments){box(b-a,.075,.035,(a+b)/2,.13,-9.87,dark);box(b-a,.035,.025,(a+b)/2,1.02,-9.865,metal);}for(const [a,b]of[[-6.3,-1.2],[1.2,6.3]])box(.035,.075,b-a,19.87,.13,(a+b)/2,dark);
 plaque(19.82,2.15,4.6,1.7,1.9,-Math.PI/2,(c,w,h)=>{c.fillStyle='#07324d';c.fillRect(0,0,w,h);c.strokeStyle='#8ec4db';c.lineWidth=10;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#ed3146';c.fillRect(w*.45,h*.13,w*.10,h*.25);c.fillRect(w*.36,h*.205,w*.28,h*.10);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='bold '+w*.105+'px Arial';c.fillText('ZERCONDA',w/2,h*.52);c.font='bold '+w*.09+'px Arial';c.fillText('HOSPITAL',w/2,h*.64);c.strokeStyle='#44cfee';c.lineWidth=7;c.beginPath();for(const [x,y]of[[.13,.82],[.35,.82],[.40,.75],[.46,.88],[.53,.76],[.59,.82],[.87,.82]])c.lineTo(w*x,h*y);c.stroke();},'Zerconda hospital lobby identity');
 const galleryArtwork=plaque(9.25,2.20,-9.82,2.5,2.5*1051/1497,0,(c,w,h)=>{c.fillStyle='#315e70';c.fillRect(0,0,w,h);},'Framed patient and doctor photograph');const placeholder=galleryArtwork.material.map,photo=new T.TextureLoader().load(new URL('./hospital-gallery-photo-v502.webp',import.meta.url).href);photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8;photo.userData.keepSharp=true;photo.userData.sharpLimit=1536;galleryArtwork.material.map=photo;placeholder.dispose();

 for(const [x,z]of[[6.15,-9.35],[27.25,-7.20],[27.25,9.35]]){createHospitalIndoorPlant(root,{x,z,height:1.7});addBlock(x,z,.90,.90);}
 const adminArtwork=plaque(12.30,2.10,9.82,2.6,2.6*941/1672,Math.PI,(c,w,h)=>{c.fillStyle='#315e70';c.fillRect(0,0,w,h);},'Framed nurse and patient photograph beside Administration');const adminPlaceholder=adminArtwork.material.map,adminPhoto=new T.TextureLoader().load(new URL('./hospital-admin-photo-v502.webp',import.meta.url).href);adminPhoto.colorSpace=T.SRGBColorSpace;adminPhoto.anisotropy=8;adminPhoto.userData.keepSharp=true;adminPhoto.userData.sharpLimit=1792;adminArtwork.material.map=adminPhoto;adminPlaceholder.dispose();
 // Centered on the solid wall between the pharmacy jamb and gallery end.
 const waitingRow=createHospitalWaitingRow({add,block:addBlock,world,seats,angle,ground,x:9.25,z:-9.35,count:2,blue:false});
 // Centered between the left gallery corner and the ER door jamb.
 const emergencyWaitingRow=createHospitalWaitingRow({add,block:addBlock,world,seats,angle,ground,x:19.35,z:-3.70,count:3,rotation:-Math.PI/2,blue:false});
 const centerLounge=createHospitalCenterLounge(root,{add,block:addBlock,world,seats,angle,ground});
 const adjacentLounge=createHospitalCenterLounge(root,{add,block:addBlock,world,seats,angle,ground,center:{x:9.25,z:4},label:'Adjacent'});
 // Transport trolley parked against the wall, beyond the emergency entrance.
 const x=19.05,z=3.70;box(.76,.12,2.0,x,.72,z,navy);box(.73,.13,1.97,x,.85,z,white);box(.63,.11,.40,x,.98,z-.70,white);for(const side of[-1,1]){box(.035,.09,1.75,x+side*.43,1.02,z,metal);for(const end of[-1,1]){box(.04,.57,.045,x+side*.36,.38,z+end*.79,metal);const g=new T.CylinderGeometry(.085,.085,.06,16);g.rotateZ(Math.PI/2);add(g,dark,x+side*.36,.095,z+end*.79);}}box(.80,.055,.06,x,.38,z,metal);addBlock(x,z,1.02,2.24);
 for(const [m,list]of bins){const mesh=new T.Mesh(mergeGeometries(list,false),m);mesh.receiveShadow=true;root.add(mesh);list.forEach(g=>g.dispose());}
 for(const z of[-5,5]){const l=new T.PointLight(0xffeddb,9,11,2);l.position.set(14,3.4,z);setHospitalRoomLight(l,false);root.add(l);lights.push(l);}
 return{root,lights,waitingRow,emergencyWaitingRow,trimSegments,centerLounge,adjacentLounge,galleryArtwork,adminArtwork,features:['continuous hospital ceiling','warm wall sconces','framed mountain art','hospital identity panel','potted palms','parked transport trolley'],update(p){const active=p.x>8.8&&p.x<20&&p.z>-10&&p.z<10;for(const l of lights)setHospitalRoomLight(l,active);}};
}
