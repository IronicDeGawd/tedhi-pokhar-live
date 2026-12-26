# blender -b --python tools/face_map.py -- in.glb outdir cx cz size
# Flat front view of the face with a millimetre grid, plus a .npz of hit positions per pixel, for picking lip and lid lines.
import bpy, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw
src, out, cx, cz, S = sys.argv[sys.argv.index('--') + 1:][:5]; cx, cz, S = float(cx), float(cz), float(S)
N = 900
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
d = me.data; M = np.array(me.matrix_world)
co = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
tri = np.empty(len(d.polygons) * 3, int); d.polygons.foreach_get('vertices', tri); tri = tri.reshape(-1, 3)
uv = np.empty(len(d.loops) * 2); d.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
img = next(n.image for n in d.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image.colorspace_settings.name == 'sRGB')
W, H = img.size; px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)[..., :3]
bvh = BVHTree.FromPolygons(co.tolist(), tri.tolist())
rgb = np.zeros((N, N, 3)); P = np.full((N, N, 3), np.nan); nrm = np.zeros((N, N))
for j in range(N):
    z = cz + (0.5 - (j + .5) / N) * S
    for i in range(N):
        x = cx + ((i + .5) / N - 0.5) * S
        h, n, f, _ = bvh.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        if h is None: continue
        a, b, c = co[tri[f]]; v0, v1, v2 = b - a, c - a, np.array(h) - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01
        if abs(k) < 1e-18: continue
        v = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k
        t = uv[f][0] * (1 - v - w) + uv[f][1] * v + uv[f][2] * w
        rgb[j, i] = px[int(t[1] * H) % H, int(t[0] * W) % W]; P[j, i] = h; nrm[j, i] = -n.y
np.savez_compressed(f'{out}/face.npz', P=P, rgb=rgb, nrm=nrm, cx=cx, cz=cz, S=S)
def grid(a, name):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); g = ImageDraw.Draw(im)
    step = 0.01
    for k in range(-40, 41):
        X = (k * step - cx) / S * N + N / 2
        if 0 < X < N: g.line([(X, 0), (X, N)], fill=(0, 255, 255) if k % 5 else (255, 255, 0), width=1); g.text((X + 2, 2), f'{k}', fill=(255, 0, 255))
    for k in range(130, 180):
        Y = N / 2 - (k * step - cz) / S * N
        if 0 < Y < N: g.line([(0, Y), (N, Y)], fill=(0, 255, 255) if k % 5 else (255, 255, 0), width=1); g.text((2, Y + 1), f'{k}', fill=(255, 0, 255))
    im.save(f'{out}/{name}.png')
grid(rgb, 'face_color')
shade = np.repeat((nrm ** 1.5)[..., None], 3, 2)
grid(shade, 'face_shape')
print('done')
