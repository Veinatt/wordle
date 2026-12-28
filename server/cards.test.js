import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, addRaceSeat, startRaceRound, closeRaceRound, buildRaceState, buildTurnState } from './game-rules.js';
import {
  BUFFS, DEBUFFS, HAND_MAX, CHARGE_MAX, HIT_PAUSE_MS, FEED_MAX,
  emptyCards, dealCards, launchCards, catchCard, rewardGuess, playCard
} from './cards.js';

const first = () => 0; // всегда первый вариант
const last = () => 0.999;

function race(players = 2, secret = 'банан') {
  const room = {
    id: 'RACE', mode: 'race', cards: true, seats: [], hostId: 'p1', state: 'waiting', maxTries: 6, round: 1,
    roundHistory: [], matchOver: false, matchWinners: [], winner: null
  };
  for (let i = 1; i <= players; i++) addRaceSeat(room, 't' + i, 's' + i);
  startRaceRound(room, secret, { newMatch: true });
  for (const seat of room.seats) seat.cards = emptyCards();
  return room;
}
function turn(secret = 'банан') {
  const room = {
    id: 'TURN', mode: 'turn', cards: true, state: 'playing', setterRole: 'host', secret, guesses: [], round: 1,
    seats: [{ id: 'host', socket: 'a' }, { id: 'guest', socket: 'b' }], score: { host: 0, guest: 0 }
  };
  for (const seat of room.seats) seat.cards = emptyCards();
  return room;
}
function hold(seat, ...kinds) {
  seat.cards.hand = kinds.map((kind, i) => ({ id: i + 1, kind }));
}
function guess(room, seat, word) {
  (room.mode === 'race' ? seat : room).guesses.push({ guess: word, result: evaluate(word, room.secret) });
}

test('a match starts with a pair of flying cards, not with a ready card', () => {
  const room = race(3);
  startRaceRound(room, 'банан', { newMatch: true });
  launchCards(room);
  for (const { cards } of room.seats) {
    assert.deepEqual([cards.hand.length, cards.charge], [0, 0]);
    assert.ok(BUFFS.includes(cards.drop.kinds[0]) && DEBUFFS.includes(cards.drop.kinds[1]));
  }
});

test('nothing happens in a room without cards', () => {
  const room = { ...race(2), cards: false };
  room.seats.forEach(s => delete s.cards);
  startRaceRound(room, 'банан', { newMatch: true });
  launchCards(room);
  assert.equal(room.seats[0].cards, undefined);
  assert.equal(buildRaceState(room, 'p1').my, null);
  assert.deepEqual(buildRaceState(room, 'p1').feed, []);
  assert.ok(catchCard(room, room.seats[0], 1, null).error);
});

test('only one of two cards can be caught', () => {
  const room = race(), [a] = room.seats;
  a.cards.charge = CHARGE_MAX;
  launchCards(room);
  const { id, kinds } = a.cards.drop;
  const foreign = DEBUFFS.find(kind => !kinds.includes(kind));
  for (const bad of [[id + 1, kinds[0]], [id, foreign], [id, undefined], [undefined, kinds[0]]]) {
    assert.ok(catchCard(room, a, ...bad).error);
  }
  assert.equal(catchCard(room, a, id, kinds[1]).result.card.kind, kinds[1]);
  assert.deepEqual(a.cards.hand.map(c => c.kind), [kinds[1]]);
  assert.ok(catchCard(room, a, id, kinds[0]).error);
  assert.equal(a.cards.hand.length, 1);
});

test('a miss returns one division of charge', () => {
  const room = race(), [a] = room.seats;
  a.cards.charge = CHARGE_MAX;
  launchCards(room);
  assert.deepEqual(catchCard(room, a, a.cards.drop.id, null).result, {});
  assert.deepEqual([a.cards.hand.length, a.cards.charge, a.cards.drop], [0, 1, null]);
});

