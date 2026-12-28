/* Боулинг: «Страйк» и «Мимо кассы» */
import { rex, mul3 } from "./actors.js";
import { rexMoves as R, mix } from "./moves.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, sign, text, HALL } = K;
const { box, trs, mul, at } = M;
import { blast, sparks, plume, skin } from "./scene.js";

const LANE = 2.7, END = -17;                       // ширина дорожки и место первой кегли
const PINK = [1, .07, .45], CYAN = [.04, .75, 1], GOLD = [1, .55, .08];
// Десять кеглей треугольником
export const HOME = [];
for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) HOME.push([(i - r / 2) * .60, 0, END - r * .52]);

// Кегля с буквой и глазами; m — её место
export function pin(m, ch, o = {}) {
    const s = 1.05, add = (n, q, c, mat, x) => put(n, mul(m, q), c, mat, x);
    add("pin", trs(0, 0, 0, 0, 0, 0, s), o.col || C.white);
    if (ch) add("@" + ch, box(0, .335 * s, .150 * s, .20, .20, .13, -.06), C.red, MAT.gloss);
    const f = o.fear || 0, look = o.look || [0, 0];
    for (const q of [1, -1]) {
        add("ball", trs(q * .044 * s, .865 * s, .070 * s, 0, q * .25, 0, .043 + f * .012), [.05, .05, .06], MAT.eye, [look[0], look[1], .5 - f * .18, 0]);
        add("lid", trs(q * .044 * s, .865 * s, .070 * s, o.blink ? 1.2 : -.6 - f * .5, q * .25, 0, .046 + f * .012), C.white, MAT.gloss);
    }
    if (o.mouth) add("ball", box(0, .775 * s, .070 * s, .030, .012 + .018 * o.mouth, .02), C.mouth, MAT.gloss);
}

export function alley(t, o = {}) {
    // Дорожки: на них отражается всё
    for (let i = -3; i <= 3; i++) {
        const x = i * 4.4;
        floor("plane", box(x, 0, END / 2 - 1.2, LANE, 1, -END + 5.4), C.white, MAT.lane);
        for (const s of [1, -1]) {
            put("trough", box(x + s * (LANE / 2 + .26), -.01, END / 2 - 1.2, .50, .55, -END + 5.4), [.8, .8, .9]);
            put("box", box(x + s * (LANE / 2 + .69), .02, END / 2 - 1.2, .34, .16, -END + 5.4), [.10, .07, .16], MAT.gloss);
            neon(box(x + s * (LANE / 2 + .69), .112, END / 2 - 1.2, .05, .02, -END + 5.2), i % 2 ? CYAN : PINK, 2.2);
        }
        if (i && !o.empty) HOME.forEach((h, k) => {
            if (hash(i * 13 + k) > .25) put("pin", trs(x + h[0], 0, h[2], 0, k, 0, 1.05), C.white);
        });
        // Приёмник кеглей и панель над ним
        put("slab", box(x, 1.0, END - 3.4, 4.4, 2.4, .1), [.02, .02, .03], MAT.cloth);
        for (const s of [1, -1]) put("box", box(x + s * 2.1, .95, END - 1.4, .22, 1.9, 4), [.12, .06, .22], MAT.gloss);
    }
    floor("plane", box(0, .001, 6, 40, 1, 9), C.white, MAT.carpet);
    neon(box(0, .02, 1.46, 32, .03, .06), GOLD, 2.4);
    // Панель с вывеской
    put("hull", box(0, 3.35, END + .55, 32, 2.9, .2), [.10, .03, .20], MAT.gloss);
    sign(box(0, 3.4, END + .68, 11, 2.7, 1), [0, 0, 1024, 252], 1.5);
    for (let i = 0; i < 26; i++) neon(trs(-15.6 + i * 1.25, i % 2 ? 4.62 : 2.05, END + .72, 0, 0, 0, .11), (i + Math.floor(t * 4)) % 3 ? GOLD : [1, .9, .7], (i + Math.floor(t * 4)) % 3 ? 1.4 : 5);
    for (const s of [1, -1]) rod([-16 * s, 1.92, END + .7], [0, 1.92, END + .7], .035, s > 0 ? PINK : CYAN, 4);
    // Стены, потолок, лампы
    for (const s of [1, -1]) {
        put("hull", box(s * 15.6, 3.2, -5, .2, 7, 32), [.16, .08, .30], MAT.wall, [0, 0, 0, 0]);
        for (let i = 0; i < 3; i++) rod([s * 15.4, 1.0 + i * .34, -22], [s * 15.4, 1.9 + i * .34, 9], .045, [PINK, GOLD, CYAN][i], 3);
    }
    put("hull", box(0, 6.3, -6, 34, .2, 34), [.05, .03, .09], MAT.matte);
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) rod([s * (1.6 + 4.4 * (i % 2)), 6.1, 3 - i * 3.6], [s * (3.4 + 4.4 * (i % 2)), 6.1, 1.6 - i * 3.6], .06, i % 2 ? CYAN : PINK, 3.2);
    put("hull", box(0, 3.2, 10.4, 34, 7, .2), [.12, .06, .24], MAT.wall, [0, 0, 0, 0]);
}
export function alleySigns(g, k) {
    text(g, "★ ВОРДЛИ-БОУЛ ★", 512, 126, 150, "#fff2c4", { fit: 990, line: "#ff2d8a", width: 16 });
}
const LOOK = { ...HALL, mirror: 0, sh: [[0, 1, 0], 4.5] };

