import express from 'express';
import {
  createServer
} from 'http';
import {
  Server
} from 'socket.io';

// ---- Словарь для режимов «Гонка» и «Друг с другом» ----
// Положите Russian_clean.js в папку server/ (рядом с server.js)
let VALID_WORDS = [];
let ANSWER_WORDS = [];
try {
  const dict = await import('./Russian_clean.js');
  VALID_WORDS = dict.VALID_WORDS || [];
  ANSWER_WORDS = dict.ANSWER_WORDS || [];
  console.log(`Словарь загружен: ${VALID_WORDS.length} валидных, ${ANSWER_WORDS.length} ответов`);
} catch (e) {
  console.warn('Словарь Russian_clean.js не найден — режимы «Гонка» и «Друг с другом» не будут работать');
  console.warn('  Положите файл в папку server/ с экспортами VALID_WORDS и ANSWER_WORDS');
}

const validSet = new Set(VALID_WORDS.map(w => normalize(w)));
const answersByLength = {
  5: ANSWER_WORDS.filter(w => w.length === 5),
  6: ANSWER_WORDS.filter(w => w.length === 6)
};

const app = express();
const httpServer = createServer(app);

const ALLOWED_ORIGIN = process.env.FRONTEND_URL || '*';
const MAX_TRIES = 6;
const DISCONNECT_GRACE_MS = 7000; // ⏱ время на переподключение (рефреш вкладки)
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
const RACE_WORD_LENGTH = 5; // фиксированная длина для «Гонки»
const TOTAL_ROUNDS = 5;

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGIN,
    methods: ['GET', 'POST']
  },
  transports: ['polling', 'websocket'],
  maxHttpBufferSize: 1e5
});

io.use((socket, next) => {
  const origin = socket.handshake.headers.origin;
  if (ALLOWED_ORIGIN !== '*' && origin !== ALLOWED_ORIGIN) {
    return next(new Error('origin not allowed'));
  }
  next();
});

io.use((socket, next) => {
  socket.data.events = 0;
  socket.data.resetAt = Date.now() + 60000;
  socket.use(([event], next2) => {
    if (Date.now() > socket.data.resetAt) {
      socket.data.events = 0;
      socket.data.resetAt = Date.now() + 60000;
    }
    socket.data.events++;
    if (socket.data.events > 100) return next2(new Error('rate limited'));
    next2();
  });
  next();
});

const rooms = new Map();

/* =====================================================================
   Утилиты
   ===================================================================== */
function normalize(s) {
  return String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
}

// В режиме «Друг с другом» словарь не нужен: можно загадать любое слово-прикол
function validateWord(word) {
  const n = normalize(word);
  if (n.length < 4 || n.length > 7) return null;
  if (!/^[а-я]+$/.test(n)) return null;
  return n;
}

function evaluate(guess, answer) {
  const n = answer.length;
  const result = new Array(n).fill('absent');
  const counts = {};
  for (let i = 0; i < n; i++) counts[answer[i]] = (counts[answer[i]] || 0) + 1;
  for (let i = 0; i < n; i++) {
    if (guess[i] === answer[i]) {
      result[i] = 'correct';
      counts[guess[i]]--;
    }
  }
  for (let i = 0; i < n; i++) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if (counts[ch] > 0) {
      result[i] = 'present';
      counts[ch]--;
    }
  }
  return result;
}

function genRoomId() {
  let id;
  do {
    id = Math.random().toString(36).slice(2, 6).toUpperCase();
  }
  while (rooms.has(id));
  return id;
}

function genToken() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/* =====================================================================
   Turn-based (режим «по очереди»)
   ===================================================================== */
function isSetterSocket(room, socketId) {
  if (room.setterRole === 'host') return room.hostSocket === socketId;
  return room.guestSocket === socketId;
}

function isSocketConnected(socketId) {
  if (!socketId) return false;
  const sock = io.sockets.sockets.get(socketId);
  return !!sock && sock.connected;
}

