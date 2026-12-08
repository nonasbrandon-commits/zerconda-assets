// Natural arm hang for the shared avatars: animation clips made for other rigs
// bring the upper arms in against the ribs, so the arms look sunk into the
// torso from behind. Each frame, just before drawing, both upper arms are
// swung a few degrees out from the body, then restored after the frame.
(() => {
  const ANGLE = .14;                     // upper arms: about 4 degrees out
  const DROOP = .15;                      // collarbones: about 11 degrees down, for a natural shoulder slope
  let arms = [];
  const perScene = new WeakMap();
  function scan(scene) {
    const arms = [];
    scene.traverse(o => {
      const nm = o.name.replace(/[ _]/g, "");
      const kind = /upperarm$/i.test(nm) ? "arm" : /clavicle/i.test(nm) ? "clav" : null;
      if (!o.isBone || !kind) return;
      let root = o, shared = false;
      while (root.parent) { if (root.userData?.sharedAvatar || root.userData?.localPlayer) shared = true; root = root.parent; if (root.isScene) break; }
      const fore = o.children.find(c => c.isBone);
      if (shared && fore) arms.push({bone: o, fore, kind, saved: null});
    });
    arms.sort((x, y) => (x.kind === "clav" ? 0 : 1) - (y.kind === "clav" ? 0 : 1));
    return arms;
  }
  function before(renderer, scene) {
    const now = performance.now();
    let st = perScene.get(scene);
    if (!st || now - st.at > 2000) { st = {at: now, arms: scan(scene)}; perScene.set(scene, st); }
    arms = st.arms;
    for (const a of arms) {
      const b = a.bone; if (!b.parent) continue;
      const V = b.position.constructor, Q = b.quaternion.constructor;
      const p = b.getWorldPosition(new V()), e = a.fore.getWorldPosition(new V());
      // body centre line: the nearest ancestor that is not part of this arm chain
      let spine = b.parent; for (let i = 0; i < 2 && spine.parent?.isBone; i++) spine = spine.parent;
      const c = spine.getWorldPosition(new V());
      const side = p.clone().sub(c); side.y = 0; if (side.lengthSq() < 1e-6) continue; side.normalize();
      const dir = e.clone().sub(p).normalize();
      const target = a.kind === "clav" ? new V(0, -1, 0) : side;
      const axis = new V().crossVectors(dir, target); if (axis.lengthSq() < 1e-6) continue; axis.normalize();
      const q = new Q().setFromAxisAngle(axis, a.kind === "clav" ? DROOP : ANGLE);
      const wq = b.getWorldQuaternion(new Q()), pq = b.parent.getWorldQuaternion(new Q());
      a.saved = b.quaternion.clone();
      b.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
      b.updateMatrixWorld(true);
    }
  }
  function after() {
    for (const a of [...arms].reverse()) if (a.saved) { a.bone.quaternion.copy(a.saved); a.saved = null; a.bone.updateMatrixWorld(true); }
  }
  const hookedScenes = new WeakSet();
  function hook(scene) {
    if (!scene || hookedScenes.has(scene)) return;
    hookedScenes.add(scene);
    const ob = scene.onBeforeRender, oa = scene.onAfterRender;
    scene.onBeforeRender = function (...args) { try { before(args[0], this); } catch {} return ob?.apply(this, args); };
    scene.onAfterRender = function (...args) { const r = oa?.apply(this, args); try { after(); } catch {} return r; };
  }
  globalThis.zercondaArmHang = hook;   // the profile preview calls this with its own scene
  setInterval(() => hook(globalThis.zercondaViewerScene), 500);
})();
