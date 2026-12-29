# Small modelling kit for Tedhi Pokhar. Metres; x east, y north, z up. Everything is real geometry with softened edges.
import bpy, bmesh, math, random, numpy as np
from mathutils import Vector, Matrix, Euler, noise

R = random.Random(7)
PARTS = []  # (object, material name, light class 'L' lightmap | 'V' per-vertex)

def _finish(bm, mat, M, tint, cls, smooth=True, uvscale=1.0, uvrot=False, var=0.05, keepuv=False):
    me = bpy.data.meshes.new(mat); uvl = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap')
    bm.normal_update()
    if not keepuv:
        ox, oy = R.random() * 7, R.random() * 7
        for f in bm.faces:
            n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                c = l.vert.co; u, v = ((c.y, c.z), (c.x, c.z), (c.x, c.y))[a]
                if uvrot: u, v = v, u
                l[uvl].uv = (u * uvscale + ox, v * uvscale + oy)
    k = 1 + R.uniform(-var, var); col = bm.loops.layers.color.new('Tint')
    t = [max(0, min(1, c * k)) for c in tint]
    for f in bm.faces:
        f.smooth = smooth
        for l in f.loops: l[col] = (*t, 1)
    bm.transform(M); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(mat, me); bpy.context.scene.collection.objects.link(o); PARTS.append((o, mat, cls))
    return o

def mtx(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    return Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))

class Frame:
    """A local coordinate frame, so a whole building can be placed and turned at once."""
    def __init__(s, loc=(0, 0, 0), yaw=0): s.M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(yaw, 4, 'Z')
    def __call__(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)): return s.M @ mtx(loc, rot, scale)
    def sub(s, loc, yaw=0): f = Frame(); f.M = s.M @ Matrix.Translation(Vector(loc)) @ Matrix.Rotation(yaw, 4, 'Z'); return f

def box(M, size, mat, tint=(1, 1, 1), bevel=.012, seg=2, cls='V', **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * .45), segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    return _finish(bm, mat, M, tint, cls, **k)

def lathe(M, prof, mat, tint=(1, 1, 1), n=20, cls='V', **k):
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] if r > 1e-4 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1 and len(b) == 1: continue
            f = (a[0], b[j], b[i]) if len(a) == 1 else (a[i], a[j], b[0]) if len(b) == 1 else (a[i], a[j], b[j], b[i])
            bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, mat, M, tint, cls, **k)

