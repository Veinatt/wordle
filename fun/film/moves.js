/* Готовые движения: функция от времени → поза */
import { TAU, clamp, lerp, smooth, hash } from "./math.js";

const { sin, cos, abs, max, PI } = Math;

// Смесь двух поз: недостающие числа считаются нулями
export function mix(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const o = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const x = a[key], y = b[key];
        if (Array.isArray(x) || Array.isArray(y)) {
            const n = max((x || []).length, (y || []).length);
            o[key] = Array.from({ length: n }, (_, i) => lerp((x || [])[i] || 0, (y || [])[i] || 0, k));
        } else if (typeof x === "number" || typeof y === "number") o[key] = lerp(x || 0, y || 0, k);
        else o[key] = y ?? x;
    }
    return o;
}

/* ---- Рекс ---- */
const REST = [.02, -.20, .20];
export const rexMoves = {
    stand: t => ({ t, y: -.03 + sin(t * 2.2) * .012, neck: [0, sin(t * 2.2 - .5) * .03], tail: [0, .1], hl: [.02, -.20 + sin(t * 2.2) * .015, .20], hr: [.02, -.20 + sin(t * 2.2 + 1) * .015, .20] }),
    // a — фаза шага; k — размах
    run: (a, k = 1) => {
        const leg = f => [-.08, max(0, -sin(f)) * .40 * k, cos(f) * .52 * k - .06, sin(f) < 0 ? .75 * max(0, -cos(f + .5)) - .35 * max(0, cos(f)) : 0];
        return {
            y: -.13 + abs(cos(a)) * .13 * k, lean: .30 * k, twist: sin(a) * .13, side: cos(a) * .05, bend: -.05, fl: leg(a), fr: leg(a + PI),
            neck: [-sin(a) * .10, -.26 * k + cos(a * 2) * .06], head: [0, .02, 0], tail: [0, .30 * k], wag: .20, wagT: a, hl: [.06, -.10 + sin(a) * .10, .20 + cos(a) * .08], hr: [.06, -.10 - sin(a) * .10, .20 - cos(a) * .08]
        };
    },
    walk: (a, k = 1) => {
        const leg = f => [-.10, max(0, -sin(f)) * .20 * k, cos(f) * .34 * k, sin(f) < 0 ? .5 * max(0, -cos(f)) - .25 * max(0, cos(f)) : 0];
        return { y: -.06 + abs(cos(a)) * .05, twist: sin(a) * .16, side: cos(a) * .08, fl: leg(a), fr: leg(a + PI), neck: [-sin(a) * .14, -.04 + sin(a * 2) * .05], tail: [0, .10], wag: .22, wagT: a, hl: [.05, -.18, .18 + cos(a) * .08], hr: [.05, -.18, .18 - cos(a) * .08] };
    },
    roar: (t, k = 1) => ({ t, lean: -.14 * k, bend: -.10 * k, y: -.06, neck: [0, -.10 * k], head: [0, -.30 * k, sin(t * 3) * .06], jaw: k, shake: k, tongue: .3 * k, tail: [0, .3], wag: .22, hl: [.20, .04, .18], hr: [.20, .04, .18], fl: [.10, 0, .12, 0], fr: [.10, 0, -.10, 0], angry: 1, blink: 0 }),
    // Кулачки вверх: выше не достаёт
    joy: (t, k = 1) => {
        const h = abs(sin(t * 7)) * .22 * k;
        return { t, y: -.10 + h, fly: 0, fl: [0, max(0, h - .10) * .8, 0, .2], fr: [0, max(0, h - .10) * .8, 0, .2], lean: -.08, side: sin(t * 7) * .08, neck: [sin(t * 3.5) * .16, -.02], head: [sin(t * 3.5) * .10, .10, sin(t * 7) * .14], jaw: .45 + sin(t * 14) * .2, tail: [sin(t * 7) * .5, .4], wag: .25, hl: [.10, .10 + sin(t * 14) * .05, .18], hr: [.10, .10 - sin(t * 14) * .05, .18] };
    },
    laugh: (t, k = 1) => ({ t, y: -.05 + abs(sin(t * 11)) * .03 * k, lean: -.06, bend: abs(sin(t * 11)) * .05, neck: [0, -.10], head: [sin(t * 2) * .10, -.14 + sin(t * 22) * .03, .06], jaw: .35 + abs(sin(t * 11)) * .35, blink: .85, tail: [0, .2], hl: [-.10, -.12, .24], hr: [-.10, -.12, .24] }),
    sad: (t, k = 1) => ({ t, y: -.10, lean: .10 * k, bend: .16 * k, neck: [sin(t * .9) * .10, .30 * k], head: [0, .32 * k, sin(t * .9) * .05], jaw: .02, open: .10, angry: -.9, look: [0, -.25], tail: [0, -.12], wag: .04, hl: [-.06, -.24, .16], hr: [-.06, -.24, .16] }),
    dance: (t, k = 1) => {
        const b = t * PI;
        return { t, y: -.14 + abs(sin(b * 2)) * .12, side: sin(b) * .20 * k, twist: sin(b) * .30 * k, lean: .02, bend: sin(b * 2) * .07, fl: [0, max(0, sin(b)) * .30, .10, 0], fr: [0, max(0, -sin(b)) * .30, .10, 0], neck: [-sin(b) * .30, sin(b * 4) * .10], head: [0, sin(b * 4) * .14, -sin(b) * .18], jaw: .2 + .2 * max(0, sin(b * 4)), tail: [sin(b) * 1.0, .30], wag: .30, wagT: b * 2, hl: [.14, .06 + sin(b * 2) * .12, .16], hr: [.14, .06 - sin(b * 2) * .12, .16] };
    },
    sneak: a => {
        const leg = f => [-.14, max(0, -sin(f)) * .46, cos(f) * .34, sin(f) < 0 ? .3 : 0];
        return { y: -.26 + abs(sin(a)) * .06, lean: .24, bend: .10, fl: leg(a), fr: leg(a + PI), neck: [sin(a * .5) * .35, -.10], head: [sin(a * .5) * .30, -.10, 0], tail: [0, .35], wag: .14, wagT: a, hl: [-.02, .02, .26], hr: [-.02, .02, .26], palm: [0, -1, .2] };
    },
    // Летит кувырком
    tumble: t => ({ t, fly: 1, fl: [.12, sin(t * 11) * .16, cos(t * 11) * .25, .4], fr: [.12, cos(t * 11) * .16, -cos(t * 11) * .25, .4], neck: [sin(t * 8) * .2, -.2], head: [0, -.2, 0], jaw: .9, tongue: .9, tail: [sin(t * 9) * .7, .4], wag: .3, hl: [.18, .08 + sin(t * 25) * .06, .14], hr: [.18, .08 - sin(t * 25) * .06, .14], open: 1, angry: -.6 }),
    rest: REST
};

