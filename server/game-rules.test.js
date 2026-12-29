import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluate,
  normalize,
  validateWord,
  parseWordLength,
  parseRaceGoal,
  isRaceDecided,
  addRaceSeat,
  cleanName,
  uniqueName,
  isHost,
  roomSettings,
  changeSettings,
  removeRaceSeat,
  activeSeats,
  allRaceFinished,
  allRaceReady,
  startRaceRound,
  closeRaceRound,
  decideRaceWinner,
  buildTurnState,
  buildRaceState,
  TOTAL_ROUNDS
} from './game-rules.js';

function raceRoom(players) {
  const room = {
    id: 'RACE',
    mode: 'race',
    seats: [],
    hostId: 'p1',
    state: 'waiting',
    wordLength: 5,
    maxTries: 6,
    round: 1,
    roundHistory: [],
    matchOver: false,
    matchWinners: [],
    winner: null
  };
  for (let i = 1; i <= players; i++) addRaceSeat(room, 't' + i, 's' + i);
  return room;
}

function finish(seat, tries, solvedAt) {
  seat.guesses = Array.from({ length: tries }, () => ({ guess: 'банан', result: ['absent'] }));
  seat.solvedAt = solvedAt;
  seat.finishedAt = solvedAt || 5000;
  seat.finished = true;
}

test('normalize takes anything a client may send', () => {
  assert.equal(normalize(' Ёлка '), 'елка');
  for (const junk of [null, undefined, 5, {}, [], { toString: 1 }]) assert.equal(normalize(junk), '');
});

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

test('parseWordLength accepts 4-7 and defaults to 5', () => {
  assert.equal(parseWordLength(undefined), 5);
  assert.equal(parseWordLength(4), 4);
  assert.equal(parseWordLength(7), 7);
  assert.equal(parseWordLength('random'), 'random');
  for (const bad of [3, 8, 5.5, '5', {}, NaN]) assert.equal(parseWordLength(bad), null);
});

test('race room holds four players and reuses freed lobby seats', () => {
  const room = raceRoom(4);
  assert.deepEqual(room.seats.map(s => s.id), ['p1', 'p2', 'p3', 'p4']);
  assert.equal(addRaceSeat(room, 't5', 's5'), null);

  removeRaceSeat(room, 'p2');
  assert.equal(addRaceSeat(room, 't5', 's5').id, 'p2');
  assert.deepEqual(room.seats.map(s => s.id), ['p1', 'p2', 'p3', 'p4']);
});

test('host role moves to the next player', () => {
  const room = raceRoom(3);
  removeRaceSeat(room, 'p1');
  assert.equal(room.hostId, 'p2');
});

test('decideRaceWinner prefers solve, then fewer tries, then time', () => {
  const room = raceRoom(4);
  const [a, b, c, d] = room.seats;
  finish(a, 6, null);
  finish(b, 3, 10);
  finish(c, 2, 30);
  finish(d, 2, 20);
  assert.equal(decideRaceWinner(room), 'p4');

  d.solvedAt = 40;
  assert.equal(decideRaceWinner(room), 'p3');

  for (const seat of room.seats) seat.solvedAt = null;
  assert.equal(decideRaceWinner(room), 'draw');
});

test('parseRaceGoal defaults to accuracy and rejects unknown goals', () => {
  assert.equal(parseRaceGoal(undefined), 'accuracy');
  assert.equal(parseRaceGoal('accuracy'), 'accuracy');
  assert.equal(parseRaceGoal('speed'), 'speed');
  for (const bad of ['fast', 1, {}, '']) assert.equal(parseRaceGoal(bad), null);
});

test('speed round goes to the first solver and ends at once', () => {
  const room = raceRoom(3);
  room.raceGoal = 'speed';
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  const [a, b] = room.seats;
  finish(a, 6, null);
  assert.equal(isRaceDecided(room), false);
  finish(b, 5, 20);
  assert.equal(isRaceDecided(room), true);
  finish(a, 1, 30);
  assert.equal(decideRaceWinner(room), 'p2');
  closeRaceRound(room);
  assert.deepEqual(room.roundHistory[0].results.p3, { tries: 0, solved: false, timedOut: false, time: null });
  assert.equal(buildRaceState(room, 'p3').raceGoal, 'speed');
});

test('accuracy round waits for everyone', () => {
  const room = raceRoom(2);
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  finish(room.seats[0], 5, 20);
  assert.equal(isRaceDecided(room), false);
  finish(room.seats[1], 2, 40);
  assert.equal(isRaceDecided(room), true);
  assert.equal(decideRaceWinner(room), 'p2');
});

test('player who leaves mid-match does not block or win the round', () => {
  const room = raceRoom(3);
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  const [a, b, c] = room.seats;
  finish(a, 1, 10);
  finish(b, 4, 20);
  assert.equal(allRaceFinished(room), false);
  removeRaceSeat(room, 'p3');
  assert.equal(allRaceFinished(room), true);
  removeRaceSeat(room, 'p1');
  closeRaceRound(room);
  assert.equal(room.winner, 'p2');
  assert.equal(b.score, 1);
  assert.equal(c.left, true);
  assert.deepEqual(Object.keys(room.roundHistory[0].results), ['p2']);
});

