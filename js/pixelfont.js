'use strict';

/* =========================================================
   Pixelschrift – eigene Bitmap-Schrift im 16-Bit-Stil.
   Keine Schriftdatei nötig (läuft offline per file://).
   Raster: Zeile 0 = Oberkante der Großbuchstaben, Grundlinie
   unter Zeile 6, Unterlängen in Zeilen 7–8. Darüber 2 Zeilen
   Platz für Akzente (Ä, Ö, Ü, é …).
   Unbekannte Zeichen: erst Zerlegung in Grundbuchstabe + Akzent,
   sonst Notlösung über die Systemschrift (hart gerastert).
   ========================================================= */

const PixelFont = (() => {
  const ACC = 2, CAP = 7, DESC = 2;
  const H = ACC + CAP + DESC;     // Zellenhöhe in Schriftpixeln
  const PAD = 2;                  // Rand im Zwischenspeicher für Kontur/Schatten

  // Zeilen durch Leerzeichen getrennt, '#' = Pixel
  const G = {
    'A': '.###. #...# #...# ##### #...# #...# #...#',
    'B': '####. #...# #...# ####. #...# #...# ####.',
    'C': '.###. #...# #.... #.... #.... #...# .###.',
    'D': '####. #...# #...# #...# #...# #...# ####.',
    'E': '##### #.... #.... ####. #.... #.... #####',
    'F': '##### #.... #.... ####. #.... #.... #....',
    'G': '.###. #...# #.... #.### #...# #...# .####',
    'H': '#...# #...# #...# ##### #...# #...# #...#',
    'I': '### .#. .#. .#. .#. .#. ###',
    'J': '..### ...#. ...#. ...#. ...#. #..#. .##..',
    'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
    'L': '#.... #.... #.... #.... #.... #.... #####',
    'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#',
    'N': '#...# ##..# #.#.# #..## #...# #...# #...#',
    'O': '.###. #...# #...# #...# #...# #...# .###.',
    'P': '####. #...# #...# ####. #.... #.... #....',
    'Q': '.###. #...# #...# #...# #.#.# #..#. .##.#',
    'R': '####. #...# #...# ####. #.#.. #..#. #...#',
    'S': '.###. #...# #.... .###. ....# #...# .###.',
    'T': '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
    'U': '#...# #...# #...# #...# #...# #...# .###.',
    'V': '#...# #...# #...# #...# #...# .#.#. ..#..',
    'W': '#...# #...# #...# #.#.# #.#.# ##.## #...#',
    'X': '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    'Y': '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
    'Z': '##### ....# ...#. ..#.. .#... #.... #####',

    'a': '..... ..... .###. ....# .#### #...# .####',
    'b': '#.... #.... ####. #...# #...# #...# ####.',
    'c': '.... .... .### #... #... #... .###',
    'd': '....# ....# .#### #...# #...# #...# .####',
    'e': '..... ..... .###. #...# ##### #.... .###.',
    'f': '..## .#.. #### .#.. .#.. .#.. .#..',
    'g': '..... ..... .#### #...# #...# #...# .#### ....# .###.',
    'h': '#.... #.... ####. #...# #...# #...# #...#',
    'i': '# . # # # # #',
    'ı': '. . # # # # #',
    'j': '..# ... ..# ..# ..# ..# ..# #.# .#.',
    'ȷ': '... ... ..# ..# ..# ..# ..# #.# .#.',
    'k': '#... #... #..# #.#. ##.. #.#. #..#',
    'l': '#. #. #. #. #. #. .#',
    'm': '..... ..... ##.#. #.#.# #.#.# #.#.# #.#.#',
    'n': '..... ..... #.##. ##..# #...# #...# #...#',
    'o': '..... ..... .###. #...# #...# #...# .###.',
    'p': '..... ..... ####. #...# #...# #...# ####. #.... #....',
    'q': '..... ..... .#### #...# #...# #...# .#### ....# ....#',
    'r': '.... .... #.## ##.. #... #... #...',
    's': '..... ..... .#### #.... .###. ....# ####.',
    't': '.#.. .#.. #### .#.. .#.. .#.. ..##',
    'u': '..... ..... #...# #...# #...# #..## .##.#',
    'v': '..... ..... #...# #...# #...# .#.#. ..#..',
    'w': '..... ..... #...# #...# #.#.# #.#.# .#.#.',
    'x': '..... ..... #...# .#.#. ..#.. .#.#. #...#',
    'y': '..... ..... #...# #...# #...# #...# .#### ....# .###.',
    'z': '..... ..... ##### ...#. ..#.. .#... #####',
    'ß': '.##.. #..#. #..#. #.##. #...# #...# #.##.',

    '0': '.###. #...# #..## #.#.# ##..# #...# .###.',
    '1': '.#. ##. .#. .#. .#. .#. ###',
    '2': '.###. #...# ....# ...#. ..#.. .#... #####',
    '3': '####. ....# ....# .###. ....# ....# ####.',
    '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
    '5': '##### #.... ####. ....# ....# #...# .###.',
    '6': '.###. #.... #.... ####. #...# #...# .###.',
    '7': '##### ....# ...#. ..#.. .#... .#... .#...',
    '8': '.###. #...# #...# .###. #...# #...# .###.',
    '9': '.###. #...# #...# .#### ....# ....# .###.',

    ' ': '... ... ... ... ... ... ...',
    '.': '. . . . . . #',
    ',': '.. .. .. .. .. .# .# #.',
    ':': '. . # . . . #',
    ';': '.. .. .# .. .. .# .# #.',
    '!': '# # # # # . #',
    '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
    '-': '.... .... .... ####',
    '–': '..... ..... ..... #####',
    '—': '....... ....... ....... #######',
    '−': '..... ..... ..... #####',
    '+': '..... ..#.. ..#.. ##### ..#.. ..#..',
    '=': '..... ..... ##### ..... ##### .....',
    '/': '....# ....# ...#. ..#.. .#... #.... #....',
    '\\': '#.... #.... .#... ..#.. ...#. ....# ....#',
    '(': '..# .#. #.. #.. #.. .#. ..#',
    ')': '#.. .#. ..# ..# ..# .#. #..',
    '[': '## #. #. #. #. #. ##',
    ']': '## .# .# .# .# .# ##',
    '%': '##..# ##.#. ...#. ..#.. .#... .#.## #..##',
    '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
    '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
    '*': '..... #.#.# .###. ##### .###. #.#.#',
    '_': '..... ..... ..... ..... ..... ..... ..... #####',
    '<': '...# ..#. .#.. #... .#.. ..#. ...#',
    '>': '#... .#.. ..#. ...# ..#. .#.. #...',
    '|': '# # # # # # #',
    '\'': '# #',
    '’': '.# #.',
    '‘': '.# #.',
    '"': '#.# #.#',
    '“': '.#.# #.#.',
    '”': '.#.# #.#.',
    '„': '.... .... .... .... .... .... .#.# #.#.',
    '·': '. . . #',
    '×': '..... #...# .#.#. ..#.. .#.#. #...#',
    // Controller: PlayStation-Symbole und Steuerkreuz
    '✕': '..... #...# .#.#. ..#.. .#.#. #...#',
    '○': '..... .###. #...# #...# #...# .###.',
    '□': '..... ##### #...# #...# #...# #####',
    '△': '..... ..#.. .#.#. .#.#. #...# #####',
    '✚': '..##.. ..##.. ###### ###### ..##.. ..##..',
    '…': '..... ..... ..... ..... ..... ..... #.#.#',
    '→': '..... ..#.. ...#. ##### ...#. ..#..',
    '←': '..... ..#.. .#... ##### .#... ..#..',
    '↑': '..#.. .###. #.#.# ..#.. ..#.. ..#.. ..#..',
    '↓': '..#.. ..#.. ..#.. ..#.. #.#.# .###. ..#..',
    '◀': '..... ...## .#### ##### .#### ...##',
    '▶': '..... ##... ####. ##### ####. ##...',
    '▼': '..... ##### ##### .###. ..#..',
    '▲': '..... ..#.. .###. ##### #####',
    '◆': '..... ..#.. .###. ##### .###. ..#..',
    '★': '..... ..#.. ..#.. ##### .###. .#.#. #...#',   // Ruhmesstern (Meisterschaft)
    '°': '.#. #.# .#.',
    '^': '.#. #.#',
    '`': '#. .#',
    '´': '.# #.',
  };

  // Akzente für zerlegte Zeichen (Ä = A + ¨ usw.)
  const MARKS = {
    '̈': ['#.#'],              // Trema / Umlaut
    '́': ['.#', '#.'],         // Akut
    '̀': ['#.', '.#'],         // Gravis
    '̂': ['.#.', '#.#'],       // Zirkumflex
    '̌': ['#.#', '.#.'],       // Hatschek
    '̃': ['.#.#', '#.#.'],     // Tilde
    '̊': ['##', '##'],         // Ring
    '̆': ['#.#', '.#.'],       // Brevis
    '̄': ['###'],              // Makron
  };
  const CEDILLA = ['.#', '#.'];
  const TALL = new Set('bdfhklt0123456789ß');

  function parse(src) {
    const rows = src.split(' ');
    const w = Math.max(...rows.map((r) => r.length));
    const px = [];
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([x, y + ACC]); });
    return { w, px };
  }

  const cache = new Map();

  function compose(ch) {
    const nfd = ch.normalize('NFD');
    if (nfd.length < 2) return null;
    let base = nfd[0];
    if (base === 'i') base = 'ı';
    if (base === 'j') base = 'ȷ';
    if (!G[base]) return null;
    const gl = parse(G[base]);
    const px = gl.px.slice();
    const upper = base !== base.toLowerCase() || TALL.has(base);
    for (const m of nfd.slice(1)) {
      if (m === '̧') {
        const ox = Math.max(0, Math.floor((gl.w - 2) / 2));
        CEDILLA.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([ox + x, ACC + CAP + y]); });
        continue;
      }
      const mk = MARKS[m];
      if (!mk) continue;
      const mw = mk[0].length, ox = Math.max(0, Math.round((gl.w - mw) / 2));
      const top = upper ? 0 : ACC;   // Großbuchstaben: über der Versalhöhe; klein: über der x-Höhe
      mk.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') px.push([ox + x, top + y]); });
    }
    return { w: gl.w, px };
  }

  // Notlösung: Zeichen mit der Systemschrift hart rastern
  let rasterCv = null;
  function raster(ch) {
    if (!rasterCv) rasterCv = document.createElement('canvas');
    const size = CAP + 3;
    rasterCv.width = size * 2; rasterCv.height = H;
    const c = rasterCv.getContext('2d', { willReadFrequently: true });
    c.clearRect(0, 0, rasterCv.width, H);
    c.font = `bold ${size}px sans-serif`;
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#fff';
    c.fillText(ch, 0, ACC + CAP);
    const w = Math.max(1, Math.min(rasterCv.width, Math.ceil(c.measureText(ch).width)));
    const d = c.getImageData(0, 0, w, H).data;
    const px = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 110) px.push([x, y]);
    return { w, px };
  }

  function glyph(ch) {
    let gl = cache.get(ch);
    if (gl) return gl;
    gl = G[ch] ? parse(G[ch]) : compose(ch) || raster(ch);
    cache.set(ch, gl);
    return gl;
  }

  function widthPx(str) {
    let w = 0, n = 0;
    for (const ch of str) { w += glyph(ch).w; n++; }
    return n ? w + n - 1 : 0;
  }

  /* ---------- Zeichenketten vorrendern (mit Kontur/Schatten) ---------- */
  const strCache = new Map();

  function colorAt(color, y) {
    if (!Array.isArray(color)) return color;
    const r = clamp(y - ACC, 0, color.length - 1);
    return color[r];
  }

  function bake(str, color, outline, shadow) {
    const key = `${str}\u0001${color}\u0001${outline || ''}\u0001${shadow || ''}`;
    let cv = strCache.get(key);
    if (cv) return cv;
    if (strCache.size > 700) strCache.clear();
    const w = widthPx(str);
    cv = document.createElement('canvas');
    cv.width = w + PAD * 2; cv.height = H + PAD * 2;
    const c = cv.getContext('2d');
    // Pixel-Liste der ganzen Zeile
    const pts = [];
    let x = 0;
    for (const ch of str) {
      const gl = glyph(ch);
      for (const [gx, gy] of gl.px) pts.push([x + gx + PAD, gy + PAD]);
      x += gl.w + 1;
    }
    if (shadow) {
      c.fillStyle = shadow;
      for (const [px, py] of pts) c.fillRect(px + 1, py + 1, 1, 1);
      if (outline) for (const [px, py] of pts) { c.fillRect(px + 2, py + 1, 1, 1); c.fillRect(px + 1, py + 2, 1, 1); c.fillRect(px + 2, py + 2, 1, 1); }
    }
    if (outline) {
      c.fillStyle = outline;
      for (const [px, py] of pts) c.fillRect(px - 1, py - 1, 3, 3);
    }
    for (const [px, py] of pts) {
      c.fillStyle = colorAt(color, py - PAD);
      c.fillRect(px, py, 1, 1);
    }
    strCache.set(key, cv);
    return cv;
  }

  // Größe eines Schriftpixels in Gerätepixeln – immer ganzzahlig, damit nichts verschwimmt
  function pixelSize(c, scale) {
    const u = c.getTransform().a;
    return Math.max(1, Math.round(scale * u - 0.01));
  }

  /**
   * Text zeichnen. (x, y) in aktuellen Canvas-Koordinaten.
   * o: { scale, color (oder Farbliste pro Zeile), outline, shadow, align, baseline }
   */
  function draw(c, str, x, y, o = {}) {
    str = String(str);
    if (!str) return 0;
    const m = c.getTransform();
    const p = pixelSize(c, o.scale || 1);
    const cv = bake(str, o.color || '#fff', o.outline === undefined ? '#06040a' : o.outline, o.shadow || null);
    const wDev = (cv.width - PAD * 2) * p;
    let X = m.a * x + m.c * y + m.e;
    let Y = m.b * x + m.d * y + m.f;
    const align = o.align || 'left';
    if (align === 'center') X -= wDev / 2;
    else if (align === 'right') X -= wDev;
    const base = o.baseline || 'alphabetic';
    let rowY;                                    // Gerätepixel-Zeile der Versal-Oberkante
    if (base === 'top') rowY = Y;
    else if (base === 'middle') rowY = Y - (CAP * p) / 2;
    else rowY = Y - CAP * p;
    X = Math.round(X); rowY = Math.round(rowY);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(cv, X - PAD * p, rowY - (ACC + PAD) * p, cv.width * p, cv.height * p);
    c.restore();
    return wDev / m.a;
  }

  // Breite in aktuellen Canvas-Koordinaten (ohne Kontur)
  function measure(c, str, scale = 1) {
    const p = pixelSize(c, scale);
    return (widthPx(String(str)) * p) / c.getTransform().a;
  }
  // Versalhöhe in aktuellen Canvas-Koordinaten
  function capHeight(c, scale = 1) {
    return (CAP * pixelSize(c, scale)) / c.getTransform().a;
  }

  return { draw, measure, capHeight, CAP };
})();
