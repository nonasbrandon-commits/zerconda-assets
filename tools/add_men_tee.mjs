// Men's T-shirt cut from the body itself (the skin the shirt covers, zone bit 8)
// so it has exactly the body's shape and moves exactly like it: no flared sides,
// no notches at the armpits. The cotton texture is carried over from the old tee.
// Usage: node add_men_tee.mjs in.glb out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {prune} from '@gltf-transform/functions';
import {mat4,vec3} from 'gl-matrix';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [IN,OUT,TEX]=process.argv.slice(2);const d=await io.read(IN);

const bodyNd=d.getRoot().listNodes().find(n=>n.getMesh()?.getName()==='base');const sk=bodyNd.getSkin();const joints=sk.listJoints();
const J=n=>joints.findIndex(j=>j.getName()===n);const bm=bodyNd.getMesh();const pr=bm.listPrimitives()[0];
const POS=pr.getAttribute('POSITION'),NOR=pr.getAttribute('NORMAL'),JO=pr.getAttribute('JOINTS_0'),WE=pr.getAttribute('WEIGHTS_0'),UV=pr.getAttribute('TEXCOORD_0');
const N=POS.getCount();const e=[],f=[];
const ibm=[];sk.getInverseBindMatrices().getElement(J('Bip01_Head'),ibm);const M=mat4.multiply(mat4.create(),joints[J('Bip01_Head')].getWorldMatrix(),ibm);
const footJ=new Set(['Bip01_L_Foot','Bip01_R_Foot','ball_l','ball_r'].map(J));
const armJ=new Set(joints.map((j,i)=>/UpperArm|Forearm|Hand|index|middle|pinky|ring|thumb/.test(j.getName())?i:-1).filter(i=>i>=0));
const sel=new Uint8Array(N),cov=new Float32Array(N),Y=new Float32Array(N),P=[];
const ZO=pr.getAttribute('_CCZONE');const inZ=new Uint8Array(N);for(let i=0;i<N;i++){ZO.getElement(i,e);inZ[i]=(e[0]&8)?1:0;}
const idx0=pr.getIndices().getArray();
for(let t=0;t<idx0.length;t+=3){const a=idx0[t],b=idx0[t+1],c=idx0[t+2];if(inZ[a]||inZ[b]||inZ[c]){sel[a]=sel[b]=sel[c]=1;}}
for(let i=0;i<N;i++){POS.getElement(i,e);const w=vec3.transformMat4(vec3.create(),e,M);P.push([...e]);Y[i]=w[1];}
// a straight hem: the lowest torso line of the zone, cut by height instead of by triangle
const ys=[];for(let i=0;i<N;i++)if(inZ[i]){JO.getElement(i,e);WE.getElement(i,f);let arm=0;for(let c=0;c<4;c++)if(armJ.has(e[c]))arm+=f[c];if(arm<.05)ys.push(Y[i]);}
ys.sort((x,y)=>x-y);const hemY=ys[Math.floor(ys.length*.03)]+.012;console.log('tee hem',hemY.toFixed(3));
for(let i=0;i<N;i++){JO.getElement(i,e);WE.getElement(i,f);let arm=0;for(let c=0;c<4;c++)if(armJ.has(e[c]))arm+=f[c];
 const torsoLow=arm<.05&&Y[i]<hemY+.06;cov[i]=torsoLow?Y[i]-hemY:(inZ[i]?.02:-.02);if(torsoLow&&Y[i]>hemY-.03)sel[i]=1;}
// a smooth crew neckline: per direction round the neck, the top of the zone, smoothed
const WX=[],WZ=[];for(let i=0;i<N;i++){POS.getElement(i,e);const w=vec3.transformMat4(vec3.create(),e,M);WX[i]=w[0];WZ[i]=w[2];}
let nz=0,nc=0,topAll=-1;for(let i=0;i<N;i++)if(inZ[i]&&Math.abs(WX[i])<.05&&Y[i]>topAll)topAll=Y[i];
for(let i=0;i<N;i++)if(inZ[i]&&Math.abs(WX[i])<.06&&Y[i]>topAll-.08){nz+=WZ[i];nc++;}nz/=nc;
const NB=32,line=new Array(NB).fill(-1),R=.11,ang=i=>{const a=Math.atan2(WX[i],WZ[i]-nz);return ((Math.round(a/(2*Math.PI)*NB))%NB+NB)%NB;};
for(let i=0;i<N;i++){const r=Math.hypot(WX[i],WZ[i]-nz);if(inZ[i]&&r<R&&Y[i]>topAll-.12){const b=ang(i);line[b]=Math.max(line[b],Y[i]);}}
for(let b=0;b<NB;b++)if(line[b]<0)line[b]=topAll;
for(let it=0;it<4;it++){const c=line.slice();for(let b=0;b<NB;b++)line[b]=(c[(b+NB-1)%NB]+2*c[b]+c[(b+1)%NB])/4;}
const zarr=ZO.getArray();let freed=0;
console.log('neckline',Math.min(...line).toFixed(3),Math.max(...line).toFixed(3));
for(let i=0;i<N;i++){const r=Math.hypot(WX[i],WZ[i]-nz);if(r<R+.02&&Y[i]>topAll-.15&&Y[i]<topAll+.05){JO.getElement(i,e);WE.getElement(i,f);let arm=0;for(let c=0;c<4;c++)if(armJ.has(e[c]))arm+=f[c];if(arm>.05)continue;
 const cv=line[ang(i)]-.004-Y[i];
 // skin above the new neckline stays visible (the body is only hidden under the shirt)
 if(cv<.006&&(zarr[i]&8)){zarr[i]&=~8;inZ[i]=0;freed++;}
 cov[i]=Math.min(inZ[i]||cv>0?.02:-.02,cv);if(cv>-.03)sel[i]=1;}}