test('cards wait for a free place and for the round to run', () => {
  const room = race(), [a, b] = room.seats;
  hold(a, 'flood', 'dark', 'letter');
  a.cards.charge = CHARGE_MAX + 1;
  launchCards(room);
  assert.equal(a.cards.drop, null);
  playCard(room, a, 1, 'p2');
  room.state = 'finished';
  launchCards(room);
  assert.equal(a.cards.drop, null);
  room.state = 'playing';
  launchCards(room);
  assert.ok(a.cards.drop);
  assert.equal(a.cards.charge, 1);
  const { id } = a.cards.drop;
  a.cards.charge = CHARGE_MAX;
  launchCards(room); // прошлые ещё летят
  assert.equal(a.cards.drop.id, id);
  assert.equal(b.cards.charge, 1); // попал дебаф
});

test('flying cards are never the ones already in the hand', () => {
  const room = race(), [a] = room.seats;
  for (let i = 0; i < 200; i++) {
    hold(a, 'flood', 'letter');
    Object.assign(a.cards, { drop: null, charge: CHARGE_MAX });
    launchCards(room);
    assert.ok(!a.cards.drop.kinds.includes('flood') && !a.cards.drop.kinds.includes('letter'));
  }
});

test('new letters charge: green 2, yellow 1, known ones nothing', () => {
  const room = race(), [a] = room.seats;
  const gain = word => {
    a.cards.charge = 0;
    guess(room, a, word);
    rewardGuess(room, a);
    return a.cards.charge;
  };
  assert.equal(gain('кегль'), 0);
  assert.equal(gain('набор'), 4); // а на месте, жёлтые н и б
  assert.equal(gain('набег'), 0); // всё это уже известно
  assert.equal(gain('батон'), 4); // новые места у б и н
  a.cards.letters[2] = 'н'; // открыла карта, а не игрок
  assert.equal(gain('ванна'), 0);
});

test('charge is limited, so a full hand does not hoard cards', () => {
  const room = race(2, 'секунда'), [a] = room.seats;
  hold(a, 'flood', 'dark', 'letter');
  guess(room, a, 'секунды');
  rewardGuess(room, a);
  assert.equal(a.cards.charge, CHARGE_MAX * 2);
  assert.equal(buildRaceState(room, 'p1').my.charge, CHARGE_MAX);
});

test('losers of a round get a full charge, the winner does not; hints are cleared', () => {
  const room = race(), [a, b] = room.seats;
  a.guesses = [{ guess: 'банан', result: evaluate('банан', 'банан') }];
  Object.assign(a, { solvedAt: 5, finishedAt: 5, finished: true });
  Object.assign(b, { finishedAt: 9, finished: true });
  b.cards.letters = { 0: 'б' };
  b.cards.shield = true;
  closeRaceRound(room);
  assert.deepEqual([a.cards.charge, b.cards.charge], [0, CHARGE_MAX]);
  startRaceRound(room, 'город', { newMatch: false });
  launchCards(room);
  assert.deepEqual(b.cards.letters, {});
  assert.equal(b.cards.shield, true);
  assert.ok(b.cards.drop);
  assert.equal(a.cards.drop, null);
});

test('debuff hits, then the target gets a breather', () => {
  const room = race(3), [a, b, c] = room.seats;
  hold(a, 'flood');
  hold(c, 'dark');
  const res = playCard(room, a, 1, 'p2', { now: 100000 });
  assert.deepEqual(res.event, { kind: 'flood', from: 'p1', to: 'p2', outcome: 'hit' });
  assert.equal(a.cards.hand.length, 0);
  assert.equal(b.cards.charge, 1);
  assert.ok(playCard(room, c, 1, 'p2', { now: 100000 + HIT_PAUSE_MS - 1 }).error);
  assert.equal(c.cards.hand.length, 1);
  assert.equal(playCard(room, c, 1, 'p2', { now: 100000 + HIT_PAUSE_MS }).event.outcome, 'hit');
});

test('boomerang works before the shield, each only once', () => {
  const room = race(), [a, b] = room.seats;
  hold(b, 'shield', 'bounce');
  playCard(room, b, 1);
  playCard(room, b, 2);
  hold(a, 'flood', 'dark', 'ads');
  assert.equal(playCard(room, a, 1, 'p2').event.outcome, 'returned');
  assert.deepEqual([a.cards.charge, b.cards.charge], [1, 0]); // досталось бросившему
  assert.equal(playCard(room, a, 2, 'p2').event.outcome, 'blocked');
  assert.deepEqual([a.cards.charge, b.cards.charge], [1, 0]);
  assert.equal(playCard(room, a, 3, 'p2').event.outcome, 'hit');
});

