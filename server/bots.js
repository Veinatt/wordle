/* Боты соревнования: занимают пустые места, угадывают, ловят и кидают карты.
   Играют честно: видят только свои подсказки, свою руку и то, что видно всем, — загаданное слово им не передают.
   Здесь только решения: места раздаёт game-rules.js, а ходы выполняет server.js. */

import { evaluate } from './evaluate.js';
import { DEBUFFS, HAND_MAX, HIT_PAUSE_MS, isGuessing } from './cards.js';

/* Характеры, в этом порядке садятся за стол. Уходят с конца.
   debuff — как часто из двух летящих карт берёт вредную, hold — сколько карт держит в руке, прежде чем начать кидать,
   pace — во сколько раз дольше обычного медлит с картой */
export const PERSONAS = {
  rex: { name: 'Рекс', debuff: .85, hold: 1, pace: .7 },
  lop: { name: 'Лопоухий', debuff: .6, hold: 1, pace: 1, loves: ['mask', 'steal', 'gift', 'dice'] },
  cat: { name: 'Тихон', debuff: .3, hold: 2, pace: 1.5, loves: ['cat', 'shield', 'swap'] }
};

/* think — секунды на попытку, lapse — как часто смотрит только на зелёные буквы, забыв про остальные, miss — упускает летящие карты,
   card — секунды до хода картой, spare — столько секунд после любого попадания игрока не трогает */
export const LEVELS = {
  easy: { think: [20, 34], lapse: .85, miss: .35, card: [16, 34], spare: 45 },
  normal: { think: [14, 26], lapse: .5, miss: .12, card: [9, 22], spare: 28 },
  hard: { think: [11, 20], lapse: .12, miss: 0, card: [6, 15], spare: 18 }
};
export const BOT_LEVELS = ['off', ...Object.keys(LEVELS)];

