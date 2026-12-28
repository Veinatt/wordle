/* Проигрыши: похороны, «Потрачено», гонка */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import { car } from "./triumph.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, rain, sign, text, own, DAY, DUSK } = K;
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
    own(() => sign(mul(GRAVE, box(0, .84, .094, .84, .76, 1)), [0, 0, 512, 464]));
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
// Цветок: стебель от начала координат вверх; wilt — повесил голову
function flower(m, wilt = 0) {
    const h = [sin(wilt * 1.3) * .16, .20 + cos(wilt * 1.3) * .16, 0];
    put("limb", mul(m, limb([0, 0, 0], [0, .20, 0], .012)), C.green, MAT.cloth);
    put("limb", mul(m, limb([0, .20, 0], h, .012)), C.green, MAT.cloth);
    const H = mul(m, trs(...h, 0, 0, -wilt * 1.5));
    for (let i = 0; i < 6; i++) put("ball", mul(H, box(cos(i / 6 * TAU) * .062, sin(i / 6 * TAU) * .062, 0, .042, .042, .020)), C.pink, MAT.cloth);
    put("ball", mul(H, box(0, 0, .012, .034, .034, .026)), C.yellow, MAT.cloth);
}
// Плитки стоят справа от могилы полукругом, на телефоне — в ряд перед ней. → [x, z, поворот, размер]
function mournSpot(i, n) {
    if (K.view.w < 1) {
        const step = min(.66, 2.5 / (n - 1));
        return [(i - (n - 1) / 2) * step + .15, 2.0 - abs(i - (n - 1) / 2) * .06, -(i - (n - 1) / 2) * .08, min(.60, step * .88)];
    }
    const u = i / (n - 1);
    return [lerp(1.30, n > 5 ? 4.1 : 3.8, u), .10 + u * u * 1.0, lerp(-.25, -.62, u), min(.70, 3.1 / n)];
}
const RISE = 7.1;                                   // рука из-под земли
export const funeral = {
    name: "Помянем", T: 9.8, cuts: [2.7, 4.6, 6.6],
    signs(g, k) {
        text(g, "СЛОВО", 256, 66, 58, "#6b4a12", { weight: 700 });
        text(g, k.word, 256, 176, 132, "#4a2f06", { fit: 470 });
        g.fillStyle = "#6b4a12";
        g.fillRect(136, 262, 240, 5);
        text(g, k.tries ? `${k.tries} ${tries(k.tries)} — и тишина` : "Не успели и пикнуть", 256, 318, 46, "#4a2f06", { fit: 480, weight: 800 });
        text(g, "Помним. Скорбим. Гуглим.", 256, 392, 46, "#4a2f06", { fit: 480, weight: 800 });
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
        [.05, s => s.rain(9.6)], [.2, s => s.dirge(6)], [3.2, s => s.thunder()], [4.2, s => s.gasp()], [4.65, s => s.cry(1.4)], [6.15, s => s.crumble(.8)], [RISE, s => { s.thunder(); s.crumble(.6); s.pop(); }], [RISE + .14, s => s.scream()], [7.82, s => s.stomp()], [8.62, s => { s.bonk(); s.boing(); }]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, bolt = max(fade(t, 3.2, .32), fade(t, RISE, .32)), W = { ...GLOOM, sunC: GLOOM.sunC.map(v => v * (1 + bolt * 2.6)) }, wail = t >= 4.6 && t < 6.6, near = t >= 2.7 && t < 4.6;
        const stir = seg(t, 6.05, 6.6) * (t < RISE ? 1 : 0), boom = t - RISE, scared = seg(t, RISE + .06, RISE + .16);
        graveyard(t, k, { lift: stir * (.7 + .3 * sin(t * 34)) + (boom > 0 ? 1.4 : 0) });
        /* Рекс: читает речь, крепится, срывается — и взлетает от ужаса */
        const r = near ? trs(-1.62, 0, -.55, 0, 1.02) : wail ? trs(-1.35, 0, .10, 0, .42) : trs(-1.95, 0, .15, 0, .62);
        let p, shades = 1;
        if (t < 2.7) {
            const read = { t, y: -.05, lean: .04, bend: .10, neck: [-.05, .20], head: [sin(t * 2.6) * .10, .26, 0], jaw: .06 + .10 * max(0, sin(t * 15)) * (t < 1.4 ? 1 : 0), tail: [0, -.12], wag: .04, hl: [-.12, .02, .26], hr: [.06, .10, .22] };
            p = mix(read, { ...read, bend: -.04, neck: [.30, -.10], head: [.35, -.06, .16], jaw: .02, hl: [-.10, -.14, .24] }, ease(t, 1.45, 1.75));
        } else if (near) {
            const bow = ease(t, 2.7, 3.35) * (1 - ease(t, 3.95, 4.15)), inh = ease(t, 4.05, 4.5);
            p = mix({ t, y: -.05, lean: .10, bend: .06, neck: [.02, .10], head: [-.10, .12, .10], jaw: .02, angry: -1, open: .7, tail: [0, -.1], wag: .03, hl: [-.10, -.08, .27], hr: [.06, .10, .22] }, { t, y: -.12, lean: .30, bend: .12, neck: [.06, .10], head: [-.25, .16, .18], jaw: .03, angry: -1, open: .6, hl: [-.02, -.12, .30], hr: [.06, .10, .22] }, bow);
            p = mix(p, { t, y: .02, lean: -.10, bend: -.10, neck: [-.45, -.14], head: [-.40, -.14 + sin(t * 40) * .02, .05], jaw: .30, blink: 1, angry: -1, hl: [.02, .02, .22], hr: [.06, .10, .22] }, inh);
            shades = 1 - ease(t, 2.9, 3.2);
        } else if (wail) {
            const sob = abs(sin(t * 6.3)), hush = ease(t, 6.02, 6.2);
            p = mix({ t, y: -.04 - sob * .05, neck: [0, -.04 + sob * .06], head: [sin(t * 2.6) * .12, -.02 + sob * .07, sin(t * 2.3) * .16], jaw: .60 + sob * .30, tongue: .35, blink: 1, angry: -1, tail: [0, -.1], wag: .05, hl: [.02, .10 + sin(t * 9) * .05, .26], hr: [.02, .10 - sin(t * 9) * .05, .26] },
                { t, y: -.04, neck: [.35, .06], head: [.38, .10, .10], jaw: .10, blink: 0, open: 1, angry: -.8, look: [.2, -.15], hl: [-.04, -.04, .24], hr: [-.04, -.04, .24] }, hush);
            shades = 0;
        } else {
            const up = boom > .1 ? toss([0, 0, 0], [0, 4.3, 0], boom - .1, { g: 12.5, e: .12 })[1] : 0, air = up > .02, cool = ease(t, 8.15, 8.3), lookCam = ease(t, 8.95, 9.1);
            const wait = { t, y: -.10 - seg(boom, 0, .08) * .12, lean: .06, neck: [.12, .14], head: [.12, .18, 0], jaw: .05, open: 1, blink: 0, angry: -.8, look: [.1, -.2], hl: [-.04, -.04, .24], hr: [-.04, -.04, .24], tail: [0, 0] };
            const boo = { t, fly: 1, y: up, side: sin(t * 20) * .05, jaw: 1, tongue: .8, open: 1, blink: 0, angry: -1, neck: [.05, -.04], head: [.05, -.02, 0], hl: [.18, .16, .12], hr: [.18, .16, .12], fl: [.20, .16, .24, .4], fr: [.20, .10, -.24, .4], tail: [0, 1], wag: .3 };
            const numb = { t, y: -.16, lean: -.04, side: sin(t * 46) * .012, jaw: .22, open: 1, blink: 0, angry: -1, neck: [.16, .02], head: [.20, .04, 0], look: [.12, -.05], hl: [-.10, .06, .22], hr: [-.10, .06, .22], fl: [-.10, 0, .02, 0], fr: [-.10, 0, .02, 0], tail: [0, -.2], wag: .01 };
            p = boom <= .1 ? wait : air ? boo : mix({ ...boo, fly: 0, y: -.34, fl: [.08, 0, .06, 0], fr: [.08, 0, 0, 0] }, numb, cool);
            if (lookCam > 0) p = mix(p, { ...numb, neck: [-.20, .02], head: [-.26, .05, .10], jaw: .02, look: [0, 0], blink: t > 9.2 && t < 9.32 ? 1 : 0 }, lookCam);
            shades = 0;
        }
        const off = boom > .1, B = rex(r, p, { shades, chain: 1, hat: off ? null : add => tophat(add, .47, -.02, .92, -.14, .08) });
        if (!wail) {                                // зонтик: по руке, а не по росту
            const h = at(B.chest, [-.40, .08, .44]), f = toss(h, [-1.3, 4.6, -.6], boom - .1, { g: 4, floor: .35, e: .1 });
            put("umbrella", off ? trs(...f, 0, 0, min(boom * 3, 2.1), .60) : trs(h[0], h[1] + .06, h[2], .10, 0, .36 + sin(t * 1.7) * .04, .60), [.30, .03, .05]);
        }
        if (t < 2.7) {                              // бумажка с речью
            const h = at(B.chest, [.12, .02, .56]), q = ease(t, 1.45, 1.75);
            put("slab", mul(B.chest, box(.10, .02 - q * .14, .54, .36, .46, .012, -.55 + q * .5, 0, .06)), [.85, .82, .72], MAT.cloth);
            for (let i = 0; i < 5; i++) put("slab", mul(B.chest, mul(trs(.10, .02 - q * .14, .54, -.55 + q * .5, 0, .06), box(0, .15 - i * .07, -.009, .26 - (i === 4 ? .12 : 0), .018, .006))), [.12, .12, .16], MAT.cloth);
        }
        /* Цветок: выпал из лапы, от слёз подрос, а потом снизу постучали */
        const drop = 3.75, bed = [.12, .13, .30], grow = 1 + ease(t, 4.9, 6.0) * 1.5;
        if (near || wail) {
            if (t < drop) flower(mul(trs(...at(B.chest, [.30, -.06, .58]), .3, 0, .25), trs(0, -.08, 0)), .75);
            else {
                const q = smooth(seg(t, drop, drop + .32)), a = at(r, [.30, 1.15, 1.02]);
                flower(trs(lerp(a[0], bed[0], q), lerp(a[1], bed[1], q * q), lerp(a[2], bed[2], q), .3 * (1 - q), 0, -.25 * q, grow), .75 * (1 - ease(t, 5.0, 5.7)));
            }
        } else if (t >= 6.6) {
            const f = toss(bed, [1.5, 5.5, 1.2], boom, { floor: .05, e: .2 });
            flower(trs(...f, boom > 0 ? min(boom * 6, 1.4) : 0, 0, boom > 0 ? -boom * 4 : -.25 + stir * sin(t * 40) * .08, 2.5), 0);
        }
        /* Плитки в чёрном: каждая горюет по-своему */
        if (!near) L.forEach((ch, i) => {           // на крупном плане они бы закрыли памятник
            const [x, z, a, size] = mournSpot(i, n), root = trs(x, 0, z, 0, a), kind = i % 4, late = hash(i * 3 + 1) * .22, q = boom - .05 - late, sob = abs(sin(t * 5.2 + i * 1.3));
            let m = [
                { side: -.05, look: [-.12, -.25], hl: [-.10, -.22, .36], hr: [.30, .12, .20] },                          // под зонтом
                { squash: sob * .10, lean: .16, blink: sob > .4 ? 1 : 0, hl: [-.20, .26 - sob * .05, .52], hr: [-.20, .26 - sob * .05, .52] },   // ревёт в ладошки
                { hl: [-.14, .26, .56], hr: [-.02 + sin(t * 5) * .10, .06, .60], side: sin(t * 2.5) * .10, blink: 1 },    // самая маленькая скрипка в мире
                { side: .16 + sin(t * 1.4) * .03, lean: .05, hl: [.05, -.36, .1], hr: [.30, .02, .24], look: [-.2, -.1] }  // утешает соседа
            ][kind];
            if (q > 0) {
                const h = sin(seg(q, 0, .5) * PI) * (.45 + hash(i) * .4), faint = kind === 1 ? ease(q, .75, 1.0) : 0;
                m = h > .01 ? { ...tileMoves.fly(t, i), y: h, sad: 0 } : faint > 0 ? { t, lean: -1.45 * faint, y: -.26 * faint * size, sad: 0, blink: 1, hl: [.30, .10, 0], hr: [.30, .10, 0], fl: [0, .20 * faint, .30, -1], fr: [0, .20 * faint, .30, -1] } : { t, fear: 1, sad: 0, side: sin(t * 38 + i) * .03, look: [-.2, .08], hl: kind === 3 ? [-.1, -.05, .5] : [-.18, .30, .42], hr: [-.18, .30, .42] };
            }
            own(() => {
                const T = mourner(root, ch, t, i, m, { k: size });
                if (kind === 2) {
                    const v = mul(T, q > 0 ? trs(.50, -.40, .3, 0, 0, 1.2, .9) : trs(.06, .16, .62, -.35, -.25, .22, .9)), b = sin(t * 5) * .16;
                    put("violin", v);
                    if (q <= 0) put("tube", mul(v, box(-.02, -.34 + b, .085, .010, .68, .010)), C.wood, MAT.wood);
                }
                if (kind === 0) put("umbrella", mul(T, trs(-.62, .10, .26, 0, 0, .06, 1.15)), [.03, .03, .04]);
            });
        });
        if (t < 2.7) return { cam: fly(t, [[0, [-1.6, 2.1, 7.4], [.35, 1.25, -.4], .42, .03], [2.7, [-.3, 1.4, 5.9], [.15, 1.30, -.2], .42, 0]]), world: W, focus: [6.2, .3] };
        if (near) return { cam: fly(t, [[2.7, [.85, 1.45, 3.3], [-.42, 1.40, -.9], .42, .04], [4.6, [.62, 1.45, 2.9], [-.50, 1.46, -.9], .42, 0]]), world: { ...W, sh: [[-.4, 1.0, -.6], 2.8] }, focus: [3.7, .5], post: { flash: .16 * bolt } };
        if (wail) {
            /* Слёзы фонтаном: правая струя поливает цветок */
            const flow = seg(t, 4.65, 4.85), stop = seg(t, 5.95, 6.05);
            for (const s of [1, -1]) for (let i = 0; i < 80; i++) {
                const q = (t * 1.5 + i / 80) % 1, T = q * .95, born = t - T, h = hash(i * 3.1);
                if (born < 4.62 || born > 6.02 || !flow || stop >= 1 && q < .05) continue;
                const v = dir(r, [s * (1.0 + h * .35), 2.1 + h * .5, .55]), p = add3(at(B.head, [s * .22, .31, .47]), v, T);
                p[1] -= 4.6 * T * T;
                if (p[1] > .03) puff(p, .026 + .030 * hash(i * 5), [.60, .82, 1.1], .95, PUFF.drop, 0, 0, .75);
                else puff([p[0], .04, p[2]], .10 + h * .1, [.6, .8, 1], .25, PUFF.ring);
            }
            const u = seg(t, 4.6, 6.6);
            return { cam: quake(cam([lerp(.55, .25, u), 1.65, lerp(5.4, 4.7, u)], [-.62, 1.45, .3], .40, lerp(-.04, .02, u)), t, .006 + stir * .02), world: { ...W, sh: [[-1.0, 1.2, .3], 3.2] }, focus: [4.6, .5] };
        }
        /* Рука из-под земли */
        const up = K.back(seg(boom, 0, .28)), hat = t - 8.62, sag = hat > 0 ? Math.exp(-hat * 5) * sin(hat * 22) * .10 + .05 : 0, y = up * .92 - sag, sway = sin(t * 5) * .06 * scared;
        if (boom > 0) {
            put("limb", limb([.02, -.35, .22], [.05 + sway, y, .42], .058), C.ink, MAT.cloth);
            put("fist", trs(.05 + sway, y - .02, .42, 0, 0, -sway, 1.25), C.white);
            put("tube", box(.05 + sway, y - .10, .50, .022, .62, .022), C.wood, MAT.wood);
            const S = trs(.05 + sway * 1.6, y + .78, .50, -.04, 0, -sway * 1.5);
            put("slab", mul(S, box(0, 0, -.02, 1.24, .64, .04)), C.wood, MAT.wood);
            sign(mul(S, box(0, 0, .006, 1.22, .62, 1)), [512, 0, 512, 256]);
            // Цилиндр Рекса улетел в небо и нашёл новую голову
            const put3 = m => (nm, q, c, mat) => put(nm, mul(m, q), c, mat);
            if (off) {
                const q = boom - .1, a = add3(at(r, [0, 2.45, .5]), [0, 0, 0]), T = 8.62 - RISE - .1, land = [.05, .92 + 1.18, .44], v = q / T, H = hat > 0 ? mul(S, trs(-.12, .40, -.06, .10, 0, -.12)) : trs(lerp(a[0], land[0], v), lerp(a[1], land[1], v) + 9.0 * v * (1 - v), lerp(a[2], land[2], v), 0, 0, -v * TAU * 2 - .12);
                tophat(put3(H), 0, 0, 1, 0, 0);
            }
            for (let i = 0; i < 30; i++) {
                const a = hash(i) * TAU, v = .6 + hash(i * 3) * 1.8, p2 = toss([cos(a) * .2, .15, .2 + sin(a) * .2], [cos(a) * v, 2.2 + hash(i * 5) * 2.6, sin(a) * v], boom, { floor: .03, e: .2 });
                put("ball", box(...p2, .05 + hash(i * 7) * .05, .04 + hash(i * 9) * .04, .05, i, i * 2, 0), [.10, .066, .045], MAT.sand);
            }
        }
        return { cam: quake(fly(t, [[6.6, [.7, .95, 5.0], [-.35, 1.15, -.1], .40, .03], [RISE, [.65, .95, 4.9], [-.35, 1.15, -.1], .40, .03], [7.4, [.45, 1.15, 6.3], [.35, 1.65, -.2], .45, -.03], [9.8, [.5, 1.2, 6.0], [.35, 1.40, -.2], .44, 0]]), t, .05 * fade(t, RISE, .5) + .04 * fade(t, 7.82, .3) + .012 * stir), world: W, focus: [5.6, .3], post: { flash: .16 * bolt } };
    },
    ink(e, t) {
        e.label("♪ самая маленькая скрипка в мире ♪", .5, .92, t - .6, 3.2, { len: 1.8, bg: "#1b2030", color: "#cfd8ea" });
        e.title("ПОМЯНЕМ", .5, .89, t - 8.75, 11, { from: 8.75, cols: ["#fff", "#c9d3e6", "#7d8cab"], side: "#1b2438" });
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
const LAND = 3.5, SLAM = 6.72;                      // плита упала рядом; плита упала на голову
const SLAB = { z: -1.55, h: 3.5, d: .45 };
export const wasted = {
    name: "Потрачено", T: 9.8, cuts: [2.3, LAND, SLAM + .08],
    signs(g, k) {
        for (const [y, s, c] of [[0, "ОЙ.", "#2a1a10"], [160, "МИМО!", "#b3201a"]]) {
            g.fillStyle = "#f3e6c8";
            g.fillRect(0, y, 256, 160);
            text(g, s, 128, y + 86, 104, c, { fit: 228 });
        }
        g.fillStyle = "#2f6b3a";
        g.fillRect(256, 0, 512, 192);
        g.strokeStyle = "#eee";
        g.lineWidth = 8;
        g.strokeRect(266, 10, 492, 172);
        text(g, "ОСТОРОЖНО", 512, 66, 66, "#fff", { fit: 450 });
        text(g, "падают слова", 512, 134, 54, "#ffe27a", { fit: 450, weight: 700 });
    },
    cues: [
        [.1, s => s.whistling()], [1.6, s => s.hm()], [2.3, s => s.whistleDown(1.2)], [2.78, s => s.pop()], [LAND, s => { s.boom(1.2); s.stomp(); }], [5.12, s => s.whoosh()], [5.25, s => s.laugh(5, .55)], [5.75, s => s.creak(.8)], [6.35, s => s.whoosh()], [SLAM, s => { s.boom(1.5); s.bass(); s.crash(); }], [7.1, s => s.slow(1.2)], [8.6, s => s.pop()]
    ],
    draw(t, k) {
        const W = { ...MESA }, wide = 7.6 * K.view.w, fit = wide * .90, H = 2.3;
        canyon();
        /* Плита со словом: сначала мимо, потом нет */
        const creep = ease(t, 5.7, 6.0) * .10 + ease(t, 6.05, 6.15) * .04, a = t < 6.3 ? creep + (t > 5.7 ? sin(t * 30) * .004 : 0) : min(PI / 2, .14 + (PI / 2 - .14) * inQ(seg(t, 6.3, SLAM))), hop = t > SLAM ? abs(sin((t - SLAM) * 16)) * .10 * Math.exp(-(t - SLAM) * 7) : 0;
        const shut = (z, h) => a < .02 ? 1 : clamp((z - SLAB.z) / Math.tan(max(.02, a)) / h);   // сколько места осталось под плитой
        const y = t < LAND ? lerp(36, 0, inQ(seg(t, 2.0, LAND)) * .55 + seg(t, 2.0, LAND) * .45) : hop, G = trs(0, y, SLAB.z, a, 0, t < LAND ? sin(t * 5) * .03 : 0);
        if (t > 2) {
            put("hull", mul(G, box(0, SLAB.h / 2, -SLAB.d / 2, wide, SLAB.h, SLAB.d)), [.40, .24, .15], MAT.wall, [0, 0, 0, 0]);
            for (const s of [1, -1]) put("hull", mul(G, box(0, SLAB.h / 2 + s * (SLAB.h / 2 - .10), -SLAB.d / 2, wide + .16, .22, SLAB.d + .12)), [.26, .15, .10], MAT.wall, [0, 0, 0, 0]);
            const o = { size: H, fit, raw: 1, deep: .5, col: C.gold, mat: MAT.metal, ex: [.05, 0, .10, 0] };
            word3d(mul(G, trs(0, SLAB.h / 2, .02)), k.word, o);
            if (t > 5) word3d(mul(G, trs(0, SLAB.h / 2, -SLAB.d - .02, 0, PI, PI)), k.word, o);      // на обороте — вверх ногами: читается, когда плита ляжет
        }
        const post = shut(.35, 2.1);
        if (post > .1) {                            // знак: его плита тоже накроет
            const P = mul(trs(3.05, 0, .75), box(0, 0, 0, 1, post, 1));
            put("tube", mul(P, box(0, 0, 0, .05, 1.7, .05)), C.steel, MAT.metal);
            sign(mul(P, box(0, 1.75, .07, 1.9, .71, 1, 0, -.12)), [256, 0, 512, 192]);
        }
        const shadow = t < LAND ? seg(t, 1.35, LAND) : 0;
        if (shadow > 0) put("tube", box(0, 0, -.7, .4 + shadow * 3.4, .012, .3 + shadow * 1.5), V.mix([.60, .34, .17], [.17, .085, .045], min(1, shadow * 1.6)), MAT.sand);

        /* Рекс */
        const press = shut(.45, 2.45), x = lerp(-3.6, 0, seg(t, 0, 1.4) * (1.25 - .25 * seg(t, 0, 1.4))), stop = ease(t, 1.32, 1.6), hold = t > 2.3;
        let p, yaw = lerp(PI / 2, .95, stop), shades = 1, flip = 0;
        const walk = { ...R.walk(t * 6.6, .9), t, jaw: .06, head: [0, -.06, sin(t * 6.6) * .10] };
        if (t < 2.3) {
            const read = { t, y: -.05, lean: .10, neck: [.10, .02], head: [.18, .06, .12], jaw: .04, look: [.2, .05], hl: [-.02, -.12, .24], hr: [-.02, -.12, .24] }, up = { t, y: -.08, lean: -.08, neck: [-.10, -.20], head: [-.10, -.34, 0], jaw: .45, open: 1, blink: 0, look: [0, .2], hl: [.06, 0, .22], hr: [.06, 0, .22] };
            p = mix(mix(walk, read, stop), up, ease(t, 1.98, 2.16));
            shades = 1 - ease(t, 1.95, 2.15);
        } else if (t < LAND) {
            const wise = ease(t, 2.58, 2.76), up = { t, y: -.08, neck: [0, -.16], head: [0, -.30, 0], jaw: .5, open: 1, blink: 0, look: [0, .2], hl: [.04, -.04, .22], hr: [.02, -.10, .22] };
            const cold = { t, y: -.04, neck: [-.18, .05], head: [-.20, .08, .06], jaw: .02, open: .55, angry: -.7, blink: t > 3.02 && t < 3.13 || t > 3.36 ? 1 : 0, look: [0, 0], hl: [.02, -.16, .22], hr: [.06, .06, .26] };
            p = mix(up, cold, wise);
            yaw = .62;
            shades = 0;
        } else {
            yaw = .95 - ease(t, 5.0, 5.2) * .25;
            const cringe = { t, y: -.26, lean: .06, bend: .16, neck: [-.20, .22], head: [-.10, .12, .10], jaw: .08, blink: 1, angry: -1, hl: [-.10, .08, .20], hr: [.06, .06, .26], tail: [0, .1], side: sin(t * 50) * .01 };
            const l = ease(t, 4.36, 4.48), rr = ease(t, 4.66, 4.78), me = ease(t, 4.92, 5.02), peep = { t, y: -.16, neck: [lerp(.35, -.60, rr), .06], head: [lerp(.40, -.45, rr), .05, 0], jaw: .06, blink: 0, open: 1, angry: -.8, hl: [-.06, -.04, .22], hr: [.06, .06, .26] };
            const j = abs(sin(t * 10)), ha = { t, y: -.05 + j * .07, lean: -.06, side: sin(t * 5) * .10, neck: [-.30, -.04], head: [-.22, -.02 + j * .06, .16], jaw: .40 + j * .35, blink: .35, angry: .3, tongue: .4, tail: [sin(t * 5) * .5, .4], wag: .2, hl: [.14, .08, .20], hr: [.10, .12 + j * .04, .22] };
            const uh = { t, y: -.08, neck: [-.24, .02], head: [-.20, .02, 0], jaw: .30, tongue: 0, blink: 0, open: 1, angry: -1, look: [0, .1], hl: [.04, 0, .22], hr: [.08, .08, .24], tail: [0, 0] }, back2 = { ...uh, y: -.16, neck: [.30, -.14], head: [.45, -.16, .06], look: [.2, .2], jaw: .6 };
            p = mix(mix(mix(mix(mix(cringe, peep, l), { ...peep, neck: [-.18, .24], head: [-.05, .30, 0] }, me), ha, ease(t, 5.04, 5.18)), uh, ease(t, 5.86, 5.96)), back2, ease(t, 6.10, 6.24));
            shades = t < 5.04 ? 0 : 1 - ease(t, 5.86, 6.0);
            flip = ease(t, 5.06, 5.30);
        }
        if (press > .06 && t < SLAM + .02) {
            const B = rex(mul(trs(x, 0, .45, 0, yaw), box(0, 0, 0, 1 + (1 - press) * .5, press, 1 + (1 - press) * .3)), p, { shades, chain: 1 });
            if (hold) {
                const w = at(B.chest, [-.44, .08, .50]), g = K.back(seg(t, 2.7, 2.93)), S = mul(trs(...w, 0, 0, .50 + sin(t * 6) * .03), box(0, 0, 0, 1, press, 1)), face = mul(S, trs(0, .92, 0, 0, flip * PI, -.40));
                put("tube", mul(S, box(0, -.12, 0, .018, .84, .018)), C.wood, MAT.wood);
                if (g > 0) {
                    sign(mul(face, box(0, 0, .02, .96 * g, .60 * g, 1)), [0, 0, 256, 160]);
                    sign(mul(face, box(0, 0, -.02, .96 * g, .60 * g, 1, 0, PI)), [0, 160, 256, 160]);
                }
            }
        }
        /* Пыль и камни от обоих ударов */
        for (const [at0, z0, big] of [[LAND, SLAB.z + .3, .8], [SLAM, 1.0, 1.25]]) {
            const u = t - at0;
            if (u < 0 || u > 3) continue;
            for (let i = 0; i < 60; i++) {
                const b = i * 2.4, q = u / ((big > 1 ? .9 : .6) + hash(i) * .7), d = outC(q) * (2.6 + hash(i * 3) * 3.4) * big;
                if (q < 1) puff([cos(b) * d * 1.3, .22 + q * (.4 + hash(i * 5) * 1.0) * big, sin(b) * d * .5 + z0], .40 + q * 1.0, [.72, .50, .32], .75 * (1 - q) ** 1.4, PUFF.smoke, b + q, i);
            }
            for (let i = 0; i < 24; i++) {
                const b = hash(i) * TAU, q = toss([cos(b) * 2.5, .3, z0 + 1 + sin(b) * .5], [cos(b) * (2 + hash(i * 3) * 4), 2.5 + hash(i * 5) * 4, .5 + sin(b) * 2.5], u, { floor: .06 });
                put("ball", trs(...q, min(u, 1.6) * 6, i, 0, .05 + hash(i * 7) * .08), [.50, .26, .14], MAT.rock);
            }
        }
        if (t < 2.3) return { cam: fly(t, [[0, [-1.5, 1.2, 5.9], [-1.9, 1.35, .3], .40, 0], [1.4, [.9, 1.15, 6.0], [.7, 1.35, .3], .42, 0], [2.3, [.8, 1.0, 5.4], [.45, 1.55, .3], .42, .03]]), world: W, focus: [5.6, .4] };
        if (t < LAND) {
            const u = seg(t, 2.3, LAND);
            return { cam: quake(cam([lerp(1.1, .8, u), 1.05, lerp(4.6, 4.2, u)], [-.05, lerp(1.95, 1.75, u), .4], .42, .05), t, .006 + .03 * u), world: { ...W, sunC: W.sunC.map(v => v * (1 - u * .45)) }, focus: [4.2, .4] };
        }
        const dim = ease(t, 5.7, 6.3) * (t < SLAM ? .5 : 0), gray = seg(t, SLAM + .30, SLAM + .7);
        if (t < SLAM + .08) return { cam: quake(fly(t, [[LAND, [1.5, 1.0, 6.4], [.1, 1.75, 0], .46, .06], [4.4, [.9, 1.25, 5.4], [.05, 1.70, .1], .42, 0], [5.7, [.5, 1.25, 5.2], [0, 1.70, .1], .42, 0], [6.3, [.4, .95, 6.0], [0, 1.85, 0], .46, -.03], [SLAM + .1, [.4, 1.1, 6.6], [0, 1.6, 0], .46, 0]]), t, .16 * fade(t, LAND, .7) + .008 * ease(t, 5.7, 6)), world: { ...W, sunC: W.sunC.map(v => v * (1 - dim)) }, focus: [5.6, .3] };
        /* Из-под плиты: «ОЙ.» */
        const g = K.back(seg(t, 8.6, 8.85)), S = trs(-2.7 * K.view.w, 0, 2.25, .06, 0, -.10 + sin(t * 4) * .03 * g);
        if (g > 0) {
            put("limb", mul(S, limb([0, -.2, 0], [0, .16 * g, 0], .07)), C.rex, MAT.scales);
            put("fist", mul(S, trs(0, .10 * g, 0, 0, 0, 0, 1.5)), C.rex, MAT.scales);
            put("tube", mul(S, box(0, lerp(-1.1, .06, g), 0, .020, .60, .020)), C.wood, MAT.wood);
            sign(mul(S, box(0, lerp(-1.1, .80, g), .03, 1.10, .69, 1)), [0, 0, 256, 160]);
            put("slab", mul(S, box(0, lerp(-1.1, .80, g), 0, 1.10, .69, .03)), C.cream, MAT.wood);
        }
        for (const s of [1, -1]) put("rexFoot", trs(1.55 * K.view.w + s * .24, .16, 2.12, -.95 + sin(t * 7 + s * 2) * .10 * Math.exp(-(t - SLAM) * .8), s * .35, 0));
        return { cam: quake(fly(t, [[SLAM, [.7, 3.1, 7.4], [0, .7, .6], .44, .05], [8.4, [.2, 4.2, 6.6], [0, .35, .75], .42, 0], [9.8, [0, 4.0, 6.2], [0, .45, .85], .42, 0]]), t, .20 * fade(t, SLAM, .8)), world: { ...W, sh: [[0, .6, .6], 4.8] }, focus: [6.8, .2], post: { sat: lerp(1, .10, gray), vignette: lerp(.6, 1.4, gray), flash: .20 * fade(t, SLAM + .09, .14), ca: 1 + gray * 1.2 } };
    },
    ink(e, t) {
        const q = t - SLAM - .6, g = e.g;
        if (q > 0 && t < 9.6) {
            g.fillStyle = `rgba(0,0,0,${.42 * clamp(q * 4)})`;
            g.fillRect(0, e.H * .785, e.W, e.H * .17);
            e.title("ПОТРАЧЕНО", .5, .865, q, 10, { cols: ["#ff6b58", "#d4231a", "#a80f0c"], side: "#4a0605" });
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
    car(root, [.05, .035, .12], t, o);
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
// Клетка старта под колёсами и фермы над дорогой
function startLine(z) {
    sign(box(0, .010, z + 1.55, 10.6, 1.4, 1, -PI / 2), [0, 512, 512, 96]);
    for (const s of [1, -1]) put("truss", box(s * 5.6, 0, -1.9, 1.2, 4.6, 1.2), ONE);
    put("truss", box(5.6, 4.5, -1.9, 1.2, 11.2, 1.2, 0, 0, PI / 2), ONE);
}
const GO = 1.5;                                     // зелёный
export const shades = {
    name: "Слишком медленно", T: 9.8, cuts: [2.4, 4.4, 6.6],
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
        [.05, s => s.engine(1.1)], [.45, s => s.beep()], [.62, s => s.ding()], [1.0, s => s.beep()], [1.12, s => s.engine(.9)], [GO, s => s.beep(1)], [GO + .02, s => { s.skid(.8); s.engineRun(1.6); }], [1.75, s => s.pedal(1.0)], [2.4, s => { s.chase(1.9); s.wind(1.9); }], [2.5, s => s.pedal(1.8)], [4.4, s => s.synth(2.1)], [4.45, s => s.engineRun(2.0)], [5.35, s => s.cool()], [6.6, s => { s.chase(.75); s.wind(.8); }], [6.65, s => s.pedal(2)], [8.95, s => s.ding()], [9.0, s => s.cool()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...EVENING };
        // Встречный ветер: штрихи летят мимо героя вдоль дороги
        const gust = (c, a, z0 = 1.6) => {
            for (let i = 0; i < 46; i++) {
                const b = (hash(i) + t * 2.3) % 1, q = hash(i * 7) * TAU, d = .95 + hash(i * 3) * 2.2;
                rod([c[0] + cos(q) * d, 1.35 + sin(q) * d * .75, z0 - b * 11], [c[0] + cos(q) * d, 1.35 + sin(q) * d * .75, z0 + .9 - b * 11], .006, [1, .92, .82], .9 * a);
            }
        };
        if (t < 2.4) {
            strip(t);
            startLine(0);
            const S = trs(0, 3.35, -1.75, 0, 0, 0, 1);
            put("signal", S);
            [[.42, [1, .05, .03], t > .45 && t < 1.0], [0, [1, .62, .05], t > 1.0 && t < GO], [-.42, [.08, 1, .22], t >= GO]].forEach(([y, c, on]) => {
                put("ball", mul(S, box(0, y, .16, .165, .165, .06)), on ? c : c.map(v => v * .10), on ? MAT.glow : MAT.gloss, on ? [5, 0, 0, 0] : [0, 0, 0, 0]);
                if (on) puff(at(S, [0, y, .3]), .9, c, .55, PUFF.glow);
            });
            const rev = fade(t, .1, .9) + fade(t, 1.12, .7), dash = max(0, t - GO), z = dash * dash * 16, root = trs(1.75 + sin(t * 70) * .006, 0, z, -.03 * rev - (dash > 0 && dash < .9 ? .10 : 0), 0, 0, 1.10);
            if (z < 9) {
                muscle(root, t, { fire: .5 + rev * .8 + (dash > 0 ? 1 : 0) });
                driver(root, { t, head: [t < GO ? -.85 * ease(t, .25, .45) * (1 - ease(t, 1.3, 1.45)) : 0, 0, 0], smile: 1, mouth: .3 + .4 * fade(t, .8, .6), angry: .6, flap: dash > 0 ? 1 : 0, blink: 0 });
                for (const s of [1, -1]) puff(at(root, [s * .60, .54, 2.30]), .30, [1, .92, .75], .45, PUFF.glow);
            }
            /* Рекс: смерил взглядом, дзынькнул звонком, пригнулся */
            const peek = ease(t, .30, .50) * (1 - ease(t, 1.05, 1.2)), ready = ease(t, 1.12, 1.36), a = dash > 0 ? dash * 34 : -ready * .8 + sin(t * 3) * .1, bell = fade(t, .62, .25);
            const calm = { neck: [.55 * peek, -.04], head: [.50 * peek, .02 - bell * .10, bell * .12], jaw: .10 + bell * .2, angry: .8 };
            const low = { lean: .26, bend: .10, neck: [0, -.02], head: [0, -.06, sin(t * 50) * .01], jaw: .12, angry: 1, tail: [0, .9] };
            const race = { lean: .22, neck: [0, -.06], head: [0, 0, sin(a) * .08], jaw: .5, tongue: .9, angry: 1, open: .8, tail: [0, .8] };
            const B = biker(trs(-1.65, abs(sin(a)) * .025, dash > 0 ? .02 : 0, 0, .06, sin(a) * .035), t, a, dash > 0 ? race : mix(calm, low, ready), { shades: 1 });
            puff(at(B.chest, [.16, -.12, .66]), .4 * bell, [1, .9, .5], .6 * bell, PUFF.glow);
            if (dash > 0) for (let i = 0; i < 50; i++) {
                const born = GO + i * .02, q = (t - born) / 1.3, h = hash(i), s = i % 2 ? 1 : -1;
                if (q > 0 && q < 1) puff([1.75 + s * .85 + (h - .5) * .5, .25 + q * 1.1, min(9, (born - GO) ** 2 * 16) - 1.6 - q * .8], .30 + q * 1.1, [.62, .50, .52], .6 * (1 - q), PUFF.smoke, h * 6, h * 9);
            }
            return { cam: quake(fly(t, [[0, [.1, 1.15, 7.2], [.05, 1.75, -.2], .42, .03], [1.36, [.05, 1.05, 6.5], [0, 1.65, -.2], .43, 0], [GO, [.05, 1.05, 6.5], [0, 1.65, -.2], .43, 0], [2.4, [-.75, 1.1, 5.6], [-.55, 1.55, 0], .44, -.04]]), t, .010 * rev + .06 * fade(t, GO, .6)), world: W, focus: [6.2, .35] };
        }
        if (t < 4.4) {
            /* Гонка глазами Рекса: ветер в морду, пальмы мелькают */
            const a = (t - GO) * 34, smug = ease(t, 3.25, 3.45), hop = abs(sin(t * 15)) * .02;
            strip(t, (t - 2.4) * 34);
            gust([0, 0], 1);
            const B = biker(trs(0, hop, 0, 0, .10, sin(a * .5) * .03), t, a, mix({ lean: .24, neck: [0, -.04], head: [0, 0, sin(a * .5) * .05], jaw: .45, tongue: 1, angry: 1, open: .7, tail: [0, .9] }, { lean: .10, neck: [.30, -.04], head: [.34, .02, .14], jaw: .16, tongue: 0, angry: .4, tail: [0, .9] }, smug), { shades: 1 });
            for (let i = 0; i < 8; i++) {
                const q = (t * 2.4 + i / 8) % 1, s = i % 2 ? 1 : -1;
                puff(at(B.head, [s * (.28 + q * .3), .42 + sin(q * PI) * .2, -q * 1.3]), .045, [.7, .88, 1.1], 1 - q, PUFF.drop, 0, 0, .8);
            }
            return { cam: quake(fly(t, [[2.4, [-1.5, .75, 4.4], [-.05, 1.45, .3], .42, -.10], [3.3, [1.5, .95, 4.6], [.05, 1.45, .3], .42, .08], [4.4, [1.7, 1.2, 4.2], [.05, 1.55, .3], .40, .04]]), t, .022), world: W, focus: [4.4, .4], post: { zoom: .07, ca: 1.6 } };
        }
        if (t < 6.6) {
            /* Соперник увозит слово на верёвочке */
            const s = (t - 4.4) * 30, cool = ease(t, 4.9, 5.15), sw = sin(t * 1.9) * .30, root = trs(sw, .02 + abs(sin(t * 17)) * .015, -1.2, 0, PI - cos(t * 1.9) * .06, 0, 1.12), w = K.view.w;
            strip(t, s);
            muscle(root, t, { fire: 1.2, steer: cos(t * 1.9) * .1 });
            const D = driver(root, { t, twist: cool * .9, head: [cool * 1.75, -.02, sin(t * 3) * .05], smile: 1, mouth: .35, flap: sin(t * 20) * .5, blink: 0, hl: [-.10, -.10, .34], hr: cool > .5 ? [.14, .30 + sin(t * 13) * .05, .05] : [-.10, -.10, .34] });
            const y = lerp(1.7, 0, outC(seg(t, 5.2, 5.6)));
            if (t > 5.2) sign(mul(D.head, box(0, .335 + y, .315, .66, .105, 1, 0, 0, 0)), [512, 0, 500, 80], 0);
            // Всё, что привязано к плиткам, рисуется вместе с ними
            own(() => L.forEach((ch, i) => {
                const h = down(n / 2), c = Math.ceil(n / 2), q = i < h ? i - h : i - h + 1, step = min(.96, 2.9 / c) * (.25 + .75 * w * w), x = q * step + (q < 0 ? -1 : 1) * (.62 * w - .1), z = 2.2 - abs(q) * .40 + sin(t * 3 + i) * .12, mood = i % 3;
                const hop = mood === 1 ? max(0, sin(t * 5 + i)) * .34 : abs(sin(t * 9 + i * 2)) * .05, T = trs(x + sw * .5 + sin(t * 4 + i) * .06, .14 + hop, z, 0, mood === 1 ? 0 : sin(t * 5 + i) * .20, sin(t * 6 + i * 2) * .08);
                put("box", mul(T, box(0, -.05, .02, .70, .05, .34)), [C.red, C.teal, C.yellow, C.violet][i % 4], MAT.wood);
                for (const a of [1, -1]) for (const b of [1, -1]) put("ball", mul(T, trs(a * .26, -.10, .02 + b * .11, 0, 0, 0, .045)), C.white, MAT.gloss);
                // Одни в ужасе, другим понравилось, третьи машут Рексу
                const pose = [{ ...tileMoves.fly(t, i), fly: 0, y: 0, lean: -.12 }, { t, squash: hop > .02 ? -.06 : .12, hl: [.34, .30, .05], hr: [.34, .30, .05], look: [0, .08], blink: 0 }, { t, lean: -.16, sad: .6, look: [0, .05], hl: [.02, -.10, .44], hr: [.10, .62 + sin(t * 12) * .08, .10] }][mood];
                const B = tile(T, ch, { ...pose, fl: [.06, 0, 0, 0], fr: [.06, 0, 0, 0] }, { k: min(.76, step * .84), seed: i });
                rod(at(root, [(i % 2 ? .5 : -.5), .36, -2.1]), at(B, [0, .10, -.45]), .014, [.62, .50, .32], 0, MAT.cloth);
                if ((t * 9 + i) % 2 < .7) sparks((t * 3 + i * .3) % 1 * .3, at(T, [0, -.12, 0]), 1.6, { n: 7, seed: i * 9 + down(t * 3 + i * .3) * 5, g: 5, size: .045 });
                if (i === n - 1) sign(mul(root, box(0, .42, -2.150, .86, .19, 1, 0, PI)), [0, 0, 512, 112]);
            }));
            light([0, 2.2, 5.2], [2.2, 1.5, 1.3], 6);
            return { cam: quake(fly(t, [[4.4, [1.4, .75, 7.2], [0, 1.0, 0], .44, .06], [5.3, [.2, 1.30, 6.6], [0, 1.05, -.4], .41, 0], [6.6, [-.2, 1.45, 6.1], [0, 1.10, -.6], .40, -.03]]), t, .012), world: { ...W, sh: [[0, .8, .8], 5] }, focus: [6.8, .12], post: { zoom: .04, ca: 1.5 } };
        }
        /* Камера отъезжает: он так и не сдвинулся со старта */
        strip(t);
        startLine(-.35);
        put("signal", trs(0, 3.35, -1.75));
        put("ball", box(0, 2.93, -1.59, .165, .165, .06), [.08, 1, .22], MAT.glow, [5, 0, 0, 0]);
        const real = ease(t, 7.25, 7.5), a = t < 7.6 ? (t - 6.6) * 34 : 34 + (1 - Math.exp(-(t - 7.6) * 2.4)) * 12, gx = seg(t, 7.2, 9.5), pass = ease(t, 7.75, 8.0), done = ease(t, 8.35, 8.6), gust2 = 1 - ease(t, 7.0, 7.3);
        if (gust2 > .02) gust([-.9, 0], gust2);
        const hero = { lean: .24, neck: [0, -.04], head: [0, 0, sin(a * .5) * .05], jaw: .45, tongue: 1, angry: 1, open: .7, tail: [0, .9] }, see = { lean: .06, neck: [.42, .06], head: [.50, .10, 0], jaw: .30, tongue: .2, angry: -.6, open: 1, blink: 0, tail: [0, .2] };
        const gone = { lean: .10, bend: .12, neck: [lerp(.42, .10, done), .12], head: [lerp(.50, .06, done), .16, .05], jaw: .38, tongue: .6, angry: -1, open: .6, tail: [0, -.1], wag: .03, blink: t > 9.05 && t < 9.17 ? 1 : 0 };
        const B = biker(trs(-.95, abs(sin(a)) * .015 * (1 - done), 0, 0, .22, sin(a) * .03 * (1 - done)), t, a, mix(mix(hero, see, pass), gone, done), { shades: 1 - pass });
        for (let i = 0; i < 9; i++) puff(at(B.head, [(hash(i) - .5) * .5, .4 + ((t * .4 + hash(i * 3)) % 1) * .8, 0]), .22, [.45, .40, .42], .30 * real * (1 - (t * .4 + hash(i * 3)) % 1), PUFF.smoke, i, i);
        // Бабуля с тележкой обгоняет и надевает те самые очки
        const w = K.view.w, f = t * 9, g = trs(lerp(1.75, .95, gx) * (.35 + .65 * w), 0, lerp(-10, 2.05, 1 - (1 - gx) ** 1.7), 0, lerp(.10, -.12, gx), 0, ease(t, 7.2, 7.4) + .001);
        if (t > 7.2) own(() => {
            const T = tile(g, L[0], { ...R0(f), t, lean: .14, hl: [.02, .02, .06], hr: [.06, .02, .50], blink: .30, look: [lerp(-.25, 0, ease(t, 8.3, 8.6)), 0], twist: -.35 * pass * (1 - done), sad: .2 }, { k: .84, col: C.violet, seed: 3 });
            put("ball", mul(T, box(0, .34, -.20, .63, .50, .44)), C.red, MAT.cloth);       // платок в горошек
            for (let i = 0; i < 16; i++) {
                const a = i * 2.4, r = .18 + (i % 4) * .13;
                put("ball", mul(T, trs(cos(a) * r, .34 + sqrt(max(0, 1 - (r / .63) ** 2)) * .49, -.20 + sin(a) * r * .68, 0, 0, 0, .042)), C.white, MAT.cloth);
            }
            for (const s of [1, -1]) put("cone", mul(T, box(s * .02, -.50, .44, .07, .22, .05, 0, 0, s * 1.2)), C.red, MAT.cloth);
            const fall = seg(t, 8.6, 8.95);
            if (fall > 0) sign(mul(T, box(0, .555 + (1 - fall * fall) * 2.4, .40, .84, .134, 1)), [512, 0, 500, 80], 0);
            rod(at(g, [-.46, .62, .42]), at(g, [-.50, .02, .60 + sin(f) * .16]), .026, C.wood, 0, MAT.wood);
            // Сумка-тележка едет сзади
            rod(at(g, [.44, .62, .02]), at(g, [.52, .22, -.78]), .020, C.steel, 0, MAT.metal);
            put("box", mul(g, box(.52, .44, -.92, .44, .62, .32, -.25)), [.12, .30, .62], MAT.stripes, [7, 0, 0, 0]);
            for (const s of [1, -1]) put("ball", mul(g, box(.52 + s * .22, .10, -.98, .04, .10, .10)), C.black, MAT.gloss);
        });
        // Перекати-поле
        put("tumbleweed", trs(lerp(5, -6, seg(t, 7.9, 9.8)), .34 + abs(sin(t * 4)) * .30, -2.4, 0, 0, t * 5, .34));
        return { cam: quake(fly(t, [[6.6, [.75, 1.2, 4.3], [-.85, 1.55, .3], .40, .04], [7.2, [.70, 1.2, 4.4], [-.80, 1.55, .3], .40, .04], [7.75, [.15, 1.25, 6.6], [-.05, 1.35, .2], .42, 0], [9.8, [.1, 1.2, 6.2], [-.05, 1.35, .3], .42, -.01]]), t, .02 * gust2), world: { ...W, sun: [-.5, .42, .62], sunC: [2.2, 1.3, .85] }, focus: [5.8, .4], post: { zoom: .07 * gust2, ca: 1 + .6 * gust2 } };
    },
    ink(e, t) {
        const who = (e.k.rival || "Соперник");
        e.label("Спасибо за слово!", .72, .14, t - 5.55, 4, { len: .95, tail: -1 });
        e.title("СЛИШКОМ МЕДЛЕННО!", .5, .89, t - 8.3, 9, { from: 8.3, rot: -.02, cols: ["#fff", "#ffd9a0", "#ff7a2f"], side: "#5a1f3d" });
        e.label(who + " уже дома, пьёт чай", .5, .10, t - 8.95, 3.6, { share: .8 });
    }
};
const R0 = a => tileMoves.run(a, 0);
