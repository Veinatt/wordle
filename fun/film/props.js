/* Реквизит и декорации */
import { TAU, lerp, clamp, hash, V, M, MAT, C, lin } from "./math.js";
import { Mesh, sculpt, sdf } from "./sculpt.js";
import { W, make } from "./cast.js";

const { egg, cap, box, can, ring } = sdf;
const { trs } = M;

export const PROPS = {
    beamCone: () => make(0, m => m.lathe([[.10, 0], [1, 1]], W, 40)),
    beamTube: () => make(0, m => m.lathe([[1, 0], [1, 1]], W, 40)),

    /* ---- Боулинг ---- */
    pin: () => make(MAT.gloss, m => {
        const w = [.92, .90, .84];
        m.lathe([[0, 0], [.072, 0], [.084, .02], [.122, .12], [.160, .27], [.157, .38], [.120, .52], [.080, .635]], w, 28);
        m.lathe([[.080, .635], [.073, .665]], C.red, 28);
        m.lathe([[.073, .665], [.069, .69]], w, 28);
        m.lathe([[.069, .69], [.070, .725]], C.red, 28);
        m.lathe([[.070, .725], [.080, .79], [.092, .87], [.086, .93], [.060, .98], [.030, .996], [0, 1]], w, 28);
    }),
    bowl: () => sculpt([
        { f: egg([0, 0, 0], [1, 1, 1]), col: W },
        { f: cap([-.20, .30, .7], [-.22, .34, 1.4], .12), k: .03, sub: true, col: [.05, .05, .05] },
        { f: cap([.20, .30, .7], [.22, .34, 1.4], .12), k: .03, sub: true, col: [.05, .05, .05] },
        { f: cap([0, -.14, .7], [0, -.16, 1.4], .14), k: .03, sub: true, col: [.05, .05, .05] }
    ], [-1.06, -1.06, -1.06], [1.06, 1.06, 1.06], 60, MAT.gloss, .10),
    // Жёлоб вдоль z длиной 1
    trough: () => make(MAT.metal, m => m.grid(14, 1, (u, v) => {
        const a = u * Math.PI;
        return [-Math.cos(a) * .5, -Math.sin(a) * .5, .5 - v];
    }, [.35, .36, .42], (u, v) => [-Math.cos(u * Math.PI), -Math.sin(u * Math.PI) * 1.2, .5 - v])),

    /* ---- Концерт ---- */
    // Гитара «летящая V», гриф вдоль +x, струны на +z
    guitar: () => {
        const red = lin(0xd3141c), m = sculpt([
            { f: cap([0, 0, 0], [-.66, .36, 0], .15, .115), col: red },
            { f: cap([0, 0, 0], [-.66, -.36, 0], .15, .115), k: .05, col: red },
            { f: box([.06, 0, 0], [.16, .10, .06], .03), k: .05, col: red },
            { f: box([0, 0, .30], [2, 2, .245], .01), k: .03, sub: true, col: red },
            { f: box([0, 0, -.30], [2, 2, .245], .01), k: .03, sub: true, col: red },
            { f: box([-.10, 0, .06], [.20, .085, .03], .02), k: .006, paint: true, col: [.9, .88, .8] }
        ], [-.86, -.56, -.10], [.30, .56, .10], 84, MAT.gloss, .03);
        m.as(MAT.wood).box(.66, 0, .045, .98, .080, .05, C.dark, .015);
        m.as(MAT.gloss).box(1.23, .0, .035, .24, .155, .045, C.black, .02);
        for (let i = 0; i < 12; i++) m.as(MAT.gloss).box(.26 + i * (.095 - i * .0022), 0, .073, .010, .078, .006, C.gray, .002, 1);
        for (const x of [-.02, -.18]) m.as(MAT.metal).box(x, 0, .066, .07, .13, .03, C.steel, .01);
        m.box(-.32, 0, .066, .05, .16, .04, C.gold, .01);
        for (let i = 0; i < 6; i++) {
            const y = (i - 2.5) * .0135;
            m.as(MAT.gloss).tube([[-.32, y * 1.3, .090], [1.14, y, .083]], .0026, C.gray, 5);
            m.box(1.15 + (i % 3) * .06, (i < 3 ? 1 : -1) * .095, .035, .03, .035, .02, C.gold, .008, 1);
        }
        return m;
    },
    drums: () => make(MAT.gloss, m => {
        const drum = (r, h, col) => make(MAT.gloss, q => {
            q.lathe([[r, 0], [r, h]], col, 32);
            q.lathe([[0, h], [r * .96, h + .004]], [.90, .88, .82], 32);
            q.lathe([[0, 0], [r * .96, -.004]], [.90, .88, .82], 32);
            for (const y of [0, h]) q.as(MAT.metal).tube(Array.from({ length: 28 }, (_, i) => [Math.sin(i / 28 * TAU) * r * 1.01, y, Math.cos(i / 28 * TAU) * r * 1.01]), .018, C.steel, 6, true);
        });
        const red = lin(0xb3121f);
        m.add(drum(.50, .46, red), trs(0, .50, -.10, Math.PI / 2));
        for (const s of [1, -1]) m.add(drum(.24, .24, red), trs(s * .30, 1.02, -.02, .35, 0, -s * .12));
        m.add(drum(.32, .40, red), trs(-.86, .30, -.40, .06));
        m.add(drum(.27, .16, C.steel), trs(.78, .62, -.44, .10));
        const cym = make(MAT.metal, q => q.lathe([[0, .05], [.06, .045], [.09, .02], [.38, 0], [.385, -.006], [.09, .012], [0, .03]], C.gold, 36));
        for (const [x, y, z, a] of [[-.95, 1.55, -.10, .25], [.98, 1.45, -.15, -.25], [1.15, 1.0, -.55, -.05]]) {
            m.add(cym, trs(x, y, z, .2, 0, a));
            m.as(MAT.metal).tube([[x, 0, z - .05], [x, y, z]], .014, C.steel, 6);
        }
    }),
    speaker: () => make(MAT.cloth, m => {
        m.box(0, .60, 0, 1, 1.2, .8, [.045, .045, .055], .03);
        const horn = (r, y) => {
            m.as(MAT.matte).add(make(MAT.matte, q => q.lathe([[r, .02], [r * .96, .05], [r * .85, .035], [r * .35, -.12], [r * .32, -.06], [0, -.03]], [.11, .11, .13], 30)), trs(0, y, .395, Math.PI / 2));
            m.as(MAT.metal).tube(Array.from({ length: 28 }, (_, i) => [Math.sin(i / 28 * TAU) * r, y + Math.cos(i / 28 * TAU) * r, .42]), .016, C.steel, 6, true);
        };
        horn(.36, .44);
        horn(.17, .98);
    }),
    mic: () => make(MAT.metal, m => {
        m.lathe([[0, 0], [.24, 0], [.22, .035], [.03, .05], [.02, .06]], [.1, .1, .11], 28);
        m.tube([[0, .05, 0], [0, 1.5, 0]], .017, C.steel, 8);
        m.tube([[0, 1.48, 0], [0, 1.60, .10]], .030, [.06, .06, .07], 10);
        m.ball([0, 1.635, .128], .058, C.steel, 18, 12);
    }),

    /* ---- Хранилище ---- */
    vault: () => make(MAT.metal, m => {      // дверь лицом к +z, радиус 1.5
        const ring = (p, c, a = Math.PI / 2, z = 0) => m.add(make(MAT.metal, q => q.lathe(p, c, 48)), trs(0, 0, z, a));
        ring([[0, 0], [1.38, 0], [1.50, .06], [1.50, .26], [1.42, .34], [1.20, .34], [1.16, .28], [.80, .28], [.76, .34], [.50, .34], [.46, .40], [0, .40]], [.50, .53, .60]);
        for (let i = 0; i < 16; i++) {
            const a = i / 16 * TAU;
            m.add(make(MAT.metal, q => q.lathe([[0, 0], [.055, 0], [.055, .05], [.04, .07], [0, .07]], C.gold, 14)), trs(Math.sin(a) * 1.31, Math.cos(a) * 1.31, .33, Math.PI / 2));
        }
        m.tube(Array.from({ length: 40 }, (_, i) => [Math.sin(i / 40 * TAU) * .62, Math.cos(i / 40 * TAU) * .62, .66]), .045, C.steel, 10, true);
        for (let i = 0; i < 5; i++) {
            const a = i / 5 * TAU;
            m.tube([[0, 0, .60], [Math.sin(a) * .84, Math.cos(a) * .84, .66]], .036, C.steel, 8);
            m.ball([Math.sin(a) * .86, Math.cos(a) * .86, .66], .065, C.gold, 16, 10);
        }
        m.tube([[0, 0, .3], [0, 0, .68]], .11, C.gold, 16);
    }),
    pedestal: () => make(MAT.ceramic, m => {
        m.as(MAT.gloss).lathe([[0, 0], [.52, 0], [.52, .10], [.44, .14], [.40, .22], [.33, .30], [.31, .80], [.36, .90], [.46, .96], [.50, 1.0], [.50, 1.08], [0, 1.08]], [.86, .84, .80], 40);
    }),
    sack: () => {
        const c = lin(0xb98f52);
        return sculpt([
            { f: egg([0, .36, 0], [.40, .38, .34]), col: c },
            { f: egg([.16, .28, .10], [.24, .22, .22]), k: .08, col: c },
            { f: cap([0, .64, 0], [0, .80, .02], .13, .08), k: .08, col: c },
            { f: cap([-.06, .84, 0], [-.18, .96, .02], .07, .04), k: .05, col: c },
            { f: cap([.06, .84, 0], [.16, .98, -.02], .07, .04), k: .05, col: c },
            { f: ring([0, .80, .01], .085, .026), k: .01, col: C.dark }
        ], [-.48, -.05, -.42], [.48, 1.06, .42], 52, MAT.cloth, .07);
    },

    lifebuoy: () => make(MAT.gloss, m => {   // спасательный круг лежит плашмя, радиус 1
        for (let i = 0; i < 8; i++) m.tube(Array.from({ length: 9 }, (_, k) => [Math.cos((i + k / 8) / 8 * TAU), 0, Math.sin((i + k / 8) / 8 * TAU)]), .32, i % 2 ? C.white : C.red, 16);
    }),

    /* ---- Бомба ---- */
    bomb: () => make(MAT.matte, m => {
        const red = lin(0xc7241e), stick = make(MAT.matte, q => {
            q.lathe([[0, -.62], [.125, -.62], [.135, -.60], [.135, .60], [.125, .62], [0, .62]], red, 20);
            q.lathe([[0, -.625], [.09, -.625]], lin(0xe6d2a0), 16);
        });
        [[0, 0], [1, 0], [-1, 0], [.5, .866], [-.5, .866], [.5, -.866], [-.5, -.866]].forEach(([x, y]) => m.add(stick, trs(0, .37 + y * .262, x * .262, 0, 0, Math.PI / 2)));
        for (const x of [-.36, .36]) m.as(MAT.leather).add(make(MAT.leather, q => q.lathe([[.405, -.06], [.412, -.05], [.412, .05], [.405, .06]], [.02, .02, .022], 32)), trs(x, .37, 0, 0, 0, Math.PI / 2));
        m.as(MAT.gloss).box(0, .84, .02, .74, .22, .46, [.035, .035, .04], .04);
        m.as(MAT.metal).box(0, .86, .245, .66, .17, .02, [.25, .25, .27], .01);
        [[lin(0xe03a2a), -.31], [lin(0x2f6fe0), -.22], [lin(0xf2c21d), .22], [lin(0x3aa84a), .31]].forEach(([c, x], i) => m.as(MAT.gloss).tube(Array.from({ length: 14 }, (_, k) => {
            const u = k / 13, s = Math.sign(x), w = i === 0 || i === 3 ? 1 : .6;
            return [x + s * Math.sin(u * Math.PI * .75) * .34 * w, .93 + Math.sin(u * Math.PI) * (.20 + w * .10) - u * .40, .05 + u * .32 * w];
        }), .020, c, 8));
    }),
    pliers: () => sculpt([
        { f: cap([.05, 0, 0], [.09, .30, 0], .026, .022), col: C.red, mir: true },
        { f: cap([.03, -.02, 0], [-.035, -.16, 0], .028, .012), k: .02, col: C.steel, mir: true },
        { f: egg([0, -.01, 0], [.05, .05, .03]), k: .01, col: C.steel }
    ], [-.14, -.20, -.05], [.14, .35, .05], 50, MAT.gloss, .02),

    /* ---- Космос ---- */
    rocket: () => make(MAT.gloss, m => {     // стоит на y = 0, высота 5
        const red = lin(0xd8281f), w = [.90, .89, .86];
        m.as(MAT.metal).lathe([[.34, 0], [.42, .02], [.30, .42], [.28, .44]], [.30, .30, .33], 32);
        m.as(MAT.gloss).lathe([[.0, .40], [.50, .42], [.62, .70], [.74, 1.4]], red, 40);
        m.lathe([[.74, 1.4], [.79, 2.1], [.76, 2.9]], w, 40);
        m.lathe([[.76, 2.9], [.745, 3.05]], red, 40);
        m.lathe([[.745, 3.05], [.66, 3.6]], w, 40);
        for (let i = 0; i < 4; i++) {
            const fin = sculpt([
                { f: cap([.55, .85, 0], [1.18, -.02, 0], .055, .045), col: red },
                { f: cap([.62, 1.45, 0], [1.24, .42, 0], .055, .045), k: .04, col: red },
                { f: box([.88, .62, 0], [.24, .40, .04], .03, 0, 0, .55), k: .06, col: red }
            ], [.40, -.12, -.10], [1.34, 1.60, .10], 40, MAT.gloss, .03);
            m.add(fin, trs(0, 0, 0, 0, i * Math.PI / 2 + Math.PI / 4, 0));
        }
        m.as(MAT.metal).add(make(MAT.metal, q => q.lathe([[.24, 0], [.33, 0], [.34, .06], [.26, .10], [.24, .06]], C.steel, 32)), trs(0, 2.15, .74, Math.PI / 2));
        m.as(MAT.gloss).ball([0, 2.15, .70], [.25, .25, .10], lin(0x2a6f9e), 24, 14);
        for (let i = 0; i < 20; i++) for (const y of [1.42, 2.88]) m.as(MAT.metal).ball([Math.sin(i / 20 * TAU) * .765, y, Math.cos(i / 20 * TAU) * .765], .022, C.steel, 8, 6);
    }),
    // Кусок Луны 60 × 60 с кратерами
    moon: () => {
        const holes = Array.from({ length: 34 }, (_, i) => {
            const h = n => {
                const s = Math.sin(n * 127.1 + i * 311.7) * 43758.5453;
                return s - Math.floor(s);
            };
            const r = .8 + h(1) ** 2 * 3.6;
            return [(h(2) - .5) * 56, (h(3) - .5) * 56, r];
        }).filter(([x, z, r]) => Math.hypot(x, z) > r * 1.5 + 2.6);
        const H = (x, z) => {
            let y = Math.sin(x * .23) * .25 + Math.sin(z * .31 + 1) * .22 + Math.max(0, Math.hypot(x, z) - 12) ** 1.5 * .035;
            holes.forEach(([a, b, r]) => {
                const d = Math.hypot(x - a, z - b) / r;
                if (d < 1.5) y += d < 1 ? (d * d - .75) * r * .22 : (1.5 - d) ** 2 * r * .22;
            });
            return y * clamp(Math.hypot(x, z) / 6);
        };
        return make(MAT.rock, m => m.grid(110, 110, (u, v) => {
            const x = (u - .5) * 60, z = (.5 - v) * 60;
            return [x, H(x, z), z];
        }, [.36, .35, .345], () => [0, -90, 0]));
    },
    flag: () => make(MAT.sign, m => {        // полотнище 1.6 × 1, древко в x = 0
        const nu = 18, nv = 10, P = (u, v) => [u * 1.6, -v, Math.sin(u * 7 + v * 1.2) * .09 * u], base = m.count;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
            const u = i / nu, v = j / nv, a = P(u, v), n = V.norm(V.cross(V.sub(P(u + .01, v), a), V.sub(P(u, v - .01), a)));
            m.vert(a, n, W, [u, v]);
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
            const a = base + j * (nu + 1) + i;
            m.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
        }
    }),
    // Ферма вдоль y длиной 1 и шириной .5: сцена, вышка
    truss: () => make(MAT.gloss, m => {
        const s = .25, col = [.20, .20, .23];
        for (const [x, z] of [[s, s], [-s, s], [-s, -s], [s, -s]]) m.tube([[x, 0, z], [x, 1, z]], .028, col, 6);
        for (const [a, b] of [[[s, s], [-s, s]], [[-s, s], [-s, -s]], [[-s, -s], [s, -s]], [[s, -s], [s, s]]]) {
            m.tube([[a[0], 0, a[1]], [b[0], .5, b[1]], [a[0], 1, a[1]]], .016, col, 5);
            m.tube([[a[0], 0, a[1]], [b[0], 0, b[1]]], .016, col, 5);
        }
    }),

    /* ---- Машины ---- */
    // Кабриолет из восьмидесятых: нос к +z, длина 4.2. Цвет задаёт экземпляр
    car: () => {
        const D = [.03, .03, .035], m = sculpt([
            { f: box([0, .44, -.05], [.92, .20, 2.05], .12) },
            { f: box([0, .60, -1.38], [.88, .20, .70], .10), k: .08 },
            { f: box([0, .56, 1.10], [.86, .12, 1.00], .10), k: .10 },
            { f: box([0, 1.06, 2.05], [1.3, .36, 1.35], .02, .17, 0, 0), k: .03, sub: true },
            { f: box([0, .92, -.28], [.68, .42, .66], .08), k: .04, sub: true, col: D },
            { f: cap([1.02, .34, 1.30], [1.5, .34, 1.30], .42), k: .02, sub: true, col: D, mir: true },
            { f: cap([1.02, .34, -1.32], [1.5, .34, -1.32], .44), k: .02, sub: true, col: D, mir: true },
            { f: box([0, .20, 0], [1.2, .06, 2.4], .02), k: .02, paint: true, col: D },
            { f: box([.95, .48, -.62], [.10, .055, .46], .02), k: .012, sub: true, col: D, mir: true },
            { f: box([0, .62, -2.12], [.80, .085, .10], .02), k: .012, sub: true, col: D }
        ], [-1.02, .16, -2.24], [1.02, .92, 2.20], 116, MAT.gloss, .05);
        m.as(MAT.glow).box(0, .62, -2.045, 1.52, .07, .03, [3.2, .06, .03], .01);
        for (const x of [1, -1]) {
            m.box(x * .60, .54, 2.005, .36, .085, .06, [3.4, 3.1, 2.4], .01);
            m.as(MAT.gloss).box(x * .74, .90, -1.86, .05, .26, .22, W, .02);
            m.box(x * .84, .80, .40, .17, .10, .09, W, .03);
        }
        m.box(0, 1.03, -1.90, 1.86, .05, .34, W, .02);
        m.as(MAT.metal).tube([[-.72, .74, .44], [-.62, 1.12, .20], [.62, 1.12, .20], [.72, .74, .44]], .026, C.steel, 8);
        for (const x of [-.36, .36]) {
            m.as(MAT.leather).box(x, .66, -.62, .54, .56, .16, C.dark, .06);
            m.as(MAT.metal).lathe([[.055, 0], [.07, 0], [.07, .1], [.055, .1]], C.steel, 14, [x * 1.4, .22, -2.12]);
        }
        return m;
    },
    glass: () => make(MAT.gloss, m => m.quad([-.70, .76, .43], [.70, .76, .43], [.61, 1.11, .20], [-.61, 1.11, .20])),
    // Колесо: ось вдоль x, радиус .36
    wheel: () => make(MAT.gloss, m => {
        const q = make(MAT.leather, a => {
            a.lathe([[.22, -.13], [.31, -.14], [.355, -.10], [.36, 0], [.355, .10], [.31, .14], [.22, .13]], [.025, .025, .028], 32);
            a.as(MAT.metal).lathe([[0, .085], [.05, .09], [.07, .075], [.19, .10], [.225, .13], [.24, .12]], C.gold, 32);
            a.lathe([[0, -.085], [.05, -.09], [.07, -.075], [.19, -.10], [.225, -.13], [.24, -.12]], C.gold, 32);
            for (let i = 0; i < 5; i++) for (const s of [1, -1]) a.as(MAT.gloss).add(make(MAT.gloss, b => b.ball([0, 0, 0], [.035, .012, .06], [.02, .02, .02], 10, 6)), trs(Math.sin(i / 5 * TAU) * .13, s * .092, Math.cos(i / 5 * TAU) * .13, 0, i / 5 * TAU, 0));
        });
        m.add(q, trs(0, 0, 0, 0, 0, Math.PI / 2));
    }),
    heli: () => {
        const c = lin(0x24324a), m = sculpt([
            { f: egg([0, 0, .1], [.62, .60, 1.0]), col: c },
            { f: cap([0, .16, -.6], [0, .34, -2.5], .26, .09), k: .14, col: c },
            { f: box([0, .74, -2.55], [.035, .42, .20], .03, -.35, 0, 0), k: .05, col: c },
            { f: cap([0, .5, 0], [0, .72, 0], .16, .09), k: .08, col: c },
            { f: egg([0, .06, .52], [.56, .44, .62]), k: .02, paint: true, col: [.03, .06, .10] }
        ], [-.72, -.66, -2.9], [.72, 1.25, 1.2], 80, MAT.gloss, .06);
        for (const x of [1, -1]) {
            m.as(MAT.metal).tube([[x * .52, -.85, .9], [x * .52, -.92, .6], [x * .52, -.92, -.7]], .035, C.steel, 6);
            for (const z of [.35, -.35]) m.tube([[x * .30, -.45, z], [x * .52, -.92, z]], .026, C.steel, 6);
        }
        return m;
    },
    copcap: () => sculpt([
        { f: egg([0, .16, -.02], [.36, .085, .34]), col: lin(0x1c2c55) },
        { f: can([0, .06, 0], .25, .075, .02), k: .03, col: lin(0x101a33) },
        { f: egg([0, .015, .24], [.20, .022, .15], .25), k: .02, col: C.black },
        { f: egg([0, .15, .30], [.055, .06, .03]), k: .008, col: C.gold }
    ], [-.40, -.06, -.40], [.40, .28, .44], 54, MAT.gloss, .03),

    /* ---- Стадион и ринг ---- */
    cup: () => make(MAT.metal, m => {
        m.as(MAT.gloss).lathe([[0, 0], [.34, 0], [.34, .16], [.30, .18], [0, .18]], [.05, .04, .045], 36);
        m.as(MAT.metal).lathe([[.22, .18], [.20, .22], [.075, .30], [.055, .42], [.10, .50], [.28, .58], [.44, .78], [.50, 1.05], [.53, 1.20], [.50, 1.20], [.46, 1.05], [.38, .80], [.20, .64], [0, .60]], C.gold, 44);
        for (const s of [1, -1]) m.tube([[s * .47, 1.08, 0], [s * .66, 1.14, 0], [s * .76, 1.0, 0], [s * .70, .82, 0], [s * .52, .70, 0], [s * .36, .67, 0]], .036, C.gold, 10);
    }),
    palm: () => make(MAT.wood, m => {
        m.tube([[0, 0, 0], [.10, .9, 0], [.14, 1.8, 0], [.08, 2.7, 0], [-.06, 3.5, 0]], u => .13 - u * .06, [.20, .13, .09], 10);
        for (let i = 0; i < 9; i++) {
            const a = i / 9 * TAU, L = 1.5 + (i % 3) * .2;
            m.as(MAT.leather).add(make(MAT.leather, q => q.grid(12, 6, (u, v) => {
                const x = u * L, w = Math.sin(Math.min(1, u * 1.15 + .06) * Math.PI) * .24 * (1 - .25 * Math.abs(Math.sin(u * 40)));
                return [(v - .5) * 2 * w, Math.sin(u * 2.5) * .42 - u * u * 1.05 - Math.abs(v - .5) * .20, x];
            }, [.05, .22, .09], u => [0, Math.sin(u * 2.5) * .42 - u * u * 1.05 - .3, u * L])), trs(-.06, 3.5, 0, 0, a, 0));
        }
        for (let i = 0; i < 4; i++) m.as(MAT.wood).ball([-.06 + Math.sin(i * 1.7) * .12, 3.40, Math.cos(i * 1.7) * .12], .075, [.16, .09, .05], 10, 8);
    }),
    // Горная гряда: чёрные треугольники со светящимися рёбрами
    ridge: () => make(MAT.matte, m => {
        const H = i => 1.6 + 2.6 * Math.abs(Math.sin(i * 2.7 + 1)) + (i % 2) * .9, col = [.012, .008, .03], glow = [1.5, .10, 1.1];
        for (let i = 0; i < 16; i++) {
            const x = i * 3 - 24, p = [x + 1.5, H(i), 0], a = [x - .9, 0, 1.8], b = [x + 3.9, 0, 1.8], c = [x + 1.2, H(i) * .45, 1.3];
            m.as(MAT.matte).quad(a, c, p, p, col);
            m.quad(c, b, p, p, col);
            m.quad(a, b, c, c, col);
            m.as(MAT.glow);
            [[a, p], [b, p], [a, c], [c, b], [c, p]].forEach(([q, w]) => m.tube([q, w], .028, glow, 4));
        }
    }),

    gong: () => make(MAT.metal, m => {
        m.lathe([[0, .10], [.10, .10], [.24, .06], [.30, 0], [.31, -.02], [.27, -.02], [0, .06]], C.gold, 32);
        m.lathe([[0, .10], [.04, .10], [.04, .15], [0, .16]], C.steel, 12);
    }),

    /* ---- Кладбище ---- */
    tomb: () => sculpt([
        { f: box([0, .52, 0], [.56, .52, .10], .05) },
        { f: egg([0, 1.0, 0], [.56, .46, .10]), k: .03 },
        { f: box([0, .05, .02], [.74, .09, .24], .03), k: .03 },
        { f: box([0, .84, .16], [.45, .40, .075], .03), k: .015, sub: true }
    ], [-.80, -.06, -.28], [.80, 1.52, .30], 74, MAT.rock, .06),
    umbrella: () => make(MAT.cloth, m => {   // ручка вниз от y = 0, купол сверху
        const N = 8, f = (u, v) => {
            const a = u * TAU, k = Math.abs(Math.sin(u * N * Math.PI)), r = Math.sin(v * 1.35) * .82;
            return [Math.sin(a) * r * (1 - .05 * k * v), .92 + Math.cos(v * 1.35) * .42 - .30 + .05 * k * v * v, Math.cos(a) * r * (1 - .05 * k * v)];
        };
        m.grid(48, 8, f, W, () => [0, .2, 0]);
        m.as(MAT.metal).tube([[0, -.02, 0], [0, 1.10, 0]], .014, C.steel, 6);
        m.as(MAT.wood).tube([[0, 0, 0], [0, -.10, 0], [.03, -.15, 0], [.08, -.15, 0], [.10, -.11, 0]], .022, C.wood, 8);
    }),
    violin: () => {
        const c = lin(0x9c4a1c), m = sculpt([
            { f: egg([-.10, 0, 0], [.13, .11, .16]), col: c },
            { f: egg([.10, 0, 0], [.105, .09, .16]), k: .05, col: c },
            { f: box([0, 0, .20], [1, 1, .165], .01), k: .01, sub: true, col: c },
            { f: box([0, 0, -.20], [1, 1, .165], .01), k: .01, sub: true, col: c }
        ], [-.27, -.15, -.07], [.25, .15, .07], 44, MAT.gloss, .02);
        m.as(MAT.gloss).box(.27, 0, .035, .26, .035, .03, C.black, .008);
        m.tube([[.39, 0, .03], [.45, 0, .035], [.46, 0, .0], [.43, 0, -.01]], .016, c, 7);
        for (const y of [-.012, 0, .012]) m.as(MAT.metal).tube([[-.17, y, .052], [.40, y * .7, .052]], .0018, C.steel, 4);
        return m;
    },
    deadtree: () => make(MAT.wood, m => {
        const c = [.05, .042, .05];
        const grow = (p, d, L, r, n, s) => {
            const pts = Array.from({ length: 5 }, (_, i) => [p[0] + d[0] * L * i / 4 + Math.sin(i * 2 + s) * .05 * L, p[1] + d[1] * L * i / 4, p[2] + d[2] * L * i / 4 + Math.cos(i * 1.7 + s) * .05 * L]);
            m.tube(pts, u => r * (1 - u * .45), c, 7);
            if (!n) return;
            for (let i = 0; i < 3; i++) {
                const a = i * 2.1 + s, q = pts[i === 0 ? 3 : 4];
                grow(q, V.norm([d[0] * .5 + Math.sin(a) * .8, d[1] * .55 + .35, d[2] * .5 + Math.cos(a) * .8]), L * .62, r * .55, n - 1, s * 1.7 + i);
            }
        };
        grow([0, -.1, 0], [.06, 1, 0], 1.9, .16, 3, 1);
    }),
    fence: () => make(MAT.metal, m => {      // секция 2 м
        const c = [.05, .05, .06];
        for (let i = 0; i < 9; i++) {
            const x = -1 + i * .25;
            m.tube([[x, 0, 0], [x, 1.25, 0]], .018, c, 6);
            m.lathe([[.0, 0], [.035, .04], [0, .16]], c, 8, [x, 1.23, 0]);
        }
        for (const y of [.18, 1.05]) m.tube([[-1.05, y, 0], [1.05, y, 0]], .022, c, 6);
    }),

    /* ---- Гонка ---- */
    trike: () => make(MAT.gloss, m => {      // трёхколёсный велосипед, нос к +z
        const c = lin(0xe03a2a);
        m.tube([[0, .34, .62], [0, .66, .48], [0, .60, .10], [0, .40, -.42]], .036, c, 10);
        m.tube([[-.30, .20, -.46], [.30, .20, -.46]], .026, C.steel, 8);
        m.tube([[0, .40, -.42], [0, .20, -.46]], .03, c, 8);
        m.tube([[0, .64, .48], [0, .92, .40]], .026, C.steel, 8);
        m.tube([[-.24, .96, .30], [-.10, .94, .40], [.10, .94, .40], [.24, .96, .30]], .024, C.steel, 8);
        for (const s of [1, -1]) {
            m.as(MAT.leather).tube([[s * .22, .96, .31], [s * .30, .96, .27]], .034, C.black, 8);
            m.as(MAT.gloss).tube([[s * .02, .34, .62], [s * .12, .34, .62], [s * .12, .34 + s * .13, .62], [s * .24, .34 + s * .13, .62]], .016, C.steel, 6);
            for (let i = 0; i < 4; i++) m.as(MAT.cloth).tube([[s * .30, .96, .27], [s * (.36 + i * .02), .84 - i * .03, .22 + i * .03]], .008, [C.pink, C.yellow, C.teal, C.white][i], 4);
        }
        m.as(MAT.leather).ball([0, .58, -.22], [.17, .06, .20], C.black, 18, 10);
        m.as(MAT.metal).lathe([[0, .06], [.05, .055], [.07, .02], [.07, 0]], C.gold, 14, [.12, .97, .38]);
    }),
    signal: () => make(MAT.gloss, m => {     // светофор: корпус, линзы рисует мультик
        m.box(0, 0, 0, .52, 1.42, .34, [.05, .05, .055], .06);
        for (const y of [.42, 0, -.42]) m.add(make(MAT.gloss, q => q.grid(16, 3, (u, v) => {
            const a = u * Math.PI;
            return [Math.cos(a) * .19, Math.sin(a) * .19, v * .20];
        }, [.05, .05, .055], (u, v) => [0, 0, v * .20])), trs(0, y, .17));
    }),

    /* ---- Пляж до вымирания ---- */
    lounger: () => make(MAT.wood, m => {     // шезлонг, голова к −z
        const w = C.wood;
        for (const s of [1, -1]) {
            m.box(s * .62, .42, .35, .08, .08, 1.7, w, .02);
            m.tube([[s * .62, .42, -.48], [s * .62, 1.20, -1.05]], .045, w, 8);
            for (const z of [1.0, -.3]) m.box(s * .62, .20, z, .08, .42, .08, w, .02);
        }
        m.as(MAT.cloth);
        for (let i = 0; i < 7; i++) {
            const a = -.60 + i * 1.2 / 7, b = a + 1.2 / 7, c = i % 2 ? C.white : C.red;
            m.quad([a, .45, 1.15], [b, .45, 1.15], [b, .43, -.46], [a, .43, -.46], c);
            m.quad([a, .43, -.46], [b, .43, -.46], [b, 1.18, -1.02], [a, 1.18, -1.02], c);
        }
    }),
    drink: () => make(MAT.gloss, m => {      // коктейль в кокосе
        const c = lin(0x5a3820);
        m.as(MAT.cloth).lathe([[0, 0], [.09, .01], [.155, .09], [.16, .16], [.14, .22]], c, 24);
        m.as(MAT.gloss).lathe([[.14, .22], [.125, .22], [.115, .18], [0, .18]], [.9, .86, .78], 24);
        m.tube([[.02, .16, 0], [.05, .34, 0], [.12, .40, 0]], .012, C.red, 6);
        m.as(MAT.cloth).lathe([[.12, .30], [.06, .335], [0, .35]], C.pink, 10, [-.05, .02, .02]);
        m.as(MAT.wood).tube([[-.05, .18, .02], [-.05, .37, .02]], .006, C.wood, 5);
    }),
    volcano: () => make(MAT.rock, m => {
        const f = (u, v) => {
            const a = u * TAU, r = lerp(5.2, .75, v ** .62) * (1 + .10 * Math.sin(a * 5 + v * 4) * (1 - v)), y = v * 5;
            return [Math.sin(a) * r, y, Math.cos(a) * r];
        };
        m.grid(56, 20, f, [.17, .13, .13], (u, v) => [0, v * 5 - .8, 0]);
        m.as(MAT.glow).lathe([[.78, 4.92], [0, 4.80]], [3.4, .8, .1], 24);
    }),
    meteor: () => sculpt((x, y, z, col) => {
        const n = Math.sin(x * 5.1 + 1) * Math.sin(y * 4.3 + 2) * Math.sin(z * 4.7) * .13 + Math.sin(x * 11 + y * 7) * Math.sin(z * 9 + y * 5) * .04, d = Math.hypot(x, y * 1.06, z) - .92 - n;
        return col ? [d, .20, .15, .14] : d * .8;
    }, [-1.15, -1.15, -1.15], [1.15, 1.15, 1.15], 54, MAT.rock, .10),

    /* ---- Похищение ---- */
    saucer: () => make(MAT.metal, m => {
        m.lathe([[0, -.34], [.62, -.32], [1.05, -.20], [1.9, -.02], [2.05, .06], [1.9, .13], [1.0, .32], [.82, .36]], [.50, .53, .60], 56);
        m.as(MAT.glow).lathe([[0, -.352], [.50, -.345]], [1.2, 3.2, 1.8], 32);
        m.as(MAT.gloss).lathe([[.84, .35], [.88, .40], [.84, .44]], C.gold, 48);
    }),
    corn: () => make(MAT.leather, m => {
        m.tube([[0, 0, 0], [.02, .8, 0], [0, 1.6, .02]], u => .030 - u * .014, [.16, .30, .07], 6);
        for (let i = 0; i < 6; i++) {
            const a = i * 2.4, y = .30 + i * .20, L = .62 - i * .04;
            m.add(make(MAT.leather, q => q.grid(7, 2, (u, v) => [(v - .5) * .11 * Math.sin((u * .9 + .1) * Math.PI), u * .42 - u * u * .62, u * L], [.17, .36, .07], u => [0, u * .42 - u * u * .62 - .2, u * L])), trs(0, y, 0, 0, a, 0));
        }
        m.as(MAT.cloth).tube([[.03, .86, .05], [.06, 1.16, .10]], u => .045 * Math.sin(u * Math.PI) + .012, C.yellow, 8);
        m.tube([[0, 1.58, .02], [.02, 1.82, .03]], .018, [.55, .45, .18], 5);
    }),

    /* ---- Туалет ---- */
    toilet: () => {
        const w = [.86, .88, .90], m = sculpt([
            { f: egg([0, .60, .10], [.62, .46, .76]), col: w },
            { f: cap([0, .06, -.05], [0, .30, 0], .40, .30), k: .16, col: w },
            { f: box([0, .03, -.05], [.46, .07, .58], .06), k: .08, col: w },
            { f: box([0, 1.18, .1], [1.3, .36, 1.4], .02), k: .04, sub: true, col: w },
            { f: egg([0, .86, .13], [.47, .50, .58]), k: .05, sub: true, col: w },
            { f: box([0, 1.05, -.86], [.60, .56, .26], .10), k: .08, col: w }
        ], [-.80, -.08, -1.18], [.80, 1.72, .92], 86, MAT.ceramic, .08);
        m.as(MAT.gloss).box(0, 1.64, -.86, 1.30, .12, .60, w, .05);
        // Ободок
        m.grid(48, 8, (u, v) => {
            const a = u * TAU, b = v * TAU, r = .075;
            return [Math.sin(a) * (.53 + Math.cos(b) * r), .86 + Math.sin(b) * r * .62, .12 + Math.cos(a) * (.65 + Math.cos(b) * r)];
        }, C.white, u => [Math.sin(u * TAU) * .53, .86, .12 + Math.cos(u * TAU) * .65]);
        m.as(MAT.metal).tube([[.46, 1.46, -.58], [.46, 1.46, -.52], [.30, 1.44, -.50]], .035, C.steel, 8);
        for (let k = 0; k < m.v.length; k += 13) if (m.v[k + 12] === MAT.ceramic) m.v[k + 12] = MAT.gloss;
        return m;
    },
    // Воронка воды радиусом 1; в v развёртки — пена
    vortex: () => make(MAT.water, m => m.grid(72, 30, (u, v) => {
        const a = u * TAU, r = v;
        return [Math.sin(a) * r, -.62 * (1 - r) ** 2.4 + .035 * Math.sin(a * 3 + r * 13) * r * (1 - r) * 3, Math.cos(a) * r];
    }, lin(0x3a9bd0), () => [0, -9, 0])),
    plunger: () => make(MAT.leather, m => {
        m.lathe([[.30, 0], [.31, .03], [.27, .10], [.20, .22], [.07, .28], [.05, .32]], lin(0xb3341f), 30);
        m.lathe([[.29, .01], [.24, .10], [0, .22]], [.10, .03, .02], 24);
        m.as(MAT.wood).tube([[0, .28, 0], [0, 1.45, 0]], .034, C.wood, 10);
        m.ball([0, 1.46, 0], .045, C.wood, 12, 8);
    }),

    /* ---- Меч в камне ---- */
    sword: () => make(MAT.metal, m => {      // гарда в y = 0, клинок вниз, рукоять вверх
        const w = .092, h = .024, L = -1.35, tip = -1.62, side = make(MAT.metal, q => {
            q.quad([0, L, h], [w, L, 0], [w, 0, 0], [0, 0, h], [.78, .82, .90]);
            q.quad([-w, L, 0], [0, L, h], [0, 0, h], [-w, 0, 0], [.62, .66, .74]);
            q.quad([0, tip, 0], [w, L, 0], [0, L, h], [0, L, h], [.78, .82, .90]);
            q.quad([0, tip, 0], [0, L, h], [-w, L, 0], [-w, L, 0], [.62, .66, .74]);
        });
        m.add(side, trs(0, 0, 0)).add(side, trs(0, 0, 0, 0, Math.PI, 0));
        m.tube([[-.30, .07, 0], [-.16, .02, 0], [0, .03, 0], [.16, .02, 0], [.30, .07, 0]], .036, C.gold, 12);
        for (const s of [1, -1]) m.ball([s * .31, .075, 0], .052, C.gold, 14, 10);
        m.as(MAT.leather).tube([[0, .04, 0], [0, .44, 0]], .034, C.dark, 12);
        m.as(MAT.metal).ball([0, .49, 0], .066, C.gold, 18, 12);
        m.as(MAT.gloss).ball([0, .035, .03], .036, C.red, 14, 10);
    }),
    crown: () => make(MAT.metal, m => {
        m.lathe([[.25, 0], [.265, .02], [.27, .15], [.245, .15], [.235, .02], [.25, 0]], C.gold, 40);
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * TAU, s = Math.sin(a), c = Math.cos(a);
            m.as(MAT.metal).tube([[s * .257, .12, c * .257], [s * .272, .22, c * .272], [s * .286, .32, c * .286]], u => .062 * (1 - u * .8), C.gold, 10);
            m.ball([s * .288, .335, c * .288], .027, C.gold, 12, 8);
            m.as(MAT.gloss).ball([s * .268, .085, c * .268], .030, i % 2 ? C.red : C.blue, 12, 8);
        }
        m.as(MAT.cloth).ball([0, .10, 0], [.235, .14, .235], lin(0x8f1230), 24, 12);
    }),

    /* ---- Футбол ---- */
    football: () => {                       // радиус 1, чёрные пятна в вершинах икосаэдра
        const g = (1 + Math.sqrt(5)) / 2, spots = [];
        for (const a of [1, -1]) for (const b of [g, -g]) spots.push(V.norm([0, a, b]), V.norm([a, b, 0]), V.norm([b, 0, a]));
        return sculpt((x, y, z, col) => {
            const r = Math.hypot(x, y, z), n = [x / r, y / r, z / r], k = Math.max(...spots.map(s => V.dot(s, n))), seam = Math.abs(k - .925) < .006;
            const d = r - 1 + (seam ? .018 : 0);
            return col ? [d, ...(k > .925 ? [.02, .02, .025] : [.84, .83, .80])] : d;
        }, [-1.06, -1.06, -1.06], [1.06, 1.06, 1.06], 72, MAT.gloss, .05);
    },

    /* ---- Дуэль ---- */
    tumbleweed: () => make(MAT.wood, m => { // радиус 1
        for (let i = 0; i < 16; i++) {
            const a = i * 2.4, b = i * 1.1, R = trs(0, 0, 0, a, b, 0, .80 + (i % 4) * .06);
            m.add(make(MAT.wood, q => q.tube(Array.from({ length: 20 }, (_, k) => {
                const u = k / 20 * TAU;
                return [Math.sin(u) + Math.sin(u * 5 + i) * .07, Math.sin(u * 3 + i) * .16, Math.cos(u) + Math.cos(u * 4 + i) * .07];
            }), .020, [.42, .27, .13], 5, true)), R);
        }
    }),
    // Пистолет для вантузов: ствол вдоль +z, ладонь в начале координат
    popgun: () => make(MAT.gloss, m => {
        m.add(make(MAT.metal, q => q.lathe([[.0, 0], [.055, 0], [.060, .30], [.085, .36], [.075, .36], [.05, .30], [.0, .30]], C.gold, 24)), trs(0, .10, .02, Math.PI / 2));
        m.as(MAT.wood).tube([[0, -.09, -.06], [0, .02, -.02], [0, .10, .08]], .040, C.wood, 10);
        m.as(MAT.metal).box(0, .10, .02, .09, .11, .16, C.steel, .02);
        m.tube([[0, .15, -.05], [0, .22, -.09]], .015, C.steel, 6);
    }),

    /* ---- Айсберг ---- */
    // Сколотые грани: каждая глыба — пересечение плоскостей. Спереди ровная стена под слово: центр [0, 3, 1.5], наклон −.10
    iceberg: () => {
        const through = (n, p) => {
            const u = V.norm(n);
            return [...u, V.dot(u, p)];
        };
        const shard = (x, z, h, r, n, s) => Array.from({ length: n }, (_, i) => {
            const a = (i + hash(s + i) * .6) / n * TAU, e = Math.atan2(r * (.8 + hash(s + i * 3) * .4), h * (.95 + hash(s + i * 5) * .4)), q = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
            return [...q, V.dot(q, [x, h, z])];
        });
        const rocks = [
            [through([0, .10, .995], [0, 3, 1.5]), through([.1, .25, -.97], [0, 0, -1.8]), through([-.98, .14, .12], [-2.9, 0, .5]), through([.97, .18, .16], [2.9, 0, .5]), through([-.30, .95, .08], [-.6, 4.75, 0]), through([.42, .90, .10], [.9, 4.4, 0]), through([-.62, .20, .75], [-2.5, 2, 1.1]), through([.55, .30, .78], [2.6, 1.6, 1.1])],
            shard(.4, 1.5, 1.7, 1.3, 7, 3), shard(-1.9, 1.3, 2.3, .9, 6, 11), shard(2.3, .8, 2.6, .8, 6, 23), shard(-2.6, -.4, 3.3, .9, 6, 31), shard(1.6, -1.1, 3.9, 1.1, 7, 47)
        ];
        const joint = (a, b) => {                   // рёбра чуть оплавлены
            const h = Math.max(0, .09 - Math.abs(a - b)) / .09;
            return Math.max(a, b) + h * h * .0225;
        };
        const solid = (x, y, z) => Math.max(-y - .5, Math.min(...rocks.map(f => f.reduce((d, p) => joint(d, p[0] * x + p[1] * y + p[2] * z - p[3]), -9))));
        return sculpt((x, y, z, col) => {
            const d = solid(x, y, z);
            if (!col) return d;
            // На пологих гранях снег, в толще — синие прожилки
            const up = clamp((solid(x, y + .02, z) - d) / .02 * 2 - .9), vein = Math.exp(-(((Math.sin(x * 1.3 + y * .8 + z * .9 + Math.sin(y * 1.7 + x) * .5)) / .10) ** 2)), k = clamp(y / 4.6) * (1 - vein * .75);
            return [d, lerp(lerp(.05, .27, k), .84, up), lerp(lerp(.22, .54, k), .91, up), lerp(lerp(.42, .76, k), .98, up)];
        }, [-3.2, -.6, -2.4], [3.2, 5, 2.9], 92, MAT.jelly, .14);
    },
    // Круг на воде
    ripple: () => make(MAT.gloss, m => m.lathe([[.965, 0], [1, .012], [1.035, 0]], [1, 1, 1], 64)),
    // Нос лайнера: форштевень в z = 0, палуба в y = 0, корпус уходит в −z
    prow: () => make(MAT.gloss, m => {
        const LEN = 16, half = u => 3.1 * (1 - (1 - Math.min(1, u * 1.5)) ** 2.4) ** .8, zAt = (u, y) => -u * LEN + y * .28 * (1 - u);
        const band = (y0, y1, col) => {
            for (const s of [1, -1]) m.grid(40, 6, (u, v) => {
                const y = lerp(y0, y1, v);
                return [s * (half(u) * (1 + Math.min(0, y) * .10) + .03), y, zAt(u, y)];
            }, col, (u, v) => [0, lerp(y0, y1, v), zAt(u, 0) - .4]);
        };
        band(.42, .05, C.white);
        band(.05, -2.6, [.018, .020, .030]);
        band(-2.6, -4.4, lin(0x8a1c1c));
        for (const s of [1, -1]) {           // борт изнутри и планширь
            m.grid(40, 1, (u, v) => [s * (half(u) - .06), lerp(.42, -.02, v), zAt(u, 0) - .10], C.white, u => [s * 9, 0, zAt(u, 0)]);
            m.as(MAT.wood).tube(Array.from({ length: 26 }, (_, i) => [s * half(i / 25), .45, zAt(i / 25, 0)]), .055, C.wood, 8);
            m.as(MAT.gloss);
        }
        m.as(MAT.wood).grid(40, 10, (u, v) => [(v * 2 - 1) * half(u), 0, zAt(u, 0)], [.48, .30, .16], u => [0, -9, zAt(u, 0)]);
    })
};
