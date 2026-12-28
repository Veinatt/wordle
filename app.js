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
    const appEl = document.getElementById("app");
    const localBtn = document.getElementById("localBtn");
    const networkBtn = document.getElementById("networkBtn");
    const soloBtn = document.getElementById("soloBtn");
    const hotseatBtn = document.getElementById("hotseatBtn");
    const localMenuError = document.getElementById("localMenuError");
    const localBackBtn = document.getElementById("localBackBtn");
    const inviteHint = document.getElementById("inviteHint");
    const createBtn = document.getElementById("createBtn");
    const createRaceBtn = document.getElementById("createRaceBtn");
    const joinBtn = document.getElementById("joinBtn");
    const joinCodeInput = document.getElementById("joinCodeInput");
    const menuError = document.getElementById("menuError");
    const networkBackBtn = document.getElementById("networkBackBtn");
    const roomCodeDisplay = document.getElementById("roomCodeDisplay");
    const lobbyStatus = document.getElementById("lobbyStatus");
    const lobbyHeading = document.getElementById("lobbyHeading");
    const lobbySubheading = document.getElementById("lobbySubheading");
    const cancelLobbyBtn = document.getElementById("cancelLobbyBtn");
    const startRaceBtn = document.getElementById("startRaceBtn");
    const copyCodeBtn = document.getElementById("copyCodeBtn");
    const copyLinkBtn = document.getElementById("copyLinkBtn");
    const lobbyRoleEl = document.getElementById("lobbyRole");
    const secretInput = document.getElementById("secretInput");
    const toggleSecretBtn = document.getElementById("toggleSecretBtn");
    const setSecretBtn = document.getElementById("setSecretBtn");
    const setupError = document.getElementById("setupError");
    const setupHeading = document.getElementById("setupHeading");
    const setupBody = document.getElementById("setupBody");
    const waitHeading = document.getElementById("waitHeading");
    const passHeading = document.getElementById("passHeading");
    const passBody = document.getElementById("passBody");
    const passDoneBtn = document.getElementById("passDoneBtn");
    const boardEl = document.getElementById("board");
    const keyboardEl = document.getElementById("keyboard");
    const messageEl = document.getElementById("message");
    const nextRoundBtn = document.getElementById("nextRoundBtn");
    const secretReminderEl = document.getElementById("secretReminder");
    const disconnectedBannerEl = document.getElementById("disconnectedBanner");
    const opponentBoardsEl = document.getElementById("opponentBoards");
    const lobbyPlayersEl = document.getElementById("lobbyPlayers");
    const roundBadgeEl = document.getElementById("roundBadge");
    const exitBtn = document.getElementById("exitBtn");
    const gameExitBtn = document.getElementById("gameExitBtn");
    const raceTimerEl = document.getElementById("raceTimer");
    const standingsEl = document.getElementById("standings");
    const gameBottomEl = document.getElementById("gameBottom");
    const toolsEl = document.getElementById("tools");
    const soloStatsLine = document.getElementById("soloStatsLine");
    const matchSummaryEl = document.getElementById("matchSummary");
    // Боковые панели видны только на широком экране (та же граница в design.css)
    const soloResultEl = document.getElementById("soloResult");
    const trayBtn = document.getElementById("trayBtn");
    const trayEl = document.getElementById("tray");
    const lobbyCardsEl = document.getElementById("lobbyCards");
    const layoutEl = document.querySelector(".layout");
    const sideInfoEl = document.getElementById("sideInfo");
    const sideExtraEl = document.getElementById("sideExtra");
    const sideOpponentsEl = document.getElementById("sideOpponents");
    const wideQuery = window.matchMedia("(min-width: 1120px)");
    // Подсказка к элементу: { title, text, icon, tone, foot, tap } (tips.js)
    const tip = window.WordleTip || (node => node);
    /* =====================================================================
       Состояние
       ===================================================================== */
    const state = {
        mode: "menu", // 'menu' | 'local' | 'network'
        menu: "landing", // 'landing' | 'menu-local' | 'menu-network' — какой экран меню открыт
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
        randomLength: false,
        raceGoal: "accuracy",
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

    /* ---- Длина слова: выбирается в меню, общая для бота и соревнования ---- */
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

    let chosenWordLength = loadWordLength();

    /* ---- Режим соревнования: на точность или на скорость ---- */
    const RACE_GOAL_KEY = "wordle-race-goal-v1";
    const RACE_GOAL_HINTS = {
        accuracy: "Победит тот, кому хватит меньше попыток",
        speed: "Победит тот, кто угадает первым"
    };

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

    const nameInput = document.getElementById("nameInput");
    let nameChosen = false; // имя уже выбирали — по ссылке можно входить сразу
    try {
        nameInput.value = localStorage.getItem(NAME_KEY) || "";
        nameChosen = !!nameInput.value;
    } catch (e) {}
    if (!nameChosen) nameInput.value = randomName();
    nameInput.addEventListener("input", saveName);
    document.getElementById("randomNameBtn").addEventListener("click", () => {
        nameInput.value = randomName();
        saveName();
    });

    let chosenRaceGoal = "accuracy";
    try {
        if (localStorage.getItem(RACE_GOAL_KEY) === "speed") chosenRaceGoal = "speed";
    } catch (e) {}

    function setupGoalPicker() {
        const buttons = document.querySelectorAll("[data-goal]");
        const refresh = () => {
            buttons.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.goal === chosenRaceGoal)));
            document.getElementById("raceGoalHint").textContent = RACE_GOAL_HINTS[chosenRaceGoal];
        };
        buttons.forEach(btn => btn.addEventListener("click", () => {
            chosenRaceGoal = btn.dataset.goal;
            try {
                localStorage.setItem(RACE_GOAL_KEY, chosenRaceGoal);
            } catch (e) {}
            refresh();
        }));
        refresh();
    }

    /* ---- Бафы и дебафы в новой комнате ---- */
    const CARDS_KEY = "wordle-cards-v1";
    let chosenCards = true;
    try {
        chosenCards = localStorage.getItem(CARDS_KEY) !== "off";
    } catch (e) {}

    function setupCardsPicker() {
        const buttons = document.querySelectorAll("[data-cards]");
        const refresh = () => {
            buttons.forEach(btn => btn.setAttribute("aria-pressed", String((btn.dataset.cards === "on") === chosenCards)));
            document.getElementById("cardsHint").textContent = chosenCards ?
                "Открывайте буквы, ловите карты и кидайте их в соперников" : "Обычная игра без карт";
        };
        buttons.forEach(btn => btn.addEventListener("click", () => {
            chosenCards = btn.dataset.cards === "on";
            try {
                localStorage.setItem(CARDS_KEY, chosenCards ? "on" : "off");
            } catch (e) {}
            refresh();
        }));
        refresh();
    }

    function setupLengthPickers() {
        const pickers = document.querySelectorAll(".length-picker");
        const refresh = () => {
            pickers.forEach(picker => picker.querySelectorAll("button").forEach(btn => {
                btn.setAttribute("aria-pressed", String(btn.dataset.length === String(chosenWordLength)));
            }));
        };
        pickers.forEach(picker => [...WORD_LENGTHS, RANDOM_LENGTH].forEach(len => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.length = String(len);
            btn.textContent = len === RANDOM_LENGTH ? "Любая" : String(len);
            btn.setAttribute("aria-label", len === RANDOM_LENGTH ?
                "Любая длина, каждый раз случайная" :
                `${len} ${plural(len, ["буква", "буквы", "букв"])}`);
            btn.addEventListener("click", () => {
                chosenWordLength = len;
                try {
                    localStorage.setItem(WORD_LENGTH_KEY, String(len));
                } catch (e) {}
                refresh();
            });
            picker.appendChild(btn);
        }));
        refresh();
    }
    setupLengthPickers();
    setupGoalPicker();
    setupCardsPicker();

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
        if (!soloStatsLine) return;
        if (soloStats.totalGames === 0) {
            soloStatsLine.hidden = true;
            return;
        }
        soloStatsLine.hidden = false;
        soloStatsLine.textContent =
            `Серия: ${soloStats.streak} · Рекорд: ${soloStats.bestStreak}`;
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
    }

    function clearSession() {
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
    const SCREEN_FADE_OUT_MS = 150; // совпадает с длительностью анимации screen-out в styles.css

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
            return "menu-local";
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
        return "menu-network";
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
            if (changed) window.scrollTo(0, 0); // прокрутка прошлого экрана новому не нужна
            if (target === "game" && inGameState()) renderGame();
            fun("wake");
        };

        // Возврат назад, пока экран ещё гаснет, — просто оставляем его
        if (target === from || !fromEl) {
            show();
            return;
        }

        // Текущий экран плавно гаснет, и только потом сменяется data-screen —
        // новый экран появляется уже с анимацией появления (см. styles.css)
        fromEl.classList.add("is-leaving");
        screenTimer = setTimeout(() => {
            show();
            fromEl.classList.remove("is-leaving");
            screenTimer = null;
        }, SCREEN_FADE_OUT_MS);
    }

    function updateScreen() {
        const screen = computeScreen();
        setScreen(screen);
        // В лобби и в игре выход свой: «Выйти из комнаты» и кнопка в шапке
        exitBtn.hidden = state.mode === "menu" || screen === "lobby" || screen === "game";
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
       Доска
       ===================================================================== */
    let lastKeyboardHeight = 162;

    function keyboardHeight() {
        const wasHidden = keyboardEl.hidden;
        keyboardEl.hidden = false;
        const h = keyboardEl.offsetHeight;
        keyboardEl.hidden = wasHidden;
        if (h) lastKeyboardHeight = h;
        return lastKeyboardHeight;
    }

    // Поля соперников под доской (узкий экран): всегда шесть рядов
    function opponentSlot() {
        const count = Math.max(1, opponents().length);
        const gap = 2;
        const maxWidth = ((appEl.clientWidth || 340) - (count - 1) * 10) / count;
        const byHeight = window.innerHeight < 700 ? 8 : window.innerHeight < 800 ? 9 : 11;
        const tile = Math.max(5, Math.min(byHeight, Math.floor(maxWidth / state.wordLength) - gap));
        return {
            tile,
            gap,
            height: 30 + state.maxTries * (tile + gap)
        };
    }

    // Размер и место доски считаем так, будто клавиатура всегда на экране:
    // тогда в конце раунда доска не прыгает и не меняет размер
    function boardMetrics() {
        const n = state.wordLength;
        const rows = state.maxTries;
        const gap = window.innerWidth <= 420 ? ({
            4: 8,
            5: 7,
            6: 6,
            7: 5
        })[n] || 6 : 8;
        const height = appEl.dataset.screen === "game" ? appEl.clientHeight : window.innerHeight - 16;
        let reserved = 52 + 42 + 16 + TOOLS_HEIGHT + keyboardHeight(); // шапка, сообщение, отступы, кнопки помощи
        if (state.gameMode === "race" && !wideQuery.matches) reserved += opponentSlot().height;

        const cap = !wideQuery.matches || window.innerHeight < 900 ? 76 : window.innerHeight < 1000 ? 84 : 96;
        const byWidth = ((appEl.clientWidth || 340) - (n - 1) * gap) / n;
        const byHeight = (height - reserved - (rows - 1) * gap) / rows;
        const tile = Math.max(24, Math.floor(Math.min(byWidth, byHeight, cap)));
        const free = height - reserved - rows * tile - (rows - 1) * gap;
        return {
            tile,
            gap,
            top: Math.max(0, Math.floor(free / 2))
        };
    }

    function canType() {
        if (state.serverState !== "playing") return false;
        if (state.busy) return false;
        if (state.mode === "network" && !socket.connected) return false;
        if (state.mode === "network" && state.gameMode === "race") {
            return !state.myFinished;
        }
        return !state.isSetter;
    }

    function renderBoard() {
        if (!state.wordLength) {
            boardEl.innerHTML = "";
            return;
        }
        const n = state.wordLength;
        const {
            tile: tileSize,
            gap,
            top
        } = boardMetrics();
        boardEl.style.setProperty("--tile", tileSize + "px");
        boardEl.style.setProperty("--gap", gap + "px");
        boardEl.style.marginTop = top + "px";
        // Боковые панели начинаются на уровне доски; 52px — шапка игры
        layoutEl.style.setProperty("--board-top", 52 + top + "px");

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
        if (enterKey) enterKey.classList.toggle("ready", canType() && state.current.length === n);
        // Угаданные места просвечивают в строке ввода, пока там нет своей буквы
        const hints = [];
        visibleGuesses().forEach(g => g.result.forEach((mark, i) => {
            if (mark === "correct") hints[i] = g.guess[i];
        }));
        Object.assign(hints, state.known.letters);
        for (let r = 0; r < state.maxTries; r++) {
            const rowEl = boardEl.children[r];
            const g = state.guesses[r];
            const revealing = r === state.revealRow;
            rowEl.classList.toggle("active", r === editableRow);
            for (let c = 0; c < n; c++) {
                const tile = rowEl.children[c];
                const ch = g ? g.guess[c] : r === editableRow ? state.current[c] || "" : "";
                if (ch && !g && tile.textContent !== ch) replayClass(tile, "pop");
                tile.textContent = ch;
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
        node.addEventListener("animationend", () => node.classList.remove(name), {
            once: true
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
            caret: state.current.length,
            n: state.wordLength,
            tries: state.maxTries,
            typing: canType()
        };
    }

    function describeRoundEnd() {
        const race = state.gameMode === "race";
        const last = state.guesses[state.guesses.length - 1];
        const solved = !!last && last.result.every(mark => mark === "correct");
        const match = race && state.matchOver;
        const setter = isNetworkSetter(); // загадавший выигрывает, если слово не угадали
        const rivals = opponents(); // в мультике виден победитель, а если победил я — кто-то из соперников
        const rival = rivals.find(p => match ? state.matchWinners.includes(p.id) : p.id === state.winner) || rivals.find(p => !p.left);
        return {
            setter,
            race,
            won: setter ? state.serverState === "lost" : match ? state.matchWinners.includes(state.role) : race ? state.winner === state.role : state.serverState === "won",
            beaten: race && !!state.winner && state.winner !== state.role,
            match,
            tries: state.guesses.length,
            maxTries: state.maxTries,
            word: state.secret || (solved ? last.guess : ""),
            rival: rival && rival.name || ""
        };
    }

    function finishRound() {
        const end = roundEnd;
        roundEnd = null;
        if (end) fun("end", end);
    }

    function cancelReveal() {
        revealToken++;
        state.revealRow = -1;
        raceWinPending = false;
        roundEnd = null;
        fun("stop");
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
    function buildKeyboard() {
        if (keyboardEl.dataset.built === "1") return;
        keyboardEl.dataset.built = "1";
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
                    btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
                        'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
                        'aria-hidden="true"><path d="M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8.5L3 12z"/>' +
                        '<path d="m11 9.5 5 5m0-5-5 5"/></svg>';
                    btn.dataset.key = "back";
                } else {
                    btn.textContent = k;
                    btn.dataset.key = k;
                    state.keyEls[k] = btn;
                }
                btn.addEventListener("click", () => handleKey(k));
                rowEl.appendChild(btn);
            });
            keyboardEl.appendChild(rowEl);
        });
    }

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
    const TOOLS_HEIGHT = 60; // вместе с отступом; высота кнопок — .tools в design.css
    const WORDS_PER_ROUND = 1;
    const WORDS_KEY = "wordle-words-used"; // комната и сколько раз нажали: переживает перезагрузку
    let netWords = 0;

    function setNetWords(n) {
        netWords = n;
        try {
            sessionStorage.setItem(WORDS_KEY, `${state.roomId}:${n}`);
        } catch (e) {}
    }

    function loadNetWords() {
        try {
            const [room, n] = (sessionStorage.getItem(WORDS_KEY) || "").split(":");
            netWords = room === state.roomId ? Number(n) || 0 : 0;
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

    function showOpened(place, letter) {
        const row = boardEl.children[state.guesses.length];
        if (row && !prefersReducedMotion()) replayClass(row.children[place], "flip");
        note(`Открыта буква «${letter.toUpperCase()}», ${place + 1}-я по счёту`);
    }

    // Недоступная кнопка остаётся живой для подсказки: из неё видно, почему нажать нельзя
    function tool(icon, label, count, about, onClick) {
        const b = el("button", "tool");
        b.type = "button";
        b.setAttribute("aria-disabled", String(!count || !canType()));
        b.append(el("i", "", icon), el("span", "", label), el("b", "", count));
        b.addEventListener("click", onClick);
        return tip(b, { icon, ...about });
    }

    const cardsUi = window.WordleCards && window.WordleCards.hand({
        box: toolsEl,
        charging: () => state.isSetter ?
            "Чем меньше букв соперник откроет за попытку, тем больше заряда достанется вам" :
            "Новая жёлтая буква даёт 1, новая зелёная 2, попавший в вас дебаф 1" +
            (state.gameMode === "race" ? ". Проигранный раунд заряжает полностью" : ""),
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
            let top = toolsEl.getBoundingClientRect().top - gap - h;
            if (top < text.bottom) top = text.top - gap - h;
            if (row && row.getBoundingClientRect().bottom > top && row.getBoundingClientRect().top < top + h) top = board.top;
            return [[x - gap - w / 2, top + h / 2], [x + gap + w / 2, top + h / 2]];
        },
        take: (drop, kind, done) => emitAck("catch-card", {
            drop,
            kind
        }, res => done(!!res && !res.error)),
        say: (what, info, node) => {
            if (what === "fly") note("Ловите одну из двух карт!", 4500);
            else if (what === "caught") note(`Поймано: ${info.icon} ${info.name}`);
            else note("Упустили обе. Одно деление заряда осталось");
            fun("cards", {
                what,
                node
            });
        },
        helps: () => canType() || (state.busy && !state.isSetter),
        targets: kind => cardRivals().map(p => {
            const note = p.away ? "не в сети" : kind === "steal" ? (p.cards ? "" : "карт нет") : p.done ? "уже закончил" : "";
            return {
                id: p.id,
                name: p.name,
                note,
                off: !!note
            };
        }),
        play: (card, target, done) => emitAck("use-card", {
            card: card.id,
            target
        }, res => {
            done();
            if (!res || res.error) flash((res && res.error) || "Ошибка", "warn");
            else showPlayed(res);
        })
    });

    // Соперники одинаково для обоих сетевых режимов
    function cardRivals() {
        if (state.gameMode === "race") {
            return opponents().filter(p => !p.left).map(p => ({
                id: p.id,
                name: playerName(p),
                cards: p.cards,
                done: p.finished,
                away: !p.online
            }));
        }
        return [{
            id: state.role === "host" ? "guest" : "host",
            name: rivalName(),
            cards: state.opponentCards,
            done: !state.isSetter,
            away: state.disconnectedOpponent
        }];
    }

    // Что сделал мой баф. О дебафе расскажет событие card: его видят все
    function showPlayed(res) {
        const list = (res.letters || []).map(ch => ch.toUpperCase()).join(", ");
        if (res.kind === "letter") showOpened(res.place, res.letter);
        else if (res.kind === "xray") note(`В слове есть буква «${res.letter.toUpperCase()}»`);
        else if (res.kind === "broom") note(`Этих букв нет: ${list}`);
        else if (res.kind === "shield") note("Щит поставлен");
        else if (res.kind === "bounce") note("Бумеранг наготове");
        else if (res.kind === "only") note(`Слово только из этих букв: ${list}`);
        else if (res.kind === "steal") note(`Ваша добыча: ${window.WordleCards.about(res.loot).name}`);
    }

    function onCard(e) {
        if (!inGameState() || !window.WordleCards) return;
        const info = window.WordleCards.about(e.kind), me = state.role;
        if (e.kind === "steal") {
            if (e.from !== me) note(`${seatName(e.from)}: ${info.icon} кража${e.to === me ? " вашей карты" : ` у игрока ${seatName(e.to)}`}`);
            return;
        }
        const end = {
            blocked: " · щит отбил",
            returned: " · бумеранг вернул"
        }[e.outcome] || "";
        note(`${seatName(e.from)} → ${e.to === me ? "вам" : seatName(e.to)}: ${info.icon} ${info.name}${end}`, 3200);
        const victim = e.outcome === "hit" ? e.to : e.outcome === "returned" ? e.from : null;
        if (victim === me && state.serverState === "playing") fun("debuff", e.kind);
        else if (e.outcome === "blocked" && e.to === me) fun("blocked");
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
                nodes.push(tool("🔮", "Слово", left, {
                    title: "Подходящее слово",
                    text: "Впишет в строку слово, которое не спорит с открытыми цветами",
                    foot: left ? (solo ? "Один раз на каждое слово" : "Один раз за раунд") : (solo ? "На это слово уже потрачено" : "В этом раунде уже потрачено")
                }, useWord));
                if (solo) {
                    nodes.push(tool("🔑", "Буква", hints, {
                        title: "Буква за серию",
                        text: "Откроет одну букву на своём месте",
                        foot: hints ? `Даётся за каждые ${HINT_EVERY} победы подряд` : `Угадайте ${HINT_EVERY} слова подряд, чтобы получить`
                    }, useStreakHint));
                }
            }
            if (my) nodes.push(...cardsUi.render(my));
            else if (cardsUi) cardsUi.reset();
            // Открытое окошко карты живёт рядом с кнопками, его не трогаем
            toolsEl.querySelectorAll(".tool").forEach(node => node.remove());
            toolsEl.prepend(...nodes);
            toolsEl.hidden = !nodes.length;
        }
        // Карты вылетают, когда открылся последний ряд
        if (my && appEl.dataset.screen === "game" && (state.revealRow < 0 || !my.drop)) cardsUi.fly(my.drop);
    }

    /* =====================================================================
       Ввод
       ===================================================================== */
    function handleKey(k) {
        if (!canType()) return;

        if (k === "enter") {
            submitGuess();
        } else if (k === "back") {
            if (state.current.length > 0) {
                state.current = state.current.slice(0, -1);
                renderBoard();
                fun("key", "back");
            }
        } else {
            if (state.current.length < state.wordLength) {
                state.current += k;
                renderBoard();
                fun("key", k);
            }
        }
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
        const timer = setTimeout(finish, 6000);

        socket.emit("guess", {
            word: state.current
        }, res => {
            finish();
            // При успехе ряд заполнит state с сервера — он же очистит ввод
            if (res && res.error) flash(res.error, "warn");
        });
    }

    /* =====================================================================
       Режим «Друг с другом» на одном устройстве
       ===================================================================== */
    function startHotseat() {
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
        const n = normalize(word).replace(/\s+/g, "");
        if (n.length < 4 || n.length > 7) {
            setupError.textContent = "Слово должно быть из 4–7 букв";
            return;
        }
        if (!/^[а-я]+$/.test(n)) {
            setupError.textContent = "Только русские буквы";
            return;
        }
        setupError.textContent = "";
        hotseat.secret = n;
        hotseat.wordLength = n.length;
        hotseat.guesses = [];
        hotseat.words = 0;
        hotseat.phase = "pass";
        secretInput.value = "";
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
        const len = chosenWordLength === RANDOM_LENGTH ?
            WORD_LENGTHS[Math.floor(Math.random() * WORD_LENGTHS.length)] :
            chosenWordLength;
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

    function note(text, ms = 2600) {
        noteUntil = Date.now() + ms;
        messageEl.textContent = text;
        messageEl.className = "note";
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
        const prevRound = state.round;
        const prevGuessCount = state.guesses.length;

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
        state.randomLength = !!s.randomLength;
        state.raceGoal = s.raceGoal || "accuracy";
        state.myScore = s.myScore || 0;
        state.opponentScore = s.opponentScore || 0;
        state.totalRounds = s.totalRounds || 5;
        state.matchOver = !!s.matchOver;
        state.matchWinners = s.matchWinners || [];
        state.roundHistory = s.roundHistory || [];
        state.finishDeadline = s.finishDeadline || null;
        if (state.mode === "network") renderDisconnectedBanner();

        // Раунд могло закрыть время — недописанное слово в новый не переносим
        if (state.gameMode === "race" && prevState === "finished" && s.state === "playing") {
            state.current = "";
        }
        if (state.mode === "network" && state.guesses.length > prevGuessCount) state.current = "";
        if (state.mode === "network" && s.state === "playing" && prevState !== "playing") {
            // После перезагрузки страницы раунд тот же, иначе начался новый
            if (prevState === "landing") loadNetWords();
            else setNetWords(0);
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

        /* ---- Лобби ---- */
        if (state.serverState === "waiting") {
            const isRace = state.gameMode === "race";
            const isHost = isRace ? state.role === state.hostId : state.role === "host";
            const count = activePlayers().length;
            roomCodeDisplay.replaceChildren(...(state.roomId || "----").split("").map(ch => el("span", "", ch)));
            startRaceBtn.hidden = !(isRace && isHost && count >= 2);
            renderLobbyPlayers();
            renderLobbyCards();
            lobbyRoleEl.hidden = isRace; // своё место уже подсвечено в списке игроков

            if (isHost) {
                lobbyHeading.textContent = "Комната создана";
                lobbyRoleEl.textContent = "Вы — хост";
                lobbySubheading.textContent = isRace ?
                    "Отправьте друзьям код или ссылку:" :
                    "Отправьте другу код или ссылку:";
                if (!isRace) lobbyStatus.textContent = "Ожидание второго игрока…";
                else if (count < 2) lobbyStatus.textContent = "Ждём игроков — нужен хотя бы ещё один";
                else if (count < state.maxPlayers) lobbyStatus.textContent = "Можно начинать или подождать остальных";
                else lobbyStatus.textContent = "Все в сборе. Нажмите «Начать игру»";
                cancelLobbyBtn.textContent = "Отменить";
            } else {
                lobbyHeading.textContent = "Лобби";
                lobbyRoleEl.textContent = "Вы — гость";
                lobbySubheading.textContent = "Код комнаты:";
                lobbyStatus.textContent = "Хост ещё не нажал «Начать игру»";
                cancelLobbyBtn.textContent = "Выйти из комнаты";
            }
        } else {
            startRaceBtn.hidden = true;
        }

        /* ---- Turn-based setup ---- */
        if (state.gameMode === "turn" && state.serverState === "setting") {
            if (state.mode === "local") {
                const setterNum = hotseat.setter === "p1" ? 1 : 2;
                const guesserNum = setterNum === 1 ? 2 : 1;
                setupHeading.textContent = `Раунд ${state.round}. Игрок ${setterNum} загадывает слово`;
                setupBody.textContent = `Игрок ${guesserNum}, отвернитесь. Слово будет скрыто.`;
                setupError.textContent = "";
            } else if (state.isSetter) {
                setupHeading.textContent = `Раунд ${state.round}. Загадайте слово`;
                setupBody.textContent = `Угадывает ${rivalName()}. Слово скрыто, соперник его не увидит.`;
                setupError.textContent = "";
            } else {
                waitHeading.textContent = `Раунд ${state.round}. ${rivalName()} загадывает слово`;
            }
        }

        /* ---- Local pass ---- */
        if (state.serverState === "pass" && state.mode === "local") {
            const guesserNum = hotseat.setter === "p1" ? 2 : 1;
            passHeading.textContent = `Передайте устройство Игроку ${guesserNum}`;
            passBody.textContent = `Игрок ${guesserNum} будет угадывать слово.`;
        }

        /* ---- Игровые состояния ---- */
        if (inGameState()) {
            buildKeyboard();
            if (prevRound !== state.round || state.guesses.length < state.animatedGuessCount) {
                cancelReveal();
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

        if (state.mode === "local") saveLocalState();
        saveSession();
    }

    /* =====================================================================
       Рендеры
       ===================================================================== */

    /* ---- Игроки гонки ---- */
    function activePlayers() {
        return state.players.filter(p => !p.left);
    }

    function opponents() {
        return state.players.filter(p => p.id !== state.role);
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

    function renderLobbyPlayers() {
        const show = state.gameMode === "race";
        lobbyPlayersEl.hidden = !show;
        lobbyPlayersEl.innerHTML = "";
        if (!show) return;
        const title = document.createElement("div");
        title.className = "lobby-players-title";
        title.textContent = `Игроков: ${state.players.length} из ${state.maxPlayers} · ` +
            (state.randomLength ? "длина слова меняется каждый раунд" : `слово из ${state.wordLength} букв`) +
            (state.raceGoal === "speed" ? " · на скорость" : " · на точность");
        lobbyPlayersEl.appendChild(title);
        for (let number = 1; number <= state.maxPlayers; number++) {
            const p = state.players.find(q => q.number === number);
            const slot = document.createElement("div");
            slot.className = "lobby-player" + (p ? "" : " empty") +
                (p && p.id === state.role ? " me" : "");
            slot.textContent = !p ? "Свободно" :
                (p.name || `Игрок ${number}`) +
                (p.id === state.role ? " — вы" : p.id === state.hostId ? " — хост" : "") +
                (p.online ? "" : " (не в сети)");
            lobbyPlayersEl.appendChild(slot);
        }
    }

    // Все карты комнаты: пока игра не началась, можно посмотреть, что какая делает.
    // На широком экране они в боковой панели, на узком — под кнопками лобби
    function codexCard() {
        const { kinds, about, describe } = window.WordleCards, grid = el("div", "codex");
        kinds.forEach(kind => {
            const info = about(kind), b = el("button", info.bad ? "bad" : "good", info.icon);
            b.type = "button";
            b.dataset.tipTap = "";
            b.setAttribute("aria-label", info.name);
            grid.append(describe(b, info));
        });
        return sideCard("Бафы и дебафы", el("p", "side-note",
            "Новые буквы копят заряд. Полный заряд выпускает две карты, поймать можно одну. Бафы помогают вам, дебафы летят в соперников"), grid);
    }

    function renderLobbyCards() {
        lobbyCardsEl.hidden = !state.cards || !window.WordleCards || wideQuery.matches;
        if (!lobbyCardsEl.hidden && !lobbyCardsEl.childElementCount) lobbyCardsEl.append(codexCard());
    }

    function renderNextButton() {
        let show = isRoundOver();
        if (state.gameMode === "race") show = show && activePlayers().length >= 2;
        else if (state.mode === "network") show = show && state.hasHost && state.hasGuest;
        nextRoundBtn.hidden = !show;
        if (!show) return;

        nextRoundBtn.disabled = false;
        const race = state.gameMode === "race", ready = race && amReady();
        let label;
        if (state.gameMode === "solo") {
            label = "Следующее слово";
        } else if (state.gameMode === "turn") {
            label = isNetworkSetter() ? "Следующий раунд" : "Следующий раунд — загадать слово";
        } else {
            const active = activePlayers(), count = active.filter(p => p.ready).length;
            label = ready ? "Вы готовы" : state.matchOver ? "Сыграть ещё раз" : "Следующий раунд";
            if (active.length === 2) label += ready ? ", ждём соперника…" : count ? " (соперник готов)" : "";
            else if (count) label += ready ? `, ждём остальных: ${count} из ${active.length}` : ` (готовы ${count} из ${active.length})`;
        }
        const text = el("span", "", label);
        if (ready) text.append(el("small", "", "Нажмите ещё раз, чтобы отменить"));
        nextRoundBtn.classList.toggle("ready", ready);
        if (race) nextRoundBtn.setAttribute("aria-pressed", String(ready));
        else nextRoundBtn.removeAttribute("aria-pressed");
        nextRoundBtn.replaceChildren(text, el("kbd", "", "Пробел"));
    }

    // Готовность к следующему раунду гонки
    function amReady() {
        return activePlayers().some(p => p.id === state.role && p.ready);
    }

    // Весь игровой экран. Итог раунда появляется, только когда открылся последний ряд
    function renderGame() {
        const over = isRoundOver();
        const matchEnd = over && state.gameMode === "race" && state.matchOver;
        appEl.classList.toggle("is-round-over", over);
        appEl.classList.toggle("is-match-over", matchEnd);
        appEl.classList.toggle("is-setter", isNetworkSetter());

        boardEl.hidden = matchEnd;
        messageEl.hidden = matchEnd;
        matchSummaryEl.hidden = !matchEnd;
        keyboardEl.hidden = over || isNetworkSetter();

        if (state.revealRow < 0) renderRoundBadge();
        renderRaceTimer();
        renderBoard();
        renderOpponentBoards();
        renderStandings();
        renderSoloResult();
        renderSecretReminder();
        if (matchEnd) renderMatchSummary();
        else renderGameMessage();
        renderNextButton();
        renderTools();
        renderTray();
        refreshKeyboardDisabled();
        if (state.revealRow < 0) renderSidePanels();
    }

    function formatMatchTime(sec) {
        if (sec === null || sec === undefined || !isFinite(Number(sec))) return "—";
        return Number(sec).toFixed(1).replace(".", ",") + " с";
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
        const parts = [`${res.tries} поп.`, formatMatchTime(res.time)];
        return (state.raceGoal === "speed" ? parts.reverse() : parts).join(" · ");
    }

    function byScore(a, b) {
        return b.score - a.score || a.number - b.number;
    }

    // Счёт всех игроков после раунда; на широком экране он в левой панели
    function renderStandings() {
        const show = isRoundOver() && state.gameMode === "race" &&
            !state.matchOver && !wideQuery.matches;
        standingsEl.hidden = !show;
        standingsEl.replaceChildren();
        if (!show) return;
        const head = el("div", "standing-head");
        head.append(el("span", "", "Этот раунд"), el("span", "", "Победы"));
        standingsEl.append(head);
        state.players.slice().sort(byScore).forEach(p => {
            const row = el("div", "standing-row" + (p.id === state.role ? " me" : ""));
            row.append(el("span", "standing-name", playerName(p)),
                el("span", "standing-detail", p.left ? "вышел" : resultText(lastRoundResult(p))),
                el("b", "", p.score));
            standingsEl.append(row);
        });
    }

    function renderMatchSummary() {
        const winners = state.matchWinners;
        const iWon = winners.includes(state.role);
        const names = state.players.filter(p => winners.includes(p.id));
        const best = names.length ? names[0].score : 0;
        const winsText = `${best} ${plural(best, ["победа", "победы", "побед"])} из ${state.totalRounds}`;
        let title, titleClass, subtitle;
        if (iWon && winners.length === 1) {
            title = "Вы победили в матче!";
            titleClass = "win";
            subtitle = winsText;
        } else if (iWon) {
            title = "Ничья в матче!";
            titleClass = "draw";
            subtitle = names.map(p => escapeHtml(playerName(p))).join(" и ") + ` — по ${best}`;
        } else {
            title = "Вы проиграли матч";
            titleClass = "lose";
            subtitle = (names.length > 1 ? "Победители: " : "Победитель: ") + names.map(p => escapeHtml(playerName(p))).join(" и ") + ` — ${winsText}`;
        }

        const roundWinner = state.players.find(p => p.id === state.winner);
        const lastRound = `${roundWinner ? playerName(roundWinner) : "ничья"}: ${raceRoundOutcome().why}`;

        const columns = state.players.filter(p => p.id === state.role).concat(opponents());
        const headHtml = columns.map(p =>
            `<th>${escapeHtml(playerName(p))}${p.left ? "<small>вышел</small>" : ""}</th>`).join("");
        const rowsHtml = state.roundHistory.map(h => {
            const cells = columns.map(p => {
                const res = h.results[p.id];
                if (!res) return "<td>—</td>";
                const time = formatMatchTime(res.time);
                const tries = res.tries + " поп.";
                const [main, detail] = !res.solved ? [missText(res), res.time === null ? tries : time] :
                    state.raceGoal === "speed" ? [time, tries] : [tries, time];
                return `<td class="${h.winner === p.id ? "ms-win" : ""}">${main}<small>${detail}</small></td>`;
            }).join("");
            return `<tr><td class="ms-round">${h.round}</td>${cells}</tr>`;
        }).join("");
        const totalHtml = columns.map(p => `<td>${p.score}</td>`).join("");

        matchSummaryEl.innerHTML = `
      <div class="ms-title ${titleClass}">${title}</div>
      <div class="ms-subtitle">${subtitle}<br>Последний раунд — ${escapeHtml(lastRound)}</div>
      <div class="ms-table-wrap">
        <table class="ms-table">
          <thead><tr><th>Раунд</th>${headHtml}</tr></thead>
          <tbody>${rowsHtml}<tr class="ms-total"><td class="ms-round">Побед</td>${totalHtml}</tr></tbody>
        </table>
      </div>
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
        renderRoundText();
        // Готовые щит и бумеранг видит только их хозяин
        if (!state.my || state.serverState !== "playing" || !window.WordleCards) return;
        ["shield", "bounce"].filter(kind => state.my[kind]).forEach(kind => {
            const info = window.WordleCards.about(kind), mark = el("button", "guard", info.icon), title = `${info.name} наготове`;
            mark.type = "button";
            mark.setAttribute("aria-label", title);
            roundBadgeEl.append(" ", tip(mark, {
                title,
                text: info.text,
                icon: info.icon,
                tone: "good",
                foot: "Соперники этого не видят",
                tap: true
            }));
        });
    }

    function renderRoundText() {
        if (!state.round) {
            roundBadgeEl.hidden = true;
            return;
        }
        roundBadgeEl.hidden = false;

        if (state.gameMode === "race") {
            const me = state.players.find(p => p.id === state.role);
            const myScore = me ? me.score : 0;
            let text = `Раунд ${state.round} из ${state.totalRounds}`;
            if (isRoundOver() && state.matchOver) text = "Матч окончен";
            else if (opponents().length === 1) text += ` · ${myScore}:${opponents()[0].score}`;
            else if (!wideQuery.matches) text += ` · ваших побед: ${myScore}`;
            roundBadgeEl.textContent = text;
            return;
        }

        if (state.gameMode === "solo") {
            const recClass = soloStats.recordBroken ? "record-beaten" : "";

            roundBadgeEl.innerHTML =
                `Слово ${solo.round} · Рекорд: <span class="${recClass}">${soloStats.bestStreak}</span>`;
            return;
        }

        let roleText = "";
        let scoreText = "";
        if (state.mode === "local") {
            const setterNum = hotseat.setter === "p1" ? 1 : 2;
            const guesserNum = setterNum === 1 ? 2 : 1;
            if (state.serverState === "playing") roleText = `Игрок ${guesserNum} угадывает`;
            scoreText = ` · ${hotseat.score.p1}:${hotseat.score.p2}`;
        } else {
            if (state.serverState === "playing") roleText = state.isSetter ? "угадывает соперник" : "угадываете вы";
            scoreText = ` · ${state.myScore}:${state.opponentScore}`;
        }
        roundBadgeEl.textContent = `Раунд ${state.round}` + scoreText + (roleText ? " · " + roleText : "");
    }

    function opponentStatus(p) {
        if (p.left) return "вышел";
        if (state.serverState === "finished") return resultText(lastRoundResult(p));
        if (p.solved) return "угадал";
        if (p.finished) return "не угадал";
        if (!p.online) return "не в сети";
        return `${p.tries} из ${state.maxTries}`;
    }

    function sideOpponentTile(count) {
        const width = sideOpponentsEl.clientWidth || 260;
        const byWidth = width / state.wordLength - 4;
        const byHeight = ((window.innerHeight - 24 - 52 - boardMetrics().top) / count - 48) / state.maxTries - 4;
        return Math.max(10, Math.min(38, Math.floor(Math.min(byWidth, byHeight))));
    }

    // Чужое поле — всегда шесть рядов, чтобы был виден остаток попыток
    function renderOpponentBoards() {
        const wide = wideQuery.matches;
        // Сбоку поля остаются и после раунда: можно посмотреть, кто как шёл
        const show = state.mode === "network" && state.gameMode === "race" &&
            (wide ? !(isRoundOver() && state.matchOver) : !isRoundOver());
        if (wide && opponentBoardsEl.parentElement !== sideOpponentsEl) {
            sideOpponentsEl.append(opponentBoardsEl);
        } else if (!wide && opponentBoardsEl.parentElement === sideOpponentsEl) {
            gameBottomEl.before(opponentBoardsEl);
        }
        opponentBoardsEl.hidden = !show;
        sideOpponentsEl.hidden = !(show && wide);
        opponentBoardsEl.replaceChildren();
        if (!show) return;

        const list = opponents();
        const slot = opponentSlot();
        opponentBoardsEl.style.setProperty("--opp-tile", (wide ? sideOpponentTile(list.length) : slot.tile) + "px");
        opponentBoardsEl.style.setProperty("--opp-gap", (wide ? 4 : slot.gap) + "px");

        list.forEach(p => {
            const status = opponentStatus(p);
            const wrap = el("div", "opponent-board-wrap" +
                (p.left || !p.online ? " away" : "") +
                (p.solved ? " solved" : p.finished ? " failed" : "") +
                (isRoundOver() && state.winner === p.id ? " winner" : ""));
            wrap.setAttribute("aria-label", `${playerName(p)}: ${status}`);
            const label = el("div", "opponent-board-label");
            label.append(el("span", "opp-name", playerName(p)),
                ...(state.cards && !p.left ? [rivalHand(p.cards)] : []), el("span", "opp-status", status));
            const board = el("div", "opponent-board");
            for (let r = 0; r < state.maxTries; r++) {
                const rowEl = el("div", "opp-row");
                for (let c = 0; c < state.wordLength; c++) {
                    rowEl.append(el("div", "opp-tile " + ((p.results[r] || [])[c] || "")));
                }
                board.append(rowEl);
            }
            wrap.append(label, board);
            opponentBoardsEl.append(wrap);
        });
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

    /* ---- Трей: кто кому что кинул. На широком экране он в левой панели, на узком — под кнопкой ---- */
    const OUTCOMES = {
        hit: "попадание",
        blocked: "щит отбил",
        returned: "бумеранг вернул",
        stolen: "карта украдена",
        help: "подсказка себе"
    };
    let traySeen = null; // номер последнего события, которое игрок уже видел

    function feedRows(limit) {
        const rows = [];
        let round = state.round;
        state.feed.slice(-limit).reverse().forEach(e => {
            if (e.round !== round) rows.push(el("div", "feed-round", `Раунд ${round = e.round}`));
            const info = window.WordleCards.about(e.kind), row = el("div", "feed-row" + (e.to === state.role ? " mine" : "")), text = el("div");
            const who = seatName(e.from) + (e.to ? ` → ${e.to === state.role ? "вы" : seatName(e.to)}` : "");
            text.append(el("b", "", who), el("span", "", `${info.name} · ${OUTCOMES[e.outcome] || ""}`));
            row.append(el("i", info.bad ? "bad" : "good", info.icon), text);
            rows.push(window.WordleCards.describe(row, info));
        });
        return rows.length ? rows : [el("p", "side-note", "Пока никто ничего не кинул")];
    }

    function trayCard() {
        return sideCard("Кто кому что кинул", ...feedRows(window.innerHeight < 860 ? 5 : 8));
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
        const card = el("section", "side-card");
        card.append(el("h2", "side-title", title), ...children);
        return card;
    }

    function sideRow(label, value, className) {
        const row = el("div", "side-row" + (className ? " " + className : ""));
        row.append(el("span", "", label), el("b", "", value));
        return row;
    }

    function legendCard() {
        const items = [
            ["correct", "А", "буква на своём месте"],
            ["present", "Б", "буква есть, но в другом месте"],
            ["absent", "В", "этой буквы в слове нет"]
        ].map(([mark, letter, text]) => {
            const row = el("div", "legend-row");
            row.append(el("div", "tile " + mark, letter), el("span", "", text));
            return row;
        });
        return sideCard("Что значат цвета", ...items);
    }

    function rulesCard() {
        const list = el("ul", "side-list");
        const anyWord = state.mode !== "menu" && state.gameMode === "turn";
        [anyWord ? "Загадать можно любое слово, даже выдуманное" :
            "Загадано существительное в единственном числе",
            "В слове от 4 до 7 букв, на отгадку 6 попыток",
            "«Ё» и «Е» — одна и та же буква"
        ].forEach(text => list.append(el("li", "", text)));
        return sideCard("Как играть", list);
    }

    function soloStatsCard() {
        const games = soloStats.totalGames;
        if (!games) {
            return sideCard("Ваша статистика",
                el("p", "side-note", "Сыграйте против бота — здесь появятся серия и рекорд"));
        }
        const toRecord = soloStats.bestStreak - soloStats.streak;
        const card = sideCard("Против бота",
            sideRow("Серия побед", soloStats.streak, "big"),
            sideRow("Рекорд", soloStats.bestStreak),
            ...(wideQuery.matches ? [sideRow("Подсказок «Буква»", soloStats.hints)] : []),
            ...(toRecord > 0 ? [sideRow("До рекорда", toRecord, "to-record")] : []),
            sideRow("Сыграно слов", games),
            sideRow("Угадано", Math.round(soloStats.totalWins / games * 100) + "%"));
        card.classList.add("stats-card");
        return card;
    }

    // На узком экране боковой панели нет — статистику показываем после каждого слова
    function renderSoloResult() {
        const show = isRoundOver() && state.gameMode === "solo" && !wideQuery.matches;
        soloResultEl.hidden = !show;
        soloResultEl.replaceChildren(...(show ? [soloStatsCard()] : []));
    }

    function raceRulesCard() {
        const list = el("ul", "side-list");
        ["Слово одно на всех, в матче 5 раундов",
            ...(state.raceGoal === "speed" ? [
                "На скорость: раунд берёт тот, кто угадал первым, и раунд сразу заканчивается",
                "Число попыток не важно, но их всего 6"
            ] : [
                "На точность: раунд берёт тот, кто угадал за меньшее число попыток, при равенстве — кто раньше",
                "Когда первый закончил, у остальных есть минута"
            ])
        ].forEach(text => list.append(el("li", "", text)));
        return sideCard("Как проходит матч", list);
    }

    function raceCards() {
        const pips = el("div", "round-pips");
        for (let n = 1; n <= state.totalRounds; n++) {
            const h = state.roundHistory.find(q => q.round === n);
            pips.append(el("span", !h ? (n === state.round ? "now" : "") :
                h.winner === state.role ? "won" : "played", n));
        }
        const standings = state.players.slice().sort(byScore)
            .map(p => sideRow(playerName(p) + (p.left ? " (вышел)" : ""), p.score,
                p.id === state.role ? "me" : ""));
        const cards = [sideCard(state.matchOver ? "Итоговые места" : "Победы в раундах", pips, ...standings)];
        if (state.cards && !state.matchOver && window.WordleCards) cards.push(trayCard());

        if (state.roundHistory.length && !state.matchOver) {
            const rounds = state.roundHistory.map(h => {
                const winner = state.players.find(p => p.id === h.winner);
                return sideRow(`Раунд ${h.round}`, winner ?
                    `${playerName(winner)} · ${resultText(h.results[winner.id])}` : "никто не угадал");
            });
            cards.push(sideCard("Прошлые раунды", ...rounds));
        }
        return cards;
    }

    function myMatchCard() {
        const mine = state.roundHistory.map(h => h.results[state.role]).filter(Boolean);
        const solved = mine.filter(res => res.solved);
        const rows = [sideRow("Угадано слов", `${solved.length} из ${mine.length}`)];
        if (solved.length) {
            const average = solved.reduce((sum, res) => sum + res.tries, 0) / solved.length;
            rows.push(sideRow("Попыток в среднем", average.toFixed(1).replace(".", ",")),
                sideRow("Лучшее время", formatMatchTime(Math.min(...solved.map(res => res.time)))));
        }
        return sideCard("Ваш матч", ...rows);
    }

    function turnScoreCard() {
        if (state.mode === "local") {
            return sideCard("Счёт",
                sideRow("Игрок 1", hotseat.score.p1),
                sideRow("Игрок 2", hotseat.score.p2));
        }
        return sideCard("Счёт",
            sideRow("Вы", state.myScore, "me"),
            sideRow(rivalName(), state.opponentScore),
            ...(state.cards ? [sideRow("Карт у соперника", state.opponentCards)] : []));
    }

    function renderSidePanels() {
        let info, extra;
        if (!inGameState()) {
            info = [rulesCard(), legendCard()];
            const online = state.mode === "network", race = online && state.gameMode === "race", codex = online && state.cards && !!window.WordleCards;
            extra = [...(race ? [raceRulesCard()] : []), ...(codex ? [codexCard()] : []), ...(race || codex ? [] : [soloStatsCard()])];
        } else if (state.gameMode === "race") {
            info = raceCards();
            extra = state.matchOver ? [myMatchCard()] : [];
        } else {
            info = state.gameMode !== "solo" ? [turnScoreCard()] : soloStats.totalGames ? [soloStatsCard()] : [];
            if (state.mode === "network" && state.cards && window.WordleCards) info.push(trayCard());
            extra = [];
        }
        sideInfoEl.replaceChildren(...info);
        sideExtraEl.replaceChildren(...extra);
        if (state.gameMode !== "race" || !inGameState()) sideOpponentsEl.hidden = true;
    }

    // Слово показываем, только если его нет на доске: угаданный ряд уже всё сказал
    function renderSecretReminder() {
        const over = isRoundOver();
        const last = state.guesses[state.guesses.length - 1];
        const solved = !!last && last.guess === state.secret;
        const matchEnd = over && state.gameMode === "race" && state.matchOver;
        const setterPlaying = isNetworkSetter() && state.serverState === "playing";
        const show = !!state.secret && (setterPlaying || matchEnd || (over && !solved));
        secretReminderEl.hidden = !show;
        secretReminderEl.replaceChildren();
        if (!show) return;
        const word = el("span", "secret-word");
        Array.from(state.secret.toUpperCase()).forEach(ch => word.append(el("span", "secret-letter", ch)));
        secretReminderEl.append(el("span", "secret-label",
            setterPlaying ? "Ваше слово" : matchEnd ? `Слово ${state.round}-го раунда` : "Загаданное слово"), word);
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
        const who = iWon ? "Вы победили" : `Победитель: ${playerName(winner)}`;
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
        const me = state.players.find(p => p.id === state.role);
        const { who, why } = raceRoundOutcome();
        messageEl.replaceChildren(el("b", "result-who", who), el("span", "result-why", why));
        messageEl.className = state.winner === state.role ? "win" : me && me.solved ? "near" : "lose";
    }

    function renderGameMessage() {
        if (state.serverState === "playing" && Date.now() < noteUntil) return;
        // Раунд уже решён, но последний ряд ещё открывается
        if (state.serverState !== "playing" && !isRoundOver()) {
            messageEl.textContent = "";
            return;
        }

        /* ---- Race ---- */
        if (state.gameMode === "race") {
            if (state.serverState === "playing") {
                if (state.myFinished) {
                    messageEl.textContent = opponents().length === 1 ?
                        "Вы закончили. Ждём соперника…" :
                        "Вы закончили. Ждём остальных…";
                    messageEl.className = "hint";
                } else {
                    const left = state.maxTries - state.guesses.length;
                    messageEl.textContent = `Осталось попыток: ${left}`;
                    messageEl.className = "hint";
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
                const left = state.maxTries - state.guesses.length;
                messageEl.textContent =
                    `Осталось попыток: ${left}`;
                messageEl.className = "hint";
            } else if (state.serverState === "won") {
                const tries = state.guesses.length;
                messageEl.textContent =
                    `Угадано за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}` +
                    (soloStats.hintEarned ? ". Серия! +1 к «Букве»" : "");
                messageEl.className = "win";
            } else {
                const streak = soloStats.lastBrokenStreak;
                messageEl.textContent = "Попытки кончились" +
                    (streak > 0 ? `. Серия была: ${streak}` : "");
                messageEl.className = "lose";
            }
            return;
        }

        /* ---- Turn-based / local ---- */
        if (state.serverState === "playing") {
            if (state.mode === "local" || !state.isSetter) {
                const left = state.maxTries - state.guesses.length;
                messageEl.textContent = `Осталось попыток: ${left}`;
                messageEl.className = "hint";
            } else {
                messageEl.textContent = `${rivalName()} угадывает ваше слово…`;
                messageEl.className = "hint";
            }
            return;
        }

        if (state.serverState === "won") {
            const tries = state.guesses.length;
            if (state.mode === "local") {
                const setterNum = hotseat.setter === "p1" ? 1 : 2;
                const guesserNum = setterNum === 1 ? 2 : 1;
                messageEl.textContent = `Игрок ${guesserNum} угадал за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`;
            } else if (!state.isSetter) {
                messageEl.textContent = `Вы победили! Угадано за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`;
            } else {
                messageEl.replaceChildren(el("b", "result-who", `Победитель: ${rivalName()}`),
                    el("span", "result-why", `ваше слово угадано за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`));
            }
            messageEl.className = (state.mode === "network" && state.isSetter) ? "lose" : "win";
            return;
        }

        if (state.serverState === "lost") {
            if (state.mode === "local") {
                const setterNum = hotseat.setter === "p1" ? 1 : 2;
                const guesserNum = setterNum === 1 ? 2 : 1;
                messageEl.textContent = `Игрок ${guesserNum} не угадал`;
            } else if (state.isSetter) {
                messageEl.replaceChildren(el("b", "result-who", "Вы победили"),
                    el("span", "result-why", "у соперника кончились попытки"));
            } else {
                messageEl.replaceChildren(el("b", "result-who", `Победитель: ${rivalName()}`),
                    el("span", "result-why", "у вас кончились попытки"));
            }
            messageEl.className = (state.mode === "network" && state.isSetter) ? "win" : "lose";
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
        if (name === "menu-network") {
            // На телефоне фокус открыл бы системную клавиатуру поверх карточек
            if (window.matchMedia("(hover: hover)").matches) {
                setTimeout(() => joinCodeInput.focus(), 180);
            }
        }
    }

    function inviteLink(code) {
        const url = new URL(window.location.href);
        ["urag", "ugar"].forEach(name => url.searchParams.delete(name));
        url.hash = "";
        url.searchParams.set("code", code);
        return url.toString();
    }

    async function copyText(text, okMessage) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                lobbyStatus.textContent = okMessage;
                return;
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
            document.execCommand("copy");
            area.remove();
            lobbyStatus.textContent = okMessage;
        } catch (e) {
            lobbyStatus.textContent = "Не удалось скопировать";
        }
    }

    // Сброс игры и возврат в меню (name — какой экран меню показать)
    function leaveToMenu(name) {
        clearLocalState();
        fun("stop");
        state.mode = "menu";
        state.funMode = state.cards = false;
        state.my = null;
        state.known = {};
        state.feed = [];
        traySeen = null;
        renderTools();
        syncFunRoom();
        state.menu = name;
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
    localBtn.addEventListener("click", () => openMenu("menu-local"));
    networkBtn.addEventListener("click", () => openMenu("menu-network"));
    localBackBtn.addEventListener("click", () => openMenu("landing"));
    networkBackBtn.addEventListener("click", () => openMenu("landing"));

    soloBtn.addEventListener("click", startSolo);
    hotseatBtn.addEventListener("click", startHotseat);

    // Без соединения emit просто зависнет в очереди — лучше сразу показать ошибку
    function serverReachable() {
        if (socket.connected) return true;
        menuError.textContent = "Нет соединения с сервером";
        return false;
    }

    function emitAck(event, payload, cb, ms = 8000) {
        if (typeof cb !== "function") return;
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

    createBtn.addEventListener("click", () => {
        menuError.textContent = "";
        if (!serverReachable()) return;
        createBtn.disabled = true;
        saveName();
        emitAck("create-room", {
            name: nameInput.value,
            cards: chosenCards
        }, res => {
            createBtn.disabled = false;
            if (!res || res.error) {
                menuError.textContent = (res && res.error) || "Ошибка";
                return;
            }
            state.mode = "network";
            state.roomId = res.roomId;
            state.role = res.role;
            state.token = res.token;
            saveSession();
        });
    });

    createRaceBtn.addEventListener("click", () => {
        menuError.textContent = "";
        if (!serverReachable()) return;
        createRaceBtn.disabled = true;
        saveName();
        emitAck("create-race-room", {
            name: nameInput.value,
            wordLength: chosenWordLength,
            raceGoal: chosenRaceGoal,
            cards: chosenCards
        }, res => {
            createRaceBtn.disabled = false;
            if (!res || res.error) {
                menuError.textContent = (res && res.error) || "Ошибка";
                return;
            }
            state.mode = "network";
            state.gameMode = "race";
            state.roomId = res.roomId;
            state.role = res.role;
            state.token = res.token;
            saveSession();
        });
    });

    joinBtn.addEventListener("click", () => {
        const code = joinCodeInput.value.toUpperCase().trim();
        if (code.length !== 4) {
            menuError.textContent = "Введите 4-символьный код комнаты";
            return;
        }
        menuError.textContent = "";
        if (!serverReachable()) return;
        joinBtn.disabled = true;
        inviteHint.hidden = true;
        saveName();
        emitAck("join-room", {
            name: nameInput.value,
            roomId: code
        }, res => {
            joinBtn.disabled = false;
            if (!res || res.error) {
                menuError.textContent = (res && res.error) || "Ошибка";
                return;
            }
            state.mode = "network";
            state.roomId = res.roomId;
            state.role = res.role;
            state.token = res.token;
            saveSession();
        });
    });

    joinCodeInput.addEventListener("keydown", e => {
        if (e.key === "Enter") joinBtn.click();
    });

    joinCodeInput.addEventListener("input", () => {
        joinCodeInput.value = joinCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    });

    joinCodeInput.addEventListener("paste", e => {
        const text = (e.clipboardData || window.clipboardData).getData("text") || "";
        const fromUrl = text.match(/[?&]code=([A-Za-z0-9]{4})/i);
        const code = (fromUrl ? fromUrl[1] : text).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
        if (code) {
            e.preventDefault();
            joinCodeInput.value = code;
        }
    });

    copyCodeBtn.addEventListener("click", () => {
        if (state.roomId) copyText(state.roomId, "Код скопирован");
    });

    copyLinkBtn.addEventListener("click", () => {
        if (state.roomId) copyText(inviteLink(state.roomId), "Ссылка скопирована");
    });

    toggleSecretBtn.addEventListener("click", () => {
        const hidden = secretInput.type === "password";
        secretInput.type = hidden ? "text" : "password";
        toggleSecretBtn.textContent = hidden ? "Скрыть слово" : "Показать слово";
    });

    cancelLobbyBtn.addEventListener("click", () => {
        socket.emit("leave-room");
        clearSession();
        leaveToMenu("menu-network");
    });

    startRaceBtn.addEventListener("click", () => {
        startRaceBtn.disabled = true;
        emitAck("start-race", undefined, res => {
            startRaceBtn.disabled = false;
            if (res && res.error) lobbyStatus.textContent = res.error;
        });
    });

    setSecretBtn.addEventListener("click", () => {
        const raw = normalize(secretInput.value).replace(/\s+/g, "");
        if (raw.length < 4 || raw.length > 7) {
            setupError.textContent = "Слово должно быть из 4–7 букв";
            return;
        }
        if (!/^[а-я]+$/.test(raw)) {
            setupError.textContent = "Только русские буквы";
            return;
        }

        if (state.mode === "local") {
            hotseatSetSecret(raw);
            secretInput.type = "password";
            toggleSecretBtn.textContent = "Показать слово";
            return;
        }

        setupError.textContent = "";
        setSecretBtn.disabled = true;
        emitAck("set-secret", {
            word: raw
        }, res => {
            setSecretBtn.disabled = false;
            if (!res || res.error) {
                setupError.textContent = (res && res.error) || "Ошибка";
            } else {
                secretInput.value = "";
                secretInput.type = "password";
                toggleSecretBtn.textContent = "Показать слово";
            }
        });
    });

    secretInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            setSecretBtn.click();
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const ch = typedLetter(e);
        if (!ch || ch === e.key.toLowerCase()) return; // раскладка и так русская
        e.preventDefault();
        const from = secretInput.selectionStart, to = secretInput.selectionEnd;
        if (secretInput.value.length - (to - from) >= secretInput.maxLength) return;
        secretInput.setRangeText(ch, from, to, "end");
    });

    passDoneBtn.addEventListener("click", hotseatPassDone);

    nextRoundBtn.addEventListener("click", () => {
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

        nextRoundBtn.disabled = true;

        if (state.gameMode === "race") {
            // Второе нажатие снимает готовность
            emitAck("next-race-round", amReady() ? {
                ready: false
            } : undefined, res => {
                if (!res || res.error) {
                    nextRoundBtn.disabled = false;
                    flash((res && res.error) || "Ошибка", "warn");
                }
                // при успехе состояние кнопки придёт в applyServerState
            });
        } else {
            socket.emit("next-round", res => {
                nextRoundBtn.disabled = false;
                if (res && res.error) flash(res.error, "warn");
                else {
                    state.current = "";
                    resetKeyboard();
                }
            });
        }
    });

    function exitGame() {
        if (state.mode === "network" && state.serverState === "playing") {
            const othersStay = state.gameMode === "race" && activePlayers().length > 2;
            if (!confirm(othersStay ?
                    "Выйти из партии? Остальные продолжат без вас." :
                    "Выйти из партии? Соперник тоже покинет комнату.")) return;
        }
        if (state.mode === "network") {
            socket.emit("leave-room");
            clearSession();
        }
        leaveToMenu("landing");
    }
    exitBtn.addEventListener("click", exitGame);
    gameExitBtn.addEventListener("click", exitGame);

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

    document.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (appEl.dataset.screen !== "game") return;
        if (!canType()) return;

        if (e.key === "Backspace") {
            e.preventDefault();
            handleKey("back");
            return;
        }
        if (e.key === "Enter") {
            e.preventDefault();
            handleKey("enter");
            return;
        }

        const ch = normalize(typedLetter(e));
        if (ch) {
            e.preventDefault();
            handleKey(ch);
        }
    });

    document.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key !== "Enter") return;
        if (appEl.dataset.screen === "local-pass") {
            e.preventDefault();
            passDoneBtn.click();
        }
    });

    // Пробел после раунда — главная кнопка: подтверждает готовность, а второй раз снимает
    document.addEventListener("keydown", e => {
        if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey) return;
        const btn = { game: nextRoundBtn, "local-pass": passDoneBtn }[appEl.dataset.screen], focused = document.activeElement;
        // У кнопки в фокусе пробел свой
        if (!btn || btn.hidden || (focused && focused.closest("button, input, a"))) return;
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
        if (state.mode === "menu" && state.menu === "menu-network") menuError.textContent = "";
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
                    state.serverState = "landing";
                    updateScreen();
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
        if (state.mode !== "network" && state.mode !== "local") return;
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

        leaveToMenu("menu-network");
        menuError.textContent = `${gone} — выход из комнаты.` +
            (started ? " Техническая победа за вами!" : "");
    });

    socket.on("connect_error", err => {
        console.error("Socket error:", err.message);
        if (state.mode === "menu" && state.menu === "menu-network") {
            menuError.textContent = "Не удалось подключиться к серверу";
        }
    });

    setInterval(() => {
        if (state.mode === "network" && state.gameMode === "race" &&
            state.serverState === "playing" && state.finishDeadline) {
            renderRaceTimer();
        }
    }, 1000);

    window.addEventListener("resize", () => {
        if (appEl.dataset.screen === "game" && inGameState()) renderGame();
        else if (appEl.dataset.screen === "lobby") renderLobbyCards();
    });

    // Локальные режимы не работают без словаря
    if (!DICTIONARY.length) {
        soloBtn.disabled = true;
        hotseatBtn.disabled = true;
        localMenuError.hidden = false;
        localMenuError.textContent = "Словарь не загрузился — обновите страницу";
    }

    renderSoloStatsLine();
    fun("attach", funView);
    readUrag();
    window.addEventListener("hashchange", () => {
        readUrag();
        applyUrag();
    });

    const inviteCode = new URLSearchParams(window.location.search).get("code");
    if (inviteCode && /^[A-Za-z0-9]{4}$/.test(inviteCode) && !restoreLocalState()) {
        joinCodeInput.value = inviteCode.toUpperCase();
        openMenu("menu-network");
        // Вход по ссылке — один раз. После перезагрузки страницы или обрыва связи
        // в комнату возвращает rejoin, повторный join-room выкинул бы из партии.
        const alreadyInRoom = sessionStorage.getItem("wordle-room") === inviteCode.toUpperCase();
        if (!alreadyInRoom && !nameChosen) { // сначала даём выбрать имя
            inviteHint.textContent = `Вас зовут в комнату ${inviteCode.toUpperCase()}. Выберите имя и нажмите «Войти»`;
            inviteHint.hidden = false;
        } else if (!alreadyInRoom) {
            if (socket.connected) joinBtn.click();
            else socket.once("connect", () => joinBtn.click());
        }
    } else if (!restoreLocalState()) {
        updateScreen();
    }
    renderSoloStatsLine();
    updateScreen();
})();