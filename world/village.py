# Tedhi Pokhar crossing. blender -b --python world/village.py -- out.blend
import bpy, bmesh, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix, noise
from kit import *
import kit
bpy.ops.wm.read_factory_settings(use_empty=True)
pi = math.pi

# Paint and earth colours (linear). Limewash cobalt, tired yellow, sea green, lime white, sindoor red, terracotta.
COBALT = (.075, .205, .46); SKYLIME = (.30, .52, .62); YELLOW = (.78, .56, .24); PALE = (.80, .70, .50); LIME = (.80, .77, .69); GREEN = (.10, .33, .25); MINT = (.36, .58, .46); PINK = (.70, .36, .33)
RED = (.50, .075, .05); MUD = (.42, .29, .185); MUDL = (.52, .38, .25); WOOD = (.24, .135, .075); WOODG = (.34, .27, .20); CONC = (.44, .41, .37); IRON = (.085, .08, .078); BAMBOO = (.52, .37, .18)

# ---------------------------------------------------------------- ground and lanes
def lane_x(y): return .55 * math.sin(y * .16) + .012 * y * abs(y) * .25       # the north-south lane wanders
def lane_y(x): return .5 * math.sin(x * .13 + .6) - .3
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
POND = (-17.5, 9.0)
def pond_d(x, y):  # crooked pond: signed-ish distance, <0 inside
    dx, dy = x - POND[0], y - POND[1]; a = math.atan2(dy, dx); r = 5.6 + 1.5 * math.sin(a * 2 + .6) + .9 * math.sin(a * 3 - 1.1) + .35 * math.sin(a * 5); return math.hypot(dx * .82, dy) - r
def height(x, y):
    d = min(abs(x - lane_x(y)), abs(y - lane_y(x)) + .3); h = .10 * sm(1.4, 3.0, d) + .05 * noise.noise(Vector((x * .35, y * .35, 0))) + .018 * noise.noise(Vector((x * 1.7, y * 1.7, 4)))
    p = pond_d(x, y); h -= 1.35 * sm(1.3, -2.2, p); h += .16 * sm(2.6, 1.0, p) * sm(.2, 1.0, p); return h
