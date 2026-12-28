/* Проигрыши: метеорит, похищение, слив */
import { rex, man, limb, mul3 } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, sign, text, own, plain, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at, dir } = M;
const { sin, cos, abs, max, min, sqrt, PI, floor: down } = Math;
const ONE = [1, 1, 1];

/* ================= Вымирание ================= */
const BEACH = { ...DAY, sun: [.42, .58, .60], sunC: [2.7, 2.35, 1.85], up: [.36, .48, .60], dn: [.30, .24, .15], fog: [.62, .78, .86, .005], sky: { top: lin(0x1f78c8), mid: lin(0x66b8e8), low: lin(0xd6eef2), land: lin(0x6fb0b8), sun: [1, .92, .75], clouds: .7 }, expo: .80, sh: [[0, .8, .4], 4.6], far: 160 };
const ASH = { ...DUSK, sun: [-.5, .45, .55], sunC: [1.25, .62, .34], up: [.16, .12, .13], dn: [.16, .06, .03], rimA: [.9, .28, .08], rimB: [.35, .12, .06], fog: [.20, .10, .07, .030], sky: { top: lin(0x1c1216), mid: lin(0x4a2420), low: lin(0xa8482a), land: lin(0x1a1012), sun: [1.2, .5, .2], clouds: 1 }, expo: 1.0, sh: [[0, .8, .4], 4.6], far: 160 };
function beach(t, k, o = {}) {
    const burnt = o.burnt, wind = o.wind || 0;
    put("plane", box(0, 0, 4, 90, 1, 19), burnt ? [.13, .10, .09] : [.64, .44, .23], MAT.sand);
    put("plane", box(0, -.05 + sin(t * .9) * .02, -40, 260, 1, 70), burnt ? [.05, .025, .02] : [.03, .28, .34], MAT.water, [0, burnt ? 0 : .5, 0, 0]);
    if (!burnt) for (let i = 0; i < 46; i++) {      // пена у берега
        const x = (i - 23) * .62 + hash(i) * .3, z = -5.35 + sin(t * .9 + hash(i * 3) * .8) * .35 + hash(i * 5) * .25;
        put("ball", box(x, -.02, z, .44, .05, .13 + hash(i * 7) * .10), [.86, .92, .93], MAT.cloth);
    }
    [[-5.0, -2.6, 1.15, .4], [5.6, -3.2, 1.25, 2.4], [-8.2, -4.2, 1.35, 4], [8.8, -4.4, 1.1, 1]].forEach(([x, z, s, a], i) => {
        const lean = sin(t * 1.1 + i) * .03 + wind * (1.05 + sin(t * 23 + i) * .10);
        if (burnt) {
            put("limb", mul(trs(x, 0, z, 0, a, .06), box(0, -.1, 0, .13 * s, (2.1 + hash(i)) * s, .13 * s)), [.03, .025, .025], MAT.wood);
            puff([x, 2.4 * s, z], .5, [1, .35, .08], .5, PUFF.glow);
            plume(t, [x + .1, 2.3 * s, z], { n: 9, life: 1.8, v: [.3, 1, 0], size: .3, spread: .3, c: [.06, .05, .05], heat: .8, cool: 3, seed: i * 9 });
        } else put("palm", mul(trs(x, 0, z, lean, 0, 0), trs(0, 0, 0, 0, a, 0, s)));
    });
    put("volcano", trs(-26, -1.4, -58, 0, 1, 0, 2.6), burnt ? [.7, .7, .7] : [1.5, 1.35, 1.1]);
    plume(t, [-26, 11.5, -58], { n: 12, life: 6, v: [1.1, 2.2, 0], size: 3.2, spread: 2.4, c: [.5, .48, .5], a: .7, heat: burnt ? 1.2 : 0, cool: 2.5 });
}
// Рекс в шезлонге
const CHAIR = trs(0, 0, 0, 0, 0, 0, 1.42);
function sunbath(t, p, o = {}, col = ONE) {
    put("lounger", CHAIR, col, o.mat ?? -1);
    const lie = { t, y: -.06, z: -.30, lean: -.72, fl: [.02, .62, .74, -1.0], fr: [.02, .62 + max(0, sin(t * 6)) * .05, .74, -1.0 + sin(t * 6) * .16], neck: [0, .30], head: [0, .36, 0], hl: [.02, -.12, .22], hr: [.03, -.02, .24] };
    return rex(trs(0, 0, 0), { ...lie, ...p }, { noTail: 1, chain: 1, ...o });
}
const cupOf = (B, t, col) => {
    const h = at(B.chest, [-.44, .06, .50]);
    put("drink", trs(h[0], h[1] - .10, h[2], 0, 0, sin(t * 2) * .05, 1.15), col || ONE);
    return h;
};
function castle(t, k, o = {}) {                     // слово из песка на переднем плане
    word3d(trs(0, .36, 2.75, -.10, 0, 0), k.word, { size: .62, fit: 3.8, deep: 1.6, col: o.col || [.78, .50, .22], mat: o.mat ?? MAT.sand, ex: o.ex, each: o.each });
}
const HIT = 5.95;
// Зонтик из коктейля: им Рекс и прикрылся
const cocktail = (m, k = 1) => {
    put("cone", mul(m, box(0, .34 * k, 0, .30 * k, .17 * k, .30 * k)), C.pink, MAT.cloth);
    put("tube", mul(m, box(0, -.10 * k, 0, .012, .50 * k, .012)), C.wood, MAT.wood);
};
export const meteor = {
    name: "Вымирание", T: 10.4, cuts: [2.5, 4.7, 5.85, 7.25],
    cues: [
        [.05, s => s.bossa(2.4)], [1.05, s => s.grunt()], [1.95, s => s.grunt()], [2.6, s => s.rumble(2.1)], [3.95, s => s.pop()], [4.7, s => s.whoosh()], [4.85, s => s.yeehaw()], [HIT, s => { s.boom(1.5); s.bass(); }], [6.35, s => s.wind(.9)], [6.45, s => s.scream()],
        [7.35, s => s.fire(3)], [7.85, s => s.cough()], [9.0, s => s.slurp()], [9.75, s => s.burp()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 4.7) {
            /* Курорт. Рекс тянется к трубочке: лапка коротка, язык тоже */
            const grow = inQ(seg(t, 2.4, 4.7)), sun = { ...BEACH, sunC: V.mix(BEACH.sunC, [3.2, 1.7, .9], grow) }, w = K.view.w;
            beach(t, k);
            const try1 = sin(seg(t, .55, 1.35) * PI), try2 = sin(seg(t, 1.45, 2.35) * PI), reach = max(try1 * .8, try2), strain = sin(t * 47) * .02 * reach;
            const lazy = { jaw: .10, neck: [-.10, .24], head: [-.12, .28, 0], hr: [.10, .04, .22] };
            const lick = { jaw: .38, tongue: 1, neck: [-.34, .40], head: [-.42 + strain, .30, -.12], hr: [.05, .13, .24], blink: 0, open: 1, angry: .2, look: [-.2, -.1] };
            const turn = ease(t, 3.05, 3.25), peek = ease(t, 3.35, 3.5), front = ease(t, 3.62, 3.76), cover = ease(t, 3.95, 4.12);
            const stare = { jaw: .05 + peek * .35, neck: [.62, .06], head: [1.0, .02 - peek * .05, 0], open: 1, blink: 0, angry: -1, hr: [.06, -.02, .24], hl: [.06, -.06, .22] };
            const oh = { jaw: .02, neck: [-.12, .24], head: [-.14, .24, 0], open: .75, blink: t > 3.80 && t < 3.90 ? 1 : 0, angry: -.8, look: [0, 0], hr: [.06, -.02, .24], hl: [.06, -.06, .22] };
            const hide = { ...oh, bend: .14, neck: [-.12, .42], head: [-.14, .30, 0], blink: 1, jaw: .02, hl: [-.12, .30, .20], hr: [-.02, .02, .22], side: sin(t * 48) * .012 };
            const B = sunbath(t, mix(mix(mix(mix(lazy, lick, reach), stare, turn), oh, front), hide, cover), { shades: 1 - max(peek, turn * .5) });
            cupOf(B, t);
            if (t > 3.9) cocktail(trs(...add3(at(B.head, [.02, .40, .20]), [0, .06, 0]), .06, 0, -.06 + sin(t * 40) * .02), K.back(seg(t, 3.93, 4.15)) + .001);
            put("umbrella", trs(-2.95, .25, -1.9, .08, 0, -.14, 2.7), C.red);
            castle(t, k);
            // Плитки играют в мяч и купаются
            const f = t * 1.5, a = f % 1, side = down(f) % 2, bx = [2.2 * w + .2, 4.0 * w], p = [lerp(bx[side ? 1 : 0], bx[side ? 0 : 1], a), 1.15 + sin(a * PI) * 1.3, -1.9], run = seg(t, 2.75, 3.05), wake = i => ease(t, 2.6 + i * .10, 2.75 + i * .10);
            bx.forEach((x, i) => {
                const hit = max(0, cos((f - i) * PI)) ** 6, idle = { t, y: hit * .16, squash: .06 - hit * .1, look: [i ? -.15 : .15, .15], hl: [.10, .10 + hit * .5, .34], hr: [.10, .10 + hit * .5, .34] };
                tile(trs(x + run * (t - 2.9) * (i ? .5 : .15), 0, -1.9 + run * (t - 2.75) * 1.5, 0, lerp(i ? -.6 : .6, 0, run)), L[i], run > .5 ? tileMoves.panic(t, i) : mix(idle, { t, fear: 1, look: [.1, .25], hl: [-.1, .2, .4], hr: [-.1, .2, .4] }, wake(i)), { k: .74, seed: i });
            });
            put("ball", trs(...(t > 2.75 ? toss([3.0 * w, 1.8, -1.9], [.6, 2, .6], t - 2.75, { floor: .24 }) : p), min(t, 4) * 5, t * 3, 0, .24), C.white, MAT.stripes, [2.2, 0, 0, 0]);
            L.slice(2).forEach((ch, i) => {
                const step = min(1.25, 4.4 / max(1, n - 3)) * w, x = -3.0 * w - .2 + i * step * .8, z = -6.4 - (i % 2) * .9, go = wake(i + 2), T = trs(x, -.30 + sin(t * 2 + i) * .06, z + go * max(0, t - 2.9) * 1.1, 0, .1);
                own(() => {
                    tile(T, ch, go > .5 ? { ...tileMoves.panic(t, i), y: 0 } : [{ t, lean: -.35, hl: [.16, .45, -.10], hr: [.16, .45, -.10], blink: 1 }, { t, hl: [.30, .10 + sin(t * 5) * .2, .1], hr: [.30, .10 - sin(t * 5) * .2, .1] }, { t, side: sin(t * 2) * .14, hl: [.10, .60 + sin(t * 9) * .08, .1], hr: [.24, 0, .1] }][i % 3], { k: .74, seed: i + 2 });
                    put("hoop", mul(T, trs(0, .42, 0, 0, 0, 0, .60)), [C.pink, C.yellow, C.teal][i % 3], MAT.gloss);
                });
            });
            // Камень в небе
            if (t > 2.4) {
                const q = V.mix([34, 40, -110], [12.5, 13.6, -34], grow), s = lerp(1.6, 4.4, grow);
                put("meteor", trs(...q, t, t * .7, 0, s), ONE, MAT.rock, [1.4, 0, 0, 0]);
                for (let i = 0; i < 26; i++) {
                    const b = (i / 26 + t * 1.4) % 1, h = hash(i * 3);
                    puff([q[0] + b * 13 * s * .4 + (h - .5) * s, q[1] + b * 17 * s * .4 + (hash(i * 5) - .5) * s, q[2] - b * 6], s * (1.1 - b * .6), [.22, .16, .15], .8 * (1 - b), PUFF.smoke, h * 6, h * 9, 1.15 - b * 1.1);
                }
                puff(q, s * 5, [1, .45, .12], .6, PUFF.glow);
                light([4, 4, -3], [6, 2.4, .7].map(v => v * grow), 12);
            }
            if (t < 2.5) return { cam: fly(t, [[0, [1.9, 1.4, 6.2], [.2, 1.05, 0], .40, .03], [2.5, [.5, 1.5, 5.3], [.05, 1.15, 0], .39, 0]]), world: sun, focus: [5.6, .3] };
            return { cam: quake(fly(t, [[2.5, [-.9, 1.0, 5.8], [.55, 1.75, -1], .46, -.03], [3.9, [-.9, 1.0, 5.3], [.55, 1.80, -1], .46, -.04], [4.7, [-.7, 1.0, 4.7], [.40, 1.75, -1], .45, -.05]]), t, .02 * grow), world: sun, focus: [5.2, .12] };
        }
        if (t < 5.85) {
            /* Верхом на метеорите */
            const W = { ...BEACH, sun: [.3, .35, .85], sunC: [2.4, 1.75, 1.2], up: [.22, .28, .48], sh: [[0, .4, 0], 4], fog: [.3, .5, .8, 0], sky: { top: lin(0x0a1440), mid: lin(0x274f9c), low: lin(0x8fc0de), land: lin(0x4a86a8), sun: [1, .8, .6], clouds: .9 }, expo: .82 }, sw = sin(t * 9) * .05;
            const buck = abs(sin((t - 4.7) * 8)), m = trs(0, 0, 0, .15 - buck * .06, sw, sin(t * 7) * .06);
            put("meteor", mul(m, trs(0, 0, 0, 0, .4, 0, 2.0)), ONE, MAT.rock, [1.0, 0, 0, 0]);
            const lay = K.layout(k.word, .92), s = min(1, 3.9 / lay.total);
            L.forEach((ch, i) => {
                const a = lay.at[i] * s / 2.05;
                put("@" + ch, mul(m, mul(trs(sin(a) * 2.02, .15, cos(a) * 2.02, 0, a, 0, .92 * s), box(0, 0, 0, 1, 1, 1.3))), C.gold, MAT.metal, [.05, 0, .35, 0]);
            });
            // Ковбой: родео, шляпа отстаёт от головы
            own(() => {
                const c = mul(m, trs(0, 1.74 + buck * .16, .40, .12, 0, sin(t * 8) * .14)), T = tile(c, L[0], { t, lean: -.10 + buck * .22, fl: [.20, .10, .12, 0], fr: [.20, .10, .12, 0], hl: [.18, .66 + sin(t * 16) * .12, .06], hr: [-.05, -.18, .34], blink: 0, look: [0, .05] }, { k: .80, col: C.near }), H = trs(0, .72 + (1 - buck) * .14, -.02, .05, 0, sin(t * 8) * .10);
                put("tube", mul(T, mul(H, box(0, 0, 0, .56, .035, .50))), lin(0x8a5a2c), MAT.leather);
                put("tube", mul(T, mul(H, box(0, 0, 0, .30, .30, .27))), lin(0x9a6632), MAT.leather);
            });
            for (let i = 0; i < 60; i++) {
                const b = (i / 60 + t * 2.4) % 1, h = hash(i * 3), a = h * TAU, r = 1.5 + hash(i * 5) * .7 + b * .8;
                puff([cos(a) * r, sin(a) * r + b * 2.2, -.2 - b * 8], .9 + b * .9, [.25, .17, .15], .75 * min(1, b * 8) * (1 - b), PUFF.smoke, a, h * 9, .92 - b * .8);
            }
            for (let i = 0; i < 40; i++) {                                // встречный ветер
                const b = (hash(i) + t * 1.8) % 1, a = hash(i * 7) * TAU, r = 2.6 + hash(i * 3) * 4;
                puff([cos(a) * r, sin(a) * r, 6 - b * 16], .30, [.9, .95, 1], .35, PUFF.spark, a - PI / 2, 0, .06);
            }
            puff([0, 0, -1], 7, [1, .36, .08], .30, PUFF.glow);
            light([0, 1.2, 3.6], [4.2, 2.8, 1.8], 7);
            return { cam: quake(fly(t, [[4.7, [1.7, .6, 7.0], [0, 1.05, 0], .47, .12], [5.85, [-.7, 1.1, 6.0], [0, 1.10, 0], .47, -.05]]), t, .05), world: W, focus: [4.6, .2], post: { ca: 1.8, zoom: .10 } };
        }
        if (t < 7.25) {
            /* Бабах на горизонте. Зонтик не помог */
            const u = t - HIT, wind = u > 0 ? smooth(seg(u, .38, .55)) * (1 - seg(u, 1.05, 1.3) * .4) : 0, hot = u > 0 ? Math.exp(-u * 1.1) : 0, look = ease(u, .06, .20);
            beach(t, k, { wind });
            if (u < .02) put("meteor", trs(9 - u * 20, 6 - u * 30, -42, t, 0, 0, 3.6), ONE, MAT.rock, [1.4, 0, 0, 0]);
            blast(u * .8, [6, .5, -42], 13, { seed: 3, n: 44, up: 1.1 });
            if (u > 0) for (let i = 0; i < 40; i++) {
                const a = i / 40 * TAU, d = outC(u / 1.6) * 26;
                puff([6 + cos(a) * d, .8, -42 + sin(a) * d * .8], 3.2 + u * 2, [.75, .72, .7], .5 * (1 - u / 1.6), PUFF.smoke, a, i);
            }
            light([3, 5, -6], [11, 5, 1.8].map(v => v * hot), 26);
            const hide = { bend: .14, neck: [-.05, .42], head: [-.05, .28, 0], blink: 1, jaw: .02, hl: [-.12, .30, .20], hr: [-.02, .02, .22] };
            const peep = { neck: [-.05, .42], head: [-.05, .34, 0], blink: 0, open: 1, angry: -.9, jaw: .06, look: [0, .1], hl: [-.12, .30, .20], hr: [-.02, .02, .22] };
            const blown = { bend: .20, neck: [sin(t * 31) * .05, .44], head: [sin(t * 37) * .07, .10, sin(t * 29) * .10], jaw: .85, tongue: 1, open: 1, blink: 0, angry: -1, shake: 1.4, hl: [.10, .10, .30], hr: [.10, .06, .30], look: [0, .1] };
            const B = sunbath(t, mix(mix(hide, peep, look), blown, wind), { shades: 0 });
            if (u < .40) cocktail(trs(...add3(at(B.head, [.02, .40, .20]), [0, .06, 0]), .06, 0, 0));
            else cocktail(trs(...toss([.02, 2.0, .2], [1.2, 3.2, 6.5], u - .40, { g: 3, floor: -2 }), u * 9, 0, u * 7));
            cupOf(B, t);
            castle(t, k, { each: i => {
                const q = max(0, u - .42 - hash(i) * .12);
                return q > 0 ? { x: (hash(i * 3) - .5) * q * 9, y: q * 2.2, z: q * 7, rx: q * 6, rz: q * 4 * (hash(i) - .5), k: max(.01, 1 - q * 1.6) } : {};
            } });
            if (wind) for (let i = 0; i < 60; i++) {
                const b = (hash(i) + t * 1.9) % 1;
                puff([(hash(i * 3) - .5) * 9, .15 + hash(i * 5) * 2.6, -6 + b * 11], .5 + hash(i * 7) * .5, [.80, .62, .42], .22 * wind, PUFF.smoke, i, i);
            }
            return { cam: quake(fly(t, [[5.85, [-1.2, 1.5, 5.7], [.8, 1.75, -4], .44, .02], [7.25, [-.8, 1.45, 5.2], [.55, 1.65, -4], .43, -.03]]), t, .16 * fade(t, HIT, .7) + .05 * wind), world: { ...BEACH, sunC: V.mix(BEACH.sunC, [3.4, 1.5, .6], hot), sun: [.3, .5, .6] }, focus: [5.4, .1], post: { flash: .30 * fade(t, HIT + .02, .30), ring: [.62, .52, u * .9, u > 0 ? max(0, 1 - u) : 0], ca: 1.6 } };
        }
        /* Уголёк. Зато трубочку наконец-то загнуло как надо */
        const cough = fade(t, 7.85, .5), see = ease(t, 8.5, 8.65), sip = ease(t, 8.85, 9.0), burp = t - 9.75;
        beach(t, k, { burnt: 1 });
        const blink = (t > 8.10 && t < 8.22) || (t > 8.32 && t < 8.44) ? 1 : 0;
        const sit = { neck: [0, .46 - cough * .12], head: [0, .42 - cough * .16, 0], jaw: .03 + cough * .7, open: .95, blink, angry: -.7, look: [0, 0], hl: [.02, -.14, .22], hr: [.05, .13, .24] };
        const eye = { ...sit, neck: [-.12, .44], head: [-.16, .38, 0], look: [-.28, -.12], jaw: .04 }, bliss = { ...eye, head: [-.10, .36, .08], blink: 1, jaw: .07 + .03 * sin(t * 26) * (t < 9.6 ? 1 : 0), angry: .4, look: [0, 0] };
        const B = sunbath(t, mix(mix(sit, eye, see), burp > 0 ? { ...bliss, jaw: .05 + .55 * fade(t, 9.75, .5), blink: burp > .3 ? 0 : 1, open: .5 } : bliss, sip), { shades: null, tint: [.30, .27, .26], mat: MAT.leather, eye: [.9, .5, .1], seed: 20 }, [.12, .09, .08]);
        const h = cupOf(B, 0, [.14, .12, .12]), lip = at(B.head, [-.17, -.02, .80]), top = [h[0] + .05, h[1] + .32, h[2]], bend = ease(t, 8.35, 8.6), tip = V.mix([top[0] + .16, top[1] + .02, top[2] + .04], lip, bend);
        rod([h[0] + .02, h[1] + .10, h[2]], top, .024, [.95, .12, .08], 0, MAT.gloss);
        rod(top, tip, .024, [.95, .12, .08], 0, MAT.gloss);
        for (let i = 0; i < 3; i++) plume(t + i, at(B.head, [(i - 1) * .16, .42, .05]), { n: 8, life: 1.7, v: [.1, .7, 0], size: .15, spread: .12, c: [.16, .15, .15], a: .5, seed: i * 5 });
        // Кольца дыма: одно от кашля, второе — с удовольствием
        for (const [at0, up] of [[7.85, .3], [9.75, .5]]) if (t > at0) {
            const m = at(B.head, [0, .02, 1.0]), q = t - at0;
            for (let i = 0; i < 18; i++) {
                const a = i / 18 * TAU, r = .10 + q * .34;
                puff([m[0] + cos(a) * r, m[1] + .1 + sin(a) * r + q * up - .25 * q, m[2] + .1 + q * .9], .13 + q * .10, [.44, .41, .40], .75 * max(0, 1 - q / 1.3), PUFF.smoke, a, i);
            }
        }
        castle(t, k, { col: [.30, .22, .19], mat: MAT.rock, ex: [.42, 0, 0, 0], each: i => ({ rz: (hash(i * 3) - .5) * .25, y: (hash(i * 5) - .5) * .06 }) });
        const lay = K.layout(k.word, .62), s = min(1, 3.8 * K.view.w / lay.total);
        own(() => lay.at.forEach((x, i) => plume(t, [x * s, .62, 2.6], { n: 7, life: 1.3, v: [.05, .6, 0], size: .13, spread: .22, c: [.10, .09, .09], heat: .7, cool: 3, a: .5, seed: i * 7 })));
        light([0, .5, 3.6], [2.2, .8, .2], 3);
        light([.5, 2.3, 2.6], [6.5, 4.4, 3.2], 4.5);
        for (let i = 0; i < 70; i++) {                   // пепел и угольки
            const y = 5 - ((t * (.35 + hash(i) * .4) + hash(i * 3) * 5) % 5), x = (hash(i * 5) - .5) * 9 + sin(t + i) * .3, z = 3.5 - hash(i * 7) * 8;
            if (i % 3) puff([x, y, z], .035, [.45, .42, .40], .8, PUFF.smoke, i, i);
            else puff([x, 5 - y, z], .045, [4, 1.3, .2], .8, PUFF.glow);
        }
        return { cam: fly(t, [[7.25, [.4, 1.55, 5.6], [0, 1.25, 0], .37, .03], [8.4, [.1, 1.5, 5.3], [0, 1.30, 0], .36, 0], [8.9, [-.45, 1.75, 4.3], [-.12, 1.45, 0], .33, 0], [9.6, [-.4, 1.75, 4.3], [-.10, 1.42, 0], .33, 0], [10.4, [0, 1.6, 5.3], [0, 1.15, .2], .38, 0]]), world: ASH, focus: [5.0, .3], post: { bloom: .18 } };
    },
    ink(e, t) {
        e.label("СЗАДИ!", .84, .55, t - 2.85, 4.4, { len: .75, tail: -1 });
        e.title("ВЫМИРАНИЕ 2.0", .5, .89, t - 9.1, 10, { from: 9.1, rot: -.02, cols: ["#fff3c4", "#ff9a2e", "#c22a10"], side: "#3b0f08" });
    }
};

