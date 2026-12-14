"""Pasa las poses 3D de la app (modelo3d/poses/<id>.json) al esqueleto del modelo y saca vistas previas.
Uso: blender -b cuerpo_h.blend -P animar.py -- <id> [anclar] [palmas] [barra] [mango]
     (sin opciones: se toman de ejercicios.json)
  anclar: "pies" (de pie: pies al piso) | "cadera" (acostado/sentado: la cadera queda donde la pone la app)
  barra: "manos" (por defecto, las manos siguen al dibujo), "torso" (press acostado: las manos van al mismo
         punto RELATIVO al torso que en el dibujo, con IK) o "espalda" (sentadilla: la barra va sobre el
         trapecio y los brazos la alcanzan con IK, porque las proporciones del monito no la dejan ahí).
         "piernas" (peso muerto, rumano: la barra pasa rozando el frente de piernas y espinillas; IK).
  palmas: hacia dónde miran las palmas al inicio: adelante (curl, sentadilla) | atras (peso muerto, remo, curl
          inverso) | pies (press acostado; de pie = hacia abajo, elevación lateral) | dentro (agarre neutro,
          martillo); "ninguna" = sin implemento (mano abierta, orientación de reposo).
  mango:  dirección de lo que se agarra: "barra" (de una mano a la otra; también mancuernas alineadas) |
          "frente" (mancuerna apuntando al frente: elevación lateral) | "neutro" (perpendicular al antebrazo,
          hacia el frente y arriba: martillo)."""
import bpy, json, math, os, sys
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
ID = args[0]
AQUI = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else os.getcwd()
# Opciones: de ejercicios.json (si el id está ahí) o de la línea de comandos.
OPC = json.load(open(os.path.join(AQUI, 'ejercicios.json'))).get(ID, {})
ANCLA = args[1] if len(args) > 1 else OPC.get('anclar', 'pies')
PALMAS = args[2] if len(args) > 2 else OPC.get('palmas', 'ninguna')
BARRA = args[3] if len(args) > 3 else OPC.get('barra', 'manos')
MANGO = args[4] if len(args) > 4 else OPC.get('mango', 'barra')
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
# Todo en cuaterniones: los pasos de abajo (manos, IK) escriben rotation_quaternion; con Euler se ignoraban.
for b in pb: b.rotation_mode = 'QUATERNION'
c = pb['pelvis'].constraints.new('COPY_LOCATION'); c.target = objetivos['cadera_pos']
for h, _, _ in HUESOS:
    if BARRA == 'espalda' and h.startswith(('upperarm', 'lowerarm')): continue
    c = pb[h].constraints.new('DAMPED_TRACK'); c.target = objetivos[h]; c.track_axis = 'TRACK_Y'
if BARRA == 'espalda':
    # Barra sobre el trapecio: ~6 cm detrás de la base del cuello y ~2 cm abajo, agarre a ±0.36 m (el objetivo es la
    # muñeca; el punto de agarre queda ~6 cm arriba y la palma lo empuja ~2.5 cm al frente: medido). Los objetivos van pegados
    # al hueso spine_03 (siguen al torso); el polo deja los codos abajo y atrás.
    cuello = B['neck_01'].head_local
    for suf, l, sx in (('', '_r', -1), ('2', '_l', 1)):
        for nombre, pos in (('ik' + l, cuello + Vector((sx * 0.36, 0.128, -0.083))),
                            ('polo' + l, B['upperarm' + l].head_local + Vector((sx * 0.15, 0.45, -0.45)))):
            e = vacio(nombre); e.parent = rig; e.parent_type = 'BONE'; e.parent_bone = 'spine_03'
            e.matrix_world = Matrix.Translation(mw @ pos)
        c = pb['lowerarm' + l].constraints.new('IK'); c.target = objetivos['ik' + l]; c.pole_target = objetivos['polo' + l]
        c.chain_count = 2
    # Ángulo del polo: se prueba cuál deja el codo más cerca del polo (depende del "roll" de los huesos).
    sc0 = bpy.context.scene; sc0.frame_set(1)
    for l in ('_r', '_l'):
        c = pb['lowerarm' + l].constraints[-1]; mejor = None
        for ang in (0, 90, -90, 180):
            c.pole_angle = math.radians(ang); bpy.context.view_layer.update()
            codo = mw @ pb['lowerarm' + l].head; hombro = mw @ pb['upperarm' + l].head
            d = (codo - hombro).normalized().dot((objetivos['polo' + l].matrix_world.translation - hombro).normalized())
            if mejor is None or d > mejor[0]: mejor = (d, ang)
        c.pole_angle = math.radians(mejor[1]); print('POLO', l, mejor)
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
# IK analítica de 2 huesos: lleva la muñeca a T; el codo sigue apuntando hacia donde ya estaba (polo).
def ik_brazo(l, T, f):
    brazo, ante = pb['upperarm' + l], pb['lowerarm' + l]
    Hm = brazo.head.copy(); l1 = (brazo.tail - brazo.head).length; l2 = (ante.tail - ante.head).length
    d = min((T - Hm).length, (l1 + l2) * 0.999); eje = (T - Hm).normalized()
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(l1 * l1 - a * a, 0))
    polo = ante.head - Hm; polo = (polo - eje * polo.dot(eje)).normalized()
    E = Hm + eje * a + polo * h; T = Hm + eje * d
    for hueso, nuevo_y in ((brazo, E - Hm), (ante, T - E)):
        M = hueso.matrix.copy(); act = M.to_3x3().col[1]
        giro = act.rotation_difference(nuevo_y.normalized()).to_matrix()
        M3 = giro @ M.to_3x3(); m = M3.to_4x4(); m.translation = M.translation if hueso is brazo else E
        hueso.matrix = m; bpy.context.view_layer.update()
        hueso.keyframe_insert('rotation_quaternion', frame=f)

