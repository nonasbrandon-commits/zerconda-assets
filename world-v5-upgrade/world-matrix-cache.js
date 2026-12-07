// Skips matrix work for objects that did not move since the last frame.
//
// three.js recomposes every object's local matrix and multiplies it into the
// world matrix on every frame, even for buildings, trees and props that never
// move. The world has more than 60,000 objects, so this alone costs several
// milliseconds per frame. This version remembers the position, rotation and
// scale each matrix was built from and only rebuilds it when one of them
// changed, when a parent changed, or when code asked for an update. Objects
// that manage their own matrix (matrixAutoUpdate off) keep the stock
// behaviour of being refreshed every frame.
export function installMatrixCache(scene) {
 const proto = Object.getPrototypeOf(Object.getPrototypeOf(scene));
 if (!proto || proto.__zercondaMatrixCache || typeof proto.updateMatrixWorld !== "function" || typeof proto.updateMatrix !== "function") return false;
 proto.__zercondaMatrixCache = true;
 const compose = proto.updateMatrix;
 // updateMatrix() is also reached through getWorldPosition() and friends on
 // every ancestor, which would mark the whole scene dirty each frame. It now
 // only rebuilds, and only flags the world matrix, when the values changed.
 proto.updateMatrix = function updateMatrix() {
  const p = this.position, q = this.quaternion, s = this.scale;
  let c = this.__zmc;
  if (c !== undefined && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
  compose.call(this);
  if (c === undefined) c = this.__zmc = new Float64Array(10);
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
 };
 proto.updateMatrixWorld = function updateMatrixWorld(force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  else force = true;
  if (this.matrixWorldNeedsUpdate || force) {
   if (this.parent === null) this.matrixWorld.copy(this.matrix);
   else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
   this.matrixWorldNeedsUpdate = false;
   force = true;
  }
  const children = this.children;
  for (let i = 0, l = children.length; i < l; i++) {
   const child = children[i];
   if (child.matrixWorldAutoUpdate === true || force === true) child.updateMatrixWorld(force);
  }
 };
 return true;
}
