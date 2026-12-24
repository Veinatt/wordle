/* Действующие лица: Рекс, плитки с буквами, лопоухий сосед. Каждая функция возвращает сетку */
import { TAU, lerp, clamp, V, M, MAT, C } from "./math.js";
import { Mesh, sculpt, sdf } from "./sculpt.js";

const { egg, cap, box, ring } = sdf;
export const W = [1, 1, 1];
export const make = (mat, fn) => {
    const m = new Mesh(mat);
    fn(m);
    return m;
};

// Позвоночник Рекса от кончика хвоста до головы: по нему гнётся всё тело
export const SPINE = [[0, .30, -2.10], [0, .26, -1.62], [0, .40, -1.14], [0, .68, -.68], [0, 1.00, -.14], [0, 1.44, .12], [0, 1.80, .22], [0, 2.02, .30]];
// Место вдоль позвоночника: целая часть — сустав, дробная — путь до следующего
export function along(p) {
    let best = 1e9, s = 0;
    for (let i = 0; i < SPINE.length - 1; i++) {
        const a = SPINE[i], d = V.sub(SPINE[i + 1], a), q = V.sub(p, a), t = clamp(V.dot(q, d) / V.dot(d, d));
        const e = Math.hypot(q[0], q[1] - d[1] * t, q[2] - d[2] * t);
        if (e < best) {
            best = e;
            s = i + t;
        }
    }
    return s;
}

const fang = make(MAT.gloss, m => m.lathe([[0, -.12], [.8, -.10], [1, .04], [.86, .3], [.52, .7], [.03, 1]], C.claw, 10));
const claw = make(MAT.gloss, m => m.tube([[0, 0, 0], [0, .35, .1], [0, .7, .02], [0, 1, -.22]], u => lerp(1, .06, u) * .32, C.claw, 9));
// Зубы дугой: a — угол, z вперёд
function teeth(m, n, wide, rx, rz, z0, y, len, up) {
    for (let i = 0; i < n; i++) {
        const a = lerp(-wide, wide, i / (n - 1)), L = len * (.72 + .5 * Math.abs(Math.sin(i * 2.4 + 1))), k = Math.cos(a);
        m.add(fang, M.box(Math.sin(a) * rx, y, z0 + k * rz, L * .30, L, L * .30, up ? -.12 : Math.PI + .12, 0, 0));
    }
}

