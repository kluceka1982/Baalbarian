'use strict';

/* =========================================================
   Grafik im 16-Bit-Stil: prozedurale Kulisse, Figuren, Licht,
   HUD & Screens. Keine Bilddateien – alles wird gezeichnet.

   Zwei Auflösungen:
   - Welt-Puffer 480×270 (ein Weltpixel = 2 Einheiten des
     960×540-Spielraums), pixelscharf hochskaliert.
   - UI-Ebene direkt auf dem Bildschirm in 960er-Einheiten mit
     eingebauter Pixelschrift (js/pixelfont.js).
   In der Arena läuft der Welt-Puffer durch die WebGL-Schicht
   (js/gl.js); Wetter, Ankündigungen und alles darüber liegen dann
   auf einer eigenen Deckebene. Ohne WebGL ist beides ein Puffer.
   Figuren sind handgezeichnete Pixel-Sprites (js/sprites.js),
   gebacken beim Start. Leuchteffekte (Schwertspur, Wirbel,
   Block, Auren) werden additiv darübergelegt.
   ========================================================= */

const PIX_W = VIEW_W / 2, PIX_H = VIEW_H / 2;     // 480×270

const Render = (() => {
  let k = 2;        // Gerätepixel pro Weltpixel (ganzzahlig, ≥ 2)
  let L = null;     // vorgerenderte Ebenen

  const PAR_MOUNT = 0.15, PAR_RUINS = 0.45, PAR_FRONT = 1.25;
  const MW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_MOUNT + 4);
  const RW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_RUINS + 4);
  const BW = Math.ceil(ARENA_W * PAR_FRONT + VIEW_W + 200);

  // Wackeln nach Tiefe: Anteil am Wackeln der Spielebene. Der Himmel steht still, der Vordergrund wackelt nur waagerecht
  const SHAKE = { far: 0.15, mid: 0.45, floor: 1.25, front: 1.4 };
  // Fluchtboden: unterste Bodenzeile so viel breiter und schneller als die Fußlinie (1 = flach), dazwischen linear
  const FLOOR_K = 1.35;
  const FLOOR_H = (VIEW_H - GROUND_Y) / 2;                    // Bodenzeilen (Weltpixel)
  const FLOOR_W = Math.ceil(ARENA_W * FLOOR_K / 4) * 2;       // Breite der gestreckten Ebene (Weltpixel)
  // Luftperspektive: Deckkraft des Schleiers am Horizont in der Nebelfarbe, je Reich mal BIOMES[id].haze
  const HAZE = { far: 0.35, mid: 0.15 };

  const INK = '#06040a';           // Konturfarbe (fast schwarz)
  const MOSAIC_DUR = 0.4;

  /* ---------------- Puffer ---------------- */
  function mkCanvas(w, h, read) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d', read ? { willReadFrequently: true } : undefined);
    c.imageSmoothingEnabled = false;
    return { cv, c };
  }
  const W = mkCanvas(PIX_W, PIX_H);                   // Welt
  const SPR_W = 180, SPR_H = 130, SPR_OX = 90, SPR_OY = 118;
  const S = mkCanvas(SPR_W, SPR_H, true);             // Sprite-Pass
  const M = mkCanvas(PIX_W, PIX_H);                   // Mosaik
  // nur mit WebGL-Schicht (js/gl.js)
  const F = mkCanvas(PIX_W, PIX_H);                   // Figurenebene: nur die Figuren, sonst durchsichtig
  const P = mkCanvas(PIX_W, PIX_H);                   // Objektebene: was Schatten wirft, aber kein Randlicht bekommt
  const O = mkCanvas(PIX_W, PIX_H);                   // Deckebene: Wetter, Ankündigungen, Vordergrund, Stimmung
  const O2 = mkCanvas(PIX_W, PIX_H);                  // … und was über einem Farbschleier liegt (tint)
  let crt = null;                                     // Röhren-Muster (pro Skalierung)

  /* ---------------- kleine Helfer ---------------- */
  const snap = (v) => Math.round(v / 2) * 2;          // auf ganze Weltpixel (in Einheiten)
  const stepA = (a, n = 4) => Math.ceil(clamp(a, 0, 1) * n) / n;   // Alpha in festen Stufen
  const blink = (t, hz = 1.6, duty = 0.7) => (t * hz) % 1 < duty;

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // Farbstufen aus Verlaufs-Stopps: [[pos, '#hex', alpha], …]
  function bands(stops, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : i / (n - 1);
      let j = 0;
      while (j < stops.length - 2 && f > stops[j + 1][0]) j++;
      const [p0, c0, a0 = 1] = stops[j], [p1, c1, a1 = 1] = stops[j + 1];
      const q = clamp((f - p0) / ((p1 - p0) || 1), 0, 1);
      const A = hexRgb(c0), B = hexRgb(c1);
      out.push([lerp(A[0], B[0], q), lerp(A[1], B[1], q), lerp(A[2], B[2], q), lerp(a0, a1, q)]);
    }
    return out;
  }
  const q5 = (v) => { v = clamp(Math.round(v), 0, 255); return (v & 0xf8) | (v >> 5); };   // 15-Bit-Farbe

  /**
   * Pixelgenau füllen mit geordnetem Dithering zwischen Farbstufen.
   * Rechteck und fn-Koordinaten in Einheiten; fn liefert 0…1 (oder null = auslassen).
   * atop: nur auf bereits gedeckte Pixel malen.
   */
  function dither(c, x, y, w, h, fn, cols, atop = false) {
    const cw = c.canvas.width, ch = c.canvas.height;
    const x0 = Math.max(0, Math.floor(x / 2)), y0 = Math.max(0, Math.floor(y / 2));
    const x1 = Math.min(cw, Math.ceil((x + w) / 2)), y1 = Math.min(ch, Math.ceil((y + h) / 2));
    const pw = x1 - x0, ph = y1 - y0;
    if (pw <= 0 || ph <= 0) return;
    const img = c.getImageData(x0, y0, pw, ph), d = img.data, n = cols.length - 1;
    for (let py = 0; py < ph; py++) {
      for (let px = 0; px < pw; px++) {
        const X = x0 + px, Y = y0 + py, o = (py * pw + px) * 4;
        if (atop && d[o + 3] === 0) continue;
        const f = fn(X * 2 + 1, Y * 2 + 1);
        if (f === null) continue;
        const v = clamp(f, 0, 1) * n;
        let i = Math.floor(v);
        if (v - i > bayer(X, Y)) i++;
        const col = cols[Math.min(n, i)], a = col[3];
        if (a <= 0) continue;
        const da = d[o + 3] / 255, oa = a + da * (1 - a);
        d[o] = (col[0] * a + d[o] * da * (1 - a)) / oa;
        d[o + 1] = (col[1] * a + d[o + 1] * da * (1 - a)) / oa;
        d[o + 2] = (col[2] * a + d[o + 2] * da * (1 - a)) / oa;
        d[o + 3] = oa * 255;
      }
    }
    c.putImageData(img, x0, y0);
  }

  // Nach dem Vorrendern: 15-Bit-Farben, harte Kanten
  function pixelize(cv, hard = true) {
    const c = cv.getContext('2d', { willReadFrequently: true });
    const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (hard) d[i + 3] = d[i + 3] < 100 ? 0 : 255;
      if (d[i + 3] === 0) continue;
      d[i] = q5(d[i]); d[i + 1] = q5(d[i + 1]); d[i + 2] = q5(d[i + 2]);
    }
    c.putImageData(img, 0, 0);
  }

  function ell(c, x, y, rx, ry, rot = 0) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  }
  // Rechteck auf dem Weltpixel-Raster (Einheiten, gerade Werte → ganze Pixel)
  function box(c, x, y, w, h, col) {
    const X = snap(x), Y = snap(y);
    c.fillStyle = col;
    c.fillRect(X, Y, snap(x + w) - X, snap(y + h) - Y);
  }
  // Ellipse aus Pixelzeilen (keine Kantenglättung)
  function pixEllipse(c, cx, cy, rx, ry, col) {
    const R = Math.max(2, snap(ry)), X = snap(cx), Y = snap(cy);
    c.fillStyle = col;
    for (let dy = -R; dy < R; dy += 2) {
      const yy = (dy + 1) / R;
      const hw = snap(rx * Math.sqrt(Math.max(0, 1 - yy * yy)));
      if (hw > 0) c.fillRect(X - hw, Y + dy, hw * 2, 2);
    }
  }

  /* ---------------- Text (Pixelschrift) ---------------- */
  const sizeToScale = (s) => (s < 16 ? 1 : s < 26 ? 2 : s < 36 ? 3 : s < 50 ? 4 : s < 64 ? 5 : 7);

  function text(c, str, x, y, o = {}) {
    return PixelFont.draw(c, str, x, y, {
      scale: o.scale || sizeToScale(o.size || 16),
      color: o.color || '#fff',
      outline: o.stroke === false ? null : INK,
      shadow: o.glow || o.shadow || null,
      align: o.align || 'center',
      baseline: o.baseline || 'alphabetic',
    });
  }
  const measure = (c, str, scale = 1) => PixelFont.measure(c, str, scale);
  const fmt = fmtInt;
  const STACK_BOXES = 10;   // mehr Stufen (tiefe Kreise, Abgrundsegen) stehen als Zahl statt als Kästchen
  const flick = (t, i) => 0.85 + 0.1 * Math.sin(t * 17 + i * 2.1) + 0.06 * Math.sin(t * 29 + i * 5.3);

  function makeLayer(w, h, fn, hard = true) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w / 2); cv.height = Math.ceil(h / 2);
    const c = cv.getContext('2d', { willReadFrequently: true });   // nur beim Vorrendern gelesen
    c.scale(0.5, 0.5);
    fn(c, w, h);
    if (hard !== null) pixelize(cv, hard);
    // in eine normale (GPU-)Fläche kopieren – zur Laufzeit wird nur noch gezeichnet
    const out = document.createElement('canvas');
    out.width = cv.width; out.height = cv.height;
    out.getContext('2d').drawImage(cv, 0, 0);
    return { c: out, w, h };
  }
  // Radialer Lichtschein in Farbstufen mit Dithering
  function makeGlow(rx, ry, stops, n = 5) {
    return makeLayer(rx * 2, ry * 2, (c, w, h) => {
      dither(c, 0, 0, w, h, (x, y) => Math.hypot((x - w / 2) / rx, (y - h / 2) / ry), bands(stops, n));
    }, null);
  }

  /* ---------------- Kulisse vorrendern ---------------- */
  // Vignette + Abdunklung unten (statt Verlauf: Dither-Stufen)
  function bakeVignette(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => {
      const d = (Math.hypot(x - w / 2, y - h * 0.52) - 230) / 410;
      const b = (y - (h - 60)) / 60 * 0.6;
      return Math.max(d, b);
    }, bands([[0, '#000000', 0], [0.5, '#000000', 0.35], [1, '#000000', 0.75]], 5));
  }
  function bakeRed(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => (Math.hypot(x - w / 2, y - h / 2) - 230) / 370,
      bands([[0, '#aa0000', 0], [0.5, '#b40808', 0.45], [1, '#be0a0a', 0.95]], 5));
  }
  // Wellen-Ereignis Nebel: Dunkelheit mit Sichtkreis in der Mitte (doppelte Bildgröße,
  // damit sie dem Barbaren überallhin folgen kann); erst beim ersten Nebel gebacken
  const FOG_SIGHT = 170;
  // Baals Traum: Farbe der fremden Seele je Herkunftsreich (Schimmer und Rune)
  const SOUL_COL = { ruins: '#ff5a4a', forest: '#7ad05a', swamp: '#5ad0b0', cave: '#e0a84a', graveyard: '#9affc0', blight: '#8aa030', shore: '#5ab0ff', field: '#d06a4a', pass: '#e8f8ff', desert: '#f0e0b0', lair: '#ffe23a', spire: '#e070ff', hell: '#ff8a2a' };
  // Sandsturm, Schneesturm (js/traits.js stormOn): enge Sicht, weiter als im Nebel; Blendung (Sonnenlegionär): enger Kreis mit hellem Rand
  const STORM_SIGHT = 240, GLARE_SIGHT = 120;
  const stormLayers = {};
  let glareLayer = null;
  function bakeStorm(col) {
    return (c, w, h) => dither(c, 0, 0, w, h, (x, y) => (Math.hypot(x - w / 2, (y - h / 2) * 1.25) - STORM_SIGHT + 40) / 140,
      bands([[0, col, 0], [0.5, col, 0.55], [1, col, 0.88]], 5));
  }
  // kein weißer Vollbildblitz: dunkel bis auf einen engen Kreis, an seinem Rand ein warmer, heller Saum
  function bakeGlare(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => (Math.hypot(x - w / 2, (y - h / 2) * 1.25) - GLARE_SIGHT + 30) / 90,
      bands([[0, '#fff4d8', 0], [0.22, '#fff0c8', 0.42], [0.42, '#a08050', 0.6], [0.65, '#120c08', 0.86], [1, '#0a0604', 0.94]], 6));
  }
  let darkLayer = null, bloodFogLayer = null;
  function bakeDarkness(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => (Math.hypot(x - w / 2, (y - h / 2) * 1.25) - FOG_SIGHT + 40) / 120,
      bands([[0, '#06040a', 0], [0.5, '#0a0810', 0.7], [1, '#06040a', 0.94]], 5));
  }
  function bakeFog(color) {
    return (c, w, h) => dither(c, 0, 0, w, h, (x, y) => Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)),
      bands([[0, color, 0.55], [0.6, color, 0.25], [1, color, 0]], 4));
  }
  // einmal gebacken: beim Laden (warmSteps), sonst beim ersten Gebrauch
  const needDark = () => { darkLayer ||= makeLayer(VIEW_W * 2, VIEW_H * 2, bakeDarkness, null); };
  const needGlare = () => { glareLayer ||= makeLayer(VIEW_W * 2, VIEW_H * 2, bakeGlare, null); };
  const needStorm = (kind) => { stormLayers[kind] ||= makeLayer(VIEW_W * 2, VIEW_H * 2, bakeStorm(kind === 'snow' ? '#c8d4e0' : '#6a4a2a'), null); };
  const needBloodFog = () => { bloodFogLayer ||= makeLayer(540, 90, bakeFog('#7a0c1a'), null); };

  // Lichtschein, Partikel-Konfiguration usw. teilen sich alle Abschnitte; die Kulissen
  // selbst (js/backdrops.js) werden je Abschnitt erst bei Bedarf gebacken.
  function bake() {
    L = {
      vignette: makeLayer(VIEW_W, VIEW_H, bakeVignette, null),
      red: makeLayer(VIEW_W, VIEW_H, bakeRed, null),
      playerLight: makeGlow(170, 170, [[0, '#ff9650', 0.1], [1, '#ff9650', 0]], 4),
      aura: makeGlow(76, 76, [[0, '#ff9628', 0.34], [0.6, '#ff7a1e', 0.12], [1, '#ff781e', 0]], 5),
      eliteAura: makeGlow(100, 100, [[0, '#ff7a1e', 0.3], [1, '#ff3c14', 0]], 4),
      bountyAura: makeGlow(100, 100, [[0, '#ffd34a', 0.4], [0.6, '#ffb030', 0.14], [1, '#ff9a1e', 0]], 4),
      moonGlow: makeGlow(120, 120, [[0, '#ff3a28', 0.35], [0.5, '#c81414', 0.12], [1, '#8a0a0a', 0]], 5),
      redAura: makeGlow(100, 100, [[0, '#ff1e14', 0.8], [0.5, '#ff1e14', 0.3], [1, '#ff1e14', 0]], 5),
      portal: makeGlow(44, 44, [[0, '#aa50e6', 0.6], [0.5, '#6428a0', 0.25], [1, '#3c1464', 0]], 5),
      darkPortal: makeGlow(44, 44, [[0, '#e6283a', 0.55], [0.5, '#8a0a1e', 0.25], [1, '#3c0a14', 0]], 5),   // Schattenbarbar
      titleGlow: makeGlow(330, 70, [[0, '#c81914', 0.55], [0.6, '#8c0c10', 0.2], [1, '#5a0a0a', 0]], 5),
      fireGlow: makeGlow(40, 40, [[0, '#ff8a32', 0.5], [0.5, '#ff5a1e', 0.18], [1, '#ff3c14', 0]], 5),
      venomGlow: makeGlow(30, 30, [[0, '#9aff5a', 0.35], [1, '#5ac83a', 0]], 4),
      poisonGlow: makeGlow(34, 34, [[0, '#d07aff', 0.4], [1, '#7a3ab0', 0]], 4),
      blightGlow: makeGlow(40, 40, [[0, '#c8e05a', 0.38], [0.6, '#7a9a3a', 0.12], [1, '#3a4a1a', 0]], 4),
      spiritGlow: makeGlow(34, 34, [[0, '#b0fff0', 0.42], [1, '#4ac0b0', 0]], 4),
      steelGlow: makeGlow(60, 60, [[0, '#e8f0ff', 0.36], [0.6, '#a8b8d0', 0.12], [1, '#6a7a90', 0]], 4),   // Schlickkrabbe im Panzer
      seaGlow: makeGlow(80, 80, [[0, '#a8e0ff', 0.36], [0.6, '#5aa8e0', 0.12], [1, '#2a5a8a', 0]], 5),     // Wrackküste
      rustGlow: makeGlow(80, 80, [[0, '#ff9a6a', 0.36], [0.6, '#d06a4a', 0.12], [1, '#7a2a1a', 0]], 5),    // Feld der Gefallenen
      frostGlow: makeGlow(60, 60, [[0, '#d8f4ff', 0.38], [0.6, '#8ac8f0', 0.12], [1, '#4a8ac0', 0]], 5),   // Frostpass
      glareGlow: makeGlow(60, 60, [[0, '#fffae0', 0.6], [0.5, '#ffe08a', 0.2], [1, '#ffb030', 0]], 5),     // Blendschild
      sandGlow: makeGlow(80, 80, [[0, '#ffd8a0', 0.3], [0.6, '#e0a060', 0.1], [1, '#8a5a2a', 0]], 5),      // Knochenwüste
      goldGlow: makeGlow(80, 80, [[0, '#fff0a0', 0.4], [0.6, '#ffc83a', 0.13], [1, '#a8701a', 0]], 5),     // Drachenhort
      arcaneGlow: makeGlow(80, 80, [[0, '#ecdcff', 0.42], [0.6, '#a070ff', 0.14], [1, '#4a1a9a', 0]], 5),  // Sternenturm
      hexGlow: makeGlow(80, 80, [[0, '#b45aff', 0.4], [0.6, '#7a28c8', 0.14], [1, '#5a1a8a', 0]], 5),   // Vesh'kar
      clawGlow: makeGlow(80, 80, [[0, '#6ab4ff', 0.38], [0.6, '#3a78d8', 0.13], [1, '#1a3a8a', 0]], 5),   // Rhazka
      lanternGlow: makeGlow(130, 130, [[0, '#ffc864', 0.3], [0.45, '#ff9a3c', 0.1], [1, '#ff7a28', 0]], 5),
      coinGlow: makeGlow(16, 16, [[0, '#ffd34a', 0.45], [1, '#ffb030', 0]], 3),
      introGlow: makeGlow(190, 120, [[0, '#ff7a2a', 0.3], [0.5, '#c83a14', 0.12], [1, '#7a1a0a', 0]], 5),
      glyphGlow: makeGlow(64, 36, [[0, '#3ad8ff', 0.32], [0.6, '#2a8ad8', 0.1], [1, '#2a6ad8', 0]], 4),
      // Baals Traum: Schimmer der fremden Seele in der Farbe ihres Herkunftsreichs
      soulGlow: Object.fromEntries(Object.entries(SOUL_COL).map(([id, col]) => [id, makeGlow(80, 80, [[0, col, 0.32], [1, col, 0]], 4)])),
      // Champion-Affixe: Schein in der Farbe des Affixes (js/affixes.js)
      affixGlow: Object.fromEntries(AFFIX_IDS.map((id) => [id, makeGlow(100, 100, [[0, AFFIXES[id].col, 0.34], [1, AFFIXES[id].col, 0]], 4)])),
    };
    prepare('ruins');
  }

  // Schleier über einer fernen Ebene, nach oben halb so dicht, in gerasterten Stufen
  function bakeHaze(c, w, h, col, a) {
    if (a <= 0) return;
    pixelize(c.canvas);           // erst harte Kanten, sonst machte der Schleier halb gedeckte Randpixel voll
    dither(c, 0, 0, w, h, (x, y) => (y - 120) / (GROUND_Y - 120), bands([[0, col, a * 0.5], [1, col, a]], 6), true);
  }
  // Boden in die Flucht strecken: jede Zeile um die Arenamitte, unten am breitesten – Fugen laufen dadurch auseinander
  const floorK = (j) => 1 + (FLOOR_K - 1) * j / (FLOOR_H - 1);
  function fanFloor(layer) {
    const F0 = mkCanvas(FLOOR_W, FLOOR_H), w = layer.c.width;
    for (let j = 0; j < FLOOR_H; j++) {
      const half = Math.round(w * floorK(j) / 2);
      F0.c.drawImage(layer.c, 0, j, w, 1, FLOOR_W / 2 - half, j, half * 2, 1);
    }
    return { c: F0.cv, w: FLOOR_W * 2, h: layer.h };
  }
  // gestreckten Boden zeichnen: jede Zeile läuft so viel schneller, wie sie breiter ist (camPx: Kamera in Weltpixeln)
  const floorLag = (j) => 1 + (SHAKE.floor - 1) * j / (FLOOR_H - 1);
  const floorX = (j, camPx, shx) => Math.round(PIX_W / 2 + (ARENA_W / 4 - PIX_W / 2 - camPx) * floorK(j)) - FLOOR_W / 2 + Math.round(shx * floorLag(j));
  function drawFloor(c, layer, camPx, shx, shy) {
    const lag = floorLag;
    let y = GROUND_Y / 2 + shy;
    for (let j = 0; j < FLOOR_H; j++) {
      const x = floorX(j, camPx, shx);
      // die nächste Zeile kann beim Wackeln einen Pixel tiefer rutschen: bis dorthin füllen, die letzte bis zum Bildrand
      const next = j < FLOOR_H - 1 ? GROUND_Y / 2 + j + 1 + Math.round(shy * lag(j + 1)) : Math.max(y + 1, PIX_H);
      c.drawImage(layer.c, 0, j, FLOOR_W, 1, x, y, FLOOR_W, Math.max(1, next - y));
      y = next;
    }
  }

  /* Bodenspuren (g.marks, addMark in js/entities.js): matt und dunkel, damit sie niemand für eine Ankündigung hält.
     Je Art, Farbe, Form (v), Größe und Stufe des Verwehens ein kleiner Stempel, der zeilenweise mit dem Fluchtboden läuft */
  const MARK_H = { blood: 7, burn: 9, crack: 11 }, MARK_STEPS = 6;
  let markStamps = new Map();
  function markStamp(m, step) {
    const key = [m.kind, m.col, m.v, m.r, step].join('|');
    let s = markStamps.get(key);
    if (s) return s;
    if (markStamps.size > 300) markStamps = new Map();
    const w = m.r + 8, h = MARK_H[m.kind], r = mulberry32(m.v * 97 + m.r + m.kind.length * 13), B = mkCanvas(w, h);
    const dot = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (bayer(x, y) < 1 - step / MARK_STEPS) { B.c.fillStyle = col; B.c.fillRect(x, y, 1, 1); } };
    const cx = w / 2, cy = (h - 1) / 2;
    if (m.kind === 'crack') {          // gezackte Strahlen von der Mitte, flach gedrückt
      const n = 7 + (m.v & 1);
      for (let i = 0; i < n; i++) {
        const a = (i + r() * 0.7) / n * Math.PI * 2, len = (m.r / 2) * (0.55 + r() * 0.45);
        let x = 0, y = 0;
        for (let q = 0; q < len; q++) {
          x += Math.cos(a) + (r() - 0.5) * 0.9; y += Math.sin(a) * (h / m.r) + (r() - 0.5) * 0.35;
          if (Math.abs(y) > cy) break;
          dot(cx + x, cy + y, 'rgba(4,3,6,0.85)');
          if (q < len * 0.45) dot(cx + x, cy + y + 1, 'rgba(4,3,6,0.5)');
        }
      }
    } else {
      const [cr, cg, cb] = m.kind === 'blood' ? hexRgb(m.col).map((v) => Math.round(v * 0.5)) : [8, 6, 8];
      const lobes = [r() * 6, r() * 6, r() * 6];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - cx) / (m.r / 2), dy = (y - cy) / (h / 2), a = Math.atan2(dy, dx);
        const d = Math.hypot(dx, dy) / (0.72 + 0.12 * Math.sin(a * 3 + lobes[0]) + 0.1 * Math.sin(a * 5 + lobes[1]) + 0.06 * Math.sin(a * 9 + lobes[2]));
        if (m.kind === 'blood') { if (d < 1) dot(x, y, `rgba(${cr},${cg},${cb},${d < 0.6 ? 0.85 : 0.65})`); }
        else if (d < 0.6 || (d < 1.15 && bayer(x + 1, y + 2) > (d - 0.6) / 0.55)) dot(x, y, `rgba(${cr},${cg},${cb},${d < 0.6 ? 0.6 : 0.45})`);
      }
      if (m.kind === 'blood') for (let i = 0; i < 7; i++) dot(cx + (r() - 0.5) * w * 0.95, r() * (h - 1), `rgba(${cr},${cg},${cb},0.7)`);   // Spritzer
    }
    s = B.cv;
    markStamps.set(key, s);
    return s;
  }
  function drawMarks(c, g, camPx, shx, shy) {
    for (const m of g.marks) {
      const age = g.time - m.at;
      if (m.biome !== g.biome || age < 0 || age >= MARKS.life) continue;
      // die Spur liegt vor der Fußlinie: so verankert, dass sie beim Entstehen genau unter ihrem Anlass liegt
      const mid = m.cam + VIEW_W / 2, wx = (mid + (m.x - mid) / floorK(m.j)) / 2 - PIX_W / 2 - camPx;
      if (Math.abs(wx) > PIX_W / 2 + 60) continue;
      const s = markStamp(m, Math.max(0, Math.ceil((age - MARKS.life + MARKS.fade) / MARKS.fade * (MARK_STEPS - 1))));
      for (let i = 0; i < s.height; i++) {
        const j = m.j - (s.height >> 1) + i;
        if (j < 0 || j >= FLOOR_H) continue;
        c.drawImage(s, 0, i, s.width, 1, Math.round(PIX_W / 2 + wx * floorK(j)) + Math.round(shx * floorLag(j)) - (s.width >> 1), GROUND_Y / 2 + j + Math.round(shy * floorLag(j)), s.width, 1);
      }
    }
  }

  // Ebenen eines Abschnitts backen (einmalig, danach im Speicher)
  const Lb = {};
  const BD = makeBackdrops({ snap, box, dither, bands, pixEllipse, ell, flame, flick, makeLayer, MW, RW, BW, PAR_FRONT });
  function prepare(id) {
    if (Lb[id] || !BD[id]) return;
    const d = BD[id], B = BIOME[id];
    const r = B.light.r, haze = B.haze ?? 1;
    Lb[id] = {
      sky: makeLayer(VIEW_W, VIEW_H, d.sky),
      far: makeLayer(MW, VIEW_H, (c, w, h) => { d.far(c, w, h); bakeHaze(c, w, h, B.fog.color, HAZE.far * haze); }),
      mid: makeLayer(RW, VIEW_H, (c, w, h) => { d.mid(c, w, h); bakeHaze(c, w, h, B.fog.color, HAZE.mid * haze); }),
      ground: fanFloor(makeLayer(ARENA_W, VIEW_H - GROUND_Y, d.ground)),
      groundGlow: d.groundGlow ? fanFloor(makeLayer(ARENA_W, VIEW_H - GROUND_Y, d.groundGlow, null)) : null,
      front: makeLayer(BW, VIEW_H, d.front),
      wet: null, frontGl: null,       // nur mit WebGL-Schicht (prepareGl)
      fog: makeLayer(540, 90, bakeFog(B.fog.color), null),
      light: [0.88, 0.94, 1].map((f) => makeGlow(r * f, r * f, B.light.stops, 6)),
    };
  }

  // was nur die WebGL-Schicht braucht: Maske nasser Flächen, Vordergrund samt seiner hohen Stücke
  function prepareGl(id) {
    const lb = Lb[id], d = BD[id];
    if (lb.frontGl) return;
    lb.frontGl = d.frontDense ? makeLayer(BW, VIEW_H, (c, w, h) => { d.frontDense(c, w, h); d.front(c, w, h); }) : lb.front;
    if (d.groundWet) lb.wet = fanFloor(makeLayer(ARENA_W, VIEW_H - GROUND_Y, d.groundWet));
  }

  /* ---------------- Titelbild des Hauptmenüs (Ebenen: js/titleart.js) ---------------- */
  const TA = makeTitleArt({ snap, box, dither, bands, pixEllipse, ell });
  let TL = null;      // erst beim ersten Titelbild gebacken
  function prepareTitle() {
    if (TL) return;
    // Ebenen mit gespiegeltem Rand, damit beim Neigen keine Lücke entsteht
    const pad = (fn, hard) => {
      const src = makeLayer(VIEW_W, VIEW_H, fn, hard).c, P = TILT.pad, B = mkCanvas(PIX_W + P * 2, PIX_H + P * 2);
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        B.c.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, P + (i > 0 ? PIX_W * 2 : 0), P + (j > 0 ? PIX_H * 2 : 0));
        B.c.drawImage(src, 0, 0);
      }
      return B.cv;
    };
    TL = { sky: pad(TA.sky), far: pad(TA.far), mid: pad(TA.mid), ground: pad(TA.ground), groundGlow: pad(TA.groundGlow, null) };
  }
  /* Neigung: Die Ebenen folgen der Maus, vorn um höchstens x bzw. y Weltpixel, hinten um den Anteil aus depth.
     Ohne Maus, oder wenn sie idle Sekunden ruht, pendelt das Bild von selbst (eine Schwingung in swing Sekunden) */
  const TILT = { pad: 8, x: 8, y: 3, depth: { sky: 0.25, far: 0.4, mid: 0.7, ground: 1 }, swing: 14, idle: 6 };
  const tilt = { x: 0, y: 0, t: 0, mx: -1, my: -1, moved: -99 };
  function updateTilt(t) {
    const m = Input.mouse, dt = clamp(t - tilt.t, 0, 0.1);
    tilt.t = t;
    if (m.x !== tilt.mx || m.y !== tilt.my) { if (tilt.mx >= 0) tilt.moved = t; tilt.mx = m.x; tilt.my = m.y; }
    const led = m.inside && t >= tilt.moved && t - tilt.moved < TILT.idle, w = t * Math.PI * 2 / TILT.swing;
    const k = 1 - Math.exp(-dt * (led ? 6 : 1.5));
    tilt.x += ((led ? m.x / (VIEW_W / 2) - 1 : Math.sin(w)) - tilt.x) * k;
    tilt.y += ((led ? m.y / (VIEW_H / 2) - 1 : 0.5 * Math.sin(w * 2)) - tilt.y) * k;
  }
  // Versatz einer Titel-Ebene in Weltpixeln
  const tiltOf = (id) => [Math.round(tilt.x * TILT.x * TILT.depth[id]), Math.round(tilt.y * TILT.y * TILT.depth[id])];

  /* ---------------- Bosse (Zeichnungen: js/bossart.js) ---------------- */
  // großer Lichtschein in der Farbe eines Bosses (Aura, Lichtstoß, Todeskampf), je Boss einmal gebacken
  const auraGlows = {};
  const auraGlow = (id) => auraGlows[id] || (auraGlows[id] = makeGlow(170, 170, [[0, BA.look(id).hot, 0.34], [0.35, BA.look(id).acc, 0.18], [0.7, BA.look(id).acc, 0.06], [1, BA.look(id).acc, 0]], 7));
  const BA = makeBossArt({ snap, box, pixEllipse, glow, outlineRing, flame, drawTrail, drawSpriteAt, drawSpriteDissolve, drawSpriteXf, figs, makeLayer, dither, bands, layers: () => L, auraGlow: (id) => auraGlow(id) });
  const BB = mkCanvas(PIX_W, PIX_H, true);            // Back-Puffer der Bosse (Bildschirmgröße)

  // in Pfaden gezeichnetes Bild backen: harte Kanten, 15-Bit-Farben, Kontur, ggf. ganz weiß (Treffer)
  function hardenRegion(c, x0, y0, w, h, white, outline = INK) {
    if (w <= 2 || h <= 2) return;
    const img = c.getImageData(x0, y0, w, h), d = img.data, n = w * h;
    const solid = new Uint8Array(n);
    for (let j = 0; j < n; j++) {
      const i = j * 4;
      if (d[i + 3] < 96) { d[i + 3] = 0; continue; }
      d[i + 3] = 255; solid[j] = 1;
      if (white) { d[i] = d[i + 1] = d[i + 2] = 255; continue; }
      d[i] = q5(d[i]); d[i + 1] = q5(d[i + 1]); d[i + 2] = q5(d[i + 2]);
    }
    const [or, og, ob] = hexRgb(outline);
    for (let py = 1; py < h - 1; py++) {
      for (let px = 1, j = py * w + 1; px < w - 1; px++, j++) {
        if (solid[j]) continue;
        if (solid[j - 1] || solid[j + 1] || solid[j - w] || solid[j + w]) {
          const i = j * 4;
          d[i] = or; d[i + 1] = og; d[i + 2] = ob; d[i + 3] = 255;
        }
      }
    }
    c.putImageData(img, x0, y0);
  }

  // Code-Zeichnung des Bosses backen und ins Bild setzen; (ox, oy) = Versatz in Bildpixeln, yMax = darunter wird nichts gezeichnet
  function bakeBoss(c, b, t, ox, oy, yMax) {
    // Bereich der Zeichnung in Bildpixeln
    const bb = b.D.bbox(b);
    const x0 = clamp(Math.floor(bb.x / 2) + ox - 4, 0, PIX_W), y0 = clamp(Math.floor(bb.y / 2) + oy - 4, 0, PIX_H);
    const x1 = clamp(Math.ceil((bb.x + bb.w) / 2) + ox + 4, 0, PIX_W), y1 = clamp(Math.ceil((bb.y + bb.h) / 2) + oy + 4, 0, Math.min(PIX_H, yMax));
    if (x1 - x0 <= 2 || y1 - y0 <= 2) return;
    const bc = BB.c;
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.globalAlpha = 1; bc.globalCompositeOperation = 'source-over';
    bc.clearRect(x0, y0, x1 - x0, y1 - y0);
    bc.save();
    bc.beginPath(); bc.rect(x0, y0, x1 - x0, y1 - y0); bc.clip();
    bc.setTransform(0.5, 0, 0, 0.5, ox, oy);
    BA.body(bc, b, t);
    bc.restore();
    hardenRegion(bc, x0, y0, x1 - x0, y1 - y0, b.flash > 0 && b.id !== 'swamp');
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    // im Todeskampf verblasst der Boss zum Schluss
    if (b.dead) c.globalAlpha = stepA(clamp(((b.D.dieT || BOSS.dieT) - b.dieT) / 1.0, 0, 1), 4);
    if (far) c.globalAlpha = stepA(Math.min(1, far.q * far.seen));
    const put = (cc) => (far ? cc.drawImage(BB.cv, x0, y0, x1 - x0, y1 - y0, toX((x0 - ox) * 2), toY((y0 - oy) * 2), Math.round((x1 - x0) * far.k), Math.round((y1 - y0) * far.k))
      : cc.drawImage(BB.cv, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0));
    put(c);
    toFigs(c, put);
    c.restore();
  }

  /* ---------------- Boss hinter dem Feld (D.deep, Ulgroth): Mode-7-Bodenebene und Leib in der Kulisse ----------------
     hor = Horizont (Einheiten), K = Tiefe der fernsten Bildzeile (Texel), near = Breite eines Texels in der vordersten
     Zeile (Bildpixel), size = Kantenlänge der Bodentextur (Einheiten), flow = Tempo des Sogs in Phase 2 (Texel/s) */
  const M7 = { hor: 322, K: 2400, near: 2, size: 512, flow: 26 };
  let m7 = null;
  function m7Prepare() {
    if (m7) return m7;
    const S7 = M7.size;
    const tex = makeLayer(S7, S7, (c, w, h) => {
      const r = mulberry32(911);
      // große helle und dunkle Flecken (kachelbar: ganze Perioden auf die Kantenlänge), damit die Tiefe lesbar wird
      const T2 = Math.PI * 2 / w;
      dither(c, 0, 0, w, h, (x, y) => 0.5 + 0.28 * Math.sin(x * T2 * 3 + Math.sin(y * T2 * 2) * 1.6) + 0.22 * Math.sin(y * T2 * 5 + Math.sin(x * T2) * 2),
        bands([[0, '#1c0a08'], [0.45, '#3a1810'], [0.75, '#5a2c1c'], [1, '#7a4428']], 6));
      // alles neunfach versetzt zeichnen, damit die Textur ohne Naht kachelt
      const wrap = (fn) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(dx, dy); };
      for (let i = 0; i < 9; i++) {            // Blutlachen
        const x = r() * w, y = r() * h, rx = 26 + r() * 46, ry = 14 + r() * 22;
        wrap((dx, dy) => { pixEllipse(c, x + dx, y + dy, rx, ry, '#4a0c0a'); pixEllipse(c, x + dx - 4, y + dy - 2, rx * 0.7, ry * 0.6, '#8a1814'); });
      }
      for (let i = 0; i < 14; i++) {           // zertrampelte Furchen
        const x = r() * w, y = r() * h, len = 60 + r() * 120;
        wrap((dx, dy) => { box(c, x + dx, y + dy, len, 6, '#120606'); box(c, x + dx + 6, y + dy + 6, len * 0.6, 4, '#8a5a3a'); });
      }
      for (let i = 0; i < 26; i++) {           // liegende Speere und Klingen
        const x = r() * w, y = r() * h, len = 30 + r() * 50, up = r() < 0.5;
        wrap((dx, dy) => {
          if (up) { box(c, x + dx, y + dy, 2, len, '#6a5a4a'); box(c, x + dx - 2, y + dy, 6, 6, '#a89a88'); }
          else { box(c, x + dx, y + dy, len, 2, '#6a5a4a'); box(c, x + dx + len, y + dy - 2, 6, 6, '#a89a88'); }
        });
      }
      for (let i = 0; i < 16; i++) {           // Schilde
        const x = r() * w, y = r() * h, rr = 8 + r() * 6;
        wrap((dx, dy) => { pixEllipse(c, x + dx, y + dy, rr, rr * 0.7, '#3a3434'); pixEllipse(c, x + dx - 2, y + dy - 2, rr * 0.5, rr * 0.35, '#6a6262'); });
      }
      for (let i = 0; i < 40; i++) {           // Knochen und Schädel
        const x = r() * w, y = r() * h;
        wrap((dx, dy) => { box(c, x + dx, y + dy, 8, 2, '#9a8e7e'); if (i % 4 === 0) box(c, x + dx + 2, y + dy - 4, 6, 6, '#b8ac98'); });
      }
    });
    // Dunst: zum Horizont hin verschwindet die Ebene im rostroten Nebel
    const ph = GROUND_Y - M7.hor;
    const haze = makeLayer(VIEW_W, ph, (c, w, h) => dither(c, 0, 0, w, h, (x, y) => 1 - y / h, bands([[0, '#1a0806', 0], [0.4, '#5a2418', 0.1], [0.75, '#a05a4a', 0.42], [1, '#c07a5a', 0.86]], 7)), null);
    return (m7 = { tex, haze, pat: W.c.createPattern(tex.c, 'repeat') });
  }
  // Ebene je Bildzeile: z = Tiefe, s = Texelbreite in Bildpixeln, v = Texturzeile (kein Auslesen, nur ein Muster je Zeile)
  function drawMode7(c, by, k, flow) {
    const A = m7Prepare();
    const yh = M7.hor / 2 + by, N = GROUND_Y / 2 + by - yh, half = A.tex.c.width / 2;
    c.save();
    c.imageSmoothingEnabled = false;
    c.globalAlpha = stepA(k);
    c.fillStyle = A.pat;
    for (let j = 1; j <= N + 4; j++) {         // ein paar Zeilen mehr: beim Wackeln bleibt keine Lücke zum Boden
      const z = N / j, s = M7.near / z, v = Math.floor(M7.K / j - flow), y = yh + j - 1;
      c.setTransform(s, 0, 0, 1, PIX_W / 2 - half * s, y - v);
      c.fillRect(half - PIX_W / 2 / s, v, PIX_W / s, 1);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(A.haze.c, 0, yh);
    c.restore();
  }
  // 0 = gewohnte Kulisse, 1 = Ebene: im Auftritt blendet sie ein, am Ende des Todeskampfs wieder aus
  function deepFade(b) {
    if (b.dead) return clamp(((b.D.dieT || BOSS.dieT) - b.dieT) / 0.8, 0, 1);
    return b.mode === 'intro' ? clamp(b.introK / 0.3, 0, 1) : 1;
  }
  // Leib hinter dem Horizont (gebacken wie jeder Boss), davor die Ebene, darüber sein Glühen
  function drawBossDeep(c, b, t, ox, oy, k) {
    BA.begin();
    if (k > 0) {
      bakeBoss(c, b, t, ox, oy, M7.hor / 2 + oy + 1);
      drawMode7(c, oy, k, b.flow ? b.flow * M7.flow : 0);
      c.setTransform(0.5, 0, 0, 0.5, ox, oy);
      BA.deepOver(c, b, t);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  // Herr, der noch aus der Kulisse nach vorn kommt (BOSS_DEFS: fromDepth): sein Platz in der Tiefe, sonst null
  function bossFar(b) {
    const d = b && b.D.fromDepth && b.mode === 'intro' ? depthAt(b.introK / BOSS.near, b.x, GROUND_Y, DEPTH.boss) : null;
    return d && Object.assign(d, { boss: true });
  }
  // back = false: ohne das Bühnenbild des Herrn (Wracks, Särge) – es steht schon vorn, wenn er noch aus der Tiefe kommt
  function drawBoss(c, g, t, back = true) {
    const b = g.boss;
    if (!b) return;
    if (!b.D.deep) BA.begin();
    wset(c);
    BA.aura(c, b, t, 'back');       // Schein hinter dem Boss, Bodenschatten
    wset(c);
    if (back) BA.back(c, b, t);
    // der Leib steht hinter dem Feld und ist schon gezeichnet (drawBossDeep)
    if (b.D.deep) { wset(c); BA.front(c, b, t); wset(c); BA.aura(c, b, t, 'front'); return; }
    // Sprite-Bosse direkt zeichnen – Bilddateien dürfen per file:// nicht ausgelesen (gebacken) werden
    figs(true);
    if (BA.sprite(c, b, t)) { figs(false); wset(c); BA.front(c, b, t); wset(c); BA.aura(c, b, t, 'front'); return; }
    // gemischt: Sprites unter der gebackenen Code-Zeichnung (z. B. Baals Rumpf), darüber weitere (Köpfe, Fäuste)
    BA.under(c, b, t);
    wset(c);
    bakeBoss(c, b, t, worldOX, worldOY, PIX_H);
    wset(c);
    BA.over(c, b, t);
    figs(false);
    wset(c);
    BA.front(c, b, t);
    wset(c);
    BA.aura(c, b, t, 'front');
  }

  // Arena-Licht im Bosskampf: Ränder in der Farbe des Bosses abgedunkelt (je Boss einmal gebacken)
  const bossLights = {};
  function bossLightLayer(id) {
    if (bossLights[id]) return bossLights[id];
    const lk = BA.look(id);
    return (bossLights[id] = makeLayer(VIEW_W, VIEW_H, (c, w, h) => dither(c, 0, 0, w, h, (x, y) => (Math.hypot(x - w / 2, (y - h * 0.5) * 1.25) - 170) / 430,
      bands([[0, lk.acc, 0], [0.45, lk.acc, 0.12], [0.75, lk.dark, 0.34], [1, '#000000', 0.55]], 6)), null));
  }
  function drawBossLight(c, g, t) {
    const b = g.boss;
    if (!b || g.stage !== 'boss') return;
    const k = BA.lightK(b);
    if (k <= 0.02) return;
    const p2 = b.phase > 0;
    const flick = p2 ? 0.88 + 0.08 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.1) : 0.72 + 0.04 * Math.sin(t * 1.1);
    c.save();
    c.globalAlpha = stepA(k * flick, 8);
    c.drawImage(bossLightLayer(b.id).c, 0, 0);
    // Phasenwechsel: kurzes Aufglühen in der Farbe des Bosses
    if (b.mode === 'phase') {
      const f = clamp(1 - (BOSS.phaseT - b.t) / 0.6, 0, 1);
      if (f > 0) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = stepA(0.18 * f, 8);
        c.fillStyle = BA.look(b.id).acc;
        c.fillRect(0, 0, PIX_W, PIX_H);
      }
    }
    c.restore();
  }
  // Kino-Balken beim Auftritt und im Todeskampf des Bosses (Bildpixel)
  function drawLetterbox(c, g) {
    const b = g.boss;
    if (!b || g.stage !== 'boss') return;
    const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    let k = 0;
    if (b.dead) { const D = b.D.dieT || BOSS.dieT; k = ease(b.dieT / 0.5) * ease((D - b.dieT) / 0.6); }
    else if (b.anim < BOSS.intro + 0.6) k = b.anim < BOSS.intro ? ease(b.anim / 0.4) : ease(1 - (b.anim - BOSS.intro) / 0.6);
    const hh = Math.round(18 * k);
    if (hh <= 0) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = '#040206';
    c.fillRect(0, 0, PIX_W, hh);
    c.fillRect(0, PIX_H - hh, PIX_W, hh);
    c.fillStyle = BA.look(b.id).dark;
    c.fillRect(0, hh - 1, PIX_W, 1);
    c.fillRect(0, PIX_H - hh, PIX_W, 1);
    c.restore();
  }

  // Bildnis eines Bosses für den Abspann (einmal gebacken, in Bildpixeln)
  const portraits = {};
  function bossPortrait(id) {
    if (portraits[id]) return portraits[id];
    const sp = BA.portrait(id);                       // aus Sprite-Bögen, ohne Auslesen
    if (sp) return (portraits[id] = sp);
    const fake = new Boss(id, { ng: 0 });
    fake.mode = 'fight'; fake.t = 0; fake.anim = 1;
    if (id === 'forest') { fake.y = QUEEN.hangY + 60; fake.thread = false; }
    if (id === 'swamp') {
      for (const h of hydraAll(fake)) { h.alive = true; h.s = 'idle'; h.x = h.bx + (h.main ? 0 : (h.bx - 960) * 0.2); h.y = HYDRA.idleY - (h.main ? 40 : 0); }
    }
    if (id === 'cave') { fake.x = 960; fake.facing = -1; }
    const bb = fake.D.bbox(fake);
    const box0 = id === 'hell' ? { x: 760, y: GROUND_Y - 470, w: 400, h: 480 } : id === 'swamp' ? { x: 600, y: GROUND_Y - 360, w: 720, h: 380 }
      : id === 'graveyard' ? { x: fake.x - 150, y: GROUND_Y - 270, w: 300, h: 280 }
      : id === 'field' ? { x: fake.x - 140, y: GROUND_Y - ULG.top - 6, w: 280, h: 250 } : bb;   // Ulgroth: nur der Scheitel mit dem Mäulerkranz
    const s = 150 / Math.max(box0.w, box0.h);           // Zielgröße ca. 150 Einheiten
    const w = Math.ceil(box0.w * s / 2) + 4, h = Math.ceil(box0.h * s / 2) + 4;
    const P = mkCanvas(w, h, true);
    P.c.setTransform(0.5 * s, 0, 0, 0.5 * s, 2 - box0.x * s / 2, 2 - box0.y * s / 2);
    BA.body(P.c, fake, 1);
    P.c.setTransform(1, 0, 0, 1, 0, 0);
    hardenRegion(P.c, 0, 0, w, h, false);
    return (portraits[id] = P.cv);
  }

  // Silhouette eines Bossbildnisses in w × h: schwarz, 1 px Rand in der Reichsfarbe, und wo das Bildnis in seiner
  // oberen Hälfte am hellsten glüht (Augen, Seelenlicht), glimmen ein paar Pixel in der Reichsfarbe
  function inkSilhouette(id, P, w, h) {
    const col = BIOME[id].light.spark.colors[0];
    const ink = mkCanvas(w, h, true);
    ink.c.drawImage(P, 0, 0, w, h);
    // im vollen Bildnis suchen (beim Verkleinern fielen die wenigen Augenpixel sonst heraus), dann übertragen;
    // bevorzugt in der oberen Hälfte – glüht dort nichts (Ignareth, Dünenschlund), dann das hellste Glühen im ganzen Bild
    const W0 = P.width, H0 = P.height, top = Math.max(1, Math.ceil(H0 * 0.55));
    const full = mkCanvas(W0, H0, true);
    full.c.drawImage(P, 0, 0);
    // per file:// ist ein Bildnis aus Sprite-Bögen nicht auslesbar (SecurityError): dann ohne Glimmen
    let d = null;
    try { d = full.c.getImageData(0, 0, W0, H0).data; } catch (e) { d = null; }
    const seen = new Set(), eyes = [];
    for (let j = 0; d && j < W0 * H0; j++) {
      const i = j * 4;
      if (d[i + 3] < 200) continue;
      const hi = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]);
      if (hi < 150 || (hi - lo < 60 && lo < 200)) continue;
      const y0 = (j / W0) | 0, x = Math.min(w - 1, Math.floor((j % W0) * w / W0)), y = Math.min(h - 1, Math.floor(y0 * h / H0));
      eyes.push([hi + (hi - lo) + (y0 < top ? 1000 : 0), x, y]);
    }
    eyes.sort((a, b) => b[0] - a[0]);
    const spots = eyes.filter(([, x, y]) => { const key = x + ',' + y; if (seen.has(key)) return false; seen.add(key); return true; });
    ink.c.globalCompositeOperation = 'source-in';
    ink.c.fillStyle = '#08040c';
    ink.c.fillRect(0, 0, w, h);
    ink.c.globalCompositeOperation = 'source-over';
    ink.c.fillStyle = col;
    for (const [, x, y] of spots.slice(0, clamp(Math.round(w * h * 0.004), 2, 8))) ink.c.fillRect(x, y, 1, 1);
    const S = mkCanvas(w + 2, h + 2, true);
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) S.c.drawImage(P, dx, dy, w, h);
    S.c.globalCompositeOperation = 'source-in';
    S.c.fillStyle = col;
    S.c.fillRect(0, 0, w + 2, h + 2);
    S.c.globalCompositeOperation = 'source-over';
    S.c.drawImage(ink.cv, 1, 1);
    return S.cv;
  }

  // Portal-Plakette: Bildnis des Bosses als schwarze Silhouette mit glühenden Augen (~44 px hoch)
  const silhouettes = {};
  function bossSilhouette(id) {
    if (silhouettes[id]) return silhouettes[id];
    const P = bossPortrait(id);
    const k = Math.min(44 / P.height, 72 / P.width);
    return (silhouettes[id] = inkSilhouette(id, P, Math.max(1, Math.round(P.width * k)), Math.max(1, Math.round(P.height * k))));
  }

  // Plakette über einem Tor: Reichsname (höchstens zwei Zeilen, festes Raster), darunter die Boss-Silhouette;
  // darüber je Heimsuchung (js/hauntings.js) Siegel, Name und Schädel, am Tor (near) ihre Regel und der Lohn
  const PLAQUE = { w: 168, sil: GROUND_Y - 184, silH: 46, line: 14, haunt: 16 };
  const plaqueWarned = {};
  function drawPlaque(c, g, t, o, near = false) {
    const shake = gateLieFlick(g, o) ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;   // Trugportal: die Plakette zittert
    const x = o.x + shake, B = BIOME[o.biome];
    let lines = wrapLines(c, tr('biome.' + o.biome), PLAQUE.w, 1);
    if (lines.length > 2) {
      const key = Lang.current + ':' + o.biome;
      if (!plaqueWarned[key]) { plaqueWarned[key] = true; console.warn('[portal] biome.' + o.biome + ' braucht ' + lines.length + ' Zeilen – höchstens 2 passen auf die Plakette'); }
      lines = lines.slice(0, 2);
    }
    const S = bossSilhouette(o.biome);
    c.drawImage(S, snap(x - S.width / 2), PLAQUE.sil - S.height);
    const base = PLAQUE.sil - PLAQUE.silH - 8;              // unterste Namenszeile, immer gleich hoch
    lines.forEach((l, k) => text(c, l, x, base - (lines.length - 1 - k) * PLAQUE.line, { scale: 1, color: B.light.spark.colors[0], glow: '#2a0a2a' }));
    let top = base - (lines.length - 1) * PLAQUE.line - 20;   // Höhe für die Aufforderung darüber
    const hs = o.haunt || [];
    if (!hs.length) return top;
    // Heimsuchungen: eine Zeile je Heimsuchung (unterste zuerst), Siegel – Name – Schädel, gemeinsam zentriert
    hs.slice().reverse().forEach((id, k) => {
      const y = top + 6 - k * PLAQUE.haunt, name = tr('haunt.' + id + '.name'), H = HAUNTS[id];
      const w = 14 + measure(c, name, 1) + 6 + skullsW(H.danger);
      let lx = snap(x - w / 2);
      hauntSigil(c, id, lx + 1, y - 9, 2);
      lx += 14;
      text(c, name, lx, y, { scale: 1, align: 'left', color: H.col, glow: '#2a0a2a' });
      drawSkulls(c, H.danger, lx + measure(c, name, 1) + 6, y - 9);
    });
    top -= hs.length * PLAQUE.haunt;
    if (!near) return top;
    // am Tor: Regel(n) und Lohn, umbrochen auf die Breite der Plakette (Platz für höchstens drei Zeilen je Regel)
    const rows = [[tr('haunt.pay', { n: fmtInt(Math.round((hauntPayOf(hs) - 1) * 100)) }), '#ffd34a']];
    for (const id of hs.slice().reverse()) for (const l of wrapLines(c, hauntDesc(id), PLAQUE.w, 1).slice(0, 3).reverse()) rows.push([l, '#e8d8c0']);
    rows.forEach(([l, col], k) => text(c, l, x, top + 2 - k * 12, { scale: 1, color: col, glow: '#1a0a14' }));
    return top - rows.length * 12 - 4;
  }

  // nie bekämpfter Boss (Statistik): dieselbe Silhouette wie auf der Portal-Plakette, grob verpixelt
  const veiled = {};
  function bossPortraitVeiled(id) {
    if (veiled[id]) return veiled[id];
    const P = bossPortrait(id), w = P.width, h = P.height, f = 3;
    const S = inkSilhouette(id, P, Math.max(1, Math.ceil(w / f)), Math.max(1, Math.ceil(h / f)));
    const V = mkCanvas(S.width * f, S.height * f);
    V.c.drawImage(S, 0, 0, V.cv.width, V.cv.height);   // grobe Blöcke (Glättung aus)
    return (veiled[id] = V.cv);
  }

  function setScale(s) {
    k = Math.max(2, Math.round(s));
    if (!L) bake();
    // Röhren-Filter: dunkle Zeile je Weltpixel-Zeile + Randabdunklung
    const pat = document.createElement('canvas');
    pat.width = 1; pat.height = k;
    const pc = pat.getContext('2d');
    const dark = Math.max(1, Math.floor(k / 3));
    pc.fillStyle = `rgba(0,0,0,${k <= 2 ? 0.22 : 0.32})`;
    pc.fillRect(0, k - dark, 1, dark);
    crt = { pat, k };
  }

  /* ---------------- Sprite-Pass (Fackeln) ---------------- */
  let worldOX = 0, worldOY = 0;     // Weltpixel-Versatz (Kamera + Wackeln)
  const wset = (c) => (far ? c.setTransform(0.5 * far.k, 0, 0, 0.5 * far.k, toX(0), toY(0)) : c.setTransform(0.5, 0, 0, 0.5, worldOX, worldOY));

  /* Auftritt aus der Tiefe: Solange far steht, zeichnen wset, die drei Sprite-Funktionen und bakeBoss alles um den Punkt
     (x, y) verkleinert und um lift angehoben – in den festen Stufen aus DEPTH.k. Nur das Bild; die Figur steht schon vorn.
     lift: Höhe über der Fußlinie in der hintersten Stufe, seen: so viel schneller als spawnAlpha wird die Figur deckend,
     hold: gilt auch noch in der vordersten Stufe, sonst würde sie dort wieder durchscheinend */
  const DEPTH = { k: [0.5, 0.625, 0.75, 0.875, 1], foe: { lift: 22, seen: 1.8, hold: true }, boss: { lift: 40, seen: 5 } };
  let far = null;
  const toX = (x) => Math.round((far ? far.x + (x - far.x) * far.k : x) / 2) + worldOX;
  const toY = (y) => Math.round((far ? far.y + (y - far.y) * far.k - far.lift : y) / 2) + worldOY;
  // q = 0 (hinten) … 1 (vorn, dann null)
  function depthAt(q, x, y, D, lift = D.lift) {
    const k = DEPTH.k[Math.min(DEPTH.k.length - 1, Math.floor(q * DEPTH.k.length))];
    return k < 1 || (D.hold && q < 1) ? { k, x, y, lift: lift * Math.max(0, 1 - q * DEPTH.k.length / (DEPTH.k.length - 1)), seen: D.seen, q } : null;
  }
  // draw in der Tiefe d (depthAt) zeichnen, danach gilt wieder die Spielebene
  function inDepth(c, d, draw) {
    far = d;
    wset(c);
    draw();
    far = null;
    wset(c);
  }

  /* Figurenebene F (nur mit WebGL-Schicht): Was zwischen figs(true) und figs(false) auf die Welt gezeichnet wird, kommt an
     derselben Stelle auch auf F – in den drei Sprite-Funktionen, bakeBoss und spriteDraw. Nicht hinein gehören Nachbilder,
     Trugbilder und alles, was das Spiel versteckt: Schatten und Spiegelung würden es verraten. */
  let figUse = false, figOn = false;
  // Objektebene P: hohe Arena-Objekte und der Schattenbarbar (dark). Andere Figuren stanzen sich dort aus, wo sie davorstehen
  let propUse = false, figDark = false;
  function figs(on, dark = false) {
    figOn = on && figUse;
    figDark = dark;
    if (figOn && dark) openProps();
  }
  function openProps() {
    if (!propUse) { propUse = true; clearLayer(P); }
  }
  // draw auf F wiederholen: Bildpixel, Deckkraft wie auf c
  function toFigs(c, draw) {
    if (!figOn || c !== W.c) return;
    for (const B of propUse ? [F, P] : [F]) {
      B.c.save();
      B.c.globalAlpha = c.globalAlpha;
      if (B === P && !figDark) B.c.globalCompositeOperation = 'destination-out';
      draw(B.c);
      B.c.restore();
    }
  }

  /**
   * Vektorgezeichnetes Objekt (Fackel) in den Sprite-Puffer zeichnen (Ursprung = Fuß),
   * dann harte Kanten, 15-Bit-Farben und Kontur.
   */
  function spriteDraw(x, y, draw, o = {}) {
    spriteBake(draw, o);
    const w = W.c;
    w.setTransform(1, 0, 0, 1, 0, 0);
    const put = (cc) => cc.drawImage(S.cv, Math.round(x / 2) + worldOX - SPR_OX, Math.round(y / 2) + worldOY - SPR_OY);
    put(w);
    toFigs(w, put);
    wset(w);
  }

  // zeichnet in den Sprite-Puffer S (Fuß bei SPR_OX/SPR_OY) – auch für Porträts im Menü
  function spriteBake(draw, o = {}) {
    const c = S.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, SPR_W, SPR_H);
    c.setTransform(0.5, 0, 0, 0.5, SPR_OX, SPR_OY);
    draw(c);

    const img = c.getImageData(0, 0, SPR_W, SPR_H), d = img.data;
    const solid = new Uint8Array(SPR_W * SPR_H);
    for (let j = 0; j < SPR_W * SPR_H; j++) {
      const i = j * 4;
      if (d[i + 3] < 96) { d[i + 3] = 0; continue; }
      d[i + 3] = 255; solid[j] = 1;
      d[i] = q5(d[i]); d[i + 1] = q5(d[i + 1]); d[i + 2] = q5(d[i + 2]);
    }
    const [or, og, ob] = hexRgb(o.outline || INK);
    for (let py = 1, j; py < SPR_H - 1; py++) {
      for (let px = 1; px < SPR_W - 1; px++) {
        j = py * SPR_W + px;
        if (solid[j]) continue;
        if (solid[j - 1] || solid[j + 1] || solid[j - SPR_W] || solid[j + SPR_W]) {
          const i = j * 4;
          d[i] = or; d[i + 1] = og; d[i + 2] = ob; d[i + 3] = 255;
        }
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.putImageData(img, 0, 0);
  }

  // gebackenes Bild an ganzer Weltpixel-Position (Bodenpunkt x/y in Einheiten)
  function drawSpriteAt(c, s, x, y) {
    if (!s) return;
    if (far) { drawSpriteDissolve(c, s, x, y, 1); return; }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const put = (cc) => cc.drawImage(s.cv, toX(x) - s.ax, toY(y) - s.ay);
    put(c);
    toFigs(c, put);
    c.restore();
  }

  // Sprite gedreht und skaliert um den Bildpunkt (cx, cy) des Sprites – grobe Pixel wie beim Mode-7-Zoom des SNES
  // (rot und scale gibt der Aufrufer in festen Stufen vor)
  function drawSpriteXf(c, s, x, y, rot, scale = 1, cx = s && s.ax, cy = s && s.ay) {
    if (!s) return;
    c.save();
    c.imageSmoothingEnabled = false;
    const put = (cc) => {
      cc.setTransform(1, 0, 0, 1, toX(x), toY(y));
      cc.rotate(rot); cc.scale(scale * (far ? far.k : 1), scale * (far ? far.k : 1));
      cc.drawImage(s.cv, -cx, -cy);
    };
    put(c);
    toFigs(c, put);
    c.restore();
  }

  /*
   * Erscheinen aus dem Portal: Sprite mit Bayer-Maske auflösen.
   * Nur Compositing (destination-in), kein Auslesen von Pixeln – die Sprites
   * sind Bilddateien und dürfen per file:// nicht gelesen werden.
   * Eigener Puffer D, damit S (Fackeln, wird gelesen) nie „verunreinigt“ wird.
   */
  const D = mkCanvas(128, 128);
  const MASKS = Array.from({ length: 17 }, (_, lvl) => {
    const m = document.createElement('canvas');
    m.width = 4; m.height = 4;
    const mc = m.getContext('2d');
    mc.fillStyle = '#fff';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (BAYER[y * 4 + x] < lvl / 16) mc.fillRect(x, y, 1, 1);
    return D.c.createPattern(m, 'repeat');
  });
  // scale: Maßstab um den Bodenpunkt (Champion-Hauptmann 1,2; grobe Pixel wie drawSpriteXf).
  // In der Tiefe wird erst verkleinert, dann maskiert – sonst fiele das Raster beim Verkleinern zusammen
  function drawSpriteDissolve(c, s, x, y, alpha, scale = 1) {
    if (!s || alpha <= 0) return;
    let ax = s.ax * scale, ay = s.ay * scale, w = s.cv.width, h = s.cv.height;
    const dc = D.c;
    if (far) {
      const z = scale * far.k;
      ax = Math.round(s.ax * z); ay = Math.round(s.ay * z); w = Math.round(w * z); h = Math.round(h * z);
      alpha = Math.min(1, alpha * far.seen * (far.boss ? far.q : 1));
      scale = 1;
    }
    // Boss-Zellen sind größer als 128×128: Puffer bei Bedarf wachsen lassen (Muster wiederholen sich)
    if (D.cv.width < w || D.cv.height < h) {
      D.cv.width = Math.max(D.cv.width, w);
      D.cv.height = Math.max(D.cv.height, h);
      dc.imageSmoothingEnabled = false;
    }
    dc.setTransform(1, 0, 0, 1, 0, 0);
    dc.globalCompositeOperation = 'source-over';
    dc.clearRect(0, 0, w, h);
    dc.drawImage(s.cv, 0, 0, w, h);
    dc.globalCompositeOperation = 'destination-in';
    dc.fillStyle = MASKS[Math.round(clamp(alpha, 0, 1) * 16)];
    dc.fillRect(0, 0, w, h);
    dc.globalCompositeOperation = 'source-over';
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    const put = (cc) => cc.drawImage(D.cv, 0, 0, w, h, toX(x) - ax, toY(y) - ay, w * scale, h * scale);
    put(c);
    toFigs(c, put);
    c.restore();
  }

  let bare = false;               // nur die Gestalt zeichnen: ohne Schein und Warnkreise (Objektebene P)
  function glow(c, L1, x, y, w, h, alpha = 1) {
    if (bare) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= stepA(alpha);
    c.drawImage(L1.c, snap(x - w / 2), snap(y - h / 2), w, h);
    c.restore();
  }

  /* ---------------- Welt-Elemente ---------------- */
  function drawFog(c, t, camX, par, y, alpha, n, fog) {
    c.save();
    c.globalAlpha = alpha;
    const span = VIEW_W + 700;
    for (let i = 0; i < n; i++) {
      const sp = 6 + i * 2.5;
      const x = (((i * 263 + t * sp - camX * par) % span) + span) % span - 350;
      const yy = y + (i % 3) * 14 + Math.sin(t * 0.3 + i) * 6;
      c.drawImage(fog.c, snap(x), snap(yy - 45), 540, 90);
    }
    c.restore();
  }

  // Wellen-Ereignis Blutmond: der Mond (bzw. die Sonne) der Kulisse färbt sich rot – Lage aus js/backdrops.js (moon);
  // die Ruinen haben schon einen roten Mond, Stollen, Hort und Hölle haben keinen
  function drawBloodMoon(c, t, biome) {
    const m = BD[biome].moon;
    if (!m || BD[biome].moonRed) return;
    const [x, y, r] = m;
    c.save();
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    c.globalCompositeOperation = 'multiply';
    pixEllipse(c, x, y, r + 2, r + 2, '#ff3a2a');
    c.globalCompositeOperation = 'source-over';
    glow(c, L.moonGlow, x, y, r * 6, r * 6, 0.85 + 0.15 * Math.sin(t * 1.3));
    c.restore();
  }

  // Wellen-Ereignis Nebel: Dunkelheit mit Sichtkreis um den Barbaren, darüber dichte Schwaden
  function drawEventFog(c, g, t, camX, lb) {
    needDark();
    const p = g.player;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(darkLayer.c, Math.round(p.x / 2) + worldOX - VIEW_W / 2, Math.round((p.y - 50) / 2) + worldOY - VIEW_H / 2);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t * 0.8, camX, 0.9, GROUND_Y - 150, 0.35, 6, lb.fog);
    drawFog(c, t * 1.1, camX, 1.0, GROUND_Y - 60, 0.45, 7, lb.fog);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Albdruck (Baals Traum): dieselbe Dunkelheit wie im Nebel, deren Sichtkreis sich zusammenzieht (k 0 → 1)
  function drawTerror(c, g, k) {
    needDark();
    const p = g.player, s = terrorScale(k), cv = darkLayer.c;
    const w = cv.width * s, h = cv.height * s;
    const cx = Math.round(p.x / 2) + worldOX, cy = Math.round((p.y - 50) / 2) + worldOY;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(cv, Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
  }
  const terrorScale = (k) => lerp(6, 1, easeOut(clamp(k, 0, 1)));

  // Sandsturm bzw. Schneesturm: getönte Dunkelheit mit weitem Sichtkreis, waagrechte Schlieren im Wind, im Sand Pfeile
  function drawStorm(c, g, t, camX) {
    const S = g.storm, kind = S.kind === 'snow' ? 'snow' : 'sand';
    needStorm(kind);
    const p = g.player, dir = S.dir || 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(stormLayers[kind].c, Math.round(p.x / 2) + worldOX - VIEW_W / 2, Math.round((p.y - 50) / 2) + worldOY - VIEW_H / 2);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const col = kind === 'snow' ? ['#ffffff', '#dce8f4'] : ['#e0c090', '#a88050'];
    for (let i = 0; i < 36; i++) {      // Schlieren: fest verteilt, ziehen mit dem Wind
      const span = VIEW_W + 200, sp = 260 + (i % 5) * 60;
      const x = camX + ((((i * 157) + t * sp * dir) % span) + span) % span - 100;
      const y = GROUND_Y - 20 - ((i * 53) % 300);
      box(c, snap(x), snap(y), 18 + (i % 4) * 8, 2, col[i % 2]);
    }
    if (kind === 'sand') {             // Pfeile im Sand zeigen die Windrichtung
      for (let i = 0; i < 8; i++) {
        const x = camX + ((((i * 130) + t * 60 * dir) % 1040) + 1040) % 1040 - 40;
        for (let k = 0; k < 3; k++) box(c, snap(x + dir * k * 4), GROUND_Y - 6 - k * 2 + (k === 2 ? 4 : 0), 4, 2, '#c8a070');
        for (let k = 0; k < 3; k++) box(c, snap(x + dir * k * 4), GROUND_Y - 2 + k * 2 - (k === 2 ? 4 : 0), 4, 2, '#c8a070');
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  // Zeitriss: violetter Schleier über allem, oben ein gezackter Riss mit Sternenlicht (Weltkoordinaten)
  function drawRift(c, g, t, camX) {
    const left = (g.timeRift - g.time), a = clamp(Math.min(left / 0.5, (TIMERIFT.life - left) / 0.4), 0, 1);
    wset(c);
    c.save();
    c.globalAlpha = stepA(a) * 0.14;
    c.fillStyle = '#6a3ad8';
    c.fillRect(camX, 0, VIEW_W, VIEW_H);
    c.globalAlpha = stepA(a);
    const cx = camX + VIEW_W / 2;
    glow(c, L.arcaneGlow, cx, 70, 520, 120, 0.9);
    let x = cx - 220, y = 60;
    for (let i = 0; i < 22; i++) {
      const nx = x + 20, ny = 60 + Math.sin(i * 2.3) * 14 + ((i * 7) % 3) * 4;
      c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(snap(x), snap(y)); c.lineTo(snap(nx), snap(ny)); c.stroke();
      c.strokeStyle = i % 2 ? '#e0c8ff' : '#ffffff'; c.lineWidth = 3; c.stroke();
      x = nx; y = ny;
    }
    for (let i = 0; i < 10; i++) box(c, snap(cx - 200 + ((i * 47 + t * 20) % 400)), snap(52 + ((i * 13) % 30)), 2, 2, '#ffffff');
    c.restore();
  }
  // Blendung: der Sichtkreis zieht sich rasch zusammen und öffnet sich am Ende wieder (ohne Flackern)
  function drawGlare(c, g) {
    needGlare();
    const p = g.player, k = clamp(p.blindT / 0.3, 0, 1);   // schließt sofort, öffnet sich in den letzten 0,3 s
    const s = terrorScale(k), cv = glareLayer.c;
    const w = cv.width * s, h = cv.height * s;
    const cx = Math.round(p.x / 2) + worldOX, cy = Math.round((p.y - 50) / 2) + worldOY;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(cv, Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
  }

  // Atmosphäre der Schwierigkeitsstufe (NG+1 Hart: Ascheregen, NG+2 Albtraum: Höllenglut);
  // rein deterministisch über i und t, ohne Zustand
  // flash = Wetterleuchten am Himmel, bloodFog = roter Bodennebel, beat = Vignette pocht im Herzschlag
  // amb = Grundlicht der WebGL-Schicht, malgenommen mit dem des Reichs (kalt in der Aschenacht, im Traum mit beat pochend)
  const TIER_FX = {
    1: { ash: 72, ashFall: 0.05, ashCol: ['#8a8290', '#bab2bc'], embers: 0, veil: '#d2ccdc', flash: 1, bloodFog: 0, beat: 0,
         bleach: 0.55, haze: '#2a2830', hazeA: 0.35, amb: [0.94, 1, 1.12] },
    2: { ash: 44, ashFall: 0.07, ashCol: ['#4a2630', '#7a3a46'], embers: 30, veil: '#d0a4b4', flash: 0, bloodFog: 1, beat: 1,
         bleach: 0.5, tint: '#dca8b0', farFog: 1, amb: [1.06, 0.95, 0.98] },
    // Aschentraum (Endloser Abstieg ab Kreis VIII): schwarze Asche und Wetterleuchten über dem Blutnebel
    3: { ash: 60, ashFall: 0.06, ashCol: ['#141016', '#3a2a30'], embers: 18, veil: '#c8a0ac', flash: 1, bloodFog: 1, beat: 1,
         bleach: 0.6, haze: '#1e1618', hazeA: 0.3, tint: '#d4a0a8', farFog: 1, amb: [0.98, 0.96, 1.08] },
  };
  /* Kulisse je Stufe (nur Himmel und Hintergrund, vor der Spielebene): bleach = Anteil der Entsättigung,
     haze = Dunst (aufgehellt, Aschenacht), tint = Blutstich (multipliziert, Baals Traum), farFog = roter Nebel in der Ferne */
  function drawTierBackdrop(c, g, t, camX) {
    const fx = TIER_FX[lookTier().look];
    if (!fx || !fx.bleach) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'saturation';
    c.globalAlpha = stepA(fx.bleach);
    c.fillStyle = '#808080'; c.fillRect(0, 0, PIX_W, PIX_H);
    if (fx.haze) {
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = stepA(fx.hazeA);
      c.fillStyle = fx.haze; c.fillRect(0, 0, PIX_W, PIX_H);
    }
    if (fx.tint) {
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = 1;
      c.fillStyle = fx.tint; c.fillRect(0, 0, PIX_W, PIX_H);
    }
    c.restore();
    if (fx.farFog) {
      needBloodFog();
      c.save();
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      drawFog(c, t * 0.6, camX, 0.5, GROUND_Y - 110, 0.16, 5, bloodFogLayer);
      c.restore();
    }
  }

  // Hart: Wetterleuchten – Doppelblitz hinter Bergen und Ruinen (zwischen Himmel und lb.far gezeichnet)
  function drawTierSky(c, g, t) {
    const fx = TIER_FX[lookTier().look];
    if (!(fx && fx.flash) && !hauntOn('stormsky')) return;   // Gewitterhimmel (Heimsuchung): Wetterleuchten auf jeder Stufe
    const s = tierFlash(t);
    const k = s < 0.1 ? 1 : s < 0.2 ? 0.25 : s < 0.32 ? 0.75 : s < 1 ? 0.75 * (1 - (s - 0.32) / 0.68) : 0;
    if (k <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#5a4a78';
    c.globalAlpha = stepA(k * 0.6);
    c.fillRect(0, 0, PIX_W, Math.round(PIX_H * 0.38));
    c.globalAlpha = stepA(k * 0.3);
    c.fillRect(0, Math.round(PIX_H * 0.38), PIX_W, Math.round(PIX_H * 0.2));
    c.restore();
  }

  // Albtraum: Herzschlag – Doppelschlag, dann Abklingen (0 … 1)
  function heartPulse(t) {
    const b = tierBeat(t);
    return b < 0.12 ? 1 : b < 0.28 ? 0.5 : b < 0.4 ? 0.85 : Math.max(0, 0.85 * (1 - (b - 0.4) / 1.6));
  }

  // liefert die Ebene, auf der es weitergeht (tint)
  function drawTierAtmosphere(c, g, t, camX) {
    const fx = TIER_FX[lookTier().look];
    if (!fx) return c;
    const span = VIEW_W + 40, par = camX * 0.4;
    c.save();
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    // Albtraum: Blutnebel kriecht über den Boden
    if (fx.bloodFog) {
      needBloodFog();
      drawFog(c, t * 0.9, camX, 1.05, GROUND_Y - 14, 0.22, 5, bloodFogLayer);
    }
    // Asche rieselt schräg im Wind herab
    for (let i = 0; i < fx.ash; i++) {
      const p = (t * (fx.ashFall + (i % 5) * 0.008) + i * 0.173) % 1;
      const x = ((((i * 151.3) - p * 120 - par + Math.sin(t * 0.7 + i) * 14) % span) + span) % span - 20;
      c.globalAlpha = stepA(0.9 - p * 0.35);
      box(c, x, -10 + p * (VIEW_H + 20), i % 3 === 0 ? 2 : 4, i % 4 === 0 ? 4 : 2, fx.ashCol[i % 3 ? 0 : 1]);
    }
    // Glutfunken steigen flackernd vom Boden auf
    for (let i = 0; i < fx.embers; i++) {
      const p = (t * (0.09 + (i % 4) * 0.02) + i * 0.287) % 1;
      const x = ((((i * 197.7) + Math.sin(t * 1.3 + i * 2.1) * 22 - par) % span) + span) % span - 20;
      const flick = (Math.floor(t * 9 + i * 3) % 4) ? 1 : 0.5;
      c.globalAlpha = stepA((1 - p) * 0.9 * flick);
      const big = i % 3 === 0;
      box(c, x, GROUND_Y + 20 - p * (GROUND_Y + 40), big ? 4 : 2, big ? 4 : 2, i % 3 ? '#ff8a32' : '#ffd34a');
    }
    c.restore();
    // Schleier über dem ganzen Bild
    c = tint(c, fx.veil);
    // Albtraum: die Dunkelheit pocht im Herzschlag
    if (fx.beat) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = stepA(0.32 + 0.32 * heartPulse(t), 8);
      c.drawImage(L.vignette.c, 0, 0);
      c.restore();
    }
    return c;
  }

  function flame(c, x, y, rx, h, sway, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - rx, y);
    c.bezierCurveTo(x - rx, y - h * 0.45, x - rx * 0.3 + sway, y - h * 0.7, x + sway * 1.6, y - h);
    c.bezierCurveTo(x + rx * 0.3 + sway, y - h * 0.7, x + rx, y - h * 0.45, x + rx, y);
    c.quadraticCurveTo(x, y + rx * 0.7, x - rx, y);
    c.fill();
  }

  // Lichtquellen des Abschnitts (Fackel, Laterne, Pfahl, Feuerbecken) im Sprite-Pass;
  // frei schwebende (Irrlichter) zeichnet die Kulisse direkt
  function drawTorches(c, t, camX, biome) {
    const d = BD[biome];
    TORCH_X.forEach((x, i) => {
      if (x < camX - 80 || x > camX + VIEW_W + 80) return;
      if (d.lightPic) drawSpriteAt(c, d.lightPic(i), x, GROUND_Y);
      if (d.light) spriteDraw(x, GROUND_Y, (sc) => d.light(sc, i, t), { outline: '#0a0608' });
      if (d.lightDirect) d.lightDirect(c, x, i, t);
    });
  }

  /* Licht der WebGL-Schicht (js/gl.js): alle Quellen des Bilds in die Lichterliste, dazu Grundlicht und Mond.
     Umgebung fast wie gemalt, dafür starke Fackeln: gain vervielfacht die Kulisse, shine legt einen schwachen Schein darüber */
  const LIGHT = { amb: 0.9, gain: 3, shine: 0.12, reach: 1.25, beat: 0.14 };
  const BURNING = { fire: 90, wyrmfire: 80, orb: 110, skull: 80 };      // brennende Geschosse: Reichweite ihres Lichts
  function collectLights(g, t, biome) {
    const d = BD[biome], B = BIOME[biome].light, G = GROUND_Y, camX = g.cam.x;
    Lights.clear();
    TORCH_X.forEach((x, i) => {
      const o = d.lightPos ? d.lightPos(i, t) : [0, 0];
      Lights.add(x + (B.dx || 0) + o[0], G - B.y + o[1], B.r * LIGHT.reach, B.stops[0][1], 1, { flick: flick(t, i), cast: true });
    });
    const p = g.player;
    Lights.add(p.x, p.y - 50, 170, '#ff9650', 0.16);
    const m = g.merchant;
    if (m && m.facing) {
      const [lx, ly] = lanternAt(t), a = m.state === 'arrive' ? clamp((m.t - 0.25) / 0.6, 0, 1) : 1;
      Lights.add(m.x + m.facing * lx, G + ly, 200, '#ffc864', 0.4 * a, { flick: flick(t, 7), cast: true });
    }
    const fire = (x, y, r, k, i = 0) => Lights.add(x, y, r, '#ff8232', k, { flick: flick(t, x + i) });
    for (const o of g.props) {
      if (o.id === 'pyre') fire(o.x, G - 50, 210, 0.5 * propRise(o));
      else if (o.id === 'fissure' && o.open > 0) fire(o.x, G - 50, 170, 0.6 * clamp(o.open / 0.2, 0, 1));
    }
    for (const h of g.hazards) {
      if (h.kind === 'pillar' && h.lit) fire(h.x, G - 80, 190, 0.8 * clamp((HAZARD.pillar.warn + HAZARD.pillar.burn - h.t) / 0.2, 0, 1));
      else if (h.kind === 'wyrmband' && !(h.delay > 0) && h.t >= h.warn) fire(h.x, G - 60, h.w * 0.6 + 120, 0.8 * clamp((h.warn + h.burn - h.t) / 0.25, 0, 1));
      else if (h.kind === 'bolt' && h.struck) Lights.add(h.x, G - 220, 460, '#b8ccff', 0.9 * clamp(1 - (h.t - BOLT.warn) / 0.35, 0, 1), { cast: true });
    }
    for (const a of g.arrows) if (BURNING[a.kind]) fire(a.x, a.y, BURNING[a.kind], 0.6);
    for (const b of g.blasts) {
      const q = (g.time - b.at) / 0.35;
      if (q >= 0 && q < 1) Lights.add(b.x, G - 70, 180 + b.r, b.col, 1.2 * (1 - q), { cast: true });
    }
    if (g.boss) {
      const core = BA.core(g.boss), k = BA.lightK(g.boss);
      Lights.add(core.x, core.y, core.r * 2.2, BA.look(g.boss.id).acc, 0.35 * k);
    }
    return Lights.pick(camX);
  }
  // Mond über den Lichtfahnen (Bildpixel); beim Blutmond rot und stärker
  function shaftMoon(g, biome) {
    const m = BD[biome].moon, S = BIOME[biome].shaft;
    if (!m || !S) return null;
    const blood = hasEvent(g, 'bloodmoon');
    return { x: m[0] / 2, y: m[1] / 2, r: m[2] / 2, lean: Math.atan2(VIEW_W / 2 - m[0], 420), rgb: Lights.parse(blood ? '#ff3a28' : S.col), k: S.k * (blood ? 1.6 : 1) };
  }
  // Durchsicht im Vordergrund: Ovale um Barbar, Boss und Gefahrenzonen (Bildpixel)
  function frontHoles(g) {
    const p = g.player, out = [], G = GROUND_Y;
    const add = (x, y, rx, ry) => { if (x + rx > g.cam.x && x - rx < g.cam.x + VIEW_W) out.push([x / 2 + worldOX, y / 2 + worldOY, rx / 2, ry / 2]); };
    add(p.x, p.y - 44, 150, 130);
    if (g.boss && !g.boss.D.deep) { const b = g.boss.D.bbox(g.boss); add(b.x + b.w / 2, b.y + b.h / 2, b.w * 0.75 + 40, b.h * 0.75 + 40); }
    const near = g.hazards.filter((h) => h.x !== undefined && !h.dead && !(h.t < 0)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    for (const h of near.slice(0, 6)) add(h.x, G - 20, (h.w ? h.w / 2 : h.r || 60) + 50, 100);
    return out;
  }
  // spiegelnde Flächen: Maske im Boden (Moor) und Arena-Objekte (PROP_WET)
  function wetScene(g, biome, camPx, shx) {
    const W0 = BIOME[biome].wet, lb = Lb[biome];
    const pools = g.props.filter((o) => PROP_WET[o.id] && !o.dead && propRise(o) > 0.5).map((o) => {
      const S = PROP_WET[o.id];
      return { x: o.x / 2 + worldOX, rx: PROP[o.id].w / 4 + 6, rgb: Lights.parse(S.col), k: S.k, wave: S.wave };
    });
    return { pools, wet: W0 && lb.wet ? { cv: lb.wet.c, rows: Int32Array.from({ length: FLOOR_H }, (_, j) => floorX(j, camPx, shx)), rgb: Lights.parse(W0.col), k: W0.k, wave: W0.wave } : null };
  }
  // laufende Druckwellen (addShock in js/entities.js) in Bildpixeln: der Ring läuft aus und wird dabei schwächer
  function shocksNow(g) {
    return g.shocks.filter((s) => g.time >= s.at && g.time - s.at < SHOCK.dur).map((s) => {
      const q = (g.time - s.at) / SHOCK.dur;
      return { x: s.x / 2 + worldOX, y: s.y / 2 + worldOY, r: SHOCK.r / 2 * easeOut(q), px: SHOCK.px * Math.min(1, (1 - q) * 1.6) };
    });
  }
  const MIST = 0.34;           // Deckkraft der dichtesten Schwaden, mal BIOMES[id].fog.alpha
  function lightScene(g, t, biome, camPx, shx, frontX) {
    const B = BIOME[biome], fx = TIER_FX[lookTier().look], full = Gfx.level === 'full';
    const amb = (B.ambient ?? LIGHT.amb) * (fx && fx.beat ? 1 - LIGHT.beat / 2 + LIGHT.beat * heartPulse(t) : 1);
    return {
      lights: collectLights(g, t, biome), ox: worldOX, oy: worldOY, t, full,
      amb: ((fx && fx.amb) || [1, 1, 1]).map((v) => v * amb), gain: B.lightK ?? LIGHT.gain, shine: LIGHT.shine,
      rimUp: B.rimUp ? Lights.parse(B.rimUp) : null, moon: full ? shaftMoon(g, biome) : null,
      scroll: -worldOX, heat: full ? (B.heat || 0) * 2 : 0, shocks: full ? shocksNow(g) : [], front: { cv: Lb[biome].frontGl.c, x: frontX }, holes: frontHoles(g),
      fog: full ? { rgb: Lights.parse(B.fog.color), k: Math.min(0.5, MIST * B.fog.alpha) } : null,
      ...(full ? wetScene(g, biome, camPx, shx) : { pools: [], wet: null }),
    };
  }

  // Lichtschein ohne WebGL-Schicht: nur additiv, nichts wird dunkler
  function drawLights(c, g, t, biome) {
    const camX = g.cam.x, d = BD[biome], lb = Lb[biome], B = BIOME[biome].light;
    TORCH_X.forEach((x, i) => {
      if (x < camX - 300 || x > camX + VIEW_W + 300) return;
      const f = flick(t, i);
      const Lt = lb.light[f < 0.91 ? 0 : f < 0.97 ? 1 : 2];
      const o = d.lightPos ? d.lightPos(i, t) : [0, 0];
      glow(c, Lt, x + (B.dx || 0) + o[0], GROUND_Y - B.y + o[1], Lt.w, Lt.h);
    });
    const p = g.player;
    glow(c, L.playerLight, p.x, p.y - 50, 340, 340);
    const m = g.merchant;
    if (m && m.facing) {
      const [lx, ly] = lanternAt(t);
      const a = m.state === 'arrive' ? clamp((m.t - 0.25) / 0.6, 0, 1) : 1;
      glow(c, L.lanternGlow, m.x + m.facing * lx, GROUND_Y + ly, 260 * flick(t, 7), 260 * flick(t, 7), a);
    }
  }

  // Schockwelle des Erdspalters: flacher Glutring am Boden, wächst auf die volle Reichweite
  function drawRings(c, g) {
    for (const rg of g.rings) {
      const q = clamp(rg.t / rg.dur, 0, 1), a = 1 - q;
      const rx = 24 + (rg.r + 10) * easeOut(q), ry = 6 + 16 * easeOut(q);
      c.save();
      c.globalCompositeOperation = 'lighter';
      // sand = Erschütterung unter den Füßen (Dünenschlund): fahle Staubringe
      if (rg.sand) {
        c.globalCompositeOperation = 'source-over';
        c.strokeStyle = `rgba(200,170,120,${stepA(a * 0.6)})`; c.lineWidth = 2;
        c.beginPath(); c.ellipse(snap(rg.x), GROUND_Y - 2, rx * 0.8, ry * 0.7, 0, Math.PI, Math.PI * 2); c.stroke();
        c.restore();
        continue;
      }
      c.strokeStyle = rg.hex ? `rgba(190,110,255,${stepA(a * 0.9)})` : rg.steel ? `rgba(130,190,255,${stepA(a * 0.9)})` : `rgba(255,180,90,${stepA(a * 0.9)})`; c.lineWidth = 6;
      c.beginPath(); c.ellipse(snap(rg.x), GROUND_Y - 2, rx, ry, 0, Math.PI, Math.PI * 2); c.stroke();
      c.strokeStyle = rg.hex ? `rgba(240,210,255,${stepA(a * 0.7)})` : rg.steel ? `rgba(225,240,255,${stepA(a * 0.7)})` : `rgba(255,240,210,${stepA(a * 0.7)})`; c.lineWidth = 2;
      c.beginPath(); c.ellipse(snap(rg.x), GROUND_Y - 2, rx * 0.8, ry * 0.8, 0, Math.PI, Math.PI * 2); c.stroke();
      c.restore();
    }
  }

  /* Portale haben zwei Hälften: hinten (front = false) Schein, Öffnung und der ferne Rand, vor den Figuren der nahe Rand.
     Der nahe liegt auf der Seite des Barbaren (po.near) – wer herauskommt, tritt zwischen beiden hindurch */
  function drawPortals(c, g, front = false) {
    for (const po of g.portals) {
      const q = po.t / po.dur;
      const a = Math.sin(Math.min(1, q) * Math.PI), near = po.near || 1;
      const hh = po.h * 0.75 + 24, cy = GROUND_Y - (po.air || 0) - hh / 2 - 2;   // air: Portal in der Luft (Harpyie im Hinterhalt)
      if (!front) glow(c, po.dark ? L.darkPortal : L.portal, po.x, cy, 88, 88 * hh / 60, a);
      c.save();
      c.globalAlpha = stepA(0.8 * a);
      if (!front) pixEllipse(c, po.x, cy, 11 * a, hh * 0.42, '#08040e');
      c.setTransform(1, 0, 0, 1, 0, 0);
      const X = Math.round(po.x / 2) + worldOX, Y = Math.round(cy / 2) + worldOY, rx = Math.round(7 * a), ry = Math.round(hh * 0.21) + 1;
      if (rx > 1) {
        const side = front ? near : -near, col = po.dark ? ['#5a0a1a', '#e6283a'] : ['#3c1464', '#aa50e6'];
        halfRing(c, X, Y, rx, ry, front ? 3 : 2, side, col[0]);
        halfRing(c, X, Y, rx, ry, 1, side, front ? col[1] : col[0]);
      }
      c.restore();
    }
  }
  // eine Seite (-1 / 1) eines ovalen Rings, in Pixelzeilen (Weltpixel): innen rx × ry, th dick
  function halfRing(c, x, cy, rx, ry, th, side, col) {
    c.fillStyle = col;
    ovalRows(cy, rx + th, ry + th, (y, hw) => {
      const yy = (y - cy + 0.5) / ry, inner = Math.abs(yy) < 1 ? Math.round(rx * Math.sqrt(1 - yy * yy)) : 0;
      if (hw > inner) c.fillRect(side > 0 ? x + inner : x - hw, y, hw - inner, 1);
    });
  }

  /* ---------------- Händler & Gold (js/shop.js) ---------------- */
  // Pendel der Laterne relativ zum Fuß (Einheiten, Blickrichtung rechts)
  const lanternAt = (t) => { const s = Math.sin(t * 1.8); return [50 + Math.round(s * 4) * 2, -84 + Math.round(Math.abs(s) * 2) * 2]; };

  // gebeugter Kapuzenhändler mit Wanderstab, Laterne und Handkarren (Ursprung = Fuß, schaut nach rechts)
  function merchantFig(c, t) {
    const bob = Math.sin(t * 1.5) > 0.3 ? -2 : 0;   // Atmen: ein Pixel
    // Handkarren hinter ihm
    box(c, -46, -54, 36, 4, '#4a3020');                       // Deichsel
    box(c, -118, -66, 78, 34, '#5a3a22');                     // Kasten
    box(c, -118, -66, 78, 4, '#7a5232');
    box(c, -118, -48, 78, 2, '#3a2414');
    for (const px of [-100, -80, -60]) box(c, px, -64, 2, 32, '#3a2414');
    pixEllipse(c, -98, -76, 16, 14, '#7a6440');               // Säcke
    pixEllipse(c, -98, -78, 12, 10, '#9a8458');
    pixEllipse(c, -72, -80, 16, 16, '#8a7450');
    pixEllipse(c, -74, -84, 10, 10, '#a8925e');
    box(c, -58, -82, 16, 16, '#6a4220');                      // Truhe mit Goldbeschlag
    box(c, -58, -82, 16, 4, '#8a5a2a');
    box(c, -52, -76, 4, 4, '#ffd34a');
    pixEllipse(c, -78, -20, 20, 20, '#2a1a10');               // Rad
    pixEllipse(c, -78, -20, 14, 14, '#5a3a22');
    box(c, -92, -22, 28, 4, '#3a2414'); box(c, -80, -34, 4, 28, '#3a2414');
    pixEllipse(c, -78, -20, 4, 4, '#8a6a3a');

    // Stab (vorn) und Laterne
    box(c, 34, -102, 4, 102, '#5a3a22');
    box(c, 34, -104, 18, 4, '#5a3a22');
    const [lx, ly] = lanternAt(t);
    box(c, 50, -100, 2, ly - 8 + 100, '#3a3038');            // Kette
    box(c, lx - 8, ly - 10, 16, 4, '#2a2228');
    box(c, lx - 6, ly - 6, 12, 14, '#2a2228');
    box(c, lx - 4, ly - 4, 8, 10, '#ffcf6a');
    box(c, lx - 2, ly - 2, 4, 4, '#fff6c0');
    box(c, lx - 6, ly + 8, 12, 2, '#2a2228');

    // Körper: weite Kutte, nach vorn gebeugt
    c.save();
    c.translate(0, bob);
    c.fillStyle = '#3a2e44';
    c.beginPath();
    c.moveTo(-22, 0); c.lineTo(24, 0); c.lineTo(20, -50); c.lineTo(10, -70); c.lineTo(-10, -72); c.lineTo(-18, -50);
    c.closePath(); c.fill();
    box(c, -22, -50, 10, 50, '#2a2232');                      // Schattenseite
    box(c, -22, -4, 46, 4, '#241c2c');                        // Saum, ausgefranst
    box(c, -16, -2, 4, 4, '#3a2e44'); box(c, 6, -2, 4, 4, '#3a2e44');
    box(c, -18, -36, 40, 4, '#6a4a2a');                       // Gürtel
    pixEllipse(c, 10, -28, 6, 8, '#b08a40');                  // Geldbeutel
    box(c, 8, -36, 4, 4, '#ffd34a');
    pixEllipse(c, -10, -60, 18, 14, '#5a4632');                // Bündel auf dem Rücken
    box(c, -24, -62, 28, 2, '#3a2c20');
    // Arm zum Stab
    box(c, 10, -62, 24, 10, '#3a2e44');
    pixEllipse(c, 36, -58, 6, 6, '#c8a080');
    // Kapuze, Gesicht im Dunkeln, glühende Augen, lange Nase
    pixEllipse(c, 12, -80, 18, 16, '#4a3c56');
    pixEllipse(c, 6, -84, 12, 10, '#5a4a66');
    pixEllipse(c, 20, -78, 10, 10, '#0a0610');
    const blinkEye = (t % 4.2) < 0.12;
    if (!blinkEye) { box(c, 18, -82, 4, 2, '#ffd34a'); box(c, 24, -82, 4, 2, '#ffd34a'); }
    box(c, 26, -76, 6, 4, '#a87a5a');
    box(c, 18, -70, 8, 4, '#c8c0b0');                         // Bartspitze
    c.restore();
  }

  /*
   * Tor zum nächsten Abschnitt: Oval auf dem Boden, darin die Kulisse des Zielabschnitts
   * (Himmel, Fernsicht, Mittelgrund, Boden) mit eigenem Parallax – man blickt hindurch.
   * Gezeichnet in Weltpixeln; Rand und Clip aus Pixelzeilen, damit alles scharf bleibt.
   */
  const GATE_RX = 20, GATE_RY = 40;                    // Halbachsen in Weltpixeln
  const GB = mkCanvas(GATE_RX * 2 + 24, GATE_RY * 2 + 28);   // Torinneres (Puffer fürs Flimmern, Platz fürs Aufflammen)

  // Größe je Zustand: gestuft aufgehen, beim Durchschreiten aufflammen
  function gateScale(gt) {
    if (gt.state === 'open') return Math.ceil(easeOut(clamp(gt.t / 1.0, 0, 1)) * 6) / 6;
    if (gt.state === 'enter') return 1 + Math.ceil(clamp(gt.t / 0.7, 0, 1) * 4) / 16;
    if (gt.state === 'close') return Math.ceil((1 - easeOut(clamp(gt.t / 0.3, 0, 1))) * 6) / 6;   // Knochenwürfel: schließt sich
    return 1;
  }

  // Pixelzeilen eines Ovals: fn(y, halbe Breite)
  function ovalRows(cy, rx, ry, fn) {
    for (let dy = -ry; dy < ry; dy++) {
      const yy = (dy + 0.5) / ry;
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - yy * yy)));
      if (hw > 0) fn(cy + dy, hw);
    }
  }

  // Trugportal: kurz nach jedem Herzschlag flackert die Vorschau in das wahre Ziel
  const gateLieFlick = (g, o) => o.to !== o.biome && tierBeat(g.time) < GATE.lieBeat;

  function drawGate(c, g, t, front = false) {
    const G = g.gate;
    if (!G) return;
    G.list.forEach((o, i) => (front ? drawPortalFront : drawPortal)(c, g, t, G, o, i));
  }
  // Zustand eines der Tore: nur das gewählte flammt auf
  function gateState(G, i) {
    const enter = G.state === 'enter' && i === G.sel;
    return { enter, state: G.state === 'enter' && !enter ? 'idle' : G.state, t: G.t };
  }
  // Farben des Rands von außen nach innen: dunkle Kontur, Purpur, pulsierendes Gold
  const gateRim = (t) => { const p = Math.floor(t * 4) % 2; return [INK, '#3c1464', p ? '#8a4ab0' : '#6a2a9a', p ? '#ffd34a' : '#e0a040']; };
  function gateSparks(c, t, x, cy, rx, ry, side = 0) {
    c.fillStyle = '#fff0c0';
    for (let k = 0; k < 6; k++) {
      const a = t * 1.6 + (k * Math.PI) / 3;
      if (side && Math.cos(a) * side <= 0) continue;
      c.fillRect(Math.round(x + Math.cos(a) * (rx + 2)), Math.round(cy + Math.sin(a) * (ry + 2)), 1, 1);
    }
  }
  /* Vordere Hälfte eines Tors, über den Figuren: der Rand auf der Seite, von der der Barbar kommt (dort steht der Händler).
     Ohne Figur davor deckt sie sich mit dem Ring aus drawPortal. Beim Durchschreiten verschluckt ihn das Licht des Tors */
  function drawPortalFront(c, g, t, G, o, i) {
    const gt = gateState(G, i), s = gateScale(gt);
    if (s <= 0) return;
    const rx = Math.max(1, Math.round(GATE_RX * s)), ry = Math.max(1, Math.round(GATE_RY * s));
    const x = Math.round(o.x / 2) + worldOX, cy = GROUND_Y / 2 + worldOY - ry - 1;
    const side = (g.merchant ? g.merchant.x : ARENA_W / 2) >= o.x ? 1 : -1;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (gt.enter) {
      c.globalAlpha = stepA(clamp((gt.t / 0.7 - 0.3) / 0.6, 0, 1));
      c.fillStyle = '#fff6e0';
      ovalRows(cy, rx, ry, (y, hw) => c.fillRect(x - hw, y, hw * 2, 1));
      c.globalAlpha = 1;
    }
    gateRim(t).forEach((col, n) => halfRing(c, x, cy, rx, ry, 4 - n, side, col));
    gateSparks(c, t, x, cy, rx, ry, side);
    c.restore();
  }

  // ein Tor der Portalwahl: o = { x, biome (gezeigt), to (Ziel) }
  function drawPortal(c, g, t, G, o, i) {
    const gt = { x: o.x, ...gateState(G, i) }, enter = gt.enter;
    const s = gateScale(gt);
    if (s <= 0) return;
    const rx = Math.max(1, Math.round(GATE_RX * s)), ry = Math.max(1, Math.round(GATE_RY * s));
    const gx = Math.round(gt.x / 2) + worldOX, foot = GROUND_Y / 2 + worldOY;
    const cy = foot - ry - 1;
    const view = gateLieFlick(g, o) ? o.to : o.biome;
    const B = BIOME[view], lb = Lb[view];
    const light = B.light.stops[0][1];

    // Licht des Zielabschnitts fällt in die Arena (hinter dem Tor, damit die Vorschau klar bleibt)
    if (lb) glow(c, lb.light[0], gt.x, GROUND_Y - 80, 260 * s, 260 * s, enter ? 1 : 0.6);

    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);

    // Rand
    gateRim(t).forEach((col, n) => { c.fillStyle = col; ovalRows(cy, rx + 4 - n, ry + 4 - n, (y, hw) => c.fillRect(gx - hw, y, hw * 2, 1)); });

    // Torinneres: Zielkulisse in den Puffer, Kamera mit halbem Parallax
    const bw = GB.cv.width, bh = GB.cv.height, ox = gx - bw / 2, oy = foot - bh + 4;
    const bc = GB.c;
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.clearRect(0, 0, bw, bh);
    if (lb) {
      const camIn = clamp(gt.x - VIEW_W / 2 + (g.cam.x + VIEW_W / 2 - gt.x) * 0.5, 0, ARENA_W - VIEW_W);
      const cpx = Math.round(camIn / 2);
      // halb so groß um den Torfuß gezogen: man sieht Himmel, Horizont und Boden des Zielabschnitts
      bc.setTransform(0.5, 0, 0, 0.5, gx * 0.5 - ox, foot * 0.5 - oy);
      bc.drawImage(lb.sky.c, 0, worldOY);
      bc.drawImage(lb.far.c, Math.round(-camIn * PAR_MOUNT / 2), worldOY);
      bc.drawImage(lb.mid.c, Math.round(-camIn * PAR_RUINS / 2), worldOY);
      bc.drawImage(lb.ground.c, -cpx - (FLOOR_W / 2 - ARENA_W / 4), foot);   // nur die obersten, fast ungestreckten Zeilen sind zu sehen
      bc.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      bc.fillStyle = '#2a1438'; bc.fillRect(0, 0, bw, bh);
    }
    // aufhellen (der Blick ins Jenseits leuchtet), dann Lichtschimmer des Zielabschnitts
    bc.globalCompositeOperation = 'lighter';
    bc.globalAlpha = 0.7;
    bc.drawImage(GB.cv, 0, 0);
    bc.globalAlpha = 0.1;
    bc.fillStyle = light;
    bc.fillRect(0, 0, bw, bh);
    bc.globalAlpha = 1;
    bc.globalCompositeOperation = 'source-over';

    // zeilenweise einsetzen, leicht flimmernd versetzt
    ovalRows(cy, rx, ry, (y, hw) => {
      const sh = Math.round(Math.sin(t * 5 + y * 0.45) * 0.8);
      const sy = y - oy;
      if (sy < 0 || sy >= bh) return;
      c.drawImage(GB.cv, clamp(gx - hw - ox - sh, 0, bw - 1), sy, Math.min(hw * 2, bw), 1, gx - hw, y, hw * 2, 1);
    });

    // innerer Saum in der Lichtfarbe, wandernde Funken auf dem Rand
    c.fillStyle = light;
    c.globalAlpha = 0.7;
    ovalRows(cy, rx, ry, (y, hw) => { c.fillRect(gx - hw, y, 1, 1); c.fillRect(gx + hw - 1, y, 1, 1); });
    c.globalAlpha = 1;
    gateSparks(c, t, gx, cy, rx, ry);

    // Durchschreiten: das Innere glüht weiß auf
    if (enter) {
      c.globalAlpha = stepA(clamp(gt.t / 0.7, 0, 1));
      c.fillStyle = '#fff6e0';
      ovalRows(cy, rx, ry, (y, hw) => c.fillRect(gx - hw, y, hw * 2, 1));
    }
    c.restore();
  }

  function drawMerchant(c, g, t) {
    const m = g.merchant;
    if (!m) return;
    const a = m.state === 'arrive' ? clamp((m.t - 0.25) / 0.6, 0, 1) : 1;
    if (a <= 0) return;
    const dir = g.player.x >= m.x ? 1 : -1;
    m.facing = dir;
    shadow(c, m.x - dir * 30, 60, 0);
    c.save();
    W.c.globalAlpha = stepA(a);
    figs(true);
    spriteDraw(m.x, GROUND_Y, (sc) => { sc.scale(dir, 1); merchantFig(sc, t); }, { outline: '#0a0608' });
    figs(false);
    c.restore();
  }

  function drawCoins(c, g, t) {
    for (const co of g.coins) {
      if (co.life < 3 && !co.pull && Math.floor(t * 10) % 2) continue;
      const W0 = co.big ? 12 : 8;
      const w = Math.max(2, snap(W0 * Math.abs(Math.cos(co.spin))));
      const x = snap(co.x - w / 2), y = snap(co.y - W0 / 2);
      if (co.big) glow(c, L.coinGlow, co.x, co.y, 32, 32, 0.8);
      box(c, x - 2, y, w + 4, W0, INK);
      box(c, x, y - 2, w, W0 + 4, INK);
      box(c, x, y, w, W0, '#b07a28');
      box(c, x, y, Math.max(2, w - 2), W0 - 2, '#ffd34a');
      if (w > 4) box(c, x + 2, y + 2, 2, 2, '#fff0a0');
    }
  }

  // kleine Pixel-Symbole für HUD und Laden: Raster aus Zeichen, '.' = leer
  const ICON_PAL = {
    k: INK, y: '#ffd34a', Y: '#fff0a0', o: '#b07a28', g: '#7ad07a', G: '#c8ffb0', d: '#2a6a2a',
    w: '#ffffff', s: '#c8ccd8', S: '#7a8090', b: '#7a5232', r: '#c83a2a', R: '#ff7a5a', m: '#6a1010',
    f: '#ff9a3a', F: '#ffe080', e: '#e8e0c8', E: '#a89e88', h: '#a8c84a', H: '#e0f090', v: '#4a6a20', t: '#9ad0e0',
    p: '#c88aff', P: '#6a2a9a', n: '#4a3020',
  };
  const ICONS = {
    coin: ['..kkkk..', '.kyYyyk.', 'kyYyyyok', 'kyYyyyok', 'kyyyyyok', 'kyyyyook', '.kooook.', '..kkkk..'],
    potion: ['..kkkk..', '..kbbk..', '..ktsk..', '.kktskk.', 'kgGgggdk', 'kGggggdk', 'kgggggdk', 'kgggggdk', '.kddddk.', '..kkkk..'],
    potionEmpty: ['..kkkk..', '..kSSk..', '..kSSk..', '.kkSSkk.', 'kS....Sk', 'kS....Sk', 'kS....Sk', 'kS....Sk', '.kSSSSk.', '..kkkk..'],
    blade: ['...k...', '..kwk..', '..ksk..', '..kwk..', '..ksk..', '..kwk..', '..ksk..', 'kkkykkk', 'kyyyyyk', '..kbk..', '..kbk..', '..kyk..', '...k...'],
    armor: ['kkk...kkk', 'ksskkkssk', 'kssssssSk', 'kkssssskk', '.kssssSk.', '.kSsSsSk.', '.ksSsSsk.', '.kssssSk.', '.kkkkkkk.'],
    troll: ['...kk...', '...kk...', '..kvvk..', '..khvk..', '.khHhvk.', '.kHhhvk.', 'khhhhhvk', 'khHhhhvk', 'khhhhvvk', '.khvvvk.', '..kkkk..'],
    phoenix: ['......kk', '.....kFk', '....kfFk', '...kfFk.', '..krfFk.', '..krfk..', '.krfk...', '.krfk...', 'kmrk....', 'kbk.....', 'kk......'],
    relic: ['.kk...kk.', 'kRrk.kRrk', 'kRrrkrrrk', 'krrrrrrmk', '.krrrrmk.', '..krrmk..', '...kmk...', '....k....'],
    dice: ['kkkkkkkk', 'keeeeeEk', 'kekeeeEk', 'keeeeeEk', 'keeekeEk', 'keeeeeEk', 'keeeekEk', 'kEEEEEEk', 'kkkkkkkk'],
    // Waren der Reiter (js/shop.js)
    warpaint: ['..r...r..', '..kr.rk..', '.kkkkkkk.', 'kRRrRrRRk', 'kbbbbbbbk', 'kbnbbbbnk', '.kbbbbbk.', '..kkkkk..'],
    warhorn: ['kk......', 'kEk.....', '.kek....', '.keEk..k', '..keEkkk', '..keeEEk', '...keeEk', '....kkkk'],
    ward: ['..kkkk..', '.kppppk.', 'kpPkkPpk', 'kpkppkpk', 'kpkppkpk', 'kpPkkPpk', '.kppppk.', '..kkkk..'],
    heart: ['.kk...kk.', 'kbbk.kbbk', 'kbrrkrrbk', 'kbrRrrrbk', '.kbrrrbk.', '..kbrbk..', '...kbk...', '....k....'],
    boots: ['.kkkk...', '.kbbk...', '.kbbk...', '.kbbk...', '.kbnbk..', '.kbbbbkk', 'kbbbbbbk', 'kSSSSSSk', '.kkkkkk.'],
    bracers: ['.kkkkk.', 'kssSssk', 'kbbbbbk', 'kssSssk', 'kbbbbbk', 'kssSssk', '.kkkkk.'],
    salamander: ['kkkkkkk', 'kfFfFfk', 'kfffffk', 'kFfFfFk', 'kfffffk', '.kfFfk.', '..kfk..', '...k...'],
    belt: ['.kk......', 'kgGk.....', 'kggk.....', 'kkkkkkkkk', 'bbkyyyykb', 'bbkykkykb', 'bbkyyyykb', 'kkkkkkkkk'],
    brew: ['.g..G..g.', '..G..g...', 'kkkkkkkkk', 'kSgggggSk', 'kSSSSSSSk', 'kSSSSSSSk', '.kSSSSSk.', '.k.kkk.k.'],
    stormrune: ['.kkkkk.', 'kSSSSSk', 'kSSStSk', 'kSSttSk', 'kSttSSk', 'kStSSSk', 'kSSSSSk', '.kkkkk.'],
    quakestone: ['..kkkk..', '.kSSSSk.', 'kSSfSSSk', 'kSSSfSSk', 'kSSfSSSk', 'kSSSfSSk', '.kSSSSk.', '..kkkk..'],
    ravenwing: ['......kk', '....kkSk', '...kSEk.', '..kSkEk.', '.kSkEk..', 'kSkEk...', 'kkEk....', '.kk.....'],
    greed: ['..kk....', '.kyyk...', '.kyyk...', 'kyyyyk..', 'kyYyyyk.', 'kykykyyk', 'kk.k.kyk', '......k.'],
    hellsteel: ['...k...', '..kRk..', '..krk..', '..kRk..', '..krk..', '..kRk..', '..krk..', 'kkkpkkk', 'kpppppk', '..kmk..', '..kmk..', '..kpk..', '...k...'],
    thorns: ['k.k.k.k.k', 'kkkkkkkkk', 'kSSkkkSSk', 'kSSSSSSSk', 'kkSSpSSkk', '.kSpPpSk.', '.kSSpSSk.', '.kSSSSSk.', '.kkkkkkk.'],
    soulcage: ['...kk...', '..kSSk..', '.kSkkSk.', 'kSkppkSk', 'kSpPPpSk', 'kSkppkSk', 'kSkkkkSk', 'kSSSSSSk', 'kkkkkkkk'],
    embers: ['...k....', '..kfk...', '..kfk.k.', '.kfFfkfk', '.kfFFfFk', 'kfFYFFfk', 'kfFYYFfk', '.kfFFfk.', '..kkkk..'],
    forbidden: ['.kk...kk.', 'kpPk.kpPk', 'kpPPkPPPk', 'kPPPPPPkk', '.kPPPPkk.', '..kPPkk..', '...kkk...', '....k....'],
    bloodpact: ['...k...', '..krk..', '..krk..', '.krRrk.', 'krRrrrk', 'krrrrmk', 'krrrmmk', '.kmmmk.', '..kkk..'],
    stoneskin: ['..kkkk..', '.kbbbbk.', 'kkkkkkkk', 'kSsSSsSk', 'ksSSsSSk', 'kSSsSSsk', 'kSsSSsSk', '.kkkkkk.'],
    crowcoin: ['..kkkk..', '.kyYyyk.', 'kyYkkyok', 'kykkkkok', 'kyykkyok', 'kyykyook', '.kooook.', '..kkkk..'],
    bloodlust: ['..kkkk..', '..kbbk..', '..krRk..', '.kkrRkk.', 'krRrrrmk', 'kRrrrrmk', 'krrrrrmk', 'krrrrmmk', '.kmmmmk.', '..kkkk..'],
    spurs: ['...k....', '..kyk...', 'kkyYykk.', '.kyyyk..', '..kyk...', 'kkkkkkkk', 'kSSSSSSk', '.kkkkkk.'],
    ironlung: ['...kk...', '...kk...', '.kkkkkk.', 'kSskkSsk', 'kSSkkSSk', 'kSSkkSSk', 'kSskksSk', '.kk..kk.'],
    fang: ['.kkkkkk.', 'keeeeeEk', '.keeeEk.', '..keeEk.', '..keEk..', '..kerk..', '...krk..', '...kk...'],
    chain: ['kkk.....', 'ksk.....', 'kkkkk...', '..ksk...', '..kkkkk.', '....ksk.', '....kkk.'],
    duelring: ['...kk...', '..kttk..', '.kkkkkk.', 'kyk..kyk', 'ky....yk', 'kyk..kok', '.kyyook.', '..kkkk..'],
    fieldkit: ['..kkkk..', '.kb..bk.', 'kkkkkkkk', 'kbbwwbbk', 'kbwwwwbk', 'kbbwwbbk', 'kbbbbbbk', '.kkkkkk.'],
    headsman: ['.kkkk...', 'kSSSSk..', 'kSSSSkk.', 'kSSSkpk.', '.kkkkpk.', '....kpk.', '....kpk.', '....kmk.', '.....k..'],
    wrathcrown: ['k...k...k', 'kk.kyk.kk', 'kykyrykyk', 'kyyyyyyyk', 'kyRyyyRyk', 'kyyyyyyyk', 'kkkkkkkkk'],
    oath: ['kkkkkkk', 'kpPPPpk', 'kpPwPpk', 'kpwwwpk', 'kpPwPpk', '.kpPpk.', '..kpk..', '...k...'],
    // Waren seit v0.8.9: Vorräte, Rüstzeug, Arkana, Barbarenwaren, Höllenwaren
    whetstone: ['......kk', '.....kSk', '....kSsk', '...kSsk.', '..kSsk..', '.kSsk...', 'kSsk....', 'kkk.....'],
    bonecharm: ['..kkkk..', '.k....k.', 'k......k', '.k.kk.k.', '..keek..', '.keEEek.', '.keeeek.', '..kEEk..', '...kk...'],
    ragebrew: ['..kkkk..', '..kbbk..', '..krRk..', '.kkrrkk.', 'kmmmmmmk', 'kmRmmmmk', 'kmmmRmmk', 'kmmmmmmk', '.kmmmmk.', '..kkkk..'],
    ration: ['.kkkkkk.', 'kEeeeeEk', 'keEEEEek', 'kkkkkkkk', 'kRrRrRrk', 'krRrRrRk', '.kkkkkk.'],
    shadowoil: ['...kk...', '...kk...', '..kSSk..', '.kPPPPk.', 'kPpPPPPk', 'kPPPPpPk', 'kPPPPPPk', '.kPPPPk.', '..kkkk..'],
    wolfcloak: ['.kkkkkk.', 'kSkkkkSk', 'kbbnnbbk', 'kbnbbnbk', 'kbbnbbbk', 'kbnbbnbk', 'knbbnbnk', 'kk.kk.kk'],
    trophy: ['kkkkkkkkk', 'kbbbbbbbk', 'kkkkkkkkk', '.ke.ke.k.', '.ke.ke.k.', '..k..k...'],
    buckler: ['....k....', '...kwk...', '..kssSk..', '.ksssSSk.', 'kssssSSSk', '.ksssSSk.', '..kssSk..', '...kkk...'],
    warbraid: ['..kk....', '.kbbk...', '..kbbk..', '.kbbk...', '..kbbk..', '.kbbk...', '..kyyk..', '...kk...'],
    crowmap: ['kkkkkkkkk', 'keEeeEeek', 'kekkeEeEk', 'keeeekkek', 'kEekeeEek', 'kekkkeeek', 'keeEeerek', 'kkkkkkkkk'],
    haggler: ['..kkkk..', '.kyYyyk.', 'kyYyyyok', 'kyyyyk..', 'kyyyk...', 'kyyyyk..', '.kooook.', '..kkkk..'],
    ancestor: ['..kkkk..', '.keeeek.', 'keeeeeEk', 'kekkeekk', 'kekkeekk', 'keeeeeEk', '.kekekk.', '..kkkk..'],
    warsong: ['k......k', '.k....k.', '..kkkk..', '.keeeek.', 'kkkkkkkk', 'krbrbrbk', 'kbrbrbrk', 'kkkkkkkk'],
    fencer: ['.k.k.k..', 'kbkbkbk.', 'kbkbkbk.', 'kbbbbbkk', 'kbbbbbbk', 'kbbbbbbk', '.kbbbbk.', '.kyyyyk.', '.kkkkkk.'],
    stormblade: ['k.....k', '.k.k.k.', '..kwk..', 'kkwswkk', '..kwk..', '.k.k.k.', 'k.....k'],
    wedge: ['kkkkkkk', 'ksssssk', '.ksssk.', '.kSsSk.', '..ksk..', '..kSk..', '...k...'],
    ironbelt: ['kkkkkkkkk', 'kSSSSSSSk', 'kkkkkkkkk', 'kbbkyykbk', 'kbbkykkbk', 'kbbkyykbk', 'kkkkkkkkk'],
    hexbone: ['.kk...kk.', 'kepk.kepk', '.kepkpek.', '..keppk..', '..kppek..', '.kepkpek.', 'kepk.kepk', '.kk...kk.'],
    harvestvial: ['..kkk..', '..kbk..', '.kkkkk.', 'kSpPpSk', 'kSPpPSk', 'kSpPpSk', '.kSSSk.', '..kkk..'],
    bloodletter: ['....kk.', '...kSSk', '..kSk.k', '.kSk...', 'kSk....', 'krk....', 'kmk....', '.k.....'],
    scentherb: ['...k...', '..kgk..', '.kgGgk.', 'kgGgdgk', '.kgdgk.', '..kdk..', '..kvk..', '..kvk..', '...k...'],
    groundrune: ['.kkkkk.', 'kSSSSSk', 'kSStySk', 'kSSyySk', 'kSyySSk', 'kSySSSk', 'kSSSSSk', '.kkkkk.'],
    ashurn: ['.kkkkk.', 'kSSSSSk', '.kSSSk.', 'kSfFfSk', 'kSSSSSk', 'kSSSSSk', '.kSSSk.', '.kkkkk.'],
    usury: ['kkkkkkk.', 'keeeeek.', 'kekkkekk', 'keeeeekr', 'kekkeekm', 'keeeeekk', 'keeeerk.', 'kkkkkkk.'],
    cursebreaker: ['...k....', '..kSk...', '..kSk...', '..kSk...', '.kSSk.p.', '.kSk.pPp', 'kkkk..p.', 'kk......'],
    dreamcatcher: ['..kkkk..', '.k.p..k.', 'k.p.p..k', 'k..pp..k', 'k.p..p.k', '.k..p.k.', '..kkkk..', '..p..p..', '..P..P..'],
    // Waffen der Barbaren (Ruhmeshalle)
    sword: ['..k..', '.kwk.', '.ksk.', '.kwk.', '.ksk.', 'kkykk', '.kbk.', '.kyk.', '..k..'],
    axe: ['...k...', '.kkbkk.', 'kwsbswk', 'kwsbswk', '.kkbkk.', '..kbk..', '..kbk..', '..kbk..', '...k...'],
    staff: ['..kpk..', '.kpPpk.', '.keeek.', 'kekEkek', '.keeek.', '..kek..', '..kEk..', '..kek..', '...k...'],   // Knochenstab (Vesh'kar)
    claw: ['k.k.k..', 'wkwkwk.', 'wkwkwk.', 'skskskk', 'skskskk', '.sksksk', '.kkkkkk', '.kSSSSk', '.kSSSSk', '..kkkk.'],   // Metallklaue (Rhazka)
    // vollendete Durchläufe (Ruhmeshalle) und wahres Ende (Titel)
    crown: ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yYyyryyYy', 'yyyyyyyyy', 'ooooooooo'],
    crownBroken: ['y.......y', 'yy.y..yyy', 'yyy..yyyy', 'yYy..ryYy', 'yyy.yyyyy', 'ooo.ooooo'],
    // Fassungen der HUD-Leisten: Leben, Ausdauer (Schild für Rolle und Block), Energie (Glut)
    hudHp: ['RR.rr', 'Rrrrm', 'rrrrm', '.rrm.', '..m..'],
    hudSt: ['GgggG', 'Ggggd', 'gGggd', '.ggd.', '..d..'],
    hudEn: ['..F..', '.fF..', '.fFf.', 'fFYFf', '.fff.'],
    hudXp: ['..Y..', '.YyY.', 'Yy.yo', '.Yyo.', 'Yy.yo'],   // Erfahrung (Meisterschaft): Grad-Winkel
    // Kacheln des Hauptmenüs (drawTiles): Modi und Menüs, dazu das Schloss gesperrter Kacheln
    menuRunestone: ['....kkkkk....', '...ksSSSSk...', '..ksSSSSSSk..', '.ksSSSSSSSSk.', '.ksSSpPpSSSk.', '.ksSSSpSSSSk.', '.ksSSpPpSSSk.', '.ksSSSpSSSSk.', '.ksSSpSpSSSk.', '.ksSSSSSSSSk.', '.ksSSSSSSSSk.', 'ksSSSSSSSSSSk', 'kgdgddgddgddk', '.kkkkkkkkkkk.'],
    menuArena: ['.kk...........kk.', 'kwsk.........kswk', '.kwsk...k...kswk.', '..kwsk.krk.kswk..', '...kwskkRkkswk...', '....kwskkkswk....', '.....kwskswk.....', '......kwswk......', '....k.kswsk.k....', '...kykswkwskyk...', '....kywk.kwyk....', '....kkyk.kykk....', '...kbkkykykkbk...', '..kbk..k.k..kbk..', '.kyk.........kyk.', '..k...........k..'],
    menuEndless: ['.......kkk.......', '.....kkmmmkk.....', '...kkmmm.mmmkk...', '..kmm..rrr..mmk..', '..km.rrr.rrr.mk..', '.km.rr.fff.rr.mk.', '.km.r.ff.ff...mk.', 'kmmrrff.Y.ff..mmk', 'km.r.f.YYY.f...mk', 'kmmrrff.Y.ff..mmk', '.km.r.f..ff.r.mk.', '.km.rr.....rr.mk.', '..km.rrr.rrr.mk..', '..kmm..rrr..mmk..', '...kkmmm.mmmkk...', '.....kkmmmkk.....', '.......kkk.......'],
    menuHall: ['.kkkkkkkkkkkkk.', 'kyyyyyyyyyyyyyk', 'ky..yYYyyyo..yk', 'ky..yYyyyyo..yk', '.ky.yYyyyyo.yk.', '..kyyYyyyyoyk..', '...kkyYyyokk...', '.....kyyok.....', '......kyk......', '.....kyyok.....', '....kyyyook....', '...koooooook...', '....kkkkkkk....'],
    menuDeeds: ['.kk.....kk.', 'krRk...kRrk', '.krRk.kRrk.', '..krRkRrk..', '...krRrk...', '..koooook..', '.koyyYyyok.', 'koyyyYyyyok', 'koyYYYYYyok', 'koyyYYYyyok', 'koyyYyYyyok', '.koyyyyyok.', '..koooook..', '...kkkkk...'],
    menuMastery: ['.k.............k.', 'kek...........kek', 'keek.........keek', '.keEk.kkkkk.kEek.', '.keEkkssssskkEek.', '..keEsssssssEek..', '...ksssrsssssSk..', '...kssssrsssSSk..', '...kskkkkkkksSk..', '...ksssssssssSk..', '...ksssssksssSk..', '...ksskssksskSk..', '....kskskkskSk...', '.....k.k..k.k....'],
    menuStats: ['.kkkkkkkkkkk..', 'kbbbbbbbbbbbk.', 'knbbbbbbbbbbek', 'knbbbeeeebbbek', 'knbbeeeeeebbek', 'knbbekkekkbbek', 'knbbeeeeeebbek', 'knbbbeeekebbek', 'knbbbbeeebbbek', 'knbbbekekebbek', 'knbbbbbbbbbbek', 'knbbbbbbbbbbek', 'knnnnnnnnnneek', '.kkkkkkkkkkkk.'],
    menuOptions: ['......kkk......', '..kk.ksssk.kk..', '.ksskkssskkSSk.', '.ksssssssssSSk.', '..ksssssssSSk..', '.kkssssssSSSkk.', 'ksssss...SSSSSk', 'ksssss...SSSSSk', 'ksssss...SSSSSk', '.kksssSSSSSSkk.', '..kssSSSSSSSk..', '.kssSSSSSSSSSk.', '.ksskkSSSkkSSk.', '..kk.kSSSk.kk..', '......kkk......'],
    // Ruhmestaten (js/deeds.js)
    dSeals: ['.k...k...k.', 'kyk.ksk.krk', 'kYk.kSk.kRk', 'kyk.ksk.krk', '.k...k...k.', '.y...s...r.', 'y.y.s.s.r.r'],   // Drei Siegel: Normal, Hart, Albtraum
    dBreak: ['...kkk...', '...kyk..r', '...kyk.r.', '...kyrr..', '..rryk...', '.r.kyk...', 'r..kkk...', '...kyk...', '...kkk...'],   // Unterbrecher: das „!“ gebrochen
    dCaptain: ['y..y.y..y', 'yy.yyy.yy', 'yyyyyyyyy', '.kkkkkkk.', 'ksssssssk', 'kskkskksk', 'ksssssssk', '.kssksk..', '..kkkk...'],   // Hauptmannsjäger: Helm mit Krone
    dBanner: ['k........', 'krrrrrr..', 'krRrrRrr.', 'krrRRrr..', 'krRrrRrr.', 'krrrrrr..', 'k........', 'k........', 'k........'],   // Ohne Leibwache: Kriegsbanner
    dTribunal: ['...kkk...', '.kkPPPkk.', 'kPkPPPkPk', 'krkrPrkrk', 'kPkPPPkPk', 'kPPkPkPPk', '.kkPPPkk.', '..kPPPk..', '...kkk...'],   // Schattentribunal: drei Schattenhäupter, rote Augen
    dWrath: ['r.r...r.r', '.r..r..r.', 'k.kkkkk.k', 'kkrrrrrkk', 'krkRrRkrk', '.krrrrrk.', '.krkkkrk.', '..krrrk..', '...kkk...'],   // Zornbrecher: gehörnter Kopf im roten Dampf
    dBlood: ['....k....', '...krk...', '..krRrk..', '..krrrk..', '.krRrrmk.', '.krrrrmk.', '..krrmk..', 'r..kkk..r', '.r.....r.'],
    dCrowns: ['.y..y..y.', '.yyyyyyy.', '.ooooooo.', 'y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yYyyryyYy', 'ooooooooo'],
    dSkull: ['..kkkkk..', '.keeeeek.', 'keeeeeeEk', 'kekkekkEk', 'kekkekkEk', 'keeeEeeEk', '.keeeeEk.', '..kekek..', '..kkkkk..'],
    dEye: ['...kkkkk...', '.kkeeeeekk.', 'keeerrreeek', 'keerkkkreek', 'keeerrreeek', '.kkeeeeekk.', '...kkkkk...'],
    dHourglass: ['bbbbbbb', '.kYYYk.', '.kyyyk.', '..kyk..', '...k...', '..k.k..', '.k.y.k.', '.kyyyk.', 'bbbbbbb'],
    dMoon: ['..kkkk..', '.kssk...', 'ksSk....', 'ksSk....', 'ksSk....', 'ksSk....', '.kssk...', '..kkkk..'],
    dFog: ['.SSS..SS.', 'SSsSSSsSS', '..SS.SSS.', '.........', 'SSS..SSSS', '.SsSSsS..', '....SSS..'],
    dOmen: ['.kkk.kkk.', 'kpPpkpPpk', 'kPwPkPwPk', 'kpPpkpPpk', '.kkk.kkk.'],
    dMark: ['m..m..m..', 'rm.rm.rm.', 'Rrm.Rrm.R', '.Rrm.Rrm.', '..Rrm.Rrm', '...Rr..Rr', '....R...R'],
    dPortal: ['...kkk...', '..kpppk..', '.kpPPPpk.', '.kpPkPpk.', 'kpPkkkPpk', 'kpPkkkPpk', 'kpPkkkPpk', '.kpPkPpk.', '.kpPPPpk.', '..kpppk..', '...kkk...'],
    dColumn: ['kkkkkkk', 'kSsSsSk', '.kkkkk.', '.ksSsk.', '.ksSsk.', '.ksSsk.', '.ksSsk.', '.ksSsk.', '.kkkkk.', 'kSsSsSk', 'kkkkkkk'],
    dKeg: ['....kF...', '...k.f...', '.kkkkkkk.', 'kbbnbbnbk', 'kSSSSSSSk', 'kbbnbbnbk', 'kbbnbbnbk', 'kSSSSSSSk', 'kbbnbbnbk', '.kkkkkkk.'],
    lock: ['..kkk..', '.kSSSk.', 'kS...Sk', 'kS...Sk', 'kyyyyyk', 'kyykyyk', 'kyykoyk', 'koooook', '.kkkkk.'],
    // Der Abgrund (Endloser Abstieg): Stufen hinab, Schlund, Hundert, ungebrochene Kette; Abgrund-Siegel im Titelbild
    dStair: ['kkkk.....', 'kSsSk....', 'kkkkkkk..', '...kSsSk.', '...kkkkkk', '......kSk', '.p....kkk', '..pP.Pp..', '...pPp...'],
    dAbyss: ['..kkkkk..', '.kPPPPPk.', 'kPpkkkpPk', 'kPkkPkkPk', 'kPkPpPkPk', 'kPkkPkkPk', 'kPpkkkpPk', '.kPPPPPk.', '..kkkkk..'],
    dHundred: ['.kkkkkk.', 'kRrrrrrk', 'kRkkkkkk', 'kRk.....', 'kRk.....', 'kRkkkkkk', 'kRrrrrrk', '.kkkkkk.'],
    dChain: ['.kkk.....', 'kSsSk....', 'kSkSkkk..', 'kSsSsSsk.', '.kkkSkSk.', '...kSsSk.', '....kkkk.', '......kSk', '.......k.'],
    abyssSeal: ['...kkkkk...', '..kPPPPPk..', '.kPpppppPk.', 'kPpkkkkkpPk', 'kPpkrRrkpPk', 'kPpkRmRkpPk', 'kPpkrRrkpPk', 'kPpkkkkkpPk', '.kPpppppPk.', '..kPPPPPk..', '...kkkkk...'],
  };
  // ausgegraute Fassung der Palette (gesperrte Kacheln): Helligkeit gedämpft, Tinte bleibt
  const ICON_PAL_GREY = Object.fromEntries(Object.entries(ICON_PAL).map(([k, col]) => {
    if (k === 'k') return [k, col];
    const n = parseInt(col.slice(1), 16), l = 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
    const v = Math.round(48 + l * 0.42), hex = (x) => x.toString(16).padStart(2, '0');
    return [k, '#' + hex(v) + hex(v - 4) + hex(v + 6)];
  }));
  // Mittelpunkt x/y, s = Einheiten je Symbolpixel (2 = Weltpixel), pal = andere Palette (z. B. ICON_PAL_GREY)
  function icon(c, id, x, y, s = 2, pal = ICON_PAL) {
    const rows = ICONS[id];
    const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const x0 = snap(x - (w * s) / 2), y0 = snap(y - (h * s) / 2);
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.') fill(c, x0 + i * s, y0 + j * s, s, s, pal[r[i]]);
    });
    return w * s;
  }

  function shadow(c, x, w, above) {
    const q = clamp(1 - above / 220, 0.35, 1);
    c.save();
    c.globalAlpha = stepA(0.5 * q);
    pixEllipse(c, x, GROUND_Y + 2, w * q, 5 * q, '#000000');
    c.restore();
  }

  function trailRaw(c, cx, cy, a0, a1, alpha, rgb, rad) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt';
    const al = stepA(alpha, 3);
    c.strokeStyle = `rgba(${rgb},${0.34 * al})`; c.lineWidth = 24;
    c.beginPath(); c.arc(cx, cy, rad, a0, a1); c.stroke();
    c.strokeStyle = `rgba(${rgb},${0.5 * al})`; c.lineWidth = 8;
    c.beginPath(); c.arc(cx, cy, rad + 10, a0 + (a1 - a0) * 0.1, a1); c.stroke();
    c.strokeStyle = `rgba(255,245,225,${0.95 * al})`; c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, rad + 16, a0 + (a1 - a0) * 0.25, a1); c.stroke();
    c.restore();
  }
  function drawTrail(c, cx, cy, a0, a1, alpha, rgb = '255,200,140', rad = 52) {
    if (a1 <= a0 || alpha <= 0) return;
    trailRaw(c, cx, cy, a0, a1, alpha, rgb, rad);
  }

  // Drehwinkel des Wirbels: Klingensturm schneller, Schlachtmühle schwerfälliger (auch für den Schattenbarbaren)
  // Schlachtmühle: nach der Drehphase steht die Axt still (Ausholen, Endschlag)
  const WHIRL_SPIN = { ring: 26, storm: 34, mill: 18, vortex: 20, drill: 42 };
  const whirlSpin = (w) => Math.min(w.t, whirlSpan(w.cfg || WHIRL)) * (WHIRL_SPIN[(w.cfg || WHIRL).style] || 26);
  // Phase des Wirbels: spin | raise (Axt über dem Kopf) | slam (Schlag) | recover (geduckt); ohne Endschlag immer spin
  function millPhase(w) {
    const W = w.cfg || WHIRL, F = W.finisher;
    if (!F || w.t < W.duration * F.raise) return 'spin';
    if (w.t < W.duration * F.at) return 'raise';
    return w.t < W.duration * F.at + 0.08 ? 'slam' : 'recover';
  }

  /* Schlachtmühle (Grakhul): ein schwerer, flach kreisender Axtbogen in voller Reichweite, vorn das Axtblatt,
     am Boden ein glimmender Ring, wie weit sie reicht. R = Trefferradius, trail(c, cx, cy, a0, a1, alpha, rad) zeichnet
     den Bogen (Barbar: Glut, Schattenbarbar: schwarzrot), steel = Farbe des Axtblatts */
  function drawMillRing(c, w, R, t, trail, steel, ground) {
    if (millPhase(w) !== 'spin') return;
    const a = whirlSpin(w), rad = R - 16, tick = Math.floor(t * 18);
    // Bodenring: glimmende Striche in voller Reichweite, an den Rändern aufzüngelnde Glut
    for (const s of [-1, 1]) glow(c, L.fireGlow, s * R, -6, 60, 40, 0.7);
    for (let i = 0; i < 48; i++) {
      if ((i + tick) % 4 === 0) continue;
      const an = (i / 48) * Math.PI * 2;
      box(c, snap(Math.cos(an) * R) - 3, snap(Math.sin(an) * 8) - 2, 6, 3, ground[i % 2]);
    }
    for (const s of [-1, 1]) {
      const fh = 8 + (tick % 3) * 4;
      box(c, snap(s * R) - 2, -fh, 4, fh, ground[0]);
      box(c, snap(s * R) - 1, -fh + 2, 2, fh - 2, '#ffe080');
    }
    c.save();
    c.translate(0, -40); c.scale(1, 0.55);   // flach: die Axt kreist waagerecht um ihn
    trail(c, 0, 0, a - 2.3, a, 1, rad);
    trail(c, 0, 0, a - 1.1, a, 0.55, rad * 0.62);
    c.restore();
    // Axtblatt an der Spitze des Bogens
    const hx = snap(Math.cos(a) * (rad + 8)), hy = snap(-40 + Math.sin(a) * (rad + 8) * 0.55);
    box(c, hx - 10, hy - 12, 20, 24, INK);
    box(c, hx - 8, hy - 10, 16, 20, steel);
    box(c, hx - 8, hy - 10, 4, 20, '#e8e8f0');
  }

  /* Seelensog (Vesh'kar): Geister fallen auf einer Spirale von außen nach innen um ihn, am Boden ein Runenring
     in voller Reichweite. R = Trefferradius, col = [Rune hell, Rune dunkel, Geist, Schleier (r,g,b), Augen] */
  const VORTEX_COL = ['#c890ff', '#6a2ab0', '#f0e0ff', '150,90,230', '#ff3a5a'];
  const VORTEX_SHADE = ['#c8283a', '#5a0a14', '#3a1418', '200,30,50', '#ff3a2a'];   // Schatten des Vesh'kar
  function drawVortex(c, w, R, t, col) {
    const W = w.cfg || WHIRL, q = clamp(w.t / W.duration, 0, 1), a = whirlSpin(w);
    const fade = q > 0.85 ? (1 - q) / 0.15 : Math.min(1, q * 8);
    const tick = Math.floor(t * 12);
    c.save();
    c.globalAlpha *= stepA(fade);
    for (let i = 0; i < 36; i++) {      // Runenring am Boden, er dreht sich langsam gegen den Sog
      if ((i + tick) % 3 === 0) continue;
      const an = (i / 36) * Math.PI * 2 - a * 0.15;
      box(c, snap(Math.cos(an) * R) - 4, snap(Math.sin(an) * 8) - 2, 8, 4, col[i % 2]);
    }
    for (const s of [-1, 1]) {           // Lichtsäulen am Rand der Reichweite
      const fh = 30 + (tick % 3) * 8;
      box(c, snap(s * R) - 2, -fh, 4, fh, col[1]);
      box(c, snap(s * R) - 1, -fh + 4, 2, fh - 4, col[0]);
    }
    if (col === VORTEX_COL) glow(c, L.hexGlow, 0, -44, R * 2.2, 150, 0.8);
    else glow(c, L.redAura, 0, -44, R * 1.6, 110, 0.35);
    for (let i = 0; i < 7; i++) {       // Geister: jeder fällt nach innen und beginnt außen von vorn
      const ph = (q * 2.4 + i / 7) % 1;
      const r = lerp(R, 16, ph * ph);
      const an = a + i * ((Math.PI * 2) / 7) + ph * 2.6;
      const gx = Math.cos(an) * r, gy = -44 + Math.sin(an) * r * 0.42;
      const al = Math.sin(ph * Math.PI);
      c.globalCompositeOperation = 'lighter';
      for (let k = 4; k >= 1; k--) {   // Schleier hinter dem Kopf
        const an2 = an - k * 0.18, r2 = Math.min(R, r + k * 8);
        c.fillStyle = `rgba(${col[3]},${(0.6 - k * 0.12) * al})`;
        c.fillRect(snap(Math.cos(an2) * r2) - 5, snap(-44 + Math.sin(an2) * r2 * 0.42) - 4, 10, 8);
      }
      c.globalCompositeOperation = 'source-over';
      if (al < 0.2) continue;
      const X = snap(gx), Y = snap(gy);
      box(c, X - 7, Y - 7, 14, 14, INK);   // Geisterschädel
      box(c, X - 5, Y - 5, 10, 8, col[2]);
      box(c, X - 3, Y + 3, 6, 2, col[2]);
      box(c, X - 4, Y - 2, 3, 3, col[4]); box(c, X + 1, Y - 2, 3, 3, col[4]);
      box(c, X - 3, Y + 3, 2, 2, INK); box(c, X + 1, Y + 3, 2, 2, INK);
    }
    c.restore();
  }

  /* Reißwirbel (Rhazka): ein waagerechter Klingenkreisel – vorn eng, hinten weit –, dahinter Fahrtlinien, solange
     sie bohrt. col = [Klinge hell, Klinge dunkel, Fahrtlinie (r,g,b)], aura = Leuchten */
  const DRILL_COL = ['#f4f8ff', '#7aa8e0', '150,200,255'];
  const DRILL_SHADE = ['#ff8a8a', '#8a1a2a', '200,30,50'];   // Schatten der Rhazka
  function drawDrill(c, w, t, col, aura) {
    const W = w.cfg || WHIRL, q = clamp(w.t / W.duration, 0, 1), a = whirlSpin(w);
    const fade = q > 0.85 ? (1 - q) / 0.15 : Math.min(1, q * 8);
    const tick = Math.floor(t * 30);
    c.save();
    c.globalAlpha *= stepA(fade);
    glow(c, aura, 0, -44, 170, 120, 0.6);
    if (!w.stop) {          // Fahrtlinien hinter ihr
      for (let i = 0; i < 6; i++) {
        const y = -86 + i * 15 + ((i * 3 + tick) % 4), len = 26 + ((i * 53 + tick * 7) % 46);
        box(c, -34 - len, y, len, 2, `rgba(${col[2]},${0.25 + 0.1 * (i % 3)})`);
      }
    }
    for (let k = 3; k >= 0; k--) {   // vier Klingenringe, hinten weit, vorn eng
      const cx = 22 - k * 13, R = 22 + k * 8;
      for (let i = 0; i < 5; i++) {
        const an = a * (1 + k * 0.08) + i * ((Math.PI * 2) / 5) + k * 0.6;
        const depth = Math.cos(an);
        if (depth < -0.3) continue;                    // hinter ihr verdeckt
        const y = -44 + Math.sin(an) * R;
        box(c, snap(cx + depth * 3) - 4, snap(y) - 2, 9, 4, INK);
        box(c, snap(cx + depth * 3) - 3, snap(y) - 1, 7, 2, depth > 0.5 ? col[0] : col[1]);
      }
    }
    c.restore();
  }

  // Blutung (Rhazka): ein pulsierender Blutstropfen über dem Kopf – bleibt im Nebel und bei Schattenhaft sichtbar
  function drawBleedDrop(c, x, y, t) {
    const X = snap(x), Y = snap(y + Math.round(Math.sin(t * 5) * 1.5));
    box(c, X - 1, Y - 6, 2, 2, INK);
    box(c, X - 3, Y - 4, 6, 3, INK);
    box(c, X - 4, Y - 1, 8, 5, INK);
    box(c, X - 3, Y + 4, 6, 2, INK);
    box(c, X - 1, Y - 4, 2, 2, '#e0303a');
    box(c, X - 2, Y - 2, 4, 2, '#e0303a');
    box(c, X - 3, Y, 6, 4, '#b01822');
    box(c, X - 2, Y, 2, 2, '#ff8a8a');
    if (Math.floor(t * 4) % 3 === 0) box(c, X - 1, Y + 7, 2, 3, '#b01822');   // ein Tropfen fällt
  }

  // Fluchmale: Runen über dem Kopf (je Mal eine Raute mit Kreuz); pop = gerade gesetzt (blitzt größer auf)
  function drawHexMarks(c, x, y, h, t, col = ['#e0b0ff', '#8a3ae0']) {
    if (!h || h.n <= 0) return;
    const n = h.n, fade = h.t < 0.8 && Math.floor(t * 10) % 2 ? 0.45 : 1;
    c.save();
    c.globalAlpha *= stepA(fade);
    for (let i = 0; i < n; i++) {
      const X = snap(x + (i - (n - 1) / 2) * 12), Y = snap(y + Math.round(Math.sin(t * 4 + i) * 1.5));
      const big = i === n - 1 && h.pop > 0 ? 2 : 0;
      glow(c, L.hexGlow, X, Y, 26 + big * 6, 26 + big * 6, 0.55);
      box(c, X - 1, Y - 5 - big, 2, 10 + big * 2, INK);
      box(c, X - 4 - big, Y - 1, 8 + big * 2, 2, INK);
      box(c, X - 3, Y - 3, 6, 6, INK);
      box(c, X - 2, Y - 2, 4, 4, col[1]);
      box(c, X - 1, Y - 4 - big, 2, 8 + big * 2, col[0]);
      box(c, X - 3 - big, Y, 6 + big * 2, 1, col[0]);
    }
    c.restore();
  }

  /* ---------------- der Barbar ---------------- */
  function playerPose(p, t) {
    const P = {
      arm: 1.0, sword: -0.55, back: [-9, -42],
      legA: 0.05, legB: -0.05, bendA: 0.12, bendB: 0.12,
      lean: 0, kick: 0, trail: null, trailA: 0, block: false, whirl: false,
      bob: Math.sin(t * 3) * 1.2,
    };
    if (p.dead) { P.arm = 1.4; P.sword = 1.2; P.bob = 0; return P; }

    if (p.onGround && Math.abs(p.vx) > 1 && !p.attack) {
      const s = Math.sin(p.runPhase);
      P.legA = s * 0.65; P.legB = -s * 0.65;
      P.bendA = 0.15 + Math.max(0, -P.legA) * 1.1;
      P.bendB = 0.15 + Math.max(0, -P.legB) * 1.1;
      P.bob = -Math.abs(Math.cos(p.runPhase)) * 2.5;
      P.lean = 0.07;
      P.back = [-9 - s * 8, -42];
    }
    if (!p.onGround) {
      P.legA = 0.7; P.bendA = 1.2; P.legB = -0.2; P.bendB = 0.6;
      P.arm = 0.2; P.sword = -0.9; P.back = [-16, -56];
    }

    if (p.dodge) {
      P.bob = 0;   // Rolle: keine Spur, kein Blockschild
    } else if (p.whirl) {
      const a = whirlSpin(p.whirl), ph = millPhase(p.whirl);
      if (ph === 'spin') { P.arm = a; P.sword = a; P.whirl = true; P.back = [-24, -58]; P.lean = 0; }
      else if (ph === 'raise') { P.arm = -2.3; P.sword = -2.1; P.lean = -0.1; P.back = [-14, -50]; }   // Axt über dem Kopf
      else {                                                                                                  // Endschlag nach unten
        P.arm = 1.25; P.sword = 1.15; P.lean = 0.18; P.back = [-14, -50];
        if (ph === 'slam') { P.trail = [-2.2, 1.2]; P.trailA = 1; }
      }
    } else if (p.attack) {
      const a = p.attack, c = a.cfg, tt = a.t;
      if (a.type === 'slash') {
        if (tt < c.windup) {
          const q = easeOut(tt / c.windup);
          P.arm = lerp(1.0, -2.3, q); P.sword = lerp(-0.55, -2.1, q); P.lean = -0.08 * q;
        } else if (tt < c.windup + c.active) {
          let q = (tt - c.windup) / c.active;
          if (c.cuts > 1) q = (q * c.cuts) % 1;   // Doppelschnitt: jeder Schnitt ein eigener Bogen
          P.arm = lerp(-2.3, 1.25, q); P.sword = lerp(-2.1, 1.15, q); P.lean = 0.14;
          P.trail = [-2.2, (P.arm + P.sword) / 2]; P.trailA = 1;
        } else {
          const q = Math.min(1, (tt - c.windup - c.active) / c.recovery);
          P.arm = lerp(1.25, 1.0, q); P.sword = lerp(1.15, -0.55, easeOut(q)); P.lean = 0.14 * (1 - q);
          if (q < 0.4) { P.trail = [lerp(-2.2, 1.2, q / 0.4), 1.2]; P.trailA = 1 - q / 0.4; }
        }
        P.back = [-14, -50];
      } else {
        let q;
        if (tt < c.windup) q = (tt / c.windup) * 0.6;
        else if (tt < c.windup + c.active) q = 1;
        else q = Math.max(0, 1 - (tt - c.windup - c.active) / c.recovery);
        P.kick = q; P.arm = 0.5; P.sword = -1.1; P.lean = -0.18 * q; P.back = [-18, -54];
        P.legB = -0.12; P.bendB = 0.1;
      }
    } else if (p.blocking) {
      P.arm = 0.15; P.sword = -1.45; P.block = true; P.lean = -0.04;
    } else if (p.hurtT > 0) {
      P.arm = -0.6; P.sword = -1.7; P.lean = -0.22; P.back = [-18, -60];
    }
    return P;
  }

  /* ---------------- Barbar als Pixel-Sprite ---------------- */
  // Rollbild nach Fortschritt q (0..1): Hechtsprung, drei Drehstufen, Aufstehen
  function rollFrame(q) {
    if (q < 0.15) return 'roll0';
    if (q < 0.85) return 'roll' + (1 + Math.min(2, Math.floor(((q - 0.15) / 0.7) * 3)));
    return 'crouch';
  }

  // Erdspalter: ausholen im Schweben, Waffe voran im Sturz, geduckt nach dem Aufprall
  const smashFrame = (phase) => (phase === 'hang' ? 'slashWind' : phase === 'fall' ? 'slashHit' : 'crouch');

  // welches Bild zeigt der Barbar gerade?
  function playerFrame(p, t) {
    if (p.dead) return p.deadT < 0.35 ? 'dieFall' : 'dieLie';
    if (p.dodge) return rollFrame(p.dodge.t / DODGE.dur);
    if (p.smash) return smashFrame(p.smash.phase);
    if (p.whirl) {
      const ph = millPhase(p.whirl);   // Schlachtmühle: Ausholen, Schlag und Ducken wie beim Erdspalter
      if (ph === 'raise') return 'slashWind';
      if (ph === 'slam') return 'slashHit';
      if (ph === 'recover') return 'crouch';
      const a = ((whirlSpin(p.whirl) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return 'whirl' + (Math.floor(a / (Math.PI / 2) + 0.5) % 4);
    }
    if (p.attack) {
      const a = p.attack, c = a.cfg, tt = a.t;
      if (a.type === 'slash') {
        if (tt < c.windup) return 'slashWind';
        if (tt < c.windup + c.active) return c.cuts > 1 && a.cut > 0 ? 'slashFollow' : 'slashHit';   // Doppelschnitt: die hintere Klaue folgt
        if (tt < c.windup + c.active + c.recovery * 0.55) return 'slashFollow';
        return 'idle0';
      }
      if (tt < c.windup) return 'kickWind';
      if (tt < c.windup + c.active + c.recovery * 0.5) return 'kickHit';
      return 'kickWind';
    }
    if (p.blocking) return 'block';
    if (p.hurtT > 0) return 'hurt';
    // Doppelsprung: Salto aus den drei Drehstufen der Rolle
    if (!p.onGround && p.flipT > 0) return 'roll' + (1 + Math.min(2, Math.floor((1 - p.flipT / SMASH.flip) * 3)));
    if (!p.onGround) return p.vy < 0 ? 'jumpUp' : 'fall';
    if (p.crouching) return 'crouch';
    if (Math.abs(p.vx) > 1) {
      const ph = ((p.runPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return 'run' + (Math.floor((ph / (Math.PI * 2)) * 6) % 6);
    }
    return Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0';
  }

  // Leuchteffekte um den Barbaren (Schwertspur, Wirbelring, Blockschild)
  function drawPlayerFx(c, p, t) {
    if (p.dead) return;
    const P = playerPose(p, t);
    c.save();
    c.translate(snap(p.x), snap(p.y));
    c.scale(p.facing, 1);
    if (p.whirl && p.whirl.cfg.style === 'mill') {
      // Schlachtmühle: Ring in voller Reichweite; beim Ausholen glüht die Axt über dem Kopf
      drawMillRing(c, p.whirl, p.whirlRadius, t, (c2, x, y, a0, a1, al, r) => drawTrail(c2, x, y, a0, a1, al, '255,120,60', r), '#a8a8b8', ['#ff7a2a', '#c83a14']);
      if (millPhase(p.whirl) === 'raise') glow(c, L.fireGlow, 12, -100, 70, 70, 0.6 + 0.4 * (Math.floor(t * 16) % 2));
    } else if (p.whirl && p.whirl.cfg.style === 'vortex') {
      drawVortex(c, p.whirl, p.whirlRadius, t, VORTEX_COL);   // Seelensog: Geisterstrudel in voller Reichweite
    } else if (p.whirl && p.whirl.cfg.style === 'drill') {
      drawDrill(c, p.whirl, t, DRILL_COL, L.clawGlow);        // Reißwirbel: Klingenkreisel in Bohrrichtung
    } else if (P.whirl) {
      // Ring wächst mit der Reichweite des Wirbels (Sturmwirbel)
      const W = p.whirl.cfg, a = whirlSpin(p.whirl), rad = 62 * (p.whirlRadius / WHIRL.radius);
      if (W.style === 'storm') {      // Klingensturm: drei schnelle, schmale Klingenbögen
        for (let i = 0; i < 3; i++) drawTrail(c, 0, -42, a + i * 2.09 - 1.6, a + i * 2.09, 0.9, '255,220,160', rad);
      } else {
        drawTrail(c, 0, -42, a - 2.4, a, 1, '255,190,110', rad);
        drawTrail(c, 0, -42, a + Math.PI - 2.4, a + Math.PI, 0.8, '255,190,110', rad);
      }
    }
    const pa = p.attack;
    if (pa && pa.lunge && P.trail) {
      // Ausfallstich (Klingenkette): gerader Stich statt Bogen
      const reach = p.w / 2 + pa.cfg.reach, q = clamp((pa.t - pa.cfg.windup) / pa.cfg.active, 0, 1);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(255,230,180,${0.75 * P.trailA})`;
      c.fillRect(8, -52, snap(reach * (0.4 + 0.6 * q)), 4);
      c.fillStyle = `rgba(255,255,255,${0.9 * P.trailA})`;
      c.fillRect(8, -51, snap(reach * (0.4 + 0.6 * q)), 2);
      c.globalCompositeOperation = 'source-over';
    } else if (P.trail) {
      // Riposte: weiß glühende, weitere Spur
      if (pa && pa.riposte) drawTrail(c, 10, -60, P.trail[0], P.trail[1], P.trailA, '255,255,255', p.def.trail.rad + 10);
      else if (pa && pa.cfg.cuts > 1) {
        // Krallen: drei parallele Risse; der zweite Schnitt (hintere Klaue) tiefer und flacher
        const lo = pa.cut > 0, cy = lo ? -48 : -60, d = lo ? 0.5 : 0;
        for (let k = 0; k < 3; k++) drawTrail(c, 10, cy, P.trail[0] + d, P.trail[1] + d * 0.5, P.trailA * (1 - k * 0.25), p.def.trail.rgb, p.def.trail.rad - k * 7);
      } else drawTrail(c, 10, -60, P.trail[0], P.trail[1], P.trailA, p.def.trail.rgb, p.def.trail.rad);
    }
    // Riposte bereit: die Klinge blitzt weiß auf
    if (p.riposteT > 0 && !pa) {
      c.globalCompositeOperation = 'lighter';
      glow(c, L.aura, 14, -66, 30, 30, 0.5 + 0.5 * (Math.floor(t * 14) % 2));
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.fillRect(12, -70, 4, 4);
      c.globalCompositeOperation = 'source-over';
    }
    if (P.block) {
      const pf = p.perfectFlash > 0, bf = p.blockFlash > 0;
      const rgb = pf ? '255,255,255' : '130,175,255';
      const a = pf ? 1 : bf ? 0.8 : (Math.floor(t * 8) % 2 ? 0.45 : 0.32);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(${rgb},${a * 0.2})`;
      c.beginPath(); c.moveTo(4, -46); c.arc(4, -46, 40, -1.2, 1.2); c.closePath(); c.fill();
      c.strokeStyle = `rgba(${rgb},${a})`; c.lineWidth = pf ? 6 : 4;
      c.beginPath(); c.arc(4, -46, 40, -1.2, 1.2); c.stroke();
    }
    c.restore();
  }

  function drawPlayerSprite(c, p, t) {
    const full = p.energy >= ENERGY.max && !p.dead;
    if (full) glow(c, L[p.def.aura || 'aura'], p.x, p.y - 42, 152, 152, 0.7 + 0.3 * Math.sin(t * 8));
    if (p.dodge) {
      // Nachbilder der Rolle, älteste am blassesten
      const tr0 = p.dodge.trail;
      tr0.forEach((gh, i) => {
        const s = Sprites.get(p.def.sprite, rollFrame(gh.q), { flip: p.dodge.dir < 0, pal: Mastery.spritePal(p.hero, full) });
        drawSpriteDissolve(c, s, gh.x, gh.y, 0.18 + 0.12 * i);
      });
    }
    if (p.smash && p.smash.phase === 'fall') {
      // Nachbilder des Sturzes und eine Glutbahn darüber
      const s = Sprites.get(p.def.sprite, 'slashHit', { flip: p.facing < 0, pal: Mastery.spritePal(p.hero, true) });
      p.smash.trail.forEach((gh, i) => drawSpriteDissolve(c, s, gh.x, gh.y, 0.12 + 0.1 * i));
      c.save();
      c.globalCompositeOperation = 'lighter';
      if (p.smash.dive) {
        // Raubvogelsturz: schräge Bahn zurück zum Absprung
        const k = -Math.sign(p.smash.vx || p.facing);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) box(c, snap(p.x + k * (j * 9 + i * 4)), snap(p.y - 50 - j * 14 - i * 5), 3, 3, `rgba(${150 - i * 30},${200 - i * 30},255,${(0.5 - i * 0.12) * (1 - j / 8)})`);
      } else for (let i = 0; i < 3; i++) {
        const h = 90 + i * 30;
        box(c, p.x - 10 + i * 8, snap(p.y - 60 - h), 2, h, p.smashCfg.ward ? `rgba(${200 - i * 30},${120 - i * 30},255,${0.5 - i * 0.12})` : `rgba(255,${200 - i * 40},${120 - i * 30},${0.5 - i * 0.12})`);
      }
      c.restore();
    }
    // Raubvogelsturz: der Landepunkt als Schatten mit Fadenkreuz am Boden
    if (p.smash && p.smash.dive && p.smash.phase !== 'land') {
      const lx = p.smash.landX, bl = Math.floor(t * 12) % 2;
      pixEllipse(c, lx, GROUND_Y + 1, 22, 4, 'rgba(0,0,0,0.5)');
      box(c, lx - 14, GROUND_Y - 1, 10, 2, bl ? '#ff5a4a' : '#a8d8ff');
      box(c, lx + 4, GROUND_Y - 1, 10, 2, bl ? '#ff5a4a' : '#a8d8ff');
      box(c, lx - 1, GROUND_Y - 9, 2, 6, bl ? '#ff5a4a' : '#a8d8ff');
    }
    figs(true);
    drawSpriteAt(c, Sprites.get(p.def.sprite, playerFrame(p, t), { flip: p.facing < 0, pal: Mastery.spritePal(p.hero, full) }), p.x, p.y);
    figs(false);
    drawPlayerFx(c, p, t);
    if (p.slowT > 0 && !p.dead) drawWeb(c, p, t);
    if (p.shade && !p.dead) drawHexMarks(c, p.x, p.y - 104, p.shade, t, ['#ff8aa8', '#8a1a3a']);   // Schattenfluch
  }

  // Netz der Riesenspinne klebt am Barbaren: weiße Fäden kreuz und quer
  function drawWeb(c, p, t) {
    const a = Math.min(1, p.slowT * 2);
    const top = p.y - p.bodyH;
    c.save();
    c.globalAlpha *= stepA(a * 0.85);
    const col = '#e8e8f0', dim = '#a8a8b8';
    for (let i = 0; i < 4; i++) {
      const y = top + 10 + i * (p.bodyH - 16) / 3;
      box(c, p.x - 22, snap(y), 44, 2, i % 2 ? dim : col);
    }
    box(c, p.x - 14, top + 4, 2, p.bodyH - 8, col);
    box(c, p.x + 12, top + 6, 2, p.bodyH - 10, dim);
    box(c, p.x - 2, top + 2, 2, p.bodyH - 4, Math.floor(t * 6) % 2 ? col : dim);
    c.restore();
  }

  /* ---------------- Gegner ---------------- */
  function windupK(e) { return e.state === 'windup' ? clamp(1 - e.t / (e.windupDur || e.T.windup), 0, 1) : 0; }

  // Bildname nach Kampfrolle (alle Typen einer Rolle haben dieselben Bildnamen)
  function enemyFrame(e) {
    const q = windupK(e), role = e.T.role;
    switch (e.state) {
      case 'windup':
        if (role === 'ranged') return 'draw' + Math.min(2, Math.floor(q * 3));
        if (role === 'heavy') return q < 0.35 ? 'windup0' : 'windup1';
        return 'windup';
      case 'attack':
        // Trommelwirbel (Kriegstrommler): der Schlägel fällt auf den Schlag und hebt sich wieder
        if (e.special === 'drum') return e.drumAt - e.t < 0.18 ? 'attack' : 'windup1';
        return role === 'ranged' ? 'shoot' : 'attack';
      case 'recover':
        if (role !== 'ranged') return 'recover';
        if (e.t > e.T.recover - 0.3) return 'shoot';
        break;
      case 'stagger': return 'stagger';
      // Eigenheiten (js/traits.js) nutzen die vorhandenen Bilder
      case 'roar': return role === 'heavy' ? 'windup1' : 'windup';
      case 'charge': return 'walk' + (Math.floor(e.animT * e.T.walkFps * 3) % 4);
      case 'burrow': return 'stagger';
      case 'emerge': return 'windup';
      // Frostpass, Knochenwüste: Flug der Harpyie, festgefroren, Ausbruch, Blendschild, Knochenhaufen
      case 'rise': case 'soar': return 'walk' + (Math.floor(e.animT * e.T.walkFps) % 4);
      case 'dive': return 'windup';
      case 'swoop': return 'attack';
      case 'rooted': return 'walk0';
      case 'erupt': return 'windup';
      case 'glare': return 'walk0';
      case 'bones': return 'stagger';
      // Drachenhort, Sternenturm: Flucht des Draklings, Drachenruf, Blinzeln (unsichtbar)
      case 'flee': case 'rout': return 'walk' + (Math.floor(e.animT * e.T.walkFps * 1.6) % 4);   // führungslose Leibwache (js/captains.js)
      case 'dragoncall': return 'windup';
      case 'blink': return 'windup';
      case 'feed': return 'stagger';      // Leichenfresser kauert über den Überresten
      case 'offer': return 'windup';      // Opferruf
      case 'kneel': return 'stagger';     // Blutpilger kniet vor dem Götzen
      // Zerbrochene Reiche: Rudelheulen, Barrikade aufstellen, Blähbauch, davonrollen
      case 'howl': return 'windup';
      case 'plant': return 'windup';
      case 'bloat': return Math.floor(e.animT * 4) % 2 ? 'windup0' : 'walk' + (Math.floor(e.animT * e.T.walkFps) % 4);
      case 'roll': return 'stagger';
      // Wrackküste, Feld der Gefallenen: im Panzer, auf dem Rücken, Würgegriff, Letzter Ansturm
      case 'shell': return 'stagger';
      case 'flipped': return 'stagger';
      case 'grip': return role === 'heavy' ? 'attack' : 'windup';
      case 'laststand': return e.standWarn > 0 ? 'windup' : 'walk' + (Math.floor(e.animT * e.T.walkFps * 2) % 4);   // erst aufbäumen, dann stürmen
      // Gedränge (updateJostle in js/entities.js): Ducken, dann die Sprungpose; das Schwergewicht holt zum Stoß aus
      case 'vault': return e.vault && e.vault.air ? 'attack' : 'windup';
      case 'shove': return 'windup1';
    }
    if (Math.abs(e.vx) > 5) return 'walk' + (Math.floor(e.animT * e.T.walkFps) % 4);
    return 'walk0';
  }

  // Leuchtspuren der Gegner-Angriffe (Größe folgt der Figur)
  function drawEnemyFx(c, e) {
    const role = e.T.role;
    if (e.state !== 'attack' || (role !== 'guard' && role !== 'heavy')) return;
    c.save();
    c.translate(snap(e.x), snap(e.y));
    c.scale(e.facing, 1);
    if (role === 'guard') {
      const k = e.h / 78;
      drawTrail(c, -6 * k, -46 * k, -2.4, 0.6, 0.7, e.T.trail, 34 * k);
    } else {
      const k = e.h / 104;
      const aa = lerp(-2.2, 1.0, clamp(1 - e.t / e.T.active, 0, 1));
      drawTrail(c, 26 * k, -86 * k, -2.2, aa, 0.9, e.unblockable ? '255,60,40' : e.T.trail, 60 * k);
    }
    c.restore();
  }

  // Sandhügel über einem eingegrabenen Sandkriecher (wandert mit ihm)
  function sandMound(c, x, w, h, t) {
    pixEllipse(c, x, GROUND_Y + 2, w + 2, h + 2, INK);
    pixEllipse(c, x, GROUND_Y + 2, w, h, '#8a6a40');
    pixEllipse(c, x - w * 0.2, GROUND_Y - h * 0.3, w * 0.6, h * 0.5, '#c8a070');
    if (Math.floor(t * 8) % 2) box(c, snap(x + w * 0.3), GROUND_Y - h, 2, 2, '#e0c090');
  }
  // zerfallener Knochenkoloss: Knochenhaufen, obenauf der Schädel (klappert vor dem Zusammensetzen)
  function drawBonePile(c, e, t) {
    const x = snap(e.x), rattle = e.t < 0.8 ? Math.round(Math.sin(t * 40) * 2) : 0;
    shadow(c, e.x, e.w * 0.6, 0);
    pixEllipse(c, x, GROUND_Y - 8, e.w * 0.55, 14, INK);
    pixEllipse(c, x, GROUND_Y - 8, e.w * 0.52, 12, '#8a7e66');
    pixEllipse(c, x - 6, GROUND_Y - 14, e.w * 0.32, 8, '#b8ac90');
    for (const [dx, dy, w, a] of [[-22, -10, 26, 0.4], [10, -16, 22, -0.5], [-4, -6, 30, 0.1], [20, -8, 18, 0.7], [-14, -20, 16, -0.2]]) {
      c.save(); c.translate(x + dx, GROUND_Y + dy); c.rotate(a);
      box(c, -w / 2, -2, w, 4, INK); box(c, -w / 2 + 1, -1, w - 2, 2, '#e8e0c8');
      c.restore();
    }
    const sx = x + e.facing * 8 + rattle, sy = GROUND_Y - 34;
    pixEllipse(c, sx, sy, 12, 11, INK); pixEllipse(c, sx, sy, 11, 10, '#e8e0c8'); pixEllipse(c, sx - 3, sy - 3, 5, 4, '#fff8e8');
    box(c, sx - 6, sy - 2, 4, 4, '#2a1e14'); box(c, sx + 2, sy - 2, 4, 4, '#2a1e14');
    if (e.t < 0.8) { box(c, sx - 5, sy - 1, 2, 2, '#ff6a2a'); box(c, sx + 3, sy - 1, 2, 2, '#ff6a2a'); }
    box(c, sx - 5, sy + 6, 10, 2, INK);
  }

  // Leerenpirscher mitten im Blinzeln: violettes Flackern am Zielort (verschärft zuerst an der Finte)
  function drawBlink(c, e, t) {
    const x = e.blinkX, on = Math.floor(t * 16) % 2;
    glow(c, L.arcaneGlow, x, GROUND_Y - e.h / 2, e.w * 2.4, e.h * 1.8, on ? 0.9 : 0.5);
    outlineRing(c, x, GROUND_Y, 26, on ? '#e0c8ff' : '#8a5ad8', null, !!on);
    for (let i = 0; i < 4; i++) {
      const y = snap(GROUND_Y - 10 - ((i * 17 + t * 90) % e.h));
      box(c, snap(x - e.w / 2 + ((i * 13) % e.w)), y, 2, 6, i % 2 ? '#c08aff' : '#ffffff');
    }
  }

  // Champion-Hauptmann (js/captains.js): Kriegsbanner an einer Stange hinter der Schulter, im Wind flatternd.
  // Anker am Körper des 1,2-Bilds (e.w, e.h); die Fahne weht nach hinten (entgegen der Blickrichtung)
  function drawCaptainBanner(c, e, t) {
    const f = e.facing || 1, k = e.scale;
    const px = snap(e.x - f * e.w * 0.3), top = snap(e.y - e.h - 26 * k), foot = snap(e.y - e.h * 0.4);
    box(c, px - 2, top - 2, 4, foot - top + 2, INK);
    box(c, px, top, 2, foot - top, '#6a4a2a');
    box(c, px - 2, top - 4, 6, 4, '#ffd34a');                 // goldene Spitze
    const cols = 12, fh = 18 * k;
    for (let i = 0; i < cols; i++) {
      const u = (i + 1) * 2, wave = Math.round(Math.sin(t * 7 - i * 0.7) * (1 + i * 0.12));
      const x = f > 0 ? px - u : px + u, yy = top + 2 + wave * 2, h = fh - Math.floor(i / 4) * 2;
      box(c, x - 1, yy - 2, 3, h + 4, INK);
      box(c, x, yy, 2, h, i % 4 === 1 ? '#a01420' : '#8a0a14');
      box(c, x, yy, 2, 2, '#ffd34a');                          // goldener Saum oben
      if (i >= 3 && i <= 5) box(c, x, yy + snap(h / 2) - 2, 2, 4, '#ffd34a');   // Zeichen in der Mitte
    }
  }

  // durch ein Portal gekommen (enemyPortal in js/entities.js): beim Erscheinen wächst das Bild aus der Tiefe nach vorn
  function foeFar(e) {
    if (e.state !== 'spawn' || !e.fromDepth) return null;
    return e.airSpawn ? depthAt(e.spawnAlpha, e.x, e.y - e.h / 2, DEPTH.foe, 0) : depthAt(e.spawnAlpha, e.x, GROUND_Y, DEPTH.foe);   // Harpyie: Portal in der Luft
  }
  function drawEnemy(c, e, t) {
    if (e.duelist) { drawShadow(c, e, t); return; }   // Schattenbarbar: Bilder des Barbaren
    // Moorleiche abgetaucht: nur ein dunkler, wandernder Fleck im Boden (Blasen sind Partikel)
    if (e.state === 'submerged') {
      if (e.type === 'dunestalker') { sandMound(c, e.x, e.w * 0.55, 6, t); return; }   // Sandkriecher: ein wandernder Hügel
      pixEllipse(c, e.x, GROUND_Y + 2, e.w * 0.6, 5, 'rgba(10,20,14,0.55)');
      return;
    }
    if (e.state === 'erupt' && e.type === 'dunestalker') sandMound(c, e.x, e.w * 0.7, 6 + 8 * clamp(1 - e.t / SANDLEAP.warn, 0, 1), t);
    // Gipfelharpyie: der Schatten am Boden markiert das Ziel des Sturzes
    if (e.state === 'dive' && e.diveX !== undefined) outlineRing(c, e.diveX, GROUND_Y, 30, '#ffb35a', clamp(1 - e.t / HARPY.warn, 0, 1), !!(Math.floor(t * 12) % 2));
    // Knochenkoloss als Haufen: Knochen mit dem Schädel obenauf (der Schädel klappert, kurz bevor er sich zusammensetzt)
    if (e.state === 'bones') { drawBonePile(c, e, t); return; }
    // Leerenpirscher blinzelt: fort – nur das violette Flackern am Zielort
    if (e.state === 'blink') { drawBlink(c, e, t); return; }
    if (e.affixes && e.state !== 'spawn') drawAffixGround(c, e, t);   // Bodenring, Gebieter-Ring, Glutwurf-Ziel (unter dem Schatten)
    shadow(c, e.x, e.w * 0.6, GROUND_Y - e.y);
    const red = (e.unblockable && (e.state === 'windup' || e.state === 'attack' || e.state === 'charge')) || e.state === 'laststand';
    if ((e.rageT > 0 || e.wrath) && !red) {     // Kriegsschrei, Zorn der Schwergewichte: rötlicher Schein
      const rad = e.h * 0.75;
      glow(c, L.redAura, e.x, e.y - e.h / 2, rad * 2, rad * 2, (0.25 + 0.1 * Math.sin(t * 10)) * e.spawnAlpha);
    }
    if (e.state === 'bloat' || e.state === 'roll') {   // Seuchenkoloss bläht sich: pulsierender grüner Schein
      const rad = e.h * (0.8 + 0.12 * Math.sin(t * 14));
      glow(c, L.blightGlow, e.x, e.y - e.h / 2, rad * 2.4, rad * 2.4, 0.7 + 0.2 * Math.sin(t * 14));
    }
    if (e.state === 'roar' || e.state === 'howl') {   // Ringe des Brüllens bzw. des Rudelheulens (fahl)
      const q = (t * 2.5) % 1;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = e.state === 'howl' ? `rgba(190,210,255,${(1 - q) * 0.6})` : `rgba(255,70,50,${(1 - q) * 0.6})`;
      c.lineWidth = 4;
      c.beginPath(); c.ellipse(snap(e.x), snap(e.y - e.h * 0.6), 30 + q * 90, 20 + q * 60, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    const veil = veilAlpha(e);       // Schattenhaft (Affix): fast unsichtbar, Schein inklusive
    if (e.elite || red) {
      const pulse = 0.7 + 0.3 * Math.sin(t * (red ? 20 : 5));
      const rad = e.h * 0.85, a = pulse * e.spawnAlpha * veil;
      if (red || !e.affixes) glow(c, red ? L.redAura : L.eliteAura, e.x, e.y - e.h / 2, rad * 2, rad * 2, a);
      else {
        // Affix-Schein; bei zwei Affixen wechselt er langsam zwischen beiden Farben
        const k = e.affixes.length > 1 ? 0.5 + 0.5 * Math.sin(t * 1.4 + e.animT) : 1;
        glow(c, L.affixGlow[e.affixes[0]], e.x, e.y - e.h / 2, rad * 2, rad * 2, a * k);
        if (k < 1) glow(c, L.affixGlow[e.affixes[1]], e.x, e.y - e.h / 2, rad * 2, rad * 2, a * (1 - k));
      }
    }
    const soul = soulOf(e.type);
    if (soul !== e.type && !e.bounty) {   // Baals Traum: schwacher Schimmer der fremden Seele
      const rad = e.h * 0.8;
      glow(c, L.soulGlow[biomeOfType(soul).id], e.x, e.y - e.h / 2, rad * 2, rad * 2, (0.35 + 0.15 * Math.sin(t * 2.2 + e.animT)) * e.spawnAlpha * veil);
    }
    if (e.bounty) {          // Kopfgeld-Ziel: goldener Schein
      const rad = e.h * 0.9;
      glow(c, L.bountyAura, e.x, e.y - e.h / 2, rad * 2, rad * 2, (0.75 + 0.25 * Math.sin(t * 8)) * e.spawnAlpha);
    }
    let pal = e.ashen ? 'ash' : e.elite || e.wraith ? 'elite' : 'normal';   // Goldgeist: in Gold
    if (red && Math.floor(t * 12) % 2 === 0) pal = e.elite ? 'eliteRage' : 'rage';
    const o = { flip: e.facing < 0, pal, white: e.flash > 0 };
    const layers = [Sprites.get(e.type, enemyFrame(e), o)];
    if (e.T.shieldSprite && !e.pilgrim) {   // Blutpilger des Götzen tragen keinen Schild
      // Schild vorn; beim Angriff zur Seite genommen und hinter dem Körper
      const busy = e.state === 'windup' || e.state === 'attack' || e.state === 'recover';
      const sh = Sprites.get(e.T.shieldSprite, e.shieldBroken > 0 ? 'broken' : busy ? 'aside' : 'up', o);
      if (busy && e.shieldBroken <= 0) layers.unshift(sh); else layers.push(sh);
    }
    // Aschegänger: halb durchscheinend (Bayer-Muster wie beim Erscheinen)
    const alpha = e.spawnAlpha * (e.ashen ? 0.8 : e.wraith ? 0.75 : e.incorporeal ? 0.5 : 1) * veil;   // körperlos: halb durchscheinend
    // Schlickkrabbe auf dem Rücken: kopfüber gezeichnet
    const upside = e.state === 'flipped';
    if (upside) { c.save(); c.translate(0, snap(2 * (e.y - e.h / 2))); c.scale(1, -1); }
    if (e.captain && e.state !== 'spawn') drawCaptainBanner(c, e, t);   // Kriegsbanner hinter dem Hauptmann
    figs(veil >= 0.5);               // wer im Schatten verborgen ist, bleibt der Figurenebene fern
    for (const s of layers) {
      if (alpha < 1) drawSpriteDissolve(c, s, e.x, e.y, alpha, e.scale);
      else if (e.scale !== 1) drawSpriteXf(c, s, e.x, e.y, 0, e.scale);   // Hauptmann: größer, um den Bodenpunkt
      else drawSpriteAt(c, s, e.x, e.y);
    }
    figs(false);
    if (upside) c.restore();
    if (e.state === 'shell') {   // im Panzer: harter Glanz
      glow(c, L.steelGlow, e.x, e.y - e.h / 2, e.w * 1.6, e.h * 1.6, 0.35 + 0.15 * Math.sin(t * 12));
    }
    if (e.state === 'rooted') {  // Frostwächter festgefroren: Eis kriecht den Schild hinauf
      const sx = snap(e.x + e.facing * e.w * 0.42);
      glow(c, L.frostGlow, sx, e.y - 30, 80, 100, 0.55 + 0.15 * Math.sin(t * 5));
      for (let i = 0; i < 5; i++) {
        const hh = 10 + ((i * 7) % 4) * 6 + Math.min(40, (ROOT.t - e.t) * 30);
        box(c, sx - 12 + i * 6, e.y - hh, 4, hh, i % 2 ? '#c8ecff' : '#8ac8f0');
        box(c, sx - 12 + i * 6, e.y - hh, 4, 2, '#ffffff');
      }
    }
    if (e.scaleWard > 0) {       // Schuppensegen der Wyrmpriesterin: goldener Schuppenschimmer
      glow(c, L.goldGlow, e.x, e.y - e.h / 2, e.w * 2.2, e.h * 1.6, (0.3 + 0.1 * e.scaleWard + 0.1 * Math.sin(t * 6)) * e.spawnAlpha);
      for (let i = 0; i < e.scaleWard; i++) box(c, snap(e.x - 8 + i * 6), snap(e.y - e.h - 12), 4, 4, Math.floor(t * 6 + i) % 3 ? '#ffd34a' : '#fff0a0');
    }
    if (e.state === 'dragoncall') {   // Schuppenritter ruft den Drachen: Glut steigt aus seinem Schild
      glow(c, L.fireGlow, e.x, e.y - e.h, 120, 160, 0.6 + 0.3 * Math.sin(t * 20));
    }
    if (e.runes > 0) {           // Runenwächter: geladene Runen leuchten auf dem Schild
      const sx = snap(e.x + e.facing * e.w * 0.45), pop = e.runePop > 0 ? 1.4 : 1;
      glow(c, L.arcaneGlow, sx, e.y - e.h * 0.55, 50 * pop + e.runes * 18, 70 * pop + e.runes * 18, 0.4 + 0.15 * e.runes);
      for (let i = 0; i < e.runes; i++) { box(c, sx - 3, snap(e.y - e.h * 0.75 + i * 12), 6, 6, INK); box(c, sx - 2, snap(e.y - e.h * 0.75 + i * 12) + 1, 4, 4, '#e0c8ff'); }
    }
    if (e.loot > 0 && Math.floor(t * 4 + e.animT) % 4 === 0) glow(c, L.coinGlow, e.x, e.y - e.h * 0.4, 40, 40, 0.8);   // Drakling mit Diebesgut
    if (e.state === 'glare') {   // Sonnenlegionär hebt den Spiegelschild: grelles Funkeln
      const k = clamp(1 - e.t / GLARE.t, 0, 1);
      glow(c, L.glareGlow, e.x + e.facing * e.w * 0.5, e.y - e.h * 0.6, 60 + 120 * k, 60 + 120 * k, 0.5 + 0.5 * k);
    }
    // Schildwall: ein Glanzband zwischen den verschränkten Schilden
    if (e.walled && !e.walled.dead && e.x < e.walled.x) {
      const y = snap(e.y - e.h * 0.55), x0 = snap(e.x + e.facing * e.w * 0.45), x1 = snap(e.walled.x + e.walled.facing * e.walled.w * 0.45);
      c.save(); c.globalCompositeOperation = 'lighter';
      const al = 0.35 + 0.2 * Math.sin(t * 6);
      box(c, Math.min(x0, x1), y - 1, Math.abs(x1 - x0), 2, `rgba(255,190,150,${al})`);
      box(c, Math.min(x0, x1), y - 13, Math.abs(x1 - x0), 1, `rgba(255,150,110,${al * 0.6})`);
      c.restore();
    }
    if (e.thornShell > 0) {      // Dornenhülle (Stachelhaut): grüner Schein, ein Kranz aus Dornen steht nach außen ab
      const k = clamp(e.thornShell / 0.25, 0, 1);   // die letzte Viertelsekunde blinkt sie aus
      if (k > 0.99 || Math.floor(t * 16) % 2) {
        glow(c, L.affixGlow.thorned, e.x, e.y - e.h / 2, e.w * 3.2, e.h * 2, 1);
        const rx = e.w * 0.5 + 12, ry = e.h * 0.5 + 6, cy = e.y - e.h / 2;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + t * 0.8, ca = Math.cos(a), sa = Math.sin(a);
          for (let j = 0; j < 3; j++) {          // Dorn: drei Glieder, nach außen spitzer
            const sx = snap(e.x + ca * (rx + j * 5)), sy = snap(cy + sa * (ry + j * 5)), sz = 6 - j * 2;
            box(c, sx - sz / 2 - 1, sy - sz / 2 - 1, sz + 2, sz + 2, INK);
          }
          for (let j = 0; j < 3; j++) {
            const sx = snap(e.x + ca * (rx + j * 5)), sy = snap(cy + sa * (ry + j * 5)), sz = 6 - j * 2;
            box(c, sx - sz / 2, sy - sz / 2, sz, sz, j === 2 ? '#e8ffb0' : '#9ad84a');
          }
        }
      }
    }
    drawEnemyFx(c, e);
  }

  /* Champion-Affixe am Boden (js/affixes.js): Ring in Affixfarbe um die Füße – bei mehreren wechseln die Farben –,
     der Ring des Gebieters (sein Radius ist genau der Wirkbereich), der Glutfleck des Brennenden im Stand
     und das Ziel des Glutwurfs (dieselbe Breite wie der Fleck, der dort brennen wird) */
  function drawAffixGround(c, e, t) {
    const a = e.spawnAlpha * veilAlpha(e);
    if (a <= 0.05) return;
    const n = e.affixes.length, col = AFFIXES[e.affixes[Math.floor(t / 1.2 + e.animT) % n]].col;
    const rx = Math.round(e.w * 0.7 + 8), ry = Math.max(5, Math.round(rx * 0.22)), X = snap(e.x), Y = snap(GROUND_Y);
    c.save();
    c.globalAlpha = stepA(a * (0.75 + 0.25 * Math.sin(t * 4)));
    c.beginPath(); c.ellipse(X, Y, rx, ry, 0, 0, Math.PI * 2);
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    if (e.affixes.includes('commanding')) {    // Gebieter: der Ring, in dem seine Verbündeten rasen und geschützt sind
      const R = AFFIX.commanding.r;
      c.globalAlpha = stepA(a * 0.4);
      c.setLineDash([8, 8]); c.lineDashOffset = -t * 20;
      c.beginPath(); c.ellipse(X, Y, R, 12, 0, 0, Math.PI * 2);
      c.strokeStyle = AFFIXES.commanding.col; c.lineWidth = 2; c.stroke();
      c.setLineDash([]);
    }
    c.restore();
    if (e.emberIdle > AFFIX.blazing.idle * 0.5 && e.affixes.includes('blazing')) {   // Brennend im Stand: der Fleck glüht auf
      const q = clamp(e.emberIdle / AFFIX.blazing.idle, 0, 1);
      glow(c, L.fireGlow, e.x, GROUND_Y - 6, AFFIX.blazing.w * 2 * q, 24, 0.3 + 0.4 * q);
    }
    if (e.state === 'cast' && e.cast && e.cast.id === 'frostbound') {   // Eisnova: so weit reicht der Frost
      const q = clamp(1 - e.cast.t / e.cast.dur, 0, 1), hot = !!(Math.floor(t * 12) % 2);
      outlineRing(c, e.x, GROUND_Y, AFFIX.frostbound.nova.r, '#5aa8ff', q, hot);
      glow(c, L.affixGlow.frostbound, e.x, GROUND_Y - 10, AFFIX.frostbound.nova.r * 2, 50, 0.3 + 0.4 * q);
    }
    if (e.state === 'cast' && e.cast && e.cast.tx !== undefined) {   // Glutwurf: hier wird es brennen
      const q = clamp(1 - e.cast.t / e.cast.dur, 0, 1), hot = !!(Math.floor(t * 12) % 2);
      outlineRing(c, e.cast.tx, GROUND_Y, AFFIX.blazing.w / 2, '#ff8a2a', q, hot);
      glow(c, L.fireGlow, e.cast.tx, GROUND_Y - 10, 50, 40, 0.3 + 0.5 * q);
    }
  }

  // Siegel eines Affixes (5 × 5 Zellen aus AFFIXES[id].sig, sonst sig) mit dunklem Rand; cell = Kantenlänge einer Zelle
  function drawSigil(c, id, x, y, cell, col, sig = AFFIXES[id].sig) {
    const w = cell * 5;
    box(c, x - 2, y - 2, w + 4, w + 4, INK);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) if (sig[r][k] === 'x') box(c, x + k * cell, y + r * cell, cell, cell, col);
  }

  // Heimsuchung (js/hauntings.js): Siegel in ihrer Farbe, (x, y) = linke obere Ecke
  const hauntSigil = (c, id, x, y, cell = 2) => drawSigil(c, null, x, y, cell, HAUNTS[id].col, HAUNTS[id].sig);
  // Gefahr einer Heimsuchung: n Schädel (5 × 5 Zellen à 2 px, Raster SKULL_W), (x, y) = linke obere Ecke
  const SKULL = ['.xxx.', 'xxxxx', 'x.x.x', 'xxxxx', '.x.x.'], SKULL_W = 13;
  const skullsW = (n) => (n > 0 ? n * SKULL_W - 3 : 0);
  function drawSkulls(c, n, x, y, col = '#e8d8c0') {
    for (let k = 0; k < n; k++) {
      const X = snap(x + k * SKULL_W), Y = snap(y);
      box(c, X - 1, Y - 1, 12, 12, INK);
      for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) if (SKULL[r][q] === 'x') box(c, X + q * 2, Y + r * 2, 2, 2, col);
    }
  }
  // Eisenhaut (Heimsuchung): Plattenzeichen über einem Schildträger, darunter je verbliebene Platte ein Punkt
  function drawPlateMark(c, e, y) {
    const X = snap(e.x - 6), Y = snap(y);
    drawSigil(c, 'ironclad', X + 1, Y - 6, 2, AFFIXES.ironclad.col);
    for (let k = 0; k < e.plates; k++) { box(c, X + k * 6 + 1, Y + 7, 4, 4, INK); box(c, X + k * 6 + 2, Y + 8, 2, 2, '#e8f0ff'); }
  }

  // Blutsog (Vampirisch): ein wogendes Blutband vom Champion zum Barbaren
  function drawDrainBand(c, e, p, t) {
    const x0 = e.x, y0 = e.y - e.h * 0.6, x1 = p.x, y1 = p.y - 50, n = Math.max(6, Math.round(Math.abs(x1 - x0) / 5));
    const k = clamp(e.chan.t / AFFIX.vampiric.drain.dur, 0, 1);
    for (let i = 0; i <= n; i++) {
      const q = i / n, wob = Math.sin(q * 9 - t * 16) * 6 * Math.sin(q * Math.PI);
      const x = snap(x0 + (x1 - x0) * q), y = snap(y0 + (y1 - y0) * q + wob);
      box(c, x - 3, y - 3, 6, 6, '#3a0610');
      box(c, x - 2, y - 2, 4, 4, (i + Math.floor(t * 20)) % 4 ? '#e8283c' : '#ff9aa8');
    }
    glow(c, L.affixGlow.vampiric, x1, y1, 60 + 30 * k, 60 + 30 * k, 0.6);
  }

  // Seelenband: ein flackernder Geisterfaden vom Champion zum Gebundenen, der Gebundene schimmert
  function drawSoulBand(c, e, o, t) {
    const a = e.spawnAlpha * veilAlpha(e);
    if (a <= 0.05) return;
    const x0 = e.x, y0 = e.y - e.h * 0.55, x1 = o.x, y1 = o.y - o.h * 0.55, n = Math.max(6, Math.round(Math.abs(x1 - x0) / 6));
    const col = AFFIXES.soulbound.col;
    c.save();
    c.globalAlpha = stepA(a * (0.7 + 0.3 * Math.sin(t * 7)));
    for (let i = 0; i <= n; i++) {
      const q = i / n, arc = -Math.sin(q * Math.PI) * 18, wob = Math.sin(q * 7 + t * 6) * 3;
      const x = snap(x0 + (x1 - x0) * q), y = snap(y0 + (y1 - y0) * q + arc + wob);
      if ((i + Math.floor(t * 10)) % 5 === 0) continue;   // fließende Lücken
      box(c, x - 3, y - 3, 6, 6, INK);
      box(c, x - 2, y - 2, 4, 4, (i + Math.floor(t * 14)) % 5 ? col : '#e0fff6');
    }
    c.restore();
    glow(c, L.affixGlow.soulbound, x1, y1, 60, 70, 0.45 + 0.15 * Math.sin(t * 5));
  }

  /* Schattenbarbar (Baals Traum, js/shadow.js): die Bilder des gewählten Barbaren, schwarz getönt, mit rot glühenden
     Augen und schwarzroter Hiebspur. Er trägt dieselben Zustandsfelder wie der Barbar, daher dieselbe Bildwahl. */
  function shadowTrail(c, cx, cy, a0, a1, alpha, rad) {
    if (a1 <= a0 || alpha <= 0) return;
    const al = stepA(alpha, 3);
    c.save(); c.lineCap = 'butt';
    c.strokeStyle = `rgba(14,2,8,${0.7 * al})`; c.lineWidth = 24;
    c.beginPath(); c.arc(cx, cy, rad, a0, a1); c.stroke();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = `rgba(200,20,40,${0.45 * al})`; c.lineWidth = 8;
    c.beginPath(); c.arc(cx, cy, rad + 10, a0 + (a1 - a0) * 0.1, a1); c.stroke();
    c.strokeStyle = `rgba(255,90,90,${0.9 * al})`; c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, rad + 16, a0 + (a1 - a0) * 0.25, a1); c.stroke();
    c.restore();
  }
  function drawShadow(c, e, t) {
    shadow(c, e.x, e.w * 0.6, GROUND_Y - e.y);
    const sp = e.def.sprite, a = e.spawnAlpha;
    const pal0 = Mastery.palette(e.hero), base = pal0 === 'normal' ? null : pal0;   // der Schatten trägt die gewählte Palette (Meisterschaft, Ruhmestaten)
    const tell = e.state === 'windup' && e.unblockable;     // Wirbel kündigt sich an: rot pulsierend
    // dunkler Schein, beim Ausholen des Wirbels rot
    if (tell) glow(c, L.redAura, e.x, e.y - e.h / 2, e.h * 1.5, e.h * 1.5, (0.7 + 0.3 * Math.sin(t * 20)) * a);
    if (e.dodge) e.dodge.trail.forEach((gh, i) => drawSpriteDissolve(c, Sprites.get(sp, rollFrame(gh.q), { flip: e.dodge.dir < 0, pal: 'shadowRim', base }), gh.x, gh.y, (0.18 + 0.12 * i) * a));
    const frame = e.state === 'salute' ? 'slashWind' : e.state === 'stagger' ? 'hurt' : playerFrame(e, t);
    const o = { flip: e.facing < 0, pal: 'shadow', white: e.flash > 0, base };
    const s = Sprites.get(sp, frame, o), r = Sprites.get(sp, frame, { flip: o.flip, pal: 'shadowRim', base });
    figs(true, true);                // wirft einen Schatten, bekommt aber kein Randlicht: er soll dunkel bleiben
    // tiefroter Umriss: die Silhouette um ein Bildpixel versetzt rundherum, darüber die schwarze Gestalt
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
      if (a < 1) drawSpriteDissolve(c, r, e.x + ox, e.y + oy, a); else drawSpriteAt(c, r, e.x + ox, e.y + oy);
    }
    if (a < 1) drawSpriteDissolve(c, s, e.x, e.y, a); else drawSpriteAt(c, s, e.x, e.y);
    figs(false);
    // rot glühende Augen (nur aufrecht – in Rolle, Wirbel und Tritt nicht)
    const upright = !e.dodge && !e.whirl && e.state !== 'stagger' && !(e.attack && e.attack.type === 'kick');
    if (upright && a > 0.5) {
      const ey = snap(e.y - (e.blocking ? 66 : 70)), ex = snap(e.x + e.facing * 6);
      glow(c, L.redAura, ex, ey, 14, 10, 0.35 + 0.15 * Math.sin(t * 6));
      box(c, ex - 1, ey, 2, 2, '#ff3a2a'); box(c, ex + e.facing * 5 - 1, ey, 2, 2, '#ff3a2a');
    }
    // Hiebspur, Wirbelring, Blockschild – wie beim Barbaren, aber schwarzrot
    const P = playerPose(e, t);
    c.save();
    c.translate(snap(e.x), snap(e.y));
    c.scale(e.facing, 1);
    if (e.whirl && (e.whirl.cfg || WHIRL).style === 'mill') {
      drawMillRing(c, e.whirl, e.whirl.cfg.radius, t, shadowTrail, '#3a1418', ['#c8283a', '#5a0a14']);
      if (millPhase(e.whirl) === 'raise') glow(c, L.redAura, 12, -100, 70, 70, 0.6 + 0.4 * (Math.floor(t * 16) % 2));
    } else if (e.whirl && (e.whirl.cfg || WHIRL).style === 'vortex') {
      drawVortex(c, e.whirl, e.whirl.cfg.radius, t, VORTEX_SHADE);
    } else if (e.whirl && (e.whirl.cfg || WHIRL).style === 'drill') {
      drawDrill(c, e.whirl, t, DRILL_SHADE, L.redAura);
    } else if (e.whirl) {
      const w = whirlSpin(e.whirl), rad = 62 * ((e.whirl.cfg || WHIRL).radius / WHIRL.radius);
      shadowTrail(c, 0, -42, w - 2.4, w, 1, rad);
      shadowTrail(c, 0, -42, w + Math.PI - 2.4, w + Math.PI, 0.8, rad);
    }
    if (P.trail) shadowTrail(c, 10, -60, P.trail[0], P.trail[1], P.trailA, e.def.trail.rad);
    if (e.blocking) {
      const pf = e.perfectFlash > 0, bf = e.blockFlash > 0;
      const rgb = pf ? '255,200,200' : '220,40,60';
      const al = pf ? 1 : bf ? 0.8 : (Math.floor(t * 8) % 2 ? 0.45 : 0.32);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(${rgb},${al * 0.16})`;
      c.beginPath(); c.moveTo(4, -46); c.arc(4, -46, 40, -1.2, 1.2); c.closePath(); c.fill();
      c.strokeStyle = `rgba(${rgb},${al})`; c.lineWidth = pf ? 6 : 4;
      c.beginPath(); c.arc(4, -46, 40, -1.2, 1.2); c.stroke();
    }
    c.restore();
  }

  // Rune der fremden Seele: ein schwebendes Zeichen aus Strichen (Raute mit Kreuz), leicht pulsierend
  // Leibgarde: kleines Wimpelzeichen über dem Kopf (heilt, solange der Hauptmann lebt)
  function drawWarbandMark(c, x, y, t) {
    const bob = Math.round(Math.sin(t * 3) * 2), X = snap(x), Y = snap(y + bob);
    box(c, X - 1, Y - 9, 3, 18, INK); box(c, X + 1, Y - 9, 10, 9, INK);
    box(c, X, Y - 8, 1, 16, '#c8a070');
    box(c, X + 1, Y - 8, 8, 6, '#c01a2a'); box(c, X + 1, Y - 8, 8, 1, '#ffd34a');
    box(c, X + 3, Y - 6, 3, 2, '#7ad07a');                   // grüner Tropfen: Heilung
  }

  function drawSoulRune(c, x, y, col, t) {
    const bob = Math.round(Math.sin(t * 3) * 2), X = snap(x), Y = snap(y + bob);
    box(c, X - 1, Y - 9, 2, 18, INK); box(c, X - 7, Y - 1, 14, 2, INK);
    for (const [dx, dy] of [[-5, -4], [-3, -6], [3, -6], [5, -4], [-5, 2], [-3, 4], [3, 4], [5, 2]]) box(c, X + dx - 1, Y + dy - 1, 3, 3, INK);
    box(c, X, Y - 8, 1, 16, col); box(c, X - 6, Y, 12, 1, col);
    for (const [dx, dy] of [[-5, -4], [-3, -6], [3, -6], [5, -4], [-5, 2], [-3, 4], [3, 4], [5, 2]]) box(c, X + dx, Y + dy, 1, 1, col);
  }

  // Ankündigung & Lebensleiste – auf der UI-Ebene (Kamera-Koordinaten)
  function drawEnemyOverlay(c, e, t, g) {
    // Kopfgeld-Ziel: Schriftzug und schrumpfende Frist
    if (e.state === 'submerged') return;
    // Fluchmale (Vesh'kar): über dem Kopf – bleiben im Nebel, im Albdruck und bei Schattenhaft sichtbar
    if (e.hex && e.state !== 'spawn') drawHexMarks(c, e.x, e.y - e.h - (e.elite || e.duelist ? 44 : 28), e.hex, t);
    // Blutung (Rhazka): ein Tropfen über dem Kopf verrät auch Unsichtbare
    if (e.bleed && e.state !== 'spawn') drawBleedDrop(c, e.x, e.y - e.h - (e.elite || e.duelist ? 44 : 28), t);
    if (e.bounty && e.state !== 'spawn') {
      // am Arenarand nach innen gerückt, damit der Schriftzug lesbar bleibt
      const cx = clamp(e.x, g.cam.x + 50, g.cam.x + VIEW_W - 50);
      const w = 48, x = snap(cx - w / 2), y = snap(e.y - e.h - 22);
      text(c, tr(e.wraith ? 'hud.wraith' : 'hud.bounty'), cx, y - 6, { scale: 1, color: blink(t, 4, 0.7) || e.bountyT > 4 ? '#ffd34a' : '#ff7a2a', glow: INK });
      box(c, x - 2, y - 2, w + 4, 6, INK);
      box(c, x, y, snap(w * clamp(e.bountyT / (e.bountyMax || BOUNTY.time), 0, 1)), 2, '#ffd34a');
    }
    // Nebel: nur das Aufblitzen der Angriffe verrät Gegner außerhalb des Sichtkreises
    const tk = terrorK(g), dx = Math.abs(e.x - g.player.x);
    const hidden = (hasEvent(g, 'fog') && dx > FOG_SIGHT) || (tk > 0.5 && dx > FOG_SIGHT * terrorScale(tk))
      || (stormOn(g) && dx > STORM_SIGHT) || (g.player.blindT > 0.2 && dx > GLARE_SIGHT);
    // Affix-Fähigkeit: Blutband, Glyphe der Ankündigung samt Namen und Fortschritt (auch im Nebel zu sehen)
    if (e.state === 'channel' && e.chan && e.chan.id === 'vampiric' && !g.player.dead) drawDrainBand(c, e, g.player, t);
    if (e.soulLink && !e.soulLink.dead && e.state !== 'spawn') drawSoulBand(c, e, e.soulLink, t);
    const castId = e.state === 'cast' && e.cast ? e.cast.id : e.stepT > 0 ? e.stepId : null;
    if (castId) {
      const col = AFFIXES[castId].col, cell = 3, gy = snap(e.y - e.h - 62 - (e.T.role === 'heavy' ? 20 : 0));
      const q = e.state === 'cast' ? clamp(1 - e.cast.t / e.cast.dur, 0, 1) : 1;
      glow(c, L.affixGlow[castId], e.x, gy + 8, 70, 70, 0.7 + 0.3 * Math.sin(t * 20));
      drawSigil(c, castId, snap(e.x - 7), gy, cell, Math.floor(t * 12) % 2 && q < 0.85 ? '#ffffff' : col);
      text(c, tr('affix.' + castId + '.act'), e.x, gy - 10, { scale: 1, color: col, glow: INK });
      if (e.state === 'cast') { box(c, snap(e.x - 14), gy + 20, 28, 4, INK); box(c, snap(e.x - 13), gy + 21, snap(26 * q), 2, col); }
    }
    if (e.state === 'windup') {
      const q = windupK(e);
      const y = e.y - e.h - (e.T.role === 'heavy' ? 72 : 20);
      if (Math.floor(t * 16) % 2 === 0 || q > 0.6) {
        text(c, e.unblockable ? '!!' : '!', e.x, y, { scale: q > 0.5 ? 3 : 2, color: e.unblockable ? '#ff3a2a' : '#ffffff' });
      }
    }
    // Baals Traum: Rune der fremden Seele beim ersten Auftreten eines Typs, darunter ihr Name
    // Leibgarde: ein kleines Banner über jedem, der heilt, solange der Hauptmann lebt (js/captains.js)
    if (e.warband && e.state !== 'spawn' && !hidden && veilAlpha(e) > 0.5) drawWarbandMark(c, e.x, snap(e.y - e.h - 30), t);
    // Eisenhaut (Heimsuchung): Schildträger mit Platten (Champions zeigen sie im Siegel über dem Lebensbalken)
    if (e.ironskin && e.plates > 0 && !e.affixes && e.state !== 'spawn' && !hidden) drawPlateMark(c, e, e.y - e.h - (e.warband ? 50 : 30));
    if (e.soulT > 0 && !hidden) {
      const col = SOUL_COL[biomeOfType(soulOf(e.type)).id];
      const a = Math.min(1, e.soulT / 0.5, (DREAM.soulShow - e.soulT) / 0.3 + 0.2);
      const y = snap(e.y - e.h - (e.T.role === 'heavy' ? 96 : 46));
      c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
      drawSoulRune(c, e.x, y - 22, col, t);
      text(c, tr('fx.soul', { name: tr('enemy.' + soulOf(e.type)) }), e.x, y, { scale: 1, color: col, glow: INK });
      c.restore();
    }
    // Opferruf des Kultisten (Hart), Rudelheulen des Grabhunds: rot angekündigt – ein Treffer unterbricht sie
    if ((e.state === 'offer' || e.state === 'kneel' || e.state === 'howl') && (Math.floor(t * 16) % 2 === 0 || e.t < 0.3)) {
      text(c, '!!', e.x, e.y - e.h - 20, { scale: 3, color: '#ff3a2a' });
    }
    // Moorleiche bricht hervor: Warnung wie beim Ausholen
    if (e.state === 'emerge' && (Math.floor(t * 16) % 2 === 0 || e.t < WARN.emerge * 0.4)) {
      text(c, '!', e.x, e.y - e.h - 20, { scale: 3, color: '#ffffff' });
    }
    // Betäubung (Erdspalter): Funkensterne kreisen über dem Kopf
    if (e.stunned && e.state === 'stagger' && !hidden) {
      const cy = e.y - e.h - 24, rx = e.w * 0.45 + 6;
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (i * Math.PI * 2) / 3;
        const sx = snap(e.x + Math.cos(a) * rx), sy = snap(cy + Math.sin(a) * 5);
        const col = Math.sin(a) > 0 ? '#ffd34a' : '#fff6c0';
        box(c, sx - 2, sy, 6, 2, col);
        box(c, sx, sy - 2, 2, 6, col);
      }
    }
    if ((e.hpShowT > 0 || e.elite) && e.state !== 'spawn' && !hidden && veilAlpha(e) > 0.5) {
      if (!e.elite && e.hpShowT < 0.5 && Math.floor(t * 12) % 2) return;   // Ausblenden durch Blinken
      const w = e.elite || e.duelist ? 64 : 36, x = snap(e.x - w / 2), y = snap(e.y - e.h - (e.duelist ? 22 : 12));
      if (!e.captain) {      // der Hauptmann hat seinen Balken unten (drawCaptainBar), über ihm nur die Siegel
        box(c, x - 2, y - 2, w + 4, 8, INK);
        box(c, x, y, w, 4, '#3a0c10');
        const fw = snap(w * clamp(e.hp / e.maxHp, 0, 1));
        box(c, x, y, fw, 4, e.elite ? '#ff7a2a' : '#c8302a');
        box(c, x, y, fw, 2, e.elite ? '#ffb060' : '#ff6a50');
      }
      if (e.elite && e.affixes) {
        // Affix-Siegel über dem Balken; das Siegel der Fähigkeit, die sich gerade ankündigt, blinkt hell
        const n = e.affixes.length, sw = 10, gap = 4, x0 = snap(e.x - (n * sw + (n - 1) * gap) / 2);
        e.affixes.forEach((id, i) => {
          const lit = (e.cast && e.cast.id === id) || (e.chan && e.chan.id === id);
          drawSigil(c, id, x0 + i * (sw + gap), y - 15, 2, lit && Math.floor(t * 12) % 2 ? '#ffffff' : AFFIXES[id].col);
        });
      } else if (e.elite) text(c, tr('hud.champion'), e.x, y - 6, { scale: 1, color: '#ffb35a' });
      else if (e.duelist) text(c, e.tribunal ? tr('hero.' + e.hero + '.name') : tr('hud.shadow'), e.x, y - 6, { scale: 1, color: '#ff6a6a' });   // Tribunal: wessen Schatten
    }
  }

  // Geschosse direkt in Pixeln (kleine Sprites), Aussehen je kind
  function drawProjectiles(c, g, t) {
    for (const a of g.arrows) {
      const dir = Math.sign(a.vx) || 1, x = snap(a.x), y = snap(a.y) - 1;
      const fd = (u, v, w, h, col) => box(c, dir > 0 ? x + u : x - u - w, y + v, w, h, col);
      const trail = (len, col) => { c.save(); c.globalCompositeOperation = 'lighter'; fd(-len - 14, 0, len, 2, col); c.restore(); };
      const wob = Math.floor(t * 12) % 2 ? 2 : 0;
      if (a.boss) { BA.shot(c, a, t); continue; }
      if (a.lob) { drawLob(c, a, t); continue; }
      switch (a.kind) {
        case 'web': {    // Netz der Riesenspinne: weißes Knäuel mit Fäden
          trail(24, 'rgba(240,240,255,0.25)');
          fd(-8, -6, 14, 12, '#6a6a7a');
          fd(-6, -4, 10, 8, '#e8e8f0'); fd(-2, -8, 2, 16, '#ffffff'); fd(-10, -2, 18, 2, '#ffffff');
          fd(-14, -6 + wob, 4, 2, '#c8c8d8'); fd(-16, 4 - wob, 6, 2, '#c8c8d8');
          break;
        }
        case 'venom':    // grüner Giftklumpen mit Tropfen
          glow(c, L.venomGlow, a.x, a.y, 60, 60);
          trail(26, 'rgba(160,255,90,0.3)');
          fd(-8, -4, 14, 10, '#3a6a1a'); fd(-6, -6, 10, 14, '#3a6a1a');
          fd(-6, -4, 10, 8, '#7ac83a'); fd(-4, -4, 6, 4, '#c8ff7a');
          fd(-16, 2 + wob, 4, 4, '#5a9a2a'); fd(-24, -2 - wob, 2, 2, '#7ac83a');
          break;
        case 'poison':   // violette Giftkugel mit Schlieren
          glow(c, L.poisonGlow, a.x, a.y, 72, 72);
          trail(30, 'rgba(200,120,255,0.3)');
          fd(-8, -8, 16, 16, '#3a1450'); fd(-10, -6, 20, 12, '#3a1450');
          fd(-8, -6, 14, 12, '#8a3ac8'); fd(-6, -6, 8, 6, '#d090ff'); fd(-4, -4, 4, 2, '#f8e0ff');
          fd(-18, -4 + wob, 4, 4, '#6a2a9a'); fd(-26, 2 - wob, 4, 2, '#5a2088');
          break;
        case 'soul':     // Seelenlicht der Banshee: fahlgrüne Kugel mit Schweif
          glow(c, L.spiritGlow, a.x, a.y, 60, 60);
          trail(28, 'rgba(170,255,230,0.3)');
          fd(-6, -6, 12, 12, '#2a6a6a'); fd(-8, -4, 16, 8, '#2a6a6a');
          fd(-6, -4, 10, 8, '#7ae8d0'); fd(-4, -4, 6, 4, '#e0fff8');
          fd(-16, -2 + wob, 4, 4, '#4ac0b0'); fd(-24, 2 - wob, 2, 2, '#7ae8d0');
          break;
        case 'wail': {   // Klageschrei: drei fahle Schallbögen auf Kopfhöhe
          c.save(); c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 3; i++) {
            const u = -i * 10 - wob, hh = 10 + i * 6;
            fd(u, -hh, 2, hh * 2, `rgba(200,220,255,${0.8 - i * 0.22})`);
            fd(u - 2, -hh - 2, 2, 2, `rgba(200,220,255,${0.6 - i * 0.18})`);
            fd(u - 2, hh, 2, 2, `rgba(200,220,255,${0.6 - i * 0.18})`);
          }
          c.restore();
          break;
        }
        case 'icicle':   // Eisnadel des Eisschamanen: heller Splitter mit Frostschweif
          glow(c, L.frostGlow, a.x, a.y, 50, 50, 0.7);
          trail(26, 'rgba(200,236,255,0.3)');
          fd(-12, -2, 22, 4, '#3a6a9a'); fd(-10, -2, 20, 2, '#c8ecff'); fd(10, -2, 6, 4, '#ffffff'); fd(16, 0, 2, 2, '#ffffff');
          break;
        case 'sand':     // Sandkugel des Staubbeschwörers: wirbelnder Sand
          trail(24, 'rgba(224,192,144,0.3)');
          fd(-7, -6, 14, 12, '#6a5030'); fd(-6, -4, 12, 8, '#c8a070'); fd(-3, -4, 6, 4, '#f0d8a8');
          fd(-14, -2 + wob, 4, 2, '#a88050'); fd(-20, 2 - wob, 4, 2, '#c8a070');
          break;
        case 'vial':     // Phiole des Pestdoktors: grünes Glas mit Korken
          glow(c, L.blightGlow, a.x, a.y, 44, 44, 0.6);
          trail(20, 'rgba(200,224,90,0.25)');
          fd(-4, -6, 8, 12, '#1a2a10'); fd(-2, -4, 4, 8, '#9ab04a'); fd(-2, -4, 2, 4, '#e0f8a0');
          fd(-2, -8, 4, 2, '#7a5a3a');
          break;
        case 'harpoon': {   // Harpune mit Widerhaken – an der Leine hängt eine Kette zum Harpunier
          if (a.line && a.owner && !a.owner.dead) {
            const ox = a.owner.x + a.owner.facing * 14, oy = a.owner.y - a.owner.h * 0.6;
            const n = Math.max(2, Math.floor(Math.hypot(a.x - ox, a.y - oy) / 8));
            for (let i = 1; i < n; i++) {
              const k = i / n, sag = Math.sin(k * Math.PI) * 10;
              box(c, snap(lerp(ox, a.x, k)) - 1, snap(lerp(oy, a.y, k) + sag) - 1, 3, 2, i % 2 ? '#6a6458' : '#a8a090');
            }
          }
          trail(26, 'rgba(200,230,255,0.22)');
          fd(-30, 0, 40, 2, '#5a4a32'); fd(-30, 2, 40, 2, '#3a2e1e');
          fd(10, -2, 6, 8, '#8a949e'); fd(16, 0, 4, 4, '#d0d8e0'); fd(20, 2, 2, 2, '#ffffff');
          fd(8, -6, 2, 4, '#8a949e'); fd(8, 8, 2, 4, '#8a949e');
          break;
        }
        case 'spear':    // Wurfspeer mit Eisenspitze und Federn
          trail(30, 'rgba(255,220,180,0.25)');
          fd(-30, 0, 44, 2, '#6a4a2a'); fd(-30, 2, 44, 2, '#3a2a1a');
          fd(14, -2, 4, 8, '#9aa2ae'); fd(18, 0, 4, 4, '#d8dee8'); fd(22, 2, 2, 2, '#ffffff');
          fd(-34, -4, 6, 2, '#2a2a2a'); fd(-34, 6, 6, 2, '#2a2a2a');
          break;
        case 'wyrmfire': // Drachenfeuer der Wyrmpriesterin: goldene Flamme mit Glutschweif
          glow(c, L.fireGlow, a.x, a.y, 70, 70, 0.7 + 0.2 * Math.sin(t * 30));
          trail(28, 'rgba(255,200,80,0.35)');
          fd(-8, -6, 16, 12, '#8a3a0a'); fd(-6, -4, 14, 8, '#ff9a2a'); fd(-2, -4, 8, 6, '#ffe080'); fd(2, -2, 4, 2, '#ffffff');
          fd(-16, -2 + wob, 4, 4, '#ff7a2a'); fd(-24, 2 - wob, 4, 2, '#ffc83a');
          break;
        case 'starbolt': // Sternenseher: kalter Stern mit Funkenschweif
          glow(c, L.arcaneGlow, a.x, a.y, 64, 64, 0.8);
          trail(30, 'rgba(200,170,255,0.35)');
          fd(-6, -6, 12, 12, '#3a1a7a'); fd(-8, -2, 16, 4, '#c8b0ff'); fd(-2, -8, 4, 16, '#c8b0ff'); fd(-2, -2, 4, 4, '#ffffff');
          fd(-16, -2 + wob, 2, 2, '#e0d0ff'); fd(-24, 2 - wob, 2, 2, '#a070ff');
          break;
        case 'fire':     // Feuerball mit flackernder Glut
          glow(c, L.fireGlow, a.x, a.y, 96, 96, 0.8 + 0.2 * Math.sin(t * 30));
          c.save(); c.globalCompositeOperation = 'lighter';
          fd(-40, -4 + wob, 26, 8, 'rgba(255,90,30,0.35)'); fd(-30, -2 - wob, 20, 4, 'rgba(255,160,60,0.4)');
          c.restore();
          fd(-10, -10, 20, 20, '#a01a0a'); fd(-12, -8, 24, 16, '#a01a0a');
          fd(-8, -8, 18, 16, '#ff5a1e'); fd(-6, -6, 14, 12, '#ffa030'); fd(-2, -4, 8, 8, '#ffe080'); fd(0, -2, 4, 4, '#ffffff');
          break;
        default: {       // Pfeil
          trail(30, 'rgba(255,200,150,0.3)');
          fd(-14, 0, 26, 2, '#8a6a4a');
          fd(12, -2, 2, 6, '#c8ccd2'); fd(14, -2, 2, 6, '#e8ecf2'); fd(16, 0, 4, 2, '#e8ecf2');
          fd(-20, -2, 6, 2, '#b02020'); fd(-20, 2, 6, 2, '#b02020'); fd(-24, -4, 4, 2, '#8a1a1a'); fd(-24, 4, 4, 2, '#8a1a1a');
        }
      }
    }
  }

  // Bogenwurf (Giftkugel der Hexe, Bombe des Speerwerfers) samt Zielmarke am Boden
  function drawLob(c, a, t) {
    const blink = Math.floor(t * 10) % 2;
    const mc = a.kind === 'bomb' ? (blink ? '#ffb35a' : '#c85a1a') : a.kind === 'lobVial' ? (blink ? '#c8e05a' : '#7a9a3a') : (blink ? '#d090ff' : '#8a3ac8');
    box(c, a.tx - 18, GROUND_Y - 2, 8, 2, mc); box(c, a.tx + 10, GROUND_Y - 2, 8, 2, mc);
    box(c, a.tx - 2, GROUND_Y - 4, 4, 4, mc);
    const x = a.x, y = a.y;
    if (a.kind === 'bomb') {
      pixEllipse(c, x, y, 11, 11, '#9a8a90');      // heller Rand, damit die Bombe vor dunkler Kulisse lesbar bleibt
      pixEllipse(c, x, y, 9, 9, '#1a1418');
      pixEllipse(c, x - 2, y - 2, 4, 4, '#5a5058');
      box(c, x + 2, y - 14, 2, 6, '#8a6a4a');
      glow(c, L.fireGlow, x + 3, y - 15, 26, 26, blink ? 1 : 0.6);
      box(c, x + 2, y - 16, 2, 2, blink ? '#ffffff' : '#ffd34a');
    } else {
      glow(c, L.poisonGlow, x, y, 60, 60);
      pixEllipse(c, x, y, 9, 9, '#3a1450');
      pixEllipse(c, x, y, 7, 7, '#8a3ac8');
      pixEllipse(c, x - 2, y - 2, 3, 3, '#f0d0ff');
    }
  }

  // Gefahrenzonen der Eigenheiten (js/traits.js). warnOnly: nur Ankündigungen (über der Nebel-Dunkelheit)
  // Aschenacht: glimmende Aschehäufchen (werden heller, kurz vor dem Aufsteigen pulsieren sie) und Überreste
  function drawAshes(c, g, t) {
    for (const h of g.ashes) {
      if (h.mound) continue;      // Knochenhügel (Arena-Objekt): zeichnet drawProps
      if (h.rise) {
        const q = clamp(h.t / ASH.rise, 0, 1);
        const pulse = q > 0.66 ? 0.5 + 0.5 * Math.sin(t * 22) : 0;
        // über der Bodenkante, sonst verdeckt sie die Vordergrund-Ebene
        const y = GROUND_Y - 6;
        glow(c, L.fireGlow, h.x, y - 4, 50 + q * 60, 30 + q * 20, 0.35 + q * 0.6 + pulse * 0.3);
        pixEllipse(c, h.x, y + 2, 24, 8, INK);
        pixEllipse(c, h.x, y + 1, 22, 7, '#2a2428');
        pixEllipse(c, h.x - 3, y - 3, 16, 6, '#4a4248');
        pixEllipse(c, h.x + 3, y - 8, 9, 4, '#6a6068');
        const hot = q > 0.33, hotter = q > 0.66;
        box(c, h.x - 12, y - 3, 6, 4, hot ? '#ff7a2a' : '#8a3a1a');
        box(c, h.x + 7, y - 7, 4, 4, hotter ? '#ffd34a' : '#c84a1a');
        box(c, h.x - 2, y + 1, 6, 4, hot ? (hotter && pulse > 0.5 ? '#fff0c0' : '#ff9a3a') : '#6a2a14');
      } else {
        const a = h.t > h.life - 0.6 ? (h.life - h.t) / 0.6 : 1;
        const y = GROUND_Y - 4;
        c.save(); c.globalAlpha *= stepA(a);
        pixEllipse(c, h.x, y + 1, 18, 6, '#2a2428');
        pixEllipse(c, h.x + 2, y - 2, 12, 4, '#3e363c');
        box(c, h.x - 12, y - 4, 12, 4, '#c8c0b0');      // ein Knochen
        box(c, h.x - 14, y - 6, 4, 8, '#c8c0b0');
        box(c, h.x - 2, y - 6, 4, 8, '#c8c0b0');
        c.restore();
      }
    }
  }

  // Zangenschlag (Hart): solange die beiden heranrücken, pulsiert unter ihnen eine rote Marke;
  // holen sie aus, wächst ein flackernder Strich von außen über beide hinweg aufeinander zu
  // Blutaltar (Zwischenfall, js/incidents.js): Steinblock mit Blutschale, steigt aus dem Boden und versinkt wieder
  // Erdbeben (Ereignis): Risse laufen über den Boden, Kiesel hüpfen; kurz vor dem Stoß blinkt »!!« über dem Barbaren
  function drawQuakeWarn(c, g, t) {
    const q = quakeWarnK(g);
    if (q < 0) return;
    const G = GROUND_Y, p = g.player, jump = (1 - q) * QUAKE.warn <= QUAKE.jump;
    const blink = Math.floor(t * 12) % 2, STEP = 90;
    const hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
    const col = jump ? (blink ? '#ffffff' : '#e0c090') : q > 0.5 ? '#c8b890' : '#8a7a5a';
    for (let x0 = Math.floor(g.cam.x / STEP) * STEP; x0 < g.cam.x + VIEW_W + STEP; x0 += STEP) {
      const i = x0 / STEP, h = hash(i);
      if (h > 0.25 + q * 0.75) continue;                // mit der Zeit reißen immer mehr Stellen auf
      const len = 3 + Math.floor(hash(i + 0.5) * 3 + q * 2), x = x0 + snap(hash(i + 0.3) * 40);
      for (let k = 0; k < len; k++) {
        const dx = k * 12, dy = (k % 2) * 2;
        box(c, snap(x + dx) - 2, G - 2 + dy, 16, 6, INK);
        box(c, snap(x + dx), G + dy, 12, 2, col);
      }
      // Kiesel hüpfen über dem Riss
      const hop = Math.abs(Math.sin(t * (14 + h * 8) + i)) * (4 + q * 10);
      box(c, snap(x + 10), snap(G - 4 - hop), 4, 4, '#9a8a70');
      if (q > 0.4) box(c, snap(x + 30), snap(G - 4 - hop * 0.7), 2, 2, '#d8c8a8');
    }
    if (jump && !p.dead) {     // größer als das »!« der Gegner, damit es nicht verwechselt wird
      glow(c, L.fireGlow, p.x, p.y - 140, 60, 50, blink ? 0.8 : 0.4);
      text(c, '!!', p.x, p.y - 124, { scale: 5, color: blink ? '#ffffff' : '#ffb35a' });
    }
  }

  function drawAltar(c, g, t) {
    const a = g.altar, A = INCIDENT.altar;
    if (!a) return;
    const k = a.sinkT > 0 ? a.sinkT / A.sink : Math.min(1, a.t / A.rise);
    const h = snap(46 * k), x = snap(a.x);
    if (h <= 0) return;
    if (!a.used) glow(c, L.moonGlow, x, GROUND_Y - h, 110, 80, (0.45 + 0.2 * Math.sin(t * 5)) * k);
    if (!a.used && a.hold > 0) outlineRing(c, x, GROUND_Y, A.reach, '#ff4a3a', a.hold / A.hold, Math.floor(t * 10) % 2 === 0);
    box(c, x - 20, GROUND_Y - h, 40, h, INK);
    box(c, x - 18, GROUND_Y - h + 2, 36, h - 2, '#4a3a40');
    box(c, x - 18, GROUND_Y - h + 2, 6, h - 2, '#6a5a60');
    box(c, x - 26, GROUND_Y - h - 4, 52, 8, INK);
    box(c, x - 24, GROUND_Y - h - 2, 48, 4, '#5a4a50');
    if (!a.used) {
      box(c, x - 14, GROUND_Y - h - 6, 28, 4, '#8a0a14');
      box(c, x - 10, GROUND_Y - h - 6, 20, 2, Math.floor(t * 3) % 2 ? '#ff3a2a' : '#c81a1a');
      box(c, x - 2, GROUND_Y - h + 2, 4, Math.min(h - 4, 18), '#8a0a14');   // Blut rinnt über den Stein
    }
  }

  /* Arena-Objekte (js/arena.js) hinter den Figuren. warnOnly: nur Vorwarnungen (über Nebel und Albdruck):
     Warnband der stürzenden Säule, Lunte des Fasses, Glühen der Lavaspalte */
  // Auftritt zu Wellenbeginn (propRise, js/arena.js): hohe Objekte wachsen um so viel (px) aus dem Boden,
  // flache (PROP_FLAT) breiten sich von der Mitte her aus
  const PROP_RISE_H = { column: 180, bell: 120, catapult: 130, mirror: 110, pyre: 100, keg: 44, egg: 52, bones: 40, thorns: 34 };
  function propRiseTf(c, o, q) {
    const e = easeOut(q);
    c.save();
    if (PROP_FLAT[o.id]) {
      c.translate(o.x, 0); c.scale(Math.max(0.05, e), 1); c.translate(-o.x, 0);
      c.globalAlpha *= stepA(Math.min(1, q * 2));
    } else {
      c.beginPath(); c.rect(o.x - 400, GROUND_Y - 4000, 800, 4001); c.clip();   // was noch im Boden steckt, bleibt verborgen
      c.translate(0, snap((1 - e) * (PROP_RISE_H[o.id] || 60)));
    }
  }

  // hohe Objekte noch einmal auf die Objektebene P, damit sie Schatten werfen
  function castProps(g, t) {
    if (!g.props.some((o) => PROP_TALL[o.id])) return;
    openProps();
    wset(P.c);
    bare = true;
    drawProps(P.c, g, t);
    bare = false;
  }

  /* Drachenei (Arena-Objekt): dachziegelartig geschuppte Schale in einem Nest aus Münzen. Gebacken: Schale heil, angerissen, geborsten – und das Nest */
  const EGG = { w: 44, h: 56, rx: 17, ry: 47 };
  let eggPics = null;
  function bakeEgg() {
    const cols = bands([[0, '#120504'], [0.22, '#48100a'], [0.45, '#942c14'], [0.68, '#d85e22'], [0.86, '#ffa848'], [1, '#fff0b0']], 11);
    const CRACKS = [[[2, 40], [-3, 34], [3, 29], [-5, 23], [-1, 17]], [[3, 29], [10, 26], [7, 19], [12, 14]], [[-3, 34], [-10, 31], [-13, 25]], [[-5, 23], [-11, 17], [-8, 11]]];
    const shell = (cracks) => makeLayer(EGG.w, EGG.h, (c) => {
      dither(c, 0, 0, EGG.w, EGG.h, (X, Y) => {
        const v = (EGG.h - 4 - Y) / EGG.ry, x = X - EGG.w / 2;
        if (v < 0 || v > 1) return null;
        const q = Math.pow(v, 0.84) * 2 - 1, hw = EGG.rx * Math.sqrt(1 - q * q);      // unten bauchig, oben schmal
        if (Math.abs(x) > hw) return null;
        if (hw - Math.abs(x) < 1.6) return 0;
        const nx = x / (hw + 0.5), th = Math.asin(nx) / Math.PI, row = Math.floor((1 - v) * 7.4), b = (1 - v) * 7.4 - row;
        const a = Math.abs(((th * 6 + row * 0.5 + 9) % 1) - 0.5) * 2;                  // 0 = Mitte der Schuppe, 1 = Fuge
        const ball = 0.44 + nx * 0.2 + q * 0.2 - nx * nx * 0.22;                       // Licht von oben rechts
        const plate = b > 1.08 - a * 0.55 ? -0.3 : b < 0.22 && a > 0.5 ? -0.16 : a < 0.34 && b > 0.3 ? 0.2 : 0.04;
        return clamp(ball + plate + (Math.hypot(nx - 0.36, q - 0.5) < 0.22 ? 0.26 : 0), 0, 1);
      }, cols);
      CRACKS.slice(0, cracks).forEach((pts) => {
        for (const [o, wd, col] of [[-1, 4, '#120504'], [0, 2, cracks > 1 ? '#fff0a0' : '#ff9a3a']]) {
          c.strokeStyle = col; c.lineWidth = wd; c.beginPath();
          pts.forEach(([a, b], i) => (i ? c.lineTo(EGG.w / 2 + a + o, EGG.h - 4 - b) : c.moveTo(EGG.w / 2 + a + o, EGG.h - 4 - b))); c.stroke();
        }
      });
    });
    const nest = makeLayer(72, 24, (c) => {
      const r = mulberry32(57);
      pixEllipse(c, 36, 20, 34, 4, '#120804');
      dither(c, 2, 0, 68, 22, (X, Y) => { const u = (X - 36) / 33, top = 20 - 11 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.75 + 0.25 * Math.sin(X * 0.4)); return Math.abs(u) > 1 || Y < top ? null : clamp(0.72 - (Y - top) * 0.05 + u * 0.12, 0, 1); }, bands([[0, '#1c0e04'], [0.4, '#6e4614'], [1, '#d89c38']], 6));
      for (let i = 0; i < 44; i++) { const u = r() * 2 - 1, x = 36 + u * 31, y = 20 - r() * 11 * Math.sqrt(1 - u * u); box(c, x - 2, y + 2, 4, 2, '#2a1606'); box(c, x - 2, y, 4, 2, r() < 0.4 ? '#ffe08a' : '#c08a2c'); }
      for (const [x, y, col] of [[14, 14, '#e84a34'], [50, 16, '#5ac0e8'], [40, 12, '#e84a34']]) { box(c, x, y, 4, 4, INK); box(c, x, y, 2, 2, col); }
    });
    eggPics = { shell: [shell(0), shell(1), shell(4)], nest };
    return eggPics;
  }

  function drawProps(c, g, t, warnOnly = false) {
    const G = GROUND_Y, blink = Math.floor(t * 12) % 2;
    for (const o of g.props) {
      if (bare && !PROP_TALL[o.id]) continue;
      const q = propRise(o);
      if (q <= 0) continue;                   // steckt noch im Boden
      if (q < 1) propRiseTf(c, o, q);
      switch (o.id) {
        case 'column': {
          const C = PROP.column;
          if (o.state === 'fall') {
            const q = o.fallT / C.fall, hot = !!blink || q > 0.6;
            outlineRing(c, o.x + o.dir * C.len / 2, G, C.len / 2, hot ? '#ffb35a' : '#c84a1a', q, hot);
          }
          if (warnOnly) break;
          if (o.state === 'down') {        // Trümmer liegen in Fallrichtung, dann zerfallen sie
            const a = clamp((C.rubble - o.downT) / 0.6, 0, 1);
            c.save(); c.globalAlpha *= stepA(a);
            for (const [k, h, w] of [[0.08, 26, 40], [0.42, 22, 44], [0.78, 18, 34]]) {
              const x = snap(o.x + o.dir * C.len * k - w / 2);
              box(c, x - 2, G - h - 2, w + 4, h + 2, INK);
              box(c, x, G - h, w, h, '#7a6a5e');
              box(c, x, G - h, w, 4, '#a89888');
              box(c, x + 6, G - h + 8, w - 14, 2, '#4a3e36');
            }
            c.restore();
            break;
          }
          const ang = o.state === 'fall' ? o.dir * (Math.PI / 2) * Math.pow(Math.min(1, o.fallT / C.fall), 2)
            : Math.sin(t * 38) * o.wob * 0.08;
          c.save();
          c.translate(snap(o.x), G);
          c.rotate(ang);
          drawColumnShape(c, o.hits);
          c.restore();
          break;
        }
        case 'thorns': {
          if (warnOnly) break;
          const hw = PROP.thorns.w / 2, hs = [18, 26, 22, 30, 20, 24];
          const bx = (i) => o.x - hw + 10 + i * ((hw * 2 - 20) / 5);
          for (let i = 0; i < 6; i++) pixEllipse(c, bx(i), G - hs[i] / 2, 14, hs[i] / 2 + 2, INK);
          for (let i = 0; i < 6; i++) {
            const x = bx(i), h = hs[i];
            pixEllipse(c, x, G - h / 2, 12, h / 2, i % 2 ? '#2a3a1a' : '#33461e');
            pixEllipse(c, x - 3, G - h + 6, 6, 4, '#4a6a2a');
            box(c, x - 14, G - h / 2 - 2, 4, 2, '#d8d0a0');      // Dornen
            box(c, x + 10, G - h + 6, 4, 2, '#d8d0a0');
            box(c, x - 2, G - h - 2, 2, 4, '#d8d0a0');
          }
          box(c, snap(o.x) - 8, G - 20, 4, 4, '#a01818');          // Beeren
          box(c, snap(o.x) + 22, G - 14, 4, 4, '#a01818');
          break;
        }
        case 'bell': {        // Totenglocke im Glockenstuhl: schwingt nach dem Schlag
          if (warnOnly) break;
          const x = snap(o.x), sw = o.ringT > 0 ? Math.sin(o.ringT * 18) * o.ringT * 0.5 : 0;
          box(c, x - 22, G - 110, 6, 110, INK); box(c, x + 16, G - 110, 6, 110, INK);
          box(c, x - 20, G - 108, 2, 108, '#4a3626'); box(c, x + 18, G - 108, 2, 108, '#4a3626');
          box(c, x - 26, G - 116, 52, 8, INK); box(c, x - 24, G - 114, 48, 4, '#5a4230');
          c.save(); c.translate(x, G - 108); c.rotate(sw);
          box(c, -2, 0, 4, 10, '#2a2a2e');
          box(c, -12, 10, 24, 6, INK); box(c, -16, 16, 32, 20, INK); box(c, -20, 34, 40, 6, INK);
          box(c, -10, 12, 20, 4, '#a07a3a'); box(c, -14, 16, 28, 18, '#8a6a30'); box(c, -18, 34, 36, 4, '#6a4e20');
          box(c, 6, 16, 4, 18, '#c89a50');
          box(c, -2, 40, 4, 4, '#3a2a1a');
          c.restore();
          if (o.rings > 0) box(c, x - 4, G - 80, 2, 12, INK);    // ein Sprung im Erz
          break;
        }
        case 'pyre': {        // Scheiterhaufen: gestapelte Scheite, darin ein Pfahl, Flammen
          const hw = PROP.pyre.w / 2;
          glow(c, L.fireGlow, o.x, G - 30, 220, 160, 0.6 + 0.15 * Math.sin(t * 9 + o.x));
          if (warnOnly) break;
          box(c, snap(o.x) - 2, G - 86, 4, 86, '#2a1a10');
          for (let i = 0; i < 4; i++) {
            const y = G - 8 - i * 8, w = hw * 2 - i * 10;
            box(c, snap(o.x - w / 2) - 2, y - 2, w + 4, 10, INK);
            box(c, snap(o.x - w / 2), y, w, 6, i % 2 ? '#5a3a22' : '#6a4a2a');
            box(c, snap(o.x - w / 2), y, 4, 6, '#8a6a42');
          }
          for (let i = 0; i < 5; i++) {
            const fx = o.x - hw * 0.7 + i * hw * 0.35, fl = Math.floor(t * 12 + i * 3) % 3;
            const fh = 26 + ((i * 7) % 3) * 8 + fl * 4;
            box(c, snap(fx) - 4, G - 30 - fh, 8, fh, '#c8341a');
            box(c, snap(fx) - 2, G - 26 - fh * 0.7, 4, fh * 0.6, '#ff8a2a');
            box(c, snap(fx) - 2, G - 22 - fh * 0.35, 4, fh * 0.3, '#ffe080');
          }
          break;
        }
        case 'ice': {         // Eisfläche: blaues Eis mit Rissen und Glanzlicht
          if (warnOnly) break;
          const hw = PROP.ice.w / 2;
          pixEllipse(c, o.x, G + 2, hw + 2, 7, INK);
          pixEllipse(c, o.x, G + 2, hw, 6, '#5a8ab0');
          pixEllipse(c, o.x, G + 1, hw - 6, 4, '#a8d4f0');
          pixEllipse(c, o.x - 16, G, hw - 40, 2, '#e8f6ff');
          for (const [dx, w] of [[-40, 14], [10, 18], [36, 10]]) box(c, snap(o.x + dx), G + 1, w, 1, '#4a7aa0');
          const q = (t * 0.4 + o.x * 0.001) % 1;   // Glanzlicht wandert über das Eis
          box(c, snap(o.x - hw + 10 + q * (hw * 2 - 20)), G, 6, 1, '#ffffff');
          break;
        }
        case 'egg': {         // Drachenei: rotgoldene Schuppenschale im Münznest, die kurz vor dem Schlüpfen zittert und reißt
          if (warnOnly) break;
          const x = snap(o.x + (o.wob > 0 ? Math.round(Math.sin(t * 60) * 2) : 0)), crack = clamp(1 - o.hatchT / 8, 0, 1);
          glow(c, L.goldGlow, o.x, G - 20, 70, 60, 0.25 + 0.1 * Math.sin(t * 3 + o.x));
          const E = eggPics || bakeEgg(), nx = snap(o.x);
          c.drawImage(E.shell[crack > 0.6 ? 2 : crack > 0.2 ? 1 : 0].c, x - EGG.w / 2, G - EGG.h, EGG.w, EGG.h);
          c.drawImage(E.nest.c, nx - 36, G - 20, 72, 24);
          if (crack > 0.6) glow(c, L.fireGlow, x, G - 28, 50, 50, blink ? 0.8 : 0.4);
          break;
        }
        case 'mirror': {      // Runenspiegel: Steinrahmen auf einem Sockel, die Spiegelseite leuchtet zur Seite o.face
          if (warnOnly) break;
          const x = snap(o.x), H = PROP.mirror.h, f = o.face, k = o.turn > 0 ? 1 - o.turn / 0.25 : 1;
          box(c, x - 16, G - 10, 32, 10, INK); box(c, x - 14, G - 8, 28, 6, '#4a4058');
          box(c, x - 8, G - H - 4, 16, H - 4, INK);
          box(c, x - 6, G - H - 2, 12, H - 8, '#5a5070');
          const pw = Math.max(2, Math.round(6 * k));
          box(c, f > 0 ? x : x - pw, G - H + 2, pw, H - 16, o.flash > 0 ? '#ffffff' : '#c8b0ff');
          box(c, f > 0 ? x + pw - 2 : x - pw, G - H + 6, 2, H - 26, '#ffffff');
          for (let i = 0; i < 4; i++) box(c, x - 2, G - H + 10 + i * 18, 4, 4, Math.floor(t * 3 + i) % 4 ? '#7a5ad8' : '#e0c8ff');
          if (o.hits > 0) { box(c, x - 4, G - H + 20, 2, 18, INK); box(c, x - 2, G - H + 36, 2, 10, INK); }
          glow(c, L.arcaneGlow, o.x + f * 10, G - H / 2, 60, H * 1.2, (o.flash > 0 ? 0.9 : 0.3) + 0.1 * Math.sin(t * 4));
          break;
        }
        case 'bones': {       // Knochenhügel: Gebeine und Schädel aufgetürmt
          if (warnOnly) break;
          const x = snap(o.x), k = 1 - o.kicks * 0.3;
          pixEllipse(c, x, G - 6, 26, 12 * k + 2, INK);
          pixEllipse(c, x, G - 6, 24, 11 * k, '#8a7e66');
          pixEllipse(c, x - 4, G - 10 * k, 16, 7 * k, '#b8ac90');
          for (const [dx, dy, w, a] of [[-18, -8, 18, 0.3], [4, -14, 16, -0.4], [-6, -4, 22, 0.1], [10, -6, 14, 0.6]]) {
            c.save(); c.translate(x + dx, G + dy * k); c.rotate(a);
            box(c, -w / 2, -2, w, 4, INK); box(c, -w / 2 + 1, -1, w - 2, 2, '#e8e0c8');
            box(c, -w / 2 - 1, -3, 3, 6, '#e8e0c8'); box(c, w / 2 - 2, -3, 3, 6, '#e8e0c8');
            c.restore();
          }
          pixEllipse(c, x + 6, G - 22 * k - 4, 8, 7, INK); pixEllipse(c, x + 6, G - 22 * k - 4, 7, 6, '#e8e0c8');
          box(c, x + 2, G - 24 * k - 4, 3, 3, INK); box(c, x + 8, G - 24 * k - 4, 3, 3, INK);
          break;
        }
        case 'tidepool': {    // Gezeitentümpel: dunkles Salzwasser zwischen Kieseln, Wellenringe, Gischtfunkeln
          if (warnOnly) break;
          const hw = PROP.tidepool.w / 2;
          pixEllipse(c, o.x, G + 2, hw + 2, 8, INK);
          pixEllipse(c, o.x, G + 2, hw, 7, '#1a3448');
          pixEllipse(c, o.x, G + 1, hw - 8, 5, '#2a5470');
          pixEllipse(c, o.x - 10, G, hw - 30, 2, '#5a8aa8');
          for (let i = 0; i < 4; i++) {      // Wellenringe
            const q = (t * 0.6 + i * 0.25) % 1, r = (hw - 10) * q;
            c.save(); c.globalAlpha *= stepA(1 - q);
            box(c, snap(o.x - r), G + 1, 4, 1, '#a8d8f0'); box(c, snap(o.x + r) - 4, G + 1, 4, 1, '#a8d8f0');
            c.restore();
          }
          for (const [dx, w] of [[-hw - 6, 10], [hw - 4, 12], [-hw + 22, 6]]) { box(c, snap(o.x + dx), G - 2, w, 4, '#3a3a40'); box(c, snap(o.x + dx), G - 2, w, 1, '#6a6a72'); }
          if (blink && Math.sin(t * 3 + o.x) > 0.6) box(c, snap(o.x + Math.sin(t * 7) * hw * 0.6), G - 1, 2, 2, '#ffffff');
          break;
        }
        case 'catapult': {    // Verwaistes Katapult: Holzgestell auf Rädern, gespannter Wurfarm mit Löffel
          if (warnOnly) break;
          const x = snap(o.x), d = o.fired ? o.dir : 1, arm = o.fired ? o.arm : 0;
          for (const s of [-1, 1]) { pixEllipse(c, x + s * 20, G - 10, 10, 10, INK); pixEllipse(c, x + s * 20, G - 10, 8, 8, '#4a3220'); box(c, x + s * 20 - 1, G - 11, 2, 2, '#8a929a'); }
          box(c, x - 30, G - 22, 60, 8, INK); box(c, x - 28, G - 20, 56, 4, '#5a4026');
          box(c, x - 4, G - 58, 8, 38, INK); box(c, x - 2, G - 56, 4, 36, '#6a4a2a');
          box(c, x - 14, G - 62, 28, 6, INK); box(c, x - 12, G - 60, 24, 2, '#7a5a34');
          // Wurfarm: gespannt liegt er flach nach hinten, ausgelöst steht er steil in Wurfrichtung
          const ang = lerp(-d * 1.25, d * 0.25, easeOut(arm));
          c.save(); c.translate(x, G - 56); c.rotate(ang);
          box(c, -3, -54, 6, 58, INK); box(c, -1, -52, 2, 54, '#8a6a3a');
          box(c, -9, -62, 18, 10, INK); box(c, -7, -60, 14, 6, '#5a4026');
          if (!o.fired) { pixEllipse(c, 0, -62, 8, 7, INK); pixEllipse(c, 0, -62, 6, 5, '#7a7068'); box(c, -2, -65, 2, 2, '#a8a098'); }
          c.restore();
          if (!o.fired) box(c, x - 1, G - 54, 2, 10, '#c8b890');   // gespannte Sehne
          break;
        }
        case 'quicksand': {
          if (warnOnly) break;
          const hw = PROP.quicksand.w / 2;
          pixEllipse(c, o.x, G + 2, hw, 9, INK);
          pixEllipse(c, o.x, G + 2, hw - 2, 8, '#2a2418');
          pixEllipse(c, o.x, G + 1, hw - 12, 6, '#4a3e2a');
          pixEllipse(c, o.x, G + 1, hw - 30, 4, '#5a4c32');
          for (let i = 0; i < 5; i++) {      // Strudel: Schlieren kreisen langsam
            const a = t * 0.9 + i * 1.26, r = (hw - 18) * (0.4 + 0.12 * i);
            box(c, snap(o.x + Math.cos(a) * r) - 4, snap(G + 1 + Math.sin(a) * 4), 8, 2, i % 2 ? '#6a5a3a' : '#3a3020');
          }
          const b = (t * 1.3 + o.x * 0.01) % 1;   // eine Blase steigt und platzt
          if (b < 0.7) pixEllipse(c, o.x + 20 * Math.sin(o.x + Math.floor(t * 1.3 + o.x * 0.01)), G - 2, 2 + b * 4, 1 + b * 3, '#8a7a4a');
          break;
        }
        case 'keg': {
          const K = PROP.keg;
          if (o.fuse > 0) {
            outlineRing(c, o.x, G, K.r, '#ff7a2a', 1 - o.fuse / (o.fuseMax || K.fuse), !!blink);
            glow(c, L.fireGlow, o.x + 2, G - 40, 40, 40, blink ? 1 : 0.5);
          }
          if (warnOnly) break;
          if (o.state === 'roll') {          // rollt: liegend, man sieht den Boden mit den Reifen
            const X = snap(o.x), Y = G - 16, a = o.spin / 16;
            pixEllipse(c, X, Y, 16, 16, INK);
            pixEllipse(c, X, Y, 14, 14, '#6a3e1c');
            pixEllipse(c, X, Y, 10, 10, '#4a4a52');
            pixEllipse(c, X, Y, 8, 8, '#7a4a22');
            for (const d of [0, Math.PI / 2]) {
              box(c, snap(X + Math.cos(a + d) * 6) - 2, snap(Y + Math.sin(a + d) * 6) - 2, 4, 4, '#3a2210');
              box(c, snap(X - Math.cos(a + d) * 6) - 2, snap(Y - Math.sin(a + d) * 6) - 2, 4, 4, '#3a2210');
            }
            break;
          }
          const X = snap(o.x);
          box(c, X - 15, G - 34, 30, 34, INK);
          box(c, X - 13, G - 32, 26, 32, '#7a4a22');
          box(c, X - 13, G - 32, 4, 32, '#9a6a32');
          box(c, X + 5, G - 32, 4, 32, '#5a3418');
          box(c, X - 14, G - 28, 28, 4, '#4a4a52');
          box(c, X - 14, G - 10, 28, 4, '#4a4a52');
          box(c, X - 5, G - 22, 10, 8, '#2a1a0e');          // Brandzeichen
          box(c, X - 3, G - 20, 6, 4, '#c83a14');
          box(c, X + 2, G - 40, 2, 6, '#c8b890');           // Lunte
          if (o.fuse > 0) box(c, X + 1, G - 42, 4, 4, blink ? '#ffffff' : '#ffd34a');
          break;
        }
        case 'fissure': {
          const F = PROP.fissure, hw = F.w / 2;
          if (o.warn > 0) {
            const q = 1 - o.warn / F.warn, hot = !!blink || q > 0.7;
            outlineRing(c, o.x, G, hw + 10, hot ? '#ffb35a' : '#c84a1a', q, hot);
            glow(c, L.fireGlow, o.x, G - 4, F.w * 1.8, 34, 0.4 + q * 0.6);
          }
          if (warnOnly) break;
          const hot = o.open > 0;
          glow(c, L.fireGlow, o.x, G - 4, F.w * 1.4, 26, hot ? 0.9 : 0.25 + 0.1 * Math.sin(t * 3 + o.x));
          for (const [dx, w, dy] of [[-hw, 14, 0], [-hw + 12, 12, 2], [-hw + 22, 16, 0], [-6, 14, 2], [6, 14, 0], [18, 12, 2], [hw - 14, 14, 0]]) {
            box(c, snap(o.x + dx) - 2, G - 2 + dy, w + 4, 6, INK);          // gezackter Riss im Boden
            box(c, snap(o.x + dx), G + dy, w, 2, hot ? '#ffe080' : blink && o.warn > 0 ? '#ffb35a' : '#a8341a');
          }
          if (hot) {        // Glut schießt hoch
            const q = 1 - o.open / F.open, hh = snap(96 * Math.min(1, (1 - q) * 3) * (0.8 + 0.2 * Math.sin(t * 30)));
            glow(c, L.fireGlow, o.x, G - hh / 2, F.w * 2, hh + 50, 1);
            box(c, o.x - hw + 6, G - hh, F.w - 12, hh, '#ff5a1e');
            box(c, o.x - hw + 14, G - hh + 8, F.w - 28, Math.max(0, hh - 8), '#ffa030');
            box(c, o.x - 6, G - hh + 18, 12, Math.max(0, hh - 18), '#ffe080');
          }
          break;
        }
      }
      if (q < 1) c.restore();
    }
  }

  // Wankende Säule im eigenen Koordinatensystem (Fußpunkt 0/0); cracks = bisherige Tritte
  function drawColumnShape(c, cracks) {
    box(c, -24, -16, 48, 16, INK);
    box(c, -22, -14, 44, 14, '#6a5a50');
    box(c, -22, -14, 44, 2, '#8a7a6e');
    box(c, -16, -150, 32, 136, INK);
    box(c, -14, -148, 28, 134, '#7a6a5e');
    box(c, -14, -148, 6, 134, '#9a8a7c');
    box(c, 6, -148, 4, 134, '#5e5046');
    for (let y = -136; y < -20; y += 28) box(c, -14, y, 28, 2, '#5e5046');   // Fugen der Trommeln
    box(c, -24, -162, 48, 14, INK);
    box(c, -22, -160, 44, 10, '#6a5a50');
    box(c, -22, -160, 44, 2, '#8a7a6e');
    box(c, -10, -172, 12, 12, '#5e5046');                                      // Rest des Gebälks
    box(c, -2, -110, 4, 10, '#5a1a14');                                       // alter Blutfleck
    if (cracks > 0) {                                                         // nach dem ersten Tritt: ein klaffender Riss
      for (const [x, y] of [[-12, -96], [-8, -90], [-4, -84], [-6, -78], [-2, -72], [2, -66], [0, -60]]) box(c, x, y, 4, 6, '#2a201c');
    }
  }

  function drawPincer(c, g, t) {
    const pc = g.pincer, fx = g.pincerFx;
    if (pc) {   // Warnkreise wie bei den Gefahrenzonen, aber rot und unter den Angreifern mitwandernd
      const q = 1 - pc.t / PINCER.gather, hot = Math.floor(t * 10) % 2 === 0;
      for (const e of [pc.a, pc.b]) outlineRing(c, e.x, GROUND_Y, e.w / 2 + 14, hot ? '#ff6a4a' : '#c8281a', q, hot);
    }
    if (!fx) return;
    const k = Math.min(1, fx.t / 0.2);
    const a = fx.t > fx.dur - 0.2 ? Math.max(0, (fx.dur - fx.t) / 0.2) : 1;
    const x0 = Math.min(fx.a.x, fx.b.x) - 40, x1 = Math.max(fx.a.x, fx.b.x) + 40, mid = (x0 + x1) / 2;
    const blink = Math.floor(t * 14) % 2;
    c.save(); c.globalAlpha *= stepA(a);
    glow(c, L.redAura, mid, GROUND_Y - 2, (x1 - x0) * k + 40, 40, 0.5);
    for (let x = x0; x < x1; x += 14) {
      if (x > x0 + (mid - x0) * k && x < x1 - (x1 - mid) * k) continue;
      const i = Math.round((x - x0) / 14);
      box(c, x - 1, GROUND_Y - 5, 12, 8, INK);
      box(c, x, GROUND_Y - 4, 10, 6, (i + blink) % 2 ? '#ffffff' : '#ff3a1a');
    }
    c.restore();
  }

  // Gefahren, die vor dem Boss liegen müssen: Azhuls Geisterhände greifen vor den Sarkophagen aus dem Boden, die mit
  // dem Boss gezeichnet werden. Im Bosskampf kommen sie deshalb in einem eigenen Durchgang nach drawBoss (front).
  const HAZARD_FRONT = new Set(['ghosthand']);
  function drawHazards(c, g, t, warnOnly = false, front = false) {
    for (const h of g.hazards) {
      if (!warnOnly && g.boss && HAZARD_FRONT.has(h.kind) !== front) continue;
      const blink = Math.floor(t * 12) % 2;
      switch (h.kind) {
        case 'ratcarpet':     // Rattenteppich des Rattenkönigs (js/bosses.js): gezeichnet wie die Welle, nur aus Ratten
        case 'wave': {        // Wurzelwelle: Erdbrocken, die aus dem Boden brechen
          if (warnOnly || h.delay > 0) break;
          // an der Wand und im Bannkreis wimmelt der Teppich auf der Stelle: die Ratten schauen durcheinander
          const mill = h.wait > 0 || h.held;
          if (h.rats && Sprites.has('ratkingrat', 'crawl0')) {   // Rattenteppich des Rattenkönigs (Sprites)
            for (let i = 0; i < 11; i++) {
              if (h.len < (i % 6) * 16) continue;      // der Pulk quillt erst nach und nach aus dem König (js/bosses.js)
              const x = h.x - h.dir * (i % 6) * 16 + (mill ? Math.sin(t * 9 + i * 2.3) * 6 : 0), y = GROUND_Y - Math.floor(i / 6) * 8;
              drawSpriteAt(c, Sprites.get('ratkingrat', (i % 3 ? 'crawl' : 'grey') + (Math.floor(t * 14 + i) % 2), { flip: mill ? (i + Math.floor(t * 3)) % 2 === 0 : h.dir < 0 }), x, y);
            }
            break;
          }
          if (h.rats) {        // Rattenteppich des Rattenkönigs: ein Pulk Ratten am Boden
            for (let i = 0; i < 9; i++) {
              const x = h.x - h.dir * (i % 5) * 9 + (mill ? Math.sin(t * 9 + i * 2.3) * 5 : 0), y = GROUND_Y - 4 - Math.floor(i / 5) * 6 - (Math.floor(t * 14 + i) % 2) * 2;
              box(c, snap(x - 7), snap(y - 4), 14, 6, i % 2 ? '#4a3e32' : '#5a4a3a');
              box(c, snap(x + h.dir * 7 - 2), snap(y - 4), 4, 4, '#3a3028');
              box(c, snap(x - h.dir * 12), snap(y), 6, 2, '#b87a72');
            }
            break;
          }
          for (let i = 0; i < 4; i++) {
            const x = h.x - h.dir * i * 12, hh = [22, 16, 10, 6][i];
            box(c, x - 6, GROUND_Y - hh, 12, hh, i % 2 ? '#5a3a1e' : '#7a5a2e');
            box(c, x - 4, GROUND_Y - hh, 6, 2, '#a08050');
          }
          break;
        }
        case 'puddle': {      // Giftlache
          if (warnOnly) break;
          const a = h.t > h.life - 0.6 ? (h.life - h.t) / 0.6 : Math.min(1, h.t * 4);
          c.save(); c.globalAlpha *= stepA(a);
          const pw = h.w || HAZARD.puddle.w;   // die erwachte Sumpfhexe wirft größere Lachen
          const B = h.blight;                   // Fäulnislache (Seuche im Pestdorf)
          glow(c, B ? L.blightGlow : L.poisonGlow, h.x, GROUND_Y - 4, pw * 1.6, 40, 0.7);
          pixEllipse(c, h.x, GROUND_Y + 2, pw / 2, 7, B ? '#2a3414' : '#3a1450');
          pixEllipse(c, h.x, GROUND_Y + 1, pw / 2 - 6, 5, B ? '#5a7a2a' : '#6a2a9a');
          pixEllipse(c, h.x - 12, GROUND_Y, 10, 2, B ? '#9ab04a' : '#a860d8');
          c.restore();
          break;
        }
        case 'gravebreak': {  // Grabbruch: aufspringende Erde, darüber ein Warnkreis
          if (h.t < 0) break;
          outlineRing(c, h.x, GROUND_Y, 30, '#8affd8', clamp(h.t / h.warn, 0, 1), !!blink);
          if (warnOnly) break;
          for (let i = 0; i < 3; i++) box(c, snap(h.x - 14 + i * 12), GROUND_Y - 4 - ((i + Math.floor(t * 14)) % 2) * 4, 8, 4, '#5a4a3a');
          break;
        }
        case 'rattide': {     // Rattenflut: der Schwarm rauscht am Boden heran
          if (h.t < h.warn) {
            const ex = h.dir > 0 ? g.cam.x + 30 : g.cam.x + VIEW_W - 30;
            if (blink) text(c, '!!', ex, GROUND_Y - 40, { scale: 3, color: '#ff3a2a' });
            break;
          }
          if (warnOnly) break;
          const band = INCIDENT.rattide.band;
          if (Sprites.has('ratkingrat', 'crawl0')) {
            for (let i = 0; i < 22; i++) {
              const x = h.x - h.dir * ((i * 37) % band), y = GROUND_Y - ((i * 13) % 3) * 6;
              drawSpriteAt(c, Sprites.get('ratkingrat', (i % 3 ? 'crawl' : 'grey') + (Math.floor(t * 16 + i) % 2), { flip: h.dir < 0 }), x, y);
            }
            break;
          }
          for (let i = 0; i < 22; i++) {
            const x = h.x - h.dir * ((i * 37) % band), y = GROUND_Y - 4 - ((i * 13) % 3) * 4 - (Math.floor(t * 16 + i) % 2) * 2;
            box(c, snap(x - 6), snap(y - 4), 12, 6, i % 3 ? '#4a3e32' : '#5a4a3a');
            box(c, snap(x + h.dir * 6 - 2), snap(y - 4), 4, 4, '#3a3028');
            box(c, snap(x - h.dir * 11), snap(y), 6, 2, '#b87a72');
          }
          break;
        }
        case 'boulder': {     // Brocken des Katapults: Warnband am Einschlag, der Stein im hohen Bogen
          if (!h.struck) {
            const q = h.t / h.warn, hot = !!blink || q > 0.7;
            outlineRing(c, h.x, GROUND_Y, h.r, hot ? '#ffd0a0' : '#c87a3a', q, hot);
            if (warnOnly) break;
            const bx = lerp(h.x0, h.x, q), by = GROUND_Y - 60 - Math.sin(q * Math.PI) * 300 + q * 50;
            pixEllipse(c, bx, by, 13, 12, INK); pixEllipse(c, bx, by, 11, 10, '#6a6058'); pixEllipse(c, bx - 3, by - 3, 4, 3, '#9a9088');
          }
          break;
        }
        case 'hatch': {       // Lukendeckel des Wrackplünderers: flach kreiselnde Bohlenscheibe auf Kniehöhe
          if (warnOnly) break;
          // am Wendepunkt sinkt er kurz ab und wippt nach
          const y = GROUND_Y - (h.phase === 'hold' ? 10 + Math.round(Math.sin(h.spin * 3)) : 14), hw = 20 + Math.round(Math.cos(h.spin) * 4);
          shadow(c, h.x, 18, 12);
          pixEllipse(c, h.x, y, hw + 2, 8, INK);
          pixEllipse(c, h.x, y, hw, 6, '#5a4026');
          for (let i = -1; i <= 1; i++) box(c, snap(h.x + i * 10 + Math.sin(h.spin + i) * 3) - 1, y - 5, 2, 10, '#2e2014');
          box(c, snap(h.x - 6), y - 1, 12, 2, '#8a929a');   // Eisenband
          break;
        }
        case 'volley': {      // Pfeilregen: Warnband am Boden, dann fallen die Pfeile
          if (h.delay > 0) break;
          if (!h.struck) {
            const q = h.t / h.warn, hot = !!blink || q > 0.7;
            outlineRing(c, h.x, GROUND_Y, h.w / 2, hot ? '#ffd0a0' : '#d06a4a', q, hot);
            if (warnOnly) break;
            // die Pfeile fallen schon sichtbar aus dem Himmel
            const k = clamp((q - 0.55) / 0.45, 0, 1);
            if (k > 0) {
              for (let i = 0; i < 9; i++) {
                const x = snap(h.x - h.w / 2 + ((i * 41) % h.w)), y = snap(lerp(GROUND_Y - 520, GROUND_Y - 8, k) - (i % 3) * 30);
                box(c, x, y - 18, 2, 18, '#3a2e22'); box(c, x - 1, y, 4, 3, '#c8ccd4'); box(c, x - 2, y - 22, 6, 3, '#d8d0c0');
              }
            }
          } else if (!warnOnly) {
            const q = (h.t - h.warn) / 0.4;
            c.save(); c.globalAlpha *= stepA(1 - q);
            for (let i = 0; i < 12; i++) {   // steckende Pfeile
              const x = snap(h.x - h.w / 2 + ((i * 37) % h.w));
              box(c, x, GROUND_Y - 14, 2, 14, '#3a2e22'); box(c, x - 2, GROUND_Y - 16, 6, 3, '#d8d0c0');
            }
            c.restore();
          }
          break;
        }
        case 'wyrmband': {    // Feuerband aus der Höhe: Warnband (beim Drachenschatten zieht ein Schatten darüber), dann Flammen
          if (h.delay > 0) break;
          const hw = h.w / 2;
          if (h.t < h.warn) {
            const q = h.t / h.warn, hot = !!blink || q > 0.7;
            outlineRing(c, h.x, GROUND_Y, hw, hot ? '#ffe0a0' : '#ff7a2a', q, hot);
            if (warnOnly) break;
            if (h.shadow) {     // Drachenschatten: ein dunkler Schemen zieht über die Arena
              const sx = h.x + (h.dir || 1) * lerp(-VIEW_W * 0.6, VIEW_W * 0.6, q);
              c.save(); c.globalAlpha *= 0.35;
              pixEllipse(c, sx, GROUND_Y + 2, 180, 10, '#000000');
              pixEllipse(c, sx - (h.dir || 1) * 60, GROUND_Y + 2, 70, 6, '#000000');
              c.restore();
            }
            break;
          }
          if (warnOnly) break;
          const a = clamp((h.warn + h.burn - h.t) / 0.25, 0, 1);
          c.save(); c.globalAlpha *= stepA(a); c.globalCompositeOperation = 'lighter';
          glow(c, L.fireGlow, h.x, GROUND_Y - 90, h.w * 1.3, 260, 0.9);
          for (let i = 0; i < Math.round(h.w / 26); i++) {
            const fx = h.x - hw + 13 + i * 26 + Math.sin(t * 9 + i) * 4;
            flame(c, fx, GROUND_Y, 12, 60 + ((i * 37) % 50) + Math.sin(t * 14 + i * 2) * 14, Math.sin(t * 11 + i) * 4, i % 2 ? 'rgba(255,140,40,0.7)' : 'rgba(255,200,80,0.6)');
          }
          c.restore();
          break;
        }
        case 'gravwell': {    // Schwerkraftkugel: dunkler Kern mit violettem Sog-Ring
          const pull = h.t >= GRAVWELL.fly && h.t < GRAVWELL.fly + GRAVWELL.pull;
          if (pull) outlineRing(c, h.x, GROUND_Y, h.r, blink ? '#e0c8ff' : '#8a5ad8', (h.t - GRAVWELL.fly) / GRAVWELL.pull, !!blink);
          if (warnOnly || h.done) break;
          const s = pull ? 1 + 0.15 * Math.sin(t * 20) : 0.8;
          glow(c, L.arcaneGlow, h.x, h.y, 90 * s, 90 * s, 0.9);
          pixEllipse(c, h.x, h.y, 13 * s, 13 * s, INK);
          pixEllipse(c, h.x, h.y, 11 * s, 11 * s, '#1a0a3a');
          pixEllipse(c, h.x - 3, h.y - 3, 4, 4, '#a070ff');
          if (pull) for (let i = 0; i < 6; i++) {
            const an = t * 4 + i * Math.PI / 3, r = 20 + ((t * 40 + i * 9) % 26);
            box(c, snap(h.x + Math.cos(an) * r), snap(h.y + Math.sin(an) * r * 0.6), 2, 2, i % 2 ? '#e0c8ff' : '#a070ff');
          }
          break;
        }
        case 'timeban': {     // Zeitbann: ein Kreis am Boden, darüber stehende Funken und eine fahle Kuppel
          const a = clamp(Math.min(h.t * 4, (h.life - h.t) / 0.4), 0, 1);
          c.save(); c.globalAlpha *= stepA(a);
          outlineRing(c, h.x, GROUND_Y, h.r, '#a080e0', null, false);
          if (!warnOnly) {
            c.globalCompositeOperation = 'lighter';
            glow(c, L.arcaneGlow, h.x, GROUND_Y - 60, h.r * 2, 180, 0.35 + 0.08 * Math.sin(t * 2));
            for (let i = 0; i < 12; i++) {      // Zeiger einer Uhr am Boden: drehen sich langsam
              const an = t * 0.6 + i * Math.PI / 6;
              box(c, snap(h.x + Math.cos(an) * h.r * 0.9), snap(GROUND_Y + Math.sin(an) * h.r * 0.2), 4, 2, i % 3 ? '#8a6ad8' : '#e8e0ff');
            }
          }
          c.restore();
          break;
        }
        case 'rime': {        // Raureif: vereister Boden unter dem Barbaren
          if (h.delay > 0) { outlineRing(c, h.x, GROUND_Y, h.w / 2, '#a8dcff', null, !!blink); break; }
          if (warnOnly) break;
          const a = h.t > h.life - 0.5 ? (h.life - h.t) / 0.5 : Math.min(1, h.t * 5);
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          pixEllipse(c, h.x, GROUND_Y + 1, h.w / 2, 5, '#8ac8f0');
          pixEllipse(c, h.x, GROUND_Y, h.w / 2 - 6, 3, '#d8f0ff');
          box(c, snap(h.x - h.w / 4), GROUND_Y - 1, 8, 1, '#ffffff');
          c.restore();
          break;
        }
        case 'snowball': {    // Schneewalze: ein wachsender Schneeball rollt über den Boden
          if (h.delay > 0 || warnOnly) break;
          const r = h.r, cy = GROUND_Y - r;
          pixEllipse(c, h.x, cy, r + 2, r + 2, INK);
          pixEllipse(c, h.x, cy, r, r, '#d8e4f0');
          pixEllipse(c, h.x - r * 0.3, cy - r * 0.3, r * 0.55, r * 0.5, '#ffffff');
          for (let i = 0; i < 3; i++) {   // Klumpen drehen sich mit
            const a = h.spin + i * 2.1;
            box(c, snap(h.x + Math.cos(a) * r * 0.6) - 2, snap(cy + Math.sin(a) * r * 0.6) - 2, 4, 4, '#a8bcd0');
          }
          for (const e of h.carry) if (!e.dead) box(c, snap(e.x) - 3, snap(cy - r * 0.2), 6, 6, e.T.blood[0]);
          break;
        }
        case 'dustdevil': {   // Staubteufel: ein schmaler Wirbel aus Sand
          if (h.delay > 0) break;
          if (warnOnly) { outlineRing(c, h.x, GROUND_Y, DEVIL.r, '#e0c090', null, !!blink); break; }
          glow(c, L.sandGlow, h.x, GROUND_Y - 40, 70, 110, 0.5);
          for (let i = 0; i < 9; i++) {
            const y = GROUND_Y - 4 - i * 9, w = 8 + i * 3, off = Math.sin(h.spin + i * 0.8) * (3 + i);
            box(c, snap(h.x - w / 2 + off), snap(y), w, 4, i % 2 ? '#c8a070' : '#a88050');
          }
          break;
        }
        case 'splinters': {   // Knochensplitter des Knochenhügels: ein Fächer fliegt in Blickrichtung
          if (warnOnly) break;
          for (let i = 0; i < h.n; i++) {
            const x = h.x + h.dir * h.front * (0.75 + i * 0.06), y = GROUND_Y - 20 - i * 12 + h.front * (i - 2) * 0.04;
            box(c, snap(x) - 6, snap(y), 12, 2, '#e8e0c8'); box(c, snap(x + h.dir * 6) - 1, snap(y) - 1, 2, 4, '#ffffff');
          }
          break;
        }
        case 'avalanche': {   // Lawine: Grollen am Rand, dann rauscht ein Schneebrett über den Boden
          if (h.t < h.warn) {
            const ex = h.dir > 0 ? g.cam.x + 30 : g.cam.x + VIEW_W - 30;
            if (blink) text(c, '!!', ex, GROUND_Y - 40, { scale: 3, color: '#e4f0ff' });
            break;
          }
          if (warnOnly) break;
          const W = INCIDENT.avalanche.band, x0 = h.x - h.dir * W;
          glow(c, L.frostGlow, h.x - h.dir * W / 2, GROUND_Y - 30, W * 1.4, 110, 0.6);
          for (let i = 0; i < W; i += 8) {
            const x = x0 + h.dir * i, k = i / W;
            const hh = snap(10 + k * 44 + Math.sin(t * 7 + i * 0.1) * 5);
            box(c, snap(x), GROUND_Y - hh, 8, hh, k > 0.85 ? '#ffffff' : i % 16 ? '#c8d8e8' : '#e4f0ff');
            box(c, snap(x), GROUND_Y - hh, 8, 2, '#ffffff');
          }
          break;
        }
        case 'sandstorm': {   // Sandsturm: kurz vorher Staub am Rand (die Sicht übernimmt drawStorm)
          if (h.t < h.warn && blink) text(c, '!!', h.dir > 0 ? g.cam.x + 30 : g.cam.x + VIEW_W - 30, GROUND_Y - 40, { scale: 3, color: '#e0c090' });
          break;
        }
        case 'stormsurge': {  // Springflut: Rauschen am Rand, dann rollt der Brecher über den Boden
          if (h.t < h.warn) {
            const ex = h.dir > 0 ? g.cam.x + 30 : g.cam.x + VIEW_W - 30;
            if (blink) text(c, '!!', ex, GROUND_Y - 40, { scale: 3, color: '#a8e0ff' });
            break;
          }
          if (warnOnly) break;
          const W = INCIDENT.stormsurge.band, x0 = h.x - h.dir * W;
          glow(c, L.seaGlow, h.x - h.dir * W / 2, GROUND_Y - 20, W * 1.4, 90, 0.6);
          for (let i = 0; i < W; i += 8) {
            const x = x0 + h.dir * i, k = i / W;
            const hh = snap(8 + k * 30 + Math.sin(t * 9 + i * 0.12) * 4);
            box(c, snap(x), GROUND_Y - hh, 8, hh, k > 0.85 ? '#d8f0ff' : i % 16 ? '#3a6a8a' : '#4a7aa0');
            box(c, snap(x), GROUND_Y - hh, 8, 2, '#e8f8ff');
          }
          break;
        }
        case 'grave': {       // offenes Grab des Totengräbers: dunkle Grube mit Erdwall
          if (warnOnly) break;
          const a = h.t > h.life - 0.5 ? (h.life - h.t) / 0.5 : Math.min(1, h.t * 5);
          const hw = PIT.w / 2;
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          pixEllipse(c, h.x, GROUND_Y + 3, hw, 7, '#0c0806');
          pixEllipse(c, h.x, GROUND_Y + 2, hw - 6, 4, '#000000');
          box(c, snap(h.x - hw - 6), GROUND_Y - 4, 10, 4, '#5a4a3a'); box(c, snap(h.x + hw - 4), GROUND_Y - 6, 12, 6, '#5a4a3a');
          box(c, snap(h.x - hw - 4), GROUND_Y - 6, 6, 2, '#7a6a50'); box(c, snap(h.x + hw - 2), GROUND_Y - 8, 8, 2, '#7a6a50');
          c.restore();
          break;
        }
        case 'barricade': {   // Bohlenbarrikade des Pestbüttels (rotes Pestkreuz), angeschlagen mit Rissen
          if (warnOnly) break;
          const a = h.t > h.life - 0.5 ? (h.life - h.t) / 0.5 : 1;
          const rise = Math.min(1, h.t * 6), H = snap(WALL.h * rise), x0 = snap(h.x - WALL.w / 2);
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          box(c, x0 - 2, GROUND_Y - H - 2, WALL.w + 4, H + 2, INK);
          for (let i = 0; i < 3; i++) box(c, x0 + i * 8, GROUND_Y - H, 6, H, i % 2 ? '#5a3e24' : '#7a5a3a');
          box(c, x0 - 4, GROUND_Y - H + 10, WALL.w + 8, 4, '#3a2a18');
          box(c, x0 - 4, GROUND_Y - 18, WALL.w + 8, 4, '#3a2a18');
          if (H > 30) { box(c, snap(h.x - 1), GROUND_Y - H + 18, 2, 14, '#b02020'); box(c, snap(h.x - 6), GROUND_Y - H + 22, 12, 2, '#b02020'); }
          if (h.hp < (h.hpMax || h.hp)) box(c, x0 + 4, GROUND_Y - H + 6, 2, H - 12, INK);
          c.restore();
          break;
        }
        case 'miasma': {      // Miasma: grüne Wolke, die dem Barbaren folgt
          if (warnOnly) break;
          const a = h.t > h.life - 0.8 ? (h.life - h.t) / 0.8 : Math.min(1, h.t * 3);
          glow(c, L.blightGlow, h.x, GROUND_Y - 40, h.r * 3, 140, clamp(a, 0, 1) * (0.8 + 0.15 * Math.sin(t * 5)));
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1) * 0.8);
          for (let i = 0; i < 6; i++) {
            const u = Math.sin(t * 1.3 + i * 1.7) * h.r * 0.6, v = 20 + ((i * 17 + t * 12) % 60);
            pixEllipse(c, h.x + u, GROUND_Y - v, 12 + (i % 3) * 4, 8, i % 2 ? '#7a9a3a' : '#5a7a2a');
          }
          c.restore();
          break;
        }
        case 'blightcloud': { // Fäulnis-Kreis des platzenden Seuchenkolosses
          if (warnOnly) break;
          const a = 1 - h.t / h.life;
          glow(c, L.blightGlow, h.x, GROUND_Y - 30, h.r * 2.6, 120, a);
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          pixEllipse(c, h.x, GROUND_Y + 1, h.r * (0.6 + 0.4 * h.t / h.life), 6, '#5a7a2a');
          c.restore();
          break;
        }
        case 'ember': {       // Glutspur eines brennenden Champions (Affix): glimmende Flecken am Boden
          if (warnOnly) break;
          const a = h.t > h.life - 0.5 ? (h.life - h.t) / 0.5 : Math.min(1, h.t * 6);
          const hw = AFFIX.blazing.w / 2;
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          glow(c, L.fireGlow, h.x, GROUND_Y - 4, AFFIX.blazing.w * 1.6, 30, 0.5 + 0.15 * Math.sin(t * 11 + h.x));
          pixEllipse(c, h.x, GROUND_Y + 1, hw, 4, '#3a1408');
          box(c, h.x - hw + 6, GROUND_Y, hw - 4, 2, blink ? '#ffb35a' : '#ff7a2a');
          box(c, h.x + 2, GROUND_Y - 2, hw - 8, 2, blink ? '#ff7a2a' : '#ffe080');
          c.restore();
          break;
        }
        case 'rift': {        // Erdriss (Grakhul): glühender Riss läuft nach beiden Seiten, brechende Schollen an der Front
          if (warnOnly) break;
          const a = h.hold ? 1 - h.hold / 0.5 : 1;
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          for (const s of [-1, 1]) {
            for (let d = 10; d < h.front; d += 8) {
              const x = h.x + s * d, j = ((d * 7) % 5) - 2;
              box(c, snap(x - 4), GROUND_Y - 1 + j, 8, 2, d > h.front - 24 ? '#ffe080' : blink ? '#ff7a2a' : '#c83a14');
            }
            if (!h.hold) {
              const fx = h.x + s * h.front;
              glow(c, L.fireGlow, fx, GROUND_Y - 8, 50, 30, 0.8);
              for (let i = 0; i < 3; i++) {
                const hh = [16, 11, 6][i];
                box(c, snap(fx - s * i * 10 - 5), GROUND_Y - hh, 10, hh, i % 2 ? '#5a4a3a' : '#7a6a50');
              }
            }
          }
          c.restore();
          break;
        }
        case 'ward': {        // Bannkreis des Blutbanns (Vesh'kar): Runenkreis am Boden, an den Rändern violette Lichtsäulen
          if (warnOnly) break;
          const a = h.t > h.life - 0.6 ? (h.life - h.t) / 0.6 : Math.min(1, h.t * 5);
          const hw = h.w, tick = Math.floor(t * 10);
          c.save(); c.globalAlpha *= stepA(clamp(a, 0, 1));
          glow(c, L.hexGlow, h.x, GROUND_Y - 10, hw * 2.4, 60, 0.55 + 0.15 * Math.sin(t * 5));
          pixEllipse(c, h.x, GROUND_Y + 2, hw, 7, '#1e0c2a');
          pixEllipse(c, h.x, GROUND_Y + 1, hw - 8, 4, '#3a1458');
          // Runen auf dem Ring, einzelne flackern auf
          const n = Math.max(8, Math.round(hw / 12));
          for (let i = 0; i < n; i++) {
            const x = snap(h.x - hw + 8 + (i / (n - 1)) * (hw * 2 - 16));
            const lit = (i + tick) % 4 === 0;
            box(c, x - 1, GROUND_Y - 3, 2, 5, lit ? '#f0d8ff' : '#a060e0');
            box(c, x - 3, GROUND_Y - 1, 6, 1, lit ? '#f0d8ff' : '#7a3ab8');
          }
          c.globalCompositeOperation = 'lighter';
          for (const s of [-1, 1]) {     // Lichtsäulen an den Rändern
            const x = snap(h.x + s * hw), ph = 50 + Math.round((Math.sin(t * 7 + s) * 0.5 + 0.5) * 20);
            box(c, x - 3, GROUND_Y - ph, 6, ph, 'rgba(160,80,255,0.35)');
            box(c, x - 1, GROUND_Y - ph + 6, 2, ph - 6, 'rgba(240,210,255,0.55)');
          }
          if (h.burn) glow(c, L.fireGlow, h.x, GROUND_Y - 8, hw * 2.2, 50, 0.45 + 0.2 * (tick % 2));   // brennender Bannkreis
          for (let i = 0; i < 5; i++) {   // aufsteigende Funken über dem Kreis
            const fx = snap(h.x - hw + ((i * 53 + tick * 7) % (hw * 2)));
            const fy = snap(GROUND_Y - ((t * 40 + i * 17) % 40));
            box(c, fx - 1, fy, 2, 2, i % 2 ? 'rgba(255,90,120,0.7)' : 'rgba(200,140,255,0.8)');
          }
          c.restore();
          break;
        }
        case 'crater': {      // Glutkrater des Barbaren: aufgerissener Boden mit glühenden Spalten
          if (warnOnly) break;
          const a = h.t > h.life - 0.6 ? (h.life - h.t) / 0.6 : Math.min(1, h.t * 6);
          const hw = CRATER.w / 2;
          c.save(); c.globalAlpha *= stepA(a);
          glow(c, L.fireGlow, h.x, GROUND_Y - 6, CRATER.w * 1.4, 50, 0.6 + 0.2 * Math.sin(t * 9));
          pixEllipse(c, h.x, GROUND_Y + 2, hw, 7, '#2a1410');
          pixEllipse(c, h.x, GROUND_Y + 1, hw - 10, 4, blink ? '#c83a14' : '#a02a10');
          for (const [dx, w] of [[-44, 18], [-14, 26], [20, 16], [46, 12]]) box(c, h.x + dx, GROUND_Y, w, 2, blink ? '#ffe080' : '#ffb35a');
          // flackernde Flammenzungen über den Spalten
          c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 9; i++) {
            const fx = h.x - hw + 10 + i * ((CRATER.w - 20) / 8);
            const fh = 6 + Math.round((Math.sin(t * 13 + i * 2.1) * 0.5 + 0.5) * 12) * 2 * (i % 2 ? 0.7 : 1);
            box(c, fx - 2, snap(GROUND_Y - fh), 4, snap(fh), i % 3 ? 'rgba(255,120,40,0.75)' : 'rgba(255,210,110,0.8)');
            box(c, fx - 1, snap(GROUND_Y - fh * 0.5), 2, snap(fh * 0.5), 'rgba(255,240,200,0.6)');
          }
          c.restore();
          break;
        }
        case 'bomb':          // liegende Bombe mit blinkender Lunte
          pixEllipse(c, h.x, GROUND_Y - 9, 11, 11, '#9a8a90');
          pixEllipse(c, h.x, GROUND_Y - 9, 9, 9, '#1a1418');
          pixEllipse(c, h.x - 2, GROUND_Y - 11, 4, 4, '#5a5058');
          glow(c, L.fireGlow, h.x + 3, GROUND_Y - 22, 40, 40, blink ? 1 : 0.5);
          box(c, h.x + 2, GROUND_Y - 24, 2, 6, blink ? '#ffffff' : '#ffd34a');
          outlineRing(c, h.x, GROUND_Y, h.r, '#ff7a2a', h.t / h.fuse, blink);
          break;
        case 'blast': {       // glühende Asche des Feuerimps, kurz vor dem Zerplatzen
          const q = h.t / h.fuse;
          glow(c, L.fireGlow, h.x, GROUND_Y - 20, 60 + q * 60, 60 + q * 60, blink ? 1 : 0.6);
          pixEllipse(c, h.x, GROUND_Y - 12, 8 + q * 4, 8 + q * 4, blink ? '#ffe080' : '#ff7a2a');
          outlineRing(c, h.x, GROUND_Y, h.r, '#ff4a1a', q, blink);
          break;
        }
        case 'ashfall': {     // Aschenregen (Heimsuchung): Warnkreis so breit wie der Glutfleck, fallende Funken
          const q = h.t / HAUNT.ashfall.warn, hot = !!blink || q > 0.7;
          outlineRing(c, h.x, GROUND_Y, AFFIX.blazing.w / 2, hot ? '#ffe080' : '#c8501a', q, hot);
          glow(c, L.fireGlow, h.x, GROUND_Y - 4, AFFIX.blazing.w * 1.6, 30, 0.2 + q * 0.5);
          if (!warnOnly) {
            const fy = snap(GROUND_Y - 220 * (1 - q));
            box(c, h.x - 3, fy - 8, 6, 8, '#5a3a30'); box(c, h.x - 2, fy - 6, 4, 4, hot ? '#ffe080' : '#ff7a2a');
          }
          break;
        }
        case 'bolt': {        // Blitzschlag (Aschenacht): fahlblauer Warnkreis, dann ein gezackter Strahl
          if (!h.struck) {
            const q = h.t / BOLT.warn, hot = !!blink || q > 0.7;
            outlineRing(c, h.x, GROUND_Y, BOLT.r + 6, hot ? '#e8f0ff' : '#7aa0e8', q, hot);
            glow(c, L.glyphGlow, h.x, GROUND_Y - 4, 90, 30, 0.3 + q * 0.5);
          } else if (!warnOnly) {
            const q = (h.t - BOLT.warn) / 0.35;
            c.save(); c.globalAlpha *= stepA(1 - q);
            glow(c, L.glyphGlow, h.x, GROUND_Y - 200, 160, 460, 1);
            let x = h.x, y = GROUND_Y;
            const rng = mulberry32(Math.floor(h.x) * 7 + Math.floor(h.t * 20));
            while (y > -40) {
              const nx = h.x + (rng() - 0.5) * 36, ny = y - 18 - rng() * 22;
              const x0 = Math.min(x, nx), w = Math.max(4, Math.abs(nx - x));
              box(c, x0 - 2, ny, w + 4, y - ny, '#9ab8ff');
              box(c, Math.round((x + nx) / 2) - 2, ny, 4, y - ny, '#ffffff');
              x = nx; y = ny;
            }
            pixEllipse(c, h.x, GROUND_Y + 2, BOLT.r, 6, '#c8d8ff');
            c.restore();
          }
          break;
        }
        case 'pillar': {      // Feuersäule: glühender Zielkreis, dann Flammen
          if (h.t < 0) break;   // Reihe der Feuersäulen: noch nicht an der Reihe
          if (!h.lit) {
            const q = h.t / HAZARD.pillar.warn;
            const hot = !!blink || q > 0.7;
            outlineRing(c, h.x, GROUND_Y, HAZARD.pillar.w / 2 + 8, hot ? '#ffb35a' : '#c84a1a', q, hot);
            glow(c, L.fireGlow, h.x, GROUND_Y - 4, 80, 30, 0.4 + q * 0.6);
          } else if (!warnOnly) {
            const q = (h.t - HAZARD.pillar.warn) / HAZARD.pillar.burn;
            const hh = 170 * Math.min(1, q * 4);
            glow(c, L.fireGlow, h.x, GROUND_Y - hh / 2, 120, hh + 60, 1);
            box(c, h.x - 16, GROUND_Y - hh, 32, hh, '#ff5a1e');
            box(c, h.x - 10, GROUND_Y - hh + 6, 20, hh - 6, '#ffa030');
            box(c, h.x - 4, GROUND_Y - hh + 14, 8, hh - 14, '#ffe080');
          }
          break;
        }
        default:              // Gefahren der Bosse (js/bossart.js)
          BA.hazard(c, h, t, warnOnly);
      }
    }
  }
  // flacher Warnkreis am Boden (Explosionsradius, Zielkreis): getönte Fläche, dunkle Kontur, kräftiger Farbring.
  // q (0…1, optional): Countdown – innere Füllung wächst bis zum Rand. hot: Aufblitzen (hellere Fläche, weißer Innenring)
  function outlineRing(c, x, y, r, col, q = null, hot = false) {
    if (bare) return;
    const X = snap(x), Y = snap(y), ry = Math.max(6, r * 0.22);
    c.save();
    c.fillStyle = col;
    c.globalAlpha = hot ? 0.26 : 0.16;
    c.beginPath(); c.ellipse(X, Y, r, ry, 0, 0, Math.PI * 2); c.fill();
    if (q !== null) {
      const k = clamp(q, 0, 1);
      if (k > 0.02) {
        c.globalAlpha = 0.3;
        c.beginPath(); c.ellipse(X, Y, r * k, ry * k, 0, 0, Math.PI * 2); c.fill();
      }
    }
    c.globalAlpha = 1;
    c.beginPath(); c.ellipse(X, Y, r, ry, 0, 0, Math.PI * 2);
    c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.strokeStyle = col; c.lineWidth = 4; c.stroke();
    if (hot) {
      c.strokeStyle = '#fff0c0'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(X, Y, Math.max(2, r - 4), Math.max(3, ry - 3), 0, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  // z: Tiefe (MOTE_Z in js/biomes.js) – 'back' und 'front' laufen mit eigenem Parallax (camX, Wackeln sx/sy in Weltpixeln)
  function drawParticles(c, g, z = 'play', camX = 0, sx = 0, sy = 0) {
    const Z = MOTE_Z[z], front = z === 'front';
    const ox = z === 'play' ? worldOX : Math.round(-camX * Z.par / 2) + sx, oy = z === 'play' ? worldOY : sy;
    // vorn nie über dem HUD und nie nah am Barbaren (Bildeinheiten)
    const px = g.player.x - camX, py = g.player.y - 45;
    // bei enger Sicht (Nebel, Sturm, Blendung, Albdruck) keine: einzelne Funken sähen in der Dunkelheit wie Geschosse aus
    const sight = !front ? 1 : hasEvent(g, 'fog') || stormOn(g) || g.player.blindT > 0 ? 0 : 1 - terrorK(g);
    if (sight <= 0) return;
    const clear = (pt) => {
      const x = pt.x - camX * Z.par;
      return pt.y < Z.top || pt.y > Z.bottom ? 0 : clamp((Math.hypot(x - px, pt.y - py) - Z.keep) / 40, 0, 1);
    };
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const add of [false, true]) {
      c.globalCompositeOperation = add ? 'lighter' : 'source-over';
      for (const pt of g.particles) {
        if (pt.add !== add || pt.z !== z) continue;
        const a = front ? clear(pt) * sight : 1;
        if (a <= 0) continue;
        c.globalAlpha = stepA(pt.life / pt.max * a);
        c.fillStyle = pt.color;
        const s = Math.max(1, Math.round(Math.max(1, pt.size / 2) * Z.size));
        c.fillRect(Math.round(pt.x / 2) + ox - (s >> 1), Math.round(pt.y / 2) + oy - (s >> 1), s, s);
      }
    }
    c.restore();
  }

  /* Trümmer zur Kamera (addDebris in js/entities.js): Brocken steigen auf, werden in Stufen größer und fallen unten aus dem Bild.
     Um den Barbaren, laufende Ankündigungen und Geschosse lösen sie sich auf, bei enger Sicht gibt es keine */
  const DEBRIS_R = [4, 6, 10, 15, 21], DEBRIS_COL = { stone: ['#2e2834', '#5a4e44', '#8a7a6a', '#b8a890'], wood: ['#2a1a10', '#4a3020', '#7a5232', '#a87a4a'] };
  const debrisStamps = {};
  function debrisStamp(kind, v, r) {
    const key = kind + v + '|' + r;
    if (debrisStamps[key]) return debrisStamps[key];
    // kantiger Brocken: sechs Ecken, je Kante eine Fläche im Licht von oben rechts, in der Mitte die Stirnfläche
    const B = mkCanvas(r * 2 + 3, r * 2 + 3), rnd = mulberry32(v * 31 + kind.length), cols = DEBRIS_COL[kind], m = r + 1, N = 6;
    const slim = kind === 'wood' ? 0.42 : 0.85, tilt = v * 0.8 + 0.3, co = Math.cos(tilt), si = Math.sin(tilt);
    const pts = Array.from({ length: N }, (_, i) => {
      const q = (i + rnd() * 0.6) / N * Math.PI * 2, l = r * (0.72 + rnd() * 0.28), x = Math.cos(q) * l, y = Math.sin(q) * l * slim;
      return [x * co - y * si, x * si + y * co];
    });
    const face = (x, y, z = 1) => {      // Kante, zu deren Fläche der Punkt gehört; -1 = außerhalb des z-fach verkleinerten Brockens
      let at = -1, best = -1e9;
      for (let i = 0; i < N; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % N], len = Math.hypot(bx - ax, by - ay) || 1;
        const out = ((x - ax * z) * (by - ay) - (y - ay * z) * (bx - ax)) / len;      // Abstand nach außen
        if (out > 0) return -1;
        if (out > best) { best = out; at = i; }
      }
      return at;
    };
    const tone = pts.map(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % N], len = Math.hypot(bx - ax, by - ay) || 1;
      return clamp(Math.round(1.3 + ((by - ay) * 0.6 + (bx - ax) * 0.8) / len * 1.8), 0, 3);
    });
    for (let y = 0; y < B.cv.height; y++) for (let x = 0; x < B.cv.width; x++) {
      const f = face(x - m, y - m);
      if (f >= 0) B.c.fillStyle = cols[r > 5 && face(x - m, y - m, 0.5) >= 0 ? 2 : tone[f]];
      else if (face(x - 1 - m, y - m) >= 0 || face(x + 1 - m, y - m) >= 0 || face(x - m, y - 1 - m) >= 0 || face(x - m, y + 1 - m) >= 0) B.c.fillStyle = INK;
      else continue;
      B.c.fillRect(x, y, 1, 1);
    }
    return (debrisStamps[key] = B.cv);
  }
  // Rechtecke, die frei bleiben müssen (Einheiten): [links, oben, rechts, unten]
  function keepClear(g) {
    const p = g.player, G = GROUND_Y, out = [[p.x - 34, p.y - 104, p.x + 34, p.y + 14]];
    const low = (x, hw, h = 120) => out.push([x - hw, G - h, x + hw, G + 24]);
    for (const h of g.hazards) if (h.x !== undefined && !h.dead && !(h.t < 0)) low(h.x, (h.w ? h.w / 2 : h.r || 50) + 12);
    for (const o of g.props) if (!o.dead && (o.warn > 0 || o.fuse > 0 || o.wob > 0 || o.state === 'fall')) low(o.x, 90, 170);
    for (const a of g.arrows) out.push([a.x - 26, a.y - 26, a.x + 26, a.y + 26]);
    for (const e of g.enemies) if (e.state === 'windup' || e.state === 'cast' || e.state === 'dive') low(e.x, e.w / 2 + 20, e.h + 60);
    const b = g.boss;
    if (b && b.tell) low(b.x, 110, 330);
    if (b && (b.act === 'leap' || b.act === 'leapWind') && b.leapX !== undefined) low(b.leapX, 130);
    if (quakeWarnK(g) > 0) low(p.x, VIEW_W);
    return out;
  }
  function drawDebris(c, g, camX) {
    if (!g.debris.length || hasEvent(g, 'fog') || stormOn(g) || g.player.blindT > 0 || terrorK(g) > 0) return;
    const clear = keepClear(g);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const d of g.debris) {
      const age = g.time - d.at;
      if (age < 0 || age >= DEBRIS.dur) continue;
      const x = d.x + d.vx * age, y = GROUND_Y - 10 + d.vy * age + DEBRIS.grav * age * age / 2;
      const r = DEBRIS_R[Math.min(d.big ? 4 : 3, Math.floor(age / DEBRIS.dur * 6))];
      let gap = 1e9;                     // Abstand zum nächsten Rechteck
      for (const [x0, y0, x1, y1] of clear) gap = Math.min(gap, Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(y0 - y, y - y1, 0)));
      const a = stepA(clamp((gap - r * 2) / 24, 0, 1));
      if (a <= 0) continue;
      c.globalAlpha = a;
      const s = debrisStamp(d.kind, (d.v + Math.floor(age * 14)) % 4, r);      // taumelt durch vier Formen
      c.drawImage(s, Math.round((x - camX) / 2) - (s.width >> 1), Math.round(y / 2) - (s.height >> 1));
    }
    c.restore();
  }

  // Fließtexte: Wörter ab Größe 15 in der mittleren Schriftstufe (Zahlen bleiben klein), alle mit
  // Schlagschatten und am Bildrand nach innen gerückt, damit nichts angeschnitten wird
  const NUMERIC = /^[+\-−×]?[\d.,\s]+$/;
  function drawTexts(c, g) {
    const cam = g.cam ? g.cam.x : 0;
    for (const tx of g.texts) {
      const sc = !NUMERIC.test(tx.text) && tx.size >= 15 ? Math.max(2, sizeToScale(tx.size)) : sizeToScale(tx.size);
      const hw = measure(c, tx.text, sc) / 2 + 10;
      const x = hw * 2 < VIEW_W ? clamp(tx.x, cam + hw, cam + VIEW_W - hw) : tx.x;
      c.save();
      c.globalAlpha = stepA((tx.life / tx.max) * 2);
      text(c, tx.text, x, tx.y, { scale: sc, color: tx.color, glow: INK });
      c.restore();
    }
  }

  // Bark des Barbaren (bark() in js/game.js): ein Satz in Anführungszeichen, der über der Figur mitwandert
  function drawBark(c, g) {
    const b = g.bark, p = g.player;
    if (!b || b.t <= 0 || !p) return;
    const str = tr('bark.quote', { s: tr(b.key)[b.i] }), cam = g.cam ? g.cam.x : 0;
    const hw = measure(c, str, 1) / 2 + 10;
    const k = Math.min(b.t / BARK.fade, (BARK.dur - b.t) / BARK.fade, 1);
    c.save();
    c.globalAlpha = stepA(k);
    text(c, str, clamp(p.x, cam + hw, cam + VIEW_W - hw), p.y - 124 - 6 * Math.min(1, b.t / BARK.fade), { scale: 1, color: '#f0e4d0', glow: INK });
    c.restore();
  }

  // gestrichelte Ziellinie des Bogenschützen (Weltpixel)
  function drawAimLines(c, g) {
    for (const e of g.enemies) {
      if (e.T.role !== 'ranged' || e.state !== 'windup') continue;
      const q = windupK(e), ay = GROUND_Y - ARROW.height;
      const len = 220 * q, x0 = e.x + e.facing * 30;
      c.save();
      c.globalAlpha = stepA(0.25 + 0.6 * q);
      for (let d = 0; d < len; d += 12) box(c, e.facing > 0 ? x0 + d : x0 - d - 6, ay, 6, 2, '#ff4632');
      c.restore();
    }
  }

  /* ---------------- UI-Bausteine (SNES-Fenster) ---------------- */
  function fill(c, x, y, w, h, col) { box(c, x, y, w, h, col); }

  // Fenster mit Bronze-Rahmen, Nieten und abgestufter Innenfläche
  function snesWindow(c, x, y, w, h) {
    x = snap(x); y = snap(y); w = snap(w); h = snap(h);
    fill(c, x, y, w, h, INK);
    fill(c, x + 2, y + 2, w - 4, h - 4, '#6a4a2a');
    fill(c, x + 2, y + 2, w - 4, 2, '#c8a060');
    fill(c, x + 2, y + 2, 2, h - 4, '#a8824a');
    fill(c, x + 2, y + h - 4, w - 4, 2, '#3a2414');
    fill(c, x + w - 4, y + 2, 2, h - 4, '#4a3018');
    fill(c, x + 6, y + 6, w - 12, h - 12, INK);
    const IN = ['#2a1e36', '#241a2e', '#1e1628', '#191220', '#140e1a', '#110b16', '#0e0912'];
    const ih = h - 16;
    for (let i = 0; i < IN.length; i++) {
      const a = snap((ih * i) / IN.length), b = snap((ih * (i + 1)) / IN.length);
      fill(c, x + 8, y + 8 + a, w - 16, b - a, IN[i]);
    }
    fill(c, x + 8, y + 8, w - 16, 2, '#3a2c48');
    for (const [cx, cy] of [[x, y], [x + w - 10, y], [x, y + h - 10], [x + w - 10, y + h - 10]]) {
      fill(c, cx + 2, cy + 2, 8, 8, INK);
      fill(c, cx + 4, cy + 4, 4, 4, '#e0b860');
      fill(c, cx + 4, cy + 4, 2, 2, '#fff0c0');
    }
  }

  // kleiner Rahmen (für Leisten und Eingabefeld)
  function frame(c, x, y, w, h, hi = '#b08a50', lo = '#3a2414') {
    x = snap(x); y = snap(y); w = snap(w); h = snap(h);
    fill(c, x, y, w, h, INK);
    fill(c, x + 2, y + 2, w - 4, 2, hi);
    fill(c, x + 2, y + 2, 2, h - 4, hi);
    fill(c, x + 2, y + h - 4, w - 4, 2, lo);
    fill(c, x + w - 4, y + 2, 2, h - 4, lo);
    fill(c, x + 4, y + 4, w - 8, h - 8, '#0c0810');
  }

  // Trennlinie mit Raute
  function divider(c, cx, y, half) {
    fill(c, cx - half, y, half * 2, 2, '#8a2a20');
    fill(c, cx - half, y + 2, half * 2, 2, '#3a0c0c');
    fill(c, cx - 6, y - 4, 12, 10, INK);
    fill(c, cx - 4, y - 2, 8, 6, '#e04a32');
    fill(c, cx - 2, y - 4, 4, 10, '#e04a32');
    fill(c, cx - 2, y - 2, 2, 2, '#ffb090');
  }

  // abgestuftes Band (statt Verlauf nach links/rechts)
  function band(c, cy, h, alpha = 0.6) {
    c.save();
    c.globalAlpha = alpha * 0.32;
    for (let i = 0; i < 4; i++) fill(c, i * 70, cy - h / 2, VIEW_W - i * 140, h, '#000');
    c.restore();
  }

  function drawKey(c, label, x, y) {
    const tw = measure(c, label, 1);
    const w = snap(Math.max(24, tw + 14)), h = 22;
    x = snap(x);
    const top = snap(y - h / 2);
    fill(c, x, top, w, h, INK);
    fill(c, x + 2, top + 2, w - 4, h - 4, '#3e3446');
    fill(c, x + 2, top + 2, w - 4, 2, '#6a5e72');
    fill(c, x + 2, top + h - 6, w - 4, 4, '#221a28');
    PixelFont.draw(c, label, x + w / 2, top + (h - 4) / 2 + 1, { scale: 1, color: '#f2e4c8', outline: null, shadow: INK, align: 'center', baseline: 'middle' });
    return w;
  }

  const keyW = (c, q) => snap(Math.max(24, measure(c, q, 1) + 14));

  // Tastenbeschriftungen zu Aktions-IDs aus i18n ('slash', 'left' …) bzw. festen Tasten ('pause', 'help').
  // all: bei einer einzelnen Aktion beide Belegungen zeigen, solange sie in maxW passen.
  function keyCaps(c, ids, all = false, maxW = Infinity) {
    let out = [];
    for (const id of ids) {
      if (ACTIONS.includes(id)) {
        const ls = Controls.actionLabels(id);
        if (!ls.length) out.push(tr('key.none'));
        else if (all && ids.length === 1) out.push(...ls);
        else out.push(ls[0]);
      } else if (KEYS[id]) {
        out.push(Controls.keyLabel(id));   // feste Taste, passend zum Gerät (Tastatur bzw. Controller)
      } else out.push(id);
    }
    out = [...new Set(out)];
    const width = () => out.reduce((s, q) => s + keyW(c, q) + 4, 0);
    while (out.length > 1 && width() > maxW) out.pop();
    return out;
  }

  function drawStrip(c, y, alpha) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = stepA(alpha);
    let total = 0;
    const parts = tr('strip').map(([ids, label]) => {
      if (ids[0] === 'special') label = tr('hero.' + heroId(g.player.hero) + '.whirl');   // Wirbel heißt je Barbar anders
      const keys = keyCaps(c, ids);
      let w = 0;
      keys.forEach((q) => { w += keyW(c, q) + 4; });
      w += measure(c, label, 1) + 6;
      total += w + 14;
      return { keys, label };
    });
    total -= 14;
    band(c, y, 36, 0.85);
    let x = (VIEW_W - total) / 2;
    for (const p of parts) {
      for (const q of p.keys) x += drawKey(c, q, x, y) + 4;
      text(c, p.label, x + 4, y, { scale: 1, align: 'left', baseline: 'middle', color: HC.text, glow: INK });
      x += measure(c, p.label, 1) + 6 + 14;
    }
    c.restore();
  }

  /* ---------------- Menüs (Logik in js/menu.js) ---------------- */
  const mouseIn = (x, y, w, h) => {
    const m = Input.mouse;
    return m.inside && m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
  };

  // Menüliste: Auswahl als Bronze-Balken mit pulsierendem Zeiger, Werte rechts
  // (◀ Wert ▶ bei der Auswahl), Lautstärke als Kästchenleiste. Jede Zeile wird Trefferfläche.
  const VAL_W = 240;    // Wertespalte
  function drawMenu(c, g, t, kind, items, cx, y0, o = {}) {
    const rowH = o.rowH || 34, sc = o.scale || 2;
    const sel = clamp(g.menuSel[kind] || 0, 0, items.length - 1);
    const hasVal = items.some((it) => it.value);
    let lw = 0;
    for (const it of items) lw = Math.max(lw, measure(c, it.label(), sc));
    const w = snap(Math.max(o.minW || 0, lw + 96 + (hasVal ? VAL_W : 0)));
    const x = snap(cx - w / 2);
    items.forEach((it, i) => {
      const y = snap(y0 + i * rowH), on = i === sel;
      const h = rowH - 6, top = snap(y - h / 2);
      if (on) {
        fill(c, x, top, w, h, '#3e2014');
        fill(c, x, top, w, 2, '#b07a3a');
        fill(c, x, top + h - 2, w, 2, '#b07a3a');
        text(c, '▶', x + 16 + (Math.floor(t * 3) % 2) * 4, y, { scale: sc, baseline: 'middle', color: '#ffb35a' });
      } else if (o.zebra && i % 2 === 1) fill(c, x, top, w, h, '#1e1628');
      const col = it.dim ? (on ? '#a89fae' : '#6a6070') : on ? '#ffd9a0' : (o.color || '#e8d8bc');   // dim: verbraucht
      const lo = { scale: sc, baseline: 'middle', color: col, glow: on ? '#7a2a08' : null };
      if (hasVal) text(c, it.label(), x + 44, y, { ...lo, align: 'left' });
      else text(c, it.label(), cx, y, lo);

      let extra;
      if (it.slider) {
        const vx = x + w - VAL_W / 2 - 12;
        const segs = 10, sw = 10, gap = 2, bw = segs * (sw + gap) - gap;
        const bx = snap(vx - bw / 2 - 30), n = Math.round(it.slider() * segs);
        for (let k = 0; k < segs; k++) {
          const sx = bx + k * (sw + gap);
          fill(c, sx, y - 7, sw, 14, INK);
          fill(c, sx + 2, y - 5, sw - 4, 10, k < n ? (on ? '#ffb35a' : '#b0704a') : '#2a2030');
          if (k < n) fill(c, sx + 2, y - 5, sw - 4, 2, on ? '#ffe0a0' : '#d0905a');
        }
        text(c, it.value(), bx + bw + 12, y, { scale: sc, align: 'left', baseline: 'middle', color: on ? '#ffd9a0' : '#c8b8a0' });
        if (on) {
          text(c, '◀', bx - 16, y, { scale: sc, baseline: 'middle', color: '#ffb35a' });
          text(c, '▶', bx + bw + 92, y, { scale: sc, baseline: 'middle', color: '#ffb35a' });
        }
        extra = { bx, bw };
      } else if (it.value) {
        const vx = x + w - VAL_W / 2 - 12, v = it.value();
        const vs = measure(c, v, sc) <= VAL_W - 70 ? sc : 1;
        text(c, v, vx, y, { scale: vs, baseline: 'middle', color: on ? '#ffd9a0' : '#c8b8a0' });
        if (on) {
          const half = measure(c, v, vs) / 2 + 22;
          text(c, '◀', vx - half, y, { scale: sc, baseline: 'middle', color: '#ffb35a' });
          text(c, '▶', vx + half, y, { scale: sc, baseline: 'middle', color: '#ffb35a' });
        }
      }
      Hits.add(kind, i, x, top, w, h, extra);
    });
    return y0 + items.length * rowH;
  }

  /* Kachelmenü (Hauptmenü, Logik in tileNav, js/menu.js): Reihe 0 große Modus-Kacheln, Reihe 1 kleine Menü-Kacheln.
     Gewählt in Bronze mit Glut hinter dem Symbol; gesperrt (locked) grau mit Schloss, kommende Modi (soon)
     dazu mit Banderole. Jede Kachel wird Trefferfläche; Rückgabe: Unterkante der letzten Reihe. */
  // Modus-Reihe füllt TILE_W; Menü-Reihe mit fester Breite je Kachel (tw), mittig, damit die Barbaren der Titel-Szene frei stehen
  // TILE_W so, dass auch bei drei Modus-Kacheln (mit Fortsetzen) jeder Titel groß passt (längster: „Endloser Abstieg“)
  const TILE_ROWS = [{ y: 246, h: 84, gap: 10, isc: 3 }, { y: 338, h: 60, gap: 8, isc: 2, tw: 82 }];
  const TILE_W = 560;
  function drawTiles(c, g, t, kind, items) {
    const sel = clamp(g.menuSel[kind] || 0, 0, items.length - 1);
    let bottom = 0;
    TILE_ROWS.forEach((R, r) => {
      const idx = items.map((it, i) => (it.row === r ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) return;
      const w = R.tw || snap((TILE_W - R.gap * (idx.length - 1)) / idx.length);
      const x0 = snap(VIEW_W / 2 - (w * idx.length + R.gap * (idx.length - 1)) / 2);
      // Titel der Modus-Reihe einheitlich groß: passt einer nicht, werden alle klein
      const ls = idx.every((i) => measure(c, items[i].label(), 2) <= w - 12) ? 2 : 1;
      idx.forEach((i, k) => drawTile(c, t, items[i], r, x0 + k * (w + R.gap), R.y, w, R.h, R.isc, i === sel, ls));
      idx.forEach((i, k) => Hits.add(kind, i, x0 + k * (w + R.gap), R.y, w, R.h));
      bottom = R.y + R.h;
    });
    return bottom;
  }

  function drawTile(c, t, it, row, x, y, w, h, isc, on, ls) {
    const locked = !!it.locked, big = row === 0;
    const hi = locked ? (on ? '#8a8098' : '#4a4452') : on ? '#ffb35a' : '#b08a50';
    const lo = locked ? '#221c28' : on ? '#b07a3a' : '#3a2414';
    // nur ein Tintenrand, die Innenfläche leicht getönt: die Titel-Szene scheint durch
    fill(c, x, y, w, 2, INK);
    fill(c, x, y + h - 2, w, 2, INK);
    fill(c, x, y + 2, 2, h - 4, INK);
    fill(c, x + w - 2, y + 2, 2, h - 4, INK);
    fill(c, x + 2, y + 2, w - 4, 2, hi);
    fill(c, x + 2, y + 2, 2, h - 4, hi);
    fill(c, x + 2, y + h - 4, w - 4, 2, lo);
    fill(c, x + w - 4, y + 2, 2, h - 4, lo);
    fill(c, x + 4, y + 4, w - 8, h - 8, on ? (locked ? 'rgba(38,32,48,0.5)' : 'rgba(62,32,20,0.55)') : 'rgba(12,8,18,0.35)');
    if (on && !locked) fill(c, x + 4, y + 4, w - 8, 2, '#6a3a1c');
    const cx = x + w / 2, iy = y + (big ? 32 : 21);
    if (on && !locked) glow(c, L.fireGlow, cx, iy, big ? 96 : 60, big ? 70 : 44, 0.45 + 0.1 * Math.sin(t * 4));
    icon(c, it.icon, cx, iy - (on && !locked ? 2 : 0), isc, locked ? ICON_PAL_GREY : ICON_PAL);
    if (locked) icon(c, 'lock', x + w - 14, y + 16, 2);
    // kommende Modi: Banderole oben links
    if (it.soon) {
      const s = tr('tile.soon'), sw = measure(c, s, 1) + 10;
      fill(c, x + 4, y + 6, sw, 12, '#5a1410');
      fill(c, x + 4, y + 16, sw, 2, '#2a0806');
      text(c, s, x + 4 + sw / 2, y + 12, { scale: 1, baseline: 'middle', color: '#ffc8a0' });
    }
    const col = locked ? (on ? '#9a90a6' : '#6a6070') : on ? '#ffd9a0' : '#e8d8bc';
    const glowC = on && !locked ? '#7a2a08' : INK;   // dunkler Schein: lesbar auf dem durchscheinenden Grund
    const label = it.label();
    if (big) {
      text(c, label, cx, y + 70, { scale: ls, baseline: 'middle', color: col, glow: glowC });
    } else {
      const lines = wrapLines(c, label, w - 10, 1).slice(0, 2);
      lines.forEach((l, j) => text(c, l, cx, y + (lines.length > 1 ? 41 : 46) + j * 10, { scale: 1, baseline: 'middle', color: col, glow: glowC }));
    }
  }

  // Textzeile auf dunklem Grund (Hauptmenü: Beschreibung der Kachel, Runenstein)
  function infoPill(c, str, y, col) {
    const w = measure(c, str, 1) + 24;
    fill(c, snap(VIEW_W / 2 - w / 2), snap(y - 9), snap(w), 18, 'rgba(8,4,12,0.82)');
    text(c, str, VIEW_W / 2, y, { scale: 1, baseline: 'middle', color: col });
  }

  // anklickbare Fußzeile: „ESC – Zurück  ·  E – Exportieren …“, Zeiger hebt den Teil hervor
  function drawLinks(c, kind, parts, y, o = {}) {
    const sc = o.scale || 1, sep = '  ·  ';
    const sepW = measure(c, sep, sc), h = PixelFont.capHeight(c, sc) + 12;
    const ws = parts.map((p) => measure(c, p.label, sc));
    const total = ws.reduce((a, b) => a + b, 0) + sepW * (parts.length - 1);
    let x = snap(o.right != null ? o.right - total : VIEW_W / 2 - total / 2);   // zentriert oder rechtsbündig
    parts.forEach((p, i) => {
      const over = mouseIn(x - 6, y - h / 2, ws[i] + 12, h);
      text(c, p.label, x, y, { scale: sc, align: 'left', baseline: 'middle', color: over ? '#ffd9a0' : (o.color || '#9a8fa0'), glow: over && sc > 1 ? '#7a2a08' : (o.glow || null) });
      Hits.add(kind, i, x - 6, y - h / 2, ws[i] + 12, h, { id: p.id });
      x += ws[i];
      if (i < parts.length - 1) { text(c, sep, x, y, { scale: sc, align: 'left', baseline: 'middle', color: '#6a6070' }); x += sepW; }
    });
  }

  /* ---------------- HUD ---------------- */
  // Farben des HUD: Bronze, Blut, Glut; Texte heller als die Kulisse, damit sie auf jedem Himmel lesbar bleiben
  const HC = {
    hi: '#c8a060', mid: '#8a6438', lo: '#4a2e18', well: '#120a0e',
    text: '#efe0c4', soft: '#cdbda4', dim: '#a8998a', gold: '#ffd34a',
  };
  // Anker: Wappen links, Leisten rechts daneben, Zeilenhöhe der kleinen Schrift
  const HUD = { x: 14, y: 10, bx: 84, w: 200, lh: 14, col: 62 };
  let hudBossY = null;      // Oberkante des Bossleisten-Bereichs in diesem Bild (Meldungen weichen aus)

  // segmentierte Leiste mit Farbbändern (oben hell, unten dunkel)
  function bar(c, x, y, w, h, frac, rows, seg) {
    const fw = snap(w * clamp(frac, 0, 1));
    if (fw <= 0) return;
    const n = rows.length;
    for (let i = 0; i < n; i++) {
      const a = snap((h * i) / n), b = snap((h * (i + 1)) / n);
      fill(c, x, y + a, fw, b - a, rows[i]);
    }
    if (seg) for (let sx = x + seg; sx < x + fw; sx += seg) fill(c, sx - 2, y, 2, h, 'rgba(0,0,0,0.45)');
  }

  // schlanke Leiste: Tintenkontur, Bronzeschiene (oben hell, sonst dunkel), dunkle Rinne,
  // gedämpfter Nachlauf, Füllung mit glühender Vorderkante, Kerben und eine Dornkappe rechts
  function slimBar(c, x, y, w, h, frac, o = {}) {
    const rim = o.rim || HC.hi, rimLo = o.rimLo || HC.lo;
    fill(c, x - 4, y - 4, w + 8, h + 8, INK);
    fill(c, x - 2, y - 2, w + 4, 2, rim);
    fill(c, x - 2, y + h, w + 4, 2, rimLo);
    fill(c, x - 2, y, 2, h, rimLo);
    fill(c, x + w, y, 2, h, rimLo);
    fill(c, x, y, w, h, o.well || HC.well);
    if (o.lag != null) bar(c, x, y, w, h, o.lag, o.lagRows || ['#9a6a58', '#7a4a3c', '#4a2a24']);
    if (o.rows) {
      bar(c, x, y, w, h, frac, o.rows, o.seg);
      const fw = snap(w * clamp(frac, 0, 1));
      if (fw >= 6 && fw < w) fill(c, x + fw - 2, y, 2, h, o.edge || '#fff0d0');
    }
    if (o.ticks) for (let i = 1; i < o.ticks; i++) fill(c, x + snap((w * i) / o.ticks) - 2, y, 2, h, INK);
    if (o.cap === false) return;
    const cy = y + snap(h / 2);
    fill(c, x + w + 2, cy - 4, 6, 8, INK);
    fill(c, x + w + 8, cy - 2, 2, 4, INK);
    fill(c, x + w + 2, cy - 2, 4, 4, rim);
  }

  // Lebensleiste des Barbaren: feste Länge, der Zuwachs an Lebensmaximum zeigt sich in der Optik.
  // at = ab diesem Lebensmaximum, gloss = Glanzkante, spike = große Dornkappe, ember = wandernder Glutschimmer
  const HP_TIERS = [
    { at: 0, rim: HC.hi, lo: HC.lo, rows: ['#ff8a6a', '#d83828', '#8a1418'] },
    { at: 160, rim: '#ffc888', lo: '#a0602c', rows: ['#ff6848', '#e81c18', '#980810'] },
    { at: 220, rim: '#e4e8ee', lo: '#7a8290', rows: ['#ff6a64', '#d41c2c', '#840a20'], gloss: 0.2 },
    { at: 300, rim: HC.gold, lo: '#a87a1c', rows: ['#ff5a5c', '#c01030', '#6a0622'], gloss: 0.28, spike: true },
    { at: 400, rim: '#ffe890', lo: '#b07818', rows: ['#ff6a50', '#c80c2c', '#5c0420'], gloss: 0.34, spike: true, ember: true },
  ];
  const hpTier = (maxHp) => HP_TIERS.reduce((a, T) => (maxHp >= T.at ? T : a));
  // Leben je Segment: kleinster Wert, dessen Segment mindestens 10 px breit bleibt
  const HP_SEGS = [10, 20, 50, 100, 200, 500];
  const hpSeg = (maxHp, w) => (w / maxHp) * (HP_SEGS.find((n) => (w * n) / maxHp >= 10) || maxHp);

  // kleine Raute (Zierniete für Meldungen und Zierlinien)
  function rivet(c, cx, cy, col) {
    cx = snap(cx); cy = snap(cy);
    fill(c, cx - 4, cy - 2, 8, 4, INK);
    fill(c, cx - 2, cy - 4, 4, 8, INK);
    fill(c, cx - 2, cy - 2, 4, 4, col);
  }

  // Symbol einer Leiste auf dunklem Grund
  function hudIcon(c, id, cx, cy) {
    fill(c, cx - 8, cy - 8, 16, 16, INK);
    icon(c, id, cx, cy, 2);
  }

  // dunkle Hinterlegung: weiche Kanten in Stufen, optional Bronzelinie oben
  function hudPlate(c, x, y, w, h, o = {}) {
    x = snap(x); y = snap(y); w = snap(w); h = snap(h);
    c.save();
    const a = c.globalAlpha;
    c.globalAlpha = a * (o.alpha || 0.3);
    for (let i = 0; i < 3; i++) fill(c, x + i * 6, y, w - i * 12, h, '#08040a');
    c.globalAlpha = a;
    if (o.line) fill(c, x + 12, y, w - 24, 2, o.line);
    c.restore();
  }

  // kleine HUD-Schrift: einheitlich hell, mit Schlagschatten
  function hudLabel(c, str, x, y, o = {}) {
    return text(c, str, x, y, { scale: 1, baseline: 'middle', color: HC.soft, glow: INK, ...o });
  }

  // Meldung auf einer Plakette: Raute vor dem Text, Bronzelinie oben (Toasts, Taktik-Hinweise)
  function hudNote(c, str, x, y, o = {}) {
    const sc = o.scale || 1, tw = measure(c, str, sc), h = snap(PixelFont.capHeight(c, sc) + 12);
    const tl = snap(o.align === 'right' ? x - tw : o.align === 'left' ? x : x - tw / 2);
    const both = o.align !== 'right' && o.align !== 'left';
    hudPlate(c, tl - 26, y - h / 2, tw + (both ? 52 : 38), h, { alpha: 0.32, line: o.line || HC.mid });
    rivet(c, tl - 12, y, o.accent || HC.hi);
    if (both) rivet(c, tl + tw + 12, y, o.accent || HC.hi);
    text(c, str, tl, y, { scale: sc, align: 'left', baseline: 'middle', color: o.color || HC.text, glow: INK });
  }

  // Wappen des Barbaren: Schild mit Hörnern, darin die Erdspalter-Rune.
  // Die Abklingzeit füllt die Rune von unten mit Glut; bereit glüht sie golden, darunter hängt die Taste.
  const RUNE = ['...#...', '..###..', '...#...', '..#....', '..##...', '...##..', '....#..', '...##..', '..##...', '.#..#..', '#....#.'];
  const CREST_W = 40, CREST_H = 56;
  // Rahmen nach Meistergrad: Eisen (1–24) · Bronze (25–49) · Silber (50–74) · Gold (75–99) · Gold mit Glut (100)
  function mxTier(rank) {
    if (rank >= MASTERY.maxRank) return { rim: '#ffe890', lo: '#b07818', ember: true };
    if (rank >= 75) return { rim: HC.gold, lo: '#a87a1c' };
    if (rank >= 50) return { rim: '#e4e8ee', lo: '#7a8290' };
    if (rank >= 25) return { rim: HC.hi, lo: HC.mid };
    return { rim: '#9aa0aa', lo: '#4e535c' };
  }

  function drawCrest(c, p, t, x, y) {
    // Grad live (Aufstieg im Lauf); die Narben dieses Laufs bleiben beim Startgrad g.mxLv
    const w = CREST_W, h = CREST_H, cx = x + w / 2, mt = mxTier(g.mxLive);
    const rose = g.mxLive > g.mxLv, upLit = g.mxUp && blink(t, 4, 0.5);
    const ready = p.smashCd <= 0 && !p.dead, kq = clamp(1 - p.smashCd / p.smashCdMax, 0, 1);
    const pulse = ready && blink(t, 1.2, 0.5);
    const halfAt = (yy) => {
      const q = yy / h;
      return q < 0.5 ? w / 2 : snap((w / 2) * Math.pow(Math.max(0, 1 - (q - 0.5) / 0.5), 0.75));
    };
    const shape = (ins, col) => {
      for (let yy = ins; yy < h - ins; yy += 2) {
        const hw = halfAt(yy) - ins;
        if (hw > 0) fill(c, cx - hw, y + yy, hw * 2, 2, typeof col === 'function' ? col(yy) : col);
      }
    };
    // Hörner (erst Kontur, dann Bein)
    const HORN = [[-2, 6, 4, 4], [-6, 2, 4, 6], [-8, -4, 4, 6], [-8, -8, 2, 4]];
    for (const d of [-1, 1]) {
      for (const [hx, hy, hw, hh] of HORN) {
        const rx = d < 0 ? x + hx : x + w - hx - hw;
        fill(c, rx - 2, y + hy - 2, hw + 4, hh + 4, INK);
      }
    }
    for (const d of [-1, 1]) {
      HORN.forEach(([hx, hy, hw, hh], i) => {
        const rx = d < 0 ? x + hx : x + w - hx - hw;
        fill(c, rx, y + hy, hw, hh, i < 2 ? '#e8dcc0' : '#b8a888');
      });
    }
    shape(-2, INK);
    // Meisterschaft: Gezeichnet – der Rahmen glimmt
    if (mt.ember) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= stepA(0.25 + 0.15 * Math.sin(t * 3));
      shape(-4, '#ff7a2a');
      c.restore();
    }
    shape(0, upLit ? '#fff0a0' : ready ? (pulse ? '#fff0a0' : HC.gold) : mt.rim);
    shape(2, (yy) => (yy < h / 2 ? HC.mid : HC.lo));
    shape(4, (yy) => (yy < 16 ? '#2e141a' : yy < 32 ? '#22100f' : '#170a0c'));
    // Nieten oben
    fill(c, x + 6, y + 6, 4, 4, INK); fill(c, x + 6, y + 6, 2, 2, '#e0b860');
    fill(c, x + w - 10, y + 6, 4, 4, INK); fill(c, x + w - 10, y + 6, 2, 2, '#e0b860');
    if (ready) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= stepA(0.2 + 0.15 * Math.sin(t * 5));
      shape(6, '#ff8a2a');
      c.restore();
    }
    // Rune
    const rw = RUNE[0].length * 2, rh = RUNE.length * 2;
    const rx = snap(cx - rw / 2), ry = y + 12;
    RUNE.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') fill(c, rx + i * 2 - 2, ry + j * 2 - 2, 6, 6, INK);
    });
    RUNE.forEach((row, j) => {
      const fromBottom = (RUNE.length - j) / RUNE.length;
      const col = ready ? (pulse ? '#fff0a0' : HC.gold) : fromBottom <= kq ? '#e06a1c' : '#6a5040';
      for (let i = 0; i < row.length; i++) if (row[i] === '#') fill(c, rx + i * 2, ry + j * 2, 2, 2, col);
    });
    // Grad-Abzeichen: die Zahl in der Wappenspitze, in der Farbe des Rahmens
    text(c, fmtInt(g.mxLive), cx, y + 43, { scale: 1, baseline: 'middle', color: rose ? HC.gold : mt.rim, glow: mt.ember || rose ? '#8a2a08' : INK });
    // im Lauf aufgestiegen: goldener Winkel oben auf dem Schild
    if (rose) {
      fill(c, cx - 6, y - 2, 12, 8, INK);
      fill(c, cx - 2, y - 6, 4, 4, INK);
      fill(c, cx - 2, y - 4, 4, 2, upLit ? '#fff0a0' : HC.gold);
      fill(c, cx - 4, y - 2, 8, 2, upLit ? '#fff0a0' : HC.gold);
      fill(c, cx - 4, y, 2, 2, '#a87a1c'); fill(c, cx + 2, y, 2, 2, '#a87a1c');
    }
    // eigene Taste (falls belegt) hängt unter der Spitze; gedämpft, solange die Rune lädt
    if (!Controls.actionLabels('smash').length) return rh;
    const key = keyCaps(c, ['smash'], false, 64)[0];
    const kw = keyW(c, key);
    c.save();
    if (!ready) c.globalAlpha *= 0.55;
    drawKey(c, key, Math.max(4, cx - kw / 2), y + h + 8);
    c.restore();
    return rh;
  }

  function drawHUD(c, g, t) {
    const p = g.player;
    const bx = HUD.bx, w = HUD.w, ix = HUD.col + 8;
    // Bronzeriemen vom Wappen zu den drei Leisten, darüber das Wappen
    for (const ry of [19, 40, 57]) { fill(c, HUD.x + 20, ry - 2, ix - HUD.x - 20, 4, INK); fill(c, HUD.x + 20, ry - 1, ix - HUD.x - 20, 2, HC.mid); }
    drawCrest(c, p, t, HUD.x, HUD.y);

    // Lebensleiste: immer gleich lang; ein höheres Lebensmaximum zeigen die Zahl und die Stufe (HP_TIERS)
    const hy = 14, hh = 10, ht = hpTier(p.maxHp);
    const gold = p.maxHpFlash > 0 && Math.floor(t * 8) % 2 === 0;
    const healed = p.healFlash > 0 && Math.floor(t * 16) % 2 === 0;
    const lowHp = p.hp / p.maxHp < 0.3 && !p.dead;
    const low = lowHp && Math.floor(t * 6) % 2 === 0;
    hudIcon(c, 'hudHp', ix, hy + hh / 2);
    const hrim = healed ? '#7ad07a' : low ? '#ff6a5a' : gold ? '#fff0a0' : ht.rim;
    slimBar(c, bx, hy, w, hh, p.hp / p.maxHp, {
      lag: p.hpLag / p.maxHp, lagRows: ['#e0b898', '#b88468', '#7a4a3a'],
      rim: hrim, rimLo: healed ? '#2a5a24' : gold ? '#a87a1c' : ht.lo, well: '#2a0c10',
      rows: low ? ['#ffb0a0', '#ff5a4a', '#c02a22'] : ht.rows,
      seg: hpSeg(p.maxHp, w), cap: !ht.spike,
    });
    const hf = snap(w * clamp(p.hp / p.maxHp, 0, 1));
    if (ht.gloss && hf > 4) fill(c, bx, hy, hf, 2, `rgba(255,255,255,${ht.gloss})`);
    if (ht.ember && hf > 4 && !lowHp && !p.dead) {
      const gx = bx + snap(((t * 60) % (w + 120)) - 30);
      c.save();
      c.beginPath(); c.rect(bx, hy, hf, hh); c.clip();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.35;
      fill(c, gx, hy, 20, hh, '#ff7a2a');
      fill(c, gx + 6, hy, 8, hh, '#ffd080');
      c.restore();
    }
    if (ht.spike) {       // große Dornkappe: drei Zacken, endet vor der Zahl
      const kx = bx + w + 2;
      fill(c, kx, hy - 4, 6, hh + 8, INK);
      fill(c, kx + 6, hy, 4, hh, INK);
      fill(c, kx, hy - 2, 4, 4, hrim);
      fill(c, kx, hy + hh - 2, 4, 4, hrim);
      fill(c, kx, hy + 4, 8, 2, hrim);
    }
    let vx = bx + w + 16;
    vx += hudLabel(c, `${fmtInt(Math.max(0, Math.ceil(p.hp)))} / ${fmtInt(p.maxHp)}`, vx, hy + hh / 2,
      { align: 'left', color: gold ? '#ffd34a' : lowHp ? '#ff9a8a' : HC.text, glow: gold ? '#8a2a08' : INK });

    // Blutschild (Blutsegen): ein Schildchen je vollem Treffer, den er in dieser Welle noch schluckt
    for (let i = 0; i < p.aegis; i++) {
      const ax = vx + 10 + i * 16, ay = hy - 2;
      fill(c, ax, ay, 12, 12, INK);
      fill(c, ax + 2, ay + 12, 8, 2, INK);
      fill(c, ax + 4, ay + 14, 4, 2, INK);
      fill(c, ax + 2, ay + 2, 8, 8, Math.floor(t * 3) % 2 ? '#ff5a4a' : '#c02a22');
      fill(c, ax + 4, ay + 10, 4, 2, '#c02a22');
      fill(c, ax + 2, ay + 2, 2, 4, '#ffd0c0');
    }
    const leftEnd = vx + (p.aegis > 0 ? 10 + p.aegis * 16 : 0);   // rechter Rand der Spielerleisten

    // Ausdauerleiste: 4 Ladungen für Rolle und Block
    const sy = 36, sh = 8;
    const flash = p.staminaFlash > 0 && Math.floor(t * 16) % 2 === 0;
    const gain = !flash && p.staminaGain > 0 && Math.floor(t * 16) % 2 === 0;   // perfekter Block gibt Ausdauer zurück
    hudIcon(c, 'hudSt', ix, sy + sh / 2);
    slimBar(c, bx, sy, w, sh, p.stamina / STAMINA.max, {
      lag: p.staminaLag / STAMINA.max, lagRows: ['#a8c890', '#6a8a58'],
      rim: flash ? '#ff6a5a' : gain ? '#7ad07a' : null, rimLo: gain ? '#2a5a24' : null, well: flash ? '#4a0c0c' : '#0c160c',
      rows: ['#c8f8a8', '#6ac04a', '#2a6a24'], ticks: STAMINA.max / STAMINA.cost,
    });
    hudLabel(c, `${fmtInt(Math.floor(p.stamina))} / ${fmtInt(STAMINA.max)}`, bx + w + 16, sy + sh / 2,
      { align: 'left', color: flash ? '#ffb0a0' : HC.text });

    // Energieleiste: voll = Farbzyklus wie auf dem SNES (Palette rotiert)
    const ey = 54, eh = 6;
    const full = p.energy >= ENERGY.max;
    hudIcon(c, 'hudEn', ix, ey + eh / 2);
    slimBar(c, bx, ey, w, eh, p.energy / ENERGY.max, {
      rim: full ? HC.gold : null, well: '#1a1008',
      rows: full ? null : ['#ffc070', '#ff8a2a', '#b04a0c'], ticks: 4,
    });
    if (full) {
      const PAL = ['#fff6c0', '#ffd34a', '#ffa830', '#ffd34a'];
      const segW = 26;
      for (let i = 0, sx = bx; sx < bx + w; i++, sx += segW) fill(c, sx, ey, Math.min(segW, bx + w - sx), eh, PAL[(i + Math.floor(t * 14)) % PAL.length]);
      fill(c, bx, ey, w, 2, '#fffbe8');
      for (let i = 1; i < 4; i++) fill(c, bx + snap((w * i) / 4) - 2, ey, 2, eh, INK);
    }

    // Erfahrungsleiste (Meisterschaft): Fortschritt zum nächsten Grad bzw. Ruhmesstern, live mit den EP dieses Laufs
    let iy = 84;
    if (!g.practice) {
      const xy = 72, xh = 4, pr = Mastery.progressOf(g.mxXpShown);
      const lit = g.mxXpFlash > 0 && Math.floor(t * 16) % 2 === 0;
      hudIcon(c, 'hudXp', ix, xy + xh / 2);
      slimBar(c, bx, xy, w, xh, pr.k, {
        rim: g.mxUp || lit ? HC.gold : null, rimLo: lit ? '#7a4a10' : null, well: '#1a1008',
        rows: pr.star ? ['#fff0a0', '#ffd34a'] : ['#ffc070', '#ff9a3a'],
      });
      const label = pr.star
        ? tr('mastery.starsXp', { stars: fmtInt(pr.stars), have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) })
        : tr('mastery.xpOf', { have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) });
      hudLabel(c, label, bx + w + 16, xy + xh / 2, { align: 'left', color: lit ? HC.gold : HC.dim });
      iy = 94;
    }

    // Gold und Vorräte vom Händler
    icon(c, 'coin', ix, iy, 2);
    let sx = ix + 12 + text(c, fmtInt(g.gold), ix + 12, iy, { scale: 2, align: 'left', baseline: 'middle', color: '#ffd34a', glow: INK }) + 18;
    if (p.potions > 0 || Shop.level(p, 'potion') > 0) {
      const lit = p.potionFlash > 0 && Math.floor(t * 16) % 2 === 0;
      const pm = potionMax(p);
      for (let i = 0; i < pm; i++) icon(c, i < p.potions || lit ? 'potion' : 'potionEmpty', sx + 8 + i * 20, iy, 2);
      sx += pm * 20 + 6;
      sx += hudLabel(c, Controls.actionLabel('potion'), sx, iy, { align: 'left', color: HC.dim }) + 16;
    }
    for (let i = 0; i < p.phoenix; i++) { icon(c, 'phoenix', sx + 8, iy, 2); sx += 26; }
    if (p.dice > 0) {
      icon(c, 'dice', sx + 8, iy, 2);
      sx += 22 + hudLabel(c, '×' + fmtInt(p.dice), sx + 20, iy, { align: 'left', color: HC.soft }) + 8;
    }
    // Abschnitts-Vorräte (bis zum nächsten Händler)
    for (const id of Object.keys(p.buffs)) { icon(c, id, sx + 12, iy, 2); sx += 24; }

    // Zustände am Barbaren mit Restzeit als eigene Plaketten: Fäulnis (halbe Heilung), Gift, Brand, Blutung, Netz, Kälte, Frost
    const states = [];
    if (p.blight) states.push(['blight', p.blight.t, '#c8e05a']);
    if (p.dot) states.push([p.dot.kind, p.dot.t, p.dot.kind === 'fire' ? '#ffa040' : p.dot.kind === 'bleed' ? '#ff5a4a' : '#b8ff7a']);
    if (p.slowT > 0) states.push(['web', p.slowT, '#e8e8f0']);
    if (p.chill) states.push(['chill', p.chill.t, '#5aa8ff']);   // Kälte (Affix Eisig)
    // Frost: Stapel samt Restzeit bis zum Abtauen, eingefroren mit der Restzeit des Eises
    if (p.frost) states.push(p.frost.frozenT > 0 ? ['frozen', p.frost.frozenT, '#ffffff'] : ['frost', p.frost.t, '#a8dcff', p.frost.n]);
    let ny = iy + 26, px = ix - 8;
    // Aufstieg im Lauf: kleine Meldung unter den Vorräten (Zustände rücken darunter)
    // in Segen- und Fluchwahl steht die Meldung still (masteryLiveTick) – dort nicht unter dem Titel der Wahl zeichnen
    if (g.mxUp && g.state === 'PLAYING') {
      const u = g.mxUp, hero = p.hero;
      c.save();
      c.globalAlpha *= stepA(Math.min(1, u.t * 2, (MX_UP_DUR - u.t) * 4));
      const head = u.star ? tr('hud.starUp') : u.marked ? tr('mastery.marked') : tr('hud.rankUp', { n: fmtInt(u.rank) });
      const big = u.unlocks.filter((x) => x.kind !== 'base'), pickU = big.length ? big[big.length - 1] : u.unlocks[u.unlocks.length - 1];
      const sub = u.star ? tr('hud.starUpSub') : pickU ? tr('hud.rankUpScar', { scar: scarName(hero, pickU) }) : tr('hud.rankUpPlain');
      const hw2 = Math.max(measure(c, head, 2), measure(c, sub, 1));
      hudPlate(c, px - 4, ny - 12, hw2 + 32, 42, { alpha: 0.45, line: HC.gold });
      const flash = MX_UP_DUR - u.t < 1.2 && Math.floor(t * 8) % 2 === 0;
      text(c, head, px + 8, ny + 2, { scale: 2, align: 'left', baseline: 'middle', color: flash ? '#fff0a0' : HC.gold, glow: '#7a3a08' });
      hudLabel(c, sub, px + 8, ny + 20, { align: 'left', color: big.length && !u.star ? '#ffb35a' : HC.soft });
      c.restore();
      ny += 46;
    }
    // Ruhmestat errungen: dieselbe Stelle, nach der Grad-Meldung
    if (g.deedPop && !g.mxUp) ny = drawDeedPop(c, g, t, px, ny);
    for (const [id, left, col, n] of states) {
      const name = n ? tr('hud.state.' + id + 'N', { n: fmtInt(n) }) : tr('hud.state.' + id);
      const label = tr('hud.state', { name, s: fmtDec1(Math.max(0, left)) });
      const tw = measure(c, label, 1);
      fill(c, px, ny - 8, tw + 16, 16, INK);
      fill(c, px + 2, ny - 6, tw + 12, 12, '#1a0e14');
      fill(c, px + 2, ny - 6, 2, 12, col);
      hudLabel(c, label, px + 9, ny, { align: 'left', color: col });
      px += tw + 22;
    }
    if (states.length) ny += 26;

    if (full && !p.dead && blink(t, 3, 0.65)) {
      text(c, tr('hero.' + heroId(p.hero) + '.hudWhirl'), ix - 8, ny, { scale: 2, align: 'left', baseline: 'middle', color: '#ffd34a', glow: '#8a2a08' });
    }
    // Erdspalter wieder bereit: kurz eine eigene Zeile (die goldene Rune im Wappen bleibt danach)
    if (p.smashReadyT > 0 && !p.dead && blink(t, 3, 0.65)) {
      const keys = Controls.actionLabels('smash').length ? Controls.actionLabel('smash') : tr('hud.smashCombo');
      const name = tr('hero.' + heroId(p.hero) + '.smashName').toLocaleUpperCase(Lang.locale);
      text(c, tr('hud.smashReady', { keys, name }), ix - 8, ny + (full && !p.dead ? 22 : 0), { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a', glow: '#8a2a08' });
    }

    // Punkte & Combo (rechte Spalte)
    const rx = VIEW_W - 22;
    text(c, fmt(g.score), rx, 46, { scale: 3, align: 'right', color: ['#fff6dc', '#fff0c8', '#f3e2bc', '#e8d0a0', '#d8b880', '#c8a068', '#b08850'], shadow: '#3a1a10' });
    const mult = comboMult(g);
    let ry = 62;
    if (g.comboHits > 0) {
      const mc = mult >= 3.5 ? '#ff4a3a' : mult >= 2.5 ? '#ff9a3a' : mult >= 1.5 ? '#ffd34a' : '#d8c8b0';
      const big = mult >= 2.5;
      text(c, tr('hud.combo', { m: fmtDec1(mult) }), rx, ry + (big ? 12 : 8), { scale: big ? 3 : 2, align: 'right', baseline: 'middle', color: mc, glow: INK });
      ry += big ? 30 : 24;
      hudLabel(c, tr('hud.hits', { n: fmtInt(g.comboHits) }), rx, ry, { align: 'right' });
      ry += HUD.lh;
    }
    const rec = isEndless() ? Scores.endless.best() : g.highscore;   // Endloser Abstieg: Rekord der Abgrund-Tafel
    if (rec > 0) hudLabel(c, tr('hud.record', { score: fmt(rec) }), rx, ry, { align: 'right', color: HC.dim });

    // Welle bzw. Bosskampf, dazu die New-Game+-Stufe – Titel mit Zierlinien
    const cx = VIEW_W / 2;
    const bossOn = g.stage === 'boss' && g.boss;
    // zu Beginn eines New Game+ (Welle 0) steht dort der Händler
    const head = bossOn ? tr('hud.boss') : g.wave > 0 ? tr('wave.title', { n: fmtInt(absWave()) }) : tr('shop.arrive');
    const hcol = bossOn ? '#ff7a5a' : g.wave % 5 === 0 ? '#ffb35a' : '#efdcb8';
    const ww = measure(c, head, 2);
    // Zierlinien so lang, wie links Platz bis zu den Spielerleisten bleibt (Lebenszahl und Blutschilde)
    const oLen = snap(clamp(cx - ww / 2 - 20 - leftEnd - 12, 0, 34));
    if (oLen >= 10) {
      for (const d of [-1, 1]) {
        const ex = cx + d * (ww / 2 + 14);
        fill(c, d < 0 ? ex - oLen : ex, 30, oLen, 2, HC.mid);
        fill(c, d < 0 ? ex - oLen : ex, 32, oLen, 2, '#2a1810');
        rivet(c, ex, 31, bossOn ? '#ff7a5a' : HC.hi);
      }
    }
    text(c, head, cx, 38, { scale: 2, color: hcol, glow: INK });
    let tx = cx + ww / 2 + (oLen >= 10 ? 14 + oLen + 12 : 14);
    if (!bossOn && g.wave > 0 && g.stage === 'wave' && g.form && g.form.id !== 'trickle') { formIcon(c, g.form.id, tx, 24); tx += 32; }
    // Heimsuchungen des Reichs (js/hauntings.js): ihre Siegel
    const hIds = hauntIds();
    if (hIds.length) {
      for (const id of hIds) { fill(c, tx - 2, 22, 18, 18, 'rgba(10,4,16,0.7)'); hauntSigil(c, id, tx + 2, 26, 2); tx += 20; }
      tx += 10;
    }
    // Endloser Abstieg: Kreis und Regelwerk („Kreis III · Baals Traum“)
    if (isEndless()) hudLabel(c, tierName(), tx, 31, { align: 'left', color: '#d0a0ff' });
    else if (g.ng > 0) hudLabel(c, tr('hud.ng', { n: fmtInt(g.ng), diff: tr('diff.' + g.ng) }), tx, 31, { align: 'left', color: '#d0a0ff' });

    // Info-Spalte darunter: Gegner/Tor/Bossname, Ereignis, Testlauf – feste Zeilen auf gemeinsamer Hinterlegung
    const lines = [];
    const left = g.queue.length + g.enemies.length + g.ashes.filter((h) => h.rise).length;   // glimmende Aschehäufchen zählen mit
    lines.push([bossOn ? tr('boss.' + g.boss.id) : left > 0 ? tr('hud.left', { n: fmtInt(left) }) : g.gate ? tr('hud.gate') : tr('hud.waveDone'),
      g.gate ? '#ffd34a' : bossOn ? '#e8b8a0' : HC.soft]);
    if (g.event) lines.push([eventIds(g).map((id) => tr('event.' + id)).join(' + '), '#d8a8ff']);
    if (g.practice) lines.push([tr('hud.practice'), '#e0907a']);
    let lw = 0;
    for (const [s] of lines) lw = Math.max(lw, measure(c, s, 1));
    hudPlate(c, cx - lw / 2 - 28, 46, lw + 56, lines.length * HUD.lh + 6);
    lines.forEach(([s, col], i) => hudLabel(c, s, cx, 53 + i * HUD.lh, { color: col }));
    if (g.boss) drawBossBar(c, g, t);
    else if (g.captain && !g.captain.dead && g.stage === 'wave') drawCaptainBar(c, g, t);
    // Developer-Modus (js/dev.js): aktive Cheats ganz oben, über der Wellenzeile
    if (Dev.on) {
      const parts = Dev.hudParts();
      hudLabel(c, parts.length ? tr('dev.hud.on', { list: parts.join('  ·  ') }) : tr('dev.hud.idle', { menu: Controls.label(DEV_KEYS.menu[0]) }), cx, 12, { color: '#7ad0c8' });
    }
  }

  // breite Bossleiste unten: Name, Phasen-Kerben, Nachlauf; darüber kurz der Taktik-Hinweis.
  // Sitzt unterhalb des Bodens, damit Warnkreise frei bleiben; ist die Tastenleiste eingeblendet,
  // gleitet sie darüber.
  // Lebensbalken des Champion-Hauptmanns (js/captains.js): schmalere Fassung der Bossleiste an derselben Stelle,
  // links sein Name, rechts seine Affix-Siegel
  function drawCaptainBar(c, g, t) {
    const e = g.captain, cb = g.captainBar || { lag: 1, t: 1 };
    const stripA = g.state === 'PLAYING' ? (g.showHelp ? 1 : clamp(g.hintT, 0, 1)) : 0;
    const w = 360, h = 8, x = snap((VIEW_W - w) / 2), y = snap(lerp(VIEW_H - 32, VIEW_H - 62, stripA));
    hudBossY = y - 40;
    c.save();
    c.globalAlpha = stepA(clamp(cb.t * 2, 0, 1));
    const hit = e.flash > 0 && Math.floor(t * 20) % 2 === 0;
    slimBar(c, x, y, w, h, clamp(e.hp / e.maxHp, 0, 1), { rim: hit ? '#ffffff' : '#c89a2a', rimLo: '#1a0608', well: '#1a080c',
      lag: cb.lag, rows: ['#ffb060', '#ff7a2a', '#c8501a'], cap: false });
    text(c, captainName(e), x, y - 16, { scale: 2, align: 'left', color: '#ffd34a', glow: '#4a0a04' });
    if (e.affixes) {
      const n = e.affixes.length, sw = 10, gap = 4, x0 = x + w - (n * sw + (n - 1) * gap);
      e.affixes.forEach((id, i) => {
        const lit = (e.cast && e.cast.id === id) || (e.chan && e.chan.id === id);
        drawSigil(c, id, x0 + i * (sw + gap), y - 16, 2, lit && Math.floor(t * 12) % 2 ? '#ffffff' : AFFIXES[id].col);
      });
    }
    c.restore();
  }

  function drawBossBar(c, g, t) {
    const b = g.boss;
    const stripA = g.state === 'PLAYING' ? (g.showHelp ? 1 : clamp(g.hintT, 0, 1)) : 0;
    const w = 640, h = 12, x = (VIEW_W - w) / 2, y = snap(lerp(VIEW_H - 34, VIEW_H - 64, stripA));
    hudBossY = y - 56;      // Meldungen (Toasts) rücken über Leiste, Namen und Taktik-Hinweis
    const appear = b.mode === 'intro' ? clamp(1 - b.t / BOSS.intro, 0, 1) : 1;
    const fade = b.dead ? clamp(1 - b.dieT / 1.2, 0, 1) : 1;
    const lk = BA.look(b.id);
    c.save();
    c.globalAlpha = stepA(Math.min(appear * 1.5, fade));
    const hit = b.flash > 0 && Math.floor(t * 20) % 2 === 0;
    // Endkappen: Dornen in der Rahmenfarbe des Bosses
    for (const [ex, dir] of [[x - 4, -1], [x + w + 4, 1]]) {
      for (let i = 0; i < 3; i++) {
        const len = 10 - i * 3, yy = y + h / 2 - 2 - (i - 1) * 6;
        fill(c, dir < 0 ? ex - len - 2 : ex, yy - 2, len + 2, 6, INK);
        fill(c, dir < 0 ? ex - len : ex, yy, len, 2, i === 1 ? lk.hot : lk.frame);
      }
    }
    slimBar(c, x, y, w, h, 0, { rim: hit ? '#ffffff' : lk.frame, rimLo: '#1a0608', well: '#1a080c', cap: false });
    const shown = b.mode === 'intro' ? appear : b.hp / b.maxHp;
    bar(c, x, y, w, h, b.mode === 'intro' ? appear : b.hpLag / b.maxHp, ['#fff0d0', '#f0d2aa', '#c8a888']);
    bar(c, x, y, w, h, shown, b.mode === 'phase' && blink(t, 6, 0.5) ? ['#fff4d0', '#ffe0a0', lk.bar[0], lk.bar[1]] : lk.bar);
    // Glanzkante; ab der zweiten Phase wandert ein Glutschimmer über die Leiste
    const fw = snap(w * clamp(shown, 0, 1));
    if (fw > 4) {
      fill(c, x, y, fw, 2, 'rgba(255,255,255,0.22)');
      if (b.phase > 0 && !b.dead) {
        const gx = x + snap(((t * 160) % (fw + 60)) - 30);
        c.save();
        c.beginPath(); c.rect(x, y, fw, h); c.clip();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha *= 0.5;
        fill(c, gx, y, 20, h, lk.hot);
        fill(c, gx + 6, y, 8, h, '#ffffff');
        c.restore();
      }
    }
    // Phasen-Kerben als Runen: hell, solange die Grenze vor dem Boss liegt; erloschen, wenn überschritten
    for (const ph of b.phaseHp) {
      const px = x + snap(w * ph / b.maxHp), lit = b.hp > ph;
      fill(c, px - 2, y - 2, 4, h + 4, INK);
      fill(c, px - 6, y - 10, 12, 12, INK);
      fill(c, px - 4, y - 8, 8, 8, lit ? lk.hot : '#3a2c34');
      fill(c, px - 2, y - 10, 4, 12, INK);
      fill(c, px - 2, y - 8, 2, 2, lit ? '#ffffff' : '#5a4a54');
    }
    // Wappen: Bildnis des Bosses links neben der Leiste
    const P = bossPortrait(b.id), ms = 40, mx = x - 6 - ms - 18, my = y + h / 2 - ms / 2;
    frame(c, mx, my, ms, ms, hit ? '#ffffff' : lk.frame, '#1a0608');
    fill(c, mx + 4, my + 4, ms - 8, ms - 8, lk.dark);
    if (P) {
      const s = Math.min((ms - 10) / P.width, (ms - 10) / P.height);
      const pw = Math.round(P.width * s), ph = Math.round(P.height * s);
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(P, Math.round(mx + ms / 2 - pw / 2), Math.round(my + ms - 5 - ph), pw, ph);
      c.restore();
    }
    if (b.phase > 0 && !b.dead) {       // Phase zwei: das Wappen glimmt
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= stepA(0.25 + 0.2 * Math.sin(t * 5));
      fill(c, mx + 4, my + 4, ms - 8, ms - 8, lk.acc);
      c.restore();
    }
    text(c, tr('boss.' + b.id), x, y - 14, { scale: 2, align: 'left', color: ['#fff0c0', '#ffd890', '#ffc070', '#ffb35a', '#f09a40', '#d87a28', '#b85a18'], glow: '#4a0a04' });
    text(c, tr('hud.bossPhase', { n: fmtInt(Math.min(b.phase + 1, b.phases)), max: fmtInt(b.phases) }), x + w, y - 14, { scale: 1, align: 'right', color: '#d0a890' });
    c.restore();
    // Taktik-Hinweis: blendet nach dem Auftritt ein und nach einigen Sekunden aus
    const tip = g.bossTip || 0;
    if (tip > 0 && b.mode !== 'intro' && !b.dead) {
      c.save();
      c.globalAlpha = stepA(Math.min(1, tip, (11 - tip) * 2));
      hudNote(c, tr('boss.' + b.id + '.tip'), VIEW_W / 2, y - 42, { color: '#ffe0a0', accent: lk.hot, line: lk.frame });
      c.restore();
    }
  }

  // Ankündigungen und Betäubung der Bosse (UI-Ebene, Kamera-Koordinaten)
  function drawBossOverlay(c, g, t) {
    const b = g.boss;
    if (!b || b.dead || b.mode !== 'fight') return;
    if (b.tell && (Math.floor(t * 16) % 2 === 0)) {
      // also: weitere Stellen mit demselben Zeichen (Malakars Trugbilder täuschen den Angriff mit an)
      for (const x of [b.tell.x, ...(b.tell.also || [])]) {
        text(c, b.tell.red ? '!!' : '!', x, b.tell.y, { scale: 3, color: b.tell.red ? '#ff3a2a' : '#ffffff', glow: '#2a0204' });
      }
    }
    // Sterne über betäubten Bossen
    let sx = null, sy = 0, rx = 40;
    if (b.id === 'cave' && b.act === 'stunned') { sx = b.x; sy = GROUND_Y - VHAROG.h + 30; }
    else if (b.id === 'graveyard' && b.seq && b.seq.stage === 'down') { sx = b.seq.x; sy = GROUND_Y - 50; }
    else if (b.id === 'blight') { for (const k of b.kings) if (k.act === 'recover' && k.at > 0.8) stars(c, k.x, GROUND_Y - RATKING.h * k.k - 20, 34, t); }
    else if (b.id === 'forest' && b.act === 'stuck') { sx = b.x; sy = b.y - 70; }
    else if (b.id === 'shore' && (b.act === 'hooked' || b.act === 'stagger')) { sx = b.x; sy = GROUND_Y - DRAUG.h - 10; rx = 50; }
    else if (b.id === 'pass' && b.act === 'stagger') { sx = b.x; sy = GROUND_Y - HRIM.h - 10; rx = 50; }
    else if (b.id === 'hell' && (b.act === 'stagger' || b.act === 'stunned')) { sx = b.form === 'warrior' ? b.x : 960; sy = b.form === 'warrior' ? GROUND_Y - BAAL.h - 20 : baalHeartY(b) - 80; rx = 50; }
    if (b.id === 'swamp') for (const h of hydraAll(b)) if (h.alive && h.s === 'stuck') stars(c, h.x, h.y - 46, 30, t);
    if (sx !== null) stars(c, sx, sy, rx, t);
  }
  function stars(c, x, y, rx, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * Math.PI * 2) / 3;
      const px = snap(x + Math.cos(a) * rx), py = snap(y + Math.sin(a) * 6);
      const col = Math.sin(a) > 0 ? '#ffd34a' : '#fff6c0';
      box(c, px - 3, py, 8, 2, col);
      box(c, px, py - 3, 2, 8, col);
    }
  }

  // Farben der Wellen-Ereignisse (Banner, HUD-Zeile)
  const EVENT_COLOR = '#c88aff';
  const EVENT_TITLE = ['#fbeaff', '#f0d0ff', '#e0b0ff', '#c88aff', '#a868e8', '#8848c8', '#6a30a0'];

  // Titelkarte eines Bosses: Ornamentlinien in seiner Farbe, Dornen und Wappenraute, Glut hinter dem Namen
  function bossCard(c, id, cy, q, t) {
    const lk = BA.look(id);
    const open = clamp(q / 0.12, 0, 1), half = snap(260 * (1 - Math.pow(1 - open, 3)));
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= stepA(0.35 + 0.1 * Math.sin(t * 4));
    glow(c, L.titleGlow, VIEW_W / 2, cy - 12, 560, 110, 0.6);
    c.restore();
    for (const [yy, col, th] of [[cy - 46, lk.frame, 2], [cy - 42, lk.dark, 2], [cy + 10, lk.acc, 2], [cy + 14, lk.dark, 2]]) fill(c, VIEW_W / 2 - half, yy, half * 2, th, col);
    if (half < 40) return;
    // Dornen an den Linienenden
    for (const d of [-1, 1]) {
      const ex = VIEW_W / 2 + d * half;
      for (const yy of [cy - 46, cy + 10]) {
        fill(c, d < 0 ? ex - 12 : ex, yy - 2, 12, 6, INK);
        fill(c, d < 0 ? ex - 10 : ex, yy, 10, 2, lk.hot);
      }
    }
    // Wappenraute in der Mitte der unteren Linie
    const cx = VIEW_W / 2;
    fill(c, cx - 8, cy + 4, 16, 16, INK);
    fill(c, cx - 4, cy, 8, 24, INK);
    fill(c, cx - 4, cy + 6, 8, 12, lk.acc);
    fill(c, cx - 2, cy + 2, 4, 20, lk.acc);
    fill(c, cx - 2, cy + 6, 2, 4, lk.hot);
  }

  function drawBanner(c, b, g, t) {
    const q = b.t / b.dur;
    const a = q < 0.15 ? q / 0.15 : q > 0.8 ? (1 - q) / 0.2 : 1;
    c.save();
    c.globalAlpha = stepA(a);
    const cy = 190, maxW = VIEW_W - 80;
    // lange Unterzeilen (Wellen-Hinweise, Boss-Phasen) ausgewogen auf mehrere Zeilen umbrechen
    const subs = bannerLines(c, b.sub, maxW, 2);
    // note = Regelzeile unter dem Untertitel (Boss-Banner: Teilheilung ab Hart)
    const extra = (Math.max(0, subs.length - 1) + (b.note ? 1 : 0)) * 22;
    band(c, cy - 6 + extra / 2, 96 + extra, 0.7);
    const card = b.boss && g && g.boss;
    if (card) bossCard(c, g.boss.id, cy, q, t || 0);
    let ts = b.clear ? 3 : 4;
    if (measure(c, b.title, ts) > maxW) ts--;           // Schutz für sehr lange Titel
    text(c, b.title, VIEW_W / 2, cy, {
      scale: ts,
      color: b.biome ? LOGO
        : b.boss ? ['#fff0d0', '#ffc8a0', '#ff9a6a', '#ff6a40', '#e0402a', '#b02020', '#801414']
        : b.event ? EVENT_TITLE
          : b.haunt ? ['#fff0e8', '#ffd8c8', '#ffb8a0', '#ff8a70', '#e8584a', '#b83030', '#801818']
          : b.elite ? ['#fff0c0', '#ffd890', '#ffc070', '#ffb35a', '#f09a40', '#d87a28', '#b85a18']
            : ['#fff8e8', '#f8ead0', '#f0dcb8', '#e8d0a8', '#d8bc90', '#c8a878', '#b89060'],
      glow: b.biome ? '#6a0a0a' : b.boss ? '#2a0204' : b.event ? '#3a0a4a' : b.haunt ? '#2a0808' : '#8a1010',
    });
    if (b.biome) divider(c, VIEW_W / 2, cy + 12, 220);   // neuer Abschnitt
    else if (b.haunt && HAUNTS[b.haunt]) {                // Heimsuchung: Linie in ihrer Farbe, ihr Siegel in der Mitte
      const col = HAUNTS[b.haunt].col;
      fill(c, VIEW_W / 2 - 200, cy + 10, 186, 2, col);
      fill(c, VIEW_W / 2 + 14, cy + 10, 186, 2, col);
      hauntSigil(c, b.haunt, VIEW_W / 2 - 5, cy + 6, 2);
    }
    else if (b.event) {                                    // Wellen-Ereignis: violette Doppellinie mit Raute
      fill(c, VIEW_W / 2 - 200, cy + 10, 186, 2, EVENT_COLOR);
      fill(c, VIEW_W / 2 + 14, cy + 10, 186, 2, EVENT_COLOR);
      fill(c, VIEW_W / 2 - 4, cy + 6, 8, 10, '#f0c8ff');
      fill(c, VIEW_W / 2 - 8, cy + 8, 16, 6, '#f0c8ff');
    } else if (!card) fill(c, VIEW_W / 2 - 200, cy + 10, 400, 2, '#c83c28');
    subs.forEach((line, i) => text(c, line, VIEW_W / 2, cy + 36 + i * 22, { scale: 2, color: '#d0c0a8' }));
    if (b.note) text(c, b.note, VIEW_W / 2, cy + 36 + subs.length * 22, { scale: 2, color: '#e0907a' });
    c.restore();
  }

  // Zeilen gleich lang statt einer vollen und eines kurzen Rests; passt alles, bleibt es eine Zeile
  // Vorrang haben natürliche Fugen: erst „ · “ (zwei Hinweise in einem), dann Gedankenstrich, Doppelpunkt, Semikolon.
  function bannerLines(c, str, maxW, scale) {
    if (!str) return [];
    const w = measure(c, str, scale);
    if (w <= maxW) return [str];
    const fits = (s) => measure(c, s, scale) <= maxW;
    const parts = str.split(' · ');
    if (parts.length > 1 && parts.every(fits)) {
      const out = [parts[0]];
      for (const s of parts.slice(1)) {
        const joined = out[out.length - 1] + ' · ' + s;
        if (fits(joined)) out[out.length - 1] = joined; else out.push(s);
      }
      return out;
    }
    let best = null;
    for (const m of str.matchAll(/ – |: |; /g)) {
      const cut = m.index + (m[0] === ' – ' ? 2 : 1);
      const a = str.slice(0, cut), b = str.slice(m.index + m[0].length);
      const wa = measure(c, a, scale), wb = measure(c, b, scale);
      if (wa > maxW || wb > maxW || Math.min(wa, wb) < w * 0.25) continue;
      if (!best || Math.max(wa, wb) < best.k) best = { k: Math.max(wa, wb), lines: [a, b] };
    }
    if (best) return best.lines;
    const n = Math.ceil(w / maxW);
    const lines = wrapLines(c, str, Math.min(maxW, w / n + 40), scale);
    return lines.length > n ? wrapLines(c, str, maxW, scale) : lines;
  }

  /* ---------------- Bildschirme ---------------- */
  function overlay(c, col) { c.fillStyle = col; c.fillRect(0, 0, VIEW_W, VIEW_H); }

  const LOGO = ['#fff8e0', '#f8e0a8', '#f0c878', '#d89a48', '#b06a28', '#d89040', '#f0c060'];

  // Versions-Plakette am Titel-Logo („DELUXE“-Aufkleber der 16-Bit-Zeit):
  // stempelt sich nach dem Logo ein, danach Glanzstreifen und Funkeln
  const BADGE_IN = 0.35;                          // Verzögerung nach Betreten des Titels
  const BADGE_STAGES = [[0.06, 5], [0.12, 4]];    // Stempel: Schriftgröße 5 → 4 → 3
  const BADGE_HIT = 0.17;                         // Ende des Aufschlags
  const GLINT_PERIOD = 3.5, GLINT_DUR = 0.5, TWINKLE_DUR = 0.4;
  const RIBBON_UNROLL = 0.3;                      // Banderole rollt in 4 Stufen aus
  const FIRE = ['#fff4b0', '#ffe070', '#ffc040', '#ff9a28', '#f07020', '#d84818', '#b03010'];

  // Banderole mit dem Update-Namen: rollt hinter der Plakette nach links aus,
  // Schwalbenschwanz am linken Ende, Glut steigt auf
  function drawUpdateRibbon(c, t, st, px, py, pw, ph) {
    const label = tr('title.update');
    if (!label) return;
    const s = 2;
    const tw = measure(c, label, s);
    const rh = snap(PixelFont.capHeight(c, s) + 12);
    const right = px + 8;                         // rechtes Ende liegt unter der Plakette
    const rw = snap(tw + 40);
    const left = right - rw;
    const k = stepA((st - BADGE_HIT) / RIBBON_UNROLL);
    const cur = snap(rw * k);
    if (cur <= 0) return;
    const lx = right - cur;
    const ry = snap(py + ph / 2 - rh / 2);

    // Zeilenweise, damit der Schwalbenschwanz-Einschnitt pixelgenau bleibt
    const rows = rh / 2, mid = (rows - 1) / 2;
    for (let i = 0; i < rows; i++) {
      const yy = ry + i * 2;
      const cut = snap(10 * (1 - Math.abs(i - mid) / mid));
      const x0 = lx + cut;
      if (i === 0 || i === rows - 1) { fill(c, x0, yy, right - x0, 2, INK); continue; }
      const col = i === 1 ? '#a02a14' : i === rows - 2 ? '#140202' : '#2a0606';
      fill(c, x0, yy, 4, 2, INK);
      fill(c, x0 + 4, yy, right - x0 - 4, 2, col);
    }
    // Schrift erscheint mit dem Ausrollen, mittig im sichtbaren Teil
    c.save();
    c.beginPath(); c.rect(lx, ry, cur, rh); c.clip();
    text(c, label, (left + 12 + px) / 2, ry + rh / 2 + 1, { scale: s, color: FIRE, glow: '#2a0404', baseline: 'middle' });
    c.restore();

    if (k < 1) return;
    // Glut: drei Funken steigen auf und verlöschen
    for (let i = 0; i < 3; i++) {
      const cyc = t * 0.6 + i * 0.37;
      const q = cyc % 1;
      const ex = snap(left + 16 + ((i * 53 + Math.floor(cyc) * 97) % (rw - 40)));
      const ey = snap(ry - 2 - q * 26);
      c.save();
      c.globalAlpha = stepA(1 - q);
      fill(c, ex, ey, 2, 2, q < 0.4 ? '#ffd060' : '#ff7a20');
      c.restore();
    }
  }

  function drawVersionBadge(c, g, t, logoRight, logoTop) {
    const st = g.stateT - BADGE_IN;
    if (st < 0) return;
    let s = 3;
    for (const [until, sc] of BADGE_STAGES) if (st < until) { s = sc; break; }
    const dy = st >= BADGE_STAGES[1][0] && st < BADGE_HIT ? 2 : 0;   // Aufschlag

    const label = tr('title.version', { v: GAME_VERSION });
    const tw = measure(c, label, s);
    const th = PixelFont.capHeight(c, s);
    const w = snap(tw + 2 * (8 + s * 3)), h = snap(th + 2 * (4 + s * 2));
    // Mittelpunkt fest (an der Endgröße ausgerichtet): sitzt auf der oberen rechten
    // Logo-Ecke und überlappt den letzten Buchstaben nur knapp
    const hEnd = snap(PixelFont.capHeight(c, 3) + 2 * (4 + 3 * 2));
    const cx = logoRight + 10, cy = logoTop - hEnd / 2 + 8;
    const x = snap(cx - w / 2), y = snap(cy - h / 2) + dy;

    if (st >= BADGE_HIT) drawUpdateRibbon(c, t, st, x, y, w, h);
    // Schlagschatten
    c.save();
    c.globalAlpha = 0.5; fill(c, x + 4, y + 4, w, h, INK);
    c.restore();
    // Wimpel-Zipfel unten links
    fill(c, x + 6, y + h, 14, 4, INK);
    fill(c, x + 8, y + h, 10, 2, '#4a0808');
    fill(c, x + 6, y + h + 4, 6, 2, INK);
    // Plakette
    fill(c, x, y, w, h, INK);
    fill(c, x + 2, y + 2, w - 4, h - 4, '#6e1010');
    fill(c, x + 2, y + 2, w - 4, snap((h - 4) / 2), '#94181a');
    fill(c, x + 2, y + 2, w - 4, 2, '#e8b860');
    fill(c, x + 2, y + 2, 2, h - 4, '#c08840');
    fill(c, x + 2, y + h - 4, w - 4, 2, '#360606');
    fill(c, x + w - 4, y + 4, 2, h - 6, '#420808');
    // Nieten
    for (const nx of [x + 6, x + w - 10]) {
      const ny = snap(y + h / 2 - 2);
      fill(c, nx, ny, 4, 4, '#d89a48');
      fill(c, nx, ny, 2, 2, '#fff0c0');
    }
    text(c, label, x + w / 2, y + h / 2 + 1, { scale: s, color: LOGO, glow: '#2a0404', baseline: 'middle' });

    if (st < BADGE_HIT) return;
    // anklickbar: öffnet die Chronik der Versionen (js/menu.js openChangelog)
    Hits.add('badge', 0, x - 4, y - 4, w + 8, h + 12);
    if (mouseIn(x - 4, y - 4, w + 8, h + 12)) {
      // Zeiger darüber: goldener Rahmen, Hinweis darüber (unten liegt das Logo)
      fill(c, x - 2, y - 2, w + 4, 2, '#fff0c0');
      fill(c, x - 2, y + h, w + 4, 2, '#fff0c0');
      fill(c, x - 2, y - 2, 2, h + 4, '#fff0c0');
      fill(c, x + w, y - 2, 2, h + 4, '#fff0c0');
      const hintTxt = tr('changelog.open'), hw = measure(c, hintTxt, 1);
      const hx = snap(Math.min(x + w / 2, VIEW_W - 12 - hw / 2)), hy = y - 16;
      fill(c, snap(hx - hw / 2 - 6), hy - 8, snap(hw + 12), 16, 'rgba(8,4,12,0.85)');
      text(c, hintTxt, hx, hy, { scale: 1, baseline: 'middle', color: '#ffd9a0' });
    }
    const p = (st - BADGE_HIT) % GLINT_PERIOD;
    if (p < GLINT_DUR) {
      // diagonaler Glanzstreifen, auf die Plakette begrenzt
      c.save();
      c.beginPath(); c.rect(x + 2, y + 2, w - 4, h - 4); c.clip();
      const gx = x - h + (w + h) * (p / GLINT_DUR);
      for (let yy = y; yy < y + h; yy += 2) {
        const sx = gx + (y + h - yy) * 0.6;
        c.globalAlpha = stepA(0.6); fill(c, sx, yy, 6, 2, '#fff8e0');
        c.globalAlpha = stepA(0.3); fill(c, sx + 10, yy, 2, 2, '#fff8e0');
      }
      c.restore();
    } else if (p < GLINT_DUR + TWINKLE_DUR) {
      // Funkeln an der oberen rechten Ecke
      const q = (p - GLINT_DUR) / TWINKLE_DUR;
      const L = q < 0.25 || q > 0.75 ? 2 : 4;
      const sx = snap(x + w - 4), sy = snap(y + 2);
      fill(c, sx, sy - L, 2, L * 2 + 2, '#fff0c0');
      fill(c, sx - L, sy, L * 2 + 2, 2, '#fff0c0');
      fill(c, sx, sy, 2, 2, '#ffffff');
    }
  }

  /* ---------- Startbildschirm: Glut, die auf den ersten Klick wartet (Ton-Freigabe) ---------- */
  const WAKE_FIRE = [16, 30, 46, 60, 44, 28, 14];   // Grundhöhe der Flammenzungen (UI-Einheiten)
  const WAKE_COLS = ['#7a1a0a', '#c83a14', '#ff5a1e', '#ff8a32', '#ffd34a', '#fff0c0'];

  function drawWake(c, g, t) {
    const w = g.wake, st = g.stateT;
    const fl = w.lit ? clamp(w.litT / WAKE_FLARE, 0, 1) : 0;      // Aufflammen 0…1
    const out = stepA((1 - fl) / 0.35);                          // zum Schluss stufig ins Schwarz
    const inA = stepA(st / 0.6) * out;
    const boost = 1 + 3.2 * easeOut(clamp(fl / 0.45, 0, 1));     // Flammen schießen hoch
    const cx = VIEW_W / 2, cy = snap(VIEW_H / 2 + 12);
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.6) + 0.08 * Math.sin(t * 11);

    c.save();
    c.globalAlpha = inA;

    // Schein hinter der Glut, atmet; wächst beim Aufflammen
    glow(c, L.introGlow, cx, cy - 20, 280 * boost, 180 * boost, pulse);

    // Flammenzungen: Säulen aus 4er-Blöcken, oben heller
    const B = 6;
    for (let i = 0; i < WAKE_FIRE.length; i++) {
      const x = snap(cx + (i - (WAKE_FIRE.length - 1) / 2) * B * 2 - B);
      const flick = 0.7 + 0.3 * Math.sin(t * 9 + i * 1.7) + 0.12 * Math.sin(t * 23 + i * 4.1);
      const h = Math.max(B, Math.round(WAKE_FIRE[i] * flick * boost / B) * B);
      for (let y = 0; y < h; y += B) {
        const k = y / Math.max(B, h);
        const col = WAKE_COLS[Math.min(WAKE_COLS.length - 1, Math.floor(1 + k * (WAKE_COLS.length - 1)))];
        const wd = k > 0.75 ? B : B * 2;                         // Spitzen schmaler
        fill(c, x + (B * 2 - wd) / 2, cy - y - B, wd, B, col);
      }
    }
    // Glutbett
    for (let i = -5; i <= 5; i++) {
      const hot = Math.sin(t * 3 + i * 2.3) > 0.2;
      fill(c, snap(cx + i * B * 2 - B), cy, B * 2, B, hot ? '#ff5a1e' : '#7a1a0a');
      if (Math.abs(i) < 4) fill(c, snap(cx + i * B * 2), cy + B, B * 2, B, '#3a0a06');
    }

    // aufsteigende Funken (deterministisch aus t)
    const n = w.lit ? 26 : 12;
    for (let i = 0; i < n; i++) {
      const p = (t * (0.35 + (i % 5) * 0.06) + i * 0.137) % 1;
      const sx = cx + Math.sin(i * 12.9) * 36 * boost + Math.sin(t * 2 + i) * 8 * p;
      const sy = cy - 16 - p * (120 + 140 * (boost - 1));
      c.globalAlpha = inA * stepA(1 - p);
      fill(c, snap(sx), snap(sy), i % 3 ? 2 : 4, i % 3 ? 2 : 4, i % 2 ? '#ffd34a' : '#ff8a32');
    }
    c.globalAlpha = inA;

    // Druckwelle beim Aufflammen
    if (w.lit && fl < 0.8) {
      const r = easeOut(fl / 0.8) * 560;
      c.globalAlpha = stepA(1 - fl / 0.8) * out;
      const segs = 72;
      for (let k = 0; k < segs; k++) {
        const a = k / segs * Math.PI * 2;
        fill(c, snap(cx + Math.cos(a) * r), snap(cy - 14 + Math.sin(a) * r * 0.62), 4, 4, k % 2 ? '#ffd34a' : '#ff8a32');
      }
      c.globalAlpha = inA;
    }

    // Texte: verblassen beim Aufflammen
    const ta = stepA(clamp((st - 0.35) / 0.4, 0, 1)) * stepA(1 - fl * 3) * out;
    if (ta > 0) {
      c.globalAlpha = ta;
      text(c, tr('wake.title'), cx, cy - 130, { scale: 3, color: '#ffd9a0', glow: '#7a2a08' });
      if (w.lit || w.waitT >= 0 || blink(t, 1.2, 0.72)) {
        text(c, tr('wake.prompt'), cx, cy + 66, { scale: 2, color: '#ffd34a', glow: '#5a1a06' });
      }
      text(c, tr('wake.sound'), cx, cy + 98, { scale: 1, color: '#8a7a68' });
    }
    c.restore();

    // greller Blitz im Moment des Schlags
    const fa = clamp(1 - Math.abs(fl - 0.38) / 0.14, 0, 1);
    if (fa > 0) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = stepA(fa) * 0.7;
      fill(c, 0, 0, VIEW_W, VIEW_H, '#ff9a4a');
      c.restore();
    }
  }

  /* ---------- Studio-Intro (Brotlaib-Logo, GlowishCoding) ---------- */
  const INTRO_BS = 4;          // UI-Einheiten je Logopixel (= 2 Weltpixel)
  const INTRO_GS = 3;          // dito für das GlowishCoding-Zeichen

  function drawIntro(c, g, t) {
    const A = IntroArt.get(), B = A.bread, st = g.stateT;
    const out = stepA((INTRO_DUR - st) / 0.4);                 // stufiges Ausblenden am Ende
    const inK = clamp(st / 0.45, 0, 1);
    const bw = B.w * INTRO_BS, bh = B.h * INTRO_BS;
    const tagY = bh + 46, studioY = tagY + 56;                 // Abstände ab Logo-Oberkante
    const top = snap((VIEW_H - (studioY + 16)) / 2);
    const bx = snap(VIEW_W / 2 - bw / 2), by = top + snap((1 - easeOut(inK)) * 18);

    // Glutschein hinter dem Laib, atmet leicht
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = stepA(inK * out * (0.8 + 0.2 * Math.sin(t * 4)));
    const ig = L.introGlow;
    c.drawImage(ig.c, snap(VIEW_W / 2 - ig.w / 2), snap(by + bh * 0.45 - ig.h / 2), ig.w, ig.h);
    c.restore();

    c.save();
    c.globalAlpha = stepA(inK) * out;
    c.drawImage(B.cv, bx, by, bw, bh);
    drawIntroFlash(c, B, bx, by, st - INTRO_PING);
    c.restore();

    // „a bready game experiment“
    const ta = stepA((st - 0.9) / 0.3) * out;
    if (ta > 0) {
      c.save(); c.globalAlpha = ta;
      text(c, tr('intro.tagline'), VIEW_W / 2, top + tagY, { scale: 2, color: '#c8b8a0' });
      c.restore();
    }

    // GlowishCoding: Zeichen + Schriftzug, mittig nebeneinander
    const sa = stepA((st - 1.25) / 0.3) * out;
    if (sa > 0) {
      const G = A.glyph, gw = G.w * INTRO_GS, gh = G.h * INTRO_GS;
      const name = tr('intro.studio'), nw = measure(c, name, 3), gap = 14;
      const x0 = snap(VIEW_W / 2 - (gw + gap + nw) / 2), cy = top + studioY;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = stepA(sa * (0.7 + 0.3 * Math.sin(t * 5)));
      const gg = L.glyphGlow;
      c.drawImage(gg.c, snap(x0 + gw / 2 - gg.w / 2), snap(cy - gg.h / 2), gg.w, gg.h);
      c.restore();
      c.save(); c.globalAlpha = sa;
      c.drawImage(G.cv, x0, snap(cy - gh / 2), gw, gh);
      text(c, name, x0 + gw + gap, cy, { scale: 3, align: 'left', baseline: 'middle', color: '#bff6ff', glow: '#0e3050' });
      c.restore();
    }
  }

  // Aufblitzen am Logo-Rand: kurzer weißer Rahmen, dann zwei Lichtkometen
  // von oben gegenläufig um die Silhouette, zum Schluss ein Funkeln
  function drawIntroFlash(c, B, bx, by, fp) {
    if (fp < 0 || fp > 1.2) return;
    const S = INTRO_BS, rim = B.rim, n = rim.length;
    const px = (p, col, a, grow = 0) => {
      c.globalAlpha = stepA(a);
      c.fillStyle = col;
      c.fillRect(bx + (p.x + p.ox * grow) * S, by + (p.y + p.oy * grow) * S, S, S);
    };
    c.save();
    if (fp < 0.14) for (const p of rim) px(p, '#fff8e0', 1 - fp / 0.14);
    const RUN = 0.65, trail = n * 0.22;
    if (fp >= 0.04 && fp < 0.04 + RUN + 0.25) {
      const head = easeOut(clamp((fp - 0.04) / RUN, 0, 1)) * n / 2;
      const fade = clamp(1 - (fp - 0.04 - RUN) / 0.25, 0, 1);
      for (let i = 0; i < n; i++) {
        // Abstand hinter dem Kopf – Komet A läuft im Uhrzeigersinn, Komet B dagegen
        const d = Math.min(head - i >= 0 ? head - i : Infinity, head - (n - 1 - i) >= 0 ? head - (n - 1 - i) : Infinity);
        if (d > trail) continue;
        const k = d / trail;
        const col = d < 2 ? '#ffffff' : k < 0.35 ? '#ffd34a' : '#ff7a2a';
        px(rim[i], col, (1 - k) * fade);
        if (d < 3) px(rim[i], '#ffd34a', 0.5 * fade, 1);      // Kopf strahlt nach außen
      }
    }
    // Funkeln oben rechts
    const tw = (fp - 0.6) / 0.45;
    if (tw > 0 && tw < 1) {
      const p = rim[Math.floor(n * 0.11)];
      const L = tw < 0.25 || tw > 0.75 ? 2 : 4;
      const sx = bx + p.x * S + S / 2 - 2, sy = by + p.y * S + S / 2 - 2;
      c.globalAlpha = 1; c.fillStyle = '#fff0c0';
      fill(c, sx, sy - L * 2, 4, L * 4 + 4, '#fff0c0');
      fill(c, sx - L * 2, sy, L * 4 + 4, 4, '#fff0c0');
      fill(c, sx, sy, 4, 4, '#ffffff');
    }
    c.restore();
  }

  // Neue Spielversion (js/update.js): anklickbares Banner oben in der Mitte, Goldrand pulsiert ruhig
  function drawUpdateNotice(c, g, t) {
    if (!Updater.latest) return;
    const busy = Updater.loading;
    const label = busy ? tr('update.loading', { v: Updater.latest }) : hint('update.ready', { v: Updater.latest });
    const w = snap(measure(c, label, 2) + 44), h = 34, x = snap(VIEW_W / 2 - w / 2), y = 12;
    const over = !busy && mouseIn(x, y, w, h);
    fill(c, x, y, w, h, INK);
    fill(c, x + 2, y + 2, w - 4, h - 4, over ? '#ffe9a8' : !busy && blink(t, 0.8, 0.6) ? '#e8b860' : '#8a5a28');
    fill(c, x + 4, y + 4, w - 8, h - 8, over ? '#4a1410' : '#1e0a10');
    text(c, label, VIEW_W / 2, y + h / 2 + 1, { scale: 2, baseline: 'middle', color: busy ? '#c8b8a0' : over ? '#fff0c0' : '#ffd34a' });
    if (!busy) Hits.add('update', 0, x, y, w, h);
  }

  function drawTitle(c, g, t) {
    // Hintergrund: Titel-Szene (drawTitleScene) – die Mitte ist dort schon dunkel
    // roter Schein hinter dem Logo
    c.save();
    c.globalCompositeOperation = 'lighter';
    const tg = L.titleGlow;
    c.drawImage(tg.c, snap(VIEW_W / 2 - tg.w / 2), snap(150 - tg.h / 2), tg.w, tg.h);
    c.restore();

    const logo = tr('title.logo');
    text(c, logo, VIEW_W / 2, 176, { scale: 8, color: LOGO, glow: '#6a0a0a' });
    drawVersionBadge(c, g, t, VIEW_W / 2 + measure(c, logo, 8) / 2, 176 - PixelFont.capHeight(c, 8));
    text(c, tr('title.tagline'), VIEW_W / 2, 214, { scale: 2, color: '#c8b8a0' });
    divider(c, VIEW_W / 2, 232, 160);

    // Hauptmenü als Kacheln (Modi oben, Menüs unten), darunter die Beschreibung der gewählten Kachel
    const items = MENUS.main();
    const bottom = drawTiles(c, g, t, 'main', items);
    const cur = items[clamp(g.menuSel.main || 0, 0, items.length - 1)];
    infoPill(c, cur.locked ? tr(cur.lockKey) : cur.desc(), bottom + 14, cur.locked ? '#a898b8' : '#d8c8a8');
    // Runenstein: Stand und Hinweis auf die einmalige Ladung
    // (auf der Kachel des Endlosen Abstiegs dessen eigener Runenstein, mit Kreis und durchgehender Welle)
    const rsMode = cur.id === 'endless' && !cur.locked ? 'endless' : 'arena';
    const rs = Checkpoint.charge(rsMode) && Checkpoint.load(rsMode);
    if (rs) {
      const info = (rsMode === 'endless'
        ? tr('title.runestoneEndless', { circle: roman(rs.circle), wave: fmtInt(checkpointWave(rs)), score: fmt(rs.score) })
        : tr('title.runestone', { wave: fmtInt(rs.wave), biome: tr('biome.' + rs.biome), score: fmt(rs.score) }))
        + '  ·  ' + tr(Checkpoint.charge(rsMode) === 'death' ? 'title.runestoneDeath' : 'title.runestoneQuit');
      infoPill(c, info, bottom + 32, '#b8a0d8');
    }
    if (g.highscore > 0) {
      text(c, tr('title.record', { score: fmt(g.highscore), wave: fmtInt(g.bestWave) }), VIEW_W / 2, VIEW_H - 46, { scale: 1, color: '#a89fae' });
    }
    /* Abzeichen unter dem Logo, als Reihe zentriert: wahres Ende (Krone + Text), Trophäe für alle Gold-Taten,
       Abgrund-Siegel mit der Ziffer des tiefsten je erreichten Kreises (Lohn der Tiefe, ab Kreis V) */
    const badges = [], by = VIEW_H - 70;
    if (g.trueEnd) {
      const label = tr('title.trueEnd.' + g.trueEnd), lw = measure(c, label, 1);
      badges.push({ w: 27 + lw, draw: (x) => {
        icon(c, g.trueEnd === 'shatter' ? 'crownBroken' : 'crown', x + 9, by, 2);
        text(c, label, x + 27, by + 4, { scale: 1, align: 'left', color: g.trueEnd === 'shatter' ? '#ffc8a0' : '#ffd34a' });
      } });
    }
    if (Deeds.allGold()) badges.push({ w: 18, draw: (x) => icon(c, 'trophy', x + 9, by, 2) });
    if (Deeds.deep() >= DEPTH_REWARD.seal) {
      const num = roman(Deeds.deep()), nw = measure(c, num, 1);
      badges.push({ w: 26 + nw, draw: (x) => {
        icon(c, 'abyssSeal', x + 11, by, 2);
        text(c, num, x + 26, by + 4, { scale: 1, align: 'left', color: Deeds.deep() >= DEPTH_REWARD.ember ? '#ffb35a' : '#c88aff' });
      } });
    }
    if (badges.length) {
      let bx = VIEW_W / 2 - (badges.reduce((n, b) => n + b.w, 0) + 14 * (badges.length - 1)) / 2;
      for (const b of badges) { b.draw(Math.round(bx)); bx += b.w + 14; }
    }
    text(c, hint('title.hint'), VIEW_W / 2, VIEW_H - 24, { scale: 1, color: '#8a7f90' });
    drawUpdateNotice(c, g, t);
  }

  // Wortumbruch: Zeilen, die je höchstens maxW breit sind (ein einzelnes zu langes Wort bleibt eine Zeile)
  function wrapLines(c, str, maxW, scale = 1) {
    const out = [];
    let line = '';
    // Prozentzeichen und Einheiten („75 %“, „2 s“, „90 px“) bleiben an ihrer Zahl
    const words = [];
    for (const w of str.split(' ')) {
      if (words.length && (/^%[.,;:!?)]*$/.test(w) || (/^(s|ms|px)[.,;:!?)]*$/.test(w) && /\d$/.test(words[words.length - 1])))) words[words.length - 1] += ' ' + w; else words.push(w);
    }
    for (const wd of words) {
      const test = line ? line + ' ' + wd : wd;
      if (measure(c, test, scale) > maxW && line) { out.push(line); line = wd; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  function wrap(c, str, x, y, maxW, lh, o) {
    for (const line of wrapLines(c, str, maxW, o.scale)) { text(c, line, x, y, o); y += lh; }
    return y;
  }

  /* ---------- Steuerungs-Tafel (vor Welle 1, aus Pause und Optionen): drei Seiten mit Spielgrafik ----------
     Seite 0 Dein Barbar (Moves), 1 Die Feinde (Rollen, Warnzeichen, Champions), 2 Überleben (Leisten, Combo, Gold, System). */

  // gebackenes Sprite in der UI-Ebene: Fußpunkt (fx, fy) in Einheiten, SC Einheiten je Spritepixel (2 = Weltgröße)
  function drawSpriteUI(c, s, fx, fy, SC = 2, alpha = 1) {
    if (!s) return;
    c.save();
    c.imageSmoothingEnabled = false;
    if (alpha < 1) c.globalAlpha *= alpha;
    c.drawImage(s.cv, snap(fx - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
    c.restore();
  }

  // gezeichnete Umrisse der gezeigten Frames ab dem Fußpunkt: [links, rechts, oben, unten] in Spritepixeln
  // (am Sprite gemessen, v0.9.6 – nach dem Neuzeichnen eines Bogens nachmessen); fehlt ein Eintrag, gilt die Zelle
  const CTRL_BOX = {
    player: { run2: [8, 30, 47, 1], jumpUp: [14, 28, 47, 1], slashWind: [17, 11, 56, 1], slashHit: [14, 33, 45, 1], kickHit: [17, 21, 52, 1], block: [12, 16, 50, 1], roll1: [11, 11, 28, 0], whirl1: [15, 29, 47, 1], idle0: [10, 30, 48, 1] },
    axeman: { run2: [9, 26, 47, 1], jumpUp: [11, 25, 55, 1], slashWind: [22, 15, 58, 1], slashHit: [15, 42, 44, 1], kickHit: [12, 21, 57, 1], block: [12, 17, 55, 1], roll1: [13, 14, 38, 0], whirl1: [13, 38, 47, 1], idle0: [10, 25, 48, 1] },
    hexer: { run2: [8, 25, 58, 1], jumpUp: [14, 28, 66, 1], slashWind: [32, 13, 65, 1], slashHit: [14, 43, 45, 13], kickHit: [17, 25, 67, 1], block: [12, 16, 68, 1], roll1: [14, 15, 50, 0], whirl1: [15, 41, 47, 9], idle0: [10, 21, 60, 1] },
    clawer: { run2: [8, 30, 46, 1], jumpUp: [14, 30, 42, 1], slashWind: [31, 12, 55, 1], slashHit: [26, 32, 45, 1], kickHit: [18, 25, 47, 1], block: [12, 22, 47, 1], roll1: [17, 17, 27, 0], whirl1: [24, 25, 47, 1], idle0: [13, 32, 45, 1] },
    ghoul: { windup: [10, 19, 32, 0] },
    cultist: { walk0: [21, 13, 36, 1] },   // samt Schild davor
    archer: { shoot: [10, 21, 43, 1] },
    brute: { windup0: [17, 39, 80, 1] },
  };

  // Figur in eine Bildfläche stellen: Umriss waagerecht mittig, Füße auf den Boden (6 über der Unterkante);
  // lift hebt sie an (Sprung), soweit Platz ist; passt sie nicht ganz hinein, bleibt der Kopf sichtbar.
  // Gibt { fx, fy, top } zurück (Fußpunkt und Oberkante der Figur) oder null, solange der Bogen lädt.
  function placeSprite(c, type, frame, o, x, y, w, h, lift = 0) {
    const s = Sprites.get(type, frame, o);
    if (!s) return null;
    const b = (CTRL_BOX[type] && CTRL_BOX[type][frame]) || [s.ax, s.cv.width - s.ax, s.ay, 0];
    const [L, R, U, D] = o.flip ? [b[1], b[0], b[2], b[3]] : b;
    const fx = snap(x + w / 2 - (R - L)), ground = y + h - 6;
    let fy = ground - D * 2 - Math.max(0, Math.min(lift, ground - D * 2 - U * 2 - y - 4));
    if (fy - U * 2 < y + 2) fy = y + 2 + U * 2;
    fy = snap(fy);
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    const sw = fy < ground - 4 ? 32 : 48;   // Bodenschatten, unter der springenden Figur kleiner
    fill(c, snap(x + w / 2 - sw / 2), ground - 2, sw, 4, '#0a0610');
    drawSpriteUI(c, s, fx, fy, 2, o.alpha);
    c.restore();
    return { fx, fy, top: fy - U * 2, s };
  }

  // Bildfläche einer Karte: dunkler Grund mit Bodenstrich
  function artWell(c, x, y, w, h) {
    fill(c, x, y, w, h, '#0e0a14');
    fill(c, x, y + h - 6, w, 2, '#3a2c48');
    fill(c, x, y + h - 4, w, 4, '#16101e');
  }

  // Karte mit Tintenrand und Bronzekante oben
  function ctrlCard(c, x, y, w, h) {
    fill(c, x, y, w, h, INK);
    fill(c, x + 2, y + 2, w - 4, h - 4, '#1c1426');
    fill(c, x + 2, y + 2, w - 4, 2, '#4a3a50');
  }

  // Name in Größe 2, wenn er passt, sonst in Größe 1
  function fitTitle(c, str, x, y, maxW, o = {}) {
    const sc = measure(c, str, 2) <= maxW ? 2 : 1;
    return text(c, str, x, y, { scale: sc, align: 'left', baseline: 'middle', color: '#f4e4c4', ...o });
  }

  // Moves der Seite „Dein Barbar“: Aktions-IDs der Tastenkappen und gezeigter Frame;
  // Hieb, Sturz und Wirbel heißen je Barbar anders, Block und Sturz haben je Barbar eine eigene Unterzeile
  const CTRL_MOVES = [
    { id: 'walk', keys: ['left', 'right', 'down'], frame: 'run2' },
    { id: 'jump', keys: ['up'], frame: 'jumpUp', lift: 24 },
    { id: 'smash', keys: ['up', 'up', 'down'], frame: 'slashWind', lift: 30 },
    { id: 'slash', keys: ['slash'], frame: 'slashHit' },
    { id: 'kick', keys: ['kick'], frame: 'kickHit' },
    { id: 'block', keys: ['block'], frame: 'block' },
    { id: 'dodge', keys: ['dodge'], frame: 'roll1' },
    { id: 'special', keys: ['special'], frame: 'whirl1' },
    { id: 'potion', keys: ['potion'], frame: 'idle0' },
  ];

  function ctrlMoveText(id, hero) {
    const h = 'hero.' + hero;
    if (id === 'slash') return [tr(h + '.slash'), tr(h + '.slashSub')];
    if (id === 'special') return [tr(h + '.whirl'), tr(h + '.whirlSub')];
    if (id === 'smash') return [tr(h + '.smashName'), tr(h + '.smashSub')];
    if (id === 'block') return [tr('controls.move.block'), tr(h + '.blockSub')];
    return [tr('controls.move.' + id), tr('controls.move.' + id + 'Sub')];
  }

  function drawCtrlMoves(c, g, t, X, Y, W, H) {
    const hero = heroId(g.player.hero), H0 = HEROES[hero];
    const pal = { pal: Mastery.spritePal(hero, false) };
    const gap = 8, cw = Math.floor((W - 2 * gap) / 3 / 2) * 2, ch = Math.floor((H - 2 * 6) / 3 / 2) * 2;
    const AW = 110;   // Breite der Bildfläche (Vesh'kars weitester Stabhieb: 114 – die Spitzen dürfen anstoßen)
    CTRL_MOVES.forEach((m, i) => {
      const x = X + (i % 3) * (cw + gap), y = Y + Math.floor(i / 3) * (ch + 6);
      ctrlCard(c, x, y, cw, ch);
      const ax = x + 4, ay = y + 4, ah = ch - 8;
      artWell(c, ax, ay, AW, ah);
      const p = placeSprite(c, H0.sprite, m.frame, pal, ax, ay, AW, ah, m.lift || 0);
      if (p) {
        // kleine Zutaten: Sturzlinien unter dem Sturz, Wischspuren hinter der Rolle, Trank neben der Hand
        if (m.id === 'smash') for (let k = 0; k < 3; k++) fill(c, p.fx - 14 + k * 14, p.fy + 6 + (k % 2) * 6, 2, 12, '#8a7f90');
        if (m.id === 'dodge') for (let k = 0; k < 3; k++) fill(c, p.fx - 44 - k * 6, p.fy - 40 + k * 14, 22, 2, '#6a5e72');
        if (m.id === 'potion') icon(c, 'potion', ax + 18, p.top + 14, 2);
      }
      const tx = ax + AW + 8, tw = x + cw - 6 - tx;   // Platz für „Laufen & Ducken“ in Größe 2 (164)
      const [name, sub] = ctrlMoveText(m.id, hero);
      fitTitle(c, name, tx, y + 18, tw);
      let kx = tx;
      const caps = m.id === 'smash' ? m.keys.map((a) => Controls.actionLabel(a)) : keyCaps(c, m.keys, true, tw);
      for (const q of caps) kx += drawKey(c, q, kx, y + 42) + 4;
      let ty = y + 64;
      if (m.id === 'special') { text(c, tr('controls.move.specialNote'), tx, ty, { scale: 1, align: 'left', baseline: 'middle', color: '#ffb35a' }); ty += 13; }
      wrap(c, fillKeys(sub), tx, ty, tw, 13, { scale: 1, align: 'left', baseline: 'middle', color: '#a89fae' });
    });
  }

  // Seite „Die Feinde“: die vier Rollen am Beispiel der Ruinen, darunter Warnzeichen und Champions
  const CTRL_FOES = [
    { role: 'lunger', type: 'ghoul', frame: 'windup', mark: '!' },
    { role: 'guard', type: 'cultist', frame: 'walk0', shield: true },
    { role: 'ranged', type: 'archer', frame: 'shoot' },
    { role: 'heavy', type: 'brute', frame: 'windup0', mark: '!!' },
  ];

  function warnMark(c, t, mark, x, y, big) {
    if (t >= 0 && Math.floor(t * 4) % 4 === 3) return;   // flackert wie im Kampf (t < 0: ruhig)
    text(c, mark, x, y, { scale: big ? 3 : 2, color: mark === '!!' ? '#ff3a2a' : '#ffffff', glow: INK });
  }

  function drawCtrlFoes(c, g, t, X, Y, W, H) {
    const gap = 8, cw = Math.floor((W - 3 * gap) / 4 / 2) * 2, ch = 276, AH = 170;
    CTRL_FOES.forEach((f, i) => {
      const x = X + i * (cw + gap), y = Y;
      ctrlCard(c, x, y, cw, ch);
      artWell(c, x + 4, y + 4, cw - 8, AH);
      // die Brut holt zum roten (unblockbaren) Hieb aus: Zornfarben flackern wie im Kampf
      const o = { flip: true, pal: f.mark === '!!' && Math.floor(t * 6) % 2 ? 'rage' : 'normal' };
      const p = placeSprite(c, f.type, f.frame, o, x + 4, y + 4, cw - 8, AH);
      if (p && f.shield) drawSpriteUI(c, Sprites.get(ENEMY_TYPES[f.type].shieldSprite, 'up', o), p.fx, p.fy);
      // Warnzeichen über dem Kopf; reicht der Platz nicht (Brut mit erhobener Keule), neben dem Kopf
      if (p && f.mark) {
        const above = p.top - 16 >= y + 18;
        warnMark(c, t, f.mark, above ? p.fx : p.fx + 52, above ? p.top - 16 : p.top + 44, false);
      }
      const key = 'controls.foe.' + f.role;
      text(c, tr('enemy.' + f.type), x + cw / 2, y + AH + 20, { scale: 2, color: '#f4e4c4' });
      text(c, tr(key), x + cw / 2, y + AH + 36, { scale: 1, color: '#ffb35a' });
      wrap(c, fillKeys(tr(key + 'Sub')), x + 12, y + AH + 54, cw - 24, 13, { scale: 1, align: 'left', baseline: 'middle', color: '#a89fae' });
    });

    // Warnzeichen
    const by = Y + ch + 8, bh = H - ch - 8, bw = Math.floor((W - gap) / 2 / 2) * 2;
    ctrlCard(c, X, by, bw, bh);
    text(c, tr('controls.warn.title'), X + 14, by + 18, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    [['!', 'controls.warn.one'], ['!!', 'controls.warn.two']].forEach(([mark, key], k) => {
      const ry = by + 62 + k * 54, str = fillKeys(tr(key)), n = wrapLines(c, str, bw - 92, 1).length;
      warnMark(c, -1, mark, X + 40, ry, true);
      wrap(c, str, X + 76, ry - (n - 1) * 7, bw - 92, 14, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
    });

    // Champions: ein Kultist in Elite-Farben kündigt seine Gabe an (Glyphe, Name, Leiste wie im Kampf)
    const cx = X + bw + gap, cw2 = W - bw - gap, AW = 150, aff = 'ironclad', A = AFFIXES[aff];
    ctrlCard(c, cx, by, cw2, bh);
    artWell(c, cx + 4, by + 4, AW, bh - 8);
    c.save();
    c.beginPath(); c.rect(cx + 4, by + 4, AW, bh - 8); c.clip();
    glow(c, L.affixGlow[aff], cx + 4 + AW / 2, by + bh - 50, 120, 120, 0.7 + 0.3 * Math.sin(t * 4));
    c.restore();
    const p = placeSprite(c, 'cultist', 'walk0', { flip: true, pal: 'elite' }, cx + 4, by + 4, AW, bh - 8);
    if (p) {
      drawSpriteUI(c, Sprites.get(ENEMY_TYPES.cultist.shieldSprite, 'up', { flip: true, pal: 'elite' }), p.fx, p.fy);
      const gy = snap(p.top - 28), q = (t * 0.4) % 1;
      drawSigil(c, aff, snap(p.fx - 7), gy, 3, Math.floor(t * 12) % 2 && q < 0.85 ? '#ffffff' : A.col);
      text(c, tr('affix.' + aff + '.act'), p.fx, gy - 10, { scale: 1, color: A.col, glow: INK });
      fill(c, snap(p.fx - 14), gy + 20, 28, 4, INK);
      fill(c, snap(p.fx - 13), gy + 21, snap(26 * q), 2, A.col);
    }
    const tx = cx + AW + 16;
    text(c, tr('controls.champ.title'), tx, by + 18, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    wrap(c, fillKeys(tr('controls.champ.text')), tx, by + 44, cx + cw2 - 14 - tx, 13, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
  }

  // Seite „Überleben“: je Zeile ein Bild aus dem HUD, darunter Pause & System
  function drawCtrlSurvive(c, g, t, X, Y, W, H) {
    const tips = tr('controls.survive'), RH = 60, IW = 170;
    ctrlCard(c, X, Y, W, tips.length * RH + 12);
    tips.forEach((tip, i) => {
      const y = Y + 6 + i * RH, cy = y + RH / 2, ix = X + 22;
      if (i % 2 === 1) fill(c, X + 4, y, W - 8, RH, '#221a2c');
      if (i === 0) {        // Ausdauer: vier Ladungen
        hudIcon(c, 'hudSt', ix, cy);
        slimBar(c, ix + 18, cy - 4, 120, 8, 0.75, { well: '#0c160c', rows: ['#c8f8a8', '#6ac04a', '#2a6a24'], ticks: STAMINA.max / STAMINA.cost });
      } else if (i === 1) { // Energie: voll, mit rotierender Palette
        const bx = ix + 18, ey = cy - 3, w = 120;
        hudIcon(c, 'hudEn', ix, cy);
        slimBar(c, bx, ey, w, 6, 1, { rim: HC.gold, well: '#1a1008', ticks: 4 });
        const PAL = ['#fff6c0', '#ffd34a', '#ffa830', '#ffd34a'];
        for (let k = 0, sx = bx; sx < bx + w; k++, sx += 26) fill(c, sx, ey, Math.min(26, bx + w - sx), 6, PAL[(k + Math.floor(t * 14)) % PAL.length]);
        fill(c, bx, ey, w, 2, '#fffbe8');
        for (let k = 1; k < 4; k++) fill(c, bx + snap((w * k) / 4) - 2, ey, 2, 6, INK);
      } else if (i === 2) { // Combo
        text(c, tr('hud.combo', { m: fmtDec1(4) }), ix - 8, cy, { scale: 2, align: 'left', baseline: 'middle', color: '#ff4a3a', glow: INK });
      } else if (i === 3) { // Wellenheilung: Lebensleiste mit grünem Rand
        hudIcon(c, 'hudHp', ix, cy);
        slimBar(c, ix + 18, cy - 5, 120, 10, 1, { rim: '#7ad07a', rimLo: '#2a5a24', well: '#2a0c10', rows: ['#ff8a6a', '#d83828', '#8a1418'], seg: 12 });
      } else {              // Gold und Heiltränke
        icon(c, 'coin', ix, cy, 2);
        const gw = text(c, fmtInt(250), ix + 12, cy, { scale: 2, align: 'left', baseline: 'middle', color: '#ffd34a', glow: INK });
        for (let k = 0; k < 2; k++) icon(c, 'potion', ix + 12 + gw + 22 + k * 20, cy, 2);
      }
      wrap(c, fillKeys(tip), X + IW + 16, cy - (wrapLines(c, fillKeys(tip), W - IW - 36, 1).length - 1) * 7, W - IW - 36, 14,
        { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
    });

    // Pause & System: Tastenkappen in drei Spalten (mit dem Controller nur Pause und Tastenleiste, Rest in den Optionen)
    const sy = Y + tips.length * RH + 20, sh = Y + H - sy;
    ctrlCard(c, X, sy, W, sh);
    text(c, tr('controls.system'), X + 14, sy + 18, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    const pad = Controls.padView();
    const rows = tr('controls.sys').filter(([ids]) => !pad || ids[0] === 'pause' || ids[0] === 'help');
    const colW = Math.floor((W - 28) / 3);
    rows.forEach(([ids, label], k) => {
      const x = X + 14 + (k % 3) * colW, y = sy + 50 + Math.floor(k / 3) * 32;
      let kx = x;
      for (const q of keyCaps(c, ids, true, 110)) kx += drawKey(c, q, kx, y) + 4;
      text(c, label, kx + 6, y, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
    });
    if (pad) text(c, fillKeys(tr('controls.pauseSubPad')), X + 14, sy + 82, { scale: 1, align: 'left', baseline: 'middle', color: '#a89fae' });
  }

  const CTRL_TABS = ['moves', 'foes', 'survive'];
  function drawControls(c, g, t) {
    const view = g.controlsFrom !== 'SELECT';     // nur ansehen (aus den Optionen oder der Pause)
    overlay(c, view && controlsOrigin() === 'PAUSED' ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.45)');
    const px = 16, py = 8, pw = VIEW_W - 32, ph = VIEW_H - 16;
    snesWindow(c, px, py, pw, ph);
    const X = px + 16, W = pw - 32;
    // Kopf: Titel links, rechts daneben die Reiter
    const tw = text(c, tr('controls.title'), X + 4, py + 26, { scale: 2, align: 'left', baseline: 'middle', color: LOGO, glow: '#6a0a0a' });
    const page = clamp(g.controlsPage || 0, 0, CTRL_TABS.length - 1);
    drawTabs(c, 'ctrlTab', CTRL_TABS.map((id) => tr('controls.tab.' + id)), page, X + tw + 24, py + 14, X + W - (X + tw + 24), 24);
    const Y = py + 46, H = ph - 46 - 34;
    if (page === 0) drawCtrlMoves(c, g, t, X, Y, W, H);
    else if (page === 1) drawCtrlFoes(c, g, t, X, Y, W, H);
    else drawCtrlSurvive(c, g, t, X, Y, W, H);

    // Fuß: links Blättern, Mitte Start bzw. Zurück, rechts Tastenbelegung
    const fy = py + ph - 20;
    text(c, hint('controls.pages'), X + 4, fy, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
    const binds = { id: 'binds', label: hint('controls.binds') };
    if (view) {
      drawLinks(c, 'ctrlLinks', [binds, { id: 'back', label: hint('controls.back') }], fy, { scale: 2, color: '#ffd9a0' });
      return;
    }
    drawLinks(c, 'ctrlLinks', [binds], fy, { right: X + W - 4, color: '#c8b8a0' });
    const sl = hint('controls.start'), sw = measure(c, sl, 2);
    const over = mouseIn(VIEW_W / 2 - sw / 2 - 8, fy - 14, sw + 16, 28);
    if (over || blink(t, 1.4, 0.72)) text(c, sl, VIEW_W / 2, fy, { scale: 2, baseline: 'middle', color: over ? '#fff0c0' : '#ffd9a0', glow: '#7a2a08' });
    Hits.add('ctrlLinks', 0, VIEW_W / 2 - sw / 2 - 8, fy - 14, sw + 16, 28, { id: 'start' });
  }

  // Blutsegen, Ausrüstung und Werte zeigt der Status-Bildschirm (drawStatus)
  /* Formation der Welle (FORMATIONS in js/waves.js) als kleines Symbol im HUD, 20 × 14 Pixel ab (x, y):
     Doppelportal = zwei Portale, Sturmflut = drei Keile, Flanke = Pfeil von einer Seite, Hinterhalt = rotes Auge */
  function formIcon(c, id, x, y) {
    const P = '#a860d8', D = '#3a1450';
    fill(c, x - 2, y - 2, 24, 18, 'rgba(10,4,16,0.7)');
    if (id === 'twin') {
      for (const dx of [0, 14]) { fill(c, x + dx, y, 6, 14, D); fill(c, x + dx + 2, y + 2, 2, 10, P); }
    } else if (id === 'surge') {
      for (const dx of [0, 7, 14]) for (let k = 0; k < 4; k++) { fill(c, x + dx + k, y + 2 + k * 2, 2, 2, P); fill(c, x + dx + k, y + 12 - k * 2, 2, 2, P); }
    } else if (id === 'flank') {
      fill(c, x, y + 6, 14, 2, P);
      for (let k = 0; k < 5; k++) fill(c, x + 12 + k, y + 2 + k, 2, 10 - k * 2, P);
      fill(c, x, y, 2, 14, D);
    } else if (id === 'ambush') {
      const R = '#ff6a5a';
      fill(c, x + 4, y + 2, 12, 2, R); fill(c, x + 4, y + 10, 12, 2, R);
      fill(c, x, y + 6, 4, 2, R); fill(c, x + 16, y + 6, 4, 2, R);
      fill(c, x + 2, y + 4, 2, 2, R); fill(c, x + 16, y + 4, 2, 2, R); fill(c, x + 2, y + 8, 2, 2, R); fill(c, x + 16, y + 8, 2, 2, R);
      fill(c, x + 8, y + 4, 4, 6, '#ffd34a');
    }
  }

  // Lage der Welle fürs Pausemenü: Omen, Formation, Affixe der Champions im Feld (mit Anzahl)
  function pauseInfo(c, g) {
    const rows = [];
    const add = (str, col) => { for (const l of wrapLines(c, str, 520, 1)) rows.push([l, col]); };
    // Abschnittsende: wohin die Tore führen (wie sie sich zeigen – ein Trugportal verrät sich hier nicht)
    if (g.gate && g.gate.list.length) {
      const names = g.gate.list.map((o) => tr('biome.' + o.biome));
      add(names.length > 1 ? tr('pause.portals', { a: names[0], b: names[1] }) : tr('pause.portal', { name: names[0] }), '#ffd34a');
      // Heimsuchungen der Tore (js/hauntings.js): je Tor eine Zeile
      for (const o of g.gate.list) {
        if (o.haunt && o.haunt.length) add(tr('pause.gateHaunt', { realm: tr('biome.' + o.biome), list: o.haunt.map((id) => tr('haunt.' + id + '.name')).join(' · ') }), '#ff8a70');
      }
      return rows;
    }
    if (g.stage !== 'wave' || g.boss || !(g.wave > 0)) return rows;
    for (const id of hauntIds()) add(tr('pause.haunt', { name: tr('haunt.' + id + '.name'), desc: hauntDesc(id) }), HAUNTS[id].col);
    if (g.event) add(tr('pause.event', { list: eventIds(g).map((id) => tr('event.' + id)).join(' + ') }), EVENT_COLOR);
    if (g.form && g.form.id !== 'trickle') add(tr('pause.formation', { name: tr('formation.' + g.form.id) }), '#c8a0e8');
    const n = {};
    for (const e of g.enemies) if (!e.dead && e.affixes) for (const id of e.affixes) n[id] = (n[id] || 0) + 1;
    const ids = AFFIX_IDS.filter((id) => n[id]);
    if (ids.length) add(tr('pause.champions', { list: ids.map((id) => (n[id] > 1 ? tr('pause.count', { name: tr('affix.' + id), n: fmtInt(n[id]) }) : tr('affix.' + id))).join(' · ') }), '#ffd34a');
    return rows;
  }

  function drawPause(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const items = MENUS.pause(), rowH = 34;
    const info = pauseInfo(c, g), ih = info.length ? info.length * 15 + 12 : 0;
    const h = snap(114 + ih + items.length * rowH + 44), y = snap((VIEW_H - h) / 2), bottom = y + h;
    snesWindow(c, VIEW_W / 2 - 290, y, 580, h);
    text(c, tr('pause.title'), VIEW_W / 2, y + 62, { scale: 4, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, y + 78, 140);
    info.forEach(([l, col], i) => text(c, l, VIEW_W / 2, y + 100 + i * 15, { scale: 1, color: col }));
    drawMenu(c, g, t, 'pause', items, VIEW_W / 2, y + 114 + ih, { rowH, minW: 340 });
    text(c, hint('pause.hint'), VIEW_W / 2, bottom - (Updater.latest ? 30 : 22), { scale: 1, color: '#8a7f90' });
    // unten links die Schwierigkeitsstufe, rechts die Version (und eine neuere, falls online eine liegt)
    text(c, tr('pause.diff', { diff: tierName() }), VIEW_W / 2 - 274, bottom - 12, { scale: 1, align: 'left', color: g.ng > 0 || isEndless() ? '#c88aff' : '#6a6070' });
    const ver = Updater.latest ? tr('update.pause', { v: GAME_VERSION, to: Updater.latest }) : tr('title.version', { v: GAME_VERSION });
    text(c, ver, VIEW_W / 2 + 274, bottom - 12, { scale: 1, align: 'right', color: Updater.latest ? '#d8a850' : '#6a6070' });
    if (g.confirm) drawConfirm(c, g, t);
  }

  // Rückfrage über der Pause („Lauf aufgeben?“, „Speichern & Beenden?“) bzw. dem Zurücksetzen („… löschen?“)
  const CONFIRM_RED = ['#ffb0a0', '#ff6a50', '#e8402e', '#d0302a', '#b02020'];
  const CONFIRM_KEY = {
    giveUp: 'pause.confirm', saveQuit: 'pause.saveQuit',
    resetStats: 'reset.confirm.stats', resetScores: 'reset.confirm.scores', resetMastery: 'reset.confirm.mastery', resetDeeds: 'reset.confirm.deeds', resetAll: 'reset.confirm.all',
  };
  function drawConfirm(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.5)');
    const key = CONFIRM_KEY[g.confirm] || 'pause.confirm';
    const col = g.confirm === 'saveQuit' ? ['#f0e0ff', '#d0b0ff', '#b088f0', '#9068d0', '#7048b0'] : CONFIRM_RED;
    // Fensterhöhe folgt dem umbrochenen Untertext (ab drei Zeilen wächst es)
    const w = 500, sub = tr(key + 'Sub' + (g.confirm === 'saveQuit' && isEndless() ? 'Endless' : '')), lines = wrapLines(c, sub, w - 80, 1).length;
    const extra = Math.max(0, lines - 2) * 15, h = 236 + extra, x = (VIEW_W - w) / 2, y = snap((VIEW_H - h) / 2);
    snesWindow(c, x, y, w, h);
    text(c, tr(key), VIEW_W / 2, y + 52, { scale: 3, color: col, glow: '#2a0204' });
    wrap(c, sub, VIEW_W / 2, y + 82, w - 80, 15, { scale: 1, color: '#c8b8a0' });
    drawMenu(c, g, t, 'confirm', MENUS.confirm(), VIEW_W / 2, y + 132 + extra, { rowH: 34, minW: 240 });
  }

  /* ---------------- Status-Bildschirm (js/status.js) ---------------- */
  // links der Barbar mit Leben, Gold, Welle und Vorräten; rechts Reiter: Werte, Ausrüstung, Blutsegen, Vorräte
  const STATUS_UP = '#ffd34a', STATUS_DOWN = '#ff6a4a';   // gestärkt / geschwächt gegenüber dem Grundwert
  function drawStatus(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const p = g.player, hk = 'hero.' + heroId(p.hero);
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('status.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    // Porträt mit Bodenschatten
    const cx = px + 150, SC = 3, fy = py + 220;
    fill(c, snap(cx - 52), fy - 2, 104, 4, '#120c18');
    const s = Sprites.get(p.def.sprite, Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0', { pal: Mastery.spritePal(p.hero, false) });
    if (s) {
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(s.cv, snap(cx - 6 - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
      c.restore();
    }
    text(c, tr(hk + '.name'), cx, fy + 28, { scale: 3, color: '#ffd9a0', glow: '#6a2a08' });
    text(c, tr(hk + '.epithet'), cx, fy + 48, { scale: 1, color: '#c8a070' });
    fill(c, cx - 104, fy + 58, 208, 2, '#4a3a50');

    // Kennzahlen: Bezeichnung links, Wert rechts
    const kv = (key, val, y, col) => {
      text(c, tr(key), cx - 104, y, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
      text(c, val, cx + 104, y, { scale: 1, align: 'right', baseline: 'middle', color: col || '#f4e4c4' });
    };
    let ky = fy + 76;
    kv('status.life', fmtInt(Math.max(0, Math.ceil(p.hp))) + ' / ' + fmtInt(p.maxHp), ky); ky += 17;
    kv('status.gold', fmtInt(g.gold), ky, '#ffd34a'); ky += 17;
    kv('status.wave', g.wave > 0 ? fmtInt(absWave()) : tr('status.none'), ky); ky += 17;
    kv('status.kills', fmtInt(g.kills), ky); ky += 17;
    kv('status.diff', tierName(), ky, g.ng > 0 || isEndless() ? '#c88aff' : null); ky += 26;

    // Vorräte: Tränke, Phönixfedern, Würfel; darunter die Abschnitts-Vorräte (wie im Laden)
    const pm = potionMax(p);
    let ix = cx - (pm * 20 + 10 + 44 + 44) / 2 + 10;
    for (let i = 0; i < pm; i++) icon(c, i < p.potions ? 'potion' : 'potionEmpty', ix + i * 20, ky, 2);
    ix += pm * 20 + 10;
    icon(c, 'phoenix', ix, ky, 2);
    text(c, '×' + fmtInt(p.phoenix), ix + 12, ky, { scale: 1, align: 'left', baseline: 'middle', color: p.phoenix ? '#ffd9a0' : '#6a6070' });
    ix += 44;
    icon(c, 'dice', ix, ky, 2);
    text(c, '×' + fmtInt(p.dice), ix + 12, ky, { scale: 1, align: 'left', baseline: 'middle', color: p.dice ? '#e8e0c8' : '#6a6070' });
    const buffs = Object.keys(p.buffs);
    buffs.forEach((id, i) => icon(c, id, cx + (i - (buffs.length - 1) / 2) * 26, ky + 26, 2));

    // Reiter
    const lx = px + 300, lw = pw - 300 - 30, ty = py + 76, th = 24;
    const tabSel = clamp(g.statusTab, 0, STATUS_TABS.length - 1);
    drawTabs(c, 'statusTab', STATUS_TABS.map((tb) => tr('status.tab.' + tb.id)), tabSel, lx, ty, lw, th);
    const tab = STATUS_TABS[tabSel];
    if (tab.list) drawStatusList(c, g, t, tab.id, lx, ty + th + 26, lw);
    else drawStatusStats(c, g, lx, ty + th + 18, lw);

    text(c, hint('status.hint'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'statusLinks', [{ id: 'back', label: hint('status.back') }], py + ph - 19);
  }

  // Reiterleiste (Status-Bildschirm, Statistik): gewählter Reiter in Bronze, Zeiger hebt an; kind = Hits-Art
  function drawTabs(c, kind, labels, sel, lx, ty, lw, th) {
    const n = labels.length, tw = Math.floor(lw / n);
    labels.forEach((label, i) => {
      const x0 = lx + i * tw, w0 = i === n - 1 ? lw - i * tw : tw - 4, on = i === sel;
      const over = !on && mouseIn(x0, ty, w0, th);
      fill(c, x0, ty, w0, th, on ? '#3e2014' : over ? '#261a30' : '#1a1222');
      fill(c, x0, ty, w0, 2, on ? '#b07a3a' : '#2e2438');
      if (on) fill(c, x0, ty + th - 2, w0, 2, '#b07a3a');
      text(c, label, x0 + w0 / 2, ty + th / 2 + 1, { scale: 1, baseline: 'middle', color: on ? '#ffd9a0' : over ? '#d8c8b0' : '#8a7f90' });
      Hits.add(kind, i, x0, ty, w0, th);
    });
  }

  // Werte in zwei Spalten, gruppiert; veränderte Werte golden (gestärkt) bzw. rot (geschwächt)
  function drawStatusStats(c, g, lx, y0, lw) {
    const gap = 28, cw = Math.floor((lw - gap) / 2), RH = 14;
    const ys = [y0, y0];
    let end = y0;
    for (const grp of statusStats(g.player, runTier())) {
      const x = lx + grp.col * (cw + gap);
      let y = ys[grp.col];
      text(c, tr('status.group.' + grp.group), x, y, { scale: 1, align: 'left', baseline: 'middle', color: '#ffb35a' });
      fill(c, x, y + 8, cw, 2, '#4a3a50');
      y += 21;
      grp.rows.forEach((r, i) => {
        if (i % 2 === 0) fill(c, x, y - 7, cw, 14, '#1e1628');
        text(c, tr('status.stat.' + r.id, r.lp || undefined), x + 6, y, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
        const col = r.d > 0 ? STATUS_UP : r.d < 0 ? STATUS_DOWN : r.zero ? '#6a6070' : '#f4e4c4';
        text(c, r.text, x + cw - 6, y, { scale: 1, align: 'right', baseline: 'middle', color: col });
        y += RH;
      });
      end = Math.max(end, y);
      ys[grp.col] = y + 14;
    }
    // Legende: Farbfelder vor den Texten
    const up = tr('status.legendUp'), down = tr('status.legendDown'), sep = '     ';
    const wU = measure(c, up, 1), wD = measure(c, down, 1), wS = measure(c, sep, 1);
    let x = snap(lx + lw / 2 - (wU + wD + wS + 28) / 2);
    const ly = end + 12;
    fill(c, x, ly - 4, 8, 8, STATUS_UP);
    text(c, up, x + 14, ly, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
    x += 14 + wU + wS;
    fill(c, x, ly - 4, 8, 8, STATUS_DOWN);
    text(c, down, x + 14, ly, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
  }

  // kleine Raute als Zeichen eines Blutsegens (Segen haben kein eigenes Symbol)
  function boonGem(c, x, y, col) {
    fill(c, x - 6, y - 4, 12, 8, INK); fill(c, x - 4, y - 6, 8, 12, INK);
    fill(c, x - 4, y - 2, 8, 4, col); fill(c, x - 2, y - 4, 4, 8, col);
    fill(c, x - 2, y - 2, 2, 2, '#fff0c0');
  }

  // Ausrüstung, Blutsegen, Vorräte: Liste wie im Laden, darunter die Beschreibung der Auswahl
  function drawStatusList(c, g, t, tabId, lx, y0, lw) {
    const p = g.player, list = statusList(tabId, p), rowH = 30, ROWS = STATUS_ROWS;
    if (!list.length) {
      wrap(c, tr('status.empty.' + tabId), lx + lw / 2, y0 + 70, lw - 80, 16, { scale: 1, color: '#9a8fa0' });
      return;
    }
    const sel = clamp(g.statusSel, 0, list.length - 1);
    const top = clamp(g.statusTop, 0, Math.max(0, list.length - ROWS));
    list.slice(top, top + ROWS).forEach((e, i) => {
      const y = y0 + i * rowH, on = top + i === sel;
      const hell = e.kind === 'gear' && !!SHOP_ITEMS[e.id].ng;
      if (on) fill(c, lx, y - 13, lw, 26, hell ? '#32143e' : '#3e2014');
      else if ((top + i) % 2 === 0) fill(c, lx, y - 13, lw, 26, '#1e1628');
      if (on) { const ec = hell ? '#a06ad0' : e.rare ? '#d0a040' : '#b07a3a'; fill(c, lx, y - 13, lw, 2, ec); fill(c, lx, y + 11, lw, 2, ec); }
      Hits.add('status', i, lx, y - rowH / 2, lw, rowH);

      if (e.kind === 'mx') { drawStatusMxRow(c, p, e, on, lx, y, lw); return; }
      if (e.kind === 'boon') boonGem(c, lx + 22, y, e.rare ? '#ffd34a' : '#e04a32');
      else if (e.kind === 'curse') boonGem(c, lx + 22, y, '#a05ae0');
      else if (e.kind === 'haunt') hauntSigil(c, e.id, lx + 17, y - 5, 2);
      else icon(c, SHOP_ITEMS[e.id].icon, lx + 22, y, 2);
      const name = tr((e.kind === 'boon' ? 'boon.' : e.kind === 'curse' ? 'curse.' : e.kind === 'haunt' ? 'haunt.' : 'shop.') + e.id + '.name');
      text(c, name, lx + 44, y, { scale: 2, align: 'left', baseline: 'middle', color: on ? '#ffd9a0' : e.rare ? '#ffd34a' : e.kind === 'curse' ? '#c88aff' : e.kind === 'haunt' ? HAUNTS[e.id].col : '#f4e4c4' });

      const rx = lx + lw - 14;
      // Blutsegen: Gesamtwirkung zwischen Namen und Stufen bzw. „SELTEN“ – nur, wenn sie dazwischen passt
      const sumAt = (right) => {
        const sum = e.kind === 'boon' ? Boons.sumText(e.id, e.n) : null;
        if (sum && lx + 44 + measure(c, name, 2) + 16 + measure(c, sum, 1) <= right) {
          text(c, sum, right, y, { scale: 1, align: 'right', baseline: 'middle', color: on ? '#ffd34a' : '#c8a070' });
        }
      };
      if (e.kind === 'curse') text(c, tr(e.n > 1 ? 'status.curseWorse' : 'status.curse'), rx, y, { scale: 1, align: 'right', baseline: 'middle', color: '#c88aff' });
      else if (e.kind === 'haunt') drawSkulls(c, HAUNTS[e.id].danger, rx - skullsW(HAUNTS[e.id].danger), y - 5);
      else if (e.kind === 'buff') text(c, tr('shop.active'), rx, y, { scale: 1, align: 'right', baseline: 'middle', color: '#ffb35a' });
      else if (e.kind === 'supply') text(c, fmtInt(e.n) + ' / ' + fmtInt(e.max), rx, y, { scale: 2, align: 'right', baseline: 'middle', color: '#e8e0c8' });
      else if (e.rare && !BOONS[e.id].abyss) {
        text(c, tr('boon.rare'), rx, y, { scale: 1, align: 'right', baseline: 'middle', color: '#ffd34a' });
        sumAt(rx - measure(c, tr('boon.rare'), 1) - 14);
      } else if (!Number.isFinite(e.max) || e.max > STACK_BOXES) {
        // Abgrundsegen (ohne Obergrenze) und tiefe Kreise: Stufe als Zahl statt Kästchen
        const lvTxt = Number.isFinite(e.max) ? fmtInt(e.n) + ' / ' + fmtInt(e.max) : '×' + fmtInt(e.n);
        text(c, lvTxt, rx, y, { scale: 2, align: 'right', baseline: 'middle', color: e.rare ? '#ffd34a' : '#e8e0c8' });
        if (e.kind === 'boon') sumAt(rx - measure(c, lvTxt, 2) - 14);
      } else {
        // Stufen: rechtsbündig, bei vielen Stufen enger
        const pitch = e.max > 5 ? 12 : 16, pw0 = pitch - 4;
        if (e.kind === 'boon') sumAt(rx - e.max * pitch - 10);
        for (let k = 0; k < e.max; k++) {
          const bx = rx - (e.max - k) * pitch + 4;
          fill(c, bx, y - 4, pw0, 8, INK);
          fill(c, bx + 2, y - 2, pw0 - 4, 4, k < e.n ? (hell ? '#c88aff' : '#e04a32') : '#2a2030');
        }
      }
    });

    // Bildlaufleiste, wenn die Liste länger ist als das Fenster
    if (list.length > ROWS) {
      const sx0 = lx + lw + 6, trackY = y0 - 13, trackH = ROWS * rowH - 4;
      fill(c, sx0, trackY, 6, trackH, '#1a1222');
      const thH = Math.max(16, Math.round(trackH * ROWS / list.length));
      const thY = trackY + Math.round((trackH - thH) * top / (list.length - ROWS));
      fill(c, sx0, thY, 6, thH, '#b07a3a');
      if (top > 0) text(c, '▲', sx0 + 3, trackY - 7, { scale: 1, baseline: 'middle', color: '#ffb35a' });
      if (top + ROWS < list.length) text(c, '▼', sx0 + 3, trackY + trackH + 7, { scale: 1, baseline: 'middle', color: '#ffb35a' });
    }

    // Beschreibung der Auswahl
    const e = list[sel], dyy = y0 + ROWS * rowH - 11;
    fill(c, lx, dyy, lw, 2, '#4a3a50');
    if (e.kind === 'boon') { drawStatusBoon(c, p, e, lx, dyy, lw); return; }
    if (e.kind === 'mx') { drawStatusMx(c, p, e, lx, dyy, lw); return; }
    const desc = e.kind === 'curse' ? tr('curse.' + e.id + '.desc', CURSES[e.id].desc(e.n))
      : e.kind === 'haunt' ? hauntDesc(e.id)
      : Shop.desc(p, e.id, true);
    const ty2 = wrap(c, desc, lx + lw / 2, dyy + 22, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    const info = e.kind === 'curse' ? (isEndless() ? tr('status.curseInfoEndless', { n: fmtInt(Math.round(ENDLESS.cursePts * 100)) }) : tr('status.curseInfo'))
      : e.kind === 'haunt' ? tr('status.hauntInfo', { n: fmtInt(Math.round(HAUNT.pay[HAUNTS[e.id].danger] * 100)) })
      : e.kind === 'buff' ? tr('shop.untilNext')
      : e.kind === 'supply' ? tr('shop.have', { n: fmtInt(e.n) + ' / ' + fmtInt(e.max) })
      : tr('shop.tier', { n: fmtInt(e.n), max: fmtInt(e.max) });
    text(c, info, lx + lw / 2, ty2 + 6, { scale: 1, color: '#9a8fa0' });
  }

  /* Reiter Meisterschaft: eine Zeile je Eintrag (statusList in js/status.js) – Grad mit EP, Grundnarben mit Zähler und
     Gesamtwirkung, Barbaren-Narben und Startvorteile mit ihrem Grad */
  const mxUnlock = (e) => ({ ...e, kind: e.sub });   // Listeneintrag → Narbe für scarName / scarDesc
  function drawStatusMxRow(c, p, e, on, lx, y, lw) {
    const rx = lx + lw - 14, h = p.hero, u = mxUnlock(e);
    let name, right, col = on ? '#ffd9a0' : '#f4e4c4', rcol = on ? '#ffd34a' : '#c8a070';
    if (e.sub === 'rank') {
      const pr = Mastery.progress(h), mt = mxTier(e.rank);
      boonGem(c, lx + 22, y, mt.rim);
      name = e.rank >= MASTERY.maxRank ? tr('mastery.marked') : tr('mastery.rankShort', { n: fmtInt(e.rank) });
      col = mt.rim;
      right = pr.star ? tr('mastery.starsXp', { stars: fmtInt(pr.stars), have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) })
        : tr('mastery.xpOf', { have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) });
    } else if (e.sub === 'base') {
      boonGem(c, lx + 22, y, '#e04a32');
      name = scarName(h, u);
      right = scarSum(h, e.id, e.n);
    } else {
      boonGem(c, lx + 22, y, e.sub === 'perk' ? '#ffd9a0' : '#ffd34a');
      name = scarName(h, u);
      right = tr('mastery.rankShort', { n: fmtInt(e.rank) });
      if (!on) col = e.sub === 'perk' ? '#ffd9a0' : '#ffd34a';
    }
    text(c, name, lx + 44, y, { scale: 2, align: 'left', baseline: 'middle', color: col });
    // Grad-Zeile: dahinter das Siegesmal des Barbaren
    const sw = e.sub === 'rank' ? drawHeroSeals(c, h, lx + 44 + measure(c, name, 2) + 12, y - SEAL / 2) + 12 : 0;
    if (lx + 44 + measure(c, name, 2) + sw + 16 + measure(c, right, 1) <= rx) text(c, right, rx, y, { scale: 1, align: 'right', baseline: 'middle', color: rcol });
  }
  // Beschreibung der Auswahl im Reiter Meisterschaft (wie drawStatusBoon)
  function drawStatusMx(c, p, e, lx, dyy, lw) {
    const h = p.hero, cx = lx + lw / 2, r = g.mxLv, u = mxUnlock(e);
    let y = dyy + 22;
    if (e.sub === 'rank') {
      const nx = Mastery.next(h, r, 2);
      text(c, tr('mastery.statusRank', { n: fmtInt(r) }), cx, y, { scale: 1, color: '#ffd34a' }); y += 20;
      y = wrap(c, nx.length ? tr('mastery.nextList', { list: nx.map((u) => tr('mastery.nextItem', { r: fmtInt(u.rank), scar: scarName(h, u) })).join('  ·  ') }) : tr('mastery.allScars'), cx, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
      text(c, tr('mastery.frozen'), cx, y + 6, { scale: 1, color: '#9a8fa0' });
      return;
    }
    if (e.sub === 'base') {
      text(c, tr('status.boonNow', { sum: scarSum(h, e.id, e.n) }), cx, y, { scale: 1, color: '#ffd34a' }); y += 20;
      y = wrap(c, tr('mastery.perScar', { desc: scarDesc(h, u) }), cx, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
      const nx = Mastery.next(h, r, 40).find((u) => u.kind === 'base' && u.id === e.id);
      const info = nx ? tr('mastery.baseNext', { n: fmtInt(e.n), max: fmtInt(e.max), r: fmtInt(nx.rank), sum: scarSum(h, e.id, e.n + 1) }) : tr('status.boonMaxed', { n: fmtInt(e.n), max: fmtInt(e.max) });
      text(c, info, cx, y + 6, { scale: 1, color: '#9a8fa0' });
      return;
    }
    y = wrap(c, scarDesc(h, u), cx, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    text(c, tr(e.sub === 'perk' ? 'mastery.perkInfo' : 'mastery.scarInfo', { n: fmtInt(e.rank) }), cx, y + 6, { scale: 1, color: '#d0a040' });
  }

  // Beschreibung eines Blutsegens im Status: Gesamtwirkung jetzt, Wirkung je Stufe, Stufe und was die nächste bringt
  function drawStatusBoon(c, p, e, lx, dyy, lw) {
    const B = BOONS[e.id], cx = lx + lw / 2, sum = Boons.sumText(e.id, e.n);
    let y = dyy + 22;
    if (sum) { text(c, tr('status.boonNow', { sum }), cx, y, { scale: 1, color: '#ffd34a' }); y += 20; }
    const desc = Boons.desc(p, e.id);
    y = wrap(c, e.rare ? desc : tr('status.boonPerRank', { desc }), cx, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    let info;
    if (B.abyss) info = tr('status.abyssBoon', { n: fmtInt(e.n) });
    else if (e.rare) info = B.needs ? tr('boon.bondOf', { a: tr('boon.' + B.needs[0] + '.name'), b: tr('boon.' + B.needs[1] + '.name') }) : tr('status.rareBoon');
    else if (e.n >= e.max) info = tr('status.boonMaxed', { n: fmtInt(e.n), max: fmtInt(e.max) });
    else {
      const next = Boons.sumText(e.id, e.n + 1);
      info = next ? tr('status.boonNext', { n: fmtInt(e.n), max: fmtInt(e.max), sum: next }) : tr('boon.stack', { n: fmtInt(e.n), max: fmtInt(e.max) });
    }
    text(c, info, cx, y + 6, { scale: 1, color: e.rare ? '#d0a040' : '#9a8fa0' });
  }

  // Optionen: Lautstärke, Ton, Sprache, Röhrenbild, Vollbild, Steuerungsmodus, Steuerung, Tastenbelegung
  function drawOptions(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const items = MENUS.options(), rowH = items.length > 12 ? 28 : items.length > 11 ? 30 : 33;
    // aus dem Titel kommt „Fortschritt zurücksetzen …“ hinzu: das Fenster wächst mit, ab 12 und 13 Punkten enger gesetzt
    const pw = 640, ph = 140 + items.length * rowH, px = (VIEW_W - pw) / 2, py = snap((VIEW_H - ph) / 2);
    snesWindow(c, px, py, pw, ph);
    text(c, tr('opt.title'), VIEW_W / 2, py + 50, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 64, 140);
    drawMenu(c, g, t, 'options', items, VIEW_W / 2, py + 104, { rowH, minW: pw - 72 });
    text(c, hint('opt.hint'), VIEW_W / 2, py + ph - 26, { scale: 1, color: '#8a7f90' });
  }

  // Fortschritt zurücksetzen (js/menu.js): Warnung, Sicherung, drei Löschstufen; Rückfrage darüber
  function drawReset(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const items = MENUS.reset(), rowH = 32;            // sieben Einträge (seit den Ruhmestaten)
    const pw = 600, ph = 430, px = (VIEW_W - pw) / 2, py = snap((VIEW_H - ph) / 2);
    snesWindow(c, px, py, pw, ph);
    text(c, tr('reset.title'), VIEW_W / 2, py + 50, { scale: 3, color: CONFIRM_RED, glow: '#2a0204' });
    divider(c, VIEW_W / 2, py + 64, 140);
    wrap(c, tr('reset.warn'), VIEW_W / 2, py + 90, pw - 90, 15, { scale: 1, color: '#e0a090' });
    drawMenu(c, g, t, 'reset', items, VIEW_W / 2, py + 150, { rowH, minW: pw - 120 });
    text(c, hint('reset.hint'), VIEW_W / 2, py + ph - 26, { scale: 1, color: '#8a7f90' });
    if (g.confirm) drawConfirm(c, g, t);
  }

  /* ---------------- Dev-Menü (js/dev.js, nur mit ?dev=1) ---------------- */
  function drawDev(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const items = MENUS.dev(), rowH = 31;
    const pw = 760, ph = 470, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;   // breit genug für „… (F7)“ samt Wertespalte
    snesWindow(c, px, py, pw, ph);
    text(c, tr('dev.title'), VIEW_W / 2, py + 46, { scale: 3, color: ['#e0fff8', '#a8f0e0', '#7ad0c8', '#4a9a98'], glow: '#0a2a2a' });
    const lx = px + 36, lw = pw - 72, ty = py + 66, th = 24;
    drawTabs(c, 'devTab', DEV_TABS.map((id) => tr('dev.tab.' + id)), clamp(Dev.tab, 0, DEV_TABS.length - 1), lx, ty, lw, th);
    drawMenu(c, g, t, 'dev', items, VIEW_W / 2, ty + th + 30, { rowH, minW: lw });
    text(c, hint('dev.hint'), VIEW_W / 2, py + ph - 44, { scale: 1, color: '#c8b8a0' });
    text(c, tr('dev.keys', { menu: Controls.label(DEV_KEYS.menu[0]) }), VIEW_W / 2, py + ph - 24, { scale: 1, color: '#7ad0c8' });
  }

  // Developer-Modus: Trefferflächen (Weltkoordinaten, im Kamera-Block von draw)
  // grün = Barbar, gelb = sein Angriff, rot = Gegner und Boss, orange = Geschosse
  function drawHitboxes(c, g) {
    const box = (b, col) => outline(c, Math.round(b.x), Math.round(b.y), Math.max(2, Math.round(b.w)), Math.max(2, Math.round(b.h)), col);
    const p = g.player;
    if (!p.dead) box(p.hurtbox(), '#5aff7a');
    if (p.attack && p.attack.cfg) box(playerAttackBox(p, p.attack), '#ffe04a');
    for (const e of g.enemies) {
      if (e.dead) continue;
      box(e.hurtbox(), e.ghost ? '#8a6a9a' : '#ff4a4a');
      // gewöhnlicher Hieb: beim Ausholen gestrichelt angedeutet (blass), im Schlag voll (Nahkämpfer, §0 Hitboxen)
      if (!e.T.ranged && !e.duelist && (e.state === 'windup' || e.state === 'attack')) box(e.attackBox(), e.state === 'attack' ? '#ffa0ff' : '#7a4a7a');
      // Schattenbarbar: Hieb und Tritt wie beim Barbaren (playerAttackBox), im Wirbel sein Trefferbereich
      if (e.duelist && e.attack && e.attack.type !== 'whirl' && (e.state === 'windup' || e.state === 'attack')) box(playerAttackBox(e, e.attack), e.state === 'attack' ? '#ffa0ff' : '#7a4a7a');
      if (e.duelist && e.whirl) {
        const W = e.whirl.cfg, r = W.radius + p.w / 2;
        box({ x: e.x - r, y: W.drill ? e.y - 70 : e.y - 40 - W.radius, w: 2 * r, h: W.drill ? 70 : 2 * W.radius }, '#ffa0ff');
      }
    }
    const b = g.boss;
    if (b && !b.dead) {
      // Trefferzonen; ohne Zonen (Intro, Phasenwechsel) der Umriss des Bosses
      const parts = b.parts();
      if (parts.length) for (const part of parts) box(part, part.clang ? '#9fb4d8' : '#ff4a4a');
      else box(b.D.bbox(b), '#ff7a9a');
    }
    for (const a of g.arrows) {
      if (a.dead) continue;
      if (a.r) box({ x: a.x - a.r, y: a.y - a.r, w: a.r * 2, h: a.r * 2 }, '#ffa040');
      else box({ x: a.x - 12, y: a.y - 2, w: 24, h: 4 }, '#ffa040');
    }
  }

  // dünner Rahmen in einer Farbe (Auswahl, seltene Segen)
  function outline(c, x, y, w, h, col, th = 2) {
    fill(c, x, y, w, th, col); fill(c, x, y + h - th, w, th, col);
    fill(c, x, y, th, h, col); fill(c, x + w - th, y, th, h, col);
  }

  /* Wertvorschau (previewStats, js/status.js): „Leben 100 → 120  ·  …“ mittig um cx, umbrochen nur zwischen den Werten;
     besser golden, schlechter rot. Liefert die Grundlinie nach der letzten Zeile (ohne Werte: y unverändert) */
  function drawPreview(c, rows, cx, y, maxW, lh = 16) {
    const SEP = '  ·  ', sw = measure(c, SEP, 1), lines = [];
    for (const r of rows) {
      const s = previewLabel(r), w = measure(c, s, 1), last = lines[lines.length - 1];
      if (last && last.w + sw + w <= maxW) { last.w += sw + w; last.seg.push([s, w, r.d]); }
      else lines.push({ w, seg: [[s, w, r.d]] });
    }
    for (const l of lines) {
      let x = cx - l.w / 2;
      l.seg.forEach(([s, w, d], i) => {
        if (i) { text(c, SEP, x, y, { scale: 1, align: 'left', color: '#8a7f90' }); x += sw; }
        text(c, s, x, y, { scale: 1, align: 'left', color: d < 0 ? '#ff7a5a' : '#ffd34a' });
        x += w;
      });
      y += lh;
    }
    return y;
  }

  // Blutsegen: bis zu drei Karten nebeneinander, Auswahl angehoben
  /* Fluchwahl am Kreistor (Endloser Abstieg): drei Flüche im Kartenbild der verdorbenen Segen, rechts schmaler
     Baals Zehnt (Lebensmaximum −15 %, versiegelt an der Untergrenze); Knochenwürfel ziehen neu */
  function drawCursePick(c, g, t) {
    overlay(c, 'rgba(6,0,10,0.66)');
    const p = g.player, choices = g.boonChoices, n = choices.length;
    text(c, tr('cursePick.title'), VIEW_W / 2, 140, { scale: 4, color: '#e8c8ff', glow: '#3a0a5a' });
    divider(c, VIEW_W / 2, 154, 180);
    text(c, tr('cursePick.sub', { n: roman(g.circle + 1), pts: fmtInt(Math.round(ENDLESS.cursePts * 100)) }), VIEW_W / 2, 180, { scale: 1, color: '#c8a0e0' });
    const cw = 206, tw = 176, ch = 236, gap = 16;
    const widths = choices.map((id, i) => (i === choices.tithe ? tw : cw));
    const total = widths.reduce((a, b) => a + b, 0) + gap * (n - 1);
    let x = (VIEW_W - total) / 2;
    const y0 = 206;
    choices.forEach((id, i) => {
      const w = widths[i], sel = i === g.boonSel, y = y0 - (sel ? 8 : 0), tithe = i === choices.tithe;
      const dim = tithe && choices.sealed;
      if (sel) outline(c, x - 6, y - 6, w + 12, ch + 12, dim ? '#5a4a60' : Math.floor(t * 4) % 2 ? (tithe ? '#ff8a6a' : '#c88aff') : (tithe ? '#b03a2a' : '#8a4ac8'), 4);
      snesWindow(c, x, y, w, ch);
      c.save(); c.globalAlpha = stepA(0.6); fill(c, x + 4, y + 4, w - 8, ch - 8, tithe ? '#24060a' : '#1a0624'); c.restore();
      outline(c, x + 10, y + 10, w - 20, ch - 20, tithe ? '#7a1a20' : Math.floor(t * 3) % 2 ? '#7a3ab0' : '#5a2088', 2);
      Hits.add('boon', i, x, y0 - 8, w, ch + 8);
      drawKey(c, String(i + 1), x + 18, y + 30);
      if (tithe) {
        text(c, tr('tithe.tag'), x + w - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#ff8a6a' });
        const name = tr('tithe.name');
        text(c, name, x + w / 2, y + 70, { scale: measure(c, name, 2) <= w - 30 ? 2 : 1, color: dim ? '#8a7f90' : '#ffc0a8', glow: '#3a0a0a' });
        fill(c, x + w / 2 - 50, y + 82, 100, 2, '#7a1a20');
        const loss = Boons.titheLoss(p);
        wrap(c, tr('tithe.desc', { n: fmtInt(Math.round((1 - ENDLESS.tithe) * 100)), hp: fmtInt(loss) }), x + w / 2, y + 104, w - 36, 14, { scale: 1, color: dim ? '#7a7080' : '#d8b8b0' });
        // versiegelt: zweizeilig, damit der Satz in der schmalen Karte bleibt
        if (dim) wrap(c, tr('tithe.sealed'), x + w / 2, y + ch - 37, w - 36, 14, { scale: 1, color: '#a05a5a' });
        else text(c, tr('tithe.count', { n: fmtInt((p.mods.tithes | 0)) }), x + w / 2, y + ch - 30, { scale: 1, color: '#9a8fa0' });
        if (dim) icon(c, 'lock', x + w / 2, y + ch - 56, 2);
      } else {
        const lv = Boons.curseLvOf(p, id) + 1;
        text(c, tr(lv > 1 ? 'cursePick.worse' : 'status.curse'), x + w - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#c88aff' });
        const name = tr('curse.' + id + '.name');
        text(c, name, x + w / 2, y + 70, { scale: measure(c, name, 2) <= w - 30 ? 2 : 1, color: '#e8c8ff', glow: '#3a0a5a' });
        fill(c, x + w / 2 - 50, y + 82, 100, 2, '#7a3ab0');
        wrap(c, tr('curse.' + id + '.desc', CURSES[id].desc(lv)), x + w / 2, y + 104, w - 36, 14, { scale: 1, color: '#b8a0d0' });
        text(c, tr('cursePick.pts', { n: fmtInt(Math.round(ENDLESS.cursePts * 100)) }), x + w / 2, y + ch - 30, { scale: 1, color: '#ffd34a' });
      }
      x += w + gap;
    });
    if (g.boonRollT > 0 && Math.floor(t * 20) % 2 === 0) {
      c.save(); c.globalAlpha = stepA(g.boonRollT / 0.35 * 0.5);
      fill(c, (VIEW_W - total) / 2 - 8, y0 - 16, total + 16, ch + 24, '#f0dcff');
      c.restore();
    }
    text(c, hint('cursePick.help'), VIEW_W / 2, y0 + ch + 36, { scale: 1, color: '#c8b8a0' });
    const free = ancestorFree();
    if (free || p.dice > 0) {
      const rl = free ? tr('boon.rerollFree') : tr('boon.reroll', { n: fmtInt(p.dice) });
      const lw = measure(c, rl, 1);
      icon(c, free ? 'ancestor' : 'dice', VIEW_W / 2 - lw / 2 - 14, y0 + ch + 57, 2);
      text(c, rl, VIEW_W / 2 + 4, y0 + ch + 58, { scale: 1, color: free ? '#ffd9a0' : '#e8e0c8', baseline: 'middle' });
    }
  }

  function drawBoon(c, g, t) {
    if (g.boonChoices && g.boonChoices.curse) { drawCursePick(c, g, t); return; }
    overlay(c, 'rgba(0,0,0,0.6)');
    const p = g.player, choices = g.boonChoices || [], rare = g.boonRare;
    text(c, tr('boon.title'), VIEW_W / 2, 148, { scale: 4, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, 162, 180);
    const sub = g.boonFrom === 'RITE' ? (rare ? 'mastery.riteRare' : 'mastery.rite') : g.boonExtra === 'shadow' ? 'boon.subShadow' : g.boonExtra === 'tribunal' ? 'boon.subTribunal' : rare ? 'boon.subRare' : 'boon.sub';
    text(c, tr(sub), VIEW_W / 2, 190, { scale: 2, color: g.boonExtra ? '#ffd34a' : rare ? '#ffd34a' : '#d0c0a8' });

    const GOLD = ['#fff0c0', '#ffd890', '#ffc070', '#ffb35a', '#f09a40'];
    const cw = 270, ch = 248, gap = 24, n = choices.length;
    const x0 = (VIEW_W - (n * cw + (n - 1) * gap)) / 2, y0 = 212;
    const tn = choices.taint;
    choices.forEach((id, i) => {
      const B = BOONS[id], sel = i === g.boonSel;
      const bad = !!tn && tn.i === i;      // verdorbene Karte (Albtraumsegen): violett-schwarz, doppelte Wirkung, ein Fluch
      const x = x0 + i * (cw + gap), y = y0 - (sel ? 8 : 0);
      if (sel) outline(c, x - 6, y - 6, cw + 12, ch + 12, bad ? (Math.floor(t * 4) % 2 ? '#c88aff' : '#8a4ac8') : Math.floor(t * 4) % 2 ? '#ffc070' : '#ff9a3a', 4);
      snesWindow(c, x, y, cw, ch);
      if (bad) {
        c.save(); c.globalAlpha = stepA(0.55); fill(c, x + 4, y + 4, cw - 8, ch - 8, '#1a0624'); c.restore();
        outline(c, x + 10, y + 10, cw - 20, ch - 20, Math.floor(t * 3) % 2 ? '#7a3ab0' : '#5a2088', 2);
      }
      Hits.add('boon', i, x, y0 - 8, cw, ch + 8);
      // Barbaren-Segen: Rahmen in der Farbe des Barbaren, statt „SELTEN“ sein Name und sein Waffensymbol
      const kin = B.hero ? HEROES[B.hero] : null, kinCol = kin ? `rgb(${kin.trail.rgb})` : null;
      if (B.rare) outline(c, x + 10, y + 10, cw - 20, ch - 20, kinCol || (B.abyss ? '#8a4ac8' : B.needs ? '#c0504a' : '#b08a40'), 2);
      drawKey(c, String(i + 1), x + 18, y + 30);
      if (kin) {
        const tag = tr('hero.' + B.hero + '.name');
        text(c, tag, x + cw - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: kinCol });
        icon(c, kin.icon, x + cw - 20 - measure(c, tag, 1) - 14, y + 30, 2);
      } else if (B.needs) {
        // Bund-Segen: statt „SELTEN“ steht „BUND“, unten die beiden Segen, aus denen er hervorgeht
        text(c, tr('boon.bond'), x + cw - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#ff8a7a' });
        wrap(c, tr('boon.bondOf', { a: tr('boon.' + B.needs[0] + '.name'), b: tr('boon.' + B.needs[1] + '.name') }), x + cw / 2, y + ch - 40, cw - 44, 14, { scale: 1, color: '#c89088' });
      } else if (B.abyss) text(c, tr('boon.abyss'), x + cw - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#c88aff' });
      else if (B.rare) text(c, tr('boon.rare'), x + cw - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#ffd34a' });
      if (bad) text(c, tr('boon.tainted'), x + cw - 20, y + 30, { scale: 1, align: 'right', baseline: 'middle', color: '#c88aff' });

      const name = tr('boon.' + id + '.name');
      const ns = measure(c, name, 2) <= cw - 40 ? 2 : 1;
      text(c, name, x + cw / 2, y + (bad ? 64 : 76), { scale: ns, color: B.rare ? GOLD : bad ? '#e8c8ff' : sel ? '#ffd9a0' : '#f4e4c4', glow: B.rare ? '#6a2a08' : bad ? '#3a0a5a' : null });
      fill(c, x + cw / 2 - 60, y + (bad ? 76 : 88), 120, 2, B.rare ? '#b08a40' : bad ? '#7a3ab0' : '#6a2a20');
      if (bad) text(c, tr('boon.twice'), x + cw / 2, y + 90, { scale: 1, color: '#ffd34a' });
      wrap(c, Boons.desc(p, id), x + cw / 2, y + (bad ? 108 : 112), cw - 44, bad ? 14 : 16, { scale: 1, color: '#d0c0a8' });

      // verdorben: der Fluch, der mit der Gabe kommt
      if (bad) {
        fill(c, x + 24, y + ch - 82, cw - 48, 2, '#5a2088');
        text(c, tr('curse.label', { name: tr('curse.' + tn.curse + '.name') }), x + cw / 2, y + ch - 70, { scale: 1, color: '#c88aff' });
        wrap(c, tr('curse.' + tn.curse + '.desc', CURSES[tn.curse].desc()), x + cw / 2, y + ch - 54, cw - 44, 14, { scale: 1, color: '#b8a0d0' });
      }

      // Stufe: Kästchen je Stapel, das neue blinkt (verdorben: die beiden neuen); darunter Stufe und Gesamtwirkung danach
      if (!B.fallback && Boons.max(id) > 1 && (B.abyss || Boons.max(id) > STACK_BOXES)) {
        // Abgrundsegen und tiefe Kreise: Stufe und Gesamtwirkung danach als Text, ohne Kästchen
        const have = Boons.stack(p, id), add = bad ? 2 : 1;
        const sum = bad ? null : Boons.sumText(id, have + add);
        const stackTxt = B.abyss ? tr('boon.stackOpen', { n: fmtInt(have + add) }) : tr('boon.stack', { n: fmtInt(have + add), max: fmtInt(Boons.max(id)) });
        const total = sum ? wrapLines(c, tr('boon.total', { sum }), cw - 28, 1) : [];
        const lift = Math.max(0, total.length - 1) * 14;
        // verdorben: der Fluchtext steht darüber – die Stufe ganz unten (wie die Kästchen)
        text(c, stackTxt, x + cw / 2, bad ? y + ch - 22 : y + ch - 40 - lift, { scale: 1, color: B.abyss ? '#c88aff' : '#9a8fa0' });
        total.forEach((line, k) => text(c, line, x + cw / 2, y + ch - 22 - lift + k * 14, { scale: 1, color: '#ffd34a' }));
      } else if (!B.fallback && Boons.max(id) > 1) {
        const have = Boons.stack(p, id), pw = 14, pg = 4, bm = Boons.max(id), add = bad ? 2 : 1;
        // Gesamtwirkung danach: zu lang für eine Zeile → zwei Zeilen, Kästchen und Stufe rücken nach oben
        const sum = bad ? null : Boons.sumText(id, have + 1);
        const total = sum ? wrapLines(c, tr('boon.total', { sum }), cw - 28, 1) : [];
        const lift = Math.max(0, total.length - 1) * 14;
        const px = x + cw / 2 - (bm * (pw + pg) - pg) / 2, py = bad ? y + ch - 22 : y + ch - 62 - lift;
        for (let k = 0; k < bm; k++) {
          const col = k < have ? '#e04a32' : k < have + add ? (Math.floor(t * 4) % 2 ? (bad ? '#c88aff' : '#ffd34a') : (bad ? '#7a3ab0' : '#ff9a3a')) : '#2a2030';
          fill(c, px + k * (pw + pg), py, pw, 8, INK);
          fill(c, px + k * (pw + pg) + 2, py + 2, pw - 4, 4, col);
        }
        if (!bad) {
          text(c, tr('boon.stack', { n: fmtInt(have + 1), max: fmtInt(bm) }), x + cw / 2, y + ch - 40 - lift, { scale: 1, color: '#9a8fa0' });
          total.forEach((line, k) => text(c, line, x + cw / 2, y + ch - 22 - lift + k * 14, { scale: 1, color: '#ffd34a' }));
        }
      }
    });

    // Knochenwürfel: Karten blitzen nach dem Wurf kurz auf
    if (g.boonRollT > 0 && Math.floor(t * 20) % 2 === 0) {
      c.save(); c.globalAlpha = stepA(g.boonRollT / 0.35 * 0.5);
      fill(c, x0 - 8, y0 - 16, n * cw + (n - 1) * gap + 16, ch + 24, '#fff6dc');
      c.restore();
    }
    // Wertvorschau der gewählten Karte (verdorben: zwei Stufen samt Fluch)
    const cur = choices[g.boonSel];
    if (cur) drawPreview(c, previewStats(p, 'boon', cur, tn && tn.i === g.boonSel ? tn.curse : null), VIEW_W / 2, y0 + ch + 22, VIEW_W - 60, 14);
    text(c, hint('boon.help'), VIEW_W / 2, y0 + ch + 40, { scale: 1, color: '#c8b8a0' });
    // Ahnenschädel (Arkana): der erste Wurf jeder Wahl kostet keinen Würfel
    const free = ancestorFree();
    if (free || p.dice > 0) {
      const rl = free ? tr('boon.rerollFree') : tr('boon.reroll', { n: fmtInt(p.dice) });
      const lw = measure(c, rl, 1);
      icon(c, free ? 'ancestor' : 'dice', VIEW_W / 2 - lw / 2 - 14, y0 + ch + 61, 2);
      text(c, rl, VIEW_W / 2 + 4, y0 + ch + 62, { scale: 1, color: free ? '#ffd9a0' : '#e8e0c8', baseline: 'middle' });
    }
  }

  // Baals Wette (js/incidents.js): zwei schmale Karten in Violett-Schwarz – annehmen oder ablehnen –, darunter die Frist
  function drawWager(c, g, t) {
    const w = g.wager;
    if (!w) return;
    overlay(c, 'rgba(6,0,10,0.66)');
    text(c, tr('wager.title'), VIEW_W / 2, 150, { scale: 4, color: '#e8c8ff', glow: '#3a0a5a' });
    divider(c, VIEW_W / 2, 164, 180);
    text(c, tr(w.forced ? 'wager.subForced' : 'wager.sub'), VIEW_W / 2, 192, { scale: 2, color: '#c8a0e8' });
    const cw = 300, ch = 190, gap = 30, x0 = (VIEW_W - 2 * cw - gap) / 2, y0 = 226;
    ['accept', 'decline'].forEach((id, i) => {
      const sel = i === w.sel, x = x0 + i * (cw + gap), y = y0 - (sel ? 8 : 0);
      const sealed = w.forced && i === 1;     // Albtraum: Ablehnen ist versiegelt
      if (sealed) { c.save(); c.globalAlpha = stepA(0.45); }
      if (sel) outline(c, x - 6, y - 6, cw + 12, ch + 12, Math.floor(t * 4) % 2 ? '#c88aff' : '#8a4ac8', 4);
      snesWindow(c, x, y, cw, ch);
      c.save(); c.globalAlpha = stepA(0.55); fill(c, x + 4, y + 4, cw - 8, ch - 8, '#1a0624'); c.restore();
      outline(c, x + 10, y + 10, cw - 20, ch - 20, i ? '#4a3058' : (Math.floor(t * 3) % 2 ? '#7a3ab0' : '#5a2088'), 2);
      Hits.add('wager', i, x, y0 - 8, cw, ch + 8);
      drawKey(c, String(i + 1), x + 18, y + 30);
      const name = tr('wager.' + id);
      text(c, name, x + cw / 2, y + 66, { scale: measure(c, name, 2) <= cw - 40 ? 2 : 1, color: i ? '#c8b8d0' : '#e8c8ff', glow: i ? null : '#3a0a5a' });
      fill(c, x + cw / 2 - 60, y + 78, 120, 2, i ? '#4a3058' : '#7a3ab0');
      wrap(c, tr('wager.' + id + '.desc', { n: fmtInt((WAGER_STAKE.dmg - 1) * 100), g: fmtInt(WAGER_STAKE.gold), k: fmtInt(purseGold(g.player, 'wager')) }), x + cw / 2, y + 102, cw - 44, 16, { scale: 1, color: '#d0c0d8' });
      if (sealed) {
        c.restore();
        // Siegel: zwei rote Balken über Kreuz und der Hinweis darunter (blinkt bei einem Versuch)
        const cx = x + cw / 2, cy = y + ch / 2, hot = w.deny > 0 && Math.floor(t * 12) % 2;
        for (let k = -40; k <= 40; k += 4) {
          fill(c, snap(cx + k) - 2, snap(cy + k * 0.6) - 2, 6, 6, hot ? '#ffffff' : '#c8281a');
          fill(c, snap(cx + k) - 2, snap(cy - k * 0.6) - 2, 6, 6, hot ? '#ffffff' : '#c8281a');
        }
        text(c, tr('wager.sealed'), cx, y + ch - 20, { scale: 1, color: hot ? '#ffffff' : '#ff6a5a' });
      }
    });
    // Frist: schrumpfender Balken, danach gilt die Wette als abgelehnt
    const bw = 2 * cw + gap, by = y0 + ch + 26, q = clamp(w.t / (w.max || WAGER.time), 0, 1);
    fill(c, x0 - 2, by - 2, bw + 4, 8, INK);
    fill(c, x0, by, snap(bw * q), 4, q < 0.3 && Math.floor(t * 8) % 2 ? '#ff6a5a' : '#a860d8');
    text(c, tr(w.forced ? 'wager.timeForced' : 'wager.time', { n: fmtInt(Math.ceil(w.t)) }), VIEW_W / 2, by + 22, { scale: 1, color: '#b8a0d0' });
    text(c, hint(w.forced ? 'wager.helpForced' : 'wager.help'), VIEW_W / 2, by + 44, { scale: 1, color: '#c8b8a0' });
  }

  // Bluteid und Vorzeichen (js/vows.js): oben die Gegner der nächsten Welle, darunter zwei Eide und „Weiterziehen“
  function drawVow(c, g, t) {
    const v = g.vowPick;
    if (!v) return;
    overlay(c, 'rgba(14,0,2,0.68)');
    text(c, tr('vow.title'), VIEW_W / 2, 150, { scale: 4, color: '#ffc8b8', glow: '#5a0a0a' });
    divider(c, VIEW_W / 2, 164, 180);
    text(c, tr('vow.sub'), VIEW_W / 2, 190, { scale: 2, color: '#e8a090' });
    // Vorzeichen: neue Gegnertypen zuerst und hervorgehoben, danach die übrigen (höchstens sechs Namen)
    const P = v.portent, names = (list) => list.map((id) => tr('enemy.' + id)).join(', ');
    const rest = P.types.filter((id) => !P.fresh.includes(id)).slice(0, Math.max(0, 6 - P.fresh.length));
    let py = 216;
    py = wrap(c, tr('vow.portent', { n: fmtInt(absWave(P.n)), list: names(rest.length ? rest : P.types.slice(0, 6)) }), VIEW_W / 2, py, VIEW_W - 160, 16, { scale: 1, color: '#d8c0b0' });
    if (P.fresh.length) py = wrap(c, tr('vow.portentNew', { list: names(P.fresh) }), VIEW_W / 2, py, VIEW_W - 160, 16, { scale: 1, color: Math.floor(t * 3) % 2 ? '#ffd34a' : '#ffb35a' });
    if (P.boss) py = wrap(c, tr('vow.portentBoss'), VIEW_W / 2, py, VIEW_W - 160, 16, { scale: 1, color: '#ff8a6a' });
    const n = v.list.length, cw = 250, ch = 156, gap = 20, x0 = (VIEW_W - n * cw - (n - 1) * gap) / 2, y0 = Math.max(272, py + 14);
    v.list.forEach((id, i) => {
      const sel = i === v.sel, pass = id === 'pass', x = x0 + i * (cw + gap), y = y0 - (sel ? 8 : 0);
      if (sel) outline(c, x - 6, y - 6, cw + 12, ch + 12, Math.floor(t * 4) % 2 ? '#ff8a6a' : '#c83a2a', 4);
      snesWindow(c, x, y, cw, ch);
      c.save(); c.globalAlpha = stepA(0.55); fill(c, x + 4, y + 4, cw - 8, ch - 8, pass ? '#120c10' : '#240608'); c.restore();
      outline(c, x + 10, y + 10, cw - 20, ch - 20, pass ? '#4a3a40' : (Math.floor(t * 3) % 2 ? '#a02a1a' : '#7a1a10'), 2);
      Hits.add('vow', i, x, y0 - 8, cw, ch + 8);
      drawKey(c, String(i + 1), x + 18, y + 30);
      const name = tr(pass ? 'vow.pass' : 'vow.' + id + '.name');
      text(c, name, x + cw / 2, y + 56, { scale: measure(c, name, 2) <= cw - 60 ? 2 : 1, color: pass ? '#c8b8c0' : '#ffc8b8', glow: pass ? null : '#5a0a0a' });
      fill(c, x + cw / 2 - 50, y + 68, 100, 2, pass ? '#4a3a40' : '#a02a1a');
      wrap(c, tr(pass ? 'vow.pass.desc' : 'vow.' + id + '.desc', pass ? {} : vowParams(id)), x + cw / 2, y + 88, cw - 40, 16, { scale: 1, color: '#e0d0c8' });
    });
    // keine Frist: die Tafel wartet, bis gewählt ist
    text(c, hint('vow.help'), VIEW_W / 2, y0 + ch + 34, { scale: 1, color: '#c8b8a0' });
  }

  // Laden des Wanderhändlers: links Porträt, Spruch, Vorräte und Beutel; rechts die Waren
  /* ---------------- Barbar wählen ---------------- */
  // Werte des Hiebs als 1–5 Kästchen, relativ zum stärksten Barbaren
  function heroStats() {
    const raw = HERO_IDS.map((id) => {
      const a = heroAttack(id, 'slash');
      return { dmg: a.dmg, speed: 1 / (a.windup + a.active + a.recovery), reach: a.reach };
    });
    const out = {};
    HERO_IDS.forEach((id, i) => {
      out[id] = {};
      for (const k of ['dmg', 'speed', 'reach']) {
        const max = Math.max(...raw.map((r) => r[k]));
        out[id][k] = clamp(Math.round((raw[i][k] / max) * 5), 1, 5);
      }
    });
    return out;
  }

  // Porträt-Bild: der gewählte Barbar holt in Schleife zum Hieb aus (echtes Tempo, etwas verlangsamt)
  function selectFrame(id, sel, t) {
    if (!sel) return Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0';
    const a = heroAttack(id, 'slash'), k = 1.6;
    const tt = (t % 2.4) - 1.2;
    if (tt < 0) return Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0';
    if (tt < a.windup * k) return 'slashWind';
    if (tt < (a.windup + a.active) * k) return 'slashHit';
    if (tt < (a.windup + a.active + a.recovery * 0.55) * k) return 'slashFollow';
    return 'idle0';
  }

  // Werte des Hiebs (Wucht, Tempo, Reichweite) als Zeilen mit je fünf Kästchen von xl bis xr, ab Zeile y (14 px Abstand)
  function drawHeroStatBars(c, st, xl, xr, y, step, sel) {
    ['dmg', 'speed', 'reach'].forEach((k, j) => {
      const ry = y + j * 14;
      text(c, tr('select.stat.' + k), xl, ry, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
      for (let q = 0; q < 5; q++) {
        const bx = xr - (5 - q) * step;
        fill(c, bx, ry - 4, step - 4, 8, INK);
        fill(c, bx + 2, ry - 2, step - 8, 4, q < st[k] ? (sel ? '#ffb35a' : '#b0704a') : '#2a2030');
      }
    });
  }

  const SELECT_WARNED = new Set();   // Warnung zu langer Waffentexte nur einmal je Barbar und Sprache
  function drawSelect(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    text(c, tr('select.title'), VIEW_W / 2, 66, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, 80, 180);

    const stats = heroStats(), n = HERO_IDS.length;
    // ab drei Barbaren schmalere Karten und etwas kleinere Porträts, damit alle nebeneinander passen
    const cw = n > 3 ? 222 : n > 2 ? 286 : 340, ch = 384, gap = n > 3 ? 10 : n > 2 ? 20 : 40;
    const x0 = (VIEW_W - (n * cw + (n - 1) * gap)) / 2, y0 = 100;
    const SC = n > 2 ? 3 : 4;   // Einheiten je Spritepixel (doppelte bzw. anderthalbfache Weltgröße)
    const pad = n > 3 ? 16 : 40, step = n > 3 ? 18 : 22;   // Rand und Kästchenabstand der Werte
    HERO_IDS.forEach((id, i) => {
      const sel = id === g.player.hero, H = HEROES[id], key = 'hero.' + id;
      const x = x0 + i * (cw + gap), y = y0 - (sel ? 8 : 0);
      if (sel) outline(c, x - 6, y - 6, cw + 12, ch + 12, Math.floor(t * 4) % 2 ? '#ffc070' : '#ff9a3a', 4);
      snesWindow(c, x, y, cw, ch);
      Hits.add('hero', i, x, y0 - 8, cw, ch + 8);
      drawKey(c, String(i + 1), x + 18, y + 30);
      drawSelectMastery(c, id, sel, x, y, cw, t);
      drawHeroSeals(c, id, x + 10, y + 46, { below: true });   // Siegesmal unter der Tastenkappe

      // Porträt mit Bodenschatten
      // festes Raster (Versatz zu y): Porträt-Fuß 204, Name 238, Beiname 256, Trennlinie 264, Waffe darunter
      // (ein- oder zweizeilig), Eigenheiten 306, Werte 318/332/346 und Knöpfe Kampfweise / Gestalt 358–378 auf allen Karten gleich hoch
      const fx = x + cw / 2 - 8, fy = y + 204;
      fill(c, snap(fx - 64), fy - 2, 128, 4, '#120c18');
      const s = Sprites.get(H.sprite, selectFrame(id, sel, g.stateT), { pal: Mastery.spritePal(id, false) });   // gewählte Palette
      if (s) {
        c.save();
        c.imageSmoothingEnabled = false;
        if (!sel) c.globalAlpha = 0.55;
        c.drawImage(s.cv, snap(fx - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
        c.restore();
      }

      text(c, tr(key + '.name'), x + cw / 2, y + 238, { scale: 3, color: sel ? '#ffd9a0' : '#f4e4c4', glow: sel ? '#6a2a08' : null });
      text(c, tr(key + '.epithet'), x + cw / 2, y + 256, { scale: 1, color: '#c8a070' });
      fill(c, x + cw / 2 - 60, y + 264, 120, 2, '#6a2a20');
      // Waffe – auf schmalen Karten (vier Barbaren) zweizeilig; mehr als zwei Zeilen hat keinen Platz
      const wl = wrapLines(c, tr(key + '.weapon'), cw - 20, 1);
      if (wl.length > 2 && !SELECT_WARNED.has(key + Lang.current)) {
        SELECT_WARNED.add(key + Lang.current);
        console.warn(`[select] ${key}.weapon braucht ${wl.length} Zeilen – höchstens 2 passen auf die Karte`);
      }
      const wy = wl.length > 1 ? 278 : 285;
      wl.slice(0, 2).forEach((ln, i) => text(c, ln, x + cw / 2, y + wy + i * 13, { scale: 1, color: '#d0c0a8' }));
      text(c, tr(key + '.perks'), x + cw / 2, y + 306, { scale: 1, color: sel ? '#ffcf6a' : '#b89a6a' });   // Eigenheiten

      drawHeroStatBars(c, stats[id], x + pad, x + cw - pad, y + 318, step, sel);   // Werte des Hiebs
      drawSelectCardButtons(c, i, x, y + 358, cw, sel);                            // Knöpfe Kampfweise / Gestalt
    });

    text(c, selectMasteryLine(g.player.hero), VIEW_W / 2, y0 + ch + 22, { scale: 1, color: '#d8c090' });
    text(c, hint('select.help'), VIEW_W / 2, y0 + ch + 42, { scale: 1, color: '#c8b8a0' });
  }

  /* zwei Knöpfe unten auf jeder Karte: Kampfweise (HEROINFO) und Gestalt (GUISE), je mit kleiner Tastenkappe davor
     (I / Y bzw. G / RB; passt sie nicht, entfällt sie). Eigene Trefferflächen über der Karte, damit der Klick nicht bestätigt. */
  function drawSelectCardButtons(c, i, x, by, cw, sel) {
    const bw = Math.floor((cw - 24) / 2), bh = 20, cy = by + bh / 2;
    [['heroInfoCard', 'heroInfo', 'select.info'], ['heroGuiseCard', 'heroGuise', 'select.guise']].forEach(([kind, kid, lk], k) => {
      const bx = snap(x + 8 + k * (bw + 8)), over = mouseIn(bx, by, bw, bh);
      fill(c, bx, by, bw, bh, INK);
      fill(c, bx + 2, by + 2, bw - 4, bh - 4, over ? '#6a4a2a' : sel ? '#4a3a52' : '#2c2434');
      fill(c, bx + 2, by + 2, bw - 4, 2, over ? '#c8a060' : sel ? '#7a6a82' : '#443a4c');
      fill(c, bx + 2, by + bh - 4, bw - 4, 2, over ? '#ffd9a0' : '#1a1420');
      const label = tr(lk), cap = keyCaps(c, [kid])[0], tw = measure(c, label, 1);
      const kw = snap(Math.max(12, measure(c, cap, 1) + 8)), gap = 5, showCap = kw + gap + tw <= bw - 8;
      let tx = snap(bx + bw / 2 - (showCap ? kw + gap + tw : tw) / 2);
      if (showCap) {
        fill(c, tx, snap(cy - 7), kw, 14, INK);
        fill(c, tx + 1, snap(cy - 6), kw - 2, 12, over ? '#8a5a2a' : '#3e3446');
        text(c, cap, tx + kw / 2, cy, { scale: 1, baseline: 'middle', color: '#f2e4c8' });
        tx += kw + gap;
      }
      text(c, label, tx, cy, { scale: 1, align: 'left', baseline: 'middle', color: over ? '#ffd9a0' : sel ? '#f4e4c4' : '#a89aa8' });
      Hits.add(kind, i, bx, by, bw, bh);
    });
  }

  /* Meisterschaft in der Barbarenwahl: oben rechts Grad und EP-Balken (Ruhmessterne ab Grad 100).
     Die Farben wählt die Gestalt (drawGuise); ↑/↓ wechselt auf der Karte nur zwischen errungenen. */
  function drawSelectMastery(c, id, sel, x, y, cw, t) {
    const pr = Mastery.progress(id), mt = mxTier(pr.rank), rx = x + cw - 16;
    text(c, tr('mastery.rankShort', { n: fmtInt(pr.rank) }), rx, y + 26, { scale: 1, align: 'right', baseline: 'middle', color: mt.rim });
    const bw = 64, by = y + 36;
    fill(c, rx - bw, by, bw, 6, INK);
    fill(c, rx - bw + 2, by + 2, bw - 4, 2, '#2a2030');
    fill(c, rx - bw + 2, by + 2, snap((bw - 4) * clamp(pr.k, 0, 1)), 2, pr.star ? HC.gold : sel ? '#ffb35a' : '#b0704a');
    if (pr.stars > 0) text(c, '★' + fmtInt(pr.stars), rx, y + 50, { scale: 1, align: 'right', baseline: 'middle', color: pr.stars >= 10 ? HC.gold : pr.stars >= 5 ? '#e4e8ee' : '#d09a5a' });
  }
  // Zeile unter den Karten: Grad, EP und die nächste Narbe des gewählten Barbaren (bzw. Gezeichnet und Ruhmessterne),
  // dahinter die Stufen, auf denen er Baal gestürzt hat (Siegesmal)
  function selectMasteryLine(id) {
    const pr = Mastery.progress(id), xp = { have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) };
    const won = Stats.data.hero[heroId(id)].baal.map((n, i) => (n > 0 ? tr('diff.' + i) : null)).filter(Boolean);
    const seals = won.length ? '   ·   ' + tr('select.seals', { list: won.join(' · ') }) : '';
    if (pr.star) return tr('mastery.selectMarked', { stars: fmtInt(pr.stars), ...xp, pal: tr('palette.' + Mastery.palette(id)) }) + seals;
    const nx = Mastery.next(id, pr.rank, 1)[0];
    return tr('mastery.selectLine', { n: fmtInt(pr.rank), ...xp, r: fmtInt(nx.rank), scar: scarName(id, nx) }) + seals;
  }

  /* Siegesmal (Blutadel): drei Siegel je Barbar – Baal auf Normal, Hart, Albtraum gestürzt (Stats.data.hero[h].baal).
     Gefüllt in Stufenfarbe, sonst leer; Hart und Albtraum bleiben ein Umriss mit „?“, bis die Stufe erreicht ist
     (Stats.data.best.ng). Dahinter die römische Ziffer des tiefsten Abstiegs-Kreises (deep). Rückgabe: Breite. */
  const SEAL_COL = [['#c8902a', '#ffd870'], ['#8090a8', '#dce4f0'], ['#a01830', '#ff7a90']];
  const SEAL = 10, SEAL_GAP = 3;
  function drawSeal(c, x, y, i, state) {
    const col = state === 'veiled' ? ['#4a4050', '#4a4050'] : SEAL_COL[i];
    fill(c, x + 2, y, 6, 10, INK); fill(c, x, y + 2, 10, 6, INK); fill(c, x + 1, y + 1, 8, 8, INK);
    fill(c, x + 2, y + 1, 6, 8, col[0]); fill(c, x + 1, y + 2, 8, 6, col[0]);
    if (state === 'won') { fill(c, x + 3, y + 3, 4, 4, col[1]); fill(c, x + 4, y + 4, 2, 2, col[0]); return; }
    fill(c, x + 3, y + 2, 4, 6, '#2a2030'); fill(c, x + 2, y + 3, 6, 4, '#2a2030');
    if (state === 'veiled') { fill(c, x + 4, y + 3, 2, 1, '#8a7f90'); fill(c, x + 5, y + 4, 1, 1, '#8a7f90'); fill(c, x + 4, y + 5, 1, 1, '#8a7f90'); fill(c, x + 4, y + 7, 1, 1, '#8a7f90'); }
  }
  function drawHeroSeals(c, id, x, y, o = {}) {
    const h = Stats.data.hero[heroId(id)], reach = Stats.data.best.ng;
    for (let i = 0; i <= NG_MAX; i++) {
      drawSeal(c, x + i * (SEAL + SEAL_GAP), y, i, h.baal[i] > 0 ? 'won' : i > reach ? 'veiled' : 'open');
    }
    let w = (NG_MAX + 1) * (SEAL + SEAL_GAP) - SEAL_GAP;
    if (h.deep > 0) {
      const rn = roman(h.deep);
      if (o.below) text(c, rn, x, y + SEAL + 10, { scale: 1, align: 'left', baseline: 'middle', color: '#b88aff' });
      else { text(c, rn, x + w + 6, y + SEAL / 2, { scale: 1, align: 'left', baseline: 'middle', color: '#b88aff' }); w += 6 + measure(c, rn, 1); }
    }
    return w;
  }

  /* ---------------- Kampfweise: Infobildschirm zum Barbaren (aus der Barbarenwahl, Taste I / Y) ----------------
     Links Porträt, Name, Waffe, Werte und Grad; rechts Spielweise und je eine Zeile für Hieb, beide Eigenheiten,
     Wirbel und Erdspalter. Zahlen kommen aus js/config.js (Grundwerte, ohne Narben der Meisterschaft). */
  function heroInfoVars(id) {
    const W = heroWhirl(id), S = heroSmash(id), pct = (k) => fmtInt(k * 100);
    return {
      whirlHits: fmtInt(W.hits), smashCd: fmtInt(S.cd), smashStun: fmtDec1(S.stun),
      riposteWin: fmtDec1(RIPOSTE.window), riposteMul: fmtNum(RIPOSTE.mul), chainN: fmtInt(CHAIN.n), chainMul: fmtNum(CHAIN.mul),
      iron: pct(IRONWILL.mul), cleaveHits: fmtInt(CLEAVE.hits), cleaveWin: fmtInt(CLEAVE.window),
      riftReach: fmtInt(S.rift ? S.rift.reach : 0),
      hexMax: fmtInt(HEX.max), hexDmg: fmtInt(HEX.dmg), hexFade: fmtInt(HEX.fade), hexCalm: fmtInt(HEX.calm), hexEnergy: fmtInt(HEX.energy),
      wardLife: fmtInt(WARD.life),
      bleedT: fmtInt(BLEED.t), bleedDps: fmtInt(BLEED.dps), rageStep: pct(RAGE.step), rageMax: pct(RAGE.max),
      drill: fmtInt(DRILL.dist), impale: fmtNum(DIVE.impale), diveStun: fmtDec1(DIVE.stun),
    };
  }

  const HEROINFO_WARNED = new Set();   // Warnung zu langer Texte nur einmal je Barbar und Sprache
  function drawHeroInfo(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.62)');
    const id = heroId(g.player.hero), H = HEROES[id], key = 'hero.' + id, v = heroInfoVars(id);
    const px = 40, py = 24, pw = VIEW_W - 80, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);

    // linke Spalte: Porträt, Name, Beiname, Waffe, Werte, Grad, Seite
    const lw = 250, lx = px + 20, cx = lx + lw / 2, SC = 3;
    const fy = py + 206;
    fill(c, snap(cx - 8 - 64), fy - 2, 128, 4, '#120c18');
    const s = Sprites.get(H.sprite, selectFrame(id, true, g.stateT), { pal: Mastery.spritePal(id, false) });
    if (s) {
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(s.cv, snap(cx - 8 - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
      c.restore();
    }
    text(c, tr(key + '.name'), cx, py + 240, { scale: 3, color: '#ffd9a0', glow: '#6a2a08' });
    text(c, tr(key + '.epithet'), cx, py + 258, { scale: 1, color: '#c8a070' });
    fill(c, snap(cx - 60), py + 266, 120, 2, '#6a2a20');
    let wy = py + 282;
    for (const ln of wrapLines(c, tr(key + '.weapon'), lw - 10, 1).slice(0, 2)) { text(c, ln, cx, wy, { scale: 1, color: '#d0c0a8' }); wy += 13; }
    text(c, tr(key + '.perks'), cx, wy + 6, { scale: 1, color: '#ffcf6a' });
    drawHeroStatBars(c, heroStats()[id], lx + 24, lx + lw - 24, wy + 30, 20, true);
    const pr = Mastery.progress(id);
    text(c, tr('mastery.rankShort', { n: fmtInt(pr.rank) }), cx, wy + 82, { scale: 1, color: mxTier(pr.rank).rim });
    // Seitenzahl mit Pfeilen (klickbar, ←/→ blättert ebenso)
    const n = HERO_IDS.length, i = HERO_IDS.indexOf(id), ay = py + ph - 64;
    text(c, tr('heroInfo.page', { n: fmtInt(i + 1), m: fmtInt(n) }), cx, ay, { scale: 2, baseline: 'middle', color: '#c8b8a0' });
    [['prev', '◀', cx - 70], ['next', '▶', cx + 70]].forEach(([lid, sym, ax], k) => {
      const over = mouseIn(ax - 16, ay - 14, 32, 28);
      text(c, sym, ax, ay, { scale: 2, baseline: 'middle', color: over ? '#ffd9a0' : '#9a8fa0' });
      Hits.add('heroInfoLinks', 10 + k, ax - 16, ay - 14, 32, 28, { id: lid });
    });

    // rechte Spalte: Überschrift, Spielweise, Mechaniken
    const rx = px + lw + 44, rw = px + pw - 28 - rx, rcx = rx + rw / 2;
    fill(c, rx - 22, py + 24, 2, ph - 96, '#3a2a30');
    text(c, tr('heroInfo.title'), rcx, py + 44, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, rcx, py + 58, 160);
    let y = wrap(c, tr(key + '.info.style'), rcx, py + 78, rw, 14, { scale: 1, color: '#ffcf6a' }) + 8;

    const smashIds = Controls.actionLabels('smash').length ? ['smash'] : ['down'];
    const rows = [
      { caps: ['slash'], name: tr(key + '.slash'), desc: tr(key + '.info.slash', v) },
      { perk: true, name: tr(key + '.perk1.name'), desc: tr(key + '.perk1.desc', v) },
      { perk: true, name: tr(key + '.perk2.name'), desc: tr(key + '.perk2.desc', v) },
      { caps: ['special'], name: tr(key + '.whirl'), desc: tr(key + '.info.whirl', v) },
      { caps: smashIds, name: tr(key + '.smashName'), desc: tr(key + '.info.smash', v) },
    ];
    // Zeilenhöhe: Name 18 + Beschreibung je 13; der freie Platz verteilt sich gleichmäßig zwischen den Zeilen
    const dx = rx + 74, dw = rx + rw - dx, bottom = py + ph - 62;
    for (const r of rows) r.lines = wrapLines(c, r.desc, dw, 1);
    const used = rows.reduce((a, r) => a + 18 + r.lines.length * 13, 0);
    const gap = clamp(Math.floor((bottom - y - used) / rows.length), 8, 30);
    y += gap / 2;
    for (const r of rows) {
      if (r.perk) text(c, '◆', rx + 30, y, { scale: 2, baseline: 'middle', color: `rgb(${H.trail.rgb})` });
      else {
        let kx = rx;
        for (const q of keyCaps(c, r.caps, false, 66)) kx += drawKey(c, q, kx, y) + 4;
      }
      text(c, r.name, dx, y, { scale: 2, align: 'left', baseline: 'middle', color: '#f4e4c4' });
      y += 18;
      for (const ln of r.lines) { text(c, ln, dx, y, { scale: 1, align: 'left', color: '#d0c0a8' }); y += 13; }
      y += gap;
    }
    y -= gap / 2;
    if (y > bottom && !HEROINFO_WARNED.has(id + Lang.current)) {
      HEROINFO_WARNED.add(id + Lang.current);
      console.warn(`[heroInfo] ${key}: Texte reichen ${Math.ceil(y - bottom)} px zu weit – kürzen`);
    }
    text(c, tr('heroInfo.common'), rcx, py + ph - 42, { scale: 1, color: '#8a7f90' });

    // unten: wählen / zurück
    drawLinks(c, 'heroInfoLinks', [{ id: 'pick', label: hint('heroInfo.pick') }, { id: 'guise', label: hint('heroInfo.guise') }, { id: 'back', label: hint('heroInfo.back') }],
      py + ph - 18, { color: '#c8b8a0' });
  }

  /* ---------------- Gestalt: Farben und Beiname des Barbaren (aus Barbarenwahl und Kampfweise, Taste G / RB) ----------------
     Links das Porträt in der Farbe unter dem Zeiger (gesperrt: dunkle Silhouette), Name und getragener Beiname.
     Rechts die fünf Paletten als große Plätze – errungene mit Vorschau, Name und Herkunft, gesperrte nur „???“
     (keine Farbe, kein Name, keine Bedingung) – und darunter das Raster der errungenen Beinamen. */
  const palSheet = (pid) => (pid === 'normal' ? 'normal' : pid);
  // sichtbarer Umriss der Idle-Bilder ab Fußpunkt (links, rechts, oben) – per file:// nicht auslesbar,
  // daher gemessen; bei neuen Sprite-Bögen nachmessen
  const GUISE_BOX = { player: [10, 29, 48], axeman: [10, 24, 48], hexer: [10, 20, 60], clawer: [13, 32, 45] };
  const GUISE_ART = 120;   // Höhe der Bildfläche eines Farbplatzes (Vesh'kars Stab bei doppelter Größe)
  function drawGuise(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.62)');
    const id = heroId(g.player.hero), H = HEROES[id], key = 'hero.' + id;
    const v = g.guise || { row: 0, i: 0 }, PAL = Mastery.PALETTES, worn = Mastery.palette(id);
    const curPal = v.row === 0 ? PAL[v.i] : worn, curOpen = Mastery.paletteOpen(id, curPal);
    const px = 40, py = 24, pw = VIEW_W - 80, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);

    // linke Spalte: Porträt in der Farbe unter dem Zeiger, Name, Beiname, Seite
    const lw = 250, lx = px + 20, cx = lx + lw / 2, SC = 3, fy = py + 206;
    fill(c, snap(cx - 8 - 64), fy - 2, 128, 4, '#120c18');
    const frame = selectFrame(id, true, g.stateT);
    const s = curOpen ? Sprites.get(H.sprite, frame, { pal: palSheet(curPal) }) : silhouette(H.sprite, frame, false, '#160e1c');
    if (s) {
      c.save();
      c.imageSmoothingEnabled = false;
      if (!curOpen) {   // verborgene Farbe: nur der Umriss, mit schwachem Rand, damit er sich vom Fenster abhebt
        const rim = silhouette(H.sprite, frame, false, '#4a3a58');
        for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
          c.drawImage(rim.cv, snap(cx - 8 - s.ax * SC) + ox, snap(fy - s.ay * SC) + oy, s.cv.width * SC, s.cv.height * SC);
        }
      }
      c.drawImage(s.cv, snap(cx - 8 - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
      c.restore();
    }
    text(c, tr(key + '.name'), cx, py + 240, { scale: 3, color: '#ffd9a0', glow: '#6a2a08' });
    text(c, tr(key + '.epithet'), cx, py + 258, { scale: 1, color: '#c8a070' });
    fill(c, snap(cx - 60), py + 266, 120, 2, '#6a2a20');
    const tid = Deeds.title();
    if (tid) text(c, tr('guise.worn', { name: tr('deed.title.' + tid) }), cx, py + 284, { scale: 1, color: HC.gold });
    text(c, tr('palette.' + worn), cx, py + (tid ? 300 : 284), { scale: 1, color: '#9a8fa0' });
    const n = HERO_IDS.length, hi = HERO_IDS.indexOf(id), ay = py + ph - 64;
    text(c, tr('heroInfo.page', { n: fmtInt(hi + 1), m: fmtInt(n) }), cx, ay, { scale: 2, baseline: 'middle', color: '#c8b8a0' });
    [['prev', '◀', cx - 70], ['next', '▶', cx + 70]].forEach(([lid, sym, ax], k) => {
      const over = mouseIn(ax - 16, ay - 14, 32, 28);
      text(c, sym, ax, ay, { scale: 2, baseline: 'middle', color: over ? '#ffd9a0' : '#9a8fa0' });
      Hits.add('guiseLinks', 10 + k, ax - 16, ay - 14, 32, 28, { id: lid });
    });

    // rechte Spalte: Überschrift
    const rx = px + lw + 44, rw = px + pw - 28 - rx, rcx = rx + rw / 2;
    fill(c, rx - 22, py + 24, 2, ph - 96, '#3a2a30');
    text(c, tr('guise.title'), rcx, py + 44, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, rcx, py + 58, 160);
    const blink = Math.floor(t * 4) % 2 ? '#ffc070' : '#ff9a3a';

    // Farben des Blutes: fünf Plätze
    const open = PAL.filter((pid) => Mastery.paletteOpen(id, pid)).length;
    let y = py + 84;
    text(c, tr('guise.palettes'), rx, y, { scale: 2, align: 'left', baseline: 'middle', color: '#f4e4c4' });
    text(c, tr('guise.count', { n: fmtInt(open), m: fmtInt(PAL.length) }), rx + rw, y, { scale: 1, align: 'right', baseline: 'middle', color: '#9a8fa0' });
    const sw = 96, sh = GUISE_ART + 22, sg = Math.floor((rw - PAL.length * sw) / (PAL.length - 1)), sy = y + 16;
    PAL.forEach((pid, k) => {
      const sx = snap(rx + k * (sw + sg)), isOpen = Mastery.paletteOpen(id, pid), cur = v.row === 0 && v.i === k;
      if (pid === worn) outline(c, sx - 4, sy - 4, sw + 8, sh + 8, blink, 2);
      fill(c, sx, sy, sw, sh, INK);
      fill(c, sx + 2, sy + 2, sw - 4, sh - 4, cur ? '#3a2c40' : isOpen ? '#221a28' : '#140e18');
      if (cur) outline(c, sx, sy, sw, sh, '#ffd9a0', 2);
      if (isOpen) {
        const sp = Sprites.get(H.sprite, Math.floor(g.stateT * 1.6) % 2 ? 'idle1' : 'idle0', { pal: palSheet(pid) });
        if (sp) {
          c.save();
          // Umriss mittig in die Bildfläche, Füße auf ihren Boden; passt er doppelt nicht, einfache Größe
          const [L, R, U] = GUISE_BOX[H.sprite] || [sp.ax, sp.cv.width - sp.ax, sp.ay];
          const SC = (L + R) * 2 <= sw - 6 && U * 2 <= GUISE_ART ? 2 : 1;
          const fx = sx + sw / 2 - ((R - L) / 2) * SC, fy = sy + 4 + GUISE_ART - SC;   // die Fußzeile selbst ist eine Pixelreihe hoch
          c.beginPath(); c.rect(sx + 2, sy + 2, sw - 4, GUISE_ART + 2); c.clip();
          c.imageSmoothingEnabled = false;
          c.drawImage(sp.cv, snap(fx - sp.ax * SC), snap(fy - sp.ay * SC), sp.cv.width * SC, sp.cv.height * SC);
          c.restore();
        }
        text(c, tr('palette.' + pid), sx + sw / 2, sy + sh - 11, { scale: 1, baseline: 'middle', color: pid === worn ? HC.gold : '#d0c0a8' });
      } else {
        icon(c, 'lock', sx + sw / 2, sy + 4 + GUISE_ART / 2, 2, ICON_PAL_GREY);
        text(c, tr('guise.unknown'), sx + sw / 2, sy + sh - 11, { scale: 1, baseline: 'middle', color: '#5a5060' });
      }
      Hits.add('guiseSlot', k, sx, sy, sw, sh, { row: 0 });
    });
    // Zeile zum Platz unter dem Zeiger: Herkunft nur bei errungenen Farben
    y = sy + sh + 16;
    const line = curOpen ? tr('palette.' + curPal) + '  ·  ' + tr('guise.src.' + curPal) + (curPal === worn ? '  ·  ' + tr('guise.wornPal') : '') : tr('guise.veiled');
    text(c, line, rcx, y, { scale: 1, baseline: 'middle', color: curOpen ? '#ffcf6a' : '#8a7f90' });

    // Beiname: „keiner“ und alle errungenen (gilt für alle Barbaren)
    y += 26;
    text(c, tr('guise.titles'), rx, y, { scale: 2, align: 'left', baseline: 'middle', color: '#f4e4c4' });
    text(c, tr('guise.titlesAll'), rx + rw, y, { scale: 1, align: 'right', baseline: 'middle', color: '#9a8fa0' });
    const titles = [null, ...DEEDS.filter((d) => d.title && Deeds.has(d.id)).map((d) => d.id)];
    const veiled = DEEDS.filter((d) => d.title && !Deeds.has(d.id)).length;
    const COLS = 3, colW = Math.floor(rw / COLS), rh = 20, gy = y + 18;
    titles.forEach((tid2, k) => {
      const col = k % COLS, row = Math.floor(k / COLS), tx = rx + col * colW, ty = gy + row * rh;
      const cur = v.row === 1 && v.i === k, on = tid2 === tid;
      if (cur) { fill(c, tx, ty, colW - 8, rh - 2, 'rgba(255,200,120,0.12)'); fill(c, tx, ty + rh - 4, colW - 8, 2, '#c8a060'); }
      if (on) text(c, '◆', tx + 10, ty + rh / 2 - 1, { scale: 1, baseline: 'middle', color: HC.gold });
      const label = tid2 ? tr('deed.title.' + tid2) : tr('guise.noTitle');
      text(c, label, tx + 22, ty + rh / 2 - 1, { scale: 1, align: 'left', baseline: 'middle', color: on ? HC.gold : cur ? '#ffd9a0' : tid2 ? '#d0c0a8' : '#9a8fa0' });
      Hits.add('guiseSlot', k, tx, ty, colW - 8, rh - 2, { row: 1 });
    });
    const ey = gy + Math.ceil(titles.length / COLS) * rh + 10;
    if (titles.length === 1) text(c, tr('guise.noTitles'), rx + colW + 22, gy + rh / 2 - 1, { scale: 1, align: 'left', baseline: 'middle', color: '#8a7f90' });
    if (veiled > 0) text(c, tr('guise.titlesVeiled', { n: fmtInt(veiled) }), rx + 22, ey, { scale: 1, align: 'left', baseline: 'middle', color: '#5a5060' });

    // unten: Bedienung, Kampfweise / In den Kampf / zurück
    text(c, hint('guise.help'), rcx, py + ph - 42, { scale: 1, color: '#8a7f90' });
    drawLinks(c, 'guiseLinks', [{ id: 'info', label: hint('guise.info') }, { id: 'fight', label: hint('guise.fight') }, { id: 'back', label: hint('guise.back') }],
      py + ph - 18, { color: '#c8b8a0' });
  }

  // Endloser Abstieg mit bereitliegendem Runenstein: fortsetzen oder neu hinabsteigen
  function drawDescent(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    text(c, tr('tile.endless'), VIEW_W / 2, 96, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, 110, 180);
    text(c, tr('descent.sub'), VIEW_W / 2, 136, { scale: 1, color: '#c8a070' });
    const items = MENUS.descent(), rowH = 40, y0 = 196;
    band(c, y0 + (items.length - 1) * rowH / 2, items.length * rowH + 20, 0.9);
    drawMenu(c, g, t, 'descent', items, VIEW_W / 2, y0, { rowH, minW: 520 });
    text(c, hint('menu.hint'), VIEW_W / 2, VIEW_H - 18, { scale: 1, color: '#8a7f90' });
  }

  // Startstufe nach der Barbarenwahl (nur mit freigeschalteter NG+-Stufe); darunter das Erbe der markierten Stufe
  function drawTier(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    text(c, tr('tier.title'), VIEW_W / 2, 96, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, 110, 180);
    text(c, tr('tier.sub'), VIEW_W / 2, 136, { scale: 1, color: '#c8a070' });

    const items = MENUS.tier(), rowH = 40, y0 = 196;
    band(c, y0 + (items.length - 1) * rowH / 2, items.length * rowH + 20, 0.9);
    const yEnd = drawMenu(c, g, t, 'tier', items, VIEW_W / 2, y0, { rowH, minW: 420 });

    const it = items[clamp(g.menuSel.tier || 0, 0, items.length - 1)];
    const n = it ? it.tier : 0, s = n > 0 ? loadNgStart(n) : null;
    const pw = 620, ph = 92, px = snap((VIEW_W - pw) / 2), py = snap(yEnd + 20);
    snesWindow(c, px, py, pw, ph);
    if (s) {
      const boons = Object.values(s.mods.stacks).reduce((a, b) => a + b, 0);
      const gear = Object.keys(s.gear).filter((id) => Number.isFinite(SHOP_ITEMS[id].max)).reduce((a, id) => a + s.gear[id], 0);
      text(c, tr('ng.sub.' + n), VIEW_W / 2, py + 32, { scale: 1, color: '#ffd9a0' });
      text(c, tr('tier.legacy', { boons: fmtInt(boons), gear: fmtInt(gear), gold: fmtInt(s.gold), hp: fmtInt(s.maxHp) }), VIEW_W / 2, py + 60, { scale: 1, color: '#d0c0a8' });
    } else {
      text(c, tr('tier.fresh'), VIEW_W / 2, py + 32, { scale: 1, color: '#ffd9a0' });
      text(c, tr('tier.freshSub'), VIEW_W / 2, py + 60, { scale: 1, color: '#d0c0a8' });
    }
    // Meisterschaft: ab Grad 50 ein dezenter Hinweis auf die härteren Stufen (die Vorauswahl bleibt)
    if (Mastery.rank(g.player.hero) >= MASTERY_HARD_HINT) text(c, tr('mastery.hardHint'), VIEW_W / 2, py + ph + 24, { scale: 1, color: '#c8a070' });
    text(c, hint('menu.hint'), VIEW_W / 2, VIEW_H - 18, { scale: 1, color: '#8a7f90' });
  }

  function drawShop(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const p = g.player;
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('shop.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    // Porträt: Figur im Sprite-Puffer backen, doppelt so groß ausschneiden (4 Einheiten je Pixel)
    const cx = px + 150;
    spriteBake((sc) => merchantFig(sc, g.time), { outline: '#0a0608' });
    const sw = 68, sh = 60, sx = SPR_OX - 34, sy = SPR_OY - sh + 2;
    const dw = sw * 4, dh = sh * 4, dx = snap(px + 20), dy = py + 76;
    glow(c, L.lanternGlow, dx + (34 + 25) * 4, dy + (sh - 2 - 42) * 4, 300, 300, 0.9 * flick(t, 3));
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(S.cv, sx, sy, sw, sh, dx, dy, dw, dh);
    c.restore();
    fill(c, px + 30, dy + dh, 240, 2, '#4a3a50');

    const greet = merchantGreets();
    const gy = wrap(c, greet[(g.merchant ? g.merchant.greet : 0) % greet.length], cx, dy + dh + 22, 236, 15, { scale: 1, color: '#d8c8b0' });

    // Vorräte: Tränke, Phönixfedern, Würfel; darunter die Abschnitts-Vorräte
    const pm = potionMax(p);
    const supW = pm * 20 + 10 + 44 + 44;
    let ix = cx - supW / 2 + 10;
    const iy = gy + 14;
    for (let i = 0; i < pm; i++) icon(c, i < p.potions ? 'potion' : 'potionEmpty', ix + i * 20, iy, 2);
    ix += pm * 20 + 10;
    icon(c, 'phoenix', ix, iy, 2);
    text(c, '×' + fmtInt(p.phoenix), ix + 12, iy, { scale: 1, align: 'left', baseline: 'middle', color: p.phoenix ? '#ffd9a0' : '#6a6070' });
    ix += 44;
    icon(c, 'dice', ix, iy, 2);
    text(c, '×' + fmtInt(p.dice), ix + 12, iy, { scale: 1, align: 'left', baseline: 'middle', color: p.dice ? '#e8e0c8' : '#6a6070' });
    const buffs = Object.keys(p.buffs);
    buffs.forEach((id, i) => icon(c, id, cx + (i - (buffs.length - 1) / 2) * 26, iy + 26, 2));

    // Beutel
    const purse = tr('shop.purse', { n: fmtInt(g.gold) });
    const pwid = measure(c, purse, 2);
    icon(c, 'coin', cx - pwid / 2 - 6, py + ph - 52, 2);
    text(c, purse, cx + 8, py + ph - 52, { scale: 2, baseline: 'middle', color: '#ffd34a', glow: '#5a2a08' });

    // Reiter
    const lx = px + 300, lw = pw - 300 - 30;
    const tabs = Shop.tabs(), tabSel = clamp(g.shopTab, 0, tabs.length - 1);
    const tw = Math.floor(lw / tabs.length), ty = py + 76, th = 24;
    tabs.forEach((tb, i) => {
      const x0 = lx + i * tw, w0 = i === tabs.length - 1 ? lw - i * tw : tw - 4;
      const on = i === tabSel, hell = tb.id === 'hell';
      fill(c, x0, ty, w0, th, on ? (hell ? '#3a1650' : '#3e2014') : '#1a1222');
      fill(c, x0, ty, w0, 2, on ? (hell ? '#c88aff' : '#b07a3a') : '#2e2438');
      if (on) fill(c, x0, ty + th - 2, w0, 2, hell ? '#c88aff' : '#b07a3a');
      text(c, tr('shop.tab.' + tb.id), x0 + w0 / 2, ty + th / 2 + 1, { scale: 1, baseline: 'middle',
        color: on ? (hell ? '#e8c8ff' : '#ffd9a0') : hell ? '#8a5aa8' : '#8a7f90' });
      Hits.add('shopTab', i, x0, ty, w0, th);
    });

    // Auslage des Reiters: SHOP_ROWS Zeilen ab g.shopTop, darüber hinaus scrollt sie
    const items = Shop.items(tabs[tabSel]), hellTab = tabs[tabSel].id === 'hell';
    const rowH = 30, y0 = ty + th + 26, ROWS = SHOP_ROWS;
    // Knochenwürfel im Laden: einmal je Besuch eine neue Auslage (unten rechts, anklickbar)
    const rrY = py + ph - 62, rrX = lx + lw / 2;
    if (Shop.rerollable(g)) {
      const rl = tr('shop.reroll', { n: fmtInt(p.dice) }), rw = measure(c, rl, 1);
      const can = p.dice > 0;
      icon(c, 'dice', rrX - rw / 2 - 12, rrY - 1, 2);
      text(c, rl, rrX + 6, rrY, { scale: 1, baseline: 'middle', color: can ? '#e8e0c8' : '#6a6070' });
      if (can) Hits.add('shopReroll', 0, rrX - rw / 2 - 22, rrY - 10, rw + 34, 20);
    } else text(c, tr('shop.rerolled'), rrX, rrY, { scale: 1, baseline: 'middle', color: '#6a6070' });
    if (!items.length) {
      text(c, tr('shop.empty'), lx + lw / 2, y0 + 2 * rowH, { scale: 2, baseline: 'middle', color: '#8a7f90' });
      text(c, hint('shop.help'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
      drawLinks(c, 'shopLinks', [{ id: 'back', label: hint('shop.leave') }], py + ph - 19);
      return;
    }
    // frisch gewürfelt: die Liste blitzt kurz auf (wie die Karten der Segenswahl)
    if (g.shopRollT > 0 && Math.floor(t * 20) % 2 === 0) {
      c.save(); c.globalAlpha = stepA(g.shopRollT / 0.35 * 0.5);
      fill(c, lx - 4, y0 - 15, lw + 8, Math.min(items.length, ROWS) * rowH + 2, '#fff6dc');
      c.restore();
    }
    const sel = clamp(g.shopSel, 0, items.length - 1);
    const top = clamp(g.shopTop, 0, Math.max(0, items.length - ROWS));
    const fl = g.shopFlash;
    items.slice(top, top + ROWS).forEach((id, i) => {
      const it = SHOP_ITEMS[id], y = y0 + i * rowH, on = top + i === sel;
      const flash = fl && fl.id === id && Math.floor(t * 16) % 2 === 0;
      if (flash) fill(c, lx, y - 13, lw, 26, fl.ok ? '#6a4a14' : '#5a1010');
      else if (on) fill(c, lx, y - 13, lw, 26, hellTab ? '#32143e' : '#3e2014');
      else if ((top + i) % 2 === 0) fill(c, lx, y - 13, lw, 26, '#1e1628');
      if (on) { const ec = hellTab ? '#a06ad0' : '#b07a3a'; fill(c, lx, y - 13, lw, 2, ec); fill(c, lx, y + 11, lw, 2, ec); }
      Hits.add('shop', i, lx, y - rowH / 2, lw, rowH);

      const locked = Shop.locked(id);
      if (locked) { c.save(); c.globalAlpha = 0.4; }
      icon(c, it.icon, lx + 22, y, 2);
      if (locked) c.restore();
      const lv = Shop.level(p, id);
      const soldOut = Shop.soldOut(p, id), full = Shop.full(p, id), active = Shop.active(p, id), taken = Shop.boughtNow(g, id);
      const dim = locked || soldOut || full || active || taken;
      text(c, tr('shop.' + id + '.name'), lx + 44, y, { scale: 2, align: 'left', baseline: 'middle', color: on ? (locked ? '#a898b0' : '#ffd9a0') : dim ? '#8a7f90' : '#f4e4c4' });

      // Stufen bei Ausrüstung: rechtsbündig vor dem Preis, bei vielen Stufen enger
      const mx = Shop.max(id);
      if (Number.isFinite(mx) && !locked && mx > STACK_BOXES) {
        text(c, fmtInt(lv) + ' / ' + fmtInt(mx), lx + lw - 108, y, { scale: 1, align: 'right', baseline: 'middle', color: it.ng ? '#c88aff' : '#e8c0a0' });
      } else if (Number.isFinite(mx) && !locked) {
        const pitch = mx > 5 ? 12 : 16, pw0 = pitch - 4;
        for (let k = 0; k < mx; k++) {
          const bx = lx + lw - 104 - (mx - k) * pitch;
          fill(c, bx, y - 4, pw0, 8, INK);
          fill(c, bx + 2, y - 2, pw0 - 4, 4, k < lv ? (it.ng ? '#c88aff' : '#e04a32') : '#2a2030');
        }
      }
      const rx = lx + lw - 14;
      const tag = locked ? (isEndless() ? tr('shop.lockedCircle', { n: roman(it.ng + 1) }) : tr('shop.lockedNg', { n: fmtInt(it.ng) })) : soldOut ? tr('shop.soldOut') : active ? tr('shop.active')
        : taken ? tr('shop.taken') : full ? tr('shop.full') : null;
      if (tag) {
        text(c, tag, rx, y, { scale: 1, align: 'right', baseline: 'middle', color: active ? '#ffb35a' : locked ? '#8a5aa8' : '#8a7f90' });
      } else if (it.loan) {
        // Wucherbrief: Gold kommt herein, statt hinauszugehen
        text(c, '+' + fmtInt(Shop.price(p, id)), rx - 18, y, { scale: 2, align: 'right', baseline: 'middle', color: '#7ad07a' });
        icon(c, 'coin', rx - 6, y, 2);
      } else {
        const price = Shop.price(p, id);
        text(c, fmtInt(price), rx - 18, y, { scale: 2, align: 'right', baseline: 'middle', color: g.gold >= price ? '#ffd34a' : '#c8503a' });
        icon(c, 'coin', rx - 6, y, 2);
      }
    });

    // Bildlaufleiste rechts neben der Liste, mit ▲ / ▼, wenn oben bzw. unten mehr steht
    if (items.length > ROWS) {
      const sx0 = lx + lw + 6, trackY = y0 - 13, trackH = ROWS * rowH - 4;
      fill(c, sx0, trackY, 6, trackH, '#1a1222');
      const thH = Math.max(16, Math.round(trackH * ROWS / items.length));
      const thY = trackY + Math.round((trackH - thH) * top / (items.length - ROWS));
      fill(c, sx0, thY, 6, thH, hellTab ? '#a06ad0' : '#b07a3a');
      const ac = hellTab ? '#c88aff' : '#ffb35a';
      if (top > 0) text(c, '▲', sx0 + 3, trackY - 7, { scale: 1, baseline: 'middle', color: ac });
      if (top + ROWS < items.length) text(c, '▼', sx0 + 3, trackY + trackH + 7, { scale: 1, baseline: 'middle', color: ac });
    }

    // Beschreibung der Auswahl
    const id = items[sel], it = SHOP_ITEMS[id];
    const dyy = y0 + ROWS * rowH - 11;
    fill(c, lx, dyy, lw, 2, '#4a3a50');
    let ty2 = wrap(c, Shop.desc(p, id), lx + lw / 2, dyy + 22, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    if (!Shop.locked(id) && !Shop.soldOut(p, id) && !Shop.active(p, id)) ty2 = drawPreview(c, previewStats(p, 'shop', id), lx + lw / 2, ty2, lw - 30);
    const lv = Shop.level(p, id), mx = Shop.max(id);
    let info = null;
    if (Shop.locked(id)) info = isEndless() ? tr('shop.lockedCircle', { n: roman(it.ng + 1) }) : tr('shop.lockedNg', { n: fmtInt(it.ng) });
    else if (Number.isFinite(mx)) info = tr('shop.tier', { n: fmtInt(Math.min(lv + 1, mx)), max: fmtInt(mx) });
    else if (id === 'potion') info = tr('shop.have', { n: fmtInt(p.potions) + ' / ' + fmtInt(potionMax(p)) });
    else if (id === 'dice') info = tr('shop.have', { n: fmtInt(p.dice) + ' / ' + fmtInt(DICE_MAX) });
    else if (id === 'phoenix') info = tr('shop.have', { n: fmtInt(p.phoenix) + ' / ' + fmtInt(p.mods.phoenixMax) });
    else if (id === 'usury' && p.mods.debt > 0) info = tr('shop.owe', { n: fmtInt(p.mods.debt) });
    else if (it.buff) info = tr('shop.untilNext');
    else if (it.once) info = tr('shop.oncePerVisit');
    if (fl && !fl.ok && fl.id === id) text(c, tr(fl.why, { n: fl.why === 'shop.lockedEndless' ? roman((it.ng || 0) + 1) : fmtInt(it.ng || 0) }), lx + lw / 2, ty2 + 6, { scale: 1, color: '#ff6a4a' });
    else if (info) text(c, info, lx + lw / 2, ty2 + 6, { scale: 1, color: Shop.locked(id) ? '#a87ad0' : '#9a8fa0' });

    text(c, hint('shop.help'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'shopLinks', [{ id: 'back', label: hint('shop.leave') }], py + ph - 19);
  }

  // Tastenbelegung: Zeile 0 = Seite (Tastatur / Tastatur + Maus / Controller), darunter Reiter (Kampf / Allgemein)
  // mit einer Zeile je Aktion und zwei Plätzen
  function drawBindings(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const pw = 700, ph = 508, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('bind.title'), VIEW_W / 2, py + 50, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 64, 140);

    const b = g.bind;
    const lx = px + 50, c1 = px + 420, c2 = px + 570;
    const hl = (y, on) => {          // Zeilenhintergrund der Auswahl
      fill(c, px + 36, y - 13, pw - 72, 26, on ? '#3e2014' : '#1e1628');
      if (on) { fill(c, px + 36, y - 13, pw - 72, 2, '#b07a3a'); fill(c, px + 36, y + 11, pw - 72, 2, '#b07a3a'); }
    };

    // Modus
    const my = py + 92;
    hl(my, b.row === 0);
    text(c, tr('bind.mode'), lx, my, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    const mt = tr('mode.' + b.page);
    const mcx = (c1 + c2) / 2;
    text(c, mt, mcx, my, { scale: 2, baseline: 'middle', color: b.row === 0 ? '#ffd9a0' : '#f4e4c4' });
    if (b.row === 0) {
      const half = measure(c, mt, 2) / 2 + 22;
      text(c, '◀', mcx - half, my, { scale: 2, baseline: 'middle', color: '#ffb35a' });
      text(c, '▶', mcx + half, my, { scale: 2, baseline: 'middle', color: '#ffb35a' });
    }
    Hits.add('bind', 0, px + 36, my - 13, pw - 72, 26);

    // Reiter
    const tlx = px + 40, tlw = pw - 80, tw = Math.floor(tlw / BIND_TABS.length), ty = py + 114, th = 24;
    BIND_TABS.forEach((tb, i) => {
      const x0 = tlx + i * tw, w0 = i === BIND_TABS.length - 1 ? tlw - i * tw : tw - 4, on = i === b.tab;
      const over = !b.capturing && mouseIn(x0, ty, w0, th);
      fill(c, x0, ty, w0, th, on ? '#3e2014' : over ? '#261a30' : '#1a1222');
      fill(c, x0, ty, w0, 2, on ? '#b07a3a' : '#2e2438');
      if (on) fill(c, x0, ty + th - 2, w0, 2, '#b07a3a');
      text(c, tr('bind.tab.' + tb.id), x0 + w0 / 2, ty + th / 2 + 1, { scale: 1, baseline: 'middle', color: on ? '#ffd9a0' : over ? '#d8c8b0' : '#8a7f90' });
      Hits.add('bindTab', i, x0, ty, w0, th);
    });

    // Kopfzeile
    const hy = py + 158;
    const head = { scale: 1, color: '#9a8fa0', baseline: 'middle' };
    text(c, tr('bind.col.action'), lx, hy, { ...head, align: 'left' });
    text(c, tr('bind.col.key1'), c1, hy, head);
    text(c, tr('bind.col.key2'), c2, hy, head);
    fill(c, px + 40, hy + 8, pw - 80, 2, '#4a3a50');

    const set = Controls.binds[b.page];
    const rowH = 24, y0 = hy + 26;
    BIND_TABS[b.tab].actions.forEach((a, i) => {
      const y = y0 + i * rowH, row = i + 1, sel = b.row === row;
      if (sel || i % 2 === 0) hl(y, sel);
      text(c, tr('bind.action.' + a), lx, y, { scale: 2, align: 'left', baseline: 'middle', color: sel ? '#ffd9a0' : '#f4e4c4' });
      // Zeile (behält die Spalte), darüber die beiden Zellen
      Hits.add('bind', row, px + 36, y - 13, pw - 72, 26, { col: b.col });
      Hits.add('bind', row, c1 - 70, y - 13, 140, 26, { col: 0 });
      Hits.add('bind', row, c2 - 70, y - 13, 140, 26, { col: 1 });
      [c1, c2].forEach((cx, slot) => {
        const cur = sel && b.col === slot;
        if (cur && b.capturing) {
          if (Math.floor(t * 4) % 2 === 0) drawKey(c, '…', cx - 12, y);
          return;
        }
        const code = set[a][slot];
        if (cur) frame(c, cx - 62, y - 15, 124, 30, '#ffc070', '#8a4a18');
        if (code) {
          const q = Controls.label(code);
          drawKey(c, q, cx - keyW(c, q) / 2, y);
        } else text(c, tr('key.none'), cx, y, { scale: 1, baseline: 'middle', color: '#6a6070' });
      });
    });

    const fy = py + ph - 46;
    if (b.capturing) {
      const wait = b.page === PAD_PAGE ? 'bind.waitingPad' : b.page === 'mouse' ? 'bind.waitingMouse' : 'bind.waiting';
      if (blink(t, 1.4, 0.72)) text(c, tr(wait), VIEW_W / 2, fy, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    } else {
      // Controller-Seite: woran man ist (verbunden / keins erkannt)
      if (b.page === PAD_PAGE) {
        const note = Pad.connected ? tr('bind.padNote', { name: Pad.name || tr('mode.gamepad') }) : tr('bind.padNone');
        text(c, note, VIEW_W / 2, fy - 12, { scale: 1, color: Pad.connected ? '#9a8fa0' : '#c88a6a' });
      }
      text(c, hint('bind.help'), VIEW_W / 2, fy, { scale: 1, color: '#c8b8a0' });
      drawLinks(c, 'bindLinks', [
        { id: 'reset', label: hint('bind.reset') },
        { id: 'back', label: hint(g.bindingsFrom === 'CONTROLS' ? 'bind.backControls' : 'bind.back') },
      ], py + ph - 26);
    }
  }

  function drawGameOver(c, g, t) {
    const q = clamp(g.stateT / 0.8, 0, 1);
    c.save();
    c.globalAlpha = stepA(q);
    overlay(c, 'rgba(14,0,2,0.8)');
    text(c, tr('over.title'), VIEW_W / 2, 152, {
      scale: 5, color: ['#ffb0a0', '#ff6a50', '#e8402e', '#d0302a', '#b02020', '#8a1818', '#6a1010'], glow: '#2a0204',
    });
    // Zeile unter dem Titel: Satz zum Ort des Todes oder ein Tipp (pickOverLine in js/game.js)
    const overLn = g.overLine && tr(g.overLine.key)[g.overLine.i];
    if (overLn) text(c, overLn, VIEW_W / 2, 186, { scale: 1, color: '#c8a8a0' });
    text(c, tr('over.score'), VIEW_W / 2, 210, { scale: 1, color: '#a89fae' });
    text(c, fmt(g.score), VIEW_W / 2, 258, { scale: 5, color: LOGO, shadow: '#3a1a10' });
    if (g.newRecord) {
      const PAL = ['#ffd34a', '#fff6c0', '#ffa830'];
      text(c, tr('over.newRecord'), VIEW_W / 2, 298, { scale: 2, color: PAL[Math.floor(t * 10) % PAL.length], glow: '#7a3a08' });
    } else {
      const rec = isEndless() ? Scores.endless.best() : g.highscore;   // im Abstieg der Rekord der Abgrund-Tafel
      text(c, tr('over.record', { score: fmt(rec) }), VIEW_W / 2, 296, { scale: 2, color: '#c8b8a0' });
    }
    drawMasteryPanel(c, g, t, 350);
    const tierHead = isEndless() ? tierName() : g.ng > 0 ? tr('hud.ng', { n: fmtInt(g.ng), diff: tr('diff.' + g.ng) }) : '';
    const stats = (tierHead ? tierHead + '  ·  ' : '') + tr('over.stats', { wave: fmtInt(absWave()), kills: fmtInt(g.kills), combo: fmtDec1(g.bestMult), perfect: fmtInt(g.perfectBlocks) });
    text(c, stats, VIEW_W / 2, 336, { scale: 1, color: '#d0c0a8' });
    // neue Ruhmestaten dieses Laufs (links neben der Meisterschafts-Abrechnung)
    const deedLine = deedNewLine(c, 400);
    if (deedLine) text(c, deedLine, VIEW_W / 2, 351, { scale: 1, color: '#ffd34a' });
    if (g.entry) {
      drawNameEntry(c, g, t);
    } else if (g.stateT > 0.8) {
      const items = MENUS.over(), rune = items[0].id === 'runestone';
      const rowH = rune ? 24 : 30, y0 = rune ? (deedLine ? 380 : 370) : 382;
      band(c, y0 + (items.length - 1) * rowH / 2, items.length * rowH + 20, 0.9);
      drawMenu(c, g, t, 'over', items, VIEW_W / 2, y0, { rowH, minW: 380 });
      // Runenstein: Hinweis auf die einmalige Ladung unter dem Menüband
      if (rune) text(c, tr('over.runestoneHint'), VIEW_W / 2, y0 + (items.length - 1) * rowH + 34, { scale: 1, color: '#b8a0d8' });
      text(c, hint('menu.hint'), VIEW_W / 2, VIEW_H - 18, { scale: 1, color: '#8a7f90' });
    }
    c.restore();
  }

  /* ---------------- Abspann, wahres Ende, Sieg (js/credits.js) ---------------- */
  const GOLDEN = ['#fffbe0', '#fff0a8', '#ffe070', '#ffd34a', '#e8b030', '#c88a20', '#a06a10'];
  const DAWN = ['#fff4e8', '#ffe0c8', '#ffc8a0', '#ffa880', '#f08870', '#d06870', '#a04a6a'];

  // Tönung je Ende: Glut (normal), Gold (Thron), Morgenröte (zerschlagen)
  function endingTint(c, kind, t) {
    if (kind === 'throne') {
      overlay(c, 'rgba(36,18,0,0.74)');
      c.save(); c.globalCompositeOperation = 'lighter';
      const tg = L.titleGlow;
      c.globalAlpha = 0.5 + 0.1 * Math.sin(t * 1.3);
      c.drawImage(tg.c, snap(VIEW_W / 2 - tg.w), snap(-tg.h / 2), tg.w * 2, tg.h * 2);
      c.restore();
    } else if (kind === 'shatter') {
      overlay(c, 'rgba(20,8,24,0.62)');
      const bands = ['rgba(255,170,120,0.10)', 'rgba(255,150,110,0.14)', 'rgba(255,190,140,0.18)', 'rgba(255,220,170,0.22)'];
      bands.forEach((col, i) => fill(c, 0, VIEW_H - 200 + i * 50, VIEW_W, 200 - i * 50, col));
    } else overlay(c, 'rgba(6,0,4,0.78)');
  }

  function drawCredits(c, g, t) {
    const cr = g.credits;
    if (!cr) return;
    const kind = cr.kind;
    endingTint(c, kind, t);
    const pal = kind === 'throne' ? GOLDEN : kind === 'shatter' ? DAWN : LOGO;
    const y0 = VIEW_H + 30 - cr.t * CREDITS.speed;
    let y = y0;
    const on = () => y > -60 && y < VIEW_H + 60;
    const line = (str, o, gap) => { if (on()) text(c, str, VIEW_W / 2, y, o); y += gap; };
    const hero = tr('hero.' + heroId(g.player.hero) + '.name');

    line(tr(kind === 'normal' ? 'credits.title' : 'ending.' + kind + '.title'), { scale: 4, color: pal, glow: '#2a0204' }, 34);
    line(tr(kind === 'normal' ? 'credits.sub' : 'ending.' + kind + '.sub', { n: fmtInt(g.clears) }), { scale: 2, color: '#d0c0a8' }, 80);
    // (der Epilog läuft vorher als Storybild, siehe drawStory)
    y += 40;

    // Parade der besiegten Bosse des ganzen Laufs; in New Game+ je Stufe mit einer Zwischenzeile
    const slain = g.runBosses.length ? g.runBosses : g.bossesSlain.map((s) => ({ ...s, ng: g.ng }));
    if (slain.length) {
      line(tr('credits.bosses'), { scale: 3, color: pal, glow: '#2a0204' }, 22);
      if (on()) divider(c, VIEW_W / 2, y, 140);
      y += 40;
      const tiers = new Set(slain.map((s) => s.ng)).size;
      let stage = -1, stageN = 0, k = 0;
      slain.forEach((s) => {
        if (tiers > 1 && s.ng !== stage) {
          stage = s.ng; stageN++; k = 0;
          if (stageN > 1) y += 10;
          line(tr('credits.stage', { n: fmtInt(stageN), diff: tr('diff.' + clamp(stage, 0, NG_MAX)) }), { scale: 2, color: '#d0a070' }, 40);
        }
        const P = bossPortrait(s.id);
        const pw = P.width * 2, ph = P.height * 2;
        const dx = (k++ % 2 ? 1 : -1) * 130;    // Bild und Name wechseln die Seiten
        if (y + ph > -40 && y < VIEW_H + 40) {
          c.drawImage(P, snap(VIEW_W / 2 + dx - pw / 2), snap(y), pw, ph);
          text(c, tr('boss.' + s.id), VIEW_W / 2 - dx, y + ph / 2 - 6, { scale: 2, color: '#ffd9a0' });
          text(c, tr('credits.bossTime', { time: fmtTime(s.time) }), VIEW_W / 2 - dx, y + ph / 2 + 16, { scale: 1, color: '#a89fae' });
        }
        y += ph + 30;
      });
      y += 40;
    }

    // Statistik des Laufs
    line(tr('credits.stats'), { scale: 3, color: pal, glow: '#2a0204' }, 22);
    if (on()) divider(c, VIEW_W / 2, y, 140);
    y += 40;
    const rows = [
      [tr('credits.hero'), hero],
      [tr('credits.score'), fmtInt(g.score)],
      [tr('credits.kills'), fmtInt(g.kills)],
      [tr('credits.combo'), '×' + fmtDec1(g.bestMult)],
      [tr('credits.perfect'), fmtInt(g.perfectBlocks)],
      [tr('credits.time'), fmtTime(g.runTime)],
      [tr('credits.runs'), fmtInt(g.clears)],
    ];
    for (const [k, v] of rows) {
      if (on()) {
        text(c, k, VIEW_W / 2 - 16, y, { scale: 2, align: 'right', color: '#a89fae' });
        text(c, v, VIEW_W / 2 + 16, y, { scale: 2, align: 'left', color: '#fff0dc' });
      }
      y += 28;
    }
    y += 90;
    line(tr('credits.studio'), { scale: 1, color: '#a89fae' }, 30);
    line(tr('intro.studio'), { scale: 3, color: pal, glow: '#2a0204' }, 80);
    line(tr(kind === 'normal' ? 'credits.next' : 'credits.thanks'), { scale: 2, color: '#d0c0a8' }, 30);
    cr.len = y - y0 + VIEW_H * 0.45;

    // Bedienhinweis oben, solange dort noch kein Text rollt
    if (g.stateT < 7) {
      c.save(); c.globalAlpha = stepA(clamp(7 - g.stateT, 0, 1));
      text(c, hint('credits.hint'), VIEW_W - 20, 22, { scale: 1, align: 'right', color: '#8a7f90' });
      c.restore();
    }
  }

  function drawEnding(c, g, t) {
    // Bild dahinter: der leere Thron (drawStoryScene 'choice'); nur ein leichter Schleier
    overlay(c, 'rgba(6,0,4,0.4)');
    c.save();
    c.globalAlpha = 0.6; fill(c, 0, 0, VIEW_W, 230, '#000');
    c.restore();
    const q = clamp(g.stateT / 1.2, 0, 1);
    c.save();
    c.globalAlpha = stepA(q);
    text(c, tr('ending.title'), VIEW_W / 2, 130, { scale: 4, color: LOGO, glow: '#2a0204' });
    divider(c, VIEW_W / 2, 146, 160);
    wrap(c, tr('ending.sub'), VIEW_W / 2, 184, 640, 22, { scale: 2, color: '#e8d8b8' });
    if (g.stateT > 1.2) {
      const items = MENUS.ending(), rowH = 34, y0 = 300;
      band(c, y0 + (items.length - 1) * rowH / 2, items.length * rowH + 20, 0.9);
      drawMenu(c, g, t, 'ending', items, VIEW_W / 2, y0, { rowH, minW: 420 });
      const sel = items[clamp(g.menuSel.ending || 0, 0, items.length - 1)];
      band(c, 406, 40, 0.9);
      wrap(c, tr('ending.' + sel.id + '.desc'), VIEW_W / 2, 400, 620, 18, { scale: 1, color: sel.id === 'throne' ? '#ffe070' : '#ffc8a0' });
      text(c, hint('menu.hint'), VIEW_W / 2, VIEW_H - 18, { scale: 1, color: '#8a7f90' });
    }
    c.restore();
  }

  function drawVictory(c, g, t) {
    const q = clamp(g.stateT / 0.8, 0, 1);
    c.save();
    c.globalAlpha = stepA(q);
    endingTint(c, g.ending || 'normal', t);
    const pal = g.ending === 'throne' ? GOLDEN : g.ending === 'shatter' ? DAWN : LOGO;
    text(c, tr(g.ending ? 'victory.true' : 'victory.title'), VIEW_W / 2, 140, { scale: 5, color: pal, glow: '#2a0204' });
    text(c, tr('victory.sub', { n: fmtInt(g.clears) }), VIEW_W / 2, 174, { scale: 2, color: '#d0c0a8' });
    text(c, tr('over.score'), VIEW_W / 2, 214, { scale: 1, color: '#a89fae' });
    text(c, fmt(g.score), VIEW_W / 2, 258, { scale: 5, color: LOGO, shadow: '#3a1a10' });
    if (g.newRecord) {
      const PAL = ['#ffd34a', '#fff6c0', '#ffa830'];
      text(c, tr('over.newRecord'), VIEW_W / 2, 298, { scale: 2, color: PAL[Math.floor(t * 10) % PAL.length], glow: '#7a3a08' });
    } else text(c, tr('over.record', { score: fmt(g.highscore) }), VIEW_W / 2, 296, { scale: 2, color: '#c8b8a0' });
    text(c, tr('victory.stats', { kills: fmtInt(g.kills), combo: fmtDec1(g.bestMult), time: fmtTime(g.runTime) }), VIEW_W / 2, 336, { scale: 1, color: '#d0c0a8' });
    const deedLine = deedNewLine(c, 640);
    if (deedLine) text(c, deedLine, VIEW_W / 2, 350, { scale: 1, color: '#ffd34a' });
    drawMasteryPanel(c, g, t, 182);   // neben den Punkten: unter dem Menü steht der Hinweis auf New Game+
    if (g.entry) drawNameEntry(c, g, t);
    else if (g.stateT > 0.8 && g.victoryScores) {
      const items = MENUS.victory(), rowH = 30, y0 = 382;
      band(c, y0 + (items.length - 1) * rowH / 2, items.length * rowH + 20, 0.9);
      drawMenu(c, g, t, 'victory', items, VIEW_W / 2, y0, { rowH, minW: 360 });
      if (g.ng < NG_MAX) text(c, tr('victory.ngHint', { n: fmtInt(g.ng + 1), diff: tr('diff.' + (g.ng + 1)) }), VIEW_W / 2, y0 + items.length * rowH + 4, { scale: 1, color: '#c88aff' });
      text(c, hint('menu.hint'), VIEW_W / 2, VIEW_H - 18, { scale: 1, color: '#8a7f90' });
    }
    c.restore();
  }

  /* Meisterschaft am Laufende (Game Over und Sieg): rechts unten neben dem Menü die Abrechnung –
     EP je Quelle, Grad-Balken (füllt sich, mxShownXp in js/game.js), neue Narben; bei Grad 100 „Gezeichnet“; y = Oberkante */
  function drawMasteryPanel(c, g, t, y) {
    const r = g.mxResult;
    if (!r) return;
    const w = 250, h = 164, x = VIEW_W - w - 14, cx = x + w / 2;
    hudPlate(c, x, y, w, h, { alpha: 0.55, line: HC.mid });
    const shown = mxShownXp(r), rank = Mastery.rankOf(shown), done = shown >= r.xpTo - 0.5;
    const marked = r.marked && rank >= MASTERY.maxRank;
    if (marked) text(c, tr('mastery.marked'), cx, y + 16, { scale: 2, baseline: 'middle', color: Math.floor(t * 6) % 2 ? '#ffe890' : '#ff9a3a', glow: '#8a2a08' });
    else text(c, tr('mastery.xpTitle', { n: fmtInt(r.gain) }), cx, y + 16, { scale: 1, baseline: 'middle', color: HC.gold });
    // EP je Quelle, zwei je Zeile; schon gutgeschriebene (Runenstein) und der Faktor der Stufe darunter
    const parts = ['waves', 'bosses', 'realms', 'victory', 'kills'].filter((k) => r.log[k] + 1e-6 >= 1)
      .map((k) => tr('mastery.src.' + k, { n: fmtInt(Math.floor(r.log[k] + 1e-6)) }));
    if (r.earlier > 0) parts.push(tr('mastery.src.earlier', { n: fmtInt(r.earlier) }));
    if (xpTier() !== 1) parts.push(tr('mastery.src.tier', { n: fmtNum(xpTier(), 2) }));
    if (!parts.length) parts.push(tr('mastery.src.none'));
    let ly = y + 34;
    for (let i = 0; i < parts.length && i < 6; i += 2) {
      text(c, parts.slice(i, i + 2).join('  ·  '), cx, ly, { scale: 1, baseline: 'middle', color: HC.soft });
      ly += 13;
    }
    // Grad: vorher → jetzt, Balken (ab Grad 100: zum nächsten Ruhmesstern)
    const pr = rank >= MASTERY.maxRank
      ? { k: ((shown - Mastery.xpFor(MASTERY.maxRank)) % MASTERY.star) / MASTERY.star }
      : { k: (shown - Mastery.xpFor(rank)) / (Mastery.xpFor(rank + 1) - Mastery.xpFor(rank)) };
    const mt = mxTier(rank), up = rank > r.from;
    const label = up ? tr('mastery.rankUp', { a: fmtInt(r.from), b: fmtInt(rank) }) : tr('mastery.rankShort', { n: fmtInt(rank) });
    text(c, label, cx, y + 86, { scale: 2, baseline: 'middle', color: up ? HC.gold : HC.text, glow: up ? '#7a3a08' : INK });
    const bw = w - 40, bx = x + 20, by = y + 100;
    fill(c, bx, by, bw, 8, INK);
    fill(c, bx + 2, by + 2, bw - 4, 4, '#2a2030');
    fill(c, bx + 2, by + 2, snap((bw - 4) * clamp(pr.k, 0, 1)), 4, rank >= MASTERY.maxRank ? HC.gold : '#ff9a3a');
    const st = Mastery.starsOf(shown) - r.starsFrom;
    if (st > 0) text(c, tr('mastery.newStars', { n: fmtInt(st) }), bx + bw, by - 8, { scale: 1, align: 'right', baseline: 'middle', color: HC.gold });
    // neue Narben (bis zum angezeigten Grad): Barbaren-Narben und Startvorteile hervorgehoben, Grundnarben gekürzt
    const got = r.unlocks.filter((u) => u.rank <= rank);
    const big = got.filter((u) => u.kind !== 'base'), base = got.filter((u) => u.kind === 'base');
    let sy = y + 124;
    for (const u of big.slice(-2)) {
      // zu breit für das Panel: nur der Name der Narbe
      const full = scarName(r.hero, u) + ' – ' + scarDesc(r.hero, u);
      text(c, measure(c, full, 1) > w - 16 ? scarName(r.hero, u) : full, cx, sy, { scale: 1, baseline: 'middle', color: u.kind === 'perk' ? '#ffd9a0' : '#ffb35a' });
      sy += 13;
    }
    if (base.length && sy < y + h - 8) {
      // je Grundnarbe nur die höchste Stufe, mit ihrer Gesamtwirkung
      const last = {};
      for (const u of base) last[u.id] = u;
      const names = Object.values(last).map((u) => scarName(r.hero, u));
      const more = Math.max(0, names.length - 2) + Math.max(0, big.length - 2);
      text(c, names.slice(0, 2).join(', ') + (more ? '  ' + tr('mastery.more', { n: fmtInt(more) }) : ''), cx, sy, { scale: 1, baseline: 'middle', color: HC.dim });
    } else if (!got.length && done) {
      const nx = Mastery.next(r.hero, rank, 1)[0];
      if (nx) text(c, tr('mastery.nextAt', { r: fmtInt(nx.rank), scar: scarName(r.hero, nx) }), cx, sy, { scale: 1, baseline: 'middle', color: HC.dim });
    }
  }

  // Namenseingabe für die Ruhmeshalle (im Game-Over-Bild)
  function drawNameEntry(c, g, t) {
    const active = g.stateT > 0.8;
    const pick = active && namePicker();
    text(c, tr('over.qualified', { rank: fmtInt(g.entry.rank) }), VIEW_W / 2, pick ? 362 : 384, { scale: 2, color: '#ffd34a', glow: '#7a3a08' });
    const bw = 340, bh = pick ? 34 : 42, bx = VIEW_W / 2 - bw / 2, by = pick ? 374 : 398;
    const lit = active && Math.floor(t * 3) % 2 === 0;
    frame(c, bx, by, bw, bh, lit ? '#ffc070' : '#b08a50', lit ? '#8a4a18' : '#3a2414');
    const name = g.entry.name;
    const cy = by + bh / 2;
    if (name) text(c, name, VIEW_W / 2, cy, { scale: 2, baseline: 'middle', color: '#f8e8c4' });
    else text(c, tr('scores.anon'), VIEW_W / 2, cy, { scale: 2, baseline: 'middle', color: '#5a5060', stroke: false });
    if (active && Math.sin(t * 7) > 0) {
      // Block-Cursor hinter dem Namen; bei leerem Feld vor dem Platzhalter
      const cx = name
        ? VIEW_W / 2 + measure(c, name, 2) / 2 + 4
        : VIEW_W / 2 - measure(c, tr('scores.anon'), 2) / 2 - 12;
      fill(c, cx, cy - 8, 8, 16, '#ffd9a0');
    }
    if (pick) {
      drawNamePicker(c, g.entry.cur, bx, by + bh + 8, bw);
      text(c, hint('over.nameHint'), VIEW_W / 2, 520, { scale: 1, color: '#c8b8a0' });
    } else if (active) {
      text(c, hint('over.nameHint'), VIEW_W / 2, by + bh + 26, { scale: 1, color: '#c8b8a0' });
    }
  }

  // Buchstabenauswahl (NAME_GRID in js/game.js): Zeichen als Kästchen, Sonderfelder breit, Auswahl in Bronze
  function drawNamePicker(c, cur, x0, y0, w) {
    const ch = 20, gap = 2;
    NAME_GRID.forEach((row, r) => {
      const cw = w / row.length, y = y0 + r * (ch + gap);
      row.forEach((cell, i) => {
        const x = snap(x0 + i * cw), cwi = snap(x0 + (i + 1) * cw) - x - gap;
        const on = r === cur.r && i === cur.c;
        fill(c, x, y, cwi, ch, on ? '#3e2014' : '#1e1628');
        if (on) frame(c, x - 1, y - 1, cwi + 2, ch + 2, '#ffc070', '#8a4a18');
        const special = cell.length > 1;
        const label = special ? tr('name.' + cell) : cell;
        text(c, label, x + cwi / 2, y + ch / 2 + 1, {
          scale: special ? 1 : 2, baseline: 'middle',
          color: on ? '#fff0c0' : special ? (cell === 'ok' ? '#ffd34a' : '#c8b8a0') : '#e8d8b8',
        });
      });
    });
  }

  function drawScores(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const pw = 800, ph = 470, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('scores.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    // zwei Tafeln: Blutarena und Abgrund (Endloser Abstieg) – ←/→, Tab, LB/RB oder Klick
    const deep = g.scoresTab === 1, tbw = 360;
    drawTabs(c, 'scoresTab', [tr('scores.tab.arena'), tr('scores.tab.endless')], deep ? 1 : 0, VIEW_W / 2 - tbw / 2, py + 62, tbw, 20);

    // Spalten: Platz | Name | Punkte | Welle | Pfad (drei Farbtupfer) | Durchläufe (Kronen) | Datum;
    // Abgrund: Platz | Name | Punkte | Welle | Pfad des tiefsten Kreises | Kreis | Flüche · Zehnte | Datum
    const colRank = px + 70, colName = px + 96, colScore = px + 430, colWave = px + 492, colPath = px + 516, colRuns = px + 590, colDate = px + pw - 50;
    const colCircle = px + 602, colCurses = px + 662;
    const head = { scale: 1, color: '#9a8fa0' };
    const hy = py + 104;
    text(c, tr('scores.col.rank'), colRank, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.name'), colName, hy, { ...head, align: 'left' });
    text(c, tr('scores.col.score'), colScore, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.wave'), colWave, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.path'), colPath, hy, { ...head, align: 'left' });
    if (deep) {
      text(c, tr('scores.col.circle'), colCircle, hy, { ...head, align: 'left' });
      text(c, tr('scores.col.curses'), colCurses, hy, { ...head, align: 'left' });
    } else text(c, tr('scores.col.runs'), colRuns, hy, { ...head, align: 'left' });
    text(c, tr('scores.col.date'), colDate, hy, { ...head, align: 'right' });
    fill(c, px + 40, hy + 6, pw - 80, 2, '#4a3a50');

    const list = Scores.of(deep ? 'endless' : 'arena').list;
    const rowH = 27, y0 = hy + 32;
    if (!list.length) {
      text(c, tr('scores.empty'), VIEW_W / 2, y0 + rowH * 4, { scale: 2, color: '#a89fae' });
    }
    const medal = ['#ffd34a', '#e0e0ea', '#e09a58'];
    let shown = null;   // Eintrag, dessen Pfad unter der Liste ausgeschrieben steht: unter dem Zeiger, sonst der neue
    list.forEach((e, i) => {
      const y = y0 + i * rowH;
      const isNew = i === g.newRank && (deep ? 1 : 0) === g.newRankTab;
      if (mouseIn(px + 36, y - 20, pw - 72, rowH - 2)) shown = e;
      else if (isNew && !shown) shown = e;
      if (isNew) {
        const on = Math.floor(t * 4) % 2 === 0;
        fill(c, px + 36, y - 20, pw - 72, rowH - 2, on ? '#5a2e18' : '#3e2014');
        fill(c, px + 36, y - 20, pw - 72, 2, on ? '#ffbe64' : '#b07a3a');
        fill(c, px + 36, y + 3, pw - 72, 2, on ? '#ffbe64' : '#b07a3a');
      } else if (i % 2 === 0) {
        fill(c, px + 36, y - 20, pw - 72, rowH - 2, '#1e1628');
      }
      // Lohn der Tiefe: Einträge ab Kreis V tragen einen glimmenden Rahmen (Blutviolett), ab Kreis VIII in Glut
      if (deep && e.circle >= DEPTH_REWARD.frame) {
        const ember = e.circle >= DEPTH_REWARD.ember, pulse = 0.55 + 0.45 * Math.sin(t * 3 + i);
        c.save(); c.globalAlpha = stepA(pulse);
        outline(c, px + 34, y - 22, pw - 68, rowH + 2, ember ? '#ff8a32' : '#a04ae0', 2);
        c.restore();
      }
      const col = isNew ? '#ffd9a0' : i < 3 ? medal[i] : '#d0c0a8';
      const row = { scale: 2, color: col, baseline: 'alphabetic' };
      text(c, fmtInt(i + 1), colRank, y, { ...row, align: 'right' });
      icon(c, HEROES[heroId(e.hero)].icon, colName + 6, y - 8, 2);    // mit welchem Barbaren (alte Einträge: Schwert)
      // Meistergrad des Laufs in der Farbe seines Wappenrahmens (alte Einträge: nichts)
      if (e.lv) text(c, fmtInt(e.lv), colName + 6, y + 2, { scale: 1, baseline: 'middle', color: mxTier(e.lv).rim });
      // Beiname (Ruhmestaten) klein unter dem Namen; der Name rückt dafür etwas hoch
      const deedT = e.title && DEED[e.title] && DEED[e.title].title ? tr('deed.title.' + e.title) : null, ny0 = deedT ? y - 6 : y;
      if (e.name) text(c, e.name, colName + 22, ny0, { ...row, align: 'left' });
      else text(c, tr('scores.anon'), colName + 22, ny0, { ...row, align: 'left', color: '#6a6070' });
      if (deedT) text(c, deedT, colName + 22, y + 1, { scale: 1, align: 'left', baseline: 'middle', color: isNew ? '#ffd9a0' : '#b8a0d8' });
      text(c, fmtInt(e.score), colScore, y, { ...row, align: 'right' });
      const small = { scale: 1, color: isNew ? '#ffd9a0' : '#a89fae', align: 'right' };
      text(c, e.wave === null ? '–' : fmtInt(e.wave), colWave, y, small);
      // Pfad des letzten Durchgangs: je Reich ein Tupfer in seiner Echo-Farbe, noch nicht betretene Plätze grau
      const path = e.path || [];
      for (let k = 0; k < 3; k++) {
        const dx = colPath + k * 14, id = path[k];
        fill(c, dx, y - 11, 10, 10, '#0a0610');
        fill(c, dx + 1, y - 10, 8, 8, id ? ECHO_COL[id] : '#3a3040');
        if (id) fill(c, dx + 1, y - 10, 8, 2, '#ffffff40');
      }
      // Abgrund: tiefster Kreis als römische Ziffer, Flüche (Stufen) · gezahlte Zehnte
      if (deep) {
        const rn = roman(e.circle);
        text(c, rn, colCircle, y, { scale: rn.length > 6 ? 1 : 2, align: 'left', baseline: 'alphabetic', color: e.circle >= DEPTH_REWARD.ember ? '#ffb35a' : e.circle >= DEPTH_REWARD.frame ? '#c88aff' : col });
        text(c, fmtInt(e.curses) + ' · ' + fmtInt(e.tithes), colCurses, y, { ...small, align: 'left', color: isNew ? '#ffd9a0' : '#b8a0d8' });
      }
      // je vollendetem Durchlauf eine Krone; nach dem Zerschlagen des Throns eine zerbrochene
      for (let r = 0; !deep && r < (e.clears || 0); r++) {
        const last = r === e.clears - 1 && e.ending === 'shatter';
        icon(c, last ? 'crownBroken' : 'crown', colRuns + 10 + r * 22, y - 6, 2);
      }
      text(c, fmtDate(e.date), colDate, y, small);
    });
    if (shown && shown.path && shown.path.length) drawRealmPath(c, shown.path, VIEW_W / 2, y0 + Scores.MAX * rowH - 8, pw - 100, 'center');

    drawLinks(c, 'scoreLinks', [
      { id: 'export', label: tr('scores.export') },
      { id: 'import', label: tr('scores.import') },
      { id: 'back', label: hint('scores.back') },
    ], py + ph - 34);
  }

  /* ---------------- Statistik (js/stats.js) ---------------- */
  // Fenster wie der Status-Bildschirm: Reiter oben, darunter Werte in zwei Spalten oder eine Tabelle
  /* Meisterschaft im Hauptmenü (js/mastery.js, g.mxView): Reiter je Barbar; links Porträt, Grad, EP und Summen,
     rechts der ganze Pfad Grad 2–100 – errungen hell, offen gedämpft, eine goldene Linie zeigt den Stand */
  function drawMasteryView(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const v = g.mxView, h = v.hero, hk = 'hero.' + h, P = MASTERY_PATH[h];
    const pr = Mastery.progress(h), rank = pr.rank, mt = mxTier(rank);
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('mastery.view.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    // links: Porträt in der gewählten Palette, Name, Grad, EP-Balken
    const cx = px + 150, SC = 3, fy = py + 196;
    fill(c, snap(cx - 52), fy - 2, 104, 4, '#120c18');
    const s = Sprites.get(HEROES[h].sprite, Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0', { pal: Mastery.spritePal(h, false) });
    if (s) {
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(s.cv, snap(cx - 6 - s.ax * SC), snap(fy - s.ay * SC), s.cv.width * SC, s.cv.height * SC);
      c.restore();
    }
    text(c, tr(hk + '.name'), cx, fy + 28, { scale: 3, color: '#ffd9a0', glow: '#6a2a08' });
    text(c, tr(hk + '.epithet'), cx, fy + 48, { scale: 1, color: '#c8a070' });
    fill(c, cx - 104, fy + 58, 208, 2, '#4a3a50');
    const marked = rank >= MASTERY.maxRank;
    text(c, marked ? tr('mastery.marked') : tr('mastery.rankShort', { n: fmtInt(rank) }), cx, fy + 78, { scale: 2, baseline: 'middle', color: mt.rim, glow: mt.ember ? '#8a2a08' : INK });
    const bw = 208, by = fy + 92;
    fill(c, cx - bw / 2, by, bw, 8, INK);
    fill(c, cx - bw / 2 + 2, by + 2, bw - 4, 4, '#2a2030');
    fill(c, cx - bw / 2 + 2, by + 2, snap((bw - 4) * clamp(pr.k, 0, 1)), 4, marked ? HC.gold : '#ff9a3a');
    const xp = tr('mastery.xpOf', { have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) });
    text(c, marked ? tr('mastery.starsXp', { stars: fmtInt(pr.stars), have: fmtInt(Math.floor(pr.have)), need: fmtInt(pr.need) }) : xp, cx, by + 18, { scale: 1, baseline: 'middle', color: HC.soft });
    // Summen: vier Grundnarben mit Zähler und Gesamtwirkung, dann Barbaren-Narben und Startvorteile
    const kv = (l, r, y, col) => {
      text(c, l, cx - 104, y, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
      text(c, r, cx + 104, y, { scale: 1, align: 'right', baseline: 'middle', color: col || '#f4e4c4' });
    };
    // Grundnarben: nur die Gesamtwirkung (der Zähler steht im Pfad) – Name und Wirkung zusammen passen nicht in die Spalte
    let ky = by + 40;
    P.base.forEach((b, i) => {
      const n = Mastery.baseCount(rank, i);
      text(c, n ? scarSum(h, b.id, n) : tr('scar.base.' + b.id + '.name') + ': ' + tr('status.none'), cx - 104, ky, { scale: 1, align: 'left', baseline: 'middle', color: n ? '#f4e4c4' : '#6a6070' });
      ky += 15;
    });
    ky += 4;
    const scars = P.scars.filter((x) => x.rank <= rank).length, perks = MASTERY_PERKS.filter((x) => x.rank <= rank).length;
    kv(tr('mastery.view.scarsN'), fmtInt(scars) + ' / ' + fmtInt(P.scars.length), ky, scars ? '#ffd34a' : '#6a6070'); ky += 15;
    kv(tr('mastery.view.perksN'), fmtInt(perks) + ' / ' + fmtInt(MASTERY_PERKS.length), ky, perks ? '#ffd9a0' : '#6a6070');

    // rechts: Reiter je Barbar, darunter der Pfad
    const lx = px + 300, lw = pw - 300 - 30, ty = py + 76, th = 24;
    drawTabs(c, 'mxHero', HERO_IDS.map((id) => tr('hero.' + id + '.name')), HERO_IDS.indexOf(h), lx, ty, lw, th);
    const path = masteryPath(h), ROWS = MX_VIEW_ROWS, rowH = 26, y0 = ty + th + 26;
    const sel = clamp(v.sel, 0, path.length - 1), top = clamp(v.top, 0, Math.max(0, path.length - ROWS));
    Hits.add('mxList', 0, lx, y0 - 13, lw, ROWS * rowH);
    path.slice(top, top + ROWS).forEach((u, i) => {
      const y = y0 + i * rowH, k = top + i, on = k === sel, got = u.rank <= rank, big = u.kind !== 'base';
      if (on) fill(c, lx, y - 13, lw, rowH - 2, '#3e2014');
      else if (k % 2 === 0) fill(c, lx, y - 13, lw, rowH - 2, '#1e1628');
      if (on) { fill(c, lx, y - 13, lw, 2, '#b07a3a'); fill(c, lx, y + 9, lw, 2, '#b07a3a'); }
      Hits.add('mxPath', i, lx, y - 13, lw, rowH);
      const dim = '#6a6070';
      text(c, tr('mastery.rankShort', { n: fmtInt(u.rank) }), lx + 10, y, { scale: 1, align: 'left', baseline: 'middle', color: got ? mxTier(u.rank).rim : dim });
      boonGem(c, lx + 84, y, got ? (u.kind === 'perk' ? '#ffd9a0' : big ? '#ffd34a' : '#e04a32') : '#3a3040');
      const name = scarName(h, u);
      const col = on ? '#ffd9a0' : !got ? '#8a7f90' : u.kind === 'perk' ? '#ffd9a0' : big ? '#ffd34a' : '#f4e4c4';
      text(c, name, lx + 100, y, { scale: 2, align: 'left', baseline: 'middle', color: col });
      const desc = scarDesc(h, u), rx = lx + lw - 12;
      if (lx + 100 + measure(c, name, 2) + 16 + measure(c, desc, 1) <= rx) text(c, desc, rx, y, { scale: 1, align: 'right', baseline: 'middle', color: got ? (on ? '#ffd34a' : '#c8a070') : dim });
      // Stand: goldene Linie über dem ersten offenen Eintrag
      if (!got && (k === 0 || path[k - 1].rank <= rank)) {
        fill(c, lx, y - 14, lw, 2, HC.gold);
        fill(c, lx - 4, y - 17, 8, 8, INK); fill(c, lx - 2, y - 15, 4, 4, HC.gold);
      }
    });
    // Bildlaufleiste
    if (path.length > ROWS) {
      const sx0 = lx + lw + 6, trackY = y0 - 13, trackH = ROWS * rowH - 4;
      fill(c, sx0, trackY, 6, trackH, '#1a1222');
      const thH = Math.max(16, Math.round(trackH * ROWS / path.length));
      const thY = trackY + Math.round((trackH - thH) * top / (path.length - ROWS));
      fill(c, sx0, thY, 6, thH, '#b07a3a');
      // der eigene Stand als goldener Strich auf der Leiste
      const at = path.findIndex((u) => u.rank > rank);
      if (at >= 0) fill(c, sx0 - 2, trackY + Math.round(trackH * at / path.length), 10, 2, HC.gold);
      if (top > 0) text(c, '▲', sx0 + 3, trackY - 7, { scale: 1, baseline: 'middle', color: '#ffb35a' });
      if (top + ROWS < path.length) text(c, '▼', sx0 + 3, trackY + trackH + 7, { scale: 1, baseline: 'middle', color: '#ffb35a' });
    }
    // Beschreibung der Auswahl: Gesamtwirkung danach (Grundnarbe) bzw. Wirkung, dann errungen oder wie weit noch
    const u = path[sel], got = u.rank <= rank, dyy = y0 + ROWS * rowH - 11, mid = lx + lw / 2;
    fill(c, lx, dyy, lw, 2, '#4a3a50');
    let y = dyy + 20;
    if (u.kind === 'base') {
      text(c, tr('mastery.view.after', { sum: scarSum(h, u.id, u.n) }), mid, y, { scale: 1, color: got ? '#ffd34a' : '#c8a070' }); y += 18;
      y = wrap(c, tr('mastery.perScar', { desc: scarDesc(h, u) }), mid, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    } else y = wrap(c, scarDesc(h, u), mid, y, lw - 30, 16, { scale: 1, color: '#d0c0a8' });
    const haveXp = Mastery.test !== null ? Mastery.xpFor(rank) : Mastery.xp(h);
    const info = got ? tr('mastery.view.reached', { n: fmtInt(u.rank) })
      : tr('mastery.view.open', { n: fmtInt(u.rank), xp: fmtInt(Math.max(0, Mastery.xpFor(u.rank) - haveXp)) });
    text(c, info, mid, y + 4, { scale: 1, color: got ? '#d0a040' : '#9a8fa0' });

    text(c, hint('mastery.view.hint'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'mxLinks', [{ id: 'back', label: hint('mastery.view.back') }], py + ph - 19);
  }

  function drawStats(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const S = Stats.data;
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('stats.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    const lx = px + 30, lw = pw - 60, ty = py + 76, th = 24;
    const sel = clamp(g.statsTab, 0, STATS_TABS.length - 1);
    drawTabs(c, 'statsTab', STATS_TABS.map((tb) => tr('stats.tab.' + tb.id)), sel, lx, ty, lw, th);
    const tab = STATS_TABS[sel], y0 = ty + th + 30;
    const page = tab.pages ? clamp(g.statsPage || 0, 0, tab.pages - 1) : 0;
    if (tab.table === 'boss') drawStatsBosses(c, S, lx, y0, lw, page);
    else if (tab.table === 'foe') drawStatsBestiary(c, S, lx, y0, lw, page);
    else if (tab.table === 'lore') drawStatsLore(c, S, lx, y0, lw, page);
    else if (tab.table === 'fate') drawStatsFate(c, S, lx, y0, lw);
    else if (tab.table === 'hero') drawStatsHeroes(c, S, lx, y0, lw);
    else drawStatsGroups(c, S, tab.groups, lx, y0, lw, 2, tab.rh);
    // Seitenanzeige rechts neben dem Titel: ◀ Seite 2 / 3 ▶ (Pfeile anklickbar)
    if (tab.pages > 1) drawStatsPager(c, page, tab.pages, px + pw - 34, py + 46);

    // Altstand: Summen zählen erst seit dem Update
    if (S.legacy) text(c, tr('stats.since', { date: fmtDate(S.since) }), VIEW_W / 2, py + ph - 58, { scale: 1, color: '#7a6f80' });
    text(c, hint(tab.pages > 1 ? 'stats.pageHint' : 'stats.hint'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'statsLinks', [
      { id: 'export', label: tr('scores.export') },
      { id: 'import', label: tr('scores.import') },
      { id: 'back', label: hint('stats.back') },
    ], py + ph - 19);
  }

  // Blätterleiste der Statistik, rechtsbündig an x: ◀ und ▶ sind Klickflächen (Hits 'statsPage', id prev/next)
  function drawStatsPager(c, page, n, x, y) {
    const label = tr('stats.page', { n: fmtInt(page + 1), of: fmtInt(n) });
    const aw = measure(c, '▶', 2), lw = measure(c, label, 1), gap = 10, h = 22;
    const xNext = x - aw, xLabel = xNext - gap - lw, xPrev = xLabel - gap - aw;
    const arrow = (str, ax, id, i) => {
      const over = mouseIn(ax - 6, y - h / 2, aw + 12, h);
      text(c, str, ax, y, { scale: 2, align: 'left', baseline: 'middle', color: over ? '#ffd9a0' : '#ffb35a' });
      Hits.add('statsPage', i, ax - 6, y - h / 2, aw + 12, h, { id });
    };
    arrow('◀', xPrev, 'prev', 0);
    text(c, label, xLabel, y, { scale: 1, align: 'left', baseline: 'middle', color: '#c8b8a0' });
    arrow('▶', xNext, 'next', 1);
  }

  /* ---------------- Ruhmestaten (js/deeds.js) ----------------
     Reiter je Gruppe, darunter acht Zeilen: Symbol, Rang, Name, Bedingung, rechts Fortschritt bzw. Datum und Beiname.
     Verhüllt (Stufe nicht erreicht), unbekannter Herr (Schattenbild) und Geheimnis (nur der Hinweis) bis zum Erringen. */
  const DEED_COL = { bronze: '#e09a58', silver: '#d8dce8', gold: '#ffd34a' };
  const DEED_DARK = { bronze: '#5a3018', silver: '#3a3e4a', gold: '#6a4a08' };

  // Symbol einer Tat, Mittelpunkt x/y, Kantenlänge etwa size; dim = noch nicht errungen (entsättigt)
  function deedIcon(c, d, how, x, y, size, dim) {
    if (how === 'veiled' || how === 'hidden') { icon(c, 'lock', x, y, 2, ICON_PAL_GREY); return; }
    if (d.icon.startsWith('boss:')) {
      const id = d.icon.slice(5), P = how === 'boss' ? bossPortraitVeiled(id) : bossPortrait(id);
      const k = Math.min(size / P.width, size / P.height);
      c.save();
      c.imageSmoothingEnabled = false;
      if (dim && how !== 'boss') c.globalAlpha *= 0.45;
      c.drawImage(P, snap(x - P.width * k / 2), snap(y - P.height * k / 2), Math.round(P.width * k), Math.round(P.height * k));
      c.restore();
      return;
    }
    const rows = ICONS[d.icon], w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const s = Math.max(1, Math.floor(size / Math.max(w, h)));
    icon(c, d.icon, x, y, s, dim ? ICON_PAL_GREY : ICON_PAL);
  }

  // Rang-Plakette: kleiner Rhombus in der Rangfarbe (gesperrt gedämpft)
  function deedMedal(c, rank, x, y, dim) {
    const col = dim ? DEED_DARK[rank] : DEED_COL[rank];
    fill(c, x - 2, y - 6, 4, 12, INK); fill(c, x - 6, y - 2, 12, 4, INK); fill(c, x - 4, y - 4, 8, 8, INK);
    fill(c, x - 2, y - 4, 4, 8, col); fill(c, x - 4, y - 2, 8, 4, col);
    if (!dim) fill(c, x - 2, y - 4, 2, 2, '#ffffff80');
  }

  // Name einer Tat je Sichtbarkeit
  const deedName = (d, how) => (how === 'boss' ? tr('deeds.unknownLord') : how === 'veiled' || how === 'hidden' ? tr('deeds.hidden') : tr('deed.' + d.id + '.name'));
  const deedDesc = (d, how) => (how === 'boss' ? tr('deeds.unknownLordSub') : how === 'veiled' ? tr('deeds.veiled')
    : how === 'hidden' ? tr('deed.' + d.id + '.hint') : tr('deed.' + d.id + '.desc', deedVars(d)));

  function drawDeeds(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const v = g.deedsView;
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('deeds.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    const lx = px + 30, lw = pw - 60, ty = py + 76, th = 24;
    drawTabs(c, 'deedsTab', deedCats().map((id) => tr('deeds.tab.' + id)), v.tab, lx, ty, lw, th);

    // Kopfzeile: errungen gesamt und je Rang, rechts Beiname und Weg zur Palette Blutgold
    const hy = ty + th + 16;
    let hx = lx + 4;
    hx += text(c, tr('deeds.count', { n: fmtInt(Deeds.shownCount()), of: fmtInt(Deeds.total()) }), hx, hy, { scale: 1, align: 'left', baseline: 'middle', color: '#f4e4c4' }) + 18;
    for (const r of DEED_RANKS) {
      deedMedal(c, r, hx + 6, hy, false);
      hx += 16 + text(c, fmtInt(Deeds.countRank(r)) + ' / ' + fmtInt(Deeds.totalRank(r)), hx + 16, hy, { scale: 1, align: 'left', baseline: 'middle', color: DEED_COL[r] }) + 14;
    }
    const tid = Deeds.title(), gold = Deeds.goldOpen();
    const right = [
      tid ? tr('deeds.titleNow', { name: tr('deed.title.' + tid) }) : tr('deeds.titleNone'),
      gold ? tr('deeds.goldOpen', { name: tr('palette.gold') }) : tr('deeds.goldPal', { name: tr('palette.gold'), n: fmtInt(Deeds.count()), of: fmtInt(DEED_GOLD_PAL) }),
    ].join('  ·  ');
    text(c, right, lx + lw - 4, hy, { scale: 1, align: 'right', baseline: 'middle', color: tid ? '#d8c0ff' : '#9a8fa0' });
    fill(c, lx, hy + 10, lw, 2, '#4a3a50');

    // Liste
    const list = deedsOf(v.tab), RH = 37, y0 = hy + 16, n = list.length;
    const rows = list.slice(v.top, v.top + DEEDS_ROWS);
    Hits.add('deedsList', 0, lx, y0, lw, DEEDS_ROWS * RH);
    const rx = lx + lw - 16;          // rechte Kante der Fortschritts-Spalte (Bildlaufleiste daneben)
    rows.forEach((d, i) => {
      const y = y0 + i * RH, cy = y + RH / 2, sel = v.top + i === v.sel;
      const how = Deeds.shown(d.id), got = Deeds.has(d.id), active = got && tid === d.id;
      if (sel) {
        fill(c, lx, y + 1, lw - 12, RH - 2, '#3e2014');
        fill(c, lx, y + 1, lw - 12, 2, '#b07a3a');
        fill(c, lx, y + RH - 3, lw - 12, 2, '#b07a3a');
      } else if (i % 2 === 0) fill(c, lx, y + 1, lw - 12, RH - 2, '#1e1628');
      if (got) fill(c, lx, y + 1, 3, RH - 2, DEED_COL[d.rank]);   // errungen: Rangstreifen am Rand
      Hits.add('deedsRow', i, lx, y + 1, lw - 12, RH - 2);

      deedIcon(c, d, how, lx + 24, cy, 28, !got);
      deedMedal(c, d.rank, lx + 50, cy, !got);
      const nx = lx + 64;
      const nameCol = !got ? (how === 'open' ? '#b8a898' : '#6a6070') : sel ? '#ffd9a0' : '#f4e4c4';
      const nw = text(c, deedName(d, how), nx, cy - 7, { scale: 2, align: 'left', baseline: 'middle', color: nameCol });
      // Rang in Worten hinter dem Namen
      text(c, tr('deed.rank.' + d.rank), nx + nw + 10, cy - 7, { scale: 1, align: 'left', baseline: 'middle', color: got ? DEED_COL[d.rank] : '#7a6a70' });
      const descCol = how === 'hidden' ? '#b8a0d8' : got ? '#c8b8a0' : '#8a7f90';
      text(c, deedDesc(d, how), nx, cy + 9, { scale: 1, align: 'left', baseline: 'middle', color: descCol });

      // rechts: Datum (errungen) bzw. Fortschrittsbalken (Zähler-Tat)
      if (got) {
        const when = Deeds.isRetro(d.id) ? tr('deeds.retro') : tr('deeds.date', { date: fmtDate(Deeds.date(d.id)) });
        text(c, when, rx, cy - 7, { scale: 1, align: 'right', baseline: 'middle', color: '#a89fae' });
        if (d.title) {
          const lab = tr(active ? 'deeds.titleWorn' : 'deeds.titleGives', { name: tr('deed.title.' + d.id) });
          text(c, lab, rx, cy + 9, { scale: 1, align: 'right', baseline: 'middle', color: active ? '#ffd34a' : '#c8a0e8' });
        }
      } else if (how !== 'veiled' && how !== 'boss' && how !== 'hidden') {
        const pr = Deeds.progress(d.id);
        if (pr && d.bar !== false) {
          const bw = 150, bx = rx - bw, by = cy + 5;
          const lab = d.fmt === 'rank' ? tr('deeds.progressRank', { n: fmtInt(pr.have), of: fmtInt(pr.goal) })
            : tr('deeds.progress', { n: fmtInt(Math.floor(pr.have)), of: fmtInt(pr.goal) });
          text(c, lab, rx, cy - 7, { scale: 1, align: 'right', baseline: 'middle', color: '#c8b8a0' });
          fill(c, bx, by, bw, 8, INK);
          fill(c, bx + 2, by + 2, bw - 4, 4, '#2a2030');
          fill(c, bx + 2, by + 2, snap((bw - 4) * clamp(pr.have / pr.goal, 0, 1)), 4, DEED_COL[d.rank]);
        }
        // Beiname als Lohn (ohne Balken ist rechts Platz dafür)
        else if (d.title) text(c, tr('deeds.titleGives', { name: tr('deed.title.' + d.id) }), rx, cy - 7, { scale: 1, align: 'right', baseline: 'middle', color: '#7a6a8a' });
      }
    });
    // Bildlaufleiste, sobald die Gruppe mehr Zeilen hat als hineinpassen
    if (n > DEEDS_ROWS) {
      const bx = lx + lw - 6, bh = DEEDS_ROWS * RH - 4;
      fill(c, bx, y0 + 2, 4, bh, '#2a2030');
      const kh = Math.max(20, snap(bh * DEEDS_ROWS / n)), ky = snap(y0 + 2 + (bh - kh) * (v.top / (n - DEEDS_ROWS)));
      fill(c, bx, ky, 4, kh, '#ffb45a');
    }

    text(c, hint('deeds.hint'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'deedsLinks', [{ id: 'back', label: hint('deeds.back') }], py + ph - 19);
  }

  // Plakette im Kampf: unter den Vorräten, an der Stelle der Grad-Meldung (die geht vor, js/deeds.js popTick)
  function drawDeedPop(c, g, t, px, ny) {
    const u = g.deedPop, d = DEED[u.id];
    c.save();
    c.globalAlpha *= stepA(Math.min(1, u.t * 2, (DEED_POP_DUR - u.t) * 4));
    const head = tr('deeds.pop'), sub = tr('deed.' + d.id + '.name');
    const hw2 = Math.max(measure(c, head, 2), measure(c, sub, 1));
    hudPlate(c, px - 4, ny - 12, hw2 + 64, 42, { alpha: 0.45, line: DEED_COL[d.rank] });
    deedIcon(c, d, 'open', px + 14, ny + 9, 26, false);
    const flash = DEED_POP_DUR - u.t < 1.2 && Math.floor(t * 8) % 2 === 0;
    text(c, head, px + 36, ny + 2, { scale: 2, align: 'left', baseline: 'middle', color: flash ? '#fff6dc' : DEED_COL[d.rank], glow: '#3a1a08' });
    hudLabel(c, sub, px + 36, ny + 20, { align: 'left', color: HC.text });
    c.restore();
    return ny + 46;
  }

  // Laufende (Game Over, Sieg): „Neue Ruhmestaten: A, B +3“, gekürzt auf maxW
  function deedNewLine(c, maxW) {
    const ids = g.deedNew || [];
    if (!ids.length) return null;
    const names = ids.map((id) => tr('deed.' + id + '.name'));
    for (let k = names.length; k >= 1; k--) {
      const more = names.length - k;
      const str = tr('deeds.new', { list: names.slice(0, k).join(', ') }) + (more ? '  ' + tr('deeds.more', { n: fmtInt(more) }) : '');
      if (k === 1 || measure(c, str, 1) <= maxW) return str;
    }
    return null;
  }

  /* ---------------- Chronik der Versionen (Klick auf die Versions-Plakette) ---------------- */
  // Zeilenliste aus changelog.entries: [Update-Name, Einleitung, [[Version, Titel, [Punkte…]], …]], je Sprache einmal gebaut;
  // groups: Oberkante jeder Update-Überschrift (Sprung mit ←/→, js/menu.js updateChangelog)
  const CL_W = VIEW_W - 100 - 120;                 // Textbreite im Fenster
  let clCache = null;
  function changelogRows(c) {
    const key = Lang.current + (Controls.padView() ? ':pad' : '');   // Tastennamen ({#…}) je Gerät
    if (clCache && clCache.key === key) return clCache;
    const rows = [], groups = [];
    let y = 0, first = true;
    for (const [group, intro, versions] of tr('changelog.entries')) {
      if (rows.length) y += 10;
      groups.push(y);
      rows.push({ kind: 'group', y: y + 14, label: group });
      y += 30;
      const il = wrapLines(c, fillKeys(intro || ''), CL_W - 40, 1);
      rows.push({ kind: 'intro', y: y + 2, lines: il });
      y += il.length * 15 + 12;
      for (const [v, title, items] of versions) {
        const vl = tr('title.version', { v }), vw = measure(c, vl, 2) + 14;
        const tl = wrapLines(c, title, CL_W - vw - (first ? 60 : 0), 2);
        rows.push({ kind: 'version', y: y + 10, label: vl, vw, lines: tl, isNew: first });
        y += 10 + tl.length * 20 - 4;
        for (const it of items || []) {
          const ls = wrapLines(c, fillKeys(it), CL_W - 40, 1);
          rows.push({ kind: 'item', y: y + 8, lines: ls });
          y += ls.length * 15 + 2;
        }
        y += items && items.length ? 10 : 4;
        first = false;
      }
    }
    clCache = { key, rows, groups, h: y };
    return clCache;
  }

  function drawChangelog(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.6)');
    const px = 50, py = 24, pw = VIEW_W - 100, ph = VIEW_H - 48;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('changelog.title'), VIEW_W / 2, py + 46, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 60, 200);

    const cl = changelogRows(c);
    const vx = px + 60, vy = py + 76, vh = ph - 76 - 52;      // sichtbarer Bereich
    g.changelogMax = Math.max(0, cl.h - vh + 8);
    g.changelogGroups = cl.groups;
    g.changelogPage = vh;
    const top = clamp(g.changelogTop || 0, 0, g.changelogMax);
    const oy = snap(vy - top);

    c.save();
    c.beginPath(); c.rect(px + 8, vy, pw - 16, vh); c.clip();
    for (const r of cl.rows) {
      const y = oy + r.y;
      if (y < vy - 60 || y > vy + vh + 40) continue;
      if (r.kind === 'group') {
        const w = measure(c, r.label, 2);
        fill(c, VIEW_W / 2 - w / 2 - 120, y - 1, 100, 2, '#8a2a20');
        fill(c, VIEW_W / 2 + w / 2 + 20, y - 1, 100, 2, '#8a2a20');
        text(c, r.label, VIEW_W / 2, y, { scale: 2, baseline: 'middle', color: FIRE, glow: '#2a0404' });
      } else if (r.kind === 'intro') {
        r.lines.forEach((l, i) => text(c, l, VIEW_W / 2, y + i * 15, { scale: 1, baseline: 'middle', color: '#c8a46a' }));
      } else if (r.kind === 'version') {
        text(c, r.label, vx, y, { scale: 2, align: 'left', baseline: 'middle', color: LOGO, glow: '#2a0404' });
        r.lines.forEach((l, i) => {
          const lw = text(c, l, vx + r.vw, y + i * 20, { scale: 2, align: 'left', baseline: 'middle', color: '#f4e4c4' });
          // jüngste Version: Marke „NEU“ hinter dem Titel
          if (r.isNew && i === r.lines.length - 1 && blink(t, 1.6, 0.8)) {
            text(c, tr('changelog.new'), vx + r.vw + lw + 14, y + i * 20, { scale: 1, align: 'left', baseline: 'middle', color: '#ffd34a', glow: '#5a1a06' });
          }
        });
      } else {
        fill(c, vx + 22, y - 2, 4, 4, '#b0704a');
        r.lines.forEach((l, i) => text(c, l, vx + 34, y + i * 15, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' }));
      }
    }
    c.restore();

    // Bildlaufleiste rechts; ▼ solange unten noch etwas folgt
    if (g.changelogMax > 0) {
      const bx = px + pw - 30, bh = vh - 8;
      fill(c, bx, vy + 4, 4, bh, '#2a2030');
      const kh = Math.max(24, snap(bh * vh / cl.h)), ky = snap(vy + 4 + (bh - kh) * (top / g.changelogMax));
      fill(c, bx, ky, 4, kh, '#ffb45a');
      if (top < g.changelogMax && blink(t, 1.2, 0.7)) text(c, '▼', bx + 2, vy + vh + 8, { scale: 1, baseline: 'middle', color: '#ffb35a' });
    }

    text(c, hint('changelog.hint'), VIEW_W / 2, py + ph - 38, { scale: 1, color: '#c8b8a0' });
    drawLinks(c, 'changelogLinks', [{ id: 'back', label: hint('changelog.back') }], py + ph - 19);
  }

  // Werte in zwei Spalten, gruppiert (wie drawStatusStats, Werte größer); 0 → „–“ grau
  // ncol = Zahl der Spalten (Kampfkunst der Barbaren: eine je Barbar), rh = Zeilenhöhe;
  // Rückgabe: je Spalte die Höhe unter ihrer letzten Gruppe
  function drawStatsGroups(c, S, groups, lx, y0, lw, ncol = 2, rh = 22) {
    const gap = ncol > 2 ? 24 : 40, cw = Math.floor((lw - gap * (ncol - 1)) / ncol), RH = rh;
    const ys = new Array(ncol).fill(y0);
    for (const grp of groups) {
      if (grp.show && !grp.show(S)) continue;   // ganze Gruppe erst unter Bedingung (Endloser Abstieg)
      const x = lx + grp.col * (cw + gap);
      let y = ys[grp.col];
      text(c, tr('stats.group.' + grp.group), x, y, { scale: 1, align: 'left', baseline: 'middle', color: '#ffb35a' });
      fill(c, x, y + 8, cw, 2, '#4a3a50');
      y += 25;
      grp.rows.filter((r) => !r.show || r.show(S)).forEach((r, i) => {   // show: Zeile erst unter Bedingung (wahres Ende)
        const v = r.val(S), txt = statsFmt(r.fmt, v, r), none = txt === tr('status.none');
        if (i % 2 === 0) fill(c, x, y - Math.floor(RH / 2) + 1, cw, RH - 2, '#1e1628');
        text(c, r.label || tr('stats.row.' + r.id), x + 8, y, { scale: 1, align: 'left', baseline: 'middle', color: '#d0c0a8' });
        text(c, txt, x + cw - 8, y, { scale: 2, align: 'right', baseline: 'middle', color: none ? '#6a6070' : '#f4e4c4' });
        y += RH;
      });
      ys[grp.col] = y + 16;
    }
    return ys;
  }

  // Tabellenkopf: [Text, x, Ausrichtung]
  function statsHead(c, cols, y, lx, lw) {
    for (const [key, x, align] of cols) text(c, tr(key), x, y, { scale: 1, align, baseline: 'middle', color: '#9a8fa0' });
    fill(c, lx, y + 8, lw, 2, '#4a3a50');
  }

  const statsNone = (str) => str === tr('status.none');
  const statsVal = (c, str, x, y, sc = 2) => text(c, str, x, y, { scale: sc, align: 'right', baseline: 'middle', color: statsNone(str) ? '#6a6070' : '#f4e4c4' });

  // Bosse: Bildnis, Name, Kämpfe, besiegt, Siegquote, Bestzeit, Niederlagen; nie bekämpfte verpixelt als „???“;
  // darunter die Siege über Baal je Stufe; page = Seite aus STATS_PAGES (alte Reiche, dann je vier Zerbrochene)
  function drawStatsBosses(c, S, lx, y0, lw, page) {
    const cols = { fights: lx + 420, slain: lx + 500, rate: lx + 586, bestTime: lx + 690, deaths: lx + lw - 16 };
    statsHead(c, [['stats.col.boss', lx + 80, 'left'], ...Object.entries(cols).map(([k, x]) => ['stats.col.' + k, x, 'right'])], y0 - 6, lx, lw);
    const ids = STATS_PAGES[page].filter((id) => BOSS_IDS.includes(id)), rowH = 44;
    ids.forEach((id, i) => {
      const b = S.boss[id], seen = b.fights > 0 || b.kills > 0 || b.deaths > 0;
      const y = y0 + 28 + i * rowH;
      if (i % 2 === 0) fill(c, lx, y - rowH / 2 + 2, lw, rowH - 4, '#1e1628');
      // Bildnis auf 38 × 38 eingepasst
      const ps = Math.min(38, rowH - 6), P = seen ? bossPortrait(id) : bossPortraitVeiled(id), k = Math.min(ps / P.width, ps / P.height);
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(P, snap(lx + 40 - P.width * k / 2), snap(y - P.height * k / 2), Math.round(P.width * k), Math.round(P.height * k));
      c.restore();
      // lange Namen (Draugmar, Ulgroth) klein, damit sie die Kampfzahlen nicht überdecken
      const bname = seen ? tr('boss.' + id) : tr('stats.unknown');
      text(c, bname, lx + 80, y, { scale: measure(c, bname, 2) > 300 ? 1 : 2, align: 'left', baseline: 'middle', color: !seen ? '#5a5060' : b.kills ? '#ffd9a0' : '#d0c0a8' });
      const fights = Math.max(b.fights, b.kills + b.deaths);   // Altstände ohne Kampfzähler
      statsVal(c, statsFmt('int', fights), cols.fights, y);
      statsVal(c, statsFmt('int', b.kills), cols.slain, y);
      statsVal(c, fights ? tr('opt.percent', { n: fmtInt(100 * b.kills / fights) }) : tr('status.none'), cols.rate, y);
      statsVal(c, statsFmt('time', b.best), cols.bestTime, y);
      statsVal(c, statsFmt('int', b.deaths), cols.deaths, y);
    });
    // Baal gestürzt je Stufe
    const by = y0 + 28 + Math.max(...STATS_PAGES.map((pg) => pg.filter((id) => BOSS_IDS.includes(id)).length)) * rowH + 4;   // auf jeder Seite gleich hoch
    const parts = S.baal.map((n, i) => tr('diff.' + i) + ' ' + (n ? fmtInt(n) : tr('status.none')));
    text(c, tr('stats.baalTiers', { list: parts.join('  ·  ') }), lx + lw / 2, by, { scale: 1, baseline: 'middle', color: '#c8b8a0' });
  }

  // Bestiarium: je Reich seine vier Gegner – erschlagen, Champions, hat dich getötet; nie begegnete als „???“.
  // page = Seite aus STATS_PAGES, je Spalte höchstens drei Reiche; 'dream' = Baals Traum mit dem Schattenbarbaren (js/shadow.js)
  function drawStatsBestiary(c, S, lx, y0, lw, page) {
    const gap = 40, cw = Math.floor((lw - gap) / 2), RH = 16;
    const blocks = STATS_PAGES[page], split = Math.ceil(blocks.length / 2);
    for (let col = 0; col < 2; col++) {
      const x = lx + col * (cw + gap);
      const cx = { kills: x + cw - 156, champs: x + cw - 82, slew: x + cw - 6 };
      // eine Gegnerzeile: Name (nie begegnet: „???“), erschlagen, Champions, hat dich getötet
      const row = (type, y, i) => {
        const f = S.foe[type], met = f.kills > 0 || f.slew > 0;
        if (i % 2 === 0) fill(c, x, y - Math.floor(RH / 2) + 1, cw, RH - 2, '#1e1628');
        text(c, met ? tr('enemy.' + type) : tr('stats.unknown'), x + 10, y, { scale: 1, align: 'left', baseline: 'middle', color: met ? '#d0c0a8' : '#5a5060' });
        statsVal(c, statsFmt('int', f.kills), cx.kills, y, 1);
        statsVal(c, statsFmt('int', f.champs), cx.champs, y, 1);
        const sl = statsFmt('int', f.slew);
        text(c, sl, cx.slew, y, { scale: 1, align: 'right', baseline: 'middle', color: statsNone(sl) ? '#6a6070' : '#ff8a6a' });
      };
      // Spaltenköpfe
      text(c, tr('stats.col.foe'), x + 6, y0 - 6, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
      for (const [k, cxx] of Object.entries(cx)) text(c, tr('stats.col.' + k), cxx, y0 - 6, { scale: 1, align: 'right', baseline: 'middle', color: '#9a8fa0' });
      fill(c, x, y0 + 2, cw, 2, '#4a3a50');
      let y = y0 + 20;
      for (const id of blocks.slice(col * split, col * split + split)) {
        if (id === 'dream') {
          text(c, tr('stats.dream'), x, y, { scale: 1, align: 'left', baseline: 'middle', color: '#ff6a6a' });
          y += RH;
          row('shadow', y, 0);
          y += RH + 4;
          continue;
        }
        const B = BIOME[id];
        text(c, tr('biome.' + id), x, y, { scale: 1, align: 'left', baseline: 'middle', color: '#ffb35a' });
        y += RH;
        ROLES.forEach((role, i) => { row(B.roster[role], y, i); y += RH; });
        y += 4;
      }
    }
  }

  // Sagen: je Seite ein Reich (links seine Sage und der Herr, rechts die vier Gegner), danach die Barbaren und der Abgrund.
  // Was noch nicht freigeschaltet ist (Lore in js/stats.js), zeigt „???“ bzw. einen verhüllten Satz.
  function drawStatsLore(c, S, lx, y0, lw, page) {
    const id = lorePages()[page], gap = 40, cw = Math.floor((lw - gap) / 2), rx = lx + cw + gap, LH = 15;
    const DIM = '#5a5060', INKY = '#d0c0a8', UNK = tr('stats.unknown');
    const head = (str, x, y, w, color) => { text(c, str, x, y, { scale: 2, align: 'left', baseline: 'middle', color }); fill(c, x, y + 13, w, 2, '#4a3a50'); return y + 30; };
    const name = (str, x, y, color) => { text(c, str, x, y, { scale: 1, align: 'left', baseline: 'middle', color }); return y + LH + 1; };
    const para = (str, x, y, w, color) => wrap(c, str, x, y, w, LH, { scale: 1, align: 'left', baseline: 'middle', color });
    const top = y0 + 2;

    if (id === 'heroes') {
      head(tr('lore.heroes'), lx, top, lw, '#ffb35a');
      HERO_IDS.forEach((h, i) => {
        const x = i % 2 ? rx : lx, seen = Lore.hero(S, h);
        let y = top + 34 + (i >> 1) * 126;
        y = name(seen ? tr('hero.' + h + '.name') + '  ·  ' + tr('hero.' + h + '.epithet') : UNK, x, y, seen ? '#ffd9a0' : DIM);
        para(seen ? tr('lore.hero.' + h) : tr('lore.veiled'), x, y + 2, cw, seen ? INKY : DIM);
      });
      return;
    }
    if (id === 'abyss') {
      const open = Lore.abyss(S, 0);
      let y = head(open ? tr('lore.abyss') : UNK, lx, top, lw, open ? '#ff6a6a' : DIM);
      if (!open) { para(tr('lore.veiled'), lx, y, lw, DIM); return; }
      for (let i = 0; i < LORE_ABYSS.length; i++) {
        const seen = Lore.abyss(S, i);
        y = para(seen ? tr('lore.abyss.' + (i + 1)) : UNK, lx, y, lw, seen ? INKY : DIM) + 12;
      }
      return;
    }

    // Reich: links Sage und Herr
    const seen = Lore.realm(S, id), met = Lore.lord(S, id), won = Lore.boss(S, id);
    let y = head(seen ? tr('biome.' + id) : UNK, lx, top, cw, seen ? '#ffb35a' : DIM);
    y = para(seen ? tr('lore.realm.' + id) : tr('lore.veiled'), lx, y, cw, seen ? INKY : DIM) + 16;
    y = name(tr('lore.lord'), lx, y, '#9a8fa0');
    y = name(met ? tr('boss.' + id) : UNK, lx, y + 2, !met ? DIM : won ? '#ffd9a0' : INKY);
    para(won ? tr('lore.boss.' + id) : tr('lore.lordVeiled'), lx, y + 2, cw, won ? INKY : DIM);
    // rechts die vier Gegner des Reichs
    let ry = head(tr('lore.horde'), rx, top, cw, '#9a8fa0');
    for (const role of ROLES) {
      const type = BIOME[id].roster[role], known = Lore.foe(S, type);
      ry = name(known ? tr('enemy.' + type) : UNK, rx, ry, known ? '#ffd9a0' : DIM);
      if (known) ry = para(tr('lore.foe.' + type), rx, ry + 1, cw, INKY);
      ry += 12;
    }
  }

  // Schicksal: Tode je Abschnitt mit häufigstem Todesort und ärgstem Feind · überstandene Omen je Art
  function drawStatsFate(c, S, lx, y0, lw) {
    const top = statsTop(S.biome), foe = statsTop(S.foe, (f) => f.slew), path = statsTop(S.paths);
    const ys = drawStatsGroups(c, S, [
      { col: 0, group: 'deaths', rows: BIOMES.map((B) => ({ label: tr('biome.' + B.id), val: (D) => D.biome[B.id] })) },
      { col: 1, group: 'omens', rows: Object.keys(WAVE_EVENTS).map((id) => ({ label: tr('event.' + id), val: (D) => D.ev[id] })) },
    ], lx, y0, lw, 2, 17);   // 13 Ereignisse (seit v0.9.4, Blutadel): enger, damit der Pfad darunter über der Fußzeile bleibt
    // Spitzenreiter unter der rechten Spalte (die Tode je Reich füllen die linke)
    const cw = Math.floor((lw - 40) / 2), x = lx + cw + 40;
    let y = ys[1] - 12;   // eng gesetzt: ein zweizeiliger Pfad darf die Altstand-Zeile darunter nicht berühren
    const line = (key, val, col = '#ff8a6a') => {
      text(c, tr(key), x + 8, y, { scale: 1, align: 'left', baseline: 'middle', color: '#9a8fa0' });
      text(c, val || tr('status.none'), x + cw - 8, y, { scale: 1, align: 'right', baseline: 'middle', color: val ? col : '#6a6070' });
      y += 16;
    };
    line('stats.deadliestPlace', top && tr('biome.' + top));
    line('stats.worstFoe', foe && tr('enemy.' + foe));
    line('stats.commonPath', path && '×' + fmtInt(S.paths[path]), '#f4e4c4');
    if (path) drawRealmPath(c, path.split('>'), x + 8, y - 2, cw - 16);
  }

  // Pfad als Reichsnamen in ihren Echo-Farben, mit grauen Pfeilen; passt er nicht in eine Zeile, bricht er vor dem letzten Reich um.
  // align 'center': x ist die Mitte (Ruhmeshalle)
  function drawRealmPath(c, ids, x, y, maxW, align = 'left') {
    const arrow = '  →  ', aw = measure(c, arrow, 1);
    const names = ids.map((id) => tr('biome.' + id)), ws = names.map((n) => measure(c, n, 1));
    const width = (k0, k1) => ws.slice(k0, k1).reduce((a, b) => a + b, 0) + aw * Math.max(0, k1 - k0 - 1);
    const rows = width(0, ids.length) <= maxW || ids.length < 2 ? [[0, ids.length]] : [[0, ids.length - 1], [ids.length - 1, ids.length]];
    rows.forEach(([k0, k1], r) => {
      const w = width(k0, k1) + (r === 0 && rows.length > 1 ? aw : 0);
      let cx = align === 'center' ? snap(x - w / 2) : x;
      const yy = y + r * 14;
      for (let k = k0; k < k1; k++) {
        text(c, names[k], cx, yy, { scale: 1, align: 'left', baseline: 'middle', color: ECHO_COL[ids[k]] || '#d0c0a8' });
        cx += ws[k];
        if (k < ids.length - 1) { text(c, arrow, cx, yy, { scale: 1, align: 'left', baseline: 'middle', color: '#6a6070' }); cx += aw; }
      }
    });
  }

  // Barbaren: Symbol, Name und Beiname, Läufe, Siege, Gegner, Bestpunkte, Spielzeit
  function drawStatsHeroes(c, S, lx, y0, lw) {
    const cols = [['runs', lx + 400], ['wins', lx + 490], ['kills', lx + 580], ['best', lx + 690], ['time', lx + lw - 16]];
    const favX = lx + 216, favW = 126;   // liebstes Reich: mittleres Reich mit den meisten Bossiegen (höchstens zwei Zeilen)
    statsHead(c, [['stats.col.hero', lx + 60, 'left'], ['stats.col.favRealm', favX, 'left'], ...cols.map(([id, x]) => ['stats.col.' + id, x, 'right'])], y0 - 6, lx, lw);
    const rh = HERO_IDS.length > 3 ? 44 : HERO_IDS.length > 2 ? 52 : 64;   // je mehr Barbaren, desto enger – die Kampfkunst braucht darunter Platz
    HERO_IDS.forEach((id, i) => {
      const h = S.hero[id], hk = 'hero.' + id, y = y0 + 44 + i * rh;
      if (i % 2 === 0) fill(c, lx, y - rh / 2 + 4, lw, rh - 8, '#1e1628');
      icon(c, HEROES[id].icon, lx + 28, y, 3);
      text(c, tr(hk + '.name'), lx + 60, y - 8, { scale: 2, align: 'left', baseline: 'middle', color: '#ffd9a0' });
      drawHeroSeals(c, id, lx + 60 + measure(c, tr(hk + '.name'), 2) + 10, y - 13);   // Siegesmal hinter dem Namen
      text(c, tr(hk + '.epithet'), lx + 60, y + 12, { scale: 1, align: 'left', baseline: 'middle', color: '#c8a070' });
      const fav = statsTop(S.heroRealm[id]);
      if (fav) {
        const ls = wrapLines(c, tr('biome.' + fav), favW, 1).slice(0, 2);
        ls.forEach((l, k) => text(c, l, favX, y + (k - (ls.length - 1) / 2) * 13, { scale: 1, align: 'left', baseline: 'middle', color: ECHO_COL[fav] }));
      } else text(c, tr('status.none'), favX, y, { scale: 1, align: 'left', baseline: 'middle', color: '#6a6070' });
      for (const [f, x] of cols) {
        const s = statsFmt(f === 'time' ? 'time' : 'int', h[f]);
        text(c, s, x, y, { scale: 2, align: 'right', baseline: 'middle', color: s === tr('status.none') ? '#6a6070' : '#f4e4c4' });
      }
    });
    // darunter die Eigenheiten der Barbaren, eine Spalte je Barbar
    drawStatsGroups(c, S, STATS_HERO_ARTS, lx, y0 + 44 + HERO_IDS.length * rh - 10, lw, Math.max(...STATS_HERO_ARTS.map((gr) => gr.col)) + 1, 20);
  }

  /* ---------------- WebGL-Schicht (js/gl.js) ----------------
     Welt W → WebGL-Bild, darüber die Deckebene O. glView = null: alles steht wie ohne WebGL schon auf W */
  let glView = null;       // { cv: fertiges WebGL-Bild, tints: [Farbe, …], top: O2 in Gebrauch }
  function clearLayer(B) {
    B.c.setTransform(1, 0, 0, 1, 0, 0);
    B.c.globalAlpha = 1;
    B.c.globalCompositeOperation = 'source-over';
    B.c.clearRect(0, 0, PIX_W, PIX_H);
    return B.c;
  }
  // Farbschleier über allem bisher Gezeichneten (multipliziert). Auf der durchsichtigen Deckebene geht das nicht:
  // dann wird er für composeGl vorgemerkt, und was danach kommt, liegt auf O2. Liefert die Ebene, auf der es weitergeht
  function tint(c, col) {
    if (glView) {
      glView.tints.push(col);
      if (!glView.top) { glView.top = true; clearLayer(O2); }
      return O2.c;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = col;
    c.fillRect(0, 0, PIX_W, PIX_H);
    c.restore();
    return c;
  }
  // WebGL-Bild, Deckebene, Farbschleier und O2 übereinander; c ist deckend und in Bildpixeln
  function composeGl(c, w, h) {
    c.drawImage(glView.cv, 0, 0, w, h);
    c.drawImage(O.cv, 0, 0, w, h);
    c.globalCompositeOperation = 'multiply';
    for (const col of glView.tints) { c.fillStyle = col; c.fillRect(0, 0, w, h); }
    c.globalCompositeOperation = 'source-over';
    if (glView.top) c.drawImage(O2.cv, 0, 0, w, h);
  }

  // Schleier über der Ferne im Bosskampf: 0…1, zieht in gut einer Sekunde auf und nach dem Sieg wieder ab
  const veilS = { k: 0, t: 0 };
  function bossVeilK(g, t) {
    const to = g.boss && !g.boss.dead ? 1 : 0, dt = clamp(t - veilS.t, 0, 0.1);
    veilS.t = t;
    veilS.k = to > veilS.k ? Math.min(to, veilS.k + dt * 0.8) : Math.max(to, veilS.k - dt * 0.8);
    return veilS.k;
  }

  /* ---------------- Hauptzeichnung ---------------- */
  function drawWorld(g, t) {
    let c = W.c;                 // ab der Deckebene mit WebGL ein anderes Canvas
    figUse = Gl.ready();
    if (figUse) clearLayer(F);
    propUse = false;
    const p = g.player;
    const camPx = Math.round(g.cam.x / 2);
    const camX = camPx * 2;
    const shx = g.shake ? Math.round((Math.random() * 2 - 1) * g.shake / 2) : 0;
    const shy = g.shake ? Math.round((Math.random() * 2 - 1) * g.shake * 0.3) : 0;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    // Kulisse des aktiven Abschnitts (Parallax) – ganze Pixel
    const biome = g.biome;
    prepare(biome);
    if (figUse) prepareGl(biome);
    // mit ziehendem Nebel (WebGL, volle Stufe) werden die gemalten Schwaden schwächer
    const lb = Lb[biome], bd = BD[biome], full = figUse && Gfx.level === 'full', fogA = BIOME[biome].fog.alpha * (full ? 2 / 3 : 1);
    c.drawImage(lb.sky.c, 0, 0);
    const by = Math.round(shy * SHAKE.far), my = Math.round(shy * SHAKE.mid), mx = Math.round(shx * SHAKE.mid);
    if (bd.skyFx) {               // Leben am Himmel (Fledermäuse, Krähen, Korona …)
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      bd.skyFx(c, t, 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (hasEvent(g, 'bloodmoon')) drawBloodMoon(c, t, biome);
    drawTierSky(c, g, t);
    // beim Wackeln am Arenarand nie über das Ende der Ebene hinaus
    const layX = (layer, par, sh) => clamp(Math.round(-camX * par / 2) + Math.round(shx * sh), PIX_W - layer.c.width, 0);
    const farX = layX(lb.far, PAR_MOUNT, SHAKE.far), midX = layX(lb.mid, PAR_RUINS, SHAKE.mid);
    c.drawImage(lb.far.c, farX, by);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    // Bosskampf vor einer Kulisse, die dem Boss ähnelt (bossVeil: [Farbe, Deckung]): Die Ferne tritt zurück, solange er lebt
    const veil = bd.bossVeil ? bossVeilK(g, t) : 0;
    if (bd.farFx) bd.farFx(c, t, farX * 2, by * 2, veil);
    if (veil > 0) {
      c.globalAlpha = stepA(veil, 12) * bd.bossVeil[1];
      c.fillStyle = bd.bossVeil[0]; c.fillRect(0, 0, VIEW_W, VIEW_H);
      c.globalAlpha = 1;
    }
    drawFog(c, t, camX, 0.3, GROUND_Y - 120, 0.14 * fogA, 5, lb.fog);
    c.setTransform(1, 0, 0, 1, 0, 0);
    // Boss hinter dem Feld (Ulgroth): die Mittelschicht weicht einer Mode-7-Ebene, an deren Horizont er steht
    const deep = g.boss && g.boss.D.deep ? g.boss : null, deepK = deep ? deepFade(deep) : 0;
    if (deepK < 1) {
      c.globalAlpha = stepA(1 - deepK);
      c.drawImage(lb.mid.c, midX, my);
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      if (bd.midFx) bd.midFx(c, t, midX * 2, my * 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
    }
    if (deep) drawBossDeep(c, deep, t, -camPx + mx, my, deepK);
    drawParticles(c, g, 'back', camX, mx, my);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t, camX, 0.7, GROUND_Y - 50, 0.1 * fogA, 6, lb.fog);
    drawTierBackdrop(c, g, t, camX);   // Kulisse je Stufe: Asche bzw. Traum

    // Spielebene
    worldOX = -camPx + shx; worldOY = shy;
    c.setTransform(1, 0, 0, 1, 0, 0);
    drawFloor(c, lb.ground, camPx, shx, shy);
    if (lb.groundGlow) {          // pulsierender Schein (z. B. Lavarisse)
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = stepA(0.45 + 0.3 * Math.sin(t * 1.7));
      drawFloor(c, lb.groundGlow, camPx, shx, shy);
      c.restore();
    }
    drawMarks(c, g, camPx, shx, shy);
    if (full && (BIOME[biome].heat || shocksNow(g).length)) Gl.back(W.cv);
    wset(c);
    const bossDeep = bossFar(g.boss);      // kommt noch aus der Kulisse: hinter Fackeln und Bühnenbild
    if (bossDeep) inDepth(c, bossDeep, () => drawBoss(c, g, t, false));
    drawTorches(c, t, camX, biome);
    drawPortals(c, g);
    drawGate(c, g, t);
    drawMerchant(c, g, t);
    drawCoins(c, g, t);
    drawAshes(c, g, t);
    drawProps(c, g, t);
    if (figUse) castProps(g, t);
    drawHazards(c, g, t);
    drawQuakeWarn(c, g, t);
    drawAltar(c, g, t);
    drawPincer(c, g, t);
    if (g.boss) { if (bossDeep) BA.back(c, g.boss, t); else drawBoss(c, g, t); wset(c); drawHazards(c, g, t, false, true); wset(c); }
    // wer im Gedränge über seinen Vordermann setzt, wird zuletzt gezeichnet – über ihm
    const inView = (e) => e.x > camX - 150 && e.x < camX + VIEW_W + 150;
    const deepOf = new Map(g.enemies.map((e) => [e, foeFar(e)]));      // wer erst aus der Tiefe kommt, steht hinter allen
    for (const e of g.enemies) if (deepOf.get(e) && inView(e)) inDepth(c, deepOf.get(e), () => drawEnemy(c, e, t));
    for (const e of g.enemies) if (e.state !== 'vault' && !deepOf.get(e) && inView(e)) drawEnemy(c, e, t);
    for (const e of g.enemies) if (e.state === 'vault' && inView(e)) drawEnemy(c, e, t);
    shadow(c, p.x, 22, GROUND_Y - p.y);
    const blinkOff = p.invuln > 0 && !p.dead && Math.floor(t * 18) % 2 === 0;
    if (!blinkOff) drawPlayerSprite(c, p, t);
    // Frost am Barbaren: kalter Schimmer je Stapel, eingefroren ein Eisblock
    if (p.frost && !p.dead) {
      if (p.frost.frozenT > 0) {
        glow(c, L.frostGlow, p.x, p.y - 44, 110, 130, 0.8);
        c.save(); c.globalAlpha *= 0.55;
        box(c, snap(p.x) - 24, snap(p.y) - 86, 48, 86, '#a8dcff');
        c.restore();
        box(c, snap(p.x) - 24, snap(p.y) - 86, 48, 2, '#ffffff'); box(c, snap(p.x) - 24, snap(p.y) - 86, 2, 86, '#e8f6ff');
        box(c, snap(p.x) + 10, snap(p.y) - 70, 2, 30, '#ffffff'); box(c, snap(p.x) - 12, snap(p.y) - 40, 2, 20, '#e8f6ff');
      } else glow(c, L.frostGlow, p.x, p.y - 44, 70 + p.frost.n * 14, 90, 0.25 * p.frost.n);
    }
    if (p.chill && !p.dead) glow(c, L.frostGlow, p.x, p.y - 44, 80, 100, 0.25 + 0.4 * p.chill.k);   // Kälte (Affix Eisig)
    drawPortals(c, g, true);
    drawGate(c, g, t, true);
    drawProjectiles(c, g, t);
    drawAimLines(c, g);
    drawParticles(c, g);
    drawRings(c, g);

    // Deckebene: ab hier liegt alles unberührt über der WebGL-Schicht; ohne sie geht es auf W weiter, mit einfachem Lichtschein
    const frontX = layX(lb.front, PAR_FRONT, SHAKE.front);
    const cv = figUse ? Gl.frame(W.cv, F.cv, propUse ? P.cv : null, k, lightScene(g, t, biome, camPx, shx, frontX)) : null;
    figUse = false;
    if (cv) { glView = { cv, tints: [], top: false }; c = clearLayer(O); }
    else drawLights(c, g, t, biome);
    if (hasEvent(g, 'fog')) {
      drawEventFog(c, g, t, camX, lb);
      wset(c);
      drawHazards(c, g, t, true);     // Ankündigungen bleiben im Nebel sichtbar
      drawQuakeWarn(c, g, t);
      drawProps(c, g, t, true);
      drawAltar(c, g, t);
      drawAshes(c, g, t);
      drawPincer(c, g, t);
      for (const a of g.arrows) if (a.lob) drawLob(c, a, t);
    }
    const tk = terrorK(g);
    if (tk > 0) {     // Albdruck: Ankündigungen und Geschosse bleiben sichtbar
      drawTerror(c, g, tk);
      wset(c);
      drawHazards(c, g, t, true);
      drawQuakeWarn(c, g, t);
      drawProps(c, g, t, true);
      drawAltar(c, g, t);
      drawPincer(c, g, t);
      drawProjectiles(c, g, t);
    }
    if (stormOn(g)) {        // Sandsturm, Schneesturm: Ankündigungen und Geschosse bleiben sichtbar
      drawStorm(c, g, t, camX);
      wset(c);
      drawHazards(c, g, t, true);
      drawQuakeWarn(c, g, t);
      drawProps(c, g, t, true);
      drawProjectiles(c, g, t);
    }
    if (p.blindT > 0 && !p.dead) {   // Blendung (Sonnenlegionär)
      drawGlare(c, g);
      wset(c);
      drawHazards(c, g, t, true);
      drawQuakeWarn(c, g, t);
      drawProjectiles(c, g, t);
    }
    // Ankündigungen und Geschosse liegen mit WebGL immer auf der Deckebene, damit kein Effekt sie verdeckt
    if (glView && !(hasEvent(g, 'fog') || tk > 0 || stormOn(g) || (p.blindT > 0 && !p.dead))) {
      wset(c);
      drawHazards(c, g, t, true);
      drawQuakeWarn(c, g, t);
      drawProps(c, g, t, true);
      drawPincer(c, g, t);
      drawProjectiles(c, g, t);
    }
    if (riftOn(g)) drawRift(c, g, t, camX);   // Zeitriss (Sternenturm): die Welt stockt, ein Riss klafft über der Arena

    // Vordergrund
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t * 1.4, camX, 1.1, GROUND_Y - 10, 0.05 * fogA, 4, lb.fog);
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!glView) c.drawImage(lb.front.c, frontX, 0);      // mit WebGL liegt er schon darunter und öffnet sich
    drawParticles(c, g, 'front', camX, Math.round(shx * SHAKE.front), 0);
    drawDebris(c, g, camX);
    c = drawTierAtmosphere(c, g, t, camX);
    if (hasEvent(g, 'bloodmoon')) {     // rotes Mondlicht über allem
      c = tint(c, '#ffa090');
      c.save();
      c.fillStyle = 'rgba(110,0,0,0.12)';
      c.fillRect(0, 0, PIX_W, PIX_H);
      c.restore();
    }
    drawBossLight(c, g, t);
    c.drawImage(L.vignette.c, 0, 0);
    drawLetterbox(c, g);

    if ((g.state === 'PLAYING' || g.state === 'PAUSED' || g.state === 'STATUS') && p.hp / p.maxHp < 0.3 && !p.dead) {
      c.globalAlpha = Math.floor(t * 2.5) % 2 ? 0.34 : 0.22;
      c.drawImage(L.red.c, 0, 0);
      c.globalAlpha = 1;
    }
    if (g.hurtFlash > 0) {
      c.globalAlpha = stepA(Math.min(1, g.hurtFlash * 1.6));
      c.drawImage(L.red.c, 0, 0);
      c.globalAlpha = 1;
    }
    if (g.boltFlash > 0) {           // Blitzschlag (Aschenacht): fahles Aufblitzen
      c.save();
      c.globalAlpha = stepA(Math.min(0.35, g.boltFlash * 3));
      c.fillStyle = '#dce8ff';
      c.fillRect(0, 0, PIX_W, PIX_H);
      c.restore();
    }
    return { camX, shx, shy };
  }

  /* ---------------- Titelbild ---------------- */
  // Hauptmenü und die Untermenüs, die von dort geöffnet wurden, zeigen die Titel-Szene statt der Arena
  function titleBackdrop(g) {
    switch (g.state) {
      case 'TITLE': return true;
      case 'OPTIONS': return g.optionsFrom === 'TITLE';
      case 'BINDINGS': return bindingsOrigin() === 'TITLE';
      case 'SCORES': return g.scoresFrom === 'TITLE';
      case 'STATS': return true;
      case 'DEEDS': return g.deedsView.from !== 'PAUSED';
      case 'MASTERY': return true;
      case 'DESCENT': return true;
      case 'RESET': return true;
      case 'CONTROLS': return controlsOrigin() === 'TITLE';
      case 'CHANGELOG': return true;
    }
    return false;
  }

  function drawTitleScene(g, t) {
    prepareTitle();
    updateTilt(t);
    const c = W.c;
    let ox = 0, oy = 0;          // Versatz der laufenden Ebene
    const u = () => c.setTransform(0.5, 0, 0, 0.5, ox, oy);
    const layer = (id, dx = 0) => {
      [ox, oy] = tiltOf(id);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(TL[id], ox + dx - TILT.pad, oy - TILT.pad);
    };
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    layer('sky');
    u();

    // Wetterleuchten in der Wolkenbank: kurzes Doppel-Flackern, das Baals Schatten aufscheinen lässt
    const lt = (t + 2.4) % 8.7;
    if (lt < 0.42) {
      const a = lt < 0.06 ? 0.9 : lt < 0.14 ? 0.2 : lt < 0.22 ? 0.6 : 0.15;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = stepA(a);
      box(c, -20, -20, VIEW_W + 40, 270, '#2a0c1c');
      c.restore();
    }
    // Mondschein atmet
    const [mx, my, mr] = TA.MOON;
    glow(c, L.moonGlow, mx, my, mr * 5, mr * 5, 0.5 + 0.2 * Math.sin(t * 1.1));
    // Baals Augen glimmen langsam auf und ab, ab und zu ein Lidschlag
    const ek = 0.55 + 0.45 * Math.sin(t * 0.8);
    if ((t + 1.3) % 6.1 > 0.16) {
      for (const [ex, ey] of TA.EYES) {
        glow(c, L.redAura, ex, ey, 70, 44, 0.35 + 0.4 * ek);
        box(c, ex - 8, ey - 2, 16, 4, ek > 0.5 ? '#ff4a24' : '#c0201a');
        box(c, ex - 2, ey - 2, 6, 2, ek > 0.7 ? '#ffe090' : '#ff8a40');
      }
    }

    // Ferne: Gemäuer mit flackernden Fenstern und glühendem Tor
    layer('far');
    u();
    for (const [x, y, i] of TA.WINDOWS) {
      const f = flick(t * 0.6, i);
      box(c, x, y, 4, 6, f > 0.95 ? '#ffd060' : f > 0.86 ? '#ff7a2a' : '#8a2a10');
    }
    glow(c, L.fireGlow, TA.KEEP_X, TA.KEEP_BASE - 14, 140, 90, 0.6 + 0.25 * Math.sin(t * 2.3));
    drawFog(c, t, 0, 0, TA.KEEP_BASE - 20, 0.12, 5, Lb.ruins.fog);

    // Ruinen-Rahmen (sacht schwankend), Boden mit pulsierender Lava
    layer('mid', Math.round(Math.sin(t * 0.23) * 2));
    layer('ground');
    worldOX = ox; worldOY = oy;   // die Barbaren stehen auf dem Boden
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = stepA(0.45 + 0.3 * Math.sin(t * 1.7));
    c.drawImage(TL.groundGlow, ox - TILT.pad, oy - TILT.pad);
    c.restore();
    u();

    // die Barbaren auf den Felsvorsprüngen, zur Mitte gewandt; der zuletzt gewählte im Fackelschein
    HERO_IDS.forEach((id, i) => {
      const [x, y] = TA.HEROES_AT[i];
      if (id === g.hero) glow(c, L.playerLight, x, y - 50, 300, 300, 0.75 + 0.1 * Math.sin(t * 3));
      pixEllipse(c, x, y + 2, 30, 4, 'rgba(0,0,0,0.55)');
      const fr = Math.floor(t * 1.6 + i * 0.5) % 2 ? 'idle1' : 'idle0';
      drawSpriteAt(c, Sprites.get(HEROES[id].sprite, fr, { flip: x > VIEW_W / 2, pal: Mastery.spritePal(id, false) }), x, y);
    });

    // Glutfunken steigen aus der Lava
    c.save();
    for (let i = 0; i < 36; i++) {
      const p = (t * (0.05 + (i % 7) * 0.012) + i * 0.173) % 1;
      const x = ((i * 137.5) % VIEW_W) + Math.sin(t * 0.7 + i) * 18;
      const y = VIEW_H + 10 - p * 440;
      c.globalAlpha = stepA((1 - p) * 0.9);
      box(c, x, y, i % 4 ? 2 : 4, i % 4 ? 2 : 4, i % 3 ? '#ff8a32' : '#ffd34a');
    }
    c.restore();

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.vignette.c, 0, 0);
    return { camX: 0, shx: 0, shy: 0 };
  }

  /* ---------------- Storybild: Baal auf dem Thron im Höllengemäuer ---------------- */
  // einfarbige Silhouette eines Sprites (nur Compositing, kein Auslesen – läuft per file://)
  const silCache = {};
  function silhouette(type, frame, flip, col) {
    const key = [type, frame, flip, col].join('|');
    if (silCache[key]) return silCache[key];
    const s = Sprites.get(type, frame, { flip });
    if (!s) return null;
    const cv = document.createElement('canvas');
    cv.width = s.cv.width; cv.height = s.cv.height;
    const x = cv.getContext('2d');
    x.drawImage(s.cv, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, cv.width, cv.height);
    return (silCache[key] = { cv, ax: s.ax, ay: s.ay });
  }

  const STORY_PAN = [320, 480], STORY_PAN_DUR = 16;   // Intro: Kameraschwenk zum Thron (Einheiten, s)
  const STORY_THRONE = 960;
  const STORY_SEAT = GROUND_Y - 96;                   // Thron besteigen: Standhöhe auf der Sitzfläche
  // knieende Kultisten vor dem Thron: x, zum Thron gewandt
  const STORY_CULT = [700, 760, 816, 1104, 1160, 1220];
  const smooth = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };

  // Bühne je Art: Kamera, Hitze (Glut der Hölle), Art der Teilchen
  // kind: intro / ash / dream / normal / throne / shatter (Storybilder) oder choice (Schicksalswahl, ENDING)
  function storyStage(kind, page, pt, st) {
    switch (kind) {
      case 'ash': return { cam: lerp(500, 470, smooth(st / 20)), heat: page < 2 ? 0 : page === 2 ? 0.3 : 0.8, motes: 'ash' };
      case 'dream': return { cam: 480, heat: 0.4, motes: 'ember' };
      case 'intro': return { cam: lerp(STORY_PAN[0], STORY_PAN[1], smooth(st / STORY_PAN_DUR)), heat: 1, motes: 'ember' };
      case 'normal': return {
        cam: page === 1 ? lerp(480, 400, smooth(pt / 6)) : page === 2 ? lerp(400, 480, smooth(pt / 3)) : 480,
        heat: page === 2 ? 0.7 : 0.5, motes: 'ash',
      };
      case 'shatter': {
        const cool = page === 0 ? 0 : page === 1 ? smooth((pt - STORY_STRIKE) / 3) : 1;
        return { cam: 480, heat: 1 - cool, motes: page === 2 ? 'dust' : 'ember', shake: page === 1 && pt >= STORY_STRIKE && pt < STORY_STRIKE + 0.45 };
      }
      default: return { cam: 480, heat: 1, motes: kind === 'throne' ? 'gold' : 'ember' };
    }
  }

  // Storybilder: der Barbar in seiner gewählten Palette (Meisterschaft), glow = volle Wut
  const heroSprite = (g, frame, o = {}) => Sprites.get(HEROES[heroId(g.player.hero)].sprite, frame,
    !o.pal || o.pal === 'normal' || o.pal === 'glow' ? { ...o, pal: Mastery.spritePal(g.player.hero, o.pal === 'glow') } : o);

  // Kultisten-Silhouetten mit farbiger Kante zum Thron hin; a(i) = Sichtbarkeit 0…1
  function drawCult(c, rim, a) {
    STORY_CULT.forEach((x, i) => {
      const k = a(i);
      if (k <= 0) return;
      const flip = x > STORY_THRONE;
      drawSpriteDissolve(c, silhouette('cultist', 'stagger', flip, rim), x + (flip ? -2 : 2), GROUND_Y, k);
      drawSpriteDissolve(c, silhouette('cultist', 'stagger', flip, '#160608'), x, GROUND_Y, k);
    });
  }

  function drawStoryScene(g, t, kind) {
    const biome = 'hell';
    prepare(biome);
    const lb = Lb[biome], bd = BD[biome], fogA = BIOME[biome].fog.alpha;
    const s = g.story, page = kind === 'choice' ? 0 : s.page, pt = kind === 'choice' ? g.stateT : s.t;
    const S = storyStage(kind, page, pt, g.stateT);
    const shx = S.shake ? Math.round((Math.random() * 2 - 1) * 4) : 0;
    const camPx = Math.round(S.cam / 2) - shx;
    const camX = camPx * 2;
    // Bild anheben, damit der Boden über dem unteren Kinobalken liegt (Weltpixel)
    const lift = kind === 'choice' ? 0 : Math.max(0, Math.round((GROUND_Y + 24 - storyBarTop(kind)) / 2));
    const c = W.c;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = INK; c.fillRect(0, 0, PIX_W, PIX_H);
    c.drawImage(lb.sky.c, 0, -lift);
    if (bd.skyFx && S.heat > 0.3) {
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      bd.skyFx(c, t, 0, -lift * 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    const farX = Math.round(-camX * PAR_MOUNT / 2), midX = Math.round(-camX * PAR_RUINS / 2);
    c.drawImage(lb.far.c, farX, -lift);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    if (bd.farFx && S.heat > 0.3) bd.farFx(c, t, farX * 2, -lift * 2);
    c.setTransform(0.5, 0, 0, 0.5, 0, -lift);
    drawFog(c, t, camX, 0.3, GROUND_Y - 120, 0.14 * fogA, 5, lb.fog);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(lb.mid.c, midX, -lift);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    if (bd.midFx && S.heat > 0.3) bd.midFx(c, t, midX * 2, -lift * 2);

    worldOX = -camPx; worldOY = -lift;
    c.setTransform(1, 0, 0, 1, 0, 0);
    drawFloor(c, lb.ground, camPx, 0, worldOY);
    if (lb.groundGlow && S.heat > 0) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = stepA((0.45 + 0.3 * Math.sin(t * 1.7)) * S.heat);
      drawFloor(c, lb.groundGlow, camPx, 0, worldOY);
      c.restore();
    }
    wset(c);
    if (S.heat > 0.3) drawTorches(c, t, camX, biome);

    const throne = (broken) => drawSpriteAt(c, Sprites.get('baalthrone', broken ? 'broken' : 'intact'), STORY_THRONE, GROUND_Y);
    const hero = (frame, x, y, o) => drawSpriteAt(c, heroSprite(g, frame, o), x, y);
    const idle = () => (Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0');
    const late = [];   // Baals Traum: erst nach dem Entsättigen zeichnen (behält seine Farbe)

    switch (kind) {
      case 'intro': {
        // Baal auf dem Thron; ab der zweiten Zeile („der rote Mond ist erwacht“) lodert sein Schein auf
        const wake = page >= 1 ? clamp((page - 1 + pt) / 1.2, 0, 1) : 0;
        glow(c, L.redAura, STORY_THRONE, GROUND_Y - 230, 560, 460, 0.2 + 0.45 * wake * (0.85 + 0.15 * Math.sin(t * 2.4)));
        throne(false);
        drawSpriteAt(c, Sprites.get('baal', wake > 0.5 && page >= 1 && page <= 2 ? 'sitCast' : 'sit'), STORY_THRONE, GROUND_Y);
        drawCult(c, '#8a2010', () => 1);
        // ab der vierten Zeile tritt der Barbar ins Bild: Silhouette mit Glutkante zum Thron hin
        if (page >= 3) {
          const a = page > 3 ? 1 : clamp(pt / 1.0, 0, 1);
          const hx = camX + 150, spr = HEROES[heroId(g.player.hero)].sprite;
          drawSpriteDissolve(c, silhouette(spr, 'idle0', false, '#ff6a2a'), hx + 2, GROUND_Y, a);
          drawSpriteDissolve(c, silhouette(spr, 'idle0', false, '#0a0306'), hx, GROUND_Y, a);
        }
        break;
      }

      // Aschenacht: der zerbrochene Thron in grauer Asche; darunter glimmt Glut, ein Herz aus Feuer schlägt,
      // aus der Asche erhebt sich Baal – der Barbar steht davor
      case 'ash': {
        throne(true);
        const ember = page >= 1 ? clamp((page - 1 + pt) / 1.5, 0, 1) : 0;
        const hx = STORY_THRONE, hy = GROUND_Y - 18;
        if (ember > 0 && page < 3) {
          const beat = page === 2 ? (pt / 1.1) % 1 : 0.6;
          const pulse = page === 2 ? Math.pow(Math.max(0, 1 - beat * 3), 2) : 0;
          glow(c, L.fireGlow, hx, hy, 60 + 120 * ember + 80 * pulse, 30 + 50 * ember + 50 * pulse, 0.4 + 0.5 * ember + 0.4 * pulse);
          for (let i = 0; i < 5; i++) box(c, hx - 24 + i * 12, hy + ((i * 7) % 5) - 2, 4, 2, Math.floor(t * 6 + i) % 3 ? '#ff7a2a' : '#ffd34a');
        }
        if (page >= 3) {
          // Baal steigt aus der Asche: erst glühende Silhouette, dann seine Gestalt
          const rise = page > 3 ? 1 : smooth(pt / 2.2);
          glow(c, L.redAura, STORY_THRONE, GROUND_Y - 230, 560, 460, (0.15 + 0.4 * rise) * (0.85 + 0.15 * Math.sin(t * 2.4)));
          const lift = Math.round((1 - rise) * 40);
          drawSpriteDissolve(c, silhouette('baal', 'sit', false, '#ff6a2a'), STORY_THRONE + 2, GROUND_Y + lift, rise);
          drawSpriteDissolve(c, Sprites.get('baal', page > 3 ? 'sitCast' : 'sit', { pal: 'ash' }), STORY_THRONE, GROUND_Y + lift, rise * (page > 3 ? 1 : 0.85));
        }
        hero(idle(), 780, GROUND_Y);
        break;
      }

      // Baals Traum: der Barbar schläft vor dem zerbrochenen Thron, die Reiche treiben als Bruchstücke um ihn,
      // und in der Tiefe wartet sein Schatten
      case 'dream': {
        const beat = tierBeat(g.time), pulse = beat < 0.12 ? 1 : beat < 0.28 ? 0.5 : beat < 0.4 ? 0.85 : Math.max(0, 0.85 * (1 - (beat - 0.4) / 1.6));
        glow(c, L.redAura, STORY_THRONE, GROUND_Y - 200, 520, 420, 0.18 + 0.3 * pulse);
        throne(true);
        hero('dieLie', 860, GROUND_Y);
        // Bruchstücke der Reiche und der Schatten kommen erst nach dem Entsättigen (late) – sie behalten ihre Farbe
        // Bruchstücke der Reiche: zackige Scherben in der Farbe ihres Reichs, schweben um den Thron
        if (page >= 2) late.push(() => {
          const a = page > 2 ? 1 : smooth(pt / 1.5);
          REALM_IDS.forEach((id, i) => {
            const ang = t * 0.25 + (i * Math.PI * 2) / REALM_IDS.length;
            const x = snap(STORY_THRONE + Math.cos(ang) * 300), y = snap(GROUND_Y - 200 + Math.sin(ang) * 80 + Math.sin(t * 1.3 + i) * 8);
            const col = SOUL_COL[id], w = 40 + (i % 3) * 12, flip = i % 2 ? -1 : 1;
            c.save(); c.globalAlpha = stepA(a);
            glow(c, L.soulGlow[id], x, y, 150, 100, 0.9);
            // Scherbe: Reihen, die nach unten schmaler werden und seitlich versetzt sind
            [[w, 0], [w - 10, 4], [w - 22, 10], [w - 34, 14]].forEach(([rw, off], r) => {
              if (rw <= 4) return;
              const rx = x - w / 2 + (flip > 0 ? off : w - rw - off);
              box(c, rx - 2, y - 8 + r * 6, rw + 4, 8, INK);
            });
            [[w, 0], [w - 10, 4], [w - 22, 10], [w - 34, 14]].forEach(([rw, off], r) => {
              if (rw <= 4) return;
              const rx = x - w / 2 + (flip > 0 ? off : w - rw - off);
              box(c, rx, y - 6 + r * 6, rw, 6, r === 0 ? col : r === 1 ? '#3a2a34' : '#22181e');
            });
            box(c, x - w / 2 + 6, y + 2, Math.round(w * 0.3), 2, col);
            c.restore();
          });
        });
        // der Schatten: schwarze Gestalt mit rotem Umriss und glühenden Augen
        if (page >= 3) late.push(() => {
          const a = page > 3 ? 1 : smooth(pt / 1.5), spr = HEROES[heroId(g.player.hero)].sprite, sx = 640;
          for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) drawSpriteDissolve(c, Sprites.get(spr, 'idle0', { pal: 'shadowRim' }), sx + ox, GROUND_Y + oy, a);
          drawSpriteDissolve(c, Sprites.get(spr, 'idle0', { pal: 'shadow' }), sx, GROUND_Y, a);
          if (a > 0.6) {
            glow(c, L.redAura, sx + 8, GROUND_Y - 70, 18, 12, 0.5);
            box(c, sx + 5, GROUND_Y - 70, 2, 2, '#ff3a2a'); box(c, sx + 10, GROUND_Y - 70, 2, 2, '#ff3a2a');
          }
        });
        break;
      }

      // Schicksalswahl: der leere Thron glüht, der Barbar steht davor
      case 'choice':
        glow(c, L.redAura, STORY_THRONE, GROUND_Y - 230, 560, 460, 0.35 + 0.15 * Math.sin(t * 1.6));
        throne(false);
        hero(idle(), 820, GROUND_Y);
        break;

      // Baal ist gefallen: zerbrochener Thron; der Barbar steigt hinauf, dann schlägt in der Asche ein Herz
      case 'normal': {
        throne(true);
        if (page === 0) hero(idle(), 820, GROUND_Y);
        else if (page === 1) {
          const x = 820 - 75 * Math.max(0, pt - 0.6);
          if (pt < 0.6) hero(idle(), 820, GROUND_Y, { flip: true });
          else if (x > camX - 120) hero('run' + (Math.floor(pt * 7) % 6), x, GROUND_Y, { flip: true });
        } else {
          const beat = storyHeart(pt) % 1;
          const pulse = Math.pow(Math.max(0, 1 - beat * 3), 2);
          const hx = STORY_THRONE, hy = GROUND_Y - 18;
          glow(c, L.redAura, hx, hy, 120 + 90 * pulse, 80 + 60 * pulse, 0.3 + 0.6 * pulse);
          // pixeliges Herz, beim Schlag doppelt so groß
          const sz = pulse > 0.4 ? 6 : 4;
          const H = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
          H.forEach((row, yy) => [...row].forEach((ch, xx) => {
            if (ch === '#') box(c, hx + (xx - 3.5) * sz, hy - 10 + yy * sz, sz, sz, yy < 2 && xx < 3 ? '#ff7a5a' : '#c81414');
          }));
        }
        break;
      }

      // Der neue Blutgott: der Barbar besteigt den Thron, die Horden knien nieder, Gold lodert auf
      case 'throne': {
        const flare = page === 2 ? smooth(pt / 1.5) : 0;
        glow(c, L.bountyAura, STORY_THRONE, GROUND_Y - 220, 620, 520, 0.3 + 0.25 * (page >= 1 ? 1 : 0) + 0.3 * flare);
        throne(false);
        if (page === 0) hero(idle(), 820, GROUND_Y);
        else {
          const a = page === 1 ? clamp(pt / 0.8, 0, 1) : 1;
          glow(c, L.aura, STORY_THRONE, STORY_SEAT - 42, 170, 170, 0.6 + 0.2 * Math.sin(t * 3));
          drawSpriteDissolve(c, heroSprite(g, idle(), { pal: 'glow' }), STORY_THRONE, STORY_SEAT, a);
          drawCult(c, '#c8901a', (i) => (page > 1 ? 1 : clamp((pt - 2.2 - i * 0.35) / 0.6, 0, 1)));
        }
        if (flare > 0) {
          c.save();
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = stepA(flare * (0.35 + 0.08 * Math.sin(t * 2)));
          c.fillStyle = '#3a2804';
          c.fillRect(0, 0, PIX_W, PIX_H);
          c.restore();
          wset(c);
        }
        break;
      }

      // Die erste Morgenröte: Hieb, der Thron zerbricht, die Glut erlischt, der Himmel reißt auf
      case 'shatter': {
        const broken = page > 1 || (page === 1 && pt >= STORY_STRIKE);
        glow(c, L.redAura, STORY_THRONE, GROUND_Y - 230, 560, 460, (0.35 + 0.15 * Math.sin(t * 1.6)) * S.heat);
        throne(broken);
        let fr = idle();
        if (page === 1 && pt < STORY_STRIKE + 0.5) fr = pt < STORY_STRIKE - 0.25 ? idle() : pt < STORY_STRIKE ? 'slashWind' : pt < STORY_STRIKE + 0.2 ? 'slashHit' : 'slashFollow';
        hero(fr, 860, GROUND_Y, { pal: page === 1 && pt < STORY_STRIKE + 0.3 ? 'glow' : 'normal' });
        break;
      }
    }

    // Funken, Asche oder Staub
    c.setTransform(0.5, 0, 0, 0.5, 0, -lift);
    c.save();
    for (let i = 0; i < 30; i++) {
      const sp = 0.06 + (i % 5) * 0.014;
      const slow = S.motes === 'ash' || S.motes === 'dust';
      const p = (t * (slow ? sp * 0.5 : sp) + i * 0.211) % 1;
      const x = ((i * 151.3) % VIEW_W) + Math.sin(t * 0.8 + i) * 16;
      const big = i % 4 === 0;
      if (S.motes === 'ash') {                // Asche rieselt herab
        c.globalAlpha = stepA(0.8 - p * 0.4);
        box(c, x, -10 + p * 470, big ? 4 : 2, 2, i % 3 ? '#6a6068' : '#9a9098');
      } else if (S.motes === 'dust') {        // Staub im Morgenlicht
        c.globalAlpha = stepA(0.7 * Math.sin(p * Math.PI));
        box(c, x, 420 - p * 260, 2, 2, i % 3 ? '#ffe0c0' : '#fff4e0');
      } else {
        c.globalAlpha = stepA((1 - p) * 0.9);
        const col = S.motes === 'gold' ? (i % 3 ? '#ffd34a' : '#fff0a8') : (i % 3 ? '#ff8a32' : '#ffd34a');
        box(c, x, VIEW_H - p * 460, big ? 4 : 2, big ? 4 : 2, col);
      }
    }
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(lb.front.c, Math.round(-camX * PAR_FRONT / 2), -lift);

    // Aschenacht: das Bild ist ausgeblichen, nur die Glut behält ihre Farbe (vorn gezeichnet ist sie schon)
    if (kind === 'ash' || kind === 'dream') {
      c.save();
      c.globalCompositeOperation = 'saturation';
      c.globalAlpha = stepA(kind === 'ash' ? (page >= 3 ? 0.5 : 0.8) : 0.6);
      c.fillStyle = '#808080'; c.fillRect(0, 0, PIX_W, PIX_H);
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = 1;
      c.fillStyle = kind === 'ash' ? '#c8c4d0' : '#d098a8';
      c.fillRect(0, 0, PIX_W, PIX_H);
      c.restore();
      wset(c);
      for (const f of late) f();
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    // Zerschlagen: Blitz des Hiebs, dann kühlt das Bild ab und die Morgenröte bricht herein
    if (kind === 'shatter') {
      if (page === 1 && pt >= STORY_STRIKE && pt < STORY_STRIKE + 0.35) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = stepA(1 - (pt - STORY_STRIKE) / 0.35);
        c.fillStyle = '#fff0d0'; c.fillRect(0, 0, PIX_W, PIX_H);
        c.restore();
      }
      if (S.heat < 1) {                       // Höllenglut erlischt: Rot weicht kaltem Grau
        c.save();
        c.globalCompositeOperation = 'multiply';
        c.globalAlpha = stepA((1 - S.heat) * 0.85);
        c.fillStyle = '#6a7098'; c.fillRect(0, 0, PIX_W, PIX_H);
        c.restore();
      }
      const dawn = page === 2 ? smooth(pt / 3) : page === 1 ? 0.25 * smooth((pt - STORY_STRIKE - 2.5) / 2) : 0;
      if (dawn > 0) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        // warmer Verlauf von oben, in vier Stufen
        ['#8a4428', '#6a3420', '#4a2618', '#301a12', '#1c100c'].forEach((col, i) => {
          c.globalAlpha = stepA(dawn);
          c.fillStyle = col;
          c.fillRect(0, i * 30, PIX_W, 30);
        });
        // schräge Lichtstrahlen
        c.globalAlpha = stepA(dawn * 0.6);
        c.fillStyle = '#6a4428';
        for (const [x0, wd] of [[90, 14], [170, 8], [260, 18], [350, 10]]) {
          for (let y = 0; y < 200; y += 2) c.fillRect(Math.round(x0 - y * 0.45), y, wd, 2);
        }
        c.restore();
      }
    }
    c.drawImage(L.vignette.c, 0, 0);
    return { camX, shx: 0, shy: 0 };
  }

  // Zeile so umbrechen, dass sich beim Schreiben nichts verschiebt
  function storyWrap(c, str, maxW, scale) {
    const out = [];
    let cur = '';
    for (const w of str.split(' ')) {
      const nx = cur ? cur + ' ' + w : w;
      if (cur && measure(c, nx, scale) > maxW) { out.push(cur); cur = w; } else cur = nx;
    }
    if (cur) out.push(cur);
    return out;
  }

  const STORY_TOP = 56, STORY_LH = 26;      // oberer Kinobalken, Zeilenabstand (Einheiten)
  const STORY_ROW_W = VIEW_W - 120;
  // Oberkante des unteren Kinobalkens: drawStory merkt sie sich (mit Zeilenumbruch),
  // bis dahin aus der Zeilenzahl geschätzt
  const storyBots = {};
  const storyBotOf = (rows) => snap(VIEW_H - 60 - rows * STORY_LH);
  function storyBarTop(kind) {
    const key = kind + '|' + Lang.current;
    return storyBots[key] || storyBotOf(Math.max(...storyPages(kind).map((pg) => pg.length)));
  }

  function drawStory(c, g, t) {
    const s = g.story, st = g.stateT, kind = s.kind;
    const pages = storyPages(kind), last = s.page >= pages.length - 1;
    // Zeilen jeder Seite umbrochen; der untere Balken richtet sich nach der längsten Seite
    const wrapped = pages.map((pg) => pg.map((ln) => storyWrap(c, ln, STORY_ROW_W, 2)));
    const maxRows = Math.max(...wrapped.map((pg) => pg.reduce((n, r) => n + r.length, 0)));
    const bot = storyBotOf(maxRows);
    storyBots[kind + '|' + Lang.current] = bot;
    const pal = kind === 'throne' ? GOLDEN : kind === 'shatter' ? DAWN : LOGO;

    // Kinobalken schieben sich herein
    const k = easeOut(clamp(st / 0.5, 0, 1));
    fill(c, 0, 0, VIEW_W, snap(STORY_TOP * k), INK);
    fill(c, 0, snap(VIEW_H - (VIEW_H - bot) * k), VIEW_W, VIEW_H, INK);
    fill(c, 0, snap(STORY_TOP * k), VIEW_W, 2, '#3a0c0c');
    fill(c, 0, snap(VIEW_H - (VIEW_H - bot) * k) - 2, VIEW_W, 2, '#3a0c0c');

    c.save();
    c.globalAlpha = stepA((st - 0.4) / 0.5);
    const title = kind === 'intro' ? 'story.title' : kind === 'normal' ? 'credits.title'
      : kind === 'ash' || kind === 'dream' ? 'story.' + kind + '.title' : 'ending.' + kind + '.title';
    text(c, tr(title), VIEW_W / 2, 38, { scale: 3, color: pal, glow: '#2a0204' });

    // aktuelle Seite, Zeichen für Zeichen über alle Zeilen (Zählung wie storyChars in js/game.js)
    const rows = [];
    wrapped[s.page].forEach((ln) => ln.forEach((r) => rows.push(r)));
    let left = Math.floor(s.t / STORY_CHAR);
    const y0 = snap(bot + 30 + (maxRows - rows.length) * STORY_LH / 2);
    // die letzte Seite in Glut
    const col = last ? (kind === 'throne' ? '#ffe070' : kind === 'shatter' ? '#ffd0a8' : '#ffd34a') : '#e8d8bc';
    rows.forEach((r, i) => {
      const chars = [...r];
      const shown = chars.slice(0, Math.max(0, left)).join('');
      left -= chars.length + 1;
      if (!shown) return;
      const x0 = snap(VIEW_W / 2 - measure(c, r, 2) / 2);
      text(c, shown, x0, y0 + i * STORY_LH, { scale: 2, align: 'left', baseline: 'middle', color: col, glow: last ? '#5a1a06' : null });
    });
    // fertig geschrieben: Zeiger blinkt
    const done = s.t >= storyChars(pages[s.page]) * STORY_CHAR;
    if (done && blink(t, 1.6, 0.6)) text(c, '▼', VIEW_W - 40, y0 + (rows.length - 1) * STORY_LH, { scale: 2, baseline: 'middle', color: '#ffb35a' });
    // Fortschritt: eine Raute je Seite (rechts im oberen Balken)
    const n = pages.length;
    for (let i = 0; i < n; i++) {
      const x = snap(VIEW_W - 40 - (n - 1 - i) * 16);
      fill(c, x - 2, 26, 6, 6, i < s.page ? '#8a2a20' : i === s.page ? '#ffb35a' : '#2a2030');
    }
    text(c, hint('story.hint'), VIEW_W / 2, VIEW_H - 14, { scale: 1, color: '#6a6070' });
    c.restore();
    Hits.add('story', 0, 0, 0, VIEW_W, VIEW_H);
  }

  /* Vorladen (js/loader.js): alles backen, was sonst beim ersten Gebrauch mitten im Lauf entstünde. Kleine Schritte,
     damit der Ladebildschirm weiterläuft; liefert einer true, ist er noch nicht fertig und kommt gleich wieder dran */
  function warmSteps(g) {
    const useGl = Gfx.level !== 'classic';
    const steps = [() => { if (useGl) Gl.warm(); }, () => { if (useGl) Gl.warm(); },   // Kontext, dann übersetzt der Treiber nebenher
      BD.ruins.warm, () => { if (!L) bake(); }, prepareTitle, () => { IntroArt.get(); }, needDark, needGlare, needBloodFog,
      () => needStorm('snow'), () => needStorm('sand')];
    for (const id of Object.keys(BD)) {
      if (BD[id].warm) steps.push(BD[id].warm);
      steps.push(() => prepare(id));
    }
    steps.push(BA.warm, () => { if (!eggPics) bakeEgg(); });
    for (const id of BOSS_IDS) steps.push(() => { auraGlow(id); });
    steps.push(() => useGl && Gl.warm());
    for (const id of Object.keys(BD)) steps.push(() => { if (Gl.ready()) prepareGl(id); });
    // Titel und Arena einmal unsichtbar zeichnen: Dabei übersetzt der Grafiktreiber die Shader erst wirklich
    steps.push(() => { drawTitleScene(g, 0); }, () => { drawWorld(g, 0); glView = null; }, () => Sprites.check());
    return steps;
  }

  function draw(g, screen) {
    if (!L) bake();
    const t = g.time;

    // Startbildschirm und Studio-Intro: nur Schwarz und Logos, keine Welt
    if (g.state === 'WAKE' || g.state === 'INTRO') {
      screen.setTransform(1, 0, 0, 1, 0, 0);
      screen.globalAlpha = 1;
      screen.globalCompositeOperation = 'source-over';
      screen.imageSmoothingEnabled = false;
      screen.fillStyle = '#000';
      screen.fillRect(0, 0, screen.canvas.width, screen.canvas.height);
      screen.setTransform(k / 2, 0, 0, k / 2, 0, 0);
      Hits.clear();
      if (g.state === 'WAKE') drawWake(screen, g, t);
      else drawIntro(screen, g, t);
      drawCrt(screen, g);
      return;
    }

    glView = null;               // setzt drawWorld, wenn die WebGL-Schicht läuft
    const view = titleBackdrop(g) ? drawTitleScene(g, t)
      : g.state === 'STORY' ? drawStoryScene(g, t, g.story.kind)
      : g.state === 'ENDING' ? drawStoryScene(g, t, 'choice')
      : drawWorld(g, t);

    // Welt → Bildschirm (ganzzahlig vergrößert, ggf. Mosaik)
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.globalAlpha = 1;
    screen.globalCompositeOperation = 'source-over';
    screen.imageSmoothingEnabled = false;
    const mq = g.mosaicT > 0 ? g.mosaicT / MOSAIC_DUR : 0;
    const blk = Math.round(1 + 11 * mq * mq);
    if (blk > 1) {
      if (glView) {              // das Mosaik nimmt das fertige Bild: in Weltpixeln auf W zusammensetzen
        W.c.setTransform(1, 0, 0, 1, 0, 0);
        composeGl(W.c, PIX_W, PIX_H);
      }
      const mw = PIX_W / blk, mh = PIX_H / blk;
      M.c.imageSmoothingEnabled = false;
      M.c.clearRect(0, 0, PIX_W, PIX_H);
      M.c.drawImage(W.cv, 0, 0, PIX_W, PIX_H, 0, 0, mw, mh);
      screen.drawImage(M.cv, 0, 0, mw, mh, 0, 0, PIX_W * k, PIX_H * k);
    } else if (glView) composeGl(screen, PIX_W * k, PIX_H * k);
    else screen.drawImage(W.cv, 0, 0, PIX_W * k, PIX_H * k);

    // UI-Ebene in 960er-Einheiten
    const u = k / 2;
    screen.setTransform(u, 0, 0, u, 0, 0);

    // weltbezogene Anzeigen (mit Kamera)
    screen.save();
    screen.translate(-view.camX + view.shx * 2, view.shy * 2);
    for (const e of g.enemies) drawEnemyOverlay(screen, e, t, g);
    if (g.altar && !g.altar.used && !(g.altar.sinkT > 0)) text(screen, tr('hud.altar'), g.altar.x, GROUND_Y - 74, { scale: 1, color: '#ff7a6a', glow: INK });
    // Arena-Objekte: zu Wellenbeginn steht kurz ihr Name über ihnen
    if (g.propLabelT > 0 && g.props.length) {
      screen.save();
      screen.globalAlpha = stepA(Math.min(1, g.propLabelT / 0.6));
      for (const o of g.props) {
        if ((o.id === 'column' && o.state !== 'stand') || propRise(o) < 0.6) continue;   // erst, wenn es aus dem Boden ist
        // am Bildrand ganz sichtbar halten wie die Fließtexte
        const pn = tr('prop.' + o.id), phw = measure(screen, pn, 1) / 2 + 10;
        text(screen, pn, clamp(o.x, view.camX + phw, view.camX + VIEW_W - phw), GROUND_Y - (o.id === 'column' ? 186 : o.id === 'bell' ? 128 : o.id === 'pyre' ? 104 : o.id === 'catapult' ? 138 : o.id === 'keg' || o.id === 'egg' ? 58 : o.id === 'bones' ? 62 : 46), { scale: 1, color: '#ffd9a0', glow: INK });
      }
      screen.restore();
    }
    drawBossOverlay(screen, g, t);
    // Händler und Tor: Aufforderung direkt davor; unter dem Mauszeiger leuchten sie und nennen den Klick
    const live = g.state === 'PLAYING' && !g.player.dead;
    const overM = live && g.sectionMouse && Hits.at('merchant'), overG = live && g.sectionMouse && Hits.at('gate');
    const prompt = { scale: 2, color: '#ffd9a0', glow: '#7a2a08' };
    if (overM && g.merchant) glow(screen, L.lanternGlow, g.merchant.x, GROUND_Y - 60, 220, 220, 0.55 + 0.15 * Math.sin(t * 6));
    if (live && g.merchant && merchantNear()) {
      const key = keyCaps(screen, ['interact'])[0];
      if (overM || blink(t, 1.6, 0.8)) text(screen, tr(overM ? 'shop.promptMouse' : 'shop.prompt', { key }), g.merchant.x, GROUND_Y - 132, prompt);
    } else if (overM) text(screen, tr('shop.promptMouse'), g.merchant.x, GROUND_Y - 132, prompt);
    // Tore: Plakette (Reich und Boss) immer lesbar, Aufforderung nur direkt davor bzw. unter dem Mauszeiger
    if ((g.state === 'PLAYING' || g.state === 'PAUSED' || g.state === 'STATUS') && g.gate && g.gate.state !== 'enter') {
      const G = g.gate, near = live ? gateNear() : -1;
      G.list.forEach((o, i) => {
        const over = overG && overG.i === i;
        if (over) glow(screen, L.lanternGlow, o.x, GROUND_Y - 84, 260, 300, 0.45 + 0.15 * Math.sin(t * 6));
        const py = drawPlaque(screen, g, t, o, over || near === i);
        if (over) text(screen, tr('gate.promptMouse'), o.x, py, prompt);
        else if (near === i && blink(t, 1.6, 0.8)) text(screen, tr('gate.prompt', { key: keyCaps(screen, ['interact'])[0] }), o.x, py, prompt);
      });
      // Knochenwürfel: neue Portale (einmal je Händler)
      if (G.state === 'idle' && g.player.dice > 0 && gateRerollable()) {
        const mx = (G.list[0].x + G.list[1].x) / 2;
        text(screen, tr('gate.reroll', { n: fmtInt(g.player.dice) }), mx, GROUND_Y + 30, { scale: 1, color: '#e8e0c8', glow: '#2a0a2a' });
      }
    }
    drawTexts(screen, g);
    drawBark(screen, g);
    if (Dev.hitbox && !titleBackdrop(g) && g.state !== 'STORY' && g.state !== 'ENDING') drawHitboxes(screen, g);
    screen.restore();

    Hits.clear();             // anklickbare Flächen werden mit jedem Bild neu eingetragen
    hudBossY = null;          // setzt drawBossBar, falls die Bossleiste in diesem Bild steht
    // Abschnittsende: Händler und Tor in der Arena anklickbar (Bildschirmkoordinaten)
    if (g.state === 'PLAYING' && g.gate) {
      const cx = view.camX - view.shx * 2;
      if (g.merchant && g.merchant.state === 'idle') Hits.add('merchant', 0, g.merchant.x - cx - 42, GROUND_Y - 128, 84, 134);
      if (g.gate.state === 'idle') g.gate.list.forEach((o, i) => Hits.add('gate', i, o.x - cx - 52, GROUND_Y - 176, 104, 182));
    }
    const fromPause = g.optionsFrom === 'PAUSED';
    switch (g.state) {
      case 'TITLE': drawTitle(screen, g, t); break;
      case 'SELECT': drawSelect(screen, g, t); break;
      case 'HEROINFO': drawHeroInfo(screen, g, t); break;
      case 'GUISE': drawGuise(screen, g, t); break;
      case 'TIER': drawTier(screen, g, t); break;
      case 'DESCENT': drawDescent(screen, g, t); break;
      case 'STORY': drawStory(screen, g, t); break;
      case 'CONTROLS':
        if (controlsOrigin() === 'PAUSED') drawHUD(screen, g, t);
        drawControls(screen, g, t);
        break;
      case 'OPTIONS':
        if (fromPause) drawHUD(screen, g, t);
        drawOptions(screen, g, t);
        break;
      case 'RESET': drawReset(screen, g, t); break;
      case 'PLAYING':
        drawHUD(screen, g, t);
        if (g.banners.length) drawBanner(screen, g.banners[0], g, t);
        drawStrip(screen, VIEW_H - 24, g.showHelp ? 1 : clamp(g.hintT, 0, 1));
        break;
      case 'PAUSED':
        drawHUD(screen, g, t);
        drawPause(screen, g, t);
        break;
      case 'STATUS':
        drawHUD(screen, g, t);
        drawStatus(screen, g, t);
        break;
      case 'DEV':
        drawHUD(screen, g, t);
        drawDev(screen, g, t);
        break;
      case 'BOON':
        drawHUD(screen, g, t);
        drawBoon(screen, g, t);
        break;
      case 'WAGER':
        drawHUD(screen, g, t);
        drawWager(screen, g, t);
        break;
      case 'VOW':
        drawHUD(screen, g, t);
        drawVow(screen, g, t);
        break;
      case 'SHOP':
        drawShop(screen, g, t);
        break;
      case 'GAME_OVER':
        drawGameOver(screen, g, t);
        break;
      case 'CREDITS':
        drawCredits(screen, g, t);
        break;
      case 'ENDING':
        drawEnding(screen, g, t);
        break;
      case 'VICTORY':
        drawVictory(screen, g, t);
        break;
      case 'SCORES':
        drawScores(screen, g, t);
        break;
      case 'STATS':
        drawStats(screen, g, t);
        break;
      case 'DEEDS':
        if (g.deedsView.from === 'PAUSED') drawHUD(screen, g, t);
        drawDeeds(screen, g, t);
        break;
      case 'MASTERY':
        drawMasteryView(screen, g, t);
        break;
      case 'CHANGELOG':
        drawChangelog(screen, g, t);
        break;
      case 'BINDINGS':
        if (bindingsOrigin() === 'PAUSED') drawHUD(screen, g, t);
        drawBindings(screen, g, t);
        break;
    }

    if (g.toast) {
      screen.save(); screen.globalAlpha = stepA(g.toast.t * 2);
      // rechts unten auf einer Plakette: über der Tastenleiste bzw. über Bossleiste und Taktik-Hinweis
      const stripOn = g.state === 'PLAYING' && (g.showHelp || g.hintT > 0);
      const ty = hudBossY != null ? hudBossY - 14 : stripOn ? VIEW_H - 62 : VIEW_H - 22;
      hudNote(screen, g.toast.text, VIEW_W - 24, ty, { align: 'right' });
      screen.restore();
    }

    // Developer-Modus: Bilder je Sekunde oben rechts über allem
    if (Dev.fps) text(screen, tr('dev.fpsShow', { n: fmtInt(Dev.fpsVal) }), VIEW_W - 12, 12, { scale: 1, align: 'right', color: '#7ad0c8' });

    drawCrt(screen, g);
  }

  // Röhren-Filter: Scanlines + Randabdunklung
  function drawCrt(screen, g) {
    if (g.crt && crt) {
      screen.setTransform(1, 0, 0, 1, 0, 0);
      const cw = PIX_W * k, ch = PIX_H * k;
      screen.fillStyle = screen.createPattern(crt.pat, 'repeat');
      screen.fillRect(0, 0, cw, ch);
      if (!crt.vig || crt.vigW !== cw) {
        const gr = screen.createRadialGradient(cw / 2, ch / 2, ch * 0.45, cw / 2, ch / 2, ch * 1.05);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(1, 'rgba(0,0,0,0.42)');
        crt.vig = gr; crt.vigW = cw;
      }
      screen.fillStyle = crt.vig;
      screen.fillRect(0, 0, cw, ch);
    }
  }

  return { setScale, draw, prepare, warmSteps, MOSAIC_DUR };
})();
