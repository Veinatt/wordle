/* Проверка показа видео: слева движок, справа видео с буквами. node overlay.mjs <мультик> <куда.png> <слово> <ширина/высота> t1 t2 ... */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : "playwright-core");
const ROOT = path.resolve(import.meta.dirname, "../.."), [id, out, word, asp, ...times] = process.argv.slice(2);
const TYPE = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split("?")[0])), (e, b) => {
    if (e) return r.writeHead(404).end();
    const h = { "content-type": TYPE[path.extname(q.url)] || "application/octet-stream", "accept-ranges": "bytes" }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || "");
    if (!m) return r.writeHead(200, h).end(b);
    const a = +m[1], z = m[2] ? +m[2] : b.length - 1;
    r.writeHead(206, { ...h, "content-range": `bytes ${a}-${z}/${b.length}` }).end(b.subarray(a, z + 1));
})).listen(0, "127.0.0.1", async () => {
    const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu"] });
    const p = await b.newPage({ viewport: eval(asp) < 1 ? { width: 390, height: 780 } : { width: 1280, height: 720 } });
    p.on("pageerror", e => console.log("ошибка:", e.message)); p.on("console", m => /error|warn/.test(m.type()) && console.log(m.text()));
    await p.goto(`http://127.0.0.1:${srv.address().port}/tools/film/dump.html`);
    const url = await p.evaluate(async ([id, word, asp, times]) => {
        const H = asp < 1 ? 720 : 400, W = Math.round(H * asp), m = await import("/fun/film/index.js"), c = document.body.appendChild(document.createElement("canvas")), movie = await m.open(c);
        const s = Object.assign(document.createElement("canvas"), { width: 2 * W, height: times.length * H }), g = s.getContext("2d");
        const info = { word, tries: 3, rival: "Соперник", won: true };
        for (const col of [0, 1]) {
            const film = movie.start(id, info);
            if (!col) movie.stop(); else {
                const v = movie.clip.v; v.play = async () => {};
                await new Promise((ok, no) => { v.readyState >= 3 ? ok() : (v.oncanplay = ok, v.onerror = () => no(new Error("видео не открылось"))); });
            }
            let k = 0;
            for (let f = 0; k < times.length; f++) {
                const t = f / 30, hit = t >= times[k] - 1e-6;
                if (col) {
                    if (!hit) continue;
                    const v = movie.clip.v;
                    await new Promise(ok => { v.onseeked = ok; v.currentTime = t + .001; });
                    await new Promise(ok => setTimeout(ok, 120));
                    movie.clip.follow = () => f;
                }
                movie.frame(t, W, H);
                if (!hit) continue;
                const cw = c.width, ch = c.height, q = Math.max(W / cw, H / ch), sw = W / q, sh = H / q;
                g.drawImage(c, (cw - sw) / 2, (ch - sh) / 2, sw, sh, col * W, k * H, W, H);
                k++;
            }
        }
        return s.toDataURL("image/png");
    }, [id, word, eval(asp), times.map(Number)]);
    fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); console.log("готово");
    await b.close(); process.exit(0);
});
