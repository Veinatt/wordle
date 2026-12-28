/* Мультики и трёхмерные приколы. Грузится в фоне уже во время игры */
import { Stage } from "./stage.js";
import * as scene from "./scene.js";
import * as actors from "./actors.js";
import { CAST } from "./cast.js";
import { PROPS } from "./props.js";
import { GLYPH } from "./sculpt.js";
import { seg, outC } from "./math.js";
import * as moves from "./moves.js";
import * as kit from "./kit.js";
import { FILMS } from "./films.js";
import { Ink } from "./ink.js";
import { begin } from "./life.js";
import { tricks, bang, screen, LAMP, EYE } from "./over.js";

const ABC = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ67"; // цифры — для «Сикс севен»
const FONT = '"Rubik", system-ui, sans-serif';

// Картинка буквы для лепки: высота прописной буквы — cap пикселей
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
    return { ch, px, cap, wide: w / cap };
}

// Раздаёт работу фоновым потокам: кто освободился, берёт следующую модель
function sculptAll(stage, wide) {
    const jobs = [...Object.keys(CAST), ...Object.keys(PROPS)].map(n => ({ names: [n], glyphs: [] }));
    for (const ch of ABC) {
        const g = glyph(ch);
        wide[ch] = g.wide;
        jobs.push({ names: [], glyphs: [g] });
    }
    const n = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
    return Promise.all(Array.from({ length: n }, () => new Promise((ok, fail) => {
        const w = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
        const next = () => {
            const job = jobs.shift();
            if (job) w.postMessage(job);
            else {
                w.terminate();
                ok();
            }
        };
        w.onmessage = ({ data }) => {
            if (data.error) fail(new Error(data.error));
            else if (data.done) next();
            else stage.add(data.name, data.data);
        };
        w.onerror = e => fail(new Error(e.message || "поток не запустился"));
        next();
    })));
}

// Ширина кадра на телефоне меньше: раздвигаем угол, чтобы герои не обрезались
const widen = aspect => aspect >= 1.4 ? 1 : Math.min(2.1, (1.4 / aspect) ** .72);

class Movie {
    constructor(stage) {
        this.stage = stage;
        this.names = Object.fromEntries(Object.entries(FILMS).map(([id, f]) => [id, f.name]));
    }
    // info: слово, попытки, имя соперника
    start(id, info) {
        const film = this.film = FILMS[id], word = info.word.toUpperCase();
        this.k = { ...info, word, chars: [...word] };
        const g = kit.sheet.getContext("2d");
        g.clearRect(0, 0, kit.SHEET, kit.SHEET);
        if (film.signs) film.signs(g, this.k);
        this.stage.paint("sign", kit.sheet);
        return film;
    }
    // Рисует кадр мультика в момент t
    frame(t, W, H) {
        const { stage, film, k } = this;
        stage.resize(W, H);
        scene.wipe();
        begin(t, film.cuts);
        k.aspect = W / H;
        kit.view.w = Math.min(1, widen(k.aspect) * k.aspect / 1.6);
        const shot = film.draw(t, k), post = { ...shot.post }, c = shot.cam;
        if (film.live && shot.live !== false) {
            film.live(kit.live.getContext("2d"), t, k);
            stage.paint("live", kit.live);
        }
        // Склейка: рывок камеры в одну сторону
        (film.cuts || []).forEach((cut, i) => {
            const d = t - cut, w = d < 0 ? Math.max(0, 1 + d / .11) ** 2 : Math.max(0, 1 - d / .16) ** 2;
            if (w > 0) post.whip = [(i % 2 ? -1 : 1) * w * .32, 0];
        });
        // Начало и конец — круглая шторка, как в старых мультиках
        const R = Math.hypot(W / H, 1) / 2, open = outC(seg(t, 0, .4)) * outC(1 - seg(t, film.T - .32, film.T));
        if (open < 1) post.iris = [.5, .5, open * R, 0];
        stage.render({ ...shot, cam: { ...c, z: c.z * widen(W / H) }, time: t, post });
    }
    // Вывески прикола: общий лист с мультиками, поэтому рисуются перед каждым показом
    signs(paint) {
        const g = kit.sheet.getContext("2d");
        g.clearRect(0, 0, kit.SHEET, kit.SHEET);
        paint(g);
        this.stage.paint("sign", kit.sheet);
    }
    // Кадр поверх игры: фон прозрачный
    over(t, W, H, draw) {
        const { stage } = this, S = screen(W, H);
        stage.resize(W, H);
        scene.wipe();
        begin(t);
        S.live = paint => {
            paint(kit.live.getContext("2d"));
            stage.paint("live", kit.live);
        };
        draw(S);
        stage.render({ over: true, cam: EYE, world: LAMP, time: t, post: { bloom: .24 } });
    }
    ink(g, t, W, H) {
        if (this.film.ink) this.film.ink(new Ink(g, W, H, this.k), t);
    }
}

export async function open(canvas) {
    const stage = new Stage(canvas);
    try {
        await document.fonts.load(`900 ${GLYPH.em}px "Rubik"`, "Ж");
    } catch (e) {}
    await Promise.all([stage.compile(), sculptAll(stage, kit.WIDE)]);
    return new Movie(stage);
}
export { scene, actors, moves, kit, tricks, bang };
