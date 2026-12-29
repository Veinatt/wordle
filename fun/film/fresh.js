/* Новые мультики. Победы: шеф-повар, фокус-покус, родео. Проигрыши: зубной, лифт, домино */
import { rex, man, cat, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { sparks, plume, probe } from "./scene.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, fly, quake, fade, toss, tileMoves, tile, neon, rod, confetti, pop, sign, text, own, HALL, DAY } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const ONE = [1, 1, 1], ORANGE = lin(0xf08a1c);

/* ---- Общее ---- */
const on = m => (n, q, c, mat, x) => put(n, mul(m, q), c, mat, x);
const bump = (t, a, b) => sin(seg(t, a, b) * PI);
// Ряд плиток, который помещается в ширину wide на любом экране: [размер, шаг]
const row = (n, wide, k) => {
    const step = min(k * 1.34, wide * K.view.w / n);
    return [step / 1.34, step];
};
// Слово по обе стороны от середины: gap — просвет, wide — место с каждой стороны
function sides(k, move, o) {
    const n = k.chars.length, half = Math.ceil(n / 2), w = K.view.w, step = min(o.k * 1.34, o.wide * w / half), gap = o.gap * (.4 + .6 * w);
    k.chars.forEach((ch, i) => tile(trs(i < half ? -gap - (half - i - .5) * step : gap + (i - half + .5) * step, o.y || 0, o.z, 0, i < half ? .12 : -.12), ch, move(i), { k: step / 1.34, seed: i }));
}
// Плоский шар: c — середина, n — куда смотрит плоская сторона
const disc = (c, n, r, h, col, mat = MAT.cloth) => put("ball", limb(c, add3(c, V.norm(n), h), r), col, mat);
// Пыль кольцом от точки p
function dust(t, p, o = {}) {
    const len = o.len || 1.2, n = o.n || 28, r = o.r || 2;
    if (t <= 0 || t >= len) return;
    for (let i = 0; i < n; i++) {
        const a = i / n * TAU, q = t / len, k = .5 + hash(i * 3) * .6;
        puff([p[0] + cos(a) * r * outC(q) * k, p[1] + .1 + q * .5 * hash(i * 5), p[2] + sin(a) * r * outC(q) * k], (o.size || .35) * (.6 + q), o.c || [.7, .66, .6], .6 * (1 - q), PUFF.smoke, a, i);
    }
}
function curtain(x0, x1, z, h, col, y = 0) {
    const n = Math.round((x1 - x0) / .36);
    for (let i = 0; i <= n; i++) put("tube", box(x0 + i * .36, y, z + (i % 2) * .10, .22, h, .16), i % 2 ? col : col.map(v => v * .7), MAT.cloth);
}
const cowboy = (add, y, z, k, col = lin(0x6b4020)) => {
    add("tube", box(0, y, z, .56 * k, .035 * k, .50 * k), col, MAT.leather);
    add("tube", box(0, y, z, .30 * k, .30 * k, .27 * k), col, MAT.leather);
    add("tube", box(0, y + .03 * k, z, .305 * k, .06 * k, .275 * k), C.black, MAT.leather);
};

/* ================= Шеф-повар ================= */
const KITCHEN = { ...DAY, sun: [-.45, .75, .62], sunC: [2.3, 2.0, 1.65], up: [.36, .36, .42], dn: [.26, .18, .12], rimA: [.6, .32, .12], rimB: [.12, .30, .36], fog: [.5, .5, .5, 0], sky: { top: lin(0xd8c8a8), mid: lin(0xd8c8a8), low: lin(0xd8c8a8), land: lin(0x9a7a58), sun: [.2, .2, .2] }, expo: .86, mirror: 0 };
const TOQUE = add => {
    add("tube", trs(0, .40, .02, -.12, 0, 0, .27), C.white, MAT.cloth);
    for (let i = 0; i < 6; i++) add("ball", trs(sin(i / 6 * TAU) * .19, .76, .0 + cos(i / 6 * TAU) * .19, 0, 0, 0, .19), C.white, MAT.cloth);
    add("ball", trs(0, .84, 0, 0, 0, 0, .23), C.white, MAT.cloth);
};
const DOUGH = lin(0xf2bd5a), CRUST = lin(0xb9691f);
function pancake(c, n, r) {
    const d = V.norm(n);
    disc(c, d, r, .035, DOUGH);
    disc(add3(c, d, .010), d, r * .86, .032, CRUST);
    disc(add3(c, d, -.010), d, r * .86, .032, CRUST);
}
function kitchen(t) {
    floor("plane", box(0, 0, 1, 20, 1, 16), ONE, MAT.ceramic, [1.4, 1, 0, 0]);
    put("hull", box(0, 3, -3.2, 20, 7, .2), lin(0x3f9a94), MAT.ceramic, [2, 0, 0, 0]);
    put("hull", box(0, .55, -3.04, 20, 1.1, .1), lin(0xf0dcb4), MAT.gloss);
    put("box", box(0, 1.12, -2.75, 20, .10, .8), C.wood, MAT.wood);
    sign(box(0, 3.75, -3.0, 5.4, 1.35, 1), [0, 0, 1024, 256], .7);
    for (const s of [1, -1]) {
        for (const y of [2.1, 2.95]) {
            put("box", box(s * 4.1, y, -2.85, 2.6, .08, .55), C.wood, MAT.wood);
            for (let i = 0; i < 4; i++) put("tube", box(s * 4.1 - .95 + i * .62, y + .04, -2.85, .17 + hash(i + y) * .07, .28 + hash(i * 3 + y) * .22, .2), [C.red, C.cream, C.yellow, C.teal][(i + down(y)) % 4], MAT.gloss);
        }
        put("box", box(s * 5.6, 1.5, -2.2, 1.6, 3.0, 1.4), C.cream, MAT.gloss);
        // Лампы над столом
        rod([s * 1.7, 6, .9], [s * 1.7, 3.95, .9], .02, C.black, 0, MAT.gloss);
        put("cone", box(s * 1.7, 3.55, .9, .42, .45, .42), C.red, MAT.gloss);
        neon(trs(s * 1.7, 3.56, .9, 0, 0, 0, .2), [1, .8, .5], 3);
    }
}
function counter(z, h, wide, col) {
    put("box", box(0, h / 2, z, wide, h, .9), col, MAT.gloss);
    put("box", box(0, h - .03, z, wide + .16, .09, 1.04), C.wood, MAT.wood);
}
const LENS = [[0, 5.9, 2.7], [0, 1.6, .75]], THROW = 2.05, SPLAT = 3.05, PLOP = 8.3;
export const chef = {
    name: "Шеф-повар", T: 10, cuts: [2.5, 4.7, 7.0],
    signs(g) {
        text(g, "ВКУСНОЕ СЛОВО", 512, 128, 150, "#ffe9a8", { fit: 980, line: "#c2341c", width: 26 });
        ["10", "11"].forEach((s, i) => {
            g.fillStyle = "#fffdf4";
            g.fillRect(i * 256, 256, 256, 256);
            text(g, s, i * 256 + 128, 392, 190, i ? "#d42a22" : "#1c6b3a");
        });
    },
    cues: [
        [.05, s => s.bossa(2.4)], [.2, s => s.fire(1.6)], [.55, s => { s.whoosh(); s.rex("оп"); }], [1.06, s => s.splat()], [1.28, s => { s.whoosh(); s.rex("оп"); }], [1.8, s => s.splat()], [1.86, s => s.rex("и-и")], [THROW, s => { s.whoosh(); s.whistleUp(.8); s.rex("оп-паа!", { bend: .5 }); }],
        [SPLAT, s => { s.splat(); s.scratch(); }], [3.75, s => s.squeak(.6)], [4.15, s => s.rex("упс")], [4.75, s => s.hype(1)], [5.0, s => s.rex("подаёоом", { bend: .2 })], [5.75, s => { s.clink(); s.choir(1); }], [6.2, s => s.tiles("тадааам!", { sing: [0, 4, 7] })],
        [7.1, s => s.heart(1)], [7.45, s => { s.ding(); s.man("десять!"); }], [7.75, s => { s.ding(5); s.meow(1.2); }], [7.85, s => s.whistleDown(.45)], [PLOP, s => s.splat()], [8.75, s => s.chomp()], [9.1, s => { s.man("одиннадцать!", { speed: 1.2 }); s.cheer(1); }], [9.6, s => s.tada()]
    ],
    draw(t, k) {
        const n = k.chars.length, W = { ...KITCHEN };
        kitchen(t);
        if (t < 2.5) {
            /* Два приличных блина и один — от души */
            const air = [[.55, 1.05], [1.27, 1.79]].map(([a, b]) => seg(t, a, b) % 1), q = air[0] || air[1], wind = ease(t, 1.82, 2.0) * (1 - ease(t, 2.0, 2.1)), u = t - THROW;
            const dip = bump(t, .38, .58) + bump(t, 1.10, 1.30) + wind * 2.2 + (bump(t, 1.03, 1.2) + bump(t, 1.77, 1.88)) * .6, up = u > 0 ? .20 * Math.exp(-u * 4) : 0;
            const P = [0, 1.32 - dip * .09 + up, 1.72], h = u > 0 ? up + u * 7.6 - u * u * 3 : q * (1 - q) * (air[0] ? 1.0 : 1.45);
            counter(1.7, .92, 6, lin(0xd9572a));
            for (let i = 0; i < 12; i++) puff([sin(i / 12 * TAU) * .24, 1.0 + sin(t * 23 + i * 2) * .02, 1.72 + cos(i / 12 * TAU) * .24], .15, [.25, .5, 1.6], .8, PUFF.glow);
            put("hoop", box(0, .95, 1.72, .28, .3, .28), C.black, MAT.metal);
            const tilt = -.10 * dip + up * .8, S = on(trs(...P, tilt));
            S("tube", box(0, -.02, 0, .40, .035, .40), C.black, MAT.metal);
            S("hoop", box(0, .03, 0, .385, .5, .385), C.black, MAT.metal);
            S("limb", box(0, 0, -.38, .045, .84, .035, -PI / 2), C.wood, MAT.wood);
            const spin = u > 0 ? u * 13 : q * PI;
            pancake([0, P[1] + .04 + h, P[2]], [0, cos(spin), sin(spin)], .33);
            if (h < .05 && u < 0) plume(t, [0, 1.4, 1.72], { n: 7, life: 1.1, v: [0, .7, 0], size: .16, a: .25, c: [.9, .9, .9] });
            const see = clamp(h * .5) * .5 + (u > 0 ? .3 : 0);
            rex(trs(0, 0, .1), { t, y: -.08 - dip * .05 + up * .3, lean: .14 - up, bend: .05 + wind * .12, neck: [0, .12 - see * .6 + wind * .15], head: [sin(t * 2.6) * .10 * (1 - wind), .22 - see * .7 + wind * .1, sin(t * 5.2) * .07], jaw: u > 0 ? .7 : .12 + q * .4, tongue: wind * .8, look: [0, -.18 + see * .7], open: u > 0 ? 1 : .55, angry: wind ? -.2 : -.6, wl: [.05, P[1] + .02, .72], wr: [-.05, P[1] + .02, .72], tail: [sin(t * 2.6) * .5, .2] }, { hat: TOQUE });
            sides(k, i => u > 0 ? { ...tileMoves.stand(t, i), look: [0, .32], hl: [.2, .4, .1], hr: [.2, .4, .1] } : { ...tileMoves.stand(t, i), side: sin(t * 5.2 + i * .4) * .10, look: [i < n / 2 ? .22 : -.22, .02 + h * .3] }, { y: .94, z: 1.75, k: .46, wide: 1.95, gap: .62 });
            return { cam: quake(fly(t, [[0, [1.9, 1.9, 5.7], [.1, 1.55, .8], .37, .03], [1.8, [.9, 1.85, 5.1], [.1, 1.62, .8], .38, 0], [2.5, [.5, 1.5, 5.1], [.05, 2.0, .8], .44, -.02]]), t, .03 * fade(t, THROW, .3)), world: { ...W, sh: [[0, 1.2, .8], 3.4] }, focus: [4.2, .5] };
        }
        if (t < 4.7) {
            /* Вид с потолка: блин летит прямо в камеру и прилипает */
            const e = LENS[0], B = M.basis(e, LENS[1]), u = seg(t, 2.5, SPLAT), slide = inQ(seg(t, 3.65, 4.25)), stuck = t > SPLAT;
            counter(1.7, .92, 6, lin(0xd9572a));
            put("tube", box(0, 1.28, 1.72, .40, .035, .40), C.black, MAT.metal);
            put("limb", mul(trs(0, 1.30, 1.34), box(0, 0, 0, .045, .84, .035, -PI / 2)), C.wood, MAT.wood);
            const near = add3(add3(e, B.f, .34), B.u, -slide * .62 - max(0, t - SPLAT) * .012), P = V.mix([0, 2.1, 1.72], near, u);
            const wob = stuck ? Math.exp(-(t - SPLAT) * 7) * sin((t - SPLAT) * 40) * .04 : 0;
            pancake(P, stuck ? B.f : V.norm(V.mix([sin(u * 14), cos(u * 14), .2], B.f, u * u)), stuck ? .27 + wob : lerp(.33, .25, u));
            if (stuck) put("hoop", limb(P, add3(P, B.f, .22), .252 + wob), DOUGH, MAT.cloth);
            if (stuck) put("hoop", limb(P, add3(P, B.f, .20), .212 + wob), CRUST, MAT.cloth);
            const guilt = ease(t, 4.0, 4.3);
            rex(trs(0, 0, .1), mix({ t, y: -.05, lean: -.12, neck: [0, -.35], head: [0, -.45, 0], jaw: .55, open: 1, blink: 0, angry: -.8, look: [0, .3], wl: [.05, 1.34, .66], wr: [-.05, 1.34, .66] }, { t, y: -.12, lean: -.06, neck: [.12, -.22], head: [.10, -.36, .14], jaw: .06, open: .9, angry: -1, blink: t > 4.42 && t < 4.5 ? 1 : 0, look: [-.1, .3], hl: [-.16, .12, .26], hr: [-.16, .12, .26], palm: [0, .3, -1] }, guilt), { hat: TOQUE });
            sides(k, i => ({ ...tileMoves.stand(t, i), lean: -.35, look: [0, .3], hl: [.12, .3, .2], hr: [.12, .3, .2] }), { y: .94, z: 1.75, k: .46, wide: 1.95, gap: .62 });
            return { cam: quake(K.cam(e, LENS[1], .40, .04), t, .05 * fade(t, SPLAT, .3)), world: { ...W, sh: [[0, 1.2, .8], 3.4] }, focus: [4.5, stuck && slide < .7 ? 0 : .4] };
        }
        if (t < 7.0) {
            /* Крышку руками не поднять: коротковаты. Зато есть зубы */
            const bow = ease(t, 4.85, 5.2) * (1 - ease(t, 5.55, 5.85)), up = ease(t, 5.55, 5.85), grip = t > 5.25, sway = sin(t * 3) * .08 * up;
            counter(1.75, .78, 6.4, lin(0xf0e2c4));
            put("ball", box(0, .84, 1.75, 1.75, .045, .52), C.steel, MAT.metal);
            const B = rex(trs(0, .22, -.05), { t, y: -.05 - bow * .36, lean: .06 + bow * .34 - up * .12, bend: bow * .12, neck: [sway, bow * .34 - up * .28], head: [sway, .05 - bow * .12 + up * .16, sway], jaw: grip ? .12 : bow * .9, look: [0, -.25 * bow], open: .7, angry: up ? -.7 : -.1, hl: [.14, up * .10, .2], hr: [.14, up * .10, .2], palm: [0, 1, .3], tail: [sin(t * 5) * .4 * up, .3] }, { hat: TOQUE });
            const knob = at(B.head, [0, -.10, .86]), rest = [0, 1.36, 1.75], D = grip ? V.mix(rest, knob, ease(t, 5.45, 5.65)) : rest, dome = on(trs(D[0], D[1] - .50, D[2], up * .10, 0, sway * .6));
            dome("ball", box(0, 0, 0, 1.62, .42, .47), [.80, .82, .86], MAT.metal);
            dome("tube", box(0, -.02, 0, 1.68, .05, .52), C.gold, MAT.metal);
            dome("ball", trs(0, .47, 0, 0, 0, 0, .085), C.gold, MAT.metal);
            const [s, step] = row(n, 3.6, .38);
            if (up > .02) [...k.word].forEach((ch, i) => tile(trs((i - (n - 1) / 2) * step, .87, 1.8), ch, t > 6.15 ? tileMoves.cheer(t, i) : { ...tileMoves.stand(t, i), blink: t < 5.95 ? 1 : 0, y: K.back(seg(t, 5.75 + i * .04, 6.05 + i * .04)) * .06 }, { k: s, seed: i }));
            if (up) for (let i = 0; i < 16; i++) {
                const q = (t * .6 + i / 16) % 1;
                puff([-1.5 + i * .2, 1 + q * 1.3, 1.6], .3 + q * .4, [.95, .95, .95], .22 * up * (1 - q), PUFF.smoke, i, i);
            }
            sparks(t - 5.7, [0, 1.3, 2.0], 2.6, { n: 34, c: [6, 5, 2], g: 1.5, size: .07 });
            return { cam: fly(t, [[4.7, [-1.3, 2.0, 5.6], [0, 1.5, .8], .37, -.03], [5.5, [-.7, 2.0, 5.1], [0, 1.5, .8], .36, 0], [7.0, [.3, 2.0, 5.5], [0, 1.68, .8], .37, .01]]), world: { ...W, sh: [[0, 1.2, .9], 3.4] }, focus: [4.2, .4] };
        }
        /* Жюри довольно. А блин-то ещё не упал */
        const hit = t - PLOP, eat = ease(t, 8.75, 8.85), eleven = t > 9.1, sq = hit > 0 ? Math.exp(-hit * 6) : 0;
        counter(1.75, .78, 6.4, lin(0xf0e2c4));
        const seeUp = ease(t, 7.95, 8.1) * (hit < 0 ? 1 : 0), seeMan = hit > 0 ? 1 : 0;
        rex(trs(.05, .15, -.45), { ...(eleven ? R.joy(t, .6) : {}), t, ...(eleven ? {} : { y: -.05, lean: -.04, neck: [-seeMan * .35, -.02 - seeUp * .25], head: [-seeMan * .30, .06 - seeUp * .30, .06], look: [-seeMan * .2, seeUp * .3], jaw: hit > 0 ? .06 : .14 + seeUp * .3, open: hit > 0 || seeUp ? 1 : .8, angry: -.8, blink: 0, hl: [-.08, -.02, .26], hr: [-.08, -.02, .26] }) }, { hat: TOQUE });
        const mroot = trs(-.96, .14, .95, 0, .18, 0, 1.12), card = ease(t, 7.3, 7.5), ch2 = ease(t, 7.6, 7.8);
        const J = man(mroot, eleven ? { ...manMoves.joy(t), hr: [.16, .30 + sin(t * 12) * .04, .14], blink: 0 } : { t, y: -sq * .16, head: [0, -.05 + sq * .5, 0], smile: hit < 0 ? 1 : 0, mouth: hit < 0 ? .3 + .2 * abs(sin(t * 9)) * card : eat * (.25 + .35 * abs(sin(t * 16))), hr: [.16, lerp(-.3, .28, K.back(card)), .16], hl: [.10, -.14, .22], flap: hit > 0 ? -.4 : 0 }, { shirt: C.violet });
        const plate = (p, i) => {
            put("limb", box(p[0], p[1] - .12, p[2], .018, .34, .018), C.wood, MAT.wood);
            put("slab", box(p[0], p[1] + .36, p[2], .46, .46, .02), C.white, MAT.matte);
            sign(box(p[0], p[1] + .36, p[2] + .014, .44, .44, 1), [i * 256, 256, 256, 256]);
        };
        const hop = eleven ? abs(sin(t * 6)) * .1 : 0;
        if (card > 0) plate([-1.42, lerp(.55, 1.25, K.back(card)) + hop, 1.50], eleven ? 1 : 0);
        put("box", box(1.0, .30, .95, .7, .6, .9), C.red, MAT.leather);
        cat(trs(1.0, .60, .95, 0, -.15, 0, .95), { t, sit: 1, head: [hit > 0 ? -.55 : 0, hit > 0 ? -.05 : 0, sin(t * 2) * .06], mouth: bump(t, 7.75, 8.1) * .7, look: [hit > 0 ? -.2 : 0, 0], blink: hit > .5 && hit < .6 ? 1 : 0, scared: hit > 0, open: hit > 0 ? 1 : .6, tail: [.6, .2] });
        if (ch2 > 0) plate([1.42, lerp(.55, 1.25, K.back(ch2)), 1.50], 0);
        const [s, step] = row(n, 2.5, .25);
        [...k.word].forEach((ch, i) => tile(trs((i - (n - 1) / 2) * step, .80, 2.02), ch, hit > 0 && !eleven ? { ...tileMoves.stand(t, i), look: [-.25, .15], fear: .6 } : eleven ? tileMoves.cheer(t, i) : tileMoves.stand(t, i), { k: s, seed: i }));
        // Блин: сверху, прямо на макушку, и обвис
        const top = at(J.head, [0, .50, .02]);
        if (hit < 0) pancake([top[0], top[1] + 14 * hit * hit - hit * 3, top[2]], [sin(t * 9) * .4, 1, cos(t * 9) * .3], .36);
        else {
            const H = on(mul(J.head, trs(0, .43, .02, .10, 0, sin(hit * 18) * .12 * Math.exp(-hit * 4))));
            H("ball", box(0, .03, 0, .42, .21 + sq * .1, .42), DOUGH, MAT.cloth);
            H("ball", box(0, .055, 0, .385, .20 + sq * .1, .385), CRUST, MAT.cloth);
            for (let i = 0; i < 9; i++) {
                const a = i / 9 * TAU, len = .10 + hash(i) * .10;
                H("ball", box(sin(a) * .37, -.03 - len * .4 + sin(hit * 22 + i) * .03 * Math.exp(-hit * 4), cos(a) * .37, .13, len, .10, 0, a, 0), DOUGH, MAT.cloth);
            }
            H("ball", box(.06, .25, .02, .09, .05, .09), C.cream, MAT.gloss);
        }
        if (t > 9.1) confetti(t - 9.1, { n: 60, w: 7, d: 4, h: 4.6, spread: 2 });
        return { cam: quake(fly(t, [[7.0, [.9, 1.55, 6.0], [0, 1.45, .6], .38, .02], [8.0, [.2, 1.5, 5.7], [0, 1.5, .6], .39, 0], [8.5, [-.4, 1.5, 5.2], [-.18, 1.5, .7], .39, -.02], [9.1, [-.3, 1.5, 5.3], [-.10, 1.5, .7], .39, 0], [10, [0, 1.6, 6.1], [0, 1.6, .7], .38, 0]]), t, .05 * fade(t, PLOP, .3)), world: { ...W, sh: [[0, 1.1, .8], 3.2] }, focus: [4.4, .4] };
    },
    ink(e, t) {
        e.title("ОБЪЕДЕНИЕ!", .5, .89, t - 9.15, 11, { from: 9.15, rot: -.02, cols: ["#fff8dc", "#ffcf4a", "#e2701a"], side: "#5a2208" });
    }
};

/* ================= Фокус-покус ================= */
const THEATRE = { ...HALL, sun: [-.30, .72, .66], sunC: [2.5, 2.15, 1.75], up: [.22, .17, .26], dn: [.16, .08, .08], rimA: [1.0, .28, .22], rimB: [.35, .22, .9], fog: [.05, .01, .04, .010], expo: .95, mirror: 0 };
const VELVET = lin(0xa3152a), HATZ = 1.6, HATY = .60, HAT = .86, BRIM = HATY + .56 * HAT;
function theatre(t) {
    floor("plane", box(0, 0, 1.5, 16, 1, 9), [.42, .24, .13], MAT.wood, [1.2, 0, 0, 0]);
    curtain(-7.2, 7.2, -2.7, 6.6, VELVET);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) put("tube", box(s * (4.5 + i * .4), 0, .6 + i * .25, .30, 6.6, .24), i % 2 ? VELVET : VELVET.map(v => v * .7), MAT.cloth);
    for (let i = 0; i < 19; i++) put("ball", box(-6.3 + i * .7, 5.0, -2.3, .42, .55, .25), VELVET.map(v => v * .8), MAT.cloth);
    put("tube", mul(trs(-7, 5.45, -2.25, 0, 0, -PI / 2), box(0, 0, 0, .07, 14, .07)), C.gold, MAT.metal);
    for (let i = 0; i < 13; i++) {                   // рампа
        put("ball", box(-4.8 + i * .8, .02, 4.3, .20, .14, .16), C.gold, MAT.metal);
        neon(trs(-4.8 + i * .8, .10, 4.2, 0, 0, 0, .10), [1, .75, .4], 3);
    }
    for (const s of [1, -1]) beam([s * 5.2, 6.2, 4.5], [s * .3, 0, .9], .12, 1.7, s > 0 ? [.18, .13, .26] : [.26, .19, .12], 1);
    // Столик со звёздами
    put("box", box(0, HATY / 2 - .03, HATZ, 1.42, HATY, 1.24), lin(0x3b1f7a), MAT.cloth);
    put("box", box(0, HATY - .03, HATZ, 1.52, .06, 1.34), C.gold, MAT.metal);
    for (let i = 0; i < 3; i++) for (const r of [0, 1]) put("box", mul(trs(-.42 + i * .42, .26 + (i % 2) * .10, HATZ + .625, 0, 0, r * PI / 4), box(0, 0, 0, .13, .13, .02)), C.yellow, MAT.gloss);
}
// Шляпа дном вниз. o: side — наклон, sq — сжатие, y — подскок
function topper(o = {}) {
    const H = on(mul(trs(0, HATY + (o.y || 0), HATZ, 0, 0, o.side || 0), box(0, 0, 0, HAT * (1 + (o.sq || 0) * .4), HAT * (1 - (o.sq || 0)), HAT * (1 + (o.sq || 0) * .4)))), INKY = [.018, .016, .024];
    H("tube", box(0, .01, 0, .45, .55, .45), INKY, MAT.cloth);
    H("tube", box(0, .36, 0, .462, .13, .462), C.red, MAT.gloss);
    H("tube", box(0, .53, 0, .68, .035, .64), INKY, MAT.cloth);
    H("tube", box(0, .545, 0, .43, .025, .43), [.001, .001, .002], MAT.matte);
    H("hoop", box(0, .57, 0, .41, .25, .41), [.05, .045, .07], MAT.cloth);
}
// Бабочка на шее
function bow(B, col = C.red) {
    const N = on(mul(B.chest, trs(0, .30, .43, -.25)));
    for (const s of [1, -1]) N("cone", mul(trs(s * .24, 0, 0, 0, 0, s * PI / 2), box(0, 0, 0, .13, .24, .07)), col, MAT.gloss);
    N("ball", trs(0, 0, .02, 0, 0, 0, .065), col, MAT.gloss);
}
// Хвост из шляпы: m — сколько вытянуто
const HOLD = [0, 1.40, .80];
function ownTail(m, wob, grab = HOLD) {
    const a = [0, BRIM - .2, HATZ], P = [a, [0, 2.05, HATZ + .05], [wob * .5, 1.95, grab[2] + .15], [wob, grab[1] - .16, grab[2] - .12]], n = 14;
    const bez = u => [0, 1, 2].map(i => lerp(a[i], P[0][i] * (1 - u) ** 3 + 3 * P[1][i] * u * (1 - u) ** 2 + 3 * P[2][i] * u * u * (1 - u) + P[3][i] * u ** 3, m));
    let p = bez(0);
    for (let i = 1; i <= n; i++) {
        const q = bez(i / n), r = lerp(.20, .045, i / n);
        put("limb", limb(p, q, r), C.rex, MAT.scales);
        put("ball", trs(...q, 0, 0, 0, r), C.rex, MAT.scales);
        if (i % 2 === 0 && i < n) {
            const d = V.norm(V.sub(q, p)), up = V.norm(V.cross([1, 0, 0], d)), b = add3(q, up, r * .8);
            put("cone", limb(b, add3(b, up, .06 + r * .55), .03 + r * .22), C.spike, MAT.gloss);
        }
        p = q;
    }
}
const EARS = t => add => {
    for (const s of [1, -1]) {
        const E = mul(trs(s * .13, .40, .02, -.12, 0, -s * .16 + sin(t * 5 + s) * .05), trs(0, 0, 0));
        add("ball", mul(E, box(0, .36, 0, .105, .40, .07)), C.white, MAT.cloth);
        add("ball", mul(E, box(0, .36, .035, .062, .30, .05)), C.pink, MAT.cloth);
        if (s < 0) add("ball", mul(E, box(-.09, .74, .03, .15, .095, .07, 0, 0, .35)), C.white, MAT.cloth);
    }
};
const SUCK = 7.62, POP = 8.85;
export const magic = {
    name: "Фокус-покус", T: 10.4, cuts: [2.5, 4.8, 7.1],
    cues: [
        [.05, s => s.spy(2.4)], [.35, s => s.rex("следите за лапками", { speed: 1.25 })], [1.55, s => s.clink()], [1.85, s => s.clink()], [2.02, s => { s.zap(); s.choir(.6); }], ...[0, 1, 2, 3, 4].map(i => [2.68 + i * .22, s => { s.pop(); s.hop(i, 3); }]), [3.9, s => s.tiles("ураа!")], [4.2, s => s.cheer(.9)],
        [4.9, s => s.rex("там ещё что-то", { speed: 1.2 })], [5.35, s => s.slurp()], [5.85, s => s.rex("ой!")], [6.2, s => s.rex("ай!")], [6.55, s => s.rex("хм-мм")], [6.85, s => s.gasp()], [7.15, s => s.rex("ыыыы", { bend: .7 })], [SUCK, s => { s.slurp(); s.whistleUp(.3); }], [SUCK + .3, s => s.pop()], [8.05, s => s.crickets(.6)], [8.45, s => s.rumble(.4)],
        [POP, s => { s.pop(); s.fanfare(); }], [9.15, s => s.rex("тадааам!", { sing: [0, 4, 7] })], [9.75, s => s.tiles("кролик!", { speed: 1.1 })]
    ],
    draw(t, k) {
        const n = k.chars.length, W = { ...THEATRE, sh: [[0, 1.1, 1.1], 3.6] };
        theatre(t);
        const [s, step] = row(n, t > 7 ? 3.9 : 4.2, t > 7 ? .42 : .52), spot = i => [(i - (n - 1) / 2) * step, 0, 2.95];
        if (t < 2.5) {
            /* Пассы и два удара палочкой */
            topper({ sq: .10 * (fade(t, 1.58, .2) + fade(t, 1.88, .2)) });
            const w = ease(t, .2, .5) * (1 - ease(t, 1.2, 1.4)), knock = bump(t, 1.35, 1.62) + bump(t, 1.62, 1.92), done = ease(t, 2.0, 2.15);
            const B = rex(trs(0, 0, 0), { t, y: -.06 + done * .05, lean: .10 - done * .14, twist: sin(t * 3.4) * .16 * w, neck: [sin(t * 3.4) * .25 * w, .05 - done * .1], head: [sin(t * 3.4 - .5) * .22 * w, .20 - done * .22, sin(t * 3.4) * .12 * w], look: [0, -.15 + done * .2], jaw: .10 + .25 * w * abs(sin(t * 11)) + done * .4, angry: done ? -.6 : .5, open: .5 + done * .4, hl: [.10 + sin(t * 6.8) * .08 * w, -.02 + cos(t * 6.8) * .08 * w, .26], hr: [.0 + sin(t * 6.8) * .10 * w, .02 - knock * .16 + done * .1, .28], tail: [sin(t * 3.4) * .8, .4] });
            bow(B);
            const h = at(B.chest, [-.33 + sin(t * 6.8) * .1 * w, .02 - knock * .16 + done * .1, .50]), tip = V.mix([h[0] + .1 + sin(t * 6.8) * .3 * w, h[1] + .34, h[2] + .38], [-.12, BRIM + .06, HATZ - .3], clamp(knock));
            put("limb", limb(h, tip, .030), [.02, .02, .02], MAT.gloss);
            put("limb", limb(V.mix(h, tip, .72), tip, .036), C.white, MAT.gloss);
            for (let i = 0; i < 14 * w; i++) puff(add3(tip, [(hash(i + down(t * 9)) - .5) * .4, (hash(i * 3 + down(t * 9)) - .5) * .4, 0]), .07, [4, 3, 1], .7 * hash(i * 7 + down(t * 12)), PUFF.glow, 0, 0, .6);
            sparks(t - 2.0, [0, BRIM, HATZ], 3, { n: 40, c: [3, 2, 7], g: 1, size: .09 });
            if (done) light([0, BRIM + .3, HATZ], [2.4 * done, 1.4 * done, 5 * done], 4);
            return { cam: fly(t, [[0, [-2.2, 2.3, 5.8], [0, 1.35, .8], .35, -.04], [1.4, [-1.0, 2.1, 4.9], [0, 1.5, .8], .33, 0], [2.5, [-.3, 1.9, 4.8], [0, 1.6, .8], .36, 0]]), world: W, focus: [4.6, .5] };
        }
        if (t < 4.8) {
            /* Слово выпрыгивает по букве */
            const beat = seg(t, 2.65, 4.05), kick = beat > 0 && beat < 1 ? abs(sin((t - 2.65) / .22 * PI)) : 0, proud = ease(t, 4.05, 4.3);
            topper({ sq: .16 * kick, side: sin(t * 28) * .04 * kick });
            const B = rex(trs(0, 0, 0), { t, y: -.06 + kick * .05, lean: -.05 - proud * .08, neck: [sin(t * 5) * .12, -.05 - proud * .15], head: [sin(t * 5 + 1) * .16, .12 - proud * .15, 0], look: [0, -.12 + proud * .2], jaw: .35 + kick * .3 - proud * .2, open: 1 - proud * .85, blink: proud * .5, angry: -.6, hl: [.14 + proud * .06, .02, .18], hr: [.14 + proud * .06, .02, .18], palm: [0, 1, .3], tail: [0, .4], wag: .3, wagT: t * 9 });
            bow(B);
            [...k.word].forEach((ch, i) => {
                const a = 2.62 + i * 1.35 / n, q = seg(t, a, a + .62), e = spot(i), p = [lerp(0, e[0], q), lerp(BRIM - .3, 0, q) + 5.4 * q * (1 - q), lerp(HATZ, e[2], q)];
                if (!q) return;
                tile(trs(...p, q < 1 ? q * TAU : 0), ch, q < 1 ? tileMoves.fly(t, i) : { ...tileMoves.cheer(t, i), squash: .3 * fade(t, a + .62, .25) }, { k: s, seed: i });
            });
            if (kick) sparks((t - 2.65) % .22 * 2.4, [0, BRIM, HATZ], 2.2, { n: 14, seed: down((t - 2.65) / .22) * 15, c: [3, 2, 7], size: .07 });
            confetti(t - 4.05, { n: 50, w: 6, d: 4, h: 4.5, spread: 1.6 });
            return { cam: fly(t, [[2.5, [.6, 2.6, 6.6], [0, 1.5, 1], .38, .02], [4.8, [-.2, 2.4, 6.7], [0, 1.3, 1], .36, 0]]), world: W, focus: [5.6, .4] };
        }
        if (t < 7.1) {
            /* Что-то зелёное, и дёргать его почему-то больно */
            const dig = ease(t, 4.85, 5.05) * (1 - ease(t, 5.3, 5.55)), m = K.back(seg(t, 5.3, 5.65)), tug = bump(t, 5.75, 5.98) + bump(t, 6.1, 6.33), think = ease(t, 6.45, 6.6), back = ease(t, 6.68, 6.85);
            topper({ side: sin(t * 30) * .05 * dig, sq: tug * .05 });
            if (m > 0) ownTail(m, sin(t * 5) * .06, [0, HOLD[1] + tug * .05, HOLD[2] - tug * .12]);
            const B = rex(trs(0, 0, 0), { t, z: tug * .16, y: -.08 + tug * .10 - dig * .12, lean: .10 + dig * .28 - tug * .22, bend: dig * .15, twist: back * .55, neck: [back * .85, .05 + dig * .25 + think * .10 - back * .1], head: [back * .75 + think * (1 - back) * sin(t * 4) * .1, .22 + dig * .2 + think * .05 - tug * .4, think * .22 * (1 - back)], jaw: tug * .9 + .06 + back * .5, tongue: dig * .7, open: max(tug, back, .5), angry: dig ? .4 : -.7, look: [back * .3, -.28 * (1 - back) * (1 - tug)], blink: 0, ...(dig || !m ? { hl: [-.10, -.24, .28], hr: [-.10, -.24, .28] } : { wl: [.07, HOLD[1] - .02 + tug * .05, HOLD[2] - .1 - tug * .1], wr: [-.07, HOLD[1] + .06 + tug * .05, HOLD[2] - tug * .1] }) }, { noTail: 1 });
            bow(B);
            // Там, где был хвост, торчит заплатка
            if (tug > .2) for (let i = 0; i < 5; i++) puff(at(B.hips, [(i - 2) * .16, .25 + abs(i - 2) * -.06, -.62 - tug * .15]), .10, [5, 3.4, .8], tug, PUFF.glow, 0, 0, .6);
            const [s2] = row(n, 2.6, .34);
            [...k.word].forEach((ch, i) => tile(trs(-1.3 - (i % 2) * .55, 0, 3.1 - i * .30, 0, .9), ch, { ...tileMoves.stand(t, i), look: [0, .2], fear: tug, hl: [.05, .2 * tug, .2], hr: [.05, .2 * tug, .2] }, { k: s2 * 1.2, seed: i }));
            return { cam: quake(fly(t, [[4.8, [3.7, 1.7, 3.4], [0, 1.45, .85], .37, .02], [6.4, [3.6, 1.7, 2.9], [0, 1.5, .70], .35, 0], [7.1, [3.7, 1.75, 2.3], [0, 1.5, .45], .36, -.02]]), t, .02 * tug), world: { ...W, sun: [.55, .70, .45] }, focus: [4.2, .5] };
        }
        /* Дёрнул посильнее */
        const pull = ease(t, 7.15, 7.5), q = seg(t, SUCK, SUCK + .3), out = t - POP, shake = bump(t, 8.42, 8.85), burst = K.back(seg(t, POP, POP + .28)), jump = bump(t, 8.0, 8.14) * .10;
        topper({ side: sin(t * 44) * .10 * shake + fade(t, SUCK + .3, .4) * sin(t * 25) * .2, sq: fade(t, SUCK + .28, .4) * .3 + shake * .22 - (out > 0 ? Math.exp(-out * 7) * .2 : 0), y: jump + shake * abs(sin(t * 22)) * .05 });
        if (q < 1) {
            const e = inQ(q), P = q ? mul(trs(0, lerp(1.2, BRIM, e) + sin(q * PI) * .7, lerp(0, HATZ, e), q * 4.2, q * 2, 0, lerp(1, .06, e)), trs(0, -1.2, 0)) : trs(0, 0, 0);
            if (!q) ownTail(1, sin(t * 60) * .02, [0, HOLD[1] - pull * .03, HOLD[2] - pull * .14]);
            const B = rex(P, q ? R.tumble(t) : { t, y: -.10 - pull * .10, z: -pull * .12, lean: .10 - pull * .40, neck: [0, .05 + pull * .1], head: [sin(t * 50) * .03 * pull, .12, 0], jaw: .2 + pull * .2, blink: pull, angry: 1, wl: [.07, HOLD[1] - .02, HOLD[2] - .2], wr: [-.07, HOLD[1] + .06, HOLD[2] - .1], fl: [.1, 0, .25, -.2], fr: [.1, 0, .25, -.2] }, { noTail: 1 });
            bow(B);
        }
        if (t > SUCK + .25) for (let i = 0; i < 18; i++) {
            const a = i / 18 * TAU, d = (t - SUCK - .25) / .9;
            if (d < 1) puff([cos(a) * (.2 + d * .8), BRIM + .1 + d * .6 * hash(i), HATZ + sin(a) * (.2 + d * .5)], .25 + d * .4, [.55, .38, .75], .6 * (1 - d), PUFF.smoke, a, i);
        }
        if (out > 0) {
            // Кролик, просто крупный
            const y = lerp(-2.1, -.64, burst), joy = out > .3 ? 1 : 0;
            const B = rex(trs(0, y, HATZ - .22), { t, side: sin(t * 4) * .06 * joy, neck: [sin(t * 4) * .14 * joy, -.02], head: [sin(t * 4 + 1) * .10 * joy, .02, sin(t * 4) * .14 * joy], jaw: joy ? .30 + abs(sin(t * 8)) * .25 * (1 - ease(t, 9.9, 10)) : .8, open: joy ? .6 : 1, angry: -.7, look: [0, .02], hl: [.06, .16, .16], hr: [.06, .16, .16], fl: [0, 0, -.15, 0], fr: [0, 0, -.15, 0] }, { noTail: 1, hat: EARS(t) });
            bow(B);
            pop(out, [0, BRIM + .1, HATZ], { n: 50, v: 6 });
            sparks(out, [0, BRIM + .2, HATZ], 4, { n: 40, c: [6, 4, 1.5], g: 2, size: .08 });
        }
        [...k.word].forEach((ch, i) => {
            const e = spot(i), turn = clamp(-e[0] * .5, -1, 1) + PI * (abs(e[0]) < step * .6 ? .75 : .72) * (e[0] > 0 ? -1 : 1), a = lerp(0, turn, ease(t, SUCK + .1, SUCK + .4) * (1 - ease(t, POP + .3, POP + .55)));
            tile(trs(e[0], 0, e[2], 0, a), ch, out > .3 ? tileMoves.cheer(t, i) : t > SUCK ? { ...tileMoves.stand(t, i), fear: 1, lean: .10, y: out > 0 ? bump(out, 0, .3) * .3 : 0 } : { ...tileMoves.stand(t, i), look: [e[0] > 0 ? -.2 : .2, .1] }, { k: s, seed: i, back: 1 });
        });
        return { cam: quake(fly(t, [[7.1, [1.5, 2.3, 6.3], [0, 1.4, 1], .36, .02], [SUCK, [1.0, 2.3, 6.1], [0, 1.35, 1], .35, 0], [8.7, [.2, 2.3, 5.8], [0, .95, 1.5], .30, 0], [9.0, [0, 2.2, 6.3], [0, 1.25, 1.5], .37, 0], [10.4, [-.3, 2.1, 6.1], [0, 1.2, 1.5], .36, -.01]]), t, .05 * fade(t, POP, .3)), world: W, focus: [4.9, .4] };
    },
    ink(e, t) {
        e.title("ФОКУС УДАЛСЯ!", .5, .90, t - 9.35, 10.5, { from: 9.35, rot: -.02, cols: ["#fff", "#e6c8ff", "#a05cff"], side: "#32105e" });
    }
};

