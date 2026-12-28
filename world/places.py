# The small temple and Raju's repair corner, added after the village was baked. blender -b --python world/places.py -- public/models/places.glb
# Every node is called <thing>__<surface>, as in world/shed.py. The front of each thing is at -y here (+z in the game).
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit
from kit import box, lathe, tube, wall, quad, Frame, R
from mathutils import Vector
pi = math.pi; F = Frame(); LIME = (.80, .77, .69); SAFF = (.78, .36, .07); COBALT = (.075, .205, .46); CONC = (.50, .47, .42); BRASS = (.80, .56, .17); STONE = (.13, .125, .12)
WOOD = (.30, .215, .15); BAMBOO = (.52, .37, .18); BLACK = (.035, .036, .04); STEEL = (.62, .62, .60); MARIGOLD = [(.85, .40, .03), (.88, .56, .05)]; done = []

def thing(name, build):
    kit.PARTS.clear(); build(); by = {}
    for o, m, _ in kit.PARTS: by.setdefault(m, []).append(o)
    for m, obs in by.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        obs[0].name = obs[0].data.name = f'{name}__{m}'; done.append(obs[0]); print('PART', obs[0].name, sum(len(p.vertices) - 2 for p in obs[0].data.polygons))

def flower(p, i, r=.026): lathe(F(p), [(0, -r), (r * .8, -r * .6), (r, 0), (r * .8, r * .6), (0, r)], 'cloth', MARIGOLD[i % 2], n=7)
def garland(a, b, sag, n):  # marigolds on a string between two points
    A, B = Vector(a), Vector(b)
    for i in range(n): t = i / (n - 1); flower(A.lerp(B, t) - Vector((0, 0, sag * 4 * t * (1 - t))), i)

def mandir():  # 2.0 wide, floor at .45, the tower tops out at about 3.9
    box(F((0, 0, .17)), (2.05, 2.25, .56), 'concrete', CONC, bevel=.03); box(F((0, -1.30, .06)), (1.15, .42, .36), 'concrete', CONC, bevel=.03)
    f = F.sub((0, .12, .45)); W, H = 1.46, 1.62
    wall(f, W, H, .16, 'lime', LIME, (0, -W / 2 + .08, 0), 0, [(0, 0, .78, 1.30, 1)], cls='V')
    for s in (-1, 1): box(f((s * (W / 2 - .08), 0, H / 2)), (.16, W - .04, H), 'lime', LIME, bevel=.015)
    box(f((0, W / 2 - .08, H / 2)), (W - .04, .16, H), 'lime', LIME, bevel=.015); box(f((0, 0, .06)), (W + .10, W + .10, .13), 'lime', SAFF, bevel=.02); box(f((0, 0, H + .05)), (W + .28, W + .28, .13), 'lime', SAFF, bevel=.03); box(f((0, 0, H + .15)), (W + .10, W + .10, .09), 'lime', LIME, bevel=.02)
    z = H + .19  # the tower: square courses that lean in as they rise, each with a raised rib in the middle of every side
    for i in range(10):
        t = i / 10; w = 1.30 * (1 - t ** 1.7 * .74); box(f((0, 0, z + .07)), (w, w, .125), 'lime', SAFF if i % 3 == 2 else LIME, bevel=.022)
        for a in range(4): g = f.sub((0, 0, z + .07), a * pi / 2); box(g((0, -w / 2 - .012, 0)), (w * .30, .06, .135), 'lime', LIME if i % 3 == 2 else SAFF, bevel=.014)
        z += .132
    lathe(f((0, 0, z)), [(0, 0), (.15, 0), (.24, .04), (.25, .08), (.15, .13), (0, .13)], 'lime', SAFF, n=20)
    lathe(f((0, 0, z + .13)), [(0, 0), (.05, 0), (.045, .03), (.10, .07), (.115, .12), (.08, .17), (.035, .19), (.05, .21), (.02, .25), (.012, .31), (0, .33)], 'steel', BRASS, n=18)
    p = Vector((.20, .30, z - .55)); tube(f(), [p, p + Vector((.03, .03, 1.35))], .013, 'bamboo', BAMBOO, n=6)
    bm = bmesh.new(); q = [(0, 0, 0), (.20, .025, -.05), (.40, -.02, -.13), (.55, .02, -.19), (.40, -.01, -.25), (.20, .03, -.30), (0, 0, -.34)]; vs = [bm.verts.new(v) for v in q]; bm.faces.new(vs); kit._finish(bm, 'cloth2', f(p + Vector((.03, .03, 1.33))), (.86, .30, .03), 'V', smooth=False)
    # inside: a plain dark stone on a low plinth, with a marigold garland and a lamp
    box(f((0, .22, .20)), (.62, .52, .18), 'stone', (.52, .49, .44), bevel=.02); lathe(f((0, .24, .28)), [(0, 0), (.150, 0), (.155, .10), (.145, .24), (.11, .34), (.05, .39), (0, .40)], 'stone', STONE, n=20); box(f((0, .092, .50)), (.10, .012, .012), 'cloth', (.86, .80, .66), bevel=0); box(f((0, .094, .475)), (.10, .012, .010), 'cloth', (.86, .80, .66), bevel=0)
    for i in range(18): a = 2 * pi * i / 18; flower(f.M @ Vector((.175 * math.cos(a), .24 + .175 * math.sin(a), .385 - .05 * math.sin(a))), i, .024)
    lathe(f((.20, .02, .29)), [(0, .004), (.02, 0), (.045, .024), (.041, .026), (.016, .010), (0, .010)], 'clay', (.52, .24, .13), n=12); lathe(f((.20, -.008, .315)), [(0, 0), (.009, .012), (.006, .030), (0, .046)], 'ember', (1, .55, .12), n=8)
    y = .12 - W / 2 - .05; garland((-.46, y, .45 + 1.45), (0, y, .45 + 1.47), .10, 13); garland((0, y, .45 + 1.47), (.46, y, .45 + 1.45), .10, 13)
    for s in (-1, 1): garland((s * .46, y, .45 + 1.45), (s * .46, y, .45 + .95), 0, 10)
    for s in (-1, 1): tube(F(), [(s * .30, -.55, 2.10), (s * .30, -.98, 2.06)], .022, 'metal', (.13, .12, .11), n=8)
    tube(F(), [(-.36, -.96, 2.06), (.36, -.96, 2.06)], .018, 'metal', (.13, .12, .11), n=8)

