/* Лепка: формы задаются полями расстояний, поверхность вынимается методом surface nets */
import { TAU, clamp, lerp, smooth, V, M, add3 } from "./math.js";

export const STRIDE = 13; // место 3, нормаль 3, цвет 3, затенение 1, развёртка 2, материал 1

export class Mesh {
    constructor(mat = 0) {
        this.v = [];
        this.i = [];
        this.mat = mat;
    }
    get count() {
        return this.v.length / STRIDE;
    }
    as(mat) {
        this.mat = mat;
        return this;
    }
    vert(p, n, c, uv) {
        this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], c[3] ?? 1, uv ? uv[0] : 0, uv ? uv[1] : 0, this.mat);
        return this.count - 1;
    }
    quad(a, b, c, d, col = [1, 1, 1], uv = [[0, 1], [1, 1], [1, 0], [0, 0]]) {
        const n = V.norm(V.cross(V.sub(c, a), V.sub(d, b)));
        const k = [a, b, c, d].map((p, i) => this.vert(p, n, col, uv[i]));
        this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
        return this;
    }
    // Скруглённый ящик
    box(x, y, z, w, h, d, col = [1, 1, 1], r = Math.min(w, h, d) * .12, steps = 2) {
        const H = [w / 2, h / 2, d / 2], n = steps * 2 + 1;
        const grid = s => {
            const o = [];
            for (let i = 0; i <= steps; i++) o.push(-s + r * i / steps);
            for (let i = steps; i >= 0; i--) o.push(s - r * i / steps);
            return o;
        };
        for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
            const u = (ax + 1) % 3, v = (ax + 2) % 3, gu = grid(H[u]), gv = grid(H[v]), base = this.count;
            for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
                const p = [0, 0, 0];
                p[ax] = sg * H[ax];
                p[u] = gu[i];
                p[v] = gv[j];
                const c = p.map((q, k) => clamp(q, -H[k] + r, H[k] - r)), nn = V.norm(V.sub(p, c)), q = add3(c, nn, r);
                const uv = ax === 2 ? [q[0] / w * sg + .5, .5 - q[1] / h] : ax === 0 ? [.5 - q[2] / d * sg, .5 - q[1] / h] : [q[0] / w + .5, q[2] / d + .5];
                this.vert([q[0] + x, q[1] + y, q[2] + z], nn, col, uv);
            }
            for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
                const a = base + j * (n + 1) + i, f = [a, a + 1, a + n + 2, a, a + n + 2, a + n + 1];
                this.i.push(...(sg > 0 ? f : f.reverse()));
            }
        }
        return this;
    }
    // Поверхность p(u, v); inside — точка внутри, чтобы нормали смотрели наружу
    grid(nu, nv, fn, col, inside) {
        const base = this.count, e = 1e-3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
            const u = i / nu, v = j / nv, p = fn(u, v), o = V.sub(p, inside(u, v));
            let n = V.cross(V.sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), V.sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))));
            if (Math.hypot(...n) < 1e-12) n = o;
            n = V.norm(n);
            if (V.dot(o, n) < 0) n = n.map(x => -x);
            this.vert(p, n, col, [u, v]);
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
            const a = base + j * (nu + 1) + i;
            this.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
        }
        return this;
    }
    ball(c, r, col = [1, 1, 1], nu = 24, nv = 16) {
        const R = Array.isArray(r) ? r : [r, r, r];
        return this.grid(nu, nv, (u, v) => {
            const a = u * TAU, b = (v - .5) * Math.PI;
            return [c[0] + Math.sin(a) * Math.cos(b) * R[0], c[1] + Math.sin(b) * R[1], c[2] + Math.cos(a) * Math.cos(b) * R[2]];
        }, col, () => c);
    }
    tube(pts, r, col = [1, 1, 1], nv = 8, closed = false) {
        const n = pts.length - (closed ? 0 : 1), R = typeof r === "function" ? r : () => r;
        const at = u => {
            const k = u * n, i = Math.min(Math.floor(k), n - 1);
            return V.mix(pts[i], pts[(i + 1) % pts.length], k - i);
        };
        return this.grid(n * 2, nv, (u, v) => {
            const c = at(u), t = V.norm(V.sub(at(Math.min(1, u + .02)), at(Math.max(0, u - .02))));
            const s = V.norm(V.cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), b = V.cross(t, s), a = v * TAU;
            return [0, 1, 2].map(i => c[i] + (s[i] * Math.cos(a) + b[i] * Math.sin(a)) * R(u));
        }, col, at);
    }
    // Тело вращения вокруг y по профилю [[радиус, высота], …]
    lathe(prof, col = [1, 1, 1], nu = 28, at = [0, 0, 0]) {
        const n = prof.length - 1;
        const f = v => {
            const k = Math.min(v * n, n - 1e-6), i = Math.floor(k), a = prof[i], b = prof[i + 1], q = k - i;
            const dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1;
            return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), dy / L * .01, dr / L * .01];
        };
        return this.grid(nu, n * 3, (u, v) => {
            const [r, y] = f(v), a = u * TAU;
            return [at[0] + Math.sin(a) * r, at[1] + y, at[2] + Math.cos(a) * r];
        }, col, (u, v) => {
            const [r, y, dr, dy] = f(v), a = u * TAU;
            return [at[0] + Math.sin(a) * (r - dr), at[1] + y + dy, at[2] + Math.cos(a) * (r - dr)];
        });
    }
    add(o, m) {
        const base = this.count, len = [0, 4, 8].map(k => m[k] ** 2 + m[k + 1] ** 2 + m[k + 2] ** 2);
        for (let k = 0; k < o.v.length; k += STRIDE) {
            const p = o.v.slice(k, k + STRIDE);
            this.v.push(...M.at(m, p), ...V.norm([0, 1, 2].map(i => m[i] * p[3] / len[0] + m[4 + i] * p[4] / len[1] + m[8 + i] * p[5] / len[2])), ...p.slice(6));
        }
        o.i.forEach(i => this.i.push(i + base));
        return this;
    }
}

