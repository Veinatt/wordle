/* Победные мультики: меч в камне, гол, супергерой */
import { rex, man, limb } from "./actors.js";
import { rexMoves as R, manMoves, mix } from "./moves.js";
import { blast, sparks, plume, probe } from "./scene.js";
import { flank } from "./alley.js";
import { stadium } from "./triumph.js";
import * as K from "./kit.js";
const { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, put, light, puff, PUFF, beam, cam, fly, quake, fade, toss, word3d, tiles, tileMoves, tile, neon, rod, confetti, pop, firework, sign, text, own, DAY, DUSK, NIGHT } = K;
const { box, trs, mul, at, dir } = M;
const { sin, cos, abs, max, min, PI, floor: down } = Math;
const ONE = [1, 1, 1];
const mouth = (root, p) => probe(() => at(rex(root, p).jaw, [0, .07, .62])); // где окажется пасть в этой позе
/* Игра по ключевым позам: [с какой секунды, за сколько секунд прийти, поза]. Всё, чего в позе нет, берётся из спокойной */
export const CALM = { y: -.03, lean: 0, bend: 0, twist: 0, side: 0, roll: 0, neck: [0, 0], head: [0, .06, 0], jaw: .06, tongue: 0, shake: 0, open: .7, angry: -.2, blink: 0, look: [0, 0], tail: [0, .12], wag: .1, hl: [.02, -.20, .20], hr: [.02, -.20, .20], palm: [0, -.6, .6], fl: [0, 0, 0, 0], fr: [0, 0, 0, 0] };
export const TILE = { y: 0, squash: 0, lean: 0, side: 0, twist: 0, hl: [.18, -.34, .10], hr: [.18, -.34, .10], fl: [0, 0, 0, 0], fr: [0, 0, 0, 0], look: [0, 0], blink: 0, angry: 0, sad: 0, fear: 0 };
const MAN = { y: 0, lean: 0, twist: 0, side: 0, hl: [.10, -.36, .06], hr: [.10, -.36, .06], fl: [0, 0, 0, 0], fr: [0, 0, 0, 0], head: [0, 0, 0], look: [0, 0], blink: 0, angry: 0, sad: 0, fear: 0, brow: 0, mouth: .1, smile: 0, flap: 0 };
export function act(t, keys, base = CALM) {
    let p = base;
    for (const [from, len, q] of keys) if (t >= from) p = mix(p, { ...base, ...q }, ease(t, from, from + len));
    return { ...p, t };
}
export const bump = (t, at, len) => sin(seg(t, at, at + len) * PI); // разовое усилие: началось и отпустило
// Прыжок плитки: ступни отрываются вместе с телом
export const leap = h => ({ y: h, fl: [0, h * 1.25, 0, .3], fr: [0, h * 1.25, 0, .3] });
// Радуются каждый по-своему
const party = (t, i) => i % 3 === 1 ? tileMoves.dance(t * 1.1, i) : i % 3 === 2 ? { t, ...leap(bump((t + i * .37) % 1.5, 0, .55) * .45), twist: ease((t + i * .37) % 1.5, .05, .5) * TAU * ((t + i * .37) % 1.5 < 1 ? 1 : 0), hl: [.2, .55, .1], hr: [.2, .55, .1], look: [0, .1] } : tileMoves.cheer(t, i);

