"""Pasa las poses 3D de la app (modelo3d/poses/<id>.json) al esqueleto del modelo y saca vistas previas.
Uso: blender -b cuerpo_h.blend -P animar.py -- <id> [anclar: pies|cadera]"""
import bpy, json, math, os, sys
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
ID = args[0]
ANCLA = args[1] if len(args) > 1 else 'pies'
AQUI = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else os.getcwd()
datos = json.load(open(os.path.join(AQUI, 'poses', f'{ID}.json')))
cuadros = datos['cuadros']

rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
cuerpo = next(o for o in bpy.data.objects if o.type == 'MESH' and o.parent == rig or o.find_armature() == rig)
B = rig.data.bones
mw = rig.matrix_world
cadera_rest = mw @ ((B['thigh_l'].head_local + B['thigh_r'].head_local) / 2)
tobillo_rest = (mw @ B['foot_l'].head_local).z
S = cadera_rest.z / (188 - 106)          # metros por unidad de la app (cadera de pie en y=106)

def a_blender(p):
    """App: X lateral, Y hacia abajo (piso 188), Z al frente → Blender: X, -Y al frente, Z arriba."""
    return Vector((p[0] * S, -p[2] * S, (188 - p[1]) * S))

# Los puntos sin "2" son el lado cercano (x negativa) = derecho del modelo (mira hacia -Y).
# El monito de la app tiene otras proporciones (torso más largo), así que no se copian posiciones sino
# DIRECCIONES de cada hueso: cada objetivo se pone muy lejos en esa dirección (Damped Track solo usa la dirección).
LADOS = {'': '_r', '2': '_l'}
LEJOS = 1000.0
HUESOS = [  # (hueso del modelo, articulación inicio, articulación fin) en la app
    ('pelvis', 'cadmid', 'cuello'), ('spine_01', 'cadmid', 'cuello'), ('spine_02', 'cadmid', 'cuello'),
    ('spine_03', 'cadmid', 'cuello'), ('neck_01', 'cuello', 'cab'), ('head', 'cuello', 'cab'),
]
for suf, l in LADOS.items():
    HUESOS += [('upperarm' + l, 'hom' + suf, 'cod' + suf), ('lowerarm' + l, 'cod' + suf, 'man' + suf),
               ('thigh' + l, 'cad' + suf, 'rod' + suf), ('calf' + l, 'rod' + suf, 'tob' + suf), ('foot' + l, 'tob' + suf, 'pie' + suf)]

def puntos(q):
    P = {k: a_blender(v) for k, v in q.items()}
    P['cuello'] = (P['hom'] + P['hom2']) / 2
    P['cadmid'] = (P['cad'] + P['cad2']) / 2
    return P

objetivos = {}
def vacio(nombre):
    e = bpy.data.objects.new(nombre, None); bpy.context.scene.collection.objects.link(e); objetivos[nombre] = e; return e
for h, _, _ in HUESOS: vacio(h)
vacio('lado_cadera'); vacio('cadera_pos')
for i, q in enumerate(cuadros):
    f = i + 1; P = puntos(q)
    for h, a, b in HUESOS:
        objetivos[h].location = cadera_rest + (P[b] - P[a]).normalized() * LEJOS
        objetivos[h].keyframe_insert('location', frame=f)
    objetivos['lado_cadera'].location = cadera_rest + (P['cad2'] - P['cad']).normalized() * LEJOS
    objetivos['cadera_pos'].location = P['cadmid']
    for n in ['lado_cadera', 'cadera_pos']: objetivos[n].keyframe_insert('location', frame=f)

bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
pb = rig.pose.bones
c = pb['pelvis'].constraints.new('COPY_LOCATION'); c.target = objetivos['cadera_pos']
for h, _, _ in HUESOS:
    c = pb[h].constraints.new('DAMPED_TRACK'); c.target = objetivos[h]; c.track_axis = 'TRACK_Y'
eje_x = (B['pelvis'].matrix_local.to_3x3() @ Vector((1, 0, 0)))
c = pb['pelvis'].constraints.new('LOCKED_TRACK'); c.target = objetivos['lado_cadera']; c.lock_axis = 'LOCK_Y'
c.track_axis = 'TRACK_X' if eje_x.x > 0 else 'TRACK_NEGATIVE_X'

sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, len(cuadros)
bpy.ops.pose.select_all(action='SELECT')
bpy.ops.nla.bake(frame_start=1, frame_end=len(cuadros), only_selected=True, visual_keying=True,
                 clear_constraints=True, use_current_action=True, bake_types={'POSE'})
for e in objetivos.values(): bpy.data.objects.remove(e)

# Pies en el piso: si el ejercicio va de pie, se sube/baja la cadera para que el tobillo quede a su altura.
if ANCLA == 'pies':
    rest_inv = B['pelvis'].matrix_local.to_3x3().inverted()
    for f in range(1, len(cuadros) + 1):
        sc.frame_set(f)
        P = puntos(cuadros[f - 1])
        actual = (mw @ pb['foot_l'].head + mw @ pb['foot_r'].head) / 2
        meta = (P['tob'] + P['tob2']) / 2
        bajo = min((mw @ pb['foot_l'].head).z, (mw @ pb['foot_r'].head).z)
        d = rest_inv @ Vector((meta.x - actual.x, meta.y - actual.y, tobillo_rest - bajo))
        pb['pelvis'].location += d; pb['pelvis'].keyframe_insert('location', frame=f)
# Manos cerradas (agarre) en todos los cuadros.
AGARRE = float(args[2]) if len(args) > 2 else 1.0
for f in range(1, len(cuadros) + 1):
    for l in ['_l', '_r']:
        for dedo in ['index', 'middle', 'ring', 'pinky']:
            for j, g in [('01', 55), ('02', 75), ('03', 50)]:
                b = pb[f'{dedo}_{j}{l}']; b.rotation_mode = 'XYZ'
                b.rotation_euler = (math.radians(g * AGARRE), 0, 0); b.keyframe_insert('rotation_euler', frame=f)
        for j, g in [('01', 15), ('02', 30), ('03', 35)]:
            b = pb[f'thumb_{j}{l}']; b.rotation_mode = 'XYZ'
            b.rotation_euler = (math.radians(g * AGARRE), 0, 0); b.keyframe_insert('rotation_euler', frame=f)
rig.animation_data.action.name = ID
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AQUI, 'tmp', f'{ID}.blend'))
print('LISTO', ID, 'S=', round(S, 4))