/* ---- Живые плитки: s — зерно, чтобы все двигались вразнобой ---- */
export const tileMoves = {
    stand: (t, s = 0) => ({ t, squash: sin(t * 3 + s) * .02, look: [sin(t * .9 + s * 3) * .20, 0] }),
    cheer: (t, s = 0) => {
        const f = t * 6 + s * 1.9, h = abs(sin(f)) * .34;
        return { t, y: h, squash: .10 * max(0, 1 - h * 6), side: sin(f) * .10, hl: [.20, .62 + sin(f * 2) * .10, .06], hr: [.20, .62 - sin(f * 2) * .10, .06], fl: [0, h * 1.1, 0, .4], fr: [0, h * 1.1, 0, .4], look: [0, .12] };
    },
    run: (a, s = 0) => {
        const f = a + s, leg = q => [0, max(0, -sin(q)) * .24, cos(q) * .30, sin(q) < 0 ? .5 * max(0, -cos(q)) : 0];
        return { y: abs(cos(f)) * .07, lean: .16, twist: sin(f) * .12, fl: leg(f), fr: leg(f + PI), hl: [.16, -.14 - sin(f) * .20, cos(f + PI) * .30], hr: [.16, -.14 + sin(f) * .20, cos(f) * .30] };
    },
    panic: (t, s = 0) => {
        const f = t * 15 + s;
        return { ...tileMoves.run(f), hl: [.18 + sin(f * 1.3) * .08, .60 + sin(f) * .10, .08], hr: [.18 + cos(f * 1.3) * .08, .60 + cos(f) * .10, .08], fear: 1, look: [sin(t * 9 + s) * .10, .06], side: sin(f) * .08, t };
    },
    dance: (t, s = 0) => {
        const b = t * PI, q = s % 3;
        return { t, y: abs(sin(b * 2)) * .10, squash: .08 * cos(b * 4), side: sin(b) * .22, twist: sin(b) * .35, hl: [.24, q < 1 ? .50 * sin(b * 2) : .55, .10], hr: [.24, q < 1 ? -.50 * sin(b * 2) : -.10 + .3 * sin(b * 2), .10], fl: [0, max(0, sin(b)) * .20, 0, 0], fr: [0, max(0, -sin(b)) * .20, 0, 0], look: [sin(b) * .15, 0] };
    },
    sad: (t, s = 0) => ({ t, squash: .06, lean: .08, sad: 1, look: [0, -.28], hl: [.10, -.42, .10], hr: [.10, -.42, .10], side: sin(t * 1.2 + s) * .04 }),
    fly: (t, s = 0) => {
        const f = t * 13 + s;
        return { t, fly: 1, fear: 1, hl: [.30, .35 + sin(f) * .20, .10], hr: [.30, .35 + cos(f) * .20, .10], fl: [.10, .10 + sin(f) * .08, .10, .3], fr: [.10, .10 + cos(f) * .08, -.10, .3], look: [sin(f * .4) * .15, 0] };
    }
};

