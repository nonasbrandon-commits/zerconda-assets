export const brickNorthSite = {
 id: 'brick-north', name: 'Brick Apartments North',
 x: -650, z: -526, width: 34, depth: 20, height: 45.4,
 entry: { x: -632, z: -526 }
};

export function combineBrickExteriors(south, north) {
 return {
  root: south.root, northRoot: north.root, site: south.site, buildings: [south, north],
  heightAt: (x, z) => south.heightAt(x, z) ?? north.heightAt(x, z),
  canWalk: (x, z, vehicle) => south.canWalk(x, z, vehicle) ?? north.canWalk(x, z, vehicle),
  blocks: (x, z) => south.blocks(x, z) || north.blocks(x, z)
 };
}

export function combineStarterApartments(south, north) {
 const current = () => south.active || south.riding ? south : north.active || north.riding ? north : south;
 const access = south.access;
 return {
  access,
  get homeSite() { return access.provision().buildingId === brickNorthSite.id ? brickNorthSite : south.site; },
  get root() { return current().root; },
  get mode() { return current().mode; },
  get active() { return current().active; },
  get riding() { return current().riding; },
  get homeRecord() { return access.provision(); },
  get ownerLabel() { return current().ownerLabel; },
  visitMine() {
   const target = access.provision().buildingId === brickNorthSite.id ? north : south;
   (target === south ? north : south).leave();
   target.visitMine();
  },
  leave(teleport) {
   const active = current();
   (active === south ? north : south).leave();
   active.leave(teleport);
  },
  update(dt) { south.update(dt); north.update(dt); },
  canWalk(x, z, vehicle) { return current().mode === 'home' ? current().canWalk(x, z, vehicle) : south.canWalk(x, z, vehicle) ?? north.canWalk(x, z, vehicle); },
  heightAt(x, z) { return current().mode === 'home' ? current().heightAt(x, z) : south.heightAt(x, z) ?? north.heightAt(x, z); },
  nearestSeat(...args) { return current().nearestSeat(...args); },
  cameraRootAt(...args) { return current().cameraRootAt(...args); },
  resolveCamera(...args) { return current().resolveCamera(...args); },
  clampCamera(...args) { return current().clampCamera(...args); }
 };
}
