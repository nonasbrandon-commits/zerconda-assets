// Replaces the denim mini skirt with a clean one generated around the women's
// body: an A-line tube from the hips to the upper thigh, kept clear of the skin,
// skinned to pelvis/thighs, carrying the body's shape morphs, with an original
// procedural denim texture (no logos).  Usage: node add_mini_skirt.mjs in.glb out.glb denim.jpg
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {prune} from '@gltf-transform/functions';
import {mat4,vec3} from 'gl-matrix';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [IN,OUT,TEX]=process.argv.slice(2);const d=await io.read(IN);
const NAME=process.env.NAME??'zf_cloth_scsouza_mini_denin_skirt';const PENCIL=/pencil/.test(NAME);
const bodyNd=d.getRoot().listNodes().find(n=>n.getMesh()?.getName()==='base');const sk=bodyNd.getSkin();const joints=sk.listJoints();
const J=n=>joints.findIndex(j=>j.getName()===n);const bm=bodyNd.getMesh();const pr=bm.listPrimitives()[0];
const POS=pr.getAttribute('POSITION'),JO=pr.getAttribute('JOINTS_0'),WE=pr.getAttribute('WEIGHTS_0');
const N=POS.getCount();const e=[],f=[];
const ibm=[];sk.getInverseBindMatrices().getElement(J('Bip01_Head'),ibm);const M=mat4.multiply(mat4.create(),joints[J('Bip01_Head')].getWorldMatrix(),ibm);const Mi=mat4.invert(mat4.create(),M);
const jw=n=>{const m=[];sk.getInverseBindMatrices().getElement(J(n),m);const w=mat4.invert(mat4.create(),m);return [w[12],w[13],w[14]].map((v,i)=>v);};
// joint bind positions are in raw space; convert to world
const toW=p=>vec3.transformMat4(vec3.create(),p,M);
const pel=toW(jw('pelvis')),tL=toW(jw('Bip01_L_Thigh')),tR=toW(jw('Bip01_R_Thigh'));
console.log('pelvis',[...pel].map(v=>v.toFixed(3)),'thighL',[...tL].map(v=>v.toFixed(3)),'thighR',[...tR].map(v=>v.toFixed(3)));
const armJ=new Set(joints.map((j,i)=>/UpperArm|Forearm|Hand|index|middle|pinky|ring|thumb/.test(j.getName())?i:-1).filter(i=>i>=0));
const W=[],ok=new Uint8Array(N);
for(let i=0;i<N;i++){POS.getElement(i,e);W.push(toW(e));JO.getElement(i,e);WE.getElement(i,f);let arm=0;for(let c=0;c<4;c++)if(armJ.has(e[c]))arm+=f[c];ok[i]=+(arm<.01);}
const tY=(tL[1]+tR[1])/2, cx=(tL[0]+tR[0])/2;
const TOP=+(process.env.TOP??(tY+.075)), HEM=+(process.env.HEM??(tY-(PENCIL?.36:.115)));
// axis centre z from body slice at the top
let cz=0,cn=0;for(let i=0;i<N;i++)if(ok[i]&&Math.abs(W[i][1]-TOP)<.02){cz+=W[i][2];cn++;}cz/=cn;
const L=26,S=72,GAP=+(process.env.GAP??.009);
const R=[];
for(let l=0;l<L;l++){const y=TOP+(HEM-TOP)*l/(L-1);
 const pts=[];for(let i=0;i<N;i++)if(ok[i]&&Math.abs(W[i][1]-y)<.012)pts.push([W[i][0]-cx,W[i][2]-cz]);
 // convex hull (monotone chain)
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
 for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
 for(const p of pts.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
 const H=lo.slice(0,-1).concat(up.slice(0,-1));
 const row=[];for(let s=0;s<S;s++){const a=s/S*2*Math.PI,dx=Math.sin(a),dz=Math.cos(a);let best=0;
  for(let k=0;k<H.length;k++){const p=H[k],q=H[(k+1)%H.length];const ex=q[0]-p[0],ez=q[1]-p[1];const den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const t=(p[0]*ez-p[1]*ex)/den,u=(p[0]*dz-p[1]*dx)/den;if(t>0&&u>=-1e-6&&u<=1+1e-6)best=Math.max(best,t);}
  row.push(best);}
 // actual body outline (follows the small of the back) for the waistband
 const raw=new Array(S).fill(0);for(const [x,z] of pts){const a=Math.atan2(x,z);const b=((Math.round(a/(2*Math.PI)*S))%S+S)%S;raw[b]=Math.max(raw[b],Math.hypot(x,z));}
 for(let s=0;s<S;s++)if(!raw[s])raw[s]=row[s];
 const bl=Math.min(1,l/7);for(let s=0;s<S;s++){const sm=Math.max(raw[s],(raw[(s+S-1)%S]+raw[s]+raw[(s+1)%S])/3);row[s]=sm*(1-bl)+row[s]*bl;}
 R.push(row);}
// A-line: never narrower than the widest hip above it, plus a slight flare towards the hem
let peak=0;for(let l=0;l<L;l++){const m=R[l].reduce((a,b)=>a+b)/S;if(m>peak)peak=m;}
for(let l=8;l<L;l++)for(let s=0;s<S;s++)R[l][s]=Math.max(R[l][s],R[l-1][s]-(PENCIL?.004:.0015));
// smooth around
for(let it=0;it<3;it++)for(const row of R){const c=row.slice();for(let s=0;s<S;s++)row[s]=Math.max(c[s],(c[(s+S-1)%S]+2*c[s]+c[(s+1)%S])/4);}
// keep the waistband tucked under the women's shirts (tee, long sleeve)
const shirtPts=[];for(const nd of d.getRoot().listNodes()){if(!/^option742_top_(tee|long)$/.test(nd.getName()))continue;if(nd.getSkin()!==sk)console.log('warn: shirt skin differs',nd.getName());
 const sp=nd.getMesh().listPrimitives()[0].getAttribute('POSITION');for(let i=0;i<sp.getCount();i++){sp.getElement(i,e);const w=toW(e);if(w[1]>TOP-.06&&w[1]<TOP+.03)shirtPts.push(w);}}
console.log('shirt pts near waist',shirtPts.length);
const shirtR=(a,y)=>{let best=1e9;const dx=Math.sin(a),dz=Math.cos(a);for(const q of shirtPts){if(Math.abs(q[1]-y)>.012)continue;const x=q[0]-cx,z=q[2]-cz;const r=Math.hypot(x,z);if((x*dx+z*dz)/r<.995)continue;best=Math.min(best,r);}return best;};
const bodyR=R.map(r=>r.slice());
// vertices (one extra seam column for UVs)
const nV=L*(S+1);const Pw=[];const UVa=new Float32Array(nV*2);
for(let l=0;l<L;l++){const y=TOP+(HEM-TOP)*l/(L-1);for(let s=0;s<=S;s++){const a=s/S*2*Math.PI;const back=Math.max(0,1-Math.abs(a-Math.PI)/.6)*Math.max(0,1-l/4);const r=R[l][s%S]-.004*back+(GAP-.003)+.003*Math.min(1,l/7)+(PENCIL?.004*l/(L-1):.004*l/(L-1));let rr=r;if(l<6){const rs=shirtR(a,y);if(rr>rs-.004)rr=Math.max(bodyR[l][s%S]+.002,rs-.004);}Pw.push([cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr]);UVa[(l*(S+1)+s)*2]=s/S*6;UVa[(l*(S+1)+s)*2+1]=l/(L-1)*(PENCIL?2.5:1);}}
const I=[];for(let l=0;l<L-1;l++)for(let s=0;s<S;s++){const a=l*(S+1)+s,b=a+1,c=a+S+1,dd=c+1;I.push(a,c,b,b,c,dd);}
// normals in world
const Nw=Pw.map(()=>[0,0,0]);for(let t=0;t<I.length;t+=3){const [a,b,c]=[I[t],I[t+1],I[t+2]];const u=vec3.sub([],Pw[b],Pw[a]),v=vec3.sub([],Pw[c],Pw[a]);const n=vec3.cross([],u,v);for(const k of [a,b,c])vec3.add(Nw[k],Nw[k],n);}
// orient outwards
const flip=(()=>{const k=Math.floor(S/4);const n=Nw[k],p=Pw[k];return (n[0]*(p[0]-cx)+n[2]*(p[2]-cz))<0;})();
// nearest body vertex (non-arm)
const cand=[];for(let i=0;i<N;i++)if(ok[i]&&W[i][1]>HEM-.08&&W[i][1]<TOP+.08)cand.push(i);
const near=p=>{let b=-1,bd=1e9;for(const i of cand){const q=W[i];const dd=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2;if(dd<bd){bd=dd;b=i;}}return b;};
const jP=J('pelvis'),jL=J('Bip01_L_Thigh'),jR=J('Bip01_R_Thigh');const lSign=Math.sign(tL[0]-cx);
const Pn=new Float32Array(nV*3),Nn=new Float32Array(nV*3),Jn=new Uint16Array(nV*4),Wn=new Float32Array(nV*4);const src=new Int32Array(nV);
for(let k=0;k<nV;k++){const p=Pw[k];const r=vec3.transformMat4([],p,Mi);Pn.set(r,k*3);let n=Nw[k];if(flip)n=n.map(v=>-v);const nr=vec3.transformMat4([],vec3.add([],p,vec3.scale([],vec3.normalize([],n),.01)),Mi);const nn=vec3.normalize([],vec3.sub([],nr,r));Nn.set(nn,k*3);
 const b=near(p);src[k]=b;const l=Math.floor(k/(S+1));const s=Math.min(1,l/(L-1)*1.15);// 0 at waist -> 1 at hem
 const w=new Map();JO.getElement(b,e);WE.getElement(b,f);const sum=f[0]+f[1]+f[2]+f[3]||1;for(let c=0;c<4;c++)if(f[c]>0)w.set(e[c],(w.get(e[c])||0)+f[c]/sum*(1-s));
 // lower down: pelvis plus a soft left/right thigh split so the hem bridges the legs
 const side=Math.min(1,Math.max(0,.5+(p[0]-cx)*lSign/(PENCIL?.04:.09)));const th=(PENCIL?.9:.55)*s;
 w.set(jP,(w.get(jP)||0)+s*(1-th));w.set(jL,(w.get(jL)||0)+s*th*side);w.set(jR,(w.get(jR)||0)+s*th*(1-side));
 const top=[...w.entries()].sort((x,y)=>y[1]-x[1]).slice(0,4);const ts=top.reduce((a,x)=>a+x[1],0);
 top.forEach(([j,v],c)=>{Jn[k*4+c]=j;Wn[k*4+c]=v/ts;});}
if(flip)for(let t=0;t<I.length;t+=3){const x=I[t+1];I[t+1]=I[t+2];I[t+2]=x;}
// replace the old skirt mesh
const node=d.getRoot().listNodes().find(n=>n.getName()===NAME||n.getMesh()?.getName()===NAME);
const old=node.getMesh();const oldMat=old.listPrimitives()[0].getMaterial();
const buf=d.getRoot().listBuffers()[0];const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const tex=d.createTexture('denim').setImage(fs.readFileSync(TEX)).setMimeType('image/jpeg');
const mat=d.createMaterial(old.listPrimitives()[0].getMaterial().getName()).setBaseColorTexture(tex).setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.9).setMetallicFactor(0).setDoubleSided(true);
const p=d.createPrimitive().setAttribute('POSITION',acc('VEC3',Pn)).setAttribute('NORMAL',acc('VEC3',Nn)).setAttribute('JOINTS_0',acc('VEC4',Jn)).setAttribute('WEIGHTS_0',acc('VEC4',Wn)).setAttribute('TEXCOORD_0',acc('VEC2',UVa)).setIndices(acc('SCALAR',new Uint32Array(I))).setMaterial(mat);
const names=bm.getExtras().targetNames;
// shape morphs: the skirt grows with the widest part of the body in its slice
const lin=mat4.clone(M);lin[12]=lin[13]=lin[14]=0;const lini=mat4.invert(mat4.create(),lin);
const slice=[];for(let l=0;l<L;l++){const y=TOP+(HEM-TOP)*l/(L-1);const B=Array.from({length:S},()=>[]);
 for(let i=0;i<N;i++)if(ok[i]&&Math.abs(W[i][1]-y)<.014){const x=W[i][0]-cx,z=W[i][2]-cz;const a=Math.atan2(x,z);const b=((Math.round(a/(2*Math.PI)*S))%S+S)%S;B[b].push(i);}slice.push(B);}
