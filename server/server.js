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
  parseWordLength,
  parseRaceGoal,
  parseBots,
  roomSettings,
  changeSettings,
  seatById,
  seatBySocket,
  activeSeats,
  addRaceSeat,
  uniqueName,
  isHost,
  PRANKS,
  PRANK_PAUSE_MS,
  removeRaceSeat,
  humanSeats,
  seatBots,
  sitDown,
  botTakesSeat,
  isRaceDecided,
  addRaceGuess,
  allRaceReady,
  startRaceRound,
  closeRaceRound,
  buildTurnState,
  buildRaceState,
  MAX_TRIES,
  MAX_RACE_PLAYERS,
  MIN_WORD_LENGTH,
  MAX_WORD_LENGTH
} from './game-rules.js';
import {
  dealCards,
  launchCards,
  catchCard,
  rewardGuess,
  playCard
} from './cards.js';
import {
  stepBot
} from './bots.js';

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
const answersByLength = {};
for (let len = MIN_WORD_LENGTH; len <= MAX_WORD_LENGTH; len++) {
  answersByLength[len] = ANSWER_WORDS.filter(w => w.length === len);
}

const app = express();
const httpServer = createServer(app);

const ALLOWED_ORIGIN = (process.env.FRONTEND_URL || '').replace(/\/+$/, '') || '*'; // адрес из браузера копируют с чертой на конце
const DISCONNECT_GRACE_MS = Number(process.env.DISCONNECT_GRACE_MS) || 25000;
const RACE_FINISH_LIMIT_MS = Number(process.env.RACE_FINISH_LIMIT_MS) || 60 * 1000;
const BOT_SPEED = Number(process.env.BOT_SPEED) || 1; // во сколько раз боты быстрее обычного: для проверок
const ROOMS_FILE = process.env.ROOMS_FILE || path.join(__dirname, 'data', 'rooms.json');
// Без O и 0, I и 1: на слух и на глаз их путают
const ROOM_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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

function roomCode(value) {
  return typeof value === 'string' ? value.toUpperCase().trim() : '';
}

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

// Таймеры и socket id переживать перезапуск не должны
function serializeRoom(room) {
  const {
    disconnectTimers,
    raceFinishTimer,
    ...saved
  } = room;
  return {
    ...saved,
    seats: room.seats.map(seat => ({
      ...seat,
      socket: null
    }))
  };
}

