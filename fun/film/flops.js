/* Проигрыши: дуэль, айсберг, башня */
import { rex, limb } from "./actors.js";
import { rexMoves as R, mix } from "./moves.js";
import { sparks, plume, probe } from "./scene.js";
import { canyon } from "./fails.js";
import { act, bump, CALM, TILE } from "./legends.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, put, light, puff, PUFF, beam, fly, quake, fade, toss, word3d, tileMoves, tile, neon, rod, sign, text, own, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const ONE = [1, 1, 1];

/* ================= Дуэль ================= */
const NOON = { ...DAY, sun: [.40, .62, .60], sunC: [2.9, 2.25, 1.55], up: [.34, .38, .50], dn: [.32, .18, .09], rimA: [.7, .4, .15], fog: [.86, .62, .40, .012], sky: { top: lin(0x2f77bc), mid: lin(0x9cc3d8), low: lin(0xffdca0), land: lin(0xb77a48), sun: [1.2, 1, .7], clouds: .4 }, expo: .82, sh: [[0, 1, 0], 4.8], far: 120 };
const REXZ = -4.2, FOE = 2.6, SHOT = 7.3, STUCK = 7.75, SAT = 8.52, BANG = 9.72;
const hat = (add, y, z, k, col = lin(0x6b4020)) => {
    add("tube", box(0, y, z, .56 * k, .035 * k, .50 * k), col, MAT.leather);
    add("tube", box(0, y, z, .30 * k, .30 * k, .27 * k), col, MAT.leather);
    add("tube", box(0, y + .03 * k, z, .305 * k, .06 * k, .275 * k), C.black, MAT.leather);
};
function weed(t, x, z, r = .42) {
    put("tumbleweed", mul(trs(x, r * .85 + abs(sin(t * 5)) * .28, z, 0, 0, -t * 6), trs(0, 0, 0, .6, .4, 0, r)), ONE);
}
// Ковбой Рекс: пояс с кобурами ниже, чем достают лапки. drawn — левый пистолет уже не в кобуре
function gunman(root, p, o = {}) {
    const B = rex(root, p, { shades: null, chain: 1, hat: head => hat(head, .43, .06, 1.05), ...o });
    const add = (n, m, c, mat, x) => put(n, mul(B.hips, m), c, mat, x);
    add("hoop", box(0, .02, .10, .475, .9, .475, .12), lin(0x5a3216), MAT.leather);
    add("box", box(0, -.02, .60, .20, .16, .05, -.1), C.gold, MAT.metal);
    for (const s of [1, -1]) {
        add("box", box(s * .50, -.16, .12, .13, .36, .22, .1, 0, s * .10), lin(0x5a3216), MAT.leather);
        if (s < 0 || !o.drawn) add("popgun", trs(s * .50, .06, .10, PI / 2 + .1, 0, 0, 1.25), ONE);
    }
    return B;
}
// Соперник — плитка: шляпа и пистолет на ней дорисовываются вместе с ней
const foe = (t, ch, p = {}, gun = 0) => own(() => {
    const root = trs(0, 0, FOE, 0, PI), T = tile(root, ch, { ...TILE, t, angry: .9, hl: [.16, -.22, .10], hr: [.16, lerp(-.24, .08, gun), lerp(.08, .42, gun)], ...p }, { k: .92, col: C.near, seed: 3, back: 1 });
    hat((n, m, c, mat) => put(n, mul(T, m), c, mat), .74, .0, 1.0, C.black);
    if (gun > .1) put("popgun", mul(root, trs(-.56, lerp(.45, .70, gun), .44, 0, 0, 0, 1.3)), ONE);
    return T;
});
export const duel = {
    name: "Дуэль", T: 10.8, cuts: [2.5, 3.55, 4.6, 7.1],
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
        g.fillStyle = "#fff6dc";
        g.fillRect(512, 0, 384, 256);
        text(g, "БАХ!", 704, 136, 160, "#d42a22", { fit: 340 });
    },
    cues: [
        [.05, s => s.wind(2.4)], [.45, s => s.whistling()], [2.55, s => s.bell()], [3.6, s => s.bell()], [4.65, s => s.bass()], [4.85, s => s.grunt()], [5.42, s => s.grunt()], [5.85, s => s.hm()], [6.25, s => s.whoosh()], [6.6, s => s.whoosh()], [SHOT, s => { s.pop(); s.whoosh(); }], [STUCK, s => s.slurp()],
        [8.2, s => s.whistleDown(.35)], [SAT, s => { s.thud(); s.stomp(); }], [9.2, s => s.clink()], [BANG - .12, s => s.tick()], [BANG, s => s.squeak(1)], [BANG + .3, s => s.womp()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NOON };
        canyon();
        const P = trs(2.5, 0, REXZ - .5, 0, -.35);      // столб с объявлением
        put("limb", mul(P, box(0, -.1, -.06, .07, 2.5, .07)), C.wood, MAT.wood);
        put("slab", mul(P, box(0, 1.75, 0, 1.36, 1.66, .05)), C.wood, MAT.wood);
        own(() => sign(mul(P, box(0, 1.75, .035, 1.24, 1.55, 1)), [0, 0, 512, 640]));
        const calm = { y: -.06, lean: .05, neck: [0, .06], head: [0, .10, 0], angry: 1, open: .5, jaw: .04, hl: [.14, -.10, .06], hr: [.14, -.10, .06], fl: [.12, 0, 0, 0], fr: [.12, 0, 0, 0] };
        for (let i = 0; i < 24; i++) {                  // пыль по ветру
            const b = (hash(i) + t * .16) % 1;
            puff([-9 + b * 18, .15 + hash(i * 3) * .8, REXZ + hash(i * 5) * 7], .5 + hash(i * 7) * .6, [.86, .62, .40], .16 * sin(b * PI), PUFF.smoke, i, i);
        }
        if (t < 2.5) {
            /* Сходятся. Перекати-поле — и то спешит уйти */
            const step = ease(t, .9, 1.15) - ease(t, 1.5, 1.75) * .4;
            gunman(trs(0, 0, REXZ), act(t, [[-1, .1, calm], [.8, .16, { ...calm, fr: [.24, .14, .05, 0], side: .10 }], [1.0, .10, { ...calm, y: -.12, fr: [.26, 0, 0, 0], fl: [.18, 0, 0, 0], hl: [.24, -.06, .02], hr: [.24, -.06, .02] }]]));
            foe(t, L[0], { side: -.05 * step, hl: [.22, -.18 + max(0, sin(t * 16)) * .05, .06], hr: [.22, -.18 + max(0, -sin(t * 13)) * .05, .06], fl: [.08 * step, 0, 0, 0], fr: [.08 * step, 0, 0, 0] });
            weed(t, -5.5 + t * 4.6, -1.2);
            return { cam: fly(t, [[0, [1.9, .9, 7.4], [-.1, 1.05, -1], .40, .05], [2.5, [1.5, 1.0, 6.4], [-.05, 1.12, -2.4], .34, 0]]), world: { ...W, sh: [[0, 1, -.8], 5.6] }, focus: [3.8, .25], post: { bars: .08 } };
        }
        if (t < 3.55) {
            /* Глаза в глаза */
            const u = seg(t, 2.5, 3.55);
            gunman(trs(0, 0, REXZ), act(t, [[-1, .1, calm], [2.75, .08, { ...calm, look: [-.16, -.02] }], [2.98, .06, { ...calm, look: [.12, -.02] }], [3.18, .10, { ...calm, open: .28, look: [0, 0], head: [0, .13, 0] }]]));
            puff([-.345, 2.20 - inQ(u) * .42, REXZ + .52], .05, [.7, .88, 1.1], 1, PUFF.drop, 0, 0, .8);
            return { cam: fly(t, [[2.5, [.25, 2.02, REXZ + 3.6], [0, 2.20, REXZ], .17, 0], [3.55, [.12, 2.04, REXZ + 3.4], [0, 2.22, REXZ], .15, 0]]), world: { ...W, sh: [[0, 1.6, REXZ], 2.6] }, focus: [3, .6], post: { bars: .19 } };
        }
        if (t < 4.6) {
            foe(t, L[0], { angry: 1, blink: .30 - .30 * bump(t, 3.95, .3), look: [.12 * (ease(t, 3.75, 3.85) - ease(t, 4.1, 4.2)), .02], side: .04 * ease(t, 3.9, 4.3) });
            return { cam: fly(t, [[3.55, [-.22, 1.12, FOE - 2.9], [0, 1.22, FOE], .19, 0], [4.6, [-.10, 1.12, FOE - 2.7], [0, 1.24, FOE], .165, 0]]), world: { ...W, sun: [-.4, .62, -.60], sh: [[0, .6, FOE], 2.4] }, focus: [2.3, .6], post: { bars: .19 } };
        }
        if (t < 7.1) {
            /* Лапки не достают до кобуры: слева, справа, а если погнаться? */
            const w = sin(t * 34), spin = smooth(seg(t, 6.20, 6.86));
            const reach = s => ({ y: -.14, lean: .16, side: s * .26, twist: s * .22, neck: [s * .42, .22], head: [s * .50, .30, 0], look: [s * .12, -.25], open: 1, angry: -.5, jaw: .26 + abs(w) * .10, tongue: .7, hl: [.16, -.24 + w * .04, -.06], hr: [.16, -.24 - w * .04, -.06], palm: [0, -1, 0], tail: [-s * .8, .3], fl: [.14, s < 0 ? .16 : 0, 0, 0], fr: [.14, s > 0 ? .16 : 0, 0, 0] });
            const a = R.run(t * 17), chase = { y: -.12, side: .24, neck: [.70, .20], head: [.55, .26, 0], open: 1, angry: .6, jaw: .5, tongue: .8, hl: [.16, -.18, -.08], hr: [0, -.12, .20], tail: [1.0, .15], fl: a.fl, fr: a.fr };
            gunman(trs(0, 0, REXZ, 0, spin * TAU), act(t, [[-1, .1, calm], [4.72, .12, reach(1)], [5.30, .14, reach(-1)], [5.78, .12, { ...calm, y: -.03, neck: [0, -.02], head: [0, .06, .16], open: 1, angry: -.9, jaw: .16, hl: [.20, .06, .12], hr: [.20, .06, .12] }], [6.12, .10, { ...chase, y: -.20 }], [6.20, .05, chase], [6.84, .08, { ...calm, y: -.10, side: sin(t * 13) * .12, head: [sin(t * 9) * .2, .10, cos(t * 9) * .22], open: .9, angry: -.8, jaw: .3, tongue: .6, look: [cos(t * 20) * .25, sin(t * 20) * .2], hl: [.24, .06, .08], hr: [.24, .06, .08], fl: [.22, 0, 0, 0], fr: [.22, 0, 0, 0] }]]));
            for (let i = 0; i < 14; i++) if (t > 6.2) {
                const q = (t * 1.6 + hash(i)) % 1, b = hash(i * 3) * TAU;
                puff([cos(b) * (.5 + q), .1 + q * .3, REXZ + sin(b) * (.5 + q)], .25 + q * .4, [.82, .58, .36], .5 * (1 - q) * seg(t, 6.2, 6.4), PUFF.smoke, i, i);
            }
            const tap = max(0, sin(t * 11)) * .10;      // соперник ждёт, притопывает
            foe(t, L[0], { side: .06, angry: .2, blink: .35, fl: [0, 0, .02, -tap * 3], hl: [-.10, .10, .32], hr: [.16, -.22, .08], look: [0, .08] });
            return { cam: fly(t, [[4.6, [-1.75, 1.2, 4.6], [.20, 1.15, REXZ], .33, -.02], [5.8, [-1.6, 1.3, 3.6], [.15, 1.2, REXZ], .32, 0], [7.1, [-1.5, 1.3, 3.0], [.15, 1.2, REXZ], .32, .02]]), world: { ...W, sh: [[0, 1, -1], 5.6] }, focus: [7.4, .22], post: { bars: .06 } };
        }
        /* Вантуз. А теперь пистолет наконец достал — и лучше бы не доставал */
        const u = seg(t, SHOT, STUCK), hit = t - STUCK, fall = inQ(seg(t, 8.18, SAT)), lie = t - SAT, bang = t - BANG, snout = probe(() => at(rex(trs(0, 0, REXZ), { ...CALM, ...calm, t: 0 }).head, [0, .10, 1.0])), wob = hit > 0 ? Math.exp(-hit * 4) * sin(hit * 34) * .3 : 0;
        const sit = { y: -.68, lean: -.22, bend: .12, neck: [0, .16], head: [0, .10, 0], open: 1, angry: -.8, fl: [.24, .05, .72, -.95], fr: [.24, .05, .72, -.95], tail: [.7, .75], hl: [.18, -.06, .16], hr: [.18, -.06, .16], wag: .02 };
        const aim = { ...sit, neck: [.10, .10], head: [.14, .10, -.06], angry: .9, open: .6, jaw: .10, hl: [.08, .02, .33], palm: [0, -1, 0] };
        const p = act(t, [[-1, .1, { ...calm, open: 1, angry: -.9 }], [SHOT + .06, .10, { ...calm, open: 1, angry: -1, neck: [0, -.14], head: [0, .0, 0], hl: [.24, .10, .10], hr: [.24, .10, .10], jaw: .12 }], [STUCK, .05, { ...calm, lean: -.18, neck: [0, -.16], head: [wob * .3, -.06 + wob * .2, 0], jaw: 0, blink: 1, hl: [.24, .10, .10], hr: [.24, .10, .10] }], [STUCK + .16, .08, { ...calm, y: -.03, open: 1, angry: -.9, jaw: 0, look: [0, .06], head: [wob * .3, .06 + wob * .2, 0], hl: [.20, .02, .12], hr: [.20, .02, .12] }], [8.16, .30, { ...sit, neck: [0, -.1], hl: [.26, .16, .06], hr: [.26, .16, .06], fl: [.2, .3, .7, -.6], fr: [.2, .36, .6, -.6] }], [SAT, .06, { ...sit, blink: 1, neck: [0, .30], head: [0, .24, 0] }], [SAT + .22, .14, { ...sit, blink: .3, head: [sin(t * 5) * .1, .12, sin(t * 5) * .16] }], [9.04, .12, { ...sit, neck: [.30, .20], head: [.44, .20, 0], look: [.12, -.2], hl: [.12, -.24, .06], angry: 0 }], [9.24, .16, aim], [BANG, .05, { ...aim, lean: -.32, blink: 1 }], [BANG + .16, .12, { ...aim, angry: -1, open: 1, neck: [.22, .14], head: [.34, .16, 0], look: [.12, -.08] }], [BANG + .62, .14, { ...sit, hl: aim.hl, palm: aim.palm, neck: [0, .10], head: [0, .06, .14], open: .42, angry: -.6, jaw: .04, look: [0, 0] }]]);
        const drawn = t > 9.18, B = gunman(trs(0, 0, REXZ - .1 - fall * .45), p, { drawn });
        if (hit < 0) {
            if (u > 0) {
                const q = V.mix([.56, .86, FOE - .7], snout, u);
                put("plunger", trs(q[0], q[1] + sin(u * PI) * .35, q[2], PI / 2 + sin(t * 40) * .05, 0, 0, .95), ONE);
                for (let i = 0; i < 10; i++) puff([q[0], q[1] + sin(max(0, u - i * .02) * PI) * .35, q[2] + .9 + i * .20], .16, [.9, .9, .9], .3 * (1 - i / 10), PUFF.smoke, i, i);
            }
        } else put("plunger", mul(B.head, trs(0, .10, .98 + wob * .1, PI / 2 + wob, 0, 0, .80 / 1.06)), ONE);
        if (drawn) {
            /* Из ствола — флажок */
            const off = V.mix([.18, -.06, .16], aim.hl, ease(t, 9.24, 9.40)), G = mul(trs(...at(B.chest, [.33 + off[0], .02 + off[1], .22 + off[2]]), 0, -.95, 0), trs(0, 0, 0, -.10 - .25 * bump(t, BANG, .3), 0, 0, 1.35)), out = bang > 0 ? min(1.08, back(seg(bang, 0, .22))) : 0;
            put("popgun", G, ONE);
            if (out) {
                put("limb", mul(G, limb([0, .10, .34], [0, .10, .34 + .42 * out], .012)), C.wood, MAT.wood);
                const F = mul(G, trs(0, .10 - .15 * out, .34 + .26 * out, 0, PI / 2, sin(bang * 14) * .16 * Math.exp(-bang * 3)));
                put("slab", mul(F, box(0, 0, -.008, .42 * out, .28 * out, .008)), C.cream, MAT.cloth);
                sign(mul(F, box(0, 0, .002, .42 * out, .28 * out, 1)), [512, 0, 384, 256]);
                for (let i = 0; i < 6; i++) puff(at(G, [0, .12 + bang * .3, .40 + i * .03]), .05 + bang * .15, [.9, .9, .88], .5 * (1 - seg(bang, 0, .6)), PUFF.smoke, i, i);
            }
        }
        const recoil = fade(t, SHOT, .3);
        foe(t, L[0], { lean: -.2 * recoil, y: .02, look: [0, .05], blink: lie > .2 ? .9 : 0 }, 1 - ease(t, 8.4, 8.7));
        for (let i = 0; i < 9; i++) puff([.56 + (hash(i) - .5) * .2, .95 + (t - SHOT) * .4, FOE - .95 - hash(i * 3) * .3], .2 + (t - SHOT) * .5, [.85, .84, .82], .7 * recoil * (t > SHOT), PUFF.smoke, i, i);
        if (lie > 0) for (let i = 0; i < 30; i++) {
            const a = i / 30 * TAU, q = lie / 1.1;
            if (q < 1) puff([cos(a) * (.6 + q * 1.8), .12 + q * .4, REXZ - .7 + sin(a) * (.8 + q * 1.4)], .3 + q * .6, [.82, .58, .36], .5 * (1 - q), PUFF.smoke, a, i);
        }
        if (t > 9.0) weed(t, 5.2 - (t - 9.0) * 3.4, REXZ - 2.2, .38);
        return { cam: quake(fly(t, [[7.1, [4.6, 1.5, .4], [0, 1.25, -.7], .48, .03], [STUCK, [3.2, 1.7, -.6], [0, 1.5, -3.2], .44, 0], [8.2, [2.6, 1.7, -.5], [0, 1.55, REXZ + .2], .36, 0], [SAT, [2.1, 1.45, -.4], [.1, .95, REXZ], .40, 0], [9.3, [1.7, 1.35, -.6], [.05, 1.0, REXZ], .38, 0], [10.8, [1.5, 1.35, -.8], [.05, .98, REXZ], .38, 0]]), t, .07 * fade(t, SAT, .4)), world: { ...W, sun: [.62, .62, .46], sh: [[0, .8, -2.4], 5.2] }, focus: [4, .25], post: { bars: .06 * (1 - ease(t, 8.6, 9)) } };
    },
    ink(e, t) {
        e.label("Ща… ща… почти…", .62, .14, t - 4.9, 4.2, { len: .95, tail: -.4 });
        e.title("РУКИ КОРОТКИ", .5, .89, t - BANG - .35, 9.5, { from: BANG + .35, rot: -.02, cols: ["#fff3c4", "#ffb53a", "#c4541a"], side: "#4a1c08" });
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
// Чайка: летит (fold = 0) или сидит, сложив крылья (1)
function gull(m, f, fold = 0) {
    put("ball", mul(m, box(0, .07, 0, .075, .065, .13)), C.white, MAT.cloth);
    put("ball", mul(m, trs(0, .15, .10, 0, 0, 0, .052)), C.white, MAT.cloth);
    put("cone", mul(m, box(0, .145, .14, .020, .09, .020, PI / 2)), C.yellow, MAT.gloss);
    for (const s of [1, -1]) {
        put("ball", mul(m, trs(s * .034, .168, .132, 0, 0, 0, .011)), C.black, MAT.gloss);
        put("slab", mul(m, box(s * lerp(.22, .075, fold), .08 + abs(f) * .10 * (1 - fold), -.02, lerp(.36, .02, fold), lerp(.02, .09, fold), lerp(.13, .20, fold), 0, 0, s * f * (1 - fold))), [.55, .57, .60], MAT.cloth);
    }
}
const CRASH = 5.05, RISE = 9.45;
export const titanic = {
    name: "Айсберг", T: 10.9, cuts: [2.7, 4.75, 6.75],
    signs(g) {
        g.fillStyle = "#f2ead6";
        g.fillRect(0, 0, 512, 128);
        text(g, "МЕСТ НЕТ", 256, 68, 84, "#8f1d12", { fit: 460 });
    },
    cues: [
        [.05, s => { s.wind(2.6); s.epic(2.6); }], [.75, s => s.yeehaw()], [1.75, s => s.squeak(1.2)], [2.75, s => s.bass()], [3.1, s => s.bell()], [3.35, s => s.bell()], [4.02, s => s.scream()], [CRASH, s => { s.boom(1.2); s.crash(); }], [5.3, s => s.crumble(1.3)], [5.8, s => s.screamCrowd(1)], [6.1, s => s.splash()],
        [6.8, s => s.dirge(2.4)], [7.42, s => s.clunk()], [8.3, s => s.bubble(.9)], [9.0, s => s.drip()], [RISE, s => { s.splash(); s.scratch(); }], [10.1, s => s.drip()]
    ],
    draw(t, k) {
        const L = k.chars, slim = 1 - K.view.w; // slim — насколько кадр уже обычного
        const open = { y: -.03, lean: -.06, neck: [0, -.04], head: [0, -.02, 0], jaw: .22, blink: .95, angry: -.4, tail: [0, .3], hl: [.30, .12 + sin(t * 6) * .02, .02], hr: [.30, .12 - sin(t * 6) * .02, .02], palm: [0, -1, 0] };
        if (t < 2.7) {
            /* Нос корабля на закате. Красиво — пока на нос Рекса не сели */
            const sway = trs(0, sin(t * 1.4) * .12, 0, sin(t * 1.4) * .02, 0, sin(t * .9) * .015);
            sea(t, SEA, [.10, .07, .13], .1);
            liner(sway, t);
            for (let i = 0; i < 44; i++) {              // бурун у форштевня
                const s = i % 2 ? 1 : -1, q = (t * .9 + hash(i)) % 1;
                puff([s * (.2 + q * 3.0), SEA + .1 + sin(q * PI) * .7 * hash(i * 3), .4 - q * 5], .35 + q * .6, [1, .84, .78], .5 * (1 - q), PUFF.smoke, i, i);
            }
            const sat = t > 1.70;
            const B = rex(mul(sway, trs(0, 0, -1.75)), act(t, [[-1, .1, { ...open, hl: [.12, -.04, .14], hr: [.12, -.04, .14], blink: 0, jaw: .06 }], [.45, .10, { ...open, y: -.12, hl: [.0, -.10, .22], hr: [.0, -.10, .22], blink: 1, jaw: .02, lean: .08 }], [.62, .14, open], [1.70, .06, { ...open, head: [0, .12, 0], jaw: .05, blink: 1 }], [1.90, .08, { ...open, head: [0, .10, 0], jaw: .05, blink: 0, open: 1, angry: .2, look: [0, .10] }]]), { shades: 0, chain: 1 });
            const spot = at(B.head, [0, .30, .86]), way = seg(t, .9, 1.70);
            gull(sat ? mul(B.head, trs(0, .285, .84, 0, PI + .5 * ease(t, 2.1, 2.2), 0, 1.25)) : trs(...V.mix([2.6, 4.2, 1.6], spot, outC(way)), 0, lerp(-2.2, -PI + .0, way), 0, 1.25), sin(t * 22) * .7, sat ? ease(t, 1.72, 1.9) : 0);
            tile(mul(sway, trs(.78, 0, -2.0, 0, .35)), L[0], act(t, [[-1, .1, { hl: [.10, .10, .30], hr: [-.20, .16, .40], look: [-.15, .15] }], [1.78, .12, { hl: [-.2, .1, .34], hr: [-.2, .1, .34], look: [-.2, .24], blink: .4, squash: .06 }]], TILE), { k: .74, col: C.near });
            for (let i = 0; i < 6; i++) {               // чайки
                const a = t * .5 + i * 1.3;
                gull(trs(cos(a) * (5 + i), 3.4 + sin(a * 2 + i) * .5 + i * .3, -5 + sin(a) * 4, 0, -a, 0, 1.2), sin(t * 9 + i * 2) * .5);
            }
            return { cam: fly(t, [[0, [3.6, .3, 5.4], [0, 1.0, -2], .46, .06], [1.2, [1.9, 1.6, 3.6], [.1, 1.4, -1.8], .40, 0], [2.7, [.9, 1.85, 2.2], [.1, 1.6, -1.7], .38, -.02]]), world: SUNSET, focus: [4.6, .3], post: { bloom: .2, sat: .92 } };
        }
        if (t < 4.75) {
            /* Из темноты выплывает ответ. Плитка уже видит, Рекс — ещё нет */
            const near = lerp(30, 9.5, smooth(seg(t, 2.7, 4.75))), see = smooth(seg(t, 3.92, 4.08));
            sea(t, SEA, [.02, .06, .10]);
            liner(trs(0, 0, 0), t, { mast: 0 });
            berg(trs(3.5 - slim * 3.0, SEA - .2, near + 3.4, 0, PI, 0, 2.7 * K.view.w), k, t);
            // Рекс оборачивается к камере, а за ним — лёд
            const poke = bump(t, 3.42, .16) + bump(t, 3.64, .16);
            rex(trs(-.95, 0, -1.9, 0, lerp(0, PI - .45, see)), act(t, [[-1, .1, { ...open, side: -.05 * poke }], [3.74, .10, { ...open, y: -.05, neck: [0, .04], hl: [.16, 0, .12], hr: [.16, 0, .12] }], [3.92, .10, { y: -.12, neck: [0, .04], head: [0, .08, 0], jaw: .05, open: 1, blink: 0, angry: -1, hl: [.05, .0, .2], hr: [.05, .0, .2] }], [4.22, .08, { y: .02, lean: -.10, neck: [0, .02], head: [sin(t * 34) * .05, .06, 0], jaw: 1, tongue: 1, open: 1, angry: -1, shake: .6, hl: [.26, .22, .06], hr: [.26, .22, .06], tail: [0, .7], fl: [.12, 0, 0, 0], fr: [.12, 0, 0, 0] }]]), { shades: 0, chain: 1 });
            tile(trs(1.0 - .9 * ease(t, 3.25, 3.42) + .7 * ease(t, 3.95, 4.1), 0, -2.7, 0, lerp(0, PI + .5, see)), L[0], act(t, [[-1, .1, { look: [0, .05] }], [2.95, .08, { y: .12, squash: -.12, fear: 1, hl: [.3, .3, .1], hr: [.3, .3, .1] }], [3.25, .10, { twist: -1.0, fear: 1, hl: [-.05, .2 + poke * .1, .30 + poke * .2], hr: [-.05, .2, .30] }], [3.95, .05, tileMoves.panic(t, 0)]], TILE), { k: .74, col: C.near, back: 1 });
            light([0, 3.4, -4.2], [2.8, 2.2, 1.4], 6);
            light([0, 2, near - 6], [.8, 1.8, 2.8], 12);
            for (let i = 0; i < 26; i++) puff([(hash(i) - .5) * 26, SEA + .6 + hash(i * 3) * 2, near - 4 - hash(i * 5) * 8 + sin(t + i) * .5], 2.6, [.30, .42, .58], .13, PUFF.smoke, i, i);
            return { cam: quake(fly(t, [[2.7, [.5, 2.0, -7.0], [0, 2.1, 4], .44, 0], [4.05, [.3, 1.9, -6.3], [.1, 2.3, 4], .44, 0], [4.75, [.1, 1.85, -5.9], [0, 2.4, 4], .44, .04]]), t, .03 * see), world: { ...POLAR, sun: [-.4, .6, -.6], fog: [.05, .09, .17, .022], sh: [[0, 1, -2], 4.4] }, focus: [4.4, .12] };
        }
        if (t < 6.75) {
            /* Бум */
            const f = t - CRASH, tilt = f > 0 ? smooth(seg(f, .30, 1.7)) * .42 : 0, go = min(0, f) * 5.5;
            sea(t, SEA, [.02, .06, .10]);
            const m = mul(trs(0, -tilt * 3.2, go + (f > 0 ? -.4 * Math.exp(-f * 3) : 0)), trs(0, 0, 0, tilt, 0, f > 0 ? sin(f * 5) * .05 * Math.exp(-f) : 0));
            liner(m, t, { dark: f > .9 });
            berg(trs(-4.9, SEA - .5, 3.0, 0, 1.15, f > 0 ? -.04 * smooth(f) : 0, 2.1), k, t);
            put("iceberg", trs(.6, SEA - 1.5, 3.9, 0, 2.7, f > 0 ? -.05 * smooth(f) : 0, .95), ONE, MAT.jelly, BERG); // подводный выступ, в который и врезались
            const slide = f > 0 ? inQ(seg(f, .55, 1.45)) : 0, w = sin(t * 26);
            rex(mul(m, trs(-.4, slide * .4, -2.4 + slide * 2.1, slide * .35)), act(t, [[-1, .1, { y: -.14, lean: .16, blink: 1, jaw: .1, neck: [0, .14], hl: [-.1, .16, .2], hr: [-.1, .16, .2] }], [CRASH, .06, { y: .10, lean: .34, neck: [0, .2], head: [0, .2, 0], jaw: .9, open: 1, angry: -1, hl: [.26, .2, .1], hr: [.26, .2, .1] }], [CRASH + .28, .12, { y: -.05, neck: [0, 0], head: [0, .04, 0], open: 1, angry: -.8, jaw: .04, look: [.1, -.2], hl: [.22, .05, .1], hr: [.22, .05, .1], fl: [.16, 0, .1, 0], fr: [.16, 0, 0, 0] }], [CRASH + .56, .10, { y: -.12, lean: -.30, jaw: 1, tongue: 1, open: 1, angry: -1, neck: [0, -.1], hl: [.26, .20 + w * .08, .1], hr: [.26, .20 - w * .08, .1], fl: [.1, max(0, w) * .16, .34, -.3], fr: [.1, max(0, -w) * .16, .26, -.3], tail: [sin(t * 9) * .4, .5] }]]), { shades: 0, chain: 1 });
            L.forEach((ch, i) => {                      // пассажиры съезжают по палубе, каждый по-своему
                const q = f > 0 ? max(0, f - .40 - hash(i) * .30) : 0, z = -6.4 + (i % 3) * .9 + q * q * 7, fell = z > -.4, p = at(m, [(i % 2 ? 1 : -1) * (.6 + (i % 3) * .4) * (fell ? .5 : 1), 0, min(z, -.4)]);
                const how = !q ? { ...tileMoves.stand(t, i), fear: f > 0 ? 1 : 0 } : i % 3 === 0 ? tileMoves.panic(t, i) : i % 3 === 1 ? { ...TILE, t, y: -.12, lean: -.5, fear: 1, hl: [.2, .5, 0], hr: [.2, .5, 0], fl: [.1, .1, .4, -.8], fr: [.1, .1, .4, -.8] } : { ...TILE, t, lean: .8, y: -.16, fear: 1, hl: [0, .5, .3], hr: [0, .5, .3], fl: [0, .1, -.3, 0], fr: [0, .1, -.3, 0] };
                tile(trs(p[0], p[1] - (fell ? (z + .4) * 1.3 : 0), p[2] + (fell ? (z + .4) * .5 : 0), tilt, sin(i * 5) * .6, fell ? t * 5 : 0), ch, how, { k: .70, seed: i });
            });
            if (f > 0) {
                for (let i = 0; i < 40; i++) {
                    const q = toss([(hash(i) - .5) * 2, -.6 + hash(i * 3) * 2.4, 1.4], [(hash(i * 5) - .5) * 7, 2 + hash(i * 7) * 5, -1.5 - hash(i * 9) * 3.5], f * .8, { floor: SEA, e: 0, g: 7 });
                    if (q[1] > SEA + .01) put("box", box(...q, .22 + hash(i) * .3, .18 + hash(i * 4) * .2, .2, t * 4 + i, i, t * 3), ICE, MAT.jelly, BERG);
                }
                for (let i = 0; i < 30; i++) {
                    const q = f / 1.1;
                    if (q < 1) puff([(hash(i) - .5) * 4 * (.5 + q), -1.2 + hash(i * 3) * 1.4 + q * .4, 1.6 - hash(i * 5) * 1.6 * q], .5 + q * 1.2, [.75, .86, .96], .45 * (1 - q), PUFF.smoke, i, i);
                }
                sparks(f, [0, -.4, .8], 5, { n: 40, seed: 3, size: .09, c: [2, 3.6, 5] });
                for (let i = 0; i < 26; i++) {          // брызги, где нос уходит в воду
                    const q = (t * 1.1 + hash(i)) % 1;
                    puff([(hash(i * 3) - .5) * 6, SEA + sin(q * PI) * 1.4 * tilt * 2, .8 - hash(i * 5) * 4], .4 + q * .6, [.6, .74, .86], .5 * (1 - q) * min(1, tilt * 4), PUFF.smoke, i, i);
                }
            }
            light([1.5, 3.4, -.5], [2.4, 2.6, 3.0], 9);
            return { cam: quake(fly(t, [[4.75, [10.6, 2.0, 5.2], [0, 1.1, 1.5 - slim * 5.6], .45, .03], [CRASH, [10.0, 1.8, 5.2], [0, 1.1, 1.5 - slim * 5.6], .45, 0], [6.75, [9.2, 1.6, 5.4], [0, .7, 1.0 - slim * 5.0], .43, -.08]]), t, .22 * fade(t, CRASH, .6)), world: { ...POLAR, sun: [.55, .6, .5], fog: [.05, .09, .17, .010], sh: [[0, .4, -1.5], 6.4] }, focus: [9, .2], post: { flash: .12 * fade(t, CRASH + .01, .2), ca: 1.5 } };
        }
        /* Мест нет. Рекс благородно тонет… и встаёт: тут по колено */
        const sink = smooth(seg(t, 8.22, 8.86)), rise = back(seg(t, RISE, RISE + .34)), up = t > RISE, bob = sin(t * 1.5) * .05, shiver = sin(t * 46) * .012 * (up ? .4 : 1);
        sea(t, 0, [.015, .055, .09]);
        berg(trs(-4.4, -.6, -17, 0, .22, 0, 1.25), k, t);
        const st = trs(8.2, 4.4 - seg(t, 6.75, 10.4) * 3.4, -20, -PI / 2 + .35, .5, 0, .42);   // лайнер уходит под воду
        put("prow", mul(st, trs(0, 0, 0)), ONE);
        const wave = up ? sin((t - RISE) * 9) * .10 * Math.exp(-(t - RISE) * 2.2) : 0, D = trs(1.02, .08 + bob + wave, .1, bob * .5, -.22, bob * .6 + wave * 1.2);
        put("box", mul(D, box(0, 0, 0, 1.95, .11, 1.25)), lin(0x8a5a30), MAT.wood);
        for (const x of [-.48, .48]) put("box", mul(D, box(x, .05, 0, .72, .05, .92)), lin(0x9a683a), MAT.wood);
        put("ball", mul(D, trs(-.86, .10, .1, 0, 0, 0, .06)), C.gold, MAT.metal);
        const no = back(seg(t, 7.35, 7.55));
        own(() => {
            const legs = { fl: [.05, .10, .44, -1.1], fr: [.05, .10, .44, -1.1], y: -.18 };
            const T = tile(mul(D, trs(.30, .02, -.05, 0, -.12)), L[0], act(t, [[-1, .1, { ...legs, hl: [-.12, -.10, .34], hr: [.10, -.2, .40], look: [-.22, -.02] }], [7.32, .14, { ...legs, hl: [-.12, -.10, .34], hr: [-.04, .12, .40], look: [-.22, -.02], angry: .5 }], [8.35, .20, { ...legs, hl: [-.20, .12, .34], hr: [-.20, .12, .34], look: [-.22, -.14], sad: 1 }], [9.0, .14, { ...legs, hl: [.02, -.10, .3], hr: [.30, .46, .1], sad: .8, look: [-.22, -.16], side: .05 }], [RISE + .10, .06, { ...legs, y: -.06, squash: -.14, hl: [.3, .36, .1], hr: [.3, .36, .1], fear: 1, look: [-.24, .22] }], [RISE + .75, .10, { ...legs, squash: .10, hl: [-.1, -.2, .3], hr: [-.1, -.2, .3], look: [.24, .10], fear: .3 }]], TILE), { k: .82, col: C.near });
            put("tube", mul(T, box(0, -.50, 0, .60, .36, .56)), C.red, MAT.stripes, [5, 0, 0, 0]);      // плед
        });
        if (t > 7.35) {
            const S = mul(D, trs(-.48, .06, .46, -.12, .1));
            put("limb", mul(S, box(0, 0, -.02, .025, .60 * min(1, no), .025)), C.wood, MAT.wood);
            sign(mul(S, box(0, .60 * no, .02, .92, .23, 1)), [0, 0, 512, 128]);
        }
        const y = up ? lerp(-2.75, -.56, rise) : -1.52 + bob * .6 - sink * 1.35, chat = abs(sin(t * 40)) * .14;
        const cold = { neck: [.10, -.04], head: [.20 + shiver * 3, -.02, shiver], jaw: .08 + chat, open: .9, angry: -1, look: [.15, -.05], hl: [.02, .10, .30], hr: [.02, .10, .30], tail: [0, -.3], wag: 0 };
        const stand = { neck: [0, .04], head: [0, .10, 0], jaw: .03, open: .42, angry: .1, look: [0, 0], hl: [.10, -.16, .12], hr: [.10, -.16, .12], tail: [0, .3], fl: [.08, 0, 0, 0], fr: [.08, 0, 0, 0] };
        const B = rex(trs(-1.0 + shiver, y, -.35, 0, .42), act(t, [[-1, .1, cold], [7.12, .16, { ...cold, open: 1, angry: -.8, jaw: .2, neck: [.22, .06], head: [.24, .06, .1], hl: [-.02, .16, .33], hr: [.04, .10, .30] }], [7.60, .10, { ...cold, open: 1, angry: -1, jaw: .02, look: [.2, -.12], neck: [.16, .08], head: [.24, .10, 0] }], [7.96, .16, { ...cold, blink: .75, jaw: .02, neck: [.05, -.16], head: [.05, -.14, -.08] }], [RISE, .02, { ...stand, blink: 1, neck: [0, .1], hl: [.24, 0, .06], hr: [.24, 0, .06] }], [RISE + .42, .10, stand], [RISE + .80, .16, { ...stand, neck: [.42, .06], head: [.50, .12, 0], look: [.12, -.06], angry: .7 }]]), { shades: up ? .82 * rise : 0, chain: 1, tint: [.66, 1.0, 1.35] });
        if (sink < .6 || up) for (const [x, yy, z, l] of [[.10, -.02, 1.02, .22], [-.02, -.02, 1.05, .30], [-.12, -.01, 1.0, .18], [.24, .05, .5, .2]]) put("cone", mul(B.head, box(x, yy, z, .030, l, .030, PI)), ICE, MAT.jelly, BERG);
        const m = at(B.jaw, [0, .1, .9]);
        if (sink < .3) plume(t, m, { n: 9, life: .9, v: [.35, .25, .6], size: .16, spread: .12, c: [.75, .86, .96], a: .35, seed: 5 });
        for (const [x, z, r] of [[-1.0, -.1, .55], [1.02, .1, 1.1]]) for (let i = 0; i < 3; i++) {      // круги на воде
            const q = (t * .35 + i / 3) % 1;
            put("ripple", box(x, .004, z, r + q * .9, 1 - q, r * .8 + q * .9), [.10, .20, .28].map(c => c * (1 - q * .8)), MAT.gloss, [.2, 0, 0, 0]);
        }
        if (sink > .5 && !up) {
            // Очки остались на воде
            put("shades", trs(-.74, .05 + bob * .7, .25, -1.2 + bob, .5 + sin(t) * .1, bob * 2, 1.05), ONE);
            for (let i = 0; i < 16; i++) {
                const q = (t * 1.3 + hash(i)) % 1;
                puff([-.87 + (hash(i * 3) - .5) * .55, .02 + q * .10, .10 + (hash(i * 5) - .5) * .5], .05 + q * .09, [.7, .85, 1], .8 * (1 - q) * (1 - seg(t, 8.9, 9.2)), PUFF.bubble);
            }
        }
        if (up) {
            const f = t - RISE;
            for (let i = 0; i < 46; i++) {              // фонтан и капли с подбородка
                const a = hash(i) * TAU, q = toss([-1 + cos(a) * .4, .05, -.2 + sin(a) * .4], [cos(a) * 1.8, 2 + hash(i * 3) * 2.6, sin(a) * 1.8], f, { floor: -.1, e: 0 });
                if (q[1] > 0) puff(q, .05 + hash(i * 5) * .05, [.7, .88, 1.05], .9, PUFF.drop, 0, 0, .8);
                const b = (t * 1.5 + hash(i * 7)) % 1;
                if (i < 14) puff(add3(at(B.jaw, [(hash(i * 9) - .5) * .3, -.1, .2 + hash(i * 11) * .5]), [0, -b * b * 1.3, 0]), .035, [.7, .88, 1.05], (1 - b) * (1 - f * .4), PUFF.drop, 0, 0, .8);
                if (f < .7 && i < 20) puff([-1 + cos(a) * (.4 + f * 1.4), .10, -.3 + sin(a) * (.4 + f * 1.2)], .25 + f * .5, [.75, .86, .96], .45 * (1 - f / .7), PUFF.smoke, a, i);
            }
        }
        for (let i = 0; i < 40; i++) {                  // снег и льдинки
            const yy = 4 - (t * (.35 + hash(i) * .3) + hash(i * 3) * 4) % 4;
            puff([(hash(i * 5) - .5) * 8 + sin(t + i) * .2, yy, 2.5 - hash(i * 7) * 7], .035, [.8, .9, 1.1], .8, PUFF.glow);
            if (i < 14) put("box", box((hash(i * 9) - .5) * 11, .0 + sin(t * 1.4 + i) * .03, -1.6 - hash(i * 11) * 9, .3 + hash(i) * .5, .16, .3 + hash(i * 2) * .3, 0, i, 0), ICE, MAT.jelly, BERG);
        }
        light([.4, 2.6, 2.6], [1.9, 2.3, 3.0], 6);
        return { cam: fly(t, [[6.75, [.9, 1.15, 4.8], [.12 + slim * .2, .75, 0], .40, .03], [8.2, [.3, .95, 4.1 + slim * 1.6], [.05 + slim * .1, .70, 0], .38, 0], [RISE - .05, [.2, 1.05, 4.2 + slim * 1.6], [.05 + slim * .1, .68, 0], .37, 0], [RISE + .30, [.2, 1.25, 4.9 + slim * 1.2], [.02 + slim * .1, .88, 0], .40, 0], [10.9, [.1, 1.3, 4.7 + slim * 1.2], [.02 + slim * .1, .88, 0], .39, 0]]), world: { ...POLAR, fog: [.05, .09, .17, .016], sh: [[.2, .5, 0], 3.4] }, focus: [4, .45] };
    },
    ink(e, t) {
        e.label("Я КОРОЛЬ СЛОВ!", .72, .14, t - .75, 4.6, { len: .85, tail: -1 });
        e.title("ПРИПЛЫЛИ", .5, .89, t - RISE - .5, 11, { from: RISE + .5, rot: -.02, cols: ["#fff", "#bfe6ff", "#4f9be0"], side: "#10264f" });
    }
};

/* ================= Башня ================= */
const COZY = { ...DAY, sun: [-.50, .66, .56], sunC: [2.4, 1.95, 1.45], up: [.34, .30, .34], dn: [.26, .17, .12], rimA: [.6, .35, .15], rimB: [.15, .25, .45], fog: [.55, .42, .34, .010], sky: { top: lin(0xc9a27a), mid: lin(0xc9a27a), low: lin(0xc9a27a), land: lin(0x8a6040), sun: [.3, .2, .1] }, expo: .84, sh: [[0, 1.2, 0], 4.6], mirror: 0 };
const ROWS = 11, PH = .168, TOP = ROWS * PH, SNEEZE = 6.2;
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
// Любое слово занимает на полке одно и то же место: справа край всегда на .90
const LAST = [.76, TOP + .23, 0];               // куда Рекс несёт последнюю букву — от слова не зависит
function lineup(word) {
    const one = K.layout(word, 1), size = min(.46, 1.66 / one.total), dx = .90 - one.total * size / 2;
    return { size, at: one.at.map(x => x * size + dx) };
}
// Башня из брусков; f — сколько секунд назад на неё чихнули
function stack(t, k, f, sway, hop = () => 0) {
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
    const lay = lineup(k.word), s = lay.size;
    const plank = [w(ROWS), TOP + .035, 0];
    if (f > 0) {
        const q = toss(plank, [-2.6, 3.4, 1.2], f, { floor: .04, e: .2, drag: 1 });
        put("box", box(...q, 1.95, .07, .34, q[1] > .05 ? f * 5 : 0, f > 1 ? 1 : f, q[1] > .05 ? f * 3 : 0), C.white, MAT.gloss);
    } else put("box", box(...plank, 1.95, .07, .34), C.white, MAT.gloss);
    const col = i => [C.red, C.blue, C.yellow, C.teal, C.pink, C.violet, C.ok][i % 7];
    k.chars.forEach((ch, i) => {
        if (i === k.chars.length - 1) return;       // последнюю букву ставит Рекс
        const y = TOP + .07 + s / 2, p = [lay.at[i] + w(ROWS), y, 0];
        if (f > 0) {
            const q = toss(p, [-2.4 + hash(i * 3) * 2.6, 2.6 + hash(i * 5) * 2.6, 2.0 + hash(i * 7) * 2.4], f, { floor: .10, e: .35, drag: 1.1 }), air = q[1] > .102;
            put("@" + ch, mul(trs(...q, air ? f * 6 + i : -PI / 2, air ? f * 3 : (hash(i * 9) - .5) * 1.5, 0, s), box(0, 0, 0, 1, 1, 1.4)), col(i), MAT.gloss);
        } else put("@" + ch, mul(trs(p[0], p[1] + hop(i) * .10, 0, 0, 0, hop(i) * (i % 2 ? .1 : -.1), s), box(0, 0, 0, 1, 1, 1.4)), col(i), MAT.gloss);
    });
    return { spot: [lay.at[lay.at.length - 1], TOP + .07 + s / 2, 0], size: s, col: col(k.chars.length - 1) };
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
const BONK = 8.55, AGAIN = 9.45;
export const tower = {
    name: "Башня", T: 10.8, cuts: [2.6, 4.2, SNEEZE - .12, 7.8],
    cues: [
        [.05, s => s.bossa(2.4)], [.55, s => s.creak(.7)], [1.55, s => s.tick()], [1.85, s => s.tick(true)], [2.08, s => s.clink()], [2.65, s => s.cheer(1.2)], [3.1, s => s.wow()], [4.35, s => s.hm()], [4.72, s => s.gasp()], [5.12, s => s.gasp()], [5.5, s => s.puff()], [5.88, s => s.gasp()],
        [SNEEZE, s => { s.boom(1); s.whoosh(); s.splash(); }], [6.4, s => { s.clatter(); s.crash(); }], [6.95, s => s.clatter()], [7.9, s => s.crumble(.5)], [8.1, s => s.whistleDown(.42)], [BONK, s => s.bonk()], [8.85, s => s.womp()], [9.9, s => s.gasp()], [10.3, s => s.gasp()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, m0 = probe(() => at(rex(trs(0, 0, 0, 0, -PI / 2), { ...CALM, t: 0, ...HOLD }).jaw, [0, .08, .80]));
        const slim = 1 - K.view.w, right = keys => keys.map(([at0, e, q, z, r]) => [at0, [e[0] + slim * 1.2, e[1], e[2] + slim * 1.6], [q[0] + slim * 1.2, q[1], q[2]], z, r]); // на телефоне камера правее и дальше
        const lift = max(.13, LAST[1] - m0[1]), home = [LAST[0] - m0[0], lift, LAST[2] - m0[2]];
        const f = t - SNEEZE, slow = f <= 0 ? 0 : f < 1.65 ? f * .62 : 1.023 + (f - 1.65);
        parlour(t);
        books(home[0], home[2], lift);
        // Башня клонится толчками: качнулась — замерла
        const jolt = max(bump(t, 1.42, .35), 0) - bump(t, 1.80, .30) * .7, sway = f > 0 ? 0 : t < 2.6 ? jolt * .16 : sin(t * 2.6) * .02 + .10 * bump(t, 5.12, .4) + .14 * bump(t, 5.86, .4);
        const S = stack(t, k, slow, sway, i => t > 2.6 && t < 4.2 ? bump((t + i * .13) % .9, 0, .3) : 0);
        const letter = m => put("@" + L[n - 1], mul(m, box(0, 0, 0, S.size, S.size, S.size * 1.4)), S.col, MAT.gloss);
        const crowd = (pose, z = 1.0, out = 0) => own(() => [C.near, C.ok, C.blue, C.pink, C.teal].forEach((col, i) => tile(trs(-2.7 + i * .02 - (i % 2) * .75 - out * (1 + i * .15), 0, z - i * .72, 0, .95 - out * .01), "", pose(i), { k: .58, seed: i, col })));
        if (t < 2.6) {
            /* Последняя буква. Несёт зубами, не дышит */
            const go = .55 * ease(t, .25, .85) + .45 * ease(t, 1.15, 1.90), tr = sin(t * 38) * .008 * (1 - seg(t, 1.95, 2.1)), off = (1 - go) * 1.1, away = ease(t, 2.14, 2.5), loose = t > 2.06;
            const B = rex(trs(home[0] + off * .25 + away * .14, home[1], home[2] + tr, 0, -PI / 2), act(t, [[-1, .1, { ...HOLD, lean: HOLD.lean - off * .14, neck: [0, HOLD.neck[1] - off * .10], jaw: .10, tongue: .1 }], [2.04, .06, { ...HOLD, jaw: .34, open: 1, angry: -.8 }], [2.16, .20, { ...HOLD, lean: -.10, neck: [0, -.10], head: [0, .10, 0], jaw: .04, open: 1, angry: -.8, look: [0, -.1], hl: [.14, .06, .16], hr: [.14, .06, .16] }]]), { shades: 0, chain: 1 });
            const slot = [S.spot[0] + sway, S.spot[1], 0], held = at(B.jaw, [0, .08, .80]);
            if (loose) letter(trs(...slot));
            else letter(trs(...V.mix(held, slot, smooth(seg(t, 1.70, 2.06))), 0, 0, tr * 6));
            for (let i = 0; i < 3; i++) {
                const q = (t * .9 + i / 3) % 1, h = at(B.head, [-.26, .30 - q * .3, .3]);
                puff(h, .07, [.7, .88, 1.1], 1 - q, PUFF.drop, 0, 0, .8);
            }
            crowd(i => [{ ...TILE, t, look: [.1, .22], hl: [-.14, .22, .34], hr: [-.14, .22, .34], fear: 1 }, { ...TILE, t, blink: bump(t, 1.4, .5) > .1 ? 1 : 0, look: [.1, .2], fear: .7, hl: [-.2, .36, .2], hr: [-.2, .36, .2] }, { ...TILE, t, side: jolt * .3, look: [.1, .22], fear: 1, hl: [.3, .1, 0], hr: [.3, .1, 0] }][i % 3]);
            return { cam: fly(t, right([[0, [-1.5, 1.2, 5.6], [.35, 1.35, 0], .42, .04], [1.5, [-.3, 1.95, 4.2], [.50, 1.95, 0], .37, 0], [2.6, [-.5, 2.0, 4.6], [.40, 1.85, 0], .38, 0]])), world: COZY, focus: [4.4, .6] };
        }
        letter(slow > 0 ? trs(...(t < 7.8 ? toss([S.spot[0], S.spot[1], 0], [.35, 7.4, .3], slow, { floor: 20, drag: .5 }) : [0, -9, 0]), slow * 5, slow * 3, 0) : trs(S.spot[0] + sway, S.spot[1], 0));
        const facing = at0 => trs(home[0] + .15, home[1], home[2], 0, -PI / 2 + at0);
        if (t < 4.2) {
            /* Готово! Пушинка уже в пути */
            const u = seg(t, 2.6, 4.2), h = bump((t - 2.95) % .52, 0, .34) * (t > 2.95 && t < 4.0 ? 1 : 0);
            rex(facing(ease(t, 2.6, 2.85) * 1.0), act(t, [[-1, .1, { y: -.10, open: 1, angry: -.8, jaw: .04, hl: [.10, .04, .2], hr: [.10, .04, .2] }], [2.90, .10, { y: -.06 + h * .16, lean: -.06, head: [0, .10, h * .14], jaw: .35 + h * .3, open: .55, blink: .3, tail: [h * .7, .5], hl: [.12, .10 + h * .08, .18], hr: [.12, .10 + h * .08, .18] }], [4.0, .12, { neck: [-.10, -.08], head: [-.10, -.02, 0], open: 1, angry: -.3, jaw: .06, look: [-.1, .2] }]]), { shades: 0, chain: 1 });
            crowd(i => i % 2 ? tileMoves.dance(t * 1.1, i) : tileMoves.cheer(t, i));
            feather([lerp(-1.4, .5, u) + sin(t * 4) * .3, lerp(3.2, 2.75, u) + sin(t * 3) * .10, .9], t);
            return { cam: fly(t, right([[2.6, [-1.4, 1.6, 5.8], [.35, 1.5, 0], .42, -.02], [4.2, [-.9, 1.9, 5.0], [.45, 1.8, 0], .40, 0]])), world: COZY, focus: [5, .35] };
        }
        if (t < SNEEZE - .12) {
            /* А… а… фух */
            const inh = [[4.68, .22, .5], [5.10, .28, 1]].reduce((a, [q, d, v]) => lerp(a, v, smooth(seg(t, q, q + d))), 0) * (1 - smooth(seg(t, 5.46, 5.58))) + smooth(seg(t, 5.86, 6.02));
            const suck = { lean: -.16, neck: [0, -.18], head: [0, -.16, sin(t * 30) * .03], jaw: .6, blink: .72, open: 1, angry: -.9, hl: [.18, .14, .16], hr: [.18, .14, .16], tail: [0, .5] };
            const B = rex(facing(.62), act(t, [[-1, .1, { y: -.03, open: .8, look: [0, .15], neck: [0, .02] }], [4.50, .10, { open: 1, angry: -.3, look: [.22, .12], head: [0, .12, 0], jaw: .02 }], [4.68, .20, { ...suck, lean: -.06, neck: [0, -.06], head: [0, 0, 0], jaw: .35, blink: .4 }], [5.10, .26, suck], [5.40, .04, { ...suck, shake: .6 }], [5.50, .14, { y: -.10, neck: [0, .14], head: [0, .20, .10], jaw: .10, blink: .8, open: .5, angry: -.6, hl: [.06, -.18, .16], hr: [.06, -.18, .16] }], [5.80, .05, { neck: [0, .04], head: [0, .10, 0], open: 1, angry: -1, blink: 0, jaw: .02 }], [5.88, .12, { ...suck, shake: 1 }]]), { shades: 0, chain: 1 });
            const nose = at(B.head, [.02, .33, .96]);
            feather(t < 4.52 ? V.mix([nose[0] - .5, nose[1] + .6, nose[2] + .3], nose, ease(t, 4.2, 4.52)) : add3(nose, [0, .03 + sin(t * 26) * .02 * inh, 0]), t, .8);
            // Камера стоит: лицо не должно убегать из кадра
            const h = [home[0] + .02, home[1] + 2.12, .22];
            return { cam: quake(fly(t, [[4.2, [h[0] - 2.2, h[1] + .20, 3.3], [h[0] - .18, h[1] + .02, h[2]], .34, .02], [SNEEZE, [h[0] - 2.0, h[1] + .15, 2.9], [h[0] - .16, h[1] + .04, h[2]], .32, -.02]]), t, .012 * inh), world: { ...COZY, sh: [[h[0], h[1] - .5, h[2]], 2.6] }, focus: [3.2, .7] };
        }
        const boo = f > 0 ? Math.exp(-f * 2.6) : 0;
        if (t < 7.8) {
            /* АПЧХИ */
            const B = rex(trs(home[0] + .15 + boo * .22, home[1], home[2], 0, -PI / 2 + .20), act(t, [[-1, .1, { lean: -.20, neck: [0, -.22], head: [0, -.24, 0], jaw: .8, blink: 1, angry: -1, hl: [.18, .16, .14], hr: [.18, .16, .14] }], [SNEEZE - .01, .06, { y: -.14, lean: .52, bend: .12, neck: [0, .08], head: [0, .04, 0], jaw: 1, tongue: 1, blink: 1, angry: 1, shake: .8, tail: [0, 1.0], hl: [.24, -.04, -.10], hr: [.24, -.04, -.10], fr: [.08, .10, -.40, .5] }], [SNEEZE + .55, .20, { y: -.05, neck: [0, .08], head: [0, .12, .06], jaw: .10, blink: .85, open: .8, hl: [.06, -.10, .2], hr: [.06, -.10, .2] }], [SNEEZE + .98, .07, { y: -.05, neck: [0, 0], head: [0, .06, 0], jaw: .35, open: 1, angry: -1, hl: [-.02, .10, .26], hr: [-.02, .10, .26] }]]), { shades: 0, chain: 1 });
            const m = at(B.jaw, [0, .15, .8]);
            if (f > 0) {
                for (let i = 0; i < 70; i++) {
                    const q = slow * (2.2 + hash(i) * 5), a = (hash(i * 3) - .5) * .9, b = (hash(i * 5) - .5) * .9;
                    if (q < 6) puff([m[0] - q, m[1] - .05 + q * a - slow * slow * 1.2, m[2] + q * b], .035 + hash(i * 7) * .05, [.75, .92, 1.1], .9 * (1 - q / 6), PUFF.drop, 0, 0, .8);
                }
                for (let i = 0; i < 26; i++) {
                    const q = slow * (1.6 + hash(i) * 3);
                    if (q < 5) puff([m[0] - q, m[1] + (hash(i * 3) - .5) * q * .7, m[2] + (hash(i * 5) - .5) * q * .7], .3 + q * .30, [.85, .90, .95], .26 * (1 - q / 5), PUFF.smoke, i, i);
                }
                for (let i = 0; i < 22; i++) {
                    const q = seg(f, 0, .5);
                    if (q < 1) puff([m[0] - q * (3 + hash(i) * 3), m[1] + (hash(i * 3) - .5) * 2.4 * q, m[2] + (hash(i * 7) - .5) * 2.4 * q], .5, [.95, 1, 1.1], .5 * (1 - q), PUFF.spark, 0, 0, .05);
                }
            }
            crowd(i => f > .12 + i * .04 ? { ...tileMoves.fly(t, i), x: -min(2.4, slow * 3), y: sin(min(1, slow * 1.2) * PI) * (.6 + (i % 3) * .25), side: slow * (4 + i % 3) } : { ...TILE, t, fear: 1, hl: [-.1, .2, .3], hr: [-.1, .2, .3], look: [.1, .2] });
            return { cam: quake(fly(t, right([[SNEEZE - .12, [-.8, 1.7, 5.6], [.15, 1.55, 0], .42, .06], [SNEEZE + .15, [-1.1, 1.6, 6.0], [-.15, 1.35, 0], .45, 0], [7.8, [-1.2, 1.5, 6.0], [0, 1.2, 0], .44, -.05]])), t, .16 * boo), world: COZY, focus: [5.8, .3], post: { ring: [.60, .58, f * 1.3, f > 0 ? max(0, 1 - f * 1.6) : 0], ca: 1 + boo * 1.4 } };
        }
        /* Тишина. Последняя буква — на голову. И пушинка вернулась */
        const bonk = t - BONK, held = { y: -.10, neck: [0, .08], head: [0, .14, sin(t * 1.4) * .03], open: .5, angry: -.9, jaw: .02, look: [0, -.1], hl: [-.04, -.20, .18], hr: [-.04, -.20, .18], tail: [0, -.1] };
        const B = rex(facing(1.15), act(t, [[-1, .1, { neck: [-.22, .12], head: [-.30, .14, 0], open: 1, angry: -1, jaw: .06, look: [0, -.1], hl: [-.02, -.10, .24], hr: [-.02, -.10, .24] }], [8.14, .14, { neck: [0, -.06], head: [0, -.04, .06], open: 1, angry: -.6, jaw: .05, look: [0, .25], hl: [.04, -.06, .22], hr: [.04, -.06, .22] }], [BONK, .05, { ...held, y: -.24, neck: [0, .30], head: [0, .26, 0], blink: 1, hl: [.2, -.1, .1], hr: [.2, -.1, .1] }], [BONK + .22, .16, held], [AGAIN, .08, { ...held, open: 1, angry: -.5, look: [.22, .14], head: [0, .10, 0] }], [9.86, .20, { ...held, lean: -.08, neck: [0, -.04], head: [0, .02, 0], jaw: .35, blink: .5, open: 1, hl: [.12, .06, .18], hr: [.12, .06, .18] }], [10.26, .20, { ...held, y: -.02, lean: -.16, neck: [0, -.14], head: [0, -.08, 0], jaw: .7, blink: .7, open: 1, shake: .8, hl: [.2, .16, .14], hr: [.2, .16, .14], tail: [0, .5] }]]), { shades: null, chain: 1 });
        const top = at(B.head, [0, .52, .06]), sit = S.size * .5 - .04;
        if (t > 8.0) put("@" + L[n - 1], mul(bonk < 0 ? trs(top[0], top[1] + sit + inQ(-bonk / .5) * 3.0, top[2], 0, t * 6, 0, S.size) : mul(B.head, trs(0, .50 + sit + .14 * bump(bonk, .04, .24), .06, 0, .25, .16 * sin(bonk * 14) * Math.exp(-bonk * 3), S.size / 1.06)), box(0, 0, 0, 1, 1, 1.4)), S.col, MAT.gloss);
        const nose = at(B.head, [.02, .33, .96]);
        if (t > 8.7) feather(t < AGAIN ? add3(V.mix([nose[0] - .7, nose[1] + 1.5, nose[2] + .1], nose, outC(seg(t, 8.7, AGAIN))), [sin(t * 7) * .22 * (1 - seg(t, 8.7, AGAIN)), 0, 0]) : add3(nose, [0, .03, 0]), t, .8);
        const flee = max(0, t - 10.0);              // плитки поняли первыми
        crowd(i => flee > i * .05 ? tileMoves.panic(t, i) : t > AGAIN + .15 ? { ...TILE, t, fear: 1, squash: -.10, look: [.2, .2], hl: [-.1, .2, .3], hr: [-.1, .2, .3] } : { ...TILE, t, y: -.30, fl: [.1, .2, .4, -1], fr: [.1, .2, .4, -1], sad: 1, blink: i === 2 ? .8 : 0, look: [sin(t * 3 + i) * .2, .1], hl: [.2, -.3, .1], hr: [.2, -.3, .1] }, .9, flee * 3.4);
        for (let i = 0; i < 24; i++) {
            const q = seg(t, 7.8, 9.0);
            puff([-1.4 + (hash(i) - .5) * 5, .2 + hash(i * 3) * .7 + q * .4, (hash(i * 5) - .5) * 3], .5 + q * .6, [.70, .62, .54], .24 * (1 - q), PUFF.smoke, i + t * .2, i);
        }
        return { cam: quake(fly(t, right([[7.8, [-1.0, 1.7, 6.2], [-.1, 1.35, 0], .42, .03], [BONK, [-.3, 1.95, 5.4], [.45, 1.75, 0], .39, 0], [AGAIN, [-.2, 2.05, 5.0], [.60, 1.90, 0], .37, 0], [10.8, [0, 2.1, 4.8], [.75, 2.0, 0], .39, 0]])), t, .05 * fade(t, BONK, .3)), world: COZY, focus: [5.0, .4] };
    },
    ink(e, t) {
        e.label("А… а…", .28, .22, t - 4.74, 5, { len: .66, tail: 1 });
        e.label("Фух", .28, .22, t - 5.52, 5, { len: .30, tail: 1 });
        e.title("АПЧХИ!", .5, .86, t - SNEEZE - .02, 13, { from: SNEEZE + .02, out: 7.6, rot: -.04, cols: ["#fff", "#c9f2ff", "#53b7e8"], side: "#123a5e" });
        e.title("БУДЬ ЗДОРОВ!", .5, .89, t - BONK - .22, 10, { from: BONK + .22, out: 9.75, rot: -.02 });
        e.label("А… а…", .24, .22, t - 9.92, 5.5, { tail: 1 });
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
