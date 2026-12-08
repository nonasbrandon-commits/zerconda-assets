// Fits "Tank Top for Female 2" by DaaGHrii (CC BY 4.0) to the women's body as the
// active top: simplify, align to the torso, keep it 4-16 mm off the skin, copy the
// body's skinning and shape morphs.  Usage: node add_tank_top.mjs in.glb tank.glb tex.jpg out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import {prune,weld,simplify} from '@gltf-transform/functions';
import {mat4,mat3,vec3} from 'gl-matrix';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [IN,TANK,TEX,OUT]=process.argv.slice(2);const d=await io.read(IN);
const NAME='zf_cloth_active_top';
const HEM=+(process.env.HEM??.905),DMIN=+(process.env.DMIN??.0045),DMAX=+(process.env.DMAX??.016);
const bodyNd=d.getRoot().listNodes().find(n=>n.getMesh()?.getName()==='base');const sk=bodyNd.getSkin();const joints=sk.listJoints();
const J=n=>joints.findIndex(j=>j.getName()===n);const bm=bodyNd.getMesh();const pr=bm.listPrimitives()[0];
const POS=pr.getAttribute('POSITION'),NOR=pr.getAttribute('NORMAL'),JO=pr.getAttribute('JOINTS_0'),WE=pr.getAttribute('WEIGHTS_0');
const N=POS.getCount();const e=[],f=[];
const ibm=[];sk.getInverseBindMatrices().getElement(J('Bip01_Head'),ibm);const M=mat4.multiply(mat4.create(),joints[J('Bip01_Head')].getWorldMatrix(),ibm);const Mi=mat4.invert(mat4.create(),M);
const Mn=mat3.normalFromMat4(mat3.create(),M),Min=mat3.normalFromMat4(mat3.create(),Mi);
const neckJ=new Set(joints.map((j,i)=>/Neck|neck/.test(j.getName())?i:-1).filter(i=>i>=0));
const upArm=new Set(joints.map((j,i)=>/UpperArm/.test(j.getName())?i:-1).filter(i=>i>=0));
const notTorso=new Set(joints.map((j,i)=>/Forearm|Hand|index|middle|pinky|ring|thumb|Head|head/.test(j.getName())?i:-1).filter(i=>i>=0));
const W=[],Nw=[],ok=[];
for(let i=0;i<N;i++){POS.getElement(i,e);W.push(vec3.transformMat4(vec3.create(),e,M));NOR.getElement(i,e);Nw.push(vec3.normalize(vec3.create(),vec3.transformMat3(vec3.create(),e,Mn)));
 JO.getElement(i,e);WE.getElement(i,f);let o=0,ua=0;for(let c=0;c<4;c++){if(notTorso.has(e[c])||(neckJ.has(e[c])&&Math.abs(W[i][0])<.045))o+=f[c];if(upArm.has(e[c]))ua+=f[c];}const ax=Math.abs(W[i][0]);
 if(o<.05&&W[i][1]>HEM-.08&&W[i][1]<1.6&&(ua<.05||(ax<.15&&W[i][1]>1.2&&Nw[i][1]>.2)))ok.push(i);}
