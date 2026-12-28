# blender -b --python tools/prep_animal.py -- raw.glb out_dir name
# Turns a generated animal into a game-ready one: real metres, hooves on the ground, fewer triangles, and a four-legged skeleton
# (the generator only makes two-legged ones). Joint places are measured on the scaled model: x = its left, y = back, z = up, metres.
import bpy, sys, numpy as np
from mathutils import Vector
src, out, name = sys.argv[sys.argv.index('--') + 1:][:3]
SPEC = {
    'mallika': {'scale': 1.25, 'tris': 30000, 'bones': [  # name, parent, head, tail
        ('Body', None, (-.07, .80, 1.02), (-.07, .15, 1.02)), ('Chest', 'Body', (-.07, .15, 1.02), (-.06, -.38, 1.04)),
        ('Neck', 'Chest', (-.06, -.38, 1.04), (.02, -.66, 1.17)), ('Head', 'Neck', (.02, -.66, 1.20), (.26, -1.15, 1.10)),
        ('Tail1', 'Body', (-.05, 1.06, 1.12), (-.02, 1.14, .82)), ('Tail2', 'Tail1', (-.02, 1.14, .82), (0, 1.15, .40)),
        ('FL1', 'Chest', (.13, -.17, .86), (.12, -.14, .42)), ('FL2', 'FL1', (.12, -.14, .42), (.12, -.12, .14)), ('FL3', 'FL2', (.12, -.12, .14), (.13, -.22, .02)),
        ('FR1', 'Chest', (-.27, -.19, .86), (-.25, -.16, .42)), ('FR2', 'FR1', (-.25, -.16, .42), (-.25, -.14, .14)), ('FR3', 'FR2', (-.25, -.14, .14), (-.26, -.24, .02)),
        ('BL1', 'Body', (.12, .80, .92), (.15, .92, .47)), ('BL2', 'BL1', (.15, .92, .47), (.18, .95, .14)), ('BL3', 'BL2', (.18, .95, .14), (.21, .84, .02)),
        ('BR1', 'Body', (-.27, .76, .92), (-.25, .88, .47)), ('BR2', 'BR1', (-.25, .88, .47), (-.28, .90, .14)), ('BR3', 'BR2', (-.28, .90, .14), (-.31, .78, .02))]},
    # The small ones stand straight, so their legs are found on the model itself. `tall`: metres. `legs`: front or back, hip (y, z), knee z, ankle z, toe y.
    # `size`: how thick the bones reach, compared with Mallika. `split`: front legs before the first y, back legs behind the second. `belly`: legs end and the body begins (z, over how much).
    # `head`, `neck`: where they begin, measured along a direction (y, z). `tail`: behind this y and above this z
    'dog': {'tall': .72, 'tris': 14000, 'size': .40, 'legs': {'F': ((-.15, .33), .18, .06, -.23), 'B': ((.22, .33), .17, .05, .22)}, 'split': (.02, .08), 'hip': (.36, .10), 'belly': (.20, .08), 'along': (-.5, .87), 'head': (.56, .05), 'neck': (.433, .08), 'tail': (.30, .38), 'bones': [
        ('Body', None, (0, .26, .36), (0, -.02, .36)), ('Chest', 'Body', (0, -.02, .36), (0, -.20, .38)), ('Neck', 'Chest', (0, -.20, .40), (-.01, -.27, .52)), ('Head', 'Neck', (-.02, -.27, .54), (-.07, -.43, .53)), ('Tail1', 'Body', (0, .29, .42), (-.04, .40, .47)), ('Tail2', 'Tail1', (-.04, .40, .47), (-.07, .41, .62))]},
    'goat': {'tall': .85, 'tris': 14000, 'size': .45, 'legs': {'F': ((-.10, .40), .20, .05, -.15), 'B': ((.28, .40), .19, .05, .24)}, 'split': (.04, .14), 'hip': (.42, .12), 'belly': (.22, .08), 'along': (-.6, .8), 'head': (.585, .04), 'neck': (.496, .07), 'tail': (.38, .46), 'bones': [
        ('Body', None, (0, .32, .44), (0, 0, .44)), ('Chest', 'Body', (0, 0, .44), (0, -.15, .46)), ('Neck', 'Chest', (0, -.15, .48), (0, -.24, .63)), ('Head', 'Neck', (0, -.24, .65), (.03, -.46, .60)), ('Tail1', 'Body', (0, .37, .51), (0, .44, .50)), ('Tail2', 'Tail1', (0, .44, .50), (0, .44, .61))]},
    'hen': {'tall': .40, 'tris': 7000, 'size': .25, 'legs': {'B': ((0, .10), .045, .015, -.04)}, 'split': (-9, -9), 'hip': (.07, .015), 'belly': (.05, .012), 'along': (-.35, .94), 'head': (.33, .03), 'neck': (.266, .05), 'tail': (.09, .22), 'bones': [
        ('Body', None, (0, .08, .17), (0, -.06, .17)), ('Neck', 'Body', (0, -.09, .24), (0, -.11, .31)), ('Head', 'Neck', (0, -.11, .32), (0, -.15, .33)), ('Tail1', 'Body', (0, .09, .25), (0, .14, .33))]},
}[name]; SMALL = 'tall' in SPEC
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); me.parent = None
for o in list(bpy.data.objects):
    if o is not me: bpy.data.objects.remove(o)
