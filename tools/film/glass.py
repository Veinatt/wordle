"""Разбитое стекло экрана: колет пластину в Blender и рендерит сколы картинкой с честной прозрачностью.
   blender -b --factory-startup -P glass.py -- <папка> [вариантов] [сторона] [spp]
   Прозрачность: два рендера, за стеклом чёрное и белое; по разнице видно, сколько фона проходит в каждой точке.
   Готовые crack0..2.webp лежат в fun/film/glass/"""
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
A = sys.argv[sys.argv.index('--') + 1:]; OUT, N, W, SPP = A[0], int((A + ['3'])[1]), int((A + [0, '768'])[2] if len(A) > 2 else 768), int(A[3]) if len(A) > 3 else 160
os.makedirs(OUT, exist_ok=True); TAU = math.tau; sc = bpy.context.scene
for x in list(bpy.data.objects): bpy.data.objects.remove(x)
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
c = sc.cycles; c.device, c.samples, c.use_denoising, c.denoiser = 'GPU', SPP, True, 'OPTIX'; c.max_bounces = c.transmission_bounces = 12; c.glossy_bounces = 6; c.sample_clamp_indirect = 6
r = sc.render; r.resolution_x = r.resolution_y = W; r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = 'OPEN_EXR', 'RGB', '16'; sc.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, 0, 6); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2

# Мир: позади стекла ровный фон, спереди — световые окна по бокам. Прямо перед стеклом темно, поэтому целые места не блестят
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); nd = T.nodes.new; ln = T.links.new
def math_(op, a, b=None):
    n = nd('ShaderNodeMath'); n.operation = op
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: ln(v, n.inputs[i])
    return n.outputs[0]
g = nd('ShaderNodeTexCoord'); xyz = nd('ShaderNodeSeparateXYZ'); ln(g.outputs['Generated'], xyz.inputs[0]); X, Y, Z = xyz.outputs
def spot(d, lo, hi):
    n = nd('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'; ln(g.outputs['Generated'], n.inputs[0]); n.inputs[1].default_value = Vector(d).normalized(); m = nd('ShaderNodeMapRange'); m.interpolation_type = 'SMOOTHSTEP'; ln(n.outputs['Value'], m.inputs[0]); m.inputs[1].default_value, m.inputs[2].default_value = lo, hi; return m.outputs[0]
front = math_('ADD', math_('MULTIPLY', spot((-.8, .75, .35), .72, .90), 16), math_('ADD', math_('MULTIPLY', spot((.9, .1, .3), .80, .95), 8), math_('MULTIPLY', spot((.1, -.9, .25), .82, .95), 5)))
front = math_('ADD', front, math_('ADD', math_('MULTIPLY', spot((-.45, .50, .74), .80, .97), 6), math_('MULTIPLY', math_('SUBTRACT', 1, spot((0, 0, 1), .90, .985)), 1.1)))
back = nd('ShaderNodeValue'); isback = math_('LESS_THAN', Z, -.12); total = math_('ADD', math_('MULTIPLY', isback, back.outputs[0]), math_('MULTIPLY', math_('SUBTRACT', 1, isback), front))
bg = nd('ShaderNodeBackground'); out = nd('ShaderNodeOutputWorld'); mix = nd('ShaderNodeCombineColor'); [ln(total, mix.inputs[i]) for i in range(3)]; ln(mix.outputs[0], bg.inputs[0]); ln(bg.outputs[0], out.inputs[0])

def material(name, rough, bump, tint=(1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); G = t.nodes.new('ShaderNodeBsdfGlass'); O = t.nodes.new('ShaderNodeOutputMaterial'); G.inputs['Color'].default_value = (*tint, 1); G.inputs['Roughness'].default_value = rough; G.inputs['IOR'].default_value = 1.5; t.links.new(G.outputs[0], O.inputs[0])
    if bump:                                                  # раковистый скол: мелкие волны
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 26; n.inputs['Detail'].default_value = 4; b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .02; t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], G.inputs['Normal'])
    return m
FACE, EDGE = material('face', 0, 0), material('edge', .06, .7, (.86, .96, .97))

