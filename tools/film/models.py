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
    def __init__(s, seed=1): s.parts = []; s.fixed = {}; s.r = random.Random(seed)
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
    def ring(s, R, r, mat, col, m=None, n=48, k=12): return s.lathe([(R + r * cos(i / k * TAU), r * sin(i / k * TAU)) for i in range(k + 1)], n, mat, col, m, 180)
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

# ---- Герои плоских приколов. Глаза, руки и ноги добавляет движок ----
T, RX, RY, RZ = (lambda x, y, z: Matrix.Translation((x, y, z))), *((lambda ax: lambda a: Matrix.Rotation(a, 4, ax))(q) for q in 'XYZ')
STEEL, WHITE, INK, GOLD = (.55, .56, .58), (.76, .75, .72), lin(0x23222c), lin(0xf2b632)
def mug(k):
    k.lathe([(0, 0), (.56, 0), (.60, .05), (.60, .12), (.55, .16), (.55, 1.02), (.60, 1.06), (.60, 1.14), (.54, 1.16)], 40, GLOSS, lin(0xf5a81c), None, 40)
    for i in range(10): a = i / 10 * TAU; k.box((0, .59, .553), (.17, .74, .05), GLOSS, lin(0xffc93e), .022, RY(a), 3)
    for y in (.09, 1.10): k.ring(.585, .055, GLOSS, WHITE, T(0, y, 0))
    k.tube([(.56, .95, 0), (.82, .98, 0), (.98, .80, 0), (.99, .52, 0), (.86, .30, 0), (.56, .28, 0)], .085, GLOSS, WHITE, 14)
    for i in range(24): a, q = i * 2.4, .50 * math.sqrt((i + .5) / 24); k.ball((cos(a) * q, 1.20 + .16 * (1 - q * 1.6) + k.r.uniform(-.03, .05), sin(a) * q), k.r.uniform(.15, .23), CLOTH, (.92, .90, .84), 14)
    for x, y, q in ((.18, 1.02, .13), (.20, .86, .09), (-.40, 1.05, .11)): k.ball((x, y, math.sqrt(.36 - x * x) + .02), q, CLOTH, (.92, .90, .84), 14)
def tv(k):
    O, D = lin(0xe8792a), lin(0x9c4313)
    k.box((0, .82, -.10), (2.0, 1.44, .95), GLOSS, O, .14, None, 3); k.box((-.24, .84, .39), (1.36, 1.14, .07), GLOSS, D, .05, None, 3); k.box((-.24, .84, .425), (1.24, 1.02, .05), GLOSS, (.01, .012, .016), .06, None, 2)
    for y in (1.18, .82):
        k.lathe([(0, .10), (.10, .10), (.125, .07), (.13, 0)], 24, GLOSS, WHITE, T(.72, y, .37) @ RX(math.pi / 2)); k.box((.72, y + .05, .475), (.02, .08, .02), GLOSS, INK, .004)
    for i in range(6): k.box((.72, .58 - i * .055, .378), (.28, .026, .03), GLOSS, D, .006)
    for q in (1, -1):
        k.tube([(q * .10, 1.52, -.15), (q * .55, 2.12, -.15)], .022, METAL, STEEL, 8); k.ball((q * .56, 2.14, -.15), .07, GLOSS, lin(0xe8322a), 14); k.tube([(q * .62, .16, -.1), (q * .74, 0, -.02)], lambda u: .07 - u * .02, GLOSS, INK, 10)
    k.lathe([(0, .10), (.12, .08), (.18, 0)], 24, GLOSS, INK, T(0, 1.52, -.15)); k.box((-.55, 1.42, .39), (.34, .09, .02), CLOTH, (.70, .66, .52), .005, RZ(.12))
def brain(k):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1); P, G = Vector(lin(0xf594ac)), Vector(lin(0xb83e68)); D = {}
    for v in bm.verts:
        q = v.co.copy(); n = q.normalized(); w = noise.noise_vector(q * 1.7) * 1.5; f = abs(noise.noise(q * 2.5 + w)); fold = min(1, f * 5.5); split = math.exp(-(q.x / .055) ** 2) * (q.y > -.35); c = Vector((q.x * .80, q.y * (.60 if q.y > 0 else .50), q.z * .72)); c += n * (.075 * fold ** .6 - split * .13); v.co = c; D[tuple(round(x, 3) for x in c)] = min(fold, 1 - split)
    k.add(bm, GLOSS, lambda p, n: tuple(G.lerp(P, max(0, min(1, D.get(tuple(round(x, 3) for x in p), 1))) ** .7)), T(0, 0, 0), 180)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    for v in bm.verts: q = v.co; v.co = Vector((q.x * .36, q.y * .22, q.z * .26)) * (1 + .06 * sin(q.y * 34))
    k.add(bm, GLOSS, lin(0xd9668a), T(0, -.44, -.36), 180); k.tube([(0, -.42, -.18), (0, -.66, -.12)], .11, GLOSS, lin(0xe88aa2), 12)
