/* Проигрыши: похороны, «Потрачено», гонка */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import { car } from "./triumph.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, rain, sign, text, DAY, DUSK } = K;
const { box, trs, mul, at, dir } = M;
const { sin, cos, abs, max, min, sqrt, PI, floor: down } = Math;
const ONE = [1, 1, 1];

const tries = n => n === 1 ? "попытка" : n < 5 ? "попытки" : "попыток";

/* ================= Помянем ================= */
const GLOOM = {
    sun: [-.35, .62, .55], sunC: [.70, .84, 1.12], up: [.20, .25, .36], dn: [.07, .08, .10], rimA: [.10, .16, .30], rimB: [.40, .52, .80], fog: [.10, .125, .17, .040],
    sky: { top: [.012, .016, .03], mid: [.05, .065, .10], low: [.15, .18, .24], land: [.05, .06, .07], sun: [.35, .45, .65], clouds: 1 }, expo: 1.18, sh: [[0, .9, 0], 4.6], mirror: 0
};
const stone = (m, c) => put("tomb", m, c, MAT.wall, [0, 1, 0, 0]);
// Цилиндр: add рисует в осях головы или плитки
export function tophat(add, y, z, k = 1, a = -.12, side = 0) {
    const H = trs(0, y, z, a, 0, side, k);
    add("tube", mul(H, box(0, 0, 0, .34, .025, .34)), C.black, MAT.cloth);
    add("tube", mul(H, box(0, .02, 0, .21, .36, .21)), C.black, MAT.cloth);
    add("tube", mul(H, box(0, .025, 0, .216, .07, .216)), [.40, .02, .03], MAT.cloth);
}
function mourner(root, ch, t, i, p = {}, o = {}) {
    const T = tile(root, ch, { ...tileMoves.sad(t, i), ...p }, { k: .74, col: [.055, .06, .08], seed: i, ...o });
    tophat((n, m, c, mat) => put(n, mul(T, m), c, mat), .72, -.02, .82, -.05, i % 2 ? .12 : -.10);
    return T;
}
function candle(p, h, t, s) {
    put("tube", box(p[0], p[1], p[2], .042, h, .042), [.86, .80, .66], MAT.jelly);
    const f = [p[0] + sin(t * 9 + s) * .006, p[1] + h + .06, p[2]];
    puff(f, .085 + sin(t * 23 + s) * .01, [4, 1.7, .4], 1, PUFF.glow);
    puff(f, .42, [1, .45, .12], .45, PUFF.glow);
}
const GRAVE = trs(0, 0, -1.2, -.03, 0, 0, 1.15);
function graveyard(t, k, o = {}) {
    put("plane", box(0, 0, -2, 44, 1, 40), [.075, .115, .060], MAT.grass);
    floor("plane", box(0, .006, 4.4, 2.5, 1, 9), ONE, MAT.road, [0, 5, .95, 0]);
    for (let i = 0; i < 16; i++) {
        const x = ((i % 8) - 3.5) * 2.1 + (hash(i) - .5) * .8, z = i < 8 ? -3.6 : -5.8;
        if (abs(x) > 1.2 || i > 7) stone(trs(x, -.04, z + hash(i * 3) * .6, (hash(i * 5) - .5) * .25, (hash(i * 7) - .5) * .5, (hash(i * 9) - .5) * .28, .62 + hash(i * 11) * .3), [.20, .215, .25]);
    }
    for (let i = -6; i <= 6; i++) put("fence", trs(i * 2.1, 0, -7.6));
    for (const [x, z, s, a] of [[-4.6, -4.4, 1, 0], [4.9, -5.4, 1.15, 2], [1.9, -8.6, 1.3, 4], [-8, -7, 1.2, 1]]) put("deadtree", trs(x, 0, z, 0, a, 0, s));
    stone(GRAVE, [.33, .345, .38]);
    sign(mul(GRAVE, box(0, .84, .094, .84, .76, 1)), [0, 0, 512, 464]);
    put("ball", box(0, -.03, -.05, .66, .20 + (o.lift || 0) * .10, 1.0), [.105, .070, .048], MAT.sand);
    candle([.78, 0, -.72], .24, t, 1);
    candle([-.80, 0, -.80], .17, t, 5);
    candle([.95, 0, -.90], .13, t, 9);
    light([.3, .75, -.15], [1.9, .95, .34].map(v => v * (.9 + .1 * sin(t * 21) * sin(t * 13))), 2.8);
    // Венок и туман
    put("hoop", mul(GRAVE, trs(-.50, .30, .20, PI / 2 - .25, 0, 0, .24)), [.05, .20, .06], MAT.leather);
    for (let i = 0; i < 9; i++) put("ball", mul(GRAVE, trs(-.50 + cos(i / 9 * TAU) * .24, .30 + sin(i / 9 * TAU) * .24, .235, 0, 0, 0, .035)), i % 2 ? C.red : C.white, MAT.cloth);
    for (let i = 0; i < 14; i++) puff([((i * 1.7 + t * .25) % 14) - 7, .22, -4.6 + hash(i) * 5], 1.7, [.42, .50, .62], .10, PUFF.smoke, i, i);
    rain(t, [0, 0, 1.2], { n: 150, w: 10, d: 8, h: 7 });
}
export const funeral = {
    name: "Помянем", T: 9.4, cuts: [2.6, 4.7, 6.7],
    signs(g, k) {
        text(g, "СЛОВО", 256, 66, 58, "#cdb27a", { weight: 700 });
        text(g, k.word, 256, 176, 132, "#ffe4a0", { fit: 470 });
        g.fillStyle = "#cdb27a";
        g.fillRect(136, 262, 240, 5);
        text(g, k.tries ? `${k.tries} ${tries(k.tries)} — и тишина` : "Не успели и пикнуть", 256, 312, 42, "#cdb27a", { fit: 470, weight: 700 });
        text(g, "Помним. Скорбим. Гуглим.", 256, 386, 40, "#cdb27a", { fit: 470, weight: 700 });
        // Табличка с того света
        g.fillStyle = "#c08a4c";
        g.fillRect(512, 0, 512, 256);
        g.strokeStyle = "#5a3517";
        g.lineWidth = 16;
        g.strokeRect(520, 8, 496, 240);
        text(g, "ЕЩЁ", 768, 80, 104, "#3a1d0a", { fit: 440 });
        text(g, "РАЗОК?", 768, 178, 104, "#3a1d0a", { fit: 440 });
    },
    cues: [
        [.05, s => s.rain(9)], [.2, s => s.dirge(6.4)], [3.05, s => s.thunder()], [4.75, s => s.cry(1.8)], [7.0, s => { s.thunder(); s.crumble(.6); }], [7.2, s => s.scream()], [7.35, s => s.gasp()], [8.3, s => s.boing()]
    ],
    draw(t, k) {
        const L = k.chars, bolt = max(fade(t, 3.05, .32), fade(t, 7.0, .32)), W = { ...GLOOM, sunC: GLOOM.sunC.map(v => v * (1 + bolt * 2.6)) }, n = L.length;
        const lift = seg(t, 6.85, 7.2), jump = t > 7.12 ? sin(seg(t, 7.12, 7.72) * PI) : 0, scared = seg(t, 7.1, 7.2);
        graveyard(t, k, { lift });
        /* Рекс с зонтиком, который ему мал */
        const wail = t > 4.7 && t < 6.7, r = trs(-1.85, 0, .15, 0, wail ? .35 : .72);
        const sad = { ...R.sad(t), hl: [-.10, -.20, .26], hr: [.07, 0, .24] }, cry = { t, y: -.04, neck: [0, -.06], head: [sin(t * 3) * .05, -.10 + sin(t * 31) * .02, sin(t * 2.3) * .12], jaw: .85 + sin(t * 27) * .10, tongue: .35, blink: 1, angry: -1, shake: .25, tail: [0, -.1], wag: .05, hl: [.02, .12 + sin(t * 9) * .04, .26], hr: [.02, .12 - sin(t * 9) * .04, .26] };
        const boo = { t, fly: 1, y: jump * .85, jaw: 1, tongue: .8, open: 1, blink: 0, angry: -1, neck: [0, -.10], head: [0, -.10, 0], hl: [.18, .14, .14], hr: [.18, .14, .14], fl: [.16, .10 + jump * .2, .2, .3], fr: [.16, .10 + jump * .2, -.2, .3], tail: [0, .8], wag: .3 };
        const B = rex(r, wail ? cry : mix(sad, boo, scared), { shades: wail ? 0 : 1 - scared, chain: 1, hat: add => tophat(add, .47 + scared * jump * .5, -.02, .92, -.14, .08) });
        if (!wail) {                                // зонтик: по руке, а не по росту
            const h = at(B.chest, [-.40, -.02, .46]), f = toss(h, [-1.6, 4.2, .8], t - 7.12, { g: 4, floor: .5 });
            put("umbrella", scared ? trs(...f, 0, 0, (t - 7.12) * 3, .66) : trs(h[0], h[1] + .06, h[2], .10, 0, .42 + sin(t * 1.7) * .04, .66), [.30, .03, .05]);
        }
        /* Плитки в чёрном */
        const spots = [[1.45, .35, -.55], [2.45, .05, -.70], [1.95, 1.25, -.75], [3.10, 1.05, -.85], [3.45, .02, -.9], [1.15, -1.95, -.1], [-1.3, -2.2, .3]];
        L.forEach((ch, i) => {
            const [x, z, a] = spots[i], root = trs(x, 0, z, 0, a), p = scared ? { ...tileMoves.panic(t, i), y: sin(seg(t, 7.12 + hash(i) * .1, 7.65 + hash(i) * .2) * PI) * .7, fly: 1, sad: 0 } : {};
            if (i === 2) {     // самая маленькая скрипка в мире
                const T = mourner(root, ch, t, i, scared ? p : { hl: [-.14, .26, .56], hr: [-.02 + sin(t * 5) * .10, .06, .60], side: sin(t * 2.5) * .10 });
                const v = mul(T, trs(.06, .16, .62, -.35, -.25, .22, .62));
                put("violin", v);
                const q = sin(t * 5) * .16;
                put("tube", mul(v, box(-.02, -.34 + q, .085, .010, .68, .010)), C.wood, MAT.wood);
            } else mourner(root, ch, t, i, p);
            if (i % 2 === 0 && i !== 2) put("umbrella", mul(root, trs(.40, .60 + (p.y || 0), .12, 0, 0, -.06, 1)), [.03, .03, .04]);
        });
        if (t < 2.6) return { cam: fly(t, [[0, [-3.0, 3.4, 9.2], [.2, 1.4, -1], .42, .03], [2.6, [-.8, 1.35, 5.9], [.1, 1.15, -.6], .40, 0]]), world: W, focus: [6.2, .3] };
        if (t < 4.7) return { cam: fly(t, [[2.6, [.55, 1.05, 1.75], [.02, .92, -1.1], .36, .05], [4.7, [.10, 1.0, .75], [0, .95, -1.1], .36, 0]]), world: { ...W, sh: [[0, .7, -.8], 2.2] }, focus: [2.2, .8], post: { flash: .16 * bolt } };
        if (wail) {
            /* Слёзы фонтаном */
            for (const s of [1, -1]) for (let i = 0; i < 80; i++) {
                const q = (t * 1.5 + i / 80) % 1, T = q * .95, h = hash(i * 3.1), v = dir(r, [s * (.95 + h * .35), 2.2 + h * .5, .85]), p = add3(at(B.head, [s * .22, .31, .47]), v, T);
                p[1] -= 4.6 * T * T;
                if (p[1] > .03) puff(p, .026 + .030 * hash(i * 5), [.60, .82, 1.1], .95, PUFF.drop, 0, 0, .75);
                else puff([p[0], .04, p[2]], .10 + h * .1, [.6, .8, 1], .25, PUFF.ring);
            }
            const u = seg(t, 4.7, 6.7);
            return { cam: quake(cam(at(r, [lerp(.9, .3, u), 2.15, lerp(4.0, 3.5, u)]), at(r, [0, 1.95, .4]), .40, lerp(-.05, .03, u)), t, .006), world: { ...W, sh: [[-1.6, 1.4, .4], 2.6] }, focus: [3, .8] };
        }
        /* Рука из-под земли */
        const up = K.back(seg(t, 7.0, 7.28)), y = up * .92, sway = sin(t * 5) * .06 * scared;
        if (up > 0) {
            put("limb", limb([.02, -.35, .22], [.05 + sway, y, .42], .058), C.ink, MAT.cloth);
            put("fist", trs(.05 + sway, y - .02, .42, 0, 0, -sway, 1.25), C.white);
            put("tube", box(.05 + sway, y - .10, .50, .022, .62, .022), C.wood, MAT.wood);
            const S = trs(.05 + sway * 1.6, y + .78, .50, -.04, 0, -sway * 1.5);
            put("slab", mul(S, box(0, 0, -.02, 1.24, .64, .04)), C.wood, MAT.wood);
            sign(mul(S, box(0, 0, .006, 1.22, .62, 1)), [512, 0, 512, 256]);
        }
        for (let i = 0; i < 30; i++) {
            const a = hash(i) * TAU, v = .6 + hash(i * 3) * 1.8, p = toss([cos(a) * .2, .15, .2 + sin(a) * .2], [cos(a) * v, 2.2 + hash(i * 5) * 2.6, sin(a) * v], t - 7.0, { floor: .03, e: .2 });
            if (t > 7.0) put("ball", box(...p, .05 + hash(i * 7) * .05, .04 + hash(i * 9) * .04, .05, i, i * 2, 0), [.10, .066, .045], MAT.sand);
        }
        return { cam: quake(fly(t, [[6.7, [.9, .75, 4.2], [0, .85, -.4], .36, .04], [7.0, [.8, .75, 4.2], [0, .85, -.4], .36, .04], [7.35, [.25, .85, 5.2], [-.1, 1.25, -.4], .42, -.03], [9.4, [-.1, 1.0, 5.6], [-.1, 1.25, -.4], .42, 0]]), t, .05 * fade(t, 7.0, .5)), world: W, focus: [5, .3], post: { flash: .16 * bolt } };
    },
    ink(e, t) {
        e.label("♪ самая маленькая скрипка в мире ♪", .5, .9, t - .7, 3.4, { len: 1.7, bg: "#1b2030", color: "#cfd8ea" });
        e.title("ПОМЯНЕМ", .5, .89, t - 8.2, 11, { from: 8.2, cols: ["#fff", "#c9d3e6", "#7d8cab"], side: "#1b2438" });
    }
};

