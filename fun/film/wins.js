/* Победные мультики: концерт, ограбление, космос, сапёр */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import { flank } from "./alley.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, live, own, HALL, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

/* Места плиток возле Рекса: на широком экране по бокам, на телефоне рядом впереди — иначе длинное слово не влезет.
   s — сторона, j — который от героя, x, z — сдвиг, k — размер */
function beside(i, n, o = {}) {
    const half = down(n / 2), s = i < half ? -1 : 1, j = i < half ? half - 1 - i : i - half;
    if (K.view.w < .8) return { s, j, front: 1, x: (i - (n - 1) / 2) * min(.58, 3.1 / n), z: o.front ?? 1.7, k: min(.46, 2.6 / n) };
    return { s, j, front: 0, x: s * ((o.gap ?? 1.35) + j * (o.step ?? .92) * min(1, 2 / (Math.ceil(n / 2) - 1))), z: -j * (o.back ?? .25), k: o.k ?? .74 };
}
// Зритель: плитка с поднятыми лапами, без лишних деталей
export function fan(root, ch, t, s, col) {
    const h = abs(sin(t * 6.9 + s)) * .22, m = mul(root, trs(0, h + .40, 0, 0, 0, sin(t * 3.45 + s) * .10, .72)), add = (n, q, c, mat, x) => put(n, mul(m, q), c, mat, x);
    add("tile", trs(0, 0, 0), col);
    if (ch) for (const f of [1, -1]) add("@" + ch, box(0, -.02, .41 * f, .52, .52, .55, 0, f > 0 ? 0 : PI), C.white);
    for (const q of [1, -1]) {
        add("ball", trs(q * .185, .555, .20, 0, 0, 0, .165), [.06, .06, .08], MAT.eye, [0, .12, .5, 0]);
        const a = [q * .48, .05, 0], b = [q * .74 + sin(t * 6.9 + s + q) * .08, .86 + cos(t * 5 + s) * .06, .06];
        add("limb", limb(a, b, .045), C.ink, MAT.cloth);
        add("glove", mul(trs(...b), box(0, 0, 0, q * 1.1, 1.1, 1.1)), C.white);
    }
}

