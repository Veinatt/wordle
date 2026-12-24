/* =========================================================================
   Режиссёр угара: решает, какой мультик или прикол показать.
   Мультики крутит проектор (fun/projector.js), неприятности устраивает fun/hard.js.
   Игра сообщает о событиях через WordleFun.on(имя, данные).
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound, Film = window.FunFilm, Head = window.FunHead;
    const { seg, lerp, outC } = D;
    const SHOW_KEY = "wordle-fun-show-v1", SEEN_KEY = "wordle-fun-seen-v2";
    const reduced = () => !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let show = !reduced();
    let room = null; // сетевая комната: { on, hard, host, prank, setHard }
    const HARD_KEY = "wordle-fun-hard-v1";
    let hardOwn = false; // «Жесть» вне комнаты, в комнате её включает хост
    // В комнате без хохотушек тихо у всех; свой выключатель сильнее режима комнаты
    const roomQuiet = () => !!room && !room.on;
    const live = () => show && !roomQuiet();
    let applied = null;
    function applyLive() {
        // В меню и после раунда «Жесть» отдыхает — включает её checkHard
        if (!live() || !(room ? room.hard : hardOwn)) hard.set(false);
        if (live() === applied) return;
        applied = live();
        Head.set(applied);
        if (!applied) {
            stop();
            hard.stop();
        }
        loop();
    }
    let seen = [];
    try {
        const saved = localStorage.getItem(SHOW_KEY);
        if (saved !== null) show = saved === "1";
        hardOwn = localStorage.getItem(HARD_KEY) === "1";
        seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || [];
    } catch (e) {}
    const unlocked = /[?&]ugar=1/.test(location.search); // для показа: открыты все мультики

    const save = (key, value) => {
        try {
            localStorage.setItem(key, value);
        } catch (e) {}
    };

    /* ---- Холст на весь экран: мультики и мелкие эффекты ---- */
    const canvas = document.createElement("canvas");
    canvas.className = "fun-stage";
    canvas.setAttribute("aria-hidden", "true");
    const g = canvas.getContext("2d");
    let scene = null, toys = [], pending = null, looping = false, view = null, dirty = false;
    const now = () => performance.now() / 1000;
    D.stage = g;
    let prevTick = 0;

    function resize() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(window.innerWidth * dpr);
        canvas.height = Math.round(window.innerHeight * dpr);
        return dpr;
    }

    /* ---- Запасной финал: движок ещё не загрузился или видеокарта его не тянет ---- */
    function finale(won, word) {
        const text = won ? "ПОБЕДА!" : "МИМО!", shots = Array.from({ length: 6 }, (_, i) => ({ t: .5 + i * .38, x: .14 + .72 * ((i * 5 + 2) % 7) / 6, y: .2 + .55 * ((i * 3 + 1) % 5) / 4 }));
        return {
            T: 4.2,
            cues: won ? [[.1, s => s.fanfare()], ...shots.map(b => [b.t, s => s.boom(.6)]), [1, s => s.cheer(2)]] : [[.1, s => s.whistleDown(.5)], [.6, s => { s.thud(); s.womp(); }]],
            draw(t, W, H, u) {
                const fall = won ? 0 : (1 - D.bounce(seg(t, .1, 1))) * H * .7;
                D.rays(g, W, H, W / 2, H * .45, won ? "#3b1466" : "#1b2130", won ? "#5a1f94" : "#232b3d", t * .25);
                if (won) shots.forEach((b, i) => {
                    D.boom(g, i + 3, b.x * W, b.y * H, 15 * u, (t - b.t) / .9);
                    D.burst(g, i + 20, 26, b.x * W, b.y * H, t - b.t, { u, speed: 90, size: 2, life: 1.6 });
                });
                D.title(g, text, W / 2, H * .42 - fall, W * .86, 19 * u, seg(t, .1, .8), won ? {} : { rot: -.06, cols: ["#fff", "#cfd8ea", "#7f8fb0"], side: "#2b3350" });
                D.label(g, word.toUpperCase(), W / 2, H * .62, W * .8, 7 * u, { scale: D.elastic(seg(t, .9, 1.5)) });
            }
        };
    }

    // Кадр мультика и подсказка, как его пропустить
    function drawScene(t, dt, W, H) {
        const T = scene.S.T, u = Math.min(W / 100, H / 130);
        if (scene.id) Film.frame(t, dt, W, H, g);
        else {
            // Кадр открывается и закрывается кругом
            const r = Math.hypot(W, H) / 2 * Math.min(outC(seg(t, 0, .35)), outC(1 - seg(t, T - .35, T)));
            g.save();
            D.circle(g, W / 2, H / 2, r);
            g.clip();
            scene.S.draw(t, W, H, u);
            g.restore();
        }
        if (t < .8 || t > T - .5) return;
        g.font = `600 13px ${D.FONT}`;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.lineWidth = 4;
        g.lineJoin = "round";
        g.strokeStyle = "rgba(0,0,0,.7)";
        g.strokeText("Нажмите, чтобы пропустить", W / 2, H - 16);
        g.fillStyle = "#fff";
        g.fillText("Нажмите, чтобы пропустить", W / 2, H - 16);
    }

    function loop() {
        if (looping) return;
        looping = true;
        prevTick = now(); // пока спали, время не шло
        requestAnimationFrame(tick);
    }

    function tick() {
        let busy = false;
        try {
            const t = now(), gap = t - prevTick, dt = Math.min(.05, gap);
            prevTick = t;
            const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, u = Math.min(W / 100, H / 130);
            // Сначала двигаем доску и клавиши: рисунки смотрят, где они
            if (hard.frame(dt, gap)) busy = true;
            if (scene || toys.length || hard.busy || dirty) {
                if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) resize();
                g.setTransform(dpr, 0, 0, dpr, 0, 0);
                g.clearRect(0, 0, W, H);
                dirty = scene || toys.length || hard.busy;
            }
            // Видеокарта забрала холст посреди мультика
            if (scene && scene.id && !Film.ready) endScene();
            if (scene) {
                // Долгий кадр (первый, например) не должен съедать начало мультика
                if (scene.start === null) scene.start = t;
                else if (gap > .25) scene.start += gap - .05;
                const q = t - scene.start, S = scene.S;
                while (scene.cue < S.cues.length && S.cues[scene.cue][0] <= q) S.cues[scene.cue++][1](A);
                if (q >= S.T) endScene();
                else drawScene(q, gap, W, H);
                busy = true;
            } else {
                hard.draw(g, W, H);
                if (Film.over(gap, W, H, hard.solid ? hard.scene : null)) busy = true;
            }
            toys = toys.filter(toy => t - toy.start < toy.dur);
            toys.forEach(toy => {
                if (t >= toy.start) toy.draw(t - toy.start, W, H, u);
            });
            // Под мультиком голову не видно
            if (!scene && Head.frame()) busy = true;
            if (toys.length || dirty) busy = true;
            peek();
        } catch (err) {
            console.error("Угар сломался:", err);
            scene = null;
            toys = [];
            Film.clear();
            Film.hide();
            hard.stop();
            canvas.classList.remove("on");
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, canvas.width, canvas.height);
            looping = false;
            return;
        }
        looping = busy;
        if (busy) requestAnimationFrame(tick);
    }

    function play(id, info) {
        stop();
        hard.calm();
        Film.clear();
        const solid = Film.ready;
        scene = { id: solid ? id : "", S: solid ? Film.start(id, info) : finale(info.won, info.word), start: null, cue: 0 };
        canvas.classList.add("on");
        if (solid && !seen.includes(id)) {
            seen.push(id);
            save(SEEN_KEY, JSON.stringify(seen));
        }
        loop();
    }

    function endScene() {
        scene = null;
        canvas.classList.remove("on");
        Film.hide();
        dirty = true;
        renderMenu();
        loop();
    }

    function stop() {
        clearTimeout(pending);
        pending = null;
        if (scene) {
            A.stop();
            endScene();
        }
    }

    // Любое нажатие пропускает мультик и до игры не доходит
    ["pointerdown", "click"].forEach(type => canvas.addEventListener(type, e => {
        e.preventDefault();
        e.stopPropagation();
        if (type === "click") stop();
    }));
    window.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (!scene) {
            if (root && !root.contains(e.target)) hard.press(e);
            return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) stop();
    }, true);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else loop();
    });

    /* ---- Выбор мультика ---- */
    let last = "";
    function choose(list) {
        const fresh = list.filter(id => !seen.includes(id) && id !== last);
        const pool = fresh.length ? fresh : list.filter(id => id !== last);
        return last = pool[Math.floor(Math.random() * pool.length)];
    }

    const WINS = ["strike", "dance", "heist", "rocket", "neon", "kaiju"];
    const FAILS = ["gutter", "funeral", "wasted", "meteor", "ufo", "toilet"];
    function sceneFor(end) {
        if (end.setter) return end.won ? choose(["dance", "heist", "rocket", "kaiju"]) : choose(["gutter", "ufo", "toilet"]);
        if (end.match) return end.won ? "champion" : choose(["shades", "funeral", "wasted", "meteor"]);
        if (end.won) {
            if (end.tries === 1) return "arrest";
            if (end.tries === end.maxTries) return "bomb";
            return choose(end.race ? ["knockout", ...WINS] : WINS);
        }
        return choose(end.beaten ? ["shades", ...FAILS] : FAILS);
    }

    /* ---- Мелкие приколы ---- */
    function toy(dur, draw, delay = 0) {
        toys.push({ start: now() + delay, dur, draw });
        loop();
    }

    function sparks(el, n, cols) {
        const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, seed = Math.random() * 1e6 | 0;
        toy(1, q => D.burst(g, seed, n, x, y, q, { u: 4, speed: 75, life: .9, size: 1.5, cols }));
    }

    function explosion() {
        if (Film.ready) return hard.run("bomb");
        A.boom(1.2);
        const app = document.querySelector(".layout");
        if (app) {
            app.classList.remove("fun-quake");
            void app.offsetWidth;
            app.classList.add("fun-quake");
            setTimeout(() => app.classList.remove("fun-quake"), 700);
        }
        toy(1.6, (q, W, H, u) => {
            D.boom(g, 11, W / 2, H * .45, 44 * u, q / 1.3);
            D.burst(g, 12, 40, W / 2, H * .45, q, { u, speed: 130, size: 2.2, life: 1.5 });
        });
    }

    function rain(emoji) {
        const r = D.rng(Math.random() * 1e6 | 0);
        const drops = Array.from({ length: 34 }, () => ({ x: r(), d: r() * 1.2, k: .7 + r() * .8, a: r() * 6 - 3 }));
        A.whistleDown(.8);
        toy(3.2, (q, W, H, u) => drops.forEach(p => {
            const y = (q - p.d) * H * .75;
            if (y < 0) return;
            D.at(g, p.x * W, y - 40, p.a * q, 1, 1, () => {
                g.font = `${9 * u * p.k}px sans-serif`;
                g.textAlign = "center";
                g.textBaseline = "middle";
                g.fillText(emoji, 0, 0);
            });
        }));
    }

    function tipsy() {
        const el = document.querySelector(".layout");
        if (!el) return;
        A.hm();
        setTimeout(() => A.laugh(5, .7), 500);
        el.classList.add("fun-tipsy");
        setTimeout(() => el.classList.remove("fun-tipsy"), 3600);
    }

    function combo(text, el) {
        const b = el.getBoundingClientRect();
        toy(1.1, (q, W, H, u) => {
            g.globalAlpha = 1 - seg(q, .8, 1.1);
            D.title(g, text, W / 2, b.top + b.height / 2 - q * 14, W * .8, Math.min(46, 13 * u), seg(q, 0, .6), { rot: -.05 });
            g.globalAlpha = 1;
        });
    }

    // Слова, на которые игра отвечает приколом
    const EGGS = {};
    const egg = (words, fn) => words.split(" ").forEach(w => EGGS[w] = fn);
    egg("бомба взрыв граната мина порох снаряд", explosion);
    egg("пиво водка вино коньяк виски самогон", tipsy);
    Object.entries({
        chase: "дракон тигр паника чудище", escape: "беглец побег", stomp: "нога лапа топот ботинок сапог", eat: "обед ужин клык зубок", roar: "крик вопль",
        ufo: "космос ракета тарелка", meteors: "вулкан камень", fire: "пожар огонь костер пламя", dark: "мрак ночь тьма темнота фонарь", tiny: "гном карлик малыш",
        mirror: "зеркало", disco: "танец пляска музыка песня", drift: "машина гонка мотор колесо", glitch: "робот вирус ошибка", hole: "дыра воронка", float: "облако воздух полет",
        flood: "потоп море река волна океан паводок прилив цунами", ice: "снег зима мороз холод стужа метель вьюга", ads: "реклама"
    }).forEach(([name, words]) => egg(words, () => hard.run(name)));
    Object.entries({
        "🐟": "рыба карп щука окунь", "🍌": "банан", "🥒": "огурец", "🍉": "арбуз", "🧦": "носок", "🐔": "курица петух", "❤️": "любовь сердце", "⭐": "звезда",
        "💸": "рубль доллар монета", "🦀": "краб", "🐈": "кошка", "🐷": "свинья кабан", "🐄": "корова", "🐸": "лягушка жаба", "🐻": "медведь", "👻": "призрак",
        "🍄": "гриб", "🍅": "помидор томат", "🍞": "хлеб батон", "🌧️": "дождь ливень", "🍎": "яблоко", "🍋": "лимон", "🐍": "змея питон",
        "🎈": "шарик", "👑": "король корона", "🐝": "пчела улей", "🐭": "мышь крыса", "🍬": "конфета", "🎂": "торт", "🍩": "пончик", "💩": "какашка навоз", "🧻": "туалет унитаз", "🥁": "барабан", "🐘": "слон"
    }).forEach(([emoji, words]) => egg(words, () => rain(emoji)));

    // Приколы, которые хост устраивает всей комнате (список повторён на сервере)
    const PRANKS = {
        rex: ["Рекс", () => hard.run("chase")],
        roar: ["Рёв", () => hard.run("roar")],
        stomp: ["Топот", () => hard.run("stomp")],
        ufo: ["НЛО", () => hard.run("ufo")],
        boom: ["Бомба", explosion],
        disco: ["Диско", () => hard.run("disco")],
        keys: ["Клава", () => hard.run("drunk")],
        enter: ["Ввод", () => hard.run("runner")],
        dark: ["Свет", () => hard.run("dark")],
        tiny: ["Гномы", () => hard.run("tiny")],
        flood: ["Потоп", () => hard.run("flood")],
        ice: ["Лёд", () => hard.run("ice")],
        ads: ["Реклама", () => hard.run("ads")],
        rain: ["Бананы", () => rain("🍌")],
        fart: ["Пук", () => { A.puff(); combo("ПУК", document.getElementById("app")); }]
    };

    // Долго никто не печатает — в экран стучится Рекс
    let nextPeek = 0;
    function peek() {
        const idle = Head.idle;
        if (idle < 25) nextPeek = 25;
        else if (idle > nextPeek && idle < 160 && Film.ready && !hard.busy && !scene) {
            nextPeek = idle + 35;
            hard.run("peek");
        }
    }

    /* ---- Режим «Жесть» ---- */
    const hard = window.FunHard({
        toy,
        film: Film,
        wake: loop,
        view: () => view && view()
    });

    function checkHard() {
        const v = view && view(), wanted = live() && (room ? room.hard : hardOwn) && !!v && v.on;
        // Идущие взрывы в конце раунда не обрываем: выключаем только при выходе или отмене
        if (wanted !== hard.on && (!wanted || !v.over)) hard.set(wanted);
        hard.check(!!v && v.typing && !v.over && !scene);
        // Движок грузим, когда игра уже началась: первый экран не ждёт
        if (live() && v && v.on) Film.load();
    }

    /* ---- «Подсказка» для тех, кто застрял. Честно ведёт на рикролл ---- */
    const RICKROLL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    const STUCK_IDLE = 25, STUCK_WARNS = 3;
    let bait, baitUsed = false, warns = 0, bestGreens = 0, lastInput = now(), baitRow = 0;

    function resetBait() {
        baitUsed = false;
        warns = bestGreens = baitRow = 0;
        lastInput = now();
        if (bait) bait.hidden = true;
    }

    function buildBait() {
        bait = document.createElement("button");
        bait.type = "button";
        bait.className = "fun-bait";
        bait.hidden = true;
        bait.setAttribute("aria-label", "Подсказка");
        bait.innerHTML = '<span aria-hidden="true">💡</span><b>Подсказка</b>';
        bait.addEventListener("click", () => {
            baitUsed = true;
            bait.hidden = true;
            lastInput = now();
            // Настоящая ссылка: всегда новая вкладка. noreferrer — код комнаты наружу не уходит
            const link = document.createElement("a");
            link.href = RICKROLL;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.click();
            Head.react("zero", { name: "laugh", text: "АХАХА, повёлся!" });
            loop();
        });
        document.body.append(bait);
        setInterval(() => {
            checkBait();
            checkHard();
        }, 500);
        window.addEventListener("resize", placeBait);
    }

    function placeBait() {
        if (bait.hidden) return;
        // На широком экране место задаёт CSS: правый нижний угол
        const wide = window.matchMedia("(min-width: 1120px)").matches;
        const line = document.getElementById("message").getBoundingClientRect();
        bait.style.left = wide ? "" : document.getElementById("keyboard").getBoundingClientRect().left + "px";
        bait.style.top = wide ? "" : line.top + line.height / 2 - 22 + "px";
    }

    function checkBait() {
        const v = view && view();
        if (!v || !v.on || v.over || !live()) {
            if (!v || !v.on || v.over) resetBait();
            else bait.hidden = true;
            return;
        }
        if (v.row < baitRow) resetBait(); // начался новый раунд
        baitRow = v.row;
        if (!v.typing || baitUsed || scene) {
            bait.hidden = true;
            return;
        }
        const stuck = now() - lastInput > STUCK_IDLE || warns >= STUCK_WARNS ||
            (v.row >= 3 && bestGreens <= 1) || v.row === v.tries - 1;
        if (stuck && bait.hidden) {
            bait.hidden = false;
            if (v.row < v.tries - 1) Head.say("не идёт? жми 💡", 3000);
        }
        placeBait();
    }

    /* ---- События игры ---- */
    const EVENTS = {
        attach(fn) {
            view = fn;
            Head.attach(fn);
            document.body.append(canvas);
            buildMenu();
            buildBait();
            applyLive();
            loop();
        },
        room(info) {
            const had = roomKey();
            room = info;
            applyLive();
            if (had !== roomKey()) renderRoom();
        },
        // Параметр urag вне комнаты: hard включает «Жесть» себе, on и off выключают
        own(value) {
            setHardOwn(value === "hard");
            renderRoom();
        },
        prank(kind) {
            if (live() && Object.prototype.hasOwnProperty.call(PRANKS, kind)) PRANKS[kind][1]();
        },
        // Игра перерисовала экран — просыпаемся, если спали
        wake: loop,
        key(k) {
            lastInput = now();
            if (roomQuiet()) return;
            if (show) {
                hard.key(k);
                loop();
            }
            if (hard.on) return;
            if (k === "back") A.back();
            else A.key();
        },
        warn() {
            warns++;
            lastInput = now();
            if (roomQuiet()) return;
            hard.warn();
            if (show) Head.react("warn");
            else A.bonk();
        },
        tile({ el, mark, greens }) {
            if (roomQuiet()) return;
            hard.tile(el, mark);
            if (mark === "correct") {
                A.ding(greens);
                if (show) sparks(el, 9, ["#69b265", "#93cf8e", "#fff"]);
            } else if (mark === "present") A.meh();
            else A.back();
        },
        row({ guess, result, el, over, done }) {
            const greens = result.filter(m => m === "correct").length, near = result.filter(m => m === "present").length, n = result.length;
            warns = 0;
            bestGreens = Math.max(bestGreens, greens);
            lastInput = now();
            if (!live()) return;
            if (EGGS[guess]) EGGS[guess]();
            if (!over) hard.row(greens + near === 0);
            if (over) return;
            if (done || greens === n) { // своё в гонке отыграно, остальные ещё думают
                Head.react(greens === n ? "win" : "lose");
                return;
            }
            Head.react(greens + near === 0 ? "zero" : greens * 2 + near >= n - 1 ? "many" : "some");
            if (greens >= n - 1) combo("ПОЧТИ!", el);
            else if (greens >= 3) combo("КОМБО!", el);
        },
        end(end) {
            stop();
            hard.end();
            if (roomQuiet()) return;
            if (!show) {
                if (end.won) A.fanfare();
                else A.womp();
                return;
            }
            Head.react(end.won ? "win" : "lose");
            const info = { word: end.word || "слово", tries: end.tries, rival: end.rival, won: end.won };
            pending = setTimeout(() => play(sceneFor(end), info), 1300);
        },
        stop() {
            stop();
            hard.calm();
        }
    };

    /* ---- Кнопка и меню ---- */
    let root, panel, list, roomBox;
    const icon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.8 11.3 2 22l10.7-3.8M4 3h.01M22 8h.01M15 2h.01M22 20h.01M22 2l-2.2.8a2.9 2.9 0 0 0-2 3.1c.1.9-.6 1.6-1.4 1.6h-.4c-.9 0-1.6.6-1.8 1.4L14 10M22 13l-.8-.3c-.9-.3-1.8.2-2 1.1-.1.7-.7 1.2-1.4 1.2H17M11 2l.3.8c.3.9-.2 1.8-1.1 2-.7.1-1.2.7-1.2 1.4V7M11 13c1.9 1.9 2.8 4.2 2 5s-3.1-.1-5-2-2.8-4.2-2-5 3.1.1 5 2Z"/></svg>';

    function toggle(label, get, set) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fun-switch";
        b.setAttribute("role", "switch");
        b.innerHTML = `<span>${label}</span><i aria-hidden="true"></i>`;
        const sync = () => b.setAttribute("aria-checked", String(get()));
        b.addEventListener("click", () => {
            set(!get());
            sync();
        });
        sync();
        return b;
    }

    function buildMenu() {
        root = document.createElement("div");
        root.className = "fun-menu";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "icon-btn fun-btn";
        btn.setAttribute("aria-label", "Приколы и звук");
        btn.title = "Приколы и звук";
        btn.setAttribute("aria-expanded", "false");
        btn.innerHTML = icon;
        panel = document.createElement("div");
        panel.className = "fun-panel";
        panel.hidden = true;
        list = document.createElement("div");
        list.className = "fun-list";
        roomBox = document.createElement("div");
        panel.append(
            roomBox,
            toggle("Звук", () => A.on, value => {
                A.set(value);
                if (value) A.wow();
            }),
            toggle("Мультики и голова", () => show, value => {
                show = value;
                save(SHOW_KEY, value ? "1" : "0");
                applyLive();
                renderRoom();
            }),
            list
        );
        const open = value => {
            panel.hidden = !value;
            btn.setAttribute("aria-expanded", String(value));
            if (value) renderMenu();
        };
        btn.addEventListener("click", () => {
            open(panel.hidden);
            btn.blur(); // иначе «Ввод» нажмёт кнопку, а не отправит слово
        });
        document.addEventListener("pointerdown", e => {
            if (!panel.hidden && !root.contains(e.target) && e.target !== canvas) open(false);
        });
        // Пока меню открыто, буквы в игру не печатаются
        root.addEventListener("keydown", e => {
            if (e.key === "Escape") open(false);
            e.stopPropagation();
        });
        root.append(btn, panel);
        document.body.append(root);
        renderRoom();
    }

    const hostArmed = () => !!room && room.host && room.on;
    const roomKey = () => `${!!room} ${hostArmed()} ${!!room && room.hard}`;

    function setHardOwn(on) {
        hardOwn = on;
        save(HARD_KEY, on ? "1" : "0");
        applyLive();
        checkHard();
    }

    // Пульт хоста появляется, только когда он сам включил хохотушки
    function renderRoom() {
        if (!roomBox) return;
        const focused = roomBox.contains(document.activeElement);
        roomBox.replaceChildren();
        roomBox.className = hostArmed() ? "fun-room" : "";
        root.classList.toggle("armed", hostArmed());
        if (!room) {
            const own = toggle("Жесть", () => hardOwn && show, setHardOwn);
            own.disabled = !show; // без мультиков жести не бывает
            roomBox.append(own);
        }
        if (!hostArmed()) return;
        const everyone = toggle("Жесть для всех", () => room.hard, on => room.setHard(on));
        const title = document.createElement("div");
        title.className = "fun-count";
        title.textContent = "Устроить всем прямо сейчас:";
        const pranks = document.createElement("div");
        pranks.className = "fun-pranks";
        const buttons = Object.entries(PRANKS).map(([kind, prank]) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = prank[0];
            b.addEventListener("click", e => {
                room.prank(kind);
                if (e.detail) b.blur(); // после мыши буквы снова печатаются в игру
                buttons.forEach(x => x.disabled = true);
                setTimeout(() => buttons.forEach(x => x.disabled = false), 2600);
            });
            return b;
        });
        pranks.append(...buttons);
        roomBox.append(everyone, title, pranks);
        if (focused) everyone.focus();
    }

    function renderMenu() {
        if (!list || panel.hidden) return;
        const head = document.createElement("div"), names = Film.names, ids = Object.keys(names), known = id => unlocked || seen.includes(id);
        head.className = "fun-count";
        head.textContent = Film.ready ? `Мультики: ${ids.filter(known).length} из ${ids.length}` : Film.failed ? "Мультики на этом устройстве не запускаются" : "Мультики загружаются…";
        if (!Film.ready && live()) Film.load();
        list.replaceChildren(head, ...ids.map(id => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = known(id) ? names[id] : "? ? ?";
            b.disabled = !known(id);
            if (!known(id)) b.title = "Откроется в игре";
            b.addEventListener("click", () => play(id, { word: "вордли", tries: 3, rival: "Лопоухий" }));
            return b;
        }));
    }
    Film.wait(renderMenu);

    window.WordleFun = {
        on(name, data) {
            // Прикол не должен ломать игру
            try {
                EVENTS[name](data);
            } catch (err) {
                console.error("Угар сломался:", err);
            }
        },
        // Для проверки
        _play: play,
        _trouble: name => hard.run(name),
        _egg: word => EGGS[word](),
        get _state() {
            return { scene: scene && (scene.id || "finale"), film: Film.ready, pending: !!pending, toys: toys.length, looping, hard: hard.on, busy: hard.busy, troubles: hard.names, eggs: Object.keys(EGGS) };
        }
    };
})();
