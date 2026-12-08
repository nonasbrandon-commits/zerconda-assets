import bpy,bmesh,math
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='scooter.glb')
src=[x for x in bpy.data.objects if x.type=='MESH'][0]
bpy.context.view_layer.objects.active=src; src.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
WHEELS={'wheel_front':(-0.5135,0.249,0.237),'wheel_rear':(0.5238,0.2447,0.233)}
def tag(co):
    for name,(yc,zc,r) in WHEELS.items():
        d=math.hypot(co.y-yc,co.z-zc)
        if abs(co.x)<.075 and d<r+.012 and not (d<.11 and abs(co.x)>.034): return name
    if co.z<.215 and abs(co.x)>.088 and -.105<co.y<-.06: return 'kickstand'
    return 'scooter_body'
def keep(f,name):
    ts=[tag(v.co) for v in f.verts]
    if name=='scooter_body': return all(t=='scooter_body' for t in ts) or (len(set(ts))>1 and 'kickstand' not in ts and not any(t.startswith('wheel') for t in ts))
    return all(t==name for t in ts)
for name in ['kickstand','scooter_body']:
    me=src.data.copy(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(me)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f,name)],context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bm.to_mesh(me); bm.free(); print(name,len(me.vertices))
bpy.data.objects.remove(src)
def mat(n,rgb,rough=.6,metal=0,emit=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*rgb,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=1.2
    return m
TYRE=mat('tyre',(.025,.025,.027),.85); RIM=mat('rim neon',(.35,.95,.1),.4,0,(.25,.8,.05)); HUB=mat('hub',(.08,.08,.09),.45,.6); DISC=mat('disc',(.62,.63,.65),.3,.9)
def add(bm_fn, m, name, parent):
    me=bpy.data.meshes.new(name); bm=bmesh.new(); bm_fn(bm); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.parent=parent
    for p in me.polygons: p.use_smooth=True
    return o
for name,(yc,zc,r) in WHEELS.items():
    root=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(root); root.location=(0,yc,zc)
    rot=Matrix.Rotation(math.pi/2,4,'Y')  # cylinders/torus along X (the axle)
    def tyre(bm):
        bmesh.ops.create_cone(bm,cap_ends=False,segments=40,radius1=r,radius2=r,depth=.07,matrix=rot)
        bmesh.ops.create_cone(bm,cap_ends=False,segments=40,radius1=r-.045,radius2=r-.045,depth=.072,matrix=rot)
        # side walls
        for s in (-1,1):
            bmesh.ops.create_circle(bm,cap_ends=False,segments=40,radius=r,matrix=Matrix.Translation((s*.035,0,0))@rot)
        # tread blocks so the turning shows
        for k in range(24):
            a=k*2*math.pi/24
            bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Rotation(a,4,'X')@Matrix.Translation((0,0,r+.004))@Matrix.Diagonal((.064,.016,.012,1)))
    add(tyre,TYRE,name+'_tyre',root)
    def side(bm):
        for s in (-1,1):
            # tyre side wall (black annulus)
            g=bmesh.ops.create_circle(bm,cap_ends=False,segments=40,radius=r,matrix=Matrix.Translation((s*.036,0,0))@rot)
            g2=bmesh.ops.create_circle(bm,cap_ends=False,segments=40,radius=r-.05,matrix=Matrix.Translation((s*.036,0,0))@rot)
            for i in range(40):
                a,b=g['verts'][i],g['verts'][(i+1)%40]; c,d=g2['verts'][(i+1)%40],g2['verts'][i]
                bm.faces.new((a,b,c,d))
    add(side,TYRE,name+'_walls',root)
    def rim(bm):
        for s in (-1,1):
            g=bmesh.ops.create_circle(bm,cap_ends=False,segments=40,radius=r-.05,matrix=Matrix.Translation((s*.037,0,0))@rot)
            g2=bmesh.ops.create_circle(bm,cap_ends=False,segments=40,radius=r-.062,matrix=Matrix.Translation((s*.037,0,0))@rot)
            for i in range(40):
                a,b=g['verts'][i],g['verts'][(i+1)%40]; c,d=g2['verts'][(i+1)%40],g2['verts'][i]
                bm.faces.new((a,b,c,d))
    add(rim,RIM,name+'_rim',root)
    def hub(bm):
        bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=.045,radius2=.045,depth=.07,matrix=rot)
    add(hub,HUB,name+'_hub',root)
    def spokes(bm):
        for k in range(5):
            a=k*2*math.pi/5
            bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Rotation(a,4,'X')@Matrix.Translation((0,0,(r-.062)*.55))@Matrix.Diagonal((.076,.02,(r-.062)*.72,1)))
    add(spokes,DISC,name+'_spokes',root)
    def disc(bm):
        bmesh.ops.create_cone(bm,cap_ends=True,segments=28,radius1=.085,radius2=.085,depth=.006,matrix=Matrix.Translation((-.045,0,0))@rot)
        for k in range(6):
            a=k*2*math.pi/6
            bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Rotation(a,4,'X')@Matrix.Translation((-.048,0,.055))@Matrix.Diagonal((.004,.012,.012,1)))
    add(disc,DISC,name+'_disc',root)
for x in bpy.data.objects: x.select_set(True)
bpy.ops.export_scene.gltf(filepath='scooter_split.glb',export_format='GLB',export_yup=True,export_image_format='JPEG',export_jpeg_quality=90)
