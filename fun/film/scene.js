/* Что стоит в кадре. Списки собираются заново для каждого кадра */
import { M, V, TAU, hash } from "./math.js";

export const SIZE = 20; // чисел на один экземпляр: матрица 3×4, цвет, материал, четыре параметра
export const crowd = new Map(), floors = new Map(), skins = [], puffs = [], panes = [], beams = [], lights = [];
/* Мультик заранее отрендерен в видео, а слово у каждого игрока своё. Всё, что зависит от слова, соперника или числа попыток,
   помечается own и рисуется в игре поверх видео. Буквы («@Х») и плитки помечены сами; plain снимает пометку с постоянных букв */
export const marks = new Map();
let mine = 0;
const within = (v, fn) => {
    const was = mine;
    mine = v;
    try {
        return fn();
    } finally {
        mine = was;
    }
};
export const own = fn => within(1, fn);
export const plain = fn => within(-1, fn);
const mark = name => mine > 0 || (!mine && name[0] === "@") ? 1 : 0;
const ONE = [1, 1, 1], NO = [0, 0, 0, 0];

export function wipe() {
    crowd.forEach(a => a.length = 0);
    floors.forEach(a => a.length = 0);
    marks.forEach(a => a.length = 0);
    skins.length = puffs.length = panes.length = beams.length = lights.length = 0;
}
// Примерка: рисует, узнаёт места частей и убирает нарисованное
export function probe(fn) {
    const all = () => [...crowd.values(), ...floors.values(), ...marks.values(), skins, puffs, panes, beams, lights], was = new Map(all().map(a => [a, a.length])), r = fn();
    all().forEach(a => a.length = was.get(a) || 0);
    return r;
}
const pack = (a, m, c, mat, x) => {
    a.push(m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], c[0], c[1], c[2], mat, x[0], x[1] || 0, x[2] || 0, x[3] || 0);
    return a;
};
const into = (map, tag) => (name, m, c = ONE, mat = -1, x = NO) => {
    let a = map.get(name);
    if (!a) map.set(name, a = []);
    pack(a, m, c, mat, x);
    let q = marks.get(tag + name);
    if (!q) marks.set(tag + name, q = []);
    q.push(mark(name));
};
export const put = into(crowd, "");
// Пол, в котором отражается всё остальное
export const floor = into(floors, "_");
export const skin = (name, m, bones, c = ONE, mat = -1, x = NO) => skins.push({ name, own: mark(name), bones, data: pack([], m, c, mat, x) });
export const pane = (name, m, c = ONE, x = NO, mat = -1) => panes.push({ name, own: mark(name), data: pack([], m, c, mat, x) });
export const light = (p, c, r) => lights.length < 6 && lights.push([...p, ...c, r]);

/* Частица: место, размер, цвет, непрозрачность, вид, поворот, зерно, жар или вытянутость */
export const PUFF = { smoke: 0, glow: 1, spark: 2, drop: 3, bubble: 4, ring: 5 };
export const puff = (p, size, c, a, kind = 0, rot = 0, seed = 0, heat = 0) => {
    if (a > .003 && size > 0) {
        const q = [p[0], p[1], p[2], size, c[0], c[1], c[2], a, kind, rot, seed, heat];
        q.own = mark("");
        puffs.push(q);
    }
};
// Луч прожектора от точки к точке
export function beam(a, b, r0, r1, c, fall = 1.2) {
    const y = V.sub(b, a), l = Math.hypot(...y), n = V.norm(y), x = V.norm(V.cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), z = V.cross(x, n);
    beams.push({ own: mark(""), name: r0 / r1 > .5 ? "beamTube" : "beamCone", data: pack([], new Float32Array([x[0] * r1, x[1] * r1, x[2] * r1, 0, n[0] * l, n[1] * l, n[2] * l, 0, z[0] * r1, z[1] * r1, z[2] * r1, 0, ...a, 1]), c, 0, [fall, 0, 0, 0]) });
}

