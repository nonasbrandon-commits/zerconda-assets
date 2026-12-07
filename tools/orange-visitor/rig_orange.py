# Rig the Needle orange-top visitor scan (restore50, CC BY 4.0) with a
# Mixamo-style skeleton, lower her raised right arm, and retarget a walk.
# Run: bvenv/bin/python rig_orange.py -- guest_plain.glb walk_source.glb out.glb
import bpy, bmesh, sys, math, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion

args = sys.argv[sys.argv.index('--') + 1:]
SRC, WALK, OUT = args[:3]
STAGE = args[3] if len(args) > 3 else 'all'
H = 1.70

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def B(p):  # three.js (x, y up, z front) -> blender (x, -z, y)
    return Vector((p[0], -p[2], p[1]))

# ---------- import + normalise the scan ----------
bpy.ops.import_scene.gltf(filepath=SRC)
meshes = [o for o in sc.objects if o.type == 'MESH']
for o in sc.objects: o.select_set(False)
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = 'Orange visitor'
for o in list(sc.objects):
    if o != body: bpy.data.objects.remove(o)
body.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
V = np.array([v.co[:] for v in body.data.vertices])
mn, mx = V.min(0), V.max(0)
s = H / (mx[2] - mn[2])
c = (mn + mx) / 2
for v in body.data.vertices:
    v.co = Vector(((v.co.x - c[0]) * s, (v.co.y - c[1]) * s, (v.co.z - mn[2]) * s))
body.data.update()
# merge the split seam between the two source chunks, then lighten the mesh
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(body.data); bm.free()
dec = body.modifiers.new('dec', 'DECIMATE'); dec.ratio = 0.55
bpy.ops.object.modifier_apply(modifier='dec')
print('verts after decimate', len(body.data.vertices))

# three-style coordinates for the joint heuristics
T = np.array([(v.co.x, v.co.z, -v.co.y) for v in body.data.vertices])