def duck(k):
    Y, O = lin(0xffc414), lin(0xf26a12); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    for v in bm.verts:
        q = v.co; t = max(0, -q.z); v.co = Vector((q.x * .50 * (1 - .35 * t), q.y * .36 + .42 * t ** 2.2, q.z * .68)); v.co.y = max(v.co.y, -.27)
    k.add(bm, GLOSS, Y, T(0, .30, 0), 180); k.ball((0, .84, .34), (.34, .33, .33), GLOSS, Y, 24); k.lathe([(.26, 0), (.32, .10), (.24, .22)], 28, GLOSS, Y, T(0, .48, .28) @ RX(.15), 180)
    for q in (1, -1):
        k.ball((q * .47, .38, -.06), (.09, .20, .34), GLOSS, lin(0xf0a80c), 18, None); k.ball((q * .145, .93, .605), (.062, .075, .04), GLOSS, (.01, .01, .014), 14); k.ball((q * .145 - .016, .955, .64), (.018, .022, .012), GLOW, (1.5, 1.5, 1.5), 8)
    k.ball((0, .81, .70), (.155, .045, .16), GLOSS, O, 20); k.ball((0, .755, .67), (.12, .035, .12), GLOSS, lin(0xc94c0a), 18)
    for i in range(3): k.ball(((i - 1) * .05, 1.17 - abs(i - 1) * .02, .30), (.035, .09, .035), GLOSS, Y, 10, None)
def torch(k):                                              # светит вдоль +y
    k.lathe([(0, -1.05), (.20, -1.05), (.235, -1.0), (.235, -.80), (.215, -.78), (.215, .10), (.25, .16), (.40, .50), (.43, .54), (.43, .70), (.38, .72), (.36, .62)], 40, GLOSS, lin(0xe03a2a), None, 40)
    for i in range(7): k.ring(.222, .018, GLOSS, INK, T(0, -.68 + i * .085, 0), 32, 8)
    k.ring(.42, .035, METAL, STEEL, T(0, .70, 0)); k.lathe([(0, .60), (.37, .66)], 32, GLOW, (3.4, 3.0, 1.7)); k.box((0, -.02, .225), (.10, .20, .06), GLOSS, WHITE, .02); k.ring(.09, .018, METAL, STEEL, T(0, -1.12, 0) @ RX(math.pi / 2), 24, 8)
def horn(k):                                               # раструб вдоль +y
    k.lathe([(.0, -.92), (.20, -.92), (.22, -.88), (.22, -.62), (.18, -.58)], 32, GLOSS, WHITE); k.lathe([(.18, -.60), (.21, -.30), (.34, .10), (.60, .50), (.80, .68)], 48, GLOSS, lin(0xe02f2a), None, 180)
    k.lathe([(.78, .66), (.56, .46), (.30, .08), (.0, -.05)], 48, MATTE, lin(0x7a1512), None, 180); k.ring(.80, .055, GLOSS, WHITE, T(0, .68, 0)); k.ring(.36, .025, GLOSS, WHITE, T(0, .13, 0))
    k.tube([(0, -.42, .16), (0, -.50, .42), (0, -.44, .66)], .08, GLOSS, INK, 14); k.box((0, -.26, .30), (.06, .10, .06), GLOSS, lin(0xf7b924), .015); k.ball((0, -.02, 0), .13, METAL, STEEL, 16)
def lens(k):                                               # кольцо в плоскости xy, стекло рисует движок
    M = RX(math.pi / 2); k.ring(1, .085, METAL, GOLD, M, 64, 14); k.ring(.94, .03, GLOSS, INK, T(0, 0, .06) @ M, 64, 8)
    k.lathe([(.0, 0), (.09, 0), (.09, .16), (.13, .20), (.15, .30), (.13, .60), (.16, .92), (.13, 1.12), (0, 1.16)], 28, GLOSS, lin(0x8a3b1e), RZ(math.pi) @ T(0, 1.06, 0), 50); k.ring(.135, .03, METAL, GOLD, T(0, -1.27, 0), 28)
def mirror(k):
    M = RX(math.pi / 2) @ Matrix.Diagonal((1, 1, 1.18, 1)); k.ring(1, .10, METAL, GOLD, M, 64, 14); k.lathe([(0, .02), (.96, .02), (.96, -.05), (0, -.05)], 64, METAL, (.62, .80, .92), M)
    for i in range(28): a = i / 28 * TAU; k.ball((sin(a) * 1.10, cos(a) * 1.29, 0), .055, METAL, GOLD, 10)
    for q in (1, -1): k.tube([(0, 1.30, 0), (q * .16, 1.48, 0), (q * .36, 1.42, 0), (q * .34, 1.28, 0), (q * .22, 1.32, 0)], lambda u: .055 - u * .025, METAL, GOLD, 10)
    k.ball((0, 1.42, .04), (.11, .13, .08), GLOSS, lin(0xd81f4a), 18); k.lathe([(.10, 0), (.16, .10), (.09, .22), (.12, .60), (.17, .95), (.10, 1.10), (0, 1.16)], 28, METAL, GOLD, RZ(math.pi) @ T(0, 1.22, 0), 180)
def rock(seed):
    def f(k):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.5); o = Vector((seed * 3.1, seed, 0))
        for v in bm.verts: c = noise.voronoi(v.co * 1.7 + o)[0]; v.co *= .74 + .45 * min(1, c[1] - c[0]) + .22 * noise.noise(v.co * 3 + o); v.co.y *= .8
        k.add(bm, MATTE, lambda p, n: tuple(Vector((.17, .145, .13)).lerp(Vector((.36, .33, .30)), max(0, n.y) * .7 + .25 * noise.noise(p * 5))), None, 28)
    return f
