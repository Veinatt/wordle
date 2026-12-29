#!/bin/bash
# Готовит видео для игры: сцены из движка -> Blender на ПК с видеокартой -> <черновики>/clips/<мультик>_{w,p}.mp4
# clips.sh <папка для черновиков> <мультик>...
# HOST — куда ходить по ssh, FAR — рабочая папка там (в ней src/, bake/, out/), BLENDER — путь к Blender, PW — playwright-core/index.mjs.
# Можно запускать повторно: готовые кадры пропускаются. Изменилась сцена — кадры лягут в новую папку.
set -u
DIR=$(cd "$(dirname "$0")" && pwd); TMP=$(realpath "$1"); shift
HOST=${HOST:-renderpc}; FAR=${FAR:-D:/wordle-film}; BLENDER=${BLENDER:-D:/Programs/Blender/blender.exe}
export HOST FAR BLENDER TMP
mkdir -p "$TMP/bake" "$TMP/png" "$TMP/clips" "$TMP/log"
cd "$DIR" || exit 1

if [[ ! ${VIDEO:-} ]]; then      # VIDEO=1 — кадры уже есть, только собрать видео
# 1. Сцены без слова
for id in "$@"; do echo "$id 16/9"; echo "$id 1/2"; done |
    BAKE=1 xargs -P 4 -L 1 bash -c 'node dump.mjs "$TMP/bake" "$0" ОБЛИК "$1" | cut -c1-120'
scp -q ./*.py "$HOST:$FAR/src/" || exit 1
for id in "$@"; do scp -qr "$TMP/bake/${id}_w" "$TMP/bake/${id}_p" "$HOST:$FAR/bake/" || exit 1; done

fi
mark() { cat "$TMP/bake/$1/data.bin" "$TMP/bake/$1/film.json" | md5sum | cut -c1-8; }

# 2. Кадры: три Blender сразу. Широкий кадр делим на две части
job() {
    local tag=$1 out=$2 from=$3 to=$4 w=1280 try log="$TMP/log/$1.$3.log"
    [[ $tag == *_p ]] && w=720
    for try in 1 2 3; do
        ssh -n -o ServerAliveInterval=30 "$HOST" "${BLENDER//\//\\} -b --factory-startup -P $FAR/src/render.py -- $FAR/bake/$tag $FAR/out/$out --w $w --a $from --b $to --spp ${SPP:-64}" > "$log" 2>&1
        # Blender выходит с нулём и после ошибки в скрипте
        grep -qE "Error|Traceback" "$log" || [[ ! -s $log ]] || break
        echo "повтор $tag $from (попытка $try): $(grep -E Error "$log" | tail -1)"; sleep 20
    done
    echo "$(date +%H:%M) $tag $from: $(grep -aE 'КАДР|Error' "$log" | tail -1)"
}
export -f job
for id in "$@"; do
    w=${id}_w; p=${id}_p
    echo "$w $w.$(mark $w) 0 150"; echo "$p $p.$(mark $p) 0 100000"; echo "$w $w.$(mark $w) 150 100000"
done | if [[ ${VIDEO:-} ]]; then cat > /dev/null; else xargs -P 3 -L 1 bash -c 'job "$@"' _; fi

# 3. Видео. Дымка съедает чёрный, поэтому чуть добавляем контраста. Остальное делает обработка в самой игре
LOOK="curves=all='0/0 0.1/0.08 0.25/0.22 0.5/0.505 0.75/0.775 1/1',eq=saturation=1.06"
for id in "$@"; do
    for k in w p; do
        tag=${id}_$k; out=$tag.$(mark $tag); png=$TMP/png/$out; mkdir -p "$png"
        want=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["N"])' "$TMP/bake/$tag/film.json")
        [[ ${VIDEO:-} ]] || scp -q "$HOST:$FAR/out/$out/*.png" "$png/"
        have=$(find "$png" -name '*.png' | wc -l)
        [[ $want == "$have" ]] || { echo "ПРОПУСК $tag: кадров $have из $want"; continue; }
        ffmpeg -v error -y -framerate 30 -i "$png/%04d.png" -vf "format=rgb24,$LOOK" -c:v libx264 -preset slower -tune animation -crf "${CRF:-27}" -pix_fmt yuv420p \
            -color_primaries bt709 -color_trc bt709 -colorspace bt709 -g 90 -movflags +faststart -an "$TMP/clips/$tag.mp4" \
            && echo "готово $tag: $have кадров, $(du -k "$TMP/clips/$tag.mp4" | cut -f1) КБ"
    done
done
