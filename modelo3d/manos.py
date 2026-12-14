"""Revisión de manos: acercamiento con una barra de prueba en inicio/medio/fin → tmp/<id>_manos.png
Uso: blender -b tmp/<id>.blend -P manos.py -- <id>"""
import bpy, math, os, sys
from mathutils import Vector
ID = sys.argv[sys.argv.index('--') + 1]
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath)))
sc = bpy.context.scene; cam = sc.camera
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); pb = rig.pose.bones
sc.render.resolution_x, sc.render.resolution_y = 420, 420; sc.cycles.samples = 16
bpy.ops.mesh.primitive_cylinder_add(radius=0.014, depth=1.6); barra = bpy.context.object
def agarre(l):
    m = pb['hand' + l]; mano = m.head; nudillo = pb['middle_01' + l].head
    palma = m.matrix.to_3x3().col[2].normalized()
    return mano + (nudillo - mano) * 0.6 + palma * 0.025
salidas = []
for f in [1, (sc.frame_end + 1) // 2, sc.frame_end]:
    sc.frame_set(f); bpy.context.view_layer.update()
    a, b = agarre('_r'), agarre('_l'); c = (a + b) / 2
    barra.location = c; barra.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    for i, ang in enumerate([math.radians(35), math.radians(100)]):
        cam.data.lens = 50
        cam.location = c + Vector((0.75 * math.sin(ang), -0.75 * math.cos(ang), 0.25))
        cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(AQUI, 'tmp', f'm_{f}_{i}.png'); sc.render.filepath = p; bpy.ops.render.render(write_still=True); salidas.append(p)
print('MANOS', ' '.join(salidas))
