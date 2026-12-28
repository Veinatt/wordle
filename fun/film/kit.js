/* Приёмы, общие для всех мультиков: камера, слова из букв, живые плитки, броски, вывески */
import { TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin } from "./math.js";
import { put, floor, light, puff, PUFF, beam, own, plain } from "./scene.js";
import { tile, mul3 } from "./actors.js";
import { tileMoves } from "./moves.js";

const { box, trs, mul, at } = M;

/* ---- Камера ---- */
export const cam = (e, t, z = .36, r = 0) => ({ e, t, z, r });
// Пролёт по ключам [время, откуда, куда, угол, крен]
export function fly(t, keys) {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1] || a, k = a === b ? 0 : smooth((t - a[0]) / (b[0] - a[0]));
    return cam(V.mix(a[1], b[1], k), V.mix(a[2], b[2], k), lerp(a[3] ?? .36, b[3] ?? .36, k), lerp(a[4] || 0, b[4] || 0, k));
}
// Дрожь камеры; k — сила в метрах
export function quake(c, t, k) {
    if (k <= .0005) return c;
    const n = s => (Math.sin(t * 61 + s * 7) + Math.sin(t * 97 + s * 13) * .6 + Math.sin(t * 37 + s * 3)) * .4 * k;
    return { ...c, e: [c.e[0] + n(1), c.e[1] + n(2), c.e[2] + n(3)], t: [c.t[0] + n(4), c.t[1] + n(5), c.t[2] + n(6)], r: c.r + n(7) * .12 };
}
export const fade = (t, at, len = .5) => t < at ? 0 : Math.exp(-(t - at) / len * 3); // толчок в момент at

/* ---- Броски: место тела через t секунд после старта, с отскоками от пола ---- */
export function toss(p, v, t, o = {}) {
    if (t <= 0) return [p[0], p[1], p[2]];
    const g = o.g ?? 9.8, fl = o.floor ?? 0, e = o.e ?? .42, d = o.drag ?? .5, k = (1 - Math.exp(-d * t)) / d;
    let y = p[1], vy = v[1], left = t;
    for (let n = 0; n < 6; n++) {
        const hit = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (y - fl)))) / g;
        if (left < hit) return [p[0] + v[0] * k, y + vy * left - g * left * left / 2, p[2] + v[2] * k];
        left -= hit;
        y = fl;
        vy = (g * hit - vy) * e;
        if (vy < .35) break;
    }
    return [p[0] + v[0] * k, fl, p[2] + v[2] * k];
}

/* ---- Буквы ---- */
export const WIDE = {};
export function layout(word, size = 1, gap = .12) {
    const w = [...word].map(c => (WIDE[c] || .85) * size), total = w.reduce((a, b) => a + b, 0) + gap * size * (w.length - 1);
    let x = -total / 2;
    return { total, at: w.map(v => {
        const c = x + v / 2;
        x += v + gap * size;
        return c;
    }) };
}
// Ширина кадра: 1 — как на компьютере, на телефоне меньше. Под неё ужимаются слова
export const view = { w: 1 };
// Слово надувными буквами. fit — наибольшая ширина, raw — не зависит от ширины кадра; each(i) → добавочная матрица
export function word3d(root, word, o = {}) {
    let size = o.size || 1, L = layout(word, size, o.gap);
    const fit = o.fit * (o.raw ? 1 : view.w);
    if (L.total > fit) {
        size *= fit / L.total;
        L = layout(word, size, o.gap);
    }
    [...word].forEach((ch, i) => {
        const e = o.each ? o.each(i, word.length) : null;
        if (e === false) return;
        const k = size * (e && e.k !== undefined ? e.k : 1), m = trs(L.at[i] + (e && e.x || 0), (e && e.y || 0), (e && e.z || 0), e && e.rx || 0, e && e.ry || 0, e && e.rz || 0, k);
        put("@" + ch, mul(root, mul(m, box(0, 0, 0, 1, 1, o.deep || 1.2))), (e && e.col) || o.col || C.white, (e && e.mat) ?? o.mat ?? MAT.gloss, (e && e.ex) || o.ex || [0, 0, 0, 0]);
    });
    return { size, total: L.total, at: L.at };
}
export const TILE_COLS = [C.ok, C.near, C.ok, C.miss, C.ok, C.near, C.ok];
// Плитки слова в ряд. pose(i) → поза; spot(i) → место [x, y, z, поворот]
export function tiles(word, o = {}) {
    const k = o.k || .8, step = o.step || k * 1.34, n = word.length;
    [...word].forEach((ch, i) => {
        const s = o.spot ? o.spot(i, n) : [(i - (n - 1) / 2) * step, 0, 0, 0];
        if (!s) return;
        const root = mul(o.root || trs(0, 0, 0), trs(s[0], s[1], s[2], 0, s[3] || 0));
        tile(root, ch, o.pose ? o.pose(i, n) : tileMoves.stand(o.t || 0, i), { k, col: o.col ? (typeof o.col === "function" ? o.col(i) : o.col) : C.ok, seed: i, ...(o.opts || {}) });
    });
}

