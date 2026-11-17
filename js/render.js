'use strict';

/* =========================================================
   Grafik im 16-Bit-Stil: prozedurale Kulisse, Figuren, Licht,
   HUD & Screens. Keine Bilddateien – alles wird gezeichnet.

   Zwei Auflösungen:
   - Welt-Puffer 480×270 (ein Weltpixel = 2 Einheiten des
     960×540-Spielraums), pixelscharf hochskaliert.
   - UI-Ebene direkt auf dem Bildschirm in 960er-Einheiten mit
     eingebauter Pixelschrift (js/pixelfont.js).
   Figuren sind handgezeichnete Pixel-Sprites (js/sprites.js),
   gebacken beim Start. Leuchteffekte (Schwertspur, Wirbel,
   Block, Auren) werden additiv darübergelegt.
   ========================================================= */

const TORCH_X = [190, 650, 1270, 1730];
const PIX_W = VIEW_W / 2, PIX_H = VIEW_H / 2;     // 480×270

const Render = (() => {
  let k = 2;        // Gerätepixel pro Weltpixel (ganzzahlig, ≥ 2)
  let L = null;     // vorgerenderte Ebenen

  const PAR_MOUNT = 0.15, PAR_RUINS = 0.45, PAR_FRONT = 1.25;
  const MW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_MOUNT + 4);
  const RW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_RUINS + 4);
  const BW = Math.ceil(ARENA_W * PAR_FRONT + VIEW_W + 200);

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
  function bakeSky(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y, bands([
      [0, '#07060c'], [0.5, '#141020'], [0.82, '#26131f'], [1, '#3a141a'],
    ], 9));

    const r = mulberry32(5);
    const STAR = ['#4a4462', '#7a7498', '#b8b0e0', '#e8e2ff'];
    for (let i = 0; i < 90; i++) {
      const b = r(), x = snap(r() * w), y = snap(r() * h * 0.55);
      c.fillStyle = STAR[Math.min(3, Math.floor(b * 4))];
      c.fillRect(x, y, 2, 2);
      if (b > 0.93) {          // helle Sterne als kleines Kreuz
        c.fillStyle = STAR[1];
        c.fillRect(x - 2, y, 2, 2); c.fillRect(x + 2, y, 2, 2); c.fillRect(x, y - 2, 2, 2); c.fillRect(x, y + 2, 2, 2);
      }
    }

    // blutroter Mond: Schein und Scheibe in Farbstufen
    const mx = 736, my = 112;
    dither(c, mx - 220, my - 220, 440, 440, (x, y) => Math.hypot(x - mx, y - my) / 210, bands([
      [0, '#be281e', 0.5], [0.3, '#a01a1c', 0.25], [0.6, '#8c1419', 0.1], [1, '#780a14', 0],
    ], 6));
    const DISC = bands([[0, '#ffa078'], [0.35, '#e05a40'], [0.7, '#b0261c'], [1, '#5a0c10']], 6);
    dither(c, mx - 48, my - 48, 96, 96, (x, y) => {
      if (Math.hypot(x - mx, y - my) > 46) return null;
      return Math.hypot(x - (mx - 14), y - (my - 16)) / 70;
    }, DISC);
    c.fillStyle = '#7a1418';
    [[-14, -8, 9], [12, 10, 7], [6, -18, 5], [-6, 16, 6]].forEach(([dx, dy, r2]) => pixEllipse(c, mx + dx, my + dy, r2, r2 * 0.8, '#8a1a1a'));
    // Wolkenbänder vor dem Mond (flach, wie Hintergrund-Kacheln)
    const cloud = (x, y, len, col) => {
      for (let i = 0; i < 3; i++) box(c, x + i * 14, y + i * 4 - 4, len - i * 28, 4, col);
      box(c, x - 10, y + 8, len + 20, 4, col);
    };
    cloud(mx - 130, my + 14, 200, '#0b0911');
    cloud(mx - 10, my - 10, 150, '#0b0911');
    cloud(mx - 270, my + 40, 300, '#100c18');
    cloud(40, 146, 360, '#100c18');
  }

  function ridgeFn(base, a1, a2, a3, seed) {
    const r = mulberry32(seed);
    const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    return (x) => base + Math.sin(x * 0.004 + p1) * a1 + Math.sin(x * 0.013 + p2) * a2 + Math.sin(x * 0.041 + p3) * a3;
  }
  // Bergkamm spaltenweise (pixelgenau) mit heller Mondkante
  function fillRidge(c, w, h, fn, color, rim) {
    for (let x = 0; x < w; x += 2) {
      const top = snap(fn(x));
      c.fillStyle = color; c.fillRect(x, top, 2, h - top);
      if (rim) { c.fillStyle = rim; c.fillRect(x, top, 2, 2); }
    }
  }

  function bakeMountains(c, w, h) {
    const far = ridgeFn(300, 48, 22, 6, 3);
    // ferne Burg auf dem Kamm
    const cx = snap(w * 0.58), by = snap(far(cx) + 14);
    const towers = [[-34, 52, 12], [-16, 86, 16], [4, 64, 13], [20, 44, 10]];
    towers.forEach(([dx, th, tw]) => {
      box(c, cx + dx, by - th, tw, th, '#150f1d');
      for (let s = 0; s < tw + 6; s += 2) {           // Spitzdach in Stufen
        const hh = snap((1 - Math.abs(s - (tw + 6) / 2) / ((tw + 6) / 2)) * tw * 1.4);
        box(c, cx + dx - 3 + s, by - th - hh, 2, hh, '#150f1d');
      }
    });
    box(c, cx - 36, by - 30, 70, 30, '#150f1d');
    box(c, cx - 10, by - 70, 2, 4, '#ff7a2a');
    box(c, cx + 10, by - 46, 2, 4, '#ffb050');
    fillRidge(c, w, h, far, '#150f1d', '#251a2e');
    fillRidge(c, w, h, ridgeFn(362, 28, 14, 5, 11), '#0f0b16', '#1c1424');
    dither(c, 0, 360, w, GROUND_Y - 360, (x, y) => 1 - (y - 360) / (GROUND_Y - 360),
      bands([[0, '#46233c', 0.4], [0.5, '#46233c', 0.18], [1, '#46233c', 0]], 4), true);
  }

  function bakeRuins(c, w, h) {
    const r = mulberry32(42);
    const base = GROUND_Y - 6;
    box(c, 0, base - 6, w, h - base + 6, '#120d18');

    const cols = [];
    let x = 30;
    while (x < w) {
      cols.push({ x: snap(x), cw: snap(24 + r() * 16), ch: snap(110 + r() * 190), broken: r() < 0.45 });
      x += 120 + r() * 120;
    }
    const COL = '#1b1524', COL_L = '#2a2034', COL_D = '#130f1a', RIM = '#3c1c2a';
    // Bögen zwischen benachbarten Säulen
    c.strokeStyle = COL; c.lineWidth = 16;
    for (let i = 0; i < cols.length - 1; i++) {
      const a = cols[i], b = cols[i + 1];
      if (a.broken || b.broken || r() < 0.4) continue;
      const top = base - Math.min(a.ch, b.ch);
      const ax = a.x + a.cw / 2, bx = b.x + b.cw / 2;
      c.beginPath(); c.arc((ax + bx) / 2, top + 8, (bx - ax) / 2, Math.PI, 0); c.stroke();
    }
    // Statue eines Kriegers
    const sx = snap(w * 0.36);
    c.fillStyle = '#18121f';
    c.fillRect(sx - 30, base - 40, 60, 40);
    c.beginPath();
    c.moveTo(sx - 18, base - 40); c.lineTo(sx - 14, base - 150); c.quadraticCurveTo(sx, base - 175, sx + 14, base - 150);
    c.lineTo(sx + 18, base - 40); c.closePath(); c.fill();
    ell(c, sx, base - 160, 12, 14); c.fill();
    c.fillRect(sx - 2, base - 140, 4, 110);
    c.fillRect(sx - 12, base - 140, 24, 6);
    box(c, sx + 10, base - 150, 2, 110, RIM);

    cols.forEach((col) => {
      const top = base - col.ch;
      box(c, col.x - 6, base - 14, col.cw + 12, 14, COL);           // Sockel
      box(c, col.x - 6, base - 14, col.cw + 12, 2, COL_L);
      if (col.broken) {
        c.fillStyle = COL;
        c.beginPath();
        c.moveTo(col.x, base); c.lineTo(col.x, top + 10);
        c.lineTo(col.x + col.cw * 0.3, top - 6); c.lineTo(col.x + col.cw * 0.5, top + 8);
        c.lineTo(col.x + col.cw * 0.75, top - 2); c.lineTo(col.x + col.cw, top + 14);
        c.lineTo(col.x + col.cw, base); c.closePath(); c.fill();
        box(c, col.x + col.cw + 8, base - 10, 18, 10, COL);           // Trümmer daneben
        box(c, col.x + col.cw + 8, base - 10, 18, 2, COL_L);
      } else {
        box(c, col.x, top, col.cw, col.ch, COL);
        box(c, col.x - 6, top - 10, col.cw + 12, 10, COL);            // Kapitell
        box(c, col.x - 6, top - 10, col.cw + 12, 2, COL_L);
        box(c, col.x - 6, top - 2, col.cw + 12, 2, COL_D);
      }
      for (let fx = col.x + 6; fx < col.x + col.cw - 3; fx += 8) box(c, fx, top + 12, 2, col.ch - 26, COL_D);   // Kannelur
      box(c, col.x + col.cw - 2, top + 6, 2, col.ch - 20, RIM);       // Mondlicht-Kante
    });

    // toter Baum
    const tx = w * 0.8;
    c.strokeStyle = '#140f1a'; c.lineCap = 'round';
    const tree = (x0, y0, ang, len, wd, d) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      c.lineWidth = Math.max(2.5, wd); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      if (d > 0) {
        tree(x1, y1, ang - 0.35 - r() * 0.3, len * 0.72, wd * 0.65, d - 1);
        tree(x1, y1, ang + 0.3 + r() * 0.3, len * 0.68, wd * 0.6, d - 1);
      }
    };
    tree(tx, base, -Math.PI / 2 - 0.08, 70, 12, 5);
  }

  function bakeGround(c, w, h) {
    const r = mulberry32(77);
    dither(c, 0, 0, w, h, (x, y) => y / h, bands([[0, '#2a2230'], [0.4, '#1a141e'], [1, '#08070b']], 6));
    box(c, 0, 0, w, 4, '#4a3a44');
    box(c, 0, 0, w, 2, '#6a4a3e');           // Fackelschein auf der Kante

    // Steinplatten: Fugen
    box(c, 0, 30, w, 2, '#0c0a10');
    box(c, 0, 32, w, 2, '#2c2430');
    for (let x = r() * 60; x < w; x += 50 + r() * 60) {
      box(c, x, 4, 2, 26, '#0c0a10');
      box(c, x + 2, 4, 2, 26, '#2c2430');
    }
    for (let x = r() * 80; x < w; x += 70 + r() * 70) box(c, x, 34, 2, h - 34, '#0a080c');
    // Risse
    c.strokeStyle = '#0e0b12'; c.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      let x = r() * w, y = 6 + r() * 56;
      c.beginPath(); c.moveTo(x, y);
      for (let q = 0; q < 4; q++) { x += r() * 14 - 4; y += r() * 8 - 3; c.lineTo(x, y); }
      c.stroke();
    }
    // Geröll
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = 6 + r() * 10, rx = 2 + r() * 4, ry = 1.5 + r() * 2;
      box(c, x - rx, y - ry, rx * 2, Math.max(2, ry * 2), r() < 0.5 ? '#3a3040' : '#241c28');
    }
    // Knochen & Schädel
    for (let i = 0; i < 18; i++) {
      const x = r() * w, y = 8 + r() * 14, a = r() * Math.PI, l = 7 + r() * 7;
      c.strokeStyle = '#6a6258'; c.lineWidth = 2.5; c.lineCap = 'square';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = snap(r() * w), y = snap(10 + r() * 8);
      box(c, x - 4, y - 4, 10, 8, '#8a8274');
      box(c, x - 4, y - 4, 10, 2, '#b0a896');
      box(c, x - 2, y, 2, 2, '#0a080c'); box(c, x + 2, y, 2, 2, '#0a080c');
    }
  }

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
  function bakeFog(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)),
      bands([[0, '#9682b4', 0.55], [0.6, '#9682b4', 0.25], [1, '#9682b4', 0]], 4));
  }

  // Vordergrund-Äste (bleiben unterhalb der Füße, damit nichts verdeckt wird)
  const BRANCHES = (() => {
    const r = mulberry32(99);
    const out = [];
    const span = ARENA_W * PAR_FRONT + VIEW_W;
    for (let i = 0; i < 7; i++) {
      const segs = [];
      const grow = (x, y, ang, wd, d) => {
        const len = 12 + r() * 9;
        const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
        segs.push([x, y, nx, ny, wd]);
        if (d < 3) {
          grow(nx, ny, ang + (r() - 0.5) * 0.6, wd * 0.72, d + 1);
          if (r() < 0.5) grow(nx, ny, ang + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), wd * 0.5, d + 2);
        }
      };
      grow(0, VIEW_H + 8, -Math.PI / 2 + (r() - 0.5) * 0.9, 9, 0);
      out.push({ x: 80 + i * (span / 7) + r() * 140, segs });
    }
    return out;
  })();
  function bakeBranches(c) {
    c.strokeStyle = '#040306'; c.lineCap = 'round';
    for (const b of BRANCHES) {
      for (const s of b.segs) {
        c.lineWidth = Math.max(3, s[4]);
        c.beginPath(); c.moveTo(b.x + s[0], s[1]); c.lineTo(b.x + s[2], s[3]); c.stroke();
      }
    }
  }

  function bake() {
    const torch = [0.88, 0.94, 1].map((f) => makeGlow(240 * f, 240 * f, [
      [0, '#ff8232', 0.24], [0.4, '#ff5a1e', 0.09], [1, '#ff3c14', 0],
    ], 6));
    L = {
      sky: makeLayer(VIEW_W, VIEW_H, bakeSky),
      mountains: makeLayer(MW, VIEW_H, bakeMountains),
      ruins: makeLayer(RW, VIEW_H, bakeRuins),
      ground: makeLayer(ARENA_W, VIEW_H - GROUND_Y, bakeGround),
      branches: makeLayer(BW, VIEW_H, bakeBranches),
      vignette: makeLayer(VIEW_W, VIEW_H, bakeVignette, null),
      red: makeLayer(VIEW_W, VIEW_H, bakeRed, null),
      fog: makeLayer(540, 90, bakeFog, null),
      torch,
      playerLight: makeGlow(170, 170, [[0, '#ff9650', 0.1], [1, '#ff9650', 0]], 4),
      aura: makeGlow(76, 76, [[0, '#ff9628', 0.34], [0.6, '#ff7a1e', 0.12], [1, '#ff781e', 0]], 5),
      eliteAura: makeGlow(100, 100, [[0, '#ff7a1e', 0.3], [1, '#ff3c14', 0]], 4),
      redAura: makeGlow(100, 100, [[0, '#ff1e14', 0.8], [0.5, '#ff1e14', 0.3], [1, '#ff1e14', 0]], 5),
      portal: makeGlow(44, 44, [[0, '#aa50e6', 0.6], [0.5, '#6428a0', 0.25], [1, '#3c1464', 0]], 5),
      titleGlow: makeGlow(330, 70, [[0, '#c81914', 0.55], [0.6, '#8c0c10', 0.2], [1, '#5a0a0a', 0]], 5),
    };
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
  const wset = (c) => c.setTransform(0.5, 0, 0, 0.5, worldOX, worldOY);

  /**
   * Vektorgezeichnetes Objekt (Fackel) in den Sprite-Puffer zeichnen (Ursprung = Fuß),
   * dann harte Kanten, 15-Bit-Farben und Kontur.
   */
  function spriteDraw(x, y, draw, o = {}) {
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

    const w = W.c;
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.drawImage(S.cv, Math.round(x / 2) + worldOX - SPR_OX, Math.round(y / 2) + worldOY - SPR_OY);
    wset(w);
  }

  // gebackenes Bild an ganzer Weltpixel-Position (Bodenpunkt x/y in Einheiten)
  function drawSpriteAt(c, s, x, y) {
    if (!s) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(s.cv, Math.round(x / 2) + worldOX - s.ax, Math.round(y / 2) + worldOY - s.ay);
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
  function drawSpriteDissolve(c, s, x, y, alpha) {
    if (!s || alpha <= 0) return;
    const w = s.cv.width, h = s.cv.height, dc = D.c;
    dc.setTransform(1, 0, 0, 1, 0, 0);
    dc.globalCompositeOperation = 'source-over';
    dc.clearRect(0, 0, w, h);
    dc.drawImage(s.cv, 0, 0);
    dc.globalCompositeOperation = 'destination-in';
    dc.fillStyle = MASKS[Math.round(clamp(alpha, 0, 1) * 16)];
    dc.fillRect(0, 0, w, h);
    dc.globalCompositeOperation = 'source-over';
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(D.cv, 0, 0, w, h, Math.round(x / 2) + worldOX - s.ax, Math.round(y / 2) + worldOY - s.ay, w, h);
    c.restore();
  }

  function glow(c, L1, x, y, w, h, alpha = 1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= stepA(alpha);
    c.drawImage(L1.c, snap(x - w / 2), snap(y - h / 2), w, h);
    c.restore();
  }

  /* ---------------- Welt-Elemente ---------------- */
  function drawFog(c, t, camX, par, y, alpha, n) {
    c.save();
    c.globalAlpha = alpha;
    const span = VIEW_W + 700;
    for (let i = 0; i < n; i++) {
      const sp = 6 + i * 2.5;
      const x = (((i * 263 + t * sp - camX * par) % span) + span) % span - 350;
      const yy = y + (i % 3) * 14 + Math.sin(t * 0.3 + i) * 6;
      c.drawImage(L.fog.c, snap(x), snap(yy - 45), 540, 90);
    }
    c.restore();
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

  function drawTorch(c, i, t) {
    c.fillStyle = '#231c24'; c.fillRect(-4, -118, 8, 118);
    c.fillStyle = '#3a3040'; c.fillRect(-4, -118, 2, 118);
    c.fillStyle = '#2e2630'; c.fillRect(-10, -6, 20, 6);
    c.beginPath(); c.moveTo(-16, -122); c.lineTo(16, -122); c.lineTo(9, -110); c.lineTo(-9, -110); c.closePath();
    c.fillStyle = '#4a3e48'; c.fill();
    c.fillStyle = '#6a5a60'; c.fillRect(-16, -122, 32, 2);
    // Flackern in festen Schritten (wie Animationsbilder)
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 10) + i) * 2);
    flame(c, 0, -121, 12, 32 * f, sway, '#c8341a');
    flame(c, 0, -121, 8, 22 * f, sway * 0.8, '#ff8a2a');
    flame(c, 0, -121, 4, 12 * f, sway * 0.5, '#fff0b0');
  }

  function drawTorches(c, t, camX) {
    TORCH_X.forEach((x, i) => {
      if (x < camX - 80 || x > camX + VIEW_W + 80) return;
      spriteDraw(x, GROUND_Y, (sc) => drawTorch(sc, i, t), { outline: '#0a0608' });
    });
  }

  function drawLights(c, g, t) {
    const camX = g.cam.x;
    TORCH_X.forEach((x, i) => {
      if (x < camX - 300 || x > camX + VIEW_W + 300) return;
      const f = flick(t, i);
      const Lt = L.torch[f < 0.91 ? 0 : f < 0.97 ? 1 : 2];
      glow(c, Lt, x, GROUND_Y - 135, Lt.w, Lt.h);
    });
    const p = g.player;
    glow(c, L.playerLight, p.x, p.y - 50, 340, 340);
  }

  function drawPortals(c, g) {
    for (const po of g.portals) {
      const q = po.t / po.dur;
      const a = Math.sin(Math.min(1, q) * Math.PI);
      const hh = po.h * 0.75 + 24, cy = GROUND_Y - hh / 2 - 2;
      glow(c, L.portal, po.x, cy, 88, 88 * hh / 60, a);
      c.save();
      c.globalAlpha = stepA(0.8 * a);
      pixEllipse(c, po.x, cy, 11 * a, hh * 0.42, '#08040e');
      c.restore();
    }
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
      const a = p.whirl.t * 26;
      P.arm = a; P.sword = a; P.whirl = true; P.back = [-24, -58]; P.lean = 0;
    } else if (p.attack) {
      const a = p.attack, c = a.cfg, tt = a.t;
      if (a.type === 'slash') {
        if (tt < c.windup) {
          const q = easeOut(tt / c.windup);
          P.arm = lerp(1.0, -2.3, q); P.sword = lerp(-0.55, -2.1, q); P.lean = -0.08 * q;
        } else if (tt < c.windup + c.active) {
          const q = (tt - c.windup) / c.active;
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

  // welches Bild zeigt der Barbar gerade?
  function playerFrame(p, t) {
    if (p.dead) return p.deadT < 0.35 ? 'dieFall' : 'dieLie';
    if (p.dodge) return rollFrame(p.dodge.t / DODGE.dur);
    if (p.whirl) {
      const a = (((p.whirl.t * 26) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return 'whirl' + (Math.floor(a / (Math.PI / 2) + 0.5) % 4);
    }
    if (p.attack) {
      const a = p.attack, c = a.cfg, tt = a.t;
      if (a.type === 'slash') {
        if (tt < c.windup) return 'slashWind';
        if (tt < c.windup + c.active) return 'slashHit';
        if (tt < c.windup + c.active + c.recovery * 0.55) return 'slashFollow';
        return 'idle0';
      }
      if (tt < c.windup) return 'kickWind';
      if (tt < c.windup + c.active + c.recovery * 0.5) return 'kickHit';
      return 'kickWind';
    }
    if (p.blocking) return 'block';
    if (p.hurtT > 0) return 'hurt';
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
    if (P.whirl) {
      const a = p.whirl.t * 26;
      drawTrail(c, 0, -42, a - 2.4, a, 1, '255,190,110', 62);
      drawTrail(c, 0, -42, a + Math.PI - 2.4, a + Math.PI, 0.8, '255,190,110', 62);
    }
    if (P.trail) drawTrail(c, 10, -60, P.trail[0], P.trail[1], P.trailA);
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
    if (full) glow(c, L.aura, p.x, p.y - 42, 152, 152, 0.7 + 0.3 * Math.sin(t * 8));
    if (p.dodge) {
      // Nachbilder der Rolle, älteste am blassesten
      const tr0 = p.dodge.trail;
      tr0.forEach((gh, i) => {
        const s = Sprites.get('player', rollFrame(gh.q), { flip: p.dodge.dir < 0, pal: full ? 'glow' : 'normal' });
        drawSpriteDissolve(c, s, gh.x, gh.y, 0.18 + 0.12 * i);
      });
    }
    drawSpriteAt(c, Sprites.get('player', playerFrame(p, t), { flip: p.facing < 0, pal: full ? 'glow' : 'normal' }), p.x, p.y);
    drawPlayerFx(c, p, t);
  }

  /* ---------------- Gegner ---------------- */
  function windupK(e) { return e.state === 'windup' ? clamp(1 - e.t / e.T.windup, 0, 1) : 0; }

  // Schrittbilder pro Sekunde beim Laufen
  const WALK_FPS = { ghoul: 11, cultist: 6, archer: 7, brute: 5 };

  function enemyFrame(e) {
    const q = windupK(e);
    switch (e.state) {
      case 'windup':
        if (e.type === 'archer') return 'draw' + Math.min(2, Math.floor(q * 3));
        if (e.type === 'brute') return q < 0.35 ? 'windup0' : 'windup1';
        return 'windup';
      case 'attack': return e.type === 'archer' ? 'shoot' : 'attack';
      case 'recover':
        if (e.type !== 'archer') return 'recover';
        if (e.t > e.T.recover - 0.3) return 'shoot';
        break;
      case 'stagger': return 'stagger';
    }
    if (Math.abs(e.vx) > 5) return 'walk' + (Math.floor(e.animT * WALK_FPS[e.type]) % 4);
    return 'walk0';
  }

  // Leuchtspuren der Gegner-Angriffe
  function drawEnemyFx(c, e) {
    if (e.state !== 'attack' || (e.type !== 'cultist' && e.type !== 'brute')) return;
    c.save();
    c.translate(snap(e.x), snap(e.y));
    c.scale(e.facing, 1);
    if (e.type === 'cultist') drawTrail(c, -6, -46, -2.4, 0.6, 0.7, '220,120,120', 34);
    else {
      const aa = lerp(-2.2, 1.0, clamp(1 - e.t / e.T.active, 0, 1));
      drawTrail(c, 26, -86, -2.2, aa, 0.9, e.unblockable ? '255,60,40' : '220,220,230', 60);
    }
    c.restore();
  }

  function drawEnemy(c, e, t) {
    shadow(c, e.x, e.w * 0.6, GROUND_Y - e.y);
    const red = e.unblockable && (e.state === 'windup' || e.state === 'attack');
    if (e.elite || red) {
      const pulse = 0.7 + 0.3 * Math.sin(t * (red ? 20 : 5));
      const rad = e.h * 0.85;
      glow(c, red ? L.redAura : L.eliteAura, e.x, e.y - e.h / 2, rad * 2, rad * 2, pulse * e.spawnAlpha);
    }
    let pal = e.elite ? 'elite' : 'normal';
    if (red && Math.floor(t * 12) % 2 === 0) pal = e.elite ? 'eliteRage' : 'rage';
    const o = { flip: e.facing < 0, pal, white: e.flash > 0 };
    const layers = [Sprites.get(e.type, enemyFrame(e), o)];
    if (e.type === 'cultist') {
      // Schild vorn; beim Angriff zur Seite genommen und hinter dem Körper
      const busy = e.state === 'windup' || e.state === 'attack' || e.state === 'recover';
      const sh = Sprites.get('shield', e.shieldBroken > 0 ? 'broken' : busy ? 'aside' : 'up', o);
      if (busy && e.shieldBroken <= 0) layers.unshift(sh); else layers.push(sh);
    }
    for (const s of layers) {
      if (e.spawnAlpha < 1) drawSpriteDissolve(c, s, e.x, e.y, e.spawnAlpha);
      else drawSpriteAt(c, s, e.x, e.y);
    }
    drawEnemyFx(c, e);
  }

  // Ankündigung & Lebensleiste – auf der UI-Ebene (Kamera-Koordinaten)
  function drawEnemyOverlay(c, e, t) {
    if (e.state === 'windup') {
      const q = windupK(e);
      const y = e.y - e.h - (e.type === 'brute' ? 72 : 20);
      if (Math.floor(t * 16) % 2 === 0 || q > 0.6) {
        text(c, e.unblockable ? '!!' : '!', e.x, y, { scale: q > 0.5 ? 3 : 2, color: e.unblockable ? '#ff3a2a' : '#ffffff' });
      }
    }
    if ((e.hpShowT > 0 || e.elite) && e.state !== 'spawn') {
      if (!e.elite && e.hpShowT < 0.5 && Math.floor(t * 12) % 2) return;   // Ausblenden durch Blinken
      const w = e.elite ? 64 : 36, x = snap(e.x - w / 2), y = snap(e.y - e.h - 12);
      box(c, x - 2, y - 2, w + 4, 8, INK);
      box(c, x, y, w, 4, '#3a0c10');
      const fw = snap(w * clamp(e.hp / e.maxHp, 0, 1));
      box(c, x, y, fw, 4, e.elite ? '#ff7a2a' : '#c8302a');
      box(c, x, y, fw, 2, e.elite ? '#ffb060' : '#ff6a50');
      if (e.elite) text(c, tr('hud.champion'), e.x, y - 6, { scale: 1, color: '#ffb35a' });
    }
  }

  // Pfeile direkt in Pixeln (kleines Sprite)
  function drawArrows(c, g) {
    for (const a of g.arrows) {
      const dir = Math.sign(a.vx) || 1, x = snap(a.x), y = snap(a.y) - 1;
      const fd = (u, v, w, h, col) => box(c, dir > 0 ? x + u : x - u - w, y + v, w, h, col);
      c.save(); c.globalCompositeOperation = 'lighter';
      fd(-44, 0, 30, 2, 'rgba(255,200,150,0.3)');
      c.restore();
      fd(-14, 0, 26, 2, '#8a6a4a');
      fd(12, -2, 2, 6, '#c8ccd2'); fd(14, -2, 2, 6, '#e8ecf2'); fd(16, 0, 4, 2, '#e8ecf2');
      fd(-20, -2, 6, 2, '#b02020'); fd(-20, 2, 6, 2, '#b02020'); fd(-24, -4, 4, 2, '#8a1a1a'); fd(-24, 4, 4, 2, '#8a1a1a');
    }
  }

  function drawParticles(c, g) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const add of [false, true]) {
      c.globalCompositeOperation = add ? 'lighter' : 'source-over';
      for (const pt of g.particles) {
        if (pt.add !== add) continue;
        c.globalAlpha = stepA(pt.life / pt.max);
        c.fillStyle = pt.color;
        const s = Math.max(1, Math.round(pt.size / 2));
        c.fillRect(Math.round(pt.x / 2) + worldOX - (s >> 1), Math.round(pt.y / 2) + worldOY - (s >> 1), s, s);
      }
    }
    c.restore();
  }

  function drawTexts(c, g) {
    for (const tx of g.texts) {
      c.save();
      c.globalAlpha = stepA((tx.life / tx.max) * 2);
      text(c, tx.text, tx.x, tx.y, { size: tx.size, color: tx.color });
      c.restore();
    }
  }

  // gestrichelte Ziellinie des Bogenschützen (Weltpixel)
  function drawAimLines(c, g) {
    for (const e of g.enemies) {
      if (e.type !== 'archer' || e.state !== 'windup') continue;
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
        // feste Taste; im Kampf belegte Codes überspringen (dort hat die Kampfaktion Vorrang)
        out.push(Controls.label(KEYS[id].find((k) => !Controls.isBound(k)) || KEYS[id][0]));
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
      const keys = keyCaps(c, ids);
      let w = 0;
      keys.forEach((q) => { w += keyW(c, q) + 4; });
      w += measure(c, label, 1) + 6;
      total += w + 14;
      return { keys, label };
    });
    total -= 14;
    band(c, y, 36, 0.65);
    let x = (VIEW_W - total) / 2;
    for (const p of parts) {
      for (const q of p.keys) x += drawKey(c, q, x, y) + 4;
      text(c, p.label, x + 4, y, { scale: 1, align: 'left', baseline: 'middle', color: '#d8c8b0' });
      x += measure(c, p.label, 1) + 6 + 14;
    }
    c.restore();
  }

  /* ---------------- HUD ---------------- */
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

  function drawHUD(c, g, t) {
    const p = g.player;
    const x = 24, y = 20, w = 260, h = 18;

    // Lebensleiste
    frame(c, x - 6, y - 6, w + 12, h + 12);
    fill(c, x, y, w, h, '#2a0c10');
    bar(c, x, y, w, h, p.hpLag / p.maxHp, ['#fff0d0', '#f0d2aa', '#c8a888']);
    const low = p.hp / p.maxHp < 0.3 && !p.dead && Math.floor(t * 6) % 2 === 0;
    bar(c, x, y, w, h, p.hp / p.maxHp,
      low ? ['#ffb0a0', '#ff6a5a', '#e84034', '#a02020'] : ['#ff8a6a', '#e0402e', '#c02a22', '#801418'], 26);
    text(c, tr('hud.health'), x + 6, y + h / 2, { scale: 1, align: 'left', baseline: 'middle', color: '#fff0dc' });
    text(c, `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`, x + w - 6, y + h / 2, { scale: 1, align: 'right', baseline: 'middle', color: '#fff0dc' });

    // Energieleiste
    const ey = y + h + 12, eh = 12;
    const full = p.energy >= ENERGY.max;
    frame(c, x - 6, ey - 6, w + 12, eh + 12, '#b08a50', '#3a2414');
    fill(c, x, ey, w, eh, '#1a1008');
    if (full) {
      // Farbzyklus wie auf dem SNES (Palette rotiert)
      const PAL = ['#fff6c0', '#ffd34a', '#ffa830', '#ffd34a'];
      const segW = 26;
      for (let i = 0, sx = x; sx < x + w; i++, sx += segW) {
        const col = PAL[(i + Math.floor(t * 14)) % PAL.length];
        fill(c, sx, ey, Math.min(segW, x + w - sx), eh, col);
      }
      fill(c, x, ey, w, 2, '#fffbe8');
    } else {
      bar(c, x, ey, w, eh, p.energy / ENERGY.max, ['#ffc070', '#ff9a3a', '#d06418', '#a04008']);
    }
    for (let i = 1; i < 4; i++) fill(c, x + (w * i) / 4 - 2, ey, 2, eh, INK);
    if (!full || p.dead) text(c, tr('hud.energy'), x + w + 14, ey + eh / 2, { scale: 1, align: 'left', baseline: 'middle', color: '#b8a080' });

    // Ausdauerleiste (aufgebaut wie die Lebensleiste): 4 Ladungen für Rolle und Block
    const sy = ey + eh + 12, sh = h;
    const flash = p.staminaFlash > 0 && Math.floor(t * 16) % 2 === 0;
    frame(c, x - 6, sy - 6, w + 12, sh + 12, flash ? '#ff6a5a' : '#b08a50', '#3a2414');
    fill(c, x, sy, w, sh, flash ? '#4a0c0c' : '#0c1a0c');
    bar(c, x, sy, w, sh, p.staminaLag / STAMINA.max, ['#e8f8d8', '#c8e0b0']);
    bar(c, x, sy, w, sh, p.stamina / STAMINA.max, ['#c8f8a8', '#7ad05a', '#4a9a3a', '#2a6a24']);
    const charges = STAMINA.max / STAMINA.cost;
    for (let i = 1; i < charges; i++) fill(c, x + (w * i) / charges - 2, sy, 2, sh, INK);
    const stCol = flash ? '#ffd0c8' : '#fff0dc';
    text(c, tr('hud.stamina'), x + 6, sy + sh / 2, { scale: 1, align: 'left', baseline: 'middle', color: stCol });
    text(c, `${Math.floor(p.stamina)} / ${STAMINA.max}`, x + w - 6, sy + sh / 2, { scale: 1, align: 'right', baseline: 'middle', color: stCol });

    if (full && !p.dead && blink(t, 3, 0.65)) {
      text(c, tr('hud.whirl'), x - 2, sy + sh + 24, { scale: 2, align: 'left', color: '#ffd34a', glow: '#8a2a08' });
    }

    // Punkte & Combo
    text(c, fmt(g.score), VIEW_W - 22, 46, { scale: 3, align: 'right', color: ['#fff6dc', '#fff0c8', '#f3e2bc', '#e8d0a0', '#d8b880', '#c8a068', '#b08850'], shadow: '#3a1a10' });
    const mult = comboMult(g);
    if (g.comboHits > 0) {
      const mc = mult >= 3.5 ? '#ff4a3a' : mult >= 2.5 ? '#ff9a3a' : mult >= 1.5 ? '#ffd34a' : '#c8b8a0';
      text(c, tr('hud.combo', { m: fmtDec1(mult) }), VIEW_W - 22, 74, { scale: mult >= 2.5 ? 3 : 2, align: 'right', color: mc });
      text(c, tr('hud.hits', { n: g.comboHits }), VIEW_W - 22, 92, { scale: 1, align: 'right', color: '#9a8fa0' });
    }
    if (g.highscore > 0) text(c, tr('hud.record', { score: fmt(g.highscore) }), VIEW_W - 22, g.comboHits > 0 ? 108 : 66, { scale: 1, align: 'right', color: '#8a7f90' });

    // Welle
    text(c, tr('wave.title', { n: g.wave }), VIEW_W / 2, 38, { scale: 2, color: g.wave % 5 === 0 ? '#ffb35a' : '#efdcb8' });
    const left = g.queue.length + g.enemies.length;
    text(c, left > 0 ? tr('hud.left', { n: left }) : tr('hud.waveDone'), VIEW_W / 2, 56, { scale: 1, color: '#9a8fa0' });
  }

  function drawBanner(c, b) {
    const q = b.t / b.dur;
    const a = q < 0.15 ? q / 0.15 : q > 0.8 ? (1 - q) / 0.2 : 1;
    c.save();
    c.globalAlpha = stepA(a);
    const cy = 190;
    band(c, cy - 6, 96, 0.7);
    text(c, b.title, VIEW_W / 2, cy, {
      scale: b.clear ? 3 : 4,
      color: b.elite ? ['#fff0c0', '#ffd890', '#ffc070', '#ffb35a', '#f09a40', '#d87a28', '#b85a18']
        : ['#fff8e8', '#f8ead0', '#f0dcb8', '#e8d0a8', '#d8bc90', '#c8a878', '#b89060'],
      glow: '#8a1010',
    });
    fill(c, VIEW_W / 2 - 200, cy + 10, 400, 2, '#c83c28');
    text(c, b.sub, VIEW_W / 2, cy + 36, { scale: 2, color: '#d0c0a8' });
    c.restore();
  }

  /* ---------------- Bildschirme ---------------- */
  function overlay(c, col) { c.fillStyle = col; c.fillRect(0, 0, VIEW_W, VIEW_H); }

  const LOGO = ['#fff8e0', '#f8e0a8', '#f0c878', '#d89a48', '#b06a28', '#d89040', '#f0c060'];

  function drawTitle(c, g, t) {
    c.save();
    c.globalAlpha = 0.45; fill(c, 0, 0, VIEW_W, 260, '#000');
    c.globalAlpha = 0.25; fill(c, 0, 260, VIEW_W, VIEW_H - 260, '#000');
    c.restore();
    // roter Schein hinter dem Logo
    c.save();
    c.globalCompositeOperation = 'lighter';
    const tg = L.titleGlow;
    c.drawImage(tg.c, snap(VIEW_W / 2 - tg.w / 2), snap(150 - tg.h / 2), tg.w, tg.h);
    c.restore();

    text(c, 'BAALBARIAN', VIEW_W / 2, 176, { scale: 8, color: LOGO, glow: '#6a0a0a' });
    text(c, tr('title.tagline'), VIEW_W / 2, 214, { scale: 2, color: '#c8b8a0' });
    divider(c, VIEW_W / 2, 232, 160);

    if (blink(t, 1.4, 0.72)) text(c, tr('title.start'), VIEW_W / 2, 296, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    if (g.highscore > 0) {
      text(c, tr('title.record', { score: fmt(g.highscore), wave: g.bestWave }), VIEW_W / 2, 330, { scale: 1, color: '#a89fae' });
    }
    drawStrip(c, VIEW_H - 30, 1);
    const corner = { scale: 1, align: 'right', color: '#8a7f90' };
    text(c, Sfx.muted ? tr('title.soundOn') : tr('title.soundOff'), VIEW_W - 16, 22, corner);
    text(c, tr('title.lang'), VIEW_W - 16, 38, corner);
    text(c, g.crt ? tr('title.crtOff') : tr('title.crtOn'), VIEW_W - 16, 54, corner);
    text(c, tr('scores.open'), VIEW_W - 16, 70, corner);
    text(c, tr('title.bindings'), VIEW_W - 16, 86, corner);
    text(c, tr('title.version', { v: GAME_VERSION }), 16, 22, { ...corner, align: 'left' });
    text(c, tr('title.mode', { mode: tr('mode.' + Controls.mode) }), 16, 38, { ...corner, align: 'left' });
  }

  function wrap(c, str, x, y, maxW, lh, o) {
    const words = str.split(' ');
    let line = '';
    for (const wd of words) {
      const test = line ? line + ' ' + wd : wd;
      if (measure(c, test, o.scale) > maxW && line) {
        text(c, line, x, y, o); y += lh; line = wd;
      } else line = test;
    }
    if (line) { text(c, line, x, y, o); y += lh; }
    return y;
  }

  function drawControlRows(c, x, y, rowH) {
    for (const [ids, label, sub] of tr('controls.rows')) {
      let kx = x;
      for (const q of keyCaps(c, ids, true, 104)) kx += drawKey(c, q, kx, y) + 4;
      const tx = x + 110;
      const lw = text(c, label, tx, y, { scale: 2, align: 'left', baseline: 'middle', color: '#f4e4c4' });
      if (sub) text(c, '– ' + sub, tx + lw + 10, y, { scale: 1, align: 'left', baseline: 'middle', color: '#a89fae' });
      y += rowH;
    }
    return y;
  }

  function drawControls(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.45)');
    const px = 50, py = 40, pw = VIEW_W - 100, ph = VIEW_H - 80;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('controls.title'), VIEW_W / 2, py + 50, { scale: 3, color: LOGO, glow: '#6a0a0a' });

    drawControlRows(c, px + 36, py + 100, 35);

    // Taktik-Tipps
    const tx = px + 560, tw = pw - 560 - 30;
    let ty = py + 100;
    text(c, tr('controls.survival'), tx, ty, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    ty += 30;
    const syms = [['!', '#ffffff'], ['!!', '#ff3a2a'], ['◆', '#ff9a3a'], ['×', '#ffd34a'], ['+', '#7ad07a']];
    const tipTexts = tr('controls.tips');
    for (let i = 0; i < syms.length; i++) {
      const [sym, colr] = syms[i], tip = tipTexts[i];
      text(c, sym, tx + 8, ty, { scale: 2, color: colr });
      ty = wrap(c, tip, tx + 26, ty, tw - 26, 16, { scale: 1, align: 'left', color: '#d0c0a8' }) + 12;
    }

    if (blink(t, 1.4, 0.72)) text(c, tr('controls.start'), VIEW_W / 2, py + ph - 36, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    const prog = clamp(g.stateT / 15, 0, 1);
    fill(c, VIEW_W / 2 - 120, py + ph - 22, 240, 4, '#2a2030');
    fill(c, VIEW_W / 2 - 120, py + ph - 22, 240 * prog, 4, '#ffb45a');
  }

  function drawPause(c) {
    overlay(c, 'rgba(0,0,0,0.55)');
    snesWindow(c, VIEW_W / 2 - 290, 66, 580, 410);
    text(c, tr('pause.title'), VIEW_W / 2, 128, { scale: 4, color: LOGO, glow: '#6a0a0a' });
    drawControlRows(c, VIEW_W / 2 - 250, 166, 29);
    text(c, tr('pause.resume'), VIEW_W / 2, 436, { scale: 2, color: '#ffd9a0' });
    text(c, tr('pause.bindings'), VIEW_W / 2, 458, { scale: 1, color: '#a89fae' });
    text(c, tr('title.version', { v: GAME_VERSION }), VIEW_W / 2 + 274, 464, { scale: 1, align: 'right', color: '#6a6070' });
  }

  // Tastenbelegung: Zeile 0 = Modus, dann eine Zeile je Aktion mit zwei Plätzen
  function drawBindings(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const pw = 700, ph = 484, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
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
    const my = py + 98;
    hl(my, b.row === 0);
    text(c, tr('bind.mode'), lx, my, { scale: 2, align: 'left', baseline: 'middle', color: '#ffb35a' });
    const mt = tr('mode.' + Controls.mode);
    const mcx = (c1 + c2) / 2;
    text(c, mt, mcx, my, { scale: 2, baseline: 'middle', color: b.row === 0 ? '#ffd9a0' : '#f4e4c4' });
    if (b.row === 0) {
      const half = measure(c, mt, 2) / 2 + 22;
      text(c, '◀', mcx - half, my, { scale: 2, baseline: 'middle', color: '#ffb35a' });
      text(c, '▶', mcx + half, my, { scale: 2, baseline: 'middle', color: '#ffb35a' });
    }

    // Kopfzeile
    const hy = py + 136;
    const head = { scale: 1, color: '#9a8fa0', baseline: 'middle' };
    text(c, tr('bind.col.action'), lx, hy, { ...head, align: 'left' });
    text(c, tr('bind.col.key1'), c1, hy, head);
    text(c, tr('bind.col.key2'), c2, hy, head);
    fill(c, px + 40, hy + 8, pw - 80, 2, '#4a3a50');

    const set = Controls.binds[Controls.mode];
    const rowH = 28, y0 = hy + 30;
    ACTIONS.forEach((a, i) => {
      const y = y0 + i * rowH, row = i + 1, sel = b.row === row;
      if (sel || i % 2 === 0) hl(y, sel);
      text(c, tr('bind.action.' + a), lx, y, { scale: 2, align: 'left', baseline: 'middle', color: sel ? '#ffd9a0' : '#f4e4c4' });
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
      if (blink(t, 1.4, 0.72)) text(c, tr(Controls.mode === 'mouse' ? 'bind.waitingMouse' : 'bind.waiting'), VIEW_W / 2, fy, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    } else {
      text(c, tr('bind.help'), VIEW_W / 2, fy, { scale: 1, color: '#c8b8a0' });
      text(c, tr(g.bindingsFrom === 'PAUSED' ? 'bind.backPause' : 'bind.back'), VIEW_W / 2, py + ph - 24, { scale: 1, color: '#9a8fa0' });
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
    text(c, tr('over.score'), VIEW_W / 2, 210, { scale: 1, color: '#a89fae' });
    text(c, fmt(g.score), VIEW_W / 2, 258, { scale: 5, color: LOGO, shadow: '#3a1a10' });
    if (g.newRecord) {
      const PAL = ['#ffd34a', '#fff6c0', '#ffa830'];
      text(c, tr('over.newRecord'), VIEW_W / 2, 298, { scale: 2, color: PAL[Math.floor(t * 10) % PAL.length], glow: '#7a3a08' });
    } else {
      text(c, tr('over.record', { score: fmt(g.highscore) }), VIEW_W / 2, 296, { scale: 2, color: '#c8b8a0' });
    }
    const stats = tr('over.stats', { wave: g.wave, kills: g.kills, combo: fmtDec1(g.bestMult), perfect: g.perfectBlocks });
    text(c, stats, VIEW_W / 2, 336, { scale: 1, color: '#d0c0a8' });
    if (g.entry) {
      drawNameEntry(c, g, t);
    } else if (g.stateT > 0.8) {
      text(c, tr('scores.open'), VIEW_W / 2, 440, { scale: 1, color: '#a89fae' });
      if (blink(t, 1.4, 0.72)) text(c, tr('over.retry'), VIEW_W / 2, 402, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    }
    c.restore();
  }

  // Namenseingabe für die Ruhmeshalle (im Game-Over-Bild)
  function drawNameEntry(c, g, t) {
    const active = g.stateT > 0.8;
    text(c, tr('over.qualified', { rank: g.entry.rank }), VIEW_W / 2, 384, { scale: 2, color: '#ffd34a', glow: '#7a3a08' });
    const bw = 340, bh = 42, bx = VIEW_W / 2 - bw / 2, by = 398;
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
    if (active) {
      text(c, tr('over.nameHint'), VIEW_W / 2, by + bh + 26, { scale: 1, color: '#c8b8a0' });
    }
  }

  function drawScores(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const pw = 720, ph = 470, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    snesWindow(c, px, py, pw, ph);
    text(c, tr('scores.title'), VIEW_W / 2, py + 54, { scale: 3, color: LOGO, glow: '#6a0a0a' });
    divider(c, VIEW_W / 2, py + 68, 140);

    // Spalten: Platz | Name | Punkte | Welle | Datum
    const colRank = px + 70, colName = px + 96, colScore = px + 450, colWave = px + 540, colDate = px + pw - 50;
    const head = { scale: 1, color: '#9a8fa0' };
    const hy = py + 100;
    text(c, tr('scores.col.rank'), colRank, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.name'), colName, hy, { ...head, align: 'left' });
    text(c, tr('scores.col.score'), colScore, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.wave'), colWave, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.date'), colDate, hy, { ...head, align: 'right' });
    fill(c, px + 40, hy + 6, pw - 80, 2, '#4a3a50');

    const list = Scores.list;
    const rowH = 27, y0 = hy + 32;
    if (!list.length) {
      text(c, tr('scores.empty'), VIEW_W / 2, y0 + rowH * 4, { scale: 2, color: '#a89fae' });
    }
    const medal = ['#ffd34a', '#e0e0ea', '#e09a58'];
    list.forEach((e, i) => {
      const y = y0 + i * rowH;
      const isNew = i === g.newRank;
      if (isNew) {
        const on = Math.floor(t * 4) % 2 === 0;
        fill(c, px + 36, y - 20, pw - 72, rowH - 2, on ? '#5a2e18' : '#3e2014');
        fill(c, px + 36, y - 20, pw - 72, 2, on ? '#ffbe64' : '#b07a3a');
        fill(c, px + 36, y + 3, pw - 72, 2, on ? '#ffbe64' : '#b07a3a');
      } else if (i % 2 === 0) {
        fill(c, px + 36, y - 20, pw - 72, rowH - 2, '#1e1628');
      }
      const col = isNew ? '#ffd9a0' : i < 3 ? medal[i] : '#d0c0a8';
      const row = { scale: 2, color: col, baseline: 'alphabetic' };
      text(c, fmtInt(i + 1), colRank, y, { ...row, align: 'right' });
      if (e.name) text(c, e.name, colName, y, { ...row, align: 'left' });
      else text(c, tr('scores.anon'), colName, y, { ...row, align: 'left', color: '#6a6070' });
      text(c, fmtInt(e.score), colScore, y, { ...row, align: 'right' });
      const small = { scale: 1, color: isNew ? '#ffd9a0' : '#a89fae', align: 'right' };
      text(c, e.wave === null ? '–' : fmtInt(e.wave), colWave, y, small);
      text(c, fmtDate(e.date), colDate, y, small);
    });

    text(c, tr('scores.keys'), VIEW_W / 2, py + ph - 22, { scale: 1, color: '#9a8fa0' });
    if (blink(t, 1.4, 0.72)) {
      text(c, g.scoresFrom === 'GAME_OVER' ? tr('over.retry') : tr('scores.back'), VIEW_W / 2, py + ph - 46, { scale: 2, color: '#ffd9a0', glow: '#7a2a08' });
    }
  }

  /* ---------------- Hauptzeichnung ---------------- */
  function drawWorld(g, t) {
    const c = W.c;
    const p = g.player;
    const camPx = Math.round(g.cam.x / 2);
    const camX = camPx * 2;
    const shx = g.shake ? Math.round((Math.random() * 2 - 1) * g.shake / 2) : 0;
    const shy = g.shake ? Math.round((Math.random() * 2 - 1) * g.shake * 0.3) : 0;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';

    // Hintergrund-Ebenen (Parallax) – ganze Pixel
    c.drawImage(L.sky.c, 0, 0);
    const bx = Math.round(shx * 0.3), by = Math.round(shy * 0.3);
    c.drawImage(L.mountains.c, Math.round(-camX * PAR_MOUNT / 2) + bx, by);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t, camX, 0.3, GROUND_Y - 120, 0.14, 5);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.ruins.c, Math.round(-camX * PAR_RUINS / 2) + bx, by);
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t, camX, 0.7, GROUND_Y - 50, 0.1, 6);

    // Spielebene
    worldOX = -camPx + shx; worldOY = shy;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.ground.c, worldOX, GROUND_Y / 2 + worldOY);
    wset(c);
    drawTorches(c, t, camX);
    drawPortals(c, g);
    for (const e of g.enemies) if (e.x > camX - 150 && e.x < camX + VIEW_W + 150) drawEnemy(c, e, t);
    shadow(c, p.x, 22, GROUND_Y - p.y);
    const blinkOff = p.invuln > 0 && !p.dead && Math.floor(t * 18) % 2 === 0;
    if (!blinkOff) drawPlayerSprite(c, p, t);
    drawArrows(c, g);
    drawAimLines(c, g);
    drawParticles(c, g);
    drawLights(c, g, t);

    // Vordergrund
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    drawFog(c, t * 1.4, camX, 1.1, GROUND_Y - 10, 0.05, 4);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L.branches.c, Math.round(-camX * PAR_FRONT / 2), 0);
    c.drawImage(L.vignette.c, 0, 0);

    if ((g.state === 'PLAYING' || g.state === 'PAUSED') && p.hp / p.maxHp < 0.3 && !p.dead) {
      c.globalAlpha = Math.floor(t * 2.5) % 2 ? 0.34 : 0.22;
      c.drawImage(L.red.c, 0, 0);
      c.globalAlpha = 1;
    }
    if (g.hurtFlash > 0) {
      c.globalAlpha = stepA(Math.min(1, g.hurtFlash * 1.6));
      c.drawImage(L.red.c, 0, 0);
      c.globalAlpha = 1;
    }
    return { camX, shx, shy };
  }

  function draw(g, screen) {
    if (!L) bake();
    const t = g.time;
    const view = drawWorld(g, t);

    // Welt → Bildschirm (ganzzahlig vergrößert, ggf. Mosaik)
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.globalAlpha = 1;
    screen.globalCompositeOperation = 'source-over';
    screen.imageSmoothingEnabled = false;
    const mq = g.mosaicT > 0 ? g.mosaicT / MOSAIC_DUR : 0;
    const blk = Math.round(1 + 11 * mq * mq);
    if (blk > 1) {
      const mw = PIX_W / blk, mh = PIX_H / blk;
      M.c.imageSmoothingEnabled = false;
      M.c.clearRect(0, 0, PIX_W, PIX_H);
      M.c.drawImage(W.cv, 0, 0, PIX_W, PIX_H, 0, 0, mw, mh);
      screen.drawImage(M.cv, 0, 0, mw, mh, 0, 0, PIX_W * k, PIX_H * k);
    } else {
      screen.drawImage(W.cv, 0, 0, PIX_W * k, PIX_H * k);
    }

    // UI-Ebene in 960er-Einheiten
    const u = k / 2;
    screen.setTransform(u, 0, 0, u, 0, 0);

    // weltbezogene Anzeigen (mit Kamera)
    screen.save();
    screen.translate(-view.camX + view.shx * 2, view.shy * 2);
    for (const e of g.enemies) drawEnemyOverlay(screen, e, t);
    drawTexts(screen, g);
    screen.restore();

    switch (g.state) {
      case 'TITLE': drawTitle(screen, g, t); break;
      case 'CONTROLS': drawControls(screen, g, t); break;
      case 'PLAYING':
        drawHUD(screen, g, t);
        if (g.banners.length) drawBanner(screen, g.banners[0]);
        drawStrip(screen, VIEW_H - 24, g.showHelp ? 1 : clamp(g.hintT, 0, 1));
        break;
      case 'PAUSED':
        drawHUD(screen, g, t);
        drawPause(screen);
        break;
      case 'GAME_OVER':
        drawGameOver(screen, g, t);
        break;
      case 'SCORES':
        drawScores(screen, g, t);
        break;
      case 'BINDINGS':
        if (g.bindingsFrom === 'PAUSED') drawHUD(screen, g, t);
        drawBindings(screen, g, t);
        break;
    }

    if (g.toast) {
      screen.save(); screen.globalAlpha = stepA(g.toast.t * 2);
      // über der Tastenleiste, falls diese sichtbar ist
      const stripOn = g.state === 'TITLE' || (g.state === 'PLAYING' && (g.showHelp || g.hintT > 0));
      text(screen, g.toast.text, VIEW_W - 20, stripOn ? VIEW_H - 62 : VIEW_H - 20, { scale: 1, align: 'right', color: '#d8c8b0' });
      screen.restore();
    }

    // Röhren-Filter: Scanlines + Randabdunklung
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

  return { setScale, draw, MOSAIC_DUR };
})();