def extinguisher(k):
    R = lin(0xdb1f22); k.lathe([(0, 0), (.34, 0), (.38, .05), (.38, 1.10), (.34, 1.24), (.20, 1.36), (.12, 1.40), (.12, 1.50)], 40, GLOSS, R, None, 40); k.ring(.385, .03, GLOSS, INK, T(0, .07, 0)); k.lathe([(.0, 1.62), (.13, 1.60), (.13, 1.46), (0, 1.46)], 24, METAL, GOLD)
    k.box((0, 1.66, .10), (.10, .05, .50), GLOSS, INK, .015, RX(-.12)); k.box((0, 1.78, .12), (.10, .05, .52), GLOSS, INK, .015, RX(-.18)); k.tube([(.10, 1.54, 0), (.42, 1.56, .05), (.60, 1.25, .12), (.58, .80, .20)], .045, GLOSS, INK, 12)
    k.lathe([(.05, 0), (.07, .10), (.15, .38), (.12, .38), (.0, .15)], 24, GLOSS, INK, T(.58, .82, .20) @ RX(math.pi), 50); k.box((0, .62, .372), (.42, .46, .04), GLOSS, WHITE, .015, None, 3); k.box((0, .72, .392), (.32, .10, .02), GLOSS, lin(0xf7a81e), .004); k.ball((-.09, 1.52, .12), (.07, .07, .03), GLOSS, WHITE, 14)
def roadCone(k):
    O = lin(0xff6a14); k.box((0, .04, 0), (.86, .08, .86), GLOSS, O, .03); L = [(.33, .08), (.26, .32), (.205, .50), (.155, .67), (.10, .86), (.07, .94), (0, .94)]
    for i, c in enumerate((O, WHITE, O, WHITE, O, O)): k.lathe(L[i:i + 2], 36, GLOSS, c, None, 180)
def speaker(k):
    k.box((0, .95, 0), (1.0, 1.9, .72), GLOSS, (.035, .032, .05), .05, None, 3)
    for y, q in ((.62, .38), (1.44, .22)): M = T(0, y, .36) @ RX(math.pi / 2); k.ring(q, .045, METAL, STEEL, M); k.lathe([(q * .98, .03), (q * .82, .05), (q * .70, .01), (q * .34, -.10), (0, -.11)], 40, GLOSS, INK, M, 180); k.ball((0, y, .30), (q * .34, q * .34, .07), GLOSS, lin(0xf0409a), 20)
    for x in (.42, -.42):
        for y in (.10, 1.80): k.ball((x, y, .365), .035, METAL, STEEL, 10)
def floppy(k):
    B = lin(0x2f6fe0); k.box((0, 0, 0), (1.8, 1.8, .20), GLOSS, B, .06, None, 5); k.box((0, .60, .10), (1.05, .56, .07), METAL, STEEL, .02, None, 2); k.box((.26, .60, .135), (.22, .40, .03), GLOSS, lin(0x173a80), .005); k.box((0, -.34, .10), (1.40, .94, .05), GLOSS, (.80, .77, .68), .02, None, 4)
    for i in range(3): k.box((0, -.60 - i * .075, .128), (1.12, .014, .012), GLOSS, lin(0x9aa7c8), 0)
    k.box((-.80, -.78, .09), (.10, .10, .05), GLOSS, INK, .01)
def suitcase(k):
    B = lin(0x9a5526); k.box((0, .46, 0), (1.25, .86, .42), LEATHER, B, .07, None, 4)
    for x in (-.40, .40): k.box((x, .46, 0), (.10, .88, .45), LEATHER, lin(0x5a2c12), .015, None, 4); k.box((x, .74, .23), (.13, .12, .03), METAL, GOLD, .01)
    k.tube([(-.17, .88, 0), (-.15, 1.04, 0), (.15, 1.04, 0), (.17, .88, 0)], .04, LEATHER, lin(0x5a2c12), 12); k.lathe([(0, .02), (.16, .02), (.16, -.02), (0, -.02)], 24, GLOSS, lin(0x23a39a), T(-.06, .42, .22) @ RX(math.pi / 2)); k.box((.17, .30, .22), (.24, .15, .02), GLOSS, lin(0xf0679a), .004, RZ(.1))

# ---- Детали поверх прежних героев: сетка движка служит поверхностью ----
def surface(name):
    import json, numpy as np
    D = os.path.join(OUT, '..', '..', 'bake', 'cards_w'); F = json.load(open(os.path.join(D, 'film.json'), encoding='utf-8'))['meshes'][name]; raw = open(os.path.join(D, 'data.bin'), 'rb').read()
    v = np.frombuffer(raw, np.float32, F['v'][1], F['v'][0] * 4).reshape(-1, 13); i = np.frombuffer(raw, np.uint32, F['i'][1], F['i'][0] * 4).reshape(-1, 3); return v, i
