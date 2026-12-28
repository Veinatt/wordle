/* Проигрыши: дуэль, айсберг, башня */
import { rex, limb } from "./actors.js";
import { rexMoves as R, mix } from "./moves.js";
import { sparks, plume, probe } from "./scene.js";
import { canyon } from "./fails.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, light, puff, PUFF, beam, fly, quake, fade, toss, word3d, tileMoves, tile, neon, rod, sign, text, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const ONE = [1, 1, 1];

/* ================= Дуэль ================= */
const NOON = { ...DAY, sun: [.40, .62, .60], sunC: [2.9, 2.25, 1.55], up: [.34, .38, .50], dn: [.32, .18, .09], rimA: [.7, .4, .15], fog: [.86, .62, .40, .012], sky: { top: lin(0x2f77bc), mid: lin(0x9cc3d8), low: lin(0xffdca0), land: lin(0xb77a48), sun: [1.2, 1, .7], clouds: .4 }, expo: .82, sh: [[0, 1, 0], 4.8], far: 120 };
const REXZ = -4.2, FOE = 2.6, SHOT = 7.25, STUCK = 7.85;
const hat = (add, y, z, k, col = lin(0x6b4020)) => {
    add("tube", box(0, y, z, .56 * k, .035 * k, .50 * k), col, MAT.leather);
    add("tube", box(0, y, z, .30 * k, .30 * k, .27 * k), col, MAT.leather);
    add("tube", box(0, y + .03 * k, z, .305 * k, .06 * k, .275 * k), C.black, MAT.leather);
};
function weed(t, x, z, r = .42) {
    put("tumbleweed", mul(trs(x, r * .85 + abs(sin(t * 5)) * .28, z, 0, 0, -t * 6), trs(0, 0, 0, .6, .4, 0, r)), ONE);
}
// Ковбой Рекс: пояс с кобурами ниже, чем достают лапки
function gunman(root, p, o = {}) {
    const B = rex(root, p, { shades: null, chain: 1, hat: head => hat(head, .43, .06, 1.05), ...o });
    const add = (n, m, c, mat, x) => put(n, mul(B.hips, m), c, mat, x);
    add("hoop", box(0, .02, .10, .475, .9, .475, .12), lin(0x5a3216), MAT.leather);
    add("box", box(0, -.02, .60, .20, .16, .05, -.1), C.gold, MAT.metal);
    for (const s of [1, -1]) {
        add("box", box(s * .50, -.16, .12, .13, .36, .22, .1, 0, s * .10), lin(0x5a3216), MAT.leather);
        add("popgun", trs(s * .50, .06, .10, PI / 2 + .1, 0, 0, 1.25), ONE);
    }
    return B;
}
function foe(t, ch, p = {}, gun = 0) {
    const root = trs(0, 0, FOE, 0, PI), T = tile(root, ch, { t, angry: .9, hl: [.16, -.22, .10], hr: [.16, lerp(-.24, .08, gun), lerp(.08, .42, gun)], ...p }, { k: .92, col: C.near, seed: 3, back: 1 });
    hat((n, m, c, mat) => put(n, mul(T, m), c, mat), .70, .02, 1.0, C.black);
    if (gun > .1) put("popgun", mul(root, trs(-.56, lerp(.45, .70, gun), .44, 0, 0, 0, 1.3)), ONE);
    return T;
}
export const duel = {
    name: "Дуэль", T: 10.2, cuts: [2.6, 3.7, 4.8, 7.1],
    signs(g, k) {
        g.fillStyle = "#e9d3a0";
        g.fillRect(0, 0, 512, 640);
        g.strokeStyle = "#5a3a1a";
        g.lineWidth = 12;
        g.strokeRect(18, 18, 476, 604);
        text(g, "РАЗЫСКИВАЕТСЯ", 256, 90, 60, "#4a2c12", { fit: 440 });
        text(g, k.word, 256, 300, 170, "#8f1d12", { fit: 430 });
        text(g, "НАГРАДА:", 256, 470, 62, "#4a2c12");
        text(g, "0 РУБ. 00 КОП.", 256, 550, 56, "#4a2c12", { fit: 430 });
    },
    cues: [
        [.05, s => s.wind(2.4)], [.5, s => s.whistling()], [2.65, s => s.bell()], [3.75, s => s.bell()], [4.8, s => { s.gasp(); s.bass(); }], [5.0, s => s.grunt()], [5.5, s => s.grunt()], [6.0, s => s.grunt()], [6.5, s => s.creak(.5)], [SHOT, s => s.pop()], [SHOT + .02, s => s.whoosh()], [STUCK, s => s.slurp()],
        [8.35, s => s.whistleDown(.45)], [8.8, s => { s.thud(); s.stomp(); }], [9.1, s => s.womp()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NOON };
        canyon();
        const P = trs(2.5, 0, REXZ - .5, 0, -.35);      // столб с объявлением
        put("limb", mul(P, box(0, -.1, -.06, .07, 2.5, .07)), C.wood, MAT.wood);
        put("slab", mul(P, box(0, 1.75, 0, 1.36, 1.66, .05)), C.wood, MAT.wood);
        sign(mul(P, box(0, 1.75, .035, 1.24, 1.55, 1)), [0, 0, 512, 640]);
        const calm = { t, y: -.06, lean: .05, neck: [0, .06], head: [0, .10, 0], angry: 1, open: .42, jaw: .04, hl: [.14, -.10, .06], hr: [.14, -.10, .06], fl: [.12, 0, 0, 0], fr: [.12, 0, 0, 0], tail: [0, .12] };
        for (let i = 0; i < 24; i++) {                  // пыль по ветру
            const b = (hash(i) + t * .16) % 1;
            puff([-9 + b * 18, .15 + hash(i * 3) * .8, REXZ + hash(i * 5) * 7], .5 + hash(i * 7) * .6, [.86, .62, .40], .16 * sin(b * PI), PUFF.smoke, i, i);
        }
        if (t < 2.6) {
            gunman(trs(0, 0, REXZ), calm);
            foe(t, L[0], { hl: [.18, -.20 + sin(t * 9) * .02, .06], hr: [.18, -.20 - sin(t * 9) * .02, .06] });
            weed(t, -5.5 + t * 4.2, -1.2);
            return { cam: fly(t, [[0, [1.25, .30, 5.4], [-.1, .95, -2], .42, .05], [2.6, [.95, .38, 4.6], [-.05, 1.15, -3], .36, 0]]), world: { ...W, sh: [[0, 1, -.8], 5.6] }, focus: [2.6, .25], post: { bars: .09 } };
        }
        if (t < 3.7) {
            /* Глаза в глаза */
            const u = seg(t, 2.6, 3.7);
            gunman(trs(0, 0, REXZ), { ...calm, look: [sin(t * 3) * .06, -.05], open: .30, blink: t > 3.3 && t < 3.38 ? 1 : 0 });
            puff([-.345, 2.20 - inQ(u) * .42, REXZ + .52], .05, [.7, .88, 1.1], 1, PUFF.drop, 0, 0, .8);
            return { cam: fly(t, [[2.6, [.25, 2.02, REXZ + 3.6], [0, 2.22, REXZ], .17, 0], [3.7, [.12, 2.04, REXZ + 3.4], [0, 2.24, REXZ], .145, 0]]), world: { ...W, sh: [[0, 1.6, REXZ], 2.6] }, focus: [3, .6], post: { bars: .19 } };
        }
        if (t < 4.8) {
            foe(t, L[0], { look: [0, .02], angry: 1, blink: .32 });
            return { cam: fly(t, [[3.7, [-.22, 1.02, FOE - 2.7], [0, 1.08, FOE], .17, 0], [4.8, [-.10, 1.02, FOE - 2.5], [0, 1.08, FOE], .145, 0]]), world: { ...W, sun: [-.4, .62, -.60], sh: [[0, .6, FOE], 2.4] }, focus: [2.3, .6], post: { bars: .19 } };
        }
        if (t < 7.1) {
            /* Лапки не достают до кобуры */
            const w = sin(t * 30), a = ease(t, 4.85, 5.0), spin = seg(t, 6.05, 6.95), side = sin(t * 5.4), W1 = a * (1 - ease(t, 6.0, 6.1));
            const reach = { t, y: -.12, lean: .20, side: side * .16, twist: side * .30, neck: [side * .30, .24], head: [side * .45, .40, 0], look: [side * .15, -.25], open: 1, angry: -.7, blink: 0, jaw: .30 + abs(w) * .15, tongue: .5, hl: [.12, -.20 + w * .06, -.04], hr: [.12, -.20 - w * .06, -.04], palm: [0, -1, 0], tail: [side * .6, .25], fl: [.14, max(0, side) * .12, 0, 0], fr: [.14, max(0, -side) * .12, 0, 0] };
            const chase = { t, y: -.12, side: .28, neck: [.75, .20], head: [.60, .30, 0], open: 1, angry: -.8, jaw: .5, tongue: .8, hl: [.16, -.18, -.08], hr: [.0, -.12, .20], tail: [1.0, .15], ...{ fl: R.run(t * 16).fl, fr: R.run(t * 16).fr } };
            gunman(trs(0, 0, REXZ, 0, spin * TAU * 2), mix(mix(calm, reach, W1), chase, ease(t, 6.0, 6.15) * (1 - ease(t, 6.9, 7.05))));
            for (let i = 0; i < 14; i++) if (spin > 0) {
                const q = (t * 1.6 + hash(i)) % 1, b = hash(i * 3) * TAU;
                puff([cos(b) * (.5 + q), .1 + q * .3, REXZ + sin(b) * (.5 + q)], .25 + q * .4, [.82, .58, .36], .5 * (1 - q), PUFF.smoke, i, i);
            }
            const tap = max(0, sin(t * 11)) * .10;
            foe(t, L[0], { side: .06, fl: [0, 0, .02, -tap * 3], hl: [-.10, .10, .32], hr: [.16, -.22, .08], look: [0, .08] });
            return { cam: fly(t, [[4.8, [-1.55, .85, 4.7], [.05, 1.15, REXZ], .34, -.02], [7.1, [-1.25, .95, 3.8], [.15, 1.15, REXZ], .33, .02]]), world: { ...W, sh: [[0, 1, -1], 5.6] }, focus: [7.6, .22], post: { bars: .06 } };
        }
        /* Вантуз */
        const u = seg(t, SHOT, STUCK), hit = t - STUCK, fall = inQ(seg(t, 8.35, 8.8)), lie = t - 8.8, snout = probe(() => at(rex(trs(0, 0, REXZ), calm).head, [0, .10, 1.0]));
        const wob = hit > 0 ? Math.exp(-hit * 4) * sin(hit * 34) * .3 : 0;
        const B = gunman(mul(trs(0, 0, REXZ - .1), trs(0, .02 + fall * .34, 0, -fall * 1.46)), hit < 0 ? { ...calm, open: 1, angry: -1, blink: 0, jaw: .05, hl: [.16, .02, .12], hr: [.16, .02, .12] } : { t, y: -.03, neck: [0, -.06], head: [wob * .3, -.04 + wob * .2, 0], jaw: 0, open: 1, angry: -.9, blink: lie > .5 ? .5 : 0, look: [0, -.05], hl: [.20, .02 + fall * .1, .12], hr: [.20, .02 + fall * .1, .12], tail: [.9 * fall, .1 + fall * 1.2], fl: [.06, 0, 0, 0], fr: [.06, 0, 0, 0], wag: .02 });
        if (hit < 0) {
            if (u > 0) {
                const q = V.mix([.56, .86, FOE - .7], snout, u);
                put("plunger", trs(q[0], q[1] + sin(u * PI) * .35, q[2], PI / 2 + sin(t * 40) * .05, 0, 0, .95), ONE);
                for (let i = 0; i < 10; i++) puff([q[0], q[1] + sin(max(0, u - i * .02) * PI) * .35, q[2] + .9 + i * .20], .16, [.9, .9, .9], .3 * (1 - i / 10), PUFF.smoke, i, i);
            }
        } else put("plunger", mul(B.head, trs(0, .10, .98 + wob * .1, PI / 2 + wob, 0, 0, .95 / 1.06)), ONE);
        const recoil = fade(t, SHOT, .3), T = foe(t, L[0], { lean: -.2 * recoil, y: .02, look: [0, .05], blink: lie > .2 ? .9 : 0 }, 1 - ease(t, 8.9, 9.2));
        for (let i = 0; i < 9; i++) puff([.56 + (hash(i) - .5) * .2, .95 + (t - SHOT) * .4, FOE - .95 - hash(i * 3) * .3], .2 + (t - SHOT) * .5, [.85, .84, .82], .7 * recoil * (t > SHOT), PUFF.smoke, i, i);
        if (lie > 0) for (let i = 0; i < 30; i++) {
            const a = i / 30 * TAU, q = lie / 1.3;
            if (q < 1) puff([cos(a) * (.6 + q * 1.8), .12 + q * .4, REXZ - 1.3 + sin(a) * (1 + q * 1.6)], .3 + q * .7, [.82, .58, .36], .6 * (1 - q), PUFF.smoke, a, i);
        }
        if (t > 8.9) weed(t, 4.4 - (t - 8.9) * 4.6, REXZ + 1.3, .38);
        return { cam: quake(fly(t, [[7.1, [4.6, 1.25, .6], [0, 1.25, -.7], .50, .03], [STUCK, [3.4, 1.3, -.7], [0, 1.45, -3.0], .46, 0], [8.35, [2.7, 1.3, -.4], [0, 1.6, REXZ], .38, 0], [8.9, [2.5, 1.25, .6], [.2, .85, REXZ - .4], .42, 0], [10.2, [1.9, 1.7, 1.2], [.45, .95, REXZ - .6], .42, 0]]), t, .06 * fade(t, 8.8, .4)), world: { ...W, sun: [.62, .62, .46], sh: [[0, .8, -2], 5.6] }, focus: [4, .25], post: { bars: .06 * (1 - ease(t, 8.6, 9)) } };
    },
    ink(e, t) {
        e.label("Ща… ща… почти…", .66, .15, t - 5.05, 4.2, { len: .95, tail: -.4 });
        e.title("РУКИ КОРОТКИ", .5, .88, t - 8.95, 10, { from: 8.95, rot: -.02, cols: ["#fff3c4", "#ffb53a", "#c4541a"], side: "#4a1c08" });
    }
};

