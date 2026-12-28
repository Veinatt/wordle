/* Мультики и трёхмерные приколы. Грузится в фоне уже во время игры */
import { Stage } from "./stage.js";
import * as scene from "./scene.js";
import * as actors from "./actors.js";
import { CAST } from "./cast.js";
import { BAKED, baked } from "./baked.js";
import { PROPS } from "./props.js";
import { GLYPH } from "./sculpt.js";
import { seg, outC } from "./math.js";
import * as moves from "./moves.js";
import * as kit from "./kit.js";
import { FILMS } from "./films.js";
import { CLIPS } from "./clips.js";
import { decor as guests } from "./decor.js";
import { Ink } from "./ink.js";
import { begin } from "./life.js";
import { tricks, bang, chips, screen, LAMP, EYE } from "./over.js";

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
    let missing = BAKED.length;
    for (const n of BAKED) jobs.push({ names: [], glyphs: [], baked: n });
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
            else if (data.data) {
                stage.add(data.name, data.data);
                if (data.baked && !--missing) baked.ready = true;
            }
        };
        w.onerror = e => fail(new Error(e.message || "поток не запустился"));
        next();
    })));
}

/* Готовые видео из Blender: clips/<мультик>_w.mp4 для широкого экрана и _p.mp4 для телефона.
   В видео нет слова: плитки и буквы движок рисует сверху, с тенями и перекрытием */
const FPS = 30, CLIP = { w: 16 / 9, p: 1 / 2 };
class Clip {
    constructor(id, W, H) {
        this.kind = W / H < 1 ? "p" : "w";
        this.aspect = CLIP[this.kind];
        const v = this.v = document.createElement("video");
        v.muted = v.playsInline = true;
        v.preload = "auto";
        v.src = new URL(`./clips/${id}_${this.kind}.mp4`, import.meta.url).href;
        v.load();
        this.at = 0;
        this.shown = -1;
        // Точное время показанного кадра знает только сам браузер
        if (v.requestVideoFrameCallback) {
            const next = (_, m) => {
                this.at = m.mediaTime;
                v.requestVideoFrameCallback(next);
            };
            v.requestVideoFrameCallback(next);
        } else this.plain = true;
    }
    get ready() {
        return this.v.readyState >= 3 && !this.v.error;
    }
    // Ведёт видео за временем мультика и возвращает номер кадра, который сейчас на экране
    follow(t) {
        const v = this.v;
        if (v.paused && !v.ended) v.play().catch(() => {});
        if (Math.abs(v.currentTime - t) > .3 && !v.seeking && !v.ended) v.currentTime = t;
        // Мелкое отставание от звука догоняем скоростью, без рывка
        else if (!v.ended) v.playbackRate = Math.max(.9, Math.min(1.15, 1 + (t - v.currentTime) * .9));
        return Math.round((this.plain ? v.currentTime : this.at) * FPS);
    }
    drop() {
        this.v.pause();
        this.v.removeAttribute("src");
        this.v.load();
    }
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
        this.stop();
        this.clip = CLIPS.has(id) ? new Clip(id, window.innerWidth, window.innerHeight) : null;
        this.ran = false;
        return film;
    }
    // Мультик кончился или его закрыли
    stop() {
        if (this.clip) this.clip.drop();
        this.clip = null;
    }
    // Кадр поверх видео. Движок проходит те же кадры, что и рендер, иначе физика разойдётся
    overlay(t, W, H) {
        const { stage, film, k, clip } = this, n = Math.min(Math.round(film.T * FPS) - 1, clip.follow(t));
        if (n < clip.shown) clip.shown = -1;
        k.aspect = clip.aspect;
        kit.view.w = Math.min(1, widen(k.aspect) * k.aspect / 1.6);
        let shot = this.shot;
        for (let f = clip.shown + 1; f <= n; f++) {
            scene.wipe();
            begin(f / FPS, film.cuts);
            shot = film.draw(f / FPS, k);
        }
        if (clip.shown !== n || !shot) stage.film(clip.v);
        clip.shown = n;
        this.shot = shot;
        // Кадр видео закрывает экран целиком, лишнее по краям срезается
        const a = W / H, w = a > clip.aspect ? W : H * clip.aspect, h = w / clip.aspect;
        stage.resize(w, h);
        stage.fit(true);
        return shot;
    }
    // Рисует кадр мультика в момент t
    frame(t, W, H) {
        const { stage, film, k } = this;
        // Решаем один раз, на первом кадре: видео не успело загрузиться — весь мультик рисует движок
        if (!this.ran) {
            this.ran = true;
            if (this.clip && !this.clip.ready) this.stop();
        }
        if (this.clip) {
            // Кадр видео тот же — на экране уже всё нарисовано
            const key = [this.clip.follow(t), W, H].join();
            if (key === this.clip.key) return;
            this.clip.key = key;
            return this.finish(this.overlay(t, W, H), t, this.clip.aspect, true);
        }
        stage.fit(false);
        stage.resize(W, H);
        scene.wipe();
        begin(t, film.cuts);
        k.aspect = W / H;
        kit.view.w = Math.min(1, widen(k.aspect) * k.aspect / 1.6);
        const shot = film.draw(t, k);
        if (film.live && shot.live !== false) {
            film.live(kit.live.getContext("2d"), t, k);
            stage.paint("live", kit.live);
        }
        this.finish(shot, t, k.aspect, false);
    }
    // Склейки, шторка и обработка — одинаковые для видео и движка
    finish(shot, t, aspect, clip) {
        const { stage, film } = this, post = { ...shot.post }, c = shot.cam;
        // Склейка: рывок камеры в одну сторону
        (film.cuts || []).forEach((cut, i) => {
            const d = t - cut, w = d < 0 ? Math.max(0, 1 + d / .11) ** 2 : Math.max(0, 1 - d / .16) ** 2;
            if (w > 0) post.whip = [(i % 2 ? -1 : 1) * w * .32, 0];
        });
        // Начало и конец — круглая шторка, как в старых мультиках
        const R = Math.hypot(aspect, 1) / 2, open = outC(seg(t, 0, .4)) * outC(1 - seg(t, film.T - .32, film.T));
        if (open < 1) post.iris = [.5, .5, open * R, 0];
        stage.render({ ...shot, clip, cam: { ...c, z: c.z * widen(aspect) }, time: t, post });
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
        stage.fit(false);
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
// Гости плоских приколов: приходят, когда загрузились модели из Blender
const decor = G => {
    const list = guests(G);
    return name => baked.ready && list[name] ? list[name]() : null;
};
export { scene, actors, moves, kit, tricks, decor, bang, chips };
