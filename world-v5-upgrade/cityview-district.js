import * as T from 'three';
import {createApartmentTowerChooser} from './apartment-tower-chooser.js?v=20261205-tower-list';
import {createCityviewApartments} from './cityview-apartments.js?v=487';
import {CITYVIEW} from './cityview-building.js?v=487';
export const CITYVIEW_WEST={...CITYVIEW,id:'cityview-west',mapId:'CW',name:'Cityview West',roofName:'CITYVIEW WEST',x:-449.5,z:-48,angle:Math.PI/2,depthScale:.88,storagePrefix:'zerconda-cityview-west:',residents:false,openFloors:true};
export function createCityviewDistrict(scene,options){const exterior=new T.Group();exterior.name='Cityview towers · original and west';exterior.userData.customInterior=true;exterior.userData.distanceManaged=true;exterior.userData.exteriorContinuity=true;scene.add(exterior);const buildings=[];let focus,chooser=null;for(const building of[CITYVIEW,CITYVIEW_WEST]){let instance;instance=createCityviewApartments(scene,{...options,building,canUse:()=>options.canUse()&&buildings.every(b=>b===instance||!b.active)});buildings.push(instance);exterior.add(instance.exterior);}focus=buildings[0];const current=()=>buildings.find(b=>b.active)||focus;
 function closeChooser(){chooser?.remove();chooser=null;}
 function openHomes(){
  closeChooser();
  for(const building of buildings)building.closePanel();
  if(buildings.some(building=>building.active)){
   current().openHomes();
   return;
  }
  options.onStop();
  const towers=buildings.map((building,index)=>({
   name:index ? CITYVIEW_WEST.name : CITYVIEW.name,
   open(){
    focus=building;
    closeChooser();
    building.openHomes();
   },
  }));
  chooser=createApartmentTowerChooser(towers,closeChooser);
 }
 const api={exterior,buildings,openHomes,get active(){return buildings.some(b=>b.active)},get panelOpen(){return !!chooser||buildings.some(b=>b.panelOpen)},update(dt){for(const b of buildings)b.update(dt)},mapLocations:()=>buildings.map(b=>b.mapLocation()),canWalk(x,z,...args){const active=buildings.find(b=>b.active);if(active)return active.canWalk(x,z,...args);for(const b of buildings){const result=b.canWalk(x,z,...args);if(result!==null)return result;}return null;},heightAt(x,z){const active=buildings.find(b=>b.active);if(active)return active.heightAt(x,z);for(const b of buildings){const y=b.heightAt(x,z);if(y!==null&&y!==undefined)return y;}return null;}};
 return new Proxy(api,{get(target,key){if(key in target)return Reflect.get(target,key);const b=current(),value=b[key];return typeof value==='function'?value.bind(b):value}});}
