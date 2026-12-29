/* =========================================================================
   Настройки комнаты: сколько букв, кто берёт раунд, играем ли с картами и с ботами.
   Хосту плитки — клавиши: варианты раскрываются на месте самих плиток, и высота
   экрана не меняется. Остальные видят выбранное, а новое значение переворачивает плитку.
   Панель создают один раз, show() зовут на каждое состояние комнаты, hide() — когда экран ушёл.
   ========================================================================= */
(function () {
    "use strict";

    const EASE = "cubic-bezier(.2, .8, .2, 1)";
    const NOTE_LIFE = 3000; // сколько видна строка о том, что поменялось
    const DOUBLE_CLICK = 250; // второй щелчок двойного щелчка попадает уже в вариант — это не выбор
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tip = window.WordleTip || (node => node);

    function el(tag, className, ...kids) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.append(...kids);
        return node;
    }

    // Рисунки лежат в index.html
    function icon(name, className = "ico") {
        const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), use = document.createElementNS(NS, "use");
        svg.setAttribute("class", className);
        svg.setAttribute("aria-hidden", "true");
        use.setAttribute("href", "#i-" + name);
        svg.append(use);
        return svg;
    }

    // Из заряда вылетают две карты: одна себе, другая сопернику
    function fan(on) {
        const cards = window.WordleCards, node = el("span", "fan" + (on ? "" : " off"), ...(cards ? ["letter", "cat"].map(kind => cards.face(cards.about(kind))) : []));
        node.setAttribute("aria-hidden", "true");
        return node;
    }

    // Портрет бота и сила клетками: одна — лёгкий, три — сложный
    const POWER = ["off", "easy", "normal", "hard"];
    function bot(level) {
        const pic = new Image(38, 38), node = el("span", "bot-sign" + (level === "off" ? " off" : ""), pic);
        pic.src = "fun/bots/rex.webp";
        pic.alt = "";
        return node;
    }
    const power = level => el("span", "cells power", ...[1, 2, 3].map(n => el("i", n <= POWER.indexOf(level) ? "on" : "")));
    const BOTS = { off: "без\u00a0ботов", easy: "лёгкие\u00a0боты", normal: "средние\u00a0боты", hard: "сложные\u00a0боты" };

    const letters = n => `${n}\u00a0${n < 5 ? "буквы" : "букв"}`; // число от своего слова не отрываем
    const ANY = "random", ANY_MARK = "4–7";

    // face — плитка в покое, text — то же словами, now — строка для гостей, когда хост поменял
    const RULES = {
        wordLength: {
            title: "Длина слова",
            ask: "Сколько букв в слове?",
            face: v => [el("b", "tile filled", v === ANY ? ANY_MARK : v), v === 4 ? "буквы" : "букв"],
            text: v => v === ANY ? `${ANY_MARK}\u00a0букв` : letters(v),
            now: v => v === ANY ? "Теперь любая длина" : `Теперь ${letters(v)}`,
            about: v => v === ANY ? "У каждого слова матча своя длина" : "Столько букв будет в каждом слове матча",
            options: [4, 5, 6, 7, ANY].map(v => ({
                v,
                label: v === ANY ? "Любая длина, у каждого слова своя" : letters(v),
                sign: () => el("b", "tile", v === ANY ? ANY_MARK : v),
                // Под числом — слово такой длины в миниатюре
                under: () => v === ANY ? el("span", "", "любая") : el("span", "cells", ...Array.from({ length: v }, () => el("i")))
            }))
        },
        raceGoal: {
            title: "Кто берёт раунд",
            ask: "Кто берёт раунд?",
            face: v => [icon(v === "speed" ? "bolt" : "target", "ico mark"), v === "speed" ? "кто\nпервый" : "меньше\nпопыток"],
            text: v => v === "speed" ? "на\u00a0скорость" : "на\u00a0точность",
            now: v => v === "speed" ? "Теперь на скорость" : "Теперь на точность",
            about: v => v === "speed" ? "Раунд берёт тот, кто угадал первым, и раунд сразу заканчивается" :
                "Раунд берёт тот, кому хватило меньше попыток. При равенстве — кто раньше",
            options: [
                { v: "accuracy", sign: () => icon("target", "ico mark"), name: "На точность", why: "меньше попыток" },
                { v: "speed", sign: () => icon("bolt", "ico mark"), name: "На скорость", why: "кто первый" }
            ]
        },
        cards: {
            title: "Бафы и дебафы",
            only: ["С картами", "Кто загадал, мешает. Кто угадывает, помогает себе"], // единственная настройка — выключатель
            ask: "Играем с картами?",
            face: v => [fan(v), v ? "с картами" : "без карт"],
            text: v => v ? "с\u00a0картами" : "без\u00a0карт",
            now: v => v ? "Теперь с картами" : "Теперь без карт",
            about: v => v ? "Ловите карты: бафы помогают вам, дебафы летят в соперников" : "Обычная игра, без бафов и дебафов",
            options: [
                { v: true, sign: () => fan(true), name: "С картами", why: "бафы и дебафы" },
                { v: false, sign: () => fan(false), name: "Без карт", why: "обычная игра" }
            ]
        },
        bots: {
            title: "Боты",
            hint: "Займут все пустые места. Придёт друг, и бот уступит ему своё",
            ask: "Боты на пустых местах?",
            face: v => [bot(v), { off: "без\nботов", easy: "лёгкие\nботы", normal: "средние\nботы", hard: "сложные\nботы" }[v]],
            text: v => BOTS[v],
            now: v => v === "off" ? "Теперь без ботов" : `Теперь ${BOTS[v]}`,
            about: v => v === "off" ? "Играют только люди" : "Боты занимают все пустые места. Придёт друг — бот уступит ему своё",
            options: POWER.map(v => ({
                v,
                label: v === "off" ? "Без ботов" : { easy: "Лёгкие", normal: "Средние", hard: "Сложные" }[v],
                sign: () => v === "off" ? bot(v) : power(v),
                under: () => el("span", "", { off: "без ботов", easy: "лёгкие", normal: "средние", hard: "сложные" }[v])
            }))
        }
    };

    const capital = text => text[0].toUpperCase() + text.slice(1);

    // send(изменение, ответ) отправляет выбор хоста; ответ получает текст ошибки или пустую строку
    function create(root, send) {
        const head = el("h3"), hint = el("span", "rules-hint"), news = el("span", "rules-news"), row = el("div", "rules-row"), about = el("p", "rules-about");
        news.setAttribute("role", "status");
        row.setAttribute("role", "group");
        root.classList.add("rules");
        root.replaceChildren(el("div", "rules-head", head, hint, news), row, about);

        let view = null; // что показываем: { settings, keys, title, mine, crowd }
        let open = null, openedAt = 0, newsTimer = 0, lastPick = 0;
        const picks = {}; // выбор, который сервер ещё не подтвердил: ключ → { value, id }
        const fresh = new Set(); // что только что поменял хост

        const value = key => key in picks ? picks[key].value : view.settings[key];
        const tileOf = key => row.querySelector(`[data-rule="${key}"]`);

        // Настройка одна — вместо плиток выключатель
        function toggle(key) {
            const [name, why] = RULES[key].only, node = el("button", "rule-switch", el("span", "", el("b", "", name), el("small", "", why)), el("i", "switch"));
            node.type = "button";
            node.setAttribute("role", "switch");
            node.setAttribute("aria-checked", String(value(key)));
            node.disabled = !view.mine;
            node.addEventListener("click", e => choose(key, !value(key), !e.detail));
            return node;
        }

        function tile(key) {
            const rule = RULES[key], v = value(key), [sign, label] = rule.face(v), text = `${rule.title}: ${rule.text(v)}`;
            const node = el("button", "rule" + (fresh.has(key) ? " changed" : ""), sign, el("span", "", label));
            node.type = "button";
            node.dataset.rule = key;
            node.setAttribute("aria-label", view.mine ? text + ". Поменять" : text);
            if (view.mine) {
                node.append(icon("more", "ico more"));
                node.addEventListener("click", e => unfold(key, !e.detail));
            } else {
                tip(node, { title: capital(rule.text(v)), text: rule.about(v), foot: "Настройки меняет хост", tap: true });
            }
            return node;
        }

        function option(key, o) {
            const node = el("button", "rule option" + (o.name ? " wide" : ""), o.sign(),
                o.name ? el("span", "", o.name, el("small", "", o.why)) : o.under(), icon("check", "ico tick"));
            node.type = "button";
            node.dataset.value = String(o.v);
            node.setAttribute("aria-pressed", String(value(key) === o.v));
            if (o.label) node.setAttribute("aria-label", o.label);
            node.addEventListener("click", e => {
                if (!e.detail || performance.now() - openedAt > DOUBLE_CLICK) choose(key, o.v, !e.detail);
            });
            return node;
        }

        function draw() {
            const active = row.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
            const key = open, single = view.keys.length === 1;
            head.textContent = key ? RULES[key].ask : view.title;
            hint.textContent = key ? "" : view.mine ? "нажмите, чтобы поменять" : "меняет хост";
            about.textContent = key && RULES[key].hint || "";
            root.classList.toggle("mine", view.mine);
            root.classList.toggle("single", single);
            row.classList.toggle("picking", !!key);
            row.setAttribute("aria-label", key ? RULES[key].ask : view.title);
            row.replaceChildren(...(key ? RULES[key].options.map(o => option(key, o)) : view.keys.map(single ? toggle : tile)));
            // Ряд нарисован заново — фокус клавиатуры остаётся там же
            const same = active && [...row.children].find(node =>
                node.dataset.rule === active.rule && node.dataset.value === active.value);
            if (same) same.focus();
        }

        // Плитка переворачивается, как буква на доске: старая грань уже отвернулась, видим новую
        function flip(key) {
            const node = tileOf(key);
            if (node && !calm.matches) node.animate([{ transform: "rotateX(90deg)" }, { transform: "none" }], { duration: 260, easing: EASE });
        }

        // Варианты разъезжаются из-под нажатой плитки
        function unfold(key, byKeyboard) {
            const box = tileOf(key).getBoundingClientRect(), from = box.left + box.width / 2;
            open = key;
            openedAt = performance.now();
            draw();
            if (byKeyboard) (row.querySelector('[aria-pressed="true"]') || row.firstChild).focus();
            else if (!calm.matches) [...row.children].forEach(node => {
                const b = node.getBoundingClientRect();
                node.animate([{ opacity: 0, transform: `translateX(${(from - b.left - b.width / 2) / 2}px) scale(.9)` }, { opacity: 1, transform: "none" }], { duration: 200, easing: EASE });
            });
        }

        function fold(byKeyboard) {
            const key = open;
            open = null;
            draw();
            if (byKeyboard) tileOf(key).focus();
            else if (!calm.matches) row.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
        }

        function choose(key, v, byKeyboard) {
            const same = value(key) === v, id = ++lastPick;
            if (!same) picks[key] = { value: v, id };
            if (open) fold(byKeyboard);
            else draw();
            if (same) return;
            flip(key);
            send({ [key]: v }, error => {
                // Экран уже другой или хост успел выбрать ещё раз
                if (!view || !picks[key] || picks[key].id !== id) return;
                delete picks[key];
                if (error) {
                    if (!open) draw();
                    flip(key);
                    say(error, "bad");
                } else {
                    view.settings = { ...view.settings, [key]: v };
                    if (view.crowd) say("всем видно", "good");
                }
            });
        }

        function say(text, tone = "") {
            clearTimeout(newsTimer);
            news.textContent = text;
            news.className = "rules-news " + tone;
            newsTimer = setTimeout(hush, NOTE_LIFE);
        }

        function hush() {
            clearTimeout(newsTimer);
            news.textContent = "";
            fresh.clear();
            row.querySelectorAll(".changed").forEach(node => node.classList.remove("changed"));
        }

        function show(next) {
            const before = view;
            view = next;
            root.hidden = false;
            // Состояние приходит по любому поводу: кто-то вошёл, пропала связь. Перерисовываем, только если есть что
            const changed = before ? next.keys.filter(key => !(key in picks) && before.settings[key] !== next.settings[key]) : next.keys;
            const other = !before || before.mine !== next.mine || before.title !== next.title || before.keys.join() !== next.keys.join();
            if (other) open = null;
            if (!other && !changed.length) return;
            if (before && !next.mine) changed.forEach(key => fresh.add(key));
            if (!open) draw();
            if (!before || next.mine || !changed.length) return;
            changed.forEach(flip);
            say(changed.length > 1 ? "Теперь " + changed.map(key => RULES[key].text(next.settings[key])).join(", ") :
                RULES[changed[0]].now(next.settings[changed[0]]));
        }

        function hide() {
            root.hidden = true;
            if (!view) return;
            hush();
            view = open = null;
            Object.keys(picks).forEach(key => delete picks[key]);
        }

        document.addEventListener("pointerdown", e => {
            if (open && !root.contains(e.target)) fold();
        });
        // После щелчка мышью фокус остаётся на странице, поэтому Esc слушает весь документ
        document.addEventListener("keydown", e => {
            if (open && e.key === "Escape") fold(row.contains(document.activeElement));
        });
        row.addEventListener("keydown", e => {
            const items = [...row.children], at = items.indexOf(document.activeElement);
            if (at < 0 || !/^Arrow(Left|Right)$/.test(e.key)) return;
            e.preventDefault();
            items[(at + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length].focus();
        });

        return { show, hide, say };
    }

    window.WordleSettings = { create, icon };
})();
