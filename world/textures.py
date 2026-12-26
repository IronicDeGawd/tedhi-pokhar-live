# Hand-built tiling surfaces and leaf pictures. Run with Blender's python: python world/textures.py
import numpy as np, math, glob, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
rng = np.random.default_rng(3); OUT = 'public/textures/'; os.makedirs(OUT, exist_ok=True)

def fbm(n, base=4, octs=6, gain=.5, ax=1, ay=1, seed=None):  # tiling value noise
    r = np.random.default_rng(seed) if seed is not None else rng; a = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(octs):
        fx, fy = base * ax * 2 ** o, base * ay * 2 ** o
        if max(fx, fy) > n / 2: break
        g = r.random((int(fy), int(fx))); y, x = np.mgrid[0:n, 0:n] / n; a += amp * map_coordinates(g, [y * fy, x * fx], order=3, mode='grid-wrap'); tot += amp; amp *= gain
    return a / tot
nz = lambda a: (a - a.min()) / (a.max() - a.min())
def normal(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s; n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def save(name, col, h, s, q=88):
    c = col if col.ndim == 3 else np.repeat(col[..., None], 3, 2)
    Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(f'{OUT}{name}.webp', quality=q); Image.fromarray((normal(h, s) * 255).astype('uint8')).save(f'{OUT}{name}_n.webp', quality=90)
N = 1024
# limewash: broad brush strokes, cloudy coats, fine grit (greyscale; painted colour comes from the model)
br = fbm(N, 3, 6, .55, 1, 7, 11) * .5 + fbm(N, 3, 6, .55, 6, 1, 12) * .5; cl = fbm(N, 3, 5, .5, seed=13); gr = fbm(N, 64, 4, .6, seed=14); h = br * .5 + gr * .25 + cl * .6
save('lime', .80 + .20 * nz(br) * .6 + .12 * nz(cl) - .02 + .05 * (gr - .5), gaussian_filter(h, .8, mode='wrap'), 5)
# mud plaster with chopped straw
im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
for _ in range(2600):
    x, y, a, l = *rng.random(2) * N, rng.random() * 6.3, rng.uniform(5, 24); p = (x, y, x + l * math.cos(a), y + l * math.sin(a))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): d.line([p[0] + ox, p[1] + oy, p[2] + ox, p[3] + oy], fill=int(rng.uniform(90, 255)), width=int(rng.integers(1, 3)))
st = np.asarray(im) / 255; m = fbm(N, 4, 7, .55, seed=21); save('mud', np.clip(.70 + .34 * (m - .5) * 1.6 + .20 * st, 0, 1), gaussian_filter(m * 1.0 + st * .10, .9, mode='wrap'), 7)
# brick wall: 1 tile = 1.92 m x 1.2 m, running bond, sandy mortar
W, H = 1536, 960; cw, rh = W // 8, H // 16; y, x = np.mgrid[0:H, 0:W]; r = y // rh; xo = (x + (r % 2) * cw // 2) % W; c = xo // cw; wob = np.asarray(Image.fromarray(fbm(1024, 24, 4, .5, seed=31)).resize((W, H), Image.BICUBIC)); e = np.minimum(np.minimum(xo % cw, cw - 1 - xo % cw), np.minimum(y % rh, rh - 1 - y % rh)) + (wob - .5) * 7
mask = np.clip((e - 4.0) / 3.0, 0, 1); t = np.random.default_rng(5).random((16, 8, 3)); base = np.array([.60, .30, .21]) * (.74 + .42 * t[r, c, :1]) + (t[r, c, 1:2] - .5) * np.array([.10, .07, .05]); burnt = (t[r, c, 2] > .9)[..., None]; base = np.where(burnt, base * .62 + [.02, .02, .04], base)
gn = np.asarray(Image.fromarray(fbm(1024, 32, 5, .6, seed=33)).resize((W, H), Image.BICUBIC)); col = base * (.80 + .42 * gn[..., None]); mor = np.array([.62, .56, .47]) * (.76 + .45 * gn[..., None]); col = col * mask[..., None] + mor * (1 - mask[..., None]); save('brick', col, gaussian_filter(mask * .55 + gn * .24, 1.0, mode='wrap'), 5)
# weathered wood: long grain
g = fbm(N, 3, 7, .62, 1, 22, 41); g2 = fbm(N, 2, 5, .5, 1, 9, 42); ring = .5 + .5 * np.sin((g2 * 9 + np.mgrid[0:N, 0:N][0] / N * 6) * 2 * math.pi); save('wood', .66 + .40 * (nz(g) - .5) + .16 * ring, gaussian_filter(g * .8 + ring * .12, .7, mode='wrap'), 5)
# ground: packed earth with grit and small stones
gd = fbm(N, 4, 7, .56, seed=51); im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
for _ in range(1500):
    x, y, s = *rng.random(2) * N, rng.uniform(1.0, 2.05) ** 2; v = int(rng.uniform(120, 255))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): d.ellipse([x - s + ox, y - s * .8 + oy, x + s + ox, y + s * .8 + oy], fill=v)
