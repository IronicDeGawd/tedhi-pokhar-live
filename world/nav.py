# Works out where people can walk, straight from the finished geometry. blender -b build/village.blend --python world/nav.py
import bpy, json, os, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P = os.path.dirname(os.path.abspath(__file__)) + '/../public/models/village.json'; S, X0, Y0, N = .25, -23, -21, 184
def tree(obs):
    v, f = [], []
    for o in obs: k = len(v); v += [x.co[:] for x in o.data.vertices]; f += [[k + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(v, f)
g = tree([bpy.data.objects['ground__L']]); s = tree([o for o in bpy.data.objects if '__' in o.name and o.name != 'ground__L'])
def h(x, y):
    a = g.ray_cast(Vector((x, y, 5)), Vector((0, 0, -1)))[0]; a = a.z if a else 0; b = s.ray_cast(Vector((x, y, 1.75)), Vector((0, 0, -1)))[0]; return max(a, b.z) if b else a
H = np.zeros((N, N)); lo = np.zeros((N, N))
for j in range(N):
    for i in range(N): q = [h(X0 + i * S + dx, Y0 + j * S + dy) for dx, dy in ((0, 0), (.1, .1), (-.1, .1), (.1, -.1), (-.1, -.1))]; H[j, i] = max(q); lo[j, i] = np.median(q)
# Walls: anything solid within a shoulder's width at shin, waist or chest height. Looking down alone misses walls taller than the ray.
solid = tree([o for o in bpy.data.objects if '__' in o.name and o.name not in ('ground__L', 'dark__V', 'cloth2__V') and not o.name.startswith('sign_')]); near = np.zeros((N, N), bool)
for j in range(N):
    for i in range(N): near[j, i] = any(solid.find_nearest(Vector((X0 + i * S, Y0 + j * S, lo[j, i] + z)), .21)[0] is not None for z in (.55, 1.0, 1.5))
for x, z in ((-12.5, -13.5), (12.8, -12.5), (14.9, 9.4), (-12.4, 12.4), (5.0, -19.5), (-20.5, 3.5), (21, 6)):  # trunks planted by src/world.js
    J, I = np.mgrid[0:N, 0:N]; near |= np.hypot(X0 + I * S - x, Y0 + J * S + z) < .45
blk = near | (H > .72) | (lo < -.22) | (H - lo > .30)
out = np.where(blk, -999, np.round(lo * 100)).astype(int); d = json.load(open(P)); d['nav'] = {'x0': X0, 'y0': Y0, 's': S, 'n': N, 'h': out.ravel().tolist()}; json.dump(d, open(P, 'w'), separators=(',', ':')); print('NAV blocked', round(blk.mean(), 3))