bpy.context.view_layer.objects.active = me; me.select_set(True); hs = [(me.matrix_world @ v.co).z for v in me.data.vertices]; me.scale = [s * (SPEC['tall'] / (max(hs) - min(hs)) if SMALL else SPEC['scale']) for s in me.scale]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
low = min(v.co.z for v in me.data.vertices)
for v in me.data.vertices: v.co.z -= low
# the generated mesh is cut along its texture seams; join those points so the skeleton pulls it as one skin
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0002); bpy.ops.object.mode_set(mode='OBJECT')
m = me.modifiers.new('fewer', 'DECIMATE'); m.ratio = min(1, SPEC['tris'] / len(me.data.polygons)); bpy.ops.object.modifier_apply(modifier=m.name)
if SMALL:  # the middle of each leg at knee and ankle height
    P = np.array([v.co[:] for v in me.data.vertices]); f0, b0 = SPEC['split']
    for e, ((hy, hz), knee, ankle, toe) in SPEC['legs'].items():
        for side, s in (('L', 1), ('R', -1)):
            mine = (P[:, 0] * s > .012 * SPEC['tall']) & ((P[:, 1] < f0) if e == 'F' else (P[:, 1] > b0)); at = lambda z: P[mine & (abs(P[:, 2] - z) < .025 * SPEC['tall'])].mean(0); k, a = at(knee), at(ankle); n = e + side
            K, A = (float(k[0]), float(k[1]), knee), (float(a[0]), float(a[1]), ankle); print('LEG', n, [round(v, 3) for v in K + A]); SPEC['bones'] += [(n + '1', 'Chest' if e == 'F' else 'Body', (K[0], hy, hz), K), (n + '2', n + '1', K, A), (n + '3', n + '2', A, (A[0], toe, .01))]
arm = bpy.data.objects.new(name, bpy.data.armatures.new(name)); bpy.context.scene.collection.objects.link(arm); me.select_set(False); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for n, p, h, t in SPEC['bones']:
    b = arm.data.edit_bones.new(n); b.head, b.tail = h, t; b.roll = 0
    if p: b.parent = arm.data.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# weights by distance to each bone, with a leg only ever moving its own side and never the belly
