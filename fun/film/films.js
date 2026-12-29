/* Все мультики */
import { strike, gutter } from "./alley.js";
import { dance, heist, rocket, bomb } from "./wins.js";
import { arrest, champion, neon80, kaiju, knockout } from "./triumph.js";
import { funeral, wasted, shades } from "./fails.js";
import { meteor, ufo, toilet } from "./doom.js";
import { sword, football, hero } from "./legends.js";
import { duel, titanic, tower } from "./flops.js";
import { sixseven } from "./sixseven.js";
import { chef, magic, rodeo, dentist, elevator, domino } from "./fresh.js";
import { SCORE } from "./score.js";
import { COMMENT } from "./comment.js";

export const FILMS = { strike, dance, heist, rocket, bomb, arrest, champion, neon: neon80, kaiju, knockout, sword, football, hero, sixseven, gutter, funeral, wasted, shades, meteor, ufo, toilet, duel, titanic, tower, chef, magic, rodeo, dentist, elevator, domino };

// К основным звукам добавляются шутки и комментатор
for (const id in FILMS) FILMS[id].cues = [...FILMS[id].cues, ...SCORE[id] || [], ...COMMENT[id].map(([t, text]) => [t, s => s.talk(text)])].sort((a, b) => a[0] - b[0]);
