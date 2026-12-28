/* Позы: Рекс, плитки и лопоухий сосед. Все смотрят вдоль +z */
import { TAU, clamp, lerp, smooth, V, M, ID, MAT, C, add3 } from "./math.js";
import { SPINE } from "./cast.js";
import { put, skin, own, plain } from "./scene.js";
import { liveRex, liveTile, liveMan } from "./life.js";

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
    [root, p] = liveRex(root, p, o);
    const t = p.t || 0, seed = o.seed || 0, S0 = SPINE, add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), col = o.tint || W, mat = o.mat ?? -1;
    const hip = add3(S0[4], [p.x || 0, p.y || 0, p.z || 0]), pose = [], step = i => V.sub(S0[i], S0[i - 1]), rest = i => V.sub(S0[i], S0[i + 1]);
    pose[4] = trs(...hip, p.lean || 0, p.twist || 0, p.side || 0);
    const nk = p.neck || [0, 0], br = Math.sin(t * 2.2 + seed) * .012;
    pose[5] = mul(pose[4], trs(...step(5), (p.bend || 0) + br, (p.twist2 || 0), 0));
    pose[6] = mul(pose[5], trs(...step(6), nk[1] * .5 - br, nk[0] * .5, (p.roll || 0) * .5));
    pose[7] = mul(pose[6], trs(...step(7), nk[1] * .5, nk[0] * .5, (p.roll || 0) * .5));
    const tl = p.tail || [0, 0], wag = p.wag ?? .10, w = p.wagT ?? t * 2.4;
    for (let i = 3; i >= 0; i--) pose[i] = mul(pose[i + 1], trs(...rest(i), (p.tailJ ? p.tailJ[i][1] : tl[1]) * .34 + (i === 3 ? -(p.lean || 0) * .8 : 0), (p.tailJ ? p.tailJ[i][0] : tl[0]) * .34 + Math.sin(w - (4 - i) * .75) * wag * (4 - i) * .45, 0));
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
    const blink = clamp(p.blink ?? wink(t, seed)), look = p.look || [0, 0], angry = p.angry ?? -.35, open = p.open ?? .42;
    for (const s of [1, -1]) {
        const e = [s * .170, .295, .405];
        head("ball", trs(...e, 0, s * .22, 0, .088), o.eye || [.95, .55, .05], MAT.eye, [look[0] - s * .16, look[1], .50, 1]);
        head("lid", trs(...e, lerp(-.95 + (1 - open) * .9, 1.15, blink), s * .22, s * angry * .55, .094), mul3(C.rex2, col), mat < 0 ? MAT.scales : mat);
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
        plain(() => add("@Р", mul(N, box(0, -.40, .400, .15, .15, .10)), C.gold, MAT.metal));
    }
    return { head: mul(root, H), jaw: mul(root, J), chest: mul(root, pose[5]), hips: mul(root, pose[4]), tail: mul(root, pose[0]) };
}
export const mul3 = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

/* ---- Плитка с буквой ----
   p: x y z; squash; lean side twist; hl hr; fl fr; look; blink; sad; mouth. o: col, k — размер, limbs, face */
