# Mallika's shed and Raju's milk cycle: things that were added after the village was baked. blender -b --python world/shed.py -- public/models/shed.glb
# Every node is called <thing>__<surface>. src/props.js puts them together with the village's own surfaces. A person's forward is -y here (+z in the game).
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit
from kit import box, lathe, tube, wall, Frame, R
from mathutils import Vector
pi = math.pi; F = Frame(); WOOD = (.30, .215, .15); BAMBOO = (.55, .43, .25); MUD = (.60, .45, .30); STEEL = (.62, .62, .60); BLACK = (.035, .036, .04); done = []

def thing(name, build):
    kit.PARTS.clear(); build(); by = {}
    for o, m, _ in kit.PARTS: by.setdefault(m, []).append(o)
    for m, obs in by.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        obs[0].name = obs[0].data.name = f'{name}__{m}'; done.append(obs[0]); print('PART', obs[0].name, sum(len(p.vertices) - 2 for p in obs[0].data.polygons))

def shed():  # centre at the origin, open to the east (+x), a low mud wall behind the trough
    L, W = 3.2, 2.7; hf, hb = 2.42, 1.98; slope = math.atan2(hf - hb, L)
    for x, h in ((L / 2, hf), (-L / 2, hb)):
        for y in (-W / 2, W / 2): tube(F(), [(x, y, -.25), (x + R.uniform(-.03, .03), y + R.uniform(-.03, .03), h * .55), (x, y, h + .06)], [.062, .055, .050], 'wood', WOOD, n=9)
        tube(F(), [(x, -W / 2 - .28, h + .02), (x, 0, h - .02), (x, W / 2 + .28, h + .03)], .045, 'bamboo', BAMBOO, n=8)
    for i in range(6): y = -W / 2 - .2 + i * (W + .4) / 5; tube(F(), [(L / 2 + .36, y, hf + .13), (-L / 2 - .32, y, hb + .03)], .028, 'bamboo', BAMBOO, n=6)
    # thatch: bundles of straw in five overlapping rows, each a little off
    for r in range(5):
        for i in range(34):
            y = -W / 2 - .33 + (W + .66) * (i + .5) / 34 + R.uniform(-.025, .025); a = L / 2 + .46 - (4 - r) * .80; b = a - 1.08 - R.uniform(0, .10); a += R.uniform(-.05, .06); z = lambda x: hb + (x + L / 2) * math.tan(slope) + .10
            k = R.uniform(.78, 1.12); up = .035 * (4 - r) * .3; tube(F(), [(b, y, z(b) + .10 + up), ((a + b) / 2, y + R.uniform(-.02, .02), z((a + b) / 2) + .07 + up), (a, y + R.uniform(-.03, .03), z(a) + .0 + up)], [.052, .066, .040], 'hay', (.82 * k, .67 * k, .41 * k), n=5)
    for x in (-1.1, .1, 1.3): z = hb + (x + L / 2) * math.tan(slope) + .27; tube(F(), [(x, -W / 2 - .36, z), (x, 0, z + .02), (x, W / 2 + .36, z)], .020, 'bamboo', BAMBOO, n=6)
    box(F((-L / 2 - .02, 0, .46)), (.20, W - .10, 1.0), 'mudwall', MUD, bevel=.05, seg=3)
    for i in range(5): lathe(F((-L / 2 + .085, -1.0 + i * .47, .55 + .13 * (i % 2)), (0, pi / 2, 0)), [(0, 0), (.105, 0), (.09, .022), (0, .030)], 'dung', (.33, .24, .15), n=12)  # cow-dung cakes drying on the wall
    for sy in (-1, 1): box(F((-1.12, sy * .23, .26)), (1.0 if 0 else .46, .07, .52), 'concrete', (.55, .52, .47), bevel=.015)
    for x in (-1.36, -.88): box(F((x, 0, .26)), (.07, .52, .52), 'concrete', (.55, .52, .47), bevel=.015)
    box(F((-1.12, 0, .36)), (.42, .42, .16), 'hay', (.52, .46, .22), bevel=.05, seg=2)
    for i in range(46): a = R.uniform(0, 2 * pi); x, y = -1.12 + R.uniform(-.17, .17), R.uniform(-.17, .17); tube(F(), [(x, y, .43), (x + .13 * math.cos(a), y + .13 * math.sin(a), .47 + R.uniform(0, .07))], .005, 'hay', (.56, .50, .24), n=4)
    for i in range(90): a = R.uniform(0, 2 * pi); x, y = R.uniform(-.7, 1.7), R.uniform(-1.2, 1.2); l = R.uniform(.07, .17); tube(F(), [(x, y, .062), (x + l * math.cos(a), y + l * math.sin(a), .066)], .004, 'hay', (.62, .50, .28), n=4)  # straw on the floor
    lathe(F((1.25, .98, .0)), [(0, 0), (.035, 0), (.045, .30), (.04, .42), (0, .43)], 'wood', WOOD, n=8)  # the peg she is tied to

