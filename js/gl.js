'use strict';

/* =========================================================
   WebGL-Schicht: setzt das Weltbild (480×270) auf der Grafikkarte
   zusammen und legt das Licht darauf.

   Ablauf je Bild (drawWorld in js/render.js):
     Weltbild W + Figurenebene F + Objektebene P → Gl.frame() → Canvas
     in ck-facher Größe → Bildschirm, darüber als 2D-Canvas die Deckebene.
   Durchgänge in Gl.frame():
     1 LIGHT   Licht mit Schlagschatten und Lichtfahnen (960×540, sparsam 480×270)
     2 RIM     Randlicht, pixelgenau (480×270)
     3 BRIGHT, BLUR   Glühen (240×135)
     4 MIST    Schwaden des Bodennebels (240×135)
     5 COMPOSE Zusammensetzen in Bildschirmgröße: Hitzeflimmern, Druckwellen,
               Spiegelungen, Licht, Nebel, Vordergrund mit Durchsicht, Glühen

   Rückfall: Gl.ready() liefert false, dann zeichnet render.js alles
   in einem Zug auf W, mit dem einfachen Lichtschein. Der Grund steht
   einmal in der Konsole ([gl]). Per file:// sind die Sprites nur dank
   der Pakete in assets/sprites/data/ als Textur erlaubt (js/sprites.js).
   Zum Nachsehen in der Konsole: Gl.debug = 'figs' | 'props' | 'light' |
   'rim' | 'shafts' | 'glow' | 'mist' | 'wet' zeigt den jeweiligen Zwischenstand.
   ========================================================= */

/* Lichterliste: je Bild von render.js gefüllt (Welteinheiten), höchstens max gelten – die stärksten im Bild.
   Schatten werfen nur die cast stärksten, die es dürfen; das schwächste davon blendet aus, bevor es wechselt. */
const Lights = (() => {
  const CFG = { max: 16, cast: 3, fade: 0.08 };
  const list = [], rgb = {};
  const parse = (col) => rgb[col] || (rgb[col] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16) / 255));

  function clear() { list.length = 0; }
  /** x, y, r in Einheiten, col '#rrggbb', k = Stärke (1 = Fackel); o: { flick: Flackern (Faktor), cast: wirft Schatten } */
  function add(x, y, r, col, k = 1, o = {}) {
    if (k > 0.01 && r > 1) list.push({ x, y, r, rgb: parse(col), k, flick: o.flick ?? 1, cast: !!o.cast });
  }
  // die geltenden Lichter für das Bild ab camX; w = Gewicht des Schattens
  function pick(camX) {
    const mid = camX + VIEW_W / 2;
    for (const l of list) { l.score = l.k * (1 - Math.abs(l.x - mid) / (VIEW_W / 2 + l.r)); l.w = 0; }
    const out = list.filter((l) => l.score > 0).sort((a, b) => b.score - a.score).slice(0, CFG.max);
    const cast = out.filter((l) => l.cast), next = cast[CFG.cast] ? cast[CFG.cast].score : -1;
    for (const l of cast.slice(0, CFG.cast)) l.w = Math.min(1, (l.score - next) / CFG.fade);
    return out;
  }
  return { CFG, clear, add, pick, parse };
})();