/* ================= Рок-концерт ================= */
function guitarOn(B, o = {}) {
    // bite: гитара застряла в зубах и ездит вместе с челюстью
    const b = o.bite || 0, A = mul(B.chest, trs(.06, -.42 + (o.y || 0), .60 + (o.z || 0), -.10, .10, .38 + (o.roll || 0), 1.05)), G = b ? A.map((v, i) => lerp(v, mul(B.jaw, trs(-.42, .07, .70, .10, 0, .10, 1.0))[i], b)) : A;
    put("guitar", G);
    if (b > .5) return G;
    const strap = (a, c) => put("limb", limb(at(G, a), at(B.chest, c), .022), C.black, MAT.leather);
    strap([-.62, .36, 0], [-.30, .22, .10]);
    strap([.10, .08, 0], [.32, .16, .16]);
    return G;
}
function gig(t, k, o = {}) {
    floor("plane", box(0, 0, -1.6, 15, 1, 9), [.10, .09, .13], MAT.lane);
    put("box", box(0, -.72, -1.6, 15.2, 1.4, 9.1), [.05, .04, .08], MAT.matte);
    neon(box(0, -.12, 2.93, 15, .05, .05), [1, .08, .4], 3);
    put("plane", box(0, -1.45, 9, 60, 1, 24), [.05, .04, .07], MAT.matte);
    // Экран во всю стену
    put("hull", box(0, 3.1, -5.9, 12.6, 5.8, .2), [.02, .02, .03], MAT.matte);
    put("card", box(0, 3.1, -5.78, 12.2, 5.5, 1), C.white, MAT.led, [160, 72, o.led || 3.2, 0]);
    for (const s of [1, -1]) {
        for (let i = 0; i < 4; i++) put("speaker", box(s * 7.4, i * 1.42, -1.6, 1.35, 1.18, 1.2, 0, -s * .28, 0));
        for (let i = 0; i < 2; i++) put("speaker", box(s * 6.0, i * 1.2, -2.3, 1.1, 1, 1, 0, -s * .2, 0));
        put("truss", box(s * 6.7, -.2, 1.6, 1.1, 6.6, 1.1), C.white);
        put("truss", box(s * 6.7, 0, -5, 1.1, 6.6, 1.1), C.white);
    }
    put("truss", box(6.9, 6.2, 1.6, 1.1, 13.8, 1.1, 0, 0, PI / 2), C.white);
    put("truss", box(6.9, 6.2, -4.6, 1.1, 13.8, 1.1, 0, 0, PI / 2), C.white);
    // Прожекторы ходят в такт
    const hue = [[1, .10, .55], [.10, .75, 1], [1, .60, .10], [.55, .20, 1]];
    for (let i = 0; i < 8; i++) {
        const back = i % 2, x = -5.6 + i * 1.6, a = sin(t * 1.7 + i * 1.3) * .55, z = back ? -4.4 : 1.6, p = [x, 5.95, z], q = [x + sin(a) * 7, -.2, z + (back ? 6 : -2.4) + cos(t * 1.2 + i) * 1.2], c = hue[(i + down(t / 2.2)) % 4];
        put("tube", limb(p, V.mix(p, q, .06), .15), [.05, .05, .06], MAT.metal);
        beam(V.mix(p, q, .05), q, .10, .85, c.map(v => v * (o.beam ?? .30)), 1.0);
        put("ball", trs(...V.mix(p, q, .055), 0, 0, 0, .12), c, MAT.glow, [7, 0, 0, 0]);
    }
    put("mic", trs(1.35, 0, 1.75, 0, -.5));
}
// wait 0…1: музыканты ждут и косятся на Рекса
function band(t, k, wait = 0) {
    const L = k.chars;
    put("box", box(-3.1, .22, -3.0, 3.2, .44, 2.4), [.06, .05, .09], MAT.gloss);
    put("drums", trs(-3.1, .44, -2.6, 0, .25));
    sign(mul(trs(-3.1, .94, -2.6, 0, .25), box(0, 0, .15, .72, .72, 1)), [0, 0, 256, 256]);
    const hit = i => max(0, sin(t * 14 + i * PI)) * (1 - wait);
    tile(trs(-3.25, .44, -3.55, 0, .25), L[0], { t, y: .22, hl: [.12, .10 + hit(0) * .5, .42], hr: [.12, .10 + hit(1) * .5, .42], side: sin(t * 7) * .12 * (1 - wait), look: [wait * .25, 0], fist: 1 }, { k: .84, col: C.ok });
    // Плиток столько, сколько букв, поэтому их гитары тоже рисует игра
    own(() => L.slice(1).forEach((ch, i) => {
        const x = [2.3, 3.8, -4.9, 5.2, -1.6, 2.9][i], z = [-.6, -2.0, -.5, -.5, -1.6, -3.5][i], s = x > 0 ? -1 : 1;
        const p = tileMoves.dance(t * [1.1, .55, 1.1, 1.1, .55, 1.1][i], i), root = trs(x, 0, z, 0, -x * .06);
        const play = i % 2 ? p : { ...p, hl: [.10, -.02, .40], hr: [-.12, -.20 + sin(t * 28) * .05, .46] }, idle = { t, look: [s * .28, .10], twist: s * .35, squash: i === 1 ? abs(sin(t * 5)) * .06 : 0, hl: [.10, -.02, .40], hr: i % 2 ? [-.10, .16, .42] : [-.12, -.20, .46], blink: i === 2 && t % 1.4 < .5 ? .6 : undefined };
        const T = tile(root, ch, mix(play, idle, wait), { k: .84, col: [C.near, C.ok, C.miss][i % 3], seed: i });
        if (i % 2 === 0) put("guitar", mul(T, trs(.05, -.16, .60, 0, 0, .35, .72)), i % 4 ? [.25, .5, 1.6] : [1, 1, 1]);
    }));
}
const crowdRow = (t, k, z0, z1) => {
    for (let r = 0, z = z0; z <= z1; z += 1.15, r++) for (let i = 0; i < 13; i++) {
        const s = r * 13 + i;
        fan(trs(-6.6 + i * 1.1 + (r % 2) * .5 + hash(s) * .3, -1.45, z + hash(s * 3) * .3, 0, PI + (hash(s * 7) - .5) * .5), k.chars[s % k.chars.length], t, hash(s * 5) * 3, [C.ok, C.near, C.miss, C.blue, C.pink][down(hash(s * 11) * 5)]);
    }
};
const flames = (t, on) => {
    if (on <= 0) return;
    for (const x of [-5.2, -2.9, 2.9, 5.2]) {
        plume(t, [x, .1, -4.4], { n: 13, life: .62, v: [0, 5.2 * on, 0], size: .52 * on, spread: .3, heat: 1.15, cool: 1.0, a: .8 * on, seed: x * 7, c: [.2, .12, .1] });
        puff([x, 1.2, -4.4], 2.6, [1, .4, .1], .35 * on, PUFF.glow);
    }
};
const LAND = 7.55, STUCK = 8.15;
export const dance = {
    name: "Рок-концерт", T: 10.4, cuts: [2.9, 4.8, 6.7],
    signs(g) {
        g.fillStyle = "#f2ead6";
        g.beginPath();
        g.arc(128, 128, 126, 0, TAU);
        g.fill();
        text(g, "РЕКС", 128, 134, 84, "#b3121f", { fit: 220 });
    },
    // На экране только столбики: буквы висят перед ним, у каждого игрока свои
    live(g, t) {
        const W = 192, H = 96, b = t * 2.2, quiet = t < 2.9 || (t > STUCK + .15 && t < 9.7);
        g.fillStyle = "#07030d";
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 24; i++) {
            const h = (quiet ? .07 : .35 + .55 * abs(sin(i * 1.9 + b * PI * .5) * sin(i * .7 + b * 1.3))) * H;
            g.fillStyle = `hsl(${(i * 12 + t * 40) % 360} 95% 52%)`;
            g.fillRect(i * 8 + 1, H - h, 6, h);
        }
    },
    cues: [
        [.05, s => s.crowd(1.8)], [.35, s => s.grunt()], [1.15, s => s.creak(.6)], [1.85, s => s.crickets(.8)], [2.55, s => s.clink()], [2.9, s => { s.metal(4.6); s.cheer(2); }],
        [4.95, s => { s.fire(1.6); s.cheer(1.6); }], [6.95, s => s.whoosh()], [LAND, s => { s.boom(1.1); s.fire(.7); s.cheer(.6); }], [STUCK + .12, s => s.scratch()], [8.75, s => s.squeak(.8)], [9.0, s => s.squeak(1.1)], [9.95, s => s.cheer(.5)]
    ],
    draw(t, k) {
        const W = { ...HALL, mirror: 0, sun: [.25, .55, .85], sunC: [1.9, 1.7, 1.6], up: [.22, .16, .34], sh: [[0, 1.1, -.4], 4.6] };
        const oops = ease(t, STUCK + .1, STUCK + .3);
        gig(t, k, { beam: t < 2.9 ? .10 : .30 - oops * .18 });
        band(t, k, t < 2.9 ? 1 : oops);
        // Буквы на экране: по одной в такт, в конце всё слово
        if (t >= 2.9) {
            const n = down(t * 2.2), q = t * 2.2 - n, one = t < LAND;
            word3d(trs(0, one ? 3.15 : 3.65, -5.55), one ? k.chars[n % k.chars.length] : k.word, { size: one ? 3.7 * (1.12 - .12 * min(1, q * 4)) : 1.75, fit: 10, deep: .5, col: one ? [1, .98, .95] : [1, .74, .25], mat: MAT.glow, ex: [1.0, 0, 0, 0] });
        }
        if (t < 2.9) {
            // Тянется раз, тянется второй — лапки не достают до струн
            const one = sin(seg(t, .25, .9) * PI) ** .6, two = smooth(seg(t, 1.0, 1.25)) * (1 - smooth(seg(t, 1.75, 1.85))), r = max(one * .8, two), w = sin(t * 34) * .02 * r, idea = ease(t, 2.35, 2.5), on = smooth(seg(t, 2.45, 2.65));
            const p = mix(R.stand(t), { t, y: -.10, side: two * .16, bend: .12, neck: [0, .32], head: [0, .40, two * .22], hl: [-.12, -.32 + w, .27], hr: [-.12, -.32 - w, .27], open: .8, angry: -.4 + two, look: [0, -.28], jaw: two * .14 }, r);
            const B = rex(trs(0, 0, .6, 0, .08), mix({ ...p, open: r > .1 ? .8 : 1, blink: t > 2.12 && t < 2.22 ? 1 : 0 }, { t, y: -.04, neck: [0, .04], head: [0, .10, -.14], jaw: .24, open: .5, hl: [.10, -.06, .20], hr: [.10, -.06, .20], tail: [.4, .4] }, idea), { shades: on, chain: 1 });
            guitarOn(B, { y: -.06 });
            light([0, 3.4, 3], [2, 1.8, 1.6], 7);
            return { cam: fly(t, [[0, [.9, 1.45, 5.2], [.10, 1.32, .6], .35, .03], [1.7, [.5, 1.6, 4.7], [.10, 1.36, .6], .34, 0], [2.9, [.15, 1.80, 4.4], [.05, 1.52, .6], .33, 0]]), world: { ...W, sunC: [1.5, 1.35, 1.25] }, focus: [3.9, .7] };
        }
        // Зубами! Морда ходит вдоль струн рывками
        const beat = t * 2.2 * PI, chew = sin(t * 26), run = sin(beat * .5) * .16;
        const solo = { t, y: -.18 + abs(sin(beat)) * .10, lean: .06, bend: .24, side: sin(beat * .5) * .08, neck: [run, .46], head: [chew * .07, .46 + abs(sin(beat)) * .10, run * .8], jaw: .34 + chew * .20, hl: [.18, .10 + sin(beat) * .06, .14], hr: [.18, .10 - sin(beat) * .06, .14], tail: [sin(beat * .5) * .9, .4], wag: .15, fl: [.12, max(0, sin(beat * .5)) * .20, .08, 0], fr: [.12, 0, -.08, 0] };
        light([-3, 2.5, 2], [3.2, .3, 1.8], 6);
        light([3.5, 2.5, 1.5], [.3, 1.8, 3.2], 6);
        if (t < 4.8) {
            const G = guitarOn(rex(trs(0, 0, .8, 0, sin(t * 1.4 + 2.2) * .3), solo, { shades: 1, chain: 1 })), p = at(G, [-.05, 0, .12]);
            for (let i = 0; i < 3; i++) sparks((t * 2.4 + i / 3) % 1 * .6, p, 2.2, { n: 16, seed: down(t * 2.4 + i / 3) * 31 + i * 7, g: 5, size: .045, dir: [.2, .8, .7], spread: 1.6, c: [7, 4.4, 1.2] });
            light(add3(p, [0, .2, .4]), [5, 2.6, .7], 2.4);
            const u = seg(t, 2.9, 4.8), a = lerp(-.75, .7, smooth(u));
            return { cam: cam([sin(a) * 3.5, .75 + u * .3, .8 + cos(a) * 3.5], [0, 1.18, .85], .40, sin(t * 3.5) * .08), world: W, focus: [3.0, .9], post: { ca: 1.5, bloom: .26 } };
        }
        if (t < 6.7) {
            flames(t, seg(t, 4.95, 5.15) * (1 - seg(t, 6.2, 6.6)));
            // Мотает головой: вверх — рёв, вниз — по струнам
            const up = sin(beat) * .5 + .5, bang = { ...solo, neck: [run, lerp(.42, -.12, up)], head: [run, lerp(.40, -.02, up), run * 1.4], jaw: .25 + up * .6, tongue: up };
            crowdRow(t, k, 3.9, 6.2);
            guitarOn(rex(trs(0, 0, .8), bang, { shades: 1, chain: 1 }));
            return { cam: fly(t, [[4.8, [-2.4, .55, 7.8], [0, 1.75, -1], .42, -.05], [6.7, [1.7, .75, 6.2], [0, 1.65, -.6], .41, .04]]), world: { ...W, sunC: [1.1, 1.0, 1.0] }, focus: [7, .5], post: { bloom: .26 } };
        }
        /* Прыжок, последний аккорд — и гитара не отпускает */
        const crouch = ease(t, 6.7, 6.95), air = seg(t, 6.98, LAND), fall = air > 0 && air < 1, y = 4 * 1.25 * air * (1 - air), land = fade(t, LAND, .8), after = seg(t, LAND, LAND + .15), lift = ease(t, STUCK - .05, STUCK + .12), tug = seg(t, 8.65, 8.75) * (1 - seg(t, 9.25, 9.35));
        const jumpP = { t, fly: 1, y, fl: [.24, .22, .30, -.3], fr: [.24, .22, -.35, .7], lean: -.10, neck: [0, -.15], head: [0, -.22, 0], jaw: .9, tail: [0, .7], hl: [.20, .14, .14], hr: [.20, .14, .14] };
        const chord = { t, y: -.34, lean: .12, bend: .16, neck: [0, .36], head: [0, .34, 0], jaw: .16, fl: [.20, 0, .10, 0], fr: [.20, 0, -.10, 0], hl: [.24, .12, .02], hr: [.24, .12, .02], tail: [0, .9] };
        // Стоит с гитарой в зубах: косится влево, вправо, дёргает головой
        const eyes = t < 8.6 ? 0 : t < 9.4 ? sin((t - 8.6) * 8) * .25 : 0;
        const held = { t, y: -.05, neck: [sin((t - 8.65) * 23) * .30 * tug, .02], head: [sin((t - 8.65) * 23) * .30 * tug, .04 - .08 * seg(t, 9.4, 9.6), sin((t - 8.65) * 23 + 1) * .22 * tug], jaw: .13 + (t > 9.5 ? abs(sin((t - 9.5) * 12)) * .06 * (1 - seg(t, 10.0, 10.1)) : 0), open: 1, angry: -.9, look: [eyes, 0], blink: t > 9.40 && t < 9.5 ? 1 : 0, hl: [.02, -.16, .22], hr: [.02, -.16, .22], tail: [0, .1], wag: .04 };
        const p = t < 6.98 ? mix(solo, { ...chord, y: -.40 }, crouch) : fall ? jumpP : mix(chord, held, lift);
        guitarOn(rex(trs(0, 0, .9), p, { shades: 1 - ease(t, STUCK + .12, STUCK + .28), chain: 1 }), { bite: lift });
        flames(t, after * (1 - seg(t, 8.1, 8.3)));
        if (after) {
            for (const x of [-4, 4]) pop(t - LAND, [x, .2, 1.6], { n: 60, v: 9, seed: x });
            for (let i = 0; i < 3; i++) sparks(t - LAND - i * .05, [0, .1, .9], 5, { n: 24, seed: i * 50, size: .07 });
        }
        if (t > STUCK) light([0, 3.2, 3.6], [2.2, 2.0, 1.8].map(v => v * oops), 6);
        // Публика замирает вместе с музыкой
        crowdRow(t < STUCK + .15 ? t : t < 9.95 ? STUCK + .15 : t - 9.95 + STUCK + .15, k, 3.9, 5.2);
        return { cam: quake(fly(t, [[6.7, [0, .9, 6.9], [0, 1.75, 0], .44, 0], [LAND, [0, .9, 6.6], [0, 1.70, 0], .43, 0], [STUCK, [0, 1.1, 6.2], [0, 1.55, .3], .40, 0], [8.7, [.25, 1.62, 5.2], [0, 1.48, .9], .34, .02], [10.4, [.10, 1.66, 5.0], [0, 1.58, .9], .36, 0]]), t, .12 * land * (1 - oops)), world: { ...W, sunC: [2.2, 1.9, 1.6] }, focus: [t < STUCK ? 6 : 4.2, .6], post: { flash: .25 * fade(t, LAND + .01, .18), ring: [.5, .35, (t - LAND) * 1.3, after * max(0, 1 - (t - LAND) * 1.5)], bloom: .26 } };
    },
    ink(e, t) {
        e.title("РОК-Н-РОЛЛ!", .5, .87, t - LAND - .08, 11, { from: LAND + .08, out: 8.55, rot: -.03, cols: ["#fff", "#ff8ad0", "#ff2d6f"], side: "#6b0f3c" });
        e.label("Шпащибо!", .5, .88, t - 9.5, 6, { rot: -.02 });
    }
};

