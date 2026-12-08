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
ys.sort((x,y)=>x-y);const hemY=ys[Math.floor(ys.length*.03)]-.015;console.log('tee hem',hemY.toFixed(3));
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
// clean sleeve hems: cut each sleeve square across the upper arm instead of along triangle edges
const sleeves={};const snap=new Map();
for(const side of ['L','R']){
 const jU=J('Bip01_'+side+'_UpperArm'),jF=J('Bip01_'+side+'_Forearm');if(jU<0||jF<0){console.log('sleeve: no bones',side);continue;}
 const bonePos=j=>{const m=[];sk.getInverseBindMatrices().getElement(j,m);const w=mat4.invert(mat4.create(),m);return vec3.transformMat4(vec3.create(),[w[12],w[13],w[14]],M);};
 const S=bonePos(jU),E=bonePos(jF),ax=vec3.normalize([],vec3.sub([],E,S)),len=vec3.distance(S,E);
 const tOf=i=>{POS.getElement(i,e);const w=vec3.transformMat4([],e,M);return vec3.dot(vec3.sub([],w,S),ax)/len;};
 const wOn=i=>{JO.getElement(i,e);WE.getElement(i,f);let w=0;for(let c=0;c<4;c++)if(e[c]===jU||e[c]===jF)w+=f[c];return w;};
 const ts=[];for(let i=0;i<N;i++)if(inZ[i]&&wOn(i)>.5){const t=tOf(i);if(t>.2&&t<1.2)ts.push(t);}
 if(!ts.length)continue;ts.sort((x,y)=>x-y);const tEnd=ts[Math.floor(ts.length*.9)];let n2=0;
 const rOf=i=>{POS.getElement(i,e);const w=vec3.transformMat4([],e,M);const d=vec3.sub([],w,S);const t=vec3.dot(d,ax);return vec3.length(vec3.scaleAndAdd([],d,ax,-t));};
 for(let i=0;i<N;i++){if(wOn(i)<.02)continue;const t=tOf(i);if(t<-.2||t>1.3||rOf(i)>.1)continue;const cv=(tEnd-t)*len;
  if(cv<-.004&&(zarr[i]&8)){zarr[i]&=~8;inZ[i]=0;}
  if(cv>.004)zarr[i]|=8;
  cov[i]=Math.min(inZ[i]||cv>0?.02:-.02,cv);if(cv>-.03){sel[i]=1;n2++;}}
 // the side of the body under the arm (between sleeve and torso) is covered too
 for(let i=0;i<N;i++){if(inZ[i]||cov[i]>0)continue;POS.getElement(i,e);const w=vec3.transformMat4([],e,M);if(vec3.distance(w,S)>.17||w[1]>S[1])continue;const t=tOf(i);if(t>=tEnd-.02)continue;if(rOf(i)<=.1&&wOn(i)>=.02)continue;
  JO.getElement(i,e);WE.getElement(i,f);let hand=0;for(let c=0;c<4;c++)if(/Hand|Forearm/.test(joints[e[c]].getName()))hand+=f[c];if(hand>.1)continue;
  cov[i]=.02;zarr[i]|=8;inZ[i]=1;sel[i]=1;n2++;}
 console.log('sleeve',side,'end t',tEnd.toFixed(2),'len',len.toFixed(3),n2);sleeves[side]={jU,jF,S,ax,len,tEnd};}