/* ================= Меч в камне ================= */
const DAWN = { ...DAY, sun: [-.55, .50, .52], sunC: [2.7, 2.1, 1.4], up: [.30, .36, .50], dn: [.16, .17, .10], rimA: [.55, .36, .14], rimB: [.12, .20, .34], fog: [.86, .74, .58, .017], sky: { top: lin(0x3d7fc0), mid: lin(0xa9c9dc), low: lin(0xffe0a8), land: lin(0x7f9a62), sun: [1.5, 1.1, .6], clouds: .75 }, expo: .84, sh: [[0, 1, 0], 4.8] };
const STONE = [2.1, 2.7, 3.1];               // сам камень бурый, цвет делает его серым
const SOIL = [.16, .09, .05];
function glade(t) {
    put("plane", box(0, 0, -6, 90, 1, 80), [.16, .30, .075], MAT.grass);
    for (let i = 0; i < 9; i++) put("ball", box(-40 + i * 10 + hash(i) * 4, -1.5, -40 - hash(i * 3) * 8, 9 + hash(i * 5) * 4, 4 + hash(i * 7) * 4, 7), [.16, .30, .11], MAT.grass);
    for (let i = 0; i < 34; i++) {                  // ели полукругом
        const a = -1.45 + i / 33 * 2.9, r = 11 + hash(i * 3) * 9, x = sin(a) * r, z = -cos(a) * r + 1, s = 1.1 + hash(i * 5) * .9, c = [.035 + hash(i) * .03, .15 + hash(i * 7) * .06, .06];
        if (abs(x + 5.4) < 2.6 && r > 12) continue;  // просвет, в нём замок
        put("limb", box(x, -.1, z, .14 * s, 1.1 * s, .14 * s), C.dark, MAT.wood);
        for (let j = 0; j < 4; j++) put("cone", box(x, (.55 + j * .62) * s, z, (.98 - j * .20) * s, 1.05 * s, (.98 - j * .20) * s, sin(t * .9 + i) * .02, i, 0), c, MAT.leather);
    }
    /* Замок */
    const T = (x, z, r, h, roof = 1) => {
        put("tube", box(x, 0, z, r, h, r), [.62, .57, .50], MAT.wall, [1, 0, 0, 0]);
        for (let i = 0; i < 8; i++) put("box", trs(x + sin(i / 8 * TAU) * r, h + .12, z + cos(i / 8 * TAU) * r, 0, i / 8 * TAU, 0, r * .42), [.62, .57, .50], MAT.wall, [3, 0, 0, 0]);
        if (!roof) return;
        put("cone", box(x, h + .2, z, r * 1.18, r * 2.5, r * 1.18), [.42, .09, .10], MAT.leather);
        put("tube", box(x, h + r * 2.6, z, .04, 1.2, .04), C.steel, MAT.metal);
        for (let i = 0; i < 6; i++) put("slab", box(x + .1 + i * .16, h + r * 2.6 + 1.0 + sin(t * 5 - i * .8) * .03 * i, z, .17, .42 - i * .05, .03), C.red, MAT.cloth);
    };
    T(-11.5, -29, 1.5, 7.5);
    T(-7.0, -30, 1.9, 10);
    T(-2.8, -29, 1.4, 6.4);
    put("box", box(-7.2, 2.2, -30, 8.4, 4.6, 1.6), [.60, .55, .48], MAT.wall, [1, 0, 0, 0]);
    /* Камешки и кочки */
    put("meteor", box(1.55, .02, -.5, .5, .30, .45, 0, 2), STONE, MAT.rock);
    put("meteor", box(-1.45, .0, -.75, .42, .26, .5, 0, 4), STONE, MAT.rock);
    for (let i = 0; i < 46; i++) {                  // трава и цветы
        const a = hash(i) * TAU, r = 1.7 + hash(i * 3) * 5, x = cos(a) * r, z = sin(a) * r;
        if (i % 3) for (const s of [-1, 0, 1]) put("cone", box(x + s * .05, 0, z, .022, .17 + hash(i + s) * .13, .022, 0, 0, -s * .35 + sin(t * 2 + i) * .08), [.14, .36, .08], MAT.leather);
        else {
            put("tube", box(x, 0, z, .012, .20, .012), [.14, .34, .08], MAT.leather);
            put("ball", box(x, .22, z, .065, .035, .065), [C.white, C.yellow, C.pink][i % 9 / 3 | 0], MAT.cloth);
        }
    }
    for (let i = 0; i < 30; i++) puff([(hash(i) - .5) * 8, .4 + (hash(i * 3) * 3 + t * .12) % 3, (hash(i * 5) - .5) * 6], .035, [2.4, 1.9, .9], .5 + .4 * sin(t * 2 + i), PUFF.glow);
}
// Рыцарский шлем с пером: сидит на макушке, глаза видно
const helm = (T, col = C.red) => own(() => {
    put("lid", mul(T, box(0, .70, .0, .46, .36, .43)), C.steel, MAT.metal);
    put("tube", mul(T, box(0, .685, .0, .465, .05, .435)), C.gold, MAT.metal);
    for (let i = 0; i < 4; i++) put("ball", mul(T, box(0, 1.08 + sin(i * .9) * .08, -i * .13, .055, .11 - i * .015, .11)), col, MAT.cloth);
});
const SLIP = 1.85, FREE = 6.45, THUD = 9.42, BITE = { ...CALM, lean: .40, bend: .05, neck: [0, .10], head: [0, .06, 0], jaw: .10, tail: [0, .25], angry: 1, open: .6, hl: [-.02, -.18, .26], hr: [-.02, -.18, .26], fl: [.05, 0, .30, 0], fr: [.05, 0, -.20, 0] };
export const sword = {
    name: "Меч в камне", T: 10.7, cuts: [2.4, 4.75, 6.95],
    cues: [
        [.05, s => s.wind(2)], [.3, s => s.grunt()], [.85, s => s.grunt()], [1.4, s => s.creak(.4)], [SLIP, s => { s.pop(); s.whistleDown(.5); }], [2.36, s => s.clatter()], [2.5, s => s.stomp()], [2.85, s => s.stomp()], [3.15, s => s.grunt()], [3.6, s => s.grunt()], [4.0, s => s.hm()], [4.52, s => { s.chomp(); s.clink(); }],
        [4.85, s => s.hype(1.3)], [4.95, s => s.creak(.5)], [5.45, s => s.creak(.5)], [5.5, s => s.rumble(.8)], [FREE, s => { s.boom(1.1); s.crumble(1); }], [6.98, s => { s.thunder(); s.fanfare(); }], [7.95, s => { s.bell(); s.cheer(1.2); }], [8.5, s => s.creak(.7)], [THUD, s => { s.boom(1); s.crumble(.5); }], [9.6, s => s.cheer(1.2)]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length, m0 = mouth(trs(0, 0, 0, 0, PI / 2), BITE), guard = m0[1] - .27, side = [-m0[0], 0, -m0[2]];
        const heat = t > 4.75 && t < 6.95 ? smooth(seg(t, 5.2, FREE)) : 0;
        glade(t);
        beam([-3.2, 7.5, 2.6], [0, .7, 0], .25, 1.5, [.26, .21, .12], .7);
        const boulder = m => put("meteor", m, STONE, MAT.rock, [heat * 2.2, 0, 0, 0]), inGround = () => boulder(box(0, .16, 0, 1.55, .66, 1.20, 0, .5));
        if (t < 2.4) {
            /* Рыцарь тянет меч: раз, два — и руки соскользнули */
            const f = t - SLIP, pull = f < 0 ? max(bump(t, .25, .42), bump(t, .80, .42), smooth(seg(t, 1.38, 1.60))) : 0, brace = f < 0 ? max(bump(t, .05, .24), bump(t, .62, .24), bump(t, 1.18, .28)) : 0, Y = .72;
            inGround();
            put("sword", trs(0, guard + .008 * pull, 0, 0, 0, f < 0 ? sin(t * 46) * .010 * pull : sin(f * 40) * .10 * Math.exp(-f * 5)), ONE);
            const p = f < 0 ? [0, Y, -.30] : toss([0, Y, -.30], [3.1, 4.6, 1.6], f, { floor: 0, e: .3 });
            helm(tile(trs(...p, 0, f < 0 ? 0 : .4, f < 0 ? 0 : -f * 9), L[0], f < 0 ? { ...TILE, t, lean: .10 * brace - pull * .34, y: pull * .07 - brace * .05, squash: brace * .22 - pull * .14, hl: [-.38, lerp(.10, .24, pull), .30], hr: [-.38, lerp(.02, .16, pull), .30], blink: pull > .5 ? 1 : 0, angry: 1, look: [0, -.1] } : tileMoves.fly(t, 0), { k: .8, seed: 0 }));
            for (let i = 0; i < 6; i++) {
                const q = (t * 1.5 + i / 6) % 1;
                if (f < 0) puff([(i % 2 ? 1 : -1) * (.45 + q * .45), Y + 1.15 + q * .35 - q * q * .6, -.1], .045, [.7, .88, 1.1], (1 - q) * pull, PUFF.drop, 0, 0, .8);
            }
            L.slice(1).forEach((ch, i) => {     // кто болеет, кто зевает, кто кивает
                const s = i % 2 ? 1 : -1, j = down(i / 2), after = { ...TILE, hl: [.12, .42, .24], hr: [.12, .42, .24], fear: 1, squash: -.08, look: [.2, .2] };
                const own0 = [{ ...TILE, side: pull * -.14, hl: [.1, .1 + pull * .3, .2], look: [.15, .12] }, { ...TILE, blink: ease(t, .5, .8) * (1 - ease(t, 1.5, 1.7)), lean: -.08, look: [-.15, .12] }, { ...TILE, y: pull * .10, angry: pull * .6, hl: [.12, .3 * pull, .1], hr: [.12, .3 * pull, .1], look: [.15, .12] }][i % 3];
                helm(tile(trs(s * (1.95 + j * .95), 0, .55 - j * .35, 0, -s * .55), ch, { ...mix(own0, after, ease(f, .04 + i * .05, .2 + i * .05)), t }, { k: .74, seed: i + 1 }), i % 2 ? C.blue : C.yellow);
            });
            return { cam: quake(fly(t, [[0, [2.2, .8, 5.2], [0, 1.2, 0], .40, .04], [1.8, [.8, 1.0, 4.4], [0, 1.35, 0], .37, 0], [2.4, [.6, 1.0, 5.0], [.5, 1.45, 0], .42, -.03]]), t, .02 * pull + .05 * fade(t, SLIP, .25)), world: DAWN, focus: [4.4, .5] };
        }
        if (t < 4.75) {
            /* Лапки не дотягиваются — зато есть зубы */
            inGround();
            const come = seg(t, 2.4, 3.0), step = outC(come), w = sin(t * 38) * .035, bite = smooth(seg(t, 4.44, 4.56));
            const reach = { y: -.05, lean: .20, neck: [0, .28], head: [0, .30, 0], look: [0, -.25], open: .9, angry: .5, jaw: .10, hl: [-.08, .02 + w, .31], hr: [-.08, .02 - w, .31], palm: [0, 0, 1], tail: [0, .2] };
            const strain = { ...reach, lean: .34, y: -.09, blink: 1, jaw: .28, tongue: .8, head: [0, .16, .14], hl: [-.06, .06 - w, .34], hr: [-.06, .06 + w, .34], tail: [.5, .5], fr: [0, .22, -.34, .5] };
            const p = act(t, [[-1, .1, { ...R.walk(come * 8.5), open: .5, angry: .5, head: [0, -.02, 0] }], [2.95, .15, { y: -.02, neck: [0, -.10], head: [0, .06, 0], angry: .8, open: .5, hl: [.10, .02, .16], hr: [.10, .02, .16] }], [3.12, .14, reach], [3.52, .16, strain], [3.90, .08, { neck: [-.62, .02], head: [-.86, .08, 0], open: 1, angry: -.9, jaw: .04, hl: [.04, -.16, .22], hr: [.04, -.16, .22] }], [4.14, .10, { neck: [-.55, .02], head: [-.80, .10, .14], open: .42, angry: .8, jaw: .20, hl: [.04, -.16, .22], hr: [.04, -.16, .22] }], [4.32, .12, { lean: -.16, y: -.08, neck: [0, -.22], head: [0, -.16, 0], jaw: .9, angry: 1, open: .8, tail: [0, .5] }], [4.44, .10, { ...BITE, jaw: bite < .8 ? .9 : .10 }]]);
            put("sword", trs(0, guard, 0, 0, 0, bite > .9 ? sin(t * 40) * .03 * fade(t, 4.54, .3) : 0), ONE);
            rex(trs(side[0] - .12 * (1 - bite) - (1 - step) * 2.3, 0, side[2], 0, PI / 2), p, { shades: 0, chain: 1 });
            L.forEach((ch, i) => {
                const lol = t > 3.5 && t < 4.45, h = abs(sin(t * 10 + i * 2));
                helm(tile(trs(1.9 + (i % 3) * .80, 0, -.3 - down(i / 3) * .9, 0, -.75), ch, { ...(lol && i % 2 ? { ...TILE, y: h * .06, lean: -.12, blink: .8, hl: [-.1, -.08, .34], hr: [-.1, -.08, .34] } : tileMoves.stand(t, i)), t, look: [-.2, .2], fear: t > 4.5 ? 1 : 0 }, { k: .66, seed: i }), i % 2 ? C.blue : C.red);
            });
            return { cam: quake(fly(t, [[2.4, [.5, 1.2, 5.0], [-.55, 1.35, 0], .40, .03], [3.8, [.1, 1.65, 3.9], [-.55, 1.55, 0], .37, 0], [4.75, [.4, 1.5, 3.5], [-.45, 1.5, 0], .37, -.03]]), t, .05 * fade(t, 4.54, .25)), world: DAWN, focus: [3.7, .6] };
        }
        if (t < 6.95) {
            /* Тянут-потянут: слово держит Рекса за хвост. Затихли — и выдернули вместе с камнем */
            const slim = 1 - K.view.w, tug = max(bump(t, 4.90, .50), bump(t, 5.42, .50)), u = seg(t, 4.75, FREE), hush = t > 5.92 && t < FREE - .14, gather = smooth(seg(t, FREE - .14, FREE)), f = max(0, t - FREE), rip = outC(f / .32);
            const heave = { ...BITE, lean: -.16, neck: [0, -.18], head: [0, -.22, 0], jaw: .16, y: -.12, open: 1, angry: .3, hl: [.16, .12, .14], hr: [.16, .12, .14], tail: [0, .55], fl: [.10, 0, .34, 0], fr: [.10, 0, -.34, 0] };
            const p = mix(mix(BITE, { ...BITE, lean: .24, y: -.10, blink: 1, shake: .8, tail: [0, .30] }, tug), heave, rip);
            const lead = -.16 * tug + .10 * gather * (1 - rip) - rip * .55;
            const B = rex(trs(side[0] + lead, 0, side[2], 0, PI / 2), { ...p, t, open: hush ? 1 : p.open, angry: hush ? -.8 : p.angry, look: hush ? [0, -.3] : [0, 0], blink: hush ? 0 : p.blink, wag: .02 }, { shades: 0, chain: 1 });
            const m = at(B.jaw, [0, .07, .62]), S = trs(m[0], max(guard, m[1] - .27), m[2], 0, 0, rip * .55 + sin(t * 47) * .015 * (tug + gather));
            put("sword", S, ONE);
            boulder(mul(S, box(0, .16 - guard, 0, lerp(1.55, 1.30, rip), lerp(.66, .84, rip), lerp(1.20, 1.10, rip), 0, .5)));
            const tail = at(B.tail, [0, 0, -.1]), gap = min(.64, 3.3 / n);
            L.forEach((ch, i) => {
                const j = n - 1 - i, late = max(0, f - .05 - j * .05); // последняя буква ближе всех к хвосту; падают по очереди, как домино
                const x = min(tail[0], -2.9) - .26 - j * gap, fall = inQ(late / .22);
                const T = tile(trs(x - fall * .25, 0, .15, 0, PI / 2 - .85), ch, late ? { ...TILE, t, lean: -.34 - fall * .85, y: -.10 * fall, fear: 1, hl: [.3, .4, .1], hr: [.3, .4, .1], fl: [0, .3 * fall, .3, -.6], fr: [0, .4 * fall, .3, -.6] } : { ...TILE, t, lean: hush ? -.06 : -.18 - tug * .26 - gather * .2, y: -.02, hl: [-.10, .02, .40], hr: [-.10, .10, .40], blink: tug > .5 && i % 2 ? 1 : 0, look: hush ? [i % 2 ? .25 : -.25, .05] : [0, 0], angry: hush ? 0 : 1, fl: [0, 0, .14 + tug * .12, 0], fr: [0, 0, -.1, 0] }, { k: gap * .92, seed: i });
                helm(T, i % 2 ? C.blue : C.red);
            });
            for (let i = 0; i < 9; i++) {            // свет из трещин
                const a = i / 9 * TAU + .3, q = heat * (.7 + .3 * sin(t * 17 + i * 2)) * (1 - rip);
                if (q > .05) beam([cos(a) * .15, .72, sin(a) * .12], [cos(a) * 2.4 * q, .9 + 2.6 * q, sin(a) * 2.0 * q], .03, .32, [.8 * q, .56 * q, .18 * q], 1);
            }
            light([0, 1.0, .5], [6, 4, 1.2].map(v => v * heat), 5);
            for (let i = 0; i < 16; i++) {
                const q = (t * .9 + hash(i)) % 1;
                puff([(hash(i * 3) - .5) * 2.8, .25 + q * .7, .4 + hash(i * 5) * .9], .14 + q * .3, [.62, .56, .46], .45 * (1 - q) * u * (1 - rip), PUFF.smoke, i, i);
            }
            if (f) for (let i = 0; i < 40; i++) {     // комья земли
                const a = hash(i) * TAU, q = toss([cos(a) * .9, .1, sin(a) * .7], [cos(a) * 2.2, 2 + hash(i * 3) * 3.6, sin(a) * 2.2], f, { floor: .03 });
                put("ball", trs(...q, 0, 0, 0, .04 + hash(i * 7) * .09), i % 3 ? SOIL : [.12, .26, .06], MAT.grass);
                if (i < 18) puff([cos(a) * (.8 + f * 2), .2 + f, sin(a) * (.7 + f * 2)], .4 + f, [.45, .36, .25], .6 * (1 - seg(f, 0, .6)), PUFF.smoke, a, i);
            }
            return { cam: quake(fly(t, [[4.75, [-2.1 - slim, 1.25, 6.8], [-2.1 - slim, 1.15, 0], .41, .03], [FREE, [-2.0 - slim, 1.25, 6.5], [-2.0 - slim, 1.15, 0], .40, 0], [6.95, [-1.4, 1.25, 6.4], [-1.3, 1.3, 0], .42, -.05]]), t, .03 * tug + .14 * fade(t, FREE, .5)), world: { ...DAWN, sunC: V.mix(DAWN.sunC, [1.7, 1.3, .9], heat) }, focus: [6, .3], post: { flash: .16 * fade(t, FREE, .16), bloom: .16 + heat * .08, ca: 1.2 } };
        }
        /* Король. Меч — вместе с камнем: долго ли удержишь */
        const u = t - 6.95, stormy = 1 - ease(t, 7.9, 8.7), off = t - THUD + .34, hitS = fade(t, THUD, .35);
        crater();
        const proud = { neck: [0, .02], head: [0, .10, 0], jaw: .12, angry: .9, open: .55, hl: [.12, .08, .18], hr: [.12, .08, .18], tail: [-.5, .4], fl: [.12, 0, .10, 0], fr: [.12, 0, 0, 0] };
        const p = act(t, [[-1, .1, { ...proud, y: -.12, head: [0, .16, 0], blink: 1 }], [7.05, .22, proud], [7.95, .07, { ...proud, y: -.12, neck: [0, .16], blink: 1 }], [8.06, .16, proud], [8.42, .40, { ...proud, side: -.12, roll: -.30, head: [0, .12, -.42], open: 1, angry: -.7, look: [.25, -.05], hl: [.22, .12, .10], fr: [.16, .10, 0, 0] }], [8.86, .16, { ...proud, y: -.12, side: -.20, roll: -.42, head: [0, .14, -.62], open: 1, angry: -1, shake: .5, look: [.28, -.15], hl: [.26, .16, .10], hr: [.02, .06, .24], fl: [.18, 0, .1, 0], fr: [.10, .26, 0, .3] }], [THUD - .32, .16, { ...proud, side: .10, roll: .16, head: [0, .06, .18], open: 1, angry: -.4 }], [THUD + .12, .2, { ...proud, y: -.02, neck: [0, -.06], head: [0, .08, .06], open: .45, angry: .7, jaw: .16 }]]);
        const B = rex(trs(0, 0, -.05), p, { shades: null, chain: 1 });
        const S = mul(mul(B.jaw, trs(0, .07, .62)), mul(trs(0, 0, 0, 0, .15, PI / 2 + .62), trs(0, -.24, 0)));
        put("sword", S, ONE);
        const tip = at(S, [0, -1.6, 0]), hold = at(S, [0, -1.18, 0]);
        if (off < 0) boulder(mul(S, box(0, -1.18, 0, .82, .66, .70, .3, .5, .4)));
        else {
            const y = toss([0, 1.25, 0], [0, -.6, 0], off, { floor: .34, e: .14 })[1];
            boulder(box(lerp(1.5, 1.0, seg(off, 0, .34)), y, lerp(.95, .5, seg(off, 0, .34)), .82, .66, .70, .3, .5 + min(off, .34), -.5));
        }
        for (let i = 0; i < 22; i++) {
            const a = i / 22 * TAU, q = (t - THUD) / .9;
            if (q > 0 && q < 1) puff([1.0 + cos(a) * (.5 + q * 1.3), .10 + q * .3, .5 + sin(a) * (.4 + q)], .2 + q * .5, [.62, .54, .38], .6 * (1 - q), PUFF.smoke, a, i);
            const c = toss([hold[0], hold[1] - .4, hold[2]], [(hash(i) - .5) * 1.4, 0, (hash(i * 3) - .5)], (t * .8 + hash(i * 5)) % 1, { floor: .02, e: 0 }); // сыплется земля
            if (off < 0 && i < 10) put("ball", trs(...c, 0, 0, 0, .03), SOIL, MAT.grass);
        }
        const clean = ease(t, THUD + .1, THUD + .3);     // меч наконец сверкает
        if (clean) puff(tip, 1.0 + sin(t * 30) * .1, [1, .85, .5], .9 * clean * (1 - ease(t, 10.0, 10.6) * .6), PUFF.glow);
        const top = at(B.head, [0, .43, .04]), cr = toss([0, 7, 0], [0, 0, 0], t - 6.98, { floor: top[1], e: 0 });
        put("crown", cr[1] > top[1] + .01 ? trs(top[0], cr[1], top[2], 0, t * 5, 0, 1.1) : mul(B.head, trs(0, .43 + .16 * bump(t, THUD, .3), .04, 0, .2, .08, 1.04)), ONE);
        for (const at0 of [7.0, 7.5]) if (t > at0 && t < at0 + .28) {      // молнии на горизонте
            let p = [(at0 > 7.2 ? 5 : -4), 13, -20];
            for (let i = 0; i < 9; i++) {
                const q = [p[0] + (hash(i * 3 + at0) - .5) * 2.4, p[1] - 1.45, p[2]];
                rod(p, q, .07, [.75, .85, 1], 9 * (1 - (t - at0) / .28));
                p = q;
            }
        }
        flank(k.word, t, { z: 1.35, gap: 1.9, step: .62, k: .62, move: (q, i) => {
            const jump = bump(t, THUD, .4);
            if (t > 8.55 && t < THUD + .45) return { ...TILE, t, ...leap(jump * (.3 + (i % 3) * .1)), fear: 1, hl: [-.1, .2, .32], hr: [-.1, .2, .32], look: [0, .25], squash: jump ? 0 : .08 };
            return party(t, i);
        } });
        confetti(t - THUD - .1, { n: 80, w: 8, d: 4, h: 5.5, spread: 1.5 });
        light([0, 3.4, 2.4], [2.6, 2.1, 1.3], 6);
        const W = { ...DAWN, sunC: V.mix(DAWN.sunC, [1.5, 1.35, 1.4], stormy), sky: { ...DAWN.sky, top: V.mix(DAWN.sky.top, lin(0x1b2440), stormy), mid: V.mix(DAWN.sky.mid, lin(0x4c4f70), stormy), low: V.mix(DAWN.sky.low, lin(0xd79a63), stormy), clouds: 1 }, sh: [[0, 1.5, 0], 5] };
        return { cam: quake(fly(t, [[6.95, [-.9, 1.5, 5.7], [.25, 1.75, 0], .43, .08], [7.8, [-.3, 1.75, 5.9], [.2, 1.65, 0], .40, 0], [8.9, [-.2, 1.8, 5.6], [.3, 1.55, 0], .40, -.03], [10.7, [0, 1.75, 6.6], [.1, 1.45, 0], .41, 0]]), t, .06 * fade(t, 6.97, .4) + .10 * hitS), world: W, focus: [6, .4], post: { flash: .20 * fade(t, 6.95, .2), bloom: .2 } };
    },
    ink(e, t) {
        e.title("КОРОЛЬ СЛОВ!", .5, .89, t - THUD - .15, 10.5, { from: THUD + .15, rot: -.03, cols: ["#fffbe0", "#ffd83d", "#e08a12"], side: "#5a2a08" });
    }
};
// Яма на месте камня
function crater() {
    put("ball", box(0, -.06, 0, 1.25, .10, .95), SOIL, MAT.grass);
    for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, r = 1.1 + hash(i) * .5;
        put("ball", box(cos(a) * r, .02, sin(a) * r * .8, .12 + hash(i * 3) * .12, .07 + hash(i * 5) * .08, .12 + hash(i * 7) * .1), i % 4 ? SOIL : [.12, .26, .06], MAT.grass);
    }
}

