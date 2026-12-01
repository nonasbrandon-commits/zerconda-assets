export const brickNorthSite = {
 id: 'brick-north', name: 'Brick Apartments North',
 x: -650, z: -526, width: 34, depth: 20, height: 45.4,
 entry: { x: -632, z: -526 }
};

export const brickEastSite = {
 id:'brick-east', name:'Brick Apartments East', x:-587, z:-518, width:34, depth:20,
 height:45.4, facing:-1, entry:{x:-605,z:-518}
};

export function brickBuildingName(id) {
 return [brickNorthSite,brickEastSite].find(site=>site.id===id)?.name || 'Brick Apartments';
}

export function combineBrickExteriors(...buildings) {
 const [south,north,east]=buildings;
 return {
  root:south.root,northRoot:north.root,eastRoot:east.root,site:south.site,buildings,
  heightAt: (x, z) => buildings.map(b=>b.heightAt(x,z)).find(v=>v!=null) ?? null,
  canWalk: (x, z, vehicle) => buildings.map(b=>b.canWalk(x,z,vehicle)).find(v=>v!=null) ?? null,
  blocks: (x, z) => buildings.some(b=>b.blocks(x,z))
 };
}

export function combineStarterApartments(...buildings) {
 const current=()=>buildings.find(b=>b.active||b.riding)||buildings[0];
 const access=buildings[0].access;
 const assigned=()=>buildings.find(b=>(b.site.id||"brick-south")===access.provision().buildingId)||buildings[0];
 return {
  access,
  get homeSite() { return assigned().site; },
  get root() { return current().root; },
  get mode() { return current().mode; },
  get active() { return current().active; },
  get riding() { return current().riding; },
  get homeRecord() { return access.provision(); },
  get ownerLabel() { return current().ownerLabel; },
  visitMine() {
   const target = assigned();
   for(const building of buildings)if(building!==target&&(building.active||building.riding))building.leave();
   target.visitMine();
  },
  leave(teleport) {
   const active = current();
   for(const building of buildings)if(building!==active&&(building.active||building.riding))building.leave();
   active.leave(teleport);
  },
  update(dt) { for(const building of buildings)building.update(dt); },
  canWalk(x, z, vehicle) { return current().mode === 'home' ? current().canWalk(x, z, vehicle) : buildings.map(b=>b.canWalk(x,z,vehicle)).find(v=>v!=null) ?? null; },
  heightAt(x, z) { return current().mode === 'home' ? current().heightAt(x, z) : buildings.map(b=>b.heightAt(x,z)).find(v=>v!=null) ?? null; },
  nearestSeat(...args) { return current().nearestSeat(...args); },
  cameraRootAt(...args) { return current().cameraRootAt(...args); },
  resolveCamera(...args) { return current().resolveCamera(...args); },
  clampCamera(...args) { return current().clampCamera(...args); }
 };
}
