/* Проигрыши: метеорит, похищение, слив */
import { rex, man, limb, mul3 } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, sign, text, DAY, DUSK, NIGHT } = K;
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
    word3d(trs(0, .36, 2.75, -.10, 0, 0), k.word, { size: .74, fit: 4.6, deep: 1.6, col: o.col || [.78, .50, .22], mat: o.mat ?? MAT.sand, ex: o.ex, each: o.each });
}
const HIT = 5.75;
export const meteor = {
    name: "Вымирание", T: 10, cuts: [2.5, 4.4, 5.65, 7.1],
    cues: [
        [.05, s => s.bossa(4.2)], [.8, s => s.slurp()], [2.6, s => s.rumble(3.4)], [2.9, s => s.scream()], [3.9, s => s.gulp()], [4.45, s => s.whoosh()], [4.7, s => s.yeehaw()], [HIT, s => { s.boom(1.5); s.bass(); }], [6.2, s => s.wind(1.2)],
        [7.2, s => s.fire(2.6)], [7.75, s => s.cough()], [8.5, s => s.clink()], [8.9, s => s.meh()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 4.4) {
            /* Курорт. Рекс тянется к трубочке и ничего не замечает */
            const grow = inQ(seg(t, 2.4, 4.4)), warm = ease(t, 3.75, 4.0), sun = { ...BEACH, sunC: V.mix(BEACH.sunC, [3.2, 1.7, .9], grow) };
            beach(t, k);
            const B = sunbath(t, t < 3.8 ? { tongue: .7 + sin(t * 7) * .3, jaw: .26, neck: [-.22, .34], head: [-.30, .30, 0] } : { jaw: .1 + warm * .5, neck: [warm * .55, .16], head: [warm * 1.0, -.05, 0], open: 1, angry: -1, blink: 0 }, { shades: 1 - warm * .55 });
            cupOf(B, t);
            put("umbrella", trs(-2.75, .25, -1.7, .08, 0, -.14, 3.0), C.red);
            castle(t, k);
            // Плитки играют в мяч и купаются
            const f = t * 1.5, a = f % 1, side = down(f) % 2, p = [lerp(side ? 4.4 : 2.5, side ? 2.5 : 4.4, a), 1.15 + sin(a * PI) * 1.3, -1.9];
            const run = seg(t, 2.75, 3.1);
            [[2.5, -1.9, .9], [4.4, -1.9, -.9]].forEach(([x, z, r], i) => tile(trs(x, 0, z + run * (t - 2.75) * 3.2, 0, lerp(r, 0, run)), L[i], run ? tileMoves.panic(t, i) : { ...tileMoves.cheer(t, i), hl: [.10, .45, .30], hr: [.10, .45, .30] }, { k: .74, seed: i }));
            put("ball", trs(...(run ? toss([3.4, 1.8, -1.9], [.6, 2, .6], t - 2.75, { floor: .24 }) : p), t * 5, t * 3, 0, .24), C.white, MAT.stripes, [2.2, 0, 0, 0]);
            L.slice(2).forEach((ch, i) => {
                const x = -3.1 - i * 1.25, z = -6.6 - (i % 2) * 1.0;
                const T = trs(x + run * (t - 2.75) * .5, -.34 + sin(t * 2 + i) * .06, z, 0, .3);
                tile(T, ch, run ? { ...tileMoves.panic(t, i), y: 0 } : { ...tileMoves.stand(t, i), hl: [.24, .10 + sin(t * 3 + i) * .1, .1], hr: [.24, .50, .1] }, { k: .74, seed: i + 2 });
                put("hoop", mul(T, trs(0, .42, 0, 0, 0, 0, .60)), [C.pink, C.yellow, C.teal][i % 3], MAT.gloss);
            });
            // Камень в небе
            if (t > 2.4) {
                const q = V.mix([34, 40, -110], [13.5, 13.0, -34], grow), s = lerp(1.6, 4.4, grow);
                put("meteor", trs(...q, t, t * .7, 0, s), ONE, MAT.rock, [1.4, 0, 0, 0]);
                for (let i = 0; i < 26; i++) {
                    const b = (i / 26 + t * 1.4) % 1, h = hash(i * 3);
                    puff([q[0] + b * 13 * s * .4 + (h - .5) * s, q[1] + b * 17 * s * .4 + (hash(i * 5) - .5) * s, q[2] - b * 6], s * (1.1 - b * .6), [.22, .16, .15], .8 * (1 - b), PUFF.smoke, h * 6, h * 9, 1.15 - b * 1.1);
                }
                puff(q, s * 5, [1, .45, .12], .6, PUFF.glow);
                light([4, 4, -3], [6, 2.4, .7].map(v => v * grow), 12);
            }
            if (t < 2.5) return { cam: fly(t, [[0, [2.6, 1.2, 6.6], [-.2, .9, 0], .40, .03], [2.5, [.6, 1.35, 5.9], [0, .95, 0], .40, 0]]), world: sun, focus: [5.8, .3] };
            return { cam: quake(fly(t, [[2.5, [-.9, .75, 5.6], [.7, 1.75, -2], .46, -.03], [4.4, [-1.0, .70, 5.0], [.9, 1.95, -2], .48, -.06]]), t, .02 * grow), world: sun, focus: [5.2, .12] };
        }
        if (t < 5.65) {
            /* Верхом на метеорите */
            const u = t - 4.4, W = { ...BEACH, sun: [.3, .35, .85], sunC: [2.4, 1.75, 1.2], up: [.22, .28, .48], sh: [[0, .4, 0], 4], fog: [.3, .5, .8, 0], sky: { top: lin(0x0a1440), mid: lin(0x274f9c), low: lin(0x8fc0de), land: lin(0x4a86a8), sun: [1, .8, .6], clouds: .9 }, expo: .82 }, sw = sin(t * 9) * .05;
            const m = trs(0, 0, 0, .15, sw, sin(t * 7) * .06);
            put("meteor", mul(m, trs(0, 0, 0, 0, .4, 0, 2.0)), ONE, MAT.rock, [1.0, 0, 0, 0]);
            const lay = K.layout(k.word, .92), s = min(1, 3.9 / lay.total);
            L.forEach((ch, i) => {
                const a = lay.at[i] * s / 2.05;
                put("@" + ch, mul(m, mul(trs(sin(a) * 1.98, -.05, cos(a) * 1.98, 0, a, 0, .92 * s), box(0, 0, 0, 1, 1, 1.3))), C.gold, MAT.metal, [.05, 0, .35, 0]);
            });
            // Ковбой
            const c = mul(m, trs(0, 1.72, .35, .12, 0, sin(t * 14) * .12)), T = tile(c, L[0], { t, fl: [.16, .02, .10, 0], fr: [.16, .02, .10, 0], hl: [.18, .70 + sin(t * 16) * .08, .06], hr: [-.05, -.18, .30], blink: 0, look: [0, .05] }, { k: .74, col: C.near });
            put("tube", mul(T, box(0, .74, 0, .56, .035, .50)), lin(0x8a5a2c), MAT.leather);
            put("tube", mul(T, box(0, .74, 0, .30, .30, .27)), lin(0x9a6632), MAT.leather);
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
            return { cam: quake(fly(t, [[4.4, [2.8, -.2, 7.0], [0, .85, 0], .46, .14], [5.65, [-1.0, .9, 6.0], [0, .95, 0], .47, -.05]]), t, .06), world: W, focus: [4.6, .2], post: { ca: 1.8, zoom: .10 } };
        }
        if (t < 7.1) {
            /* Бабах на горизонте и волна ветра */
            const u = t - HIT, wind = u > 0 ? smooth(seg(u, .35, .6)) * (1 - seg(u, 1.0, 1.35) * .5) : 0, hot = u > 0 ? Math.exp(-u * 1.1) : 0;
            beach(t, k, { wind });
            if (u < .02) put("meteor", trs(9 - u * 20, 6, -42, t, 0, 0, 3.6), ONE, MAT.rock, [1.4, 0, 0, 0]);
            blast(u * .8, [6, .5, -42], 13, { seed: 3, n: 44, up: 1.1 });
            if (u > 0) for (let i = 0; i < 40; i++) {
                const a = i / 40 * TAU, d = outC(u / 1.6) * 26;
                puff([6 + cos(a) * d, .8, -42 + sin(a) * d * .8], 3.2 + u * 2, [.75, .72, .7], .5 * (1 - u / 1.6), PUFF.smoke, a, i);
            }
            light([3, 5, -6], [11, 5, 1.8].map(v => v * hot), 26);
            sunbath(t, { neck: [0, .10 - wind * .25], head: [0, .05 - wind * .35, sin(t * 40) * .05 * wind], jaw: .25 + wind * .75, tongue: wind, open: 1, blink: 0, angry: -1, shake: wind * 2, hl: [.2, .1 + sin(t * 30) * .05 * wind, 0], hr: [.2, .1 - sin(t * 30) * .05 * wind, 0], look: [.2, 0] }, { shades: .55 - wind * .6 });
            castle(t, k, { each: i => {
                const q = max(0, u - .42 - hash(i) * .12);
                return q > 0 ? { x: (hash(i * 3) - .5) * q * 5, y: q * 2.2, z: q * 9, rx: q * 6, rz: q * 4 * (hash(i) - .5), k: max(.01, 1 - q * .8) } : {};
            } });
            if (wind) for (let i = 0; i < 60; i++) {
                const b = (hash(i) + t * 1.9) % 1;
                puff([(hash(i * 3) - .5) * 9, .15 + hash(i * 5) * 2.6, -6 + b * 13], .5 + hash(i * 7) * .5, [.80, .62, .42], .32 * wind, PUFF.smoke, i, i);
            }
            return { cam: quake(fly(t, [[5.65, [-1.7, 1.25, 5.8], [1.4, 2.2, -12], .46, .02], [7.1, [-1.5, 1.2, 6.2], [1.2, 2.3, -12], .48, -.03]]), t, .16 * fade(t, HIT, .7) + .07 * wind), world: { ...BEACH, sunC: V.mix(BEACH.sunC, [3.4, 1.5, .6], hot), sun: [.3, .4, -.7] }, focus: [6, .05], post: { flash: .30 * fade(t, HIT + .02, .30), ring: [.62, .52, u * .9, u > 0 ? max(0, 1 - u) : 0], ca: 1.6 } };
        }
        /* Уголёк */
        const u = t - 7.1, cough = fade(t, 7.75, .5);
        beach(t, k, { burnt: 1 });
        const B = sunbath(t, { neck: [0, .44 - cough * .3], head: [sin(t * 1.4) * .14, .50 - cough * .4, 0], jaw: .03 + cough * .7, open: .95, blink: (t > 8.15 && t < 8.27) || (t > 8.4 && t < 8.52) ? 1 : 0, angry: -.7, look: [sin(t * 1.4) * .14, 0], hl: [.02, -.14, .22] }, { shades: null, tint: [.115, .105, .105], mat: MAT.leather, eye: [.9, .5, .1], seed: 20 }, [.12, .09, .08]);
        const h = cupOf(B, 0, [.14, .12, .12]);
        puff([h[0], h[1] + .36, h[2]], .16, [3, 1.2, .3], .8, PUFF.glow);
        plume(t, [h[0], h[1] + .28, h[2]], { n: 8, life: .5, v: [0, .6, 0], size: .13, spread: .05, heat: 1.1, cool: 1.1, seed: 2 });
        for (let i = 0; i < 3; i++) plume(t + i, at(B.head, [(i - 1) * .16, .42, .05]), { n: 8, life: 1.7, v: [.1, .7, 0], size: .15, spread: .12, c: [.12, .11, .11], a: .6, seed: i * 5 });
        const m = at(B.head, [0, .02, 1.0]);
        if (t > 7.75) for (let i = 0; i < 18; i++) {     // кольцо дыма
            const q = t - 7.75, a = i / 18 * TAU, r = .10 + q * .34;
            puff([m[0] + cos(a) * r, m[1] + .1 + sin(a) * r + q * .32, m[2] + .1 + q * .9], .13 + q * .10, [.40, .37, .36], .75 * max(0, 1 - q / 1.7), PUFF.smoke, a, i);
        }
        castle(t, k, { col: [.30, .22, .19], mat: MAT.rock, ex: [.42, 0, 0, 0], each: i => ({ rz: (hash(i * 3) - .5) * .25, y: (hash(i * 5) - .5) * .06 }) });
        const lay = K.layout(k.word, .74), s = min(1, 4.6 * K.view.w / lay.total);
        lay.at.forEach((x, i) => plume(t, [x * s, .7, 2.6], { n: 7, life: 1.3, v: [.05, .6, 0], size: .16, spread: .25, c: [.10, .09, .09], heat: .7, cool: 3, a: .5, seed: i * 7 }));
        light([0, .5, 3.6], [2.2, .8, .2], 3);
        light([.6, 2.0, 2.6], [2.6, 1.5, 1.0], 4);
        for (let i = 0; i < 70; i++) {                   // пепел и угольки
            const y = 5 - ((t * (.35 + hash(i) * .4) + hash(i * 3) * 5) % 5), x = (hash(i * 5) - .5) * 9 + sin(t + i) * .3, z = 3.5 - hash(i * 7) * 8;
            if (i % 3) puff([x, y, z], .035, [.45, .42, .40], .8, PUFF.smoke, i, i);
            else puff([x, 5 - y, z], .045, [4, 1.3, .2], .8, PUFF.glow);
        }
        return { cam: fly(t, [[7.1, [.5, 1.0, 4.9], [0, 1.15, 0], .36, .03], [8.4, [.1, 1.1, 5.4], [0, 1.1, 0], .38, 0], [10, [0, 1.55, 6.9], [0, .72, .4], .38, 0]]), world: ASH, focus: [5.2, .3], post: { bloom: .18 } };
    },
    ink(e, t) {
        e.label("СЗАДИ!", .84, .50, t - 3.05, 4.4, { len: 1.1, tail: -1 });
        e.title("ВЫМИРАНИЕ 2.0", .5, .88, t - 8.6, 10.5, { from: 8.6, rot: -.02, cols: ["#fff3c4", "#ff9a2e", "#c22a10"], side: "#3b0f08" });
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
    // Пилоты — плитки с антеннами
    for (const s of [1, -1]) {
        const T = tile(mul(m, trs(s * .30, .16, .16, 0, s * .25)), s > 0 ? "Ъ" : "Ь", { t, look: [0, -.25], fear: load, angry: load ? 0 : .5, side: sin(t * 6 + s) * .06 }, { k: .46, limbs: false, col: [.30, .85, .45] });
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
export const ufo = {
    name: "Похищение", T: 9.8, cuts: [2.4, 4.5, 7.0],
    signs(g, k) {
        text(g, "ПЕРЕГРУЗ", 256, 64, 92, "#ff4a2e", { fit: 480 });
        g.fillStyle = "#1c3a16";
        g.fillRect(0, 512, 512, 512);
    },
    cues: [
        [.05, s => s.crickets(2)], [.5, s => s.fire(2)], [1.1, s => s.theremin(3.2)], [1.5, s => s.hm()], [2.5, s => s.beamUp(2)], [2.9, s => s.scream()], [4.5, s => s.theremin(2.4)], [4.7, s => s.alarm(3)], [4.9, s => s.alarm(3)], [6.15, s => s.whistleDown(.5)], [6.62, s => { s.thud(); s.boom(.5); }],
        [7.05, s => s.whoosh()], [8.6, s => s.meh()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 7.0) {
            const near = ease(t, 1.0, 2.3), W = { ...FIELD }, lift = seg(t, 2.5, 2.7), hover = [sin(t * 1.3) * .15, 0, -.6];
            corn(t, near * .9);
            /* Костёр */
            const wet = 1 - seg(t, 2.6, 3.2);
            for (let i = 0; i < 5; i++) put("limb", limb([cos(i * 1.26) * .42, .05, 1.2 + sin(i * 1.26) * .34], [cos(i * 1.26 + 2.6) * .10, .30, 1.2 + sin(i * 1.26 + 2.6) * .10], .07), C.dark, MAT.wood);
            if (wet > 0) {
                plume(t, [0, .22, 1.2], { n: 14, life: .7, v: [0, 1.5, 0], size: .34, spread: .22, heat: 1.15 * wet, cool: 1.1, a: .9 * wet });
                light([0, .9, 1.5], [4.2, 1.8, .5].map(v => v * wet * (.9 + .1 * sin(t * 19))), 5);
            }
            const heavy = t > 4.5, pull = heavy ? sin(seg(t, 4.5, 6.1) * PI * .5) : 0, dropped = t > 6.15, sag = heavy && !dropped ? pull * 1.1 + sin(t * 26) * .05 : 0;
            const S = trs(hover[0], lerp(14, 6.9, back(near) * .999) - sag, hover[2], sin(t * 2) * .06, t * .4, cos(t * 1.7) * .07 + (heavy && !dropped ? sin(t * 9) * .10 : 0), 1.12);
            if (near > 0) {
                saucer(S, t, heavy && !dropped ? 1 : 0);
                const foot = [hover[0], 0, hover[2]], top = at(S, [0, -.40, 0]);
                if (t > 1.9 && !dropped) {
                    const b = seg(t, 1.9, 2.3);
                    beam(top, foot, .5, 1.9 * b + .2, RAY.map(v => v * .75 * b), .35);
                    light([foot[0], 2.4, foot[2] + .6], RAY.map(v => v * 4.2 * b), 5);
                    for (let i = 0; i < 6; i++) {
                        const q = (t * .8 + i / 6) % 1;
                        put("hoop", box(lerp(foot[0], top[0], q), lerp(.05, top[1], q), foot[2], lerp(1.7, .5, q), .16, lerp(1.7, .5, q)), RAY, MAT.glow, [1.6, 0, 0, 0]);
                    }
                    puff([foot[0], .1, foot[2]], 2.4, RAY, .5 * b, PUFF.glow);
                }
                puff(top, 1.8, RAY, .5, PUFF.glow);
                if (heavy && !dropped && down(t * 5) % 2) sign(box(hover[0], S[13] - .62, hover[2] + 2.0, 2.3, .575, 1), [0, 0, 512, 128], 3.2);
            }
            /* Плитки улетают по одной, последнюю держит Рекс */
            const spots = [[1.5, .2, -.9], [2.3, 1.1, -1.0], [1.4, 2.0, -.7], [-.9, 2.5, .3], [.6, -.9, -.2], [-.3, -1.2, .1], [2.6, .1, -1.1]], keep = n - 1;
            L.forEach((ch, i) => {
                const [x, z, a] = i === keep ? [.05, -.35, -.3] : spots[i], go = 2.55 + i * .22, q = i === keep ? 0 : clamp((t - go) / 1.25);
                if (q >= 1) return;
                const e = q * q * (3 - 2 * q), sp = q * 5 + i, r = (1 - e) * 1.1, p = q > 0 ? [lerp(x, hover[0] + cos(sp) * r, min(1, q * 2)), e * 6.2, lerp(z, hover[2] + sin(sp) * r, min(1, q * 2))] : [x, 0, z];
                let root = trs(...p, q * 1.5, a + q * 4, sin(q * 9) * .4), pose = q > 0 ? tileMoves.fly(t, i) : near > .4 ? { ...tileMoves.panic(t, i), y: 0 } : { ...tileMoves.stand(t, i), look: [-.15, -.1], hl: [-.02, -.10, .42], hr: [-.02, -.10, .42] };
                if (i === keep) {
                    if (t > 2.75) return;                       // его уже схватили зубами
                    root = trs(x, 0, z, 0, a);
                }
                tile(root, ch, pose, { k: .74 * (1 - e * .45), seed: i });
            });
            /* Рекс */
            const up = heavy ? (dropped ? toss([0, 2.3, 0], [0, -.5, 0], t - 6.15, { g: 14, floor: 0, e: .22 })[1] : pull * 2.3) : 0, grab = ease(t, 2.6, 2.75);
            const calm = { ...R.stand(t), y: -.08, neck: [.1, .04], head: [.05, .02, 0], jaw: .12, hr: [.02, -.08, .26], look: [0, 0] }, see = { t, y: -.05, neck: [0, -.30], head: [0, -.55, 0], open: 1, blink: 0, jaw: .5, angry: -1 };
            const hold = { t, y: -.10, lean: -.12 + sin(t * 17) * .02, neck: [0, -.24], head: [sin(t * 15) * .08, -.30, sin(t * 13) * .08], jaw: .22, angry: 1, blink: 0, tail: [0, .1], fl: [.12, 0, .25, 0], fr: [.12, 0, .10, 0], hl: [.06, .10, .20], hr: [.06, .10, .20] };
            const air = { ...R.tumble(t), y: up, jaw: .22, tongue: 0, neck: [0, -.26], head: [0, -.34, sin(t * 9) * .1], lean: -.25, side: sin(t * 3) * .14 }, dead = { t, y: up * 1 - .62, fly: 0, lean: 1.15, neck: [0, -.6], head: [0, -.35, sin(t * 2) * .05], jaw: .15, blink: (t * 2) % 1 < .3 ? 1 : 0, angry: -1, open: .8, tail: [0, -.3], fl: [.25, .02, -.75, .4], fr: [.25, .02, -.75, .4], hl: [.30, -.25, .10], hr: [.30, -.25, .10] };
            const pose = dropped ? (up > .25 ? { ...air, lean: .5 } : dead) : heavy ? mix(hold, air, seg(t, 4.5, 4.8)) : mix(mix(calm, see, ease(t, 1.45, 1.7)), hold, grab);
            const B = rex(trs(-1.35 + ease(t, 2.6, 2.9) * .75, 0, -.55, 0, lerp(.75, .55, grab)), pose, { shades: 1 - ease(t, 1.45, 1.65), chain: 1 });
            if (t < 2.5) {                                       // зефирка на палочке — не достать
                const h = at(B.chest, [-.36, -.06, .52]), e = add3(h, dir(B.chest, [.22, .10, .72]));
                rod(h, e, .014, C.wood, 0, MAT.wood);
                put("ball", box(...e, .07, .06, .07), C.white, MAT.cloth);
            }
            if (t > 2.75) {                                      // последняя буква в зубах
                const g = at(B.jaw, [0, .06, .82]), f = dropped ? 0 : 1, T = trs(g[0], g[1] - (f ? -.10 : .30), g[2] + .10, 0, .35, sin(t * 11) * .16 * f, 1);
                tile(f ? T : trs(g[0] + .35, .02, g[2] + .55, 0, .3), L[keep], f ? { ...tileMoves.fly(t, 3), fly: 0 } : { ...tileMoves.stand(t), look: [-.3, -.1], sad: 1, hl: [.10, -.4, .1], hr: [.10, -.4, .1] }, { k: .74, seed: 4 });
            }
            if (t > 6.6) for (let i = 0; i < 26; i++) {
                const q = (t - 6.62) / 1.2, a = i / 26 * TAU;
                if (q > 0 && q < 1) puff([-.6 + cos(a) * (.8 + q * 1.8), .15 + q * .4, -.5 + sin(a) * (.8 + q * 1.4)], .4 + q * .7, [.42, .40, .34], .65 * (1 - q), PUFF.smoke, a, i);
            }
            if (t < 2.4) return { cam: quake(fly(t, [[0, [1.9, .9, 5.9], [.2, 1.0, .2], .40, .03], [1.2, [.8, .8, 6.0], [.1, 1.3, 0], .42, 0], [2.4, [.2, .55, 6.4], [0, 2.5, 0], .54, -.03]]), t, .02 * near), world: W, focus: [6, .3] };
            if (t < 4.5) return { cam: quake(fly(t, [[2.4, [.6, .5, 6.6], [0, 2.4, -.4], .52, -.02], [4.5, [2.0, .8, 5.6], [-.1, 1.95, -.4], .46, .05]]), t, .012), world: W, focus: [6, .15] };
            return { cam: quake(fly(t, [[4.5, [2.4, .9, 7.0], [0, 3.3, -.4], .54, .04], [6.1, [.8, .7, 7.8], [0, 3.9, -.4], .56, -.03], [6.55, [.3, .8, 6.4], [-.2, 1.3, -.2], .46, 0], [7, [.2, .8, 6.0], [-.2, 1.1, -.2], .44, 0]]), t, .13 * fade(t, 6.62, .4)), world: W, focus: [6.4, .12] };
        }
        /* Круги на полях складываются в слово */
        const u = t - 7.0, W = { ...FIELD, sun: [-.45, .55, .45], sunC: [1.35, 1.55, 2.0], up: [.20, .25, .42], fog: [.05, .08, .14, .006], sh: [[0, 0, 0], 13], far: 120 };
        put("plane", box(0, 0, 0, 90, 1, 90), [.085, .125, .045], MAT.grass, [3.4, 0, 0, 0]);
        const press = (m, x) => put("tube", m, x || [.34, .32, .14], MAT.grass);
        const D = 9.2;
        word3d(trs(0, .03, -.4, -PI / 2, 0, 0), k.word, { size: 3.6, fit: 16.4, raw: 1, deep: .22, each: i => ({ col: [.62, .56, .22], mat: MAT.grass, k: outC(seg(u, .05 + i * .12, .45 + i * .12)) || .001 }) });
        [D + 1.35, D + 1.05, D + .55, D].forEach((r, i) => i % 2 ? put("tube", box(0, 0, 0, r, .006 + i * .003, r), [.085, .125, .045], MAT.grass, [3.4, 0, 0, 0]) : press(box(0, 0, 0, r, .006 + i * .003, r), [.55, .50, .20]));
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * TAU + PI / 8, r = D + 1.9;
            press(box(cos(a) * r, .015, sin(a) * r, .62, .03, .62));
            press(box(cos(a) * (r + 1.2), .015, sin(a) * (r + 1.2), .30, .03, .30));
        }
        const E = trs(0, .06, 6.2, -PI / 2 + .04, 0, .15);        // отпечаток Рекса
        rex(mul(E, trs(0, -1.2, 0)), { t, neck: [0, -.1], hl: [.24, .06, .05], hr: [.24, .06, .05], fl: [.15, 0, 0, 0], fr: [.15, 0, 0, 0], jaw: .15, blink: (t * 1.6) % 1 < .12 ? 1 : 0, open: 1, angry: -1, look: [sin(t * 3) * .2, 0], tail: [0, 0] }, { shades: null, chain: 1 });
        const q = [lerp(-3, 9, smooth(u / 2.6)), 6.5 + u * 1.6, lerp(3.5, -5, smooth(u / 2.6))], S = trs(...q, .25, t * .6, -.22, 1.5);
        saucer(S, t);
        beam(at(S, [0, -.4, 0]), [q[0] - 1.2, 0, q[2] + 1.0], .6, 2.6, RAY.map(v => v * .5), .5);
        light([q[0] - 1, 2.6, q[2] + 1], RAY.map(v => v * 5), 8);
        return { cam: fly(t, [[7.0, [-4.5, 10, 12], [0, 0, .6], .52, .05], [9.8, [0, 16.5, 12.5], [0, 0, 1.6], .50, 0]]), world: W, focus: [18, .02], post: { bloom: .2 } };
    },
    ink(e, t) {
        e.title("СЛОВО ЗАБРАЛИ", .5, .89, t - 8.5, 10, { from: 8.5, rot: -.02, cols: ["#fff", "#a8ffcf", "#1fc27a"], side: "#0c3b2a" });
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
export const toilet = {
    name: "Слив засчитан", T: 9.4, cuts: [2.3, 4.5, 6.4],
    signs(g, k) {
        g.fillStyle = "#fdfcf7";
        g.fillRect(0, 0, 256, 1024);
        g.fillStyle = "rgba(120,130,140,.35)";
        for (let y = 0; y < 1024; y += 146) for (let x = 6; x < 256; x += 16) g.fillRect(x, y, 8, 3);
        k.chars.forEach((ch, i) => text(g, ch, 128, 90 + i * 146, 124, "#2a6fb0"));
    },
    cues: [
        [.05, s => s.drip()], [.7, s => s.laugh(8, .8)], [1.55, s => s.clunk()], [1.7, s => s.flush(3)], [1.8, s => s.scream()], [2.4, s => s.scream()], [4.5, s => s.whoosh()], [4.95, s => s.clunk()], [5.1, s => s.bubble(1.2)], [6.1, s => s.pop()], [6.5, s => s.drip()], [7.2, s => s.burp()], [7.9, s => s.paper()], [8.3, s => s.meh()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...BATH };
        bathroom();
        const flush = t > 1.6, lever = ease(t, 1.35, 1.6);
        put("toilet", BOWL);
        if (t < 2.3) {
            /* Плитки сидят на ободке, а сосед уже у рычага */
            put("vortex", box(0, 1.22, -.40, .80, .10 + seg(t, 1.6, 2.2) * .8, .98, 0, t * (flush ? 7 : .2)), ONE, MAT.water, [.6, .3, 0, 0]);
            L.forEach((ch, i) => {
                const a = lerp(-1.25, .80, n > 1 ? i / (n - 1) : .5), p = RIM(a), root = trs(...p, 0, a * .55, 0);
                tile(root, ch, flush ? { ...tileMoves.panic(t, i), y: 0, lean: -.25 * seg(t, 1.6, 2.2) } : { ...tileMoves.stand(t, i), fl: [0, .06 + sin(t * 4 + i) * .05, .22, 0], fr: [0, .06 - sin(t * 4 + i) * .05, .22, 0], y: -.20, look: [(i < n / 2 ? 1 : -1) * .1, 0] }, { k: .54, seed: i });
            });
            const m = trs(2.05, 0, -1.15, 0, -.95 + lever * .2, 0, 1.6);
            man(m, { t, smile: 1, mouth: .25 + abs(sin(t * 12)) * .35, angry: 1, hr: [.10 - lever * .02, .30 - lever * .16, .24], palmR: [0, -1, .2], hl: [-.12, -.18, .20], head: [-.25, .05, sin(t * 5) * .08], flap: sin(t * 11) * .3, look: [-.15, -.1] }, { shirt: C.blue, pants: C.ink });
            // Рекс несётся на помощь
            const run = seg(t, 1.55, 2.3), B = rex(trs(lerp(-5.8, -2.5, run), 0, lerp(2.6, 1.0, run), 0, 1.1), { ...R.run(t * 14), t, jaw: 1, tongue: .8, open: 1, angry: -1, hl: [.02, .02, .30], hr: [.02, .02, .30] }, { shades: null, chain: 1 });
            return { cam: quake(fly(t, [[0, [-1.6, 2.0, 5.2], [.2, 1.75, -.6], .34, .03], [1.5, [-.6, 2.1, 4.8], [.6, 1.85, -.8], .36, 0], [2.3, [-.4, 2.1, 5.6], [0, 1.7, -.4], .42, -.03]]), t, .02 * run), world: W, focus: [5, .4] };
        }
        if (t < 4.5) {
            /* Воронка */
            const u = t - 2.3;
            put("vortex", box(0, 1.28, -.40, .86, 1.15, 1.04, 0, t * 7), ONE, MAT.water, [.8, .3, 0, 0]);
            L.forEach((ch, i) => {
                const q = clamp((u - i * .10) / 1.95), a = i / n * TAU + q * (9 + q * 10), r = .74 * (1 - q) ** .7, y = 1.36 - .72 * (1 - r / .8) ** 2.4;
                if (q >= 1) return;
                const s = .34 * (1 - q * .55), T = trs(sin(a) * r, y - s * .35, -.40 + cos(a) * r * 1.18, -.7 + sin(t * 9 + i) * .25, sin(t * 3 + i) * .4, sin(t * 7 + i) * .35);
                tile(T, ch, { ...tileMoves.fly(t, i), fly: 0 }, { k: s, seed: i });
            });
            for (let i = 0; i < 60; i++) {
                const q = (hash(i) + t * .55) % 1, a = hash(i * 3) * TAU + q * 14, r = .80 * (1 - q) ** .7;
                puff([sin(a) * r, 1.33 - .72 * (1 - r / .8) ** 2.4, -.40 + cos(a) * r * 1.18], .035 + hash(i * 7) * .04, [.85, .93, 1], .55 * min(1, q * 5), i % 3 ? PUFF.smoke : PUFF.bubble, a, i);
            }
            // Сверху заглядывают
            const B = rex(trs(0, .1, -2.75, 0, 0), { t, y: .15, lean: .55, neck: [0, .30], head: [sin(t * 3) * .1, .45, 0], jaw: .7, tongue: .5, open: 1, angry: -1, blink: 0, look: [0, -.3] }, { shades: null, noTail: 1 });
            return { cam: quake(fly(t, [[2.3, [.5, 4.3, 1.4], [0, 1.0, -.35], .30, .25], [4.5, [-.2, 3.6, .5], [0, 1.0, -.40], .26, -.35]]), t, .008), world: { ...W, sh: [[0, 1.3, -.4], 1.8] }, focus: [3, .25] };
        }
        if (t < 6.4) {
            /* Нырнул следом и застрял */
            const dive = ease(t, 4.5, 4.75), kick = t * 13, again = fade(t, 5.0, .9), out = seg(t, 6.05, 6.2);
            put("vortex", box(0, 1.28, -.40, .86, .5, 1.04, 0, t * 7), ONE, MAT.water, [.9, .3, 0, 0]);
            const root = mul(trs(0, lerp(3.4, 1.98, dive) + sin(t * 21) * .02, -.34, PI - .28 + sin(t * 9) * .05, 0, sin(t * 7) * .09), trs(0, -1.35, 0));
            rex(root, { t, fly: 1, neck: [0, .1], head: [0, .1, 0], jaw: .5, fl: [.10, .10 + sin(kick) * .30, .10 + cos(kick) * .35, .4], fr: [.10, .10 - sin(kick) * .30, .10 - cos(kick) * .35, .4], tail: [sin(t * 8) * .7, -.5], wag: .3, hl: [.22, .10 + sin(t * 23) * .1, .1], hr: [.22, .10 - sin(t * 23) * .1, .1] }, { shades: null });
            for (let i = 0; i < 40; i++) {
                const q = (t * 1.4 + i / 40) % 1, a = hash(i) * TAU, v = .7 + hash(i * 3) * 1.0;
                const p = [cos(a) * (.55 + v * q * .9), 1.5 + (2.2 + again * 2.2) * q * (.6 + hash(i * 5)) - 3.4 * q * q, -.4 + sin(a) * (.65 + v * q * .9)];
                if (p[1] > .05) puff(p, .045 + hash(i * 7) * .05, [.62, .84, 1.05], .85, PUFF.drop, 0, 0, .9);
            }
            const m = trs(1.95, 0, -1.35, 0, -.75, 0, 1.55);
            man(m, { ...manMoves.laugh(t), hr: [.10, .30 - .18 * abs(sin(t * 10)), .24], palmR: [0, -1, .2], head: [-.35, -.1, .1] }, { shirt: C.blue, pants: C.ink });
            return { cam: quake(fly(t, [[4.5, [-2.0, 1.4, 5.6], [.1, 2.0, -.4], .44, .05], [6.4, [.6, 1.7, 5.4], [.2, 1.95, -.4], .44, -.04]]), t, .03 + .05 * again), world: W, focus: [5.4, .3] };
        }
        /* Итог: сиденье на шее, вантуз на лбу */
        const u = t - 6.4, B = rex(trs(-.25, 0, 1.35, 0, .12), { ...R.sad(t), bend: .06, neck: [0, .05], head: [sin(t * 1.1) * .12, .06, .05], jaw: .04 + fade(t, 7.2, .4) * .6, open: .5, blink: (t > 7.9 && t < 8.02) ? 1 : 0, hl: [.10, -.08, .26], hr: [.10, -.08, .26] }, { shades: null, chain: null, tint: [.82, .92, .95] });
        const N = mul(B.chest, trs(0, .42, .10, .20, 0, .05));
        put("hoop", mul(N, box(0, 0, 0, .54, .95, .64)), C.white, MAT.gloss);
        put("plunger", mul(B.head, trs(.02, .40, .10, -.18, 0, -.10, .82)));
        for (let i = 0; i < 26; i++) {
            const q = (t * .9 + hash(i)) % 1, a = hash(i * 3) * TAU, p = at(B.chest, [cos(a) * .36, .5 - hash(i * 5), .1 + sin(a) * .36]);
            puff([p[0], p[1] - q * q * 1.7, p[2]], .032, [.65, .85, 1.05], .85 * (1 - q), PUFF.drop, 0, 0, .7);
        }
        put("tube", box(-.25, .012, 1.4, 1.1 + u * .1, .012, .75), [.35, .60, .70], MAT.water, [0, .2, 0, 0]);
        // Рулон разматывается, на нём — слово
        const roll = ease(t, 7.7, 8.5), wd = .62, P = [1.75 * (.2 + .8 * K.view.w), 2.62, .9], len = .25 + roll * n * .36;
        rod([P[0] - .52, P[1], P[2]], [P[0] + .52, P[1], P[2]], .035, C.steel, 0, MAT.metal);
        rod([P[0] + .52, P[1], P[2]], [P[0] + .52, P[1] + .05, -3.3], .035, C.steel, 0, MAT.metal);
        put("tube", mul(trs(P[0] + wd / 2, P[1], P[2], 0, 0, PI / 2), box(0, 0, 0, .26 - roll * .08, wd, .26 - roll * .08, 0, t * 3 * (roll < 1 ? 1 : 0), 0)), [.90, .89, .86], MAT.cloth);
        sign(box(P[0], P[1] - len / 2, P[2] + .26 - roll * .08, wd, len, 1, sin(t * 2) * .02), [0, 0, 256, min(1024, len / .36 * 146)]);
        return { cam: fly(t, [[6.4, [-.6, 1.6, 4.9], [-.2, 1.75, 1.0], .36, .03], [7.6, [.1, 1.6, 5.4], [.2, 1.65, 1.0], .38, 0], [9.4, [.6, 1.55, 6.0], [.5, 1.45, .9], .40, -.01]]), world: W, focus: [4.4, .4] };
    },
    ink(e, t) {
        e.title("СЛИВ ЗАСЧИТАН", .42, .89, t - 8.2, 9.5, { from: 8.2, rot: -.02, share: .74, cols: ["#fff", "#9fe6ff", "#2f9bd8"], side: "#123f63" });
    }
};
