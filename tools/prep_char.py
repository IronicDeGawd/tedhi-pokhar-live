# blender -b --python tools/prep_char.py -- raw.glb out_dir name face_cx face_cy face_size [grey] [veil]      (grey: grey hair; veil: cloth over the head)
# Turns a generated character into a game-ready one:
#   * real metres, one mesh, clean skeleton
#   * per-vertex material mask (_MAT: skin, hair) so skin and hair can be shaded properly
#   * a front-on "face card" texture used by the talking / blinking face shader
import bpy, sys, os, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
src, out, name, cx, cz, S = sys.argv[sys.argv.index('--') + 1:][:6]; cx, cz, S = float(cx), float(cz), float(S)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
for o in list(bpy.data.objects):
    if o not in (arm, me): bpy.data.objects.remove(o)
if arm.animation_data: arm.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
d = me.data; n = len(d.vertices)
co = np.empty(n * 3); d.vertices.foreach_get('co', co); M = np.array(me.matrix_world); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
tri = np.empty(len(d.polygons) * 3, int); d.polygons.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
uv = np.empty(len(d.loops) * 2); d.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
img = next(k.image for k in d.materials[0].node_tree.nodes if k.type == 'TEX_IMAGE' and k.image.colorspace_settings.name == 'sRGB')
W, H = img.size; px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)[..., :3]

# --- clean the textures: no colour bleeding in across UV seams, no stray bright specks on cloth ---
from PIL import ImageDraw
from scipy.ndimage import binary_erosion, distance_transform_edt, median_filter, label, find_objects
SS = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(SS)
for t_ in uv: dr.polygon([(a_ * W, b_ * H) for a_, b_ in t_], fill=255)
cover = np.asarray(SS) > 0; safe = binary_erosion(cover, iterations=2, border_value=1); ij = distance_transform_edt(~safe, return_distances=False, return_indices=True)
lum0 = (px @ [.2126, .7152, .0722] * 255).clip(0, 255).astype(np.uint8); med = median_filter(lum0, 11); lab, cnt = label((lum0.astype(int) - med > 34) & cover); sizes = np.bincount(lab.ravel()); speck = (sizes < 60) & (sizes > 0); speck[0] = False; bad = speck[lab]; good = safe & ~bad
from scipy.ndimage import binary_dilation
good = safe & ~binary_dilation(bad, iterations=1); ij = distance_transform_edt(~good, return_distances=False, return_indices=True)
# A patch may only borrow colour from itself: the smallest ones have no clean middle, and their nearest neighbour can be a shirt.
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
e_ = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]]); _, comp = connected_components(coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), shape=(n, n)), directed=False); tc = comp[tri[:, 0]]
own = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(own)
for t_, c_ in zip(uv, tc): dr.polygon([(a_ * W, b_ * H) for a_, b_ in t_], fill=int(c_) + 1)
own = np.asarray(own); keep = cover & (own[ij[0], ij[1]] != own); yy, xx = np.nonzero(keep); ij = ij.copy(); ij[0][keep] = yy; ij[1][keep] = xx
print('KEPT', int(keep.sum()), 'pixels of patches too small to clean')
print('TEXTURE specks', int(speck.sum()), 'covered', round(float(cover.mean()), 2))
for k in d.materials[0].node_tree.nodes:
    if k.type != 'TEX_IMAGE': continue
    im_ = k.image; w_, h_ = im_.size; q_ = np.empty(w_ * h_ * 4, np.float32); im_.pixels.foreach_get(q_); q_ = q_.reshape(h_, w_, 4)
    if (w_, h_) != (W, H): continue
    q_ = q_[ij[0], ij[1]]; im_.pixels.foreach_set(q_.ravel()); im_.update(); im_.pack()
    if im_ == img: px = q_[..., :3].copy()