def bell():  # hangs from its origin
    tube(F(), [(0, 0, 0), (0, 0, -.13)], .006, 'metal', (.13, .12, .11), n=6); lathe(F((0, 0, -.33)), [(0, .035), (.075, .012), (.098, 0), (.100, .012), (.078, .05), (.066, .12), (.052, .165), (.022, .19), (.014, .21), (0, .212)], 'steel', BRASS, n=22); tube(F(), [(0, 0, -.18), (0, 0, -.35)], .006, 'metal', BLACK, n=6); lathe(F((0, 0, -.365)), [(0, 0), (.017, .008), (.018, .022), (0, .034)], 'metal', BLACK, n=10); tube(F(), [(0, 0, -.35), (.01, -.01, -.50), (0, 0, -.62)], .005, 'cloth', (.62, .07, .05), n=5)

def ring(M, r, t, tint, n=30): tube(M, [(r * math.cos(2 * pi * i / n), r * math.sin(2 * pi * i / n), 0) for i in range(n + 1)], t, 'plastic', tint, n=8, caps=False)
def repair():  # a tarpaulin on four bamboo poles against the lane wall (+y), open to the lane
    P = [(-.98, -.85, 2.02), (.98, -.85, 2.05), (-.98, .62, 2.26), (.98, .62, 2.24)]
    for x, y, h in P: tube(F(), [(x, y, -.15), (x + R.uniform(-.02, .02), y, h * .5), (x, y, h)], [.034, .031, .027], 'bamboo', BAMBOO, n=8)
    for a, b in ((0, 1), (2, 3), (0, 2), (1, 3)): p, q = Vector(P[a]), Vector(P[b]); d = (q - p).normalized() * .16; tube(F(), [p - d, (p + q) / 2 - Vector((0, 0, .02)), q + d], .020, 'bamboo', BAMBOO, n=6)
    nx, ny = 12, 9; bm = bmesh.new(); V = []
    for j in range(ny + 1):
        for i in range(nx + 1): u, v = i / nx, j / ny; x = -1.16 + 2.32 * u; y = -1.04 + 1.84 * v; z = 2.03 + .215 * v + .035 - .10 * math.sin(pi * u) * math.sin(pi * v) + .012 * math.sin(u * 19 + v * 7); V.append(bm.verts.new((x, y, z - (.09 if j == 0 else 0) - (.05 if i in (0, nx) else 0))))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; bm.faces.new((V[a], V[a + 1], V[a + nx + 2], V[a + nx + 1]))
    kit._finish(bm, 'cloth2', F(), (.06, .20, .42), 'V')
    for x, z in ((-.55, 1.66), (.02, 1.58), (.52, 1.68)): ring(F((x, .56, z), (pi / 2, 0, R.uniform(-.1, .1))), .315, .021, BLACK); tube(F(), [(x, .58, z + .30), (x, .60, 2.21)], .004, 'cloth', (.7, .65, .5), n=4)
    ring(F((.72, -.80, 1.62), (pi / 2, 0, .3)), .30, .022, (.05, .05, .05))  # the tyre at the front pole is the shop's sign
    for i in range(3): ring(F((.66, .36, .025 + i * .045), (0, 0, i)), .31, .022, BLACK)
    box(F((-.66, .30, .19)), (.52, .36, .34), 'wood', (.36, .27, .18), bevel=.012, uvrot=True); box(F((-.66, .30, .43)), (.40, .20, .14), 'metal', (.48, .06, .05), bevel=.014); tube(F(), [(-.76, .30, .50), (-.74, .30, .545), (-.58, .30, .545), (-.56, .30, .50)], .007, 'metal', BLACK, n=6)
    lathe(F((.52, -.38, 0)), [(0, .012), (.20, .012), (.24, .14), (.255, .145), (.25, .155), (.232, .15), (.19, .025), (0, .025)], 'steel', STEEL, n=24); lathe(F((.52, -.38, .10)), [(0, 0), (.218, 0), (0, .001)], 'water2', (.3, .36, .36), n=24)
    lathe(F((-.62, -.30, 0)), [(0, 0), (.028, 0), (.028, .42), (.020, .43), (.007, .435), (.007, .60), (0, .60)], 'metal', (.10, .22, .40), n=12); tube(F(), [(-.72, -.30, .60), (-.52, -.30, .60)], .011, 'wood', WOOD, n=8); box(F((-.62, -.30, .012)), (.20, .07, .02), 'metal', BLACK, bevel=.005); tube(F(), [(-.60, -.31, .05), (-.48, -.42, .02), (-.36, -.34, .015), (-.30, -.46, .015)], .007, 'plastic', BLACK, n=6)
    for x, y, a in ((-.20, -.42, .4), (-.12, -.50, 1.2), (.10, .10, 2.2)): box(F((x, y, .012), (0, 0, a)), (.17, .022, .010), 'steel', STEEL, bevel=.003, seg=1)

