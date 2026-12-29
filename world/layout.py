# Where everything in Tedhi Pokhar stands: one table for the Blender scripts and, through village.json, for the game.
# Blender coordinates: x east, y north. The game's z is -y; export() turns everything into the game's (x, z).
import math
import numpy as np
pi = math.pi

# The village was first built round one crossing. Its three parts kept their inner arrangement and moved apart, each by (dx, dy):
# the panchayat office to the northern edge beside the road, the chowk with its shops in the middle, the pradhan's house deep in the lanes.
CHUNK = {'bazaar': (0, 0), 'office': (0, 62), 'home': (-34, -36)}
def at(chunk, x, y, z=None): dx, dy = CHUNK[chunk]; return (x + dx, y + dy) if z is None else (x + dx, y + dy, z)
POND = (-66.0, -28.0)                         # Tedhi Pokhar, the crooked pond, past the last houses
GRID = {'x0': -98, 'y0': -74, 's': .25, 'n': 640}   # the walk map: 160 m square
CORE = (-84, 44, -70, 84)                     # ground drawn finely inside x0, x1, y0, y1; a coarse skirt beyond
SKIRT = (.8, 1.6, 3, 5, 8)
ROAD_Y = 47.0

def lane_x(y): return .55 * math.sin(y * .16) + .003 * y * abs(y)   # the old north-south lane wanders
def lane_y(x): return .5 * math.sin(x * .13 + .6) - .3              # the old east-west cart track
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def _ns(chunk, y0, y1): dx, dy = CHUNK[chunk]; n = int(abs(y1 - y0) / .5) + 1; return [(lane_x(y0 + (y1 - y0) * i / n) + dx, y0 + (y1 - y0) * i / n + dy) for i in range(n + 1)]
def _ew(chunk, x0, x1): dx, dy = CHUNK[chunk]; n = int(abs(x1 - x0) / .5) + 1; return [(x0 + (x1 - x0) * i / n + dx, lane_y(x0 + (x1 - x0) * i / n) + dy) for i in range(n + 1)]
def _curve(pts, step=.5):  # a smooth line through a few points (Catmull-Rom)
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = (np.array(p, float) for p in P[i - 1:i + 3]); n = max(2, int(np.linalg.norm(c - b) / step))
        for k in range(n): t = k / n; out.append(tuple(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)))
    return out + [tuple(pts[-1])]

# Lanes. kind: 'lane' brick-and-dust village lane, 'track' cart track, 'path' footpath, 'road' the pukka road. hw: half the bare width.
HW = {'lane': 1.75, 'track': 1.7, 'path': .95, 'road': 3.3}
_join_n = [(lane_x(20), 20), (.9, 27), (.2, 36), (-.7, 43), (lane_x(-15), 47)]   # chowk's north arm up to the road
LANES = [
    ('main', 'lane', _ns('bazaar', -24, 20) + _curve(_join_n)[1:] + _ns('office', -15, 9)[1:]),
    ('north_path', 'path', _curve([(lane_x(13) + .4, 77), (2.5, 84), (1.5, 96), (4, 110)])),
    ('south_path', 'path', _curve([(lane_x(-24), -24), (-2.6, -32), (-1.2, -44), (1, -58), (0, -80)])),
    ('chowk_track', 'track', _ew('bazaar', -16, 40)),
    ('office_ground', 'track', _ew('office', -13.5, 18)),
    ('west_lane', 'lane', _curve([(-16, lane_y(-16)), (-22, -1.5), (-27, -6), (-31, -14), (-33.2, -24)]) + _ns('home', 12, -18.5)[1:]),
    ('home_street', 'track', _ew('home', -9.5, 7)),
    ('back_street', 'lane', _curve([(-50, -55.6), (-42, -54.8), (lane_x(-18.5) - 34, -54.5), (-27, -54.6), (-20, -53.6), (-12, -48), (-5.5, -40), (-2.4, -33)])),
    ('pond_path', 'path', _curve([(-42.6, -34.6), (-46.5, -31.2), (-52, -29.6), (POND[0] + 5.6, POND[1] - 1.0)])),
    ('school_path', 'path', _curve([(.9, 30), (5, 31.5), (8.5, 32.5)])),
    ('tank_path', 'path', _curve([(16, 62.2), (17.5, 64), (16.5, 66.5)])),
    ('gali', 'path', _curve([(-20, -53.6), (-18.2, -46), (-18.2, -38), (-20.5, -28), (-26, -19.5), (-31, -14)])),   # the short cut behind the mohalla
    ('road', 'road', [(-104 + i * 2.0, ROAD_Y + .9 * math.sin((-104 + i * 2.0) * .045)) for i in range(86)]),
]
BRICK = [('bazaar', -11.5, 14.5), ('office', -11.5, 14.5), ('home', -14.5, 3.0)]   # stretches of the north-south lanes laid with brick on edge

