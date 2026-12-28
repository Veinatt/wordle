"""Материалы движка, пересказанные узлами Cycles. Номера те же, что в fun/film/math.js"""
import bpy


class S:
    """Обёртка над выходом узла: арифметика создаёт узлы"""
    def __init__(self, b, sock, vec=False):
        self.b, self.sock, self.vec = b, sock, vec

    def _op(self, o, op, rev=False):
        a, c = (o, self) if rev else (self, o)
        return self.b.math(op, a, c)

    def __add__(self, o): return self._op(o, 'ADD')
    def __radd__(self, o): return self._op(o, 'ADD', True)
    def __sub__(self, o): return self._op(o, 'SUBTRACT')
    def __rsub__(self, o): return self._op(o, 'SUBTRACT', True)
    def __mul__(self, o): return self._op(o, 'MULTIPLY')
    def __rmul__(self, o): return self._op(o, 'MULTIPLY', True)
    def __truediv__(self, o): return self._op(o, 'DIVIDE')
    def __getattr__(self, n):
        if n in 'xyz' and len(n) == 1:
            return self.b.split(self)['xyz'.index(n)]
        raise AttributeError(n)


class B:
    """Сборщик узлов"""
    def __init__(self, tree):
        self.t, self.cache = tree, {}

    def node(self, kind, **kw):
        n = self.t.nodes.new(kind)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def put(self, inp, v):
        if isinstance(v, S):
            self.t.links.new(v.sock, inp)
        elif isinstance(v, (tuple, list)):
            v = list(v)
            n = len(inp.default_value)
            inp.default_value = (v + [1.0])[:n] if n > len(v) else v[:n]
        else:
            try:
                inp.default_value = v
            except TypeError:
                inp.default_value = [v] * len(inp.default_value)

    def math(self, op, *a):
        if any((isinstance(q, S) and q.vec) or isinstance(q, (tuple, list)) for q in a):
            if op in ('GREATER_THAN', 'LESS_THAN', 'POWER'):
                return self.vec(*[self.math(op, *[c[i] for c in [self.comps(q) for q in a]]) for i in range(3)])
            n = self.node('ShaderNodeVectorMath', operation=op)
            for i, q in enumerate(a):
                if isinstance(q, S) and not q.vec:
                    q = self.vec(q, q, q)
                elif not isinstance(q, (S, tuple, list)):
                    q = (q, q, q)
                self.put(n.inputs[i], q)
            return S(self, n.outputs[0], True)
        n = self.node('ShaderNodeMath', operation=op)
        for i, q in enumerate(a):
            self.put(n.inputs[i], q)
        return S(self, n.outputs[0])

    def comps(self, q):
        if isinstance(q, S):
            return self.split(q) if q.vec else [q] * 3
        return list(q) if isinstance(q, (tuple, list)) else [q] * 3

    def split(self, v):
        key = v.sock.as_pointer()
        if key not in self.cache:
            n = self.node('ShaderNodeSeparateXYZ')
            self.t.links.new(v.sock, n.inputs[0])
            self.cache[key] = [S(self, o) for o in n.outputs]
        return self.cache[key]

    def vec(self, x, y, z):
        n = self.node('ShaderNodeCombineXYZ')
        for i, q in enumerate((x, y, z)):
            self.put(n.inputs[i], q)
        return S(self, n.outputs[0], True)

    def attr(self, name, kind='GEOMETRY', out='Vector', vec=True):
        key = (name, kind, out)
        if key not in self.cache:
            n = self.node('ShaderNodeAttribute', attribute_name=name, attribute_type=kind)
            self.cache[key] = S(self, n.outputs[out], vec)
        return self.cache[key]

    def f(self, op, *a): return self.math(op, *a)
    def abs(self, a): return self.math('ABSOLUTE', a)
    def sin(self, a): return self.math('SINE', a)
    def cos(self, a): return self.math('COSINE', a)
    def floor(self, a): return self.math('FLOOR', a)
    def fract(self, a): return self.math('FRACT', a) if not (isinstance(a, S) and a.vec) else self.math('FRACTION', a)
    def max(self, a, c): return self.math('MAXIMUM', a, c)
    def min(self, a, c): return self.math('MINIMUM', a, c)
    def pow(self, a, c): return self.math('POWER', a, c)
    def step(self, e, x): return self.math('GREATER_THAN', x, e)
    def clamp(self, a): return self.min(self.max(a, 0.), 1.)

    def length(self, v):
        n = self.node('ShaderNodeVectorMath', operation='LENGTH')
        self.put(n.inputs[0], v)
        return S(self, n.outputs['Value'])

    def norm(self, v): return self.math('NORMALIZE', v, (0, 0, 0))

    def dot(self, a, c):
        n = self.node('ShaderNodeVectorMath', operation='DOT_PRODUCT')
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], c)
        return S(self, n.outputs['Value'])

    def smooth(self, a, c, x):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        rev = not isinstance(a, S) and not isinstance(c, S) and a > c
        self.put(n.inputs['Value'], x)
        self.put(n.inputs['From Min'], c if rev else a)
        self.put(n.inputs['From Max'], a if rev else c)
        n.inputs['To Min'].default_value, n.inputs['To Max'].default_value = (1, 0) if rev else (0, 1)
        return S(self, n.outputs['Result'])

    def mix(self, a, c, k):
        vec = any((isinstance(q, S) and q.vec) or isinstance(q, (tuple, list)) for q in (a, c))
        if not vec:
            return a + (c - a) * k if isinstance(a, S) or isinstance(c, S) else k * (c - a) + a
        n = self.node('ShaderNodeMix', data_type='VECTOR')
        n.clamp_factor = False
        ins = [i for i in n.inputs if i.enabled]
        self.put(ins[0], k)
        self.put(ins[1], self.wide(a))
        self.put(ins[2], self.wide(c))
        return S(self, [o for o in n.outputs if o.enabled][0], True)

    def wide(self, a):
        return self.vec(a, a, a) if isinstance(a, S) and not a.vec else a if isinstance(a, (S, tuple, list)) else (a, a, a)

    # Шум: fbm — четыре октавы, n3 — одна, обе около 0…1 со средним .5
    def fbm(self, p, detail=3.0):
        n = self.node('ShaderNodeTexNoise')
        self.put(n.inputs['Vector'], p)
        n.inputs['Scale'].default_value = 1
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = .5
        return self.clamp((S(self, n.outputs[0]) - .5) * 1.5 + .5)

    def n3(self, p): return self.fbm(p, 0.)

    def cell(self, p):
        n = self.node('ShaderNodeTexWhiteNoise', noise_dimensions='3D')
        self.put(n.inputs[0], p)
        return S(self, n.outputs['Value'])

    # Ячейки: расстояние до края и случайное число ячейки
    def vor(self, p, dim='2D'):
        r = []
        for feat, out in (('DISTANCE_TO_EDGE', 'Distance'), ('F1', 'Color')):
            n = self.node('ShaderNodeTexVoronoi', feature=feat, voronoi_dimensions=dim)
            self.put(n.inputs['Vector'], p)
            n.inputs['Scale'].default_value = 1
            r.append(S(self, n.outputs[out], out == 'Color'))
        return r[0] * 2., r[1].x


