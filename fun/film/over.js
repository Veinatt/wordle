/* Трёхмерные приколы поверх игры. Плоскость z = 0 совпадает с экраном, по высоте на ней помещается VIEW метров.
   Каждый прикол двигает и модели, и настоящие доску с клавишами: G — ручки игры из fun/hard.js */
import { rex, limb, cat, crab, present } from "./actors.js";
import { rexMoves as R, mix } from "./moves.js";
import { blast, sparks, plume, probe, pane } from "./scene.js";
import { racer } from "./triumph.js";
import { saucer } from "./doom.js";
import { baked } from "./baked.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, put, light, puff, PUFF, beam, toss, tile, tileMoves, sign, text } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;

const VIEW = 6, TAN = .34, DIST = VIEW / 2 / TAN;
export const EYE = { e: [0, 0, DIST], t: [0, 0, 0], z: TAN, r: 0 };
export const LAMP = { sun: [-.45, .75, .62], sunC: [2.4, 2.2, 1.9], up: [.42, .46, .60], dn: [.28, .22, .19], rimA: [.7, .4, .15], rimB: [.12, .30, .55], fog: [0, 0, 0, 0], sh: [[0, 0, 0], 4.6], expo: .92 };

// u — метров в пикселе; at — точка экрана на глубине z (к зрителю — плюс)
export function screen(W, H) {
    const u = VIEW / H;
    return { W, H, u, w: W * u, at: (x, y, z = 0) => [(x - W / 2) * u * (1 - z / DIST), (H / 2 - y) * u * (1 - z / DIST), z] };
}

const KEY = lin(0x3a413a), DUST = [.46, .43, .39];
// На узком экране взрывы меньше, иначе они закрывают всё
const fit = S => min(1, .25 + S.w / 8);
const spring = d => d <= 0 || d > 1.1 ? 0 : Math.exp(-d * 5) * sin(d * 25);
const elastic = p => p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * sin((p * 9 - .75) * TAU / 3) + 1;

// Тарелка из Blender: обшивка с панелями, под колпаком двое пилотов. panic — перегруз
function craft(m, q, panic) {
    if (!baked.ready) return saucer(m, q, panic);
    put("ufo", m);
    for (const s of [1, -1]) put("pilot", mul(m, trs(s * .33, .33 + abs(sin(q * (panic ? 19 : 5) + s)) * .03, .12, 0, s * (panic ? sin(q * 9) * .5 : .18 + sin(q * 1.7) * .2), sin(q * (panic ? 23 : 3) + s) * .10, .66)));
    pane("ball", mul(m, box(0, .42, 0, .84, .82, .84)), [.45, .85, 1], [0, 0, 0, .07], MAT.gloss);
    for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU, on = panic ? down(q * 8 + i) % 2 : (i + down(q * 9)) % 4 === 0;
        put("ball", mul(m, trs(cos(a) * 2.10, .04, sin(a) * 2.10, 0, 0, 0, .062)), panic ? [1, .08, .04] : i % 2 ? [.3, 1, .55] : [1, .75, .2], MAT.glow, [on ? 5 : .9, 0, 0, 0]);
    }
}
// Осколок льда; до загрузки моделей — брусок
const shard = (i, p, s, a, b, c) => baked.ready ? put("shard" + (1 + i % 3), trs(...p, a, b, c, s * 1.5), [.62, .88, 1], MAT.gloss) : put("box", box(...p, s, s * .8, s * .6, a, b, c), [.62, .88, 1], MAT.gloss);

// Взрыв на месте клетки или клавиши. kind: hit — печать, correct, present, absent — открытие буквы
export function bang(S, q, x, y, r, seed, kind = "hit") {
    const p = S.at(x, y, .1), size = r * S.u;
    if (kind === "absent") {
        for (let i = 0; i < 9; i++) {
            const a = i / 9 * TAU + seed, d = size * (.4 + outC(q / .5) * .7);
            puff([p[0] + cos(a) * d, p[1] + sin(a) * d + q * size, p[2]], size * (.7 + q), [.16, .16, .17], .8 * max(0, 1 - q / .8), PUFF.smoke, a, i + seed);
        }
        return;
    }
    const c = { correct: [1.2, 5, 1.1], present: [6, 3.6, .5] }[kind] || [6, 2.6, .7];
    blast(q * 1.5, p, size * (kind === "hit" ? .75 : 1.05), { seed, n: 15, sparks: 0, ring: kind === "hit" ? 0 : 1, smoke: kind === "correct" ? [.12, .20, .10] : undefined });
    sparks(q, p, size * 3, { seed: seed + 9, n: kind === "hit" ? 12 : 22, c, size: size * .16, g: 5 });
}

// Осколки стекла: из удара в стороны и к зрителю, а при fall весь экран осыпается вниз
export function chips(S, q, x, y, r, seed, n = 16, fall = false) {
    if (!baked.ready) return;
    const c = S.at(x, y, .3), R = r * S.u, u = Math.sqrt(R);
    for (let i = 0; i < n; i++) {
        const h = hash(seed + i * 1.7), g = hash(seed + i * 3.1), e = hash(seed + i * 5.3), a = i / n * TAU + h, d = max(0, q - (fall ? g * .22 : 0));
        const from = fall ? [c[0] + (h - .5) * R * 2, c[1] + (e - .5) * R * 2, c[2]] : [c[0] + cos(a) * R * .10, c[1] + sin(a) * R * .10, c[2]];
        const v = fall ? [(h - .5) * 1.2, .3 * e, .8 + e * 1.6] : [cos(a) * (.7 + g * 2.0) * u, (sin(a) * (.6 + e * 1.4) + 1.1) * u, (.6 + g * 1.8) * u];
        const p = toss(from, v, d, { g: fall ? 9 : 6.5, floor: -30 }), s = R * (fall ? .06 + e * e * .15 : .07 + g * g * .17), left = 1 - seg(q, 1.0, 1.35);
        const m = trs(...p, d * (4 + g * 9) + i, d * (3 + e * 8) + h * 6, d * (h - .5) * 9 + i, s * left);
        if (left > 0) pane("splinter" + (1 + i % 3), m, [1.9, 1.9, 1.9], [0, 0, 0, .72], MAT.gloss);
    }
}