function restoreRooms() {
  try {
    if (!fs.existsSync(ROOMS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
    if (!Array.isArray(raw)) return;
    const now = Date.now();
    for (const saved of raw) {
      // Снимки старого формата (без seats) пропускаем
      if (!saved || !saved.id || !Array.isArray(saved.seats)) continue;
      const room = {
        ...saved,
        lastActivity: now
      };
      rooms.set(room.id, room);
      if (room.mode === 'race' && room.state === 'playing' && room.raceFinishDeadline) {
        scheduleRaceFinish(room);
      }
      // Кто не вернётся после перезапуска, не должен держать остальных
      for (const seat of humanSeats(room)) scheduleSeatRemoval(room, seat);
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

function isSocketConnected(socketId) {
  if (!socketId) return false;
  const sock = io.sockets.sockets.get(socketId);
  return !!sock && sock.connected;
}

function isSeatOnline(seat) {
  return !!seat.bot || isSocketConnected(seat.socket);
}

// Хватает ли игроков в соревновании, решает allRaceReady: после матча ботов может ещё не быть за столом
function everyoneOnline(room) {
  const seats = activeSeats(room);
  return (room.mode === 'race' || seats.length >= 2) && seats.every(isSeatOnline);
}

function otherSeats(room, seat) {
  return activeSeats(room).filter(s => s !== seat);
}

function emitToSeats(seats, event, payload) {
  for (const seat of seats) {
    if (seat.socket) io.to(seat.socket).emit(event, payload);
  }
}

function pickAnswer(length) {
  const candidates = answersByLength[length] || [];
  return candidates[Math.floor(Math.random() * candidates.length)] || null;
}

function pickRaceAnswer(room) {
  const { wordLength } = roomSettings(room);
  return pickAnswer(wordLength === 'random' ?
    crypto.randomInt(MIN_WORD_LENGTH, MAX_WORD_LENGTH + 1) : wordLength);
}

function clearRaceFinishTimer(room) {
  if (room.raceFinishTimer) {
    clearTimeout(room.raceFinishTimer);
    room.raceFinishTimer = null;
  }
}

function finishRaceRound(room) {
  clearRaceFinishTimer(room);
  closeRaceRound(room);
}

function forceFinishRace(roomId) {
  const room = rooms.get(roomId);
  if (!room || room.mode !== 'race' || room.state !== 'playing') return;
  const now = Date.now();
  for (const seat of activeSeats(room)) {
    if (!seat.finished) {
      seat.finished = true;
      seat.timedOut = true;
      seat.finishedAt = now;
    }
  }
  finishRaceRound(room);
  emitState(room);
}

function scheduleRaceFinish(room) {
  clearRaceFinishTimer(room);
  if (!room.raceFinishDeadline) return;
  const wait = Math.max(0, room.raceFinishDeadline - Date.now());
  room.raceFinishTimer = setTimeout(() => forceFinishRace(room.id), wait);
}

// Следующий раунд (или реванш) начинается, когда готовы и на связи все, кто остался
function maybeStartNextRaceRound(room) {
  if (room.mode !== 'race' || room.state !== 'finished') return;
  if (!allRaceReady(room) || !everyoneOnline(room)) return;
  clearRaceFinishTimer(room);
  startRaceRound(room, pickRaceAnswer(room), {
    newMatch: room.matchOver
  });
}

function clearDisconnectTimer(room, id) {
  if (room.disconnectTimers && room.disconnectTimers[id]) {
    clearTimeout(room.disconnectTimers[id]);
    delete room.disconnectTimers[id];
  }
}

// Освобождает место, если игрок не вернётся за DISCONNECT_GRACE_MS (rejoin снимает таймер)
function scheduleSeatRemoval(room, seat) {
  clearDisconnectTimer(room, seat.id);
  if (!room.disconnectTimers) room.disconnectTimers = {};
  room.disconnectTimers[seat.id] = setTimeout(() => removePlayer(room, seat), DISCONNECT_GRACE_MS);
}

function deleteRoom(room) {
  clearRaceFinishTimer(room);
  Object.values(room.disconnectTimers || {}).forEach(clearTimeout);
  room.disconnectTimers = {};
  rooms.delete(room.id);
}

function removePlayer(room, seat) {
  clearDisconnectTimer(room, seat.id);
  if (room.mode !== 'race') room.seats = room.seats.filter(s => s !== seat);
  else if (!botTakesSeat(room, seat)) removeRaceSeat(room, seat.id);

  // Без людей боты комнату не держат
  const rest = activeSeats(room);
  if (!rest.some(s => !s.bot)) {
    deleteRoom(room);
    persistRooms();
    return;
  }

  // Вдвоём без соперника играть нельзя. В гонке одиночка остаётся только
  // в лобби (можно ждать новых игроков) и на таблице итогов матча.
  const canStay = room.mode === 'race' &&
    (rest.length >= 2 || room.state === 'waiting' || room.matchOver);
  if (!canStay) {
    room.closed = true; // кто был без связи, узнает об этом при возвращении
    clearRaceFinishTimer(room);
    emitToSeats(rest, 'opponent-left', {
      name: seat.name || ''
    });
    persistRooms();
    return;
  }

  if (room.state === 'playing' && isRaceDecided(room)) finishRaceRound(room);
  else maybeStartNextRaceRound(room);
  emitState(room);
}

function leaveCurrentRoom(socket) {
  const room = rooms.get(socket.data.roomId);
  if (room) {
    socket.leave(room.id);
    const seat = seatBySocket(room, socket.id);
    if (seat) removePlayer(room, seat);
  }
  socket.data.roomId = socket.data.token = null;
}

function enterRoom(socket, room, token) {
  socket.join(room.id);
  socket.data.roomId = room.id;
  socket.data.token = token;
}

function emitTurnState(room) {
  for (const seat of room.seats) {
    if (!seat.socket) continue;
    const other = otherSeats(room, seat)[0];
    io.to(seat.socket).emit('state', buildTurnState(room, seat.id, {
      maxTries: MAX_TRIES,
      opponentOnline: !!other && isSeatOnline(other)
    }));
  }
}

function emitRaceState(room) {
  for (const seat of activeSeats(room)) {
    if (!seat.socket) continue;
    io.to(seat.socket).emit('state', buildRaceState(room, seat.id, {
      online: isSeatOnline
    }));
  }
}

function emitState(room) {
  room.lastActivity = Date.now();
  launchCards(room);
  if (room.mode === 'race') emitRaceState(room);
  else emitTurnState(room);
  persistRooms();
}

// Засчитывает попытку и смотрит, не кончился ли раунд. Первый закончивший запускает остальным минуту
function raceGuess(room, seat, word, by) {
  addRaceGuess(room, seat, word, {
    by
  });
  if (isRaceDecided(room)) {
    finishRaceRound(room);
  } else if (seat.finished && !room.raceFinishDeadline) {
    room.raceFinishDeadline = Date.now() + RACE_FINISH_LIMIT_MS;
    scheduleRaceFinish(room);
  }
}

// own — карта твоя, даже если подписана чужим именем
function announceCard(room, seat, event) {
  // Кому вернул бумеранг, остальным не говорим: под чужим именем это выдало бы бросавшего
  const hide = e => e.outcome === 'returned' ? { ...e, victim: null } : e;
  emitToSeats(otherSeats(room, seat), 'card', event.hits ? { ...event, hits: event.hits.map(hide) } : hide(event));
  emitToSeats([seat], 'card', {
    ...event,
    own: true
  });
}

/* ---- Боты: раз в полсекунды каждый решает, не пора ли что-то сделать. Ходят по тем же правилам, что и люди ---- */
const BOT_TICK_MS = 500;

function moveBot(room, seat) {
  const move = stepBot(room, seat, {
    words: answersByLength[room.wordLength],
    speed: BOT_SPEED
  });
  if (!move) return;
  if (move.do === 'guess') {
    if (!move.word) return;
    raceGuess(room, seat, move.word);
    emitState(room);
  } else if (move.do === 'catch') {
    if (!catchCard(room, seat, move.drop, move.kind).error) emitState(room);
  } else {
    const { error, event, gift } = playCard(room, seat, move.card, move.target, move);
    if (error) return; // не вышло — попробует в другой раз
    if (gift) raceGuess(room, seatById(room, gift.to), gift.word, event.from);
    emitState(room);
    if (event) announceCard(room, seat, event);
  }
}

setInterval(() => {
  for (const room of rooms.values()) {
    if (room.mode !== 'race' || room.closed) continue;
    for (const seat of room.seats) {
      if (!seat.bot || seat.left || room.state !== 'playing') continue;
      try {
        moveBot(room, seat);
      } catch (e) {
        console.error('[bot]', e);
      }
    }
  }
}, BOT_TICK_MS);

restoreRooms();

io.on('connection', (socket) => {
  // Ошибка на одном сообщении не должна ронять сервер со всеми комнатами: отвечаем игроку и пишем в журнал
  const on = (name, handler) => socket.on(name, (...args) => {
    try {
      handler(...args);
    } catch (e) {
      console.error(`[${name}]`, e);
      const cb = args.at(-1);
      if (typeof cb === 'function') cb({
        error: 'Ошибка на сервере, попробуйте ещё раз'
      });
    }
  });

  on('create-room', (data, cb) => {
    // Старый клиент присылает только callback
    if (typeof data === 'function') {
      cb = data;
      data = {};
    }
    if (typeof cb !== 'function') return;
    const payload = asPayload(data) || {};
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const token = genToken();
    const room = {
      id: genRoomId(),
      mode: 'turn',
      cards: payload.cards === true,
      seats: [{
        id: 'host',
        token,
        socket: socket.id
      }],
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
    room.seats[0].name = uniqueName({
      seats: []
    }, payload.name);
    rooms.set(room.id, room);
    enterRoom(socket, room, token);
    cb({
      ok: true,
      roomId: room.id,
      role: 'host',
      token
    });
    emitState(room);
  });

  on('create-race-room', (data, cb) => {
    // Старый клиент присылает только callback
    if (typeof data === 'function') {
      cb = data;
      data = {};
    }
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const wordLength = payload && parseWordLength(payload.wordLength);
    if (!wordLength) {
      logReject('create-race-room', 'bad payload');
      return cb({
        error: 'Некорректная длина слова'
      });
    }
    const raceGoal = parseRaceGoal(payload.raceGoal);
    if (!raceGoal) {
      logReject('create-race-room', 'bad goal');
      return cb({
        error: 'Некорректный режим соревнования'
      });
    }
    const bots = parseBots(payload.bots);
    if (!bots) {
      logReject('create-race-room', 'bad bots');
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const randomLength = wordLength === 'random';
    if (!pickAnswer(randomLength ? MIN_WORD_LENGTH : wordLength)) {
      return cb({
        error: 'Нет слов нужной длины в словаре'
      });
    }
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const token = genToken();
    const room = {
      id: genRoomId(),
      mode: 'race',
      cards: payload.cards === true,
      seats: [],
      hostId: null,
      secret: null,
      wordLength: randomLength ? null : wordLength,
      randomLength,
      raceGoal,
      bots,
      maxTries: MAX_TRIES,
      state: 'waiting',
      round: 1,
      winner: null,
      roundHistory: [],
      matchOver: false,
      matchWinners: [],
      roundStartedAt: null,
      raceFinishDeadline: null,
      createdAt: Date.now()
    };
    const seat = addRaceSeat(room, token, socket.id, payload.name);
    room.hostId = seat.id;
    seatBots(room);
    rooms.set(room.id, room);
    enterRoom(socket, room, token);
    cb({
      ok: true,
      roomId: room.id,
      role: seat.id,
      token
    });
    emitState(room);
  });

  on('join-room', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('join-room', 'bad payload');
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const roomId = roomCode(payload.roomId);
    const room = rooms.get(roomId);
    if (!room) {
      logReject('join-room', 'not found', roomId);
      return cb({
        error: 'Комната не найдена'
      });
    }
    const own = seatBySocket(room, socket.id);
    if (own) return cb({ ok: true, roomId, role: own.id, token: own.token });
    const maxPlayers = room.mode === 'race' ? MAX_RACE_PLAYERS : 2;
    if ((room.mode === 'race' ? humanSeats(room) : activeSeats(room)).length >= maxPlayers) return cb({
      error: 'Комната уже заполнена'
    });
    // За бота можно сесть и посреди матча
    if (room.state !== 'waiting' && !activeSeats(room).some(s => s.bot)) return cb({
      error: 'Игра уже идёт'
    });
    // Прежнее место отдаём, только когда новое точно есть
    if (socket.data.roomId) leaveCurrentRoom(socket);

    const token = genToken();
    let seat;
    if (room.mode === 'race') {
      seat = sitDown(room, token, socket.id, payload.name);
    } else {
      seat = {
        id: 'guest',
        name: uniqueName(room, payload.name),
        token,
        socket: socket.id
      };
      room.seats.push(seat);
      room.state = 'setting';
    }

    enterRoom(socket, room, token);
    cb({
      ok: true,
      roomId,
      role: seat.id,
      token
    });
    emitState(room);
  });

  on('rejoin', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    if (!payload) {
      logReject('rejoin', 'bad payload');
      return cb({
        error: 'Некорректный запрос'
      });
    }
    const roomId = roomCode(payload.roomId);
    const token = payload.token;
    const room = rooms.get(roomId);
    if (!room) {
      logReject('rejoin', 'not found', roomId);
      return cb({
        error: 'Комната не найдена'
      });
    }

    const seat = activeSeats(room).find(s => s.token && s.token === token);
    if (!seat) {
      logReject('rejoin', 'bad token', roomId);
      return cb({
        error: 'Неверный токен'
      });
    }
    if (payload.free && isSeatOnline(seat)) return cb({
      error: 'Место занято'
    });
    if (room.closed) {
      removePlayer(room, seat);
      return cb({
        error: 'Соперник вышел',
        closed: true
      });
    }
    if (socket.data.roomId && socket.data.roomId !== roomId) leaveCurrentRoom(socket);

    seat.socket = socket.id;
    clearDisconnectTimer(room, seat.id);
    enterRoom(socket, room, token);
    cb({
      ok: true,
      roomId,
      role: seat.id
    });
    maybeStartNextRaceRound(room);
    emitState(room);
  });

  on('set-secret', (data, cb) => {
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
    const seat = seatBySocket(room, socket.id);
    if (!seat) return cb({
      error: 'Вы не в этой комнате'
    });

    if (room.setterRole !== seat.id) {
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
    dealCards(room, room.seats);
    cb({
      ok: true
    });
    emitState(room);
  });

  on('guess', (data, cb) => {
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
    const seat = seatBySocket(room, socket.id);
    if (!seat) return cb({
      error: 'Вы не в этой комнате'
    });


    if (room.mode === 'race') {
      handleRaceGuess(room, seat, payload.word, cb);
    } else {
      handleTurnGuess(room, seat, payload.word, cb);
    }
  });

  function handleTurnGuess(room, seat, word, cb) {
    if (room.setterRole === seat.id) {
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
      room.score[seat.id]++;
    } else if (room.guesses.length >= MAX_TRIES) {
      room.state = 'lost';
      room.score[room.setterRole]++;
    } else {
      rewardGuess(room, seat, otherSeats(room, seat)[0]);
    }

    cb({
      ok: true
    });
    emitState(room);
  }

  function handleRaceGuess(room, seat, word, cb) {
    if (room.state !== 'playing') {
      return cb({
        error: 'Игра не активна'
      });
    }
    if (seat.finished) {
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
    if (seat.guesses.some(g => g.guess === n)) {
      return cb({
        error: 'Это слово уже было'
      });
    }

    raceGuess(room, seat, n);
    cb({
      ok: true
    });
    emitState(room);
  }

  // Настройки комнаты: { wordLength?, raceGoal?, cards?, bots? } — что прислали, то и меняем
  on('set-room-settings', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    if (!payload) return cb({
      error: 'Некорректный запрос'
    });
    if (!room || !isHost(room, seatBySocket(room, socket.id))) return cb({
      error: 'Только хост'
    });
    const error = changeSettings(room, payload);
    if (error) {
      logReject('set-room-settings', error, room.id);
      return cb({
        error
      });
    }
    cb({
      ok: true
    });
    emitState(room);
  });

  // Хохотушки: хост включает их сразу для всей комнаты
  on('set-fun-mode', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    if (!payload || typeof payload.on !== 'boolean') return cb({
      error: 'Некорректный запрос'
    });
    if (!room || !isHost(room, seatBySocket(room, socket.id))) return cb({
      error: 'Только хост'
    });
    room.funMode = payload.on;
    cb({
      ok: true
    });
    emitState(room);
  });

  // Одну из летящих карт поймали (kind) или упустили обе (null)
  on('catch-card', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    const seat = room && seatBySocket(room, socket.id);
    if (!payload) return cb({
      error: 'Некорректный запрос'
    });
    if (!seat) return cb({
      error: 'Вы не в этой комнате'
    });
    const {
      error,
      result
    } = catchCard(room, seat, payload.drop, payload.kind);
    if (error) return cb({
      error
    });
    emitState(room);
    cb({
      ok: true,
      ...result
    });
  });

  // Карта: баф себе или дебаф сопернику
  on('use-card', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    const seat = room && seatBySocket(room, socket.id);
    if (!payload) return cb({
      error: 'Некорректный запрос'
    });
    if (!seat) return cb({
      error: 'Вы не в этой комнате'
    });
    // Для «Подарка»: слово из словаря, набранное в своей строке
    const word = normalize(payload.word);
    const {
      error,
      result,
      event,
      gift
    } = playCard(room, seat, payload.card, payload.target, {
      word: word.length === room.wordLength && validSet.has(word) ? word : null,
      letter: normalize(payload.letter) // для «Звонка»: о какой букве спросили
    });
    if (error) return cb({
      error
    });
    if (gift) raceGuess(room, seatById(room, gift.to), gift.word, event.from);
    emitState(room);
    cb({
      ok: true,
      ...result
    });
    if (event) announceCard(room, seat, event);
  });

  // Разовый прикол от хоста. Кто его устроил, остальным не сообщаем
  on('prank', (data, cb) => {
    if (typeof cb !== 'function') return;
    const payload = asPayload(data);
    const room = rooms.get(socket.data.roomId);
    if (!payload || !PRANKS.includes(payload.kind)) return cb({
      error: 'Некорректный запрос'
    });
    if (!room || !isHost(room, seatBySocket(room, socket.id))) return cb({
      error: 'Только хост'
    });
    if (!room.funMode) return cb({
      error: 'Хохотушки выключены'
    });
    const now = Date.now();
    if (now - (room.lastPrankAt || 0) < PRANK_PAUSE_MS) return cb({
      error: 'Не так часто'
    });
    room.lastPrankAt = now;
    room.lastActivity = now;
    cb({
      ok: true
    });
    emitToSeats(activeSeats(room), 'prank', {
      kind: payload.kind
    });
  });

  on('start-race', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room || room.mode !== 'race') return cb({
      error: 'Не та комната'
    });
    const seat = seatBySocket(room, socket.id);
    if (!seat || room.hostId !== seat.id) return cb({
      error: 'Только хост'
    });
    if (room.state !== 'waiting') return cb({
      error: 'Игра уже идёт'
    });
    if (activeSeats(room).length < 2) return cb({
      error: 'Нужен хотя бы ещё один игрок'
    });
    if (!everyoneOnline(room)) return cb({
      error: 'Все игроки должны быть на месте'
    });

    clearRaceFinishTimer(room);
    startRaceRound(room, pickRaceAnswer(room), {
      newMatch: true
    });

    cb({
      ok: true
    });
    emitState(room);
  });

  // Готовность к следующему раунду: { ready: false } снимает её
  on('next-race-round', (data, cb) => {
    // Подтверждение присылают без данных, как и старый клиент
    if (typeof data === 'function') {
      cb = data;
      data = {};
    }
    if (typeof cb !== 'function') return;
    const payload = asPayload(data) || {};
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

    const seat = seatBySocket(room, socket.id);
    if (!seat) return cb({
      error: 'Вы не в этой комнате'
    });

    seat.ready = payload.ready !== false;
    maybeStartNextRaceRound(room);
    cb({
      ok: true,
      waiting: room.state === 'finished'
    });
    emitState(room);
  });

  on('next-round', (cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.roomId);
    if (!room) return cb({
      error: 'Комната не найдена'
    });
    if (room.mode !== 'turn') return cb({
      error: 'Не та комната'
    });
    if (!seatBySocket(room, socket.id)) return cb({
      error: 'Вы не в этой комнате'
    });
    if (room.state !== 'won' && room.state !== 'lost') {
      return cb({
        error: 'Раунд ещё не закончен'
      });
    }
    if (!everyoneOnline(room)) {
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

  on('leave-room', () => leaveCurrentRoom(socket));

  on('disconnect', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    const seat = seatBySocket(room, socket.id);
    if (!seat) return;

    // Та же игра открыта ещё в одной вкладке: место переходит к ней
    const twin = [...io.sockets.sockets.values()].find(s => s !== socket && s.connected && s.data.roomId === room.id && s.data.token === seat.token);
    if (twin) {
      seat.socket = twin.id;
      emitState(room);
      return;
    }

    if (room.mode === 'race') emitState(room);
    else emitToSeats(otherSeats(room, seat), 'opponent-disconnected');

    scheduleSeatRemoval(room, seat);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    const lastActivity = room.lastActivity || room.createdAt;
    const idle = now - lastActivity;
    // Пока хоть кто-то на связи, комната ждёт друзей сколько угодно
    if (!room.seats.some(s => !s.bot && isSeatOnline(s)) && idle > 10 * 60 * 1000) deleteRoom(room);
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