test('round takes its word length from the secret', () => {
  const room = raceRoom(2);
  startRaceRound(room, 'сова', { newMatch: true, now: 0 });
  assert.equal(room.wordLength, 4);
  startRaceRound(room, 'корабль', { newMatch: false, now: 0 });
  assert.equal(room.wordLength, 7);
});

test('next round needs everyone ready', () => {
  const room = raceRoom(3);
  room.seats[0].ready = true;
  room.seats[1].ready = true;
  assert.equal(allRaceReady(room), false);
  room.seats[2].ready = true;
  assert.equal(allRaceReady(room), true);
});

test('match ends after all rounds, ties share the win, rematch resets', () => {
  const room = raceRoom(3);
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  const winners = [0, 0, 1, 1, null];
  winners.forEach((winner, i) => {
    if (i) startRaceRound(room, 'слово', { newMatch: false, now: 0 });
    room.seats.forEach((seat, n) => finish(seat, 6, n === winner ? 100 : null));
    closeRaceRound(room);
  });
  assert.equal(room.round, TOTAL_ROUNDS);
  assert.equal(room.matchOver, true);
  assert.deepEqual(room.matchWinners, ['p1', 'p2']);

  removeRaceSeat(room, 'p2');
  startRaceRound(room, 'банан', { newMatch: true, now: 0 });
  assert.deepEqual(room.seats.map(s => [s.id, s.score]), [['p1', 0], ['p3', 0]]);
  assert.equal(room.round, 1);
  assert.equal(room.matchOver, false);
  assert.deepEqual(room.roundHistory, []);
  assert.equal(activeSeats(room).every(s => !s.finished && !s.guesses.length), true);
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
    seats: [{ id: 'host', socket: 'h' }, { id: 'guest', socket: 'g' }],
    score: { host: 0, guest: 0 }
  };
  const setter = buildTurnState(room, 'host');
  const guesser = buildTurnState(room, 'guest');
  assert.equal(setter.secret, 'слово');
  assert.equal('secret' in guesser, false);

  room.state = 'won';
  assert.equal(buildTurnState(room, 'guest').secret, 'слово');
});

test('race payload hides secret and opponents words until finished', () => {
  const room = raceRoom(4);
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  room.seats[0].guesses = [{ guess: 'слово', result: ['correct'] }];

  const view = buildRaceState(room, 'p2');
  assert.equal('secret' in view, false);
  assert.equal(JSON.stringify(view).includes('слово'), false);
  assert.equal(JSON.stringify(view).includes('token'), false);
  assert.deepEqual(view.players[0].results, [['correct']]);
  assert.equal(view.players.length, 4);

  closeRaceRound(room);
  assert.equal(buildRaceState(room, 'p2').secret, 'слово');
});

test('player names are cleaned, limited and unique in a room', () => {
  assert.equal(cleanName('  Гусь   3000! '), 'Гусь 3000!');
  assert.equal(cleanName('<img src=x onerror="alert(1)">'), 'img srcx onerroraler');
  assert.equal(cleanName('🙂'), '');
  assert.equal(cleanName(null), '');
  assert.equal(cleanName({ name: 'x' }), '');
  assert.equal(cleanName('я'.repeat(500)).length, 20);

  const room = { seats: [{ name: 'Гусь' }, { name: 'гусь 2' }] };
  assert.equal(uniqueName(room, 'ГУСЬ'), 'ГУСЬ 3');
  assert.equal(uniqueName(room, 'Батон'), 'Батон');
  assert.equal(uniqueName(room, 'Вы'), 'Вы 2');
  assert.equal(uniqueName(room, undefined), '');
});

test('race payload has names and tells who ran out of time', () => {
  const room = raceRoom(1);
  addRaceSeat(room, 't2', 's2', 'Турбобатон');
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  Object.assign(room.seats[0], { finished: true, solvedAt: 5000, finishedAt: 5000 });
  Object.assign(room.seats[1], { finished: true, timedOut: true, finishedAt: 65000 });
  closeRaceRound(room);

  const view = buildRaceState(room, 'p1');
  assert.deepEqual(view.players.map(p => p.name), ['', 'Турбобатон']);
  assert.equal(view.roundHistory[0].results.p1.timedOut, false);
  assert.equal(view.roundHistory[0].results.p2.timedOut, true);

  startRaceRound(room, 'весна', { newMatch: false, now: 0 });
  assert.equal(room.seats[1].timedOut, false);
  assert.equal(room.seats[1].name, 'Турбобатон');
});

