import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addRaceSeat, seatBots, sitDown, botTakesSeat, removeRaceSeat, humanSeats, activeSeats, allRaceReady,
  startRaceRound, closeRaceRound, addRaceGuess, isRaceDecided, changeSettings, buildRaceState, parseBots, evaluate
} from './game-rules.js';
import { stepBot, chooseWord, chooseCard, LEVELS } from './bots.js';
import { launchCards, catchCard, playCard } from './cards.js';
import { ANSWER_WORDS } from './Russian_clean.js';

const WORDS = ANSWER_WORDS.filter(w => w.length === 5);
// Одинаковая последовательность «случайных» чисел в каждом запуске
const dice = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;

function room(bots = 'normal', people = 1, extra = {}) {
  const r = { mode: 'race', cards: true, bots, seats: [], hostId: null, wordLength: 5, raceGoal: 'accuracy', maxTries: 6, state: 'waiting', round: 1, roundHistory: [], matchOver: false, matchWinners: [], ...extra };
  for (let i = 1; i <= people; i++) addRaceSeat(r, 'token' + i, 'sock' + i, 'Игрок' + i);
  r.hostId = r.seats[0].id;
  seatBots(r);
  return r;
}
const names = r => activeSeats(r).map(s => s.name);

test('боты занимают все пустые места, а без людей уходят', () => {
  assert.deepEqual(names(room('normal', 1)), ['Игрок1', 'Рекс', 'Лопоухий', 'Тихон']);
  assert.deepEqual(names(room('hard', 3)), ['Игрок1', 'Игрок2', 'Игрок3', 'Рекс']);
  assert.deepEqual(names(room('off', 2)), ['Игрок1', 'Игрок2']);
  const r = room();
  removeRaceSeat(r, 'p1');
  assert.equal(r.seats.length, 0);
  assert.equal(r.hostId, null);
});

test('сложность: чужое значение не принимаем, старый клиент играет без ботов', () => {
  assert.equal(parseBots(undefined), 'off');
  assert.equal(parseBots('hard'), 'hard');
  assert.equal(parseBots('toString'), null);
  assert.equal(parseBots(5), null);
});

test('ботов включают и выключают в комнате', () => {
  const r = room('off');
  assert.equal(changeSettings(r, { bots: 'easy' }), '');
  assert.equal(activeSeats(r).length, 4);
  assert.equal(changeSettings(r, { bots: 'off' }), '');
  assert.deepEqual(names(r), ['Игрок1']);
  assert.notEqual(changeSettings(r, { bots: 'нет' }), '');
});

test('человек садится вместо последнего бота, а посреди матча продолжает его игру', () => {
  const r = room();
  sitDown(r, 't2', 's2', 'Маша');
  assert.deepEqual(names(r), ['Игрок1', 'Рекс', 'Лопоухий', 'Маша']);
  startRaceRound(r, 'весна', { newMatch: true });
  const lop = r.seats.find(s => s.bot === 'lop');
  addRaceGuess(r, lop, 'земля');
  lop.score = 2;
  const seat = sitDown(r, 't3', 's3', 'Рекс'); // имя занято ботом
  assert.equal(seat, lop);
  assert.equal(seat.bot, null);
  assert.equal(seat.name, 'Рекс 2');
  assert.equal(seat.guesses.length, 1);
  assert.equal(seat.score, 2);
  sitDown(r, 't4', 's4', 'Петя');
  assert.equal(sitDown(r, 't5', 's5', 'Лишний'), null);
});

test('вышел посреди матча — место берёт бот, хостом остаётся человек', () => {
  const r = room('normal', 2);
  startRaceRound(r, 'весна', { newMatch: true });
  const [host] = r.seats;
  assert.equal(botTakesSeat(r, host), true);
  assert.equal(host.name, 'Тихон');
  assert.equal(host.token, null);
  assert.equal(r.hostId, 'p2');
  assert.equal(botTakesSeat(r, r.seats[1]), false); // людей больше нет
  assert.equal(botTakesSeat(room('off', 2, { state: 'playing' }), {}), false);
});

test('ждём только людей', () => {
  const r = room('normal', 2);
  startRaceRound(r, 'весна', { newMatch: true });
  closeRaceRound(r);
  assert.equal(allRaceReady(r), false);
  humanSeats(r).forEach(s => s.ready = true);
  assert.equal(allRaceReady(r), true);
  // После матча ботов выключили: одному играть не с кем
  const alone = room('normal', 1, { state: 'finished', matchOver: true });
  alone.seats[0].ready = true;
  assert.equal(allRaceReady(alone), true);
  changeSettings(alone, { bots: 'off' });
  assert.equal(allRaceReady(alone), false);
});

