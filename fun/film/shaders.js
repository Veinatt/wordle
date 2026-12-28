/* Шейдеры: пластилиновый свет, материалы, небо, частицы, обработка кадра */
const LIB = `
uniform mat4 uVP, uSh; uniform vec3 uEye, uSun, uSunC, uUp, uDn, uRimA, uRimB; uniform vec4 uFog, qPt[6], qPc[6];
uniform float uT, uFloor, uMirror; uniform highp sampler3D sN3;
float n3(vec3 p) { return texture(sN3, p / 64.).r; }
float fbm(vec3 p) { return n3(p) * .5 + n3(p * 2.03 + 7.1) * .27 + n3(p * 4.1 + 3.7) * .15 + n3(p * 8.3 + 1.3) * .08; }
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 57.3)); }
vec3 vor(vec2 p) {
  vec2 i = floor(p), f = p - i; float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = h2(i + g) * .8 + .1; float d = length(g + o - f);
    if (d < a) { b = a; a = d; id = h1(i + g + 3.); } else if (d < b) b = d;
  }
  return vec3(a, b - a, id);
}`;

const SKY = `
uniform vec3 uS0, uS1, uS2, uS3, uSd; uniform vec4 uSk;   // зенит, середина, горизонт, земля, солнце; облака, звёзды, радиус солнца, полосы
vec3 sky(vec3 d) {
  float h = d.y; vec3 c = h > 0. ? mix(mix(uS2, uS1, smoothstep(0., .22, h)), uS0, smoothstep(.12, .75, h)) : mix(uS2, uS3, smoothstep(0., -.10, h));
  float an = acos(clamp(dot(d, uSun), -1., 1.)); c += uSd * (exp(-an * 4.5) * .22 + exp(-an * 16.) * .35) * smoothstep(-.12, .05, h);
  if (uSk.y > 0.) { vec3 q = d * 110., i = floor(q), f = fract(q) - .5; float r = h1(i.xy + i.z * 37.7); c += vec3(1., .94, .88) * smoothstep(.20, .0, length(f)) * step(.955, r) * (.55 + .45 * sin(uT * 2.5 + r * 900.)) * uSk.y * 3. * smoothstep(-.02, .12, h);
    float mw = fbm(d * 5. + 3.); c += mix(uS1 * 3., uSd * .10, .35) * pow(mw, 2.5) * uSk.y; }
  if (uSk.z > 0.) { float k = smoothstep(uSk.z, uSk.z * .965, an), y = (d.y - uSun.y) / uSk.z; if (uSk.w > .5) k *= smoothstep(-.02, .06, sin((y + .1) * 22.) + .55 + y * 2.2); c = mix(c, uSd * (2.4 + y * .7), k); }
  if (uSk.x > 0. && h > -.02) {
    vec2 az = normalize(d.xz + 1e-5); vec3 q = vec3(az.x * 3.4 + uT * .012, h * 7.5, az.y * 3.4) + 20.; float base = fbm(q * vec3(1.1, 1.7, 1.1)); vec3 p = q * vec3(1.6, 2.6, 1.6);
    float a = fbm(p) + base * .55, b = fbm(p + vec3(0., .36, 0.)) + base * .55, cl = smoothstep(1.04 - uSk.x * .3, 1.2 - uSk.x * .3, a), lit = clamp(.55 + (a - b) * 3.2, 0., 1.);
    c = mix(c, mix(mix(uS1, uS2, .5) * .8, uSd * .55 + uS2 * .7, lit), cl * smoothstep(-.02, .08, h) * .95);
  }
  return c;
}`;

const FULL = `out vec2 vUv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 1., 1.); }`;

const SOLID_V = `${LIB}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aUv; layout(location=4) in float aM;
layout(location=5) in vec4 i0; layout(location=6) in vec4 i1; layout(location=7) in vec4 i2; layout(location=8) in vec4 iC; layout(location=9) in vec4 iX;
out vec3 vW, vN, vO, vON, vL; out vec4 vC; out vec2 vUv; flat out vec4 vX; flat out float vM; uniform float uShadow, uSkin; uniform mat4 uB[8];
void main() {
  vec3 P = aP, Q = aN;
  if (uSkin > .5) { float s = clamp(aUv.x, 0., 6.999), k = smoothstep(0., 1., fract(s)); int i = int(s); mat4 B = uB[i] * (1. - k) + uB[i + 1] * k; P = (B * vec4(aP, 1.)).xyz; Q = mat3(B) * aN; }
  vec3 p = vec3(dot(i0, vec4(P, 1.)), dot(i1, vec4(P, 1.)), dot(i2, vec4(P, 1.)));
  vec3 a = vec3(i0.x, i1.x, i2.x), b = vec3(i0.y, i1.y, i2.y), c = vec3(i0.z, i1.z, i2.z);
  vec3 n = a * Q.x / dot(a, a) + b * Q.y / dot(b, b) + c * Q.z / dot(c, c);
  vM = iC.a < 0. ? aM : iC.a;
  if (vM == 10. && aC.a < 0.) { float k = aP.y * aP.y; p.xz += vec2(sin(uT * 2.1 + p.x * .7 + p.z * .4), cos(uT * 1.7 + p.z * .8)) * k * .05; n = vec3(n.x * .25, 1., n.z * .25); }
  vW = p; vN = normalize(n); vO = aP; vL = aP * vec3(length(a), length(b), length(c)); vON = aN; vC = vec4(aC.rgb * iC.rgb, abs(aC.a)); vUv = aUv; vX = iX;
  if (uMirror > .5) p.y = 2. * uFloor - p.y;
  gl_Position = (uShadow > .5 ? uSh : uVP) * vec4(p, 1.);
}`;

