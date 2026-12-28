/* Бафы и дебафы. Открытые буквы и попавшие дебафы копят заряд, победа в раунде даёт его целиком, проигрыш — одно деление.
   Полный заряд выпускает две карты, поймать можно только одну. Дебаф кидают в соперника,
   баф помогает самому игроку.
   Здесь только правила: сеть — в server.js, вид и полёт карт — в fun/cards.js. */

export const HAND_MAX = 3;
export const CHARGE_MAX = 3; // во столько делений обходятся две летящие карты
export const HIT_PAUSE_MS = 8000; // столько соперника нельзя накрыть ещё раз
export const BROOM_LETTERS = 6;
export const SIEVE_EXTRA = 4; // сколько букв сверх длины слова оставляет «Сито»
export const REWIND_ROWS = 2;
export const FEED_MAX = 20;
const GREEN = 1, YELLOW = .5, HIT = .5, MISS = .5, LOSS = 1; // сколько делений за что
const CHARGE_CAP = CHARGE_MAX * 2; // впрок, при полной руке, — не больше чем на два вылета

// Уровни редкости: обычные, редкие, легендарные. Чем сильнее карта, тем реже она вылетает.
// Те же уровни у клиента в fun/cards.js: по ним видно ободок
export const BUFF_TIERS = [
  ['shield', 'broom', 'ask', 'steal', 'dice'],
  ['bounce', 'letter', 'xray', 'mask'],
  ['only', 'rewind', 'swap']
];
// Имена неприятностей из fun/hard.js и fun/film/over.js
export const DEBUFF_TIERS = [
  ['flood', 'ads', 'mirror', 'flip', 'float', 'alien', 'ufo', 'eat', 'stomp', 'glitch', 'quake', 'update'],
  ['drunk', 'runner', 'dark', 'ice', 'tiny', 'amnesia', 'crab'],
  ['cat', 'hole', 'gift']
];
export const BUFFS = BUFF_TIERS.flat();
export const DEBUFFS = DEBUFF_TIERS.flat();
const RARE = .25, LEGENDARY = .05; // доли вылетов, остальные обычные
// Эти дебафы держатся, пока игрок не сделает следующую попытку: краб — слово печатается с конца,
// дыра — старых рядов и цветов не видно
const CURSES = ['crab', 'hole'];
const NO_AIM = ['dice', 'hole', 'cat']; // соперника не выбирают: достаётся всем
const GIFT_TRIES = 3; // подарить слово можно, пока у соперника столько попыток

const ALPHABET = 'абвгдежзийклмнопрстуфхцчшщъыьэюя';

export function emptyCards() {
  return {
    hand: [], // { id, kind }
    charge: 0,
    drop: null, // летящие карты: { id, kinds: [вид, вид] }
    shield: false,
    bounce: false,
    mask: null, // чьим именем подпишется следующая карта
    ...emptyHelp()
  };
}

