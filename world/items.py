# Things people use with their hands: the stove and pan, the vegetable seller's balance, bags, vegetables, broom, leaves, food. blender -b --python world/items.py -- public/models/items.glb
# Every node is called <thing>__<surface>, as in world/shed.py. A person's forward is -y here (+z in the game). Held things have their origin where the hand is.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit
from kit import box, lathe, tube, quad, Frame, R
from mathutils import Vector
pi = math.pi; F = Frame(); WOOD = (.30, .215, .15); BAMBOO = (.55, .43, .25); MUD = (.60, .45, .30); STEEL = (.62, .62, .60); BLACK = (.035, .036, .04); BRASS = (.80, .56, .17); LEAF = (.13, .30, .07); done = []

def thing(name, build):
    kit.PARTS.clear(); build(); by = {}
    for o, m, _ in kit.PARTS: by.setdefault(m, []).append(o)
    for m, obs in by.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        obs[0].name = obs[0].data.name = f'{name}__{m}'; done.append(obs[0]); print('PART', obs[0].name, sum(len(p.vertices) - 2 for p in obs[0].data.polygons))

# ---- the courtyard stove: a horseshoe of clay, open to the cook at -y, with three knobs that carry the pan
def chulha():
    pts = [(.17 * math.cos(a), .02 + .17 * math.sin(a), .11) for a in [-.75 + (pi + 1.5) * i / 16 for i in range(17)]]; tube(F(), pts, .085, 'mudwall', MUD, n=10)
    tube(F(), [(x, y, .175) for x, y, _ in pts], .070, 'mudwall', (.64, .49, .34), n=10)
    for a in (-.5, pi / 2, pi + .5): lathe(F((.165 * math.cos(a), .02 + .165 * math.sin(a), .225)), [(0, 0), (.040, 0), (.034, .035), (0, .045)], 'mudwall', MUD, n=10)
    box(F((0, -.02, .012)), (.62, .62, .045), 'mudwall', (.56, .42, .28), bevel=.02); box(F((0, -.10, .05)), (.24, .30, .03), 'dung', (.16, .145, .13), bevel=.012)  # ash
    for x, y, a in ((-.05, -.24, .12), (.05, -.27, -.10), (0, -.19, .02)): tube(F(), [(x, y - .17, .075), (x + a * .3, y + .20, .10)], [.020, .015], 'bark', (.34, .27, .20), n=7)
    for i in range(9): z = .03 + .045 * (i // 4); tube(F(), [(.42 + R.uniform(-.02, .02), -.25 + .055 * (i % 4), z), (.80 + R.uniform(-.03, .03), -.24 + .055 * (i % 4), z + .01)], [.021, .017], 'bark', (.36, .29, .21), n=7)  # firewood, beside it
def flame():  # over the wood; the game makes it flicker
    for x, y, h, r in ((0, -.04, .17, .045), (-.055, -.01, .12, .032), (.055, -.02, .13, .034), (.015, .05, .11, .030)): lathe(F((x, y, .07)), [(0, 0), (r, h * .22), (r * .72, h * .55), (0, h)], 'ember', (1, .55, .12), n=9)
def pan():  # an iron karahi, origin at its base
    lathe(F(), [(0, .004), (.07, 0), (.135, .035), (.172, .085), (.178, .088), (.176, .094), (.166, .088), (.128, .040), (.066, .008), (0, .008)], 'metal', (.07, .068, .066), n=26)
    for s in (-1, 1): tube(F(), [(s * .165, -.035, .085), (s * .215, -.025, .100), (s * .215, .025, .100), (s * .165, .035, .085)], .006, 'metal', (.07, .068, .066), n=6)
def sabzi():  # what is cooking in it
    lathe(F((0, 0, .030)), [(0, .018), (.09, .012), (.118, 0), (0, -.004)], 'clay', (.42, .21, .06), n=20)
    for i in range(34): a = i * 2.4; r = .017 * math.sqrt(i); box(F((r * math.cos(a), r * math.sin(a), .046 + R.uniform(-.004, .006)), (R.random() * 3, R.random() * 3, 0)), (.022, .018, .015), 'veg', R.choice([(.62, .16, .05), (.66, .50, .20), (.22, .36, .09), (.70, .36, .06)]), bevel=.004, seg=1)
def ladle(): tube(F(), [(0, .07, .05), (0, -.10, -.075), (0, -.20, -.155)], .0055, 'steel', STEEL, n=6); lathe(F((0, -.225, -.175), (.5, 0, 0)), [(0, 0), (.022, .004), (.034, .018), (.031, .018), (.020, .008), (0, .004)], 'steel', STEEL, n=12)
def thali():  # a plate with two rotis and a heap of vegetables
    lathe(F(), [(0, .004), (.105, .004), (.122, .020), (.126, .020), (.110, 0), (0, 0)], 'steel', STEEL, n=26)
    for i, (x, y) in enumerate([(-.028, .012), (-.020, .020)]): lathe(F((x, y, .007 + i * .006), (.03 * i, .02, i)), [(0, .006), (.045, .008), (.066, .003), (0, 0)], 'clay', (.70, .53, .31), n=18)
    for i in range(16): a = i * 2.4; r = .0085 * math.sqrt(i); box(F((.062 + r * math.cos(a), -.030 + r * math.sin(a), .014 + .012 * (1 - i / 16)), (R.random() * 3, R.random() * 3, 0)), (.018, .015, .013), 'veg', R.choice([(.62, .16, .05), (.66, .50, .20), (.22, .36, .09)]), bevel=.003, seg=1)
def roti(): lathe(F(), [(0, .005), (.045, .007), (.068, .002), (0, 0)], 'clay', (.70, .53, .31), n=18)

# ---- the seller's hand balance: the beam hangs from its cord at the origin, each pan from its own hook
def beam():
    tube(F(), [(0, 0, .01), (0, 0, -.075)], .004, 'cloth', (.62, .07, .05), n=5); tube(F(), [(-.235, 0, -.095), (-.12, 0, -.078), (0, 0, -.074), (.12, 0, -.078), (.235, 0, -.095)], [.005, .008, .011, .008, .005], 'steel', BRASS, n=8); lathe(F((0, 0, -.135)), [(0, 0), (.004, .03), (.007, .06), (0, .062)], 'steel', BRASS, n=6)
def scalepan():
    for a in (pi / 2, pi / 2 + 2 * pi / 3, pi / 2 + 4 * pi / 3): tube(F(), [(0, 0, 0), (.098 * math.cos(a), .098 * math.sin(a), -.27)], .0018, 'metal', (.30, .30, .29), n=4)
    lathe(F((0, 0, -.300)), [(0, .004), (.06, .006), (.100, .032), (.104, .032), (.064, 0), (0, 0)], 'steel', BRASS, n=22)
def weight(): lathe(F(), [(0, 0), (.026, 0), (.028, .030), (.012, .036), (.012, .046), (.017, .052), (0, .056)], 'metal', (.12, .12, .12), n=6, smooth=False)

# ---- vegetables, in the order of the baskets on the cart: a handful of each, lying in a dish about 16 cm wide
def heap(n, one, r=.036):
    for i in range(n): a = i * 2.4 + .5; q = r * math.sqrt(i); one((q * math.cos(a), q * math.sin(a), .026 + .020 * (1 - i / n)), a)
ball = lambda p, r, tint, sq=.85: lathe(F(p, (R.uniform(-.4, .4), R.uniform(-.4, .4), 0)), [(0, -r * sq), (r * .72, -r * .62 * sq), (r, 0), (r * .75, r * .64 * sq), (0, r * .80 * sq)], 'veg', tint, n=10)
def veg0(): heap(5, lambda p, a: (ball(p, .031, (.62, .07, .035)), lathe(F((p[0], p[1], p[2] + .020)), [(0, .004), (.011, .001), (0, 0)], 'veg', LEAF, n=5)))
def veg1(): heap(6, lambda p, a: ball(p, .029, (.62, .47, .27), 1.0))
def long_(p, a, L, r0, r1, tint, cap): d = Vector((math.cos(a), math.sin(a), 0)); c = Vector(p); tube(F(), [c - d * L / 2, c - d * L * .35, c, c + d * L * .35, c + d * L / 2], [r1 * .5, r1, (r0 + r1) / 2, r0, r0 * .55], 'veg', tint, n=9); cap and tube(F(), [c + d * L * .47, c + d * (L * .5 + .022)], [r0 * .75, .004], 'veg', cap, n=7)
def veg2(): heap(4, lambda p, a: long_(p, a, .105, .020, .030, (.115, .035, .13), LEAF), .030)
def veg3(): heap(11, lambda p, a: long_((p[0] * .8, p[1] * .8, p[2]), a * .35, .088, .0095, .004, (.17, .34, .075), (.24, .38, .12)), .020)
def veg4(): heap(5, lambda p, a: long_((p[0] * .7, p[1] * .7, p[2]), .5 + a * .12, .145, .017, .005, (.72, .24, .035), LEAF), .024)
def veg5():
    def one(p, a): long_((p[0] * .7, p[1] * .7, p[2]), .5 + a * .12, .160, .018, .005, (.78, .76, .68), LEAF); d = Vector((math.cos(.5 + a * .12), math.sin(.5 + a * .12), .12)); c = Vector((p[0] * .7, p[1] * .7, p[2])) + d * .085; [tube(F(), [c, c + d * .05 + Vector((0, s * .012, .012)), c + d * .10 + Vector((0, s * .028, .004))], [.003, .007, .002], 'veg', LEAF, n=5) for s in (-1, 0, 1)]
    heap(4, one, .026)

def bag():  # a cotton shoulder bag held by its handles; the vegetables are put into its mouth by the game, at -.24
    red, cream = (.56, .10, .06), (.76, .66, .46); n = 14; bm = bmesh.new(); rows = []
    prof = [(-.235, .110, .030), (-.29, .125, .060), (-.38, .130, .070), (-.47, .120, .062), (-.515, .085, .035), (-.52, .0, .0)]
    for z, w, d in prof: rows.append([bm.verts.new((w * math.cos(2 * pi * i / n) + .004 * math.sin(i * 3 + z * 40), d * math.sin(2 * pi * i / n), z + .006 * math.sin(i * 2.1))) for i in range(n)] if w else [bm.verts.new((0, 0, z))])
    for a, b in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[0]) if len(b) == 1 else (a[i], a[j], b[j], b[i]))
    kit._finish(bm, 'cloth2', F(), cream, 'V'); tube(F(), [(.112 * math.cos(2 * pi * i / 16), .032 * math.sin(2 * pi * i / 16), -.238) for i in range(17)], .006, 'cloth', red, n=5, caps=False); tube(F(), [(.133 * math.cos(2 * pi * i / 16), .073 * math.sin(2 * pi * i / 16), -.40) for i in range(17)], .005, 'cloth', red, n=5, caps=False)
    for s in (-1, 1): tube(F(), [(-.075, s * .028, -.24), (-.045, s * .014, -.10), (-.012, 0, -.008), (.012, 0, -.008), (.045, s * .014, -.10), (.075, s * .028, -.24)], .006, 'cloth', red, n=5)

