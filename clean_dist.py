import csv
import re
import pymorphy3
import json
from collections import defaultdict, Counter

# ================== НАСТРОЙКИ ==================
FREQ_FILE      = "freqrnc2011.csv"

MIN_IPM_ANSWER = 5      # загадываемые слова: 5–8 (5 — чуть больше слов, 8 — строже)
MIN_IPM_VALID  = 0      # принимаемые попытки: 0 = оставляем почти всё из исходного списка

ALLOW_POS_FOR_VALID = {"NOUN", "ADJF", "VERB", "INFN", "ADVB", "NUMR", "PRTF", "PRTS"}
ONLY_NOUNS_FOR_ANSWER = True
SKIP_PROPER = True

# Слова, которые не хотим видеть в ответах (по желанию)
STOP_WORDS = {"аллах", "аборт", "сатана", "иблис"}
# ===============================================

morph = pymorphy3.MorphAnalyzer()

def norm(w):
    return str(w).lower().replace("ё", "е").strip()

def parse_ipm(v):
    return float(str(v).replace(",", ".").strip())

# ---------- 1. Загружаем freqrnc2011.csv ----------
noun_ipm = {}
all_ipm  = {}

with open(FREQ_FILE, encoding="utf-8-sig") as f:
    sample = f.read(4096)
    f.seek(0)
    delim = "\t" if "\t" in sample else ("," if "," in sample else ";")
    rows = list(csv.reader(f, delimiter=delim))

hdr_i = 0
for i, r in enumerate(rows[:10]):
    if r and str(r[0]).strip().lower() in ("lemma", "лемма"):
        hdr_i = i + 1
        break

for r in rows[hdr_i:]:
    if len(r) < 3:
        continue
    lemma = norm(r[0])
    pos = str(r[1]).strip().lower()
    if not re.fullmatch(r"[а-я]+", lemma):
        continue
    try:
        ipm = parse_ipm(r[2])
    except Exception:
        continue

    if ipm > all_ipm.get(lemma, -1):
        all_ipm[lemma] = ipm
    if pos == "s" and ipm > noun_ipm.get(lemma, -1):
        noun_ipm[lemma] = ipm

print(f"Загружено лемм: {len(all_ipm)} (существительных: {len(noun_ipm)})")

# ---------- 2. Проверка слова ----------
def parse_word(word):
    n = norm(word)
    if not re.fullmatch(r"[а-я]{4,7}", n):
        return None
    p = morph.parse(n)[0]
    lemma = norm(p.normal_form)
    proper = any(t in p.tag for t in ("Name", "Surn", "Patr", "Geox", "Orgn", "Trad", "Abbr"))
    return {
        "word": n,
        "lemma": lemma,
        "pos": p.tag.POS,
        "proper": proper,
        "noun_ipm": noun_ipm.get(lemma, 0),
        "all_ipm": all_ipm.get(lemma, 0),
    }

def keep_answer(word):
    n = norm(word)
    if n in STOP_WORDS:
        return False
    info = parse_word(n)
    if not info:
        return False
    if SKIP_PROPER and info["proper"]:
        return False
    if ONLY_NOUNS_FOR_ANSWER and info["pos"] != "NOUN":
        return False
    return info["noun_ipm"] >= MIN_IPM_ANSWER

def keep_valid(word):
    n = norm(word)
    if n in STOP_WORDS:
        return False
    info = parse_word(n)
    if not info:
        return False
    if SKIP_PROPER and info["proper"]:
        return False
    if info["pos"] not in ALLOW_POS_FOR_VALID:
        return False
    return info["all_ipm"] >= MIN_IPM_VALID

# ---------- 3. Чистим Russian_clean.js ----------
def read_js_array(text, name):
    m = re.search(rf"{name}\s*=\s*\[(.*?)\];", text, re.S)
    if not m:
        return []
    return re.findall(r'["\']([а-яёА-ЯЁ]+)["\']', m.group(1), flags=re.I)

with open("Russian_clean.js", encoding="utf-8") as f:
    js_text = f.read()

valid_raw  = [norm(w) for w in read_js_array(js_text, "VALID_WORDS")]
answer_raw = [norm(w) for w in read_js_array(js_text, "ANSWER_WORDS")]

