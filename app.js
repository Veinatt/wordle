/*! «Вордли» · © 2026 Veinatt и ArthurKrantsevich · MIT, полный текст в файле LICENSE */
(function () {
    "use strict";

    const {
        SERVER_URL,
        KB_LAYOUT,
        STATE_RANK,
        SOLO_WORD_LENGTH
    } = window.WORDLE_CONFIG;

    const socket = (typeof io === "function") ?
        io(SERVER_URL, {
            transports: ["polling", "websocket"],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000
        }) : {
            connected: false,
            emit: function () {},
            on: function () {},
            once: function () {}
        };

    /* =====================================================================
       DOM
       ===================================================================== */
    const byId = id => document.getElementById(id);
    const appEl = byId("app");
    const layoutEl = document.querySelector(".layout");
    // Шапка
    const helpBtn = byId("helpBtn"), backBtn = byId("backBtn"), whoBtn = byId("whoBtn");
    const roundBadgeEl = byId("roundBadge");
    const raceTimerEl = byId("raceTimer");
    // Старт и приглашение
    const soloBtn = byId("soloBtn"), hotseatBtn = byId("hotseatBtn");
    const createBtn = byId("createBtn"), createRaceBtn = byId("createRaceBtn");
    const localMenuError = byId("localMenuError"), menuError = byId("menuError");
    const soloStatsLine = byId("soloStatsLine");
    const joinBtn = byId("joinBtn"), joinCodeInput = byId("joinCodeInput"), joinError = byId("joinError");
    const codeFieldEl = byId("codeField");
    const inviteBtn = byId("inviteBtn"), inviteError = byId("inviteError");
    const nameInput = byId("nameInput"), nameFieldEl = byId("nameField"), nameSheet = byId("nameSheet");
    // Комната
    const lobbyEl = document.querySelector(".s-lobby");
    const lobbyWaitEl = byId("lobbyWait"), lobbyStatus = byId("lobbyStatus"), lobbyError = byId("lobbyError");
    const lobbyNoteEl = byId("lobbyNote"), lobbyAloneEl = byId("lobbyAlone"), lobbyPairEl = byId("lobbyPair");
    const lobbyPlayersEl = byId("lobbyPlayers"), lobbyCardsEl = byId("lobbyCards");
    const codeLabel = byId("codeLabel"), shareBtn = byId("shareBtn"), friendBtn = byId("friendBtn");
    const botsBtn = byId("botsBtn"), startRaceBtn = byId("startRaceBtn");
    // Загадывание на двоих
    const secretTilesEl = byId("secretTiles"), toggleSecretBtn = byId("toggleSecretBtn"), setSecretBtn = byId("setSecretBtn");
    const setupError = byId("setupError"), setupBody = byId("setupBody"), setupKeyboardEl = byId("setupKeyboard");
    const waitHeading = byId("waitHeading"), waitFaceEl = byId("waitFace");
    const passHeading = byId("passHeading"), passArtEl = byId("passArt"), passDoneBtn = byId("passDoneBtn");
    // Игра
    const playEl = document.querySelector(".play"), boardEl = byId("board"), keyboardEl = byId("keyboard");
    const messageLineEl = document.querySelector(".message-line"), messageEl = byId("message"), guardsEl = byId("guards");
    const disconnectedBannerEl = byId("disconnectedBanner");
    const opponentBoardsEl = byId("opponentBoards");
    const soloStreakEl = byId("soloStreak"), soloResultEl = byId("soloResult"), awardSlotEl = byId("awardSlot");
    const standingsEl = byId("standings"), gainEl = byId("gain"), secretReminderEl = byId("secretReminder");
    const matchSummaryEl = byId("matchSummary"), matchSideEl = byId("matchSide"), nextMatchEl = byId("nextMatch");
    const nextRoundBtn = byId("nextRoundBtn"), toolsEl = byId("tools");
    const trayBtn = byId("trayBtn"), trayEl = byId("tray");
    // Боковые панели видны только на широком экране (та же граница в design.css)
    const sideInfoEl = byId("sideInfo"), sideExtraEl = byId("sideExtra"), sideOpponentsEl = byId("sideOpponents");
    const wideQuery = window.matchMedia("(min-width: 1120px)");
    // Телефон боком и низкое окно: доска слева во всю высоту, остальное справа от неё.
    // То же условие в design.css
    const sidewaysQuery = window.matchMedia("(min-width: 560px) and (max-width: 1119px) and (max-height: 620px)");
    const { icon } = window.WordleSettings; // рисунок из index.html по имени
    // Подсказка к элементу: { title, text, icon, tone, foot, tap } (tips.js)
    const tip = window.WordleTip || (node => node);
    /* =====================================================================
       Состояние
       ===================================================================== */
    const state = {
        mode: "menu", // 'menu' | 'local' | 'network'
        menu: "landing", // 'landing' | 'invite' | 'awards' — какой экран меню открыт
        gameMode: null, // 'turn' | 'race' | 'solo'
        roomId: null,
        role: null,
        isSetter: false,
        token: null,
        serverState: "landing",
        round: 1,
        wordLength: 0,
        maxTries: 6,
        guesses: [],
        secret: null,
        hasHost: false,
        hasGuest: false,
        current: "",
        busy: false,
        disconnectedOpponent: false,
        keyEls: {},
        animatedGuessCount: 0,
        revealRow: -1, // ряд, который сейчас переворачивается; -1 — анимации нет
        // race-специфика
        winner: null,
        myFinished: false,
        players: [], // все места в комнате, включая своё
        maxPlayers: 4,
        hostId: null,
        raceGoal: "accuracy",
        settings: null, // с чем начнётся матч: { wordLength, raceGoal, cards, bots }
        shared: false, // ссылку уже отправили: друзья могут прийти
        myScore: 0,
        opponentScore: 0,
        totalRounds: 5,
        matchOver: false,
        matchWinners: [],
        roundHistory: [],
        finishDeadline: null,
        cards: false, // комната с бафами и дебафами
        my: null, // своя рука, заряд и щиты
        feed: [], // кто кому что кинул, новые в конце
        known: {}, // что открыли бафы и подсказки: letters, has, gone
    };

    // «Друг с другом» на одном устройстве: игроки загадывают по очереди
    const hotseat = {
        phase: "setting",
        setter: "p1",
        round: 1,
        secret: null,
        wordLength: 0,
        guesses: [],
        maxTries: 6,
        score: {
            p1: 0,
            p2: 0
        },
        words: 0 // сколько раз в раунде нажали «Слово»
    };

    // «Против бота»: компьютер загадывает слово из словаря, игрок угадывает
    const solo = {
        phase: "playing",
        round: 1,
        secret: null,
        wordLength: 0,
        guesses: [],
        maxTries: 6,
        lastWord: null,
        opened: {}, // буквы, открытые за серию: место → буква
        words: 0
    };

    /* =====================================================================
       Словарь (локальные режимы)
       ===================================================================== */
    const DICTIONARY = window.WORDLE_WORDS || [];
    const ANSWERS = window.WORDLE_ANSWERS || DICTIONARY;
    const ANSWER_TIERS = window.WORDLE_ANSWERS_TIERS || null;

    /* ---- Длина слова: последняя выбранная, общая для бота и соревнования ---- */
    const WORD_LENGTHS = [4, 5, 6, 7];
    const RANDOM_LENGTH = "random"; // своя длина у каждого слова или раунда
    const WORD_LENGTH_KEY = "wordle-word-length-v1";

    function loadWordLength() {
        try {
            const raw = localStorage.getItem(WORD_LENGTH_KEY);
            if (raw === RANDOM_LENGTH) return raw;
            if (WORD_LENGTHS.includes(Number(raw))) return Number(raw);
        } catch (e) {}
        return SOLO_WORD_LENGTH;
    }

    /* ---- С чем откроется новая комната: хост меняет это уже в лобби, игра помнит последнее ---- */
    const RACE_GOAL_KEY = "wordle-race-goal-v1"; // "accuracy" — на точность, "speed" — на скорость
    const CARDS_KEY = "wordle-cards-v1"; // "on" или "off"
    const BOTS_KEY = "wordle-bots-v1"; // "off", "easy", "normal" или "hard"
    const chosen = {
        wordLength: loadWordLength(),
        raceGoal: "accuracy",
        cards: true,
        bots: "off"
    };
    try {
        const bots = localStorage.getItem(BOTS_KEY);
        if (["easy", "normal", "hard"].includes(bots)) chosen.bots = bots;
        if (localStorage.getItem(RACE_GOAL_KEY) === "speed") chosen.raceGoal = "speed";
        chosen.cards = localStorage.getItem(CARDS_KEY) !== "off";
    } catch (e) {}

    function rememberSettings(change) {
        Object.assign(chosen, change);
        try {
            localStorage.setItem(WORD_LENGTH_KEY, String(chosen.wordLength));
            localStorage.setItem(RACE_GOAL_KEY, chosen.raceGoal);
            localStorage.setItem(CARDS_KEY, chosen.cards ? "on" : "off");
            localStorage.setItem(BOTS_KEY, chosen.bots);
        } catch (e) {}
        renderChosen();
    }

    function renderChosen() {
        document.querySelectorAll(".length-picker button").forEach(btn =>
            btn.setAttribute("aria-pressed", String(btn.dataset.length === String(chosen.wordLength))));
    }

    /* ---- Имя игрока в сетевой игре ---- */
    const NAME_KEY = "wordle-name-v1";
    const NAME_MAX = 20;
    const NAME_HEADS = ["Гусь", "Батон", "Пельмень", "Кабачок", "Хомяк", "Бобёр", "Кефир", "Тапок", "Енот", "Чебурек", "Голубь", "Огурец", "Самовар",
        "Карась", "Холодец", "Барсук", "Дед", "Кактус", "Ёжик", "Борщ", "Пончик", "Валенок", "Сырник", "Утюг", "Бублик", "Пингвин", "Баклажан", "Лосось"];
    const NAME_TAILS = ["3000", "Судьбы", "в тапках", "с района", "на пенсии", "без тормозов", "в отпуске", "по акции", "с балкона", "Апокалипсиса",
        "инкогнито", "на колёсах", "в пижаме", "из космоса", "Всемогущий", "Терминатор", "и точка", "с дрелью", "на минималках", "Непобедимый", "вне закона", "Pro Max"];
    const NAME_FRONTS = ["Турбо", "Гига", "Мега", "Кибер", "Нано", "Псевдо", "Экстра", "Супер"];

    function randomName() {
        const pick = list => list[Math.floor(Math.random() * list.length)];
        let name;
        do {
            const head = pick(NAME_HEADS);
            name = Math.random() < 0.3 ? pick(NAME_FRONTS) + head.toLowerCase() : `${head} ${pick(NAME_TAILS)}`;
        } while (name.length > NAME_MAX || name === nameInput.value);
        return name;
    }

    function saveName() {
        try {
            localStorage.setItem(NAME_KEY, nameInput.value.trim());
        } catch (e) {}
    }

    let nameChosen = false; // имя уже выбирали — по ссылке можно входить сразу
    try {
        nameInput.value = localStorage.getItem(NAME_KEY) || "";
        nameChosen = !!nameInput.value;
    } catch (e) {}
    if (!nameChosen) nameInput.value = randomName();
    nameInput.addEventListener("input", () => {
        saveName();
        renderHead();
    });
    byId("randomNameBtn").addEventListener("click", e => {
        nameInput.value = randomName();
        saveName();
        renderHead();
        turnOver(e.currentTarget.querySelector("svg"), "rotate(-360deg)");
    });
    nameInput.addEventListener("keydown", e => {
        if (e.key !== "Enter") return;
        if (nameSheet.open) nameSheet.close();
        else inviteBtn.click();
    });

    function setupLengthPicker() {
        const picker = document.querySelector(".length-picker");
        [...WORD_LENGTHS, RANDOM_LENGTH].forEach(len => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.length = String(len);
            btn.textContent = len === RANDOM_LENGTH ? "Любая" : String(len);
            btn.setAttribute("aria-label", len === RANDOM_LENGTH ?
                "Любая длина, каждый раз случайная" :
                `${len} ${plural(len, ["буква", "буквы", "букв"])}`);
            btn.addEventListener("click", () => rememberSettings({
                wordLength: len
            }));
            picker.appendChild(btn);
        });
    }
    setupLengthPicker();
    renderChosen();

    function isKnownWord(n) {
        return DICTIONARY.indexOf(n) !== -1;
    }

    function randomWord(len) {
        const list = ANSWERS.filter(w => w.length === len);
        if (!list.length) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    function pickSoloAnswer(len, streak) {
        const tiers = ANSWER_TIERS && ANSWER_TIERS[String(len)];
        let list;

        if (tiers) {
            const easy = tiers.easy || [];
            const medium = tiers.medium || [];
            const hard = tiers.hard || [];

            // Пороги перехода:
            // серия 0–4   → easy
            // серия 5–11  → medium
            // серия 12+   → hard
            const EASY_UNTIL = 6;
            const MEDIUM_UNTIL = 12;

            let pool;
            if (streak < EASY_UNTIL) pool = easy;
            else if (streak < MEDIUM_UNTIL) pool = medium;
            else pool = hard;

            // Плавный переход: за один шаг до смены уровня
            // иногда подкидываем слово следующего уровня (25%)
            const r = Math.random();
            if (streak === EASY_UNTIL - 1 && medium.length && r < 0.25) pool = medium;
            else if (streak === MEDIUM_UNTIL - 1 && hard.length && r < 0.25) pool = hard;

            // Если выбранный уровень пуст — берём любой непустой
            if (!pool.length) {
                pool = easy.length ? easy : (medium.length ? medium : hard);
            }

            list = pool.length ? pool : ANSWERS.filter(w => w.length === len);
        } else {
            // fallback, если words.js ещё без уровней
            list = ANSWERS.filter(w => w.length === len);
        }

        if (!list || !list.length) return null;

        // Не повторяем слово, которое только что было
        if (solo.lastWord && list.length > 1) {
            const filtered = list.filter(w => w !== solo.lastWord);
            if (filtered.length) list = filtered;
        }

        return list[Math.floor(Math.random() * list.length)];
    }

    /* =====================================================================
       Утилиты
       ===================================================================== */
    const shared = window.WordleShared || {};

    function normalize(s) {
        if (shared.normalize) return shared.normalize(s);
        return String(s || "").toLowerCase().replace(/ё/g, "е").trim();
    }

    function plural(n, forms) {
        const mod10 = n % 10,
            mod100 = n % 100;
        if (mod10 === 1 && mod100 !== 11) return forms[0];
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
        return forms[2];
    }

    /* =====================================================================
     Статистика solo в localStorage
     ===================================================================== */
    const SOLO_STATS_KEY = "wordle-solo-stats-v1";
    const HINT_EVERY = 3; // подсказка за каждые столько побед подряд
    const HINT_MAX = 3;

    const soloStats = (() => {
        const DEFAULT = {
            streak: 0,
            bestStreak: 0,
            totalWins: 0,
            totalGames: 0,
            lastBrokenStreak: 0,
            recordBroken: false,
            hints: 0,
            hintEarned: false // последняя победа принесла подсказку
        };

        function load() {
            try {
                const raw = localStorage.getItem(SOLO_STATS_KEY);
                if (!raw) return {
                    ...DEFAULT
                };
                const d = JSON.parse(raw) || {};
                const streak = Math.max(0, Number(d.streak) || 0);
                return {
                    streak,
                    bestStreak: Math.max(0, Number(d.bestStreak) || 0),
                    totalWins: Math.max(0, Number(d.totalWins) || 0),
                    totalGames: Math.max(0, Number(d.totalGames) || 0),
                    lastBrokenStreak: Math.max(0, Number(d.lastBrokenStreak) || 0),
                    recordBroken: !!d.recordBroken,
                    // Серия, набранная до появления подсказок, тоже считается
                    hints: Math.min(HINT_MAX, d.hints === undefined ? Math.floor(streak / HINT_EVERY) : Math.max(0, Number(d.hints) || 0)),
                    hintEarned: !!d.hintEarned
                };
            } catch (e) {
                return {
                    ...DEFAULT
                };
            }
        }

        function save(d) {
            try {
                localStorage.setItem(SOLO_STATS_KEY, JSON.stringify(d));
            } catch (e) {}
        }

        let data = load();

        return {
            get streak() {
                return data.streak;
            },
            get bestStreak() {
                return data.bestStreak;
            },
            get totalWins() {
                return data.totalWins;
            },
            get totalGames() {
                return data.totalGames;
            },
            get lastBrokenStreak() {
                return data.lastBrokenStreak;
            },
            get recordBroken() {
                return !!data.recordBroken;
            },
            get hints() {
                return data.hints;
            },
            get hintEarned() {
                return data.hintEarned;
            },
            spendHint() {
                data.hints = Math.max(0, data.hints - 1);
                save(data);
            },

            addWin() {
                const prevBest = data.bestStreak;
                data.streak += 1;
                data.totalGames += 1;
                data.totalWins += 1;
                data.lastBrokenStreak = 0;
                data.hintEarned = data.streak % HINT_EVERY === 0 && data.hints < HINT_MAX;
                if (data.hintEarned) data.hints++;

                if (data.streak > prevBest) {
                    data.bestStreak = data.streak;
                    data.recordBroken = true;
                } else {
                    data.recordBroken = false;
                }

                save(data);
            },

            addLoss() {
                data.lastBrokenStreak = data.streak;
                data.streak = 0;
                data.recordBroken = false;
                data.totalGames += 1;
                save(data);
            }
        };
    })();

    function renderSoloStatsLine() {
        if (soloStats.totalGames) soloStatsLine.textContent = `Серия ${soloStats.streak}, рекорд ${soloStats.bestStreak}`;
    }

    function evaluate(guess, answer) {
        if (!shared.evaluate) throw new Error("evaluate.js не загрузился");
        return shared.evaluate(guess, answer);
    }

    function saveSession() {
        if (state.mode !== "network") return;
        if (!state.roomId || !state.token) return;
        sessionStorage.setItem("wordle-room", state.roomId);
        sessionStorage.setItem("wordle-token", state.token);
        try {
            localStorage.setItem(SEAT_KEY, JSON.stringify([state.roomId, state.token]));
        } catch (e) {}
    }

    // Место помнит и закрытая вкладка: по той же ссылке игрок вернётся на него, а не займёт второе
    const SEAT_KEY = "wordle-seat-v1";
    function savedSeat(code) {
        try {
            const [room, token] = JSON.parse(localStorage.getItem(SEAT_KEY)) || [];
            return room === code ? token : null;
        } catch (e) {
            return null;
        }
    }

    function clearSession() {
        try {
            if (savedSeat(sessionStorage.getItem("wordle-room"))) localStorage.removeItem(SEAT_KEY);
        } catch (e) {}
        sessionStorage.removeItem("wordle-room");
        sessionStorage.removeItem("wordle-token");
    }

    /* =====================================================================
     Сохранение локальной игры между перезагрузками и вкладками
     ===================================================================== */
    const LOCAL_STATE_KEY = "wordle-local-state-v1";

    function saveLocalState() {
        if (state.mode !== "local") return;
        try {
            if (state.gameMode === "solo") {
                localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({
                    gameMode: "solo",
                    solo
                }));
            } else if (state.gameMode === "turn") {
                localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({
                    gameMode: "turn",
                    hotseat
                }));
            }
        } catch (e) {}
    }

    function clearLocalState() {
        try {
            localStorage.removeItem(LOCAL_STATE_KEY);
        } catch (e) {}
    }

    function restoreLocalState() {
        try {
            const raw = localStorage.getItem(LOCAL_STATE_KEY);
            if (!raw) return false;
            const saved = JSON.parse(raw);
            if (!saved || !saved.gameMode) return false;

            if (saved.gameMode === "solo" && saved.solo && DICTIONARY.length) {
                if (!saved.solo.secret || !saved.solo.wordLength) {
                    clearLocalState();
                    return false;
                }
                Object.assign(solo, {
                    phase: saved.solo.phase || "playing",
                    round: saved.solo.round || 1,
                    secret: saved.solo.secret,
                    wordLength: saved.solo.wordLength,
                    guesses: Array.isArray(saved.solo.guesses) ? saved.solo.guesses : [],
                    maxTries: saved.solo.maxTries || 6,
                    lastWord: saved.solo.lastWord || null,
                    opened: saved.solo.opened || {},
                    words: saved.solo.words || 0
                });
                state.mode = "local";
                state.gameMode = "solo";
                state.roomId = null;
                state.role = null;
                state.token = null;
                state.disconnectedOpponent = false;
                state.current = "";
                state.animatedGuessCount = solo.guesses.length;
                resetKeyboard();
                soloApply();
                return true;
            }

            if (saved.gameMode === "turn" && saved.hotseat && DICTIONARY.length) {
                Object.assign(hotseat, {
                    phase: saved.hotseat.phase || "setting",
                    setter: saved.hotseat.setter || "p1",
                    round: saved.hotseat.round || 1,
                    secret: saved.hotseat.secret || null,
                    wordLength: saved.hotseat.wordLength || 0,
                    guesses: Array.isArray(saved.hotseat.guesses) ? saved.hotseat.guesses : [],
                    maxTries: saved.hotseat.maxTries || 6,
                    score: saved.hotseat.score || {
                        p1: 0,
                        p2: 0
                    },
                    words: saved.hotseat.words || 0
                });
                state.mode = "local";
                state.gameMode = "turn";
                state.roomId = null;
                state.role = null;
                state.token = null;
                state.disconnectedOpponent = false;
                state.current = "";
                state.animatedGuessCount = hotseat.guesses.length;
                resetKeyboard();
                hotseatApply();
                return true;
            }
        } catch (e) {
            console.warn("restoreLocalState failed", e);
        }
        return false;
    }

    /* =====================================================================
       Экраны
       ===================================================================== */
    const SCREEN_FADE_OUT_MS = 150; // совпадает с длительностью анимации screen-out в design.css

    let screenTarget = "landing"; // экран, который показан или вот-вот появится
    let screenTimer = null;

    function computeScreen() {
        if (state.mode === "menu") return state.menu;

        if (state.mode === "local") {
            switch (state.serverState) {
                case "setting":
                    return "setup";
                case "pass":
                    return "local-pass";
                case "playing":
                case "won":
                case "lost":
                    return "game";
            }
            return "landing";
        }

        if (state.gameMode === "race") {
            switch (state.serverState) {
                case "waiting":
                case "ready":
                    return "lobby";
                case "playing":
                case "finished":
                    return "game";
            }
        } else {
            switch (state.serverState) {
                case "waiting":
                    return "lobby";
                case "setting":
                    return state.isSetter ? "setup" : "waiting-setup";
                case "playing":
                case "won":
                case "lost":
                    return "game";
            }
        }
        return "landing";
    }

    function setScreen(target) {
        if (target === screenTarget) return;

        const from = appEl.dataset.screen;
        const fromEl = appEl.querySelector(".s-" + from);

        clearTimeout(screenTimer);
        screenTimer = null;
        screenTarget = target;
        if (fromEl) fromEl.classList.remove("is-leaving");

        // Размеры доски можно измерить, только когда игровой экран уже показан
        const show = () => {
            const changed = appEl.dataset.screen !== target;
            appEl.dataset.screen = target;
            if (changed) appEl.querySelectorAll(".s-" + target + " .body, .s-landing").forEach(node => node.scrollTop = 0);
            renderHead();
            if (target === "game" && inGameState()) renderGame();
            fun("wake");
        };

        // Возврат назад, пока экран ещё гаснет, — просто оставляем его
        if (target === from || !fromEl) {
            show();
            return;
        }

        // Текущий экран плавно гаснет, и только потом сменяется data-screen —
        // новый экран появляется уже с анимацией появления (см. design.css)
        fromEl.classList.add("is-leaving");
        screenTimer = setTimeout(() => {
            show();
            fromEl.classList.remove("is-leaving");
            screenTimer = null;
        }, SCREEN_FADE_OUT_MS);
    }

    function updateScreen() {
        setScreen(computeScreen());
        if (!inGameState()) renderSidePanels();
    }

    function inGameState() {
        return state.mode !== "menu" && ["playing", "won", "lost", "finished"].includes(state.serverState);
    }

    // Раунд закончен и последний ряд уже открылся
    function isRoundOver() {
        return inGameState() && state.serverState !== "playing" && state.revealRow < 0;
    }

    function isNetworkSetter() {
        return state.mode === "network" && state.gameMode === "turn" && state.isSetter;
    }

    /* =====================================================================
       Лица и шапка
       ===================================================================== */
    // Клетка с первой буквой имени: своя белая, чужая жёлтая. Размер задаёт --a в design.css
    function letterFace(name, mine) {
        const node = el("span", "face letter" + (mine ? " mine" : ""), ([...String(name).trim()][0] || "?").toUpperCase());
        node.setAttribute("aria-hidden", "true");
        return node;
    }

    // Лицо игрока соревнования: у бота портрет
    function face(p) {
        return p.bot ? window.WordleBots.face(p.bot) : letterFace(p.name || p.number, p.id === state.role);
    }

    // Лица двоих в игре «Загадать другу»: сначала своё
    function pairFaces() {
        return state.mode === "local" ? [letterFace("1", true), letterFace("2")] :
            [letterFace(nameInput.value, true), letterFace(rivalName())];
    }

    // Что стоит в шапке на экране, который виден сейчас
    function renderHead() {
        const screen = appEl.dataset.screen, home = screen === "landing" || screen === "invite";
        helpBtn.hidden = !home;
        backBtn.hidden = home;
        whoBtn.hidden = screen !== "landing";
        roundBadgeEl.hidden = home;
        const name = nameInput.value.trim() || "Имя";
        byId("whoFace").replaceChildren(letterFace(name, true));
        byId("whoName").textContent = name;
        whoBtn.setAttribute("aria-label", `Ваше имя: ${name}. Поменять`);
        if (screen !== "game") raceTimerEl.hidden = true;
        if (home) return;
        roundBadgeEl.removeAttribute("aria-label");
        roundBadgeEl.removeAttribute("role");
        if (screen === "game") renderRoundBadge();
        else if (screen === "awards") roundBadgeEl.textContent = "Достижения";
        else if (screen === "lobby") roundBadgeEl.textContent = state.gameMode === "race" ? "Соревнование" : "Загадать другу";
        else if (screen === "local-pass") roundBadgeEl.textContent = `Раунд ${state.round}`;
        else renderDuelScore();
    }

    /* =====================================================================
       Доска
       ===================================================================== */
    function canType() {
        if (state.serverState !== "playing") return false;
        if (state.busy) return false;
        if (state.mode === "network" && !socket.connected) return false;
        if (state.mode === "network" && state.gameMode === "race") {
            return !state.myFinished;
        }
        return !state.isSetter;
    }

    // Дебаф, который держится до следующей попытки: краб или чёрная дыра
    function cursed(kind) {
        return state.mode === "network" && state.serverState === "playing" && !state.isSetter && !state.myFinished &&
            !!state.my && (state.my.curses || []).includes(kind);
    }

    function renderBoard() {
        if (!state.wordLength) {
            boardEl.innerHTML = "";
            return;
        }
        const n = state.wordLength;
        layoutEl.style.setProperty("--n", n); // размер клетки считает design.css
        // Клетки обновляем на месте: пересоздание обрывало бы переворот букв
        const shape = `${n}x${state.maxTries}`;
        if (boardEl.dataset.shape !== shape) {
            boardEl.dataset.shape = shape;
            boardEl.innerHTML = "";
            for (let r = 0; r < state.maxTries; r++) {
                const rowEl = document.createElement("div");
                rowEl.className = "row";
                rowEl.style.gridTemplateColumns = `repeat(${n}, var(--tile))`;
                for (let c = 0; c < n; c++) {
                    const tile = document.createElement("div");
                    tile.className = "tile";
                    rowEl.appendChild(tile);
                }
                boardEl.appendChild(rowEl);
            }
        }

        const editableRow = canType() ? state.guesses.length : -1;
        // Слово набрано целиком — подсвечиваем «Ввод»
        const enterKey = keyboardEl.querySelector(".key-enter");
        enterKey.classList.toggle("ready", canType() && state.current.length === n);
        // Угаданные места просвечивают в строке ввода, пока там нет своей буквы
        const hints = [];
        visibleGuesses().forEach(g => g.result.forEach((mark, i) => {
            if (mark === "correct") hints[i] = g.guess[i];
        }));
        Object.assign(hints, state.known.letters);
        const shift = cursed("crab") ? n - state.current.length : 0; // краб: слово печатается с конца
        for (let r = 0; r < state.maxTries; r++) {
            const rowEl = boardEl.children[r];
            const g = state.guesses[r];
            const revealing = r === state.revealRow;
            rowEl.classList.toggle("active", r === editableRow);
            rowEl.classList.toggle("gifted", !!g && !!g.by);
            for (let c = 0; c < n; c++) {
                const tile = rowEl.children[c];
                const ch = g ? g.guess[c] : r === editableRow ? state.current[c - shift] || "" : "";
                if (ch && !g && tile.textContent !== ch) replayClass(tile, "pop");
                tile.textContent = ch;
                tile.classList.toggle("crab", r === editableRow && c === shift - 1);
                if (r === editableRow && !ch && hints[c]) tile.dataset.hint = hints[c];
                else delete tile.dataset.hint;
                if (revealing) continue; // цвета по одному открывает revealLastRow
                tile.classList.toggle("filled", !!ch && !g);
                ["correct", "present", "absent"].forEach(mark => {
                    tile.classList.toggle(mark, !!g && g.result[c] === mark);
                });
            }
        }
    }

    function replayClass(node, name) {
        node.classList.remove(name);
        void node.offsetWidth;
        node.classList.add(name);
        node.addEventListener("animationend", function done(e) {
            if (e.target !== node) return; // закончила клетка внутри, а не сам узел
            node.classList.remove(name);
            node.removeEventListener("animationend", done);
        });
    }

    function prefersReducedMotion() {
        return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    let revealToken = 0;
    let raceWinPending = false; // победа в раунде гонки ждёт конца анимации
    let roundEnd = null; // итог раунда для мультика, тоже ждёт конца анимации

    // Приколы живут отдельно в fun/ — без них игра работает как обычно
    function fun(name, data) {
        if (window.WordleFun) window.WordleFun.on(name, data);
    }

    function amHost() {
        return state.gameMode === "race" ? state.role === state.hostId : state.role === "host";
    }

    /* Тайный режим хохотушек. Хост в любой момент дописывает к адресу ?urag=on
       (или #urag=on, тогда без перезагрузки) — и приколы включаются у всей комнаты.
       urag=off выключает всё. Вне комнаты urag=hard включает «Жесть» себе. У остальных игроков параметр ничего не делает. */
    const URAG_VALUES = ["on", "hard", "off"];
    const URAG_KEY = "wordle-urag"; // ждёт, пока игрок окажется хостом комнаты

    function readUrag() {
        const url = new URL(window.location.href);
        const hash = new URLSearchParams(url.hash.slice(1));
        const value = [hash, url.searchParams].map(q => (q.get("urag") || q.get("ugar") || "").toLowerCase())
            .find(v => URAG_VALUES.includes(v));
        if (!value) return;
        try {
            sessionStorage.setItem(URAG_KEY, value);
        } catch (e) {}
        // Прячем: адрес могут увидеть или скопировать другие игроки
        if (URAG_VALUES.includes((hash.get("urag") || hash.get("ugar") || "").toLowerCase())) url.hash = "";
        ["urag", "ugar"].forEach(name => {
            if (URAG_VALUES.includes((url.searchParams.get(name) || "").toLowerCase())) url.searchParams.delete(name);
        });
        history.replaceState(null, "", url.pathname + url.search + url.hash);
        // Вне комнаты «Жесть» включает себе сам игрок
        if (state.mode !== "network" && !sessionStorage.getItem("wordle-room")) fun("own", value);
    }

    function applyUrag() {
        let value = null;
        try {
            value = sessionStorage.getItem(URAG_KEY);
        } catch (e) {}
        if (!value || state.mode !== "network" || !state.roomId || !amHost() || !socket.connected) return;
        sessionStorage.removeItem(URAG_KEY);
        socket.emit("set-fun-mode", {
            on: value !== "off"
        }, () => {});
    }

    // В сетевой комнате приколами управляет хост, вне комнаты — каждый сам
    function syncFunRoom() {
        fun("room", state.mode === "network" ? {
            on: state.funMode,
            cards: state.cards,
            host: amHost(),
            prank: kind => socket.emit("prank", {
                kind
            }, () => {})
        } : null);
        applyUrag();
    }

    // Что видит летающая голова
    function funView() {
        return {
            board: boardEl,
            on: appEl.dataset.screen === "game" && inGameState() && !!state.wordLength,
            over: isRoundOver() || (state.gameMode === "race" && state.myFinished && state.revealRow < 0),
            row: state.guesses.length,
            caret: cursed("crab") ? Math.max(0, state.wordLength - 1 - state.current.length) : state.current.length,
            n: state.wordLength,
            tries: state.maxTries,
            typing: canType(),
            letter: e => normalize(typedLetter(e))
        };
    }

    // Подробности раунда, которые нужны только достижениям
    function forAwards(last) {
        const race = state.gameMode === "race", local = state.mode === "local", solo_ = state.gameMode === "solo";
        const first = state.guesses[0], me = state.players.find(p => p.id === state.role), wins = state.roundHistory.map(h => h.winner);
        return {
            online: !local,
            hotseat: local && !solo_,
            length: state.wordLength,
            gifted: !!last && !!last.by,
            ash: !!first && first.result.every(mark => mark === "absent"),
            helped: solo_ ? !!solo.words || Object.keys(solo.opened).length > 0 : netWords > 0 || Object.keys(state.known.letters || {}).length > 0,
            streak: solo_ && state.serverState === "won" ? soloStats.streak : 0,
            time: race && me ? (lastRoundResult(me) || {}).time ?? null : null,
            took: race && state.winner === state.role,
            matchOver: race && state.matchOver,
            players: people().length, // боты достижений за победу над людьми не дают
            sweep: !!me && me.score === state.totalRounds,
            comeback: wins.slice(0, 2).every(id => id !== state.role && id !== "draw")
        };
    }

    function award(name, data) {
        if (window.WordleAwards) window.WordleAwards.on(name, data);
    }

    function describeRoundEnd() {
        const race = state.gameMode === "race";
        const last = state.guesses[state.guesses.length - 1];
        const solved = !!last && last.result.every(mark => mark === "correct");
        const match = race && state.matchOver, draw = race && !match && state.winner === "draw";
        const setter = isNetworkSetter(); // загадавший выигрывает, если слово не угадали
        const rivals = opponents(); // в мультике виден победитель, а если победил я — кто-то из соперников
        const rival = rivals.find(p => match ? state.matchWinners.includes(p.id) : p.id === state.winner) || rivals.find(p => !p.left);
        return {
            setter,
            solved, // последнее слово угадано самим игроком
            ...forAwards(last),
            race,
            won: setter ? state.serverState === "lost" : match ? state.matchWinners.includes(state.role) : race ? state.winner === state.role : state.serverState === "won",
            draw, // слово не угадал никто: мультику нельзя показывать довольного соперника
            beaten: race && !draw && !!state.winner && state.winner !== state.role,
            match: match && state.matchWinners.length === 1, // при ничьей в матче чемпиона нет
            tries: state.guesses.length,
            maxTries: state.maxTries,
            word: state.secret || (solved ? last.guess : ""),
            rival: rival && rival.name || ""
        };
    }

    function finishRound() {
        const end = roundEnd;
        roundEnd = null;
        if (!end) return;
        fun("end", end);
        award("round", end);
    }

    // keepFun — раунд продолжается: доска поменялась картой, а идущий дебаф остаётся
    function cancelReveal(keepFun) {
        revealToken++;
        state.revealRow = -1;
        raceWinPending = false;
        roundEnd = null;
        if (!keepFun) fun("stop");
    }

    function revealLastRow() {
        const token = ++revealToken;
        const rowEl = boardEl.children[state.revealRow];
        const last = state.guesses[state.revealRow];
        const reduced = prefersReducedMotion();
        const step = reduced ? 0 : 180;
        const later = (fn, ms) => setTimeout(() => {
            if (token === revealToken) fn();
        }, ms);

        last.result.forEach((mark, i) => {
            const tile = rowEl.children[i];
            later(() => {
                if (!reduced) replayClass(tile, "flip");
                later(() => {
                    tile.classList.remove("filled");
                    tile.classList.add(mark);
                    fun("tile", {
                        el: tile,
                        mark,
                        greens: last.result.slice(0, i).filter(m => m === "correct").length
                    });
                }, reduced ? 0 : 150);
            }, i * step);
        });

        later(() => {
            state.revealRow = -1;
            updateKeysFromHistory();
            renderGame();
            if (last.result.every(mark => mark === "correct")) celebrateRow(rowEl);
            if (raceWinPending) celebrateRaceWin();
            fun("row", {
                guess: last.guess,
                result: last.result,
                el: rowEl,
                over: isRoundOver(),
                done: state.gameMode === "race" && state.myFinished
            });
            finishRound();
        }, reduced ? 0 : (last.result.length - 1) * step + 340);
    }

    // В гонке угаданное слово ещё не победа — конфетти только победителю раунда
    function celebrateRow(rowEl) {
        if (prefersReducedMotion()) return;
        Array.from(rowEl.children).forEach((tile, i) => {
            setTimeout(() => replayClass(tile, "win-bounce"), i * 70);
        });
        if (state.gameMode !== "race" && !isNetworkSetter()) burstConfetti();
    }

    function celebrateRaceWin() {
        raceWinPending = false;
        if (!prefersReducedMotion()) burstConfetti();
    }

    function burstConfetti() {
        let layer = document.getElementById("fxLayer");
        if (!layer) {
            layer = document.createElement("div");
            layer.id = "fxLayer";
            layer.className = "fx-layer";
            layer.setAttribute("aria-hidden", "true");
            document.body.appendChild(layer);
        }
        layer.innerHTML = "";
        const colors = ["#69b265", "#dcb64c", "#eff2ec", "#93cf8e", "#f0d27a"];
        for (let i = 0; i < 64; i++) {
            const piece = document.createElement("span");
            piece.className = "fx-confetti";
            piece.style.left = (8 + Math.random() * 84) + "%";
            piece.style.top = (6 + Math.random() * 18) + "%";
            piece.style.background = colors[i % colors.length];
            piece.style.animationDelay = (Math.random() * 0.18) + "s";
            piece.style.setProperty("--dx", (Math.random() * 220 - 110) + "px");
            piece.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
            layer.appendChild(piece);
        }
        setTimeout(() => {
            layer.innerHTML = "";
        }, 2200);
    }

    // Без ряда, который ещё переворачивается, — чтобы не подсказать раньше времени
    function visibleGuesses() {
        return state.revealRow < 0 ? state.guesses : state.guesses.slice(0, state.revealRow);
    }

    function updateKeysFromHistory() {
        visibleGuesses().forEach(g => {
            for (let i = 0; i < g.guess.length; i++) updateKey(g.guess[i], g.result[i]);
        });
        const { letters = {}, has = [], gone = [] } = state.known;
        Object.values(letters).forEach(ch => updateKey(ch, "correct"));
        has.forEach(ch => updateKey(ch, "present"));
        gone.forEach(ch => updateKey(ch, "absent"));
    }

    /* =====================================================================
       Клавиатура
       ===================================================================== */
    // keys — куда сложить кнопки букв: буква → кнопка
    function buildKeyboard(box, onKey, keys = {}) {
        KB_LAYOUT.forEach(rowKeys => {
            const rowEl = document.createElement("div");
            rowEl.className = "kb-row";
            rowKeys.forEach(k => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "key";
                if (k === "enter") {
                    btn.classList.add("wide", "key-enter");
                    btn.textContent = "Ввод";
                    btn.dataset.key = "enter";
                } else if (k === "back") {
                    btn.classList.add("wide", "key-back");
                    btn.setAttribute("aria-label", "Стереть букву");
                    btn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8.5L3 12z"/><path d="m11 9.5 5 5m0-5-5 5"/></svg>';
                    btn.dataset.key = "back";
                } else {
                    btn.textContent = k;
                    btn.dataset.key = k;
                    keys[k] = btn;
                }
                btn.addEventListener("click", () => onKey(k));
                rowEl.appendChild(btn);
            });
            box.appendChild(rowEl);
        });
    }

    buildKeyboard(keyboardEl, handleKey, state.keyEls);
    buildKeyboard(setupKeyboardEl, typeSecret);

    function refreshKeyboardDisabled() {
        const enabled = canType();
        keyboardEl.querySelectorAll(".key").forEach(btn => {
            btn.disabled = !enabled;
        });
        // На время отправки слова и переворота букв клавиатуру не гасим
        keyboardEl.classList.toggle("dimmed", !enabled && !state.busy && state.revealRow < 0);
    }

    function resetKeyboard() {
        keyboardEl.querySelectorAll(".key").forEach(btn => {
            btn.classList.remove("absent", "present", "correct");
            delete btn.dataset.state;
        });
    }

    function updateKey(letter, res) {
        const el = state.keyEls[letter];
        if (!el) return;
        const prev = el.dataset.state;
        if (prev && STATE_RANK[prev] >= STATE_RANK[res]) return;
        el.dataset.state = res;
        el.classList.remove("absent", "present", "correct");
        el.classList.add(res);
    }

    /* =====================================================================
       Кнопки помощи: подходящее слово, буква за серию, карты
       ===================================================================== */
    const WORDS_PER_ROUND = 1;
    const WORDS_KEY = "wordle-words-used"; // комната и сколько раз нажали: переживает перезагрузку
    let netWords = 0;

    function setNetWords(n) {
        netWords = n;
        try {
            sessionStorage.setItem(WORDS_KEY, `${state.roomId}:${state.round}:${n}`);
        } catch (e) {}
    }

    function loadNetWords() {
        try {
            const [room, round, n] = (sessionStorage.getItem(WORDS_KEY) || "").split(":");
            netWords = room === state.roomId && Number(round) === state.round ? Number(n) || 0 : 0;
        } catch (e) {}
    }

    function wordsLeft() {
        const used = state.mode === "network" ? netWords : state.gameMode === "solo" ? solo.words : hotseat.words;
        return Math.max(0, WORDS_PER_ROUND - used);
    }

    // Слово из словаря, которое не спорит ни с одним открытым цветом
    function suggestWord() {
        const known = {
            guesses: visibleGuesses(),
            ...state.known
        };
        for (const list of [ANSWERS, DICTIONARY]) {
            const good = list.filter(w => w.length === state.wordLength && shared.fits(w, known));
            if (good.length) return good[Math.floor(Math.random() * good.length)];
        }
        return null;
    }

    function useWord() {
        if (!canType() || state.revealRow >= 0 || !wordsLeft()) return;
        const word = suggestWord();
        if (!word) {
            note("Подходящих слов в словаре нет");
            return;
        }
        if (state.mode === "network") setNetWords(netWords + 1);
        else if (state.gameMode === "solo") solo.words++;
        else hotseat.words++;
        state.current = word;
        renderBoard();
        renderTools();
        saveLocalState();
        fun("key", word[word.length - 1]);
    }

    // Буква за серию побед: только против бота
    function useStreakHint() {
        if (state.gameMode !== "solo" || !canType() || state.revealRow >= 0 || !soloStats.hints) return;
        const shut = [...solo.secret].map((_, i) => i)
            .filter(i => !(i in solo.opened) && !solo.guesses.some(g => g.result[i] === "correct"));
        if (!shut.length) {
            note("Все буквы уже открыты");
            return;
        }
        const place = shut[Math.floor(Math.random() * shut.length)];
        solo.opened[place] = solo.secret[place];
        soloStats.spendHint();
        soloApply();
        showOpened(place, solo.secret[place]);
    }

    function showOpened(place, letter, luck = "") {
        const row = boardEl.children[state.guesses.length];
        if (row && !prefersReducedMotion()) replayClass(row.children[place], "flip");
        note(`${luck}${place + 1}-я буква: «${letter.toUpperCase()}»`);
    }

    // Недоступная кнопка остаётся живой для подсказки: из неё видно, почему нажать нельзя
    function tool(sign, label, count, about, onClick) {
        const b = el("button", "tool help");
        b.type = "button";
        b.setAttribute("aria-disabled", String(!count || !canType()));
        b.append(el("i", "tile " + (sign === "?" ? "filled" : "correct"), sign), el("span", "", label), ...(count ? [el("b", "", count)] : []));
        b.addEventListener("click", onClick);
        return tip(b, about);
    }

    const cardsUi = window.WordleCards && window.WordleCards.hand({
        box: toolsEl,
        charging: () => state.isSetter ?
            "Чем меньше букв соперник откроет за попытку, тем больше заряда достанется вам" :
            "Новая жёлтая буква даёт 0,5, новая зелёная 1, попавший в вас дебаф 0,5" +
            (state.gameMode === "race" ? ". Победа в раунде заряжает полностью, проигрыш даёт 1" : ""),
        // Карты летают над доской, а на широком экране ещё и за её краями
        field: () => {
            const app = appEl.getBoundingClientRect(), beyond = Math.max(0, Math.min(90, app.left - 8));
            return {
                left: app.left - beyond,
                right: app.right + beyond,
                top: boardEl.getBoundingClientRect().top,
                bottom: toolsEl.getBoundingClientRect().top - 8
            };
        },
        // Без анимации карты стоят по бокам доски, а где тесно — под сообщением
        // или на самой доске, но не на строке ввода
        spots: (w, h) => {
            const board = boardEl.getBoundingClientRect(), text = messageEl.getBoundingClientRect(), gap = 8;
            const x = (board.left + board.right) / 2, y = (board.top + board.bottom) / 2;
            if (board.left >= w + gap * 2) return [[board.left - gap - w / 2, y], [board.right + gap + w / 2, y]];
            const row = boardEl.querySelector(".row.active");
            if (sidewaysQuery.matches) { // там, где на доске нет строки ввода
                const low = !row || row.getBoundingClientRect().bottom < y, side = low ? board.bottom - h / 2 : board.top + h / 2;
                return [[x - gap / 2 - w / 2, side], [x + gap / 2 + w / 2, side]];
            }
            let top = toolsEl.getBoundingClientRect().top - gap - h;
            if (top < text.bottom) top = text.top - gap - h;
            if (row && row.getBoundingClientRect().bottom > top && row.getBoundingClientRect().top < top + h) top = board.top;
            return [[x - gap - w / 2, top + h / 2], [x + gap + w / 2, top + h / 2]];
        },
        take: (drop, kind, done) => emitAck("catch-card", {
            drop,
            kind
        }, res => {
            done(!!res && !res.error);
            if (kind && res && !res.error) award("caught", { kind, tier: window.WordleCards.about(kind).tier });
        }),
        say: (what, info, node) => {
            messageLineEl.classList.toggle("flying", what === "fly"); // полоска под сообщением: сколько карты ещё полетают
            if (what === "fly") note(["Ловите одну из двух карт!", "Редкие карты! Ловите одну", "Легендарные! Ловите одну"][info.tier], 5600);
            else if (what === "caught") note(`Поймано: ${info.name}`);
            else note("Упустили обе: +½ деления");
            fun("cards", {
                what,
                node,
                tier: info ? info.tier : 0
            });
        },
        helps: () => canType() || (state.busy && !state.isSetter),
        word: () => !state.busy && state.current.length === state.wordLength ? state.current : "",
        seen: ch => !!state.keyEls[ch] && !!state.keyEls[ch].dataset.state,
        asking: on => keyboardEl.classList.toggle("asking", on),
        targets: kind => cardRivals().map(p => {
            const own = state.my.mask === p.id && (kind === "steal" || window.WordleCards.about(kind).bad); // подставленного бьём от себя
            const note = kind === "mask" ? "" : p.away ? "не в сети" : kind === "steal" ? (p.cards ? "" : "карт нет") :
                p.done ? "уже закончил" : kind === "gift" && p.tries > state.maxTries - GIFT_TRIES ? "мало попыток" : "";
            return {
                id: p.id,
                name: p.name,
                note: note || (own ? "от вашего имени" : p.row ? `${p.tries} из ${state.maxTries}` : ""),
                off: !!note,
                face: p.face,
                row: p.row || ""
            };
        }),
        play: (card, target, done) => emitAck("use-card", {
            card: card.id,
            ...(card.kind === "ask" ? { letter: target } : { target }),
            word: card.kind === "gift" ? state.current : undefined
        }, res => {
            done();
            if (!res || res.error) flash((res && res.error) || "Ошибка", "warn");
            else showPlayed(res);
        })
    });

    const GIFT_TRIES = 3; // как на сервере: столько попыток должно быть у соперника, чтобы подарить ему слово

    // Соперники одинаково для обоих сетевых режимов
    function cardRivals() {
        if (state.gameMode === "race") {
            return opponents().filter(p => !p.left).map(p => ({
                id: p.id,
                name: playerName(p),
                cards: p.cards,
                tries: p.tries,
                done: p.finished,
                away: !p.online,
                face: face(p),
                row: miniBoard(p.results.slice(-1), 1)
            }));
        }
        return [{
            id: state.role === "host" ? "guest" : "host",
            name: rivalName(),
            cards: state.opponentCards,
            done: !state.isSetter,
            away: state.disconnectedOpponent,
            face: letterFace(rivalName())
        }];
    }

    // Что сделал мой баф. О дебафе расскажет событие card: его видят все
    function showPlayed(res) {
        const list = (res.letters || []).map(ch => ch.toUpperCase()).join(" ");
        if (res.kind === "letter") showOpened(res.place, res.letter);
        else if (res.kind === "xray") note(`В слове есть буква «${res.letter.toUpperCase()}»`);
        else if (res.kind === "broom") note(`Нет букв: ${list}`);
        else if (res.kind === "shield") note("Щит поставлен");
        else if (res.kind === "bounce") note("Бумеранг наготове");
        else if (res.kind === "ask") note(`${res.yes ? "Буква" : "Буквы"} «${res.letter.toUpperCase()}» в слове ${res.yes ? "есть" : "нет"}`);
        else if (res.kind === "only") note(`Только из: ${list}`, 4500);
        else if (res.kind === "rewind") note(res.rows > 1 ? "Минус две последние попытки" : "Минус последняя попытка");
        else if (res.kind === "mask") note(`Вы под именем «${seatName(state.my.mask)}»`, 3600);
        else if (res.kind === "dice" && res.letter) showOpened(res.place, res.letter, "Повезло! ");
        else if (res.kind === "gift") {
            state.current = "";
            renderBoard();
        }
        else if (res.kind === "steal") note(`Ваша добыча: ${window.WordleCards.about(res.loot).name}`);
    }

    // В строку сообщения длинное имя не помещается вместе с исходом, а исход важнее
    function cardName(id) {
        const name = seatName(id);
        return wideQuery.matches || name.length <= 13 ? name : name.slice(0, 11).trim() + "…";
    }

    // Что сделала чья-то карта: { kind, from, to, outcome, victim }. own — карта моя, под каким бы именем ни прилетела
    function onCard(e) {
        if (!inGameState() || !window.WordleCards) return;
        const { about } = window.WordleCards, info = about(e.kind), me = state.role, who = cardName(e.from), card = `${info.icon} ${info.name}`;
        if (e.kind === "steal") {
            if (!e.own) note(`${who}: ${info.icon} кража${e.to === me ? " вашей карты" : ` у игрока ${cardName(e.to)}`}`);
        } else if (e.kind === "swap") {
            note(`${who} ↔ ${e.to === me ? "вы" : cardName(e.to)}: махнулись досками`, 3200);
        } else if (e.outcome === "lucky") {
            if (!e.own) note(`${who}: ${card}, повезло`);
        } else if (e.outcome === "unlucky") {
            const bad = about(e.what);
            const alone = e.victims.length === 1 && e.victims[0] === e.from, mine = e.victims.includes(me);
            tellCard(`${alone && e.own ? "" : `${who}: `}🎲 не повезло, ${alone ? "" : "всем "}${bad.icon} ${bad.name}`, 3600, mine && e.what);
            if (mine) suffer(e.what);
        } else {
            // Карта, которая бьёт по всем, несёт по записи на каждого; игроку важна его собственная
            const hits = e.hits || [e], mine = hits.find(h => h.victim === me) || hits.find(h => h.to === me) || hits[0];
            const end = {
                blocked: " · щит отбил",
                returned: " · бумеранг вернул"
            }[mine.outcome] || "";
            // Целились не в меня, а досталось многим: коротко, чем кончилось у каждого
            const tally = hits.length > 1 && mine.to !== me && [["hit", "попал"], ["blocked", "щит"], ["returned", "вернули"]]
                .map(([outcome, name]) => [name, hits.filter(h => h.outcome === outcome).length]).filter(([, n]) => n).map(([name, n]) => `${name} ${n}`).join(", ");
            tellCard(`${who} → ${mine.to === me ? "вам" : hits.length > 1 ? "всем" : cardName(mine.to)}: ${info.name}${tally ? ` · ${tally}` : end}`, 3200, mine.victim === me && e.kind,
                mine.to === me && mine.outcome !== "hit");
            if (e.own) {
                const count = hits.filter(h => h.outcome === "hit" && h.victim !== me).length;
                if (count) award("hit", count);
            } else if (mine.to === me && mine.outcome !== "hit") award(mine.outcome);
            if (mine.victim === me) suffer(e.kind);
            else if (mine.outcome === "blocked" && mine.to === me) fun("blocked");
            // Отвечает тот, чьим именем подписана карта: настоящего бросавшего бот не выдаст
            const seat = id => state.players.find(p => p.id === id), hurt = hits.map(h => seat(h.victim)).find(p => p && p.bot);
            if (mine.victim === me) botSays(seat(e.from), "attack");
            else if (hurt) botSays(hurt, "hurt");
        }
    }

    // «Обновление» притворяется настоящим: жертва узнаёт о карте, когда окно закроется, если раунд ещё идёт
    function tellCard(text, ms, mine, saved) {
        const tell = () => {
            note(text, ms, mine ? "hurt" : saved ? "saved" : "");
            if (mine) {
                const now = hurt = mine;
                renderGuards();
                setTimeout(() => {
                    if (hurt !== now) return;
                    hurt = null;
                    renderGuards();
                }, ms);
            }
            if ((mine || saved) && !prefersReducedMotion()) replayClass(boardEl, mine ? "hit" : "safe");
        };
        if (mine !== "update" || prefersReducedMotion()) return tell();
        const { roomId, round } = state;
        setTimeout(() => {
            if (state.roomId === roomId && state.round === round && state.serverState === "playing") tell();
        }, 6400);
    }

    // Дебаф достался мне
    function suffer(kind) {
        if (state.serverState !== "playing") return;
        award("suffered");
        if (kind === "hole" && !prefersReducedMotion()) darkenAt = Date.now() + 3700; // ряды пропадут, когда их засосёт
        darken();
        fun("debuff", kind);
    }

    // Чёрная дыра прячет ряды и цвета до следующей попытки. Немного ждём: о сценке скажет событие card
    let darkenAt = 0, darkenTimer = 0;

    function darken() {
        clearTimeout(darkenTimer);
        if (!cursed("hole")) {
            darkenAt = 0;
            document.body.classList.remove("void");
            return;
        }
        darkenAt = darkenAt || Date.now() + 250;
        darkenTimer = setTimeout(() => document.body.classList.add("void"), darkenAt - Date.now());
    }

    // Перемотка: буквы стёртых рядов с последней по первую улетают на свои клавиши
    function rewindRows(rows) {
        fun("rewind");
        if (prefersReducedMotion()) return;
        rows.flatMap(row => [...row.children]).reverse().forEach((tile, i) => {
            const key = state.keyEls[tile.textContent], from = tile.getBoundingClientRect(), copy = tile.cloneNode(true);
            if (!key || !from.width) return;
            const to = key.getBoundingClientRect();
            if (!to.width) { // клавиатуры на экране нет: у загадавшего буквы просто тают
                copy.classList.add("flown");
                copy.style.cssText = `--tile:${from.width}px;left:${from.left}px;top:${from.top}px`;
                document.body.append(copy);
                copy.animate([{ transform: "none" }, { transform: "translateY(-24px) scale(.6)", opacity: 0 }], { duration: 400, delay: i * 80, easing: "ease-in", fill: "both" });
                setTimeout(() => copy.remove(), 400 + i * 80);
                return;
            }
            const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
            copy.classList.add("flown");
            copy.style.cssText = `--tile:${from.width}px;left:${from.left}px;top:${from.top}px`;
            document.body.append(copy);
            copy.animate([
                { transform: "none" },
                { transform: "translateY(-12px) scale(1.1)", offset: .25 },
                { transform: `translate(${x}px, ${y}px) rotate(-360deg) scale(.5)`, opacity: .3 }
            ], { duration: 600, delay: i * 80, easing: "cubic-bezier(.45, 0, .3, 1)", fill: "both" });
            setTimeout(() => copy.remove(), 600 + i * 80);
        });
    }

    // «Махнёмся»: доска поворачивается, а на обороте уже чужая
    function turnBoard() {
        fun("swap");
        if (!prefersReducedMotion()) boardEl.animate([{ transform: "perspective(900px) rotateY(90deg)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2, .9, .3, 1)" });
    }

    let toolsKey = ""; // что нарисовано сейчас

    function renderTools() {
        const playing = inGameState() && state.serverState === "playing";
        const guessing = playing && !state.isSetter && !state.myFinished;
        const my = playing && state.mode === "network" && state.cards && cardsUi ? state.my : null;
        const left = wordsLeft(), solo = state.gameMode === "solo", hints = soloStats.hints;
        // Без нужды кнопки не пересоздаём: слетали бы фокус и подсказка
        const key = JSON.stringify([solo, state.isSetter, guessing && [left, hints, canType()], my && [my.hand, my.charge, !!my.drop]]);
        if (key !== toolsKey) {
            toolsKey = key;
            const nodes = [];
            if (guessing) {
                nodes.push(tool("?", my ? "Слово" : "Подсказать слово", left, {
                    title: "Подходящее слово",
                    text: "Впишет в строку слово, которое не спорит с открытыми цветами",
                    foot: left ? (solo ? "Один раз на каждое слово" : "Один раз за раунд") : (solo ? "На это слово уже потрачено" : "В этом раунде уже потрачено")
                }, useWord));
                if (solo) {
                    nodes.push(tool("А", "Открыть букву", hints, {
                        title: "Буква за серию",
                        text: "Откроет одну букву на своём месте",
                        foot: hints ? `Даётся за каждые ${HINT_EVERY} победы подряд` : `Угадайте ${HINT_EVERY} слова подряд, чтобы получить`
                    }, useStreakHint));
                }
            }
            if (my) nodes.push(...cardsUi.render(my));
            else if (cardsUi) cardsUi.reset();
            // Открытое окошко карты живёт рядом с кнопками, его не трогаем
            const at = [...toolsEl.querySelectorAll(".tool")].indexOf(document.activeElement);
            toolsEl.querySelectorAll(".tool").forEach(node => node.remove());
            toolsEl.prepend(...nodes);
            toolsEl.hidden = !nodes.length;
            toolsEl.classList.toggle("plain", !my); // без карт кнопки широкие, с подписью целиком
            if (at >= 0 && nodes[at]) nodes[at].focus({ preventScroll: true });
        }
        // Карты вылетают, когда открылся последний ряд
        if (my && appEl.dataset.screen === "game" && (state.revealRow < 0 || !my.drop)) cardsUi.fly(my.drop);
    }

    /* =====================================================================
       Ввод
       ===================================================================== */
    function handleKey(k, repeat = false) {
        if (cardsUi && cardsUi.asks(k)) return;
        if (!canType()) return;
        // Клавишу украли, съели или на ней спит кот
        if (window.WordleFun && window.WordleFun.eats(k, repeat)) return;
        typeKey(k);
        if (cardsUi) cardsUi.typed();
    }

    function typeKey(k) {
        if (k === "enter") {
            submitGuess();
        } else if (k === "back") {
            if (state.current.length > 0) {
                state.current = cursed("crab") ? state.current.slice(1) : state.current.slice(0, -1);
                renderBoard();
                fun("key", "back");
            }
        } else {
            if (state.current.length < state.wordLength) {
                state.current = cursed("crab") ? k + state.current : state.current + k;
                renderBoard();
                fun("key", k);
            }
        }
    }

    /* ---- Слово для друга: набирают на такой же клавиатуре, на экране — точки, пока не нажат «глаз» ---- */
    let secret = "", secretShown = false;

    function renderSecret() {
        secretTilesEl.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
            const ch = secret[i], tile = el("span", "tile" + (ch ? " filled" : i === secret.length ? " next" : ""), ch ? (secretShown ? ch : "•") : "");
            if (ch && setupError.textContent) tile.classList.add("wrong");
            return tile;
        }));
        secretTilesEl.setAttribute("aria-label", secretShown && secret ? `Ваше слово: ${secret}` : `Набрано букв: ${secret.length}`);
        toggleSecretBtn.setAttribute("aria-pressed", String(secretShown));
        setupKeyboardEl.querySelector(".key-enter").classList.toggle("ready", secret.length >= 4);
    }

    function clearSecret() {
        secret = "";
        secretShown = false;
        setupError.textContent = "";
    }

    function typeSecret(k) {
        if (setSecretBtn.disabled) return;
        if (k === "enter") return setSecretBtn.click();
        setupError.textContent = "";
        if (k === "back") secret = secret.slice(0, -1);
        else if (secret.length < 7) secret += normalize(k);
        fun("key", k);
        renderSecret();
    }

    function submitGuess() {
        if (state.current.length < state.wordLength) {
            flash("Слишком короткое слово", "warn");
            return;
        }

        if (state.mode === "local") {
            if (state.gameMode === "solo") soloGuess(state.current);
            else hotseatGuess(state.current);
            return;
        }

        state.busy = true;
        refreshKeyboardDisabled();

        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            state.busy = false;
            refreshKeyboardDisabled();
        };
        // Слово не принято. Пока ждали ответа, доску могли перерисовать без набранных букв: возвращаем их
        const back = () => {
            finish();
            if (state.mode !== "network") return;
            renderBoard();
            renderTools();
            if (cardsUi) cardsUi.typed();
        };
        const timer = setTimeout(back, 6000);

        socket.emit("guess", {
            word: state.current
        }, res => {
            // При успехе ряд заполнит state с сервера — он же очистит ввод
            if (!res || !res.error) return finish();
            back();
            flash(res.error, "warn");
        });
    }

    /* =====================================================================
       Режим «Друг с другом» на одном устройстве
       ===================================================================== */
    function startHotseat() {
        dropInvite();
        state.mode = "local";
        state.gameMode = "turn";
        state.role = null;
        state.roomId = null;
        state.token = null;
        state.disconnectedOpponent = false;
        state.animatedGuessCount = 0;
        state.current = "";
        resetKeyboard();

        hotseat.phase = "setting";
        hotseat.setter = "p1";
        hotseat.round = 1;
        hotseat.secret = null;
        hotseat.wordLength = 0;
        hotseat.guesses = [];
        hotseat.maxTries = 6;
        hotseat.score = {
            p1: 0,
            p2: 0
        };

        hotseatApply();
    }

    function hotseatApply() {
        applyServerState({
            state: hotseat.phase,
            mode: "turn",
            round: hotseat.round,
            wordLength: hotseat.wordLength,
            maxTries: hotseat.maxTries,
            guesses: hotseat.guesses,
            isSetter: hotseat.phase === "setting" || hotseat.phase === "pass",
            secret: hotseat.secret,
            hasHost: true,
            hasGuest: true,
            myScore: hotseat.setter === "p1" ? hotseat.score.p1 : hotseat.score.p2,
            opponentScore: hotseat.setter === "p1" ? hotseat.score.p2 : hotseat.score.p1
        });
    }

    function hotseatSetSecret(word) {
        hotseat.secret = word;
        hotseat.wordLength = word.length;
        hotseat.guesses = [];
        hotseat.words = 0;
        hotseat.phase = "pass";
        state.current = "";
        hotseatApply();
    }

    function hotseatPassDone() {
        if (hotseat.phase !== "pass") return;
        hotseat.phase = "playing";
        hotseatApply();
    }

    function hotseatGuess(word) {
        const n = normalize(word);
        if (n.length !== hotseat.wordLength) {
            flash("Слово должно быть из " + hotseat.wordLength + " букв", "warn");
            return;
        }
        if (!/^[а-я]+$/.test(n)) {
            flash("Только русские буквы", "warn");
            return;
        }
        if (hotseat.guesses.some(g => g.guess === n)) {
            flash("Это слово уже было", "warn");
            return;
        }

        const result = evaluate(n, hotseat.secret);
        hotseat.guesses.push({
            guess: n,
            result
        });
        state.current = "";

        if (n === hotseat.secret) {
            hotseat.phase = "won";
            const guesser = hotseat.setter === "p1" ? "p2" : "p1";
            hotseat.score[guesser]++;
        } else if (hotseat.guesses.length >= hotseat.maxTries) {
            hotseat.phase = "lost";
            hotseat.score[hotseat.setter]++;
        }

        hotseatApply();
    }

    function hotseatNextRound() {
        hotseat.setter = hotseat.setter === "p1" ? "p2" : "p1";
        hotseat.round++;
        hotseat.secret = null;
        hotseat.wordLength = 0;
        hotseat.guesses = [];
        hotseat.phase = "setting";
        state.current = "";
        resetKeyboard();
        hotseatApply();
    }

    /* =====================================================================
       Режим «Против бота»
       ===================================================================== */
    function startSolo() {
        dropInvite();
        state.mode = "local";
        state.gameMode = "solo";
        state.role = null;
        state.roomId = null;
        state.token = null;
        state.disconnectedOpponent = false;
        state.animatedGuessCount = 0;
        state.current = "";
        resetKeyboard();

        solo.round = soloStats.streak + 1;
        solo.maxTries = 6;
        solo.lastWord = null;
        soloNewWord();
        soloApply();
    }

    // Новое слово из словаря — без таймера, игрок думает сколько угодно
    function soloNewWord() {
        const len = chosen.wordLength === RANDOM_LENGTH ?
            WORD_LENGTHS[Math.floor(Math.random() * WORD_LENGTHS.length)] :
            chosen.wordLength;
        solo.wordLength = len;
        const w = pickSoloAnswer(len, soloStats.streak);

        if (!w) {
            // словарь не подошёл — не даём упасть
            solo.secret = null;
            solo.wordLength = 0;
            solo.guesses = [];
            solo.phase = "lost";
            return;
        }

        solo.secret = w;
        solo.lastWord = w;
        solo.guesses = [];
        solo.opened = {};
        solo.words = 0;
        solo.phase = "playing";
    }

    function soloApply() {
        applyServerState({
            state: solo.phase,
            mode: "solo",
            round: solo.round,
            wordLength: solo.wordLength,
            maxTries: solo.maxTries,
            guesses: solo.guesses,
            isSetter: false,
            secret: solo.secret,
            known: {
                letters: solo.opened
            },
            hasHost: true,
            hasGuest: true
        });
    }

    function soloGuess(word) {
        const n = normalize(word);
        if (!isKnownWord(n)) {
            flash("Такого слова нет в словаре", "warn");
            return;
        }
        if (solo.guesses.some(g => g.guess === n)) {
            flash("Это слово уже было", "warn");
            return;
        }

        const result = evaluate(n, solo.secret);
        solo.guesses.push({
            guess: n,
            result
        });
        state.current = "";

        if (n === solo.secret) solo.phase = "won";
        else if (solo.guesses.length >= solo.maxTries) solo.phase = "lost";

        soloApply();
    }

    function soloNextWord() {
        solo.round = soloStats.streak + 1;
        state.current = "";
        soloNewWord();
        soloApply();
    }

    /* =====================================================================
       Сообщения
       ===================================================================== */
    let flashTimer = null;
    let noteUntil = 0; // пока сообщение о карте на экране, счётчик попыток его не затирает

    // Строка одна: длинный текст (имя до 20 букв) чуть уменьшаем, а не обрываем
    function fitMessage() {
        messageEl.style.fontSize = "";
        if (isRoundOver() || messageEl.scrollWidth <= messageEl.clientWidth) return;
        const css = getComputedStyle(messageEl), pad = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
        const k = (messageEl.clientWidth - pad) / (messageEl.scrollWidth - pad / 2);
        messageEl.style.fontSize = Math.max(11, Math.floor(parseFloat(css.fontSize) * k * 2) / 2) + "px";
    }

    function note(text, ms = 2600, tone = "") {
        noteUntil = Date.now() + ms;
        messageEl.textContent = text;
        messageEl.className = `note ${tone}`.trim();
        fitMessage();
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => {
            noteUntil = 0;
            if (inGameState()) renderGameMessage();
        }, ms);
    }

    function buzz() {
        if (navigator.vibrate) navigator.vibrate(40);
    }

    function flash(text, cls) {
        if (cls === "warn") {
            buzz();
            fun("warn");
        }
        noteUntil = 0;
        messageEl.textContent = text;
        messageEl.className = cls || "";
        fitMessage();
        const row = boardEl.children[state.guesses.length];
        if (cls === "warn" && row && !prefersReducedMotion()) replayClass(row, "shake");
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => {
            if (["playing", "won", "lost", "finished"].includes(state.serverState)) {
                renderGameMessage();
            }
        }, 1600);
    }

    /* =====================================================================
       Применение состояния
       ===================================================================== */
    function applyServerState(s) {
        const prevState = state.serverState;
        const prevHost = state.hostId;
        const prevRound = state.round;
        const prevGuessCount = state.guesses.length;
        const prevPlayers = state.roomId === s.roomId ? state.players : [];
        const wasCrab = cursed("crab"), swaps = (state.my && state.my.swaps) || 0;

        state.serverState = s.state;
        state.round = s.round || 1;
        state.wordLength = s.wordLength || 0;
        state.maxTries = s.maxTries || 6;
        state.guesses = s.guesses || [];
        state.hasHost = s.hasHost;
        state.hasGuest = s.hasGuest;
        if (s.role) state.role = s.role;
        state.isSetter = !!s.isSetter;
        state.secret = ("secret" in s) ? s.secret : null;

        // 'turn' | 'race' | 'solo'
        if (s.mode) state.gameMode = s.mode;
        if (state.mode === "network") {
            state.disconnectedOpponent = s.opponentOnline === false;
        }
        state.opponentName = s.opponentName || "";
        state.funMode = !!s.funMode;
        state.cards = !!s.cards;
        state.my = s.my || null;
        state.opponentCards = s.opponentCards || 0;
        state.feed = s.feed || [];
        state.known = s.known || (s.my ? {
            letters: s.my.letters,
            has: s.my.has,
            gone: s.my.gone
        } : {});
        state.winner = s.winner || null;
        state.myFinished = !!s.finished;
        state.players = s.players || [];
        state.maxPlayers = s.maxPlayers || 4;
        state.hostId = s.hostId || null;
        syncFunRoom();
        state.raceGoal = s.raceGoal || "accuracy";
        // Сервер прошлой версии отдельных настроек не присылает
        state.settings = s.settings || {
            wordLength: s.randomLength ? RANDOM_LENGTH : state.wordLength,
            raceGoal: state.raceGoal,
            cards: state.cards
        };
        state.myScore = s.myScore || 0;
        state.opponentScore = s.opponentScore || 0;
        state.totalRounds = s.totalRounds || 5;
        state.matchOver = !!s.matchOver;
        state.matchWinners = s.matchWinners || [];
        state.roundHistory = s.roundHistory || [];
        const lastMinute = !state.finishDeadline && !!s.finishDeadline && prevState === "playing" && !state.myFinished;
        state.finishDeadline = s.finishDeadline || null;
        // Говорим, откуда взялись секунды в шапке
        if (lastMinute) {
            const first = activePlayers().find(p => p.id !== state.role && p.finished);
            // Обогнать можно, только если хватит меньшего числа попыток
            const beat = first && first.solved && state.guesses.length < first.tries - 1;
            if (first) note(beat ? `${playerName(first)} угадал за ${first.tries}. Успейте за ${first.tries - 1}!` : `У вас минута. Первый финиш: ${playerName(first)}`, 6000);
        }
        if (state.mode === "network") renderDisconnectedBanner();

        // Раунд могло закрыть время — недописанное слово в новый не переносим
        if (state.gameMode === "race" && prevState === "finished" && s.state === "playing") {
            state.current = "";
        }
        const swapped = prevState === "playing" && prevRound === state.round && !!state.my && (state.my.swaps || 0) > swaps;
        const last = state.guesses[state.guesses.length - 1];
        // Своя попытка засчитана. Чужая доска и подаренное слово набранного не трогают,
        // а краб трогает: набранное стояло бы не с того края
        if (state.mode === "network" && (state.guesses.length > prevGuessCount && !swapped && !(last && last.by) || cursed("crab") !== wasCrab)) state.current = "";
        if (state.mode === "network" && s.state === "playing" && prevState !== "playing") {
            // После перезагрузки страницы раунд тот же, иначе начался новый
            if (prevState === "landing") loadNetWords();
            else setNetWords(0);
            award("start");
        }

        if (state.mode === "local" && state.gameMode === "solo") {
            if (prevState === "playing" && s.state === "won") {
                soloStats.addWin();
                renderSoloStatsLine();
            } else if (prevState === "playing" && s.state === "lost") {
                soloStats.addLoss();
                renderSoloStatsLine();
            }
        }

        updateScreen();
        if (state.mode === "network" && prevState === "playing" && s.state === "playing" && prevRound === state.round) watchBots(prevPlayers);

        /* ---- Лобби ---- */
        if (state.serverState === "waiting") renderLobby(prevState !== "waiting");
        else lobbySettings.hide();

        /* ---- Turn-based setup ---- */
        if (state.gameMode === "turn" && state.serverState === "setting") {
            const guesser = hotseat.setter === "p1" ? 2 : 1;
            setupBody.textContent = state.mode === "local" ? `Игрок ${guesser}, отвернитесь: загадывает игрок ${3 - guesser}` :
                `${rivalName()} будет его угадывать`;
            waitFaceEl.replaceChildren(letterFace(rivalName()));
            waitHeading.textContent = `${rivalName()} загадывает слово`;
            renderSecret();
            renderHead();
        } else clearSecret();

        /* ---- Local pass ---- */
        if (state.serverState === "pass" && state.mode === "local") {
            const guesser = hotseat.setter === "p1" ? 2 : 1;
            passHeading.textContent = `Передайте телефон Игроку ${guesser}`;
            passArtEl.replaceChildren(letterFace(3 - guesser, true), icon("go"), icon("phone"), icon("go"), letterFace(guesser));
        }

        /* ---- Игровые состояния ---- */
        if (inGameState()) {
            if (prevRound !== state.round || swapped || state.guesses.length < state.animatedGuessCount) {
                cancelReveal(prevRound === state.round && prevState === "playing" && s.state === "playing");
                if (swapped) turnBoard();
                else if (prevRound === state.round && prevState === "playing" && state.guesses.length < prevGuessCount) rewindRows([...boardEl.children].slice(state.guesses.length, prevGuessCount));
                noteUntil = 0;
                state.animatedGuessCount = state.guesses.length;
                resetKeyboard();
            }
            if (state.gameMode === "race" && prevState === "playing" &&
                s.state === "finished" && state.winner === state.role) {
                raceWinPending = true;
            }
            if (prevState === "playing" && s.state !== "playing") {
                roundEnd = describeRoundEnd();
            }

            const reveal = state.guesses.length > state.animatedGuessCount;
            if (reveal) {
                state.animatedGuessCount = state.guesses.length;
                state.revealRow = state.guesses.length - 1;
            }
            updateKeysFromHistory();
            darken();
            renderGame();
            if (reveal) revealLastRow();
            else if (state.revealRow < 0) {
                if (raceWinPending) celebrateRaceWin();
                finishRound();
            }
            fun("wake");
        } else {
            cancelReveal();
            renderSidePanels();
        }

        // Хост вышел, и его место досталось нам: плитки настроек теперь клавиши
        if (prevHost && prevHost !== state.hostId && state.hostId === state.role && ["waiting", "finished"].includes(prevState)) {
            [lobbySettings, matchSettings].forEach(panel => panel.say("Теперь вы хост", "good"));
        }

        if (state.mode === "local") saveLocalState();
        saveSession();
    }

    /* =====================================================================
       Рендеры
       ===================================================================== */

    // Для программ чтения с экрана: то, что остальные видят глазами. Повтор того же текста не звучит
    const heardEl = el("p", "heard");
    heardEl.setAttribute("role", "status");
    document.body.append(heardEl);

    function hear(text) {
        if (heardEl.textContent !== text) heardEl.textContent = text;
    }

    /* ---- Игроки гонки ---- */
    function activePlayers() {
        return state.players.filter(p => !p.left);
    }

    function opponents() {
        return state.players.filter(p => p.id !== state.role);
    }

    function people() {
        return activePlayers().filter(p => !p.bot);
    }

    // Без имени: вдвоём — «Соперник», в большой комнате — «Игрок N»
    function playerName(p) {
        if (p.id === state.role) return "Вы";
        if (p.name) return p.name;
        return opponents().length === 1 ? "Соперник" : `Игрок ${p.number}`;
    }

    // Соперник в игре «Друг с другом»
    function rivalName() {
        return state.opponentName || "Соперник";
    }

    // Имя по месту в комнате; годится и для тех, кто уже вышел
    function seatName(id) {
        if (id === state.role) return "Вы";
        if (state.gameMode !== "race") return rivalName();
        const p = state.players.find(q => q.id === id);
        return p ? playerName(p) : "Соперник";
    }

    // Имя вводит другой игрок: в разметку только так
    function escapeHtml(text) {
        return String(text).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
    }

    /* ---- Настройки комнаты: плитки в лобби и под итогами матча (settings.js) ---- */
    function sendSettings(change, done) {
        if (!socket.connected) return done("Нет связи");
        emitAck("set-room-settings", change, res => {
            const error = !res || res.error ? (res && res.error) || "Ошибка" : "";
            if (!error) rememberSettings(change);
            done(error);
        });
    }
    const lobbySettings = window.WordleSettings.create(document.getElementById("lobbySettings"), sendSettings);
    const matchSettings = window.WordleSettings.create(document.getElementById("matchSettings"), sendSettings);

    function showSettings(panel, title) {
        const race = state.gameMode === "race";
        panel.show({
            title,
            settings: state.settings,
            keys: race ? ["wordLength", "raceGoal", "cards", ...("bots" in state.settings ? ["bots"] : [])] : ["cards"],
            mine: amHost(),
            crowd: race && people().length > 1
        });
    }

    // Меняется то, что поворачивается, как буква на доске
    function turnOver(node, from = "rotateX(90deg)") {
        if (node && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            node.animate([{ transform: from }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.2, .8, .2, 1)" });
        }
    }

    let lobbySeats = {}; // кто сидел на местах при прошлой отрисовке: номер → кто
    const seatKey = p => p.id + (p.bot || ""); // на месте бота может оказаться человек

    function renderLobby(entered) {
        const race = state.gameMode === "race", host = amHost(), others = activePlayers().filter(p => p.id !== state.role);
        const away = others.filter(p => !p.online), alone = !others.length;
        if (entered) {
            lobbyError.textContent = "";
            lobbySeats = {};
            state.shared = false;
            showCopied(false);
        }

        lobbyEl.classList.toggle("duel", !race);
        const code = state.roomId || "----", codeEl = byId("roomCode");
        codeEl.replaceChildren(...[...code].map(ch => el("span", "tile filled", ch)));
        codeEl.setAttribute("role", "img");
        codeEl.setAttribute("aria-label", [...code].join(" "));

        // Главная кнопка одна: пока друзей нет — позвать, потом «Начать игру». Тогда позвать можно значком у кода
        shareBtn.hidden = alone && !wideQuery.matches;
        lobbyAloneEl.hidden = !alone;
        botsBtn.hidden = !race || !host || !("bots" in state.settings);
        startRaceBtn.hidden = !host || alone || away.length > 0;
        lobbyWaitEl.hidden = alone || !startRaceBtn.hidden;
        lobbyNoteEl.hidden = !alone;
        lobbyNoteEl.textContent = !race ? "Игра начнётся сама, когда друг войдёт" : botsBtn.hidden ? "" : "Без друзей тоже можно: места займут лёгкие боты";
        const missing = host ? away : away.filter(p => p.id === state.hostId);
        const status = missing.length ? `Ждём, пока ${missing.length > 1 ? "вернутся" : "вернётся"} ${missing.map(playerName).join(", ")}` :
            `Игру начнёт ${seatName(state.hostId)}`;
        if (lobbyStatus.textContent !== status) lobbyStatus.textContent = status;

        if (race) renderSeats();
        else renderPair();
        showSettings(lobbySettings, "Настройки");
        renderLobbyCards();
    }

    // Кто загадывает первым: хозяин комнаты
    function renderPair() {
        const seat = (node, name, role) => {
            const box = el("div");
            box.append(node, el("b", "", name), el("small", "", role));
            return box;
        };
        const hole = el("span", "face hole");
        hole.append(icon("plus"));
        lobbyPairEl.replaceChildren(seat(letterFace(nameInput.value, true), nameInput.value.trim() || "Вы", "загадывает"), icon("swap"),
            seat(hole, "Ждём друга", "угадывает"), el("p", "", "После каждого раунда меняетесь ролями"));
    }

    function renderSeats() {
        const seats = {}, known = Object.keys(lobbySeats).length > 0;
        const power = { easy: "лёгкий бот", normal: "средний бот", hard: "сложный бот" }[state.settings.bots] || "бот";
        lobbyPlayersEl.replaceChildren(...Array.from({ length: state.maxPlayers }, (_, i) => {
            const p = activePlayers().find(q => q.number === i + 1);
            const me = !!p && p.id === state.role;
            const seat = el("li", "seat" + (p ? "" : " free") + (me ? " me" : "") + (p && !p.online && !p.bot ? " away" : ""));
            if (!p) {
                const hole = el("span", "face hole");
                hole.append(icon("plus"));
                seat.append(hole, el("b", "", "Свободно"));
                return seat;
            }
            seats[p.number] = seatKey(p);
            seat.append(face(p), el("b", "", p.name || `Игрок ${p.number}`),
                el("small", "", me ? "это вы" : p.bot ? power : !p.online ? "нет связи" : p.id === state.hostId ? "хост" : "друг"));
            if (known && lobbySeats[p.number] !== seatKey(p)) {
                turnOver(seat);
                if (!p.bot) hear(`Новый игрок: ${playerName(p)}`);
            }
            return seat;
        }));
        lobbySeats = seats;
    }

    /* ---- Карты комнаты: пока игра не началась, можно посмотреть, что какая делает ---- */
    const RACE_ONLY = ["steal", "swap", "mask", "gift"]; // вдвоём по очереди эти карты не вылетают (useful в server/cards.js)
    // Для телефона по шесть с каждой стороны, от обычных к легендарным. Звёздочка — остаются и на низком экране
    const SAMPLES = [["*shield", "broom", "dice", "letter", "*xray", "*rewind"], ["*flood", "ads", "eat", "*ice", "crab", "*cat"]];

    // [название стороны, её карты]: сначала те, что помогают
    function cardSides() {
        const { kinds, about } = window.WordleCards, race = state.gameMode !== "turn";
        const all = kinds.filter(kind => race || !RACE_ONLY.includes(kind)).map(about).sort((a, b) => a.tier - b.tier);
        return [[race ? "Помогают вам" : "Кто угадывает", all.filter(info => !info.bad)], [race ? "Мешают соперникам" : "Кто загадал", all.filter(info => info.bad)]];
    }

    function cardMini(info) {
        const b = el("button", "card-mini");
        b.type = "button";
        b.dataset.tipTap = "";
        b.setAttribute("aria-label", info.name);
        b.append(window.WordleCards.face(info));
        return window.WordleCards.describe(b, info);
    }

    // На широком экране все карты сразу, на телефоне — несколько и список в шторке
    function renderLobbyCards() {
        const cards = window.WordleCards;
        lobbyCardsEl.hidden = !state.cards || !cards;
        if (lobbyCardsEl.hidden) return;
        const wide = wideQuery.matches, key = [wide, state.gameMode].join();
        if (lobbyCardsEl.dataset.key === key) return;
        lobbyCardsEl.dataset.key = key;
        const sides = cardSides();
        const rows = sides.flatMap(([title, all], i) => {
            const row = el("div", "card-row");
            row.append(...(wide ? all.map(cardMini) : SAMPLES[i].map(kind => {
                const node = cardMini(cards.about(kind.replace("*", "")));
                node.classList.toggle("extra", !kind.startsWith("*"));
                return node;
            })));
            return [el("small", "", title), row];
        });
        if (wide) {
            const rare = el("p", "card-ranks");
            rare.append(el("small", "rare", "Серебряная рамка: редкие"), el("small", "legendary", "Золотая: легендарные"));
            lobbyCardsEl.replaceChildren(el("h2", "", "Карты"), el("p", "", "Открытые буквы копят заряд. Полный выпускает две карты, поймать можно одну"), ...rows, rare);
            return;
        }
        const more = el("button", "card-more"), fan = el("span", "fan"), count = el("span", "", `все ${sides[0][1].length + sides[1][1].length}`);
        more.type = "button";
        fan.append(...["letter", "shield", "cat"].map(kind => cards.face(cards.about(kind))));
        more.append(fan, el("b", "", "Карты"), count, icon("go"));
        more.addEventListener("click", openCards);
        lobbyCardsEl.replaceChildren(more, ...rows);
    }

    function openCards() {
        byId("cardsList").replaceChildren(...cardSides().map(([title, all]) => {
            const box = el("section"), list = el("ul", "panel");
            list.append(...all.map(info => {
                const row = el("li"), text = el("div");
                text.append(el("b", "", info.name), el("small", "", (info.rank ? `${info.rank[0].toUpperCase()}${info.rank.slice(1)}. ` : "") + info.text));
                row.append(window.WordleCards.face(info), text);
                return row;
            }));
            box.append(el("h3", "", title), list);
            return box;
        }));
        openSheet(byId("cardsSheet"));
    }

    function openSheet(dialog) {
        dialog.showModal();
        dialog.focus(); // иначе рамка фокуса встаёт на крестик
    }

    function renderNextButton() {
        let show = isRoundOver();
        if (state.gameMode === "race") show = show && (activePlayers().length >= 2 || state.matchOver);
        else if (state.mode === "network") show = show && state.hasHost && state.hasGuest;
        nextRoundBtn.hidden = !show;
        if (!show) return;

        nextRoundBtn.disabled = false;
        const race = state.gameMode === "race" && !leftAlone(), ready = race && amReady();
        let label;
        if (leftAlone()) {
            label = "В меню";
        } else if (state.gameMode === "solo") {
            label = "Следующее слово";
        } else if (state.gameMode === "turn") {
            label = "Следующий раунд";
        } else {
            const active = people(), count = active.filter(p => p.ready).length; // боты готовы всегда
            label = ready ? "Вы готовы" : state.matchOver ? "Сыграть ещё раз" : "Следующий раунд";
            if (active.length === 2) label += ready ? ", ждём соперника…" : count ? " (соперник готов)" : "";
            else if (count) label += ready ? `, ждём остальных: ${count} из ${active.length}` : ` (готовы ${count} из ${active.length})`;
        }
        const text = el("span", "", label);
        if (ready) text.append(el("small", "", "Нажмите ещё раз, чтобы отменить"));
        nextRoundBtn.classList.toggle("ready", ready);
        if (race) nextRoundBtn.setAttribute("aria-pressed", String(ready));
        else nextRoundBtn.removeAttribute("aria-pressed");
        nextRoundBtn.replaceChildren(text, ...(leftAlone() ? [] : [el("kbd", "", "Пробел")]));
    }

    // Матч кончился, и все остальные вышли: играть дальше не с кем. С ботами можно и одному
    function leftAlone() {
        return state.gameMode === "race" && state.matchOver && people().length < 2 && (state.settings.bots || "off") === "off";
    }

    // Готовность к следующему раунду гонки
    function amReady() {
        return activePlayers().some(p => p.id === state.role && p.ready);
    }

    // Весь игровой экран. Итог раунда появляется, только когда открылся последний ряд
    function renderGame() {
        const over = isRoundOver(), race = state.gameMode === "race";
        const matchEnd = over && race && state.matchOver;
        appEl.classList.toggle("is-round-over", over);
        appEl.classList.toggle("is-match-over", matchEnd);
        appEl.classList.toggle("is-setter", isNetworkSetter());
        // Сколько места остаётся доске, решает design.css по режиму и по тому, есть ли карты
        layoutEl.dataset.mode = race ? "race" : state.gameMode === "solo" ? "solo" : "duel";
        layoutEl.classList.toggle("no-cards", !(state.mode === "network" && state.cards));

        playEl.hidden = matchEnd;
        messageEl.hidden = matchEnd;
        matchSummaryEl.hidden = !matchEnd;
        keyboardEl.hidden = over || isNetworkSetter();

        if (state.revealRow < 0) renderRoundBadge();
        renderRaceTimer();
        renderBoard();
        renderOpponentBoards();
        renderGuards();
        renderStandings();
        renderGain();
        renderSoloStreak();
        renderSoloResult();
        renderSecretReminder();
        if (!over) awardSlotEl.replaceChildren();
        if (matchEnd) {
            renderMatchSummary();
            hear([...matchSummaryEl.querySelectorAll(".ms-title, .ms-subtitle")].map(node => node.textContent).join(". "));
        } else {
            hear("");
            renderGameMessage();
        }
        renderMatchSide(matchEnd);
        renderNextButton();
        renderTools();
        renderTray();
        refreshKeyboardDisabled();
        if (state.revealRow < 0) renderSidePanels();
    }

    // Следующий матч можно сыграть иначе, не заводя новую комнату. На телефоне настройки свёрнуты
    function renderMatchSide(show) {
        const wide = wideQuery.matches, again = show && activePlayers().length > 1;
        matchSideEl.hidden = !show;
        nextMatchEl.hidden = !again;
        if (!again) {
            nextMatchEl.open = false;
            matchSettings.hide();
        } else {
            if (wide) nextMatchEl.open = true;
            showSettings(matchSettings, "Следующий матч");
        }
        byId("matchNums").hidden = !show || !wide;
        if (show && wide) byId("matchNums").replaceChildren(...matchNumbers());
    }

    nextMatchEl.addEventListener("toggle", () => {
        if (nextMatchEl.open && !wideQuery.matches) nextMatchEl.scrollIntoView({ block: "end" });
    });

    function formatMatchTime(sec) {
        if (sec === null || sec === undefined || !isFinite(Number(sec))) return "—";
        return Number(sec).toFixed(1).replace(".", ",") + "\u00a0с";
    }

    function lastRoundResult(p) {
        const last = state.roundHistory[state.roundHistory.length - 1];
        return last && last.round === state.round ? last.results[p.id] : null;
    }

    // Без времени — раунд закончился раньше, чем игрок (гонка на скорость)
    function missText(res) {
        if (res.timedOut) return "вышло время";
        return res.time === null ? "не успел" : "не угадал";
    }

    function resultText(res) {
        if (!res) return "";
        if (!res.solved) return missText(res);
        const parts = [`${res.tries}\u00a0поп.`, formatMatchTime(res.time)];
        return (state.raceGoal === "speed" ? parts.reverse() : parts).join(" · ");
    }

    // Счёт всех игроков после раунда; на широком экране он в левой панели
    function renderStandings() {
        const duel = state.gameMode === "turn";
        const show = isRoundOver() && (duel || (state.gameMode === "race" && !state.matchOver && !wideQuery.matches));
        standingsEl.hidden = !show;
        standingsEl.classList.toggle("pairs", duel);
        if (!show) return standingsEl.replaceChildren();
        const cell = (pic, score, name, top) => {
            const node = el("div", "seat" + (top ? " top" : "")), line = el("span", "seat-score");
            line.append(pic, el("b", "", score));
            node.append(line, el("small", "", name));
            return node;
        };
        if (!duel) {
            const mine = p => p.id === state.role;
            standingsEl.replaceChildren(...state.players.slice().sort((a, b) => mine(b) - mine(a) || a.number - b.number)
                .map(p => cell(face(p), p.score, playerName(p), p.id === state.winner)));
            return;
        }
        const [mine, rival] = pairFaces(), local = state.mode === "local", guessed = state.serverState === "won";
        // Раунд взял угадавший или тот, чьё слово не угадали
        const first = (local ? hotseat.setter === "p1" : state.isSetter) !== guessed;
        standingsEl.replaceChildren(cell(mine, local ? hotseat.score.p1 : state.myScore, local ? "Игрок 1" : "Вы", first),
            cell(rival, local ? hotseat.score.p2 : state.opponentScore, local ? "Игрок 2" : rivalName(), !first));
    }

    // Что раунд дал на будущее: заряд или чья очередь загадывать
    function renderGain() {
        let text = "";
        if (isRoundOver() && state.gameMode === "turn") {
            text = state.mode === "local" ? `Теперь загадывает игрок ${hotseat.setter === "p1" ? 2 : 1}` :
                state.isSetter ? `Теперь загадывает ${rivalName()}` : "Теперь загадываете вы";
        } else if (isRoundOver() && state.my && !state.matchOver) {
            text = state.winner === state.role ? "Заряд полон: дальше вылетят две карты" :
                `+1 деление заряда ${state.players.some(p => p.id === state.winner) ? "за проигрыш" : "каждому"}`;
        }
        gainEl.hidden = !text;
        gainEl.textContent = text;
    }

    function renderMatchSummary() {
        const winners = state.matchWinners;
        const iWon = winners.includes(state.role);
        const mine = p => p.id === state.role; // себя называем первым: «Вы и Гусь»
        const names = state.players.filter(p => winners.includes(p.id)).sort((a, b) => mine(b) - mine(a));
        const best = names.length ? names[0].score : 0;
        const winsText = `${best} ${plural(best, ["победа", "победы", "побед"])} из\u00a0${state.totalRounds}`;
        const own = state.players.find(mine), left = own ? own.score : 0;
        const both = names.map(p => escapeHtml(playerName(p))).join(", ").replace(/, (?=[^,]*$)/, " и ");
        const title = names.length > 1 ? "Ничья в матче" : iWon ? "Матч ваш!" : names.length ? `Матч выиграл ${both}` : "Матч окончен";
        const subtitle = !best ? "Раундов не взял никто" : names.length > 1 ? `${both}: по\u00a0${best}` : iWon ? winsText : `${winsText}, у\u00a0вас ${left || "ни одной"}`;

        const columns = state.players.filter(p => p.id === state.role).concat(opponents());
        const headHtml = columns.map(p =>
            `<th scope="col">${face(p).outerHTML}<span>${escapeHtml(playerName(p))}</span></th>`).join("");
        const rowsHtml = state.roundHistory.map(h => {
            const cells = columns.map(p => {
                const res = h.results[p.id];
                if (!res) return `<td class="ms-miss">${p.left ? "вышел" : "—"}</td>`;
                const time = formatMatchTime(res.time);
                const tries = res.tries + "\u00a0поп.";
                if (!res.solved) return `<td class="ms-miss">${missText(res)}</td>`;
                const [main, detail] = state.raceGoal === "speed" ? [time, tries] : [tries, time];
                const won = h.winner === p.id ? ` class="ms-win" aria-label="${main}, ${detail}, раунд взят"` : "";
                return `<td${won}>${main}<small>${detail}</small></td>`;
            }).join("");
            return `<tr><td class="ms-round" role="rowheader">${h.round}</td>${cells}</tr>`;
        }).join("");
        const totalHtml = columns.map(p => `<td${winners.includes(p.id) ? ' class="top"' : ""}>${p.score}</td>`).join("");

        // Кто прятался под чужим именем в последнем раунде: ленты на узком экране уже нет
        const masks = wideQuery.matches || !window.WordleCards ? "" : state.feed.filter(e => e.outcome === "mask" && e.round === state.round)
            .map(e => `<p class="ms-mask">🎭 ${escapeHtml(seatName(e.from))} под ${e.as === state.role ? "вашим именем" : `именем «${escapeHtml(seatName(e.as))}»`}: ${window.WordleCards.about(e.what).name}</p>`).join("");

        matchSummaryEl.innerHTML = `
      <div class="ms-hero${names.length > 2 ? " crowd" : ""}">${names.map(p => face(p).outerHTML).join("")}<div><h2 class="ms-title${iWon && names.length === 1 ? " win" : ""}">${title}</h2><p class="ms-subtitle">${subtitle}</p></div></div>
      <div class="panel ms-table-wrap">
        <table class="ms-table" aria-label="Раунды матча">
          <thead><tr><td></td>${headHtml}</tr></thead>
          <tbody>${rowsHtml}<tr class="ms-total"><td class="ms-round" role="rowheader" aria-label="Побед"></td>${totalHtml}</tr></tbody>
        </table>
      </div>${masks}
    `;
    }

    function renderRaceTimer() {
        const show = state.gameMode === "race" && state.serverState === "playing" && !!state.finishDeadline;
        raceTimerEl.hidden = !show;
        if (!show) return;
        const left = Math.max(0, Math.ceil((state.finishDeadline - Date.now()) / 1000));
        raceTimerEl.textContent = `${left} с`;
        raceTimerEl.classList.toggle("urgent", left <= 10);
    }

    function renderRoundBadge() {
        if (state.gameMode === "solo") {
            roundBadgeEl.textContent = "Против бота";
            return;
        }
        if (state.gameMode !== "race") return renderDuelScore();
        if (isRoundOver() && state.matchOver) {
            roundBadgeEl.removeAttribute("aria-label");
            roundBadgeEl.textContent = "Матч окончен";
            return;
        }
        // Пять раундов клетками: зелёная — ваш, серая — чужой или ничья
        const pips = el("span", "round-pips");
        for (let n = 1; n <= state.totalRounds; n++) {
            const h = state.roundHistory.find(q => q.round === n);
            pips.append(el("i", h ? (h.winner === state.role ? "won" : "lost") : n === state.round ? "now" : "", n));
        }
        const me = state.players.find(p => p.id === state.role);
        roundBadgeEl.setAttribute("role", "img");
        roundBadgeEl.setAttribute("aria-label", `Раунд ${state.round} из ${state.totalRounds}, ваших побед: ${me ? me.score : 0}`);
        roundBadgeEl.replaceChildren(pips);
    }

    // «Загадать другу»: счёт между лицами
    function renderDuelScore() {
        const [mine, rival] = pairFaces(), local = state.mode === "local";
        const score = local ? [hotseat.score.p1, hotseat.score.p2] : [state.myScore || 0, state.opponentScore || 0];
        const line = el("span", "duel-score");
        line.append(mine, score.join(" : "), rival);
        roundBadgeEl.setAttribute("role", "img");
        roundBadgeEl.setAttribute("aria-label", `Раунд ${state.round}, счёт ${score.join(":")}`);
        roundBadgeEl.replaceChildren(line);
    }

    /* ---- Слева в строке сообщения: что наготове у вас и что только что прилетело ---- */
    let hurt = null; // дебаф, о котором сейчас говорит строка

    function renderGuards() {
        const cards = window.WordleCards, nodes = [];
        if (cards && state.serverState === "playing") {
            if (state.my) ["shield", "bounce", "mask"].filter(kind => state.my[kind]).forEach(kind => {
                const info = cards.about(kind), mark = el("button", "guard");
                const title = kind === "mask" ? `Вы под именем «${seatName(state.my.mask)}»` : `${info.name} наготове`;
                mark.type = "button";
                mark.append(cards.pic(info));
                mark.setAttribute("aria-label", title);
                nodes.push(tip(mark, { title, text: info.text, icon: info.icon, pic: info.pic, tone: "good", foot: "Соперники этого не видят", tap: true }));
            });
            if (hurt) {
                const mark = el("span", "guard bad");
                mark.append(cards.pic(cards.about(hurt)));
                nodes.push(mark);
            }
        }
        guardsEl.replaceChildren(...nodes);
    }

    function opponentStatus(p) {
        if (p.left) return "вышел";
        if (!p.online && !p.bot) return "нет связи";
        if (p.solved) return `✓ ${p.tries}`;
        if (p.finished) return wideQuery.matches ? "не угадал" : "✕"; // на телефоне слово легло бы на доску
        return `${p.tries}/${state.maxTries}`;
    }

    // Чужая доска без букв. Для полной — всегда шесть рядов, чтобы был виден остаток попыток
    function miniBoard(results, rows, className = "") {
        const board = el("span", `mini ${className}`.trim());
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < state.wordLength; c++) board.append(el("i", (results[r] || [])[c] || ""));
        }
        return board;
    }

    // Чужое поле — всегда шесть рядов, чтобы был виден остаток попыток
    function renderOpponentBoards() {
        const wide = wideQuery.matches;
        // Поля остаются и после раунда: можно посмотреть, кто как шёл
        const show = state.mode === "network" && state.gameMode === "race" && !(isRoundOver() && state.matchOver);
        if (wide && opponentBoardsEl.parentElement !== sideOpponentsEl) sideOpponentsEl.append(opponentBoardsEl);
        else if (!wide && opponentBoardsEl.parentElement === sideOpponentsEl) playEl.before(opponentBoardsEl);
        opponentBoardsEl.hidden = !show;
        sideOpponentsEl.hidden = !(show && wide);
        if (!show) return opponentBoardsEl.replaceChildren();

        opponentBoardsEl.replaceChildren(...opponents().map(p => {
            const status = opponentStatus(p), away = p.left || (!p.online && !p.bot);
            const card = el("div", "rival panel" + (away ? " away" : "") + (p.solved ? " solved" : p.finished ? " failed" : ""));
            card.setAttribute("aria-label", `${playerName(p)}: ${p.solved ? `угадал, попыток: ${p.tries}` : p.finished ? "не угадал" : status}`);
            card.setAttribute("role", "group");
            const wins = el("span", "wins");
            for (let n = 1; n <= state.totalRounds; n++) wins.append(el("i", n <= p.score ? "on" : ""));
            card.append(el("b", "rival-name", playerName(p)), wins, el("span", "rival-status", status), face(p),
                ...(state.cards && !p.left ? [rivalHand(p.cards)] : []),
                miniBoard(p.results, state.maxTries, "all"), miniBoard(p.results.slice(-1), 1, "last"));
            if (botTalk[p.id]) card.append(el("div", "bot-talk", botTalk[p.id].text));
            return card;
        }));
    }

    /* ---- Реплики ботов: облачко на доске и голос. Говорит один за раз и не чаще, чем раз в несколько секунд ---- */
    const TALK_LIFE = 2600, TALK_PAUSE = 6000;
    let botTalk = {}, talkedAt = 0;

    function botSays(p, what, options) {
        if (!p || !p.bot || state.serverState !== "playing" || Date.now() - talkedAt < TALK_PAUSE) return;
        const text = window.WordleBots.say(p.bot, what, options);
        if (!text) return;
        talkedAt = Date.now();
        const talk = botTalk[p.id] = { text };
        renderOpponentBoards();
        setTimeout(() => {
            if (botTalk[p.id] !== talk) return;
            delete botTalk[p.id];
            if (inGameState()) renderOpponentBoards();
        }, TALK_LIFE);
    }

    // Что изменилось у соперников с прошлого состояния: бот закончил, человек сел за бота или ушёл
    function watchBots(before) {
        for (const p of opponents()) {
            const was = before.find(q => q.id === p.id);
            if (!was || p.left) continue;
            if (was.bot && !p.bot) note(`${playerName(p)} теперь вместо бота`, 3600);
            else if (!was.bot && p.bot) note(`Вместо ${was.name || "игрока"} играет ${p.name}`, 3600);
            else if (p.finished && !was.finished) botSays(p, p.solved ? "solved" : "failed", { first: !state.players.some(q => q !== p && q.solved) });
        }
    }

    // Сколько карт у соперника: три прямоугольника, полные — занятые
    function rivalHand(count) {
        const total = window.WordleCards ? window.WordleCards.HAND : 3, box = el("span", "opp-hand");
        for (let i = 0; i < total; i++) box.append(el("s", i < count ? "on" : ""));
        return tip(box, {
            text: count ? `Карт в руке: ${count} из ${total}` : "Карт в руке нет",
            tap: true
        });
    }

    /* ---- Трей: кто кому что кинул. На широком экране он в правой панели, на узком — под кнопкой ---- */
    const OUTCOMES = {
        hit: "попадание",
        blocked: "щит отбил",
        returned: "бумеранг вернул",
        stolen: "карта украдена",
        help: "помощь себе",
        swapped: "доски поменялись",
        lucky: "повезло"
    };
    let traySeen = null; // номер последнего события, которое игрок уже видел

    function feedRows(limit) {
        const rows = [];
        let round = state.round;
        state.feed.slice(-limit).reverse().forEach(e => {
            if (e.round !== round) rows.push(el("div", "feed-round", `Раунд ${round = e.round}`));
            const info = window.WordleCards.about(e.kind), row = el("div", "feed-row" + (e.to === state.role ? " mine" : "")), text = el("div");
            const who = seatName(e.from) + (e.to ? ` ${e.kind === "swap" ? "↔" : "→"} ${e.to === state.role ? "вы" : seatName(e.to)}` : "");
            const what = e.what && window.WordleCards.about(e.what).name;
            text.append(el("b", "", who), el("span", "", e.outcome === "mask" ? `под ${e.as === state.role ? "вашим именем" : `именем «${seatName(e.as)}»`}: ${what}` :
                `${info.name} · ${e.outcome === "unlucky" ? `${e.alone ? "себе" : "всем"} ${what}` : OUTCOMES[e.outcome] || ""}`));
            row.append(window.WordleCards.face(info), text);
            rows.push(window.WordleCards.describe(row, info));
        });
        return rows.length ? rows : [el("p", "side-note", "Пока никто ничего не кинул")];
    }

    function trayCard() {
        const card = sideCard("Кто кому что кинул", ...feedRows(8));
        card.classList.add("feed-card");
        return card;
    }

    // Старые строки, которые не влезли в окно, убираем
    function fitFeed() {
        const card = sideExtraEl.querySelector(".feed-card");
        while (card && card.querySelectorAll(".feed-row").length > 1 &&
            card.getBoundingClientRect().bottom > window.innerHeight - 12) {
            card.lastChild.remove();
            if (card.lastChild.className === "feed-round") card.lastChild.remove();
        }
    }

    function openTray(open) {
        trayEl.hidden = !open;
        trayBtn.setAttribute("aria-expanded", String(open));
        renderTray();
    }

    function renderTray() {
        const show = state.mode === "network" && state.cards && !!window.WordleCards && inGameState() && !(isRoundOver() && state.matchOver);
        if (!show) {
            trayEl.hidden = true;
            trayBtn.setAttribute("aria-expanded", "false");
        }
        const last = state.feed.length ? state.feed[state.feed.length - 1].n : 0;
        // После перезагрузки страницы старые события новыми не считаем
        if (traySeen === null || wideQuery.matches || !trayEl.hidden) traySeen = last;
        const fresh = Math.max(0, last - traySeen), count = trayBtn.querySelector("b");
        trayBtn.hidden = !show;
        trayBtn.setAttribute("aria-label", "Кто кому что кинул" + (fresh ? `, новых: ${fresh}` : ""));
        count.hidden = !fresh;
        count.textContent = fresh;
        if (!trayEl.hidden) trayEl.replaceChildren(el("h2", "side-title", "Кто кому что кинул"), ...feedRows(20));
    }

    trayBtn.addEventListener("click", () => openTray(trayEl.hidden));
    document.addEventListener("pointerdown", e => {
        if (!trayEl.hidden && !trayEl.contains(e.target) && !trayBtn.contains(e.target)) openTray(false);
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && !trayEl.hidden) openTray(false);
    });

    /* ---- Боковые панели ---- */
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function sideCard(title, ...children) {
        const card = el("section", "panel side-card");
        if (title) card.append(el("h2", "", title));
        card.append(...children);
        return card;
    }

    // Числа в ряд: [число, подпись]
    function numbers(list) {
        return list.map(([value, label]) => {
            const node = el("div");
            node.append(el("b", "", value), el("small", "", label));
            return node;
        });
    }

    function soloNumbers() {
        const games = soloStats.totalGames, box = el("div", "nums");
        box.append(...numbers([[games, "сыграно"], [games ? Math.round(soloStats.totalWins / games * 100) + "%" : "—", "угадано"], [soloStats.bestStreak, "рекорд"]]));
        return box;
    }

    // Серия побед и сколько осталось до рекорда
    function streakLine() {
        const { streak, bestStreak } = soloStats, line = el("div", "streak-line"), bar = el("div", "prog"), fill = el("s");
        line.append(el("b", "", `Серия ${streak}`), el("small", "", bestStreak ? `рекорд ${bestStreak}` : "рекорда ещё нет"));
        fill.style.width = `${bestStreak ? streak / bestStreak * 100 : 0}%`;
        bar.append(fill);
        return [line, bar];
    }

    function renderSoloStreak() {
        soloStreakEl.hidden = state.gameMode !== "solo" || wideQuery.matches;
        soloStreakEl.replaceChildren(...(soloStreakEl.hidden ? [] : streakLine()));
    }

    // Под доской после слова: числа, а после проигрыша — что стало с серией
    function renderSoloResult() {
        const show = isRoundOver() && state.gameMode === "solo", lost = state.serverState === "lost", streak = soloStats.lastBrokenStreak;
        const nodes = !show ? [] : lost ? (streak > 0 ? [el("p", "", `Серия была ${streak}. Сейчас начнётся новая`)] : []) : wideQuery.matches ? [] : [soloNumbers()];
        soloResultEl.hidden = !nodes.length;
        soloResultEl.replaceChildren(...nodes);
    }

    function pastRoundsCard() {
        const rows = state.roundHistory.map(h => {
            const winner = state.players.find(p => p.id === h.winner), row = el("div", "side-row");
            row.append(el("span", "", `Раунд\u00a0${h.round}`), el("b", "", winner ? `${playerName(winner)} · ${resultText(h.results[winner.id])}` : "никто не угадал"));
            return row;
        });
        return sideCard("Прошлые раунды", ...rows);
    }

    // Ваш матч тремя числами
    function matchNumbers() {
        const mine = state.roundHistory.map(h => h.results[state.role]).filter(Boolean), solved = mine.filter(res => res.solved);
        const average = solved.reduce((sum, res) => sum + res.tries, 0) / solved.length;
        return numbers([[`${solved.length} из ${mine.length}`, "угадано"],
            [solved.length ? average.toFixed(1).replace(".", ",") : "—", "попытки в среднем"],
            [solved.length ? formatMatchTime(Math.min(...solved.map(res => res.time))) : "—", "лучшее время"]]);
    }

    // Соперники стоят слева сами (renderOpponentBoards), справа — лента карт. Без карт там прошлые раунды
    function renderSidePanels() {
        const info = [], extra = [], playing = inGameState() && wideQuery.matches;
        if (playing && state.gameMode === "solo") {
            info.push(sideCard("", ...streakLine(), soloNumbers()));
            const soon = window.WordleAwards ? window.WordleAwards.near(3) : [];
            if (soon.length) extra.push(sideCard("Скоро получите", ...soon));
        } else if (playing && state.mode === "network" && !(isRoundOver() && state.matchOver)) {
            if (state.cards && window.WordleCards) extra.push(trayCard());
            else if (state.roundHistory.length && state.gameMode === "race") extra.push(pastRoundsCard());
        }
        sideInfoEl.replaceChildren(...info);
        sideExtraEl.replaceChildren(...extra);
        fitFeed();
        if (state.gameMode !== "race" || !inGameState()) sideOpponentsEl.hidden = true;
    }

    // Слово показываем, только если его нет на доске: угаданный ряд уже всё сказал
    function renderSecretReminder() {
        const over = isRoundOver();
        const last = state.guesses[state.guesses.length - 1];
        const solved = !!last && last.guess === state.secret;
        const matchEnd = over && state.gameMode === "race" && state.matchOver;
        const setterPlaying = isNetworkSetter() && state.serverState === "playing";
        const show = !!state.secret && (setterPlaying || (over && !solved));
        secretReminderEl.hidden = !show;
        secretReminderEl.replaceChildren();
        if (!show) return;
        const word = el("span", "secret-word");
        word.append(...[...state.secret].map(ch => el("span", "tile filled", ch)));
        secretReminderEl.append(el("small", "", setterPlaying ? "Ваше слово" : matchEnd ? "Последнее слово" : "Было слово"), word);
    }

    // Кто взял раунд гонки и почему
    function raceRoundOutcome() {
        const triesText = n => `${n} ${plural(n, ["попытка", "попытки", "попыток"])}`;
        const me = state.players.find(p => p.id === state.role);
        const winner = state.players.find(p => p.id === state.winner);
        const res = p => lastRoundResult(p) || {};
        const rivals = opponents().filter(p => !p.left);

        if (!me || !winner) {
            const late = state.players.some(p => res(p).timedOut);
            return {
                who: "Ничья",
                why: late ? "вышло время, слово никто не угадал" : "у всех кончились попытки"
            };
        }

        const iWon = winner === me;
        const time = p => formatMatchTime(res(p).time);
        const who = iWon ? "Раунд ваш" : `Раунд взял ${playerName(winner)}`;
        if (state.raceGoal === "speed") {
            const missed = iWon ? "" : me.finished ? ", у вас кончились попытки" : ", вы не успели";
            return {
                who,
                why: `${iWon ? "слово угадано первым" : "угадано"} за ${time(winner)}${missed}`
            };
        }

        // С кем сравниваем: со мной, а если победа моя — с лучшим из угадавших
        const rival = iWon ? rivals.filter(p => p.solved)
            .sort((a, b) => a.tries - b.tries || res(a).time - res(b).time)[0] : me;
        let why;
        if (!rival) {
            why = !rivals.length ? "остальные вышли из игры" :
                rivals.length > 1 ? "больше никто не угадал" :
                res(rivals[0]).timedOut ? "у соперника вышло время" : "у соперника кончились попытки";
        } else if (!rival.solved) {
            why = (res(me).timedOut ? "у вас вышло время" : "у вас кончились попытки") +
                `, у победителя ${triesText(winner.tries)}`;
        } else if (rival.tries !== winner.tries) {
            why = `меньше попыток, ${winner.tries} против ${rival.tries}`;
        } else {
            why = `попыток поровну, но быстрее: ${time(winner)} против ${time(rival)}`;
        }
        return {
            who,
            why
        };
    }

    function renderRaceRoundResult() {
        const { who, why } = raceRoundOutcome();
        tellResult(who, why, state.winner === state.role);
    }

    // Итог раунда: кто взял — крупно, почему — под ним
    function tellResult(who, why, won) {
        messageEl.replaceChildren(el("b", "result-who", who), ...(why ? [el("span", "result-why", why[0].toUpperCase() + why.slice(1))] : []));
        messageEl.className = won ? "win" : "";
    }

    // Тот же текст заново не пишем: программа чтения с экрана повторяла бы его после каждого слова соперника
    function tellTries() {
        const text = `Осталось попыток: ${state.maxTries - state.guesses.length}`;
        if (messageEl.textContent !== text) messageEl.textContent = text;
        messageEl.className = "hint";
    }

    function renderGameMessage() {
        if (state.serverState === "playing" && Date.now() < noteUntil) return;
        messageEl.style.fontSize = "";
        // Раунд уже решён, но последний ряд ещё открывается
        if (state.serverState !== "playing" && !isRoundOver()) {
            messageEl.textContent = "";
            return;
        }

        /* ---- Race ---- */
        if (state.gameMode === "race") {
            if (state.serverState === "playing") {
                if (state.myFinished) {
                    const me = state.players.find(p => p.id === state.role), help = state.my && state.my.hand.length;
                    messageEl.textContent = me && me.solved ? `Вы угадали за ${me.tries}. ${help ? "Мешайте другим!" : "Ждём остальных"}` : "Попытки кончились. Ждём других";
                    messageEl.className = me && me.solved ? "saved" : "hint";
                } else {
                    tellTries();
                }
                return;
            }

            if (state.serverState === "finished") {
                if (state.matchOver) {
                    messageEl.textContent = "";
                    messageEl.className = "";
                    return;
                }

                renderRaceRoundResult();
                return;
            }
        }

        /* ---- Против бота ---- */
        if (state.gameMode === "solo") {
            if (state.serverState === "playing") {
                tellTries();
            } else if (state.serverState === "won") {
                const n = state.guesses.length;
                tellResult(`Угадали ${n === 2 ? "со" : "с"} ${n}-й попытки`, soloStats.hintEarned ? "серия! +1 к «Открыть букву»" : "", true);
            } else {
                tellResult("Попытки кончились", "", false);
            }
            return;
        }

        /* ---- Turn-based / local ---- */
        if (state.serverState === "playing") {
            if (state.mode === "local" || !state.isSetter) {
                tellTries();
            } else {
                messageEl.textContent = `${rivalName()} угадывает ваше слово…`;
                messageEl.className = "hint";
            }
            return;
        }

        const guessed = state.serverState === "won", tries = state.guesses.length;
        const count = `${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`;
        if (state.mode === "local") {
            tellResult(`Игрок ${hotseat.setter === "p1" ? 2 : 1} ${guessed ? "угадал" : "не угадал"}`, guessed ? `за ${count}` : "", guessed);
        } else {
            const won = guessed !== state.isSetter;
            tellResult(won ? "Раунд ваш" : `Раунд взял ${rivalName()}`, state.isSetter ? (guessed ? `ваше слово угадано за ${count}` : "ваше слово не угадали") :
                guessed ? `вы угадали за ${count}` : "у вас кончились попытки", won);
        }
    }

    function renderDisconnectedBanner() {
        if (state.gameMode === "race") {
            const offline = opponents().filter(p => !p.left && !p.online);
            disconnectedBannerEl.hidden = !offline.length;
            disconnectedBannerEl.textContent = offline.length > 1 ?
                "Нет связи: " + offline.map(playerName).join(", ") :
                offline.length ? `Нет связи: ${playerName(offline[0])}. Ждём…` : "";
        } else if (state.disconnectedOpponent) {
            disconnectedBannerEl.hidden = false;
            disconnectedBannerEl.textContent = `Нет связи: ${rivalName()}. Ждём…`;
        } else {
            disconnectedBannerEl.hidden = true;
        }
    }

    /* =====================================================================
       Меню и выход
       ===================================================================== */
    function openMenu(name) {
        state.menu = name;
        updateScreen();
        renderSoloStatsLine();
    }

    // Код комнаты: четыре клетки, поле ввода поверх них одно и прозрачное
    const CODE_LENGTH = 4;
    const LOOKALIKES = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X" };

    // Вставить могут и всю ссылку, и код с пробелами, и похожие русские буквы
    function parseCode(text) {
        const link = text.match(/[?&]code=([a-z0-9]{4})/i);
        if (!link && /^\s*https?:/i.test(text)) return "";
        // Целое сообщение: ищем в нём слово, похожее на код. Прописные вернее строчных, латиница вернее кириллицы
        const words = text.split(/[^A-Za-z0-9А-Яа-яЁё]+/).filter(Boolean);
        if (!link && words.length > 1 && words.some(w => w.length > 1)) {
            const found = [/^[A-Z0-9]{4}$/, /^[A-Z0-9АВЕКМНОРСТУХ]{4}$/, /^[a-z0-9]{4}$/i].map(re => words.filter(w => re.test(w)).pop()).find(Boolean);
            if (found) text = found;
        }
        return (link ? link[1] : text).toUpperCase().replace(/[А-ЯЁ]/g, ch => LOOKALIKES[ch] || "")
            .replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);
    }

    // composing — клавиатура телефона ещё подбирает слово: править поле нельзя, буквы бы двоились
    function setCode(text, composing) {
        const code = parseCode(text);
        if (!composing && joinCodeInput.value !== code) joinCodeInput.value = code;
        codeFieldEl.querySelectorAll("span").forEach((cell, i) => {
            cell.textContent = code[i] || "";
            cell.classList.toggle("next", i === code.length);
        });
        joinBtn.classList.toggle("ready", code.length === CODE_LENGTH);
    }

    // Пришли по ссылке: на экране только код, имя и «Войти». Поле имени одно, оно переезжает сюда из шторки
    let invited = "";

    function showInvite(code) {
        invited = code;
        byId("inviteCode").replaceChildren(...[...code].map(ch => el("span", "tile filled", ch)));
        byId("inviteName").append(nameFieldEl);
        openMenu("invite");
    }

    function closeInvite() {
        if (!invited) return;
        invited = "";
        inviteError.textContent = "";
        nameSheet.querySelector(".sheet-head").after(nameFieldEl);
    }

    function inviteLink(code) {
        const url = new URL(window.location.href);
        ["urag", "ugar"].forEach(name => url.searchParams.delete(name));
        url.hash = "";
        url.searchParams.set("code", code);
        return url.toString();
    }

    let parked = false; // открыли приглашение, а партия на этом устройстве ждёт в памяти

    // Код в адресе — приглашение. Игрок выбрал другое — убираем: иначе перезагрузка увела бы его в ту комнату
    function dropInvite(except) {
        const url = new URL(window.location.href), code = url.searchParams.get("code");
        if (!code || code.toUpperCase() === except) return;
        url.searchParams.delete("code");
        history.replaceState(null, "", url.pathname + url.search + url.hash);
    }

    async function copyText(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (e) {}
        try {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.left = "-9999px";
            document.body.appendChild(area);
            area.select();
            const copied = document.execCommand("copy");
            area.remove();
            return copied;
        } catch (e) {
            return false;
        }
    }

    // Телефон открывает своё окно «Поделиться», на компьютере ссылка копируется
    let copyTimer = 0;

    function showCopied(on) {
        clearTimeout(copyTimer);
        codeLabel.textContent = on ? "Ссылка скопирована" : "Код комнаты";
        friendBtn.querySelector("span").textContent = on ? "Скопировано" : "Позвать друга";
        if (on) copyTimer = setTimeout(() => showCopied(false), 1800);
    }

    async function shareRoom() {
        const url = inviteLink(state.roomId);
        lobbyError.textContent = "";
        if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
            try {
                await navigator.share({ title: "Вордли", text: `Играем в Вордли, код комнаты ${state.roomId}`, url });
                state.shared = true;
                return;
            } catch (e) {
                if (e.name === "AbortError") return; // передумали
            }
        }
        if (!await copyText(url)) {
            lobbyError.textContent = "Не удалось скопировать — передайте код сами";
            return;
        }
        state.shared = true;
        showCopied(true);
    }

    // Сброс игры и возврат на главную
    function leaveToMenu() {
        if (state.mode === "local") clearLocalState();
        dropInvite();
        cancelReveal();
        if (cardsUi) cardsUi.reset();
        state.mode = "menu";
        state.funMode = state.cards = false;
        state.my = null;
        state.known = {};
        state.feed = [];
        traySeen = null;
        renderTools();
        syncFunRoom();
        closeInvite();
        state.menu = "landing";
        state.gameMode = null;
        state.serverState = "landing";
        state.roomId = null;
        state.role = null;
        state.isSetter = false;
        state.token = null;
        state.round = 1;
        state.wordLength = 0;
        state.secret = null;
        state.guesses = [];
        state.current = "";
        state.hasHost = false;
        state.hasGuest = false;
        state.disconnectedOpponent = false;
        state.animatedGuessCount = 0;
        state.busy = false;
        state.winner = null;
        state.myFinished = false;
        state.players = [];
        state.hostId = null;
        lobbySettings.hide();
        matchSettings.hide();
        setCode(""); // код в клетках уже старый

        hotseat.phase = "setting";
        hotseat.setter = "p1";
        hotseat.round = 1;
        hotseat.secret = null;
        hotseat.wordLength = 0;
        hotseat.guesses = [];
        hotseat.score = {
            p1: 0,
            p2: 0
        };

        startRaceBtn.hidden = true;
        nextRoundBtn.hidden = true;
        resetKeyboard();
        updateScreen();
    }

    /* =====================================================================
       Действия
       ===================================================================== */
    // Незаконченная партия ждала, пока разбирались с приглашением: своя кнопка её продолжает
    const resume = mode => {
        if (!parked) return false;
        parked = false;
        try {
            if (JSON.parse(localStorage.getItem(LOCAL_STATE_KEY)).gameMode === mode) return restoreLocalState();
        } catch (e) {}
        return false;
    };
    soloBtn.addEventListener("click", () => resume("solo") || startSolo());
    hotseatBtn.addEventListener("click", () => resume("turn") || startHotseat());

    byId("awardsBtn").addEventListener("click", () => openMenu("awards"));
    backBtn.addEventListener("click", () => {
        const screen = appEl.dataset.screen;
        if (screen === "awards") openMenu("landing");
        else if (screen === "lobby") leaveLobby();
        else exitGame();
    });

    // Шторки закрывает крестик или нажатие мимо
    document.addEventListener("click", e => {
        const sheet = e.target.closest("dialog"), box = e.target === sheet && sheet.getBoundingClientRect();
        const outside = box && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
        if (outside || (sheet && e.target.closest("[data-close]"))) sheet.close();
    });
    whoBtn.addEventListener("click", () => {
        openSheet(nameSheet);
        if (window.matchMedia("(hover: hover)").matches) nameInput.select();
    });
    [helpBtn, byId("inviteHelpBtn")].forEach(btn => btn.addEventListener("click", () => openSheet(byId("rulesSheet"))));
    if (window.WordleCards) {
        const { about, face } = window.WordleCards;
        byId("raceArt").append(...["letter", "shield", "cat"].map(kind => face(about(kind))));
        byId("rulesCards").append(...[["Помогают вам", "shield", "xray", "rewind"], ["Мешают соперникам", "flood", "ice", "cat"]].map(([title, ...kinds]) => {
            const box = el("div"), row = el("div", "card-row");
            row.append(...kinds.map(kind => face(about(kind))));
            box.append(el("small", "", title), row);
            return box;
        }));
    }

    function emitAck(event, payload, cb, ms = 8000) {
        if (typeof cb !== "function") return;
        if (!socket.connected) return cb({
            error: "Нет связи"
        });
        let settled = false;
        const finish = res => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            cb(res);
        };
        const timer = setTimeout(() => finish({
            error: "Сервер не отвечает"
        }), ms);
        if (payload === undefined) socket.emit(event, finish);
        else socket.emit(event, payload, finish);
    }

    // Создать комнату или войти: кнопка ждёт ответа сервера, ошибка встаёт рядом с ней
    let attempt = 0;

    function enterRoom(event, payload, btn, errorEl, onError) {
        menuError.textContent = joinError.textContent = inviteError.textContent = "";
        const refuse = text => {
            errorEl.textContent = text;
            if (onError) onError();
        };
        // Без соединения emit просто зависнет в очереди — лучше сразу показать ошибку
        if (!socket.connected) return refuse("Нет соединения с сервером");
        btn.disabled = true;
        saveName();
        const mine = ++attempt, from = state.menu;
        let late = false; // ответа не дождались или игрок уже занят другим
        const timer = setTimeout(() => {
            late = true;
            btn.disabled = false;
            refuse("Сервер не отвечает");
        }, 8000);
        socket.emit(event, {
            name: nameInput.value,
            ...payload
        }, res => {
            clearTimeout(timer);
            const gone = late || state.mode === "local" || (state.mode === "menu" && state.menu !== from);
            if (!late) btn.disabled = false;
            if (gone) {
                // Место на сервере уже наше — освобождаем. После новой попытки его освободил сам сервер
                if (res && res.ok && mine === attempt) socket.emit("leave-room");
                return;
            }
            if (!res || res.error) return refuse((res && res.error) || "Ошибка");
            state.mode = "network";
            state.roomId = res.roomId;
            state.role = res.role;
            state.token = res.token;
            saveSession();
            dropInvite(res.roomId);
        });
    }

    createBtn.addEventListener("click", () => enterRoom("create-room", {
        cards: chosen.cards
    }, createBtn, menuError));

    createRaceBtn.addEventListener("click", () => enterRoom("create-race-room", chosen, createRaceBtn, menuError));

    byId("ownRoomBtn").addEventListener("click", () => {
        dropInvite();
        closeInvite();
        openMenu("landing");
    });

    joinBtn.addEventListener("click", () => {
        const code = parseCode(joinCodeInput.value);
        if (code.length === CODE_LENGTH) return joinRoom(code, joinBtn, joinError);
        joinError.textContent = "В коде 4 символа";
        joinCodeInput.focus();
    });
    inviteBtn.addEventListener("click", () => joinRoom(invited, inviteBtn, inviteError));

    // Место в комнате могло остаться за нами: сначала садимся на него
    function joinRoom(code, btn, errorEl) {
        const token = savedSeat(code), from = state.menu;
        const join = () => enterRoom("join-room", {
            roomId: code
        }, btn, errorEl, () => {
            if (state.mode === "network") return dropInvite(state.roomId); // прежняя комната осталась за нами
            if (btn !== joinBtn) return;
            codeFieldEl.classList.add("shake");
            // Следующая буква напишется поверх неверного кода. На телефоне клавиатуру не вызываем
            if (window.matchMedia("(hover: hover)").matches) joinCodeInput.focus();
            if (document.activeElement === joinCodeInput) joinCodeInput.select();
        });
        if (!token || !socket.connected) return join();
        btn.disabled = true;
        emitAck("rejoin", {
            roomId: code,
            token,
            free: true // место, где игрок сейчас сидит в другой вкладке, не отбираем
        }, res => {
            btn.disabled = false;
            if (state.mode === "local" || (state.mode === "menu" && state.menu !== from)) return;
            if (!res || res.error) return join();
            state.mode = "network";
            state.roomId = res.roomId;
            state.role = res.role;
            state.token = token;
            saveSession();
        });
    }
    codeFieldEl.addEventListener("animationend", () => codeFieldEl.classList.remove("shake"));

    function onCode(text, composing) {
        joinError.textContent = "";
        setCode(text, composing);
    }

    joinCodeInput.addEventListener("input", e => onCode(joinCodeInput.value, e.isComposing));
    joinCodeInput.addEventListener("compositionend", () => onCode(joinCodeInput.value));

    joinCodeInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            joinBtn.click();
            return;
        }
        // Раскладка русская, а код набирают по латинским буквам на клавишах
        const key = /^Key([A-Z])$/.exec(e.code || "");
        if (!key || /^[a-z]$/i.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        const from = joinCodeInput.selectionStart, to = joinCodeInput.selectionEnd;
        if (joinCodeInput.value.length - (to - from) >= CODE_LENGTH) return;
        joinCodeInput.setRangeText(key[1], from, to, "end");
        onCode(joinCodeInput.value);
    });

    joinCodeInput.addEventListener("paste", e => {
        const code = parseCode((e.clipboardData || window.clipboardData).getData("text") || "");
        e.preventDefault();
        if (code) onCode(code);
    });

    // Курсора в клетках не видно: пишем всегда в конец, а полный код — поверх
    ["focus", "click"].forEach(type => joinCodeInput.addEventListener(type, () => {
        const end = joinCodeInput.value.length;
        joinCodeInput.setSelectionRange(end === CODE_LENGTH ? 0 : end, end);
    }));

    [shareBtn, friendBtn].forEach(btn => btn.addEventListener("click", shareRoom));

    toggleSecretBtn.addEventListener("click", () => {
        secretShown = !secretShown;
        renderSecret();
    });

    function leaveLobby() {
        const next = activePlayers().find(p => p.id !== state.role);
        // Гость ничего не теряет: по той же ссылке он войдёт снова
        const question = next ? amHost() && `Выйти из комнаты? Хостом станет ${playerName(next)}.` :
            state.shared && "Выйти? Комната закроется, и по ссылке в неё уже не войти.";
        if (question && !confirm(question)) return;
        socket.emit("leave-room");
        clearSession();
        leaveToMenu();
    }

    function startRace() {
        startRaceBtn.disabled = botsBtn.disabled = true;
        lobbyError.textContent = "";
        emitAck("start-race", undefined, res => {
            startRaceBtn.disabled = botsBtn.disabled = false;
            if (res && res.error) lobbyError.textContent = res.error;
        });
    }
    startRaceBtn.addEventListener("click", startRace);
    // Друзей ждать не хочется: боты занимают места, и сразу начинаем. Новым комнатам этот выбор не достаётся
    botsBtn.addEventListener("click", () => {
        botsBtn.disabled = true;
        emitAck("set-room-settings", { bots: "easy" }, res => {
            botsBtn.disabled = false;
            if (!res || res.error) lobbyError.textContent = (res && res.error) || "Ошибка";
            else startRace();
        });
    });

    setSecretBtn.addEventListener("click", () => {
        const refuse = text => {
            setupError.textContent = text;
            buzz();
            renderSecret();
        };
        if (secret.length < 4) return refuse("Слово должно быть из 4–7 букв");
        if (state.mode === "local") return hotseatSetSecret(secret);
        setSecretBtn.disabled = true;
        emitAck("set-secret", {
            word: secret
        }, res => {
            setSecretBtn.disabled = false;
            if (!res || res.error) refuse((res && res.error) || "Ошибка");
        });
    });

    passDoneBtn.addEventListener("click", hotseatPassDone);

    nextRoundBtn.addEventListener("click", () => {
        if (leftAlone()) exitGame();
        else if (window.WordleFun) window.WordleFun.after(nextRound);
        else nextRound();
    });

    function nextRound() {
        if (nextRoundBtn.hidden || leftAlone()) return; // пока шёл мультик, соперники вышли
        if (state.gameMode === "solo") {
            nextRoundBtn.disabled = true;
            soloNextWord();
            return;
        }
        if (state.mode === "local") {
            nextRoundBtn.disabled = true;
            hotseatNextRound();
            return;
        }

        const focused = document.activeElement === nextRoundBtn; // выключенная кнопка теряет фокус
        nextRoundBtn.disabled = true;

        if (state.gameMode === "race") {
            // Второе нажатие снимает готовность
            emitAck("next-race-round", amReady() ? {
                ready: false
            } : undefined, res => {
                if (!res || res.error) {
                    const error = (res && res.error) || "Ошибка";
                    nextRoundBtn.disabled = false;
                    // Под итогом матча строки сообщений нет, есть строка над настройками
                    if (state.matchOver) matchSettings.say(error, "bad");
                    else flash(error, "warn");
                }
                // при успехе состояние кнопки придёт в applyServerState
                if (focused && !nextRoundBtn.hidden) {
                    nextRoundBtn.disabled = false;
                    nextRoundBtn.focus({ preventScroll: true });
                }
            });
        } else {
            emitAck("next-round", undefined, res => {
                nextRoundBtn.disabled = false;
                if (res && res.error) flash(res.error, "warn");
                else {
                    state.current = "";
                    resetKeyboard();
                }
            });
        }
    }

    function exitGame() {
        // Между раундами партия тоже идёт: кончается она только итогом матча
        if (state.mode === "network" && !(state.gameMode === "race" && state.matchOver)) {
            const othersStay = state.gameMode === "race" && activePlayers().length > 2;
            if (!confirm(othersStay ?
                    "Выйти из игры? Остальные продолжат без вас." :
                    "Выйти из игры? Соперник тоже покинет комнату.")) return;
        }
        if (state.mode === "network") {
            socket.emit("leave-room");
            clearSession();
        }
        leaveToMenu();
    }

    /* =====================================================================
       Физическая клавиатура
       ===================================================================== */
    // Буквы русской раскладки по месту клавиши: английскую переключать не нужно
    const KEY_LETTERS = { Backquote: "ё" };
    [
        ["KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight", "йцукенгшщзхъ"],
        ["KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote", "фывапролджэ"],
        ["KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period", "ячсмитьбю"]
    ].forEach(([codes, letters]) => codes.split(" ").forEach((code, i) => KEY_LETTERS[code] = letters[i]));

    // Русская буква нажатой клавиши при любой раскладке, "" — не буква
    function typedLetter(e) {
        const key = (e.key || "").toLowerCase(); // у автозаполнения клавиши нет
        return /^[а-яё]$/.test(key) ? key : KEY_LETTERS[e.code] || "";
    }

    const sheetOpen = () => !!document.querySelector("dialog[open]"); // пока открыта шторка, клавиши — её
    let tabbing = false; // по кнопкам ходят клавишей Tab, а не печатают
    document.addEventListener("pointerdown", () => tabbing = false, true);

    document.addEventListener("keydown", e => {
        if (e.key === "Tab") tabbing = true;
        if (e.ctrlKey || e.metaKey || e.altKey || sheetOpen()) return;
        const screen = appEl.dataset.screen, press = screen === "setup" ? typeSecret : screen === "game" && canType() ? handleKey : null;
        if (!press) return;

        if (e.key === "Backspace") {
            e.preventDefault();
            press("back", e.repeat);
            return;
        }
        if (e.key === "Enter") {
            // Дошли клавишей Tab до кнопки: нажимаем её, а слово не отправляем. В окошке карты фокус ставит сама игра
            if (e.target instanceof Element && e.target.closest(tabbing ? "button" : ".card-pop button")) return;
            e.preventDefault();
            press("enter", e.repeat);
            return;
        }

        const ch = normalize(typedLetter(e));
        if (ch) {
            tabbing = false;
            e.preventDefault();
            // «Запой» путает буквы и на настоящей клавиатуре
            press(window.WordleFun && screen === "game" ? window.WordleFun.becomes(ch) : ch, e.repeat);
        }
    });

    document.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey || sheetOpen()) return;
        if (e.key !== "Enter") return;
        if (appEl.dataset.screen === "local-pass") {
            e.preventDefault();
            passDoneBtn.click();
        }
    });

    // Пробел после раунда — главная кнопка: подтверждает готовность, а второй раз снимает
    document.addEventListener("keydown", e => {
        if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || sheetOpen()) return;
        const btn = { game: nextRoundBtn, "local-pass": passDoneBtn }[appEl.dataset.screen], focused = document.activeElement;
        // У кнопки в фокусе пробел свой
        if (!btn || btn.hidden || leftAlone() || (focused && focused.closest("button, input, a, summary"))) return;
        e.preventDefault();
        if (!e.repeat && !btn.disabled) btn.click();
    });

    document.addEventListener("mousedown", e => {
        if (e.target.closest && e.target.closest("button")) e.preventDefault();
    });

    /* =====================================================================
       Socket.IO
       ===================================================================== */
    socket.on("connect", () => {
        if (state.mode === "network") {
            disconnectedBannerEl.hidden = true;
            refreshKeyboardDisabled();
        }
        inviteError.textContent = "";
        if (state.mode === "local") return;

        const room = sessionStorage.getItem("wordle-room");
        const token = sessionStorage.getItem("wordle-token");
        if (room && token) {
            socket.emit("rejoin", {
                roomId: room,
                token
            }, res => {
                if (state.mode === "local") return;
                if (!res || res.error) {
                    clearSession();
                    // Уже вошли в другую комнату или ушли в другое меню: там сообщать не о чем
                    if (state.mode === "network" ? state.roomId !== room : state.menu !== "landing") return;
                    leaveToMenu();
                    menuError.textContent = res && res.closed ? "Соперник вышел, игра закончилась" : "Комната закрылась, пока вас не было";
                } else {
                    state.mode = "network";
                    state.roomId = res.roomId;
                    state.role = res.role;
                    state.token = token;
                }
            });
        }
    });

    socket.on("disconnect", () => {
        if (state.mode !== "network") return;
        disconnectedBannerEl.hidden = false;
        disconnectedBannerEl.textContent = "Нет связи, переподключаемся…";
        refreshKeyboardDisabled();
    });

    socket.on("state", s => {
        // Партия с ботом и другая комната чужих снимков не принимают
        if (state.mode !== "network" || (s.roomId && s.roomId !== state.roomId)) return;
        applyServerState(s);
    });

    socket.on("prank", data => {
        if (state.mode === "network" && data) fun("prank", data.kind);
    });

    socket.on("card", data => {
        if (state.mode === "network" && data) onCard(data);
    });

    socket.on("opponent-disconnected", () => {
        if (state.mode !== "network") return;
        state.disconnectedOpponent = true;
        renderDisconnectedBanner();
    });

    socket.on("opponent-left", info => {
        if (state.mode !== "network") return;
        const gone = (info && info.name) || "Соперник";
        const started = state.serverState !== "waiting";
        state.disconnectedOpponent = false;
        renderDisconnectedBanner();
        clearSession();

        // Говорим серверу, что мы тоже выходим (чистим socket.data на сервере)
        socket.emit("leave-room");

        leaveToMenu();
        menuError.textContent = `${gone} — выход из комнаты.` +
            (started ? " Техническая победа за вами!" : "");
    });

    socket.on("connect_error", err => {
        console.error("Socket error:", err.message);
        if (invited) inviteError.textContent = "Не удалось подключиться к серверу";
    });

    setInterval(() => {
        if (state.mode === "network" && state.gameMode === "race" &&
            state.serverState === "playing" && state.finishDeadline) {
            renderRaceTimer();
        }
    }, 1000);

    window.addEventListener("resize", () => {
        if (appEl.dataset.screen === "game" && inGameState()) renderGame();
        else if (appEl.dataset.screen === "lobby") renderLobby();
    });

    // Локальные режимы не работают без словаря
    if (!DICTIONARY.length) {
        soloBtn.disabled = true;
        hotseatBtn.disabled = true;
        localMenuError.hidden = false;
        localMenuError.textContent = "Словарь не загрузился — обновите страницу";
    }

    setCode("");
    fun("attach", funView);
    if (window.WordleAwards) {
        let films = 0;
        try {
            films = (JSON.parse(localStorage.getItem("wordle-fun-seen-v2")) || []).length;
        } catch (e) {}
        window.WordleAwards.init({ streak: soloStats.bestStreak, words: soloStats.totalWins, films });
    }
    readUrag();
    window.addEventListener("hashchange", () => {
        readUrag();
        applyUrag();
    });

    const inviteCode = new URLSearchParams(window.location.search).get("code");
    if (inviteCode && /^[A-Za-z0-9]{4}$/.test(inviteCode)) {
        // Зовут друзья — незаконченная партия на этом устройстве подождёт. Вход по ссылке — один раз. После перезагрузки страницы или обрыва связи
        // в комнату возвращает rejoin, повторный join-room выкинул бы из партии.
        const alreadyInRoom = sessionStorage.getItem("wordle-room") === inviteCode.toUpperCase();
        parked = true;
        if (alreadyInRoom) updateScreen();
        else showInvite(inviteCode.toUpperCase());
        if (!alreadyInRoom && nameChosen) {
            if (socket.connected) inviteBtn.click();
            else socket.once("connect", () => {
                // Пока ждали сервер, игрок мог заняться другим
                if (state.mode === "menu" && invited) inviteBtn.click();
            });
        } else if (!alreadyInRoom && window.matchMedia("(hover: hover)").matches) {
            // Сначала даём выбрать имя, Enter — войти. Экран появляется не сразу
            setTimeout(() => {
                nameInput.focus();
                nameInput.select();
            }, 180);
        }
    } else if (sessionStorage.getItem("wordle-room") || !restoreLocalState()) {
        updateScreen();
    }
    renderSoloStatsLine();
    renderHead();
    updateScreen();
})();