/* ---- Мелочи в кадре ---- */
export const neon = (m, col, k = 3) => put("lamp", m, col, MAT.glow, [k, 0, 0, 0]);
// Неоновая трубка между двумя точками
export function rod(a, b, r, col, k = 3, mat = MAT.glow) {
    const y = V.sub(b, a), x = V.norm(V.cross(y, Math.abs(y[2]) > .9 * Math.hypot(...y) ? [1, 0, 0] : [0, 0, 1])), z = V.norm(V.cross(x, y));
    put(mat === MAT.glow ? "ray" : "tube", new Float32Array([x[0] * r, x[1] * r, x[2] * r, 0, y[0], y[1], y[2], 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0], a[1], a[2], 1]), col, mat, [k, 0, 0, 0]);
}
const PAPER = [C.red, C.yellow, C.teal, C.pink, C.blue, C.green, C.white];
// Бумажный дождь: сыпется сверху по площади w × d
export function confetti(t, o = {}) {
    if (t < 0) return;
    const n = o.n || 70, w = o.w || 8, d = o.d || 6, h = o.h || 5, c = o.at || [0, 0, 0];
    for (let i = 0; i < n; i++) {
        const v = .9 + hash(i * 3.1) * .9, y = h - (t * v - hash(i * 7.7) * (o.spread ?? 2.5));
        if (y > h || y < .01) {
            if (y > h || !o.lie) continue;
        }
        const yy = Math.max(.01, y), f = yy > .01 ? t * (3 + hash(i) * 5) + i : i, x = c[0] + (hash(i * 1.7) - .5) * w + Math.sin(t * 2 + i) * .15 * (yy > .01), z = c[2] + (hash(i * 5.3) - .5) * d;
        put("slab", box(x, c[1] + yy, z, .075, .115, .006, yy > .01 ? f : Math.PI / 2, i, f * .7), PAPER[i % 7], MAT.gloss);
    }
}
// Хлопушка: бумажки вылетают из точки
export function pop(t, p, o = {}) {
    if (t < 0 || t > 4) return;
    for (let i = 0; i < (o.n || 40); i++) {
        const a = hash(i * 2.3 + (o.seed || 0)) * TAU, e = .5 + hash(i * 4.9) * .9, v = (o.v || 5) * (.4 + hash(i * 6.1)), dir = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
        const q = toss(p, dir.map(x => x * v), t, { g: 4, drag: 2.2, e: 0, floor: o.floor ?? .01 }), f = q[1] > (o.floor ?? .01) + .001 ? t * (5 + hash(i) * 8) : 0;
        put("slab", box(...q, .07, .11, .006, f + (f ? 0 : Math.PI / 2), i, f), PAPER[i % 7], MAT.gloss);
    }
}
// Салют: шар из искр
export function firework(t, p, R, col, seed = 1) {
    if (t < 0 || t > 1.7) return;
    puff(p, R * 1.6, col.map(c => c * .5), .7 * Math.exp(-t * 7), PUFF.glow);
    for (let i = 0; i < 46; i++) {
        const y = 1 - 2 * (i + .5) / 46, a = i * 2.39996 + seed, r = Math.sqrt(1 - y * y), d = R * (1 - Math.exp(-3.2 * t)) * (.92 + hash(i + seed) * .16);
        for (let k = 0; k < 3; k++) {
            const q = Math.max(0, t - k * .05), dd = R * (1 - Math.exp(-3.2 * q)) * (.92 + hash(i + seed) * .16);
            puff([p[0] + Math.cos(a) * r * dd, p[1] + y * dd - q * q * R * .22, p[2] + Math.sin(a) * r * dd], R * (.055 - k * .012), col.map(c => c * (3.4 - k)), Math.max(0, 1 - t / 1.6) ** 1.4 * (t > .9 ? .5 + .5 * Math.sin(t * 40 + i * 3) : 1), PUFF.glow, 0, 0, .5);
        }
    }
}
export function rain(t, c, o = {}) {
    for (let i = 0; i < (o.n || 90); i++) {
        const v = 9 + hash(i) * 3, h = o.h || 6, y = h - (t * v + hash(i * 3.3) * h) % h, x = c[0] + (hash(i * 5.1 + Math.floor((t * v + hash(i * 3.3) * h) / h)) - .5) * (o.w || 9), z = c[2] + (hash(i * 7.9) - .5) * (o.d || 7);
        puff([x, c[1] + y, z], .16, [.55, .65, .85], .34, PUFF.spark, o.slant || 0, 0, .05);
    }
}