def jug(): lathe(F((0, 0, -.13)), [(0, 0), (.040, 0), (.044, .01), (.044, .12), (.050, .135), (.046, .135), (.040, .12), (.040, .015), (0, .012)], 'steel', STEEL, n=18); tube(F(), [(.044, 0, -.02), (.080, 0, -.03), (.080, 0, -.09), (.044, 0, -.10)], .006, 'steel', STEEL, n=6)
def glass(): lathe(F((0, 0, -.05)), [(0, .004), (.024, .004), (.032, .088), (.029, .088), (.022, .01), (0, .01)], 'steel', (.80, .78, .70), n=12); lathe(F((0, 0, -.038)), [(0, 0), (.022, 0), (.028, .05), (0, .052)], 'clay', (.44, .235, .11), n=12)
def ledger(): box(F(), (.17, .245, .022), 'cloth', (.55, .05, .04), bevel=.005); box(F((.004, 0, 0)), (.166, .235, .016), 'cloth', (.86, .82, .70), bevel=.002, seg=1); tube(F(), [(-.03, -.124, .012), (-.03, 0, .014), (-.03, .124, .012)], .003, 'cloth', (.85, .75, .45), n=4)

def poles():  # Gupta ji's tent poles, tied in a bundle and left lying along x, with a folded cloth on top
    for i, (y, z) in enumerate([(-.13, .05), (-.04, .05), (.05, .05), (.14, .05), (-.09, .135), (.005, .135), (.095, .135), (-.04, .215), (.05, .215)]): e = R.uniform(-.09, .09); tube(F(), [(-1.25 + e, y, z), (e, y + R.uniform(-.01, .01), z), (1.25 + e, y, z)], [.046, .043, .040], 'bamboo', BAMBOO if i % 3 else (.44, .30, .14), n=9)
    for x in (-.75, .75): tube(F(), [(x, -.19, .02), (x, -.19, .10), (x, -.09, .27), (x, .10, .27), (x, .20, .10), (x, .20, .02)], .011, 'cloth', (.62, .55, .38), n=6)
    box(F((.05, 0, .30), (0, 0, .06)), (.62, .34, .09), 'cloth2', (.62, .07, .05), bevel=.03); box(F((.07, .01, .375), (0, 0, -.05)), (.56, .30, .07), 'cloth2', (.80, .52, .08), bevel=.025)

