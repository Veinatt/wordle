import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluate,
  normalize,
  validateWord,
  decideRaceWinner,
  buildTurnState,
  buildRaceState
} from './game-rules.js';

test('normalize folds ё and case', () => {
  assert.equal(normalize(' Ёлка '), 'елка');
});

test('evaluate marks greens then yellows with letter counts', () => {
  assert.deepEqual(evaluate('банан', 'банан'), ['correct', 'correct', 'correct', 'correct', 'correct']);
  assert.deepEqual(evaluate('батон', 'банан'), ['correct', 'correct', 'absent', 'absent', 'correct']);
  assert.deepEqual(evaluate('аалва', 'аванс'), ['correct', 'present', 'absent', 'present', 'absent']);
});

test('validateWord accepts 4-7 russian letters', () => {
  assert.equal(validateWord('слово'), 'слово');
  assert.equal(validateWord('ёжик'), 'ежик');
  assert.equal(validateWord('abc'), null);
  assert.equal(validateWord('кот'), null);
});

test('decideRaceWinner prefers solve, then fewer tries, then time', () => {
  const room = {
    players: {
      host: { guesses: [{}, {}], solvedAt: 20 },
      guest: { guesses: [{}, {}, {}], solvedAt: 10 }
    }
  };
  assert.equal(decideRaceWinner(room), 'host');

  room.players.guest.guesses = [{}, {}];
  room.players.host.solvedAt = 30;
  room.players.guest.solvedAt = 10;
  assert.equal(decideRaceWinner(room), 'guest');

  room.players.host.solvedAt = null;
  room.players.guest.solvedAt = null;
  assert.equal(decideRaceWinner(room), 'draw');
});

test('turn state hides secret from guesser until round ends', () => {
  const room = {
    id: 'ABCD',
    state: 'playing',
    setterRole: 'host',
    round: 1,
    wordLength: 5,
    guesses: [],
    secret: 'слово',
    hostSocket: 'h',
    guestSocket: 'g',
    score: { host: 0, guest: 0 }
  };
  const setter = buildTurnState(room, 'host');
  const guesser = buildTurnState(room, 'guest');
  assert.equal(setter.secret, 'слово');
  assert.equal('secret' in guesser, false);

  room.state = 'won';
  assert.equal(buildTurnState(room, 'guest').secret, 'слово');
});

test('race rejoin payload hides secret until finished', () => {
  const room = {
    id: 'RACE',
    state: 'playing',
    wordLength: 5,
    maxTries: 6,
    round: 1,
    hostSocket: 'h',
    guestSocket: 'g',
    secret: 'слово',
    winner: null,
    matchOver: false,
    matchWinner: null,
    score: { host: 0, guest: 0 },
    roundHistory: [],
    readyForNext: { host: false, guest: false },
    raceFinishDeadline: null,
    players: {
      host: { guesses: [{ guess: 'слово', result: ['correct'] }], finished: false, solvedAt: null },
      guest: { guesses: [{ guess: 'банан', result: ['absent', 'present', 'absent', 'absent', 'absent'] }], finished: false, solvedAt: null }
    }
  };

  const playingGuest = buildRaceState(room, 'guest');
  assert.equal('secret' in playingGuest, false);
  assert.deepEqual(playingGuest.opponentResults, [['correct']]);
  assert.equal(playingGuest.opponentResults[0].guess, undefined);

  room.state = 'waiting';
  assert.equal('secret' in buildRaceState(room, 'guest'), false);

  room.state = 'finished';
  room.winner = 'host';
  assert.equal(buildRaceState(room, 'guest').secret, 'слово');
});
