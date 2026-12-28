import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, addRaceSeat, startRaceRound, closeRaceRound, buildRaceState, buildTurnState } from './game-rules.js';
import {
  BUFFS, DEBUFFS, BUFF_TIERS, DEBUFF_TIERS, HAND_MAX, CHARGE_MAX, HIT_PAUSE_MS, FEED_MAX, BROOM_LETTERS,
  emptyCards, dealCards, launchCards, catchCard, rewardGuess, playCard, dropMasks, nextRoundCards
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

test('a miss returns half a division of charge', () => {
  const room = race(), [a] = room.seats;
  a.cards.charge = CHARGE_MAX;
  launchCards(room);
  assert.deepEqual(catchCard(room, a, a.cards.drop.id, null).result, {});
  assert.deepEqual([a.cards.hand.length, a.cards.charge, a.cards.drop], [0, .5, null]);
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
  assert.equal(a.cards.charge, 1); // лишнее деление осталось на следующий вылет
  const { id } = a.cards.drop;
  a.cards.charge = CHARGE_MAX;
  launchCards(room); // прошлые ещё летят
  assert.equal(a.cards.drop.id, id);
  assert.equal(b.cards.charge, .5); // попал дебаф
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

test('new letters charge: green 1, yellow a half, known ones nothing', () => {
  const room = race(), [a] = room.seats;
  const gain = word => {
    a.cards.charge = 0;
    guess(room, a, word);
    rewardGuess(room, a);
    return a.cards.charge;
  };
  assert.equal(gain('кегль'), 0);
  assert.equal(gain('набор'), 2); // а на месте, жёлтые н и б
  assert.equal(gain('набег'), 0); // всё это уже известно
  assert.equal(gain('батон'), 2); // новые места у б и н
  a.cards.letters[2] = 'н'; // открыла карта, а не игрок
  assert.equal(gain('ванна'), 0);
});

test('charge is limited, so a full hand does not hoard cards', () => {
  const room = race(2, 'секунда'), [a] = room.seats;
  hold(a, 'flood', 'dark', 'letter');
  a.cards.charge = 1;
  guess(room, a, 'секунды'); // шесть зелёных
  rewardGuess(room, a);
  assert.equal(a.cards.charge, CHARGE_MAX * 2);
  assert.equal(buildRaceState(room, 'p1').my.charge, CHARGE_MAX);
});

test('the winner of a round gets a full charge, the losers one division; hints are cleared', () => {
  const room = race(), [a, b] = room.seats;
  a.guesses = [{ guess: 'банан', result: evaluate('банан', 'банан') }];
  Object.assign(a, { solvedAt: 5, finishedAt: 5, finished: true });
  Object.assign(b, { finishedAt: 9, finished: true });
  b.cards.letters = { 0: 'б' };
  b.cards.shield = true;
  closeRaceRound(room);
  assert.deepEqual([a.cards.charge, b.cards.charge], [CHARGE_MAX, 1]);
  startRaceRound(room, 'город', { newMatch: false });
  launchCards(room);
  assert.deepEqual(b.cards.letters, {});
  assert.equal(b.cards.shield, true);
  assert.ok(a.cards.drop);
  assert.equal(b.cards.drop, null);
});

test('nobody solved it: everyone gets one division', () => {
  const room = race(), [a, b] = room.seats;
  for (const seat of room.seats) Object.assign(seat, { finishedAt: 9, finished: true });
  closeRaceRound(room);
  assert.deepEqual([a.cards.charge, b.cards.charge], [0, 0]);
});

test('debuff hits, then the target gets a breather', () => {
  const room = race(3), [a, b, c] = room.seats;
  hold(a, 'flood');
  hold(c, 'dark');
  const res = playCard(room, a, 1, 'p2', { now: 100000 });
  assert.deepEqual(res.event, { kind: 'flood', from: 'p1', to: 'p2', outcome: 'hit', victim: 'p2' });
  assert.equal(a.cards.hand.length, 0);
  assert.equal(b.cards.charge, .5);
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
  assert.deepEqual([a.cards.charge, b.cards.charge], [.5, 0]); // досталось бросившему
  assert.equal(playCard(room, a, 2, 'p2').event.outcome, 'blocked');
  assert.deepEqual([a.cards.charge, b.cards.charge], [.5, 0]);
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
  assert.equal(letters.length, BROOM_LETTERS);
  assert.ok(letters.every(ch => !'банантон'.includes(ch)));
  assert.deepEqual(a.cards.gone, letters);
});

test('sieve leaves the letters of the word among a few wrong ones and tells nobody which are which', () => {
  const room = race(), [a] = room.seats;
  hold(a, 'only', 'only');
  assert.ok(playCard(room, a, 1).error); // до первого слова рано
  guess(room, a, 'кегль');
  const { letters } = playCard(room, a, 1).result;
  assert.equal(letters.length, 9); // три буквы слова и шесть лишних: про повторы число не проболтается
  assert.deepEqual(letters, [...letters].sort());
  assert.ok([...'бан'].every(ch => letters.includes(ch)) && ![...'кегль'].some(ch => letters.includes(ch)));
  assert.deepEqual(a.cards.has, []);
  assert.equal(a.cards.gone.length, 32 - 9 - 5);
  assert.ok(playCard(room, a, 2).error); // лишнего почти не осталось
  assert.equal(a.cards.hand.length, 1);
});

test('call answers about one letter honestly', () => {
  const room = race(), [a] = room.seats, call = letter => playCard(room, a, 1, null, { letter });
  guess(room, a, 'кегль');
  for (const bad of ['', 'я!', 'z', 'к', null]) {
    hold(a, 'ask');
    assert.ok(call(bad).error, String(bad));
  }
  assert.deepEqual(call('н').result, { kind: 'ask', letter: 'н', yes: true });
  hold(a, 'ask');
  assert.ok(call('н').error);
  assert.deepEqual(call('ю').result, { kind: 'ask', letter: 'ю', yes: false });
  hold(a, 'ask');
  assert.ok(call('аб').error); // про две буквы сразу не отвечаем, даже про соседние в алфавите
  assert.deepEqual([a.cards.has, a.cards.gone], [['н'], ['ю']]);
  assert.ok(!JSON.stringify(room.feed).includes('"letter"')); // о чём спросили, знает только сам игрок
});

test('rewind takes back two guesses but keeps what they told', () => {
  const room = race(), [a] = room.seats;
  hold(a, 'rewind', 'rewind', 'rewind');
  assert.ok(playCard(room, a, 1).error);
  for (const word of ['кегль', 'батон', 'набор']) guess(room, a, word);
  assert.deepEqual(playCard(room, a, 1).result, { kind: 'rewind', rows: 2 });
  assert.deepEqual(a.guesses.map(g => g.guess), ['кегль']);
  assert.deepEqual(a.cards.letters, { 0: 'б', 1: 'а', 4: 'н' });
  assert.deepEqual([...a.cards.gone].sort(), ['о', 'р', 'т']);
  assert.deepEqual(playCard(room, a, 2).result, { kind: 'rewind', rows: 1 });
  assert.deepEqual(a.guesses, []);
});

// Сколько раз из n вылетела каждая карта
function drops(room, seat, n) {
  const count = {};
  let same = 0;
  for (let i = 0; i < n; i++) {
    Object.assign(seat.cards, { drop: null, charge: CHARGE_MAX });
    launchCards(room);
    const tiers = seat.cards.drop.kinds.map(kind => {
      count[kind] = (count[kind] || 0) + 1;
      return [BUFF_TIERS, DEBUFF_TIERS].map(t => t.findIndex(list => list.includes(kind))).find(i => i >= 0);
    });
    if (tiers[0] === tiers[1]) same++;
  }
  return { count, same };
}

test('stronger cards come rarer: 70, 25 and 5 percent of flights, both cards of one tier', () => {
  const room = race(3), [a] = room.seats, n = 20000, { count, same } = drops(room, a, n);
  const share = list => list.reduce((sum, kind) => sum + (count[kind] || 0), 0) / n;
  for (const tiers of [BUFF_TIERS, DEBUFF_TIERS]) {
    [.70, .25, .05].forEach((want, i) => assert.ok(Math.abs(share(tiers[i]) - want) < .02, `${tiers[i]}: ${share(tiers[i])}`));
  }
  assert.equal(same, n);
  assert.deepEqual(Object.keys(count).sort(), [...BUFFS, ...DEBUFFS].sort());
  assert.ok(count.only * 5 < count.shield, `shield: ${count.shield}, only: ${count.only}`);
});

test('cards without use in a mode never fly', () => {
  const kinds = room => Object.keys(drops(room, room.seats[0], 4000).count), without = (room, ...list) => {
    const got = kinds(room);
    for (const kind of list) assert.ok(!got.includes(kind), kind);
    return got;
  };
  without(race(2), 'mask');
  without({ ...race(3), raceGoal: 'speed' }, 'rewind', 'gift');
  const room = turn(), guesser = { ...room, setterRole: 'guest' };
  assert.ok(without(room, 'gift').every(kind => DEBUFFS.includes(kind)));
  assert.ok(without(guesser, 'mask', 'steal', 'swap').every(kind => BUFFS.includes(kind)));
});

test('a tier that is wholly in the hand gives way to the one below', () => {
  const room = turn(), [, guest] = room.seats, always = tier => () => [.5, .1, 0][tier];
  hold(guest, 'only', 'rewind');
  guest.cards.charge = CHARGE_MAX;
  launchCards(room, always(2));
  assert.ok(guest.cards.drop.kinds.every(kind => BUFF_TIERS[1].includes(kind)));

  // Осталась одна легендарная, а нужны две: обе карты берём уровнем ниже
  Object.assign(guest.cards, { drop: null, charge: CHARGE_MAX });
  hold(guest, 'only');
  launchCards(room, always(2));
  assert.ok(guest.cards.drop.kinds.every(kind => BUFF_TIERS[1].includes(kind)));
  assert.equal(new Set(guest.cards.drop.kinds).size, 2);
});

test('cat and hole reach every rival; shields and boomerangs work one by one', () => {
  const room = race(4), [a, b, c, d] = room.seats;
  for (const seat of [b, c]) guess(room, seat, 'кегль');
  hold(a, 'hole', 'cat');
  hold(b, 'shield');
  playCard(room, b, 1);
  const { event } = playCard(room, a, 1, null, { now: 100000 });
  assert.deepEqual(event.hits.map(h => [h.to, h.outcome, h.victim]), [['p2', 'blocked', null], ['p3', 'hit', 'p3']]); // у d нечего засасывать
  assert.deepEqual([b, c, d].map(s => s.cards.curses), [[], ['hole'], []]);
  hold(d, 'bounce');
  playCard(room, d, 1);
  const cat = playCard(room, a, 2, null, { now: 100001 }).event;
  assert.deepEqual(cat.hits.map(h => [h.to, h.outcome, h.victim]), [['p2', 'hit', 'p2'], ['p4', 'returned', 'p1']]); // c ещё отдыхает
  hold(a, 'cat');
  assert.ok(playCard(room, a, 1, null, { now: 100002 + HIT_PAUSE_MS / 2 }).event.hits.every(h => h.to === 'p4'));
  hold(a, 'cat');
  assert.ok(playCard(room, a, 1, null, { now: 100003 + HIT_PAUSE_MS / 2 }).error);
  assert.equal(a.cards.hand.length, 1);
});

test('curses last until the next guess and never outlive the round', () => {
  const room = race(), [a, b] = room.seats;
  hold(a, 'crab');
  playCard(room, a, 1, 'p2');
  assert.deepEqual(buildRaceState(room, 'p2').my.curses, ['crab']);
  guess(room, b, 'кегль');
  rewardGuess(room, b);
  assert.deepEqual(b.cards.curses, []);
  hold(a, 'crab');
  playCard(room, a, 1, 'p2', { now: Date.now() + HIT_PAUSE_MS });
  nextRoundCards(room, room.seats);
  assert.deepEqual(b.cards.curses, []);
});

test('mask signs one card with another name; the truth comes out with the round', () => {
  const room = race(3), [a, b] = room.seats;
  hold(a, 'mask', 'flood', 'ads');
  assert.equal(playCard(room, a, 1, 'p3').event, null); // никто не узнал
  const { event } = playCard(room, a, 2, 'p2', { now: 100000 });
  assert.deepEqual([event.from, event.to, event.victim], ['p3', 'p2', 'p2']);
  assert.ok(!JSON.stringify(room.feed).includes('p1'));
  assert.equal(playCard(room, a, 3, 'p2', { now: 200000 }).event.from, 'p1'); // подпись одноразовая
  // Карта по всем подписи не носит: не задело бы только бросившего. Подпись ждёт следующей
  hold(a, 'mask', 'cat', 'steal');
  hold(b, 'shield');
  playCard(room, a, 1, 'p3');
  assert.equal(playCard(room, a, 2, null, { now: 250000 }).event.from, 'p1');
  assert.equal(playCard(room, a, 3, 'p2').event.from, 'p3');
  // В самого подставленного летит от своего имени, подпись цела
  hold(a, 'mask', 'flood', 'flood');
  playCard(room, a, 1, 'p3');
  assert.equal(playCard(room, a, 2, 'p3', { now: 280000 }).event.from, 'p1');
  hold(b, 'bounce');
  playCard(room, b, 1);
  assert.equal(playCard(room, a, 3, 'p2', { now: 300000 }).event.victim, 'p1'); // бумеранг находит настоящего хозяина
  dropMasks(room);
  assert.deepEqual(room.feed.slice(-3).map(e => [e.kind, e.from, e.as, e.what]), ['flood', 'steal', 'flood'].map(what => ['mask', 'p1', 'p3', what]));
  assert.equal(room.masks, undefined);
});

test('swap exchanges the boards, hints stay with their owners', () => {
  const room = race(), [a, b] = room.seats;
  hold(a, 'swap', 'swap', 'swap');
  assert.ok(playCard(room, a, 1, 'p2').error); // меняться пока нечем
  guess(room, b, 'кегль');
  a.cards.gone = ['ю'];
  assert.equal(playCard(room, a, 1, 'p2').event.outcome, 'swapped');
  assert.deepEqual([a.guesses.length, b.guesses.length, a.cards.gone, b.cards.gone], [1, 0, ['ю'], []]);
  assert.deepEqual([a, b].map(s => s.cards.swaps), [1, 1]);
  for (let i = 0; i < 4; i++) guess(room, a, 'кегль');
  assert.ok(playCard(room, a, 2, 'p2').error); // последнюю попытку не сбагрить
  b.finished = true;
  a.guesses = [];
  assert.ok(playCard(room, a, 2, 'p2').error);
});

test('dice opens a letter or hits everyone who is guessing', () => {
  const room = race(3), [a, b, c] = room.seats, roll = value => ({ now: 100000, random: () => value });
  c.finished = true;
  hold(a, 'dice', 'dice');
  const lucky = playCard(room, a, 1, null, roll(0));
  assert.deepEqual([lucky.result.letter, lucky.event.outcome], ['б', 'lucky']);
  assert.equal(lucky.event.letter, undefined); // букву видит только хозяин
  const { event } = playCard(room, a, 2, null, roll(.6));
  assert.deepEqual([event.outcome, event.victims], ['unlucky', ['p1', 'p2']]);
  assert.ok(DEBUFF_TIERS[0].includes(event.what));
  assert.equal(b.cards.hitAt, 100000);
});

test('gift sends a word; shield and boomerang stop it', () => {
  const room = race(3), [a, b, c] = room.seats, send = (id, target, word, now) => playCard(room, a, id, target, { word, now });
  hold(a, 'gift', 'gift', 'gift');
  assert.ok(send(1, 'p2', null, 100000).error); // слова нет в словаре или строка неполная
  assert.deepEqual(send(1, 'p2', 'кукиш', 100000).gift, { to: 'p2', word: 'кукиш' });
  hold(b, 'shield');
  playCard(room, b, 1);
  assert.equal(send(2, 'p2', 'кукиш', 200000).gift, undefined);
  hold(c, 'bounce');
  playCard(room, c, 1);
  assert.deepEqual(send(3, 'p3', 'кукиш', 200000).gift, { to: 'p1', word: 'кукиш' });
  hold(a, 'gift');
  for (let i = 0; i < 4; i++) guess(room, b, 'кегль');
  assert.ok(send(1, 'p2', 'кукиш', 300000).error); // двух попыток мало
});

test('client and server agree on cards and their tiers', async () => {
  globalThis.window = {};
  await import('../fun/cards.js');
  const { about, kinds } = globalThis.window.WordleCards;
  delete globalThis.window;
  assert.deepEqual([...kinds].sort(), [...BUFFS, ...DEBUFFS].sort());
  BUFF_TIERS.forEach((list, tier) => list.forEach(kind => assert.deepEqual([about(kind).tier, about(kind).bad], [tier, false], kind)));
  DEBUFF_TIERS.forEach((list, tier) => list.forEach(kind => assert.deepEqual([about(kind).tier, about(kind).bad], [tier, true], kind)));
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
  assert.deepEqual(add('кегль'), [0, 1.5]);
  assert.deepEqual(add('белка'), [1.5, 0]); // б на месте, жёлтая а
  assert.deepEqual(add('бювет'), [0, 1.5]);
  assert.deepEqual(add('бинты'), [1, .5]);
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
