"""Модели для эффектов поверх игры: строит их в Blender, запекает мягкую тень в вершины и пишет в формат движка.
   blender -b --factory-startup -P models.py -- <папка> [имена через запятую]
   Координаты движка: y вверх, z к зрителю. Формат файла описан в fun/film/baked.js"""
import bpy, bmesh, math, random, struct, sys, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
args = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = args[0], args[1].split(',') if len(args) > 1 else None
GLOSS, METAL, GLOW, MATTE, CLOTH, LEATHER, SCALES = 3, 4, 5, 0, 8, 17, 2
TAU, sin, cos = math.tau, math.sin, math.cos
def lin(h): return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3294 for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255))

class Kit:
    """Копит детали одной модели; у каждой свой материал и цвет"""
    def __init__(s, seed=1): s.parts = []; s.r = random.Random(seed)
    def add(s, bm, mat, col, m=None, smooth=35):
        if m: bm.transform(m)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if bm.faces else None
        me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = smooth > 0
        if 0 < smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
        s.parts.append((me, mat, col)); return me
    def lathe(s, pr, n, mat, col, m=None, smooth=35, edit=None):
        bm = bmesh.new(); rings = [[bm.verts.new((r * sin(i / n * TAU), y, r * cos(i / n * TAU))) for i in range(n)] if r > 1e-6 else [bm.verts.new((0, y, 0))] for r, y in pr]
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                q = [a[i % len(a)], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i % len(b)]]; u = []
                [u.append(v) for v in q if v not in u]
                if len(u) > 2: bm.faces.new(u)
        if edit: edit(bm)
        return s.add(bm, mat, col, m, smooth)
    def ball(s, p, r, mat, col, seg=16, m=None):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=1)
        r = (r, r, r) if isinstance(r, (int, float)) else r
        bm.transform(Matrix.Translation(p) @ Matrix.Diagonal((*r, 1)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')); return s.add(bm, mat, col, m, 180)
    def box(s, p, d, mat, col, bev=.02, m=None, cuts=0, edit=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Translation(p) @ Matrix.Diagonal((*d, 1)))
        if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        if edit: edit(bm)
        if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .8], offset=bev, segments=2, profile=.6, affect='EDGES')
        return s.add(bm, mat, col, m, 40)
    def tube(s, pts, rad, mat, col, n=10, m=None, flat=None):
        """Трубка по точкам; flat — (ширина, толщина) для ленты"""
        bm = bmesh.new(); P = [Vector(p) for p in pts]; prev = None; up = Vector((0, 0, 1))
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = (up - t * up.dot(t)); a = a.normalized() if a.length > .01 else Vector((1, 0, 0)); b = t.cross(a); up = a
            k = rad(i / (len(P) - 1)) if callable(rad) else rad; wa, wb = (flat[0] * k, flat[1] * k) if flat else (k, k)
            ring = [bm.verts.new(p + a * cos(j / n * TAU) * wa + b * sin(j / n * TAU) * wb) for j in range(n)]
            if prev: [bm.faces.new((prev[j], prev[(j + 1) % n], ring[(j + 1) % n], ring[j])) for j in range(n)]
            else: bm.faces.new(ring[::-1])
            prev = ring
        bm.faces.new(prev); return s.add(bm, mat, col, m, 50)

def polar(r, a, y): return (sin(a) * r, y, cos(a) * r)

