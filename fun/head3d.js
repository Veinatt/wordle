/* Объёмная летающая голова: модели из Blender (tools/film/models.py, имена на h) и свой лёгкий рендер на маленьком холсте.
   Большой движок ради неё не крутится. Облик o — тот же, что у рисованной головы в head.js.
   Единица — ширина головы, y вверх, z к зрителю */
import { M, V, TAU, clamp, lerp, seg, hash } from "./film/math.js";
import { load } from "./film/baked.js";

const { mul, trs, box } = M, { sin, cos, max, min, abs, PI } = Math;
const PARTS = ["hHead", "hEar", "hEye", "hLid", "hHair", "hBrow", "hTongue", "hSpring", "hRim", "hRex", "hBrick", "hMonocle", "brain"];
const MOUTH = -.25, CUT = .365, FAR = 7;

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec2 k;
uniform mat4 M, P; uniform vec4 face; // челюсть, улыбка, перекос улыбки, лицо ли это
out vec3 at, nr, own; out vec4 col; flat out float mat;
void main() {
    vec3 q = p, m = n;
    if (face.w > .5) {
        float front = smoothstep(.0, .18, p.z), x = p.x / .2, near = exp(-pow((p.y + .25) / .13, 2.));
        q.y += (face.y + face.z * clamp(x, -1., 1.) * .5) * .062 * (min(x * x, 2.2) - .45) * near * front * exp(-max(0., abs(x) - 1.) * 2.2);
        q.x *= 1. + face.y * .10 * near * front;
        float a = face.x * .52 * k.x, s = sin(a), c1 = cos(a); // челюсть: поворот вокруг сустава и немного вниз
        vec3 h = vec3(0., -.10, -.12);
        q -= h; q.yz = vec2(c1 * q.y - s * q.z, s * q.y + c1 * q.z); q += h;
        q.y -= face.x * .13 * k.x;
        m.yz = vec2(c1 * m.y - s * m.z, s * m.y + c1 * m.z);
    }
    vec4 w = M * vec4(q, 1.);
    at = w.xyz; nr = mat3(M) * m; own = p; col = c; mat = k.y;
    gl_Position = P * w;
}`;
const FS = `#version 300 es
precision highp float;
in vec3 at, nr, own; in vec4 col; flat in float mat;
uniform vec4 cut, eye, tint; uniform float flip; // срез черепа; зрачок: x, y, размер; краснота
out vec4 o;
float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
    if (cut.x != 0. && (own.y - cut.y) * cut.x > 0.) discard;
    vec3 N = normalize(nr) * flip * (gl_FrontFacing ? 1. : -1.), E = normalize(vec3(0., 0., ${FAR}.) - at), c = col.rgb;
    float ao = col.a, rough = .55, spec = .04, metal = 0., soft = 0., coat = 0.;
    int m = int(mat + .5);
    if (cut.x != 0. && !gl_FrontFacing && own.y > .05) { c = vec3(.62, .10, .09); m = 6; }
    if (m == 5) { o = vec4(min(c, 1.), 1.); return; }
    if (m == 1) {
        soft = 1.; rough = .46;
        vec3 q = own * 46.; float a = ns(q);
        N = normalize(N + (vec3(ns(q + vec3(.7,0,0)), ns(q + vec3(0,.7,0)), ns(q + vec3(0,0,.7))) - a) * .20);
        c *= .93 + .14 * a; c = mix(c, c * vec3(1.5, .42, .36), tint.a);
    } else if (m == 2) { rough = .4; N = normalize(N + (vec3(ns(own * 30.), ns(own * 30. + 9.), ns(own * 30. + 21.)) - .5) * .35); }
    else if (m == 3) { rough = .24; }
    else if (m == 4) { rough = .26; metal = 1.; spec = 1.; }
    else if (m == 6) { rough = .16; soft = .6; coat = .3; }
    else if (m == 9) { rough = .38; soft = .4; }
    else if (m == 7) { // глаз: белок с жилками, радужка, зрачок
        vec3 u = normalize(own), g = normalize(vec3(eye.xy, 1.)); float d = acos(clamp(dot(u, g), -1., 1.)), r = eye.z;
        float vein = smoothstep(.62, .5, abs(ns(u * 7.) - .5) * 9. + .3) * smoothstep(.8, 1.4, d); c = mix(c, vec3(.75, .16, .12), vein * .5);
        vec3 t = u - g; float ray = ns(vec3(atan(t.y, t.x) * 5., 3., 7.));
        vec3 iris = mix(vec3(.85, .42, .06), vec3(.30, .09, .02), smoothstep(r * .8, r * 1.62, d)) * (.65 + .6 * ray);
        c = mix(c, iris, smoothstep(.03, -.03, d - r * 1.62)); c = mix(c, vec3(.02, .01, .01), smoothstep(.035, 0., abs(d - r * 1.62)) * .7);
        c = mix(c, vec3(.004), smoothstep(.03, -.03, d - r)); rough = .08; coat = .5; ao = mix(1., ao, .3);
    }
    vec3 sum = vec3(0.); float nv = max(dot(N, E), .02);
    for (int i = 0; i < 3; i++) { // ключевой слева сверху, заполняющий справа, контровой сзади
        vec3 L = i == 0 ? vec3(-.46, .66, .60) : i == 1 ? vec3(.80, .05, .60) : vec3(.42, .60, -.68), I = i == 0 ? vec3(3.0, 2.75, 2.45) : i == 1 ? vec3(.42, .55, .85) : vec3(1.7, 2.1, 2.9);
        float nl = dot(N, L); vec3 wrap = vec3(.42, .16, .10) * soft, dif = clamp((nl + wrap) / (1. + wrap), 0., 1.);
        vec3 H = normalize(L + E); float a = rough * rough, a2 = a * a, nh = max(dot(N, H), 0.), k = nh * nh * (a2 - 1.) + 1.;
        float D = a2 / (3.14 * k * k), G = .25 / mix(max(nl, 0.) * nv, 1., .35), F = pow(1. - max(dot(H, E), 0.), 5.);
        vec3 f0 = mix(vec3(spec + coat * .06), c, metal);
        float sh = i == 2 ? ao : mix(ao, 1., .35);
        sum += I * sh * (c * dif * (1. - metal) / 3.14 * 1.25 + (f0 + (1. - f0) * F) * min(D, 40.) * G * max(nl, 0.));
    }
    vec3 R = reflect(-E, N); float sky = smoothstep(-.3, .9, R.y), win = smoothstep(.80, .9, dot(R, normalize(vec3(-.5, .62, .6))));
    float F = pow(1. - nv, 4.);
    sum += c * (1. - metal) * mix(vec3(.17, .12, .13), vec3(.38, .44, .54), N.y * .5 + .5) * mix(vec3(ao), vec3(1.), soft * vec3(.30, .06, .04));
    sum += mix(vec3(.05 + coat * .1) + F * .35, c, metal) * (mix(vec3(.10, .08, .08), vec3(.75, .85, 1.), sky) + win * 3. * (1. - rough)) * ao * (1. - rough * .75);
    sum = sum * (2.51 * sum + .03) / (sum * (2.43 * sum + .59) + .14);
    o = vec4(pow(clamp(sum, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

export async function open(canvas) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!gl) throw new Error("нет WebGL2");
    const models = await Promise.all(PARTS.map(load)), prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(prog, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "шейдер головы");
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "шейдер головы");
    const U = Object.fromEntries(["M", "P", "face", "cut", "eye", "tint", "flip"].map(n => [n, gl.getUniformLocation(prog, n)])), parts = {};
    models.forEach(({ v, i }, j) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        // В данных 13 чисел: место, нормаль, цвет, тень, вес челюсти, пусто, материал. Вес и материал ставим рядом
        [[0, 3, 0], [1, 3, 3], [2, 4, 6]].forEach(([a, n, o]) => {
            gl.enableVertexAttribArray(a);
            gl.vertexAttribPointer(a, n, gl.FLOAT, false, 52, o * 4);
        });
        const pair = new Float32Array(v.length / 13 * 2);
        for (let q = 0; q < pair.length / 2; q++) pair.set([v[q * 13 + 10], v[q * 13 + 12]], q * 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, pair, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(3);
        gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 8, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
        parts[PARTS[j]] = [vao, i.length];
    });
    gl.bindVertexArray(null);
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);

    let face = [0, 0, 0], cut = 0;
    const put = (name, m, { mirror = 1, head = 0, eye } = {}) => {
        const [vao, n] = parts[name];
        gl.bindVertexArray(vao);
        gl.uniformMatrix4fv(U.M, false, m);
        gl.uniform4f(U.face, ...face, head);
        gl.uniform4f(U.cut, head ? cut : 0, CUT, 0, 0);
        gl.uniform1f(U.flip, mirror);
        if (eye) gl.uniform4f(U.eye, ...eye, 0);
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
    };
    // Матрица, у которой ось z идёт от a к b
    const span = (a, b, r) => {
        const d = V.sub(b, a), l = Math.hypot(...d) || .001, f = V.norm(d), x = V.norm(V.cross([0, 1, .01], f)), y = V.cross(f, x);
        return new Float32Array([...x.map(v => v * r), 0, ...y.map(v => v * r), 0, ...f.map(v => v * l), 0, ...a, 1]);
    };

    return {
        get lost() {
            return gl.isContextLost();
        },
        // side — сторона холста в пикселях CSS, s — ширина головы в них же, k — плотность точек
        draw(side, s, o, k) {
            const px = Math.round(side * k), t = o.t, half = side / s / 2, jaw = o.jaw || 0, pop = o.pop || 0;
            if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
            gl.viewport(0, 0, px, px);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            const lens = M.perspective(half / FAR, 1, FAR - 4.5, FAR + 4.5);
            gl.uniformMatrix4fv(U.P, false, mul(lens, trs(0, 0, -FAR)));
            gl.uniform4f(U.tint, 0, 0, 0, clamp(o.red || 0) * .8);
            const lx = o.lookX || 0, ly = -(o.lookY || 0), z = o.scale || 1;
            const root = mul(box(0, 0, 0, z * (o.sx || 1), z * (o.sy || 1), z), mul(trs(0, 0, 0, 0, 0, -(o.rot || 0)), trs(0, 0, 0, -ly * .26, lx * .42 + sin(t * 1.7) * .07, 0)));
            const on = (...a) => mul(root, trs(...a)), wide = (...a) => mul(root, box(...a));

            if (o.brick !== undefined) {
                const q = o.brick, y = q < .38 ? lerp(-2.3, -.78, q / .38) : -.5 - sin(clamp((q - .38) * 2.2) * PI) * .6 + max(0, q - .8) * 3;
                put("hBrick", trs(q > .38 ? (q - .38) * 1.1 : 0, -y, .05, q * 2.2, q * 3.1 + .4, -q * 3 * (q > .38), 1));
            }

            // Лицо: крышка черепа — та же голова, но выше среза
            const open = max(jaw, (o.open || 0) * .55, o.tongue ? .16 : 0), smile = o.smile === undefined ? .3 : o.smile;
            face = [open, smile + (o.closed === "laugh" ? .9 : 0), o.monocle ? .8 : 0];
            cut = o.lid ? 1 : 0;
            put("hHead", root, { head: 1 });
            const cap = o.lid ? mul(root, mul(trs(.33, CUT, -.05, 0, 0, -1.75 + sin(t * 9) * .07), trs(-.33, -CUT, .05))) : root;
            if (o.lid) {
                cut = -1;
                put("hHead", cap, { head: 1 });
                put("hRim", root);
                const jump = o.boom > 0 ? min(1, o.boom * 5) : 0;
                if (o.rex) {
                    const y = lerp(-.05, .62, o.rex);
                    put("hSpring", mul(root, span([0, CUT - .1, -.03], [0, CUT + y - .16, -.03], .2)));
                    put("hRex", on(0, CUT + y, -.03, sin(t * 14) * .08, sin(t * 5) * .25, sin(t * 11) * .08, .95));
                } else if (!jump) put("brain", on(0, CUT + .02, -.03, 0, 0, sin(t * 20) * .03, .42));
                // Мозг разлетается
                if (jump) for (let i = 0; i < 9; i++) {
                    const h = hash(i * 3 + 1), a = (i / 9 - .5) * 2.6, v = 1.0 + h * 2.4, d = o.boom;
                    put("brain", mul(root, trs(sin(a) * v * d, CUT + .1 + cos(a) * v * d * 1.3 - 2.6 * d * d, h * d * .9, d * 7 + i, d * 5, i, .15 + h * .11)));
                }
            }
            put("hHair", mul(cap, box(0, .565, .02, 1, 1 + (o.hair || 0) * .8 + sin(t * 9) * .04, 1, -.12 + sin(t * 7) * .05, 0, sin(t * 9) * .07 - clamp(o.rot || 0, -.5, .5) * .5)));

            for (const q of [-1, 1]) {
                const flap = o.flap || 0;
                put("hEar", mul(root, mul(trs(q * .385, -.02, -.05, 0, q * (.10 - flap * .55), -q * flap * .42), box(0, 0, 0, q, 1, 1))), { mirror: q });

                // Глаза: на пружинах, под веками, с прищуром
                const big = (o.eye || 1) * (q > 0 && o.crazy ? 1.2 : 1), r = .148 * big, base = [q * .17, .14, .335];
                const e = pop ? [base[0] + (q * .20 + lx * .1) * pop, base[1] + (.34 + sin(t * 24 + q) * .06) * pop, base[2] + .55 * pop] : base;
                if (pop > .03) put("hSpring", mul(root, span([base[0], base[1], base[2] - .05], e, .11)));
                const a = t * 13 * q, look = o.crazy ? [cos(a) * .55, sin(a) * .55] : [lx * .52 - q * .07, ly * .5];
                put("hEye", on(...e, 0, 0, 0, r), { eye: [...look, (o.pupil || .42) * .78] });
                const wink = o.closed || pop > .05 || o.eye > 1.1 ? 0 : max(0, 1 - abs((t * .23) % 1 - .5) * 34); // моргает
                const up = o.closed === "sleep" ? .58 : o.closed ? -.42 : lerp(-.62 - (big - 1) * 1.1 + (o.lids || 0) * 1.7 - ly * .15, .75, wink);
                const low = o.closed === "laugh" ? .50 : o.closed ? -.50 : -.92 + wink * .3 + (o.lids || 0) * .5 + max(0, smile) * .12;
                const tilt = o.angry ? q * .35 : -q * .08;
                if (pop < .3) {
                    put("hLid", on(...e, up, 0, tilt, r * (o.closed === "laugh" ? .985 : 1.015)));
                    put("hLid", mul(root, mul(trs(...e, -low, 0, 0, r * (o.closed === "laugh" ? 1.015 : .985)), box(0, 0, 0, 1, -1, 1))), { mirror: -1 });
                }
                // Брови прыгают вместе с веками
                const b = (o.brow || 0) + (q > 0 ? o.browR || 0 : 0) + (o.closed === "laugh" ? .5 : 0);
                if (!o.lid) put("hBrow", mul(root, mul(trs(q * .175, .325 + b * .085, .405 - b * .02 - max(0, b) * .015, -.25, q * .30, (o.angry ? q * .42 : -q * (.10 + b * .10)) + sin(t * 3 + q) * .02), box(0, 0, 0, q * 1.12, 1.12, 1.12))), { mirror: q });
            }
            if (o.tongue) put("hTongue", mul(root, box(.03, MOUTH - .035 - open * .16, .30, 1.05, max(.05, o.tongue) * 1.1, 1.1, 0, sin(t * 16) * .10, sin(t * 16) * .22)));
            if (o.monocle) put("hMonocle", on(.175, .14, .50, 0, .12, 0, 1));
        }
    };
}
