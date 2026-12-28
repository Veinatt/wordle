/* Отрисовка: WebGL2, тени, отражения, затенение углов, глубина резкости, свечение */
import { V, M, clamp } from "./math.js";
import { STRIDE } from "./sculpt.js";
import { SHADERS } from "./shaders.js";
import { SIZE, crowd, floors, skins, puffs, panes, beams, lights, marks } from "./scene.js";

const LEVELS = [
    { px: .55e6, msaa: 0, shadow: 1024, ao: false, dof: false, refl: false },
    { px: .95e6, msaa: 2, shadow: 1024, ao: true, dof: true, refl: true },
    { px: 2.0e6, msaa: 4, shadow: 2048, ao: true, dof: true, refl: true }
];
const NO_SHADOW = new Set(["plane", "card", "hull", "lamp", "ray", "truss"]);

export class Stage {
    constructor(canvas) {
        const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
        if (!gl) throw new Error("нет WebGL2");
        this.canvas = canvas;
        this.hdr = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
        this.lazy = gl.getExtension("KHR_parallel_shader_compile");
        const small = window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 4) < 4;
        this.level = small ? 1 : 2;
        this.scale = 1;
        this.slow = 0;
        this.models = {};
    }

    /* ---- Программы ---- */
    async compile() {
        const gl = this.gl, list = Object.entries(SHADERS).map(([name, [vs, fs]]) => {
            const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
                const s = gl.createShader(type);
                gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`);
                gl.compileShader(s);
                gl.attachShader(p, s);
                return s;
            });
            gl.linkProgram(p);
            return { name, p, parts };
        });
        // Сборка идёт в стороне от игры: ждём готовности, а не заставляем браузер замереть
        while (this.lazy && list.some(q => !gl.getProgramParameter(q.p, this.lazy.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 60));
        this.P = {};
        for (const { name, p, parts } of list) {
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Шейдер ${name}: ${parts.map(s => gl.getShaderInfoLog(s)).join("")} ${gl.getProgramInfoLog(p)}`);
            const u = {};
            for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
                const a = gl.getActiveUniform(p, i), n = a.name.replace("[0]", "");
                u[n] = { loc: gl.getUniformLocation(p, a.name), type: a.type };
            }
            this.P[name] = { p, u };
        }
        this.basics();
    }

    basics() {
        const gl = this.gl, n = new Uint8Array(64 ** 3);
        for (let i = 0, s = 7; i < n.length; i++) n[i] = (s = s * 16807 % 2147483647) >> 8;
        this.noise = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_3D, this.noise);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, n);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
        this.sign = this.picture();
        this.live = this.picture();
        this.clip = this.picture();
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        this.empty = gl.createVertexArray();
        this.puffBuf = gl.createBuffer();
        this.puffVao = gl.createVertexArray();
        gl.bindVertexArray(this.puffVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.attach(this.puffBuf, 12, [[1, 4, 0], [2, 4, 4], [3, 4, 8]], 1);
        gl.bindVertexArray(null);
    }

    picture() {
        const gl = this.gl, t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        return t;
    }
    // Обновляет картинку: "sign" — вывески, "live" — живой экран
    paint(which, canvas) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this[which]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
    }

    attach(buf, stride, attrs, div) {
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        attrs.forEach(([loc, size, off]) => {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4);
            gl.vertexAttribDivisor(loc, div);
        });
    }

    /* ---- Модели ---- */
    mesh({ v, i }) {
        const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), inst = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vb);
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        this.attach(vb, STRIDE, [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10], [4, 1, 12]], 0);
        this.attach(inst, SIZE, [[5, 4, 0], [6, 4, 4], [7, 4, 8], [8, 4, 12], [9, 4, 16]], 1);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return { vao, vb, ib, inst, n: i.length, count: 0 };
    }
    add(name, data) {
        const m = this.mesh(data);
        if (data.lods) {
            m.size = data.size;
            m.lods = [m, ...data.lods.map(l => this.mesh(l))];
        }
        this.models[name] = m;
    }
    fill(m, data) {
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, m.inst);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
        m.count = data.length / SIZE;
    }
    // Кадр готового видео
    film(video) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.clip);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    }
    // which: undefined — всё, 1 — только зависящее от слова, 0 — только то, что уже есть в видео
    only(list, tag, which) {
        if (which === undefined) return list;
        const own = marks.get(tag);
        return list.filter((_, i) => own[Math.floor(i / SIZE)] === which);
    }
    // Далёким и мелким копиям хватает упрощённой сетки
    upload(cam, which) {
        this.which = which;
        for (const [name, all] of crowd) {
            if (!all.length) continue;
            const m = this.models[name], list = this.only(all, name, which);
            if (!m) throw new Error("нет модели " + name);
            if (!m.lods) {
                this.fill(m, list);
                continue;
            }
            const parts = m.lods.map(() => []);
            for (let i = 0; i < list.length; i += SIZE) {
                const s = m.size * Math.max(Math.hypot(list[i], list[i + 4], list[i + 8]), Math.hypot(list[i + 1], list[i + 5], list[i + 9]));
                const d = Math.max(.01, Math.hypot(list[i + 3] - cam.e[0], list[i + 7] - cam.e[1], list[i + 11] - cam.e[2]) - s / 2), f = s / (2 * d * cam.z);
                const p = parts[f > .34 ? 0 : f > .10 ? 1 : 2];
                for (let j = 0; j < SIZE; j++) p.push(list[i + j]);
            }
            m.lods.forEach((l, k) => this.fill(l, parts[k]));
        }
    }

    /* ---- Поверхности кадра ---- */
    target(w, h, filter) {
        const gl = this.gl, tex = gl.createTexture(), fbo = gl.createFramebuffer();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter || gl.LINEAR);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fbo, w, h };
    }
    depth(w, h, compare) {
        const gl = this.gl, tex = gl.createTexture(), fbo = gl.createFramebuffer();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, compare ? gl.LINEAR : gl.NEAREST);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        if (compare) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
        return { tex, fbo, w, h };
    }
    free() {
        const gl = this.gl, T = this.T;
        if (!T) return;
        [T.scene, T.depth, T.ao, T.ao2, T.lit, T.dof, T.shadow, ...T.mips].forEach(x => {
            if (!x) return;
            gl.deleteFramebuffer(x.fbo);
            gl.deleteTexture(x.tex);
        });
        gl.deleteFramebuffer(T.fbo);
        [T.color, T.z].forEach(r => gl.deleteRenderbuffer(r));
        this.T = null;
    }
    resize(cssW, cssH) {
        const q = LEVELS[this.level], gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const k = Math.min(dpr, Math.sqrt(q.px / (cssW * cssH))) * this.scale, w = Math.max(16, Math.round(cssW * k)), h = Math.max(16, Math.round(cssH * k)), key = `${w}x${h}x${this.level}`;
        if (this.T && this.key === key) return;
        this.free();
        this.key = key;
        this.canvas.width = w;
        this.canvas.height = h;
        const fmt = this.hdr ? gl.RGBA16F : gl.RGBA8, most = gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)[0] || 0, samples = Math.min(q.msaa, most);
        const store = f => {
            const r = gl.createRenderbuffer();
            gl.bindRenderbuffer(gl.RENDERBUFFER, r);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, w, h);
            return r;
        };
        const T = this.T = { w, h, color: store(fmt), z: store(gl.DEPTH_COMPONENT24), fbo: gl.createFramebuffer() };
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.color);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.z);
        T.scene = this.target(w, h);
        T.depth = this.depth(w, h, false);
        T.lit = this.target(w, h);
        const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1);
        if (q.ao) {
            T.ao = this.target(a, b);
            T.ao2 = this.target(a, b);
        }
        if (q.dof) T.dof = this.target(a, b);
        T.mips = [2, 4, 8, 16, 32].map(d => this.target(Math.max(1, w / d | 0), Math.max(1, h / d | 0)));
        T.shadow = this.depth(q.shadow, q.shadow, true);
    }
    // Видео заполняет экран с обрезкой краёв, а не сжимается
    fit(cover) {
        this.canvas.style.objectFit = cover ? "cover" : "";
    }
    // Если видеокарта не тянет, сначала падает разрешение, потом качество
    // С видео наоборот: мелкая картинка испортила бы его, поэтому сначала качество
    adapt(dt, clip) {
        if (dt > .25 || document.hidden) return;
        this.slow = dt > .026 ? this.slow + 1 : Math.max(0, this.slow - 1);
        if (this.slow < 14) return;
        this.slow = -12;
        if (clip && this.level > 0) this.level--;
        else if (this.scale > .62) this.scale *= .8;
        else if (this.level > 0) {
            this.level--;
            this.scale = .9;
        }
    }

    /* ---- Кадр ---- */
    use(name, values) {
        const gl = this.gl, { p, u } = this.now = this.P[name];
        gl.useProgram(p);
        this.set(values);
    }
    set(values) {
        const gl = this.gl, u = this.now.u;
        for (const k in values) {
            const q = u[k], v = values[k];
            if (!q || v === undefined) continue;
            if (q.type === gl.FLOAT) gl.uniform1f(q.loc, v);
            else if (q.type === gl.FLOAT_VEC2) gl.uniform2fv(q.loc, v);
            else if (q.type === gl.FLOAT_VEC3) gl.uniform3fv(q.loc, v);
            else if (q.type === gl.FLOAT_VEC4) gl.uniform4fv(q.loc, v);
            else if (q.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(q.loc, false, v);
            else gl.uniform1i(q.loc, v);
        }
    }
    bind(unit, tex, kind) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(kind || gl.TEXTURE_2D, tex);
    }
    draw(m, n) {
        const gl = this.gl;
        if (!n) return;
        gl.bindVertexArray(m.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, n);
    }
    drawAll(shadow) {
        const gl = this.gl;
        for (const [name, list] of crowd) {
            if (!list.length || (shadow && NO_SHADOW.has(name))) continue;
            const m = this.models[name];
            if (!m.lods) this.draw(m, m.count);
            else m.lods.forEach(l => this.draw(l, l.count));
        }
        if (!skins.length) return;
        this.set({ uSkin: 1 });
        for (const s of skins) {
            if (this.which !== undefined && s.own !== this.which) continue;
            const m = this.models[s.name];
            this.fill(m, s.data);
            this.set({ uB: s.bones });
            this.draw(m, 1);
        }
        this.set({ uSkin: 0 });
    }
    drawFloors() {
        for (const [name, list] of floors) if (list.length) {
            const m = this.models[name];
            if (!m) throw new Error("нет модели " + name);
            this.fill(m, this.only(list, "_" + name, this.which));
            this.draw(m, m.count);
            const things = crowd.get(name); // та же модель бывает и предметом
            if (things && things.length) this.fill(m, this.only(things, name, this.which));
        }
    }
    drawPuffs(U, cam, basis, mirror) {
        const gl = this.gl;
        if (this.which === 1) puffs.splice(0, puffs.length, ...puffs.filter(p => p.own));
        if (!puffs.length) return;
        if (!mirror) puffs.sort((a, b) => V.dot(V.sub(b, cam.e), basis.f) - V.dot(V.sub(a, cam.e), basis.f));
        gl.bindBuffer(gl.ARRAY_BUFFER, this.puffBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(puffs.flat()), gl.DYNAMIC_DRAW);
        this.use("puff", { ...U, uR: basis.r, uU: basis.u, uF: basis.f, sDepth: 2, uSoft: mirror ? 0 : 1 });
        gl.bindVertexArray(this.puffVao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, puffs.length);
    }
    drawBeams(U, soft) {
        const gl = this.gl;
        if (!beams.length) return;
        this.use("beam", { ...U, uShadow: 0, uSkin: 0, sDepth: 2, uSoft: soft });
        gl.blendFunc(gl.ONE, gl.ONE);
        for (const b of beams) {
            if (this.which === 1 && !b.own) continue;
            this.fill(this.models[b.name], b.data);
            this.draw(this.models[b.name], 1);
        }
    }

    /* shot: cam {e, t, z, r}, world — свет и небо, focus [расстояние, сила], post — обработка, over — поверх игры */
    render(shot) {
        const gl = this.gl, T = this.T, q = LEVELS[this.level], { cam, world: w, over } = shot, time = shot.time || 0;
        const aspect = T.w / T.h, near = w.near || .08, far = w.far || 260, sun = V.norm(w.sun);
        const basis = M.basis(cam.e, cam.t, cam.r || 0), vp = M.mul(M.perspective(cam.z, aspect, near, far), M.view(cam.e, basis));
        const clip = !!shot.clip;
        this.upload(cam, clip ? 1 : undefined);
        const [sc, sr] = w.sh || [cam.t, 6], se = [0, 1, 2].map(i => sc[i] + sun[i] * sr * 3), sm = M.mul(M.ortho(sr, sr * 3.2), M.view(se, M.basis(se, sc)));
        sm[14] -= 1;
        const pt = new Float32Array(24), pc = new Float32Array(24);
        lights.forEach((l, i) => {
            pt.set(l.slice(0, 3), i * 4);
            pc.set(l.slice(3, 7), i * 4);
        });
        const sky = w.sky || {}, refl = !over && !clip && q.refl && w.mirror !== undefined && [...floors.values()].some(l => l.length);
        const U = {
            uVP: vp, uSh: sm, uEye: cam.e, uSun: sun, uSunC: w.sunC, uUp: w.up, uDn: w.dn, uRimA: w.rimA || [0, 0, 0], uRimB: w.rimB || [0, 0, 0], uFog: w.fog || [0, 0, 0, 0],
            qPt: pt, qPc: pc, uT: time, uFloor: w.mirror || 0, uMirror: 0, sN3: 5, uShR: .0014 + .006 / sr, uShB: sr * .0034, uNF: [near, far, 0, 0],
            uS0: sky.top || [0, 0, 0], uS1: sky.mid || [0, 0, 0], uS2: sky.low || [0, 0, 0], uS3: sky.land || [0, 0, 0], uSd: sky.sun || [0, 0, 0], uSk: [sky.clouds || 0, sky.stars || 0, sky.disk || 0, sky.bands || 0],
            uFlat: w.flat ? 1 : 0
        };
        this.bind(5, this.noise, gl.TEXTURE_3D);

        // Тень
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.depthFunc(gl.LEQUAL);
        gl.disable(gl.BLEND);
        const shadows = () => {
            this.bind(4, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, T.shadow.fbo);
            gl.viewport(0, 0, T.shadow.w, T.shadow.h);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1.5, 3);
            this.use("shadow", { ...U, uShadow: 1, uSkin: 0 });
            this.drawAll(true);
            gl.disable(gl.POLYGON_OFFSET_FILL);
        };
        shadows();

        // Сцена
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
        gl.viewport(0, 0, T.w, T.h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
        this.bind(4, T.shadow.tex);
        this.bind(0, this.sign);
        this.bind(1, this.live);
        const solid = { ...U, uShadow: 0, uSkin: 0, sSign: 0, sLive: 1, sSh: 4, uGlass: 0, uRefl: 0, uCatch: 0 };
        const drawSky = abs => {
            if (over) return;
            this.use("sky", { ...U, uR: basis.r, uU: basis.u, uF: basis.f, uTan: [cam.z * aspect, cam.z], uAbs: abs });
            gl.bindVertexArray(this.empty);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        if (clip) {
            // Отражение плиток в полу — отдельной картинкой: всё остальное в нём только заслоняет
            const mirror = q.refl && w.mirror !== undefined && [...floors.values()].some(l => l.length);
            if (mirror) {
                const R = { uMirror: 1, uEye: [cam.e[0], 2 * w.mirror - cam.e[1], cam.e[2]] };
                this.use("solid", { ...solid, ...R });
                this.drawAll(false);
                this.upload(cam, 0);
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ZERO, gl.ZERO);
                this.use("solid", { ...solid, ...R, uCatch: 1 });
                this.drawAll(false);
                gl.disable(gl.BLEND);
                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fbo);
                gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fbo);
                gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
                gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
                this.bind(3, T.scene.tex);
            }
            // Видео — задник. Потом невидимо ставим всё, что в нём есть: оно закрывает плитки и ловит их тень
            gl.disable(gl.DEPTH_TEST);
            this.bind(0, this.clip);
            this.use("video", { sTex: 0 });
            gl.bindVertexArray(this.empty);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            this.bind(0, this.sign);
            gl.enable(gl.DEPTH_TEST);
            // Глубину отражения чистим только здесь: сразу после копирования драйвер теряет картинку
            gl.clear(gl.DEPTH_BUFFER_BIT);
            // Сначала вся глубина, потом тень: иначе она просвечивала бы сквозь ближние предметы
            this.upload(cam, 0);
            this.use("solid", { ...solid, uCatch: 1 });
            gl.colorMask(false, false, false, false);
            this.drawFloors();
            this.drawAll(false);
            gl.colorMask(true, true, true, true);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
            this.drawFloors();
            this.drawAll(false);
            if (mirror) {
                gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
                this.use("solid", { ...solid, uCatch: 2, sMir: 3 });
                this.drawFloors();
                this.bind(3, null);
            }
            gl.disable(gl.BLEND);
            gl.depthMask(true);
            // Тень на самих плитках — от всех
            this.upload(cam);
            shadows();
            this.upload(cam, 1);
            gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
            gl.viewport(0, 0, T.w, T.h);
            this.bind(4, T.shadow.tex);
            this.use("solid", solid);
            this.drawFloors();
            this.drawAll(false);
        } else if (refl) {
            const eye = [cam.e[0], 2 * w.mirror - cam.e[1], cam.e[2]], R = { uMirror: 1, uEye: eye };
            this.use("solid", { ...solid, ...R });
            this.drawAll(false);
            drawSky(1);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            this.drawPuffs({ ...U, uMirror: 1 }, cam, basis, true);
            this.drawBeams({ ...U, ...R }, 0);
            gl.depthMask(true);
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ZERO);
            this.use("solid", { ...solid, uRefl: 1 });
            this.drawFloors();
            gl.disable(gl.BLEND);
            this.use("solid", solid);
            this.drawAll(false);
        } else {
            this.use("solid", solid);
            this.drawFloors();
            this.drawAll(false);
            drawSky(0);
        }
        // Глубина нужна дыму, затенению и резкости
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.depth.fbo);
        gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo);
        this.bind(2, T.depth.tex);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        if (panes.length) {
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            this.use("solid", { ...solid, uGlass: 1 });
            for (const p of panes) {
                if (this.which === 1 && !p.own) continue;
                this.fill(this.models[p.name], p.data);
                this.draw(this.models[p.name], 1);
            }
        }
        this.drawBeams({ ...U, uF: basis.f }, 1);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        this.drawPuffs(U, cam, basis, false);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);

        // Обработка
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fbo);
        gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindVertexArray(this.empty);
        const pass = (to, name, u) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
            gl.viewport(0, 0, to ? to.w : T.w, to ? to.h : T.h);
            this.use(name, u);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const glow = src => {
            T.mips.forEach((m, i) => {
                this.bind(0, src.tex);
                pass(m, "down", { sTex: 0, uPx: [.5 / src.w, .5 / src.h], uFirst: i ? 0 : 1 });
                src = m;
            });
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
            for (let i = T.mips.length - 1; i > 0; i--) {
                this.bind(0, T.mips[i].tex);
                pass(T.mips[i - 1], "up", { sTex: 0, uPx: [1 / T.mips[i].w, 1 / T.mips[i].h] });
            }
            gl.disable(gl.BLEND);
        };
        const p = shot.post || {};
        if (over) {
            glow(T.scene);
            this.bind(0, T.scene.tex);
            this.bind(1, T.mips[0].tex);
            pass(null, "over", { sTex: 0, sBloom: 1, uExpo: w.expo || 1, uBloom: p.bloom ?? .22, uFade: 1, uFlashC: p.flash || [0, 0, 0, 0] });
            return;
        }
        if (q.ao && !clip) {
            pass(T.ao, "ssao", { sDepth: 2, uTan: [cam.z * aspect, cam.z], uPx: [1 / T.ao.w, 1 / T.ao.h], uNF: [near, far, 0, 0], uRad: w.ao || .45 });
            this.bind(0, T.ao.tex);
            pass(T.ao2, "blur", { sTex: 0, uPx: [1 / T.ao.w, 1 / T.ao.h] });
            this.bind(1, T.ao2.tex);
        }
        this.bind(0, T.scene.tex);
        const f = shot.focus || [6, 0];
        pass(T.lit, "lit", { sTex: 0, sAo: 1, sDepth: 2, uNF: [near, far, 0, 0], uFocus: clip ? [6, 0] : f, uAo: q.ao && !clip ? .62 : 0 });
        const dof = q.dof && !clip;
        if (dof) {
            this.bind(0, T.lit.tex);
            pass(T.dof, "dof", { sTex: 0, uRes: [T.dof.w, T.dof.h], uMax: .020 });
        }
        glow(T.lit);
        this.bind(0, T.lit.tex);
        this.bind(1, T.mips[0].tex);
        this.bind(2, dof ? T.dof.tex : T.lit.tex);
        pass(null, "final", {
            sTex: 0, sBloom: 1, sDof: 2, uUseDof: dof ? 1 : 0, uRes: [T.w, T.h], uT: time, uWhip: p.whip || [0, 0], uTint: [...(p.tint || [1, 1, 1]), p.vignette ?? .60], uRing: p.ring || [0, 0, 0, 0],
            uIris: p.iris || [.5, .5, 9, 0], uCA: p.ca ?? 1, uZoom: p.zoom || 0, uFade: p.fade ?? 1, uFlash: clamp(p.flash || 0), uGrain: p.grain ?? .032, uSat: p.sat ?? 1.1, uExpo: w.expo || .95,
            uBloom: p.bloom ?? .16, uBars: p.bars || 0, uGlitch: p.glitch || 0
        });
    }

    dispose() {
        this.free();
        this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
}
