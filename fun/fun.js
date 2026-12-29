/* =========================================================================
   Режиссёр угара: решает, какой мультик или прикол показать.
   Мультики крутит проектор (fun/projector.js), неприятности устраивает fun/hard.js.
   Игра сообщает о событиях через WordleFun.on(имя, данные).
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound, Film = window.FunFilm, Head = window.FunHead;
    const { seg, lerp, outC } = D;
    const SHOW_KEY = "wordle-fun-show-v1", FILMS_KEY = "wordle-fun-films-v1", SEEN_KEY = "wordle-fun-seen-v2";
    const reduced = () => !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let show = !reduced(); // голова и мелкие приколы
    let films = !reduced(); // мультики после раунда: ни от «Жести», ни от режима комнаты не зависят
    let room = null; // сетевая комната: { on, cards, host, prank }
    const HARD_KEY = "wordle-fun-hard-v1";
    // Жёлтые клетки и клавиши с меткой: цвет — не единственная подсказка (вид — в design.css)
    const MARKS_KEY = "wordle-marks-v1", setMarks = on => document.body.classList.toggle("marks", on);
    let hardOwn = false; // «Жесть» бывает только вне комнаты, в комнате вместо неё карты
    // В комнате без хохотушек тихо у всех; свой выключатель сильнее режима комнаты
    const roomQuiet = () => !!room && !room.on;
    const live = () => show && !roomQuiet();
    let applied = null;
    function applyLive() {
        // В меню и после раунда «Жесть» отдыхает — включает её checkHard
        if (room || !hardOwn) hard.set(false);
        if (live() === applied) return;
        applied = live();
        Head.set(applied);
        loop();
    }
    let seen = [];
    try {
        const saved = localStorage.getItem(SHOW_KEY);
        if (saved !== null) show = films = saved === "1"; // раньше выключатель был общий
        const savedFilms = localStorage.getItem(FILMS_KEY);
        if (savedFilms !== null) films = savedFilms === "1";
        hardOwn = localStorage.getItem(HARD_KEY) === "1";
        setMarks(localStorage.getItem(MARKS_KEY) === "1");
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
    let scene = null, toys = [], pending = null, trailer = null, next = null, waiting = null, looping = false, view = null, dirty = false;
    const now = () => performance.now() / 1000;
    D.stage = g;
    let prevTick = 0;
    // Мультик пропускают, удерживая пробел: когда его нажали и какая доля времени уже набралась
    const HOLD = .6, isSpace = e => e.code === "Space" || e.key === " ";
    let hold = null, held = 0;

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

    // Титр перед мультиком, как в немом кино
    const CARD = 1.5, PATIENCE = 2.5; // титр и сколько ещё он готов ждать видео
    function drawCard(text, t, W, H, u) {
        const w = Math.min(W - 32, 92 * u), h = Math.min(H * .5, 58 * u), k = seg(t, 0, .15) * (1 - seg(t, CARD - .12, CARD)), x = Math.sin(t * 61) * .12 * u, y = Math.sin(t * 47) * .16 * u;
        g.fillStyle = "#0c0b0a";
        g.fillRect(0, 0, W, H);
        g.save();
        g.globalAlpha = k;
        g.translate(W / 2 + x, H / 2 + y);
        g.strokeStyle = "#cbbf9d";
        [[0, .55], [2.2, .22]].forEach(([inset, line]) => {
            g.lineWidth = line * u;
            D.box(g, -w / 2 + inset * u, -h / 2 + inset * u, w - inset * 2 * u, h - inset * 2 * u, 2.4 * u);
            g.stroke();
        });
        const size = 7.4 * u;
        g.font = `700 ${size}px ${D.FONT}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = "#efe6c9";
        g.fillText(text, 0, size * .05, w - 14 * u);
        g.restore();
    }

    // Как пропустить мультик. Пока держат пробел, подсказка заполняется
    const hasKeys = window.matchMedia("(hover: hover)"); // без мыши обычно нет и клавиатуры
    function drawHint(W, H) {
        const text = hasKeys.matches ? "Удерживайте пробел, чтобы пропустить" : "Нажмите, чтобы пропустить";
        g.font = `600 13px ${D.FONT}`;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        const w = g.measureText(text).width + 28, h = 26, x = (W - w) / 2, y = H - h - 8;
        D.box(g, x, y, w, h, h / 2);
        g.fillStyle = "rgba(12, 14, 12, .72)";
        g.fill();
        if (held) {
            g.save();
            g.clip();
            g.fillStyle = "#3f7a3a";
            g.fillRect(x, y, w * held, h);
            g.restore();
        }
        g.fillStyle = "#fff";
        g.fillText(text, W / 2, y + 17.5);
    }

    function drawScene(t, dt, W, H) {
        const T = scene.S.T, u = Math.min(W / 100, H / 130);
        if (t < 0) drawCard(scene.card, t + CARD, W, H, u);
        else if (scene.id) Film.frame(t, dt, W, H, g);
        else {
            // Кадр открывается и закрывается кругом
            const r = Math.hypot(W, H) / 2 * Math.min(outC(seg(t, 0, .35)), outC(1 - seg(t, T - .35, T)));
            g.save();
            D.circle(g, W / 2, H / 2, r);
            g.clip();
            scene.S.draw(t, W, H, u);
            g.restore();
        }
        if (held || (t >= .8 && t <= T - .5)) drawHint(W, H);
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
                // Отпустили пробел раньше времени — подсказка пустеет обратно
                held = hold === null ? Math.max(0, held - dt * 6) : (t - hold) / HOLD;
                if (held >= 1) stop();
            }
            if (scene) {
                // Долгий кадр (первый, например) не должен съедать начало мультика
                if (scene.start === null) {
                    scene.shownAt = t;
                    scene.start = t + (scene.card ? CARD : 0);
                } else if (gap > .25) scene.start += gap - .05;
                // Видео ещё грузится — титр стоит. Не дождались — мультик нарисует движок
                if (scene.card && Film.loading && t > scene.start - .2 && t < scene.shownAt + CARD + PATIENCE) scene.start = t + .2;
                const q = t - scene.start, S = scene.S;
                // Засчитываем, когда мультик начался: пропущенный титр не в счёт
                if (q >= 0 && scene.id && !scene.shown) {
                    scene.shown = true;
                    remember(scene.id);
                }
                while (scene.cue < scene.cues.length && scene.cues[scene.cue][0] <= q) scene.cues[scene.cue++][1](A);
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
            release();
            return;
        }
        looping = busy;
        if (busy) requestAnimationFrame(tick);
    }

    // card — что написать на титре перед мультиком
    function play(id, info, card = "") {
        const after = next;
        next = null;
        stop();
        next = after;
        hard.calm();
        Film.clear();
        const solid = Film.ready;
        hold = null;
        held = 0;
        scene = { id: solid ? id : "", S: solid ? Film.start(id, info) : finale(info.won, info.word), start: null, cue: 0, shown: false, card: solid ? card || (Film.clip ? Film.names[id] : "") : "" };
        scene.cues = A.prepare(scene.S.cues || []);
        canvas.classList.add("on");
        if (scene.card) A.shutter();
        loop();
    }

    const award = (name, data) => window.WordleAwards && window.WordleAwards.on(name, data);

    function remember(id) {
        recent = [id, ...recent].slice(0, 6);
        if (seen.includes(id)) return;
        seen.push(id);
        save(SEEN_KEY, JSON.stringify(seen));
        award("films", seen.length);
    }

    function endScene() {
        scene = null;
        canvas.classList.remove("on");
        Film.hide();
        dirty = true;
        renderMenu();
        loop();
        release();
    }

    // То, что ждало конца мультика
    function release() {
        const fn = next;
        next = null;
        if (fn) fn();
    }

    function stop() {
        clearTimeout(pending);
        pending = null;
        if (scene) {
            A.stop();
            endScene();
        } else release();
    }

    // Клик и касание пропускают мультик и до игры не доходят. Первая секунда не в счёт:
    // мультик накрывает кнопку, к которой уже тянулся палец
    const TAP_PAUSE = 1;
    ["pointerdown", "click"].forEach(type => canvas.addEventListener(type, e => {
        e.preventDefault();
        e.stopPropagation();
        if (type === "click" && scene && now() - scene.shownAt > TAP_PAUSE) stop();
    }));
    // С клавиатуры пробел нужно подержать: когда раунд кончился, игрок ещё печатает или жмёт «готов».
    // Остальные клавиши под мультиком молчат, кроме Esc: он пропускает сразу
    window.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        // Пробел, которым пропустили, ещё держат: кнопки игры его видеть не должны
        if (!scene && (hold === null || !isSpace(e))) {
            if (root && !root.contains(e.target)) hard.press(e);
            return;
        }
        if (/^F\d/.test(e.key)) return; // обновить страницу можно всегда
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.key === "Escape") stop();
        else if (isSpace(e) && hold === null) hold = now();
    }, true);
    window.addEventListener("keyup", e => {
        if (hold === null || !isSpace(e)) return;
        hold = null;
        e.preventDefault();
        e.stopImmediatePropagation();
    }, true);
    window.addEventListener("blur", () => hold = null); // отпускание клавиши в другом окне нам не придёт
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else loop();
    });

    /* ---- Выбор мультика ----
       Пока есть непоказанные, показываем их: увидеть все должен каждый, даже кто всегда проигрывает */
    const WINS = ["strike", "dance", "heist", "rocket", "neon", "kaiju", "sword", "football", "hero", "sixseven", "knockout", "bomb", "champion", "arrest", "chef", "magic", "rodeo"];
    const FAILS = ["gutter", "funeral", "wasted", "meteor", "ufo", "toilet", "titanic", "tower", "duel", "shades", "dentist", "elevator", "domino"];
    // Свой случай мультика, в нём он идёт первым: [наступил ли, как его добиться]
    const CASES = {
        arrest: [end => end.solved && end.tries === 1, "Угадайте слово с первой попытки"],
        bomb: [end => end.solved && end.tries === end.maxTries, "Угадайте слово с последней попытки"],
        champion: [end => end.match, "Выиграйте матч"],
        knockout: [end => end.race, "Выиграйте раунд соревнования"],
        sixseven: [end => end.solved && (end.word || "").length > 5, "Угадайте слово из шести или семи букв"],
        shades: [end => end.beaten, "Уступите раунд сопернику"],
        duel: [end => end.beaten, "Уступите раунд сопернику"]
    };
    const RARE = ["arrest", "bomb", "champion"]; // вне своего случая ждут, пока кончатся остальные новые
    const SETTER = ["dance", "heist", "rocket", "kaiju", "hero", "gutter", "ufo", "toilet", "tower", "magic", "rodeo", "elevator", "domino"]; // годятся тому, кто загадывал
    const RIVAL = ["shades", "duel"]; // соперник радуется победе: не годятся, когда слово не угадал никто
    const FOREIGN = .4; // как часто после проигрыша крутим новый победный, если есть и новые проигрышные
    let recent = []; // последние показанные, чтобы не повторяться

    // Возвращает [мультик, титр перед ним]
    function sceneFor(end) {
        const own = end.won ? WINS : end.draw ? FAILS.filter(id => !RIVAL.includes(id)) : FAILS, fresh = list => list.filter(id => !seen.includes(id));
        const any = list => list[Math.floor(Math.random() * list.length)];
        const apt = own.filter(id => end.setter ? SETTER.includes(id) : CASES[id] && CASES[id][0](end));
        const mine = any([apt, own.filter(id => !RARE.includes(id)), own].map(fresh).find(list => list.length) || []);
        const alien = any(fresh(end.won ? FAILS : WINS));
        // После победы чужой мультик ждёт, пока кончатся победные, и то выходит не каждый раз
        const chance = end.won ? (mine ? 0 : .6) : (mine ? FOREIGN : 1);
        if (alien && Math.random() < chance) return [alien, end.won ? "А могло быть иначе…" : "А могло быть так…"];
        if (mine) return [mine];
        const again = apt.filter(id => id !== recent[0]);
        return [any(again.length && Math.random() < .5 ? again : own.filter(id => !recent.includes(id)))];
    }

    // Движок ещё грузится — немного ждём: плоский финал хуже
    function premiere(end, info, patience = 12) {
        if (!Film.ready && !Film.failed && patience) pending = setTimeout(premiere, 300, end, info, patience - 1);
        else {
            const [id, card] = sceneFor(end);
            play(id, info, card);
        }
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

    // Кому нужен трёхмерный движок
    const needFilm = () => films || live() || (room ? room.cards : hardOwn);

    function checkHard() {
        const v = view && view(), wanted = !room && hardOwn && !!v && v.on;
        // Идущие взрывы в конце раунда не обрываем: выключаем только при выходе или отмене
        if (wanted !== hard.on && (!wanted || !v.over)) hard.set(wanted);
        hard.check(!!v && v.typing && !v.over && !scene);
        // Движок грузим, когда игра уже началась: первый экран не ждёт
        if (needFilm() && v && v.on) Film.load();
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
            award("rick");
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
        const line = document.getElementById("message").getBoundingClientRect(), guard = document.getElementById("guards").lastElementChild;
        // Слева в строке стоят щиты: лампочка встаёт за ними
        bait.style.left = wide ? "" : (guard ? guard.getBoundingClientRect().right : document.getElementById("keyboard").getBoundingClientRect().left) + "px";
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
    let early = 0;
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
            // Карты полетят с первой секунды матча, поэтому движок им готовим ещё в лобби, когда экран уже на месте
            if (room && room.cards && !early) early = setTimeout(() => needFilm() && Film.load(), 1500);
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
        // Карта соперника действует всегда: выключателем от неё не спрятаться.
        // Кому движение вредно, тому вместо тряски забываются цвета.
        // Пока грузится трёхмерный движок, карта ждёт его: иначе вместо неё выпала бы случайная неприятность
        debuff(kind, patience = 45) {
            stop();
            clearTimeout(waiting);
            // Краб, чёрная дыра и подарок работают и без движения: их показывает сама игра
            if (reduced() && ["crab", "hole", "gift"].includes(kind)) return;
            if (reduced()) kind = "amnesia";
            // Таймер свой: общий pending сбрасывает свёрнутая вкладка
            if (patience && !hard.has(kind) && !Film.failed) waiting = setTimeout(EVENTS.debuff, 300, kind, patience - 1);
            // Без движка этим трём замена не нужна: правило карты действует и так
            else if (hard.has(kind) || !["crab", "hole", "gift"].includes(kind)) hard.run(kind);
        },
        blocked() {
            A.clunk();
        },
        rewind: () => A.rewind(),
        swap() {
            A.whoosh();
            A.boing();
        },
        // Летящие карты: fly — вылетели, caught — поймана (node — её кнопка), missed — упали обе.
        // tier — редкость: 0, 1 или 2
        cards({ what, node, tier }) {
            if (what === "fly") {
                A.whoosh();
                if (tier) A.rare(tier);
                return;
            }
            if (what === "missed") return A.whistleDown(.5);
            A.pop();
            A.ding(4);
            if (!reduced()) sparks(node, 16, node.classList.contains("bad") ? ["#e2726b", "#ffb3ad", "#fff"] : ["#69b265", "#93cf8e", "#fff"]);
        },
        // Игра перерисовала экран — просыпаемся, если спали
        wake: loop,
        key(k) {
            lastInput = now();
            if (hard.on || hard.busy || live()) {
                hard.key(k);
                loop();
            }
            if (roomQuiet()) return;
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
            if (live() && EGGS[guess]) {
                EGGS[guess]();
                award("egg");
            }
            if (!over) hard.row(greens + near === 0);
            if (over || !live()) return;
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
            clearTimeout(waiting);
            hard.end();
            if (live()) Head.react(end.won ? "win" : "lose");
            if (!films) {
                if (roomQuiet()) return;
                if (end.won) A.fanfare();
                else A.womp();
                return;
            }
            const info = { word: end.word || "слово", tries: end.tries, rival: end.rival, won: end.won };
            trailer = () => premiere(end, info);
            pending = setTimeout(trailer, 1300);
        },
        stop() {
            next = null;
            stop();
            clearTimeout(waiting);
            hard.calm();
        }
    };

    /* ---- Кнопка и меню ---- */
    let root, panel, list, roomBox;
    const tip = window.WordleTip || (node => node);

    function toggle(label, hint, get, set) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fun-switch";
        b.setAttribute("role", "switch");
        b.innerHTML = `<span><b>${label}</b><small>${hint}</small></span><i class="switch" aria-hidden="true"></i>`;
        const sync = () => b.setAttribute("aria-checked", String(get()));
        b.addEventListener("click", () => {
            set(!get());
            sync();
        });
        sync();
        return b;
    }

    function volumeRow() {
        const row = document.createElement("label");
        row.className = "fun-switch";
        row.innerHTML = '<span><b>Громкость</b><small></small></span><input class="slider" type="range" min="0" max="100" step="5">';
        const input = row.lastChild, text = row.querySelector("small");
        const sync = () => {
            text.textContent = +input.value ? `${input.value} %` : "Звук выключен";
            input.style.setProperty("--at", input.value + "%");
        };
        input.value = Math.round(A.volume * 100);
        input.addEventListener("input", () => {
            A.volume = input.value / 100;
            sync();
        });
        input.addEventListener("change", () => A.ding(3)); // на слух: ползунок отпустили
        sync();
        return row;
    }

    function buildMenu() {
        root = document.createElement("div");
        root.className = "fun-menu";
        root.innerHTML = `<button type="button" class="icon-btn fun-btn" aria-label="Настройки" aria-haspopup="dialog"><svg class="ico" aria-hidden="true"><use href="#i-set"/></svg></button>
            <dialog class="sheet fun-panel" tabindex="-1" aria-labelledby="funTitle">
                <div class="sheet-head"><h2 id="funTitle">Настройки</h2><button type="button" class="icon-btn" aria-label="Закрыть" data-close><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button></div>
                <div></div>
                <details class="fun-films"><summary><span><b>Коллекция мультиков</b><small></small></span><svg class="ico more" aria-hidden="true"><use href="#i-more"/></svg></summary><div class="fun-list"></div></details>
            </dialog>`;
        const btn = tip(root.firstChild, { text: "Настройки" });
        panel = root.querySelector("dialog");
        list = root.querySelector(".fun-list");
        roomBox = document.createElement("div");
        panel.children[1].append(
            volumeRow(),
            toggle("Метка на жёлтых буквах", "Если жёлтый и зелёный трудно различить", () => document.body.classList.contains("marks"), value => {
                setMarks(value);
                save(MARKS_KEY, value ? "1" : "0");
            }),
            toggle("Мультики", "Трёхмерный мультик после каждого раунда", () => films, value => {
                films = value;
                save(FILMS_KEY, value ? "1" : "0");
                if (!value) stop();
            }),
            toggle("Голова и приколы", "Летающая голова и искры", () => show, value => {
                show = value;
                // Мультики раньше выключались вместе с головой: запоминаем их отдельно
                save(FILMS_KEY, films ? "1" : "0");
                save(SHOW_KEY, value ? "1" : "0");
                applyLive();
            }),
            roomBox
        );
        btn.addEventListener("click", () => {
            btn.blur(); // иначе «Ввод» нажмёт кнопку, а не отправит слово
            panel.showModal();
            panel.focus(); // иначе рамка фокуса встаёт на крестик
            renderMenu();
        });
        root.querySelector("details").addEventListener("toggle", renderMenu);
        // Пока настройки открыты, буквы в игру не печатаются
        root.addEventListener("keydown", e => e.stopPropagation());
        document.body.append(root);
        renderRoom();
    }

    const hostArmed = () => !!room && room.host && room.on;
    const roomKey = () => `${!!room} ${hostArmed()}`;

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
        if (!room) roomBox.append(toggle("Жесть", "Против бота: темнота, потоп и прочие беды", () => hardOwn, setHardOwn));
        if (!hostArmed()) return;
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
        roomBox.append(title, pranks);
        if (focused) buttons[0].focus();
    }

    function renderMenu() {
        if (!list || !panel.open) return;
        const all = [...WINS, ...FAILS], opened = all.filter(id => unlocked || seen.includes(id)).length;
        root.querySelector("summary small").textContent = `Открыто ${opened} из ${all.length}`;
        if (!list.parentElement.open) return;
        if (!Film.ready && needFilm()) Film.load();
        const names = Film.names, known = id => unlocked || seen.includes(id);
        const head = text => {
            const line = document.createElement("div");
            line.className = "fun-count";
            line.textContent = text;
            return line;
        };
        const item = id => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = known(id) ? names[id] : "? ? ?";
            b.setAttribute("aria-disabled", String(!known(id)));
            b.addEventListener("click", () => {
                if (!known(id)) return;
                panel.close(); // шторка лежит поверх всего, мультик был бы под ней
                play(id, { word: "вордли", tries: 3, rival: "Лопоухий" });
            });
            return known(id) ? b : tip(b, {
                title: "Ещё не открыт",
                text: CASES[id] ? CASES[id][1] : WINS.includes(id) ? "Мультик про победу" : "Мультик про проигрыш",
                foot: "Новые мультики попадаются чаще остальных",
                tap: true
            });
        };
        const group = (title, ids) => [head(`${title}: ${ids.filter(known).length} из ${ids.length}`), ...ids.map(item)];
        list.replaceChildren(...(Film.ready ? [...group("О победе", WINS), ...group("О проигрыше", FAILS)] :
            [head(Film.failed ? "Мультики на этом устройстве не запускаются" : "Мультики загружаются…")]));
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
        // Делает fn после мультика. Он ещё не начался — начинается сразу: раннее «Следующий раунд» его не отменяет
        after(fn) {
            if (!pending && !scene) return fn();
            const waited = !!next;
            next = fn;
            if (scene || waited) return; // уже идёт или ждёт движок
            clearTimeout(pending);
            trailer();
        },
        // Какая буква печатается вместо нажатой на настоящей клавиатуре
        becomes(k) {
            try {
                return hard.becomes(k);
            } catch (err) {
                console.error("Угар сломался:", err);
                return k;
            }
        },
        // Не отдаёт ли сценка эту клавишу
        eats(k, repeat) {
            try {
                return hard.eats(k, repeat);
            } catch (err) {
                console.error("Угар сломался:", err);
                return false;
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