const between = ([a, b], random) => a + (b - a) * random();
const pick = (list, random) => list[Math.floor(random() * list.length)];
function shuffled(list, count, random) {
  const copy = list.slice();
  for (let i = 0; i < count && i < copy.length; i++) {
    const j = i + Math.floor(random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/* ---------- Угадывание ---------- */

// Что бот знает о слове. «Дыра» прячет старые ряды и от него, а забывчивый помнит только зелёные буквы
function memory(seat, forgets) {
  const { letters = {}, has = [], gone = [], curses = [] } = seat.cards || {};
  const rows = curses.includes('hole') ? [] : seat.guesses;
  if (!forgets) return { rows, letters, has, gone };
  const places = { ...letters };
  for (const g of rows) g.result.forEach((mark, i) => mark === 'correct' && (places[i] = g.guess[i]));
  return { rows: [], letters: places, has: [], gone: [] };
}

function fits(word, { rows, letters, has, gone }) {
  return rows.every(g => evaluate(g.guess, word).every((mark, i) => mark === g.result[i])) &&
    Object.keys(letters).every(i => word[i] === letters[i]) &&
    has.every(ch => word.includes(ch)) && !gone.some(ch => word.includes(ch));
}

// Слово, которое лучше делит оставшиеся: чем больше разных ответов, тем меньше останется гадать
function sharpest(list, random) {
  const tries = shuffled(list, 24, random), sample = shuffled(list, 80, random);
  let best = tries[0], most = 0;
  for (const word of tries) {
    const kinds = new Set(sample.map(secret => evaluate(word, secret).join())).size;
    if (kinds > most) [best, most] = [word, kinds];
  }
  return best;
}

export function chooseWord(seat, level, words, { random = Math.random, dazed = false } = {}) {
  const used = new Set(seat.guesses.map(g => g.guess)), free = words.filter(w => !used.has(w));
  const forgets = random() < LEVELS[level].lapse + (dazed ? .25 : 0);
  const known = memory(seat, forgets), list = free.filter(w => fits(w, known));
  // Слово подарили не из простых — под все подсказки не подходит ни одно: берём любое
  if (!list.length) return pick(free, random);
  return level === 'hard' && !forgets ? sharpest(list, random) : pick(list, random);
}

/* ---------- Карты ---------- */

export function chooseCatch(seat, level, random = Math.random) {
  if (random() < LEVELS[level].miss) return null;
  const { debuff, loves = [] } = PERSONAS[seat.bot], { kinds } = seat.cards.drop, mean = random() < debuff;
  return kinds.find(kind => loves.includes(kind)) || kinds.find(kind => DEBUFFS.includes(kind) === mean) || kinds[0];
}

const greens = seat => Math.max(0, ...seat.guesses.map(g => g.result.filter(mark => mark === 'correct').length));

// Кого можно накрыть: угадывает и давно не получал. Четверо на одного — не игра, поэтому пауза у ботов длиннее обычной
function victims(room, seat, level, now) {
  const pause = Math.max(HIT_PAUSE_MS, LEVELS[level].spare * 1000);
  return room.seats.filter(s => s !== seat && s.cards && isGuessing(room, s) && now - s.cards.hitAt >= pause);
}

// Лёгкий бьёт наугад, остальные — того, кто ближе к победе: счёт и цвета на досках видны всем
function aim(list, level, random) {
  if (level === 'easy' || random() < .25) return pick(list, random);
  const score = s => greens(s) * 2 + s.score;
  return list.slice().sort((a, b) => score(b) - score(a))[0];
}

// О какой букве спросить: ближе всего к «пятьдесят на пятьдесят»
function question(seat, words) {
  const known = memory(seat, false), list = words.filter(w => fits(w, known)), counts = {};
  for (const w of list) for (const ch of new Set(w)) counts[ch] = (counts[ch] || 0) + 1;
  const open = new Set([...known.has, ...Object.values(known.letters), ...known.gone, ...seat.guesses.flatMap(g => [...g.guess])]);
  return Object.keys(counts).filter(ch => !open.has(ch)).sort((a, b) => Math.abs(counts[a] - list.length / 2) - Math.abs(counts[b] - list.length / 2))[0] || null;
}

// Стоит ли сейчас ходить этой картой. Возвращает { card, target, word, letter } или null
function useOf(room, seat, card, level, words, now, random) {
  const { kind } = card, guessing = isGuessing(room, seat), rows = seat.guesses.length, play = { card: card.id, target: null, word: null, letter: null };
  const others = room.seats.filter(s => s !== seat && !s.left && s.cards);
  if (DEBUFFS.includes(kind)) {
    let list = victims(room, seat, level, now);
    if (kind === 'hole') list = list.filter(s => s.guesses.length);
    if (kind === 'gift') list = guessing ? list.filter(s => room.maxTries - s.guesses.length >= 3) : [];
    if (!list.length) return null;
    play.target = aim(list, level, random).id;
    if (kind === 'gift') play.word = pick(words, random);
    return play;
  }
  if (kind === 'steal') {
    const rich = others.filter(s => s.cards.hand.length);
    return rich.length ? { ...play, target: pick(rich, random).id } : null;
  }
  if (kind === 'mask') return others.length > 1 && !seat.cards.mask ? { ...play, target: pick(others, random).id } : null;
  if (!guessing) return null;
  if (kind === 'shield') return seat.cards.shield ? null : play;
  if (kind === 'bounce') return seat.cards.bounce ? null : play;
  if (kind === 'swap') {
    // Меняться есть смысл с тем, кто ушёл дальше. Лёгкий об этом не думает
    const list = others.filter(s => isGuessing(room, s) && s.guesses.length && (level === 'easy' || greens(s) > greens(seat)));
    return list.length && room.maxTries - rows >= 2 ? { ...play, target: pick(list, random).id } : null;
  }
  if (kind === 'ask') {
    const letter = question(seat, words);
    return rows && letter ? { ...play, letter } : null;
  }
  if (kind === 'rewind') return rows >= (level === 'easy' ? 1 : 4) ? play : null;
  return rows || kind === 'dice' ? play : null; // letter, xray, broom, only: сначала своя попытка
}

export function chooseCard(room, seat, level, words, { now = Date.now(), random = Math.random } = {}) {
  const { hand } = seat.cards, { hold } = PERSONAS[seat.bot];
  // Копит карты только до середины раунда: унести полную руку в следующий тоже можно, но новые уже не поймать
  if (hand.length < Math.min(hold, HAND_MAX) && seat.guesses.length < 3) return null;
  for (const card of shuffled(hand, hand.length, random)) {
    const play = useOf(room, seat, card, level, words, now, random);
    if (play) return play;
  }
  return null;
}

/* ---------- Часы бота ----------
   seat.plan — когда он попробует слово, поймает карту и сыграет своей. Сервер спрашивает раз в полсекунды */

export function stepBot(room, seat, { words, now = Date.now(), random = Math.random, speed = 1 }) {
  const level = LEVELS[room.bots] ? room.bots : 'normal', { think, card } = LEVELS[level], { cards } = seat, pace = PERSONAS[seat.bot].pace;
  const wait = range => now + between(range, random) * 1000 / speed;
  let { plan } = seat;
  if (!plan || plan.round !== room.roundStartedAt) {
    // Первое слово берут почти не думая, но не все разом
    plan = seat.plan = { round: room.roundStartedAt, rows: seat.guesses.length, guess: wait(think.map(s => s * .6)), card: wait(card), hit: cards ? cards.hitAt : 0 };
  }
  // Доску поменяли картой или подарили слово — над ней надо подумать заново
  if (plan.rows !== seat.guesses.length) Object.assign(plan, { rows: seat.guesses.length, guess: wait(think) });
  // Тряска, темнота и коты мешают и ему: думает дольше и чаще ошибается
  if (cards && cards.hitAt > plan.hit) Object.assign(plan, { hit: cards.hitAt, dazed: true, guess: Math.max(plan.guess, now) + between([4, 9], random) * 1000 / speed });

  if (cards && cards.drop) {
    if (plan.drop !== cards.drop.id) Object.assign(plan, { drop: cards.drop.id, grab: wait([1.4, 3.6]) });
    else if (now >= plan.grab) return { do: 'catch', drop: cards.drop.id, kind: chooseCatch(seat, level, random) };
  }
  if (cards && cards.hand.length && now >= plan.card) {
    plan.card = wait(card.map(s => s * pace));
    const play = chooseCard(room, seat, level, words, { now, random });
    if (play) return { do: 'card', ...play };
  }
  if (!seat.finished && now >= plan.guess) {
    const word = chooseWord(seat, level, words, { random, dazed: plan.dazed });
    Object.assign(plan, { rows: seat.guesses.length + 1, guess: wait(think), dazed: false });
    return { do: 'guess', word };
  }
  return null;
}
