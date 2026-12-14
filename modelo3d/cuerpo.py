import bpy, math, os, sys
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from mathutils import Vector

genero = float(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 1.0
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
macro = {"gender": genero, "age": 0.5, "muscle": 1.0, "weight": 0.58, "proportions": 1.0, "height": 0.55,
         "cupsize": 0.5, "firmness": 0.7, "race": {"asian": 0.33, "caucasian": 0.33, "african": 0.34}}
h = HumanService.create_human(macro_detail_dict=macro)
# Busto menos detallado: sin forma marcada del pezón (los dos) y un poco menos puntiagudo (ella).
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
def objetivo(nombre, peso):
    TargetService.load_target(h, os.path.join(LocationService.get_mpfb_data("targets"), "breast", nombre + ".target.gz"), weight=peso)
objetivo("nipple-point-decr", 1.0); objetivo("nipple-size-decr", 1.0)
if genero < 0.5: objetivo("breast-point-decr", 0.3)
# Alisar alrededor del pezón (como con top deportivo): se hornean las formas y se promedia cada vértice con
# sus vecinos, con más fuerza en el centro. El esqueleto se pone después, sobre la malla ya alisada.
import bmesh
TargetService.bake_targets(h)
bm = bmesh.new(); bm.from_mesh(h.data); bm.verts.ensure_lookup_table()
# Solo la piel (grupo "body"): la malla trae geometría auxiliar oculta (mallas, falda) delante del cuerpo.
capa = bm.verts.layers.deform.verify(); g_body = h.vertex_groups['body'].index
piel = [v for v in bm.verts if g_body in v[capa]]
for lado in (-1, 1):
    zona = [v for v in piel if 0.04 < lado * v.co.x < 0.17 and 1.02 < v.co.z < 1.40]
    if not zona: continue
    centro = min(zona, key=lambda v: v.co.y).co.copy()   # el punto más al frente (-Y)
    # Se ajusta una superficie suave (cuadrática en x, z) al anillo que rodea la areola y los vértices de
    # adentro se ponen sobre ella: desaparece el pezón y se conserva la curva del busto.
    import numpy as np
    R = 0.032
    anillo = [v for v in piel if R <= (v.co - centro).length < 1.8 * R]
    A = np.array([[1, v.co.x, v.co.z, v.co.x ** 2, v.co.z ** 2, v.co.x * v.co.z] for v in anillo])
    coef = np.linalg.lstsq(A, np.array([v.co.y for v in anillo]), rcond=None)[0]
    for v in piel:
        d = (v.co - centro).length
        if d < R * 1.2:
            x, z = v.co.x, v.co.z
            y = float(coef @ np.array([1, x, z, x * x, z * z, x * z]))
            peso = 1.0 if d < R else (1.2 * R - d) / (0.2 * R)
            v.co.y = v.co.y + (y - v.co.y) * peso
bm.to_mesh(h.data); bm.free()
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