/* ================= Потрачено ================= */
const MESA = { ...DAY, sun: [-.42, .72, .55], sunC: [2.6, 2.2, 1.7], up: [.36, .44, .60], dn: [.30, .17, .09], fog: [.80, .62, .46, .010], sky: { top: lin(0x2a74c4), mid: lin(0x7fbbe8), low: lin(0xf6dcb4), land: lin(0xb77a48), sun: [1, .9, .7], clouds: .55 }, expo: .82, sh: [[0, 1, 0], 4.4] };
export function cactus(x, z, k, a) {
    const m = trs(x, 0, z, 0, a, 0, k), c = [.10, .30, .10], l = (p, q, r) => put("limb", mul(m, limb(p, q, r)), c, MAT.leather);
    l([0, -.1, 0], [0, 2.0, 0], .19);
    l([0, .8, 0], [.52, .9, 0], .12);
    l([.52, .88, 0], [.55, 1.55, 0], .13);
    l([0, 1.1, 0], [-.45, 1.15, .05], .11);
    l([-.45, 1.12, .05], [-.48, 1.65, .05], .12);
    for (const p of [[0, 2.1, 0], [.55, 1.66, 0]]) put("ball", mul(m, trs(...p, 0, 0, 0, .09)), C.pink, MAT.cloth);
}
export function canyon() {
    put("plane", box(0, 0, -6, 80, 1, 70), [.64, .36, .18], MAT.sand);
    [[-10, -17, 4.2, 7.5], [9, -21, 5, 9.5], [-1, -34, 7, 8], [-22, -27, 7, 10], [21, -26, 6, 7], [-15, -7, 2.4, 4.4], [14, -10, 2.8, 5.4]].forEach(([x, z, r, h], i) => {
        put("tube", box(x, -.3, z, r * 1.35, h * .34, r * 1.2, 0, i), [.50, .22, .11], MAT.rock);
        put("tube", box(x, h * .30, z, r * .86, h * .5, r * .80, 0, i * 2), [.60, .28, .13], MAT.rock);
        put("tube", box(x, h * .78, z, r * .92, h * .12, r * .86, 0, i * 3), [.46, .19, .10], MAT.rock);
    });
    [[-3.6, -3.2, 1, .3], [4.6, -4.4, 1.25, 2.6], [7.4, -1.6, .9, .8], [-6.8, -1.2, 1.1, 1.9]].forEach(a => cactus(...a));
    for (let i = 0; i < 22; i++) {
        const x = (hash(i) - .5) * 18, z = 3 - hash(i * 3) * 12, r = .08 + hash(i * 5) * .22;
        put("ball", box(x, r * .3, z, r * 1.3, r, r, 0, i), [.50, .26, .14], MAT.rock);
    }
}
const FALL = 3.45;                                  // когда слово падает на голову
export const wasted = {
    name: "Потрачено", T: 9.2, cuts: [2.15, FALL],
    signs(g, k) {
        g.fillStyle = "#f3e6c8";
        g.fillRect(0, 0, 256, 160);
        text(g, "ОЙ.", 128, 86, 104, "#2a1a10");
        g.fillStyle = "#2f6b3a";
        g.fillRect(256, 0, 512, 192);
        g.strokeStyle = "#eee";
        g.lineWidth = 8;
        g.strokeRect(266, 10, 492, 172);
        text(g, "ПОСЛЕДНЯЯ ПОПЫТКА", 512, 66, 50, "#fff", { fit: 450, weight: 700 });
        text(g, "осторожно: СЛОВО", 512, 130, 44, "#ffe27a", { fit: 450, weight: 700 });
    },
    cues: [
        [.1, s => s.whistling()], [1.5, s => s.hm()], [2.2, s => s.whistleDown(1.25)], [2.75, s => s.pop()], [FALL, s => { s.boom(1.3); s.bass(); }], [FALL + .5, s => s.slow(1.5)], [6.15, s => s.creak(.5)], [6.6, s => s.thud()], [7.5, s => s.paper()], [8.0, s => s.meh()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...MESA }, H = 2.5, lay = K.layout(k.word, H), sc = min(1, 9.4 * K.view.w / lay.total), h = H * sc, flat = min(1, h / 1.95);
        canyon();
        put("tube", box(2.3, 0, -1.4, .05, 1.7, .05), C.steel, MAT.metal);
        sign(box(2.3, 1.75, -1.33, 1.9, .71, 1, 0, -.12), [256, 0, 512, 192]);
        const drop = t < FALL ? lerp(34, 3.1, inQ(seg(t, 2.0, FALL)) * .6 + seg(t, 2.0, FALL) * .4) : 0;
        const shadow = seg(t, 1.0, FALL);
        if (t < FALL && shadow > 0) put("tube", box(0, 0, 0, .4 + shadow * 4.4, .012, .3 + shadow * 1.4), V.mix([.60, .34, .17], [.17, .085, .045], min(1, shadow * 2)), MAT.sand);
        if (t < FALL) {
            /* Идёт, свистит, а сверху… */
            const x = lerp(-3.4, 0, smooth(seg(t, 0, 1.55))), stop = ease(t, 1.45, 1.65), up = ease(t, 1.85, 2.1), wise = ease(t, 2.72, 2.86);
            const p = mix(mix({ ...R.walk(t * 6.2), t, jaw: .08, head: [0, -.05, sin(t * 6.2) * .08] }, { ...R.stand(t), neck: [0, .22], head: [0, .30, 0], look: [0, -.3] }, stop), { t, neck: [0, -.34], head: [.1, -.62, 0], jaw: .5 * (1 - wise), open: 1, blink: 0, look: [0, .2], hl: [.02, -.10, .22], hr: [.02, -.02 + wise * .10, .22] }, up);
            const cold = { t, neck: [0, -.02], head: [0, .02, 0], jaw: .02, open: .55, angry: -.5, blink: t > 3.05 && t < 3.16 ? 1 : 0, look: [0, 0], hl: [.02, -.16, .22], hr: [.06, .06, .26] };
            const B = rex(trs(x, 0, 0, 0, lerp(PI / 2, .12, stop)), mix(p, cold, wise), { shades: 1 - up, chain: 1 });
            if (t > 2.6) {
                const w = at(B.chest, [-.42, .08, .50]), a = K.back(seg(t, 2.72, 2.95)), S = trs(...w, 0, 0, .62 + sin(t * 6) * .04);
                put("tube", mul(S, box(0, -.12, 0, .018, .84, .018)), C.wood, MAT.wood);
                sign(mul(S, mul(trs(0, .92, .02, 0, 0, -.50), box(0, 0, 0, .92 * a, .575 * a, 1))), [0, 0, 256, 160]);
            }
            if (t > 2.0) word3d(trs(0, drop + h / 2, 0), k.word, { size: H, fit: 9.4, col: C.gold, mat: MAT.metal, ex: [.05, 0, .10, 0], each: i => ({ rz: sin(t * 7 + i) * .05 }) });
            if (t < 2.15) return { cam: fly(t, [[0, [-1.6, .9, 5.4], [-2.2, 1.2, 0], .40, 0], [1.6, [.4, .95, 5.2], [.1, 1.25, 0], .40, 0], [2.15, [.4, .7, 4.8], [.05, 1.5, 0], .40, .03]]), world: W, focus: [5.2, .4] };
            const u = seg(t, 2.15, FALL);
            return { cam: quake(cam([lerp(.9, .5, u), .42, lerp(4.0, 4.5, u)], [0, lerp(2.3, 1.95, u), 0], .50, .05), t, .01 + .03 * u), world: { ...W, sunC: W.sunC.map(v => v * (1 - u * .45)) }, focus: [4.2, .3] };
        }
        /* Приехали */
        const u = t - FALL, mid = down(n / 2), tip = t > 6.1 ? inQ(seg(t, 6.1, 6.62)) : 0, wob = t > 6.62 ? sin((t - 6.62) * 24) * .05 * Math.exp(-(t - 6.62) * 6) : 0, a = tip * PI / 2 - abs(wob);
        const rest = i => (hash(i * 3) - .5) * .10;
        word3d(trs(0, h / 2, 0), k.word, { size: H, fit: 9.4, col: C.gold, mat: MAT.metal, ex: [.05, 0, .10, 0], each: i => i === mid ? { y: (cos(a) - 1) * h / 2 + sin(a) * h * .12, z: sin(a) * h / 2, rx: a } : { rz: rest(i) * (1 - Math.exp(-u * 9)), y: abs(sin(u * 14 + i)) * .12 * Math.exp(-u * 5) } });
        const X = lay.at[mid] * sc, flop = t > 7.5 ? smooth(seg(t, 7.5, 8.0)) : 0;
        if (tip < .5) {            // из-под буквы торчат лапы
            for (const s of [1, -1]) put("rexFoot", trs(X + s * .30 * flat, .16 * flat, h * .22 + .12, -PI / 2 + .25 + sin(t * 3 + s) * .06, s * .35, 0, flat));
        }
        // Плоский Рекс
        const sheet = mul(trs(X, .03 + flop * .05, -.34, -flop * (PI / 2 - .05), 0, 0), box(0, 0, 0, 1.12 * flat, (.76 + sin(t * 9) * .012) * flat, .10));
        if (u > .3) rex(sheet, { t, neck: [0, 0], head: [0, 0, sin(t * 2) * .03], jaw: .35, tongue: 1, blink: (t * 1.4) % 1 < .12 ? 1 : 0, angry: -1, open: 1, look: [sin(t * 5) * .25, cos(t * 5) * .2], hl: [.34, .06, .05], hr: [.34, .06, .05], fl: [.18, 0, 0, 0], fr: [.18, 0, 0, 0], wag: 0 }, { shades: .3, chain: 1 });
        for (let i = 0; i < 70; i++) {
            const b = i * 2.4, q = u / (1.5 + hash(i) * 1.6), d = outC(q) * (2.4 + hash(i * 3) * 4.2);
            if (q < 1) puff([cos(b) * d * 1.3, .25 + q * (.5 + hash(i * 5) * 1.6), sin(b) * d * .7 + .4], .45 + q * 1.3, [.72, .50, .32], .85 * (1 - q) ** 1.3, PUFF.smoke, b + q, i);
        }
        for (let i = 0; i < 26; i++) {
            const b = hash(i) * TAU, p = toss([cos(b), .3, .6 + sin(b) * .5], [cos(b) * (2 + hash(i * 3) * 4), 3 + hash(i * 5) * 5, 1 + sin(b) * 3], u, { floor: .06 });
            put("ball", trs(...p, u * 6, i, 0, .06 + hash(i * 7) * .09), [.50, .26, .14], MAT.rock);
        }
        if (t > 6.6) for (let i = 0; i < 24; i++) {
            const q = (t - 6.62) / 1.1, b = i / 24 * TAU;
            if (q > 0 && q < 1) puff([X + cos(b) * (.8 + q * 1.8), .15 + q * .3, h * .5 + sin(b) * (1.2 + q * 1.4)], .3 + q * .6, [.72, .5, .32], .6 * (1 - q), PUFF.smoke, b, i);
        }
        const gray = seg(t, FALL + .45, FALL + .9);
        return { cam: quake(fly(t, [[FALL, [1.3, .55, 5.6], [0, 1.2, 0], .50, .10], [5.9, [.2, 1.1, 7.4], [0, 1.15, 0], .44, -.05], [6.5, [X * .6 + .3, 1.2, 6.4], [X * .6, 1.05, 0], .40, 0], [7.4, [X * .7, 1.5, 5.8], [X * .7, .95, .2], .38, 0], [8.3, [X * .8, 4.4, 3.6], [X, .2, -.7], .38, .03], [9.2, [X * .8, 4.6, 3.4], [X, .2, -.7], .36, .04]]), t, .22 * fade(t, FALL, .9) + .06 * fade(t, 6.62, .4)), world: W, focus: [6.5, .2], post: { sat: lerp(1, .10, gray), vignette: lerp(.6, 1.5, gray), flash: .20 * fade(t, FALL + .01, .14), ca: 1 + gray * 1.4 } };
    },
    ink(e, t) {
        const q = t - FALL - .75, g = e.g;
        if (q > 0 && t < 8.95) {
            g.fillStyle = `rgba(0,0,0,${.42 * clamp(q * 4)})`;
            g.fillRect(0, e.H * .74, e.W, e.H * .19);
            e.title("ПОТРАЧЕНО", .5, .835, q, 11, { cols: ["#ff6b58", "#d4231a", "#a80f0c"], side: "#4a0605" });
        }
    }
};

