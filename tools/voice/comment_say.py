import os, sys, json, time
os.environ['HF_HOME'] = r'D:\tts\hf'
import numpy as np, torch, soundfile as sf, psutil
psutil.Process().nice(psutil.BELOW_NORMAL_PRIORITY_CLASS); torch.set_num_threads(7)
from qwen_tts import Qwen3TTSModel
O = r'D:\tts\com'; os.makedirs(O, exist_ok=True)
# Образец — пробы, которые выбрал хозяин игры: крик и «вполголоса»
def ref(name, ids):
    parts = []
    for i in ids:
        x, sr = sf.read(rf'D:\tts\try4\{i}_1.wav'); parts += [x, np.zeros(int(sr * .25))]
    sf.write(rf'{O}\ref_{name}.wav', np.concatenate(parts), sr); return rf'{O}\ref_{name}.wav'
m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cpu', dtype=torch.float32)
P = {False: m.create_voice_clone_prompt(ref_audio=ref('loud', ['b1', 'b2', 'b3', 'b6']), ref_text='И вот он — король слов! Прямо по курсу айсберг! Удар! Какой удар! Стоп! Тут же по колено!'),
     True: m.create_voice_clone_prompt(ref_audio=ref('soft', ['b5']), ref_text='Он уходит красиво…')}
J = json.load(open(r'D:\tts\com.json', encoding='utf8')); print('READY', len(J), flush=True)
for k in range(int(sys.argv[1]), int(sys.argv[2])):
    for j in J:
        out = rf"{O}\{j['id']}_{k}.wav"
        if os.path.exists(out): continue
        t = time.time(); torch.manual_seed(k * 101 + 5)
        w, sr = m.generate_voice_clone(text=j['say'], language='Russian', voice_clone_prompt=P[j['soft']], max_new_tokens=48)
        sf.write(out, w[0], sr); print(j['id'], k, j['say'], round(len(w[0]) / sr, 2), 'с за', round(time.time() - t, 1), flush=True)
print('DONE', flush=True)