# Tiny texture fragments on dark cloth that were given a light colour: repaint them from the cloth around them (the zip is left alone).
LW = np.array([.2126, .7152, .0722])
uvpx = uv * [W, H]; d1_, d2_ = uvpx[:, 1] - uvpx[:, 0], uvpx[:, 2] - uvpx[:, 0]; isl = np.bincount(tc, .5 * np.abs(d1_[:, 0] * d2_[:, 1] - d2_[:, 0] * d1_[:, 1]), minlength=comp.max() + 1); big = isl[tc] > 900
_, pid = np.unique(np.round(co * 20000).astype(np.int64), axis=0, return_inverse=True); pid = pid.ravel(); inner = uv * .55 + uv.mean(1)[:, None] * .45; cc_ = px[np.clip((inner[..., 1] * H).astype(int), 0, H - 1), np.clip((inner[..., 0] * W).astype(int), 0, W - 1)]
acc_ = np.zeros((pid.max() + 1, 4)); np.add.at(acc_, pid[tri[big]].ravel(), np.concatenate([cc_[big].reshape(-1, 3), np.ones((big.sum() * 3, 1))], 1)); vcol = np.where(acc_[:, 3:] > 0, acc_[:, :3] / np.maximum(acc_[:, 3:], 1), np.nan)
for _ in range(8):
    tv = vcol[pid[tri]]; ok_ = ~np.isnan(tv[..., 0]); part = ok_.any(1) & ~ok_.all(1)
    if not part.any(): break
    m_ = np.nanmean(tv[part], 1); a2 = np.zeros((len(vcol), 4)); np.add.at(a2, pid[tri[part]].ravel(), np.repeat(np.concatenate([m_, np.ones((len(m_), 1))], 1), 3, 0)); fill = np.isnan(vcol[:, 0]) & (a2[:, 3] > 0); vcol[fill] = a2[fill, :3] / a2[fill, 3:]
want = np.nanmean(vcol[pid[tri]], 1); wl = want @ LW; cen3 = co[tri].mean(1); zipz = (abs(cen3[:, 0]) < .11) & (cen3[:, 1] < .0) & (cen3[:, 2] > 1.15) & (cen3[:, 2] < 1.50)
front_ = (cen3[:, 2] > cz - .10) & (cen3[:, 1] < -.01) & (abs(cen3[:, 0]) < .08)  # never the face: a moustache is dark too
fix = ~big & (wl < .16) & ((cc_ @ LW).max(1) > wl + .035) & ~zipz & ~front_; arr = px.copy()
for f_ in np.nonzero(fix)[0]:
    P_ = uvpx[f_]; x0, y0 = np.floor(P_.min(0) - 2).astype(int); x1, y1 = np.ceil(P_.max(0) + 2).astype(int); M_ = Image.new('L', (x1 - x0, y1 - y0), 0); pts_ = [tuple(q - [x0, y0]) for q in P_]; dm = ImageDraw.Draw(M_); dm.polygon(pts_, fill=255); dm.line(pts_ + pts_[:1], fill=255, width=2)
    ys, xs = np.nonzero(np.asarray(M_)); arr[np.clip(ys + y0, 0, H - 1), np.clip(xs + x0, 0, W - 1)] = want[f_]
img.pixels.foreach_set(np.concatenate([arr, np.ones((H, W, 1), np.float32)], 2).astype(np.float32).ravel()); img.update(); img.pack(); px = arr
print('FRAGMENTS', int((isl < 900).sum()), 'of', len(isl), 'repainted triangles', int(fix.sum()))

def sample(u, v):  # bilinear
    x = np.clip(u * W - .5, 0, W - 1.001); y = np.clip(v * H - .5, 0, H - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]
    return (px[j, i] * (1 - fx) + px[j, i + 1] * fx) * (1 - fy) + (px[j + 1, i] * (1 - fx) + px[j + 1, i + 1] * fx) * fy