# Bare, trodden earth round buildings: (x, y, radius)
YARDS = [at('office', -7, 5.6) + (5.6,), at('office', .4, 9.6) + (4.2,), (-3.5, 57.5, 7.5), (15.5, 65.5, 4.6), (7.5, 50.6, 3.0),
         (7.2, 5.8, 4.4), (8, -7.4, 5.4), (-7.5, 5.4, 5.2), (-8, -6.6, 5.2), at('home', -7.4, -7) + (5.4,), at('home', -5, -.5) + (4.6,), (13, 33, 9.5)]

# Houses besides the story's own buildings. (kind, x, y, yaw, W, D, H, paint, wall material, extra). yaw 0 faces south, pi north, pi/2 east, -pi/2 west.
SKYLIME = (.30, .52, .62); YELLOW = (.78, .56, .24); PALE = (.80, .70, .50); LIME = (.80, .77, .69); MINT = (.36, .58, .46); PINK = (.70, .36, .33); COBALT = (.075, .205, .46); EARTH = (.62, .47, .30); ROSE = (.74, .50, .44); SAND = (.72, .62, .44)
HOUSES = [
    # round the chowk
    ('flat', -7.5, 6.8, .12, 6.6, 4.8, 3.0, PINK, 'limeF', 1), ('tile', -8.0, -7.6, pi + .15, 5.8, 4.4, 2.35, SAND, 'limeE', 1),
    ('flat', 7.6, 14.2, .10, 6.2, 4.6, 3.0, PINK, 'limeF', 1), ('tile', 14.8, 8.6, -.95, 5.6, 4.2, 2.35, PALE, 'limeE', 0), ('tile', 17.0, -3.4, -1.45, 5.6, 4.2, 2.3, SKYLIME, 'limeE', 0),
    ('flat', -6.6, 16.8, .05, 6.4, 4.8, 3.1, MINT, 'limeC', 0), ('flat', -15.2, 18.6, .5, 5.6, 4.4, 2.9, PALE, 'limeF', 1), ('tile', -15.5, -5.2, 1.15, 5.4, 4.2, 2.3, ROSE, 'limeE', 0),
    # down the main lane, south of the chowk
    ('flat', 7.6, -20.0, -pi / 2 + .06, 6.6, 4.6, 3.0, COBALT, 'limeB', 0), ('tile', -9.6, -21.5, pi / 2 - .1, 5.8, 4.4, 2.3, ROSE, 'limeE', 1), ('tile', 5.6, -30.5, -pi / 2 - .12, 5.4, 4.2, 2.3, EARTH, 'mudwall', 0), ('flat', -11.4, -30.6, pi / 2 + .08, 5.8, 4.4, 2.9, LIME, 'limeD', 1),
    # along the lane to the mohalla
    ('flat', -22.5, 5.6, .08, 6.0, 4.6, 3.0, PALE, 'limeF', 0), ('tile', -22.0, -11.0, pi * .78, 5.4, 4.2, 2.3, SKYLIME, 'limeE', 1), ('tile', -37.2, -12.6, pi / 2 + .1, 5.6, 4.2, 2.35, SAND, 'limeE', 1), ('flat', -39.4, -20.6, pi / 2 - .06, 6.0, 4.6, 3.0, MINT, 'limeC', 1),
    # the mohalla
    ('flat', -41.6, -29.0, .05, 6.0, 4.6, 3.0, YELLOW, 'limeF', 1), ('tile', -27.4, -30.2, -pi / 2 + .08, 5.6, 4.2, 2.3, PALE, 'limeE', 1), ('tile', -26.6, -41.4, -pi / 2 - .05, 5.6, 4.2, 2.35, SKYLIME, 'limeE', 1),
    ('flat', -27.4, -48.9, -.04, 5.8, 4.4, 2.9, COBALT, 'limeB', 1), ('flat', -42.2, -49.4, .06, 6.0, 4.4, 2.9, MINT, 'limeC', 0), ('tile', -49.5, -40.6, 1.15, 5.4, 4.2, 2.3, EARTH, 'mudwall', 0),
    ('tile', -44.4, -60.8, pi - .06, 5.8, 4.4, 2.35, ROSE, 'limeE', 1), ('flat', -34.6, -61.0, pi + .05, 6.2, 4.6, 3.0, PINK, 'limeF', 1), ('tile', -25.0, -60.6, pi - .08, 5.6, 4.2, 2.3, SAND, 'limeE', 0), ('flat', -15.4, -58.2, pi + .3, 5.8, 4.4, 2.9, LIME, 'limeD', 1),
    # between the chowk and the road
    ('tile', -8.2, 27.4, pi / 2 - .08, 5.8, 4.4, 2.35, PALE, 'limeE', 1), ('flat', -9.0, 37.6, pi / 2 + .05, 6.0, 4.6, 3.0, SKYLIME, 'limeB', 1), ('tile', 7.4, 22.4, -pi / 2 + .05, 5.6, 4.2, 2.3, ROSE, 'limeE', 0),
    # east along the cart track
    ('flat', 28.5, 7.2, .04, 6.0, 4.6, 3.0, YELLOW, 'limeF', 1), ('tile', 27.5, -7.4, pi - .05, 5.6, 4.2, 2.3, EARTH, 'mudwall', 0),
    # further down the south path
    ('tile', 8.0, -43.6, -pi / 2 - .06, 5.4, 4.2, 2.3, EARTH, 'mudwall', 1), ('tile', -6.6, -63.0, pi / 2 - .05, 5.6, 4.2, 2.3, SKYLIME, 'limeE', 1), ('flat', 7.6, -57.6, -pi / 2 + .07, 5.8, 4.4, 2.9, PALE, 'limeF', 0),
    # the far end of the back street, and along the gali
    ('tile', -52.0, -50.4, .10, 5.4, 4.2, 2.3, SAND, 'limeE', 0), ('tile', -17.0, -24.4, -pi / 2 + .1, 5.4, 4.2, 2.3, ROSE, 'limeE', 0), ('flat', -12.8, -38.4, -pi / 2 + .04, 5.6, 4.2, 2.9, MINT, 'limeC', 1),
    # where the lane to the mohalla bends, and by the road
    ('flat', -34.0, -5.4, pi / 2 + .12, 5.8, 4.4, 2.9, LIME, 'limeD', 0), ('flat', -19.5, 39.4, pi - .04, 6.0, 4.6, 3.0, YELLOW, 'limeF', 1), ('tile', -34.5, 54.8, .06, 5.6, 4.2, 2.3, PALE, 'limeE', 0),
]
SCHOOL = (13.5, 33.0, -pi / 2)        # primary school, faces west onto the main lane
TANK = (15.5, 66.0)                    # overhead water tank beside the office ground
BUS_STOP = (7.5, 50.6, 0)              # shelter on the far side of the road, facing it

