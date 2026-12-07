// Fit "Long reddish hair for game" (CarlosTorresVFX, CC BY 4.0) onto the women's
// head and skin it to head/neck/chest. Usage: node add_hair_carlos.mjs in.glb hair.glb out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {dequantize, quantize, meshopt as mo, prune} from '@gltf-transform/functions';import sharp from 'sharp';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [IN,HAIR,OUT]=process.argv.slice(2);
const d=await io.read(IN);const H=await io.read(HAIR);
const bodyNd=d.getRoot().listNodes().find(n=>n.getMesh()?.getName()==='base');const sk=bodyNd.getSkin();
const J=n=>sk.listJoints().findIndex(j=>j.getName()===n);
const jHead=J('Bip01_Head'),jNeck=J('Bip01_Neck'),jSp=J('spine_03');
// body raw-space head box (top 13 cm) — body is quantized: dequantize a copy of the values
const bp=bodyNd.getMesh().listPrimitives()[0].getAttribute('POSITION');
const e=[];let top=-9,mnx=9,mxx=-9,mnz=9,mxz=-9;
const deq=bp.getNormalized()?null:1;
for(let i=0;i<bp.getCount();i++){bp.getElement(i,e);top=Math.max(top,e[1]);}
for(let i=0;i<bp.getCount();i++){bp.getElement(i,e);if(e[1]>top-.13){mnx=Math.min(mnx,e[0]);mxx=Math.max(mxx,e[0]);mnz=Math.min(mnz,e[2]);mxz=Math.max(mxz,e[2]);}}
console.log('head', top, mnx, mxx, mnz, mxz, 'normalized', bp.getNormalized());
// gather hair (skip the mannequin head)
const P=[],UV=[],I=[];let wig=null;let tex=null;
for(const n of H.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const W=n.getWorldMatrix();
 for(const pr of m.listPrimitives()){const mat=pr.getMaterial();const pos=pr.getAttribute('POSITION');
  const pts=[];for(let i=0;i<pos.getCount();i++){pos.getElement(i,e);pts.push([0,1,2].map(r=>W[r]*e[0]+W[4+r]*e[1]+W[8+r]*e[2]+W[12+r]));}
  if(/Wig_GEO/.test(mat.getName())){wig=pts;continue;}
  tex=tex||mat.getBaseColorTexture();
  const uv=pr.getAttribute('TEXCOORD_0'),base=P.length/3;for(let i=0;i<pts.length;i++){P.push(...pts[i]);uv.getElement(i,e);UV.push(e[0],e[1]);}
  const ix=pr.getIndices().getArray();for(const k of ix)I.push(base+k);}}
let wt=-1e9,wx0=1e9,wx1=-1e9,wz0=1e9,wz1=-1e9;for(const p of wig)wt=Math.max(wt,p[1]);
for(const p of wig)if(p[1]>wt-13.5){wx0=Math.min(wx0,p[0]);wx1=Math.max(wx1,p[0]);wz0=Math.min(wz0,p[2]);wz1=Math.max(wz1,p[2]);}
const s=((mxx-mnx)/(wx1-wx0)+(mxz-mnz)/(wz1-wz0))/2*1.09;
const cx=(wx0+wx1)/2,cz=(wz0+wz1)/2,bx=(mnx+mxx)/2,bz=(mnz+mxz)/2;
console.log('wig',wt,wx0,wx1,wz0,wz1,'scale',s);
const N=P.length/3;const Q=new Float32Array(N*3);let ylo=9;
for(let i=0;i<N;i++){Q[i*3]=(P[i*3]-cx)*s+bx;Q[i*3+1]=(P[i*3+1]-wt)*s+top+.016;Q[i*3+2]=(P[i*3+2]-cz)*s+bz;ylo=Math.min(ylo,Q[i*3+1]);}
console.log('hair verts',N,'tris',I.length/3,'lowest',ylo.toFixed(3));
// joint heights in this raw space: map world joint y through the head joint's inverse bind
const ib=sk.getInverseBindMatrices();const m=[];ib.getElement(jHead,m);
const headY=(-m[13]-m[9]*bz)/m[5];const sc=m[5];
const neckY=headY-(sk.listJoints()[jHead].getWorldTranslation()[1]-sk.listJoints()[jNeck].getWorldTranslation()[1])*sc;
console.log('headY',headY.toFixed(3),'neckY',neckY.toFixed(3));
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const JN=new Uint16Array(N*4),WN=new Float32Array(N*4);
for(let i=0;i<N;i++){const y=Q[i*3+1];const h=sm(neckY,headY-.01,y);const nk=(1-h)*sm(neckY-.12,neckY,y);const sp=Math.max(0,1-h-nk);
 JN[i*4]=jHead;WN[i*4]=h;JN[i*4+1]=jNeck;WN[i*4+1]=nk;JN[i*4+2]=jSp;WN[i*4+2]=sp;JN[i*4+3]=0;WN[i*4+3]=0;}
// texture: greyed around 0.5 so the game's colour x2 tint gives the chosen colour
const img=Buffer.from(tex.getImage());
const {data,info}=await sharp(img).resize(1024,1024,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let sum=0,cnt=0;for(let o=0;o<data.length;o+=4)if(data[o+3]>128){sum+=(data[o]+data[o+1]+data[o+2])/3;cnt++;}
const k=128/(sum/cnt);for(let o=0;o<data.length;o+=4){const g=Math.min(255,((data[o]+data[o+1]+data[o+2])/3)*k);data[o]=data[o+1]=data[o+2]=g;}
const png=await sharp(data,{raw:info}).webp({quality:88,alphaQuality:95}).toBuffer();
const buf=d.getRoot().listBuffers()[0];
const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const n=new Float32Array(N*3);// normals: compute
for(let t=0;t<I.length;t+=3){const [a,b,c]=[I[t],I[t+1],I[t+2]];const u=[0,1,2].map(q=>Q[b*3+q]-Q[a*3+q]),v=[0,1,2].map(q=>Q[c*3+q]-Q[a*3+q]);const nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const x of [a,b,c])for(let q=0;q<3;q++)n[x*3+q]+=nn[q];}
for(let i=0;i<N;i++){const l=Math.hypot(n[i*3],n[i*3+1],n[i*3+2])||1;for(let q=0;q<3;q++)n[i*3+q]/=l;}
const T=d.createTexture('carlos_long_hair').setImage(png).setMimeType('image/webp').setURI('carlos_long_hair.webp');
const mat=d.createMaterial('MH hair carlos_long').setBaseColorTexture(T).setAlphaMode('MASK').setAlphaCutoff(.3).setDoubleSided(true).setRoughnessFactor(.55).setMetallicFactor(0);
const prim=d.createPrimitive().setAttribute('POSITION',acc('VEC3',Q)).setAttribute('NORMAL',acc('VEC3',n)).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(UV))).setAttribute('JOINTS_0',acc('VEC4',JN)).setAttribute('WEIGHTS_0',acc('VEC4',WN)).setIndices(acc('SCALAR',new Uint32Array(I))).setMaterial(mat);
const mesh=d.createMesh('zf_hair_carlos_long').addPrimitive(prim);
const node=d.createNode('zf_hair_carlos_long').setMesh(mesh).setSkin(sk);
bodyNd.getParentNode()?bodyNd.getParentNode().addChild(node):d.getRoot().listScenes()[0].addChild(node);
await d.transform(prune());
await io.write(OUT,d);console.log('wrote',OUT);
