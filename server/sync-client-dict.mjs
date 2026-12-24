import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VALID_WORDS, ANSWER_WORDS } from './Russian_clean.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const wordsPath = path.join(root, 'words.js');
const current = fs.readFileSync(wordsPath, 'utf8');
const tiersMatch = current.match(/window\.WORDLE_ANSWERS_TIERS = (\{[\s\S]*\});/);
const oldTiers = tiersMatch ? JSON.parse(tiersMatch[1]) : {};
const answerSet = new Set(ANSWER_WORDS);

const tiers = {};
for (const len of [4, 5, 6, 7]) {
  const answers = ANSWER_WORDS.filter(w => w.length === len);
  const prev = oldTiers[String(len)] || { easy: [], medium: [], hard: [] };
  const used = new Set();
  const next = { easy: [], medium: [], hard: [] };
  for (const level of ['easy', 'medium', 'hard']) {
    for (const word of prev[level] || []) {
      if (answerSet.has(word) && word.length === len && !used.has(word)) {
        next[level].push(word);
        used.add(word);
      }
    }
  }
  for (const word of answers) {
    if (!used.has(word)) next.medium.push(word);
  }
  next.easy.sort();
  next.medium.sort();
  next.hard.sort();
  tiers[String(len)] = next;
}

const body = [
  'window.WORDLE_WORDS = `',
  ...VALID_WORDS,
  '`.trim().split(/\\s+/);',
  '',
  'window.WORDLE_ANSWERS = `',
  ...ANSWER_WORDS,
  '`.trim().split(/\\s+/);',
  '',
  'window.WORDLE_ANSWERS_TIERS = ' + JSON.stringify(tiers) + ';',
  ''
].join('\n');

fs.writeFileSync(wordsPath, body);
console.log(`words.js: valid ${VALID_WORDS.length}, answers ${ANSWER_WORDS.length}`);
