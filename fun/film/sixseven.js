/* «Сикс севен»: на доске пример, ответ — 67, и Рекса прорывает */
import { rex, man } from "./actors.js";
import { rexMoves as R, mix } from "./moves.js";
import { sparks } from "./scene.js";
import * as K from "./kit.js";
const { plain, TAU, clamp, lerp, smooth, seg, ease, outC, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, fly, quake, fade, toss, tileMoves, tile, rod, confetti, sign, text, HALL, DAY } = K;
const { box, trs, mul, at } = M;
const { sin, abs, max, min, PI, sign: dirOf } = Math;
const ONE = [1, 1, 1];

const YELL = 4.75, ALL = 8.0, TWITCH = 9.05;
const BEAT = .42;                            // столько рука идёт вверх; музыка в sound.js в том же темпе
const RED = [.84, .04, .10], BLUE = [.04, .24, .84];
const LESSON = { ...DAY, sun: [-.55, .62, .56], sunC: [2.2, 1.95, 1.6], up: [.34, .34, .38], dn: [.26, .20, .14], rimA: [.45, .32, .18], rimB: [.14, .22, .36], fog: [.70, .72, .66, .008], sky: { top: lin(0xbcd3c4), mid: lin(0xbcd3c4), low: lin(0xbcd3c4), land: lin(0x8a7a5a), sun: [.3, .25, .15] }, expo: .82, sh: [[0, 1.2, 0], 5.2] };
const ARENA = { ...HALL, sun: [.20, .60, .80], sunC: [1.9, 1.8, 1.7], up: [.26, .22, .36], dn: [.20, .10, .22], rimA: [1.2, .12, .25], rimB: [.10, .40, 1.3], sh: [[0, 1.6, 0], 5], mirror: 0 };

// Жест «весы»: q = 1 — вверху рука с шестёркой (правая у героя, слева для зрителя), q = −1 — с семёркой
const swing = t => {
    const s = sin((t - YELL) / BEAT * PI);
    return dirOf(s) * abs(s) ** .55;
};

