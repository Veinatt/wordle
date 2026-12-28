import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

// Клиентский evaluate.js лежит уровнем выше; при выкладке одной папки server/ его рядом нет
const path = new URL('../evaluate.js', import.meta.url);
const skip = existsSync(path) ? false : 'нет клиентских файлов';
const { fits, evaluate } = skip ? {} : createRequire(import.meta.url)('../evaluate.js');
const known = (secret, ...guesses) => ({ guesses: guesses.map(guess => ({ guess, result: evaluate(guess, secret) })) });

test('подходящее слово не спорит с открытыми цветами', { skip }, () => {
  const k = known('весна', 'земля');
  assert.equal(fits('весна', k), true);
  assert.equal(fits('лента', k), false); // «л» в слове нет
  assert.equal(fits('океан', k), false); // «е» стоит на втором месте
});

test('уже названное слово не предлагается', { skip }, () => {
  assert.equal(fits('земля', known('весна', 'земля')), false);
});

test('повторы букв считаются как в самой игре', { skip }, () => {
  const k = known('колос', 'особа');
  assert.equal(fits('колос', k), true);
  assert.equal(fits('послы', k), false); // «о» только одна
});

test('подсказки: место, наличие и лишние буквы', { skip }, () => {
  assert.equal(fits('весна', {}), true);
  assert.equal(fits('весна', { letters: { 0: 'в' }, has: ['а'], gone: ['к'] }), true);
  assert.equal(fits('весна', { letters: { 0: 'с' } }), false);
  assert.equal(fits('весна', { has: ['к'] }), false);
  assert.equal(fits('весна', { gone: ['а'] }), false);
});
