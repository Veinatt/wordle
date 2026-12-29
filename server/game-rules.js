import { normalize, evaluate } from './evaluate.js';
import { dealCards, nextRoundCards, rewardRound, rewardGuess, dropMasks, viewCards, countCards } from './cards.js';
import { PERSONAS, BOT_LEVELS } from './bots.js';

export { normalize, evaluate } from './evaluate.js';

export const MAX_TRIES = 6;
export const TOTAL_ROUNDS = 5;
export const MAX_RACE_PLAYERS = 4;
export const MIN_WORD_LENGTH = 4;
export const MAX_WORD_LENGTH = 7;
export const DEFAULT_WORD_LENGTH = 5;

export function validateWord(word) {
  const n = normalize(word);
  if (n.length < MIN_WORD_LENGTH || n.length > MAX_WORD_LENGTH) return null;
  if (!/^[а-я]+$/.test(n)) return null;
  return n;
}

// 'random' — своя длина в каждом раунде, undefined/null — длина по умолчанию,
// некорректное значение — null
export function parseWordLength(value) {
  if (value === 'random') return value;
  if (value === undefined || value === null) return DEFAULT_WORD_LENGTH;
  if (!Number.isInteger(value)) return null;
  return value >= MIN_WORD_LENGTH && value <= MAX_WORD_LENGTH ? value : null;
}

// Что решает раунд гонки: 'accuracy' — меньше попыток, 'speed' — кто первый угадал.
// Без значения (старый клиент) — 'accuracy', некорректное значение — null
export function parseRaceGoal(value) {
  if (value === undefined || value === null) return 'accuracy';
  return value === 'accuracy' || value === 'speed' ? value : null;
}

// Боты на пустых местах: 'off' или сложность. Без значения (старый клиент) ботов нет, некорректное значение — null
export function parseBots(value) {
  if (value === undefined || value === null) return 'off';
  return BOT_LEVELS.includes(value) ? value : null;
}

// Настройки, с которыми начнётся матч: 'random' — у каждого раунда своя длина слова
export function roomSettings(room) {
  return {
    wordLength: room.randomLength ? 'random' : room.wordLength,
    raceGoal: room.raceGoal || 'accuracy',
    cards: !!room.cards,
    ...(room.mode === 'race' && { bots: room.bots || 'off' }),
    ...room.next
  };
}

// Меняет настройки в лобби и между матчами. Возвращает текст ошибки, при ошибке всё остаётся как было
export function changeSettings(room, data) {
  if (room.state !== 'waiting' && !(room.state === 'finished' && room.matchOver)) return 'Игра уже идёт';
  const { wordLength, raceGoal, cards, bots } = data, next = {};
  if (cards !== undefined) {
    if (typeof cards !== 'boolean') return 'Некорректный запрос';
    next.cards = cards;
  }
  if (room.mode === 'race' && wordLength !== undefined) {
    next.wordLength = wordLength !== null && parseWordLength(wordLength);
    if (!next.wordLength) return 'Некорректная длина слова';
  }
  if (room.mode === 'race' && raceGoal !== undefined) {
    next.raceGoal = raceGoal !== null && parseRaceGoal(raceGoal);
    if (!next.raceGoal) return 'Некорректный режим соревнования';
  }
  if (room.mode === 'race' && bots !== undefined) {
    next.bots = parseBots(bots);
    if (!next.bots) return 'Некорректный запрос';
  }
  if (!Object.keys(next).length) return 'Некорректный запрос';
  room.next = { ...room.next, ...next };
  // После матча на экране его итоги: новые настройки ждут начала следующего
  if (room.state === 'waiting') {
    applySettings(room);
    seatBots(room);
  }
  return '';
}

function applySettings(room) {
  const { next } = room;
  if (!next) return;
  if (next.wordLength) {
    room.randomLength = next.wordLength === 'random';
    room.wordLength = room.randomLength ? null : next.wordLength;
  }
  if (next.raceGoal) room.raceGoal = next.raceGoal;
  if ('cards' in next) room.cards = next.cards;
  if (next.bots) room.bots = next.bots;
  delete room.next;
}