def fur(name, count, L, w, flow, skip=None):
    """Пучки шерсти: тонкие лепестки, нормаль берут у шкуры, поэтому свет ложится мягко"""
    def f(k):
        import numpy as np
        v, tri = surface(name); a, b, c = (v[tri[:, j]] for j in range(3)); area = np.linalg.norm(np.cross(b[:, :3] - a[:, :3], c[:, :3] - a[:, :3]), axis=1); cum = np.cumsum(area) / area.sum(); P, N, C, seen = [], [], [], {}
        for _ in range(count):
            t = min(int(np.searchsorted(cum, k.r.random())), len(tri) - 1); u, q = k.r.random(), k.r.random(); u, q = (1 - u, 1 - q) if u + q > 1 else (u, q); m = a[t] * (1 - u - q) + b[t] * u + c[t] * q; p, n, col = Vector(m[:3].tolist()), Vector(m[3:6].tolist()).normalized(), Vector(m[6:9].tolist())
            if skip and skip(p, n, col): continue
            d = Vector(flow(p)); d = (d - n * d.dot(n)); d = (d.normalized() if d.length > .05 else n.orthogonal()) + n * k.r.uniform(.35, .75) + Vector([k.r.uniform(-.25, .25) for _ in range(3)]); side = n.cross(d).normalized() * w * k.r.uniform(.7, 1.3); l = L * k.r.uniform(.6, 1.35); tip = p + d.normalized() * l
            P += [p - side - n * .004, p + side - n * .004, tip]; N += [n, n, (n + d.normalized() * .25).normalized()]; g = k.r.uniform(.86, 1.22); C.append(tuple(min(4, x * g) for x in col))
        groups = {}
        for i, col in enumerate(C): groups.setdefault(tuple(round(x, 2) for x in col), []).append(i)
        for col, ids in groups.items():
            me = bpy.data.meshes.new('fur'); me.from_pydata([P[i * 3 + j] for i in ids for j in range(3)], [], [(j * 3, j * 3 + 1, j * 3 + 2) for j in range(len(ids))]); me.polygons.foreach_set('use_smooth', [True] * len(ids)); me.normals_split_custom_set_from_vertices([N[i * 3 + j] for i in ids for j in range(3)]); k.parts.append((me, CLOTH, col))
    return f
def crabExtra(k):
    v, _ = surface('crabBody'); D, r = lin(0x8f1a10), k.r
    from mathutils.kdtree import KDTree
    kd = KDTree(len(v)); [kd.insert(q[:3].tolist(), i) for i, q in enumerate(v)]; kd.balance()
    for i in range(26):                                       # бугорки и ракушки на панцире
        a = r.uniform(0, TAU); p, j, _ = kd.find((cos(a) * r.uniform(.12, .44), .3, sin(a) * r.uniform(.05, .24) - .05)); n = Vector(v[j][3:6].tolist())
        if i % 6 == 0: k.lathe([(.055, 0), (.045, .05), (.026, .07), (.018, .05), (0, .03)], 12, GLOSS, (.70, .66, .56), T(*p) @ n.to_track_quat('Y', 'Z').to_matrix().to_4x4(), 40)
        else: k.ball(p, r.uniform(.014, .030), GLOSS, D, 10)
    M = T(0, .36, -.10) @ RX(-.06) @ Matrix.Scale(1.45, 4); H = (.035, .06, .30)     # пиратская шляпа: синяя, чёрную на тёмной доске не видно
    k.lathe([(0, .26), (.10, .25), (.17, .16), (.19, .02), (.20, 0)], 32, CLOTH, H, M, 180); bm = bmesh.new(); n = 48; R = [[bm.verts.new((sin(i / n * TAU) * q * 1.25, .01 + h * (1.05 if abs(sin(i / n * TAU)) < .75 else .55), cos(i / n * TAU) * q)) for i in range(n)] for q, h in ((.17, 0), (.23, .03), (.26, .15), (.245, .155), (.21, .04), (.165, .02))]
    [bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for A, B in zip(R, R[1:]) for i in range(n)]; k.add(bm, CLOTH, H, M, 60)
    k.tube([(sin(i / 48 * TAU) * .2525 * 1.25, .012 + (.1575 if abs(sin(i / 48 * TAU)) < .75 else .0825), cos(i / 48 * TAU) * .2525) for i in range(49)], .011, METAL, GOLD, 6, M)
    k.ball((0, .135, .262), (.045, .042, .016), GLOSS, WHITE, 14, M); k.box((0, .095, .262), (.045, .03, .02), GLOSS, WHITE, .006, M)
    for q in (1, -1): k.ball((q * .017, .135, .278), (.011, .012, .006), GLOSS, (.01, .01, .01), 8, M); k.tube([(q * -.075, .055, .262), (q * .075, .105, .262)], .010, GLOSS, WHITE, 6, M)
def bombExtra(k):
    k.box((0, .37, .385), (.52, .44, .03), CLOTH, (.78, .70, .50), .006, None, 3)
    for x in (-.22, .22):                                     # будильник: два колокольчика и молоток
        k.lathe([(0, .13), (.09, .115), (.15, .05), (.16, 0), (.14, .0)], 28, METAL, GOLD, T(x, 1.02, .0) @ RZ(-x * 1.2), 60); k.tube([(x * .8, .93, 0), (x, 1.04, 0)], .02, METAL, STEEL, 8)
    k.tube([(0, .93, 0), (0, 1.14, 0)], .016, METAL, STEEL, 8); k.ball((0, 1.16, 0), .045, METAL, STEEL, 12)
    for x in (-.34, .34):
        for y in (.77, .91): k.ball((x, y, .262), .018, METAL, STEEL, 8)

# ---- Летающая голова (fun/head3d.js). Ширина головы — единица, рот на высоте MY, челюсть ниже него ведёт вес вершины ----
SKIN, FLUSH, HAIR, MY, MW = Vector(lin(0xffa465)), Vector(lin(0xf0694e)), lin(0xff7a1a), -.25, .20
def mixd(a, b, k): h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25
def egg(p, c, r):
    q = [p[i] - c[i] for i in range(3)]; a = math.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))); b = math.sqrt(sum((q[i] / r[i] ** 2) ** 2 for i in range(3)))
    return a * (a - 1) / max(b, 1e-6)
