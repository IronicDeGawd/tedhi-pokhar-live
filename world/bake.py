# Bakes only the soft light (sky + bounced sun). The hard sun itself stays live in the game so shadows move with people.
# blender -b build/village.blend --python world/bake.py -- outdir lightmap_px lm_samples vert_samples
import bpy, sys, json, os, math, time, random, numpy as np
from mathutils import Vector
out, PX, LS, VS = sys.argv[sys.argv.index('--') + 1:][:4]; PX, LS, VS = int(PX), int(LS), int(VS); here = os.path.dirname(os.path.abspath(__file__)); t0 = time.time()
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.max_bounces = 5; cy.diffuse_bounces = 4; cy.glossy_bounces = 0; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 4; cy.use_adaptive_sampling = False
L = [o for o in bpy.data.objects if o.name.split('__')[1:2] == ['L'] and o.name != 'ground__L']; V = [o for o in bpy.data.objects if '__' in o.name and o not in L]   # names are material__class__square of the map
AVG = {'brick': (.50, .27, .20), 'ground': (.43, .335, .215), 'leaf': (.16, .24, .07)}
tgt = bpy.data.images.new('lm', PX, PX, float_buffer=True, alpha=False)
for o in L + V:
    m = o.data.materials[0]; nm = o.name.split('__')[0]; m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); outn = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfDiffuse')
    if nm in AVG: b.inputs['Color'].default_value = (*AVG[nm], 1)
    else:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Tint'; nt.links.new(a.outputs['Color'], b.inputs['Color'])
    nt.links.new(b.outputs['BSDF'], outn.inputs['Surface'])
    if o in L: tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = tgt; nt.nodes.active = tx
# canopy stand-in so the tree shades the crossing softly
info = json.load(open(here + '/../public/models/village.json')); r = random.Random(4); prox = []
for p in info['tree'][::2]:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r.uniform(.55, .8), location=Vector(p)); q = bpy.context.object; prox.append(q); mt = bpy.data.materials.new('px'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*AVG['leaf'], 1); q.data.materials.append(mt)
# shared lightmap layout
bpy.ops.object.select_all(action='DESELECT')
for o in L: o.select_set(True); u = o.data.uv_layers.new(name='UVLight'); o.data.uv_layers.active = u
bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=2.2 / PX, shape_method='AABB', rotate=False); bpy.ops.object.mode_set(mode='OBJECT')
uvs = np.concatenate([np.array([l.uv[:] for l in o.data.uv_layers['UVLight'].data]) for o in L]); print('UV range', uvs.min(0), uvs.max(0), 't', round(time.time() - t0)); sys.stdout.flush()
# light
sd = bpy.data.lights.new('sun', 'SUN'); sun = bpy.data.objects.new('sun', sd); sc.collection.objects.link(sun); D = Vector((-3.6, -4.0, 3.35)); sun.rotation_euler = D.to_track_quat('Z', 'Y').to_euler(); sd.energy = 4.7; sd.color = (1, .74, .47); sd.angle = .02
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB'); bg = nt.nodes.new('ShaderNodeBackground'); on = nt.nodes.new('ShaderNodeOutputWorld')
ramp.color_ramp.elements[0].position = 0; ramp.color_ramp.elements[0].color = (.70, .61, .46, 1); ramp.color_ramp.elements[1].position = .75; ramp.color_ramp.elements[1].color = (.36, .50, .66, 1)
nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], on.inputs[0])
lamps = []
for q, pw in [(x, 16) for x in info['bulbs']] + [(info['lamp'], 46)]:
    ld = bpy.data.lights.new('b', 'POINT'); ld.energy = pw; ld.color = (1, .62, .30); ld.shadow_soft_size = .05; lo = bpy.data.objects.new('b', ld); lo.location = Vector(q) - Vector((0, 0, .16)); sc.collection.objects.link(lo); lamps.append(lo)
for o in V:
    if o.name.split('__')[0] in ('glass', 'glow'): o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
def light(which):
    s = which == 'bounce'; sun.hide_render = not s
    for x in lamps: x.hide_render = s
    bg.inputs[1].default_value = 0 if s else 1.0; return {'INDIRECT'} if s else {'DIRECT', 'INDIRECT'}
def bake(obs, target, n, flt):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; cy.samples = n; bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, target=target, margin=3, margin_type='EXTEND', use_clear=target == 'IMAGE_TEXTURES')
def px(): a = np.empty(PX * PX * 4, np.float32); tgt.pixels.foreach_get(a); return a.reshape(PX, PX, 4)[..., :3].copy()
acc = 0
for w_ in ('bounce', 'sky'):
    f = light(w_); bake(L, 'IMAGE_TEXTURES', LS, f); acc = acc + px() * (2.2 if w_ == 'bounce' else 1.0); print('lightmap', w_, round(time.time() - t0), 's mean', acc.mean()); sys.stdout.flush()
vt = {o.name: 0 for o in V}
for o in V: c = o.data.color_attributes.new('Light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = c
for w_ in ('bounce', 'sky'):
    f = light(w_)
    for o in V: bake([o], 'VERTEX_COLORS', VS, f); a = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['Light'].data.foreach_get('color', a); vt[o.name] = vt[o.name] + a.reshape(-1, 4)[:, :3] * (2.2 if w_ == 'bounce' else 1.0)
    print('verts', w_, round(time.time() - t0), 's'); sys.stdout.flush()
np.save(out + '/lm.npy', acc)
SC = 2.5  # radiance scale stored in the 8-bit map
from scipy.ndimage import median_filter, gaussian_filter
valid = acc.sum(2) > 0; a = np.dstack([median_filter(acc[..., i], 3) for i in range(3)]); wt = gaussian_filter(valid * 1., .8); a = np.dstack([gaussian_filter(a[..., i] * valid, .8) for i in range(3)]) / np.maximum(wt, 1e-4)[..., None]; a = np.where(wt[..., None] > .02, a, acc)
e = np.clip(a / SC, 0, 1); e = np.where(e <= .0031308, e * 12.92, 1.055 * e ** (1 / 2.4) - .055); e = e * 255 + np.random.default_rng(1).uniform(-.5, .5, e.shape)
from PIL import Image
Image.fromarray(np.clip(e, 0, 255).astype('uint8')[::-1]).save(here + '/../public/textures/lightmap.webp', quality=93); print('lm max', acc.max(), 'p99', np.percentile(acc[valid], 99))
for o in prox + [sun] + lamps: bpy.data.objects.remove(o)
for o in V:
    v = vt[o.name]; o.data.color_attributes.remove(o.data.color_attributes['Light']); at = o.data.attributes.new('_light', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', np.clip(v / 4, 0, 1).astype(np.float32).ravel())
for o in L + V: o.data.color_attributes.active_color = o.data.color_attributes['Tint']; o.data.color_attributes.render_color_index = list(o.data.color_attributes).index(o.data.color_attributes['Tint']); o.data.uv_layers.active_index = 0
bpy.ops.object.select_all(action='DESELECT')
for o in L + V: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out + '/village_big.glb', export_format='GLB', use_selection=True, export_attributes=True, export_vertex_color='NAME', export_vertex_color_name='Tint', export_animations=False, export_yup=True, export_materials='PLACEHOLDER')
print('DONE', round(time.time() - t0), 's')
