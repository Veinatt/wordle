/* Живость: поверх готовых поз — замах, перелёт, сжатие и всё, что догоняет тело с опозданием.
   Мультики остаются функциями от времени, а здесь хранится прошлое каждого героя */
import { M, clamp } from "./math.js";

const past = new Map(), STEP = 1 / 120, JUMP = 1.1; // дальше метра за кадр — это склейка, а не движение
let count = {}, now = 0, dt = 0, fresh = true;

// Зовётся перед каждым кадром. cuts — склейки мультика: через них движение не переносится
export function begin(t, cuts = []) {
    const d = t - now;
    fresh = d <= 0 || d > .2 || cuts.some(c => c > now && c <= t);
    if (fresh) past.clear();
    dt = fresh ? 0 : d;
    now = t;
    count = {};
}

/* Пружина второго порядка: f — частота, z — затухание (меньше 1 — с перелётом), r < 0 — сначала замах в обратную сторону */
class Spring {
    constructor(x) {
        this.x = this.y = x;
        this.v = 0;
    }
    to(x, f, z, r = 0, push = 0) {
        if (!dt) return this.y;
        const w = Math.PI * 2 * f, n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n, vx = (x - this.x) / dt;
        for (let i = 1; i <= n; i++) {
            const goal = this.x + (x - this.x) * i / n;
            this.v += h * (w * w * (goal - this.y) + 2 * z * w * (r * vx - this.v) + push);
            this.y += h * this.v;
        }
        this.x = x;
        return this.y;
    }
}

function actor(kind, root, hip) {
    const key = kind + (count[kind] = (count[kind] || 0) + 1), at = M.at(root, hip);
    let a = past.get(key);
    if (!a || Math.hypot(at[0] - a.at[0], at[1] - a.at[1], at[2] - a.at[2]) > JUMP) past.set(key, a = { at, v: [0, 0, 0], g: [0, 0, 0], s: {} });
    if (dt) {
        const v = at.map((q, i) => (q - a.at[i]) / dt);
        // Ускорение в осях самого героя
        const g = v.map((q, i) => clamp((q - a.v[i]) / dt, -60, 60)), k = [0, 4, 8].map(c => Math.hypot(root[c], root[c + 1], root[c + 2]) || 1);
        a.g = a.started ? [0, 1, 2].map(c => (root[c * 4] * g[0] + root[c * 4 + 1] * g[1] + root[c * 4 + 2] * g[2]) / k[c]) : [0, 0, 0];
        a.v = v;
        a.started = true;
    }
    a.at = at;
    a.ease = (name, x, f, z, r, push) => (a.s[name] || (a.s[name] = new Spring(x))).to(x, f, z, r, push);
    return a;
}

/* Каналы позы: частота, затухание, замах и насколько их сносит ускорением [вбок, вверх, вперёд] */
const BODY = {
    lean: [4.2, .62, -.25], side: [3.8, .55, -.15], twist: [4.4, .6, -.25], bend: [4, .5, 0]
};
const each = (a, name, v, n, f, z, r, push = []) => Array.from({ length: n }, (_, i) => a.ease(name + i, (v && v[i]) || 0, f, z, r, push[i] || 0));

function stretch(a, p, most, f = 5.5) {
    // Летит — вытянут, приземлился — сплющен; объём сохраняется
    return clamp(a.ease("squash", 0, f, .34, 0, clamp(a.g[1], -40, 40) * -2.6), -most, most * .8);
}
const scaled = (root, s) => M.mul(root, M.box(0, 0, 0, 1 - s * .5, 1 + s, 1 - s * .5));