co = np.array([v.co[:] for v in me.data.vertices]); B = SPEC['bones']; W = np.zeros((len(co), len(B)))
for i, (n, p, h, t) in enumerate(B):
    h, t = np.array(h), np.array(t); ab = t - h; k = np.clip(((co - h) @ ab) / (ab @ ab), 0, 1); r = np.linalg.norm(co - h - k[:, None] * ab, axis=1)
    size = {'Body': .42, 'Chest': .40, 'Neck': .24, 'Head': .20, 'Tail1': .05, 'Tail2': .05}.get(n, .13) * SPEC.get('size', 1); w = np.exp(-(r / size) ** 2 * 2.2) + 1e-9 / (r + .01)
    if SMALL:
        f0, b0 = SPEC['split']; cut = lambda v, o_w: np.clip((v - o_w[0]) / o_w[1], 0, 1); far = co[:, 1] * SPEC['along'][0] + co[:, 2] * SPEC['along'][1]; behind = (co[:, 1] > SPEC['tail'][0]) & (co[:, 2] > SPEC['tail'][1])
        if n[:2] in ('FL', 'FR', 'BL', 'BR'): w *= np.clip((co[:, 0] * (1 if n[1] == 'L' else -1) + .008) / .02, 0, 1) * ((co[:, 1] < f0) if n[0] == 'F' else (co[:, 1] > b0)) * np.clip((SPEC['hip'][0] - co[:, 2]) / SPEC['hip'][1], 0, 1)
        elif n[:4] == 'Tail': w *= behind * 40
        else: w *= cut(co[:, 2], SPEC['belly'])
        if n == 'Neck': w *= cut(far, SPEC['neck']) * (co[:, 1] < -.02) * 6
        if n == 'Head': w *= cut(far, SPEC['head']) * (co[:, 1] < -.02) * 200
    elif n[:2] in ('FL', 'FR', 'BL', 'BR'):
        cx = -.07; side = 1 if n[1] == 'L' else -1; w *= np.clip(((co[:, 0] - cx) * side + .02) / .05, 0, 1); w *= (co[:, 1] < .3) if n[0] == 'F' else (co[:, 1] > .5)
        if n[2] == '1': w *= np.clip((1.0 - co[:, 2]) / .34, 0, 1)
    elif n[:4] != 'Tail': w *= np.clip((co[:, 2] - .47) / .18, .0, 1)
    if SMALL: W[:, i] = w; continue
    if n[:4] == 'Tail': w *= np.clip((co[:, 1] - 1.045) / .04, 0, 1) * 40
    if n == 'Head': w *= np.clip((-.60 - co[:, 1]) / .12, 0, 1) * 6
    if n == 'Neck': w *= np.clip((-.22 - co[:, 1]) / .3, 0, 1)
    W[:, i] = w
W /= W.sum(1, keepdims=True) + 1e-12
ed = np.array([e.vertices[:] for e in me.data.edges]); deg = np.bincount(ed.ravel(), minlength=len(co))[:, None]
for _ in range(12):  # soften the joints along the skin
    S = np.zeros_like(W); np.add.at(S, ed[:, 0], W[ed[:, 1]]); np.add.at(S, ed[:, 1], W[ed[:, 0]]); W = .5 * W + .5 * S / np.maximum(deg, 1)
top = np.argsort(-W, 1)[:, :4]
for i, (n, *_) in enumerate(B): me.vertex_groups.new(name=n)
for v in range(len(co)):
    s = W[v, top[v]].sum()
    for i in top[v]:
        if W[v, i] / s > .01: me.vertex_groups[int(i)].add([v], float(W[v, i] / s), 'REPLACE')
me.parent = arm; mod = me.modifiers.new('skin', 'ARMATURE'); mod.object = arm; me.name = name
print('ANIMAL', name, len(me.data.vertices), 'points', len(me.data.polygons), 'triangles', [round(x, 2) for x in me.dimensions])
bpy.ops.export_scene.gltf(filepath=f'{out}/{name}_big.glb', export_format='GLB', export_animations=False, export_yup=True, export_image_format='AUTO')
if '--look' in sys.argv:  # a trot pose and a head-down pose, to see whether the skin holds
    import math
    pose = {'FL1': 28, 'FL2': -30, 'BR1': 24, 'BR2': -12, 'FR1': -24, 'BL1': -24, 'BL2': 26, 'Neck': 18, 'Head': -8, 'Tail1': 14}
    for n, a in pose.items():
        b = arm.pose.bones[n]; q = arm.matrix_world.to_3x3() @ b.bone.matrix_local.to_3x3(); ax = q.inverted() @ Vector((1, 0, 0)); b.rotation_mode = 'AXIS_ANGLE'; b.rotation_axis_angle = (math.radians(a), *ax)
    bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}_pose.blend')