def plate(seed):
    R = random.Random(seed); n = R.randint(17, 21); base = [(i + R.uniform(-.36, .36)) / n * TAU for i in range(n)]; objs = []
    ang = lambda i, d: base[i % n] + TAU * (i // n) + .050 * noise.noise(Vector((d * 4.5, i % n * 7.3, seed * 3.1))) * min(1, d * 6)
    def cell(P, lift, tilt):
        """Осколок: сверху чуть меньше, чем снизу, — скошенный торец и даёт блестящую линию"""
        c = sum((Vector((*p, 0)) for p in P), Vector()) / len(P); area = abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2
        if area < 2e-5: return
        size = math.sqrt(area); H = .035; bm = bmesh.new(); s = min(R.choice((.0014, .0022, .0032, .0060)), size * .07)
        def ring(z, inset, jit): return [bm.verts.new(Vector((p[0], p[1], 0)) + (c - Vector((p[0], p[1], 0))).normalized() * (inset + jit * (.5 + .5 * noise.noise(Vector((p[0] * 19, p[1] * 19, seed + jit * 90))))) + Vector((0, 0, z))) for p in P]
        rows = [ring(-H, s * .2, 0), ring(-H * .45, s * .5, s * .9), ring(-.004, s * .6, s * 1.8), ring(0, s * 1.5, s * 2.2)]; m = len(P)
        for A_, B_ in zip(rows, rows[1:]):
            for i in range(m): bm.faces.new((A_[i], A_[(i + 1) % m], B_[(i + 1) % m], B_[i])).material_index = 1
        bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ax = Vector((R.uniform(-1, 1), R.uniform(-1, 1), 0)); bm.transform(Matrix.Translation(c + Vector((0, 0, lift))) @ Matrix.Rotation(tilt, 4, ax) @ Matrix.Translation(-c))
        me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); me.materials.append(FACE); me.materials.append(EDGE); o = bpy.data.objects.new('s', me); sc.collection.objects.link(o); objs.append(o)
    pol = lambda a, d: (math.cos(a) * d, math.sin(a) * d)
    for i in range(n):
        d = [0.0, R.uniform(.030, .05), R.uniform(.07, .10)]
        while d[-1] < 1.5: d.append(d[-1] * (R.uniform(1.25, 1.75) if d[-1] < .30 else R.uniform(1.7, 3.2)) + .015)
        sk = [R.uniform(-.11, .11) for _ in d]; half = R.random() < .35; hs = R.uniform(.35, .6); off = R.uniform(.35, .65)
        for j in range(len(d) - 1):
            a0, a1, b0, b1 = d[j] * (1 + sk[j]), d[j] * (1 - sk[j]), d[j + 1] * (1 + sk[j + 1]), d[j + 1] * (1 - sk[j + 1]); mid = (d[j] + d[j + 1]) / 2
            side = lambda I, u, v: [pol(ang(I, u + (v - u) * k / 6), u + (v - u) * k / 6) for k in range(7)]
            L, Q = side(i, a0, b0), side(i + 1, a1, b1); t = lambda k: math.exp(-mid * 2.6) * R.uniform(-k, k)
            if mid < .20 and R.random() < .20 and j: continue        # выбитый кусочек
            if half and mid > hs or mid < .16 and j:                  # сектор расколот ещё раз
                M = [((L[k][0] * (1 - off) + Q[k][0] * off) * (1 + .03 * noise.noise(Vector((k * .8, i, seed)))), (L[k][1] * (1 - off) + Q[k][1] * off) * (1 + .03 * noise.noise(Vector((k * .8, i + 9, seed))))) for k in range(7)]
                cell(L + M[::-1], t(.012), t(.42)); cell(M + Q[::-1], t(.012), t(.42))
            else: cell(L + Q[::-1], t(.012), t(.36))
    # Стеклянная крошка вокруг удара
    for _ in range(190):
        a, q = R.uniform(0, TAU), .015 + abs(R.gauss(0, .07)); x, y = pol(a, q); s = R.uniform(.004, .015); cell([(x + math.cos(b) * s * R.uniform(.5, 1.2), y + math.sin(b) * s * R.uniform(.5, 1.2)) for b in (0.3, 1.8, 3.1, 4.6)], R.uniform(.01, .03), R.uniform(-.9, .9))
    reach = [R.choice((R.uniform(.35, .6), R.uniform(.7, .99))) for _ in range(n)]; return objs, base, reach

srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - .055)
def shot(v):
    back.outputs[0].default_value = v; r.filepath = os.path.join(OUT, 'tmp.exr'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath, check_existing=False); im.colorspace_settings.name = 'Non-Color'; a = np.empty(W * W * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return srgb(np.clip(a.reshape(W, W, 4)[..., :3], 0, 1))
for v in range(N):
    objs, base, reach = plate(v * 17 + 5); K, Wt = shot(0.), shot(1.); [bpy.data.objects.remove(o) for o in objs]
    al = 1 - (Wt - K).mean(2); flat = float(np.median(al)); al = np.clip((al - flat) / (1 - flat), 0, 1); al = np.maximum(al, K.max(2)); y, x = np.mgrid[0:W, 0:W]; x, y = (x + .5) / W * 2 - 1, (y + .5) / W * 2 - 1; d = np.hypot(x, y); th = np.mod(np.arctan2(y, x), TAU)
    b = np.array(base) % TAU; k = np.argsort(b); far = np.interp(th, b[k], np.array(reach)[k], period=TAU); fade = np.clip((far - d) / (far * .55), 0, 1) ** .8; al2 = al * fade
    rgb = np.where(al[..., None] > 1e-3, K / np.maximum(al, 1e-3)[..., None], 0); img = np.dstack([np.clip(rgb, 0, 1), al2]).astype(np.float32); im = bpy.data.images.new('o', W, W, alpha=True); im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(img.ravel())
    im.file_format = 'WEBP'; im.filepath_raw = os.path.join(OUT, f'crack{v}.webp'); im.save(quality=84); print('СТЕКЛО', v, 'фон', round(flat, 3), 'средняя непрозрачность', round(float(al2.mean()), 3), os.path.getsize(im.filepath_raw) // 1024, 'КБ')
os.remove(os.path.join(OUT, 'tmp.exr'))