/* ================= Ограбление ================= */
const bars = (t, on) => {
    if (on) for (let i = 0; i < 9; i++) {
        const a = [-4.4, .25 + hash(i) * 3.6, -3.6 + hash(i * 3) * 6.6], b = [4.4, .25 + hash(i * 5) * 3.6, -3.6 + hash(i * 7) * 6.6];
        if (abs(a[2] + b[2]) < 1.6 && abs(a[1] + b[1]) > 1.4 && abs(a[1] + b[1]) < 6) continue;
        const near = V.mix(a, b, .61);
        if (near[2] > .3 && near[1] < 2.2) continue; // не между камерой и словом
        rod(a, b, .012, [1, .04, .03], 7);
    }
};
function room(t, k, alarm) {
    floor("plane", box(0, 0, 0, 9.4, 1, 9.4), [.16, .18, .23], MAT.ceramic, [1.4, 1, 0, 0]);
    for (const [x, z, a] of [[0, -4.7, 0], [-4.7, 0, PI / 2], [4.7, 0, PI / 2], [0, 4.9, 0]]) put("hull", box(x, 2.6, z, 9.6, 5.4, .2, 0, a, 0), [.40, .46, .58], MAT.wall, [2, 0, 0, 0]);
    put("hull", box(0, 5.3, 0, 9.6, .2, 9.6), [.2, .22, .3], MAT.wall, [2, 0, 0, 0]);
    put("vault", trs(0, 1.9, -4.62, 0, 0, 0, 1.12));
    for (const s of [1, -1]) {
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) put("box", box(s * 4.5, .55 + j * .9, -3.2 + i * 1.5, .24, .78, 1.3), [.75, .62, .35], MAT.metal, [.2, 0, 0, 0]);
        neon(box(s * 4.55, 4.6, 0, .06, .08, 8.8), alarm ? [1, .05, .03] : [.25, .65, 1], alarm ? 3 + 2.5 * sin(t * 9) : 3);
        neon(box(s * 2.4, 5.16, 0, .5, .04, 6), alarm ? [1, .05, .03] : [.5, .8, 1], alarm ? 1.6 + 1.4 * sin(t * 9) : 1.6);
    }
    put("pedestal", trs(0, 0, 0));
}
const GOLDEN = { col: C.gold, mat: MAT.metal, ex: [.05, 0, .10, 0] };
// Чёрная маска на плитке
const masked = T => {
    put("ball", mul(T, box(0, .56, .205, .42, .125, .13)), C.black, MAT.cloth);
    for (const s of [1, -1]) put("ball", mul(T, box(s * .40, .60, .02, .16, .05, .03, 0, s * .9, s * .5)), C.black, MAT.cloth);
};
const SNIFF = 8.35, BOLT = 9.35;
export const heist = {
    name: "Ограбление", T: 10.8, cuts: [2.3, 4.7, 6.2],
    signs: g => text(g, "БАНК СЛОВ", 512, 128, 170, "#ffdf8a", { fit: 980 }),
    cues: [
        [.05, s => s.spy(4.0)], [.1, s => s.creak()], [.95, s => s.whistleDown(.3)], [1.27, s => s.boing()], [2.5, s => s.grunt()], [3.0, s => s.grunt()], [3.72, s => s.slurp()], [4.18, s => s.siren(1.9)], [4.95, s => { s.boom(1); s.crash(); }], [6.2, s => s.cool(1.4)], [7.0, s => s.boom(1.3)],
        [7.4, s => s.crumble(1)], [SNIFF, s => s.puff()], [SNIFF + .25, s => s.puff()], [BOLT + .62, s => s.clink()], [BOLT + .9, s => s.clink()]
    ],
    draw(t, k) {
        if (t < 4.7) {
            // Крадётся вниз, трос срывается, пружинит у самых лучей
            const slip = seg(t, .95, 1.25), h = t < .95 ? lerp(4.3, 3.55, smooth(t / .95)) : t < 1.25 ? lerp(3.55, 1.72, slip * slip) : 1.94 - .22 * Math.exp(-(t - 1.25) * 3.2) * Math.cos((t - 1.25) * 11), sway = sin(t * 1.7) * .05, alarm = t > 4.18, slipFear = seg(t, .95, 1.05) * (1 - ease(t, 1.7, 2.0));
            room(t, k, alarm);
            bars(t, !alarm || (t * 6) % 1 < .5);
            const one = seg(t, 2.35, 2.5) * (1 - seg(t, 2.8, 2.9)), two = seg(t, 2.95, 3.1) * (1 - seg(t, 3.35, 3.45)), tryIt = max(one, two), w = sin(t * 38) * .03 * tryIt, stare = ease(t, 3.38, 3.5) * (1 - ease(t, 3.66, 3.74)), grab = seg(t, 3.78, 3.88), pull = smooth(seg(t, 4.0, 4.22)), caught = ease(t, 4.24, 4.34);
            const root = mul(trs(sway, h, -1.05, 1.22, 0, sway * .5), trs(0, -1.12, 0));
            const B = rex(root, { t, fly: 1, fl: [.05, .10 + sin(t * 3) * .06, -.18, .9], fr: [.05, .02 - sin(t * 3) * .06, -.30, .9], neck: [stare * .30 + caught * .3, -.42], head: [stare * .55 + caught * .55, -.62 + .22 * tryIt + .12 * grab, -.10 * two], jaw: max(.04 + .12 * two, slipFear * .7, seg(t, 3.70, 3.80) * (1 - seg(t, 4.20, 4.28))), tail: [sin(t * 2) * .3, .25 + slipFear * .6], hl: [.02 - .10 * tryIt, lerp(-.20, .04, tryIt) + w, lerp(.16, .31, tryIt)], hr: [.02 - .10 * tryIt, lerp(-.20, .04, tryIt) - w, lerp(.16, .31, tryIt)], palm: [0, 0, 1], look: [stare * .1, lerp(-.25, 0, max(stare, caught))], open: 1, angry: slipFear || caught ? -.9 : -.2 + two * .8, blink: t > 3.52 && t < 3.60 ? 1 : 0 }, { shades: 0, chain: null });
            // Трос
            const hook = at(B.hips, [0, .25, -.42]);
            rod(hook, [hook[0] * .2, 5.2, hook[2]], .018, [.1, .1, .11], 0, MAT.cloth);
            // Язык хватает золотое слово
            const home = [0, 1.30, .10], mouth = at(B.jaw, [0, .06, .55]), goal = V.mix(home, mouth, pull);
            if (grab && pull < 1) put("limb", limb(mouth, V.mix(mouth, goal, grab), .045, .03), C.tongue, MAT.jelly);
            if (pull < 1) word3d(trs(...goal, 0, .15, sin(t * 20) * .2 * pull, 1 - pull * .75), k.word, { size: .42, fit: 1.3, raw: 1, ...GOLDEN });
            const W = { ...NIGHT, mirror: 0, sun: [.3, .85, .55], sunC: alarm ? [2.4, .5, .4] : [1.5, 1.6, 1.9], up: [.20, .24, .36], dn: [.10, .10, .16], fog: [.02, .03, .06, .02], sh: [[0, 1.4, 0], 3.6], rimA: [.3, .1, .5], rimB: [.1, .5, .8] };
            light([0, 3.0, .6], alarm ? [4, .4, .3] : [3.2, 2.6, 1.5], 4);
            if (!alarm) beam([0, 5.1, .1], [0, 1.1, 0], .08, .7, [.40, .34, .20], .8);
            if (t < 2.3) return { cam: quake(fly(t, [[0, [2.9, 1.3, 4.3], [0, 3.1, -.3], .46, .05], [.9, [2.8, 1.3, 4.2], [0, 2.7, -.3], .46, .03], [1.3, [2.6, 1.4, 4.0], [0, 1.85, -.1], .42, 0], [2.3, [2.4, 1.5, 3.6], [0, 1.80, 0], .38, 0]]), t, .05 * fade(t, 1.25, .4)), world: W, focus: [4.2, .5] };
            const c = fly(t, [[2.3, [2.0, 1.55, 2.5], [.02, 1.68, -.10], .34, 0], [3.4, [1.9, 1.60, 2.3], [.02, 1.72, -.05], .33, 0], [3.7, [1.8, 1.65, 2.4], [.02, 1.76, -.05], .33, 0], [4.7, [1.9, 1.65, 2.7], [0, 1.78, -.05], .35, -.04]]);
            return { cam: c, world: W, focus: [2.7, .7] };
        }
        /* Улица у банка */
        const u = t - 4.9, out = t > 4.9;
        put("plane", box(0, 0, 6, 60, 1, 40), [.9, .88, .92], MAT.road, [0, 30, .55, 0]);
        put("box", box(0, .06, -.2, 26, .14, 2.4), [.55, .54, .52], MAT.wall, [3, 0, 0, 0]);
        const brick = [.62, .25, .17], gone = t > 7.06, stone = [.52, .49, .44];
        if (!out) put("slab", box(0, 2.6, -1.4, 18, 5.2, .5), brick, MAT.wall, [1, 0, 0, 0]);
        else if (!gone) {
            for (const s of [1, -1]) put("slab", box(s * 5.35, 2.6, -1.4, 7.3, 5.2, .5), brick, MAT.wall, [1, 0, 0, 0]);
            put("slab", box(0, 4.35, -1.4, 3.6, 1.7, .5), brick, MAT.wall, [1, 0, 0, 0]);
            put("hull", box(0, 2, -3.8, 5, 4.4, .2), [.02, .02, .025], MAT.matte);
        }
        // Колонны, карниз и вывеска стоят, пока банк не взлетит на воздух
        const f = gone ? (t - 7.06) * .8 : 0, part = (n, p, size, v, spin, col, mat, x) => {
            const q = gone ? toss(p, v, f, { floor: .2, e: .2 }) : p, still = min(f, v[1] / 4.9); // упало — больше не крутится
            put(n, mul(trs(...q, spin * still, 0, spin * still * .6), box(0, 0, 0, ...size)), col, mat, x);
            return q;
        };
        [-7.4, -4.6, 4.6, 7.4].forEach((x, i) => {
            part("tube", [x, .1, -.85], [.30, 5, .30], [x * .8, 5 + i, -3.5], 1.5 + i * .4, stone, MAT.gloss);
            put("box", box(x, .22, -.85, .85, .3, .85), stone, MAT.gloss);
        });
        part("box", [0, 5.55, -1.1], [18.4, .7, 1.4], [.6, 7.5, -6], .5, stone, MAT.gloss);
        const top = part("slab", [0, 6.3, -1.2], [9, 1.1, .3], [-.4, 9, -4], -.45, [.10, .08, .14], MAT.gloss), ts = min(f, 9 / 4.9);
        sign(mul(trs(...top, -.45 * ts, 0, -.27 * ts), box(0, 0, .17, 6.4, 1.25, 1)), [0, 0, 1024, 256], 1.2);
        for (let i = 0; i < 7; i++) put("slab", box(-18 + i * 6, 3 + hash(i) * 2, -14, 5.6, 8 + hash(i * 3) * 6, 4), [.12, .10, .15], MAT.city, [i, .4, .9, 0]);
        const W = { ...DUSK, sh: [[0, 1.3, 1], 5], sun: [-.55, .55, .62], sunC: [2.6, 1.9, 1.35], fog: [.45, .28, .30, .012] };
        const bite = B => word3d(mul(B.jaw, trs(0, -.05, .82, .15, 0, 0)), k.word, { size: .34, fit: 1.25, raw: 1, ...GOLDEN });
        if (t < 6.2) {
            // Пробивает стену
            for (let i = 0; i < 46; i++) {
                const x = (hash(i) - .5) * 3.2, y = .2 + hash(i * 3) * 3.1, side = x < 0 ? -1 : 1, p = toss([x, y, -1.2], [x * 1.6 + side * (1.2 + hash(i * 5) * 2.4), 1.5 + hash(i * 7) * 3.5, 2.5 + hash(i * 9) * 5], u, { floor: .09, e: .35 });
                if (out) put("slab", box(...p, .30 + hash(i * 11) * .35, .16 + hash(i * 13) * .16, .24, u * 9 * hash(i * 17), i, u * 7 * hash(i * 19)), brick, MAT.wall, [3, 0, 0, 0]);
            }
            if (out) {
                for (let i = 0; i < 22; i++) puff([(hash(i) - .5) * 4 * (1 + u), .4 + hash(i * 3) * 2.6 + u * .5, -1.6 + hash(i * 5) * 1.6 * outC(u * 1.4)], .7 + u * .9, [.62, .52, .46], .55 * max(0, 1 - u / 1.35), PUFF.smoke, i, i * 3.3);
                bite(rex(trs(0, 0, -1.6 + u * 3.0), { ...R.run(t * 13), neck: [0, -.10], head: [0, .12, 0], t, jaw: .18, angry: 1, open: .9, tail: [sin(t * 13) * .3, .4] }, { shades: 0 }));
            }
            return { cam: quake(fly(t, [[4.7, [1.5, 1.2, 5.8], [0, 1.6, -1], .42, .06], [6.2, [.5, 1.6, 7.0], [0, 1.45, 1.6], .40, -.03]]), t, .14 * fade(t, 4.9, .9)), world: W, focus: [6, .4], post: { zoom: .05 * fade(t, 4.9, 1) } };
        }
        // Крутые парни не смотрят на взрывы. А зря: горит хвост
        const go = min(t, SNIFF - .1) - 6.2, z = 2.0 + go * .85, slow = ease(t, SNIFF - .3, SNIFF - .05), sniff = seg(t, SNIFF, SNIFF + .08) * (1 - seg(t, SNIFF + .5, SNIFF + .6)), back = ease(t, SNIFF + .62, SNIFF + .82) * (1 - ease(t, BOLT - .12, BOLT)), shock = seg(t, BOLT - .22, BOLT - .1), run = max(0, t - BOLT - .12), turn = ease(t, BOLT, BOLT + .16);
        const stroll = mix({ ...R.walk((6.2 + go) * 4.2, 1), t, jaw: .12, head: [0, .16, 0] }, { ...R.stand(t), jaw: .12, tail: [-1.2, .5], neck: [back * .75, .02 - sniff * .06], head: [back * .85, .14 - .16 * sniff + sin(t * 34) * .06 * sniff, back * .1], look: [back * .2, 0], open: 1 }, slow);
        const panic = { ...R.run(t * 17), t, jaw: 1, tongue: 1, shake: .6, open: 1, angry: -1, hl: [.20, .16, .10], hr: [.20, .16, .10], tail: [0, .7] };
        const leap = { t, y: abs(sin(seg(t, BOLT - .15, BOLT + .12) * PI)) * .10, fly: 1, fl: [.2, .1, .1, .3], fr: [.2, .1, -.1, .3], jaw: 1, tongue: .6, open: 1, angry: -1, neck: [0, .02], head: [0, -.04, 0], hl: [.22, .14, .12], hr: [.22, .14, .12], tail: [-.8, .9] };
        const B = rex(trs(-run * (4 + run * 5), 0, z + (K.view.w < .8 ? 0 : .5) * turn, 0, -PI / 2 * turn), run ? panic : mix(stroll, leap, shock), { shades: 1 - ease(t, BOLT - .3, BOLT - .15), chain: 1 });
        const drop = t - BOLT + .1;
        if (drop < 0) bite(B);
        else {
            // Крик — и слово вываливается из пасти на асфальт
            const p = toss([0, 1.45, z + .75], [0, 1.4, K.view.w < .8 ? 1.1 : .3], drop, { floor: .20, e: .34 });
            word3d(trs(...p, 0, 0, sin(drop * 14) * .25 * Math.exp(-drop * 4)), k.word, { size: .42, fit: 2.0, ...GOLDEN });
        }
        // Хвост занялся от взрыва: сначала дымок, потом костёр
        const burn = seg(t, 7.5, 8.9), T = at(B.tail, [0, .05, -.12]);
        if (burn > 0) {
            const base = { n: 15, life: .55, v: [run ? 2.4 : 0, 1.7, 0], size: .20 + burn * .16, spread: .22, heat: 1.2, cool: 1.1, a: .5 + burn * .4, seed: 4, c: [.2, .14, .12] };
            plume(t, T, base);
            plume(t, T, { n: 12, life: 1.5, v: [run ? 2 : 0, 1.6, 0], size: .24, spread: .4, a: .45 * burn, seed: 11, c: [.13, .12, .13] });
            puff(T, 1.1 * burn, [1, .42, .1], .5, PUFF.glow);
            light(T, [5 * burn, 2.2 * burn, .5 * burn], 3);
        }
                own(() => k.chars.forEach((ch, i) => {
            const { s: q, j, x, z: dz, k: size, front } = beside(i, k.chars.length, { gap: 1.40, back: .30, front: 1.15 }), stop = slow, seen = seg(t, SNIFF + .25 + j * .12, SNIFF + .4 + j * .12), flee = seg(t, BOLT + .1, BOLT + .35), fin = ease(t, 10.2 + j * .08, 10.4 + j * .08);
            const walk = { ...tileMoves.run((6.2 + go) * 4.2 + i, 0), t, lean: .02, look: [0, 0], angry: .8 };
            // Замечают огонь по одному, потом провожают Рекса глазами
            const see = { t, twist: -q * .5 * seen * (1 - flee) - (.75 * flee + q * .45 * fin) * (1 - fin * .9), look: [(-q * .25 * (1 - flee) - .25 * flee * (1 - fin) - q * .22 * fin) * seen, .05 - fin * .30], fear: seen * (1 - flee * .5), hl: i % 2 ? [.10, .30 * seen - .2, .24] : [.24, -.30, .10], hr: i % 3 ? [.24, -.30, .10] : [.10, .30 * seen - .2, .24], angry: .8 * (1 - seen) };
            masked(tile(trs(x, 0, z - .45 + dz, 0, front * seen * (1 - flee) * PI * .8 * q), ch, mix(walk, see, stop), { k: size, seed: i }));
        }));
        for (const [x, y, zz, w0, sd, r] of [[0, 2.2, -1.6, 7.02, 3, 4.6], [-5.4, 2.4, -1.8, 7.2, 9, 3.6], [5.2, 2.6, -1.8, 7.34, 15, 3.8], [0, 5.2, -3, 7.5, 21, 4.2]]) blast((t - w0) * .72, [x, y, zz], r, { seed: sd, n: 34, sparks: 40 });
        if (gone) {
            const e = Math.exp(-(t - 7) * 1.0);
            light([0, 3, -1.5], [12 * e, 5 * e, 1.4 * e], 14);
            for (let i = 0; i < 80; i++) {
                const x = (hash(i) - .5) * 15, p = toss([x, .5 + hash(i * 3) * 4.5, -1.4], [x * .6 + (hash(i * 5) - .5) * 5, 4 + hash(i * 7) * 7, -4 + hash(i * 9) * 5], f, { floor: .1, e: .3 }), fl = p[1] > .101 ? 1 : 0;
                put("slab", box(...p, .55, .30, .34, f * 9 * hash(i * 17) * fl, i, f * 7 * hash(i * 19) * fl), brick, MAT.wall, [3, 0, 0, 0]);
            }
        }
        return { cam: quake(fly(t, [[6.2, [-.5, 1.1, 7.2], [0, 1.45, 1.5], .40, -.04], [SNIFF, [.35, 1.45, 9.0], [0, 1.42, 3], .38, .01], [BOLT, [.5, 1.6, 9.0], [.05, 1.45, 3], .38, 0], [BOLT + .5, [.2, 1.4, 9.0], [-.05, 1.10, 3], .38, 0], [10.8, [0, 1.35, 8.6], [0, .72, 3], .36, 0]]), t, .10 * fade(t, 7, .9)), world: { ...W, sh: [[0, 1.2, z], 4.6], rimA: [1.4, .5, .15], rimB: [1.2, .45, .15] }, focus: [K.view.w < .8 ? lerp(5, 3.9, seg(t, BOLT, BOLT + .4)) : 5.0, .5], post: { bars: .09, flash: .18 * fade(t, 7.02, .16), sat: 1.15 } };
    },
    ink(e, t) {
        e.title("СЛОВО НАШЕ!", .5, .84, t - 7.3, 11, { from: 7.3, out: SNIFF, rot: -.03 });
        e.label("Чем это пахнет?", .5, .82, t - SNIFF - .15, 4.6, { len: .75 });
    }
};

