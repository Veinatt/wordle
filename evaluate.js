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

    const api = { normalize: normalize, evaluate: evaluate };
    root.WordleShared = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
