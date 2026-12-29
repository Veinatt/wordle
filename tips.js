/* =========================================================================
   Подсказки при наведении, одни на всю игру. Элемент описывает подсказку сам:
   data-tip — текст, data-tip-title — заголовок, data-tip-icon — значок,
   data-tip-pic — картинка вместо значка,
   data-tip-tone — цвет плашки под значком (good или bad), data-tip-foot — строка внизу.
   Мышь — наведение, клавиатура — фокус, палец — долгое нажатие. Элемент без своего
   действия ставит data-tip-tap: тогда хватает обычного касания.
   ========================================================================= */
(function () {
    "use strict";

    const WAIT = 350; // мышь должна задержаться, чтобы подсказки не мелькали
    const WARM = 300; // сразу после одной подсказки соседняя появляется без задержки
    const HOLD = 450, TOUCH_LIFE = 6000, EDGE = 8, GAP = 10;

    const make = (tag, className) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        return node;
    };
    const box = make("div", "tip"), arrow = make("span", "tip-arrow"), body = make("div", "tip-body");
    const parts = { tipIcon: make("i"), tipTitle: make("b"), tip: make("p"), tipFoot: make("small") };
    box.id = "tip";
    box.setAttribute("role", "tooltip");
    parts.tipIcon.setAttribute("aria-hidden", "true");
    body.append(parts.tipTitle, parts.tip, parts.tipFoot);
    box.append(parts.tipIcon, body, arrow);

    let anchor = null, by = "", shown = "", muted = null, held = false, timer = 0, lastShown = -WARM;
    const mouse = { x: -1, y: -1 };
    const find = node => node && node.closest ? node.closest("[data-tip]") : null;
    const underMouse = () => find(document.elementFromPoint(mouse.x, mouse.y));
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    function fill() {
        const data = anchor.dataset, key = JSON.stringify(data);
        if (key === shown) return;
        shown = key;
        for (const [name, node] of Object.entries(parts)) {
            node.textContent = data[name] || "";
            node.hidden = !data[name];
        }
        if (data.tipPic) {
            const img = make("img"), icon = data.tipIcon || "";
            img.alt = "";
            img.onerror = () => { if (img.isConnected) parts.tipIcon.textContent = icon; };
            img.src = data.tipPic;
            parts.tipIcon.replaceChildren(img);
            parts.tipIcon.hidden = false;
        }
        box.dataset.tone = data.tipTone || "";
        box.classList.toggle("plain", !data.tipTitle);
    }

    function place() {
        const a = anchor.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, middle = a.left + a.width / 2;
        const above = a.top - GAP - h >= EDGE || a.top > window.innerHeight - a.bottom;
        const x = clamp(middle - w / 2, EDGE, Math.max(EDGE, window.innerWidth - w - EDGE));
        box.dataset.side = above ? "top" : "bottom";
        box.style.left = Math.round(x) + "px";
        box.style.top = Math.round(above ? a.top - GAP - h : a.bottom + GAP) + "px";
        box.style.setProperty("--tip-x", clamp(middle - x, 16, w - 16) + "px");
    }

    function attach(node) {
        if (anchor) anchor.removeAttribute("aria-describedby");
        anchor = node;
        anchor.setAttribute("aria-describedby", "tip");
        fill();
        place();
    }

    // Пока подсказка на экране, кнопку могли сдвинуть, поменять ей текст или нарисовать заново
    function follow() {
        if (!anchor) return;
        if (!anchor.isConnected || !anchor.dataset.tip) {
            const next = by === "mouse" ? underMouse() : null;
            if (!next) return hide();
            attach(next);
        }
        fill();
        place();
        requestAnimationFrame(follow);
    }

    function show(node, how) {
        clearTimeout(timer);
        if (node && !node.isConnected) node = how === "mouse" ? underMouse() : null;
        if (!node) return hide();
        const running = !!anchor;
        // Открытое окно лежит поверх страницы, подсказка из него должна быть внутри
        const home = node.closest("dialog") || document.body;
        if (box.parentNode !== home) home.append(box);
        box.classList.toggle("instant", running || performance.now() - lastShown < WARM);
        by = how;
        attach(node);
        box.classList.add("on");
        if (how === "touch") timer = setTimeout(hide, TOUCH_LIFE);
        if (!running) requestAnimationFrame(follow);
    }

    function hide() {
        clearTimeout(timer);
        if (!anchor) return;
        anchor.removeAttribute("aria-describedby");
        anchor = null;
        lastShown = performance.now();
        box.classList.remove("on", "instant");
    }

    document.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse") return;
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    }, { passive: true });

    document.addEventListener("pointerover", e => {
        if (e.pointerType !== "mouse") return;
        const node = find(e.target);
        if (node && node === anchor) return;
        if (node !== muted) muted = null;
        clearTimeout(timer);
        if (!node || node === muted) return hide();
        if (anchor || performance.now() - lastShown < WARM) show(node, "mouse");
        else timer = setTimeout(() => show(node, "mouse"), WAIT);
    });
    document.documentElement.addEventListener("mouseleave", hide);

    document.addEventListener("pointerdown", e => {
        const node = find(e.target), tap = !!node && "tipTap" in node.dataset, finger = e.pointerType !== "mouse";
        held = false;
        if (tap && !finger) return;
        // Второе касание того же элемента закрывает подсказку
        muted = finger && node !== anchor ? null : node;
        hide();
        if (finger && node) {
            timer = setTimeout(() => {
                held = true;
                show(node, "touch");
            }, HOLD);
        }
    }, true);
    ["pointerup", "pointercancel"].forEach(type => document.addEventListener(type, () => {
        if (!anchor) clearTimeout(timer);
    }, true));

    // Долгое нажатие показало подсказку — самой кнопке оно не достаётся
    document.addEventListener("click", e => {
        if (held) {
            held = false;
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        const node = find(e.target);
        if (node && "tipTap" in node.dataset && node !== muted && node !== anchor) show(node, "touch");
    }, true);

    document.addEventListener("focusin", e => {
        if (e.target.matches(":focus-visible") && find(e.target)) show(find(e.target), "focus");
    });
    document.addEventListener("focusout", () => {
        if (by === "focus") hide();
    });
    // Начали печатать — подсказка не должна закрывать доску
    document.addEventListener("keydown", e => {
        if (e.key === "Tab" || e.key === "Shift") return;
        clearTimeout(timer);
        muted = anchor || muted;
        hide();
    }, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("blur", hide);

    // Подписывает элемент: { title, text, icon, pic, tone, foot, tap }
    window.WordleTip = (node, { title, text, icon, pic, tone, foot, tap }) => {
        const data = { tip: text, tipTitle: title, tipIcon: icon, tipPic: pic, tipTone: tone, tipFoot: foot };
        for (const [name, value] of Object.entries(data)) {
            if (value) node.dataset[name] = value;
            else delete node.dataset[name];
        }
        if (tap) node.dataset.tipTap = "";
        return node;
    };
})();