/* ---- Класс ---- */
function chalkboard(g, y, sum, done) {
    g.save();
    g.beginPath();
    g.rect(0, y, 1024, 440);
    g.clip();
    g.fillStyle = "#234a3d";
    g.fillRect(0, y, 1024, 440);
    for (let i = 0; i < 60; i++) {           // разводы от тряпки
        g.strokeStyle = `rgba(214,236,224,${.015 + hash(i) * .035})`;
        g.lineWidth = 20 + hash(i * 3) * 50;
        g.beginPath();
        g.moveTo(hash(i * 5) * 1024, y + hash(i * 7) * 440);
        g.quadraticCurveTo(hash(i * 11) * 1024, y + hash(i * 13) * 440, hash(i * 17) * 1024, y + hash(i * 19) * 440);
        g.stroke();
    }
    text(g, "6 июля. Классная работа", 512, y + 52, 40, "#cfe6da", { weight: 700 });
    text(g, sum, 512, y + 218, 190, "#f6fbf4", { fit: 900 });
    g.strokeStyle = "#9fd0b8";
    g.lineWidth = 6;
    g.beginPath();                           // треугольник и синусоида в углах
    g.moveTo(70, y + 400);
    g.lineTo(150, y + 400);
    g.lineTo(70, y + 340);
    g.closePath();
    for (let x = 0; x <= 170; x += 5) g[x ? "lineTo" : "moveTo"](800 + x, y + 372 + sin(x / 15) * 22);
    g.stroke();
    if (done) {
        text(g, "5+", 512, y + 366, 96, "#ff6a5c");
        g.strokeStyle = "#ff6a5c";
        g.lineWidth = 8;
        g.beginPath();
        g.ellipse(512, y + 364, 92, 58, -.08, .2, TAU + .5);
        g.stroke();
    }
    g.fillStyle = "#234a3d";                 // мел крошится
    for (let i = 0; i < 2600; i++) g.fillRect(hash(i * 3.3) * 1024, y + hash(i * 5.7) * 440, 2, 2);
    g.restore();
}
// Длинная общая парта: их число не зависит от слова
function bench(x, z, len, a = 0) {
    const D = trs(x, 0, z, 0, a), add = (n, m, c, mat, ex) => put(n, mul(D, m), c, mat, ex), count = Math.max(1, Math.round(len / 1.3));
    add("box", box(0, .62, 0, len, .055, .58), lin(0xd8a468), MAT.wood);
    for (const s of [1, -1]) for (const z2 of [-.20, .20]) add("limb", box(s * (len / 2 - .10), 0, z2, .024, .62, .024), C.steel, MAT.metal);
    for (let i = 0; i < count; i++) {
        const q = (i - (count - 1) / 2) * 1.3;
        add("box", box(q, .655, .04, .46, .014, .32, 0, .08 - hash(i + x) * .3), [.86, .86, .82], MAT.matte);
        add("limb", mul(trs(q + .35, .665, -.05, 0, .5), box(0, 0, 0, .014, .26, .014, PI / 2)), C.yellow, MAT.gloss);
    }
}
function desk(x, z, a = 0, y = 0) {
    const D = trs(x, y, z, 0, a), add = (n, m, c, mat, ex) => put(n, mul(D, m), c, mat, ex);
    add("box", box(0, .62, 0, 1.02, .055, .58), lin(0xd8a468), MAT.wood);
    for (const s of [1, -1]) {
        add("limb", box(s * .43, 0, -.20, .024, .62, .024), C.steel, MAT.metal);
        add("limb", box(s * .43, 0, .20, .024, .62, .024), C.steel, MAT.metal);
    }
    add("box", box(-.02, .655, .04, .46, .014, .32, 0, .08), [.86, .86, .82], MAT.matte);
    add("limb", mul(trs(.33, .665, -.05, 0, .5), box(0, 0, 0, .014, .26, .014, PI / 2)), C.yellow, MAT.gloss);
}
// Стены, пол, окна. back = 1 — задняя стена класса, без доски
function room(t, back = 0, done = 0) {
    put("plane", box(-2, 0, 1, 22, 1, 14), [.62, .42, .25], MAT.wood, [1.4, 0, 0, 0]);
    put("hull", box(-2, 4, -5.1, 22, 8.4, .2), [.78, .80, .66], MAT.wall);
    put("hull", box(-2, .60, -4.97, 22, 1.2, .06), [.34, .52, .46], MAT.gloss);
    put("box", box(-2, 1.22, -4.95, 22, .07, .09), C.white, MAT.gloss);
    put("hull", box(7.4, 4, .4, .2, 8.4, 11), [.78, .80, .66], MAT.wall);
    put("hull", box(7.27, .60, .4, .06, 1.2, 11), [.34, .52, .46], MAT.gloss);
    for (const x of back ? [-5.2, 5.0] : [-5.4]) {
        put("lamp", box(x, 3.1, -4.93, 2.3, 2.4, .05), [.74, .88, 1], MAT.glow, [1.35, 0, 0, 0]);
        for (const [dx, y, w, h] of [[0, 4.34, 2.6, .14], [0, 1.86, 2.7, .16], [-1.2, 3.1, .13, 2.5], [1.2, 3.1, .13, 2.5], [0, 3.1, .08, 2.4], [0, 3.1, 2.3, .08]]) put("box", box(x + dx, y, -4.88, w, h, .14), C.white, MAT.gloss);
    }
    /* Часы: шесть ноль семь */
    const H = trs(back ? 0 : 4.1, 4.15, -4.92, PI / 2), hand = (a, l, w) => put("box", mul(trs(back ? 0 : 4.1, 4.15, -4.80, 0, 0, -a), box(0, l / 2, 0, w, l, .02)), C.black, MAT.gloss);
    put("tube", mul(H, box(0, 0, 0, .46, .10, .46)), lin(0xb3402c), MAT.gloss);
    put("tube", mul(H, box(0, .04, 0, .40, .08, .40)), [.86, .85, .80], MAT.matte);
    hand((6 + 7 / 60) / 12 * TAU, .20, .045);
    hand(7 / 60 * TAU, .32, .03);
    if (back) {
        // Рисунки на стене
        for (let i = 0; i < 6; i++) put("box", box(-2.9 + i * 1.16 + (i > 2 ? .1 : 0), 2.3 + (i % 2) * .24, -4.94, .72, .90, .02, 0, 0, (hash(i) - .5) * .14), [[.95, .55, .45], [.45, .70, .95], [.95, .82, .40], [.60, .85, .55], [.85, .60, .90], [.50, .85, .85]][i], MAT.matte);
        return;
    }
    put("box", box(0, 2.72, -4.96, 5.7, 2.62, .10), lin(0x9a6636), MAT.wood);
    sign(box(0, 2.72, -4.90, 5.4, 2.32, 1), [0, done ? 440 : 0, 1024, 440]);
    put("box", box(0, 1.42, -4.82, 5.5, .06, .22), lin(0x9a6636), MAT.wood);
    for (const [x, c] of [[-.9, C.white], [-.7, C.pink], [1.3, C.yellow]]) put("limb", mul(trs(x, 1.475, -4.78, 0, 0, PI / 2), box(0, 0, 0, .022, .15, .022)), c, MAT.matte);
    put("box", box(.4, 1.50, -4.80, .34, .11, .15), lin(0x46596a), MAT.cloth);
    /* Стол учителя: глобус, яблоко, книги */
    put("box", box(4.6, .86, -3.2, 2.3, .09, 1.0), lin(0x8a5a30), MAT.wood);
    put("box", box(4.6, .42, -3.2, 2.1, .82, .84), lin(0x9d6a3a), MAT.wood);
    put("ball", trs(5.3, 1.36, -3.2, .4, t * .6, 0, .34), ONE, MAT.planet);
    put("tube", box(5.3, .90, -3.2, .16, .10, .16), C.gold, MAT.metal);
    put("ball", box(3.85, 1.00, -2.95, .11, .10, .11), C.red, MAT.gloss);
    for (let i = 0; i < 3; i++) put("box", box(4.45, .95 + i * .09, -3.25, .60, .085, .44, 0, i * .22, 0), [C.blue, C.red, C.ok][i], MAT.leather);
}
// Учитель: очки, жилетка, галстук
function teacher(root, p, o = {}) {
    const B = man(root, p, {
        shirt: lin(0x7a5a34), pants: lin(0x3a3a48), ...o, hat: head => {
            for (const s of [1, -1]) {
                head("hoop", mul(trs(s * .098, .325, .278, PI / 2 - .05), box(0, 0, 0, .092, .10, .092)), C.black, MAT.gloss);
                head("limb", mul(trs(s * .188, .335, .270, PI / 2 - .1, 0, 0), box(0, -.24, 0, .010, .24, .010)), C.black, MAT.gloss);
            }
            head("limb", mul(trs(-.018, .335, .285, 0, 0, -PI / 2), box(0, 0, 0, .010, .036, .010)), C.black, MAT.gloss);
        }
    });
    put("ball", mul(B.chest, box(0, .39, .205, .035, .035, .03)), C.red, MAT.cloth);
    put("cone", mul(B.chest, box(0, .16, .235, .048, .23, .02)), C.red, MAT.cloth);
    return B;
}