function leaveCurrentRoom(socket) {
  const oldRoom = rooms.get(socket.data.roomId);
  if (!oldRoom) return;
  if (oldRoom.hostSocket === socket.id) oldRoom.hostSocket = null;
  else if (oldRoom.guestSocket === socket.id) oldRoom.guestSocket = null;
  const other = oldRoom.hostSocket || oldRoom.guestSocket;
  if (other) io.to(other).emit('opponent-left');
  socket.leave(oldRoom.id);
  socket.data.roomId = null;
  socket.data.role = null;
  socket.data.token = null;
}

function emitTurnState(room) {
  const base = {
    roomId: room.id,
    mode: 'turn',
    state: room.state,
    setterRole: room.setterRole,
    round: room.round,
    wordLength: room.wordLength,
    maxTries: MAX_TRIES,
    guesses: room.guesses,
    hasHost: !!room.hostSocket,
    hasGuest: !!room.guestSocket
  };

  const roundOver = room.state === 'won' || room.state === 'lost';

  if (room.hostSocket) {
    const isSetter = room.setterRole === 'host';
    const payload = {
      ...base,
      role: 'host',
      isSetter,
      opponentOnline: isSocketConnected(room.guestSocket)
    };
    if (isSetter || roundOver) payload.secret = room.secret;
    io.to(room.hostSocket).emit('state', payload);
  }

  if (room.guestSocket) {
    const isSetter = room.setterRole === 'guest';
    const payload = {
      ...base,
      role: 'guest',
      isSetter,
      opponentOnline: isSocketConnected(room.hostSocket)
    };
    if (isSetter || roundOver) payload.secret = room.secret;
    io.to(room.guestSocket).emit('state', payload);
  }
}

/* =====================================================================
   Race (режим «Гонка»)
   ===================================================================== */
function decideRaceWinner(room) {
  const {
    host,
    guest
  } = room.players;
  const hostSolved = host.solvedAt !== null;
  const guestSolved = guest.solvedAt !== null;

  if (!hostSolved && !guestSolved) return 'draw';
  if (hostSolved && !guestSolved) return 'host';
  if (!hostSolved && guestSolved) return 'guest';

  if (host.guesses.length !== guest.guesses.length) {
    return host.guesses.length < guest.guesses.length ? 'host' : 'guest';
  }
  return host.solvedAt < guest.solvedAt ? 'host' : 'guest';
}

function emitRaceState(room) {
  const base = {
    roomId: room.id,
    mode: 'race',
    state: room.state,
    wordLength: room.wordLength,
    maxTries: room.maxTries,
    round: room.round,
    totalRounds: TOTAL_ROUNDS,
    hasHost: !!room.hostSocket,
    hasGuest: !!room.guestSocket,
    winner: room.state === 'finished' ? room.winner : null,
    matchOver: !!room.matchOver,
    matchWinner: room.matchWinner || null
  };

  if (room.hostSocket) {
    const payload = {
      ...base,
      role: 'host',
      guesses: room.players.host.guesses,
      finished: room.players.host.finished,
      opponentTries: room.players.guest.guesses.length,
      opponentFinished: room.players.guest.finished,
      opponentSolved: room.players.guest.solvedAt !== null,
      myScore: room.score.host,
      opponentScore: room.score.guest,
      roundHistory: room.roundHistory,
      myReady: !!(room.readyForNext && room.readyForNext.host),
      opponentReady: !!(room.readyForNext && room.readyForNext.guest),
      opponentOnline: isSocketConnected(room.guestSocket)
    };
    if (room.state === 'finished') payload.secret = room.secret;
    io.to(room.hostSocket).emit('state', payload);
  }

  if (room.guestSocket) {
    const payload = {
      ...base,
      role: 'guest',
      guesses: room.players.guest.guesses,
      finished: room.players.guest.finished,
      opponentTries: room.players.host.guesses.length,
      opponentFinished: room.players.host.finished,
      opponentSolved: room.players.host.solvedAt !== null,
      myScore: room.score.guest,
      opponentScore: room.score.host,
      roundHistory: room.roundHistory,
      myReady: !!(room.readyForNext && room.readyForNext.guest),
      opponentReady: !!(room.readyForNext && room.readyForNext.host),
      opponentOnline: isSocketConnected(room.hostSocket)
    };
    if (room.state === 'finished') payload.secret = room.secret;
    io.to(room.guestSocket).emit('state', payload);
  }
}

