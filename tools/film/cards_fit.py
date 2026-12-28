# Картинки карт: обрезает прозрачные края, вписывает в квадрат 256 и кладёт в fun/cards/. Аргумент — рабочая папка cards.sh
import subprocess,glob,os,re,sys
from concurrent.futures import ThreadPoolExecutor
D=sys.argv[1]+'/cards'; T=os.path.dirname(os.path.abspath(__file__)); OUT=T+'/../../fun/cards'
NAMES=re.findall(r'^    (\w+)\(\) \{',open(T+'/cards.js').read().split('export const CARDS')[1].split('\n};')[0],re.M)
W=512; os.makedirs(OUT,exist_ok=True)
def one(f):
    a=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','format=rgba,alphaextract','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    assert len(a)==W*W,(f,len(a))
    ys=[y for y in range(W) if max(a[y*W:y*W+W])>12]; xs=[x for x in range(W) if max(a[x::W])>12]
    x,y,w,h=xs[0],ys[0],xs[-1]-xs[0]+1,ys[-1]-ys[0]+1
    if min(x,y)==0 or x+w==W or y+h==W: print('упирается в край',os.path.basename(f))
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-vf',f'format=rgba,crop={w}:{h}:{x}:{y}:exact=1,scale=248:248:force_original_aspect_ratio=decrease:flags=lanczos,pad=256:256:(ow-iw)/2:(oh-ih)/2:color=black@0','-c:v','libwebp','-pix_fmt','yuva420p','-quality','86','-compression_level','6','-frames:v','1',f'{OUT}/{NAMES[int(os.path.basename(f)[:4])]}.webp'],check=True)
with ThreadPoolExecutor(4) as p: list(p.map(one,sorted(glob.glob(D+'/png/*.png'))))