/* ================= Страйк ================= */
const START = [[2.35, -.8], [3.2, -8.5], [4.25, END + 1.7]]; // когда где мяч
export const strike = {
    name: "Страйк", T: 8.7, cuts: [2.35, 3.2, 4.25, 6.35],
    signs: alleySigns,
    cues: [
        [.1, s => s.hype(2.2)], [.45, s => s.grunt()], [1.1, s => s.grunt()], [1.62, s => s.whoosh()], [1.98, s => { s.hit(.9); s.fire(3); }], [2.4, s => s.roll(1.8)],
        [3.3, s => s.scream()], [4.3, s => { s.bass(); s.slow(1.4); }], [4.95, s => s.hit(.7)], [5.7, s => { s.boom(1.2); s.crash(); }], [6.4, s => { s.fanfare(); s.cheer(2); }], [7.75, s => s.bonk()]
    ],
    draw(t, k) {
        const L = k.chars, say = i => L[i % L.length], W = { ...LOOK };
        alley(t);
        const z = t < 2.35 ? .4 - Math.max(0, t - 1.98) * 3.2 : t < 3.2 ? lerp(START[0][1], START[1][1], seg(t, 2.35, 3.2)) : t < 4.25 ? lerp(START[1][1], START[2][1], seg(t, 3.2, 4.25)) : START[2][1] - (t - 4.25) * 1.8 - Math.max(0, t - 5.7) * 8;
        const hitAt = 4.25 + 1.2 / 1.8, q = t < 5.7 ? (t - hitAt) * .24 : (5.7 - hitAt) * .24 + t - 5.7; // время разлёта кеглей
        const fire = seg(t, 1.98, 2.3), P = [0, .36, z];
        if (t < 6) {
            put("bowl", trs(...P, z / .36, 0, 0, .36), mix3([.03, .03, .16], [.9, .16, .02], fire), fire ? MAT.rock : MAT.gloss, fire ? [1.3 * fire, 0, 0, 0] : [.2, 0, 0, 0]);
            if (fire) {
                const len = t < 4.25 ? 2.2 : 1.3;
                for (let i = 0; i < 26; i++) {
                    const n = i + t * 30, b = (n % 26) / 26, h = hash(i * 3.7 + Math.floor(n / 26));
                    puff([P[0] + (h - .5) * .5 * (.5 + b), P[1] + .06 + (hash(h * 77) - .3) * .5 * (.4 + b), z + b * len], .25 * (1.15 - b * .6), [.2, .15, .15], .62 * fire * (1 - b) * Math.min(1, b * 9), PUFF.smoke, h * 6, h * 10, 1.05 - b);
                }
                puff(P, 1.4, [1, .40, .08], .30 * fire, PUFF.glow);
                light([0, .8, z + .2], [5.5, 2.1, .5], 5);
                for (let i = 0; i < 3; i++) sparks((t * 1.8 + i / 3) % 1 * .6, P, 2.2, { n: 9, seed: Math.floor(t * 1.8 + i / 3) * 9 + i * 40, g: 5, size: .07 });
            }
        }
        /* Кегли */
        const alarm = seg(t, 3.35, 3.7);
        if (t > 2.3) HOME.forEach((h, i) => {
            const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), dt = q - row * .03 - Math.abs(h[0]) * .02;
            if (dt <= 0) {
                const sh = alarm * Math.sin(t * 46 + i * 2) * .02, side = i % 3 - 1;
                return pin(trs(h[0] + sh, 0, h[2], 0, sh * 3 + alarm * side * .3 * Math.sin(t * 5 + i), sh * 2), say(i), { fear: alarm, look: [side * .15 * Math.sin(t * 6 + i), .02], mouth: alarm * (.6 + .4 * Math.sin(t * 30 + i)), blink: !alarm && (t * 3 + i) % 4 < .25 });
            }
            const a = Math.atan2(h[0] + (hash(i) - .5) * .3, -.55), v = [Math.sin(a) * (2.0 + hash(i * 3) * 2.4), 3.6 + hash(i * 5) * 3.2, -1.2 - hash(i * 7) * 1.4 + (i % 3 === 0 ? 5 : 0)];
            const p = toss([h[0], .5, h[2]], v, dt, { floor: .16, e: .45 }), w = dt * (4 + hash(i * 9) * 6), m = mul(trs(...p, w, hash(i * 11) * 6 * dt, w * .7), trs(0, -.5, 0));
            pin(m, say(i), { fear: 1, mouth: 1, look: [Math.sin(w) * .2, .1] });
        });
        if (q > 0) for (let i = 0; i < 3; i++) sparks(q * 1.6 - i * .05, [0, .5, END + .1], 3.4, { n: 26, seed: i * 60, g: 3, size: .06, c: [7, 4, 1.4] });
        if (t > 5.7) {
            blast(t - 5.7, [0, .6, END - .6], 1.5, { seed: 5, n: 34 });
            light([0, 1.4, END + .3], [8, 3.4, 1].map(v => v * Math.exp(-(t - 5.7) * 3)), 9);
        }

        if (t < 2.35) {
            /* Рекс у дорожки: лапки не достают, зато есть хвост */
            const reach = Math.sin(seg(t, 0, .85) * Math.PI) + Math.sin(seg(t, .85, 1.42) * Math.PI), turn = ease(t, 1.42, 1.72), whip = seg(t, 1.72, 2.08);
            const a = mix({ ...R.stand(t), look: [0, 0] }, { t, y: -.30, lean: .62, bend: .20, neck: [0, .10], head: [0, .25, 0], hl: [-.06, -.26 + Math.sin(t * 40) * .02, .20], hr: [-.06, -.26 - Math.sin(t * 40) * .02, .20], jaw: .25, tongue: .5, tail: [0, .5], look: [0, -.2] }, reach);
            const p = mix(a, { t, y: -.10, lean: .10, tail: [lerp(-1.1, 1.3, smooth(whip)), .05], neck: [lerp(.7, -.5, smooth(whip)), -.05], jaw: .5, wag: .05 }, turn);
            rex(trs(-.15 + turn * .5, 0, 2.35, 0, Math.PI - turn * 2.65), p, { shades: 1, chain: 1 });
            tiles(k.word, { k: .62, spot: (i, n) => [(i < n / 2 ? -1 : 1) * (2.6 + (i % Math.ceil(n / 2)) * .95), 0, 2.6 + (i % 2) * .5, Math.PI + (i < n / 2 ? -.5 : .5)], pose: i => tileMoves.cheer(t, i) });
            const c = fly(t, [[0, [-2.2, .55, -1.7], [0, 1.05, 1.6], .40, .05], [1.45, [-1.4, .62, -1.3], [0, 1.0, 1.7], .40, 0], [2.35, [-.9, .5, -2.8], [.1, .85, 1.2], .46, -.06]]);
            return { cam: quake(c, t, .06 * fade(t, 1.98, .4)), world: { ...W, sun: [-.55, .62, -.65], sh: [[0, .8, 1.4], 3.8] }, focus: [3.3, .9] };
        }
        W.sh = [[0, .6, z - 1], 4.2];
        if (t < 3.2) {
            const u = seg(t, 2.35, 3.2);
            return { cam: quake(cam([lerp(.55, -.5, u), lerp(.30, .55, u), z - lerp(1.9, 2.5, u)], [0, .45, z + 2], .50, lerp(.12, -.10, u)), t, .02), world: { ...W, sun: [-.5, .7, -.5] }, focus: [2, .5], post: { zoom: .10, ca: 1.6 } };
        }
        if (t < 4.25) {
            const u = seg(t, 3.2, 4.25);
            return { cam: quake(cam([lerp(-1.15, -.75, u), .62, END + lerp(2.1, 1.75, u)], [.12, .62, END - .7], .40, -.05), t, .035 * u), world: { ...W, sun: [-.5, .55, .8], sh: [[0, .7, END], 3] }, focus: [2.1, .8] };
        }
        if (t < 6.35) {
            const u = seg(t, 4.25, 6.5), a = lerp(-.95, .62, u * .55 + smooth(u) * .45), r = lerp(2.9, 3.7, u);
            const c = cam([Math.sin(a) * r * .8, lerp(.45, 1.35, u), END - .4 + Math.cos(a) * r], [0, lerp(.6, .95, u), END - .5], .42, .12 * Math.sin(a));
            return { cam: quake(c, t, .10 * fade(t, 5.7, .7)), world: { ...W, sun: [-.5, .6, .75], sh: [[0, 1, END - .3], 3.6] }, focus: [r, .7], post: { ca: 1.8, flash: .35 * fade(t, 5.71, .16), ring: [.5, .45, (t - 5.7) * 1.4, t > 5.7 ? Math.max(0, 1 - (t - 5.7) * 1.6) : 0] } };
        }
        /* Победа */
        const u = t - 6.35, B = rex(trs(0, 0, .9, 0, Math.sin(t * 1.5) * .15), R.joy(t), { shades: clamp(1.2 - u), chain: 1 });
        flank(k.word, t);
        const top = at(B.head, [0, .45, .1]), fall = toss([.1, 6, 1.2], [0, 0, 0], u - .35, { floor: top[1] + .05, e: .25 });
        pin(trs(fall[0], fall[1], top[2], 0, 0, u < 1.4 ? Math.sin(u * 9) * .5 : Math.sin(t * 6) * .10), say(0), { blink: u > 1.4, mouth: .4 });
        for (let i = 0; i < 14; i++) {
            const p = toss([(hash(i) - .5) * 9, 4 + hash(i * 3) * 5, -1.5 - hash(i * 5) * 4], [0, 0, .4], u, { floor: .15, e: .4 }), w = p[1] > .16 ? t * 5 + i : 1.55;
            pin(mul(trs(...p, w, i * 2, 0), trs(0, -.45, 0)), say(i), { blink: 1 });
        }
        confetti(u, { n: 90, w: 8, d: 5, h: 5.5, spread: 2 });
        const c = fly(t, [[6.35, [1.7, .5, 5.0], [0, 1.45, 1], .46, .08], [8.7, [-.7, 1.1, 6.2], [0, 1.55, 1], .42, -.03]]);
        return { cam: c, world: { ...W, sun: [-.45, .62, .75], sh: [[0, 1.2, 1], 4.2] }, focus: [5, .7] };
    },
    ink(e, t) {
        e.title("СТРАЙК!", .5, .2, t - 5.76, 15, { from: 5.76, out: 6.4, rot: -.05 });
    }
};
// Плитки слова по бокам от героя: слово читается слева направо
export function flank(word, t, o = {}) {
    const n = word.length, half = Math.floor(n / 2), w = K.view.w, step = (o.step || .92) * (.3 + .7 * w ** 2) * Math.min(1, 2 / (Math.ceil(n / 2) - 1)), gap = (o.gap || 1.35) * (.4 + .6 * w);
    tiles(word, { k: (o.k || .68) * Math.min(1, .1 + w), root: o.root, col: o.col, spot: i => {
        const s = i < half ? -1 : 1, j = i < half ? half - 1 - i : i - half;
        return [s * (gap + j * step), 0, (o.z ?? 1.3) - j * .22, -s * (o.turn ?? .22)];
    }, pose: i => (o.move || tileMoves.cheer)(t, i) });
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

/* ================= Мимо кассы ================= */
const BONK = 2.05, SIDE = LANE / 2 + .26;
export const gutter = {
    name: "Мимо кассы", T: 10.4, cuts: [2.9, 5.9, 7.8],
    signs: alleySigns,
    cues: [
        [.1, s => s.hype(1.6)], [.62, s => { s.whoosh(); s.hit(.6); }], [1.0, s => s.whistleDown(1.0)], [BONK, s => { s.bonk(); s.boing(); }], [2.55, s => s.clunk()],
        [3.0, s => s.creak(.9)], [4.4, s => s.whoosh()], [4.62, s => s.whistleUp(.3)], [5.0, s => s.creak(.5)], [5.52, s => s.clunk()],
        [6.25, s => s.laugh(9, 1.15)], [6.6, s => s.laugh(9, .9)], [7.15, s => s.clatter()], [7.3, s => s.gasp()], [7.95, s => s.womp()], [8.95, s => s.thud()], [9.72, s => s.bonk()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...LOOK };
        alley(t);
        const ball = (p, a) => put("bowl", trs(...p, a, .4, 0, .36), [.03, .03, .16], MAT.gloss, [.2, 0, 0, 0]);
        if (t < 2.9) {
            /* Бросок: шар ушёл строго вверх */
            const whip = smooth(seg(t, .45, .80)), back = ease(t, .95, 1.25), hit = t - BONK, seek = lerp(0, .75, ease(t, 1.12, 1.24)) - 1.5 * ease(t, 1.45, 1.58) + .75 * ease(t, 1.74, 1.82), shrug = ease(t, 1.12, 1.25) * (1 - ease(t, 1.72, 1.82)), sq = hit > 0 ? Math.exp(-hit * 5) : 0, up = ease(t, 1.82, 1.95) * (hit > 0 ? 0 : 1);
            const a = { t, y: -.10, lean: .10, tail: [lerp(-1.1, 1.3, whip), .05 + whip * .5], neck: [lerp(.7, -.5, whip), -.05], jaw: .5, wag: .05 };
            const b = { ...R.stand(t), jaw: .10, head: [seek, .06 - up * .42, seek * .22], look: [seek * .3, 0], neck: [seek * .35, .06 - up * .25], hl: [.08 + shrug * .16, .06 + shrug * .10, .24], hr: [.08 + shrug * .16, .06 + shrug * .10, .24], tail: [.3, .25] };
            const c = { t, y: -.06 - sq * .28, bend: sq * .3, neck: [Math.sin(t * 5) * .10, .10 + sq * .5], head: [Math.sin(t * 6) * .16, .05 + sq * .3, Math.cos(t * 6) * .16], jaw: .30, tongue: .8, open: .3, blink: hit < .12 ? 1 : .35, look: [Math.cos(t * 9) * .25, Math.sin(t * 9) * .25], angry: -.6, hl: [.06, -.10, .2], hr: [.06, -.10, .2] };
            const B = rex(trs(.35 - back * .35, 0, 2.35, 0, lerp(PI2(-2.65), Math.PI, back)), hit > 0 ? c : mix(a, b, back), { shades: hit > 0 ? .35 : 1, chain: 1 });
            const top = at(B.head, [0, .62, .05]), u = clamp((t - .72) / (BONK - .72));
            if (t < .72) ball([.1, .36, lerp(.9, .5, whip)], 0);
            else if (hit < 0) ball([lerp(.1, top[0], u), lerp(.4, 2.86, u) + 4 * 4.6 * u * (1 - u), lerp(.5, 2.3, u)], t * 9);
            else ball(toss([0, 2.75, 2.2], [1.95, 2.3, -2.7], hit, { floor: .36, e: .35, drag: .2 }), t * 6);
            if (hit > 0) for (let i = 0; i < 6; i++) {
                const q = t * 5 + i / 6 * TAU;
                put("ball", trs(top[0] + Math.cos(q) * .46, top[1] + .02 + Math.sin(q * 2) * .05, top[2] + Math.sin(q) * .40, 0, 0, 0, .055), GOLD, MAT.glow, [4, 0, 0, 0]);
            }
            tiles(k.word, { k: .62, spot: (i, n) => [(i < n / 2 ? -1 : 1) * (2.6 + (i % Math.ceil(n / 2)) * .95), 0, 2.6 + (i % 2) * .5, Math.PI + (i < n / 2 ? -.5 : .5)], pose: i => hit > 0 ? { ...tileMoves.panic(t, i), y: 0 } : t > .8 ? { ...tileMoves.stand(t, i), look: [0, .3], hl: [.1, -.3, .1], hr: [.1, -.3, .1] } : tileMoves.cheer(t, i) });
            return { cam: quake(fly(t, [[0, [-2.0, .55, -2.0], [0, 1.15, 1.6], .42, .05], [1.0, [-1.2, .6, -2.2], [.05, 1.45, 1.8], .46, 0], [2.9, [-.7, .7, -1.7], [.15, 1.35, 1.8], .44, -.04]]), t, .06 * fade(t, BONK, .4)), world: { ...W, sun: [-.55, .62, -.65], sh: [[0, .8, 1.4], 3.8] }, focus: [4, .8] };
        }
        if (t < 5.9) {
            /* Шар ползёт по жёлобу. Рекс тянет его взглядом, потом выдувает на край дорожки… почти */
            const u = t - 2.9, z = -4.1 - u * .42, w = Math.sin(t * 3.4), EDGE = LANE / 2 + .02;
            const near = ease(t, 3.75, 4.1), inh = ease(t, 3.95, 4.3) * (1 - ease(t, 4.36, 4.46)), blow = ease(t, 4.36, 4.46) * (1 - ease(t, 4.9, 5.0)), hope = ease(t, 4.92, 5.08) * (1 - ease(t, 5.42, 5.5)), sad = ease(t, 5.5, 5.62);
            const climb = ease(t, 4.52, 4.92), fall = inQ(seg(t, 5.34, 5.52)), rock = climb * (1 - fall) * Math.sin((t - 4.92) * 15) * .05, on = climb * (1 - fall), after = t - 5.52;
            const p = [lerp(SIDE, EDGE, on) + rock, lerp(.15, .40, on) + (after > 0 ? Math.abs(Math.sin(after * 16)) * .10 * Math.exp(-after * 9) : 0), z];
            ball(p, z / .36 + rock * 4);
            const pull = { t, y: -.12, side: .40 + w * .12, lean: .18, neck: [.42, -.05], head: [.30, .08, .32], jaw: .35, tongue: .3, open: 1, angry: -1, look: [-.25, -.15], hl: [-.06, -.02 + w * .06, .30], hr: [.28, .02 + w * .06, .12], tail: [-.9, .2], fl: [.20, 0, 0, 0], fr: [.02, .16 + w * .05, 0, 0] };
            const fill = { t, y: -.02, lean: -.12, neck: [0, .02], head: [0, .10, 0], jaw: .55, open: .5, hl: [.22, .10, .10], hr: [.22, .10, .10], tail: [0, -.1] };
            const puffs = { t, y: -.16, z: .10, lean: .34, neck: [0, .16], head: [Math.sin(t * 46) * .02, .10, 0], jaw: .16, open: .25, angry: -1, hl: [-.02, -.08, -.10], hr: [-.02, -.08, -.10], tail: [0, .5] };
            const wish = { t, y: -.02 + Math.abs(Math.sin(t * 14)) * .03, lean: .16, neck: [0, .06], head: [0, .10, .12], jaw: .28, open: 1, angry: .7, look: [-.05, -.2], hl: [-.10, .16, .24], hr: [-.10, .16, .24], tail: [Math.sin(t * 16) * .4, .4] };
            const down = { t, y: -.14, lean: .20, bend: .12, neck: [0, .20], head: [0, .14, -.06], jaw: .75, open: 1, angry: .8, look: [-.05, -.2], hl: [.04, -.24, .02], hr: [.04, -.24, .02], tail: [0, -.2] };
            let q = mix(pull, fill, near); q = mix(q, puffs, blow); q = mix(q, wish, hope); q = mix(q, down, sad);
            const step = near * (1 - near) * 4;
            const B = rex(trs(lerp(-.35, .42, near), step * .10, z + 2.15, 0, Math.PI - near * .5), q, { shades: null, chain: 1 });
            // Струя воздуха от морды к шару
            const mouth = at(B.head, [0, .10, .75]);
            if (blow > .05) for (let i = 0; i < 12; i++) {
                const v = (t * 3.2 + i / 12) % 1;
                puff([lerp(mouth[0], p[0], v) + Math.sin(i * 7) * .12 * v, lerp(mouth[1], p[1] + .1, v) + Math.cos(i * 5) * .12 * v, lerp(mouth[2], p[2] + .2, v)], .06 + v * .16, [.8, .9, 1.05], .42 * blow * Math.sin(v * Math.PI), PUFF.smoke, i, i);
            }
            return { cam: fly(t, [[2.9, [.55, 1.15, -8.0], [.55, .95, -2.6], .40, .04], [4.3, [.75, 1.10, -7.9], [.75, 1.08, -3.0], .41, 0], [5.0, [1.0, .95, -7.8], [.85, 1.05, -3.4], .40, -.03], [5.9, [.95, .95, -8.0], [.80, 1.05, -3.4], .40, 0]]), world: { ...W, sun: [-.5, .7, -.5], sh: [[.6, .8, z + 1.3], 3.6] }, focus: [3.6, .5] };
        }
        if (t < 7.8) {
            /* Кегли провожают его глазами — и их накрывает */
            const u = t - 5.9, z = END + 1.6 - u * 1.5, lol = seg(t, 6.2, 6.5), drop = t - 7.15, shock = drop > .1 ? 1 : 0;
            ball([SIDE, .15, z], z / .36);
            HOME.forEach((h, i) => {
                const yaw = Math.atan2(SIDE - h[0], z - h[2]), turn = shock ? 0 : clamp(yaw, -1.2, 1.2) * .8, j = lol * (1 - shock), hop = Math.abs(Math.sin(t * 13 + i * 1.7)) * .07 * j;
                let m = trs(h[0], hop, h[2], j * -.10, turn, j * Math.sin(t * 13 + i) * .10);
                if (i === 2 && drop > 0) m = mul(trs(h[0], .10 * seg(drop, 0, .3), h[2], 0, turn, -Math.PI / 2 * inQ(seg(drop, 0, .3)) + Math.sin(drop * 30) * .05 * Math.exp(-drop * 6)), trs(0, 0, 0));
                const at2 = i === 2 ? [0, .1] : [h[0] < HOME[2][0] ? .25 : -.25, -.10];
                pin(m, L[i % L.length], { mouth: shock ? .5 : j * (.7 + .5 * Math.sin(t * 26 + i)), look: shock ? at2 : [0, -.05], fear: shock, blink: j && (t * 2 + i) % 2 < .8 });
                if (j) for (let q = 0; q < 2; q++) {
                    const v = (t * 1.6 + i * .37 + q / 2) % 1, s = q ? 1 : -1;
                    puff([h[0] + s * (.10 + v * .30), .98 + v * .25 - v * v * .55, h[2] + .12], .028, [.7, .88, 1.1], 1 - v, PUFF.drop, 0, 0, .8);
                }
            });
            const v = seg(t, 5.9, 7.8);
            return { cam: quake(cam([lerp(-1.3, -.55, v), lerp(.75, .85, v), END + lerp(2.6, 2.2, v)], [.30, .62, END - .5], .38, lerp(-.05, .02, v)), t, .008 * lol), world: { ...W, sun: [-.5, .55, .8], sh: [[.3, .6, END], 3] }, focus: [2.6, .5] };
        }
        /* Ладонью до лба не достать — значит, лбом об пол */
        const palm = Math.sin(t * 15) * .06, bow = inQ(seg(t, 8.55, 8.95)), dz = t - 8.95, tap = t - 9.72, eye = ease(t, 9.85, 9.95);
        const face = { t, y: -.05, neck: [Math.sin(t * 2) * .05, .22], head: [0, .26, 0], blink: 1, jaw: .05, angry: -1, open: .2, hl: [-.10, .24 + palm, .14], hr: [-.10, .24 - palm, .14], tail: [0, -.05], wag: .04 };
        const flop = { t, y: -.30, z: -.35, lean: 1.02, bend: .22, neck: [0, .36], head: [0, .34, 0], blink: 1, jaw: 0, angry: -1, hl: [.12, -.18, .10], hr: [.12, -.18, .10], fl: [.08, 0, -.30, 0], fr: [.08, 0, -.30, 0], tail: [0, .9] };
        // Приподнял морду, подбородок на полу; шар стукнул — голова качнулась, глаза съехали на шар
        const kick = tap > 0 ? Math.exp(-tap * 6) : 0, peek = { ...flop, bend: .05, neck: [kick * .25, -.46], head: [kick * .3 - eye * .22, -.52, kick * .2], blink: tap > 0 && tap < .1 ? 1 : .35 - eye * .2, look: [-.35 * eye, -.05], angry: .8, jaw: .04, open: .4, tail: [0, .5] };
        rex(trs(0, 0, .5, 0, .25 * (1 - bow)), mix(mix(face, flop, bow), peek, ease(t, 9.22, 9.5)), { shades: null, chain: 1 });
        // Шар вернулся: тихонько подкатился и стукнул по лбу
        if (t > 9.0) { const x = tap < 0 ? lerp(-3.6, -.72, outC(seg(t, 9.0, 9.72))) : -.72 - .16 * outC(seg(tap, 0, .5)); ball([x, .36, 2.05], -x / .36); }
        flank(k.word, t, { move: tileMoves.sad, z: .9, gap: 1.5 });
        if (dz > 0) for (let i = 0; i < 22; i++) {
            const a = i / 22 * TAU, q = dz / 1.1;
            if (q < 1) puff([Math.cos(a) * (.3 + q * 1.3), .08 + q * .2, 1.6 + Math.sin(a) * (.3 + q)], .16 + q * .35, [.55, .45, .60], .55 * (1 - q), PUFF.smoke, a, i);
        }
        return { cam: quake(fly(t, [[7.8, [.9, 1.5, 4.8], [0, 1.45, .6], .36, .05], [8.6, [.5, 1.2, 5.2], [0, 1.3, .6], .38, 0], [9.1, [.3, .9, 5.6], [0, .85, .7], .38, 0], [10.4, [.1, .95, 5.9], [0, .9, .7], .38, 0]]), t, .06 * fade(t, 8.95, .4)), world: { ...W, sun: [-.45, .62, .75], sh: [[0, 1, .8], 4.2] }, focus: [5, .5] };
    },
    ink(e, t) {
        e.title("МИМО КАССЫ", .5, .16, t - 9.0, 11, { from: 9.0, rot: -.03, cols: ["#fff", "#d8c7ff", "#8f6bff"], side: "#2c1a5e" });
    }
};
const PI2 = a => Math.PI + a;