/* ---- Живая цифра ---- */
function digit(ch, m, col, t, o = {}) {
    plain(() => put("@" + ch, mul(m, box(0, 0, 0, 1, 1, 1.5)), col, MAT.gloss, [.12, 0, 0, 0]));
    const x0 = ch === "6" ? .02 : 0, wink = (t * .7 + (ch === "6" ? 0 : .5)) % 1 < .06 ? 1 : 0;
    for (const s of [1, -1]) {
        put("ball", mul(m, trs(x0 + s * .15, .57, .06, 0, s * .06, 0, .14)), [.06, .06, .08], MAT.eye, [o.look || 0, .06, .5, 0]);
        put("lid", mul(m, trs(x0 + s * .15, .57, .06, lerp(-.8, 1.25, wink), s * .06, s * .28, .15)), col, MAT.gloss);
    }
}
// Цифры вместо зрачков: шестёрка слева для зрителя
function cipher(B, t, k = 1, k7 = 1) {
    const v = .135 * (1 + .10 * sin(t * 20));
    for (const [ch, s, on, col] of [["6", -1, k, RED], ["7", 1, k7, BLUE]]) if (on > 0) {
        put("ball", mul(B.head, trs(s * .172, .298, .412, 0, 0, 0, .092)), [.92, .91, .86], MAT.gloss);
        plain(() => put("@" + ch, mul(B.head, mul(trs(s * .182, .302, .494, -.06, s * .20), box(0, 0, 0, v * on, v * on, .09))), col, MAT.glow, [1.1, 0, 0, 0]));
    }
}