// final, purely geometric outline: sleeves cut square across the arm, hem straight,
// neckline smooth; the body is hidden exactly under the shirt
{
 const wp=i=>{POS.getElement(i,e);return vec3.transformMat4([],e,M);};const Mi0=mat4.invert(mat4.create(),M);
 let nfix=0;
 for(let i=0;i<N;i++){
  const w=wp(i);if(w[1]<hemY-.06||w[1]>topAll+.06)continue;
  JO.getElement(i,e);WE.getElement(i,f);let hand=0,head=0;const on={L:0,R:0};
  for(let c=0;c<4;c++){const nm=joints[e[c]].getName();if(/Hand|index|middle|pinky|ring|thumb/.test(nm))hand+=f[c];if(/Head/.test(nm))head+=f[c];for(const sd of ['L','R'])if(sleeves[sd]&&(e[c]===sleeves[sd].jU||e[c]===sleeves[sd].jF))on[sd]+=f[c];}
  if(hand>.05||head>.05)continue;
  const sd=on.L>=on.R?'L':'R',a=on[sd],sl=sleeves[sd];
  let armCv=.02;if(sl){const t=vec3.dot(vec3.sub([],w,sl.S),sl.ax)/sl.len;armCv=(sl.tEnd-t)*sl.len;}
  const r=Math.hypot(w[0],w[2]-nz);let torsoCv=w[1]-hemY;if(r<R+.03)torsoCv=Math.min(torsoCv,line[ang(i)]-.004-w[1]);
  const k=Math.min(1,Math.max(0,(a-.1)/.3));const cv=torsoCv*(1-k)+Math.min(armCv,torsoCv+ .5)*k;
  cov[i]=Math.max(-.02,Math.min(.02,cv));
  if(cv>-.03)sel[i]=1;
  // straight hems: cloth vertices past the hem slide back onto it (sleeve: along the arm,
  // body: straight up), so the edge is a clean line instead of a zigzag through triangles
  if(cv<0&&cv>-.03&&(k>.6||k<.05)&&!(r<R+.03&&torsoCv===line[ang(i)]-.004-w[1])){const dw=k>.6?vec3.scale([],sl.ax,cv):[0,-cv,0];const rawT=vec3.transformMat4([],vec3.add([],w,dw),Mi0);POS.getElement(i,e);snap.set(i,[rawT[0]-e[0],rawT[1]-e[1],rawT[2]-e[2]]);}
  // hide the skin to just past the hem: the last row of skin triangles then ends at the hem
  // instead of running up under the cloth, where folds at the armpit could poke through
  if(cv>-.012){zarr[i]|=8;inZ[i]=1;}else{zarr[i]&=~8;inZ[i]=0;}
  nfix++;
 }
 console.log('outline vertices',nfix);
}
// the whole torso between the hem and the neckline is shirt (fills gaps the old zone left)
{let filled=0;for(let i=0;i<N;i++){if(cov[i]>0)continue;JO.getElement(i,e);WE.getElement(i,f);let arm=0,hand=0;for(let c=0;c<4;c++){if(armJ.has(e[c]))arm+=f[c];if(/Hand|Forearm|Head|Neck/.test(joints[e[c]].getName()))hand+=f[c];}
 if(arm>.3||hand>.05||Y[i]<hemY+.03||Y[i]>topAll-.1)continue;cov[i]=.02;zarr[i]|=8;inZ[i]=1;sel[i]=1;filled++;}console.log('torso filled',filled);}
ZO.setArray(zarr);
const buf=d.getRoot().listBuffers()[0];const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const idx=pr.getIndices().getArray();const names=bm.getExtras().targetNames;
const map=new Int32Array(N).fill(-1);const I=[];let n=0;
for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],c=idx[t+2];if(sel[a]&&sel[b]&&sel[c]&&(inZ[a]||inZ[b]||inZ[c]||cov[a]>0||cov[b]>0||cov[c]>0)&&Math.max(cov[a],cov[b],cov[c])>-.019){for(const v of [a,b,c])if(map[v]<0)map[v]=n++;I.push(map[a],map[b],map[c]);}}
const src=new Int32Array(n);for(let v=0;v<N;v++)if(map[v]>=0)src[map[v]]=v;
const Pn=new Float32Array(n*3),Nn=new Float32Array(n*3),Jn=new Uint16Array(n*4),Wn=new Float32Array(n*4),Un=new Float32Array(n*2),C=new Float32Array(n*4);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
for(let k=0;k<n;k++){const v=src[k];const y=Y[v];
 // close fitting cotton: 9 mm over the chest and back, a little easier at the hem
 let armW0=0;{const ej=[],ew=[];JO.getElement(v,ej);WE.getElement(v,ew);for(let c=0;c<4;c++)if(armJ.has(ej[c]))armW0+=ew[c];}
 const off=.009+.006*sm(1.2,1.0,y)+.008*Math.min(1,armW0*2);
 NOR.getElement(v,e);const l=Math.hypot(e[0],e[1],e[2])||1;for(let c=0;c<3;c++){Nn[k*3+c]=e[c]/l;Pn[k*3+c]=P[v][c]+off*e[c]/l+(snap.get(v)?.[c]??0);}
 JO.getElement(v,e);WE.getElement(v,f);const s=f[0]+f[1]+f[2]+f[3]||1;for(let c=0;c<4;c++){Jn[k*4+c]=e[c];Wn[k*4+c]=f[c]/s;}UV.getElement(v,e);Un[k*2]=e[0];Un[k*2+1]=e[1];
 const cv=cov[v];let shade=1;
 C[k*4]=C[k*4+1]=C[k*4+2]=shade;C[k*4+3]=snap.has(v)?1:Math.min(1,Math.max(0,.5+cv/.006));}
