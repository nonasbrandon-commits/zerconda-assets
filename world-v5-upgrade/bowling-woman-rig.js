import * as THREE from 'three';
// Rig the supplied scanned walking pose without changing face, hair or materials.
export function createBowlingWomanRig(model,actor){
 actor.updateWorldMatrix(true,true);const inverse=actor.matrixWorld.clone().invert(),root=new THREE.Group();root.name='Marina · planted-foot walking rig';actor.add(root);const base=new THREE.Bone();root.add(base);const bones=[base],legs=[],down=new THREE.Vector3(0,-1,0),tmp=new THREE.Vector3(),smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
 const bone=(name,parent,pos)=>{const b=new THREE.Bone();b.name=name;b.position.copy(pos);parent.add(b);bones.push(b);return b;};
 for(const [side,h,k,a]of [[-1,[-.085,.89,.07],[-.052,.48,-.13],[.005,.14,-.30]],[1,[.080,.89,.13],[.035,.48,.055],[.015,.14,.075]]]){
  const hip=new THREE.Vector3(...h),knee=new THREE.Vector3(...k),ankle=new THREE.Vector3(...a),l1=hip.distanceTo(knee),l2=knee.distanceTo(ankle),thigh=bone('Marina thigh '+side,base,hip),shin=bone('Marina knee '+side,thigh,new THREE.Vector3(0,-l1,0)),foot=bone('Marina ankle '+side,shin,new THREE.Vector3(0,-l2,0));const q1=new THREE.Quaternion().setFromUnitVectors(down,knee.clone().sub(hip).normalize()),q2=new THREE.Quaternion().setFromUnitVectors(down,ankle.clone().sub(knee).normalize());thigh.quaternion.copy(q1);shin.quaternion.copy(q1.clone().invert().multiply(q2));foot.quaternion.copy(q2.clone().invert());legs.push({side,hip,knee,ankle,thigh,shin,foot,l1,l2,ids:[bones.indexOf(thigh),bones.indexOf(shin),bones.indexOf(foot)]});
 }
 const arms=[bone('Marina free arm',base,new THREE.Vector3(-.20,1.34,.04)),bone('Marina handbag arm',base,new THREE.Vector3(.18,1.34,.13))],meshes=[];const HEAD_PIVOT=new THREE.Vector3(0,1.455,.06),head=bone('Marina head',base,HEAD_PIVOT),headId=bones.indexOf(head);head.position.copy(HEAD_PIVOT);model.traverse(o=>{if(o.isMesh)meshes.push(o);});
 function segmentDistance(p,a,b){const d=b.clone().sub(a),t=THREE.MathUtils.clamp(p.clone().sub(a).dot(d)/d.lengthSq(),0,1);return p.distanceTo(a.clone().addScaledVector(d,t));}
 // UV seams duplicate positions. Resolve clothing regions and leg ownership on
 // welded triangle topology so a dark texel cannot pin part of a trouser leg.
 function regions(geo,source){const pos=geo.attributes.position,index=geo.index?.array,mask=source.geometry.attributes._walk_region,lookup=new Map(),groups=[],ids=new Int32Array(pos.count);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),key=[x,y,z].map(v=>Math.round(v*100000)).join(',');let id=lookup.get(key);if(id===undefined){id=groups.length;lookup.set(key,id);const point=new THREE.Vector3(x,y,z),dist=legs.map(l=>Math.min(segmentDistance(point,l.hip,l.knee),segmentDistance(point,l.knee,l.ankle)));groups.push({point,dist,neighbors:new Set(),active:false});}ids[i]=id;groups[id].active||=!!(mask?.getX(i)>.5&&y<.94);}
  for(let j=0;j<(index?.length||pos.count);j+=3){const a=ids[index?index[j]:j],b=ids[index?index[j+1]:j+1],c=ids[index?index[j+2]:j+2];for(const[u,v]of[[a,b],[b,c],[c,a]])if(u!==v){groups[u].neighbors.add(v);groups[v].neighbors.add(u);}}
  const eligible=g=>{const{x,y,z}=g.point;return y<.82&&!(y>.30&&x>.07&&z>.15)&&Math.min(...g.dist)<.145;};
  for(const g of groups)if(g.point.y<.46&&eligible(g))g.active=true;
  for(let pass=0;pass<8;pass++){const promote=[];for(let i=0;i<groups.length;i++){const g=groups[i];if(!g.active&&eligible(g)&&[...g.neighbors].filter(n=>groups[n].active).length>=Math.max(2,g.neighbors.size*.45))promote.push(i);}for(const i of promote)groups[i].active=true;}
  // Shortest paths from the two boots cannot jump between nearby opposing legs.
  const distances=legs.map((l,side)=>{const d=new Float64Array(groups.length);d.fill(Infinity);const queue=[];for(let i=0;i<groups.length;i++){const g=groups[i];if(g.active&&g.point.y<.24&&g.dist[side]<g.dist[1-side]){d[i]=0;queue.push(i);}}for(let cursor=0;cursor<queue.length;cursor++){const i=queue[cursor],g=groups[i];for(const n of g.neighbors){if(!groups[n].active)continue;const next=d[i]+g.point.distanceTo(groups[n].point);if(next+.000001<d[n]){d[n]=next;queue.push(n);}}}return d;});
  const result=Array.from(ids,id=>{const g=groups[id],a=distances[0][id],b=distances[1][id];return{active:g.active,leg:Number.isFinite(a)||Number.isFinite(b)?(a<b?0:1):(g.dist[0]<g.dist[1]?0:1)};});result.groups=groups;result.ids=ids;
  // A scan can contain thin faces joining the trouser legs. They must not
  // stretch across the gap when opposite legs move in different directions.
  const kept=[];let removed=0;for(let j=0;j<(index?.length||pos.count);j+=3){const tri=[0,1,2].map(k=>index?index[j+k]:j+k),r=tri.map(i=>result[i]);if(tri.every(i=>pos.getY(i)>.27&&pos.getY(i)<.69)&&r.every(r=>r.active)&&r.some(q=>q.leg!==r[0].leg)){removed++;continue;}kept.push(...tri);}
  if(removed){geo.setIndex(kept);for(const g of groups)g.neighbors.clear();for(let j=0;j<kept.length;j+=3)for(const[a,b]of[[kept[j],kept[j+1]],[kept[j+1],kept[j+2]],[kept[j+2],kept[j]]])if(ids[a]!==ids[b]){groups[ids[a]].neighbors.add(ids[b]);groups[ids[b]].neighbors.add(ids[a]);}}
  root.userData.removedTrouserBridges=removed;return result;
 }
 for(const source of meshes){const geo=source.geometry.clone(),p=source.geometry.attributes.position,n=source.geometry.attributes.normal,xyz=new Float32Array(p.count*3),norm=n?new Float32Array(n.count*3):null;for(let i=0;i<p.count;i++){tmp.fromBufferAttribute(p,i);xyz.set(tmp.toArray(),i*3);if(n){tmp.fromBufferAttribute(n,i);norm.set(tmp.toArray(),i*3);}}geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));if(norm)geo.setAttribute('normal',new THREE.BufferAttribute(norm,3));geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,source.matrixWorld));const region=regions(geo,source),pos=geo.attributes.position,indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
  for(let i=0;i<pos.count;i++){tmp.fromBufferAttribute(pos,i);const{x,y,z}=tmp;let entries=[[0,1]];const bag=y<.77&&y>.28&&x>.06&&z>.13;
   const hd=Math.hypot(x-.0,z-.085),hw=y>1.38&&hd<.26?smooth(1.41,1.52,y)*(1-smooth(.17+(y-1.4)*.5,.21+(y-1.4)*.5,hd)):0;
   if(hw>0&&!region[i].active)entries=[[0,1-hw],[headId,hw]];
   if(region[i].active){const leg=legs[region[i].leg],rootWeight=smooth(.77,.94,y),thighWeight=smooth(.39,.56,y)*(1-rootWeight),footWeight=(1-smooth(.18,.29,y))*(1-rootWeight),shinWeight=Math.max(0,1-rootWeight-thighWeight-footWeight);entries=[[0,rootWeight],[leg.ids[0],thighWeight],[leg.ids[1],shinWeight],[leg.ids[2],footWeight]];if(y<.30)leg.footMin=Math.min(leg.footMin??Infinity,y);}
   const total=entries.reduce((s,e)=>s+e[1],0)||1;entries.forEach(([b,w],j)=>{indices[i*4+j]=b;weights[i*4+j]=w/total;});
  }
  // Diffuse weights across welded seams instead of leaving hard stationary
  // islands in the jeans. Boots and the rigid upper body remain anchors.
  let field=Array.from({length:region.groups.length},()=>new Float32Array(bones.length));const counts=new Uint16Array(field.length);
  for(let i=0;i<pos.count;i++){const id=region.ids[i];counts[id]++;for(let j=0;j<4;j++)field[id][indices[i*4+j]]+=weights[i*4+j];}
  field.forEach((f,i)=>{for(let k=0;k<f.length;k++)f[k]/=counts[i];});
  for(let pass=0;pass<28;pass++){const next=field.map(f=>f.slice());for(let i=0;i<field.length;i++){const g=region.groups[i];if(g.point.y<.20||g.point.y>.96||!g.neighbors.size)continue;for(let k=0;k<bones.length;k++){let sum=0;for(const n of g.neighbors)sum+=field[n][k];next[i][k]=field[i][k]*.45+sum/g.neighbors.size*.55;}}field=next;}
  for(let i=0;i<pos.count;i++){const f=field[region.ids[i]],top=Array.from(f,(w,k)=>[k,w]).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((a,e)=>a+e[1],0)||1;for(let j=0;j<4;j++){indices[i*4+j]=top[j][0];weights[i*4+j]=top[j][1]/sum;}}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));const mesh=new THREE.SkinnedMesh(geo,source.material);mesh.name=source.name;mesh.frustumCulled=false;root.add(mesh);
 }
 const skeleton=new THREE.Skeleton(bones);actor.updateMatrixWorld(true);for(const m of root.children)if(m.isSkinnedMesh)m.bind(skeleton);model.removeFromParent();
 // the scan looks down over her left shoulder: lift and turn the head to face where she walks
 head.quaternion.setFromEuler(new THREE.Euler(-.18,-.4,0,'YXZ'));let distance=0,blend=0,last=actor.position.clone();const stride=.88,stance=.61;
 function gait(phase){
  const t=THREE.MathUtils.euclideanModulo(phase,1),reach=stride*stance/2;
  if(t<stance){
   const heel=1-smooth(0,.12,t),toe=smooth(.45,stance,t);
   return {z:reach-stride*t,lift:0,pitch:-heel*.08+toe*.06};
  }
  const u=(t-stance)/(1-stance),ease=u*u*(3-2*u);
  // Match the planted foot's rearward speed at lift-off and touchdown.
  const z=-reach+2*reach*ease-stride*(1-stance)*u*(1-u)*(1-2*u);
  const lift=Math.sin(Math.PI*u)**1.4*.093;
  return {z,lift,pitch:THREE.MathUtils.lerp(.06,-.08,ease)};
 }
 const footRotation=new THREE.Euler(0,0,0,'YXZ');
 function pose(leg,target){
  const hip=leg.hip.clone();
  hip.y+=target.bob;
  const sole=leg.footMin??0;
  const ankle=new THREE.Vector3(leg.side*.098,.14-sole+target.lift+Math.abs(target.pitch)*.044,.085+target.z);
  const direction=ankle.clone().sub(hip);
  const length=Math.min(direction.length(),leg.l1+leg.l2-.00001);
  direction.normalize();
  ankle.copy(hip).addScaledVector(direction,length);
  const kneeOffset=(leg.l1**2-leg.l2**2+length**2)/(2*length);
  const kneeHeight=Math.sqrt(Math.max(0,leg.l1**2-kneeOffset**2));
  const bend=new THREE.Vector3(leg.side*.10,0,1);
  bend.addScaledVector(direction,-bend.dot(direction)).normalize();
  const knee=hip.clone().addScaledVector(direction,kneeOffset).addScaledVector(bend,kneeHeight);
  const thigh=new THREE.Quaternion().setFromUnitVectors(down,knee.clone().sub(hip).normalize());
  const shin=new THREE.Quaternion().setFromUnitVectors(down,ankle.clone().sub(knee).normalize());
  leg.thigh.position.copy(hip);
  leg.thigh.quaternion.copy(thigh);
  leg.shin.quaternion.copy(thigh.clone().invert().multiply(shin));
  footRotation.set(target.pitch-.1+(leg.side<0?-.35:0),.32+leg.side*.095,0);  // -.1: whole sole on the ground, not up on the toes
  leg.foot.quaternion.copy(shin.invert().multiply(new THREE.Quaternion().setFromEuler(footRotation)));
 }
 root.userData.characterRig={source:'Realistic Women by Michal · CC BY 4.0',faceRigid:true,walkByActualDistance:true,stride,handbagAndCoatRigid:true,topologyAwareTrouserWeights:true};
 return {
  root,skeleton,legs,
  get state(){return {distance,blend,phase:distance/stride};},
  update(dt,speed=0){
   dt=THREE.MathUtils.clamp(dt,0,.1);
   const moved=Math.hypot(actor.position.x-last.x,actor.position.z-last.z);
   last.copy(actor.position);
   const walking=speed>0&&moved>.00001&&moved<.2;
   if(walking)distance+=moved;
   blend=THREE.MathUtils.damp(blend,walking?1:0,10,dt);
   const phase=distance/stride,bob=(.008-.013*Math.cos(phase*Math.PI*4))*blend;
   // a gentle hip turn and sway with each step so the whole body walks, not only the legs
   base.rotation.set(0,Math.sin(phase*Math.PI*2)*.035*blend,Math.sin(phase*Math.PI*2)*.012*blend);
   legs.forEach((leg,i)=>{
    const step=gait(phase+i*.5);
    pose(leg,{z:step.z*blend,lift:step.lift*blend,pitch:step.pitch*blend,bob});
   });
   actor.updateWorldMatrix(true,true);
   skeleton.update();
  }
 };
}
