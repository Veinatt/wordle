/* Победные мультики: полиция, чемпион, неоновый занос, Рексзилла, нокаут */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { sparks, plume, pane } from "./scene.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, hash, V, M, MAT, C, add3, lin, put, floor, light, puff, PUFF, beam, cam, fly, own, plain, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, HALL, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;

// Отвалившееся колесо: три падают набок, одно укатывается к зрителю
const loose = (x, z, q) => {
    if (x > 0 && z > 0) return trs(.95 + q * .25, .34, z + q * 1.5, q * 4.4, q * .35, 0);
    const k = inQ(seg(q, .04 + z * .03, .42 + z * .03));
    return trs(x * (.84 + k * .42), lerp(.34, .12, k), z, 0, 0, -x * k * PI / 2);
};
// Машина целиком; o: руль, вращение колёс, мигалка; fall — секунд с тех пор, как отвалились колёса, wheels — где они стояли
export function car(root, col, t, o = {}) {
    put("car", root, col, -1);
    pane("glass", root, [.6, .8, 1], [0, 0, 0, .10], MAT.gloss);
    for (const x of [1, -1]) for (const z of [1.30, -1.32]) put("wheel", mul(o.wheels || root, o.fall > 0 ? loose(x, z, o.fall) : trs(x * .80, .34, z, 0, z > 0 ? o.steer || 0 : 0, 0, z > 0 ? 1 : 1.05)), [1, 1, 1]);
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
    own(() => put("copcap", mul(T, trs(0, .70, .04, -.12, 0, .06, .78))));
    return T;
};
function chopper(root, t) {
    put("heli", root);
    for (let i = 0; i < 2; i++) put("slab", mul(root, box(0, .92, 0, 5.6, .02, .16, 0, t * 26 + i * PI / 2, 0)), [.05, .05, .06], MAT.gloss);
    pane("tube", mul(root, box(0, .91, 0, 2.8, .012, 2.8)), [.5, .55, .6], [0, 0, 0, .12], MAT.matte);
    put("slab", mul(root, box(.08, .80, -2.56, .02, .9, .08, t * 30, 0, 0)), [.05, .05, .06], MAT.gloss);
}

