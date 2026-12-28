# Third-party material

The MIT licence in [LICENSE](LICENSE) covers the code written by the authors of «Вордли». Everything below was made by other people and keeps its own licence.

## Word lists: CC BY-SA 3.0

Files: `words.js`, `words_clean.js`, `Russian_clean.js`, `Russian_clean_clean.js`, `server/Russian_clean.js`

Made from the morphological dictionary of [OpenCorpora](https://opencorpora.org), which is based on the dictionary of the AOT project, through the package [pymorphy3-dicts-ru](https://pypi.org/project/pymorphy3-dicts-ru/).

Changes: only nouns in the nominative singular with 4 to 7 letters were kept, «ё» was replaced by «е», some words were removed, and the answer words were sorted by difficulty.

These files are distributed under the same licence: [Creative Commons Attribution-ShareAlike 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

The answer words and their difficulty were chosen with this book: О. Н. Ляшевская, С. А. Шаров. Частотный словарь современного русского языка (на материалах Национального корпуса русского языка). М.: Азбуковник, 2009. <http://dict.ruslang.ru/freq.php>

## Rubik font: SIL Open Font License 1.1

Files: `fonts/rubik-cyrillic.woff2`, `fonts/rubik-latin.woff2`

Copyright 2015 The Rubik Project Authors (<https://github.com/googlefonts/rubik>). Licence text: [fonts/OFL.txt](fonts/OFL.txt).

## Socket.IO client 4.7.5: MIT

File: `socket.io.min.js`

Copyright (c) 2014-2024 Guillermo Rauch

## Icons: ISC and MIT

The signs copy, link, check, arrow down, plus, inbox and party popper in `index.html` and `fun/fun.js` come from [Lucide](https://lucide.dev).

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

## Small pieces of code

- `fun/draw.js`: easing functions, Copyright (c) 2001 Robert Penner (MIT or BSD-3-Clause); random numbers `mulberry32` by Tommy Ettinger (CC0).
- `fun/film/shaders.js`: “Hash without Sine”, Copyright (c) 2014 David Hoskins (MIT); tone curve by Krzysztof Narkowicz (CC0 or MIT).
- `fun/film/sculpt.js`: distance functions by [Inigo Quilez](https://iquilezles.org/articles/) (MIT); distance transform after tiny-sdf, Copyright (c) 2016-2024 Mapbox, Inc. (BSD-2-Clause).

## Voices and sound recordings

Voices in `fun/voice/` were generated with Qwen3-TTS (Apache-2.0, https://github.com/QwenLM/Qwen3-TTS); the model itself is not distributed. A few recordings come from Wikimedia Commons:

- [Burp](https://commons.wikimedia.org/wiki/File:Burp.ogg), public domain
- [Applause ii](https://commons.wikimedia.org/wiki/File:Applause_ii.ogg), public domain
- [Clapping hurray (cropped)](https://commons.wikimedia.org/wiki/File:Clapping_hurray_(cropped).oga), public domain
- [applause-2](https://commons.wikimedia.org/wiki/File:277021_sandermotions_applause-2.wav) by sandermotions, CC0
- [Cri Wilhelm](https://commons.wikimedia.org/wiki/File:Cri_Wilhelm_(Joseph_SARDIN).wav) by Joseph Sardin, CC0
- [ahhh](https://commons.wikimedia.org/wiki/File:UncleSigmund_-_ahhh_(cc0)_(freesound).mp3) by UncleSigmund, CC0

## Licence texts

### MIT

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### ISC

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

### BSD-2-Clause

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