# Trees: (x, y, height, width). The ring of far trees is made in the game.
TREES = [(-12.5, 13.5, 7.5, 4.2), (12.8, 12.5, 8.5, 4.6), (14.9, -9.4, 6.6, 3.4), (-12.4, -12.4, 7.6, 4.2), (21, -6, 9, 5), (23, 15, 8.6, 5), (12.8, -25.5, 8.6, 5),
         (-20.5, 59, 8, 4.6), (10.5, 76.5, 9, 5), (-14, 77, 8.4, 4.8), (24, 58, 8.6, 5), (-28, 51.5, 9.4, 5.4), (27, 43.5, 8, 4.6), (-3.5, 41.5, 7.2, 4), (21.5, 26, 8.4, 4.8), (-17.5, 31, 9, 5.2),
         (-30.5, 2.5, 8.6, 5), (-18.5, -17.5, 7.4, 4.2), (-43.5, -6.5, 9, 5.2), (-46.5, -24.5, 7.8, 4.4), (-51.5, -44.5, 8.4, 4.8), (-21.5, -39.5, 7.6, 4.2), (-36.5, -65, 9, 5.2), (-17.5, -63.5, 8, 4.6), (-53, -60, 8.6, 5),
         (2.5, -38.5, 7.4, 4.2), (12.5, -37, 9, 5), (-6.5, -50.5, 8, 4.6), (-58, -17.5, 9.2, 5.4), (-76.5, -22, 8.4, 4.8), (-72, -40.5, 9, 5.2), (-60.5, -41, 7.2, 4), (34, 4.5, 8.8, 5), (36, -22, 9.2, 5.2), (-58, 20, 9, 5.2), (-44, 34, 8.6, 5), (38, 70, 9, 5.2), (-48, 68, 9.4, 5.4)]