# ---- sweeping: a long yard broom of twigs on a bamboo pole. The origin is where the upper hand holds it
def broom():
    tube(F(), [(0, 0, .16), (0, .004, -.40), (0, 0, -1.00)], [.013, .015, .016], 'bamboo', BAMBOO, n=8)
    for i in range(54): a = i * 2.4; r = .003 * math.sqrt(i); e = .022 * math.sqrt(i); tube(F(), [(r * math.cos(a), r * math.sin(a), -.93), (.5 * (r + e) * math.cos(a), .4 * (r + e) * math.sin(a), -1.14), (e * math.cos(a) + R.uniform(-.012, .012), .55 * e * math.sin(a) - .02, -1.36 + R.uniform(-.03, .03))], [.0032, .0026, .0012], 'hay', (.44 * R.uniform(.8, 1.15), .33, .17), n=4, caps=False)
    for z in (-.95, -1.00): tube(F(), [(.026 * math.cos(2 * pi * i / 12), .024 * math.sin(2 * pi * i / 12), z) for i in range(13)], .004, 'cloth', (.62, .07, .05), n=4, caps=False)
def leaf():  # one dry peepal leaf, curled
    p = lambda u, v, q: Vector(((u - .5) * .085 * math.sin(pi * min(1, v * 1.02 + .02)) ** .7 * (1.25 - .75 * v), (v - .5) * .115, .012 + .020 * (2 * u - 1) ** 2 + .010 * math.sin(pi * v * 1.3))); quad(F(), 1, 1, 'cloth2', (.50, .31, .11), nx=4, ny=5, bend=p)
