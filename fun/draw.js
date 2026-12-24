/* =========================================================================
   Рисовалка мультиков: персонажи и эффекты на canvas.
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
    const inQ = p => p * p;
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

    /* ---- Глаза и рот: в единицах размера головы s ---- */
    function face(g, s, mood, t, talk = 0) {
        const eye = s * 0.13, gap = s * 0.19;
        g.lineCap = "round";
        g.lineJoin = "round";
        const blink = mood === "happy" && (t % 2.3) < 0.1;
        [-1, 1].forEach(k => {
            const x = k * gap;
            if (mood === "dead") {
                g.beginPath();
                g.moveTo(x - eye * .7, -eye * .7);
                g.lineTo(x + eye * .7, eye * .7);
                g.moveTo(x + eye * .7, -eye * .7);
                g.lineTo(x - eye * .7, eye * .7);
                paint(g, null, INK, s * .06);
                return;
            }
            if (mood === "laugh" || mood === "sleep" || blink) {
                g.beginPath();
                g.arc(x, mood === "sleep" ? -eye * .3 : eye * .3, eye * .8, mood === "sleep" ? 0.2 : Math.PI + .2, mood === "sleep" ? Math.PI - .2 : -0.2);
                paint(g, null, INK, s * .055);
                return;
            }
            const big = mood === "scared" ? 1.35 : 1;
            circle(g, x, 0, eye * big);
            paint(g, "#fff", INK, s * .035);
            const jitter = mood === "scared" ? Math.sin(t * 40 + k) * eye * .12 : 0;
            circle(g, x + jitter + (mood === "side" ? eye * .45 : 0), mood === "up" ? -eye * .45 : eye * .1, eye * (mood === "scared" ? .3 : .52));
            paint(g, INK);
            if (mood === "angry" || mood === "evil") {
                g.beginPath();
                g.moveTo(x - k * eye * 1.1, -eye * .55);
                g.lineTo(x + k * eye * 1.2, -eye * 1.5);
                paint(g, null, INK, s * .07);
            }
        });
        g.beginPath();
        const my = s * .24;
        if (mood === "scared") {
            circle(g, 0, my + s * .03, s * .1, s * (.09 + .03 * Math.sin(t * 30)));
            paint(g, "#5b1830", INK, s * .035);
        } else if (mood === "laugh" || talk) {
            const open = s * (.07 + .07 * Math.abs(Math.sin(t * 20)));
            g.moveTo(-s * .17, my - s * .04);
            g.quadraticCurveTo(0, my + open * 2.4, s * .17, my - s * .04);
            g.closePath();
            paint(g, "#5b1830", INK, s * .035);
        } else if (mood === "dead" || mood === "sad" || mood === "angry") {
            g.arc(0, my + s * .1, s * .11, Math.PI + .3, -.3);
            paint(g, null, INK, s * .05);
        } else {
            g.arc(0, my - s * .08, s * .13, .3, Math.PI - .3);
            paint(g, null, INK, s * .05);
        }
        if (mood === "sad" || mood === "scared") {
            const p = (t * 1.4) % 1;
            circle(g, gap * 1.7, -eye + p * s * .35, s * .045, s * .065);
            paint(g, `rgba(120,200,255,${1 - p})`);
        }
    }

    /* ---- Буква-персонаж. (x, y) — точка между ступнями ---- */
    function guy(g, o) {
        const s = o.s, h = s * 1.3, t = o.t || 0;
        at(g, o.x, o.y, o.rot || 0, (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, () => {
            g.lineCap = "round";
            g.lineJoin = "round";
            const leg = o.legs === undefined ? s * .3 : o.legs * s;
            const step = o.walk ? Math.sin(o.walk) : 0;
            [-1, 1].forEach(k => {
                const kick = o.kick ? Math.max(0, k * o.kick) : 0;
                const fx = k * s * .24 + k * step * s * .18 + k * kick * s * .5, fy = -Math.max(0, k * step) * s * .16 - kick * s * .2;
                g.beginPath();
                g.moveTo(k * s * .2, -leg);
                g.lineTo(fx, fy);
                paint(g, null, INK, s * .08);
                circle(g, fx + k * s * .05, fy, s * .13, s * .07);
                paint(g, "#e8564f", INK, s * .035);
            });
            g.translate(0, -leg);
            const arms = o.arms || [.6, .6];
            [-1, 1].forEach((k, i) => {
                const a = arms[i];
                const hx = k * (s * .5 + Math.cos(a) * s * .36), hy = -h * .45 + Math.sin(a) * s * .36;
                g.beginPath();
                g.moveTo(k * s * .46, -h * .45);
                g.quadraticCurveTo(k * s * .62, -h * .45 + Math.sin(a) * s * .05, hx, hy);
                paint(g, null, INK, s * .08);
                circle(g, hx, hy, s * .085);
                paint(g, "#fff", INK, s * .035);
            });
            box(g, -s / 2, -h, s, h, s * .2);
            paint(g, o.col || COL[0], INK, s * .06);
            box(g, -s * .42, -h + s * .07, s * .84, s * .13, s * .07);
            paint(g, "rgba(255,255,255,.28)");
            at(g, 0, -h * .74, 0, 1, 1, () => face(g, s, o.mood || "happy", t, o.talk));
            if (o.ch) {
                g.fillStyle = INK;
                const short = /й/i.test(o.ch); // чтобы галочка над «Й» не пряталась во рту
                g.font = `800 ${s * (short ? .44 : .56)}px ${FONT}`;
                g.textAlign = "center";
                g.textBaseline = "middle";
                // Отражённый персонаж не должен показывать букву зеркально
                at(g, 0, -h * .235, 0, o.flip ? -1 : 1, 1, () => g.fillText(o.ch.toUpperCase(), 0, s * (short ? .1 : .03)));
            }
            if (o.hat) hat(g, o.hat, 0, -h, s, t);
        });
    }

    function hat(g, kind, x, y, s, t = 0) {
        at(g, x, y, 0, 1, 1, () => {
            g.lineJoin = "round";
            const w = s * .04;
            if (kind === "ushanka") {
                [-1, 1].forEach(k => {
                    box(g, k * s * .5 - s * .1, -s * .08, s * .2, s * .5, s * .1);
                    paint(g, "#7a4a2b", INK, w);
                });
                box(g, -s * .5, -s * .3, s, s * .4, s * .16);
                paint(g, "#94603a", INK, w);
                box(g, -s * .3, -s * .24, s * .6, s * .28, s * .08);
                paint(g, "#6b3f24", INK, w);
                star(g, 0, -s * .1, s * .1, 5, .45);
                paint(g, "#ff4b3e", INK, w * .6);
            } else if (kind === "cop") {
                g.beginPath();
                g.moveTo(-s * .38, -s * .02);
                g.quadraticCurveTo(-s * .62, -s * .42, 0, -s * .46);
                g.quadraticCurveTo(s * .62, -s * .42, s * .38, -s * .02);
                g.closePath();
                paint(g, "#2c4a8c", INK, w);
                box(g, -s * .42, -s * .12, s * .84, s * .13, s * .05);
                paint(g, "#16264a", INK, w);
                star(g, 0, -s * .25, s * .1, 6, .5);
                paint(g, "#ffd54a", INK, w * .6);
            } else if (kind === "crown") {
                g.beginPath();
                g.moveTo(-s * .36, 0);
                [[-.42, -.36], [-.18, -.16], [0, -.46], [.18, -.16], [.42, -.36], [.36, 0]].forEach(([a, b]) => g.lineTo(a * s, b * s));
                g.closePath();
                paint(g, "#ffd54a", INK, w);
            } else if (kind === "top") {
                box(g, -s * .5, -s * .1, s, s * .12, s * .04);
                paint(g, "#222", INK, w);
                box(g, -s * .3, -s * .56, s * .6, s * .5, s * .04);
                paint(g, "#222", INK, w);
                g.fillStyle = "#7b2333";
                g.fillRect(-s * .29, -s * .2, s * .58, s * .1);
            }
        });
    }

    /* ---- Гусь. (x, y) — точка между лапами, смотрит вправо ---- */
    function goose(g, o) {
        const s = o.s, t = o.t || 0, open = o.beak || 0, w = s * .035;
        at(g, o.x, o.y, o.rot || 0, (o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1, () => {
            g.lineCap = "round";
            g.lineJoin = "round";
            const step = o.walk ? Math.sin(o.walk) : 0;
            if (o.legs !== false) [-1, 1].forEach(k => {
                const fx = k * s * .12 + k * step * s * .2, fy = -Math.max(0, k * step) * s * .13;
                g.beginPath();
                g.moveTo(k * s * .1, -s * .35);
                g.lineTo(fx, fy);
                paint(g, null, INK, s * .085);
                paint(g, null, "#ff9d2e", s * .05);
                g.beginPath();
                g.moveTo(fx - s * .04, fy);
                g.lineTo(fx + s * .2, fy + s * .02);
                g.lineTo(fx + s * .1, fy - s * .08);
                g.closePath();
                paint(g, "#ff9d2e", INK, w);
            });
            const lean = o.lean || 0;
            const hx = s * (.44 + lean * .35), hy = -s * (1.42 - Math.abs(lean) * .25) + (o.bob || 0) * s;
            const neck = () => {
                g.beginPath();
                g.moveTo(s * .26, -s * .62);
                g.bezierCurveTo(s * .55, -s * .8, s * (.12 + lean * .2), -s * 1.1, hx - s * .02, hy);
            };
            const body = () => {
                g.beginPath();
                g.moveTo(-s * .72, -s * .78);
                g.quadraticCurveTo(-s * .5, -s * .68, -s * .3, -s * .8);
                g.bezierCurveTo(s * .1, -s * .98, s * .5, -s * .8, s * .42, -s * .48);
                g.bezierCurveTo(s * .34, -s * .18, -s * .3, -s * .16, -s * .48, -s * .42);
                g.closePath();
            };
            neck();
            paint(g, null, INK, s * .25 + w * 2);
            body();
            paint(g, null, INK, w * 2);
            circle(g, hx, hy, s * .17);
            paint(g, null, INK, w * 2);
            neck();
            paint(g, null, "#fff", s * .25);
            body();
            paint(g, o.shirt || "#fff");
            circle(g, hx, hy, s * .17);
            paint(g, "#fff");
            // Крыло
            at(g, -s * .02, -s * .62, o.wing || 0, 1, 1, () => {
                g.beginPath();
                g.moveTo(s * .14, -s * .06);
                g.quadraticCurveTo(-s * .2, -s * .26, -s * .5, -s * .02);
                g.quadraticCurveTo(-s * .36, s * .06, -s * .34, s * .1);
                g.quadraticCurveTo(-s * .05, s * .24, s * .14, -s * .06);
                paint(g, o.shirt ? "#fff" : "#e9edf3", INK, w);
            });
            // Клюв
            at(g, hx + s * .12, hy + s * .02, 0, 1, 1, () => {
                [-1, 1].forEach(k => at(g, 0, 0, k * open * .5, 1, 1, () => {
                    g.beginPath();
                    g.moveTo(0, k > 0 ? s * .01 : -s * .1);
                    g.quadraticCurveTo(s * .2, k * s * .06 - s * .02, s * .34, 0);
                    g.lineTo(0, k > 0 ? s * .1 : s * .01);
                    g.closePath();
                    paint(g, k > 0 ? "#f07f1b" : "#ff9d2e", INK, w);
                }));
            });
            if (o.mood === "dead" || o.mood === "cry") {
                g.beginPath();
                g.moveTo(hx - s * .02, hy - s * .1);
                g.lineTo(hx + s * .08, hy);
                g.moveTo(hx + s * .08, hy - s * .1);
                g.lineTo(hx - s * .02, hy);
                paint(g, null, INK, s * .035);
            } else {
                circle(g, hx + s * .04, hy - s * .05, s * .055);
                paint(g, "#fff", INK, s * .02);
                circle(g, hx + s * .055, hy - s * .05, s * .028);
                paint(g, INK);
                if (o.mood !== "calm") {
                    g.beginPath();
                    g.moveTo(hx - s * .06, hy - s * .15);
                    g.lineTo(hx + s * .13, hy - s * .09);
                    paint(g, null, INK, s * .035);
                }
            }
            if (o.glasses !== undefined) glasses(g, hx + s * .03, hy - s * .04 - o.glasses * s, s * .3);
            if (o.hat) hat(g, o.hat, hx - s * .01, hy - s * .13, s * .36, t);
        });
    }

    // Пиксельные очки
    function glasses(g, x, y, s) {
        g.fillStyle = "#0b0b10";
        const p = s / 10;
        [[-6, -2, 14, 1.4], [-4, -1, 5, 3], [2, -1, 5, 3], [-3, 2, 3, 1], [3, 2, 3, 1]].forEach(([a, b, c, d]) =>
            g.fillRect(x + a * p, y + b * p, c * p, d * p));
        g.fillStyle = "#fff";
        [[-3, 0], [-2, -1], [3, 0], [4, -1]].forEach(([a, b]) => g.fillRect(x + a * p, y + b * p, p, p));
    }

    function star(g, x, y, r, n, inner, rot = 0) {
        g.beginPath();
        for (let i = 0; i < n * 2; i++) {
            const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r;
            g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        g.closePath();
    }

    function ball(g, x, y, r, rot, evil, t = 0) {
        at(g, x, y, 0, 1, 1, () => {
            const grad = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
            grad.addColorStop(0, "#ffb3f4");
            grad.addColorStop(.35, "#c13bd8");
            grad.addColorStop(1, "#3c126e");
            circle(g, 0, 0, r);
            paint(g, grad, INK, r * .07);
            g.save();
            circle(g, 0, 0, r * .95);
            g.clip();
            g.rotate(rot);
            g.strokeStyle = "rgba(120,240,255,.5)";
            g.lineWidth = r * .14;
            [-.5, .1, .7].forEach(k => {
                g.beginPath();
                g.moveTo(-r, k * r);
                g.bezierCurveTo(-r * .3, (k - .6) * r, r * .3, (k + .6) * r, r, k * r);
                g.stroke();
            });
            if (!evil) [[0, -.3], [.24, -.12], [-.02, .02]].forEach(([a, b]) => {
                circle(g, a * r, b * r, r * .1);
                paint(g, INK);
            });
            g.restore();
            if (evil) at(g, 0, -r * .1, 0, 1, 1, () => face(g, r * 1.5, "evil", t, 1));
        });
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

    // Ковёр боулинга из девяностых
    function carpet(g, W, H, u, shift = 0) {
        g.fillStyle = "#1b1040";
        g.fillRect(0, 0, W, H);
        const r = rng(42), n = Math.round(W * H / (u * u * 150));
        g.lineCap = "round";
        for (let i = 0; i < n; i++) {
            const x = (r() * W + shift * (i % 3 + 1)) % W, y = r() * H, a = r() * TAU, c = ["#ff3fa4", "#28e0d4", "#ffd83d", "#8b5cff", "#ff7a2f"][i % 5];
            at(g, x, y, a, 1, 1, () => {
                g.beginPath();
                if (i % 3 === 0) {
                    g.moveTo(-3 * u, 0);
                    g.quadraticCurveTo(-1.5 * u, -3 * u, 0, 0);
                    g.quadraticCurveTo(1.5 * u, 3 * u, 3 * u, 0);
                    paint(g, null, c, u * .7);
                } else if (i % 3 === 1) {
                    star(g, 0, 0, 2.2 * u, 3, .5);
                    paint(g, null, c, u * .5);
                } else {
                    circle(g, 0, 0, u * .8);
                    paint(g, c);
                }
            });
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
        INK, COL, FONT, TAU, clamp, seg, lerp, inQ, outC, outBack, elastic, bounce, rng, at, box, circle, paint,
        face, guy, hat, goose, glasses, star, ball, burst, boom, rays, carpet, title, label
    };
})();
