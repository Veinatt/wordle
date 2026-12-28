#!/bin/bash
# Картинки карт: cards.sh <рабочая папка> [кадры через запятую] [spp]. PW — путь к playwright-core/index.mjs, как в clips.sh
D=$(realpath "$1"); cd "$(dirname "$0")"
timeout 100 node dump.mjs $D/cards cards ОБЛИК 1/1 2>&1 | cut -c1-300
ssh -n renderpc 'if not exist D:\wordle-film\src_cards mkdir D:\wordle-film\src_cards'
scp -q *.py renderpc:D:/wordle-film/src_cards/; scp -qr $D/cards/cards_w renderpc:D:/wordle-film/bake/
F=${2:-$(seq -s, 0 33)}
ssh -n renderpc "D:\\Programs\\Blender\\blender.exe -b --factory-startup -P D:/wordle-film/src_cards/render.py -- D:/wordle-film/bake/cards_w D:/wordle-film/out/cards --frames $F --w 512 --spp ${3:-64} --still --alpha" 2>&1 | grep -aE "Error|Traceback|line|КАДР" | tail -4
mkdir -p $D/cards/png; scp -q "renderpc:D:/wordle-film/out/cards/*.png" $D/cards/png/
python3 cards_fit.py "$D"