def bucket():
    lathe(F(), [(0, .012), (.115, .012), (.118, 0), (.125, .01), (.165, .27), (.172, .275), (.166, .283), (.158, .272), (.120, .03), (0, .03)], 'steel', STEEL, n=22)
    tube(F(), [(-.166, 0, .265), (-.15, .10, .335), (0, .15, .365), (.15, .10, .335), (.166, 0, .265)], .005, 'steel', STEEL, n=5)
    lathe(F((0, 0, .215)), [(0, 0), (.150, 0), (0, .001)], 'water2', (.4, .45, .45), n=22)

# ---- the cycle: a black roadster with two milk cans. Hubs, crank and saddle are repeated in src/props.js
REAR, FRONT, HUB, BB = .50, -.62, .345, (.06, .285)
def frame():
    v = lambda y, z, x=0: (x, y, z); P = 'metal'; seat, head, low = v(.235, .74), v(-.375, .84), v(-.425, .66)
    tube(F(), [v(*BB), seat, v(.255, .85)], .016, P, BLACK, n=8); tube(F(), [seat, head], .015, P, BLACK, n=8); tube(F(), [v(*BB), low], .017, P, BLACK, n=8); tube(F(), [v(-.365, .92), low], .019, P, BLACK, n=8)
    for s in (-1, 1):
        tube(F(), [v(BB[0], BB[1], s * .03), v(REAR, HUB, s * .062)], .010, P, BLACK, n=6); tube(F(), [v(.235, .73, s * .018), v(REAR, HUB, s * .062)], .008, P, BLACK, n=6)
        tube(F(), [v(-.43, .645, s * .035), v(-.50, .52, s * .052), v(FRONT, HUB, s * .055)], [.013, .012, .009], P, BLACK, n=7)
        tube(F(), [v(-.355, .985), v(-.375, 1.0, s * .10), v(-.36, 1.02, s * .20), v(-.24, 1.01, s * .27), v(-.15, .995, s * .275)], .010, 'steel', STEEL, n=8); tube(F(), [v(-.235, 1.01, s * .271), v(-.135, .993, s * .276)], .016, P, BLACK, n=8)
        for y, x in ((REAR + .10, .075), (REAR - .16, .075)): tube(F(), [v(y, .735, s * x), v(REAR, HUB, s * .07)], .005, P, BLACK, n=5)
    tube(F(), [v(-.365, .90), v(-.352, .995)], .013, 'steel', STEEL, n=8); tube(F(), [v(.25, .80), v(.262, .865)], .012, 'steel', STEEL, n=8)
    box(F((0, .30, .885), (.05, 0, 0)), (.17, .15, .05), 'metal', (.13, .065, .035), bevel=.024, seg=3); box(F((0, .195, .885)), (.075, .16, .038), 'metal', (.13, .065, .035), bevel=.018, seg=3)
    box(F((0, .54, .745)), (.17, .46, .014), P, BLACK, bevel=.004, seg=1)  # carrier
    for c in (REAR, FRONT):  # mudguards
        a0, a1 = ((-.25, 2.75) if c == REAR else (.60, 2.55)); tube(F(), [v(c + .372 * math.cos(a0 + (a1 - a0) * i / 12), HUB + .372 * math.sin(a0 + (a1 - a0) * i / 12)) for i in range(13)], .017, P, BLACK, n=6)
    lathe(F((0, -.445, .90), (pi / 2, 0, 0)), [(0, 0), (.035, .0), (.055, .055), (.057, .065), (0, .07)], 'steel', STEEL, n=14)  # lamp
    box(F((.036, .28, .30)), (.012, .50, .10), P, BLACK, bevel=.03, seg=2)  # chain case
