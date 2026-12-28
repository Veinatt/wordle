/* Картинки карт: каждый кадр — одна карта, фон прозрачный. Рисует Blender, см. cards.sh; края обрезаются по картинке уже после рендера. Порядок кадров — порядок имён в CARDS */
import * as K from "/fun/film/kit.js";
import { tile, cat, crab, present, limb } from "/fun/film/actors.js";
import { make } from "/fun/film/cast.js";
import { sculpt, sdf } from "/fun/film/sculpt.js";
const { TAU, M, MAT, C, lin, put, tileMoves, lerp, hash } = K;
import { pane as glass } from "/fun/film/scene.js";
const { box, trs, mul, at } = M, { sin, cos, abs, max, min, hypot, PI } = Math, { egg, cap } = sdf;

const G = MAT.gloss, MET = MAT.metal, GLOW = MAT.glow;
const smin = (a, b, k) => { const h = min(1, max(0, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };

/* ---- Модели, которых в мультиках нет ---- */
export const MODELS = {
    // Щит: золотой обод, синее поле, выпуклый
    shield: () => sculpt((x, y, z, col) => {
        const w = y > .15 ? .82 + .06 * y : .85 * Math.sqrt(max(0, 1 - ((.15 - y) / 1.22) ** 2)) ** 1.15, side = max(abs(x) - w, y - .92 + .10 * cos(x * 3.4)) * .8, dome = .26 - .20 * (x * x + y * y * .6), rim = side > -.15, d = max(side, abs(z - dome + .10) - (rim ? .15 : .09)) - .03;
        return col ? [d, ...(rim ? C.gold : x * y > 0 ? lin(0x2f7de0) : lin(0x1f58b8))] : d;
    }, [-1.05, -1.2, -.5], [1.05, 1.1, .6], 90, G, .06),
    boomerang: () => sculpt((x, y, z, col) => {
        const a = cap([0, .55, 0], [-.85, -.55, 0], .25, .17)(x, y, z * 2.2), b = cap([0, .55, 0], [.85, -.55, 0], .25, .17)(x, y, z * 2.2), d = smin(a, b, .16) * .6, q = hypot(x, y - .55);
        return col ? [d, ...(q > .62 && q < .78 ? C.cream : q > .92 && q < 1.02 ? C.cream : q > .78 && q < .92 ? C.red : lin(0xe08a2e))] : d;
    }, [-1.15, -.85, -.25], [1.15, .9, .25], 90, G, .04),
    mask: () => sculpt((x, y, z, col) => {
        const face = hypot(x / .80, (y - .05) / (y > 0 ? .85 : 1.05), z / .55), shell = max(abs(face - 1) * .5 - .055, -z + .02), eye = hypot((abs(x) - .33) / .22, (y - .20 - .10 * cos((abs(x) - .33) * 7)) / .10) - 1, mouth = max(abs(hypot(x, y + .06) - .46) - .085, y + .20), d = max(shell, -min(eye * .10, mouth));
        return col ? [d, ...(hypot(abs(x) - .52, y + .10) < .17 ? C.pink : C.cream)] : d;
    }, [-.95, -1.15, -.05], [.95, 1.05, .70], 100, G, .05),
    brain: () => sculpt((x, y, z, col) => {
        const e = (hypot(x / 1.0, y / .78, z / .85) - 1) * .75, n = abs(sin(x * 9 + sin(y * 7) * 1.6) * sin(y * 8 + sin(x * 5 + z * 4) * 1.8 + z * 5)), split = Math.exp(-((x / .055) ** 2)), d = e + .05 * (1 - n ** .5) + split * .10;
        return col ? [d, ...lin(n < .16 || split > .4 ? 0xc94f78 : 0xf594ac)] : d;
    }, [-1.1, -.9, -1], [1.1, .95, 1], 96, G, .07),
    alien: () => sculpt([
        { f: egg([0, .20, 0], [.82, .74, .66]), col: lin(0x7ed957) }, { f: egg([0, -.45, .08], [.42, .50, .40]), k: .30, col: lin(0x7ed957) },
        { f: cap([.30, .80, 0], [.55, 1.10, 0], .05, .04), k: .06, mir: true, col: lin(0x7ed957) }, { f: egg([.56, 1.12, 0], [.12, .12, .12]), mir: true, col: lin(0xf7e24b) },
        { f: egg([0, -.52, .47], [.17, .035, .10]), sub: true, k: .03, col: C.mouth }
    ], [-1, -1.05, -.8], [1, 1.3, .8], 96, G, .06),
    // Волна: гребень загибается вправо, по краю пена
    wave: () => {
        const foam = Array.from({ length: 15 }, (_, i) => { const a = lerp(2.0, .42, i / 14); return [-.12 + cos(a) * .98, -.12 + sin(a) * .98, .26 * sin(i * 4.1), .13 + .07 * i / 14]; }).concat([[.86, .16, .12, .15], [.72, .08, -.15, .13], [.98, .02, .02, .09]]);
        return sculpt((x, y, z, col) => {
            const hole = hypot(x - .40, y + .10), body = max(hypot(x + .12, y + .12) - .98, .60 - hole), base = max(hypot(x * .74, (y + .98) * 1.3) - .80, -y - .98);
            const flat = smin(body, base, .10), q = [max(flat + .10, 0), max(abs(z) - .34, 0)], d = min(max(flat + .10, abs(z) - .34), 0) + hypot(...q) - .10;
            let f = 9; for (const b of foam) f = smin(f, hypot(x - b[0], y - b[1], z - b[2]) - b[3], .05);
            const e = min(d, f);
            return col ? [e * .8, ...(f < d ? [.92, .96, 1] : (hole * 4.2 + 9) % 1 < .24 ? lin(0x7fd4f7) : lin(0x1c7fd0))] : e * .8;
        }, [-1.35, -1.12, -.6], [1.35, 1.2, .6], 110, G, .04);
    },
    horn: () => make(G, m => {                      // раструб рупора вдоль y
        m.lathe([[.17, -.75], [.20, -.35], [.34, .10], [.62, .55], [.84, .74], [.88, .80], [.82, .80], [.58, .52], [.28, .06], [.0, -.1]], C.red, 48);
    }),
    bristle: () => make(MAT.leather, m => m.grid(64, 12, (u, v) => {
        const a = u * TAU, r = lerp(.16, .56, v ** .8) * (1 + .07 * sin(a * 16) * v), y = -v * (.92 + .06 * sin(a * 7));
        return [sin(a) * r * 1.35, y, cos(a) * r * .62];
    }, lin(0xf2b936), () => [0, -.4, 0])),
    // Диск лицом к зрителю, вдоль z
    disc: () => make(G, m => { const P = [[0, .5], [.92, .5], [1, .3], [1, -.3], [.92, -.5], [0, -.5]]; m.grid(56, 5, (u, v) => { const [q, z] = P[Math.round(v * 5)], a = u * TAU; return [cos(a) * q, sin(a) * q, z]; }, [1, 1, 1], () => [0, 0, 0]); })
};

/* ---- Помощники ---- */
const S = (x, y, z, r, c, mat = G, q) => put("ball", trs(x, y, z, 0, 0, 0, r), c, mat, q), bar = (a, b, r, c, mat = G, q) => { put("tube", limb(a, b, r), c, mat, q); S(...a, r, c, mat, q); S(...b, r, c, mat, q); };
const eye = (x, y, z, r, look = [0, 0]) => put("ball", trs(x, y, z, 0, 0, 0, r), [.06, .06, .08], MAT.eye, [look[0], look[1], .5, 0]);
const letter = (ch, m, c = C.white, mat = G, q = [.12, 0, 0, 0]) => put("@" + ch, m, c, mat, q);
const block = (m, ch, c = C.ok) => { put("tile", m, c); if (ch) letter(ch, mul(m, box(0, -.02, .41, .62, .62, .55))); };
// Стрелка: дуга и наконечник
const arrow = (pts, r, c) => {
    for (let i = 1; i < pts.length - 1; i++) bar(pts[i - 1], pts[i], r, c);
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    put("cone", limb(a, b, r * 2.5), c, G);
};
const arc = (R, a, b, n = 14, z = 0, k = 1) => Array.from({ length: n }, (_, i) => { const q = lerp(a, b, i / (n - 1)); return [cos(q) * R, sin(q) * R * k, z]; });
const headOf = (H, jaw, look = [0, 0]) => {
    const J = trs(0, -.05, .10, jaw * .62), h = (n, m, c, mat, x) => put(n, mul(H, m), c, mat, x);
    h("rexHead", M.trs(0, 0, 0));
    h("rexJaw", J);
    h("ball", mul(J, box(0, .035, .46, .105, .030, .36, -.10, 0)), C.tongue, MAT.jelly);
    for (const s of [1, -1]) {
        h("ball", trs(s * .170, .295, .405, 0, s * .22, 0, .096), [.95, .55, .05], MAT.eye, [-s * .16 + look[0], look[1], .42, 1]);
        h("lid", trs(s * .170, .295, .405, -.75, s * .22, 0, .100), C.rex2, MAT.scales);
    }
    return J;
};

/* ---- Карты ---- */
export const CARDS = {
    shield() {
        const T = trs(0, 0, 0, -.06, -.42, .05);
        put("shield", T);
        letter("В", mul(T, box(0, -.02, .20, .80, .80, .5)), C.gold, MET, [.2, 0, 0, 0]);
    },
    bounce() {
        put("boomerang", trs(.05, .05, 0, -.25, .35, -.35, 1.0));
        arrow(arc(1.08, 3.5, 5.6, 14, .1), .055, C.white);
    },
    letter() {
        const T = trs(0, 0, 0, .05, -.35, -.62, 1);
        block(mul(T, box(0, .62, 0, .92, .92, .62)), "А");
        const t = (n, m, c = C.gold, mat = MET) => put(n, mul(T, m), c, mat, [.2, 0, 0, 0]);
        t("tube", box(0, -1.12, 0, .13, 1.35, .13));
        t("hoop", box(0, .10, 0, .20, .55, .20));
        t("box", box(.27, -1.00, 0, .42, .17, .17));
        t("box", box(.22, -.68, 0, .32, .17, .17));
    },
    xray() {
        const T = trs(0, 0, 0, -.1, -.25, .62);
        letter("Ж", box(-.16, .32, -.22, 1.0, 1.0, .5, 0, -.1), C.ok);
        put("hoop", mul(T, box(0, .36, 0, .74, 1.1, .74, PI / 2)), C.gold, MET, [.2, 0, 0, 0]);
        glass("disc", mul(T, box(0, .36, 0, .72, .72, .05, 0, 0, 0)), [.5, .85, 1], [0, 0, 0, .16]);
        put("tube", mul(T, box(0, -1.22, 0, .13, .82, .13)), C.red, G);
        put("tube", mul(T, box(0, -.48, 0, .10, .14, .10)), C.gold, MET, [.2, 0, 0, 0]);
    },
    broom() {
        const T = trs(-.05, .02, 0, .1, -.3, -.62);
        put("tube", mul(T, box(0, -.20, 0, .075, 1.45, .075)), lin(0xb87333), MAT.wood);
        put("bristle", mul(T, trs(0, -.18, 0)));
        for (const y of [-.20, -.34]) put("hoop", mul(T, box(0, y, 0, y < -.3 ? .38 : .25, 1.1, .19)), C.red, G);
        for (const [x, y, k] of [[.62, -.88, .30], [.95, -.45, .22]]) block(box(x, y, .3, k, k, k, .3, .4, x), "", C.miss);
    },
    ask() {
        const T = trs(0, -.18, 0, .18, -.42, 0), r = C.red;
        put("box", mul(T, box(0, -.52, 0, 1.55, .42, 1.0)), r, G);
        put("box", mul(T, box(0, -.20, -.10, 1.15, .50, .72)), r, G);
        put("disc", mul(T, box(0, -.22, .32, .40, .40, .12, -.32)), C.cream, G);
        put("disc", mul(T, box(0, -.20, .39, .17, .17, .10, -.32)), r, G);
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put("ball", mul(T, trs(cos(a) * .28, -.22 + sin(a) * .27, .385 + sin(a) * -.08, 0, 0, 0, .052)), C.ink, G); }
        for (const s of [1, -1]) { put("tube", mul(T, box(s * .38, .02, -.10, .07, .18, .07)), C.steel, MET); put("ball", mul(T, box(s * .78, .30, -.10, .30, .26, .30)), r, G); }
        const p = arc(1, .35, PI - .35, 9, -.10, .36).map(q => at(T, [q[0] * .82, q[1] + .22, q[2]]));
        for (let i = 1; i < p.length; i++) bar(p[i - 1], p[i], .135, r);
    },
    dice() {
        const die = (T, c, pip) => {
            put("box", T, c, G);
            const F = [[1, [[0, 0]]], [3, [[-.25, -.25], [0, 0], [.25, .25]]], [6, [[-.24, -.27], [-.24, 0], [-.24, .27], [.24, -.27], [.24, 0], [.24, .27]]]];
            F.forEach(([n, l], k) => l.forEach(([a, b]) => put("ball", mul(T, k === 0 ? box(a, .49, b, .15, .05, .15) : k === 1 ? box(a, b, .49, .10, .10, .05) : box(.49, b, a, .05, .10, .10)), n === 1 ? C.red : pip, G)));
        };
        die(box(-.38, -.32, .1, 1.02, 1.02, 1.02, .42, -.50, .10), C.cream, C.ink);
        die(box(.55, .52, -.2, .84, .84, .84, .5, -.9, .35), lin(0xe8483c), C.white);
    },
    only() {
        const T = trs(-.18, .12, 0, .95, 0, -.35);
        put("hoop", mul(T, box(0, 0, 0, .82, 1.5, .82)), C.gold, MET, [.2, 0, 0, 0]);
        for (let i = 1; i < 6; i++) { const a = i / 6 * PI / 2; put("hoop", mul(T, box(0, -sin(a) * .72, 0, cos(a) * .80, .30, cos(a) * .80)), C.steel, MET); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * PI, p = Array.from({ length: 9 }, (_, j) => { const q = lerp(0, PI, j / 8); return at(T, [cos(q) * cos(a) * .80, -sin(q) * .72, cos(q) * sin(a) * .80]); }); for (let j = 1; j < 9; j++) put("tube", limb(p[j - 1], p[j], .014), C.steel, MET); }
        put("tube", mul(T, box(.82, 0, 0, .085, .85, .085, 0, 0, -PI / 2)), C.red, G);
        block(mul(T, box(-.05, .10, .0, .56, .56, .56, -.75, .1, .30)), "О");
        block(box(-.62, -.88, .4, .26, .26, .26, .3, .5, .4), "", C.miss); block(box(.05, -1.0, .4, .22, .22, .22, .3, -.5, -.2), "", C.miss);
    },
    mask() {
        put("mask", trs(.30, .16, -.15, 0, -.30, -.16, .82), C.near);
        put("mask", trs(-.24, -.10, .35, -.04, .24, .12, .92));
        for (const s of [1, -1]) for (let i = 0; i < 4; i++) bar([-.24 + s * (.74 + i * .10), .10 - i * .24, .30], [-.24 + s * (.74 + (i + 1) * .10 + (i % 2) * .08), -.14 - i * .24, .30], .055, C.red);
    },
    rewind() {
        put("disc", box(0, 0, -.12, 1.08, 1.08, .26, 0, 0, 0), lin(0x1b8f86), G);
        put("disc", box(0, 0, .02, .94, .94, .10), C.teal, G);
        for (const x of [-.62, .06]) put("cone", mul(box(x + .56, 0, .18, 1, 1, .32), mul(trs(0, 0, 0, 0, 0, PI / 2), box(0, 0, 0, .54, .66, .54))), C.white, G);
    },
    swap() {
        block(box(-.52, .02, 0, .84, .84, .84, .10, .30, .06), "А", C.ok);
        block(box(.52, -.02, 0, .84, .84, .84, .10, -.30, -.06), "Я", C.near);
        arrow(arc(.98, 2.55, .52, 14, .1, .98), .072, C.white);
        arrow(arc(.98, 2.55 + PI, .52 + PI, 14, .1, .98), .072, C.white);
    },
    steal() {
        const T = trs(.08, -.15, 0, 0, 0, .10);
        put("box", box(-.12, .42, -.08, .92, 1.20, .10, 0, .22, .22), C.gold, MET, [.2, 0, 0, 0]);
        put("box", box(-.11, .42, -.06, .80, 1.08, .10, 0, .22, .22), lin(0x2f8f4a), G);
        letter("В", box(-.10, .62, .03, .56, .56, .3, 0, .22, .22), C.gold, MET, [.2, 0, 0, 0]);
        put("fist", mul(T, trs(.0, -.48, .02, .12, -.35, .05, 6.0)), [.10, .10, .13]);
        put("tube", mul(T, box(.0, -1.10, .0, .33, .60, .30)), C.ink, MAT.cloth);
        put("hoop", mul(T, box(.0, -.52, .0, .33, 1.4, .30)), C.red, G);
    },
    drunk() {
        const T = trs(-.14, -.10, 0, .14, -.35, .16);
        put("tube", mul(T, box(0, -.86, 0, .60, 1.42, .60)), [1.0, .52, .05], G);
        for (const y of [-.86, .52]) put("hoop", mul(T, box(0, y, 0, .60, 1.3, .60)), C.cream, G);
        put("hoop", mul(T, box(.70, -.18, 0, .36, 2.2, .44, PI / 2, 0, 0)), C.cream, G);
        for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .50 * Math.sqrt((i + .5) / 13); put("ball", mul(T, trs(cos(a) * r, .64 + hash(i) * .14, sin(a) * r, 0, 0, 0, .23)), [.95, .93, .86], G); }
        put("ball", mul(T, trs(.12, .38, .56, 0, 0, 0, .15)), [.95, .93, .86], G); put("ball", mul(T, trs(.12, .22, .58, 0, 0, 0, .10)), [.95, .93, .86], G);
        eye(-.36, .02, .60, .19, [.25, .2]); eye(.06, -.04, .66, .19, [-.25, -.2]);
        bar([-.28, -.44, .60], [-.12, -.50, .66], .035, C.mouth); bar([-.12, -.50, .66], [.06, -.42, .66], .035, C.mouth);
    },
    runner() {
        tile(trs(.02, -1.10, 0, 0, .62, 0, 1.75), "", { ...tileMoves.run(1.1), t: 0, lean: .12, side: -.10, fear: .5, look: [.2, 0], blink: 0 }, { col: C.ok });
        const B = trs(.03, .06, 0, .10, .66, -.08);
        arrow([[.28, .24, .60], [.28, -.08, .60], [.10, -.08, .60], [-.10, -.08, .60], [-.34, -.08, .60]].map(p => at(B, p)), .055, C.white);
        for (const [x, y, l] of [[-1.15, .35, .34], [-1.22, .02, .46], [-1.12, -.30, .30]]) bar([x, y, -.1], [x + l * .75, y, -.1], .035, C.white);
    },
    dark() {
        const T = mul(trs(.05, 0, 0, .10, .50, 0), trs(0, 0, 0, 0, 0, .85)), t = (n, m, c, mat = G, q) => put(n, mul(T, m), c, mat, q);
        t("tube", box(0, -1.15, 0, .25, 1.15, .25), C.ink); t("tube", box(0, 0, 0, .29, .20, .29), C.red); t("horn", box(0, .45, 0, .62, .62, .62), C.near);
        for (const y of [-1.0, -.85, -.70]) t("hoop", box(0, y, 0, .25, .6, .25), C.gray);
        t("disc", mul(box(0, .90, 0, .50, .06, .50), trs(0, 0, 0, PI / 2)), [1, .86, .35], GLOW, [2.6, 0, 0, 0]);
        t("ball", box(.0, -.35, .25, .08, .13, .06), C.red);
    },
    flood() { put("wave", trs(0, .02, 0, .05, -.28, 0, .92)); for (const [x, y, r] of [[-1.02, .62, .09], [-.80, .95, .07], [1.0, .75, .08]]) S(x, y, .2, r, lin(0x5cc3f2)); },
    ice() {
        const T = trs(0, 0, 0, .34, -.52, .06);
        block(mul(T, box(0, 0, 0, .92, .92, .92)), "Л", C.near);
        glass("box", mul(T, box(0, 0, 0, 1.46, 1.46, 1.46)), [.20, .72, 1], [0, 0, 0, .24]);
        for (const [x, z, a, b] of [[-.40, .42, .52, .40], [.20, .30, .62, .50], [.46, -.30, .40, .44], [-.30, -.35, .55, .42]]) put("ball", mul(T, box(x, .74, z, a, .13, b)), [.92, .97, 1], G);
        for (const [x, h] of [[-.58, .34], [-.36, .20], [.40, .22], [.60, .40]]) put("cone", mul(T, box(x, .72, .74, .13, -h, .10)), [.80, .94, 1], G);
    },
    ads() {
        const T = mul(trs(-.10, .02, 0, .12, .62, 0), trs(0, 0, 0, 0, 0, -1.05)), t = (n, m, c, mat = G, q) => put(n, mul(T, m), c, mat, q);
        t("horn", box(0, 0, 0, 1.0, 1.0, 1.0), C.white); t("tube", box(0, -.92, 0, .22, .36, .22), C.cream); t("hoop", box(0, .79, 0, .86, 1.2, .86), C.cream);
        bar(at(T, [.12, -.45, 0]), at(T, [.62, -.55, 0]), .09, C.ink);
        for (const [a, r] of [[.75, 1.18], [.35, 1.24], [-.05, 1.18]]) bar([cos(a) * r * .86, sin(a) * r * .86, .3], [cos(a) * r, sin(a) * r, .3], .055, C.yellow);
    },
    mirror() {
        const T = trs(0, 0, 0, 0, -.22, -.10);
        put("hoop", mul(T, box(0, .30, 0, .74, 1.5, .84, PI / 2)), C.pink, G);
        put("disc", mul(T, box(0, .30, -.02, .73, .83, .06)), [.55, .78, .92], MET, [.0, 0, 0, 0]);
        letter("Я", mul(T, box(-.02, .30, .08, .86, .86, .3)), C.white); 
        put("tube", mul(T, box(0, -1.18, 0, .12, .66, .12)), C.pink, G); put("ball", mul(T, trs(0, -1.12, 0, 0, 0, 0, .18)), C.gold, MET);
        for (const [x, y] of [[.78, .98], [-.86, -.30]]) { bar([x - .13, y, .2], [x + .13, y, .2], .028, C.white); bar([x, y - .17, .2], [x, y + .17, .2], .028, C.white); }
    },
    flip() {
        tile(mul(trs(0, .92, 0, 0, -.28, PI, 1.62), trs(0, 0, 0)), "А", { t: 0, blink: 0, fear: .4, look: [0, .1], hl: [.24, .50, .1], hr: [.24, .50, .1], fl: [.05, .06, 0, 0], fr: [.05, .02, .1, 0] }, { col: C.ok });
        arrow(arc(1.10, .9, -.75, 10, .1), .06, C.white); arrow(arc(1.10, .9 + PI, -.75 + PI, 10, .1), .06, C.white);
    },
    tiny() {
        const c = lin(0x8a3b1e), T = trs(0, -.12, 0, .12, -.75, 0, .92), e = (x, y, z, a, b, d) => put("ball", mul(T, box(x, y, z, a, b, d)), c, G);
        e(0, .02, -.80, .44, .40, .58); e(0, .0, -.10, .28, .27, .36); e(0, .28, .52, .42, .40, .40);
        for (const s of [1, -1]) {
            for (let i = 0; i < 3; i++) { const z = .10 - i * .20, h = at(T, [s * .20, .0, z]), k = at(T, [s * .62, .30, z * 2.0 + .05]), f = at(T, [s * .92, -.66, z * 3.0]); bar(h, k, .05, c); bar(k, f, .042, c); }
            bar(at(T, [s * .14, .60, .60]), at(T, [s * .34, .98, .80]), .035, c); S(...at(T, [s * .34, .98, .80]), .07, c);
            const p = at(T, [s * .19, .40, .84]); eye(...p, .155, [0, 0]);
        }
        block(mul(T, box(0, 1.02, -.42, .62, .62, .62, .1, .3, .12)), "А");
        bar(at(T, [-.10, .12, .90]), at(T, [.10, .12, .90]), .03, C.mouth);
    },
    float() {
        put("ball", box(.08, .46, 0, .66, .76, .66, 0, 0, -.08), C.red, G); put("cone", box(.02, -.42, 0, .11, .16, .11), C.red, G);
        put("ball", box(-.18, .74, .52, .10, .17, .05, -.4, -.3, .5), [1, .8, .8], G);
        const p = [[.02, -.42, 0], [.10, -.56, 0], [-.02, -.70, 0], [.04, -.80, 0]]; for (let i = 1; i < 4; i++) bar(p[i - 1], p[i], .022, C.white);
        block(box(.03, -1.0, .05, .48, .48, .48, .15, -.3, .16), "А");
    },
    alien() {
        const T = trs(0, -.05, 0, 0, -.18, 0, .98); put("alien", T);
        for (const s of [1, -1]) { put("ball", mul(T, box(s * .36, .16, .50, .25, .35, .16, -.05, s * .35, s * .42)), [.01, .01, .02], G); put("ball", mul(T, box(s * .36 - .06, .30, .67, .06, .09, .04, 0, s * .3, 0)), C.white, G); }
    },
    ufo() {
        const T = trs(0, .38, 0, .30, 0, .14, .56);
        put("saucer", T);
        glass("ball", mul(T, box(0, .30, 0, .82, .86, .82)), [.55, .95, 1], [0, 0, 0, .24]);
        put("ball", mul(T, trs(0, .55, .05, 0, 0, 0, .42)), lin(0x7ed957), G); for (const s of [1, -1]) put("ball", mul(T, box(s * .16, .62, .40, .11, .16, .08)), [.01, .01, .02], G);
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; put("ball", mul(T, trs(cos(a) * 1.62, -.0, sin(a) * 1.62, 0, 0, 0, .14)), i % 2 ? [1, .3, .15] : [1, .8, .2], GLOW, [2, 0, 0, 0]); }
        glass("cone", box(-.06, -1.18, 0, .66, 1.75, .60), [.4, 1, .75], [0, 0, 0, .20]);
        block(box(-.08, -.66, .1, .46, .46, .46, .3, .5, .3), "А");
    },
    eat() {
        const H = trs(-.10, -.42, -.30, -.10, .55, 0, 1.45), J = headOf(H, 1.15, [.1, -.1]);
        block(mul(mul(H, J), box(0, .20, .52, .30, .30, .30, .2, .3, .2)), "Е", C.near);
        block(box(1.0, -.72, .5, .32, .32, .32, .3, -.4, .4), "Д", C.near);
        S(.86, .30, .5, .05, C.near); S(1.02, .02, .5, .06, C.near);
    },
    stomp() {
        const T = trs(-.05, -.42, 0, .10, -.42, 0, 2.6);
        put("rexFoot", T); put("limb", limb(at(T, [0, .12, -.03]), at(T, [0, .62, -.10]), .34), C.rex, MAT.scales);
        put("tile", box(.0, -.62, .12, 1.45, .34, 1.15, .10, -.42, 0), C.ok);
        for (const s of [1, -1]) eye(.05 + s * .32, -.64, .88, .17, [s * .2, .3]);
        for (const [x, y, a] of [[-1.08, -.36, .5], [1.08, -.36, -.5], [-1.14, -.76, 1.2], [1.14, -.76, -1.2]]) bar([x, y, .2], [x - sin(a) * .20, y + cos(a) * .20, .2], .045, C.yellow);
    },
    amnesia() {
        put("brain", trs(0, .10, 0, .12, -.45, 0, .95));
        eye(-.42, -.10, .82, .20, [.3, .2]); eye(.10, -.12, .92, .20, [-.3, .2]);
        for (const [x, y, k, r] of [[.86, .92, .26, .5], [-.95, .86, .22, -.4]]) block(box(x, y, .2, k, k, k, .3, .4, r), "", x > 0 ? C.ok : C.near);
        for (const x of [-.4, .1, .5]) S(x, -.86 + abs(x) * .1, .3, .07, lin(0x8ad4ff));
    },
    glitch() {
        const T = trs(0, -.08, 0, .12, -.30, .03), t = (n, m, c, mat = G, q) => put(n, mul(T, m), c, mat, q);
        t("box", box(0, -.05, -.18, 2.0, 1.50, .95), lin(0xc8642a)); t("box", box(-.20, -.03, .27, 1.40, 1.16, .12), C.ink);
        [0xf2f2f2, 0xf5d327, 0x27c8d8, 0x3fc04a, 0xd83ab8, 0xe03a30, 0x2f55d8].forEach((c, i) => { const w = 1.26 / 7; t("slab", box(-.83 + w * (i + .5), .10, .34, w, .72, .02), lin(c), GLOW, [1.0, 0, 0, 0]); t("slab", box(-.83 + w * (i + .5) + (i % 2 ? .05 : -.05), -.42, .34, w, .24, .02), lin([0x2f55d8, 0x15151a, 0xd83ab8, 0x15151a, 0x27c8d8, 0x15151a, 0xf2f2f2][i]), GLOW, [1.0, 0, 0, 0]); });
        t("slab", box(-.13, -.10, .36, 1.26, .07, .02), C.white, GLOW, [1.4, 0, 0, 0]);
        for (const y of [.36, -.02]) t("disc", box(.75, y, .32, .14, .14, .10), C.cream); for (const y of [-.36, -.48, -.60]) t("box", box(.75, y, .31, .28, .05, .05), C.ink);
        for (const s of [1, -1]) { bar(at(T, [s * .06, .66, -.2]), at(T, [s * .55, 1.22, -.2]), .035, C.steel, MET); S(...at(T, [s * .55, 1.22, -.2]), .08, C.red); t("box", box(s * .66, -.88, -.18, .20, .22, .5), C.ink); }
    },
    quake() {
        put("volcano", box(0, -1.0, 0, .235, .28, .235, .16));
        for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.3, r = .34 + (i % 3) * .20; S(sin(a) * r, .42 + cos(a) * r, .2 + (i % 2) * .15, .14 - (i % 3) * .025, i % 2 ? [1, .10, .01] : [1, .34, .02], GLOW, [.75, 0, 0, 0]); }
        for (const [x, y] of [[-.18, .05], [-.30, -.30], [.12, .10], [.22, -.18], [.36, -.50], [-.02, -.20]]) bar([x * .6, .34, .30], [x, y, .42 - y * .55], .075, [1, .12, .01], GLOW, [.8, 0, 0, 0]);
        for (const [x, y, r] of [[-.95, .42, .14], [.98, .30, .12], [.80, .85, .10]]) put("meteor", trs(x, y, .2, x, y, 0, r));
    },
    update() {
        const T = trs(0, 0, 0, .06, -.42, .10), t = (n, m, c, mat = G, q) => put(n, mul(T, m), c, mat, q);
        t("box", box(0, 0, 0, 1.85, 1.85, .22), lin(0x2f6fe0)); t("box", box(-.02, .62, .10, 1.10, .60, .08), C.steel, MET); t("box", box(.26, .62, .145, .24, .42, .03), lin(0x173a80));
        t("box", box(0, -.38, .10, 1.42, .92, .06), C.cream); arrow(arc(.27, 1.3, -3.9, 14, .19).map(p => at(T, [p[0], p[1] - .38, p[2]])), .05, C.ok);
    },
    crab() { crab(trs(0, -.78, 0, .10, -.22, 0, 1.22), { t: 0, up: 1, open: [.6, .3], blink: 0 }); },
    cat() { cat(trs(.05, -1.0, -.1, .05, -.55, 0, 1.35), { t: 0, sit: 1, blink: .2 }); },
    hole() {
        const T = trs(0, 0, 0, 1.02, 0, .25);
        for (let i = 0; i < 9; i++) { const q = i / 8; put("hoop", mul(T, box(sin(i) * .03, -q * .50, 0, lerp(1.06, .26, q), 2.2 - q, lerp(1.06, .26, q))), [lerp(.45, .06, q), lerp(.16, .01, q), lerp(.95, .22, q)], GLOW, [lerp(1.2, .8, q), 0, 0, 0]); }
        put("disc", mul(T, mul(box(0, -.50, 0, .95, .05, .95), trs(0, 0, 0, PI / 2))), [.012, .004, .03], GLOW, [.3, 0, 0, 0]);
        for (const [a, r, ch, k, c] of [[.5, .86, "А", .40, C.ok], [2.5, .70, "Р", .34, C.near], [4.4, .52, "О", .28, C.miss]]) { const p = at(T, [cos(a) * r, .24 - r * .05, sin(a) * r]); block(box(...p, k, k, k, .4, a, a * .6), ch, c); }
    },
    gift() { present(trs(0, -.92, 0, .22, -.52, 0, 1.38), { t: 0 }); }
};

const names = Object.keys(CARDS), at30 = i => i / 30;
export const film = {
    name: "Карты", T: names.length / 30, cuts: names.map((_, i) => at30(i) - 1e-4),
    draw(t) {
        CARDS[names[Math.min(names.length - 1, Math.round(t * 30))]]();
        return { cam: K.cam([0, .9, 7], [0, 0, 0], .185), world: { ...K.DAY, sun: [-.45, .70, .75], sunC: [2.6, 2.4, 2.1], up: [.62, .66, .74], dn: [.30, .27, .28], rimA: [.9, .8, .6], rimB: [.5, .7, 1.0], fog: [0, 0, 0, 0], expo: .95 }, focus: [7, 0] };
    }
};