function emitState(room) {
  room.lastActivity = Date.now();
  if (room.mode === 'race') emitRaceState(room);
  else emitTurnState(room);
}

/* =====================================================================
   Socket.IO
   ===================================================================== */
io.on('connection', (socket) => {

  /* ---- Создание комнаты (turn-based) ---- */
  socket.on('create-room', (cb) => {
    if (typeof cb !== 'function') return;
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const roomId = genRoomId();
    const token = genToken();
    const room = {
      id: roomId,
      mode: 'turn',
      hostSocket: socket.id,
      hostToken: token,
      guestSocket: null,
      guestToken: null,
      secret: null,
      wordLength: null,
      guesses: [],
      state: 'waiting',
      setterRole: 'host',
      round: 1,
      createdAt: Date.now()
    };
    rooms.set(roomId, room);
    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = 'host';
    socket.data.token = token;
    cb({
      ok: true,
      roomId,
      role: 'host',
      token
    });
    emitState(room);
  });

  /* ---- Создание комнаты (race) ---- */
  socket.on('create-race-room', (cb) => {
    if (typeof cb !== 'function') return;
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const len = RACE_WORD_LENGTH;
    const candidates = answersByLength[len] || [];
    if (candidates.length === 0) {
      return cb({
        error: 'Нет слов нужной длины в словаре'
      });
    }
    const roomId = genRoomId();
    const token = genToken();
    const room = {
      id: roomId,
      mode: 'race',
      hostSocket: socket.id,
      hostToken: token,
      guestSocket: null,
      guestToken: null,
      secret: null,
      wordLength: len,
      maxTries: MAX_TRIES,
      state: 'waiting',
      round: 1,
      readyForNext: {
        host: false,
        guest: false
      },
      players: {
        host: {
          guesses: [],
          solvedAt: null,
          finishedAt: null,
          finished: false
        },
        guest: {
          guesses: [],
          solvedAt: null,
          finishedAt: null,
          finished: false
        }
      },
      winner: null,
      score: {
        host: 0,
        guest: 0
      },
      roundHistory: [],
      matchOver: false,
      matchWinner: null,
      readyForNext: {
        host: false,
        guest: false
      },
      roundStartedAt: null,
      createdAt: Date.now()
    };
    rooms.set(roomId, room);
    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = 'host';
    socket.data.token = token;
    cb({
      ok: true,
      roomId,
      role: 'host',
      token
    });
    emitState(room);
  });

  /* ---- Присоединение ---- */
  socket.on('join-room', ({
    roomId
  }, cb) => {
    if (typeof cb !== 'function') return;
    if (socket.data.roomId) leaveCurrentRoom(socket);

    roomId = String(roomId || '').toUpperCase().trim();
    const room = rooms.get(roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (!room.hostSocket) return cb({
      error: 'Комната закрыта'
    });
    if (room.guestSocket) return cb({
      error: 'Комната уже заполнена'
    });
    if (room.state !== 'waiting') return cb({
      error: 'Игра уже идёт'
    });

    const token = genToken();
    room.guestSocket = socket.id;
    room.guestToken = token;

    if (room.mode === 'turn') {
      room.state = 'setting';
    } else {
      // race остаётся в waiting — хост должен нажать «Начать игру»
    }

    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = 'guest';
    socket.data.token = token;
    cb({
      ok: true,
      roomId,
      role: 'guest',
      token
    });
    emitState(room);
  });

  /* ---- Переподключение ---- */
  socket.on('rejoin', ({
    roomId,
    token
  }, cb) => {
    if (typeof cb !== 'function') return;
    roomId = String(roomId || '').toUpperCase().trim();
    const room = rooms.get(roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });

    let role = null;
    if (room.hostToken === token) {
      role = 'host';
      room.hostSocket = socket.id;
    } else if (room.guestToken === token) {
      role = 'guest';
      room.guestSocket = socket.id;
    } else {
      return cb({
        error: 'Неверный токен'
      });
    }

    // ✅ Отменяем таймер удаления — игрок вернулся
    if (room.disconnectTimers && room.disconnectTimers[role]) {
      clearTimeout(room.disconnectTimers[role]);
      delete room.disconnectTimers[role];
    }

    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.role = role;
    socket.data.token = token;
    cb({
      ok: true,
      roomId,
      role
    });
    emitState(room);
  });

  /* ---- Turn-based: загадать слово ---- */
  socket.on('set-secret', ({
    word
  }, cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (room.mode !== 'turn') return cb({
      error: 'Не та комната'
    });

    if (!isSetterSocket(room, socket.id)) {
      return cb({
        error: 'Сейчас не ваша очередь загадывать'
      });
    }
    if (room.state !== 'setting') {
      return cb({
        error: 'Слово уже задано'
      });
    }

    const validated = validateWord(word);
    if (!validated) return cb({
      error: 'Слово должно быть из 4–7 русских букв'
    });

    room.secret = validated;
    room.wordLength = validated.length;
    room.state = 'playing';
    cb({
      ok: true
    });
    emitState(room);
  });

  /* ---- Универсальный обработчик хода ---- */
  socket.on('guess', ({
    word
  }, cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });

    if (room.mode === 'race') {
      handleRaceGuess(room, socket, word, cb);
    } else {
      handleTurnGuess(room, socket, word, cb);
    }
  });

  function handleTurnGuess(room, socket, word, cb) {
    if (isSetterSocket(room, socket.id)) {
      return cb({
        error: 'Сейчас угадывает другой игрок'
      });
    }
    if (room.state !== 'playing') {
      return cb({
        error: 'Игра не активна'
      });
    }

    const validated = validateWord(word);
    if (!validated) return cb({
      error: 'Некорректное слово'
    });
    if (validated.length !== room.wordLength) {
      return cb({
        error: 'Слово должно быть из ' + room.wordLength + ' букв'
      });
    }
    if (room.guesses.some(g => g.guess === validated)) {
      return cb({
        error: 'Это слово уже было'
      });
    }

    const result = evaluate(validated, room.secret);
    room.guesses.push({
      guess: validated,
      result
    });

    if (validated === room.secret) {
      room.state = 'won';
    } else if (room.guesses.length >= MAX_TRIES) {
      room.state = 'lost';
    }

    cb({
      ok: true
    });
    emitState(room);
  }

  function handleRaceGuess(room, socket, word, cb) {
    if (room.state !== 'playing') {
      return cb({
        error: 'Игра не активна'
      });
    }

    const role = room.hostSocket === socket.id ? 'host' : 'guest';
    const player = room.players[role];

    if (player.finished) {
      return cb({
        error: 'Вы уже закончили'
      });
    }

    const n = normalize(word);
    if (!/^[а-я]+$/.test(n)) return cb({
      error: 'Только русские буквы'
    });
    if (n.length !== room.wordLength) {
      return cb({
        error: 'Слово должно быть из ' + room.wordLength + ' букв'
      });
    }
    if (!validSet.has(n)) {
      return cb({
        error: 'Такого слова нет в словаре'
      });
    }
    if (player.guesses.some(g => g.guess === n)) {
      return cb({
        error: 'Это слово уже было'
      });
    }

    const result = evaluate(n, room.secret);
    player.guesses.push({
      guess: n,
      result
    });

    if (n === room.secret) {
      const now = Date.now();
      player.solvedAt = now;
      player.finishedAt = now;
      player.finished = true;
    } else if (player.guesses.length >= room.maxTries) {
      player.finishedAt = Date.now();
      player.finished = true;
    }

    // Раунд завершается, когда оба закончили
    if (room.players.host.finished && room.players.guest.finished) {
      if (!room.score) room.score = {
        host: 0,
        guest: 0
      };
      if (!room.roundHistory) room.roundHistory = [];

      room.state = 'finished';
      room.winner = decideRaceWinner(room);

      if (room.winner === 'host') room.score.host++;
      else if (room.winner === 'guest') room.score.guest++;

      const startTs = room.roundStartedAt || Date.now();
      const hostTime = room.players.host.finishedAt ?
        Math.max(0, Math.round((room.players.host.finishedAt - startTs) / 100) / 10) :
        null;
      const guestTime = room.players.guest.finishedAt ?
        Math.max(0, Math.round((room.players.guest.finishedAt - startTs) / 100) / 10) :
        null;

      room.roundHistory.push({
        round: room.round,
        winner: room.winner,
        hostTries: room.players.host.guesses.length,
        guestTries: room.players.guest.guesses.length,
        hostSolved: room.players.host.solvedAt !== null,
        guestSolved: room.players.guest.solvedAt !== null,
        hostTime,
        guestTime
      });

      if (room.round >= TOTAL_ROUNDS) {
        room.matchOver = true;
        if (room.score.host > room.score.guest) room.matchWinner = 'host';
        else if (room.score.guest > room.score.host) room.matchWinner = 'guest';
        else room.matchWinner = 'draw';
      }
    }

    cb({
      ok: true
    });
    emitState(room);
  }

  /* ---- Race: старт раунда ---- */
  socket.on('start-race', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    room.readyForNext = {
      host: false,
      guest: false
    };
    if (!room || room.mode !== 'race') return cb({
      error: 'Не та комната'
    });
    if (room.hostSocket !== socket.id) return cb({
      error: 'Только хост'
    });
    if (!room.guestSocket) return cb({
      error: 'Нужен второй игрок'
    });
    if (room.state !== 'waiting') return cb({
      error: 'Игра уже идёт'
    });


    const candidates = answersByLength[room.wordLength] || [];
    if (candidates.length === 0) {
      return cb({
        error: 'Нет слов нужной длины в словаре'
      });
    }

    room.secret = candidates[Math.floor(Math.random() * candidates.length)];
    room.players.host = {
      guesses: [],
      solvedAt: null,
      finishedAt: null,
      finished: false
    };
    room.players.guest = {
      guesses: [],
      solvedAt: null,
      finishedAt: null,
      finished: false
    };
    room.state = 'playing';
    room.winner = null;
    room.round = 1;
    room.score = {
      host: 0,
      guest: 0
    };
    room.roundHistory = [];
    room.matchOver = false;
    room.matchWinner = null;
    room.readyForNext = {
      host: false,
      guest: false
    };
    room.roundStartedAt = Date.now();

    cb({
      ok: true
    });
    emitState(room);
  });

  /* ---- Race: следующий раунд ---- */
  socket.on('next-race-round', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room || room.mode !== 'race') return cb({
      error: 'Не та комната'
    });

    if (room.state !== 'finished') {
      if (room.state === 'playing') return cb({
        ok: true
      });
      return cb({
        error: 'Раунд ещё не закончен'
      });
    }
    if (!room.hostSocket || !room.guestSocket) {
      return cb({
        error: 'Оба игрока должны быть на месте'
      });
    }

    const role = room.hostSocket === socket.id ? 'host' : 'guest';
    if (!room.readyForNext) room.readyForNext = {
      host: false,
      guest: false
    };
    room.readyForNext[role] = true;

    const otherRole = role === 'host' ? 'guest' : 'host';

    // Ждём подтверждения второго игрока
    if (!room.readyForNext[otherRole]) {
      cb({
        ok: true,
        waiting: true
      });
      emitState(room);
      return;
    }

    const candidates = answersByLength[room.wordLength] || [];
    if (candidates.length === 0) {
      room.readyForNext[role] = false;
      return cb({
        error: 'Нет слов нужной длины в словаре'
      });
    }

    if (room.matchOver) {
      // Реванш — начинаем новый матч с нуля
      room.round = 1;
      room.score = {
        host: 0,
        guest: 0
      };
      room.roundHistory = [];
      room.matchOver = false;
      room.matchWinner = null;
    } else {
      room.round++;
    }

    room.secret = candidates[Math.floor(Math.random() * candidates.length)];
    room.players.host = {
      guesses: [],
      solvedAt: null,
      finishedAt: null,
      finished: false
    };
    room.players.guest = {
      guesses: [],
      solvedAt: null,
      finishedAt: null,
      finished: false
    };
    room.state = 'playing';
    room.winner = null;
    room.roundStartedAt = Date.now();
    room.readyForNext = {
      host: false,
      guest: false
    };

    cb({
      ok: true
    });
    emitState(room);
  });

  /* ---- Turn-based: следующий раунд ---- */
  socket.on('next-round', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (room.mode !== 'turn') return cb({
      error: 'Не та комната'
    });
    if (room.state !== 'won' && room.state !== 'lost') {
      return cb({
        error: 'Раунд ещё не закончен'
      });
    }
    if (!room.hostSocket || !room.guestSocket) {
      return cb({
        error: 'Оба игрока должны быть на месте'
      });
    }

    room.setterRole = room.setterRole === 'host' ? 'guest' : 'host';
    room.secret = null;
    room.wordLength = null;
    room.guesses = [];
    room.state = 'setting';
    room.round++;

    cb({
      ok: true
    });
    emitState(room);
  });

  /* ---- Выход ---- */
  socket.on('leave-room', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;

    let role = null;
    if (role && room.readyForNext) room.readyForNext[role] = false;

    if (room.hostSocket === socket.id) {
      role = 'host';
      room.hostSocket = null;
      room.hostToken = null;
    } else if (room.guestSocket === socket.id) {
      role = 'guest';
      room.guestSocket = null;
      room.guestToken = null;
    }

    if (role && room.disconnectTimers && room.disconnectTimers[role]) {
      clearTimeout(room.disconnectTimers[role]);
      delete room.disconnectTimers[role];
    }

    if (role && room.readyForNext) room.readyForNext[role] = false;

    const other = room.hostSocket || room.guestSocket;
    if (other) io.to(other).emit('opponent-left');

    socket.leave(room.id);
    socket.data.roomId = null;
    socket.data.role = null;
    socket.data.token = null;

    if (!room.hostSocket && !room.guestSocket) {
      if (room.disconnectTimers) {
        Object.values(room.disconnectTimers).forEach(clearTimeout);
        room.disconnectTimers = null;
      }
      rooms.delete(room.id);
    }
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    const role = socket.data.role;
    if (!role) return;

    const other = role === 'host' ? room.guestSocket : room.hostSocket;
    if (other) io.to(other).emit('opponent-disconnected');

    // Запускаем таймер: если игрок не переподключится за 5 сек — удаляем навсегда
    if (!room.disconnectTimers) room.disconnectTimers = {};
    if (room.disconnectTimers[role]) clearTimeout(room.disconnectTimers[role]);

    room.disconnectTimers[role] = setTimeout(() => {
      delete room.disconnectTimers[role];

      // Если за это время сокет уже заменился (rejoin) — ничего не делаем
      const currentSocket = role === 'host' ? room.hostSocket : room.guestSocket;
      if (currentSocket !== socket.id) return;

      // Удаляем игрока и инвалидируем его токен, чтобы он не мог вернуться
      if (role === 'host') {
        room.hostSocket = null;
        room.hostToken = null;
      } else {
        room.guestSocket = null;
        room.guestToken = null;
      }

      const remaining = role === 'host' ? room.guestSocket : room.hostSocket;
      if (remaining) io.to(remaining).emit('opponent-left');

      // Если оба ушли — комната больше не нужна
      if (!room.hostSocket && !room.guestSocket) {
        rooms.delete(room.id);
      }
    }, DISCONNECT_GRACE_MS);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [id, room] of rooms.entries()) {
    const lastActivity = room.lastActivity || room.createdAt;
    const idle = now - lastActivity;
    const bothGone = !room.hostSocket && !room.guestSocket;
    if (bothGone && idle > 10 * 60 * 1000) {
      rooms.delete(id);
    } else if (idle > ROOM_TTL_MS) {
      rooms.delete(id);
    }
  }
}, 60 * 1000);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    connections: io.engine.clientsCount,
    dictionary: {
      valid: VALID_WORDS.length,
      answers: ANSWER_WORDS.length
    }
  });
});

const port = process.env.PORT || 3000;
httpServer.listen(port, '0.0.0.0', () => {
  console.log('Server on port ' + port);
});