pb = gaussian_filter(np.asarray(im) / 255, 1, mode='wrap'); save('earth', np.clip(.74 + .5 * (nz(gd) - .5) + .07 * pb, 0, 1), gd * 1.1 + pb * .20, 6)
# concrete / stone
cc = fbm(N, 5, 7, .6, seed=61); pit = (fbm(N, 60, 3, .5, seed=62) > .72) * 1.; save('stone', np.clip(.78 + .42 * (nz(cc) - .5) - .12 * gaussian_filter(pit, 1, mode='wrap'), 0, 1), cc - .15 * gaussian_filter(pit, 1.2, mode='wrap'), 6)
# rust and streaks for tin
ru = nz(fbm(N, 4, 6, .6, 3, 1, 71)); ru2 = nz(fbm(N, 9, 6, .6, seed=72)); k = np.clip((ru * .6 + ru2 * .5 - .56) * 4.5, 0, 1)[..., None]; save('tin', np.array([.80, .81, .80]) * (.82 + .3 * ru2[..., None]) * (1 - k) + np.array([.46, .25, .15]) * (.7 + .6 * ru2[..., None]) * k, ru2 * .4, 3)
# woven rope (charpai), with alpha
n = 512; y, x = np.mgrid[0:n, 0:n] / n; u = (x + y) * 10; v = (x - y) * 10; a = np.abs((u % 1) - .5) < .36; b = np.abs((v % 1) - .5) < .36; over = ((np.floor(u) + np.floor(v)) % 2 == 0); sa = np.cos(((u % 1) - .5) * math.pi * 1.25); sb = np.cos(((v % 1) - .5) * math.pi * 1.25); L = np.where(a & (over | ~b), sa, np.where(b, sb, 0)); al = (a | b); tw = .86 + .14 * np.sin(np.where(a & (over | ~b), v, u) * 24)
Image.fromarray((np.dstack([np.clip((.45 + .55 * L) * tw, 0, 1)] * 3 + [al * 1.]) * 255).astype('uint8')).save(OUT + 'weave.webp', quality=88)
# cloth weave
y, x = np.mgrid[0:512, 0:512]; w = .5 + .25 * np.sin(x * 2 * math.pi / 4) * np.sign(np.sin(y * 2 * math.pi / 8)) + .25 * np.sin(y * 2 * math.pi / 4); save('cloth', .88 + .10 * w + .12 * (np.asarray(Image.fromarray(fbm(512, 4, 5, .5, seed=81))) - .5), w * .3, 2)

# --- foliage cards -------------------------------------------------------------
SS = 3
def leaf_peepal(d, x, y, s, a, col):
    pts = []
    for i in range(33):
        t = i / 32; w = .62 * math.sin(math.pi * min(1, t * 1.06)) ** .8 * (1 - t) ** .42 * 1.3; pts.append((t * .92, w * .5))
    tail = [(1.0, .02), (1.22, 0)]; out = [(p, q) for p, q in pts] + tail + [(p, -q) for p, q in reversed(pts)]; R_ = [(x + s * (p * math.cos(a) - q * math.sin(a)), y + s * (p * math.sin(a) + q * math.cos(a))) for p, q in out]; d.polygon(R_, fill=col)
    lc = tuple(min(255, int(c * 1.28 + 14)) for c in col[:3]) + (255,); d.line([(x, y), (x + s * math.cos(a), y + s * math.sin(a))], fill=lc, width=max(1, int(s * .022)))
    for q in (.25, .42, .58):
        for sd in (-1, 1): d.line([(x + s * q * math.cos(a), y + s * q * math.sin(a)), (x + s * ((q + .16) * math.cos(a) - sd * .19 * math.sin(a)), y + s * ((q + .16) * math.sin(a) + sd * .19 * math.cos(a)))], fill=lc, width=max(1, int(s * .011)))
def card(name, n, paint):
    im = Image.new('RGBA', (n * SS, n * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); paint(d, n * SS); a = np.asarray(im.resize((n, n), Image.LANCZOS)).astype(float); al = a[..., 3:] / 255; rgb = a[..., :3]
    cur, w = rgb * al, al.copy()  # bleed colour outwards so edges never fringe
    for s in (2, 4, 8, 16, 32): cur = cur + gaussian_filter(rgb * al, (s, s, 0)) * .02 / s; w = w + gaussian_filter(al, (s, s, 0)) * .02 / s
    rgb = np.where(al > .6, rgb, cur / np.maximum(w, 1e-6)); Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype('uint8')).save(f'{OUT}{name}.webp', quality=90, exact=True)