# --- material mask -----------------------------------------------------------
gi = {g.index: g.name for g in me.vertex_groups}; dom = np.empty(n, object)
for v in d.vertices: dom[v.index] = gi[max(v.groups, key=lambda g: g.weight).group] if v.groups else ''
vuv = np.zeros((n, 2)); vuv[tri.ravel()] = uv.reshape(-1, 2); col = sample(vuv[:, 0], vuv[:, 1])
lum = col @ [.2126, .7152, .0722]
head = np.isin(dom, ['Head', 'neck', 'head_end', 'headfront']); hand = np.isin(dom, ['LeftHand', 'RightHand'])
fore = np.isin(dom, ['LeftForeArm', 'RightForeArm'])
face = head & (co[:, 1] < -0.02) & (abs(co[:, 0]) < .05) & (co[:, 2] > cz - .03) & (co[:, 2] < cz + .05) & (lum > .2)
tone = np.median(col[hand & (lum > .2)], 0); ftone = np.median(col[face], 0)
near = lambda c, t, r: np.clip(1.6 - np.linalg.norm(c / (c.sum(1, keepdims=True) + 1e-6) - t / t.sum(), axis=1) / r, 0, 1)
skin = np.zeros(n); skin[head] = (np.clip((lum[head] - .16) / .10, 0, 1)); skin[hand | fore] = near(col[hand | fore], tone, .055) * np.clip((lum[hand | fore] - .15) / .1, 0, 1)
neck_cloth = head & (co[:, 2] < cz - .13); skin[neck_cloth] *= near(col[neck_cloth], ftone, .05)
hair = np.where(head & (co[:, 2] > cz - .06), np.clip((.17 - lum) / .08, 0, 1), 0)
if 'grey' in sys.argv:  # grey hair, brows and moustache: colourless and bright, so the dark-hair rule misses them. The whites of the eyes are left out.
    sat = (col.max(1) - col.min(1)) / (col.max(1) + 1e-6); white = (co[:, 1] < -.03) & (abs(co[:, 0]) < .056) & (abs(co[:, 2] - cz - .027) < .010)
    grey = np.where(head & ~white & (co[:, 2] > cz - .078), np.clip((.34 - sat) / .10, 0, 1), 0); hair = np.maximum(hair, grey); skin *= 1 - grey
if 'veil' in sys.argv:  # cloth over the head: only what has the face's own colour is skin, and red cloth is never hair
    red = (col.max(1) - col.min(1)) / (col.max(1) + 1e-6) > .45; skin[head] *= near(col[head], ftone, .07); hair[red] = 0
a = d.attributes.new('_mat', 'FLOAT2', 'POINT'); a.data.foreach_set('vector', np.stack([skin, hair], 1).astype(np.float32).ravel())
print('TONES hand', tone.round(3), 'face', ftone.round(3), 'skin verts', int((skin > .5).sum()), 'hair verts', int((hair > .5).sum()))

# --- closed right hand (for the mic, a glass, a file) -------------------------
bw = {b.name: (arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local) for b in arm.data.bones}; wrist = np.array(bw['RightHand'][0]); elbow = np.array(bw['RightForeArm'][0])
hw = np.zeros(n); gix = me.vertex_groups['RightHand'].index
for v in d.vertices:
    for g in v.groups:
        if g.group == gix: hw[v.index] = g.weight