test('fun mode is off by default and belongs to the current host', () => {
  const room = raceRoom(3);
  assert.equal(buildRaceState(room, 'p2').funMode, false);
  room.funMode = true;
  assert.equal(buildRaceState(room, 'p2').funMode, true);
  room.funMode = false;

  assert.equal(isHost(room, room.seats[0]), true);
  assert.equal(isHost(room, room.seats[1]), false);
  removeRaceSeat(room, 'p1');
  assert.equal(isHost(room, room.seats[0]), true);
  assert.equal(isHost(room, null), false);

  const turn = { mode: 'turn', seats: [{ id: 'host' }, { id: 'guest' }] };
  assert.equal(isHost(turn, turn.seats[0]), true);
  assert.equal(isHost(turn, turn.seats[1]), false);
});

test('waiting room takes new settings one by one', () => {
  const room = { ...raceRoom(2), raceGoal: 'accuracy', cards: true };
  assert.deepEqual(roomSettings(room), { wordLength: 5, raceGoal: 'accuracy', cards: true, bots: 'off' });

  assert.equal(changeSettings(room, { wordLength: 7 }), '');
  assert.equal(changeSettings(room, { raceGoal: 'speed' }), '');
  assert.equal(changeSettings(room, { cards: false }), '');
  assert.deepEqual(roomSettings(room), { wordLength: 7, raceGoal: 'speed', cards: false, bots: 'off' });

  // Поля, по которым комнату рисует ещё не обновлённая страница
  const view = buildRaceState(room, 'p2');
  assert.deepEqual([view.wordLength, view.randomLength, view.raceGoal, view.cards], [7, false, 'speed', false]);
  assert.deepEqual(view.settings, roomSettings(room));

  changeSettings(room, { wordLength: 'random' });
  assert.deepEqual([room.wordLength, room.randomLength], [null, true]);
  changeSettings(room, { wordLength: 4 });
  assert.deepEqual([room.wordLength, room.randomLength], [4, false]);
});

test('bad settings change nothing', () => {
  const room = { ...raceRoom(2), raceGoal: 'accuracy', cards: true };
  for (const bad of [
    { wordLength: 3 }, { wordLength: 8 }, { wordLength: '5' }, { wordLength: null },
    { raceGoal: 'luck' }, { raceGoal: null }, { cards: 'yes' }, { cards: null },
    { cards: false, wordLength: 99 }, { raceGoal: 'speed', cards: 1 }, {}
  ]) {
    assert.notEqual(changeSettings(room, bad), '', JSON.stringify(bad));
    assert.deepEqual(roomSettings(room), { wordLength: 5, raceGoal: 'accuracy', cards: true, bots: 'off' }, JSON.stringify(bad));
  }
});

test('turn room has only the cards setting', () => {
  const room = { mode: 'turn', state: 'waiting', wordLength: null, cards: true, seats: [{ id: 'host' }] };
  assert.equal(changeSettings(room, { cards: false }), '');
  assert.equal(room.cards, false);
  assert.notEqual(changeSettings(room, { wordLength: 6 }), '');
  assert.notEqual(changeSettings(room, { raceGoal: 'speed' }), '');
  assert.equal(room.wordLength, null);
  room.state = 'setting';
  assert.notEqual(changeSettings(room, { cards: true }), '');
  assert.equal(room.cards, false);
});

test('settings are locked during a match and wait for the next one after it', () => {
  const room = { ...raceRoom(2), raceGoal: 'accuracy', cards: false };
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  assert.notEqual(changeSettings(room, { wordLength: 6 }), '');
  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    if (round > 1) startRaceRound(room, 'слово', { newMatch: false, now: 0 });
    room.seats.forEach(seat => finish(seat, 3, 100));
    closeRaceRound(room);
    if (round < TOTAL_ROUNDS) assert.notEqual(changeSettings(room, { raceGoal: 'speed' }), '');
  }

  assert.equal(changeSettings(room, { wordLength: 'random', cards: true }), '');
  assert.equal(changeSettings(room, { raceGoal: 'speed' }), '');
  // Итоги показывают сыгранный матч, выбор виден отдельно
  const view = buildRaceState(room, 'p2');
  assert.deepEqual([view.wordLength, view.randomLength, view.raceGoal, view.cards], [5, false, 'accuracy', false]);
  assert.deepEqual(view.settings, { wordLength: 'random', raceGoal: 'speed', cards: true, bots: 'off' });

  startRaceRound(room, 'корабль', { newMatch: true, now: 0 });
  assert.deepEqual([room.wordLength, room.randomLength, room.raceGoal, room.cards], [7, true, 'speed', true]);
  assert.ok(room.seats.every(seat => seat.cards));
  assert.deepEqual(roomSettings(room), { wordLength: 'random', raceGoal: 'speed', cards: true, bots: 'off' });
  assert.equal('next' in room, false);
});

test('rematch without cards takes the old ones away', () => {
  const room = { ...raceRoom(2), cards: true };
  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  assert.ok(buildRaceState(room, 'p1').my);
  room.round = TOTAL_ROUNDS;
  closeRaceRound(room);
  changeSettings(room, { cards: false });
  assert.ok(buildRaceState(room, 'p1').my);

  startRaceRound(room, 'слово', { newMatch: true, now: 0 });
  const view = buildRaceState(room, 'p1');
  assert.equal(view.my, null);
  assert.deepEqual(view.players.map(p => p.cards), [0, 0]);
});
