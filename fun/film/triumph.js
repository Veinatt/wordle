/* Победные мультики: полиция, чемпион, неоновый занос, Рексзилла, нокаут */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, pane } from "./scene.js";
import { flank } from "./alley.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, HALL, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;

// Машина целиком; o: руль, вращение колёс, мигалка, тормоза
export function car(root, col, t, o = {}) {
    put("car", root, col, -1);
    pane("glass", root, [.6, .8, 1], [0, 0, 0, .10], MAT.gloss);
    for (const x of [1, -1]) for (const z of [1.30, -1.32]) put("wheel", mul(root, trs(x * .80, .34, z, 0, z > 0 ? o.steer || 0 : 0, 0, z > 0 ? 1 : 1.05)), [1, 1, 1]);
    if (o.plate) sign(mul(root, box(0, .42, -2.145, .86, .19, 1, 0, PI)), [0, 0, 512, 112]);
    if (o.siren) {
        put("box", mul(root, box(0, 1.17, .14, 1.05, .05, .20)), C.black, MAT.gloss);
        const f = down(t * 3) % 2;
        for (const s of [1, -1]) {
            const hot = (s > 0) === !!f, c = s > 0 ? [1, .04, .03] : [.04, .14, 1];
            put("lamp", mul(root, box(s * .27, 1.24, .14, .46, .12, .18)), c, hot ? MAT.glow : MAT.gloss, [hot ? 7 : 0, 0, 0, 0]);
            if (hot) puff(at(root, [s * .27, 1.26, .14]), 1.0, c, .55, PUFF.glow);
        }
    }
}
export const cap = (add, y = .40, z = -.02, k = .92, a = -.10) => add("copcap", trs(0, y, z, a, 0, 0, k));
const cop = (root, ch, p, o = {}) => {
    const T = tile(root, ch, p, { col: C.blue, k: .78, ...o });
    put("copcap", mul(T, trs(0, .70, .04, -.12, 0, .06, .78)));
    return T;
};
function chopper(root, t) {
    put("heli", root);
    for (let i = 0; i < 2; i++) put("slab", mul(root, box(0, .92, 0, 5.6, .02, .16, 0, t * 26 + i * PI / 2, 0)), [.05, .05, .06], MAT.gloss);
    pane("tube", mul(root, box(0, .91, 0, 2.8, .012, 2.8)), [.5, .55, .6], [0, 0, 0, .12], MAT.matte);
    put("slab", mul(root, box(.08, .80, -2.56, .02, .9, .08, t * 30, 0, 0)), [.05, .05, .06], MAT.gloss);
}

