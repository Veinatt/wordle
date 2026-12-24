/* =========================================================================
   Режиссёр угара: решает, какой мультик показать, и рисует мелкие приколы.
   Игра сообщает о событиях через WordleFun.on(имя, данные).
   ========================================================================= */
(function () {
    "use strict";

    const D = window.FunDraw, A = window.FunSound, SCENES = window.FunScenes, Head = window.FunHead;
    const { TAU, clamp, seg, lerp, outBack } = D;
    const SHOW_KEY = "wordle-fun-show-v1", SEEN_KEY = "wordle-fun-seen-v1";
    const reduced = () => !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let show = !reduced();
    let room = null; // сетевая комната: { on, host, prank }
    // В комнате без хохотушек тихо у всех; свой выключатель сильнее режима комнаты
    const roomQuiet = () => !!room && !room.on;
    const live = () => show && !roomQuiet();
    let applied = null;
    function applyLive() {
        if (live() === applied) return;
        applied = live();
        Head.set(applied);
        if (!applied) stop();
        loop();
    }
    let seen = [];
    try {
        const saved = localStorage.getItem(SHOW_KEY);
        if (saved !== null) show = saved === "1";
        seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || [];
    } catch (e) {}
    if (/[?&]ugar=1/.test(location.search)) seen = Object.keys(SCENES);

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

    function resize() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(window.innerWidth * dpr);
        canvas.height = Math.round(window.innerHeight * dpr);
        return dpr;
    }

    function drawScene(ctx, id, t, W, H, info) {
        const S = SCENES[id];
        const e = {
            t, W, H, cx: W / 2, cy: H / 2, u: Math.min(W / 100, H / 138),
            word: info.word, chars: Array.from(info.word), tries: info.tries || 3, rival: info.rival || ""
        };
        // Кадр открывается и закрывается кругом, как в старых мультиках
        const r = Math.hypot(W, H) / 2 * Math.min(outC(seg(t, 0, .35)), outC(1 - seg(t, S.T - .35, S.T)));
        ctx.save();
        D.circle(ctx, e.cx, e.cy, r);
        ctx.clip();
        S.draw(ctx, e);
        ctx.restore();
        D.circle(ctx, e.cx, e.cy, r);
        D.paint(ctx, null, D.INK, e.u * 2);
        if (t > .8 && t < S.T - .5) {
            ctx.font = `600 13px ${D.FONT}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "alphabetic";
            ctx.lineWidth = 4;
            ctx.lineJoin = "round";
            ctx.strokeStyle = "rgba(0,0,0,.7)";
            ctx.strokeText("Нажмите, чтобы пропустить", e.cx, H - 16);
            ctx.fillStyle = "#fff";
            ctx.fillText("Нажмите, чтобы пропустить", e.cx, H - 16);
        }
    }
    const outC = D.outC;

    function loop() {
        if (looping) return;
        looping = true;
        requestAnimationFrame(tick);
    }

    function tick() {
        let busy = false;
        try {
            const t = now();
            const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
            if (scene || toys.length || dirty) {
                if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) resize();
                g.setTransform(dpr, 0, 0, dpr, 0, 0);
                g.clearRect(0, 0, W, H);
                dirty = false;
            }
            toys = toys.filter(toy => t - toy.start < toy.dur);
            toys.forEach(toy => {
                if (t >= toy.start) toy.draw(t - toy.start, W, H, Math.min(W / 100, H / 130));
            });
            if (scene) {
                const q = t - scene.start, S = SCENES[scene.id];
                while (scene.cue < S.cues.length && S.cues[scene.cue][0] <= q) S.cues[scene.cue++][1]();
                if (q >= S.T) endScene();
                else drawScene(g, scene.id, q, W, H, scene);
            }
            if (scene || toys.length) busy = dirty = true;
            // Под мультиком голову не видно
            if (!scene && Head.frame()) busy = true;
            if (dirty) busy = true;
            idleGoose();
        } catch (err) {
            console.error("Угар сломался:", err);
            scene = null;
            toys = [];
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
        scene = { id, start: now(), cue: 0, word: info.word, tries: info.tries, rival: info.rival };
        canvas.classList.add("on");
        if (!seen.includes(id)) {
            seen.push(id);
            save(SEEN_KEY, JSON.stringify(seen));
        }
        loop();
    }

    function endScene() {
        scene = null;
        canvas.classList.remove("on");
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
        if (!scene || e.ctrlKey || e.metaKey || e.altKey) return;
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

    function sceneFor(end) {
        if (end.setter) return end.won ? choose(["dance", "heist", "rocket"]) : "gutter";
        if (end.match) return end.won ? "champion" : choose(["funeral", "wasted", "shades"]);
        if (end.won) {
            if (end.tries === 1) return "arrest";
            if (end.tries === 2) return "strike";
            if (end.tries === end.maxTries) return "bomb";
            return choose(["strike", "dance", "heist", "rocket"]);
        }
        if (end.beaten) return choose(["shades", "gutter", "wasted"]);
        return choose(["gutter", "funeral", "wasted"]);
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

    function geese(n) {
        const r = D.rng(Math.random() * 1e6 | 0);
        const flock = Array.from({ length: n }, (_, i) => ({ d: r() * 1.3, y: .35 + .62 * (i + 1) / n, v: .8 + r() * .5, k: .7 + r() * .6 }));
        toy(3.6, (q, W, H, u) => flock.forEach((f, i) => {
            const s = (n > 1 ? 24 : 20) * u * f.k, x = -s + (q - f.d) * (W + s * 2) / 2 * f.v;
            D.goose(g, { x, y: n > 1 ? H * f.y : H - 4, s, t: q + i, walk: q * 22 + i * 2, lean: .4, beak: Math.max(0, Math.sin(q * 9 + i * 2)), wing: Math.sin(q * 20 + i) * .6 });
        }));
        for (let i = 0; i < Math.min(5, n); i++) setTimeout(() => A.honk(1, .8 + Math.random() * .5), 250 + i * 420);
    }

    function explosion() {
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

    const EGGS = {
        гусь: () => geese(14), утка: () => geese(6), лебедь: () => geese(8), птица: () => geese(5),
        бомба: explosion, взрыв: explosion, ракета: explosion, граната: explosion, мина: explosion, порох: explosion, динамит: explosion,
        пиво: tipsy, водка: tipsy, вино: tipsy, коньяк: tipsy, виски: tipsy, самогон: tipsy
    };
    Object.entries({
        "🐟": "рыба карп щука окунь", "🍌": "банан", "🥒": "огурец", "🍉": "арбуз", "🧦": "носок", "🐔": "курица петух", "❤️": "любовь сердце", "⭐": "звезда",
        "💸": "рубль доллар монета", "🦀": "краб", "🤖": "робот", "🐈": "кошка", "🐷": "свинья кабан", "🐄": "корова", "🐸": "лягушка жаба", "🐻": "медведь", "👻": "призрак",
        "🍄": "гриб", "🍅": "помидор томат", "🍞": "хлеб батон", "🌧️": "дождь ливень", "❄️": "снег зима мороз", "🍎": "яблоко", "🍋": "лимон", "🐍": "змея питон",
        "🎈": "шарик", "👑": "король корона", "🐝": "пчела улей", "🐭": "мышь крыса", "🍬": "конфета", "🎂": "торт", "🍩": "пончик", "💩": "какашка навоз", "🥁": "барабан", "🐘": "слон"
    }).forEach(([emoji, words]) => words.split(" ").forEach(w => EGGS[w] = () => rain(emoji)));

    // Приколы, которые хост устраивает всей комнате (список повторён на сервере)
    const PRANKS = {
        geese: { name: "Гуси", run: () => geese(14) },
        boom: { name: "Взрыв", run: explosion },
        tipsy: { name: "Качка", run: tipsy },
        rain: { name: "Бананы", run: () => rain("🍌") },
        fart: { name: "Пук", run: () => { A.puff(); combo("ПУК", document.getElementById("app")); } },
        honk: { name: "Га-га", run: () => { A.honk(4); geese(1); } }
    };

    // Долго никто не печатает — мимо пробегает гусь
    let nextGoose = 0;
    function idleGoose() {
        const idle = Head.idle;
        if (idle < 25) nextGoose = 25;
        else if (idle > nextGoose && idle < 130) {
            nextGoose = idle + 35;
            geese(1);
        }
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
            // noreferrer: код комнаты из адреса наружу не уходит
            window.open(RICKROLL, "_blank", "noopener,noreferrer");
            Head.react("zero", { name: "laugh", text: "АХАХА, повёлся!" });
            loop();
        });
        document.body.append(bait);
        setInterval(checkBait, 500);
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
            const had = hostArmed();
            room = info;
            applyLive();
            if (had !== hostArmed()) renderRoom();
        },
        prank(kind) {
            if (live() && Object.prototype.hasOwnProperty.call(PRANKS, kind)) PRANKS[kind].run();
        },
        // Игра перерисовала экран — просыпаемся, если спали
        wake: loop,
        key(k) {
            lastInput = now();
            if (roomQuiet()) return;
            if (k === "back") A.back();
            else A.key();
        },
        warn() {
            warns++;
            lastInput = now();
            if (roomQuiet()) return;
            if (show) Head.react("warn");
            else A.bonk();
        },
        tile({ el, mark, greens }) {
            if (roomQuiet()) return;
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
            if (roomQuiet()) return;
            if (!show) {
                if (end.won) A.fanfare();
                else A.womp();
                return;
            }
            Head.react(end.won ? "win" : "lose");
            const info = { word: end.word || "слово", tries: end.tries, rival: end.rival };
            pending = setTimeout(() => play(sceneFor(end), info), 1300);
        },
        stop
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
                if (value) A.honk(1);
            }),
            toggle("Мультики и голова", () => show, value => {
                show = value;
                save(SHOW_KEY, value ? "1" : "0");
                applyLive();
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

    // Пульт хоста появляется, только когда он сам включил хохотушки
    function renderRoom() {
        if (!roomBox) return;
        roomBox.replaceChildren();
        roomBox.className = hostArmed() ? "fun-room" : "";
        root.classList.toggle("armed", hostArmed());
        if (!hostArmed()) return;
        const title = document.createElement("div");
        title.className = "fun-count";
        title.textContent = "Устроить всем прямо сейчас:";
        const pranks = document.createElement("div");
        pranks.className = "fun-pranks";
        const buttons = Object.entries(PRANKS).map(([kind, prank]) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = prank.name;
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
    }

    function renderMenu() {
        if (!list || panel.hidden) return;
        const ids = Object.keys(SCENES), have = ids.filter(id => seen.includes(id)).length;
        const head = document.createElement("div");
        head.className = "fun-count";
        head.textContent = `Мультики: ${have} из ${ids.length}`;
        list.replaceChildren(head, ...ids.map(id => {
            const b = document.createElement("button"), known = seen.includes(id);
            b.type = "button";
            b.textContent = known ? SCENES[id].name : "? ? ?";
            b.disabled = !known;
            if (!known) b.title = "Откроется в игре";
            b.addEventListener("click", () => play(id, { word: "вордли", tries: 3, rival: "Гусь 3000" }));
            return b;
        }));
    }

    window.WordleFun = {
        on(name, data) {
            // Прикол не должен ломать игру
            try {
                EVENTS[name](data);
            } catch (err) {
                console.error("Угар сломался:", err);
            }
        },
        // Для проверки: кадр мультика в любой момент
        _frame(ctx, id, t, W, H, word = "вордли", tries = 3) {
            drawScene(ctx, id, t, W, H, { word, tries });
        },
        _play: play,
        _egg: word => EGGS[word](),
        get _state() {
            return { scene: scene && scene.id, pending: !!pending, toys: toys.length, looping, eggs: Object.keys(EGGS) };
        }
    };
})();