# ── Manos relativas al torso (press acostado) ──────────────────────────────────────────────────────
# Copiar direcciones deja la barra donde no va (otras proporciones). Aquí cada mano va al mismo punto relativo
# al torso que en el dibujo (fracción del largo cadera→cuello), sin hundirse en el pecho, y el brazo se resuelve
# con IK analítica de 2 huesos; el codo apunta hacia donde ya estaba (polo).
if BARRA == 'torso':
    def marco(cm, cu, ci, cd):
        u = (cu - cm); L = u.length; u.normalize()
        lat = ci - cd; lat = (lat - u * lat.dot(u)).normalized(); fr = lat.cross(u)
        return cm, u, lat, fr, L
    rel = []
    for i, q in enumerate(cuadros):
        P = puntos(q); o, u, lat, fr, L = marco(P['cadmid'], P['cuello'], P['cad2'], P['cad'])
        rel.append({k: Vector(((P[k] - o).dot(lat) / L, (P[k] - o).dot(u) / L, (P[k] - o).dot(fr) / L)) for k in ('man', 'man2')})
    # El objetivo es la muñeca; el punto de agarre queda ~5 cm más arriba y ~7% del torso hacia la cabeza (medido).
    MIN_ALTO = 0.11     # m sobre el eje del torso (muñeca): con el agarre, la barra queda tocando el pecho
    HACIA_CADERA = OPC.get('hacia_cadera', 0.07)   # inclinado: más abajo (la app la pone en la clavícula)
    for f in range(1, len(cuadros) + 1):
        sc.frame_set(f); bpy.context.view_layer.update()
        cm = (pb['thigh_l'].head + pb['thigh_r'].head) / 2
        o, u, lat, fr, L = marco(cm, pb['neck_01'].head, pb['thigh_l'].head, pb['thigh_r'].head)
        for k, l in (('man', '_r'), ('man2', '_l')):
            r = rel[f - 1][k]
            T = o + lat * r.x * L + u * (r.y - HACIA_CADERA) * L + fr * max(r.z * L, MIN_ALTO)
            ik_brazo(l, T, f)


# ── Barra pegada a las piernas (peso muerto, rumano) ───────────────────────────────────────────────
# Con las proporciones del monito, la barra queda dentro de las espinillas o lejos de los muslos. En cada cuadro
# se mide el frente de las piernas (malla deformada, |x| < 18 cm) a la altura del agarre y se lleva el agarre
# justo delante (HOLGURA = radio de la barra o de la cabeza de la mancuerna + piel). La altura no cambia.
if BARRA == 'piernas':
    HOLGURA = OPC.get('holgura', 0.022)
    # Solo vértices de piel de las piernas (el modificador Mask cambia los índices, así que se apaga al medir).
    grupos = {g.index for g in cuerpo.vertex_groups if g.name.startswith(('thigh', 'calf', 'foot', 'ball'))}
    gcuerpo = cuerpo.vertex_groups.get('body')
    piel_piernas = [v.index for v in cuerpo.data.vertices
                    if any(g.group == gcuerpo.index for g in v.groups)
                    and sum(g.weight for g in v.groups if g.group in grupos) > 0.5]
    for m in cuerpo.modifiers:
        if m.type == 'MASK': m.show_viewport = False
    print('PIERNAS vértices', len(piel_piernas))
    def agarre(l):
        m = pb['hand' + l].head; return m + (pb['middle_01' + l].head - m) * 0.6
    for f in range(1, len(cuadros) + 1):
        sc.frame_set(f); bpy.context.view_layer.update()
        for _ in range(3):
            dg = bpy.context.evaluated_depsgraph_get(); ev = cuerpo.evaluated_get(dg); me = ev.to_mesh()
            mwc = cuerpo.matrix_world
            z = (mw @ ((agarre('_r') + agarre('_l')) / 2)).z
            pts = [mwc @ me.vertices[i].co for i in piel_piernas]
            frente = min((p.y for p in pts if abs(p.z - z) < 0.03), default=None)
            ev.to_mesh_clear()
            if frente is None: break
            hecho = True
            for l in ('_r', '_l'):
                g = mw @ agarre(l); meta_y = frente - HOLGURA
                if abs(g.y - meta_y) < 0.004: continue
                hecho = False
                delta = mw.inverted().to_3x3() @ Vector((0, meta_y - g.y, 0))
                ik_brazo(l, pb['lowerarm' + l].tail + delta, f)
            if hecho: break
    for m in cuerpo.modifiers:
        if m.type == 'MASK': m.show_viewport = True
