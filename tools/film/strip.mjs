/* Лист кадров из движка игры, без Blender: node strip.mjs <мультик> <куда.png> [от] [до] [кадров] [слово] [ширина/высота]
   PW — путь к playwright-core/index.mjs. Нужны Chrome и видеокарта */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : "playwright-core");
const ROOT = path.resolve(import.meta.dirname, "../.."), [id, out, from = "0", to = "0", n = "12", word = "ОБЛИК", asp = "16/9"] = process.argv.slice(2);
const TYPE = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split("?")[0])), (e, b) =>
    e ? (r.statusCode = 404, r.end()) : (r.setHeader("content-type", TYPE[path.extname(q.url)] || "application/octet-stream"), r.end(b)))).listen(0, "127.0.0.1", async () => {
    const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu"] });
    const p = await b.newPage();
    p.on("pageerror", e => console.log("ошибка:", e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/tools/film/dump.html`);
    const url = await p.evaluate(async ([id, from, to, n, word, asp]) => {
        const H = asp < 1 ? 480 : 270, W = Math.round(H * asp), cols = asp < 1 ? 6 : 4;
        const m = await import("/fun/film/index.js"), c = document.body.appendChild(document.createElement("canvas")), movie = await m.open(c);
        const film = movie.start(id, { word, tries: 3, rival: "Соперник", won: true });
        if (!film) return "";
        const end = to || film.T, rows = Math.ceil(n / cols), s = Object.assign(document.createElement("canvas"), { width: cols * W, height: rows * H }), g = s.getContext("2d");
        const ink = Object.assign(document.createElement("canvas"), { width: W, height: H }), ig = ink.getContext("2d");
        let k = 0;
        for (let f = 0; f / 30 < film.T && k < n; f++) {
            const t = f / 30;
            movie.frame(t, W, H);
            if (t < from + (end - from) * (k + .5) / n) continue;
            const x = k % cols * W, y = Math.floor(k / cols) * H;
            g.drawImage(c, x, y, W, H);
            ig.clearRect(0, 0, W, H);
            movie.ink(ig, t, W, H);
            g.drawImage(ink, x, y);
            g.fillStyle = "#fff";
            g.font = "bold 16px monospace";
            g.fillText(t.toFixed(2), x + 6, y + 18);
            k++;
        }
        return s.toDataURL("image/png");
    }, [id, +from, +to, +n, word, eval(asp)]);
    if (url) fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64"));
    console.log(url ? "готово: " + out : "нет мультика " + id);
    await b.close(); process.exit(0);
});