// Упрощённая копия: вершины одной ячейки сливаются. Нужна далёким предметам и толпе
export function coarse(m, cells) {
    const v = m.v, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], n = v.length / STRIDE;
    for (let k = 0; k < v.length; k += STRIDE) for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], v[k + a]);
        hi[a] = Math.max(hi[a], v[k + a]);
    }
    const size = Math.max(...V.sub(hi, lo)), h = size / cells, W = cells + 2, map = new Map(), to = new Uint32Array(n), out = new Mesh(), cnt = [];
    const side = x => x > .4 ? 1 : x < -.4 ? 2 : 0;
    for (let j = 0; j < n; j++) {
        const k = j * STRIDE, cell = a => Math.floor((v[k + a] - lo[a]) / h);
        const key = ((cell(0) * W + cell(1)) * W + cell(2)) * 27 + side(v[k + 3]) + 3 * side(v[k + 4]) + 9 * side(v[k + 5]) + v[k + 12] * 1e9;
        let id = map.get(key);
        if (id === undefined) {
            map.set(key, id = cnt.length);
            cnt.push(0);
            for (let a = 0; a < STRIDE; a++) out.v.push(0);
        }
        for (let a = 0; a < STRIDE; a++) out.v[id * STRIDE + a] += v[k + a];
        cnt[id]++;
        to[j] = id;
    }
    cnt.forEach((c, id) => {
        const k = id * STRIDE;
        for (let a = 0; a < STRIDE; a++) out.v[k + a] /= c;
        const L = Math.hypot(out.v[k + 3], out.v[k + 4], out.v[k + 5]) || 1;
        for (let a = 3; a < 6; a++) out.v[k + a] /= L;
    });
    for (let i = 0; i < m.i.length; i += 3) {
        const a = to[m.i[i]], b = to[m.i[i + 1]], c = to[m.i[i + 2]];
        if (a !== b && b !== c && a !== c) out.i.push(a, b, c);
    }
    out.size = size;
    return out;
}

