"""Exporta para la app (a modelo3d/salida/):
  blender -b cuerpo_h.blend -P exportar.py -- cuerpo h   → cuerpo_h.glb (malla + esqueleto, sin animación)
  blender -b tmp/<id>.blend -P exportar.py -- anim <id>  → <id>.glb (solo esqueleto + movimiento)"""
import bpy, os, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
MODO, NOMBRE = args[0], args[1]
SALIDA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath))) if 'tmp' in bpy.data.filepath else os.path.dirname(bpy.data.filepath), 'salida')
os.makedirs(SALIDA, exist_ok=True)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
malla = next(o for o in bpy.data.objects if o.type == 'MESH')
for o in list(bpy.data.objects):
    if o not in (rig, malla): bpy.data.objects.remove(o)

def material(nombre, color, rugosidad):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rugosidad
    return m

if MODO == 'cuerpo':
    # Ropa pintada sobre la piel: short (los dos) y top (ella). Color por vértice (el borde queda suave,
    # no en escalones como al pintar caras completas). Zonas medidas en el cuerpo en reposo.
    PIEL, SHORT, TOP = (0.55, 0.38, 0.28), (0.05, 0.05, 0.07), (0.55, 0.05, 0.05)
    mw = malla.matrix_world
    def color(co):
        x, z = abs(co.x), co.z
        if 0.70 < z < 1.04 and x < 0.24: return SHORT
        if NOMBRE == 'm' and 1.13 < z < 1.41 and x < 0.165: return TOP
        return PIEL
    attr = malla.data.color_attributes.new('ropa', 'FLOAT_COLOR', 'POINT')
    for v in malla.data.vertices: attr.data[v.index].color = (*color(mw @ v.co), 1)
    malla.data.color_attributes.active_color = attr
    m = bpy.data.materials.new('cuerpo'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.6
    ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'ropa'
    nt.links.new(ca.outputs['Color'], b.inputs['Base Color'])
    malla.data.materials.clear(); malla.data.materials.append(m)
    if rig.animation_data: rig.animation_data_clear()
    bpy.ops.export_scene.gltf(filepath=os.path.join(SALIDA, f'cuerpo_{NOMBRE}.glb'), export_format='GLB',
        export_apply=True, export_animations=False, export_skins=True, export_morph=False,
        export_yup=True, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE')
else:
    bpy.data.objects.remove(malla)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SALIDA, f'{NOMBRE}.glb'), export_format='GLB',
        export_animations=True, export_animation_mode='ACTIVE_ACTIONS', export_force_sampling=True,
        export_frame_step=1, export_yup=True)
print('EXPORTADO', MODO, NOMBRE)
