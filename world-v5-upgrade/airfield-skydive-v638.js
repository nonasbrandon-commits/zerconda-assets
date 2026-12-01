import * as THREE from 'three';

export function createAirfieldSkydive(scene,getPlayer,stop,onMessage){
 const canopy=new THREE.Group();
 canopy.name='Scenic skydive parachute';
 canopy.visible=false;
 scene.add(canopy);
 const fabric=new THREE.MeshStandardMaterial({color:'#d99a46',roughness:.78,side:THREE.DoubleSide});
 const cloth=new THREE.SphereGeometry(1,32,12,0,2*Math.PI,0,Math.PI*.47);
 const chute=new THREE.Mesh(cloth,fabric);
 chute.scale.set(2.15,.78,1.14);chute.position.y=4.65;canopy.add(chute);
 const points=[];
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  points.push(Math.cos(angle)*2.13,4.65,Math.sin(angle)*1.13,i%2?.24:-.24,1.45,0);
 }
 const rigging=new THREE.BufferGeometry();
 rigging.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 canopy.add(new THREE.LineSegments(rigging,new THREE.LineBasicMaterial({color:'#e5d8bc'})));
 let stage=null;
 return {
  get active(){return stage!==null},
  start(){
   const player=getPlayer();
   if(stage||!player)return false;
   stop();player.x=-73;player.z=-354;stage={elapsed:0,height:.022};
   onMessage('Scenic skydive · Ascending over North Airfield');
   return true;
  },
  update(dt){
   if(!stage)return;
   const player=getPlayer();
   stage.elapsed+=Math.min(.12,Math.max(0,dt));
   const {elapsed}=stage;
   const rise=THREE.MathUtils.smoothstep(elapsed,0,5);
   const descent=THREE.MathUtils.clamp((elapsed-5)/14,0,1);
   stage.height=.022+105*rise*(1-descent);
   if(elapsed>=5&&!canopy.visible){
    canopy.visible=true;
    onMessage('Parachute open · Descending to North Airfield');
   }
   canopy.position.set(player.x,stage.height,player.z);
   if(descent>=1){
    stage=null;canopy.visible=false;stop();
    onMessage('Touchdown · Welcome back to North Airfield');
   }
  },
  apply(avatar,camera){
   if(!stage)return;
   const player=getPlayer();
   avatar.position.set(player.x,stage.height,player.z);
   avatar.visible=true;
   avatar.updateMatrixWorld(true);
   camera.position.set(player.x+5,stage.height+3.2,player.z+7.8);
   camera.lookAt(player.x,stage.height+1.25,player.z);
  },
 };
}