fog_nodes, clock, live_nodes = [], [], []


def base(b):
    col = b.attr('Col', out='Color') * b.node_info()
    ao = b.attr('ao', out='Fac', vec=False)
    return col, ao


def node_info(self):
    if 'info' not in self.cache:
        self.cache['info'] = S(self, self.node('ShaderNodeObjectInfo').outputs['Color'], True)
    return self.cache['info']


B.node_info = node_info


def material(m, sheet, live, skin=False, glass=False):
    mat = bpy.data.materials.new(f'm{m}{"s" if skin else ""}')
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    b = B(mat.node_tree)
    A, ao = base(b)
    P, uv, x = b.attr('rest'), b.attr('tuv'), b.attr('x', 'OBJECT')
    xw = b.attr('x', 'OBJECT', 'Alpha', False)
    scale = b.attr('s', 'OBJECT')
    L = P * scale
    geo = b.node('ShaderNodeNewGeometry')
    wp = S(b, geo.outputs['Position'], True)
    W = b.vec(wp.x, wp.z, wp.y * -1.)
    ON = b.attr('rn')
    t = b.node('ShaderNodeValue')
    clock.append(t)
    T = S(b, t.outputs[0])
    gloss, metal, sss, coat, E, bump, alpha, spec = .15, 0., 0., 0., None, [], None, .5
    fr = b.fract

    def face(p):
        a = b.abs(ON)
        kx = b.step(b.max(a.y, a.z), a.x)
        ky = b.step(a.z, a.y) * (1. - kx)
        return b.mix(b.mix(b.vec(p.x, p.y, 0.), b.vec(p.x, p.z, 0.), ky), b.vec(p.z, p.y, 0.), kx)

    if m == 1:
        a, c = b.fbm(L * 22.), b.n3(L * 140.)
        A = A * (.90 + a * .20)
        A = b.mix(A, A * (1.10, .80, .78), b.smooth(.45, .75, b.fbm(P * 7. + 3.)) * .45)
        bump, gloss, sss = [(a * .006 + c * .0011, .7)], .42, .30
    elif m == 2:
        q = (P if skin else L) * 15.             # объёмный рисунок: на стыках частей чешуя не рвётся
        q = q + b.wide(b.n3(q * .35) * .8)
        (vy, vid), (wy, _) = b.vor(q, '3D'), b.vor(q * 2.7 + 9., '3D')
        a = b.fbm(P * 5. + 2.)
        belly = uv.y if skin else b.smooth(.25, .6, A.x - A.y * .55)
        if skin:
            st = b.sin(uv.x * 8.6 + (a - .5) * 5.) * .5 + .5
            A = b.mix(A, A * (.30, .42, .50), b.smooth(.50, .78, st) * (1. - belly) * .9)
            fold = b.sin(uv.x * 30.)
            A = A * (1. - belly * b.smooth(.6, 1., fold) * .22)
            bump.append((belly * fold * .006, .8))
        A = A * ((.78 + a * .40) * (.86 + .14 * b.smooth(.02, .30, vy)) * (.94 + vid * .12))
        bump.append((b.smooth(.0, .55, vy) * .0085 * (1. - belly * .85) + b.smooth(0., .4, wy) * .0015 * (1. - belly) + a * .010, .8))
        gloss, sss, coat = .52, .18, .25
    elif m == 3:
        gloss, coat = .62 + x.x, .5
        bump = [(b.n3(P * 24.) * .0025, .4)]
    elif m == 4:
        metal, gloss, E = 1., .80 - x.x, A * (x.z + .10)
        bump = [(b.fbm(P * 14.) * .004, x.y)]
    elif m == 5:
        E = A * b.mix(1., x.x, b.step(0., x.x))
        A = A * .15
    elif m == 6:
        d = b.norm(P)
        q = b.vec(d.x - x.x, d.y - x.y, 0.)
        r, ir, e = b.length(q), b.abs(x.z), .02
        vein = b.smooth(.66, .9, b.n3(d * (30., 30., 8.)) * .7 + r * .4) * .35
        white = b.mix((.95, .93, .88), (.80, .35, .25), vein)
        iris = A * (.55 + .8 * b.n3(b.vec(b.math('ARCTAN2', q.y, q.x) * 6., r * 9., 2.))) * (1. + .6 * b.smooth(0., 1., r / ir))
        c = b.mix(iris, white, b.smooth(-e, e, r - ir))
        c = b.mix(c, (.01, .01, .01), b.smooth(.034, .022, b.abs(r - ir)))
        pr = b.mix(r, b.length(q * (2.4, .8, 1.)), b.step(.5, xw))
        c = b.mix((.004, .004, .004), c, b.smooth(-e, e, pr - ir * .55))
        A = b.mix(white, c, b.step(0., d.z))
        gloss, coat, E, ao = .90, 1., A * .06, 1.
    elif m == 7:
        q = b.vec(P.x * 13., W.z * .22 + b.cell(b.vec(b.floor(P.x * 13.), 4., 0.)) * 7., 0.)
        idd, a = b.cell(b.floor(q)), b.fbm(b.vec(P.x * 30., W.z * .9, b.floor(q.x) * 3.7))
        fx = fr(q.x)
        gap = b.smooth(0., .05, fx) * b.smooth(1., .95, fx)
        A = A * b.mix((.40, .20, .075), (.78, .47, .19), idd * .55 + a * .55) * (.55 + .45 * gap)
        az = b.math('FLOORED_MODULO', W.z + 40.5, 60.) - 30.
        ax, ay = b.abs(fr(P.x * 3.5) - .5) * 1.4, az + b.abs(P.x) * 1.3
        mk = b.step(ax * 1.3 + ay, .26) * b.step(0., ay) * b.step(b.abs(P.x), .5)
        A = b.mix(A, (.30, .05, .03), mk)
        bump, gloss, coat = [(a * .0010, .5)], .84, 1.
    elif m == 8:
        A = A * (.82 + .36 * b.fbm(L * 10. + x.y))
        bump = [(b.fbm(L * 7. + x.y) * .035 + b.sin((L.x + L.z) * 260.) * b.sin(L.y * 260.) * .0012, .6)]
        gloss = .05
    elif m == 12:
        q = face(b.mix(W, L, b.step(0., x.y)))
        a, c = b.fbm(q * 1.4 + 2.), b.fbm(q * 9. + 4.)
        plain = A * (.84 + a * .32)              # x.x: 0 штукатурка, 1 кирпич, 2 металл, 3 бетон
        is1, is2, is3 = b.step(.5, x.x) * b.step(x.x, 1.5), b.step(1.5, x.x) * b.step(x.x, 2.5), b.step(2.5, x.x)
        r1 = b.vec(q.x * 1.9 + b.step(1., b.math('FLOORED_MODULO', q.y * 5.6, 2.)) * .5, q.y * 5.6, 0.)
        f1 = fr(r1)
        g1 = b.smooth(0., .06, f1.x) * b.smooth(1., .94, f1.x) * b.smooth(0., .14, f1.y) * b.smooth(1., .86, f1.y)
        brick = b.mix((.10, .095, .09), A * (.55 + b.cell(b.floor(r1)) * .75), g1) * (.7 + c * .6)
        r2 = b.vec(q.x * .55, q.y * .8, 0.)
        f2 = b.abs(fr(r2) - .5)
        g2 = b.smooth(.495, .478, b.max(f2.x, f2.y))
        steel = A * ((.7 + b.cell(b.floor(r2)) * .35) * (.35 + .65 * g2) * (.85 + c * .3))
        f3 = b.abs(fr(b.vec(q.x * .42, q.y * .55, 0.)) - .5)
        g3 = b.smooth(.497, .487, b.max(f3.x, f3.y))
        conc = A * ((.62 + a * .5 + c * .22) * (.5 + .5 * g3)) * b.mix((1., 1., 1.), (.72, .66, .58), b.smooth(.5, .8, b.fbm(b.vec(q.x * 3., q.y * .4, 9.))))
        A = b.mix(b.mix(b.mix(plain, brick, is1), steel, is2), conc, is3)
        bump = [(c * .012 + g1 * .02 * is1 + g2 * .02 * is2 + g3 * .012 * is3, .8)]
        gloss, metal = .10 + is2 * .45 + is3 * .06, is2 * .85
    elif m == 13:
        q = b.vec(W.x * 1.5, W.z * 1.5, 0.)
        i, f = b.floor(q), fr(q) - .5
        idd = b.cell(i)
        an = idd * 6.28
        fx, fy = f.x * b.cos(an) - f.y * b.sin(an), f.x * b.sin(an) + f.y * b.cos(an)
        ring = b.abs(b.length(b.vec(f.x, f.y, 0.)) - .24) - .045
        wave = b.abs(fy + b.sin(fx * 13.) * .07) - .035
        tri = b.abs(b.max(b.abs(fx) * .87 + fy * .5, fy * -1.) - .14) - .03
        s = b.mix(b.mix(ring, wave, b.step(.33, idd)), tri, b.step(.66, idd))
        s = b.max(s, b.step(.4, b.abs(fx)))
        c = b.vec(*[b.cos(6.28 * (idd * 3. + k)) * .5 + .5 for k in (0., .33, .67)])
        n, on = b.n3(b.vec(W.x * 60., W.z * 60., 2.)), b.smooth(.012, -.012, s)
        A = b.mix((.030, .016, .075), c * c * .95, on) * (.55 + n * .8)
        E, bump, gloss = c * c * on * .22, [(n * .02, .8)], .02
    elif m == 9:                                 # мокрый асфальт; x: сдвиг, полуширина, вода, разметка
        z, X = W.z + x.x, W.x
        a, c = b.fbm(b.vec(X * .8, z * .8, 1.)), b.n3(b.vec(X * 26., z * 26., 2.))
        A = A * (.050, .052, .060) * (.6 + a * .7 + c * .5)
        line = lambda v: b.smooth(.085, .065, b.abs(v))
        ln = b.min(line(b.abs(X) - x.y * .93) + line(X) * b.step(.45, fr(z * .11)), 1.) * b.step(.5, xw)
        A = b.mix(A, (.80, .72, .52), b.clamp(ln * (.55 + .6 * b.n3(b.vec(X * 14., z * 6., 4.)))))
        wet = b.clamp((.62 - x.z * .4 - a) / (.32 - x.z * .4 + .001)) * b.step(.01, x.z)
        bump, gloss = [(c * .010 * (1. - wet), .8)], b.mix(.30, .95, wet)
    elif m == 10:                                # трава; x.x — полосы газона
        g1, g2, g3 = b.fbm(b.vec(W.x * .35, W.z * .35, 2.)), b.fbm(b.vec(W.x * 3.2, W.z * 3.2, 5.)), b.n3(b.vec(W.x * 24., W.z * 24., 1.))
        A = A * b.mix((.55, .75, .30), (1.35, 1.25, .55), g1 * 1.1) * ((.55 + g3 * .8) * (.8 + g2 * .4))
        A = A * b.mix(1., .80 + .34 * b.step(0., b.sin(W.z * x.x)), b.step(.5, x.x))
        bump, gloss = [(g2 * .08 + g3 * .03, .8)], .06
    elif m == 11:                                # песок
        a, c = b.fbm(b.vec(W.x * .5, W.z * .5, 3.)), b.n3(b.vec(W.x * 34., W.z * 34., 1.))
        rip = b.sin(W.z * 7. + a * 11. + W.x * 1.5) * .5 + .5
        A = A * ((.76 + a * .4) * (.88 + c * .24))
        bump, gloss = [(rip * .018 + a * .10 + c * .004, .8)], .06
    elif m == 14:                                # кафель
        q = face(W) * b.mix(3.3, x.x, b.step(0., x.x))
        f, i = b.abs(fr(q) - .5), b.floor(q)
        g, idd = b.smooth(.488, .462, b.max(f.x, f.y)), b.cell(i)
        chk = b.math('FLOORED_MODULO', i.x + i.y, 2.)
        A = b.mix((.24, .23, .21), A * b.mix(b.wide(.90 + idd * .14), b.mix((.10, .13, .16), (1., 1., 1.), chk), b.step(.5, x.y)), g)
        bump, gloss = [(g * .008 + idd * .003, .8)], .90 * g
    elif m == 15:                                # вода; развёртка по y — пена
        a, c = b.fbm(b.vec(W.x * .55, W.z * .55, T * .35)), b.fbm(b.vec(W.z * 1.7, W.x * 1.7, T * .6))
        fo = b.smooth(.42, .72, uv.y * 1.1 + (c - .5)) * x.x
        A = b.mix(A * (.5 + a * .7), (.85, .92, .95), fo)
        bump, gloss, E = [(a * .55 + c * .16, .9)], b.mix(.96, .1, fo), A * (.10 * x.y)
    elif m == 16:                                # дом с окнами; x: зерно, доля света, яркость, частота
        q = face(L) * (.62, .46, 0.) * b.mix(1., xw, b.step(0., xw)) + b.wide(x.x * 7.)
        f, i, roof = fr(q), b.floor(q), b.step(.5, b.abs(ON.y))
        idd = b.cell(i + b.wide(x.x))
        on = b.step(1. - x.y, idd)
        w = b.smooth(.14, .19, f.x) * b.smooth(.86, .81, f.x) * b.smooth(.22, .28, f.y) * b.smooth(.86, .80, f.y) * (1. - roof)
        lc = b.mix((1., .62, .26), b.mix((.40, .72, 1.), (1., .30, .62), b.step(.5, b.cell(i + 9.))), b.step(.72, b.cell(i + 5.)))
        A = b.mix(A * (.75 + .4 * b.fbm(L * .7)), (.02, .025, .035), w)
        E = lc * (w * on * x.z * (.55 + .6 * b.cell(i + 2.)) * (.7 + .5 * f.y))
        bump, gloss = [(w * -.05, .6)], b.mix(.15, .9, w)
    elif m == 17:                                # кожа вещей
        a, c = b.fbm(L * 11. + x.y), b.n3(L * 90.)
        A = A * (.8 + a * .5)
        bump, gloss = [(b.abs(a - .5) * .045 + c * .0012, .7)], .60
    elif m == 23:                                # трибуны
        q = uv * b.vec(x.x, x.y, 1.)
        q = b.vec(q.x + b.math('FLOORED_MODULO', b.floor(q.y), 2.) * .5, q.y, 0.)
        i, f = b.floor(q), fr(q) - .5
        idd = b.cell(i + 3.)
        fy = f.y + .10 - b.abs(b.sin(T * (3. + idd * 2.) + idd * 20.)) * .16 * x.z
        hd = b.length(b.vec(f.x * 1.15, fy - .16, 0.)) - .14
        bd = b.length(b.vec(f.x * .95, (fy + .22) * .72, 0.)) - .25
        c = b.vec(*[b.cos(6.28 * (b.cell(i + 7.) + k)) * .45 + .45 for k in (0., .33, .67)])
        c = b.mix((.34, .34, .34), c, .55) * (.45 + .6 * b.cell(i + 5.))
        A = b.mix((.018, .018, .024), c * .55, b.step(bd, 0.))
        A = b.mix(A, b.mix((.62, .38, .24), (.80, .56, .40), idd), b.step(hd, 0.))
        E = b.vec(1.6, 1.5, 1.3) * (b.step(.965, b.cell(i + b.wide(b.floor(T * .8 + idd * 4.)))) * b.smooth(.10, .02, b.length(b.vec(f.x - .12, fy - .30, 0.))) * xw)
        gloss = 0.
    elif m == 24:                                # сетка
        f = b.abs(fr(uv * b.vec(x.x, x.y, 1.)) - .5)
        alpha, gloss = b.step(.44, b.max(f.x, f.y)), .1
    elif m == 26:                                # Земля из космоса
        q = b.norm(P)
        a = b.fbm(q * 2.3 + 4.) + b.fbm(q * 6. + 1.) * .35
        land, ice = b.smooth(.66, .69, a), b.smooth(.80, .88, b.abs(q.y) + (a - .6) * .2)
        cl = b.smooth(.62, .80, b.fbm(q * (4., 7., 4.) + b.vec(T * .02, 0., 9.)) + b.fbm(q * 13.) * .22)
        A = b.mix((.015, .09, .30), b.mix((.09, .24, .05), (.42, .30, .13), b.smooth(.70, .86, a)), land)
        A = b.mix(A, (.85, .9, .95), b.max(ice, cl))
        gloss = b.mix(.75, .1, b.max(land, cl))
        lw = b.node('ShaderNodeLayerWeight')
        E = b.vec(.10, .32, .80) * b.pow(S(b, lw.outputs['Facing']), 3.)
    elif m == 18:
        g = b.vec(x.x, x.y, 1.)
        u = (b.floor(uv * g) + .5) / g
        im = b.node('ShaderNodeTexImage', image=live, interpolation='Closest')
        live_nodes.append(im)
        b.put(im.inputs[0], b.vec(u.x, 1. - u.y, 0.))
        c, f = S(b, im.outputs[0], True), fr(uv * g) - .5
        E = c * c * b.smooth(.46, .30, b.length(b.vec(f.x, f.y, 0.))) * x.z
        A, gloss = b.wide(.012), .5
    elif m == 19:
        a = b.fbm(P * 5.)
        bump, gloss, sss, coat, E = [(a * .06, .5)], .80, .45, .6, A * .12 * (1. + x.x)
    elif m == 20:
        q = face(P)
        (vy, vid), (wy, _) = b.vor(q * 3.2 + b.wide(b.fbm(P * 3.) * .8)), b.vor(q * 9.)
        a = b.fbm(P * 4.)
        A = A * ((.55 + a * .8) * (.75 + vid * .35))
        cr = b.smooth(.16, .0, vy + (a - .5) * .1)
        bump, gloss = [(b.smooth(0., .25, vy) * .09 + wy * .03 + a * .06, .9)], .12
        E = b.mix((1.6, .18, .01), (4.2, 1.5, .25), cr) * cr * x.x + b.vec(1.2, .20, .02) * (x.x * b.smooth(.5, .9, a) * .25)
        A = A * (1. - cr * .7)
    elif m == 21:
        im = b.node('ShaderNodeTexImage', image=sheet, interpolation='Cubic', extension='EXTEND')
        u = b.vec(x.x + b.clamp(uv.x) * x.z, 1. - (x.y + b.clamp(uv.y) * xw), 0.)
        b.put(im.inputs[0], u)
        c = S(b, im.outputs[0], True)
        c, k = c * c, b.node_info().x
        E, A, gloss, alpha = c * b.max(k - 1., 0.), c * b.min(k, 1.), .35, b.step(.4, S(b, im.outputs[1]))
    elif m == 22:
        s = fr(P.y * x.x + x.y)
        k = b.smooth(.47, .53, s) * b.smooth(1., .94, s)
        A = b.mix((.90, .87, .80), A, k)
        bump, gloss = [(b.fbm(L * 12.) * .03, .55)], .05
    elif m == 25:
        q = P * b.mix(1., x.x, b.step(0., x.x))
        q = b.mix(b.mix(q, b.vec(q.z, q.y, q.x), b.step(.25, x.y)), b.vec(q.y, q.x, q.z), b.step(.5, x.y))
        a = b.fbm(q * (1.2, 16., 16.) + x.z * 9.)
        A = A * (.55 + a * .95)
        bump, gloss = [(a * .010, .8)], .22
    else:
        A = A * (.90 + .2 * b.fbm(P * 6. + x.y))
        bump, gloss = [(b.fbm(P * 12.) * .008, .6)], .12 + x.x

    if glass:                                    # стекло: прозрачное прямо, зеркальное вскользь
        lw = b.node('ShaderNodeLayerWeight')
        alpha = b.clamp(xw + b.pow(S(b, lw.outputs['Facing']), 4.) * .75)
    p = b.node('ShaderNodeBsdfPrincipled')
    k = ao if not isinstance(ao, S) else b.mix(1., ao, .45)  # часть затенения складок уже запечена в модели
    b.put(p.inputs['Base Color'], b.min(b.max(A * k, 0.), .95))
    b.put(p.inputs['Metallic'], metal)
    b.put(p.inputs['Roughness'], b.max(.93 - gloss * .9, .04) if isinstance(gloss, S) else max(.93 - gloss * .9, .04))
    p.inputs['Subsurface Weight'].default_value = sss
    p.inputs['Subsurface Radius'].default_value = (1., .45, .25)
    p.inputs['Subsurface Scale'].default_value = .05
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = .06
    if E is not None:
        b.put(p.inputs['Emission Color'], E)
        p.inputs['Emission Strength'].default_value = 1
    if alpha is not None:
        b.put(p.inputs['Alpha'], alpha)
    last = None
    for h, k in bump:
        n = b.node('ShaderNodeBump')
        b.put(n.inputs['Height'], h)
        b.put(n.inputs['Distance'], k)
        if last:
            b.t.links.new(last.outputs[0], n.inputs['Normal'])
        last = n
    if last:
        b.t.links.new(last.outputs[0], p.inputs['Normal'])
        b.t.links.new(last.outputs[0], p.inputs['Coat Normal'])
    if alpha is None:
        # Дымка по расстоянию от камеры
        lp, cd, em, mx = b.node('ShaderNodeLightPath'), b.node('ShaderNodeCameraData'), b.node('ShaderNodeEmission'), b.node('ShaderNodeMixShader')
        den = b.node('ShaderNodeValue')
        fog_nodes.append((em, den))
        k = 1. - b.f('EXPONENT', S(b, cd.outputs['View Distance']) * S(b, den.outputs[0]) * -1.)
        b.put(mx.inputs[0], k * S(b, lp.outputs['Is Camera Ray']))
        b.t.links.new(p.outputs[0], mx.inputs[1])
        b.t.links.new(em.outputs[0], mx.inputs[2])
        p = mx
    b.t.links.new(p.outputs[0], b.node('ShaderNodeOutputMaterial').inputs[0])
    return mat


