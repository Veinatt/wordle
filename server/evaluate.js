// Приходит от клиента и бывает чем угодно: String от объекта с испорченным toString бросил бы ошибку
export function normalize(s) {
  return (typeof s === "string" ? s : "").toLowerCase().replace(/ё/g, "е").trim();
}

export function evaluate(guess, answer) {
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