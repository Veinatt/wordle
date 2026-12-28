/* Лепит модели в фоновом потоке, чтобы игра не замирала */
import { MAT } from "./math.js";
import { coarse, puffy } from "./sculpt.js";
import { CAST } from "./cast.js";
import { PROPS } from "./props.js";
import { load } from "./baked.js";

const pack = m => ({ v: new Float32Array(m.v), i: new Uint32Array(m.i) });

function send(name, m) {
    const data = pack(m);
    if (m.i.length > 9000) {
        const mid = coarse(m, 34), low = coarse(m, 13);
        data.size = mid.size;
        data.lods = [pack(mid), pack(low)];
    }
    postMessage({ name, data }, [data, ...(data.lods || [])].flatMap(d => [d.v.buffer, d.i.buffer]));
}

onmessage = async ({ data: { names, glyphs, baked } }) => {
    try {
        if (baked) {
            const data = await load(baked).catch(() => null);
            postMessage({ name: baked, data, baked: true }, data ? [data.v.buffer, data.i.buffer] : []);
        }
        names.forEach(name => send(name, (CAST[name] || PROPS[name])()));
        glyphs.forEach(g => send("@" + g.ch, puffy(g.px, g.cap, MAT.gloss)));
        postMessage({ done: true });
    } catch (e) {
        postMessage({ error: String(e && e.stack || e) });
    }
};
