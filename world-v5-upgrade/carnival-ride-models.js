import {createFerrisWheelGate} from './ferris-wheel-gate.js?v=583';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createRealisticHuman} from './realistic-human.js?v=582';
export function createCarnivalRideModels(){
 const root=new THREE.Group();root.name='Detailed staffed seaside rides';const mat=(c,metal=.05)=>new THREE.MeshStandardMaterial({color:c,roughness:metal>.3?.3:.65,metalness:metal});const gold=mat(0xcaa052,.65),cream=mat(0xf4e5c2),red=mat(0x9b3443,.2),teal=mat(0x26636d,.25),steel=mat(0x66818b,.7),wood=mat(0x846044),dark=mat(0x263641),mirror=new THREE.MeshStandardMaterial({color:0xa9c3c2,metalness:.85,roughness:.14}),warm=new THREE.MeshBasicMaterial({color:0xffe2a4}),blue=new THREE.MeshBasicMaterial({color:0x9adce3}),seatMat=mat(0x914653),paint=[cream,mat(0x986f51),mat(0xc6c4b8),mat(0x68564f)],cabinPaint=[red,teal,mat(0xb89345,.2),mat(0x62577e,.2)];
 const add=(g,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};const box=(g,w,h,d,x,y,z,m)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);const cyl=(g,r,h,x,y,z,m)=>add(g,new THREE.CylinderGeometry(r,r,h,32),m,x,y,z);const sphere=(g,r,x,y,z,m)=>add(g,new THREE.SphereGeometry(r,12,10),m,x,y,z);
 function oval(g,x,y,z,sx,sy,sz,m){const o=sphere(g,1,x,y,z,m);o.scale.set(sx,sy,sz);return o;}
 function beam(g,a,b,r,m){const v=new THREE.Vector3(...a),u=new THREE.Vector3(...b),o=add(g,new THREE.CylinderGeometry(r,r,v.distanceTo(u),8),m);o.position.copy(v).add(u).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),u.sub(v).normalize());return o;}
 function tube(g,points,r,m){return add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,r,6,false),m);}
 function ring(g,r,y,m,thick=.055){const o=add(g,new THREE.TorusGeometry(r,thick,8,80),m,0,y,0);o.rotation.x=Math.PI/2;return o;}
 function batch(g){for(const child of [...g.children])if(child.isGroup)batch(child);const lists=new Map();for(const o of [...g.children])if(o.isMesh&&!o.isSkinnedMesh){o.updateMatrix();const a=lists.get(o.material)||[];const geo=o.geometry.clone().applyMatrix4(o.matrix);if(!geo.getAttribute('uv'))geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count*2),2));a.push(geo.index?geo.toNonIndexed():geo);lists.set(o.material,a);g.remove(o);}for(const [m,list]of lists){const o=add(g,mergeGeometries(list),m);o.receiveShadow=true;list.forEach(g=>g.dispose());}}
 const carousel=new THREE.Group();carousel.position.set(207,.16,149);carousel.name='Gilded carousel';root.add(carousel);const rotor=new THREE.Group();carousel.add(rotor);const horses=[];
 cyl(rotor,9.2,.4,0,.2,0,red);cyl(rotor,9,.12,0,.46,0,wood);for(const r of [8.9,9.22])ring(rotor,r,.48,gold,.07);cyl(rotor,2.05,4.8,0,2.9,0,red);
 for(let j=0;j<12;j++){const a=j*Math.PI/6,g=new THREE.Group();g.position.set(Math.sin(a)*2.08,2.9,Math.cos(a)*2.08);g.rotation.y=a;rotor.add(g);box(g,.82,2.6,.035,0,0,0,mirror);for(const x of [-.47,.47])box(g,.08,3,.1,x,0,.06,gold);for(const y of [-1.47,1.47])box(g,1.02,.08,.1,0,y,.06,gold);const ornament=add(g,new THREE.TorusGeometry(.27,.035,6,24),gold,0,1.8,.06);ornament.scale.y=.6;}
 // Alternating fabric roof gores, scalloped gilded frieze and warm perimeter lamps.
 const profile=[[0,8.1],[2.5,7.4],[5.8,6.45],[9.45,5.72]];for(let j=0;j<24;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12,verts=[];for(let k=0;k<3;k++){const [r0,y0]=profile[k],[r1,y1]=profile[k+1];verts.push(Math.sin(a)*r0,y0,Math.cos(a)*r0,Math.sin(a)*r1,y1,Math.cos(a)*r1,Math.sin(b)*r1,y1,Math.cos(b)*r1,Math.sin(a)*r0,y0,Math.cos(a)*r0,Math.sin(b)*r1,y1,Math.cos(b)*r1,Math.sin(b)*r0,y0,Math.cos(b)*r0);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.computeVertexNormals();const m=j%2?red:cream;m.side=THREE.DoubleSide;add(rotor,geo,m);beam(rotor,[0,5.55,0],[Math.sin(a)*9.3,5.55,Math.cos(a)*9.3],.045,gold);}
 cyl(rotor,.13,1.1,0,8.5,0,gold);sphere(rotor,.25,0,9.1,0,gold);cyl(rotor,9.43,.85,0,5.45,0,red);cyl(rotor,9.39,.04,0,5.0,0,cream);for(const y of [5.03,5.9])ring(rotor,9.46,y,gold,.09);
 for(let j=0;j<16;j++){const a=j*Math.PI/8,p=new THREE.Group();p.position.set(Math.sin(a)*9.48,5.47,Math.cos(a)*9.48);p.rotation.y=a;rotor.add(p);oval(p,0,0,.03,.53,.57,.045,gold);oval(p,0,0,.08,.45,.49,.035,j%2?mirror:cream);oval(p,0,0,.12,.12,.23,.025,red);for(const y of [-.38,.38]){const t=add(p,new THREE.TorusGeometry(.12,.02,6,18),gold,0,y,.13);t.scale.x=1.8;}for(let n=0;n<12;n++){const t=n*Math.PI/6;sphere(p,.045,Math.sin(t)*.5,Math.cos(t)*.54,.14,warm);}}
 for(let j=0;j<96;j++){const a=j*Math.PI/48;sphere(rotor,.055,Math.sin(a)*9.48,5.95,Math.cos(a)*9.48,warm);if(j%2===0)sphere(rotor,.04,Math.sin(a)*8.9,.36,Math.cos(a)*8.9,warm);}
 for(let j=0;j<12;j++){const a=(j%8)*Math.PI/4+(j>=8?Math.PI/4:0),radius=j<8?6.9:4.6,h=new THREE.Group();h.position.set(Math.sin(a)*radius,1.85,Math.cos(a)*radius);h.rotation.y=a+Math.PI/2;rotor.add(h);horses.push({h,a,radius});const color=paint[j%4];cyl(rotor,.045,5.1,h.position.x,3,h.position.z,gold);
 oval(h,0,0,0,.83,.43,.32,color);oval(h,.65,.48,0,.26,.66,.25,color).rotation.z=-.33;oval(h,.91,.93,0,.33,.29,.22,color);oval(h,1.16,.82,0,.32,.17,.19,color);for(const z of [-.13,.13]){const ear=add(h,new THREE.ConeGeometry(.09,.3,8),color,.84,1.23,z);ear.rotation.z=-.2;sphere(h,.035,1.02,1.00,z*1.65,dark);}tube(h,[[-.72,.18,0],[-1.05,-.05,0],[-1.19,-.56,.03],[-1.06,-.82,.1]],.105,wood);tube(h,[[.48,.2,-.06],[.5,.65,-.04],[.7,1.12,-.02]],.10,wood);
 for(const side of [-1,1])for(const front of [-1,1]){const x=front*.5,z=side*.23,knee=[x+(front>0?.3:-.15),-.52,z],foot=[x+(front>0?.42:-.32),-.97,z];beam(h,[x,-.22,z],knee,.09,color);sphere(h,.10,...knee,color);beam(h,knee,foot,.075,color);box(h,.22,.14,.19,foot[0]+.04,foot[1]-.06,z,dark);}oval(h,-.1,.43,0,.45,.11,.42,seatMat);for(const side of [-1,1]){tube(h,[[.95,.77,side*.22],[.65,.22,side*.4],[.05,.32,side*.4]],.022,gold);tube(h,[[.1,.32,side*.35],[.05,-.3,side*.47],[-.12,-.4,side*.47]],.025,gold);}for(let k=0;k<8;k++)sphere(h,.035,-.4+k*.12,.48,.36,gold);}
 // Eight enclosed lower tubs with open views, upholstered seats and hinged safety gates.
 const wheel=new THREE.Group();wheel.position.set(253,13.3,149);wheel.name='Illuminated observation wheel';root.add(wheel);const wheelRotor=new THREE.Group();wheel.add(wheelRotor);const gondolas=[];
 for(const zz of [-1.55,1.55]){add(wheelRotor,new THREE.TorusGeometry(10.5,.17,10,96),teal,0,0,zz);add(wheelRotor,new THREE.TorusGeometry(9.95,.075,8,96),gold,0,0,zz);for(let j=0;j<32;j++){const a=j*Math.PI/16;beam(wheelRotor,[Math.cos(a)*1.2,Math.sin(a)*1.2,zz],[Math.cos(a)*10.5,Math.sin(a)*10.5,zz],j%2?.045:.09,gold);if(j%4===0)beam(wheelRotor,[Math.cos(a)*10.5,Math.sin(a)*10.5,-1.55],[Math.cos(a+.4)*10.5,Math.sin(a+.4)*10.5,1.55],.055,steel);}}
 for(const zz of [145.2,152.8])for(const xx of [247.5,258.5]){beam(root,[xx,.16,zz],[253,13.3,zz],.23,steel);box(root,1.4,.22,1.5,xx,.25,zz,cream);}beam(root,[253,13.3,145.2],[253,13.3,152.8],.38,steel);const hub=add(wheelRotor,new THREE.CylinderGeometry(1.35,1.35,.4,48),red,0,0,1.8);hub.rotation.x=Math.PI/2;for(let j=0;j<80;j++){const a=j*Math.PI/40;sphere(wheelRotor,.07,Math.cos(a)*10.5,Math.sin(a)*10.5,1.77,warm);if(j%5===0)for(let k=1;k<9;k++)sphere(wheelRotor,.045,Math.cos(a)*(1.5+k),Math.sin(a)*(1.5+k),1.66,k%2?warm:blue);}
 for(let j=0;j<8;j++){const a=j*Math.PI/4,g=new THREE.Group();wheelRotor.add(g);g.position.set(Math.cos(a)*10.5,Math.sin(a)*10.5,0);gondolas.push({g,a});const m=cabinPaint[j%4];cyl(g,1.42,.14,0,-1.05,0,dark);const tub=add(g,new THREE.CylinderGeometry(1.42,1.25,1.0,24,1,true,Math.PI*.18,Math.PI*1.64),m,0,-.53,0);ring(g,1.42,-.02,gold,.045);for(const xx of [-1,1])for(const zz of [-.9,.9])beam(g,[xx,-.1,zz],[xx,1.5,zz],.045,steel);const roof=add(g,new THREE.ConeGeometry(1.6,.5,24),cream,0,1.78,0);box(g,1.85,.18,.65,0,-.47,-.8,seatMat);box(g,1.85,.55,.13,0,-.15,-1.1,seatMat);const gate=new THREE.Group();gate.position.set(-.65,-.85,1.22);g.add(gate);box(gate,1.3,.75,.08,.65,.38,0,m);box(gate,1.3,.06,.1,.65,.79,0,gold);gondolas[j].gate=gate;for(let k=0;k<20;k++){const t=k*Math.PI/10;sphere(g,.04,Math.sin(t)*1.57,1.56,Math.cos(t)*1.57,warm);}}
 // Boarding platforms, queue rails and control podiums are grounded in the midway.
 box(root,3.5,.2,4.0,253,1.55,152.1,cream);for(let i=0;i<5;i++)box(root,3.5,.3*(i+1),.68,253,.16+.15*(i+1),157.5-i*.68,steel);for(const x of [250.8,255.2])beam(root,[x,1.2,158],[x,2.6,152],.045,steel);
 for(const [x,z]of [[210.7,160.6],[257.5,158.4]]){box(root,.9,1.0,.7,x,.66,z-1,teal);const controls=box(root,1.0,.12,.8,x,1.2,z-1,steel);controls.rotation.x=.16;for(let j=0;j<3;j++)sphere(root,.06,x-.25+j*.25,1.3,z-1,j===0?red:gold);}
 const rail=new THREE.Group();rail.name='Carousel perimeter safety railing';root.add(rail);
 const radius=10,gap=Math.asin(1.08/radius),segments=62;
 const railPoint=(angle,y)=>[207+Math.sin(angle)*radius,y,149+Math.cos(angle)*radius];
 for(let i=0;i<=segments;i++){
  const angle=gap+i*(2*Math.PI-2*gap)/segments;
  const [x,,z]=railPoint(angle,0);
  const post=i===0||i===segments;
  box(rail,post?.105:.056,1.02,post?.105:.056,x,.67,z,steel);
  if(i===segments)continue;
  const next=gap+(i+1)*(2*Math.PI-2*gap)/segments;
  beam(rail,railPoint(angle,1.17),railPoint(next,1.17),.041,gold);
  beam(rail,railPoint(angle,.39),railPoint(next,.39),.022,steel);
 }
 const entrance=new THREE.Group();
 entrance.name='Carousel illuminated steps and velvet queue';
 root.add(entrance);
 const navy=mat(0x172635,.42),brass=mat(0xe3ad48,.47),stone=mat(0x544d44),velvet=mat(0x981e2c);
 const leaves=[mat(0x355522),mat(0x648232)],flowerPink=[mat(0xcd3376),mat(0xf16bac)];
 const stepLamp=new THREE.MeshBasicMaterial({color:0xffc671});
 for(let i=0;i<3;i++){
  const height=.17*(i+1),z=159.52-i*.51;
  box(entrance,2.14,height,.53,207,.06+height/2,z,navy);
  box(entrance,2.17,.035,.07,207,.06+height,z+.22,brass);
  box(entrance,2.00,.032,.026,207,.055+height,z+.274,stepLamp);
 }
 for(const side of [-1,1]){
  const px=207+side*1.73;
  box(entrance,1.03,.43,.84,px,.28,159.38,stone);
  box(entrance,1.09,.08,.91,px,.53,159.38,brass);
  for(let i=0;i<22;i++){
   const a=i*2.399,spread=.34*Math.sqrt(i/22);
   oval(entrance,px+Math.cos(a)*spread,.68+(i%4)*.045,159.38+Math.sin(a)*spread,.115,.13,.10,leaves[i%2]);
  }
  for(let i=0;i<14;i++){
   const a=i*2.399,r=.30*Math.sqrt(i/14);
   sphere(entrance,.068,px+Math.cos(a)*r,.83+(i%3)*.06,159.38+Math.sin(a)*r,flowerPink[i%2]);
  }
  const x=207+side*1.48,outer=207+side*2.03;
  for(const [xx,z] of [[x,160.65],[outer,163.45]]){
   cyl(entrance,.17,.085,xx,.11,z,brass);
   cyl(entrance,.034,.85,xx,.56,z,brass);
   sphere(entrance,.083,xx,1.015,z,brass);
  }
  tube(entrance,[[x,.91,160.65],[(x+outer)/2,.54,162.05],[outer,.91,163.45]],.042,velvet);
 }
 const gate=new THREE.Group();
 gate.name='Carousel attendant boarding gate';
 gate.position.set(205.92,.16,149+Math.sqrt(100-1.08**2));
 root.add(gate);
 box(gate,2.16,.07,.075,1.08,.96,0,brass);
 box(gate,2.16,.055,.065,1.08,.35,0,brass);
 for(const x of [.035,2.125]){
  box(gate,.073,1.05,.085,x,.55,0,navy);
  sphere(gate,.049,x,1.12,0,brass);
 }
 for(let i=0;i<10;i++){
  const x=.22+i*.191,y=.96+Math.sin(Math.PI*i/9)*.13;
  box(gate,.026,y-.20,.032,x,(y+.20)/2,0,navy);
  sphere(gate,.029,x,y,0,brass);
 }
 const medallion=add(gate,new THREE.TorusGeometry(.16,.023,8,26),brass,1.08,.66,.039);
 sphere(gate,.054,medallion.position.x,.66,.05,warm);
 box(gate,2.16,.045,.045,1.08,.24,0,steel);

 const ferrisGate=createFerrisWheelGate();
 root.add(ferrisGate.root);
 const gates={carousel:gate,wheel:ferrisGate.root};
 batch(root);
 const operators=[];for(const [type,x,z,color]of [['carousel',210.7,160.6,0x975260],['wheel',257.5,158.4,0x397578]]){const wrapper=new THREE.Group();wrapper.position.set(x,.155,z);wrapper.rotation.y=-Math.PI/2;root.add(wrapper);const human=createRealisticHuman({shirt:color,pants:0x39464c,attendantFit:true});wrapper.add(human.root);operators.push({type,x,z,wrapper,human});}
 let carouselGateTarget=0,wheelGateTarget=false;
 function setPose(type,angle,bob=0,open=false,selected=0){if(type==='carousel'){rotor.rotation.y=angle;horses.forEach(({h,a})=>h.position.y=1.85+Math.sin(bob*2+a)*.18);}else{wheelRotor.rotation.z=angle;gondolas.forEach(({g,a,gate},i)=>{g.position.set(Math.cos(a)*10.5,Math.sin(a)*10.5,0);g.rotation.z=-angle;gate.rotation.y=open&&i===selected?-1.55:0;});}if(type==='carousel')carouselGateTarget=open?1.55:0;
 else wheelGateTarget=open;}
 return{root,carousel,rotor,wheel,wheelRotor,horses,gondolas,operators,gates,ferrisGate,setPose,
 get carouselGateOpen(){return gates.carousel.rotation.y>1.43;},
 get carouselGateClosed(){return gates.carousel.rotation.y<.06;},
 update(dt){ferrisGate.update(dt,wheelGateTarget);gates.carousel.rotation.y=THREE.MathUtils.damp(gates.carousel.rotation.y,carouselGateTarget,12,dt);operators.forEach(o=>o.human.update(dt,0));},pose(type,index){root.updateMatrixWorld(true);const p=type==='wheel'?new THREE.Vector3(0,-.9,.25):new THREE.Vector3(-.1,.52,0);(type==='wheel'?gondolas[index].g:horses[index].h).localToWorld(p);return p;}};
}