def crate(h=.44):  # an upturned wooden crate
    for i in range(4): box(F((-.195 + i * .13, 0, h - .012)), (.118, .46, .022), 'wood', WOOD, bevel=.004, uvrot=True)
    for s in (-1, 1):
        for z in (.08, .22, .36): box(F((0, s * .22, z)), (.50, .018, .10), 'wood', (.36, .26, .17), bevel=.004); box(F((s * .24, 0, z)), (.018, .42, .10), 'wood', (.33, .24, .16), bevel=.004)
def snack():  # a steel plate of pakoras with green chutney
    crate(); lathe(F((0, 0, .445)), [(0, .004), (.13, .004), (.175, .022), (.178, .027), (.13, .012), (0, .012)], 'steel', STEEL, n=28); lathe(F((.095, -.05, .457)), [(0, 0), (.028, 0), (.036, .026), (.031, .026), (.026, .012), (0, .012)], 'steel', STEEL, n=14); lathe(F((.095, -.05, .472)), [(0, 0), (.028, 0), (0, .004)], 'cloth', (.12, .33, .06), n=12)
    for i in range(13): a = i * 2.4; r = .018 * math.sqrt(i) * 1.45; s = R.uniform(.85, 1.15); lathe(F((-.03 + r * math.cos(a), .015 + r * math.sin(a), .465 + .024 * (i < 5)), (R.uniform(-.5, .5), R.uniform(-.5, .5), a)), [(0, -.017 * s), (.018 * s, -.013 * s), (.026 * s, 0), (.017 * s, .014 * s), (0, .018 * s)], 'clay', (.60 + .06 * (i % 3), .31, .07), n=8)
def lantern():  # a hurricane lantern on the crate
    crate(); f = F.sub((0, 0, .44)); lathe(f(), [(0, 0), (.075, 0), (.080, .015), (.075, .05), (.045, .065), (0, .065)], 'metal', (.42, .06, .04), n=20); lathe(f((0, 0, .215)), [(0, .06), (.022, .055), (.030, .025), (.055, .015), (.052, 0), (0, 0)], 'metal', (.42, .06, .04), n=20); lathe(f((0, 0, .075)), [(0, 0), (.012, .015), (.017, .04), (.008, .075), (0, .10)], 'ember', (1, .6, .15), n=12)
    for s in (-1, 1): tube(f(), [(s * .070, 0, .04), (s * .088, 0, .12), (s * .080, 0, .21), (s * .045, 0, .235)], .006, 'metal', (.42, .06, .04), n=7)
    for z in (.10, .17): tube(f(), [(.058 * math.cos(2 * pi * i / 16), .058 * math.sin(2 * pi * i / 16), z) for i in range(17)], .0025, 'metal', BLACK, n=5, caps=False)
    tube(f(), [(-.080, 0, .20), (-.075, .02, .30), (0, .03, .345), (.075, .02, .30), (.080, 0, .20)], .0035, 'metal', BLACK, n=5)

