/* =========================================================================
   Проектор: в фоне загружает трёхмерный движок из fun/film/ и показывает его кадры —
   мультики на весь экран и приколы поверх игры.
   Если движок не запустился, игра и плоские приколы работают без него.
   ========================================================================= */
(function () {
    "use strict";

    const now = () => performance.now() / 1000;
    const LIMIT = 4; // столько раз пробуем загрузиться, если видеокарта забирает холст
    let canvas = null, movie = null, api = null, state = "", tries = 0, toys = [], lag = 0, seen = false;
    const waiting = [];

    function load() {
        if (state || tries >= LIMIT) return;
        state = "loading";
        tries++;
        canvas = document.createElement("canvas");
        canvas.className = "fun-film";
        canvas.setAttribute("aria-hidden", "true");
        document.body.append(canvas);
        import("./film/index.js").then(m => {
            api = m;
            return m.open(canvas);
        }).then(m => {
            movie = m;
            state = "ready";
        }).catch(err => {
            console.warn("Мультики не загрузились:", err);
            state = "none";
            canvas.remove();
        }).then(() => waiting.forEach(fn => fn()));
    }

    // Видеокарта может забрать холст в любой момент: тогда грузимся заново
    function alive() {
        if (movie && movie.stage.gl.isContextLost()) {
            canvas.remove();
            movie = null;
            toys = [];
            state = "";
            seen = false;
        }
        return !!movie;
    }

    function show(on) {
        if (on === seen || !canvas) return;
        seen = on;
        canvas.style.display = on ? "block" : "";
    }

    window.FunFilm = {
        load,
        // Сообщит, когда загрузка кончится — удачей или нет
        wait: fn => waiting.push(fn),
        get ready() {
            return alive();
        },
        get failed() {
            return state === "none" || (!state && tries >= LIMIT);
        },
        get names() {
            return movie ? movie.names : {};
        },
        /* ---- Мультик ---- */
        start: (id, info) => movie.start(id, info),
        frame(t, dt, W, H, g) {
            show(true);
            movie.stage.adapt(dt, !!movie.clip);
            movie.frame(t, W, H);
            movie.ink(g, t, W, H);
        },
        // У мультика есть готовое видео; loading — оно ещё не готово играть без остановок
        get clip() {
            return !!(movie && movie.clip);
        },
        get loading() {
            const v = this.clip && movie.clip.v;
            return !!v && !v.error && v.readyState < 4;
        },
        hide() {
            show(false);
            if (movie) movie.stop();
        },
        /* ---- Поверх игры ---- */
        tricks: () => alive() ? api.tricks : null,
        decor: () => alive() ? api.decor : null,
        bang: () => api.bang,
        chips: () => api.chips,
        signs: paint => alive() && movie.signs(paint),
        // Хватает ли сил на взрыв от каждой буквы
        fast: () => alive() && lag < .034,
        toy(dur, draw) {
            toys.push({ start: now(), dur, draw });
            if (toys.length > 9) toys.shift();
        },
        // Рисует взрывы и сценку; возвращает true, пока есть что показывать
        over(dt, W, H, scene) {
            const t = now();
            toys = toys.filter(x => t - x.start < x.dur);
            if (!alive() || !(toys.length || scene)) {
                show(false);
                return false;
            }
            if (seen && dt < .2) lag += (dt - lag) * .05;
            show(true);
            movie.over(t % 1000, W, H, S => {
                if (scene) scene(S);
                toys.forEach(x => x.draw(t - x.start, S));
            });
            return true;
        },
        clear() {
            toys = [];
        }
    };
})();