const Gl = (() => {
  // ein Dreieck über das ganze Bild, ohne Puffer
  const FLOOR_ROWS = (VIEW_H - GROUND_Y) / 2, POOLS = 4, HOLES = 8, SHOCKS = SHOCK.max;
  const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
  const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uWorld, uFigs, uProps;
const ivec2 SIZE = ivec2(${VIEW_W / 2}, ${VIEW_H / 2});
bool inside(ivec2 p) { return p.x >= 0 && p.y >= 0 && p.x < SIZE.x && p.y < SIZE.y; }
float figAt(ivec2 p) { return inside(p) ? texelFetch(uFigs, p, 0).a : 0.0; }
float propAt(ivec2 p) { return inside(p) ? texelFetch(uProps, p, 0).a : 0.0; }
#define LIGHTS ${Lights.CFG.max}
uniform int uCount;
uniform vec4 uPos[LIGHTS];    // Ort und Reichweite (Weltpixel), Stärke
uniform vec4 uCol[LIGHTS];    // Farbe, Gewicht des Schattens
float falloff(vec2 d, float r) { float q = max(0.0, 1.0 - dot(d, d) / (r * r)); return q * q; }
`;
  /* Licht (halbiert, damit Werte bis 2 passen) und Lichtfahnen. Unter der Fußlinie fehlt ein Licht dort, wo ihm der
     Punkt der Figur im Weg steht, der seinen Schatten hierher wirft: h = Höhe an der Figur, H = Höhe des Lichts */
  const LIGHT = `${HEAD}
uniform float uFoot, uTexel, uTime;
uniform vec4 uMoon;           // Ort, Radius, Stärke (0 = keine Fahnen)
uniform vec3 uMoonCol;
uniform float uLean;          // Neigung der Fahnen
layout(location = 0) out vec4 light;
layout(location = 1) out vec4 shafts;
const float MIN_H = 95.0;     // niedrigere Lichter würfen endlose Schatten
float caster(float x, float y) {
  ivec2 p = ivec2(floor(vec2(x, y)));
  return max(figAt(p), propAt(p));
}
float shade(vec2 p, vec2 l) {
  float d = p.y - uFoot;
  if (d <= 0.0) return 0.0;
  float h = d / 0.5, H = max(MIN_H, uFoot - l.y);
  if (h >= H) return 0.0;
  float s = 0.0, soft = 0.4 + h * 0.02;      // weiter weg von den Füßen wird der Rand weicher
  for (int i = -2; i <= 2; i++) s += caster(l.x + (p.x + float(i) * soft * 0.5 - l.x) * (1.0 - h / H), uFoot - h);
  return s / 5.0;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, float(SIZE.y) / uTexel - gl_FragCoord.y) * uTexel;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < uCount; i++) {
    float a = falloff(p - uPos[i].xy, uPos[i].z) * uPos[i].w;
    if (a <= 0.001) continue;
    if (uCol[i].a > 0.0) a *= 1.0 - uCol[i].a * shade(p, uPos[i].xy);
    sum += uCol[i].rgb * a;
  }
  light = vec4(sum * 0.5, 1.0);
  shafts = vec4(0.0, 0.0, 0.0, 1.0);
  if (uMoon.w > 0.0) {
    vec2 v = p - uMoon.xy;
    float len = length(v), ang = atan(v.x, v.y) - uLean, s = 0.0;
    for (int i = 0; i < 5; i++) {
      float f = float(i), at = (f - 2.0) * 0.17 + 0.03 * sin(uTime * 0.11 + f * 1.7), w = 0.035 + 0.02 * mod(f * 2.0, 3.0);
      s += smoothstep(w, 0.0, abs(ang - at)) * (0.65 + 0.35 * sin(uTime * 0.35 + f * 2.3));
    }
    s *= smoothstep(uMoon.z * 0.9, uMoon.z * 2.2, len) * smoothstep(uFoot + 30.0, uFoot - 90.0, p.y);
    shafts.rgb = uMoonCol * s * uMoon.w;
  }
}`;
  /* Randlicht: auf dem zweiten Pixel von außen (das äußerste ist die dunkle Kontur), wo zum Licht hin keine Figur mehr
     kommt. Zwei leere Pixel dahinter, damit gerasterte Figuren (Aschegänger) nicht überall funkeln */
  const RIM = `${HEAD}
uniform vec3 uRimUp;          // Glut von unten
out vec4 color;
bool edge(ivec2 p, vec2 d) {
  return figAt(p + ivec2(round(d))) > 0.5 && figAt(p + ivec2(round(d * 2.0))) < 0.5 && figAt(p + ivec2(round(d * 3.0))) < 0.5;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  p.y = SIZE.y - 1 - p.y;
  color = vec4(0.0, 0.0, 0.0, 1.0);
  if (figAt(p) < 0.5 || propAt(p) > 0.5) return;
  for (int i = 0; i < uCount; i++) {
    vec2 d = uPos[i].xy - vec2(p);
    float a = falloff(d, uPos[i].z) * uPos[i].w;
    if (a > 0.02 && edge(p, normalize(d + vec2(0.001)))) color.rgb += uCol[i].rgb * a;
  }
  if (uRimUp.r + uRimUp.g + uRimUp.b > 0.0 && edge(p, vec2(0.0, 1.0))) color.rgb += uRimUp;
}`;
  // Glühen: nur sehr helle, kräftig gefärbte Stellen. Weiß zählt nicht (Treffer-Blitz, Blitzschlag), Figuren erst bei Glutfarben
  const BRIGHT = `${HEAD}