def skull(p):
    p = (abs(p[0]), p[1], p[2]); d = egg(p, (0, .13, -.03), (.43, .46, .42))
    for c, e, k in (((0, -.22, .08), (.36, .27, .33), .12), ((.23, -.10, .22), (.17, .15, .16), .10), ((0, -.45, .17), (.19, .12, .17), .12), ((.17, .285, .325), (.15, .045, .075), .07), ((0, .02, .40), (.055, .12, .07), .06), ((0, -.065, .50), (.125, .105, .115), .045), ((.095, -.095, .44), (.062, .052, .06), .035)): d = mixd(d, egg(p, c, e), k)
    e = egg(p, (.17, .14, .47), (.135, .125, .13)); return -mixd(-d, e, .05)
def surf(d):
    """Точка кожи по лучу из середины рта"""
    t = 1.1
    for _ in range(90):
        h = skull((d[0] * t, MY + d[1] * t, d[2] * t)); t -= h * .7
        if abs(h) < 2e-4: break
    return t
def jawed(p, *_):
    x, y = abs(p.x), p.y - MY; h = max(0, min(1, (x - MW) / .16)) * .17 + max(0, -p.z + .1) * .5
    if h < 1e-3: return 1.0 if y < 0 else 0.0
    u = max(0, min(1, .5 - y / (2 * h))); return u * u * (3 - 2 * u)
def hHead(k):
    bm = bmesh.new(); NC, NR = 112, 44; D = {}
    az = [(lambda u: TAU * u - .82 * sin(TAU * u) * .8)(i / NC) for i in range(NC)]        # спереди сетка гуще
    def pt(a, e, off=0):
        d = (sin(a) * cos(e), sin(e), cos(a) * cos(e)); t = surf(d); p = Vector((d[0] * t, MY + d[1] * t, d[2] * t)); f = p.z > .1
        if f:
            w = max(0, 1 - (abs(p.x) / (MW * 1.12)) ** 4); up = p.y >= MY; p.z += w * (.024 if up else .032) * math.exp(-((p.y - MY - (.022 if up else -.026)) / .021) ** 2)
            p.z -= .006 * max(0, sin((p.y - .36) * 95)) * math.exp(-((p.y - .43) / .05) ** 2) * math.exp(-(p.x / .2) ** 2)
        return p
    def half(sg):
        rows = []
        for j in range(NR):
            e = sg * (math.pi / 2) * (j / NR) ** 1.35; rows.append([bm.verts.new(pt(a, e) + (Vector((0, sg * .0025, 0)) if j == 0 else Vector())) for a in az])
        top = bm.verts.new(pt(0, sg * math.pi / 2))
        for A, B in zip(rows, rows[1:]): [bm.faces.new((A[i], A[(i + 1) % NC], B[(i + 1) % NC], B[i])) for i in range(NC)]
        [bm.faces.new((rows[-1][i], rows[-1][(i + 1) % NC], top)) for i in range(NC)]; return rows[0]
    U, L = half(1), half(-1); inn = lambda v: v.co.z > .1 and abs(v.co.x) < MW
    for sg, R in ((1, U), (-1, L)):                           # губа заворачивается внутрь
        prev = {i: v for i, v in enumerate(R) if v.co.z > .1 and abs(v.co.x) < MW + .012}
        for q, dy in ((.955, .000), (.90, .018), (.86, .05)):
            cur = {i: bm.verts.new((R[i].co.x * q, MY + sg * (.0025 + dy), R[i].co.z * q)) for i in prev}
            [bm.faces.new((prev[i], prev[(i + 1) % NC], cur[(i + 1) % NC], cur[i])) for i in prev if (i + 1) % NC in prev]; prev = cur
    for i in range(NC):                                       # за углами рта верх и низ сшиты
        a, b = U[i], U[(i + 1) % NC]
        if not (inn(a) or inn(b)): bm.faces.new((a, b, L[(i + 1) % NC], L[i]))
    def col(p, n):
        x, y, z = abs(p.x), p.y, p.z; g = lambda c, r: math.exp(-(((x - c[0]) / r) ** 2 + ((y - c[1]) / r) ** 2)) * (z > .1)
        t = .55 * g((.27, -.10), .11) + .85 * g((0, -.07), .10) + .16 * noise.noise(p * 9); lip = (z > .1) * max(0, 1 - (x / (MW * 1.1)) ** 4) * math.exp(-((y - MY) / .038) ** 2); c = SKIN.lerp(FLUSH, max(0, min(1, t))); c = c.lerp(Vector(lin(0xc9493f)), lip * .75)
        beard = max(0, min(1, (-.17 - y - .5 * max(0, x - .30)) / .10)) * (z > -.05) * (1 - lip); c = c.lerp(Vector((.28, .19, .17)), beard * (.20 + .34 * (noise.noise(p * 75) > .12)))
        return tuple(c)
    k.weight = jawed; k.add(bm, 1, col, None, 180)
    for s in (1, -1): k.parts.append((k.eyeGhost(s), None, 0))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1)   # полость рта
    for v in bm.verts: q = v.co.copy(); v.co = Vector((q.x * .235, MY + q.z * .085, .13 + q.y * .25))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > .30], context='FACES'); k.add(bm, 0, (.040, .003, .006), None, 180); k.fixed[k.ball((0, MY - .040, .19), (.13, .032, .15), 6, lin(0xd9404f), 20).name] = 1
    for sg in (1, -1):                                        # зубы дугой, один золотой
        for i in range(8):
            a = (i - 3.5) * .175; gold = sg > 0 and i == 5; w = .040 if abs(i - 3.5) < 1 else .035
            me = k.box((0, 0, 0), (w, .088 if sg > 0 else .055, .022), 3, (1.6, .72, .04) if gold else (.80, .74, .60), .008, T(sin(a) * (.250 if sg > 0 else .226), MY + (.010 if sg > 0 else -.026), .115 + cos(a) * (.250 if sg > 0 else .226)) @ RY(a)); k.fixed[me.name] = 0 if sg > 0 else 1