export const sixseven = {
    name: "Сикс севен", T: 11, cuts: [2.35, YELL, ALL],
    signs(g) {
        chalkboard(g, 0, "42 + 25 = ?");
        chalkboard(g, 440, "42 + 25 = 67", 1);
        g.fillStyle = "#fff";
        g.fillRect(0, 888, 128, 128);
        text(g, "6", 64, 956, 110, "#d42a22");
    },
    cues: [
        [.1, s => s.mumble(1.7)], [.3, s => s.tick()], [.9, s => s.tick()], [1.5, s => s.tick()], [2.1, s => s.tick()], [2.4, s => s.hm()], [2.74, s => s.gasp()], [3.05, s => s.hype(1.7)], [3.2, s => s.creak(1.3)], [4.12, s => s.ding(3)], [4.36, s => s.ding(5)],
        [YELL, s => { s.sixseven(2.0); s.sixBeat(5.9); s.boom(.8); }], [YELL + .1, s => s.paper()], [5.4, s => s.crash()], [ALL, s => s.sixCrowd(5)], [8.2, s => s.mumble(.5)], [TWITCH, s => s.boing()], [9.35, s => s.boing()], [9.66, s => { s.sixCrowd(8); s.cheer(1.2); }]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, w = K.view.w;
        if (t < 2.35) {
            /* Урок. Слово сидит за партами спиной к нам */
            room(t);
            const step = min(1.02, 5.2 / n) * (.45 + .55 * w), nod = sin(t * 8) * .04;
            bench(.28 * w, -1.35, 5.4 * (.45 + .55 * w));
            L.forEach((ch, i) => {
                const x = (i - (n - 1) / 2) * step + .28 * w;
                // Один тянет руку, один списывает, остальные слушают
                const up = i === n - 1 ? seg(t, 1.2, 1.4) : 0, peep = i === 1 ? ease(t, .6, .9) * (1 - ease(t, 1.7, 1.85)) : 0;
                tile(trs(x, .34 + up * abs(sin(t * 9)) * .05, -.70, 0, PI), ch, { t, look: [sin(t * 1.3 + i * 2) * .25, .05], side: sin(t * 2 + i) * .03 - peep * .22, twist: peep * .5 + (1 - peep) * sin(t * 1.1 + i * 3) * .18, hl: [.05, .02 + up * .66, .42 - up * .35], hr: [.05, .02, .42] }, { k: min(.60, step * .74), seed: i, back: 1 });
            });
            const root = trs(3.15, 0, -3.3, 0, -.35, 0, 1.45), T = teacher(root, { t, mouth: .25 + abs(sin(t * 11)) * .5, head: [-.25 + sin(t * 2) * .15, nod, 0], brow: .5, hr: [.16, .10 + sin(t * 3) * .02, .22], palmR: [0, 0, 1], hl: [.06, -.26, .16], flap: sin(t * 5) * .15 });
            const h = at(T.chest, [-.34, .48, .20]);
            rod(h, [1.75 + sin(t * 3) * .10, 2.55 + sin(t * 3 + 1) * .12, -4.72], .018, lin(0xc99a5a), 0, MAT.wood);
            // Рекс клюёт носом: голова падает, дёргается, падает снова
            const drop = t < 1.0 ? smooth(seg(t, .1, .9)) : t < 1.15 ? 1 - outC(seg(t, 1.0, 1.12)) : smooth(seg(t, 1.25, 2.2)), S = rex(trs(-3.0 * (.35 + .65 * w), 0, -.45, 0, PI / 2 + .25), { ...R.stand(t), y: -.05 - drop * .05, neck: [0, .02 + drop * .42], head: [0, .04 + drop * .42, drop * .10], jaw: .04 + drop * .14, blink: t > 1.0 && t < 1.25 ? .2 : 1, tail: [-.3, .1], wag: .04 }, { shades: 0, chain: 1 }), nose = at(S.head, [0, .10, .85]);
            for (let i = 0; i < 3; i++) {
                const v = (t * .7 + i / 3) % 1;
                puff([nose[0] + v * .15, nose[1] + .1 + v * .5, nose[2]], .05 + v * .10, [.75, .88, 1.05], .7 * drop * (1 - v), PUFF.bubble);
            }
            return { cam: fly(t, [[0, [-.6, 2.0, 5.4], [.10, 1.70, -4.0], .42, -.02], [2.35, [-.2, 1.95, 4.7], [.05, 1.68, -4.0], .40, .01]]), world: { ...LESSON, sh: [[0, 1.2, -2], 5.6] }, focus: [7.2, .25] };
        }
        if (t < YELL) {
            /* Он знает ответ. И держится из последних сил */
            room(t, 1);
            const wake = seg(t, 2.72, 2.82), know = ease(t, 2.85, 3.05), hold = smooth(seg(t, 3.0, 4.6)), lit = smooth(seg(t, 4.12, 4.24)), lit7 = smooth(seg(t, 4.36, 4.46)), tr = sin(t * 52) * .022 * hold, reach = ease(t, 3.25, 3.5);
            const p = mix({ ...R.stand(t), y: -.06 - (1 - wake) * .04, neck: [0, .24 * (1 - wake) - .06 * wake], head: [0, .30 * (1 - wake) + .02, .10 * (1 - wake)], open: wake, blink: 1 - wake, jaw: .10, look: [0, 0] }, { t, y: -.05 - hold * .05, lean: .02, neck: [tr * .6, .04 - hold * .08], head: [tr * 1.4, .06 - hold * .06 + tr, tr], jaw: .03 + hold * (.05 + abs(sin(t * 31)) * .05), open: 1, angry: -.9, blink: 0, look: [0, .02], tail: [0, .4 * hold], hl: [lerp(.02, -.12, reach), lerp(-.16, .16, reach) + sin(t * 47) * .012, .22], hr: [lerp(.02, -.12, reach), lerp(-.16, .16, reach) - sin(t * 47) * .012, .22], palm: [0, 0, -1] }, know);
            const B = rex(trs(tr, .10, -.55), p, { shades: 0, chain: 1 });
            cipher(B, t, lit, lit7);
            desk(0, .42);
            for (let i = 0; i < 7; i++) {        // пот градом
                const q = (t * 1.5 + i / 7) % 1, s = i % 2 ? 1 : -1, h = at(B.head, [s * (.22 + q * .28), .34 + q * .22 - q * q * .42, .28]);
                if (hold > .12) puff(h, .055, [.7, .88, 1.1], (1 - q) * hold, PUFF.drop, 0, 0, .8);
            }
            for (const s of [1, -1]) bench(s * (1.30 * (.55 + .45 * w) + .92 * (.4 + .6 * w)), .42, 2.9 * (.4 + .6 * w), -s * .22);
            const half = Math.floor(n / 2), gap = 1.30 * (.55 + .45 * w), step = .92 * (.4 + .6 * w) * min(1, 2 / (Math.ceil(n / 2) - 1));
            L.forEach((ch, i) => {
                const s = i < half ? -1 : 1, j = i < half ? half - 1 - i : i - half, x = s * (gap + j * step), z = -.1 - j * .30;
                tile(trs(x, .38, z, 0, -s * .18), ch, { t, look: [-s * .22 * know + sin(t * 1.5 + i) * .1 * (1 - know), .05], hl: [.10, .02, .34], hr: know ? [.10, .02, .34] : [-.12, .22 + sin(t * 6 + i) * .02, .34], side: (1 - know) * sin(t * 2 + i) * .08 + s * hold * (.10 + (i % 2) * .10), squash: i % 3 === 1 ? hold * .22 : 0, fear: hold * .7 }, { k: .58, seed: i });
            });
            const h = at(B.head, [0, .16, .3]), eye = at(B.head, [0, .30, .48]);
            const c = quake(fly(t, [[2.35, [.5, 1.75, 5.2], [0, 1.35, -.3], .40, 0], [3.0, [.3, 1.95, 4.6], [0, 1.6, -.3], .37, 0], [4.3, [.10, h[1] + .16, 2.9], [0, h[1] + .02, h[2] - .3], .25, 0], [YELL, [0, h[1] + .16, 2.6], [0, h[1] + .03, h[2] - .3], .22, .03]]), t, .010 * hold);
            return { cam: c, world: { ...LESSON, sunC: V.mix(LESSON.sunC, [1.5, 1.2, 1.1], hold), sh: [[0, 1.2, 0], 4.6] }, focus: [Math.hypot(...V.sub(c.e, eye)), .4], post: { ca: 1 + hold } };
        }
        if (t < ALL) {
            /* СИКС СЕВЕЕЕЕН */
            const u = t - YELL, q = swing(t), loud = u < .12 ? 0 : u < .30 ? .62 : u < .62 ? .16 : u < 2.95 ? 1 : lerp(1, .35, seg(u, 2.95, 3.2)), wide = .15 + .85 * w, beat = (u / BEAT) % 1, thump = Math.exp(-beat * 7);
            floor("plane", box(0, 0, -1, 30, 1, 22), [.10, .08, .18], MAT.ceramic, [.8, 1, 0, 0]);
            for (let i = 0; i < 22; i++) {       // лучи за спиной медленно крутятся
                const a = i / 22 * TAU + t * .16;
                put("cone", mul(trs(0, 2.3, -8 - (i % 2) * .06, 0, 0, a), box(0, 17, 0, 2.45, 17, .01, 0, 0, PI)), i % 2 ? [.55, .02, .09] : [.03, .08, .50], MAT.glow, [.5, 0, 0, 0]);
            }
            for (let i = 0; i < 3; i++) put("ripple", mul(trs(0, 2.3, -7.4 + i * .5, PI / 2), box(0, 0, 0, 2.6 + i * 1.2 + thump * .18, 1, 2.6 + i * 1.2 + thump * .18)), [1, .74, .18], MAT.glow, [1.5, 0, 0, 0]);
            /* Парта, на которую он запрыгнул */
            put("box", box(0, .70, .05, 2.0, .09, 1.15), lin(0x8a5a30), MAT.wood);
            for (const s of [1, -1]) put("box", box(s * .85, .34, .05, .10, .68, .95), lin(0x9d6a3a), MAT.wood);
            const hop = abs(sin(u / BEAT * PI)) * .05;
            const B = rex(trs(0, .745, 0), { t, y: -.05 + hop, lean: -.06 * loud, bend: -.06 * loud, side: q * .13, twist: -q * .10, neck: [0, -.02 * loud], head: [-q * .10, .02 * loud, -q * .16], jaw: loud, tongue: loud * .95, shake: loud * .9, open: 1, angry: .5, blink: 0, tail: [q * .8, .35], wag: .12, hl: [.16, .02 - q * .17, .21], hr: [.16, .02 + q * .17, .21], palm: [0, 1, .1], fl: [.10, 0, .05, 0], fr: [.10, 0, .05, 0] }, { shades: 0, chain: 1 });
            cipher(B, t);
            const m = at(B.jaw, [0, .08, .62]);
            for (let i = 0; i < 6; i++) {        // звуковая волна
                const a = (u * 1.5 + i / 6) % 1;
                if (loud > .3 && u > a / 1.5) puff([m[0], m[1], m[2] + .1 + a * .8], .25 + a * 4.6, [1.5, 1.35, 1.0], .42 * min(1, a * 5) * (1 - a) ** 1.5 * loud, PUFF.ring);
            }
            /* Шестёрка и семёрка на «весах» */
            const rise = outC(seg(u, .10, .45)), rise7 = outC(seg(u, .60, .95)), S = 1.6 * (.35 + .65 * w), X = 2.25 * wide, Y = 2.3;
            digit("6", trs(-X, lerp(-1.6, Y + q * .62, rise), .15, 0, .16, .10 + q * .14, S * (1 + thump * .04)), RED, t, { look: .12 });
            if (rise7 > 0) digit("7", trs(X, lerp(-1.6, Y - q * .62, rise7), .15, 0, -.16, -.08 + q * .14, S * (1 + thump * .04)), BLUE, t, { look: -.12 });
            for (let i = 0; i < 34; i++) {       // тетради, карандаши и буквы сдувает на зрителя
                const a = hash(i) * TAU, r = 1.0 + hash(i * 3) * 1.2, f = u - .02 - hash(i * 5) * 1.3, v = 2.6 + hash(i * 7) * 3;
                if (f <= 0 || f > 1.9) continue;
                const p = [Math.cos(a) * (r + f * v * .9), 1.7 + sin(a) * (r * .6 + f * v * .55) - f * f * .5, -1.4 + f * v * 1.5], spin = f * (4 + hash(i * 9) * 5);
                if (p[2] > 5.4) continue;
                if (i % 3 === 0) put("limb", mul(trs(...p, spin, i, spin * .6), box(0, -.25, 0, .035, .5, .035)), [C.yellow, C.red, C.ok][i % 9 / 3 | 0], MAT.gloss);
                else if (i % 3 === 1) put("box", box(...p, .42, .03, .56, spin, i, spin * .7), [C.teal, C.violet, C.near][i % 9 / 3 | 0], MAT.leather);
                else sign(box(...p, .46, .60, 1, sin(spin) * .8, sin(spin * .7) * .7, spin * .2), [0, 888, 128, 128]);
            }
            for (let i = 0; i < 40; i++) {       // линии скорости
                const a = hash(i * 3) * TAU, b = (hash(i) + t * 1.7) % 1, r = 2.6 + hash(i * 7) * 3.4;
                puff([Math.cos(a) * r, 2.1 + sin(a) * r * .8, -6 + b * 11], .30, [1.1, .9, 1.2], .35 * loud, PUFF.spark, a - PI / 2, 0, .05);
            }
            sparks(u, [0, 1.2, .4], 5, { n: 40, seed: 9, size: .07 });
            light([-3.6, 3.6, .8], [2.6, .4, .6], 6);
            light([3.6, 3.6, .8], [.3, .9, 2.8], 6);
            light([0, 3.6, 3.0], [1.7, 1.6, 1.5], 5);
            const c = fly(t, [[YELL, [.35, 3.35, 3.2], [0, 2.85, .3], .34, .05], [YELL + .5, [.15, 3.2, 3.5], [0, 2.8, .2], .37, -.04], [YELL + 1.05, [0, 3.0, 5.3], [0, 2.08, 0], .42, 0], [ALL, [0, 2.9, 4.7 + (1 - w) * 1.4], [0, 2.2, 0], .41, 0]]);
            return { cam: quake({ ...c, z: c.z * (1 - thump * .025), r: c.r + q * .025 }, t, .05 * loud * (1 - seg(u, 0, 3.2) * .5) + .12 * fade(t, YELL, .4)), world: ARENA, focus: [5.6, .25], post: { flash: .22 * fade(t, YELL, .22), ring: [.5, .42, u * 1.2, max(0, 1 - u * 1.3)], ca: 1 + loud * 1.4, zoom: .025 * loud, bloom: .15 } };
        }
        /* Весь класс — и у учителя руки пошли сами */
        const q = swing(t), join = ease(t, 9.56, 9.72), tw = t > TWITCH ? Math.exp(-(t - TWITCH) * 7) * sin((t - TWITCH) * 40) : 0, tw2 = t > 9.35 ? Math.exp(-(t - 9.35) * 7) * sin((t - 9.35) * 40) : 0;
        room(t, 0, 1);
        const step = min(.98, (5.2 - (1 - w) * 6.1) / (n - 1)), kk = min(.66, step * .80);
        L.forEach((ch, i) => {
            const lost = i === 1 && t < 9.0, v = lost ? -swing(t - .1) * .8 : swing(t + (i % 2 ? .03 : -.02) + (i % 3) * .015), x = (i - (n - 1) / 2) * step;
            tile(trs(x, 0, 1.1 - abs(i - (n - 1) / 2) * .08, 0, -x * .05), ch, { t, y: abs(sin((t - YELL) / BEAT * PI)) * .05, side: v * .12, hl: [.26, .06 - v * .26, .24], hr: [.26, .06 + v * .26, .24], palm: [0, 1, .1], look: [lost ? .28 : 0, .08], fear: lost ? .5 : 0 }, { k: kk, seed: i });
        });
        desk(-1.95 * (.55 + .45 * w), -1.1);
        rex(trs(-1.95 * (.55 + .45 * w), .65, -1.1, 0, .14), { t, y: -.05 + abs(sin((t - YELL) / BEAT * PI)) * .05, side: q * .13, twist: -q * .10, neck: [0, -.08], head: [-q * .10, -.10, -q * .16], jaw: .55 + abs(q) * .25, tongue: .6, open: .9, angry: -.2, tail: [q * .8, .35], hl: [.16, .02 - q * .17, .21], hr: [.16, .02 + q * .17, .21], palm: [0, 1, .1] }, { shades: 0, chain: 1 });
        /* Шестёрка и семёрка пляшут у доски */
        for (const [ch, s, col] of [["6", -1, RED], ["7", 1, BLUE]]) digit(ch, trs((ch === "6" ? .15 : 1.35) * (.6 + .4 * w), 1.08 + max(0, -s * q) * .34, -1.9, 0, 0, q * .16, .95), col, t);
        const stare = t < TWITCH ? 0 : t < 9.35 ? 1 : t < 9.56 ? -1 : 0, tx = 2.45 * (.50 + .50 * w);
        const calm = { t, mouth: t < 8.75 ? .15 + abs(sin(t * 13)) * .3 : .12, sad: .8, blink: t < 8.6 ? .75 : 0, head: [sin(t * 5) * .22 * (t < 8.7 ? 1 : 0) + stare * .55, .14 + abs(stare) * .22, 0], brow: stare ? 1 : 0, fear: stare ? .7 : 0, look: [stare * .15, stare ? -.2 : 0], hl: [.12, -.20 + abs(tw) * .22, .14], hr: [.12, -.20 + abs(tw2) * .22, .14], palm: [0, 1, .1] };
        const joy = { t, y: abs(sin((t - YELL) / BEAT * PI)) * .04, side: q * .13, mouth: .85, smile: 1, brow: 1, head: [-q * .12, -.10, -q * .16], hl: [.16, .02 - q * .17, .20], hr: [.16, .02 + q * .17, .20], palm: [0, 1, .1], flap: q * .8, look: [0, 0] };
        teacher(trs(tx, 0, .25, 0, -.18, 0, 1.55), mix(calm, joy, join));
        confetti(t - 9.6, { n: 90, w: 8, d: 5, h: 5.2, spread: 1.4 });
        light([0, 3.6, 3.4], [1.6, 1.45, 1.3], 8);
        return { cam: quake(fly(t, [[ALL, [-.5, 1.7, 6.8], [-.1, 1.60, -1], .43, .02], [TWITCH, [.35, 1.65, 6.0], [.45, 1.55, -.6], .40, 0], [9.56, [.45, 1.65, 5.8], [.5, 1.55, -.5], .40, 0], [10.9, [0, 1.75, 6.8], [0, 1.72, -1], .43, 0]]), t, .02 * join), world: { ...LESSON, sh: [[0, 1.2, 0], 5.2] }, focus: [6, .3], post: { bloom: .16 } };
    },
    ink(e, t) {
        e.label("Сколько будет 42 + 25?", .60, .12, t - .45, 4.4, { len: 1.75, tail: 1.2 });
        e.label("Только не говори это…", .5, .10, t - 3.1, 4.4, { len: .85, bg: "#e8eefc" });
        e.label("ТОЛЬКО НЕ ГОВОРИ…", .5, .10, t - 4.02, 5.2, { len: .6, bg: "#e8eefc" });
        e.title("СИКС", .5, .86, t - YELL - .10, 15, { from: YELL + .10, out: YELL + .60, rot: -.05, cols: ["#fff", "#ff9aa6", "#ff2d4a"], side: "#5e0a18" });
        // Буква «Е» растёт, пока он кричит
        const long = clamp((t - YELL - .84) / 2.0);
        if (t < ALL - .02) e.title("СЕВ" + "Е".repeat(1 + Math.round(long * 11)) + "Н!", .5, .86, t - YELL - .62, 15, { from: YELL + .62, out: ALL - .12, rot: .03 * sin(t * 9), cols: ["#fff", "#9fd0ff", "#2f7bff"], side: "#0a2260" });
        e.label("Ну вот, опять…", .74, .26, t - 8.12, 4.2, { len: .85, tail: .6 });
        e.title("СИКС СЕВЕН!", .5, .12, t - 9.66, 11, { from: 9.66, rot: -.03, cols: ["#fff", "#ffe14d", "#ff5a3c"], side: "#5a1a3a" });
    }
};