/* ================= Родео ================= */
const NOON = { ...DAY, sun: [-.42, .66, .62], sunC: [2.7, 2.2, 1.6], up: [.36, .40, .50], dn: [.30, .19, .10], rimA: [.6, .36, .14], fog: [.86, .68, .48, .008], sky: { top: lin(0x2f77bc), mid: lin(0x8cc0dc), low: lin(0xffe2ae), land: lin(0xb77a48), sun: [1.2, 1, .7], clouds: .7 }, expo: .82, far: 160 };
const SAND = [.82, .60, .38], BIG = 1.25, LOOSE = 6.25, LAND = 7.0, BOARD = -2.9;
// Резиновая утка. p: angry, beak 0…1, flap, look, blink, squash; hat
function duck(root, p = {}, hat) {
    const sq = p.squash || 0, D = on(mul(root, box(0, 0, 0, 1 + sq * .4, 1 - sq, 1 + sq * .4))), Y = lin(0xffc818), O = lin(0xf07a12), G = MAT.gloss;
    D("ball", box(0, .66, 0, .72, .62, .94), Y, G);
    D("ball", box(0, .84, .42, .54, .54, .50), Y, G);
    D("ball", box(0, 1.02, -.84, .30, .15, .42, .75), Y, G);
    for (const s of [1, -1]) D("ball", mul(trs(s * .62, .92, .05, 0, 0, s * (p.flap || 0)), box(s * .06, -.10, -.12, .13, .30, .50, .15)), Y, G);
    const h = p.head || [0, 0, 0], H = mul(trs(0, 1.18, .62), trs(0, 0, 0, h[1], h[0], h[2])), F = (n, q, c, mat, x) => D(n, mul(H, q), c, mat, x), b = p.beak || 0;
    F("ball", trs(0, .30, .06, 0, 0, 0, .45), Y, G);
    F("ball", box(0, .22, .56, .25, .075, .27, -.12 - b * .35), O, G);
    F("ball", box(0, .15 - b * .06, .50, .20, .055, .22, .10 + b * .5), O, G);
    const blink = clamp(p.blink ?? 0), look = p.look || [0, 0];
    for (const s of [1, -1]) {
        F("ball", trs(s * .20, .42, .40, 0, s * .30, 0, .125), [.05, .05, .06], MAT.eye, [look[0] - s * .1, look[1], .5, 0]);
        F("lid", trs(s * .20, .42, .40, lerp(-.9 + (p.angry || 0) * .45, 1.2, blink), s * .30, s * (p.angry || 0) * .75, .134), Y, G);
        if (p.angry > .3) F("limb", mul(trs(s * .07, .52, .50, 0, 0, -s * 1.12), box(0, 0, 0, .035, .28, .03)), C.dark, MAT.matte);
    }
    if (hat) hat(F);
    return { head: mul(root, H) };
}
function arena(t, board) {
    put("plane", box(0, 0, -20, 160, 1, 120), [.60, .40, .22], MAT.sand);
    for (let i = 0; i < 21; i++) {                   // забор полукругом
        const a = (i / 20 - .5) * PI * 1.12, p = [sin(a) * 7.4, 0, .4 - cos(a) * 5.6], b = ((i + 1) / 20 - .5) * PI * 1.12, q = [sin(b) * 7.4, 0, .4 - cos(b) * 5.6];
        put("limb", box(...p, .10, 1.25, .10), C.wood, MAT.wood);
        if (i < 20) for (const y of [.45, .95]) rod(add3(p, [0, y, 0]), add3(q, [0, y, 0]), .055, C.wood, 0, MAT.wood);
    }
    for (let i = 0; i < 6; i++) {                    // трибуны
        const a = (i / 5 - .5) * 1.9;
        for (let r = 0; r < 2; r++) put("card", mul(trs(sin(a) * (11 + r * 1.4), 1.5 + r * 1.6, 1 - cos(a) * (9.5 + r * 1.4), 0, -a), box(0, 0, 0, 5.2, 1.9, 1, -.3)), ONE, MAT.crowd, [11 + r * 2, 3, 1.2, 1]);
    }
    for (let i = 0; i < 24; i++) {                   // флажки
        const u = i / 23, x = lerp(-7, 7, u);
        put("cone", box(x, 3.9 - sin(u * PI) * .7, -6.0, .16, -.34, .02, 0, 0, sin(t * 3 + i) * .15), [C.red, C.yellow, C.teal, C.white][i % 4], MAT.cloth);
    }
    for (const s of [1, -1]) put("limb", box(BOARD + s * 2.0, 0, -6.2, .10, 5.4, .10), C.wood, MAT.wood);
    put("box", box(BOARD, 4.95, -6.2, 4.5, 1.7, .16), lin(0x5a3216), MAT.wood);
    sign(box(BOARD, 5.38, -6.1, 4.1, .62, 1), [0, 0, 1024, 160]);
    sign(box(BOARD, 4.60, -6.1, 3.2, .80, 1), [(board % 4) * 256, 192 + down(board / 4) * 96, 256, 64], 1);
}
const herd = (k, t, move) => {               // плитки у забора
    const n = k.chars.length, [s, step] = row(n, 6.4, .72);
    [...k.word].forEach((ch, i) => tile(trs((i - (n - 1) / 2) * step + (i < n / 2 ? -1.25 : 1.25) * K.view.w, 0, -3.2 + abs(i - (n - 1) / 2) * .12), ch, move(i), { k: s, seed: i }));
};
export const rodeo = {
    name: "Родео", T: 10, cuts: [2.6, 4.7, 6.75],
    signs(g) {
        text(g, "РОДЕО: УДЕРЖИСЬ 8 СЕКУНД", 512, 82, 90, "#ffe9b0", { fit: 980 });
        for (let i = 0; i < 9; i++) {
            g.fillStyle = "#120a06";
            g.fillRect((i % 4) * 256, 192 + down(i / 4) * 96, 256, 64);
            text(g, i === 8 ? "8 РЕКОРД!" : i + " СЕК", (i % 4) * 256 + 128, 226 + down(i / 4) * 96, 52, i === 8 ? "#ffe14d" : "#ff7a3c", { fit: 236 });
        }
    },
    cues: [
        [.05, s => s.whistling()], [.35, s => s.rex("это же утка", { speed: 1.05 })], [1.05, s => s.rex("ха-ха-ха")], [1.35, s => s.squeak(.8)], [1.75, s => s.bell()], [1.95, s => { s.scratch(); s.bass(); }], [2.25, s => s.rex("ой")], [2.6, s => { s.boing(); s.chase(3.5); s.cheer(2); }], [2.9, s => s.yeehaw()], [3.2, s => { s.squeak(.7); s.boing(); }], [3.76, s => { s.squeak(.6); s.boing(); }], [4.3, s => { s.squeak(.7); s.boing(); }],
        [4.75, s => s.skid(1.2)], [5.0, s => s.rex("ммммм!", { bend: .4 })], [5.45, s => s.tiles("ты держишься?", { speed: 1.4, bend: .4 })], [LOOSE - .1, s => s.rex("дааааааа!", { bend: 1, speed: .7 })], [LOOSE, s => { s.pop(); s.whistleUp(.5); }], [LAND, s => { s.boom(.7); s.crash(); }], [7.35, s => s.crickets(.5)], [7.85, s => { s.yeehaw(); s.cheer(2); }], [8.05, s => s.squeak(.8)], [8.6, s => { s.fanfare(); s.squeak(.7); }], [9.35, s => s.rex("кря")]
    ],
    draw(t, k) {
        const W = { ...NOON }, secs = t < 2.6 ? 0 : t < 4.7 ? 1 + down((t - 2.6) / .7) : t < 6.75 ? min(7, 4 + down((t - 4.7) / .5)) : t < 7.75 ? 7 : 8;
        arena(t, secs);
        const STETSON = add => cowboy(add, .43, .06, 1.05), ride = { fl: [.60, .30, .30, .1, .3], fr: [.60, .30, .30, .1, .3] };
        for (let i = 0; i < 14; i++) {
            const b = (hash(i) + t * .10) % 1;
            puff([-8 + b * 16, .2 + hash(i * 3), -3 + hash(i * 5) * 5], .6 + hash(i * 7) * .6, SAND, .12 * sin(b * PI), PUFF.smoke, i, i);
        }
        if (t < 2.6) {
            /* Самое опасное животное на арене */
            const mad = ease(t, 1.92, 2.02), ha = t > .95 && t < 1.7 ? 1 : 0, sag = mad * .12 * (1 + sin(t * 40) * .15);
            const root = trs(0, 0, -.4, 0, 0, 0, BIG);
            duck(root, { squash: .03 + sag + bump(t, 1.35, 1.6) * .06, angry: mad, blink: mad ? 0 : t < 1.9 ? .42 : 0, beak: bump(t, 1.35, 1.6) * .8, head: [sin(t * 1.4) * .10 * (1 - mad), mad * .15, sin(t * 1.8) * .10 * (1 - mad)], look: [0, mad * .05] });
            const laugh = R.laugh(t);
            rex(trs(0, .84 - sag * 1.2, -1.02), { t, ...(ha ? laugh : { y: 0, lean: -.05, neck: [sin(t * 2) * .08, .05 + mad * .22], head: [sin(t * 2) * .1, .06 + mad * .28, 0], jaw: mad ? .10 : .12 + abs(sin(t * 12)) * .3 * (t > .35 && t < .95 ? 1 : 0), open: mad ? 1 : .35, angry: mad ? -1 : -.1, look: [0, -.28 * mad], blink: 0, hl: [.08, -.06, .2], hr: [.08, -.06, .2] }), ...ride }, { hat: STETSON, chain: 1 });
            // Загон
            for (const s of [1, -1]) {
                put("box", box(s * 1.62, .85, 1.35, .26, 1.7, .26), C.wood, MAT.wood);
                put("box", box(s * 1.62, .85, -2.4, .26, 1.7, .26), C.wood, MAT.wood);
                for (const y of [.35, .95, 1.5]) rod([s * 1.62, y, -2.4], [s * 1.62, y, 1.35], .07, C.wood, 0, MAT.wood);
            }
            for (const y of [.30, .72]) rod([-1.6, y, 1.38], [1.6, y, 1.38], .07, C.red, 0, MAT.gloss);
            herd(k, t, i => t > 1.92 ? { ...tileMoves.stand(t, i), fear: 1, hl: [.05, .25, .2], hr: [.05, .25, .2] } : tileMoves.cheer(t * .8, i));
            return { cam: quake(fly(t, [[0, [2.5, 1.5, 6.4], [0, 1.85, -.5], .38, .03], [1.8, [1.0, 1.4, 5.8], [0, 1.9, -.4], .38, 0], [2.02, [.3, 1.55, 4.9], [0, 1.95, 0], .34, 0], [2.6, [.1, 1.55, 4.5], [0, 2.0, 0], .35, 0]]), t, .02 * mad), world: { ...W, sh: [[0, 1.4, -.4], 4] }, focus: [5.4, .4] };
        }
        if (t < 4.7) {
            /* Скачки */
            const f = (t - 2.6) / .56, i = down(f), u = f - i, h = 4 * u * (1 - u) * (1.0 + .35 * (i % 2)), yaw = [.5, -.55, .7, -.45, .2], a = lerp(yaw[i], yaw[min(4, i + 1)], smooth(u)), pitch = lerp(-.42, .46, smooth(u)), land = Math.exp(-u * 9) * (i ? 1 : 0) + Math.exp(-(1 - u) * 14);
            const x = [-.6, .7, -.5, .6, 0], X = lerp(x[i], x[min(4, i + 1)], u), root = trs(X, h, -.8, pitch, a, sin(f * PI) * .16, BIG);
            duck(root, { squash: land * .22 - .06 * (u > .15 && u < .8), angry: 1, beak: bump(u, .05, .5), flap: h * .5, head: [sin(f * 5) * .15, -pitch * .5, 0] });
            const seat = mul(root, trs(0, .84 + bump(u, .35, .95) * .28, -.54, 0, 0, 0, 1 / BIG));
            rex(mul(seat, trs(0, 0, 0, -pitch * .5)), { t, lean: pitch * -.7, side: sin(f * PI) * -.35, neck: [sin(f * 4) * .25, pitch * -.5], head: [sin(f * 4) * .2, pitch * -.7, sin(f * 6) * .25], jaw: .8, tongue: .9, open: 1, angry: -1, blink: 0, hl: [.20, .10 + sin(f * 9) * .12, .1], hr: [.0, -.16, .28], tail: [sin(f * 4) * .8, .5], ...ride }, { hat: add => cowboy(add, .43 + bump(u, .3, 1) * .30, .06, 1.05), chain: 1 });
            if (i) dust((u * .56) * 1.4, [X, 0, -.8], { r: 2.2, c: SAND, size: .5 });
            herd(k, t, j => tileMoves.cheer(t, j));
            return { cam: quake(fly(t, [[2.6, [-1.6, 1.1, 7.6], [0, 2.35, -.8], .45, -.05], [4.7, [1.4, 1.2, 7.4], [0, 2.45, -.8], .45, .05]]), t, .05 * land), world: { ...W, sh: [[0, 1.8, -.8], 4.8] }, focus: [7, .3] };
        }
        if (t < 6.75) {
            /* Держится зубами. Главное — не отвечать на вопросы */
            const turn = q => -PI / 2 - .55 + TAU * (smooth(seg(q, 4.7, 5.7)) - 1) + .8 * max(0, q - 5.6), gone = t - LOOSE, a = turn(min(t, LOOSE)) + max(0, gone) * 2 * Math.exp(-gone), root = trs(0, abs(sin(t * 11)) * .12, -.9, 0, a, 0, BIG);
            duck(root, { angry: gone > 0 ? .2 : 1, beak: gone > .15 ? .5 : 0, head: [gone > 0 ? 0 : -.2, 0, 0], squash: .04 * sin(t * 22) });
            const pose = { t, fly: 1, neck: [0, -.55], head: [0, -.62, 0], jaw: gone > -.1 ? 1 : .10, tongue: gone > -.1 ? 1 : 0, open: 1, angry: -1, blink: 0, look: [0, .1], bend: -.10, hl: [.16, -.1 + sin(t * 25) * .06, -.05], hr: [.16, -.1 - sin(t * 25) * .06, -.05], fl: [.08, -.05 + sin(t * 21) * .12, -.12 + cos(t * 21) * .1, .8], fr: [.08, -.05 - sin(t * 21) * .12, -.12 - cos(t * 21) * .1, .8], tail: [sin(t * 9) * .3, .1] };
            const bite = probe(() => at(rex(trs(0, 0, 0), pose, { still: 1 }).head, [0, -.08, .88])), hook = q => mul(trs(0, 0, -.9, 0, turn(q), 0, 1), trs(0, 1.55 + sin(t * 14) * .05, -1.50, PI / 2 - .10, 0, 0));
            if (gone < 0) rex(mul(hook(t), trs(-bite[0], -bite[1], -bite[2])), pose, { hat: STETSON, chain: 1 });
            else {
                // Отпустил: улетает по касательной вверх
                const m = hook(LOOSE), c = at(mul(m, trs(-bite[0], -bite[1], -bite[2])), [0, 1.2, 0]), q = add3(c, [4.5, 7.5, 1.5], gone);
                rex(mul(trs(q[0], q[1] - 2.5 * gone * gone, q[2], gone * 7, gone * 5, 0), trs(0, -1.2, 0)), R.tumble(t), { hat: STETSON, chain: 1 });
            }
            for (let i = 0; i < 40; i++) {
                const q = (t * 1.3 + i / 40) % 1, b = a - q * 2 + i;
                puff([sin(b) * (1 + q * 2.2), .1 + q * .8, -.9 + cos(b) * (1 + q * 2.2)], .4 + q * .7, SAND, .45 * (1 - q), PUFF.smoke, b, i);
            }
            herd(k, t, i => gone > .1 ? { ...tileMoves.stand(t, i), look: [.2, .35], hl: [.1, .3, .2], hr: [.1, .3, .2] } : tileMoves.panic(t, i));
            return { cam: quake(fly(t, [[4.7, [.4, 1.9, 7.4], [0, 1.7, -.9], .43, -.04], [5.5, [.5, 1.7, 6.9], [.5, 1.7, -.9], .40, 0], [6.2, [.9, 1.6, 6.0], [1.35, 1.85, -.9], .40, .03], [6.75, [.4, 1.5, 7.0], [.9, 2.7, -.9], .47, 0]]), t, .02), world: { ...W, sh: [[0, 1.4, -.9], 5] }, focus: [7, .25] };
        }
        /* Пыль осела. Кто на ком — не уточняли */
        const u = t - LAND, show = ease(t, 7.6, 7.85), f = (t - 7.85) / .52, i = down(max(0, f)), v = f > 0 ? f - i : 0, hop = t > 9.2 ? 0 : 4 * v * (1 - v) * .55, tilt = t > 9.2 || f < 0 ? 0 : lerp(-.16, .20, smooth(v)), side = t > 9.2 ? 0 : sin(f * PI) * .10 * (f > 0), rest = ease(t, 9.2, 9.3);
        if (u < 0) {
            const y = -u * 16;
            duck(trs(0, 0, -.8, 0, 0, 0, BIG), { angry: 0, head: [0, -.4, 0], look: [0, .3] });
            rex(mul(trs(.2, y + 1.6, -.6, 2.6, 0, .2), trs(0, -1.2, 0)), R.tumble(t), { chain: 1 });
        } else {
            const root = mul(trs(0, hop, -.6, tilt, -.32 + sin(max(0, f) * PI * .5) * .28 * (1 - rest), side), trs(0, 0, 0)), low = Math.exp(-v * 9) * (f > 0 && t < 9.2 ? 1 : 0);
            const B = rex(root, { t, y: -.28 - low * .10, lean: .88, bend: .06, neck: [sin(t * 5) * .15 * (1 - rest), -.42], head: [sin(t * 5) * .12 * (1 - rest), -.50, sin(t * 6) * .14 * (1 - rest)], jaw: rest ? bump(t, 9.35, 9.55) * .6 : .55, tongue: rest ? 0 : .9, open: rest ? .3 : 1, angry: -1, blink: t > 9.7 && t < 9.8 ? 1 : 0, look: [0, .06], hl: [.10, -.24, .16], hr: [.10, -.24, .16], fl: [.18, low * 0, .16, 0], fr: [.18, 0, -.18, 0], tail: [0, .7] }, { chain: 1 });
            duck(mul(root, trs(0, 1.18 - low * .08 + bump(v, .4, 1) * .12, -.62, 0, 0, 0, BIG * .92)), { angry: 0, squash: low * .14, beak: rest ? 0 : bump(v, .1, .6), flap: hop * 1.6, blink: rest ? .45 : 0, head: [sin(t * 3) * .1, 0, sin(t * 4) * .12] }, add => cowboy(add, .64, .04, .95));
            dust(u, [0, 0, -.6], { r: 3.4, c: SAND, size: .9, len: 1.4, n: 36 });
            if (i && t < 9.2) dust(v * .7, [0, 0, -.6], { r: 1.8, c: SAND, size: .4 });
        }
        for (let j = 0; j < 40; j++) {                // клуб пыли, за которым всё и произошло
            const a = hash(j) * TAU, r = hash(j * 3) * 1.7, y = hash(j * 5) * 3.2, g = clamp(u * 5) * (1 - show);
            puff([cos(a) * r, .3 + y + u * .15, .7 + sin(a) * .5], 1.1 + hash(j * 7) * .6, SAND.map(c => c * (.8 + hash(j) * .3)), .85 * g, PUFF.smoke, a + u * .5, j);
        }
        herd(k, t, j => t > 7.85 ? tileMoves.cheer(t, j) : { ...tileMoves.stand(t, j), fear: .8, hl: [.05, .3, .2], hr: [.05, .3, .2] });
        confetti(t - 8.0, { n: 70, w: 9, d: 5, h: 5.6, spread: 2 });
        return { cam: quake(fly(t, [[6.75, [-.3, 1.4, 7.6], [0, 2.1, -.6], .45, 0], [7.7, [.2, 1.3, 7.2], [0, 2.1, -.6], .44, 0], [9.0, [1.0, 1.2, 7.4], [0, 2.15, -.5], .44, .03], [10, [.6, 1.25, 7.0], [0, 2.1, -.4], .43, 0]]), t, .12 * fade(t, LAND, .5)), world: { ...W, sh: [[0, 1.8, -.6], 4.8] }, focus: [7, .3] };
    },
    ink(e, t) {
        e.title("УДЕРЖАЛСЯ!", .5, .90, t - 8.65, 11.5, { from: 8.65, rot: -.03, cols: ["#fff8dc", "#ffd23a", "#f07a12"], side: "#5a2208" });
    }
};