for(const [ti,tg] of pr.listTargets().entries()){const ta=tg.getAttribute('POSITION');const dw=new Map();
 const getD=i=>{let v=dw.get(i);if(!v){ta.getElement(i,e);v=vec3.transformMat4([],[e[0],e[1],e[2]],lin);dw.set(i,v);}return v;};
 const G=[];for(let l=0;l<L;l++){const row=[];for(let s=0;s<S;s++){const a=s/S*2*Math.PI,dx=Math.sin(a),dz=Math.cos(a);let b0=0,b1=0,dy=0,cnt=0;
  for(let q=-2;q<=2;q++)for(const i of slice[l][(s+q+S)%S]){const x=W[i][0]-cx,z=W[i][2]-cz;const r=x*dx+z*dz;const dv=getD(i);const r1=(x+dv[0])*dx+(z+dv[2])*dz;if(r>b0)b0=r;if(r1>b1)b1=r1;dy+=dv[1];cnt++;}
  row.push([cnt?b1-b0:0,cnt?dy/cnt:0]);}G.push(row);}
 const D=new Float32Array(nV*3);for(let k=0;k<nV;k++){const l=Math.floor(k/(S+1)),s=k%(S+1)%S;const a=s/S*2*Math.PI;const [g,dy]=G[l][s];const w=vec3.transformMat4([],[Math.sin(a)*g,dy,Math.cos(a)*g],lini);D[k*3]=w[0];D[k*3+1]=w[1];D[k*3+2]=w[2];}
 p.addTarget(d.createPrimitiveTarget(names[ti]).setAttribute('POSITION',acc('VEC3',D)));}
const mesh=d.createMesh(NAME).addPrimitive(p).setWeights(new Array(pr.listTargets().length).fill(0)).setExtras({targetNames:[...names]});
node.setMesh(mesh);old.dispose();
console.log('skirt',nV,'verts',I.length/3,'tris','top',TOP.toFixed(3),'hem',HEM.toFixed(3),'peak r',peak.toFixed(3));
await d.transform(prune());await io.write(OUT,d);console.log('wrote',OUT);