hv = hw > .5; Q = co[hv] - wrist; far_ = Q[np.argsort(-np.linalg.norm(Q, axis=1))[:max(8, len(Q) // 25)]].mean(0); ax = far_ / np.linalg.norm(far_); C = Q - np.outer(Q @ ax, ax); ev, Vc = np.linalg.eigh(np.cov(C.T)); pn = None
pn = Vc[:, 1] if abs(Vc[:, 0] @ ax) > .7 else Vc[:, 0]; pn = pn - ax * (pn @ ax); pn /= np.linalg.norm(pn); pn = pn if pn[1] < 0 else -pn; lat = np.cross(ax, pn); S_ = Q @ ax; ln = S_.max(); mid = np.median(C @ pn)
lt = (Q @ lat); th = Q[np.abs(lt - np.median(lt)) > .75 * np.abs(lt - np.median(lt)).max()]; lat = lat if np.median(lt) < 0 or (lt.max() - np.median(lt)) > (np.median(lt) - lt.min()) else -lat; lt = Q @ lat; lm = np.median(lt)
sk = .47 * ln; Rb = .0235; new = co.copy(); Z = co - wrist; s1 = Z @ ax; d1 = Z @ pn - mid; l1 = Z @ lat; thumb = np.clip((l1 - lm - .026) / .014, 0, 1) * (s1 < .74 * ln); on = hv & (s1 > sk) & (thumb < .5); ph_ = np.minimum((s1 - sk) / Rb, 3.7); rest_ = np.maximum(s1 - sk - 3.7 * Rb, 0) * .4
rad = Rb - np.clip(d1, -.011, .011); P2 = wrist + np.outer(np.full(n, sk), ax) + np.outer(l1 * .94, lat) + np.outer(np.sin(ph_) * rad, ax) + np.outer(mid + Rb - np.cos(ph_) * rad, pn) + np.outer(np.cos(ph_) * rest_, ax) + np.outer(np.sin(ph_) * rest_, pn)
wt = np.clip((s1 - sk) / .004, 0, 1)[:, None]; new = np.where(on[:, None], co * (1 - wt) + P2 * wt, co); T_ = hv & (thumb >= .5); k_ = np.clip((s1 - .15 * ln) / (.5 * ln), 0, 1)[:, None]; new = np.where(T_[:, None], co + pn * .016 * k_ * 1.4 - lat * .012 * k_, new)
Mi = np.linalg.inv(M); me.shape_key_add(name='Basis'); kk = me.shape_key_add(name='grip'); loc = new @ Mi[:3, :3].T + Mi[:3, 3]; kk.data.foreach_set('co', loc.astype(np.float32).ravel())
yup = lambda v: [float(v[0]), float(v[2]), float(-v[1])]; grip = {'at': yup(wrist + ax * (sk + .002) + pn * (mid + Rb) + lat * lm), 'axis': yup(lat), 'palm': yup(pn)}
print('HAND length', round(ln, 3), 'finger verts', int(on.sum()), 'thumb', int(T_.sum()), 'axis', ax.round(2), 'palm', pn.round(2), 'thumb side', lat.round(2))

# --- face card ---------------------------------------------------------------
N = 1024; bvh = BVHTree.FromPolygons(co.tolist(), tri.tolist()); fid = np.full((N, N), -1); bar = np.zeros((N, N, 2)); dep = np.zeros((N, N))
for j in range(N):
    z = cz + (.5 - (j + .5) / N) * S
    for i in range(N):
        h, _, f, _ = bvh.ray_cast(Vector((cx + ((i + .5) / N - .5) * S, -1, z)), Vector((0, 1, 0)))
        if h is None: continue
        A, B, C = co[tri[f]]; v0, v1, v2 = B - A, C - A, np.array(h) - A
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01
        if abs(k) > 1e-18: fid[j, i] = f; bar[j, i] = ((d11 * d20 - d01 * d21) / k, (d00 * d21 - d01 * d20) / k); dep[j, i] = -h.y
ok = fid >= 0; t = uv[fid]; b = bar; st = t[..., 0, :] * (1 - b[..., :1] - b[..., 1:]) + t[..., 1, :] * b[..., :1] + t[..., 2, :] * b[..., 1:]
card = sample(st[..., 0], st[..., 1]); card[~ok] = ftone
os.makedirs(out, exist_ok=True)
Image.fromarray((np.clip(card, 0, 1) * 255).astype('uint8')).save(f'{out}/{name}_face.webp', quality=92)
json.dump({'cx': cx, 'cy': cz, 'size': S, 'faceTone': ftone.tolist(), 'grip': grip}, open(f'{out}/{name}_card.json', 'w'))

bpy.ops.export_scene.gltf(filepath=f'{out}/{name}_big.glb', export_format='GLB', export_attributes=True, export_animations=False, export_tangents=False, export_yup=True, export_image_format='AUTO')
print('EXPORTED')
