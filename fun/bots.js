/* =========================================================================
   Боты соревнования на экране: портреты и характер. Играет за них сервер (server/bots.js),
   здесь только то, что они говорят. Слова совпадают с записями в fun/voice/.
   ========================================================================= */
(function () {
    "use strict";

    // Повод → варианты: [что написать, что сказать]. Рекс дерзит, Лопоухий вредничает, Тихон — кот
    const TALK = {
        rex: {
            attack: [["Щас покажу!", "щас покажу"], ["Смотри, как надо", "смотри как надо"], ["Погнали!", "погнали"], ["Хе-хе", "хе-хе"]],
            hurt: [["Ай!", "ай!"], ["Ой-ой", "ой-ой"], ["Чего?!", "чего"], ["Э?", "э?"]],
            solved: [["Я молния!", "я молния!"], ["Я первый!", "я первый!", true], ["Идеально", "идеально"], ["Красиво", "красиво"], ["Я молодец", "я молодец"]],
            failed: [["Ну и ладно", "ну и ладно"], ["Упс", "упс"], ["Тьфу!", "тьфу!"]]
        },
        lop: {
            attack: [["Хи-хи-хи", "хи-хи-хи"], ["Я тебя одной левой!", "я тебя одной левой"], ["Не забьёшь!", "не забьёшь!"]],
            hurt: [["Мамаа!", "мамаа!"], ["Аааа!", "ааааа!"]],
            solved: [["Готово!", "готово!"], ["Ага!", "ага!"], ["Спасибо за слово!", "спасибо за слово!"]],
            failed: [["Ну всё…", "ну всё"], ["А где все?", "а где все"]]
        },
        cat: {
            attack: [["Мяу.", "meow"], ["Мррр…", "meow"]],
            hurt: [["Фыр!", "meow"], ["МЯУ!", "meow"]],
            solved: [["Мур.", "meow"], ["Мяу. Легко", "meow"]],
            failed: [["Хр-р-р…", "snore"], ["Я спал", "snore"]]
        }
    };
    const VOICE = { rex: "rex", lop: "man" };
    const last = {};

    function face(bot) {
        const pic = new Image(48, 48);
        pic.className = "bot-face";
        pic.alt = "";
        pic.src = `fun/bots/${bot}.webp`;
        return pic;
    }

    // Что бот скажет по этому поводу; first — слово он угадал раньше всех
    function say(bot, what, { first = false } = {}) {
        const lines = ((TALK[bot] || {})[what] || []).filter(line => !line[2] || first), key = bot + what;
        if (!lines.length) return "";
        const fresh = lines.length > 1 ? lines.filter(line => line !== last[key]) : lines;
        const [text, voice] = last[key] = fresh[Math.floor(Math.random() * fresh.length)];
        const sound = window.FunSound;
        if (sound && VOICE[bot]) sound[VOICE[bot]](voice, { vol: .55 });
        else if (sound) sound[voice]();
        return text;
    }

    window.WordleBots = { face, say };
})();