def ground():
    bm = bmesh.new(); N = 210; ext = 34; col = bm.loops.layers.color.new('Tint'); uv = bm.loops.layers.uv.new('UVMap')
    def co(i): t = i / N * 2 - 1; return ext * (.45 * t + .55 * t ** 3)
    g = [[bm.verts.new((co(i), co(j) + 2, height(co(i), co(j) + 2))) for j in range(N + 1)] for i in range(N + 1)]
    for i in range(N):
        for j in range(N):
            f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])); f.smooth = True
            for l in f.loops:
                x, y, z = l.vert.co; ns = abs(x - lane_x(y)); ew = abs(y - lane_y(x)); lane = max(sm(1.75, 1.25, ns), 0); track = max(sm(1.9, 1.0, ew), 0); wet = sm(1.6, -.4, pond_d(x, y))
                yard = 0
                for (bx, by, br) in ((-7, 5.6, 5.6), (7.2, 5.8, 4.4), (-7.4, -7, 5.4), (8, -7.4, 5.4), (.4, 9.6, 4.2)): yard = max(yard, sm(br + 2, br - 1, math.hypot(x - bx, y - by)))
                grass = max(0, 1 - max(lane, track, yard)) * (.35 + .65 * sm(-.25, .35, noise.noise(Vector((x * .3, y * .3, 9)))))
                l[col] = (lane, grass, wet, 1); l[uv].uv = (x, y)     # masks: brick lane, grass, wet
    me = bpy.data.meshes.new('ground'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ground', me); bpy.context.scene.collection.objects.link(o); kit.PARTS.append((o, 'ground', 'L'))
ground()

# Brick-on-edge lane (kharanja): real bricks, herringbone, only along the main lane.
def kharanja():
    bm = bmesh.new(); col = bm.loops.layers.color.new('Tint'); uv = bm.loops.layers.uv.new('UVMap'); B, T = .235, .085
    for r in range(-150, 150):
        y = r * (T + .006)
        if not -11.5 < y < 14.5: continue
        for c in range(-6, 6):
            x0 = lane_x(y) + (c + .5 + (r % 2) * .5) * (B + .006); e = abs(x0 - lane_x(y))
            if e > 1.38 + .10 * noise.noise(Vector((x0 * 2, y * 2, 1))): continue
            if noise.noise(Vector((x0 * .8, y * .8, 12))) > .46: continue
            z = height(x0, y) + .022 + R.uniform(-.006, .006) - .018 * sm(.9, 1.4, e); k = R.uniform(.72, 1.1); t = R.choice([(.44, .20, .13), (.50, .25, .16), (.38, .18, .13), (.47, .27, .19)])
            m = bmesh.new(); bmesh.ops.create_cube(m, size=1); bmesh.ops.scale(m, vec=(B, T, .09), verts=m.verts); bmesh.ops.bevel(m, geom=[e_ for e_ in m.edges if (e_.verts[0].co.z + e_.verts[1].co.z) > 0], offset=.009, segments=1, affect='EDGES')
            bmesh.ops.delete(m, geom=[f for f in m.faces if f.normal.z < -.5], context='FACES'); M = mtx((x0, y, z - .047), (R.uniform(-.03, .03), R.uniform(-.03, .03), R.uniform(-.035, .035))); vs = {}
            for v in m.verts: vs[v] = bm.verts.new(M @ v.co)
            for f in m.faces:
                g = bm.faces.new([vs[v] for v in f.verts]); g.smooth = False
                for l in g.loops: l[col] = (t[0] * k, t[1] * k, t[2] * k, 1); l[uv].uv = (l.vert.co.x * 2, l.vert.co.y * 2)
            m.free()
    me = bpy.data.meshes.new('bricks'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('bricks', me); bpy.context.scene.collection.objects.link(o); kit.PARTS.append((o, 'clay', 'V'))
kharanja()

# ---------------------------------------------------------------- reusable bits
def door(F, x, y, z, w, h, tint, open_=0, frame=WOOD):
    f = F.sub((x, y, z))
    for s in (-1, 1): box(f((s * (w / 2 - .03), 0, h / 2)), (.07, .12, h), 'wood', frame, cls='V')
    box(f((0, 0, h - .035)), (w, .12, .07), 'wood', frame); lw = (w - .14) / 2
    for s in (-1, 1):
        a = -s * open_; g = f.sub((s * (w / 2 - .07), 0, 0), a)
        cx = -s * lw / 2
        for i in range(3): box(g((cx + (i - 1) * lw / 3, .0, (h - .07) / 2)), (lw / 3 - .004, .034, h - .09), 'wood', tint, bevel=.006)
        for zz in (.22, h * .52, h - .3): box(g((cx, -.026, zz)), (lw - .02, .026, .10), 'wood', tint, bevel=.006)
        box(g((-s * (lw - .05), -.05, h * .48)), (.02, .03, .12), 'metal', IRON, bevel=.004)
def window(F, x, y, z, w, h, tint, bars=6, open_=1.2):
    f = F.sub((x, y, z)); box(f((0, .02, -.03)), (w + .16, .2, .06), 'lime', LIME)
    for s in (-1, 1): box(f((s * (w / 2 - .025), .02, h / 2)), (.05, .08, h), 'wood', tint)
    for zz in (.025, h - .025): box(f((0, .02, zz)), (w, .08, .05), 'wood', tint)
    for i in range(bars): xx = -w / 2 + w * (i + 1) / (bars + 1); tube(f(), [(xx, .03, 0), (xx, .03, h)], .008, 'metal', IRON, n=6)
    for s in (-1, 1):
        g = f.sub((s * w / 2, -.02, 0), s * -open_ if s > 0 else open_); lw = w / 2
        for i in range(2): box(g((-s * lw * (.25 + .5 * i), 0, h / 2)), (lw / 2 - .005, .028, h - .03), 'wood', tint, bevel=.005)
        for zz in (.15, h - .15): box(g((-s * lw / 2, -.022, zz)), (lw - .03, .02, .07), 'wood', tint, bevel=.005)
def dark(M, w, h): quad(M, w, h, 'dark', (.02, .016, .013))
def dark_room(f, x, y, z, w, d, h):
    quad(f((x, y + d, z + h / 2)), w, h, 'dark', (.02, .016, .013))
    for s in (-1, 1): quad(f((x + s * w / 2, y + d / 2, z + h / 2), (0, 0, pi / 2)), d, h, 'dark', (.02, .016, .013))
    quad(f((x, y + d / 2, z + h), (pi / 2, 0, 0)), w, d, 'dark', (.02, .016, .013))
def charpai(F, tint=WOODG):
    L, W, H = 1.85, .92, .42
    for sx in (-1, 1):
        for sy in (-1, 1): lathe(F((sx * L / 2, sy * W / 2, 0)), [(0, 0), (.03, 0), (.036, .12), (.026, .2), (.04, .30), (.043, H + .05), (.03, H + .075), (0, H + .08)], 'wood', tint, n=10)
    for sy in (-1, 1): tube(F(), [(-L / 2, sy * W / 2, H - .02), (L / 2, sy * W / 2, H - .02)], .026, 'wood', tint, n=8)
    for sx in (-1, 1): tube(F(), [(sx * L / 2, -W / 2, H - .02), (sx * L / 2, W / 2, H - .02)], .026, 'wood', tint, n=8)
    sag = lambda u, v, p: Vector((p.x, p.z, -.085 * math.sin(pi * u) * math.sin(pi * v))); quad(F((0, 0, H)), L, W, 'weave', (.74, .62, .42), nx=16, ny=10, bend=sag)
def matka(F, s=1, tint=(.52, .23, .13)): lathe(F((0, 0, 0), scale=(s, s, s)), [(0, 0), (.07, .005), (.15, .06), (.185, .15), (.175, .23), (.12, .30), (.075, .325), (.072, .345), (.10, .375), (.098, .385), (.062, .36), (.06, .33), (.10, .29)], 'clay', tint, n=24)
def chair(F, tint=RED):
    f = F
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
    kit._finish(bm, 'plastic', f(), tint, 'V', keepuv=True)
    for sx in (-1, 1):
        tube(f(), [(sx * .20, -.19, .43), (sx * .245, -.23, 0)], [.024, .018], 'plastic', tint, n=6); tube(f(), [(sx * .18, .19, .43), (sx * .235, .27, 0)], [.024, .018], 'plastic', tint, n=6)
        tube(f(), [(sx * .22, -.18, .43), (sx * .245, -.20, .62), (sx * .245, -.12, .655), (sx * .235, .12, .645), (sx * .20, .245, .60)], .017, 'plastic', tint, n=6)
def bench(F, L=1.6, tint=WOOD):
    box(F((0, 0, .43)), (L, .27, .045), 'wood', tint, uvrot=True)
    for s in (-1, 1): box(F((s * (L / 2 - .16), 0, .2)), (.06, .22, .41), 'wood', tint)
    box(F((0, 0, .16)), (L - .3, .04, .06), 'wood', tint)
def bulb(M): lathe(M, [(0, .02), (.013, .02), (.014, -.03), (.02, -.045), (.034, -.075), (.028, -.10), (0, -.112)], 'glow', (1, .72, .36), n=12)
def bricks_pile(F, nx, ny, nz):
    for k in range(nz):
        for i in range(nx - k // 2):
            for j in range(ny): t = R.uniform(.75, 1.1); box(F((i * .24 - nx * .12 + k * .05, j * .125, .04 + k * .082), (0, 0, R.uniform(-.06, .06))), (.225, .11, .076), 'clay', (.50 * t, .23 * t, .145 * t), bevel=.006, seg=1)

# ---------------------------------------------------------------- 1. Panchayat ghar (north-west): cobalt dado, three arches, flat roof
def panchayat():
    F = Frame((-7.0, 6.6, .08), .16); W, D, H, P = 8.6, 5.4, 3.35, .46
    box(F((0, 0, P / 2 - .1)), (W + .5, D + .5, P + .2), 'concrete', CONC, bevel=.03, cls='L')
    for i in range(3): box(F((0, -D / 2 - .42 - .28 * i, P * (2.5 - i) / 3 - P / 6 + .0)), (2.3, .30, P * (3 - i) / 3 * 1.0), 'concrete', CONC, bevel=.02)
    f = F.sub((0, 0, P))
    wall(f, W, H, .28, 'limeA', LIME, (0, -D / 2 + .14, 0), 0, [(-2.75, 0, 1.75, 2.6, 1), (0, 0, 1.95, 2.72, 1), (2.75, 0, 1.75, 2.6, 1)])
    wall(f, W - .5, H, .24, 'limeA', LIME, (0, -D / 2 + 2.15, 0), 0, [(-2.6, 0, 1.12, 2.2, 0), (0, .95, 1.15, 1.2, 0), (2.6, 0, 1.12, 2.2, 0)])
    for s in (-1, 1): wall(f, D - .5, H, .26, 'limeA', LIME, (s * (W / 2 - .13), 0, 0), pi / 2, [(-1.62, .9, .85, 1.35, .9)] if s < 0 else [(-1.62, .9, .85, 1.35, .9), (.9, 1.0, 1.0, 1.1, 0)])
    wall(f, W, H, .26, 'limeA', LIME, (0, D / 2 - .13, 0), 0)
    box(f((0, 0, H + .07)), (W + .55, D + .55, .15), 'lime', LIME, bevel=.03, cls='L')
    for y, L, r in ((-D / 2 - .16, W + .32, 0), (D / 2 + .16, W + .32, 0)): box(f((0, y, H + .42)), (L, .16, .58), 'limeB', COBALT, bevel=.025, cls='L')
    for s in (-1, 1): box(f((s * (W / 2 + .16), 0, H + .42)), (.16, D + .3, .58), 'limeB', COBALT, bevel=.025, cls='L')
    box(f((0, -D / 2 - .17, H + .74)), (W + .42, .24, .07), 'lime', LIME, bevel=.015)
    for x in (-4.1, -1.38, 1.38, 4.1): box(f((x, -D / 2 - .03, 1.6)), (.34, .12, 3.2), 'limeA', LIME, bevel=.015); box(f((x, -D / 2 - .05, 2.02)), (.44, .18, .09), 'lime', COBALT, bevel=.015)
    door(f, -2.6, -D / 2 + 2.08, 0, 1.12, 2.2, GREEN, 1.15); door(f, 2.6, -D / 2 + 2.08, 0, 1.12, 2.2, GREEN); window(f, 0, -D / 2 + 2.06, .95, 1.15, 1.2, GREEN)
    dark(f((-2.6, -D / 2 + 2.7, 1.1)), 1.8, 2.3); dark(f((0, -D / 2 + 2.6, 1.6)), 1.4, 1.4)
    quad(f((0, -D / 2 - .255, H + .43)), 6.6, .50, 'sign_panchayat', cls='V')
    # notice board, table, chairs, record cupboard, flag pole, tulsi pot
    box(f((1.35, -D / 2 + 1.98, 1.62)), (.86, .05, .72), 'wood', WOOD); quad(f((1.35, -D / 2 + 1.945, 1.62)), .78, .64, 'sign_notice')
    t = f.sub((-1.1, -D / 2 + 1.25, 0), .06); box(t((0, 0, .74)), (1.25, .62, .04), 'wood', WOOD, uvrot=True)
    for sx in (-1, 1):
        for sy in (-1, 1): box(t((sx * .55, sy * .25, .36)), (.05, .05, .72), 'wood', WOOD)
    box(t((-.32, .02, .785)), (.30, .22, .05), 'cloth', (.42, .07, .055), bevel=.008); box(t((-.30, .03, .825)), (.28, .20, .03), 'cloth', (.62, .55, .40), bevel=.006); lathe(t((.4, .1, .76)), [(0, 0), (.032, 0), (.036, .11), (.033, .11), (.03, .01), (0, .01)], 'metal', (.55, .55, .54), n=14)
    chair(f.sub((-1.15, -D / 2 + 1.8, 0), .1), (.055, .16, .36)); chair(f.sub((-1.9, -D / 2 + .85, 0), pi - .5), (.055, .16, .36)); chair(f.sub((.35, -D / 2 + 1.35, 0), -1.9), (.055, .16, .36))
    p = F.sub((-5.0, -D / 2 - 1.5, 0)); lathe(p(), [(0, 0), (.42, 0), (.42, .16), (.28, .2), (.28, .36), (.06, .38), (0, .38)], 'lime', LIME, n=20); tube(p(), [(0, 0, .3), (0, 0, 5.4)], [.034, .024], 'metal', (.62, .61, .58), n=10)
    pot = F.sub((-3.7, -D / 2 - 1.2, 0)); box(pot((0, 0, .36)), (.62, .62, .72), 'limeB', COBALT, bevel=.03); box(pot((0, 0, .76)), (.74, .74, .09), 'lime', LIME, bevel=.02); lathe(pot((0, 0, .8)), [(0, .0), (.22, .0), (.24, .10), (.2, .11), (0, .10)], 'mud', MUD, n=16); PLANTS.append((pot((0, 0, .9)).to_translation(), .42))
PLANTS = []
panchayat()

# ---------------------------------------------------------------- 2. Tea stall (north-east corner): the village's real parliament
def tea():
    F = Frame((5.1, 5.6, .09), -.22); W, D = 4.0, 2.9
    box(F((0, .2, .06)), (W + 1.0, D + 1.9, .22), 'mud', MUDL, bevel=.05, cls='L'); f = F.sub((0, 0, .17))
    wall(f, W, 2.65, .22, 'limeC', MINT, (0, D / 2, 0)); wall(f, D, 2.55, .22, 'limeC', MINT, (-W / 2 + .1, 0, 0), pi / 2, [(-.2, 1.05, .8, .75, 0)]); wall(f, D, 2.55, .22, 'limeC', MINT, (W / 2 - .1, 0, 0), pi / 2)
    # counter with stove
    box(f((-.55, -D / 2 + .15, .43)), (2.5, .62, .86), 'limeD', YELLOW, bevel=.04, cls='L'); box(f((-.55, -D / 2 + .13, .885)), (2.62, .74, .07), 'stone', (.33, .31, .29), bevel=.015)
    s = f.sub((1.32, -D / 2 + .05, 0)); lathe(s(), [(0, 0), (.36, 0), (.35, .55), (.33, .66), (.21, .68), (.20, .5), (0, .45)], 'mud', MUD, n=24); lathe(s((0, 0, .56)), [(0, 0), (.17, 0), (.17, .05), (0, .07)], 'ember', (1, .30, .06), n=16)
    k = s.sub((0, 0, .70), .7); lathe(k(), [(0, 0), (.13, 0), (.165, .04), (.17, .10), (.14, .18), (.08, .225), (.075, .24), (.03, .25), (.018, .275), (0, .28)], 'steel', (.60, .59, .57), n=26); tube(k(), [(.15, 0, .07), (.23, 0, .12), (.265, 0, .20), (.29, 0, .215)], [.028, .02, .014, .013], 'steel', (.60, .59, .57), n=10); tube(k(), [(-.12, 0, .18), (-.13, 0, .30), (0, 0, .355), (.13, 0, .30), (.12, 0, .18)], .009, 'steel', (.5, .49, .47), n=8)
    # counter top: jars, glasses, biscuits
    J = [(.62, .42, .10), (.70, .52, .32), (.45, .26, .13), (.72, .30, .12), (.64, .58, .42)]
    for i in range(5): j = f.sub((-1.62 + i * .235, -D / 2 + .30, .92)); lathe(j(), [(0, 0), (.085, 0), (.09, .02), (.09, .19), (.07, .215), (.07, .225)], 'glass', (.75, .84, .82), n=18); lathe(j((0, 0, .012)), [(0, 0), (.078, 0), (.078, .13), (0, .15)], 'cloth', J[i], n=14); lathe(j((0, 0, .222)), [(0, .03), (.07, .028), (.076, 0), (0, 0)], 'plastic', (.55, .06, .05) if i % 2 else (.06, .19, .42), n=16)
    for i in range(4):
        for j in range(3): g = f.sub((.05 + i * .085, -D / 2 + .0 + j * .085, .92)); lathe(g(), [(0, .004), (.024, .004), (.032, .088), (.029, .088), (.022, .01), (0, .01)], 'glass', (.85, .88, .84), n=10); lathe(g((0, 0, .012)), [(0, 0), (.022, 0), (.028, .058), (0, .06)], 'clay', (.44, .235, .11), n=10)
    for i in range(3):
        for q in range(4 - i): lathe(f((-.42 + q * .072 + i * .036, -D / 2 - .08, .92 + i * .066)), [(0, 0), (.022, 0), (.034, .07), (.030, .07), (.019, .01), (0, .01)], 'clay', (.52, .24, .14), n=10)
    # shelf with the old TV that shows the news, radio, calendar
    box(f((-.12, D / 2 - .33, 1.42)), (3.2, .42, .05), 'wood', WOOD, uvrot=True)
    for x in (-1.6, -.3, 1.0): box(f((x, D / 2 - .22, 1.29)), (.04, .2, .22), 'wood', WOOD)
    tv = f.sub((.70, D / 2 - .37, 1.445), -.05); box(tv((0, .05, .25)), (.66, .34, .50), 'plastic', (.055, .05, .048), bevel=.035, seg=3); box(tv((-.05, -.135, .27)), (.50, .03, .40), 'plastic', (.09, .085, .08), bevel=.014)
    quad(tv(((-.05), -.152, .27)), .43, .335, 'tvscreen', nx=8, ny=6, bend=lambda u, v, p: Vector((p.x, -.022 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2), p.z)))
    for z in (.36, .27): lathe(tv((.265, -.13, z), (pi / 2, 0, 0)), [(0, 0), (.026, 0), (.022, .024), (0, .026)], 'plastic', (.3, .29, .27), n=12)
    for s_ in (-1, 1): tube(tv(), [(0, .08, .5), (s_ * .26, .10, .93)], .004, 'steel', (.6, .6, .6), n=5)
    for i, t in enumerate([(.55, .10, .06), (.70, .48, .10), (.10, .28, .16), (.60, .55, .45), (.08, .19, .40), (.55, .10, .06), (.68, .46, .12)]): box(f((-1.55 + i * .17, D / 2 - .33, 1.555 + .02 * (i % 3))), (.14, .12, .22 + .04 * (i % 3)), 'cloth', t, bevel=.008)
    quad(f((-1.15, D / 2 - .115, 2.12)), .42, .56, 'sign_calendar')
    # sachet strips hanging from the front beam
    strip = [(.60, .08, .06), (.72, .50, .08), (.07, .27, .46), (.10, .36, .16), (.52, .10, .30)]
    for i in range(8):
        x = -1.75 + i * .155; t = strip[i % 5]; n = 5 + (i * 7) % 4
        for q in range(n): box(f((x + .008 * math.sin(q + i), -D / 2 - .08, 2.13 - q * .088), (R.uniform(-.12, .12), 0, R.uniform(-.1, .1))), (.088, .010, .083), 'plastic', t, bevel=.004, seg=1)
    # bamboo posts, beam, tin awning with weights, blue tarpaulin
    for x, y, h in ((-W / 2 - .25, -D / 2 - 1.55, 2.28), (.05, -D / 2 - 1.62, 2.30), (W / 2 + .25, -D / 2 - 1.55, 2.28)): tube(f(), [(x, y, -.1), (x + .02, y, h * .5), (x, y, h)], [.048, .044, .040], 'bamboo', BAMBOO, n=10)
    tube(f(), [(-W / 2 - .45, -D / 2 - 1.56, 2.29), (W / 2 + .45, -D / 2 - 1.58, 2.31)], .038, 'bamboo', BAMBOO, n=8); tube(f(), [(-W / 2 - .2, -D / 2 - .02, 2.52), (W / 2 + .2, -D / 2 - .02, 2.53)], .045, 'bamboo', BAMBOO, n=8)
    for i in range(6): x = -W / 2 - .2 + i * (W + .4) / 5; tube(f(), [(x, D / 2 + .25, 2.80), (x, -D / 2 - 1.75, 2.30)], .026, 'bamboo', BAMBOO, n=6)
    a = math.atan2(.52, 4.95)
    for i in range(5): corrugated(f((-W / 2 + .1 + i * .98, D / 2 + .32, 2.86 + .012 * (i % 2)), (pi - a + pi, 0, pi + R.uniform(-.012, .012))), 1.04, 5.05, (R.uniform(.62, .80), R.uniform(.62, .76), R.uniform(.60, .74)))
    for i in range(7): x = R.uniform(-W / 2, W / 2); y = R.choice([D / 2 - .2, -D / 2 - 1.2, -.4]) + R.uniform(-.2, .2); box(f((x, y, 2.86 + .045 - (D / 2 + .32 - y) * .105), (-a, 0, R.random() * 3)), (.225, .11, .076), 'clay', (.50, .235, .15), bevel=.006)
    # signboard on the awning edge
    q = f.sub((-.1, -D / 2 - 1.86, 2.62)); box(q((0, .03, 0), (-.10, 0, 0)), (3.7, .05, .74), 'wood', (.06, .13, .27), bevel=.012); quad(q((0, .0, 0), (-.10, 0, 0)), 3.62, .66, 'sign_tea')
    for x in (-1.5, 1.5): box(q((x, .1, -.2)), (.05, .05, .75), 'wood', WOOD)
    # wires with bulbs along the front edge
    pts = [(-W / 2 - .2 + (W + .4) * i / 24, -D / 2 - 1.66, 2.24 - .10 * abs(math.sin(pi * i / 6))) for i in range(25)]; tube(f(), pts, .005, 'plastic', (.02, .02, .02), n=5)
    for i in (3, 9, 15, 21): BULBS.append(f(pts[i]).to_translation() - Vector((0, 0, .02))); bulb(Matrix.Translation(BULBS[-1]))
    # benches, table, stools, crates, water drum
    bench(f.sub((-1.3, -D / 2 - 1.18, -.17), .05), 1.7, (.075, .16, .30)); bench(f.sub((1.25, -D / 2 - 2.3, -.17), -.12), 1.6); bench(f.sub((-1.55, -D / 2 - 2.45, -.17), .10), 1.6)
    b = f.sub((-1.4, -D / 2 - 1.85, -.17), .06); box(b((0, 0, .46)), (1.1, .42, .035), 'wood', WOODG, uvrot=True); [box(b((sx * .45, sy * .14, .22)), (.045, .045, .45), 'wood', WOODG) for sx in (-1, 1) for sy in (-1, 1)]
    for x, y in ((-.2, .05), (.22, -.06)): g = b.sub((x, y, .48)); lathe(g(), [(0, .004), (.024, .004), (.032, .088), (.029, .088), (.022, .01), (0, .01)], 'glass', (.85, .88, .84), n=10); lathe(g((0, 0, .012)), [(0, 0), (.022, 0), (.028, .058), (0, .06)], 'clay', (.44, .235, .11), n=10)
    quad(b((.02, .02, .4795), (-pi / 2, 0, .3)), .40, .28, 'sign_paper')
    d = f.sub((W / 2 + .62, -D / 2 + .35, -.17)); lathe(d(), [(0, .02), (.27, .02), (.29, .05), (.28, .3), (.295, .31), (.28, .33), (.28, .6), (.295, .61), (.28, .63), (.28, .88), (.295, .9), (.28, .9), (.26, .86), (0, .84)], 'plastic', (.05, .17, .40), n=24)
    for z in (0, .27): c = f.sub((W / 2 + .55, -D / 2 - .55, -.17 + z), .3 + z); [box(c((0, sy * .17, .06 + .09 * i)), (.44, .02, .07), 'plastic', (.56, .09, .05), bevel=.005) for sy in (-1, 1) for i in range(2)]; [box(c((sx * .21, 0, .06 + .09 * i)), (.02, .34, .07), 'plastic', (.56, .09, .05), bevel=.005) for sx in (-1, 1) for i in range(2)]; [lathe(c((x, y, .02)), [(0, 0), (.03, 0), (.03, .13), (.013, .18), (.013, .22), (0, .225)], 'glass', (.18, .30, .16), n=8) for x in (-.13, 0, .13) for y in (-.09, .07)]
BULBS = []
tea()
LAMP = Frame((5.1, 5.6, .26), -.22)((.2, .25, 2.28)).to_translation(); bulb(Matrix.Translation(LAMP)); tube(Matrix(), [LAMP + Vector((0, 0, .02)), LAMP + Vector((0, 0, .40))], .004, 'plastic', (.02, .02, .02), n=5)

# ---------------------------------------------------------------- 3. Clay-tile house (south-west)
def tile_house(F, W=6.4, D=4.6, H=2.45, rise=1.35, paint=SKYLIME, wallmat='limeE', doorc=(.12, .24, .40), porch=True, lm='L'):
    box(F((0, 0, .12)), (W + .6, D + .6, .36), 'mud', MUDL, bevel=.06, cls=lm); f = F.sub((0, 0, .28))
    wall(f, W, H, .32, wallmat, paint, (0, -D / 2 + .16, 0), 0, [(-.7, 0, 1.15, 2.02, 0), (1.75, .92, .85, .9, 0)], bevel=.05, cls=lm); wall(f, W, H, .32, wallmat, paint, (0, D / 2 - .16, 0), bevel=.05, cls=lm)
    for s in (-1, 1):
        wall(f, D - .3, H, .32, wallmat, paint, (s * (W / 2 - .16), 0, 0), pi / 2, [(.3, 1.2, .5, .5, 1)] if s > 0 else [], bevel=.05, cls=lm)
        bm = bmesh.new(); t = .16; A = [bm.verts.new((x, -D / 2, 0)) if 0 else bm.verts.new((x, y, z)) for x in (-t, t) for y, z in ((-D / 2, -.05), (D / 2, -.05), (0, rise - .02))]
        bm.faces.new(A[:3]); bm.faces.new(A[3:][::-1]); [bm.faces.new((A[i], A[j], A[j + 3], A[i + 3])) for i, j in ((0, 1), (1, 2), (2, 0))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); kit._finish(bm, wallmat, f((s * (W / 2 - .16), 0, H)), paint, lm)
    door(f, -.7, -D / 2 + .10, 0, 1.15, 2.02, doorc, .9); window(f, 1.75, -D / 2 + .06, .92, .85, .9, doorc, 5); dark_room(f, -.7, -D / 2 + .33, 0, 1.5, 1.6, 2.3); dark_room(f, 1.75, -D / 2 + .33, .8, 1.2, .8, 1.2)
    a = math.atan2(rise, D / 2); L = math.hypot(rise, D / 2); front = L + (1.55 if porch else .55); ov = .55
    for s, ln in ((-1, front), (1, L + ov)):
        M = f((0, 0, H + rise + .03), (0, 0, 0 if s > 0 else pi)) @ mtx((0, 0, 0), (-a, 0, 0)); tile_slope(M, W + .9, ln)
        box(M @ mtx((0, ln / 2, -.035)), (W + .9, ln, .03), 'wood', (.13, .085, .055), bevel=0)
        for i in range(9): box(M @ mtx((-(W + .7) / 2 + i * (W + .7) / 8, ln / 2 + .03, -.09)), (.07, ln, .08), 'wood', WOODG, bevel=.012)
    for i in range(int((W + .9) / .30) + 1): lathe(f((-(W + .9) / 2 + i * .30, 0, H + rise + .045), (0, pi / 2, 0)), [(.10, -.02), (.115, .33), (.10, .33)], 'tile', R.choice(CLAY), n=12)
    if porch:
        zr = H + rise - math.sin(a) * (front - .25) - .10; yp = -math.cos(a) * (front - .25)
        for x in (-W / 2 + .1, -W / 6 - .9, W / 6 + .55, W / 2 - .1): tube(f(), [(x, yp, -.28), (x + .015, yp, zr * .5), (x, yp, zr)], [.075, .066, .06], 'wood', WOODG, n=10)
        tube(f(), [(-W / 2 - .35, yp, zr), (W / 2 + .35, yp, zr)], .065, 'wood', WOODG, n=10); box(F((0, yp / 2 - D / 4 + .1, .09)), (W + .2, abs(yp) - D / 2 + .7, .26), 'mud', MUDL, bevel=.05, cls=lm)
    return f
def house():
    F = Frame((-7.3, -6.9, .08), pi + .20); f = tile_house(F)
    charpai(F.sub((-2.2, -3.05, .22), .08)); matka(F.sub((2.5, -2.75, .22))); matka(F.sub((2.95, -2.62, .22)), .8); matka(F.sub((2.72, -3.02, .22)), .62, (.40, .17, .10))
    # dung-cake stack, hay, winnowing baskets
    g = F.sub((4.9, .4, 0), .3)
    for k in range(9):
        rr = .95 - k * .10
        for i in range(max(3, int(rr * 2 * pi / .24))): an = i * .24 / rr + k * .5; lathe(g((rr * math.cos(an), rr * math.sin(an), .07 + k * .13), (.95 + R.uniform(-.1, .1), 0, an + pi / 2)), [(0, 0), (.13, .005), (.14, .025), (.09, .04), (0, .045)], 'dung', (.27 * R.uniform(.85, 1.15), .20, .125), n=9)
    for x, z in ((3.5, 1.3), (3.5, .7)): pass
house()

# ---------------------------------------------------------------- 4. Tent house: painted shop below, bare brick above (south-east)
def tent():
    F = Frame((7.9, -7.0, .08), -.17 + pi); W, D, H = 7.0, 4.8, 3.1
    box(F((0, 0, .1)), (W + .3, D + .3, .34), 'concrete', CONC, bevel=.03, cls='L'); f = F.sub((0, 0, .26))
    wall(f, W, H, .26, 'limeF', YELLOW, (0, -D / 2 + .13, 0), 0, [(-1.25, 0, 3.0, 2.45, 0), (2.35, 0, 1.05, 2.15, 0)]); wall(f, W, H, .26, 'limeF', YELLOW, (0, D / 2 - .13, 0))
    for s in (-1, 1): wall(f, D - .4, H, .26, 'limeF', YELLOW, (s * (W / 2 - .13), 0, 0), pi / 2, [(0, 1.0, 1.0, 1.1, 0)] if s < 0 else [])
    box(f((0, -.12, H + .06)), (W + .5, D + .75, .14), 'concrete', CONC, bevel=.02, cls='L'); g = f.sub((0, 0, H + .13))
    wall(g, W, 2.7, .23, 'brick', (1, 1, 1), (0, -D / 2 + .5, 0), 0, [(-1.9, .0, 1.0, 2.05, 0), (.4, .85, 1.1, 1.15, 0), (2.4, .85, .9, 1.15, 0)], bevel=.008); wall(g, W, 2.7, .23, 'brick', (1, 1, 1), (0, D / 2 - .13, 0), bevel=.008)
    for s in (-1, 1): wall(g, D - .6, 2.7, .23, 'brick', (1, 1, 1), (s * (W / 2 - .12), .18, 0), pi / 2, bevel=.008)
    box(g((0, .1, 2.76)), (W + .2, D - .1, .13), 'concrete', CONC, bevel=.02, cls='L')
    for x in (-3.2, 0, 3.2):
        for y in (-1.6, 2.0):
            box(g((x, y, 2.98)), (.26, .26, .36), 'concrete', CONC, bevel=.012)
            for dx in (-.08, .08):
                for dy in (-.08, .08): tube(g(), [(x + dx, y + dy, 3.0), (x + dx + R.uniform(-.03, .03), y + dy + R.uniform(-.03, .03), 3.0 + R.uniform(.55, .85))], .009, 'metal', (.26, .12, .07), n=5)
    window(g, .4, -D / 2 + .46, .85, 1.1, 1.15, (.16, .30, .22), 7, 1.5); window(g, 2.4, -D / 2 + .46, .85, .9, 1.15, (.16, .30, .22), 6, .7); door(g, -1.9, -D / 2 + .44, 0, 1.0, 2.05, (.20, .11, .07))
    for x, z, w in ((.4, 1.4, 1.5), (2.4, 1.4, 1.2)): dark(g((x, -D / 2 + 1.0, z)), w, 1.4)
    # railing and drying saris
    for i in range(12): x = -W / 2 + .1 + i * (W - .2) / 11; tube(g(), [(x, -D / 2 - .28, 0), (x, -D / 2 - .28, .85)], .011, 'metal', (.12, .22, .18), n=6)
    for z in (.45, .86): tube(g(), [(-W / 2 + .1, -D / 2 - .28, z), (W / 2 - .1, -D / 2 - .28, z)], .015, 'metal', (.12, .22, .18), n=6)
    for x, w, h, t in ((-.55, .95, .78, (.62, .11, .08)), (.95, 1.25, .84, (.80, .50, .08)), (2.35, .8, .74, (.10, .36, .33))):
        quad(g((x, -D / 2 - .31, .86 - h / 2 + .02)), w, h, 'cloth2', t, nx=14, ny=8, bend=lambda u, v, p, x=x: Vector((p.x * (1 - .06 * (1 - v)), -.035 * math.sin(u * 17 + x * 3) * (1.1 - v) - .02 - (.035 * math.sin(pi * min(1, (1 - v) * 5))), p.z + .012 * math.sin(u * 9))))
    # shop: rolled shutter, stacked chairs, tent rolls, big cooking pots, drum, coloured canopy
    dark_room(f, -1.25, -D / 2 + .27, 0, 3.3, 2.6, 2.75); tube(f(), [(-2.8, -D / 2 + .2, 2.42), (.3, -D / 2 + .2, 2.42)], .16, 'tin', (.35, .42, .44), n=14); door(f, 2.35, -D / 2 + .08, 0, 1.05, 2.15, (.10, .22, .38))
    for sx, sy, n, t in ((-2.35, -1.75, 7, RED), (-1.72, -1.70, 5, (.045, .15, .36))):
        for i in range(n): chair(f.sub((sx + .008 * i, sy - .3 + .012 * i, .075 * i), .1 + .02 * math.sin(i * 2)), t)
    for i, t in enumerate([(.60, .09, .06), (.78, .50, .10), (.09, .33, .20), (.62, .12, .30), (.78, .74, .64)]): tube(f(), [(-.55 + (i % 3) * .30, -D / 2 + .7, .14 + .25 * (i // 3)), (-.50 + (i % 3) * .30, -D / 2 + 2.0, .15 + .25 * (i // 3))], .135, 'cloth', t, n=14)
    for x, y, s in ((.85, -D / 2 - .55, 1.0), (1.45, -D / 2 - .42, .72)): lathe(f((x, y, -.18), scale=(s, s, s)), [(0, 0), (.22, .01), (.31, .10), (.33, .24), (.29, .36), (.27, .385), (.33, .40), (.33, .415), (.255, .40), (.27, .30), (0, .29)], 'steel', (.55, .52, .47), n=26)
    cols = [(.62, .085, .06), (.80, .66, .38)]
    for i in range(10):  # scalloped striped canopy
        x0 = -W / 2 + .35 + i * .43; t = cols[i % 2]
        quad(f((x0, 0, 0)), .43, 1.5, 'cloth2', t, nx=4, ny=8, bend=lambda u, v, p: Vector((p.x, -D / 2 - .02 - (1 - v) * 1.5, 2.86 - (1 - v) * .62 - .07 * math.sin(pi * (1 - v)))))
        quad(f((x0, 0, 0)), .43, .26, 'cloth2', cols[(i + 1) % 2], nx=8, ny=3, bend=lambda u, v, p: Vector((p.x, -D / 2 - 1.525, 2.25 - (1 - v) * (.12 + .13 * math.sin(pi * u)))))
    for x in (-W / 2 + .2, -W / 2 + 4.35): tube(f(), [(x, -D / 2 - 1.5, -.3), (x, -D / 2 - 1.5, 2.24)], .022, 'metal', (.45, .44, .42), n=8)
    q = f.sub((-.0, -D / 2 - .03, 2.78 + .02)); quad(f((2.38, -D / 2 - .012, 2.62)), 1.75, .62, 'sign_mobile'); quad(f((-1.25, -D / 2 - .012 - .02, H - .02 + .0)), 0.01, .01, 'dark')
    bb = f.sub((-1.2, -D / 2 - .36, H + .42)); box(bb((0, .03, 0)), (4.5, .05, .82), 'wood', (.45, .06, .05), bevel=.012); quad(bb(), 4.4, .74, 'sign_tent')
tent()

# ---------------------------------------------------------------- 5. More of the village behind (lighter detail)
def small_house(x, y, yaw, W, D, H, paint, mat, top=0):
    F = Frame((x, y, .06), yaw); box(F((0, 0, .08)), (W + .3, D + .3, .3), 'mud', MUDL, bevel=.04, cls='L'); f = F.sub((0, 0, .2))
    wall(f, W, H, .26, mat, paint, (0, -D / 2 + .13, 0), 0, [(-W * .2, 0, 1.05, 2.05, 0), (W * .24, .95, .9, .95, 0)], cls='L'); wall(f, W, H, .26, mat, paint, (0, D / 2 - .13, 0), cls='L')
    for s in (-1, 1): wall(f, D - .3, H, .26, mat, paint, (s * (W / 2 - .13), 0, 0), pi / 2, cls='L')
    door(f, -W * .2, -D / 2 + .08, 0, 1.05, 2.05, R.choice([GREEN, (.12, .24, .40), (.30, .14, .08)])); window(f, W * .24, -D / 2 + .06, .95, .9, .95, R.choice([GREEN, (.12, .24, .40)]), 5, 1.4); dark(f((W * .24, -D / 2 + .6, 1.4)), 1.1, 1.1)
    box(f((0, 0, H + .06)), (W + .5, D + .5, .14), 'concrete', CONC, bevel=.02, cls='L')
    for yy in (-D / 2 - .1, D / 2 + .1): box(f((0, yy, H + .36)), (W + .35, .13, .5), mat, paint, bevel=.02, cls='L')
    for s in (-1, 1): box(f((s * (W / 2 + .1), 0, H + .36)), (.13, D + .2, .5), mat, paint, bevel=.02, cls='L')
    if top: lathe(f((W * .2, D * .1, H + .12)), [(0, .1), (.48, .1), (.5, .15), (.5, .8), (.44, .92), (.2, 1.02), (.2, 1.08), (0, 1.1)], 'plastic', (.025, .025, .026), n=24); [box(f((W * .2 + dx, D * .1, H + .15)), (.12, .9, .16), 'clay', (.48, .23, .15)) for dx in (-.35, .35)]
    return f
tile_house(Frame((-15.5, -4.6, .08), 1.15), 5.4, 4.2, 2.3, 1.2, (.62, .47, .30), 'mudwall', (.24, .13, .07), porch=False)
small_house(7.6, 14.2, .10, 6.2, 4.6, 3.0, PINK, 'limeF', 1); tile_house(Frame((14.8, 8.6, .08), -.95), 5.6, 4.2, 2.35, 1.25, PALE, 'limeE', (.10, .30, .24), porch=False)
small_house(-6.6, 16.8, .05, 6.4, 4.8, 3.1, MINT, 'limeC', 0); tile_house(Frame((17.0, -3.4, .08), -1.45), 5.6, 4.2, 2.3, 1.2, SKYLIME, 'limeE', (.40, .12, .08), porch=False); small_house(-15.2, 18.6, .5, 5.6, 4.4, 2.9, PALE, 'limeF', 1)
f = small_house(-1.0, -17.6, pi - .06, 6.6, 4.6, 3.0, COBALT, 'limeB', 0)

# Wall with the painted cement advert, low brick walls
def low_wall(x0, y0, x1, y1, h=1.15, mat='brick', tint=(1, 1, 1), cap=True):
    L = math.hypot(x1 - x0, y1 - y0); F = Frame(((x0 + x1) / 2, (y0 + y1) / 2, height((x0 + x1) / 2, (y0 + y1) / 2) - .12), math.atan2(y1 - y0, x1 - x0)); wall(F, L, h + .12, .22, mat, tint, bevel=.012)
    if cap: box(F((0, 0, h + .15)), (L + .04, .30, .06), 'concrete', CONC, bevel=.012, cls='L')
    return F
F = low_wall(12.4, .9, 12.0, 4.9, 1.9, 'limeF', PALE); quad(F((0, .118, 1.08), (0, 0, pi)), 3.5, 1.4, 'sign_wall')
low_wall(-12.3, 3.4, -11.7, 9.6, 1.0); low_wall(-3.6, -9.9, -3.2, -13.8, 1.05); low_wall(4.2, -11.0, 4.5, -14.4, 1.1); low_wall(-11.8, -1.9, -15.8, -1.4, .95); low_wall(3.4, 12.0, 4.2, 15.6, 1.0)

# ---------------------------------------------------------------- 6. Peepal tree on its platform
def peepal():
    F = Frame((.9, 9.9, .06)); n = 40
    lathe(F(), [(0, 0), (2.35, 0), (2.33, .58), (2.42, .60), (2.42, .70), (1.9, .71), (0, .73)], 'limeR', LIME, n=n, cls='L')
    tr = [(0, 0, .6), (.06, .05, 1.5), (-.05, .1, 2.5), (.08, .02, 3.6)]; tube(F(), [(0, 0, .5), (.02, 0, .8)] + tr[1:], [.80, .56, .46, .42, .38], 'bark', (.36, .30, .24), n=18)
    for i in range(9):  # roots and fused stems
        a = i * 2 * pi / 9 + R.uniform(-.2, .2); r = R.uniform(.62, 1.05); tube(F(), [(r * math.cos(a), r * math.sin(a), .66), (.5 * math.cos(a), .5 * math.sin(a), .86), (.34 * math.cos(a + .2), .34 * math.sin(a + .2), 1.5), (.28 * math.cos(a + .5), .28 * math.sin(a + .5), 2.7), (.2 * math.cos(a + .7), .2 * math.sin(a + .7), 3.5)], [.07, .17, .19, .17, .12], 'bark', (.38, .32, .255), n=10)
    B = []
    for i in range(9):
        a = i * 2.4 + .4; e = R.uniform(.45, 1.0) if i % 3 else R.uniform(.02, .22); L = R.uniform(2.4, 3.7) if i % 3 else R.uniform(3.0, 3.9); p = Vector((.1 * math.cos(a), .1 * math.sin(a), R.uniform(2.9, 3.7))); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); pts = [p]
        for k in range(1, 6): pts.append(p + d * L * k / 5 + Vector((R.uniform(-.12, .12), R.uniform(-.12, .12), .10 * k * k / 5)))
        tube(F(), pts, [.21, .17, .13, .10, .07, .045], 'bark', (.38, .32, .255), n=9); B.append(pts)
        for q in range(3): s = pts[2 + q]; dd = (d + Vector((R.uniform(-.8, .8), R.uniform(-.8, .8), R.uniform(0, .7)))).normalized(); e2 = [s, s + dd * .7, s + dd * 1.45 + Vector((0, 0, .1))]; tube(F(), e2, [.07, .05, .025], 'bark', (.38, .32, .255), n=6); B.append(e2)
    for z in (1.42, 1.50, 1.56, 1.66, 1.71): tube(F(), [((.50 + .012 * math.sin(i)) * math.cos(i * pi / 14), (.50 + .012 * math.sin(i)) * math.sin(i * pi / 14), z + .02 * math.sin(i * pi / 7 + z * 9)) for i in range(29)], .012, 'cloth', (.62, .07, .05) if z != 1.56 else (.80, .52, .10), n=5, caps=False)
    for a in (-1.9, -1.5, -1.15, -2.3): lathe(F((1.5 * math.cos(a), 1.5 * math.sin(a), .725)), [(0, .01), (.02, .01), (.045, .028), (.04, .03), (.02, .018), (0, .018)], 'clay', (.50, .22, .12), n=10)
    return [F.M @ Vector(p) for b in B for p in b[1:]]
TREE = peepal()

# ---------------------------------------------------------------- 7. Handpump, poles and wires, cart, straw, scattered life
def pump():
    F = Frame((-3.1, 2.7, .10), .5); lathe(F(), [(0, 0), (.95, 0), (1.0, .03), (1.0, .12), (.90, .13), (.88, .07), (0, .05)], 'concrete', CONC, n=30, cls='L'); box(F((0, -1.45, .03)), (.24, 1.2, .07), 'concrete', CONC, bevel=.015)
    g = (.13, .27, .24); lathe(F(), [(0, .05), (.15, .05), (.15, .09), (.085, .10), (.085, .72), (.13, .73), (.13, .76), (.075, .77), (.075, 1.02), (.125, 1.03), (.125, 1.06), (0, 1.06)], 'metal', g, n=20)
    box(F((0, .02, 1.17)), (.19, .27, .24), 'metal', g, bevel=.02); tube(F(), [(0, -.05, .90), (0, -.26, .88), (0, -.33, .80), (0, -.335, .74)], [.036, .034, .032, .034], 'metal', g, n=12); tube(F(), [(0, .10, 1.22), (0, .5, 1.12), (0, 1.02, .86), (0, 1.10, .80)], [.022, .019, .018, .022], 'metal', (.30, .30, .29), n=10)
    b = F.sub((.02, -.36, .1)); lathe(b(), [(0, 0), (.115, 0), (.15, .24), (.158, .245), (.158, .255), (.143, .25), (.11, .02), (0, .02)], 'plastic', (.70, .33, .04), n=22); tube(b(), [(.15 * math.cos(a), .0 + .03 * math.sin(a * 1.0), .24 + .15 * math.sin(a)) for a in [pi * i / 12 for i in range(13)]], .005, 'metal', (.5, .5, .5), n=5); lathe(b((0, 0, .2)), [(0, 0), (.138, 0)], 'water2', (.3, .4, .4), n=20)
pump()
POLES = [(8.8, 2.0), (-3.3, -9.3), (3.4, -14.8), (3.6, 13.6), (13.4, .2), (-12.6, .9), (-3.2, -20.5), (22, -.4)]
def pole(x, y):
    F = Frame((x, y, height(x, y) - .1), .1); bm = bmesh.new(); box(F((0, 0, 3.6)), (.22, .18, 7.2), 'concrete', (.50, .475, .43), bevel=.025); box(F((0, 0, 6.8)), (1.5, .08, .09), 'metal', IRON)
    for dx in (-.62, 0, .62): lathe(F((dx, 0, 6.85)), [(0, 0), (.02, 0), (.02, .06), (.05, .07), (.055, .12), (.035, .13), (.05, .15), (.04, .2), (0, .21)], 'glass', (.72, .72, .68), n=12)
for p in POLES: pole(*p)
def wire(a, b, za=7.05, zb=7.05, sag=.55, n=18, r=.009):
    A, B = Vector((*a, za)), Vector((*b, zb)); tube(Matrix(), [A.lerp(B, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)], r, 'plastic', (.02, .02, .02), n=4, caps=False)
for a, b in ((0, 1), (1, 2), (0, 3), (0, 4), (1, 5), (2, 6), (4, 7)):
    for dx in (-.62, 0, .62): wire((POLES[a][0] + dx, POLES[a][1]), (POLES[b][0] + dx, POLES[b][1]), sag=.45 + .15 * R.random())
wire(POLES[0], (6.4, 6.6), 6.6, 3.0, .25); wire(POLES[0], (-3.4, 4.6), 6.6, 4.2, .6); wire(POLES[1], (-5.5, -6.0), 6.5, 3.6, .25); wire(POLES[1], (4.8, -8.0), 6.5, 6.0, .5)
# strings of coloured paper flags across the crossing (wedding season)
def flags(a, b, sag, n):
    A, B = Vector(a), Vector(b); pts = [A.lerp(B, i / 30) - Vector((0, 0, sag * 4 * (i / 30) * (1 - i / 30))) for i in range(31)]; tube(Matrix(), pts, .004, 'cloth', (.7, .65, .5), n=4, caps=False); d = (B - A).normalized(); ang = math.atan2(d.y, d.x); C = [(.70, .09, .06), (.82, .52, .07), (.08, .36, .22), (.72, .14, .36), (.07, .24, .52)]
    for i in range(n):
        t = (i + .5) / n; p = A.lerp(B, t) - Vector((0, 0, sag * 4 * t * (1 - t))); bm = bmesh.new(); w, h = .15, .21; vs = [bm.verts.new(v) for v in ((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, .01, -h * .55), (0, .02, -h), (-w / 2, .01, -h * .55))]; bm.faces.new(vs); kit._finish(bm, 'cloth2', mtx(p, (R.uniform(-.35, .35), 0, ang)), C[i % 5], 'V', smooth=False)
flags((-3.3, 4.55, 3.95), (8.8, 2.0, 5.3), .95, 46); flags((-3.3, 4.55, 3.9), (4.7, -4.6, 3.75), .75, 44); flags((-4.6, -4.7, 3.0), (4.7, -4.9, 3.9), .55, 34)
def cart():
    F = Frame((2.6, -3.35, .1), 1.25)
    for i in range(7): box(F((0, -.48 + i * .16, .82)), (1.95, .15, .032), 'wood', (.20, .30, .36), bevel=.006, uvrot=True)
    for s in (-1, 1): box(F((0, s * .52, .86)), (1.98, .035, .12), 'wood', (.45, .11, .07), bevel=.006, uvrot=True); box(F((s * .97, 0, .86)), (.035, 1.05, .12), 'wood', (.45, .11, .07), bevel=.006)
    for sx in (-1, 1):
        box(F((sx * .62, 0, .74)), (.06, .95, .08), 'wood', WOOD)
        for sy in (-1, 1):
            M = F((sx * .62, sy * .5, .33), (pi / 2, 0, 0)); tube(M, [(.31 * math.cos(a), .31 * math.sin(a), 0) for a in [2 * pi * i / 28 for i in range(29)]], .021, 'plastic', (.03, .03, .03), n=8, caps=False); tube(M, [(.28 * math.cos(a), .28 * math.sin(a), 0) for a in [2 * pi * i / 28 for i in range(29)]], .011, 'metal', (.5, .5, .5), n=6, caps=False)
            for q in range(12): a = 2 * pi * q / 12; tube(M, [(0, 0, 0), (.28 * math.cos(a), .28 * math.sin(a), 0)], .003, 'metal', (.55, .55, .55), n=4, caps=False)
            box(F((sx * .62, sy * .5, .56)), (.04, .06, .42), 'metal', IRON)
    veg = [((.62, .10, .05), .042), ((.75, .60, .30), .045), ((.48, .08, .12), .046), ((.16, .33, .08), .05), ((.80, .42, .06), .043), ((.70, .72, .62), .05)]
    for b, (t, r) in enumerate(veg):
        g = F.sub((-.66 + (b % 3) * .64, -.25 + (b // 3) * .5, .84)); lathe(g(), [(0, .005), (.20, .005), (.265, .07), (.255, .075), (.19, .015), (0, .015)], 'weave2', (.55, .38, .17), n=20)
        for i in range(26): a = i * 2.4; rr = .035 * math.sqrt(i) ; z = .06 + .13 * (1 - (rr / .19) ** 2); lathe(g((rr * math.cos(a), rr * math.sin(a), max(z, .05)), (R.random() * 3, R.random() * 3, 0)), [(0, -r), (r * .75, -r * .66), (r, 0), (r * .75, r * .66), (0, r)], 'veg', t, n=8, var=.16)
cart()
def straw(x, y, r, h): lathe(Frame((x, y, height(x, y) - .05))(), [(0, 0), (r * .94, 0), (r, h * .25), (r * .93, h * .55), (r * .66, h * .8), (r * .3, h * .96), (0, h)], 'hay', (.66, .50, .24), n=30, cls='V')
straw(-12.6, -8.6, 1.5, 2.6); straw(-14.6, -10.6, 1.1, 1.9); straw(14.6, -9.8, 1.35, 2.3)
bricks_pile(Frame((3.6, -12.4 + 3.2, .1), .3), 6, 3, 6); charpai(Frame((-1.9, 7.4, .12), .9)); bench(Frame((3.9, 8.7, .12), 1.9), 1.5)
for x, y, s in ((-4.4, 2.3, .9), (-4.15, 2.75, .7)): matka(Frame((x, y, .12)), s)
[chair(Frame((x, y, .11), a), RED) for x, y, a in ((-.9, 6.6, 2.7), (4.3, -4.0, 2.2))]
# pond steps and washing stone
P = Frame((-12.7, 7.9, 0), -1.45)
for i in range(6): box(P((0, -.5 - i * .34 + .4, .02 - i * .19)), (3.4, .42, .3), 'stone', (.42, .37, .31), bevel=.02, cls='L')
for x, y, s in ((-13.2, 11.6, .5), (-13.7, 5.2, .4), (-14.6, 14.2, .6), (2.2, -6.3, .16), (-2.7, -1.6, .13), (-2.4, 4.4, .15), (4.7, 1.1, .14), (3.1, -7.2, .2)): box(Matrix.Translation((x, y, height(x, y) + s * .2)) @ mtx((0, 0, 0), (R.random(), R.random(), R.random() * 3)), (s * 1.5, s, s * .8), 'stone', (.40, .36, .30), bevel=s * .3, seg=3)
# brick kiln chimney far away
K = Frame((-34, 62, -.5)); lathe(K(), [(0, 0), (2.6, 0), (2.4, 2.5), (1.55, 3), (.95, 19), (1.1, 19.2), (1.1, 19.8), (.75, 19.8), (.7, 18), (0, 18)], 'kiln', (.46, .22, .15), n=24, cls='V')

warp_all(.028, .5)
import json
json.dump({'tree': [list(p) for p in TREE], 'plants': [[*p, s] for p, s in PLANTS], 'bulbs': [list(b) for b in BULBS], 'lamp': list(LAMP), 'pond': list(POND)}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models', 'village.json'), 'w'))
bpy.context.scene['parts'] = 1
# join per material + light class
groups = {}
for o, mat, cls in kit.PARTS: groups.setdefault((mat, cls), []).append(o)
tot = 0
for (mat, cls), obs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = f'{mat}__{cls}'; o.data.name = o.name; m = bpy.data.materials.new(o.name); o.data.materials.clear(); o.data.materials.append(m); t = sum(len(p.vertices) - 2 for p in o.data.polygons); tot += t; print('PART', o.name, t)
print('TOTAL', tot)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--') + 1])