/* ---- Взрывы, дым и искры: всё зависит только от времени ---- */
export function blast(t, p, R, o = {}) {
    if (t < 0 || t > 2.6) return;
    const s = o.seed || 1, n = o.n || 26, k = o.speed || 1, T = t * k;
    puff(p, R * 3.2, [1, .66, .32], .9 * Math.exp(-T * 9), PUFF.glow);
    for (let i = 0; i < n; i++) {
        const a = hash(s + i * 3.1) * TAU, e = Math.acos(1 - 2 * hash(s + i * 5.7)), v = .35 + .75 * hash(s + i * 7.3), d = R * v * (1 - Math.exp(-T * 5.5)) * 1.15;
        const dir = [Math.sin(e) * Math.cos(a), Math.abs(Math.cos(e)) * (o.up ?? .8) + (o.up ? 0 : .1), Math.sin(e) * Math.sin(a)], life = .9 + hash(s + i) * 1.3;
        const q = T / life;
        if (q >= 1) continue;
        const heat = Math.max(0, 1.04 + (hash(i * 4.4 + s) - .5) * .3 - T * (1.7 + hash(i + s) * 1.5)), g = .30 + .25 * hash(s + i * 9);
        puff([p[0] + dir[0] * d, p[1] + dir[1] * d + T * R * .28 * v, p[2] + dir[2] * d], R * g * (.55 + 1.1 * Math.sqrt(q)), o.smoke || [.16, .14, .14], Math.min(1, T * 24) * (1 - q) ** 1.1, PUFF.smoke, a + T * (hash(i) - .5) * 2, hash(s + i * 13) * 10, heat);
    }
    sparks(T, p, R * 2.2, { seed: s + 50, n: o.sparks ?? 26 });
    if (o.ring !== 0 && T < .6) puff(p, R * 3.2 * (1 - Math.exp(-T * 6)), [1, .8, .6], .35 * (1 - T / .6) ** 2, PUFF.ring);
}
export function sparks(t, p, R, o = {}) {
    const s = o.seed || 1, c = o.c || [6, 2.6, .7], g = o.g ?? 6;
    for (let i = 0; i < (o.n || 20); i++) {
        const life = (o.life || .8) * (.5 + hash(s + i * 2.3) * .9), q = t / life;
        if (q <= 0 || q >= 1) continue;
        const a = hash(s + i * 3.7) * TAU, e = o.dir ? (hash(s + i * 4.1) - .5) * (o.spread || 1) : (hash(s + i * 4.1) - .25) * 2, v = R * (.4 + hash(s + i * 6.1));
        let d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
        if (o.dir) d = V.norm([o.dir[0] + (hash(s + i * 3.7) - .5) * (o.spread || 1), o.dir[1] + e, o.dir[2] + (hash(s + i * 8.3) - .5) * (o.spread || 1)]);
        const k = (1 - Math.exp(-2.4 * t)) / 2.4 * 2.2;
        puff([p[0] + d[0] * v * k, p[1] + d[1] * v * k - g * t * t * .5, p[2] + d[2] * v * k], (o.size || .10) * (1 - q * .6), c, (1 - q) * 1.2, PUFF.glow, 0, 0, .6);
    }
}
// Столб дыма или огня: частицы идут одна за другой
export function plume(t, p, o = {}) {
    const n = o.n || 14, life = o.life || 1.6, v = o.v || [0, 1.6, 0], s = o.seed || 3;
    for (let i = 0; i < n; i++) {
        const born = Math.floor((t / life - i / n)) , q = t / life - i / n - born;
        if (t - q * life < (o.from ?? -9) || t - q * life > (o.to ?? 1e9)) continue;
        const h = hash(i * 3.3 + born * 7.7 + s), h2 = hash(i * 5.1 + born * 3.9 + s), w = (o.spread || .25) * (.3 + q);
        const at = o.at ? o.at(t - q * life) : p;
        puff([at[0] + v[0] * q * life + (h - .5) * w, at[1] + v[1] * q * life + (h2 - .5) * w * .4, at[2] + v[2] * q * life + (hash(h * 99) - .5) * w], (o.size || .3) * (.45 + (o.grow ?? 1.4) * q), o.c || [.5, .5, .52], (o.a || .7) * Math.min(1, q * 7) * (1 - q) ** 1.2, PUFF.smoke, h * TAU + q * (h2 - .5) * 3, h * 10, Math.max(0, (o.heat || 0) * (1 - q * (o.cool || 1.8))));
    }
}