export const SHADERS = {
  solid: [SOLID_V, `${LIB}
in vec3 vW, vN, vO, vON, vL; in vec4 vC; in vec2 vUv; flat in vec4 vX; flat in float vM; out vec4 o;
uniform sampler2D sSign, sLive, sMir; uniform highp sampler2DShadow sSh; uniform float uShR, uShB, uGlass, uSkin, uRefl, uFlat, uCatch;
vec3 bump(vec3 n, float h, float k) {
  vec3 dx = dFdx(vW), dy = dFdy(vW); float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2) * k; float lim = length(g) / max(abs(det), 1e-9); g *= min(1., 1.6 / max(lim, 1e-4));
  vec3 q = abs(det) * n - g; return dot(q, q) > 0. ? normalize(q) : n;
}
float shade(vec3 p, vec3 n) {
  vec4 q = uSh * vec4(p + n * uShB, 1.); q.xyz = q.xyz / q.w * .5 + .5;
  if (any(lessThan(q.xyz, vec3(0.))) || any(greaterThan(q.xyz, vec3(1.)))) return 1.;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, s = 0.;
  for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + .5) / 10.) * uShR, t = a + float(i) * 2.39996; s += texture(sSh, vec3(q.xy + vec2(cos(t), sin(t)) * r, q.z - .0006)); }
  return s * .1;
}
vec2 face(vec3 p, vec3 n) { vec3 a = abs(n); return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy; }
float line(float x, float w) { return 1. - smoothstep(w, w + fwidth(x) * 1.5, abs(x)); }
void main() {
  if (uMirror > .5 && vW.y < uFloor + .002) discard;
  // Предмет уже есть в видео: нужны только его глубина и тень от плиток со словом
  if (uCatch > .5 && uCatch < 1.5) {
    if (vM == 21. && texture(sSign, vX.xy + clamp(vUv, .004, .996) * vX.zw).a < .4) discard;
    if (vM == 24.) { vec2 f = abs(fract(vUv * vX.xy) - .5); if (max(f.x, f.y) < .44) discard; }
    vec3 n = normalize(vN); if (dot(n, uEye - vW) < 0.) n = -n;
    float nl = dot(n, uSun); o = vec4(0., 0., 0., (1. - (nl > 0. ? shade(vW, n) : 1.)) * .55 * smoothstep(0., .25, nl)); return;
  }
  vec3 N = normalize(vN), V = uEye - vW; float dist = length(V); V /= dist; if (dot(N, V) < 0.) N = -N;
  vec3 A = vC.rgb, E = vec3(0.), P = vO; float ao = vC.a, gloss = .15, f0 = .035, sss = 0., metal = 0., wrap = 0., alpha = 1., refl = 0.; int m = int(vM + .5);
  float near = clamp(1. - length(fwidth(vL)) * 60., 0., 1.);
  if (m == 1) {                                                        // кожа
    float a = fbm(vL * 22.), b = n3(vL * 140.); A *= .90 + a * .20; A = mix(A, A * vec3(1.10, .80, .78), smoothstep(.45, .75, fbm(P * 7. + 3.)) * .45);
    N = bump(N, a * .006 + b * .0011 * near, .7); gloss = .42; sss = .55; wrap = .32;
  } else if (m == 2) {                                                 // чешуя
    vec2 q = uSkin > .5 ? vec2(vUv.x * 5.2, atan(vO.x, .4) * 7.) : face(vL, vON) * 16.; vec3 v = vor(q + n3(P * 6.) * .5), w = vor(q * 2.7 + 9.);
    float a = fbm(P * 5. + 2.), belly = uSkin > .5 ? vUv.y : smoothstep(.25, .6, vC.r - vC.g * .55);
    if (uSkin > .5) { float st = sin(vUv.x * 8.6 + (a - .5) * 5.) * .5 + .5; A = mix(A, A * vec3(.30, .42, .50), smoothstep(.50, .78, st) * (1. - belly) * .9); float fold = sin(vUv.x * 30.); A *= 1. - belly * smoothstep(.6, 1., fold) * .22; N = bump(N, belly * fold * .006, .8); }
    A *= (.78 + a * .40) * (.80 + .20 * smoothstep(.02, .22, v.y)) * (.94 + v.z * .12);
    N = bump(N, (smoothstep(.0, .30, v.y) * .010 * (1. - belly * .8) + smoothstep(0., .3, w.y) * .003) * near + a * .012, .75); gloss = .46; f0 = .042; sss = .30; wrap = .22;
  } else if (m == 3) { gloss = .70 + vX.x; f0 = .05; wrap = .12; sss = .12; N = bump(N, n3(P * 24.) * .0025, .4);
  } else if (m == 4) { metal = 1.; gloss = .80 - vX.x; E = A * vX.z; N = bump(N, fbm(P * 14.) * .004, vX.y);
  } else if (m == 5) { E = A * (vX.x > 0. ? vX.x : 1.); A *= .15;
  } else if (m == 6) {                                                 // глаз смотрит вдоль +z
    vec3 d = normalize(P); vec2 q = d.xy - vX.xy; float r = length(q), ir = abs(vX.z), e = .02; vec3 ic = vC.rgb;
    vec3 c = mix(vec3(.95, .93, .88), vec3(.80, .35, .25), smoothstep(.66, .9, n3(d * vec3(30., 30., 8.)) * .7 + r * .4) * .35);
    if (d.z > 0.) { float a = atan(q.y, q.x); vec3 iris = ic * (.55 + .8 * n3(vec3(a * 6., r * 9., 2.))) * (1. + .6 * smoothstep(.0, ir, r)); c = mix(iris, c, smoothstep(ir - e, ir + e, r)); c = mix(c, vec3(.01), line(r - ir, .024)); float pr = vX.w > .5 ? length(q * vec2(2.4, .8)) : r; c = mix(vec3(.004), c, smoothstep(ir * .55 - e, ir * .55 + e, pr)); }
    A = c; gloss = .98; f0 = .06; wrap = .3; E = c * .06;
  } else if (m == 7) {                                                 // дорожка боулинга: доски, стрелки, лак
    vec2 q = vec2(P.x * 13., vW.z * .22); q.y += h1(vec2(floor(q.x), 4.)) * 7.; float id = h1(floor(q)), a = fbm(vec3(P.x * 30., vW.z * .9, id * 30.));
    float gap = smoothstep(0., .05, fract(q.x)) * smoothstep(1., .95, fract(q.x)); A *= mix(vec3(.40, .20, .075), vec3(.78, .47, .19), id * .55 + a * .55) * (.55 + .45 * gap);
    float az = mod(vW.z + 40.5, 60.) - 30.; vec2 ar = vec2((abs(fract(P.x * 3.5) - .5)) * 1.4, az + abs(P.x) * 1.3); float mk = step(ar.x * 1.3 + ar.y, .26) * step(0., ar.y); A = mix(A, vec3(.30, .05, .03), mk * step(abs(P.x), .5));
    N = bump(N, a * .0015, .6); gloss = .93; f0 = .05; refl = .55;
  } else if (m == 8) { A *= .82 + .36 * fbm(vL * 10. + vX.y); N = bump(N, fbm(vL * 7. + vX.y) * .035 + sin((vL.x + vL.z) * 260.) * sin(vL.y * 260.) * .0012 * near, .6); gloss = .05; wrap = .25;
  } else if (m == 9) {                                                 // мокрый асфальт с разметкой; iX: сдвиг, полуширина, вода, разметка
    float z = vW.z + vX.x, x = vW.x, a = fbm(vec3(x * .8, z * .8, 1.)), b = n3(vec3(x * 26., z * 26., 2.)); A *= vec3(.050, .052, .060) * (.6 + a * .7 + b * .5);
    float ln = 0.; if (vX.w > .5) { ln = line(abs(x) - vX.y * .93, .07) + line(x, .07) * step(.45, fract(z * .11)); ln *= .55 + .6 * n3(vec3(x * 14., z * 6., 4.)); A = mix(A, vec3(.80, .72, .52), clamp(ln, 0., 1.)); }
    float wet = smoothstep(.62 - vX.z * .4, .30, a) * step(.01, vX.z); N = bump(N, b * .010 * (1. - wet), .8); gloss = mix(.30, .96, wet); f0 = .04; refl = mix(.10, .72, wet) * step(.01, vX.z);
  } else if (m == 10) {                                                // трава и поле; iX.x: рядки кукурузы
    float g = fbm(vec3(vW.xz * .35, 2.)), g2 = fbm(vec3(vW.xz * 3.2, 5.)), g3 = n3(vec3(vW.xz * 24., 1.)); A *= mix(vec3(.55, .75, .30), vec3(1.35, 1.25, .55), g * 1.1) * (.55 + g3 * .8) * (.8 + g2 * .4);
    if (vX.x > .5) { float s = step(0., sin(vW.z * vX.x)); A *= .80 + .34 * s; }
    N = bump(N, g2 * .08 + g3 * .03, .8); gloss = .06; wrap = .35;
  } else if (m == 11) {                                                // песок
    float a = fbm(vec3(vW.xz * .5, 3.)), b = sin(vW.z * 7. + a * 11. + vW.x * 1.5) * .5 + .5, c = n3(vec3(vW.xz * 34., 1.)); A *= (.76 + a * .4) * (.88 + c * .24); N = bump(N, b * .018 * near + a * .10 + c * .004, .8); gloss = .06; wrap = .2;
  } else if (m == 12) {                                                // стены; iX.x: 0 штукатурка, 1 кирпич, 2 металл, 3 бетон
    vec2 q = face(vX.y > 0. ? vL : vW, vON); float a = fbm(vec3(q * 1.4, 2.)), c = fbm(vec3(q * 9., 4.));
    if (vX.x < .5) { A *= .84 + a * .32; N = bump(N, c * .012, .7); gloss = .10; }
    else if (vX.x < 1.5) { vec2 b = q * vec2(1.9, 5.6); b.x += step(1., mod(b.y, 2.)) * .5; vec2 f = fract(b); float id = h1(floor(b)), g = smoothstep(0., .06, f.x) * smoothstep(1., .94, f.x) * smoothstep(0., .14, f.y) * smoothstep(1., .86, f.y); A = mix(vec3(.10, .095, .09), A * (.55 + id * .75), g) * (.7 + c * .6); N = bump(N, g * .02 + c * .012, .9); gloss = .10; }
    else if (vX.x < 2.5) { vec2 b = q * vec2(.55, .8), f = abs(fract(b) - .5); float g = smoothstep(.495, .478, max(f.x, f.y)), rv = 1. - smoothstep(.020, .028, length(abs(f) - vec2(.44))); A *= (.7 + h1(floor(b)) * .35) * (.35 + .65 * g) * (.85 + c * .3); N = bump(N, g * .02 + rv * .012, .9); metal = .85; gloss = .55 + c * .12; }
    else { vec2 b = q * vec2(.42, .55), f = abs(fract(b) - .5); float g = smoothstep(.497, .487, max(f.x, f.y)); A *= (.62 + a * .5 + c * .22) * (.5 + .5 * g); A *= mix(vec3(1.), vec3(.72, .66, .58), smoothstep(.5, .8, fbm(vec3(q.x * 3., q.y * .4, 9.)))); N = bump(N, g * .012 + c * .010, .8); gloss = .16; }
  } else if (m == 13) {                                                // ковролин боулинга из девяностых
    vec2 q = vW.xz * 1.5, i = floor(q), f = fract(q) - .5; float id = h1(i), a = id * 6.28; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; float s = id < .33 ? abs(length(f) - .24) - .045 : id < .66 ? abs(f.y + sin(f.x * 13.) * .07) - .035 : max(abs(f.x) * .87 + f.y * .5, -f.y) - .14; if (id > .66) s = abs(s) - .03; if (abs(f.x) > .4) s = 1.;
    vec3 c = .5 + .5 * cos(6.28 * (id * 3. + vec3(0., .33, .67))); float n = n3(vec3(vW.xz * 60., 2.)); A = mix(vec3(.030, .016, .075), c * c * .95, 1. - smoothstep(-.012, .012, s)) * (.55 + n * .8); E = c * c * (1. - smoothstep(-.012, .012, s)) * .16; N = bump(N, n * .02, .8); gloss = .02; wrap = .2;
  } else if (m == 14) {                                                // кафель
    vec2 q = face(vW, vON) * (vX.x > 0. ? vX.x : 3.3), f = abs(fract(q) - .5); float g = smoothstep(.488, .462, max(f.x, f.y)), id = h1(floor(q)), ch = mod(floor(q.x) + floor(q.y), 2.); A = mix(vec3(.24, .23, .21), A * (vX.y > .5 ? mix(vec3(.10, .13, .16), vec3(1.), ch) : vec3(.90 + id * .14)), g); N = bump(N, g * .008 + id * .003, .8); gloss = .84 * g; refl = .22 * g;
  } else if (m == 15) {                                                // вода; альфа вершины — пена
    vec3 q = vec3(vW.xz * .55, uT * .35), q2 = vec3(vW.zx * 1.7, uT * .6); float a = fbm(q), b = fbm(q2), fo = smoothstep(.42, .72, vUv.y * 1.1 + (b - .5) * 1.0); N = bump(N, a * .55 + b * .16, .9); A = mix(A * (.5 + a * .7), vec3(.85, .92, .95), fo * vX.x); gloss = mix(.96, .1, fo * vX.x); f0 = .03; sss = .6; wrap = .4; E = A * .10 * vX.y;
  } else if (m == 16) {                                                // дом с окнами; iX: зерно, доля света, яркость, частота окон
    vec2 q = face(vL, vON) * vec2(.62, .46) * (vX.w > 0. ? vX.w : 1.) + vX.x * 7., f = fract(q), i = floor(q); bool roof = abs(vON.y) > .5; float id = h1(i + vX.x), on = step(1. - vX.y, id), w = smoothstep(.14, .19, f.x) * smoothstep(.86, .81, f.x) * smoothstep(.22, .28, f.y) * smoothstep(.86, .80, f.y);
    vec3 lc = mix(vec3(1., .62, .26), mix(vec3(.40, .72, 1.), vec3(1., .30, .62), step(.5, h1(i + 9.))), step(.72, h1(i + 5.))); A *= .75 + .4 * fbm(vL * .7); if (!roof) { A = mix(A, vec3(.02, .025, .035), w); E = lc * w * on * vX.z * (.55 + .6 * h1(i + 2.)) * (.7 + .5 * f.y); gloss = mix(.15, .9, w); }
    N = bump(N, w * -.05, .6);
  } else if (m == 17) { float a = fbm(vL * 11. + vX.y), b = n3(vL * 90.); A *= .8 + a * .5; N = bump(N, abs(a - .5) * .045 + b * .0012, .7); gloss = .60; f0 = .05;
  } else if (m == 18) {                                                // светодиодный экран: живая картинка из точек
    vec2 g = vX.xy, u = (floor(vUv * g) + .5) / g, f = fract(vUv * g) - .5; vec3 t = texture(sLive, u).rgb; float d = mix(smoothstep(.46, .30, length(f)), .62, clamp(fwidth(vUv.x * g.x) * 1.2, 0., 1.)); E = t * t * d * vX.z; A = vec3(.012); gloss = .5;
  } else if (m == 19) { float a = fbm(P * 5. + vec3(0., uT * .15, 0.)); N = bump(N, a * .06, .5); gloss = .92; f0 = .05; sss = .9; wrap = .5; E = A * .12 * (1. + vX.x);
  } else if (m == 20) {                                                // камень; iX.x — жар в трещинах
    vec3 v = vor(face(P, vON) * 3.2 + fbm(P * 3.) * .8), w = vor(face(P, vON) * 9.); float a = fbm(P * 4.); A *= (.55 + a * .8) * (.75 + v.z * .35); float cr = smoothstep(.16, .0, v.y + (a - .5) * .1); N = bump(N, smoothstep(0., .25, v.y) * .09 + w.y * .03 + a * .06, .9); gloss = .12; E = mix(vec3(2.2, .32, .03), vec3(5., 2.4, .6), cr) * cr * vX.x + vec3(1.2, .20, .02) * vX.x * smoothstep(.45, .8, a) * .5; A *= 1. - cr * .7;
  } else if (m == 21) { vec4 t = texture(sSign, vX.xy + clamp(vUv, .004, .996) * vX.zw); if (t.a < .4) discard; vec3 c = t.rgb * t.rgb; E = c * max(0., vC.r - 1.); A = c * min(vC.r, 1.); gloss = .35;
  } else if (m == 22) { float s = fract(P.y * vX.x + vX.y), e = fwidth(P.y * vX.x) * .8, k = smoothstep(.5 - e, .5 + e, s) * (1. - smoothstep(1. - e, 1., s)); A = mix(vec3(.90, .87, .80), A, k); N = bump(N, fbm(vL * 12.) * .03, .55); gloss = .05; wrap = .2;
  } else if (m == 23) {                                                // трибуны: люди-горошины машут в такт
    vec2 q = vUv * vX.xy; float r = floor(q.y); q.x += mod(r, 2.) * .5; vec2 i = floor(q), f = fract(q) - .5; float id = h1(i + 3.), hop = abs(sin(uT * (3. + id * 2.) + id * 20.)) * .16 * vX.z; f.y += .10 - hop; float hd = length((f - vec2(0., .16)) * vec2(1.15, 1.)) - .14, bd = length((f - vec2(0., -.22)) * vec2(.95, .72)) - .25; vec3 c = mix(vec3(.34), .45 + .45 * cos(6.28 * (h1(i + 7.) + vec3(0., .33, .67))), .55) * (.45 + .6 * h1(i + 5.));
    A = vec3(.018, .018, .024); A = mix(A, c * .55, step(bd, 0.)); A = mix(A, mix(vec3(.62, .38, .24), vec3(.80, .56, .40), id), step(hd, 0.)); E = vec3(1.6, 1.5, 1.3) * step(.965, h1(i + floor(uT * .8 + id * 4.))) * smoothstep(.10, .02, length(f - vec2(.12, .30))) * vX.w; gloss = 0.; wrap = .3;
  } else if (m == 24) { vec2 f = abs(fract(vUv * vX.xy) - .5); if (max(f.x, f.y) < .44) discard; gloss = .1; wrap = .4;
  } else if (m == 25) { vec3 q = P * (vX.x > 0. ? vX.x : 1.); vec3 g = vX.y > .5 ? q.yxz : vX.y > .25 ? q.zyx : q.xyz; float a = fbm(vec3(g.x * 1.2, g.y * 16., g.z * 16.) + vX.z * 9.); A *= .55 + a * .95; N = bump(N, a * .010, .8); gloss = .22;
  } else if (m == 26) {                                                // Земля из космоса
    vec3 q = normalize(P); float a = fbm(q * 2.3 + 4.) + fbm(q * 6. + 1.) * .35, land = smoothstep(.66, .69, a), ice = smoothstep(.80, .88, abs(q.y) + (a - .6) * .2), cl = smoothstep(.62, .80, fbm(q * vec3(4., 7., 4.) + vec3(uT * .02, 0., 9.)) + fbm(q * 13.) * .22);
    A = mix(vec3(.015, .09, .30), mix(vec3(.09, .24, .05), vec3(.42, .30, .13), smoothstep(.70, .86, a)), land); A = mix(A, vec3(.85, .9, .95), max(ice, cl)); gloss = mix(.75, .1, max(land, cl)); E = vec3(.10, .32, .80) * pow(1. - max(dot(N, V), 0.), 3.) * 1.1 * smoothstep(-.3, .4, dot(N, uSun));
  } else { A *= .90 + .2 * fbm(P * 6. + vX.y); N = bump(N, fbm(P * 12.) * .008, .6); gloss = .12 + vX.x; }

  float nl = dot(N, uSun), sh = nl > -.4 && uFlat < .5 ? shade(vW, normalize(vN) * sign(dot(vN, V) + 1e-4)) : 1., nv = max(dot(N, V), .001);
  float dif = clamp((nl + wrap) / (1. + wrap), 0., 1.); vec3 kd = A * (1. - metal), amb = mix(uDn, uUp, N.y * .5 + .5) * ao, c = kd * (uSunC * dif * sh + amb);
  if (sss > 0.) { float t = pow(clamp(dot(-V, uSun), 0., 1.), 3.) * (.3 + .7 * sh); c += kd * uSunC * (t * .5 + smoothstep(-.45, .15, nl) * (1. - smoothstep(.15, .6, nl)) * .16) * sss; }
  float ex = exp2(1. + gloss * 10.), fr = pow(1. - nv, 5.), gs = smoothstep(0., .2, gloss); vec3 H = normalize(V + uSun), F = mix(vec3(f0), A, metal);
  vec3 sp = uSunC * sh * max(nl, 0.) * pow(max(dot(N, H), 0.), ex) * (ex + 4.) * .045 * (F + fr * .3) * gs, R = reflect(-V, N);
  for (int i = 0; i < 6; i++) if (qPc[i].a > 0.) {
    vec3 L = qPt[i].xyz - vW; float d2 = dot(L, L), r = qPc[i].a; L /= sqrt(d2); float at = pow(clamp(1. - d2 / (r * r), 0., 1.), 2.) / (1. + d2 / (r * r) * 12.), q = clamp((dot(N, L) + wrap) / (1. + wrap), 0., 1.);
    c += kd * qPc[i].rgb * q * at * mix(1., ao, .5); sp += qPc[i].rgb * at * max(dot(N, L), 0.) * pow(max(dot(N, normalize(V + L)), 0.), ex) * (ex + 4.) * .045 * (F + fr * .3) * gs;
  }
  // Отражения и цветной контур: слева один прожектор, справа другой
  vec3 side = normalize(cross(vec3(0., 1., 0.), V)); float win = smoothstep(.80, .97, dot(R, normalize(uSun + vec3(0., .15, 0.)))), ra = dot(N, -side) * .5 + .5, rb = 1. - ra;
  vec3 env = mix(uDn * .8, uUp * 1.5, smoothstep(-.35, .45, R.y)) + uSunC * win * .22 + uRimA * smoothstep(.45, .9, dot(R, -side)) * .5 + uRimB * smoothstep(.45, .9, dot(R, side)) * .5; env *= .7 + .6 * smoothstep(.35, .7, n3(R * 3.4 + 5.));
  sp += env * (F + (1. - F) * fr * gloss) * (metal > .5 ? 1. : gloss * gloss) * ao;
  c += (kd * 1.4 + .035) * (uRimA * ra * ra + uRimB * rb * rb) * pow(1. - nv, 2.6) * 2.2 * ao;
  c += sp + E;
  if (uGlass > .5) { alpha = clamp(vX.w + fr * .75, 0., 1.); c = sp * 1.6 + A * (uUp * .4 + uSunC * .12) * alpha + E; }
  float fg = 1. - exp(-dist * uFog.a); c = mix(c, uFog.rgb, uGlass > .5 ? 0. : fg);
  // Пол уже есть в видео: добавляем только отражение плиток со словом
  if (uCatch > 1.5) { o = texelFetch(sMir, ivec2(gl_FragCoord.xy), 0) * refl * (.35 + .65 * pow(1. - nv, 2.)) * (1. - fg); return; }
  if (uRefl > .5) alpha = 1. - refl * (.35 + .65 * pow(1. - nv, 2.)) * (1. - fg);
  o = vec4(min(max(c, vec3(0.)), 24.), alpha);
}`],

  shadow: [SOLID_V, `in vec2 vUv; flat in vec4 vX; flat in float vM; void main() { if (vM == 24.) { vec2 f = abs(fract(vUv * vX.xy) - .5); if (max(f.x, f.y) < .44) discard; } }`],

  sky: [FULL, `${LIB}${SKY}
in vec2 vUv; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan; uniform float uAbs;
void main() { vec2 p = vUv * 2. - 1.; vec3 d = normalize(uF + uR * p.x * uTan.x + uU * p.y * uTan.y); if (uAbs > .5) d.y = abs(d.y); o = vec4(sky(d), 1.); }`],

  // Лучи прожекторов: конус света, складывается с кадром
  beam: [SOLID_V, `${LIB}
in vec3 vW, vN; in vec4 vC; in vec2 vUv; flat in vec4 vX; out vec4 o; uniform vec3 uF; uniform highp sampler2D sDepth; uniform vec4 uNF; uniform float uSoft;
void main() { if (uMirror > .5 && vW.y < uFloor) discard; vec3 V = normalize(uEye - vW); float f = pow(abs(dot(normalize(vN), V)), 1.6), v = clamp(vUv.y, 0., 1.), n = fbm(vW * 1.3 + vec3(0., uT * .25, uT * .1)); float a = f * smoothstep(0., .05, v) * pow(1. - v, vX.x > 0. ? vX.x : 1.2) * (.55 + n * .9); if (uSoft > .5) { float d = texelFetch(sDepth, ivec2(gl_FragCoord.xy), 0).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); a *= clamp((z - dot(vW - uEye, uF)) * 1.4, 0., 1.); } o = vec4(max(vC.rgb * a, 0.), 0.); }`],

  // Частицы. iK.x: 0 дым и огонь, 1 вспышка, 2 искра-черта, 3 капля, 4 пузырь, 5 кольцо
  puff: [`${LIB}
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; layout(location=3) in vec4 iK; out vec2 vQ; out vec4 vC, vP; flat out vec4 vK; uniform vec3 uR, uU;
void main() { float c = cos(iK.y), s = sin(iK.y); vec2 q = iK.x > 1.5 && iK.x < 3.5 ? vec2(aQ.x * iK.w, aQ.y) : aQ; q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); vQ = aQ; vC = iC; vK = iK; vec3 p = iP.xyz + (uR * q.x + uU * q.y) * iP.w; vP = vec4(p, iP.w); if (uMirror > .5) p.y = 2. * uFloor - p.y; gl_Position = uVP * vec4(p, 1.); }`,
  `${LIB}
in vec2 vQ; in vec4 vC, vP; flat in vec4 vK; out vec4 o; uniform vec3 uR, uU, uF; uniform highp sampler2D sDepth; uniform vec4 uNF; uniform float uSoft;
void main() { if (uMirror > .5 && vP.y < uFloor) discard;
  float r = length(vQ), a = 0., over = 1.; vec3 c = vC.rgb;
  if (vK.x < .5) {
    float n = fbm(vec3(vQ * 1.5, vK.z * 9. + uT * .12)), n2 = fbm(vec3(vQ * 3.9 + n * 1.6, vK.z * 5.)), b = 1. - r + (n - .5) * 1.15 + (n2 - .5) * .45; a = smoothstep(.10, .46, b) * smoothstep(1., .82, r);
    vec3 N = normalize(uR * (vQ.x + (n - .5) * 1.3) + uU * (vQ.y + (n2 - .5) * 1.3) - uF * (sqrt(max(0., 1. - r * r)) + .12)); float l = dot(N, uSun) * .5 + .5, h = vK.w, ht = clamp(h * (b * 1.1 + .30) + (n2 - .5) * h * .9, 0., 1.4);
    vec3 fire = mix(mix(vec3(.55, .03, .004), vec3(3.4, .80, .07), smoothstep(.08, .48, ht)), vec3(8., 5.2, 2.2), smoothstep(.55, 1.15, ht)) * smoothstep(.02, .22, ht);
    c = c * (uSunC * l * l * .75 + mix(uDn, uUp, N.y * .5 + .5) + (uRimA * (1. - l) + uRimB * l) * .25) * (.55 + n * .8) * (1. - smoothstep(.0, .7, h)) + fire;
  } else if (vK.x < 1.5) { a = max(0., 1. - r); a = a * a * a * .8 + max(0., 1. - abs(vQ.x * vQ.y) * 90. - r) * vK.w; over = 0.;
  } else if (vK.x < 2.5) { a = smoothstep(1., 0., abs(vQ.x)) * smoothstep(1., .1, abs(vQ.y)); a *= a; over = 0.;
  } else if (vK.x < 3.5) { a = smoothstep(1., .5, r) * .8; c = c * (uUp + uSunC * .4) + smoothstep(.35, .1, length(vQ - vec2(-.25, .35))) * uSunC * .5;
  } else if (vK.x < 4.5) { a = smoothstep(.72, .97, r) * smoothstep(1., .97, r) * .8 + smoothstep(.20, .10, length(vQ - vec2(-.35, .42))) + (r < 1. ? .05 : 0.);
  } else { a = smoothstep(.84, .96, r) * smoothstep(1., .96, r); over = 0.; }
  if (uSoft > .5) { float d = texelFetch(sDepth, ivec2(gl_FragCoord.xy), 0).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), zf = dot(vP.xyz - uEye, uF); a *= clamp((z - zf) / (vP.w * .7) + (vK.x > .5 ? .4 : 0.), 0., 1.) * smoothstep(uNF.x, uNF.x * 1.5 + vP.w * .35, zf); }
  a = clamp(a, 0., 1.) * vC.a; float fg = exp(-length(vP.xyz - uEye) * uFog.a); c = mix(uFog.rgb, c, over > .5 ? fg : 1.); o = vec4(min(c, 24.) * a, a * over); }`],

  // Кадр видео: свет сжат как x / (1 + x), чтобы яркое не обрезалось
  video: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex; void main() { vec3 c = pow(texture(sTex, vec2(vUv.x, 1. - vUv.y)).rgb, vec3(2.2)); o = vec4(c / max(1. - c, .08), 1.); }`],

  /* ---- Обработка кадра ---- */
  ssao: [FULL, `in vec2 vUv; out vec4 o; uniform highp sampler2D sDepth; uniform vec2 uTan, uPx; uniform vec4 uNF; uniform float uRad;
float lin(float d) { return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 pos(vec2 u) { float z = lin(textureLod(sDepth, u, 0.).r); return vec3((u * 2. - 1.) * uTan * z, z); }
void main() { vec3 p = pos(vUv); if (p.z > uNF.y * .5) { o = vec4(1.); return; }
  vec3 a = pos(vUv + vec2(uPx.x, 0.)) - p, b = p - pos(vUv - vec2(uPx.x, 0.)), c = pos(vUv + vec2(0., uPx.y)) - p, d = p - pos(vUv - vec2(0., uPx.y));
  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); if (n.z > 0.) n = -n;
  vec2 g = floor(mod(gl_FragCoord.xy, 4.)); float ph = (g.x + g.y * 4.) / 16. * 6.283 * 1.618, s = 0., rs = clamp(uRad / p.z / uTan.y * .5, .004, .16);
  for (int i = 0; i < 10; i++) { float k = (float(i) + .5 + fract(ph)) / 10.5, t = ph + float(i) * 2.39996; vec2 u = vUv + vec2(cos(t) * uTan.y / uTan.x, sin(t)) * k * rs; if (u != clamp(u, .002, .998)) continue; vec3 v = pos(u) - p; float l = dot(v, v); s += max(0., dot(v, n) - .006 * p.z * uRad) / (l + .01 * uRad * uRad) * smoothstep(uRad * uRad, 0., l); }
  o = vec4(clamp(1. - s * uRad * .33, 0., 1.)); }`],
  blur: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex; uniform vec2 uPx; void main() { float s = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += textureLod(sTex, vUv + (vec2(x, y) - 1.5) * uPx, 0.).r; o = vec4(s / 16.); }`],
  lit: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex, sAo; uniform highp sampler2D sDepth; uniform vec4 uNF; uniform vec2 uFocus; uniform float uAo;