// На телефоне кадр узкий: отъезжаем, чтобы крайние герои не срезались
const upright = (c, k) => K.view.w < 1 ? { ...c, z: c.z * k } : c;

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
    name: "Полиция слов", T: 10.2, cuts: [2.7, 4.7, 6.95],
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
        text(g, "«" + k.word + "»" + (k.won && k.tries ? ` с ${k.tries}-й попытки` : ""), 320, 984, 56, "#ffd83d", { fit: 600 });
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
        [.05, s => s.heli(4.6)], [.1, s => s.spy(1.6)], [1.74, s => s.gasp()], [1.85, s => s.siren(5)], [1.95, s => s.say("Стоять! Полиция слов!")], [2.7, s => s.chase(1.6)], [4.32, s => s.skid(.45)], [4.95, s => s.clink()], [5.5, s => s.clink()], [5.8, s => s.clink()], [6.3, s => s.clatter()],
        [7.3, s => s.shutter()], [7.9, s => s.shutter()], [8.5, s => s.shutter()], [8.95, s => s.stamp()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, mirror: 0, sun: [-.35, .75, .6], sunC: [1.0, 1.1, 1.5], sh: [[0, 1.1, 0], 4.6], fog: [.05, .04, .10, .018] };
        const police = (p, r) => {
            const f = down(t * 3) % 2;
            light(p, f ? [r, .1, .1] : [.1, .3, r * 1.3], 7);
        };
        if (t < 2.7) {
            /* Крадётся с мешком. Луч прошёл мимо — выдохнул. Луч вернулся */
            street(t);
            const CAUGHT = 1.72, dist = 1.75 * smooth(seg(t, -.25, .86)) + .75 * smooth(seg(t, 1.36, 1.74)), x = -2.35 + dist, caught = ease(t, CAUGHT, CAUGHT + .14), held = ease(t, .84, .92) * (1 - ease(t, 1.12, 1.3)), phew = ease(t, 1.12, 1.24) * (1 - ease(t, 1.34, 1.44));
            const calm = mix(mix({ ...R.sneak(dist * 4.2), t, open: .5, look: [.12, 0] }, { ...R.sneak(dist * 4.2), t, neck: [-.25, -.05], head: [-.35, -.05, 0], open: 1, angry: -1, blink: 0, look: [-.2, .2], jaw: 0, wag: 0 }, held), { t, y: -.14, lean: .12, bend: .10, neck: [-.45, .10], head: [-.55, .14, .12], open: .35, jaw: .30, blink: .5, hl: [-.02, -.10, .24], hr: [-.02, -.10, .24], tail: [0, -.05] }, phew);
            const B = rex(trs(x, 0, .4, 0, lerp(1.25, .22, caught)), mix(calm, { t, y: .02, lean: -.10, neck: [0, .02], head: [0, .10, 0], jaw: .42, open: 1, angry: -1, blink: 0, look: [0, .05], hl: [.12, .16, .16], hr: [.12, .16, .16], tail: [0, 1.0], wag: 0 }, caught), { shades: 0, chain: 1 });
            const bag = mul(B.chest, trs(0, -.05 - .4 * caught, -.62, .1, .3 * caught, 0, 1.0));
            put("sack", bag);
            if (caught < .3) word3d(mul(bag, trs(-.41, .36, 0, 0, -PI / 2, 0)), k.word, { size: .17, fit: .56, raw: 1, col: C.ink, deep: .5 });
            const h = [3.2 + sin(t * 1.3) * .3, 6.6 + sin(t * 2) * .15, -5.2], hr = trs(...h, .12, -.55, sin(t * 1.4) * .06, 1.05);
            const sweep = lerp(3.6, -4.2, smooth(seg(t, .35, 1.45))), aim = V.mix([sweep, 0, .9 + sin(t * 2.3) * .5], [x, .1, .4], ease(t, CAUGHT - .14, CAUGHT));
            chopper(hr, t);
            const nose = at(hr, [0, -.72, .7]);
            beam(nose, aim, .12, 1.35, [.75, .80, .95], .7);
            light([aim[0], 3.6, aim[2] + 1.6], [4.2, 4.4, 5.0], 4.2);
            light([x + .8, 2.6, 3.4], [.7, .8, 1.2], 5);
            puff(nose, 1.6, [.8, .9, 1], .7, PUFF.glow);
            if (t > 1.85) {
                // Набегают вразнобой и тормозят
                L.forEach((ch, i) => {
                    const s = i % 2 ? 1 : -1, j = down(i / 2), a = outC(seg(t, 1.85 + hash(i * 3) * .22, 2.35 + hash(i * 3) * .22));
                    cop(trs(x + s * lerp(7, 1.5 + j * .85, a), 0, 1.0 - j * .75, 0, -s * .75), ch, a < .97 ? tileMoves.run(t * 16, i) : { t, hl: [.14, .05, .42], hr: [.14, .05, .42], angry: .8, look: [-s * .2, .1] }, { seed: i, k: .70 });
                });
                police([-4, 1.6, 3], 5);
            }
            return { cam: quake(upright(fly(t, [[0, [-1.7, 1.05, 6.0], [-1.3, 1.2, .2], .32, .03], [1.6, [-.4, 1.15, 5.8], [-.5, 1.2, .3], .32, 0], [1.95, [.25, 1.6, 5.4], [.15, 1.40, .3], .35, 0], [2.7, [.3, 1.6, 5.4], [.15, 1.38, .3], .36, 0]]), 1.15), t, .06 * fade(t, CAUGHT, .4)), world: W, focus: [5.4, .5] };
        }
        if (t < 4.7) {
            /* Погоня: бежим на камеру, оглянулся — а впереди уже некуда */
            const u = t - 2.7, STOP = 1.6, s = clamp((u - STOP) / .38), go = 11 * min(u, STOP) + 2.1 * (1 - (1 - s) ** 2), shift = -go, brake = ease(u, STOP, STOP + .12), back = ease(u, .45, .62) * (1 - ease(u, 1.12, 1.28)), a = go * 1.36, x = sin(t * 3) * .45 * (1 - brake);
            street(t, { shift });
            const run = R.run(a);
            const B = rex(trs(x, 0, brake * .5, 0, .12 + sin(t * 3 + 1) * .10), mix({ ...run, t, lean: .22, neck: [back * .9 + run.neck[0], -.10], head: [back * .8, .16, 0], jaw: .35 + back * .3, tongue: .7 * (1 - back), open: 1, angry: -.9, blink: 0, look: [back * .2, .05] }, { t, y: -.22, lean: -.34, bend: .10, neck: [0, .12], head: [0, .22, 0], jaw: .9, open: 1, angry: -1, blink: 0, fl: [.06, .05, .48, -.45], fr: [.06, .05, .36, -.45], hl: [.18, .12, .22], hr: [.18, .12, .22], tail: [0, .5] }, brake), { shades: 0, chain: 1 });
            put("sack", mul(B.chest, trs(0, -.05 + abs(sin(a)) * .10, -.62, .1, .3, 0)));
            if (brake) for (let i = 0; i < 16; i++) {
                const q = clamp((u - STOP - i * .015) / .7);
                puff([x + (i % 2 ? .35 : -.35) + (hash(i) - .5) * .4, .08 + q * .4, .9 - q * 1.2 - hash(i * 3) * .4], .10 + q * .4, [.6, .6, .7], .5 * min(1, q * 9) * (1 - q), PUFF.smoke, i, i);
            }
            for (let i = 0; i < 3; i++) {
                const cx = [-2.9, 2.8, -.9][i], z = [-5.6, -7.0, -11][i] + sin(t * 2.2 + i * 2) * .8 + brake * 1.2, r = trs(cx + sin(t * 2.6 + i) * .4, .02 + abs(sin(t * 13 + i)) * .03, z, 0, cos(t * 2.6 + i) * .10);
                car(r, i ? [.72, .74, .78] : [.05, .06, .09], t + i * .2, { siren: 1 });
                cop(mul(r, trs(-.36, .28, -.25)), L[i % L.length], { t, hl: [-.05, .02, .36], hr: [-.05, .02, .36], angry: 1 }, { k: .66, seed: i });
                for (const q of [1, -1]) puff(at(r, [q * .60, .54, 2.35]), .55, [1, .95, .8], .6, PUFF.glow);
            }
            for (let i = 0; i < min(4, L.length); i++) cop(trs([-1.75, 1.75, -3.6, 3.7][i] + sin(t * 4 + i * 2) * .2, 0, [-2.2, -2.8, -3.4, -3.0][i] + sin(t * 1.7 + i * 2) * .5, 0, 0), L[(i + 3) % L.length], { ...tileMoves.panic(t * (.85 + i * .08), i), fear: 0, angry: 1, look: [0, .05] }, { seed: i + 3 });
            chopper(trs(sin(t) * 1.4, 7.2, -12, .25, sin(t) * .2, 0, 1.1), t);
            beam([sin(t) * 1.4, 6.5, -11], [x, 0, 0], .12, 1.4, [.45, .5, .6], .8);
            light([.6, 2.6, 3.0], [3.4 + brake * 3, 3.4 + brake * 3, 3.6 + brake * 3], 5.5);
            police([0, 2, -3.4], 7);
            return { cam: quake(upright(fly(t, [[2.7, [1.9, 1.25, 5.0], [.1, 1.35, -.4], .36, .06], [4.3, [-1.0, 1.45, 4.9], [0, 1.35, -.2], .34, -.05], [4.7, [-.8, 1.6, 4.8], [0, 1.30, .2], .32, 0]]), 1.15), t, .025 * (1 - s)), world: W, focus: [4.8, .4], post: { ca: 1.4 } };
        }
        if (t < 6.95) {
            /* Наручники не держатся на лапках */
            street(t);
            const DROP1 = 5.25, DROP2 = 6.0, peek = ease(t, 5.3, 5.42) * (1 - ease(t, 5.62, 5.75)) + ease(t, 6.05, 6.16) * (1 - ease(t, 6.36, 6.46)), shrug = ease(t, 6.42, 6.56);
            const B = rex(trs(0, 0, 0, 0, .16), mix(mix({ t, y: -.05, neck: [0, .02], head: [0, .10, 0], open: .6, angry: -.3, look: [0, .05], jaw: .05, hl: [-.06, -.02, .27], hr: [-.06, -.02, .27], palm: [0, 1, 0], tail: [0, .1] }, { t, y: -.08, bend: .10, neck: [0, .24], head: [0, .30, .06], open: .8, angry: -.5, look: [0, -.3], jaw: .10, hl: [-.02, -.04, .24], hr: [-.02, -.04, .24], palm: [0, 1, 0], tail: [0, .1] }, peek), { t, y: .0, side: .04, neck: [.05, 0], head: [0, .08, .24], open: .65, angry: -1, blink: 0, look: [0, .06], jaw: .22, hl: [.20, .08, .14], hr: [.20, .08, .14], palm: [0, 1, 0], tail: [.4, .35] }, shrug), { shades: 0, chain: 1 });
            const wrist = [0, 1.20, .62], pair = p => {
                for (const s of [1, -1]) put("hoop", trs(p[0] + s * .165, p[1], p[2], PI / 2 - .5, 0, s * .1, .12), C.steel, MAT.metal);
                rod([p[0] - .07, p[1], p[2]], [p[0] + .07, p[1], p[2]], .020, C.steel, 0, MAT.metal);
            };
            const throwAt = (from, on, off, v) => t < off ? V.mix(from, wrist, ease(t, on - .22, on)) : toss(wrist, v, t - off, { floor: .06, e: .4 });
            pair(throwAt([.95, .9, 1.25], 4.95, DROP1, [.5, .5, .5]));
            if (t > 5.45) pair(throwAt([-.95, .9, 1.25], 5.78, DROP2, [-.5, .8, .4]));
            for (const s of [1, -1]) {
                const q = s > 0 ? 0 : 1, on = s > 0 ? 4.95 : 5.78, off = s > 0 ? DROP1 : DROP2, reach = ease(t, on - .25, on) * (1 - ease(t, off - .12, off + .1)), oops = ease(t, off + .08, off + .2), h = [.10, lerp(-.25, .30, reach), .10 + .36 * reach];
                cop(trs(s * 1.32, 0, .78, 0, -s * .75), L[q % L.length], { t, y: -.02, lean: .16 * reach, hl: s > 0 ? [.1, -.3, .1] : h, hr: s > 0 ? h : [.1, -.3, .1], look: shrug ? [-s * .12, .3] : oops ? [-s * .1, -.3] : [-s * .15, .1], sad: oops * .8, angry: 1 - oops }, { k: .78, seed: q });
            }
            light([.4, 3, 3.0], [3.0, 3.0, 3.3], 5.5);
            police([-3.4, 1.5, 1.4], 4.5);
            return { cam: upright(fly(t, [[4.7, [.7, 1.75, 4.6], [0, 1.30, .2], .35, .02], [6.3, [.3, 1.75, 4.5], [0, 1.30, .2], .35, 0], [6.6, [.1, 1.85, 4.0], [0, 1.52, .2], .32, 0]]), 1.2), world: W, focus: [3.9, .6] };
        }
        /* Анфас, профиль… а это уже фотосессия */
        put("plane", box(0, 0, 0, 20, 1, 20), [.34, .33, .36], MAT.ceramic, [1.4, 0, 0, 0]);
        sign(box(0, 1.75, -1.35, 5.6, 4.6, 1), [0, 256, 640, 640]);
        put("hull", box(0, 3, -1.45, 20, 8, .1), [.45, .47, .50], MAT.wall);
        const prof = ease(t, 7.42, 7.66), star = ease(t, 8.02, 8.28), STAMP = 8.95, bump = fade(t, STAMP + .06, .5), proud = ease(t, 9.2, 9.4);
        const face = { t, y: -.03, neck: [0, .02], head: [0, .10, 0], jaw: .04, open: .5, angry: .2, blink: abs(t - 7.36) < .06 ? 1 : 0, tail: [.4, .1], hl: [-.02, -.12, .26], hr: [-.02, -.12, .26] };
        const side = { ...face, head: [0, 0, 0], tail: [0, .1], blink: abs(t - 7.96) < .06 ? 1 : 0 };
        const pose = { t, y: -.04 - bump * .10, lean: -.10, side: .16, twist: .30, bend: -.08, neck: [-.30, -.05], head: [-.25, .06, .20], jaw: .30 + proud * .25, open: .4, blink: 0, tail: [1.0, .8], hl: [.16, .14, .16], hr: [-.02, -.10, .22], fl: [.10, .10, .10, .5] };
        rex(trs(0, 0, -.05, 0, lerp(prof * PI / 2, .50, star)), mix(mix(face, side, prof), pose, star), { shades: ease(t, 8.12, 8.3), chain: 1 });
        // Табличку держат плитки: у Рекса лапки коротки
        own(() => {
            const pl = trs(0, .74 + bump * .05, 1.05, -.12);
            put("slab", mul(pl, box(0, 0, 0, 1.72, .40, .04)), [.05, .05, .06], MAT.gloss);
            sign(mul(pl, box(0, 0, .025, 1.68, .36, 1)), [0, 900, 640, 124]);
        });
        for (const s of [1, -1]) {
            const up = [.14, .22, .30], idle = [.1, -.3, .1], wow = s > 0 ? star : ease(t, 8.45, 8.6);
            cop(trs(s * 1.26, 0, .85, 0, -s * .45), L[s > 0 ? L.length - 1 : 0], { t, y: bump * .12, hl: s > 0 ? idle : up, hr: s > 0 ? up : idle, look: [-s * .2, .1 + wow * .15], angry: .6 * (1 - wow), fear: wow * .6 }, { k: .74, seed: s + 3 });
        }
        const st = seg(t, STAMP, STAMP + .08);
        if (st) sign(mul(trs(K.view.w < 1 ? -.90 : -1.62, 2.30 + (1 - K.view.w) * 1.5, .1, 0, .05, 0), box(0, 0, (1 - st) * 1.2, 1.7 * (2 - st), 1.4 * (2 - st), 1)), [640, 400, 384, 320]);
        const flash = fade(t, 7.3, .28) + fade(t, 7.9, .28) + fade(t, 8.5, .28);
        light([.5, 2.6, 3.8], [3 + flash * 10, 3 + flash * 10, 3 + flash * 11], 7);
        return { cam: quake(fly(t, [[6.95, [0, 1.85, 5.4], [0, 1.42, 0], .33, 0], [7.95, [0, 1.85, 5.2], [0, 1.42, 0], .33, 0], [8.4, [.1, 1.75, 5.0], [0, 1.34, 0], .35, -.05], [9.2, [.1, 1.75, 5.0], [0, 1.24, 0], .37, -.04], [10.2, [.1, 1.75, 4.9], [0, 1.24, 0], .37, -.03]]), t, .05 * fade(t, STAMP + .07, .4)), world: { ...W, sun: [-.3, .55, .8], sunC: [1.35, 1.3, 1.25], up: [.26, .26, .30], dn: [.2, .18, .17], rimA: [.3, .1, .1], rimB: [.1, .2, .4], fog: [0, 0, 0, 0], sh: [[0, 1.3, 0], 3.2] }, focus: [5, .3], post: { flash: flash * .22, sat: 1 } };
    },
    ink(e, t) {
        e.label("СТОЯТЬ! ПОЛИЦИЯ СЛОВ!", .5, .90, t - 1.9, 4.4, { len: .75, bg: "#ffe14d" });
        e.title("СЛИШКОМ УМНЫЙ!", .5, .91, t - 9.15, 7, { from: 9.15, rot: -.02 });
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
const crownOn = (B, slip = 0) => mul(B.head, trs(0, 1.76 - slip * .26, .10 + slip * .16, PI + .06 + slip * .20, 0, 0, 1.22)); // кубок вверх дном вместо шапки
export const champion = {
    name: "Чемпион", T: 10.6, cuts: [2.1, 4.8, 8.2],
    signs(g) {
        ["1", "2", "3"].forEach((n, i) => text(g, n, 128 + i * 256, 128, 210, "#ffe9a8", { line: "#5b1016", width: 18 }));
    },
    cues: [
        [.05, s => { s.cheer(2.4); s.epic(2.1); }], [2.2, s => s.grunt()], [2.72, s => s.grunt()], [2.98, s => s.clunk()], [3.52, s => s.chomp()], [3.98, s => s.whoosh()], [4.42, s => s.clunk()], [4.8, s => s.fanfare()], [4.85, s => s.cheer(1.6)], [5.1, s => s.firework()], [6.0, s => { s.whoosh(); s.whistleUp(.6); }], [6.9, s => s.whistleDown(.5)], [7.4, s => { s.boom(.8); s.thud(); }],
        [8.2, s => s.epic(2.3)], [8.5, s => s.firework()], [9.2, s => s.firework()], [9.72, s => s.clunk()]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, sun: [-.4, .65, .70], sunC: [2.3, 2.15, 1.95], up: [.24, .26, .38], dn: [.12, .14, .10], rimA: [.5, .4, .3], rimB: [.3, .5, .9], fog: [.05, .06, .14, .010], sh: [[0, 1.8, 0], 5] };
        stadium(t);
        for (let i = 0; i < 9; i++) {
            const s = [.8, 5.0, 5.6, 6.3, 8.3, 8.75, 9.2, 9.65, 10.0][i];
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
        const second = (p, x = -2.0, y = .65, z = 0, a = .25) => {
            const r = trs(x, y, z, 0, a, 0, 1.12), m = man(r, p, {});
            put("tube", mul(m.chest, box(.0, .20, .24, .13, .03, .13, PI / 2)), [.75, .77, .82], MAT.metal, [0, 0, .15, 0]);
        };
        const third = (p, x = 2.0, y = .41, z = 0, a = -.25) => plain(() => tile(trs(x, y, z, 0, a), "Ы", p, { k: .8, col: C.near }));
        if (t < 4.8) {
            /* Кубок не поднять такими лапками. Зато есть зубы */
            podium();
            const HIT = 4.42, home = [.62, 1.03, .30], root = trs(-.50, 1.03, -.12, 0, lerp(.35, .85, ease(t, 1.7, 2.1)) - .35 * ease(t, 4.05, 4.3));
            const grab = ease(t, 2.1, 2.3) * (1 - ease(t, 3.02, 3.14)), heave = ease(t, 2.62, 2.8) * (1 - ease(t, 2.92, 2.98)), idea = ease(t, 3.02, 3.14) * (1 - ease(t, 3.32, 3.44)), bite = ease(t, 3.34, 3.52), lift = ease(t, 3.62, 3.92), fling = ease(t, 3.94, 4.04), dizzy = t > HIT ? 1 : 0, w = sin(t * 38) * .02;
            let p = mix({ ...R.stand(t), jaw: .4 + sin(t * 9) * .1, neck: [sin(t * 2.4) * .25, 0], head: [0, .08, sin(t * 4.8) * .08], hl: [.18, .10 + sin(t * 13) * .10, .16], hr: [.04, -.14, .20], tail: [.3, .3] }, { t, y: -.18 + heave * .06, lean: .30 - heave * .18, bend: .16, neck: [0, .06], head: [0, .14, 0], hl: [-.04, -.10 + w * (1 + heave * 2), .30], hr: [-.04, -.10 - w * (1 + heave * 2), .30], jaw: .10 + heave * .3, angry: 1, open: .5, look: [0, -.2], blink: heave > .5 ? 1 : 0, tail: [0, .5 + heave * .4] }, grab);
            p = mix(p, { t, y: -.05, neck: [-.45, 0], head: [-.40, .10, .20], open: .85, angry: -.5, blink: 0, jaw: .06, look: [-.05, .05], hl: [-.02, -.14, .22], hr: [-.02, -.14, .22], tail: [0, .1] }, idea);
            p = mix(p, { t, y: -.12, lean: .38, bend: .10, neck: [0, .10], head: [0, .16, 0], jaw: .8 - .6 * ease(t, 3.48, 3.54), angry: 1, open: .5, blink: 0, tail: [0, .7], hl: [.12, 0, .16], hr: [.12, 0, .16] }, bite);
            p = mix(p, { t, y: -.02, lean: -.12, bend: -.05, neck: [0, -.22], head: [0, -.12, 0], jaw: .18, angry: .8, open: .6, blink: 0, tail: [0, .3], hl: [.16, .06, .16], hr: [.16, .06, .16] }, lift);
            p = mix(p, { t, y: .02, lean: -.12, neck: [0, -.24], head: [0, -.32, 0], jaw: .7, angry: -.8, open: 1, blink: 0, look: [0, .3], tail: [0, .2], hl: [.12, .10, .18], hr: [.12, .10, .18] }, fling);
            if (dizzy) {
                const q = Math.exp(-(t - HIT) * 6);
                p = { t, y: -.05 - q * .22, bend: q * .25, side: sin(t * 7) * .06, neck: [sin(t * 5) * .10, q * .3], head: [0, .10 + q * .25, sin(t * 6) * .12], jaw: .35, tongue: .8, tail: [0, .1], hl: [.10, -.05, .2], hr: [.10, -.05, .2] };
            }
            const B = rex(root, p, { shades: t < 3.94 ? 0 : null, chain: 1 }), teeth = at(B.jaw, [0, .10, .74]), held = [teeth[0] + .70, teeth[1] - 1.05, teeth[2] + .10], crown = crownOn(B);
            const sway = lift * sin((t - 3.62) * 14) * .16;
            let cup;
            if (dizzy) cup = crown;
            else if (t < 4.0) cup = trs(...V.mix([home[0], home[1] + heave * .05, home[2]], held, lift), 0, 0, grab * w * (1 + heave * 3) + sway);
            else {
                const q = seg(t, 4.0, HIT), c = V.mix(held, at(crown, [0, 0, 0]), q);
                cup = trs(c[0], c[1] + 4 * 1.0 * q * (1 - q), c[2], q * PI, 0, sway * (1 - q), lerp(1, 1.22, q));
            }
            put("cup", cup);
            if (dizzy) for (let i = 0; i < 5; i++) {
                const a = t * 6 + i / 5 * TAU, q = at(B.head, [cos(a) * .85, .55 + sin(a * 2) * .05, .15 + sin(a) * .85]);
                put("ball", trs(...q, 0, 0, 0, .055), C.gold, MAT.glow, [4, 0, 0, 0]);
            }
            const flinch = fade(t, HIT, .5), up = ease(t, 4.0, 4.15);
            second({ ...manMoves.stand(t), sad: 1 - up, brow: up, mouth: up * .6, head: [.45, up * -.35 * (1 - dizzy) + flinch * .2, 0], look: [.12, .1 + up * .2], y: -flinch * .06, blink: flinch > .5 ? 1 : 0, fear: up });
            third(t < 3.9 ? tileMoves.cheer(t * .8, 2) : { t, look: [-.15, .3], fear: up, hl: [.1, -.2, .2], hr: [.1, -.2, .2], squash: flinch * .2 });
            confetti(t, { n: 80, w: 12, d: 8, h: 7, spread: 4 });
            if (t < 2.1) return { cam: upright(fly(t, [[0, [-4.4, 4.6, 11.5], [0, 2.2, -1], .46, .10], [1.6, [.7, 1.9, 7.2], [0, 1.75, 0], .36, 0], [2.1, [.75, 1.9, 7.0], [0, 1.75, 0], .36, 0]]), 1.08), world: W, focus: [8, .25] };
            return { cam: quake(upright(fly(t, [[2.1, [.7, 2.35, 5.2], [.05, 2.05, .1], .34, .03], [3.5, [.4, 2.35, 5.0], [.05, 2.05, .1], .34, 0], [4.05, [.2, 2.4, 5.9], [0, 2.65, 0], .41, -.02], [4.8, [.1, 2.4, 5.8], [0, 2.60, 0], .41, 0]]), 1.15), t, .06 * fade(t, 2.98, .25) + .10 * fade(t, HIT, .4)), world: W, focus: [5, .5] };
        }
        if (t < 8.2) {
            /* Качают! Раз, два, и-и-и… где он? */
            podium();
            const LAND = 7.4, flips = [[4.8, .55], [5.35, .65], [6.0, LAND - 6.0]], [from, len] = flips[t < 5.35 ? 0 : t < 6.0 ? 1 : 2], q = (t - from) / len, h = t < LAND ? q * (1 - q) * 4 * len * len * (len > 1 && K.view.w < 1 ? 5 : 2.9) : 0, crash = t - LAND, fell = crash > 0;
            const part = ease(t, 6.95, 7.22), base = lerp(1.72, .42, ease(t, 6.6, 6.7)), boing = fell ? abs(sin(crash * 13)) * Math.exp(-crash * 7) * .35 : 0;
            const B = rex(mul(trs(0, base + h + boing, 2.5, -PI / 2, PI / 2 + .32, 0), trs(0, -1.05, 0)), fell ? { t, fly: 1, neck: [0, -.05], head: [sin(t * 5) * .1, 0, 0], jaw: .5, tongue: 1, blink: .6, fl: [.18, .05, .30, .1], fr: [.18, .05, .36, .1], hl: [.26, .10, .06], hr: [.26, .10, .06], tail: [0, -.9], wag: .05 } : { t, fly: 1, neck: [0, .25], head: [0, .10, sin(t * 6) * .1], jaw: t < 6.0 ? .8 : 1, open: 1, angry: -.8, blink: 0, fl: [.12, .05, .25 + sin(t * 12) * .15, .2], fr: [.12, .05, .25 - sin(t * 12) * .15, .2], hl: [.20, .10 + sin(t * 22) * .06, .16], hr: [.20, .10 - sin(t * 22) * .06, .16], tail: [0, -.9], wag: .15 }, { chain: 1 });
            put("cup", crownOn(B));
            const give = t < 6.05 ? max(1 - q / .16, (q - .84) / .16, 0) : 0;
            L.forEach((ch, i) => {
                const n = L.length, a = (i + .5) / n * 2 - 1, s = a < 0 ? -1 : 1, x = a * 1.95 + s * part * (1.45 - abs(a) * .65), z = 2.5 + (i % 2 ? .42 : -.30) + part * .2, wait = ease(t, 6.3 + hash(i) * .2, 6.5 + hash(i) * .2), scared = ease(t, 6.9, 7.0), glance = wait * (1 - scared) * (i % 2 ? 1 : 0);
                const hold = { t, y: .10 * give, squash: .16 * give, hl: [.10, .78 - .2 * give, .05], hr: [.10, .78 - .2 * give, .05], look: [0, .32], palm: [0, 1, 0] };
                const watch = { t, hl: [.12, lerp(-.3, .5, scared), .12], hr: [.12, lerp(-.3, .5, scared), .12], look: [glance * .3 * sin(t * 6), lerp(.34, .05, glance)], fear: scared, y: fell ? abs(sin(crash * 9 + i)) * .22 * Math.exp(-crash * 4) : 0 };
                const peep = ease(t, 7.65, 7.8);
                tile(trs(x, 0, z, 0, -s * part * .7), ch, mix(mix(hold, watch, wait), { t, hl: [.1, -.3, .15], hr: [.1, -.3, .15], look: [-s * .2, -.2], sad: .7, lean: .14, y: 0 }, peep), { k: min(.72, 4.4 / L.length), seed: i });
            });
            if (fell) for (let i = 0; i < 30; i++) {
                const a = i / 30 * TAU, u = crash / .9, d = .7 + outC(u) * 1.3;
                if (u < 1) puff([cos(a) * d * 1.2, .10 + u * .3, 2.3 + sin(a) * d * .7], .16 + u * .35, [.45, .42, .30], .55 * (1 - u), PUFF.smoke, a, i);
            }
            second({ ...manMoves.stand(t), sad: fell ? 0 : 1, smile: fell ? 1 : 0, mouth: fell ? .5 : .4, head: [.45, fell ? .2 : clamp(-.15 - h * .12, -.5, 0), 0], look: [0, fell ? -.2 : .2] });
            third({ ...tileMoves.stand(t, 2), look: [-.15, fell ? -.1 : .3] });
            confetti(t, { n: 80, w: 12, d: 8, h: 7, spread: 4 });
            return { cam: quake(upright(fly(t, [[4.8, [-1.4, 1.3, 9.6], [-.2, 2.2, 1.8], .36, -.03], [6.1, [-.3, 1.2, 9.6], [-.2, 2.3, 1.8], .36, 0], [7.0, [0, 1.3, 9.4], [0, 1.9, 1.8], .32, 0], [8.2, [.5, 1.6, 8.6], [0, 1.15, 2.2], .28, .02]]), 1.35), t, .16 * fade(t, LAND, .5)), world: { ...W, sh: [[0, 1.8, 2.4], 4.6] }, focus: [7.2, .3] };
        }
        /* Слово золотом во всё поле, а чемпион его не видит */
        const u = t - 8.2, SLIP = 9.72, slip = back2(seg(t, SLIP - .12, SLIP + .12)), lost = ease(t, SLIP, SLIP + .14), v = K.view.w;
        word3d(trs(0, 5.1 + (1 - v) * .9, -.6), k.word, { size: 2.3, fit: v < 1 ? 11 : 9, col: C.gold, mat: MAT.metal, ex: [.05, 0, .04, 0], each: i => {
            const q = seg(u, .1 + i * .08, .55 + i * .08), y = q < 1 ? lerp(-5.5, .9, outC(q)) + sin(q * PI) * .5 : .9;
            return { y: y + sin(t * 2.6 + i * .7) * .05 * seg(u, 1.1, 1.5), ry: (1 - outC(q)) * 3 };
        } });
        const B = rex(trs(0, 0, 3.0, 0, .30), mix({ ...R.joy(t), head: [sin(t * 3.5) * .10, .08, sin(t * 7) * .10], neck: [0, 0] }, { t, y: -.06, neck: [sin(t * 5) * .35, .06], head: [sin(t * 5 - .5) * .3, .10, 0], jaw: .12, tail: [0, .1], hl: [.16, .02 + sin(t * 9) * .05, .28], hr: [.16, .02 - sin(t * 9) * .05, .28], palm: [0, 0, 1] }, lost), { chain: 1 });
        put("cup", crownOn(B, slip));
        second({ ...manMoves.stand(t), sad: 1 - lost, smile: lost, mouth: lost * .7, head: [.3, lost ? sin(t * 20) * .05 : 0, 0], look: [.1, .1], hl: [-.08, -.10, .24 + abs(sin(t * 4)) * .05], hr: [-.08, -.10, .24 + abs(sin(t * 4)) * .05] }, -1.75 * (.35 + .65 * v), 0, 2.9, .4);
        third(lost ? { t, look: [-.2, .2], fear: .6, hl: [-.1, .45, .25], hr: [-.1, .45, .25] } : tileMoves.cheer(t, 1), 1.75 * (.35 + .65 * v), 0, 2.9, -.4);
        confetti(t, { n: 120, w: 14, d: 8, h: 8, at: [0, 0, 2], spread: 4 });
        return { cam: quake(fly(t, [[8.2, [0, 1.0, 9.4], [0, 2.9, 0], .43, .04], [9.4, [.2, 1.5, 9.2], [0, 2.95, 0], .43, 0], [10.6, [.2, 1.6, 8.9], [0, 2.9, 0], .43, 0]]), t, .05 * fade(t, SLIP, .3)), world: { ...W, sh: [[0, 2, 1.4], 7] }, focus: [7.5, .2] };
    },
    ink(e, t) {
        e.title("ЧЕМПИОН!", .5, .91, t - 8.8, 9, { from: 8.8, rot: -.02 });
    }
};
const back2 = k => k <= 0 ? 0 : K.back(k);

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
    const sunk = o.fall > 0 ? min(.20, o.fall * o.fall * 9) - abs(sin(o.fall * 16)) * .05 * Math.exp(-o.fall * 5) : 0;
    const ground = root;
    if (sunk) root = mul(root, trs(0, -sunk, 0));
    car(root, o.col || [.62, .02, .06], t, { steer: o.steer, wheels: ground, fall: o.fall });
    const B = rex(mul(root, trs(-.05, -.42, -.42, 0, 0, 0, .92)), { t, fly: 1, fl: [-.10, .75, .35, 0], fr: [-.10, .75, .35, 0], neck: [(o.steer || 0) * .8, -.05], head: [(o.steer || 0) * .6, .02, -(o.steer || 0) * .4], jaw: o.jaw ?? .15, tongue: o.tongue || 0, hl: [-.02, -.02, .26], hr: [-.02, -.02, .26], ...o.pose }, { shades: o.shades ?? 1, chain: 1, noTail: 1 });
    put("hoop", mul(root, trs(-.05, .92, .10, 1.1, 0, (o.steer || 0) * 2, .20)), C.black, MAT.leather);
    // Буквы сидят сзади и визжат
    k.chars.forEach((ch, i) => {
        const n = k.chars.length, x = (i - (n - 1) / 2) * (1.5 / Math.max(3, n - 1)), T = mul(root, trs(x, .66 + (i % 2) * .16, -1.52 - (i % 2) * .22));
        tile(T, ch, o.crew ? o.crew(i) : { ...tileMoves.panic(t, i), y: abs(sin(t * 9 + i)) * .08, fl: [0, .1, 0, 0], fr: [0, .1, 0, 0] }, { k: .44, seed: i, back: 1 });
    });
    for (const s of [1, -1]) puff(at(root, [s * .60, .54, 2.4]), .5, [1, .9, .75], .6, PUFF.glow);
    return B;
}
export const neon80 = {
    name: "Неоновый занос", T: 10.6, cuts: [2.4, 4.6, 6.6],
    cues: [
        [.05, s => s.synth(9)], [.25, s => s.engine(.9)], [.98, s => s.click()], [1.25, s => s.engine(1.1)], [1.85, s => { s.skid(.6); s.whoosh(); }], [2.4, s => s.engineRun(2.2)], [4.6, s => s.skid(1.9)], [6.6, s => s.engineRun(.8)], [7.08, s => s.whoosh()], [7.45, s => { s.crash(); s.boom(.8); }], [8.32, s => { s.thud(); s.skid(.5); }], [9.42, s => s.clunk()], [9.55, s => s.clatter()]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, seat = (p, i) => ({ t, fl: [0, .1, 0, 0], fr: [0, .1, 0, 0], ...p });
        if (t < 2.4) {
            /* Очки надеты, мотор ревёт, старт… задним ходом */
            retro(t, 0);
            const GO = 1.85, u = max(0, t - GO), rev = fade(t, .25, .8) + fade(t, 1.25, 1.2), cool = ease(t, .75, 1.0), root = trs(0, sin(t * 70) * .006, -13 * u - 12 * u * u, .03 * rev - (u ? .08 : 0), -u * .25, 0);
            racer(root, t, k, {
                shades: cool, jaw: .10, crew: i => u ? seat({ fear: 1, hl: [.05, .5, .3], hr: [.05, .5, .3], look: [0, .1] }) : seat({ hl: [.1, -.1, .15], hr: [.1, -.1, .15], look: [sin(t * 2 + i * 3) * .2, .1], y: abs(sin(t * 5 + i * 1.7)) * .05 }),
                pose: u ? { neck: [0, -.1], head: [0, .05, 0], jaw: .9, open: 1, angry: -1 } : { neck: [.10, 0], head: [.05 - cool * .1, .08 - .14 * fade(t, 1.02, .5), .10 * ease(t, 1.15, 1.35)], jaw: .08 + .16 * ease(t, 1.1, 1.3), open: .5, angry: .5 }
            });
            for (const s of [1, -1]) plume(t, [s * .5, .3, -2.2], { n: 10, life: .8, v: [0, .5, -1.6], size: .22, spread: .3, c: [.5, .35, .6], a: .5 });
            if (u) for (let i = 0; i < 26; i++) {
                const q = u * 1.7 - i * .012;
                if (q > 0) puff([(i % 2 ? .8 : -.8) + (hash(i) - .5) * .5, .15 + q * .6, 1.4 + q * 1.4 * hash(i * 3) - hash(i * 5) * 2], .16 + q * .6, [.7, .4, .7], .5 * max(0, 1 - q), PUFF.smoke, i, i);
            }
            light([.6, 2.4, 3.6], [3.6, 2.4, 3.0], 7);
            return { cam: quake(upright(fly(t, [[0, [2.1, .8, 5.2], [0, .95, 0], .36, .05], [.95, [.75, 1.7, 3.5], [0, 1.38, -.3], .29, 0], [1.8, [.55, 1.65, 3.6], [0, 1.35, -.3], .30, 0], [2.4, [.4, 1.5, 4.0], [0, 1.2, -1.5], .32, 0]]), 1.1), t, .010 * rev + .03 * fade(t, GO, .5)), world: { ...RETRO, sun: [.05, .30, -.95], up: [.44, .28, .56] }, focus: [3.4, .5], post: { bloom: .24 } };
        }
        if (t < 4.6) {
            /* Ворота загораются, когда мы под ними пролетаем. Их всегда семь, буквы слова идут по кругу */
            const s = (t - 2.4) * 27, sway = sin((t - 2.4) * 2.7), x = sway * 1.0, yaw = cos((t - 2.4) * 2.7) * .16, root = trs(x, .02, 0, 0, yaw, -yaw * .3);
            retro(t, -s);
            racer(root, t, k, { steer: yaw * 1.6, pose: { neck: [yaw * 1.4, -.04], head: [yaw, .08, -yaw * .9], jaw: .55, tongue: .8 }, crew: i => seat({ hl: [.12, .55 + sin(t * 11 + i * 2) * .12, .05], hr: [.12, .55 - sin(t * 9 + i) * .12, .05], look: [yaw, .15], side: -yaw * 1.6 + sin(t * 8 + i) * .05, fear: .4 + .4 * (i % 2), y: abs(sin(t * 8 + i * 1.7)) * .10 }) });
            let glow = 0;
            for (let i = 0; i < 7; i++) {
                const z = 4 + i * 8.2 - s, lit = z < 0;
                if (z > 13) continue;
                const hot = lit ? Math.exp(z * .22) : 0, c = V.mix(i % 2 ? CY : PINK, [1, .75, .25], hot), g = 2.0 + hot * 3;
                if (lit) glow = max(glow, Math.exp(z * .16));
                for (const q of [1, -1]) {
                    rod([q * 4.2, 0, z], [q * 4.2, 3.7, z], .06, c, g);
                    rod([q * 4.2, 3.7, z], [q * 1.1, 4.3, z], .06, c, g);
                }
                if (z < 3) put("@" + L[i % n], trs(0, 4.1, z, 0, 0, 0, 1.6), c, MAT.glow, [1.0 + hot * .8, 0, 0, 0]);
            }
            light([x * .5, 3.0, 3.4], [2.6 + glow * 3, 1.8 + glow * 1.8, 2.6], 8);
            return { cam: quake(fly(t, [[2.4, [2.6, .9, 6.0], [x * .5, 1.5, 0], .40, .07], [3.6, [-.4, 1.5, 6.2], [x * .5, 1.9, -1], .42, 0], [4.6, [-1.6, 1.7, 5.8], [x * .5, 1.8, -1], .42, -.05]]), t, .02), world: { ...RETRO, up: [.42, .24, .56], sh: [[0, .8, 0], 5] }, focus: [6.2, .3], post: { ca: 1.4, bloom: .22 } };
        }
        if (t < 6.6) {
            /* Занос вокруг камеры: сзади паника, за рулём — курорт */
            retro(t, 60);
            const turn = q => lerp(-2.0, 2.6, q * .6 + smooth(q) * .4), u = seg(t, 4.6, 6.6), a = turn(u), r = 5.2, p = [sin(a) * r, 0, -cos(a) * r - 1], root = trs(p[0], .02, p[2], 0, -a + .62 + sin(t * 5) * .06, -.05), wink = ease(t, 5.55, 5.75);
            const B = racer(root, t, k, { steer: -.5, pose: { neck: [-.25 - wink * .20, .02], head: [-.20 - wink * .25, .06, wink * .16], jaw: .10 + wink * .22, hr: wink ? [.22, .02 + wink * .18 + sin(t * 14) * .04, .12] : [-.02, -.02, .26] }, crew: i => seat({ ...tileMoves.panic(t, i), y: abs(sin(t * 9 + i)) * .08, fl: [0, .1, 0, 0], fr: [0, .1, 0, 0], side: .35 + sin(t * 13 + i * 2) * .08 }) });
            for (let i = 0; i < 44; i++) {
                const q = i / 44, ta = t - q, h = hash(i);
                if (ta < 4.6) continue;
                const b = turn(seg(ta, 4.6, 6.6));
                puff([sin(b) * (r + .1 + h), .25 + q * .9, -cos(b) * (r + .1 + h) - 1], .45 + q * 1.1, i % 2 ? [.85, .35, .75] : [.45, .55, .9], .45 * (1 - q), PUFF.smoke, h * 6, h * 9);
            }
            sparks((t * 3) % 1 * .5, at(root, [-.8, .1, -1.4]), 2.4, { n: 18, seed: down(t * 3) * 11, g: 6, size: .06 });
            const c = at(B.chest, [0, 0, 0]);
            light([c[0] * .55, 2.2, (c[2] + 1) * .55 - 1], [3.4, 2.2, 3.0], 6);
            return { cam: quake(cam([0, 1.35, -.6], [sin(a - .04) * 5, 1.0, -cos(a - .04) * 5 - 1], .36, .07), t, .015), world: { ...RETRO, up: [.42, .24, .56], sh: [[p[0], .8, p[2]], 4] }, focus: [5, .4], post: { ca: 1.4, bloom: .22 } };
        }
        /* Прыжок сквозь неоновое слово, идеальная парковка… и колёса */
        const u = t - 6.6, HIT = 7.45, LAND = 8.32, FALL = 9.4, keys = [[0, -24], [.42, -13.2], [HIT - 6.6, -4.2], [LAND - 6.6, .2], [2.25, 1.9]];
        let i0 = 0;
        while (i0 < 3 && u > keys[i0 + 1][0]) i0++;
        const g = seg(u, keys[i0][0], keys[i0 + 1][0]), z = lerp(keys[i0][1], keys[i0 + 1][1], i0 === 3 ? outC(g) : g), w = clamp((z + 13.2) / 13.4), air = w > 0 && t < LAND, y = air ? 1.3 * (1 - w) + 7.2 * w * (1 - w) : z > -17.6 && z < -13 ? (z + 17.6) / 4.4 * 1.3 : 0, spin = ease(t, LAND - .02, 8.8), hit = t - HIT, fall = t - FALL, dip = fade(t, LAND, .5), nod = ease(t, 8.85, 9.05), oops = ease(t, FALL + .22, FALL + .4);
        retro(t, 80);
        put("slab", mul(trs(0, .55, -15.4, -.29), box(0, 0, 0, 4.4, .14, 4.8)), [.06, .05, .10], MAT.gloss);
        for (const q of [1, -1]) rod([q * 2.2, -.1, -17.7], [q * 2.2, 1.30, -13.1], .06, CY, 4);
        racer(trs(0, y + .02 - dip * .08, z, air ? lerp(-.32, .16, w) : y > 0 ? -.29 : 0, spin * -.62, 0), t, k, {
            fall: max(0, fall), shades: 1 - .85 * oops,
            pose: t < LAND ? { neck: [0, -.02], head: [0, .10, 0], jaw: .9, tongue: 1 } : { neck: [.35 * spin, .02], head: [.25 * spin + sin(max(0, fall) * 7) * .2 * oops, .06 + nod * .05 * sin(t * 9) * (1 - oops) + oops * .10, .12 * nod * (1 - oops)], jaw: .20 + oops * .15, open: .5 + oops * .5, angry: .5 - oops * 1.4, blink: 0 },
            crew: i => t < LAND ? { ...tileMoves.panic(t, i), y: .12 + abs(sin(t * 9 + i)) * .10, fl: [0, .1, 0, 0], fr: [0, .1, 0, 0] } : fall < 0 ? seat({ hl: [.15, .6 + sin(t * 12 + i * 2) * .1, .05], hr: [.15, .6 - sin(t * 12 + i) * .1, .05], y: abs(sin(t * 6 + i * 1.9)) * .12, look: [0, .1] }) : seat({ hl: [.1, -.2, .2], hr: [.1, -.2, .2], fear: .8, look: [i % 2 ? .25 : -.25, -.25] })
        });
        // Осколки разлетаются и снова собираются в небе
        const join = ease(t, 8.45, 9.1), blink = t > 9.1 && t < 9.35 && down(t * 24) % 2 ? .5 : 1.5;
        word3d(trs(0, 3.5, -4.2), k.word, { size: 2.2, fit: 8.6, col: [1, .22, .55], mat: MAT.glow, ex: [1.6, 0, 0, 0], each: i => {
            if (hit < 0) return { ex: [1.5 + sin(t * 40 + i) * .15, 0, 0, 0] };
            const c = (i - (n - 1) / 2), q = hit * .5, p = [c * 1.2 * K.view.w ** 2 * outC(q * 1.4), (3 + hash(i) * 1.6) * q - 1.6 * q * q, 2.5 * q].map((v, j) => lerp(v, [0, 1.0, 0][j], join)), s = 1 - join, col = i % 2 ? [.1, .7, 1] : [1, .22, .55];
            return { x: p[0], y: p[1], z: p[2], rx: q * 1.6 * (hash(i * 5) - .5) * s, ry: q * 1.8 * (hash(i * 7) - .5) * s, rz: q * 2.4 * (hash(i * 9) - .5) * s, ex: [blink, 0, 0, 0], col };
        } });
        if (hit > 0) for (let i = 0; i < 3; i++) sparks(hit * .6, [(i - 1) * 2.4, 3.4, -4], 5, { n: 30, seed: i * 40, g: 2, size: .09, c: i % 2 ? [.6, 3, 5] : [5, .8, 3] });
        if (t > LAND) for (let i = 0; i < 24; i++) {
            const q = (t - LAND) * 1.1 - i * .015;
            if (q > 0 && q < 1) puff([(i % 2 ? 1 : -1) * (.9 + q * .8 * hash(i)), .12 + q * .5, z - 1.4 + hash(i * 3)], .18 + q * .5, [.75, .42, .75], .5 * (1 - q), PUFF.smoke, i, i);
        }
        light([1.0, 2.6, max(-2, z) + 3.6], [3.8, 2.4, 3.2], 8);
        return { cam: quake(fly(t, [[6.6, [3.2, .7, .8], [0, 1.6, -13], .30, .06], [7.45, [2.6, .9, 2.2], [0, 2.9, -4.6], .46, .03], [8.3, [1.3, 1.3, 7.2], [0, 2.1, .4], .42, -.02], [9.0, [.7, 1.5, 7.7], [0, 1.80, 1], .40, 0], [10.6, [.6, 1.4, 7.4], [0, 1.72, 1], .40, 0]]), t, .08 * fade(t, HIT, .5) + .08 * fade(t, LAND, .4) + .05 * fade(t, FALL + .15, .3)), world: { ...RETRO, up: [.42, .24, .56], sh: [[0, 1.4, z], 5] }, focus: [6, .15], post: { bloom: .20, ca: 1.4, flash: .15 * fade(t, HIT, .15) } };
    },
    ink(e, t) {
        e.title("ДРИФТ!", .5, .90, t - 4.9, 10, { from: 4.9, out: 6.45, rot: -.05, cols: ["#fff", "#7ff0ff", "#ff4fb0"], side: "#3b0f5c" });
        e.title("НЕОН, ДЕТКА!", .5, .91, t - 8.75, 8, { from: 8.75, out: 9.3, rot: -.03, cols: ["#fff", "#7ff0ff", "#ff4fb0"], side: "#3b0f5c" });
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
    plain(() => add("@" + ch, box(0, -.02, .41, .52, .52, .55), C.white));
    for (const q of [1, -1]) {
        add("ball", trs(q * .185, .555, .20, 0, 0, 0, .18), [.06, .06, .08], MAT.eye, [0, .10, .34, 0]);
        add("limb", limb([q * .48, .05, 0], [q * .70 + sin(a * 1.3 + q) * .1, .80, .06], .05), C.ink, MAT.cloth);
        add("ball", trs(q * .72 + sin(a * 1.3 + q) * .1, .86, .06, 0, 0, 0, .10), C.white, MAT.matte);
        add("limb", limb([q * .2, -.48, 0], [q * .2, -.86 + max(0, sin(a + q * PI / 2)) * .2, cos(a + q * PI / 2) * .3], .05), C.ink, MAT.cloth);
    }
}
const CITY = "АБВГДЕЖЗИКЛМНОПРСТ"; // горожане не из слова игрока: они часть города
// Винт съеденного вертолёта; k — размер, spin — угол
function rotor(m, spin, k = 1) {
    put("tube", mul(m, box(0, 0, 0, .025 * k, .20 * k, .025 * k)), C.steel, MAT.metal);
    put("ball", mul(m, trs(0, .20 * k, 0, 0, 0, 0, .05 * k)), C.red, MAT.gloss);
    for (let i = 0; i < 2; i++) put("slab", mul(m, box(0, .19 * k, 0, 1.25 * k, .022 * k, .11 * k, 0, spin + i * PI / 2, .03)), [.05, .05, .06], MAT.gloss);
}
const onHead = B => mul(B.head, trs(0, .40, -.04, -.10, 0, 0));
export const kaiju = {
    name: "Рексзилла", T: 10.8, cuts: [2.4, 4.9, 7.4],
    cues: [
        [.05, s => s.screamCrowd(2.3)], [.45, s => s.stomp()], [1.05, s => s.stomp()], [1.5, s => s.roar(.9)], [2.4, s => s.heli(.9)], [3.12, s => s.chomp()], [3.3, s => s.chomp()], [3.52, s => s.gulp()], [3.8, s => s.boom(.5)], [4.05, s => s.burp()], [4.62, s => s.pop()],
        ...Array.from({ length: 6 }, (_, i) => [4.95 + i * .16, s => s.charge(i)]), [5.98, s => s.puff()], [6.72, s => s.laser(2.3)], [6.74, s => s.boom(1)], [9.0, s => s.epic(1)], [9.62, s => s.heli(1.2)], [9.9, s => s.whistleUp(.7)]
    ],
    draw(t, k) {
        const W = { ...FIRE };
        if (t < 2.4) {
            // Толпа бежит, сзади опускается лапа
            town(t);
            const s1 = seg(t, .2, .46), s2 = seg(t, .82, 1.06), z = -3.4, st = max(fade(t, .46, .5), fade(t, 1.06, .5), 0);
            const f1 = (1 - s1 * s1) * .75, f2 = s2 < 1 ? sin(clamp((t - .6) / .46) * PI) * .55 : 0, roar = ease(t, 1.46, 1.62), draw0 = ease(t, 1.18, 1.34) * (1 - roar);
            const B = rex(trs(0, 0, z + s2 * .7, 0, .22), mix({ ...R.stand(t), fl: [0, f1, .35, -.3 * f1], fr: [0, f2, lerp(-.3, .35, s2), 0], lean: .16 - draw0 * .24, neck: [0, .08], head: [0, .16, 0], jaw: .20 - draw0 * .15, look: [0, -.2] }, { ...R.roar(t), lean: .14, neck: [0, .10], head: [sin(t * 3) * .1, .10, .05] }, roar), { shades: 1, chain: 1 });
            if (roar) puff(at(B.jaw, [0, .1, .9]), 1.0 + (t - 1.5), [1, .8, .6], .10 * roar, PUFF.glow);
            for (const [q, x, zz] of [[t - .46, .27, z + .4], [t - 1.06, -.27, z + 1.1]]) if (q > 0) for (let i = 0; i < 18; i++) {
                const a = i * 2.4, d = .3 + outC(q * 1.3) * 1.3;
                puff([x + cos(a) * d, .07 + q * .22, zz + sin(a) * d * .7], .16 + q * .34, [.62, .50, .44], .6 * max(0, 1 - q / 1.3), PUFF.smoke, a, i);
            }
            for (let i = 0; i < 22; i++) {
                const v = 1.0 + hash(i * 5) * .45, zz = -2.4 + hash(i * 3) * 2.3 + t * v, side = i % 2 ? 1 : -1, x = side * (.16 + hash(i) * .85) * (1 + max(0, zz) * .25) + sin(t * 3 + i) * .06;
                fanTile(trs(x, st * .16 * abs(sin(i * 3)), zz, 0, sin(t * 4 + i) * .3 + side * .12, 0, .15), CITY[i % CITY.length], t * (.8 + hash(i * 7) * .4), i);
            }
            for (let i = 0; i < 4; i++) car(trs([-.86, .84, -.80, .88][i], st * .10, [.7, -.1, -1.2, -2.1][i], 0, [.2, -.3, 2.9, 3.4][i], 0, .135), [[.8, .1, .1], [.9, .7, .1], [.1, .3, .8], [.7, .7, .7]][i], t);
            return { cam: quake(fly(t, [[0, [.12, .34, 2.4], [0, .55, -2], .44, .04], [1.2, [.05, .40, 2.4], [0, .95, -2], .44, -.03], [1.6, [.1, .55, 2.3], [0, 1.25, -2.4], .37, 0], [2.4, [.1, .60, 2.2], [0, 1.30, -2.4], .34, .02]]), t, .03 * st + .02 * roar), world: { ...W, sun: [-.5, .42, .75] }, focus: [4.4, .22] };
        }
        if (t < 4.9) {
            /* Муха… ам! Винт на память */
            const BITE = 3.12, BANG = 3.8, BURP = 4.05, CAP = 4.62, fly0 = a => [cos(a) * .85, 1.95 + sin(a * 1.7) * .16, -1.0 + sin(a) * .5], a0 = (t - 2.4) * 6.2 + 2.4, track = 1 - ease(t, BITE - .1, BITE), chew = seg(t, BITE + .08, BITE + .16) * (1 - seg(t, 3.44, 3.5)), swallow = ease(t, 3.46, 3.56) * (1 - ease(t, 3.68, 3.76)), bang = fade(t, BANG, .4), burp = ease(t, BURP - .05, BURP + .04) * (1 - ease(t, 4.32, 4.42)), wait = ease(t, 4.38, 4.48), capped = ease(t, CAP, CAP + .06);
            town(t, { fires: 4, skip: (x, z) => abs(x) < 3.2 && z > -.9 });
            const q0 = fly0(a0);
            let p = { ...R.stand(t), neck: [q0[0] * .45, 0], head: [q0[0] * .45, .06 - (q0[1] - 1.95) * .8, q0[0] * .15], jaw: .10 + .8 * ease(t, 2.9, 3.05), open: .8, blink: 0, look: [0, 0] };
            p = mix(p, { t, y: -.05, neck: [.05, .02], head: [chew * sin(t * 24) * .05, .10 - swallow * .30, chew * sin(t * 24) * .10], jaw: .04 + chew * abs(sin(t * 24)) * .22, blink: swallow, open: .4, angry: .2, hl: [0, -.12, .22], hr: [0, -.12, .22], tail: [0, .1] }, 1 - track);
            p = mix(p, { t, y: -.05 + bang * .12, bend: -.16 * bang, neck: [0, .04], head: [0, .08, 0], jaw: .0, open: 1, angry: -1, blink: 0, hl: [-.10, -.28, .20], hr: [-.10, -.28, .20], tail: [0, .1 + bang * .6] }, ease(t, BANG, BANG + .06));
            p = mix(p, { t, y: -.08, lean: .14, neck: [0, .04], head: [0, .02, 0], jaw: 1, tongue: .6, blink: .8, hl: [.05, -.22, .18], hr: [.05, -.22, .18], tail: [0, .5] }, burp);
            p = mix(p, { t, y: -.04 - fade(t, CAP, .3) * .10, neck: [0, -.02], head: [0, .10 - .18 * wait * (1 - capped), .10 * capped], jaw: .10 + capped * .18, open: 1, angry: -.6, blink: 0, look: [0, .32], hl: [.02, -.14, .20], hr: [.02, -.14, .20], tail: [0, .2] }, wait);
            const B = rex(trs(0, 0, -1.6, 0, .18), p, { shades: 0, chain: 1 }), m = at(B.jaw, [0, .12, .60]);
            if (t < BITE) {
                const q = V.mix(q0, m, ease(t, 2.98, BITE));
                chopper(trs(...q, .15, -a0, sin(t * 9) * .1, .17), t);
                beam([q[0], q[1] - .1, q[2]], [q[0] * .6, 0, -.4], .03, .30, [.5, .5, .55], .8);
            }
            for (let i = 0; i < 2; i++) {
                const a = t * 1.1 + i * 3, q = [(i ? 3.0 : -3.0) + cos(a) * .8, 2.5 + i * .3, -4.4 + sin(a) * .8];
                chopper(trs(...q, .15, -a, 0, .17), t);
            }
            if (chew) for (let i = 0; i < 5; i++) sparks((t - BITE) % .2, m, 1.6, { n: 8, seed: i * 9, g: 5, size: .05 });
            if (t > BANG) light(at(B.chest, [0, -.3, .8]), [7 * bang, 3 * bang, 1 * bang], 3);
            if (t > BURP) {
                plume(t, m, { n: 16, life: .8, from: BURP, to: BURP + .28, v: [.25, .5, 1.6], size: .20, spread: .30, c: [.20, .18, .18], a: .6, heat: .9, cool: 3 });
                const q = seg(t, BURP + .02, CAP), top = onHead(B), c = V.mix(m, at(top, [0, 0, 0]), smooth(q));
                rotor(q < 1 ? trs(c[0] + sin(q * PI) * .45, c[1] + 4 * .60 * q * (1 - q), c[2] + sin(q * PI) * .5, (1 - q) * 1.2, 0, (1 - q) * .8) : top, t * lerp(30, 9, seg(t, CAP, 4.9)), lerp(.35, 1, q));
            }
            return { cam: quake(fly(t, [[2.4, [-.9, 1.75, 3.0], [0, 1.62, -1.4], .30, .03], [3.6, [-.2, 1.75, 2.7], [0, 1.60, -1.4], .28, 0], [4.1, [0, 1.75, 2.8], [0, 1.62, -1.4], .29, 0], [4.6, [.2, 1.9, 2.9], [0, 1.85, -1.4], .33, -.02], [4.9, [.2, 1.9, 2.9], [0, 1.85, -1.4], .33, -.02]]), t, .04 * fade(t, BITE, .3) + .06 * fade(t, BANG, .4)), world: { ...W, sun: [-.55, .42, .7], sh: [[0, 1, -1.4], 4.2] }, focus: [4.2, .4] };
        }
        const FLOP = 5.98, HIC = 6.72, n = 12, lit = i => t > 4.95 + i * .08, BB = c => BLUE.map(v => v * c);
        if (t < 7.4) {
            /* Копит заряд… пшик. А вот икота сработала */
            town(t, { fires: 5, skip: (x, z) => z > -1.9 });
            const power = seg(t, 4.95, 5.9), flop = ease(t, FLOP - .06, FLOP + .04), sad = ease(t, FLOP + .18, FLOP + .32), pre = ease(t, 6.52, 6.66), aim = ease(t, HIC - .03, HIC + .05), fire = t > HIC, live = fire ? 1 : power * (1 - ease(t, FLOP, FLOP + .3));
            const spike = i => fire || lit(i) && t < FLOP + .05 + i * .02 ? BB(2.6 + 1.2 * sin(t * 18 - i)) : null;
            let p = { t, y: -.08, lean: -.02 - power * .12, bend: -power * .12, neck: [0, -power * .10], head: [0, -power * .08, sin(t * 50) * .02 * power], jaw: .05, shake: power * .5, hl: [.14, .05, .2], hr: [.14, .05, .2], tail: [0, .35 + power * .3], wag: .05, blink: 0, angry: 1, open: .5 };
            p = mix(p, { t, y: -.10, lean: .26, neck: [0, .06], head: [0, .04, 0], jaw: .55, angry: 1, open: .5, blink: 0, hl: [.02, -.10, .24], hr: [.02, -.10, .24], tail: [0, .4] }, flop);
            p = mix(p, { t, y: -.05, lean: .02, neck: [-.45, .04], head: [-.65, .12, .18], jaw: .08, open: .9, angry: -.9, blink: t > 6.32 && t < 6.40 ? 1 : 0, look: [-.05, .04], hl: [.08, -.10, .22], hr: [.08, -.10, .22], tail: [0, .05] }, sad);
            p = mix(p, { t, y: .06, lean: -.12, bend: -.12, neck: [-.2, -.14], head: [-.2, -.05, 0], jaw: .02, open: 1, angry: -1, blink: 0, hl: [-.10, -.02, .24], hr: [-.10, -.02, .24], tail: [0, .7] }, pre);
            p = mix(p, { ...R.roar(t), lean: -.08, neck: [0, -.22], head: [0, -.30, 0], jaw: 1, tongue: 0, open: 1, angry: -1 }, aim);
            const B = rex(trs(-.55, 0, -.4, 0, 1.0), p, { shades: 1 - ease(t, FLOP + .2, FLOP + .32), chain: 1, spike }), m = at(B.head, [0, 0, .60]), d = V.norm(M.dir(B.head, [0, -.12, 1]));
            rotor(onHead(B), t * 7 + max(0, t - HIC) * 24);
            light(at(B.chest, [0, .6, -1.1]), BB(3.4 * live), 3);
            light([.8, 2.4, 2.6], [1.6, 1.1, .9], 5);
            if (t < FLOP) {
                puff(m, .3 + power * .6, BLUE, .9 * power, PUFF.glow);
                for (let i = 0; i < 20 * power; i++) {
                    const q = (t * 1.6 + hash(i)) % 1, a = hash(i * 3) * TAU, e = (hash(i * 5) - .5) * 2.4;
                    puff(add3(m, [cos(a) * (1 - q) * 1.3, e * (1 - q), sin(a) * (1 - q) * 1.3]), .05, [.6, 2.4, 4], q, PUFF.glow, 0, 0, 1);
                }
            } else if (t < HIC) {
                const q = seg(t, FLOP, FLOP + .7);
                sparks(t - FLOP, m, .8, { n: 6, g: 4, size: .05, c: [1, 3, 5], dir: d, spread: .6 });
                for (let i = 0; i < 4; i++) puff(add3(m, [d[0] * (.15 + q * .4) + i * .03, q * .45 + i * .04, d[2] * .2]), .07 + q * .14, [.6, .66, .74], .7 * (1 - q), PUFF.smoke, i * 2, i);
            }
            if (fire) ray(m, add3(m, d, 14 * outC(seg(t, HIC, HIC + .2))), t, 1);
            return { cam: quake(fly(t, [[4.9, [-1.5, 1.6, 4.0], [-.65, 1.38, -.4], .38, .05], [5.9, [.3, 1.7, 3.8], [-.15, 1.62, -.4], .36, 0], [6.6, [.7, 1.8, 3.6], [.05, 1.70, -.3], .32, 0], [6.9, [1.0, 1.4, 4.3], [.15, 1.90, -.3], .40, -.08], [7.4, [1.1, 1.4, 4.4], [.15, 1.95, -.3], .40, -.07]]), t, .02 * power * (t < FLOP) + .09 * fade(t, HIC, .8)), world: { ...W, sunC: W.sunC.map(v => v * (1 - live * .4)), sun: [.45, .35, .75] }, focus: [3.6, .4], post: { bloom: .20, flash: .15 * fade(t, HIC, .16) } };
        }
        /* Луч пишет по небу всегда от края до края, а буквы вспыхивают там, где он прошёл */
        const v = K.view.w, prog = seg(t, 7.45, 8.75), on = t < 8.85, tall = v < 1, big = tall ? .95 : 1, B0 = tall ? [.3, 6.4, -5.4] : [1.9, 3.75, -5.4], half = 3.4 * big, tx = B0[0] + lerp(-half, half, prog), ty = B0[1] + cos(prog * 34) * .55 * big;
        town(t, { fires: 7, skip: (x, z) => x < 0 && z > -.9 || abs(x) < 3 && z > .3, low: (x, z) => x > 0 && z > -5.6 ? .42 : 1 });
        const turn = ease(t, 8.95, 9.25), LIFT = 9.72, up = max(0, t - LIFT), rise = min(up * up * 1.1, 1.25), air = ease(t, LIFT, LIFT + .12), yaw = Math.atan2(tx + 1.5, 6.6), RX = -1.5 * (.55 + .45 * v);
        const cough = ease(t, 8.85, 8.93) * (1 - turn);
        let p = mix({ ...R.roar(t), lean: -.10, neck: [0, tall ? -.25 : -.12], head: [0, tall ? -.32 : -.16, 0], jaw: 1, tongue: 0 }, { t, y: -.06, lean: .05, neck: [0, .05], head: [0, .05, 0], jaw: .15, open: .8, tail: [0, .2] }, cough + turn);
        p = mix(p, { t, y: -.04, neck: [.10, 0], head: [.05, .08, .12], jaw: .35 + sin(t * 12) * .08, open: .5, angry: .1, look: [0, .05], hl: [.12, .10, .18], hr: [.12, .10, .18], tail: [.4, .4] }, turn);
        p = mix(p, { t, fly: 1, y: 0, neck: [0, -.02], head: [sin(t * 9) * .15, .10, 0], jaw: .7, open: 1, angry: -1, blink: 0, look: [0, .3], fl: [.05, .02, .20 * sin(t * 15), .4], fr: [.05, .02, -.20 * sin(t * 15), .4], hl: [.20, .12 + sin(t * 26) * .08, .16], hr: [.20, .12 - sin(t * 26) * .08, .16], tail: [0, -.1] }, air);
        const B = rex(trs(RX, rise, 1.1, 0, lerp(PI - yaw, .40, turn) + up * up * .5), p, { shades: 1 - ease(t, LIFT + .1, LIFT + .25), chain: 1, spike: i => on ? BB(2.6 + 1.2 * sin(t * 18 - i)) : BB(max(.15, 1.4 - (t - 8.85) * 1.6)) });
        rotor(onHead(B), t * 7 + max(0, t - 9.4) ** 2 * 26);
        word3d(trs(...B0), k.word, { size: 1.75, fit: 6.6 * big, raw: 1, each: i => {
            const lay = K.layout(k.word, 1.75), c = B0[0] + lay.at[i] * min(1, 6.6 * big / lay.total), a = clamp((tx - c) / (.5 * big) + .5), hot = Math.exp(-max(0, tx - c) * .55 - max(0, t - 8.75) * 2.2);
            return a > 0 && { col: [1 + hot * .4, .20 + hot * .6, .02 + hot * .6], mat: MAT.glow, ex: [1.5 + hot * 1.6, 0, 0, 0], k: .6 + .4 * outC(a) };
        } });
        for (let i = 0; i < 6; i++) if (prog > (i + .8) / 6) plume(t, [B0[0] + ((i + .5) / 3 - 1) * half, B0[1] + .45 * big, B0[2] - .3], { n: 9, life: .9, v: [0, 1.3, 0], size: .34 * big + .1, spread: .8 * big, c: [.12, .08, .08], heat: 1.1, cool: 1.5, a: .5, seed: i * 5 });
        if (on) {
            ray(at(B.head, [0, .02, .6]), [tx, ty, B0[2]], t, 1);
            sparks((t * 5) % 1 * .4, [tx, ty, B0[2] + .2], 3, { n: 20, seed: down(t * 5) * 13, g: 4, size: .09, c: [3, 5, 7] });
        } else if (t < 9.3) plume(t, at(B.head, [0, 0, .65]), { n: 8, life: .5, from: 8.85, to: 9.0, v: [.1, .7, .1], size: .14, c: [.5, .5, .55], a: .6 });
        light([0, 3.6, -3.4], [5.5, 1.9, .4].map(c => c * clamp(t - 7.4)), 8);
        light([RX + 1.2, 2.6, 3.8], [1.5 * turn, 1.2 * turn, 1.1 * turn], 5);
        for (let i = 0; i < 12; i++) {
            const wow = ease(t, LIFT + .15 + hash(i) * .2, LIFT + .3 + hash(i) * .2);
            fanTile(trs((-.45 + i * .24 + (i % 2) * .05) * (.3 + .7 * v), 0, 1.0 + (i % 3) * .22, 0, PI + sin(t * 2 + i) * .3 - wow * .5, 0, .19), CITY[i], t * (wow ? 1.4 : .5 + hash(i) * .4), i);
        }
        return { cam: quake(fly(t, [[7.4, [.9, 1.0, 5.8], [.1, 2.15, -2.6], .42, .05], [8.9, [.3, 1.15, 6.0], [.1, 2.15, -2.6], .41, -.02], [10.8, [.2, 1.3, 6.2], [.1, 2.25, -2.6], .41, 0]]), t, .035 * on), world: { ...W, sun: [-.5, .4, .75], sh: [[0, 1.2, 0], 4.4] }, focus: [5.2, .15], post: { bloom: .20 } };
    },
    ink(e, t) {
        e.title("РЕКСЗИЛЛА!", .5, .91, t - 9.05, 9, { from: 9.05, rot: -.02, cols: ["#fff", "#ffd34d", "#ff4b1f"], side: "#5e0f0a" });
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
    name: "Нокаут", T: 10.8, cuts: [2.3, 4.4, 6.5],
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
        [.05, s => s.cheer(2)], [.2, s => s.bell(1)], [2.35, s => s.whoosh()], [2.7, s => s.whoosh()], [3.05, s => s.whoosh()], [4.42, s => s.whoosh()], [5.0, s => s.creak(.5)], [5.62, s => { s.boing(); s.punch(); s.bass(); s.slow(1); }], [6.0, s => s.scream()],
        [6.95, s => s.thud()], [7.0, s => s.crowd(2.4)], [7.2, s => s.bell(1)], [7.55, s => s.bell(1)], [7.9, s => s.bell(3)], [8.1, s => s.fanfare()], [9.18, s => { s.boing(); s.punch(); }], [9.68, s => { s.thud(); s.boom(.4); }]
    ],
    draw(t, k) {
        const L = k.chars, W = { ...NIGHT, sun: [-.25, .85, .50], sunC: [2.3, 2.15, 1.9], up: [.24, .23, .34], dn: [.18, .18, .24], rimA: [.9, .12, .10], rimB: [.10, .25, 1.0], fog: [.03, .02, .06, .018], sh: [[0, 1, 0], 4.4] };
        ring(t);
        const RED = [.62, .03, .04], BLU = [.04, .10, .50];
        // Перчатка на хвосте, внутри пружина: out — насколько выстрелила к точке to
        const glove = (B, to, out = 0, aim = null) => {
            const m = mul(B.tail, trs(0, -.10, .10, -PI / 2 - .4, 0, 0, 4.6));
            if (out <= .01) return put("fist", m, RED, MAT.leather);
            const a = at(B.tail, [0, 0, -.1]), b = V.mix(a, to, out), d = V.norm(V.sub(to, a)), l = Math.hypot(...V.sub(b, a)), yw = Math.atan2(d[0], d[2]), pt = Math.asin(clamp(-d[1], -1, 1)), c = max(4, Math.round(l * 13)), f = aim ? V.norm(V.mix(d, aim, out)) : d;
            for (let i = 0; i < c; i++) put("hoop", mul(trs(...V.mix(a, b, i / c), pt, yw), trs(0, 0, 0, PI / 2 + .22, 0, 0, .17)), C.yellow, MAT.gloss);
            put("fist", mul(trs(...b, Math.asin(clamp(-f[1], -1, 1)), Math.atan2(f[0], f[2])), trs(0, 0, -.18, PI / 2, 0, 0, 4.6)), RED, MAT.leather);
        };
        const foe = (root, p, o = {}) => man(root, { fist: 1, ...p }, { glove: BLU, shirt: C.skin, pants: BLU, ...o });
        const judge = (root, p, i = 0) => tile(root, L[i % L.length], p, { col: C.white, ink: C.ink, k: .72, seed: i });
        if (t < 2.3) {
            // Представление: один красуется, другой разминается
            const hop = i => abs(sin(t * 7 + i)) * .10, jab = q => max(0, sin(clamp((t - q) / .22) * PI)), flex = ease(t, 1.35, 1.5);
            const B = rex(trs(-1.25, 0, 0, 0, .62), { ...R.stand(t), y: hop(0) - .06, fl: [0, hop(0), 0, 0], fr: [0, hop(0), 0, 0], neck: [0, .02], head: [.1, .08, sin(t * 3.5) * .10], jaw: .12, hl: [.02, -.04, .24 + .10 * jab(.5) + .10 * jab(1.0)], hr: [.02, -.04, .24 + .10 * jab(.72) + .10 * jab(1.2)], angry: 1, tail: [.7, .55] }, { shades: 0, glove: RED, chain: 1 });
            glove(B);
            foe(trs(1.35, 0, 0, 0, -.45, 0, 1.30), mix({ t, y: hop(2) * .8, fl: [.03, hop(2) * .8, 0, 0], fr: [.03, hop(2) * .8, 0, 0], hl: [.02, .0, .20 + .16 * jab(.35) + .16 * jab(.95)], hr: [.02, .0, .20 + .16 * jab(.6) + .16 * jab(1.15)], angry: 1, smile: 1, mouth: .2, head: [-.2, 0, 0] }, { t, y: 0, lean: -.12, hl: [.22, .26, .04], hr: [.22, .26, .04], angry: .6, smile: 1, mouth: .7, blink: .3, head: [-.1, -.18, .12], look: [-.1, 0] }, flex));
            judge(trs(0, 0, -.7), { t, look: [t % 1.4 < .7 ? -.25 : .25, .15], hl: [.2, .4, .1], hr: [.2, .4, .1], y: .03 * abs(sin(t * 5)) });
            return { cam: upright(fly(t, [[0, [-1.7, 1.2, 5.6], [-.5, 1.2, 0], .34, .05], [2.3, [1.1, 1.3, 5.5], [.1, 1.2, 0], .34, -.03]]), 1.2), world: W, focus: [5.4, .5] };
        }
        if (t < 4.4) {
            /* Лапки не дотягиваются. Сдулся, оглянулся — и придумал */
            const w = t * 19, tired = ease(t, 3.25, 3.5), look = ease(t, 3.62, 3.76), idea = ease(t, 3.98, 4.12), go = 1 - tired;
            const B = rex(trs(-1.02 - tired * .10, 0, 0, 0, PI / 2 - .10), mix(mix({ t, y: -.08, lean: .18, fl: [0, 0, .16 + sin(w * .5) * .06, 0], fr: [0, 0, -.16, 0], neck: [0, .05], head: [0, .02, 0], jaw: .15, angry: 1, hl: [-.08, -.02, .20 + max(0, sin(w)) * .16], hr: [-.08, -.02, .20 + max(0, -sin(w)) * .16], tail: [0, .30] }, { t, y: -.14, lean: .10, bend: .10, fl: [0, 0, .16, 0], fr: [0, 0, -.16, 0], neck: [0, .12], head: [0, .14, 0], jaw: .40 + sin(t * 14) * .08, tongue: 1, angry: -.6, open: .3, hl: [.02, -.26, .18], hr: [.02, -.26, .18], tail: [0, .35] }, tired), idea > .01 ? mix({ t, y: -.08, lean: .04, fl: [0, 0, .16, 0], fr: [0, 0, -.16, 0], neck: [-.8, .04], head: [-.9, .16, 0], jaw: .1, open: .8, angry: -.4, look: [0, -.1], blink: 0, tail: [-.5, .8] }, { t, y: -.04, lean: .0, fl: [0, 0, .16, 0], fr: [0, 0, -.16, 0], neck: [-.45, 0], head: [-.65, .10, .16], jaw: .20, open: .45, angry: 1, look: [0, .05], blink: 0, tail: [-.5, .9], wag: .22, hl: [-.05, -.08, .24], hr: [-.05, -.08, .24] }, idea) : { t, y: -.08, lean: .04, fl: [0, 0, .16, 0], fr: [0, 0, -.16, 0], neck: [-.8, .04], head: [-.9, .16, 0], jaw: .1, open: .8, angry: -.4, look: [0, -.1], blink: 0, tail: [-.5, .8] }, look), { shades: 0, glove: RED, chain: 1 });
            glove(B);
            // Соперник держит его за нос и зевает
            const X = .98, root = trs(X, 0, .10, 0, -PI / 2 + .12, 0, 1.30), nose = at(B.head, [-.17, .24, .95]), ca = cos(PI / 2 - .12), sa = sin(PI / 2 - .12), dx = nose[0] - X, dz = nose[2] - .10, inv = [(dx * ca + dz * sa) / 1.30, nose[1] / 1.30, (-dx * sa + dz * ca) / 1.30], yawn = ease(t, 2.75, 2.95) * (1 - ease(t, 3.35, 3.5)), holds = 1 - ease(t, 3.6, 3.72), lol = ease(t, 3.62, 3.75);
            const hold = [inv[0] - .185, inv[1] - .88, inv[2]], rest = [.04, -.18, .16];
            foe(root, { t, lean: .06 - yawn * .10 - lol * .05, smile: 1, hl: V.mix(rest, hold, holds), palmL: [0, 0, 1], hr: V.mix([.10, -.14, .02], [-.10, .20, .26], yawn), mouth: yawn * .9 + lol * (.5 + sin(t * 22) * .3) + .1, blink: yawn > .4 ? 1 : lol * .6, head: [yawn * .5, -yawn * .25 - lol * .15 + lol * sin(t * 22) * .04, .05], angry: .3 });
            for (let i = 0; i < 4; i++) {
                const q = (t * 1.1 + i / 4) % 1;
                puff(at(B.head, [.30, .35 - q * .5, .1 + i * .1]), .035, [.7, .85, 1], min(1, q * 5) * .8 * tired, PUFF.drop, 0, 0, .8);
            }
            judge(trs(-.05, 0, -1.7), { ...tileMoves.stand(t, 1), look: [go ? sin(w * .5) * .25 : .1, .1] });
            return { cam: upright(fly(t, [[2.3, [.2, 1.45, 5.0], [.0, 1.25, 0], .33, 0], [3.5, [0, 1.5, 4.7], [-.05, 1.28, 0], .33, 0], [4.05, [-.45, 1.65, 4.3], [-.45, 1.45, 0], .33, .02], [4.4, [-.45, 1.65, 4.2], [-.45, 1.45, 0], .33, .02]]), 1.2), world: W, focus: [4.4, .5] };
        }
        if (t < 6.5) {
            /* Перчатка повисла перед носом. Пауза. Дзынь */
            const HIT = 5.62, sp = ease(t, 4.42, 4.86), wind = ease(t, 5.22, 5.46), after = t - HIT, hit = after > 0, q = max(0, after) * .30 + (after > .45 ? (after - .45) * .5 : 0), shot = hit ? max(0, 1 - max(0, after - .22) / .5) : ease(t, 4.74, 4.92);
            const B = rex(trs(-1.30 - wind * .14 + (hit ? .10 : 0), 0, 0, 0, PI / 2 - .10 - sp * (PI - .45)), { t, y: -.10 - wind * .08, lean: .14, twist: wind * .12, tail: [lerp(-.5, -.05, sp), .62 + wind * .25 - (hit ? .1 : 0)], wag: .03, neck: [lerp(-.3, .45, sp), .02], head: [lerp(-.3, .45, sp), .08, .08], jaw: hit ? .7 : .12, angry: 1, open: .5, blink: 0, look: [.1, 0], fl: [0, .12 * sin(sp * PI), .16, 0], fr: [0, 0, -.16, 0], hl: [.1, -.05, .2], hr: [.1, -.05, .2] }, { shades: 0, glove: RED, chain: 1 });
            const see = ease(t, 4.84, 4.98), hi = ease(t, 5.02, 5.14) * (1 - ease(t, 5.36, 5.46)), fear = ease(t, 5.36, 5.48), kick = min(1, max(0, after) * 6);
            const C1 = foe(trs(1.15 + q * 3.0, q * 2.7, .05 - q * .4, 0, -PI / 2 + .35 - q * 1.2, 0, 1.30), hit ? { t, fly: 1, lean: -.35 - q * 1.5, side: .35, mouth: 1, blink: 0, fear: 1, brow: 1, look: [.2, .1], head: [-.7 * kick, -.2, .45 * kick], flap: sin(after * 30) * Math.exp(-after * 1.2) * 1.6, hl: [.28, .15, -.05], hr: [.28, .20, -.10], fl: [.05, q * 2.2 + .05, .25, .5], fr: [.05, q * 2.2 + .02, .10, .8] } : { t, smile: 1 - fear, mouth: .4 * (1 - see) + hi * .25 + fear * .6, lean: -.02 - fear * .14, head: [0, -.12 * (1 - see) + .04, hi * .16], hl: [.05, -.12, .2], hr: V.mix([.05, -.12, .2], [.16, .20 + sin(t * 24) * .06, .16], hi), look: [0, see * -.04], fear: max(see * .3, fear), brow: see, blink: 0 });
            const face = at(C1.head, [0, .2, .28]);
            // Покачивается, как кобра, отходит назад — и бьёт
            const hover = [.14 - wind * .34, 1.66 + sin(t * 7) * .04 - wind * .10, .22];
            glove(B, hit ? FIST0 : V.mix(hover, face, inQ(seg(t, HIT - .10, HIT))), shot, [1, 0, 0]);
            if (hit) {
                for (let i = 0; i < 26; i++) {
                    const a = hash(i) * TAU, v = 1 + hash(i * 3) * 3.4;
                    puff([face[0] + (cos(a) * .5 + .4) * v * q, face[1] + (sin(a) + .3) * v * q - q * q * 3, face[2] + (hash(i * 5) - .5) * v * q], .03 + hash(i * 7) * .03, [.75, .88, 1], .9, PUFF.drop, 0, 0, .8);
                }
                // Из головы вылетает загаданное слово
                L.forEach((ch, i) => {
                    const n = max(1, L.length - 1), u = i / n * 2 - 1, d = outC(after * 1.5), s = min(.44, 2.5 / L.length);
                    put("@" + ch, trs(1.05 + u * s * n * .56 * d, 2.05 + d * (.75 + (1 - u * u) * .22) + sin(t * 5 + i) * .03, .5, (1 - d) * 3 * (hash(i * 5) - .5), (1 - d) * 5 * (hash(i * 3) - .5), -u * .22 * d, (.14 + min(1, after * 3) * .86) * s), i % 2 ? C.near : C.ok, MAT.gloss);
                });
                sparks(q * 1.4, FIST0, 3, { n: 26, seed: 4, g: 3, size: .05 });
                puff(FIST0, 1.2, [1, .8, .5], .8 * Math.exp(-after * 5), PUFF.glow);
            }
            const bars = seg(t, 4.4, 4.7);
            return { cam: quake(upright(fly(t, [[4.4, [-.3, 1.5, 5.0], [-.3, 1.3, 0], .34, 0], [5.05, [.05, 1.6, 4.9], [-.15, 1.40, 0], .33, .02], [5.58, [.1, 1.6, 4.7], [-.05, 1.42, 0], .33, .03], [5.9, [.4, 1.6, 5.2], [.15, 1.75, 0], .39, -.04], [6.5, [.6, 1.6, 5.4], [.3, 1.85, 0], .39, -.05]]), 1.4), t, .09 * fade(t, HIT, .4)), world: W, focus: [4.3, .7], post: { flash: .2 * fade(t, HIT + .01, .12), ring: [.62, .5, after * .9, hit ? max(0, 1 - after * 1.4) : 0], ca: 1.6, bars: .05 * bars } };
        }
        /* Счёт, поклон… а пружина-то взведена */
        const BONK = 9.18, FLOOR = 9.68, u = t - 6.5, land = toss([1.4, 3.0, .5], [0, -2, 0], u, { floor: 0, e: .22 }), flat = trs(1.55, land[1] + .24, .75, 0, .5, 0, 1.30);
        const C2 = foe(mul(flat, trs(0, 0, 0, -PI / 2 + .02, 0, 0)), { t, lean: 0, y: -.5, mouth: .5, blink: 0, look: [cos(t * 7) * .25, sin(t * 7) * .25], head: [sin(t * 2) * .15, 0, 0], hl: [.36, -.02, -.02], hr: [.36, .06, -.02], fl: [.14, -.44, .02, -.2], fr: [.14, -.44, .02, -.2] });
        const hd = at(C2.head, [0, .3, .1]);
        L.forEach((ch, i) => {
            const a = t * 2.6 + i / L.length * TAU;
            put("@" + ch, trs(hd[0] + cos(a) * .72, hd[1] + .62 + sin(t * 4 + i) * .04, hd[2] + sin(a) * .5, 0, sin(a) * .3, 0, .27), i % 2 ? C.near : C.ok, MAT.gloss);
        });
        const bow = ease(t, 8.62, 8.9), bonk = t - BONK, daze = ease(t, BONK, BONK + .06), drop = inQ(seg(t, BONK + .14, FLOOR)), thud = fade(t, FLOOR, .4), joy = { ...R.joy(t), neck: [0, 0], head: [sin(t * 3.5) * .1, .08, sin(t * 7) * .12] };
        let p = mix({ ...R.stand(t), neck: [.3, .05], head: [.3, .12, 0], jaw: .1, angry: .6 }, joy, ease(t, 7.95, 8.1));
        p = mix(p, { t, y: -.10, lean: .62, bend: .16, neck: [-.1, .10], head: [-.1, .16, 0], blink: 1, jaw: .12, tail: [0, .9], wag: .04, hl: [-.10, -.14, .20], hr: [.16, .02, .10], fr: [0, 0, -.22, 0] }, bow);
        p = mix(p, { t, y: -.05, lean: .10, neck: [0, .06], head: [sin(t * 9) * .08, .10, sin(t * 9) * .16], jaw: .5, tongue: 1, open: 1, blink: 0, angry: -1, look: [cos(t * 12) * .25, sin(t * 12) * .25], tail: [0, .2 + drop * .3], hl: [.16 + drop * .16, -.10, .16 - drop * .14], hr: [.16 + drop * .16, -.10, .16 - drop * .14] }, daze);
        const B = rex(mul(trs(-1.05 + drop * .30, drop * .54 + thud * .10 * abs(sin((t - FLOOR) * 14)), .15 - drop * .1, 0, .42 + drop * .62), trs(0, 0, 0, -drop * 1.8, 0, 0)), p, { shades: ease(t, 7.95, 8.15) * (1 - daze), glove: RED, chain: 1 });
        const nape = at(B.head, [0, .40, -.12]);
        glove(B, nape, bonk > 0 ? max(0, 1 - max(0, bonk - .10) / .25) : seg(t, BONK - .08, BONK));
        if (bonk > 0) {
            puff(nape, .8, [1, .8, .5], .8 * Math.exp(-bonk * 7), PUFF.glow);
            for (let i = 0; i < 5; i++) {
                const a = t * 6 + i / 5 * TAU, o = add3(at(B.head, [0, .35, .2]), [cos(a) * .55, .42 + sin(a * 2) * .04, sin(a) * .42]);
                put("ball", trs(...o, 0, 0, 0, .055), C.gold, MAT.glow, [4 * daze, 0, 0, 0]);
            }
        }
        const c = down(clamp((t - 7.2) / .35, 0, 2.99)), beat = abs(cos((t - 7.2) * PI / .35)), count = t < 8.25 ? 1 : 0, shock = ease(t, BONK + .05, BONK + .2);
        judge(trs(.15, 0, -.85, 0, lerp(.4, -.4, ease(t, 8.3, 8.5))), count ? { t, y: (1 - beat) * .08, lean: .12, hl: [.12, .75 * beat, .2], hr: [.2, -.1, .2], look: [.15, -.2], angry: .5 } : { t, y: shock * abs(sin(t * 9)) * .05, hl: [.1, lerp(.5, .3, shock), lerp(.05, .25, shock)], hr: [.1, lerp(-.2, .3, shock), .25], look: [-.2, lerp(.15, -.1, shock)], fear: shock }, c);
        for (const [q, x, z] of [[u * 1.2 - .3, 1.55, .75], [(t - FLOOR) * 1.2, -1.2, .2]]) if (q > 0) for (let i = 0; i < 20; i++) {
            const a = i * 2.4;
            puff([x + cos(a) * (.6 + q), .08 + q * .12, z + sin(a) * (.5 + q * .7)], .2 + q * .2, [.6, .6, .66], .5 * max(0, 1 - q), PUFF.smoke, a, i);
        }
        confetti(t - 8.1, { n: 90, w: 8, d: 6, h: 6, spread: 2 });
        return { cam: quake(upright(fly(t, [[6.5, [.8, 1.5, 5.6], [.25, 1.05, .2], .36, .04], [8.6, [.1, 1.6, 5.4], [0, 1.08, .1], .36, 0], [9.7, [0, 1.75, 5.6], [.05, .95, .1], .36, 0], [10.8, [0, 1.85, 5.5], [.05, .85, .1], .35, 0]]), 1.35), t, .10 * fade(t, 6.75, .4) + .06 * fade(t, BONK, .3) + .12 * fade(t, FLOOR, .5)), world: W, focus: [5.2, .4] };
    },
    ink(e, t) {
        if (t < 2.25) {
            e.title("РЕКС", .22, .88, t - .25, 9, { share: .42, cols: ["#fff", "#ff9b8a", "#ff3b2f"] });
            e.title("vs", .5, .88, t - .55, 6, { cols: ["#fff", "#ddd"] });
            e.title((e.k.rival || "СОСЕД").toUpperCase(), .78, .88, t - .8, 9, { share: .40, cols: ["#fff", "#9cc4ff", "#3d7bff"], side: "#132c6b" });
        }
        const c = down((t - 7.2) / .35);
        if (c >= 0 && c < 3) e.title(String(c + 1), .5, .18, t - 7.2 - c * .35, 15, { cols: ["#fff", "#ffd83d"] });
        e.title("НОКАУТ!", .5, .91, t - 8.25, 9, { from: 8.25, out: 9.6, rot: -.03, cols: ["#fff", "#ffd83d", "#ff3b2f"] });
        e.title("ДВОЙНОЙ НОКАУТ!", .5, .91, t - 9.75, 9, { from: 9.75, rot: -.03, cols: ["#fff", "#ffd83d", "#ff3b2f"] });
    }
};
const FIST0 = [.95, 1.75, .15]; // где перчатка встречает лицо