/* ---- Вывески: общий лист 1024 × 1024 рисуется перед каждым мультиком ---- */
export const SHEET = 1024;
export const sheet = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: SHEET, height: SHEET });
export const live = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: 192, height: 96 });
export const uv = (x, y, w, h) => [x / SHEET, y / SHEET, w / SHEET, h / SHEET];
export const FONT = '"Rubik", system-ui, sans-serif';
export function text(g, s, x, y, size, col, o = {}) {
    g.font = `${o.weight || 900} ${size}px ${o.font || FONT}`;
    g.textAlign = o.align || "center";
    g.textBaseline = "middle";
    const w = g.measureText(s).width, k = o.fit && w > o.fit ? o.fit / w : 1;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    if (o.line) {
        g.lineJoin = "round";
        g.lineWidth = o.width || size * .16;
        g.strokeStyle = o.line;
        g.strokeText(s, 0, 0);
    }
    g.fillStyle = col;
    g.fillText(s, 0, 0);
    g.restore();
}
// Картинка с листа: glow > 0 — светится
export const sign = (m, r, glow = 0, name = "card") => put(name, m, [glow > 0 ? 1 + glow : 1, 1, 1], MAT.sign, uv(...r));

/* ---- Свет ---- */
export const DAY = { sun: [-.45, .75, .55], sunC: [2.5, 2.25, 1.9], up: [.38, .46, .60], dn: [.20, .17, .13], rimA: [.20, .16, .10], rimB: [.10, .16, .24], fog: [.62, .72, .80, .008], sky: { top: lin(0x2f77c8), mid: lin(0x7db6ea), low: lin(0xd8ecf5), land: lin(0x9aa58a), sun: [1, .92, .75], clouds: .8 }, expo: .82 };
export const DUSK = { sun: [-.6, .28, -.6], sunC: [2.6, 1.35, .75], up: [.32, .26, .50], dn: [.18, .10, .14], rimA: [.8, .30, .14], rimB: [.12, .24, .60], fog: [.55, .26, .25, .010], sky: { top: lin(0x23285e), mid: lin(0x9a4d7e), low: lin(0xff9a55), land: lin(0x3a2333), sun: [1.6, .8, .35], clouds: .7, disk: .06, stars: .15 }, expo: .86 };
export const NIGHT = { sun: [-.4, .7, .45], sunC: [.75, .90, 1.35], up: [.10, .14, .28], dn: [.05, .05, .09], rimA: [.6, .10, .5], rimB: [.05, .35, .7], fog: [.02, .03, .07, .014], sky: { top: lin(0x050817), mid: lin(0x101a3c), low: lin(0x26305c), land: lin(0x0a0d18), sun: [.5, .6, .9], stars: 1 }, expo: 1.05 };
export const HALL = { sun: [-.35, .9, .5], sunC: [2.0, 1.75, 1.55], up: [.26, .22, .38], dn: [.16, .08, .16], rimA: [1.1, .10, .80], rimB: [.05, .60, 1.1], fog: [.05, .02, .09, .012], sky: { top: [.01, .01, .02], mid: [.02, .01, .03], low: [.03, .02, .05], land: [.01, .01, .02] }, expo: 1.0 };

export { own, plain, TAU, clamp, lerp, smooth, seg, ease, outC, inQ, back, hash, V, M, MAT, C, add3, lin, mul3, put, floor, light, puff, PUFF, beam, tileMoves, tile };