// --- tank: simplify and read in world
const t=await io.read(TANK);await t.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.16,error:.002}));
const tn=t.getRoot().listNodes().find(n=>n.getMesh());const tp=tn.getMesh().listPrimitives()[0];const TM=tn.getWorldMatrix();
const tP=tp.getAttribute('POSITION'),tUV=tp.getAttribute('TEXCOORD_0'),tI=tp.getIndices().getArray();const n=tP.getCount();
const P=[];for(let i=0;i<n;i++){tP.getElement(i,e);const w=vec3.transformMat4(vec3.create(),e,TM);{const x=w[0];w[0]=-w[2];w[2]=x;}P.push(w);}
const bb=(A)=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of A)for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],p[c]);hi[c]=Math.max(hi[c],p[c]);}return [lo,hi];};
let [lo,hi]=bb(P);console.log('tank verts',n,'tris',tI.length/3,'bbox',lo.map(v=>v.toFixed(3)),hi.map(v=>v.toFixed(3)));
// body torso measures
const band=(y,h=.015)=>ok.filter(i=>Math.abs(W[i][1]-y)<h);
const width=(ids)=>{let a=1e9,b=-1e9,c=1e9,dd=-1e9;for(const i of ids){a=Math.min(a,W[i][0]);b=Math.max(b,W[i][0]);c=Math.min(c,W[i][2]);dd=Math.max(dd,W[i][2]);}return [a,b,c,dd];};
// strap top x of the tank (top 4% of its height)
const tH=hi[1]-lo[1];const topIds=P.filter(p=>p[1]>hi[1]-tH*.04);const cxT=(lo[0]+hi[0])/2,czT=(lo[2]+hi[2])/2;
const strapX=topIds.reduce((a,p)=>a+Math.abs(p[0]-cxT),0)/topIds.length;
// tank chest level = height of max depth
let best=-1,chestY=0;for(let k=0;k<40;k++){const y=lo[1]+tH*(.4+.5*k/40);const s=P.filter(p=>Math.abs(p[1]-y)<tH*.01);if(!s.length)continue;const [,,z0,z1]=[0,0,Math.min(...s.map(p=>p[2])),Math.max(...s.map(p=>p[2]))];if(z1-z0>best){best=z1-z0;chestY=y;}}
const chestT=(()=>{const s=P.filter(p=>Math.abs(p[1]-chestY)<tH*.01);return [Math.min(...s.map(p=>p[0])),Math.max(...s.map(p=>p[0])),Math.min(...s.map(p=>p[2])),Math.max(...s.map(p=>p[2]))];})();
// body: bust = max-depth height between 1.1 and 1.4
let bBest=-1,bustY=0;for(let y=1.1;y<1.42;y+=.005){const w=width(band(y,.006));if(w[3]-w[2]>bBest){bBest=w[3]-w[2];bustY=y;}}
const chestB=width(band(bustY,.008));
const sx=(chestB[1]-chestB[0])/(chestT[1]-chestT[0]),sz=(chestB[3]-chestB[2])/(chestT[3]-chestT[2]);
// shoulder height where the straps sit
const strapXB=strapX*sx;const sh=ok.filter(i=>Math.abs(Math.abs(W[i][0])-strapXB)<.012&&W[i][1]>bustY);const shoulderY=Math.max(...sh.map(i=>W[i][1]));
const sy=(shoulderY+.004-HEM)/tH;
const cxB=(chestB[0]+chestB[1])/2,czB=(chestB[2]+chestB[3])/2;
console.log({bustY:bustY.toFixed(3),shoulderY:shoulderY.toFixed(3),sx:sx.toFixed(3),sy:sy.toFixed(3),sz:sz.toFixed(3),strapXB:strapXB.toFixed(3)});
const strapZT=topIds.reduce((a,p)=>a+p[2],0)/topIds.length;const shTop=sh.filter(i=>W[i][1]>shoulderY-.02);const strapZB=shTop.reduce((a,i)=>a+W[i][2],0)/shTop.length;
const czT0=(chestT[2]+chestT[3])/2;const zShift=strapZB-(czB+(strapZT-czT0)*sz);console.log('strap z body',strapZB.toFixed(3),'shift',zShift.toFixed(3));
for(const p of P){const u=Math.min(1,Math.max(0,(p[1]-chestY)/(hi[1]-chestY)));p[0]=cxB+(p[0]-cxT)*sx;p[1]=HEM+(p[1]-lo[1])*sy;p[2]=czB+(p[2]-czT0)*sz+zShift*u*u*(3-2*u);}
// nearest torso vertex (grid hash)
const G=.03,grid=new Map();const key=(x,y,z)=>`${Math.floor(x/G)},${Math.floor(y/G)},${Math.floor(z/G)}`;
for(const i of ok){const k=key(...W[i]);(grid.get(k)||grid.set(k,[]).get(k)).push(i);}
const near=(p)=>{let b=-1,bd=1e9;for(let r=1;r<=3&&b<0;r++){const gx=Math.floor(p[0]/G),gy=Math.floor(p[1]/G),gz=Math.floor(p[2]/G);for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++)for(let q=-r;q<=r;q++){const L=grid.get(`${gx+a},${gy+c},${gz+q}`);if(L)for(const i of L){const w=W[i];const dd=(w[0]-p[0])**2+(w[1]-p[1])**2+(w[2]-p[2])**2;if(dd<bd){bd=dd;b=i;}}}}return b;};
// adjacency for smoothing the push
const adj=Array.from({length:n},()=>new Set());for(let k=0;k<tI.length;k+=3){const a=tI[k],b=tI[k+1],c=tI[k+2];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b);}
let D=P.map(()=>[0,0,0]);const src=new Int32Array(n);
const grp=new Map();P.forEach((p,i)=>{const k=p.map(v=>Math.round(v*2e4)).join(',');(grp.get(k)||grp.set(k,[]).get(k)).push(i);});const groups=[...grp.values()].filter(g=>g.length>1);console.log('seam groups',groups.length);
const unify=()=>{for(const g of groups){const a=[0,0,0];for(const i of g)vec3.add(a,a,D[i]);vec3.scale(a,a,1/g.length);for(const i of g)D[i]=[...a];}};
for(let it=0;it<4;it++){
 for(let i=0;i<n;i++){const p=vec3.add([],P[i],D[i]);const b=near(p);src[i]=b;if(b<0)continue;const nb=Nw[b];const dd=vec3.dot(vec3.sub([],p,W[b]),nb);const want=Math.min(DMAX,Math.max(DMIN,dd));vec3.scaleAndAdd(D[i],D[i],nb,want-dd);}
 for(let s=0;s<3;s++){const E=D.map((v,i)=>{let a=[0,0,0],c=0;for(const j of adj[i]){vec3.add(a,a,D[j]);c++;}return c?vec3.lerp([],v,vec3.scale(a,a,1/c),.5):v;});D=E;unify();}
}
// final hard pass (no smoothing) so nothing ends inside the skin
for(let pass=0;pass<3;pass++){for(let i=0;i<n;i++){const p=vec3.add([],P[i],D[i]);const b=near(p);src[i]=b;
 const gx=Math.floor(p[0]/G),gy=Math.floor(p[1]/G),gz=Math.floor(p[2]/G);
 for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)for(let q=-1;q<=1;q++){const L=grid.get(`${gx+a},${gy+c},${gz+q}`);if(!L)continue;for(const j of L){const pp=vec3.add([],P[i],D[i]);const v=vec3.sub([],pp,W[j]);if(vec3.length(v)>.02)continue;const dd=vec3.dot(v,Nw[j]);if(dd<DMIN&&dd>-.02)vec3.scaleAndAdd(D[i],D[i],Nw[j],DMIN-dd);}}}
 unify();}