const draped=new Set();let WpAll=[],czAll=0,drapedAll=new Set();
// cotton drapes: below the chest the front falls straight instead of following the
// underside of the pecs (which read as a woman's bust), and the back falls straight
// below the shoulder blades
{
  const Mi2=mat4.invert(mat4.create(),M);const Wp=[];for(let k=0;k<n;k++)Wp.push(vec3.transformMat4([],[Pn[k*3],Pn[k*3+1],Pn[k*3+2]],M));
  const armOf=k=>{let a=0;for(let c=0;c<4;c++)if(armJ.has(Jn[k*4+c]))a+=Wn[k*4+c];return a;};
  let cz=0,cc=0;for(let k=0;k<n;k++)if(armOf(k)<.05){cz+=Wp[k][2];cc++;}cz/=cc;
  let moved=0;
  for(const front of [true,false]){
    const peak=new Map();
    for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[1]<1.1||p[1]>1.45)continue;const d=front?p[2]-cz:cz-p[2];if(d<=0)continue;const b=Math.round(p[0]/.02);const q=peak.get(b);if(!q||d>q[0])peak.set(b,[d,p[1]]);}
    for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.02||Math.abs(p[0])>(front?.17:.13))continue;const q=peak.get(Math.round(p[0]/.02));if(!q||p[1]>=q[1])continue;
      const d=front?p[2]-cz:cz-p[2];if(d<=0)continue;const want=q[0]-(front?.07:.22)*(q[1]-p[1]);
      if(d<want){const t=Math.min(1,armOf(k)<.05?1:1-(armOf(k)-.05)/.25);p[2]+=(front?1:-1)*(want-d)*t;moved++;}}
  }
  // over the seat the shirt bridges across (no cleft), and below the waist it hangs
  // straight down from the lower back instead of wrapping the buttocks
  {let waistZ=new Map();
   for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[2]>cz)continue;const yb=Math.round(p[1]/.01),xb=Math.round(p[0]/.02);const key=yb+','+xb;const v=waistZ.get(key);if(v===undefined||p[2]<v)waistZ.set(key,p[2]);}
   let bridged=0;
   for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[2]>cz||p[1]>1.12)continue;const yb=Math.round(p[1]/.01),xb=Math.round(p[0]/.02);
    let env=p[2];for(let dy=-2;dy<=2;dy++)for(let dx=-8;dx<=8;dx++){const v=waistZ.get((yb+dy)+','+(xb+dx));if(v!==undefined)env=Math.min(env,v+1.5*(dx*.02)**2+3*(dy*.01)**2);}
    // hang: never further in than the back at 1.08 m in this column
    let top=null;for(let dy=0;dy<4;dy++){const v=waistZ.get(Math.round(1.08/.01-dy)+','+xb);if(v!==undefined){top=v;break;}}
    let want=env;if(top!==null&&p[1]<1.0)want=Math.min(want,Math.max(top,env));
    if(want<p[2]-.0005){p[2]=want;bridged++;draped.add(k);}}
   console.log('seat bridged',bridged);}
  // vertical drape across the small of the back: per column, the back profile is
  // the outer (convex) hull from the shoulder blades down to the hem
  {const cols=new Map();
   for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[2]>cz||p[1]>1.32)continue;const xb=Math.round(p[0]/.025);(cols.get(xb)||cols.set(xb,[]).get(xb)).push(k);}
   let moved=0;
   for(const [xb,ks] of cols){
    // points (y, depth = cz - z), upper hull in depth
    const pts=[];for(const xb2 of [xb-1,xb,xb+1])for(const k of cols.get(xb2)||[])pts.push([Wp[k][1],cz-Wp[k][2]]);
    pts.sort((a,b)=>a[0]-b[0]);const hull=[];
    for(const p of pts){while(hull.length>=2){const [a,b]=[hull[hull.length-2],hull[hull.length-1]];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0)hull.pop();else break;}hull.push(p);}
    for(const k of ks){const y=Wp[k][1];let j=0;while(j<hull.length-2&&hull[j+1][0]<y)j++;const [a,b]=[hull[j],hull[j+1]||hull[j]];const t=b[0]>a[0]?Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0]))):0;const d=a[1]+(b[1]-a[1])*t;
     const cur=cz-Wp[k][2];if(d>cur+.0005){Wp[k][2]=cz-d;moved++;draped.add(k);}}}
   console.log('back hull moved',moved);}
  for(let k=0;k<n;k++){const r=vec3.transformMat4([],Wp[k],Mi2);Pn[k*3]=r[0];Pn[k*3+1]=r[1];Pn[k*3+2]=r[2];}
  {let sm=0;const wide=new Map();
   for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[1]<1.05||p[1]>1.32)continue;const zb=Math.round((p[2]-cz)/.02),sd=p[0]>0?1:-1;const key=sd+','+zb;const v=wide.get(key);if(v===undefined||Math.abs(p[0])>v)wide.set(key,Math.abs(p[0]));}
   for(let k=0;k<n;k++){const p=Wp[k];if(armOf(k)>.05||p[1]>1.2)continue;const zb=Math.round((p[2]-cz)/.02),sd=p[0]>0?1:-1;let w=0;for(const d of [-1,0,1]){const v=wide.get(sd+','+(zb+d));if(v!==undefined)w=Math.max(w,v);}if(!w)continue;
    const want=w-.1*(1.2-p[1]);if(Math.abs(p[0])<want&&Math.abs(p[0])>want-.05){p[0]=sd*(Math.abs(p[0])*.4+want*.6);sm++;}}
   console.log('side drape',sm);}
  console.log('drape moved',moved);WpAll=Wp;czAll=cz;drapedAll=draped;
}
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
const key2=new Map();const nP=[],nN=[],nJ=[],nW=[],nC=[],nU=[],nSrc=[],I2=[],nOrig=[];
for(let t=0;t<I.length;t+=3){const cen=[0,1,2].map(c=>(Pn[I[t]*3+c]+Pn[I[t+1]*3+c]+Pn[I[t+2]*3+c])/3);const isl=triIsl[proj(cen)[4]];
 for(let q=0;q<3;q++){const k=I[t+q],kk=k+':'+isl;let ni=key2.get(kk);if(ni===undefined){ni=nSrc.length;key2.set(kk,ni);nSrc.push(src[k]);nOrig.push(k);
  const p=[Pn[k*3],Pn[k*3+1],Pn[k*3+2]];const r=proj(p,isl);const k3=r[4]*3;const u=OU[oI[k3]],v=OU[oI[k3+1]],w=OU[oI[k3+2]];
  nU.push(u[0]*r[1]+v[0]*r[2]+w[0]*r[3],u[1]*r[1]+v[1]*r[2]+w[1]*r[3]);nP.push(...p);nN.push(Nn[k*3],Nn[k*3+1],Nn[k*3+2]);for(let c=0;c<4;c++){nJ.push(Jn[k*4+c]);nW.push(Wn[k*4+c]);nC.push(C[k*4+c]);}}
  I2.push(ni);}}
