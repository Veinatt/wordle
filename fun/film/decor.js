/* Объёмные герои плоских приколов: сам прикол живёт в fun/hard.js, а здесь — кто приходит на сцену.
   Модели из Blender (baked.js); пока их нет, прикол идёт без гостей.
   spot — куда сейчас светит фонарик, [x, y, радиус] в пикселях */
import { rex, limb } from "./actors.js";
import { rexMoves as R } from "./moves.js";
import { pane, sparks } from "./scene.js";
import { helmet } from "./wins.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, M, MAT, C, put, puff, PUFF, toss } = K, { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;

const eye = (m, x, y, z, r, look, c, blink = 0, lid = C.white) => {
    put("ball", mul(m, trs(x, y, z, 0, 0, 0, r)), [.06, .06, .08], MAT.eye, [look[0], look[1], .48, 0]);
    put("lid", mul(m, trs(x, y, z, lerp(-.85, 1.25, blink), 0, c, r * 1.07)), lid, MAT.gloss);
};
const wink = (t, s) => max(0, 1 - abs((t * .31 + s) % 1 - .5) * 28);
// Ноги в кедах: таз в точке hip модели m, пол на высоте floor; a — фаза бега, k — размах
const legs = (m, hip, wide, floor, a, k, size = .8, c = C.ink) => {
    for (const s of [1, -1]) {
        const q = a + (s > 0 ? 0 : PI), h = [s * wide, hip, 0], f = [s * wide * 1.15, floor + max(0, sin(q)) * .28 * k, cos(q) * .30 * k], n = [(h[0] + f[0]) / 2, (h[1] + f[1]) / 2, (h[2] + f[2]) / 2 + .10 + .12 * k];
        put("limb", mul(m, limb(h, n, .042)), c, MAT.cloth);
        put("limb", mul(m, limb(n, [f[0], f[1] + .10, f[2]], .040)), c, MAT.cloth);
        put("shoe", mul(m, trs(...f, max(0, sin(q)) * .5 * k, s * .15, 0, size)));
    }
};
// Руки: плечо и куда тянется кисть
const arms = (m, x, y, z, hands, c = C.ink) => [1, -1].forEach((s, i) => {
    const a = [s * x, y, z], h = hands[i], e = [(a[0] + h[0]) / 2 + s * .06, (a[1] + h[1]) / 2 - .10, (a[2] + h[2]) / 2];
    put("limb", mul(m, limb(a, e, .042)), c, MAT.cloth);
    put("limb", mul(m, limb(e, h, .038)), c, MAT.cloth);
    put("glove", mul(m, mul(trs(...h, 0, 0, -s * .3), box(0, 0, 0, s * .9, .9, .9))), C.white);
});
const PALE = [.42, .47, .45];                         // на тёмной доске чёрные ноги не видны
// Вошёл и ушёл: 0 — за сценой, 1 — на месте
const stay = (q, a, b, d = .5) => back(seg(q, a, a + d)) * (1 - inQ(seg(q, b, b + d * .8)));

