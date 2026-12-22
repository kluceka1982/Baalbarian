'use strict';

/* =========================================================
   WebGL-Schicht: setzt das Weltbild (480×270) auf der Grafikkarte
   zusammen. Der Ort für Licht, Schatten und Spiegelungen; noch
   reicht der Shader das Bild unverändert durch.

   Ablauf je Bild (drawWorld in js/render.js):
     Weltbild W + Figurenebene F → Gl.frame() → Canvas in ck-facher
     Größe → Bildschirm, darüber als 2D-Canvas die Deckebene.

   Rückfall: Gl.ready() liefert false, dann zeichnet render.js alles
   wie bisher in einem Zug auf W. Der Grund steht einmal in der
   Konsole ([gl]). Per file:// sind die Sprites nur dank der Pakete
   in assets/sprites/data/ als Textur erlaubt (js/sprites.js).
   Zum Nachsehen in der Konsole: Gl.debug = 'figs' zeigt die Figurenebene.
   ========================================================= */

const Gl = (() => {
  // ein Dreieck über das ganze Bild, ohne Puffer
  const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
  // Zusammensetzen: jeder Weltpixel punktgenau als Block aus ck × ck Bildpunkten
  const COMPOSE = `#version 300 es
precision highp float;
uniform sampler2D uWorld, uFigs;
uniform int uScale;
uniform bool uShowFigs;
out vec4 color;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) / uScale;
  p.y = textureSize(uWorld, 0).y - 1 - p.y;
  color = vec4(texelFetch(uWorld, p, 0).rgb, 1.0);
  if (uShowFigs) {
    vec4 f = texelFetch(uFigs, p, 0);
    color.rgb = f.rgb + vec3(0.25, 0.0, 0.25) * (1.0 - f.a);
  }
}`;

  let state = GFX_LEVEL === 'classic' ? 'off' : 'new';   // new → on ⇄ lost, off = endgültig ohne WebGL
  let cv = null, gl = null, prog = null, loc = null, tex = null;

  function off(reason) {
    if (state === 'off') return;
    state = 'off';
    console.warn('[gl] Rückfall auf das klassische Bild: ' + reason);
  }

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function link(frag) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  // Textur in Weltpixeln, punktgenau gelesen
  function texture(unit) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, VIEW_W / 2, VIEW_H / 2);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    return t;
  }

  // Shader und Texturen; auch nach einem verlorenen Grafikkontext
  function build() {
    try {
      prog = link(COMPOSE);
    } catch (e) {
      off('Shader lässt sich nicht übersetzen – ' + e.message);
      return;
    }
    loc = {};
    for (const n of ['uWorld', 'uFigs', 'uScale', 'uShowFigs']) loc[n] = gl.getUniformLocation(prog, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);          // Farben vormultipliziert, wie im Canvas
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    tex = [texture(0), texture(1)];
    state = 'on';
  }

  function start() {
    const opt = { alpha: false, antialias: false, depth: false, stencil: false };
    cv = document.createElement('canvas');
    gl = cv.getContext('webgl2', { ...opt, failIfMajorPerformanceCaveat: true });
    if (!gl) {
      const soft = document.createElement('canvas').getContext('webgl2', opt);
      off(soft ? 'nur Software-Rendering' : 'kein WebGL 2');
      return;
    }
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();                 // sonst stellt der Browser den Kontext nie wieder her
      if (state !== 'on') return;
      state = 'lost';
      console.warn('[gl] Grafikkontext verloren – klassisches Bild, bis er wieder da ist');
    });
    cv.addEventListener('webglcontextrestored', () => { if (state === 'lost') build(); });
    build();
  }

  // Kann dieses Bild über WebGL laufen? Startet die Schicht beim ersten Aufruf
  function ready() {
    if (state === 'new') {
      if (Sprites.locked) off('ein Sprite-Paket fehlt (node tools/sprite-pack.js)');
      else start();
    } else if (state === 'on' && Sprites.locked) off('ein Sprite-Paket fehlt (node tools/sprite-pack.js)');
    return state === 'on' && !gl.isContextLost();
  }

  // Bildschirmgröße bis k = 4 (1920×1080), darüber genügt bei geradem k die halbe
  const scaleOf = (k) => (k > 4 && k % 2 === 0 ? k / 2 : k);

  function upload(unit, src) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex[unit]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  /**
   * Ein Bild rechnen: world und figs sind Canvases in Weltpixeln, k der Maßstab des Bildschirms.
   * Liefert das fertige Canvas (nur in diesem Bild gültig) oder null, wenn klassisch weitergezeichnet werden muss.
   */
  function frame(world, figs, k) {
    const ck = scaleOf(k), w = world.width * ck, h = world.height * ck;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    try {
      upload(0, world);
      upload(1, figs);
    } catch (e) {
      off(e.name === 'SecurityError' ? 'gesperrte Textur (Bilddatei per file://)' : 'Textur abgelehnt – ' + e.message);
      return null;
    }
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.uniform1i(loc.uWorld, 0);
    gl.uniform1i(loc.uFigs, 1);
    gl.uniform1i(loc.uScale, ck);
    gl.uniform1i(loc.uShowFigs, api.debug === 'figs' ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return gl.isContextLost() ? null : cv;
  }

  const api = { ready, frame, debug: null, get state() { return state; }, get context() { return gl; } };
  return api;
})();
