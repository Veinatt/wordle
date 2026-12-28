/* Бафы и дебафы. Открытые буквы, попавшие дебафы и проигранный раунд копят заряд.
   Полный заряд выпускает две карты, поймать можно только одну. Дебаф кидают в соперника,
   баф помогает самому игроку.
   Здесь только правила: сеть — в server.js, вид и полёт карт — в fun/cards.js. */

export const HAND_MAX = 3;
export const CHARGE_MAX = 3; // во столько делений обходятся две летящие карты
export const HIT_PAUSE_MS = 8000; // столько соперника нельзя накрыть ещё раз
export const BROOM_LETTERS = 4;
export const FEED_MAX = 20;
const GREEN = 2, YELLOW = 1, HIT = 1, MISS = 1; // сколько делений за что
const CHARGE_CAP = CHARGE_MAX * 2; // впрок, при полной руке, — не больше чем на два вылета

export const BUFFS = ['shield', 'bounce', 'letter', 'xray', 'broom', 'only', 'steal'];
// Имена неприятностей из fun/hard.js и fun/film/over.js
export const DEBUFFS = ['drunk', 'runner', 'dark', 'flood', 'ice', 'ads', 'mirror', 'flip', 'tiny', 'float',
  'alien', 'ufo', 'eat', 'stomp', 'amnesia', 'glitch', 'quake'];
// Вдвоём по очереди красть нечего: у загадывающего только дебафы, у угадывающего только бафы
const TURN_BUFFS = BUFFS.filter(kind => kind !== 'steal');
const RARE = 'only'; // почти готовый ответ, поэтому выпадает вдвое реже остальных

const ALPHABET = 'абвгдежзийклмнопрстуфхцчшщъыьэюя';

export function emptyCards() {
  return {
    hand: [], // { id, kind }
    charge: 0,
    drop: null, // летящие карты: { id, kinds: [вид, вид] }
    shield: false,
    bounce: false,
    ...emptyHelp()
  };
}