def wheel():  # turns about x, hub at the origin
    ring = lambda r, t, m, c, n: tube(F(), [(0, r * math.cos(2 * pi * i / 40), r * math.sin(2 * pi * i / 40)) for i in range(41)], t, m, c, n=n, caps=False)
    ring(.328, .017, 'metal', (.045, .043, .042), 7); ring(.306, .009, 'steel', STEEL, 5); tube(F(), [(-.05, 0, 0), (.05, 0, 0)], .017, 'steel', STEEL, n=8)
    for i in range(20): a = 2 * pi * i / 20; s = .03 if i % 2 else -.03; tube(F(), [(s, .015 * math.cos(a + 1.2), .015 * math.sin(a + 1.2)), (0, .304 * math.cos(a), .304 * math.sin(a))], .0016, 'steel', STEEL, n=3, caps=False)
def crank():
    lathe(F((.045, 0, 0), (0, pi / 2, 0)), [(0, 0), (.088, 0), (.088, .005), (0, .006)], 'steel', STEEL, n=20)
    for s in (-1, 1): tube(F(), [(s * .05, 0, 0), (s * .075, 0, s * .17)], .009, 'steel', STEEL, n=6)
def pedal(): box(F(), (.09, .075, .022), 'metal', BLACK, bevel=.006, seg=1)
def can():  # hangs from the carrier; origin at its base
    lathe(F(), [(0, 0), (.125, 0), (.132, .012), (.132, .27), (.12, .315), (.072, .36), (.070, .40), (.086, .405), (.088, .43), (.05, .445), (0, .447)], 'steel', (.66, .65, .61), n=22); tube(F(), [(-.10, 0, .33), (-.075, 0, .43), (-.02, 0, .475), (.02, 0, .475), (.075, 0, .43), (.10, 0, .33)], .006, 'steel', STEEL, n=6)

def broken():  # Girdhari's glasses on the ground, laid out round the origin
    for i in range(70):
        a = R.uniform(0, 2 * pi); d = .85 * math.sqrt(R.random()); s = R.uniform(.012, .034); box(F((d * math.cos(a), d * math.sin(a), .012), (R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, 6))), (s, s * R.uniform(.4, .9), .003), 'steel', (.70, .80, .76), bevel=0)
    for i in range(7): a = R.uniform(0, 2 * pi); d = R.uniform(.25, .95); lathe(F((d * math.cos(a), d * math.sin(a), .033), (pi / 2, 0, R.uniform(0, 6))), [(0, .004), (.024, .004), (.032, .088), (.029, .088), (.022, .01), (0, .01)], 'steel', (.74, .80, .77), n=10)
    for i in range(6): a = R.uniform(0, 2 * pi); d = R.uniform(.3, .9); lathe(F((d * math.cos(a), d * math.sin(a), .036), (pi / 2, 0, R.uniform(0, 6))), [(0, 0), (.022, 0), (.034, .07), (.030, .07), (.019, .01), (0, .01)], 'clay', (.52, .24, .14), n=10)

for n, b in (('shed', shed), ('bucket', bucket), ('frame', frame), ('wheel', wheel), ('crank', crank), ('pedal', pedal), ('can', can), ('broken', broken)): thing(n, b)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[sys.argv.index('--') + 1]), export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE')
