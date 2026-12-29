/* =========================================================================
   Звуки угара. Удары, музыка и шумы синтезируются в браузере, а голоса — записи (fun/voice/, tools/voice/).
   Мелодии свои или давно общие: «Коробейники» и похоронный марш Шопена.
   ========================================================================= */
(function () {
    "use strict";

    const KEY = "wordle-fun-sound-v1";
    let ctx = null, master = null, bus = null, drive = null, hall = null, echo = null, noiseBuf = null, test = false;
    // Три дорожки: голоса, эффекты, музыка. bus, drive и echo — выходы той, что звучит сейчас. clock — сдвиг времени при записи для проверки
    let desk = null, stage = null, clock = 0;
    const now = () => ctx.currentTime + clock;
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
        loadVoices();
        return ctx.state === "running";
    }

    // Голоса → свой компрессор ┐
    // Эффекты и музыка → притихают под речь → свой компрессор ┴→ ограничитель → колонки. Параллельно — эхо зала
    function wire(context) {
        ctx = context;
        const rate = ctx.sampleRate, limit = press(-4, 20, .002, .12);
        master = gain(.62);
        master.connect(limit).connect(ctx.destination);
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
        // Голосу убираем гул и добавляем разборчивости, фон сжимаем отдельно: удар не должен проглатывать слово
        const low = ctx.createBiquadFilter(), clear = ctx.createBiquadFilter(), speech = press(-20, 3, .004, .16), back = press(-20, 8, .003, .2);
        low.type = "highpass";
        low.frequency.value = 110;
        clear.type = "peaking";
        clear.frequency.value = 2900;
        clear.gain.value = 3.5;
        low.connect(clear).connect(speech).connect(gain(1.15)).connect(master);
        back.connect(gain(.8)).connect(master);
        stage = { voice: low, back };
        newDesk();
    }

    function press(threshold, ratio, attack, release) {
        const c = ctx.createDynamicsCompressor();
        Object.entries({ threshold, ratio, attack, release }).forEach(([k, v]) => c[k].value = v);
        return c;
    }

    const CURVE = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 5));
    // Громкость дорожки и до какой доли она падает, пока говорят
    const TRACKS = { voice: { vol: 1 }, fx: { vol: .85, under: .3 }, music: { vol: .6, under: .3 } };
    function newDesk() {
        desk = {};
        for (const kind in TRACKS) {
            const side = kind === "voice" ? stage.voice : stage.back, vol = gain(TRACKS[kind].vol), out = gain(1), echoIn = gain(TRACKS[kind].vol), echoOut = gain(1);
            vol.connect(out).connect(side);
            echoIn.connect(echoOut).connect(hall);
            // Гитарный усилитель: перегруз и глухая колонка
            const amp = ctx.createWaveShaper(), box = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), into = gain(1.6);
            amp.curve = CURVE;
            box.frequency.value = 3600;
            low.type = "highpass";
            low.frequency.value = 70;
            into.connect(amp).connect(box).connect(low).connect(gain(.24)).connect(vol);
            desk[kind] = { bus: vol, echo: echoIn, drive: into, faders: [out.gain, echoOut.gain] };
        }
        talkEnd = 0;
        use("fx");
    }
    function use(kind) {
        ({ bus, echo, drive } = desk[kind]);
        return kind;
    }
    // Всё, кроме голоса, притихает на время реплики
    function duck(t, dur) {
        for (const kind of ["fx", "music"]) desk[kind].faders.forEach(p => {
            p.cancelScheduledValues(t);
            p.setTargetAtTime(TRACKS[kind].under, t, .025);
            p.setTargetAtTime(1, t + dur, .14);
        });
    }

    // Браузер разрешает звук только после первого нажатия
    ["pointerdown", "keydown"].forEach(type => window.addEventListener(type, () => ready(), {
        capture: true
    }));

    const rnd = (a, b) => a + Math.random() * (b - a);
    const down = Math.floor, clampRate = k => Math.max(.8, Math.min(1.3, k));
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
        const t = now() + (o.at || 0), osc = ctx.createOscillator();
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
        const t = now() + (o.at || 0), src = ctx.createBufferSource();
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
        const t = now() + (o.at || 0), osc = ctx.createOscillator(), out = env(t, dur, { attack: .03, trem: o.rough, ...o });
        osc.type = "sawtooth";
        glide(osc.frequency, list(f), t);
        if (o.vib) lfo(osc.frequency, o.vib, t, dur);
        const a = o.from || A, b = o.to || a;
        a.forEach((v, i) => osc.connect(filter("bandpass", [[0, v], [dur, b[i]]], 4.5, t)).connect(gain(i ? 1.1 : 1.9)).connect(out));
        osc.start(t);
        osc.stop(t + dur + .02);
    }

    /* ---- Записанные голоса. Все записи лежат в одном файле, list.json говорит, где какая: [начало, длина].
       Имя — «rex:ой», «man:привет», «laugh». Записей под одним именем несколько, звучит случайная.
       Не загрузились — вместо голоса тишина ---- */
    let pack = null, list_ = null, asked = false;
    const takes = new Map(), last = {};
    function loadVoices() {
        if (asked) return;
        asked = true;
        Promise.all([fetch("fun/voice/list.json").then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch("fun/voice/voices.bin").then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))]).then(([l, b]) => {
            list_ = l;
            pack = b;
            COMMON.forEach(open);
        }).catch(err => console.warn("Голоса не загрузились:", err));
    }
    // Эти звучат в самой игре в любой момент, остальные распаковываются перед своим мультиком
    const COMMON = ["laugh", "scream", "gasp", "wow", "hm", "grunt", "burp", "mumble", "roar", "snore"];
    // Распаковывает записи под этим именем; обещание — массив готовых звуков
    function open(name) {
        if (!takes.has(name)) {
            const spots = pack && ctx && list_[name];
            if (!spots) return null;
            const all = Promise.all(spots.map(([at, len]) => ctx.decodeAudioData(pack.slice(at, at + len)).catch(() => null))).then(a => all.ready = a.filter(Boolean));
            takes.set(name, all);
        }
        return takes.get(name);
    }
    /* Говорит кто-то один. Мультик заранее знает, кому уступить (см. cast), а в игре второй ждёт до WAIT секунд или молчит.
       turn — что решено для этой реплики: { late, cut } или { mute } */
    const WAIT = .3, SOLO = ["laugh", "giggle", "scream", "gasp", "wow", "hm", "grunt", "burp", "mumble", "roar", "snore", "cry", "cough", "sneeze", "police", "yeehaw", "six", "meow"];
    const talks = name => name.includes(":") || SOLO.includes(name);
    const length = name => list_ && list_[name] ? Math.max(...list_[name].map(([, bytes]) => bytes)) * 8 / 56000 : 0; // записи по 56 кбит/с
    let turn = null, talkEnd = 0;

    // o: at, vol, rate — скорость и высота, wet — эхо, from — с какой записи начать хор, under — подголосок: очереди не ждёт
    function speak(name, o = {}) {
        const all = open(name), leads = talks(name) && !o.under;
        if (!all) return;
        let asap = now() + (o.at || 0), cut = 0;
        if (turn) {
            if (turn.mute && talks(name)) return;
            if (talks(name)) asap += turn.late || 0;
            cut = leads && turn.cut || 0;
        } else if (leads) {
            const wait = talkEnd - asap;
            if (wait > WAIT) return;
            asap += Math.max(0, wait);
        }
        const dur = cut || length(name) / (o.rate || 1), { bus: out, echo: hallIn } = desk[talks(name) ? "voice" : "fx"];
        if (leads) {
            talkEnd = asap + dur;
            duck(Math.max(now(), asap - .04), dur);
        }
        const go = bufs => {
            if (!bufs.length || now() > asap + .4) return; // распаковалась слишком поздно
            let k = o.from === undefined ? Math.floor(Math.random() * bufs.length) : o.from % bufs.length;
            if (o.from === undefined && bufs.length > 1 && k === last[name]) k = (k + 1) % bufs.length;
            last[name] = k;
            const src = ctx.createBufferSource(), g = gain(o.vol ?? 1), t = Math.max(now(), asap);
            src.buffer = bufs[k];
            src.playbackRate.value = o.rate || 1;
            src.connect(g).connect(out);
            if (o.wet) g.connect(gain(o.wet)).connect(hallIn);
            src.start(t);
            if (!cut) return;
            g.gain.setTargetAtTime(0, t + cut - .08, .025);
            src.stop(t + cut + .05);
        };
        if (all.ready) go(all.ready);
        else all.then(go);
    }
    const line = (who, text, o = {}, base) => ready() && speak(who + ":" + text, { wet: .05, ...o, vol: base * (o.vol === undefined ? 1 : Math.max(.6, Math.min(1, o.vol * 1.3))), rate: o.rate || 1 });
    const act = (name, o) => ready() && speak(name, o);

    /* ---- Кто когда говорит в мультике. Слова важнее междометий, междометия важнее вздохов и смеха.
       Не хватило места — реплика ждёт до 0,75 с, вздох или «ой» звучит короче, а то и пропускается ---- */
    const OH = /^(ну|ы|ых|а|ах|ай|о|ой|э|эх|эм|эй|у|уа|ух|фух|и|хм|м|ик|оп|ага|упс|хи|хе|ха|бр|тс|тш|ш|ого)+$/;
    const VOCAL = { sixseven: "six" };
    function cast(cues) {
        const parts = [];
        const plan = cues.map(([t, fn]) => {
            const mine = [];
            const note = (name, o = {}) => {
                const word = name.split(":")[1], bare = word && word.toLowerCase().replace(/[^а-яё]/g, "").replace(/(.)\1+/g, "$1");
                const weight = !word ? { six: 4, police: 4, roar: 2.2, sneeze: 2.2 }[name] || 1 : OH.test(bare) && bare !== "муха" ? 2 : 3;
                const drawn = /([а-яё])\1\1/i.test(word || ""); // «урааа» можно оборвать, «спасибо» — нет
                const part = { name, drawn, at: t + (o.at || 0), dur: length(name) / (o.rate || 1), weight, turn: { mute: true } };
                mine.push(part.turn);
                parts.push(part);
            };
            const ear = new Proxy({}, { get: (_, who) => (x, o) => {
                if (["rex", "man", "tiles"].includes(who)) note(who + ":" + x, { at: o && o.at, rate: o && o.sing && who === "man" ? 1.45 : 1 });
                else if (who === "laugh") note(x < 5 ? "giggle" : "laugh");
                else if (SOLO.includes(VOCAL[who] || who)) note(VOCAL[who] || who);
            } });
            try {
                fn(ear);
            } catch (e) {}
            return mine;
        });
        const taken = [], GAP = .04;
        const seat = p => {
            for (let late = 0; late <= (p.weight === 3 ? .75 : .5); late += .05) {
                const from = p.at + late;
                if (taken.some(q => from >= q.from - GAP && from < q.to + GAP)) continue;
                const room = Math.min(9, ...taken.filter(q => q.from > from).map(q => q.from - GAP - from));
                const cut = room < p.dur && (p.weight < 3 ? room >= Math.min(.45, p.dur * .7) : p.drawn && room >= p.dur * .6) ? room : 0;
                if (room < p.dur - .12 && !cut) continue; // в конце записи тихий хвост
                Object.assign(p.turn, { mute: false, late, cut });
                taken.push({ p, from, to: from + (cut || p.dur) });
                return true;
            }
            return false;
        };
        parts.sort((a, b) => b.weight - a.weight || a.at - b.at).forEach(p => {
            if (seat(p) || p.weight < 3) return;
            // Словам мешает чужое «тадааам» — обрываем его, если успело прозвучать
            const q = taken.find(q => q.p.drawn && q.from + .5 < p.at && q.to > p.at);
            if (!q) return;
            const was = q.to;
            q.to = p.at - GAP;
            if (seat(p)) q.p.turn.cut = q.to - q.from;
            else q.to = was;
        });
        // Мультик зовёт те же звуки, но у каждого голоса уже есть решение
        return { parts, cues: cues.map(([t, fn], i) => [t, s => {
            const turns = plan[i].slice();
            fn(new Proxy(s, { get: (_, who) => typeof s[who] !== "function" || !(["rex", "man", "tiles"].includes(who) || SOLO.includes(VOCAL[who] || who)) ? s[who] : (...args) => {
                turn = turns.shift() || null;
                try {
                    s[who](...args);
                } finally {
                    turn = null;
                }
            } }));
        }]) };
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
        roar: (k = 1) => { // рёв Рекса: голос, под ним гул
            const d = 1.5 * k;
            act("roar", { vol: 1, rate: .78 / Math.sqrt(k), wet: .4 });
            noise(d, { type: "bandpass", path: [[0, 300], [.3, 1500], [d, 260]], q: .9, vol: .4, hold: .5, attack: .1, trem: [31, .7], wet: .5 });
            tone([[0, 48], [d, 34]], d, { vol: .6, hold: .5, attack: .1 });
        },
        grunt: () => act("grunt", { vol: .9, rate: rnd(.94, 1.06) }),
        wow: () => act("wow", { vol: .9, wet: .15 }),
        hm: () => act("hm", { vol: .9 }),
        gasp: () => act("gasp", { vol: .8, wet: .1 }),
        scream: () => act("scream", { vol: .8, rate: rnd(.95, 1.1), wet: .2 }),
        laugh: (n = 7, pitch = 1) => act(n < 5 ? "giggle" : "laugh", { vol: .85, rate: clampRate(pitch) }),
        yeehaw: () => act("yeehaw", { vol: .85, wet: .2 }),
        mumble: () => act("mumble", { vol: .8 }), // слов не разобрать
        // Крик «СИКС СЕВЕЕЕН»
        sixseven: () => {
            act("six", { vol: 1, wet: .15 });
            act("crowdsix", { at: .02, vol: .4 });
        },
        sixCrowd: (n = 5) => {
            for (let i = 0; i < n; i++) act("crowdsix", { from: i, at: rnd(0, .09), vol: 1.6 / (n + 1), rate: rnd(.94, 1.08) });
        },
        cry: () => act("cry", { vol: .8, wet: .15 }),
        cough: () => act("cough", { vol: .85 }),
        burp: () => act("burp", { vol: 1, wet: .15 }),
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
        meow: (k = 1) => act("meow", { vol: .8, rate: clampRate(k), wet: .1 }),
        purr: (dur = 2) => noise(dur, { type: "bandpass", from: 210, q: 1.1, vol: .9, attack: .3, hold: .8, trem: [23, .95] }),
        snore: () => act("snore", { vol: .7 }),
        // Толпа: настоящие хлопки и восемь разных голосов вразнобой
        cheer: (dur = 2) => {
            act("applause", { vol: Math.min(.5, .25 + dur * .08) });
            for (let i = 0; i < 5; i++) act("crowdhooray", { from: i + down(rnd(0, 8)), at: rnd(0, .35), vol: .26, rate: rnd(.94, 1.08), wet: .25 });
        },
        crowd: () => {
            for (let i = 0; i < 7; i++) act("crowdooh", { from: i, at: rnd(0, .3), vol: .28, rate: rnd(.94, 1.06), wet: .3 });
        },
        screamCrowd: (dur = 2) => {
            for (let i = 0; i < 7; i++) act("crowdaah", { from: i, at: rnd(0, dur * .3), vol: .26, rate: rnd(.95, 1.12), wet: .25 });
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
        rex: (text, o) => line("rex", text, o, 1),
        man: (text, o = {}) => line("man", text, { ...o, rate: o.sing ? 1.45 : 1 }, .95), // sing — инопланетяне пищат
        // Плитки: слова говорит одна, остальные тихо вторят. Полный хор было не разобрать
        tiles: (text, o = {}) => {
            line("tiles", text, { ...o, rate: 1 }, .95);
            if (o.n !== 1) [1.16, .9].forEach((rate, i) => line("tiles", text, { ...o, rate, at: (o.at || 0) + .02 + i * .02, vol: undefined, under: true }, .16));
        },
        police: () => act("police", { vol: 1, wet: .25 }),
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
            act("sneeze", { vol: 1, wet: .3 });
            noise(.3, { at: .55, type: "bandpass", from: 4200, to: 700, q: .8, vol: .7, wet: .3 });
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

    // Музыка идёт по своей дорожке, остальное — по дорожке эффектов
    const MUSIC = ["kazoo", "tada", "sadKazoo", "tiptoe", "choir", "bongos", "womp", "fanfare", "epic", "hype", "sixBeat", "cool", "metal", "synth", "chase", "spy", "dirge", "bossa", "space", "korobeiniki", "theremin", "whistling"];
    MUSIC.filter(name => S[name]).forEach(name => {
        const play = S[name];
        S[name] = (...args) => {
            if (!ready()) return;
            use("music");
            try {
                play(...args);
            } finally {
                use("fx");
            }
        };
    });

    window.FunSound = {
        ...S,
        // Перед мультиком распаковывает его реплики, чтобы первая не опоздала, и возвращает звуки, где никто никого не перебивает
        prepare(cues) {
            if (!ready()) return cues;
            const deaf = new Proxy({}, { get: (_, who) => text => ["rex", "man", "tiles"].includes(who) ? open(who + ":" + text) : open(who === "sixseven" ? "six" : who) });
            cues.forEach(([, fn]) => {
                try {
                    fn(deaf);
                } catch (e) {}
            });
            ["applause", "crowdhooray", "crowdooh", "crowdaah", "crowdsix"].forEach(open);
            return list_ ? cast(cues).cues : cues;
        },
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
            if (!ctx) return;
            const old = Object.values(desk).flatMap(d => [d.bus, d.echo]);
            old.forEach(b => b.gain.setTargetAtTime(0, ctx.currentTime, 0.04));
            setTimeout(() => old.forEach(b => b.disconnect()), 300);
            newDesk();
        },
        // Для проверки: записывает мультик в память вместо колонок. only — «voice» или «back»: одни голоса или один фон
        _cast: cues => cast(cues).parts,
        async _record(seconds, cues, only) {
            const keep = [ctx, master, bus, drive, hall, echo, noiseBuf, desk, stage, talkEnd], off = new OfflineAudioContext(1, 32000 * seconds, 32000);
            test = true;
            wire(off);
            if (only) for (const kind in desk) if ((kind === "voice") !== (only === "voice")) [desk[kind].bus, desk[kind].echo].forEach(n => n.gain.value = 0);
            for (const [t, fn] of cues) {
                clock = t;
                fn(S);
            }
            clock = 0;
            test = false;
            [ctx, master, bus, drive, hall, echo, noiseBuf, desk, stage, talkEnd] = keep;
            return (await off.startRendering()).getChannelData(0);
        }
    };
})();