def peepal(d, n):
    r = np.random.default_rng(1)
    for i in range(46): a = r.random() * 6.28; q = .30 * r.random() ** .5 * n; k = .62 + .5 * i / 46; c = np.array([92, 132, 52]) * k + r.uniform(-9, 9, 3); c = c if r.random() > .12 else np.array([150, 158, 66]) * k; leaf_peepal(d, n / 2 + q * math.cos(a), n / 2 + q * math.sin(a), n * r.uniform(.13, .19), a + r.uniform(-.9, .9), tuple(int(np.clip(v, 0, 255)) for v in c) + (255,))
card('leaf', 512, peepal)
def bush(d, n):
    r = np.random.default_rng(2)
    for i in range(170):
        a = r.random() * 6.28; q = .36 * r.random() ** .5 * n; k = .58 + .55 * i / 170; c = np.array([84, 116, 50]) * k + r.uniform(-8, 8, 3); x, y, s, b = n / 2 + q * math.cos(a), n / 2 + q * math.sin(a), n * r.uniform(.07, .11), a + r.uniform(-1, 1); P = [(t, .34 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 10)]; d.polygon([(x + s * (p * math.cos(b) - w * math.sin(b)), y + s * (p * math.sin(b) + w * math.cos(b))) for p, w in P + [(p, -w) for p, w in reversed(P)]], fill=tuple(int(np.clip(v, 0, 255)) for v in c) + (255,))
card('bush', 512, bush)
def blades(seed, cols, cnt, hh, lean, flowers=None, wmin=.008, spread=.38):
    def f(d, n):
        r = np.random.default_rng(seed)
        for i in range(cnt):
            u_ = r.uniform(-1, 1); x0 = n * (.5 + spread * u_); h_ = n * hh * r.uniform(.5, 1) * (1 - .35 * u_ * u_); l = lean * n * (u_ * .8 + r.uniform(-.45, .45)); w = n * r.uniform(wmin, wmin * 1.8); c = np.array(cols[int(r.integers(len(cols)))]) * r.uniform(.7, 1.12); L_, R_ = [], []
            for t in np.linspace(0, 1, 9): x = x0 + l * t * t; y = n - h_ * t; ww = w * (1 - t) ** .7; L_.append((x - ww, y)); R_.append((x + ww, y))
            d.polygon(L_ + R_[::-1], fill=tuple(int(np.clip(v, 0, 255)) for v in c) + (255,))
            if flowers and r.random() < flowers[1]:
                for _ in range(int(r.integers(9, 17))): fx, fy, fs = x0 + l + n * r.normal(0, .020), n - h_ + n * r.uniform(-.015, .085), n * r.uniform(.007, .0125); q = np.array(flowers[0]) * r.uniform(.84, 1.06); d.ellipse([fx - fs, fy - fs, fx + fs, fy + fs], fill=tuple(int(np.clip(v, 0, 255)) for v in q) + (255,))
    return f
card('grass', 512, blades(4, [(118, 128, 58), (146, 142, 74), (96, 116, 50), (168, 152, 88)], 46, .92, .30, None, .007, .10))
card('mustard', 512, blades(5, [(88, 122, 48), (104, 136, 56), (76, 108, 44)], 30, .86, .13, ((236, 192, 30), .95), .005, .26))
card('wheat', 512, blades(6, [(92, 134, 54), (112, 148, 62), (80, 120, 50)], 90, .92, .14, None, .007, .26))
card('cane', 512, blades(7, [(126, 146, 66), (104, 132, 56), (150, 156, 84), (90, 118, 50)], 54, .97, .26, None, .012, .30))

# --- age the painted signs ------------------------------------------------------
for f in glob.glob('/tmp/sign_*.png'):
    im_ = Image.open(f); al_ = np.asarray(im_.getchannel('A')) if 'panchayat' in f else None; a = np.asarray(im_.convert('RGB')).astype(float) / 255; h_, w_ = a.shape[:2]; nm = os.path.basename(f)[:-4]; pick = lambda **k: np.asarray(Image.fromarray(fbm(1024, **k)).resize((w_, h_), Image.BICUBIC))
    n1, n2 = nz(pick(base=4, octs=6, gain=.55, seed=91)), nz(pick(base=24, octs=5, gain=.6, seed=92)); st = nz(pick(base=3, octs=6, gain=.55, ax=9, seed=93)); paper = any(s in nm for s in ('notice', 'calendar', 'paper', 'tv'))
    a = a * (.86 + .20 * n1[..., None]); wear = np.clip((n1 * .55 + n2 * .6 - .80) * 7, 0, 1)[..., None] * (0 if paper else .55); a = a * (1 - wear) + np.array([.74, .69, .60]) * wear; a *= 1 - (0 if paper else .16) * st[..., None]
    q_ = (np.clip(a * (1 - .04), 0, 1) * 255).astype('uint8')
    if al_ is not None: q_ = np.dstack([q_, (al_ * (1 - .75 * np.clip((n1 * .55 + n2 * .6 - .78) * 7, 0, 1))).astype('uint8')])
    Image.fromarray(q_).save(f'{OUT}{nm}.webp', quality=88)
if __name__ == '__main__': print(len(os.listdir(OUT)), 'textures', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB')