/* ================= Полиция слов ================= */
function street(t, o = {}) {
    floor("plane", box(0, 0, 0, 80, 1, 120), [1, 1, 1], MAT.road, [o.shift || 0, 5, .9, 1]);
    for (const s of [1, -1]) {
        put("slab", box(s * 7.6, .07, 0, 4.6, .16, 120), [.30, .30, .34], MAT.wall, [3, 0, 0, 0]);
        for (let i = 0; i < 15; i++) {
            const z = -52 + i * 7.2 + ((o.shift || 0) % 7.2), h = 8 + hash(i * 3 + s) * 11, n = Math.round((z - (o.shift || 0)) / 7.2);
            put("slab", box(s * (12.6 + hash(n * 5 + s) * 1.2), h / 2, z, 6.4, h, 6.7), [.17, .13, .20], MAT.city, [n + s * 7, .42, 1.6, 1]);
            if (i % 2) {
                rod([s * 5.9, 0, z], [s * 5.9, 4.4, z], .05, [.10, .10, .12], 0, MAT.metal);
                rod([s * 5.9, 4.4, z], [s * 4.9, 4.5, z], .04, [.10, .10, .12], 0, MAT.metal);
                put("lamp", box(s * 4.85, 4.46, z, .55, .08, .22), [1, .62, .28], MAT.glow, [6, 0, 0, 0]);
                beam([s * 4.85, 4.4, z], [s * 4.5, 0, z], .2, 1.7, [.20, .12, .05], 1.3);
            }
        }
    }
    [[6.35, 2.9, PI / 2, 0], [-6.35, 3.4, -PI / 2, 1]].forEach(([x, y, a, i]) => {
        for (let j = -2; j < 3; j++) {
            const z = j * 14.4 + 3 + ((o.shift || 0) % 14.4);
            sign(box(-x * 1.44, y, z, 3.4, .85, 1, 0, a, 0), [512, i * 128, 512, 128], 1.8);
        }
    });
}
export const arrest = {
    name: "Полиция слов", T: 9.6, cuts: [2.5, 4.7, 6.7],
    signs(g, k) {
        text(g, "33 БУКВЫ", 768, 64, 92, "#ff5fae", { fit: 480 });
        text(g, "СЛОВАРЬ", 768, 192, 92, "#4fe0ff", { fit: 480 });
        // Линейка для фото
        g.fillStyle = "#d9d6cc";
        g.fillRect(0, 256, 640, 640);
        g.fillStyle = "#3a3a42";
        for (let i = 0; i < 11; i++) {
            g.fillRect(0, 280 + i * 58, 640, i % 2 ? 2 : 5);
            if (i % 2 === 0) for (const x of [40, 600]) text(g, String(250 - i * 10), x, 262 + i * 58, 26, "#3a3a42", { weight: 700 });
        }
        // Табличка
        g.fillStyle = "#14141a";
        g.fillRect(0, 900, 640, 124);
        text(g, "РЕКС · СТАТЬЯ 1", 320, 928, 38, "#fff", { fit: 600, weight: 700 });
        text(g, "«" + k.word + "» с 1-й попытки", 320, 984, 56, "#ffd83d", { fit: 600 });
        g.save();
        g.translate(832, 560);
        g.rotate(-.22);
        g.strokeStyle = "#e0201c";
        g.lineWidth = 12;
        g.strokeRect(-176, -62, 352, 124);
        text(g, "ВИНОВЕН", 0, -14, 66, "#e0201c", { fit: 320 });
        text(g, "в гениальности", 0, 34, 34, "#e0201c", { fit: 320, weight: 700 });
        g.restore();
    },
    cues: [
        [.05, s => s.heli(4.6)], [.15, s => s.spy(1.3)], [1.35, s => s.gasp()], [1.5, s => s.siren(5)], [1.6, s => s.say("Стоять! Полиция слов!")], [2.5, s => s.chase(4)], [4.9, s => s.clink()], [5.55, s => s.clink()], [5.8, s => s.clatter()],
        [6.75, s => s.shutter()], [7.45, s => s.shutter()], [8.05, s => s.stamp()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, mirror: 0, sun: [-.35, .75, .6], sunC: [1.0, 1.1, 1.5], sh: [[0, 1.1, 0], 4.6], fog: [.05, .04, .10, .018] };
        const police = (p, r) => {
            const f = down(t * 3) % 2;
            light(p, f ? [r, .1, .1] : [.1, .3, r * 1.3], 7);
        };
        if (t < 4.7) {
            const run = t >= 2.5, shift = run ? -(t - 2.5) * 11 : 0;
            street(t, { shift });
            if (!run) {
                /* Крадётся с мешком, и тут прожектор */
                const caught = ease(t, 1.32, 1.5), x = lerp(-2.6, .1, smooth(seg(t, 0, 1.35)));
                const B = rex(trs(x, 0, .4, 0, lerp(1.25, .10, caught)), mix({ ...R.sneak(t * 7.5), t, open: .5, look: [sin(t * 5) * .2, 0] }, { t, y: -.05, neck: [0, -.05], head: [0, -.05, 0], jaw: .28, open: 1, angry: -1, blink: 0, hl: [.10, .12, .16], hr: [.10, .12, .16], tail: [0, .9], wag: 0 }, caught), { shades: 0, chain: 1 });
                const bag = mul(B.chest, trs(0, -.05 - .4 * caught, -.62, .1, .3, 0, 1.0));
                put("sack", bag);
                word3d(mul(bag, trs(0, .36, -.36, 0, PI, 0)), k.word, { size: .16, fit: .60, raw: 1, col: C.ink, deep: .5 });
                const h = [3.4 + sin(t * 1.3) * .3, 6.6 + sin(t * 2) * .15, -5.2], hr = trs(...h, .12, -.55, sin(t * 1.4) * .06, 1.05), sway = 1 - caught, aim = V.mix([sin(t * 3.1) * 3.4, 0, .8 + cos(t * 2.3) * 1.2], [x, .1, .4], ease(t, 1.1, 1.36));
                chopper(hr, t);
                const nose = at(hr, [0, -.72, .7]);
                beam(nose, aim, .12, 1.35, [.75, .80, .95], .7);
                light([aim[0], 3.6, aim[2] + 1.6], [4.2, 4.4, 5.0], 4.2);
                puff(nose, 1.6, [.8, .9, 1], .7, PUFF.glow);
                if (t > 1.45) {
                    L.forEach((ch, i) => {
                        const s = i % 2 ? 1 : -1, j = down(i / 2), a = outC(seg(t, 1.45 + i * .05, 2.0));
                        cop(trs(s * lerp(7, 2.5 + j * .95, a), 0, 1.6 - j * .4, 0, -s * .7), ch, a < 1 ? tileMoves.run(t * 16, i) : { t, hl: [.14, .05, .42], hr: [.14, .05, .42], angry: .8, look: [-s * .2, .1] }, { seed: i });
                    });
                    police([-4, 1.6, 3], 5);
                }
                return { cam: quake(fly(t, [[0, [-1.6, .8, 6.6], [-.9, 1.5, 0], .40, .04], [1.35, [-.4, .8, 6.0], [0, 1.6, 0], .40, 0], [1.6, [0, .75, 5.0], [0, 1.6, .2], .38, 0], [2.5, [.1, .7, 5.4], [0, 1.55, .2], .40, 0]]), t, .05 * fade(t, 1.36, .4)), world: W, focus: [5.4, .5] };
            }
            /* Погоня: бежим на камеру */
            const a = t * 15, B = rex(trs(sin(t * 3) * .5, 0, 0, 0, sin(t * 3 + 1) * .12), { ...R.run(a), t, jaw: .6, tongue: .8, open: 1, angry: -.9, look: [sin(t * 6) * .2, 0] }, { shades: 0, chain: 1 });
            const bag = mul(B.chest, trs(0, -.05 + abs(sin(a)) * .10, -.62, .1, .3, 0));
            put("sack", bag);
            for (let i = 0; i < 3; i++) {
                const x = [-2.7, 2.6, 0][i], z = [-5.2, -6.6, -10.5][i] + sin(t * 2.2 + i * 2) * .8, r = trs(x + sin(t * 2.6 + i) * .4, .02 + abs(sin(t * 13 + i)) * .03, z, 0, cos(t * 2.6 + i) * .10);
                car(r, i ? [.72, .74, .78] : [.05, .06, .09], t + i * .2, { siren: 1 });
                const T = mul(r, trs(-.36, .28, -.25));
                cop(T, L[i % L.length], { t, hl: [-.05, .02, .36], hr: [-.05, .02, .36], angry: 1 }, { k: .66, seed: i });
                for (const s of [1, -1]) puff(at(r, [s * .60, .54, 2.35]), .55, [1, .95, .8], .6, PUFF.glow);
            }
            for (let i = 0; i < min(4, L.length); i++) cop(trs([-1.5, 1.55, -3.6, 3.7][i] + sin(t * 4 + i) * .2, 0, [-2.4, -2.9, -3.4, -3.0][i], 0, 0), L[(i + 3) % L.length], { ...tileMoves.panic(t, i), fear: 0, angry: 1, look: [0, .05] }, { seed: i + 3 });
            chopper(trs(sin(t) * 1.4, 7.2, -12, .25, sin(t) * .2, 0, 1.1), t);
            beam([sin(t) * 1.4, 6.5, -11], [sin(t * 3) * .5, 0, 0], .12, 1.4, [.45, .5, .6], .8);
            light([0, 2.6, 2.6], [3.4, 3.4, 3.6], 5);
            police([0, 2, -3.4], 7);
            return { cam: quake(fly(t, [[2.5, [1.8, .5, 5.0], [0, 1.45, -1], .46, .08], [4.7, [-1.5, .65, 4.6], [0, 1.4, -1], .46, -.08]]), t, .03), world: W, focus: [4.8, .4], post: { ca: 1.4 } };
        }
        if (t < 6.7) {
            /* Наручники не держатся на лапках */
            street(t);
            const slip = t < 5.35 ? seg(t, 5.02, 5.25) : 0, again = seg(t, 5.72, 5.95), look = ease(t, 5.98, 6.1);
            const B = rex(trs(0, 0, 0, 0, .10), { t, y: -.05, neck: [0, .10 * (1 - look)], head: [0, lerp(.30, .06, look), look * .12], open: .7, angry: -.2, look: [0, look ? 0 : -.3], jaw: .04 + look * .12, hl: [-.06, -.08, .27], hr: [-.06, -.08, .27], palm: [0, 1, 0] }, { shades: 0, chain: 1 });
            const wrist = at(B.chest, [0, -.10, .50]), drop = q => toss([wrist[0], wrist[1], wrist[2] + .02], [.2, 0, .3], q * .9, { floor: .06, e: .4 });
            const pair = (p, open) => {
                for (const s of [1, -1]) put("hoop", trs(p[0] + s * .165, p[1], p[2], PI / 2 - .5, 0, s * .1, .082), C.steel, MAT.metal);
                rod([p[0] - .085, p[1], p[2]], [p[0] + .085, p[1], p[2]], .016, C.steel, 0, MAT.metal);
            };
            const p1 = t < 5.02 ? V.mix([1.0, 1.0, 1.7], wrist, ease(t, 4.75, 4.98)) : drop(t - 5.10);
            pair(p1);
            if (t > 5.3) pair(t < 5.72 ? V.mix([-1.0, 1.0, 1.7], wrist, ease(t, 5.4, 5.62)) : drop(t - 5.74).map((v, i) => i === 0 ? v - .5 : v));
            for (const s of [1, -1]) {
                const q = s > 0 ? 0 : 1, g = s > 0 ? seg(t, 4.75, 4.98) * (1 - seg(t, 5.0, 5.2)) : seg(t, 5.4, 5.62) * (1 - seg(t, 5.66, 5.9));
                cop(trs(s * 1.35, 0, .95, 0, -s * .75), L[q % L.length], { t, hl: s > 0 ? [.1, -.3, .1] : [.10, lerp(-.2, .30, g), .42], hr: s > 0 ? [.10, lerp(-.2, .30, g), .42] : [.1, -.3, .1], look: [-s * .15, .1], sad: look * .8, angry: 1 - look }, { k: .86, seed: q });
            }
            light([0, 3, 2.6], [3.0, 3.0, 3.3], 5.5);
            police([-3.4, 1.5, 1.4], 4.5);
            return { cam: fly(t, [[4.7, [.35, 1.30, 3.2], [0, 1.28, .2], .36, .02], [5.9, [-.25, 1.30, 3.3], [0, 1.28, .2], .36, 0], [6.15, [0, 1.75, 3.7], [0, 1.72, .2], .33, 0]]), world: W, focus: [2.5, .7] };
        }
        /* Фото анфас и в профиль */
        put("plane", box(0, 0, 0, 20, 1, 20), [.34, .33, .36], MAT.ceramic, [1.4, 0, 0, 0]);
        sign(box(0, 1.75, -1.15, 5.6, 4.6, 1), [0, 256, 640, 640]);
        put("hull", box(0, 3, -1.25, 20, 8, .1), [.45, .47, .50], MAT.wall);
        const prof = t > 7.4, sm = seg(t, 7.0, 7.3), snap = prof ? 7.47 : 6.78;
        const B = rex(trs(0, 0, -.05, 0, prof ? PI / 2 : 0), { t, y: -.03, head: [0, .04, 0], jaw: prof ? .06 : .05 + sm * .08, open: .5, blink: t > 6.8 && t < 6.92 || t > 7.5 && t < 7.62 ? 1 : 0, tail: [prof ? 0 : .6, .1], hl: [-.02, -.12, .26], hr: [-.02, -.12, .26] }, { shades: prof ? 1 : 0, chain: 1 });
        // Табличку держат плитки: у Рекса лапки коротки
        const pl = trs(0, 1.02, .95, -.12);
        put("slab", mul(pl, box(0, 0, 0, 1.72, .40, .04)), [.05, .05, .06], MAT.gloss);
        sign(mul(pl, box(0, 0, .025, 1.68, .36, 1)), [0, 900, 640, 124]);
        for (const s of [1, -1]) cop(trs(s * 1.30, 0, .72, 0, -s * .5), L[s > 0 ? 1 : 0], { t, hl: s > 0 ? [.1, -.3, .1] : [.14, .52, .30], hr: s > 0 ? [.14, .52, .30] : [.1, -.3, .1], look: [-s * .2, .1], angry: .6 }, { k: .84, seed: s + 3 });
        const st = seg(t, 8.05, 8.13);
        if (st) sign(mul(trs(-1.30 * K.view.w, 2.30 + (1 - K.view.w) * 1.6, .6, 0, .05, 0), box(0, 0, (1 - st) * 1.2, 1.7 * (2 - st), 1.4 * (2 - st), 1)), [640, 400, 384, 320]);
        const flash = fade(t, snap, .30);
        light([0, 2.4, 3.6], [3 + flash * 16, 3 + flash * 16, 3 + flash * 17], 7);
        return { cam: quake(fly(t, [[6.7, [0, 1.75, 5.2], [0, 1.65, 0], .34, 0], [9.6, [0, 1.72, 4.7], [0, 1.66, 0], .34, 0]]), t, .05 * fade(t, 8.12, .4)), world: { ...W, sun: [-.3, .55, .8], sunC: [1.7, 1.65, 1.6], up: [.34, .34, .38], dn: [.2, .18, .17], rimA: [.3, .1, .1], rimB: [.1, .2, .4], fog: [0, 0, 0, 0], sh: [[0, 1.3, 0], 3.2] }, focus: [4.6, .3], post: { flash: flash * .35, sat: 1 } };
    },
    ink(e, t) {
        e.label("СТОЯТЬ! ПОЛИЦИЯ СЛОВ!", .5, .88, t - 1.55, 4.4, { len: .85, bg: "#ffe14d" });
        e.title("СЛИШКОМ УМНЫЙ!", .5, .90, t - 8.25, 8.5, { from: 8.25, rot: -.02 });
    }
};