# Crops: (kind, x0, x1, y0, y1). Dense along the edge that faces the village, thinner behind.
FIELDS = [('mustard', 24, 62, 4, 44), ('wheat', 23, 62, -46, -4), ('cane', 13, 50, -72, -48), ('mustard', -62, 9, -100, -66), ('wheat', -84, -40, -12, 44), ('cane', -34, -19, 22, 44), ('wheat', -86, -17, 52, 100),
          ('mustard', 22, 62, 52, 100), ('mustard', -40, 40, 80, 112), ('cane', -96, -78, -50, -8), ('wheat', -98, -58, -100, -52)]
KILN = (-84.0, 128.0)

# ---- distances, for the ground and anything that needs to know how far the nearest lane is
_SEG = {}
for _n, _k, _p in LANES:
    a = np.array(_p, float); _SEG.setdefault(_k, []).append((a[:-1], a[1:]))
_SEG = {k: (np.concatenate([s[0] for s in v]), np.concatenate([s[1] for s in v])) for k, v in _SEG.items()}
def lane_dist(P, kinds):  # P: (n, 2) points. Distance to the centre line of the nearest lane of these kinds
    P = np.atleast_2d(np.asarray(P, float)); out = np.full(len(P), 1e9)
    for k in kinds:
        A, B = _SEG[k]; D = B - A; L = (D * D).sum(1)
        for i in range(0, len(P), 4000):
            Q = P[i:i + 4000, None, :]; t = np.clip(((Q - A) * D).sum(2) / L, 0, 1); d = np.linalg.norm(Q - (A + t[..., None] * D), axis=2).min(1); out[i:i + 4000] = np.minimum(out[i:i + 4000], d)
    return out
def pond_d(x, y):  # signed-ish distance to the pond's bank, < 0 in the water
    dx, dy = x - POND[0], y - POND[1]; a = np.arctan2(dy, dx); return np.hypot(dx * .82, dy) - (5.6 + 1.5 * np.sin(a * 2 + .6) + .9 * np.sin(a * 3 - 1.1) + .35 * np.sin(a * 5))

def export():  # for village.json, in the game's coordinates (x east, z south)
    g = lambda p: [round(p[0], 2), round(-p[1], 2)]
    return {'chunks': {k: g(v) for k, v in CHUNK.items()}, 'pond': g(POND), 'road': -ROAD_Y, 'core': [CORE[0], CORE[1], -CORE[3], -CORE[2]], 'skirt': sum(SKIRT),
            'lanes': [{'name': n, 'kind': k, 'hw': HW[k], 'pts': [g(p) for p in pts[::2] + [pts[-1]]]} for n, k, pts in LANES], 'yards': [[round(x, 2), round(-y, 2), r] for x, y, r in YARDS],
            'houses': [[h[0], round(h[1], 2), round(-h[2], 2), round(h[3], 3), h[4], h[5]] for h in HOUSES], 'school': [SCHOOL[0], -SCHOOL[1]], 'tank': [TANK[0], -TANK[1]], 'bus_stop': [BUS_STOP[0], -BUS_STOP[1]],
            'trees': [[x, -y, h, w] for x, y, h, w in TREES], 'fields': [[k, x0, x1, -y1, -y0] for k, x0, x1, y0, y1 in FIELDS], 'kiln': g(KILN)}
