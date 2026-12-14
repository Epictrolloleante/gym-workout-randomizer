"""Vista previa: cuadros inicio/medio/fin desde ¾ y de lado → tmp/<id>_previa.png"""
import bpy, math, os, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
ID = args[0]; ALTO = float(args[1]) if len(args) > 1 else 0.9
AQUI = os.path.dirname(bpy.data.filepath)
sc = bpy.context.scene; cam = sc.camera
sc.render.resolution_x, sc.render.resolution_y = 360, 480; sc.cycles.samples = 16
cam.data.lens = 60
salidas = []
for ang in [math.pi / 4, math.pi / 2]:
    for f in [1, (sc.frame_end + 1) // 2, sc.frame_end]:
        sc.frame_set(f)
        r = 6.5; cam.location = (r * math.sin(ang), -r * math.cos(ang), 1.2)
        cam.rotation_euler = (Vector((0, 0, ALTO)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        p = os.path.join(AQUI, f'{ID}_{len(salidas)}.png'); sc.render.filepath = p
        bpy.ops.render.render(write_still=True); salidas.append(p)
print('PREVIAS', ' '.join(salidas))
