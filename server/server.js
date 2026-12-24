import express from 'express';
import {
  createServer
} from 'http';
import {
  Server
} from 'socket.io';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  fileURLToPath
} from 'url';
import {
  normalize,
  evaluate,
  validateWord,
  decideRaceWinner,
  playerRole,
  buildTurnState,
  buildRaceState,
  MAX_TRIES,
  TOTAL_ROUNDS
} from './game-rules.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
  console.warn('Словарь Russian_clean.js не найден — режим «Гонка» не будет работать');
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
const DISCONNECT_GRACE_MS = 25000;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
const RACE_WORD_LENGTH = 5;
const RACE_FINISH_LIMIT_MS = 60 * 1000;
const ROOMS_FILE = process.env.ROOMS_FILE || path.join(__dirname, 'data', 'rooms.json');
const ROOM_ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

if (ALLOWED_ORIGIN === '*' && (process.env.RAILWAY_ENVIRONMENT || process.env.NODE_ENV === 'production')) {
  console.warn('FRONTEND_URL не задан: в проде любой сайт сможет открыть Socket.IO к этому серверу');
}

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGIN,
    methods: ['GET', 'POST']
  },
  transports: ['polling', 'websocket'],
  maxHttpBufferSize: 1e5
});

function logReject(event, reason, roomId) {
  const roomPart = roomId ? ` room=${roomId}` : '';
  console.warn(`[reject] ${event}: ${reason}${roomPart}`);
}

io.use((socket, next) => {
  const origin = socket.handshake.headers.origin;
  if (ALLOWED_ORIGIN !== '*' && origin !== ALLOWED_ORIGIN) {
    logReject('origin', 'origin not allowed');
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
    if (socket.data.events > 100) {
      logReject(event, 'rate limited', socket.data.roomId);
      return next2(new Error('rate limited'));
    }
    next2();
  });
  next();
});

const rooms = new Map();

function asPayload(data) {
  return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
}

function persistRooms() {
  try {
    fs.mkdirSync(path.dirname(ROOMS_FILE), {
      recursive: true
    });
    const snapshot = [];
    for (const room of rooms.values()) {
      snapshot.push(serializeRoom(room));
    }
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(snapshot));
  } catch (e) {
    console.warn('Не удалось сохранить комнаты:', e.message);
  }
}

function serializeRoom(room) {
  return {
    id: room.id,
    mode: room.mode,
    hostToken: room.hostToken,
    guestToken: room.guestToken,
    secret: room.secret,
    wordLength: room.wordLength,
    guesses: room.guesses || [],
    state: room.state,
    setterRole: room.setterRole,
    round: room.round,
    score: room.score,
    createdAt: room.createdAt,
    lastActivity: room.lastActivity || room.createdAt,
    maxTries: room.maxTries,
    readyForNext: room.readyForNext,
    players: room.players,
    winner: room.winner,
    roundHistory: room.roundHistory,
    matchOver: room.matchOver,
    matchWinner: room.matchWinner,
    roundStartedAt: room.roundStartedAt,
    raceFinishDeadline: room.raceFinishDeadline || null
  };
}

