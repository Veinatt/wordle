/* =========================================================================
   Бафы и дебафы: как карты называются, как их ловят и как выглядит рука.
   Правила и раздача — на сервере (server/cards.js), виды карт там те же.
   ========================================================================= */
(function () {
    "use strict";

    // вид: [значок, название, что делает]. Значки не новее 2019 года: их рисует и Windows 10
    const BUFFS = {
        shield: ["🛡️", "Щит", "Отобьёт следующий дебаф"],
        bounce: ["↩️", "Бумеранг", "Следующий дебаф вернётся тому, кто его кинул"],
        letter: ["🔑", "Буква", "Откроет одну букву на своём месте"],
        xray: ["🔍", "Рентген", "Назовёт букву, которая есть в слове, но не скажет, где она"],
        broom: ["🧹", "Метла", "Уберёт с клавиатуры четыре лишние буквы"],
        only: ["🥅", "Сито", "Оставит на клавиатуре только те буквы, из которых состоит слово"],
        steal: ["🧤", "Кража", "Заберёт у соперника случайную карту"]
    };
    const DEBUFFS = {
        drunk: ["🥴", "Запой", "Буквы меняются местами по всей клавиатуре"],
        runner: ["🏃", "Беглец", "«Ввод» отрастит ножки и убежит"],
        dark: ["🔦", "Темнота", "Погаснет свет, останется один фонарик"],
        flood: ["🌊", "Потоп", "Экран зальёт водой"],
        ice: ["🧊", "Лёд", "Клавиши примёрзнут, их придётся раскалывать"],
        ads: ["📢", "Реклама", "Поверх игры полезут рекламные окна"],
        mirror: ["↔️", "Зеркало", "Доска и клавиатура отразятся слева направо"],
        flip: ["🙃", "Переворот", "Доска встанет вверх ногами"],
        tiny: ["🐜", "Лилипут", "Игра уменьшится и начнёт летать по экрану"],
        float: ["🎈", "Невесомость", "Клавиши и клетки расплывутся в стороны"],
        alien: ["👽", "Подмена", "Вместо букв на клавишах появятся картинки"],
        ufo: ["🛸", "НЛО", "Тарелка утащит клавиши"],
        eat: ["🦖", "Обед Рекса", "Рекс съест несколько клавиш"],
        stomp: ["🦶", "Топот", "Рекс пройдётся по доске"],
        amnesia: ["🤯", "Склероз", "Доска и клавиатура забудут все цвета"],
        glitch: ["📺", "Помехи", "Экран начнёт дёргаться и рябить"],
        quake: ["🌋", "Тряска", "Начнётся землетрясение, экран треснет"]
    };
    const HAND = 3, CHARGE = 3;

    const about = kind => {
        const bad = Object.prototype.hasOwnProperty.call(DEBUFFS, kind);
        const [icon, name, text] = (bad ? DEBUFFS : BUFFS)[kind] || ["❔", "Карта", ""];
        return { kind, bad, icon, name, text, aim: bad || kind === "steal" }; // aim — нужен соперник
    };
    const label = window.WordleTip || (node => node);
    const describe = (node, info) => label(node, {
        title: info.name,
        text: info.text,
        icon: info.icon,
        tone: info.bad ? "bad" : "good",
        foot: info.bad ? "Дебаф: кидают в соперника" : info.aim ? "Баф: берут у соперника" : "Баф: помогает вам"
    });

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    /* ---- Полёт ----
       Две карты вылетают из гнезда заряда, кружат над доской и падают; поймать можно одну.
       field() — где кружить: { left, right, top, bottom }; nest() — кнопка-гнездо;
       spots(ширина, высота) — где стоять, если анимация выключена: середины двух карт;
       take(полёт, вид или null, готово(приняли ли)); say(что случилось, карта, её кнопка) */
    const RISE = .7, STAY = 5.6, FALL = .8; // секунды
    const quiet = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function flight({ field, spots, nest, take, say }) {
        let drop = null, sky = null, birds = [], path = null, home = null, time = 0, prev = 0, frame = 0, spent = 0;

        const at = (x, y, turn = 0, size = 1) =>
            `translate(${(x - path.w / 2).toFixed(1)}px, ${(y - path.h / 2).toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;

        // Где первая карта относительно середины поля, вторая — напротив неё.
        // Время то сжимается, то тянется: карты то рванут, то почти зависнут
        function orbit(t, a = path.a, b = path.b) {
            const q = t + .3 * Math.sin(1.9 * t);
            return { x: path.ax * Math.sin(1.45 * q + a), y: path.ay * Math.sin(2.1 * q + b) };
        }

        function measure() {
            const f = field(), box = nest().getBoundingClientRect(), w = birds[0].offsetWidth, h = birds[0].offsetHeight;
            home = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
            path = {
                ...path, w, h,
                x: (f.left + f.right) / 2, y: (f.top + f.bottom) / 2,
                ax: Math.max(w * .6, (f.right - f.left - w) / 2), ay: Math.max(20, (f.bottom - f.top - h) / 2)
            };
        }

        // Путь каждый раз другой, но такой, чтобы карты не наехали друг на друга
        function plan() {
            measure();
            let best = -1;
            for (let i = 0; i < 40 && best < 1.25; i++) {
                const a = Math.random() * 7, b = Math.random() * 7;
                let gap = 9;
                for (let t = RISE; t < RISE + STAY; t += .1) {
                    const p = orbit(t, a, b);
                    gap = Math.min(gap, Math.max(Math.abs(p.x) * 2 / path.w, Math.abs(p.y) * 2 / path.h));
                }
                if (gap > best) {
                    best = gap;
                    Object.assign(path, { a, b });
                }
            }
        }

        function put(i) {
            const sign = i ? -1 : 1, p = orbit(time), next = orbit(time + .05);
            const out = 1 - Math.pow(1 - Math.min(1, time / RISE), 3), fall = Math.max(0, time - RISE - STAY);
            const x = home.x + (path.x + p.x * sign - home.x) * out;
            const y = home.y + (path.y + p.y * sign - home.y) * out + 900 * fall * fall;
            const lean = Math.max(-14, Math.min(14, (next.x - p.x) * sign * .7)) + fall * 70 * sign;
            birds[i].style.transform = at(x, y, lean, .3 + .7 * out);
            birds[i].style.opacity = String(Math.min(1, time / .12, (FALL - fall) / .3));
        }

        function tick(now) {
            if (!drop) return;
            time += Math.min(.05, (now - prev) / 1000); // вкладку свернули — карты ждут
            prev = now;
            if (time >= RISE + STAY + FALL) return finish(null);
            put(0);
            put(1);
            frame = requestAnimationFrame(tick);
        }

        // Без анимации карты просто ждут, пока одну не выберут
        function rest() {
            const places = spots(path.w, path.h);
            birds.forEach((b, i) => b.style.transform = at(...places[i]));
        }

        function onResize() {
            measure();
            if (quiet()) rest();
        }

        // i — какую поймали, null — улетели обе
        function finish(i) {
            if (!drop) return;
            const { id, kinds } = drop, kind = i === null ? null : kinds[i], layer = sky, caught = birds[i];
            spent = id;
            say(kind ? "caught" : "missed", kind && about(kind), caught);
            if (kind && !quiet()) {
                // Пойманная ныряет в гнездо, вторая лопается
                const box = nest().getBoundingClientRect(), from = caught.style.transform, other = birds[1 - i];
                layer.classList.add("done");
                caught.animate([{ transform: from }, { transform: `${from} scale(1.16)`, offset: .3 }, {
                    transform: at(box.left + box.width / 2, box.top + box.height / 2, 0, .3), opacity: .3
                }], { duration: 380, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" });
                other.animate([{ opacity: 1 }, { transform: `${other.style.transform} scale(1.35)`, opacity: 0 }], { duration: 200, easing: "ease-out", fill: "forwards" });
                setTimeout(() => layer.remove(), 380);
            } else layer.remove();
            forget();
            take(id, kind, ok => {
                if (!ok && spent === id) spent = 0; // сервер не принял — полетят ещё раз
            });
        }

        function forget() {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", onResize);
            drop = sky = null;
            birds = [];
        }

        function bird(kind, i) {
            const info = about(kind), b = el("button", "bird " + (info.bad ? "bad" : "good"));
            b.type = "button";
            b.setAttribute("aria-label", `Поймать карту «${info.name}». ${info.text}`);
            b.append(el("i", "", info.icon), el("b", "", info.name), el("small", "", info.bad ? "сопернику" : info.aim ? "у соперника" : "себе"));
            b.addEventListener("pointerdown", e => {
                e.preventDefault();
                finish(i);
            });
            // С клавиатуры: Tab до карты и «Ввод», до самой игры нажатие не доходит
            b.addEventListener("click", () => finish(i));
            b.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") e.stopPropagation();
            });
            return b;
        }

        // Раунд кончился или игрок вышел: пропуском это не считается, карты полетят ещё раз
        function stop() {
            if (sky) sky.remove();
            forget();
            spent = 0;
        }

        function start(next) {
            if (drop && drop.id === next.id) {
                if (quiet()) rest(); // строка ввода могла сдвинуться
                return;
            }
            if (spent === next.id || !nest()) return;
            stop();
            drop = next;
            birds = next.kinds.map(bird);
            sky = el("div", "sky");
            sky.append(...birds);
            document.body.prepend(sky); // первыми в очереди для клавиши Tab
            time = 0;
            plan();
            window.addEventListener("resize", onResize);
            say("fly");
            if (quiet()) return rest();
            put(0);
            put(1);
            prev = performance.now();
            frame = requestAnimationFrame(tick);
        }

        return { start, stop };
    }

    /* ---- Рука ----
       box — куда ставить кнопки; targets(вид) — [{ id, name, note, off }]; helps() — можно ли сейчас
       помогать себе; play(карта, соперник, готово); charging() — за что копится заряд; остальное — для полёта */
    function hand({ box, targets, helps, play, charging, field, spots, take, say }) {
        let known = null, pop = null, open = 0;
        const sky = flight({ field, spots, take, say, nest: () => box.querySelector(".charge") });

        function close() {
            if (pop) pop.remove();
            pop = null;
            open = 0;
            box.querySelectorAll(".card").forEach(b => b.setAttribute("aria-expanded", "false"));
        }

        function show(card) {
            close();
            const info = about(card.kind), list = el("div", "card-aims");
            open = card.id;
            pop = el("div", "card-pop" + (info.bad ? " bad" : ""));
            pop.setAttribute("role", "dialog");
            pop.setAttribute("aria-label", info.name);
            const send = target => {
                list.querySelectorAll("button").forEach(b => b.disabled = true);
                play(card, target, close);
            };
            const add = (text, off, target) => {
                const b = el("button", "card-aim", text);
                b.type = "button";
                b.disabled = off;
                b.addEventListener("click", () => send(target));
                list.append(b);
            };
            if (info.aim) targets(card.kind).forEach(t => add(t.name + (t.note ? ` · ${t.note}` : ""), !!t.off, t.id));
            else add(helps() ? "Применить" : "Пригодится, когда будете угадывать", !helps());
            pop.append(el("b", "", `${info.icon} ${info.name}`), el("p", "", info.text), ...(info.aim ? [el("span", "", info.bad ? "В кого кинуть" : "У кого украсть")] : []), list);
            box.append(pop);
            const btn = box.querySelector(`[data-card="${card.id}"]`);
            if (btn) btn.setAttribute("aria-expanded", "true");
        }

        document.addEventListener("pointerdown", e => {
            if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest(".card"))) close();
        });
        document.addEventListener("keydown", e => {
            if (e.key === "Escape") close();
        });

        function cardButton(card, fresh) {
            const info = about(card.kind), b = el("button", `tool card ${info.bad ? "bad" : "good"}${fresh ? " fresh" : ""}`);
            b.type = "button";
            b.dataset.card = card.id;
            b.setAttribute("aria-haspopup", "dialog");
            b.setAttribute("aria-expanded", String(open === card.id));
            b.append(el("i", "", info.icon), el("span", "", info.name));
            b.addEventListener("click", () => open === card.id ? close() : show(card));
            return describe(b, info);
        }

        // Гнездо заряда. Пока карты летят, оно горит целиком
        function chargeSlot(charge, flying) {
            const b = el("button", "tool slot charge" + (flying ? " flying" : "")), pips = el("span", "pips"), n = flying ? CHARGE : charge;
            b.type = "button";
            b.setAttribute("aria-label", `Заряд: ${n} из ${CHARGE}`);
            for (let i = 0; i < CHARGE; i++) pips.append(el("s", i < n ? "on" : ""));
            b.append(el("i", "", "⚡"), pips);
            return label(b, {
                title: flying ? "Ловите карту!" : `Заряд: ${n} из ${CHARGE}`,
                text: charging(),
                icon: "⚡",
                foot: "Полный заряд выпускает две карты, поймать можно одну",
                tap: true
            });
        }

        return {
            // Летящие карты с сервера; null — ловить нечего
            fly: drop => drop ? sky.start(drop) : sky.stop(),
            // Три места: карты, следом гнездо заряда. Новая карта подпрыгивает
            render({ hand: cards, charge, drop }) {
                const nodes = Array.from({ length: HAND }, (_, i) => {
                    if (cards[i]) return cardButton(cards[i], known && !known.includes(cards[i].id));
                    if (i === cards.length) return chargeSlot(charge, !!drop);
                    const slot = el("div", "tool slot");
                    slot.setAttribute("aria-hidden", "true");
                    return slot;
                });
                known = cards.map(card => card.id);
                if (open && !known.includes(open)) close();
                return nodes;
            },
            reset() {
                close();
                sky.stop();
                known = null;
            }
        };
    }

    window.WordleCards = { about, describe, hand, HAND, kinds: [...Object.keys(BUFFS), ...Object.keys(DEBUFFS)] };
})();