def eyeGhost(s): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.152); bm.transform(T(s * .17, .14, .345)); me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); return me
Kit.eyeGhost = staticmethod(eyeGhost); Kit.weight = None
def hEar(k):
    def bez(a, b, c, d, t): u = 1 - t; return Vector(a) * u ** 3 + Vector(b) * 3 * u * u * t + Vector(c) * 3 * u * t * t + Vector(d) * t ** 3
    O = [bez((-.05, -.13), (.30, -.27), (.58, .04), (.52, .37), i / 26) for i in range(26)] + [bez((.52, .37), (.30, .40), (.05, .32), (-.05, .14), i / 22) for i in range(22)] + [Vector((-.05, .14 - .27 * i / 8)) for i in range(8)]
    n, c = len(O), Vector((.20, .06)); bm = bmesh.new(); INN = {}
    def z(v, p):
        if v > .74: return .030 * sin((v - .74) / .26 * math.pi) ** .7 + .0
        return -.075 * (1 - (v / .74) ** 2) + .035 * math.exp(-((v - .47) / .09) ** 2) * (p.x > .1)
    prev = None; V = [1, .97, .92, .86, .80, .74, .66, .57, .47, .38, .28, .16]; bend = lambda p: -.16 * (max(0, p.x) / .5) ** 2
    rows = [[bm.verts.new((*(c + (o - c) * v), z(v, c + (o - c) * v) + bend(c + (o - c) * v))) for o in O] for v in V]; mid = bm.verts.new((*c, -.078))
    B = [(1.0, -.022), (.93, -.05), (.75, -.085), (.45, -.115)]; back = [[bm.verts.new((*(c + (o - c) * v), h + bend(c + (o - c) * v))) for o in O] for v, h in B]; bm2 = bm.verts.new((*c, -.13))
    for A, C in list(zip(rows, rows[1:])) + [(back[0], rows[0])] + list(zip(back[1:], back)): [bm.faces.new((A[i], A[(i + 1) % n], C[(i + 1) % n], C[i])) for i in range(n)]
    [bm.faces.new((rows[-1][i], rows[-1][(i + 1) % n], mid)) for i in range(n)]; [bm.faces.new((back[-1][(i + 1) % n], back[-1][i], bm2)) for i in range(n)]
    def col(p, nr): d = min((Vector((p.x, p.y)) - o).length for o in O); t = max(0, min(1, (d - .035) / .09)) * (nr.z > 0); return tuple(SKIN.lerp(FLUSH, min(1, t * .85 + .12 + .14 * noise.noise(p * 11))))
    k.add(bm, 1, col, None, 180)
def hEye(k): k.ball((0, 0, 0), 1, 7, (.86, .85, .82), 32)
def hLid(k):                                                  # веко: четверть скорлупы с тёмным краем
    n = 28; k.lathe([(1.0, .0), (1.045, -.015), (1.085, .02)] + [(cos(a) * 1.085, sin(a) * 1.085) for a in (i / 10 * math.pi / 2 for i in range(1, 11))], n, 1, lambda p, nr: tuple(SKIN.lerp(FLUSH, .30 + .10 * noise.noise(p * 5))), None, 180)
    k.lathe([(1.0 + .05 + .034 * cos(a), -.004 + .034 * sin(a)) for a in (i / 8 * TAU for i in range(9))], n, 0, (.035, .012, .008), None, 180)
def hHair(k):
    r = k.r
    for i in range(15):
        a = i * 2.4; d = .015 + .10 * math.sqrt(i / 15); x, zz = sin(a) * d, cos(a) * d * .8; h = r.uniform(.17, .30) * (1.15 - d * 3); lean = Vector((x * 2.4 + r.uniform(-.03, .03), 0, zz * 1.6)); pts = [Vector((x, -.03 - d * d * 1.2, zz)) + lean * u ** 1.6 + Vector((sin(u * 4 + i) * .014, h * (u - .22 * u ** 3), 0)) for u in (j / 7 for j in range(8))]
        c = Vector(HAIR) * r.uniform(.75, 1.15); k.tube(pts, lambda u: .024 * (1 - u) ** .7 + .002, 9, tuple(c), 6)
def hBrow(k):
    r = k.r; k.ball((0, .0, -.005), (.125, .030, .028), 9, tuple(Vector(lin(0xb8430f))), 14)
    for i in range(64):
        u = r.uniform(-1, 1); y = r.uniform(-1, 1) * .024 * (1 - u * u * .6); p = Vector((u * .12, y + .012 * (1 - u * u), .014 * (1 - (y / .03) ** 2))); q = Vector((.050 + r.uniform(0, .02), .020 + y * .7 - u * .010, .016)) * r.uniform(.8, 1.25)
        k.tube([p, p + q * .5 + Vector((0, 0, .008)), p + q], lambda t: .0085 * (1 - t) + .001, 9, tuple(Vector(lin(0xd2561a)) * r.uniform(.7, 1.25)), 5)