export const MAX_NAME_LENGTH = 20;

// Имя вводит игрок, а увидят его другие: оставляем буквы, цифры, пробел и простые знаки
export function cleanName(value) {
  if (typeof value !== 'string') return '';
  const name = value.slice(0, 200).normalize('NFC').replace(/[^\p{L}\p{N} ._!?-]/gu, '').replace(/ +/g, ' ').trim();
  return Array.from(name).slice(0, MAX_NAME_LENGTH).join('').trim();
}

// Два одинаковых имени в комнате не отличить — второму добавляем номер
export function uniqueName(room, value) {
  const name = cleanName(value);
  if (!name) return '';
  const taken = room.seats.map(s => (s.name || '').toLowerCase());
  let result = name;
  for (let n = 2; taken.includes(result.toLowerCase()) || result.toLowerCase() === 'вы'; n++) {
    result = Array.from(name).slice(0, MAX_NAME_LENGTH - 2).join('').trim() + ' ' + n;
  }
  return result;
}

// Разовые приколы, которые хост может устроить всей комнате
export const PRANKS = ['rex', 'roar', 'stomp', 'ufo', 'boom', 'disco', 'keys', 'enter', 'dark', 'tiny', 'flood', 'ice', 'ads', 'rain', 'fart'];
export const PRANK_PAUSE_MS = 2500;

export function isHost(room, seat) {
  return !!seat && seat.id === (room.mode === 'race' ? room.hostId : 'host');
}

/* ---------- Места в комнате ----------
   room.seats — игроки по порядку входа: { id, token, socket, ... }.
   turn: id 'host' и 'guest'. race: 'p1'…'p4', хост указан в room.hostId.
   left — игрок вышел посреди матча: место остаётся только ради таблицы итогов. */

export function seatById(room, id) {
  return room.seats.find(s => s.id === id && !s.left) || null;
}

export function seatBySocket(room, socketId) {
  if (!socketId) return null;
  return room.seats.find(s => s.socket === socketId && !s.left) || null;
}

export function activeSeats(room) {
  return room.seats.filter(s => !s.left);
}

export function emptyRaceProgress() {
  return {
    guesses: [],
    solvedAt: null,
    finishedAt: null,
    finished: false,
    timedOut: false, // не закончил до конца таймера
    ready: false
  };
}

// Занимает первое свободное место; null — комната заполнена
export function addRaceSeat(room, token, socketId, name) {
  for (let number = 1; number <= MAX_RACE_PLAYERS; number++) {
    const id = 'p' + number;
    if (room.seats.some(s => s.id === id)) continue;
    const seat = {
      id,
      number,
      name: uniqueName(room, name),
      token,
      socket: socketId,
      left: false,
      score: 0,
      ...emptyRaceProgress()
    };
    room.seats.push(seat);
    room.seats.sort((a, b) => a.number - b.number);
    return seat;
  }
  return null;
}

/* Боты: { bot: 'rex' | 'lop' | 'cat' } без токена и сокета. Сидят на всех пустых местах,
   пока в комнате есть хоть один человек. Пришёл человек — последний из них уступает место */

export const humanSeats = room => activeSeats(room).filter(s => !s.bot);

const freePersona = room => Object.keys(PERSONAS).find(bot => !room.seats.some(s => s.bot === bot && !s.left));

// Место освобождается или занимается прямо сейчас, поэтому звать только до начала матча
export function seatBots(room) {
  if (room.mode !== 'race') return;
  if ((room.bots || 'off') === 'off' || !humanSeats(room).length) {
    room.seats = room.seats.filter(s => !s.bot);
    return;
  }
  for (let bot = freePersona(room); bot; bot = freePersona(room)) {
    const seat = addRaceSeat(room, null, null, PERSONAS[bot].name);
    if (!seat) return;
    seat.bot = bot;
  }
}