let gaps=[];for(let i=0;i<n;i++){vec3.add(P[i],P[i],D[i]);const b=src[i];gaps.push(vec3.dot(vec3.sub([],P[i],W[b]),Nw[b]));}gaps.sort((a,b)=>a-b);console.log('gap q',[.01,.5,.99].map(q=>gaps[Math.floor(q*(n-1))].toFixed(4)));
if(process.env.DBG){const dd=new (await import('@gltf-transform/core')).Document();const b2=dd.createBuffer();const A=(t,a)=>dd.createAccessor().setType(t).setArray(a).setBuffer(b2);
 const pp=new Float32Array(n*3);P.forEach((p,i)=>pp.set(p,i*3));const bp=new Float32Array(ok.length*3);ok.forEach((i,k)=>bp.set(W[i],k*3));
 const pr1=dd.createPrimitive().setAttribute('POSITION',A('VEC3',pp)).setIndices(A('SCALAR',new Uint32Array(tI))).setMaterial(dd.createMaterial('t').setBaseColorFactor([.9,.2,.2,1]).setDoubleSided(true));
 const BI=[];const bidx=pr.getIndices().getArray();const okm=new Int32Array(N).fill(-1);ok.forEach((i,k)=>okm[i]=k);for(let k=0;k<bidx.length;k+=3){const a=okm[bidx[k]],b=okm[bidx[k+1]],c=okm[bidx[k+2]];if(a>=0&&b>=0&&c>=0)BI.push(a,b,c);}
 const pr2=dd.createPrimitive().setAttribute('POSITION',A('VEC3',bp)).setIndices(A('SCALAR',new Uint32Array(BI))).setMaterial(dd.createMaterial('b').setBaseColorFactor([.7,.6,.5,1]).setDoubleSided(true));
 const sc=dd.createScene();sc.addChild(dd.createNode('t').setMesh(dd.createMesh('t').addPrimitive(pr1)));sc.addChild(dd.createNode('b').setMesh(dd.createMesh('b').addPrimitive(pr2)));await new NodeIO().write(process.env.DBG,dd);}
