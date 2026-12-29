"""Складывает записи голосов в fun/voice/: build.py <папка: voice/, sfx/, src/> <куда>
   Обрезает тишину, выравнивает громкость, длинные реплики ускоряет под сцену, пишет voices.bin и list.json.
   Реплик комментатора здесь нет: после этого скрипта запустите comment.py"""
import json, os, re, subprocess, sys, glob
from concurrent.futures import ThreadPoolExecutor
SRC, OUT = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); FILM = HERE + '/../../fun/film/'
J = json.load(open(HERE + '/jobs.json')); tmp = SRC + '/mp3'; os.makedirs(tmp, exist_ok=True); os.makedirs(OUT, exist_ok=True)
def run(f, *a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', f, *a], capture_output=True, text=True)
CUT = 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.05,areverse'
def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout or 0)
def make(src, name, limit=None, ss=None, t=None, peak=-1.5, level=-17):
    w, o = f'{tmp}/{name}.wav', f'{tmp}/{name}.mp3'
    run(src, *(['-ss', str(ss)] if ss else []), *(['-t', str(t)] if t else []), '-af', CUT, '-ac', '1', '-ar', '32000', w); d = dur(w)
    if d < .12: return None
    k = max(1, min(1.4, d / limit)) if limit else 1
    v = run(w, '-af', f'atempo={k},volumedetect', '-f', 'null', '-').stderr; mean, top = (float(re.search(q + r'_volume: (-?[\d.]+)', v)[1]) for q in ('mean', 'max'))
    g = min(level - mean, peak - top + 5)                      # громкие пики подожмёт limiter
    run(w, '-af', f'atempo={k},volume={g}dB,alimiter=limit=0.84:level=0,afade=t=in:d=0.005,areverse,afade=t=in:d=0.03,areverse', '-b:a', '56k', '-write_xing', '0', o); return o, round(d / k, 2), d
# Сколько времени есть у реплики до следующей того же героя
gap = {}
for text in [open(FILM + 'score.js').read(), open(FILM + 'fresh.js').read()]:
    for row in re.split(r'\n    \w+: \[|cues: \[', text):
        L = [(float(m[1]), m[2], m[3]) for m in re.finditer(r'\[([\d.]+), s => (?:s\.|\{[^}]*?s\.)(rex|man|tiles)\("([^"]+)"', row)]
        for a, b in zip(L, L[1:] + [(99, '', '')]):
            nxt = min([q[0] for q in L if q[0] > a[0] and q[1] == a[1]] + [99]); gap[a[1], a[2]] = min(gap.get((a[1], a[2]), 9), max(.55, min(nxt - a[0] + .15, 2.6)))
todo = []
for j in J:
    for f in sorted(glob.glob(f"{SRC}/voice/{j['id']}_*.wav")): todo.append((f"{j['who']}:{j['key']}", f, j['id'] + f[-6:-4], dict(limit=gap.get((j['who'], j['key']), 2.2))))
for f in sorted(glob.glob(SRC + '/sfx/*.wav')):
    n = os.path.basename(f)[:-4]; todo.append((re.sub(r'\d*_\d+$', '', n), f, 's_' + n, dict(limit=dict(grunt=.7, gasp=.8, hm=.8, gulp=.8).get(re.sub(r'\d*_\d+$', '', n), 2.4))))
R = lambda n: f'{SRC}/src/{n}'
todo += [('burp', R('src_Burp.ogg'), 'r_burp', {}), ('scream', R('src_Cri_Wilhelm__Joseph_SARDIN_.wav'), 'r_wil', {}), ('scream', R('src_UncleSigmund___ahhh__cc0___freesound_.mp3'), 'r_ahh', dict(t=2)), ('applause', R('src_277021_sandermotions_applause_2.wav'), 'r_ap1', dict(ss=.5, t=3, level=-20)), ('applause', R('src_Applause_ii.ogg'), 'r_ap2', dict(ss=2, t=3, level=-20)), ('applause', R('src_Clapping_hurray__cropped_.oga'), 'r_ap3', dict(ss=1, t=3, level=-20))]
with ThreadPoolExecutor(4) as p: done = list(p.map(lambda q: (q, make(q[1], q[2], **q[3])), todo))
SHORT = {(j['who'] + ':' + j['key']): j['n'] for j in J}; list_, blob, bad = {}, b'', []
by = {}
for q, r in done: (by.setdefault(q[0], []).append(r) if r else bad.append(q[2]))
for name, rs in sorted(by.items()):
    if ':' in name:                                           # одну и ту же фразу слышно один раз — хватит лучшего дубля: не тянется и не обрывается
        rs = sorted(rs, key=lambda r: r[2]); rs = rs[:2] if SHORT.get(name, 1) > 1 else rs[:1]
    list_[name] = []
    for o, d, _ in rs: b = open(o, 'rb').read(); list_[name].append([len(blob), len(b)]); blob += b
open(OUT + '/voices.bin', 'wb').write(blob); json.dump(list_, open(OUT + '/list.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('имён', len(list_), 'записей', sum(map(len, list_.values())), len(blob) // 1024, 'КБ; пустые:', bad, '; нет записи:', [k for k in SHORT if k not in list_][:9])