# ---------- replace the raised left arm with a mirror of the hanging right arm ----------
def seg_d(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t
RA = {'Arm': np.array([.14, 1.345, -.02]), 'ForeArm': np.array([.228, 1.27, .163]), 'Hand': np.array([.163, 1.437, .06]), 'End': np.array([.095, 1.53, .0])}
d1, t1 = seg_d(T, RA['Arm'], RA['ForeArm']); d2, _ = seg_d(T, RA['ForeArm'], RA['Hand']); d3, _ = seg_d(T, RA['Hand'], RA['End'])
shoulderL = ((T[:, 0] > .105) & (T[:, 1] > .985) & (T[:, 1] < 1.44)) | ((T[:, 0] > .085) & (T[:, 1] >= 1.44) & (T[:, 1] < 1.64) & (T[:, 2] > -.09))
raised = shoulderL | ((d1 < .072) & (T[:, 0] > .105)) | (d2 < .066) | ((d3 < .068) & (T[:, 0] > .07) & (T[:, 2] > -.035))
HR = {'Arm': np.array([-.135, 1.34, -.03]), 'ForeArm': np.array([-.23, 1.07, -.045]), 'Hand': np.array([-.23, .79, .035])}
HR['End'] = HR['Hand'] + (HR['Hand'] - HR['ForeArm']) / np.linalg.norm(HR['Hand'] - HR['ForeArm']) * .1
e1, u1 = seg_d(T, HR['Arm'], HR['ForeArm']); e2, _ = seg_d(T, HR['ForeArm'], HR['Hand']); e3, _ = seg_d(T, HR['Hand'], HR['End'])
hanging = ((T[:, 0] < -.105) & (T[:, 1] > .985) & (T[:, 1] < 1.44)) | ((T[:, 0] < -.085) & (T[:, 1] >= 1.44) & (T[:, 1] < 1.64) & (T[:, 2] > -.09)) | ((((e1 < .07) & (u1 > .22)) | (e2 < .06) | (e3 < .06)) & (T[:, 0] < -.168))
print('raised arm verts', int(raised.sum()), 'hanging arm verts', int(hanging.sum()))
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
src_faces = [f for f in bm.faces if all(hanging[v.index] for v in f.verts)]
dup = bmesh.ops.duplicate(bm, geom=src_faces)
new_verts = [g for g in dup['geom'] if isinstance(g, bmesh.types.BMVert)]
new_faces = [g for g in dup['geom'] if isinstance(g, bmesh.types.BMFace)]
for v in new_verts: v.co.x = -v.co.x
bmesh.ops.reverse_faces(bm, faces=new_faces)
dead = [v for v in bm.verts if v.index < len(raised) and v.index >= 0 and v not in set(new_verts) and raised[v.index]]
bmesh.ops.delete(bm, geom=dead, context='VERTS')
newset = set(v for v in new_verts if v.is_valid)
bnd_new = [v for v in newset if v.is_boundary]
bnd_old = [v for v in bm.verts if v.is_boundary and v not in newset and v.co.x > .08]
from mathutils import kdtree
kd = kdtree.KDTree(len(bnd_old))
for i, v in enumerate(bnd_old): kd.insert(v.co, i)
kd.balance()
snapped = 0
for v in bnd_new:
    co, i, dist = kd.find(v.co)
    if i is not None and dist < .02: v.co = co; snapped += 1
bmesh.ops.remove_doubles(bm, verts=bnd_new + bnd_old, dist=1e-6)
print('seam verts snapped', snapped)
# drop small loose islands (scraps of the old raised arm)
bm.verts.ensure_lookup_table()
seen = set(); small = []
for v0 in bm.verts:
    if v0 in seen: continue
    stack = [v0]; comp = []; seen.add(v0)
    while stack:
        v = stack.pop(); comp.append(v)
        for e in v.link_edges:
            w = e.other_vert(v)
            if w not in seen: seen.add(w); stack.append(w)
    if len(comp) < 400 and any(v.co.x > .08 for v in comp): small += comp
bmesh.ops.delete(bm, geom=small, context='VERTS')
print('island verts removed', len(small))
bm.to_mesh(body.data); bm.free()
T = np.array([(v.co.x, v.co.z, -v.co.y) for v in body.data.vertices])
print('verts after arm swap', len(T))

def centroid(mask, fallback):
    return T[mask].mean(0) if mask.sum() else np.array(fallback)

J = {}
for side, X in (('Right', -1), ('Left', 1)):
    hip = np.array([0.095 * X if X > 0 else -0.085, 0.87, -0.015])
    knee = centroid((T[:, 1] > .41) & (T[:, 1] < .51) & (T[:, 0] * X > .025) & (T[:, 0] * X < .23), [X * .1, .46, 0])
    ankle = centroid((T[:, 1] > .08) & (T[:, 1] < .13) & (T[:, 0] * X > .025) & (T[:, 0] * X < .23), [X * .11, .1, 0])
    sole = (T[:, 1] < .05) & (T[:, 0] * X > .0) & (T[:, 0] * X < .25)
    toe = T[sole][T[sole][:, 2] > np.quantile(T[sole][:, 2], .80)].mean(0) if sole.sum() else ankle + [0, -.07, .12]
    toe[1] = .03
    ankle[2] = min(ankle[2], toe[2] - .09)
    J[side + 'UpLeg'] = hip; J[side + 'Leg'] = knee; J[side + 'Foot'] = ankle; J[side + 'ToeBase'] = toe
    J[side + 'ToeEnd'] = toe + np.array([0, 0, .06])

def torso(y):
    m = (np.abs(T[:, 1] - y) < .02) & (np.abs(T[:, 0]) < .12)
    p = T[m].mean(0) if m.sum() else np.array([0, y, 0])
    p[0] = 0; p[1] = y
    return p

J['Hips'] = np.array([0, .93, -.03]); J['Spine'] = np.array([0, 1.03, -.025]); J['Spine1'] = np.array([0, 1.14, -.025]); J['Spine2'] = np.array([0, 1.25, -.03])
J['Neck'] = np.array([0, 1.43, -.045]); J['Head'] = np.array([0, 1.53, -.02]); J['HeadTop'] = J['Head'] + np.array([0, .17, .01])
# arms: Right (-x) hangs, Left (+x) is raised to the ear in the scan
J['RightShoulder'] = np.array([-.03, 1.38, -.03]); J['LeftShoulder'] = np.array([.03, 1.38, -.03])
J['RightArm'] = np.array([-.135, 1.34, -.03]); J['RightForeArm'] = np.array([-.23, 1.07, -.045]); J['RightHand'] = np.array([-.23, .79, .035])
J['LeftArm'] = J['RightArm'] * [-1, 1, 1]; J['LeftForeArm'] = J['RightForeArm'] * [-1, 1, 1]; J['LeftHand'] = J['RightHand'] * [-1, 1, 1]
d = J['RightHand'] - J['RightForeArm']
J['RightHandEnd'] = J['RightHand'] + d / np.linalg.norm(d) * .09
J['LeftHandEnd'] = J['RightHandEnd'] * [-1, 1, 1]
print('JOINTS', json.dumps({k: [round(float(x), 3) for x in v] for k, v in J.items()}))

# ---------- armature ----------
arm_data = bpy.data.armatures.new('Orange visitor rig')
rig = bpy.data.objects.new('Orange visitor rig', arm_data)
sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
chain = [  # name, head joint, tail joint, parent
    ('Hips', 'Hips', 'Spine', None), ('Spine', 'Spine', 'Spine1', 'Hips'), ('Spine1', 'Spine1', 'Spine2', 'Spine'),
    ('Spine2', 'Spine2', 'Neck', 'Spine1'), ('Neck', 'Neck', 'Head', 'Spine2'), ('Head', 'Head', 'HeadTop', 'Neck')]
for side in ('Left', 'Right'):
    chain += [(side + 'Shoulder', side + 'Shoulder', side + 'Arm', 'Spine2'), (side + 'Arm', side + 'Arm', side + 'ForeArm', side + 'Shoulder'),
              (side + 'ForeArm', side + 'ForeArm', side + 'Hand', side + 'Arm'), (side + 'Hand', side + 'Hand', side + 'HandEnd', side + 'ForeArm'),
              (side + 'UpLeg', side + 'UpLeg', side + 'Leg', 'Hips'), (side + 'Leg', side + 'Leg', side + 'Foot', side + 'UpLeg'),
              (side + 'Foot', side + 'Foot', side + 'ToeBase', side + 'Leg'), (side + 'ToeBase', side + 'ToeBase', side + 'ToeEnd', side + 'Foot')]
for name, h, t, p in chain:
    b = eb.new(name); b.head = B(J[h]); b.tail = B(J[t])
    if p: b.parent = eb[p]; b.use_connect = False
# roll: keep knees/elbows bending sensibly
for b in eb: b.roll = 0
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- weights ----------
for o in sc.objects: o.select_set(False)
body.select_set(True); rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_NAME')

# texture colour per vertex (base colour image) to tell hair from skin
mat = body.data.materials[0]
img = None
for n in mat.node_tree.nodes:
    if n.type == 'BSDF_PRINCIPLED':
        lk = n.inputs['Base Color'].links
        if lk and lk[0].from_node.type == 'TEX_IMAGE': img = lk[0].from_node.image
pix = np.array(img.pixels[:]).reshape(img.size[1], img.size[0], 4)
uvl = body.data.uv_layers.active.data
vuv = np.zeros((len(body.data.vertices), 2))
for poly in body.data.polygons:
    for li in poly.loop_indices:
        vuv[body.data.loops[li].vertex_index] = uvl[li].uv
px = np.clip((vuv[:, 0] % 1) * img.size[0], 0, img.size[0] - 1).astype(int)
py = np.clip((vuv[:, 1] % 1) * img.size[1], 0, img.size[1] - 1).astype(int)
col = pix[py, px, :3]
hair_ref = col[(T[:, 1] > 1.64)].mean(0)
skin_ref = col[(T[:, 0] < -.2) & (T[:, 1] > .9) & (T[:, 1] < 1.0)].mean(0)
is_hair = ((T[:, 1] > 1.36) & (np.abs(T[:, 0]) < .128)) | ((T[:, 1] > 1.36) & (T[:, 2] < -.03) & (np.abs(T[:, 0]) < .17))
print('hair', hair_ref, 'skin', skin_ref, 'hair verts', int(is_hair.sum()))

def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def seg(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t

names = [b.name for b in arm_data.bones]
N = len(T); W = np.zeros((N, len(names))); ix = {n: i for i, n in enumerate(names)}
x, y, z = T[:, 0], T[:, 1], T[:, 2]
# torso column by height
bands = [('Hips', .80), ('Spine', 1.03), ('Spine1', 1.14), ('Spine2', 1.25), ('Neck', 1.43), ('Head', 1.53)]
def torso_w(yy):
    out = np.zeros((len(yy), len(bands)))
    hs = [h for _, h in bands]
    for k in range(len(bands)):
        lo = hs[k - 1] if k else -1; hi = hs[k + 1] if k + 1 < len(bands) else 9
        up = sm(lo, hs[k], yy) if k else np.ones_like(yy)
        dn = 1 - sm(hs[k], hi, yy) if k + 1 < len(bands) else np.ones_like(yy)
        out[:, k] = np.minimum(up, dn)
    out /= out.sum(1, keepdims=True) + 1e-9
    return out
tw = torso_w(y)
for k, (n, _) in enumerate(bands): W[:, ix[n]] = tw[:, k]
# legs (below the hips): jQ-style bands, sides split by x with a soft centre
legs = sm(.93, .70, y)  # 1 below the skirt top
def chain_d(side):
    pts = [J[side + k] for k in ('UpLeg', 'Leg', 'Foot', 'ToeBase')]
    return np.min([seg(T, pts[k], pts[k + 1])[0] for k in range(3)], axis=0)
dL, dR = chain_d('Left'), chain_d('Right')
near = 1 / (1 + np.exp(-(dR - dL) / .008))  # 1 = closer to the left leg
side_l = np.where(y < .74, near, near * (1 - sm(.74, .86, y)) + sm(-.035, .035, x) * sm(.74, .86, y))  # 1 = Left (+x)
for side, f in (('Left', side_l), ('Right', 1 - side_l)):
    hip_w = sm(.70, .93, y)
    thigh = sm(.36, .55, y) * (1 - hip_w)
    foot = (1 - sm(.08, .16, y)) * (1 - hip_w)
    toe = foot * sm(J[side + 'Foot'][2] + .02, J[side + 'ToeBase'][2] - .005, z)
    foot = foot - toe
    shin = np.clip(1 - hip_w - thigh - foot - toe, 0, 1)
    for n, w in ((side + 'UpLeg', thigh), (side + 'Leg', shin), (side + 'Foot', foot), (side + 'ToeBase', toe)):
        W[:, ix[n]] += w * f * legs
W[:, [ix[n] for n, _ in bands]] *= (1 - legs * (1 - sm(.70, .93, y)))[:, None]

# arms: capsules around the bones
for side in ('Left', 'Right'):
    d1, t1 = seg(T, J[side + 'Arm'], J[side + 'ForeArm'])
    d2, t2 = seg(T, J[side + 'ForeArm'], J[side + 'Hand'])
    d3, t3 = seg(T, J[side + 'Hand'], J[side + 'HandEnd'])
    sgn = 1 if side == 'Left' else -1
    outside = sgn * x > .10
    r1, r2, r3 = .075, .062, .06
    w1 = (1 - sm(r1 * .75, r1, d1)); w2 = (1 - sm(r2 * .75, r2, d2)); w3 = (1 - sm(r3 * .75, r3, d3))
    arm = np.maximum(np.maximum(w1, w2), w3) * (outside | (d2 < r2) | (d3 < r3)) * ~is_hair
    arm *= ((y > 1.0) | (sgn * x > .205) | (np.minimum(d2, d3) < .03))
    arm = np.where(y < 1.16, (arm > .5).astype(float), arm)
    # bone shares by nearest segment, blended at the elbow and wrist
    dd = np.stack([d1, d2, d3], 1); share = np.exp(-(dd - dd.min(1, keepdims=True)) / .012); share /= share.sum(1, keepdims=True)
    # near the shoulder blend into the clavicle/torso
    sh = sm(.02, .10, np.linalg.norm(T - J[side + 'Arm'], axis=1))
    arm = arm * np.where(t1 < .35, .35 + .65 * sh, 1.0) if True else arm
    W *= (1 - arm)[:, None]
    for k, n in enumerate((side + 'Arm', side + 'ForeArm', side + 'Hand')):
        W[:, ix[n]] += arm * share[:, k]
    # shoulder pad of the torso follows the clavicle a little
    cl = (1 - sm(.04, .12, np.linalg.norm(T - J[side + 'Arm'], axis=1))) * (sgn * x > .05) * (y > 1.22) * ~is_hair * (1 - arm)
    W[:, ix['Spine2']] -= np.minimum(W[:, ix['Spine2']], cl * .6); W[:, ix[side + 'Shoulder']] += np.minimum(cl * .6, 1)
# hair follows the head, the long ends follow the upper back
hw = is_hair.astype(float)
W *= (1 - hw)[:, None]
W[:, ix['Head']] += hw * sm(1.30, 1.48, y)
W[:, ix['Neck']] += hw * (1 - sm(1.30, 1.48, y)) * sm(1.15, 1.32, y)
W[:, ix['Spine2']] += hw * (1 - sm(1.15, 1.32, y))
W = np.clip(W, 0, None); W /= W.sum(1, keepdims=True) + 1e-9
# the scan's arms are fused to the body where they touch it; cut those bridges
armw = W[:, [ix[n] for n in names if any(k in n for k in ('Arm', 'Hand'))]].sum(1)
bm = bmesh.new(); bm.from_mesh(body.data)
cut = [f for f in bm.faces if max(armw[v.index] for v in f.verts) - min(armw[v.index] for v in f.verts) > .25 and min(T[v.index, 1] for v in f.verts) < 1.16]
bmesh.ops.delete(bm, geom=cut, context='FACES_ONLY')
# close the openings left where the arms rested against the body (never scanned)
uv = bm.loops.layers.uv.active
old_faces = set(bm.faces)
bnd = [e for e in bm.edges if e.is_boundary]
bmesh.ops.holes_fill(bm, edges=bnd, sides=64)
filled = [f for f in bm.faces if f not in old_faces]
tri = bmesh.ops.triangulate(bm, faces=filled)['faces'] if filled else []
flip = []
for f in tri:
    ref = Vector((0, 0, 0))
    for e in f.edges:
        for g in e.link_faces:
            if g in old_faces: ref += g.normal
    if ref.length > 0 and f.normal.dot(ref) < 0: flip.append(f)
bmesh.ops.reverse_faces(bm, faces=flip)
print('filled faces flipped', len(flip))
for f in tri:
    # one texel per patch triangle: averaging UVs across islands lands on random
    # parts of the atlas (white skirt on skin), so copy a neighbour's UV instead
    pick = None
    for lp in f.loops:
        for l2 in lp.vert.link_loops:
            if l2.face in old_faces: pick = l2[uv].uv.copy(); break
        if pick is not None: break
    if pick is not None:
        for lp in f.loops: lp[uv].uv = pick
print('holes filled', len(filled), 'tris', len(tri))
# arm weight must form one piece per arm: scraps left on the hips and sides
# after the cut (scan surface where the arm rested) go back to the body
bm.verts.ensure_lookup_table()
arm_cols = [ix[n] for n in names if any(k in n for k in ('Arm', 'Hand'))]
isarm = armw > .5
seen = np.zeros(N, bool); scraps = 0
for side in ('Left', 'Right'):
    sgn = 1 if side == 'Left' else -1
    comps = []
    for s0 in np.where(isarm & ~seen & (sgn * x > 0))[0]:
        if seen[s0]: continue
        stack = [int(s0)]; seen[s0] = True; comp = []
        while stack:
            v = stack.pop(); comp.append(v)
            for e in bm.verts[v].link_edges:
                o = e.other_vert(bm.verts[v]).index
                if isarm[o] and not seen[o]: seen[o] = True; stack.append(o)
        comps.append(comp)
    comps.sort(key=len, reverse=True)
    for comp in [c for c in comps if len(c) < 200]:
        for v in comp:
            W[v, arm_cols] = 0
            if W[v].sum() < 1e-3: W[v, ix['Hips' if y[v] < .97 else 'Spine']] = 1
            scraps += 1
    print(side, 'arm pieces', [len(c) for c in comps[:6]])
print('arm scrap verts returned to body', scraps)
bm.to_mesh(body.data); bm.free()
print('arm/body bridge faces cut', len(cut))
for n in names:
    g = body.vertex_groups.get(n) or body.vertex_groups.new(name=n)
for vi in range(N):
    row = W[vi]; top = np.argsort(row)[-4:]
    tot = row[top].sum()
    for k in top:
        if row[k] > 1e-4: body.vertex_groups[names[k]].add([vi], float(row[k] / tot), 'REPLACE')
print('weights done')
if STAGE == 'W':
    bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '_stageW.blend')); json.dump({k: [float(x) for x in v] for k, v in J.items()}, open('joints.json', 'w')); sys.exit(0)

bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '_stageA.blend'))
if STAGE == 'A': sys.exit(0)

# ---------- retarget the Mixamo walk ----------
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=WALK)
imported = [o for o in bpy.data.objects if o not in before]
src = [o for o in imported if o.type == 'ARMATURE'][0]
act = src.animation_data.action
f0, f1 = int(round(act.frame_range[0])), int(round(act.frame_range[1]))
sc.render.fps = 24
for o in imported:
    if o.type == 'MESH': bpy.data.objects.remove(o)
S = lambda n: src.pose.bones['mixamorig:' + n]
child = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'Head': 'HeadTop_End'}
for side in ('Left', 'Right'):
    child.update({side + 'Shoulder': side + 'Arm', side + 'Arm': side + 'ForeArm', side + 'ForeArm': side + 'Hand', side + 'Hand': None,
                  side + 'UpLeg': side + 'Leg', side + 'Leg': side + 'Foot', side + 'Foot': side + 'ToeBase', side + 'ToeBase': side + 'Toe_End'})
ARM_DAMP = {'Shoulder': .3, 'Arm': .45, 'ForeArm': .6, 'Hand': .6}
FULL = {'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'}
order = [b.name for b in arm_data.bones]  # parents are created before children
def src_dir(n):
    p = S(n); h = src.matrix_world @ p.head
    c = child[n]
    t = src.matrix_world @ (S(c).head if c and ('mixamorig:' + c) in src.pose.bones else p.tail)
    return (t - h).normalized()