# ---- Kiran's wedding: 4.2 wide and 2.8 deep, the couple's seats at -x, the gate at +x ----
RED = (.55, .035, .04); GOLD = (.86, .52, .06); PINK = (.72, .10, .28); LEAF = (.10, .26, .05); CREAM = (.80, .74, .60)
def sheet(f, tint, nx, ny): quad(F(), 1, 1, 'cloth2', tint, nx=nx, ny=ny, bend=lambda u, v, p: Vector(f(u, v)))
def bulbs(a, b, sag, n):
    A, B = Vector(a), Vector(b); at = [A.lerp(B, i / (n - 1)) - Vector((0, 0, sag * 4 * (i / (n - 1)) * (1 - i / (n - 1)))) for i in range(n)]; tube(F(), at, .004, 'cloth', (.05, .05, .05), n=4)
    for p in at: lathe(F(p - Vector((0, 0, .025))), [(0, -.022), (.017, -.010), (.017, .008), (0, .022)], 'ember', n=7)
def shamiana():
    W, D, H = 4.2, 2.8, 2.45; n = 14; top = lambda x, y: H + .46 * (1 - abs(y) / (D / 2)) ** .8 - .045 * math.sin(pi * (x + W / 2) / (W / 2)) ** 2 - .05 * math.sin(pi * (y + D / 2) / D) ** 4 * 0
    for i in range(n): sheet(lambda u, v: (-W / 2 + (i + u) * W / n, -D / 2 + v * D, top(-W / 2 + (i + u) * W / n, -D / 2 + v * D)), RED if i % 2 else GOLD, 2, 14)
    for x in (-W / 2, 0, W / 2):
        for y in (-D / 2, D / 2):
            tube(F(), [(x, y, 0), (x, y, H + .06)], .030, 'cloth', CREAM, n=10); [lathe(F((x, y, .12 + k * .30)), [(.031, 0), (.0335, .01), (.0335, .13), (.031, .14)], 'cloth', RED, n=10) for k in range(8)]; lathe(F((x, y, H + .05)), [(0, 0), (.045, .02), (.05, .06), (.02, .11), (0, .15)], 'steel', BRASS, n=12)
    def frill(p, q, m):  # a scalloped edge hanging from p to q, every scallop another colour
        P, Q = Vector(p), Vector(q)
        for i in range(m): sheet(lambda u, v: P.lerp(Q, (i + u) / m) - Vector((0, 0, v * (.13 + .13 * math.sin(pi * u)))), (RED, GOLD, PINK)[i % 3], 8, 2)
    for s in (-1, 1): frill((-W / 2, s * D / 2, H + .01), (W / 2, s * D / 2, H + .01), 16); frill((s * W / 2, -D / 2, H + .01), (s * W / 2, D / 2, H + .01), 11)
    for s in (-1, 1):
        for a in (-W / 2, 0): bulbs((a, s * (D / 2 + .03), H - .16), (a + W / 2, s * (D / 2 + .03), H - .16), .12, 11)
        for a in (-W / 2, 0): garland((a, s * D / 2, H - .10), (a + W / 2, s * D / 2, H - .10), .30, 34)
        bulbs((-W / 2, 0, H + .38), (0, s * D / 2, H - .02), .05, 8); bulbs((W / 2, 0, H + .38), (0, s * D / 2, H - .02), .05, 8)
    box(F((.35, 0, .015)), (3.3, 2.4, .070), 'cloth', (.40, .04, .05), bevel=.004, seg=1); [box(F((.35, s * 1.10, .017)), (3.3, .10, .071), 'cloth', GOLD, bevel=.003, seg=1) for s in (-1, 1)]  # thick, because the ground under it is not level
    box(F((-1.55, 0, .08)), (.95, 1.75, .16), 'cloth', (.36, .03, .10), bevel=.02); box(F((-1.55, 0, .15)), (.98, 1.78, .03), 'cloth', GOLD, bevel=.008)
    for y in (-.42, .42):  # two high seats, waiting for the couple
        f = F.sub((-1.62, y, .16)); box(f((0, 0, .22)), (.54, .62, .44), 'cloth', RED, bevel=.05); box(f((.02, 0, .47)), (.52, .54, .10), 'cloth', (.70, .08, .10), bevel=.045); [box(f((0, s * .31, .52)), (.50, .09, .26), 'steel', BRASS, bevel=.035) for s in (-1, 1)]
        box(f((-.27, 0, .74)), (.11, .60, 1.02), 'steel', BRASS, bevel=.05); box(f((-.215, 0, .78)), (.03, .46, .72), 'cloth', (.70, .08, .10), bevel=.012); lathe(f((-.27, 0, 1.23), (0, pi / 2, 0)), [(0, -.05), (.15, -.05), (.17, 0), (.15, .05), (0, .05)], 'steel', BRASS, n=20)
    for i in range(10): sheet(lambda u, v: (-W / 2 + .05 + .035 * math.sin((i + u) * 2 * pi), -D / 2 + .1 + (i + u) * (D - .2) / 10, H - .02 - v * (H - .10)), (PINK, CREAM)[i % 2], 8, 3)  # the curtain behind them
    for i in range(9): y = -1.2 + i * .3; garland((-W / 2 + .11, y, H - .05), (-W / 2 + .11, y, H - .05 - .55 - .25 * (i % 2)), 0, 11 + 5 * (i % 2))
    for y in (-.95, .95):  # the gate
        tube(F(), [(2.72, y, 0), (2.72, y, 2.35)], .036, 'bamboo', BAMBOO, n=10)
        for k in range(6): lathe(F((2.72, y, .35 + k * .33)), [(.04, -.03), (.062, 0), (.04, .03)], 'cloth', MARIGOLD[k % 2], n=10)
        for k in range(5): a = k * 1.26; sheet(lambda u, v: (2.72 + (.05 + .52 * v) * math.cos(a) - .09 * (u - .5) * math.sin(a) * math.sin(pi * min(1, v + .12)) * 2, y + (.05 + .52 * v) * math.sin(a) + .09 * (u - .5) * math.cos(a) * math.sin(pi * min(1, v + .12)) * 2, 2.25 + .55 * v - .75 * v * v), LEAF, 2, 6)
    tube(F(), [(2.72, -.95, 2.30), (2.72, 0, 2.42), (2.72, .95, 2.30)], .028, 'bamboo', BAMBOO, n=8); garland((2.74, -.95, 2.27), (2.74, 0, 2.36), .16, 18); garland((2.74, 0, 2.36), (2.74, .95, 2.27), .16, 18)
    for i in range(9): y = -.8 + i * .2; garland((2.74, y, 2.24), (2.74, y, 2.10 - .10 * abs(i - 4) / 2), 0, 4 + abs(i - 4) // 2)
    bulbs((2.72, -.95, 2.40), (2.72, .95, 2.40), -.13, 13); [bulbs((2.72, s * .95, 2.36), (W / 2, s * D / 2, H), .10, 6) for s in (-1, 1)]
def buffet():  # a cloth-covered table with two brass pots, puris and leaf plates; the front is at -y
    box(F((0, 0, .36)), (1.05, .50, .66), 'cloth', CREAM, bevel=.02); box(F((0, 0, .70)), (1.12, .56, .03), 'cloth', RED, bevel=.008); garland((-.55, -.285, .67), (0, -.285, .67), .13, 13); garland((0, -.285, .67), (.55, -.285, .67), .13, 13)
    for x, c in ((-.34, (.62, .32, .05)), (.02, (.55, .10, .05))): lathe(F((x, .03, .715)), [(0, 0), (.10, 0), (.155, .06), (.16, .13), (.125, .18), (.15, .20), (.142, .205), (.115, .185), (.148, .13), (0, .125)], 'steel', BRASS, n=26); lathe(F((x, .03, .86)), [(0, .004), (.145, 0), (0, -.001)], 'cloth', c, n=22)
    lathe(F((.36, .06, .715)), [(0, 0), (.11, 0), (.16, .09), (.15, .09), (.10, .012), (0, .012)], 'bamboo', BAMBOO, n=20)
    for i in range(12): a = i * 2.4; r = .028 * math.sqrt(i); lathe(F((.36 + r * math.cos(a), .06 + r * math.sin(a), .775 + .012 * (12 - i) / 2), (R.uniform(-.25, .25), R.uniform(-.25, .25), 0)), [(0, -.010), (.050, -.004), (.054, 0), (.045, .010), (0, .016)], 'clay', (.74, .47, .13), n=12)
    for i in range(7): lathe(F((.38, -.17, .717 + i * .006)), [(0, 0), (.070, .002), (.082, .012), (.080, .013), (0, .004)], 'cloth', (.17, .27, .07), n=12)
def car(groom=True):  # an old white car, front at -y. The groom's is covered in flowers and in mud
    WHITE = (.74, .72, .66); GLASS = (.045, .06, .075); MUD = (.20, .135, .08) if groom else (.30, .29, .27)
    box(F((0, 0, .60)), (1.58, 3.86, .50), 'metal', WHITE, bevel=.17, seg=5); box(F((0, -1.20, .80)), (1.18, 1.30, .28), 'metal', WHITE, bevel=.13, seg=5); box(F((0, 1.40, .78)), (1.22, .92, .26), 'metal', WHITE, bevel=.12, seg=5)
    def cabin(z0, z1, w0, w1, a0, b0, a1, b1, mat, tint, e=0):
        bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-w0, a0, z0), (w0, a0, z0), (w0, b0, z0), (-w0, b0, z0), (-w1, a1, z1), (w1, a1, z1), (w1, b1, z1), (-w1, b1, z1))]
        for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in q])
        if e: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=e, segments=4, profile=.6, affect='EDGES', clamp_overlap=True)
        kit._finish(bm, mat, F(), tint, 'V')
    cabin(.80, 1.46, .70, .56, -.72, 1.12, -.34, .78, 'metal', WHITE, .09)
    cabin(.96, 1.36, .585, .505, -.665, 1.06, -.425, .865, 'metal', GLASS); [cabin(.96, 1.35, .692, .610, a, b, a + .13 * (a < 0), b - .10 * (a > 0), 'metal', GLASS) for a, b in ((-.48, .10), (.19, .84))]
    for s in (-1, 1):
        for y in (-1.22, 1.22):
            f = F.sub((s * .70, y, .32)); m = lambda z=0: f((s * z, 0, 0), (0, pi / 2 * s, 0)); lathe(m(), [(0, -.09), (.29, -.09), (.32, -.06), (.32, .06), (.29, .09), (.20, .095), (0, .07)], 'plastic', BLACK, n=26); lathe(m(.085), [(0, .03), (.08, .025), (.17, .005), (.18, 0)], 'steel', STEEL, n=20)
            lathe(F((s * .755, y, .32), (0, pi / 2 * s, 0)), [(.33, -.03), (.385, .02), (.36, .045), (.33, .03)], 'metal', WHITE if y < 0 else MUD, n=26)
        lathe(F((s * .57, -1.86, .72), (pi / 2, 0, 0)), [(0, .10), (.07, .09), (.10, .05), (.115, .04), (.115, -.02), (.09, -.05)], 'steel', STEEL, n=20); box(F((s * .60, 1.92, .66)), (.10, .04, .20), 'metal', (.55, .03, .02), bevel=.015)
        box(F((s * .785, 0, .40)), (.03, 1.75, .16), 'mud', MUD, bevel=.012); tube(F(), [(s * .80, -1.6, .70), (s * .802, 0, .72), (s * .79, 1.6, .70)], .010, 'steel', STEEL, n=6)
        for y in (-.18, .55): box(F((s * .80, y, .80)), (.02, .12, .022), 'steel', STEEL, bevel=.006)
    for i in range(9): box(F((-.30 + i * .075, -1.925, .60)), (.018, .03, .20), 'steel', STEEL, bevel=.004, seg=1)
    for y, z in ((-2.0, .40), (2.0, .42)): tube(F(), [(-.80, y * .87, z), (-.74, y * .95, z), (-.58, y * .985, z), (.58, y * .985, z), (.74, y * .95, z), (.80, y * .87, z)], .046, 'steel', STEEL, n=8)
    box(F((0, 1.97, .55)), (.44, .02, .11), 'metal', (.80, .62, .06), bevel=.006); box(F((0, 1.90, .44)), (1.40, .06, .20), 'mud', MUD, bevel=.02)
    if not groom: return
    for a, b in (((-.62, -.60, .98), (0, -1.86, .90)), ((.62, -.60, .98), (0, -1.86, .90))): garland(a, b, -.05, 30)
    garland((-.60, -.38, 1.48), (.60, -.38, 1.48), -.04, 25); garland((-.60, .74, 1.48), (.60, .74, 1.48), -.04, 25); garland((-.60, -.38, 1.48), (-.60, .74, 1.48), -.01, 23); garland((.60, -.38, 1.48), (.60, .74, 1.48), -.01, 23)
    for i in range(16): a = i * 2.4; r = .035 * math.sqrt(i); lathe(F((r * math.cos(a), -1.25 + r * math.sin(a), .97 - r * .15)), [(0, -.03), (.03, 0), (.022, .03), (0, .035)], 'cloth', (.62, .02, .05) if i % 3 else PINK, n=8)
