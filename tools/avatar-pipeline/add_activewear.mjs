// Leggings and a racerback sports top cut from the women's body itself, so they
// share its skinning and shape morphs exactly (modelled on restore50's
// "Upward Gaze in Gray Activewear", CC BY 4.0, as a reference only).
// Usage: node add_activewear.mjs in.glb out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {prune} from '@gltf-transform/functions';
import {mat4,vec3} from 'gl-matrix';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [IN,OUT]=process.argv.slice(2);const d=await io.read(IN);
const bodyNd=d.getRoot().listNodes().find(n=>n.getMesh()?.getName()==='base');const sk=bodyNd.getSkin();const joints=sk.listJoints();
const J=n=>joints.findIndex(j=>j.getName()===n);const bm=bodyNd.getMesh();const pr=bm.listPrimitives()[0];
const POS=pr.getAttribute('POSITION'),NOR=pr.getAttribute('NORMAL'),JO=pr.getAttribute('JOINTS_0'),WE=pr.getAttribute('WEIGHTS_0'),UV=pr.getAttribute('TEXCOORD_0');
const N=POS.getCount();const e=[],f=[];
// raw -> world (bind pose) through the head joint
const ibm=[];sk.getInverseBindMatrices().getElement(J('Bip01_Head'),ibm);const M=mat4.multiply(mat4.create(),joints[J('Bip01_Head')].getWorldMatrix(),ibm);
const P=[],Wd=[],Y=[],X=[],Z=[];
const legJ=new Set(['pelvis','spine_01','Bip01_L_Thigh','Bip01_R_Thigh','Bip01_L_Calf','Bip01_R_Calf'].map(J));
const footJ=new Set(['Bip01_L_Foot','Bip01_R_Foot','ball_l','ball_r'].map(J));
const armJ=new Set(joints.map((j,i)=>/UpperArm|Forearm|Hand|index|middle|pinky|ring|thumb/.test(j.getName())?i:-1).filter(i=>i>=0));
const legs=new Uint8Array(N),top=new Uint8Array(N),cov=new Float32Array(N).fill(1),lcov=new Float32Array(N).fill(1);
for(let i=0;i<N;i++){POS.getElement(i,e);const w=vec3.transformMat4(vec3.create(),e,M);P.push([...e]);X[i]=w[0];Y[i]=w[1];Z[i]=w[2];
 JO.getElement(i,e);WE.getElement(i,f);let leg=0,foot=0,arm=0,sum=0;for(let c=0;c<4;c++){sum+=f[c];if(legJ.has(e[c]))leg+=f[c];if(footJ.has(e[c]))foot+=f[c];if(armJ.has(e[c]))arm+=f[c];}
 // leggings: high waist (just under the navel line) to the ankle bone
 legs[i]=+(arm<.01&&foot<.7&&w[1]<1.0&&w[1]>.05); lcov[i]=Math.min(w[1]-.105,.975-w[1]);
 // sports top: a generous region; its shape is cut by a smooth per-vertex mask
 const ax=Math.abs(w[0]),front=w[2]>.0;
 let lim;
 if(front) lim = ax<.068 ? 1.215+Math.pow(ax/.068,2)*.035 : ax<.102 ? 1.42 : Math.max(1.13,1.25-(ax-.102)*1.6);   // scoop neck, straps, armholes
 else lim = ax<.028+Math.max(0,1.42-w[1])*.28 ? 1.42 : Math.max(1.13,1.19-Math.max(0,ax-.12)*1.2);                                          // racerback
 cov[i]=Math.min(w[1]-1.105,lim-w[1]);
 top[i]=+(arm<.95&&w[1]>1.06&&w[1]<1.44);}

const buf=d.getRoot().listBuffers()[0];const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);
const idx=pr.getIndices().getArray();const names=bm.getExtras().targetNames;
function cut(sel,name,off,color,mask,cv){
 const map=new Int32Array(N).fill(-1);const I=[];let n=0;
 for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],c=idx[t+2];if(sel[a]&&sel[b]&&sel[c]){for(const v of [a,b,c])if(map[v]<0)map[v]=n++;I.push(map[a],map[b],map[c]);}}
 const src=new Int32Array(n);for(let v=0;v<N;v++)if(map[v]>=0)src[map[v]]=v;
 const Pn=new Float32Array(n*3),Nn=new Float32Array(n*3),Jn=new Uint16Array(n*4),Wn=new Float32Array(n*4),Un=new Float32Array(n*2);
 for(let k=0;k<n;k++){const v=src[k];NOR.getElement(v,e);const l=Math.hypot(...e)||1;for(let c=0;c<3;c++){Nn[k*3+c]=e[c]/l;Pn[k*3+c]=P[v][c]+off*e[c]/l;}
  JO.getElement(v,e);WE.getElement(v,f);const s=f[0]+f[1]+f[2]+f[3]||1;for(let c=0;c<4;c++){Jn[k*4+c]=e[c];Wn[k*4+c]=f[c]/s;}UV.getElement(v,e);Un[k*2]=e[0];Un[k*2+1]=e[1];}
 const mat=d.createMaterial('MH cloth '+name).setBaseColorFactor(color).setRoughnessFactor(.78).setMetallicFactor(0).setDoubleSided(true);
 const p=d.createPrimitive().setAttribute('POSITION',acc('VEC3',Pn)).setAttribute('NORMAL',acc('VEC3',Nn)).setAttribute('JOINTS_0',acc('VEC4',Jn)).setAttribute('WEIGHTS_0',acc('VEC4',Wn)).setAttribute('TEXCOORD_0',acc('VEC2',Un)).setIndices(acc('SCALAR',new Uint32Array(I))).setMaterial(mat);
 if(mask){const C=new Float32Array(n*4);for(let k=0;k<n;k++){C[k*4]=C[k*4+1]=C[k*4+2]=1;C[k*4+3]=Math.min(1,Math.max(0,.5+cv[src[k]]/.03));}p.setAttribute('COLOR_0',acc('VEC4',C));mat.setAlphaMode('MASK').setAlphaCutoff(.5);}
 for(const [ti,tg] of pr.listTargets().entries()){const tp=tg.getAttribute('POSITION');const D=new Float32Array(n*3);for(let k=0;k<n;k++){tp.getElement(src[k],e);D[k*3]=e[0];D[k*3+1]=e[1];D[k*3+2]=e[2];}
  p.addTarget(d.createPrimitiveTarget(names[ti]).setAttribute('POSITION',acc('VEC3',D)));}
 const mesh=d.createMesh(name).addPrimitive(p).setWeights(new Array(pr.listTargets().length).fill(0)).setExtras({targetNames:[...names]});
 const node=d.createNode(name).setMesh(mesh).setSkin(sk);(bodyNd.getParentNode()??d.getRoot().listScenes()[0]).addChild(node);
 console.log(name,'verts',n,'tris',I.length/3);}
cut(legs,'zf_cloth_active_leggings',.0035,[.16,.16,.18,1],true,lcov);
cut(top,'zf_cloth_active_top',.0045,[.2,.2,.22,1],true,cov);
await d.transform(prune());await io.write(OUT,d);console.log('wrote',OUT);
