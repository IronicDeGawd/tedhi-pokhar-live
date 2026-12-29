# Works out where people can walk, straight from the finished geometry. blender -b build/village.blend --python world/nav.py
import bpy, json, os, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layout as LAY
P = os.path.dirname(os.path.abspath(__file__)) + '/../public/models/village.json'; S, X0, Y0, N = (LAY.GRID[k] for k in ('s', 'x0', 'y0', 'n'))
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
solid = tree([o for o in bpy.data.objects if '__' in o.name and o.name.split('__')[0] not in ('ground', 'dark', 'cloth2') and not o.name.startswith('sign_')]); near = np.zeros((N, N), bool)
for j in range(N):
    for i in range(N): near[j, i] = any(solid.find_nearest(Vector((X0 + i * S, Y0 + j * S, lo[j, i] + z)), .21)[0] is not None for z in (.55, 1.0, 1.5))
J, I = np.mgrid[0:N, 0:N]
for x, y, _, w in LAY.TREES: near |= np.hypot(X0 + I * S - x, Y0 + J * S - y) < .1 * w   # trunks planted by src/world.js
# The pond can be waded into from its banks, up to the thigh (the water stands at -0.34). Any other hollow that deep stays shut.
Xg, Yg = X0 + I * S, Y0 + J * S; pd = LAY.pond_d(Xg, Yg)
# Not through the reeds: they stand in a band along the water's edge with gaps in it (the same rule as in src/world.js), and the gaps and the steps are the ways in
reedy = (pd > -.65) & (np.sin(Xg * 1.3 + Yg) >= -.1) & ~((Xg > LAY.POND[0] + 3.7) & (Yg < LAY.POND[1] + 2))
wade = (pd < .6) & (lo < -.22) & (lo >= -.95) & ~reedy
blk = near | (H > .72) | ((lo < -.22) & ~wade) | (H - lo > .30)
# What kind of ground each cell is, so that villagers keep to the lanes: 0 lane, path or trodden yard, 1 open ground, 2 standing crops, 3 water to wade through
Q = np.stack([(X0 + I * S).ravel(), (Y0 + J * S).ravel()], 1); trod = np.zeros(len(Q), bool)
for kind in LAY.HW: trod |= LAY.lane_dist(Q, (kind,)) < LAY.HW[kind] + .4
for x, y, r in LAY.YARDS: trod |= np.hypot(Q[:, 0] - x, Q[:, 1] - y) < r
crop = np.zeros(len(Q), bool)
for _, x0, x1, y0, y1 in LAY.FIELDS: crop |= (Q[:, 0] > x0) & (Q[:, 0] < x1) & (Q[:, 1] > y0) & (Q[:, 1] < y1)
kinds = ''.join(map(str, np.where(wade.ravel(), 3, np.where(trod, 0, np.where(crop, 2, 1)))))
out = np.where(blk, -999, np.round(lo * 100)).astype(int); d = json.load(open(P)); d['nav'] = {'x0': X0, 'y0': Y0, 's': S, 'n': N, 'h': out.ravel().tolist(), 'k': kinds, 'lanes': [l['pts'] for l in LAY.export()['lanes']]}; json.dump(d, open(P, 'w'), separators=(',', ':')); print('NAV blocked', round(blk.mean(), 3))
