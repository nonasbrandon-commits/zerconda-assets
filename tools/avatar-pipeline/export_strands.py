"""Export MPFB hair-editor grooms (MakeHuman community, CC0) as resampled strands
fitted to the Zerconda male neutral body.

Each groom is evaluated (its geometry-node modifiers applied), every strand is
resampled to K points, strands are thinned to a budget, and each strand is
moved from the authoring body to the male body by the displacement of the body
surface under its root. Output: JSON in glTF space (Y up, metres).
"""
import bpy, addon_utils, importlib, json, sys
import numpy as np
from mathutils.kdtree import KDTree

BLEND = sys.argv[sys.argv.index("--") + 1]
OUT = sys.argv[sys.argv.index("--") + 2]
import os
GROOMS = json.loads(os.environ["GROOMS"]) if os.environ.get("GROOMS") else {  # name: (strand budget, points per strand)
    "wild_beard": (4200, 7),
    "wild_moustache": (900, 6),
    "wild_thick_beard": (7000, 7),
    "wild_thick_moustache": (1400, 6),
    "wild_eyebrow": (824, 5),
    "wild_thick_eyebrow": (1490, 5),
}

addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
def imp(mod, key): return getattr(importlib.import_module("bl_ext.user_default.mpfb." + mod), key)
HS = imp("services.humanservice", "HumanService")
TS = imp("services.targetservice", "TargetService")
HOP = imp("entities.objectproperties", "HumanObjectProperties")

bpy.ops.wm.open_mainfile(filepath=BLEND)
dg = bpy.context.evaluated_depsgraph_get()

def body(values):
    h = HS.create_human()
    for k, v in values.items(): HOP.set_value(k, v, entity_reference=h)
    TS.reapply_macro_details(h)
    d = bpy.context.evaluated_depsgraph_get(); d.update()
    ev = h.evaluated_get(d); me = ev.to_mesh()
    P = np.array([v.co[:] for v in me.vertices]); ev.to_mesh_clear()
    return P

P_default = body({})
P_male = body({"gender": 1.0, "age": 0.5, "muscle": 0.5, "weight": 0.5, "height": 0.5, "proportions": 0.5,
               "african": 1 / 3, "asian": 1 / 3, "caucasian": 1 / 3})
D = P_male - P_default
kd = KDTree(len(P_default))
for i, p in enumerate(P_default): kd.insert(p, i)
kd.balance()

def resample(points, k):
    seg = np.linalg.norm(np.diff(points, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    if s[-1] < 1e-6: return None
    t = np.linspace(0, s[-1], k)
    return np.stack([np.interp(t, s, points[:, c]) for c in range(3)], 1)

rng = np.random.default_rng(7)
out = {}
for name, (budget, k) in GROOMS.items():
    ob = bpy.data.objects[name].evaluated_get(dg)
    c = ob.data
    pos = np.array([p.position[:] for p in c.points])
    starts = [cu.first_point_index for cu in c.curves]
    sizes = [cu.points_length for cu in c.curves]
    order = rng.permutation(len(starts))[:budget]
    strands = []
    for i in sorted(order):
        pts = resample(pos[starts[i]:starts[i] + sizes[i]], k)
        if pts is None: continue
        near = kd.find_n(pts[0], 4)
        w = np.array([1 / (d + 1e-6) for _, _, d in near]); w /= w.sum()
        shift = sum(wi * D[idx] for wi, (_, idx, _) in zip(w, near))
        pts = pts + shift
        # Blender Z-up -> glTF Y-up
        pts = np.stack([pts[:, 0], pts[:, 2], -pts[:, 1]], 1)
        strands.append(np.round(pts, 5).tolist())
    out[name] = strands
    print(name, "strands", len(strands), "of", len(starts))
json.dump(out, open(OUT, "w"))
print("wrote", OUT)
