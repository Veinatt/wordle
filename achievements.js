/* =========================================================================
   Достижения: за что дают, сколько накоплено и как это выглядит.
   Игра сообщает о событиях через WordleAwards.on(имя, данные), всё хранится в этом браузере.
   ========================================================================= */
(function () {
    "use strict";

    const KEY = "wordle-awards-v1";
    const TIERS = ["bronze", "silver", "gold"], TIER_NAMES = ["бронза", "серебро", "золото"];
    const CARD_KINDS = window.WordleCards ? window.WordleCards.kinds.length : 34;

    // [id, значок, название, за что, уровень, счётчик, сколько нужно, тайное ли].
    // Счётчик — число или список разного (длины слов, виды карт): тогда считается его размер
    const GROUPS = {
        "Слова": [
            ["word1", "🌱", "Первое слово", "Угадайте слово", 0, "words", 1],
            ["word10", "📗", "Разминка", "Угадайте 10 слов", 0, "words", 10],
            ["word50", "📚", "Словарный запас", "Угадайте 50 слов", 1, "words", 50],
            ["word200", "🧠", "Ходячий словарь", "Угадайте 200 слов", 2, "words", 200],
            ["try1", "🔮", "Ясновидящий", "Угадайте слово с первой попытки", 2, "try1", 1],
            ["try2", "🎯", "Снайпер", "Угадайте слово со второй попытки", 1, "try2", 1],
            ["try6", "😅", "На волоске", "Угадайте слово с последней попытки", 0, "try6", 1],
            ["ash", "🔥", "Из пепла", "Угадайте слово, хотя первая попытка была вся серая", 0, "ash", 1],
            ["lengths", "📏", "Все размеры", "Угадайте слова из 4, 5, 6 и 7 букв", 1, "lengths", 4],
            ["pure", "🎓", "Своим умом", "Угадайте 10 слов без кнопок помощи и открытых картами букв", 1, "pure", 10]
        ],
        "Против бота": [
            ["streak5", "🤖", "Бот нервничает", "Угадайте 5 слов подряд", 0, "streak", 5],
            ["streak12", "⚙️", "Бот перегрелся", "Угадайте 12 слов подряд", 1, "streak", 12],
            ["streak25", "🏆", "Бот уволился", "Угадайте 25 слов подряд", 2, "streak", 25]
        ],
        "По сети": [
            ["online", "👋", "Не один дома", "Сыграйте раунд по сети", 0, "online", 1],
            ["match1", "🥇", "Чемпион двора", "Выиграйте матч", 0, "matches", 1],
            ["match10", "👑", "Чемпион района", "Выиграйте 10 матчей", 2, "matches", 10],
            ["round25", "🏁", "Гонщик", "Возьмите 25 раундов соревнования", 1, "rounds", 25],
            ["fast", "⚡", "Молния", "Угадайте слово в соревновании быстрее 20 секунд", 1, "fast", 1],
            ["sweep", "🖐️", "Всухую", "Возьмите все пять раундов матча", 2, "sweep", 1],
            ["comeback", "🚀", "Камбэк", "Выиграйте матч, уступив первые два раунда", 1, "comeback", 1],
            ["four", "🎉", "Полный дом", "Доиграйте матч вчетвером", 0, "four", 1],
            ["riddle", "🤐", "Крепкий орешек", "Загадайте 5 слов, которые соперник не угадает", 1, "riddles", 5]
        ],
        "Карты": [
            ["catch1", "🃏", "Ловец", "Поймайте карту", 0, "caught", 1],
            ["catch50", "🧲", "Магнит", "Поймайте 50 карт", 1, "caught", 50],
            ["legend", "🌟", "Золотые руки", "Поймайте легендарную карту", 1, "legends", 1],
            ["kinds", "🗂️", "Коллекционер", "Поймайте все карты, какие есть", 2, "kinds", CARD_KINDS],
            ["hits25", "😈", "Вредина", "Попадите дебафами в соперников 25 раз", 1, "hits", 25],
            ["block5", "🛡️", "Броня", "Отбейте щитом 5 дебафов", 1, "blocks", 5],
            ["bounce", "↩️", "Сам такой", "Верните дебаф бумерангом", 0, "bounces", 1],
            ["tough", "🦏", "Несгибаемый", "Угадайте слово, получив за раунд два дебафа", 1, "tough", 1]
        ],
        "Кино": [
            ["film5", "🍿", "Зритель", "Посмотрите 5 разных мультиков", 0, "films", 5],
            ["film15", "🎬", "Киноман", "Посмотрите 15 разных мультиков", 1, "films", 15],
            ["film30", "🦖", "Друг Рекса", "Посмотрите 30 разных мультиков", 2, "films", 30]
        ],
        "Тайные": [
            ["rick", "🕺", "Повёлся", "Нажмите на подозрительную подсказку", 0, "rick", 1, true],
            ["egg", "🥚", "Волшебное слово", "Введите слово, на которое игра отвечает приколом", 0, "eggs", 1, true],
            ["owl", "🦉", "Сова", "Угадайте слово между двумя и пятью часами ночи", 0, "owl", 1, true]
        ]
    };
    const ALL = Object.values(GROUPS).flat()
        .map(([id, icon, name, text, tier, stat, goal, secret = false]) => ({ id, icon, name, text, tier, stat, goal, secret }));

    let data = { got: {}, n: {} };
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && saved.got && saved.n) data = saved;
    } catch (e) {}
    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(data));
        } catch (e) {}
    }

    const size = stat => Array.isArray(data.n[stat]) ? data.n[stat].length : data.n[stat] || 0;
    const add = (stat, by = 1) => data.n[stat] = (data.n[stat] || 0) + by;
    const most = (stat, value) => data.n[stat] = Math.max(data.n[stat] || 0, value);
    const collect = (stat, value) => data.n[stat] = [...new Set([...(data.n[stat] || []), value])];

    // quiet — засчитать молча: игрок заслужил это ещё до появления достижений
    function check(quiet) {
        ALL.forEach(a => {
            if (data.got[a.id] || size(a.stat) < a.goal) return;
            data.got[a.id] = Date.now();
            if (!quiet) queue.push(a);
        });
        save();
        render();
        pump();
    }

    let suffered = 0; // сколько дебафов попало за раунд
    const EVENTS = {
        start: () => suffered = 0,
        // Раунд кончился: см. describeRoundEnd в app.js
        round(end) {
            const hits = suffered;
            suffered = 0;
            if (end.hotseat) return; // на одном устройстве слово можно загадать самому себе
            const rivals = !end.race || end.players > 1; // с одними ботами победы не считаем: их легко накрутить
            if (end.online && rivals) add("online");
            if (end.setter) {
                if (end.won) add("riddles");
                return;
            }
            if (end.solved && !end.gifted) {
                add("words");
                collect("lengths", end.length);
                if (end.tries === 1) add("try1");
                if (end.tries === 2) add("try2");
                if (end.tries === end.maxTries) add("try6");
                if (end.ash) add("ash");
                if (!end.helped) add("pure");
                if (hits >= 2) add("tough");
                if (end.race && end.time !== null && end.time < 20) add("fast");
                const hour = new Date().getHours();
                if (hour >= 2 && hour < 5) add("owl");
            }
            if (end.streak) most("streak", end.streak);
            if (end.took && rivals) add("rounds");
            if (!end.matchOver || !rivals) return;
            if (end.players === 4) add("four");
            if (!end.match || !end.won) return; // ничья в матче не победа
            add("matches");
            if (end.sweep) add("sweep");
            if (end.comeback) add("comeback");
        },
        caught({ kind, tier }) {
            add("caught");
            collect("kinds", kind);
            if (tier === 2) add("legends");
        },
        hit: count => add("hits", count),
        suffered: () => suffered++,
        blocked: () => add("blocks"),
        returned: () => add("bounces"),
        films: count => most("films", count),
        rick: () => add("rick"),
        egg: () => add("eggs")
    };

    /* ---- Вид ---- */
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function medal(a, got) {
        const node = el("i", `medal ${TIERS[a.tier]}`, a.secret && !got ? "❔" : a.icon);
        node.setAttribute("aria-hidden", "true");
        return node;
    }

    // Всплывает по одному и ждёт, пока кончится мультик
    const queue = [], box = el("div", "award-toasts");
    box.setAttribute("role", "status");
    document.body.append(box);
    let timer = 0;

    function filming() {
        const fun = window.WordleFun && window.WordleFun._state;
        return !!fun && (!!fun.scene || fun.pending);
    }

    function pump() {
        if (timer || !queue.length) return;
        const again = ms => timer = setTimeout(() => {
            timer = 0;
            pump();
        }, ms);
        if (filming() || document.hidden) return again(500);
        const a = queue.shift(), node = el("div", "award-toast"), text = el("div");
        text.append(el("small", "", `Достижение, ${TIER_NAMES[a.tier]}`), el("b", "", a.name), el("span", "", a.text));
        node.append(medal(a, true), text);
        // Под итогом раунда есть своё место — встаёт туда и остаётся до следующего слова
        const home = slot && slot.offsetParent ? slot : box;
        node.addEventListener("click", () => node.remove());
        home.replaceChildren(node);
        if (window.FunSound) window.FunSound.rare(a.tier);
        if (home === box) setTimeout(() => node.remove(), 4200);
        again(4400);
    }

    const list = document.getElementById("awardsList"), total = document.getElementById("awardsTotal"), bar = document.getElementById("awardsBar");
    const link = document.getElementById("awardsCount");
    const art = document.getElementById("awardsArt"), slot = document.getElementById("awardSlot"), percent = document.getElementById("awardsPercent");

    function progress(share) {
        const line = el("div", "prog"), fill = el("s");
        fill.style.width = `${share * 100}%`;
        line.append(fill);
        return line;
    }

    // Что ближе всего к получению
    function near(count) {
        const share = a => size(a.stat) / a.goal;
        return ALL.filter(a => !data.got[a.id] && !a.secret && a.goal > 1).sort((a, b) => share(b) - share(a)).slice(0, count).map(a => {
            const item = el("div", "award"), text = el("div");
            text.append(el("b", "", a.name), progress(share(a)));
            item.append(medal(a), text, el("small", "", `${size(a.stat)} / ${a.goal}`));
            return item;
        });
    }

    function row(a) {
        const got = data.got[a.id], hidden = a.secret && !got, have = Math.min(size(a.stat), a.goal);
        const item = el("li", "award" + (got ? " got" : "")), text = el("div");
        const name = hidden ? "Тайное" : a.name, what = hidden ? "Узнаете, когда получите" : a.text;
        text.append(el("b", "", name), el("span", "", what));
        if (!got && a.goal > 1) {
            text.append(progress(have / a.goal));
        }
        item.append(medal(a, got), text, el("small", "", got ? "есть" : a.goal > 1 ? `${have} / ${a.goal}` : ""));
        item.setAttribute("aria-label", `${name}, ${TIER_NAMES[a.tier]}. ${what}. ${got ? "Получено" : a.goal > 1 ? `${have} из ${a.goal}` : "Не получено"}`);
        return item;
    }

    function render() {
        const got = ALL.filter(a => data.got[a.id]).length;
        if (link) link.textContent = `${got} из ${ALL.length}`;
        // На главной четыре медали: последние полученные, а пока их мало — что впереди
        if (art) art.replaceChildren(...ALL.filter(a => !a.secret || data.got[a.id]).sort((a, b) => (data.got[b.id] || 0) - (data.got[a.id] || 0)).slice(0, 4).map(a => {
            const node = medal(a, data.got[a.id]);
            node.classList.toggle("not", !data.got[a.id]);
            return node;
        }));
        if (!list) return;
        total.textContent = `Получено ${got} из ${ALL.length}`;
        percent.textContent = `${Math.round(got / ALL.length * 100)}%`;
        bar.style.width = `${got / ALL.length * 100}%`;
        list.replaceChildren(...Object.entries(GROUPS).map(([title, items]) => {
            const ul = el("ul", "panel awards-group");
            ul.append(...items.map(([id]) => row(ALL.find(a => a.id === id))));
            const group = el("section");
            group.append(el("h2", "", title), ul);
            return group;
        }));
    }

    window.WordleAwards = {
        near,
        on(name, value) {
            // Достижение не должно ломать игру
            try {
                EVENTS[name](value);
                check();
            } catch (err) {
                console.error("Достижения сломались:", err);
            }
        },
        // Что игрок успел до появления достижений: серия, победы, мультики
        init({ streak = 0, words = 0, films = 0 }) {
            const first = !data.since;
            data.since = data.since || Date.now();
            most("streak", streak);
            most("words", words);
            most("films", films);
            check(first);
        }
    };
    render();
})();
