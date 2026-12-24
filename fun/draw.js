/* =========================================================================
   Рисовалка плоских приколов: взрывы, надписи и маленький Рекс на canvas.
   Всё зависит только от времени t, поэтому любой кадр можно нарисовать отдельно.
   ========================================================================= */
(function () {
    "use strict";

    const INK = "#17111f";
    const COL = ["#69b265", "#dcb64c", "#f0817b", "#6fb7e8", "#c58af0", "#ff9d4d", "#5fd6c0"];
    const FONT = '"Rubik", system-ui, sans-serif';
    const TAU = Math.PI * 2;

    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const seg = (t, a, b) => clamp((t - a) / (b - a)); // доля пути от a до b
    const lerp = (a, b, p) => a + (b - a) * p;
    const outC = p => 1 - Math.pow(1 - p, 3);
    const outBack = p => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
    const elastic = p => p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -9 * p) * Math.sin((p * 9 - 0.75) * TAU / 3) + 1;
    const bounce = p => {
        if (p < 1 / 2.75) return 7.56 * p * p;
        if (p < 2 / 2.75) return 7.56 * (p -= 1.5 / 2.75) * p + 0.75;
        if (p < 2.5 / 2.75) return 7.56 * (p -= 2.25 / 2.75) * p + 0.9375;
        return 7.56 * (p -= 2.625 / 2.75) * p + 0.984;
    };

    // Одинаковые «случайные» числа для одного и того же номера
    function rng(seed) {
        let a = seed * 7919 + 13;
        return () => {
            a = a + 0x6D2B79F5 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    function at(g, x, y, rot, sx, sy, fn) {
        g.save();
        g.translate(x, y);
        if (rot) g.rotate(rot);
        g.scale(sx, sy === undefined ? sx : sy);
        fn();
        g.restore();
    }

    function box(g, x, y, w, h, r) {
        g.beginPath();
        if (g.roundRect) g.roundRect(x, y, w, h, r);
        else g.rect(x, y, w, h); // старые браузеры
    }

    function circle(g, x, y, r, ry) {
        g.beginPath();
        g.ellipse(x, y, Math.max(0, r), Math.max(0, ry === undefined ? r : ry), 0, 0, TAU);
    }

    function paint(g, fill, line, width) {
        if (fill) {
            g.fillStyle = fill;
            g.fill();
        }
        if (line) {
            g.strokeStyle = line;
            g.lineWidth = width;
            g.stroke();
        }
    }

    /* ---- Рекс по плечи: выглядывает из головы. (x, y) — основание шеи, смотрит вправо ---- */
    function rex(g, o) {
        const s = o.s, open = o.open || 0, w = s * .05, skin = "#46a34f", dark = "#23703a";
        at(g, o.x, o.y, o.rot || 0, 1, 1, () => {
            g.lineJoin = "round";
            [[-.40, -.34], [-.42, -.62], [-.36, -.90], [-.20, -1.12]].forEach(([x, y], i) => { // шипы
                g.beginPath();
                g.moveTo(x * s + s * .12, y * s - s * .12);
                g.lineTo(x * s - s * .12, y * s - s * (.04 + i * .04));
                g.lineTo(x * s + s * .10, y * s + s * .10);
                paint(g, "#f79a1c", INK, w);
            });
            g.beginPath();
            g.moveTo(-s * .32, 0);
            g.quadraticCurveTo(-s * .40, -s * .60, -s * .24, -s * .90);
            g.lineTo(s * .18, -s * .66);
            g.quadraticCurveTo(s * .14, -s * .30, s * .26, 0);
            g.closePath();
            paint(g, skin, INK, w);
            at(g, -s * .02, -s * .74, open * .55, 1, 1, () => {
                box(g, 0, -s * .02, s * .62, s * .20, s * .09);
                paint(g, dark, INK, w);
            });
            box(g, -s * .30, -s * 1.18, s * .58, s * .50, s * .20);
            paint(g, skin, INK, w);
            box(g, 0, -s * 1.02, s * .68, s * .32, s * .13);
            paint(g, skin, INK, w);
            box(g, -s * .20, -s * 1.10, s * .40, s * .34, s * .12);
            paint(g, skin);
            for (let i = 0; i < 5; i++) { // зубы
                g.beginPath();
                g.moveTo(s * (.14 + i * .10), -s * .71);
                g.lineTo(s * (.19 + i * .10), -s * .60);
                g.lineTo(s * (.24 + i * .10), -s * .71);
                paint(g, "#fff", INK, w * .5);
            }
            circle(g, s * .58, -s * .93, s * .035);
            paint(g, INK);
            box(g, -s * .10, -s * 1.10, s * .46, s * .17, s * .05); // чёрные очки
            paint(g, "#0b0b10");
            g.fillStyle = "#0b0b10";
            g.fillRect(-s * .30, -s * 1.06, s * .24, s * .05);
            g.fillStyle = "rgba(255,255,255,.85)";
            g.fillRect(-s * .03, -s * 1.07, s * .10, s * .035);
        });
    }

    function star(g, x, y, r, n, inner, rot = 0) {
        g.beginPath();
        for (let i = 0; i < n * 2; i++) {
            const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r;
            g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        g.closePath();
    }

    /* ---- Эффекты ---- */
    function burst(g, seed, n, x, y, t, o = {}) {
        if (t < 0) return;
        const r = rng(seed), life = o.life || 1.4, grav = o.grav === undefined ? 1 : o.grav, u = o.u || 5;
        for (let i = 0; i < n; i++) {
            const a = o.dir === undefined ? r() * TAU : o.dir + (r() - .5) * (o.spread || 1);
            const v = (o.speed || 60) * u * (.35 + r() * .65), l = life * (.5 + r() * .5);
            const size = (o.size || 1.6) * u * (.5 + r()), spin = r() * 12 - 6, col = (o.cols || COL)[i % (o.cols || COL).length];
            const p = t / l;
            if (p >= 1) continue;
            const drag = (1 - Math.exp(-2.2 * t)) / 2.2;
            const px = x + Math.cos(a) * v * drag, py = y + Math.sin(a) * v * drag + grav * 60 * u * t * t * .5;
            g.globalAlpha = 1 - p * p;
            at(g, px, py, spin * t, 1, o.flat ? Math.cos(spin * 2 * t) : 1, () => {
                if (o.emoji) {
                    g.font = `${size * 2}px sans-serif`;
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText(o.emoji, 0, 0);
                } else if (o.round) {
                    circle(g, 0, 0, size * (o.grow ? 1 + p * 2 : 1 - p * .6));
                    paint(g, col);
                } else {
                    g.fillStyle = col;
                    g.fillRect(-size / 2, -size / 2, size, size * 1.4);
                }
            });
        }
        g.globalAlpha = 1;
    }

    // Комиксный взрыв: p от 0 до 1
    function boom(g, seed, x, y, r, p) {
        if (p <= 0 || p >= 1) return;
        const rand = rng(seed), grow = outC(clamp(p * 2.6)), fade = 1 - seg(p, .55, 1);
        for (let i = 0; i < 18; i++) {
            const a = rand() * TAU, d = r * (.4 + rand() * .9) * outC(p), q = r * (.2 + rand() * .25) * (1 - p * .5);
            circle(g, x + Math.cos(a) * d, y + Math.sin(a) * d - p * r * .3, q);
            paint(g, `rgba(${70 + i * 3},${58 + i * 3},${80 + i * 3},${.75 * fade})`);
        }
        g.globalAlpha = fade;
        [["#e2342b", 1], ["#ff8a1f", .78], ["#ffd83d", .56], ["#fffbe8", .32]].forEach(([c, k], i) => {
            star(g, x, y, r * k * grow, 13, .62 + .05 * i, rand() * 2 + p * (i % 2 ? .5 : -.5));
            paint(g, c, i ? null : INK, r * .03);
        });
        g.globalAlpha = 1;
        circle(g, x, y, r * 2.4 * outC(p));
        paint(g, null, `rgba(255,255,255,${.7 * (1 - p)})`, r * .08 * (1 - p));
    }

    function rays(g, W, H, x, y, a, b, rot, n = 14) {
        g.fillStyle = a;
        g.fillRect(0, 0, W, H);
        g.fillStyle = b;
        const R = Math.hypot(W, H);
        for (let i = 0; i < n; i++) {
            const q = rot + i * TAU / n;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R);
            g.lineTo(x + Math.cos(q + Math.PI / n) * R, y + Math.sin(q + Math.PI / n) * R);
            g.fill();
        }
    }

    /* ---- Надпись с толщиной; p — появление от 0 до 1 ---- */
    function title(g, text, x, y, maxW, size, p, o = {}) {
        if (p <= 0) return;
        g.font = `900 ${size}px ${FONT}`;
        const k = Math.min(1, maxW / g.measureText(text).width);
        at(g, x, y, (o.rot || 0) + (1 - clamp(p)) * .4, k * (o.flat ? 1 : elastic(p)), undefined, () => {
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.lineJoin = "round";
            const depth = Math.round(size * .1);
            g.strokeStyle = INK;
            g.lineWidth = size * .16;
            g.strokeText(text, 0, 0);
            g.strokeText(text, 0, depth);
            g.fillStyle = o.side || "#a3231c";
            for (let i = depth; i > 0; i -= 2) g.fillText(text, 0, i);
            const grad = g.createLinearGradient(0, -size * .45, 0, size * .4);
            (o.cols || ["#fffbe0", "#ffd83d", "#ff7a2f"]).forEach((c, i, all) => grad.addColorStop(i / Math.max(1, all.length - 1), c));
            g.fillStyle = grad;
            g.fillText(text, 0, 0);
        });
    }

    // Табличка с обычным текстом
    function label(g, text, x, y, maxW, size, o = {}) {
        g.font = `700 ${size}px ${FONT}`;
        const w = g.measureText(text).width, k = Math.min(1, maxW / (w + size * 1.4));
        at(g, x, y, o.rot || 0, k * (o.scale === undefined ? 1 : o.scale), undefined, () => {
            box(g, -w / 2 - size * .7, -size * .85, w + size * 1.4, size * 1.7, size * .4);
            paint(g, o.bg || "#fff", INK, size * .14);
            g.fillStyle = o.color || INK;
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText(text, 0, size * .05);
        });
    }

    window.FunDraw = {
        INK, FONT, TAU, clamp, seg, lerp, outC, outBack, elastic, bounce, rng, at, box, circle, paint,
        rex, burst, boom, rays, title, label
    };
})();
