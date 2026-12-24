/* Победные мультики: концерт, ограбление, космос, сапёр */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import { flank } from "./alley.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, live, HALL, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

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
    const G = mul(B.chest, trs(.06, -.42 + (o.y || 0), .60 + (o.z || 0), -.10, .10, .38 + (o.roll || 0), 1.05));
    put("guitar", G);
    const strap = (a, b) => put("limb", limb(at(G, a), at(B.chest, b), .022), C.black, MAT.leather);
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
function band(t, k, from = 0) {
    const L = k.chars;
    put("box", box(-3.1, .22, -3.0, 3.2, .44, 2.4), [.06, .05, .09], MAT.gloss);
    put("drums", trs(-3.1, .44, -2.6, 0, .25));
    sign(mul(trs(-3.1, .94, -2.6, 0, .25), box(0, 0, .15, .72, .72, 1)), [0, 0, 256, 256]);
    const hit = i => max(0, sin(t * 14 + i * PI));
    tile(trs(-3.25, .44, -3.55, 0, .25), L[0], { t, y: .22, hl: [.12, .10 + hit(0) * .5, .42], hr: [.12, .10 + hit(1) * .5, .42], side: sin(t * 7) * .12, look: [0, 0], fist: 1 }, { k: .84, col: C.ok });
    L.slice(1).forEach((ch, i) => {
        const n = L.length - 1, x = [2.2, 3.7, -4.9, 5.2, -1.6, 2.9][i], z = [-.4, -1.9, -.5, -.5, -.9, -3.5][i], y = 0;
        const p = tileMoves.dance(t * 1.1, i), root = trs(x, y, z, 0, -x * .06);
        const T = tile(root, ch, i % 2 ? p : { ...p, hl: [.10, -.02, .40], hr: [-.12, -.20 + sin(t * 28) * .05, .46], y: p.y }, { k: .84, col: [C.near, C.ok, C.miss][i % 3], seed: i });
        if (i % 2 === 0) put("guitar", mul(T, trs(.05, -.16, .60, 0, 0, .35, .72)), i % 4 ? [.25, .5, 1.6] : [1, 1, 1]);
    });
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
export const dance = {
    name: "Рок-концерт", T: 9.2, cuts: [2.2, 4.4, 6.5],
    signs(g, k) {
        g.fillStyle = "#f2ead6";
        g.beginPath();
        g.arc(128, 128, 126, 0, TAU);
        g.fill();
        text(g, "РЕКС", 128, 134, 84, "#b3121f", { fit: 220 });
    },
    live(g, t, k) {
        const W = 192, H = 96, b = t * 2.2;
        g.fillStyle = "#07030d";
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 24; i++) {
            const h = (t < 2.2 ? .12 : .35 + .55 * abs(sin(i * 1.9 + b * PI * .5) * sin(i * .7 + b * 1.3))) * H;
            g.fillStyle = `hsl(${(i * 12 + t * 40) % 360} 95% 52%)`;
            g.fillRect(i * 8 + 1, H - h, 6, h);
        }
        if (t < 2.2) return;
        if (t < 6.9) {
            const n = down(b), q = b - n;
            text(g, k.chars[n % k.chars.length], W / 2, H / 2 + 4, 92 * (1.12 - .12 * min(1, q * 4)), "#fff", { line: "#07030d", width: 14 });
        } else text(g, k.word, W / 2, H / 2 + 4, 74, "#ffe27a", { line: "#07030d", width: 14, fit: 180 });
    },
    cues: [
        [.05, s => s.crowd(2.2)], [.35, s => s.grunt()], [1.0, s => s.grunt()], [1.5, s => s.tick(true)], [1.75, s => s.tick(true)], [2.0, s => s.tick(true)], [2.2, s => { s.metal(6.6); s.cheer(2); }],
        [4.4, s => s.fire(1.8)], [6.5, s => s.whoosh()], [7.05, s => { s.boom(1.1); s.fire(2); s.cheer(2.2); }]
    ],
    draw(t, k) {
        const W = { ...HALL, mirror: 0, sun: [.25, .55, .85], sunC: [1.9, 1.7, 1.6], up: [.22, .16, .34], sh: [[0, 1.1, -.4], 4.6] };
        gig(t, k, { beam: t < 2.2 ? .10 : .30 });
        band(t < 2.2 ? .2 : t, k);
        if (t < 2.2) {
            // Лапки не дотягиваются до струн
            const w = sin(t * 34) * .025, look = ease(t, 1.3, 1.55), a = mix(R.stand(t), { t, neck: [0, .30], head: [0, .42, 0], hl: [-.10, -.30 + w, .24], hr: [-.10, -.30 - w, .24], open: .7, angry: -.3, look: [0, -.25] }, ease(t, .2, .5) * (1 - look));
            const B = rex(trs(0, 0, .6, 0, .12), { ...a, head: [0, lerp(a.head ? a.head[1] : 0, 0, look), 0], blink: t > 1.75 && t < 1.88 ? 1 : 0 }, { shades: 0, chain: 1 });
            guitarOn(B);
            light([0, 3.4, 3], [2, 1.8, 1.6], 7);
            return { cam: fly(t, [[0, [.9, 1.2, 4.7], [.05, 1.5, .6], .36, .03], [2.2, [.35, 2.0, 4.1], [.05, 1.80, .6], .33, 0]]), world: { ...W, sunC: [1.5, 1.35, 1.25] }, focus: [3.2, .8] };
        }
        const solo = { t, y: -.16 + abs(sin(t * 7)) * .08, lean: .06, bend: .22, neck: [sin(t * 7) * .10, .46], head: [sin(t * 21) * .10, .48 + sin(t * 14) * .10, sin(t * 7) * .12], jaw: .55 + sin(t * 28) * .15, tongue: 1, hl: [.10, -.02 + sin(t * 14) * .08, .20], hr: [.10, -.02 - sin(t * 14) * .08, .20], tail: [sin(t * 7) * .8, .35], wag: .2, fl: [.10, max(0, sin(t * 7)) * .16, .06, 0], fr: [.10, 0, -.06, 0] };
        light([-3, 2.5, 2], [3.2, .3, 1.8], 6);
        light([3.5, 2.5, 1.5], [.3, 1.8, 3.2], 6);
        if (t < 4.4) {
            flames(t, seg(t, 2.3, 2.5) * (1 - seg(t, 3.3, 3.7)));
            crowdRow(t, k, 3.9, 7);
            guitarOn(rex(trs(0, 0, .8), solo, { shades: 1, chain: 1 }));
            return { cam: fly(t, [[2.2, [-3.4, .4, 9.6], [0, 1.9, -1], .46, -.05], [4.4, [2.6, 2.6, 8.2], [0, 1.9, -1], .44, .04]]), world: { ...W, sunC: [1.1, 1.0, 1.0] }, focus: [9, .5], post: { bloom: .26 } };
        }
        if (t < 6.5) {
            flames(t, seg(t, 5.2, 5.4) * (1 - seg(t, 6.2, 6.5)));
            const G = guitarOn(rex(trs(0, 0, .8, 0, sin(t * 1.4) * .4), solo, { shades: 1, chain: 1 })), p = at(G, [-.05, 0, .12]);
            for (let i = 0; i < 3; i++) sparks((t * 2.4 + i / 3) % 1 * .6, p, 2.2, { n: 16, seed: down(t * 2.4 + i / 3) * 31 + i * 7, g: 5, size: .045, dir: [.2, .8, .7], spread: 1.6, c: [7, 4.4, 1.2] });
            light(add3(p, [0, .2, .4]), [5, 2.6, .7], 2.4);
            const u = seg(t, 4.4, 6.5), a = lerp(-.75, .7, smooth(u));
            return { cam: cam([sin(a) * 3.0, .42 + u * .3, .8 + cos(a) * 3.0], [0, 1.32, .85], .40, sin(t * 3.5) * .10), world: W, focus: [2.6, .9], post: { ca: 1.5, bloom: .26 } };
        }
        /* Прыжок и залп */
        const u = t - 6.5, y = u < .55 ? sin(clamp(u / .55) * PI) * 1.5 : 0, land = fade(t, 7.05, .8), after = seg(t, 7.05, 7.2);
        const p = u < .55 ? { t, fly: 1, y, fl: [.22, .22, .30, -.3], fr: [.22, .22, -.35, .7], lean: -.10, neck: [0, -.2], head: [0, -.3, 0], jaw: 1, tail: [0, .6], hl: [.18, .10, .16], hr: [.18, .10, .16] } : mix(R.joy(t), { t, y: -.34, lean: .15, jaw: .6 }, land);
        guitarOn(rex(trs(0, 0, .9), p, { shades: 1, chain: 1 }), { roll: .2 * after });
        flames(t, after * (1 - seg(t, 8.6, 9)));
        if (after) {
            for (const x of [-4, 4]) pop(t - 7.05, [x, .2, 1.6], { n: 60, v: 9, seed: x });
            for (let i = 0; i < 3; i++) sparks(u - .55 - i * .05, [0, .1, .9], 5, { n: 24, seed: i * 50, size: .07 });
        }
        crowdRow(t, k, 3.9, 5.2);
        return { cam: quake(fly(t, [[6.5, [0, .35, 6.6], [0, 1.9, 0], .46, 0], [9.2, [0, .9, 7.6], [0, 2.0, -1], .44, 0]]), t, .12 * land), world: { ...W, sunC: [2.2, 1.9, 1.6] }, focus: [6, .5], post: { flash: .25 * fade(t, 7.06, .18), ring: [.5, .35, (t - 7.05) * 1.3, after * max(0, 1 - (t - 7.05) * 1.5)], bloom: .26 } };
    },
    ink(e, t) {
        e.title("РОК-Н-РОЛЛ!", .5, .87, t - 7.15, 11, { from: 7.15, rot: -.03, cols: ["#fff", "#ff8ad0", "#ff2d6f"], side: "#6b0f3c" });
    }
};