// Плиток столько, сколько букв в слове, поэтому они всегда рисуются в игре поверх видео
export const tile = (root, ch, p, o) => own(() => drawTile(root, ch, p, o));
function drawTile(root, ch, p = {}, o = {}) {
    [root, p] = liveTile(root, p, o);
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
        add("lid", trs(...e, lerp(-.75, 1.25, blink), s * .06, s * ((p.angry || 0) * .5 - (p.sad || 0) * .45), r * 1.07), col, MAT.gloss);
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
    [root, p] = liveMan(root, p, o);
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
        head("lid", trs(...e, lerp(-.8, 1.2, blink), s * .14, s * ((p.angry || 0) * .45 - sad * .4), .0765), C.skin2, MAT.skin);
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

/* ---- Кот ----
   p: walk — фаза шага, step — размах; lie 0…1 — лёг, голова на лапах; sit 0…1; head [поворот, кивок, крен]; tail [вбок, вверх]; wag; mouth 0…1; blink; look; arch — выгнул спину */
export function cat(root, p = {}, o = {}) {
    const t = p.t || 0, a = p.walk || 0, k = p.step ?? 0, lie = p.lie || 0, sit = p.sit || 0, add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), low = lerp(.52, .235, lie) - sit * .06, br = Math.sin(t * (lie > .5 ? 2.0 : 2.6)) * .010;
    const B = trs(0, low + Math.abs(Math.sin(a)) * .018 * k + (p.y || 0), 0, -sit * .62 + Math.sin(a * 2) * .02 * k, Math.sin(a) * .05 * k, Math.cos(a) * .04 * k + (p.roll || 0));
    add("catBody", mul(B, box(0, br, 0, 1 + br, 1 + (p.arch || 0) * .18 + br, 1 - (p.arch || 0) * .10)));
    // Гладкая колбаска: цилиндр и шар на стыке
    const bone = (a, b, r, col = C.cat) => {
        add("tube", limb(a, b, r), col, MAT.cloth);
        add("ball", trs(...a, 0, 0, 0, r), col, MAT.cloth);
        add("ball", trs(...b, 0, 0, 0, r), col, MAT.cloth);
    };
    // лапы: спереди и сзади, накрест
    for (const s of [1, -1]) for (const f of [1, -1]) {
        const q = a + (s * f > 0 ? 0 : Math.PI), up = Math.max(0, -Math.sin(q)) * .15 * k, go = Math.cos(q) * .17 * k, hip = at(B, [s * .125, -.06, f > 0 ? .33 : -.36]);
        const rest = f > 0 ? [s * lerp(.115, .10, lie), 0, lerp(.35, .66, lie) + sit * .05] : [s * lerp(.125, .20, lie), 0, lerp(-.37, -.20, max2(lie, sit))];
        const foot = [rest[0], rest[1] + up + ((f > 0 ? s > 0 ? p.pawL : p.pawR : 0) || 0), rest[2] + go + (f > 0 && s < 0 && p.reach || 0)], ank = [foot[0], foot[1] + lerp(.13, .07, lie), foot[2] - .02], [kn, q2] = lie > .5 ? [V.mix(hip, ank, .5), ank] : ik(hip, ank, .22, .20, [s * .1, 0, f > 0 ? -1 : 1]);
        bone(hip, kn, f > 0 ? .070 : .082);
        bone(kn, q2, .060);
        add("catPaw", trs(foot[0], foot[1], foot[2], Math.max(0, -Math.sin(q)) * .5 * k, 0, 0));
    }
    // хвост: цепочка, каждое звено подхватывает поворот прежнего
    const tl = p.tail || [0, 0], wag = p.wag ?? .22, n = 12;
    let c = at(B, [0, .10, -.50]), pitch = lerp(.55 + tl[1], -.15 + tl[1], lie), yaw = Math.PI + tl[0];
    for (let i = 0; i < n; i++) {
        const u = i / n, l = .085;
        pitch += lerp(.16, .02, lie) * (i < 8 ? 1 : -1.3);
        yaw += Math.sin(t * 2.3 - i * .55) * wag + lie * .26;
        const d = [Math.sin(yaw) * Math.cos(pitch) * l, Math.sin(pitch) * l, Math.cos(yaw) * Math.cos(pitch) * l], e = add3(c, d);
        if (lie > .5) e[1] = Math.max(.06, e[1]);
        bone(c, e, lerp(.064, .052, u), i === n - 1 ? C.cream : i % 3 === 2 ? C.cat2 : C.cat);
        c = e;
    }
    // голова
    const h = p.head || [0, 0, 0], N = at(B, [0, lerp(.24, .06, lie) + (p.arch || 0) * .02, lerp(.52, .60, lie)]), H = mul(trs(...N, 0, 0, 0), trs(0, 0, 0, h[1], h[0], h[2], o.headK || 1)), head = (nm, m, col, mat, x) => add(nm, mul(H, m), col, mat, x);
    head("catHead", ID);
    const blink = clamp(p.blink ?? wink(t, 2)), look = p.look || [0, 0], open = p.open ?? .6, mouth = clamp(p.mouth || 0);
    for (const s of [1, -1]) {
        const e = [s * .112, .178, .222];
        head("ball", trs(...e, 0, s * .20, 0, .080), [.62, .80, .10], MAT.eye, [look[0] - s * .10, look[1], .62, p.scared ? 0 : 1]);
        head("lid", trs(...e, lerp(-1.0 + (1 - open) * 1.0, 1.25, blink), s * .20, s * (p.angry || 0) * -.45, .085), C.cat, MAT.cloth);
        for (let i = -1; i <= 1; i++) head("limb", limb([s * .085, .052 + i * .012, .305], [s * .34, .055 + i * .055 + Math.sin(t * 3 + i) * .006, .235], .0045), C.white, MAT.gloss);
    }
    if (mouth > .02) {
        head("ball", box(0, -.012 - mouth * .035, .272, .048, .010 + mouth * .062, .040), C.mouth, MAT.gloss);
        head("ball", box(0, -.040 - mouth * .055, .285, .030, .008 + mouth * .022, .030), C.tongue, MAT.jelly);
        for (const s of [1, -1]) head("cone", box(s * .030, .022, .312, .010, -.030, .010), C.white, MAT.gloss);
    }
    if (o.hat) o.hat(head);
    return { head: mul(root, H), body: mul(root, B) };
}
const max2 = Math.max;