test('клиент видит, кто бот, но не его мысли', () => {
  const r = room();
  startRaceRound(r, 'весна', { newMatch: true });
  stepBot(r, r.seats[1], { words: WORDS, random: dice() });
  const { players, settings } = buildRaceState(r, 'p1');
  assert.deepEqual(players.map(p => p.bot), [null, 'rex', 'lop', 'cat']);
  assert.equal(players[1].plan, undefined);
  assert.equal(settings.bots, 'normal');
});

test('слово бота не спорит с подсказками, а загаданное он не видит', () => {
  const seat = { bot: 'rex', guesses: [{ guess: 'земля', result: evaluate('земля', 'весна') }], cards: { letters: { 4: 'а' }, has: [], gone: ['к'], curses: [] } };
  for (let i = 1; i < 30; i++) {
    const word = chooseWord(seat, 'hard', WORDS, { random: () => .5 + i / 100 });
    assert.equal(word[4], 'а');
    assert.ok(!word.includes('к') && !word.includes('з') && word !== 'земля');
  }
  // Подсказкам не подходит ничего — всё равно ходит словом из словаря
  seat.cards.letters = { 0: 'ъ' };
  assert.ok(WORDS.includes(chooseWord(seat, 'hard', WORDS, { random: () => .9 })));
});

test('одного игрока боты не добивают втроём', () => {
  const r = room('hard');
  startRaceRound(r, 'весна', { newMatch: true });
  const [me, rex] = r.seats, now = 1e6;
  rex.cards.hand = [{ id: 1, kind: 'quake' }];
  r.seats.slice(2).forEach(s => s.finished = true);
  me.cards.hitAt = now - 10000; // обычная пауза 8 секунд уже прошла
  assert.equal(chooseCard(r, rex, 'hard', WORDS, { now, random: dice() }), null);
  me.cards.hitAt = now - LEVELS.hard.spare * 1000;
  assert.equal(chooseCard(r, rex, 'hard', WORDS, { now, random: dice() }).target, 'p1');
});

// Три бота играют раунды до конца. Время идёт шагами по полсекунды, как на сервере
function play(level, rounds, cards = true) {
  const random = dice(41), r = room(level, 1, { cards }), stat = { tries: 0, solved: 0, all: 0, time: 0, plays: 0, errors: 0, caught: 0 };
  let now = 1e6;
  for (let n = 0; n < rounds; n++) {
    startRaceRound(r, WORDS[Math.floor(random() * WORDS.length)], { newMatch: n % 5 === 0, now });
    r.seats[0].finished = true; // человек в стороне
    const began = now;
    while (!isRaceDecided(r) && now - began < 9e5) {
      now += 500;
      launchCards(r, random);
      for (const seat of r.seats.filter(s => s.bot)) {
        const move = stepBot(r, seat, { words: WORDS, now, random });
        if (!move) continue;
        if (move.do === 'guess') addRaceGuess(r, seat, move.word, { now });
        else if (move.do === 'catch') stat.caught += !!catchCard(r, seat, move.drop, move.kind).result?.card;
        else {
          const done = playCard(r, seat, move.card, move.target, { ...move, now, random });
          if (done.error) stat.errors++;
          else stat.plays++;
          if (done.gift) addRaceGuess(r, r.seats.find(s => s.id === done.gift.to), done.gift.word, { now, by: seat.id });
        }
      }
    }
    assert.ok(isRaceDecided(r), 'раунд не кончился');
    for (const seat of r.seats.filter(s => s.bot)) {
      stat.all++;
      stat.time += (seat.finishedAt - began) / 1000;
      if (seat.solvedAt) stat.solved++, stat.tries += seat.guesses.length;
    }
    closeRaceRound(r);
  }
  return { solved: stat.solved / stat.all, tries: stat.tries / stat.solved, time: stat.time / stat.all, plays: stat.plays / rounds, errors: stat.errors / rounds };
}

test('чем выше сложность, тем чаще и быстрее бот угадывает', t => {
  const [easy, normal, hard] = ['easy', 'normal', 'hard'].map(level => play(level, 60));
  for (const [name, s] of Object.entries({ easy, normal, hard })) {
    t.diagnostic(`${name}: угадал ${(s.solved * 100).toFixed(0)}%, попыток ${s.tries.toFixed(2)}, секунд ${s.time.toFixed(0)}, карт за раунд ${s.plays.toFixed(1)}, отказов ${s.errors.toFixed(2)}`);
  }
  assert.ok(easy.solved < normal.solved && normal.solved <= hard.solved);
  assert.ok(easy.time > normal.time && normal.time > hard.time);
  assert.ok(easy.plays > 0 && hard.plays > 0);
});

test('без карт боты тоже играют', () => {
  assert.ok(play('normal', 5, false).solved > 0);
});