sc.frame_set(f0)
src_rest = {}
for n in FULL:
    src_rest[n] = (src.matrix_world @ src.data.bones['mixamorig:' + n].matrix_local).to_quaternion()
girl_rest = {n: (rig.matrix_world @ rig.data.bones[n].matrix_local) for n in order}
src_hip_h = (src.matrix_world @ src.data.bones['mixamorig:Hips'].head_local).z
girl_hip_h = girl_rest['Hips'].translation.z
k_h = girl_hip_h / src_hip_h
src_hip_rest = src.matrix_world @ src.data.bones['mixamorig:Hips'].head_local
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
for p in rig.pose.bones: p.rotation_mode = 'QUATERNION'
gact = bpy.data.actions.new('walk'); rig.animation_data_create(); rig.animation_data.action = gact
hipsx = []
for f in range(f0, f1 + 1):
    sc.frame_set(f)
    for p in rig.pose.bones: p.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    for n in order:
        p = rig.pose.bones[n]
        cur = p.matrix.copy(); head = cur.translation.copy()
        if n in FULL:
            sq = (src.matrix_world @ S(n).matrix).to_quaternion()
            D = sq @ src_rest[n].inverted()
            R = (D @ girl_rest[n].to_quaternion()).to_matrix().to_4x4()
            if n == 'Hips':
                hp = src.matrix_world @ S('Hips').head
                off = (hp - src_hip_rest) * k_h
                hipsx.append(off.copy())
                R.translation = girl_rest['Hips'].translation + Vector((off.x, off.y, off.z))
            else:
                R.translation = head
        else:
            d0 = Vector(cur.col[1][:3]).normalized(); d1 = src_dir(n)
            q = d0.rotation_difference(d1)
            # the scan's arms were fused to her sides: a gentle swing keeps the
            # torso-side surface from tearing away with the arm
            damp = ARM_DAMP.get(n.replace('Left', '').replace('Right', ''))
            if damp is not None: q = Quaternion().slerp(q, damp)
            R = (q.to_matrix() @ cur.to_3x3()).to_4x4(); R.translation = head
        p.matrix = R
        bpy.context.view_layer.update()
    for p in rig.pose.bones:
        p.keyframe_insert('rotation_quaternion', frame=f - f0)
        if p.name == 'Hips': p.keyframe_insert('location', frame=f - f0)