ZO.setArray(zarr);console.log('neck skin freed',freed);
const buf=d.getRoot().listBuffers()[0];const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const idx=pr.getIndices().getArray();const names=bm.getExtras().targetNames;
const map=new Int32Array(N).fill(-1);const I=[];let n=0;
for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],c=idx[t+2];if(sel[a]&&sel[b]&&sel[c]&&(inZ[a]||inZ[b]||inZ[c]||cov[a]>0||cov[b]>0||cov[c]>0)&&Math.max(cov[a],cov[b],cov[c])>-.019){for(const v of [a,b,c])if(map[v]<0)map[v]=n++;I.push(map[a],map[b],map[c]);}}
const src=new Int32Array(n);for(let v=0;v<N;v++)if(map[v]>=0)src[map[v]]=v;
const Pn=new Float32Array(n*3),Nn=new Float32Array(n*3),Jn=new Uint16Array(n*4),Wn=new Float32Array(n*4),Un=new Float32Array(n*2),C=new Float32Array(n*4);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
for(let k=0;k<n;k++){const v=src[k];const y=Y[v];
 // close fitting cotton: 9 mm over the chest and back, a little easier at the hem
 const off=.009+.006*sm(1.2,1.0,y);
 NOR.getElement(v,e);const l=Math.hypot(e[0],e[1],e[2])||1;for(let c=0;c<3;c++){Nn[k*3+c]=e[c]/l;Pn[k*3+c]=P[v][c]+off*e[c]/l;}
 JO.getElement(v,e);WE.getElement(v,f);const s=f[0]+f[1]+f[2]+f[3]||1;for(let c=0;c<4;c++){Jn[k*4+c]=e[c];Wn[k*4+c]=f[c]/s;}UV.getElement(v,e);Un[k*2]=e[0];Un[k*2+1]=e[1];
 const cv=cov[v];let shade=1;
 C[k*4]=C[k*4+1]=C[k*4+2]=shade;C[k*4+3]=Math.min(1,Math.max(0,.5+cv/.006));}
// --- carry the original jeans texture (pockets, seams, fades) over by projecting
// each triangle onto the old jeans' UV island it lies over
const oldNode=d.getRoot().listNodes().find(x=>x.getName()===(process.env.TARGET||'option742_top_tee'));
const op=oldNode.getMesh().listPrimitives()[0];if(oldNode.getSkin()!==sk)console.log('warn: old jeans skin differs');
const oP=op.getAttribute('POSITION'),oU=op.getAttribute('TEXCOORD_0'),oI=op.getIndices().getArray();const oldTex=op.getMaterial().getBaseColorTexture();
const OP=[],OU=[];for(let i=0;i<oP.getCount();i++){oP.getElement(i,e);OP.push([e[0],e[1],e[2]]);oU.getElement(i,e);OU.push([e[0],e[1]]);}
// UV islands (connected by shared vertices in index; vertices are split at UV seams)
const par=OP.map((_,i)=>i);const fd=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
for(let t=0;t<oI.length;t+=3){const a=fd(oI[t]),b=fd(oI[t+1]),c=fd(oI[t+2]);par[b]=a;par[fd(c)]=a;}
const triIsl=[];for(let t=0;t<oI.length;t+=3)triIsl.push(fd(oI[t]));
console.log('old jeans islands',new Set(triIsl).size);
function closest(p,a,b,c){ // closest point on triangle, returns [dist2,u,v,w]
 const ab=vec3.sub([],b,a),ac=vec3.sub([],c,a),ap=vec3.sub([],p,a);const d1=vec3.dot(ab,ap),d2=vec3.dot(ac,ap);if(d1<=0&&d2<=0)return [vec3.sqrDist(p,a),1,0,0];
 const bp=vec3.sub([],p,b),d3=vec3.dot(ab,bp),d4=vec3.dot(ac,bp);if(d3>=0&&d4<=d3)return [vec3.sqrDist(p,b),0,1,0];
 const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);return [vec3.sqrDist(p,vec3.scaleAndAdd([],a,ab,v)),1-v,v,0];}
 const cp=vec3.sub([],p,c),d5=vec3.dot(ab,cp),d6=vec3.dot(ac,cp);if(d6>=0&&d5<=d6)return [vec3.sqrDist(p,c),0,0,1];
 const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);return [vec3.sqrDist(p,vec3.scaleAndAdd([],a,ac,w)),1-w,0,w];}
 const va=d3*d6-d5*d4;if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));return [vec3.sqrDist(p,vec3.lerp([],b,c,w)),0,1-w,w];}
 const den=1/(va+vb+vc),v=vb*den,w=vc*den;return [vec3.sqrDist(p,vec3.scaleAndAdd([],vec3.scaleAndAdd([],a,ab,v),ac,w)),1-v-w,v,w];}