# ---- Тарелка: обшивка из панелей, заклёпки, сопло ----
def ufo(k):
    A, B, D, GOLD = lin(0x5a6fe0), lin(0x3c49b0), lin(0x262b5e), lin(0xf7a81e)
    def panels(sel):
        def f(bm):
            fs = [q for q in bm.faces if sel(math.hypot(q.calc_center_median().x, q.calc_center_median().z))]
            r = bmesh.ops.inset_individual(bm, faces=fs, thickness=.012, depth=0, use_even_offset=True)
            bmesh.ops.inset_individual(bm, faces=fs, thickness=.012, depth=.022, use_even_offset=True)
        return f
    for off, c in ((0, A), (1, B)):                        # панели двух тонов через одну
        def edit(bm, off=off):
            kill = [q for q in bm.faces if (int((math.atan2(q.calc_center_median().x, q.calc_center_median().z) % TAU) / (TAU / 20)) + int(math.hypot(q.calc_center_median().x, q.calc_center_median().z) > 1.36)) % 2 != off]
            bmesh.ops.delete(bm, geom=kill, context='FACES'); panels(lambda r: True)(bm)
            bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .2], cuts=2, use_grid_fill=True)
        k.lathe([(1.90, .14), (1.36, .285), (.88, .385)], 20, GLOSS, c, smooth=30, edit=edit)
    k.lathe([(1.93, .10), (1.36, .25), (.80, .36)], 60, MATTE, D)          # щели между панелями
    k.lathe([(1.88, .15), (1.98, .145), (2.08, .10), (2.12, .04), (2.08, -.02), (1.98, -.065), (1.86, -.06)], 72, GLOSS, GOLD, smooth=180)
    for i in range(20): k.ball(polar(1.93, (i + .5) / 20 * TAU, .150), (.032, .022, .032), METAL, (.75, .74, .7), 8)
    k.lathe([(1.90, -.05), (1.62, -.10), (1.60, -.13), (1.30, -.18), (1.28, -.22), (.98, -.27), (.96, -.24)], 60, GLOSS, B)
    for i in range(30):                                       # рёбра снизу
        a = i / 30 * TAU; k.box((0, 0, 0), (.035, .05, .62), GLOSS, D, .008, Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, -.175, 1.42)) @ Matrix.Rotation(-.24, 4, 'X'))
    k.lathe([(.98, -.24), (.94, -.36), (.80, -.43), (.72, -.43), (.70, -.36), (.0, -.34)], 48, METAL, (.36, .37, .42))
    k.lathe([(.0, -.352), (.68, -.352)], 32, GLOW, (1.0, 3.0, 1.7))
    k.lathe([(.98, -.255), (1.03, -.29), (.98, -.325)], 48, GLOW, (1.0, 3.0, 1.7), smooth=180)
    k.lathe([(.80, .36), (.80, .43), (.86, .47), (.93, .44), (.94, .36)], 56, GLOSS, GOLD, smooth=50)
    k.lathe([(0, .30), (.82, .36)], 32, MATTE, D)
    for i in range(3):                                        # плавники видно, когда тарелка крутится
        a = i / 3 * TAU + .5; pts = [(0, .20, .98), (0, .62, 1.62), (0, .60, 1.86), (0, .13, 1.88)]
        bm = bmesh.new(); L = [bm.verts.new((-.035, y, z)) for _, y, z in pts]; R = [bm.verts.new((.035, y, z)) for _, y, z in pts]
        bm.faces.new(L); bm.faces.new(R[::-1]); [bm.faces.new((L[j], R[j], R[(j + 1) % 4], L[(j + 1) % 4])) for j in range(4)]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.022, segments=2, affect='EDGES'); k.add(bm, GLOSS, lin(0xe8483c), Matrix.Rotation(a, 4, 'Y'), 40)
        k.ball(polar(1.74, a, .66), .05, GLOW, (3, 1.1, .3), 10)
    a = 2.0; k.tube([polar(1.15, a, .30), polar(1.15, a, .52)], .03, METAL, (.7, .7, .72)); M = Matrix.Translation(polar(1.15, a, .60)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(.7, 4, 'X')
    k.lathe([(0, -.05), (.12, -.03), (.21, .05), (.20, .06), (.11, .0), (0, -.02)], 24, GLOSS, (.76, .75, .72), M, 60); k.tube([(0, 0, 0), (0, .16, 0)], .012, METAL, (.7, .7, .7), 6, M); k.ball((0, .17, 0), .03, GLOW, (3, .5, .3), 8, M)

# ---- Пилот: большая голова, скафандр ----
def pilot(k):
    G, G2, SUIT = lin(0x7ed957), lin(0x5cb83c), lin(0xf07a2a)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
    for v in bm.verts:
        x, y, z = v.co; t = max(0, -y); w = 1 - .52 * t ** 1.4
        v.co = Vector((x * .40 * w, y * (.36 if y > 0 else .44), z * .34 * (1 - .40 * t)))
        for s in (1, -1): v.co.z -= .05 * math.exp(-(((v.co.x - s * .165) / .11) ** 2 + ((v.co.y - .0) / .13) ** 2)) * (z > 0)
        v.co.z += .02 * math.exp(-((v.co.x / .025) ** 2 + ((v.co.y + .13) / .03) ** 2)) * (z > 0)
    k.add(bm, GLOSS, G, Matrix.Translation((0, .86, 0)), 180)
    for s in (1, -1):
        M = Matrix.Translation((s * .165, .865, .245)) @ Matrix.Rotation(s * .42, 4, 'Y') @ Matrix.Rotation(-s * .38, 4, 'Z')
        k.ball((0, 0, 0), (.115, .155, .075), GLOSS, (.008, .008, .014), 20, M); k.ball((-.03, .06, .066), (.026, .034, .012), GLOW, (1.6, 1.6, 1.6), 10, M)
        k.tube([(s * .13, 1.16, 0), (s * .17, 1.30, .01), (s * .25, 1.42, .03)], lambda u: .022 - u * .006, GLOSS, G2, 8); k.ball((s * .255, 1.45, .03), .052, GLOW, (3.2, 2.4, .5), 12)
        k.tube([(s * .24, .36, .02), (s * .37, .24, .10), (s * .30, .14, .30)], .065, CLOTH, SUIT, 10); k.ball((s * .29, .14, .33), .078, GLOSS, G, 12)
    k.tube([(-.085, .585, .172), (-.03, .568, .196), (.04, .570, .196), (.085, .592, .172)], .011, GLOSS, lin(0x23501c), 6)
    k.lathe([(0, .0), (.27, .0), (.31, .10), (.27, .30), (.17, .40), (.0, .42)], 28, CLOTH, SUIT, smooth=180)
    k.lathe([(.15, .37), (.23, .39), (.25, .44), (.20, .48), (.13, .47)], 28, GLOSS, (.76, .75, .72), smooth=180)
    k.box((0, .22, .27), (.17, .12, .05), GLOSS, lin(0x262b5e), .012); k.ball((-.035, .225, .30), .022, GLOW, (3, .4, .3), 8); k.ball((.035, .225, .30), .022, GLOW, (.6, 3, 1), 8)

# ---- Лёд ----
def cut(k, d, n, lo, hi, seed):
    """Глыба: от ящика скалывают углы и рёбра случайными плоскостями"""
    r = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for _ in range(n):
        v = Vector([r.choice((-1, 1)) * (1 if r.random() < .72 else 0) + r.uniform(-.28, .28) for _ in range(3)])
        if sum(abs(c) > .5 for c in v) < 2: continue
        v.normalize(); far = max(q.co.dot(v) for q in bm.verts); geo = bm.verts[:] + bm.edges[:] + bm.faces[:]
        res = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=v * (far - r.uniform(lo, hi)), plane_no=v, clear_outer=True)
        es = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
        if es: bmesh.ops.edgeloop_fill(bm, edges=es)
    bm.transform(Matrix.Diagonal((d[0] / 2, d[1] / 2, d[2] / 2, 1))); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.004)
    return bm
