import bpy, math, os, sys
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from mathutils import Vector

genero = float(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 1.0
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
macro = {"gender": genero, "age": 0.5, "muscle": 1.0, "weight": 0.58, "proportions": 1.0, "height": 0.55,
         "cupsize": 0.5, "firmness": 0.7, "race": {"asian": 0.33, "caucasian": 0.33, "african": 0.34}}
h = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(h, "game_engine")
print("BONES", [b.name for b in rig.data.bones])
# Borrar la geometría auxiliar (helpers) para exportar solo el cuerpo.
for m in h.modifiers:
    if m.type == 'MASK': m.show_render = True
mat = bpy.data.materials.new("piel"); mat.use_nodes = True
b = mat.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (0.55, 0.38, 0.28, 1); b.inputs["Roughness"].default_value = 0.55
h.data.materials.clear(); h.data.materials.append(mat)
bpy.ops.object.select_all(action='DESELECT')
for p in h.data.polygons: p.use_smooth = True
# Escena: luz y cámara
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
sc.render.resolution_x, sc.render.resolution_y = 600, 900
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.03, 0.03, 0.035, 1)
sc.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
for loc, e in [((4.5, -2.5, 3.5), 900), ((-4, -3, 1.5), 90), ((-1, 4, 3.5), 600)]:
    l = bpy.data.lights.new("l", 'AREA'); l.energy = e; l.size = 3
    lo = bpy.data.objects.new("l", l); lo.location = loc; sc.collection.objects.link(lo)
    lo.rotation_euler = (Vector((0, 0, 0.9)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 95
def foto(nombre, ang):
    r = 7.5; cam.location = (r*math.sin(ang), -r*math.cos(ang), 1.0)
    cam.rotation_euler = (Vector((0, 0, 0.9)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(AQUI, "tmp", f"{nombre}.png"); bpy.ops.render.render(write_still=True)
AQUI = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AQUI, f"cuerpo_{'h' if genero > 0.5 else 'm'}.blend"))