def hay():  # a handful, held in the middle
    for i in range(40): a = R.uniform(-.35, .35); b = R.uniform(-.35, .35); s = R.uniform(.12, .20); c = Vector((R.uniform(-.018, .018), 0, R.uniform(-.018, .018))); d = Vector((a, -1, b)).normalized(); tube(F(), [c - d * s * .7, c, c + d * s + Vector((0, 0, -.03))], [.0018, .0024, .0012], 'hay', (.46 * R.uniform(.8, 1.2), .46, .17), n=3, caps=False)

# ---- things the story brings: carried earth, half a pipe, a garland, a prize, papers and signs. What is written on the two signs is painted by the game
def tasla():  # an iron basin for carrying earth, origin between the hands at its rim
    lathe(F(), [(0, -.105), (.10, -.105), (.185, -.03), (.205, 0), (.212, .002), (.210, -.006), (.190, -.036), (.103, -.113), (0, -.113)], 'metal', (.13, .11, .10), n=26)
def earth(): lathe(F((0, 0, -.045)), [(0, .075), (.05, .062), (.11, .030), (.165, -.002), (0, -.03)], 'mudwall', (.42, .29, .18), n=18); [box(F((.10 * math.cos(i * 2.4), .10 * math.sin(i * 2.4), .0), (i, i * 2, 0)), (.030, .024, .022), 'mudwall', (.38, .26, .16), bevel=.006, seg=1) for i in range(7)]
def halfpipe():  # three metres of a pipe that should have been six; one end has its thread, the other was sawn off
    tube(F(), [(-1.5, 0, .034), (0, .004, .034), (1.5, 0, .034)], .034, 'steel', (.50, .52, .52), n=14); tube(F(), [(-1.5, 0, .034), (-1.38, 0, .034)], .041, 'steel', (.40, .42, .42), n=14); tube(F(), [(1.499, 0, .034), (1.503, 0, .034)], .026, 'metal', (.02, .02, .02), n=12)
