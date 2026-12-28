"""Проявка кадра: свечение, хроматика, рывки камеры, шторка, цвет — как в шейдере final"""
import numpy as np
import OpenImageIO as oiio


def half(a):
    h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    a = a[:h, :w]
    return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) * .25


def soft(a):
    for ax in (0, 1):
        p = np.take(a, [0], ax), np.take(a, [-1], ax)
        q = np.concatenate([p[0], p[0], a, p[1], p[1]], ax)
        s = lambda i: np.take(q, range(i, i + a.shape[ax]), ax)
        a = (s(0) + s(4) + 4 * (s(1) + s(3)) + 6 * s(2)) / 16
    return a


def sample(a, x, y):
    h, w = a.shape[:2]
    x, y = np.clip(x * w - .5, 0, w - 1.001), np.clip(y * h - .5, 0, h - 1.001)
    i, j = x.astype(np.int32), y.astype(np.int32)
    fx, fy = (x - i)[..., None], (y - j)[..., None]
    return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy


def grow(a, h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return sample(a, (x + .5) / w, (y + .5) / h)


def bloom(c):
    m, ups = half(c), []
    top = m.max(-1, keepdims=True)
    m = m * (np.clip((top - 1.0) / 1.6, 0, 1) * .9 + .02)
    m = np.minimum(m / (1 + top * .10), 10)
    for _ in range(5):
        ups.append(soft(m)); m = half(m)
    out = soft(m)
    for a in reversed(ups):
        out = a + grow(out, *a.shape[:2]) * .9
    return grow(out, *c.shape[:2])


def whip(t, cuts):
    w = 0
    for i, cut in enumerate(cuts):
        d = t - cut
        q = max(0, 1 + d / .11) ** 2 if d < 0 else max(0, 1 - d / .16) ** 2
        if q > 0: w = (-1 if i % 2 else 1) * q * .32
    return w


def develop(src, dst, fr, film):
    im = oiio.ImageBuf(src).get_pixels(oiio.FLOAT)[..., :3]
    im = np.nan_to_num(im)[::1]
    if film.get('bake'):
        # Для игры: только свет сцены, сжатый x / (1 + x). Свечение, цвет и рывки камеры добавит движок поверх слова
        v = np.maximum(im, 0)
        return save((v / (1 + v)) ** (1 / 2.2), dst)
    H, W = im.shape[:2]; asp = W / H; p, t = fr['post'], fr['t']
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    ux, uy = (x + .5) / W, (y + .5) / H                       # uy сверху вниз
    cx, cy = ux - .5, uy - .5
    r2 = cx * cx + cy * cy
    sx, sy = ux.copy(), uy.copy()
    ring = p.get('ring') or [0, 0, 0, 0]
    if ring[3] > 0:
        qx, qy = (ux - ring[0]) * asp, uy - (1 - ring[1]); d = np.hypot(qx, qy)
        k = np.exp(-((d - ring[2]) * 9) ** 2) * ring[3] * .06 / np.maximum(d, .001)
        sx -= qx * k; sy -= qy * k
    gl = p.get('glitch') or 0
    if gl:
        rows = (uy * 26).astype(int); rnd = np.random.default_rng(int(t * 14)); on, sh = rnd.random(27), rnd.random(27) - .5
        sx += (sh * (on > .72))[rows] * gl * .16
    ca = (p.get('ca', 1)) * r2 * .010 + gl * .012
    z = (p.get('zoom') or 0) * np.clip(r2 / .2, 0, 1)
    wx, wy = whip(t, film['cuts']) + (p.get('whip') or [0, 0])[0] - cx * z, -cy * z
    n = 24 if np.abs(wx).max() + np.abs(wy).max() > 1e-3 else 1
    if n == 1 and gl == 0 and not ring[3] > 0:
        col = np.stack([sample(im[..., i:i + 1], sx + s * cx * ca, sy + s * cy * ca)[..., 0] for i, s in ((0, -1), (1, 0), (2, 1))], -1)
    else:
        col = np.zeros_like(im); j = np.random.default_rng(int(t * 1000)).random((H, W)).astype(np.float32) if n > 1 else .5
        for i in range(n):
            q = (i + j) / n - .5
            col += sample(im, sx + wx * q, sy + wy * q)
        col /= n
    col = col + bloom(im) * (p['bloom'] if p.get('bloom') is not None else .16) * .8
    col *= np.array(p.get('tint') or [1, 1, 1], np.float32)
    v = col * (fr['world'].get('expo') or .95)
    v = np.clip(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14), 0, 1)
    lum = (v @ np.array([.3, .59, .11], np.float32))[..., None]
    sat = p['sat'] if p.get('sat') is not None else 1.1
    v = np.clip(lum + (v - lum) * sat, 0, 1)
    v = v + (v * v * (3 - 2 * v) - v) * .30
    v *= (1 - r2 * (p['vignette'] if p.get('vignette') is not None else .6))[..., None]
    fl = min(1, max(0, p.get('flash') or 0))
    v = (v + (1 - v) * fl) * (p['fade'] if p.get('fade') is not None else 1)
    ir = p.get('iris')
    if ir and ir[2] < 2:
        d = np.hypot((ux - ir[0]) * asp, uy - (1 - ir[1]))
        v *= np.clip((ir[2] - d) / .008, 0, 1)[..., None]
    bars = p.get('bars') or 0
    if bars: v *= ((uy > bars) & (uy < 1 - bars))[..., None]
    save(np.clip(v, 0, 1) ** (1 / 2.2), dst)


def save(v, dst):
    H, W = v.shape[:2]
    out = oiio.ImageBuf(oiio.ImageSpec(W, H, 3, oiio.UINT8))
    out.set_pixels(oiio.ROI(0, W, 0, H, 0, 1, 0, 3), v.astype(np.float32).copy())
    out.specmod().attribute('CompressionQuality', 95)
    if not out.write(dst): raise RuntimeError(out.geterror())


def icon(src, dst, fr, film):
    """Картинка карты: прозрачный фон, без виньетки и свечения"""
    im = np.nan_to_num(oiio.ImageBuf(src).get_pixels(oiio.FLOAT)); a = np.clip(im[..., 3:4], 0, 1)
    v = np.maximum(im[..., :3] / np.maximum(a, 1e-4), 0) * (fr['world'].get('expo') or .95)
    v = np.clip(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14), 0, 1)
    lum = (v @ np.array([.3, .59, .11], np.float32))[..., None]
    v = np.clip(lum + (v - lum) * 1.12, 0, 1) ** (1 / 2.2)
    H, W = v.shape[:2]
    spec = oiio.ImageSpec(W, H, 4, oiio.UINT8)
    spec.channelnames, spec.alpha_channel = ('R', 'G', 'B', 'A'), 3
    spec.attribute('oiio:UnassociatedAlpha', 1)
    out = oiio.ImageBuf(spec)
    out.set_pixels(oiio.ROI(0, W, 0, H, 0, 1, 0, 4), np.concatenate([v, a], -1).astype(np.float32).copy())
    if not out.write(dst): raise RuntimeError(out.geterror())