export const tricks = G => {
    const A = G.A, some = (list, n) => [...list].sort(() => Math.random() - .5).slice(0, n);
    // Кто побежит: буквы последнего слова, а если его ещё нет — клавиши
    const crew = n => {
        const row = G.lastRow();
        return (row.length ? row : some(G.keys().filter(k => k.ch), 5).map(k => ({ ...k, el: () => k.el }))).slice(0, n);
    };
    const place = (S, x, y, z, m) => {
        const p = S.at(x, y, z);
        return [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
    };
    const dust = (S, d, x, y, w, n = 20, c = DUST) => {
        if (d <= 0 || d > 1.2) return;
        for (let i = 0; i < n; i++) {
            const s = i % 2 ? 1 : -1, h = hash(i * 3.1 + x), v = outC(d / .9) * (.35 + h), p = S.at(x + s * w * (.35 + v * .7), y - hash(i * 7) * w * .12 * (1 + d * 2), .3 + h);
            puff(p, w * S.u * (.12 + d * .16) * (.6 + h), c, .75 * (1 - d / 1.2) ** 1.3, PUFF.smoke, h * TAU + d, i);
        }
    };

    return {
        /* Гигантская лапа топчет доску */
        stomp() {
            const b = G.box(G.board), base = b.y + b.h / 2, hits = [.85, 1.9, 2.95], rest = b.h * 1.25, side = [-.14, .16, 0], last = hits[2];
            const sole = q => {
                const i = hits.findIndex(h => q < h + .66), top = base + G.H * .25;
                if (i < 0) return lerp(rest, top, inQ(seg(q, last + .66, last + 1.1)));
                const h = hits[i];
                if (q < h - .22) return i ? rest : lerp(top, rest, smooth(seg(q, h - .85, h - .3)));
                if (q < h) return rest * (1 - inQ(seg(q, h - .22, h)));
                return rest * smooth(seg(q, h + .32, h + .66));
            };
            const spot = q => {
                const i = max(0, hits.findIndex(h => q < h + .66)), j = q > last + .6 ? 2 : i;
                return b.x + b.w * lerp(side[max(0, j - 1)], side[j], j ? smooth(seg(q, hits[j - 1] + .4, hits[j] - .25)) : 1);
            };
            return {
                title: "ТОП-ТОП!", T: last + 1.3,
                cues: hits.map((h, i) => [h, () => {
                    A.stomp();
                    G.shake(26);
                    G.kick(b.x, base, 70);
                    if (i < 2) G.crack(b.x + b.w * side[i], base - b.h * .3, b.w * .8);
                }]),
                frame(q) {
                    const k = clamp(sole(q) / b.h, .10, 1), bounce = hits.reduce((s, h) => s + spring(q - h - .56) * .16, 0), sy = k < 1 ? k : 1 + bounce;
                    G.put(G.board, { sy, sx: 1 + (1 - sy) * .10, y: b.h * (1 - sy) / 2 });
                },
                scene(q, S) {
                    const x = spot(q), y = base - sole(q), size = min(5.6, b.w * .98 * S.u / .40), T = mul(trs(...S.at(x, y, .25)), trs(0, 0, 0, clamp(sole(q) / rest) * -.22, .12, 0, size));
                    if (baked.ready) {
                        put("bigFoot", mul(T, trs(0, 0, 0, 0, 0, 0, .1)));
                        put("ham", limb(at(T, [0, 1.45, -.20]), at(T, [0, .55, -.085]), .165 * size), C.rex, MAT.scales);
                        hits.forEach(h => dust(S, q - h, x, base, b.w));
                        return;
                    }
                    put("rexFoot", T);
                    const ankle = at(T, [0, .19, -.03]), knee = at(T, [.03, .70, .06]);
                    put("ham", limb(knee, ankle, .16 * size), C.rex, MAT.scales);
                    put("ham", limb(at(T, [0, 1.35, -.35]), knee, .26 * size), C.rex, MAT.scales);
                    hits.forEach(h => dust(S, q - h, x, base, b.w));
                }
            };
        },

        /* Рекс ест клавиши. Пока клавиша у него в животе, её буквы нет */
        eat() {
            let q0 = 0, asked = null;
            const prey = some(G.keys().filter(k => k.ch), 5), big = prey[0].w, bites = prey.map((k, i) => ({ ...k, t: 1.15 + i * .68 })), last = bites[4].t, T = last + 2.7, home = [G.W + big * 9, bites[0].y], spat = i => T - .75 + i * .1;
            const mouth = q => {
                let from = home, a = .1, to = bites[0], b = bites[0].t - .12;
                bites.forEach((k, i) => {
                    if (q < k.t + .2) return;
                    from = [k.x, k.y];
                    a = k.t + .2;
                    to = bites[i + 1] || { x: G.W - big * 3.4, y: k.y - big };
                    b = bites[i + 1] ? bites[i + 1].t - .12 : last + .8;
                });
                if (q > last + 1.7) [from, a, to, b] = [[G.W - big * 3.4, bites[4].y - big], last + 1.7, { x: home[0], y: home[1] }, T - .1];
                const e = smooth(seg(q, a, b));
                return [lerp(from[0], to.x, e), lerp(from[1], to.y, e) - sin(e * PI) * big * .7];
            };
            const burp = q => seg(q, last + .95, last + 1.05) * (1 - seg(q, last + 1.5, last + 1.7));
            return {
                title: "РЕКС ПРОГОЛОДАЛСЯ", T,
                cues: [[.3, A.grunt], ...bites.map(k => [k.t, () => {
                    A.chomp();
                    G.shake(10);
                    G.kick(k.x, k.y, 26);
                }]), [last + .95, A.burp], ...bites.map((k, i) => [spat(i), A.pop])],
                eats(name) {
                    const k = bites.find((b, i) => b.el.dataset.key === name && q0 >= b.t && q0 < spat(i));
                    if (!k) return false;
                    asked = { ch: k.ch, t: q0 };
                    A.grunt();
                    return true;
                },
                frame(q) {
                    q0 = q;
                    bites.forEach((k, i) => {
                        const b = spat(i);
                        if (q >= k.t) G.put(k.el, q < b ? { o: 0 } : { s: elastic(seg(q, b, b + .5)) });
                        else if (q > k.t - .5) G.put(k.el, { x: sin(q * 70) * 2.5, y: cos(q * 83) * 2, s: .94 });
                    });
                },
                scene(q, S) {
                    const [x, y] = mouth(q), size = clamp(big * S.u * 2.7 / .5, .8, 1.9), yaw = -1.12, open = max(burp(q), ...bites.map(k => seg(q, k.t - .42, k.t - .12) * (1 - seg(q, k.t - .05, k.t + .03)))), chew = bites.some(k => q > k.t && q < k.t + .5) ? abs(sin(q * 17)) * .16 : 0;
                    const pose = { ...R.walk(q * 5, .6), t: q, lean: .34, neck: [0, .02], head: [burp(q) * .5, .10 - burp(q) * .5 + open * -.12, sin(q * 3) * .05], jaw: max(open, chew), tongue: burp(q), look: [0, -.1], open: .5 + open * .5, blink: burp(q) > .4 ? 1 : 0 }, o = { shades: 0, chain: 1 };
                    const B = probe(() => rex(trs(0, 0, 0, 0, yaw, 0, size), pose, o)), D = rex(trs(...place(S, x, y, .5, at(B.jaw, [0, .08, .72])), 0, yaw, 0, size), pose, o);
                    bites.forEach((k, i) => {
                        const d = q - k.t, p = S.at(k.x, k.y, .5), w = k.w * S.u;
                        if (d <= 0 || d > 1.3) return;
                        for (let j = 0; j < 8; j++) {
                            const h = j * 2.4 + i, f = toss(p, [cos(h) * 1.6, 1.6 + hash(h) * 2, .4 + hash(h * 3) * 1.4], d, { g: 9, floor: -9 }), s = w * (.12 + hash(h * 5) * .16);
                            baked.ready ? put("shard" + (1 + j % 3), trs(...f, d * 9 + j, d * 7, j, s * 2.8), KEY.map(v => v * 3.2), MAT.gloss) : put("box", box(...f, s, s * .8, s * .6, d * 9 + j, d * 7, j), KEY, MAT.gloss);
                        }
                        put("@" + k.ch, trs(...toss(p, [-1.1, 2.6, 1.2], d, { g: 9, floor: -9 }), d * 5, d * 4, d * 6, w * .6), C.white, MAT.gloss);
                    });
                    if (burp(q) > .2) {
                        const m = at(D.jaw, [0, .12, .9]), d = q - last - .95;
                        for (let i = 0; i < 12; i++) puff([m[0] - d * (1 + hash(i)) * 1.6, m[1] + (hash(i * 3) - .4) * d * 1.8, m[2] + d * hash(i * 7)], .16 + d * .7, [.30, .46, .16], .5 * (1 - d / 1), PUFF.smoke, i, i);
                    }
                },
                draw(g, q, W) {
                    if (!asked || q - asked.t > 1.2) return;
                    const [x, y] = mouth(q);
                    G.bubble(g, `ВКУСНАЯ «${asked.ch}»`, clamp(x - big, 120, W - 120), max(46, y - big * 6), seg(q, asked.t, asked.t + .25));
                }
            };
        },

        /* Рёв в лицо: клавиши и доску сдувает */
        roar() {
            const keys = G.keys(), b = G.box(G.board), cx = G.W / 2, cy = G.H * .5, a = 1.25, z = 3.05;
            const force = q => ease(q, a, a + .16) * (1 - ease(q, z, z + .4));
            return {
                title: "", T: 4.6,
                cues: [[.05, A.stomp], [.55, A.stomp], [.8, A.gasp], [a, () => {
                    A.roar(1.35);
                    G.crack(cx, cy, min(G.W, G.H) * .7);
                }], [z + .5, A.slurp]],
                frame(q) {
                    const k = force(q), off = spring((q - z - .2) * .8) * .5;
                    if (k > .02) G.shake(20 * k);
                    if (k + abs(off) < .01) return;
                    G.put(G.board, { s: 1 - .13 * k + off * .06, y: -30 * k, r: sin(q * 31) * 2.6 * k });
                    keys.forEach((n, i) => {
                        const dx = (n.x - cx) / G.W, blow = k * (1 + sin(q * 40 + i) * .15) - off * .3;
                        G.put(n.el, { x: dx * 230 * blow, y: (26 + hash(i) * 60) * blow, r: (hash(i * 3) - .5) * 70 * blow + dx * 40 * blow });
                    });
                },
                scene(q, S) {
                    const k = force(q), inn = smooth(seg(q, .7, 1.2)) * (1 - seg(q, a, a + .1)), up = back(seg(q, 0, .6)) - 1.6 * inQ(seg(q, 4.0, 4.6)), size = min(4.4, S.w * .66 / .62);
                    const pose = { t: q, neck: [0, .05 - inn * .1 + k * .06], head: [sin(q * 23) * .05 * k, -.02 - inn * .24 - k * .16, sin(q * 3) * .06], jaw: .04 + k * .96, tongue: k * .9 + seg(q, z + .5, z + .7) * (1 - seg(q, z + .95, z + 1.1)) * .6, blink: inn * .7, open: .7, angry: 1, shake: k * 1.2 }, o = { shades: 0, chain: 1 };
                    const root = [0, 0, 0, 0, 0, 0, size], B = probe(() => rex(trs(...root), pose, o)), p = place(S, cx, cy + G.H * (.02 + (1 - up) * .95), .4 + k * .7, at(B.head, [0, .02, .5])), D = rex(trs(...p, 0, 0, 0, size), pose, o), m = at(D.jaw, [0, .15, .55]);
                    if (k > .05) for (let i = 0; i < 46; i++) {     // ветер из пасти
                        const f = (hash(i * 3) + q * 2.1) % 1, g = i * 2.39996, d = .5 + f * 4.6;
                        puff([m[0] + cos(g) * d, m[1] + sin(g) * d * .8, m[2] + .4 + f * 1.6], .9 + f * .8, [.86, .92, 1], .55 * k * sin(f * PI), PUFF.spark, g - PI / 2, 0, .035);
                    }
                    if (k > .1) for (let i = 0; i < 26; i++) {      // слюни
                        const f = (hash(i * 5) + q * 1.7) % 1, g = hash(i * 7) * TAU, d = f * (1.2 + hash(i) * 2.6);
                        puff([m[0] + cos(g) * d, m[1] + sin(g) * d - f * f * .8, m[2] + f * 3], .07 + hash(i) * .09, [.8, .92, 1], .8 * k, PUFF.drop, 0, 0, .7);
                    }
                    for (let i = 0; i < 11; i++) {                    // и на стекле
                        const d = q - a - .25 - hash(i) * 1.2;
                        if (d <= 0) continue;
                        const x = G.W * (.08 + hash(i * 3 + 1) * .84), y = G.H * (.12 + hash(i * 5 + 2) * .6) + d * d * 26 * (.4 + hash(i));
                        puff(S.at(x, y, 2.2), (.12 + hash(i * 9) * .10) * min(1, d * 9), [.75, .88, 1], .75 * (1 - seg(q, 4.0, 4.6)), PUFF.drop, 0, 0, .75 + min(.4, d * .2));
                    }
                    if (baked.ready) for (let i = 0; i < 5; i++) {   // из пасти вылетает всё, что он съел
                        const d = q - a - .15 - i * .30;
                        if (d > 0 && d < 1.1) put(["duck", "roadCone", "brain", "mug", "duck"][i], trs(m[0] + (hash(i * 3) - .5) * d * 5, m[1] + d * (1.6 - i * .5) - d * d * 1.2, m[2] + d * 3.4, d * 7 + i, d * 5, d * 6, .26));
                    }
                    light(add3(m, [0, .5, 2]), [2.4, 1.6, 1.2], 6);
                }
            };
        },

        /* Метеоритный дождь */
        meteors() {
            const b = G.box(G.board), hits = Array.from({ length: 8 }, (_, i) => ({ t: 1.0 + i * .46, x: G.W / 2 + (G.rand(-.5, .5)) * min(G.W * .9, b.w * 2.4), y: G.rand(.16, .92) * G.H, s: G.rand(.32, .62), seed: i * 31 + 5 }));
            hits[2].x = b.x;
            hits[2].y = b.y;
            return {
                title: "МЕТЕОРИТЫ!", T: 5.6,
                cues: hits.flatMap(h => [[h.t - .55, () => A.whistleDown(.5)], [h.t, () => {
                    A.boom(.7 + h.s * .5);
                    G.shake(14 + h.s * 14);
                    G.kick(h.x, h.y, 60 + h.s * 70);
                    if (h.s > .42) G.crack(h.x, h.y, h.s * G.H * .34);
                    G.flash("255,220,150", .3);
                }]]),
                scene(q, S) {
                    for (const h of hits) {
                        const d = q - h.t, to = S.at(h.x, h.y, .2);
                        if (d > -.6 && d < 0) {
                            const f = 1 + d / .6, p = V.mix([to[0] + 4.2, to[1] + 5.6, -7], to, f * f), dir = V.norm([4.2, 5.6, -7.2]);
                            put("meteor", trs(...p, q * 7, q * 5, 0, h.s), [1, 1, 1], MAT.rock, [1.6, 0, 0, 0]);
                            for (let i = 0; i < 20; i++) {
                                const g = i / 20, w = h.s * (1.25 - g * .7), n = hash(i * 3 + down(q * 24));
                                puff(add3(p, dir, .2 + g * 3.2).map((v, j) => v + (hash(n * 9 + j) - .5) * h.s * .7), w, [.24, .17, .15], .8 * (1 - g), PUFF.smoke, n * TAU, i + h.seed, 1.15 - g * 1.0);
                            }
                            puff(p, h.s * 4.4, [1, .42, .10], .55, PUFF.glow);
                        }
                        if (d >= 0) {
                            blast(d * 1.15, to, (.75 + h.s * 1.1) * fit(S), { seed: h.seed, n: 26, sparks: 34 });
                            for (let i = 0; i < 7; i++) if (d < 1.6) baked.ready ? put("rock" + (1 + i % 2), trs(...toss(to, [cos(i * 2.2 + h.seed) * 2.4, 2 + hash(i + h.seed) * 2.6, 1 + hash(i) * 2], d, { g: 9, floor: -9 }), d * 9 + i, d * 6, i, .30 * h.s + .06)) : put("box", box(...toss(to, [cos(i * 2.2 + h.seed) * 2.4, 2 + hash(i + h.seed) * 2.6, 1 + hash(i) * 2], d, { g: 9, floor: -9 }), .16 * h.s + .04, .13 * h.s + .04, .12 * h.s + .03, d * 9 + i, d * 6, i), [.16, .13, .12], MAT.rock);
                        }
                    }
                }
            };
        },

        /* Летающая тарелка ворует клавиши: пока не вернёт, они не печатают */
        ufo() {
            let q0 = 0, asked = -9;
            const keys = G.keys(), kb = G.box(G.keyboard), loot = some(keys, min(14, keys.length)).map((k, i) => ({ ...k, t: 1.5 + i * .16 })), y0 = kb.y - kb.h / 2 - G.H * .20, drop = 4.75;
            const hover = q => {
                const e = back(seg(q, .1, 1.0)), out = inQ(seg(q, drop + .35, drop + 1.0));
                return [kb.x + (1 - e) * -G.W * .9 + sin(q * 1.4) * kb.w * .16 * e + out * G.W * .8, y0 - (1 - e) * G.H * .5 + sin(q * 2.3) * 8 - out * G.H * .9];
            };
            return {
                title: "ПОХИЩЕНИЕ КЛАВИАТУРЫ", T: 6.5,
                signs: g => text(g, "ПЕРЕГРУЗ", 256, 64, 92, "#ff4a2e", { fit: 480 }),
                cues: [[.05, () => A.theremin(3.4)], [1.1, () => A.beamUp(3)], [3.7, () => A.alarm(1.1)], [drop, () => {
                    A.zap();
                    A.whistleDown(.45);
                }], [drop + .55, () => {
                    A.clatter();
                    A.crash();
                    G.shake(22);
                }]],
                eats(name) {
                    if (!loot.some(k => k.el.dataset.key === name && q0 >= k.t && q0 < drop + .55)) return false;
                    asked = q0;
                    A.beep();
                    return true;
                },
                frame(q) {
                    q0 = q;
                    const h = hover(min(q, drop));
                    loot.forEach((k, i) => {
                        if (q < k.t) return;
                        if (q < drop) {
                            const f = smooth(seg(q, k.t, k.t + 1.4)), sp = q * 4 + i, r = (1 - f) * kb.w * .16 * min(1, (q - k.t) * 3);
                            G.put(k.el, { x: lerp(k.x, h[0], f) - k.x + cos(sp) * r, y: lerp(k.y, h[1] + 26, f) - k.y + sin(sp) * r * .4, r: f * 540 * (i % 2 ? 1 : -1), s: 1 - f * .8, o: f > .97 ? 0 : 1 });
                        } else {
                            const d = q - drop - i * .02, f = clamp(d / .55), land = max(0, d - .55);
                            G.put(k.el, { x: (h[0] - k.x) * (1 - f), y: (h[1] + 26 - k.y) * (1 - f * f) - abs(sin(land * 11)) * 26 * Math.exp(-land * 6), r: (1 - f) * 400 * (i % 2 ? 1 : -1) + sin(land * 22) * 14 * Math.exp(-land * 5), s: .2 + .8 * f });
                        }
                    });
                },
                scene(q, S) {
                    const h = hover(q), load = q > 3.7 && q < drop ? 1 : 0, size = min(.80, S.w * .215), tilt = sin(q * 2) * .07 + load * sin(q * 26) * .08, m = trs(...S.at(h[0], h[1], .5), .20, q * .3, tilt, size);
                    craft(m, q, load);
                    const k = seg(q, 1.1, 1.4) * (1 - seg(q, drop - .02, drop + .06));
                    if (k > 0) {
                        const a = at(m, [0, -.36, 0]), b = S.at(kb.x, kb.y + kb.h * .55, .1);
                        beam(a, b, .3 * size, min(kb.w * .36 * S.u, 1.6) * k, [.10, .34, .21].map(v => v * k), .3);
                        for (let i = 0; i < 5; i++) {
                            const f = (q * .9 + i / 5) % 1, p = V.mix(b, a, f), r = lerp(min(kb.w * .32 * S.u, 1.4), .3 * size, f);
                            put("hoop", box(...p, r, .10, r * .35, .25), [.30, 1, .62], MAT.glow, [.9 * k, 0, 0, 0]);
                        }
                        puff(a, 1.2 * size, [.30, 1, .62], .5, PUFF.glow);
                    }
                    if (load && down(q * 5) % 2) sign(box(m[12], m[13] - .78 * size, 1.6, 2.0 * size, .5 * size, 1), [0, 0, 512, 128], 2.6);
                    dust(S, q - drop - .55, kb.x, kb.y + kb.h / 2, kb.w * .8, 18);
                },
                draw(g, q, W) {
                    const h = hover(q);
                    if (q - asked < 1.2) G.bubble(g, "ЭТО ТЕПЕРЬ НАШЕ", clamp(h[0] + 60, 130, W - 130), max(46, h[1] - G.H * .13), seg(q, asked, asked + .25));
                }
            };
        },

        /* Бомба на доске */
        bomb() {
            const b = G.box(G.board), at0 = [b.x, b.y + b.h * .18], BANG = 4.1, tiles = G.tiles();
            return {
                title: "БОМБА!", T: 6.2,
                cues: [[.02, () => A.whistleDown(.5)], [.55, () => {
                    A.thud();
                    G.shake(14);
                    G.kick(...at0, 40);
                }], ...[1.1, 1.6, 2.1, 2.6, 2.85, 3.1, 3.35, 3.5, 3.65, 3.8, 3.9, 4.0].map((t, i) => [t, () => A.tick(i % 2 === 0)]), [BANG, () => {
                    A.boom(1.5);
                    A.bass();
                    G.shake(26);
                    G.flash("255,235,190", .55);
                    G.kick(...at0, 170);
                    G.crack(...at0, min(G.W, G.H) * .75);
                }], [BANG + 1.5, A.clatter]],
                live(g, q) {
                    const left = max(0, BANG - q);
                    g.fillStyle = "#120202";
                    g.fillRect(0, 0, 192, 96);
                    g.save();
                    g.scale(.465, 1);
                    text(g, "00:0" + down(left) + "." + down(left * 10 % 10), 206, 51, 88, q % .5 < .36 || left < 1 ? "#ff3524" : "#8a140a", { weight: 700 });
                    g.restore();
                },
                frame(q) {
                    const d = q - BANG;
                    if (d < 0) {
                        const fear = ease(q, .6, 1) * (1 + seg(q, 2.8, BANG) * 2.4);
                        if (fear > 0) G.put(G.board, { x: sin(q * 61) * fear, y: cos(q * 73) * fear });
                        return;
                    }
                    tiles.forEach((k, i) => {   // клетки разлетаются и возвращаются
                        const dx = k.x - at0[0], dy = k.y - at0[1], l = Math.hypot(dx, dy) || 1, f = outC(seg(d, 0, .5)) * (1 - ease(d, .8 + hash(i) * .3, 1.5 + hash(i) * .3)), far = G.H * .42 * f;
                        if (f > 0) G.put(k.el(), { x: dx / l * far + (hash(i * 3) - .5) * 120 * f, y: dy / l * far, r: (hash(i * 7) - .5) * 700 * f, s: 1 - f * .25 });
                    });
                },
                scene(q, S) {
                    const d = q - BANG, size = min(1.5, b.w * S.u * .62), base = S.at(...at0, .5);
                    if (d < 0) {
                        const fall = seg(q, 0, .55), y = fall < 1 ? lerp(5.5, 0, fall * fall) : abs(sin((q - .55) * 9)) * .55 * Math.exp(-(q - .55) * 5), hot = seg(q, 3.2, BANG), p = [base[0], base[1] - .45 * size + y, base[2]], m = trs(...p, .16, -.22 + (fall < 1 ? (1 - fall) * 5 : 0), sin(q * 50) * .03 * hot, size * (1 + hot * .16 * abs(sin(q * 14))));
                        put("bomb", m);
                        if (baked.ready) {
                            put("bombExtra", mul(m, trs(0, 0, 0, 0, 0, hot * sin(q * 60) * .02)));
                            [..."ТНТ"].forEach((ch, i) => put("@" + ch, mul(m, box((i - 1) * .155, .37, .405, .17, .24, .12)), C.red, MAT.gloss, [.12, 0, 0, 0]));
                        }
                        put("card", mul(m, box(0, .86, .258, .62, .145, 1)), C.white, MAT.led, [130, 30, 4.2, 0]);
                        puff([p[0], p[1] + .3, p[2] - .6], 2.6 * size, [0, 0, 0], .45 * fall, PUFF.smoke, 0, 3);
                        light(add3(p, [0, 1, 1.4]), [3 * hot, .3, .2], 3);
                        return;
                    }
                    const f = fit(S);
                    blast(d * .8, base, 2.5 * f, { seed: 11, n: 46, sparks: 70 });
                    blast(d * .9 - .12, add3(base, [.9 * f, .4, .3]), 1.3 * f, { seed: 29, n: 20 });
                    blast(d * .9 - .2, add3(base, [-f, -.3, .3]), 1.4 * f, { seed: 47, n: 20 });
                }
            };
        },

        /* Буквы спрыгнули с доски и побежали */
        escape() {
            const gang = crew(7), n = gang.length, floor = G.H - 6, T = 6.0 + n * .07, cols = { correct: C.ok, present: C.near, absent: C.miss };
            return {
                title: "БУКВЫ СБЕЖАЛИ!", T,
                cues: [...gang.map((_, i) => [.35 + i * .11, A.pop]), [.7, A.scream], [1.2, () => A.screamCrowd(1.6)], [3.3, () => A.pedal(1.5)], ...gang.map((_, i) => [5.35 + i * .07, A.clunk])],
                frame(q) {
                    gang.forEach((k, i) => {
                        if (q > .35 + i * .11 && q < 5.35 + i * .07) G.put(k.el(), { o: 0 });
                        else if (q >= 5.35 + i * .07) G.put(k.el(), { y: spring(q - 5.35 - i * .07) * -12 });
                    });
                },
                scene(q, S) {
                    gang.forEach((k, i) => {
                        const a = .35 + i * .11, e = 5.35 + i * .07, k0 = k.w * S.u, k1 = clamp(k0 * 1.5, .5, .95);
                        if (q < a || q > e) return;
                        const step = k1 / S.u * 1.15, off = G.W * .5 + step * 2, line = (i - (n - 1) / 2) * (step - (n > 1 ? gang[1].x - gang[0].x : 0));
                        let x, y, size = k1, yaw = 0, pose = tileMoves.panic(q, i), lift = 0;
                        if (q < a + .55) {
                            const f = seg(q, a, a + .55);
                            x = k.x + f * 30;
                            y = lerp(k.y, floor, f * f) - sin(f * PI) * 90;
                            size = lerp(k0, k1, f);
                            lift = lerp(.8, 0, f);
                            pose = { ...tileMoves.fly(q, i), fly: 0 };
                        } else if (q < 3.1) {
                            const f = seg(q, a + .55, 2.9);
                            x = lerp(k.x + 30 + line * smooth(f * 5), G.W / 2 + off + i * step, f * f);
                            y = floor;
                            yaw = min(1, f * 6) * .8;
                        } else if (q < e - .5) {
                            x = lerp(G.W / 2 - off - (n - 1 - i) * step, k.x, smooth(seg(q, 3.15, e - .5)));
                            y = floor;
                            yaw = .8 * (1 - seg(q, e - .7, e - .5));
                            pose = { ...tileMoves.run(q * 13, i), t: q, look: [0, .1] };
                        } else {
                            const f = seg(q, e - .5, e);
                            x = k.x;
                            y = lerp(floor, k.y, 1 - (1 - f) ** 2) - sin(f * PI) * 70;
                            size = lerp(k1, k0, f);
                            lift = .8 * f;
                            pose = { ...tileMoves.fly(q, i), fly: 0 };
                        }
                        const p = S.at(x, y, .5);
                        tile(trs(p[0], p[1] - lift * size, p[2], 0, yaw), k.ch, pose, { k: size, seed: i, col: cols[k.mark] || C.ok, back: 1 });
                        if (baked.ready && i % 2 === 0 && q > a + .55 && q < e - .5) put("suitcase", trs(p[0] - .62 * size, p[1] + abs(sin(q * 13 + i)) * .10 * size, p[2] + .25, 0, .5, sin(q * 13 + i) * .22, .50 * size));
                    });
                }
            };
        },

        /* Рекс гонит буквы, потом буква гонит Рекса */
        chase() {
            const gang = crew(3), T = 6.0, floor = G.H - 4, boss = gang[0];
            const step = q => down((q * 11) / PI);
            let was = 0;
            return {
                title: "", T,
                cues: [[.05, A.scream], [.35, () => A.roar(1)], [.1, () => A.chase(5.6)], [3.05, A.scream], [3.3, () => A.laugh(8, .6)]],
                frame(q) {
                    if ((q < 2.6 || q > 3.1) && step(q) !== was) {
                        was = step(q);
                        G.shake(8);
                        A.hit(.45);
                    }
                },
                scene(q, S) {
                    const size = min(1.1, S.w * .36), half = S.w / 2, y = S.at(0, floor, .5)[1], a = q * 11;
                    if (q < 2.9) {
                        const x = lerp(-half - 3.6 * size, half + 5.4 * size, q / 2.8), pose = R.run(a, 1);
                        rex(trs(x, y, .5, 0, 1.25, 0, size), { ...pose, t: q, jaw: .45 + abs(sin(q * 9)) * .5, tongue: .7, head: [-.25, .1, 0], angry: 1 }, { shades: 1, chain: 1 });
                        gang.forEach((k, i) => tile(trs(x + (1.5 + i * .95) * size, y, .7 + (i % 2) * .4, 0, .8), k.ch, tileMoves.panic(q, i * 2), { k: .72 * size, seed: i, back: 1, col: [C.ok, C.near, C.miss][i] }));
                    } else {
                        const x = lerp(half + 2.4 * size, -half - 5.2 * size, seg(q, 3.0, 5.9)), pose = R.run(-a, 1);
                        rex(trs(x, y, .5, 0, -1.25, 0, size), { ...pose, t: q, jaw: .9, tongue: 1, head: [.3, -.1, 0], angry: -1, open: 1, blink: 0 }, { shades: 0, chain: 1 });
                        tile(trs(x + 2.6 * size, y, .3, 0, -.7), boss.ch, { ...tileMoves.run(q * 9), t: q, angry: 1, hl: [.2, .5, .3], hr: [.2, .5, .3] }, { k: 1.9 * size, back: 1, col: C.red });
                    }
                    if (baked.ready) for (let i = 0; i < 3; i++) {   // конусы, которые Рекс сносит на бегу
                        const cx = (i - 1) * half * .62, t = (cx + half + 2.6 * size) / (2 * half + 9 * size) * 2.8, d = q - t, f = d > 0 ? toss([cx, y, .9], [2.4, 4 + i, 1.4], d, { g: 9, floor: -9 }) : [cx, y - (1 - back(seg(q, 0, .3))) * 2, .9];
                        if (d < 1.6) put("roadCone", trs(...f, max(0, d) * 8, i, max(0, d) * -7, size * .8));
                    }
                    const f = (q * 11 / PI) % 1, side = q < 2.9 ? 1 : -1, x = q < 2.9 ? lerp(-half - 3.6 * size, half + 5.4 * size, q / 2.8) : lerp(half + 2.4 * size, -half - 5.2 * size, seg(q, 3.0, 5.9));
                    for (let i = 0; i < 12; i++) puff([x - side * (.3 + f * .5 + hash(i) * .5) * size, y + (.08 + hash(i * 3) * .2 + f * .2) * size, .5 + hash(i * 5) * .4], (.14 + f * .25) * size, DUST, .5 * (1 - f), PUFF.smoke, i, i);
                }
            };
        },

        /* Пожар */
        fire() {
            const keys = G.keys();
            return {
                title: "ГОРИМ!", T: 5.6,
                cues: [[0, () => A.siren(3)], [.1, () => A.fire(5)], [3.35, () => A.flush(1.8)]],
                frame(q) {
                    const k = ease(q, .3, 1) * (1 - ease(q, 4.8, 5.4));
                    keys.forEach((n, i) => G.put(n.el, { y: -abs(sin(q * 13 + i * 1.7)) * 7 * k, r: sin(q * 17 + i) * 3 * k }));
                },
                scene(q, S) {
                    const k = ease(q, 0, .7) * (1 - ease(q, 4.7, 5.5)), n = Math.ceil(S.w / .5), y = -VIEW / 2 - .35;
                    for (let i = 0; i < n; i++) {
                        const x = (i + .5) / n * S.w - S.w / 2, h = 1 + hash(i * 3) * .9;
                        plume(q + i * .37, [x, y, .2 + (i % 3) * .5], { n: 10, life: .9, v: [0, 2.7 * h * k, 0], size: .62 * k, spread: .7, grow: .5, heat: .74, cool: .8, a: .62 * k, c: [.10, .08, .08], seed: i * 11 });
                    }
                    const ex = seg(q, 3.3, 5.5);              // прилетает огнетушитель и заливает всё пеной
                    if (baked.ready && ex > 0 && ex < 1) {
                        const es = min(1.0, S.w * .28), ep = S.at(lerp(-.3, 1.3, ex) * G.W, G.H * (.50 + sin(q * 5) * .05), 1.3), em = mul(trs(...ep, 0, 0, sin(q * 11) * .35 - .3, es), trs(0, -.8, 0, 0, -.5 + sin(q * 3) * .4, 0)), nz = at(em, [.58, .45, .20]);
                        put("extinguisher", em);
                        for (let i = 0; i < 34; i++) {
                            const g = i / 34, h = hash(i * 3 + down(q * 20));
                            puff([nz[0] - g * 1.3 * S.w * .3 + (h - .5) * g * 1.2, nz[1] - g * 2.6 + (hash(i * 7) - .5) * .4 * g, nz[2] - g * .4], .16 + g * .75, [.86, .90, .95], .62 * (1 - g * .75), PUFF.smoke, h * TAU, i);
                        }
                    }
                    for (let i = 0; i < 50; i++) {
                        const f = (hash(i) + q * (.35 + hash(i * 3) * .4)) % 1;
                        puff([(hash(i * 7) - .5) * S.w + sin(q * 3 + i) * .3, y + f * 6, 1], .06, [5, 1.8, .3], k * (1 - f), PUFF.glow);
                    }
                }
            };
        },

        /* Чёрная дыра */
        hole() {
            const b = G.box(G.board), all = [...G.keys().map(k => ({ ...k, get: () => k.el })), ...G.tiles().map(k => ({ ...k, get: k.el }))], reach = Math.hypot(G.W, G.H) * .5, out = 3.7;
            all.forEach(k => {
                k.a = Math.atan2(k.y - b.y, k.x - b.x);
                k.d = Math.hypot(k.x - b.x, k.y - b.y);
            });
            return {
                title: "ЧЁРНАЯ ДЫРА", T: 5.4,
                cues: [[0, () => A.rumble(3.6)], [.3, () => A.beamUp(3)], [out - .35, () => A.slow(.4)], [out, () => {
                    A.boom(1.4);
                    A.bass();
                    G.shake(26);
                    G.flash("210,225,255", .5);
                }]],
                frame(q) {
                    if (q < out) G.shake(5 * ease(q, .3, 2.5));
                    all.forEach((k, i) => {
                        const late = .5 + k.d / reach * 1.5, e = q < out ? inQ(seg(q, late, late + 1.35)) : 1 - back(seg(q, out, out + .7 + hash(i) * .3));
                        if (abs(e) < .001) return;
                        const d = k.d * (1 - e), a = k.a + max(0, e) * 3.6;
                        G.put(k.get(), { x: cos(a) * d - k.d * cos(k.a), y: sin(a) * d - k.d * sin(k.a), r: e * 420, s: max(.02, 1 - e * .96), o: e > .985 ? 0 : 1 });
                    });
                },
                scene(q, S) {
                    const c = S.at(b.x, b.y, .3), k = back(seg(q, .1, .7)) * (1 - smooth(seg(q, out - .3, out))), R0 = min(.62, S.w * .16) * k * (1 + .25 * ease(q, 1, 3.2));
                    if (k > .01) {
                        const roll = -.30, cr = cos(roll), sr = sin(roll), swirl = (r, a, flat) => {
                            const x = cos(a) * r, y = sin(a) * r * flat;
                            return [x * cr - y * sr, x * sr + y * cr, -sin(a) * r * .95];
                        };
                        for (let i = 0; i < 420; i++) {          // раскалённый диск закручен в тонкие нити
                            const h = hash(i * 1.7), r = R0 * (1.32 + h ** 1.6 * 2.5), a = i * 2.39996 + q * 6.4 / (r / R0) ** 1.5, w = hash(i * 5.3), hot = (1 - h) ** 1.5, d = swirl(r, a, .27), t = swirl(r, a + .02, .27), side = .55 + .45 * cos(a);
                            puff(add3(c, d), R0 * (.42 - h * .10), [(4.6 * hot + .9) * side, (2.2 * hot + .22) * side, (.95 * hot + .05) * side], .5 + w * .5, PUFF.spark, Math.atan2(d[0] - t[0], t[1] - d[1]), 0, .10 + w * .10);
                        }
                        for (let i = 0; i < 90; i++) {           // свет огибает дыру сверху и снизу
                            const a = i / 90 * TAU, w = hash(i * 3 + down(q * 12));
                            puff([c[0] + cos(a) * R0 * 1.13, c[1] + sin(a) * R0 * 1.13, c[2] - .1], R0 * (.13 + w * .05), [3.2, 1.7, .75], .55 + .3 * w, PUFF.spark, a, 0, .32);
                        }
                        put("ball", trs(...c, 0, 0, 0, R0), [0, 0, 0], MAT.matte);
                    }
                    const fall = seg(q, .9, out - .5);        // Рекса тоже затянуло
                    if (fall > 0 && fall < 1) {
                        const a = 2.2 - fall * 7.5, d = (1 - fall ** 1.6) * min(3.4, S.w * .55) + .05, rs = min(.55, S.w * .16) * (1 - fall ** 3 * .92);
                        rex(mul(trs(c[0] + cos(a) * d, c[1] + sin(a) * d * .8, c[2] + .8 * (1 - fall), 0, 0, a * 1.4), trs(0, -1.0 * rs, 0, 0, .9, 0, rs)), { ...R.tumble(q * 2), t: q, jaw: 1, tongue: 1, open: 1, blink: 0 }, { shades: 0, chain: 1 });
                    }
                    if (q > out) {
                        blast((q - out) * 1.1, c, 1.9 * fit(S), { seed: 71, n: 34, sparks: 60, smoke: [.12, .12, .20] });
                    }
                }
            };
        },

        /* Дискотека */
        disco() {
            const keys = G.keys(), beat = 60 / 196 * 2, b = G.box(G.board), wide = G.W > b.w * 2.2, gang = crew(3);
            return {
                title: "ДИСКОТЕКА!", T: 6.2,
                cues: [[.05, A.korobeiniki], [5.3, () => A.cheer(1.2)]],
                frame(q) {
                    const k = ease(q, 0, .3) * (1 - ease(q, 5.6, 6.1)), f = q / beat * PI;
                    keys.forEach((n, i) => G.put(n.el, { y: -abs(sin(f + n.x * .012)) * 17 * k, r: sin(f + n.x * .02) * 11 * k }));
                    G.put(G.board, { r: sin(f) * 5 * k, y: -abs(sin(f)) * 12 * k, x: sin(f * .5) * 14 * k });
                },
                scene(q, S) {
                    const k = ease(q, 0, .5) * (1 - ease(q, 5.6, 6.1)), top = [0, 3 - .75 * k + .9 * (1 - k), .8], f = q / beat;
                    for (let i = 0; i < 7; i++) {
                        const a = i / 7 * TAU + q * .7, c = [[1, .15, .55], [.1, .7, 1], [1, .75, .1], [.3, 1, .3], [.6, .25, 1], [1, .35, .1], [.1, 1, .8]][i];
                        beam(top, [cos(a) * S.w * .62, -3.2, sin(a) * 1.4 - .5], .04, .85, c.map(v => v * .30 * k), .5);
                    }
                    put("tube", box(top[0], top[1], top[2], .012, 2, .012), C.steel, MAT.metal);
                    if (baked.ready) for (const s of [1, -1]) {      // колонки качают в такт
                        const th = max(0, 1 - (f % 1) * 3.2) * k, ss = min(.85, S.w * .24), sp = S.at(G.W * (.5 + s * .5), G.H * .60, .2);
                        put("speaker", mul(trs(sp[0] - s * .42 * ss + s * (1 - k) * 2, sp[1], sp[2], 0, -s * .45, s * th * .05, ss), box(0, 0, 0, 1 + th * .10, 1 - th * .07, 1 + th * .10)));
                    }
                    for (let r = 0; r < 9; r++) for (let i = 0; i < 18; i++) {   // зеркальный шар
                        const v = (r + .5) / 9 * PI, a = i / 18 * TAU + q * 1.2, n = [sin(v) * cos(a), cos(v), sin(v) * sin(a)], lit = hash(r * 18 + i + down(q * 7)) > .82;
                        if (n[2] < -.1) continue;
                        put("slab", mul(trs(top[0] + n[0] * .36, top[1] + n[1] * .36, top[2] + n[2] * .36, 0, -a + PI / 2, 0), box(0, 0, 0, .118 * sin(v) + .01, .118, .02, v - PI / 2)), lit ? [1, .95, .85] : [.55, .58, .66], lit ? MAT.glow : MAT.metal, [lit ? 2.2 : 0, 0, 0, 0]);
                    }
                    const y = S.at(0, G.H - 4, .6)[1], up = (1 - k) * -3, size = wide ? 1.05 : min(.72, S.w * .26), x = wide ? (b.w * .5 + G.W * .5) * .5 * S.u : S.w * .30;
                    rex(trs(-x, y + up, .6, 0, .35, 0, size), { ...R.dance(f * .5), t: q }, { shades: 1, chain: 1 });
                    gang.forEach((g, i) => tile(trs(x + (i - 1) * .92 * size, y + up, .6 + (i % 2) * .3, 0, -.3), g.ch, tileMoves.dance(f * .5, i), { k: .72 * size, seed: i, col: [C.ok, C.near, C.blue][i] }));
                    light([0, 2, 3], [2.6 + sin(q * 3), 1.6, 2.6 + cos(q * 3)], 9);
                }
            };
        },

        /* Дрифт: бублики прямо по доске, всё в дыму */
        drift() {
            const word = crew(5), b = G.box(G.board), spin = [1.5, 4.3];
            const path = q => {
                if (q < spin[0]) return [lerp(-1.3, 0, outC(seg(q, .1, spin[0]))), 1.35 - q * .1];
                return [sin((q - spin[0]) * .9) * .12 + inQ(seg(q, spin[1], 5.2)) * 1.6, 1.2];
            };
            return {
                title: "ДРИФТ!", T: 5.6,
                cues: [[.05, () => A.engineRun(1.5)], [1.0, () => A.skid(3.2)], [4.3, () => A.engineRun(1.2)], [4.4, A.yeehaw]],
                frame(q) {
                    const k = ease(q, 1.2, 1.7) * (1 - ease(q, 4.2, 4.7));
                    G.put(G.board, { r: sin(q * 5) * 5 * k, x: sin(q * 9) * 10 * k });
                    if (k > .1) G.shake(9);
                },
                scene(q, S) {
                    const [px, yaw0] = path(q), turn = q < spin[0] ? 0 : (min(q, spin[1]) - spin[0]) * 4.6, size = min(.62, S.w * .17), cx = b.x + px * G.W * .62, cy = b.y + b.h * .28, p = S.at(cx, cy, .4), root = mul(trs(p[0], p[1] - .3, p[2], .42), trs(0, 0, 0, 0, yaw0 + turn, q > spin[0] && q < spin[1] ? -.07 : 0, size));
                    racer(root, q, { chars: word.map(k => k.ch) }, { steer: q > 1.3 && q < 4.3 ? -.5 : 0, jaw: .9, tongue: 1 });
                    if (baked.ready) for (let i = 0; i < 5; i++) {   // сбивает дорожные конусы
                        const t = .75 + i * .34, d = q - t, o = S.at(b.x + (i - 2) * G.W * .17, cy + 26, .7), f = d > 0 ? toss(o, [(i - 2) * 1.1 + .6, 4.4 + hash(i) * 1.6, 1.2], d, { g: 9, floor: -9 }) : o;
                        if (d < 1.6) put("roadCone", trs(f[0], f[1] + (1 - back(seg(q, .05 + i * .06, .4 + i * .06))) * -4, f[2], max(0, d) * 7, i, max(0, d) * (5 + i), size * 1.0));
                    }
                    for (let i = 0; i < 80; i++) {
                        const born = 1.0 + i * .045, d = q - born;
                        if (d < 0 || d > 2.2 || born > 4.6) continue;
                        const a = born < spin[0] ? 1.3 : 1.2 + (born - spin[0]) * 4.6, o = [p[0] - sin(a) * 1.4 * size, p[1] - .2, p[2] - cos(a) * 1.2 * size], h = hash(i * 3), g = hash(i * 7) * TAU;
                        puff([o[0] + cos(g) * d * 1.1, o[1] + d * .55 + (h - .5) * .3, o[2] + sin(g) * d * .4], .42 + d * 1.0, [.72, .72, .76], .62 * min(1, d * 8) * (1 - d / 2.2), PUFF.smoke, g + d, h * 9);
                    }
                }
            };
        },

        /* Потоп: клавиши всплыли, мимо плывёт Рекс, за ним буквы */
        flood() {
            const keys = G.keys(), tiles = G.tiles(), gang = crew(3), a = 2.1, z = 6.9;
            const level = q => ease(q, .1, 2.2) * (1 - ease(q, 7.0, 8.1));
            const top = (x, q, late = 0) => G.H * (1.06 - .60 * level(q)) + (sin(x * .011 + (q - late) * 2.2) * 10 + sin(x * .026 - (q - late) * 3.1) * 5) * min(1, level(q) * 4);
            return {
                title: "ПОТОП!", T: 8.5,
                cues: [[0, () => A.flush(2.6)], [1.2, () => A.bubble(3)], [a + .2, A.splash], [3.0, A.whistling], [5, () => A.bubble(2)], [7.0, A.slurp], [8.1, A.drip]],
                frame(q) {
                    keys.forEach((n, i) => {
                        const y = min(n.y, top(n.x, q) + 16 + hash(i * 3) * G.H * .15), k = clamp((n.y - y) / 50);
                        if (k > 0) G.put(n.el, { x: sin(q * .8 + i * 2) * 26 * k, y: y - n.y, r: sin(q * 1.7 + i) * 16 * k });
                    });
                    tiles.forEach(n => n.y > top(n.x, q) && G.put(n.el(), { x: sin(q * 3 + n.y * .03) * 5 })); // под водой всё колышется
                },
                scene(q, S) {
                    const x = lerp(-.16, 1.75, seg(q, a, z)) * G.W, size = min(1.05, S.w * .34), swim = (px, d) => {
                        const p = S.at(px, top(px, q), .5);
                        return trs(p[0], p[1] - d + sin(q * 3 + px * .01) * .05, p[2], 0, 1.0, sin(q * 2.4 + px * .01) * .12, 1);
                    };
                    const root = mul(swim(x, .92 * size), trs(0, 0, 0, 0, 0, 0, size)), paddle = q * 13;
                    rex(root, { ...R.run(q * 8, .7), t: q, lean: .04, neck: [0, -.06], head: [-.45 + sin(q * 1.4) * .25, -.10, sin(q * 2) * .10], jaw: .18 + abs(sin(q * 5)) * .16, hl: [.20, .02 + sin(paddle) * .12, .16], hr: [.20, .02 + cos(paddle) * .12, .16] }, { shades: 1, chain: 1 });
                    put("lifebuoy", mul(root, trs(0, .90, .04, .08, 0, 0, .56)));
                    gang.forEach((g, i) => tile(swim(x - (2.0 + i * .95) * size / S.u, .30 * size), g.ch, { ...tileMoves.panic(q * .7, i * 2), side: 0 }, { k: .72 * size, seed: i, back: 1, col: [C.ok, C.near, C.blue][i] }));
                    if (baked.ready) for (let i = 0; i < 4; i++) {   // резиновые утки плывут навстречу
                        const f = seg(q, 1.0 + i * .5, 6.6 + i * .3), dx = lerp(1.2, -.25, f) * G.W, dp = S.at(dx, top(dx, q), i % 2 ? .9 : -.2);
                        if (f > 0 && f < 1) put("duck", trs(dp[0], dp[1] - .10 * size, dp[2], sin(q * 3 + i) * .10, -1.15 + sin(q + i) * .15, sin(q * 2.6 + i * 2) * .16, (.42 + (i % 3) * .12) * size));
                    }
                    for (let i = 0; i < 26; i++) {         // брызги от круга
                        const f = (hash(i) + q * 1.6) % 1, s = i % 2 ? 1 : -1, p = at(root, [s * .5, .92, 0]);
                        puff([p[0] + s * f * .6 * size, p[1] + (sin(f * PI) * .5 * hash(i * 3)) * size, p[2] + .2], .05 + hash(i * 7) * .05, [.75, .92, 1], .8 * (1 - f), PUFF.drop, 0, 0, 1);
                    }
                },
                draw(g, q, W, H) {
                    const wave = (d, late) => {
                        g.beginPath();
                        for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, top(x, q, late) + d);
                    }, fill = c => {
                        g.lineTo(W + 20, H + 9);
                        g.lineTo(0, H + 9);
                        g.fillStyle = c;
                        g.fill();
                    }, y = top(0, q), deep = g.createLinearGradient(0, y - 20, 0, H);
                    deep.addColorStop(0, "rgba(60,185,240,.42)");
                    deep.addColorStop(1, "rgba(8,44,130,.80)");
                    wave(-13, 1.7);
                    fill("rgba(120,215,250,.25)");
                    wave(0, 0);
                    fill(deep);
                    wave(0, 0);
                    g.lineWidth = 4;
                    g.strokeStyle = "rgba(235,250,255,.85)";
                    g.stroke();
                    g.lineWidth = 1.5;
                    g.strokeStyle = "rgba(225,245,255,.6)";
                    for (let i = 0; i < 24; i++) {         // пузыри
                        const f = (hash(i) + q * (.16 + hash(i * 3) * .2)) % 1, bx = hash(i * 7) * W + sin(q * 3 + i) * 8, by = lerp(H + 10, top(bx, q), f);
                        g.beginPath();
                        g.arc(bx, by, 2 + hash(i * 5) * 7, 0, TAU);
                        g.stroke();
                    }
                }
            };
        },

        /* Ледниковый период: клавиша примёрзла, первый удар только колет лёд */
        ice() {
            const keys = G.keys().filter(k => k.el.dataset.key !== "back"), frozen = new Map(), chips = [], b = G.box(G.board), kb = G.box(G.keyboard), thaw = 7.4, wide = G.W > b.w * 2.2, types = ["pointerdown", "click"];
            const spot = wide ? [G.W * .75 + b.w * .25, G.H - 8] : [G.W * .74, kb.y - kb.h / 2 - 4];
            let held = null, q0 = 0;
            const hit = k => {
                frozen.delete(k.el);
                k.el.classList.remove("iced");
                chips.push({ x: k.x, y: k.y, w: k.w, t: q0 });
            };
            const knock = (e, k) => {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (!k) return;
                hit(k);
                A.clink();
                A.crumble(.25);
                G.shake(7);
            };
            // Нажатие пальцем приходит дважды: pointerdown колет лёд, его же click в игру не пускаем
            const tap = e => {
                const el = e.target.closest(".key"), k = frozen.get(el);
                if (e.type === "click" ? held === el && el : k) knock(e, e.type === "click" ? null : k);
                held = e.type === "click" || !k ? null : el;
            };
            types.forEach(t => G.keyboard.addEventListener(t, tap, true));
            return {
                title: "ЛЕДНИКОВЫЙ ПЕРИОД", T: 9.8,
                cues: [[0, () => A.wind(4)], [.7, () => {
                    A.clink();
                    keys.forEach(k => {
                        frozen.set(k.el, k);
                        k.el.classList.add("iced");
                    });
                }], [1.0, () => A.skid(.7)], [3.9, () => A.wind(3.4)], [thaw - 1.6, () => A.crumble(.4)], [thaw - .8, () => A.crumble(.6)], [thaw, () => {
                    [...frozen.values()].forEach(hit);
                    A.crash();
                    G.shake(18);
                }], [thaw + 1.0, () => {
                    A.cough();
                    G.shake(10);
                }]],
                press(e, name) {
                    const k = keys.find(n => n.el.dataset.key === name && frozen.has(n.el));
                    if (k) knock(e, e.repeat ? null : k);
                    return !!k;
                },
                end() {
                    types.forEach(t => G.keyboard.removeEventListener(t, tap, true));
                    keys.forEach(k => k.el.classList.remove("iced"));
                },
                frame(q) {
                    q0 = q;
                },
                scene(q, S) {
                    const k = ease(q, .1, 1) * (1 - ease(q, thaw + .6, thaw + 1.8)), d = q - thaw, size = min(1.0, S.w * .30), slide = (1 - outC(seg(q, .9, 1.7))) * S.w * .6, p = S.at(...spot, .5), root = trs(p[0] + slide, p[1] - 3.2 * inQ(seg(q, thaw + 1.7, thaw + 2.3)), p[2], 0, -.45, 0, size);
                    for (let i = 0; i < 210; i++) {        // снег
                        const f = (hash(i) + q * (.14 + hash(i * 3) * .14)) % 1;
                        puff([(hash(i * 7) - .5) * S.w * 1.3 + sin(q * 1.4 + i) * .3 - f * 1.2, 3.3 - f * 6.8, hash(i * 5) * 3], .014 + hash(i * 9) ** 2 * .05, [1.5, 1.7, 1.9], .9 * k, PUFF.drop, 0, 0, 1);
                    }
                    if (q > .9) {
                        const sneeze = seg(d, .75, .98) * (1 - seg(d, 1.0, 1.08)), out = seg(d, 1.0, 1.06) * (1 - seg(d, 1.25, 1.6));
                        const pose = d < 0
                            ? { ...R.tumble(1.1), fly: 0, fl: [.02, 0, .05, 0], fr: [.02, 0, -.08, 0], t: 1, look: [sin(q * 2.6) * .30, 0], open: 1 } // двигаются одни глаза
                            : { ...R.stand(q), side: sin(q * 47) * .025, neck: [0, -.12 * sneeze + .30 * out], head: [sin(q * 41) * .04, -.40 * sneeze + .34 * out, 0], jaw: .15 + abs(sin(q * 33)) * .10 + .75 * out + .4 * sneeze, blink: sneeze, open: .7, angry: -.8 };
                        rex(root, pose, { shades: 0, chain: 1 });
                        if (d < 0 && baked.ready) {
                            const ice = mul(root, trs(0, 1.34, .10)), crack = seg(q, thaw - 1.6, thaw - .1); // перед оттепелью трещин больше
                            pane("iceBlock", ice, [.30, .72, 1], [0, 0, 0, .15], MAT.gloss);
                            pane("iceCracks", ice, [.85, .95, 1], [0, 0, 0, .30 + crack * .45], MAT.matte);
                            if (crack > 0) pane("iceCracks", mul(ice, box(0, 0, 0, 1, 1, 1, 0, 0, PI)), [.85, .95, 1], [0, 0, 0, crack * .8], MAT.matte);
                            put("iceCap", mul(root, trs(0, 2.72, .10)));
                        } else if (d < 0) pane("box", mul(root, box(0, 1.28, .10, 1.65, 2.80, 1.85)), [.50, .82, 1], [0, 0, 0, .26], MAT.gloss);
                        if (out > 0) for (let i = 0; i < 14; i++) {
                            const m = at(root, [0, 1.55, .9]), v = d - 1, s = hash(i * 3) - .5;
                            puff([m[0] - v * 2.4 * (.5 + hash(i)), m[1] + s * v * 2.4, m[2] + v * 3 * (.5 + hash(i * 5))], (.10 + v * .5) * size, [.9, .96, 1], .7 * out, PUFF.smoke, i, i);
                        }
                    }
                    if (d > 0 && d < 1.6) {                 // ледяной куб лопнул
                        const c = at(root, [0, 1.1, .3]);
                        for (let i = 0; i < 34; i++) shard(i, toss(c, [(hash(i) - .5) * 7, 1 + hash(i * 3) * 4.4, (hash(i * 5) - .2) * 4], d, { g: 10, floor: -9 }), (.10 + hash(i * 7) ** 2 * .34) * size, d * 8 + i, d * 6, i);
                        for (let i = 0; i < 12; i++) puff([c[0] + (hash(i) - .5) * d * 4, c[1] + (hash(i * 3) - .4) * d * 3, c[2] + .4], (.4 + d) * size, [.85, .94, 1], .6 * max(0, 1 - d), PUFF.smoke, i, i);
                    }
                    chips.forEach((n, i) => {
                        const t = q - n.t, w = n.w * S.u, o = S.at(n.x, n.y, .3);
                        if (t < 1.2) for (let j = 0; j < 6; j++) {
                            const h = j * 2.4 + i;
                            shard(j, toss(o, [cos(h) * 1.5, 1.4 + hash(h) * 1.6, .6 + hash(h * 3)], t, { g: 9, floor: -9 }), w * (.16 + hash(h * 5) * .24), t * 8 + j, t * 7, j);
                        }
                    });
                },
                draw(g, q, W, H) {                          // стекло запотело по краям
                    const k = ease(q, .3, 1.5) * (1 - ease(q, thaw, thaw + 1.4)), f = g.createRadialGradient(W / 2, H / 2, min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .56);
                    f.addColorStop(0, "rgba(205,236,255,0)");
                    f.addColorStop(1, `rgba(215,240,255,${.72 * k})`);
                    g.fillStyle = f;
                    g.fillRect(0, 0, W, H);
                }
            };
        },

        /* Кот гуляет по клавишам, печатает что попало и ложится на них спать. Три нажатия — и он уйдёт, но скинет клавишу */
        cat() {
            const letters = G.keys().filter(k => k.ch), kb = G.box(G.keyboard), u = VIEW / G.H, size = clamp(kb.w * u * .36, .62, 1.25), m = size / u; // m — метр кота в пикселях
            const rows = [...new Set(letters.map(k => Math.round(k.y)))].sort((a, b) => a - b), row = letters.filter(k => abs(k.y - rows[1]) < 3), floor = rows[1] + row[0].h * .40;
            const start = kb.x - kb.w * .40, bed = kb.x + kb.w * .02, edge = row[row.length - 1], end = edge.x - edge.w * .5 - .62 * m, pace = .34 * m, IN = .85, LIE = IN + (bed - start) / (pace * 2.9), NAP = LIE + 4.2;
            const under = letters.filter(k => abs(k.x - bed - .05 * m) < .62 * m && k.y < floor + 2), says = ["МРР?", "НУ ЧЕГО ТЕБЕ", "МЯУ!"];
            let up = NAP, pokes = 0, said = -9, step = -1, q0 = 0, taps = [];
            const run = () => up + .35 + abs(end - bed) / (pace * 5), shove = () => run() + .30, off = () => run() + .75;
            const x = q => q < IN ? lerp(start - m * 1.3, start, seg(q, .25, IN)) : q < LIE ? lerp(start, bed, seg(q, IN, LIE)) : q < up + .35 ? bed : q < off() ? lerp(bed, end, seg(q, up + .35, run())) : end + (q - off()) * m * 2.6;
            const walk = q => (x(q) - start) / pace * PI, going = q => q > IN && q < LIE || q > up + .35 && q < run() ? 1 : 0;
            return {
                title: "КОТ ПРИШЁЛ", T: NAP + 4.2,
                cues: [[.2, () => A.meow()], [IN, A.clunk], [LIE + .3, () => A.purr(3.4)]],
                eats(name, repeat) {
                    if (q0 < LIE || q0 > up || !under.some(k => k.el.dataset.key === name)) return false;
                    if (!repeat && pokes < 3) {                   // клавишу держат — это одно нажатие
                        said = q0;
                        A.meow([1.15, 1, .8][pokes]);
                        if (++pokes === 3) up = q0 + .3;
                    }
                    return true;
                },
                frame(q) {
                    const was = q0;
                    q0 = q;
                    const n = down(walk(q) / PI);
                    if (going(q) && n !== step) {                 // передняя лапа встала на клавишу
                        const paw = x(q) + .50 * m, k = row.reduce((a, b) => abs(b.x - paw) < abs(a.x - paw) ? b : a);
                        step = n;
                        taps.push({ k, t: q });
                        k.el.click();
                    }
                    taps = taps.filter(p => q - p.t < .22);
                    taps.forEach(p => G.put(p.k.el, { y: 5 * (1 - seg(q, p.t + .08, p.t + .22)), s: .95 }));
                    if (q > LIE && q < up) under.forEach(k => G.put(k.el, { y: 4 * ease(q, LIE, LIE + .4), s: .97 }));
                    const s = shove(), d = q - s, back = s + 1.35;  // клавиша полетела со стола
                    if (was < s && q >= s) A.whistleDown(.5);
                    if (was < s + .62 && q >= s + .62) A.clunk();
                    if (was < back && q >= back) A.pop();
                    if (d > 0) G.put(edge.el, q < back ? { x: 34 * min(1, d / .22) + max(0, d - .2) * 60, y: 1500 * max(0, d - .2) ** 2, r: 300 * max(0, d - .16) } : { s: elastic(seg(q, back, back + .5)) });
                },
                scene(q, S) {
                    const o = off();
                    if (q < .25 || q > o + .7) return;
                    const jump = q < IN ? sin(seg(q, .25, IN) * PI) * m * .55 + (1 - seg(q, .25, IN)) ** 2 * -G.H * .35 : q > o ? sin(min(1, (q - o) / .35) * PI) * m * .3 - max(0, q - o - .12) ** 2 * 2600 : 0;
                    const p = S.at(x(q), floor - jump, .5), lie = ease(q, LIE, LIE + .45) * (1 - ease(q, up, up + .35)), wake = max(1 - seg(q, said + .9, said + 1.3), 0) * (q > said ? 1 : 0), push = seg(q, shove() - .28, shove()) * (1 - seg(q, shove() + .25, shove() + .4)), air = q < IN || q > o ? 1 : 0, k = going(q);
                    const sleepy = lie > .9 && !wake, face = -.95 * max(lie, push * .5, 1 - ease(q, .3, 1.3));
                    const D = cat(trs(p[0], p[1], p[2], .06, 1.30, air ? (q < IN ? .35 * cos(seg(q, .25, IN) * PI) : -.5 * seg(q, o, o + .3)) : 0, size), {
                        t: q, walk: walk(q), step: air ? 1.3 : k, lie, head: [face + sin(q * 1.7) * .06, sleepy ? .16 + sin(q * 2) * .02 : -.04, sin(q * 1.1) * .05], blink: sleepy ? 1 : undefined, open: wake ? 1 : .62, angry: wake || push ? .8 : 0,
                        mouth: seg(q, said, said + .08) * (1 - seg(q, said + .5, said + .7)) || seg(q, .25, .35) * (1 - seg(q, .75, .95)), tail: [lie * .5, push * .4], wag: lie ? .10 : .20, pawR: push * .16, reach: push * .22
                    });
                    if (baked.ready) {
                        put("catFur", D.body);
                        put("catHeadFur", D.head);
                    }
                    if (sleepy) for (const s of [1, -1]) for (let i = 0; i < 6; i++) {      // закрытые глаза — дужки
                        const e = j => { const a = (j / 6 - .5) * 1.9; return at(D.head, [s * .112 + sin(a) * .066, .178 - cos(a) * .040, .222 + .084 * cos(a * .8)]); };
                        put("limb", limb(e(i), e(i + 1), .0075 * size), C.ink, MAT.gloss);
                    }
                    if (q > IN && q < IN + .8) dust(S, q - IN, x(IN), floor, m * .5, 10);
                },
                draw(g, q, W) {
                    const hx = x(q) + .62 * m, hy = floor - .95 * m;
                    if (q > said && q < said + 1.3) G.bubble(g, says[min(2, pokes - 1)], clamp(hx + 20, 110, W - 110), max(46, hy - .35 * m), seg(q, said, said + .25));
                    if (q < LIE + .7 || q > up || q < said + 1.4) return;
                    for (let i = 0; i < 3; i++) {                 // спит
                        const f = (q * .45 + i / 3) % 1;
                        g.globalAlpha = sin(f * PI) * .95;
                        text(g, "Z", hx + 14 + sin(f * 5 + i) * 10 + f * 26, hy + 10 - f * 74, 16 + f * 20, "#f2f5ef", { weight: 800 });
                        g.globalAlpha = 1;
                    }
                }
            };
        },

        /* Краб боком пробегает по строке ввода и прячется в клетку, куда встанет следующая буква */
        crab() {
            const b = G.box(G.board), seat = () => G.board.querySelector(".tile.crab") || G.board.querySelector(".row.active .tile:last-child") || G.board.lastChild.lastChild, home = seat().getBoundingClientRect(), tile = home.width, y = home.bottom - tile * .06, left = b.x - b.w / 2 + tile * .6;
            const size = tile * 1.9 / 1.5 * VIEW / G.H, pace = tile * .62, legs = [[.95, G.W * .5 + b.w * .5 + tile * 2.4], [2.05, left], [2.55, left], [3.35, home.left + tile / 2]], END = 4.4;
            const x = q => {
                const i = legs.findIndex(l => q < l[0]);
                return i < 0 ? legs[3][1] : i ? lerp(legs[i - 1][1], legs[i][1], ease(q, legs[i - 1][0], legs[i][0])) : legs[0][1];
            };
            const snaps = [2.12, 2.3, 2.48, 3.52, 3.7, 3.88];
            return {
                title: "ЗАДОМ НАПЕРЁД!", T: END,
                cues: [[.95, () => A.pedal(1.1)], ...snaps.slice(0, 3).map(t => [t, A.clunk]), [2.55, () => A.pedal(.7)], ...snaps.slice(3).map(t => [t, A.clunk]), [END - .28, A.pop]],
                frame(q) {
                    const row = G.board.querySelector(".row.active");
                    if (!row || q > 3.4) return;
                    const at = x(q);                              // клетки подпрыгивают, когда по ним бегут
                    [...row.children].forEach(el => {
                        const t = G.box(el), d = abs(t.x - at) / tile;
                        if (d < .9) G.put(el, { y: 7 * (1 - d / .9), r: (t.x - at) / tile * 7 });
                    });
                },
                scene(q, S) {
                    const run = 1 - ease(q, 1.95, 2.1) + ease(q, 2.52, 2.65) * (1 - ease(q, 3.25, 3.4)), hide = seg(q, END - .32, END), t = seat().getBoundingClientRect(), up = ease(q, 2.0, 2.14) * (1 - ease(q, 2.5, 2.65)) + ease(q, 3.38, 3.5), snap = snaps.reduce((s, n) => max(s, 1 - abs(q - n) * 11), 0);
                    const p = S.at(lerp(x(q), t.left + t.width / 2, hide), lerp(y, t.top + t.height * .7, hide) - sin(hide * PI) * tile * .5, .4);
                    const D = crab(trs(p[0], p[1], p[2], .18, sin(q * 2) * .10, 0, size * (1 - hide * .72)), { t: q, walk: x(q) / pace * PI, step: clamp(run), up, open: [.9 - snap * .9, .9 - snap * .9], look: [x(q) > b.x ? -.25 : .25, -.1], y: up * .05 });
                    if (baked.ready) put("crabExtra", D.body);
                    if (q < 3.4 && run > .4) dust(S, q % .32 * 2.4, x(q), y, tile * .7, 8);
                }
            };
        },

        /* Подарок: коробка падает к ряду с чужим словом, крышка отлетает, а в ней Рекс на пружине */
        gift() {
            const drop = .42, open = .98, away = 2.5, line = some(["СЮРПРИЗ!", "ЭТО ТЕБЕ!", "С ЛЮБОВЬЮ!", "НЕ БЛАГОДАРИ!"], 1)[0], seed = Math.random() * 99;
            const row = () => [...G.board.querySelectorAll(".row.gifted")].pop() || G.board.querySelector(".row.active") || G.board.lastChild;
            let b = G.box(row());
            return {
                title: "", T: 3.1,
                cues: [[.02, () => A.whistleDown(.38)], [drop, () => {
                    A.thud();
                    G.shake(7);
                }], [.62, A.clunk], [.8, A.clunk], [open, () => {
                    A.pop();
                    A.boing();
                    A.ding(6);
                }], [open + .2, () => A.laugh(6, 1.1)], [away, A.whoosh]],
                frame(q) {
                    const el = row();                             // ряд появляется чуть позже самой карты
                    if (q < drop) b = G.box(el);
                    [...el.children].forEach((t, i) => G.put(t, { y: -spring(q - drop - (el.children.length - i) * .025) * 11 }));
                },
                scene(q, S) {
                    const cell = b.h, size = cell * S.u, x = b.x + b.w / 2 - cell * .62, fall = 1 - clamp(q / drop), out = inQ(seg(q, away, 3.1)), y = max(b.y - b.h / 2 + 3, cell * 2.75) - fall * (b.y + cell * 2) + out * (G.H - b.y + cell * 3) - sin(seg(q, away, away + .35) * PI) * cell * .5;
                    const land = max(0, q - drop), d = q - open, wobble = d > 0 ? Math.exp(-d * 2.6) * sin(d * 15) : 0, tremble = q > .55 && q < open ? sin(q * 70) * .05 : 0;
                    const p = S.at(x, y, .5);
                    present(trs(p[0], p[1], p[2], .16, -.42 + fall * 2.6, tremble + out * .7 + fall * .25, size), {
                        t: q, fine: baked.ready, squash: spring(land) * .5 + (d > 0 ? spring(d) * .3 : 0), lid: max(0, d), pop: d > 0 ? elastic(d / .9) : 0, sway: [wobble * .5 + sin(q * 5) * .06, wobble * .3], jaw: .35 + abs(sin(q * 14)) * .5
                    });
                    dust(S, q - drop, x, b.y - b.h / 2, cell * .9, 12);
                    if (d > 0) {
                        const top = S.at(x, y - cell * .8, .5);
                        ["pink", "yellow", "teal", "violet"].forEach((n, i) => sparks(d, top, size * 3.4, { seed: seed + i * 7, n: 9, c: C[n].map(v => v * 2.4), size: size * .15, g: 5, life: 1.1 }));
                    }
                },
                draw(g, q, W) {
                    if (q > open + .25 && q < away) G.bubble(g, line, max(W * .3, b.x + b.w / 2 - b.h * 3.5), max(36, max(b.y, b.h * 3.2) - b.h * 2.3), seg(q, open + .25, open + .5));
                }
            };
        },

        /* Рекс заглядывает, если долго не печатать */
        peek() {
            const lines = ["ТУК-ТУК", "ТЫ ТАМ ЖИВОЙ?", "Я ЖДУ 65 МИЛЛИОНОВ ЛЕТ", "ЖМИ ЧТО-НИБУДЬ", "БУКВЫ САМИ НЕ НАПЕЧАТАЮТСЯ"], line = lines[down(Math.random() * lines.length)], y = G.H * .60;
            return {
                title: "", T: 5.2, calm: 1,
                cues: [[1.0, A.clunk], [1.25, A.clunk], [2.0, A.grunt], [2.9, A.clunk]],
                frame(q) {
                    [1.0, 1.25, 2.9].forEach(t => G.put(G.board, { x: -spring(q - t) * 9 }));
                },
                scene(q, S) {
                    const inn = back(seg(q, .1, .8)) * (1 - inQ(seg(q, 4.5, 5.1))), size = min(1.5, S.w * .42), knock = [1.0, 1.25, 2.9].reduce((s, t) => s + max(0, 1 - abs(q - t + .04) * 9), 0);
                    const pose = { ...R.stand(q), lean: .1, neck: [-.1, -.05], head: [-.35 + sin(q * 1.3) * .18, .04 + sin(q * 2) * .04, sin(q * 1.1) * .16], jaw: q > 1.9 && q < 3.2 ? abs(sin(q * 12)) * .4 : .06, open: .9, angry: -.4, look: [-.12, 0], hr: [.08, .06, .22 + knock * .14], hl: [.02, -.2, .2] }, yaw = -.55;
                    const B = probe(() => rex(trs(0, 0, 0, 0, yaw, 0, size), pose, { shades: 0, chain: 1 })), x = G.W + (1 - inn) * size * 1.8 / S.u - size * .42 / S.u * inn;
                    const D = rex(trs(...place(S, x, y, .4, at(B.head, [0, .15, .3])), 0, yaw, 0, size), pose, { shades: 0, chain: 1 }), look = ease(q, 3.0, 3.3) * (1 - ease(q, 4.3, 4.5));
                    if (baked.ready && look > .01) {
                        const e = at(D.head, [-.17, .28, .75]), l = trs(e[0], e[1] - (1 - look) * 2, e[2] + .25, 0, -.25, .15, .30 * size);
                        put("lens", l);
                        put("ball", mul(l, trs(0, 0, -.35, 0, 0, 0, .80)), [.95, .55, .05], MAT.eye, [-.10, -.05, .40, 1]);
                        pane("ball", mul(l, box(0, 0, .02, .93, .93, .16)), [.7, .9, 1], [0, 0, 0, .06], MAT.gloss);
                    }
                },
                draw(g, q, W, H) {
                    if (q > 1.7 && q < 4.4) G.bubble(g, line, W - min(150, W * .3), y - min(H * .26, W * .55), seg(q, 1.7, 1.95));
                }
            };
        }
    };
};