/* ================= Гол ================= */
const NIGHTGAME = { ...NIGHT, sun: [-.45, .75, -.5], sunC: [1.9, 1.95, 2.1], up: [.24, .28, .38], dn: [.10, .16, .06], rimA: [.7, .7, .8], rimB: [.3, .4, .7], fog: [.04, .06, .11, .010], sky: { ...NIGHT.sky, top: lin(0x070b1e), mid: lin(0x14204a), low: lin(0x2c3a70) }, sh: [[0, 1, 0], 5], expo: 1.0 };
const LINE = 8, KICK = 4.72, CATCH = 5.85, SLING = 6.62, LAND = 9.3, GW = 3.0, GH = 2.35;
// Ворота: сетка прогибается там, где в неё влетели. hit — [x, y, глубина]
function goal(t, hit) {
    const post = (a, b) => rod(a, b, .06, [.9, .9, .88], 0, MAT.gloss), D = 1.5;
    post([-GW, 0, LINE], [-GW, GH, LINE]);
    post([GW, 0, LINE], [GW, GH, LINE]);
    post([-GW, GH, LINE], [GW, GH, LINE]);
    const P = (x, y) => {
        const b = hit ? hit[2] * Math.exp(-((x - hit[0]) ** 2 * .7 + (y - hit[1]) ** 2 * .9)) : 0;
        return [x, y, LINE + lerp(D, D * .55, y / GH) + b + sin(t * 3 + x) * .02];
    };
    const thin = (a, b) => rod(a, b, .011, [.85, .87, .9], 0, MAT.cloth);
    for (let i = 0; i <= 18; i++) {
        const x = -GW + i / 18 * GW * 2;
        for (let j = 0; j < 7; j++) thin(P(x, j / 7 * GH), P(x, (j + 1) / 7 * GH));
        thin([x, GH, LINE], P(x, GH));
    }
    for (let j = 0; j <= 7; j++) for (let i = 0; i < 12; i++) thin(P(-GW + i / 6 * GW, j / 7 * GH), P(-GW + (i + 1) / 6 * GW, j / 7 * GH));
    for (const s of [1, -1]) for (let j = 0; j <= 7; j++) thin([s * GW, j / 7 * GH, LINE], P(s * GW, j / 7 * GH));
}
function pitch() {
    const w = (x, z, a, b) => put("slab", box(x, .008, z, a, .012, b), [.86, .88, .84], MAT.matte);
    w(0, LINE, 24, .10);
    w(0, -3.2, 13, .10);
    for (const s of [1, -1]) {
        w(s * 6.5, (LINE - 3.2) / 2, .10, LINE + 3.2);
        w(s * 4.4, LINE - 2, .10, 4);
    }
    w(0, LINE - 4, 8.8, .10);
    put("tube", box(0, .008, 1.15, .13, .012, .13), [.86, .88, .84], MAT.matte);
}
export const football = {
    name: "Пенальти", T: 10.8, cuts: [2.0, 3.4, 5.3, 7.05],
    signs(g, k) {
        g.fillStyle = "#081026";
        g.fillRect(0, 0, 1024, 256);
        text(g, "ВЫ  1 : 0  " + (k.rival || "БОТ"), 512, 132, 120, "#ffe27a", { fit: 960 });
        g.fillStyle = "#c5202a";
        g.fillRect(0, 256, 1024, 128);
        text(g, (k.word + "  ★  ").repeat(3), 512, 324, 84, "#fff", { fit: 1000 });
    },
    cues: [
        [.05, s => s.crowd(4)], [.42, s => s.stomp()], [.80, s => s.stomp()], [1.3, s => s.grunt()], [2.08, s => s.boing()], [2.45, s => s.boing()], [3.45, s => { s.stomp(); s.hype(.5); }], [4.02, s => s.whoosh()], [4.2, s => s.tick()], [4.5, s => s.whistleUp(.2)], [KICK, s => { s.boom(1); s.fire(1.6); s.slow(.6); }],
        [5.45, s => s.scream()], [CATCH, s => { s.punch(); s.boing(); }], [6.25, s => s.creak(.35)], [SLING, s => { s.boing(); s.rocket(.8); }], [7.1, s => { s.fanfare(); s.cheer(2); }], [7.6, s => s.firework()], [8.3, s => s.firework()], [8.75, s => s.whistleDown(.5)], [LAND, s => { s.bonk(); s.boing(); }]
    ],
    draw(t, k) {
        const W = { ...NIGHTGAME };
        stadium(t);
        pitch();
        own(() => {                              // реклама — со словом
            for (const s of [1, -1]) sign(mul(trs(s * 13, .75, 3, 0, -s * PI / 2), box(0, 0, 0, 16, 1.4, 1)), [0, 256, 1024, 128], .3);
            sign(mul(trs(0, .75, -12), box(0, 0, 0, 15, 1.4, 1)), [0, 256, 1024, 128], .3);
        });
        const ball = (p, a = 0) => put("football", trs(...p, a, .5, 0, .30), ONE);
        if (t < 2.0) {
            /* Рекс роет лапой газон: раз… два… и пар из ноздрей */
            goal(t);
            ball([0, .30, 1.15]);
            const dig = max(bump(t, .22, .34), bump(t, .62, .34)), snort = seg(t, 1.28, 1.40);
            const bull = { y: -.14, lean: .30, neck: [0, .06], head: [0, .14, 0], angry: 1, jaw: .06, open: .55, look: [0, .10], tail: [.5, .5], hl: [.05, -.08, .22], hr: [.05, -.08, .22], fl: [.08, 0, .2, 0] };
            const B = rex(trs(-.15, 0, -1.5, 0, .10), act(t, [[-1, .1, { ...bull, fr: [0, dig * .16, .14 - dig * .60, dig * .5] }], [1.02, .18, { ...bull, lean: .10, y: -.03, neck: [0, -.12], head: [0, .02, 0], jaw: .02, blink: .3 }], [1.26, .10, { ...bull, lean: .40, y: -.20, head: [0, .10, 0], jaw: .24, open: .40 }]]), { shades: 0, chain: 1 });
            for (let i = 0; i < 22; i++) {
                const q = t - (i % 2 ? .40 : .80) - hash(i) * .08;
                if (q > 0 && q < 1.0) {
                    const p = toss([-.4, .05, -1.7], [(hash(i * 3) - .5) * 1.4, 1.6 + hash(i * 5) * 1.6, -1.6 - hash(i * 7) * 1.5], q, { floor: .02 });
                    put("ball", trs(...p, 0, 0, 0, .045 + hash(i * 9) * .03), i % 2 ? [.10, .22, .05] : SOIL, MAT.grass);
                }
            }
            if (snort) for (const s of [1, -1]) plume(t, at(B.head, [s * .10, .20, 1.0]), { n: 8, life: .4, from: 1.28, v: [s * 1.2, -.1, 1.4], size: .20, spread: .1, c: [.75, .78, .85], a: .55, seed: s + 3 });
            return { cam: quake(fly(t, [[0, [1.2, .75, 4.6], [.1, .95, -.6], .40, .05], [1.2, [.85, .95, 3.4], [.05, 1.15, -.8], .38, 0], [2.0, [.55, 1.15, 2.7], [-.02, 1.35, -.9], .36, -.02]]), t, .03 * fade(t, 1.28, .3)), world: { ...W, sun: [-.5, .65, .6], sh: [[0, 1, -.8], 4] }, focus: [4, .7] };
        }
        const keeper = (root, p) => man(root, p, { shirt: C.yellow, glove: C.red, pants: C.black, hat: head => { head("tube", box(0, .47, 0, .275, .08, .275), C.red, MAT.cloth); head("lid", box(0, .54, 0, .275, .17, .275), C.red, MAT.cloth); head("box", box(0, .49, .34, .34, .03, .24), C.red, MAT.cloth); } });
        if (t < 3.4) {
            /* Вратарь дразнится: прыг влево, прыг вправо, пальцем в объектив */
            goal(t);
            const j1 = bump(t, 2.05, .30), j2 = bump(t, 2.42, .32), x = -.75 * ease(t, 2.05, 2.35) + 1.5 * ease(t, 2.42, 2.74) - .75 * ease(t, 2.82, 3.0), h = abs(sin(t * 15)) * .04 * ease(t, 2.95, 3.05);
            const star = { hl: [.34, .16, .06], hr: [.34, .16, .06], fl: [.20, 0, 0, 0], fr: [.20, 0, 0, 0], mouth: .5, smile: 1, brow: 1 };
            keeper(trs(x, j1 * .30 + j2 * .34, LINE - .3, 0, PI, 0, 1.25), act(t, [[-1, .1, { ...star, side: -.12 }], [2.36, .10, { ...star, side: .14, flap: .6 }], [2.80, .14, { angry: .5, smile: 1, mouth: .2, hl: [.06, -.20, .06], hr: [.06, -.20, .06], y: -.05 }], [2.96, .10, { ...manMoves.point(t), lean: .14, y: h, mouth: .5 + sin(t * 22) * .3, angry: .7, blink: 0, brow: .6 }]], MAN));
            ball([0, .30, 1.15]);
            return { cam: fly(t, [[2.0, [-.7, 1.35, 2.6], [0, 1.15, LINE], .33, .05], [2.8, [0, 1.35, 3.0], [.45, 1.25, LINE], .33, 0], [3.4, [.2, 1.35, 4.2], [.50, 1.25, LINE], .33, 0]]), world: { ...W, sh: [[0, 1, LINE - .4], 4] }, focus: [4.8, .5] };
        }
        if (t < 5.3) {
            /* Лапа до мяча не достала. Зато Рекса занесло — и хвост достал */
            const run = seg(t, 3.4, 3.92), spin = seg(t, 4.46, KICK + .14) ** 1.6, f = t - KICK, slow = f > 0 ? f * .55 : f;
            goal(t);
            const whiff = { y: -.02, lean: -.24, neck: [0, .10], head: [0, .20, 0], fr: [0, .42, .66, -.9], jaw: .3, hl: [.24, .10, .06], hr: [.24, .10, .06], tail: [0, -.05] };
            const p = act(t, [[-1, .1, { ...R.run(3.4 + run * 13), jaw: .35, angry: 1, open: .6 }], [3.88, .10, { y: -.14, lean: .22, angry: 1, open: .5, jaw: .1, fr: [0, .28, -.60, .8], hl: [.2, .05, .06], hr: [.2, .05, .06], tail: [0, .5] }], [4.0, .09, { ...whiff, angry: 1 }], [4.16, .10, { ...whiff, open: 1, angry: -.9, jaw: .08, look: [0, -.3], side: sin(t * 22) * .05 }], [4.46, .10, { y: -.06, lean: .12, side: -.14, tail: [1.2, .06], neck: [-.4, -.05], jaw: .8, open: 1, angry: -1, tongue: .5, hl: [.24, .10, .06], hr: [.24, .10, .06], fr: [.1, .16, .1, 0] }], [KICK + .20, .16, { y: -.12, side: .08, neck: [.45, -.05], head: [.35, .06, .1], open: 1, angry: -.8, jaw: .10, tail: [-.4, .25], hl: [.20, -.04, .1], hr: [.20, -.04, .1], fl: [.1, 0, .1, 0], fr: [.1, 0, -.1, 0] }]]);
            rex(trs(lerp(0, .15, spin), 0, lerp(-4.8, -.35, outC(run) * .4 + run * .6) + spin * .35, 0, -spin * (PI + .35)), p, { shades: 0, chain: 1 });
            const z = 1.15 + max(0, slow) * 7.5, P = [0, .30 + max(0, slow) * 1.6, z];
            ball(P, t * 12 * (f > 0));
            if (f > 0) {
                comet(t, P, [0, -.2, -1], 1.2);
                blast(f * .9, [0, .35, 1.4], .55, { seed: 4, n: 16, sparks: 46 });
                for (let i = 0; i < 26; i++) {
                    const q = toss([0, .1, 1], [(hash(i) - .5) * 4, 1.5 + hash(i * 3) * 3, (hash(i * 5) - .3) * 4], f, { floor: .02 });
                    put("ball", trs(...q, 0, 0, 0, .04 + hash(i * 7) * .04), i % 2 ? [.10, .22, .05] : SOIL, MAT.grass);
                }
            }
            return { cam: quake(fly(t, [[3.4, [4.0, 1.1, 2.6], [0, 1.0, -2.2], .44, .06], [4.05, [3.9, 1.0, 1.9], [0, 1.0, .2], .40, 0], [4.45, [3.7, 1.0, 1.8], [0, 1.0, .3], .38, 0], [5.3, [4.2, 1.1, 2.6], [0, 1.05, 1.0], .46, -.05]]), t, .12 * fade(t, KICK, .5)), world: { ...W, sun: [.5, .65, .4], sh: [[0, 1, .4], 4.6] }, focus: [3.8, .4], post: { flash: .16 * fade(t, KICK + .01, .2), ring: [.45, .6, f * 1.3, f > 0 ? max(0, 1 - f * 1.7) : 0], ca: 1.5 } };
        }
        if (t < 7.05) {
            /* Сетка выдержала! …и выстрелила вратарём в небо */
            const u = seg(t, 5.3, CATCH), f = t - CATCH, up = max(0, t - SLING), pushed = 1 - Math.exp(-max(0, f) * 7), draw = smooth(seg(t, SLING - .2, SLING)) * .35, z = f < 0 ? lerp(3.4, LINE - .75, u) : LINE - .75 + 2.6 * pushed + draw - up * 9, y = (f < 0 ? lerp(1.25, 1.05, u) : 1.05) + up * 13 + up * up * 26;
            goal(t, [0, 1.1, up ? sin(up * 38) * .7 * Math.exp(-up * 7) : max(0, z - (LINE + .55)) * 1.05]);
            ball([0, y, z], t * (f < 0 ? 16 : 0));
            if (f < .35) comet(t, [0, y, z], [0, 0, -1], 1.0 * (1 - seg(f, .02, .30)));
            else if (up) comet(t, [0, y - .3, z], [0, -1, .3], .8);
            const lost = { hl: [.10, .30 + sin(t * 40) * .02, .10], hr: [.10, .30 - sin(t * 40) * .02, .10], fear: 1, brow: 1, mouth: .9, flap: sin(t * 40) * .3 };
            const folded = { lean: .62, fl: [.02, .35, .62, -.9], fr: [.10, .30, .55, -.9], hl: [.02, .02, .44], hr: [.02, .02, .44], fear: 1, brow: 1, mouth: 1, head: [0, -.42, 0], flap: .8 };
            keeper(trs(0, f < 0 ? 0 : y - .92, f < 0 ? LINE - .3 : z + .42, 0, PI, 0, 1.25), act(t, [[-1, .1, { hl: [.2, .1, .1], hr: [.2, .1, .1], smile: 1, mouth: .4, fl: [.12, 0, 0, 0], fr: [.12, 0, 0, 0] }], [5.42, .10, lost], [CATCH, .06, folded], [CATCH + .26, .10, { ...folded, head: [0, -.36, 0], mouth: .15, smile: 1, fear: .3, flap: 0, look: [0, -.25] }], [SLING, .05, { ...folded, mouth: 1, head: [0, -.5, 0], flap: -.8 }]], MAN));
            if (f > 0) sparks(f, [0, 1.05, LINE - .6], 3, { n: 30, seed: 9, size: .06 });
            return { cam: quake(fly(t, [[5.3, [1.6, 1.5, 2.4], [0, 1.2, LINE], .42, .08], [CATCH, [2.4, 1.3, 4.4], [0, 1.15, LINE], .44, .03], [SLING, [2.5, 1.3, 4.9], [0, 1.15, LINE + .9], .38, 0], [7.05, [2.6, .9, 4.0], [0, 4.6, LINE - .6], .52, -.05]]), t, .10 * fade(t, CATCH, .4) + .08 * fade(t, SLING, .4)), world: { ...W, sun: [.45, .7, -.55], sh: [[0, 1, LINE], 4] }, focus: [4.2, .4], post: { zoom: .06 * (1 - seg(f, 0, .3)), flash: .10 * fade(t, CATCH + .01, .15), ca: 1.4 } };
        }
        /* На пузе к болельщикам. А вратарь ещё не вернулся */
        const u = t - 7.05, slide = outC(seg(u, 0, 1.2)), z = lerp(-7, .1, slide), f = t - LAND;
        const belly = { y: -.62, lean: 1.05, fl: [.30, .10, -.75, .8], fr: [.30, .10, -.75, .8], neck: [sin(t * 5) * .10, -.38], head: [0, -.56, sin(t * 7) * .12], jaw: .8, tongue: .9, hl: [.24, .05 + sin(t * 20) * .05, .10], hr: [.24, .05 - sin(t * 20) * .05, .10], tail: [sin(t * 6) * .5, .5] };
        const bow = { y: -.05, neck: [.15, .12], head: [.15, .22, 0], open: 1, angry: -.8, look: [0, -.3], hl: [.14, .06, .14], hr: [.14, .06, .14] };
        const aside = ease(t, 8.75, 9.1);
        rex(trs(-.45 * aside, 0, z, 0, .30 * ease(t, LAND + .1, LAND + .3)), act(t, [[-1, .1, belly], [8.15, .28, { ...R.joy(t), head: [0, .16, sin(t * 7) * .12], neck: [0, .04], open: .6, angry: -.2 }], [8.95, .10, { y: -.05, neck: [0, -.20], head: [0, -.10, .1], open: 1, angry: -.6, jaw: .12, hl: [.1, .04, .16], hr: [.1, .04, .16] }], [LAND, .07, { ...bow, y: .16, fl: [0, .18, 0, .2], fr: [0, .18, 0, .2], neck: [0, -.12], jaw: .8, blink: 1, hl: [.24, .16, .06], hr: [.24, .16, .06] }], [LAND + .18, .16, { ...bow, jaw: .12 }], [LAND + .72, .2, { ...bow, open: .6, angry: -.2, jaw: .45 + sin(t * 24) * .2, head: [0, .14 + sin(t * 24) * .04, .12] }]]), { shades: 1 - ease(t, LAND, LAND + .1), chain: 1 });
        if (slide < .97) for (let i = 0; i < 36; i++) {
            const q = (t * 2.2 + hash(i)) % 1, s = i % 2 ? 1 : -1, p = [s * (.35 + q * 1.3), .08 + sin(q * PI) * .5, z + .5 - q * 1.2];
            put("ball", trs(...p, 0, 0, 0, .04 * (1 - q * .5)), i % 3 ? [.12, .28, .06] : SOIL, MAT.grass);
            puff(p, .2 + q * .3, [.5, .6, .45], .25 * (1 - q), PUFF.smoke, i, i);
        }
        for (const s of [1, -1]) put("slab", box(s * .28, .006, (z - 7) / 2, .22, .014, z + 7), [.13, .10, .045], MAT.sand);
        if (t > 8.7) {
            /* Вернулся. С мячом */
            const y = f < 0 ? f * f * 9 - f * 12 : .5 * bump(f, 0, .42) + .14 * bump(f, .42, .26), sq = f > 0 ? Math.exp(-f * 9) * .4 : 0, seat = 1.0, X = .80;
            put("football", box(X, .30 * (1 - sq) + y, seat, .30 * (1 + sq * .5), .30 * (1 - sq), .30 * (1 + sq * .5), .4, .5, 0), ONE);
            const sit = { y: -.02, fl: [.10, .02, .34, -.3], fr: [.10, .02, .34, -.3], hl: [.02, -.34, .12], hr: [.02, -.34, .12] };
            keeper(trs(X, y - sq * .2 + .06, seat, 0, -.12, 0, .95), act(t, [[-1, .1, { ...sit, hl: [.2, .30, .1], hr: [.2, .30, .1], fl: [.2, .2, .3, 0], fr: [.2, .2, .3, 0], mouth: 1, fear: 1, brow: 1, flap: 1 }], [LAND, .06, { ...sit, blink: 1, mouth: .1, lean: .3, head: [0, .3, 0] }], [LAND + .36, .14, { ...sit, look: [cos(t * 14) * .25, sin(t * 14) * .2], mouth: .2, head: [0, 0, sin(t * 6) * .14] }], [LAND + .66, .12, { ...sit, hr: [.26, .34, .04], smile: 1, mouth: .7 + sin(t * 20) * .2, brow: 1, head: [0, -.14, .08], flap: .4 }]], MAN));
            for (let i = 0; i < 20; i++) {
                const a = i / 20 * TAU, q = f / .8;
                if (q > 0 && q < 1) puff([X + cos(a) * (.3 + q * 1.2), .08 + q * .2, seat + sin(a) * (.3 + q)], .15 + q * .35, [.5, .6, .45], .5 * (1 - q), PUFF.smoke, a, i);
            }
        }
        flank(k.word, t, { z: .5, gap: 1.8 + (1 - slide) * .8, step: .82, k: .72, move: slide < .8 ? (q, i) => ({ ...tileMoves.run(q * 15, i), hl: [.2, .55, .1], hr: [.2, .55, .1] }) : f > 0 && f < .7 ? (q, i) => ({ ...TILE, t, ...leap(bump(f, i * .02, .3) * .35), fear: 1, hl: [-.05, .3, .3], hr: [-.05, .3, .3], twist: i % 2 ? .3 : -.3 }) : party });
        for (const [x, d] of [[-5, .5], [5, 1.2], [-3, 1.9], [4, 3.1]]) firework(u - d, [x, 7.5 + hash(d) * 2, -13], 3, [[1, .5, .2], [.3, .7, 1], [1, .3, .6], [.6, 1, .4]][down(d * 1.9) % 4], d * 9);
        own(() => sign(mul(trs(0, 5.4, -14), box(0, 0, 0, 10.5, 2.6, 1)), [0, 0, 1024, 256], 1.0)); // на табло — имя соперника
        put("box", box(0, 5.4, -14.2, 11, 3.1, .3), [.04, .04, .06], MAT.gloss);
        confetti(u - .3, { n: 100, w: 10, d: 7, h: 6, spread: 1.5 });
        return { cam: quake(fly(t, [[7.05, [.9, .75, 4.2], [0, .8, -3], .48, .08], [8.2, [.4, 1.3, 5.0], [0, 1.2, 0], .43, 0], [LAND, [.2, 1.7, 5.9], [0, 1.35, 0], .42, 0], [10.8, [0, 1.6, 5.2], [0, 1.15, .3], .39, 0]]), t, .02 * (1 - slide) + .08 * fade(t, LAND, .35)), world: { ...W, sun: [-.45, .65, .6], sh: [[0, 1, z], 4.6] }, focus: [5, .4], post: { bloom: .2 } };
    },
    ink(e, t) {
        e.label("НЕ ЗАБЬЁШЬ!", .24, .20, t - 2.96, 4.6, { len: .40, tail: 1 });
        e.title("ГО-О-ОЛ!", .5, .89, t - 7.3, 14, { from: 7.3, out: 9.1, rot: -.04, cols: ["#fff", "#c8ff8a", "#3fae3c"], side: "#0e3d12" });
        e.label("ПОЙМАЛ!", .76, .22, t - LAND - .66, 6, { tail: -1 });
    }
};
// Огненный хвост: d — куда он тянется
function comet(t, P, d, k = 1) {
    if (k <= 0) return;
    for (let i = 0; i < 30; i++) {
        const q = (i / 30 + t * 3) % 1, h = hash(i * 3.7), w = .30 * (.3 + q);
        puff(P.map((v, a) => v + d[a] * q * 2.4 * k + (hash(h * 31 + a) - .5) * w), .40 * k * (1.1 - q * .5), [.22, .15, .13], .7 * (1 - q), PUFF.smoke, h * 6, h * 9, 1.1 - q);
    }
    puff(P, 1.9 * k, [1, .45, .10], .45, PUFF.glow);
    light(add3(P, [0, .6, .2]), [5.5, 2.3, .6].map(v => v * k), 5);
}

