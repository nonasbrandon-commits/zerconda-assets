import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createAbandonedPickup(){
 const truck=new T.Group();
 truck.name='Static abandoned rusted pickup';
 const load=name=>{
  const texture=new T.TextureLoader().load(new URL('./assets/'+name,import.meta.url).href);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
 };
 const rust=load('rusted-metal-v447.jpg'),grain=load('weathered-wood-v447.jpg');
 const material=(color,map=null,roughness=.86)=>new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.033,roughness});
 const patina=material('#b4b8a4',rust);
 patina.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 pickupLocal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npickupLocal=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 pickupLocal;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 p=pickupLocal;
    float corrosion=sin(p.x*10.+sin(p.z*9.))*sin(p.y*15.+p.z*8.)*.5+.5;
    float fleck=sin(p.x*47.+p.z*29.)*sin(p.y*61.-p.z*19.)*.19;
    vec3 paint=vec3(.13,.225,.176)*(0.73+diffuseColor.r*.6);
    diffuseColor.rgb=mix(paint,diffuseColor.rgb,smoothstep(.42,.81,corrosion+fleck));`);
 };
 const metal=material('#c1a89a',rust),wood=material('#9f8367',grain),iron=material('#322c25',rust);
 const rubber=material('#242321'),dark=material('#191d1b'),seal=material('#332b24');
 const lens=material('#e7dbb7',null,.29),amber=material('#a85d22'),red=material('#8c2216'),crack=material('#8faaa0');
 const glass=new T.MeshStandardMaterial({color:'#71847d',transparent:true,opacity:.49,roughness:.31,depthWrite:false,side:T.DoubleSide});
 function mesh(geom,mat,x,y,z,rx=0,ry=0,rz=0){
  const part=new T.Mesh(geom,mat);
  part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.receiveShadow=true;
  truck.add(part);return part;
 }
 const box=(w,h,l,mat,x,y,z,r=.04)=>mesh(new RoundedBoxGeometry(w,h,l,2,r),mat,x,y,z);
 const disk=(radius,depth,mat,x,y,z,axis='z')=>mesh(new T.CylinderGeometry(radius,radius,depth,24),mat,x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
 function rod(a,b,r,mat){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),direction=end.clone().sub(start),center=start.clone().lerp(end,.5);
  const part=mesh(new T.CylinderGeometry(r,r,direction.length(),8),mat,center.x,center.y,center.z);
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
 }
 box(1.53,.29,4.99,iron,0,.51,-.39);
 box(1.48,.65,1.71,patina,0,1.11,1.52,.18);
 box(1.47,.27,1.71,patina,0,1.48,1.49,.13);
 box(.053,.09,1.48,metal,0,1.60,1.50,.02);
 box(1.62,.68,1.45,patina,0,.98,-.17,.16);
 box(1.75,.24,1.53,patina,0,2.13,-.18,.115);
 box(1.22,.16,.33,dark,0,1.43,.40);
 box(1.36,.17,.54,seal,0,1.08,-.30,.07);
 box(1.32,.47,.17,seal,0,1.34,-.56,.08);
 const steer=mesh(new T.TorusGeometry(.23,.023,8,24),iron,-.43,1.58,.29,-.45);
 rod([-.43,1.42,.49],steer.position.toArray(),.032,iron);
 for(const side of [-1,1]){
  for(const end of [-.87,.50]){
   rod([side*.79,1.36,end],[side*.79,2.09,end-.035],.062,patina);
  }
  box(.068,.67,1.24,patina,side*.802,1.05,-.18,.03);
  box(.076,.045,.21,metal,side*.845,1.34,-.61,.02);
  box(.051,.041,1.32,seal,side*.806,1.42,-.18);
  box(.046,.04,1.32,seal,side*.796,2.034,-.18);
  mesh(new T.PlaneGeometry(1.21,.56),glass,side*.789,1.738,-.18,0,Math.PI/2);
  box(.31,.12,1.59,metal,side*.88,.59,-.21);
  rod([side*.79,1.51,.44],[side*1.04,1.77,.50],.024,metal);
  disk(.125,.07,metal,side*1.045,1.78,.50);
  disk(.093,.01,glass,side*1.045,1.78,.459);
  for(let row=0;row<3;row++)box(.10,.20,2.14,wood,side*.83,.85+row*.217,-1.99,.022);
  for(const z of [-2.96,-2.04,-.98]){
   box(.13,.70,.095,metal,side*.89,1.073,z);
   for(const y of [.87,1.08,1.28])disk(.022,.021,iron,side*.961,y,z,'x');
  }
  for(const z of [-2.05,1.61]){
   const shape=new T.Shape();
   for(let i=0;i<=32;i++){
    const angle=Math.PI*i/32,u=.70*Math.cos(angle),v=.73*Math.sin(angle);
    if(i===0)shape.moveTo(u,v);else shape.lineTo(u,v);
   }
   for(let i=32;i>=0;i--){
    const angle=Math.PI*i/32;
    shape.lineTo(.515*Math.cos(angle),.545*Math.sin(angle));
   }
   shape.closePath();
   const arch=new T.ExtrudeGeometry(shape,{depth:.36,bevelEnabled:true,bevelThickness:.035,bevelSize:.03,bevelSegments:2,steps:1});
   mesh(arch,patina,side*.99-.18,.48,z,0,Math.PI/2);
   disk(.474,.30,rubber,side*.99,.474,z,'x');
   disk(.313,.023,metal,side*1.149,.474,z,'x');
   disk(.189,.054,iron,side*1.16,.474,z,'x');
   disk(.121,.066,metal,side*1.179,.474,z,'x');
   for(let i=0;i<30;i++){
    const angle=i*Math.PI/15;
    mesh(new T.BoxGeometry(.265,.034,.074),rubber,side*.99,.474+.47*Math.cos(angle),z+.47*Math.sin(angle),angle);
   }
  }
  box(.47,.50,.59,patina,side*.82,.99,2.04,.17);
  disk(.204,.105,metal,side*.83,1.08,2.34);
  disk(.156,.025,lens,side*.83,1.08,2.401);
  disk(.062,.044,amber,side*.83,.80,2.327);
  disk(.086,.055,metal,side*.92,.74,-3.093);
  disk(.063,.027,red,side*.92,.74,-3.131);
  const pane=mesh(new T.PlaneGeometry(.716,.58),glass,side*.375,1.752,.473);
  pane.rotation.x=.051;
 }
 rod([0,1.46,.508],[0,2.05,.469],.032,patina);
 const impact=[-.43,1.83,.498];
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  const tip=[impact[0]+Math.cos(angle)*.13,impact[1]+Math.sin(angle)*.15,.502];
  rod(impact,tip,.004,crack);
  if(i%2===0)rod(tip,[tip[0]+.044,tip[1]+.054,.502],.003,crack);
 }
 box(1.13,.59,.04,seal,0,.966,2.354);
 for(let i=0;i<5;i++)box(1.15,.057,.10,metal,0,.739+i*.109,2.389);
 box(2.12,.20,.23,metal,0,.585,2.426,.063);
 box(2.08,.17,.22,metal,0,.569,-3.095,.057);
 for(const x of [-.623,.623])box(.33,.60,.067,patina,x,1.749,-.90,.02);
 for(const y of [1.514,2.014])box(.94,.21,.067,patina,0,y,-.90,.02);
 for(const x of [-.446,.446])box(.048,.33,.032,seal,x,1.78,-.938,.01);
 for(const y of [1.627,1.925])box(.93,.038,.033,seal,0,y,-.938,.01);
 mesh(new T.PlaneGeometry(.826,.257),glass,0,1.787,-.948);
 for(let i=0;i<8;i++)box(.186,.06,2.08,wood,(i-3.5)*.189,.748,-1.99,.017);
 for(let row=0;row<3;row++)box(1.68,.198,.115,wood,0,.85+row*.217,-3.02,.024);
 for(let row=0;row<3;row++)box(1.61,.198,.09,wood,0,.85+row*.217,-.96,.02);
 for(const x of [-.76,0,.76])box(.084,.68,.053,metal,x,1.071,-3.09);
 return truck;
}