export const CAST = {
    /* ---- Простые формы ---- */
    ball: () => make(0, m => m.ball([0, 0, 0], 1)),
    lid: () => make(0, m => m.grid(20, 7, (u, v) => {
        const a = u * TAU, b = v * Math.PI / 2;
        return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    }, W, () => [0, 0, 0])),
    // Капсула от y = 0 до 1: руки и ноги
    limb: () => make(0, m => m.grid(16, 14, (u, v) => {
        const e = v < .25 ? Math.sin(v / .25 * Math.PI / 2) : v > .75 ? Math.sin((1 - v) / .25 * Math.PI / 2) : 1;
        const y = v < .25 ? -.06 + .1 * (1 - Math.cos(v / .25 * Math.PI / 2)) : v > .75 ? 1.06 - .1 * (1 - Math.cos((1 - v) / .25 * Math.PI / 2)) : lerp(.04, .96, (v - .25) / .5);
        return [Math.sin(u * TAU) * e, y, Math.cos(u * TAU) * e];
    }, W, () => [0, .5, 0])),
    box: () => make(0, m => m.box(0, 0, 0, 1, 1, 1, W, .06)),
    slab: () => make(0, m => m.box(0, 0, 0, 1, 1, 1, W, .012, 1)),
    // Те же формы, но без тени: стены, потолки, лампы и лучи
    hull: () => CAST.slab(),
    lamp: () => CAST.box(),
    ray: () => CAST.tube(),
    card: () => make(0, m => m.quad([-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0])),
    plane: () => make(0, m => m.grid(40, 40, (u, v) => [u - .5, 0, .5 - v], W, () => [0, -9, 0])),
    cone: () => make(0, m => m.lathe([[1, 0], [.5, .5], [.02, 1]], W, 16)),
    tube: () => make(0, m => m.lathe([[0, 0], [1, 0], [1, 1], [0, 1]], W, 28)),
    hoop: () => make(0, m => m.grid(40, 9, (u, v) => {
        const a = u * TAU, b = v * TAU, r = 1 + .1 * Math.cos(b);
        return [Math.sin(a) * r, .1 * Math.sin(b), Math.cos(a) * r];
    }, W, u => [Math.sin(u * TAU), 0, Math.cos(u * TAU)])),

    /* ---- Рекс ---- */
    rexBody: () => {
        const S = SPINE, G = C.rex, L = C.belly;
        const m = sculpt([
            { f: cap(S[0], S[1], .035, .085), col: G },
            { f: cap(S[1], S[2], .085, .155), k: .06, col: G },
            { f: cap(S[2], S[3], .155, .25), k: .08, col: G },
            { f: cap(S[3], [0, .98, -.16], .25, .37), k: .12, col: G },
            { f: egg([0, 1.03, .06], [.45, .47, .45]), k: .16, col: G },
            { f: egg([0, 1.44, .15], [.36, .36, .33]), k: .16, col: G },
            { f: cap([0, 1.62, .18], [0, 2.02, .30], .285, .235), k: .14, col: G },
            { f: egg([.27, .92, -.06], [.21, .27, .27]), k: .12, col: G, mir: true },
            { f: egg([.27, 1.46, .22], [.12, .13, .13]), k: .09, col: G, mir: true },
            { f: egg([0, 1.02, .56], [.34, .52, .32]), k: .05, paint: true, col: L },
            { f: egg([0, 1.62, .54], [.23, .52, .24]), k: .05, paint: true, col: L },
            { f: cap([0, .52, .05], [0, .22, -1.2], .20, .07), k: .05, paint: true, col: L }
        ], [-.62, .12, -2.24], [.62, 2.34, .72], 118, MAT.scales, .10);
        // В развёртке храним место вдоль позвоночника и признак живота
        for (let k = 0; k < m.v.length; k += 13) {
            m.v[k + 10] = along([m.v[k], m.v[k + 1], m.v[k + 2]]);
            m.v[k + 11] = clamp((m.v[k + 6] - G[0]) / (L[0] - G[0]));
        }
        return m;
    },
    rexHead: () => {
        const G = C.rex, D = C.rex2;
        const m = sculpt([
            { f: egg([0, .18, .08], [.30, .27, .31]), col: G },
            { f: egg([0, .115, .46], [.27, .20, .42]), k: .10, col: G },
            { f: egg([0, .11, .78], [.215, .175, .195]), k: .08, col: G },
            { f: cap([.10, .395, .16], [.215, .335, .45], .062, .048), k: .045, col: D, mir: true },
            { f: egg([.225, .01, .12], [.12, .18, .19]), k: .08, col: G, mir: true },
            { f: egg([.09, .235, .87], [.062, .048, .07]), k: .045, col: G, mir: true },
            { f: cap([0, -.02, -.12], [0, .06, .08], .25), k: .09, col: G },
            { f: cap([.225, -.02, .30], [.17, -.03, .84], .045), k: .05, col: G, mir: true },
            { f: box([0, -.245, .66], [.36, .175, .50], .02), k: .022, sub: true, col: C.mouth },
            { f: egg([.092, .240, .935], [.026, .019, .032]), k: .014, sub: true, col: C.mouth, mir: true },
            { f: egg([.175, .300, .425], [.095, .085, .095]), k: .03, sub: true, col: D, mir: true },
            { f: egg([0, .46, .05], [.13, .10, .34]), k: .07, paint: true, col: D },
            { f: egg([.05, .30, .70], [.035, .035, .05]), k: .02, paint: true, col: D, mir: true }
        ], [-.44, -.40, -.42], [.44, .52, 1.06], 100, MAT.scales, .05);
        teeth(m, 15, 1.42, .200, .455, .42, -.040, .120, false);
        return m;
    },
    rexJaw: () => {      // начало координат в суставе
        const G = C.rex;
        const m = sculpt([
            { f: egg([0, -.075, .30], [.235, .115, .43]), col: G },
            { f: egg([0, -.070, .62], [.175, .095, .17]), k: .07, col: G },
            { f: egg([.19, .00, .00], [.08, .11, .13]), k: .06, col: G, mir: true },
            { f: box([0, .145, .46], [.36, .145, .70], .02), k: .02, sub: true, col: C.mouth },
            { f: egg([0, .015, .40], [.155, .060, .33]), k: .03, sub: true, col: C.mouth },
            { f: egg([0, -.19, .36], [.24, .085, .50]), k: .04, paint: true, col: C.belly }
        ], [-.33, -.24, -.18], [.33, .13, .86], 76, MAT.scales, .035);
        teeth(m, 13, 1.40, .168, .41, .34, -.020, .090, true);
        return m;
    },
    ham: () => make(MAT.scales, m => m.lathe([[0, -.16], [.55, -.13], [.90, 0], [1, .2], [.95, .42], [.70, .75], [.55, .95], [.42, 1.05], [0, 1.1]], W, 26)),
    rexFoot: () => {
        const m = sculpt([
            { f: egg([0, .08, .04], [.145, .10, .17]), col: C.rex },
            { f: cap([0, .16, -.02], [0, .06, .05], .10, .12), k: .06, col: C.rex },
            ...[-1, 0, 1].map(i => ({ f: cap([i * .07, .06, .10], [i * .135, .045, .30 - Math.abs(i) * .05], .072, .056), k: .035, col: C.rex })),
            { f: box([0, -.10, .1], [.4, .10, .5], .01), k: .01, sub: true }
        ], [-.26, -.03, -.20], [.26, .30, .44], 54, MAT.scales, .03);
        [-1, 0, 1].forEach(i => m.add(claw, M.box(i * .142, .055, .335 - Math.abs(i) * .05, .11, .13, .11, Math.PI / 2 + .15, i * .25, 0)));
        return m;
    },
    rexHand: () => {     // две пальца-закорючки
        const m = sculpt([
            { f: egg([0, .03, 0], [.045, .055, .035]), col: C.rex },
            { f: cap([-.018, .06, 0], [-.030, .115, .018], .022, .017), k: .015, col: C.rex },
            { f: cap([.018, .06, 0], [.034, .110, .018], .022, .017), k: .015, col: C.rex }
        ], [-.08, -.04, -.06], [.08, .15, .07], 34, MAT.scales, .012);
        [-1, 1].forEach(i => m.add(claw, M.box(i * .032, .118, .020, .045, .062, .045, .3, 0, -i * .15)));
        return m;
    },
    spike: () => sculpt([
        { f: cap([0, -.05, .04], [0, .19, -.05], .085, .008), col: C.spike },
        { f: box([.12, .1, 0], [.09, .3, .3], .01), k: .03, sub: true, mir: true }
    ], [-.10, -.14, -.14], [.10, .24, .16], 30, MAT.gloss, .03),
    shades: () => sculpt([
        { f: box([.160, 0, 0], [.150, .104, .030], .050, -.08, .20, -.05), col: C.black, mir: true },
        { f: cap([-.06, .058, .022], [.06, .058, .022], .022), k: .02, col: C.black },
        { f: cap([.02, .092, .024], [.300, .100, -.040], .022), k: .02, col: C.black, mir: true },
        { f: cap([.302, .070, -.04], [.262, .030, -.42], .022, .016), k: .02, col: C.black, mir: true }
    ], [-.36, -.15, -.46], [.36, .16, .08], 78, MAT.gloss, .02),
    chain: () => make(MAT.metal, m => {
        const at = u => {
            const a = u * TAU, f = Math.max(0, Math.cos(a));
            return [Math.sin(a) * .318, -.25 * f ** 1.4 + .05 * Math.max(0, -Math.cos(a)), Math.cos(a) * .30 + .07 * f];
        };
        for (let i = 0; i < 34; i++) {
            const p = at(i / 34), q = at((i + .5) / 34), t = V.sub(q, p);
            m.add(make(MAT.metal, l => l.tube(Array.from({ length: 10 }, (_, k) => {
                const a = k / 10 * TAU;
                return [Math.sin(a) * .024, 0, Math.cos(a) * .036];
            }), .0105, C.gold, 6, true)), M.trs(...p, -Math.atan2(t[1], Math.hypot(t[0], t[2])), Math.atan2(t[0], t[2]), i % 2 ? 1.3 : 0));
        }
        const d = at(0), disc = make(MAT.metal, q => q.lathe([[0, -.022], [.110, -.022], [.132, -.010], [.132, .010], [.110, .022], [.100, .012], [0, .012]], C.gold, 36));
        m.add(disc, M.trs(d[0], d[1] - .15, d[2] + .015, Math.PI / 2));
    }),

    /* ---- Плитка с буквой ---- */
    tile: () => sculpt([
        { f: box([0, 0, 0], [.5, .5, .42], .14) },
        { f: box([0, -.01, .52], [.385, .385, .15], .09), k: .03, sub: true },
        { f: box([0, -.01, -.52], [.385, .385, .15], .09), k: .03, sub: true }
    ], [-.54, -.54, -.46], [.54, .54, .46], 58, MAT.gloss, .05),
    shoe: () => {
        const m = sculpt([
            { f: egg([0, .062, .075], [.082, .066, .125]), col: C.red },
            { f: egg([0, .085, -.035], [.072, .085, .080]), k: .04, col: C.red },
            { f: box([0, .018, .050], [.084, .022, .152], .020), k: .006, col: C.white },
            { f: egg([0, .075, .180], [.060, .040, .040]), k: .02, paint: true, col: C.white }
        ], [-.12, -.02, -.14], [.12, .19, .24], 40, MAT.gloss, .02);
        return m;
    },
    glove: () => sculpt([      // раскрытая ладонь
        { f: egg([0, .065, 0], [.066, .070, .036]) },
        ...[-1, 0, 1].map(i => ({ f: cap([i * .040, .11, 0], [i * .062, .205 - Math.abs(i) * .02, .012], .028, .024), k: .014 })),
        { f: cap([.045, .04, .01], [.112, .095, .030], .028, .023), k: .016 },
        { f: ring([0, .004, 0], .045, .020), k: .01 }
    ], [-.12, -.04, -.06], [.16, .25, .07], 44, MAT.cloth, .02),
    fist: () => sculpt([
        { f: egg([0, .065, .005], [.070, .068, .055]) },
        ...[-1, 0, 1].map(i => ({ f: cap([i * .042, .115, .020], [i * .042, .055, .064], .024), k: .010 })),
        { f: cap([.062, .045, .02], [.018, .072, .082], .024), k: .012 },
        { f: ring([0, .004, 0], .045, .020), k: .01 }
    ], [-.11, -.04, -.08], [.12, .16, .12], 40, MAT.cloth, .02),

    /* ---- Лопоухий сосед: та самая летающая голова ---- */
    manHead: () => {
        const S = C.skin, D = C.skin2;
        return sculpt([
            { f: egg([0, .30, -.01], [.255, .30, .255]), col: S },
            { f: egg([0, .10, .045], [.205, .17, .195]), k: .10, col: S },
            { f: egg([.13, .165, .13], [.085, .075, .08]), k: .07, col: S, mir: true },
            { f: cap([0, -.02, -.04], [0, -.16, -.05], .095, .09), k: .05, col: S },
            { f: cap([.045, .415, .225], [.145, .43, .185], .022), k: .03, col: S, mir: true },
            { f: egg([.092, .325, .215], [.070, .075, .06]), k: .03, sub: true, col: D, mir: true },
            { f: egg([.14, .17, .18], [.055, .045, .05]), k: .05, paint: true, col: [.92, .42, .34], mir: true },
            { f: egg([0, .075, .235], [.105, .020, .06]), k: .02, sub: true, col: C.mouth }
        ], [-.32, -.30, -.32], [.32, .64, .34], 82, MAT.skin, .05);
    },
    manEar: () => sculpt([
        { f: egg([.115, .03, -.02], [.135, .165, .040], 0, .35, 0), col: C.skin },
        { f: egg([.125, .035, .020], [.092, .118, .030], 0, .35, 0), k: .025, sub: true, col: C.skin2 },
        { f: egg([.02, 0, 0], [.05, .05, .035]), k: .04, col: C.skin }
    ], [-.06, -.18, -.14], [.28, .24, .10], 44, MAT.skin, .03),
    manNose: () => sculpt([{ f: egg([0, 0, .03], [.058, .052, .062]), col: C.nose }], [-.08, -.08, -.05], [.08, .08, .11], 22, MAT.skin, .03),
    hair: () => sculpt([0, 1, 2, 3, 4].map(i => {
        const a = (i - 2) * .42;
        return { f: cap([Math.sin(a) * .035, -.02, 0], [Math.sin(a) * .13, .13 - Math.abs(i - 2) * .012, .03 + i % 2 * .03], .030, .008), k: .02, col: C.hair };
    }), [-.18, -.07, -.06], [.18, .16, .12], 36, MAT.matte, .03),
    manBody: () => sculpt([
        { f: egg([0, .30, .02], [.225, .30, .185]) },
        { f: egg([0, .60, 0], [.180, .24, .135]), k: .10 },
        { f: cap([.08, .745, 0], [.190, .70, 0], .060, .066), k: .07, mir: true },
        { f: egg([0, .05, 0], [.195, .13, .160]), k: .08 }
    ], [-.30, -.12, -.24], [.30, .88, .26], 50, MAT.stripes, .06)
};