def hTongue(k):                                               # растёт вперёд и вниз от корня
    bm = bmesh.new(); n, m = 18, 16; rows = []
    for j in range(m + 1):
        u = j / m; w = .085 * (1 - max(0, (u - .72) / .28) ** 2.4) ** .5 + .001; c = Vector((0, -.30 * max(0, u - .22) ** 1.25 * 1.3, .13 * min(1, u * 3) - .02 * u)); t = .022 * (1 - .4 * u)
        rows.append([bm.verts.new(c + Vector((cos(a) * w, 0, 0)) + Vector((0, sin(a) * t * (1 if u < .25 else .5), sin(a) * t * (0 if u < .2 else 1) - .012 * math.exp(-(cos(a) * 3) ** 2) * (sin(a) > 0) * (u > .2)))) for a in (i / n * TAU for i in range(n))])
    for A, B in zip(rows, rows[1:]): [bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for i in range(n)]
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); k.add(bm, 6, lin(0xf2505f), None, 180)
def hSpring(k): k.tube([(cos(u * TAU * 5) * .5, sin(u * TAU * 5) * .5, u) for u in (i / 110 for i in range(111))], .085, 4, (.72, .74, .80), 7)
CUT = .365
def hRim(k):                                                  # срез черепа: кость и розовая каёмка
    P = []
    for i in range(72):
        a = i / 72 * TAU; t = 1.0
        for _ in range(80): t -= skull((sin(a) * t, CUT, cos(a) * t)) * .7
        P.append(Vector((sin(a) * t, 0, cos(a) * t)))
    bm = bmesh.new(); n = len(P); pr = ((1.0, -.02), (.998, .006), (.95, .012), (.87, .012), (.82, .0), (.80, -.10)); R = [[bm.verts.new((p.x * q, CUT + h, p.z * q)) for p in P] for q, h in pr]
    [bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for A, B in zip(R, R[1:]) for i in range(n)]
    k.add(bm, 3, lambda p, nr: lin(0xe0564a) if math.hypot(p.x, p.z) > .965 * min(math.hypot(q.x, q.z) for q in P if (q.normalized() - Vector((p.x, 0, p.z)).normalized()).length < .09) else (.80, .72, .55), None, 60)
    k.lathe([(0, CUT - .12), (.36, CUT - .10)], 32, 6, (.16, .01, .02))
def hRex(k):                                                  # кукушка: Рекс на пружине, смотрит на зрителя
    G, G2, Y = Vector(lin(0x35b53a)), Vector(lin(0x1c7a2c)), Vector(lin(0xdfe07a)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
    def f(p):
        p = (abs(p[0]), p[1], p[2]); d = egg(p, (0, .10, -.05), (.22, .20, .24))
        for c, e, q in (((0, .06, .24), (.165, .095, .22), .10), ((.12, .24, .06), (.075, .06, .09), .05), ((.07, .135, .42), (.04, .03, .04), .03), ((0, -.18, -.14), (.13, .26, .13), .12)): d = mixd(d, egg(p, c, e), q)
        return d
    for v in bm.verts:
        d = v.co.normalized(); t = .9
        for _ in range(70): t -= f((d.x * t, .06 + d.y * t, d.z * t)) * .7
        v.co = Vector((d.x * t, .06 + d.y * t, d.z * t))
    k.add(bm, 2, lambda p, n: tuple((Y if n.y < -.35 or p.y < -.05 and p.z > -.08 else G2 if noise.noise(p * 7) > .18 else G) * (1 + .22 * noise.cell(p * 34))), None, 180)
    k.ball((0, -.085, .19), (.135, .045, .20), 2, tuple(G), 20, T(0, 0, 0) @ RX(.10)); k.ball((0, -.045, .20), (.11, .030, .185), 6, lin(0xf2505f), 16, RX(.10))
    for s in (1, -1):
        k.ball((s * .125, .275, .115), .062, 3, (.9, .88, .75), 16); k.ball((s * .125, .275, .160), (.030, .036, .022), 3, (.01, .01, .012), 12); k.ball((s * .125 - .012, .292, .178), .009, 5, (1.6, 1.6, 1.6), 6)
        for i in range(6): k.lathe([(.017, .02), (.012, -.02), (0, -.052)], 8, 3, (.85, .80, .66), T(s * (.045 + .105 * min(1, i / 2.2)) if i < 3 else s * .150, -.005, .435 - .012 * i * i if i < 3 else .40 - (i - 2) * .065), 180)
    for i in range(5): k.lathe([(.035, 0), (.018, .05), (0, .09)], 4, 3, lin(0xf7b01e), T(0, .285 - i * i * .018, -.06 - i * .055) @ RX(-.5 - i * .25))
def hBrick(k):
    def dent(bm):
        for v in bm.verts: v.co += noise.noise_vector(v.co * 7) * .014
    k.box((0, 0, 0), (.68, .30, .36), 0, lambda p, n: tuple(Vector(lin(0xb4452c)) * (1 + .35 * noise.noise(p * 16) + .25 * noise.noise(p * 50))), .02, None, 7, dent)
    for x in (-.2, 0, .2): k.lathe([(0, 0), (.055, 0), (.066, .012)], 18, 0, (.05, .012, .008), T(x, 0, .184) @ RX(math.pi / 2))
def hMonocle(k):
    k.ring(.185, .020, 4, (1.0, .56, .10), RX(math.pi / 2)); pts = [Vector((.185 + .10 * sin(u * 2.6), -.05 - .62 * u, -.02 - .10 * u)) for u in (i / 22 for i in range(23))]
    for i, p in enumerate(pts): k.ring(.017, .0055, 4, (1.0, .56, .10), T(*p) @ RY(i % 2 * 1.57) @ RX(math.pi / 2), 12, 6)
    for x, w in ((-.055, .022), (-.012, .010)): k.box((0, 0, 0), (w, .17, .003), 5, (1.3, 1.5, 1.7), 0, T(x, .03, .01) @ Matrix.Rotation(-.6, 4, 'Z'))

def splinter(seed):                                           # осколок стекла: плоский, со скошенным краем
    def f(k):
        r = random.Random(seed); n = r.choice((3, 4, 5)); a = sorted((i + r.uniform(-.3, .3)) / n * TAU for i in range(n)); P = [Vector((cos(q) * r.uniform(.32, .60), sin(q) * r.uniform(.32, .60), 0)) for q in a]; bm = bmesh.new()
        R = [[bm.verts.new(p * q + Vector((0, 0, z))) for p in P] for q, z in ((.88, -.05), (1, -.02), (.97, .03), (.84, .05))]
        for A, B in zip(R, R[1:]): [bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for i in range(n)]
        bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); k.add(bm, GLOSS, lambda p, nr: (.75, .95, 1.0) if abs(nr.z) < .9 else (.34, .46, .52), None, 0)
    return f

