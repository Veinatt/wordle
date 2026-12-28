"""blender -b --factory-startup -P render.py -- <папка мультика> <куда> [--frames 0,30 | --from a --to b] [--w 1280] [--spp 96]"""
import bpy, sys, os, json, time, argparse
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mats, post

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--frames'); ap.add_argument('--a', type=int, default=0); ap.add_argument('--b', type=int, default=10**6)
ap.add_argument('--w', type=int, default=1280); ap.add_argument('--spp', type=int, default=96); ap.add_argument('--ext', default='png'); ap.add_argument('--still', action='store_true'); ap.add_argument('--alpha', action='store_true')
o = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
film = json.load(open(f'{o.src}/film.json', encoding='utf8'))
F32 = np.fromfile(f'{o.src}/data.bin', np.float32)
U32 = F32.view(np.uint32)
os.makedirs(o.out, exist_ok=True)

for x in list(bpy.data.objects):
    bpy.data.objects.remove(x)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences
pr.compute_device_type = 'OPTIX'
pr.get_devices()
for d in pr.devices:
    d.use = d.type == 'OPTIX'
c = sc.cycles
c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = 'GPU', o.spp, True, .02
c.use_denoising, c.denoiser = True, 'OPTIX'
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 6, 2, 3, 64
c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 4, False, False
r = sc.render
r.use_persistent_data = True
r.resolution_x, r.resolution_y, r.resolution_percentage = o.w, int(round(o.w / film['aspect'] / 2)) * 2, 100
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = 'OPEN_EXR', 'RGBA' if o.alpha else 'RGB', '16'
r.film_transparent = o.alpha
sc.view_settings.view_transform = 'Standard'
r.use_motion_blur, r.motion_blur_shutter, r.motion_blur_position = not o.still, .5, 'START'
sc.frame_set(0)

sheet = bpy.data.images.load(f'{o.src}/sign.png')
sheet.colorspace_settings.name = 'Non-Color'
live = bpy.data.images.new('live', 192, 96)
MATS = {}


def mat(m, skin=False, glass=False):
    if (m, skin, glass) not in MATS:
        MATS[m, skin, glass] = mats.material(m, sheet, live, skin, glass)
    return MATS[m, skin, glass]


# Мир движка: y вверх. В Blender вверх смотрит z
CONV = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float)
def bl(p): return Vector((p[0], -p[2], p[1]))

MESH = {}
def raw(name):
    m = film['meshes'][name]
    return F32[m['v'][0]:sum(m['v'])].reshape(-1, 13), U32[m['i'][0]:sum(m['i'])].reshape(-1, 3).astype(np.int32)

def mesh(name, m=-1, tag='', skin=False):
    """Сетка с материалом m; -1 — материалы заданы в самих вершинах"""
    key = (name, m, tag)
    if key in MESH:
        return MESH[key]
    v, tri = raw(name)
    p = v[tri]                                   # выродившиеся треугольники полюсов убираем
    ok = np.linalg.norm(np.cross(p[:, 1, :3] - p[:, 0, :3], p[:, 2, :3] - p[:, 0, :3]), axis=1) > 1e-12
    tri = tri[ok]
    p = v[tri]                                   # обход треугольника должен совпадать с нормалью, иначе Cycles красит его чёрным
    back = np.einsum('ij,ij->i', np.cross(p[:, 1, :3] - p[:, 0, :3], p[:, 2, :3] - p[:, 0, :3]), p[:, :, 3:6].sum(1)) < 0
    tri[back] = tri[back][:, ::-1]
    me = bpy.data.meshes.new(f'{name}{m}{tag}')
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v[:, :3].ravel())
    me.loops.add(tri.size); me.loops.foreach_set('vertex_index', tri.ravel())
    me.polygons.add(len(tri)); me.polygons.foreach_set('loop_start', np.arange(0, tri.size, 3, dtype=np.int32))
    def put(n, kind, field, a):
        at = me.attributes.new(n, kind, 'POINT')
        at.data.foreach_set(field, np.ascontiguousarray(a, np.float32).ravel())
    put('Col', 'FLOAT_COLOR', 'color', np.c_[v[:, 6:9], np.ones(len(v))])
    put('ao', 'FLOAT', 'value', np.abs(v[:, 9]))
    put('rest', 'FLOAT_VECTOR', 'vector', v[:, :3])
    put('rn', 'FLOAT_VECTOR', 'vector', v[:, 3:6])
    put('tuv', 'FLOAT_VECTOR', 'vector', np.c_[v[:, 10:12], np.zeros(len(v))])
    if m == -2:                                  # лучи
        me.materials.append(MATS['beam'])
    elif m >= 0:
        me.materials.append(mat(m, skin, tag == 'glass'))
    else:
        ids = np.rint(v[tri[:, 0], 12]).astype(int)
        for i, q in enumerate(np.unique(ids)):
            me.materials.append(mat(int(q), skin, tag == 'glass'))
            ids[ids == q] = -1 - i
        me.polygons.foreach_set('material_index', (-1 - ids).astype(np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(tri), bool))
    me.update(calc_edges=True)
    if not skin:
        me.normals_split_custom_set_from_vertices(v[:, 3:6].tolist())
    MESH[key] = me
    return me