def visitor():  # the MLA's car: the same old model, clean, with two loudspeakers on the roof and a flag of no party at all
    car(False); PURPLE = (.23, .07, .30)
    for s in (-1, 1): tube(F(), [(s * .46, -.12, 1.44), (s * .46, -.12, 1.53)], .014, 'steel', STEEL, n=6); tube(F(), [(s * .46, .42, 1.44), (s * .46, .42, 1.53)], .014, 'steel', STEEL, n=6)
    for y in (-.12, .42): tube(F(), [(-.56, y, 1.53), (.56, y, 1.53)], .016, 'steel', STEEL, n=6)
    for s in (-1, 1): lathe(F((s * .30, -.02, 1.67), (pi / 2, 0, s * .16)), [(0, -.26), (.055, -.26), (.06, -.10), (.035, -.09), (.045, .04), (.085, .16), (.165, .27), (.172, .275), (.15, .265), (.07, .15), (0, .10)], 'metal', (.42, .44, .43), n=24)
    tube(F(), [(-.62, -1.72, .84), (-.62, -1.72, 1.30)], .009, 'steel', STEEL, n=6); box(F((-.62, -1.60, 1.22)), (.008, .24, .15), 'cloth', PURPLE, bevel=.003, seg=1); box(F((-.62, -1.60, 1.22)), (.010, .24, .045), 'cloth', CREAM, bevel=.003, seg=1)
    box(F((0, -2.02, .55)), (.44, .02, .11), 'metal', (.80, .62, .06), bevel=.006)