/* ---- Сосед ---- */
export const manMoves = {
    stand: t => ({ t, y: 0, hl: [.10, -.36, .05], hr: [.10, -.36, .05], head: [sin(t * .8) * .15, 0, 0] }),
    run: (a, k = 1) => {
        const leg = q => [-.02, max(0, -sin(q)) * .24 * k, cos(q) * .30 * k, sin(q) < 0 ? .6 * max(0, -cos(q)) : 0];
        return { y: abs(cos(a)) * .07 - .02, lean: .20, twist: sin(a) * .16, fl: leg(a), fr: leg(a + PI), hl: [.08, -.20 - sin(a) * .12, -cos(a) * .26], hr: [.08, -.20 + sin(a) * .12, cos(a) * .26], flap: sin(a * 2) * .4, head: [0, -.10, sin(a) * .08] };
    },
    joy: t => ({ t, y: abs(sin(t * 6)) * .14, fl: [.03, abs(sin(t * 6)) * .14, 0, .3], fr: [.03, abs(sin(t * 6)) * .14, 0, .3], hl: [.14, .34 + sin(t * 12) * .05, .06], hr: [.14, .34 - sin(t * 12) * .05, .06], mouth: .7, smile: 1, head: [0, -.12, sin(t * 6) * .12], flap: sin(t * 12) * .6 }),
    laugh: t => ({ t, lean: -.10 + abs(sin(t * 10)) * .10, head: [0, -.25 + sin(t * 20) * .05, .1], mouth: .6 + sin(t * 20) * .25, smile: 1, blink: .7, flap: sin(t * 20) * .4, hl: [-.10, -.24, .20], hr: [-.10, -.24, .20] }),
    point: t => ({ ...manMoves.laugh(t), hr: [.10, .04 + sin(t * 9) * .03, .34], palmR: [0, -1, 0] })
};
export const jitter = (t, s) => (hash(Math.floor(t * 24) * 3.7 + s) - .5) * 2;