valid_clean  = sorted(set(w for w in valid_raw  if keep_valid(w)))
answer_clean = sorted(set(w for w in answer_raw if keep_answer(w)))

# все ответы обязательно должны быть в VALID_WORDS
vset = set(valid_clean)
for w in answer_clean:
    if w not in vset:
        valid_clean.append(w)
        vset.add(w)
valid_clean.sort()

print(f"\nRussian_clean.js:")
print(f"  VALID_WORDS:  {len(set(valid_raw))} → {len(valid_clean)}")
print(f"  ANSWER_WORDS: {len(set(answer_raw))} → {len(answer_clean)}")
print("  Длины ANSWER_WORDS:", dict(sorted(Counter(len(w) for w in answer_clean).items())))
print("  Удалены из ANSWER (примеры):", ", ".join(sorted(set(answer_raw) - set(answer_clean))[:20]))
print("  Остались в ANSWER (примеры):", ", ".join(answer_clean[:20]))

with open("Russian_clean_clean.js", "w", encoding="utf-8") as f:
    f.write("export const VALID_WORDS = [\n")
    for w in valid_clean:
        f.write(f'  "{w}",\n')
    f.write("];\n\n// Можно загадывать (без самых редких)\n")
    f.write("export const ANSWER_WORDS = [\n")
    for w in answer_clean:
        f.write(f'  "{w}",\n')
    f.write("];\n")

# ---------- 4. Чистим words.js (для solo) ----------
with open("words.js", encoding="utf-8") as f:
    wt = f.read()

words_raw = sorted(set(norm(w) for w in re.findall(r"[а-яёА-ЯЁ]{4,7}", wt)))
words_valid   = sorted(set(w for w in words_raw if keep_valid(w)))
words_answers = sorted(set(w for w in words_raw if keep_answer(w)))

# Частота слова (по лемме) — для сортировки по сложности
def word_ipm(w):
    info = parse_word(w)
    return info["noun_ipm"] if info else 0

by_len = defaultdict(list)
for w in words_answers:
    by_len[len(w)].append(w)

# Делим ответы каждой длины на 3 уровня по частоте:
# top 35% IPM — easy, следующие 40% — medium, остальные 25% — hard
tiers_by_len = {}
for length, lst in by_len.items():
    lst_sorted = sorted(lst, key=word_ipm, reverse=True)
    n = len(lst_sorted)
    if n < 10:
        tiers_by_len[length] = {"easy": lst_sorted, "medium": [], "hard": []}
        continue
    e_end = max(1, int(n * 0.35))
    m_end = max(e_end + 1, int(n * 0.75))
    tiers_by_len[length] = {
        "easy":   sorted(lst_sorted[:e_end]),
        "medium": sorted(lst_sorted[e_end:m_end]),
        "hard":   sorted(lst_sorted[m_end:]),
    }

print(f"\nwords.js:")
print(f"  всего было: {len(words_raw)}")
print(f"  WORDLE_WORDS (попытки):   {len(words_valid)}")
print(f"  WORDLE_ANSWERS (ответы):  {len(words_answers)}")
print("  Длины WORDLE_ANSWERS:", dict(sorted(Counter(len(w) for w in words_answers).items())))
for length in sorted(tiers_by_len):
    t = tiers_by_len[length]
    print(f"  Уровни для длины {length}: easy {len(t['easy'])}, medium {len(t['medium'])}, hard {len(t['hard'])}")

with open("words_clean.js", "w", encoding="utf-8") as f:
    f.write("window.WORDLE_WORDS = `\n")
    f.write("\n".join(words_valid))
    f.write("\n`.trim().split(/\\s+/);\n\n")
    f.write("window.WORDLE_ANSWERS = `\n")
    f.write("\n".join(words_answers))
    f.write("\n`.trim().split(/\\s+/);\n\n")
    f.write("window.WORDLE_ANSWERS_TIERS = ")
    f.write(json.dumps(tiers_by_len, ensure_ascii=False))
    f.write(";\n")
    f.write("\n`.trim().split(/\\s+/);\n")