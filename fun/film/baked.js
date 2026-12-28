/* Модели из Blender (tools/film/models.py): геометрия с запечённой мягкой тенью. Нужны только приколам поверх игры,
   мультики от них не зависят. Файл: число вершин, число индексов, размах; вершина — 4 × int16 место и материал,
   4 × int8 нормаль и вес челюсти (только у летающей головы, fun/head3d.js), 4 × uint8 цвет (корень из четверти) и тень; дальше индексы */
export const BAKED = ["mug", "tv", "brain", "duck", "torch", "horn", "lens", "mirror", "rock1", "rock2", "extinguisher", "roadCone", "speaker", "floppy", "suitcase", "crabExtra", "bombExtra", "catFur", "catHeadFur",
    "bigFoot", "ufo", "pilot", "iceBlock", "iceCracks", "iceCap", "shard1", "shard2", "shard3", "splinter1", "splinter2", "splinter3", "giftBox", "giftLid"];

// Не загрузились — приколы рисуют прежние модели движка
export const baked = { ready: false };

export async function load(name) {
    const r = await fetch(new URL(`./models/${name}.bin`, import.meta.url));
    if (!r.ok) throw new Error("нет модели " + name);
    const b = await r.arrayBuffer(), D = new DataView(b), n = D.getUint32(0, true), k = D.getUint32(4, true), big = D.getFloat32(8, true), v = new Float32Array(n * 13);
    for (let j = 0, o = 12, w = 0; j < n; j++, o += 16, w += 13) {
        for (let a = 0; a < 3; a++) {
            v[w + a] = D.getInt16(o + a * 2, true) / 32767 * big;
            v[w + 3 + a] = D.getInt8(o + 8 + a) / 127;
            v[w + 6 + a] = (D.getUint8(o + 12 + a) / 255) ** 2 * 4;
        }
        v[w + 9] = D.getUint8(o + 15) / 255;
        v[w + 10] = D.getInt8(o + 11) / 127;
        v[w + 12] = D.getInt16(o + 6, true);
    }
    const at = 12 + n * 16;
    return { v, i: new Uint32Array(n > 65535 ? new Uint32Array(b.slice(at, at + k * 4)) : new Uint16Array(b.slice(at, at + k * 2))) };
}