// Человек садится на свободное место, а если их нет — вместо бота, со счётом, доской и картами этого места
export function sitDown(room, token, socketId, name) {
  if (room.state === 'waiting') {
    const seat = addRaceSeat(room, token, socketId, name);
    if (seat) return seat;
  }
  const seat = Object.keys(PERSONAS).reverse().map(bot => activeSeats(room).find(s => s.bot === bot)).find(Boolean);
  if (!seat) return null;
  Object.assign(seat, { bot: null, name: '', token, socket: socketId, ready: false });
  seat.name = uniqueName(room, name);
  delete seat.plan;
  return seat;
}

// Человек вышел посреди матча: его место и доску берёт бот. false — ботов в комнате нет
export function botTakesSeat(room, seat) {
  const bot = freePersona(room), inMatch = room.state === 'playing' || room.state === 'finished' && !room.matchOver;
  if ((room.bots || 'off') === 'off' || !inMatch || !bot || humanSeats(room).length < 2) return false;
  Object.assign(seat, { bot, name: '', token: null, socket: null, ready: false });
  seat.name = uniqueName(room, PERSONAS[bot].name);
  if (room.hostId === seat.id) room.hostId = humanSeats(room)[0].id;
  return true;
}

export function removeRaceSeat(room, id) {
  const seat = seatById(room, id);
  if (!seat) return;
  if (room.state === 'waiting') {
    room.seats = room.seats.filter(s => s !== seat);
  } else {
    seat.left = true;
    seat.token = null;
    seat.socket = null;
    seat.ready = false;
  }
  if (room.hostId === id) {
    const next = humanSeats(room)[0];
    room.hostId = next ? next.id : null;
  }
  if (room.state === 'waiting') seatBots(room);
}

/* ---------- Гонка ---------- */

// Угадавший выше того, кто не угадал. На точность — меньше попыток, при равенстве
// раньше по времени; на скорость — только время
export function decideRaceWinner(room) {
  const solved = activeSeats(room).filter(s => s.solvedAt !== null);
  if (!solved.length) return 'draw';
  const byTries = (a, b) => room.raceGoal === 'speed' ? 0 : a.guesses.length - b.guesses.length;
  solved.sort((a, b) => byTries(a, b) || a.solvedAt - b.solvedAt);
  return solved[0].id;
}

export function allRaceFinished(room) {
  return activeSeats(room).every(s => s.finished);
}

// На скорость раунд решён, как только слово угадал первый
export function isRaceDecided(room) {
  if (allRaceFinished(room)) return true;
  return room.raceGoal === 'speed' && activeSeats(room).some(s => s.solvedAt !== null);
}

// Попытка в гонке. by — кто подарил это слово, если оно не своё
export function addRaceGuess(room, seat, word, { now = Date.now(), by = null } = {}) {
  seat.guesses.push({ guess: word, result: evaluate(word, room.secret), ...(by && { by }) });
  const solved = word === room.secret;
  if (solved) seat.solvedAt = now;
  if (!solved && seat.guesses.length < room.maxTries) return rewardGuess(room, seat);
  seat.finishedAt = now;
  seat.finished = true;
}

// Боты готовы всегда. После матча состав ещё может поменяться: считаем тех, кто сядет играть
export function allRaceReady(room) {
  const people = humanSeats(room), bots = roomSettings(room).bots !== 'off' && (room.matchOver || activeSeats(room).some(s => s.bot));
  return people.length >= (bots ? 1 : 2) && people.every(s => s.ready);
}

export function startRaceRound(room, secret, { newMatch, now = Date.now() }) {
  if (newMatch) {
    applySettings(room);
    room.seats = activeSeats(room);
    seatBots(room);
    for (const seat of room.seats) seat.score = 0;
    room.round = 1;
    room.roundHistory = [];
    room.matchOver = false;
    room.matchWinners = [];
    room.feed = [];
  } else {
    room.round++;
  }
  for (const seat of room.seats) Object.assign(seat, emptyRaceProgress());
  if (newMatch) dealCards(room, room.seats);
  else nextRoundCards(room, activeSeats(room));
  room.secret = secret;
  room.wordLength = secret.length;
  room.state = 'playing';
  room.winner = null;
  room.roundStartedAt = now;
  room.raceFinishDeadline = null;
}

