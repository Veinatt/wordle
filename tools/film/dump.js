/* Работает на странице: проигрывает мультик без видеокарты и отдаёт всё, что стоит в кадрах */
import * as scene from "/fun/film/scene.js";
import * as kit from "/fun/film/kit.js";
import { FILMS } from "/fun/film/films.js";
import { film as cards, MODELS } from "/tools/film/cards.js";
import { CAST } from "/fun/film/cast.js";
import { PROPS } from "/fun/film/props.js";
import { GLYPH, puffy } from "/fun/film/sculpt.js";
import { MAT } from "/fun/film/math.js";
import { begin } from "/fun/film/life.js";

const FONT = '"Rubik", system-ui, sans-serif', ABC = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ67";
const widen = a => a >= 1.4 ? 1 : Math.min(2.1, (1.4 / a) ** .72);
const save = (name, body) => fetch("/save/" + encodeURIComponent(name), { method: "POST", body });

function glyph(ch) {
    const S = GLYPH.size, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.font = `900 ${GLYPH.em}px ${FONT}`;
    const cap = g.measureText("Н").actualBoundingBoxAscent, b = g.measureText(ch), w = b.actualBoundingBoxLeft + b.actualBoundingBoxRight;
    g.fillStyle = "#fff";
    g.fillText(ch, S / 2 - w / 2 + b.actualBoundingBoxLeft, S / 2 + cap / 2);
    const d = g.getImageData(0, 0, S, S).data, px = new Uint8Array(S * S);
    for (let k = 0; k < px.length; k++) px[k] = d[k * 4 + 3];
    return { px, cap, wide: w / cap };
}
const png = c => new Promise(r => c.toBlob(r, "image/png"));

// Двоичный файл: числа подряд, а в описании — [начало, длина]
class Bin {
    constructor() { this.parts = []; this.n = 0; }
    add(a) {
        const f = a instanceof Uint32Array ? a : new Float32Array(a), at = this.n;
        this.parts.push(f);
        this.n += f.length;
        return [at, f.length];
    }
}

// bake: без всего, что зависит от слова игрока, — для видео, поверх которого игра дорисует слово сама
window.dump = async (id, word, aspect, fps, tag, only, bake) => {
    await document.fonts.load(`900 ${GLYPH.em}px "Rubik"`, "Ж");
    const G = {};
    for (const ch of ABC) kit.WIDE[ch] = (G[ch] = glyph(ch)).wide;
    const film = id === "cards" ? cards : FILMS[id], k = { word: word.toUpperCase(), chars: [...word.toUpperCase()], tries: 3, rival: "Соперник", won: true, aspect };
    const g = kit.sheet.getContext("2d");
    g.clearRect(0, 0, 1024, 1024);
    if (film.signs) film.signs(g, k);
    await save(`${tag}/sign.png`, await png(kit.sheet));
    const bin = new Bin(), frames = [], used = new Set(), N = Math.round(film.T * fps);
    for (let f = 0; f < N; f++) {
        const t = f / fps;
        scene.wipe();
        begin(t, film.cuts);
        kit.view.w = Math.min(1, widen(aspect) * aspect / 1.6);
        const shot = film.draw(t, k);
        if (only && !only.includes(f)) continue; // пропущенные кадры всё равно проигрываем: у движения есть прошлое
        if (film.live && shot.live !== false) {
            film.live(kit.live.getContext("2d"), t, k);
            await save(`${tag}/live${String(f).padStart(4, "0")}.png`, await png(kit.live));
        }
        const keep = (n, a, tag) => bake ? a.filter((_, i) => !scene.marks.get(tag + n)[Math.floor(i / scene.SIZE)]) : a;
        const lists = (m, tag) => [...m].map(([n, a]) => [n, keep(n, a, tag)]).filter(([, a]) => a.length).map(([n, a]) => (used.add(n), [n, ...bin.add(a)]));
        const single = a => a.filter(s => !bake || !s.own).map(s => (used.add(s.name), [s.name, ...bin.add(s.data), ...(s.bones ? bin.add(s.bones) : [])]));
        frames.push({
            f, t, cam: { ...shot.cam, z: shot.cam.z * widen(aspect) }, world: shot.world, focus: shot.focus, post: shot.post || {},
            crowd: lists(scene.crowd, ""), floors: lists(scene.floors, "_"), skins: single(scene.skins), panes: single(scene.panes), beams: single(scene.beams),
            puffs: bin.add(scene.puffs.filter(q => !bake || !q.own).flat()), lights: scene.lights.map(l => [...l])
        });
    }
    const meshes = {};
    for (const n of used) {
        const m = n[0] === "@" ? puffy(G[n[1]].px, G[n[1]].cap, MAT.gloss) : (CAST[n] || PROPS[n] || MODELS[n])();
        meshes[n] = { v: bin.add(m.v), i: bin.add(new Uint32Array(m.i)) };
    }
    await save(`${tag}/data.bin`, new Blob(bin.parts));
    await save(`${tag}/film.json`, JSON.stringify({ id, bake: !!bake, name: film.name, T: film.T, fps, aspect, N, cuts: film.cuts || [], frames, meshes }));
    return { frames: frames.length, meshes: [...used].join(" "), mb: bin.n * 4 / 1e6 };
};
window.ready = true;

/* Звук и надписи поверх кадра — для просмотра ролика вне игры */
window.extras = async (id, word, W, H, fps, tag) => {
    const { Ink } = await import("/fun/film/ink.js"), RATE = 32000;
    const film = FILMS[id], k = { word: word.toUpperCase(), chars: [...word.toUpperCase()], tries: 3, rival: "Соперник", won: true, aspect: W / H };
    const out = new Float32Array(Math.ceil(film.T * RATE));
    for (const [at, cue] of film.cues) {
        const len = Math.max(.1, Math.min(4, film.T - at)), a = await window.FunSound._record(len, cue), from = Math.floor(at * RATE);
        for (let i = 0; i < a.length && from + i < out.length; i++) out[from + i] += a[i];
    }
    await save(`${tag}/sound.f32`, new Blob([out]));
    if (!film.ink) return;
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
    for (let f = 0; f < Math.round(film.T * fps); f++) {
        g.clearRect(0, 0, W, H);
        film.ink(new Ink(g, W, H, k), f / fps);
        await save(`${tag}/ink/${String(f).padStart(4, "0")}.png`, await png(c));
    }
};
