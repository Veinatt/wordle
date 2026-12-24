/* Надписи поверх мультика: рисуются на обычном холсте, координаты — доли экрана */
import { clamp, seg, outC, hash } from "./math.js";

const INK = "#17111f", FONT = '"Rubik", system-ui, sans-serif', TAU = Math.PI * 2;
const spring = p => p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - .75) * TAU / 3) + 1;

export class Ink {
    constructor(g, W, H, k) {
        this.g = g;
        this.W = W;
        this.H = H;
        this.k = k;
        this.u = Math.min(W / 100, H / 62); // сотая доля ширины, на телефоне надписи крупнее за счёт высоты
        if (W < H) this.u = W / 62;
    }
    at(x, y, rot, s, fn, alpha = 1) {
        const g = this.g;
        g.save();
        g.globalAlpha = alpha;
        g.translate(x * this.W, y * this.H);
        g.rotate(rot);
        g.scale(s, s);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        fn(g);
        g.restore();
    }
    // Размер шрифта, при котором строка помещается в долю ширины экрана
    fit(text, size, share = .92, weight = 900) {
        const g = this.g, px = size * this.u;
        g.font = `${weight} ${px}px ${FONT}`;
        const w = g.measureText(text).width * 1.04;
        return px * Math.min(1, share * this.W / w);
    }
    /* Главная надпись: выпрыгивает, дрожит как нарисованная от руки. t — время с момента появления */
    title(text, x, y, t, size, o = {}) {
        if (t <= 0) return;
        const out = o.out ? clamp((t - (o.out - (o.from || 0))) / .2) : 0, p = spring(clamp(t / .6)), px = this.fit(text, size, o.share), n = Math.floor(t * 9), j = i => (hash(n * 7.3 + i) - .5);
        this.at(x, y, (o.rot || 0) + j(1) * .014 + (1 - clamp(t / .3)) * .3, p * (1 + .012 * j(2)), g => {
            g.font = `900 ${px}px ${FONT}`;
            const d = px * .11;
            g.strokeStyle = o.edge || INK;
            g.lineWidth = px * .19;
            g.strokeText(text, 0, 0);
            g.strokeText(text, 0, d);
            g.fillStyle = o.side || "#a3231c";
            for (let i = d; i > 0; i -= 2) g.fillText(text, 0, i);
            const grad = g.createLinearGradient(0, -px * .45, 0, px * .4);
            (o.cols || ["#fffbe0", "#ffd83d", "#ff7a2f"]).forEach((c, i, all) => grad.addColorStop(i / Math.max(1, all.length - 1), c));
            g.fillStyle = grad;
            g.fillText(text, 0, 0);
        }, 1 - out);
    }
    // Реплика или подпись в плашке
    label(text, x, y, t, size, o = {}) {
        if (t <= 0) return;
        const out = o.len ? clamp((t - o.len) / .15) : 0, px = this.fit(text, size, o.share || .84, 700), w = (this.g.font = `700 ${px}px ${FONT}`, this.g.measureText(text).width), n = Math.floor(t * 8);
        const half = (w / 2 + px * .9) / this.W, X = half > .5 ? .5 : clamp(x, half, 1 - half); // плашка не вылезает за край
        this.at(X, y, (o.rot || 0) + (hash(n) - .5) * .010, spring(clamp(t / .5)), g => {
            g.beginPath();
            if (g.roundRect) g.roundRect(-w / 2 - px * .7, -px * .85, w + px * 1.4, px * 1.7, px * .45);
            else g.rect(-w / 2 - px * .7, -px * .85, w + px * 1.4, px * 1.7);
            if (o.tail) {
                g.moveTo(o.tail * px * .8 - px * .3, px * .8);
                g.lineTo(o.tail * px * 1.4, px * 1.7);
                g.lineTo(o.tail * px * .8 + px * .3, px * .8);
            }
            g.fillStyle = o.bg || "#fff";
            g.strokeStyle = INK;
            g.lineWidth = px * .22;
            g.stroke();
            g.fill();
            g.font = `700 ${px}px ${FONT}`;
            g.fillStyle = o.color || INK;
            g.fillText(text, 0, px * .05);
        }, 1 - out);
    }
    // Надпись без плашки, с обводкой
    line(text, x, y, t, size, o = {}) {
        if (t <= 0) return;
        const out = o.len ? clamp((t - o.len) / .2) : 0, px = this.fit(text, size, o.share || .9, o.weight || 800);
        this.at(x, y, o.rot || 0, 1, g => {
            g.font = `${o.weight || 800} ${px}px ${FONT}`;
            g.strokeStyle = o.edge || "rgba(10,8,16,.85)";
            g.lineWidth = px * .18;
            g.strokeText(text, 0, 0);
            g.fillStyle = o.color || "#fff";
            g.fillText(text, 0, 0);
        }, Math.min(1 - out, clamp(t / .15)));
    }
}
