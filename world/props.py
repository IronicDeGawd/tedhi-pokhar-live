# Loose props the story moves around. blender -b --python world/props.py -- public/models/props.glb
# legs and shell are two halves of one chair, so a stack can repeat the shell alone. src/chairs.js puts them together.
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit

def prop(name, build, mat=None):
    kit.PARTS.clear(); build(kit.Frame()); obs = [o for o, m, _ in kit.PARTS if mat in (None, m)]
    for o, m, _ in kit.PARTS:
        if o not in obs: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    obs[0].name = obs[0].data.name = name; print('PROP', name, sum(len(p.vertices) - 2 for p in obs[0].data.polygons))

prop('legs', lambda F: kit.chair(F, shell=False)); prop('shell', lambda F: kit.chair(F, legs=False))
prop('cot', kit.charpai, 'wood'); prop('weave', kit.charpai, 'weave')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[sys.argv.index('--') + 1]), export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='NONE')