def add_light(b, col, cover):
    """Свет поверх фона: cover — насколько закрывает то, что сзади"""
    tr, em, ad = b.node('ShaderNodeBsdfTransparent'), b.node('ShaderNodeEmission'), b.node('ShaderNodeAddShader')
    q = 1. - cover if isinstance(cover, S) else 1.
    b.put(tr.inputs[0], b.wide(q))
    b.put(em.inputs[0], col)
    b.t.links.new(tr.outputs[0], ad.inputs[0])
    b.t.links.new(em.outputs[0], ad.inputs[1])
    b.t.links.new(ad.outputs[0], b.node('ShaderNodeOutputMaterial').inputs[0])


def puff_material(kind):
    """0 дым и огонь, 1 вспышка, 2 искра, 3 капля, 4 пузырь, 5 кольцо"""
    mat = bpy.data.materials.new(f'puff{kind}')
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    b = B(mat.node_tree)
    q, c, a0, k = b.attr('q'), b.attr('pc', out='Color'), b.attr('pa', out='Fac', vec=False), b.attr('pk')   # pk: зерно, жар, время
    r = b.length(q)
    if kind == 0:
        n = b.fbm(b.vec(q.x * 1.5, q.y * 1.5, k.x * 9. + k.z * .12))
        n2 = b.fbm(b.vec(q.x * 3.9 + n * 1.6, q.y * 3.9 + n * 1.6, k.x * 5.))
        d = 1. - r + (n - .5) * 1.15 + (n2 - .5) * .45
        a = b.smooth(.10, .60, d) * b.smooth(1., .75, r)
        N = b.norm(b.vec(q.x + (n - .5) * 1.3, q.y + (n2 - .5) * 1.3, b.f('SQRT', b.max(1. - r * r, 0.)) + .12))
        l = b.dot(N, b.attr('ps')) * .5 + .5
        h = k.y
        ht = b.max(b.min(h * (d * 1.1 + .30) + (n2 - .5) * h * .9, 1.4), 0.)
        fire = b.mix(b.mix((.55, .03, .004), (3.4, .80, .07), b.smooth(.08, .48, ht)), (8., 4.4, 1.3), b.smooth(.65, 1.25, ht)) * (b.smooth(.02, .22, ht) * .42)
        lit = b.attr('p1', out='Color') * (l * l * .75) + b.attr('p2', out='Color')
        col = c * lit * ((.55 + n * .8) * b.smooth(.7, 0., h)) + fire
        over = a * a0
    elif kind == 1:
        a = b.max(1. - r, 0.)
        a = a * a * a * .8 + b.max(1. - b.abs(q.x * q.y) * 90. - r, 0.) * k.y
        col, over = c, 0.
    elif kind == 2:
        a = b.smooth(1., 0., b.abs(q.x)) * b.smooth(1., .1, b.abs(q.y))
        a, col, over = a * a, c, 0.
    elif kind == 3:
        a = b.smooth(1., .5, r) * .8
        hi = b.smooth(.35, .1, b.length(q - (-.25, .35, 0.)))
        col = c * (b.attr('p2', out='Color') + b.attr('p1', out='Color') * .4) + b.attr('p1', out='Color') * (hi * .5)
        over = a * a0
    elif kind == 4:
        a = b.smooth(.72, .97, r) * b.smooth(1., .97, r) * .8 + b.smooth(.20, .10, b.length(q - (-.35, .42, 0.))) + b.step(r, 1.) * .05
        col, over = c, a * a0
    else:
        a = b.smooth(.84, .96, r) * b.smooth(1., .96, r)
        col, over = c, 0.
    add_light(b, col * b.clamp(a * a0), over)
    return mat


def beam_material():
    mat = bpy.data.materials.new('beam')
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    b = B(mat.node_tree)
    g = b.node('ShaderNodeNewGeometry')
    f = b.pow(b.abs(b.dot(S(b, g.outputs['Normal'], True), S(b, g.outputs['Incoming'], True))), 1.6)
    v, x = b.clamp(b.attr('tuv').y), b.attr('x', 'OBJECT')
    n = b.fbm(S(b, g.outputs['Position'], True) * 1.3)
    a = f * b.smooth(0., .05, v) * b.pow(1. - v, b.max(x.x, .01)) * (.55 + n * .9)
    add_light(b, b.node_info() * a, 0.)
    return mat