/* ================= Суперрекс ================= */
const METRO = { ...NIGHT, sun: [-.45, .6, .6], sunC: [1.15, 1.25, 1.7], up: [.16, .20, .38], dn: [.16, .11, .14], rimA: [1.1, .45, .20], rimB: [.12, .40, 1.0], fog: [.06, .07, .16, .012], sky: { ...NIGHT.sky, top: lin(0x060a20), mid: lin(0x18265c), low: lin(0x5a4a86), stars: 1 }, expo: 1.05, sh: [[0, 1, 0], 4.6] };
// Плащ: лента из точки p вдоль d, волны бегут к краю. s — вбок. over = [сила, точки] — ткань легла по этим точкам
function cape(p, d, s, t, o = {}) {
    const N = 20, len = o.len || 1.9, dl = len / N, up = V.norm(V.cross(s, d)), P = [p];
    for (let i = 0; i < N; i++) {
        const u = i / N, a = (o.wave ?? .55) * sin(t * (o.speed || 13) - i * .55) * (.25 + u) + (o.curl || 0) * u;
        P.push(P[i].map((v, j) => v + (d[j] * cos(a) + up[j] * sin(a)) * dl));
    }
    if (o.over && o.over[0] > 0) P.forEach((q, i) => {
        const way = o.over[1], f = i / N * (way.length - 1), j = min(way.length - 2, down(f));
        P[i] = V.mix(q, V.mix(way[j], way[j + 1], f - j), o.over[0]);
    });
    for (let i = 0; i < N; i++) {
        const l = V.sub(P[i + 1], P[i]), y = V.norm(l), h = Math.hypot(...l), z = V.norm(V.cross(s, y)), w = lerp(.50, 1.35, (i / N) ** .7) * (o.wide || 1), c = V.mix(P[i], P[i + 1], .5), bow = lerp(.10, .62, o.over ? clamp(o.over[0]) : 0);
        for (let j = -3; j <= 3; j++) {         // поперёк ткань гнётся: края провисают
            const q = j / 7, a = V.norm(add3(s, z, 2 * bow * q)), b = V.cross(a, y), e = add3(add3(c, s, q * w), z, bow * q * q * w + sin(j * 2.1 + i * .3 + t * 5) * .012), g = w / 7 * 1.16 * Math.hypot(1, 2 * bow * q);
            put("slab", new Float32Array([a[0] * g, a[1] * g, a[2] * g, 0, y[0] * h * 1.12, y[1] * h * 1.12, y[2] * h * 1.12, 0, b[0] * .028, b[1] * .028, b[2] * .028, 0, ...e, 1]), i > N - 3 ? C.gold : C.red, MAT.cloth);
        }
    }
}
const suit = (B, t, o) => {          // плащ на плечах и пояс
    const p = at(B.chest, [0, .34, -.20]), s = V.norm(dir(B.chest, [1, 0, 0]));
    cape(p, V.norm(o.d || dir(B.chest, [0, -1, -.35])), s, t, o);
    for (const q of [1, -1]) put("ball", mul(B.chest, trs(q * .20, .36, .02, 0, 0, 0, .085)), C.gold, MAT.metal);
};
// Улица небоскрёбов вдоль z; shift — сколько пролетели
function avenue(t, shift = 0, o = {}) {
    const step = 9, off = shift % step, base = down(shift / step);
    for (let i = -2; i < 13; i++) for (const s of [1, -1]) {
        const id = (i + base) * 2 + (s > 0 ? 1 : 0), h = 26 + hash(id * 3) * 22, z = 8 - i * step + off, w = 8 + hash(id) * 2;
        put("slab", box(s * (11 + hash(id * 5) * 2.5), h / 2 - 24, z, w, h, step - 1.4), [.13, .12, .19], MAT.city, [abs(id) % 17, .50, 1.7, 1]);
        neon(box(s * (11 + hash(id * 5) * 2.5 - w / 2 - .06), h * .62 - 24 + hash(id * 7) * 6, z, .10, 5, .5), [[1, .15, .5], [.1, .7, 1], [1, .6, .1], [.4, 1, .5]][abs(id) % 4], 2.6);
        if (hash(id * 9) > .5) put("ball", trs(s * 11, h - 23.6, z, 0, 0, 0, .22), [1, .05, .03], MAT.glow, [5, 0, 0, 0]);
    }
    if (o.road) {
        put("plane", box(0, -24, -40, 200, 1, 200), [.5, .5, .55], MAT.road, [shift, 5, .5, 0]);
    }
}
const FLY = { fly: 1, fl: [.02, .02, -.85, 1.3], fr: [.02, .06, -.95, 1.3], neck: [0, -.55], head: [0, -.70, 0], jaw: .14, angry: .9, open: .5, tail: [0, -.15], wag: .10, hl: [-.02, .10, .31], hr: [.02, -.12, .28], palm: [0, -1, 0] };
const LAST = 6.1, TOUCH = 7.25, WRAP = 9.05;
// Плащ накрывает голову: со спины через макушку на нос
const veil = B => [[0, .10, -.45], [0, .50, -.30], [0, .70, .05], [0, .62, .45], [0, .42, .88], [0, .16, 1.14], [0, -.25, 1.16], [0, -.62, 1.05]].map(p => at(B.head, p));
export const hero = {
    name: "Суперрекс", T: 10.7, cuts: [3.0, 4.6, 6.95],
    signs(g) {
        g.fillStyle = "#f7e9a8";
        g.beginPath();
        g.ellipse(256, 256, 250, 190, 0, 0, TAU);
        g.fill();
        text(g, "Р", 256, 272, 330, "#1a1430");
    },
    cues: [
        [.05, s => s.wind(2.4)], [.45, s => s.screamCrowd(1.2)], [1.05, s => s.whoosh()], [1.62, s => s.cool(.8)], [2.0, s => s.boing()], [2.22, s => s.whistleDown(.4)], [2.76, s => { s.rocket(.6); s.whoosh(); }], [3.0, s => { s.epic(3); s.whoosh(); }], [3.8, s => s.whoosh()], [4.4, s => s.whoosh()], [4.65, s => s.scream()],
        [5.1, s => s.pop()], [5.35, s => s.pop()], [5.6, s => s.pop()], [LAST, s => { s.bonk(); s.boing(); }], [TOUCH, s => { s.boom(1.2); s.crumble(1); }], [8.05, s => s.fanfare()], [8.2, s => s.cheer(1.2)], [8.85, s => s.wind(1.2)], [WRAP, s => { s.whoosh(); s.paper(); }]
    ],
    draw(t, k) {
        const L = k.chars, n = L.length;
        if (t < 3.0) {
            /* На крыше. Вызов в небе, эффектный прыжок… вниз. И только потом — вверх */
            avenue(t, 0);
            put("box", box(0, -.9, -.6, 5.4, 1.8, 4.2), [.30, .28, .34], MAT.wall, [3, 0, 0, 0]);
            put("box", box(0, .05, 1.42, 5.6, .22, .30), [.42, .40, .46], MAT.wall, [3, 0, 0, 0]);
            const on = seg(t, .35, .5) * (.88 + .12 * sin(t * 40));
            sign(mul(trs(-2.6, 6.4, -15, .1, .15, 0), box(0, 0, 0, 4.6, 4.6, 1)), [0, 0, 512, 512], .9 * on);
            beam([4.6, -8, -10], [-2.4, 6.2, -15.3], .4, 1.9, [.42 * on, .38 * on, .22 * on], .25);
            const turn = ease(t, 1.0, 1.28), J = max(0, t - 2.0), back = max(0, t - 2.74);
            const P = back ? [.45, -5.5 + back * 62, 2.5] : J ? [J * 1.1, J * 4.4 - 12.5 * J * J * (J > .16 ? 1 : .5) - (J > .16 ? 0 : 0), min(J * 7, 2.5)] : [0, 0, 0];
            const heroic = { neck: [0, .02], head: [0, .08, 0], jaw: .05, angry: .9, open: .55, tail: [.3, .3], hl: [.14, -.02, .06], hr: [.14, -.02, .06], fl: [.10, 0, .10, 0], fr: [.10, 0, -.06, 0] };
            const soar = { fly: 1, lean: .55, neck: [0, -.18], head: [0, -.16, 0], jaw: .10, angry: .9, open: .55, hl: [-.02, .16, .30], hr: [.02, .12, .30], fl: [.05, .05, -.6, 1.0], fr: [.05, .1, -.4, 1.0], tail: [0, .1] };
            const B = rex(trs(...P, back ? -.5 : 0, lerp(2.5, .22, turn)), act(t, [[-1, .1, { ...heroic, neck: [.35, -.08], head: [.3, .0, 0] }], [.52, .12, { ...heroic, neck: [.42, -.16], head: [.36, -.12, 0], tail: [.3, .6] }], [.98, .12, heroic], [1.72, .14, { ...heroic, y: -.24, lean: .28, bend: .10, head: [0, -.06, 0], hl: [.14, -.16, -.06], hr: [.14, -.16, -.06], tail: [.3, .6] }], [1.98, .08, soar], [2.20, .06, { ...soar, open: 1, angry: -1, jaw: .7, head: [0, .06, 0], hl: [.26, .20, .06], hr: [.26, .20, .06] }], [2.70, .02, soar]]), { shades: ease(t, 1.38, 1.60), chain: 1 });
            suit(B, t, { d: J && !back ? [.1, 1, -.2] : back ? [0, -1, -.1] : [lerp(-.2, .75, turn), -.42, -.62], len: 2.0, speed: 9, wave: .42 });
            if (back) plume(t, P, { n: 16, life: .5, from: 2.74, at: q => [.45, -5.5 + (q - 2.74) * 62, 2.5], v: [0, -3, 0], size: .7, spread: .5, c: [.75, .78, .9], a: .6 });
            light([1.8, 2.6, 3], [1.9, 1.5, 1.3], 6);
            return { cam: quake(fly(t, [[0, [-2.6, 1.0, 6.4], [-.5, 2.0, -1.5], .46, .06], [1.3, [-1.0, 1.75, 5.8], [-.1, 1.55, 0], .38, 0], [1.98, [-.7, 1.8, 5.6], [0, 1.45, 0], .37, 0], [2.4, [-.6, 2.0, 7.4], [.2, 1.0, 1], .42, 0], [2.72, [-.6, 2.0, 7.4], [.2, .9, 1], .42, 0], [3.0, [-.6, 1.8, 7.4], [.3, 4.6, 1], .50, -.06]]), t, .10 * fade(t, 2.76, .4)), world: { ...METRO, sh: [[0, 1.2, 0], 4] }, focus: [5.6, .35], post: { bloom: .2 } };
        }
        if (t < 4.6) {
            /* Летит между домами: вираж, вираж — и прямо в камеру */
            const s = (t - 3.0) * 42, w = lerp(-1.2, 1.2, ease(t, 3.1, 3.65)) - 1.1 * ease(t, 3.85, 4.35), bank = -.75 * bump(t, 3.1, .55) + .75 * bump(t, 3.85, .5);
            avenue(t, -s + 900, { road: 1 });
            const root = mul(trs(w, .3 * bump(t, 3.1, .55), 0, 1.10, 0, 0), trs(0, 0, 0, 0, bank * .3, 0)), B = rex(mul(trs(0, 0, 0, 0, 0, bank), mul(root, trs(0, -1.2, 0))), { t, ...FLY, head: [0, -.62, 0], look: [0, 0], jaw: .18 + .35 * smooth(seg(t, 4.2, 4.5)), tongue: .7 * smooth(seg(t, 4.1, 4.4)) }, { shades: 1, chain: 1 });
            suit(B, t, { d: [0, .24, -1], len: 2.7, speed: 19, wave: .42, wide: 1.15 });
            for (let i = 0; i < 46; i++) {
                const b = (hash(i) + t * 2.0) % 1, a = hash(i * 7) * TAU, r = 2.2 + hash(i * 3) * 5;
                puff([cos(a) * r, sin(a) * r, 7 - (1 - b) * 26], .42, [.7, .85, 1.1], .30, PUFF.spark, a - PI / 2, 0, .05);
            }
            light([1, 2.4, 4], [2.6, 2.4, 2.6], 8);
            light([-3, -1.5, 1], [.4, 1.4, 3], 6);
            return { cam: quake(fly(t, [[3.0, [2.2, .3, 6.0], [w * .8, .3, 0], .38, .12], [3.8, [-2.0, .5, 5.2], [w * .8, .3, 0], .36, -.10], [4.6, [-.3, .9, 4.4], [w, .35, .4], .40, 0]]), t, .02), world: { ...METRO, sh: [[0, .5, 0], 4.4] }, focus: [5, .3], post: { zoom: .10, ca: 1.6, bloom: .2 } };
        }
        if (t < 6.95) {
            /* Ловит буквы спиной. Последняя — на нос */
            const slim = 1 - K.view.w, s = (t - 4.6) * 15, f = t - LAST;
            for (let i = 0; i < 12; i++) {          // дома проплывают мимо
                const id = i + down(s / 7), h = 30 + hash(id * 3) * 16;
                put("slab", box(-30 + i * 7 - s % 7 + 3, h / 2 - 26, -13 - hash(id) * 3, 6.2, h, 6), [.13, .12, .19], MAT.city, [id % 17, .50, 1.6, 1]);
                neon(box(-30 + i * 7 - s % 7 + 3, h - 27 - hash(id * 7) * 9, -9.8, 3.4, .5, .1), [[1, .15, .5], [.1, .7, 1], [1, .6, .1]][id % 3], 2.2);
            }
            // Под тяжестью каждый раз проседает
            const dip = [5.1, 5.35, 5.6].reduce((a, q) => a + .10 * bump(t, q, .25), 0) + .24 * bump(t, LAST, .45), y0 = sin(t * 2.6) * .10 - dip;
            const p = act(t, [[-1, .1, { ...FLY, neck: [-.12, -.50], head: [-.24, -.55, 0], jaw: .16, look: [-.1, .1] }], [4.95, .15, { ...FLY, neck: [-.12, -.42], head: [-.34, -.60, 0], jaw: .4, tongue: .4, look: [0, .2] }], [LAST, .06, { ...FLY, neck: [-.12, -.30], head: [-.24, -.40, 0], jaw: .02, blink: 1 }], [LAST + .16, .10, { ...FLY, neck: [-.12, -.45], head: [-.42, -.52, .10], jaw: .04, open: 1, angry: -.9, look: [.1, .3] }]]);
            const B = rex(mul(trs(-.2, y0, 0, 0, PI / 2), mul(trs(0, 0, 0, 1.22, 0, 0), trs(0, -1.25, 0))), p, { shades: 1 - .55 * ease(f, .05, .2), chain: 1 });
            suit(B, t, { d: [-1, -.40, 0], len: 1.5, speed: 17, wave: .30, wide: .7 });
            const step = min(.60, 2.3 / (n - 1)), k0 = min(.56, step / 1.10);
            L.forEach((ch, i) => {
                const last = i === n - 1, hit = last ? LAST : 5.1 + i * (.72 / (n - 1)), q = t - hit, x = last ? 1.36 : .66 - (n - 2 - i) * step, y = y0 + (last ? .18 : .55), b = q > 0 ? Math.exp(-q * 7) * abs(sin(q * 16)) * (last ? .34 : .22) : 0, fall = q < 0 ? -q * 6.5 : 0;
                const calm = i % 3 === 0 ? tileMoves.cheer(t, i) : i % 3 === 1 ? { ...TILE, hl: [.1, .1, .3], hr: [.1, .1, .3], fear: .6 } : { ...TILE, hl: [.3, .02, 0], hr: [.3, .02, 0], side: sin(t * 4) * .15, look: [0, .1] };
                tile(trs(x + fall * .25, y + fall + b, 0, 0, .12, q < 0 ? sin(t * 5 + i) * .5 : last ? sin(q * 11) * .30 * Math.exp(-q * 1.6) : 0), ch, q < 0 ? tileMoves.fly(t, i) : { ...(last ? { ...TILE, hl: [.34, .06, 0], hr: [.34, .06, 0], fear: 1, look: [0, -.2] } : calm), t, y: 0, fl: [.05, .02, .16, 0], fr: [.05, .02, .16, 0], squash: b * 1.2 }, { k: k0, seed: i });
            });
            for (let i = 0; i < 40; i++) {
                const b = (hash(i) + t * 1.7) % 1;
                puff([9 - b * 18, (hash(i * 3) - .5) * 7, 2 - hash(i * 5) * 6], .36, [.7, .85, 1.1], .28, PUFF.spark, 0, 0, .05);
            }
            light([.6, 2.4, 3], [2.7, 2.5, 2.5], 7);
            light([1, -2.2, 2], [2.2, .7, 1.2], 6);
            return { cam: quake(fly(t, [[4.6, [1.1, 1.7, 6.6], [0, 1.3, 0], .44, .06], [5.4, [.4, 1.0, 5.6], [0, .65, 0], .40, 0], [LAST, [.3, .9, 5.2], [.1, .55, 0], .38, 0], [6.95, [.9 - slim, .8, 4.6 + slim * 2], [.45 - slim, .5, 0], .36, -.04]]), t, .015), world: { ...METRO, sh: [[0, .6, 0], 4.2] }, focus: [5.4, .5], post: { bloom: .2, ca: 1.2 } };
        }
        /* Приземление на кулачок, поза… и ветер */
        const f = t - TOUCH, y = f < 0 ? -f * 26 : 0, sh = fade(t, TOUCH, .8), wrap = back(seg(t, WRAP, WRAP + .30));
        put("plane", box(0, 0, -8, 70, 1, 60), [.9, .9, 1], MAT.road, [0, 5.5, .5, 0]);
        for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
            const h = 9 + hash(i * 3 + s) * 12;
            put("slab", box(s * (7.6 + hash(i) * 1.5), h / 2, 2 - i * 5.4, 5, h, 4.8), [.13, .12, .19], MAT.city, [i + 4 * s + 4, .5, 1.6, 1]);
            neon(box(s * 5.6, 2.6 + hash(i * 5 + s), 2 - i * 5.4, .1, 1.2, 2.2), [[1, .15, .5], [.1, .7, 1], [1, .6, .1]][(i + (s > 0 ? 1 : 0)) % 3], 2.8);
        }
        put("slab", box(0, 9, -48, 14, 18, 4), [.13, .12, .19], MAT.city, [3, .5, 1.6, 1]);
        const crouch = { y: -.34, lean: .56, bend: .16, neck: [0, .08], head: [0, .06, 0], jaw: .05, angry: 1, fl: [.14, 0, .34, 0], fr: [.16, 0, -.34, .2], hl: [.02, -.26, .16], hr: [.30, .10, -.06], tail: [.5, .55], wag: .03 };
        const pose = { y: -.02, neck: [0, .02], head: [0, .08, 0], angry: .8, jaw: .05, tail: [.5, .35], hl: [.13, -.04, .06], hr: [.13, -.04, .06], fl: [.10, 0, .08, 0], fr: [.10, 0, -.04, 0] };
        const blind = { ...pose, y: -.08, neck: [sin(t * 9) * .30, .0], head: [sin(t * 9 + .6) * .30, .04, sin(t * 7) * .14], jaw: .10 + .25 * abs(sin(t * 8)), hl: [.10, .12 + sin(t * 17) * .08, .26], hr: [.10, .12 - sin(t * 15) * .08, .26], fl: [.12, max(0, sin(t * 9)) * .16, .06, 0], fr: [.12, max(0, -sin(t * 9)) * .16, .06, 0] };
        const spit = t > 10.02 ? Math.exp(-(t - 10.02) * 5) : 0;
        const p = act(t, [[-1, .1, { ...crouch, fly: f < 0 ? 1 : 0, head: [0, .10, 0] }], [TOUCH, .06, { ...crouch, y: -.42, neck: [0, .26], head: [0, .34, 0] }], [7.72, .14, { ...crouch, neck: [0, -.18], head: [0, -.24, 0] }], [8.02, .24, pose], [WRAP + .04, .10, { ...blind, y: -.16, neck: [0, -.06], head: [0, .02, 0], hl: [.26, .14, .06], hr: [.26, .14, .06] }], [WRAP + .30, .14, blind], [9.90, .10, { ...pose, neck: [0, -.12], head: [0, -.10, 0] }], [10.02, .06, { ...pose, neck: [0, .08], head: [0, .10, 0], jaw: .6 }], [10.2, .2, { ...pose, y: -.06, head: [0, .16, .16], neck: [0, .08], hl: [.20, .10, .10], hr: [.20, .10, .10] }]]);
        const B = rex(trs(0, y, 0, 0, .38 * (1 - ease(t, 8.0, 8.4))), p, { shades: 1, chain: 1 });
        const gust = ease(t, 8.7, WRAP);
        suit(B, t, { d: V.mix(f < .25 ? [.1, 1, -.35] : V.mix([.1, 1, -.35], [.55, -.45, -.75], ease(t, TOUCH + .2, TOUCH + .8)), [.15, 1, -.25], gust), len: 2.1, speed: lerp(8, 20, gust), wave: .30, wide: .80, over: [min(1.06, wrap), veil(B).map((q, i) => i > 4 ? [q[0], q[1] + spit * .50 * (i - 4), q[2] + spit * .42 * (i - 4) + sin(t * 9 + i) * .02] : q)] });
        if (t > 8.6) for (let i = 0; i < 26; i++) {      // порыв ветра из-за спины
            const b = (hash(i) + t * 1.6) % 1;
            puff([(hash(i * 3) - .5) * 5, .3 + hash(i * 5) * 3, -4 + b * 9], .30, [.8, .88, 1.1], .32 * gust * (1 - ease(t, 9.3, 9.9)), PUFF.spark, .3, 0, .05);
        }
        if (f > 0) {
            for (let i = 0; i < 13; i++) {          // трещины в асфальте
                const a = i / 13 * TAU + hash(i) * .3, r = (1.1 + hash(i * 3) * 1.5) * outC(f * 6);
                put("slab", box(cos(a) * r / 2, .006, sin(a) * r / 2, r, .012, .07, 0, -a, 0), [.015, .015, .02], MAT.matte);
                const q = toss([cos(a) * .7, .1, sin(a) * .7], [cos(a) * 2.6, 2.4 + hash(i * 5) * 3, sin(a) * 2.6], f, { floor: .06, e: .3 });
                put("box", box(...q, .20, .13, .17, f * 6 * (q[1] > .07), i, 0), [.20, .20, .23], MAT.wall, [3, 0, 0, 0]);
            }
            for (let i = 0; i < 34; i++) {
                const a = i / 34 * TAU, d = .8 + outC(f / 1.0) * 4.2, q = f / 1.0;
                if (q < 1) puff([cos(a) * d, .18 + q * .4, sin(a) * d], .34 + q * .8, [.46, .44, .52], .34 * (1 - q) ** 1.8, PUFF.smoke, a, i);
            }
            sparks(f, [0, .2, .2], 4, { n: 40, seed: 5, size: .06 });
        }
        if (t > 7.75) flank(k.word, t, { z: .8, gap: 1.6, step: .82, k: .72, root: trs(0, toss([0, 4.2, 0], [0, 0, 0], t - 7.75, { e: .25 })[1], 0), move: (q, i) => {
            if (t < 9.25) return party(t, i);
            const h = abs(sin(t * 11 + i * 2)) * .06;       // хохочут, один прикрыл глаза
            return i % 3 === 1 ? { ...TILE, t, blink: 1, lean: .1, hl: [-.22, .22, .30], hr: [-.22, .22, .30] } : { ...TILE, t, y: h, lean: -.16, blink: .75, hl: [-.10, -.10, .34], hr: [-.10, -.10, .34] };
        } });
        confetti(t - 8.3, { n: 70, w: 9, d: 5, h: 6, spread: 1.5 });
        light([0, 3.2, 3], [2.9, 2.6, 2.5], 7);
        return { cam: quake(fly(t, [[6.95, [-.9, 1.0, 5.0], [0, 1.1, 0], .44, .08], [7.75, [-.5, 1.1, 4.6], [0, 1.1, 0], .38, 0], [8.5, [-.2, 1.6, 5.9], [0, 1.45, 0], .41, 0], [WRAP, [0, 1.7, 5.7], [0, 1.45, 0], .40, 0], [10.7, [.1, 1.7, 5.3], [0, 1.4, 0], .40, 0]]), t, .16 * sh), world: { ...METRO, sh: [[0, 1, 0], 4.8] }, focus: [5.2, .4], post: { flash: .14 * fade(t, TOUCH + .01, .2), ring: [.5, .34, f * 1.2, f > 0 ? max(0, 1 - f * 1.5) : 0], bloom: .2 } };
    },
    ink(e, t) {
        e.title("СУПЕРРЕКС!", .5, .89, t - 8.15, 11.5, { from: 8.15, rot: -.03, cols: ["#fff", "#ffe14d", "#ff3b3b"], side: "#1a2a7a" });
    }
};
