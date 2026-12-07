import bpy,sys,math
from mathutils import Vector,Matrix
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type=='MESH' and o.name.startswith('Icosphere')]
meshes=[o for o in bpy.data.objects if o.type=='MESH']
for o in meshes: print('mesh',o.name,len(o.data.vertices),[m.type for m in o.modifiers])
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='POSE')
def aim(bname,target,twist_child=None):
    pb=arm.pose.bones[bname]; bpy.context.view_layer.update()
    M=arm.matrix_world@pb.matrix; head=M.translation
    child={'UpperArm':'Forearm','Forearm':'Hand'}[bname.split()[-1]]
    ch=arm.pose.bones[bname.rsplit(' ',1)[0]+' '+child]; cur=((arm.matrix_world@ch.matrix).translation-head).normalized()
    q=cur.rotation_difference(target.normalized())
    R=(q.to_matrix().to_4x4()@Matrix.Translation(-head)); R=Matrix.Translation(head)@R
    pb.matrix=arm.matrix_world.inverted()@R@M
    bpy.context.view_layer.update()
for s,x in (('L',1),('R',-1)):
    aim(f'Bip01 {s} UpperArm',Vector((.17*x,0.02,-1)))
    aim(f'Bip01 {s} Forearm',Vector((.10*x,.12,-1)))
bpy.ops.object.mode_set(mode='OBJECT')
for o in meshes:
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type=='ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
bpy.data.objects.remove(arm)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=a[1],export_format='GLB',export_yup=True,export_animations=False,export_skins=False,export_image_format='JPEG',export_jpeg_quality=88)
