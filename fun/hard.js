/* =========================================================================
   Неприятности и режим «Жесть».
   Неприятность — сценка с настоящими доской и клавишами: каждый кадр она говорит, что куда сдвинуть.
   Всё, что в кадре не названо, само возвращается на место. Введённые буквы и цвета не подменяются.
   Трёхмерные сценки лежат в fun/film/over.js и добавляются сюда, когда загрузятся.
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound;
    const { TAU, clamp, seg, lerp, outC, outBack, elastic, bounce } = D;
    const { sin, cos, abs, exp, min, max } = Math;
    const now = () => performance.now() / 1000;
    const rand = (a, b) => a + Math.random() * (b - a);
    const some = (list, n) => [...list].sort(() => Math.random() - .5).slice(0, n);
    const smooth = k => (k = clamp(k), k * k * (3 - 2 * k));
    const ease = (t, a, b) => smooth((t - a) / (b - a));

    // Чаще двух вспышек в секунду не бывает: частое мигание опасно для людей с эпилепсией
    const FLASH_GAP = 0.6;
    const FAKE = [..."🦖🍌💩👽🧦🥒🤡🛸🧻🔥🍄🦴🥔🐌🎩🧀🌭🦑🎃🦷🧱🍕🤖👻🐸🦀🍩🎺🧨🥨🗿🧅🐛"];

    // Реклама: заголовок, текст, кнопка
    const ADS = [
        ["Поздравляем!", "Вы миллионный игрок. Ваш приз — ничего", "Забрать ничего"],
        ["Клавиатура устарела", "Последнее обновление: 65 миллионов лет назад", "Обновить метеоритом"],
        ["Знакомства", "Гласные в вашем районе хотят познакомиться", "АААА!"],
        ["Врачи в шоке", "Одна буква Ъ увеличивает словарный запас на 300 %", "Хочу Ъ"],
        ["Новая заявка", "Рекс хочет добавить вас в обед", "Принять"],
        ["Антивирус", "Вирусы не найдены. Установить?", "Да, два"],
        ["Деньги срочно", "Займём букву до зарплаты под 900 %", "Беру Щ"],
        ["Куки", "Мы съели ваши куки. Было вкусно", "На здоровье"],
        ["Кэшбэк", "Вернём одну букву за каждые сто", "Где мои буквы?"]
    ];

    // toy — рисует на плоском холсте; film — проектор трёхмерных приколов; wake — запускает кадры; view — состояние игры
    window.FunHard = function ({ toy, film, wake, view }) {
        const body = document.body, app = document.getElementById("app"), board = document.getElementById("board"), keyboard = document.getElementById("keyboard");
        const shaken = [board, ...document.querySelectorAll(".game-header, #message, .opponent-boards, .side")];
        let active = false, power = 0, rage = 0, lastHit = 0, lastFlash = -9, nextTrouble = 0, timers = [];
        let kicks = [], cur = null, bag = [], boxes = new Map(), guests = null, extra = null;

        /* ---- Сдвиги за кадр: складываются, а в конце кадра пишутся в стили ---- */
        let pose = new Map(), was = new Map();
        const wipe = el => ["translate", "rotate", "scale", "opacity"].forEach(k => el.style[k] = "");
        function put(el, o) {
            if (!el) return;
            let p = pose.get(el);
            if (!p) pose.set(el, p = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 });
            const s = o.s === undefined ? 1 : o.s;
            p.x += o.x || 0;
            p.y += o.y || 0;
            p.r += o.r || 0;
            p.sx *= s * (o.sx === undefined ? 1 : o.sx);
            p.sy *= s * (o.sy === undefined ? 1 : o.sy);
            p.o *= o.o === undefined ? 1 : o.o;
        }
        function flush() {
            pose.forEach((p, el) => {
                el.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
                el.style.rotate = `${p.r.toFixed(2)}deg`;
                el.style.scale = `${p.sx.toFixed(3)} ${p.sy.toFixed(3)}`;
                el.style.opacity = p.o < 1 ? p.o : "";
            });
            was.forEach((p, el) => pose.has(el) || wipe(el));
            [was, pose] = [pose, was];
            pose.clear();
            body.classList.toggle("shaking", was.size > 0);
            return was.size > 0;
        }

        /* ---- Где что стоит, когда ничего не трясётся ---- */
        function measure() {
            was.forEach((p, el) => wipe(el));
            was.clear();
            boxes = new Map();
        }
        function box(el) {
            if (!boxes.has(el)) {
                const b = el.getBoundingClientRect();
                boxes.set(el, { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height });
            }
            return boxes.get(el);
        }
        // ch — буква на клавише, у «Ввода» и «Стереть» её нет
        const allKeys = () => [...keyboard.querySelectorAll(".key")].map(el => ({ el, ch: el.classList.contains("wide") ? "" : el.dataset.key.toUpperCase(), ...box(el) }));
        const cells = r => [...(board.children[r] ? board.children[r].children : [])];
        const enter = () => keyboard.querySelector(".key-enter");
        // Доска перерисовывается на каждой букве, поэтому клетку ищем заново: el()
        const allTiles = () => [...board.children].flatMap((row, r) => cells(r).map((el, c) => ({ el: () => cells(r)[c], ...box(el) })));
        function lastRow() {
            const v = view(), r = v ? v.row - 1 : -1;
            return r < 0 ? [] : cells(r).map((el, c) => ({ el: () => cells(r)[c], ch: el.textContent.trim().toUpperCase(), mark: ["correct", "present", "absent"].find(m => el.classList.contains(m)), ...box(el) })).filter(t => t.ch);
        }

        /* ---- Тряска, вспышки, волны и трещины ---- */
        const still = window.matchMedia("(prefers-reduced-motion: reduce)");
        function shake(p) {
            if (still.matches && !active) return; // от «Склероза» без движения доска не трясётся
            power = min(26, max(power, p));
        }
        // Волна от взрыва раскидывает ближние клавиши и строки
        function kick(x, y, p) {
            if (!kicks.length && !cur) measure();
            kicks.push({ x, y, p, t: now() });
            if (kicks.length > 5) kicks.shift();
        }
        function flash(color = "255,255,255", alpha = .5) {
            if (now() - lastFlash < FLASH_GAP) return;
            lastFlash = now();
            toy(.3, (q, W, H) => {
                D.stage.fillStyle = `rgba(${color},${alpha * (1 - q / .3)})`;
                D.stage.fillRect(0, 0, W, H);
            });
        }

        // Разбитый экран: каждая трещина живёт несколько секунд и затягивается от краёв к середине.
        // Сколы — картинки из Blender (tools/film/glass.py), не загрузились — рисуем линиями
        const CRACK_LIFE = 5.5, CRACK_HEAL = 1.8, CRACK_GROW = .14;
        let glass = null, cracks = [], sheet = null, panes = [];
        function loadGlass() {
            if (panes.length) return;
            panes = [0, 1, 2].map(i => Object.assign(new Image(), { src: `fun/film/glass/crack${i}.webp` }));
        }
        function crack(x, y, r) {
            if (!(active || cur) || cracks.length > 6) return;
            loadGlass();
            if (!glass) {
                glass = document.createElement("canvas");
                glass.className = "hard-glass";
                glass.setAttribute("aria-hidden", "true");
                body.append(glass);
            }
            const n = 9 + (Math.random() * 5 | 0), rays = [], ready = panes.filter(p => p.complete && p.naturalWidth), last = cracks.length && cracks[cracks.length - 1].pic;
            for (let i = 0; i < n; i++) {
                let a = (i + rand(-.3, .3)) / n * TAU, d = 0;
                const far = r * rand(.45, 1), ray = [[0, 0]];
                while (d < far) {
                    d += r * rand(.10, .24);
                    a += rand(-.16, .16);
                    ray.push([cos(a) * d, sin(a) * d]);
                }
                rays.push(ray);
            }
            // Два раза подряд один и тот же скол не показываем
            cracks.push({ x, y, r, rays, t: now(), pic: some(ready.length > 1 ? ready.filter(p => p !== last) : ready, 1)[0], turn: rand(0, TAU), flip: Math.random() < .5 ? -1 : 1 });
            if (film.fast()) {
                const s = Math.random() * 1000, chips = film.chips();
                film.toy(1.35, (q, S) => chips(S, q, x, y, r, s));
            }
            paintGlass();
            wake();
        }
        // Стекло прозрачное: холст стираем и рисуем заново, только когда что-то меняется
        function paintGlass() {
            const dpr = min(2, window.devicePixelRatio || 1), t = now();
            glass.width = innerWidth * dpr;
            glass.height = innerHeight * dpr;
            const g = glass.getContext("2d");
            cracks.forEach(c => {
                const k = 1 - smooth((t - c.t - CRACK_LIFE + CRACK_HEAL) / CRACK_HEAL), grow = min(1, .35 + (t - c.t) / CRACK_GROW * .65);
                if (k <= 0) return;
                g.setTransform(dpr, 0, 0, dpr, c.x * dpr, c.y * dpr);
                g.save();
                g.globalAlpha = min(1, k * 1.6);
                if (c.pic) {
                    g.rotate(c.turn);
                    g.scale(c.flip, 1);
                    const R = c.r * 1.2;
                    g.drawImage(k * grow < 1 ? fringe(c.pic, k * grow) : c.pic, -R, -R, R * 2, R * 2);
                } else {
                    D.circle(g, 0, 0, c.r * 1.3 * k);
                    g.clip();
                    paintCrack(g, c);
                }
                g.restore();
            });
        }
        // Скол, у которого видна только середина: мягкий край радиуса k
        function fringe(pic, k) {
            sheet = sheet || document.createElement("canvas");
            const n = sheet.width = sheet.height = 640, g = sheet.getContext("2d"), f = g.createRadialGradient(n / 2, n / 2, n / 2 * k * .72, n / 2, n / 2, n / 2 * k);
            g.drawImage(pic, 0, 0, n, n);
            f.addColorStop(0, "#000");
            f.addColorStop(1, "rgba(0,0,0,0)");
            g.globalCompositeOperation = "destination-in";
            g.fillStyle = f;
            g.fillRect(0, 0, n, n);
            return sheet;
        }
        // Возвращает true, пока на экране есть трещины
        function heal() {
            if (!cracks.length) return false;
            const t = now(), left = cracks.filter(c => t - c.t < CRACK_LIFE);
            if (left.some(c => t - c.t > CRACK_LIFE - CRACK_HEAL || !c.grown) || left.length !== cracks.length) {
                cracks = left;
                left.forEach(c => c.grown = t - c.t > CRACK_GROW);
                paintGlass();
            }
            return cracks.length > 0;
        }
        function clearGlass() {
            cracks = [];
            if (glass) glass.width = 0;
        }
        function paintCrack(g, { r, rays }) {
            const n = rays.length, lines = () => {
                g.beginPath();
                rays.forEach((ray, i) => {
                    ray.forEach(([px, py], j) => j ? g.lineTo(px, py) : g.moveTo(px, py));
                    const next = rays[(i + 1) % n];
                    [1, 2, 3].forEach(j => {
                        if (!ray[j] || !next[j] || (i * 7 + j * 5) % 4 === 0) return;
                        g.moveTo(...ray[j]);
                        g.lineTo(...next[j]);
                    });
                });
            };
            g.lineJoin = "round";
            g.save();
            g.translate(1.2, 1.6);
            lines();
            g.lineWidth = 2.2;
            g.strokeStyle = "rgba(0,0,0,.5)";
            g.stroke();
            g.restore();
            lines();
            g.lineWidth = 1;
            g.strokeStyle = "rgba(235,245,255,.62)";
            g.stroke();
            D.circle(g, 0, 0, r * .035);
            g.fillStyle = "rgba(235,245,255,.55)";
            g.fill();
        }
        // Стекло осыпается
        function shatter() {
            if (!cracks.length) return;
            clearGlass();
            A.crash();
            if (film.fast()) {
                const s = Math.random() * 1000, chips = film.chips();
                film.toy(1.35, (q, S) => chips(S, q, innerWidth / 2, innerHeight * .4, max(innerWidth, innerHeight) * .5, s, 46, true));
                return wake();
            }
            const bits = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random() * .9, s: rand(14, 52), a: rand(0, 6), v: rand(-1, 1), k: rand(.3, 1) }));
            toy(1.3, (q, W, H) => bits.forEach(b => D.at(D.stage, b.x * W + b.v * q * 90, b.y * H + q * q * 900 * b.k + q * 40, b.a + b.v * q * 6, 1, 1, () => {
                const g = D.stage;
                g.beginPath();
                g.moveTo(-b.s * .5, b.s * .4);
                g.lineTo(b.s * .1, -b.s * .6);
                g.lineTo(b.s * .5, b.s * .3);
                g.closePath();
                D.paint(g, `rgba(215,232,255,${.28 * (1 - q / 1.3)})`, `rgba(255,255,255,${.7 * (1 - q / 1.3)})`, 1);
            })));
        }

        function boomAt(x, y, r, dur = .7, kind) {
            if (film.fast()) {
                const s = Math.random() * 1000, bang = film.bang();
                film.toy(1.25, (q, S) => bang(S, q, x, y, r, s, kind));
                return wake();
            }
            const s = Math.random() * 1e6 | 0;
            toy(dur + .5, q => {
                D.boom(D.stage, s, x, y, r, q / dur);
                D.burst(D.stage, s + 1, 12, x, y, q, { u: r / 14, speed: 120, life: dur + .3, size: 2 });
            });
        }

        // Обводка крупного текста дорогая, поэтому надпись рисуем один раз в картинку
        function title(text) {
            let pic, w, h;
            toy(1.5, (q, W, H, u) => {
                const g = D.stage;
                if (!pic) {
                    const size = min(84, 17 * u), dpr = min(2, devicePixelRatio || 1);
                    w = W;
                    h = size * 2;
                    pic = document.createElement("canvas");
                    pic.width = Math.round(w * dpr);
                    pic.height = Math.round(h * dpr);
                    const c = pic.getContext("2d");
                    c.scale(dpr, dpr);
                    D.title(c, text, w / 2, h / 2, w * .9, size, 1, { flat: true });
                }
                D.at(g, W / 2, H * .20, sin(q * 30) * .03, elastic(seg(q, .02, .6)), undefined, () => {
                    g.globalAlpha = 1 - seg(q, 1.2, 1.5);
                    g.drawImage(pic, -w / 2, -h / 2, w, h);
                    g.globalAlpha = 1;
                });
            });
        }

        function bubble(g, text, x, y, k) {
            const size = min(26, innerWidth * .05);
            D.at(g, x, y, sin(now() * 3) * .02, elastic(k), undefined, () => {
                g.font = `800 ${size}px ${D.FONT}`;
                g.textAlign = "center";
                g.textBaseline = "middle";
                const w = min(g.measureText(text).width, innerWidth * .56), h = size * 1.9;
                D.box(g, -w / 2 - size * .7, -h / 2, w + size * 1.4, h, size * .6);
                g.moveTo(w * .12, h * .42);
                g.lineTo(w * .30, h * .95);
                g.lineTo(w * .30, h * .42);
                D.paint(g, "#fff", D.INK, 4);
                D.paint(g, "#fff");
                g.fillStyle = D.INK;
                g.fillText(text, 0, 1, w);
            });
        }

        const G = {
            A, board, keyboard, app, put, box, shake, kick, flash, crack, rand, lastRow, bubble,
            keys: allKeys, tiles: allTiles,
            get W() {
                return innerWidth;
            },
            get H() {
                return innerHeight;
            }
        };

        /* ---- Неприятности, которым трёхмерный движок не нужен ---- */
        const TROUBLES = {
            quake() {
                const b = box(board);
                return {
                    title: "ЗЕМЛЕТРЯСЕНИЕ", T: 3.6,
                    cues: [[0, () => {
                        A.thunder();
                        A.rumble(3);
                        flash("255,240,200", .4);
                        crack(b.x - b.w * .3, b.y, b.w);
                    }], [1.2, () => {
                        A.crumble(1.4);
                        crack(b.x + b.w * .4, b.y + b.h * .3, b.w * .9);
                    }]],
                    frame(q) {
                        const k = 1 - ease(q, 2.6, 3.6);
                        shake(21 * k);
                        put(board, { r: sin(q * 5) * 4 * k });
                        put(keyboard, { x: sin(q * 23) * 7 * k, r: sin(q * 7) * 1.2 * k });
                    }
                };
            },
            flip: () => ({
                title: "ПЕРЕВОРОТ!", T: 5,
                cues: [[0, A.boing], [4.4, A.boing]],
                frame: q => put(board, { r: 180 * (outBack(seg(q, 0, .7)) - outBack(seg(q, 4.3, 5))) })
            }),
            mirror: () => ({
                title: "ЗАЗЕРКАЛЬЕ", T: 6,
                cues: [[0, A.whoosh], [5.4, A.whoosh]],
                frame(q) {
                    const k = 1 - 2 * (ease(q, 0, .6) - ease(q, 5.4, 6));
                    put(board, { sx: k });
                    put(keyboard, { sx: k });
                }
            }),
            tiny: () => ({
                title: "УМЕНЬШИЛИ", T: 6,
                cues: [[0, () => A.whistleDown(.6)], [5.2, () => A.whistleUp(.5)], [5.7, A.boing]],
                frame(q) {
                    const k = outBack(seg(q, 0, .7)) - elastic(seg(q, 5.2, 6));
                    put(app, { s: 1 - .66 * k, x: sin(q * 1.3) * innerWidth * .16 * k, y: cos(q * 1.7) * innerHeight * .14 * k, r: sin(q * 2.1) * 9 * k });
                }
            }),
            dark() {
                const eyes = Array.from({ length: 4 }, (_, i) => ({ x: rand(.08, .92), y: rand(.1, .9), t: rand(.8, 4.4), s: rand(12, 24) }));
                return {
                    title: "СВЕТ ВЫРУБИЛИ", T: 6.4,
                    cues: [[0, A.clunk], [.1, () => A.whistleDown(.5)], [.8, () => A.crickets(5)], [2.4, A.hm]],
                    // Фонарик ходит между строкой ввода и клавиатурой
                    draw(g, q, W, H) {
                        const v = view(), cell = v && cells(min(v.row, v.tries - 1))[min(v.caret, v.n - 1)], keys = box(keyboard);
                        if (!cell) return;
                        const c = box(board), row = cell.getBoundingClientRect(), k = .5 - .5 * cos(q * 2.4);
                        const x = lerp(row.left + row.width / 2 || c.x, keys.x + keys.w * .4 * sin(q * 1.7), k), y = lerp(row.top + row.height / 2, keys.y, k);
                        this.spot = [x, y, min(190, W * .36)];
                        const r = this.spot[2], a = .96 * min(1, q * 5) * (1 - seg(q, 6, 6.4)), hole = g.createRadialGradient(x, y, r * .45, x, y, r);
                        hole.addColorStop(0, "rgba(0,0,0,0)");
                        hole.addColorStop(1, `rgba(0,0,0,${a})`);
                        g.fillStyle = hole;
                        g.fillRect(0, 0, W, H);
                        eyes.forEach((e, i) => { // кто-то смотрит из темноты
                            const o = seg(q, e.t, e.t + .12) * (1 - seg(q, e.t + 1.4, e.t + 1.5)), ex = e.x * W, ey = e.y * H;
                            if (!o || Math.hypot(ex - x, ey - y) < r * .8) return;
                            [-1, 1].forEach(s => {
                                D.circle(g, ex + s * e.s * .9, ey, e.s * .62, e.s * .62 * ((q * 1.3 + i) % 1 < .08 ? .1 : 1) * o);
                                D.paint(g, "#ffe27a");
                                D.circle(g, ex + s * e.s * .9 + clamp((x - ex) / 60, -1, 1) * e.s * .22, ey, e.s * .16, e.s * .34 * o);
                                D.paint(g, "#17111f");
                            });
                        });
                    }
                };
            },
            // Буквы меняются местами по всей клавиатуре — и ещё раз после каждого нажатия
            drunk() {
                const keys = allKeys().filter(k => k.ch), at = keys.map((_, i) => i);
                let from = at.slice(), to = at.slice(), t0 = 0, q0 = 0;
                const mix = q => {
                    from = to;
                    to = some(at, at.length);
                    t0 = q;
                    A.boing();
                };
                return {
                    title: "КЛАВА В ЗАПОЕ", T: 9,
                    cues: [[.02, () => A.laugh(7, .7)], [.05, () => mix(.05)], [3, () => mix(3)], [5.6, () => mix(5.6)], [8.3, () => {
                        from = to;
                        to = at;
                        t0 = 8.3;
                        A.whoosh();
                    }]],
                    key: () => q0 > .8 && q0 < 8 && mix(q0),
                    // С настоящей клавиатуры печатается буква, которая сейчас стоит на месте нажатой
                    becomes(k) {
                        const i = to.indexOf(keys.findIndex(key => key.el.dataset.key === k));
                        return i < 0 ? k : keys[i].el.dataset.key;
                    },
                    frame(q) {
                        q0 = q;
                        const f = outBack(seg(q, t0, t0 + .5)), tipsy = ease(q, 0, .4) * (1 - ease(q, 8.3, 8.8));
                        keys.forEach((k, i) => {
                            const a = keys[from[i]], b = keys[to[i]];
                            put(k.el, { x: lerp(a.x, b.x, f) - k.x, y: lerp(a.y, b.y, f) - k.y - sin(clamp(f) * Math.PI) * 24, r: sin(q * 4 + i * 2) * 12 * tipsy });
                        });
                    }
                };
            },
            // Гравитация выключилась
            float() {
                const keys = allKeys(), tiles = allTiles(), up = min(170, innerHeight * .2), side = min(up, innerWidth * .16);
                // За край экрана клавиши не улетают: по ним ещё печатать
                const inside = (at, d, size, room) => clamp(at + d, size / 2 + 4, room - size / 2 - 4) - at;
                const drift = (i, q, k, a, b = a) => ({ x: sin(q * .9 + i * 2.1) * b * k, y: -(a * .5 + (i * 37 % 23) / 23 * a) * k + cos(q * 1.3 + i) * 9 * k, r: sin(q * .8 + i * 1.7) * 44 * k });
                return {
                    title: "НЕВЕСОМОСТЬ", T: 7,
                    cues: [[0, () => A.theremin(3)], [.4, () => A.space(4)], [6, () => {
                        A.clatter();
                        shake(20);
                    }], [6.25, A.crash]],
                    frame(q) {
                        const k = ease(q, .1, 2.2) * (1 - bounce(seg(q, 5.7, 6.7)));
                        keys.forEach((n, i) => {
                            const d = drift(i, q, k, up, side);
                            put(n.el, { x: inside(n.x, d.x, n.w, innerWidth), y: inside(n.y, d.y, n.h, innerHeight), r: d.r });
                        });
                        tiles.forEach((n, i) => put(n.el(), drift(i + 50, q, k, up * .28)));
                    }
                };
            },
            // «Ввод» отрастил ножки и не даётся
            runner() {
                const key = enter(), home = box(key), text = ["ДОГОНИ!", "НЕ-А", "МИМО!", "ЛАДНО, ЖМИ"];
                let left = 3, p = { x: 0, y: 0 }, from = p, t0 = 0, q0 = 0, said = -9;
                const jump = () => {
                    from = p;
                    p = left ? { x: rand(.12, .88) * innerWidth - home.x, y: rand(.25, .9) * innerHeight - home.y } : p;
                    t0 = said = q0;
                    A.pop();
                    A.pedal(.5);
                };
                const block = e => {
                    if (!left || q0 > 8.4) return false;
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (e.type === "click") return true;
                    left--;
                    jump();
                    return true;
                };
                const types = ["pointerdown", "click"];
                types.forEach(t => key.addEventListener(t, block, true));
                return {
                    title: "ЛОВИ ВВОД!", T: 9,
                    cues: [[.5, () => jump()], [8.4, A.whoosh]],
                    press: e => e.key === "Enter" && block(e),
                    end: () => types.forEach(t => key.removeEventListener(t, block, true)),
                    frame(q) {
                        q0 = q;
                        const f = smooth(seg(q, t0, t0 + .55)), run = f < 1 && t0 ? 1 : 0, back = 1 - ease(q, 8.4, 9);
                        put(key, { x: lerp(from.x, p.x, f) * back, y: (lerp(from.y, p.y, f) - abs(sin(q * 19)) * 12 * run) * back, r: sin(q * 19) * 9 * run + sin(q * 3) * 3 });
                    },
                    draw(g, q) {
                        const b = key.getBoundingClientRect(), x = b.left + b.width / 2, run = seg(q, t0, t0 + .55) < 1 ? 1 : 0, s = b.height;
                        this.running = !!run && t0 > 0;
                        if (!this.scene) [-1, 1].forEach(k => { // без объёмного движка ножки рисуем сами
                            const a = run ? sin(q * 26) * k : 0;
                            g.lineCap = "round";
                            g.beginPath();
                            g.moveTo(x + k * s * .22, b.bottom - 2);
                            g.lineTo(x + k * s * .22 + a * s * .2, b.bottom + s * .3);
                            D.paint(g, null, D.INK, s * .14);
                            D.paint(g, null, "#cfd6ca", s * .07);
                            D.circle(g, x + k * s * .22 + a * s * .2 + s * .06, b.bottom + s * .34, s * .17, s * .1);
                            D.paint(g, "#e2342b", D.INK, 2);
                            D.circle(g, x + k * s * .2, b.top - s * .05, s * .18);
                            D.paint(g, "#fff", D.INK, 2.5);
                            D.circle(g, x + k * s * .2 + sin(q * 7) * s * .05, b.top - s * .03, s * .075);
                            D.paint(g, D.INK);
                        });
                        if (q - said < 1.1) bubble(g, text[3 - left], clamp(x - 30, 90, innerWidth - 90), max(40, b.top - s * 1.3), seg(q - said, 0, .3));
                    }
                };
            },
            glitch() {
                const parts = [board, ...document.querySelectorAll(".kb-row, .game-header, #message")], bars = Array.from({ length: 14 }, () => [rand(0, 1), rand(.004, .03), rand(-.1, .6), rand(.2, .8), Math.random() * 3 | 0]);
                return {
                    title: "ОШ#БК@ 0xЖ0П4", T: 3.6,
                    cues: [[0, A.glitch], [1.1, A.zap], [1.9, A.glitch], [3, A.beep]],
                    frame(q) {
                        const n = Math.floor(q * 13), k = 1 - ease(q, 2.9, 3.4);
                        parts.forEach((el, i) => {
                            const h = abs(sin(n * 12.9 + i * 78.2) * 43758.5) % 1, m = abs(sin(n * 4.1 + i * 9.7) * 4375.8) % 1;
                            if (h > .45) put(el, { x: (m - .5) * 90 * k, y: (h - .7) * 22 * k, sx: 1 + (m - .5) * .4 * k, r: h > .9 ? (m - .5) * 16 * k : 0 });
                        });
                        if (n % 9 === 0) shake(12 * k);
                    },
                    draw(g, q, W, H) {
                        const n = Math.floor(q * 10), k = 1 - ease(q, 2.9, 3.4);
                        bars.forEach(([y, h, x, w, c], i) => {
                            if ((n + i) % 3) return;
                            g.fillStyle = ["rgba(0,240,255,.34)", "rgba(255,0,140,.34)", "rgba(255,255,255,.16)"][c];
                            g.fillRect(((x + n * .13) % 1.2 - .2) * W, (y + n * .07) % 1 * H, w * W * k, h * H);
                        });
                    }
                };
            },
            // На клавишах чужие картинки, но сами клавиши работают как раньше
            alien() {
                const keys = allKeys().filter(k => k.ch), pics = some(FAKE, keys.length);
                let on = null;
                const set = value => {
                    if (on === value) return;
                    on = value;
                    keys.forEach((k, i) => value ? k.el.dataset.fake = pics[i % pics.length] : delete k.el.dataset.fake);
                };
                return {
                    title: "КЛАВИШИ ПОДМЕНИЛИ", T: 8,
                    cues: [[0, A.whoosh], [.4, A.wow], [7.4, A.whoosh]],
                    end: () => set(false),
                    frame(q) {
                        set(q > .25 && q < 7.65);
                        const k = abs(cos(Math.PI * (seg(q, 0, .5) + seg(q, 7.4, 7.9))));
                        keys.forEach(n => put(n.el, { sx: max(.05, k) }));
                    }
                };
            },
            // Реклама из двухтысячных: закроешь одну — вылезут две
            ads() {
                const layer = document.createElement("div"), list = some(ADS, ADS.length);
                let n = 0, spare = 3;
                layer.className = "hard-ads";
                layer.setAttribute("aria-hidden", "true");
                const add = () => {
                    const [head, text, yes] = list[n++ % list.length], w = document.createElement("div");
                    w.className = "hard-ad";
                    w.innerHTML = `<b>${head}<i>×</i></b><p>${text}</p><s>${yes}</s>`;
                    layer.append(w);
                    w.style.left = rand(0, max(0, innerWidth - w.offsetWidth)) + "px";
                    w.style.top = rand(44, max(44, innerHeight - w.offsetHeight)) + "px";
                    A.pop();
                };
                layer.addEventListener("click", e => {
                    const w = e.target.closest(".hard-ad");
                    if (!w) return;
                    w.remove();
                    A.clunk();
                    if (spare-- > 0) [0, 180].forEach(ms => setTimeout(() => layer.isConnected && add(), ms));
                });
                body.append(layer);
                return {
                    title: "", T: 10,
                    cues: [...[0, .5, .9, 1.4, 2.1, 3.2].map(t => [t, add]), [9.4, () => A.whistleDown(.5)]],
                    end: () => layer.remove(),
                    frame: q => layer.style.opacity = 1 - seg(q, 9.5, 10)
                };
            },
            // Клавиатура и доска забыли, что какого цвета
            amnesia: () => ({
                title: "СКЛЕРОЗ", T: 10,
                cues: [[0, A.hm], [.3, () => body.classList.add("amnesia")], [9.4, A.wow]],
                end: () => body.classList.remove("amnesia"),
                frame: q => q > 9.5 && body.classList.remove("amnesia")
            }),
            // Обновление, которое никто не просил
            update() {
                const el = document.createElement("div");
                el.className = "hard-update";
                el.setAttribute("aria-hidden", "true");
                el.innerHTML = "<b>Вордли обновляется</b><i><s></s></i><span></span><small></small>";
                const [, bar, num, note] = el.children, notes = ["Не выключайте холодильник", "Удаляем букву Ё", "Переводим алфавит на зимнее время", "Почти готово", "Почти", "Ой", "Шутка. Играем дальше"];
                body.append(el);
                return {
                    title: "", T: 6.4,
                    cues: [[0, A.womp], [2.2, A.beep], [4.3, () => A.whistleDown(.7)], [5.3, () => A.laugh(8, 1.1)]],
                    end: () => el.remove(),
                    frame(q) {
                        const p = q < 4.3 ? 99 * outC(seg(q, .1, 2.4)) : lerp(99, 3, smooth(seg(q, 4.3, 5.1)));
                        bar.firstChild.style.width = p + "%";
                        num.textContent = Math.floor(p) + " %";
                        note.textContent = notes[q < .9 ? 0 : q < 1.7 ? 1 : q < 2.4 ? 2 : q < 3.4 ? 3 : q < 4.3 ? 4 : q < 5.3 ? 5 : 6];
                        el.style.opacity = seg(q, 0, .15) * (1 - seg(q, 6, 6.4));
                    }
                };
            }
        };

        /* ---- Кто сейчас безобразничает ---- */
        function finish() {
            if (!cur) return;
            const done = cur;
            cur = null;
            if (done.end) done.end();
        }
        function all() {
            const make = film.tricks();
            if (make && !extra) extra = make(G);
            return make ? { ...TROUBLES, ...extra } : TROUBLES;
        }
        // К плоскому приколу приходит трёхмерный гость: его сцена, реплики и звуки добавляются к своим
        function invite(it) {
            const make = !it.scene && film.decor();
            if (make && !guests) guests = make(G);
            const guest = make && guests(it.name);
            if (!guest) return it;
            const draws = [it.draw, guest.draw].filter(Boolean);
            it.scene = guest.scene;
            it.T = guest.T || it.T;
            it.cues = [...(it.cues || []), ...(guest.cues || [])].sort((a, b) => a[0] - b[0]);
            if (draws.length) it.draw = (...a) => draws.forEach(f => f.apply(it, a));
            return it;
        }
        function run(name) {
            loadGlass();
            const list = all();
            if (!list[name]) name = some(Object.keys(TROUBLES), 1)[0];
            finish();
            measure();
            cur = invite({ name, start: now(), q: 0, cue: 0, ...list[name]() });
            nextTrouble = now() + cur.T + rand(4, 8);
            if (cur.signs) film.signs(cur.signs);
            if (cur.title) title(cur.title);
            wake();
        }
        // Пока не покажем все, не повторяемся. Краб и подарок ходят только с картами, а peek — для скучающих
        function next() {
            if (!bag.length) bag = some(Object.keys(all()).filter(n => !["peek", "crab", "gift"].includes(n)), 99);
            run(bag.pop());
        }

        function start() {
            active = true;
            power = rage = 0;
            bag = [];
            nextTrouble = now() + rand(5, 8);
            body.classList.add("hard");
            A.siren(1.2);
            title("ЖЕСТЬ");
            shake(14);
        }
        const later = (fn, ms) => timers.push(setTimeout(() => active && fn(), ms));

        function stop() {
            finish();
            kicks = [];
            power = 0;
            measure();
            clearGlass();
            body.classList.remove("shaking");
            if (!active) return;
            active = false;
            timers.forEach(clearTimeout);
            timers = [];
            body.classList.remove("hard");
        }

        // Экран повернули: сценке, которая помнит места клавиш, нужны новые — начинаем её заново.
        // Остальные идут дальше. Полоска адреса на телефоне меняет только высоту, это не в счёт
        const STEADY = ["quake", "flip", "mirror", "tiny", "dark", "glitch", "ads", "amnesia", "update", "peek"];
        let width = innerWidth, turning = 0;
        addEventListener("resize", () => {
            measure();
            kicks = [];
            clearGlass();
            if (width === innerWidth) return;
            width = innerWidth;
            clearTimeout(turning);
            turning = setTimeout(() => {
                if (!cur || STEADY.includes(cur.name)) return;
                if (cur.T - cur.q < 2) finish();
                else run(cur.name);
            }, 250);
        });

        return {
            get on() {
                return active;
            },
            // Идёт сценка: другие приколы подождут
            get busy() {
                return !!cur;
            },
            set(value) {
                if (value && !active) start();
                else if (!value && active) stop();
            },
            stop,
            run,
            // Умеем ли такую сценку: трёхмерные появляются, когда загрузится движок
            has: name => name in all(),
            calm: finish,
            // Кадр: сдвигает доску и клавиши. Возвращает true, пока есть что двигать
            frame(dt, gap) {
                const t = now();
                if (cur && gap > .25) cur.start = min(t, cur.start + gap - .05); // вкладку прятали: сценка ждала
                if (cur) {
                    const q = cur.q = t - cur.start;
                    while (cur && cur.cues && cur.cue < cur.cues.length && cur.cues[cur.cue][0] <= q) cur.cues[cur.cue++][1]();
                    if (q >= cur.T) finish();
                    else if (cur.frame) cur.frame(q);
                }
                power = power < .4 ? 0 : power * exp(-5 * dt);
                if (power) {
                    const k = power * (innerWidth < 521 ? .6 : 1), x = sin(t * 73) * k, y = cos(t * 91) * k, r = sin(t * 57) * k * .12;
                    shaken.forEach(el => put(el, { x, y, r }));
                    // Клавиатура трясётся слабо, иначе на телефоне терялись бы нажатия
                    put(keyboard, { x: x * .12, y: y * .12 });
                }
                kicks = kicks.filter(k => t - k.t < .9);
                if (kicks.length) {
                    const push = (el, b) => kicks.forEach(k => {
                        const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy) || 1, a = k.p * exp(-d / 210 - (t - k.t) * 5.2) * cos((t - k.t) * 17);
                        if (abs(a) > .4) put(el, { x: dx / d * a, y: dy / d * a, r: a * .3 * (dx > 0 ? 1 : -1) });
                    });
                    allKeys().forEach(k => push(k.el, k));
                    [...board.children].forEach(row => push(row, box(row)));
                }
                const cracked = heal();
                return flush() || !!cur || cracked;
            },
            // Плоская часть сценки
            draw(g, W, H) {
                if (cur && cur.draw) cur.draw(g, cur.q, W, H);
            },
            // Трёхмерная часть сценки
            get solid() {
                return !!cur && !!cur.scene;
            },
            scene(S) {
                if (cur.live) S.live(g => cur.live(g, cur.q));
                cur.scene(cur.q, S, cur);
            },
            // Нажатие, которое сценка не пропускает в игру
            press(e) {
                if (!cur || !cur.press) return false;
                const v = view();
                // Имя клавиши — русская буква при любой раскладке, как в игре
                return !!cur.press(e, e.key === "Enter" ? "enter" : v && v.letter ? v.letter(e) : "");
            },
            // Клавиша не работает: её украли, съели или на ней спят. k — буква, «enter» или «back»
            eats: (k, repeat) => !!cur && !!cur.eats && cur.eats(k, repeat),
            // Какая буква печатается вместо нажатой на настоящей клавиатуре
            becomes: k => cur && cur.becomes ? cur.becomes(k) : k,
            // Напечатана или стёрта буква
            key(k) {
                if (cur && cur.key) cur.key(k);
                if (!active) return shake(5); // обычный режим: лёгкая тряска
                const t = now(), v = view();
                rage = t - lastHit < .45 ? min(12, rage + 1) : 0; // чем быстрее печать, тем злее
                lastHit = t;
                shake(8 + rage * 1.3);
                A.hit(.5 + rage * .04);
                const cell = v && cells(v.row)[k === "back" ? v.caret : v.caret - 1];
                if (cell) {
                    const b = cell.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
                    boomAt(x, y, b.width * (.75 + rage * .05), .4);
                    if (rage > 2 && !cur) kick(x, y, 10 + rage * 3);
                }
                const btn = keyboard.querySelector(`.key[data-key="${k}"]`);
                if (btn) launch(btn);
                if (v && v.caret === v.n || rage > 5) flash("255,245,220", .3);
            },
            tile(el, mark) {
                if (!active) return;
                const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
                boomAt(x, y, b.width * (mark === "correct" ? 1.5 : .9), .55, mark);
                A.boom(mark === "correct" ? .5 : .25);
                shake(mark === "correct" ? 18 : 10);
                if (!cur) kick(x, y, mark === "correct" ? 34 : 14);
            },
            warn() {
                if (!active) return;
                A.alarm(.6);
                shake(24);
                flash("255,190,120", .4);
            },
            row(zero) {
                if (!active) return;
                nextTrouble = max(nextTrouble, now() + 3);
                if (zero) later(() => {
                    A.boom(1.2);
                    boomAt(innerWidth / 2, innerHeight * .4, min(260, innerWidth * .45), 1.1);
                    crack(innerWidth / 2 + rand(-120, 120), innerHeight * rand(.25, .5), min(innerWidth, innerHeight) * .4);
                    if (!cur) kick(innerWidth / 2, innerHeight * .4, 90);
                    flash();
                    shake(26);
                }, 250);
            },
            end() {
                finish();
                shatter();
                if (!active) return;
                for (let i = 0; i < 4; i++) later(() => {
                    boomAt(rand(.15, .85) * innerWidth, rand(.2, .8) * innerHeight, min(150, innerWidth * .28));
                    A.boom(.6);
                    shake(20);
                    flash("255,230,170", .35);
                }, i * 300);
            },
            // Раз в полсекунды: не пора ли устроить неприятность
            check(playing) {
                if (!active || cur) return;
                if (!playing) nextTrouble = now() + rand(4, 7);
                else if (now() > nextTrouble) next();
            },
            get names() {
                return Object.keys(all());
            }
        };

        // Нажатая клавиша отлетает: улетает копия, сама кнопка остаётся на месте
        function launch(btn) {
            const b = btn.getBoundingClientRect(), copy = btn.cloneNode(true);
            if (!b.width) return;
            copy.removeAttribute("data-key");
            copy.disabled = false;
            copy.tabIndex = -1;
            copy.setAttribute("aria-hidden", "true");
            copy.classList.add("hard-fly");
            copy.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;` +
                `--fx:${rand(-160, 160)}px;--fr:${rand(-540, 540)}deg`;
            body.append(copy);
            copy.addEventListener("animationend", () => copy.remove());
            setTimeout(() => copy.remove(), 1200);
        }
    };
})();