void main() { vec3 c = texture(sTex, vUv).rgb; float d = texture(sDepth, vUv).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), a = uAo > 0. ? mix(1., texture(sAo, vUv).r, uAo) : 1.; c *= pow(vec3(a), vec3(.85, 1.08, 1.12)); o = vec4(max(c, vec3(0.)), clamp((z - uFocus.x) / z * uFocus.y, -1., 1.)); }`],
  dof: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex; uniform vec2 uRes; uniform float uMax;
void main() { vec4 m = texture(sTex, vUv); vec3 c = m.rgb; float w = 1., cm = abs(m.a), near = 0.;
  for (int i = 0; i < 32; i++) { float r = sqrt((float(i) + .5) / 32.), t = float(i) * 2.39996; vec2 d = vec2(cos(t) * uRes.y / uRes.x, sin(t)) * r * uMax; vec4 s = texture(sTex, vUv + d); float k = abs(s.a); if (s.a > m.a) k = min(k, cm * 1.6); float q = smoothstep(r - .12, r + .06, k), b = q * (1. + 2. * smoothstep(1., 3.5, max(s.r, max(s.g, s.b)))); c += s.rgb * b; w += b; if (s.a < 0.) near += q; }
  o = vec4(c / w, clamp(max(smoothstep(.04, .22, cm), near / 13.), 0., 1.)); }`],
  down: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex; uniform vec2 uPx; uniform float uFirst;