/* ================= Похищение ================= */
const FIELD = { ...NIGHT, sun: [-.4, .65, .5], sunC: [.80, .98, 1.45], up: [.12, .16, .30], dn: [.06, .06, .08], rimA: [.10, .30, .16], rimB: [.12, .30, .60], fog: [.03, .05, .09, .022], sh: [[0, 1, 0], 4.8], expo: 1.1 };
const RAY = [.30, 1, .62];
export function saucer(m, t, load = 0) {
    put("saucer", m);
    pane("ball", mul(m, box(0, .36, 0, .82, .66, .82)), [.6, 1, .85], [0, 0, 0, .10], MAT.gloss);
    for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU, on = (i + down(t * 9)) % 3 === 0;
        put("ball", mul(m, trs(cos(a) * 1.72, -.035, sin(a) * 1.72, 0, 0, 0, .085)), load > .5 ? [1, .10, .05] : [.35, 1, .6], MAT.glow, [on ? 7 : 1.1, 0, 0, 0]);
    }
    // Пилоты — кубики с антеннами. Они не из слова, поэтому собраны из форм, а не из tile
    for (const s of [1, -1]) {
        const T = mul(m, mul(trs(s * .30, .16, .16, 0, s * .25, sin(t * 6 + s) * .06), box(0, .23, 0, .46, .46, .46)));
        put("tile", T, [.30, .85, .45]);
        plain(() => put("@" + (s > 0 ? "Ъ" : "Ь"), mul(T, box(0, -.02, .41, .52, .52, .55)), C.white, MAT.gloss));
        for (const q of [1, -1]) {
            put("ball", mul(T, trs(q * .185, .555, .20, 0, q * .06, 0, .165 * (1 + load * .25))), [.06, .06, .08], MAT.eye, [0, -.25, .50 - load * .16, 0]);
            put("lid", mul(T, trs(q * .185, .555, .20, -.75, q * .06, q * (load ? 0 : .25), .177 * (1 + load * .25))), [.30, .85, .45], MAT.gloss);
        }
        for (const q of [1, -1]) {
            put("limb", mul(T, limb([q * .18, .70, 0], [q * .26, 1.05, 0], .03)), C.ink, MAT.gloss);
            put("ball", mul(T, trs(q * .26, 1.10, 0, 0, 0, 0, .07)), RAY, MAT.glow, [3, 0, 0, 0]);
        }
    }
}
function corn(t, wind = 0) {
    put("plane", box(0, 0, -4, 70, 1, 60), [.10, .13, .06], MAT.grass);
    for (let r = 0; r < 9; r++) for (let i = 0; i < 26; i++) {
        const x = (i - 12.5) * .72 + (r % 2) * .3 + (hash(r * 31 + i) - .5) * .3, z = -2.6 - r * .85 + (hash(r * 7 + i * 3) - .5) * .4;
        if (hypot(x, (z + .6) * 1.1) < 3.1) continue;
        const d = max(.4, hypot(x, z)), w = wind * .45 * (1 + sin(t * 21 + i + r) * .3);
        put("corn", mul(trs(x, 0, z, z / d * w + sin(t * 1.4 + x) * .03, 0, -x / d * w), trs(0, 0, 0, 0, hash(i + r * 9) * 6, 0, 1.15 + hash(i * 5 + r) * .35)));
    }
}
const hypot = Math.hypot;
const FIRE = [-.15, 0, 1.75];
// Зефирка; hot — поджарилась
const marsh = (p, k = 1, a = 0, hot = 0) => put("ball", box(...p, .105 * k, .090 * k, .105 * k, a, 0, a * .7), V.mix([.92, .90, .86], [.80, .50, .22], hot), MAT.cloth);
export const ufo = {
    name: "Похищение", T: 10.2, cuts: [2.4, 4.75, 7.1],
    signs(g, k) {
        text(g, "ПЕРЕГРУЗ", 256, 64, 92, "#ff4a2e", { fit: 480 });
    },
    cues: [
        [.05, s => s.crickets(1.4)], [.2, s => s.fire(3.4)], [1.1, s => s.theremin(3)], [2.45, s => s.beamUp(1.7)], [3.95, s => s.hm()], [4.35, s => s.pop()], [5.05, s => s.whoosh()], [5.2, s => s.chomp()], [5.55, s => s.chomp()], [5.4, s => s.alarm(1)], [5.95, s => s.chomp()], [6.3, s => s.whistleDown(.4)], [6.72, s => { s.thud(); s.boom(.6); }],
        [7.15, s => s.whoosh()], [8.75, s => s.whistleDown(.45)], [9.2, s => s.chomp()], [9.75, s => s.ding()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, w = K.view.w;
        if (t < 7.1) {
            const near = ease(t, 1.0, 2.0), W = { ...FIELD }, slide = ease(t, 4.02, 4.30), home = [1.45 * w, 0, -1.7], hover = V.mix(home, [-.25 * w, 0, 1.15], slide);
            corn(t, near * .9);
            /* Костёр */
            const wet = 1 - seg(t, 4.75, 5.1);
            for (let i = 0; i < 5; i++) put("limb", limb([FIRE[0] + cos(i * 1.26) * .42, .05, FIRE[2] + sin(i * 1.26) * .34], [FIRE[0] + cos(i * 1.26 + 2.6) * .10, .30, FIRE[2] + sin(i * 1.26 + 2.6) * .10], .07), C.dark, MAT.wood);
            if (wet > 0) {
                plume(t, [FIRE[0], .20, FIRE[2]], { n: 14, life: .55, v: [0, 1.25, 0], size: .26, spread: .20, heat: 1.15 * wet, cool: 1.1, a: .8 * wet });
                light([FIRE[0], .9, FIRE[2] + .3], [4.2, 1.8, .5].map(v => v * wet * (.9 + .1 * sin(t * 19))), 5);
            }
            /* Тарелка */
            const leap = 5.02, fall = 6.28, heavy = seg(t, 5.2, 5.5) * (t < fall ? 1 : 0), dropped = t > fall, jolt = dropped ? K.back(seg(t, fall, fall + .3)) * 1.6 : 0;
            const S = trs(hover[0], lerp(14, 6.0, back(near)) - heavy * (.7 + sin(t * 26) * .05) + jolt, hover[2], sin(t * 2) * .06, t * .4, cos(t * 1.7) * .06 + heavy * sin(t * 11) * .12, 1.05);
            if (near > 0) {
                saucer(S, t, heavy ? 1 : 0);
                const foot = [hover[0], 0, hover[2]], top = at(S, [0, -.40, 0]);
                if (t > 1.8 && !dropped) {
                    const b = seg(t, 1.8, 2.2);
                    beam(top, foot, .5, 1.75 * b + .2, RAY.map(v => v * .34 * b), .35);
                    light([foot[0], 2.4, foot[2] + .8], RAY.map(v => v * 4.2 * b), 5);
                    for (let i = 0; i < 5; i++) {
                        const q = (t * .8 + i / 5) % 1;
                        put("hoop", box(lerp(foot[0], top[0], q), lerp(.05, top[1], q), foot[2], lerp(1.7, .5, q), .06, lerp(1.7, .5, q)), RAY, MAT.glow, [1.2, 0, 0, 0]);
                    }
                    puff([foot[0], .1, foot[2]], 2.0, RAY, .35 * b, PUFF.glow);
                }
                puff(top, 1.5, RAY, .4, PUFF.glow);
                if (heavy && down(t * 5) % 2) sign(box(hover[0], S[13] - .15, hover[2] + 2.25, 2.5, .625, 1), [0, 0, 512, 128], 3.2);
            }
            /* Плитки улетают по одной — у Рекса за спиной */
            if (t < 4.75) L.forEach((ch, i) => {
                const u = n > 1 ? i / (n - 1) : .5, x = lerp(.55, 3.2, u) * w, z = -.75 + sin(u * PI) * -.5 + (w < 1 ? .2 : 0), size = min(.74, 3.1 * w / n), go = 2.45 + i * (1.25 / n), q = clamp((t - go) / .95);
                if (q >= 1) return;
                const e = q * q * (3 - 2 * q), sp = q * 4 + i * 1.7, r = (1 - e) * .8 * sin(min(1, q * 3) * PI / 2), v = min(1, q * 2.4), pos = q > 0 ? [lerp(x, home[0] + cos(sp) * r, v), e * 5.0, lerp(z, home[2] + sin(sp) * r, v)] : [x, 0, z];
                const up = ease(t, 1.55 + i * .07, 1.75 + i * .07), listen = [{ t, look: [-.2, .05], hl: [-.02, -.10, .42], hr: [-.02, -.10, .42], squash: sin(t * 3) * .02 }, { t, look: [-.2, .05], fear: .4, hl: [-.18, .20, .50], hr: [-.18, .20, .50] }, { t, look: [-.2, .1], side: .12, hl: [.05, -.36, .1], hr: [.02, .22, .40] }][i % 3];
                const awe = { t, fear: 1, lean: -.16, look: [.05, .3], hl: [.16, -.05, .25], hr: [.16, -.05, .25], side: sin(t * 40 + i) * .015 };
                const lift = [{ ...tileMoves.fly(t, i) }, { t, fly: 1, blink: 1, lean: .5, hl: [.05, .60, .35], hr: [.05, .60, .35], fl: [0, .1, -.3, 0], fr: [0, .1, -.3, 0] }, { t, fly: 1, fear: 1, hl: [.36, .1 + sin(t * 24) * .25, 0], hr: [.36, .1 - sin(t * 24) * .25, 0], fl: [.1, 0, .2, 0], fr: [.1, 0, -.2, 0] }][i % 3];
                tile(trs(...pos, q * .5, lerp(-.45, 0, u) * (1 - v) + sin(q * 5 + i) * .5 * v, sin(q * 9) * .3), ch, q > 0 ? lift : mix(listen, awe, up), { k: size * (1 - e * .15), seed: i });
            });
            /* Рекс: жарит зефир и ничего вокруг не видит */
            const hot = seg(t, .3, 3.6), offer = ease(t, 3.72, 3.90), empty = ease(t, 4.22, 4.38), lostAt = 4.40, lost = t > lostAt, crouch = ease(t, 4.76, 4.96) * (1 - seg(t, leap, leap + .06));
            const j = t - leap, flyUp = j > 0 ? lerp(0, 1.25, outC(seg(j, 0, .35))) + (sin(j * 6) * .12 - .1) * seg(j, .3, .5) : 0, y = dropped ? toss([0, 1.27, 0], [0, 1.8, 0], t - fall, { g: 26, floor: 0, e: .14 })[1] : flyUp;
            const lickK = sin(seg(t, .75, 1.3) * PI) + sin(seg(t, 2.75, 3.35) * PI);
            const cook = mix({ t, y: -.08, lean: .08, neck: [-.06, .16], head: [-.08, .16, .05], jaw: .06, look: [-.1, -.25], hr: [.02, -.10, .22], hl: [.10, -.04, .26], angry: .1 }, { t, y: -.06, lean: .10, neck: [-.06, .10], head: [-.08, .10, .10], jaw: .28, tongue: 1, blink: .85, angry: .5, hr: [-.06, .04, .26], hl: [.10, -.04, .26], tail: [.4, .2], wag: .25 }, lickK);
            const share = { t, y: -.05, neck: [.50, .02], head: [.62, .06, .10], jaw: .20, tongue: .2, blink: 0, open: .7, angry: .2, hr: [.02, -.10, .22], hl: [.16, .06, .24] };
            const huh = { t, y: -.05, neck: [-.05, .08], head: [-.10, .08, 0], jaw: .02, blink: 0, open: 1, angry: -.9, look: [.15, -.05], hr: [.02, -.10, .22], hl: [.10, .04, .26] };
            const rage = { t, y: -.36, lean: .34, bend: .12, neck: [-.05, -.12], head: [-.05, -.10, 0], jaw: .30, blink: 0, open: 1, angry: 1, look: [0, .25], hl: [-.02, -.26, .10], hr: [-.02, -.26, .10], tail: [0, .8], fl: [.08, 0, .16, 0], fr: [.08, 0, -.12, 0] };
            const snap = abs(sin(j * 8.8)), air = { t, fly: 1, y, lean: -.10, side: sin(t * 5) * .14, neck: [sin(t * 5) * .10, .02 + snap * .06], head: [sin(t * 5) * .12, -.10 + snap * .16, 0], jaw: snap, blink: 0, open: 1, angry: .9, look: [0, .2], hl: [.12, .24 + sin(t * 21) * .08, .20], hr: [.12, .24 - sin(t * 21) * .08, .20], fl: [.12, .10 + sin(t * 17) * .22, cos(t * 17) * .3, .4], fr: [.12, .10 - sin(t * 17) * .22, -cos(t * 17) * .3, .4], tail: [sin(t * 7) * .6, .2], wag: .3 };
            const oops = { ...air, lean: .1, neck: [0, .10], head: [0, .12, 0], jaw: .05, angry: -1, look: [0, -.2], hl: [.30, .10, .10], hr: [.30, .10, .10] };
            const flat = { t, y: -.62, lean: 1.10, neck: [0, -.55], head: [0, -.42, sin(t * 2) * .05], jaw: .12, blink: .35, angry: -1, open: .7, tail: [0, -.3], fl: [.25, .02, -.75, .4], fr: [.25, .02, -.75, .4], hl: [.30, -.25, .10], hr: [.30, -.25, .10] };
            let pose = mix(mix(cook, share, offer), huh, empty);
            if (lost) pose = mix(huh, { ...huh, neck: [-.05, -.10], head: [-.05, -.14, 0], jaw: .5, look: [0, .3], hl: [.10, .14, .22], hr: [.10, .14, .22] }, ease(t, 4.46, 4.58));
            if (t > 4.75) pose = j < 0 ? mix({ ...huh, neck: [-.05, -.10], head: [-.05, -.14, 0], jaw: .5, look: [0, .3] }, rage, crouch) : dropped ? (y > .1 && t < 6.8 ? { ...oops, y } : { ...flat, y: -.62 + y }) : air;
            const go = ease(t, leap, leap + .35), root = trs(lerp(-1.35, -.30, go) * w, 0, lerp(.30, .55, go), 0, lerp(.62, .22, ease(t, 4.76, 5.1))), B = rex(root, pose, { shades: t < 2.4 ? 1 : 0, chain: 1 });
            const h = at(B.chest, [.42, .04, .46]), e = add3(h, dir(B.chest, [.44, .06, .30]));
            if (j < 0) rod(h, e, .014, C.wood, 0, MAT.wood);
            // Зефирка — вот за что он готов драться
            if (!lost) marsh(e, 1.15, 0, hot);
            else if (!dropped) {
                const q = t - lostAt, m = at(B.head, [0, .55 + .10 * sin(t * 6), .85]), s = V.mix([e[0], e[1] + min(2.0, q * q * 5.5), e[2]], m, ease(t, leap, leap + .3));
                marsh(s, 1.3, t * 3, hot);
                puff(s, .55, RAY, .5, PUFF.glow);
            }
            if (t > 6.66) for (let i = 0; i < 26; i++) {
                const q = (t - 6.66) / 1.0, a = i / 26 * TAU;
                if (q < 1) puff([-.2 + cos(a) * (.9 + q * 1.8), .15 + q * .4, .9 + sin(a) * (.8 + q * 1.2)], .32 + q * .6, [.42, .40, .34], .5 * (1 - q), PUFF.smoke, a, i);
            }
            if (t < 2.4) return { cam: quake(fly(t, [[0, [.9, 1.3, 6.6], [.25 * w, 1.15, 0], .40, .03], [1.2, [.5, 1.2, 6.0], [.30 * w, 1.20, 0], .41, 0], [2.4, [.3, 1.0, 6.2], [.35 * w, 1.65, 0], .46, -.02]]), t, .02 * near), world: W, focus: [5.8, .3] };
            if (t < 4.75) return { cam: quake(fly(t, [[2.4, [.1, 1.45, 5.0], [.10 * w, 1.70, 0], .43, -.02], [3.7, [.1, 1.45, 4.8], [.10 * w, 1.70, 0], .43, 0], [4.75, [-.1, 1.45, 4.6], [-.45 * w, 1.75, .2], .42, .03]]), t, .008), world: W, focus: [4.4, .35] };
            return { cam: quake(fly(t, [[4.75, [.3, 1.0, 6.6], [-.25, 1.5, .4], .44, .04], [5.0, [.3, 1.0, 6.8], [-.25, 1.7, .4], .44, .04], [5.4, [.4, 1.6, 8.0], [-.2, 3.05, .4], .50, 0], [6.28, [.2, 1.6, 7.8], [-.2, 3.0, .4], .49, -.03], [6.7, [.2, 1.0, 6.4], [-.2, 1.0, .6], .44, 0], [7.1, [.2, 1.0, 6.2], [-.2, .9, .6], .43, 0]]), t, .14 * fade(t, 6.66, .4) + .01 * heavy), world: W, focus: [6.6, .2] };
        }
        /* Круги на полях складываются в слово */
        const u = t - 7.1, W = { ...FIELD, sun: [-.45, .55, .45], sunC: [1.35, 1.55, 2.0], up: [.20, .25, .42], fog: [.05, .08, .14, .006], sh: [[0, 0, 0], 13], far: 120 };
        put("plane", box(0, 0, 0, 90, 1, 90), [.085, .125, .045], MAT.grass, [3.4, 0, 0, 0]);
        const press = (m, x) => put("tube", m, x || [.34, .32, .14], MAT.grass), D = 9.2;
        word3d(trs(0, .03, -1.2, -PI / 2, 0, 0), k.word, { size: 3.8, fit: 16.4, deep: .22, each: i => ({ col: [.62, .56, .22], mat: MAT.grass, k: outC(seg(u, .05 + i * .10, .40 + i * .10)) || .001 }) });
        [D + 1.35, D + 1.05, D + .55, D].forEach((r, i) => i % 2 ? put("tube", box(0, 0, 0, r, .006 + i * .003, r), [.085, .125, .045], MAT.grass, [3.4, 0, 0, 0]) : press(box(0, 0, 0, r, .006 + i * .003, r), [.55, .50, .20]));
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * TAU + PI / 8, r = D + 1.9;
            press(box(cos(a) * r, .015, sin(a) * r, .62, .03, .62));
            press(box(cos(a) * (r + 1.2), .015, sin(a) * (r + 1.2), .30, .03, .30));
        }
        /* Рекс в собственном отпечатке. Зефирку вернули */
        press(box(0, .012, 5.2, 1.05, .03, 1.75), [.40, .37, .15]);
        const back1 = t - 8.78, drop = seg(t, 8.78, 9.2), see = ease(t, 8.7, 8.85), ate = t - 9.2, E = trs(0, .10, 5.9, -PI / 2 + .04, 0, .06);
        const lie = { t, neck: [0, .26], head: [sin(t * 1.6) * .10, .34, 0], hl: [.24, .06, .05], hr: [.24, .06, .05], fl: [.15, 0, 0, 0], fr: [.15, 0, 0, 0], jaw: .06, blink: (t > 8.0 && t < 8.12) || (t > 8.3 && t < 8.42) ? 1 : 0, open: .8, angry: -1, look: [0, 0], tail: [0, 0], wag: 0 };
        const wait = { ...lie, head: [0, .20, 0], jaw: .95, tongue: .4, open: 1, blink: 0, look: [0, .15] }, chew = { ...lie, head: [0, .32, sin(t * 7) * .06], jaw: ate < .5 ? .10 + .16 * abs(sin(t * 15)) : .03, blink: ate < .5 ? 1 : 0, open: .4, angry: .5, hl: [-.04, .04, .24], hr: [-.04, .04, .24] };
        const B = rex(mul(E, trs(0, -1.2, 0)), ate > 0 ? mix(wait, chew, ease(ate, 0, .08)) : mix(lie, wait, see), { shades: 0, chain: 1 });
        if (back1 > 0 && ate < 0) {
            const m = at(B.head, [0, .02, .62]);
            marsh([m[0], lerp(7.5, m[1], drop * drop), m[2]], 1.9, t * 7, 1);
        }
        const q = [lerp(-3, 10, smooth(u / 2.4)), 6.5 + u * 1.8, lerp(2.0, -6, smooth(u / 2.4))], S = trs(...q, .25, t * .6, -.22, 1.5);
        saucer(S, t);
        beam(at(S, [0, -.4, 0]), [q[0] - 1.2, 0, q[2] + 1.0], .6, 2.6, RAY.map(v => v * .4), .5);
        light([q[0] - 1, 2.6, q[2] + 1], RAY.map(v => v * 5), 8);
        light([1.2, 4.0, 7.4], [2.2, 2.1, 1.9], 5);
        return { cam: fly(t, [[7.1, [-3.5, 11, 12.5], [0, 0, .4], .52, .05], [8.0, [-.6, 14.0, 12.0], [0, 0, 1.0], .50, 0], [8.9, [0, 5.4, 9.9], [0, .2, 4.35], .42, 0], [10.2, [0, 5.2, 9.5], [0, .2, 4.4], .42, 0]]), world: W, focus: [9, .05], post: { bloom: .2 } };
    },
    ink(e, t) {
        e.title("СЛОВО ЗАБРАЛИ", .5, .9, t - 9.0, 9.5, { from: 9.0, rot: -.02, cols: ["#fff", "#a8ffcf", "#1fc27a"], side: "#0c3b2a" });
    }
};

