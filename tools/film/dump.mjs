/* node dump.mjs <куда> <мультик> <слово> <ширина/высота> [кадры через запятую] — нужен playwright-core и Chrome */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : "playwright-core");
const ROOT = path.resolve(import.meta.dirname, "../.."), [out, id, word, asp, only] = process.argv.slice(2), aspect = eval(asp);
const tag = id + (aspect < 1 ? "_p" : "_w"), TYPE = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]);
    if (u.startsWith("/save/")) {
        const f = path.join(out, u.slice(6)); fs.mkdirSync(path.dirname(f), { recursive: true });
        return q.pipe(fs.createWriteStream(f)).on("finish", () => r.end("ok"));
    }
    fs.readFile(path.join(ROOT, u), (e, b) => e ? (r.statusCode = 404, r.end()) : (r.setHeader("content-type", TYPE[path.extname(u)] || "application/octet-stream"), r.end(b)));
}).listen(0, "127.0.0.1", async () => {
    const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" }), p = await b.newPage();
    p.on("pageerror", e => console.log("ошибка:", e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/tools/film/dump.html`);
    await p.addScriptTag({ type: "module", url: "/tools/film/dump.js" });
    await p.waitForFunction(() => window.ready);
    console.log(tag, JSON.stringify(await p.evaluate(a => window.dump(...a), [id, word, aspect, 30, tag, only ? only.split(",").map(Number) : null, !!process.env.BAKE])));
    if (process.env.EXTRAS) {
        await p.addScriptTag({ url: "/fun/sound.js" });
        const W = aspect < 1 ? 720 : 1280;
        await p.evaluate(a => window.extras(...a), [id, word, W, Math.round(W / aspect / 2) * 2, 30, tag]);
    }
    await b.close(); process.exit(0);
});