export function closeRaceRound(room) {
  room.raceFinishDeadline = null;
  room.state = 'finished';
  dropMasks(room);
  room.winner = decideRaceWinner(room);

  const winnerSeat = seatById(room, room.winner);
  if (winnerSeat) winnerSeat.score++;

  const results = {};
  for (const seat of activeSeats(room)) {
    results[seat.id] = {
      tries: seat.guesses.length,
      solved: seat.solvedAt !== null,
      timedOut: !!seat.timedOut,
      time: seat.finishedAt ?
        Math.max(0, Math.round((seat.finishedAt - room.roundStartedAt) / 100) / 10) : null
    };
  }
  room.roundHistory.push({
    round: room.round,
    winner: room.winner,
    results
  });

  if (room.round >= TOTAL_ROUNDS) {
    const seats = activeSeats(room);
    const best = Math.max(...seats.map(s => s.score));
    room.matchOver = true;
    room.matchWinners = seats.filter(s => s.score === best).map(s => s.id);
  } else {
    rewardRound(room, activeSeats(room), winnerSeat); // у победителя в начале следующего раунда вылетят две карты
  }
}

/* ---------- Снимки состояния для клиента ---------- */

export function buildTurnState(room, role, extras = {}) {
  const isSetter = room.setterRole === role;
  const roundOver = room.state === 'won' || room.state === 'lost';
  const myScore = role === 'host' ? room.score.host : room.score.guest;
  const opponentScore = role === 'host' ? room.score.guest : room.score.host;
  const payload = {
    roomId: room.id,
    mode: 'turn',
    state: room.state,
    setterRole: room.setterRole,
    round: room.round,
    wordLength: room.wordLength,
    maxTries: extras.maxTries || MAX_TRIES,
    guesses: room.guesses,
    funMode: !!room.funMode,
    cards: !!room.cards,
    my: viewCards(seatById(room, role)),
    feed: room.feed || [],
    opponentCards: countCards(room.seats.find(s => s.id !== role)),
    opponentName: (room.seats.find(s => s.id !== role) || {}).name || '',
    hasHost: !!(seatById(room, 'host') || {}).socket,
    hasGuest: !!(seatById(room, 'guest') || {}).socket,
    role,
    isSetter,
    myScore,
    opponentScore,
    opponentOnline: extras.opponentOnline !== false
  };
  if (isSetter || roundOver) payload.secret = room.secret;
  return payload;
}

// online(seat) сервер берёт из живых сокетов.
// Слова соперников не отправляем — только цвета клеток.
export function buildRaceState(room, id, { online = () => true } = {}) {
  const me = seatById(room, id);
  const payload = {
    roomId: room.id,
    mode: 'race',
    state: room.state,
    wordLength: room.wordLength,
    randomLength: !!room.randomLength,
    funMode: !!room.funMode,
    cards: !!room.cards,
    my: viewCards(me),
    feed: room.feed || [],
    raceGoal: room.raceGoal || 'accuracy',
    settings: roomSettings(room),
    maxTries: room.maxTries,
    maxPlayers: MAX_RACE_PLAYERS,
    round: room.round,
    totalRounds: TOTAL_ROUNDS,
    role: id,
    hostId: room.hostId,
    guesses: me.guesses,
    finished: me.finished,
    players: room.seats.map(seat => ({
      id: seat.id,
      number: seat.number,
      name: seat.name || '',
      bot: seat.bot || null,
      left: seat.left,
      online: !seat.left && online(seat),
      score: seat.score,
      ready: seat.ready,
      tries: seat.guesses.length,
      cards: countCards(seat),
      finished: seat.finished,
      solved: seat.solvedAt !== null,
      results: seat.guesses.map(g => g.result)
    })),
    winner: room.state === 'finished' ? room.winner : null,
    matchOver: room.matchOver,
    matchWinners: room.matchWinners,
    roundHistory: room.roundHistory,
    finishDeadline: room.raceFinishDeadline || null
  };
  if (room.state === 'finished') payload.secret = room.secret;
  return payload;
}
