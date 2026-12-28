/* Проверка: node same.mjs [мультики] — всё, что не помечено own, обязано быть одинаковым для любого слова, соперника и числа попыток.
   Вывески тоже: если на куске листа, который показывает предмет, надпись зависит от слова, предмет обязан быть own */
const D = new URL("../../fun/film/", import.meta.url);
const [{ FILMS }, sc, kit, { begin }] = await Promise.all(["films.js", "scene.js", "kit.js", "life.js"].map(f => import(new URL(f, D))));
for (const c of "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ67") kit.WIDE[c] = "ЖМШЩЮФЫ".includes(c) ? 1.1 : "ГЕ".includes(c) ? .7 : .85;
const CASES = [["ОБЛИК", 3, "Соперник"], ["ЖАБА", 1, "Ян"], ["ШОКОЛАД", 6, "Константин"], ["ПАРКЕТ", 5, ""]], ids = process.argv.slice(2);
const r = v => Math.round(v * 500) / 500;
// Холст-пустышка: запоминает, какая надпись в какой точке листа
function texts(f, [word, tries, rival]) {
    const out = [], stack = [];
    let m = [1, 0, 0, 1, 0, 0];
    const put = (a, b, c, d, e, g) => m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * g + m[4], m[1] * e + m[3] * g + m[5]];
    const write = (s, x, y) => out.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], s]);
    const g = new Proxy({ save: () => stack.push(m), restore: () => m = stack.pop(), translate: (x, y) => put(1, 0, 0, 1, x, y), scale: (x, y) => put(x, 0, 0, y, 0, 0), rotate: a => put(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), fillText: write, strokeText: write, measureText: s => ({ width: String(s).length * 40 }) },
        { get: (o, k) => k in o ? o[k] : () => new Proxy({}, { get: () => () => {} }), set: () => true });
    if (f.signs) f.signs(g, { word, chars: [...word], tries, rival, won: true });
    return out;
}
// Точки листа, где надпись у разных слов разная
function worded(f) {
    const all = CASES.map(c => new Set(texts(f, c).map(q => q.map(v => typeof v === "number" ? Math.round(v) : v).join("|"))));
    return [...new Set(all.flatMap(a => [...a].filter(q => !all.every(b => b.has(q)))))].map(q => q.split("|").map((v, i) => i < 2 ? +v / kit.SHEET : v));
}
function snap(f, [word, tries, rival], aspect) {
    const out = [];
    sc.wipe();
    begin(0);
    for (let n = 0; n < f.T * 30; n++) {
        const t = n / 30, o = new Map(), add = (k, a) => o.set(k, (o.get(k) || "") + a.map(r).join() + ";");
        sc.wipe();
        begin(t, f.cuts);
        kit.view.w = aspect < 1 ? .55 : 1;
        const s = f.draw(t, { word, chars: [...word], tries, rival, won: true, aspect });
        for (const [m, tag] of [[sc.crowd, ""], [sc.floors, "_"]]) m.forEach((a, name) => sc.marks.get(tag + name).forEach((own, i) => own || (add(tag + name, a.slice(i * 20, i * 20 + 20)), a[i * 20 + 15] === MAT.sign && spots.forEach(([x, y, s]) => {
            const [u, v, w, h] = a.slice(i * 20 + 16, i * 20 + 20);
            if (x > u && x < u + w && y > v && y < v + h) baked.add(s);
        }))));
        [...sc.skins, ...sc.panes, ...sc.beams].forEach(q => q.own || add(q.name, q.data));
        sc.puffs.forEach(q => q.own || add("частицы", q));
        sc.lights.forEach(q => add("свет", q));
        add("камера", [...s.cam.e, ...s.cam.t, s.cam.z, s.cam.r]);
        out.push(o);
    }
    return out;
}
const { MAT } = await import(new URL("math.js", D));
let bad = 0, spots, baked;
for (const [id, f] of Object.entries(FILMS)) {
    if (ids.length && !ids.includes(id)) continue;
    const diff = new Map();
    spots = worded(f);
    baked = new Set();
    for (const aspect of [16 / 9, .5]) {
        const [a, ...rest] = CASES.map(c => snap(f, c, aspect));
        rest.forEach(b => a.forEach((o, n) => new Set([...o.keys(), ...b[n].keys()]).forEach(k => o.get(k) !== b[n].get(k) && !diff.has(k) && diff.set(k, (n / 30).toFixed(2)))));
    }
    if (baked.size) diff.set("вывеска «" + [...baked].slice(0, 3).join("», «") + "»", "листа");
    if (diff.size) bad++;
    console.log(id.padEnd(9), diff.size ? "ЗАВИСИТ ОТ СЛОВА: " + [...diff].map(([k, t]) => `${k} с ${t}`).join(", ") : "чисто");
}
process.exit(bad ? 1 : 0);
