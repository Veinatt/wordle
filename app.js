(function () {
    "use strict";

    const {
        SERVER_URL,
        LETTERS,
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
            on: function () {}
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
    const typingBannerEl = document.getElementById("typingBanner");
    const opponentBoardEl = document.getElementById("opponentBoard");
    const opponentBoardWrapEl = document.getElementById("opponentBoardWrap");
    const roundBadgeEl = document.getElementById("roundBadge");
    const exitBtn = document.getElementById("exitBtn");
    const soloStatsLine = document.getElementById("soloStatsLine");
    const matchSummaryEl = document.getElementById("matchSummary");
    const roundStatsEl = document.getElementById("roundStats");
    // Общий слот под основной доской: поле соперника и загаданное слово
    let secondaryAreaEl = null;

    function setupSecondarySlot() {
        if (!boardEl) return;
        secondaryAreaEl = document.createElement("div");
        secondaryAreaEl.id = "secondaryArea";
        secondaryAreaEl.className = "secondary-area";
        boardEl.insertAdjacentElement("afterend", secondaryAreaEl);
        if (opponentBoardWrapEl) secondaryAreaEl.appendChild(opponentBoardWrapEl);
        if (secretReminderEl) secondaryAreaEl.appendChild(secretReminderEl);
    }
    setupSecondarySlot();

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
        // race-специфика
        winner: null,
        myFinished: false,
        opponentTries: 0,
        opponentFinished: false,
        opponentSolved: false,
        myReady: false,
        opponentReady: false,
        myScore: 0,
        opponentScore: 0,
        totalRounds: 5,
        matchOver: false,
        matchWinner: null,
        roundHistory: [],
        opponentResults: [],
        opponentTyping: 0,
        finishDeadline: null,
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
        }
    };

    // «Против бота»: компьютер загадывает слово из словаря, игрок угадывает
    const solo = {
        phase: "playing",
        round: 1,
        secret: null,
        wordLength: 0,
        guesses: [],
        maxTries: 6,
        lastWord: null
    };

    /* =====================================================================
       Словарь (локальные режимы)
       ===================================================================== */
    const DICTIONARY = window.WORDLE_WORDS || [];
    const ANSWERS = window.WORDLE_ANSWERS || DICTIONARY;
    const ANSWER_TIERS = window.WORDLE_ANSWERS_TIERS || null;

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

    const soloStats = (() => {
        const DEFAULT = {
            streak: 0,
            bestStreak: 0,
            totalWins: 0,
            totalGames: 0,
            lastBrokenStreak: 0,
            recordBroken: false
        };

        function load() {
            try {
                const raw = localStorage.getItem(SOLO_STATS_KEY);
                if (!raw) return {
                    ...DEFAULT
                };
                const d = JSON.parse(raw) || {};
                return {
                    streak: Math.max(0, Number(d.streak) || 0),
                    bestStreak: Math.max(0, Number(d.bestStreak) || 0),
                    totalWins: Math.max(0, Number(d.totalWins) || 0),
                    totalGames: Math.max(0, Number(d.totalGames) || 0),
                    lastBrokenStreak: Math.max(0, Number(d.lastBrokenStreak) || 0),
                    recordBroken: !!d.recordBroken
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

            addWin() {
                const prevBest = data.bestStreak;
                data.streak += 1;
                data.totalGames += 1;
                data.totalWins += 1;
                data.lastBrokenStreak = 0;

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
                    lastWord: saved.solo.lastWord || null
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
                    }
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

        // Возврат назад, пока экран ещё гаснет, — просто оставляем его
        if (target === from || !fromEl) {
            appEl.dataset.screen = target;
            return;
        }

        // Текущий экран плавно гаснет, и только потом сменяется data-screen —
        // новый экран появляется уже с анимацией появления (см. styles.css)
        fromEl.classList.add("is-leaving");
        screenTimer = setTimeout(() => {
            appEl.dataset.screen = target;
            fromEl.classList.remove("is-leaving");
            screenTimer = null;
        }, SCREEN_FADE_OUT_MS);
    }

    function updateScreen() {
        setScreen(computeScreen());
        exitBtn.hidden = state.mode === "menu";
    }

    /* =====================================================================
       Доска
       ===================================================================== */
        function computeTileSize() {
        if (!state.wordLength) return 60;
        const GAP = 8;
        const availW = Math.min(500, window.innerWidth - 24);

        const isRace = state.mode === "network" && state.gameMode === "race";
        let reserved = 130; // бейдж, сообщение, футер, отступы

        if (isRace) {
            if (state.matchOver) return 48; // в конце матча доска скрыта
            reserved += 120; // единый слот: поле соперника ИЛИ загаданное слово
            reserved += 165; // клавиатура
        } else {
            reserved += 165; // клавиатура
            if (state.serverState === "won" || state.serverState === "lost") {
                reserved += 85; // компактная плашка загаданного слова
            }
        }

        const availH = Math.max(window.innerHeight - reserved, 140);
        const byWidth = Math.floor((availW - (state.wordLength - 1) * GAP) / state.wordLength);
        const byHeight = Math.floor((availH - (state.maxTries - 1) * GAP) / state.maxTries);
        return Math.max(Math.min(byWidth, byHeight, 76), 22);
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
        const tileSize = computeTileSize();
        boardEl.style.setProperty("--tile", tileSize + "px");
        appEl.style.setProperty("--tile", tileSize + "px");
        appEl.style.setProperty("--word-len", String(state.wordLength));

        boardEl.innerHTML = "";
        const n = state.wordLength;
        const editableRow = canType() ? state.guesses.length : -1;

        for (let r = 0; r < state.maxTries; r++) {
            const rowEl = document.createElement("div");
            rowEl.className = "row";
            rowEl.style.gridTemplateColumns = `repeat(${n}, var(--tile))`;
            const g = state.guesses[r];
            for (let c = 0; c < n; c++) {
                const tile = document.createElement("div");
                tile.className = "tile";
                if (g) {
                    tile.textContent = g.guess[c];
                    tile.classList.add(g.result[c]);
                } else if (r === editableRow) {
                    const ch = state.current[c] || "";
                    tile.textContent = ch;
                    if (ch) tile.classList.add("filled");
                }
                rowEl.appendChild(tile);
            }
            boardEl.appendChild(rowEl);
        }
    }

    function prefersReducedMotion() {
        return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    function animateLastRow() {
        const r = state.guesses.length - 1;
        const rowEl = boardEl.children[r];
        if (!rowEl) return;
        const last = state.guesses[r];
        if (!last) return;

        const reduced = prefersReducedMotion();
        const step = reduced ? 0 : 180;
        const revealAt = reduced ? 0 : 150;
        const doneAt = reduced ? 0 : (state.wordLength - 1) * step + 320;

        for (let c = 0; c < state.wordLength; c++) {
            (function (i) {
                const tile = rowEl.children[i];
                if (!tile) return;
                tile.classList.remove("correct", "present", "absent", "flip", "reveal-hit");
                setTimeout(() => {
                    tile.classList.add("flip");
                    setTimeout(() => {
                        const mark = last.result[i];
                        tile.classList.add(mark);
                        if (mark === "correct" || mark === "present") {
                            tile.classList.add("reveal-hit");
                        }
                    }, revealAt);
                }, i * step);
            })(c);
        }

        setTimeout(() => {
            updateKeysFromHistory();
            if (last.result.every(mark => mark === "correct")) celebrateWin(rowEl);
        }, doneAt);
    }

    function celebrateWin(rowEl) {
        if (!rowEl) return;
        rowEl.classList.add("win-row");
        Array.from(rowEl.children).forEach((tile, i) => {
            setTimeout(() => tile.classList.add("win-bounce"), prefersReducedMotion() ? 0 : i * 70);
        });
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
        const colors = ["#6aaa64", "#c9b458", "#f4f4f5", "#8fd18a", "#f0d56a", "#ffffff"];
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

    function updateKeysFromHistory() {
        state.guesses.forEach(g => {
            for (let i = 0; i < g.guess.length; i++) updateKey(g.guess[i], g.result[i]);
        });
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
                    btn.textContent = "⌫";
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
            }
        } else {
            if (state.current.length < state.wordLength) {
                state.current += k;
                renderBoard();
            }
        }
        notifyTyping();
    }

    function notifyTyping() {
        if (state.mode !== "network" || !socket.connected) return;
        socket.emit("typing", {
            length: state.current.length
        });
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
            if (res && res.error) flash(res.error, "warn");
            else {
                state.current = "";
                renderBoard();
                notifyTyping();
            }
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
        solo.wordLength = SOLO_WORD_LENGTH;
        const w = pickSoloAnswer(SOLO_WORD_LENGTH, soloStats.streak);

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

    function buzz() {
        if (navigator.vibrate) navigator.vibrate(40);
    }

    function flash(text, cls) {
        if (cls === "warn") buzz();
        messageEl.textContent = text;
        messageEl.className = cls || "";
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

        if (state.mode === "network" && "opponentOnline" in s) {
            state.disconnectedOpponent = s.opponentOnline === false;
            renderDisconnectedBanner();
        }
        // 'turn' | 'race' | 'solo'
        if (s.mode) state.gameMode = s.mode;
        state.winner = s.winner || null;
        state.myFinished = !!s.finished;
        state.opponentTries = s.opponentTries || 0;
        state.opponentFinished = !!s.opponentFinished;
        state.opponentSolved = !!s.opponentSolved;
        state.myReady = !!s.myReady;
        state.opponentReady = !!s.opponentReady;
        state.myScore = s.myScore || 0;
        state.opponentScore = s.opponentScore || 0;
        state.totalRounds = s.totalRounds || 5;
        state.matchOver = !!s.matchOver;
        state.matchWinner = s.matchWinner || null;
        state.roundHistory = s.roundHistory || [];
        state.opponentResults = s.opponentResults || [];
        state.opponentTyping = s.opponentTyping || 0;
        state.finishDeadline = s.finishDeadline || null;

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
        /* ---- Лобби ---- */
        if (state.serverState === "waiting" || state.serverState === "ready") {
            roomCodeDisplay.textContent = state.roomId || "----";

            if (state.role === "host") {
                lobbyHeading.textContent = "Комната создана";
                lobbyRoleEl.textContent = "Вы — хост";
                lobbySubheading.textContent = "Отправьте другу код или ссылку:";
                if (state.gameMode === "race") {
                    lobbyStatus.textContent = state.hasGuest ?
                        "Второй игрок подключился. Нажмите «Начать игру»." :
                        "Ожидание второго игрока…";
                    startRaceBtn.hidden = !state.hasGuest;
                } else {
                    lobbyStatus.textContent = "Ожидание второго игрока…";
                    startRaceBtn.hidden = true;
                }
                cancelLobbyBtn.textContent = "Отменить";
            } else {
                lobbyHeading.textContent = "Лобби";
                lobbyRoleEl.textContent = "Вы — гость";
                lobbySubheading.textContent = "Код комнаты:";
                if (state.gameMode === "race") {
                    lobbyStatus.textContent = state.hasHost ?
                        "Хост ещё не нажал «Начать игру»." :
                        "Ожидание хоста…";
                } else {
                    lobbyStatus.textContent = state.hasHost ?
                        "Ожидание начала игры…" :
                        "Ожидание первого игрока…";
                }
                startRaceBtn.hidden = true;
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
                setupBody.textContent = "Соперник будет его угадывать. Слово скрыто — он его не увидит.";
                setupError.textContent = "";
            } else {
                waitHeading.textContent = `Раунд ${state.round}. Соперник загадывает слово`;
            }
        }

        /* ---- Local pass ---- */
        if (state.serverState === "pass" && state.mode === "local") {
            const guesserNum = hotseat.setter === "p1" ? 2 : 1;
            passHeading.textContent = `Передайте устройство Игроку ${guesserNum}`;
            passBody.textContent = `Игрок ${guesserNum} будет угадывать слово.`;
        }

        /* ---- Игровые состояния ---- */
        if (["playing", "won", "lost", "finished"].includes(state.serverState)) {
            buildKeyboard();
            renderRoundBadge();
            renderBoard();
            renderSecretReminder();
            renderRoundStats();
            renderOpponentBoard();
            renderTypingBanner();
            renderGameMessage();
            refreshKeyboardDisabled();

            if (state.guesses.length > state.animatedGuessCount) {
                state.animatedGuessCount = state.guesses.length;
                animateLastRow();
            } else {
                updateKeysFromHistory();
            }
            if (prevRound !== state.round) {
                state.animatedGuessCount = state.guesses.length;
                resetKeyboard();
            }
        }

        /* ---- Кнопка «Следующий раунд» ---- */
        const roundOver = state.serverState === "won" || state.serverState === "lost";
        let showNext = false;

        if (state.gameMode === "race") {
            showNext = state.serverState === "finished" && state.hasHost && state.hasGuest;
        } else if (state.gameMode === "solo") {
            showNext = roundOver;
        } else if (state.mode === "local") {
            showNext = roundOver;
        } else {
            showNext = roundOver && state.hasHost && state.hasGuest;
        }

        nextRoundBtn.hidden = !showNext;

        if (showNext) {
            if (state.gameMode === "race") {
                const baseLabel = state.matchOver ? "Сыграть ещё раз" : "Следующий раунд";
                if (state.myReady) {
                    nextRoundBtn.disabled = false;
                    nextRoundBtn.textContent = "Ждём соперника…";
                } else if (state.opponentReady) {
                    nextRoundBtn.disabled = false;
                    nextRoundBtn.textContent = baseLabel + " (соперник готов)";
                } else {
                    nextRoundBtn.disabled = false;
                    nextRoundBtn.textContent = baseLabel;
                }
            } else {
                nextRoundBtn.disabled = false;
                nextRoundBtn.textContent =
                    state.gameMode === "solo" ? "Следующее слово" :
                    (state.mode === "network" && state.isSetter) ? "Следующий раунд" :
                    "Следующий раунд — загадать слово";
            }
        }

        updateMatchSummaryVisibility();
        if (state.mode === "local") saveLocalState();
        saveSession();
    }

    /* =====================================================================
       Рендеры
       ===================================================================== */

    function formatMatchTime(sec) {
        if (sec === null || sec === undefined || !isFinite(Number(sec))) return "—";
        return Number(sec).toFixed(1).replace(".", ",") + "с";
    }

    function renderMatchSummary() {
        if (!matchSummaryEl) return;

        const mw = state.matchWinner;
        let title, titleClass;
        if (mw === state.role) {
            title = "Вы победили в матче!";
            titleClass = "win";
        } else if (mw === "draw") {
            title = "Ничья в матче!";
            titleClass = "draw";
        } else {
            title = "Вы проиграли матч";
            titleClass = "lose";
        }

        const history = state.roundHistory || [];
        const iAmHost = state.role === "host";

        const rowsHtml = history.map(h => {
            const myTries = iAmHost ? h.hostTries : h.guestTries;
            const oppTries = iAmHost ? h.guestTries : h.hostTries;
            const mySolved = iAmHost ? h.hostSolved : h.guestSolved;
            const oppSolved = iAmHost ? h.guestSolved : h.hostSolved;
            const myTime = iAmHost ? h.hostTime : h.guestTime;
            const oppTime = iAmHost ? h.guestTime : h.hostTime;

            const myCell = mySolved ?
                `${myTries} поп. · ${formatMatchTime(myTime)}` :
                `не угадал · ${formatMatchTime(myTime)}`;
            const oppCell = oppSolved ?
                `${oppTries} поп. · ${formatMatchTime(oppTime)}` :
                `не угадал · ${formatMatchTime(oppTime)}`;

            const myWin = h.winner === state.role;
            const oppWin = h.winner && h.winner !== "draw" && h.winner !== state.role;

            return `<tr>
        <td class="ms-round">${h.round}</td>
        <td class="${myWin ? "ms-win" : ""}">${myCell}</td>
        <td class="${oppWin ? "ms-win" : ""}">${oppCell}</td>
      </tr>`;
        }).join("");

        matchSummaryEl.innerHTML = `
      <div class="ms-title ${titleClass}">${title}</div>
      <div class="ms-table-wrap">
        <table class="ms-table">
          <thead>
            <tr>
              <th>Раунд</th>
              <th>Вы</th>
              <th>Противник</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
    }

    function updateMatchSummaryVisibility() {
        const isRace = state.mode === "network" && state.gameMode === "race";
        const showSummary = isRace && state.serverState === "finished" && state.matchOver;

        boardEl.hidden = showSummary;
        keyboardEl.hidden = showSummary;
        messageEl.hidden = showSummary;
        matchSummaryEl.hidden = !showSummary;

        if (opponentBoardWrapEl) {
            opponentBoardWrapEl.hidden = !isRace || state.serverState !== "playing";
        }
        if (roundStatsEl) {
            roundStatsEl.hidden = true;
            roundStatsEl.innerHTML = "";
        }

        if (showSummary) {
            renderMatchSummary();
        }
        if (appEl.dataset.screen === "game") {
            renderBoard();
            renderOpponentBoard();
        }
    }

    function renderRoundStats() {
        if (!roundStatsEl) return;

        roundStatsEl.hidden = true;
        roundStatsEl.innerHTML = "";
        return;

        const history = state.roundHistory || [];
        const last = history[history.length - 1] || {};
        const iAmHost = state.role === "host";
        const myTries = iAmHost ? last.hostTries : last.guestTries;
        const oppTries = iAmHost ? last.guestTries : last.hostTries;
        const mySolved = iAmHost ? last.hostSolved : last.guestSolved;
        const oppSolved = iAmHost ? last.guestSolved : last.hostSolved;
        const myTime = iAmHost ? last.hostTime : last.guestTime;
        const oppTime = iAmHost ? last.guestTime : last.hostTime;
        const myTriesText = mySolved ? String(myTries || state.guesses.length) : "не угадал";
        const oppTriesText = oppSolved ? String(oppTries || state.opponentTries) : "не угадал";
        const myWin = state.winner === state.role;
        const oppWin = !!(state.winner && state.winner !== "draw" && state.winner !== state.role);

        let title = "Раунд окончен";
        let titleClass = "draw";
        if (state.winner === "draw") {
            title = "Ничья в раунде";
        } else if (myWin) {
            title = "Вы выиграли раунд";
            titleClass = "win";
        } else if (state.winner) {
            title = "Соперник выиграл раунд";
            titleClass = "lose";
        }

        roundStatsEl.innerHTML = `
      <div class="ms-title ${titleClass}">${title}</div>
      <div class="ms-table-wrap">
        <table class="ms-table">
          <thead>
            <tr>
              <th></th>
              <th>Попытки</th>
              <th>Время</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="ms-round">Вы</td>
              <td class="${myWin ? "ms-win" : ""}">${myTriesText}</td>
              <td class="${myWin ? "ms-win" : ""}">${formatMatchTime(myTime)}</td>
            </tr>
            <tr>
              <td class="ms-round">Соперник</td>
              <td class="${oppWin ? "ms-win" : ""}">${oppTriesText}</td>
              <td class="${oppWin ? "ms-win" : ""}">${formatMatchTime(oppTime)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
    }


    function renderRoundBadge() {
        if (!state.round) {
            roundBadgeEl.hidden = true;
            return;
        }
        roundBadgeEl.hidden = false;

        if (state.gameMode === "race") {
            let extra = "";
            if (state.serverState === "playing") {
                if (state.myFinished) {
                    extra = " — вы закончили";
                } else if (state.opponentFinished) {
                    extra = " — соперник закончил";
                } else {
                    extra = ` — соперник: ${state.opponentTries} ${plural(state.opponentTries, ["попытка", "попытки", "попыток"])}`;
                }
                if (state.finishDeadline && (!state.myFinished || !state.opponentFinished)) {
                    const left = Math.max(0, Math.ceil((state.finishDeadline - Date.now()) / 1000));
                    extra += ` · ${left}с`;
                }
            } else if (state.serverState === "finished") {
                extra = state.matchOver ? " — матч окончен" : " — раунд окончен";
            }
            roundBadgeEl.textContent = `Раунд ${state.round}/${state.totalRounds} · Счёт ${state.myScore}:${state.opponentScore}${extra}`;
            return;
        }

        if (state.gameMode === "solo") {
            const wordNumber = soloStats.streak + 1;
            const recClass = soloStats.recordBroken ? "record-beaten" : "";

            roundBadgeEl.innerHTML =
                `Слово ${wordNumber} · Рекорд: <span class="${recClass}">${soloStats.bestStreak}</span>`;
            return;
        }

        let roleText = "";
        let scoreText = "";
        if (state.mode === "local") {
            const setterNum = hotseat.setter === "p1" ? 1 : 2;
            const guesserNum = setterNum === 1 ? 2 : 1;
            if (state.serverState === "playing") roleText = `Игрок ${guesserNum} угадывает`;
            else if (state.serverState === "won" || state.serverState === "lost") roleText = `Игрок ${guesserNum} угадывал`;
            scoreText = ` · Счёт ${hotseat.score.p1}:${hotseat.score.p2}`;
        } else {
            if (state.serverState === "setting") roleText = state.isSetter ? "вы загадываете" : "соперник загадывает";
            else if (state.serverState === "playing") roleText = state.isSetter ? "вы загадали слово" : "вы угадываете";
            else if (state.serverState === "won" || state.serverState === "lost") roleText = state.isSetter ? "ваше слово угадывали" : "вы угадывали";
            scoreText = ` · Счёт ${state.myScore}:${state.opponentScore}`;
        }
        roundBadgeEl.textContent = `Раунд ${state.round}` + scoreText + (roleText ? " — " + roleText : "");
    }

    function renderOpponentBoard() {
        if (!opponentBoardEl || !opponentBoardWrapEl) return;
        const show = state.mode === "network" && state.gameMode === "race" &&
            state.serverState === "playing";
        opponentBoardWrapEl.hidden = !show;
        if (!show) {
            opponentBoardEl.innerHTML = "";
            return;
        }

        const n = state.wordLength || 5;
        const tilePx = parseFloat(getComputedStyle(boardEl).getPropertyValue("--tile")) || 48;
        const oppTile = Math.max(12, Math.min(18, Math.round(tilePx * 0.3)));
        const oppGap = Math.max(3, Math.round(oppTile * 0.22));

        opponentBoardEl.style.setProperty("--opp-tile", oppTile + "px");
        opponentBoardEl.style.setProperty("--opp-gap", oppGap + "px");
        opponentBoardEl.innerHTML = "";

        (state.opponentResults || []).forEach(result => {
            const rowEl = document.createElement("div");
            rowEl.className = "row opp-row";
            rowEl.style.gridTemplateColumns = `repeat(${n}, var(--opp-tile))`;
            rowEl.style.gap = "var(--opp-gap)";
            for (let c = 0; c < n; c++) {
                const tile = document.createElement("div");
                const mark = (result && result[c]) || "";
                tile.className = "tile opp-tile " + mark;
                rowEl.appendChild(tile);
            }
            opponentBoardEl.appendChild(rowEl);
        });
    }

    function renderTypingBanner() {
        if (!typingBannerEl) return;
        const show = state.mode === "network" &&
            state.serverState === "playing" &&
            state.opponentTyping > 0 &&
            (state.gameMode === "race" ? !state.opponentFinished : state.isSetter);
        typingBannerEl.hidden = false;
        typingBannerEl.style.visibility = show ? "visible" : "hidden";
        typingBannerEl.textContent = show ? `Соперник печатает: ${state.opponentTyping}` : " ";
    }

    function renderSecretReminder() {
        let show;
        if (state.gameMode === "race") {
            show = !!state.secret && state.serverState === "finished";
        } else {
            show = !!state.secret && (state.isSetter ||
                state.serverState === "won" || state.serverState === "lost");
        }
        if (show) {
            const word = String(state.secret || "").toUpperCase();
            secretReminderEl.hidden = false;
            secretReminderEl.innerHTML =
                `<span class="secret-label">Загаданное слово</span>` +
                `<span class="secret-word">${
                    Array.from(word).map(ch => `<span class="secret-letter">${ch}</span>`).join("")
                }</span>`;
        } else {
            secretReminderEl.hidden = true;
            secretReminderEl.innerHTML = "";
        }
    }

    function renderGameMessage() {
        /* ---- Race ---- */
        if (state.gameMode === "race") {
            if (state.serverState === "playing") {
                if (state.myFinished) {
                    messageEl.textContent = "Вы закончили. Ждём соперника…";
                    messageEl.className = "hint";
                } else {
                    const left = state.maxTries - state.guesses.length;
                    messageEl.textContent = `Ваш ход. Осталось попыток: ${left}`;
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

                const w = state.winner;
                const myTries = state.guesses.length;
                const oppTries = state.opponentTries;
                const mySolved = state.secret ?
                    state.guesses.some(g => g.guess === state.secret) :
                    false;
                const bothSolved = mySolved && state.opponentSolved;

                if (w === "draw") {
                    messageEl.textContent = "Ничья — никто не угадал слово";
                    messageEl.className = "lose";
                } else if (w === state.role) {
                    const suffix = (bothSolved && myTries === oppTries) ? " — но быстрее" : "";
                    messageEl.textContent = `Вы победили! ${myTries} ${plural(myTries, ["попытка", "попытки", "попыток"])} против ${oppTries}${suffix}`;
                    messageEl.className = "win";
                } else {
                    const suffix = (bothSolved && myTries === oppTries) ? " — но позже" : "";
                    messageEl.textContent = `Соперник победил: ${oppTries} ${plural(oppTries, ["попытка", "попытки", "попыток"])} против ${myTries}${suffix}`;
                    messageEl.className = "lose";
                }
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
                    `Угадано за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`;
                messageEl.className = "win";
            } else {
                const secretText = state.secret ? state.secret.toUpperCase() : "?";
                const broken = soloStats.lastBrokenStreak > 0 ?
                    ` (был ${soloStats.lastBrokenStreak})` :
                    "";
                messageEl.textContent =
                    `Вы проиграли! Слово: ${secretText}`;
                messageEl.className = "lose";
            }
            return;
        }

        /* ---- Turn-based / local ---- */
        if (state.serverState === "playing") {
            if (state.mode === "local" || !state.isSetter) {
                const left = state.maxTries - state.guesses.length;
                messageEl.textContent = (state.mode === "local" ? "" : "Ваш ход. ") + `Осталось попыток: ${left}`;
                messageEl.className = "hint";
            } else {
                messageEl.textContent = "Соперник угадывает ваше слово…";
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
                messageEl.textContent = `Угадано за ${tries} ${plural(tries, ["попытку", "попытки", "попыток"])}`;
            } else {
                messageEl.textContent = "Соперник угадал ваше слово";
            }
            messageEl.className = (state.mode === "network" && state.isSetter) ? "lose" : "win";
            return;
        }

        if (state.serverState === "lost") {
            const secretText = state.secret ? state.secret.toUpperCase() : "?";
            if (state.mode === "local") {
                const setterNum = hotseat.setter === "p1" ? 1 : 2;
                const guesserNum = setterNum === 1 ? 2 : 1;
                messageEl.textContent = `Игрок ${guesserNum} не угадал. Слово: ${secretText}`;
            } else if (state.isSetter) {
                messageEl.textContent = "Соперник не угадал ваше слово";
            } else {
                messageEl.textContent = `Попытки кончились. Слово: ${secretText}`;
            }
            messageEl.className = (state.mode === "network" && state.isSetter) ? "win" : "lose";
        }
    }

    function renderDisconnectedBanner() {
        if (state.disconnectedOpponent) {
            disconnectedBannerEl.hidden = false;
            disconnectedBannerEl.textContent = "Соперник отключился — ждём возвращения…";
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
            setTimeout(() => joinCodeInput.focus(), 180);
        }
    }

    function inviteLink(code) {
        const url = new URL(window.location.href);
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
        state.mode = "menu";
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
        state.opponentTries = 0;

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
        emitAck("create-room", undefined, res => {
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
        emitAck("create-race-room", undefined, res => {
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
        emitAck("join-room", {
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
        if (e.key === "Enter") setSecretBtn.click();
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
            socket.emit("next-race-round", res => {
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

    exitBtn.addEventListener("click", () => {
        if (state.mode === "network" && state.serverState === "playing") {
            if (!confirm("Выйти из партии? Соперник тоже покинет комнату.")) return;
        }
        if (state.mode === "network") {
            socket.emit("leave-room");
            clearSession();
        }
        leaveToMenu("landing");
    });

    /* =====================================================================
       Физическая клавиатура
       ===================================================================== */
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

        const ch = normalize(e.key);
        if (ch.length === 1 && LETTERS.indexOf(ch) !== -1) {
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
        disconnectedBannerEl.textContent = "Соединение потеряно — переподключаемся…";
        refreshKeyboardDisabled();
    });

    socket.on("state", s => {
        if (state.mode !== "network" && state.mode !== "local") return;
        applyServerState(s);
    });

    socket.on("opponent-typing", payload => {
        if (state.mode !== "network") return;
        state.opponentTyping = (payload && payload.length) || 0;
        renderTypingBanner();
    });

    socket.on("opponent-disconnected", () => {
        if (state.mode !== "network") return;
        state.disconnectedOpponent = true;
        renderDisconnectedBanner();
    });

    socket.on("opponent-left", () => {
        if (state.mode !== "network") return;
        state.disconnectedOpponent = false;
        renderDisconnectedBanner();
        clearSession();

        // Говорим серверу, что мы тоже выходим (чистим socket.data на сервере)
        socket.emit("leave-room");

        leaveToMenu("menu-network");
        menuError.textContent = "Соперник покинул комнату";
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
            renderRoundBadge();
        }
    }, 1000);

    window.addEventListener("resize", () => {
        if (appEl.dataset.screen === "game") renderBoard();
    });

    // Локальные режимы не работают без словаря
    if (!DICTIONARY.length) {
        soloBtn.disabled = true;
        hotseatBtn.disabled = true;
        localMenuError.hidden = false;
        localMenuError.textContent = "Словарь не загрузился — обновите страницу";
    }

    renderSoloStatsLine();

    const inviteCode = new URLSearchParams(window.location.search).get("code");
    if (inviteCode && /^[A-Za-z0-9]{4}$/.test(inviteCode) && !restoreLocalState()) {
        joinCodeInput.value = inviteCode.toUpperCase();
        openMenu("menu-network");
        const tryJoin = () => {
            if (!socket.connected) return;
            joinBtn.click();
        };
        if (socket.connected) tryJoin();
        else socket.on("connect", tryJoin);
    } else if (!restoreLocalState()) {
        updateScreen();
    }
    renderSoloStatsLine();
    updateScreen();
})();