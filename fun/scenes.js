/* =========================================================================
   Мультики. draw(g, e) рисует кадр для времени e.t, cues — звуки по секундам.
   e.u — единица длины: в ширину экрана всегда помещается не меньше 100u.
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound;
    const { INK, COL, TAU, clamp, seg, lerp, inQ, outC, outBack, elastic, bounce } = D;

    // Буквы слова в ряд: размер и место каждой
    function row(e, big = 13) {
        const n = e.chars.length, s = Math.min(big * e.u, 88 * e.u / (n * 1.3));
        return e.chars.map((ch, i) => ({
            ch, i, s, t: e.t + i * .37,
            x: e.cx + (i - (n - 1) / 2) * s * 1.3,
            col: COL[i % COL.length]
        }));
    }

    function shake(g, e, power, from, dur) {
        const p = seg(e.t, from, from + dur);
        if (p <= 0 || p >= 1) return;
        const k = power * e.u * (1 - p);
        g.translate(Math.sin(e.t * 71) * k, Math.cos(e.t * 83) * k);
    }

    function sky(g, e, a, b) {
        const q = g.createLinearGradient(0, 0, 0, e.H);
        q.addColorStop(0, a);
        q.addColorStop(1, b);
        g.fillStyle = q;
        g.fillRect(-e.W, -e.H, e.W * 3, e.H * 3);
    }

    function lane(g, e, horizon) {
        const { W, H, cx, u } = e;
        D.carpet(g, W, H, u);
        g.fillStyle = "#0d0820";
        g.fillRect(-W, -u * 40, W * 3, horizon + u * 40);
        const poly = (a, b, c) => {
            g.beginPath();
            g.moveTo(cx - a, horizon);
            g.lineTo(cx + a, horizon);
            g.lineTo(cx + b, H * 1.05);
            g.lineTo(cx - b, H * 1.05);
            g.closePath();
            D.paint(g, c, INK, u * .6);
        };
        poly(25 * u, 74 * u, "#3a3350"); // жёлоб
        const wood = g.createLinearGradient(0, horizon, 0, H);
        wood.addColorStop(0, "#c98a45");
        wood.addColorStop(1, "#f0bd74");
        poly(20 * u, 58 * u, wood);
        g.strokeStyle = "rgba(110,60,20,.35)";
        g.lineWidth = u * .35;
        for (let i = -4; i <= 4; i++) {
            g.beginPath();
            g.moveTo(cx + i * 4.4 * u, horizon);
            g.lineTo(cx + i * 12.8 * u, H * 1.05);
            g.stroke();
        }
        for (let i = -2; i <= 2; i++) {
            const y = lerp(horizon, H, .55 + Math.abs(i) * .05), k = lerp(20, 58, .55);
            g.beginPath();
            g.moveTo(cx + i * k * u * .3, y - 4 * u);
            g.lineTo(cx + i * k * u * .3 + 2 * u, y + 2 * u);
            g.lineTo(cx + i * k * u * .3 - 2 * u, y + 2 * u);
            D.paint(g, "#a3231c");
        }
    }

    function moon(g, e, x, y, r, hit) {
        D.circle(g, x, y, r);
        D.paint(g, "#fff2b8", INK, r * .04);
        [[-.5, -.4, .16], [.55, .3, .2], [-.2, .62, .13], [.3, -.62, .1]].forEach(([a, b, c]) => {
            D.circle(g, x + a * r, y + b * r, c * r);
            D.paint(g, "#e6d28a");
        });
        D.at(g, x, y - r * .1, 0, 1, 1, () => D.face(g, r * 1.3, hit ? "dead" : e.t > 2.9 ? "scared" : "happy", e.t));
    }

    const SCENES = {
        /* ---------------- СТРАЙК ---------------- */
        strike: {
            name: "Страйк", kind: "win", T: 5.6,
            cues: [
                [.05, () => A.whistling()], [.75, () => A.honk(1)], [1, () => A.roll(1.25)], [1.75, () => A.gasp()],
                [2.3, () => A.scream()], [2.85, () => { A.boom(1.2); A.crash(); }],
                [3.1, () => A.say("Страйк!", .5)], [3.2, () => A.fanfare()], [3.3, () => A.cheer(2.2)], [4.5, () => A.honk(3, 1.2)]
            ],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e;
                if (t < 1.05) { // гусь бросает шар
                    D.rays(g, W, H, cx, cy, "#ff3fa4", "#ff6fbd", t * .5);
                    const p = seg(t, .55, .85), s = 46 * u;
                    D.goose(g, { x: cx - 16 * u + p * 12 * u, y: cy + 54 * u, s, t, walk: t < .55 ? t * 16 : 0, shirt: "#28c6bd", lean: p * .7, beak: p, wing: lerp(.5, -1.6, p), hat: "ushanka" });
                    if (p < 1) D.ball(g, lerp(cx - 34 * u, cx + 42 * u, p), cy + lerp(28, 32, p) * u, 10 * u, t * 9);
                    D.title(g, "НА-А-А!", cx, cy - 48 * u, 80 * u, 19 * u, seg(t, .6, 1.1));
                    return;
                }
                const hz = H * .34;
                if (t < 2.3) { // дорожка
                    g.save();
                    lane(g, e, hz);
                    const p = inQ(seg(t, 1.05, 2.3)), n = e.chars.length, s = Math.min(6.4 * u, 38 * u / n);
                    e.chars.forEach((ch, i) => D.guy(g, {
                        x: cx + (i - (n - 1) / 2) * s * 1.2, y: hz + 5 * u + (i % 2) * 2 * u, s, ch, col: COL[i % 7], t: t + i,
                        mood: "scared", arms: [-1.2 + Math.sin(t * 22 + i) * .4, -1.2 - Math.sin(t * 22 + i) * .4], legs: .25
                    }));
                    const y = lerp(H + 6 * u, hz + 9 * u, p), k = lerp(22, 6, p);
                    D.ball(g, cx + Math.sin(p * 7) * 6 * u * (1 - p), y - k * u * .6, k * u, t * 15, true, t);
                    g.restore();
                    return;
                }
                if (t < 2.85) { // лица крупно, тень растёт
                    const p = seg(t, 2.3, 2.85);
                    sky(g, e, "#2a1552", "#d1345b");
                    row(e, 24).slice(0, 7).forEach(o => D.guy(g, {
                        ...o, s: o.s * (1 + p * .25), y: cy + 26 * u, mood: "scared", arms: [-1.3, -1.3], rot: Math.sin(t * 45 + o.i) * .04
                    }));
                    D.circle(g, cx, cy + 10 * u, inQ(p) * Math.max(W, H) * .75);
                    D.paint(g, `rgba(20,5,40,${.15 + p * .75})`);
                    D.title(g, "ОЙ", cx, cy - 34 * u, 60 * u, 22 * u, 1, { flat: true, cols: ["#fff", "#cfe8ff"], side: "#31437a" });
                    return;
                }
                g.save();
                shake(g, e, 4, 2.85, .8);
                D.rays(g, W, H, cx, cy, "#ff7a2f", "#ffb52e", t * .35, 16);
                D.boom(g, 5, cx, cy, 46 * u, seg(t, 2.85, 4));
                D.burst(g, 9, 46, cx, cy, t - 2.85, { u, speed: 130, life: 2.4, size: 2.4, flat: true });
                const q = t - 2.85, rand = D.rng(e.chars.length + 3);
                row(e, 15).forEach(o => {
                    const a = -Math.PI / 2 + (o.i - (e.chars.length - 1) / 2) * .5 + rand() * .2, v = 75 + rand() * 35, spin = (rand() - .5) * 14;
                    D.guy(g, { ...o, x: cx + Math.cos(a) * v * u * q, y: cy + 14 * u + Math.sin(a) * v * u * q + 70 * u * q * q, rot: spin * q, s: o.s * (1 + q * .7), mood: "scared", arms: [-1.4, -1.4] });
                });
                D.title(g, "СТРАЙК!", cx, cy - 10 * u + Math.sin(t * 5) * u, Math.min(W * .94, 150 * u), 34 * u, seg(t, 3.05, 3.9), { rot: -.08 });
                const gp = outBack(seg(t, 3.8, 4.3));
                D.goose(g, { x: cx - 26 * u, y: cy + 104 * u - gp * 44 * u, s: 34 * u, t, beak: t > 4.4 ? .5 + .5 * Math.sin(t * 26) : .1, wing: -1 + Math.sin(t * 18) * .5, shirt: "#28c6bd", glasses: 0 });
                D.label(g, e.tries === 1 ? "С ОДНОГО БРОСКА!" : `Бросков: ${e.tries}`, cx + 12 * u, cy + 26 * u, 70 * u, 6.5 * u, { scale: outBack(seg(t, 4, 4.4)), rot: .05 });
                g.restore();
            }
        },

        /* ---------------- ПРИСЯДКА ---------------- */
        dance: {
            name: "Гусь-гармонист", kind: "win", T: 6.4,
            cues: [[0, () => A.korobeiniki()], [.15, () => A.honk(1)], [2.4, () => A.honk(1, 1.2)], [4.3, () => A.cheer(2)], [4.9, () => A.say("Пляшем!", .7, 1.2)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, beat = t * 196 / 60, floor = cy + 10 * u;
                sky(g, e, "#2b0f57", "#7a1f8a");
                // лучи прожекторов
                for (let i = 0; i < 6; i++) {
                    const a = Math.PI / 2 + Math.sin(t * .9 + i * 1.3) * .9;
                    g.beginPath();
                    g.moveTo(cx, cy - 62 * u);
                    g.lineTo(cx + Math.cos(a - .09) * H * 1.4, cy - 62 * u + Math.sin(a - .09) * H * 1.4);
                    g.lineTo(cx + Math.cos(a + .09) * H * 1.4, cy - 62 * u + Math.sin(a + .09) * H * 1.4);
                    D.paint(g, ["#ff3fa433", "#28e0d433", "#ffd83d33"][i % 3]);
                }
                // танцпол
                const rows = 5, floors = [0, 1, 2, 3].map(() => new Path2D());
                for (let r = 0; r < rows; r++) {
                    const y0 = lerp(floor, H, inQ(r / rows)), y1 = lerp(floor, H, inQ((r + 1) / rows)), k0 = 1 + inQ(r / rows) * 1.6, k1 = 1 + inQ((r + 1) / rows) * 1.6;
                    const w = 11 * u, half = Math.min(12, Math.ceil(W / 2 / (w * k0)));
                    for (let c = -half; c < half; c++) {
                        const tile = floors[Math.abs(c * 3 + r * 5 + Math.floor(beat / 2)) % 4];
                        tile.moveTo(cx + c * w * k0, y0);
                        tile.lineTo(cx + (c + 1) * w * k0, y0);
                        tile.lineTo(cx + (c + 1) * w * k1, y1);
                        tile.lineTo(cx + c * w * k1, y1);
                        tile.closePath();
                    }
                }
                // Плитки одного цвета рисуем разом: так быстрее
                ["#ff3fa4", "#28c6d4", "#ffc83d", "#6a3df0"].forEach((c, i) => {
                    g.fillStyle = c;
                    g.fill(floors[i]);
                });
                // зеркальный шар
                g.fillStyle = INK;
                g.fillRect(cx - u * .4, cy - H, u * .8, H - 70 * u);
                D.circle(g, cx, cy - 62 * u, 10 * u);
                D.paint(g, "#cfd8ff", INK, u * .8);
                g.save();
                D.circle(g, cx, cy - 62 * u, 9.5 * u);
                g.clip();
                for (let i = -5; i < 6; i++) for (let j = -5; j < 5; j++) {
                    g.fillStyle = ["#fff", "#9fb0ff", "#ffb3f4", "#7fe9ff"][Math.abs(i * 7 + j * 3 + Math.floor(t * 5)) % 4];
                    g.fillRect(cx + (((i * 2.2 + t * 4) % 24.2 + 24.2) % 24.2 - 12.1) * u, cy - 62 * u + j * 2.2 * u, 1.8 * u, 1.8 * u);
                }
                g.restore();
                // гусь с гармошкой
                const sq = Math.sin(beat * Math.PI) * 3.5 * u, gx = cx - 3 * u, gy = floor + 6 * u;
                D.goose(g, { x: gx, y: gy, s: 40 * u, t, hat: "ushanka", shirt: "#e8453c", beak: Math.abs(Math.sin(beat * Math.PI)) * .8, bob: Math.abs(Math.sin(beat * Math.PI)) * .06, wing: Math.sin(beat * Math.PI) * .5 });
                const ax = gx + 4 * u, ay = gy - 21 * u, half = 9 * u + sq;
                for (let i = 0; i < 9; i++) {
                    g.fillStyle = i % 2 ? "#f4e2c0" : "#c23a2e";
                    g.fillRect(ax - half + i * half * 2 / 9, ay - 6 * u, half * 2 / 9 + 1, 12 * u);
                }
                [-1, 1].forEach(k => {
                    D.box(g, ax + k * half - 2.6 * u, ay - 7.5 * u, 5.2 * u, 15 * u, u);
                    D.paint(g, "#2c4a8c", INK, u * .7);
                    for (let i = 0; i < 4; i++) {
                        D.circle(g, ax + k * half, ay + (i - 1.5) * 3 * u, u * .7);
                        D.paint(g, "#ffd83d");
                    }
                });
                // буквы вприсядку
                const jump = seg(t, 5.1, 5.7), up = Math.sin(jump * Math.PI) * 26 * u;
                row(e, 13).forEach(o => {
                    const ph = Math.sin(beat * Math.PI + o.i * Math.PI);
                    D.guy(g, {
                        ...o, y: cy + 44 * u - up + (o.i % 2) * u, legs: jump > 0 && jump < 1 ? .35 : .12, kick: ph, sy: 1 - Math.abs(ph) * .06,
                        rot: jump > 0 && jump < 1 ? jump * TAU : ph * .06, mood: "laugh", hat: "ushanka", arms: jump > 0 && jump < 1 ? [-1.2, -1.2] : [.2, .2]
                    });
                });
                D.title(g, "ЭХ, ХОРОШО!", cx, cy + 56 * u, 94 * u, 14 * u, seg(t, .7, 1.5), { rot: Math.sin(beat * Math.PI) * .03 });
            }
        },

        /* ---------------- ОГРАБЛЕНИЕ ---------------- */
        heist: {
            name: "Гусь стырил слово", kind: "win", T: 5.8,
            cues: [[0, () => A.cancan()], [.3, () => A.siren(3.3)], [1.1, () => A.honk(2)], [2.5, () => A.honk(1)], [3.95, () => { A.stop(); A.boing(); }],
                [4.35, () => { A.honk(4, .75); A.boom(.5); }]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, ground = cy + 34 * u;
                if (t > 4.25) { // морда крупно
                    g.save();
                    shake(g, e, 3, 4.35, 1.2);
                    D.rays(g, W, H, cx, cy, "#e2342b", "#ff5a3c", t * 1.2, 18);
                    const p = elastic(seg(t, 4.25, 4.9));
                    D.goose(g, { x: cx - 66 * u, y: cy + 196 * u, s: 130 * u * p, t, beak: .55 + .45 * Math.sin(t * 26), mood: "angry", bob: Math.sin(t * 26) * .01 });
                    D.title(g, "ГА-ГА-ГА!", cx, cy - 48 * u, 94 * u, 24 * u, seg(t, 4.4, 5), { rot: Math.sin(t * 30) * .03 });
                    g.restore();
                    return;
                }
                const run = Math.min(t, 3.9), v = 95 * u * run;
                sky(g, e, "#0b1238", "#3a2a72");
                D.circle(g, cx + 32 * u, cy - 56 * u, 9 * u);
                D.paint(g, "#fff2b8");
                [[.35, "#161c48", 34, 62], [.8, "#222a63", 26, 40]].forEach(([k, c, w, h], layer) => {
                    const step = w * u, off = (v * k) % step, first = Math.floor(v * k / step);
                    for (let i = -1; i < W / step + 2; i++) {
                        const r = D.rng(first + i + layer * 500), hh = (h * .55 + r() * h * .7) * u, x = i * step - off;
                        g.fillStyle = c;
                        g.fillRect(x, ground - hh, step * .92, hh);
                        for (let a = 0; a < 3; a++) for (let b = 0; b < hh / (9 * u) - 1; b++) if (r() > .5) {
                            g.fillStyle = "#ffd83d99";
                            g.fillRect(x + (4 + a * 8) * u, ground - hh + (4 + b * 9) * u, 3 * u, 4 * u);
                        }
                    }
                });
                g.fillStyle = "#3d3a52";
                g.fillRect(0, ground, W, H);
                g.fillStyle = "#f4f0ff";
                for (let i = -1; i < W / (22 * u) + 1; i++) g.fillRect(i * 22 * u - v % (22 * u), ground + 14 * u, 12 * u, 2 * u);
                const bob = Math.abs(Math.sin(run * 17)) * 3 * u, gx = cx + 15 * u, gy = ground + 6 * u - bob;
                // мешок со словом
                D.at(g, gx - 31 * u, gy - 21 * u, Math.sin(run * 17) * .08, 1, 1, () => {
                    D.circle(g, 0, 0, 19 * u, 16 * u);
                    D.paint(g, "#a9774a", INK, u);
                    D.box(g, -6 * u, -21 * u, 12 * u, 7 * u, 2 * u);
                    D.paint(g, "#8a5c36", INK, u);
                    const n = e.chars.length, s = Math.min(8 * u, 32 * u / n);
                    e.chars.forEach((ch, i) => D.guy(g, { x: (i - (n - 1) / 2) * s * 1.12, y: 8 * u - (i % 2) * 2 * u, s, ch, col: COL[i % 7], t: t + i, mood: "scared", legs: .02, arms: [-1.3, -1.3] }));
                });
                D.goose(g, { x: gx, y: gy, s: 32 * u, t, walk: t < 3.9 ? run * 24 : 0, lean: t < 3.9 ? .5 : 0, beak: t > 1 && t < 1.6 || t > 2.4 && t < 2.8 ? .9 : .1, wing: -.4 + Math.sin(run * 24) * .3 });
                // погоня
                const px = cx - 74 * u + seg(t, .3, 3.4) * 34 * u, blue = Math.floor(t * 2.5) % 2;
                ["Х", "Э"].forEach((ch, i) => {
                    const x = px - i * 17 * u, y = ground + 8 * u - Math.abs(Math.sin(run * 14 + i)) * 4 * u;
                    D.guy(g, { x, y, s: 14 * u, ch, col: "#7fa8ff", t: t + i, mood: "angry", talk: 1, walk: run * 22 + i, hat: "cop", arms: [-.8, -.3] });
                });
                D.circle(g, px, ground - 20 * u, 30 * u);
                D.paint(g, blue ? "rgba(60,110,255,.18)" : "rgba(255,60,70,.18)");
                if (t < 3.9) for (let i = 0; i < 5; i++) {
                    const p = (run * 3 + i / 5) % 1;
                    D.circle(g, gx - 12 * u - p * 24 * u, ground + 6 * u - p * 5 * u, (2 + p * 4) * u);
                    D.paint(g, `rgba(230,225,255,${.5 * (1 - p)})`);
                }
                D.title(g, "ГУСЬ СТЫРИЛ СЛОВО", cx, cy - 34 * u, 94 * u, 14 * u, seg(t, .5, 1.2), { cols: ["#fff", "#9fe8ff", "#4aa8ff"], side: "#26306e" });
                if (t > 3.9) D.title(g, "?", gx + 14 * u, gy - 58 * u, 30 * u, 12 * u, seg(t, 3.92, 4.1));
            }
        },

        /* ---------------- РАКЕТА ---------------- */
        rocket: {
            name: "Гуськосмос", kind: "win", T: 6,
            cues: [[.1, () => A.tick()], [.5, () => A.tick()], [.9, () => A.tick(true)], [.12, () => A.say("Поехали!", .6)], [1.2, () => { A.boom(.7); A.rocket(1.9); }],
                [2.6, () => A.whistleUp(.9)], [3.55, () => { A.boom(1.1); A.boing(); }], [4.1, () => A.laugh(6, .6)], [4.4, () => A.fanfare()], [5, () => A.honk(2)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e;
                const ship = (x, y, k, rot, fire) => D.at(g, x, y, rot, k, k, () => {
                    if (fire) for (let i = 0; i < 3; i++) {
                        const l = (30 - i * 8 + Math.sin(t * 50 + i) * 5) * u;
                        g.beginPath();
                        g.moveTo((-9 + i * 2.5) * u, 34 * u);
                        g.quadraticCurveTo(0, 34 * u + l * 1.7, (9 - i * 2.5) * u, 34 * u);
                        D.paint(g, ["#ff5a1f", "#ffb52e", "#fffbe0"][i]);
                    }
                    [-1, 1].forEach(q => {
                        g.beginPath();
                        g.moveTo(q * 12 * u, 10 * u);
                        g.quadraticCurveTo(q * 26 * u, 20 * u, q * 22 * u, 38 * u);
                        g.lineTo(q * 10 * u, 32 * u);
                        D.paint(g, "#e2342b", INK, u);
                    });
                    g.beginPath();
                    g.moveTo(0, -50 * u);
                    g.bezierCurveTo(22 * u, -26 * u, 16 * u, 18 * u, 11 * u, 34 * u);
                    g.lineTo(-11 * u, 34 * u);
                    g.bezierCurveTo(-16 * u, 18 * u, -22 * u, -26 * u, 0, -50 * u);
                    D.paint(g, "#eef2ff", INK, u * 1.2);
                    D.circle(g, 0, -18 * u, 9 * u);
                    D.paint(g, "#9fe8ff", INK, u * 1.2);
                    g.save();
                    D.circle(g, 0, -18 * u, 8.5 * u);
                    g.clip();
                    D.goose(g, { x: -8 * u, y: 9 * u, s: 18 * u, t, beak: .3 + .3 * Math.sin(t * 20) });
                    g.restore();
                    const n = e.chars.length, s = Math.min(6.2 * u, 34 * u / n);
                    e.chars.forEach((ch, i) => {
                        D.box(g, -s / 2, -5 * u + i * s * 1.08, s, s, s * .2);
                        D.paint(g, COL[i % 7], INK, s * .07);
                        g.fillStyle = INK;
                        g.font = `800 ${s * .7}px ${D.FONT}`;
                        g.textAlign = "center";
                        g.textBaseline = "middle";
                        g.fillText(ch.toUpperCase(), 0, -5 * u + i * s * 1.08 + s * .54);
                    });
                });
                if (t < 2.5) {
                    g.save();
                    const lift = inQ(seg(t, 1.25, 2.5));
                    if (t > 1.2) shake(g, e, 2.4, 1.2, 2.2);
                    sky(g, e, "#4aa8ff", "#cdeeff");
                    [[-34, -50, 1], [28, -66, .8], [40, -20, 1.1]].forEach(([a, b, k]) => [0, 6, -6].forEach((d, i) => {
                        D.circle(g, cx + (a + d) * u, cy + (b + lift * 90) * u, (i ? 5 : 7) * u * k);
                        D.paint(g, "#fff");
                    }));
                    g.fillStyle = "#4c9a52";
                    g.fillRect(-W, cy + 44 * u, W * 3, H * 2);
                    g.fillStyle = "#7b8296";
                    g.fillRect(cx - 34 * u, cy + 40 * u, 68 * u, 8 * u);
                    ship(cx, cy + 4 * u - lift * H * 1.1, 1, t > 1.2 ? Math.sin(t * 40) * .012 : 0, t > 1.2);
                    if (t > 1.2) for (let i = 0; i < 26; i++) {
                        const p = ((t - 1.2) * 1.1 + i / 26) % 1, k = i % 2 ? 1 : -1;
                        D.circle(g, cx + k * p * (30 + i * 1.6) * u, cy + (42 - Math.sin(p * 3) * 8) * u, (4 + p * 11) * u);
                        D.paint(g, `rgba(245,245,255,${.9 * (1 - p)})`);
                    }
                    if (t < 1.25) {
                        const k = Math.floor(t / .42);
                        D.title(g, ["3", "2", "1"][Math.min(2, k)], cx + 32 * u, cy - 30 * u, 40 * u, 40 * u, (t % .42) / .42);
                    } else D.title(g, "ПОЕХАЛИ!", cx, cy + 58 * u, 92 * u, 20 * u, seg(t, 1.3, 1.9));
                    g.restore();
                    return;
                }
                sky(g, e, "#060a24", "#26124f");
                const r = D.rng(8);
                for (let i = 0; i < 90; i++) {
                    D.circle(g, r() * W, r() * H, (.2 + r() * .4) * u);
                    D.paint(g, `rgba(255,255,255,${.4 + .6 * Math.abs(Math.sin(t * 2 + i))})`);
                }
                g.save();
                shake(g, e, 4, 3.55, .7);
                const mx = cx + 12 * u, my = cy - 8 * u, hit = t > 3.55, sq = hit ? 1 + Math.sin((t - 3.55) * 22) * .1 * Math.exp(-(t - 3.55) * 3) : 1;
                D.at(g, mx, my, 0, sq, 2 - sq, () => moon(g, e, 0, 0, 32 * u, hit));
                if (!hit) {
                    const p = inQ(seg(t, 2.5, 3.55));
                    ship(lerp(cx - 60 * u, mx - 14 * u, p), lerp(cy + 90 * u, my + 6 * u, p), lerp(.9, .5, p), .62, true);
                } else {
                    ship(mx - 10 * u, my + 2 * u, .5, .62, false);
                    D.boom(g, 3, mx - 8 * u, my, 26 * u, seg(t, 3.55, 4.5));
                    D.burst(g, 4, 34, mx, my, t - 3.55, { u, speed: 110, grav: .1, life: 2.4 });
                    row(e, 12).forEach(o => {
                        const a = t * .8 + o.i * TAU / e.chars.length, k = outBack(seg(t, 3.7, 4.4));
                        D.guy(g, { ...o, s: 11 * u, x: mx + Math.cos(a) * 46 * u * k, y: my + 10 * u + Math.sin(a) * 40 * u * k, rot: Math.sin(t * 2 + o.i) * .5, mood: "laugh", arms: [-1, -1], legs: .25 });
                    });
                    D.title(g, "ГУСЬКОСМОС", cx, cy + 48 * u, 94 * u, 20 * u, seg(t, 4, 4.8), { cols: ["#fff", "#9fe8ff", "#6a7dff"], side: "#26306e" });
                }
                g.restore();
            }
        },

        /* ---------------- БОМБА: угадано с последней попытки ---------------- */
        bomb: {
            name: "Сапёр", kind: "win", T: 5.9,
            cues: [[0, () => A.heart()], [.2, () => A.tick()], [.7, () => A.heart()], [.9, () => A.tick()], [1.4, () => { A.heart(); A.honk(1); }], [1.7, () => A.tick()],
                [2.1, () => A.heart()], [2.4, () => A.tick(true)], [2.75, () => A.snip()], [3.6, () => A.puff()], [4.3, () => A.laugh(6)], [4.5, () => A.cheer(1.4)], [4.6, () => A.say("На тоненького!", .7)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, cut = t > 2.75, calm = t > 3.6;
                if (calm) D.rays(g, W, H, cx, cy, "#3fae6a", "#5cc983", t * .3);
                else sky(g, e, "#2a0a12", "#7c1626");
                if (!calm) {
                    const a = .12 + .1 * Math.sin(t * 7);
                    g.fillStyle = `rgba(255,50,40,${a})`;
                    g.fillRect(0, 0, W, H);
                }
                const bx = cx - 14 * u, by = cy + 12 * u;
                // бомба
                [-1, 0, 1].forEach(i => {
                    D.box(g, bx - 26 * u, by + (i * 9 - 4.5) * u, 52 * u, 9 * u, 3 * u);
                    D.paint(g, "#d8392f", INK, u);
                });
                g.font = `900 6px ${D.FONT}`;
                D.box(g, bx - 15 * u, by - 9 * u, 30 * u, 17 * u, 2 * u);
                D.paint(g, "#1c2026", INK, u);
                g.fillStyle = calm ? "#69e08a" : "#ff4b3e";
                g.font = `800 ${10 * u}px ${D.FONT}`;
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillText(calm ? "ОЙ" : cut ? "0:01" : "0:0" + Math.max(1, 4 - Math.floor(t / .75 + .3)), bx, by);
                [["#ffd83d", 0], ["#4aa8ff", 1], ["#69e08a", 2]].forEach(([c, i]) => {
                    const y = by + (-20 - i * 5) * u;
                    g.lineCap = "round";
                    [[-20, -3], [3, 20]].forEach(([a, b], part) => {
                        g.beginPath();
                        g.moveTo(bx + (part ? b : a) * u, by - 13 * u);
                        g.quadraticCurveTo(bx + (part ? b : a) * u, y, bx + (cut && i === 0 ? (part ? 6 : -6) : 0) * u, y + (cut && i === 0 ? 5 * u : 0));
                        D.paint(g, null, INK, 2.4 * u);
                        D.paint(g, null, c, 1.5 * u);
                    });
                });
                // первая буква с кусачками
                const o = row(e, 26)[0], sx = cx + 24 * u;
                D.guy(g, { ...o, s: 25 * u, x: sx, y: cy + 38 * u, mood: calm ? "laugh" : "scared", arms: calm ? [-1.2, -1.2] : [-.5 + Math.sin(t * 30) * .03, .5] });
                const snip = cut ? 0 : .35 + .1 * Math.sin(t * 8);
                if (!calm) D.at(g, bx + 6 * u, by - 20 * u, .25, 1, 1, () => [-1, 1].forEach(k => D.at(g, 0, 0, k * snip, 1, 1, () => {
                    D.box(g, -8 * u, -u, 12 * u, 2 * u, u);
                    D.paint(g, "#dfe6f2", INK, u * .5);
                    D.circle(g, 8 * u, k * 1.5 * u, 3.4 * u);
                    D.paint(g, null, "#ff7a2f", 1.8 * u);
                })));
                // остальные буквы прячутся за спиной
                const rest = e.chars.slice(1), s = Math.min(10 * u, 88 * u / (rest.length * 1.25));
                rest.forEach((ch, i) => D.guy(g, {
                    x: cx + (i - (rest.length - 1) / 2) * s * 1.25, y: cy + 58 * u - (calm ? Math.abs(Math.sin(t * 9 + i)) * 7 * u : 0), s, ch, col: COL[(i + 1) % 7], t: t + i,
                    mood: calm ? "laugh" : "scared", arms: calm ? [-1.2, -1.2] : [-1, -1]
                }));
                // гусь-советчик
                const gp = outBack(seg(t, 1, 1.4)) * (1 - seg(t, 3.4, 3.6));
                if (gp > 0) {
                    D.goose(g, { x: cx - 44 * u, y: cy + 22 * u - gp * 36 * u, s: 27 * u, t, beak: t < 2.3 ? .4 + .4 * Math.sin(t * 24) : .05, hat: "top" });
                    if (t > 1.3 && t < 2.8) D.label(g, "РЕЖЬ ЖЁЛТЫЙ!", cx + 12 * u, cy - 56 * u, 74 * u, 6.5 * u, { rot: -.04, scale: outBack(seg(t, 1.3, 1.6)) });
                }
                if (cut && !calm) D.label(g, "…", cx, cy - 46 * u, 60 * u, 9 * u);
                if (calm) {
                    const p = seg(t, 3.6, 4.6);
                    for (let i = 0; i < 6; i++) {
                        D.circle(g, bx + (i * 4 - 10) * u, by - (12 + p * 30 + i % 3 * 4) * u, (3 + p * 6) * u);
                        D.paint(g, `rgba(190,230,140,${.8 * (1 - p)})`);
                    }
                    if (p < 1) D.label(g, "пук", bx, by - (24 + p * 14) * u, 40 * u, 7 * u, { rot: -.1, scale: outBack(clamp(p * 5)) });
                    D.burst(g, 12, 40, cx, cy - 40 * u, t - 4.3, { u, speed: 70, life: 2 });
                    D.title(g, "НА ТОНЕНЬКОГО!", cx, cy - 46 * u, 96 * u, 18 * u, seg(t, 4.3, 5));
                }
            }
        },

        /* ---------------- АРЕСТ: угадано с первой попытки ---------------- */
        arrest: {
            name: "Полиция слов", kind: "win", T: 6,
            cues: [[0, () => A.siren(1.8)], [.2, () => A.honk(2, .8)], [.35, () => A.say("Стоять! Полиция слов!", .4)], [2, () => A.shutter()], [3, () => A.shutter()], [3.4, () => A.womp()], [4.7, () => A.honk(3, .8)], [5, () => A.laugh(5)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e;
                if (t < 1.8) {
                    const side = .5 + .5 * Math.sin(t * 9);
                    sky(g, e, "#10142e", "#1c2450");
                    [[0, `rgba(255,50,60,${side * .55})`], [W, `rgba(60,110,255,${(1 - side) * .55})`]].forEach(([x, c]) => {
                        const q = g.createRadialGradient(x, cy, 0, x, cy, Math.max(W * .8, 60 * u));
                        q.addColorStop(0, c);
                        q.addColorStop(1, "rgba(0,0,0,0)");
                        g.fillStyle = q;
                        g.fillRect(0, 0, W, H);
                    });
                    const p = outBack(seg(t, 0, .4));
                    D.goose(g, { x: lerp(-50 * u, cx - 20 * u, p), y: cy + 54 * u, s: 54 * u, t, beak: t > .15 ? .5 + .5 * Math.sin(t * 24) : 0, hat: "cop", wing: -1.2 });
                    row(e, 9).forEach(o => D.guy(g, { ...o, s: Math.min(o.s, 9 * u), x: cx + 28 * u + (o.i % 2) * 12 * u, y: cy + (-10 + o.i * 10) * u, mood: "scared", arms: [-1.4, -1.4] }));
                    D.title(g, "СТОЯТЬ!", cx, cy - 55 * u, 84 * u, 18 * u, seg(t, .35, .9), { cols: ["#fff", "#9fc3ff", "#3f6fff"], side: "#1a2a66" });
                    return;
                }
                // фото в профиль и анфас на фоне линейки
                sky(g, e, "#cfc9b8", "#a8a190");
                g.textAlign = "left";
                g.textBaseline = "middle";
                for (let i = 0; i < 9; i++) {
                    const y = cy + (34 - i * 11) * u;
                    g.fillStyle = "rgba(40,36,30,.35)";
                    g.fillRect(0, y, W, u * .5);
                    g.fillStyle = "rgba(40,36,30,.6)";
                    g.font = `700 ${4 * u}px ${D.FONT}`;
                    g.fillText(`${(i + 1) * 20} см`, cx - 48 * u, y - 3 * u);
                }
                const turned = t > 3, hop = Math.sin(seg(t, 3, 3.25) * Math.PI) * 5 * u;
                row(e, 13).forEach(o => D.guy(g, { ...o, y: cy + 26 * u - hop, mood: turned ? "side" : "sad", flip: turned, arms: [.9, .9] }));
                D.box(g, cx - 40 * u, cy + 24 * u, 80 * u, 20 * u, 2 * u);
                D.paint(g, "#1c1c22", INK, u);
                g.fillStyle = "#fff";
                g.textAlign = "center";
                g.font = `800 ${6 * u}px ${D.FONT}`;
                g.fillText("СТАТЬЯ 1: УГАДАНО", cx, cy + 30 * u);
                g.fillText("С ПЕРВОЙ ПОПЫТКИ", cx, cy + 38 * u);
                const gp = outBack(seg(t, 4.4, 4.8));
                D.goose(g, { x: cx + 120 * u - gp * 88 * u, y: cy + 68 * u, s: 34 * u, t, flip: true, hat: "cop", beak: t > 4.7 ? .5 + .5 * Math.sin(t * 24) : 0 });
                D.title(g, "ПОДОЗРИТЕЛЬНО…", cx, cy - 58 * u, 94 * u, 17 * u, seg(t, 3.5, 4.2), { cols: ["#fff", "#ffe9a0", "#ffb52e"] });
                const flash = Math.max(1 - seg(t, 2, 2.35), t > 3 ? 1 - seg(t, 3, 3.3) : 0) * (t >= 2 ? 1 : 0);
                if (flash > 0) {
                    g.fillStyle = `rgba(255,255,255,${flash * .8})`;
                    g.fillRect(0, 0, W, H);
                }
            }
        },

        /* ---------------- ЧЕМПИОН: выигран матч ---------------- */
        champion: {
            name: "Чемпион", kind: "win", T: 7,
            cues: [[0, () => A.fanfare()], [.2, () => A.cheer(3)], [.6, () => A.firework()], [1.3, () => A.firework()], [1.5, () => A.say("Чемпион! Чемпион!", .6)], [2.1, () => A.firework()],
                [2.9, () => A.whistleDown(.9)], [3.8, () => { A.boom(.8); A.honk(1, .6); }], [4.3, () => A.womp()], [5.3, () => A.cancan()], [5.4, () => A.cheer(1.5)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, base = cy + 46 * u;
                g.save();
                shake(g, e, 4, 3.8, .7);
                D.rays(g, W, H, cx, cy - 10 * u, "#4a1a8c", "#6a2bbd", t * .25, 18);
                [[-30, -40, .6], [32, -52, 1.3], [-8, -60, 2.1], [30, -30, 5], [-34, -24, 5.5]].forEach(([a, b, s], i) =>
                    D.burst(g, 60 + i, 34, cx + a * u, cy + b * u, t - s - .38, { u, speed: 70, grav: .35, life: 1.6, size: 1.2, cols: [COL[i], "#fff", COL[(i + 3) % 7]] }));
                [[-30, 16, "2"], [30, 11, "3"], [0, 26, "1"]].forEach(([x, h, n]) => {
                    D.box(g, cx + (x - 15) * u, base - h * u, 30 * u, H, u);
                    D.paint(g, n === "1" ? "#ffd83d" : "#d9dcea", INK, u);
                    g.fillStyle = INK;
                    g.font = `900 ${12 * u}px ${D.FONT}`;
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText(n, cx + x * u, base - (h - 9) * u);
                });
                const hit = t > 3.8, cp = inQ(seg(t, 2.95, 3.8));
                D.goose(g, { x: cx - 4 * u, y: base - 26 * u, s: 32 * u, t, sy: hit ? .28 + .05 * Math.sin(t * 9) : 1, sx: hit ? 1.4 : 1, beak: hit ? .3 : t > .2 ? .4 + .4 * Math.sin(t * 12) : 0, wing: -1 + Math.sin(t * 12) * .4, hat: hit ? null : "crown", mood: hit ? "dead" : "calm" });
                if (t > 2.95) D.at(g, cx, lerp(cy - H, base - 38 * u, cp), hit ? Math.sin(t * 6) * .02 : 0, 1, 1, () => { // кубок
                    [-1, 1].forEach(k => {
                        D.circle(g, k * 15 * u, -30 * u, 8 * u, 9 * u);
                        D.paint(g, null, INK, 5 * u);
                        D.paint(g, null, "#ffc21f", 3 * u);
                    });
                    g.beginPath();
                    g.moveTo(-17 * u, -44 * u);
                    g.quadraticCurveTo(-16 * u, -12 * u, -3 * u, -10 * u);
                    g.lineTo(-3 * u, -4 * u);
                    g.lineTo(-12 * u, 2 * u);
                    g.lineTo(12 * u, 2 * u);
                    g.lineTo(3 * u, -4 * u);
                    g.lineTo(3 * u, -10 * u);
                    g.quadraticCurveTo(16 * u, -12 * u, 17 * u, -44 * u);
                    g.closePath();
                    D.paint(g, "#ffd83d", INK, u * 1.2);
                    D.star(g, 0, -29 * u, 8 * u, 5, .45);
                    D.paint(g, "#fff6c9", INK, u * .6);
                });
                row(e, 8).forEach(o => D.guy(g, { ...o, y: cy + 63 * u - Math.abs(Math.sin(t * 7 + o.i)) * 5 * u, mood: hit && t < 4.8 ? "scared" : "laugh", arms: [-1.2, -1.2] }));
                D.title(g, "ЧЕМПИОН!", cx, cy - 50 * u, Math.min(W * .94, 130 * u), 28 * u, seg(t, .5, 1.3), { rot: Math.sin(t * 2) * .03 });
                if (t > 4.5) D.label(g, "гусь в порядке", cx, cy + 31 * u, 60 * u, 5.5 * u, { rot: .05, scale: outBack(seg(t, 4.5, 4.8)) });
                g.restore();
            }
        },

        /* ---------------- ЖЁЛОБ ---------------- */
        gutter: {
            name: "Мимо кассы", kind: "lose", T: 5.4,
            cues: [[0, () => A.roll(2.1)], [.9, () => A.gasp()], [2.1, () => A.whistleDown(.7)], [2.8, () => A.bonk()], [2.95, () => A.laugh(9, 1.3)], [3.2, () => A.laugh(8, 1)], [3.3, () => A.womp()], [4.4, () => A.laugh(6, .8)], [4.5, () => A.honk(2)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, hz = H * .34;
                lane(g, e, hz);
                const lost = t > 2.4, p = seg(t, 0, 2.2), n = e.chars.length, s = Math.min(9 * u, 62 * u / n), kx = lerp(1, 1.7, outBack(seg(t, 2.8, 3.2)));
                const y = lerp(H + 8 * u, hz + 13 * u, Math.pow(p, .7)), r = lerp(17, 7, p) * u;
                const x = cx + inQ(seg(t, .9, 2.2)) * 27 * u;
                if (t < 2.8) D.ball(g, x, y - r * .6 + seg(t, 2.2, 2.8) * 10 * u, r * (1 - seg(t, 2.3, 2.8) * .6), t * 10, true, t);
                e.chars.forEach((ch, i) => D.guy(g, {
                    x: cx + (i - (n - 1) / 2) * s * 1.2 * kx, y: hz + 8 * u + (lost ? 26 * u * outC(seg(t, 2.8, 3.2)) - Math.abs(Math.sin(t * 11 + i)) * 3 * u : 0), s: s * kx * .95, ch, col: COL[i % 7], t: t + i,
                    mood: lost ? "laugh" : "scared", arms: lost ? [.2, -.3 + Math.sin(t * 12) * .2] : [-1.2, -1.2], rot: lost ? Math.sin(t * 11 + i) * .08 : 0
                }));
                if (t > 2.9) {
                    D.title(g, "МИМО КАССЫ!", cx, cy - 50 * u, 94 * u, 20 * u, seg(t, 2.9, 3.6), { cols: ["#fff", "#c9d3ff", "#7f8ee0"], side: "#31306e" });
                    const gp = outBack(seg(t, 3.7, 4.1));
                    D.goose(g, { x: cx - 4 * u, y: cy + 114 * u - gp * 48 * u, s: 34 * u, t, beak: t > 4.4 ? .5 + .5 * Math.sin(t * 24) : 0, wing: Math.sin(t * 10) * .4 });
                    if (gp > .5) D.label(g, "ну ты и шар катишь", cx, cy + 5 * u, 80 * u, 6 * u, { rot: -.03, scale: outBack(seg(t, 4.1, 4.4)) });
                }
            }
        },

        /* ---------------- ПОМЯНЕМ ---------------- */
        funeral: {
            name: "Помянем", kind: "lose", T: 6.2,
            cues: [[0, () => { A.rain(4); A.march(); }], [2.1, () => A.honk(1, .55)], [4, () => A.thunder()], [4.35, () => { A.scream(); A.boing(); }], [4.7, () => A.honk(4, 1.4)], [5.2, () => A.laugh(6, .6)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, ground = cy + 30 * u, alive = t > 4.3;
                g.save();
                shake(g, e, 2, 4, 1.2);
                sky(g, e, "#141a2c", "#3c4766");
                [[-40, 52], [38, 60], [-62, 70], [66, 48]].forEach(([x, h], i) => { // сухие деревья
                    g.beginPath();
                    g.moveTo(cx + x * u, ground);
                    g.lineTo(cx + (x + 2) * u, ground - h * u);
                    [[.4, 14], [.6, -12], [.78, 9]].forEach(([k, d]) => {
                        g.moveTo(cx + (x + 2 * k) * u, ground - h * k * u);
                        g.lineTo(cx + (x + d) * u, ground - h * (k + .2) * u);
                    });
                    D.paint(g, null, "#0c101c", (2.6 - i * .3) * u);
                });
                D.circle(g, cx, ground + 34 * u, Math.max(W, 90 * u), 38 * u);
                D.paint(g, "#26402f", INK, u);
                g.fillStyle = "#26402f";
                g.fillRect(-W, ground + 34 * u, W * 3, H);
                // памятник
                const tilt = alive ? Math.sin(t * 34) * .03 : 0;
                D.at(g, cx + 14 * u, ground + 8 * u, tilt, 1, 1, () => {
                    g.beginPath();
                    g.moveTo(-32 * u, 0);
                    g.lineTo(-32 * u, -38 * u);
                    g.arc(0, -38 * u, 32 * u, Math.PI, 0);
                    g.lineTo(32 * u, 0);
                    g.closePath();
                    D.paint(g, "#9aa3b5", INK, u * 1.3);
                    g.fillStyle = "#2c3344";
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    const line = (text, y, size, weight = 700) => {
                        g.font = `${weight} ${size * u}px ${D.FONT}`;
                        const k = Math.min(1, 56 * u / g.measureText(text).width);
                        D.at(g, 0, y * u, 0, k, k, () => g.fillText(text, 0, 0));
                    };
                    line("здесь лежит слово", -52, 5.4);
                    line(e.word.toUpperCase(), -38, 15, 900);
                    line("его почти отгадали", -23, 5);
                    line("скорбим, гусь", -14, 4.4, 500);
                });
                for (let i = 0; i < 5; i++) {
                    const a = cx + (-18 + i * 16) * u;
                    D.circle(g, a, ground + 11 * u, 7 * u, 4 * u);
                    D.paint(g, "#4a3527", INK, u * .6);
                }
                // гусь с цветком
                const fear = t > 4.4, gx = lerp(cx - 76 * u, cx - 40 * u, outC(seg(t, .4, 1.8))) - (fear ? inQ(seg(t, 4.6, 5.6)) * 90 * u : 0);
                D.goose(g, { x: gx, y: ground + 16 * u, s: 26 * u, t, flip: t > 4.6, walk: t < 1.8 ? t * 9 : t > 4.6 ? t * 30 : 0, hat: "top", mood: fear ? "angry" : "cry", lean: fear ? .4 : 0, beak: fear ? .9 : t > 2.1 && t < 2.4 ? .6 : 0, bob: t > 1.8 && !fear ? .05 + Math.sin(t * 5) * .02 : 0 });
                if (t > 1.9) D.at(g, cx - 16 * u, ground + 15 * u, .5, 1, 1, () => {
                    g.beginPath();
                    g.moveTo(0, 0);
                    g.lineTo(0, -12 * u);
                    D.paint(g, null, "#4c9a52", 1.4 * u);
                    D.star(g, 0, -13 * u, 5 * u, 7, .6);
                    D.paint(g, "#ff5f6d", INK, u * .6);
                });
                // буква восстаёт
                if (alive) {
                    const p = outBack(seg(t, 4.3, 4.6));
                    D.guy(g, { ch: e.chars[0], x: cx + 14 * u, y: ground + (36 - p * 24) * u, s: 25 * u, t, col: "#8fd06a", mood: "evil", talk: 1, arms: [-.3, -.3], rot: Math.sin(t * 9) * .1, legs: .05 });
                    D.title(g, "Я ЕЩЁ ВЕРНУСЬ!", cx, cy - 58 * u, 94 * u, 18 * u, seg(t, 4.5, 5.1), { cols: ["#f4ffd9", "#a6e05a", "#4c9a32"], side: "#1e3a16" });
                } else D.title(g, "ПОМЯНЕМ", cx, cy - 58 * u, 90 * u, 20 * u, seg(t, .8, 1.5), { cols: ["#fff", "#c9d3ea", "#8c99bb"], side: "#2c3550" });
                g.strokeStyle = "rgba(190,215,255,.4)";
                g.lineWidth = u * .35;
                g.beginPath();
                const r = D.rng(77);
                for (let i = 0; i < 90; i++) {
                    const x = r() * W * 1.2, y = (r() * H + t * H * 1.6) % (H * 1.1);
                    g.moveTo(x, y);
                    g.lineTo(x - 1.4 * u, y + 6 * u);
                }
                g.stroke();
                const zap = t > 4 ? 1 - seg(t, 4, 4.4) : 0;
                if (zap > 0) {
                    g.fillStyle = `rgba(230,240,255,${zap * .65})`;
                    g.fillRect(-W, -H, W * 3, H * 3);
                }
                g.restore();
            }
        },

        /* ---------------- ПОТРАЧЕНО ---------------- */
        wasted: {
            name: "Потрачено", kind: "lose", T: 5,
            cues: [[.1, () => A.whistling()], [1.1, () => A.whistleDown(1)], [2.1, () => { A.boom(1); A.crash(); }], [2.5, () => A.womp()], [2.7, () => A.say("Потрачено", .1, .7)], [4.1, () => A.honk(2, .7)]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, ground = cy + 32 * u, hit = t > 2.1;
                g.save();
                shake(g, e, 5, 2.1, .8);
                if (hit) g.filter = `grayscale(${seg(t, 2.2, 2.6)})`;
                sky(g, e, "#7fd0ff", "#fff1c9");
                D.circle(g, cx - 32 * u, cy - 54 * u, 9 * u);
                D.paint(g, "#ffd83d", "#ffb52e", u);
                [[-20, 34], [36, 46], [70, 30], [-66, 40]].forEach(([x, h]) => {
                    D.box(g, cx + x * u - 12 * u, ground - h * u, 26 * u, h * u, u);
                    D.paint(g, "#e8a57c", INK, u * .7);
                    for (let i = 0; i < 2; i++) for (let j = 0; j < h / 12 - 1; j++) {
                        g.fillStyle = "#6fb7e8";
                        g.fillRect(cx + (x - 7 + i * 10) * u, ground - (h - 5 - j * 11) * u, 5 * u, 6 * u);
                    }
                });
                g.fillStyle = "#7fae5a";
                g.fillRect(-W, ground, W * 3, H);
                g.fillStyle = "#d9cdb8";
                g.fillRect(-W, ground + 4 * u, W * 3, 14 * u);
                const o = row(e, 20)[0], walk = Math.min(t, 1.3), sh = seg(t, 1.2, 2.1);
                D.circle(g, cx, ground + 12 * u, (6 + sh * 30) * u, (2 + sh * 5) * u);
                D.paint(g, `rgba(20,10,30,${sh * .55})`);
                const victim = () => D.guy(g, {
                    ...o, s: 20 * u, x: lerp(cx - 46 * u, cx, walk / 1.3), y: ground + (hit ? 17 : 12) * u, sy: hit ? .26 : 1, sx: hit ? 3 : 1, walk: t < 1.3 ? t * 14 : 0,
                    mood: hit ? "dead" : t > 1.5 ? "scared" : t > 1.3 ? "up" : "happy", arms: t > 1.5 ? [-1.3, -1.3] : [.4, .4]
                });
                if (!hit) victim();
                if (t > 1.6) D.at(g, cx, lerp(cy - H, ground + 13 * u, inQ(seg(t, 1.6, 2.1))), hit ? .04 : -.1, 1, 1, () => { // падает Ы
                    g.font = `900 ${74 * u}px ${D.FONT}`;
                    g.textAlign = "center";
                    g.textBaseline = "alphabetic";
                    g.lineJoin = "round";
                    g.lineWidth = 5 * u;
                    g.strokeStyle = INK;
                    g.strokeText("Ы", 0, 0);
                    g.fillStyle = "#8d94a8";
                    g.fillText("Ы", 0, 0);
                    if (t < 2.5) D.label(g, "16 тонн", 4 * u, -40 * u, 40 * u, 5.5 * u, { rot: -.12 });
                });
                if (hit) victim();
                if (hit) D.burst(g, 31, 26, cx, ground + 8 * u, t - 2.1, { u, speed: 90, round: true, grow: true, grav: 0, cols: ["#d8cbb2", "#bfb193"], size: 3, life: 1.2 });
                const gp = outC(seg(t, 3.5, 4.1));
                D.goose(g, { x: lerp(cx + 90 * u, cx + 40 * u, gp), y: ground + 16 * u, s: 28 * u, t, flip: true, walk: gp < 1 ? t * 14 : 0, beak: t > 4.1 ? .5 + .5 * Math.sin(t * 22) : 0, mood: "calm" });
                g.filter = "none";
                g.restore();
                if (hit) {
                    const p = seg(t, 2.5, 2.9);
                    g.fillStyle = `rgba(0,0,0,${p * .45})`;
                    g.fillRect(0, cy - 26 * u, W, 34 * u);
                    if (p > 0) {
                        g.globalAlpha = p;
                        D.title(g, "ПОТРАЧЕНО", cx, cy - 13 * u, 94 * u, 19 * u, 1, { flat: true, cols: ["#ff6a5c", "#d22b22"], side: "#3a0705" });
                        g.font = `600 ${6 * u}px ${D.FONT}`;
                        g.fillStyle = "#fff";
                        g.textAlign = "center";
                        g.fillText(`слово было: ${e.word.toUpperCase()}`, cx, cy + 2 * u);
                        g.globalAlpha = 1;
                    }
                }
            }
        },

        /* ---------------- СОПЕРНИК СЛИШКОМ ХОРОШ ---------------- */
        shades: {
            name: "Слишком медленно", kind: "lose", T: 5.6,
            cues: [[0, () => A.synthwave()], [1, () => A.honk(1)], [2.3, () => A.bonk()], [2.5, () => A.say("Слишком медленно", .3, .85)], [3.4, () => A.beepbeep()], [3.7, () => A.rocket(1)], [4.6, () => A.womp()]],
            draw(g, e) {
                const { t, W, H, cx, cy, u } = e, hz = cy + 4 * u;
                sky(g, e, "#1a0b3f", "#ff4f9a");
                const sun = g.createLinearGradient(0, hz - 52 * u, 0, hz);
                sun.addColorStop(0, "#ffe45e");
                sun.addColorStop(1, "#ff3f7f");
                g.save();
                g.beginPath();
                g.rect(0, 0, W, hz);
                g.clip();
                D.circle(g, cx, hz - 12 * u, 38 * u);
                D.paint(g, sun);
                g.fillStyle = "#c23a86";
                for (let i = 0; i < 6; i++) g.fillRect(cx - 40 * u, hz - (3 + i * 6) * u, 80 * u, (2.6 - i * .4) * u);
                g.restore();
                g.fillStyle = "#170a35";
                g.fillRect(0, hz, W, H);
                g.strokeStyle = "#28e0f0";
                g.lineWidth = u * .4;
                g.beginPath();
                for (let i = -16; i <= 16; i++) {
                    g.moveTo(cx + i * 7 * u, hz);
                    g.lineTo(cx + i * 40 * u, hz + 90 * u);
                }
                for (let i = 0; i < 12; i++) {
                    const p = ((i + (t * 2.4) % 1) / 12), y = hz + inQ(p) * 90 * u;
                    g.moveTo(0, y);
                    g.lineTo(W, y);
                }
                g.stroke();
                const go = inQ(seg(t, 3.6, 4.5)), x = cx - 4 * u + go * W, y = cy + 40 * u + Math.sin(t * 24) * .5 * u;
                // твоя буква остаётся в пыли
                if (t > 3.7) D.guy(g, { ch: e.chars[0], x: cx - 26 * u, y: cy + 54 * u, s: 17 * u, t, col: COL[0], mood: "sad", arms: [.9, .9] });
                D.goose(g, { x: x - 4 * u, y: y + 4 * u, s: 42 * u, t, beak: t > 1 && t < 1.3 ? .9 : .08, mood: "calm", legs: false, glasses: 1.4 * (1 - outC(seg(t, 1.3, 2.3))) });
                D.at(g, x, y, 0, 1, 1, () => { // кабриолет
                    g.beginPath();
                    g.moveTo(-42 * u, 2 * u);
                    g.lineTo(-40 * u, -14 * u);
                    g.lineTo(-16 * u, -17 * u);
                    g.lineTo(18 * u, -15 * u);
                    g.quadraticCurveTo(42 * u, -12 * u, 44 * u, 2 * u);
                    g.closePath();
                    D.paint(g, "#ff2f6e", INK, u * 1.2);
                    g.beginPath();
                    g.moveTo(16 * u, -15 * u);
                    g.lineTo(9 * u, -29 * u);
                    D.paint(g, null, INK, 2.4 * u);
                    D.paint(g, null, "#9fe8ff", 1.2 * u);
                    D.circle(g, 40 * u, -6 * u, 3 * u);
                    D.paint(g, "#fff6c9", INK, u * .7);
                    g.fillStyle = "#fff";
                    g.font = `800 ${6 * u}px ${D.FONT}`;
                    g.textAlign = "center";
                    g.textBaseline = "middle";
                    g.fillText("ГА-ГА 777", -4 * u, -6 * u);
                    [-26, 26].forEach(k => {
                        D.circle(g, k * u, 3 * u, 8 * u);
                        D.paint(g, "#1c1c22", INK, u);
                        D.star(g, k * u, 3 * u, 5 * u, 5, .4, t * 20);
                        D.paint(g, "#dfe6f2");
                    });
                });
                if (e.rival && t < 4.6) D.label(g, e.rival, x, y + 18 * u, 70 * u, 6 * u, { bg: "#ffd83d" });
                if (t > 3.6) D.burst(g, 21, 30, cx - 20 * u, cy + 42 * u, t - 3.6, { u, speed: 60, dir: Math.PI, spread: 1, round: true, grow: true, grav: -.05, cols: ["#e9d9ff", "#c9b3ee"], size: 3 });
                D.title(g, "СЛИШКОМ МЕДЛЕННО", cx, cy - 54 * u, 96 * u, 16 * u, seg(t, 2.4, 3.1), { cols: ["#fff", "#8ff4ff", "#ff6fd0"], side: "#4b1270" });
                if (t > 4.5) D.label(g, `слово было: ${e.word.toUpperCase()}`, cx, cy - 34 * u, 86 * u, 6 * u, { scale: outBack(seg(t, 4.5, 4.8)) });
            }
        }
    };

    window.FunScenes = SCENES;
})();