function restoreRooms() {
  try {
    if (!fs.existsSync(ROOMS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
    if (!Array.isArray(raw)) return;
    const now = Date.now();
    for (const saved of raw) {
      if (!saved || !saved.id) continue;
      const room = {
        ...saved,
        hostSocket: null,
        guestSocket: null,
        lastActivity: now
      };
      rooms.set(room.id, room);
      if (room.mode === 'race' && room.state === 'playing' && room.raceFinishDeadline) {
        scheduleRaceFinish(room);
      }
    }
    if (rooms.size) console.log(`Восстановлено комнат: ${rooms.size}`);
  } catch (e) {
    console.warn('Не удалось восстановить комнаты:', e.message);
  }
}

function genRoomId() {
  let id;
  do {
    const bytes = crypto.randomBytes(4);
    id = '';
    for (let i = 0; i < 4; i++) id += ROOM_ID_CHARS[bytes[i] % ROOM_ID_CHARS.length];
  }
  while (rooms.has(id));
  return id;
}

function genToken() {
  return crypto.randomBytes(24).toString('hex');
}

function isSetterSocket(room, socketId) {
  if (room.setterRole === 'host') return room.hostSocket === socketId;
  return room.guestSocket === socketId;
}

function isSocketConnected(socketId) {
  if (!socketId) return false;
  const sock = io.sockets.sockets.get(socketId);
  return !!sock && sock.connected;
}

function bothPlayersConnected(room) {
  return isSocketConnected(room.hostSocket) && isSocketConnected(room.guestSocket);
}

function clearRaceFinishTimer(room) {
  if (room.raceFinishTimer) {
    clearTimeout(room.raceFinishTimer);
    room.raceFinishTimer = null;
  }
}

function closeRaceRound(room) {
  clearRaceFinishTimer(room);
  room.raceFinishDeadline = null;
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

function forceFinishRace(roomId) {
  const room = rooms.get(roomId);
  if (!room || room.mode !== 'race' || room.state !== 'playing') return;
  const now = Date.now();
  for (const role of ['host', 'guest']) {
    const player = room.players[role];
    if (!player.finished) {
      player.finished = true;
      player.finishedAt = now;
    }
  }
  closeRaceRound(room);
  emitState(room);
}

function scheduleRaceFinish(room) {
  clearRaceFinishTimer(room);
  if (!room.raceFinishDeadline) return;
  const wait = Math.max(0, room.raceFinishDeadline - Date.now());
  room.raceFinishTimer = setTimeout(() => forceFinishRace(room.id), wait);
}

function leaveCurrentRoom(socket) {
  const oldRoom = rooms.get(socket.data.roomId);
  if (!oldRoom) return;
  let role = null;
  if (oldRoom.hostSocket === socket.id) {
    role = 'host';
    oldRoom.hostSocket = null;
    oldRoom.hostToken = null;
  } else if (oldRoom.guestSocket === socket.id) {
    role = 'guest';
    oldRoom.guestSocket = null;
    oldRoom.guestToken = null;
  }
  if (role && oldRoom.disconnectTimers && oldRoom.disconnectTimers[role]) {
    clearTimeout(oldRoom.disconnectTimers[role]);
    delete oldRoom.disconnectTimers[role];
  }
  if (role && oldRoom.readyForNext) oldRoom.readyForNext[role] = false;
  const other = oldRoom.hostSocket || oldRoom.guestSocket;
  if (other) io.to(other).emit('opponent-left');
  socket.leave(oldRoom.id);
  socket.data.roomId = null;
  socket.data.role = null;
  socket.data.token = null;
  if (!oldRoom.hostSocket && !oldRoom.guestSocket) {
    clearRaceFinishTimer(oldRoom);
    rooms.delete(oldRoom.id);
  }
  persistRooms();
}

function opponentTypingLength(room, role) {
  const otherId = role === 'host' ? room.guestSocket : room.hostSocket;
  if (!otherId) return 0;
  const sock = io.sockets.sockets.get(otherId);
  return sock && sock.data ? (sock.data.typingLength || 0) : 0;
}

function emitTurnState(room) {
  if (room.hostSocket) {
    io.to(room.hostSocket).emit('state', buildTurnState(room, 'host', {
      maxTries: MAX_TRIES,
      opponentOnline: isSocketConnected(room.guestSocket),
      opponentTyping: opponentTypingLength(room, 'host')
    }));
  }
  if (room.guestSocket) {
    io.to(room.guestSocket).emit('state', buildTurnState(room, 'guest', {
      maxTries: MAX_TRIES,
      opponentOnline: isSocketConnected(room.hostSocket),
      opponentTyping: opponentTypingLength(room, 'guest')
    }));
  }
}

function emitRaceState(room) {
  if (room.hostSocket) {
    io.to(room.hostSocket).emit('state', buildRaceState(room, 'host', {
      totalRounds: TOTAL_ROUNDS,
      opponentOnline: isSocketConnected(room.guestSocket),
      opponentTyping: opponentTypingLength(room, 'host')
    }));
  }
  if (room.guestSocket) {
    io.to(room.guestSocket).emit('state', buildRaceState(room, 'guest', {
      totalRounds: TOTAL_ROUNDS,
      opponentOnline: isSocketConnected(room.hostSocket),
      opponentTyping: opponentTypingLength(room, 'guest')
    }));
  }
}

function emitState(room) {
  room.lastActivity = Date.now();
  if (room.mode === 'race') emitRaceState(room);
  else emitTurnState(room);
  persistRooms();
}

function emptyRacePlayer() {
  return {
    guesses: [],
    solvedAt: null,
    finishedAt: null,
    finished: false
  };
}

restoreRooms();

io.on('connection', (socket) => {
  socket.data.typingLength = 0;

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
      score: {
        host: 0,
        guest: 0
      },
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
        host: emptyRacePlayer(),
        guest: emptyRacePlayer()
      },
      winner: null,
      score: {
        host: 0,
        guest: 0
      },
      roundHistory: [],
      matchOver: false,
      matchWinner: null,
      roundStartedAt: null,
      raceFinishDeadline: null,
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

  socket.on('join-room', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('join-room', 'bad payload');
      return cb({
        error: 'Некорректный запрос'
      });
    }
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const roomId = String(payload.roomId || '').toUpperCase().trim();
    const room = rooms.get(roomId);
    if (!room) {
      logReject('join-room', 'not found', roomId);
      return cb({
        error: 'Комната не найдена'
      });
    }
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
      room.state = 'ready';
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

  socket.on('rejoin', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('rejoin', 'bad payload');
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const roomId = String(payload.roomId || '').toUpperCase().trim();
    const token = payload.token;
    const room = rooms.get(roomId);
    if (!room) {
      logReject('rejoin', 'not found', roomId);
      return cb({
        error: 'Комната не найдена'
      });
    }

    let role = null;
    if (room.hostToken && room.hostToken === token) {
      role = 'host';
      room.hostSocket = socket.id;
    } else if (room.guestToken && room.guestToken === token) {
      role = 'guest';
      room.guestSocket = socket.id;
    } else {
      logReject('rejoin', 'bad token', roomId);
      return cb({
        error: 'Неверный токен'
      });
    }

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

  socket.on('set-secret', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('set-secret', 'bad payload', socket.data.roomId);
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (room.mode !== 'turn') return cb({
      error: 'Не та комната'
    });
    if (!playerRole(room, socket.id)) return cb({
      error: 'Вы не в этой комнате'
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

    const validated = validateWord(payload.word);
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

  socket.on('guess', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('guess', 'bad payload', socket.data.roomId);
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (!playerRole(room, socket.id)) return cb({
      error: 'Вы не в этой комнате'
    });

    socket.data.typingLength = 0;

    if (room.mode === 'race') {
      handleRaceGuess(room, socket, payload.word, cb);
    } else {
      handleTurnGuess(room, socket, payload.word, cb);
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
      const guesser = room.setterRole === 'host' ? 'guest' : 'host';
      room.score[guesser]++;
    } else if (room.guesses.length >= MAX_TRIES) {
      room.state = 'lost';
      room.score[room.setterRole]++;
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

    const role = playerRole(room, socket.id);
    if (!role) {
      return cb({
        error: 'Вы не в этой комнате'
      });
    }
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

    if (room.players.host.finished && room.players.guest.finished) {
      closeRaceRound(room);
    } else if (player.finished && !room.raceFinishDeadline) {
      room.raceFinishDeadline = Date.now() + RACE_FINISH_LIMIT_MS;
      scheduleRaceFinish(room);
    }

    cb({
      ok: true
    });
    emitState(room);
  }

  socket.on('start-race', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room || room.mode !== 'race') return cb({
      error: 'Не та комната'
    });
    if (room.hostSocket !== socket.id) return cb({
      error: 'Только хост'
    });
    if (!room.guestSocket) return cb({
      error: 'Нужен второй игрок'
    });
    if (room.state !== 'waiting' && room.state !== 'ready') return cb({
      error: 'Игра уже идёт'
    });
    if (!bothPlayersConnected(room)) return cb({
      error: 'Оба игрока должны быть на месте'
    });

    const candidates = answersByLength[room.wordLength] || [];
    if (candidates.length === 0) {
      return cb({
        error: 'Нет слов нужной длины в словаре'
      });
    }

    room.secret = candidates[Math.floor(Math.random() * candidates.length)];
    room.players.host = emptyRacePlayer();
    room.players.guest = emptyRacePlayer();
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
    room.raceFinishDeadline = null;
    clearRaceFinishTimer(room);

    cb({
      ok: true
    });
    emitState(room);
  });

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
    if (!bothPlayersConnected(room)) {
      return cb({
        error: 'Оба игрока должны быть на месте'
      });
    }

    const role = playerRole(room, socket.id);
    if (!role) return cb({
      error: 'Вы не в этой комнате'
    });
    if (!room.readyForNext) room.readyForNext = {
      host: false,
      guest: false
    };
    room.readyForNext[role] = true;

    const otherRole = role === 'host' ? 'guest' : 'host';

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
    room.players.host = emptyRacePlayer();
    room.players.guest = emptyRacePlayer();
    room.state = 'playing';
    room.winner = null;
    room.roundStartedAt = Date.now();
    room.readyForNext = {
      host: false,
      guest: false
    };
    room.raceFinishDeadline = null;
    clearRaceFinishTimer(room);

    cb({
      ok: true
    });
    emitState(room);
  });

  socket.on('next-round', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (room.mode !== 'turn') return cb({
      error: 'Не та комната'
    });
    if (!playerRole(room, socket.id)) return cb({
      error: 'Вы не в этой комнате'
    });
    if (room.state !== 'won' && room.state !== 'lost') {
      return cb({
        error: 'Раунд ещё не закончен'
      });
    }
    if (!bothPlayersConnected(room)) {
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

  socket.on('typing', (data) => {
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    if (!payload || !room) return;
    const role = playerRole(room, socket.id);
    if (!role) return;
    const length = Math.max(0, Math.min(7, Number(payload.length) || 0));
    socket.data.typingLength = length;
    const other = role === 'host' ? room.guestSocket : room.hostSocket;
    if (other) io.to(other).emit('opponent-typing', {
      length
    });
  });

  socket.on('leave-room', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;

    let role = null;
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
    socket.data.typingLength = 0;

    if (!room.hostSocket && !room.guestSocket) {
      if (room.disconnectTimers) {
        Object.values(room.disconnectTimers).forEach(clearTimeout);
        room.disconnectTimers = null;
      }
      clearRaceFinishTimer(room);
      rooms.delete(room.id);
    }
    persistRooms();
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    const role = socket.data.role;
    if (!role) return;

    socket.data.typingLength = 0;
    const other = role === 'host' ? room.guestSocket : room.hostSocket;
    if (other) io.to(other).emit('opponent-disconnected');

    if (!room.disconnectTimers) room.disconnectTimers = {};
    if (room.disconnectTimers[role]) clearTimeout(room.disconnectTimers[role]);

    room.disconnectTimers[role] = setTimeout(() => {
      delete room.disconnectTimers[role];

      const currentSocket = role === 'host' ? room.hostSocket : room.guestSocket;
      if (currentSocket !== socket.id) return;

      if (role === 'host') {
        room.hostSocket = null;
        room.hostToken = null;
      } else {
        room.guestSocket = null;
        room.guestToken = null;
      }

      const remaining = role === 'host' ? room.guestSocket : room.hostSocket;
      if (remaining) io.to(remaining).emit('opponent-left');

      if (!room.hostSocket && !room.guestSocket) {
        clearRaceFinishTimer(room);
        rooms.delete(room.id);
      }
      persistRooms();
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
      clearRaceFinishTimer(room);
      rooms.delete(id);
    } else if (idle > ROOM_TTL_MS) {
      clearRaceFinishTimer(room);
      rooms.delete(id);
    }
  }
  persistRooms();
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