/* ================= Слишком медленно ================= */
const EVENING = { ...DUSK, sun: [-.42, .26, -.80], sunC: [2.7, 1.45, .80], up: [.34, .28, .52], dn: [.18, .11, .14], fog: [.56, .28, .27, .009], sh: [[0, .9, 0], 4.8], mirror: 0, expo: .9 };
function strip(t, shift = 0) {
    floor("plane", box(0, 0, -30, 90, 1, 130), ONE, MAT.road, [-shift, 5.2, .35, 1]);
    for (const s of [1, -1]) {
        for (let i = 0; i < 30; i++) {
            const z = 12 - i * 3 + shift % 6;
            put("box", box(s * 6.6, .34, z, .22, .46, 2.94), i % 2 ? [.80, .78, .74] : [.72, .05, .04], MAT.gloss);
        }
        for (let i = 0; i < 9; i++) put("palm", trs(s * (9.4 + hash(i) * 2), 0, 8 - i * 9 + shift % 9, 0, i * 2, 0, 1.25));
        for (let i = 0; i < 4; i++) put("speaker", box(s * 12.5, 0, -8 - i * 14 + shift % 14, 3, 4 + i, 2), [.8, .8, .9]);
    }
}
// Рекс на трёхколёсном велосипеде: a — фаза педалей
function biker(root, t, a, p = {}, o = {}) {
    put("trike", mul(root, trs(0, 0, 0, 0, 0, 0, 1.3)));
    put("wheel", mul(root, box(0, .44, .81, .42, 1.24, 1.24, a, 0, 0)));
    for (const s of [1, -1]) put("wheel", mul(root, box(s * .42, .26, -.60, .42, .74, .74, a * 1.7, 0, 0)));
    const ped = f => [-.05, .36 + sin(f) * .17, .66 + cos(f) * .15, .2];
    return rex(root, { t, y: -.10, z: .12, lean: .06, fl: ped(a), fr: ped(a + PI), wl: [.38, 1.27, .40], wr: [-.38, 1.27, .40], tail: [0, .60], ...p }, { chain: 1, ...o });
}
function muscle(root, t, o = {}) {
    car(root, [.05, .035, .12], t, { plate: true, ...o });
    // Движок торчит из капота, трубы плюются огнём
    put("box", mul(root, box(0, .86, 1.15, .62, .30, .74)), C.steel, MAT.metal);
    put("box", mul(root, box(0, 1.10, 1.15, .44, .22, .60)), C.gold, MAT.metal);
    for (let i = 0; i < 3; i++) put("tube", mul(root, box(0, 1.20, .95 + i * .2, .09, .10, .09)), C.steel, MAT.metal);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
        put("limb", mul(root, limb([s * .34, .86, .95 + i * .2], [s * .66, .98, .90 + i * .2], .05)), C.steel, MAT.metal);
        if (o.fire) {
            const p = at(root, [s * .72, 1.02, .88 + i * .2]);
            plume(t + i * .13, p, { n: 5, life: .24, v: dir(root, [s * 1.6 * o.fire, 1.9 * o.fire, -1.2]), size: .20 * o.fire, spread: .10, heat: 1.2, cool: .9, a: .9, seed: i * 7 + s });
        }
    }
    for (const s of [1, -1]) sign(mul(root, box(s * 1.012, .60, .2, 2.6, .30, 1, 0, s * PI / 2)), s > 0 ? [512, 128, 512, 64] : [512, 192, 512, 64], 0);
}
const driver = (root, p, o = {}) => man(mul(root, trs(-.36, .13, -.50, 0, 0, 0, .98)), { fist: 1, hl: [-.10, -.10, .34], hr: [-.10, -.10, .34], fl: [0, .1, .3, 0], fr: [0, .1, .3, 0], ...p }, { shirt: C.blue, pants: C.ink, ...o });
export const shades = {
    name: "Слишком медленно", T: 9.4, cuts: [2.2, 4.3, 6.7],
    signs(g, k) {
        g.fillStyle = "#f4f2ea";
        g.fillRect(0, 0, 512, 112);
        g.strokeStyle = "#1c2a5a";
        g.lineWidth = 8;
        g.strokeRect(6, 6, 500, 100);
        text(g, (k.rival || "СОПЕРНИК").toUpperCase(), 256, 60, 78, "#1c2a5a", { fit: 460 });
        // Очки из мема
        g.fillStyle = "#0a0a0c";
        const px = (x, y, w, h) => g.fillRect(512 + x * 20, y * 20, w * 20, h * 20);
        px(0, 0, 25, 1);
        px(2, 1, 9, 1);
        px(14, 1, 9, 1);
        px(3, 2, 8, 1);
        px(14, 2, 8, 1);
        px(4, 3, 6, 1);
        px(15, 3, 6, 1);
        g.fillStyle = "#fff";
        for (const x of [4, 6, 15, 17]) px(x, 1, 1, 1);
        for (const x of [5, 16]) px(x, 2, 1, 1);
        // Пламя на борту
        for (const [y, d] of [[128, 1], [192, -1]]) {
            g.save();
            g.translate(d > 0 ? 512 : 1024, y);
            g.scale(d, 1);
            for (const [c, m] of [["#ff5a14", 1], ["#ffc91f", .62]]) {
                g.fillStyle = c;
                g.beginPath();
                g.moveTo(512, 32 - 30 * m);
                for (let i = 0; i < 5; i++) {
                    g.quadraticCurveTo(420 - i * 70, 32 - 26 * m + i * 9 * m, 330 * (1 - m * .1) - i * 62, 32 + (i % 2 ? 24 : -18) * m);
                    g.quadraticCurveTo(400 - i * 60, 32 + (i % 2 ? 10 : -4) * m, 420 - i * 60, 32 + 4 * m);
                }
                g.lineTo(512, 32 + 30 * m);
                g.fill();
            }
            g.restore();
        }
        // Клетка старта
        for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) {
            g.fillStyle = (i + j) % 2 ? "#f2f0ea" : "#15151a";
            g.fillRect(i * 32, 512 + j * 32, 32, 32);
        }
    },
    cues: [
        [.05, s => s.engine(1.1)], [.35, s => s.beep()], [.95, s => s.beep()], [1.2, s => s.engine(.9)], [1.6, s => s.beep(1)], [1.62, s => { s.skid(.8); s.engineRun(2.3); }], [2.3, s => s.whoosh()], [2.7, s => s.pedal(1.5)], [4.3, s => s.synth(2.4)], [4.35, s => s.engineRun(2.2)], [5.35, s => s.cool()], [6.8, s => s.wind(2.4)], [7.3, s => s.ding()], [8.0, s => s.ding()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, go = 1.62, W = { ...EVENING };
        if (t < 4.3) {
            strip(t);
            sign(box(0, .010, 1.75, 10.6, 1.6, 1, -PI / 2), [0, 512, 512, 96]);
            for (const s of [1, -1]) put("truss", box(s * 5.6, 0, -1.9, 1.2, 4.6, 1.2), ONE);
            put("truss", box(5.6, 4.5, -1.9, 1.2, 11.2, 1.2, 0, 0, PI / 2), ONE);
            const S = trs(0, 3.65, -1.75, 0, 0, 0, 1);
            put("signal", S);
            [[.42, [1, .05, .03], t > .35 && t < go], [0, [1, .62, .05], t > .95 && t < go], [-.42, [.08, 1, .22], t >= go]].forEach(([y, c, on]) => {
                put("ball", mul(S, box(0, y, .16, .165, .165, .06)), on ? c : c.map(v => v * .10), on ? MAT.glow : MAT.gloss, on ? [5, 0, 0, 0] : [0, 0, 0, 0]);
                if (on) puff(at(S, [0, y, .3]), .9, c, .55, PUFF.glow);
            });
            const rev = fade(t, .1, .9) + fade(t, 1.2, .7), dash = max(0, t - go), z = dash * dash * 14, root = trs(1.75 + sin(t * 70) * .006, 0, z, -.03 * rev - (dash > 0 && dash < .9 ? .10 : 0), 0, 0, 1.10);
            if (z < 26) {
                muscle(root, t, { fire: .5 + rev * .8 + (dash > 0 ? 1 : 0) });
                driver(root, { t, head: [t < go ? -.75 * ease(t, .5, .75) * (1 - ease(t, 1.2, 1.4)) : 0, 0, 0], smile: 1, mouth: t < go ? .3 : .8, angry: .6, flap: dash > 0 ? 1 : 0, blink: 0 });
                for (const s of [1, -1]) puff(at(root, [s * .60, .54, 2.30]), .30, [1, .92, .75], .45, PUFF.glow);
            }
            /* Педали крутятся, велосипед — нет */
            const a = dash > 0 ? dash * 34 : sin(t * 5) * .3, blow = seg(t, go + .1, go + .5) * (1 - seg(t, go + 1.1, go + 1.6)), roll = dash * .10;
            const B = biker(trs(-1.65, abs(sin(a)) * .025, roll, 0, 0, sin(a) * .035), t, a, dash > 0 ? { neck: [-blow * .5, -.05 + blow * .2], head: [-blow * .4, 0, sin(a) * .06], jaw: .55, tongue: 1, angry: .8, open: 1, blink: 0, lean: .18 } : { neck: [.45 * ease(t, .7, .9), -.02], head: [.35 * ease(t, .7, .9), 0, 0], jaw: .12, angry: 1 }, { shades: dash > .15 ? null : 1 });
            if (dash > .15) {                       // очки сдуло
                const q = dash - .15, p = toss(at(B.head, [0, .34, .5]), [-1.6, 2.2, 2.6], q, { g: 5, floor: .06 });
                put("shades", trs(...p, q * 7, q * 5, 0, 1.08), ONE, MAT.gloss, [.25, 0, 0, 0]);
            }
            if (dash > 0) for (let i = 0; i < 60; i++) {
                const born = go + i * .035, q = (t - born) / 1.7, h = hash(i), s = i % 2 ? 1 : -1;
                if (q > 0 && q < 1) puff([1.75 + s * .85 + (h - .5) * .5 - q * 1.6 * h, .25 + q * 1.1, min(20, (born - go) ** 2 * 14) - 1.6 - q * .8], .35 + q * 1.5, [.62, .50, .52], .7 * (1 - q), PUFF.smoke, h * 6, h * 9);
            }
            if (dash > .4) for (let i = 0; i < 6; i++) {
                const q = (t * 1.7 + i / 6) % 1, s = i % 2 ? 1 : -1;
                puff(at(B.head, [s * (.28 + q * .5), .5 + sin(q * PI) * .35, .1]), .045, [.7, .88, 1.1], 1 - q, PUFF.drop, 0, 0, .8);
            }
            if (t < 2.2) return { cam: quake(fly(t, [[0, [.6, 2.9, 2.6], [0, 3.35, -1.7], .32, .05], [.5, [.6, 2.6, 3.4], [0, 3.0, -1.7], .36, .04], [1.15, [.2, .85, 6.4], [.1, 1.25, 0], .42, 0], [1.62, [.2, .75, 6.0], [.1, 1.2, 0], .42, 0], [2.2, [-.6, .8, 5.8], [.5, 1.1, 1], .46, -.05]]), t, .015 * rev + .06 * fade(t, go, .6)), world: W, focus: [6, .35] };
            return { cam: quake(fly(t, [[2.2, [-3.9, .8, 3.6], [-1.5, 1.35, .2], .38, .05], [4.3, [-3.2, 1.0, 3.1], [-1.5, 1.45, .3], .36, -.03]]), t, .02), world: W, focus: [4, .6] };
        }
        if (t < 6.7) {
            /* Соперник увозит слово на верёвочке */
            const s = (t - 4.3) * 30, cool = ease(t, 4.9, 5.2), sw = sin(t * 1.9) * .35, root = trs(sw, .02 + abs(sin(t * 17)) * .015, -1.2, 0, PI - cos(t * 1.9) * .06, 0, 1.12);
            strip(t, s);
            muscle(root, t, { fire: 1.2, steer: cos(t * 1.9) * .1 });
            const D = driver(root, { t, twist: cool * .9, head: [cool * 1.75, -.02, sin(t * 3) * .05], smile: 1, mouth: .35, flap: sin(t * 20) * .5, blink: 0, hl: [-.10, -.10, .34], hr: cool > .5 ? [.14, .30, .05] : [-.10, -.10, .34] });
            const y = lerp(1.7, 0, outC(seg(t, 5.2, 5.75)));
            if (t > 5.2) sign(mul(D.head, box(0, .335 + y, .315, .66, .105, 1, 0, 0, 0)), [512, 0, 500, 80], 0);
            L.forEach((ch, i) => {
                const h = down(n / 2), q = i < h ? i - h : i - h + 1, x = q * .98 + (q < 0 ? -.42 : .42), z = 2.2 - abs(q) * .35 + sin(t * 3 + i) * .12, hop = abs(sin(t * 9 + i * 2)) * .10, T = trs(x + sw * .5 + sin(t * 4 + i) * .10, .14 + hop, z, 0, sin(t * 5 + i) * .22, sin(t * 6 + i * 2) * .10);
                put("box", mul(T, box(0, -.05, .02, .70, .05, .34)), [C.red, C.teal, C.yellow, C.violet][i % 4], MAT.wood);
                for (const a of [1, -1]) for (const b of [1, -1]) put("ball", mul(T, trs(a * .26, -.10, .02 + b * .11, 0, 0, 0, .045)), C.white, MAT.gloss);
                const B = tile(T, ch, { ...tileMoves.fly(t, i), fly: 0, y: 0, fl: [.06, 0, 0, 0], fr: [.06, 0, 0, 0] }, { k: .78, seed: i });
                rod(at(root, [(i % 2 ? .5 : -.5), .36, -2.1]), at(B, [0, .10, -.45]), .014, [.62, .50, .32], 0, MAT.cloth);
                if ((t * 9 + i) % 2 < .7) sparks((t * 3 + i * .3) % 1 * .3, at(T, [0, -.12, 0]), 1.6, { n: 7, seed: i * 9 + down(t * 3 + i * .3) * 5, g: 5, size: .045 });
            });
            light([0, 2.2, 5.2], [2.2, 1.5, 1.3], 6);
            return { cam: quake(fly(t, [[4.3, [1.6, .60, 7.0], [0, 1.0, 0], .44, .06], [5.3, [.2, 1.25, 6.4], [0, 1.05, -.4], .40, 0], [6.7, [-.3, 1.45, 5.6], [0, 1.10, -.6], .38, -.03]]), t, .012), world: { ...W, sh: [[0, .8, .8], 5] }, focus: [6.8, .12], post: { zoom: .04, ca: 1.5 } };
        }
        /* А мы ещё тут */
        strip(t);
        sign(box(0, .010, .2, 10.6, 1.6, 1, -PI / 2), [0, 512, 512, 96]);
        const u = t - 6.7, a = u * 2.2, bell = fade(t, 7.3, .3) + fade(t, 8.0, .3);
        const B = biker(trs(-.9 + u * .05, 0, .2 + u * .12, 0, .55, sin(a) * .03), t, a, { neck: [-.15 + .5 * ease(t, 7.4, 7.9), .14], head: [.5 * ease(t, 7.4, 7.9), .12, 0], jaw: .16, tongue: .6, angry: -.8, open: .5, wag: .03 }, { shades: null, tint: [.62, .56, .54] });
        for (let i = 0; i < 9; i++) puff(at(B.head, [(hash(i) - .5) * .5, .4 + ((t * .4 + hash(i * 3)) % 1) * .8, 0]), .22, [.45, .40, .42], .30 * (1 - (t * .4 + hash(i * 3)) % 1), PUFF.smoke, i, i);
        puff(at(B.chest, [.16, -.12, .66]), .3 + bell * .3, [1, .9, .5], .5 * bell, PUFF.glow);
        // Бабуля с тележкой обгоняет
        const gx = lerp(3.2, -.2, seg(t, 6.9, 9.6)), gz = lerp(-1.4, 2.0, seg(t, 6.9, 9.6)), g = trs(gx * .55 + .75, 0, gz, 0, -.25), f = t * 7;
        const T = tile(g, L[0], { ...R0(f), t, lean: .16, hl: [.02, .02, .06], hr: [.06, .02, .50], blink: .30, look: [-.1, 0], sad: .2 }, { k: .84, col: C.violet, seed: 3 });
        put("ball", mul(T, box(0, .34, -.20, .63, .50, .44)), C.red, MAT.cloth);       // платок в горошек
        for (let i = 0; i < 16; i++) {
            const a = i * 2.4, r = .18 + (i % 4) * .13;
            put("ball", mul(T, trs(cos(a) * r, .34 + sqrt(max(0, 1 - (r / .63) ** 2)) * .49, -.20 + sin(a) * r * .68, 0, 0, 0, .042)), C.white, MAT.cloth);
        }
        for (const s of [1, -1]) {
            put("cone", mul(T, box(s * .02, -.50, .44, .07, .22, .05, 0, 0, s * 1.2)), C.red, MAT.cloth);
            put("hoop", mul(T, trs(s * .185, .555, .36, PI / 2, 0, 0, .15)), C.gold, MAT.metal);
        }
        rod(at(g, [-.46, .62, .42]), at(g, [-.50, .02, .60 + sin(f) * .16]), .026, C.wood, 0, MAT.wood);
        // Сумка-тележка едет сзади
        rod(at(g, [.44, .62, .02]), at(g, [.52, .22, -.78]), .020, C.steel, 0, MAT.metal);
        put("box", mul(g, box(.52, .44, -.92, .44, .62, .32, -.25)), [.12, .30, .62], MAT.stripes, [7, 0, 0, 0]);
        for (const s of [1, -1]) put("ball", mul(g, box(.52 + s * .22, .10, -.98, .04, .10, .10)), C.black, MAT.gloss);
        // Перекати-поле
        const w = trs(lerp(6, -7, seg(t, 6.7, 9.4)), .34 + abs(sin(t * 4)) * .35, -2.4, 0, 0, t * 5, .34);
        for (let i = 0; i < 6; i++) put("hoop", mul(w, trs(0, 0, 0, i * 1.1, i * .7, i, .9 - i * .04)), [.42, .28, .14], MAT.wood);
        return { cam: fly(t, [[6.7, [.4, .75, 5.2], [-.5, 1.25, .2], .40, .03], [9.4, [.2, 1.0, 5.8], [-.2, 1.25, .4], .40, -.02]]), world: { ...W, sun: [-.5, .42, .62], sunC: [2.2, 1.3, .85] }, focus: [5.2, .4] };
    },
    ink(e, t) {
        const who = (e.k.rival || "Соперник");
        e.label("Спасибо за слово!", .72, .14, t - 5.5, 4, { len: 1.1, tail: -1 });
        e.title("СЛИШКОМ МЕДЛЕННО!", .5, .88, t - 7.6, 9.5, { from: 7.6, rot: -.02, cols: ["#fff", "#ffd9a0", "#ff7a2f"], side: "#5a1f3d" });
        e.label(who + " уже дома, пьёт чай", .5, .12, t - 7.9, 3.8, { share: .8 });
    }
};
const R0 = a => tileMoves.run(a, 0);