test('bad targets and foreign cards are rejected', () => {
  const room = race(3), [a, b, c] = room.seats;
  hold(a, 'flood');
  for (const id of ['p1', 'p9', undefined, null, {}]) assert.ok(playCard(room, a, 1, id).error);
  assert.ok(playCard(room, a, 77, 'p2').error);
  b.finished = true;
  assert.ok(playCard(room, a, 1, 'p2').error);
  c.left = true;
  assert.ok(playCard(room, a, 1, 'p3').error);
  assert.equal(a.cards.hand.length, 1);
  room.state = 'finished';
  assert.ok(playCard(room, a, 1, 'p2').error);
});

test('a finished player can still throw but cannot help himself', () => {
  const room = race(), [a] = room.seats;
  a.finished = true;
  hold(a, 'flood', 'letter');
  assert.ok(playCard(room, a, 2).error);
  assert.equal(playCard(room, a, 1, 'p2').event.outcome, 'hit');
});

test('letter opens only unknown places', () => {
  const room = race(), [a] = room.seats;
  guess(room, a, 'батон'); // б, а, н на местах
  hold(a, 'letter', 'letter', 'letter');
  assert.deepEqual(playCard(room, a, 1, null, { random: first }).result, { kind: 'letter', place: 2, letter: 'н' });
  assert.deepEqual(playCard(room, a, 2, null, { random: first }).result, { kind: 'letter', place: 3, letter: 'а' });
  assert.ok(playCard(room, a, 3).error);
  assert.equal(a.cards.hand.length, 1);
});

test('xray names a missing letter, broom removes only wrong ones', () => {
  const room = race(), [a] = room.seats;
  guess(room, a, 'батон');
  hold(a, 'xray', 'broom');
  assert.ok(playCard(room, a, 1).error); // б, а, н уже найдены
  const { letters } = playCard(room, a, 2, null, { random: last }).result;
  assert.equal(letters.length, 4);
  assert.ok(letters.every(ch => !'банантон'.includes(ch)));
  assert.deepEqual(a.cards.gone, letters);
});

test('sieve leaves only the letters of the word and does not leak their order', () => {
  const room = race(), [a] = room.seats;
  hold(a, 'only', 'only', 'xray', 'broom');
  assert.deepEqual(playCard(room, a, 1).result, { kind: 'only', letters: ['а', 'б', 'н'] });
  assert.deepEqual(a.cards.has, ['а', 'б', 'н']);
  assert.equal(a.cards.gone.length, 32 - 3);
  assert.ok(!a.cards.gone.some(ch => 'бан'.includes(ch)));
  for (const id of [2, 3, 4]) assert.ok(playCard(room, a, id).error); // больше узнавать нечего
  assert.equal(a.cards.hand.length, 3);
});

test('sieve comes rarer than other cards', () => {
  const room = race(), [a] = room.seats, count = {};
  for (let i = 0; i < 6000; i++) {
    Object.assign(a.cards, { drop: null, charge: CHARGE_MAX });
    launchCards(room);
    const [kind] = a.cards.drop.kinds;
    count[kind] = (count[kind] || 0) + 1;
  }
  assert.deepEqual(Object.keys(count).sort(), [...BUFFS].sort());
  for (const kind of BUFFS) if (kind !== 'only') assert.ok(count.only < count[kind] * 0.75, `${kind}: ${count[kind]}, only: ${count.only}`);
});

test('steal takes a card and keeps ids unique', () => {
  const room = race(), [a, b] = room.seats;
  room.lastCardId = 10;
  hold(a, 'steal', 'dark');
  assert.ok(playCard(room, a, 1, 'p2').error);
  hold(b, 'flood');
  const res = playCard(room, a, 1, 'p2');
  assert.equal(res.result.loot, 'flood');
  assert.equal(res.event.loot, undefined); // что украли, видит только вор
  assert.equal(b.cards.hand.length, 0);
  assert.deepEqual(a.cards.hand.map(c => c.kind), ['dark', 'flood']);
  assert.equal(new Set(a.cards.hand.map(c => c.id)).size, 2);
});

