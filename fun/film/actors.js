/* Позы: Рекс, плитки и лопоухий сосед. Все смотрят вдоль +z */
import { TAU, clamp, lerp, smooth, V, M, ID, MAT, C, add3 } from "./math.js";
import { SPINE } from "./cast.js";
import { put, skin } from "./scene.js";

const { trs, box, mul, at, dir } = M;
const W = [1, 1, 1];

// Отрезок a → b как матрица: ось y вдоль отрезка
export function limb(a, b, r, r2 = r) {
    const y = V.sub(b, a), x = V.norm(V.cross(y, Math.abs(y[2]) > .9 * Math.hypot(...y) ? [1, 0, 0] : [0, 0, 1])), z = V.norm(V.cross(x, y));
    return new Float32Array([x[0] * r, x[1] * r, x[2] * r, 0, y[0], y[1], y[2], 0, z[0] * r2, z[1] * r2, z[2] * r2, 0, a[0], a[1], a[2], 1]);
}
// Локоть или колено между двумя точками
export function ik(a, t, l1, l2, pole) {
    let d = V.sub(t, a), L = Math.hypot(...d) || 1e-4;
    const max = (l1 + l2) * .999;
    if (L > max) {
        d = d.map(v => v * max / L);
        L = max;
    }
    const n = V.norm(d), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), q = V.dot(pole, n);
    const p = V.norm(pole.map((v, i) => v - n[i] * q));
    return [a.map((v, i) => v + n[i] * k + p[i] * h), a.map((v, i) => v + d[i])];
}
// Кисть: ось y от запястья к пальцам, ладонь смотрит в palm
export function hand(e, h, palm, s, k) {
    const y = V.norm(V.sub(h, e)), x0 = V.norm(V.cross(y, palm)), z = V.cross(x0, y), x = x0.map(v => v * -s);
    return new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, h[0], h[1], h[2], 1]);
}
const wink = (t, seed) => Math.sin(t * 1.1 + seed * 2.3) > .985 ? 1 : 0;

/* ---- Рекс ----
   p: x y z — сдвиг таза; lean side twist — наклоны; bend — прогиб груди; neck [поворот, кивок]; head [поворот, кивок, крен]; jaw 0…1;
   tail [вбок, вверх]; wag — размах; hl hr — кисти от груди; fl fr — ступни [вбок, вверх, вперёд, носок]; blink look tongue
   o: shades 0…1 (1 — на глазах, 0 — на лбу), chain, hat, glove, tint, mat, spike(i) — цвет шипа */
