/* Числа, векторы и матрицы. Подключается и на странице, и в фоновом потоке */
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = k => (k = clamp(k), k * k * (3 - 2 * k));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = (t, a, b) => smooth((t - a) / (b - a));
export const outC = k => 1 - (1 - clamp(k)) ** 3;
export const inQ = k => clamp(k) ** 2;
export const back = k => (k = clamp(k), 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
export const hash = n => {
    const s = Math.sin(n * 127.1 + 3.3) * 43758.5453;
    return s - Math.floor(s);
};
export const lin = hex => [16, 8, 0].map(s => (((hex >> s) & 255) / 255) ** 2.2);
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: a => {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
    },
    mix: (a, b, k) => a.map((v, i) => lerp(v, b[i], k))
};

export const M = {
    mul(a, b) {
        const o = new Float32Array(16);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
            o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
        return o;
    },
    perspective: (tan, aspect, n, f) =>
        new Float32Array([1 / (tan * aspect), 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]),
    ortho: (r, d) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / d, 0, 0, 0, 0, 1]),
    // Оси камеры с креном
    basis(eye, target, roll = 0) {
        const f = V.norm(V.sub(target, eye));
        const r0 = V.norm(V.cross(f, Math.abs(f[1]) > .999 ? [0, 0, -1] : [0, 1, 0])), u0 = V.cross(r0, f);
        const c = Math.cos(roll), s = Math.sin(roll);
        return { f, r: r0.map((v, i) => v * c + u0[i] * s), u: u0.map((v, i) => v * c - r0[i] * s) };
    },
    view: (e, { r, u, f }) =>
        new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -V.dot(r, e), -V.dot(u, e), V.dot(f, e), 1]),
    // сдвиг · Ry · Rx · Rz · масштаб
    trs(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
        const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
        return new Float32Array([
            (cy * cz + sy * sx * sz) * s, cx * sz * s, (-sy * cz + cy * sx * sz) * s, 0,
            (-cy * sz + sy * sx * cz) * s, cx * cz * s, (sy * sz + cy * sx * cz) * s, 0,
            sy * cx * s, -sx * s, cy * cx * s, 0,
            x, y, z, 1
        ]);
    },
    // то же, но масштаб по осям
    box(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
        const m = M.trs(x, y, z, rx, ry, rz);
        for (let i = 0; i < 3; i++) {
            m[i] *= w;
            m[4 + i] *= h;
            m[8 + i] *= d;
        }
        return m;
    },
    at: (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]),
    dir: (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2])
};
export const ID = M.trs(0, 0, 0);

// Материалы: номер понимает шейдер
export const MAT = {
    matte: 0, skin: 1, scales: 2, gloss: 3, metal: 4, glow: 5, eye: 6, lane: 7, cloth: 8, road: 9, grass: 10, sand: 11, wall: 12,
    carpet: 13, ceramic: 14, water: 15, city: 16, leather: 17, led: 18, jelly: 19, rock: 20, sign: 21, stripes: 22, crowd: 23, net: 24, wood: 25, planet: 26
};

export const C = {
    rex: lin(0x46a34f), rex2: lin(0x23703a), belly: lin(0xf0d98a), spike: lin(0xf79a1c), claw: lin(0xefe3c4), mouth: lin(0x5a0f1c), tongue: lin(0xe05a68),
    skin: lin(0xf2b184), skin2: lin(0xdc8663), nose: lin(0xe2382c), hair: lin(0xf0761a),
    cat: lin(0xe8742a), cat2: lin(0xa34516), crab: lin(0xe03a20), crab2: lin(0x8f1a10),
    // Цвета плиток — как на доске игры
    ok: lin(0x55a44f), near: lin(0xd9a92c), miss: lin(0x565b60),
    red: lin(0xd42a22), green: lin(0x3f9d3c), blue: lin(0x2b62c4), yellow: lin(0xf7b924), pink: lin(0xf0679a), teal: lin(0x23a39a), violet: lin(0x7a45c9),
    cream: lin(0xf1e6cc), white: [.76, .75, .72], black: [.012, .012, .015], ink: lin(0x23222c), wood: lin(0xa8703c), dark: lin(0x4c2f1e),
    steel: [.62, .64, .68], gold: [.96, .66, .22], gray: lin(0x7d8088)
};