/* ---- Поля расстояний. Форма: { f, k: мягкость слияния, col, sub: вычесть, paint: только цвет, mir: зеркально по x } ---- */
const local = (c, r, m) => (x, y, z, out) => {
    x -= c[0];
    y -= c[1];
    z -= c[2];
    out[0] = m[0] * x + m[1] * y + m[2] * z;
    out[1] = m[4] * x + m[5] * y + m[6] * z;
    out[2] = m[8] * x + m[9] * y + m[10] * z;
};
export const sdf = {
    egg(c, r, rx = 0, ry = 0, rz = 0) {
        const to = local(c, r, M.trs(0, 0, 0, rx, ry, rz)), q = [0, 0, 0];
        return (x, y, z) => {
            to(x, y, z, q);
            const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2);
            return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
        };
    },
    cap(a, b, r1, r2 = r1) {
        const ba = V.sub(b, a), l = V.dot(ba, ba);
        return (x, y, z) => {
            const px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * ba[0] + py * ba[1] + pz * ba[2]) / l);
            return Math.hypot(px - ba[0] * h, py - ba[1] * h, pz - ba[2] * h) - lerp(r1, r2, h);
        };
    },
    box(c, h, r, rx = 0, ry = 0, rz = 0) {
        const to = local(c, h, M.trs(0, 0, 0, rx, ry, rz)), q = [0, 0, 0];
        return (x, y, z) => {
            to(x, y, z, q);
            const a = Math.abs(q[0]) - h[0] + r, b = Math.abs(q[1]) - h[1] + r, d = Math.abs(q[2]) - h[2] + r;
            return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r;
        };
    },
    // Цилиндр вдоль y
    can: (c, r, h, round = .02) => (x, y, z) => {
        const a = Math.hypot(x - c[0], z - c[2]) - r + round, b = Math.abs(y - c[1]) - h + round;
        return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round;
    },
    ring: (c, R, r) => (x, y, z) => Math.hypot(Math.hypot(x - c[0], z - c[2]) - R, y - c[1]) - r
};

function field(parts) {
    const list = [];
    parts.forEach(p => {
        list.push(p);
        if (p.mir) list.push({ ...p, f: (x, y, z) => p.f(-x, y, z) });
    });
    const c = [1, 1, 1], tint = (col, k) => {
        for (let i = 0; i < 3; i++) c[i] = lerp(c[i], col[i], k);
    };
    return (x, y, z, color) => {
        let d = 1e9;
        for (const p of list) {
            const e = p.f(x, y, z), k = p.k || .02;
            if (p.paint) {
                if (color) tint(p.col, clamp(.5 - e / k * .5));
            } else if (p.sub) {
                const h = clamp(.5 - .5 * (d + e) / k);
                d = lerp(d, -e, h) + k * h * (1 - h);
                if (color && p.col) tint(p.col, smooth(h));
            } else if (d > 1e8) {
                d = e;
                if (color) tint(p.col || [1, 1, 1], 1);
            } else {
                const h = clamp(.5 + .5 * (d - e) / k);
                d = lerp(d, e, h) - k * h * (1 - h);
                if (color) tint(p.col || [1, 1, 1], h);
            }
        }
        return color ? [d, c[0], c[1], c[2]] : d;
    };
}

// lo, hi — границы; n — ячеек по самой длинной стороне; fold — радиус запечённого затенения в складках
export function sculpt(parts, lo, hi, n, mat = 0, fold = .06) {
    const f = typeof parts === "function" ? parts : field(parts), size = V.sub(hi, lo), h = Math.max(...size) / n;
    const [nx, ny, nz] = size.map(s => Math.ceil(s / h) + 2), val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
    const at = (i, j, k) => i + nx * (j + ny * k), m = new Mesh(mat);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = f(lo[0] + (i - .5) * h, lo[1] + (j - .5) * h, lo[2] + (k - .5) * h);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k), v = (a, b, d) => val[o + a + nx * (b + ny * d)], s0 = val[o] < 0;
        let c = 0, x = 0, y = 0, z = 0, same = true;
        for (let q = 1; q < 8 && same; q++) same = v(q & 1, (q >> 1) & 1, q >> 2) < 0 === s0;
        if (same) continue;
        for (let e = 0; e < 12; e++) {
            const ax = e >> 2, u = e & 1, w = (e >> 1) & 1, a = ax === 0 ? [0, u, w] : ax === 1 ? [u, 0, w] : [u, w, 0], b = a.slice();
            b[ax] = 1;
            const p = v(...a), q = v(...b);
            if (p < 0 !== q < 0) {
                const t = p / (p - q);
                x += a[0] + (b[0] - a[0]) * t;
                y += a[1] + (b[1] - a[1]) * t;
                z += a[2] + (b[2] - a[2]) * t;
                c++;
            }
        }
        const p = [lo[0] + (i - .5 + x / c) * h, lo[1] + (j - .5 + y / c) * h, lo[2] + (k - .5 + z / c) * h], e = h * .5;
        const nn = V.norm([
            f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)
        ]);
        const q = f(p[0], p[1], p[2], true), col = Array.isArray(q) ? q.slice(1) : [1, 1, 1];
        let ao = 1;
        for (const s of [1, 2]) {
            const r = fold * s;
            ao -= clamp((r - f(...add3(p, nn, r))) / r) * (s === 1 ? .55 : .35);
        }
        id[o] = m.vert(p, nn, [...col, clamp(ao, .12, 1)], [p[0], p[1]]);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const o = at(i, j, k), a = val[o] < 0;
        for (let ax = 0; ax < 3; ax++) {
            const d = [1, nx, nx * ny][ax], u = [nx, nx * ny, 1][ax], w = [nx * ny, 1, nx][ax];
            if (a === val[o + d] < 0) continue;
            const q = [id[o - u - w], id[o - w], id[o], id[o - u]];
            if (q.some(t => t < 0)) continue;
            m.i.push(...(a ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
        }
    }
    return m;
}