/* ================= Космос ================= */
const HELM = [.75, .88, 1];
export const helmet = H => pane("ball", mul(H, trs(0, .16, .36, 0, 0, 0, .86)), HELM, [0, 0, 0, .10], MAT.gloss);
// Ракета, из которой торчит Рекс вместо носа
function manned(root, t, o = {}) {
    put("rocket", root);
    const add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x);
    add("hoop", box(0, 3.60, 0, .64, .9, .64), C.gold, MAT.metal);
    add("tube", box(0, 3.35, 0, .63, .24, .63), C.black, MAT.leather);
    const g = o.g || 0, B = rex(mul(root, trs(0, 1.80, -.22)), { t, fly: 1, neck: [sin(t * 1.4) * .12 * (1 - g), -.10 - g * .25], head: [sin(t * .9) * .25 * (1 - g), -.05 + g * .30, sin(t * 31) * .05 * g], jaw: .2 + g * .6, tongue: g, open: 1, angry: -.2, fl: [0, .4, 0, 0], fr: [0, .4, 0, 0], tail: [0, -1.4], wag: 0, look: [0, g * .2], ...o.pose }, { shades: o.shades ?? 1, noTail: 1 });
    helmet(B.head);
    // Лапки торчат из бортов
    for (const s of [1, -1]) {
        const w = sin(t * 24 + s) * (.05 + g * .10), a = [s * .66, 3.05, .30], b = [s * .92, 3.10 + w, .46], c = [s * 1.10, 3.26 + w * 2, .55];
        add("hoop", box(...a, .13, .3, .13, 0, 0, -s * 1.2), C.steel, MAT.metal);
        add("limb", limb(a, b, .085), C.rex, MAT.scales);
        add("limb", limb(b, c, .068), C.rex, MAT.scales);
        add("rexHand", mul(trs(...c, .2, 0, -s * .7), box(0, 0, 0, s * 1.1, 1.1, 1.1)));
    }
}
const jet = (t, root, k = 1) => {
    const p = at(root, [0, .05, 0]), d = V.norm(M.dir(root, [0, -1, 0]));
    for (let i = 0; i < 26; i++) {
        const n = i + t * 34, b = (n % 26) / 26, h = hash(i * 3.7 + down(n / 26));
        puff(p.map((v, a) => v + d[a] * b * 3.4 * k + (hash(h * 31 + a) - .5) * .5 * b), (.36 + b * .55) * k, [.4, .35, .33], .8 * (1 - b), PUFF.smoke, h * 6, h * 9, 1.25 - b * .95);
    }
    puff(add3(p, d, .4), 2.4 * k, [1, .55, .16], .75, PUFF.glow);
};
const GO = 2.6, PLANT = 7.2, LEAK = 8.2, FLY = 8.6, SIT = 9.5, BACK = 10.0;
export const rocket = {
    name: "Космос", T: 10.9, cuts: [1.72, GO, 4.6, 6.2],
    signs(g, k) {
        const r = g.createLinearGradient(0, 0, 640, 400);
        r.addColorStop(0, "#c5202a");
        r.addColorStop(1, "#8f1220");
        g.fillStyle = r;
        g.fillRect(0, 0, 640, 400);
        text(g, k.word, 320, 215, 170, "#ffe08a", { fit: 580 });
        text(g, "★", 70, 70, 80, "#ffe08a");
        g.fillStyle = "#f6c21d";
        g.fillRect(0, 600, 512, 128);
        g.fillStyle = "#191919";
        for (let i = -1; i < 9; i++) {
            g.beginPath();
            g.moveTo(i * 64, 728);
            g.lineTo(i * 64 + 32, 728);
            g.lineTo(i * 64 + 96, 600);
            g.lineTo(i * 64 + 64, 600);
            g.fill();
        }
    },
    cues: [
        [.1, s => s.alarm(1.2)], [.2, s => s.beep()], [.62, s => s.beep()], [1.04, s => s.beep()], [1.12, s => s.boing()], [1.5, s => s.click()], [1.75, s => s.crickets(.6)], [2.36, s => s.rocket(2.5)], [GO, s => s.boom(1)], [4.6, s => s.space(3.4)],
        [7.0, s => s.thud()], [PLANT + .22, s => s.hit(.6)], [PLANT + .35, s => s.fanfare()], [LEAK, s => s.kettle()], [FLY, s => { s.pop(); s.whoosh(); }], [SIT, s => s.stomp()], [BACK - .02, s => s.whistleDown(.32)], [BACK + .32, s => s.hit(.6)], [BACK + .4, s => s.kettle()]
    ],
    draw(t, k) {
        const L = k.chars, vw = K.view.w;
        if (t < 4.6) {
            const lift = max(0, t - GO - .05), y = lift < .01 ? 0 : lift ** 2.2 * 2.2, go = seg(t, 2.36, 2.62), root = trs(sin(t * 47) * .025 * go, .9 + y, -1.2 + cos(t * 41) * .02 * go);
            put("plane", box(0, 0, 0, 34, 1, 34), [.40, .38, .36], MAT.wall, [3, 0, 0, 0]);
            put("plane", box(0, -.02, 0, 400, 1, 400), [.30, .42, .14], MAT.grass);
            for (let i = 0; i < 13; i++) put("ball", box(-66 + i * 11 + hash(i) * 6, -2, -52 - hash(i * 3) * 14, 13 + hash(i * 5) * 8, 7 + hash(i * 7) * 7, 10), [.20, .36, .12], MAT.grass);
            if (t > GO) for (let i = 0; i < 26; i++) {
                const a = i * 2.4, cy = 9 + hash(i) * 15;
                if (sin(a) > -.1) continue; // облака только позади, иначе закроют морду
                puff([cos(a) * (3 + hash(i * 3) * 6), cy, -1.5 + sin(a) * (3 + hash(i * 5) * 5)], 2.2 + hash(i * 7) * 1.6, [.95, .97, 1], .55, PUFF.smoke, a, i);
            }
            put("tube", box(0, .0, -1.2, 2.4, .35, 2.4), [.24, .24, .27], MAT.wall, [3, 0, 0, 0]);
            for (let i = 0; i < 4; i++) put("box", box(sin(i * PI / 2 + .78) * 1.15, .62, -1.2 + cos(i * PI / 2 + .78) * 1.15, .28, .7, .28), C.yellow, MAT.metal, [.3, 0, 0, 0]);
            for (let i = 0; i < 5; i++) put("truss", box(-2.6, i * 1.5, -1.6, 1.7, 1.5, 1.7), [2.6, 1.1, .5]);
            const arm = smooth(seg(t, 2.3, GO));
            put("box", mul(trs(-2.2, 4.1, -1.5, 0, -arm * 1.4, 0), box(.72, 0, 0, 1.45, .22, .4)), [.75, .28, .1], MAT.metal, [.3, 0, 0, 0]);
            for (let i = 0; i < 6; i++) put("slab", box(-20 + i * 8, 1.6 + hash(i), -26, 5, 3 + hash(i * 3) * 2, 4), [.34, .36, .42], MAT.wall, [2, 0, 0, 0]);
            // Зажмурился, ждёт… ничего. Открыл глаза, глянул вниз: «ну?» — и тут рвануло
            const peek = ease(t, 1.98, 2.06), down1 = ease(t, 2.1, 2.24), g = seg(t, 2.36, 2.46);
            manned(root, t, { g: max(seg(t, 2.36, 2.46) * .8, seg(t, 2.9, 3.6)), shades: t < GO ? 0 : ease(t, GO, GO + .4), pose: t < 2.36 ? { neck: [0, .04 + down1 * .16], head: [down1 * .30, .06 + down1 * .30, down1 * .16], jaw: .08, blink: t < .9 ? undefined : 1 - peek, angry: lerp(.7, -.7, peek), look: [down1 * .2, -down1 * .28] } : { blink: 0, angry: -1, head: [0, .06 - g * .16, sin(t * 60) * .06], neck: [0, .05] } });
            if (go) jet(t, root, .5 + go * .7);
            // Клубы дыма расходятся по площадке
            for (let i = 0; i < 46; i++) {
                const born = 2.4 + i * .035, q = (t - born) / 2.6;
                if (q <= 0 || q >= 1) continue;
                const a = i * 2.399, r = 1 + outC(q) * (3.8 + hash(i) * 3);
                puff([cos(a) * r, .45 + hash(i * 3) * .6 + q * 1.1, -1.2 + sin(a) * r], .7 + outC(q) * 1.3, [.82, .78, .74], .85 * min(1, q * 14) * (1 - q), PUFF.smoke, a + q, i * 1.7, max(0, .7 - q * 6));
            }
            if (go) light([0, .8, .4], [8 * go, 3.6 * go, 1 * go], 9);
            // Пульт с красной кнопкой
            const HIT = 1.5, j = clamp((t - 1.06) / (HIT - 1.06)), hop = t < 1.06 ? 0 : t < HIT ? sin(j * PI) * 1.1 + j * .82 : .72, press = seg(t, HIT - .02, HIT + .04) * .12, bx = lerp(1.35, 2.3, vw);
            put("box", box(2.3, .42, 2.0, 1.3, .84, 1.0), [.30, .33, .40], MAT.metal, [.35, 0, 0, 0]);
            sign(box(2.3, .42, 2.505, 1.26, .32, 1), [0, 600, 512, 128]);
            put("tube", box(2.3, .84, 2.0, .40, .10, .40), C.steel, MAT.metal);
            put("tube", box(2.3, .90 - press, 2.0, .32, .16, .32), t > HIT ? [1, .12, .08] : C.red, t > HIT ? MAT.glow : MAT.gloss, [t > HIT ? 2.5 : 0, 0, 0, 0]);
            const blown = seg(t, 2.75, 3.6), wind = seg(t, .8, 1.02) * (1 - seg(t, 1.06, 1.12));
            tile(trs(lerp(3.5, 2.3, j) + blown * 4, hop + (t > HIT ? .25 - press : 0) + sin(blown * 3) * 1.4, 2.0 + blown * 2, blown * 5, -.4 * (1 - j), blown * 4), L[0], blown ? tileMoves.fly(t, 0) : t < 1.06 ? { ...tileMoves.stand(t, 0), squash: wind * .32, hl: [.2, .1 - wind * .5, .1 - wind * .3], hr: [.2, .1 - wind * .5, .1 - wind * .3], look: [-.2, .1] } : { t, hl: [.3, .5, 0], hr: [.3, .5, 0], squash: t > HIT ? .3 * fade(t, HIT, .5) : -.1, look: [-.2, 0] }, { k: .74 });
            L.slice(1).forEach((ch, i) => {
                const x = -1.55 - i * .88 * (.35 + .65 * vw), b = seg(t, 2.78 + i * .06, 3.7), z = 2.2 - (i % 2) * .5;
                // Один прыгает, один зажал уши, один машет, остальные топчутся
                const wait = [tileMoves.cheer(t, 1), { t, fear: .8, hl: [.02, .20, .10], hr: [.02, .20, .10], squash: .12 + sin(t * 30) * .02, look: [.2, .1] }, { ...tileMoves.stand(t, i), hr: [.2, .6 + sin(t * 9) * .12, .1], look: [.2, .2] }][i % 3];
                tile(trs(x - b * 5, sin(b * 3) * (1 + hash(i)), z + b * 3, b * 6, .5, -b * 5), ch, b ? tileMoves.fly(t, i) : wait, { k: .74, seed: i + 1 });
            });
            const W = { ...DAY, sun: [.5, .55, .65], sh: [[0, 1.6, .8], 5.2], fog: [.70, .74, .80, .010], sky: { ...DAY.sky, clouds: 1 } };
            if (t < 1.72) return { cam: fly(t, [[0, [2.6, .95, 7.8], [.35, 2.55, -.4], .42, .03], [1.0, [2.4, 1.0, 7.4], [.45, 2.5, -.4], .42, 0], [1.72, [2.2, 1.1, 7.2], [.5, 2.45, -.4], .41, 0]]), world: W, focus: [7.4, .4] };
            if (t < GO) return { cam: quake(fly(t, [[1.72, [.7, 4.95, 2.9], [0, 4.62, -1.0], .34, 0], [2.3, [.6, 4.90, 2.5], [0, 4.62, -1.0], .32, .02], [GO, [.6, 4.75, 2.6], [0, 4.66, -1.0], .34, -.03]]), t, .06 * go), world: W, focus: [3.6, .7] };
            const top = at(root, [0, 4.1, 0]), u = seg(t, GO, 4.6);
            return { cam: quake(cam([lerp(2.0, 2.4, u), lerp(1.4, top[1] - .1, ease(t, 2.9, 3.9)), lerp(6.4, 2.9, smooth(u))], [0, lerp(2.7, top[1], ease(t, 2.65, 3.5)), -1.2], .44, .05), t, .10 * (1 - u * .6)), world: W, focus: [6, .3] };
        }
        const S = { ...NIGHT, sunC: [2.4, 2.25, 2.1], up: [.10, .14, .26], dn: [.03, .03, .06], rimA: [.12, .16, .5], rimB: [.10, .35, .9], fog: [0, 0, 0, 0], sky: { top: [.002, .003, .010], mid: [.006, .008, .026], low: [.010, .012, .036], land: [.006, .008, .026], sun: [1, .9, .8], stars: 1.3, disk: .05 }, far: 400 };
        if (t < 6.2) {
            // Мимо Земли, буквы держатся за хвост
            const u = seg(t, 4.6, 6.2), line = mul(trs(lerp(-1.6, 1.9, u), lerp(-1.0, .5, u), lerp(-2.4, .2, u), .25, .15, -1.02 + sin(t * 5) * .05), trs(0, -2, 0)), root = mul(line, trs(0, 0, 0, 0, .55 + sin(t * 2) * .25, 0));
            put("ball", trs(-7, -15, -26, .3, t * .03, .2, 15), C.white, MAT.planet);
            manned(root, t, { g: .5, pose: { jaw: .75, tongue: 1, neck: [sin(t * 3) * .15, .05], head: [sin(t * 3) * .15, .12, sin(t * 4) * .15] } });
            jet(t, root, 1);
            own(() => L.forEach((ch, i) => {
                const a = t * 1.6 + i * 1.3, spot = j => at(line, [-1.25 - j * .22 + sin(t * 2.6 + j) * .14, 1.0 - j * .92, .7 + cos(t * 2.2 + j) * .25]), p = spot(i), prev = i ? spot(i - 1) : at(line, [-.5, 2.2, .4]);
                put("limb", limb(prev, p, .018), [.75, .72, .66], MAT.cloth);
                const m = trs(...p, sin(a) * .5, sin(a * .7) * .7, sin(a * .9 + i) * .6);
                tile(m, ch, i % 3 === 1 ? { ...tileMoves.cheer(t, i), fly: 1, y: 0 } : tileMoves.fly(t, i), { k: .74, seed: i });
                pane("ball", mul(m, trs(0, .72, 0, 0, 0, 0, .70)), HELM, [0, 0, 0, .06], MAT.gloss);
            }));
            for (let i = 0; i < 40; i++) {
                const z = ((hash(i) * 30 + t * 26) % 30) - 20;
                puff([(hash(i * 3) - .5) * 16, (hash(i * 5) - .5) * 10, z], .035, [1.6, 1.7, 2], .5, PUFF.glow);
            }
            return { cam: fly(t, [[4.6, [1.8, .5, 6.0], [-.6, -.1, 0], .44, -.10], [6.2, [-1.0, .9, 5.8], [.7, .6, 0], .44, .10]]), world: { ...S, sun: [.65, .45, .60], sh: [[0, 0, 0], 6] }, focus: [6.0, .4], post: { ca: 1.4 } };
        }
        /* Луна: воткнул флаг — а она сдувается */
        const u = t - 6.2, X = 1.15, Z = .55, HOLE = vw < .8 ? -1.25 : -1.6, pan = vw < .8 ? .62 * (1 - ease(t, 9.0, 9.6)) : 0, jump = clamp(u / .8), y = 1.9 * (1 - jump * jump) + (u > .8 ? abs(sin((u - .8) * 5.2)) * .30 * Math.exp(-(u - .8) * 3.5) : 0), x = lerp(-1.9, 0, outC(jump)), wind = ease(t, PLANT - .15, PLANT) * (1 - seg(t, PLANT + .06, PLANT + .2)), planted = seg(t, PLANT + .06, PLANT + .22);
        put("moon", trs(0, 0, 0));
        put("ball", trs(7, 11.5, -30, .4, t * .05, .3, 5.2), C.white, MAT.planet);
        put("rocket", trs(-6.2, .1, -7, .05, .5, -.10, .9));
        const wary = ease(t, LEAK + .1, LEAK + .25), up = ease(t, FLY + .02, FLY + .18) * (1 - ease(t, FLY + .5, FLY + .65)), hopT = seg(t, SIT - .28, SIT), sat = seg(t, SIT - .10, SIT + .02), turn = ease(t, BACK + .30, BACK + .42) * (1 - ease(t, 10.55, 10.65));
        const proud = { ...R.stand(t), y: y * .9 - .04, jaw: .34, neck: [0, -.06], head: [.10, .02, 0], hl: [lerp(.16, .20, wind), .06 + wind * .22, .20], hr: [.04, -.10, .24], tail: [.6, .4] };
        const worry = { t, y: -.05, neck: [.30 * (1 - up) + up * .2, .16 - up * .5], head: [.40, .26 - up * .55, .1], look: [.2, up * .3 - .2 * (1 - up)], jaw: .10 + up * .5, open: 1, angry: -1, blink: 0, hl: [.06, -.08, .22], hr: [.06, -.08, .22], tail: [-.3, .1] };
        const seat = { t, y: -.60, lean: -.06, neck: [turn * -.55, .02], head: [turn * -.65, .10, 0], look: [turn * -.2 + (t < BACK ? sin((t - SIT) * 9) * .22 : 0), 0], jaw: .05, open: 1, angry: -.8, blink: t > 10.62 && t < 10.72 ? 1 : 0, fl: [.16, .10, .52, -.5], fr: [.16, .10, .52, -.5], hl: [.02, -.18, .20], hr: [.02, -.18, .20], tail: [.9, .5], wag: .03 };
        const p = t < LEAK ? mix({ ...R.tumble(t * .5), y, lean: .1, tail: [.2, .5] }, proud, seg(u, .5, .8)) : mix(mix(proud, worry, wary), seat, sat);
        const B = rex(trs(x + X * smooth(hopT), sin(hopT * PI) * .55, .2 + .15 * smooth(hopT), 0, .30 * (1 - planted) * (t < PLANT ? 1 : 0)), p, { shades: t < LEAK ? 1 : 1 - wary, chain: 1 });
        helmet(B.head);
        // Флаг: в грунт, потом ракетой вверх, потом обратно — уже в другое место
        const f = t - FLY, home = t >= BACK, shakeIt = wary * (f < 0 ? sin(t * 70) * .05 : 0), land2 = inQ(seg(t, BACK, BACK + .32)), held = 1 - ease(t, PLANT - .12, PLANT + .08), fx = home ? HOLE : lerp(X, x + .60, held), fz = home ? .75 : Z;
        const fy = home ? lerp(5, 0, land2) : f > 0 ? f * f * 22 + f * 3 : lerp(y * .9 + .25 + wind * .55, 0, inQ(planted)), wob = home ? .10 + sin((t - BACK - .32) * 26) * .12 * fade(t, BACK + .32, .6) : shakeIt + sin((t - PLANT) * 30) * .10 * fade(t, PLANT + .22, .5);
        const pole = trs(fx, fy, fz, 0, 0, -wob);
        if (fy < 9) {
            put("tube", mul(pole, box(0, -.1, 0, .028, 2.9, .028)), C.steel, MAT.metal);
            put("ball", mul(pole, trs(0, 2.84, 0, 0, 0, 0, .06)), C.gold, MAT.metal);
            own(() => sign(mul(pole, mul(trs(.03, 2.72, 0, 0, -.12), box(0, 0, 0, 1.22, 1.22, 1.1))), [0, 0, 640, 400], 0, "flag"));
        }
        // Воздух свистит из дырок
        const jetAt = (px, pz, from, to, power) => {
            for (let i = 0; i < 24; i++) {
                const life = .75, born = down(t / life - i / 24), q = t / life - i / 24 - born, start = t - q * life;
                if (start < from || start > to) continue;
                const h = hash(i * 3.3 + born * 7), h2 = hash(i * 5.1 + born * 3);
                puff([px + (h - .5) * q * .9, .05 + q * 2.9 * power, pz + (h2 - .5) * q * .9], .12 + q * .55, [.80, .84, .92], .60 * min(1, q * 9) * (1 - q), PUFF.smoke, h * 6, h2 * 9);
            }
        };
        jetAt(X, Z, LEAK, SIT - .08, t < FLY ? .45 : 1);
        jetAt(HOLE, .75, BACK + .34, 99, .9);
        for (let i = 0; i < 24; i++) {
            const a = i * 2.4, w = i % 3, q = t - [7.0, PLANT + .22, SIT][w], c = [[0, .2], [X, Z], [X, .45]][w];
            if (q > 0) puff([c[0] + cos(a) * q * 1.2, .08 + q * .35 - q * q * .1, c[1] + sin(a) * q * 1.2], .18 + q * .28, [.6, .58, .55], .7 * max(0, 1 - q / 1.6), PUFF.smoke, a, i);
        }
        const n = L.length;
        own(() => L.forEach((ch, i) => {
            const { s, j, x: bx, z: dz, k: size, front } = beside(i, n, { gap: 2.05, step: .80, back: .28, front: 1.5, k: .60 }), px = bx + (front ? .4 : s > 0 ? .5 : 0), late = j * .1, joy = t < LEAK + .15 + late, h = joy ? abs(sin(t * 1.9 + i * 1.1)) * .55 : 0, look = t > FLY && t < FLY + .55 ? .34 : -.05;
            const pose = joy ? { ...tileMoves.cheer(t * .4, i), y: 0 } : { t, look: [-s * .24 * (t > BACK && s > 0 ? -.2 : 1), look], fear: .7, squash: i % 2 ? .10 : 0, hl: i % 2 ? [.02, .22, .16] : [.22, -.30, .1], hr: i % 2 ? [.02, .22, .16] : [.22, -.30, .1], twist: -s * .25 };
            const T = tile(trs(px, h, .35 + dz, 0, -s * .15, joy ? sin(t * 1.9 + i) * .12 : 0), ch, pose, { k: size, seed: i });
            pane("ball", mul(T, trs(0, .50, .16, 0, 0, 0, .52)), HELM, [0, 0, 0, .06], MAT.gloss);
        }));
        const shakeMoon = (t > LEAK && t < SIT ? .03 : 0) + (t > BACK + .34 ? .02 : 0) + .05 * (fade(t, 7.0, .4) + fade(t, PLANT + .22, .3) + fade(t, SIT, .3));
        const c = fly(t, [[6.2, [-.9, 1.2, 6.6], [-.3, 2.35, 0], .43, .05], [7.1, [-.3, 1.3, 6.4], [.2, 1.55, 0], .40, 0], [LEAK, [.3, 1.35, 6.2], [.3, 1.48, 0], .38, 0], [SIT, [.3, 1.35, 6.4], [.35, 1.50, 0], .39, 0], [10.9, [.2, 1.25, 6.3], [.30, 1.42, 0], .39, 0]]);
        return { cam: quake({ ...c, e: add3(c.e, [pan, 0, 0]), t: add3(c.t, [pan, 0, 0]) }, t, shakeMoon), world: { ...S, sun: [-.55, .60, .62], sh: [[.2, 1.2, .4], 4.6], up: [.16, .18, .28] }, focus: [6, .3] };
    },
    ink(e, t) {
        ["3", "2", "1"].forEach((n, i) => {
            const s = .2 + i * .42;
            if (t < s + .42) e.title(n, .84, .22, t - s, 17, { cols: ["#fff", "#ffd83d"] });
        });
        e.label("Ну?..", .72, .24, t - 2.06, 5.4, { len: .28, tail: -1.2 });
        e.title("ПОЕХАЛИ!", .5, .86, t - GO - .1, 12, { from: GO + .1, out: 4.4, rot: -.03 });
        e.title("СЛОВО НА ЛУНЕ!", .5, .87, t - PLANT - .3, 9.5, { from: PLANT + .3, out: LEAK + .25, rot: -.02, cols: ["#fff", "#cfe2ff", "#6f9dff"], side: "#1e2c6b" });
        e.label("Тсс. Никто не видел.", .5, .88, t - SIT - .1, 4.8, { len: BACK - SIT + .05 });
    }
};

