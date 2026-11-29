import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {registerTownAction} from './town-interactions.js?v=20261117-touch-v75';
export function createStanwoodBarnDoor(parent,{getPlayer,onStop=()=>{},onMessage=()=>{},canUse=()=>true}){
 const root=new T.Group();root.name='Powder room sliding barn door';root.userData.stanwoodDynamic=true;parent.add(root);const panel=new T.Group();panel.position.set(-3.22,1.81,1.95);root.add(panel);const black=new T.MeshStandardMaterial({color:'#23292a',metalness:.65,roughness:.36}),wood=new T.MeshStandardMaterial({color:'#98704a',roughness:.72});
 const b=(par,w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o;};
 for(let i=0;i<7;i++)b(panel,.075,2.28,1.18/7-.006,0,0,-.59+(i+.5)*1.18/7,wood);
 for(const y of[-.98,.98])b(panel,.035,.12,1.17,.055,y,0,wood);
 const brace=b(panel,.035,Math.hypot(1.8,.98),.09,.055,0,0,wood);brace.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,1.8,.98).normalize());
 b(panel,.05,.32,.035,.10,0,-.38,black);for(const y of[-.16,.16])b(panel,.065,.035,.05,.08,y,-.38,black);
 b(root,.05,.055,2.72,-3.15,3.13,2.52,black);for(const z of[1.28,1.9,2.55,3.18,3.77])b(root,.16,.07,.04,-3.26,3.13,z,black);
 for(const z of[-.40,.40]){b(panel,.045,.23,.06,.065,1.19,z,black);const wheel=new T.Mesh(new T.CylinderGeometry(.065,.065,.04,16),black);wheel.rotation.z=Math.PI/2;wheel.position.set(.065,1.32,z);panel.add(wheel);}
 function batch(group){const bins=new Map();for(const o of [...group.children]){if(!o.isMesh)continue;o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),list=bins.get(o.material)||[];list.push(g);bins.set(o.material,list);o.removeFromParent();o.geometry.dispose();}for(const [mat,list]of bins){const o=new T.Mesh(mergeGeometries(list),mat);o.castShadow=o.receiveShadow=true;group.add(o);list.forEach(g=>g.dispose());}}
 batch(panel);batch(root);let open=false,shift=0;const button=document.createElement('button');button.textContent='Open barn door';document.body.append(button);
 const local=()=>{const p=getPlayer();return{x:p.x-parent.position.x,z:p.z-parent.position.z};};
 function toggle(){if(!canUse())return;const p=local();if(open&&Math.abs(p.x+3.22)<.48&&Math.abs(p.z-1.95)<.93){onMessage('Step clear of the doorway to close it.');return;}onStop();open=!open;button.textContent=open?'Close barn door':'Open barn door';}
 button.onclick=toggle;registerTownAction(button,{id:'stanwood-powder-barn-door',priority:128,label:()=>open?'Close barn door':'Open barn door',when:()=>{const p=local();return canUse()&&Math.hypot(p.x+3.4,p.z-1.95)<2.6;},target:()=>({x:parent.position.x-3.22,y:1.8,z:parent.position.z+1.95})});
 return{root,panel,toggle,get open(){return open},get shift(){return shift},update(dt){const target=open?1.2:0,next=T.MathUtils.clamp(target-shift,-Math.min(dt,.05)*2.4,Math.min(dt,.05)*2.4);if(!open&&next<0&&canUse()){const p=local();if(Math.abs(p.x+3.22)<.4&&Math.abs(p.z-(1.95+shift+next))<.90)return;}shift+=next;panel.position.z=1.95+shift;},blocks(x,z){return Math.abs(x+3.22)<.33&&Math.abs(z-panel.position.z)<.87;},dispose(){button.remove();root.removeFromParent();}};
}