THIN = {'plane', 'card', 'hull', 'lamp', 'ray', 'truss'}   # как в движке: тени не бросают
POOL, USED = {}, {}
# Смаз: у каждого движущегося предмета два ключа — этот кадр и следующий
CURVES, MOVED = {}, {}
def pose(ob, A, B):
    A = Matrix((CONV @ A).tolist())
    still = o.still or B is None or np.abs(np.array(A) - CONV @ B).max() < 1e-4
    if not still:
        B = Matrix((CONV @ B).tolist())
        (la, qa, sa), (lb, qb, sb) = A.decompose(), B.decompose()
        size = max(abs(q) for q in sa) or 1
        err = max(np.abs(np.array(Matrix.LocRotScale(*q)) - np.array(m)).max() for q, m in (((la, qa, sa), A), ((lb, qb, sb), B)))
        still = err > .02 * size or (lb - la).length > 1.6
    ad = ob.animation_data
    if still:
        if MOVED.get(ob.name):
            ad.action_influence = 0
            for q in CURVES[ob.name]: q.mute = True
            MOVED[ob.name] = False
        ob.matrix_world = A
        return
    if qa.dot(qb) < 0: qb.negate()
    if ob.name not in CURVES:
        ob.rotation_mode = 'QUATERNION'
        act = bpy.data.actions.new(ob.name); ob.animation_data_create().action = act
        CURVES[ob.name] = [act.fcurve_ensure_for_datablock(ob, path, index=i) for path, n in (('location', 3), ('rotation_quaternion', 4), ('scale', 3)) for i in range(n)]
        for q in CURVES[ob.name]:
            q.keyframe_points.add(2); q.keyframe_points.foreach_set('interpolation', [1, 1])
        ad = ob.animation_data
    ad.action_influence = 1
    ob.matrix_world = A
    for q, a, b in zip(CURVES[ob.name], (*la, *qa, *sa), (*lb, *qb, *sb)):
        q.mute = False
        q.keyframe_points.foreach_set('co', (0, a, 1, b)); q.update()
    MOVED[ob.name] = True
def m44(d):
    M = np.eye(4); M[:3] = np.asarray(d[:12]).reshape(3, 4)
    return M
STARS = bpy.data.collections.new('stars')   # контровой свет достаётся всему, кроме стен и пола
def place(name, d, tag='', skin=False, m=None, nxt=None):
    m = int(round(d[15])) if m is None else m
    key = (name, max(m, -1) if m != -2 else -2, tag)
    lst, n = POOL.setdefault(key, []), USED.get(key, 0)
    if n == len(lst):
        ob = bpy.data.objects.new(name, mesh(name, key[1], tag, skin))
        sc.collection.objects.link(ob)
        if name not in THIN:
            STARS.objects.link(ob)
        else:
            ob.visible_shadow = False
        if name == 'hull' or m == -2:
            ob.visible_diffuse = False
        lst.append(ob)
    USED[key] = n + 1
    ob = lst[n]
    M = m44(d)
    pose(ob, M, None if nxt is None else m44(nxt))
    dim = .5 if name == 'hull' else 1            # стены и потолок темнее, чтобы не спорили с героями
    ob.color = (*[float(q) * dim for q in d[12:15]], 1)
    ob['x'] = [float(q) for q in d[16:20]]
    ob['s'] = [float(q) for q in np.linalg.norm(M[:3, :3], axis=0)]
    ob.hide_render = False
    ob.update_tag()
    return ob

