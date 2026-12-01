import {addMannequinHead} from './boutique-fixtures.js?v=607';
import * as THREE from 'three';

const fullFigureViews={
 leather:[0,-45,-90,-135,180,90],
 scarlet:[0,-45,-90,-135,180,90],
 hoodie:[0,45,90,135,180,-90],
};
const views = {
 ...fullFigureViews,
 track: [0, 45, 90, 135, 180, -90],
 studio: [0, -45, -90, -135, 180, 90],
 formal: [0, 45, 90, 180, 135, -90],
};
const loader = new THREE.TextureLoader();
const atlases = new Map();

function loadAtlas(style){
 if(!atlases.has(style)){
  const version=Object.hasOwn(fullFigureViews,style)?604:601;
  const url=new URL('./boutique-'+style+'-views-v'+version+'.webp',import.meta.url);
  atlases.set(style,loader.loadAsync(url.href).then(map=>{
   map.colorSpace=THREE.SRGBColorSpace;
   map.anisotropy=4;
   return map;
  }));
 }
 return atlases.get(style);
}

export function mountOutfitViews(figure, outfit, fallback){
 const style=outfit.id.replace('window-','');
 const angles=views[style];
 if(!angles){fallback();return;}

 const rig=new THREE.Group();
 rig.name=outfit.name+' reference display';
 rig.userData.dynamicBoutiqueDisplay=true;
 figure.add(rig);
 const fullFigure=Object.hasOwn(fullFigureViews,style);
 const clothHeight=fullFigure?2.23:1.91;
 const plane=new THREE.Mesh(
  new THREE.PlaneGeometry(clothHeight*160/352,clothHeight),
  new THREE.MeshStandardMaterial({roughness:.88,alphaTest:.45,side:THREE.DoubleSide}),
 );
 plane.position.y=clothHeight/2;
 plane.name=outfit.name+' turntable';
 plane.visible=false;
 rig.add(plane);

 if(!fullFigure){
  const porcelain=new THREE.MeshStandardMaterial({color:'#d8d5cf',roughness:.58});
  addMannequinHead(rig,porcelain,{y:2.03,height:.157,width:style==='studio'?.095:.109,depth:.108});
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.057,.071,.145,14),porcelain);
  neck.position.y=1.895;rig.add(neck);
  if(style!=='formal'){
   const textile=new THREE.MeshStandardMaterial({color:'#212226',roughness:.87});
   const cap=new THREE.Mesh(new THREE.SphereGeometry(.110,18,9,0,Math.PI*2,0,Math.PI/2),textile);
   cap.position.set(0,2.108,0);cap.scale.y=.82;rig.add(cap);
   const visor=new THREE.Mesh(new THREE.SphereGeometry(1,14,7),textile);
   visor.scale.set(.103,.010,.089);visor.position.set(0,2.096,.079);rig.add(visor);
  }
 }
 rig.visible=false;

 const point=new THREE.Vector3();
 const uv=plane.geometry.attributes.uv;
 let previous=-1,previousFlip=false;
 plane.onBeforeRender=(_renderer,_scene,camera)=>{
  figure.worldToLocal(camera.getWorldPosition(point));
  const yaw=Math.atan2(point.x,point.z);
  const bearing=THREE.MathUtils.radToDeg(yaw);
  let frame=0,flip=false,error=Infinity;
  for(let index=0;index<angles.length;index++){
   const angle=angles[index];
   for(const mirror of [false,true]){
    const difference=Math.abs(THREE.MathUtils.euclideanModulo(bearing-(mirror?-angle:angle)+180,360)-180)+(mirror?.15:0);
    if(difference<error){frame=index;flip=mirror;error=difference;}
   }
  }
  plane.rotation.y=yaw;
  plane.updateMatrixWorld(true);
  if(frame===previous&&flip===previousFlip)return;
  previous=frame;previousFlip=flip;
  const left=(frame%3)/3,right=left+1/3;
  const top=1-Math.floor(frame/3)/2,bottom=top-1/2;
  uv.setXY(0,flip?right:left,top);uv.setXY(1,flip?left:right,top);
  uv.setXY(2,flip?right:left,bottom);uv.setXY(3,flip?left:right,bottom);
  uv.needsUpdate=true;
  plane.userData.referenceView=frame;
 };
 loadAtlas(style).then(map=>{
  plane.material.map=map;plane.material.needsUpdate=true;
  plane.visible=rig.visible=true;
 }).catch(()=>{
  rig.removeFromParent();
  fallback();
 });
}