/* ================= Сапёр ================= */
const AGAIN = 8.35;
export const bomb = {
    name: "Сапёр", T: 10.4, cuts: [2.1, 4.1, 6.1],
    live(g, t) {
        g.fillStyle = "#120202";
        g.fillRect(0, 0, 192, 96);
        const left = max(0, 5.3 - t);
        g.save();
        g.scale(.465, 1); // экран вытянут сильнее, чем холст
        text(g, "00:0" + down(left) + "." + down(left * 10 % 10), 206, 51, 88, t % .5 < .36 || t > 4 ? "#ff3524" : "#8a140a", { weight: 700 });
        g.restore();
    },
    cues: [
        ...Array.from({ length: 9 }, (_, i) => [.1 + i * .5, s => s.tick(i % 2 === 0)]), [.95, s => s.gasp()], [2.75, s => s.squeak(.8)], [3.35, s => s.squeak(1)], [4.62, s => s.slurp()], [4.95, s => s.gulp()],
        [5.32, s => { s.boom(.5); s.balloon(.5); }], [6.2, s => s.burp()], [6.3, s => { s.pop(); s.fanfare(); }], [6.9, s => s.cheer(1.2)],
        ...[0, .4, .8, 1.1, 1.35, 1.55, 1.7, 1.82].map((d, i) => [AGAIN + d, s => s.tick(i % 2 === 0)])
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, sun: [.35, .85, .5], sunC: [1.5, 1.25, .95], up: [.16, .17, .24], dn: [.09, .07, .08], fog: [.02, .02, .03, .02], rimA: [.9, .16, .10], rimB: [.08, .30, .55], sh: [[0, 1.1, 0], 3.4], expo: 1.05 };
        const swing = sin(t * 1.6) * .16;
        put("plane", box(0, 0, 0, 24, 1, 24), [.52, .50, .50], MAT.wall, [3, 0, 0, 0]);
        for (const [x, z, a] of [[0, -5.4, 0], [-6.4, 0, PI / 2], [6.4, 0, PI / 2]]) put("hull", box(x, 2.6, z, 13, 5.4, .2, 0, a, 0), [.44, .50, .50], MAT.wall, [3, 0, 0, 0]);
        put("hull", box(0, 5.4, 0, 13, .2, 13), [.20, .22, .24], MAT.wall, [3, 0, 0, 0]);
        for (let i = 0; i < 9; i++) put("box", box(-4.8 + (i % 3) * .1 + down(i / 3) * 4.4, .45 + (i % 3) * .9, -4.2 + (i % 2) * .2, .95, .88, .9, 0, hash(i) * .5, 0), [.72, .46, .24], MAT.wood, [2, 0, i, 0]);
        for (const y of [4.2, 4.6]) rod([-6.3, y, -5.1], [6.3, y, -5.1], .09, [.45, .2, .14], 0, MAT.metal);
        rod([-6.2, 3.6, -5.25], [-6.2, 3.6, 5], .05, [1, .06, .04], 2 + 1.5 * sin(t * 6.3));
        // Лампа качается
        const lamp = [swing * 1.9, 3.35, .2];
        rod([0, 5.4, .2], lamp, .012, C.black, 0, MAT.cloth);
        put("cone", box(...lamp, .36, .24, .36, 0, 0, swing), [.12, .30, .20], MAT.gloss);
        put("ball", trs(lamp[0], lamp[1] - .02, lamp[2], 0, 0, 0, .10), [1, .85, .55], MAT.glow, [7, 0, 0, 0]);
        beam([lamp[0], lamp[1] - .04, lamp[2]], [lamp[0] * 1.6, .2, lamp[2]], .25, 1.9, [.34, .27, .16], 1.1);
        light([lamp[0], lamp[1] - .3, lamp[2] + .2], [4.6, 3.7, 2.3], 6);
        const table = t < 6.1;
        // Стол с бомбой
        const gone = smooth(seg(t, 4.62, 4.92));
        if (table) {
            put("box", box(0, .92, .75, 2.3, .10, 1.1), [.75, .48, .26], MAT.wood, [1.4, 0, 2, 0]);
            for (const x of [-1, 1]) for (const z of [.35, 1.15]) put("box", box(x, .44, z, .10, .88, .10), [.65, .40, .22], MAT.wood, [2, .6, 1, 0]);
        }
        const bombAt = m => {
            put("bomb", m);
            put("card", mul(m, box(0, .86, .258, .62, .145, 1)), C.white, MAT.led, [130, 30, 4.2, 0]);
        };
        const sweat = (H, t0) => {
            for (let i = 0; i < 5; i++) {
                const q = (t * .8 + i * .37) % 1, p = at(H, [(i % 2 ? 1 : -1) * (.24 + i * .01), .34 - q * .30, .30 + i * .05]);
                puff(p, .034, [.7, .85, 1], .9 * min(1, q * 6), PUFF.drop, 0, 0, .8);
            }
        };
        if (t < 2.1) {
            // Выглядывает из-за бомбы: макушка, глаза, испуг — и чуть обратно
            const up = ease(t, .30, .75), scare = ease(t, 1.02, 1.12), yB = lerp(-1.35, -.34, up) - scare * .12 * (1 - ease(t, 1.35, 1.6)) + ease(t, 1.45, 1.75) * .14;
            bombAt(trs(0, .97, .85, 0, 0, 0, .8));
            const B = rex(trs(0, yB, -.55), { ...R.stand(t), neck: [0, .15], head: [t < 1.0 ? sin(t * 5) * .16 : t > 1.6 ? sin((t - 1.6) * 12) * .10 : 0, .22, 0], open: lerp(.45, 1, scare), angry: lerp(.1, -1, scare), look: [t < 1.0 ? sin(t * 5) * .2 : 0, -.20], blink: t > .85 && t < .95 ? 1 : 0, jaw: .06 + scare * .16, hl: [.05, .1, .3], hr: [.05, .1, .3] }, { shades: 0, chain: 1 });
            if (scare) sweat(B.head);
            return { cam: fly(t, [[0, [.15, 1.62, 2.5], [0, 1.64, .85], .20, 0], [.9, [.05, 1.70, 3.2], [0, 1.68, .6], .30, 0], [2.1, [-.25, 1.78, 3.4], [0, 1.74, .5], .34, .02]]), world: W, focus: [lerp(1.6, 3.2, up), .9] };
        }
        if (t < 4.1) {
            // Красный? Синий? Кусачки тянутся то к одному проводу, то к другому — и не дотягиваются
            const pick = lerp(-1, 1, ease(t, 2.65, 2.75)) * lerp(1, -1, ease(t, 3.25, 3.33)), reach = max(sin(seg(t, 2.25, 2.65) * PI), sin(seg(t, 2.78, 3.22) * PI), sin(seg(t, 3.36, 3.62) * PI)), give = ease(t, 3.66, 3.82), w = sin(t * 44) * reach, snip = max(0, sin(t * 26)) * reach;
            const B = rex(trs(-1.62, 0, .60, 0, lerp(1.02, .42, give)), { t, y: -.10 - reach * .05, lean: .12 + reach * .16, bend: .08 + reach * .10, side: -pick * .06, neck: [pick * .12 * (1 - give), .02], head: [pick * .18 * (1 - give) + give * .25, .16 - give * .06, pick * .14 * (1 - give)], open: 1, angry: lerp(-.5 + reach, -1, give), jaw: .10 + reach * .14, look: [0, -.18 * (1 - give)], blink: t > 3.86 && t < 3.95 ? 1 : 0, hl: [-.12, .02 + w * .02, .22 + reach * .10], hr: [-.12, .02 + w * .02, .22 + reach * .10], tail: [-.5, .3 + reach * .3] }, { shades: 0, chain: 1 });
            sweat(B.head);
            put("pliers", mul(B.chest, trs(0, .06 + w * .02, .56 + reach * .08, 1.75 - give * .5, 0, snip * .12, 1.3)));
            bombAt(trs(.10, .97, .85, 0, -.12, 0, .8));
            // Кто бегает кругами, кто застыл в углу, кто считает секунды на полу
            const n = L.length;
            L.forEach((ch, i) => {
                if (i === 0) return tile(trs(1.95 * (.30 + .70 * K.view.w), 0, .95, 0, -.5), ch, { t, fear: 1, squash: .14 + sin(t * 40) * .02, hl: [.0, .26, .22], hr: [.0, .26, .22], look: [-.25, .05] }, { k: .72, seed: i });
                const a = t * (i % 2 ? 3.4 : 2.7) + i / n * TAU, r = 2.1 + (i % 2) * .7;
                tile(trs(.2 + sin(a) * r * 1.05, 0, cos(a) * r * .55 - 2.1, 0, a + PI / 2), ch, tileMoves.panic(t, i), { k: .72, seed: i, back: 1, col: i % 2 ? C.near : C.ok });
            });
            return { cam: quake(fly(t, [[2.1, [.75, 1.75, 5.4], [-.55, 1.32, .5], .36, .04], [3.6, [.45, 1.75, 4.9], [-.60, 1.38, .5], .35, 0], [4.1, [.2, 1.8, 4.5], [-.85, 1.52, .5], .32, -.02]]), t, .010), world: { ...W, sh: [[-.4, 1, .3], 4] }, focus: [4.5, .6] };
        }
        if (t < 6.1) {
            /* Ладно, съем */
            const open = seg(t, 4.52, 4.66) * (1 - seg(t, 4.90, 4.97)), gulp = seg(t, 4.98, 5.26), blow = t > 5.32 ? 1 : 0, puffy = blow * (outC(seg(t, 5.32, 5.42)) * (1 - .40 * ease(t, 5.55, 5.75))), glance = ease(t, 4.14, 4.22) - 2 * ease(t, 4.30, 4.38) + ease(t, 4.44, 4.52);
            const B = rex(trs(0, 0, -.30), { t, y: -.05 - blow * .05 * sin(t * 40) * fade(t, 5.32, .5), lean: .12 + open * .10, neck: [0, .02 - gulp * .25 + open * .10], head: [glance * .40, .16 - open * .40 - gulp * .30 + blow * .28, 0], jaw: max(open, blow * .06), tongue: open, open: .75 + blow * .25, angry: blow ? -1 : -.2, blink: gulp > 0 && gulp < 1 ? .9 : t > 5.80 && t < 5.88 ? 1 : 0, look: [glance * .2, 0], hl: [.05 + blow * .15, -.10 + blow * .10, .24], hr: [.05 + blow * .15, -.10 + blow * .10, .24], tail: [0, .2 + blow * .8] }, { shades: 0 });
            if (puffy > .01) {
                const s = .42 + puffy * .42, c = at(B.chest, [0, -.36 - puffy * .04, .16]);
                put("ball", mul(trs(...c), box(0, 0, 0, s * 1.05, s, s * .95)), C.rex, MAT.scales);
                put("ball", mul(trs(...c), box(0, -.03, s * .30, s * .78, s * .86, s * .80)), C.belly, MAT.scales);
                light(add3(c, [0, 0, 1]), [7, 3, .6].map(v => v * fade(t, 5.32, .5)), 2.4);
            }
            const mouth = at(B.jaw, [0, .10, .35]), p = V.mix([.05, .97, 1.0], mouth, gone);
            if (gone < 1) bombAt(trs(p[0], p[1] + sin(gone * PI) * .3, p[2], gone * 1.2, 0, 0, .8 * (1 - gone * .72)));
            if (gulp > 0 && gulp < 1) {
                const g = at(B.chest, [0, lerp(.42, -.2, gulp), .18]);
                put("ball", trs(...g, 0, 0, 0, .30), C.belly, MAT.scales);
            }
            if (blow) for (const s of [1, -1]) plume(t, at(B.head, [s * .10, .25, .98]), { from: 5.60, to: 5.95, n: 9, life: .9, v: [s * .5, .5, 1.0], size: .16, spread: .12, c: [.7, .7, .72], a: .75, seed: s + 5 });
            return { cam: quake(fly(t, [[4.1, [.35, 1.80, 3.7], [0, 1.72, 0], .35, 0], [4.9, [.2, 1.85, 3.4], [0, 1.70, 0], .36, .03], [6.1, [0, 1.55, 4.2], [0, 1.42, 0], .37, 0]]), t, .11 * fade(t, 5.32, .6)), world: W, focus: [2.9, .5], post: { ring: [.5, .5, (t - 5.32) * 1.5, blow * max(0, 1 - (t - 5.32) * 2)] } };
        }
        /* Отрыжка с салютом. Все рады, но в животе снова затикало */
        const u = t - 6.1, inh = ease(t, 6.1, 6.2) * (1 - ease(t, 6.2, 6.26)), burp = seg(t, 6.22, 6.30) * (1 - seg(t, 6.95, 7.15)), joy = ease(t, 7.2, 7.4) * (1 - ease(t, AGAIN - .05, AGAIN + .08)), hear = ease(t, AGAIN, AGAIN + .15), stare = ease(t, AGAIN + 1.0, AGAIN + 1.12);
        const rate = t - AGAIN, beep = rate < 0 ? 0 : max(...[0, .4, .8, 1.1, 1.35, 1.55, 1.7, 1.82].map(d => rate < d ? 0 : Math.exp(-(rate - d) * 9)));
        const p = mix({ t, y: -.06 - inh * .06, lean: .10 + burp * .14 - inh * .2, neck: [0, -.02 - inh * .15], head: [0, .04 - inh * .25 - burp * .08 + sin(t * 30) * .03 * burp, 0], jaw: burp, tongue: burp, open: .5, blink: u > .02 && u < .5 ? 1 : 0, hl: [.16, -.02, .20], hr: [.16, -.02, .20], tail: [0, .5] }, R.joy(t, .8), joy);
        // Прислушался, опустил глаза на живот, поднял на нас
        const q = mix(p, { t, y: -.05 - beep * .03, neck: [0, .24 * (1 - stare)], head: [.10 * (1 - stare), .34 * (1 - stare) + .08, .12 * (1 - stare)], look: [0, -.25 * (1 - stare)], open: 1, angry: -1, blink: t > AGAIN + 1.3 && t < AGAIN + 1.38 ? 1 : 0, jaw: .05 + stare * .10, hl: [.06, -.20, .16], hr: [.06, -.20, .16], tail: [0, .1], wag: .03 }, hear);
        const B = rex(trs(0, 0, -.2), q, { shades: ease(t, 7.4, 7.6) * (1 - ease(t, AGAIN + .02, AGAIN + .16)), chain: 1 });
        const m = at(B.jaw, [0, .10, .6]), belly = at(B.chest, [0, -.42, .14]);
        if (beep > .25) {
            const s = .20 + beep * .06;
            put("ball", mul(trs(...belly), box(0, 0, .13, s, s, .21)), [1, .10, .05], MAT.glow, [beep * 2.2, 0, 0, 0]);
            puff(add3(belly, [0, 0, .5]), 1.5, [1, .08, .04], beep * .7, PUFF.glow);
            light(add3(belly, [0, 0, .9]), [7 * beep, .5 * beep, .3 * beep], 3);
        }
        for (let i = 0; i < 3; i++) pop(t - 6.24 - i * .16, m, { n: 46, v: 7.5, seed: i * 100 });
        if (u > .14 && u < 1.04) puff(add3(m, [0, .1, .4 + u]), .4 + u * 1.2, [.85, .85, .8], .5 * (1 - (u - .14) / .9), PUFF.smoke, 1, 2);
        const n = L.length, half = down(n / 2);
        L.forEach((ch, i) => {
            const { s, j, x: spot, z: dz, k: size } = beside(i, n, { gap: 1.30, back: .22, front: .50 }), come = outC(seg(t, 6.55 + j * .12, 7.15 + j * .12)), freeze = ease(t, AGAIN + .15 + j * .1, AGAIN + .3 + j * .1), flee = max(0, t - AGAIN - .95 - (half + 1 - j) * .05), x = lerp(s * 7, spot, come) + s * flee * flee * 9;
            const walk = tileMoves.run(t * 15 + i, 0), glad = [tileMoves.cheer(t, i), { ...tileMoves.dance(t, i), look: [-s * .1, .1] }, { t, hl: [.02, .16, .40 + sin(t * 24) * .06], hr: [.02, .16, .40 - sin(t * 24) * .06], squash: abs(sin(t * 8)) * .06, look: [-s * .2, .2] }][i % 3];
            const heard = { t, fear: freeze, look: [-s * .28, .06], twist: -s * .4, hl: [.22, -.32, .08], hr: [.22, -.32, .08] };
            const pose = flee ? { ...tileMoves.panic(t, i) } : mix(come < .98 ? { ...walk, t } : glad, heard, freeze);
            tile(trs(x, 0, .75 + dz, 0, flee ? s * min(1.4, flee * 9) : come < .98 ? -s * 1.2 * (1 - come) - s * .15 : -s * .15), ch, pose, { k: size, seed: i });
        });
        return { cam: quake(fly(t, [[6.1, [0, 1.2, 6.0], [0, 1.45, 0], .38, .03], [7.4, [.2, 1.3, 6.4], [0, 1.32, 0], .38, 0], [AGAIN, [.2, 1.35, 6.2], [0, 1.34, 0], .37, 0], [AGAIN + 1.0, [.10, 1.45, 5.0], [0, 1.36, 0], .35, 0], [10.4, [0, 1.5, 4.2], [0, 1.40, 0], .34, 0]]), t, .05 * burp), world: { ...W, sunC: V.mix([2.3, 2.0, 1.6], [1.3, 1.1, .95], hear), up: V.mix([.28, .28, .36], [.18, .16, .22], hear), sun: [.35, .6, .75], sh: [[0, 1, .4], 4] }, focus: [5, .6] };
    },
    ink(e, t) {
        e.label("А, ладно…", .5, .86, t - 4.16, 5, { len: .75 });
        e.title("ОБЕЗВРЕЖЕНО!", .5, .87, t - 6.95, 10, { from: 6.95, out: AGAIN, rot: -.02 });
        e.label("Или нет…", .5, .87, t - AGAIN - 1.12, 5.4);
    }
};