/* ================= Не по зубам ================= */
const CLINIC = { ...DAY, sun: [.40, .78, .55], sunC: [2.1, 2.05, 1.9], up: [.38, .44, .50], dn: [.24, .25, .26], rimA: [.10, .34, .42], rimB: [.40, .22, .30], fog: [.7, .8, .8, 0], sky: { top: lin(0xbfe0dc), mid: lin(0xbfe0dc), low: lin(0xbfe0dc), land: lin(0x8fb0ac), sun: [.2, .2, .2] }, expo: .84, sh: [[0, 1.4, .3], 3.8], mirror: 0 };
const MINT = lin(0x9fd8c8), COAT = [.80, .80, .78], TWANG = 4.45, SNAP = 8.35;
function clinic(t) {
    floor("plane", box(0, 0, 0, 18, 1, 14), ONE, MAT.ceramic, [1.4, 1, 0, 0]);
    put("hull", box(0, 3, -3.6, 18, 7, .2), MINT, MAT.wall);
    put("hull", box(0, .8, -3.46, 18, 1.6, .06), C.white, MAT.ceramic, [2.4, 0, 0, 0]);
    put("hull", box(-6, 3, 0, .2, 7, 12), MINT, MAT.wall);
    put("box", box(0, 1.64, -3.42, 18, .08, .12), C.teal, MAT.gloss);
    sign(box(-2.5, 3.25, -3.42, 2.0, 2.0, 1), [0, 0, 512, 512]);
    sign(box(2.7, 3.35, -3.42, 2.3, 1.15, 1), [512, 0, 512, 256]);
    // Кресло
    const S = on(trs(0, 0, -.1)), T = C.teal, L = MAT.leather;
    S("tube", box(0, 0, -.2, .75, .10, .75), C.steel, MAT.metal);
    S("tube", box(0, .1, -.2, .20, .5, .20), C.steel, MAT.metal);
    S("box", box(0, .70, .05, 1.25, .24, 1.5), T, L);
    S("box", box(0, 1.38, -.98, 1.25, 1.65, .24, -.52), T, L);
    S("box", box(0, .52, 1.05, 1.0, .18, .8, .55), T, L);
    for (const s of [1, -1]) {
        S("box", box(s * .76, 1.08, -.05, .18, .12, 1.0), T, L);
        S("box", box(s * .76, .85, -.3, .10, .4, .12), C.steel, MAT.metal);
    }
    // Лампа на шарнире
    rod([1.9, 0, -1.9], [1.9, 3.6, -1.9], .05, C.steel, 0, MAT.metal);
    rod([1.9, 3.6, -1.9], [.55, 3.75, .2], .04, C.steel, 0, MAT.metal);
    put("ball", box(.55, 3.68, .2, .42, .20, .42, .35), C.white, MAT.gloss);
    neon(box(.55, 3.55, .26, .46, .05, .46, .35), [1, .95, .8], 3.2);
    beam([.52, 3.5, .3], [.05, 2.0, .7], .22, .6, [.24, .23, .19], 1);
}
// Рекс в кресле
const SEAT = trs(0, .16, -.10, -.42);
const patient = (p, o = {}) => rex(SEAT, { fl: [.04, .42, .70, -.7], fr: [.04, .42, .70, -.7], neck: [0, .22], head: [0, .20, 0], ...p }, { noTail: 1, ...o });
const LAMPHAT = add => {
    add("hoop", trs(0, .44, 0, -.10, 0, 0, .245), C.ink, MAT.leather);
    add("tube", mul(trs(0, .47, .24), box(0, 0, 0, .085, .05, .085, PI / 2)), C.steel, MAT.metal);
    add("ball", box(0, .47, .29, .066, .066, .03), [1, .95, .7], MAT.glow, [4, 0, 0, 0]);
};
const DOC = { shirt: COAT, pants: C.teal, shoe: [.75, .75, .75], hat: LAMPHAT };
const molar = (m, k = 1) => {                       // коренной зуб с корнями
    const T = on(mul(m, trs(0, 0, 0, 0, 0, 0, k))), c = [.86, .83, .72];
    T("ball", box(0, .10, 0, .17, .13, .15), c, MAT.gloss);
    for (const s of [1, -1]) {
        T("ball", trs(s * .08, .19, 0, 0, 0, 0, .085), c, MAT.gloss);
        T("cone", box(s * .075, .05, 0, .075, -.32, .075, 0, 0, s * .12), c, MAT.gloss);
    }
};
// Буква, застрявшая в зубах
const stuck = (B, ch, t, p = {}) => tile(mul(B.jaw, trs(0, -.02, .60)), ch, { t, ...p }, { k: .33, limbs: false, seed: 2 });
export const dentist = {
    name: "Не по зубам", T: 10.4, cuts: [2.4, 5.3, 7.3],
    signs(g) {
        g.fillStyle = "#fbfaf4";
        g.fillRect(0, 0, 512, 512);
        text(g, "ЧИСТИТЕ", 256, 80, 84, "#1d8a80", { fit: 440 });
        text(g, "ЗУБЫ", 256, 180, 110, "#1d8a80", { fit: 440 });
        text(g, "И БУКВЫ", 256, 290, 84, "#d42a22", { fit: 440 });
        g.fillStyle = "#9fd8c8";
        g.fillRect(70, 385, 372, 26);
        for (let i = 0; i < 9; i++) g.fillRect(80 + i * 22, 350, 14, 36);
        g.fillStyle = "#1d8a80";
        g.fillRect(512, 0, 512, 256);
        text(g, "НЕ БОЛЬНО", 768, 92, 90, "#fff", { fit: 450 });
        text(g, "(врачу)", 768, 186, 60, "#ffe9a8", { weight: 700 });
    },
    cues: [
        [.05, s => s.tiptoe(1.4, 48)], [.2, s => s.rumble(.8)], [.45, s => s.man("откройте ротик", { speed: 1.25 })], [1.5, s => s.clink()], [1.62, s => s.gulp()], [1.95, s => s.rex("а может не нааадо", { speed: 1.6 })],
        [2.55, s => s.man("ага!")], [2.95, s => s.clunk()], [3.15, s => { s.creak(.3); s.man("ыых"); }], [3.72, s => { s.creak(.35); s.man("ыыых", { bend: .4 }); }], [4.1, s => s.rex("ааааа", { bend: .8 })], [TWANG, s => { s.pop(); s.boing(); }], [4.75, s => s.whistleDown(.3)], [5.05, s => { s.crash(); s.clatter(); }],
        [5.6, s => s.tada()], [5.95, s => s.man("готово!")], [6.5, s => s.scratch()], [6.75, s => s.squeak(.6)], [7.0, s => s.clink()], [7.35, s => s.man("щас достанем", { speed: 1.2 })], [7.95, s => s.man("ау-у", { wet: 1.2, sing: [5, 0] })], [SNAP, s => { s.chomp(); s.bass(); }], [8.9, s => s.crickets(.5)], [9.15, s => s.gulp()], [9.45, s => s.rex("следующий", { speed: .9 })], [9.7, s => s.tiles("аааа!", { bend: .5 })]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, W = { ...CLINIC };
        clinic(t);
        // Очередь на скамейке
        const bench = move => {
            const [s, step] = row(n - 1, 3.4, .50);
            for (let i = 1; i < n; i++) tile(trs(-1.35 - (n - 1 - i) * step * .9, 0, -1.7, 0, .25), L[i], move(i), { k: s, seed: i });
        };
        if (t < 2.4) {
            /* Доктор добрый. Щипцы — не очень */
            const show = ease(t, 1.35, 1.52), sh = sin(t * 47) * .012 * (1 + show);
            patient({ t, x: sh, y: -.05, neck: [-.18 * show, .22], head: [sh * 2 + .15 - show * .05, .18, 0], jaw: .06 + abs(sin(t * 24)) * .10 + show * .1, open: .7 + show * .3, angry: -1, blink: 0, look: [.25, -.02], hl: [.13, -.18, .10], hr: [.13, -.18, .10], palm: [0, -1, 0] });
            const M1 = man(trs(1.42, 0, .75, 0, -.75, 0, 1.22), { t, lean: .06, head: [-.15 + sin(t * 1.8) * .1, 0, sin(t * 2.6) * .10], mouth: t < 1.3 ? .25 + abs(sin(t * 13)) * .3 : .15, smile: 1, hr: [.10, lerp(-.30, .20, K.back(show)), .24], hl: [-.02, -.30, -.16], look: [-.1, .1], flap: sin(t * 3) * .1 }, DOC);
            if (show) put("pliers", mul(M1.chest, trs(-.30, lerp(.10, .66, K.back(show)), .30, PI, 0, sin(t * 26) * .10 * (t > 1.6), .95)));
            sparks(t - 1.5, at(M1.chest, [-.30, .95, .34]), .8, { n: 10, c: [5, 5, 4], g: 0, size: .06 });
            bench(i => ({ ...tileMoves.stand(t, i), fear: show, look: [.2, .1], x: sin(t * 40 + i) * .015 * show }));
            return { cam: fly(t, [[0, [2.0, 1.8, 6.4], [.1, 1.65, -.1], .38, .03], [1.4, [1.3, 1.9, 5.6], [.35, 1.7, 0], .36, 0], [2.4, [.7, 1.95, 5.0], [.35, 1.8, 0], .34, 0]]), world: W, focus: [5, .4] };
        }
        if (t < 5.3) {
            /* Буква застряла в зубах. Раз, два — и что-то вышло */
            const tug = bump(t, 3.12, 3.45) + bump(t, 3.7, 4.05) * 1.3 + inQ(seg(t, 4.12, TWANG)) * 1.6 * (t < TWANG ? 1 : 0), free = t - TWANG, grab = ease(t, 2.6, 2.95), snapBack = free > 0 ? Math.exp(-free * 5) * sin(free * 26) : 0;
            const B = patient({ t, lean: tug * .10, neck: [snapBack * .25, .22 + tug * .14 - snapBack * .3], head: [snapBack * .3, .02 + tug * .10, snapBack * .4], jaw: 1, tongue: free > 0 ? .5 : .1, open: 1, blink: free > 0 && free < .2 ? 1 : 0, angry: -1, look: [0, -.28], hl: [.16, -.10 + tug * .1, .10], hr: [.16, -.10 + tug * .1, .10] });
            stuck(B, L[0], t, { fear: 1, blink: t > 3.1 && free < 0 ? 1 : 0, squash: tug * -.05 });
            const mouth = at(B.jaw, [.10, .22, .80]);
            // Доктор на табуретке, ногой упёрся
            put("box", box(.72, .22, 1.62, .75, .44, .75), C.wood, MAT.wood);
            if (free < 0) {
                const M2 = man(trs(.72, .44, 1.62 + tug * .14, 0, PI + .52, 0, 1.22), { t, lean: lerp(.16, .04, grab) - tug * .30, head: [0, .02 - tug * .15, 0], blink: tug > .3 ? 1 : 0, mouth: .12 + tug * .4, angry: 1, hl: [-.10, .16, .30], hr: [-.10, .16, .30], fr: [0, tug * .05, -.1, 0], flap: tug * .5, look: [0, .05] }, DOC);
                // Губки держат букву, ручки — в ладонях
                const palm = at(M2.chest, [0, .56, .33]), d = V.sub(palm, mouth), len = Math.hypot(...d), q = add3(mouth, V.norm(d), len * .38);
                put("pliers", limb(q, add3(q, V.norm(d), len * 1.9), len * 1.9));
            } else {
                const p = toss([.8, .9, 1.8], [1.9, 4.2, .9], free, { floor: .30, e: .3 }), M2 = mul(trs(...p, -free * 6.5 * (free < .7 ? 1 : 0) - (free >= .7 ? 1.5 : 0), PI + .9, 0, 1.22), trs(0, -.5, 0));
                man(M2, { t, fear: 1, mouth: 1, hl: [.15, .3, .2], hr: [.1, .35, .2], fl: [.1, .2, .2, 0], fr: [.1, .1, -.1, 0], flap: 1 }, DOC);
                molar(mul(M2, trs(-.15, 1.25, .25, free * 9)), 1.4);
            }
            sparks(free, mouth, 2.6, { n: 20, c: [6, 5, 3], g: 3, size: .07 });
            bench(i => ({ ...tileMoves.stand(t, i), fear: 1, hl: [-.12, .5, .25], hr: [-.12, .5, .25], blink: tug > .4 ? 1 : 0 }));
            return { cam: quake(fly(t, [[2.4, [-2.9, 2.1, 4.1], [.36, 1.9, .85], .35, -.03], [4.3, [-2.6, 2.05, 3.8], [.40, 1.9, .90], .35, 0], [4.8, [-2.0, 1.95, 4.9], [.6, 1.85, .8], .43, .03], [5.3, [-1.8, 1.8, 5.4], [.9, 1.6, .8], .44, .02]]), t, .012 * tug + .06 * fade(t, 5.05, .3)), world: { ...W, sun: [-.42, .72, .60] }, focus: [4.2, .5] };
        }
        if (t < 7.3) {
            /* Вырвал! Но не то */
            const rise = K.back(seg(t, 5.5, 5.8)), sees = ease(t, 6.45, 6.55), away = t - 6.85;
            const B = patient({ t, neck: [.22 * rise, .20], head: [.22 * rise, .10 + sees * .06, .10 * sees], jaw: .92, tongue: 0, open: .55 + sees * .3, angry: -.9, look: [.25, -.05], blink: t > 6.2 && t < 6.3 ? 1 : 0, hl: [.10, -.16, .2], hr: [.10, -.16, .2] });
            stuck(B, L[0], t, { look: [.2, 0], blink: t > 6.62 && t < 6.7 ? 1 : 0 });
            put("box", box(1.30, .22, .75, .75, .44, .75), C.wood, MAT.wood);
            const M3 = man(trs(1.30, lerp(-.9, .30, rise), .75, 0, lerp(-.1, -.8, sees), 0, 1.15), { t, head: [sees * -.25, sees * .10 - .10 * (1 - sees), (1 - sees) * sin(t * 7) * .12], smile: 1 - sees, mouth: sees ? .10 : .6, sad: sees, fear: sees, blink: 0, hr: [.12, .34 - sees * .10, .16], hl: [.12, lerp(.24, -.32, sees), .1], flap: lerp(sin(t * 11) * .5, -1, sees), look: [sees * -.1, 0] }, DOC);
            const h = at(M3.chest, [-.33, .78 - sees * .10, .20]);
            molar(away > 0 ? trs(...toss(h, [2.2, 3.2, -1.5], away, { floor: .15 }), away * 9, away * 5, 0) : trs(h[0], h[1] + .14, h[2], 0, sin(t * 4) * .5, .12), 1.15);
            if (!sees) sparks((t * 1.3) % 1, add3(h, [0, .25, .1]), .8, { n: 9, seed: down(t * 1.3) * 9, c: [5, 5, 4], g: 0, size: .06 });
            bench(i => sees ? { ...tileMoves.sad(t, i) } : tileMoves.cheer(t, i));
            return { cam: fly(t, [[5.3, [.5, 2.0, 5.4], [.45, 1.8, .2], .34, .02], [6.4, [.4, 2.05, 5.2], [.50, 1.85, .2], .33, 0], [7.3, [.2, 2.05, 4.7], [.42, 1.9, .3], .33, -.02]]), world: W, focus: [4.6, .5] };
        }
        /* Полез сам. Весь */
        const shut = t - SNAP, bite = shut > 0 ? 1 : 0, gulp = bump(t, 9.12, 9.4), call = t > 9.45 ? 1 : 0, kick = bite ? Math.exp(-shut * 3.5) : 1, tickle = bump(t, 8.0, SNAP);
        const B = patient({ t, y: gulp * .05, lean: .04, neck: [call * .12, .20 - tickle * .12 - gulp * .25], head: [call * .10, .05 + shut * 0 - tickle * .10 - gulp * .1, bite * .06], jaw: bite ? .34 + (call && t < 10.05 ? abs(sin(t * 13)) * .14 : 0) : 1, open: bite ? 1 : .8 + tickle * .2, angry: bite ? -1 : -.6, blink: (t > 8.72 && t < 8.8) || (t > 8.95 && t < 9.03) || (shut > 0 && shut < .08) ? 1 : 0, look: [bite * .02, bite ? .04 : -.25], hl: [.12, -.06 + call * .1, .2], hr: [.12, -.06, .2] });
        // Наружу торчат только ноги
        const crawl = lerp(.55, 0, ease(t, 7.3, 7.7)), m = mul(B.head, trs(0, .02, 1.42 + crawl * .5 - gulp * .05, -PI / 2 - .10 + sin(t * 8) * .05 * kick, 0, 0, .92)), a = t * 17;
        man(mul(m, trs(0, -.18, 0, 0, PI)), { t, head: [0, 0, 0], hl: [-.16, -.30, .02], hr: [-.16, -.30, .02], fl: [.02 + bite * .06, max(0, sin(a)) * .24 * kick, cos(a) * .26 * kick, .4], fr: [.02 + bite * .06, max(0, -sin(a)) * .24 * kick, -cos(a) * .26 * kick, .4] }, { ...DOC, headK: .55, hat: null });
        put("box", box(.0, .22, 2.3, .75, .44, .75), C.wood, MAT.wood);
        if (shut > 0) sparks(shut, at(B.head, [0, 0, .9]), 2, { n: 18, c: [6, 5, 3], g: 2, size: .06 });
        bench(i => call ? { ...tileMoves.panic(t, i), x: -max(0, t - 9.65 - i * .05) * 3.2 } : bite ? { ...tileMoves.stand(t, i), fear: 1, hl: [-.12, .5, .25], hr: [-.12, .5, .25] } : { ...tileMoves.stand(t, i), look: [.25, .15] });
        return { cam: quake(fly(t, [[7.3, [2.7, 2.2, 4.3], [0, 1.95, .6], .37, .02], [8.3, [2.3, 2.15, 4.2], [0, 1.95, .6], .35, 0], [8.9, [2.5, 2.1, 4.1], [0, 1.9, .5], .34, 0], [10.4, [2.5, 2.1, 4.9], [-.15, 1.7, .3], .38, -.01]]), t, .05 * fade(t, SNAP, .3)), world: W, focus: [4.2, .5] };
    },
    ink(e, t) {
        e.title("НЕ ПО ЗУБАМ", .5, .90, t - 9.55, 10.5, { from: 9.55, rot: -.02, cols: ["#fff", "#b8f2e6", "#1fa394"], side: "#0c3f3a" });
    }
};