export function rex(root, p = {}, o = {}) {
    const t = p.t || 0, seed = o.seed || 0, S0 = SPINE, add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), col = o.tint || W, mat = o.mat ?? -1;
    const hip = add3(S0[4], [p.x || 0, p.y || 0, p.z || 0]), pose = [], step = i => V.sub(S0[i], S0[i - 1]), rest = i => V.sub(S0[i], S0[i + 1]);
    pose[4] = trs(...hip, p.lean || 0, p.twist || 0, p.side || 0);
    const nk = p.neck || [0, 0], br = Math.sin(t * 2.2 + seed) * .012;
    pose[5] = mul(pose[4], trs(...step(5), (p.bend || 0) + br, (p.twist2 || 0), 0));
    pose[6] = mul(pose[5], trs(...step(6), nk[1] * .5 - br, nk[0] * .5, (p.roll || 0) * .5));
    pose[7] = mul(pose[6], trs(...step(7), nk[1] * .5, nk[0] * .5, (p.roll || 0) * .5));
    const tl = p.tail || [0, 0], wag = p.wag ?? .10, w = p.wagT ?? t * 2.4;
    for (let i = 3; i >= 0; i--) pose[i] = mul(pose[i + 1], trs(...rest(i), tl[1] * .34 + (i === 3 ? -(p.lean || 0) * .8 : 0), tl[0] * .34 + Math.sin(w - (4 - i) * .75) * wag * (4 - i) * .45, 0));
    if (o.noTail) for (let i = 0; i < 4; i++) pose[i] = mul(pose[4], trs(0, 0, 0, 0, 0, 0, .01)); // хвост спрятан
    const bones = new Float32Array(128);
    pose.forEach((q, i) => bones.set(mul(q, trs(-S0[i][0], -S0[i][1], -S0[i][2])), i * 16));
    skin("rexBody", root, bones, col, mat, [0, seed, 0, 0]);
    const on = (s, back) => {      // точка на хребте: s — место вдоль позвоночника
        const i = Math.min(6, Math.floor(s)), k = smooth(s - i), a = S0[i], b = S0[i + 1], d = V.norm(V.sub(b, a)), q = add3(V.mix(a, b, s - i), [0, d[2], -d[1]], back);
        const f = m => at(mul(m, trs(-0, 0, 0)), q), pa = at(bones.subarray(i * 16, i * 16 + 16), q), pb = at(bones.subarray(i * 16 + 16, i * 16 + 32), q);
        const n = V.mix(dir(bones.subarray(i * 16, i * 16 + 16), [0, d[2], -d[1]]), dir(bones.subarray(i * 16 + 16, i * 16 + 32), [0, d[2], -d[1]]), k);
        const u = V.mix(dir(bones.subarray(i * 16, i * 16 + 16), d), dir(bones.subarray(i * 16 + 16, i * 16 + 32), d), k);
        return [V.mix(pa, pb, k), V.norm(n), V.norm(u)];
    };
    const R = [.05, .09, .15, .25, .40, .335, .285, .25];
    for (let i = 0; i < 12; i++) {
        const s = .55 + i * .54, j = Math.floor(s);
        if (o.noTail && s < 4.4) continue;
        const [q, y, z] = on(s, lerp(R[j], R[j + 1], s - j) - .02), x = V.cross(y, z), k = .55 + .75 * Math.sin((s - .3) / 6.6 * Math.PI) ** .8, c = o.spike && o.spike(i);
        const S = new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, ...q, 1]);
        if (c) add("cone", mul(S, box(0, -.05, .03, .070, .27, .100, -.35)), c, MAT.glow, [1, 0, 0, 0]);
        else add("spike", S, col, mat);
    }

    /* руки: коротенькие */
    for (const s of [1, -1]) {
        const L = s > 0, a = at(pose[5], [s * .33, .02, .22]), off = (L ? p.hl : p.hr) || [.02, -.20, .20], T = (L ? p.wl : p.wr) || at(pose[5], [s * (.33 + off[0]), .02 + off[1], .22 + off[2]]);
        const [e, h] = ik(a, T, .165, .155, dir(pose[5], [s * .9, -.5, -.6]));
        add("limb", limb(a, e, .078), mul3(C.rex, col), mat < 0 ? MAT.scales : mat);
        add("limb", limb(e, h, .062), mul3(C.rex, col), mat < 0 ? MAT.scales : mat);
        const H = hand(e, h, dir(pose[5], (L ? p.palmL : p.palmR) || p.palm || [0, -.6, .6]), s, 1);
        if (o.glove) add("fist", mul(H, trs(0, -.02, 0, 0, 0, 0, 2.7)), o.glove, MAT.leather);
        else add("rexHand", H, col, mat);
    }
    /* ноги */
    for (const s of [1, -1]) {
        const f = (s > 0 ? p.fl : p.fr) || [0, 0, 0, 0], a = at(pose[4], [s * .26, -.06, .04]), tilt = f[3] || 0;
        const foot = [s * (.27 + f[0]) + (p.fly ? hip[0] : 0), f[1] + (p.fly ? hip[1] - S0[4][1] : 0), .02 + f[2] + (p.fly ? hip[2] - S0[4][2] : 0)];
        const F = trs(...foot, tilt, s * .16 + (f[4] || 0), 0), ankle = at(F, [0, .19, -.03]), [k, q] = ik(a, ankle, .47, .46, dir(pose[4], [s * .25, 0, 1]));
        add("ham", limb(a, k, .235, .25), mul3(C.rex, col), mat);
        add("ham", limb(k, q, .150, .150), mul3(C.rex, col), mat);
        const off = V.sub(q, ankle);
        add("rexFoot", mul(trs(...off), F), col, mat);
    }
    /* голова */
    const h = p.head || [0, 0, 0], shake = p.shake ? Math.sin(t * 60) * .03 * p.shake : 0, k = o.headK || 1.06;
    const H = mul(pose[7], trs(0, 0, 0, h[1], h[0] + shake, h[2], k)), head = (n, m, c, mm, x) => add(n, mul(H, m), c, mm, x);
    head("rexHead", ID, col, mat);
    const jaw = clamp(p.jaw || 0), J = mul(H, trs(0, -.05, .10, jaw * .62 + .02)), low = (n, m, c, mm, x) => add(n, mul(J, m), c, mm, x);
    low("rexJaw", ID, col, mat);
    const tg = p.tongue || 0;
    low("ball", box(0, .025 + tg * .02, .34 + tg * .16, .105, .030, .27 + tg * .20, -tg * .12, Math.sin(t * 9) * .10 * tg), mul3(C.tongue, col), MAT.jelly);
    if (tg > .4) low("ball", box(Math.sin(t * 9) * .06, .01, .74 + tg * .10, .085, .024, .15, .35 + Math.sin(t * 13) * .35, 0), mul3(C.tongue, col), MAT.jelly);
    const blink = clamp(p.blink ?? wink(t, seed)), look = p.look || [0, 0], angry = p.angry ?? .35, open = p.open ?? .42;
    for (const s of [1, -1]) {
        const e = [s * .170, .295, .405];
        head("ball", trs(...e, 0, s * .22, 0, .088), o.eye || [.95, .55, .05], MAT.eye, [look[0] - s * .16, look[1], .50, 1]);
        head("lid", trs(...e, lerp(-.95 + (1 - open) * .9, 1.15, blink), s * .22, -s * angry * .55, .094), mul3(C.rex2, col), mat < 0 ? MAT.scales : mat);
    }
    const sh = o.shades;
    if (sh !== undefined && sh !== null) {
        const y = lerp(.505, .335, sh) + Math.sin(sh * Math.PI) * .06, z = lerp(.27, .500, sh), a = lerp(-1.0, .02, sh);
        head("shades", trs(0, y, z, a + (p.shadesTilt || 0), 0, 0, 1.08), W, MAT.gloss, [.25, 0, 0, 0]);
    }
    if (o.hat) o.hat(head);
    if (o.chain) {
        const N = mul(pose[6], trs(0, -.20, .06, .12));
        add("chain", N, W);
        add("@Р", mul(N, box(0, -.40, .400, .15, .15, .10)), C.gold, MAT.metal);
    }
    return { head: mul(root, H), jaw: mul(root, J), chest: mul(root, pose[5]), hips: mul(root, pose[4]), tail: mul(root, pose[0]) };
}
export const mul3 = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