void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; vec3 t = texture(sTex, vUv + d * uPx).rgb; c += uFirst > .5 ? t / (1. + max(t.r, max(t.g, t.b)) * .12) : t; }
  c = max(c * .25, vec3(0.)); if (uFirst > .5) c *= smoothstep(.9, 2.2, max(c.r, max(c.g, c.b))) * .9 + .04; o = vec4(min(c, 12.), 1.); }`],
  up: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex; uniform vec2 uPx;
void main() { vec3 c = texture(sTex, vUv).rgb * 4.; for (int i = 0; i < 4; i++) c += texture(sTex, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * uPx).rgb * 2.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; c += texture(sTex, vUv + vec2(cos(a), sin(a)) * uPx * 1.5).rgb; } o = vec4(c / 16. * .9, 1.); }`],

  final: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex, sBloom, sDof; uniform vec2 uRes, uWhip; uniform vec4 uTint, uRing, uIris; uniform float uT, uCA, uZoom, uFade, uFlash, uGrain, uSat, uExpo, uBloom, uBars, uGlitch, uUseDof;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 at(vec2 u) { u = clamp(u, .001, .999); vec3 c = texture(sTex, u).rgb; if (uUseDof < .5) return c; vec4 d = texture(sDof, u); return mix(c, d.rgb, d.a); }