export const decor = G => {
    const A = G.A, rnd = (a, b) => a + Math.random() * (b - a), fit = (S, k, w) => min(k, S.w * w);
    return {
        /* Сверху сыплются камни */
        quake() {
            const rocks = Array.from({ length: 16 }, (_, i) => ({ t: .15 + i * .15 + rnd(0, .1), x: rnd(.04, .96), s: rnd(.16, .46), v: rnd(-.5, .5), n: i }));
            return {
                cues: [.8, 1.2, 1.7, 2.2, 2.7].map(t => [t, A.clunk]),
                scene(q, S) {
                    for (const r of rocks) {
                        const d = q - r.t;
                        if (d < 0) continue;
                        const o = S.at(r.x * G.W, -r.s / S.u, .6), low = S.at(0, G.H, .6)[1] + r.s * .3, p = toss(o, [r.v, -1, 0], d, { g: 8, floor: low, e: .38 });
                        if (d < 2.6) put("rock" + (1 + r.n % 2), trs(p[0], p[1] - max(0, d - 1.9) * 2, p[2], d * 4 * r.v * 2 + r.n, r.n, d * 5 * r.v, r.s));
                        const hit = d - Math.sqrt(max(0, 2 * (o[1] - low) / 8)) + .12;
                        if (hit > 0 && hit < .8) for (let i = 0; i < 5; i++) puff([p[0] + (hash(i + r.n) - .5) * (.4 + hit * 1.6), low + hit * .5 * hash(i * 3), .7], r.s * (.5 + hit), [.46, .43, .39], .6 * (1 - hit / .8), PUFF.smoke, i, i + r.n);
                    }
                }
            };
        },

        /* Доска вверх ногами — и Рекс тоже */
        flip() {
            return {
                cues: [[1.1, A.grunt], [2.4, () => A.laugh(5, .5)]],
                scene(q, S) {
                    const size = fit(S, .95, .30), k = stay(q, .5, 4.2, .6), p = S.at(G.W * .74, 0, .6);
                    rex(trs(p[0], p[1] + .1 + (1 - k) * 3 * size, p[2], 0, -.35 + sin(q * 2) * .12, PI + sin(q * 2.6) * .10, size), { ...R.stand(q), jaw: .25 + abs(sin(q * 9)) * .35, tongue: .6, open: 1, angry: -.6, hl: [.34, .34 + sin(q * 9) * .12, .10], hr: [.34, .34 - sin(q * 9) * .12, .10], head: [sin(q * 2) * .3, 0, sin(q * 3) * .15] }, { shades: 0, chain: 1 });
                },
                draw(g, q, W) {
                    if (q > 1.3 && q < 4) G.bubble(g, "А ЧТО ТАКОГО?", W * .34, G.H * .20, seg(q, 1.3, 1.55));
                }
            };
        },

        /* Зеркало проезжает по доске, пока она переворачивается */
        mirror() {
            return {
                cues: [[.65, () => A.ding(3)], [5.95, () => A.ding(5)]],
                scene(q, S) {
                    const b = G.box(G.board), size = fit(S, 1.15, .26), go = q < 3 ? seg(q, 0, .7) : seg(q, 5.3, 6), x = lerp(-.25, 1.25, q < 3 ? smooth(go) : 1 - smooth(go));
                    if (go <= 0 || go >= 1) return;
                    const p = S.at(x * G.W, b.y - sin(go * PI) * G.H * .04, .8), m = trs(...p, 0, sin(go * TAU) * .5, (x - .5) * -.7, size);
                    put("mirror", m);
                    for (let i = 0; i < 3; i++) put("slab", mul(m, box(-.35 + i * .28, .1 + i * .05, .04, .07, 1.0 - i * .25, .01, 0, 0, -.6)), [1, 1, 1], MAT.glow, [.9, 0, 0, 0]);
                    sparks(go * .8, p, 2.2, { seed: 5, n: 24, c: [2.4, 3.4, 4.6], size: .11, g: 1 });
                }
            };
        },

        /* На уменьшенную игру смотрят в лупу */
        tiny() {
            return {
                cues: [[1.1, A.hm], [3.4, A.wow]],
                scene(q, S) {
                    const k = stay(q, .7, 5.0, .6), size = fit(S, .78, .21), gx = .5 + sin(q * 1.3) * .16, gy = .5 + cos(q * 1.7) * .14;
                    const p = S.at((gx + .20 * sin(q * .9 + 1)) * G.W, (gy - .34) * G.H - (1 - k) * G.H * .6, .8), m = trs(...p, .12, sin(q * 1.1) * .16, .42 + sin(q * 1.6) * .10, size), l = [sin(q * 1.3) * -.10, -.24 + sin(q * 2.3) * .06];
                    put("ball", mul(m, trs(0, 0, -.42, 0, 0, 0, .90)), [.10, .30, .55], MAT.eye, [l[0], l[1], .44, 0]);
                    put("lid", mul(m, trs(0, 0, -.42, lerp(-.55, 1.2, wink(q, .2)), 0, -.4, .93)), C.skin, MAT.skin);
                    put("lens", m);
                    pane("ball", mul(m, box(0, 0, .02, .93, .93, .16)), [.7, .9, 1], [0, 0, 0, .06], MAT.gloss);
                }
            };
        },

        /* Рука с фонарём там, куда он светит */
        dark() {
            return {
                cues: [[.55, A.clunk]],
                scene(q, S, cur) {
                    if (!cur.spot) return;
                    const [x, y, r] = cur.spot, k = stay(q, .4, 5.9, .4), p = S.at(x + r * .62, y + r * .74 + (1 - k) * G.H * .5, 1.0), m = trs(p[0], p[1], p[2], -.55, 0, .70 + sin(q * 13) * .02, min(.62, r * S.u * .62));
                    put("torch", m);
                    put("fist", mul(m, trs(0, -.55, .06, 0, PI, 0, 3.0)), C.white, MAT.leather);
                    puff(at(m, [0, .75, 0]), .9, [3, 2.6, 1.4], .5 * k, PUFF.glow);
                }
            };
        },

        /* Кружка, от которой всё и началось */
        drunk() {
            let hic = -9;
            return {
                cues: [1.6, 3.6, 5.2, 7.0].map(t => [t, () => { hic = t; A.burp(); }]),
                scene(q, S) {
                    const b = G.box(G.board), size = fit(S, .95, .25), k = stay(q, .3, 8.3), h = max(0, 1 - (q - hic) * 3.2) * (q >= hic ? 1 : 0), side = sin(q * 1.9), x = b.x + sin(q * .95) * b.w * .30, hop = abs(sin(q * 3.8)) * .10 + h * .28;
                    const p = S.at(x, b.y + b.h * .5 + (1 - k) * G.H * .7, .8), m = mul(trs(p[0], p[1], p[2], .10, sin(q * .95) * -.35, side * .20, size), trs(0, .42 + hop, 0)), l = [sin(q * 2.2) * .28, cos(q * 1.7) * .22];
                    put("mug", mul(m, box(0, 0, 0, 1 + h * .10, 1 - h * .10, 1 + h * .10)));
                    eye(m, -.22, .70, .54, .185, l, -.25, .32 + wink(q, .1) * .6, C.yellow);
                    eye(m, .20, .66, .56, .185, [-l[0], -l[1]], .25, .32 + wink(q, .15) * .6, C.yellow);
                    put("ball", mul(m, box(.0, .36, .575, .15, .035 + h * .08, .05, 0, 0, side * .3)), C.mouth, MAT.gloss);
                    if (h > .1) put("ball", mul(m, box(.02, .32, .60, .08, .03 + h * .03, .04)), C.tongue, MAT.jelly);
                    legs(m, .05, .26, -.42 - hop, q * 3.8, .55);
                    arms(m, .58, .52, .1, [[1.02 + side * .1, .75 + sin(q * 7) * .2, .3], [-1.02 + side * .1, .75 - sin(q * 7) * .2, .3]]);
                    for (let i = 0; i < 9; i++) {
                        const f = (q * .55 + hash(i)) % 1, o = at(m, [(hash(i * 3) - .5) * .9, 1.3 + f * 1.5, 0]);
                        put("ball", trs(o[0] + sin(q * 4 + i) * .06, o[1], o[2], 0, 0, 0, (.03 + hash(i * 7) * .05) * size * sin(f * PI) * k), [1, .86, .5], MAT.gloss);
                    }
                }
            };
        },

        /* Мимо проплывает космонавт */
        float() {
            return {
                cues: [[3.0, A.hm]],
                scene(q, S) {
                    const f = seg(q, .7, 6.0), size = fit(S, .80, .24);
                    if (f <= 0 || f >= 1) return;
                    const p = S.at(lerp(-.35, 1.35, f) * G.W, (.62 - .30 * f + sin(q * 1.2) * .03) * G.H, .9);
                    const D = rex(mul(trs(...p, 0, 0, -.5 - q * .32), trs(0, -1.1 * size, 0, 0, .9 + sin(q * .5) * .5, 0, size)), { ...R.tumble(q * .35), t: q, open: 1, jaw: .2 + abs(sin(q * 2)) * .3, look: [sin(q) * .2, 0] }, { shades: 0, chain: 1 });
                    helmet(D.head);
                }
            };
        },

        /* «Ввод» с настоящими ножками */
        runner() {
            const key = document.querySelector(".key-enter");
            return {
                scene(q, S, cur) {
                    if (!key) return;
                    const b = key.getBoundingClientRect(), s = b.height * S.u, p = S.at(b.left + b.width / 2, b.top + b.height / 2, .2), k = back(seg(q, .1, .5)) * (1 - seg(q, 8.7, 9)), run = cur.running ? 1 : 0, m = trs(...p, 0, 0, sin(q * (run ? 19 : 3)) * (run ? .14 : .04), s * max(.01, k)), l = [sin(q * 5) * .2, run ? .1 : -.1];
                    eye(m, -.24, .56, .10, .25, l, -.1, wink(q, .2), C.miss);
                    eye(m, .24, .56, .10, .25, l, .1, wink(q, .2), C.miss);
                    legs(m, -.42, .24, -1.02, q * 24, run, 1.1, PALE);
                    arms(m, b.width / b.height * .5, -.05, .1, run ? [[1.25, .55 + sin(q * 24) * .2, .2], [-1.25, .55 - sin(q * 24) * .2, .2]] : [[1.15, -.30, .3], [-1.15, .45 + sin(q * 12) * .15, .3]], PALE);
                    if (run) for (let i = 0; i < 6; i++) puff([p[0] + (hash(i + down(q * 12)) - .5) * s * 1.6, p[1] - s, p[2]], s * .32, [.46, .43, .39], .45, PUFF.smoke, i, i);
                }
            };
        },

        /* Телевизор показывает помехи, пока его не стукнут */
        glitch() {
            const cols = [[.9, .9, .9], [.9, .75, .05], [.05, .7, .8], [.1, .7, .15], [.8, .1, .6], [.8, .08, .05], [.05, .15, .8]];
            return {
                T: 4.4, cues: [[2.75, A.bonk], [2.8, () => A.ding(4)]],
                scene(q, S) {
                    const b = G.box(G.board), size = fit(S, 1.0, .28), k = stay(q, .1, 3.9, .4), hit = q - 2.75, bad = hit < 0, w = !bad && hit < .5 ? sin(hit * 40) * (1 - hit * 2) * .14 : 0, n = down(q * 14);
                    const p = S.at(b.x, b.y + b.h * .46 + (1 - k) * G.H * .8, .8), m = trs(p[0] + (bad ? (hash(n) - .5) * .05 : 0), p[1], p[2], .06, -.22, w + (bad ? (hash(n * 3) - .5) * .05 : 0), size);
                    put("tv", m);
                    if (bad) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
                        const h = hash(i * 7 + j * 13 + n), sh = hash(j + n * 5) > .6 ? (hash(j * 3 + n) - .5) * .16 : 0, x = clamp(-.24 - .52 + i * .173 + sh, -.80, .32);
                        put("slab", mul(m, box(x, 1.24 - j * .25, .455, .17, .24, .01)), h > .75 ? [.02, .02, .02] : cols[(i + (h > .5 ? n : 0)) % 7], MAT.glow, [.9 + h * .8, 0, 0, 0]);
                    } else {
                        put("slab", mul(m, box(-.24, .85, .452, 1.16, .96, .01)), [.12, .55, .85], MAT.glow, [1, 0, 0, 0]);
                        eye(m, -.46, .98, .46, .13, [0, 0], -.1, wink(q, .3), [.12, .55, .85]);
                        eye(m, -.02, .98, .46, .13, [0, 0], .1, wink(q, .3), [.12, .55, .85]);
                        put("ball", mul(m, box(-.24, .62, .46, .22, .10, .03)), C.mouth, MAT.gloss);
                    }
                    const f = seg(q, 2.45, 2.75), out = seg(q, 2.85, 3.2), from = [2.6, 2.6, .4], to = [.9, 1.62, .1], d = (f * f) * (1 - out);
                    if (f > 0 && out < 1) put("fist", mul(m, trs(lerp(from[0], to[0], d), lerp(from[1], to[1], d), lerp(from[2], to[2], d), 0, 0, 2.2, 4.6)), C.white, MAT.leather);
                }
            };
        },

        /* Клавиши подменили вот эти трое */
        alien() {
            return {
                cues: [[.5, () => A.theremin(1.2)], [2.6, () => A.laugh(6, 1.4)], [5.2, () => A.laugh(6, 1.5)]],
                scene(q, S) {
                    const kb = G.box(G.keyboard), size = fit(S, .82, .22);
                    for (let i = 0; i < 3; i++) {
                        const k = stay(q, .4 + i * .22, 7.0 + i * .12), s = i - 1, giggle = (q > 2.6 && q < 3.6) || (q > 5.2 && q < 6.2) ? 1 : 0, p = S.at(kb.x + s * kb.w * .31, kb.y - kb.h * .5 + 3, .6), m = trs(p[0] + s * (1 - k) * 3, p[1] + abs(sin(q * (giggle ? 15 : 4) + i)) * (.05 + giggle * .06), p[2], .10, -s * .4 + sin(q * 1.5 + i * 2) * .25, sin(q * 2.2 + i) * .08, size);
                        put("pilot", m);
                        if (i === 1) put("glove", mul(m, trs(.05, .56 + sin(q * 3) * .02, .34, 0, 0, .3, .8)), [.21, .69, .10], MAT.gloss); // тс-с
                    }
                }
            };
        },

        /* Рекламу кричат в мегафон */
        ads() {
            const at0 = [0, .5, .9, 1.4, 2.1, 3.2], loud = q => max(...at0.map(t => max(0, 1 - abs(q - t - .1) * 4)), q > 4 ? max(0, sin(q * 6)) * .5 : 0);
            let mouth = [0, 0, 1];
            return {
                cues: [[.1, () => A.mumble && A.mumble()], [4.5, () => A.horn && A.horn()]],
                scene(q, S) {
                    const k = stay(q, .0, 9.0), size = fit(S, .85, .24), yell = loud(q), p = S.at(G.W * .20, G.H * .90 + (1 - k) * G.H * .4, 1.2), m = mul(trs(...p, 0, 0, sin(q * 23) * .05 * yell), trs(0, 0, 0, .35, .30, -.72, size * (1 + yell * .10)));
                    put("horn", m);
                    mouth = [G.W * .20, G.H * .90 + (1 - k) * G.H * .4, size / S.u];
                    put("fist", mul(m, trs(0, -.52, .52, -PI / 2, 0, 0, 3.0)), C.white, MAT.leather);
                },
                draw(g, q) {                                   // волны звука из раструба
                    const y = loud(q), [x0, y0, u] = mouth;
                    if (y < .05) return;
                    g.save();
                    g.lineCap = "round";
                    g.strokeStyle = "#fff";
                    for (let i = 0; i < 3; i++) {
                        const f = (q * 1.6 + i / 3) % 1;
                        g.globalAlpha = min(1, y * 1.6) * (1 - f) * .9;
                        g.lineWidth = u * .07 * (1 - f * .5);
                        g.beginPath();
                        g.arc(x0 + .66 * u * .3, y0 - .75 * u * .3, u * (1.0 + f * .9), .72 - PI / 2 - .42, .72 - PI / 2 + .42);
                        g.stroke();
                    }
                    g.restore();
                }
            };
        },

        /* Мозг вышел погулять */
        amnesia() {
            return {
                cues: [[.6, A.pop], [.9, () => A.tiptoe && A.tiptoe()], [9.0, A.boing]],
                scene(q, S) {
                    const b = G.box(G.board), size = fit(S, .74, .20), out = q < 4 ? q : 0, home = q > 8.2 ? q - 8.2 : 0;
                    if (!out && !home) return;
                    const f = out ? seg(q, .9, 3.4) : 1 - seg(home, 0, 1.2), x = lerp(b.x, G.W * 1.25, out ? f * f : f), grow = out ? back(seg(q, .3, .8)) : 1 - seg(home, 1.35, 1.6), a = q * (out ? 11 : 14), hop = abs(sin(a)) * .12, p = S.at(x, b.y + b.h * .42, .8);
                    if (grow < .02 || f >= 1 && out) return;
                    const m = trs(p[0], p[1] + (.95 + hop) * size, p[2], .05, (out ? 1 : -1) * smooth(f * 5) * .75, sin(a) * .08, size * grow), l = [out ? .15 : -.15, .02];
                    put("brain", m);
                    eye(m, -.22, -.02, .66, .19, l, -.15, wink(q, .2), C.pink);
                    eye(m, .20, -.04, .68, .19, l, .15, wink(q, .2), C.pink);
                    put("ball", mul(m, box(0, -.27, .60, .10, .035, .04)), C.mouth, MAT.gloss);
                    legs(m, -.42, .22, -.95 - hop, a, f > 0 && f < 1 ? 1 : .1, .8, C.pink);
                    arms(m, .62, -.12, .1, [[.95, .10 + sin(a) * .2, .25], out ? [-.92, .42 + sin(q * 13) * .16, .3] : [-.95, .10 - sin(a) * .2, .25]], C.pink);
                    if (out && f > .3) for (let i = 0; i < 4; i++) puff([p[0] - .3 - i * .18, p[1] + .06, p[2]], .14 + i * .05, [.46, .43, .39], .4 - i * .09, PUFF.smoke, i, i);
                },
                draw(g, q, W) {
                    if (q > 1.0 && q < 2.6) G.bubble(g, "Я ВЫЙДУ НА МИНУТКУ", W * .5, G.box(G.board).y - G.H * .06, seg(q, 1.0, 1.25));
                }
            };
        },

        /* Дискета бежит по полосе загрузки и падает вместе с ней */
        update() {
            return {
                cues: [[2.5, () => A.tiptoe && A.tiptoe()], [4.35, A.scream]],
                scene(q, S) {
                    const size = fit(S, .52, .15), wide = min(420, G.W * .8), p01 = q < 4.3 ? .99 * outC(seg(q, .1, 2.4)) : lerp(.99, .03, smooth(seg(q, 4.3, 5.1))), k = seg(q, .05, .3) * (1 - seg(q, 6, 6.3)), run = q < 2.4 ? 1 - seg(q, 1.6, 2.4) : q > 4.3 && q < 5.1 ? 1 : 0, back0 = q > 4.3, bar = document.querySelector(".hard-update i");
                    if (!bar || k <= 0) return;
                    const r = bar.getBoundingClientRect(), hop = abs(sin(q * 12)) * .16 * max(run, .12), title = document.querySelector(".hard-update b").getBoundingClientRect(), p = S.at(G.W / 2 - wide / 2 + p01 * wide, title.top - 8, .8), m = trs(p[0], p[1] + (1.35 + hop) * size, p[2], 0, back0 ? -.6 : lerp(.6, 0, seg(q, 2, 2.5)), sin(q * 12) * .10 * run, size * k), l = back0 ? [-.2, -.1] : [sin(q * 2) * .15, -.05];
                    if (!r.width) return;
                    put("floppy", m);
                    eye(m, -.26, .06, .20, .21, l, back0 ? .4 : -.1, wink(q, .2), C.blue);
                    eye(m, .26, .06, .20, .21, l, back0 ? -.4 : .1, wink(q, .2), C.blue);
                    put("ball", mul(m, box(0, -.26, .16, .15, back0 ? .13 : .05, .05)), C.mouth, MAT.gloss);
                    legs(m, -.88, .34, -1.35 - hop, q * 24, run, .95);
                    arms(m, .90, .0, .05, back0 ? [[1.3, .85 + sin(q * 30) * .1, .1], [-1.3, .85 - sin(q * 30) * .1, .1]] : [[1.3, -.35 + sin(q * 24) * .2 * run, .2], [-1.3, -.35 - sin(q * 24) * .2 * run, .2]]);
                }
            };
        }
    };
};