function proj(p,isl){let best=[1e9];for(let t=0,k=0;t<oI.length;t+=3,k++){if(isl!==undefined&&triIsl[k]!==isl)continue;const r=closest(p,OP[oI[t]],OP[oI[t+1]],OP[oI[t+2]]);if(r[0]<best[0])best=[...r,k];}return best;}
// assign each new triangle an island, then give each (vertex,island) its own UV
const key2=new Map();const nP=[],nN=[],nJ=[],nW=[],nC=[],nU=[],nSrc=[],I2=[];
for(let t=0;t<I.length;t+=3){const cen=[0,1,2].map(c=>(Pn[I[t]*3+c]+Pn[I[t+1]*3+c]+Pn[I[t+2]*3+c])/3);const isl=triIsl[proj(cen)[4]];
 for(let q=0;q<3;q++){const k=I[t+q],kk=k+':'+isl;let ni=key2.get(kk);if(ni===undefined){ni=nSrc.length;key2.set(kk,ni);nSrc.push(src[k]);
  const p=[Pn[k*3],Pn[k*3+1],Pn[k*3+2]];const r=proj(p,isl);const k3=r[4]*3;const u=OU[oI[k3]],v=OU[oI[k3+1]],w=OU[oI[k3+2]];
  nU.push(u[0]*r[1]+v[0]*r[2]+w[0]*r[3],u[1]*r[1]+v[1]*r[2]+w[1]*r[3]);nP.push(...p);nN.push(Nn[k*3],Nn[k*3+1],Nn[k*3+2]);for(let c=0;c<4;c++){nJ.push(Jn[k*4+c]);nW.push(Wn[k*4+c]);nC.push(C[k*4+c]);}}
  I2.push(ni);}}
console.log('jeans verts after island split',nSrc.length);
const tex=oldTex;
const mat=d.createMaterial(op.getMaterial().getName()).setBaseColorTexture(tex).setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.9).setMetallicFactor(0).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.5);
const n2=nSrc.length;const p=d.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(nP))).setAttribute('NORMAL',acc('VEC3',new Float32Array(nN))).setAttribute('JOINTS_0',acc('VEC4',new Uint16Array(nJ))).setAttribute('WEIGHTS_0',acc('VEC4',new Float32Array(nW))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(nU))).setAttribute('COLOR_0',acc('VEC4',new Float32Array(nC))).setIndices(acc('SCALAR',new Uint32Array(I2))).setMaterial(mat);
for(const [ti,tg] of pr.listTargets().entries()){const tp=tg.getAttribute('POSITION');const D=new Float32Array(n2*3);for(let k=0;k<n2;k++){tp.getElement(nSrc[k],e);D[k*3]=e[0];D[k*3+1]=e[1];D[k*3+2]=e[2];}
 p.addTarget(d.createPrimitiveTarget(names[ti]).setAttribute('POSITION',acc('VEC3',D)));}
const mesh=d.createMesh(oldNode.getMesh().getName()).addPrimitive(p).setWeights(new Array(pr.listTargets().length).fill(0)).setExtras({targetNames:[...names]});
const node=d.getRoot().listNodes().find(x=>x.getName()===(process.env.TARGET||'option742_top_tee'));const old=node.getMesh();node.setMesh(mesh).setSkin(sk);old.dispose();
console.log('tee verts',n,'tris',I.length/3);
await d.transform(prune());await io.write(OUT,d);console.log('wrote',OUT);