// Что открыли бафы в этом раунде
function emptyHelp() {
  return {
    letters: {}, // место: буква
    has: [], // буква в слове есть, место неизвестно
    gone: [], // этих букв в слове нет
    curses: [], // какие из CURSES сейчас на игроке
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

// Полный заряд: всем в начале матча
function fillCharge(room, seat) {
  if (room.cards && seat.cards) addCharge(seat.cards, CHARGE_MAX);
}

// Конец раунда соревнования: победителю полный заряд, остальным утешительное деление. Слово не угадал никто — по делению всем
export function rewardRound(room, seats, winner) {
  if (!room.cards) return;
  for (const seat of seats) if (seat.cards) addCharge(seat.cards, seat === winner ? CHARGE_MAX : LOSS);
}

// Новый матч или новое загаданное слово: все начинают с полным зарядом
export function dealCards(room, seats) {
  for (const seat of seats) {
    delete seat.cards; // прошлый матч мог быть с картами, а этот — без них
    if (!room.cards) continue;
    seat.cards = emptyCards();
    fillCharge(room, seat);
  }
}

// Есть ли от карты толк в этом режиме. Вдвоём по очереди красть нечего: у загадывающего только дебафы,
// у угадывающего только бафы. В гонке на скорость попытки никто не считает
function useful(room, kind) {
  const race = room.mode === 'race', speed = race && room.raceGoal === 'speed';
  if (kind === 'mask') return race && room.seats.filter(s => !s.left).length > 2; // вдвоём виноватый и так известен
  if (kind === 'steal' || kind === 'swap') return race;
  if (kind === 'gift') return race && !speed;
  return kind !== 'rewind' || !speed;
}

// Какие две карты вылетят. В гонке баф и дебаф, вдвоём по очереди — две карты своей роли.
// Уровень у обеих один: выбирать приходится между равными
function dropKinds(room, seat, random) {
  const taken = seat.cards.hand.map(card => card.kind);
  const roll = random(), tier = roll < LEGENDARY ? 2 : roll < LEGENDARY + RARE ? 1 : 0;
  const pools = room.mode === 'race' ? [BUFF_TIERS, DEBUFF_TIERS] :
    room.setterRole === seat.id ? [DEBUFF_TIERS, DEBUFF_TIERS] : [BUFF_TIERS, BUFF_TIERS];
  const free = pools.map(pool => pool.map(list => list.filter(kind => !taken.includes(kind) && useful(room, kind))));
  // Уровень уже в руке, и на обе карты его не хватит — берём ступенью ниже, а если пусто и там, то выше.
  // Вдвоём по очереди обе карты из одного набора, поэтому нужны две
  const need = room.mode === 'race' ? 1 : 2;
  const level = [tier, tier - 1, tier - 2, tier + 1, tier + 2].find(i => free.every(lists => lists[i] && lists[i].length >= need));
  const kinds = [];
  for (const lists of free) kinds.push(pick(lists[level].filter(kind => !kinds.includes(kind)), random));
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
// Вдвоём по очереди загадавший получает тем больше, чем меньше узнал угадывающий,
// но не больше половины полного заряда
export function rewardGuess(room, seat, setter = null) {
  if (!room.cards || !seat.cards) return;
  seat.cards.curses = [];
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
  if (setter && setter.cards) addCharge(setter.cards, Math.max(0, CHARGE_MAX / 2 - gain));
}

/* ---------- Лента «кто кому что кинул» ----------
   Поставленные щит и бумеранг сюда не попадают: это тайна хозяина */
function tell(room, event) {
  const feed = room.feed || (room.feed = []);
  room.feedCount = (room.feedCount || 0) + 1;
  feed.push({ n: room.feedCount, round: room.round, ...event });
  if (feed.length > FEED_MAX) feed.shift();
}

// От чьего имени прилетит карта. Подстава работает один раз, правда всплывёт в конце раунда
// Самого подставленного его же именем не бьём: он знает, что карту не кидал. Подпись ждёт следующей
function signature(room, seat, target, kind) {
  const { mask } = seat.cards;
  if (!mask || mask === target.id) return seat.id;
  seat.cards.mask = null;
  (room.masks || (room.masks = [])).push({ from: seat.id, as: mask, what: kind });
  return mask;
}

export function dropMasks(room) {
  for (const mask of room.masks || []) tell(room, { kind: 'mask', to: null, outcome: 'mask', ...mask });
  delete room.masks;
}

/* ---------- Бафы себе ----------
   Каждый возвращает, что показать игроку, или { error } — тогда карта остаётся в руке */

// Буквы, про которые игрок уже знает, есть они в слове или нет
function seenLetters(room, seat) {
  const seen = new Set([...seat.cards.gone, ...knownLetters(room, seat)]);
  for (const g of guessesOf(room, seat)) for (const ch of g.guess) seen.add(ch);
  return seen;
}

// Лишние буквы, о которых игрок ещё не знает
function spareLetters(room, seat) {
  const seen = seenLetters(room, seat);
  return [...ALPHABET].filter(ch => !seen.has(ch) && !room.secret.includes(ch));
}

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
  ask({ room, seat, cards, letter }) {
    if (![...ALPHABET].includes(letter)) return { error: 'Выберите букву' }; // ровно одну: про «ст» ответ сказал бы лишнее
    if (seenLetters(room, seat).has(letter)) return { error: 'Эта буква уже известна' };
    const yes = room.secret.includes(letter);
    (yes ? cards.has : cards.gone).push(letter);
    return { letter, yes };
  },
  // Остаются буквы слова и немного лишних: какие из них лишние, игрок не знает.
  // В начале раунда карта решала бы его сразу, поэтому сначала нужна хотя бы одна попытка
  only({ room, seat, cards, random }) {
    if (!guessesOf(room, seat).length) return { error: 'Сначала введите слово' };
    const spare = spareLetters(room, seat), own = new Set(room.secret), extra = room.secret.length + SIEVE_EXTRA - own.size;
    if (spare.length <= extra) return { error: 'Лишних букв почти нет' };
    while (spare.length > extra) cards.gone.push(...spare.splice(Math.floor(random() * spare.length), 1));
    // По алфавиту: порядок букв в слове подсказывать нельзя
    return { letters: [...ALPHABET].filter(ch => own.has(ch) || spare.includes(ch)) };
  },
  // Последних попыток как не бывало, но всё, что они открыли, игрок помнит
  rewind({ room, seat, cards }) {
    const rows = guessesOf(room, seat).splice(-REWIND_ROWS), has = new Set(cards.has), gone = new Set(cards.gone);
    if (!rows.length) return { error: 'Перематывать пока нечего' };
    for (const { guess, result } of rows) {
      result.forEach((mark, i) => {
        if (mark === 'correct') cards.letters[i] = guess[i];
        else if (mark === 'present') has.add(guess[i]);
        else if (!room.secret.includes(guess[i])) gone.add(guess[i]);
      });
    }
    cards.has = [...has];
    cards.gone = [...gone];
    return { rows: rows.length };
  }
};
const HELPS = ['letter', 'xray', 'broom', 'ask', 'only', 'rewind']; // о них узнают все

/* ---------- Карты, которые касаются других ----------
   Возвращают { error } или { result, event }, как playCard */

const rested = (seat, now) => now - seat.cards.hitAt >= HIT_PAUSE_MS;

function hit(victim, kind, now) {
  const { cards } = victim;
  cards.hitAt = now;
  if (CURSES.includes(kind)) cards.curses = [...new Set([...(cards.curses || []), kind])];
  addCharge(cards, HIT);
}

// Дебаф долетел до соперника. Бумеранг срабатывает раньше щита
function strike(room, seat, target, kind, from, now) {
  const { cards } = target, event = { kind, from, to: target.id, outcome: 'hit', victim: target.id };
  if (cards.bounce) {
    cards.bounce = false;
    Object.assign(event, { outcome: 'returned', victim: seat.id });
  } else if (cards.shield) {
    cards.shield = false;
    Object.assign(event, { outcome: 'blocked', victim: null });
  }
  if (event.victim) hit(event.victim === seat.id ? seat : target, kind, now);
  const { victim, ...told } = event; // в ленте не пишем: под чужим именем это выдало бы бросавшего
  tell(room, told);
  return event;
}

function throwDebuff({ room, seat, target, kind, now }) {
  if (!isGuessing(room, target)) return { error: 'Соперник сейчас не угадывает' };
  if (!rested(target, now)) return { error: 'Сопернику и так несладко' };
  const event = strike(room, seat, target, kind, signature(room, seat, target, kind), now);
  return { result: { kind, outcome: event.outcome }, event };
}

// Бьёт сразу по всем соперникам; щит и бумеранг у каждого свои
function throwAtAll({ room, seat, kind, now }) {
  const ready = room.seats.filter(s => s !== seat && s.cards && isGuessing(room, s) && rested(s, now));
  if (!ready.length) return { error: 'Сейчас никого не достать' };
  const targets = kind === 'hole' ? ready.filter(s => guessesOf(room, s).length) : ready;
  if (!targets.length) return { error: 'Засасывать пока нечего' };
  // Чужим именем не подписываем: не задело только бросившего, и он был бы виден сразу. Подпись ждёт следующей карты
  const from = seat.id;
  return { result: { kind }, event: { kind, from, to: null, hits: targets.map(s => strike(room, seat, s, kind, from, now)) } };
}

const PLAYS = {
  cat: throwAtAll,
  hole: throwAtAll,

  steal({ room, seat, target, cards, kind, random }) {
    if (!target.cards.hand.length) return { error: 'У соперника нет карт' };
    const loot = pick(target.cards.hand, random);
    target.cards.hand = target.cards.hand.filter(c => c !== loot);
    give(room, cards, loot.kind);
    const event = { kind, from: signature(room, seat, target, kind), to: target.id, outcome: 'stolen' };
    tell(room, event);
    return { result: { kind, loot: loot.kind }, event };
  },

  // Следующая карта, брошенная в других, прилетит от чужого имени
  mask({ cards, target, kind }) {
    if (cards.mask) return { error: 'Вы уже прикинулись другим' };
    cards.mask = target.id;
    return { result: { kind }, event: null };
  },

  // Доски меняются вместе с попытками, а подсказки от карт остаются у хозяев
  swap({ room, seat, target, kind }) {
    if (!isGuessing(room, seat)) return { error: 'Сейчас вы не угадываете' };
    if (!isGuessing(room, target)) return { error: 'Соперник уже закончил' };
    if (!seat.guesses.length && !target.guesses.length) return { error: 'Меняться пока нечем' };
    if (room.maxTries - seat.guesses.length < 2) return { error: 'Нужны хотя бы две попытки' };
    [seat.guesses, target.guesses] = [target.guesses, seat.guesses];
    for (const { cards } of [seat, target]) cards.swaps = (cards.swaps || 0) + 1; // по счётчику клиент узнаёт, что доска чужая
    const event = { kind, from: seat.id, to: target.id, outcome: 'swapped' };
    tell(room, event);
    return { result: { kind }, event };
  },

  // Пополам: или буква, или обычный дебаф всем, кто угадывает, и самому хозяину. Щиты тут не помогут
  dice(play) {
    const { room, seat, kind, now, random } = play, event = { kind, from: seat.id, to: null };
    if (!isGuessing(room, seat)) return { error: 'Сейчас вы не угадываете' };
    if (random() < .5) {
      const opened = EFFECTS.letter(play);
      if (opened.error) return opened;
      Object.assign(event, { outcome: 'lucky' });
      tell(room, event);
      return { result: { kind, ...opened }, event };
    }
    const what = pick(DEBUFF_TIERS[0], random);
    const victims = room.seats.filter(s => s.cards && isGuessing(room, s) && (s === seat || rested(s, now)));
    for (const s of victims) hit(s, what, now);
    Object.assign(event, { outcome: 'unlucky', what, ...(victims.length === 1 && { alone: true }) });
    tell(room, event);
    return { result: { kind }, event: { ...event, victims: victims.map(s => s.id) } };
  },

  // Слово, набранное у себя, становится попыткой соперника. Саму попытку засчитывает сервер: он знает словарь
  gift(play) {
    const { room, seat, target, word } = play;
    if (!isGuessing(room, seat)) return { error: 'Сейчас вы не угадываете' };
    if (!word) return { error: 'Наберите слово из словаря' };
    if (isGuessing(room, target) && room.maxTries - target.guesses.length < GIFT_TRIES) return { error: 'У соперника мало попыток' };
    const done = throwDebuff(play);
    if (done.error || !done.event.victim) return done;
    return { ...done, gift: { to: done.event.victim, word } };
  }
};

/* Разыгрывает карту. Возвращает { error } или { result, event, gift }:
   result — ответ самому игроку, event — что увидят все: { kind, from, to, outcome, victim }.
   outcome: hit — попал, blocked — щит, returned — вернулось бросившему, stolen — карту украли,
   swapped — доски поменялись, lucky и unlucky — как легла «Авось». victim — кому досталось.
   Если карта бьёт по всем, to пустой, а в hits лежит по записи на каждого.
   gift — кому и какое слово засчитать попыткой */
export function playCard(room, seat, cardId, targetId, { now = Date.now(), random = Math.random, word = null, letter = null } = {}) {
  if (!room.cards || !seat.cards) return { error: 'В этой комнате без карт' };
  if (room.state !== 'playing') return { error: 'Раунд не идёт' };
  const cards = seat.cards, card = cards.hand.find(c => c.id === cardId);
  if (!card) return { error: 'Такой карты нет' };
  const { kind } = card, play = { room, seat, cards, kind, now, random, word, letter };
  let done;
  if (EFFECTS[kind]) {
    if (!isGuessing(room, seat)) return { error: 'Сейчас вы не угадываете' };
    const result = EFFECTS[kind](play);
    if (!result.error && HELPS.includes(kind)) tell(room, { kind, from: seat.id, to: null, outcome: 'help' });
    done = result.error ? result : { result: { kind, ...result }, event: null };
  } else {
    if (!NO_AIM.includes(kind)) {
      play.target = room.seats.find(s => s.id === targetId && !s.left);
      if (!play.target || play.target === seat || !play.target.cards) return { error: 'Выберите соперника' };
    }
    done = (PLAYS[kind] || throwDebuff)(play);
  }
  if (!done.error) cards.hand = cards.hand.filter(c => c !== card);
  return done;
}

// Для своего снимка состояния: чужую руку, заряд и щит не показываем
export function viewCards(seat) {
  if (!seat || !seat.cards) return null;
  const { hand, charge, drop, shield, bounce, mask = null, swaps = 0, letters, has, gone, curses = [] } = seat.cards;
  return { hand, charge: Math.min(CHARGE_MAX, charge), drop, shield, bounce, mask, swaps, letters, has, gone, curses };
}
export const countCards = seat => seat && seat.cards ? seat.cards.hand.length : 0;