console.log('jeans verts after island split',nSrc.length);
const tex=oldTex;
const mat=d.createMaterial(op.getMaterial().getName()).setBaseColorTexture(tex).setBaseColorFactor([1,1,1,1]).setRoughnessFactor(.9).setMetallicFactor(0).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.5);
const n2=nSrc.length;
// normals from the finished cloth shape (welded across UV seams), so the lighting
// shows the shirt's own drape rather than the body underneath
{const acc=new Map();const kOf=k=>Math.round(nP[k*3]*4000)+','+Math.round(nP[k*3+1]*4000)+','+Math.round(nP[k*3+2]*4000);
 for(let t=0;t<I2.length;t+=3){const [a,b,c]=[I2[t],I2[t+1],I2[t+2]];const pa=[nP[a*3],nP[a*3+1],nP[a*3+2]],pb=[nP[b*3],nP[b*3+1],nP[b*3+2]],pc=[nP[c*3],nP[c*3+1],nP[c*3+2]];
  const fn=vec3.cross([],vec3.sub([],pb,pa),vec3.sub([],pc,pa));for(const v of [a,b,c]){const kk=kOf(v);const q=acc.get(kk)||[0,0,0];vec3.add(q,q,fn);acc.set(kk,q);}}
 let flip=0,same=0;for(let k=0;k<n2;k++){const q=acc.get(kOf(k));if(!q)continue;const nn=vec3.normalize([],q);if(vec3.dot(nn,[nN[k*3],nN[k*3+1],nN[k*3+2]])<0)flip++;else same++;}
 const sg=flip>same?-1:1;
 for(let k=0;k<n2;k++){const q=acc.get(kOf(k));if(!q)continue;const nn=vec3.normalize([],q);nN[k*3]=sg*nn[0];nN[k*3+1]=sg*nn[1];nN[k*3+2]=sg*nn[2];}}