// Что открыли бафы в этом раунде
function emptyHelp() {
  return {
    letters: {}, // место: буква
    has: [], // буква в слове есть, место неизвестно
    gone: [], // этих букв в слове нет
    hitAt: 0
  };
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

export function guessesOf(room, seat) {
  return room.mode === 'race' ? seat.guesses : room.guesses;
}

export function isGuessing(room, seat) {
  if (room.state !== 'playing' || seat.left) return false;
  return room.mode === 'race' ? !seat.finished : room.setterRole !== seat.id;
}

// Номера не повторяются до закрытия комнаты: по ним клиент отличает новую карту от старой
const newId = room => room.lastCardId = (room.lastCardId || 0) + 1;

function give(room, cards, kind) {
  const card = { id: newId(room), kind };
  cards.hand.push(card);
  return card;
}

function addCharge(cards, amount) {
  cards.charge = Math.min(CHARGE_CAP, cards.charge + amount);
}

// Утешение за проигранный раунд
export function fillCharge(room, seat) {
  if (room.cards && seat.cards) addCharge(seat.cards, CHARGE_MAX);
}

// Новый матч или новое загаданное слово: все начинают с полным зарядом
export function dealCards(room, seats) {
  if (!room.cards) return;
  for (const seat of seats) {
    seat.cards = emptyCards();
    fillCharge(room, seat);
  }
}

// Какие две карты вылетят. В гонке баф и дебаф, вдвоём по очереди — две карты своей роли
function dropKinds(room, seat, random) {
  const kinds = [], taken = seat.cards.hand.map(card => card.kind);
  const pools = room.mode === 'race' ? [BUFFS, DEBUFFS] :
    room.setterRole === seat.id ? [DEBUFFS, DEBUFFS] : [TURN_BUFFS, TURN_BUFFS];
  for (const pool of pools) {
    const free = pool.filter(kind => !kinds.includes(kind) && !taken.includes(kind));
    kinds.push(pick(free.flatMap(kind => kind === RARE ? [kind] : [kind, kind]), random));
  }
  return kinds;
}

// Выпускает карты всем, у кого полный заряд и есть место в руке. Сервер зовёт перед каждой рассылкой
export function launchCards(room, random = Math.random) {
  if (!room.cards || room.state !== 'playing') return;
  for (const seat of room.seats) {
    const { cards } = seat;
    if (seat.left || !cards || cards.drop || cards.charge < CHARGE_MAX || cards.hand.length >= HAND_MAX) continue;
    cards.charge -= CHARGE_MAX;
    cards.drop = { id: newId(room), kinds: dropKinds(room, seat, random) };
  }
}

// Игрок поймал одну из летящих карт или упустил обе (kind — null)
export function catchCard(room, seat, dropId, kind) {
  const { cards } = seat;
  if (!room.cards || !cards) return { error: 'В этой комнате без карт' };
  if (!cards.drop || cards.drop.id !== dropId) return { error: 'Эти карты уже улетели' };
  if (kind !== null && !cards.drop.kinds.includes(kind)) return { error: 'Такой карты нет' };
  cards.drop = null;
  if (kind !== null) return { result: { card: give(room, cards, kind) } };
  addCharge(cards, MISS);
  return { result: {} };
}

// Следующий раунд матча: рука, заряд и щиты остаются, подсказки к старому слову — нет
export function nextRoundCards(room, seats) {
  if (!room.cards) return;
  for (const seat of seats) Object.assign(seat.cards || (seat.cards = emptyCards()), emptyHelp());
}

// Места, которые игрок уже знает: зелёные и открытые картой
function knownPlaces(room, seat, guesses = guessesOf(room, seat)) {
  const known = new Set(Object.keys(seat.cards.letters).map(Number));
  for (const g of guesses) g.result.forEach((mark, i) => mark === 'correct' && known.add(i));
  return known;
}

// Буквы, про которые игрок уже знает, что они в слове есть
function knownLetters(room, seat, guesses = guessesOf(room, seat)) {
  const known = new Set([...seat.cards.has, ...Object.values(seat.cards.letters)]);
  for (const g of guesses) g.result.forEach((mark, i) => mark !== 'absent' && known.add(g.guess[i]));
  return known;
}

// Заряд за неудачную попытку: считается только то, чего игрок ещё не знал.
// Вдвоём по очереди загадавший получает тем больше, чем меньше узнал угадывающий
export function rewardGuess(room, seat, setter = null) {
  if (!room.cards || !seat.cards) return;
  const all = guessesOf(room, seat), { guess, result } = all[all.length - 1], before = all.slice(0, -1);
  const places = knownPlaces(room, seat, before), letters = knownLetters(room, seat, before);
  let gain = 0;
  result.forEach((mark, i) => {
    if (mark !== 'correct') return;
    if (!places.has(i)) gain += GREEN;
    letters.add(guess[i]);
  });
  result.forEach((mark, i) => {
    if (mark !== 'present' || letters.has(guess[i])) return;
    gain += YELLOW;
    letters.add(guess[i]);
  });
  addCharge(seat.cards, gain);
  if (setter && setter.cards) addCharge(setter.cards, Math.max(0, CHARGE_MAX - gain));
}

/* ---------- Лента «кто кому что кинул» ----------
   Поставленные щит и бумеранг сюда не попадают: это тайна хозяина */
function tell(room, event) {
  const feed = room.feed || (room.feed = []);
  room.feedCount = (room.feedCount || 0) + 1;
  feed.push({ n: room.feedCount, round: room.round, ...event });
  if (feed.length > FEED_MAX) feed.shift();
}

// Лишние буквы, о которых игрок ещё не знает
function spareLetters(room, seat) {
  const tried = new Set(seat.cards.gone);
  for (const g of guessesOf(room, seat)) for (const ch of g.guess) tried.add(ch);
  return [...ALPHABET].filter(ch => !tried.has(ch) && !room.secret.includes(ch));
}

/* ---------- Бафы ----------
   Каждый возвращает, что показать игроку, или { error } — тогда карта остаётся в руке */
const EFFECTS = {
  shield({ cards }) {
    if (cards.shield) return { error: 'Щит уже стоит' };
    cards.shield = true;
    return {};
  },
  bounce({ cards }) {
    if (cards.bounce) return { error: 'Бумеранг уже наготове' };
    cards.bounce = true;
    return {};
  },
  letter({ room, seat, cards, random }) {
    const known = knownPlaces(room, seat);
    const hidden = [...room.secret].map((_, i) => i).filter(i => !known.has(i));
    if (!hidden.length) return { error: 'Все буквы уже открыты' };
    const place = pick(hidden, random);
    cards.letters[place] = room.secret[place];
    return { place, letter: room.secret[place] };
  },
  xray({ room, seat, cards, random }) {
    const seen = knownLetters(room, seat);
    const hidden = [...new Set(room.secret)].filter(ch => !seen.has(ch));
    if (!hidden.length) return { error: 'Все буквы слова уже найдены' };
    const letter = pick(hidden, random);
    cards.has.push(letter);
    return { letter };
  },
  broom({ room, seat, cards, random }) {
    const list = spareLetters(room, seat), letters = [];
    if (!list.length) return { error: 'Лишних букв не осталось' };
    while (list.length && letters.length < BROOM_LETTERS) {
      letters.push(...list.splice(Math.floor(random() * list.length), 1));
    }
    cards.gone.push(...letters);
    return { letters };
  },
  only({ room, seat, cards }) {
    // По алфавиту: порядок букв в слове подсказывать нельзя
    const letters = [...ALPHABET].filter(ch => room.secret.includes(ch)), spare = spareLetters(room, seat);
    const seen = knownLetters(room, seat);
    if (!spare.length && letters.every(ch => seen.has(ch))) return { error: 'Все буквы слова уже известны' };
    cards.gone.push(...spare);
    cards.has = letters;
    return { letters };
  }
};
const HELPS = ['letter', 'xray', 'broom', 'only']; // о них узнают все

/* Разыгрывает карту. Возвращает { error } или { result, event }:
   result — ответ самому игроку, event — что увидят все: { kind, from, to, outcome }.
   outcome: hit — попал, blocked — щит, returned — вернулось бросившему, stolen — карту украли */
export function playCard(room, seat, cardId, targetId, { now = Date.now(), random = Math.random } = {}) {
  if (!room.cards || !seat.cards) return { error: 'В этой комнате без карт' };
  if (room.state !== 'playing') return { error: 'Раунд не идёт' };
  const cards = seat.cards, card = cards.hand.find(c => c.id === cardId);
  if (!card) return { error: 'Такой карты нет' };
  const spend = () => cards.hand = cards.hand.filter(c => c !== card);
  const { kind } = card, debuff = DEBUFFS.includes(kind);

  if (!debuff && kind !== 'steal') {
    if (!isGuessing(room, seat)) return { error: 'Сейчас вы не угадываете' };
    const result = EFFECTS[kind]({ room, seat, cards, random });
    if (result.error) return result;
    spend();
    if (HELPS.includes(kind)) tell(room, { kind, from: seat.id, to: null, outcome: 'help' });
    return { result: { kind, ...result }, event: null };
  }

  const target = room.seats.find(s => s.id === targetId && !s.left);
  if (!target || target === seat || !target.cards) return { error: 'Выберите соперника' };
  const event = { kind, from: seat.id, to: target.id, outcome: 'stolen' };

  if (kind === 'steal') {
    if (!target.cards.hand.length) return { error: 'У соперника нет карт' };
    const loot = pick(target.cards.hand, random);
    target.cards.hand = target.cards.hand.filter(c => c !== loot);
    spend();
    give(room, cards, loot.kind);
    tell(room, event);
    return { result: { kind, loot: loot.kind }, event };
  }

  if (!isGuessing(room, target)) return { error: 'Соперник сейчас не угадывает' };
  if (now - target.cards.hitAt < HIT_PAUSE_MS) return { error: 'Сопернику и так несладко, подождите' };
  spend();
  let victim = target;
  event.outcome = 'hit';
  if (target.cards.bounce) {
    target.cards.bounce = false;
    event.outcome = 'returned';
    victim = seat;
  } else if (target.cards.shield) {
    target.cards.shield = false;
    event.outcome = 'blocked';
    victim = null;
  }
  if (victim) {
    victim.cards.hitAt = now;
    addCharge(victim.cards, HIT);
  }
  tell(room, event);
  return { result: { kind, outcome: event.outcome }, event };
}

// Для своего снимка состояния: чужую руку, заряд и щит не показываем
export function viewCards(seat) {
  if (!seat || !seat.cards) return null;
  const { hand, charge, drop, shield, bounce, letters, has, gone } = seat.cards;
  return { hand, charge: Math.min(CHARGE_MAX, charge), drop, shield, bounce, letters, has, gone };
}
export const countCards = seat => seat && seat.cards ? seat.cards.hand.length : 0;