def bog():  # the wet hole under the back wheels
    for x, y, r, z in ((0, 0, 1.15, .010), (-.72, .35, .50, .014), (.72, .30, .52, .013), (.2, .95, .55, .012)): lathe(F((x, y, z), (0, 0, x)), [(0, .004), (r * .7, .003), (r, -.012)], 'mud', (.17, .115, .07), n=30)
    for x in (-.70, .70): lathe(F((x, .15, .018)), [(0, 0), (.26, 0), (0, .001)], 'water2', n=22); [lathe(F((x + .34 * math.cos(a) * 1.1, .15 + .42 * math.sin(a), .02)), [(.10, -.02), (.06, .03), (0, .05)], 'mud', (.19, .13, .08), n=9) for a in (.3, 1.4, 2.6, 3.7, 4.9, 5.8)]
def cardoor():  # the back door of the MLA's car on its left side. The origin is at the hinge; it reaches back along +y
    WHITE = (.74, .72, .66); L = .74
    box(F((.004, L / 2, .635)), (.030, L, .43), 'metal', WHITE, bevel=.012); tube(F(), [(.022, .02, .715), (.022, L - .02, .712)], .010, 'steel', STEEL, n=6); box(F((.026, L - .13, .80)), (.02, .12, .022), 'steel', STEEL, bevel=.006)
    box(F((-.042, L / 2, .848)), (.115, L, .030), 'metal', WHITE, bevel=.012)  # the shoulder between the panel and the window
    lean = lambda y, z, dy, dz, x=0: (F((-.088 - (z - .86) * .205 + x, y, z), (0, -.205, 0)), (.026, dy, dz))
    for y, z, dy, dz in ((L / 2, .885, L, .09), (L / 2, 1.385, L - .14, .06), (.045, 1.13, .06, .50), (L - .075, 1.13, .06, .50)): f, s = lean(y, z, dy, dz); box(f, s, 'metal', WHITE, bevel=.010)
    f, s = lean(L / 2 - .01, 1.13, L - .16, .47); box(f, (.012, s[1], s[2]), 'metal', (.045, .06, .075), bevel=.003, seg=1)

for n, b in (('mandir', mandir),('bell', bell), ('repair', repair), ('jug', jug), ('glass', glass), ('ledger', ledger), ('poles', poles), ('snack', snack), ('lantern', lantern),
             ('shamiana', shamiana), ('buffet', buffet), ('car', car), ('bog', bog), ('visitor', visitor), ('cardoor', cardoor)): thing(n, b)  # new things go last: the random numbers before them stay the same
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[sys.argv.index('--') + 1]), export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE')