if(process.env.DBG){const dd=new (await import('@gltf-transform/core')).Document();const b2=dd.createBuffer();const A=(t,a)=>dd.createAccessor().setType(t).setArray(a).setBuffer(b2);
 const pp=new Float32Array(nP.length);for(let k=0;k<n2;k++){const w=vec3.transformMat4([],[nP[k*3],nP[k*3+1],nP[k*3+2]],M);pp.set(w,k*3);}
 const cc=new Float32Array(n2*4);for(let k=0;k<n2;k++){const al=nC[k*4+3];cc[k*4]=al>.5?.2:1;cc[k*4+1]=al>.5?.3:0;cc[k*4+2]=al>.5?.8:0;cc[k*4+3]=1;}
 const pr1=dd.createPrimitive().setAttribute('POSITION',A('VEC3',pp)).setAttribute('COLOR_0',A('VEC4',cc)).setIndices(A('SCALAR',new Uint32Array(I2))).setMaterial(dd.createMaterial('t').setDoubleSided(true));
 dd.createScene().addChild(dd.createNode('t').setMesh(dd.createMesh('t').addPrimitive(pr1)));await new NodeIO().write(process.env.DBG,dd);}
const p=d.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(nP))).setAttribute('NORMAL',acc('VEC3',new Float32Array(nN))).setAttribute('JOINTS_0',acc('VEC4',new Uint16Array(nJ))).setAttribute('WEIGHTS_0',acc('VEC4',new Float32Array(nW))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(nU))).setAttribute('COLOR_0',acc('VEC4',new Float32Array(nC))).setIndices(acc('SCALAR',new Uint32Array(I2))).setMaterial(mat);
for(const [ti,tg] of pr.listTargets().entries()){const tp=tg.getAttribute('POSITION');const D=new Float32Array(n2*3);for(let k=0;k<n2;k++){tp.getElement(nSrc[k],e);D[k*3]=e[0];D[k*3+1]=e[1];D[k*3+2]=e[2];}
 // draped back: the shape morphs must not pull the cloth back into the hollows; each draped
 // vertex moves out at least as far as the most outward vertex of its column
 {const colMin=new Map();for(let k=0;k<n2;k++){const o=nOrig[k];if(o<0)continue;const w=WpAll[o];if(w[2]>czAll||w[1]>1.32||w[1]<.85)continue;const c=Math.round(w[0]/.025);const v=colMin.get(c);if(v===undefined||D[k*3+2]<v)colMin.set(c,D[k*3+2]);}
  for(let k=0;k<n2;k++){const o=nOrig[k];if(o<0||!drapedAll.has(o))continue;const c=Math.round(WpAll[o][0]/.025);let m=Infinity;for(const cc of [c-1,c,c+1]){const v=colMin.get(cc);if(v!==undefined)m=Math.min(m,v);}if(m<D[k*3+2])D[k*3+2]=D[k*3+2]*.3+m*.7;}}
 p.addTarget(d.createPrimitiveTarget(names[ti]).setAttribute('POSITION',acc('VEC3',D)));}
const mesh=d.createMesh(oldNode.getMesh().getName()).addPrimitive(p).setWeights(new Array(pr.listTargets().length).fill(0)).setExtras({targetNames:[...names]});
const node=d.getRoot().listNodes().find(x=>x.getName()===(process.env.TARGET||'option742_top_tee'));const old=node.getMesh();node.setMesh(mesh).setSkin(sk);old.dispose();
console.log('tee verts',n,'tris',I.length/3);
await d.transform(prune());await io.write(OUT,d);console.log('wrote',OUT);
