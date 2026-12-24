/* =========================================================================
   Звуки угара. Все звуки синтезируются в браузере, файлов нет.
   Мелодии — народные «Коробейники», Оффенбах, Шопен (общественное достояние).
   ========================================================================= */
(function () {
    "use strict";

    const KEY = "wordle-fun-sound-v1";
    let ctx = null, master = null, bus = null, noiseBuf = null;
    let on = true;
    try {
        on = localStorage.getItem(KEY) !== "0";
    } catch (e) {}

    function ready() {
        if (!on) return false;
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            ctx = new AC();
            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.ratio.value = 8;
            master = ctx.createGain();
            master.gain.value = 0.5;
            master.connect(comp).connect(ctx.destination);
            noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            newBus();
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx.state === "running";
    }

    function newBus() {
        bus = ctx.createGain();
        bus.connect(master);
    }

    // Браузер разрешает звук только после первого нажатия
    ["pointerdown", "keydown"].forEach(type => window.addEventListener(type, () => ready(), {
        capture: true
    }));

    const rnd = (a, b) => a + Math.random() * (b - a);

    function env(t, attack, dur, vol) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.connect(bus);
        return g;
    }

    // f — частота или список [[время, частота], …]
    function tone(f, dur, o = {}) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0);
        const osc = ctx.createOscillator();
        osc.type = o.type || "sine";
        const points = Array.isArray(f) ? f : [[0, f]];
        osc.frequency.setValueAtTime(points[0][1], t);
        points.slice(1).forEach(([dt, fr]) => osc.frequency.exponentialRampToValueAtTime(Math.max(1, fr), t + dt));
        let out = env(t, o.attack || 0.006, dur, o.vol || 0.3);
        if (o.filter) {
            const flt = ctx.createBiquadFilter();
            flt.type = o.filterType || "lowpass";
            flt.frequency.value = o.filter;
            flt.Q.value = o.q || 1;
            flt.connect(out);
            out = flt;
        }
        if (o.vib) {
            const lfo = ctx.createOscillator(), amount = ctx.createGain();
            lfo.frequency.value = o.vib[0];
            amount.gain.value = o.vib[1];
            lfo.connect(amount).connect(osc.frequency);
            lfo.start(t);
            lfo.stop(t + dur);
        }
        osc.connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }

    function noise(dur, o = {}) {
        if (!ready()) return;
        const t = ctx.currentTime + (o.at || 0);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = o.type || "lowpass";
        flt.Q.value = o.q || 0.7;
        flt.frequency.setValueAtTime(o.from || 1000, t);
        flt.frequency.exponentialRampToValueAtTime(o.to || o.from || 1000, t + dur);
        src.connect(flt).connect(env(t, o.attack || 0.005, dur, o.vol || 0.3));
        src.start(t, Math.random());
        src.stop(t + dur + 0.02);
    }

    const midi = n => 440 * Math.pow(2, (n - 69) / 12);

    // Мелодия: [[нота, доли], …]; бас и барабаны добавляются сами
    function tune(notes, bpm, o = {}) {
        const beat = 60 / bpm;
        let at = o.at || 0;
        const start = at;
        notes.forEach(([n, len]) => {
            if (n) tone(midi(n + (o.shift || 0)), Math.max(0.07, len * beat * 0.92), {
                at,
                type: o.type || "square",
                vol: o.vol || 0.12,
                filter: 2600
            });
            at += len * beat;
        });
        if (o.drums) {
            for (let b = 0, t = start; t < at - 0.02; b++, t += beat / 2) {
                if (b % 2 === 0) {
                    tone([[0, 150], [0.12, 45]], 0.16, { at: t, vol: 0.4 });
                    tone(midi((o.bass || [45, 52])[(b / 2) % (o.bass || [45, 52]).length]), beat * 0.45, {
                        at: t, type: "triangle", vol: 0.28
                    });
                } else noise(0.07, { at: t, type: "highpass", from: 5000, vol: 0.12 });
            }
        }
    }

    const S = {
        key: () => tone([[0, rnd(320, 380)], [0.04, 200]], 0.05, { type: "triangle", vol: 0.1 }),
        back: () => tone([[0, 240], [0.06, 130]], 0.07, { type: "triangle", vol: 0.12 }),
        ding: step => {
            const f = midi(72 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, step)]);
            tone(f, 0.4, { vol: 0.22 });
            tone(f * 2, 0.25, { vol: 0.08, at: 0.02 });
        },
        meh: () => tone([[0, 392], [0.1, 440]], 0.18, { type: "triangle", vol: 0.2 }),
        bonk: () => {
            tone([[0, 210], [0.07, 90]], 0.11, { type: "square", vol: 0.1, filter: 700 });
        },
        boom: (big = 1) => {
            noise(1.5 * big, { from: 2600, to: 40, vol: 0.9 });
            tone([[0, 130], [0.5, 28]], 0.9 * big, { vol: 0.9 });
            noise(0.12, { type: "highpass", from: 1800, vol: 0.5 });
        },
        crash: () => {
            for (let i = 0; i < 16; i++) {
                const at = Math.pow(Math.random(), 2) * 0.9;
                noise(0.06, { at, type: "bandpass", from: rnd(700, 2400), q: 9, vol: rnd(0.4, 1) });
                tone(rnd(480, 1300), 0.06, { at, type: "triangle", vol: 0.16 });
            }
        },
        roll: dur => {
            noise(dur, { from: 160, to: 420, vol: 0.6, attack: dur * 0.7 });
            for (let t = 0; t < dur; t += 0.13 - 0.06 * t / dur) tone(70, 0.05, { at: t, vol: 0.2 * t / dur + 0.05 });
        },
        honk: (n = 1, pitch = 1) => {
            for (let i = 0; i < n; i++) {
                const at = i * 0.24, f = rnd(280, 330) * pitch;
                [1, 1.01].forEach(d => tone([[0, f * d], [0.05, f * 1.35 * d], [0.2, f * 0.8 * d]], 0.22, {
                    at, type: "sawtooth", vol: 0.34, filter: 1150, filterType: "bandpass", q: 2.4
                }));
                noise(0.12, { at, type: "bandpass", from: 1500, q: 3, vol: 0.14 });
            }
        },
        fart: () => {
            let at = 0;
            const base = rnd(75, 115);
            while (at < 0.5) {
                const d = rnd(0.02, 0.035);
                tone(base * rnd(0.8, 1.15) * (1 - at * 0.6), d, { at, type: "sawtooth", vol: 0.42, filter: 420, q: 4 });
                at += d * 0.9;
            }
        },
        puff: () => {
            noise(0.35, { type: "bandpass", from: 500, to: 180, vol: 0.4 });
            S.fart();
        },
        boing: () => tone([[0, 160], [0.08, 420], [0.5, 180]], 0.55, { vol: 0.35, vib: [22, 60] }),
        whistleDown: (dur = 1) => tone([[0, 1700], [dur, 260]], dur, { vol: 0.2, attack: 0.05, vib: [7, 14] }),
        whistleUp: (dur = 0.5) => tone([[0, 380], [dur, 1500]], dur, { vol: 0.2, attack: 0.03 }),
        whistling: () => tune([[81, .5], [84, .5], [83, .25], [81, .25], [79, .5], [76, 1]], 150, { type: "sine", vol: 0.12 }),
        snore: () => {
            noise(0.9, { type: "bandpass", from: 160, to: 420, q: 3, vol: 0.3, attack: 0.6 });
            tone([[0, 1300], [0.6, 500]], 0.6, { at: 1.1, vol: 0.05, attack: 0.1 });
        },
        // Сдувается воздушный шарик
        balloon: dur => {
            let at = 0;
            while (at < dur) {
                const d = rnd(0.03, 0.05), p = at / dur;
                tone([[0, (520 - 330 * p) * rnd(0.85, 1.2)], [d, 180]], d, { at, type: "sawtooth", vol: 0.22, filter: 1400, q: 3 });
                at += d * 0.95;
            }
        },
        kettle: () => tone([[0, 700], [0.5, 2100], [1.1, 2300]], 1.2, { type: "triangle", vol: 0.14, vib: [28, 70], attack: 0.1 }),
        cuckoo: () => [0, 0.55].forEach(at => {
            tone(784, 0.2, { at, vol: 0.24 });
            tone(622, 0.28, { at: at + 0.22, vol: 0.24 });
        }),
        wow: () => tone([[0, 170], [0.25, 480], [0.7, 190]], 0.75, { type: "sawtooth", vol: 0.24, filter: 900, filterType: "bandpass", q: 2 }),
        hm: () => tone([[0, 150], [0.12, 190], [0.3, 165]], 0.32, { type: "sawtooth", vol: 0.22, filter: 520, q: 3 }),
        womp: () => [[0, 311], [0.32, 293], [0.64, 277], [0.96, 233]].forEach(([at, f], i) =>
            tone([[0, f], [i === 3 ? 0.9 : 0.25, f * (i === 3 ? 0.86 : 0.98)]], i === 3 ? 1 : 0.3, {
                at, type: "sawtooth", vol: 0.22, filter: 900, vib: i === 3 ? [6, 9] : null
            })),
        siren: dur => {
            for (let t = 0; t < dur; t += 0.6) {
                tone([[0, 620], [0.3, 1050], [0.6, 620]], 0.62, { at: t, type: "square", vol: 0.07, filter: 1700 });
            }
        },
        cheer: (dur = 2) => {
            noise(dur, { type: "bandpass", from: 900, to: 1500, q: 0.6, vol: 0.35, attack: 0.25 });
            for (let i = 0; i < dur * 26; i++) noise(0.03, { at: Math.random() * dur, type: "highpass", from: 1600, vol: 0.12 });
            for (let i = 0; i < 4; i++) tone([[0, rnd(500, 800)], [0.3, rnd(900, 1400)]], 0.4, { at: rnd(0.1, dur * 0.6), type: "triangle", vol: 0.05 });
        },
        laugh: (n = 7, pitch = 1) => {
            for (let i = 0; i < n; i++) {
                const at = i * 0.15, f = (250 - i * 9) * pitch;
                noise(0.05, { at, type: "bandpass", from: 1400, q: 1, vol: 0.12 });
                tone([[0, f * 1.15], [0.1, f]], 0.12, { at: at + 0.03, type: "sawtooth", vol: 0.24, filter: 950, filterType: "bandpass", q: 2 });
            }
        },
        gasp: () => noise(0.45, { type: "bandpass", from: 700, to: 2600, q: 2, vol: 0.4, attack: 0.3 }),
        scream: () => tone([[0, 700], [0.2, 1300], [0.9, 900]], 0.95, { type: "sawtooth", vol: 0.13, filter: 1900, vib: [17, 60] }),
        tick: high => tone(high ? 1500 : 1100, 0.05, { type: "square", vol: 0.12 }),
        snip: () => [0, 0.07].forEach(at => noise(0.04, { at, type: "highpass", from: 4200, vol: 0.5 })),
        shutter: () => [0, 0.09].forEach(at => noise(0.05, { at, type: "bandpass", from: 2600, q: 2, vol: 0.6 })),
        thunder: () => {
            noise(2.2, { from: 700, to: 45, vol: 0.8, attack: 0.02 });
            noise(0.2, { type: "highpass", from: 1200, vol: 0.3 });
        },
        rain: dur => noise(dur, { type: "highpass", from: 2600, vol: 0.07, attack: 0.3 }),
        rocket: dur => {
            noise(dur, { from: 200, to: 1100, vol: 0.8, attack: 0.3 });
            tone([[0, 45], [dur, 110]], dur, { type: "sawtooth", vol: 0.25, filter: 240, attack: 0.3 });
        },
        firework: () => {
            tone([[0, 400], [0.35, 1500]], 0.36, { vol: 0.07 });
            noise(0.6, { at: 0.38, from: 3200, to: 160, vol: 0.4 });
        },
        heart: () => [0, 0.17].forEach(at => tone([[0, 75], [0.1, 42]], 0.14, { at, vol: 0.7 })),
        beepbeep: () => [0, 0.2].forEach(at => tone(440, 0.14, { at, type: "square", vol: 0.12, filter: 1500 })),
        fanfare: () => {
            tune([[67, .5], [67, .25], [67, .25], [72, 1], [67, .5], [72, .5], [76, 2]], 190, { type: "sawtooth", vol: 0.14 });
            tune([[64, .5], [64, .25], [64, .25], [67, 1], [64, .5], [67, .5], [72, 2]], 190, { type: "sawtooth", vol: 0.09 });
        },
        korobeiniki: () => tune([
            [76, 1], [71, .5], [72, .5], [74, 1], [72, .5], [71, .5], [69, 1], [69, .5], [72, .5], [76, 1], [74, .5], [72, .5],
            [71, 1.5], [72, .5], [74, 1], [76, 1], [72, 1], [69, 1], [69, 2]
        ], 196, { drums: true, bass: [45, 52, 45, 52, 40, 47, 45, 52] }),
        cancan: () => tune([
            [72, 1], [74, .5], [77, .5], [76, .5], [74, .5], [79, 1], [79, 1], [79, .5], [81, .5], [76, .5], [77, .5], [74, 1], [74, 1],
            [74, .5], [77, .5], [76, .5], [74, .5], [72, .5], [84, .5], [83, .5], [81, .5], [79, .5], [77, .5], [76, .5], [74, .5]
        ], 250, { drums: true, bass: [48, 55, 43, 55] }),
        march: () => tune([[58, 1.5], [58, 1], [58, .5], [58, 1.5], [61, 1], [60, .5], [60, 1], [58, .5], [58, 1], [57, .5], [58, 2]],
            150, { type: "sawtooth", vol: 0.16 }),
        synthwave: () => tune([[69, .5], [0, .5], [69, .5], [72, .5], [76, 1], [74, .5], [72, .5], [67, .5], [0, .5], [67, .5], [71, .5], [74, 1.5]],
            122, { type: "sawtooth", vol: 0.12, drums: true, bass: [45, 45, 43, 43] })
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
            const old = bus;
            old.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
            setTimeout(() => old.disconnect(), 300);
            newBus();
        }
    };
})();