/* ================= Ограбление ================= */
const bars = (t, on) => {
    if (on) for (let i = 0; i < 9; i++) {
        const a = [-4.4, .25 + hash(i) * 3.6, -3.6 + hash(i * 3) * 6.6], b = [4.4, .25 + hash(i * 5) * 3.6, -3.6 + hash(i * 7) * 6.6];
        if (abs(a[2] + b[2]) < 1.6 && abs(a[1] + b[1]) > 1.4 && abs(a[1] + b[1]) < 6) continue;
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
export const heist = {
    name: "Ограбление", T: 9.4, cuts: [2.3, 4.7, 6.3],
    signs: (g, k) => text(g, "БАНК СЛОВ", 512, 128, 170, "#ffdf8a", { fit: 980 }),
    cues: [
        [.05, s => s.spy(4.4)], [.1, s => s.creak()], [2.5, s => s.grunt()], [3.1, s => s.grunt()], [3.62, s => s.pop()], [3.95, s => s.slurp()], [4.2, s => s.siren(2)], [4.95, s => { s.boom(1); s.crash(); s.roar(1); }], [6.3, s => s.cool(3)], [7.0, s => s.boom(1.3)]
    ],
    draw(t, k) {
        if (t < 4.7) {
            const down1 = smooth(seg(t, 0, 1.9)), h = lerp(5.1, 1.92, down1) + sin(t * 2.4) * .03, sway = sin(t * 1.7) * .06 * (1 - down1 * .6), alarm = t > 4.2;
            room(t, k, alarm);
            bars(t, !alarm || (t * 6) % 1 < .5);
            const w = sin(t * 38) * .03, tryIt = seg(t, 1.9, 2.3) * (1 - seg(t, 3.35, 3.5)), grab = seg(t, 3.60, 3.72), pull = smooth(seg(t, 3.86, 4.15));
            const root = mul(trs(sway, h, -1.05, 1.22, 0, sway * .5), trs(0, -1.12, 0));
            const B = rex(root, { t, fly: 1, fl: [.05, .10 + sin(t * 3) * .06, -.18, .9], fr: [.05, .02 - sin(t * 3) * .06, -.30, .9], neck: [0, -.42], head: [t > 3.35 && t < 3.6 ? .5 : 0, -.62 + .25 * tryIt, 0], jaw: max(.05 + .15 * tryIt, seg(t, 3.52, 3.62) * (1 - seg(t, 4.15, 4.3))), tail: [sin(t * 2) * .3, .25], hl: [.02 - .10 * tryIt, lerp(-.20, .02, tryIt) + w * tryIt, lerp(.16, .31, tryIt)], hr: [.02 - .10 * tryIt, lerp(-.20, .02, tryIt) - w * tryIt, lerp(.16, .31, tryIt)], palm: [0, 0, 1], look: [0, -.25], open: .8, angry: -.2, blink: t > 3.38 && t < 3.48 ? 1 : 0 }, { shades: 0, chain: null });
            // Трос
            const hook = at(B.hips, [0, .25, -.42]);
            rod(hook, [hook[0] * .2, 5.2, hook[2]], .018, [.1, .1, .11], 0, MAT.cloth);
            // Язык хватает золотое слово
            const home = [0, 1.34, 0], mouth = at(B.jaw, [0, .06, .55]), goal = V.mix(home, mouth, pull);
            if (grab && pull < 1) put("limb", limb(mouth, V.mix(mouth, goal, grab), .045, .03), C.tongue, MAT.jelly);
            if (pull < 1) word3d(trs(...goal, 0, 0, sin(t * 20) * .2 * pull, 1 - pull * .75), k.word, { size: .50, fit: 1.35, raw: 1, ...GOLDEN });
            const W = { ...NIGHT, mirror: 0, sun: [.3, .85, .55], sunC: alarm ? [2.4, .5, .4] : [1.5, 1.6, 1.9], up: [.20, .24, .36], dn: [.10, .10, .16], fog: [.02, .03, .06, .02], sh: [[0, 1.4, 0], 3.6], rimA: [.3, .1, .5], rimB: [.1, .5, .8] };
            light([0, 3.0, .6], alarm ? [4, .4, .3] : [3.2, 2.6, 1.5], 4);
            if (!alarm) beam([0, 5.1, .1], [0, 1.1, 0], .08, .7, [.40, .34, .20], .8);
            if (t < 2.3) return { cam: fly(t, [[0, [2.9, .9, 3.6], [0, 2.7, -.2], .44, .05], [2.3, [2.2, 1.1, 3.0], [0, 1.7, 0], .40, 0]]), world: W, focus: [3.6, .6] };
            const face = ease(t, 3.25, 3.5) * (1 - ease(t, 3.62, 3.9));
            const c = fly(t, [[2.3, [1.55, 1.42, 1.25], [0, 1.58, -.12], .34, 0], [4.7, [1.75, 1.40, 1.55], [0, 1.62, -.05], .36, -.04]]);
            return { cam: { ...c, z: lerp(c.z, .27, face) }, world: W, focus: [1.95, .9] };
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
            const q = gone ? toss(p, v, f, { floor: .2, e: .2 }) : p;
            put(n, mul(trs(...q, spin * f, 0, spin * f * .6), box(0, 0, 0, ...size)), col, mat, x);
            return q;
        };
        [-7.4, -4.6, 4.6, 7.4].forEach((x, i) => {
            part("tube", [x, .1, -.85], [.30, 5, .30], [x * .5, 5 + i, 1.5], 1.5 + i * .4, stone, MAT.gloss);
            put("box", box(x, .22, -.85, .85, .3, .85), stone, MAT.gloss);
        });
        part("box", [0, 5.55, -1.1], [18.4, .7, 1.4], [.6, 7.5, -1.5], .5, stone, MAT.gloss);
        const top = part("slab", [0, 6.3, -1.2], [9, 1.1, .3], [-.4, 9, .6], -.45, [.10, .08, .14], MAT.gloss);
        sign(mul(trs(...top, -.45 * f, 0, -.27 * f), box(0, 0, .17, 6.4, 1.25, 1)), [0, 0, 1024, 256], 1.2);
        for (let i = 0; i < 7; i++) put("slab", box(-18 + i * 6, 3 + hash(i) * 2, -14, 5.6, 8 + hash(i * 3) * 6, 4), [.12, .10, .15], MAT.city, [i, .4, .9, 0]);
        const W = { ...DUSK, sh: [[0, 1.3, 1], 5], sun: [-.55, .55, .62], sunC: [2.6, 1.9, 1.35], fog: [.45, .28, .30, .012] };
        if (t < 6.3) {
            // Пробивает стену
            for (let i = 0; i < 46; i++) {
                const x = (hash(i) - .5) * 3.2, y = .2 + hash(i * 3) * 3.1, p = toss([x, y, -1.2], [x * 1.3 + (hash(i * 5) - .5) * 3, 1.5 + hash(i * 7) * 3.5, 3.5 + hash(i * 9) * 6], u, { floor: .09, e: .35 });
                if (out) put("slab", box(...p, .30 + hash(i * 11) * .35, .16 + hash(i * 13) * .16, .24, u * 9 * hash(i * 17), i, u * 7 * hash(i * 19)), brick, MAT.wall, [3, 0, 0, 0]);
            }
            if (out) {
                for (let i = 0; i < 22; i++) puff([(hash(i) - .5) * 4 * (1 + u), .4 + hash(i * 3) * 2.6 + u * .5, -1 + hash(i * 5) * 2.4 * outC(u * 1.4)], .7 + u * .9, [.62, .52, .46], .55 * max(0, 1 - u / 1.35), PUFF.smoke, i, i * 3.3);
                const B = rex(trs(0, 0, -1.6 + u * 4.6), { ...R.run(t * 13), t, jaw: .30, angry: 1, tail: [sin(t * 13) * .3, .4] }, { shades: 0 });
                word3d(mul(B.jaw, trs(0, .06, .90, .1, 0, 0)), k.word, { size: .46, fit: 1.7, raw: 1, ...GOLDEN });
            }
            return { cam: quake(fly(t, [[4.7, [1.5, .6, 5.8], [0, 1.6, -1], .42, .06], [6.3, [.4, .8, 6.6], [0, 1.7, 1], .46, -.03]]), t, .14 * fade(t, 4.9, .9)), world: W, focus: [6, .4], post: { zoom: .05 * fade(t, 4.9, 1) } };
        }
        // Крутые парни не смотрят на взрывы
        const s = (t - 6.3) * .55, z = 2.2 + s * 1.5, B = rex(trs(0, 0, z), { ...R.walk(t * 4.2, 1), t, jaw: .22 }, { shades: 1, chain: 1 });
        word3d(mul(B.jaw, trs(0, .06, .90, .1, 0, 0)), k.word, { size: .46, fit: 1.7, raw: 1, ...GOLDEN });
        const n = k.chars.length, half = down(n / 2);
        k.chars.forEach((ch, i) => {
            const q = i < half ? -1 : 1, j = i < half ? half - 1 - i : i - half;
            masked(tile(trs(q * (1.35 + j * .95), 0, z - .35 - j * .35, 0, 0), ch, { ...tileMoves.run(t * 4.2 + i, 0), t, lean: .02, look: [0, 0], angry: .8 }, { k: .74, seed: i }));
        });
        for (const [x, y, zz, w, sd, r] of [[0, 2.2, -1.6, 7.02, 3, 4.6], [-5.4, 2.4, -1.8, 7.2, 9, 3.6], [5.2, 2.6, -1.8, 7.34, 15, 3.8], [0, 5.2, -3, 7.5, 21, 4.2]]) blast((t - w) * .72, [x, y, zz], r, { seed: sd, n: 34, sparks: 40 });
        if (gone) {
            const e = Math.exp(-(t - 7) * 1.0);
            light([0, 3, -1.5], [12 * e, 5 * e, 1.4 * e], 14);
            for (let i = 0; i < 80; i++) {
                const x = (hash(i) - .5) * 15, p = toss([x, .5 + hash(i * 3) * 4.5, -1.4], [x * .6 + (hash(i * 5) - .5) * 5, 4 + hash(i * 7) * 7, -1 + hash(i * 9) * 6], f, { floor: .1, e: .3 }), w = p[1] > .101 ? 1 : 0;
                put("slab", box(...p, .55, .30, .34, f * 9 * hash(i * 17) * w, i, f * 7 * hash(i * 19) * w), brick, MAT.wall, [3, 0, 0, 0]);
            }
        }
        return { cam: quake(fly(t, [[6.3, [-.5, .5, 7.6], [0, 1.75, 0], .44, -.04], [9.4, [.35, .65, 10.2], [0, 2.0, 0], .42, .02]]), t, .10 * fade(t, 7, .9)), world: { ...W, rimA: [1.4, .5, .15], rimB: [1.2, .45, .15] }, focus: [5.2, .5], post: { bars: .09, flash: .18 * fade(t, 7.02, .16), sat: 1.15 } };
    },
    ink(e, t) {
        e.title("СЛОВО НАШЕ!", .5, .84, t - 7.3, 11, { from: 7.3, rot: -.03 });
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
    const g = o.g || 0, B = rex(mul(root, trs(0, 1.80, -.22)), { t, fly: 1, neck: [sin(t * 1.4) * .12 * (1 - g), -.10 - g * .25], head: [sin(t * .9) * .25 * (1 - g), -.05 + g * .30, sin(t * 31) * .05 * g], jaw: .2 + g * .6, tongue: g, open: 1, angry: -.2, fl: [0, .4, 0, 0], fr: [0, .4, 0, 0], tail: [0, -1.4], wag: 0, look: [0, g * .2] }, { shades: 1, noTail: 1 });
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
export const rocket = {
    name: "Космос", T: 9.6, cuts: [2.3, 4.5, 6.4],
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
        text(g, "ПУСК", 768, 664, 100, "#fff", { fit: 400 });
    },
    cues: [
        [.1, s => s.alarm(1.4)], [.55, s => s.beep()], [1.05, s => s.beep()], [1.5, s => s.boing()], [1.86, s => s.click()], [1.95, s => s.rocket(2.7)], [2.3, s => s.say("Поехали")], [2.4, s => s.boom(1)], [4.5, s => s.space(5)],
        [5.2, s => s.wow()], [7.45, s => s.hit(.6)], [7.75, s => s.fanfare()]
    ],
    draw(t, k) {
        const L = k.chars;
        if (t < 4.5) {
            const lift = max(0, t - 2.3), y = lift < .01 ? 0 : lift ** 2.2 * 2.2, go = seg(t, 1.9, 2.4), root = trs(sin(t * 47) * .025 * go, .9 + y, -1.2 + cos(t * 41) * .02 * go);
            put("plane", box(0, 0, 0, 34, 1, 34), [.40, .38, .36], MAT.wall, [3, 0, 0, 0]);
            put("plane", box(0, -.02, 0, 400, 1, 400), [.30, .42, .14], MAT.grass);
            for (let i = 0; i < 13; i++) put("ball", box(-66 + i * 11 + hash(i) * 6, -2, -52 - hash(i * 3) * 14, 13 + hash(i * 5) * 8, 7 + hash(i * 7) * 7, 10), [.20, .36, .12], MAT.grass);
            for (let i = 0; i < 26; i++) {
                const a = i * 2.4, cy = 9 + hash(i) * 15;
                puff([cos(a) * (3 + hash(i * 3) * 6), cy, -1.5 + sin(a) * (3 + hash(i * 5) * 5)], 2.2 + hash(i * 7) * 1.6, [.95, .97, 1], .55, PUFF.smoke, a, i);
            }
            put("tube", box(0, .0, -1.2, 2.4, .35, 2.4), [.24, .24, .27], MAT.wall, [3, 0, 0, 0]);
            for (let i = 0; i < 4; i++) put("box", box(sin(i * PI / 2 + .78) * 1.15, .62, -1.2 + cos(i * PI / 2 + .78) * 1.15, .28, .7, .28), C.yellow, MAT.metal, [.3, 0, 0, 0]);
            for (let i = 0; i < 5; i++) put("truss", box(-2.6, i * 1.5, -1.6, 1.7, 1.5, 1.7), [2.6, 1.1, .5]);
            const arm = smooth(seg(t, 1.9, 2.3));
            put("box", mul(trs(-2.2, 4.1, -1.5, 0, -arm * 1.4, 0), box(.72, 0, 0, 1.45, .22, .4)), [.75, .28, .1], MAT.metal, [.3, 0, 0, 0]);
            for (let i = 0; i < 6; i++) put("slab", box(-20 + i * 8, 1.6 + hash(i), -26, 5, 3 + hash(i * 3) * 2, 4), [.34, .36, .42], MAT.wall, [2, 0, 0, 0]);
            manned(root, t, { g: seg(t, 2.6, 3.4) });
            if (go) jet(t, root, .5 + go * .7);
            // Клубы дыма расходятся по площадке
            for (let i = 0; i < 46; i++) {
                const born = 1.95 + i * .035, q = (t - born) / 2.6;
                if (q <= 0 || q >= 1) continue;
                const a = i * 2.399, r = 1 + outC(q) * (3.8 + hash(i) * 3);
                puff([cos(a) * r, .45 + hash(i * 3) * .6 + q * 1.1, -1.2 + sin(a) * r], .7 + outC(q) * 1.3, [.82, .78, .74], .85 * min(1, q * 14) * (1 - q), PUFF.smoke, a + q, i * 1.7, max(0, .7 - q * 6));
            }
            if (go) light([0, .8, .4], [8 * go, 3.6 * go, 1 * go], 9);
            // Пульт с красной кнопкой
            const j = clamp((t - 1.3) / .58), hop = t < 1.3 ? 0 : t < 1.88 ? sin(j * PI) * 1.1 + j * .82 : .72, press = seg(t, 1.86, 1.92) * .12;
            put("box", box(2.5, .42, 2.3, 1.3, .84, 1.0), [.30, .33, .40], MAT.metal, [.35, 0, 0, 0]);
            sign(box(2.5, .42, 2.805, 1.26, .32, 1), [0, 600, 512, 128]);
            put("tube", box(2.5, .84, 2.3, .40, .10, .40), C.steel, MAT.metal);
            put("tube", box(2.5, .90 - press, 2.3, .32, .16, .32), t > 1.86 ? [1, .12, .08] : C.red, t > 1.86 ? MAT.glow : MAT.gloss, [t > 1.86 ? 2.5 : 0, 0, 0, 0]);
            const blown = seg(t, 2.5, 3.4), bp = tileMoves.fly(t, 0);
            tile(trs(lerp(3.9, 2.5, j) + blown * 4, hop + (t > 1.88 ? .25 - press : 0) + sin(blown * 3) * 1.4, 2.3 + blown * 2, blown * 5, -.4 * (1 - j), blown * 4), L[0], blown ? bp : t < 1.3 ? { ...tileMoves.cheer(t, 0), hl: [.2, .3, .3] } : { t, hl: [.3, .5, 0], hr: [.3, .5, 0], squash: t > 1.88 ? .15 * fade(t, 1.88, .5) : 0, look: [-.2, 0] }, { k: .74 });
            L.slice(1).forEach((ch, i) => {
                const n = L.length - 1, x = -1.5 - i * .95 + (n > 4 ? .5 : 0), b = seg(t, 2.55 + i * .06, 3.5), z = 2.6 + (i % 2) * .5;
                tile(trs(x - b * 5, sin(b * 3) * (1 + hash(i)), z + b * 3, b * 6, .5, -b * 5), ch, b ? tileMoves.fly(t, i) : tileMoves.cheer(t, i), { k: .74, seed: i + 1 });
            });
            const W = { ...DAY, sun: [.5, .55, .65], sh: [[0, 1.6, .8], 5.2], fog: [.70, .74, .80, .010], sky: { ...DAY.sky, clouds: 1 } };
            if (t < 2.3) return { cam: quake(fly(t, [[0, [3.6, .75, 7.6], [.7, 2.1, 0], .44, .03], [1.3, [3.2, .8, 6.9], [.9, 1.9, 0], .42, 0], [2.3, [2.0, 1.0, 7.2], [.3, 2.4, -1], .46, -.04]]), t, .05 * go), world: W, focus: [6.6, .5] };
            const top = at(root, [0, 4.3, 0]), u = seg(t, 2.3, 4.5);
            return { cam: quake(cam([lerp(2.2, 3.0, u), lerp(1.2, top[1] - .5, ease(t, 2.6, 4.2)), lerp(6.2, 4.0, u)], [0, lerp(2.4, top[1] - .2, ease(t, 2.4, 3.4)), -1.2], .46, .05), t, .10 * (1 - u * .6)), world: W, focus: [6, .3] };
        }
        const S = { ...NIGHT, sunC: [2.4, 2.25, 2.1], up: [.10, .14, .26], dn: [.03, .03, .06], rimA: [.12, .16, .5], rimB: [.10, .35, .9], fog: [0, 0, 0, 0], sky: { top: [.002, .003, .010], mid: [.006, .008, .026], low: [.010, .012, .036], land: [.006, .008, .026], sun: [1, .9, .8], stars: 1.3, disk: .05 }, far: 400 };
        if (t < 6.4) {
            // Мимо Земли, буквы держатся за хвост
            const u = seg(t, 4.5, 6.4), line = mul(trs(lerp(-2.2, 2.9, u), lerp(-1.4, .9, u), lerp(-3, -.4, u), .35, .3, -1.02), trs(0, -2, 0)), root = mul(line, trs(0, 0, 0, 0, .5 + t * .3, 0));
            put("ball", trs(-7, -15, -26, .3, t * .03, .2, 15), C.white, MAT.planet);
            manned(root, t, { g: 1 });
            jet(t, root, 1);
            L.forEach((ch, i) => {
                const a = t * 1.6 + i * 1.3, spot = j => at(line, [-1.25 - j * .22 + sin(t * 2.6 + j) * .14, 1.0 - j * .92, .7 + cos(t * 2.2 + j) * .25]), p = spot(i), prev = i ? spot(i - 1) : at(line, [-.5, 2.2, .4]);
                put("limb", limb(prev, p, .018), [.75, .72, .66], MAT.cloth);
                const m = trs(...p, sin(a) * .5, sin(a * .7) * .7, sin(a * .9 + i) * .6);
                tile(m, ch, tileMoves.fly(t, i), { k: .74, seed: i });
                pane("ball", mul(m, trs(0, .72, 0, 0, 0, 0, .70)), HELM, [0, 0, 0, .06], MAT.gloss);
            });
            for (let i = 0; i < 40; i++) {
                const z = ((hash(i) * 30 + t * 26) % 30) - 20;
                puff([(hash(i * 3) - .5) * 16, (hash(i * 5) - .5) * 10, z], .035, [1.6, 1.7, 2], .5, PUFF.glow);
            }
            return { cam: fly(t, [[4.5, [2.2, .4, 6.6], [-.6, -.1, 0], .46, -.10], [6.4, [-1.4, .9, 6.0], [1.0, .8, 0], .46, .10]]), world: { ...S, sun: [.65, .45, .60], sh: [[0, 0, 0], 6] }, focus: [6.6, .4], post: { ca: 1.4 } };
        }
        /* Луна: прыжок с флагом */
        const u = t - 6.4, jump = clamp(u / 1.05), y = 2.6 * (1 - jump * jump) + (u > 1.05 ? abs(sin((u - 1.05) * 2.6)) * .55 * Math.exp(-(u - 1.05) * .9) : 0), x = lerp(-2.6, 0, outC(jump)), plant = seg(t, 7.35, 7.5);
        put("moon", trs(0, 0, 0));
        put("ball", trs(7, 11.5, -30, .4, t * .05, .3, 5.2), C.white, MAT.planet);
        put("rocket", trs(-6.2, .1, -7, .05, .5, -.10, .9));
        const B = rex(trs(x, 0, .2, 0, .35 * (1 - plant)), mix({ ...R.tumble(t * .5), y: y, lean: .1, tail: [.2, .5] }, { ...R.stand(t), y: y * .9 - .04, jaw: .5, head: [0, -.12, 0], hl: [.16, .06, .20], hr: [.04, -.10, .24], tail: [sin(t * 3) * .5, .3], fly: 1, fl: [0, 0, .14, 0], fr: [0, 0, .14, 0] }, seg(u, .7, 1.05)), { shades: 1, chain: 1 });
        helmet(B.head);
        const fx = 1.35, fy = lerp(3.2, 0, inQ(plant));
        put("tube", box(fx, fy - .1, .55, .028, 2.9, .028), C.steel, MAT.metal);
        put("ball", trs(fx, fy + 2.84, .55, 0, 0, 0, .06), C.gold, MAT.metal);
        sign(mul(trs(fx + .03, fy + 2.72, .55, 0, -.18), box(0, 0, 0, 1.12, 1.12, 1.1)), [0, 0, 640, 400], 0, "flag");
        for (let i = 0; i < 16; i++) {
            const a = i * 2.4, q = t - (i < 8 ? 7.45 : 7.48), c = i < 8 ? [0, .2] : [fx, .55];
            if (q > 0) puff([c[0] + cos(a) * q * 1.2, .08 + q * .35 - q * q * .1, c[1] + sin(a) * q * 1.2], .18 + q * .28, [.6, .58, .55], .7 * max(0, 1 - q / 1.6), PUFF.smoke, a, i);
        }
        L.forEach((ch, i) => {
            const n = L.length, s = i < n / 2 ? -1 : 1, px = -2.6 + i * .98 - n * .28 + (i >= n / 2 ? 3.0 : 0), h = abs(sin(t * 1.9 + i * 1.1)) * .9;
            const m = trs(px, h * .8, 1.25 - (i % 2) * .3, 0, -s * .15, sin(t * 1.9 + i) * .15);
            const T = tile(m, ch, { ...tileMoves.cheer(t * .4, i), y: 0 }, { k: .66, seed: i });
            pane("ball", mul(T, trs(0, .50, .16, 0, 0, 0, .52)), HELM, [0, 0, 0, .06], MAT.gloss);
        });
        return { cam: quake(fly(t, [[6.4, [-1.4, .7, 6.0], [-.4, 1.8, 0], .46, .06], [9.6, [.9, .95, 7.2], [.4, 1.55, 0], .43, -.02]]), t, .04 * fade(t, 7.45, .4)), world: { ...S, sun: [-.55, .60, .62], sh: [[.2, 1.2, .4], 4.6], up: [.16, .18, .28] }, focus: [6, .3] };
    },
    ink(e, t) {
        ["3", "2", "1"].forEach((n, i) => {
            const s = .35 + i * .5;
            if (t < s + .5) e.title(n, .84, .22, t - s, 17, { cols: ["#fff", "#ffd83d"] });
        });
        e.title("ПОЕХАЛИ!", .5, .84, t - 2.45, 12, { from: 2.45, out: 4.3, rot: -.03 });
        e.title("СЛОВО НА ЛУНЕ!", .5, .87, t - 7.7, 9.5, { from: 7.7, rot: -.02, cols: ["#fff", "#cfe2ff", "#6f9dff"], side: "#1e2c6b" });
    }
};

/* ================= Сапёр ================= */
export const bomb = {
    name: "Сапёр", T: 8.8, cuts: [2.1, 3.9, 5.9],
    live(g, t) {
        g.fillStyle = "#120202";
        g.fillRect(0, 0, 192, 96);
        const left = max(0, 5.1 - t);
        g.save();
        g.scale(.465, 1); // экран вытянут сильнее, чем холст
        text(g, "00:0" + down(left) + "." + down(left * 10 % 10), 206, 51, 88, t % .5 < .36 || t > 4 ? "#ff3524" : "#8a140a", { weight: 700 });
        g.restore();
    },
    cues: [
        ...Array.from({ length: 9 }, (_, i) => [.1 + i * .5, s => s.tick(i % 2 === 0)]), [.6, s => s.gasp()], [2.2, s => s.scream()], [2.5, s => s.grunt()], [3.1, s => s.grunt()], [4.35, s => s.slurp()], [4.75, s => s.gulp()],
        [5.12, s => s.thud()], [5.95, s => s.burp()], [6.05, s => { s.pop(); s.fanfare(); }], [6.6, s => s.cheer(2)]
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
        const table = t < 5.9;
        // Стол с бомбой
        const gone = smooth(seg(t, 4.42, 4.72));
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
            const up = ease(t, .35, 1.0);
            bombAt(trs(0, .97, .85, 0, 0, 0, .8));
            const B = rex(trs(0, lerp(-1.35, -.30, up), -.55), { ...R.stand(t), neck: [0, .15], head: [sin(t * 5) * .10, .20, 0], open: 1, angry: -1, look: [sin(t * 5) * .10, -.12], jaw: .12, hl: [.05, .1, .3], hr: [.05, .1, .3] }, { shades: 0, chain: 1 });
            sweat(B.head);
            return { cam: fly(t, [[0, [.15, 1.62, 2.5], [0, 1.64, .85], .20, 0], [2.1, [-.25, 1.75, 3.5], [0, 1.72, .5], .36, .02]]), world: W, focus: [lerp(1.6, 3.2, up), .9] };
        }
        if (t < 3.9) {
            const w = sin(t * 30), B = rex(trs(-.05, 0, -.35), { t, y: -.14, lean: .30, bend: .16, neck: [sin(t * 3) * .1, -.05], head: [sin(t * 3) * .20, .34, 0], open: 1, angry: -1, jaw: .2, look: [0, -.2], hl: [-.10, -.02 + w * .03, .28], hr: [-.10, -.02 - w * .03, .28], tail: [sin(t * 8) * .4, .3] }, { shades: 0, chain: 1 });
            sweat(B.head);
            put("pliers", mul(B.chest, trs(-.16, .02 - w * .03, .62, 1.9, 0, w * .1, .9)));
            bombAt(trs(.05, .97, 1.0, 0, 0, 0, .8));
            // Плитки носятся кругами
            L.forEach((ch, i) => {
                const a = t * 3.4 + i / L.length * TAU, r = 2.7 + (i % 2) * .5;
                tile(trs(sin(a) * r, 0, cos(a) * r * .8 - .4, 0, a + PI / 2), ch, tileMoves.panic(t, i), { k: .72, seed: i, back: 1, col: i % 2 ? C.near : C.ok });
            });
            return { cam: quake(fly(t, [[2.1, [-3.2, 1.3, 4.3], [0, 1.25, 0], .44, .05], [3.9, [-1.3, 1.5, 4.7], [0, 1.35, 0], .42, -.03]]), t, .012), world: { ...W, sh: [[0, 1, 0], 4] }, focus: [4.4, .6] };
        }
        if (t < 5.9) {
            /* Ладно, съем */
            const open = seg(t, 4.2, 4.4) * (1 - seg(t, 4.68, 4.78)), gulp = seg(t, 4.78, 5.08), blow = t > 5.12 ? 1 : 0, puffy = blow * (outC(seg(t, 5.12, 5.24)) * (1 - .55 * seg(t, 5.35, 5.9)));
            const B = rex(trs(0, 0, -.30), { t, y: -.05 - blow * .05 * sin(t * 40) * fade(t, 5.12, .5), lean: .12 + open * .10, neck: [0, .02 - gulp * .25 + open * .10], head: [t < 4.12 ? sin((t - 3.9) * 14) * .35 : 0, .16 - open * .40 - gulp * .30 + blow * .28, 0], jaw: max(open, blow * .06), tongue: open, open: .75 + blow * .25, angry: blow ? -1 : -.2, blink: t > 4.1 && t < 4.18 ? 1 : 0, look: [0, 0], hl: [.05 + blow * .15, -.10 + blow * .10, .24], hr: [.05 + blow * .15, -.10 + blow * .10, .24], tail: [0, .2 + blow * .8] }, { shades: 0 });
            if (puffy > .01) {
                const s = .42 + puffy * .42, c = at(B.chest, [0, -.36 - puffy * .04, .16]);
                put("ball", mul(trs(...c), box(0, 0, 0, s * 1.05, s, s * .95)), C.rex, MAT.scales);
                put("ball", mul(trs(...c), box(0, -.03, s * .12, s * .86, s * .92, s * .90)), C.belly, MAT.scales);
                light(add3(c, [0, 0, 1]), [7, 3, .6].map(v => v * fade(t, 5.12, .5)), 2.4);
            }
            const mouth = at(B.jaw, [0, .10, .35]), p = V.mix([.05, .97, 1.0], mouth, gone);
            if (gone < 1) bombAt(trs(p[0], p[1] + sin(gone * PI) * .3, p[2], gone * 1.2, 0, 0, .8 * (1 - gone * .72)));
            if (gulp > 0 && gulp < 1) {
                const g = at(B.chest, [0, lerp(.42, -.2, gulp), .18]);
                put("ball", trs(...g, 0, 0, 0, .30), C.belly, MAT.scales);
            }
            if (blow) for (const s of [1, -1]) plume(t, at(B.head, [s * .10, .25, .98]), { from: 5.14, to: 5.6, n: 9, life: .9, v: [s * .5, .5, 1.0], size: .16, spread: .12, c: [.7, .7, .72], a: .75, seed: s + 5 });
            return { cam: quake(fly(t, [[3.9, [.35, 1.75, 3.5], [0, 1.75, 0], .33, 0], [4.7, [.2, 1.85, 3.1], [0, 1.75, 0], .36, .03], [5.9, [0, 1.35, 4.2], [0, 1.45, 0], .38, 0]]), t, .11 * fade(t, 5.12, .6)), world: W, focus: [2.9, .5], post: { ring: [.5, .5, (t - 5.12) * 1.5, blow * max(0, 1 - (t - 5.12) * 2)] } };
        }
        /* Отрыжка с салютом */
        const u = t - 5.9, burp = seg(t, 5.98, 6.08) * (1 - seg(t, 7.0, 7.3)), B = rex(trs(0, 0, -.9), mix({ t, y: -.06, lean: .22, neck: [0, -.05], head: [0, -.12 + sin(t * 30) * .03 * burp, 0], jaw: burp, tongue: burp, open: .3, blink: burp > .5 && u < .7 ? 1 : 0, hl: [.16, -.02, .20], hr: [.16, -.02, .20], tail: [0, .5] }, R.joy(t), seg(t, 7.2, 7.6)), { shades: seg(t, 7.5, 7.8), chain: 1 });
        const m = at(B.jaw, [0, .10, .6]);
        for (let i = 0; i < 3; i++) pop(t - 6.02 - i * .16, m, { n: 46, v: 7.5, seed: i * 100 });
        if (u < .9) puff(add3(m, [0, .1, .5 + u]), .5 + u * 1.4, [.85, .85, .8], .55 * (1 - u / .9), PUFF.smoke, 1, 2);
        L.forEach((ch, i) => {
            const n = L.length, x = (i - (n - 1) / 2) * .98 * min(1, .12 + K.view.w), s = t - 6.03 - i * .09, T1 = .72, q = clamp(s / T1);
            if (s <= 0) return;
            const y = m[1] * (1 - q) + sin(q * PI) * 1.5;
            tile(trs(m[0] + x * q, q < 1 ? y : 0, lerp(m[2], 1.7, q), q < 1 ? (1 - q) * 9 : 0, 0, 0), ch, q < 1 ? tileMoves.fly(t, i) : { ...tileMoves.cheer(t, i), squash: .3 * fade(s, T1, .3) }, { k: lerp(.3, .78 * min(1, .12 + K.view.w), min(1, q * 1.6)), seed: i });
        });
        return { cam: quake(fly(t, [[5.9, [0, .8, 6.0], [0, 1.55, 0], .42, .04], [8.8, [.3, 1.0, 6.9], [0, 1.18, 0], .42, -.02]]), t, .05 * burp), world: { ...W, sunC: [2.3, 2.0, 1.6], up: [.28, .28, .36], sun: [.35, .6, .75], sh: [[0, 1, .6], 4] }, focus: [5, .6] };
    },
    ink(e, t) {
        e.label("А, ладно…", .5, .14, t - 3.98, 4.4, { len: .7 });
        e.title("ОБЕЗВРЕЖЕНО!", .5, .87, t - 6.9, 10, { from: 6.9, rot: -.02 });
    }
};