# ── Manos con barra ──────────────────────────────────────────────────────────────────────────────
# Puño: los dedos cierran girando en +X local y la palma mira a +Z local de la mano (probado en las dos).
# Para sujetar la barra, el eje X de la mano va paralelo a la barra (la barra cruza la palma) y la palma
# mira hacia PALMAS al inicio; luego se elige siempre la solución más cercana al cuadro anterior (sin saltos).
# El giro necesario se reparte entre antebrazo y muñeca para que la piel no se "enrosque".
if PALMAS != 'ninguna':
    from mathutils import Quaternion
    def matriz(x, y, z):
        return Matrix((x, y, z)).transposed()
    def rechazo(v, eje):
        return (v - eje * v.dot(eje))
    rel_rest = {l: B['lowerarm' + l].matrix_local.to_3x3().inverted() @ B['hand' + l].matrix_local.to_3x3() for l in ('_l', '_r')}
    previa = {}
    for f in range(1, len(cuadros) + 1):
        sc.frame_set(f)
        P = puntos(cuadros[f - 1])
        barra = (P['man2'] - P['man']).normalized()                  # de la mano derecha a la izquierda
        lateral = (P['cad2'] - P['cad']).normalized()
        arriba = (P['cuello'] - P['cadmid']).normalized()
        frente = lateral.cross(arriba).normalized()
        for l in ('_r', '_l'):
            ante, mano = pb['lowerarm' + l], pb['hand' + l]
            fa = (ante.tail - ante.head).normalized()
            hacia_centro = lateral if l == '_r' else -lateral
            referencia = {'adelante': frente, 'atras': -frente, 'pies': -arriba, 'dentro': hacia_centro}[PALMAS]
            if MANGO == 'frente': x = rechazo(frente, fa).normalized()
            elif MANGO == 'neutro': x = rechazo(frente + arriba, fa).normalized()
            else: x = barra.copy()
            y = rechazo(fa, x).normalized()
            z = x.cross(y)
            # Dos soluciones (palma hacia un lado o al otro): al inicio, hacia la referencia; después, continuidad.
            guia = previa.get(l, referencia)
            if z.dot(guia) < 0: x, z = -x, -z
            previa[l] = z.copy()
            H = matriz(x, y, z)
            # Antebrazo: mitad del giro (su eje Y no cambia; solo rueda sobre sí mismo).
            ideal = H @ rel_rest[l].inverted()
            act = ante.matrix.to_3x3()
            xa = rechazo(act.col[0].lerp(ideal.col[0], 0.5), fa).normalized()
            A = matriz(xa, fa, xa.cross(fa))
            m = A.to_4x4(); m.translation = ante.matrix.translation; ante.matrix = m
            bpy.context.view_layer.update()
            ante.keyframe_insert('rotation_quaternion', frame=f)
            m = H.to_4x4(); m.translation = mano.matrix.translation; mano.matrix = m
            bpy.context.view_layer.update()
            mano.keyframe_insert('rotation_quaternion', frame=f)
    # Dedos en puño en TODOS los cuadros (el horneado deja una clave de mano abierta en cada cuadro;
    # poner el puño solo al inicio y al final hacía que la mano se abriera a media repetición).
    for b in pb:
        if b.name.startswith(('index', 'middle', 'ring', 'pinky', 'thumb_02', 'thumb_03')):
            ang = 0.55 if b.name.startswith('thumb') else (1.1 if '_01_' in b.name else 1.25)
            b.rotation_mode = 'QUATERNION'
            b.rotation_quaternion = Quaternion((1, 0, 0), ang)
            for f in range(1, len(cuadros) + 1): b.keyframe_insert('rotation_quaternion', frame=f)

rig.animation_data.action.name = ID
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AQUI, 'tmp', f'{ID}.blend'))
print('LISTO', ID, 'S=', round(S, 4))
