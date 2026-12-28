/* =========================================================================
   Летающая голова. Машет ушами, следит за вводом и переживает за игрока:
   ничего не угадано — дурачится, что-то есть — «неплохо», много — в шоке.
   Сама голова объёмная (head3d.js, модели из Blender); рисованная ниже — запасная, если WebGL2 нет.
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound;
    const { INK, TAU, clamp, seg, lerp, outC, outBack, elastic } = D;
    const SKIN = "#ffcb94", SHADE = "#f0a96f", EAR = "#ff9f86";

    /* ---- Рисунок. s — ширина головы, (0, 0) — её центр ---- */
    function draw(g, s, o) {
        const t = o.t, w = s * .045, jaw = o.jaw || 0, pop = o.pop || 0;
        g.lineCap = "round";
        g.lineJoin = "round";
        // уши-крылья
        [-1, 1].forEach(k => D.at(g, k * s * .4, -s * .02, k * (o.flap || 0) * .75, k, 1, () => {
            g.beginPath();
            g.moveTo(0, s * .12);
            g.bezierCurveTo(s * .3, s * .26, s * .56, -s * .06, s * .5, -s * .34);
            g.bezierCurveTo(s * .3, -s * .38, s * .06, -s * .3, 0, -s * .12);
            g.closePath();
            D.paint(g, SKIN, INK, w);
            g.beginPath();
            g.moveTo(s * .06, s * .02);
            g.quadraticCurveTo(s * .3, s * .08, s * .4, -s * .22);
            D.paint(g, null, EAR, s * .07);
        }));
        const drop = jaw * s * .62;
        // челюсть уезжает вниз, между ней и головой — рот
        if (jaw > .02) {
            D.box(g, -s * .3, s * .16, s * .6, s * .24 + drop, s * .12);
            D.paint(g, "#5b1830", INK, w);
            D.box(g, -s * .17, s * .26 + drop * .5, s * .34, s * .12 + drop * .5, s * .12);
            D.paint(g, "#ff6f7d");
        }
        g.beginPath();
        g.moveTo(-s * .4, s * .24 + drop);
        g.quadraticCurveTo(-s * .38, s * .56 + drop, 0, s * .56 + drop);
        g.quadraticCurveTo(s * .38, s * .56 + drop, s * .4, s * .24 + drop);
        if (jaw > .02) g.quadraticCurveTo(0, s * .46 + drop, -s * .4, s * .24 + drop);
        g.closePath();
        D.paint(g, SKIN, INK, w);
        // черепушка
        g.save();
        if (o.lid) { // откинутая крышка черепа
            D.circle(g, 0, -s * .34, s * .36, s * .1);
            D.paint(g, "#5b1830", INK, w);
            D.at(g, s * .4, -s * .38, 1.1, 1, 1, () => { // крышка на петле
                g.beginPath();
                g.moveTo(-s * .62, 0);
                g.bezierCurveTo(-s * .6, -s * .36, 0, -s * .36, 0, 0);
                g.closePath();
                D.paint(g, SKIN, INK, w);
            });
        }
        g.beginPath();
        g.moveTo(-s * .43, s * .26);
        g.bezierCurveTo(-s * .56, -s * .2, -s * .4, o.lid ? -s * .34 : -s * .62, o.lid ? -s * .36 : 0, o.lid ? -s * .34 : -s * .62);
        if (o.lid) g.quadraticCurveTo(0, -s * .22, s * .36, -s * .34);
        g.bezierCurveTo(s * .4, o.lid ? -s * .34 : -s * .62, s * .56, -s * .2, s * .43, s * .26);
        g.quadraticCurveTo(0, jaw > .02 ? s * .2 : s * .3, -s * .43, s * .26);
        D.paint(g, SKIN);
        g.beginPath();
        g.moveTo(-s * .41, s * .26);
        g.bezierCurveTo(-s * .56, -s * .2, -s * .4, o.lid ? -s * .34 : -s * .62, o.lid ? -s * .36 : 0, o.lid ? -s * .34 : -s * .62);
        if (o.lid) g.moveTo(s * .36, -s * .34);
        g.bezierCurveTo(s * .4, o.lid ? -s * .34 : -s * .62, s * .56, -s * .2, s * .41, s * .26);
        D.paint(g, null, INK, w);
        g.restore();
        if (jaw <= .02) { // стык с нижней челюстью закрашен, остаётся щетина
            g.fillStyle = SKIN;
            g.fillRect(-s * .38, s * .18, s * .76, s * .14);
        }
        // три волосины
        if (!o.lid) [-1, 0, 1].forEach(k => {
            g.beginPath();
            g.moveTo(k * s * .05, -s * .6);
            const up = o.hair || 0;
            g.quadraticCurveTo(k * s * .1, -s * (.72 + up * .2), k * s * (.16 - up * .06) + Math.sin(t * 9 + k) * s * .03, -s * (.76 + up * .3));
            D.paint(g, null, "#ff8a2a", s * .05);
        });
        g.fillStyle = "rgba(90,60,50,.35)";
        for (let i = 0; i < 7; i++) {
            D.circle(g, (i - 3) * s * .085, s * (.47 - Math.abs(i - 3) * .02) + drop, s * .012);
            g.fill();
        }
        // глаза
        const lx = o.lookX || 0, ly = o.lookY || 0;
        [-1, 1].forEach(k => {
            const x0 = k * s * .17, y0 = -s * .14;
            const big = (o.eye || 1) * (k > 0 && o.crazy ? 1.25 : 1), r = s * .15 * big;
            const x = x0 + (pop ? k * s * .2 + lx * s * .1 : 0) * pop, y = y0 + (pop ? (Math.sin(t * 24 + k) * .06 - .32) * s * pop : 0);
            if (pop > .02) { // глаза на пружинах
                g.beginPath();
                for (let i = 0; i <= 12; i++) g.lineTo(lerp(x0, x, i / 12) + (i % 2 ? 1 : -1) * s * .035, lerp(y0, y, i / 12));
                D.paint(g, null, INK, s * .05);
                D.paint(g, null, "#cfd6e6", s * .025);
            }
            if (o.closed) {
                g.beginPath();
                if (o.closed === "laugh") g.arc(x, y + r * .4, r * .7, Math.PI + .2, -.2);
                else g.arc(x, y - r * .2, r * .7, .2, Math.PI - .2);
                D.paint(g, null, INK, s * .05);
            } else {
                D.circle(g, x, y, r);
                D.paint(g, "#fff", INK, w * .8);
                const a = t * 13 * k, px = o.crazy ? Math.cos(a) * .5 : lx * .5, py = o.crazy ? Math.sin(a) * .5 : ly * .5;
                D.circle(g, x + px * r, y + py * r, r * (o.pupil || .42));
                D.paint(g, INK);
                D.circle(g, x + px * r - r * .12, y + py * r - r * .14, r * .11);
                D.paint(g, "#fff");
                if (o.lids) { // прищур
                    g.save();
                    D.circle(g, x, y, r * 1.02);
                    g.clip();
                    g.fillStyle = SHADE;
                    g.fillRect(x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2 * o.lids);
                    g.strokeStyle = INK;
                    g.lineWidth = w * .8;
                    g.strokeRect(x - r * 1.2, y - r * 2, r * 2.4, r * .9 + r * 2.2 * o.lids);
                    g.restore();
                    D.circle(g, x, y, r);
                    D.paint(g, null, INK, w * .8);
                }
            }
            // брови
            const b = (o.brow || 0) + (k > 0 ? o.browR || 0 : 0);
            g.beginPath();
            g.moveTo(x0 - s * .13, -s * (.33 + b * .16) - (o.angry ? k * -s * .05 : 0));
            g.quadraticCurveTo(x0, -s * (.39 + b * .2), x0 + s * .13, -s * (.33 + b * .16) - (o.angry ? k * s * .05 : 0));
            if (!o.lid) D.paint(g, null, "#c4531a", s * .075);
        });
        // нос
        D.circle(g, lx * s * .02, s * .07, s * .12, s * .1);
        D.paint(g, "#ff8d6b", INK, w);
        D.circle(g, -s * .035 + lx * s * .02, s * .04, s * .03);
        D.paint(g, "#ffc9b5");
        // рот
        g.beginPath();
        if (o.tongue) {
            g.moveTo(-s * .2, s * .24);
            g.quadraticCurveTo(0, s * .34, s * .2, s * .24);
            D.paint(g, null, INK, s * .045);
            D.at(g, s * .06, s * .28, Math.sin(t * 16) * .25, 1, 1, () => {
                D.box(g, -s * .08, 0, s * .16, s * .3 * o.tongue, s * .08);
                D.paint(g, "#ff6f7d", INK, w * .8);
            });
        } else if (o.open > .02) {
            D.circle(g, 0, s * .3, s * (.1 + .08 * o.open), s * .13 * o.open);
            D.paint(g, "#5b1830", INK, w * .8);
            g.fillStyle = "#ffd54a";
            if (o.open > .5) g.fillRect(-s * .05, s * (.3 - .11 * o.open), s * .07, s * .05); // золотой зуб
        } else if (jaw <= .02) {
            const c = o.smile === undefined ? .3 : o.smile;
            g.moveTo(-s * .17, s * .29 - c * s * .06);
            g.quadraticCurveTo(0, s * .29 + c * s * .16, s * .17, s * .29 - c * s * .06);
            D.paint(g, null, INK, s * .045);
        } else {
            g.fillStyle = "#fff";
            g.fillRect(-s * .22, s * .19, s * .44, s * .07);
            g.fillStyle = "#ffd54a";
            g.fillRect(s * .04, s * .19, s * .08, s * .07);
        }
        if (o.monocle) {
            D.circle(g, s * .17, -s * .14, s * .19);
            D.paint(g, "rgba(160,225,255,.25)", INK, s * .07);
            D.paint(g, null, "#ffd54a", s * .035);
            g.beginPath();
            g.moveTo(s * .34, -s * .06);
            g.quadraticCurveTo(s * .5, s * .3, s * .3, s * .5);
            D.paint(g, null, "#ffd54a", s * .02);
        }
    }

    function steam(g, s, t, side) {
        for (let i = 0; i < 6; i++) {
            const p = (t * 2 + i / 6) % 1;
            if (solid) {
                cloud(side * s * (.5 + p * .9), -s * (.1 + p * .3), s * (.14 + p * .32), .8 * (1 - p));
                continue;
            }
            D.circle(g, side * s * (.5 + p * .9), -s * (.1 + p * .3), s * (.06 + p * .16));
            D.paint(g, `rgba(240,245,255,${.8 * (1 - p)})`);
        }
    }

    /* ---- Реакции: q — секунды от начала, возвращает облик и смещение ---- */
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const ACTS = {
        // Ничего не угадано — лулзы
        laugh: {
            level: "zero", dur: 1.9, sound: () => { A.laugh(9, 1.15); },
            say: ["АХАХАХАХА", "ой не могу", "мимо! всё мимо!", "это было слово?"],
            pose: q => ({ closed: "laugh", open: .7 + .3 * Math.sin(q * 26), rot: Math.sin(q * 9) * .5, dy: -Math.abs(Math.sin(q * 11)) * .35, tears: true })
        },
        balloon: {
            level: "zero", dur: 2.1, sound: () => A.balloon(1.5),
            say: ["пффффф…", "сдулись"],
            pose: q => {
                const p = seg(q, .15, 1.6), back = outBack(seg(q, 1.7, 2.1));
                return {
                    dx: Math.sin(q * 11) * 1.7 * Math.sin(p * Math.PI), dy: -Math.abs(Math.sin(q * 7.3)) * 1.6 * Math.sin(p * Math.PI), rot: p < 1 ? q * 13 : 0,
                    scale: q < .15 ? 1 + q * 2 : p < 1 ? lerp(1.3, .3, p) : lerp(.3, 1, back), open: p < 1 ? 1 : .1, eye: 1.2, puff: p < 1
                };
            }
        },
        brick: {
            level: "zero", dur: 2, sound: () => { A.whistleDown(.35); setTimeout(() => { A.bonk(); A.boing(); }, 380); },
            say: ["ой", "кирпич тоже мимо… а, нет", "ноль. ноль!"],
            pose: q => {
                const hit = seg(q, .38, .46), un = elastic(seg(q, .8, 1.5));
                return { sx: 1 + hit * .55 * (1 - un), sy: 1 - hit * .6 * (1 - un), dy: hit * .2 * (1 - un), crazy: q > .38 && q < 1.7, tongue: q > .38 ? 1 : 0, lookY: -1, eye: q < .38 ? 1.3 : 1, brick: q };
            }
        },
        cuckoo: {
            level: "zero", dur: 2, sound: () => A.cuckoo(),
            say: ["ку-ку", "никого нет дома"],
            pose: q => ({ lid: q > .12 && q < 1.8, crazy: true, tongue: 1, rex: Math.max(0, Math.sin(clamp(q - .12, 0, 1.1) * TAU / .55)), rot: Math.sin(q * 6) * .12 })
        },
        // Что-то есть
        nod: {
            level: "some", dur: 1.6, sound: () => A.hm(),
            say: ["неплохо", "а вот это уже что-то", "ну, пойдёт", "нормально, работаем"],
            pose: q => ({ smile: -.55, lids: .3, browR: .9, dy: Math.max(0, Math.sin(q * 8)) * .16, lookY: .1 })
        },
        monocle: {
            level: "some", dur: 1.8, sound: () => { A.hm(); setTimeout(() => A.meh(), 260); },
            say: ["недурно, недурно", "любопытно…", "есть зацепка"],
            pose: q => ({ monocle: q > .15, smile: .5, browR: .8, rot: Math.sin(q * 3) * .16, lookY: -.3 })
        },
        // Много — в шоке
        eyes: {
            level: "many", dur: 2.1, sound: () => { A.boing(); A.wow(); },
            say: ["ЧТО?!", "ОГО-ГО!", "ДА ЛАДНО?!", "ЭТО ЗАКОННО?!"],
            pose: q => {
                const p = elastic(seg(q, .05, .7)) * (1 - outC(seg(q, 1.8, 2.1)));
                return { pop: p, jaw: p, eye: 1 + p * .45, pupil: .22, hair: 1, brow: 1, dx: Math.sin(q * 50) * .03, scale: 1 + p * .2 };
            }
        },
        kettle: {
            level: "many", dur: 2.1, sound: () => { A.kettle(); A.wow(); },
            say: ["Я В ШОКЕ", "АААА, ГОРЯЧО!", "ЩА РВАНЁТ"],
            pose: q => {
                const p = Math.sin(seg(q, 0, 2.1) * Math.PI);
                return { jaw: p * .8, eye: 1.5, pupil: .2, red: p, steam: q > .25 && q < 1.8, brow: 1.2, hair: 1, dx: Math.sin(q * 60) * .06, dy: -p * .3, scale: 1 + p * .25 };
            }
        },
        brain: {
            level: "many", dur: 2.3, sound: () => { A.whistleUp(.35); setTimeout(() => A.boom(.55), 380); },
            say: ["МОЗГ ВСЁ", "НЕ ВЕРЮ!", "КАК?!"],
            pose: q => ({ lid: q > .38 && q < 2.1, boom: q - .38, eye: 1.45, pupil: .2, jaw: q > .38 ? .8 * (1 - seg(q, 2, 2.3)) : 0, brow: q > .38 ? 0 : 1, scale: q < .38 ? 1 + q * .7 : 1.1, dx: q < .38 ? Math.sin(q * 80) * .05 : 0 })
        },
        // Ошибка ввода
        no: {
            level: "warn", dur: .9, sound: () => A.bonk(), say: ["чё?", "нет такого", "не-а"],
            pose: q => ({ lookX: Math.sin(q * 24), dx: Math.sin(q * 24) * .14, smile: -.8, angry: true })
        },
        // Конец раунда
        win: {
            level: "win", dur: 1.5, sound: () => { A.wow(); A.whistleUp(.6); }, say: ["ЕСТЬ!!!", "ГЕНИЙ!", "ДАААА!"], leave: true,
            pose: q => ({ jaw: .7, pop: Math.min(1, q * 3) * .8, eye: 1.4, pupil: .24, hair: 1, rot: q * 12, dy: -q * q * 5, scale: 1.2 })
        },
        lose: {
            level: "lose", dur: 1.5, sound: () => A.whistleDown(1.1), say: ["ну всё…", "я выхожу", "эх…"], leave: true,
            pose: q => ({ closed: "sleep", tongue: 1, rot: q * 1.6, dy: q * q * 5 - Math.sin(Math.min(q * 4, Math.PI)) * .4, smile: -1 })
        }
    };

    const POP = 5; // сторона холста в ширинах головы
    let solid = null, tried = 0, glass = null; // объёмная голова, её холст
    let canvas, g, bubble, view = null, enabled = true;
    let pos = null, vel = { x: 0, y: 0 }, act = null, gone = true, lastAct = "", lastKey = 0, typed = -9, erased = -9;
    let caret = 0, look = { x: 0, y: 0 }, snoreAt = 0, bubbleTimer = null, size = 0, dprOld = 0, woke = -9;

    const now = () => performance.now() / 1000;

    function build() {
        canvas = document.createElement("canvas");
        canvas.className = "fun-head";
        canvas.setAttribute("aria-hidden", "true");
        bubble = document.createElement("div");
        bubble.className = "fun-bubble";
        bubble.setAttribute("aria-hidden", "true");
        document.body.append(canvas, bubble);
        g = canvas.getContext("2d");
    }
    // Модели грузятся, пока голова ещё не прилетела; не вышло — летит рисованная
    let loading = false;
    function solidify() {
        if (loading || solid || tried >= 3) return;
        loading = true;
        tried++;
        const c = document.createElement("canvas");
        c.className = "fun-head";
        c.setAttribute("aria-hidden", "true");
        canvas.before(c);
        import("./head3d.js").then(m => m.open(c)).then(m => {
            solid = m;
            glass = c;
        }).catch(err => {
            console.warn("Объёмная голова не загрузилась:", err);
            tried = 3;
            c.remove();
        }).then(() => loading = false);
    }
    // Видеокарта забрала холст: пока грузим новый, летит рисованная
    function alive() {
        if (solid && solid.lost) {
            glass.remove();
            solid = glass = null;
            solidify();
        }
        return !!solid;
    }
    const cloud = (x, y, r, a) => {
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(244,247,255,${a})`);
        f.addColorStop(.55, `rgba(226,233,246,${a * .55})`);
        f.addColorStop(1, "rgba(215,224,240,0)");
        g.fillStyle = f;
        g.fillRect(x - r, y - r, r * 2, r * 2);
    };

    // Голова висит под строкой ввода, над пустыми рядами: буквы и цвета не закрывает
    function place(v, t) {
        const rows = v.board.children, r = Math.min(v.row, rows.length - 1);
        if (!rows[r]) return null;
        const box = v.board.getBoundingClientRect(), row = rows[r].getBoundingClientRect();
        const tiles = rows[r].children, i = Math.min(v.caret, tiles.length - 1), cell = tiles[i].getBoundingClientRect();
        const last = r === rows.length - 1;
        const s = last ? 30 : Math.min(cell.width * .98, 74);
        const cx = cell.left + cell.width / 2;
        return {
            s, last, targetX: cx, targetY: row.top + row.height / 2,
            x: last ? Math.min(box.right + s * 1.2, window.innerWidth) - s * .75 : clamp(cx + Math.sin(t * .9) * s * .25, s, window.innerWidth - s),
            y: last ? row.bottom + s * .85 : row.bottom + s * .98 + Math.sin(t * 2.2) * s * .07
        };
    }

    function say(text, ms = 1500) {
        bubble.textContent = text;
        bubble.classList.add("on");
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(() => bubble.classList.remove("on"), ms);
    }

    function react(level, opts = {}) {
        if (!enabled || !view || gone && !opts.force) return;
        const names = Object.keys(ACTS).filter(n => ACTS[n].level === level);
        const fresh = names.filter(n => n !== lastAct);
        const name = opts.name || pick(fresh.length ? fresh : names), a = ACTS[name];
        lastAct = name;
        lastKey = now();
        act = { ...a, name, start: now() };
        a.sound();
        const v = view(); // на последней строке облачко закрыло бы итог раунда
        if (level === "warn" ? Math.random() < .5 : !(a.leave && v.row >= v.tries)) say(opts.text || pick(a.say), a.dur * 1000);
    }

    function render(s, t, o, k) {
        const side = canvas.width / k;
        g.setTransform(k, 0, 0, k, 0, 0);
        g.clearRect(0, 0, side, side);
        D.at(g, side / 2, side / 2, 0, 1, 1, () => {
            if (o.brick !== undefined && !solid) {
                const q = o.brick, y = q < .38 ? lerp(-2.2, -.62, q / .38) : -.35 - Math.sin(clamp((q - .38) * 2.2) * Math.PI) * .6 + Math.max(0, q - .8) * 3;
                D.at(g, q > .38 ? (q - .38) * s * 1.1 : 0, y * s - s * .12, q * 3, 1, 1, () => {
                    D.box(g, -s * .34, -s * .16, s * .68, s * .32, s * .04);
                    D.paint(g, "#c4553a", INK, s * .045);
                });
            }
            D.at(g, 0, 0, o.rot || 0, (o.scale || 1) * (o.sx || 1), (o.scale || 1) * (o.sy || 1), () => {
                if (o.rex && !solid) {
                    g.save();
                    g.beginPath();
                    g.rect(-s * 2, -s * 3, s * 4, s * 2.68);
                    g.clip();
                    D.at(g, 0, s * (.75 - o.rex * .95), 0, -1, 1, () => D.rex(g, { x: 0, y: 0, s: s * .74, open: o.rex > .6 ? .8 : 0 })); // крышка справа, смотрит влево
                    g.restore();
                }
                if (!solid) draw(g, s, { ...o, t });
                if (o.red > 0 && !solid) {
                    g.globalCompositeOperation = "source-atop";
                    g.fillStyle = `rgba(255,40,30,${o.red * .45})`;
                    g.fillRect(-s * 2, -s * 2, s * 4, s * 4);
                    g.globalCompositeOperation = "source-over";
                }
                if (o.steam) [-1, 1].forEach(q => steam(g, s, t, q));
                if (o.boom > 0 && solid) { // вспышка и дым, мозги летят объёмные
                    const f = 1 - seg(o.boom, 0, .22), e = g.createRadialGradient(0, -s * .5, 0, 0, -s * .5, s * 1.3);
                    e.addColorStop(0, `rgba(255,244,205,${f})`);
                    e.addColorStop(1, "rgba(255,150,60,0)");
                    g.fillStyle = e;
                    g.fillRect(-s * 1.4, -s * 1.9, s * 2.8, s * 2.8);
                    for (let i = 0; i < 9; i++) cloud(Math.sin(i * 2.4) * s * o.boom * .8, -s * (.55 + o.boom * (.5 + i % 3 * .3)), s * (.16 + o.boom * .4), .6 * Math.max(0, 1 - o.boom * 1.1));
                } else if (o.boom > 0) {
                    D.boom(g, 6, 0, -s * .8, s * .6, seg(o.boom, 0, 1));
                    D.burst(g, 7, 16, 0, -s * .5, o.boom, { u: s / 34, speed: 80, size: 3, emoji: "🧠", dir: -Math.PI / 2, spread: 2, life: 1.8 });
                }
                if (o.puff) for (let i = 0; i < 4; i++) {
                    const p = (t * 4 + i / 4) % 1;
                    if (solid) {
                        cloud(0, s * (.6 + p * .8), s * (.14 + p * .3), .75 * (1 - p));
                        continue;
                    }
                    D.circle(g, 0, s * (.6 + p * .8), s * (.08 + p * .15));
                    D.paint(g, `rgba(240,245,255,${.7 * (1 - p)})`);
                }
                if (o.tears) D.burst(g, Math.floor(t * 3), 10, 0, -s * .1, (t * 3 % 1) / 1.6, { u: s / 30, speed: 90, cols: ["#7fd0ff"], round: true, life: .7, size: 2 });
                if (o.zzz) {
                    // Размер шрифта постоянный: буквы растягивает холст, так в разы быстрее
                    g.font = `800 40px ${D.FONT}`;
                    g.fillStyle = "#eff2ec";
                    g.textAlign = "center";
                    for (let i = 0; i < 3; i++) {
                        const p = (t * .45 + i / 3) % 1;
                        g.globalAlpha = 1 - p;
                        D.at(g, s * (.4 + p * .5 + Math.sin(p * 8) * .06), -s * (.4 + p * .8), 0, s * (.16 + p * .2) / 40, undefined, () => g.fillText("Z", 0, 0));
                    }
                    g.globalAlpha = 1;
                }
            });
        });
    }

    let prev = 0, waitFrom = 0;
    // Возвращает false, если рисовать нечего
    function frame() {
        const v = view && view(), t = now(), dt = Math.min(.05, t - prev);
        prev = t;
        const show = enabled && v && v.on && !v.over;
        if (!show && !(act && act.leave && v && v.on)) {
            hide();
            return false;
        }
        const target = act && act.leave ? null : place(v, t);
        if (gone) {
            solidify();
            if (!target || loading && t - (waitFrom = waitFrom || t) < 3) return !!target;
            gone = false;
            lastKey = t;
            pos = { x: target.x + (Math.random() < .5 ? -1 : 1) * window.innerWidth * .7, y: target.y - 160 };
            vel = { x: 0, y: 0 };
            canvas.style.display = "block";
        }
        if (target) {
            size += ((target.s || size) - size) * (size ? Math.min(1, dt * 7) : 1);
            ["x", "y"].forEach(c => { // пружина
                vel[c] += ((target[c] - pos[c]) * 90 - vel[c] * 13) * dt;
                pos[c] += vel[c] * dt;
            });
        }
        if (v.caret !== caret) {
            if (t - lastKey > 11) {
                woke = t;
                A.gasp();
            }
            if (v.caret > caret) typed = t;
            else erased = t;
            caret = v.caret;
            lastKey = t;
        }

        const full = v.caret === v.n, asleep = v.typing && !act && t - lastKey > 11;
        let tx = 0, ty = 0;
        if (target && !full) { // зрачки — на клетку, в которую пойдёт буква
            const dx = target.targetX - pos.x, dy = target.targetY - pos.y, l = Math.hypot(dx, dy) || 1;
            tx = dx / l * Math.min(1, l / 30);
            ty = dy / l;
        }
        look.x += (tx - look.x) * Math.min(1, dt * 14);
        look.y += (ty - look.y) * Math.min(1, dt * 14);

        let o = {
            lookX: look.x, lookY: look.y, flap: Math.sin(t * 15), rot: clamp(vel.x / 900, -.5, .5),
            open: t - typed < .16 ? 1 - (t - typed) / .16 : 0, smile: .3, eye: 1
        };
        if (t - erased < .5) o = { ...o, smile: -.6, lids: .3, browR: .6 };
        if (full) o = { ...o, eye: 1.18, brow: .8 + Math.sin(t * 12) * .2, smile: .9, dy: Math.sin(t * 12) * .04 };
        if (v.row === v.tries - 1) o = { ...o, eye: 1.25, pupil: .26, smile: -.5, dx: Math.sin(t * 38) * .02, open: Math.max(o.open, .25) };
        if (asleep) {
            o = { closed: "sleep", flap: Math.sin(t * 5), rot: Math.sin(t * 1.2) * .16, open: .3 + .3 * Math.sin(t * 2.4), dy: Math.sin(t * 1.2) * .12, zzz: true };
            if (t > snoreAt) {
                snoreAt = t + 5;
                if (t - lastKey < 40) A.snore();
            }
        }
        if (t - woke < .6) o = { ...o, eye: 1.5, pupil: .25, hair: 1, brow: 1, dy: -Math.sin((t - woke) / .6 * Math.PI) * .5, open: .8 };
        if (act) {
            const q = t - act.start;
            if (q >= act.dur) {
                if (act.leave) {
                    act = null;
                    hide();
                    return !!(v.on && !v.over);
                }
                act = null;
            } else o = { flap: Math.sin(t * 22), lookX: look.x, lookY: look.y, ...act.pose(q) };
        }

        const dpr = Math.min(2, window.devicePixelRatio || 1), css = 74 * POP;
        if (dpr !== dprOld) {
            dprOld = dpr;
            canvas.width = canvas.height = css * dpr;
            canvas.style.width = canvas.style.height = css + "px";
        }
        // Во время реакции голова подрастает, но на последней строке остаётся маленькой
        const x = pos.x + (o.dx || 0) * size, y = pos.y + (o.dy || 0) * size;
        canvas.style.transform = `translate(${x - css / 2}px, ${y - css / 2}px)`;
        if (alive()) {
            glass.style.width = glass.style.height = css + "px";
            glass.style.transform = canvas.style.transform;
            glass.style.display = "block";
            solid.draw(css, size, { ...o, t }, dpr);
        }
        render(size, t, o, dpr);
        const bw = bubble.offsetWidth, left = x > window.innerWidth / 2 ? x - size * .95 - bw : x + size * .95;
        bubble.style.transform = `translate(${clamp(left, 8, window.innerWidth - bw - 8)}px, ${pos.y - size * .3}px)`;
        return true;
    }

    function hide() {
        if (gone) return;
        gone = true;
        act = null;
        canvas.style.display = "none";
        if (glass) glass.style.display = "none";
        bubble.classList.remove("on");
    }

    window.FunHead = {
        ACTS,
        attach(fn) {
            view = fn;
            build();
        },
        set(value) {
            enabled = value;
            if (!value && canvas) hide();
        },
        react,
        say(text, ms) {
            if (enabled && !gone) say(text, ms);
        },
        frame,
        get idle() {
            return gone || !lastKey ? 0 : now() - lastKey;
        },
        // Для проверки: рисует любой момент реакции на любом холсте
        get solid() {
            return solid;
        },
        preview(ctx, x, y, s, name, q) {
            const had = solid;
            solid = null; // показывает рисованную
            const pose = ACTS[name] ? ACTS[name].pose(q) : {};
            D.at(ctx, x + (pose.dx || 0) * s, y + (pose.dy || 0) * s, 0, 1, 1, () => {
                const [og, oc] = [g, canvas];
                g = ctx;
                canvas = { width: 0 };
                const keep = [ctx.setTransform, ctx.clearRect];
                ctx.setTransform = ctx.clearRect = () => {};
                render(s, q, { flap: Math.sin(q * 22), lookX: .4, lookY: -.8, ...pose }, 1);
                delete ctx.setTransform;
                delete ctx.clearRect;
                [g, canvas] = [og, oc];
                solid = had;
            });
        }
    };
})();
