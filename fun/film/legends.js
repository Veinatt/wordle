/* Победные мультики: меч в камне, гол, супергерой */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, probe } from "./scene.js";
import { flank } from "./alley.js";
import { stadium } from "./triumph.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at, dir } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const ONE = [1, 1, 1];
const mouth = (root, p) => probe(() => at(rex(root, p).jaw, [0, .07, .62])); // где окажется пасть в этой позе

/* ================= Меч в камне ================= */
const DAWN = { ...DAY, sun: [-.55, .50, .52], sunC: [2.7, 2.1, 1.4], up: [.30, .36, .50], dn: [.16, .17, .10], rimA: [.55, .36, .14], rimB: [.12, .20, .34], fog: [.86, .74, .58, .017], sky: { top: lin(0x3d7fc0), mid: lin(0xa9c9dc), low: lin(0xffe0a8), land: lin(0x7f9a62), sun: [1.5, 1.1, .6], clouds: .75 }, expo: .84, sh: [[0, 1, 0], 4.8] };
const STONE = [2.1, 2.7, 3.1];               // сам камень бурый, цвет делает его серым
function glade(t, heat = 0) {
    put("plane", box(0, 0, -6, 90, 1, 80), [.16, .30, .075], MAT.grass);
    for (let i = 0; i < 9; i++) put("ball", box(-40 + i * 10 + hash(i) * 4, -1.5, -40 - hash(i * 3) * 8, 9 + hash(i * 5) * 4, 4 + hash(i * 7) * 4, 7), [.16, .30, .11], MAT.grass);
    for (let i = 0; i < 34; i++) {                  // ели полукругом
        const a = -1.45 + i / 33 * 2.9, r = 11 + hash(i * 3) * 9, x = sin(a) * r, z = -cos(a) * r + 1, s = 1.1 + hash(i * 5) * .9, c = [.035 + hash(i) * .03, .15 + hash(i * 7) * .06, .06];
        if (abs(x + 5.4) < 2.6 && r > 12) continue;  // просвет, в нём замок
        put("limb", box(x, -.1, z, .14 * s, 1.1 * s, .14 * s), C.dark, MAT.wood);
        for (let j = 0; j < 4; j++) put("cone", box(x, (.55 + j * .62) * s, z, (.98 - j * .20) * s, 1.05 * s, (.98 - j * .20) * s, sin(t * .9 + i) * .02, i, 0), c, MAT.leather);
    }
    /* Замок */
    const T = (x, z, r, h, roof = 1) => {
        put("tube", box(x, 0, z, r, h, r), [.62, .57, .50], MAT.wall, [1, 0, 0, 0]);
        for (let i = 0; i < 8; i++) put("box", trs(x + sin(i / 8 * TAU) * r, h + .12, z + cos(i / 8 * TAU) * r, 0, i / 8 * TAU, 0, r * .42), [.62, .57, .50], MAT.wall, [3, 0, 0, 0]);
        if (!roof) return;
        put("cone", box(x, h + .2, z, r * 1.18, r * 2.5, r * 1.18), [.42, .09, .10], MAT.leather);
        put("tube", box(x, h + r * 2.6, z, .04, 1.2, .04), C.steel, MAT.metal);
        for (let i = 0; i < 6; i++) put("slab", box(x + .1 + i * .16, h + r * 2.6 + 1.0 + sin(t * 5 - i * .8) * .03 * i, z, .17, .42 - i * .05, .03), C.red, MAT.cloth);
    };
    T(-11.5, -29, 1.5, 7.5);
    T(-7.0, -30, 1.9, 10);
    T(-2.8, -29, 1.4, 6.4);
    put("box", box(-7.2, 2.2, -30, 8.4, 4.6, 1.6), [.60, .55, .48], MAT.wall, [1, 0, 0, 0]);
    /* Камень и кочки */
    put("meteor", box(0, .16, 0, 1.55, .66, 1.20, 0, .5), STONE, MAT.rock, [heat, 0, 0, 0]);
    put("meteor", box(1.55, .02, -.5, .5, .30, .45, 0, 2), STONE, MAT.rock);
    put("meteor", box(-1.45, .0, -.75, .42, .26, .5, 0, 4), STONE, MAT.rock);
    for (let i = 0; i < 46; i++) {                  // трава и цветы
        const a = hash(i) * TAU, r = 1.7 + hash(i * 3) * 5, x = cos(a) * r, z = sin(a) * r;
        if (i % 3) for (const s of [-1, 0, 1]) put("cone", box(x + s * .05, 0, z, .022, .17 + hash(i + s) * .13, .022, 0, 0, -s * .35 + sin(t * 2 + i) * .08), [.14, .36, .08], MAT.leather);
        else {
            put("tube", box(x, 0, z, .012, .20, .012), [.14, .34, .08], MAT.leather);
            put("ball", box(x, .22, z, .065, .035, .065), [C.white, C.yellow, C.pink][i % 9 / 3 | 0], MAT.cloth);
        }
    }
    for (let i = 0; i < 30; i++) puff([(hash(i) - .5) * 8, .4 + (hash(i * 3) * 3 + t * .12) % 3, (hash(i * 5) - .5) * 6], .035, [2.4, 1.9, .9], .5 + .4 * sin(t * 2 + i), PUFF.glow);
}
// Рыцарский шлем с пером
const helm = (T, col = C.red) => {
    put("lid", mul(T, box(0, .60, .02, .47, .42, .44)), C.steel, MAT.metal);
    put("tube", mul(T, box(0, .575, .02, .475, .05, .445)), C.gold, MAT.metal);
    for (let i = 0; i < 4; i++) put("ball", mul(T, box(0, 1.04 + sin(i * .9) * .08, -i * .13, .055, .11 - i * .015, .11)), col, MAT.cloth);
};
const FREE = 6.35, BITE = { lean: .40, bend: .05, neck: [0, .10], head: [0, .06, 0], jaw: .10, tail: [0, .25], angry: 1, open: .5, hl: [-.02, -.18, .26], hr: [-.02, -.18, .26], fl: [.05, 0, .30, 0], fr: [.05, 0, -.20, 0] };
export const sword = {
    name: "Меч в камне", T: 9.9, cuts: [2.5, 4.75, 6.6],
    cues: [
        [.05, s => s.wind(2)], [.3, s => s.grunt()], [.95, s => s.grunt()], [1.55, s => s.grunt()], [1.92, s => { s.pop(); s.whistleDown(.5); }], [2.42, s => s.clatter()], [2.6, s => s.stomp()], [3.1, s => s.grunt()], [3.55, s => s.grunt()], [4.0, s => s.hm()], [4.5, s => { s.chomp(); s.clink(); }],
        [4.8, s => s.hype(1.5)], [5.0, s => s.creak(1.3)], [5.4, s => s.rumble(1)], [FREE, s => { s.bell(); s.boom(1); }], [6.7, s => { s.thunder(); s.fanfare(); }], [7.5, s => s.cheer(2.2)], [8.0, s => s.clunk()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, m0 = mouth(trs(0, 0, 0, 0, PI / 2), BITE), guard = m0[1] - .27, side = [-m0[0], 0, -m0[2]];
        const heat = t > 4.75 && t < 6.6 ? smooth(seg(t, 4.9, FREE)) : 0;
        glade(t, heat * 2.2);
        beam([-3.2, 7.5, 2.6], [0, .7, 0], .25, 1.5, [.26, .21, .12], .7);
        if (t < 2.5) {
            /* Рыцари по очереди тянут меч */
            const f = t - 1.92, pull = abs(sin(t * 5.2)) * (f < 0 ? 1 : 0), Y = .72;
            put("sword", trs(0, guard + .006 * pull, 0, 0, 0, sin(t * 21) * .010 * pull), ONE);
            const p = f < 0 ? [0, Y, -.30] : toss([0, Y, -.30], [3.3, 4.4, 1.6], f, { floor: 0, e: .3 });
            helm(tile(trs(...p, 0, f < 0 ? 0 : .4, f < 0 ? 0 : -f * 9), L[0], f < 0 ? { t, lean: -.10 - pull * .22, y: pull * .05, squash: .10 - pull * .16, hl: [-.38, lerp(.10, .22, pull), .30], hr: [-.38, lerp(.02, .14, pull), .30], blink: pull > .4 ? 1 : 0, angry: 1, look: [0, -.1] } : tileMoves.fly(t, 0), { k: .8, seed: 0 }));
            for (let i = 0; i < 6; i++) {
                const q = (t * 1.5 + i / 6) % 1;
                if (f < 0) puff([(i % 2 ? 1 : -1) * (.45 + q * .45), Y + 1.15 + q * .35 - q * q * .6, -.1], .045, [.7, .88, 1.1], 1 - q, PUFF.drop, 0, 0, .8);
            }
            L.slice(1).forEach((ch, i) => {
                const s = i % 2 ? 1 : -1, j = down(i / 2);
                helm(tile(trs(s * (1.95 + j * .95), 0, .55 - j * .35, 0, -s * .55), ch, { ...(f < 0 ? tileMoves.stand(t, i) : tileMoves.panic(t, i)), y: f < 0 ? 0 : .1, look: [-s * .15, .12] }, { k: .74, seed: i + 1 }), i % 2 ? C.blue : C.yellow);
            });
            return { cam: quake(fly(t, [[0, [2.3, .55, 4.9], [0, 1.25, 0], .40, .04], [1.9, [.9, .8, 4.3], [0, 1.35, 0], .38, 0], [2.5, [.7, .8, 4.8], [.6, 1.35, 0], .42, -.03]]), t, .015 * pull), world: DAWN, focus: [4.4, .5] };
        }
        if (t < 4.75) {
            /* Лапки не дотягиваются — зато есть зубы */
            const come = ease(t, 2.5, 3.0), tryIt = ease(t, 3.0, 3.2) * (1 - ease(t, 3.8, 3.95)), look = ease(t, 3.85, 4.02) * (1 - ease(t, 4.22, 4.35)), bite = smooth(seg(t, 4.28, 4.52)), w = sin(t * 34) * .035;
            const walk = { ...R.walk(t * 9), t }, reach = { t, y: -.04, lean: .16, neck: [0, .30], head: [0, .34, 0], look: [0, -.25], open: .8, angry: -.2, jaw: .2, tongue: .4, hl: [-.08, .00 + w, .31], hr: [-.08, .00 - w, .31], palm: [0, 0, 1], tail: [0, .2] };
            const cam1 = { t, neck: [-.55, .02], head: [-.75, .05, 0], look: [0, 0], open: .75, angry: -.6, jaw: .04, hl: [.02, -.16, .24], hr: [.02, -.16, .24] };
            let p = mix(walk, reach, come);
            p = mix(p, R.stand(t), 1 - max(tryIt, 1 - come));
            p = mix(mix(p, cam1, look), { ...BITE, jaw: bite < .8 ? .9 : .10 }, bite);
            put("sword", trs(0, guard, 0, 0, 0, bite > .9 ? sin(t * 40) * .02 * fade(t, 4.5, .3) : 0), ONE);
            rex(trs(side[0] - .12 * (1 - bite) - (1 - come) * 2.2, 0, side[2], 0, PI / 2), { t, ...p }, { shades: 0, chain: 1 });
            L.forEach((ch, i) => helm(tile(trs(1.9 + (i % 3) * .80, 0, -.3 - down(i / 3) * .9, 0, -.75), ch, { ...tileMoves.stand(t, i), look: [-.2, .2], fear: come * .6 }, { k: .66, seed: i }), i % 2 ? C.blue : C.red));
            return { cam: fly(t, [[2.5, [.5, .8, 4.7], [-.55, 1.45, 0], .40, .03], [3.8, [.2, 1.35, 3.7], [-.55, 1.62, 0], .37, 0], [4.75, [.5, 1.2, 3.3], [-.4, 1.55, 0], .36, -.03]]), world: DAWN, focus: [3.7, .6] };
        }
        if (t < 6.6) {
            /* Тянут-потянут: слово держит Рекса за хвост */
            const u = seg(t, 4.75, FREE), f = max(0, t - FREE), tug = abs(sin(t * 6.5)), up = u * .24 + tug * .03, lead = -.10 * tug - f * 1.6;
            const B = rex(trs(side[0] + lead, 0, side[2], 0, PI / 2), { t, ...BITE, lean: .40 - tug * .10, shake: .8 * u, tongue: 0, hl: [.10, .04 + sin(t * 40) * .03, .20], hr: [.10, .04 - sin(t * 40) * .03, .20], tail: [0, .30], wag: .02 }, { shades: 0, chain: 1 });
            const m = at(B.jaw, [0, .07, .62]);
            put("sword", trs(m[0], max(guard + up, m[1] - .27) + f * 2, m[2], 0, 0, sin(t * 47) * .02), ONE);
            const tail = at(B.tail, [0, 0, -.1]);
            L.forEach((ch, i) => {
                const j = n - 1 - i;                 // последняя буква ближе всех к хвосту, слово читается слева направо
                const x = tail[0] - .30 - j * .80 - .05 * tug;
                const T = tile(trs(x, 0, .15, 0, PI / 2 - .85), ch, f ? { ...tileMoves.fly(t, i), y: f * 1.2 } : { t, lean: -.34 - tug * .12, y: -.02, hl: [-.10, .02, .40], hr: [-.10, .10, .40], blink: tug > .5 ? 1 : 0, angry: 1, fl: [0, 0, .14, 0], fr: [0, 0, -.1, 0] }, { k: .74, seed: i });
                helm(T, i % 2 ? C.blue : C.red);
            });
            for (let i = 0; i < 9; i++) {            // свет из трещин
                const a = i / 9 * TAU + .3, q = heat * (.7 + .3 * sin(t * 17 + i * 2));
                beam([cos(a) * .15, .72, sin(a) * .12], [cos(a) * 2.4 * q, .9 + 2.6 * q, sin(a) * 2.0 * q], .03, .32, [1.1 * q, .78 * q, .25 * q], 1);
            }
            light([0, 1.0, .5], [6, 4, 1.2].map(v => v * heat), 5);
            for (let i = 0; i < 16; i++) {
                const q = (t * .9 + hash(i)) % 1;
                puff([(hash(i * 3) - .5) * 2.8, .25 + q * .7, .4 + hash(i * 5) * .9], .14 + q * .3, [.62, .56, .46], .45 * (1 - q) * u, PUFF.smoke, i, i);
            }
            sparks((t * 3) % 1 * .4, [0, .85, .2], 1.8, { n: 12, seed: down(t * 3) * 7, size: .05 });
            return { cam: quake(fly(t, [[4.75, [-3.3, 1.0, 7.6], [-3.0, 1.25, 0], .46, .03], [5.75, [-2.7, .7, 7.0], [-2.7, 1.35, 0], .46, 0], [6.6, [.2, .5, 4.2], [-.3, 1.45, 0], .42, -.06]]), t, .05 * u), world: { ...DAWN, sunC: V.mix(DAWN.sunC, [1.7, 1.3, .9], heat) }, focus: [5.6, .3], post: { flash: .45 * smooth(seg(t, FREE, 6.6)), bloom: .16 + heat * .12, ca: 1.2 } };
        }
        /* Король */
        const u = t - 6.6, land = fade(t, 8.0, .35), stormy = 1 - ease(t, 7.6, 8.6), pose = mix({ ...R.stand(t), neck: [0, -.10], head: [0, -.05 + land * .3, 0], jaw: .12, tail: [sin(t * 2) * .4, .3], hl: [.12, .06, .18], hr: [.12, .06, .18], y: -.03 - land * .1 }, { t, neck: [0, -.2], head: [0, -.16, 0], jaw: .12, hl: [.12, .08, .18], hr: [.12, .08, .18], tail: [0, .4] }, 1 - ease(t, 7.2, 7.7));
        const B = rex(trs(0, .60, -.05), pose, { shades: null, chain: 1 });
        const S = mul(mul(B.jaw, trs(0, .07, .62)), mul(trs(0, 0, 0, 0, .15, PI / 2 + .62), trs(0, -.24, 0)));
        put("sword", S, ONE);
        const tip = at(S, [0, -1.6, 0]), top = at(B.head, [0, .43, .04]), glow = 1 - ease(t, 8.2, 9);
        puff(tip, 1.4 + sin(t * 30) * .1, [1, .85, .5], .8 * glow + .15, PUFF.glow);
        beam(tip, [tip[0] + 1.2, 12, -3], .04, .55, [1.3 * glow, 1.1 * glow, .6 * glow], .5);
        const cr = toss([top[0], 7, top[2]], [0, 0, 0], t - 6.95, { floor: top[1], e: .22 });
        put("crown", mul(trs(cr[0], cr[1], top[2], 0, t < 8 ? t * 5 : 0, 0), trs(0, 0, 0, 0, 0, .06, 1.1)), ONE);
        for (const at0 of [6.68, 7.35]) if (t > at0 && t < at0 + .28) {      // молнии на горизонте
            let p = [(at0 > 7 ? 5 : -4), 13, -20];
            for (let i = 0; i < 9; i++) {
                const q = [p[0] + (hash(i * 3 + at0) - .5) * 2.4, p[1] - 1.45, p[2]];
                rod(p, q, .07, [.75, .85, 1], 9 * (1 - (t - at0) / .28));
                p = q;
            }
        }
        flank(k.word, t, { z: 1.7, gap: 1.75, k: .74 });
        confetti(t - 7.9, { n: 80, w: 8, d: 4, h: 5.5, spread: 1.5 });
        for (let i = 0; i < 20; i++) {
            const a = i / 20 * TAU, q = u / 1.4;
            if (q < 1) puff([cos(a) * (.6 + q * 2.6), .45 + q * .3, sin(a) * (.6 + q * 2)], .3 + q * .7, [.8, .72, .55], .6 * (1 - q), PUFF.smoke, a, i);
        }
        light([0, 3.4, 2.4], [2.6, 2.1, 1.3], 6);
        const W = { ...DAWN, sunC: V.mix(DAWN.sunC, [1.5, 1.35, 1.4], stormy), sky: { ...DAWN.sky, top: V.mix(DAWN.sky.top, lin(0x1b2440), stormy), mid: V.mix(DAWN.sky.mid, lin(0x4c4f70), stormy), low: V.mix(DAWN.sky.low, lin(0xd79a63), stormy), clouds: 1 }, sh: [[0, 1.5, 0], 5] };
        return { cam: quake(fly(t, [[6.6, [-.9, .35, 4.4], [.1, 2.3, 0], .50, .10], [7.8, [.3, .6, 6.2], [0, 1.95, 0], .44, 0], [9.9, [.1, .9, 7.2], [0, 1.75, 0], .43, 0]]), t, .06 * fade(t, 6.62, .5) + .04 * land), world: W, focus: [6, .4], post: { flash: .30 * fade(t, 6.6, .22), bloom: .22 } };
    },
    ink(e, t) {
        e.title("КОРОЛЬ СЛОВ!", .5, .89, t - 8.05, 10.5, { from: 8.05, rot: -.03, cols: ["#fffbe0", "#ffd83d", "#e08a12"], side: "#5a2a08" });
    }
};

/* ================= Гол ================= */
const NIGHTGAME = { ...NIGHT, sun: [-.45, .75, -.5], sunC: [1.9, 1.95, 2.1], up: [.24, .28, .38], dn: [.10, .16, .06], rimA: [.7, .7, .8], rimB: [.3, .4, .7], fog: [.04, .06, .11, .010], sky: { ...NIGHT.sky, top: lin(0x070b1e), mid: lin(0x14204a), low: lin(0x2c3a70) }, sh: [[0, 1, 0], 5], expo: 1.0 };
const LINE = 8, KICK = 4.35, CATCH = 5.75, GW = 3.0, GH = 2.35;
// Ворота: сетка прогибается там, где в неё влетели. hit — [x, y, глубина]
function goal(t, hit) {
    const post = (a, b) => rod(a, b, .06, [.9, .9, .88], 0, MAT.gloss), D = 1.5;
    post([-GW, 0, LINE], [-GW, GH, LINE]);
    post([GW, 0, LINE], [GW, GH, LINE]);
    post([-GW, GH, LINE], [GW, GH, LINE]);
    const P = (x, y) => {
        const b = hit ? hit[2] * Math.exp(-((x - hit[0]) ** 2 * .7 + (y - hit[1]) ** 2 * .9)) : 0;
        return [x, y, LINE + lerp(D, D * .55, y / GH) + b + sin(t * 3 + x) * .02];
    };
    const thin = (a, b) => rod(a, b, .011, [.85, .87, .9], 0, MAT.cloth);
    for (let i = 0; i <= 18; i++) {
        const x = -GW + i / 18 * GW * 2;
        for (let j = 0; j < 7; j++) thin(P(x, j / 7 * GH), P(x, (j + 1) / 7 * GH));
        thin([x, GH, LINE], P(x, GH));
    }
    for (let j = 0; j <= 7; j++) for (let i = 0; i < 12; i++) thin(P(-GW + i / 6 * GW, j / 7 * GH), P(-GW + (i + 1) / 6 * GW, j / 7 * GH));
    for (const s of [1, -1]) for (let j = 0; j <= 7; j++) thin([s * GW, j / 7 * GH, LINE], P(s * GW, j / 7 * GH));
}
function pitch() {
    const w = (x, z, a, b) => put("slab", box(x, .008, z, a, .012, b), [.86, .88, .84], MAT.matte);
    w(0, LINE, 24, .10);
    w(0, -3.2, 13, .10);
    for (const s of [1, -1]) {
        w(s * 6.5, (LINE - 3.2) / 2, .10, LINE + 3.2);
        w(s * 4.4, LINE - 2, .10, 4);
    }
    w(0, LINE - 4, 8.8, .10);
    put("tube", box(0, .008, 1.15, .13, .012, .13), [.86, .88, .84], MAT.matte);
}
export const football = {
    name: "Пенальти", T: 9.7, cuts: [2.2, 3.55, 4.95, 6.7],
    signs(g, k) {
        g.fillStyle = "#081026";
        g.fillRect(0, 0, 1024, 256);
        text(g, "ВЫ  1 : 0  " + (k.rival || "БОТ"), 512, 132, 120, "#ffe27a", { fit: 960 });
        g.fillStyle = "#c5202a";
        g.fillRect(0, 256, 1024, 128);
        text(g, (k.word + "  ★  ").repeat(3), 512, 324, 84, "#fff", { fit: 1000 });
    },
    cues: [
        [.05, s => s.crowd(4)], [.4, s => s.stomp()], [.9, s => s.stomp()], [1.5, s => s.grunt()], [2.3, s => s.boing()], [2.8, s => s.boing()], [3.3, s => s.boing()], [3.45, s => s.whistleUp(.25)], [3.6, s => { s.stomp(); s.hype(.9); }], [KICK - .15, s => s.whoosh()], [KICK, s => { s.boom(1); s.fire(1.6); s.slow(.7); }],
        [5.1, s => s.scream()], [CATCH, s => { s.punch(); s.boing(); }], [5.95, s => s.crash()], [6.7, s => { s.fanfare(); s.cheer(3); }], [7.2, s => s.firework()], [8.0, s => s.firework()], [8.7, s => s.firework()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...NIGHTGAME };
        stadium(t);
        pitch();
        for (const s of [1, -1]) sign(mul(trs(s * 13, .75, 3, 0, -s * PI / 2), box(0, 0, 0, 16, 1.4, 1)), [0, 256, 1024, 128], .3);
        sign(mul(trs(0, .75, -12), box(0, 0, 0, 15, 1.4, 1)), [0, 256, 1024, 128], .3);
        const ball = (p, a = 0) => put("football", trs(...p, a, .5, 0, .30), ONE);
        if (t < 2.2) {
            /* Рекс роет лапой газон */
            goal(t);
            ball([0, .30, 1.15]);
            const dig = t > .3 && t < 1.4 ? max(0, sin((t - .3) * 11.4)) : 0, roar = seg(t, 1.45, 1.6);
            rex(trs(0, 0, -2.2), mix({ t, y: -.12, lean: .26, neck: [0, .02], head: [0, .10, 0], angry: 1, jaw: .12, open: .55, look: [0, -.1], fr: [0, dig * .10, -.10 - dig * .34, dig * .3], fl: [.08, 0, .2, 0], tail: [sin(t * 5) * .5, .3], hl: [.05, -.08, .22], hr: [.05, -.08, .22] }, { ...R.roar(t, .7), lean: .16, head: [0, -.05, 0] }, roar), { shades: 0, chain: 1 });
            for (let i = 0; i < 22; i++) {
                const born = .55 * down(i / 11) + .42, q = t - born - hash(i) * .2;
                if (q > 0 && q < 1.2) {
                    const p = toss([-.3, .05, -2.4], [(hash(i * 3) - .5) * 1.4, 1.6 + hash(i * 5) * 1.6, -1.6 - hash(i * 7) * 1.5], q, { floor: .02 });
                    put("ball", trs(...p, 0, 0, 0, .045 + hash(i * 9) * .03), i % 2 ? [.10, .22, .05] : [.16, .09, .05], MAT.grass);
                }
            }
            if (roar) for (const s of [1, -1]) plume(t, [s * .10, 1.78, -.72], { n: 6, life: .4, v: [s * .8, .3, 1.8], size: .22, spread: .1, c: [.75, .78, .85], a: .5, seed: s + 3 });
            return { cam: fly(t, [[0, [.75, .22, 3.6], [0, .85, -1], .44, .05], [1.4, [.35, .24, 2.9], [0, 1.1, -1.4], .42, 0], [2.2, [.1, .30, 2.7], [0, 1.3, -1.6], .40, -.02]]), world: { ...W, sun: [-.5, .65, .6], sh: [[0, 1, -1.2], 4] }, focus: [4, .7] };
        }
        const keeper = (root, p) => man(root, p, { shirt: C.yellow, glove: C.red, pants: C.black, hat: head => { head("tube", box(0, .47, 0, .275, .08, .275), C.red, MAT.cloth); head("lid", box(0, .54, 0, .275, .17, .275), C.red, MAT.cloth); head("box", box(0, .49, .34, .34, .03, .24), C.red, MAT.cloth); } });
        if (t < 3.55) {
            /* Вратарь дразнится */
            goal(t);
            const h = abs(sin(t * 6.2)), lol = ease(t, 2.95, 3.1);
            keeper(trs(sin(t * 3.1) * 1.0, 0, LINE - .3, 0, PI + sin(t * 3.1) * -.3, 0, 1.25), mix({ t, y: h * .16, fl: [.10, h * .16, 0, .2], fr: [.10, h * .16, 0, .2], hl: [.34, .16 + sin(t * 12) * .06, .06], hr: [.34, .16 - sin(t * 12) * .06, .06], smile: 1, mouth: .3, flap: sin(t * 12) * .6, angry: .6, lean: .12 }, { ...manMoves.point(t), y: 0 }, lol));
            ball([0, .30, 1.15]);
            return { cam: fly(t, [[2.2, [1.4, .55, 3.2], [0, 1.15, LINE], .40, .06], [3.55, [.35, .85, 4.7], [0, 1.25, LINE], .33, 0]]), world: { ...W, sh: [[0, 1, LINE - .4], 4] }, focus: [4.4, .5] };
        }
        if (t < 4.95) {
            /* Разбег и удар хвостом с разворота */
            const run = seg(t, 3.55, 4.05), spin = smooth(seg(t, 4.0, KICK + .12)), f = t - KICK, slow = f > 0 ? f * .55 : f;
            goal(t);
            const p = mix({ ...R.run(t * 14), t, jaw: .35, angry: 1 }, { t, y: -.06, fly: 0, lean: .12, side: -.10, tail: [lerp(-1.3, 1.5, spin), .06], neck: [lerp(.5, -.4, spin), -.05], jaw: .7, angry: 1, wag: .03, hl: [.14, .06, .14], hr: [.14, .06, .14] }, ease(t, 3.98, 4.1));
            rex(trs(lerp(0, .15, spin), 0, lerp(-4.6, -.35, run) + spin * .35, 0, -spin * (PI + .35)), p, { shades: 0, chain: 1 });
            const z = 1.15 + max(0, slow) * 7.5, P = [0, .30 + max(0, slow) * 1.6, z];
            ball(P, t * 12 * (f > 0));
            if (f > 0) {
                comet(t, P, [0, -.2, -1], 1.6);
                blast(f * .9, [0, .35, 1.0], .8, { seed: 4, n: 18, sparks: 46 });
                for (let i = 0; i < 26; i++) {
                    const q = toss([0, .1, 1], [(hash(i) - .5) * 4, 1.5 + hash(i * 3) * 3, (hash(i * 5) - .3) * 4], f, { floor: .02 });
                    put("ball", trs(...q, 0, 0, 0, .04 + hash(i * 7) * .04), i % 2 ? [.10, .22, .05] : [.16, .09, .05], MAT.grass);
                }
            }
            return { cam: quake(fly(t, [[3.55, [3.2, .5, 3.1], [0, 1.0, -2.6], .46, .06], [4.3, [2.9, .45, 2.4], [0, .85, .4], .46, 0], [4.95, [3.0, .7, 2.8], [0, 1.0, 2.6], .50, -.08]]), t, .12 * fade(t, KICK, .5)), world: { ...W, sun: [.5, .65, .4], sh: [[0, 1, .4], 4.6] }, focus: [3.4, .4], post: { flash: .22 * fade(t, KICK + .01, .2), ring: [.5, .55, f * 1.3, f > 0 ? max(0, 1 - f * 1.7) : 0], ca: 1.6 } };
        }
        if (t < 6.7) {
            /* Мяч уносит вратаря в сетку */
            const u = seg(t, 4.95, CATCH), f = t - CATCH, z = f < 0 ? lerp(3.4, LINE - .75, u) : LINE - .75 + 3.1 * (1 - Math.exp(-f * 5)) - .5 * smooth(seg(f, .35, .8)), y = lerp(1.25, 1.05, u) - (f > .6 ? inQ(seg(f, .6, .95)) * .45 : 0);
            const deep = max(0, z - (LINE + .55));
            goal(t, [0, 1.1, deep * 1.05]);
            ball([0, y, z], t * (f < 0 ? 16 : 16 * Math.exp(-f * 3)));
            if (f < .5) comet(t, [0, y, z], [0, 0, -1], 1.3 * (1 - seg(f, .1, .5)));
            const fold = seg(f, 0, .10), K0 = 1.25;
            keeper(trs(0, f < 0 ? 0 : y - .92, z + .42 + (f < 0 ? LINE - .3 - z - .42 : 0), 0, PI, 0, K0), f < 0 ? { t, y: -.03, hl: [.10, .30 + sin(t * 40) * .02, .10], hr: [.10, .30 - sin(t * 40) * .02, .10], mouth: lerp(.1, 1, u), fear: 1, blink: 0, brow: 1, flap: sin(t * 40) * .3, head: [sin(t * 30) * .03, 0, 0] } : { t, lean: .75 * fold, fl: [.02, .35, .62, -.9], fr: [.10, .30, .55, -.9], hl: [.06, .04, .46], hr: [.06, .04, .46], mouth: f < .8 ? 1 : .3, fear: 1, blink: f > .95 ? .5 : 0, flap: .9 * Math.exp(-f * 2), head: [0, -.5 * fold, sin(t * 20) * .05], look: [sin(f * 9) * .2 * seg(f, .8, 1), 0] });
            if (f > 0) sparks(f, [0, y, LINE - .6], 3, { n: 30, seed: 9, size: .06 });
            return { cam: quake(fly(t, [[4.95, [1.0, 1.35, 1.6], [0, 1.2, LINE], .42, .10], [CATCH, [2.1, .9, 5.1], [0, 1.1, LINE - .4], .46, .03], [6.7, [2.5, 1.0, 5.4], [0, 1.0, LINE + .9], .46, -.03]]), t, .10 * fade(t, CATCH, .5)), world: { ...W, sun: [.45, .7, -.55], sh: [[0, 1, LINE], 4] }, focus: [3.8, .4], post: { zoom: .08 * (1 - seg(f, 0, .3)), flash: .15 * fade(t, CATCH + .01, .15), ca: 1.5 } };
        }
        /* На пузе к болельщикам */
        const u = t - 6.7, slide = outC(seg(u, 0, 1.5)), z = lerp(-7, .2, slide), up = ease(t, 8.05, 8.4);
        const B = rex(trs(0, 0, z), mix({ t, y: -.62, lean: 1.05, fl: [.30, .10, -.75, .8], fr: [.30, .10, -.75, .8], neck: [sin(t * 5) * .10, -.38], head: [0, -.62, sin(t * 7) * .12], jaw: .9, tongue: .9, hl: [.24, .05 + sin(t * 20) * .05, .10], hr: [.24, .05 - sin(t * 20) * .05, .10], tail: [sin(t * 6) * .5, .5] }, R.joy(t), up), { shades: 1, chain: 1 });
        if (slide < .97) for (let i = 0; i < 36; i++) {
            const q = (t * 2.2 + hash(i)) % 1, s = i % 2 ? 1 : -1, p = [s * (.35 + q * 1.3), .08 + sin(q * PI) * .5, z + .5 - q * 1.2];
            put("ball", trs(...p, 0, 0, 0, .04 * (1 - q * .5)), i % 3 ? [.12, .28, .06] : [.16, .09, .05], MAT.grass);
            puff(p, .2 + q * .3, [.5, .6, .45], .25 * (1 - q), PUFF.smoke, i, i);
        }
        for (const s of [1, -1]) put("slab", box(s * .28, .006, (z - 7) / 2, .22, .014, z + 7), [.13, .10, .045], MAT.sand);
        flank(k.word, t, { z: 1.0, gap: 1.5 + (1 - slide) * .8, k: .74, move: slide < .8 ? (q, i) => ({ ...tileMoves.run(q * 15, i), hl: [.2, .55, .1], hr: [.2, .55, .1] }) : tileMoves.cheer });
        for (const [x, d] of [[-5, .5], [5, 1.3], [-3, 2.0], [4, 2.5]]) firework(u - d, [x, 7.5 + hash(d) * 2, -13], 3, [[1, .5, .2], [.3, .7, 1], [1, .3, .6], [.6, 1, .4]][down(d * 1.9) % 4], d * 9);
        sign(mul(trs(0, 5.4, -14), box(0, 0, 0, 10.5, 2.6, 1)), [0, 0, 1024, 256], 1.0);
        put("box", box(0, 5.4, -14.2, 11, 3.1, .3), [.04, .04, .06], MAT.gloss);
        confetti(u - .3, { n: 100, w: 10, d: 7, h: 6, spread: 1.5 });
        return { cam: quake(fly(t, [[6.7, [.9, .28, 3.6], [0, .9, -3], .50, .08], [8.1, [.4, .45, 4.8], [0, 1.25, 0], .46, 0], [9.7, [-.2, .8, 6.2], [0, 1.65, -1], .46, 0]]), t, .02 * (1 - slide)), world: { ...W, sun: [-.45, .65, .6], sh: [[0, 1, z], 4.6] }, focus: [5, .4], post: { bloom: .2 } };
    },
    ink(e, t) {
        e.label("НЕ ЗАБЬЁШЬ!", .30, .20, t - 2.95, 4.6, { len: .55, tail: 1 });
        e.title("ГО-О-ОЛ!", .5, .89, t - 7.0, 14, { from: 7.0, rot: -.04, cols: ["#fff", "#c8ff8a", "#3fae3c"], side: "#0e3d12" });
    }
};
// Огненный хвост: d — куда он тянется
function comet(t, P, d, k = 1) {
    if (k <= 0) return;
    for (let i = 0; i < 30; i++) {
        const q = (i / 30 + t * 3) % 1, h = hash(i * 3.7), w = .30 * (.3 + q);
        puff(P.map((v, a) => v + d[a] * q * 2.4 * k + (hash(h * 31 + a) - .5) * w), .40 * k * (1.1 - q * .5), [.22, .15, .13], .7 * (1 - q), PUFF.smoke, h * 6, h * 9, 1.1 - q);
    }
    puff(P, 1.9 * k, [1, .45, .10], .45, PUFF.glow);
    light(add3(P, [0, .6, .2]), [5.5, 2.3, .6].map(v => v * k), 5);
}

/* ================= Суперрекс ================= */
const METRO = { ...NIGHT, sun: [-.45, .6, .6], sunC: [1.15, 1.25, 1.7], up: [.16, .20, .38], dn: [.16, .11, .14], rimA: [1.1, .45, .20], rimB: [.12, .40, 1.0], fog: [.06, .07, .16, .012], sky: { ...NIGHT.sky, top: lin(0x060a20), mid: lin(0x18265c), low: lin(0x5a4a86), stars: 1 }, expo: 1.05, sh: [[0, 1, 0], 4.6] };
// Плащ: лента из точки p вдоль d, волны бегут к краю. s — вбок
function cape(p, d, s, t, o = {}) {
    const N = 20, len = o.len || 1.9, dl = len / N, up = V.norm(V.cross(s, d));
    let q = p;
    for (let i = 0; i < N; i++) {
        const u = i / N, a = (o.wave ?? .55) * sin(t * (o.speed || 13) - i * .55) * (.25 + u) + (o.curl || 0) * u, y = d.map((v, j) => v * cos(a) + up[j] * sin(a)), z = V.cross(s, y), w = lerp(.50, 1.35, u ** .7) * (o.wide || 1), c = q.map((v, j) => v + y[j] * dl / 2);
        const m = new Float32Array([s[0] * w, s[1] * w, s[2] * w, 0, y[0] * dl * 1.12, y[1] * dl * 1.12, y[2] * dl * 1.12, 0, z[0] * .028, z[1] * .028, z[2] * .028, 0, ...c, 1]);
        put("slab", m, i > N - 3 ? C.gold : C.red, MAT.cloth);
        q = q.map((v, j) => v + y[j] * dl);
    }
}
const suit = (B, t, o) => {          // плащ на плечах и пояс
    const p = at(B.chest, [0, .34, -.20]), s = V.norm(dir(B.chest, [1, 0, 0]));
    cape(p, V.norm(o.d || dir(B.chest, [0, -1, -.35])), s, t, o);
    for (const q of [1, -1]) put("ball", mul(B.chest, trs(q * .20, .36, .02, 0, 0, 0, .085)), C.gold, MAT.metal);
};
// Улица небоскрёбов вдоль z; shift — сколько пролетели
function avenue(t, shift = 0, o = {}) {
    const step = 9, off = shift % step, base = down(shift / step);
    for (let i = -2; i < 13; i++) for (const s of [1, -1]) {
        const id = (i + base) * 2 + (s > 0 ? 1 : 0), h = 26 + hash(id * 3) * 22, z = 8 - i * step + off, w = 8 + hash(id) * 2;
        put("slab", box(s * (11 + hash(id * 5) * 2.5), h / 2 - 24, z, w, h, step - 1.4), [.13, .12, .19], MAT.city, [abs(id) % 17, .50, 1.7, 1]);
        neon(box(s * (11 + hash(id * 5) * 2.5 - w / 2 - .06), h * .62 - 24 + hash(id * 7) * 6, z, .10, 5, .5), [[1, .15, .5], [.1, .7, 1], [1, .6, .1], [.4, 1, .5]][abs(id) % 4], 2.6);
        if (hash(id * 9) > .5) put("ball", trs(s * 11, h - 23.6, z, 0, 0, 0, .22), [1, .05, .03], MAT.glow, [5, 0, 0, 0]);
    }
    if (o.road) {
        put("plane", box(0, -24, -40, 200, 1, 200), [.5, .5, .55], MAT.road, [shift, 5, .5, 0]);
    }
}
const FLY = { fly: 1, fl: [.02, .02, -.85, 1.3], fr: [.02, .06, -.95, 1.3], neck: [0, -.55], head: [0, -.70, 0], jaw: .14, angry: .9, open: .5, tail: [0, -.15], wag: .10, hl: [-.02, .10, .31], hr: [.02, -.12, .28], palm: [0, -1, 0] };
export const hero = {
    name: "Суперрекс", T: 9.9, cuts: [2.4, 4.4, 6.75],
    signs(g) {
        g.fillStyle = "#f7e9a8";
        g.beginPath();
        g.ellipse(256, 256, 250, 190, 0, 0, TAU);
        g.fill();
        text(g, "Р", 256, 272, 330, "#1a1430");
    },
    cues: [
        [.05, s => s.wind(2.4)], [.5, s => s.screamCrowd(1.4)], [1.1, s => s.hm()], [1.6, s => s.cool(1)], [2.1, s => s.whoosh()], [2.4, s => { s.epic(3); s.whoosh(); }], [3.2, s => s.whoosh()], [4.0, s => s.whoosh()], [4.45, s => s.scream()],
        [5.0, s => s.pop()], [5.25, s => s.pop()], [5.5, s => s.pop()], [5.75, s => s.pop()], [6.0, s => s.pop()], [6.2, s => s.yeehaw()], [7.05, s => { s.boom(1.2); s.crumble(1); }], [7.9, s => s.fanfare()], [8.1, s => s.cheer(2)]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 2.4) {
            /* На крыше. В небе горит вызов */
            avenue(t, 0);
            put("box", box(0, -.9, -.6, 5.4, 1.8, 4.2), [.30, .28, .34], MAT.wall, [3, 0, 0, 0]);
            put("box", box(0, .05, 1.42, 5.6, .22, .30), [.42, .40, .46], MAT.wall, [3, 0, 0, 0]);
            const on = seg(t, .35, .5) * (.88 + .12 * sin(t * 40));
            sign(mul(trs(-2.6, 7.6, -15, .1, .15, 0), box(0, 0, 0, 4.6, 4.6, 1)), [0, 0, 512, 512], .9 * on);
            beam([4.6, -8, -10], [-2.4, 7.4, -15.3], .4, 1.9, [.42 * on, .38 * on, .22 * on], .25);
            const turn = ease(t, 1.0, 1.3), go = seg(t, 2.05, 2.4);
            const B = rex(trs(0, go * go * 3.4, 0, 0, lerp(2.5, .22, turn)), { t, y: -.04 - .18 * seg(t, 1.85, 2.05) * (1 - go), fly: go > 0 ? 1 : 0, neck: [lerp(.35, 0, turn), -.10], head: [lerp(.4, 0, turn), -.06, 0], jaw: .08, angry: .9, tail: [0, .2], hl: [.12, -.04, .10], hr: [.12, -.04, .10], fl: [.08, 0, .1, go * .8], fr: [.08, 0, -.06, go * .8], blink: 0 }, { shades: ease(t, 1.5, 1.75), chain: 1 });
            suit(B, t, { d: [lerp(-.2, .75, turn), -.42, -.62], len: 2.0, speed: 9, wave: .42 });
            light([1.8, 2.6, 3], [1.9, 1.5, 1.3], 6);
            return { cam: fly(t, [[0, [-2.2, -.1, 5.4], [-.2, 2.5, -1.5], .50, .06], [1.3, [-.7, .15, 4.6], [0, 1.85, 0], .42, 0], [1.95, [-.4, .3, 3.8], [0, 1.95, 0], .36, 0], [2.4, [-.4, .1, 4.4], [0, 3.6, 0], .46, -.06]]), world: { ...METRO, sh: [[0, 1.2, 0], 4] }, focus: [4.6, .35], post: { bloom: .2 } };
        }
        if (t < 4.4) {
            /* Летит между домами */
            const s = (t - 2.4) * 42, x = sin(t * 2.4) * 1.1, bank = cos(t * 2.4) * -.45;
            avenue(t, -s + 900, { road: 1 });
            const root = mul(trs(x, sin(t * 3) * .4, 0, 1.18, 0, 0), trs(0, 0, 0, 0, bank * .3, 0)), B = rex(mul(trs(0, 0, 0, 0, 0, bank), mul(root, trs(0, -1.2, 0))), { t, ...FLY, look: [0, 0], jaw: .25 + .1 * sin(t * 9), tongue: .7 }, { shades: 1, chain: 1 });
            suit(B, t, { d: [0, .24, -1], len: 2.7, speed: 19, wave: .42, wide: 1.15 });
            for (let i = 0; i < 46; i++) {
                const b = (hash(i) + t * 2.0) % 1, a = hash(i * 7) * TAU, r = 2.2 + hash(i * 3) * 5;
                puff([cos(a) * r, sin(a) * r, 7 - (1 - b) * 26], .42, [.7, .85, 1.1], .30, PUFF.spark, a - PI / 2, 0, .05);
            }
            light([1, 2.4, 4], [2.6, 2.4, 2.6], 8);
            light([-3, -1.5, 1], [.4, 1.4, 3], 6);
            return { cam: quake(fly(t, [[2.4, [2.6, -1.1, 6.6], [x, .2, 0], .50, .14], [3.4, [-2.4, -.5, 5.4], [x, .2, 0], .46, -.10], [4.4, [-.4, 1.0, 4.4], [x, .3, .4], .46, 0]]), t, .02), world: { ...METRO, sh: [[0, .5, 0], 4.4] }, focus: [5, .3], post: { zoom: .10, ca: 1.7, bloom: .2 } };
        }
        if (t < 6.75) {
            /* Ловит падающие буквы спиной: слово собирается от хвоста к голове */
            const u = t - 4.4, s = u * 15;
            for (let i = 0; i < 12; i++) {          // дома проплывают мимо
                const id = i + down(s / 7), h = 30 + hash(id * 3) * 16;
                put("slab", box(-30 + i * 7 - s % 7 + 3, h / 2 - 26, -13 - hash(id) * 3, 6.2, h, 6), [.13, .12, .19], MAT.city, [id % 17, .50, 1.6, 1]);
                neon(box(-30 + i * 7 - s % 7 + 3, h - 27 - hash(id * 7) * 9, -9.8, 3.4, .5, .1), [[1, .15, .5], [.1, .7, 1], [1, .6, .1]][id % 3], 2.2);
            }
            const y0 = sin(t * 2.6) * .18, B = rex(mul(trs(-.2, y0, 0, 0, PI / 2), mul(trs(0, 0, 0, 1.22, 0, 0), trs(0, -1.25, 0))), { t, ...FLY, neck: [-.12, -.55], head: [-.22, -.62, 0], jaw: .3, tongue: .5, look: [-.1, .1] }, { shades: 1, chain: 1, spike: null });
            suit(B, t, { d: [-1, -.40, 0], len: 1.5, speed: 17, wave: .30, wide: .7 });
            const step = min(.62, 3.1 / n), k0 = min(.56, step / 1.12);
            L.forEach((ch, i) => {
                const hit = 5.0 + i * (1.15 / n), f = t - hit, x = -1.55 + (i + .5) * step - .15, y = y0 + .60 + .30 * smooth(seg(i / n, 0, 1)) * .4, b = f > 0 ? Math.exp(-f * 7) * abs(sin(f * 16)) * .22 : 0;
                const fall = f < 0 ? -f * 6.5 : 0;
                tile(trs(x + fall * .25, y + fall + b, 0, 0, .12, f < 0 ? sin(t * 5 + i) * .5 : 0), ch, f < 0 ? tileMoves.fly(t, i) : { ...tileMoves.cheer(t, i), y: 0, fl: [.05, .02, .16, 0], fr: [.05, .02, .16, 0], squash: b * 1.2 }, { k: k0, seed: i });
            });
            for (let i = 0; i < 40; i++) {
                const b = (hash(i) + t * 1.7) % 1;
                puff([9 - b * 18, (hash(i * 3) - .5) * 7, 2 - hash(i * 5) * 6], .36, [.7, .85, 1.1], .28, PUFF.spark, 0, 0, .05);
            }
            light([.6, 2.4, 3], [2.7, 2.5, 2.5], 7);
            light([1, -2.2, 2], [2.2, .7, 1.2], 6);
            return { cam: quake(fly(t, [[4.4, [1.1, 1.7, 6.6], [0, 1.6, 0], .46, .06], [5.4, [.4, .9, 5.6], [0, .75, 0], .42, 0], [6.75, [-.5, .7, 5.2], [0, .55, 0], .40, -.04]]), t, .015), world: { ...METRO, sh: [[0, .6, 0], 4.2] }, focus: [5.4, .5], post: { bloom: .2, ca: 1.2 } };
        }
        /* Приземление на кулачок */
        const hit = 7.05, f = t - hit, y = f < 0 ? -f * 26 : 0, rise = ease(t, 7.95, 8.4), sh = fade(t, hit, .8);
        put("plane", box(0, 0, -8, 70, 1, 60), [.9, .9, 1], MAT.road, [0, 5.5, .5, 0]);
        for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
            const h = 9 + hash(i * 3 + s) * 12;
            put("slab", box(s * (7.6 + hash(i) * 1.5), h / 2, 2 - i * 5.4, 5, h, 4.8), [.13, .12, .19], MAT.city, [i + 4 * s + 4, .5, 1.6, 1]);
            neon(box(s * 5.6, 2.6 + hash(i * 5 + s), 2 - i * 5.4, .1, 1.2, 2.2), [[1, .15, .5], [.1, .7, 1], [1, .6, .1]][(i + (s > 0 ? 1 : 0)) % 3], 2.8);
        }
        put("slab", box(0, 9, -48, 14, 18, 4), [.13, .12, .19], MAT.city, [3, .5, 1.6, 1]);
        const crouch = { t, y: -.34, lean: .62, bend: .18, neck: [0, .20], head: [0, .30 - .55 * ease(t, 7.6, 7.85), 0], jaw: .05, angry: 1, open: .5, fl: [.14, 0, .34, 0], fr: [.16, 0, -.34, .2], hl: [.02, -.26, .16], hr: [.30, .10, -.06], tail: [.5, .55], wag: .03 };
        const B = rex(trs(0, y, 0), mix(f < 0 ? { ...crouch, fly: 1 } : crouch, { ...R.stand(t), hl: [.12, -.04, .10], hr: [.12, -.04, .10], neck: [0, -.10], head: [0, -.08, 0], angry: .8, jaw: .10, tail: [.4, .3] }, rise), { shades: 1, chain: 1 });
        suit(B, t, { d: f < .25 ? [.1, 1, -.35] : V.mix([.1, 1, -.35], [.45, -.55, -.75], ease(t, hit + .2, hit + .8)), len: 1.9, speed: 8, wave: .30 });
        if (f > 0) {
            for (let i = 0; i < 13; i++) {          // трещины в асфальте
                const a = i / 13 * TAU + hash(i) * .3, r = (1.1 + hash(i * 3) * 1.5) * outC(f * 6);
                put("slab", box(cos(a) * r / 2, .006, sin(a) * r / 2, r, .012, .07, 0, -a, 0), [.015, .015, .02], MAT.matte);
                const q = toss([cos(a) * .7, .1, sin(a) * .7], [cos(a) * 2.6, 2.4 + hash(i * 5) * 3, sin(a) * 2.6], f, { floor: .06, e: .3 });
                put("box", box(...q, .20, .13, .17, f * 6 * (q[1] > .07), i, 0), [.20, .20, .23], MAT.wall, [3, 0, 0, 0]);
            }
            for (let i = 0; i < 34; i++) {
                const a = i / 34 * TAU, d = .5 + outC(f / 1.2) * 4.2, q = f / 1.2;
                if (q < 1) puff([cos(a) * d, .22 + q * .5, sin(a) * d], .40 + q * .9, [.46, .44, .52], .38 * (1 - q) ** 1.6, PUFF.smoke, a, i);
            }
            sparks(f, [0, .2, .2], 4, { n: 40, seed: 5, size: .06 });
        }
        if (t > 7.5) flank(k.word, t, { z: 1.5, gap: 1.6, k: .74, root: trs(0, toss([0, 3.4, 0], [0, 0, 0], t - 7.5, { e: .25 })[1], 0) });
        confetti(t - 8.2, { n: 80, w: 9, d: 5, h: 6, spread: 1.5 });
        light([0, 3.2, 3], [2.9, 2.6, 2.5], 7);
        return { cam: quake(fly(t, [[6.75, [.9, .32, 4.6], [0, 1.2, 0], .48, .08], [7.7, [.5, .45, 5.0], [0, 1.15, 0], .42, 0], [9.9, [0, .8, 6.9], [0, 1.5, 0], .42, 0]]), t, .16 * sh), world: { ...METRO, sh: [[0, 1, 0], 4.8] }, focus: [5.2, .4], post: { flash: .20 * fade(t, hit + .01, .2), ring: [.5, .66, f * 1.2, f > 0 ? max(0, 1 - f * 1.5) : 0], bloom: .2 } };
    },
    ink(e, t) {
        e.title("СУПЕРРЕКС!", .5, .89, t - 8.0, 11.5, { from: 8.0, rot: -.03, cols: ["#fff", "#ffe14d", "#ff3b3b"], side: "#1a2a7a" });
    }
};