def iceBlock(k): k.add(cut(k, (1.75, 2.95, 1.95), 60, .03, .13, 5), GLOSS, (1, 1, 1), None, 0)
def iceCracks(k):
    r = k.r
    for _ in range(11):                                       # трещины — ломаные тонкие лепестки внутри
        p = Vector((r.uniform(-.7, .7), r.uniform(-1.2, 1.2), r.uniform(.2, .75))); a = r.uniform(0, TAU); L = []; w = r.uniform(.05, .14)
        for i in range(6):
            a += r.uniform(-.7, .7); q = p + Vector((cos(a), sin(a), r.uniform(-.25, .25))) * r.uniform(.10, .22); L.append(p); p = q
        bm = bmesh.new(); V = [(bm.verts.new(q), bm.verts.new(q + Vector((r.uniform(-.05, .05), r.uniform(-.05, .05), -w * (1 - abs(i - 2.5) / 3.2))))) for i, q in enumerate(L)]
        [bm.faces.new((a0, a1, b1, b0)) for (a0, b0), (a1, b1) in zip(V, V[1:])]; k.add(bm, MATTE, (1, 1, 1), None, 0)
    for _ in range(26): k.ball((r.uniform(-.7, .7), r.uniform(-1.2, 1.2), r.uniform(-.3, .8)), r.uniform(.012, .035), GLOSS, (1, 1, 1), 8)