/* ================= Неловко вышло ================= */
const LIFT = { ...DAY, sun: [-.28, .80, .72], sunC: [1.9, 1.7, 1.4], up: [.30, .28, .28], dn: [.20, .15, .10], rimA: [.5, .30, .12], rimB: [.12, .20, .30], fog: [.3, .25, .2, 0], sky: { top: lin(0x8a7a66), mid: lin(0x8a7a66), low: lin(0x8a7a66), land: lin(0x5a4a3a), sun: [.2, .2, .2] }, expo: .90, sh: [[0, 1.2, .2], 3.2], mirror: 0 };
const BRASS = [.86, .58, .24], TOOT = 4.75, STOP = 6.85, OPEN = 7.75;
function lift(t, o = {}) {
    const dim = o.dim ?? 1;
    floor("plane", box(0, 0, -.1, 3.6, 1, 2.8), [.45, .10, .12], MAT.carpet);
    if (!o.door) floor("plane", box(0, -.005, 5.3, 14, 1, 8), lin(0x3a2c20), MAT.wall); // на телефоне кабину видно вместе с порогом
    put("hull", box(0, 1.6, -1.5, 3.7, 3.3, .1), lin(0x8a5530), MAT.wood, [1.2, .5, 0, 0]);
    for (const s of [1, -1]) {
        put("hull", box(s * 1.82, 1.6, -.1, .1, 3.3, 2.8), lin(0x8a5530), MAT.wood, [1.2, .5, 0, 0]);
        rod([s * 1.70, 1.05, -1.4], [s * 1.70, 1.05, 1.1], .035, BRASS, 0, MAT.metal);
    }
    rod([-1.7, 1.05, -1.38], [1.7, 1.05, -1.38], .035, BRASS, 0, MAT.metal);
    for (const x of [-.6, .6]) put("box", box(x, 1.6, -1.43, .04, 3.2, .03), BRASS, MAT.metal);
    put("hull", box(0, 3.25, -.1, 3.7, .1, 2.8), C.cream, MAT.gloss);
    for (const x of [-.9, .9]) neon(box(x, 3.18, -.2, .9, .04, .9), [1, .86, .6], 2.6 * dim);
    light([0, 2.9, .4], [1.6 * dim, 1.35 * dim, 1.0 * dim], 5);
    // Табло
    put("box", box(0, 2.86, -1.36, 1.0, .42, .12), C.black, MAT.gloss);
    sign(box(0, 2.86, -1.29, .92, .36, 1), [(o.cell || 0) * 256, 256, 256, 100], 1.6);
}
// Площадка перед лифтом. gap 0…1 — насколько открыты двери
function landing(gap, cell) {
    floor("plane", box(0, -.005, 4.2, 14, 1, 5.8), ONE, MAT.ceramic, [1.2, 1, 0, 0]);
    const Q = lin(0xd9c8a4);
    for (const s of [1, -1]) {
        put("hull", box(s * 4.35, 2, 1.45, 5.3, 4.6, .3), Q, MAT.wall);
        put("box", box(s * 1.72, 1.45, 1.55, .14, 2.9, .3), BRASS, MAT.metal);
        const x = s * (.41 + gap * .84), w = lerp(1.64, .1, 0) / 2;
        put("box", box(s * (.41 + gap * 1.62), 1.42, 1.38, w, 2.84, .08), [.70, .72, .76], MAT.metal, [.1, 0, 0, 0]);
        put("box", box(s * (.41 + gap * 1.62) + s * .0, 1.42, 1.425, w * .8, 2.5, .02), [.52, .54, .58], MAT.metal, [.1, 0, 0, 0]);
        put("box", box(s * 1.23 + s * gap * .84, 1.42, 1.34, w, 2.84, .06), [.64, .66, .70], MAT.metal, [.1, 0, 0, 0]);
        put("tube", box(s * 2.9, 0, 2.1, .26, .5, .26), C.red, MAT.gloss);
        for (let i = 0; i < 7; i++) put("limb", mul(trs(s * 2.9, .45, 2.1, 0, i * .9, 0), box(0, 0, 0, .06, .9, .03, .45)), C.green, MAT.leather);
    }
    put("hull", box(0, 3.65, 1.45, 3.6, 1.5, .3), Q, MAT.wall);
    put("box", box(0, 2.95, 1.55, 3.58, .14, .3), BRASS, MAT.metal);
    put("box", box(0, 3.42, 1.62, 1.3, .55, .1), C.black, MAT.gloss);
    sign(box(0, 3.42, 1.68, 1.2, .47, 1), [cell * 256, 256, 256, 100], 1.6);
    sign(box(-2.35, 2.0, 1.61, .8, .8, 1), [0, 0, 256, 256]);
    put("box", box(2.2, 1.35, 1.62, .22, .42, .05), BRASS, MAT.metal);
    neon(trs(2.2, 1.42, 1.65, 0, 0, 0, .05), [1, .3, .1], 3);
}
// Зелёное облако: g — плотность, spread — сколько вылилось наружу
function fumes(t, g, out = 0) {
    for (let i = 0; i < 46; i++) {
        const a = hash(i) * TAU + t * (.3 + hash(i * 3) * .4), r = hash(i * 5), q = clamp(g * 1.5 - hash(i * 7) * .5), z = -.6 + hash(i * 9) * 1.7 + out * (1 + hash(i * 11) * 2.6);
        puff([cos(a) * r * (1.4 + out * .9), .35 + hash(i * 13) * 1.75 * min(1, g * 1.2) * (1 - out * .45) + sin(t + i) * .08, z], .55 + hash(i * 15) * .55 + out * .5, [.34, .56, .10], .25 * q * (1 - out * .55), PUFF.smoke, a, i);
    }
}
export const elevator = {
    name: "Неловко вышло", T: 10.4, cuts: [2.5, 5.05, 7.3],
    signs(g) {
        g.fillStyle = "#fff8e6";
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = "#d42a22";
        g.lineWidth = 14;
        g.strokeRect(14, 14, 228, 228);
        text(g, "НЕ БОЛЕЕ", 128, 70, 40, "#23222c", { fit: 200 });
        text(g, "2", 128, 130, 84, "#d42a22");
        text(g, "ДИНОЗАВРОВ", 128, 196, 34, "#23222c", { fit: 200 });
        ["1", "2", "3", "СТОП"].forEach((s, i) => text(g, i < 3 ? "▲ " + s : s, i * 256 + 128, 308, 84, i < 3 ? "#ffb03a" : "#ff4a2a", { fit: 220 }));
    },
    cues: [
        [.05, s => s.ding()], [.3, s => s.man("вам какой?", { speed: 1.1 })], [.95, s => s.rex("сотый")], [1.35, s => s.clunk()], [1.55, s => s.creak(.7)], [1.85, s => s.rumble(.5)], [2.45, s => s.clunk()], [2.55, s => s.bossa(2.2)], [3.3, s => s.ding()], [3.9, s => s.rumble(.4)], [4.3, s => s.creak(.4)],
        [TOOT, s => { s.balloon(.5); }], [5.02, s => s.scratch()], [5.45, s => s.squeak(.6)], [5.9, s => s.squeak(.8)], [6.25, s => s.rex("это кот", { speed: .9, vol: .6 })], [6.6, s => s.meow(1.3)], [STOP, s => { s.clunk(); s.alarm(.4); }], [7.0, s => s.tiles("нееет!", { bend: .4 })],
        [7.4, s => s.crickets(.4)], [OPEN - .05, s => s.ding()], [OPEN, s => s.creak(.6)], [8.0, s => s.puff()], [8.3, s => s.thud()], [8.5, s => s.cough()], [8.75, s => s.whistling()], [9.35, s => s.rex("мой этаж", { speed: .85 })], [9.8, s => s.womp()]
    ],
    draw(t, k) {
        const n = k.chars.length, W = { ...LIFT }, [s, step] = row(n, 3.0, .36);
        const crew = (move, z = .95) => [...k.word].forEach((ch, i) => tile(trs((i - (n - 1) / 2) * step, 0, z - abs(i - (n - 1) / 2) * .05), ch, move(i, (i - (n - 1) / 2) * step), { k: s, seed: i }));
        const crate = () => put("box", box(1.12, .28, .0, .62, .56, .8), C.red, MAT.leather);
        const REX = trs(0, 0, -.62), MAN = trs(-1.14, .10, .05, 0, .10, 0, 1.12), CAT = trs(1.12, .56, -.05, 0, -.12, 0, .95);
        if (t < 2.5) {
            /* Все поместились. А в животе что-то булькнуло */
            const gap = 1 - ease(t, 1.45, 2.4), growl = bump(t, 1.8, 2.3);
            lift(t, { door: 1 });
            landing(gap, 0);
            crate();
            rex(REX, { t, y: -.05 + growl * .02, neck: [0, .02 + growl * .18], head: [sin(t * 2) * .08 * (1 - growl), .04 + growl * .30, 0], jaw: t > .95 && t < 1.35 ? .1 + abs(sin(t * 16)) * .3 : .06, look: [0, -.28 * growl], open: .6 + growl * .4, angry: -.7, bend: sin(t * 40) * .02 * growl, hl: [-.10, lerp(-.14, -.32, growl), .26], hr: [-.10, lerp(-.14, -.32, growl), .26] }, { noTail: 1 });
            const ask = t > .25 && t < .85;
            man(MAN, { t, head: [ask ? .45 : .1, ask ? -.18 : 0, 0], mouth: ask ? abs(sin(t * 15)) * .5 : 0, smile: 1, look: [.1, .1], hr: [.05, -.05 + bump(t, 1.2, 1.5) * .15, .30], hl: [.04, -.36, .1] });
            cat(CAT, { t, sit: 1, head: [-.1, 0, sin(t) * .06], tail: [.5, .3] });
            crew(i => tileMoves.stand(t, i));
            return { cam: fly(t, [[0, [-1.2, 1.7, 8.6], [0, 1.75, .8], .30, -.02], [2.5, [0, 1.65, 7.2], [0, 1.72, .8], .27, 0]]), world: { ...W, sh: [[0, 1.4, 1.2], 3.6] }, focus: [7.2, .2] };
        }
        if (t < 5.05) {
            /* Музыка, все смотрят на табло. Рекс терпит */
            const cell = t < 3.3 ? 1 : 2, push = ease(t, 3.8, 4.7), rel = ease(t, TOOT, TOOT + .22), b = sin(t * PI * 2.2);
            lift(t, { cell });
            crate();
            rex(REX, { t, y: -.05 - push * .06 + rel * .06, side: b * .05 * (1 - push), lean: push * .08 - rel * .1, neck: [b * .05 * (1 - push), -.05 + push * .06 - rel * .06], head: [sin(t * 50) * .015 * push * (1 - rel), -.02 + push * .10 - rel * .10, b * .06 * (1 - push)], jaw: .04 + rel * .12, blink: rel ? .75 : 0, open: 1 - rel * .5, angry: lerp(-.6, rel ? -1 : .7, push), look: [push * (1 - rel) * sin(t * 6) * .25, .10 * (1 - push)], hl: [-.10 + push * .02, -.20 + push * .06, .24], hr: [-.10 + push * .02, -.20 + push * .06, .24], fl: [-.06 * push, 0, 0, 0], fr: [-.06 * push, 0, 0, 0] }, { noTail: 1 });
            for (let i = 0; i < 4; i++) {            // пот
                const q = (t * .9 + i / 4) % 1;
                puff([(i % 2 ? 1 : -1) * (.27 + q * .06), 2.42 - q * q * .7, .05], .045, [.7, .88, 1.1], push * (1 - rel) * (1 - q), PUFF.drop, 0, 0, .8);
            }
            man(MAN, { t, side: -b * .05, head: [.12, -.22, -b * .08], look: [.1, .2], mouth: 0, hl: [-.10, -.34, .16], hr: [-.10, -.34, .16], fl: [0, 0, 0, -max(0, b) * .35] });
            cat(CAT, { t, sit: 1, head: [-.2, -.25, b * .10], look: [-.1, .2], tail: [.5 + b * .2, .3] });
            crew(i => ({ ...tileMoves.stand(t, i), side: b * .08, look: [0, .3] }));
            fumes(t, seg(t, TOOT + .1, 5.6) * .5);
            return { cam: fly(t, [[2.5, [0, 1.75, 6.6], [0, 1.48, 0], .29, 0], [3.7, [0, 1.75, 6.4], [0, 1.48, 0], .29, 0], [5.05, [0, 1.85, 5.9], [0, 1.45, 0], .29, 0]]), world: W, focus: [5.6, .3] };
        }
        if (t < 7.3) {
            /* Взгляды: сосед, плитки, кот… а Рекс — на кота */
            const g = .35 + seg(t, 5.05, 6.8) * .6, who = ease(t, 5.4, 5.52), all = ease(t, 5.85, 5.97), blame = ease(t, 6.12, 6.3), hurt = ease(t, 6.5, 6.6), stop = t > STOP ? 1 : 0, flick = stop ? (sin(t * 71) > .1 ? .25 : 1) : 1, jolt = fade(t, STOP, .25);
            lift(t, { cell: stop ? 3 : 2, dim: flick });
            crate();
            rex(REX, { t, y: -.05 - jolt * .10, neck: [blame * .28, .02], head: [blame * .42, .06, blame * .10 + jolt * .1], jaw: t > 6.25 && t < 6.6 ? .08 + abs(sin(t * 17)) * .14 : stop ? .4 : .03, blink: 0, open: 1, angry: -.95, look: [blame ? .25 : lerp(0, -.22, who) + sin(t * 9) * .06 * all, .02], hl: [-.12 + blame * .22, -.18 + blame * .16, .24], hr: [-.12, -.20, .24], palm: [0, 1, .2] }, { noTail: 1 });
            man(MAN, { t, head: [who * .70, who * -.12 + jolt * .2, 0], look: [who * .2, .06], angry: who, fear: stop, mouth: stop * .7, flap: -.6 * who, hl: [-.18, who * .36 - .3 * (1 - who), .22], hr: [.04, -.36, .06], y: jolt * .06 });
            cat(CAT, { t, sit: 1, y: jolt * .05, head: [lerp(-.55 * all, -.1, hurt), -.08, hurt * .1], look: [-.15 * all, .1], open: .6 + hurt * .4, mouth: hurt * bump(t, 6.55, 7.0) * .9, scared: hurt, arch: hurt * .6, tail: [.5, .3 + hurt * .5], wag: hurt ? .05 : .2 });
            crew((i, x) => ({ ...(stop ? tileMoves.panic(t, i) : tileMoves.stand(t, i)), y: 0, fear: all, twist: stop ? 0 : -clamp(x, -1, 1) * .5 * all, lean: -.22 * all, look: [clamp(-x, -.25, .25) * all, .28 * all], ...(stop ? {} : { hl: [-.20, .06 + all * .2, .42], hr: [-.20, .06 + all * .2, .42] }) }));
            fumes(t, g);
            return { cam: quake(fly(t, [[5.05, [0, 1.8, 6.0], [0, 1.45, 0], .29, 0], [6.1, [0, 1.8, 5.7], [.02, 1.45, 0], .29, 0], [6.7, [.15, 1.8, 5.5], [.10, 1.47, 0], .29, .02], [7.3, [0, 1.75, 6.0], [0, 1.45, 0], .30, 0]]), t, .10 * jolt), world: { ...W, sunC: W.sunC.map(v => v * (.55 + .45 * flick)) }, focus: [5.2, .4], post: { tint: [1 - g * .10, 1, 1 - g * .22] } };
        }
        /* Двери открылись. Выходит один */
        const u = t - OPEN, gap = outC(seg(t, OPEN, OPEN + .45)), walk = seg(t, 8.35, 9.3), spill = clamp(u / 1.3), a = walk * 9.5, stand = ease(t, 9.25, 9.4), z = lerp(-.62, 2.7, walk), side = .62 * smooth((walk - .35) / .6);
        lift(t, { door: 1, cell: 3, dim: .5 + .5 * (sin(t * 47) > -.6) });
        landing(gap, 3);
        crate();
        const still = { ...R.stand(t), neck: [0, -.02], head: [0, 0, sin(t * 4) * .05], jaw: t > 9.35 && t < 9.8 ? .06 + abs(sin(t * 14)) * .16 : .05, hl: [.02, -.16, .22], hr: [.02, -.16, .22] };
        rex(trs(side, 0, z), walk > 0 && walk < 1 ? mix({ ...R.walk(a), t, head: [0, .02, sin(a) * .08], jaw: .04 }, still, stand) : { ...still, t }, { shades: 1, noTail: 1 });
        // Остальные — в лёжку: по очереди и строго вбок
        const drop = i => inQ(seg(t, 8.15 + i, 8.45 + i)), dm = drop(.10), dc = drop(.35);
        man(mul(MAN, trs(0, dm * .20, 0, 0, 0, -dm * 1.45)), { t, blink: 1, mouth: .5, hl: [.2, .1, .1], hr: [.2, .1, .1], sad: 1, flap: -1 });
        cat(mul(trs(1.12, .56 + dc * .20, -.05, 0, -.12, 0, .95), trs(0, 0, 0, 0, 0, -dc * PI * .92)), { t, sit: 1 - dc, blink: 1, mouth: .5, tail: [0, .9], wag: .02 });
        crew(i => {
            const d = drop(i * .06);
            return { t, lean: -d * 1.35, y: -d * .10, blink: d > .5 ? 1 : 0, fear: 1 - d, sad: 1, hl: [.2, d * .1 - .2, .1], hr: [.2, d * .1 - .2, .1], fl: [.05, d * .25, d * .3, -d], fr: [.05, d * .25, d * .3, -d] };
        }, .75);
        if (gap > 0) fumes(t, lerp(1, .45, seg(t, 8.6, 9.4)), spill);
        return { cam: fly(t, [[7.3, [0, 1.6, 7.8], [0, 1.85, .8], .31, 0], [8.3, [0, 1.7, 8.0], [0, 1.75, .8], .31, 0], [9.4, [-.5, 1.9, 8.2], [.05, 1.55, 1.2], .31, -.02], [10.4, [-.4, 1.9, 7.6], [.05, 1.5, 1.2], .30, 0]]), world: { ...W, sh: [[0, 1.3, 1.8], 3.8] }, focus: [t < 8.6 ? 6.6 : 5.6, .3] };
    },
    ink(e, t) {
        e.title("НЕЛОВКО ВЫШЛО", .5, .90, t - 9.4, 10, { from: 9.4, rot: -.02, cols: ["#fff", "#e6f59a", "#7fae22"], side: "#2c3f0c" });
    }
};