out vec4 color;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  q.y = SIZE.y / 2 - 1 - q.y;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 p = q * 2 + ivec2(i & 1, i >> 1);
    vec3 c = texelFetch(uWorld, p, 0).rgb;
    float hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, 0.001), fig = figAt(p);
    sum += c * smoothstep(mix(0.72, 0.9, fig), mix(0.95, 1.0, fig), hi) * smoothstep(mix(0.42, 0.62, fig), mix(0.62, 0.8, fig), sat);
  }
  color = vec4(sum * 0.25, 1.0);
}`;
  const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uDir;            // ein Schritt in Texturkoordinaten
out vec4 color;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(uSrc, 0));
  vec3 sum = vec3(0.0);
  float n = 0.0;
  for (int i = -8; i <= 8; i++) {
    float w = exp(-float(i * i) / 24.0);
    sum += texture(uSrc, uv + uDir * float(i)).rgb * w;
    n += w;
  }
  color = vec4(sum / n, 1.0);
}`;
  // Ziehender Nebel: zwei Lagen Rauschen, die gegeneinander über den Boden treiben (uScroll: Kamera in Weltpixeln)
  const MIST = `${HEAD}
uniform float uFoot, uTime, uScroll;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float banks(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 3.1) * 0.12; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, float(SIZE.y) * 0.5 - gl_FragCoord.y) * 2.0;
  float y = p.y - uFoot, env = smoothstep(-62.0, 2.0, y) * mix(1.0, 0.55, smoothstep(4.0, 44.0, y)), d = 0.0;
  if (env > 0.0) {
    d = smoothstep(0.38, 0.8, banks(vec2((p.x + uScroll) * 0.016 + uTime * 0.10, y * 0.045 - uTime * 0.03)))
      + smoothstep(0.42, 0.85, banks(vec2((p.x + uScroll * 1.15) * 0.026 - uTime * 0.07 + 40.0, y * 0.07 + uTime * 0.02))) * 0.6;
  }
  color = vec4(vec3(min(1.0, d * env / 1.3)), 1.0);
}`;
  /* Zusammensetzen: jeder Weltpixel punktgenau als Block aus ck × ck Bildpunkten, das Licht darüber stufenlos.
     Verstärken statt abdunkeln: Licht vervielfacht die Farbe der Kulisse, Arena-Objekte
     und Figuren bekommen weniger, Figuren nie unter FIG_MIN */
  const COMPOSE = `${HEAD}
uniform int uScale, uShow;
uniform sampler2D uLight, uShafts, uRim, uGlow;
uniform vec3 uAmb;
uniform float uGain, uShine, uGlowK;
uniform float uFoot, uTime;
uniform sampler2D uBack;      // Kulisse samt Boden, noch ohne Spielebene
uniform bool uBackOn;         // uBack gilt für dieses Bild
uniform float uHeat;          // Hitzeflimmern: größte Verschiebung (Weltpixel), 0 = aus
uniform vec4 uShock[${SHOCKS}]; // Druckwellen: Mitte, Radius des Rings, größte Verschiebung (Weltpixel, 0 = keine)
uniform sampler2D uWet;       // Maske der Wasserstellen im gestreckten Boden
uniform int uRow[${FLOOR_ROWS}];    // linker Rand jeder Bodenzeile auf dem Schirm (Weltpixel), wie drawFloor
uniform vec4 uWetCol;         // Farbe, Stärke (0 = keine)
uniform float uWetWave;
uniform vec4 uPool[${POOLS}]; // spiegelnde Arena-Objekte: Mitte x, halbe Breite, Wellen, Stärke (0 = keins)
uniform vec4 uPoolCol[${POOLS}];
uniform sampler2D uMist;
uniform vec3 uFog;
uniform float uFogK;
uniform sampler2D uFront;     // Vordergrund, vormultipliziert
uniform int uFrontX;          // Lage der Ebene; unter -9999 gibt es keine
uniform vec4 uHole[${HOLES}]; // Durchsicht: Mitte, Halbachsen (0 = keine)
out vec4 color;
const float FIG_MIN = 0.85, FIG_GAIN = 0.7, GLOW_MAX = 0.35;
float top(vec3 c) { return max(c.r, max(c.g, c.b)); }
// verstärken, ohne dass helle Stellen ausfressen: ab 0,75 immer flacher, der Farbton bleibt
vec3 gain(vec3 c, vec3 k) {
  vec3 v = c * k;
  float m = top(v);
  if (m <= 0.75) return v;
  return v * (max(0.75 + 0.25 * (1.0 - exp((0.75 - m) / 0.25)), min(m, top(c))) / m);
}
// Hitze und Druckwellen verschieben um ganze Weltpixel, nur wo auf der Kulisse nichts steht
vec3 backdrop(ivec2 p, vec3 c) {
  ivec2 d = ivec2(0);
  float y = float(p.y), up = uFoot - y;
  if (uHeat > 0.0 && up > 0.0 && up <= 150.0) {
    float w = sin(y * 0.42 + uTime * 5.0 + float(p.x) * 0.035) + sin(y * 0.17 + uTime * 3.1 - float(p.x) * 0.05);
    d.x = int(round(w * 0.5 * uHeat * (1.0 - smoothstep(30.0, 150.0, up))));
  }
  for (int i = 0; i < ${SHOCKS}; i++) {
    vec2 v = vec2(p) - uShock[i].xy;
    float l = length(v), w = 1.0 - abs(l - uShock[i].z) / 16.0;
    if (uShock[i].w > 0.0 && w > 0.0 && l > 1.0) d -= ivec2(round(v / l * uShock[i].w * min(1.0, w * 1.5)));
  }
  if (d == ivec2(0) || figAt(p) > 0.0 || propAt(p) > 0.0) return c;
  if (top(abs(texelFetch(uBack, p, 0).rgb - c)) > 0.002) return c;
  return texelFetch(uBack, clamp(p + d, ivec2(0), SIZE - 1), 0).rgb;
}
// Spiegelung an der Fußlinie; squash = so viel Höhe zeigt eine Bodenzeile (flacher Blick auf die Fläche)
vec4 mirror(ivec2 p, int j, float squash, float wave) {
  float dx = wave * sin(float(j) * 0.9 + uTime * 3.2 + float(p.x) * 0.12);
  ivec2 q = ivec2(p.x + int(round(dx)), int(uFoot) - 1 - int(float(j) * squash));
  return inside(q) ? texelFetch(uFigs, q, 0) : vec4(0.0);
}
vec3 wet(ivec2 p, vec3 c, out float mask) {
  mask = 0.0;
  int j = p.y - int(uFoot);
  if (j < 0 || j >= ${FLOOR_ROWS} || figAt(p) > 0.5) return c;
  if (uWetCol.a > 0.0) {
    ivec2 u = ivec2(p.x - uRow[j], j);
    if (u.x >= 0 && u.x < textureSize(uWet, 0).x && texelFetch(uWet, u, 0).a > 0.5) {
      vec4 f = mirror(p, j, 1.0, uWetWave);
      c = c * (1.0 - f.a * uWetCol.a) + f.rgb * uWetCol.rgb * uWetCol.a;
      mask = 1.0;
    }
  }
  for (int i = 0; i < ${POOLS}; i++) {
    vec4 P = uPool[i];
    if (P.w <= 0.0) continue;
    vec2 d = vec2((float(p.x) - P.x) / P.y, float(j) / 7.0);     // der nasse Rand reicht etwas weiter als das Objekt
    float k = P.w * (1.0 - smoothstep(0.45, 1.0, dot(d, d)));
    if (k <= 0.0) continue;
    vec4 f = mirror(p, j, 2.0, P.z);
    c = c * (1.0 - f.a * k) + f.rgb * uPoolCol[i].rgb * k;
    mask = max(mask, k);
  }
  return c;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) / uScale;
  p.y = SIZE.y - 1 - p.y;
  vec2 uv = gl_FragCoord.xy / vec2(SIZE * uScale);
  vec3 c = texelFetch(uWorld, p, 0).rgb;
  float pool;
  if (uBackOn) c = backdrop(p, c);
  c = wet(p, c, pool);
  vec3 L = texture(uLight, uv).rgb * 2.0;
  vec3 K = mix(L, vec3(top(L)), 0.22);       // zum Verstärken etwas blasser, damit die Farben der Kulisse hervortreten
  float fig = figAt(p);
  // was selbst leuchtet (Flammen, Lava, Runen) und die fast weißen Kerne darin behalten ihre Farbe
  float hot = smoothstep(0.75, 0.95, top(c)) * smoothstep(0.4, 0.6, 1.0 - min(c.r, min(c.g, c.b)) / max(top(c), 0.001));
  hot = max(hot, 0.85 * smoothstep(0.88, 0.98, top(c)));
  vec3 scene = mix(gain(c, uAmb + mix(uGain, min(uGain, 1.2), propAt(p)) * K), c, hot) + (L * uShine + texture(uShafts, uv).rgb) * (1.0 - c);
  vec3 body = gain(c, max(vec3(FIG_MIN), uAmb) + FIG_GAIN * K) + texelFetch(uRim, ivec2(p.x, SIZE.y - 1 - p.y), 0).rgb;
  vec3 g = texture(uGlow, uv).rgb * uGlowK;
  vec3 o = mix(scene, body, fig);
  float mist = texture(uMist, uv).r;
  if (uFogK > 0.0) o = mix(o, uFog * (uAmb * 0.75 + L * 1.1), mist * uFogK * mix(1.0, 0.4, fig));
  if (uFrontX > -9999) {
    vec4 f = texelFetch(uFront, ivec2(p.x - uFrontX, p.y), 0);
    if (f.a > 0.0) {
      // Figuren und hohe Objekte scheinen überall durch, samt dem Raum über ihren Köpfen (Zeichen, Lebensbalken)
      float near = 0.0;
      for (int i = 0; i < 15; i++) near += figAt(p + ivec2((i % 3 - 1) * 9, (i / 3) * 8));
      float see = max(0.7 * max(fig, propAt(p)), 0.6 * min(1.0, near / 4.0));
      vec2 at = vec2(uv.x, 1.0 - uv.y) * vec2(SIZE);
      for (int i = 0; i < ${HOLES}; i++) if (uHole[i].z > 0.0) see = max(see, 0.92 * (1.0 - smoothstep(0.35, 1.0, length((at - uHole[i].xy) / uHole[i].zw))));
      o = o * (1.0 - f.a * (1.0 - see)) + f.rgb * (1.0 - see);
    }
  }
  o += g * min(1.0, GLOW_MAX / max(top(g), 0.001));
  // feines Rauschen gegen Streifen in den weichen Verläufen
  o += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uShow == 1) { vec4 f = texelFetch(uFigs, p, 0); o = f.rgb + vec3(0.25, 0.0, 0.25) * (1.0 - f.a); }
  if (uShow == 2) { vec4 f = texelFetch(uProps, p, 0); o = f.rgb + vec3(0.25, 0.0, 0.25) * (1.0 - f.a); }
  if (uShow == 3) o = L;
  if (uShow == 4) o = texelFetch(uRim, ivec2(p.x, SIZE.y - 1 - p.y), 0).rgb;
  if (uShow == 5) o = texture(uShafts, uv).rgb;
  if (uShow == 6) o = g;
  if (uShow == 7) o = vec3(mist);
  if (uShow == 8) o = vec3(pool);
  color = vec4(o, 1.0);
}`;
  const SHOW = { figs: 1, props: 2, light: 3, rim: 4, shafts: 5, glow: 6, mist: 7, wet: 8 };

  let state = 'new';                        // new → on ⇄ lost, off = endgültig ohne WebGL
  let cv = null, gl = null, prog = null, tex = null, buf = null;
  let propsOn = false;                      // auf der Textur der Objektebene steht etwas
  let backOn = false;                       // die Kulisse dieses Bilds ist hochgeladen (back)
  const still = { wet: null, front: null }; // feste Ebenen: zuletzt hochgeladenes Canvas
  const UNIT = { world: 0, figs: 1, props: 2, light: 3, shafts: 4, rim: 5, glow: 6, src: 7, back: 8, wet: 9, front: 10, mist: 11 };

  function off(reason) {
    if (state === 'off') return;
    state = 'off';
    console.warn('[gl] Rückfall auf das klassische Bild: ' + reason);
  }

  // Übersetzen anstoßen, ohne nach dem Ergebnis zu fragen – erst die Frage danach wartet auf den Treiber
  function begin(frag) {
    const p = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    return { p, shaders };
  }
  // Programm samt Orten seiner Uniforms; die Texturen liegen auf festen Einheiten
  function link({ p, shaders }) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).find(Boolean) || gl.getProgramInfoLog(p));
    }
    const loc = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    gl.useProgram(p);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
      loc[name] = gl.getUniformLocation(p, name);
      const unit = UNIT[name.slice(1).toLowerCase()];
      if (unit !== undefined) gl.uniform1i(loc[name], unit);
    }
    return { p, loc };
  }
  function texture(unit, w, h, format, filter) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, filter);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    return t;
  }
  // Zwischenbild aus einer oder mehreren Texturen (units), leer
  function target(units, w, h, format, filter) {
    const f = gl.createFramebuffer(), t = units.map((u) => texture(u, w, h, format, filter));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.drawBuffers(t.map((x, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('Zwischenbild unvollständig');
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { f, t, w, h };
  }

  const FRAGS = { light: LIGHT, rim: RIM, bright: BRIGHT, blur: BLUR, mist: MIST, compose: COMPOSE };
  let ahead = null;                         // vom Ladebildschirm angestoßene Programme (warm)
  const beginAll = () => Object.fromEntries(Object.entries(FRAGS).map(([n, frag]) => [n, begin(frag)]));

  // Shader, Texturen und Zwischenbilder; auch nach einem verlorenen Grafikkontext
  function build() {
    try {
      const begun = ahead || beginAll();
      ahead = null;
      prog = {};
      for (const n in begun) prog[n] = link(begun[n]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);        // Farben vormultipliziert, wie im Canvas
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      const w = VIEW_W / 2, h = VIEW_H / 2;
      tex = {};
      for (const n of ['world', 'figs', 'props', 'back']) tex[n] = texture(UNIT[n], w, h, gl.RGBA8, gl.NEAREST);
      // Licht zweimal: voll in doppelter Weltauflösung, sparsam in einfacher; frame() bindet das passende
      const lamp = (s) => target([UNIT.light, UNIT.shafts], w * s, h * s, gl.RGB10_A2, gl.LINEAR);
      buf = { light1: lamp(1), light2: lamp(2), rim: target([UNIT.rim], w, h, gl.RGBA8, gl.NEAREST),
        mist: target([UNIT.mist], w / 2, h / 2, gl.RGBA8, gl.LINEAR),
        glowA: target([UNIT.src], w / 2, h / 2, gl.RGBA8, gl.LINEAR), glowB: target([UNIT.glow], w / 2, h / 2, gl.RGBA8, gl.LINEAR) };
    } catch (e) {
      off('Shader lässt sich nicht übersetzen – ' + e.message);
      return;
    }
    propsOn = false;
    backOn = false;
    for (const n in still) { still[n] = null; tex[n] = texture(UNIT[n], 1, 1, gl.RGBA8, gl.NEAREST); }   // Platzhalter
    state = 'on';
  }

  function open() {
    const opt = { alpha: false, antialias: false, depth: false, stencil: false };
    cv = document.createElement('canvas');
    gl = cv.getContext('webgl2', { ...opt, failIfMajorPerformanceCaveat: true });
    if (!gl) {
      const soft = document.createElement('canvas').getContext('webgl2', opt);
      off(soft ? 'nur Software-Rendering' : 'kein WebGL 2');
      return false;
    }
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();                 // sonst stellt der Browser den Kontext nie wieder her
      if (state !== 'on') return;
      state = 'lost';
      console.warn('[gl] Grafikkontext verloren – klassisches Bild, bis er wieder da ist');
    });
    cv.addEventListener('webglcontextrestored', () => { if (state === 'lost') build(); });
    return true;
  }
  function start() { if (gl || open()) build(); }

  /* Beim Laden (Render.warmSteps): Shader im Hintergrund übersetzen lassen; true = der Treiber ist noch nicht fertig.
     Kennt der Browser die Nachfrage nicht, wartet erst available() auf sie */
  function warm() {
    if (state !== 'new' || Sprites.locked) return false;
    if (!gl) return open();                                         // je Aufruf ein Schritt, dazwischen wird gezeichnet
    if (!ahead) { ahead = beginAll(); return true; }
    const ext = gl.getExtension('KHR_parallel_shader_compile');
    return !!ext && Object.values(ahead).some(({ p }) => !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR));
  }

  // Taugt WebGL hier überhaupt? Startet die Schicht beim ersten Aufruf
  function available() {
    if (Sprites.locked) off('ein Sprite-Paket fehlt (node tools/sprite-pack.js)');
    else if (state === 'new') start();
    return state !== 'off';
  }
  // Kann dieses Bild über WebGL laufen?
  const ready = () => Gfx.level !== 'classic' && available() && state === 'on' && !gl.isContextLost();

  // Bildschirmgröße bis k = 4 (1920×1080), darüber genügt bei geradem k die halbe
  const scaleOf = (k) => (k > 4 && k % 2 === 0 ? k / 2 : k);

  function upload(name, src) {
    gl.activeTexture(gl.TEXTURE0 + UNIT[name]);
    gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  // feste Ebene (Vordergrund, Maske nasser Flächen): wird nur hochgeladen, wenn sie wechselt
  function layer(name, src) {
    if (still[name] === src) return;
    gl.deleteTexture(tex[name]);
    tex[name] = texture(UNIT[name], src.width, src.height, gl.RGBA8, gl.NEAREST);
    upload(name, src);
    still[name] = src;
  }
  function refuse(e) {
    off(e.name === 'SecurityError' ? 'gesperrte Textur (Bilddatei per file://)' : 'Textur abgelehnt – ' + e.message);
  }
  // Kulisse samt Boden, bevor die Spielebene darauf kommt (nur nötig, wenn frame() mit heat oder shocks folgt)
  function back(world) {
    if (!ready()) return;
    try { upload('back', world); backOn = true; } catch (e) { refuse(e); }
  }
  function bind(unit, t) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  }
  // Durchgang p in das Zwischenbild b (null = Canvas); set belegt die Uniforms
  function pass(p, b, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, b ? b.f : null);
    gl.viewport(0, 0, b ? b.w : cv.width, b ? b.h : cv.height);
    gl.useProgram(p.p);
    if (set) set(p.loc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const posA = new Float32Array(Lights.CFG.max * 4), colA = new Float32Array(Lights.CFG.max * 4);
  const poolA = new Float32Array(POOLS * 4), poolC = new Float32Array(POOLS * 4), holeA = new Float32Array(HOLES * 4), shockA = new Float32Array(SHOCKS * 4);

  /**
   * Ein Bild rechnen: world, figs und props sind Canvases in Weltpixeln (props = null: leer), k der Maßstab des Bildschirms.
   * o: { lights: Lights.pick(), ox, oy: Versatz der Spielebene (Weltpixel), amb: Grundlicht [r, g, b], gain, shine,
   *      rimUp: [r, g, b] | null, moon: { x, y, r, lean, rgb, k } | null (Bildpixel), t, full: mit Lichtfahnen und Glühen,
   *      scroll: Kamera, heat: Flimmern (Weltpixel) und shocks: [{ x, y, r, px }, …] (Bildpixel) – beide brauchen back(), fog: { rgb, k } | null,
   *      front: { cv, x } | null, holes: [[x, y, rx, ry], …] (Bildpixel),
   *      wet: { cv, rows, rgb, k, wave } | null, pools: [{ x, rx, rgb, k, wave }, …] (Bildpixel) }
   * Liefert das fertige Canvas (nur in diesem Bild gültig) oder null, wenn klassisch weitergezeichnet werden muss.
   */
  function frame(world, figs, props, k, o) {
    const ck = scaleOf(k), w = world.width * ck, h = world.height * ck;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    try {
      upload('world', world);
      upload('figs', figs);
      if (props) upload('props', props);
      else if (propsOn) {                   // einmal leeren
        bind(UNIT.props, tex.props);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, world.width, world.height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(world.width * world.height * 4));
      }
      propsOn = !!props;
      if (o.front) layer('front', o.front.cv);
      if (o.wet) layer('wet', o.wet.cv);
    } catch (e) {
      refuse(e);
      return null;
    }
    const backdrop = backOn;
    backOn = false;
    const n = o.lights.length, foot = GROUND_Y / 2 + o.oy;
    o.lights.forEach((l, i) => {
      posA.set([l.x / 2 + o.ox, l.y / 2 + o.oy, l.r / 2, l.k * l.flick], i * 4);
      colA.set([...l.rgb, l.w], i * 4);
    });
    const lamps = (loc) => { gl.uniform1i(loc.uCount, n); gl.uniform4fv(loc.uPos, posA); gl.uniform4fv(loc.uCol, colA); };

    // während ein Zwischenbild entsteht, darf seine Textur an keiner benutzten Einheit hängen: LIGHT und RIM lesen nur tex
    const lb = o.full ? buf.light2 : buf.light1, m = o.full && o.moon;
    pass(prog.light, lb, (loc) => {
      lamps(loc);
      gl.uniform1f(loc.uFoot, foot);
      gl.uniform1f(loc.uTexel, world.width / lb.w);
      gl.uniform1f(loc.uTime, o.t);
      gl.uniform4f(loc.uMoon, m ? m.x : 0, m ? m.y : 0, m ? m.r : 1, m ? m.k : 0);
      gl.uniform3fv(loc.uMoonCol, m ? m.rgb : [0, 0, 0]);
      gl.uniform1f(loc.uLean, m ? m.lean : 0);
    });
    pass(prog.rim, buf.rim, (loc) => { lamps(loc); gl.uniform3fv(loc.uRimUp, o.rimUp || [0, 0, 0]); });
    if (o.full) {
      pass(prog.bright, buf.glowA);
      bind(UNIT.src, buf.glowA.t[0]);
      pass(prog.blur, buf.glowB, (loc) => gl.uniform2f(loc.uDir, 1 / buf.glowB.w, 0));
      bind(UNIT.src, buf.glowB.t[0]);
      pass(prog.blur, buf.glowA, (loc) => gl.uniform2f(loc.uDir, 0, 1 / buf.glowA.h));
    }
    if (o.fog) pass(prog.mist, buf.mist, (loc) => {
      gl.uniform1f(loc.uFoot, foot);
      gl.uniform1f(loc.uTime, o.t);
      gl.uniform1f(loc.uScroll, o.scroll);
    });
    poolA.fill(0); holeA.fill(0); shockA.fill(0);
    o.shocks.slice(0, SHOCKS).forEach((q, i) => shockA.set([q.x, q.y, q.r, q.px], i * 4));
    o.pools.slice(0, POOLS).forEach((q, i) => { poolA.set([q.x, q.rx, q.wave, q.k], i * 4); poolC.set([...q.rgb, 0], i * 4); });
    o.holes.slice(0, HOLES).forEach((q, i) => holeA.set(q, i * 4));
    bind(UNIT.back, tex.back);
    bind(UNIT.mist, buf.mist.t[0]);
    bind(UNIT.wet, tex.wet);
    bind(UNIT.front, tex.front);
    bind(UNIT.light, lb.t[0]);
    bind(UNIT.shafts, lb.t[1]);
    bind(UNIT.rim, buf.rim.t[0]);
    bind(UNIT.glow, buf.glowA.t[0]);
    pass(prog.compose, null, (loc) => {
      gl.uniform1i(loc.uScale, ck);
      gl.uniform1i(loc.uShow, SHOW[api.debug] || 0);
      gl.uniform3fv(loc.uAmb, o.amb);
      gl.uniform1f(loc.uGain, o.gain);
      gl.uniform1f(loc.uShine, o.shine);
      gl.uniform1f(loc.uGlowK, o.full ? 1.1 : 0);
      gl.uniform1f(loc.uFoot, foot);
      gl.uniform1f(loc.uTime, o.t);
      gl.uniform1i(loc.uBackOn, backdrop ? 1 : 0);
      gl.uniform1f(loc.uHeat, o.heat);
      gl.uniform4fv(loc.uShock, shockA);
      gl.uniform4f(loc.uWetCol, ...(o.wet ? [...o.wet.rgb, o.wet.k] : [0, 0, 0, 0]));
      gl.uniform1f(loc.uWetWave, o.wet ? o.wet.wave : 0);
      if (o.wet) gl.uniform1iv(loc.uRow, o.wet.rows);
      gl.uniform4fv(loc.uPool, poolA);
      gl.uniform4fv(loc.uPoolCol, poolC);
      gl.uniform3fv(loc.uFog, o.fog ? o.fog.rgb : [0, 0, 0]);
      gl.uniform1f(loc.uFogK, o.fog ? o.fog.k : 0);
      gl.uniform1i(loc.uFrontX, o.front ? o.front.x : -10000);
      gl.uniform4fv(loc.uHole, holeA);
    });
    return gl.isContextLost() ? null : cv;
  }

  const api = { ready, available, warm, back, frame, debug: null, get state() { return state; }, get context() { return gl; } };
  return api;
})();
