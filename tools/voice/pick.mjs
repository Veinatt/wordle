// node tools/voice/pick.mjs <папка с дублями> <адрес распознавателя> — слушает дубли комментатора и пишет в папку heard.json, что в них слышно
import fs from "fs";
const [dir, api] = process.argv.slice(2), file = dir + "/heard.json", heard = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, end = Date.now() + 55000;
for (const f of fs.readdirSync(dir).filter(f => /^[0-9a-f]{8}_\d\.wav$/.test(f) && !(f in heard))) {
    if (Date.now() > end) break;
    const form = new FormData();
    form.append("file", new Blob([fs.readFileSync(dir + "/" + f)]), f);
    Object.entries({ model: "Systran/faster-whisper-small", language: "ru", temperature: "0" }).forEach(e => form.append(...e));
    heard[f] = (await (await fetch(api + "/v1/audio/transcriptions", { method: "POST", body: form })).json()).text || "";
    fs.writeFileSync(file, JSON.stringify(heard, null, 0));
}
console.log("послушано", Object.keys(heard).length);
