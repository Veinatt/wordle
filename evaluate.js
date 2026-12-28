(function (root) {
    "use strict";

    function normalize(s) {
        return String(s || "").toLowerCase().replace(/ё/g, "е").trim();
    }

    function evaluate(guess, answer) {
        const n = answer.length;
        const result = new Array(n).fill("absent");
        const counts = {};
        for (let i = 0; i < n; i++) counts[answer[i]] = (counts[answer[i]] || 0) + 1;
        for (let i = 0; i < n; i++) {
            if (guess[i] === answer[i]) {
                result[i] = "correct";
                counts[guess[i]]--;
            }
        }
        for (let i = 0; i < n; i++) {
            if (result[i] === "correct") continue;
            const ch = guess[i];
            if (counts[ch] > 0) {
                result[i] = "present";
                counts[ch]--;
            }
        }
        return result;
    }

    // Подходит ли слово под всё, что уже известно: открытые цвета и подсказки
    // known: guesses — [{ guess, result }], letters — { место: буква }, has — буквы есть, gone — букв нет
    function fits(word, known) {
        const letters = known.letters || {};
        return (known.guesses || []).every(g => g.guess !== word && evaluate(g.guess, word).join() === g.result.join()) &&
            Object.keys(letters).every(i => word[i] === letters[i]) &&
            (known.has || []).every(ch => word.includes(ch)) &&
            !(known.gone || []).some(ch => word.includes(ch));
    }

    const api = { normalize: normalize, evaluate: evaluate, fits: fits };
    root.WordleShared = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