void main() {
  float asp = uRes.x / uRes.y; vec2 uv = vUv, c = uv - .5; float r2 = dot(c, c), mask = 1.;
  if (uIris.z < 2.) { float d = length((vUv - uIris.xy) * vec2(asp, 1.)); mask = smoothstep(uIris.z, uIris.z - .008, d); }
  if (uRing.w > 0.) { vec2 q = (uv - uRing.xy) * vec2(asp, 1.); float d = length(q), k = exp(-pow((d - uRing.z) * 9., 2.)) * uRing.w; uv -= q / max(d, .001) * k * .06; }
  if (uGlitch > 0.) { float b = floor(vUv.y * 26.), s = floor(uT * 14.); uv.x += (h(vec2(b, s)) - .5) * step(.72, h(vec2(b + 9., s))) * uGlitch * .16; }
  c = uv - .5; float ca = uCA * r2 * .016 + uGlitch * .012; vec3 col = vec3(0.); vec2 w = uWhip - c * uZoom * smoothstep(0., .2, r2);
  if (dot(w, w) > 1e-6) { float j = h(gl_FragCoord.xy + fract(uT) * 60.); for (int i = 0; i < 12; i++) { vec2 p = uv + w * ((float(i) + j) / 12. - .5); col += vec3(at(p - c * ca).r, at(p).g, at(p + c * ca).b); } col /= 12.; }
  else col = vec3(at(uv - c * ca).r, at(uv).g, at(uv + c * ca).b);
  col += texture(sBloom, uv).rgb * uBloom; col *= uTint.rgb;
  col = aces(col * uExpo); float lum = dot(col, vec3(.3, .59, .11)); col = mix(vec3(lum), col, uSat); col = mix(col, col * col * (3. - 2. * col), .40);
  col *= 1. - r2 * uTint.a; col = mix(col, vec3(1.), uFlash) * uFade * mask;
  col = pow(max(col, 0.), vec3(1. / 2.2)); col += (h(gl_FragCoord.xy + floor(uT * 24.) * 13.7) - .5) * uGrain * mask * step(.01, uFade);
  col *= step(uBars, vUv.y) * step(vUv.y, 1. - uBars); o = vec4(col, mask);
}`],
  // Поверх игры: прозрачный фон, свечение тоже полупрозрачное
  over: [FULL, `in vec2 vUv; out vec4 o; uniform sampler2D sTex, sBloom; uniform float uExpo, uBloom, uFade; uniform vec4 uFlashC;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() { vec4 t = texture(sTex, vUv); vec3 b = texture(sBloom, vUv).rgb * uBloom; float g = max(b.r, max(b.g, b.b)), l = max(t.r, max(t.g, t.b)), a = clamp(max(t.a, l * .8) + g * .6, 0., 1.); if (a < .002 && uFlashC.a <= 0.) { o = vec4(0.); return; }
  vec3 c = aces((t.rgb + b) / max(a, .02) * uExpo); c = mix(c, c * c * (3. - 2. * c), .28); c = pow(c, vec3(1. / 2.2)) * a; c = c * (1. - uFlashC.a) + uFlashC.rgb * uFlashC.a; a = a + (1. - a) * uFlashC.a; o = vec4(c, a) * uFade; }`]
};