/* ---- Надувные буквы: картинка буквы → точное расстояние до края → объём ---- */
function distances(grid, n) {
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const pass = (get, put) => {
        for (let q = 0; q < n; q++) f[q] = get(q);
        let k = 0;
        v[0] = 0;
        z[0] = -1e20;
        z[1] = 1e20;
        for (let q = 1; q < n; q++) {
            let s;
            do {
                const r = v[k];
                s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
            } while (s <= z[k] && --k > -1);
            v[++k] = q;
            z[k] = s;
            z[k + 1] = 1e20;
        }
        k = 0;
        for (let q = 0; q < n; q++) {
            while (z[k + 1] < q) k++;
            d[q] = (q - v[k]) ** 2 + f[v[k]];
        }
        for (let q = 0; q < n; q++) put(q, d[q]);
    };
    for (let x = 0; x < n; x++) pass(q => grid[q * n + x], (q, val) => grid[q * n + x] = val);
    for (let y = 0; y < n; y++) pass(q => grid[y * n + q], (q, val) => grid[y * n + q] = val);
}
export const GLYPH = { size: 128, em: 96 };
// px — непрозрачность пикселей буквы. Высота прописной буквы становится равной 1
export function puffy(px, cap, mat) {
    const S = GLYPH.size, inn = new Float64Array(S * S), out = new Float64Array(S * S), F = new Float32Array(S * S);
    for (let k = 0; k < S * S; k++) {
        const a = px[k] > 127;
        inn[k] = a ? 1e9 : 0;
        out[k] = a ? 0 : 1e9;
    }
    distances(inn, S);
    distances(out, S);
    for (let k = 0; k < S * S; k++) F[k] = (Math.sqrt(out[k]) - Math.sqrt(inn[k]) + (px[k] > 127 ? .5 : -.5)) / cap;
    for (let r = 0; r < 2; r++) {
        const s = F.slice();
        for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
            const o = y * S + x;
            F[o] = (s[o] * 4 + (s[o - 1] + s[o + 1] + s[o - S] + s[o + S]) * 2 + s[o - S - 1] + s[o - S + 1] + s[o + S - 1] + s[o + S + 1]) / 16;
        }
    }
    const flat = (x, y) => {
        const u = clamp(x * cap + S / 2 - .5, 0, S - 1.01), v = clamp(S / 2 - .5 - y * cap, 0, S - 1.01), i = Math.floor(u), j = Math.floor(v), o = j * S + i;
        return lerp(lerp(F[o], F[o + 1], u - i), lerp(F[o + S], F[o + S + 1], u - i), v - j);
    };
    const R = .12, H = .20, L = S / 2 / cap;
    return sculpt((x, y, z) => {
        const d = flat(x, y), i = clamp(-d / R), h = H * (.45 + .55 * Math.sqrt(1 - (1 - i) ** 2));
        return d > 0 ? Math.hypot(d, Math.max(0, Math.abs(z) - H * .45)) : (Math.abs(z) - h) * .8;
    }, [-L, -L, -.26], [L, L, .26], 76, mat, .05);
}
