"""Складывает реплики комментатора в fun/voice/: comment.py <папка с дублями и heard.json>
   Из дублей берёт тот, где слова слышны верно и который влезает до следующей реплики. Прежние записи под другими именами не трогает,
   кроме реплик rex: и man:, которых нет у ботов"""
import json, os, re, subprocess, sys, hashlib, difflib, glob
from concurrent.futures import ThreadPoolExecutor
SRC = sys.argv[1]; ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../../'; OUT = ROOT + 'fun/voice/'
COMMENT = json.loads(subprocess.run(['node', '--input-type=module', '-e', f'import {{COMMENT}} from "{os.path.abspath(ROOT)}/fun/film/comment.js"; console.log(JSON.stringify(COMMENT))'], capture_output=True, text=True, check=True).stdout)
HEARD = json.load(open(SRC + '/heard.json'))
CUT = 'silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.04,areverse'
def run(f, *a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', f, *a], capture_output=True, text=True)
def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout or 0)
def bare(s): return re.sub(r'(.)\1+', r'\1', re.sub('[^а-я0-9]', '', s.lower().replace('ё', 'е')))
slot = {}
for lines in COMMENT.values():
    for i, (t, text) in enumerate(lines): slot[text] = min(slot.get(text, 9), (lines[i + 1][0] if i + 1 < len(lines) else t + 1.9) - t - .06)
tmp = SRC + '/mp3'; os.makedirs(tmp, exist_ok=True); made, bad = {}, []
def make(q):
    text, room = q; bad = []
    key = hashlib.md5(text.encode()).hexdigest()[:8]; best = None
    for f in sorted(glob.glob(f'{SRC}/{key}_*.wav')):
        n = os.path.basename(f); w = f'{tmp}/{n}'; run(f, '-af', CUT, '-ac', '1', '-ar', '32000', w); d = dur(w)
        like = difflib.SequenceMatcher(None, bare(text), bare(HEARD.get(n, ''))).ratio(); k = max(1, d / room)
        score = like - max(0, k - 1.15) * .8 - (1 if d < .25 else 0)
        if not best or score > best[0]: best = (score, like, k, w, d, HEARD.get(n, ''))
    if not best: return text, None, [(text, 'нет записи')], 1
    score, like, k, w, d, h = best; k = min(k, 1.45)
    if like < .75 or d / k > room + .15: bad.append((text, f'похоже {like:.2f}, длина {d:.2f}, место {room:.2f}', h))
    v = run(w, '-af', f'atempo={k},volumedetect', '-f', 'null', '-').stderr; mean, top = (float(re.search(q + r'_volume: (-?[\d.]+)', v)[1]) for q in ('mean', 'max'))
    level = -18.5 if text[0] == '…' else -15.5; o = w[:-4] + '.mp3'
    run(w, '-af', f'atempo={k},volume={min(level - mean, 3.5 - top)}dB,alimiter=limit=0.84:level=0,afade=t=in:d=0.005,areverse,afade=t=in:d=0.03,areverse', '-b:a', '56k', '-write_xing', '0', o); return text, open(o, 'rb').read(), bad, k
with ThreadPoolExecutor(4) as pool: done = list(pool.map(make, slot.items()))
for text, data, b, k in done:
    bad += b
    if data: made['fan:' + text] = data
print('ускорены больше чем на четверть:', ', '.join(f'{t} ×{k:.2f}' for t, _, _, k in done if k > 1.25))
old, blob = json.load(open(OUT + 'list.json')), open(OUT + 'voices.bin', 'rb').read(); bots = open(ROOT + 'fun/bots.js').read()
keep = {n: [blob[a:a + l] for a, l in spots] for n, spots in old.items() if not n.startswith(('fan:', 'tiles:')) and n not in ('cry', 'police', 'six', 'sneeze') and (':' not in n or f'"{n.split(":")[1]}"' in bots)}
list_, out = {}, b''
for name, takes in sorted({**keep, **{n: [b] for n, b in made.items()}}.items()):
    list_[name] = []
    for b in takes: list_[name].append([len(out), len(b)]); out += b
open(OUT + 'voices.bin', 'wb').write(out); json.dump(list_, open(OUT + 'list.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('реплик', len(made), 'из', len(slot), '| всего', len(out) // 1024, 'КБ'); [print('ПРОВЕРИТЬ', *b) for b in bad]