MODELS = dict(splinter1=splinter(2), splinter2=splinter(7), splinter3=splinter(12), hHead=hHead, hEar=hEar, hEye=hEye, hLid=hLid, hHair=hHair, hBrow=hBrow, hTongue=hTongue, hSpring=hSpring, hRim=hRim, hRex=hRex, hBrick=hBrick, hMonocle=hMonocle,
    mug=mug, tv=tv, brain=brain, duck=duck, torch=torch, horn=horn, lens=lens, mirror=mirror, rock1=rock(1), rock2=rock(4), extinguisher=extinguisher, roadCone=roadCone, speaker=speaker, floppy=floppy, suitcase=suitcase, crabExtra=crabExtra, bombExtra=bombExtra,
    catFur=fur('catBody', 3400, .055, .009, lambda p: (0, -.45, -1)), catHeadFur=fur('catHead', 2300, .036, .0065, lambda p: (p.x * 3, p.y * 1.5 - .3, -.55), lambda p, n, c: p.z > .27 or (abs(abs(p.x) - .112) < .10 and abs(p.y - .178) < .10 and p.z > .12) or c.z > c.x * .4 and c.y < c.x * .6),
    bigFoot=bigFoot, ufo=ufo, pilot=pilot, iceBlock=iceBlock, iceCracks=iceCracks, iceCap=iceCap, shard1=shard(3), shard2=shard(11), shard3=shard(29), giftBox=giftBox, giftLid=giftLid)

def bake(name, k):
    """Тень по вершинам: лучи по полусфере, чем больше их упёрлось рядом, тем темнее"""
    pos, tri, off = [], [], 0
    for me, _, _ in k.parts:
        me.calc_loop_triangles(); pos += [v.co.copy() for v in me.vertices]; tri += [tuple(off + i for i in t.vertices) for t in me.loop_triangles]; off += len(me.vertices)
    tree = BVHTree.FromPolygons(pos, tri); size = max(max(p[i] for p in pos) - min(p[i] for p in pos) for i in range(3)); reach = size * .22; N = 96
    dirs = [Vector((math.sqrt(u) * cos(a), math.sqrt(u) * sin(a), math.sqrt(1 - u))) for u, a in (((i + .5) / N, i * 2.39996) for i in range(N))]
    V, I, seen, shade = [], [], {}, {}
    for me, mat, col in k.parts:
        if mat is None: continue                              # только бросает тень
        nr = me.corner_normals
        for t in me.loop_triangles:
            for l, vi in zip(t.loops, t.vertices):
                p, n = me.vertices[vi].co, nr[l].vector.normalized(); c = tuple(col(p, n)) if callable(col) else col; key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 2), round(n.y, 2), round(n.z, 2), mat, col if not callable(col) else 0)
                if key not in seen:
                    ao = 1
                    if mat != GLOW and not name.startswith(('ice', 'shard', 'cat')) or name == 'iceCap':
                        q = n.to_track_quat('Z', 'Y'); s = 0
                        for d in dirs:
                            h = tree.ray_cast(p + n * size * .0025, q @ d, reach)
                            if h[0] is not None: s += 1 - (h[3] / reach) ** .7
                        ao = max(.12, 1 - s / N) ** 1.15
                    seen[key] = len(V); V.append((p.copy(), n, c, ao, mat, k.fixed.get(me.name)))
                I.append(seen[key])
    big = max(abs(c) for v in V for c in v[0]); b = lambda x: max(0, min(255, round(x * 255)))
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        f.write(struct.pack('<IIf', len(V), len(I), big))
        for p, n, c, ao, mat, fix in V: f.write(struct.pack('<4h4b4B', *(round(x / big * 32767) for x in p), mat, *(round(x * 127) for x in n), round(127 * (fix if fix is not None else k.weight(p))) if k.weight else 0, *(b(math.sqrt(x / 4)) for x in c), b(ao)))
        f.write(struct.pack('<%dI' % len(I), *I) if len(V) > 65535 else struct.pack('<%dH' % len(I), *I))
    print('МОДЕЛЬ', name, len(V), 'вершин', len(I) // 3, 'треугольников', os.path.getsize(os.path.join(OUT, name + '.bin')) // 1024, 'КБ')

os.makedirs(OUT, exist_ok=True)
for name, fn in MODELS.items():
    if ONLY and name not in ONLY: continue
    k = Kit(len(name) * 7 + 1); fn(k); bake(name, k)
