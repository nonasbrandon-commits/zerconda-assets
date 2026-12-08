// Natural arm hang for the shared avatars: animation clips made for other rigs
// bring the upper arms in against the ribs, so the arms look sunk into the
// torso from behind. Each frame, just before drawing, both upper arms are
// swung a few degrees out from the body, then restored after the frame.
(() => {
  const ANGLE = .13;                     // about 7.5 degrees
  let arms = [], lastScan = 0, hooked = null;
  function scan(scene) {
    arms = [];
    scene.traverse(o => {
      if (!o.isBone || !/upper_?arm$|upperarm$/i.test(o.name.replace(/[ _]/g, "_"))) return;
      let root = o, shared = false;
      while (root.parent) { if (root.userData?.sharedAvatar || root.userData?.localPlayer) shared = true; root = root.parent; if (root.isScene) break; }
      const fore = o.children.find(c => c.isBone);
      if (shared && fore) arms.push({bone: o, fore, saved: null});
    });
  }
  function before(renderer, scene) {
    const now = performance.now();
    if (now - lastScan > 2000) { lastScan = now; scan(scene); }
    for (const a of arms) {
      const b = a.bone; if (!b.parent) continue;
      const V = b.position.constructor, Q = b.quaternion.constructor;
      const p = b.getWorldPosition(new V()), e = a.fore.getWorldPosition(new V());
      // body centre line: the nearest ancestor that is not part of this arm chain
      let spine = b.parent; for (let i = 0; i < 2 && spine.parent?.isBone; i++) spine = spine.parent;
      const c = spine.getWorldPosition(new V());
      const side = p.clone().sub(c); side.y = 0; if (side.lengthSq() < 1e-6) continue; side.normalize();
      const dir = e.clone().sub(p).normalize();
      const axis = new V().crossVectors(dir, side); if (axis.lengthSq() < 1e-6) continue; axis.normalize();
      const q = new Q().setFromAxisAngle(axis, ANGLE);
      const wq = b.getWorldQuaternion(new Q()), pq = b.parent.getWorldQuaternion(new Q());
      a.saved = b.quaternion.clone();
      b.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
      b.updateMatrixWorld(true);
    }
  }
  function after() {
    for (const a of arms) if (a.saved) { a.bone.quaternion.copy(a.saved); a.saved = null; a.bone.updateMatrixWorld(true); }
  }
  setInterval(() => {
    const scene = globalThis.zercondaViewerScene;
    if (!scene || hooked === scene) return;
    hooked = scene;
    const ob = scene.onBeforeRender, oa = scene.onAfterRender;
    scene.onBeforeRender = function (...args) { try { before(...args); } catch {} return ob?.apply(this, args); };
    scene.onAfterRender = function (...args) { const r = oa?.apply(this, args); try { after(); } catch {} return r; };
  }, 500);
})();