/* ================= Не сложилось ================= */
const GYM = { ...DAY, sun: [-.42, .74, .56], sunC: [2.4, 2.1, 1.7], up: [.34, .36, .44], dn: [.30, .20, .12], rimA: [.5, .30, .12], rimB: [.12, .24, .40], fog: [.70, .66, .58, .006], sky: { top: lin(0xcfc4a8), mid: lin(0xcfc4a8), low: lin(0xcfc4a8), land: lin(0x8a6a44), sun: [.3, .3, .3] }, expo: .86, mirror: 0 };
// Ряд костяшек: каждая чуть выше прежней. x — место, h — рост, at — когда её толкнули
const ROW = [], POKE = 2.05, N = 22;
for (let i = 0, x = -6, when = POKE; i < N; i++) {
    const h = .26 * 1.119 ** i;
    ROW.push({ x, h, when, len: .29 * Math.sqrt(h) });
    x += .27 * h + .27 * h * 1.119;
    when += .29 * Math.sqrt(h) * .54;
}
const LAST = ROW[N - 1], TOUCH = LAST.when, CRUSH = 8.75, REST = 1.22;
function bone(m, i, face = 0) {                     // костяшка стоит на y = 0, лицом вдоль x
    const { h } = ROW[i], D = on(m), dots = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1], [0, 0]], [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]];
    D("box", box(0, h / 2, 0, h * .16, h, h * .52), [.80, .77, .68], MAT.gloss);
    for (const s of [1, -1]) {
        D("box", box(s * h * .081, h / 2, 0, h * .006, h * .015, h * .44), C.ink, MAT.gloss);
        [i % 7, (i * 3 + 1) % 7].forEach((v, j) => dots[v].forEach(([a, b]) => D("ball", box(s * h * .081, h * (j ? .26 : .74) + b * h * .13, a * h * .14, h * .008, h * .042, h * .042), C.ink, MAT.gloss)));
    }
}
// Наклон i-й костяшки в момент t
function tiltOf(i, t) {
    const d = ROW[i], q = seg(t, d.when, d.when + d.len), stop = i === N - 1 ? 0 : [REST, .98, .66, .34][max(0, i - (N - 5))] ?? .34, a = 1.25 * inQ(q);
    if (i === N - 1) {                              // последняя качнулась — и передумала
        const u = t - d.when;
        return u > 0 ? .11 * Math.exp(-u * 1.5) * sin(u * 6.5) : 0;
    }
    return a < stop ? a : stop - Math.exp(-(t - d.when - d.len) * 9) * abs(sin((t - d.when - d.len) * 22)) * .05;
}
function gym(t) {
    floor("plane", box(0, 0, 0, 60, 1, 16), [.66, .42, .22], MAT.wood, [.9, 0, 0, 0]);
    put("hull", box(0, 3.5, -5, 60, 7.4, .2), lin(0xe6d3a8), MAT.wall);
    put("hull", box(0, .7, -4.86, 60, 1.4, .06), lin(0x3b7f8f), MAT.gloss);
    for (let i = 0; i < 7; i++) {
        put("lamp", box(-10 + i * 4.4, 5.2, -4.88, 2.4, 1.5, .05), [.80, .90, 1], MAT.glow, [1.2, 0, 0, 0]);
        for (const d of [-1.2, 0, 1.2]) put("box", box(-10 + i * 4.4 + d, 5.2, -4.84, .10, 1.6, .08), C.white, MAT.gloss);
    }
    for (const x of [-4.6, 6.4]) sign(box(x, 3.1, -4.86, 5.0, 1.25, 1), [0, 0, 1024, 256]);
    for (let i = 0; i < 9; i++) put("limb", box(-10.2 + i * .3, 1.5, -4.75, .03, 2.4, .03), C.wood, MAT.wood);
}
export const domino = {
    name: "Не сложилось", T: 10.6, cuts: [2.6, 5.15, 7.6],
    signs(g) {
        g.fillStyle = "#b3301f";
        g.fillRect(0, 0, 1024, 256);
        g.strokeStyle = "#ffe9b0";
        g.lineWidth = 12;
        g.strokeRect(16, 16, 992, 224);
        text(g, "РЕКОРД ПО ДОМИНО", 512, 100, 100, "#fff3cf", { fit: 920 });
        text(g, "готовились 3 года", 512, 190, 54, "#ffd98a", { weight: 700 });
    },
    cues: [
        [.05, s => s.hype(1.9)], [.4, s => s.rex("три года", { speed: .9 })], [1.15, s => s.rex("тшшш", { vol: .5 })], [1.4, s => s.heart(1)], [POKE, s => { s.clink(); s.rex("пык"); }],
        ...ROW.slice(1, N - 1).map((d, i) => [d.when, s => s.hop(i % 7, 3 + i * .15)]), [2.75, s => s.bongos(2)], [2.9, s => s.rex("пошлооо!", { bend: .5 })], [4.0, s => s.rex("давай-давай!", { speed: 1.3 })], [TOUCH, s => { s.thud(); s.creak(1); }],
        [5.75, s => s.gasp()], [6.2, s => s.crickets(1)], [6.45, s => s.squeak(.6)], [7.05, s => s.rex("э?", { bend: .5 })], [7.65, s => { s.grunt(); s.rex("ыыых", { bend: .4 }); }], [8.2, s => s.rex("ну и ладно", { speed: 1.2, bend: -.3 })], [8.45, s => s.creak(.3)], [CRUSH, s => { s.boom(.9); s.stomp(); }], [9.1, s => s.birds(1)], [9.65, s => s.rex("рекооорд", { bend: -.4, vol: .6 })], [9.9, s => s.womp()]
    ],
    draw(t, k) {
        const n = k.chars.length, W = { ...GYM };
        gym(t);
        const slam = t - CRUSH, fall = slam > 0 ? 1 : inQ(seg(t, 8.38, CRUSH)), flat = 1.32;
        ROW.forEach((d, i) => {
            const a = i === N - 1 && fall ? fall * flat - (slam > 0 ? Math.exp(-slam * 6) * abs(sin(slam * 16)) * .06 : 0) : tiltOf(i, t);
            // Опора — нижнее переднее ребро
            bone(mul(trs(d.x + d.h * .08, 0, 0, 0, 0, -a), trs(-d.h * .08, 0, 0)), i);
        });
        // Болельщики спереди, спиной к нам
        const watch = (move, turned = PI) => {
            const [s, step] = row(n, 3.6, .36);
            [...k.word].forEach((ch, i) => tile(trs(LAST.x + 1.0 + (1 - K.view.w) * 1.7 + (i - (n - 1) / 2) * step, 0, 2.5, 0, turned), ch, move(i), { k: s, seed: i, back: 1 }));
        };
        if (t < 2.6) {
            /* Три года работы и один коготь */
            const hush = bump(t, 1.05, 1.5), aim = ease(t, 1.5, 1.7), poke = bump(t, 1.9, 2.25), joy = ease(t, 2.25, 2.4);
            rex(trs(-7.55, 0, -.30, 0, PI / 2 - .35), { t, y: -.40 + joy * .24, lean: .44 - joy * .24, bend: .12, neck: [.30 + hush * .25, -.06 - joy * .1], head: [.30 + hush * .45, -.02 - joy * .1, .10 + sin(t * 2) * .05], jaw: t > .4 && t < .95 ? .1 + abs(sin(t * 14)) * .2 : .05 + joy * .5, tongue: aim * (1 - joy) * .7, look: [-.05, -.16 + joy * .2], open: 1, angry: aim * (1 - joy) ? .3 : -.7, hl: [-.10, -.10 + hush * .2, .30], hr: [-.02, -.24 - poke * .03, .22 + aim * .06 + poke * .12], tail: [0, .55 + aim * .2], wag: .06 + joy * .3, fl: [.10, 0, .10, 0], fr: [.10, 0, -.12, 0] });
            const [s, step] = row(n, 2.8, .40);
            [...k.word].forEach((ch, i) => tile(trs(-5.9 + (i - (n - 1) / 2) * step + 1.1, 0, -1.4, 0, -.15), ch, joy ? tileMoves.cheer(t, i) : { ...tileMoves.stand(t, i), look: [-.1, -.1], hl: [-.12, .02, .3], hr: [-.12, .02, .3], blink: aim && i % 3 === 1 ? 1 : 0 }, { k: s, seed: i }));
            return { cam: fly(t, [[0, [-3.4, 1.5, 4.6], [-5.9, 1.0, -.4], .38, .03], [1.4, [-4.3, 1.1, 4.0], [-6.4, 1.05, -.3], .37, 0], [2.6, [-4.5, 1.0, 3.8], [-6.4, 1.0, -.3], .38, 0]]), world: { ...W, sh: [[-6, .9, 0], 3.2] }, focus: [3.8, .6] };
        }
        if (t < 5.15) {
            /* Пошло! */
            const i = ROW.findIndex(d => d.when > t), d = i < 0 ? LAST : ROW[i], p = ROW[max(0, (i < 0 ? N : i) - 1)], x = i < 0 ? LAST.x : lerp(p.x, d.x, seg(t, p.when, d.when)), big = seg(x, -6, LAST.x), run = t * 15;
            const rx = lerp(-6.6, LAST.x - 2.2, seg(x, -6, LAST.x));
            rex(trs(rx, 0, -1.5 - big * .8, 0, PI / 2 - .75), { ...R.run(run, .8), t, neck: [.15, -.20], head: [.10, .05, sin(run) * .06], jaw: .55 + sin(t * 13) * .2, tongue: .5, open: 1, angry: -.8, hl: [.10, .10 + sin(run) * .06, .18], hr: [.10, .10 - sin(run) * .06, .18] });
            watch(j => tileMoves.cheer(t, j));
            for (let j = 0; j < N - 1; j++) {
                const q = t - ROW[j].when - ROW[j].len;
                if (q > 0 && q < .5) puff([ROW[j].x + ROW[j].h * .6, .06, .3 * ROW[j].h], ROW[j].h * (.3 + q), [.8, .7, .55], .4 * (1 - q * 2), PUFF.smoke, j, j);
            }
            const y = lerp(.9, 1.7, big), dist = lerp(3.4, 6.2, big), cx = lerp(-6.2, LAST.x - .6, smooth(big));
            return { cam: quake(K.cam([cx + lerp(-.8, .8, big), y, dist], [cx + .3, lerp(.8, 1.5, big), -.6], lerp(.38, .40, big), lerp(.05, -.03, big)), t, .012 * big), world: { ...W, sh: [[cx, 1.2, -.4], lerp(3, 4.4, big)] }, focus: [dist, .4] };
        }
        const X = LAST.x, F = X + 1.35;
        if (t < 7.6) {
            /* Качнулась, постояла, подумала… стоит */
            const hope = 1 - ease(t, 6.0, 6.15), lean = seg(t, TOUCH, 6.0) * hope, come = ease(t, 6.1, 6.6), poke = bump(t, 6.85, 7.1);
            rex(trs(F + .15 - come * .10, 0, .95, 0, lerp(-.95, -1.12, come)), { t, y: -.06, lean: -.10 * lean + come * .06, side: sin((t - TOUCH) * 6.5) * .12 * hope, neck: [0, -.12 * lean - come * .10], head: [come * .06, -.04 - .10 * lean, come * .20], jaw: hope ? .45 : .05 + bump(t, 7.05, 7.3) * .3, open: 1, angry: hope ? -.9 : -.3, blink: (t > 6.3 && t < 6.38) || (t > 6.65 && t < 6.73) ? 1 : 0, look: [0, .15], hl: [.12, .08 * hope - .12 * come, .18], hr: [.04, .08 * hope - .06 * come + poke * .08, .20 + poke * .12], tail: [0, .2] });
            watch(i => hope ? { ...tileMoves.stand(t, i), side: sin((t - TOUCH) * 6.5) * .20, look: [-.2, .3], hl: [.1, .4, .1], hr: [.1, .4, .1] } : { ...tileMoves.stand(t, i), look: [-.15, .2], blink: (t * 2.2 + i * .3) % 1.4 < .1 ? 1 : 0 });
            return { cam: fly(t, [[5.15, [X + 2.0, 1.7, 7.8], [X + .6, 1.40, 0], .34, -.03], [6.1, [X + 1.8, 1.7, 7.4], [X + .7, 1.40, 0], .33, 0], [7.6, [X + 1.6, 1.7, 7.0], [X + .8, 1.40, 0], .32, 0]]), world: { ...W, sh: [[X + .5, 1.4, 0], 3.8] }, focus: [6, .3] };
        }
        /* Толкал — стоит. Отвернулся — пожалуйста */
        const push = ease(t, 7.62, 7.75) * (1 - ease(t, 8.05, 8.2)), turn = ease(t, 8.05, 8.3), squash = slam > 0 ? 1 : 0, dread = ease(t, 8.5, 8.62);
        if (!squash) rex(trs(F + .10 + turn * .05, 0, .10, 0, lerp(-PI / 2, .75, turn)), { t, z: push * (.10 + sin(t * 30) * .015), y: -.08 - push * .12, lean: push * .42, neck: [turn * .10 - dread * .6, .04 + push * .1 + turn * (1 - dread) * .16], head: [-dread * .5, .06 + turn * (1 - dread) * .16 - dread * .25, 0], blink: push ? 1 : 0, open: dread ? 1 : .45, angry: push ? 1 : -.9, jaw: push * .35 + dread * .7 + (t > 8.2 && t < 8.5 ? abs(sin(t * 15)) * .2 : 0), hl: [lerp(-.02, .16, turn), .0 - turn * (1 - bump(t, 8.15, 8.5)) * .15, .30 - turn * .12], hr: [lerp(-.02, .16, turn), .0 - turn * (1 - bump(t, 8.15, 8.5)) * .15, .30 - turn * .12], palm: [0, .3, 1], fl: [.05, 0, -push * .25, 0], fr: [.05, 0, -push * .5, 0], tail: [0, .1] });
        else {
            // Лежит под костяшкой: видна только голова
            const pose = { t, fly: 1, neck: [sin(t * 1.4) * .05, -.50], head: [sin(t * 1.4) * .10, -.62, .10], jaw: t > 9.65 && t < 10.2 ? .1 + abs(sin(t * 9)) * .2 : .16, tongue: slam < .8 ? .9 : .3, open: .7, blink: slam < .25 ? 1 : (t > 10.2 && t < 10.3) ? 1 : 0, angry: -1, look: [0, .05 + sin(t * 5) * .06], hl: [.25, .1, .1], hr: [.25, .1, .1], fl: [.1, 0, -.1, .8], fr: [.1, 0, -.1, .8] };
            rex(mul(trs(X + LAST.h - 1.72, .40, .05, 0, PI / 2 - .16), trs(0, 0, 0, PI / 2 - .10)), pose, { noTail: 1 });
            for (let i = 0; i < 5; i++) {
                const q = t * 4 + i / 5 * TAU;
                put("ball", trs(X + LAST.h + .75 + cos(q) * .45, 1.25 + sin(q * 2) * .05, .1 + sin(q) * .40, 0, 0, 0, .055), [1, .75, .15], MAT.glow, [3.5, 0, 0, 0]);
            }
        }
        dust(slam, [X + LAST.h * .6, 0, 0], { r: 3.2, size: .7, c: [.82, .72, .56], n: 34 });
        watch(i => slam > 0 ? slam < .5 ? { ...tileMoves.fly(t, i), y: bump(slam, 0, .45) * .5 } : { ...tileMoves.sad(t, i), look: [.05, -.28] } : { ...tileMoves.stand(t, i), look: [-.1, .25], fear: dread }, slam > .5 ? PI * (1 - ease(slam, .5, .8)) : PI);
        return { cam: quake(fly(t, [[7.6, [X + 2.4, 1.7, 7.0], [X + .8, 1.40, 0], .34, .02], [8.4, [X + 2.4, 1.7, 7.2], [X + 1.0, 1.42, 0], .35, 0], [9.1, [X + 3.6, 1.9, 6.6], [X + 1.7, 1.15, 0], .36, 0], [10.6, [X + 3.2, 1.8, 6.4], [X + 1.7, 1.15, 0], .35, -.01]]), t, .12 * fade(t, CRUSH, .4)), world: { ...W, sh: [[X + 1.6, 1.2, 0], 4] }, focus: [5.4, .4] };
    },
    ink(e, t) {
        e.title("НЕ СЛОЖИЛОСЬ", .5, .13, t - 9.55, 10.5, { from: 9.55, rot: -.02, cols: ["#fff", "#ffe2b0", "#c98a3a"], side: "#4a2a10" });
    }
};