// normals from the fitted mesh
const Nt=P.map(()=>[0,0,0]);for(let k=0;k<tI.length;k+=3){const [a,b,c]=[tI[k],tI[k+1],tI[k+2]];const nn=vec3.cross([],vec3.sub([],P[b],P[a]),vec3.sub([],P[c],P[a]));for(const v of [a,b,c])vec3.add(Nt[v],Nt[v],nn);}
const Pn=new Float32Array(n*3),Nn=new Float32Array(n*3),Jn=new Uint16Array(n*4),Wn=new Float32Array(n*4),Un=new Float32Array(n*2);
for(let i=0;i<n;i++){Pn.set(vec3.transformMat4([],P[i],Mi),i*3);Nn.set(vec3.normalize([],vec3.transformMat3([],Nt[i],Min)),i*3);
 const b=src[i];JO.getElement(b,e);WE.getElement(b,f);const s=f[0]+f[1]+f[2]+f[3]||1;for(let c=0;c<4;c++){Jn[i*4+c]=e[c];Wn[i*4+c]=f[c]/s;}tUV.getElement(i,e);Un[i*2]=e[0];Un[i*2+1]=e[1];}
const buf=d.getRoot().listBuffers()[0];const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const tex=d.createTexture('tank').setImage(fs.readFileSync(TEX)).setMimeType('image/jpeg');
const mat=d.createMaterial('MH cloth tank top').setBaseColorTexture(tex).setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.85).setMetallicFactor(0).setDoubleSided(true);
const p=d.createPrimitive().setAttribute('POSITION',acc('VEC3',Pn)).setAttribute('NORMAL',acc('VEC3',Nn)).setAttribute('JOINTS_0',acc('VEC4',Jn)).setAttribute('WEIGHTS_0',acc('VEC4',Wn)).setAttribute('TEXCOORD_0',acc('VEC2',Un)).setIndices(acc('SCALAR',new Uint32Array(tI))).setMaterial(mat);
const names=bm.getExtras().targetNames;
for(const [ti,tg] of pr.listTargets().entries()){const ta=tg.getAttribute('POSITION');const Dd=new Float32Array(n*3);for(let i=0;i<n;i++){ta.getElement(src[i],e);Dd[i*3]=e[0];Dd[i*3+1]=e[1];Dd[i*3+2]=e[2];}
 p.addTarget(d.createPrimitiveTarget(names[ti]).setAttribute('POSITION',acc('VEC3',Dd)));}
const mesh=d.createMesh(NAME).addPrimitive(p).setWeights(new Array(pr.listTargets().length).fill(0)).setExtras({targetNames:[...names],credit:'Tank Top for Female 2 by DaaGHrii, CC BY 4.0, https://sketchfab.com/3d-models/tank-top-for-female-2-a6683c6ec6b545a693085c5802b93e85'});
let node=d.getRoot().listNodes().find(x=>x.getName()===NAME);
if(node){const old=node.getMesh();node.setMesh(mesh);old.dispose();}else{node=d.createNode(NAME).setMesh(mesh).setSkin(sk);(bodyNd.getParentNode()??d.getRoot().listScenes()[0]).addChild(node);}
await d.transform(prune());await io.write(OUT,d);console.log('wrote',OUT);
