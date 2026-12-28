/* =========================================================================
   Звуки угара. Всё синтезируется в браузере, файлов нет.
   Мелодии свои или давно общие: «Коробейники» и похоронный марш Шопена.
   ========================================================================= */
(function () {
    "use strict";

    const KEY = "wordle-fun-sound-v1";
    let ctx = null, master = null, bus = null, drive = null, hall = null, echo = null, noiseBuf = null, test = false;
    let on = true;
    try {
        on = localStorage.getItem(KEY) !== "0";
    } catch (e) {}

    const gain = v => {
        const g = ctx.createGain();
        g.gain.value = v;
        return g;
    };

    function ready() {
        if (test) return true;
        if (!on) return false;
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            wire(new AC());
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx.state === "running";
    }

    // Звук → общая шина → компрессор → колонки. Параллельно — эхо зала
    function wire(context) {
        ctx = context;
        const comp = ctx.createDynamicsCompressor(), rate = ctx.sampleRate;
        comp.threshold.value = -14;
        comp.ratio.value = 8;
        master = gain(.5);
        master.connect(comp).connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, rate * 2, rate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // Зал — затухающий шум: запись отзвука не нужна
        const len = Math.floor(rate * 1.4), tail = ctx.createBuffer(2, len, rate);
        for (let c = 0; c < 2; c++) {
            const t = tail.getChannelData(c);
            for (let i = 0; i < len; i++) t[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
        }
        hall = ctx.createConvolver();
        hall.buffer = tail;
        hall.connect(gain(.9)).connect(master);
        newBus();
    }

    const CURVE = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 5));
    function newBus() {
        bus = gain(1);
        bus.connect(master);
        echo = gain(1);
        echo.connect(hall);
        // Гитарный усилитель: перегруз и глухая колонка
        drive = gain(1.6);
        const amp = ctx.createWaveShaper(), box = ctx.createBiquadFilter(), low = ctx.createBiquadFilter();
        amp.curve = CURVE;
        box.frequency.value = 3600;
        low.type = "highpass";
        low.frequency.value = 70;
        drive.connect(amp).connect(box).connect(low).connect(gain(.24)).connect(bus);
    }

    // Браузер разрешает звук только после первого нажатия
    ["pointerdown", "keydown"].forEach(type => window.addEventListener(type, () => ready(), {
        capture: true
    }));

    const rnd = (a, b) => a + Math.random() * (b - a);
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    const list = f => Array.isArray(f) ? f : [[0, f]];

    // Ведёт параметр по точкам [[время, значение], …]
    function glide(param, points, t) {
        param.setValueAtTime(points[0][1], t);
        points.slice(1).forEach(([dt, v]) => param.exponentialRampToValueAtTime(Math.max(1, v), t + dt));
    }

    function lfo(param, [rate, depth], t, dur, type = "sine") {
        const osc = ctx.createOscillator(), amount = gain(depth);
        osc.type = type;
        osc.frequency.value = rate;
        osc.connect(amount).connect(param);
        osc.start(t);
        osc.stop(t + dur + .05);
    }

    /* Громкость во времени и выход. hold — доля длины, которую звук держится ровно,
       wet — сколько уходит в эхо, dirty — через гитарный усилитель, trem — дрожь громкости */
    function env(t, dur, o) {
        const g = ctx.createGain(), vol = o.vol || .3, attack = Math.min(o.attack || .006, dur * .9);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + attack);
        if (o.hold) g.gain.setValueAtTime(vol, t + Math.max(attack, dur * o.hold));
        g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        g.connect(o.dirty ? drive : bus);
        if (o.wet) g.connect(gain(o.wet)).connect(echo);
        if (!o.trem) return g;
        const shake = gain(1 - o.trem[1] / 2);
        lfo(shake.gain, [o.trem[0], o.trem[1] / 2], t, dur, o.trem[2]);
        shake.connect(g);
        return shake;
    }

    function filter(type, points, q, t) {
        const flt = ctx.createBiquadFilter();
        flt.type = type;
        flt.Q.value = q;
        glide(flt.frequency, points, t);
        return flt;
    }

    // f — частота или точки [[время, частота], …]; filter — так же
    function tone(f, dur, o = {}) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0), osc = ctx.createOscillator();
        osc.type = o.type || "sine";
        osc.detune.value = o.detune || 0;
        glide(osc.frequency, list(f), t);
        let out = env(t, dur, o);
        if (o.filter) {
            const flt = filter(o.filterType || "lowpass", list(o.filter), o.q || 1, t);
            flt.connect(out);
            out = flt;
        }
        if (o.vib) lfo(osc.frequency, o.vib, t, dur);
        osc.connect(out);
        osc.start(t);
        osc.stop(t + dur + .02);
    }

    function noise(dur, o = {}) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0), src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const points = o.path || [[0, o.from || 1000], [dur, o.to || o.from || 1000]];
        src.connect(filter(o.type || "lowpass", points, o.q || .7, t)).connect(env(t, dur, o));
        src.start(t, Math.random());
        src.stop(t + dur + .02);
    }

    /* Голос: пила через две форманты. from и to — гласные, rough — хрип [частота, сила] */
    const A = [760, 1250], O = [480, 880], U = [320, 720], I = [310, 2300], E = [560, 1850];
    function voice(f, dur, o = {}) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0), osc = ctx.createOscillator(), out = env(t, dur, { attack: .03, trem: o.rough, ...o });
        osc.type = "sawtooth";
        glide(osc.frequency, list(f), t);
        if (o.vib) lfo(osc.frequency, o.vib, t, dur);
        const a = o.from || A, b = o.to || a;
        a.forEach((v, i) => osc.connect(filter("bandpass", [[0, v], [dur, b[i]]], 4.5, t)).connect(gain(i ? 1.1 : 1.9)).connect(out));
        osc.start(t);
        osc.stop(t + dur + .02);
    }

    /* «Сикс севен» по звукам: шипение, «и», щелчок «к», шипение, «се», «в», долгое «е», «н». f — высота, len — длина «е» */
    function six(at, f, len, o = {}) {
        const vol = (o.vol || .5) * .85, wet = .25;
        const hiss = (a, d) => noise(d, { at: at + a, type: "bandpass", from: 6400, to: 5400, q: .9, vol: vol * .6, attack: .03, hold: .6, wet: .08 });
        const say = (a, d, pts, from, to, x) => voice(pts, d, { at: at + a, from, to, vol, hold: .75, attack: .02, wet, rough: o.rough, dirty: o.dirty, ...x });
        hiss(0, .15);
        say(.12, .18, [[0, f * .95], [.18, f * 1.15]], I, I);
        noise(.03, { at: at + .34, type: "bandpass", from: 2500, q: 1.5, vol: vol * 1.1 });
        hiss(.36, .15);
        hiss(.56, .13);
        say(.66, .13, [[0, f * 1.05], [.13, f * 1.12]], E, E);
        say(.78, .07, [[0, f], [.07, f * 1.1]], [300, 900], [320, 1200], { vol: vol * .5 });
        say(.84, len, [[0, f * 1.15], [Math.min(.3, len * .4), f * 1.55], [len * .8, f * 1.7], [len, f * 1.35]], E, E, { vib: [7, f * .045], hold: .92 });
        say(.84 + len * .94, .34, [[0, f * 1.36], [.34, f * 1.05]], [270, 1500], [250, 1300], { vol: vol * .6 });
    }

    /* ---- Речь: русский текст по слогам, как говорят герои мультиков. «аааа» — тянуть, «-» — пауза, «!» — выше к концу ----
       f — высота голоса, o: speed, vol, rough, bend — куда уходит тон к концу, sing — ноты по слогам */
    const VOWEL = { "а": A, "о": O, "у": U, "и": I, "э": E, "ы": [320, 1500], "е": E, "ё": O, "ю": U, "я": A };
    const BURST = { "п": 700, "т": 3400, "к": 1900, "б": 500, "д": 2600, "г": 1500, "ц": 4200, "ч": 3200 }, HISS = { "с": 6200, "ш": 3000, "х": 1500, "ф": 4200, "щ": 3800, "з": 5200, "ж": 2600 };
    function talk(text, f, o = {}) {
        const vol = o.vol || .5, sp = o.speed || 1, words = text.toLowerCase(), sung = o.sing, n = (words.match(/([аоуиэыеёюя])\1*/g) || []).length;
        let at = o.at || 0, k = 0, last = null;
        for (let i = 0; i < words.length; i++) {
            const c = words[i];
            if (VOWEL[c]) {
                let len = 1;
                while (words[i + 1] === c) {
                    len++;
                    i++;
                }
                const to = VOWEL[c], from = "еёюя".includes(c) ? I : last || to, d = (.10 + .09 * (len - 1)) / sp, u = n > 1 ? k / (n - 1) : 1;
                const pitch = sung ? f * Math.pow(2, sung[k % sung.length] / 12) : f * (1 + (o.bend || 0) * u) * rnd(.94, 1.07), up = words[i + 1] === "!" ? 1.3 : .9;
                voice([[0, pitch * .92], [d * .3, pitch * 1.08], [d + .05, pitch * (sung ? 1 : up)]], d + .06, { at, from, to, vol, hold: .75, attack: .012, rough: o.rough, dirty: o.dirty, wet: o.wet ?? .12, vib: len > 2 ? [6.5, pitch * .035] : null });
                at += d;
                last = to;
                k++;
            } else if (BURST[c]) {
                at += .025 / sp;
                noise(.03, { at, type: "bandpass", from: BURST[c] * (f > 250 ? 1.25 : 1), q: 1.6, vol: vol * 1.3, wet: .05 });
                at += .022 / sp;
                last = null;
            } else if (HISS[c]) {
                noise(.10 / sp, { at, type: "bandpass", from: HISS[c], q: 1.1, vol: vol * .7, attack: .02, hold: .5, wet: .05 });
                at += .08 / sp;
                last = null;
            } else if ("мнлрвй".includes(c)) {
                const m = c === "й" ? I : c === "л" ? [380, 1100] : [260, 1000];
                voice([[0, f * .96], [.07, f]], .085, { at, from: m, to: m, vol: vol * .6, hold: .7, attack: .01, rough: c === "р" ? [28, .9] : null, wet: .08 });
                at += .06 / sp;
                last = c === "й" ? I : null;
            } else if (c === "-" || c === " ") {
                at += .09 / sp;
                last = null;
            }
        }
        return at;
    }

    /* ---- Маленький оркестр. Шаг дорожки — шестнадцатая ---- */
    function track(len, bpm, pattern, fn, at = 0) {
        const step = 15 / bpm;
        for (let i = 0; i * step < len - .02; i++) {
            const v = pattern[i % pattern.length];
            if (v !== "." && v !== null) fn(at + i * step, v, i);
        }
    }
    const _ = null;
    const kick = (at, vol = .55) => {
        tone([[0, 165], [.05, 70], [.16, 42]], .24, { at, vol });
        noise(.02, { at, type: "highpass", from: 1500, vol: vol * .25 });
    };
    const snare = (at, vol = .3, len = .16) => {
        noise(len, { at, type: "bandpass", from: 2100, q: .5, vol, wet: .15 });
        tone([[0, 230], [.07, 160]], .1, { at, type: "triangle", vol: vol * .7 });
    };
    const hat = (at, vol = .09, len = .045) => noise(len, { at, type: "highpass", from: 7500, vol });
    const cymbal = (at, vol = .22) => noise(1.3, { at, type: "highpass", from: 4600, vol, wet: .2 });
    const drum = (at, vol = .8, f = 82) => { // большой барабан
        tone([[0, f * 1.5], [.08, f], [.5, f * .62]], .6, { at, vol, wet: .35 });
        noise(.09, { at, from: 900, to: 160, vol: vol * .6, wet: .2 });
    };
    // Гитарный аккорд: тоника, квинта, октава. mute — глушёный удар
    const guitar = (at, n, dur, mute) => [0, 7, 12].forEach((k, i) => tone(midi(n + k), dur, {
        at, type: "sawtooth", dirty: true, detune: i * 6 - 6, vol: mute ? .28 : .24, hold: mute ? 0 : .7, filter: mute ? [[0, 1500], [dur, 300]] : 3200
    }));
    const brass = (at, n, dur, vol = .12) => [-5, 6].forEach(detune => tone(midi(n), dur, {
        at, type: "sawtooth", detune, vol, hold: .65, attack: .03, q: 1.4, filter: [[0, 420], [.09, 2600], [dur, 1100]], wet: .3
    }));
    const strings = (at, notes, dur, vol = .05, attack = .2) => notes.forEach(n => [-8, 7].forEach(detune => tone(midi(n), dur, {
        at, type: "sawtooth", detune, vol, hold: .7, attack, filter: 1500, wet: .35
    })));
    const pluck = (at, n, vol = .14, dur = .28) => tone(midi(n), dur, { at, type: "triangle", vol, filter: [[0, 3800], [dur, 500]], wet: .18 });
    const bassline = (at, n, dur, vol = .3) => tone(midi(n), dur, { at, type: "sawtooth", vol, hold: .5, q: 5, filter: [[0, 900], [dur, 190]] });

    // Мелодия: [[нота, доли], …]; бас и барабаны добавляются сами
    function tune(notes, bpm, o = {}) {
        const beat = 60 / bpm;
        let at = o.at || 0;
        const start = at;
        notes.forEach(([n, len]) => {
            if (n) (o.play || ((t, k, d) => tone(midi(k), Math.max(.07, d * .92), { at: t, type: "square", vol: .1, filter: 2600 })))(at, n, len * beat);
            at += len * beat;
        });
        if (o.bass) track(at - start, bpm, "x.h.", (t, v, i) => {
            if (v === "h") return hat(t, .1);
            kick(t, .4);
            tone(midi(o.bass[i / 4 % o.bass.length]), beat * .45, { at: t, type: "triangle", vol: .28 });
        }, start);
    }

    const S = {
        /* ---- Игра ---- */
        key: () => tone([[0, rnd(320, 380)], [.04, 200]], .05, { type: "triangle", vol: .1 }),
        back: () => tone([[0, 240], [.06, 130]], .07, { type: "triangle", vol: .12 }),
        ding: (step = 3) => {
            const f = midi(72 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, step)]);
            tone(f, .4, { vol: .22 });
            tone(f * 2, .25, { vol: .08, at: .02 });
        },
        // Вылетели редкие карты (1) или легендарные (2)
        rare: tier => {
            (tier > 1 ? [72, 76, 79, 84, 88] : [76, 79, 84]).forEach((n, i) => tone(midi(n), .5, { at: .12 + i * .07, vol: .13, wet: .25 }));
            if (tier < 2) return;
            strings(.1, [48, 60, 64, 67], 1.9, .05, .25);
            cymbal(.1, .13);
        },
        meh: () => tone([[0, 392], [.1, 440]], .18, { type: "triangle", vol: .2 }),
        bonk: () => {
            tone([[0, 210], [.07, 90]], .11, { type: "square", vol: .1, filter: 700 });
            tone([[0, 620], [.05, 380]], .09, { type: "triangle", vol: .16 });
        },
        click: () => {
            noise(.02, { type: "highpass", from: 3000, vol: .4 });
            tone([[0, 1500], [.02, 700]], .03, { type: "square", vol: .08 });
        },
        tick: high => tone(high ? 1500 : 1100, .05, { type: "square", vol: .12 }),
        beep: high => tone(high ? 1320 : 660, high ? .5 : .2, { type: "square", vol: .1, hold: .8, filter: 3000, wet: .15 }),

        /* ---- Удары и взрывы ---- */
        boom: (big = 1) => {
            const k = Math.min(1.5, big);
            noise(1.5 * k, { from: 2600, to: 40, vol: .9, wet: .4 });
            tone([[0, 130], [.5, 28]], .9 * k, { vol: .9 });
            noise(.12, { type: "highpass", from: 1800, vol: .5 });
            for (let i = 0; i < 7 * k; i++) noise(.05, { at: .25 + Math.random() * k, type: "bandpass", from: rnd(500, 2200), q: 5, vol: .16 }); // осколки
        },
        // Короткий удар, в «Жести» — на каждую букву
        hit: (vol = .5) => {
            tone([[0, 170], [.16, 40]], .22, { vol: vol * 1.5 });
            noise(.16, { from: 2400, to: 160, vol: vol * 1.4 });
        },
        thud: () => {
            tone([[0, 120], [.14, 40]], .22, { vol: .8 });
            noise(.16, { from: 700, to: 90, vol: .55 });
        },
        stomp: () => {
            drum(0, 1, 60);
            noise(.7, { from: 420, to: 60, vol: .8, wet: .4 });
            for (let i = 0; i < 8; i++) noise(.05, { at: .1 + Math.random() * .5, type: "bandpass", from: rnd(400, 1600), q: 6, vol: .22 });
        },
        punch: () => {
            noise(.09, { type: "bandpass", from: 1500, to: 500, q: .8, vol: 1 });
            tone([[0, 190], [.18, 32]], .34, { vol: 1, wet: .3 });
            noise(.5, { at: .04, from: 700, to: 60, vol: .5, wet: .5 });
        },
        bass: () => tone([[0, 95], [.25, 46], [1.5, 26]], 1.6, { vol: .7, hold: .15 }), // проваливается пол
        slow: (k = 1) => { // время замедляется
            tone([[0, 260], [k, 38]], k * 1.1, { type: "triangle", vol: .4, wet: .5 });
            noise(k * 1.1, { from: 2400, to: 120, vol: .4, wet: .5 });
        },
        crash: () => {
            for (let i = 0; i < 18; i++) {
                const at = Math.pow(Math.random(), 2) * .9;
                noise(.08, { at, type: "bandpass", from: rnd(700, 2400), q: 6, vol: rnd(.8, 1.8), wet: .3 });
                tone(rnd(480, 1300), .09, { at, type: "triangle", vol: .26 });
            }
        },
        clatter: () => {
            for (let i = 0; i < 9; i++) {
                const at = i * .055 + Math.random() * .04, v = 1 - i * .09;
                noise(.06, { at, type: "bandpass", from: rnd(1100, 3000), q: 5, vol: 1.1 * v, wet: .2 });
                tone(rnd(700, 1700), .1, { at, type: "triangle", vol: .26 * v });
            }
        },
        crumble: (dur = 1.2) => {
            noise(dur * 1.2, { from: 300, to: 60, vol: .7, attack: .08, wet: .3 });
            for (let i = 0; i < dur * 24; i++) noise(rnd(.04, .1), { at: Math.random() * dur, type: "bandpass", from: rnd(180, 1100), q: 3, vol: rnd(.4, 1.3) });
        },
        clunk: () => {
            noise(.07, { type: "bandpass", from: 900, q: 2, vol: 1.4 });
            tone([[0, 240], [.09, 150]], .18, { type: "triangle", vol: .8, wet: .3 });
            tone(415, .14, { type: "triangle", vol: .3 });
        },
        stamp: () => {
            S.thud();
            noise(.05, { type: "highpass", from: 1400, vol: .5 });
        },
        clink: () => [2093, 3322, 5274].forEach((f, i) => tone(f, .5 - i * .1, { vol: .13 - i * .03, wet: .3 })),
        bell: (n = 1) => { // гонг на ринге
            for (let i = 0; i < n; i++) [1, 2.01, 2.76, 5.4].forEach((k, j) => tone(640 * k, 1.1 - j * .2, { at: i * .2, vol: .2 / (j + 1), wet: .35 }));
        },
        pop: () => {
            tone([[0, 380], [.07, 1150]], .11, { vol: .6, hold: .4 });
            noise(.07, { type: "highpass", from: 1400, vol: .5, wet: .2 });
        },
        whoosh: () => noise(.5, { type: "bandpass", path: [[0, 300], [.2, rnd(1700, 2300)], [.5, 320]], q: 1.4, vol: .75, attack: .17 }),
        rumble: (dur = 2) => {
            noise(dur, { from: 60, to: 210, vol: .9, attack: dur * .6, hold: .8 });
            tone([[0, 32], [dur, 55]], dur, { vol: .5, attack: dur * .6, hold: .8, trem: [9, .6] });
        },
        roll: dur => {
            noise(dur, { from: 160, to: 420, vol: .6, attack: dur * .7 });
            for (let t = 0; t < dur; t += .13 - .06 * t / dur) tone(70, .05, { at: t, vol: .2 * t / dur + .05 });
        },
        thunder: () => {
            noise(2.6, { path: [[0, 1500], [.3, 380], [2.6, 60]], vol: 1.5, attack: .02, hold: .25, trem: [7, .5], wet: .5 });
            noise(.2, { type: "highpass", from: 1200, vol: .3 });
        },

        /* ---- Голоса ---- */
        roar: (k = 1) => { // рёв Рекса
            const d = 1.5 * k;
            voice([[0, 82], [.22, 168], [d * .6, 128], [d, 52]], d, { from: U, to: A, rough: [34, .85], vol: .62, hold: .6, attack: .09, dirty: true, wet: .5 });
            voice([[0, 121], [.22, 246], [d * .6, 190], [d, 78]], d, { from: O, to: E, rough: [51, .8], vol: .6, hold: .55, attack: .12, wet: .5 });
            noise(d, { type: "bandpass", path: [[0, 300], [.3, 1500], [d, 260]], q: .9, vol: .7, hold: .5, attack: .1, trem: [31, .7], wet: .5 });
            tone([[0, 48], [d, 34]], d, { vol: .6, hold: .5, attack: .1 });
        },
        grunt: () => {
            const f = rnd(92, 118);
            voice([[0, f], [.08, f * 1.35], [.34, f * .8]], .38, { from: O, to: U, rough: [40, .6], vol: 1.4, hold: .4 });
            noise(.26, { type: "bandpass", from: 700, to: 300, q: 1.2, vol: .4 });
        },
        wow: () => voice([[0, 170], [.25, 430], [.75, 190]], .8, { from: U, to: A, vol: .55, wet: .2 }),
        hm: () => voice([[0, 128], [.12, 172], [.36, 140]], .4, { from: U, vol: .4, hold: .4 }),
        gasp: () => {
            noise(.45, { type: "bandpass", from: 700, to: 2600, q: 2, vol: .4, attack: .3 });
            voice([[0, 260], [.4, 420]], .42, { from: O, to: A, vol: .28, attack: .3 });
        },
        scream: () => {
            const k = rnd(.9, 1.15);
            voice([[0, 420 * k], [.16, 860 * k], [.7, 760 * k], [1.05, 480 * k]], 1.05, { from: O, to: A, vib: [11, 38], vol: .42, hold: .7, wet: .25 });
        },
        laugh: (n = 7, pitch = 1) => {
            for (let i = 0; i < n; i++) {
                const at = i * .15, f = (250 - i * 9) * pitch;
                noise(.05, { at, type: "bandpass", from: 1400, q: 1, vol: .12 });
                voice([[0, f * 1.2], [.11, f]], .13, { at: at + .03, vol: .55, attack: .015 });
            }
        },
        yeehaw: () => {
            voice([[0, 330], [.3, 760]], .36, { from: I, vol: .26, hold: .7, wet: .3 });
            voice([[0, 760], [.12, 620], [.6, 300]], .62, { at: .36, from: A, to: O, vol: .42, vib: [7, 16], hold: .5, wet: .3 });
        },
        // Учитель бубнит: слов не разобрать
        mumble: (dur = 1.4) => {
            for (let at = 0; at < dur; at += rnd(.17, .27)) {
                const f = rnd(100, 135);
                voice([[0, f], [.09, f * rnd(1.05, 1.3)], [.2, f * .9]], rnd(.15, .22), { at, from: Math.random() < .5 ? U : O, to: Math.random() < .5 ? A : O, vol: .8, hold: .5 });
            }
        },
        // Крик «СИКС СЕВЕЕЕН»: низкий хрип и звонкий голос вместе. len — сколько тянется «е»
        sixseven: (len = 2) => {
            six(0, 168, len, { vol: .95, rough: [33, .7], dirty: true });
            six(0, 336, len, { vol: .8 });
            six(.012, 341, len, { vol: .45 });
        },
        sixCrowd: (n = 5) => {
            for (let i = 0; i < n; i++) six(rnd(0, .07), rnd(190, 470), rnd(.55, .8), { vol: 1.7 / (n + 2) });
        },
        cry: (dur = 1.8) => {
            for (let t = 0, i = 0; t < dur; t += .42, i++) {
                const f = 470 - i * 22;
                voice([[0, f * .8], [.09, f], [.36, f * .66]], .4, { at: t, from: U, to: A, vib: [13, 26], vol: .5, wet: .25 });
                noise(.12, { at: t + .33, type: "bandpass", from: 900, to: 2000, q: 3, vol: .12 });
            }
        },
        cough: () => [0, .3].forEach(at => {
            noise(.13, { at, type: "bandpass", from: 1100, to: 500, q: 1.5, vol: .7 });
            voice([[0, 170], [.12, 90]], .14, { at, from: A, to: O, rough: [45, .7], vol: .5 });
        }),
        burp: () => voice([[0, 104], [.25, 82], [.5, 92], [.85, 58]], .9, { from: O, to: A, rough: [27, .9], vol: .95, hold: .6, attack: .04, wet: .3 }),
        fart: () => {
            let at = 0;
            const base = rnd(75, 115);
            while (at < .5) {
                const d = rnd(.02, .035);
                tone(base * rnd(.8, 1.15) * (1 - at * .6), d, { at, type: "sawtooth", vol: .42, filter: 420, q: 4 });
                at += d * .9;
            }
        },
        puff: () => {
            noise(.35, { type: "bandpass", from: 500, to: 180, vol: .4 });
            S.fart();
        },
        gulp: () => {
            tone([[0, 340], [.09, 120], [.2, 260]], .22, { vol: .55 });
            tone([[0, 180], [.1, 80]], .14, { at: .16, vol: .4 });
        },
        slurp: () => noise(.7, { type: "bandpass", path: [[0, 500], [.55, 2600], [.7, 3400]], q: 7, vol: 1.2, attack: .12, hold: .8, trem: [26, .8] }),
        chomp: () => {
            noise(.12, { type: "bandpass", from: 1500, to: 600, q: 1.2, vol: 1.5 });
            [.05, .1, .17].forEach(at => noise(.05, { at, type: "bandpass", from: rnd(1200, 2600), q: 3, vol: 1 }));
            tone([[0, 160], [.1, 55]], .16, { vol: .7 });
        },
        // Плёнка мотается назад
        rewind: () => {
            tone([[0, 300], [.2, 1500], [.8, 2300], [.95, 500]], 1, { type: "triangle", vol: .12, hold: .8, vib: [19, 160] });
            noise(1, { type: "bandpass", path: [[0, 900], [.3, 3200], [.85, 4200], [1, 700]], q: 1.4, vol: .3, hold: .8, trem: [26, .8, "square"] });
            tone([[0, 180], [.06, 90]], .09, { at: .98, type: "square", vol: .16 });
        },
        meow: (k = 1) => voice([[0, 430 * k], [.13, 760 * k], [.4, 690 * k], [.72, 390 * k]], .74, { from: [480, 2300], to: [640, 1150], vol: .5, wet: .15, vib: [6, 14] }),
        purr: (dur = 2) => noise(dur, { type: "bandpass", from: 210, q: 1.1, vol: .9, attack: .3, hold: .8, trem: [23, .95] }),
        snore: () => {
            noise(.9, { type: "bandpass", from: 160, to: 420, q: 3, vol: .3, attack: .6 });
            tone([[0, 1300], [.6, 500]], .6, { at: 1.1, vol: .05, attack: .1 });
        },
        cheer: (dur = 2) => {
            noise(dur, { type: "bandpass", from: 900, to: 1500, q: .6, vol: .35, attack: .25, hold: .4 });
            for (let i = 0; i < dur * 22; i++) noise(.03, { at: Math.random() * dur, type: "highpass", from: 1600, vol: .12 }); // хлопки
            for (let i = 0; i < 4; i++) tone([[0, rnd(1300, 1700)], [.3, rnd(2000, 2600)]], .4, { at: rnd(.1, dur * .6), vol: .04, wet: .3 });
        },
        crowd: (dur = 2.5) => {
            noise(dur, { type: "bandpass", from: 620, to: 900, q: .7, vol: .45, attack: .3, hold: .6, trem: [3, .3], wet: .3 });
            for (let i = 0; i < 7; i++) voice([[0, rnd(150, 260)], [.7, rnd(170, 300)]], rnd(.7, 1.2), { at: rnd(0, dur * .5), from: O, to: A, vol: .09, attack: .2, wet: .3 });
        },
        screamCrowd: (dur = 2) => {
            noise(dur, { type: "bandpass", from: 900, to: 1700, q: .7, vol: .28, attack: .15, hold: .5 });
            for (let i = 0; i < dur * 5; i++) {
                const f = rnd(420, 900);
                voice([[0, f], [.2, f * 1.35], [.7, f * .9]], .75, { at: Math.random() * dur * .8, from: A, to: E, vib: [rnd(8, 14), 30], vol: .16, wet: .25 });
            }
        },

        /* ---- Предметы ---- */
        boing: () => tone([[0, 160], [.08, 420], [.5, 180]], .55, { vol: .35, vib: [22, 60] }),
        whistleDown: (dur = 1) => tone([[0, 1700], [dur, 260]], dur, { vol: .2, attack: .05, hold: .8, vib: [7, 14], wet: .2 }),
        whistleUp: (dur = .5) => tone([[0, 380], [dur, 1500]], dur, { vol: .2, attack: .03 }),
        whistling: () => tune([[81, .5], [84, .5], [83, .25], [81, .25], [79, .5], [76, 1]], 150, {
            play: (at, n, d) => tone(midi(n), d * .95, { at, vol: .13, attack: .04, hold: .6, vib: [6, 9], wet: .25 })
        }),
        // Сдувается воздушный шарик
        balloon: dur => {
            let at = 0;
            while (at < dur) {
                const d = rnd(.03, .05), p = at / dur;
                tone([[0, (520 - 330 * p) * rnd(.85, 1.2)], [d, 180]], d, { at, type: "sawtooth", vol: .22, filter: 1400, q: 3 });
                at += d * .95;
            }
        },
        kettle: () => tone([[0, 700], [.5, 2100], [1.1, 2300]], 1.2, { type: "triangle", vol: .14, vib: [28, 70], attack: .1 }),
        cuckoo: () => [0, .55].forEach(at => {
            tone(784, .2, { at, vol: .24 });
            tone(622, .28, { at: at + .22, vol: .24 });
        }),
        creak: (dur = 1.2) => {
            for (let t = 0; t < dur; t += rnd(.022, .05) * (1.5 - t / dur)) {
                noise(.03, { at: t, type: "bandpass", from: 620 + 520 * Math.sin(t / dur * 3), q: 7, vol: 1.9, wet: .5 });
            }
        },
        paper: () => {
            for (let i = 0; i < 12; i++) noise(rnd(.02, .06), { at: i * .035 + Math.random() * .02, type: "highpass", from: rnd(2500, 5500), vol: rnd(.12, .4) });
        },
        shutter: () => [0, .09].forEach(at => noise(.06, { at, type: "bandpass", from: 2600, q: 1.4, vol: 1.1 })),
        drip: () => tone([[0, 620], [.07, 1750]], .13, { vol: .5, hold: .3, wet: 1.4 }),
        bubble: (dur = 1.2) => {
            for (let t = 0; t < dur; t += rnd(.05, .13)) {
                const f = rnd(260, 720);
                tone([[0, f], [.07, f * 2]], .09, { at: t, vol: .22, wet: .2 });
            }
        },
        flush: (dur = 3) => {
            noise(dur, { type: "bandpass", path: [[0, 500], [.4, 1400], [dur * .7, 700], [dur, 220]], q: .7, vol: .8, attack: .2, hold: .55, trem: [6, .4], wet: .4 });
            for (let t = dur * .5; t < dur; t += rnd(.07, .15)) tone([[0, rnd(140, 260)], [.09, rnd(300, 460)]], .12, { at: t, vol: .3, wet: .3 }); // бульканье
        },
        splash: () => {
            noise(.7, { type: "bandpass", path: [[0, 900], [.1, 2600], [.7, 500]], q: .6, vol: .8, wet: .3 });
            S.bubble(.6);
        },
        rain: dur => noise(dur, { type: "highpass", from: 2600, vol: .07, attack: .3, hold: .9 }),
        wind: (dur = 2) => [[1, 380], [1.9, 760]].forEach(([k, f]) => noise(dur, {
            type: "bandpass", path: [[0, f], [dur * .35, f * 1.7], [dur * .6, f * .9], [dur, f * 1.5]], q: 5, vol: .8 / k, attack: dur * .3, hold: .6
        })),
        fire: (dur = 2) => {
            noise(dur, { from: 380, to: 700, vol: .4, attack: .12, hold: .7, trem: [11, .5] });
            for (let i = 0; i < dur * 16; i++) noise(.02, { at: Math.random() * dur, type: "highpass", from: rnd(1800, 5000), vol: rnd(.08, .3) });
        },
        crickets: (dur = 2) => {
            for (let t = 0; t < dur; t += .5) [0, .05, .1, .15].forEach(d => tone(rnd(4300, 4500), .035, { at: t + d, vol: .08, hold: .5 }));
        },
        firework: () => {
            tone([[0, 400], [.35, 1500]], .36, { vol: .07 });
            noise(.7, { at: .38, from: 3200, to: 160, vol: .45, wet: .5 });
            for (let i = 0; i < 12; i++) noise(.02, { at: rnd(.6, 1.3), type: "highpass", from: 4000, vol: .12 });
        },

        /* ---- Техника ---- */
        siren: dur => {
            for (let t = 0; t < dur; t += .6) tone([[0, 620], [.3, 1050], [.6, 620]], .62, { at: t, type: "square", vol: .07, hold: .9, filter: 1700, wet: .2 });
        },
        alarm: (dur = 1) => {
            for (let t = 0; t < dur; t += .42) [0, 3].forEach(d => tone(midi(d + 69), .3, { at: t, type: "sawtooth", vol: .1, hold: .8, filter: 2200, wet: .2 }));
        },
        rocket: dur => {
            noise(dur, { from: 200, to: 1100, vol: .8, attack: .3, hold: .7, trem: [17, .3], wet: .2 });
            tone([[0, 45], [dur, 110]], dur, { type: "sawtooth", vol: .25, filter: 240, attack: .3, hold: .7 });
        },
        engine: (k = 1) => [0, 9].forEach(detune => tone([[0, 48 * k], [.18, 132 * k], [.5, 70 * k], [.9, 46 * k]], .95, {
            detune: detune * 9, type: "sawtooth", vol: .38, attack: .04, hold: .5, filter: [[0, 300], [.2, 1100], [.9, 260]], q: 2, trem: [24, .5]
        })),
        engineRun: (dur = 2) => {
            const gear = Math.max(.5, dur / 3), rev = [];
            for (let t = 0, i = 0; t < dur; t += gear, i++) rev.push([t + .01, 74 + i * 14], [Math.min(dur, t + gear - .02), 168 + i * 26]);
            [0, 60].forEach(detune => tone([[0, 60], ...rev], dur, { detune, type: "sawtooth", vol: .3, hold: .8, attack: .05, filter: 1100, q: 2, trem: [31, .35] }));
            noise(dur, { type: "bandpass", from: 500, to: 1100, vol: .14, hold: .7 });
        },
        skid: (dur = 1) => [1, 1.27].forEach(k => {
            tone([[0, 940 * k], [dur * .3, 1180 * k], [dur, 780 * k]], dur, { type: "sawtooth", vol: .07, hold: .7, attack: .04, vib: [37, 46], filter: 2600 });
            noise(dur, { type: "bandpass", from: 1500 * k, to: 1000 * k, q: 9, vol: .5, hold: .7, attack: .04 });
        }),
        pedal: (dur = 1.5) => {
            for (let t = 0, i = 0; t < dur; t += .17, i++) tone(i % 2 ? [[0, 1500], [.11, 1130]] : [[0, 1080], [.11, 1420]], .14, { at: t, type: "triangle", vol: .24, hold: .5, vib: [40, 40] });
        },
        heli: (dur = 2) => {
            noise(dur, { from: 520, vol: .85, attack: .25, hold: .7, trem: [12.5, .95, "sawtooth"] });
            tone(62, dur, { type: "sawtooth", vol: .24, filter: 260, attack: .25, hold: .7, trem: [12.5, .9, "sawtooth"] });
        },
        laser: (dur = 2) => {
            [55, 55.6, 110.4].forEach(f => tone([[0, f * 2.4], [.12, f], [dur, f * 1.1]], dur, { type: "sawtooth", dirty: true, vol: .3, hold: .85, attack: .03, wet: .3 }));
            noise(dur, { type: "bandpass", from: 2600, to: 3600, q: 1.2, vol: .3, hold: .85, trem: [43, .6], wet: .3 });
        },
        charge: (i = 0) => tone([[0, 160 * Math.pow(2, i / 5)], [.18, 190 * Math.pow(2, i / 5)]], .26, { type: "sawtooth", vol: .4, hold: .5, filter: 1800 + i * 300, trem: [40, .5], wet: .5 }),
        zap: () => {
            noise(.36, { type: "bandpass", from: 3200, to: 900, q: 1.5, vol: 1.2, hold: .3, trem: [60, .9, "square"] });
            tone([[0, 1800], [.3, 90]], .36, { type: "sawtooth", vol: .34, hold: .4, filter: 4000 });
        },
        glitch: () => {
            for (let t = 0; t < .7; t += .055) tone(rnd(90, 2400), .05, { at: t, type: "square", vol: .09, hold: .9 });
            noise(.7, { type: "bandpass", from: 2400, to: 300, q: 3, vol: .4, trem: [18, 1, "square"] });
        },
        theremin: (dur = 3) => tone([[0, 440], [dur * .2, 740], [dur * .45, 620], [dur * .7, 880], [dur, 420]], dur, { vol: .24, attack: .15, hold: .8, vib: [6.5, 22], wet: .5 }),
        beamUp: (dur = 2) => {
            [1, 1.5, 2.01].forEach(k => tone([[0, 180 * k], [dur, 760 * k]], dur, { type: "triangle", vol: .12, attack: .2, hold: .8, trem: [14, .8], wet: .4 }));
            noise(dur, { type: "bandpass", from: 1200, to: 5200, q: 4, vol: .22, attack: .3, hold: .8 });
        },

        /* ---- Музыка ---- */
        /* ---- Реплики и комические звуки мультиков ---- */
        rex: (text, o) => talk(text, 98, { rough: [36, .45], vol: .95, wet: .2, ...o }),
        man: (text, o) => talk(text, 205, { vol: .6, ...o }),
        // Плитки говорят хором, каждая своим голоском
        tiles: (text, o = {}) => [0, 4, 7, 11, 14].slice(0, o.n || 5).forEach((k, i) => talk(text, 390 * Math.pow(2, k / 12), { vol: .30, at: i * (o.spread ?? .045) + rnd(0, .02), ...o })),
        // Одна плитка подпрыгнула: нота от её места в слове
        hop: (i = 0, k = 1) => {
            const f = midi(72 + [0, 2, 4, 7, 9, 12, 14][i % 7]);
            tone([[0, f * .7], [.05, f * 1.1], [.12, f]], .13, { type: "triangle", vol: .07 * k });
        },
        step: (k = 1) => {
            tone([[0, 105], [.09, 42]], .15, { vol: .42 * k });
            noise(.08, { from: 520, to: 120, vol: .26 * k });
        },
        squeak: (k = 1) => tone([[0, 900 * k], [.05, 1500 * k], [.11, 1150 * k]], .13, { type: "triangle", vol: .16, vib: [38, 90] }),
        // «Ба-дум-тсс»
        rimshot: () => {
            [0, .13].forEach((at, i) => tone([[0, i ? 150 : 210], [.1, i ? 95 : 140]], .16, { at, vol: .6 }));
            snare(.28, .38);
            cymbal(.28, .26);
        },
        // Музыка обрывается, иголка едет по пластинке
        scratch: () => {
            noise(.34, { type: "bandpass", path: [[0, 700], [.09, 3600], [.2, 900], [.34, 2900]], q: 3.5, vol: 1, attack: .01, hold: .7 });
            tone([[0, 260], [.09, 900], [.2, 180], [.34, 60]], .36, { type: "sawtooth", vol: .12, filter: 1800 });
        },
        // Хор ангелов
        choir: (dur = 1.6) => [60, 64, 67, 72, 76].forEach((n, i) => voice(midi(n), dur, { from: U, to: A, vol: .15, attack: dur * .25, hold: .7, vib: [5 + i * .3, 5], wet: .8 })),
        kazoo: (notes, bpm = 170, at = 0) => tune(notes, bpm, { at, play: (t, n, d) => {
            tone([[0, midi(n) * .94], [.04, midi(n)]], d * .95, { at: t, type: "sawtooth", vol: .16, q: 3, filterType: "bandpass", filter: 1300, vib: [29, 16], hold: .8 });
            tone(midi(n), d * .95, { at: t, type: "square", vol: .06, filter: 2400, hold: .8 });
        } }),
        // Победа на дудке: торжественно, но мимо нот
        tada: () => S.kazoo([[67, .33], [67, .33], [67, .34], [72, 1], [71, .5], [72, .5], [76.4, 2]], 180),
        sadKazoo: () => S.kazoo([[67, .7], [66, .7], [65, .7], [63.6, 2.4]], 130),
        // Ноги разбегаются на месте
        bongos: (dur = 1) => {
            for (let t = 0, i = 0; t < dur; t += .062, i++) tone([[0, i % 2 ? 420 : 310], [.05, i % 2 ? 300 : 220]], .08, { at: t, type: "triangle", vol: .34 });
        },
        tiptoe: (dur = 2, from = 60) => {
            for (let t = 0, i = 0; t < dur; t += .24, i++) pluck(t, from + [0, 3, 6, 7, 6, 3, 8, 7][i % 8], .26, .16);
        },
        xylo: (from, to, dur = .7) => {
            const n = Math.max(2, Math.abs(to - from)), step = Math.sign(to - from);
            for (let i = 0; i <= n; i += 2) {
                const f = midi(from + step * i);
                tone(f, .16, { at: dur * i / n, vol: .2 });
                tone(f * 3.9, .05, { at: dur * i / n, vol: .07 });
            }
        },
        splat: () => {
            noise(.16, { type: "bandpass", from: 1700, to: 300, q: 1.2, vol: 1.1 });
            tone([[0, 420], [.05, 130], [.2, 70]], .22, { vol: .5 });
            noise(.24, { at: .1, type: "bandpass", path: [[0, 600], [.24, 1500]], q: 6, vol: .5 });
        },
        birds: (dur = 1.2) => {
            for (let t = 0, i = 0; t < dur; t += .19, i++) tone([[0, 2300 + (i % 3) * 320], [.06, 3300], [.12, 2600]], .13, { at: t, vol: .07 });
        },
        heart: (n = 4) => {
            for (let i = 0; i < n; i++) [0, .17].forEach((d, j) => tone([[0, 78], [.1, 44]], .15, { at: i * .52 + d, vol: j ? .5 : .8 }));
        },
        horn: () => [0, .13, .26].forEach((at, i) => [466, 587, 698].forEach(f => tone([[0, f * 1.02], [.5, f * .97]], i === 2 ? .7 : .1, { at, type: "sawtooth", dirty: true, vol: .13, hold: .85 }))),
        sneeze: () => {
            talk("а-а-ааа", 125, { bend: .9, vol: .8, speed: .8 });
            noise(.3, { at: .95, type: "bandpass", from: 4200, to: 700, q: .8, vol: 1.6, wet: .4 });
            talk("пчхииии!", 190, { at: .92, vol: 1, rough: [40, .5], wet: .4 });
        },
        womp: () => [[0, 58, .3], [.32, 57, .3], [.64, 56, .3], [.96, 55, 1.2]].forEach(([at, n, d], i) =>
            [0, -12].forEach(k => tone([[0, midi(n + k)], [d, midi(n + k) * (i === 3 ? .88 : .98)]], d, {
                at, type: "sawtooth", vol: .2, hold: .5, filter: [[0, 400], [.08, 1300], [d, 500]], vib: i === 3 ? [6, 9] : null, wet: .25
            }))),
        fanfare: () => {
            tune([[67, .5], [67, .25], [67, .25], [72, 1], [67, .5], [72, .5], [76, 2.6]], 190, { play: (at, n, d) => [0, -5, -12].forEach(k => brass(at, n + k, d * .96, k ? .07 : .13)) });
            [0, .32, .95].forEach(at => drum(at, .5, 90));
            cymbal(.95);
        },
        epic: (len = 2.4) => {
            const d = Math.max(1.4, len);
            [38, 45, 50, 53].forEach(n => brass(0, n, d, .1));
            [26, 38].forEach(n => tone(midi(n), d, { type: "sawtooth", vol: .2, hold: .5, attack: .05, filter: [[0, 160], [.12, 900], [d, 200]], wet: .4 }));
            strings(0, [62, 65, 69], d, .035, d * .4);
            [0, d * .36, d * .5, d * .62].filter((_, i) => !i || len > 1.5).forEach((at, i) => drum(at, i ? .7 : 1, 64));
            cymbal(0, .3);
        },
        hype: (dur = 2) => { // дробь перед ударом
            const n = Math.round(dur * 15);
            for (let i = 0; i < n; i++) snare(i * dur / n, .07 + .4 * Math.pow(i / n, 2), .08);
            noise(dur, { type: "bandpass", from: 300, to: 4200, q: 1.2, vol: .3, attack: dur * .9 });
            tone([[0, 90], [dur, 320]], dur, { type: "sawtooth", vol: .1, filter: 900, attack: dur * .8 });
        },
        // Под «шесть — семь»: бас шагает по шестой и седьмой ступени, удар на каждый взмах руки (.42 с)
        sixBeat: (dur = 5) => {
            const bpm = 60 / .42;
            track(dur, bpm, [32, _, _, 32, 34, _, _, 34], (at, n) => {
                tone([[0, midi(n) * 1.6], [.05, midi(n)]], .36, { at, vol: .6, hold: .4 });
                tone(midi(n + 12), .2, { at, type: "sawtooth", dirty: true, vol: .13, filter: 620 });
            });
            track(dur, bpm, "x...x.x.", at => kick(at, .6));
            track(dur, bpm, "..x...x.", at => snare(at, .24, .12));
            track(dur, bpm, "x", (at, v, i) => hat(at, i % 2 ? .04 : .09));
            track(dur, bpm, [80, _, 84, _, 82, _, 86, _, 80, 84, 87, _, 82, 86, 89, _], (at, n) => pluck(at, n, .13, .24));
        },
        cool: (dur = 1.6) => { // чёрные очки надеты
            track(dur, 104, [28, _, _, 28, _, _, 31, _, 33, _, _, 33, _, 35, _, 38], (at, n) => bassline(at, n + 12, .24, .4));
            track(dur, 104, "....x...", at => noise(.05, { at, type: "bandpass", from: 2300, q: 3, vol: .8, wet: .3 }));
            [52, 59, 62, 67].forEach(n => brass(0, n, .5, .07));
        },
        metal: (dur = 6) => {
            const bpm = 156, bar = 240 / bpm, riff = [0, _, 0, 0, _, 0, 3, _, 0, _, 0, 0, 5, _, 6, 5];
            track(dur, bpm, [...riff, ...riff, ...riff, 7, _, _, _, 5, _, _, _, 3, _, _, _, -2, _, _, _], (at, n, i) => {
                const last = i % 64 >= 48;
                guitar(at, 40 + n, last ? 60 / bpm * .95 : n ? .13 : .085, !last && !n);
            });
            track(dur, bpm, "x..xx.x.x..xx.x.", at => kick(at, .6));
            track(dur, bpm, "....x...", at => snare(at, .42));
            track(dur, bpm, "x.", at => hat(at, .12, .06));
            cymbal(0, .3);
            // Соло: вторая половина
            track(dur - bar, bpm, [76, _, 79, 81, _, _, 83, _, 86, 83, 81, 79, 81, _, _, _, 88, _, _, 86, 83, _, 81, 83, 79, _, 76, _, 74, _, 76, _], (at, n) =>
                tone([[0, midi(n) * .97], [.03, midi(n)]], .24, { at, type: "sawtooth", dirty: true, vol: .3, hold: .6, vib: [7, 14] }), bar);
        },
        synth: (dur = 8) => {
            const bpm = 112, step = 15 / bpm, roots = [45, 41, 48, 43], notes = [0, 7, 12, 15, 12, 7, 12, 7], major = [0, 7, 12, 16, 12, 7, 12, 7];
            const root = i => roots[Math.floor(i / 16) % 4], shape = i => Math.floor(i / 16) % 4 ? major : notes;
            track(dur, bpm, "x.x.x.x.", (at, v, i) => bassline(at, root(i) - 12 + (i % 8 === 6 ? 12 : 0), step * 1.7, .34));
            track(dur, bpm, "x", (at, v, i) => tone(midi(root(i) + 12 + shape(i)[i % 8]), step * 1.5, { at, type: "square", vol: .045, filter: 2400, wet: .35 }));
            for (let b = 0; b * 16 * step < dur; b++) strings(b * 16 * step, shape(b * 16).slice(1, 4).map(n => root(b * 16) + 12 + n), Math.min(16 * step, dur - b * 16 * step + .3), .028, .08);
            track(dur, bpm, "x...", at => kick(at, .5));
            track(dur, bpm, "....x...", at => snare(at, .32, .24));
            track(dur, bpm, "..x.", at => hat(at, .1));
            track(dur, bpm, [76, _, _, _, _, _, 74, _, 72, _, _, _, 69, _, _, _, 72, _, _, _, _, _, 74, _, 76, _, _, _, _, _, _, _, 79, _, _, _, _, _, 76, _, 74, _, _, _, 72, _, _, _, 74, _, _, _, _, _, _, _, 71, _, _, _, _, _, _, _], (at, n) =>
                [-7, 7].forEach(detune => tone(midi(n), .75, { at, type: "sawtooth", detune, vol: .06, hold: .3, filter: 3000, vib: [5, 5], wet: .5 })));
        },
        chase: (dur = 4) => {
            const bpm = 168;
            track(dur, bpm, [40, 40, 52, 40, 40, 50, 40, 47, 40, 40, 52, 40, 43, 40, 46, 47], (at, n) => bassline(at, n, .1, .36));
            track(dur, bpm, "x...x...x..xx...", at => kick(at));
            track(dur, bpm, "....x.......x.xx", at => snare(at, .32));
            track(dur, bpm, "x", (at, v, i) => hat(at, i % 4 ? .06 : .11));
            track(dur, bpm, [64, _, _, 67, _, _, 70, _, _, _, _, _, _, _, _, _, 71, _, _, 70, _, _, 67, _, 64, _, _, _, _, _, _, _], (at, n) => [0, -5].forEach(k => brass(at, n + k, .2, .1)));
        },
        spy: (dur = 4) => { // крадёмся
            const bpm = 126;
            track(dur, bpm, [33, _, _, _, 36, _, _, _, 39, _, _, _, 38, _, 35, _], (at, n) => tone(midi(n + 12), .3, { at, type: "triangle", vol: .5, filter: [[0, 1400], [.3, 200]] }));
            track(dur, bpm, "....x...", at => noise(.05, { at, type: "bandpass", from: 2300, q: 3, vol: .7, wet: .4 }));
            track(dur, bpm, "..xx", at => hat(at, .035));
            track(dur, bpm, [_, _, _, _, _, _, 72, 71, _, _, _, _, 68, _, _, _, _, _, _, _, _, _, 75, 74, _, _, 71, _, _, _, _, _], (at, n) => [0, -9].forEach(k => pluck(at, n + k, .16, .5)));
        },
        dirge: (dur = 6) => { // Шопен, похоронный марш, на самой маленькой скрипке
            const bpm = 13 * 60 / dur, beat = 60 / bpm;
            tune([[58, 1.5], [58, 1], [58, .5], [58, 1.5], [61, 1], [60, .5], [60, 1], [58, .5], [58, 1], [57, .5], [58, 2]], bpm, {
                play: (at, n, d) => tone(midi(n + 12), d * .97, { at, type: "sawtooth", vol: .17, attack: .07, hold: .6, vib: [6, 8], filter: 2400, q: 2, wet: .5 })
            });
            for (let t = 0, i = 0; t < dur - .2; t += beat, i++) {
                strings(t, i % 2 ? [42, 54, 58] : [46, 53, 58], beat * 1.05, .04, .05);
                tone(midi(i % 2 ? 30 : 34), beat, { at: t, type: "triangle", vol: .4, wet: .3 });
            }
        },
        bossa: (dur = 4) => {
            const bpm = 132, chords = [[60, 64, 67, 71], [58, 62, 65, 69]], half = i => Math.floor(i / 16) % 2;
            track(dur, bpm, "x..xx..x", (at, v, i) => tone(midi((half(i) ? 34 : 36) + (i % 8 === 4 || i % 8 === 3 ? 7 : 0)), .26, { at, type: "triangle", vol: .42 }));
            track(dur, bpm, "x..x..x...x.x...", (at, v, i) => chords[half(i)].forEach((n, k) => pluck(at + k * .006, n, .07, .3)));
            track(dur, bpm, "xxxx", (at, v, i) => hat(at, i % 4 === 2 ? .07 : .035));
            track(dur, bpm, "x..x..x...x..x..", at => noise(.03, { at, type: "bandpass", from: 2700, q: 6, vol: .5 }));
            track(dur, bpm, [_, _, 79, _, 76, _, 78, 79, _, _, _, 83, _, _, _, _, _, _, 81, _, 77, _, 76, 74, _, _, _, 72, _, _, _, _], (at, n) =>
                tone(midi(n), .34, { at, vol: .15, attack: .03, hold: .5, vib: [5.5, 6], wet: .3 }));
        },
        space: (dur = 5) => {
            strings(0, [45, 52, 57, 60, 64], dur, .035, dur * .3);
            track(dur, 100, [76, _, _, 83, _, _, 88, _, _, 81, _, _, 91, _, _, _], (at, n) => tone(midi(n), .9, { at, vol: .07, wet: .9 }));
        },
        korobeiniki: () => tune([
            [76, 1], [71, .5], [72, .5], [74, 1], [72, .5], [71, .5], [69, 1], [69, .5], [72, .5], [76, 1], [74, .5], [72, .5],
            [71, 1.5], [72, .5], [74, 1], [76, 1], [72, 1], [69, 1], [69, 2]
        ], 196, { bass: [45, 52, 45, 52, 40, 47, 45, 52] })
    };

    // Голос диктора. Берём только голоса самого устройства: сетевые отправляют текст наружу
    function say(text, pitch = 0.6, rate = 1.05) {
        if (!on || !window.speechSynthesis) return;
        const voice = speechSynthesis.getVoices().find(v => v.localService && /^ru/i.test(v.lang));
        if (!voice) return;
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang;
        u.pitch = pitch;
        u.rate = rate;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
    }
    if (window.speechSynthesis) speechSynthesis.getVoices(); // список загружается не сразу

    window.FunSound = {
        ...S,
        say,
        get on() {
            return on;
        },
        set(value) {
            on = value;
            try {
                localStorage.setItem(KEY, on ? "1" : "0");
            } catch (e) {}
            if (!on) this.stop();
        },
        // Обрывает всё, что звучит
        stop() {
            if (window.speechSynthesis) speechSynthesis.cancel();
            if (!ctx) return;
            const old = [bus, echo];
            old.forEach(b => b.gain.setTargetAtTime(0, ctx.currentTime, 0.04));
            setTimeout(() => old.forEach(b => b.disconnect()), 300);
            newBus();
        },
        // Для проверки: записывает звуки в память вместо колонок
        async _record(seconds, fn) {
            const keep = [ctx, master, bus, drive, hall, echo, noiseBuf], off = new OfflineAudioContext(1, 32000 * seconds, 32000);
            test = true;
            wire(off);
            fn({ ...S, say: text => S.man(text) });
            test = false;
            [ctx, master, bus, drive, hall, echo, noiseBuf] = keep;
            return (await off.startRendering()).getChannelData(0);
        }
    };
})();