def bend(name, tag, bones, m):
    v, _ = raw(name)
    me, B = MESH[name, max(int(round(m)), -1), tag], bones.reshape(8, 4, 4).transpose(0, 2, 1)
    s = np.clip(v[:, 10], 0, 6.999); i = s.astype(int); k = s - i; k = k * k * (3 - 2 * k)
    P = np.c_[v[:, :3], np.ones(len(v))]
    a, b = np.einsum('nij,nj->ni', B[i], P), np.einsum('nij,nj->ni', B[i + 1], P)
    me.vertices.foreach_set('co', (a + (b - a) * k[:, None])[:, :3].astype(np.float32).ravel())
    me.update()

# Кожа Рекса: тело, бёдра, голени и руки сплавляются в одну поверхность, стыки скругляются
SKIN, VOX = {}, .017
def skin_nodes():
    g = bpy.data.node_groups.new('skin', 'GeometryNodeTree')
    g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = g.nodes, g.links
    def node(k, **kw):
        q = N.new(k)
        for a, v in kw.items(): setattr(q, a, v)
        return q
    src, dst = node('NodeGroupInput'), node('NodeGroupOutput')
    sdf, fil, mean, out = node('GeometryNodeMeshToSDFGrid'), node('GeometryNodeSDFGridFillet'), node('GeometryNodeSDFGridMean'), node('GeometryNodeGridToMesh')
    sdf.inputs['Voxel Size'].default_value, sdf.inputs['Band Width'].default_value = VOX, 5
    fil.inputs['Iterations'].default_value, mean.inputs['Iterations'].default_value = 14, 1
    L.new(src.outputs[0], sdf.inputs['Mesh']); L.new(sdf.outputs[0], fil.inputs[0]); L.new(fil.outputs[0], mean.inputs[0]); L.new(mean.outputs[0], out.inputs[0])
    out.inputs['Threshold'].default_value = 0
    geo = out.outputs[0]
    for name, kind, sock in (('Col', 'FLOAT_COLOR', 'RGBA'), ('ao', 'FLOAT', 'VALUE'), ('rest', 'FLOAT_VECTOR', 'VECTOR'), ('tuv', 'FLOAT_VECTOR', 'VECTOR')):
        rd = node('GeometryNodeInputNamedAttribute', data_type=kind); rd.inputs[0].default_value = name
        sm = node('GeometryNodeSampleNearestSurface', data_type=kind)
        st = node('GeometryNodeStoreNamedAttribute', data_type=kind, domain='POINT'); st.inputs['Name'].default_value = name
        on = lambda c, i: next(q for q in c if q.name == i and q.enabled)
        L.new(src.outputs[0], sm.inputs['Mesh']); L.new(on(rd.outputs, 'Attribute'), on(sm.inputs, 'Value'))
        L.new(geo, st.inputs['Geometry']); L.new(on(sm.outputs, 'Value'), on(st.inputs, 'Value')); geo = st.outputs[0]
    sh, mt = node('GeometryNodeSetShadeSmooth'), node('GeometryNodeSetMaterial')
    mt.inputs['Material'].default_value = mat(2, True)
    L.new(geo, sh.inputs[0]); L.new(sh.outputs[0], mt.inputs[0]); L.new(mt.outputs[0], dst.inputs[0])
    return g