/* ================= Чемпион ================= */
export function stadium(t, o = {}) {
    put("plane", box(0, 0, 0, 70, 1, 70), [.13, .26, .075], MAT.grass, [1.1, 0, 0, 0]);
    // Чаша трибун
    for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU, c = cos(a), s = sin(a);
        for (let r = 0; r < 2; r++) {
            const R = 25 + r * 8, y = 1.6 + r * 6.2;
            put("card", mul(trs(s * R, y + 2.7, c * R * .82, 0, a + PI), box(0, 0, 0, 9.6 + r * 2.8, 6.2, 1, -.62)), [1, 1, 1], MAT.crowd, [22 + r * 5, 9, 1, 1]);
            put("lamp", mul(trs(s * (R - 2.6), y - .55, c * (R - 2.6) * .82, 0, a + PI), box(0, 0, 0, 9 + r * 2.6, .9, .12)), (i + r) % 2 ? [.9, .10, .22] : [.10, .30, .95], MAT.glow, [.8, 0, 0, 0]);
        }
    }
    for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4, p = [sin(a) * 34, 19, cos(a) * 29];
        rod([p[0], 0, p[2]], p, .3, [.2, .2, .24], 0, MAT.metal);
        for (let j = 0; j < 8; j++) put("ball", trs(p[0] + (j % 4 - 1.5) * 1.2 * cos(a), p[1] + down(j / 4) * 1.2, p[2] - (j % 4 - 1.5) * 1.2 * sin(a), 0, 0, 0, .5), [1, .96, .88], MAT.glow, [9, 0, 0, 0]);
        beam(p, [sin(a) * 6, 0, cos(a) * 5], .8, 6, [.10, .11, .13], .7);
    }
}
export const champion = {
    name: "Чемпион", T: 9.8, cuts: [2.6, 4.9, 7.2],
    signs(g, k) {
        ["1", "2", "3"].forEach((n, i) => text(g, n, 128 + i * 256, 128, 210, "#ffe9a8", { line: "#5b1016", width: 18 }));
        text(g, k.rival || "СОСЕД", 512, 320, 80, "#fff", { fit: 960 });
    },
    cues: [
        [.05, s => { s.cheer(3); s.epic(2.6); }], [2.7, s => s.grunt()], [3.3, s => s.grunt()], [4.05, s => s.whoosh()], [4.35, s => s.clunk()], [4.9, s => s.fanfare()], [5.0, s => s.cheer(3)], [5.3, s => s.firework()], [6.0, s => s.firework()], [6.6, s => s.firework()],
        [7.2, s => s.epic(2.4)], [7.4, s => s.firework()], [8.1, s => s.firework()], [8.7, s => s.firework()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, sun: [-.4, .65, .70], sunC: [2.3, 2.15, 1.95], up: [.24, .26, .38], dn: [.12, .14, .10], rimA: [.5, .4, .3], rimB: [.3, .5, .9], fog: [.05, .06, .14, .010], sh: [[0, 1.8, 0], 5] };
        stadium(t);
        for (let i = 0; i < 9; i++) {
            const s = [1.0, 5.2, 5.9, 6.5, 7.3, 7.75, 8.2, 8.65, 9.1][i];
            firework(t - s, [(hash(i) - .5) * 26, 13 + hash(i * 3) * 7, -14 - hash(i * 5) * 5], 5 + hash(i * 7) * 2, [[1, .35, .12], [.2, .6, 1], [1, .8, .25], [.9, .2, .7], [.3, 1, .5]][i % 5], i * 9);
        }
        const podium = () => {
            const red = [.45, .05, .07];
            [[0, 1.0, 0, 1.9], [-2.0, .62, 1, 1.9], [2.0, .38, 2, 1.9]].forEach(([x, h, n, w]) => {
                put("box", box(x, h / 2, 0, w, h, 1.9), red, MAT.gloss);
                put("box", box(x, h, 0, w + .06, .06, 1.96), C.gold, MAT.metal);
                sign(box(x, h / 2, .96, .72, .72, 1), [n * 256, 0, 256, 256]);
            });
        };
        if (t < 7.2) {
            podium();
            const helm = t > 4.35, drop = seg(t, 4.9, 5.1);
            if (t < 4.9) {
                // Кубок не поднять такими лапками. Зато есть зубы
                const tryIt = seg(t, 2.6, 2.9) * (1 - seg(t, 3.7, 3.85)), bite = seg(t, 3.75, 3.95), lift = smooth(seg(t, 3.95, 4.2)), fall = seg(t, 4.2, 4.36), w = sin(t * 36) * .02;
                const p = mix(mix(R.joy(t), { t, y: -.24, lean: .42, bend: .22, neck: [0, .10], head: [0, .25, 0], hl: [-.04, -.20 + w, .26], hr: [-.04, -.20 - w, .26], jaw: .2, angry: 1, open: .5, look: [0, -.2], tail: [0, .5] }, seg(t, 2.6, 2.85)), { t, y: -.08 - .2 * (1 - lift), lean: lerp(.60, -.12, lift), bend: .2 * (1 - lift), neck: [0, lerp(.25, -.35, lift)], head: [0, lerp(.45, -.55, lift) + .5 * fall, 0], jaw: .30 * (1 - fall), tail: [0, .5], hl: [.1, 0, .2], hr: [.1, 0, .2] }, bite);
                const B = rex(trs(0, 1.03, -.15), p, { shades: helm ? null : 0, chain: 1 });
                const home = trs(0, 1.03, .62), mouth = mul(B.jaw, trs(0, .16, .72, -1.0 + lift * 1.0, 0, 0)), crown = mul(B.head, trs(0, 1.76, .10, PI + .06, 0, 0, 1.22));
                const cup = !bite ? mul(home, trs(0, 0, 0, 0, 0, w * 1.5 * tryIt)) : fall < .01 ? mul(trs(...V.mix([0, 1.03, .62], at(mouth, [0, -.9, 0]), lift)), trs(0, 0, 0, -lift * .4)) : mul(trs(...V.mix([0, 4.1, .9], at(crown, [0, 0, 0]), inQ(fall))), trs(0, 0, 0, lerp(.6, PI + .12, fall), 0, 0, lerp(1, 1.22, fall)));
                put("cup", helm ? crown : cup);
                if (helm) for (let i = 0; i < 5; i++) {
                    const a = t * 5 + i / 5 * TAU, q = at(B.head, [cos(a) * .8, 1.5, .2 + sin(a) * .8]);
                    puff(q, .10, [3, 2.4, .8], .9 * (1 - seg(t, 4.7, 4.9)), PUFF.glow, 0, 0, 1);
                }
            } else {
                /* Качают! */
                const u = t - 4.9, f = u * 1.05, ph = f % 1, h = ph * (1 - ph) * 4 * 1.9, land = ph < .1 ? 1 - ph / .1 : ph > .92 ? (ph - .92) / .08 : 0;
                const B = rex(mul(trs(0, 1.95 + h, 2.6, 0, 0, sin(t * 2.3) * .25), mul(trs(0, 0, 0, -1.35, 0, 0), trs(0, -1.05, 0))), { ...R.tumble(t * .8), jaw: 1, blink: 0 }, { chain: 1 });
                put("cup", mul(B.head, trs(0, 1.76, .10, PI + .06, 0, 0, 1.22)));
                L.forEach((ch, i) => {
                    const n = L.length, a = (i + .5) / n * PI * 1.0 - PI / 2, x = sin(a) * 1.9, z = 2.55 + cos(a) * 1.5 * (i % 2 ? .75 : 1);
                    tile(trs(x, 0, z, 0, -x * .10), ch, { t, y: .10 * land, squash: .12 * land, hl: [.10, .80 - .15 * land, -.05], hr: [.10, .80 - .15 * land, -.05], look: [0, .3], palm: [0, 1, 0] }, { k: .80, seed: i });
                });
            }
            man(trs(-2.0, .65, 0, 0, .25, 0, 1.12), t < 4.3 ? { ...manMoves.stand(t), sad: 1, head: [.35, .15, 0], look: [.1, .1], hl: [.02, -.36, .1], hr: [.02, -.36, .1] } : { ...manMoves.stand(t), sad: 1, mouth: .7, head: [.45, -.15, 0], look: [0, .15], fear: 1 }, {});
            put("tube", mul(trs(-2.0 + .12, 1.30, .30, .25, .25, 0), box(0, 0, 0, .13, .03, .13, PI / 2)), [.75, .77, .82], MAT.metal, [0, 0, .15, 0]);
            tile(trs(2.0, .41, 0, 0, -.25), "Ы", tileMoves.cheer(t, 2), { k: .8, col: C.near });
            confetti(t, { n: 110, w: 12, d: 8, h: 7, spread: 4 });
        }
        if (t < 2.6) return { cam: fly(t, [[0, [-9, 9, 21], [0, 3.6, -4], .52, .10], [2.6, [.6, .9, 6.6], [0, 2.1, 0], .42, 0]]), world: W, focus: [8, .25] };
        if (t < 4.9) return { cam: quake(fly(t, [[2.6, [1.7, 1.7, 4.6], [0, 2.0, .2], .38, .04], [3.8, [1.0, 1.6, 4.4], [0, 2.1, .2], .38, 0], [4.9, [-.5, 2.1, 4.9], [0, 2.75, 0], .42, -.03]]), t, .06 * fade(t, 4.36, .4)), world: W, focus: [4.6, .6] };
        if (t < 7.2) return { cam: fly(t, [[4.9, [-3.0, .7, 9.0], [0, 2.7, 1.6], .46, -.06], [7.2, [2.6, .9, 9.6], [0, 3.0, 1.6], .46, .06]]), world: { ...W, sh: [[0, 1.8, 2.4], 4.6] }, focus: [7, .3] };
        /* Слово золотом во всё поле */
        const u = t - 7.2;
        word3d(trs(0, 4.3, -.6), k.word, { size: 2.7, fit: 9.6, col: C.gold, mat: MAT.metal, ex: [.05, 0, .04, 0], each: i => {
            const q = outC(seg(u, .1 + i * .09, .6 + i * .09));
            return { y: lerp(-5.5, 1.6, q) + abs(sin(t * 4 + i * .7)) * .22 * seg(u, 1.1, 1.5), ry: (1 - q) * 3 };
        } });
        const B = rex(trs(0, 0, 3.2, 0, sin(t * 1.4) * .2), R.dance(t * 1.2), { chain: 1 });
        put("cup", mul(B.head, trs(0, 1.76, .10, PI + .06, 0, 0, 1.22)));
        flank(k.word, t * 1.2, { z: 3.7, gap: 1.8, step: 1.0, move: tileMoves.dance, k: .74 });
        confetti(t, { n: 130, w: 14, d: 8, h: 8, at: [0, 0, 2], spread: 4 });
        return { cam: fly(t, [[7.2, [0, .7, 10.6], [0, 2.7, 0], .46, .05], [9.8, [0, 1.5, 11.8], [0, 3.0, 0], .46, 0]]), world: { ...W, sh: [[0, 2, 1.4], 7] }, focus: [11, .2] };
    },
    ink(e, t) {
        e.title("ЧЕМПИОН!", .5, .89, t - 7.7, 11.5, { from: 7.7, rot: -.02 });
    }
};