/* ================= Айсберг ================= */
const SUNSET = { ...DUSK, sun: [.55, .34, .62], sunC: [2.2, 1.45, .95], up: [.34, .30, .46], dn: [.20, .13, .17], rimA: [.65, .32, .16], rimB: [.16, .20, .45], fog: [.72, .38, .30, .006], sky: { top: lin(0x34417f), mid: lin(0xb9718a), low: lin(0xf6b77c), land: lin(0x4a2a48), sun: [1.5, .85, .45], clouds: .8, disk: .05 }, expo: .82, sh: [[0, .6, -1], 5], far: 160 };
const POLAR = { ...NIGHT, sun: [-.45, .60, .55], sunC: [1.05, 1.25, 1.75], up: [.12, .18, .32], dn: [.05, .09, .15], rimA: [.15, .35, .7], rimB: [.1, .45, .8], fog: [.05, .09, .17, .030], sky: { ...NIGHT.sky, top: lin(0x050a1c), mid: lin(0x12254a), low: lin(0x2f5078), stars: 1 }, expo: 1.15, sh: [[0, .6, 0], 5], far: 160 };
const SEA = -3.3;
function sea(t, y, col = [.02, .10, .15], foam = 0) {
    put("plane", box(0, y, -10, 260, 1, 260), col, MAT.water, [0, foam, 0, 0]);
}
const ICE = [.42, .70, .88], BERG = [.8, 0, 0, 0];
function berg(m, k, t) {
    put("iceberg", m, ONE, MAT.jelly, BERG);
    word3d(mul(m, trs(0, 3.0, 1.56, -.10)), k.word, { size: 1.15, fit: 4.0, raw: 1, deep: 1.5, col: [.86, .10, .06], ex: [.1, 0, 0, 0] });
}
// Лайнер: корпус, надстройка, трубы
function liner(m, t, o = {}) {
    const add = (n, q, c, mat, x) => put(n, mul(m, q), c, mat, x);
    add("prow", trs(0, 0, 0), ONE);
    add("box", box(0, 1.0, -11.2, 4.6, 2.0, 7), [.56, .55, .54], MAT.gloss);
    add("box", box(0, 2.5, -11.8, 3.8, 1.1, 5.6), [.56, .55, .54], MAT.gloss);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6 - j * 2; i++) {
        const x = (i - (5 - j * 2) / 2) * .72;
        add("lamp", box(x, 1.2 + j * 1.35, -7.66 - j * 1.32, .34, .40, .05), [1, .78, .40], MAT.glow, [o.dark ? .1 : 1.8, 0, 0, 0]);
    }
    for (let i = 0; i < 3; i++) {
        const z = -9.8 - i * 2;
        add("tube", box(0, 2.9, z, .52, 2.5, .62, -.14), lin(0xd98a2b), MAT.gloss);
        add("tube", box(0, 5.1, z - .32, .53, .5, .63, -.14), C.black, MAT.gloss);
        if (!o.dark) plume(t, at(m, [0, 5.8, z - .5]), { n: 10, life: 2.4, v: [.2, .8, -2.4], size: .7, spread: .5, c: [.16, .14, .16], a: .6, seed: i * 7 });
    }
    if (o.mast === 0) return;
    add("tube", box(0, 0, -5.2, .07, 5.6, .07), C.wood, MAT.wood);
    for (const s of [1, -1]) for (const z of [-4.3, -6.0]) rod(at(m, [0, 5.4, -5.2]), at(m, [s * 2.2, .45, z]), .014, C.black, 0, MAT.cloth);
}
const CRASH = 5.05;
export const titanic = {
    name: "Айсберг", T: 10.4, cuts: [2.7, 4.75, 6.75],
    signs(g) {
        g.fillStyle = "#f2ead6";
        g.fillRect(0, 0, 512, 128);
        text(g, "МЕСТ НЕТ", 256, 68, 84, "#8f1d12", { fit: 460 });
    },
    cues: [
        [.05, s => { s.wind(2.6); s.epic(2.6); }], [.9, s => s.yeehaw()], [2.75, s => s.bass()], [3.2, s => s.bell()], [3.5, s => s.bell()], [3.95, s => s.scream()], [CRASH, s => { s.boom(1.2); s.crash(); }], [5.3, s => s.crumble(1.3)], [5.8, s => s.screamCrowd(1)], [6.1, s => s.splash()],
        [6.8, s => s.dirge(3.4)], [7.4, s => s.hm()], [8.7, s => s.bubble(1.2)], [9.4, s => s.drip()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, slim = 1 - K.view.w; // slim — насколько кадр уже обычного
        const open = { t, y: -.03, lean: -.06, neck: [0, -.14], head: [0, -.16, sin(t * 1.6) * .06], jaw: .28, blink: .9, angry: -.4, tail: [0, .3], hl: [.30, .12 + sin(t * 6) * .02, .02], hr: [.30, .12 - sin(t * 6) * .02, .02], palm: [0, -1, 0] };
        if (t < 2.7) {
            /* Нос корабля на закате */
            const sway = trs(0, sin(t * 1.4) * .12, 0, sin(t * 1.4) * .02, 0, sin(t * .9) * .015);
            sea(t, SEA, [.10, .07, .13], .1);
            liner(sway, t);
            for (let i = 0; i < 44; i++) {              // бурун у форштевня
                const s = i % 2 ? 1 : -1, q = (t * .9 + hash(i)) % 1;
                puff([s * (.2 + q * 3.0), SEA + .1 + sin(q * PI) * .7 * hash(i * 3), .4 - q * 5], .35 + q * .6, [1, .84, .78], .5 * (1 - q), PUFF.smoke, i, i);
            }
            rex(mul(sway, trs(0, 0, -1.75)), open, { shades: 0, chain: 1 });
            tile(mul(sway, trs(.72, 0, -2.0, 0, .35)), L[0], { t, hl: [.10, .10, .30], hr: [-.20, .16, .40], look: [-.15, .15], side: sin(t * 2) * .05 }, { k: .74, col: C.near });
            for (let i = 0; i < 6; i++) {               // чайки
                const a = t * .5 + i * 1.3, p = [cos(a) * (5 + i), 3.4 + sin(a * 2 + i) * .5 + i * .3, -5 + sin(a) * 4], f = sin(t * 9 + i * 2) * .5;
                for (const s of [1, -1]) put("slab", mul(trs(...p, 0, -a, 0), box(s * .20, abs(f) * .1, 0, .42, .02, .13, 0, 0, s * f)), C.white, MAT.cloth);
            }
            return { cam: fly(t, [[0, [3.6, -.5, 5.2], [0, 1.0, -2], .48, .06], [1.4, [1.8, 1.0, 4.2], [0, 1.45, -1.8], .42, 0], [2.7, [-.8, 1.9, 3.4], [.1, 1.65, -1.8], .40, -.03]]), world: SUNSET, focus: [5.6, .3], post: { bloom: .2, sat: .92 } };
        }
        if (t < 4.75) {
            /* Из темноты выплывает ответ */
            const near = lerp(30, 9.5, smooth(seg(t, 2.7, 4.75))), see = ease(t, 3.75, 3.9);
            sea(t, SEA, [.02, .06, .10]);
            liner(trs(0, 0, 0), t, { mast: 0 });
            berg(trs(3.0 - slim * 2.8, SEA - .2, near + 3.4, 0, PI, 0, 2.9 * K.view.w), k, t);
            // Рекс оборачивается к камере, а за ним — лёд
            rex(trs(-.78, 0, -1.9, 0, lerp(0, PI - .45, see)), mix(open, { t, y: -.06, neck: [0, -.05], head: [sin(t * 34) * .05, -.05, 0], jaw: 1, tongue: 1, open: 1, blink: 0, angry: -1, shake: .6, hl: [.12, .22, .16], hr: [.12, .22, .16], tail: [0, .6] }, see), { shades: 0, chain: 1 });
            tile(trs(1.05, 0, -2.6, 0, lerp(0, PI + .5, see)), L[0], see ? tileMoves.panic(t, 0) : tileMoves.stand(t), { k: .74, col: C.near, back: 1 });
            light([0, 3.4, -4.2], [2.8, 2.2, 1.4], 6);
            light([0, 2, near - 6], [.8, 1.8, 2.8], 12);
            for (let i = 0; i < 26; i++) puff([(hash(i) - .5) * 26, SEA + .6 + hash(i * 3) * 2, near - 4 - hash(i * 5) * 8 + sin(t + i) * .5], 2.6, [.30, .42, .58], .13, PUFF.smoke, i, i);
            return { cam: quake(fly(t, [[2.7, [.5, 2.0, -6.8], [0, 2.1, 4], .44, 0], [4.75, [.35, 1.65, -5.7], [0, 3.1, 4], .48, .05]]), t, .03 * see), world: { ...POLAR, sun: [-.4, .6, -.6], fog: [.05, .09, .17, .022], sh: [[0, 1, -2], 4.4] }, focus: [4.4, .12] };
        }
        if (t < 6.75) {
            /* Бум */
            const f = t - CRASH, tilt = f > 0 ? smooth(seg(f, .15, 1.7)) * .42 : 0, go = min(0, f) * 5.5;
            sea(t, SEA, [.02, .06, .10]);
            const m = mul(trs(0, -tilt * 3.2, -go * -1 + (f > 0 ? -.4 * Math.exp(-f * 3) : 0)), trs(0, 0, 0, tilt, 0, f > 0 ? sin(f * 5) * .05 * Math.exp(-f) : 0));
            liner(m, t, { dark: f > .9 });
            berg(trs(-4.9, SEA - .5, 3.0, 0, 1.15, f > 0 ? -.04 * smooth(f) : 0, 2.1), k, t);
            put("iceberg", trs(.6, SEA - 1.5, 3.9, 0, 2.7, f > 0 ? -.05 * smooth(f) : 0, .95), ONE, MAT.jelly, BERG); // подводный выступ, в который и врезались
            const slide = f > 0 ? inQ(seg(f, .3, 1.3)) : 0;
            rex(mul(m, trs(-.4, slide * .5, -2.4 + slide * 2.3, slide * .5)), { t, y: -.06, jaw: 1, tongue: 1, open: 1, angry: -1, blink: 0, neck: [0, -.2], head: [sin(t * 20) * .1, -.2, 0], hl: [.24, .22 + sin(t * 30) * .06, .1], hr: [.24, .22 - sin(t * 30) * .06, .1], fl: [.1, .1 * slide, .3, -.3], fr: [.1, 0, -.1, 0], tail: [sin(t * 9) * .4, .5] }, { shades: 0, chain: 1 });
            L.forEach((ch, i) => {                      // пассажиры съезжают по палубе
                const q = f > 0 ? max(0, f - .25 - hash(i) * .25) : 0, z = -6.4 + (i % 3) * .9 + q * q * 7, fell = z > -.4, p = at(m, [(i % 2 ? 1 : -1) * (.6 + (i % 3) * .4) * (fell ? .5 : 1), 0, min(z, -.4)]);
                tile(trs(p[0], p[1] - (fell ? (z + .4) * 1.3 : 0), p[2] + (fell ? (z + .4) * .5 : 0), tilt, sin(i * 5) * .6, fell ? t * 5 : 0), ch, tileMoves.panic(t, i), { k: .70, seed: i });
            });
            if (f > 0) {
                for (let i = 0; i < 40; i++) {
                    const q = toss([(hash(i) - .5) * 2, -.6 + hash(i * 3) * 2.4, 1.4], [(hash(i * 5) - .5) * 7, 2 + hash(i * 7) * 5, -1.5 - hash(i * 9) * 3.5], f * .8, { floor: SEA, e: 0, g: 7 });
                    if (q[1] > SEA + .01) put("box", box(...q, .22 + hash(i) * .3, .18 + hash(i * 4) * .2, .2, t * 4 + i, i, t * 3), ICE, MAT.jelly, BERG);
                }
                for (let i = 0; i < 30; i++) {
                    const q = f / 1.4;
                    if (q < 1) puff([(hash(i) - .5) * 4 * (.5 + q), -.8 + hash(i * 3) * 2 + q, 1.4 - hash(i * 5) * 2 * q], .6 + q * 1.4, [.75, .86, .96], .55 * (1 - q), PUFF.smoke, i, i);
                }
                sparks(f, [0, -.4, .8], 5, { n: 40, seed: 3, size: .09, c: [2, 3.6, 5] });
                for (let i = 0; i < 26; i++) {          // брызги, где корма уходит в воду
                    const q = (t * 1.1 + hash(i)) % 1;
                    puff([(hash(i * 3) - .5) * 6, SEA + sin(q * PI) * 1.4 * tilt * 2, .8 - hash(i * 5) * 4], .4 + q * .6, [.6, .74, .86], .5 * (1 - q) * min(1, tilt * 4), PUFF.smoke, i, i);
                }
            }
            light([1.5, 3.4, -.5], [2.4, 2.6, 3.0], 9);
            return { cam: quake(fly(t, [[4.75, [10.4, 1.9, 4.4], [0, 1.0, .9 - slim * 3.6], .44, .03], [CRASH, [9.8, 1.7, 4.4], [0, 1.0, .9 - slim * 3.6], .44, 0], [6.75, [8.8, 1.3, 5.2], [0, .5, .3 - slim * 2.4], .45, -.08]]), t, .22 * fade(t, CRASH, .7)), world: { ...POLAR, sun: [.55, .6, .5], fog: [.05, .09, .17, .010], sh: [[0, .4, -1.5], 6.4] }, focus: [9, .2], post: { flash: .16 * fade(t, CRASH + .01, .2), ca: 1.5 } };
        }
        /* На двери хватило бы места двоим */
        const sink = smooth(seg(t, 8.45, 9.35)), bob = sin(t * 1.5) * .05, shiver = sin(t * 46) * .012;
        sea(t, 0, [.015, .055, .09]);
        berg(trs(-4.4, -.6, -17, 0, .22, 0, 1.25), k, t);
        const st = trs(8.2, 4.4 - seg(t, 6.75, 10.4) * 3.4, -20, -PI / 2 + .35, .5, 0, .42);   // лайнер уходит под воду
        put("prow", mul(st, trs(0, 0, 0)), ONE);
        const D = trs(1.02, .08 + bob, .1, bob * .5, -.22, bob * .6);
        put("box", mul(D, box(0, 0, 0, 1.95, .11, 1.25)), lin(0x8a5a30), MAT.wood);
        for (const x of [-.48, .48]) put("box", mul(D, box(x, .05, 0, .72, .05, .92)), lin(0x9a683a), MAT.wood);
        put("ball", mul(D, trs(-.86, .10, .1, 0, 0, 0, .06)), C.gold, MAT.metal);
        const no = ease(t, 7.35, 7.55);
        const T = tile(mul(D, trs(.30, .02, -.05, 0, -.12)), L[0], { t, y: -.18, fl: [.05, .10, .44, -1.1], fr: [.05, .10, .44, -1.1], hl: [-.12, -.10, .34], hr: [lerp(.10, -.04, no), lerp(-.2, .12, no), .40], look: [-.22, -.02], angry: no * .5, blink: t > 8.0 && t < 8.1 ? 1 : 0 }, { k: .82, col: C.near });
        put("tube", mul(T, box(0, -.50, 0, .60, .36, .56)), C.red, MAT.stripes, [5, 0, 0, 0]);      // плед
        if (no) {
            const S = mul(D, trs(-.48, .06, .46, -.12, .1));
            put("limb", mul(S, box(0, 0, -.02, .025, .60, .025)), C.wood, MAT.wood);
            sign(mul(S, box(0, .60 * no, .02, .92, .23, 1)), [0, 0, 512, 128]);
        }
        const y = -1.52 + bob * .6 - sink * 1.35, B = rex(trs(-1.0 + shiver, y, -.35, 0, .42), { t, neck: [.10, -.04], head: [.20 + shiver * 3, -.10 + sink * -.25, shiver], jaw: .10 + abs(sin(t * 40)) * .14 * (1 - sink), open: .8, angry: -1, look: [.15, -.05], blink: t > 8.15 && t < 8.3 ? 1 : 0, hl: [.02, .10, .30], hr: [.02, .10, .30], tail: [0, -.3], wag: 0 }, { shades: 0, chain: 1, tint: [.66, 1.0, 1.35] });
        if (sink < .6) for (const [x, yy, z, l] of [[.10, -.02, 1.02, .22], [-.02, -.02, 1.05, .30], [-.12, -.01, 1.0, .18], [.24, .05, .5, .2]]) put("cone", mul(B.head, box(x, yy, z, .030, l, .030, PI)), ICE, MAT.jelly, BERG);
        const m = at(B.jaw, [0, .1, .9]);
        if (sink < .3) plume(t, m, { n: 9, life: .9, v: [.35, .25, .6], size: .16, spread: .12, c: [.75, .86, .96], a: .35, seed: 5 });
        for (const [x, z, r] of [[-1.0, -.1, .55], [1.02, .1, 1.1]]) for (let i = 0; i < 3; i++) {      // круги на воде
            const q = (t * .35 + i / 3) % 1;
            put("ripple", box(x, .004, z, r + q * .9, 1 - q, r * .8 + q * .9), [.10, .20, .28].map(c => c * (1 - q * .8)), MAT.gloss, [.2, 0, 0, 0]);
        }
        if (sink > .5) {
            // Очки остались на воде
            put("shades", trs(-.74, .05 + bob * .7, .25, -1.2 + bob, .5 + sin(t) * .1, bob * 2, 1.05), ONE);
            for (let i = 0; i < 16; i++) {
                const q = (t * 1.3 + hash(i)) % 1;
                puff([-.87 + (hash(i * 3) - .5) * .55, .02 + q * .10, .10 + (hash(i * 5) - .5) * .5], .05 + q * .09, [.7, .85, 1], .8 * (1 - q), PUFF.bubble);
            }
        }
        for (let i = 0; i < 40; i++) {                  // снег и льдинки
            const yy = 4 - (t * (.35 + hash(i) * .3) + hash(i * 3) * 4) % 4;
            puff([(hash(i * 5) - .5) * 8 + sin(t + i) * .2, yy, 2.5 - hash(i * 7) * 7], .035, [.8, .9, 1.1], .8, PUFF.glow);
            if (i < 14) put("box", box((hash(i * 9) - .5) * 11, .0 + sin(t * 1.4 + i) * .03, -1.6 - hash(i * 11) * 9, .3 + hash(i) * .5, .16, .3 + hash(i * 2) * .3, 0, i, 0), ICE, MAT.jelly, BERG);
        }
        light([.4, 2.6, 2.6], [1.9, 2.3, 3.0], 6);
        return { cam: fly(t, [[6.75, [.9, 1.15, 4.6], [.15 + slim * .4, .75, 0], .40, .03], [8.4, [.3, .95, 3.9 + slim * 1.2], [.10 + slim * .4, .70, 0], .38, 0], [10.4, [.1, 1.15, 4.6], [.10 + slim * .6, .62, 0], .38, 0]]), world: { ...POLAR, fog: [.05, .09, .17, .016], sh: [[.2, .5, 0], 3.4] }, focus: [4, .45] };
    },
    ink(e, t) {
        e.label("Я КОРОЛЬ СЛОВ!", .66, .16, t - .75, 4.6, { len: 1.5, tail: -1 });
        e.title("ПРИПЛЫЛИ", .5, .89, t - 9.1, 11, { from: 9.1, rot: -.02, cols: ["#fff", "#bfe6ff", "#4f9be0"], side: "#10264f" });
    }
};

/* ================= Башня ================= */
const COZY = { ...DAY, sun: [-.50, .66, .56], sunC: [2.4, 1.95, 1.45], up: [.34, .30, .34], dn: [.26, .17, .12], rimA: [.6, .35, .15], rimB: [.15, .25, .45], fog: [.55, .42, .34, .010], sky: { top: lin(0xc9a27a), mid: lin(0xc9a27a), low: lin(0xc9a27a), land: lin(0x8a6040), sun: [.3, .2, .1] }, expo: .84, sh: [[0, 1.2, 0], 4.6], mirror: 0 };
const ROWS = 11, PH = .168, TOP = ROWS * PH, SNEEZE = 6.25;
function parlour(t) {
    put("plane", box(-3, 0, 0, 20, 1, 12), [.50, .30, .16], MAT.wood, [1.4, 0, 0, 0]);
    put("tube", box(0, .008, .1, 3.0, .016, 2.2), lin(0x8a2f3a), MAT.cloth);
    put("tube", box(0, .012, .1, 2.6, .016, 1.86), lin(0xd9b27a), MAT.cloth);
    put("tube", box(0, .016, .1, 2.45, .016, 1.72), lin(0x8a2f3a), MAT.cloth);
    // Левой стены нет: оттуда светит солнце
    put("hull", box(-3, 4.2, -4.6, 20, 8.8, .2), [.46, .58, .56], MAT.wall);
    put("hull", box(6.6, 4.2, .4, .2, 8.8, 10), [.46, .58, .56], MAT.wall);
    for (let i = -12; i < 7; i++) put("hull", box(i * 1.05, 4.75, -4.48, .06, 7.6, .02), [.56, .68, .64], MAT.matte);
    for (let i = 0; i < 9; i++) put("hull", box(6.48, 4.75, -4 + i * 1.05, .02, 7.6, .06), [.56, .68, .64], MAT.matte);
    for (const [x, z, w, d] of [[-3, -4.42, 20, .10], [6.42, .4, .10, 10]]) put("box", box(x, .95, z, w, .10, d), C.white, MAT.gloss);
    for (const [x, z, w, d] of [[-3, -4.46, 20, .06], [6.46, .4, .06, 10]]) put("hull", box(x, .45, z, w, .95, d), [.74, .70, .62], MAT.gloss);
    /* Окно, картина, торшер, полка */
    put("lamp", box(-3.3, 3.0, -4.44, 2.2, 2.2, .05), [.75, .88, 1], MAT.glow, [1.5, 0, 0, 0]);
    for (const [x, y, w, h] of [[-3.3, 4.14, 2.5, .14], [-3.3, 1.86, 2.6, .16], [-4.46, 3, .14, 2.3], [-2.14, 3, .14, 2.3], [-3.3, 3, .08, 2.2], [-3.3, 3, 2.2, .08]]) put("box", box(x, y, -4.38, w, h, .14), C.white, MAT.gloss);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) put("limb", box(-3.3 + s * (1.25 + i * .15), 1.5, -4.2, .10, 2.8, .09), lin(0xc4574a), MAT.cloth);
    put("box", box(3.2, 3.05, -4.42, 1.5, 1.2, .10), C.gold, MAT.metal);
    put("hull", box(3.2, 3.05, -4.35, 1.3, 1.0, .02), [.70, .84, .90], MAT.matte);
    put("ball", box(3.2, 2.90, -4.33, .30, .24, .02), C.rex, MAT.matte);
    put("ball", box(3.36, 3.14, -4.32, .24, .15, .02), C.rex, MAT.matte);
    put("tube", box(5.0, 0, -3.4, .34, .05, .34), C.dark, MAT.wood);
    put("tube", box(5.0, 0, -3.4, .035, 2.5, .035), C.gold, MAT.metal);
    put("cone", box(5.0, 2.3, -3.4, .62, .8, .62), [1, .74, .42], MAT.glow, [1.5, 0, 0, 0]);
    light([5.0, 2.3, -2.8], [3.2, 2.0, 1.0], 6);
    for (let i = 0; i < 30; i++) puff([(hash(i) - .5) * 8, .3 + (hash(i * 3) * 4 + t * .06) % 4, (hash(i * 5) - .5) * 5 - 1], .022, [1.8, 1.5, 1.1], .5, PUFF.glow);
}
const TONES = [lin(0xd9a566), lin(0xc98f52), lin(0xe2b67c)];
// Башня из брусков; f — сколько секунд назад на неё чихнули
function stack(t, k, f, sway, o = {}) {
    const w = i => sway * (i / ROWS) ** 1.6;
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < 3; j++) {
        const id = i * 3 + j, turn = i % 2, c = (j - 1) * .305, p = [turn ? c + w(i) : w(i), i * PH + PH / 2, turn ? 0 : c], yaw = (turn ? PI / 2 : 0) + (hash(id) - .5) * .10;
        let m = box(...p, .92, PH * .97, .29, 0, yaw, 0);
        if (f > 0) {
            const q = toss(p, [-2.0 - hash(id * 3) * 4.0 * (.4 + i / ROWS), 1.0 + hash(id * 5) * 3.2, (hash(id * 7) - .5) * 5.0], max(0, f - (ROWS - i) * .012), { floor: PH / 2 + (id % 3) * .09, e: .28, drag: 1.3 }), air = q[1] > PH / 2 + (id % 3) * .09 + .002, a = min(f, 2) * (3 + hash(id * 9) * 6);
            m = box(...q, .92, PH * .97, .29, air ? a : 0, yaw + a, air ? a * .7 : (id % 3) * .10);
        }
        put("box", m, TONES[id % 3], MAT.wood, [2, 0, hash(id), 0]);
    }
    const lay = K.layout(k.word, .40), s = min(1, 1.75 / lay.total);
    const plank = [w(ROWS), TOP + .035, 0];
    if (f > 0) {
        const q = toss(plank, [-2.6, 3.4, 1.2], f, { floor: .04, e: .2, drag: 1 });
        put("box", box(...q, 1.95, .07, .34, q[1] > .05 ? f * 5 : 0, f > 1 ? 1 : f, q[1] > .05 ? f * 3 : 0), C.white, MAT.gloss);
    } else put("box", box(...plank, 1.95, .07, .34), C.white, MAT.gloss);
    const col = i => [C.red, C.blue, C.yellow, C.teal, C.pink, C.violet, C.ok][i % 7];
    k.chars.forEach((ch, i) => {
        if (o.last !== undefined && i === k.chars.length - 1) return;
        const p = [lay.at[i] * s + w(ROWS), TOP + .07 + .20 * s, 0];
        if (f > 0) {
            const q = toss(p, [-2.4 + hash(i * 3) * 2.6, 2.6 + hash(i * 5) * 2.6, 2.0 + hash(i * 7) * 2.4], f, { floor: .10, e: .35, drag: 1.1 }), air = q[1] > .102;
            put("@" + ch, mul(trs(...q, air ? f * 6 + i : -PI / 2, air ? f * 3 : (hash(i * 9) - .5) * 1.5, 0, .40 * s), box(0, 0, 0, 1, 1, 1.4)), col(i), MAT.gloss);
        } else put("@" + ch, mul(trs(...p, 0, 0, 0, .40 * s), box(0, 0, 0, 1, 1, 1.4)), col(i), MAT.gloss);
    });
    return { spot: [lay.at[lay.at.length - 1] * s, TOP + .07 + .20 * s, 0], size: .40 * s, col: col(k.chars.length - 1) };
}
const HOLD = { lean: .10, neck: [0, .06], head: [0, .10, 0], jaw: .16, tail: [0, .15], angry: .2, open: .9, hl: [-.02, -.10, .28], hr: [-.02, -.10, .28], blink: 0, look: [0, -.12] };
function books(x, z, h) {              // подставка из книг
    const n = max(1, Math.round(h / .13)), d = h / n;
    for (let i = 0; i < n; i++) {
        const c = [C.red, C.blue, C.teal, C.violet, C.yellow][i % 5], a = (hash(i * 3 + 1) - .5) * .4;
        put("box", box(x, d * (i + .5), z, 1.25, d * .96, 1.0, 0, a, 0), c, MAT.leather);
        put("box", box(x, d * (i + .5), z, 1.22, d * .70, 1.03, 0, a, 0), [.88, .84, .74], MAT.matte);
    }
}
export const tower = {
    name: "Башня", T: 10.3, cuts: [2.6, 4.3, SNEEZE - .15, 7.9],
    cues: [
        [.05, s => s.bossa(2.4)], [.6, s => s.creak(1)], [1.7, s => s.tick()], [2.0, s => s.tick(true)], [2.12, s => s.clink()], [2.7, s => s.cheer(1.2)], [3.2, s => s.wow()], [4.4, s => s.hm()], [4.75, s => s.gasp()], [5.2, s => s.gasp()], [5.6, s => s.puff()],
        [SNEEZE, s => { s.boom(1); s.whoosh(); s.splash(); }], [6.45, s => { s.clatter(); s.crash(); }], [7.0, s => s.clatter()], [7.95, s => s.crumble(.6)], [8.75, s => s.bonk()], [9.0, s => s.womp()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, m0 = probe(() => at(rex(trs(0, 0, 0, 0, -PI / 2), { t: 0, ...HOLD }).jaw, [0, .08, .80])), lay = K.layout(k.word, .40), s = min(1, 1.75 / lay.total);
        const slim = 1 - K.view.w, right = keys => keys.map(([at0, e, q, z, r]) => [at0, [e[0] + slim * 1.2, e[1], e[2] + slim * 1.6], [q[0] + slim * 1.2, q[1], q[2]], z, r]); // на телефоне камера правее и дальше
        const goal = [lay.at[n - 1] * s, TOP + .07 + .20 * s, 0], lift = max(.13, goal[1] - m0[1]), home = [goal[0] - m0[0], lift, goal[2] - m0[2]];
        const f = t - SNEEZE, slow = f <= 0 ? 0 : f < 1.65 ? f * .62 : 1.023 + (f - 1.65);
        parlour(t);
        books(home[0], home[2], lift);
        const put1 = smooth(seg(t, .2, 1.95)), loose = t > 2.12, sway = f > 0 ? 0 : sin(t * 2.6) * .035 * (t < 2.6 ? put1 : .8);
        const S = stack(t, k, slow, sway, { last: 1 });
        const letter = (m, kk = 1) => put("@" + L[n - 1], mul(m, box(0, 0, 0, S.size * kk, S.size * kk, S.size * 1.4 * kk)), S.col, MAT.gloss);
        const crowd = (pose, z = 1.0) => L.slice(0, 5).forEach((ch, i) => tile(trs(-2.7 + i * .02 - (i % 2) * .75, 0, z - i * .72, 0, .95), "", pose(i), { k: .58, seed: i, col: [C.near, C.ok, C.blue, C.pink, C.teal][i] }));
        if (t < 2.6) {
            /* Последняя буква */
            const tr = sin(t * 38) * .008 * (1 - seg(t, 2.0, 2.2)), off = (1 - put1) * 1.1, back = ease(t, 2.15, 2.6);
            const B = rex(trs(home[0] + off * .25 + back * .12, home[1], home[2] + tr, 0, -PI / 2), { t, ...HOLD, lean: HOLD.lean - off * .14 - back * .12, neck: [0, HOLD.neck[1] - off * .10], jaw: loose ? .22 : .10, tongue: loose ? 0 : .1 }, { shades: 0, chain: 1 });
            if (loose) letter(trs(S.spot[0] + sway, S.spot[1], S.spot[2]));
            else letter(trs(...V.mix(at(B.jaw, [0, .08, .80]), [S.spot[0] + sway, S.spot[1] + .03, 0], smooth(seg(t, 1.7, 2.12))), 0, 0, tr * 6));
            for (let i = 0; i < 3; i++) {
                const q = (t * .9 + i / 3) % 1, h = at(B.head, [-.26, .30 - q * .3, .3]);
                puff(h, .07, [.7, .88, 1.1], 1 - q, PUFF.drop, 0, 0, .8);
            }
            crowd(i => ({ ...tileMoves.stand(t, i), look: [.1, .22], hl: [-.14, .22, .34], hr: [-.14, .22, .34], fear: 1 }));
            return { cam: fly(t, right([[0, [-1.5, .9, 5.6], [.35, 1.35, 0], .42, .04], [1.6, [-.3, 1.9, 4.0], [.45, 2.0, 0], .36, 0], [2.6, [-.5, 2.0, 4.4], [.35, 1.9, 0], .38, 0]])), world: COZY, focus: [4.4, .6] };
        }
        letter(slow > 0 ? (() => {
            const q = t < 8.75 ? toss([S.spot[0], S.spot[1], 0], [.35, 7.4, .3], min(slow, 5), { floor: 20, drag: .5 }) : null;
            return trs(...(q || [0, -9, 0]), slow * 5, slow * 3, 0);
        })() : trs(S.spot[0] + sway, S.spot[1], 0), t > 7.9 ? 0 : 1);
        if (t < 4.3) {
            /* Готово! Пушинка уже в пути */
            const u = seg(t, 2.6, 4.3);
            const B = rex(trs(home[0] + .15, home[1], home[2], 0, -PI / 2 + ease(t, 2.6, 2.9) * .95), { ...R.joy(t * .8, .4), t, y: -.05, fl: [0, 0, 0, 0], fr: [0, 0, 0, 0], jaw: .3 }, { shades: 0, chain: 1 });
            crowd(i => tileMoves.cheer(t, i));
            feather([lerp(-1.6, .3, u) + sin(t * 4) * .3, lerp(3.4, 2.75, u) + sin(t * 3) * .10, .9], t);
            return { cam: fly(t, [[2.6, [-1.6, 1.3, 6.0], [.3, 1.5, 0], .42, -.02], [4.3, [-1.0, 1.7, 5.1], [.4, 1.85, 0], .40, 0]]), world: COZY, focus: [5, .35] };
        }
        const face = -PI / 2 + .55, root = trs(home[0] + .15, home[1], home[2], 0, face);
        if (t < SNEEZE - .15) {
            /* А… а… фух */
            const a1 = smooth(seg(t, 4.70, 5.0)) * (1 - smooth(seg(t, 5.05, 5.15)) * .5), a2 = smooth(seg(t, 5.15, 5.42)), rel = ease(t, 5.52, 5.7), a = max(a1 * .6, a2) * (1 - rel), again = smooth(seg(t, 5.95, 6.1));
            const inh = max(a, again);
            const B = rex(root, { t, y: -.03, lean: -.12 * inh, neck: [0, .02 - inh * .22], head: [0, .06 - inh * .36, sin(t * 30) * .02 * inh], jaw: .05 + inh * .55, blink: inh > .4 ? .82 : rel * (1 - again) * .5, open: 1, angry: -.8, look: [0, inh ? 0 : -.12 + rel * .1], hl: [.06, .02 + inh * .12, .18], hr: [.06, .02 + inh * .12, .18], tail: [0, .2] }, { shades: 0, chain: 1 });
            const nose = at(B.head, [.02, .32, .98]);
            feather(t < 4.75 ? V.mix([nose[0] - .5, nose[1] + .6, nose[2] + .3], nose, ease(t, 4.3, 4.75)) : add3(nose, [0, .03 + sin(t * 26) * .02 * inh, 0]), t, .8);
            const h = at(B.head, [0, .1, .4]);
            return { cam: quake(fly(t, [[4.3, [h[0] - 2.4, h[1] + .10, h[2] + 2.5], [h[0] - .25, h[1] + .08, h[2] + .1], .30, .02], [SNEEZE, [h[0] - 2.2, h[1] + .05, h[2] + 2.2], [h[0] - .2, h[1] + .10, h[2] + .1], .27, -.02]]), t, .012 * inh), world: { ...COZY, sh: [[h[0], h[1] - .5, h[2]], 2.6] }, focus: [3.0, .7] };
        }
        const boo = f > 0 ? Math.exp(-f * 2.6) : 0;
        if (t < 7.9) {
            /* АПЧХИ */
            const pre = f < 0 ? 1 : 0;
            const B = rex(trs(home[0] + .15 + boo * .1, home[1], home[2], 0, -PI / 2 + .12), pre ? { t, lean: -.14, neck: [0, -.20], head: [0, -.32, 0], jaw: .7, blink: 1, angry: -1, hl: [.06, .14, .18], hr: [.06, .14, .18] } : mix({ t, y: -.03, neck: [0, .02], head: [0, .05, 0], jaw: .25, open: 1, angry: -1, blink: 0, tail: [0, .1], hl: [.04, -.12, .2], hr: [.04, -.12, .2] }, { t, y: -.10, lean: .44, bend: .10, neck: [0, .04], head: [0, .02, 0], jaw: 1, tongue: 1, blink: 1, angry: 1, shake: .8, tail: [0, .9], hl: [.12, -.10, -.02], hr: [.12, -.10, -.02] }, smooth(boo * 1.6)), { shades: 0, chain: 1 });
            const m = at(B.jaw, [0, .15, .8]);
            if (f > 0) {
                for (let i = 0; i < 70; i++) {
                    const q = slow * (2.2 + hash(i) * 5), a = (hash(i * 3) - .5) * .9, b = (hash(i * 5) - .5) * .9;
                    if (q < 6) puff([m[0] - q, m[1] - .05 + q * a - slow * slow * 1.2, m[2] + q * b], .035 + hash(i * 7) * .05, [.75, .92, 1.1], .9 * (1 - q / 6), PUFF.drop, 0, 0, .8);
                }
                for (let i = 0; i < 26; i++) {
                    const q = slow * (1.6 + hash(i) * 3);
                    if (q < 5) puff([m[0] - q, m[1] + (hash(i * 3) - .5) * q * .7, m[2] + (hash(i * 5) - .5) * q * .7], .3 + q * .30, [.85, .90, .95], .35 * (1 - q / 5), PUFF.smoke, i, i);
                }
                for (let i = 0; i < 22; i++) {
                    const q = seg(f, 0, .5);
                    if (q < 1) puff([m[0] - q * (3 + hash(i) * 3), m[1] + (hash(i * 3) - .5) * 2.4 * q, m[2] + (hash(i * 7) - .5) * 2.4 * q], .5, [.95, 1, 1.1], .5 * (1 - q), PUFF.spark, 0, 0, .05);
                }
            }
            crowd(i => f > .12 ? { ...tileMoves.fly(t, i), x: -min(2.4, slow * 3), y: sin(min(1, slow * 1.2) * PI) * .8, side: slow * 5 } : tileMoves.cheer(t, i));
            return { cam: quake(fly(t, [[SNEEZE - .15, [-.9, 1.5, 5.6], [.1, 1.55, 0], .44, .06], [SNEEZE + .15, [-1.2, 1.3, 5.9], [-.2, 1.4, 0], .46, 0], [7.9, [-1.5, 1.0, 6.2], [-.4, 1.15, 0], .48, -.06]]), t, .16 * boo), world: COZY, focus: [5.8, .3], post: { ring: [.60, .42, f * 1.3, f > 0 ? max(0, 1 - f * 1.6) : 0], ca: 1 + boo * 1.4 } };
        }
        /* Тишина. И последняя буква */
        const hitT = 8.75, bonk = t - hitT, look = ease(t, 8.15, 8.4) * (1 - ease(t, 8.7, 8.75));
        const B = rex(trs(home[0] + .15, home[1], home[2], 0, -PI / 2 + 1.15), bonk < 0 ? { t, y: -.03, neck: [-.15, .04 - look * .1], head: [-.2 * (1 - look), .10 - look * .4, 0], jaw: .08, open: 1, angry: -1, blink: t > 8.02 && t < 8.1 ? 1 : 0, look: [0, look * .2], hl: [-.02, -.14, .24], hr: [-.02, -.14, .24], tail: [0, -.05] } : { ...R.sad(t), y: -.06 - Math.exp(-bonk * 7) * .18, neck: [0, .20 + Math.exp(-bonk * 6) * .3], head: [0, .24, sin(t * 1.4) * .04], blink: bonk < .15 ? 1 : 0 }, { shades: null, chain: 1 });
        const top = at(B.head, [0, .52, .06]), yy = bonk < 0 ? top[1] + .22 + inQ(-bonk / .55) * 3.2 : top[1] + .22;
        if (t > 8.2) put("@" + L[n - 1], mul(trs(top[0], yy, top[2], 0, bonk < 0 ? t * 4 : .25, bonk > 0 ? .12 * sin(bonk * 14) * Math.exp(-bonk * 3) : 0, .46), box(0, 0, 0, 1, 1, 1.4)), S.col, MAT.gloss);
        crowd(i => ({ t, y: -.30, fl: [.1, .2, .4, -1], fr: [.1, .2, .4, -1], sad: 1, look: [sin(t * 3 + i) * .2, .1], hl: [.2, -.3, .1], hr: [.2, -.3, .1] }), .9);
        for (let i = 0; i < 24; i++) {
            const q = seg(t, 7.9, 9.4);
            puff([-1.4 + (hash(i) - .5) * 5, .2 + hash(i * 3) * .7 + q * .4, (hash(i * 5) - .5) * 3], .5 + q * .6, [.70, .62, .54], .28 * (1 - q), PUFF.smoke, i + t * .2, i);
        }
        return { cam: quake(fly(t, right([[7.9, [-1.0, 1.5, 6.4], [-.2, 1.25, 0], .44, .03], [8.75, [-.3, 1.6, 5.6], [.35, 1.6, 0], .42, 0], [10.3, [-.4, 1.4, 6.2], [.10, 1.35, 0], .44, 0]])), t, .05 * fade(t, hitT, .3)), world: COZY, focus: [5.6, .35] };
    },
    ink(e, t) {
        e.label("А… а…", .28, .22, t - 4.8, 5, { len: .7, tail: 1 });
        e.label("Фух", .28, .22, t - 5.56, 5, { len: .36, tail: 1 });
        e.title("АПЧХИ!", .5, .86, t - SNEEZE - .02, 13, { from: SNEEZE + .02, out: 7.7, rot: -.04, cols: ["#fff", "#c9f2ff", "#53b7e8"], side: "#123a5e" });
        e.title("БУДЬ ЗДОРОВ!", .5, .89, t - 8.95, 10, { from: 8.95, rot: -.02 });
    }
};
// Пушинка: тонкий стержень и волоски
function feather(p, t, k = 1) {
    const m = trs(p[0], p[1], p[2], sin(t * 2.3) * .4, t * .8, .9 + sin(t * 3) * .5, .30 * k);
    put("limb", mul(m, limb([-.5, 0, 0], [.55, .10, 0], .022)), C.white, MAT.cloth);
    for (let i = 0; i < 11; i++) for (const s of [1, -1]) {
        const u = i / 10, w = sin((u * .85 + .12) * PI) * .34;
        put("limb", mul(m, limb([-.35 + u * .85, u * .09, 0], [-.15 + u * .85, u * .09 + .02, s * w], .040, .012)), [.92, .94, 1], MAT.cloth);
    }
}