def tube(M, pts, rad, mat, tint=(1, 1, 1), n=8, cls='V', caps=True, **k):
    pts = [Vector(p) for p in pts]; rad = rad if hasattr(rad, '__len__') else [rad] * len(pts); bm = bmesh.new(); rings = []; up = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None: up = d.orthogonal().normalized()
        up = (up - d * up.dot(d)); up = up.normalized() if up.length > 1e-6 else d.orthogonal().normalized(); s = d.cross(up)
        rings.append([bm.verts.new(p + (up * math.cos(2 * math.pi * j / n) + s * math.sin(2 * math.pi * j / n)) * rad[i]) for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if caps: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, mat, M, tint, cls, **k)

def quad(M, w, h, mat, tint=(1, 1, 1), cls='V', nx=1, ny=1, bend=None, **k):
    """Flat panel in local x/z facing -y, uv 0..1 (signs, cloth)."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); g = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = i / nx, j / ny; p = Vector(((u - .5) * w, 0, (v - .5) * h)); g[i, j] = bm.verts.new(bend(u, v, p) if bend else p)
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / nx, b / ny)
    return _finish(bm, mat, M, tint, cls, keepuv=True, var=0, **k)

def cut(o, cutters):
    for c in cutters:
        m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    for c in cutters: bpy.data.objects.remove(c)

def wall(F, w, h, t, mat, tint, at=(0, 0, 0), yaw=0, holes=(), bevel=.02, cls='L'):
    """Wall with openings. Local x along the wall, starts at z=0. holes: (centre x, sill z, width, height, arch?)."""
    G = F.sub(at, yaw); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, t, h), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    me = bpy.data.meshes.new('w'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('w', me); bpy.context.scene.collection.objects.link(o); cs = []
    for hx, hz, hw, hh, arch in holes:
        pts = [(hx - hw / 2, hz), (hx + hw / 2, hz)]
        if arch:
            r = hw / 2; top = hz + hh - r * arch
            pts += [(hx + r * math.cos(a), top + r * arch * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]]
        else: pts += [(hx + hw / 2, hz + hh), (hx - hw / 2, hz + hh)]
        b2 = bmesh.new(); A = [b2.verts.new((x, -t, z)) for x, z in pts]; B = [b2.verts.new((x, t, z)) for x, z in pts]
        b2.faces.new(A); b2.faces.new(B[::-1])
        for i in range(len(pts)): j = (i + 1) % len(pts); b2.faces.new((A[j], A[i], B[i], B[j]))
        bmesh.ops.recalc_face_normals(b2, faces=b2.faces); m2 = bpy.data.meshes.new('c'); b2.to_mesh(m2); b2.free(); c = bpy.data.objects.new('c', m2); bpy.context.scene.collection.objects.link(c); cs.append(c)
    if cs: cut(o, cs)
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges)
    ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .7]
    if bevel: bmesh.ops.bevel(bm, geom=ed, offset=bevel, segments=2, profile=.6, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return _finish(bm, mat, G.M, tint, cls)

# Furniture used both in the baked village and, through props.py, as loose props in the game.
def charpai(F, tint=(.34, .27, .20)):
    L, W, H = 1.85, .92, .42; pi = math.pi
    for sx in (-1, 1):
        for sy in (-1, 1): lathe(F((sx * L / 2, sy * W / 2, 0)), [(0, 0), (.03, 0), (.036, .12), (.026, .2), (.04, .30), (.043, H + .05), (.03, H + .075), (0, H + .08)], 'wood', tint, n=10)
    for sy in (-1, 1): tube(F(), [(-L / 2, sy * W / 2, H - .02), (L / 2, sy * W / 2, H - .02)], .026, 'wood', tint, n=8)
    for sx in (-1, 1): tube(F(), [(sx * L / 2, -W / 2, H - .02), (sx * L / 2, W / 2, H - .02)], .026, 'wood', tint, n=8)
    sag = lambda u, v, p: Vector((p.x, p.z, -.085 * math.sin(pi * u) * math.sin(pi * v))); quad(F((0, 0, H)), L, W, 'weave', (.74, .62, .42), nx=16, ny=10, bend=sag)
def chair(F, tint=(.50, .075, .05), legs=True, shell=True):
    f = F; pi = math.pi
    if shell:
        seat = lambda u, v, p: Vector((p.x * (1 - .10 * v), p.z, .43 - .035 * math.sin(pi * u) * math.sin(pi * v) + (.02 if v < .1 else 0)))
        quad(f(), .44, .42, 'plastic', tint, nx=8, ny=6, bend=seat)
        back = lambda u, v, p: Vector(((u - .5) * (.40 + .05 * math.sin(pi * v)), .21 + .11 * v + .05 * (2 * u - 1) ** 2 * -1, .43 + .43 * v - .05 * (2 * u - 1) ** 2 * v))
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); nu, nv = 9, 6; g = {}
        for i in range(nu + 1):
            for j in range(nv + 1): g[i, j] = bm.verts.new(back(i / nu, j / nv, None))
        for i in range(nu):
            for j in range(nv):
                if i % 2 == 1 and 0 < j < nv - 1: continue
                bm.faces.new((g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]))
        _finish(bm, 'plastic', f(), tint, 'V', keepuv=True)
    for sx in (-1, 1):
        if legs: tube(f(), [(sx * .20, -.19, .43), (sx * .245, -.23, 0)], [.024, .018], 'plastic', tint, n=6); tube(f(), [(sx * .18, .19, .43), (sx * .235, .27, 0)], [.024, .018], 'plastic', tint, n=6)
        if shell: tube(f(), [(sx * .22, -.18, .43), (sx * .245, -.20, .62), (sx * .245, -.12, .655), (sx * .235, .12, .645), (sx * .20, .245, .60)], .017, 'plastic', tint, n=6)

CLAY = [(.66, .37, .25), (.72, .42, .29), (.58, .32, .22), (.76, .48, .34), (.50, .30, .23), (.62, .39, .29)]
def tile_slope(M, w, L, rad=.082, step=.255, pitchx=.152, nseg=6, lip=True):
    """Country clay tiles (khaprail) on a slope: local x across, y down the slope, z out. One mesh, every tile a little off.
    nseg=4, lip=False is a third of the triangles: for the many ordinary houses, whose roofs nobody sees from close by."""
    bm = bmesh.new(); col = bm.loops.layers.color.new('Tint'); uv = bm.loops.layers.uv.new('UVMap')
    cols, rows = int(w / pitchx), int(L / step)
    for c in range(cols + 1):
        for r in range(rows + 1):
            x = -w / 2 + c * pitchx + R.uniform(-.012, .012); y = r * step + R.uniform(-.018, .018); yaw = R.uniform(-.045, .045); ln = .33; T = R.choice(CLAY); k = R.uniform(.82, 1.12)
            if R.random() < .012: continue
            rings = []
            for yy, rr, z0 in ((-.02, rad * .86, .012), (ln, rad * 1.04, .034), (ln + .003, rad * 1.04 - .016, .030))[:3 if lip else 2]:
                rings.append([bm.verts.new((x + rr * math.cos(math.pi * i / nseg) + yaw * yy, y + yy, z0 + rr * .80 * math.sin(math.pi * i / nseg) - .012)) for i in range(nseg + 1)])
            for a, b in zip(rings, rings[1:]):
                for i in range(nseg):
                    f = bm.faces.new((a[i], b[i], b[i + 1], a[i + 1])); f.smooth = True
                    for l in f.loops: l[col] = (T[0] * k, T[1] * k, T[2] * k, 1); l[uv].uv = (l.vert.co.x * 2 + c * .37, l.vert.co.y * 2 + r * .21)
    me = bpy.data.meshes.new('tile'); bm.normal_update(); bm.transform(M); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('tile', me); bpy.context.scene.collection.objects.link(o); PARTS.append((o, 'tile', 'V')); return o

def corrugated(M, w, L, tint=(1, 1, 1), waves=None, rust=0):
    n = int((waves or w / .076) * 6); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); g = []
    for j in range(5):
        y = L * j / 4; g.append([bm.verts.new((-w / 2 + w * i / n, y, .012 * math.sin(2 * math.pi * i / 6) - .02 * math.sin(math.pi * j / 4) + .01 * noise.noise(Vector((i * .05, y, 3))))) for i in range(n + 1)])
    for a, b in zip(g, g[1:]):
        for i in range(n):
            f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
            for l in f.loops: l[uv].uv = (l.vert.co.x, l.vert.co.y)
    return _finish(bm, 'tin', M, tint, 'V', keepuv=True)

def warp_all(amount=.02, scale=.55):
    """Nothing in a village is perfectly straight."""
    for o, mat, _ in PARTS:
        if mat in ('ground', 'leaf'): continue
        for v in o.data.vertices:
            p = v.co; q = p * scale; v.co = p + Vector((noise.noise(q), noise.noise(q + Vector((31, 7, 3))), noise.noise(q + Vector((5, 41, 17))) * .6)) * amount