def iceCap(k):
    """Шапка снега, с края свисают сосульки"""
    r = k.r; mb = bpy.data.metaballs.new('snow'); mb.resolution = .07; mb.threshold = .35; ob = bpy.data.objects.new('snow', mb); bpy.context.collection.objects.link(ob)
    for i in range(34):
        e = mb.elements.new(); u, v = r.uniform(-1, 1), r.uniform(-1, 1); e.type = 'ELLIPSOID'; e.co = (u * .74, r.uniform(-.02, .06) + .07 * (1 - u * u), v * .84); e.radius = 1; e.size_x, e.size_y, e.size_z = r.uniform(.26, .40), r.uniform(.15, .24), r.uniform(.26, .40)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(ob)
    for v in bm.verts: v.co += v.normal * .018 * noise.noise(v.co * 7)
    k.add(bm, CLOTH, (.86, .90, .96), None, 180)
    side = [(x, .86, 0) for x in [-.80 + i * .125 for i in range(14)]] + [(-.80, .7 - i * .15, 1) for i in range(11)] + [(.80, .7 - i * .15, 1) for i in range(11)]
    for x, z, _ in side:
        if r.random() < .16: continue
        L = r.uniform(.12, .30) * (1.9 if r.random() < .28 else 1); w = .030 + L * .085; bend = r.uniform(-.02, .02); n = 9
        k.lathe([(w * (1 - i / n) ** .8 * (1 + .16 * sin(i * 2.3 + x * 9)), -.02 - L * i / n) for i in range(n)] + [(0, -.02 - L)], 10, GLOSS, (.66, .86, 1), Matrix.Translation((x + r.uniform(-.03, .03), .0, z + r.uniform(-.04, .02))), 180)
def shard(seed):
    def f(k): k.add(cut(k, (1.0, .72, .5), 46, .12, .62, seed), GLOSS, (1, 1, 1), None, 0)
    return f

# ---- Подарок ----
RED, RED2, YEL = lin(0xd8262c), lin(0xf2545a), lin(0xf9bd22)
def dots(k, W, y0, y1, r=.048):
    for f in range(4):
        M = Matrix.Rotation(f * math.pi / 2, 4, 'Y')
        for i in range(4):
            for j in range(4):
                x, y = (i - 1.5) * W * .25 + (.0 if j % 2 else .0), y0 + (y1 - y0) * (j + .5) / 4
                if abs(x) < .16: continue
                k.ball((x, y, W / 2), (r, r, .008), GLOSS, (.80, .78, .72), 10, M)
def giftBox(k):
    W, H, T = 1.0, .80, .05
    for f in range(4):                                        # стенки: внутри пусто, оттуда лезет пружина
        M = Matrix.Rotation(f * math.pi / 2, 4, 'Y'); k.box((0, H / 2, W / 2 - T / 2), (W - .012, H, T), GLOSS, RED, .014, M, 5)
        k.box((0, H / 2, W / 2 + .006), (.21, H + .004, .022), GLOSS, YEL, .008, M, 5)
        for s in (1, -1): k.box((s * .097, H / 2, W / 2 + .014), (.014, H, .016), GLOSS, lin(0xffe08a), .004, M, 5)
    k.box((0, .03, 0), (W - .04, .06, W - .04), GLOSS, RED, 0, None, 5); dots(k, W, .03, H - .02)
def giftLid(k):
    W = 1.14
    k.box((0, 0, 0), (W, .22, W), GLOSS, RED2, .03, None, 5)
    for a in (0, math.pi / 2): k.box((0, .004, 0), (.23, .235, W + .02), GLOSS, YEL, .012, Matrix.Rotation(a, 4, 'Y'), 5)
    for i in range(6):                                        # бант: шесть петель веером
        a = i / 6 * TAU + .3; R, H = (.40, .26) if i % 2 else (.34, .36); P = [(0, .13 + sin(u * math.pi) ** .8 * H * (.55 + .45 * u), R * math.sin(u * math.pi * .98) ** .9 * (1.15 - u * .35)) for u in [j / 18 for j in range(19)]]
        k.tube(P, 1, GLOSS, YEL, 12, Matrix.Rotation(a, 4, 'Y'), (.105, .014))
    for a in (.75, 2.2, 3.9): k.tube([(0, .14, .05), (0, .20, .25), (0, .155, .42), (0, .16, .56), (0, .02, .66)], 1, GLOSS, YEL, 12, Matrix.Rotation(a, 4, 'Y'), (.07, .011))
    k.ball((0, .24, 0), (.10, .09, .10), GLOSS, YEL, 20)