def rexes(fr):
    """Возвращает номера частей, которые ушли в сплавленную кожу"""
    skins = [(i, F32[at:at + ln], F32[bt:bt + bn]) for i, (n, at, ln, bt, bn) in enumerate(fr['skins']) if n == 'rexBody' and F32[at + 15] < 0]
    if not skins: return set()
    roots = []
    for i, d, _ in skins:
        M = np.eye(4); M[:3] = d[:12].reshape(3, 4); roots.append(M)
    inv, own, gone = [np.linalg.inv(M) for M in roots], {q[0]: [] for q in skins}, set()
    for n, at, ln in fr['crowd']:
        if n not in ('ham', 'limb'): continue
        for k, q in enumerate(F32[at:at + ln].reshape(-1, 20)):
            if int(round(q[15])) != (2 if n == 'limb' else -1): continue
            P = np.eye(4); P[:3] = q[:12].reshape(3, 4)
            loc = [I @ P for I in inv]; far = [np.linalg.norm(m[:3, 3] - [0, 1, 0]) for m in loc]; j = int(np.argmin(far))
            if far[j] < 1.6:
                own[skins[j][0]].append((n, loc[j], q)); gone.add((n, k))
    for (i, d, bones), M in zip(skins, roots):
        v, tri = raw('rexBody'); B = bones.reshape(8, 4, 4).transpose(0, 2, 1)
        s = np.clip(v[:, 10], 0, 6.999); si = s.astype(int); k = s - si; k = k * k * (3 - 2 * k)
        P = np.c_[v[:, :3], np.ones(len(v))]
        a, b_ = np.einsum('nij,nj->ni', B[si], P), np.einsum('nij,nj->ni', B[si + 1], P)
        co, col, ao, rest, tuv, tris, base = [(a + (b_ - a) * k[:, None])[:, :3]], [v[:, 6:9] * d[12:15]], [np.abs(v[:, 9])], [v[:, :3]], [v[:, 10:12]], [tri], len(v)
        for j, (n, m, q) in enumerate(own[i]):
            v, tri = raw(n); size = np.linalg.norm(m[:3, :3], axis=0)
            co.append(v[:, :3] @ m[:3, :3].T + m[:3, 3]); col.append(v[:, 6:9] * q[12:15]); ao.append(np.abs(v[:, 9]))
            rest.append(v[:, :3] * size + [3 + j, 0, 0]); tuv.append(np.tile([4.4, 0.], (len(v), 1))); tris.append(tri + base); base += len(v)
        co, tri = np.concatenate(co), np.concatenate(tris)
        nm = np.cross(co[tri[:, 1]] - co[tri[:, 0]], co[tri[:, 2]] - co[tri[:, 0]]); tri = tri[np.linalg.norm(nm, axis=1) > 1e-12]
        me = bpy.data.meshes.new('skin'); n = len(co)
        me.vertices.add(n); me.vertices.foreach_set('co', co.astype(np.float32).ravel())
        me.loops.add(tri.size); me.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel())
        me.polygons.add(len(tri)); me.polygons.foreach_set('loop_start', np.arange(0, tri.size, 3, dtype=np.int32))
        for nm, kind, field, arr in (('Col', 'FLOAT_COLOR', 'color', np.c_[np.concatenate(col), np.ones(n)]), ('ao', 'FLOAT', 'value', np.concatenate(ao)),
                                     ('rest', 'FLOAT_VECTOR', 'vector', np.concatenate(rest)), ('tuv', 'FLOAT_VECTOR', 'vector', np.c_[np.concatenate(tuv), np.zeros(n)])):
            me.attributes.new(nm, kind, 'POINT').data.foreach_set(field, np.ascontiguousarray(arr, np.float32).ravel())
        me.update(calc_edges=True)
        if i not in SKIN:
            ob = bpy.data.objects.new(f'skin{i}', me); sc.collection.objects.link(ob); STARS.objects.link(ob)
            md = ob.modifiers.new('skin', 'NODES')
            if 'tree' not in SKIN: SKIN['tree'] = skin_nodes()
            md.node_group = SKIN['tree']; ob.color = (1, 1, 1, 1); ob['s'], ob['x'] = [1., 1., 1.], [0., 0., 0., 0.]
            SKIN[i] = ob
        else:
            old = SKIN[i].data; SKIN[i].data = me; bpy.data.meshes.remove(old)
        SKIN[i].matrix_world = Matrix((CONV @ M).tolist()); SKIN[i].hide_render = False
    return gone