/* ================= Неоновый занос ================= */
const PINK = [1, .05, .42], CY = [.03, .72, 1];
function retro(t, shift, o = {}) {
    floor("plane", box(0, 0, -60, 240, 1, 260), [.55, .30, .85], MAT.road, [-shift, 5.2, .95, 1]);
    for (const s of [1, -1]) rod([s * 5.4, .03, 30], [s * 5.4, .03, -170], .045, s > 0 ? PINK : CY, 3.2);
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) rod([s * (8 + i * 4.5), .02, 30], [s * (8 + i * 4.5), .02, -170], .022, [.55, .06, .8], 2);
    for (let i = 0; i < 26; i++) {
        const z = 24 - i * 6 + (shift % 6);
        for (const s of [1, -1]) rod([s * 5.4, .02, z], [s * 48, .02, z], .022, [.55, .06, .8], 2);
    }
    put("ridge", trs(-34, 0, -96, 0, .3, 0, 2.2));
    put("ridge", trs(38, 0, -100, 0, -.3, 0, 2.5));
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
        const z = 14 - i * 9 + (shift % 9);
        put("palm", trs(s * 7.2, 0, z, 0, i * 2 + s, 0, 1.25));
    }
}
const RETRO = { ...NIGHT, mirror: 0, sun: [0, .16, -1], sunC: [1.6, .7, .9], up: [.34, .16, .52], dn: [.22, .05, .24], rimA: [1.2, .08, .75], rimB: [.05, .75, 1.3], fog: [.20, .03, .24, .010], sky: { top: lin(0x0b0626), mid: lin(0x3b0f5c), low: lin(0xd22f86), land: lin(0x14051f), sun: [1.7, .62, .28], stars: .9, disk: .20, bands: 1 }, sh: [[0, .8, 0], 4.4], far: 330, expo: 1.0 };
export function racer(root, t, k, o = {}) {
    car(root, o.col || [.62, .02, .06], t, { steer: o.steer });
    const B = rex(mul(root, trs(-.05, -.42, -.42, 0, 0, 0, .92)), { t, fly: 1, fl: [-.10, .75, .35, 0], fr: [-.10, .75, .35, 0], neck: [(o.steer || 0) * .8, -.05], head: [(o.steer || 0) * .6, .02, -(o.steer || 0) * .4], jaw: o.jaw ?? .15, tongue: o.tongue || 0, hl: [-.02, -.02, .26], hr: [-.02, -.02, .26] }, { shades: o.shades ?? 1, chain: 1, noTail: 1 });
    put("hoop", mul(root, trs(-.05, .92, .10, 1.1, 0, (o.steer || 0) * 2, .20)), C.black, MAT.leather);
    // Буквы сидят сзади и визжат
    k.chars.forEach((ch, i) => {
        const n = k.chars.length, x = (i - (n - 1) / 2) * (1.5 / Math.max(3, n - 1)), T = mul(root, trs(x, .66 + (i % 2) * .16, -1.52 - (i % 2) * .22));
        tile(T, ch, { ...tileMoves.panic(t, i), y: abs(sin(t * 9 + i)) * .08, fl: [0, .1, 0, 0], fr: [0, .1, 0, 0] }, { k: .44, seed: i, back: 1 });
    });
    for (const s of [1, -1]) puff(at(root, [s * .60, .54, 2.4]), .5, [1, .9, .75], .6, PUFF.glow);
    return B;
}
export const neon80 = {
    name: "Неоновый занос", T: 9.4, cuts: [2.2, 4.6, 6.6],
    cues: [
        [.05, s => s.synth(9)], [.2, s => s.engine(.9)], [1.05, s => s.click()], [1.3, s => s.engine(.9)], [2.2, s => s.engineRun(2.4)], [4.6, s => s.skid(1.9)], [6.6, s => s.engineRun(1)], [7.05, s => s.whoosh()], [7.5, s => { s.crash(); s.boom(.8); }]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 2.2) {
            retro(t, 0);
            const rev = fade(t, .25, .8) + fade(t, 1.35, .9), root = trs(0, sin(t * 70) * .006, 0, -.02 * rev, 0, 0);
            racer(root, t, k, { shades: ease(t, .85, 1.1), jaw: .12 + .1 * seg(t, 1.2, 1.4) });
            for (const s of [1, -1]) plume(t, [s * .5, .3, -2.2], { n: 10, life: .8, v: [0, .5, -1.6], size: .22, spread: .3, c: [.5, .35, .6], a: .5 });
            light([0, 2.2, 3.4], [2.4, .9, 1.9], 6);
            return { cam: quake(fly(t, [[0, [1.9, .55, 4.6], [0, .95, 0], .36, .06], [1.0, [.8, 1.5, 2.9], [0, 1.55, -.3], .30, 0], [2.2, [-.6, 1.4, 3.4], [0, 1.45, -.3], .34, -.04]]), t, .012 * rev), world: { ...RETRO, sun: [.05, .30, -.95] }, focus: [3.2, .6], post: { bloom: .24 } };
        }
        if (t < 4.6) {
            /* Ворота с буквами слова загораются одна за другой */
            const s = (t - 2.2) * 27, x = sin(t * 2.6) * 1.1, root = trs(x, .02, 0, 0, PI + cos(t * 2.6) * .10, cos(t * 2.6) * .03);
            retro(t, s);
            racer(root, t, k, { steer: cos(t * 2.6) * .25, jaw: .7, tongue: .8 });
            for (let i = 0; i < n; i++) {
                const z = -12 - i * (58 / n) + s, lit = z > .5;
                if (z > 14) continue;
                const c = lit ? [1, .75, .25] : i % 2 ? CY : PINK;
                for (const q of [1, -1]) {
                    rod([q * 4.6, 0, z], [q * 4.6, 5.2, z], .07, c, lit ? 6 : 3.4);
                    rod([q * 4.6, 5.2, z], [q * 1.0, 6.6, z], .07, c, lit ? 6 : 3.4);
                }
                put("@" + L[i], trs(0, 5.6, z, 0, 0, 0, 1.9), c, MAT.glow, [lit ? 5 : 2.6, 0, 0, 0]);
            }
            for (const q of [1, -1]) for (let i = 0; i < 6; i++) puff(at(root, [q * .62, .62, -2.1 - i * .7]), .5 - i * .05, [1, .05, .08], .5 - i * .07, PUFF.glow);
            return { cam: quake(fly(t, [[2.2, [2.4, .75, 6.0], [x * .5, 1.7, -4], .50, .08], [4.6, [-1.8, 1.4, 6.6], [x * .5, 2.0, -4], .54, -.06]]), t, .02), world: { ...RETRO, sh: [[0, .8, 0], 5] }, focus: [6.2, .3], post: { zoom: .10, ca: 1.8, bloom: .24 } };
        }
        if (t < 6.6) {
            /* Занос вокруг камеры */
            retro(t, 60);
            const u = seg(t, 4.6, 6.6), a = lerp(-2.0, 2.6, u * .6 + smooth(u) * .4), r = 5.2, p = [sin(a) * r, 0, -cos(a) * r - 1], root = trs(p[0], .02, p[2], 0, -a + .80, -.05);
            racer(root, t, k, { steer: -.5, jaw: 1, tongue: 1 });
            for (let i = 0; i < 44; i++) {
                const q = i / 44 * 1.0, ta = t - q, uu = seg(ta, 4.6, 6.6);
                if (ta < 4.6) continue;
                const b = lerp(-2.0, 2.6, uu * .6 + smooth(uu) * .4), h = hash(i);
                puff([sin(b) * (r - .5 + h) , .25 + q * .9, -cos(b) * (r - .5 + h) - 1], .45 + q * 1.1, i % 2 ? [.85, .35, .75] : [.45, .55, .9], .55 * (1 - q), PUFF.smoke, h * 6, h * 9);
            }
            const w = at(root, [-.8, .1, -1.4]);
            sparks((t * 3) % 1 * .5, w, 2.4, { n: 18, seed: down(t * 3) * 11, g: 6, size: .06 });
            light([0, 2, -1], [2.2, .8, 2.0], 8);
            return { cam: quake(cam([0, 1.0, -.6], [sin(a - .10) * 5, .95, -cos(a - .10) * 5 - 1], .52, .10), t, .02), world: { ...RETRO, sh: [[p[0], .8, p[2]], 4] }, focus: [5, .4], post: { ca: 1.6, bloom: .24 } };
        }
        /* Прыжок сквозь неоновое слово */
        const u = t - 6.6, slow = u < .9 ? u : .9 + (u - .9) * .42, fl = clamp((slow - .42) / 1.5), z = lerp(-26, 6, clamp(slow / 1.92)), y = fl > 0 && fl < 1 ? sin(fl * PI) * 3.0 : 0, hit = 7.62;
        retro(t, 80);
        put("slab", mul(trs(0, .55, -19.6, .33), box(0, 0, 0, 4.4, .14, 4.6)), [.06, .05, .10], MAT.gloss);
        for (const q of [1, -1]) rod([q * 2.2, -.1, -21.8], [q * 2.2, 1.35, -17.4], .06, CY, 4);
        racer(trs(0, y + .02, z, -(fl > 0 && fl < 1 ? cos(fl * PI) * .35 : 0), 0, 0), t, k, { jaw: .9, tongue: 1 });
        const broken = t - hit;
        word3d(trs(0, 3.5, -4.2), k.word, { size: 2.2, fit: 8.6, col: [1, .22, .55], mat: MAT.glow, ex: [1.6, 0, 0, 0], each: i => {
            if (broken < 0) return { ex: [1.5 + sin(t * 40 + i) * .15, 0, 0, 0] };
            const c = (i - (n - 1) / 2), v = [c * 1.4, 2 + hash(i) * 2, 4 + hash(i * 3) * 3], p = toss([0, 0, 0], v, broken * .5, { floor: -3, e: .3 });
            return { x: p[0], y: p[1], z: p[2], rx: broken * .7 * (hash(i * 5) - .5), ry: broken * .8 * (hash(i * 7) - .5), rz: broken * 1.1 * (hash(i * 9) - .5), ex: [1.6, 0, 0, 0], col: i % 2 ? [.1, .7, 1] : [1, .22, .55] };
        } });
        if (broken > 0) for (let i = 0; i < 3; i++) sparks(broken * .6, [(i - 1) * 2.4, 3.4, -4], 5, { n: 30, seed: i * 40, g: 2, size: .09, c: i % 2 ? [.6, 3, 5] : [5, .8, 3] });
        light([0, 3, -2], [3.4, .8, 2.6], 9);
        return { cam: quake(fly(t, [[6.6, [2.7, .55, 2.6], [0, 1.9, -14], .30, .08], [7.62, [2.2, .7, 2.8], [0, 3.2, -4.6], .50, .04], [9.4, [1.9, .8, 7.4], [0, 2.7, .5], .50, -.04]]), t, .08 * fade(t, hit, .6)), world: { ...RETRO, sh: [[0, 2, z], 5] }, focus: [7, .15], post: { bloom: .20, ca: 1.6, flash: .15 * fade(t, hit, .15) } };
    },
    ink(e, t) {
        e.title("ДРИФТ!", .5, .88, t - 4.9, 11, { from: 4.9, out: 6.45, rot: -.05, cols: ["#fff", "#7ff0ff", "#ff4fb0"], side: "#3b0f5c" });
        e.title("НЕОН, ДЕТКА!", .5, .89, t - 8.0, 10, { from: 8.0, rot: -.03, cols: ["#fff", "#7ff0ff", "#ff4fb0"], side: "#3b0f5c" });
    }
};