def garland():  # marigolds on a string, hanging from the origin
    for i in range(30):
        a = 2 * pi * i / 30; lathe(F((.105 * math.sin(a), .020 * math.sin(a * 2), -.150 + .150 * math.cos(a)), (R.uniform(-.5, .5), R.uniform(-.5, .5), 0)), [(0, -.017), (.015, -.012), (.021, 0), (.015, .012), (0, .016)], 'cloth', (.86, .40, .03) if i % 3 else (.88, .60, .06), n=8)
def clock():  # the prize: a wall clock that stopped at ten past four. Origin at its middle, against the wall
    lathe(F((0, 0, 0), (pi / 2, 0, 0)), [(0, .030), (.128, .030), (.132, .040), (.150, .040), (.156, .028), (.156, 0), (0, 0)], 'plastic', (.44, .05, .04), n=36); lathe(F((0, 0, 0), (pi / 2, 0, 0)), [(0, .033), (.127, .033), (.127, .030)], 'plastic', (.80, .78, .70), n=36)
    for i in range(12): a = 2 * pi * i / 12; r = .108; box(F((r * math.sin(a), -.034, r * math.cos(a)), (0, a, 0)), (.010 if i % 3 == 0 else .005, .003, .026 if i % 3 == 0 else .015), 'plastic', (.03, .03, .03), bevel=0)
    for a, L, w in ((2 * pi * 4.17 / 12, .060, .011), (2 * pi * 10 / 60, .090, .007)): box(F((math.sin(a) * L * .42, -.037, math.cos(a) * L * .42), (0, a, 0)), (w, .003, L), 'plastic', (.02, .02, .02), bevel=0)
def slips():  # ballot slips, tied with thread; three have come loose
    box(F((0, 0, .022)), (.105, .070, .044), 'plastic', (.78, .75, .66), bevel=.002, seg=1); tube(F(), [(0, -.037, .0), (0, -.037, .046), (0, .037, .046), (0, .037, .0)], .0014, 'cloth', (.62, .07, .05), n=4)
    for x, y, a in ((.10, .03, .5), (-.09, -.05, -.8), (.07, -.09, 1.9)): box(F((x, y, .002), (0, 0, a)), (.105, .070, .0012), 'plastic', (.80, .77, .68), bevel=0)
def slate():  # a small board that hangs from a nail at the origin; its face is .40 by .26, its middle .23 below the nail
    box(F((0, 0, -.23)), (.40, .014, .26), 'wood', (.05, .055, .05), bevel=.003); [box(F((0, -.002, -.23 + s * .14)), (.45, .024, .030), 'wood', WOOD, bevel=.004) for s in (-1, 1)]; [box(F((s * .21, -.002, -.23)), (.030, .024, .30), 'wood', WOOD, bevel=.004) for s in (-1, 1)]; [tube(F(), [(0, 0, 0), (s * .17, 0, -.085)], .003, 'cloth', (.62, .52, .36), n=5) for s in (-1, 1)]
def busstop():  # a leaning pole with a tin plate .62 by .40, its middle 2.28 above the ground, and a stone to sit on
    tube(F(), [(0, 0, -.05), (.01, 0, 1.3), (.035, 0, 2.55)], .028, 'metal', (.55, .42, .06), n=12); box(F((.03, -.034, 2.28), (0, .015, 0)), (.62, .010, .40), 'metal', (.68, .50, .05), bevel=.004); box(F((.75, .10, .20)), (.90, .36, .14), 'concrete', (.50, .47, .42), bevel=.03); [box(F((.75 + s * .30, .10, .07)), (.16, .28, .16), 'concrete', (.46, .43, .38), bevel=.02) for s in (-1, 1)]

for b in (chulha, flame, pan, sabzi, ladle, thali, roti, beam, scalepan, weight, veg0, veg1, veg2, veg3, veg4, veg5, bag, broom, leaf, hay, tasla, earth, halfpipe, garland, clock, slips, slate, busstop): thing(b.__name__, b)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[sys.argv.index('--') + 1]), export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE')
