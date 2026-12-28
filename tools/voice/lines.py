import os, sys, json, time
os.environ['HF_HOME'] = r'D:\tts\hf'
import torch, soundfile as sf, psutil
psutil.Process().nice(psutil.BELOW_NORMAL_PRIORITY_CLASS); torch.set_num_threads(7)
from qwen_tts import Qwen3TTSModel
J = json.load(open(r'D:\tts\jobs.json', encoding='utf8')); only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None; takes = int(sys.argv[1])
m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cpu', dtype=torch.float32)
REF = dict(rex=('rexB', 'Смотри, как надо! Хм… А где? Ой. Ой, мама! Ну всё, щас покажу. Я король слов!'), tiles=('tiles', 'Спасайтесь! А-а-а! Не туда, не туда! Ура-а-а!'), man=('man', 'Я тебя одной левой! Не забьёшь! Ой… мама!'))
P = {k: m.create_voice_clone_prompt(ref_audio=rf'D:\tts\probe\{f}.wav', ref_text=t) for k, (f, t) in REF.items()}
os.makedirs(r'D:\tts\voice', exist_ok=True); print('READY', flush=True)
for k in range(takes):
    for j in J:
        out = rf"D:\tts\voice\{j['id']}_{k}.wav"
        if only and j['id'] not in only or os.path.exists(out): continue
        t = time.time(); torch.manual_seed(k * 101 + 5)
        w, sr = m.generate_voice_clone(text=j['say'], language='Russian', voice_clone_prompt=P[j['who']], max_new_tokens=60)
        sf.write(out, w[0], sr); print(j['id'], j['say'], round(len(w[0]) / sr, 2), 'с за', round(time.time() - t, 1), flush=True)
print('DONE', flush=True)