/* ================= Рексзилла ================= */
const FIRE = { ...DUSK, sunC: [2.3, 1.15, .62], up: [.22, .19, .36], dn: [.16, .09, .10], fog: [.42, .20, .20, .030], sh: [[0, 1, 0], 4.2], expo: .92 };
const BLUE = [.12, .62, 1];
function town(t, o = {}) {
    put("plane", box(0, 0, -6, 60, 1, 60), [1, 1, 1], MAT.road, [0, .9, .2, 0]);
    for (let i = 0; i < 34; i++) put("slab", box(0, .004, 6 - i * .55, .025, .006, .26), [.75, .62, .30], MAT.matte);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) for (const s of [1, -1]) {
        const id = r * 40 + i + (s > 0 ? 500 : 0), x = s * (1.72 + r * 1.34), z = 5.4 - i * 1.12;
        let h = .7 + hash(id) * 1.1 + r * .55 + (hash(id * 3) > .82 ? 1.3 : 0);
        if (o.skip && o.skip(x, z)) continue;
        if (o.low) h *= o.low(x, z);
        const sink = o.sink ? o.sink(x, z) : 0;
        put("slab", box(x, h / 2 - sink * h, z, .98, h, .84, sink * .25, 0, s * sink * .3), [.17, .13, .17], MAT.city, [id % 13, .45, 1.5, 6.5]);
        if (hash(id * 7) > .6 && !sink) {
            put("tube", box(x + .2, h, z, .012, .34, .012), [.2, .2, .22], MAT.gloss);
            put("ball", trs(x + .2, h + .35, z, 0, 0, 0, .022), [1, .05, .03], MAT.glow, [(t * 1.2 + id * .37) % 1 < .5 ? 6 : .6, 0, 0, 0]);
        }
    }
    for (let i = 0; i < 7; i++) {
        const p = [[-4.6, .7, -4], [3.6, 1.1, -6.5], [-2.9, .8, -9], [5.6, .6, -2], [2.9, .5, -11], [-6, .9, -10], [6.5, 1, -9]][i];
        if (i < (o.fires ?? 3)) {
            plume(t, p, { n: 12, life: 2.4, v: [.35, 1.5, 0], size: .34, spread: .4, c: [.10, .08, .09], a: .8, heat: 1.0, cool: 3.2, seed: i * 9 });
            puff(p, 1.1, [1, .4, .1], .35, PUFF.glow);
        }
    }
}
function fanTile(root, ch, t, s) {      // горожанин: плитка с поднятыми лапками
    const a = t * 18 + s * 2, m = mul(root, trs(0, .5 + abs(sin(a)) * .12, 0, .16, 0, sin(a) * .14, .8)), add = (n, q, c, mat, x) => put(n, mul(m, q), c, mat, x);
    add("tile", trs(0, 0, 0), [C.ok, C.near, C.blue, C.pink][down(hash(s * 7) * 4)]);
    add("@" + ch, box(0, -.02, .41, .52, .52, .55), C.white);
    for (const q of [1, -1]) {
        add("ball", trs(q * .185, .555, .20, 0, 0, 0, .18), [.06, .06, .08], MAT.eye, [0, .10, .34, 0]);
        add("limb", limb([q * .48, .05, 0], [q * .70 + sin(a * 1.3 + q) * .1, .80, .06], .05), C.ink, MAT.cloth);
        add("ball", trs(q * .72 + sin(a * 1.3 + q) * .1, .86, .06, 0, 0, 0, .10), C.white, MAT.matte);
        add("limb", limb([q * .2, -.48, 0], [q * .2, -.86 + max(0, sin(a + q * PI / 2)) * .2, cos(a + q * PI / 2) * .3], .05), C.ink, MAT.cloth);
    }
}
export const kaiju = {
    name: "Рексзилла", T: 9.8, cuts: [2.5, 4.6, 7.0],
    cues: [
        [.05, s => s.screamCrowd(2.4)], [.45, s => s.stomp()], [1.05, s => s.stomp()], [1.6, s => s.roar(1.2)], [2.5, s => s.heli(2)], [3.05, s => s.chomp()], [3.12, s => s.boom(.8)], [3.95, s => { s.whoosh(); s.crumble(1.4); }],
        ...Array.from({ length: 6 }, (_, i) => [4.7 + i * .2, s => s.charge(i)]), [6.0, s => s.laser(3.0)], [7.1, s => s.boom(1)], [8.75, s => s.epic(1)]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...FIRE };
        if (t < 2.5) {
            // Толпа бежит, сзади опускается лапа
            town(t);
            const s1 = seg(t, .2, .46), s2 = seg(t, .82, 1.06), z = -3.4, st = max(fade(t, .46, .5), fade(t, 1.06, .5), 0);
            const f1 = (1 - s1 * s1) * .75, f2 = s2 < 1 ? sin(clamp((t - .6) / .46) * PI) * .55 : 0, roar = seg(t, 1.5, 1.7);
            const B = rex(trs(0, 0, z + s2 * .7), mix({ ...R.stand(t), fl: [0, f1, .35, -.3 * f1], fr: [0, f2, lerp(-.3, .35, s2), 0], lean: .16, jaw: .25, look: [0, -.2] }, { ...R.roar(t), lean: .10, neck: [0, .02], head: [sin(t * 3) * .1, -.08, .05] }, roar), { shades: 1, chain: 1 });
            if (roar) puff(at(B.jaw, [0, .1, .9]), 1.0 + (t - 1.5), [1, .8, .6], .10 * roar, PUFF.glow);
            for (const [q, x, zz] of [[t - .46, .27, z + .4], [t - 1.06, -.27, z + 1.1]]) if (q > 0) for (let i = 0; i < 18; i++) {
                const a = i * 2.4, d = .3 + outC(q * 1.3) * 1.3;
                puff([x + cos(a) * d, .07 + q * .22, zz + sin(a) * d * .7], .16 + q * .34, [.62, .50, .44], .6 * max(0, 1 - q / 1.3), PUFF.smoke, a, i);
            }
            for (let i = 0; i < 26; i++) {
                const zz = -2.2 + hash(i * 3) * 2.6 + t * (1.15 + hash(i * 5) * .5), x = (hash(i) - .5) * 1.9 + sin(t * 3 + i) * .06;
                fanTile(trs(x, st * .12 * abs(sin(i * 3)), zz, 0, sin(t * 4 + i) * .3, 0, .17), L[i % L.length], t, i);
            }
            for (let i = 0; i < 4; i++) car(trs([-.72, .70, -.68, .74][i], st * .10, [.9, .1, -1.0, -1.9][i], 0, [.2, -.3, 2.9, 3.4][i], 0, .135), [[.8, .1, .1], [.9, .7, .1], [.1, .3, .8], [.7, .7, .7]][i], t);
            return { cam: quake(fly(t, [[0, [.12, .20, 2.1], [0, .38, -2], .52, .04], [1.2, [.05, .18, 2.2], [0, .75, -2], .52, -.03], [1.8, [0, .17, 2.3], [0, 1.55, -2.4], .50, 0], [2.5, [-.05, .19, 2.4], [0, 1.6, -2.4], .48, .02]]), t, .03 * st), world: { ...W, sun: [-.5, .42, .75] }, focus: [3.0, .22] };
        }
        if (t < 4.6) {
            /* Вертолёт на обед, хвостом — по домам */
            const bite = seg(t, 2.95, 3.06), sw = smooth(seg(t, 3.72, 4.12)), fallen = seg(t, 3.95, 4.6);
            town(t, { fires: 4, skip: (x, z) => x < 0 && z > -.5, sink: (x, z) => x > 1 && x < 4.6 && z < -.6 && z > -4.4 ? clamp(fallen * 1.5 - hash(x * 9 + z) * .4) : 0 });
            const p = mix(mix({ ...R.stand(t), neck: [-.35, -.2], head: [-.3, -.2, 0], jaw: .9 * seg(t, 2.6, 2.9) }, { t, neck: [-.45, -.30], head: [-.35, -.05, .1], jaw: .05, y: -.03 }, bite), { t, twist: lerp(.7, -.5, sw), tail: [lerp(1.4, -1.5, sw), .05], neck: [.3, -.1], jaw: .5, y: -.08 }, seg(t, 3.5, 3.72));
            const B = rex(trs(-.1, 0, -1.6, 0, .25), p, { shades: 1, chain: 1 });
            const m = at(B.jaw, [0, .12, .62]);
            for (let i = 0; i < 3; i++) {
                if (i === 0 && t > 3.0) continue;
                const a = t * 1.4 + i * 2.1, q = i === 0 ? V.mix([-1.9, 2.9, .3], m, ease(t, 2.6, 3.0)) : [sin(a) * 2.3, 2.5 + i * .25 + sin(t * 2 + i) * .1, -1.4 + cos(a) * 1.6];
                chopper(trs(...q, .15, i === 0 ? 1.9 : a + PI / 2, 0, .19), t);
                beam([q[0], q[1] - .1, q[2]], [q[0] * .3, 0, -1 + sin(t * 2 + i)], .03, .38, [.5, .5, .55], .8);
            }
            if (t > 3.06) blast((t - 3.06) * 1.1, m, .75, { seed: 4, n: 24 });
            if (fallen) for (let i = 0; i < 34; i++) {
                const q = clamp((t - 3.95 - hash(i) * .25) / .9);
                if (q > 0) puff([1.6 + hash(i * 3) * 2.6, .2 + q * 1.1 * hash(i * 5), -.8 - hash(i * 7) * 3.2], .35 + q * .75, [.50, .42, .40], .75 * (1 - q * .7), PUFF.smoke, i, i);
            }
            for (let i = 0; i < 24 * (fallen ? 1 : 0); i++) {
                const q = toss([1.7 + hash(i) * 2.4, .5 + hash(i * 3) * 1.6, -.8 - hash(i * 5) * 3], [(hash(i * 7) - .3) * 2, 1 + hash(i * 9) * 1.6, hash(i * 11) * 1.8], (t - 3.95) * 1.1, { g: 5, floor: .03 });
                put("box", box(...q, .13, .09, .11, t * 6 * hash(i), i, t * 5), [.26, .20, .24], MAT.wall, [3, 0, 0, 0]);
            }
            return { cam: quake(fly(t, [[2.5, [-2.3, 1.0, 3.6], [-.2, 1.75, -1.6], .44, .05], [3.6, [-1.6, 1.0, 3.9], [0, 1.6, -1.6], .44, 0], [4.6, [-1.1, 1.1, 4.4], [.6, 1.3, -1.8], .46, -.04]]), t, .05 * (fade(t, 3.06, .4) + fade(t, 4.0, .6))), world: { ...W, sun: [-.55, .42, .7] }, focus: [5, .3] };
        }
        const n = 12, lit = i => t > 4.7 + i * .1, power = seg(t, 4.7, 5.9), fire = t > 6.0, spike = i => lit(i) ? BLUE.map(c => c * (2.6 + 1.2 * sin(t * 18 - i))) : null;
        if (t < 7.0) {
            /* Заряжается: шипы вспыхивают от хвоста к голове */
            town(t, { fires: 5, skip: (x, z) => z > -1.6 });
            const aim = seg(t, 5.86, 6.02), p = mix({ t, y: -.08, lean: .05 + power * .12, bend: power * .12, neck: [0, power * .24], head: [0, power * .26, sin(t * 50) * .02 * power], jaw: .08 + power * .10, shake: power * .5, hl: [.14, .05, .2], hr: [.14, .05, .2], tail: [0, .35], wag: .05, blink: 0 }, { ...R.roar(t), lean: -.18, neck: [0, -.32], head: [0, -.34, 0], jaw: 1, tongue: 0 }, aim);
            const B = rex(trs(-.6, 0, -.4, 0, 1.25), p, { shades: 1, spike }), m = at(B.head, [0, 0, .55]), d = V.norm(M.dir(B.head, [0, -.12, 1]));
            light(at(B.chest, [0, .6, -1.1]), BLUE.map(c => c * 3.4 * power), 3);
            puff(m, .3 + power * .6, BLUE, .9 * power, PUFF.glow);
            for (let i = 0; i < 20 * power; i++) {
                const q = (t * 1.6 + hash(i)) % 1, a = hash(i * 3) * TAU, e = (hash(i * 5) - .5) * 2.4;
                if (!fire) puff(add3(m, [cos(a) * (1 - q) * 1.3, e * (1 - q), sin(a) * (1 - q) * 1.3]), .05, [.6, 2.4, 4], q, PUFF.glow, 0, 0, 1);
            }
            if (fire) ray(m, add3(m, d, 14 * outC(seg(t, 6.0, 6.25))), t, 1);
            return { cam: quake(fly(t, [[4.6, [-2.4, 1.1, 2.9], [-1.3, 1.1, -.5], .40, .05], [5.8, [-.5, 1.3, 2.9], [-.5, 1.6, -.5], .38, 0], [6.1, [1.1, .75, 3.4], [-.1, 1.95, -.5], .50, -.10], [7, [1.4, .65, 3.7], [0, 2.05, -.5], .50, -.08]]), t, .03 * power + .06 * fade(t, 6.0, .8)), world: { ...W, sunC: W.sunC.map(v => v * (1 - power * .45)), sun: [.65, .35, .6] }, focus: [3.4, .4], post: { bloom: .20, flash: .15 * fade(t, 6.01, .16) } };
        }
        /* Луч пишет слово по небу */
        const u = t - 7.0;
        town(t, { fires: 7, skip: (x, z) => x < 0 && z > -.2 || abs(x) < 3 && z > .6, low: (x, z) => x > 0 && z > -5.6 ? .42 : 1 });
        const prog = clamp(u / 1.55) * L.length, B0 = [.9 * K.view.w, 4.0, -5.4], lay = K.layout(k.word, 1.75), scale = min(1, 7.6 * K.view.w / lay.total), idx = min(L.length - 1, down(prog)), fr = prog - down(prog), on = u < 1.6;
        const tx = B0[0] + lay.at[idx] * scale + sin(fr * 20) * .45 * scale, ty = B0[1] + cos(fr * 27) * .6 * scale;
        const yaw = Math.atan2(tx + 1.7, 6.6), B = rex(trs(-1.7, 0, 1.2, 0, PI - (on ? yaw : .5 - 2.6 * seg(u, 1.7, 2.1))), on ? { ...R.roar(t), lean: -.10, neck: [0, -.12], head: [0, -.16, 0], jaw: 1, tongue: 0 } : mix(R.stand(t), { ...R.joy(t), neck: [sin(t * 3) * .5, -.1] }, seg(u, 1.6, 1.9)), { shades: 1, spike: i => on ? spike(i) : BLUE.map(c => c * max(.15, 1.4 - (u - 1.6) * 1.6)) });
        word3d(trs(...B0), k.word, { size: 1.75, fit: 7.6, each: i => {
            const a = clamp(prog - i);
            if (a <= 0) return false;
            const hot = Math.exp(-max(0, u - (i + 1) * 1.55 / L.length) * 2.2);
            return { col: [1 + hot * .4, .20 + hot * .6, .02 + hot * .6], mat: MAT.glow, ex: [1.5 + hot * 2.4, 0, 0, 0], k: .6 + .4 * outC(a) };
        } });
        lay.at.forEach((x, i) => {
            if (prog > i + .4) plume(t, [B0[0] + x * scale, B0[1] + .5 * scale, B0[2] + .1], { n: 9, life: .9, v: [0, 1.3, 0], size: .38 * scale + .1, spread: .8 * scale, c: [.12, .08, .08], heat: 1.1, cool: 1.5, a: .6, seed: i * 5 });
        });
        if (on) {
            const m = at(B.head, [0, .02, .6]);
            ray(m, [tx, ty, B0[2]], t, 1);
            sparks((t * 5) % 1 * .4, [tx, ty, B0[2] + .2], 3, { n: 20, seed: down(t * 5) * 13, g: 4, size: .09, c: [3, 5, 7] });
        }
        light([0, 3.6, -3.4], [5.5, 1.9, .4].map(v => v * clamp(u)), 8);
        for (let i = 0; i < 12; i++) fanTile(trs(-1.5 + i * .27 + (i % 2) * .05, 0, 2.6 + (i % 3) * .16, 0, PI + sin(t * 3 + i) * .4, 0, .17), L[i % L.length], t, i);
        return { cam: quake(fly(t, [[7.0, [.9, .75, 5.6], [.2, 2.35, -2.6], .50, .05], [9.8, [.2, .7, 6.0], [.1, 2.3, -2.6], .47, -.02]]), t, .04 * (on ? 1 : .2)), world: { ...W, sun: [-.5, .4, .75], sh: [[0, 1.2, 0], 4.4] }, focus: [5.2, .15], post: { bloom: .22 } };
    },
    ink(e, t) {
        e.title("РЕКСЗИЛЛА!", .5, .89, t - 8.75, 11, { from: 8.75, rot: -.02, cols: ["#fff", "#ffd34d", "#ff4b1f"], side: "#5e0f0a" });
    }
};
// Атомный луч
function ray(a, b, t, k) {
    const w = 1 + .15 * sin(t * 60);
    rod(a, b, .055 * w * k, [.85, .97, 1], 9);
    rod(a, b, .10 * w * k, BLUE, 2.2);
    beam(a, b, .22 * w, .24 * w, BLUE.map(v => v * 1.6), .1);
    puff(a, .7, [.4, .8, 1], .9, PUFF.glow);
    puff(b, 1.3, [.4, .8, 1], .8, PUFF.glow);
}

