# Original generic stealth fighter for the Zerconda hangar (CC0, made for Zerconda).
# Model frame matches the jet it replaces: nose +X, units of 0.1 m, ground at y=-26.5.
import bpy, bmesh, math, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, rgb, rough=.45, metal=.35, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    return m
SKIN = mat('airframe', (.16, .17, .19), .6, .2)
DARK = mat('nozzle', (.08, .08, .09), .5, .6)
GLASS = mat('canopy', (.35, .28, .12), .05, .7, .8)
TYRE = mat('tyre', (.03, .03, .03), .9, 0)
STRUT = mat('strut', (.75, .76, .78), .35, .8)
def obj(name, bm, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
# Blender axes: X nose, Y lateral, Z up (exported Y-up: Z->y, Y->-z)
def loft(stations):
    bm = bmesh.new(); rings = []
    for x, w, top, bot, ch in stations:
        pts = [(0, top), (w * .55, top * .9), (w, ch), (w * .55, bot * .85), (0, bot), (-w * .55, bot * .85), (-w, ch), (-w * .55, top * .9)]
        rings.append([bm.verts.new((x, y, z)) for y, z in pts])
    for a, b in zip(rings, rings[1:]):
        for i in range(8): bm.faces.new((a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]))
    bm.faces.new(rings[-1][::-1]); bm.faces.new(rings[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
fus = loft([(100.5, .5, .8, -.8, 0), (90, 5.5, 5, -5, -.8), (78, 10, 8.4, -7.6, -1.5), (62, 13, 10.4, -9, -2),
            (46, 20, 11, -10.5, -2), (24, 22.5, 11, -11, -1.8), (2, 22, 10.2, -10.4, -1.4), (-22, 18, 8.6, -8.6, -.8),
            (-42, 11.5, 7, -7, 0), (-52, 7.5, 5.4, -5.4, 0)])
obj('fuselage', fus, SKIN)
def plate(name, pts, thick, m):
    """pts: planform (x, y) on one side; mirrored to both sides at height z."""
    for side in (1, -1):
        bm = bmesh.new(); top = []; bot = []
        for x, y, z in pts:
            top.append(bm.verts.new((x, side * y, z + thick / 2))); bot.append(bm.verts.new((x, side * y, z - thick / 2)))
        bm.faces.new(top); bm.faces.new(bot[::-1])
        n = len(pts)
        for i in range(n): bm.faces.new((top[i], top[(i + 1) % n], bot[(i + 1) % n], bot[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj(f'{name}_{side}', bm, m)
plate('wing', [(40, 19, -1), (-36, 19, -1), (-42, 65.8, -2), (-26, 65.8, -2)], 3.2, SKIN)
plate('stabiliser', [(-34, 12, -1), (-58, 12, -1), (-62, 38, -1.5), (-50, 38, -1.5)], 2.2, SKIN)
# twin canted fins
for side in (1, -1):
    bm = bmesh.new(); t = 1.8; cant = math.radians(25)
    prof = [(-18, 0), (-50, 0), (-58, 24), (-44, 24)]
    vs = []
    for dz in (t / 2, -t / 2):
        ring = []
        for x, h in prof:
            y0 = side * 11 + side * math.sin(cant) * h; z0 = 7.5 + math.cos(cant) * h
            ring.append(bm.verts.new((x, y0 + side * dz * math.cos(cant), z0 - dz * math.sin(cant) * side * side)))
        vs.append(ring)
    bm.faces.new(vs[0]); bm.faces.new(vs[1][::-1])
    for i in range(4): bm.faces.new((vs[0][i], vs[0][(i + 1) % 4], vs[1][(i + 1) % 4], vs[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj(f'fin_{side}', bm, SKIN)
# canopy: stretched sphere over the cockpit (pilot's eye sits at x 65.5, height 7.2)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=1)
for v in bm.verts:
    v.co = Vector((62 + v.co.x * 17, v.co.y * 6, 9.6 + max(v.co.z, -.15) * 5.6))
obj('canopy', bm, GLASS)
# exhaust nozzle
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=5.6, radius2=4.6, depth=7)
for v in bm.verts: v.co = Vector((-55 + v.co.z, v.co.x, v.co.y))
obj('nozzle', bm, DARK)
# landing gear, wheels touch the ground at -26.5
def gear(x, y, r, strut_top):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.7, radius2=.7, depth=strut_top - (-26.5 + r))
    for v in bm.verts: v.co = Vector((x + v.co.x, y + v.co.y, (strut_top + (-26.5 + r)) / 2 + v.co.z))
    obj(f'strut_{x}_{y}', bm, STRUT)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=18, radius1=r, radius2=r, depth=2.2)
    for v in bm.verts: v.co = Vector((x + v.co.x, y + v.co.z, -26.5 + r + v.co.y))
    obj(f'wheel_{x}_{y}', bm, TYRE)
gear(72, 0, 3.2, -6); gear(2, 15, 4, -9); gear(2, -15, 4, -9)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, use_selection=True)
