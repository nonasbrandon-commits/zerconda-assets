"""Build the Zerconda male base body from MPFB (MakeHuman, CC0).

Output: male_base.glb with
  * one skinned body mesh (helper geometry removed)
  * morph targets for build, age, heritage and face/body detail sliders
  * the game_engine skeleton renamed to the names the game's clips use
"""
import bpy, bmesh, addon_utils, importlib, os, gzip, json
import numpy as np

addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
def imp(mod, key): return getattr(importlib.import_module("bl_ext.user_default.mpfb." + mod), key)
HumanService = imp("services.humanservice", "HumanService")
TargetService = imp("services.targetservice", "TargetService")
HOP = imp("entities.objectproperties", "HumanObjectProperties")
TARGETS = "/home/claude/mpfb2/src/mpfb/data/targets"
OUT = os.environ.get("OUT", "/home/claude/base/male_base.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
h = HumanService.create_human()
NEUTRAL = {"gender": 1.0, "age": 0.5, "muscle": 0.5, "weight": 0.5, "height": 0.5, "proportions": 0.5,
           "african": 1 / 3, "asian": 1 / 3, "caucasian": 1 / 3}

def set_macro(values):
    for k, v in values.items():
        HOP.set_value(k, v, entity_reference=h)
    TargetService.reapply_macro_details(h)

def coords():
    # Evaluated shape (all shape keys), with the armature not yet added.
    for m in h.modifiers: m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    ev = h.evaluated_get(dg)
    me = ev.to_mesh()
    out = np.array([v.co[:] for v in me.vertices])
    ev.to_mesh_clear()
    return out

set_macro(NEUTRAL)
P0 = coords()
print('keys', [(k.name, round(k.value,3)) for k in h.data.shape_keys.key_blocks])
macro_keys = {}
variants = {
    "build_thin": {"weight": 0.0}, "build_heavy": {"weight": 1.0},
    "muscle_low": {"muscle": 0.0}, "muscle_high": {"muscle": 1.0},
    "age_young": {"age": 0.1875}, "age_old": {"age": 0.875},
    "heritage_african": {"african": 1.0, "asian": 0.0, "caucasian": 0.0},
    "heritage_asian": {"african": 0.0, "asian": 1.0, "caucasian": 0.0},
    "heritage_european": {"african": 0.0, "asian": 0.0, "caucasian": 1.0},
    "proportions_ideal": {"proportions": 1.0},
}
for name, change in variants.items():
    set_macro({**NEUTRAL, **change})
    macro_keys[name] = coords() - P0
set_macro(NEUTRAL)
# Remove any overall size change from the macro shapes so the skeleton built
# for the neutral body still lines up; height is a separate uniform scale.
foot = np.array([0.0, 0.0, P0[:, 2].min()])
rel = P0 - foot
for name, d in macro_keys.items():
    # Fit the height change only (Blender Z); a uniform fit also removed the
    # width a heavier build gains, which left heavy presets looking slim.
    s_fit = float((rel[:, 2] * d[:, 2]).sum() / (rel[:, 2] * rel[:, 2]).sum())
    macro_keys[name] = d - s_fit * rel
    print("macro", name, "removed scale", round(1 + s_fit, 4), "max delta", round(float(np.abs(macro_keys[name]).max()), 4))

# Regional detail targets (plain MakeHuman .target files: index dx dy dz).
def read_target(rel):
    d = np.zeros_like(P0)
    with gzip.open(os.path.join(TARGETS, rel), "rt") as f:
        for line in f:
            p = line.split()
            if len(p) == 4 and not line.startswith("#"):
                d[int(p[0])] = (float(p[1]), float(p[2]), float(p[3]))
    return d

detail = {}
pairs = {
    "nose_width": ("nose/nose-scale-horiz-decr", "nose/nose-scale-horiz-incr"),
    "nose_length": ("nose/nose-scale-vert-decr", "nose/nose-scale-vert-incr"),
    "nose_bridge": ("nose/nose-hump-decr", "nose/nose-hump-incr"),
    "nose_tip": ("nose/nose-point-down", "nose/nose-point-up"),
    "nostrils": ("nose/nose-flaring-decr", "nose/nose-flaring-incr"),
    "jaw_width": ("chin/chin-jaw-drop-decr", "chin/chin-jaw-drop-incr"),
    "chin_width": ("chin/chin-width-decr", "chin/chin-width-incr"),
    "chin_height": ("chin/chin-height-decr", "chin/chin-height-incr"),
    "chin_forward": ("chin/chin-prominent-decr", "chin/chin-prominent-incr"),
    "cheek_volume": ("cheek/l-cheek-volume-decr|cheek/r-cheek-volume-decr", "cheek/l-cheek-volume-incr|cheek/r-cheek-volume-incr"),
    "cheekbones": ("cheek/l-cheek-bones-decr|cheek/r-cheek-bones-decr", "cheek/l-cheek-bones-incr|cheek/r-cheek-bones-incr"),
    "eye_size": ("eyes/l-eye-scale-decr|eyes/r-eye-scale-decr", "eyes/l-eye-scale-incr|eyes/r-eye-scale-incr"),
    "eye_height": ("eyes/l-eye-trans-down|eyes/r-eye-trans-down", "eyes/l-eye-trans-up|eyes/r-eye-trans-up"),
    "eye_spacing": ("eyes/l-eye-trans-in|eyes/r-eye-trans-in", "eyes/l-eye-trans-out|eyes/r-eye-trans-out"),
    "brow_ridge": ("eyebrows/eyebrows-trans-down", "eyebrows/eyebrows-trans-up"),
    "lips": ("mouth/mouth-lowerlip-volume-decr|mouth/mouth-upperlip-volume-decr", "mouth/mouth-lowerlip-volume-incr|mouth/mouth-upperlip-volume-incr"),
    "mouth_width": ("mouth/mouth-scale-horiz-decr", "mouth/mouth-scale-horiz-incr"),
    "ears": ("ears/l-ear-scale-decr|ears/r-ear-scale-decr", "ears/l-ear-scale-incr|ears/r-ear-scale-incr"),
    "head_round": ("head/head-round", "head/head-square"),
    "head_width": ("head/head-scale-horiz-decr", "head/head-scale-horiz-incr"),
    "forehead": ("forehead/forehead-scale-vert-decr", "forehead/forehead-scale-vert-incr"),
    "neck_thickness": ("neck/neck-scale-horiz-decr", "neck/neck-scale-horiz-incr"),
    "shoulders": ("torso/torso-scale-horiz-decr", "torso/torso-scale-horiz-incr"),
    "belly": ("stomach/stomach-pregnant-decr", "stomach/stomach-pregnant-incr"),
}
missing = []
for name, (lo, hi) in pairs.items():
    for side, spec in (("low", lo), ("high", hi)):
        total = np.zeros_like(P0); ok = True
        for rel in spec.split("|"):
            path = rel + ".target.gz"
            if not os.path.exists(os.path.join(TARGETS, path)):
                ok = False; missing.append(path); break
            total += read_target(path)
        if ok:
            detail[f"{name}_{side}"] = total
# Composite: soft body fat around the waist, hips, chest, limbs and neck.
composites = {
    "muscle_bulk": {"torso/torso-muscle-pectoral-incr": 1, "torso/torso-muscle-dorsi-incr": 1, "torso/measure-bust-circ-incr": .35,
                    "arms/l-upperarm-muscle-incr": 1, "arms/r-upperarm-muscle-incr": 1, "arms/l-upperarm-shoulder-muscle-incr": 1,
                    "arms/r-upperarm-shoulder-muscle-incr": 1, "arms/l-lowerarm-muscle-incr": .8, "arms/r-lowerarm-muscle-incr": .8,
                    "legs/l-upperleg-muscle-incr": .7, "legs/r-upperleg-muscle-incr": .7, "legs/l-lowerleg-muscle-incr": .6,
                    "legs/r-lowerleg-muscle-incr": .6, "neck/measure-neck-circ-incr": .4},
    "body_fat": {"torso/measure-waist-circ-incr": 1.0, "torso/measure-hips-circ-incr": .55, "torso/measure-bust-circ-incr": .45,
                 "torso/measure-underbust-circ-incr": .5, "arms/l-upperarm-fat-incr": 1, "arms/r-upperarm-fat-incr": 1,
                 "arms/l-lowerarm-fat-incr": .6, "arms/r-lowerarm-fat-incr": .6, "legs/l-upperleg-fat-incr": 1,
                 "legs/r-upperleg-fat-incr": 1, "legs/l-lowerleg-fat-incr": .6, "legs/r-lowerleg-fat-incr": .6,
                 "neck/neck-double-incr": .7, "neck/measure-neck-circ-incr": .6, "buttocks/buttocks-volume-incr": .4},
}
for name, parts in composites.items():
    total = np.zeros_like(P0)
    for rel, w in parts.items():
        path = rel + ".target.gz"
        if not os.path.exists(os.path.join(TARGETS, path)): missing.append(path); continue
        total += w * read_target(path)
    detail[name] = total
print("missing targets:", missing)
# Community arm shape targets (Arms 01 pack, Mindfront, CC0): plain .target files.
EXTRA = os.environ.get("ARMS01", "/home/claude/inbox/arms01/targets/arms")
for name, fn in {"arm_upper_shape": "mindfront_arm_upper_shape", "arm_lower_shape": "mindfront_arm_lower_shape",
                 "wrist_bone": "mindfront_arm_wrist_ulna", "armpit_shape": "mindfront_armpit"}.items():
    path = os.path.join(EXTRA, fn + ".target")
    if not os.path.exists(path):
        missing.append(path); continue
    d = np.zeros_like(P0)
    for line in open(path):
        p = line.split()
        if len(p) == 4 and not line.startswith("#"):
            d[int(p[0])] = (float(p[1]), float(p[2]), float(p[3]))
    detail[name] = d
print("extra targets ok", [k for k in detail if k.startswith(("arm_", "wrist", "armpit"))])

# MakeHuman targets are Y-up decimetres; Blender is Z-up metres.
M = np.array([[.1, 0, 0], [0, 0, .1], [0, -.1, 0]])
for k in detail:
    detail[k] = detail[k] @ M

# Reset shape keys: neutral basis + our keys.
h.shape_key_clear()
for v, co in zip(h.data.vertices, P0):
    v.co = co
basis = h.shape_key_add(name="Basis")
for name, d in {**macro_keys, **detail}.items():
    kb = h.shape_key_add(name=name, from_mix=False)
    for v, co in zip(kb.data, P0 + d):
        v.co = co
    kb.value = 0.0

rig = HumanService.add_builtin_rig(h, "game_engine")
# Mindfront eyebrows (Eyebrows 01 pack, CC0): fitted to the neutral body here,
# exported to their own file; build_avatar.mjs rigs them from the body.
import os as _os
BROWS = _os.environ.get("BROWS_DIR")
brow_objs = []
if BROWS:
    for name in ["05", "06", "07", "08", "11", "14"]:
        path = f"{BROWS}/mindfront_eyebrows_{name}/mindfront_eyebrows_{name}.mhclo"
        o = HumanService.add_mhclo_asset(path, h, asset_type="Eyebrows", subdiv_levels=0, material_type="MAKESKIN",
                                         set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
        o.name = o.data.name = f"zm_brows_{name}"
        brow_objs.append(o)
    print("brows", [(o.name, len(o.data.vertices)) for o in brow_objs])
# MakeHuman system hair (CC0), fitted the same way and exported with the brows.
HAIR = _os.environ.get("HAIR_DIR")
if HAIR:
    for name in ["short01", "short02", "short04", "afro01"]:
        o = HumanService.add_mhclo_asset(f"{HAIR}/{name}/{name}.mhclo", h, asset_type="Hair", subdiv_levels=0, material_type="MAKESKIN",
                                         set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
        o.name = o.data.name = f"zm_hair_{name}"
        brow_objs.append(o)
    print("hair added")
# Drop helper geometry (eyes/teeth/hair helpers) and keep the visible body.
body_group = h.vertex_groups.get("body").index
bpy.context.view_layer.objects.active = h
bm = bmesh.new(); bm.from_mesh(h.data)
deform = bm.verts.layers.deform.verify()
kill = [v for v in bm.verts if body_group not in v[deform]]
bmesh.ops.delete(bm, geom=kill, context="VERTS")
bm.to_mesh(h.data); bm.free()
for m in list(h.modifiers):
    if m.type == "MASK":
        h.modifiers.remove(m)
# Rename bones to the game's skeleton names.
rename = {"upperarm_l": "Bip01_L_UpperArm", "lowerarm_l": "Bip01_L_Forearm", "hand_l": "Bip01_L_Hand",
          "upperarm_r": "Bip01_R_UpperArm", "lowerarm_r": "Bip01_R_Forearm", "hand_r": "Bip01_R_Hand",
          "neck_01": "Bip01_Neck", "head": "Bip01_Head", "thigh_l": "Bip01_L_Thigh", "calf_l": "Bip01_L_Calf",
          "foot_l": "Bip01_L_Foot", "thigh_r": "Bip01_R_Thigh", "calf_r": "Bip01_R_Calf", "foot_r": "Bip01_R_Foot"}
for old, new in rename.items():
    b = rig.data.bones.get(old)
    if b: b.name = new  # vertex groups follow bone renames
h.name = "Body"; h.data.name = "Body"; rig.name = "Armature"
print("verts", len(h.data.vertices), "keys", len(h.data.shape_keys.key_blocks))
bpy.ops.object.select_all(action="SELECT")
for o in brow_objs: o.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_morph=True,
                          export_morph_normal=False, export_apply=False, export_yup=True, use_selection=True)
print("wrote", OUT)
if brow_objs:
    bpy.ops.object.select_all(action="DESELECT")
    for o in brow_objs:
        o.parent = None  # world space as fitted
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT.replace(".glb", "_brows.glb"), export_format="GLB", export_animations=False,
                              export_morph=False, export_apply=True, export_yup=True, use_selection=True, export_skins=False)
    print("wrote brows")