test('turn mode: setter catches debuffs, guesser catches buffs', () => {
  const room = turn(), [host, guest] = room.seats;
  for (let i = 0; i < 100; i++) {
    dealCards(room, room.seats);
    launchCards(room);
    const [d1, d2] = host.cards.drop.kinds, [b1, b2] = guest.cards.drop.kinds;
    assert.ok(DEBUFFS.includes(d1) && DEBUFFS.includes(d2) && d1 !== d2);
    assert.ok(BUFFS.includes(b1) && BUFFS.includes(b2) && b1 !== b2);
    assert.ok(b1 !== 'steal' && b2 !== 'steal');
  }
  hold(guest, 'flood');
  assert.ok(playCard(room, guest, 1, 'host').error); // загадавший не печатает
  assert.equal(buildTurnState(room, 'host').opponentCards, 1);
});

test('turn mode: the less the guesser learns, the more the setter gets', () => {
  const room = turn(), [host, guest] = room.seats;
  const add = word => {
    host.cards.charge = guest.cards.charge = 0;
    guess(room, null, word);
    rewardGuess(room, guest, host);
    return [guest.cards.charge, host.cards.charge];
  };
  assert.deepEqual(add('кегль'), [0, 3]);
  assert.deepEqual(add('белка'), [3, 0]); // б на месте, жёлтая а
  assert.deepEqual(add('бювет'), [0, 3]);
  assert.deepEqual(add('бинты'), [2, 1]);
});

test('card ids never repeat inside a room', () => {
  const room = turn(), [host] = room.seats, ids = [];
  for (let i = 0; i < 3; i++) {
    dealCards(room, room.seats);
    launchCards(room);
    ids.push(host.cards.drop.id);
  }
  assert.equal(new Set(ids).size, 3);
});

test('feed tells who threw what, but keeps shields secret', () => {
  const room = race(3), [a, b] = room.seats;
  hold(a, 'flood', 'steal', 'letter');
  hold(b, 'shield', 'bounce', 'dark');
  playCard(room, b, 1);
  playCard(room, a, 1, 'p2');
  playCard(room, a, 2, 'p2', { random: last });
  playCard(room, a, 3, null);
  const { feed } = buildRaceState(room, 'p3');
  assert.deepEqual(feed.map(e => [e.kind, e.from, e.to, e.outcome, e.round]), [
    ['flood', 'p1', 'p2', 'blocked', 1],
    ['steal', 'p1', 'p2', 'stolen', 1],
    ['letter', 'p1', null, 'help', 1]
  ]);
  assert.deepEqual(feed.map(e => e.n), [1, 2, 3]);
  for (const secret of ['shield', 'bounce', 'dark', 'loot']) assert.ok(!JSON.stringify(feed).includes(secret));
});

test('feed is limited and starts anew with a match', () => {
  const room = race(), [a] = room.seats;
  for (let i = 0; i < FEED_MAX + 5; i++) {
    hold(a, 'flood');
    playCard(room, a, 1, 'p2', { now: (i + 1) * HIT_PAUSE_MS });
  }
  assert.equal(room.feed.length, FEED_MAX);
  assert.equal(room.feed.at(-1).n, FEED_MAX + 5);
  startRaceRound(room, 'город', { newMatch: false });
  assert.equal(room.feed.length, FEED_MAX);
  startRaceRound(room, 'город', { newMatch: true });
  assert.deepEqual(room.feed, []);
});

test('state shows own hand and only the number of rival cards', () => {
  const room = race(), [a, b] = room.seats;
  hold(a, 'flood');
  hold(b, 'shield', 'dark');
  playCard(room, b, 1);
  b.cards.charge = CHARGE_MAX;
  launchCards(room);
  const s = buildRaceState(room, 'p1');
  assert.equal(s.cards, true);
  assert.deepEqual(s.my.hand, [{ id: 1, kind: 'flood' }]);
  assert.equal(s.my.drop, null);
  assert.equal(s.players[1].cards, 1);
  assert.equal(HAND_MAX, 3);
  for (const secret of ['dark', 'shield', 'drop', 'charge']) assert.ok(!JSON.stringify(s.players).includes(secret));
});