# ---- Лапа для «Топота», в десять раз крупнее, чем в движке ----
def bigFoot(k):
    TOES = [(-.62, 1.0), (0, 1.18), (.62, 1.0)]; G, G2, SOLE, TOP = lin(0x46a34f), lin(0x1f6a37), lin(0xe9cf8a), lin(0x6cc25c)
    mb = bpy.data.metaballs.new('foot'); mb.resolution = .098; mb.threshold = .5; ob = bpy.data.objects.new('foot', mb); bpy.context.collection.objects.link(ob)
    def e(x, y, z, r, sy=1): q = mb.elements.new(); q.type = 'ELLIPSOID'; q.co = (x, y, z); q.radius = 1; q.size_x, q.size_y, q.size_z = r * 1.55, r * 1.55 * sy, r * 1.55; q.stiffness = 2
    for i in range(9): u = i / 8; e(0, 1.1 + u * 5.6, -.55 - u * .35, 1.02 + .55 * u ** 1.6)
    e(0, .62, -.75, 1.0, .75); e(0, .85, .1, 1.12, .85); e(-.55, .6, .45, .8, .75); e(.55, .6, .45, .8, .75)
    tips = []
    for a, L in TOES:
        for i in range(7):
            u = i / 6; d = .5 + u * 1.75 * L; e(sin(a) * d * 1.05, .52 + .14 * sin(u * 9.4) * (1 - u * .3), cos(a) * d, .60 + .10 * sin(u * 9.4 + .4) - u * .06, .84)
        tips.append((sin(a) * (2.62 * L) * 1.03, cos(a) * (2.62 * L), a))
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(ob)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 1, 0), clear_inner=True)
    bm.normal_update()
    for v in bm.verts:
        x, y, z = v.co; n = v.normal; up = max(0, n.y); toe = math.hypot(x, z); top = max(0, min(1, (toe - 1.0) * 1.2)) * up
        cell = noise.voronoi(v.co * 3.4)[0]; scale = min(1, (cell[1] - cell[0]) * 3.2)
        w = math.exp(-((y - 1.75) / .42) ** 2) * sin(y * 17) * .035                    # складки над стопой
        shield = -abs(sin(toe * 5.2)) ** 8 * .075 * top                                    # щитки на пальцах
        v.co += n * ((scale - 1) * .045 * (1 - top) + w + shield)
        if v.co.y < .02: v.co.y = 0
    def paint(p, n):
        toe = math.hypot(p.x, p.z); up = max(0, n.y); band = max(0, min(1, sin(p.y * 2.1 + noise.noise(p * .9) * 1.6) * 3 - 1.6)) * (p.y > 1.9) * (1 if n.z < .55 else max(0, 1 - (n.z - .55) * 5))
        c = Vector(G).lerp(Vector(G2), band * .85); c = c.lerp(Vector(TOP), max(0, min(1, (toe - 1) * 1.1)) * up * .75); front = max(0, min(1, (.62 - abs(p.x) + noise.noise(p * 2) * .12) * 5)) * (n.z > .2) * (p.y > 1.4) * min(1, max(0, (p.y - 1.4) * 1.5))
        c = c.lerp(Vector(SOLE), front * (.82 if abs(sin(p.y * 4.6)) > .16 else .45)); return c.lerp(Vector(SOLE) * .8, max(0, -n.y) * .9)
    hit, nrm = BVHTree.FromBMesh(bm).ray_cast(Vector((.72, 3.75, 6)), Vector((0, 0, -1)))[:2]
    k.add(bm, SCALES, paint, None, 180)
    for x, z, a in tips:                                      # когти с наплывом кожи у основания
        M = Matrix.Translation((x * .90, .44, z * .90)) @ Matrix.Rotation(a, 4, 'Y'); n = 14
        P = [(0, .16 + .16 * sin(u * 2.6) - .50 * u ** 2.2, u * 1.02) for u in [i / n for i in range(n + 1)]]
        k.tube(P, lambda u: .37 * (1 - u ** 2.1) ** .62 + .012, GLOSS, lambda p, n: tuple(Vector(lin(0xd9c69a)).lerp(Vector(lin(0x6e4c2c)), max(0, 1 - p.y * 0 - math.hypot(p.x / 2.9, p.z / 2.9) * 1.0) * .8)), 20, M)
        k.lathe([(.36, -.10), (.45, -.02), (.44, .08), (.37, .10)], 24, SCALES, G2, M @ Matrix.Translation((0, .17, .04)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 180)
    M = Matrix.Translation(hit + nrm * .03) @ nrm.to_track_quat('Y', 'Z').to_matrix().to_4x4()      # пластырь
    for r in (.7, -.7): k.box((0, 0, 0), (.30, .07, 1.15), CLOTH, lin(0xf08a94), .02, M @ Matrix.Rotation(r, 4, 'Y'), 4)
    k.box((0, .012, 0), (.31, .08, .31), CLOTH, (.70, .66, .58), .02, M)
    R = 1.36                                                     # цепочка на щиколотке, как на шее
    for i in range(30):
        a = i / 30 * TAU; k.lathe([(.12 + .045 * cos(t / 8 * TAU), .045 * sin(t / 8 * TAU)) for t in range(9)], 12, METAL, lin(0xf2b632), Matrix.Translation((sin(a) * R, 2.45 - .32 * cos(a), cos(a) * R - .62)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(math.pi / 2 if i % 2 else .3, 4, 'Z') @ Matrix.Diagonal((1.35, 1, .9, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 180)

MODELS = dict(bigFoot=bigFoot, ufo=ufo, pilot=pilot, iceBlock=iceBlock, iceCracks=iceCracks, iceCap=iceCap, shard1=shard(3), shard2=shard(11), shard3=shard(29), giftBox=giftBox, giftLid=giftLid)

def bake(name, k):
    """Тень по вершинам: лучи по полусфере, чем больше их упёрлось рядом, тем темнее"""
    pos, tri, off = [], [], 0
    for me, _, _ in k.parts:
        me.calc_loop_triangles(); pos += [v.co.copy() for v in me.vertices]; tri += [tuple(off + i for i in t.vertices) for t in me.loop_triangles]; off += len(me.vertices)
    tree = BVHTree.FromPolygons(pos, tri); size = max(max(p[i] for p in pos) - min(p[i] for p in pos) for i in range(3)); reach = size * .22; N = 96
    dirs = [Vector((math.sqrt(u) * cos(a), math.sqrt(u) * sin(a), math.sqrt(1 - u))) for u, a in (((i + .5) / N, i * 2.39996) for i in range(N))]
    V, I, seen, shade = [], [], {}, {}
    for me, mat, col in k.parts:
        nr = me.corner_normals
        for t in me.loop_triangles:
            for l, vi in zip(t.loops, t.vertices):
                p, n = me.vertices[vi].co, nr[l].vector.normalized(); c = tuple(col(p, n)) if callable(col) else col; key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 2), round(n.y, 2), round(n.z, 2), mat, col if not callable(col) else 0)
                if key not in seen:
                    ao = 1
                    if mat != GLOW and not name.startswith(('ice', 'shard')) or name == 'iceCap':
                        q = n.to_track_quat('Z', 'Y'); s = 0
                        for d in dirs:
                            h = tree.ray_cast(p + n * size * .0025, q @ d, reach)
                            if h[0] is not None: s += 1 - (h[3] / reach) ** .7
                        ao = max(.12, 1 - s / N) ** 1.15
                    seen[key] = len(V); V.append((p.copy(), n, c, ao, mat))
                I.append(seen[key])
    big = max(abs(c) for v in V for c in v[0]); b = lambda x: max(0, min(255, round(x * 255)))
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        f.write(struct.pack('<IIf', len(V), len(I), big))
        for p, n, c, ao, mat in V: f.write(struct.pack('<4h4b4B', *(round(x / big * 32767) for x in p), mat, *(round(x * 127) for x in n), 0, *(b(math.sqrt(x / 4)) for x in c), b(ao)))
        f.write(struct.pack('<%dI' % len(I), *I) if len(V) > 65535 else struct.pack('<%dH' % len(I), *I))
    print('МОДЕЛЬ', name, len(V), 'вершин', len(I) // 3, 'треугольников', os.path.getsize(os.path.join(OUT, name + '.bin')) // 1024, 'КБ')

os.makedirs(OUT, exist_ok=True)
for name, fn in MODELS.items():
    if ONLY and name not in ONLY: continue
    k = Kit(len(name) * 7 + 1); fn(k); bake(name, k)