/* ---- Краб ----
   Ходит боком, вдоль x. p: walk — фаза шага, step — размах; up 0…1 — поднял клешни; open [левая, правая] 0…1; look; blink; y */
export function crab(root, p = {}) {
    const t = p.t || 0, a = p.walk || 0, k = p.step || 0, up = p.up || 0, open = p.open || [.35, .35], add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x);
    const B = trs(0, .34 + Math.abs(Math.sin(a * 2)) * .03 * k + Math.sin(t * 2.4) * .008 + (p.y || 0), 0, 0, Math.sin(a) * .06 * k, Math.sin(a) * .05 * k), bone = (from, to, r) => {
        add("tube", limb(from, to, r), C.crab, MAT.gloss);
        add("ball", trs(...from, 0, 0, 0, r), C.crab, MAT.gloss);
    };
    add("crabBody", B);
    for (const s of [1, -1]) {
        for (let i = 0; i < 3; i++) {                // ножки: колено выше панциря, кончик острый
            const q = a + i * 2.1 + (s > 0 ? 0 : 1.6), z = .20 - i * .19, hip = at(B, [s * .34, -.06, z]), foot = [s * (.74 + i * .03) + Math.cos(q) * .10 * k, Math.max(0, Math.sin(q)) * .13 * k, z * 1.7], knee = [(hip[0] + foot[0]) / 2 + s * .05, .40, (hip[2] + foot[2]) / 2];
            bone(hip, knee, .040);
            bone(knee, V.mix(knee, foot, .55), .034);
            add("cone", limb(V.mix(knee, foot, .5), foot, .036), C.crab, MAT.gloss);
        }
        const o = clamp(s > 0 ? open[0] : open[1]), hip = at(B, [s * .36, .02, .20]), elbow = add3(hip, [s * lerp(.26, .24, up), lerp(-.02, .18, up), .16]), wrist = add3(elbow, [s * lerp(-.10, .02, up), lerp(.02, .20, up), lerp(.16, .06, up)]);
        bone(hip, elbow, .058);
        bone(elbow, wrist, .054);
        // Вторая клешня — та же, повёрнутая: спереди и сзади она одинаковая
        const H = mul(trs(...wrist, lerp(.75, .05, up), 0, s * lerp(.55, -.15, up) + Math.sin(t * 3 + s) * .05), trs(0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0, .92));
        add("crabClaw", H);
        add("crabThumb", mul(H, trs(-.06, .30, 0, 0, 0, o * .75)));
        const e = at(B, [s * .13, .40 + Math.sin(t * 2 + s) * .008, .17]), look = p.look || [0, 0];
        bone(at(B, [s * .12, .14, .15]), e, .032);
        add("ball", trs(...add3(e, [0, .05, .01]), 0, s * .10, 0, .095), [.92, .92, .88], MAT.eye, [look[0] - s * .08, look[1], .42, 0]);
        add("lid", trs(...add3(e, [0, .05, .01]), lerp(-1.0, 1.25, clamp(p.blink ?? wink(t, 5))), s * .10, s * -.25, .101), C.crab, MAT.gloss);
    }
    return { body: mul(root, B) };
}