# remove forward drift so the clip stays in place
print('hips offsets first/mid/last', [tuple(round(c, 3) for c in hipsx[i]) for i in (0, len(hipsx) // 2, -1)])
bpy.ops.object.mode_set(mode='OBJECT')
# stride: how far a planted foot travels per cycle (for playback speed)
toe = []
for f in range(f0, f1 + 1):
    sc.frame_set(f)
    toe.append(((src.matrix_world @ S('LeftFoot').head).y * k_h, (src.matrix_world @ S('RightFoot').head).y * k_h))
toe = np.array(toe)
stride = float((toe[:, 0].max() - toe[:, 0].min()) * 2)
meta = {'frames': f1 - f0, 'fps': 24, 'duration': (f1 - f0) / 24, 'stride': stride, 'hipHeight': float(girl_hip_h)}
print('META', json.dumps(meta))
json.dump(meta, open(OUT.replace('.glb', '_meta.json'), 'w'))
for o in list(bpy.data.objects):
    if o not in (rig, body): bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a != gact: bpy.data.actions.remove(a)
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '_stageB.blend'))
for o in sc.objects: o.select_set(o in (rig, body))
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_skins=True, export_yup=True, export_apply=False, export_image_format='JPEG', export_jpeg_quality=88)
print('exported', OUT)