/* ---- Плитка с буквой ----
   p: x y z; squash; lean side twist; hl hr; fl fr; look; blink; sad; mouth. o: col, k — размер, limbs, face */
export function tile(root, ch, p = {}, o = {}) {
    const t = p.t || 0, seed = o.seed || 0, k = o.k || .8, col = o.col || C.ok, legs = o.limbs === false ? 0 : .30, sq = p.squash || 0;
    const B = mul(mul(root, trs(p.x || 0, legs * k + k * .5 + (p.y || 0), p.z || 0, p.lean || 0, p.twist || 0, p.side || 0)), box(0, -sq * k * .5, 0, k * (1 + sq * .35), k * (1 - sq), k * (1 + sq * .35)));
    const add = (n, m, c, mat, x) => put(n, mul(B, m), c, mat, x);
    add("tile", ID, col, o.mat ?? -1, o.x);
    if (ch) add("@" + ch, box(0, -.02, .41, .52, .52, .55), o.ink || C.white, o.inkMat ?? MAT.gloss, o.inkX);
    if (o.back && ch) add("@" + ch, box(0, -.02, -.41, .52, .52, .55, 0, Math.PI), o.ink || C.white, MAT.gloss);
    if (o.face === false) return B;
    const blink = clamp(p.blink ?? wink(t, seed + 1)), look = p.look || [0, 0], big = 1 + (p.fear || 0) * .25;
    for (const s of [1, -1]) {
        const e = [s * .185, .555, .20], r = .165 * big;
        add("ball", trs(...e, 0, s * .06, 0, r), [.06, .06, .08], MAT.eye, [look[0], look[1], .50 - (p.fear || 0) * .16, 0]);
        add("lid", trs(...e, lerp(-.75, 1.25, blink), s * .06, -s * (p.angry || 0) * .5 + s * (p.sad || 0) * .45, r * 1.07), col, MAT.gloss);
    }
    if (!legs) return B;
    const R = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), base = trs(p.x || 0, legs * k + k * .5 + (p.y || 0), p.z || 0, p.lean || 0, p.twist || 0, p.side || 0), skinC = o.arm || C.ink;
    for (const s of [1, -1]) {
        const L = s > 0, off = (L ? p.hl : p.hr) || [.24, -.34, .10], a = at(base, [s * k * .48, -.02 * k, .02]), T = at(base, [s * k * (.48 + off[0]), off[1] * k, off[2] * k]);
        const [e, h] = ik(a, T, .24 * k, .24 * k, dir(base, [s * .5, -.6, -.7]));
        R("limb", limb(a, e, .040 * k), skinC, MAT.cloth);
        R("limb", limb(e, h, .036 * k), skinC, MAT.cloth);
        R(p.fist ? "fist" : "glove", hand(e, h, dir(base, (L ? p.palmL : p.palmR) || p.palm || [0, 0, 1]), s, .95 * k), C.white);
        const f = (L ? p.fl : p.fr) || [0, 0, 0, 0], H = at(base, [s * .20 * k, -.48 * k, 0]), F = trs((p.plant ? 0 : p.x || 0) + s * (.20 + f[0]) * k, (p.fly ? p.y || 0 : 0) + f[1] * k, (p.plant ? 0 : p.z || 0) + f[2] * k, f[3] || 0, s * .15, 0, k * 1.15), [kn, q] = ik(H, at(F, [0, .10, -.03]), .20 * k, .20 * k, dir(base, [s * .3, 0, 1]));
        R("limb", limb(H, kn, .042 * k), skinC, MAT.cloth);
        R("limb", limb(kn, q, .038 * k), skinC, MAT.cloth);
        R("shoe", F, o.shoe || W);
    }
    return B;
}