PUFF = {}
def puffs(fr, R, U, F):
    a = F32[fr['puffs'][0]:sum(fr['puffs'])].reshape(-1, 12)
    w = fr['world']
    sun = np.array(w['sun'], float); sun /= np.linalg.norm(sun)
    ps = [sun @ R, sun @ U, -(sun @ F)]
    amb = (np.array(w['up']) + np.array(w['dn'])) / 2 + (np.array(w.get('rimA', [0] * 3)) + np.array(w.get('rimB', [0] * 3))) * .125
    for kind in range(6):
        p = a[np.rint(a[:, 8]) == kind]
        if kind not in PUFF:
            if not len(p):
                continue
            ob = bpy.data.objects.new(f'puff{kind}', bpy.data.meshes.new('puff'))
            sc.collection.objects.link(ob)
            ob.visible_shadow = ob.visible_diffuse = False
            PUFF[kind] = (ob, mats.puff_material(kind))
        ob, mt = PUFF[kind]
        old = ob.data
        me = bpy.data.meshes.new('puff')
        n = len(p)
        if n:
            Q = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float)
            q = np.repeat(Q[None], n, 0)
            if kind in (2, 3):
                q[:, :, 0] *= p[:, 11:12]
            cs, sn = np.cos(p[:, 9:10]), np.sin(p[:, 9:10])
            qx, qy = q[:, :, 0] * cs - q[:, :, 1] * sn, q[:, :, 0] * sn + q[:, :, 1] * cs
            co = p[:, None, :3] + (qx[..., None] * R + qy[..., None] * U) * p[:, None, 3:4]
            co = np.stack([co[..., 0], -co[..., 2], co[..., 1]], -1)
            me.vertices.add(n * 4); me.vertices.foreach_set('co', co.astype(np.float32).ravel())
            me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4, dtype=np.int32))
            me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype=np.int32))
            def put(nm, k, field, arr):
                me.attributes.new(nm, k, 'POINT').data.foreach_set(field, np.ascontiguousarray(arr, np.float32).ravel())
            rep = lambda arr: np.repeat(arr, 4, 0)
            one = np.ones((n, 1))
            put('q', 'FLOAT_VECTOR', 'vector', np.c_[np.tile(Q, (n, 1)), np.zeros(n * 4)])
            put('pc', 'FLOAT_COLOR', 'color', rep(np.c_[p[:, 4:7], one]))
            put('pa', 'FLOAT', 'value', rep(p[:, 7]))
            put('pk', 'FLOAT_VECTOR', 'vector', rep(np.c_[p[:, 10], p[:, 11], one * fr['t']]))
            put('ps', 'FLOAT_VECTOR', 'vector', np.tile(ps, (n * 4, 1)))
            put('p1', 'FLOAT_COLOR', 'color', np.tile([*w['sunC'], 1], (n * 4, 1)))
            put('p2', 'FLOAT_COLOR', 'color', np.tile([*amb, 1], (n * 4, 1)))
            me.materials.append(mt)
            me.update(calc_edges=True)
        ob.data = me
        ob.hide_render = not n
        bpy.data.meshes.remove(old)

# Камера и свет
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit, cam.data.sensor_height, cam.data.sensor_width = 'VERTICAL', 24, 24
cam.data.dof.use_dof = True
def sunlight(name, angle):
    ob = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN'))
    ob.data.angle = angle
    sc.collection.objects.link(ob)
    return ob
SUN, RA, RB = sunlight('sun', .07), sunlight('rimA', .3), sunlight('rimB', .3)
for q in (RA, RB):
    q.light_linking.receiver_collection = STARS
PT = []
for i in range(6):
    ob = bpy.data.objects.new(f'pt{i}', bpy.data.lights.new(f'pt{i}', 'POINT'))
    ob.data.shadow_soft_size = .15; ob.visible_glossy = False      # иначе в мокрой дорожке лампа видна шаром
    sc.collection.objects.link(ob); PT.append(ob)
def aim(ob, to_light, rgb, k):
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = bl(to_light).to_track_quat('Z', 'Y')
    top = max(max(rgb), 1e-6)
    ob.data.color, ob.data.energy = [q / top for q in rgb], top * k

# Небо: в кадре и отражениях — небо мультика, а рассеянный свет — ровный, сверху и снизу
wd = bpy.data.worlds.new('w'); sc.world = wd
wd.use_nodes = True
wt = wd.node_tree; wt.nodes.clear()
b = mats.B(wt); SK = {}
def val(n, vec=True):
    q = b.node('ShaderNodeCombineXYZ' if vec else 'ShaderNodeValue'); SK[n] = q
    return mats.S(b, q.outputs[0], vec)
