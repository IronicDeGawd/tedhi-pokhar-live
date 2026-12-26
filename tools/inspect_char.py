# blender -b --python tools/inspect_char.py -- in.glb
# Prints bone names/positions and face-area stats, then renders flat front close-ups for picking landmarks.
import bpy, sys, os, numpy as np
from mathutils import Vector
src = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
print('MESH', me.name, len(me.data.vertices), len(me.data.polygons), 'scale', tuple(arm.scale), tuple(me.matrix_world.to_scale()))
for b in arm.data.bones:
    w = arm.matrix_world @ b.head_local
    print('BONE', b.name, b.parent.name if b.parent else '-', [round(x, 5) for x in w])
co = np.empty(len(me.data.vertices) * 3); me.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
M = np.array(me.matrix_world); w = co @ M[:3, :3].T + M[:3, 3]
print('BOX', w.min(0), w.max(0))