/* ================= Слив засчитан ================= */
const BATH = { ...DAY, sun: [-.35, .80, .55], sunC: [2.0, 1.95, 1.8], up: [.36, .42, .50], dn: [.24, .24, .26], rimA: [.10, .30, .45], rimB: [.45, .20, .30], fog: [.55, .68, .72, .012], sky: { top: lin(0x9fc4c9), mid: lin(0x9fc4c9), low: lin(0x9fc4c9), land: lin(0x7fa4a9), sun: [.2, .2, .2] }, expo: .84, sh: [[0, 1.2, 0], 4.8], mirror: 0 };
const BOWL = trs(0, 0, -.6, 0, 0, 0, 1.75);
function bathroom() {
    floor("plane", box(0, 0, 0, 16, 1, 12), ONE, MAT.ceramic, [1.6, 1, 0, 0]);
    put("hull", box(0, 3, -3.4, 16, 7, .2), [.42, .74, .76], MAT.ceramic, [2.4, 0, 0, 0]);
    for (const s of [1, -1]) put("hull", box(s * 6.6, 3, 0, .2, 7, 12), [.42, .74, .76], MAT.ceramic, [2.4, 0, 0, 0]);
    put("hull", box(0, 1.95, -3.26, 16, .22, .06), C.white, MAT.gloss);
    // Коврик, ёршик, рулон на стене, зеркало
    put("tube", box(0, .01, 1.75, 1.7, .04, 1.0), [.75, .22, .35], MAT.cloth);
    put("tube", box(2.35, 0, -1.6, .24, .42, .24), C.white, MAT.gloss);
    put("limb", limb([2.35, .3, -1.6], [2.42, 1.35, -1.5], .035), C.white, MAT.gloss);
    put("box", box(-3.4, 3.3, -3.24, 1.7, 2.0, .06), [.75, .80, .85], MAT.metal, [0, 0, 0, 0]);
    put("box", box(-3.4, 1.55, -2.9, 1.5, .34, .9), C.white, MAT.gloss);
    rod([-3.4, 1.7, -3.1], [-3.4, 2.1, -3.0], .05, C.steel, 0, MAT.metal);
    rod([-3.4, 2.1, -3.0], [-3.4, 2.08, -2.66], .04, C.steel, 0, MAT.metal);
}
const RIM = a => [sin(a) * .94, 1.56, .12 * 1.75 - .6 + cos(a) * 1.14];
// Цепочка слива: рука берётся за шарик на конце
function chain(h) {
    rod([h[0] - .04, 5.6, h[2] - .1], h, .022, C.gold, 0, MAT.metal);
    put("ball", trs(...h, 0, 0, 0, .10), C.red, MAT.gloss);
}
const stool = (x, z) => {
    put("box", box(x, .50, z, .80, .10, .62), [.95, .70, .25], MAT.gloss);
    for (const a of [1, -1]) for (const b of [1, -1]) put("tube", box(x + a * .30, 0, z + b * .22, .045, .48, .045), [.95, .70, .25], MAT.gloss);
};
const BURST = 8.45;                                 // унитаз отвечает
export const toilet = {
    name: "Слив засчитан", T: 9.8, cuts: [2.3, 4.4, 6.3],
    signs(g, k) {
        g.fillStyle = "#fdfcf7";
        g.fillRect(0, 0, 256, 1024);
        g.fillStyle = "rgba(120,130,140,.35)";
        for (let y = 0; y < 1024; y += 146) for (let x = 6; x < 256; x += 16) g.fillRect(x, y, 8, 3);
        const step = 1000 / k.chars.length;
        k.chars.forEach((ch, i) => text(g, ch, 128, 18 + (i + .5) * step, min(176, step * .92), "#2a6fb0"));
    },
    cues: [
        [.05, s => s.bubble(1.2)], [1.42, s => s.clunk()], [1.5, s => s.flush(2.8)], [4.45, s => s.whoosh()], [4.72, s => s.splash()], [4.95, s => s.laugh(8, .95)], [5.2, s => s.bubble(1)], [5.95, s => s.pop()], [6.4, s => s.drip()], [7.0, s => s.paper()], [7.35, s => s.drip()], [8.05, s => s.rumble(.5)], [BURST, s => { s.splash(); s.boom(.5); }], [BURST + .1, s => s.whistleUp(.5)], [9.35, s => s.drip()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...BATH }, w = K.view.w;
        bathroom();
        put("toilet", BOWL);
        if (t < 2.3) {
            /* У плиток джакузи. Сосед уже держит цепочку */
            const PULL = 1.42, flush = seg(t, PULL, PULL + .25), alarm = ease(t, PULL + .10, PULL + .22);
            put("vortex", box(0, 1.22, -.40, .80, .10 + flush * .7, .98, 0, t * .3 + max(0, t - PULL) ** 2 * 7), ONE, MAT.water, [.6, .3, 0, 0]);
            L.forEach((ch, i) => {
                const a = lerp(-1.30, .90, i / (n - 1)), p = RIM(a), size = min(.56, 2.75 / n), root = trs(p[0], p[1] + .02, p[2], 0, a * .55, 0), kick = sin(t * 5 + i * 2) * .05, sit = { t, y: -.20 * size / .54, fl: [0, .06 + kick, .22, 0], fr: [0, .06 - kick, .22, 0] };
                const relax = [{ ...sit, lean: -.18, blink: 1, hl: [.02, .40, -.10], hr: [.02, .40, -.10] }, { ...sit, side: sin(t * 3) * .08, hl: [.30, .10 + sin(t * 6) * .12, .15], hr: [.12, -.3, .1], look: [.15, 0] }, { ...sit, squash: abs(sin(t * 4)) * .06, hl: [.10, .55, .1], hr: [.10, .55, .1], look: [0, .1] }][i % 3];
                tile(root, ch, mix(relax, { ...sit, fear: 1, lean: -.34 * alarm, blink: 0, look: [.1, -.2], hl: [.30, .45 + sin(t * 30 + i) * .15, .2], hr: [.30, .45 - sin(t * 30 + i) * .15, .2] }, alarm), { k: size, seed: i });
            });
            for (let i = 0; i < 16; i++) {                               // пар и пузыри: курорт же
                const q = (t * .5 + hash(i)) % 1, a = hash(i * 3) * TAU;
                puff([sin(a) * .6, 1.3 + q * 1.5, -.4 + cos(a) * .7], .16 + q * .22, [.95, .98, 1], .16 * (1 - q) * (1 - flush), PUFF.smoke, a, i);
            }
            const peek = ease(t, .55, .72) * (1 - ease(t, 1.0, 1.12)), wind = ease(t, 1.12, 1.34), pull = K.back(seg(t, 1.38, 1.50)), m = trs(1.95, .55, -1.05, 0, -.75, 0, 1.45);
            stool(1.95, -1.05);
            const M1 = man(m, { t, y: wind * .10 * (1 - pull) - pull * .12, lean: -.04 + pull * .22, smile: 1, mouth: .15 + peek * .3 + pull * .7, angry: .9, brow: peek, head: [lerp(-.45, .85, peek), .05 - wind * .15 * (1 - pull), .10 * peek], look: [0, 0], hl: [.24, lerp(.22, .32, wind) - pull * .42, .10], hr: [-.12, .02 + .04 * sin(t * 9), .24], palmL: [0, 0, 1], fl: [.02, 0, 0, 0], fr: [.02, 0, 0, 0] }, { shirt: C.blue, pants: C.ink });
            chain(at(M1.chest, [.425, .40 + lerp(.22, .32, wind) - pull * .42, .12]));
            // Рекс несётся на помощь
            const run = seg(t, 1.62, 2.3);
            if (run > 0) rex(trs(lerp(-6.4, -2.15, run), 0, lerp(2.0, .7, run), 0, 1.15), { ...R.run(t * 14), t, jaw: 1, tongue: .8, open: 1, angry: -1, head: [-.25, 0, 0], hl: [.02, .02, .30], hr: [.02, .02, .30] }, { shades: null, chain: 1 });
            return { cam: quake(fly(t, [[0, [-1.2, 2.3, 5.6], [.40, 1.85, -.6], .36, .03], [1.42, [-.2, 2.3, 5.2], [.55, 1.95, -.7], .37, 0], [1.6, [-.2, 2.3, 5.2], [.5, 1.95, -.7], .37, 0], [2.3, [-.1, 2.2, 6.3], [-.15, 1.70, -.4], .42, -.03]]), t, .04 * fade(t, 1.48, .4) + .02 * run), world: W, focus: [5.4, .4] };
        }
        if (t < 4.4) {
            /* Воронка: Рекс заглядывает сбоку и провожает глазами */
            const u = t - 2.3;
            put("vortex", box(0, 1.28, -.40, .86, 1.15, 1.04, 0, t * 7), ONE, MAT.water, [.8, .3, 0, 0]);
            L.forEach((ch, i) => {
                const q = clamp((u - i * .10) / 1.35), a = i / n * TAU + u * (4 + u * 4), r = .72 * (1 - q) ** .7, y = 1.40 - .72 * (1 - r / .8) ** 2.4;
                if (q >= 1) return;
                const s = .34 * (1 - q * .55), T = trs(sin(a) * r, y - s * .25, -.40 + cos(a) * r * 1.18, -.7 + sin(t * 9 + i) * .25, .3 + sin(t * 3 + i) * .4, sin(t * 7 + i) * .35);
                tile(T, ch, { ...tileMoves.fly(t, i), fly: 0 }, { k: s, seed: i });
            });
            for (let i = 0; i < 60; i++) {
                const q = (hash(i) + t * .55) % 1, a = hash(i * 3) * TAU + q * 14, r = .80 * (1 - q) ** .7;
                puff([sin(a) * r, 1.33 - .72 * (1 - r / .8) ** 2.4, -.40 + cos(a) * r * 1.18], .035 + hash(i * 7) * .04, [.85, .93, 1], .55 * min(1, q * 5), i % 3 ? PUFF.smoke : PUFF.bubble, a, i);
            }
            const spin = u * 6, sink = ease(t, 3.55, 3.8), dare = ease(t, 4.05, 4.3), B = rex(trs(-1.90, 0, -1.05, 0, .98), mix(mix({ t, y: -.04, lean: .30, neck: [.10 + sin(spin) * .18, .06], head: [.10 + sin(spin) * .26, .08 + cos(spin) * .08, sin(spin) * .10], jaw: .65, tongue: .5, open: 1, angry: -1, blink: 0, look: [sin(spin) * .2, -.2], hl: [.06, .06, .28], hr: [.06, .06, .28], tail: [0, .3] },
                { t, y: -.04, lean: .28, neck: [.12, .08], head: [.14, .10, 0], jaw: .03, open: 1, angry: -1, blink: t > 3.86 && t < 3.97 ? 1 : 0, look: [0, -.2], hl: [-.06, -.05, .24], hr: [-.06, -.05, .24], tail: [0, .1] }, sink), { t, y: .02, lean: .02, neck: [.10, -.10], head: [.15, -.06, 0], jaw: .15, angry: 1, open: .7, blink: 0, hl: [.05, .20, .10], hr: [.05, .20, .10], tail: [0, .6] }, dare), { shades: null, chain: 1 });
            return { cam: quake(fly(t, [[2.3, [2.1, 3.75, 2.4], [-.25, 1.45, -.50], .40, .10], [4.4, [1.9, 3.35, 2.6], [-.40, 1.60, -.50], .40, -.03]]), t, .008), world: { ...W, sh: [[-.3, 1.3, -.4], 2.6] }, focus: [3.6, .3] };
        }
        if (t < 6.3) {
            /* Нырнул следом и застрял. Сосед дёргает ещё раз — помогает */
            const dive = inQ(seg(t, 4.44, 4.72)), kick = t * 13, again = fade(t, 5.42, .7), yank = K.back(seg(t, 5.30, 5.42)) * (1 - ease(t, 5.6, 5.8)), stuck = t > 4.72 ? Math.exp(-(t - 4.72) * 5) : 0, limp = ease(t, 5.75, 5.92);
            put("vortex", box(0, 1.28, -.40, .86, .5, 1.04, 0, t * 7), ONE, MAT.water, [.9, .3, 0, 0]);
            const root = mul(trs(0, lerp(4.4, 2.02, dive) + sin(t * 21) * .02 * (1 - limp) - again * .12 - stuck * sin((t - 4.72) * 30) * .10, -.34, PI - .28 + sin(t * 9) * .05 * (1 - limp), sin(t * 3) * .25 * (1 - limp), sin(t * 7) * .09 * (1 - limp)), trs(0, -1.35, 0));
            const wild = { t, fly: 1, neck: [0, .1], head: [0, .1, 0], jaw: .5, fl: [.10, .10 + sin(kick) * .30, .10 + cos(kick) * .35, .4], fr: [.10, .10 - sin(kick) * .30, .10 - cos(kick) * .35, .4], tail: [sin(t * 8) * .7, -.5], wag: .3, hl: [.22, .10, .1], hr: [.22, .10, .1] };
            const calm = { ...wild, fl: [.24, .02, .10, .9], fr: [.24, .02, .10, .9], tail: [.5, -.9], wag: .02 };
            rex(root, mix(wild, calm, limp), { shades: null });
            const wet = t > 4.7 ? .35 + again * 1.2 + stuck * 1.6 : 0;
            if (wet) for (let i = 0; i < 40; i++) {
                const q = (t * 1.4 + i / 40) % 1, a = hash(i) * TAU, v = .7 + hash(i * 3) * 1.0, p = [cos(a) * (.55 + v * q * .9), 1.5 + (1.6 + wet * 1.6) * q * (.6 + hash(i * 5)) - 3.4 * q * q, -.4 + sin(a) * (.65 + v * q * .9)];
                if (p[1] > .05) puff(p, .045 + hash(i * 7) * .05, [.62, .84, 1.05], .85 * min(1, wet), PUFF.drop, 0, 0, .9);
            }
            stool(1.95, -1.05);
            const lol = manMoves.laugh(t), amaze = ease(t, 4.5, 4.62) * (1 - ease(t, 4.9, 5.0)), M1 = man(trs(1.95, .55, -1.05, 0, -.75, 0, 1.45), { ...mix(lol, { t, lean: -.12, mouth: .8, brow: 1, head: [-.25, -.05, 0], hr: [-.10, .20, .24], blink: 0 }, amaze), y: -.10 * yank, hl: [.24, .24 - .42 * yank, .10], palmL: [0, 0, 1] }, { shirt: C.blue, pants: C.ink });
            chain(at(M1.chest, [.425, .64 - .42 * yank, .12]));
            return { cam: quake(fly(t, [[4.4, [-1.7, 1.8, 6.4], [.35, 2.35, -.4], .44, .05], [6.3, [.3, 1.9, 6.1], [.40, 2.25, -.4], .43, -.03]]), t, .02 + .05 * again + .08 * stuck), world: W, focus: [5.8, .3] };
        }
        /* Итог: сиденье на шее, вантуз на лбу. А унитаз ещё не закончил */
        const u = t - 6.3, burst = t - BURST, soak = fade(t, BURST + .12, .8), X = -.85 * w, sigh = ease(t, 6.75, 6.95) * (1 - ease(t, 7.25, 7.5)), side = ease(t, 7.75, 7.95) * (1 - ease(t, 8.35, 8.5)), smirk = ease(t, 8.95, 9.10);
        const B = rex(trs(X, 0, 1.35, 0, .16), mix({ ...R.sad(t), lean: .05, bend: .06 - sigh * .10, neck: [.40 * side - .10, .05 - sigh * .06], head: [.10 + .25 * side, .06 + sigh * .08, .04], jaw: .03 + sigh * .10, open: .55, angry: -.6, look: [side * .25, 0], blink: (t > 7.45 && t < 7.57) || (burst > .06 && burst < .4) || (t > 9.4 && t < 9.52) ? 1 : 0, hl: [.10, -.08, .26], hr: [.10, -.08, .26] }, { t, y: -.04, neck: [-.08, .02], head: [-.02, .04, .14], jaw: .16, open: .35, angry: .7, look: [0, 0], hl: [.02, -.10, .24], hr: [.02, -.10, .24], tail: [.3, .3], wag: .2 }, smirk), { shades: null, chain: null, tint: [.82, .92, .95] });
        const N = mul(B.chest, trs(0, .42, .10, .20, 0, .05));
        put("hoop", mul(N, box(0, 0, 0, .54, .95, .64)), C.white, MAT.gloss);
        put("plunger", mul(B.head, trs(.02, .40, .10, -.18, 0, -.10 + soak * sin(t * 40) * .06, .70)));
        for (let i = 0; i < 26; i++) {
            const q = (t * .9 + hash(i)) % 1, a = hash(i * 3) * TAU, p = at(B.chest, [cos(a) * .36, .5 - hash(i * 5), .1 + sin(a) * .36]);
            puff([p[0], p[1] - q * q * 1.7, p[2]], .032, [.65, .85, 1.05], .85 * (1 - q), PUFF.drop, 0, 0, .7);
        }
        put("tube", box(X, .012, 1.4, 1.1 + u * .1, .012, .75), [.35, .60, .70], MAT.water, [0, .2, 0, 0]);
        // Сосед заглядывает в унитаз: куда все делись?
        const lean = ease(t, 7.15, 7.5), hum = burst < 0 ? seg(t, 8.0, BURST) : 0, sx = 1.62 * (.45 + .55 * w);
        stool(sx, -.10);
        if (burst < 1) {
            const f = max(0, burst), y = f * 6.5, curious = { t, lean: .62 * lean, head: [0, .10 + .25 * lean, .12 * sin(t * 3)], mouth: .12, brow: lean, hl: [-.02, -.10, .30], hr: [-.02, -.10, .30], fl: [.02, 0, 0, 0], fr: [.02, 0, 0, 0] }, whoa = { t, y: -.06, lean: .30, fear: 1, mouth: .5, brow: 1, blink: 0, head: [0, .15, 0], hl: [.16, .10, .2], hr: [.16, .10, .2] };
            const M0 = trs(lerp(sx, .15, min(1, f * 6)), .55 + y, lerp(-.10, -.30, min(1, f * 6)), 0, -PI / 2 + .45 + f * 5, 0, 1.45);
            man(M0, burst > 0 ? { t, mouth: 1, fear: 1, blink: 0, brow: 1, head: [0, -.2, 0], hl: [.24, .30 + sin(t * 30) * .1, .1], hr: [.24, .30 - sin(t * 30) * .1, .1], fl: [.12, .20 + y * 0, .1, .4], fr: [.12, .05, -.1, .4], flap: sin(t * 25) } : mix(curious, whoa, ease(t, 8.18, 8.30)), { shirt: C.blue, pants: C.ink });
        }
        put("vortex", box(0, 1.26 + hum * .10, -.40, .82, .16, 1.0, 0, t * (1 + hum * 4)), ONE, MAT.water, [.5, .3, 0, 0]);
        if (hum > 0) for (let i = 0; i < 24; i++) {
            const q = (t * 2.2 + hash(i)) % 1, a = hash(i * 3) * TAU;
            puff([sin(a) * .6, 1.35 + q * .35, -.4 + cos(a) * .7], .07 + q * .09, [.9, .96, 1], hum * (1 - q), PUFF.bubble, a, i);
        }
        if (burst > 0) {
            // Фонтан до потолка
            const pow = min(1, burst * 9) * (1 - ease(t, 9.35, 9.75)), H = 5.6 * outC(burst / .30) * (.55 + .45 * pow);
            put("tube", box(0, 1.25, -.4, .24 * pow, H * .92, .24 * pow), [.30, .70, .92], MAT.jelly);
            for (let i = 0; i < 150; i++) {
                const q = (t * 2.4 + i / 150) % 1, a = hash(i * 3) * TAU, r = (.10 + q * q * .55) * (.4 + hash(i * 7)), y = 1.4 + q * H;
                puff([cos(a) * r, y, -.4 + sin(a) * r], .20 + q * .26, i % 3 ? [.40, .74, .98] : [.92, .97, 1], .85 * pow * (1 - q * .6), PUFF.smoke, a + q, i);
            }
            for (let i = 0; i < 90; i++) {
                const born = BURST + hash(i) * .75, q = t - born, a = hash(i * 3) * TAU, v = .8 + hash(i * 5) * 2.4, p = [cos(a) * v * q, 1.6 + (6.0 + hash(i * 9) * 3) * q - 8.5 * q * q, -.4 + sin(a) * v * q];
                if (q > 0 && p[1] > .02) puff(p, .05 + hash(i * 7) * .05, [.62, .84, 1.05], .9, PUFF.drop, 0, 0, .9);
            }
        }
        // Рулон разматывается, на нём — слово
        const roll = ease(t, 7.0, 7.7), wd = .66, P = [lerp(-1.62, -2.62, (w - .5) * 2), 2.95, .55], len = .28 + roll * 1.95, r = .26 - roll * .10;
        rod([P[0] - .52, P[1], P[2]], [P[0] + .52, P[1], P[2]], .035, C.steel, 0, MAT.metal);
        for (const s of [1, -1]) rod([P[0] + s * .52, P[1], P[2]], [P[0] + s * .52, P[1] + .05, -3.3], .035, C.steel, 0, MAT.metal);
        put("tube", mul(trs(P[0] + wd / 2, P[1], P[2], 0, 0, PI / 2), box(0, 0, 0, r, wd, r, 0, -roll * 14, 0)), [.90, .89, .86], MAT.cloth);
        const sheet = (z, d) => box(P[0], P[1] - len / 2, P[2] + r + z, wd, len, d, sin(t * 2) * .02);
        put("slab", sheet(-.008, .008), [.90, .89, .86], MAT.cloth);
        own(() => sign(sheet(.004, 1), [0, 0, 256, 1024 * len / 2.23]));
        return { cam: quake(fly(t, [[6.3, [X + .1, 1.75, 5.3], [X + .15, 1.85, 1.0], .37, .03], [6.9, [X + .2, 1.75, 5.5], [X + .15, 1.85, 1.0], .37, 0], [7.5, [-.15, 1.75, 6.6], [-.35 * w, 1.75, .6], .40, 0], [9.8, [-.1, 1.7, 6.4], [-.35 * w, 1.70, .6], .40, -.01]]), t, .08 * fade(t, BURST, .5) + .012 * hum), world: W, focus: [5.0, .5] };
    },
    ink(e, t) {
        e.title("СЛИВ ЗАСЧИТАН", .5, .9, t - 9.0, 9.5, { from: 9.0, rot: -.02, share: .84, cols: ["#fff", "#9fe6ff", "#2f9bd8"], side: "#123f63" });
    }
};