def setv(n, v):
    if n in ('clouds', 'stars', 'disk', 'bands'):
        SK[n].outputs[0].default_value = v
    else:
        for i in range(3): SK[n].inputs[i].default_value = v[i]
g = mats.S(b, b.node('ShaderNodeTexCoord').outputs['Generated'], True)
d = b.vec(g.x, g.z, g.y * -1.); h = d.y
top, mid, low, land, scol, sdir = val('top'), val('mid'), val('low'), val('land'), val('sunk'), val('sdir')
clouds, stars, disk, bands = [val(q, False) for q in ('clouds', 'stars', 'disk', 'bands')]
sky = b.mix(b.mix(b.mix(low, mid, b.smooth(0., .22, h)), top, b.smooth(.12, .75, h)), b.mix(low, land, b.smooth(0., .10, h * -1.)), b.step(h, 0.))
an = b.f('ARCCOSINE', b.max(b.min(b.dot(d, sdir), 1.), -1.))
sky = sky + scol * ((b.f('EXPONENT', an * -4.5) * .22 + b.f('EXPONENT', an * -16.) * .35) * b.smooth(-.12, .05, h))
q = d * 110.; sr = b.cell(b.floor(q))
sky = sky + b.wide(b.smooth(.20, 0., b.length(b.fract(q) - .5)) * b.step(.955, sr) * stars * 3. * b.smooth(-.02, .12, h)) * (1., .94, .88)
yy = (d.y - sdir.y) / b.max(disk, .001)
stripe = b.mix(1., b.smooth(-.02, .06, b.sin((yy + .1) * 22.) + .55 + yy * 2.2), b.step(.5, bands))
sky = b.mix(sky, scol * (2.4 + yy * .7), b.step(an, disk) * stripe)
hd = b.vec(d.x, 0., d.z); hd = b.norm(hd)
q = b.vec(hd.x * 3.4, h * 7.5, hd.z * 3.4) + 20.
bs = b.fbm(q * (1.1, 1.7, 1.1)) * .55
ca, cb = b.fbm(q * (1.6, 2.6, 1.6)) + bs, b.fbm(q * (1.6, 2.6, 1.6) + (0., .36, 0.)) + bs
cl = b.clamp((ca - (1.04 - clouds * .3)) / .16) * b.smooth(-.02, .08, h) * .95 * b.step(0., clouds)
sky = b.mix(sky, b.mix((mid + low) * .4, scol * .55 + low * .7, b.clamp(.55 + (ca - cb) * 3.2)), cl)
amb = b.mix(val('dn'), val('up'), h * .5 + .5)
lp = b.node('ShaderNodeLightPath')
bg = b.node('ShaderNodeBackground')
b.put(bg.inputs[0], b.mix(b.max(sky, 0.), amb, mats.S(b, lp.outputs['Is Diffuse Ray'])))
wt.links.new(bg.outputs[0], b.node('ShaderNodeOutputWorld').inputs[0])
MATS['beam'] = mats.beam_material()

unit = lambda v: v / (np.linalg.norm(v) or 1)
pick = [int(q) for q in o.frames.split(',')] if o.frames else None
t0 = time.time(); done = 0
def camera(k):
    e, tg = np.array(k['e'], float), np.array(k['t'], float)
    F = unit(tg - e); R0 = unit(np.cross(F, [0, 0, -1] if abs(F[1]) > .999 else [0, 1, 0])); U0 = np.cross(R0, F)
    cs, sn = np.cos(k['r']), np.sin(k['r'])
    R, U = R0 * cs + U0 * sn, U0 * cs - R0 * sn
    M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = R, U, -F, e
    return M, R, U, F
