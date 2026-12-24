"""Сборка словарей игры.

Берём только существительные в именительном падеже единственного числа,
длиной 4–7 букв. Буква «ё» хранится как «е».

  VALID_WORDS  — всё, что принимается как попытка: словарь pymorphy3 (OpenCorpora)
                 плюс freqrnc2011.csv.
  ANSWER_WORDS — что игра загадывает: только частотные слова из freqrnc2011.csv.

Запуск из корня репозитория:
  pip install pymorphy3
  python clean_dist.py
"""
import csv
import json
import re
import sys
from collections import Counter

import pymorphy3

sys.stdout.reconfigure(encoding="utf-8")

# ================== НАСТРОЙКИ ==================
FREQ_FILE = "freqrnc2011.csv"
LENGTHS = (4, 5, 6, 7)

MIN_IPM_ANSWER = 5  # загадываемые слова: 5–8 (5 — больше слов, 8 — строже)

# Доли уровней сложности «против бота»: самые частые слова — easy
EASY_SHARE = 0.35
MEDIUM_SHARE = 0.40

# Корневые копии игра не читает, но держим их одинаковыми с рабочими файлами
SERVER_OUT = ("server/Russian_clean.js", "Russian_clean.js", "Russian_clean_clean.js")
CLIENT_OUT = ("words.js", "words_clean.js")

# Имена, фамилии, топонимы, организации, аббревиатуры, опечатки
BAD_TAGS = {"Name", "Surn", "Patr", "Geox", "Orgn", "Trad", "Abbr", "Init", "Erro"}

# Не принимаем вообще
STOP_WORDS = set("""
аллах аборт сатана иблис
ахуй блядь гандон говнюк говно еблан жидовка жопа мудак мудила нигерец нигерка
пидарас пидор пидорас пиздец пизда хуйня чурка шлюха шмара
""".split())

# Принимаем как попытку, но не загадываем: грубое и неприятное, слова, которые
# в первую очередь не существительные, устаревшие написания и имена
NOT_ANSWERS = set("""
дерьмо задница моча негр оргазм секс сука стерва гестапо рейх фриц фюрер
ближний весь второе главное дружка должное малое мертвый новое первое пленный
полвека полгода полчаса пьяный раненый спасибо среднее третья целое
брэнд лада
""".split())
# ===============================================

WORD_RE = re.compile(r"[а-я]{%d,%d}" % (min(LENGTHS), max(LENGTHS)))
morph = pymorphy3.MorphAnalyzer()


def norm(w):
    return str(w).lower().replace("ё", "е").strip()


def is_singular_noun(word):
    for p in morph.parse(word):
        if not p.is_known or p.tag.POS != "NOUN":
            continue
        if p.tag.case != "nomn" or p.tag.number != "sing":
            continue
        if not any(t in p.tag for t in BAD_TAGS):
            return True
    return False


def load_noun_ipm():
    ipm = {}
    with open(FREQ_FILE, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            word = norm(row["Lemma"])
            if row["PoS"] == "s" and WORD_RE.fullmatch(word):
                ipm[word] = max(ipm.get(word, 0.0), float(row["Freq(ipm)"]))
    return ipm


def build_tiers(answers, ipm):
    tiers = {}
    for length in LENGTHS:
        words = sorted((w for w in answers if len(w) == length), key=lambda w: (-ipm[w], w))
        easy_end = int(len(words) * EASY_SHARE)
        medium_end = int(len(words) * (EASY_SHARE + MEDIUM_SHARE))
        tiers[length] = {
            "easy": sorted(words[:easy_end]),
            "medium": sorted(words[easy_end:medium_end]),
            "hard": sorted(words[medium_end:]),
        }
    return tiers


def js_array(name, words):
    return f"export const {name} = [\n" + "".join(f'  "{w}",\n' for w in words) + "];\n"


def js_text(name, words):
    return f"window.{name} = `\n" + "\n".join(words) + "\n`.trim().split(/\\s+/);\n"


def write_all(paths, text):
    for path in paths:
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)


def main():
    ipm = load_noun_ipm()
    candidates = {norm(item[0]) for item in morph.dictionary.words.iteritems()} | set(ipm)
    valid = sorted(
        w for w in candidates
        if WORD_RE.fullmatch(w) and w not in STOP_WORDS and is_singular_noun(w)
    )
    answers = [w for w in valid if ipm.get(w, 0) >= MIN_IPM_ANSWER and w not in NOT_ANSWERS]
    tiers = build_tiers(answers, ipm)

    write_all(
        SERVER_OUT,
        js_array("VALID_WORDS", valid)
        + "\n// Можно загадывать (без самых редких)\n"
        + js_array("ANSWER_WORDS", answers),
    )
    write_all(
        CLIENT_OUT,
        js_text("WORDLE_WORDS", valid) + "\n"
        + js_text("WORDLE_ANSWERS", answers) + "\n"
        + "window.WORDLE_ANSWERS_TIERS = "
        + json.dumps(tiers, ensure_ascii=False, separators=(",", ":")) + ";\n",
    )

    for name, words in (("VALID_WORDS", valid), ("ANSWER_WORDS", answers)):
        print(f"{name}: {len(words)}", dict(sorted(Counter(map(len, words)).items())))


if __name__ == "__main__":
    main()
