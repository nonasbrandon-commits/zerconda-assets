import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
// In-world, first-person carnival throwing games played at the counter of the crafted sports booths.
// Aim with the pointer, hold to charge the power meter, release inside the green band for a true throw.
// Basketball: 45-second Hoop Shot with real rim, backboard, net and ramp physics.
// Baseball Knockdown: three ten-can pyramids, nine baseballs, cans tumble with simple rigid-body physics.
const G=9.81;
let ballTex=null,pebbleTex=null,baseballTex=null,canTex=null;
function rng(seed){return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
export function basketballTextures(){
 if(ballTex)return{map:ballTex,bump:pebbleTex};
 const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const a=c.getContext('2d');
 const grad=a.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#b9561c');grad.addColorStop(.5,'#d26a26');grad.addColorStop(1,'#b2511a');a.fillStyle=grad;a.fillRect(0,0,W,H);
 const r=rng(77);for(let i=0;i<26000;i++){const x=r()*W,y=r()*H,s=.8+r()*1.6;a.fillStyle=r()<.5?'rgba(255,170,110,.18)':'rgba(90,30,5,.20)';a.beginPath();a.arc(x,y,s,0,7);a.fill();}
 a.strokeStyle='#1b120d';a.lineWidth=9;a.lineCap='round';
 const seam=pts=>{a.beginPath();pts.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.stroke();};
 seam([[0,H/2],[W,H/2]]);for(const u of[0,.5,1])seam([[u*W,0],[u*W,H]]);
 for(const u of[.25,.75]){const pts=[];for(let i=0;i<=64;i++){const t=i/64,y=t*H;pts.push([u*W+Math.sin(t*Math.PI)*W*.085*(u<.5?1:-1),y]);}seam(pts);}
 ballTex=new THREE.CanvasTexture(c);ballTex.colorSpace=THREE.SRGBColorSpace;ballTex.anisotropy=4;
 const b=document.createElement('canvas');b.width=512;b.height=256;const bb=b.getContext('2d');bb.fillStyle='#808080';bb.fillRect(0,0,512,256);const r2=rng(19);for(let i=0;i<14000;i++){bb.fillStyle='rgba(255,255,255,.35)';bb.beginPath();bb.arc(r2()*512,r2()*256,.9+r2()*.9,0,7);bb.fill();}
 bb.strokeStyle='#202020';bb.lineWidth=5;bb.beginPath();bb.moveTo(0,128);bb.lineTo(512,128);for(const u of[0,256,512]){bb.moveTo(u,0);bb.lineTo(u,256);}bb.stroke();
 pebbleTex=new THREE.CanvasTexture(b);
 return{map:ballTex,bump:pebbleTex};
}
function baseballTexture(){
 if(baseballTex)return baseballTex;const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const a=c.getContext('2d');
 a.fillStyle='#ece6d6';a.fillRect(0,0,W,H);const r=rng(5);for(let i=0;i<4000;i++){a.fillStyle='rgba(120,100,70,.07)';a.fillRect(r()*W,r()*H,2,2);}
 a.strokeStyle='#c4262e';a.lineWidth=2.4;for(const side of[0,1]){for(let i=0;i<=40;i++){const t=i/40,x=(side?.5:0)*W+t*W*.5,y=H/2+Math.sin(t*Math.PI*2)*H*.28;a.beginPath();a.moveTo(x-4,y-5);a.lineTo(x+4,y+5);a.moveTo(x+4,y-5);a.lineTo(x-4,y+5);a.stroke();}}
 baseballTex=new THREE.CanvasTexture(c);baseballTex.colorSpace=THREE.SRGBColorSpace;return baseballTex;
}
function canLabelTexture(){
 if(canTex)return canTex;const W=1024,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const a=c.getContext('2d');
 const steel=a.createLinearGradient(0,0,0,H);steel.addColorStop(0,'#9aa3a8');steel.addColorStop(.06,'#e6ecef');steel.addColorStop(.12,'#8d969b');steel.addColorStop(.88,'#8d969b');steel.addColorStop(.94,'#e6ecef');steel.addColorStop(1,'#9aa3a8');a.fillStyle=steel;a.fillRect(0,0,W,H);
 a.fillStyle='#b5121b';a.fillRect(0,40,W,176);a.fillStyle='#f4efe2';a.fillRect(0,86,W,84);a.fillStyle='#16335a';a.fillRect(0,98,W,60);
 a.font='bold 46px Georgia, serif';a.textAlign='center';a.textBaseline='middle';a.fillStyle='#f4efe2';for(const x of[170,682])a.fillText('ZERCONDA',x,129);
 a.font='bold 26px system-ui';a.fillStyle='#ffd27a';for(const x of[426,938])a.fillText('★ ★ ★',x,129);
 a.fillStyle='rgba(0,0,0,.18)';for(let y=46;y<214;y+=14)a.fillRect(0,y,W,2);
 const r=rng(31);for(let i=0;i<260;i++){a.fillStyle='rgba(255,255,255,.08)';a.fillRect(r()*W,r()*H,1+r()*30,1);}
 canTex=new THREE.CanvasTexture(c);canTex.colorSpace=THREE.SRGBColorSpace;canTex.anisotropy=4;return canTex;
}
export function createSportsThrowGame(booth,{game='basketball',getCamera=()=>null,getCanvas=()=>null,onClose=()=>{}}={}){
 const basketball=game==='basketball';
 const world=new THREE.Group();world.name=(basketball?'Hoop Shot':'Baseball Knockdown')+' · playable 3D game';booth.add(world);
 const eye=new THREE.Vector3(0,basketball?2.1:2.15,basketball?5.9:6.2),look=new THREE.Vector3(0,basketball?2.85:2.0,basketball?-2:1);
 const fwd=look.clone().sub(eye).normalize(),right=new THREE.Vector3().crossVectors(fwd,new THREE.Vector3(0,1,0)).normalize(),up=new THREE.Vector3().crossVectors(right,fwd);
 const hand=eye.clone().addScaledVector(right,.42).addScaledVector(up,-.4).addScaledVector(fwd,1.15);
 const RB=basketball?.145:.047;
 let ballMat=basketball?(()=>{const t=basketballTextures();return new THREE.MeshStandardMaterial({map:t.map,bumpMap:t.bump,bumpScale:.6,roughness:.72})})():new THREE.MeshStandardMaterial({map:baseballTexture(),roughness:.62});
 let ballGeo=new THREE.SphereGeometry(RB,28,20);
 const handBall=new THREE.Mesh(ballGeo,ballMat);handBall.position.copy(hand);handBall.visible=false;world.add(handBall);
 // Real scanned baseball (Poly Haven baseball_01, CC0) once it has loaded.
 if(!basketball)new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./assets/ph-baseball-01-v1.glb',import.meta.url).href).then(gl=>{let m=null;gl.scene.traverse(o=>{if(o.isMesh&&!m)m=o});if(!m)return;m.updateWorldMatrix(true,false);const g=m.geometry.clone().applyMatrix4(m.matrixWorld);g.computeBoundingSphere();const bs=g.boundingSphere;g.translate(-bs.center.x,-bs.center.y,-bs.center.z);g.scale(RB/bs.radius,RB/bs.radius,RB/bs.radius);ballGeo=g;ballMat=m.material;handBall.geometry=g;handBall.material=ballMat;}).catch(()=>{});
 // Trajectory guide: shows only the start of the arc so the throw still takes skill.
 const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.012,8,6),new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.75,depthWrite:false}),9);dots.visible=false;dots.frustumCulled=false;world.add(dots);
 // ---------- Basketball course ----------
 const hoops=[-2.85,0,2.85].map(x=>({x,y:3.07,z:-1.99,R:.36,tube:.036,points:x===0?2:3}));
 const BOARD_Z=-2.675,floorY=z=>1.875-(z-.2)*.05;
 // ---------- Knockdown cans ----------
 const cans=[],PED_Y=1.815,PED_R=1.12,CAN_R=.175,CAN_H=.34,pyramids=[-3.65,0,3.65];
 if(!basketball){
  const body=new THREE.CylinderGeometry(CAN_R,CAN_R,CAN_H,28,1,true),cap=new THREE.CylinderGeometry(CAN_R*.96,CAN_R*.96,.012,28),rim=new THREE.TorusGeometry(CAN_R*.97,.011,6,28);
  const label=new THREE.MeshStandardMaterial({map:canLabelTexture(),metalness:.45,roughness:.38}),lid=new THREE.MeshStandardMaterial({color:0xc9d0d4,metalness:.75,roughness:.28,emissive:0x4a555c,emissiveIntensity:.15});
  pyramids.forEach((px,pi)=>{for(let row=0;row<4;row++)for(let col=0;col<4-row;col++){const g=new THREE.Group();g.add(new THREE.Mesh(body,label));for(const s of[-1,1]){const c1=new THREE.Mesh(cap,lid);c1.position.y=s*CAN_H/2;g.add(c1);const r1=new THREE.Mesh(rim,lid);r1.rotation.x=Math.PI/2;r1.position.y=s*(CAN_H/2-.004);g.add(r1);}g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});world.add(g);cans.push({g,pyr:pi,row,col,rest:new THREE.Vector3(px+(col-(3-row)/2)*.38,PED_Y+CAN_H/2+row*(CAN_H+.004),1.02),p:new THREE.Vector3(),v:new THREE.Vector3(),w:new THREE.Vector3(),awake:false,down:false,supports:[]});}});
  for(const c of cans)if(c.row>0)c.supports=cans.filter(o=>o.pyr===c.pyr&&o.row===c.row-1&&(o.col===c.col||o.col===c.col+1));
 }
 // ---------- HUD ----------
 const panel=document.createElement('section');panel.id=(basketball?'hoop-shot':'baseball-knockdown')+'-3d-controls';panel.style.cssText='display:none;position:fixed;left:12px;bottom:84px;z-index:19000;width:min(330px,calc(100vw - 48px));padding:14px 16px;border-radius:12px;background:#14283aee;color:#fff1ce;border:1px solid #d6a442;font:15px system-ui;box-sizing:border-box';
 panel.innerHTML=`<strong style="font-size:17px">${basketball?'Hoop Shot':'Baseball Knockdown'}</strong><div data-score style="margin:6px 0 4px;font-size:16px"></div><div data-status style="min-height:20px;color:#ffd98a"></div><div style="margin:8px 0 4px;font-size:12px;opacity:.85">POWER</div><div data-meter style="position:relative;height:16px;border-radius:8px;background:#0b1620;overflow:hidden;border:1px solid #6c7d86"><div data-zone style="position:absolute;top:0;bottom:0;background:#36b46a"></div><div data-fill style="position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#f6d36b,#f08a3c);opacity:.85"></div><div data-needle style="position:absolute;top:-2px;bottom:-2px;width:3px;left:0;background:#fff"></div></div><p style="margin:8px 0;font-size:13px;line-height:1.35;opacity:.9">${basketball?'Point at a hoop. Hold to charge, release in the green. Middle hoop 2, side hoops 3. Three in a row doubles points.':'Point at a can pyramid. Hold to charge, release in the green. Knock cans off the stands. Clear a stand for a bonus.'}</p><button data-replay>Play again</button> <button data-close>Leave game</button>`;
 document.body.append(panel);for(const b of panel.querySelectorAll('button'))b.style.cssText='min-height:44px;padding:10px 16px;border:0;border-radius:8px;background:#e5d0a1;color:#16313b;font:600 15px system-ui;cursor:pointer';
 for(const ev of['pointerdown','pointerup','pointermove','click','keydown','keyup','wheel'])panel.addEventListener(ev,e=>e.stopPropagation());
 const $=s=>panel.querySelector(s),zoneEl=$('[data-zone]'),fillEl=$('[data-fill]'),needleEl=$('[data-needle]');
 const bestKey='zerconda-'+game+'-3d-best';let best=0;try{best=Number(localStorage.getItem(bestKey))||0}catch{}
 // ---------- State ----------
 let playing=false,score=0,thrown=0,made=0,streak=0,timeLeft=45,started=false,finished=false,charging=false,charge=0,power=0,sweet=.72,reload=0,settle=0,statusTimer=0,cursorWas='';
 const balls=[],aim=new THREE.Vector2(0,.05),BALLS_KNOCK=9,ZONE=basketball?.055:.075;
 const setStatus=(t,s=2.2)=>{$('[data-status]').textContent=t;statusTimer=s;};
 function sync(){const s=basketball?`Score ${score} · ${Math.ceil(timeLeft)}s · Made ${made}/${thrown}${streak>=3?' · HOT x2':''} · Best ${best}`:`Score ${score} · Balls ${BALLS_KNOCK-thrown}/${BALLS_KNOCK} · Cans ${cans.filter(c=>c.down).length}/30 · Best ${best}`;$('[data-score]').textContent=s;zoneEl.style.left=((sweet-ZONE)*100)+'%';zoneEl.style.width=(ZONE*200)+'%';fillEl.style.width=(power*100)+'%';needleEl.style.left=`calc(${power*100}% - 1px)`;}
 function newSweet(){sweet=basketball?.58+Math.random()*.26:.6+Math.random()*.25;}
 function placeCans(){for(const c of cans){c.p.copy(c.rest);c.v.set(0,0,0);c.w.set(0,0,0);c.awake=false;c.down=false;c.g.position.copy(c.p);c.g.quaternion.identity();}}
 function clearBalls(){for(const b of balls)b.mesh.removeFromParent();balls.length=0;}
 function reset(){score=thrown=made=streak=0;timeLeft=45;started=false;finished=false;charging=false;power=0;reload=0;settle=0;clearBalls();placeCans();newSweet();setStatus(basketball?'45 seconds on the clock once you shoot.':'Nine baseballs. Good luck!',3);handBall.visible=true;sync();}
 function prize(){if(basketball)return score>=40?'Grand prize · giant teddy bear':score>=24?'Big prize · plush dog':score>=12?'Prize · small dino':'No prize this time';const all=pyramids.every((_,i)=>cans.filter(c=>c.pyr===i).every(c=>c.down));return all?'Grand prize · giant teddy bear':score>=200?'Big prize · plush shark':score>=100?'Prize · plush dino':'No prize this time';}
 function finish(){if(finished)return;finished=true;charging=false;handBall.visible=false;dots.visible=false;if(score>best){best=score;try{localStorage.setItem(bestKey,String(best))}catch{}}setStatus(`Final ${score}. ${prize()}.`,1e9);sync();}
 // ---------- Aiming ----------
 const ray=new THREE.Raycaster(),tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
 function aimPoint(){const camera=getCamera();if(!camera)return null;ray.setFromCamera(aim,camera);const o=world.worldToLocal(ray.ray.origin.clone()),d=world.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(o).normalize();const pz=basketball?-1.99:1.02;if(d.z>-1e-3)return null;const t=(pz-o.z)/d.z;const p=o.addScaledVector(d,t);p.y=Math.max(p.y,basketball?2:1.9);return p;}
 function flightTime(target){const d=target.clone().sub(hand),dist=Math.hypot(d.x,d.z);if(!basketball)return dist/15+.03;const apex=Math.min(4.58,Math.max(target.y+1.35,4.5)),vy=Math.sqrt(2*G*Math.max(.3,apex-hand.y)),disc=vy*vy-2*G*d.y;return disc>0?(vy+Math.sqrt(disc))/G:.62+dist*.05;}
 function launchVelocity(target,f=1){const d=target.clone().sub(hand),T=flightTime(target);const v=new THREE.Vector3(d.x/T,d.y/T+.5*G*T,d.z/T);return v.multiplyScalar(f);}
 function updateGuide(){const p=playing&&!finished?aimPoint():null;if(!p){dots.visible=false;return;}const v=launchVelocity(p),T=flightTime(p)*.32,m=new THREE.Matrix4();for(let i=0;i<9;i++){const t=T*(.35+i/8*.95);m.makeTranslation(hand.x+v.x*t,hand.y+v.y*t-.5*G*t*t,hand.z+v.z*t);dots.setMatrixAt(i,m);}dots.instanceMatrix.needsUpdate=true;dots.visible=true;}
 function throwBall(){if(!playing||finished)return;if(basketball&&(balls.length>=4||reload>0))return;if(!basketball&&(thrown>=BALLS_KNOCK||reload>0))return;const target=aimPoint();if(!target){setStatus('Point at the targets.');return;}
  let q=power-sweet;const inZone=Math.abs(q)<=ZONE;if(inZone)q*=.15;const f=1+q*.36;const v=launchVelocity(target,f);v.x+=(Math.random()-.5)*(inZone?.03:.12);
  const mesh=new THREE.Mesh(ballGeo,ballMat);mesh.castShadow=true;mesh.position.copy(hand);world.add(mesh);
  balls.push({mesh,p:hand.clone(),v,spin:new THREE.Vector3().copy(right).multiplyScalar(basketball?-9:-25),age:0,scored:false,touched:false,rested:0});
  thrown++;started=true;reload=basketball?.45:.6;handBall.visible=false;
  setStatus(inZone?'Perfect release!':q>0?'Too strong':'Too soft',1.2);newSweet();sync();}
 // ---------- Physics ----------
 function bounceSphereOnPoint(b,P,rad,e){const d=b.p.clone().sub(P),dist=d.length(),min=RB+rad;if(dist>=min||dist<1e-6)return false;const n=d.divideScalar(dist);b.p.copy(P).addScaledVector(n,min);const vn=b.v.dot(n);if(vn<0){b.v.addScaledVector(n,-(1+e)*vn);b.v.multiplyScalar(.97);}return true;}
 function stepBasketball(b,h){
  const prevY=b.p.y;b.v.y-=G*h;b.p.addScaledVector(b.v,h);b.age+=h;
  for(const hp of hoops){ // rim
   const dx=b.p.x-hp.x,dz=b.p.z-hp.z,hd=Math.hypot(dx,dz);if(Math.abs(b.p.y-hp.y)<RB+hp.tube+.05&&Math.abs(hd-hp.R)<RB+hp.tube+.05){const P=tmp.set(hp.x+(hd>1e-5?dx/hd:1)*hp.R,hp.y,hp.z+(hd>1e-5?dz/hd:0)*hp.R);if(bounceSphereOnPoint(b,P,hp.tube,.55))b.touched=true;}
   // net slows the ball as it drops through
   if(hd<hp.R&&b.p.y<hp.y&&b.p.y>hp.y-.6){b.v.multiplyScalar(Math.pow(.08,h));b.v.y=Math.min(b.v.y,-.6);const k=(hp.R*.8-RB*.4);if(hd>k){b.p.x=hp.x+dx/hd*k;b.p.z=hp.z+dz/hd*k;}}
   if(!b.scored&&prevY>=hp.y&&b.p.y<hp.y&&hd<hp.R-RB*.35&&b.v.y<0){b.scored=true;made++;streak++;const pts=hp.points*(streak>=3?2:1);score+=pts;setStatus(`${b.touched?'Rattled in':'Swish'}! +${pts}${streak===3?' · Hot hand, points doubled!':''}`);sync();}
   // backboard
   if(Math.abs(b.p.x-hp.x)<1.085&&b.p.y>2.76-RB&&b.p.y<4.2+RB&&b.p.z-RB<BOARD_Z&&b.v.z<0){b.p.z=BOARD_Z+RB;b.v.z=-b.v.z*.62;b.v.x*=.9;b.touched=true;}
  }
  if(b.p.z-RB<-2.72){b.p.z=-2.72+RB;b.v.z=Math.abs(b.v.z)*.4;}
  if(b.p.y+RB>4.7){b.p.y=4.7-RB;b.v.y=-Math.abs(b.v.y)*.4;}
  if(b.p.z<3.2){for(const wx of[-4.3,-1.425,1.425,4.3]){const top=1.9+(3.2-b.p.z)/6.4*2.4;if(b.p.y<top&&Math.abs(b.p.x-wx)<RB){b.p.x=wx+Math.sign(b.p.x-wx||1)*RB;b.v.x=-b.v.x*.25;b.v.z*=.85;}}}
  if(Math.abs(b.p.x)<4.3&&b.p.z>-2.75&&b.p.z<3.15){const fy=floorY(b.p.z)+RB;if(b.p.y<fy){b.p.y=fy;if(b.v.y<0)b.v.y=-b.v.y*.5;b.v.x*=Math.pow(.4,h);b.v.z+=G*.05*h*8;b.v.z*=Math.pow(.6,h);if(Math.abs(b.v.y)<.3)b.v.y=0;b.rested+=h;}}
  else if(b.p.y-RB<.32){b.p.y=.32+RB;b.v.y=Math.abs(b.v.y)*.5;b.v.multiplyScalar(.9);}
 }
 function canExtent(c){const ax=tmp2.set(0,1,0).applyQuaternion(c.g.quaternion);const ay=Math.abs(ax.y);return ay*CAN_H/2+Math.sqrt(Math.max(0,1-ay*ay))*CAN_R;}
 function surfaceAt(x,z){let y=.32;if(Math.abs(x)<6.3&&z>.35&&z<1.55)y=1.545;for(const px of pyramids)if(Math.hypot(x-px,z-1.02)<PED_R)y=PED_Y;if(Math.abs(x)<6.5&&z>2.55&&z<4.35)y=1.61;return y;}
 function wake(c,push){if(c.awake)return;c.awake=true;if(push)c.v.add(push);}
 function stepCans(h){
  for(const c of cans){if(c.awake||c.row===0)continue;const gone=c.supports.filter(s=>s.awake&&s.p.distanceTo(s.rest)>.05);if(gone.length){const dir=gone.length===2?new THREE.Vector3((Math.random()-.5)*.3,0,.2):gone[0].rest.clone().sub(c.rest).setY(0).normalize().multiplyScalar(.6);wake(c,dir);c.w.set(dir.z,0,-dir.x).multiplyScalar(3);}}
  for(const c of cans){if(!c.awake)continue;c.v.y-=G*h;c.p.addScaledVector(c.v,h);const wl=c.w.length();if(wl>1e-4)c.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(tmp.copy(c.w).divideScalar(wl),wl*h));
   const ext=canExtent(c),sy=surfaceAt(c.p.x,c.p.z);if(c.p.y-ext<sy&&c.p.y-ext>sy-.25){c.p.y=sy+ext;if(c.v.y<0)c.v.y=-c.v.y*.22;c.v.x*=Math.pow(.25,h);c.v.z*=Math.pow(.25,h);c.w.multiplyScalar(Math.pow(.2,h));
    // lying cans settle on their side, upright ones stay upright
    const ax=tmp2.set(0,1,0).applyQuaternion(c.g.quaternion);if(Math.abs(ax.y)<.7){const target=new THREE.Vector3(ax.x,0,ax.z).normalize();c.g.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(ax,target).slerp(new THREE.Quaternion(),1-Math.min(1,h*6)));}}
   if(c.p.y<.32+CAN_R){c.p.y=.32+CAN_R;c.v.y=Math.abs(c.v.y)*.2;}
   if(Math.abs(c.p.x)>6.15){c.p.x=Math.sign(c.p.x)*6.15;c.v.x*=-.3;}if(c.p.z<-4){c.p.z=-4;c.v.z*=-.3;}
   if(c.p.z+CAN_R>2.55&&c.p.y<1.61){c.p.z=2.55-CAN_R;c.v.z=-Math.abs(c.v.z)*.3;}
   c.g.position.copy(c.p);
   if(!c.down&&(c.p.y<PED_Y-.05||Math.hypot(c.p.x-pyramids[c.pyr],c.p.z-1.02)>PED_R+.02)){c.down=true;score+=10;const left=cans.filter(o=>o.pyr===c.pyr&&!o.down).length;if(!left){score+=50;setStatus('Stand cleared! +50 bonus');}sync();}}
  // can against can
  for(let i=0;i<cans.length;i++){const a=cans[i];for(let j=i+1;j<cans.length;j++){const b=cans[j];if(!a.awake&&!b.awake)continue;if(a.pyr!==b.pyr&&Math.abs(a.p.x-b.p.x)>1)continue;const d=b.p.clone().sub(a.p),dist=d.length(),min=CAN_R*2*.98;if(dist>=min||dist<1e-6)continue;const n=d.divideScalar(dist),rel=b.v.clone().sub(a.v).dot(n);
   if(!a.awake||!b.awake){const still=a.awake?b:a,mover=a.awake?a:b;const sp=mover.v.length();if(sp>.5){wake(still,n.clone().multiplyScalar((still===b?1:-1)*sp*.55));still.w.set(n.z,0,-n.x).multiplyScalar(sp*2*(still===b?1:-1));mover.v.multiplyScalar(.6);}else{mover.p.addScaledVector(n,(still===b?-1:1)*(min-dist));mover.v.multiplyScalar(.5);}continue;}
   const push=(min-dist)/2;a.p.addScaledVector(n,-push);b.p.addScaledVector(n,push);if(rel<0){const j2=-(1+.3)*rel/2;a.v.addScaledVector(n,-j2);b.v.addScaledVector(n,j2);}}}
 }
 function stepBaseball(b,h){b.v.y-=G*h;b.p.addScaledVector(b.v,h);b.age+=h;
  for(const c of cans){const dx=b.p.x-c.p.x,dz=b.p.z-c.p.z,dy=b.p.y-c.p.y;let hit=false,n;if(!c.awake){if(Math.hypot(dx,dz)<CAN_R+RB&&Math.abs(dy)<CAN_H/2+RB){hit=true;n=new THREE.Vector3(dx,Math.abs(dy)>CAN_H/2?dy:0,dz).normalize();}}else{const d=Math.hypot(dx,dy,dz);if(d<CAN_R+RB){hit=true;n=new THREE.Vector3(dx,dy,dz).normalize();}}
   if(!hit)continue;const rel=b.v.clone().sub(c.v).dot(n);if(rel>=0)continue;const mb=.145,mc=.11,j=-(1+.45)*rel/(1/mb+1/mc);const was=c.awake;c.awake=true;b.v.addScaledVector(n,j/mb);c.v.addScaledVector(n,-j/mc);c.v.y+=Math.abs(j/mc)*.15;const tv=c.v.clone().setY(0);c.w.set(tv.z,0,-tv.x).multiplyScalar(4+Math.random()*3);c.w.y=(Math.random()-.5)*6;b.p.addScaledVector(n,.01);if(!was)b.touched=true;}
  const sy=surfaceAt(b.p.x,b.p.z);if(b.p.y-RB<sy&&b.p.y-RB>sy-.3){b.p.y=sy+RB;if(b.v.y<0)b.v.y=-b.v.y*.45;b.v.x*=Math.pow(.3,h);b.v.z*=Math.pow(.3,h);b.rested+=h;}
  if(b.p.y-RB<.32){b.p.y=.32+RB;b.v.y=Math.abs(b.v.y)*.45;}
  if(b.p.z-RB<-4.05){b.p.z=-4.05+RB;b.v.z=Math.abs(b.v.z)*.35;}if(Math.abs(b.p.x)>6.15){b.p.x=Math.sign(b.p.x)*6.15;b.v.x*=-.35;}
  if(b.p.z+RB>2.55&&b.p.y<1.61){b.p.z=2.55-RB;b.v.z=-Math.abs(b.v.z)*.3;}}
 // ---------- Input ----------
 function setAim(e){const canvas=getCanvas();if(!canvas)return;const r=canvas.getBoundingClientRect();aim.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);}
 const isCanvas=e=>e.target===getCanvas();
 function onDown(e){if(!playing||!isCanvas(e)||e.button>0)return;e.preventDefault();e.stopImmediatePropagation();setAim(e);if(finished)return;charging=true;charge=0;}
 function onMove(e){if(!playing||!isCanvas(e))return;e.stopImmediatePropagation();setAim(e);}
 function onUp(e){if(!playing||!charging)return;e.preventDefault();e.stopImmediatePropagation();charging=false;throwBall();}
 function onKey(e){if(!playing)return;if(e.code==='Escape'){close();return;}if(e.code!=='Space')return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'&&!e.repeat&&!finished){charging=true;charge=0;}else if(e.type==='keyup'&&charging){charging=false;throwBall();}}
 window.addEventListener('pointerdown',onDown,true);window.addEventListener('pointermove',onMove,true);window.addEventListener('pointerup',onUp,true);window.addEventListener('keydown',onKey,true);window.addEventListener('keyup',onKey,true);
 $('[data-replay]').onclick=reset;$('[data-close]').onclick=()=>close();
 function open(){playing=true;panel.style.display='block';const c=getCanvas();if(c){cursorWas=c.style.cursor;c.style.cursor='crosshair';}aim.set(0,.05);reset();}
 function close(){if(!playing)return;playing=false;charging=false;panel.style.display='none';handBall.visible=false;dots.visible=false;clearBalls();const c=getCanvas();if(c)c.style.cursor=cursorWas;onClose();}
 function update(dt){
  if(!playing)return;dt=Math.min(dt,.05);
  if(charging){charge+=dt;const t=(charge%1.7)/1.7;power=t<.5?t*2:2-t*2;}else power=Math.max(0,power-dt*2);
  if(reload>0){reload-=dt;if(reload<=0&&!finished&&(basketball||thrown<BALLS_KNOCK))handBall.visible=true;}
  if(basketball&&started&&!finished){timeLeft=Math.max(0,timeLeft-dt);if(timeLeft<=0)finish();}
  const n=Math.ceil(dt/(1/180));const h=dt/n;
  for(let s=0;s<n;s++){for(const b of balls)(basketball?stepBasketball:stepBaseball)(b,h);if(!basketball)stepCans(h);}
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.mesh.position.copy(b.p);const sl=b.spin.length();if(sl>0)b.mesh.rotateOnWorldAxis(tmp.copy(b.spin).divideScalar(sl),sl*dt);
   const done=basketball?(b.p.z>1.55&&b.rested>.1)||b.age>7:b.age>4||(b.rested>.8&&b.v.length()<.2);
   if(done){if(basketball&&!b.scored){streak=0;}b.mesh.removeFromParent();balls.splice(i,1);sync();}}
  if(!basketball&&!finished&&thrown>=BALLS_KNOCK&&!balls.length){settle+=dt;if(settle>1.6)finish();}
  if(!basketball&&!finished&&cans.every(c=>c.down)){score+=(BALLS_KNOCK-thrown)*20;finish();}
  if(statusTimer>0){statusTimer-=dt;if(statusTimer<=0)$('[data-status]').textContent='';}
  updateGuide();sync();
 }
 placeCans();
 return{root:world,open,close,update,cans,hoops,get active(){return playing},get state(){return{score,thrown,made,streak,timeLeft,finished,power,sweet,balls:balls.length,cansDown:cans.filter(c=>c.down).length}},
  test:{aimAt(local){const camera=getCamera();if(!camera)return;const w=world.localToWorld(local.clone()).project(camera);aim.set(w.x,w.y);},throwWith(p){power=p;throwBall();},sweet:()=>sweet},
  updateCamera(camera){if(!playing)return;camera.position.copy(world.localToWorld(eye.clone()));camera.lookAt(world.localToWorld(look.clone()));},
  dispose(){close();for(const[ev,f]of[['pointerdown',onDown],['pointermove',onMove],['pointerup',onUp],['keydown',onKey],['keyup',onKey]])window.removeEventListener(ev,f,true);panel.remove();world.removeFromParent();}};
}
