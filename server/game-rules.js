import {
  createRequire
} from 'module';

const require = createRequire(import.meta.url);
const shared = require('../evaluate.js');

export const normalize = shared.normalize;
export const evaluate = shared.evaluate;

export const MAX_TRIES = 6;
export const TOTAL_ROUNDS = 5;

export function validateWord(word) {
  const n = normalize(word);
  if (n.length < 4 || n.length > 7) return null;
  if (!/^[а-я]+$/.test(n)) return null;
  return n;
}

export function decideRaceWinner(room) {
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

export function playerRole(room, socketId) {
  if (room.hostSocket === socketId) return 'host';
  if (room.guestSocket === socketId) return 'guest';
  return null;
}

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
    hasHost: !!room.hostSocket,
    hasGuest: !!room.guestSocket,
    role,
    isSetter,
    myScore,
    opponentScore,
    opponentOnline: extras.opponentOnline !== false,
    opponentTyping: extras.opponentTyping || 0
  };
  if (isSetter || roundOver) payload.secret = room.secret;
  return payload;
}

export function buildRaceState(room, role, extras = {}) {
  const me = room.players[role];
  const opponentRole = role === 'host' ? 'guest' : 'host';
  const opponent = room.players[opponentRole];
  const payload = {
    roomId: room.id,
    mode: 'race',
    state: room.state,
    wordLength: room.wordLength,
    maxTries: room.maxTries,
    round: room.round,
    totalRounds: extras.totalRounds || TOTAL_ROUNDS,
    hasHost: !!room.hostSocket,
    hasGuest: !!room.guestSocket,
    winner: room.state === 'finished' ? room.winner : null,
    matchOver: !!room.matchOver,
    matchWinner: room.matchWinner || null,
    role,
    guesses: me.guesses,
    finished: me.finished,
    opponentTries: opponent.guesses.length,
    opponentFinished: opponent.finished,
    opponentSolved: opponent.solvedAt !== null,
    opponentResults: opponent.guesses.map(g => g.result),
    myScore: room.score[role],
    opponentScore: room.score[opponentRole],
    roundHistory: room.roundHistory,
    myReady: !!(room.readyForNext && room.readyForNext[role]),
    opponentReady: !!(room.readyForNext && room.readyForNext[opponentRole]),
    opponentOnline: extras.opponentOnline !== false,
    opponentTyping: extras.opponentTyping || 0,
    finishDeadline: room.raceFinishDeadline || null
  };
  if (room.state === 'finished') payload.secret = room.secret;
  return payload;
}