export function liveRex(root, p, o) {
    if (o.still) return [root, p];
    const a = actor("rex", root, [p.x || 0, 1 + (p.y || 0), p.z || 0]), g = a.g, q = { ...p };
    for (const k in BODY) if (p[k] !== undefined || a.s[k]) q[k] = a.ease(k, p[k] || 0, ...BODY[k]);
    const s = stretch(a, p, .11);
    // Голова тяжёлая: отстаёт от тела и проскакивает
    q.neck = each(a, "neck", p.neck, 2, 3.6, .46, -.2, [g[0] * -.9, g[1] * -1.1 + g[2] * .7]);
    q.head = each(a, "head", p.head, 3, 4.6, .42, -.15, [g[0] * -.5, g[1] * -1.6 + g[2] * .6, g[0] * -1.2]);
    q.jaw = clamp(a.ease("jaw", p.jaw || 0, 7, .5, 0, g[1] * -5));
    q.look = each(a, "look", p.look, 2, 10, .8, 0);
    if (!p.wl) q.hl = each(a, "hl", p.hl || [.02, -.20, .20], 3, 6, .42, -.2, g.map(x => x * -1.1));
    if (!p.wr) q.hr = each(a, "hr", p.hr || [.02, -.20, .20], 3, 6, .42, -.2, g.map(x => x * -1.1));
    // Хвост — цепочка: каждое звено догоняет предыдущее
    const tl = p.tail || [0, 0];
    let x = tl[0] - (q.twist || 0) * .8, y = tl[1];
    q.tail = tl;
    q.tailJ = [3, 2, 1, 0].map(i => {
        const f = 1.7 + i * .55;
        x = a.ease("tx" + i, x, f, .36, 0, g[0] * 1.6);
        y = a.ease("ty" + i, y, f + .3, .36, 0, g[1] * -1.3);
        return [clamp(x, -1.5, 1.5), clamp(y, -.8, 1.3)];
    }).reverse();
    return [scaled(root, s), q];
}

export function liveTile(root, p, o) {
    if (o.still) return [root, p];
    const k = o.k || .8, a = actor("tile", root, [p.x || 0, k + (p.y || 0), p.z || 0]), g = a.g, q = { ...p };
    for (const c of ["lean", "side", "twist"]) if (p[c] !== undefined || a.s[c]) q[c] = a.ease(c, p[c] || 0, 4.6, .45, -.25, c === "side" ? g[0] * -.8 : c === "lean" ? g[2] * .8 : 0);
    q.squash = clamp((p.squash || 0) - stretch(a, p, .30, 5), -.32, .42);
    q.look = each(a, "look", p.look, 2, 9, .75, 0);
    q.hl = each(a, "hl", p.hl || [.24, -.34, .10], 3, 5.5, .36, -.15, g.map(x => x * -1.8));
    q.hr = each(a, "hr", p.hr || [.24, -.34, .10], 3, 5.5, .36, -.15, g.map((x, i) => x * (i ? -1.8 : 1.8)));
    return [root, q];
}

export function liveMan(root, p, o) {
    if (o.still || o.bust) return [root, p];
    const a = actor("man", root, [p.x || 0, .5 + (p.y || 0), p.z || 0]), g = a.g, q = { ...p };
    for (const k in BODY) if (k !== "bend" && (p[k] !== undefined || a.s[k])) q[k] = a.ease(k, p[k] || 0, ...BODY[k]);
    q.head = each(a, "head", p.head, 3, 3.8, .38, -.2, [g[0] * -.8, g[1] * -1.8 + g[2] * .8, g[0] * -1.6]);
    q.hl = each(a, "hl", p.hl || [.10, -.36, .06], 3, 5, .4, -.2, g.map(x => x * -1.2));
    q.hr = each(a, "hr", p.hr || [.10, -.36, .06], 3, 5, .4, -.2, g.map((x, i) => x * (i ? -1.2 : 1.2)));
    q.look = each(a, "look", p.look, 2, 9, .8, 0);
    // Уши большие и мягкие
    q.flap = clamp(a.ease("flap", p.flap || 0, 3.4, .22, 0, g[1] * -7 + Math.abs(g[0]) * 3), -1.2, 1.4);
    return [scaled(root, stretch(a, p, .14)), q];
}