/* ---- Коробка с сюрпризом: крышка отлетает, наружу выскакивает голова Рекса на пружине ----
   Начало координат — середина дна. p: lid — секунд с тех пор, как сорвало крышку; pop 0…1; sway [вбок, вперёд]; jaw; squash */
export function present(root, p = {}) {
    const t = p.t || 0, sq = p.squash || 0, add = (n, m, c, mat, x) => put(n, mul(root, m), c, mat, x), w = 1 + sq * .35, h = .80 * (1 - sq), lid = p.lid || 0, pop = p.pop || 0;
    if (p.fine) add("giftBox", box(0, 0, 0, w, h / .80, w));
    else {
        add("box", box(0, h / 2, 0, w, h, w), C.red, MAT.gloss);
        add("box", box(0, h / 2, 0, w * .22, h * 1.006, w * 1.02), C.yellow, MAT.gloss);
        add("box", box(0, h / 2, 0, w * 1.02, h * 1.006, w * .22), C.yellow, MAT.gloss);
    }
    // Крышка с бантом
    const L = trs(lid * 1.1, h + .10 + lid * 5.2 - lid * lid * 5, -lid * .6, lid * 5, lid * 3, -lid * 7), top = (n, m, c, mat) => add(n, mul(L, m), c, mat);
    if (p.fine) top("giftLid", box(0, 0, 0, w, 1, w));
    else {
        top("box", box(0, 0, 0, w * 1.14, .22, w * 1.14), C.red, MAT.gloss);
        top("box", box(0, .004, 0, w * .22, .226, w * 1.16), C.yellow, MAT.gloss);
        top("box", box(0, .004, 0, w * 1.16, .226, w * .22), C.yellow, MAT.gloss);
        top("ball", box(0, .19, 0, .10, .09, .10), C.yellow, MAT.gloss);
        for (const s of [1, -1]) top("ball", box(s * .20, .24, 0, .20, .115, .13, 0, 0, s * .45), C.yellow, MAT.gloss);
    }
    if (pop <= .02) return;
    // Пружина: кольца от дна до шеи, верхние уходят вбок вместе с головой
    const [sx, sz] = p.sway || [0, 0], len = 1.15 * pop, n = 9, lean = u => [sx * u * u * 1.5, h * .35 + len * u, sz * u * u * 1.5];
    for (let i = 0; i <= n; i++) add("hoop", box(...lean(i / n), .20, .34, .20, sz * i / n, 0, -sx * i / n * 1.4 + .16), C.steel, MAT.metal);
    const H = trs(...lean(1.04), sz * 1.2 - .06, 0, -sx * 1.5, .98), head = (nm, m, col, mat, x) => add(nm, mul(H, m), col, mat, x), J = trs(0, -.05, .10, clamp(p.jaw ?? .4) * .62);
    head("rexHead", ID);
    head("rexJaw", J);
    head("ball", mul(J, box(0, .035, .46, .105, .030, .36, -.10, Math.sin(t * 9) * .14)), C.tongue, MAT.jelly);
    for (const s of [1, -1]) {
        head("ball", trs(s * .170, .295, .405, 0, s * .22, 0, .096), [.95, .55, .05], MAT.eye, [-s * .16, 0, .42, 1]);
        head("lid", trs(s * .170, .295, .405, -.95, s * .22, 0, .100), C.rex2, MAT.scales);
    }
}