/* ---- Лопоухий сосед ---- */
export function man(root, p = {}, o = {}) {
    const t = p.t || 0, add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), hip = [p.x || 0, .50 + (p.y || 0), p.z || 0], S = trs(...hip, p.lean || 0, p.twist || 0, p.side || 0);
    if (!o.bust) {
        add("manBody", mul(S, box(0, 0, 0, .95, .52, .95)), o.shirt || C.blue, MAT.stripes, [7, .1, 0, 0]);
        for (const s of [1, -1]) {
            const L = s > 0, off = (L ? p.hl : p.hr) || [.10, -.36, .06], a = at(S, [s * .185, .38, 0]), T = at(S, [s * (.185 + off[0]), .38 + off[1], off[2]]), [e, h] = ik(a, T, .19, .19, dir(S, [s * .8, -.5, -.6]));
            add("limb", limb(a, V.mix(a, e, .75), .072), o.shirt || C.blue, MAT.cloth);
            add("limb", limb(a, e, .045), C.skin, MAT.skin);
            add("limb", limb(e, h, .042), C.skin, MAT.skin);
            const H = hand(e, h, dir(S, (L ? p.palmL : p.palmR) || p.palm || [0, 0, 1]), s, .72);
            if (o.glove) add("fist", mul(H, trs(0, -.02, 0, 0, 0, 0, 1.9)), o.glove, MAT.leather);
            else add(p.fist ? "fist" : "glove", H, C.skin, MAT.skin);
            const f = (L ? p.fl : p.fr) || [0, 0, 0, 0], H2 = at(S, [s * .10, -.02, 0]), F = trs((p.x || 0) + s * (.12 + f[0]), f[1], (p.z || 0) + f[2], f[3] || 0, s * .2, 0, 1.0), [k, q] = ik(H2, at(F, [0, .10, -.03]), .215, .215, dir(S, [s * .2, 0, 1]));
            add("limb", limb(H2, k, .082), o.pants || C.ink, MAT.cloth);
            add("limb", limb(k, q, .074), o.pants || C.ink, MAT.cloth);
            add("shoe", F, o.shoe || [.35, .35, .4]);
        }
    }
    const h = p.head || [0, 0, 0], H = mul(S, o.bust ? trs(0, 0, 0, h[1], h[0], h[2], o.headK || 1) : trs(0, .60, .01, h[1], h[0], h[2], o.headK || 1.05)), head = (n, m, c, mat, x) => add(n, mul(H, m), c, mat, x);
    head("manHead", ID);
    const flap = p.flap || 0, mouth = clamp(p.mouth || 0), blink = clamp(p.blink ?? wink(t, 5)), look = p.look || [0, 0], sad = p.sad || 0, smile = p.smile || 0;
    for (const s of [1, -1]) {
        head("manEar", mul(trs(s * .225, .27, -.02, 0, -s * flap * .7, s * flap * .25), box(0, 0, 0, s, 1, 1)));
        const e = [s * .094, .325, .205];
        head("ball", trs(...e, 0, s * .14, 0, .072), [.10, .28, .50], MAT.eye, [look[0], look[1], .50 - (p.fear || 0) * .2, 0]);
        head("lid", trs(...e, lerp(-.8, 1.2, blink), s * .14, -s * (p.angry || 0) * .45 + s * sad * .4, .0765), C.skin2, MAT.skin);
        head("limb", mul(trs(s * .04, .432 + (p.brow || 0) * .05, .245, 0, 0, -s * (1.45 + sad * .4 - (p.angry || 0) * .45)), box(0, 0, 0, .020, .12, .018)), C.hair, MAT.matte);
    }
    head("manNose", trs(0, .215, .255, 0, 0, 0, 1.15));
    head("hair", trs(0, .60, -.01, 0, Math.sin(t * 3) * .1, 0, 1.1));
    if (mouth > .02) {
        const my = .070 - mouth * .035;
        head("ball", box(0, my, .205, .085 - smile * -.02, .012 + mouth * .062, .055), C.mouth, MAT.gloss);
        head("box", box(0, my + mouth * .048, .245, .10, .022, .020), [.95, .93, .88], MAT.gloss);
        head("ball", box(0, my - mouth * .042, .228, .055, .008 + mouth * .018, .035), C.tongue, MAT.gloss);
    } else head("limb", mul(trs(-.07, .078, .232, 0, 0, -Math.PI / 2), box(0, 0, 0, .012, .14, .012)), C.mouth, MAT.gloss);
    if (o.hat) o.hat(head);
    return { head: mul(root, H), chest: mul(root, S) };
}