/* ================= Нокаут ================= */
function ring(t) {
    put("box", box(0, -.5, 0, 7.4, 1, 7.4), [.30, .34, .44], MAT.cloth);
    put("box", box(0, -.62, 0, 7.6, .8, 7.6), [.08, .06, .16], MAT.gloss);
    sign(box(0, .006, 0, 4.4, 4.4, 1, -PI / 2), [0, 0, 512, 512]);
    [[1, 1, C.red], [-1, 1, C.white], [-1, -1, C.blue], [1, -1, C.white]].forEach(([x, z, c]) => {
        put("tube", box(x * 3.3, 0, z * 3.3, .09, 1.75, .09), C.steel, MAT.metal);
        put("box", box(x * 3.2, .98, z * 3.2, .26, 1.3, .26, 0, PI / 4), c, MAT.leather);
    });
    [[.55, C.red], [.98, C.white], [1.42, C.blue]].forEach(([y, c]) => {
        for (const [a, b] of [[[-3.2, -3.2], [3.2, -3.2]], [[3.2, -3.2], [3.2, 3.2]], [[-3.2, 3.2], [-3.2, -3.2]]]) rod([a[0], y, a[1]], [b[0], y, b[1]], .035, c, 0, MAT.cloth);
    });
    put("plane", box(0, -1, 0, 60, 1, 60), [.04, .035, .06], MAT.matte);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
        const a = (i - 5) / 5 * 1.45, R1 = 8.4 + r * 2.6;
        put("card", mul(trs(sin(a) * R1, .5 + r * 1.35, -cos(a) * R1, 0, -a), box(0, 0, 0, 2.7 + r * .7, 1.9, 1, -.35)), [1, 1, 1], MAT.crowd, [7 + r * 2, 3, 1.4, 1]);
    }
    // Ферма со светом
    for (const z of [2.4, -2.4]) put("truss", box(3.6, 5.6, z, 1, 7.2, 1, 0, 0, PI / 2), [1, 1, 1]);
    for (let i = 0; i < 5; i++) for (const z of [2.4, -2.4]) {
        const p = [-2.8 + i * 1.4, 5.4, z];
        put("lamp", trs(...p, 0, 0, 0, .32), [1, .93, .80], MAT.glow, [6, 0, 0, 0]);
        beam(p, [p[0] * .6, 0, z * .3], .18, 1.1, [.075, .068, .055], .6);
    }
}
export const knockout = {
    name: "Нокаут", T: 9.4, cuts: [2.3, 4.5, 6.3],
    signs(g, k) {
        g.fillStyle = "#2f3a52";
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = "#c9b26a";
        g.lineWidth = 10;
        g.beginPath();
        g.arc(256, 256, 220, 0, TAU);
        g.stroke();
        text(g, "ВОРДЛИ", 256, 226, 100, "#e8dcb4", { fit: 380 });
        text(g, "БОКС", 256, 324, 84, "#e8dcb4", { fit: 300 });
    },
    cues: [
        [.05, s => s.cheer(2)], [.2, s => s.bell(1)], [2.35, s => s.whoosh()], [2.75, s => s.whoosh()], [3.15, s => s.whoosh()], [3.4, s => s.laugh(7, .9)], [4.55, s => s.slow(1)], [5.05, s => { s.punch(); s.bass(); }], [5.6, s => s.scream()],
        [6.35, s => s.thud()], [6.4, s => s.crowd(3)], [6.75, s => s.bell(1)], [7.15, s => s.bell(1)], [7.55, s => s.bell(3)], [7.9, s => s.fanfare()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, sun: [-.25, .85, .50], sunC: [2.3, 2.15, 1.9], up: [.24, .23, .34], dn: [.18, .18, .24], rimA: [.9, .12, .10], rimB: [.10, .25, 1.0], fog: [.03, .02, .06, .018], sh: [[0, 1, 0], 4.4] };
        ring(t);
        const RED = [.62, .03, .04], BLU = [.04, .10, .50], glove = B => put("fist", mul(B.tail, trs(0, -.10, .10, -PI / 2 - .4, 0, 0, 4.6)), RED, MAT.leather);
        const foe = (root, p, o = {}) => man(root, { fist: 1, ...p }, { glove: BLU, shirt: C.skin, pants: BLU, ...o });
        const judge = (root, p, i = 0) => tile(root, L[i % L.length], p, { col: C.white, ink: C.ink, k: .72, seed: i });
        if (t < 2.3) {
            // Представление бойцов
            const u = t, hop = i => abs(sin(t * 7 + i)) * .10;
            const B = rex(trs(-1.35, 0, 0, 0, .75), { ...R.stand(t), y: hop(0) - .06, fl: [0, hop(0), 0, 0], fr: [0, hop(0), 0, 0], jaw: .15, hl: [.02, -.04 + sin(t * 14) * .05, .26], hr: [.02, -.04 - sin(t * 14) * .05, .26], angry: 1, tail: [.6, .25] }, { shades: 0, glove: RED, chain: 1 });
            glove(B);
            foe(trs(1.35, 0, 0, 0, -.6, 0, 1.30), { t, y: hop(2), fl: [.03, hop(2), 0, 0], fr: [.03, hop(2), 0, 0], hl: [.02, -.02 + sin(t * 12) * .05, .22], hr: [.02, -.02 - sin(t * 12) * .05, .22], angry: 1, smile: 1, mouth: .2, head: [sin(t * 3) * .1, 0, sin(t * 6) * .08] });
            judge(trs(0, 0, -.8), { t, hl: [.2, .4, .1], hr: [.2, .4, .1] });
            return { cam: fly(t, [[0, [-2.6, .5, 4.6], [-.7, 1.4, 0], .42, .06], [2.3, [1.9, .7, 4.8], [.4, 1.35, 0], .42, -.05]]), world: W, focus: [4.8, .5] };
        }
        if (t < 4.5) {
            /* Лапки не дотягиваются */
            const w = t * 17, tired = seg(t, 3.7, 4.2), look = ease(t, 4.05, 4.2);
            const B = rex(trs(-1.02, 0, 0, 0, PI / 2), { t, y: -.08, lean: .16, fl: [0, 0, .16, 0], fr: [0, 0, -.16, 0], neck: [look * .5, .05], head: [look * .9, .02, 0], jaw: .15 + tired * .2, tongue: tired, angry: 1 - tired * 1.4, hl: [-.08, -.02, .22 + max(0, sin(w)) * .12 * (1 - tired)], hr: [-.08, -.02, .22 + max(0, -sin(w)) * .12 * (1 - tired)], tail: [0, .25 + look * .3] }, { shades: 0, glove: RED, chain: 1 });
            glove(B);
            // Соперник держит его за нос и зевает
            const X = .98, root = trs(X, 0, .10, 0, -PI / 2, 0, 1.30), nose = at(B.head, [-.17, .24, .95]), inv = [(nose[2] - .10) / 1.30, nose[1] / 1.30, -(nose[0] - X) / 1.30];
            foe(root, { ...manMoves.laugh(t), lean: 0, lean: .12, hl: [inv[0] - .185, inv[1] - .88, inv[2]], palmL: [0, 0, 1], hr: [.10, -.12, .02], mouth: t < 3.35 ? .15 : .6 + sin(t * 22) * .3 });
            for (let i = 0; i < 4; i++) {
                const q = (t * 1.1 + i / 4) % 1;
                puff(at(B.head, [.30, .35 - q * .5, .1 + i * .1]), .035, [.7, .85, 1], min(1, q * 5) * .8 * tired, PUFF.drop, 0, 0, .8);
            }
            judge(trs(-.1, 0, -1.9), { ...tileMoves.stand(t, 1), look: [sin(t * 3) * .2, 0] });
            return { cam: fly(t, [[2.3, [.2, 1.15, 4.4], [.1, 1.30, 0], .40, 0], [4.5, [-.35, 1.35, 3.7], [-.15, 1.45, 0], .38, .02]]), world: W, focus: [4.0, .5] };
        }
        if (t < 6.3) {
            /* А вот хвост — дотягивается */
            const u = t < 5.02 ? (t - 4.5) * 1.0 : .52 + (t - 5.02) * .16, sp = smooth(clamp(u / .56)), after = t - 5.02, q = max(0, after) * .22;
            const yaw = PI / 2 + lerp(0, PI * 1.02, sp), B = rex(trs(-.75, 0, 0, 0, yaw), { t, y: -.12, lean: .20, tail: [lerp(-.9, .75, smooth(clamp((u - .1) / .5))), .20 + .72 * sp], wag: 0, neck: [-.4, -.1], head: [-.3, 0, 0], jaw: .7, angry: 1, blink: 0, fl: [0, .12 * sin(sp * PI), .2, 0], fr: [0, 0, -.2, 0], hl: [.1, 0, .2], hr: [.1, 0, .2] }, { shades: 0, glove: RED, chain: 1 });
            glove(B);
            const hit = after > 0, wob = hit ? Math.exp(-after * 1.2) : 0;
            const C1 = foe(trs(1.15 + q * 3.2, q * 2.6, .05 - q * .4, 0, -PI / 2 - q * 1.0, 0, 1.30), hit ? { t, fly: 1, lean: -.35 - q * 1.5, side: .35, mouth: 1, blink: 0, fear: 1, brow: 1, look: [.2, .1], head: [-.7 * min(1, after * 5), -.2, .45 * min(1, after * 5)], flap: sin(after * 30) * wob * 1.6, hl: [.28, .15, -.05], hr: [.28, .20, -.10], fl: [.05, q * 2.2 + .05, .25, .5], fr: [.05, q * 2.2 + .02, .10, .8] } : { t, smile: 1, mouth: .3, lean: -.02, hl: [.05, -.1, .2], hr: [.05, -.1, .2], look: [sp * .3, 0], fear: seg(t, 4.85, 5), brow: seg(t, 4.85, 5) });
            const face = at(C1.head, [0, .2, .2]);
            if (hit) {
                for (let i = 0; i < 26; i++) {
                    const a = hash(i) * TAU, v = 1 + hash(i * 3) * 3.4;
                    puff([face[0] + (cos(a) * .5 + .4) * v * q, face[1] + (sin(a) + .3) * v * q - q * q * 3, face[2] + (hash(i * 5) - .5) * v * q], .03 + hash(i * 7) * .03, [.75, .88, 1], .9, PUFF.drop, 0, 0, .8);
                }
                // Из головы вылетает загаданное слово
                L.forEach((ch, i) => {
                    const a = -.9 + i / max(1, L.length - 1) * 1.9, d = q * (5.5 + (i % 2) * 1.4);
                    put("@" + ch, trs(face[0] + sin(a) * d * .75 + q * .6, face[1] + .35 + cos(a) * d * .75, face[2] + .1 + hash(i) * q, q * 3 * (hash(i * 5) - .5), q * 5 * (hash(i * 3) - .5), -a * .5, .14 + min(1, after * 2) * .26), i % 2 ? C.near : C.ok, MAT.gloss);
                });
                puff(at(B.tail, [0, 0, 0]), 1.2, [1, .8, .5], .8 * Math.exp(-after * 5), PUFF.glow);
                sparks(q * 1.4, V.mix(face, at(B.tail, [0, 0, 0]), .5), 3, { n: 26, seed: 4, g: 3, size: .05 });
            }
            const v = seg(t, 4.5, 6.3);
            return { cam: quake(fly(t, [[4.5, [-.3, 1.3, 4.6], [.2, 1.45, 0], .42, 0], [5.02, [.5, 1.35, 4.0], [.6, 1.65, 0], .37, .06], [6.3, [1.7, 1.25, 4.1], [.9, 1.95, 0], .42, -.08]]), t, .08 * fade(t, 5.02, .4)), world: W, focus: [3.2, .7], post: { flash: .2 * fade(t, 5.03, .12), ring: [.62, .5, after * .9, hit ? max(0, 1 - after * 1.4) : 0], ca: 1.6, bars: .06 * min(1, v * 5) } };
        }
        /* Счёт и победа */
        const u = t - 6.3, land = toss([1.4, 3.0, .5], [0, -2, 0], u, { floor: 0, e: .22 }), flat = trs(1.55, land[1] + .24, .75, 0, .5, 0, 1.30);
        const C2 = foe(mul(flat, trs(0, 0, 0, -PI / 2 + .02, 0, 0)), { t, lean: 0, y: -.5, mouth: .5, blink: 0, look: [cos(t * 7) * .25, sin(t * 7) * .25], head: [sin(t * 2) * .15, 0, 0], hl: [.36, -.02, -.02], hr: [.36, .06, -.02], fl: [.14, -.44, .02, -.2], fr: [.14, -.44, .02, -.2] });
        const hd = at(C2.head, [0, .3, .1]);
        L.forEach((ch, i) => {
            const a = t * 2.6 + i / L.length * TAU;
            put("@" + ch, trs(hd[0] + cos(a) * .72, hd[1] + .62 + sin(t * 4 + i) * .04, hd[2] + sin(a) * .5, 0, sin(a) * .3, 0, .27), i % 2 ? C.near : C.ok, MAT.gloss);
        });
        const B = rex(trs(-1.1, 0, .1, 0, .30), R.joy(t), { shades: seg(t, 7.6, 7.9), glove: RED, chain: 1 });
        glove(B);
        const c = down(clamp((t - 6.75) / .4, 0, 2.99));
        judge(trs(.25, 0, -1.0, 0, .4), { t, y: abs(sin((t - 6.75) * PI / .4)) * .08, lean: .12, hl: [.12, .75 * abs(cos((t - 6.75) * PI / .4)), .2], hr: [.2, -.1, .2], look: [.1, -.2], angry: .5 }, c);
        for (let i = 0; i < 20; i++) {
            const q = u * 1.2, a = i * 2.4;
            puff([1.55 + cos(a) * (.6 + q), .08 + q * .12, .75 + sin(a) * (.5 + q * .7)], .2 + q * .2, [.6, .6, .66], .5 * max(0, 1 - q), PUFF.smoke, a, i);
        }
        confetti(t - 7.7, { n: 90, w: 8, d: 6, h: 6, spread: 2 });
        return { cam: quake(fly(t, [[6.3, [.8, .8, 5.0], [.4, 1.0, .2], .42, .05], [9.4, [-.2, 1.0, 5.6], [.1, 1.2, .1], .42, -.02]]), t, .10 * fade(t, 6.36, .5)), world: W, focus: [4.8, .4] };
    },
    ink(e, t) {
        if (t < 2.25) {
            e.title("РЕКС", .22, .86, t - .25, 10, { share: .42, cols: ["#fff", "#ff9b8a", "#ff3b2f"] });
            e.title("vs", .5, .86, t - .55, 6, { cols: ["#fff", "#ddd"] });
            e.title((e.k.rival || "СОСЕД").toUpperCase(), .78, .86, t - .8, 10, { share: .42, cols: ["#fff", "#9cc4ff", "#3d7bff"], side: "#132c6b" });
        }
        const c = down((t - 6.75) / .4);
        if (c >= 0 && c < 3) e.title(String(c + 1), .5, .2, t - 6.75 - c * .4, 18, { cols: ["#fff", "#ffd83d"] });
        e.title("НОКАУТ!", .5, .89, t - 7.95, 13, { from: 7.95, rot: -.03, cols: ["#fff", "#ffd83d", "#ff3b2f"] });
    }
};