ORDER = {q['f']: q for q in film['frames']}
for fr in film['frames']:
    f = fr['f']; name = f'{o.out}/{f:04d}.{o.ext}'
    if (pick is not None and f not in pick) or f < o.a or f >= o.b or (pick is None and os.path.exists(name)):
        continue
    USED.clear()
    after = ORDER.get(f + 1)                     # через склейку не смазываем
    if after and any(fr['t'] < q <= after['t'] for q in film['cuts']): after = None
    later = {(p, n): F32[at:at + ln].reshape(-1, 20) for p in ('crowd', 'floors') for n, at, ln in after[p]} if after else {}
    for i, ob in SKIN.items():
        if i != 'tree': ob.hide_render = True
    gone = rexes(fr)
    for part in ('crowd', 'floors'):
        for n, at, ln in fr[part]:
            nx = later.get((part, n))
            if nx is not None and len(nx) * 20 != ln: nx = None
            for j, q in enumerate(F32[at:at + ln].reshape(-1, 20)):
                if part == 'floors' or (n, j) not in gone: place(n, q, nxt=None if nx is None else nx[j])
    for i, (n, at, ln, bt, bn) in enumerate(fr['skins']):
        if n == 'rexBody' and F32[at + 15] < 0: continue
        place(n, F32[at:at + ln], f'#{i}', True); bend(n, f'#{i}', F32[bt:bt + bn], F32[at + 15])
    for n, at, ln in fr['panes']:
        place(n, F32[at:at + ln], 'glass').visible_shadow = False
    for n, at, ln in fr['beams']:
        place(n, F32[at:at + ln], m=-2)
    for key, lst in POOL.items():
        for ob in lst[USED.get(key, 0):]:
            ob.hide_render = True
    # Камера
    k = fr['cam']; M, R, U, F = camera(k)
    pose(cam, M, camera(after['cam'])[0] if after else None)
    cam.data.lens = 12 / k['z']
    cam.data.clip_start, cam.data.clip_end = .05, 1000
    fd, fs = fr.get('focus') or [6, 0]
    cam.data.dof.focus_distance = fd
    cam.data.dof.aperture_fstop = max(.05, cam.data.lens / 1000 / max(1e-5, fs * fd * k['z'] * .030)) if fs else 64
    # Свет
    w = fr['world']; sun = unit(np.array(w['sun'], float))
    aim(SUN, sun, w['sunC'], np.pi)
    flat = unit(np.array([F[0], 0, F[2]]) + 1e-9)
    side = np.cross(flat, [0, 1, 0])
    aim(RA, flat * .8 - side + np.array([0, .45, 0]), w.get('rimA', [0] * 3), 2.2)
    aim(RB, flat * .8 + side + np.array([0, .45, 0]), w.get('rimB', [0] * 3), 2.2)
    for i, ob in enumerate(PT):
        l = fr['lights'][i] if i < len(fr['lights']) else None
        ob.hide_render = l is None or max(l[3:6]) < 1e-4
        if l:
            ob.location = bl(l)
            top_ = max(max(l[3:6]), 1e-6)
            ob.data.color, ob.data.energy = [q / top_ for q in l[3:6]], top_ * 1.38 * l[6] ** 2
    s = w.get('sky', {})
    for n in ('top', 'mid', 'low', 'land'): setv(n, s.get(n, [0] * 3))
    setv('sunk', s.get('sun', [0] * 3)); setv('sdir', sun); setv('up', w['up']); setv('dn', w['dn'])
    for n in ('clouds', 'stars', 'disk', 'bands'): setv(n, s.get(n, 0) or 0)
    puffs(fr, R, U, F)
    fg = w.get('fog', [0, 0, 0, 0])
    for em, den in mats.fog_nodes:
        em.inputs[0].default_value = (*fg[:3], 1); den.outputs[0].default_value = fg[3]
    for t in mats.clock: t.outputs[0].default_value = fr['t']
    lv = f'{o.src}/live{f:04d}.png'
    if os.path.exists(lv) and mats.live_nodes:
        im = bpy.data.images.load(lv); im.colorspace_settings.name = 'Non-Color'
        for n in mats.live_nodes: n.image = im
    c.seed = f
    r.filepath = f'{o.out}/{f:04d}.exr'
    bpy.ops.render.render(write_still=True)
    (post.icon if o.alpha else post.develop)(r.filepath, name, fr, film)
    os.remove(r.filepath)
    done += 1
    print(f'КАДР {f} готов, всего {time.time() - t0:.1f} с', flush=True)
