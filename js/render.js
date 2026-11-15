'use strict';

/* =========================================================
   Grafik im 16-Bit-Stil: prozedurale Kulisse, Figuren, Licht,
   HUD & Screens. Keine Bilddateien – alles wird gezeichnet.

   Zwei Auflösungen:
   - Welt-Puffer 480×270 (ein Weltpixel = 2 Einheiten des
     960×540-Spielraums), pixelscharf hochskaliert.
   - UI-Ebene direkt auf dem Bildschirm in 960er-Einheiten mit
     eingebauter Pixelschrift (js/pixelfont.js).
   Figuren laufen durch einen Sprite-Pass: harte Kanten,
   15-Bit-Farben, dunkle Kontur. Leuchteffekte werden danach
   additiv darübergelegt.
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

  const SKIN = '#b87a4c', SKIN_D = '#8e5a36', FUR = '#5a3d26', LEATHER = '#3a2618', HAIR = '#22150d';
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

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot = 0) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  }
  function limb(c, x1, y1, x2, y2, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function limb3(c, x1, y1, x2, y2, x3, y3, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.stroke();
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

  /* ---------------- Sprite-Pass ---------------- */
  let capturing = false;
  const fxQueue = [];
  // Leuchteffekte: im Sprite-Pass vormerken (mit Transformation), sonst sofort zeichnen
  function fx(c, fn) {
    if (capturing) fxQueue.push({ m: c.getTransform(), a: c.globalAlpha, fn });
    else fn(c);
  }

  let worldOX = 0, worldOY = 0;     // Weltpixel-Versatz (Kamera + Wackeln)
  const wset = (c) => c.setTransform(0.5, 0, 0, 0.5, worldOX, worldOY);

  /**
   * Figur in den Sprite-Puffer zeichnen (Ursprung = Füße), dann:
   * harte Kanten, 15-Bit-Farben, Kontur, optional Auflösen (alpha < 1).
   */
  function spriteDraw(x, y, draw, o = {}) {
    const c = S.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, SPR_W, SPR_H);
    c.setTransform(0.5, 0, 0, 0.5, SPR_OX, SPR_OY);
    fxQueue.length = 0;
    capturing = true;
    draw(c);
    capturing = false;

    const img = c.getImageData(0, 0, SPR_W, SPR_H), d = img.data;
    const solid = new Uint8Array(SPR_W * SPR_H);
    const alpha = o.alpha === undefined ? 1 : o.alpha;
    for (let py = 0, j = 0; py < SPR_H; py++) {
      for (let px = 0; px < SPR_W; px++, j++) {
        const i = j * 4;
        if (d[i + 3] < 96 || (alpha < 1 && bayer(px, py) >= alpha)) { d[i + 3] = 0; continue; }
        d[i + 3] = 255; solid[j] = 1;
        d[i] = q5(d[i]); d[i + 1] = q5(d[i + 1]); d[i + 2] = q5(d[i + 2]);
      }
    }
    if (o.outline !== null) {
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
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.putImageData(img, 0, 0);

    const dx = Math.round(x / 2) + worldOX - SPR_OX, dy = Math.round(y / 2) + worldOY - SPR_OY;
    const w = W.c;
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.drawImage(S.cv, dx, dy);
    // vorgemerkte Leuchteffekte an derselben Stelle nachziehen
    for (const f of fxQueue) {
      w.save();
      w.setTransform(f.m.a, f.m.b, f.m.c, f.m.d, f.m.e + dx, f.m.f + dy);
      w.globalAlpha = f.a;
      f.fn(w);
      w.restore();
    }
    fxQueue.length = 0;
    wset(w);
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

  // Augen: mindestens ein ganzes Pixel, damit sie im Sprite-Pass nicht verschwinden
  function glowEye(c, x, y, col, alert, r = 1.8) {
    const s = Math.max(3, r * 2 + (alert ? 1.4 : 0));
    c.fillStyle = alert ? '#ffffff' : col;
    c.fillRect(x - s / 2, y - s / 2, s, s);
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
    fx(c, (cc) => trailRaw(cc, cx, cy, a0, a1, alpha, rgb, rad));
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

    if (p.whirl) {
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

  function drawLeg(c, hx, hy, a, bend, skin) {
    const kx = hx + Math.sin(a) * 17, ky = hy + Math.cos(a) * 17;
    const sa = a - bend;
    const fx2 = kx + Math.sin(sa) * 18, fy = ky + Math.cos(sa) * 18;
    limb3(c, hx, hy, kx, ky, fx2, fy, 9, skin);
    // Fellstiefel
    const mx = kx + Math.sin(sa) * 9, my = ky + Math.cos(sa) * 9;
    limb(c, mx, my, fx2, fy, 10.5, FUR);
    c.fillStyle = LEATHER; ell(c, fx2 + 3, fy - 1, 7, 4.5, -sa); c.fill();
  }

  function swordShape(c, len) {
    c.beginPath(); c.moveTo(4, -4); c.lineTo(len - 9, -3.2); c.lineTo(len, 0); c.lineTo(len - 9, 3.2); c.lineTo(4, 4); c.closePath();
  }
  function drawSword(c, x, y, ang, glowing) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const len = 58;
    c.fillStyle = '#8a6a3a'; ell(c, -12, 0, 3.2, 3.2); c.fill();
    c.fillStyle = LEATHER; c.fillRect(-11, -2.2, 11, 4.4);
    c.fillStyle = '#c09048'; c.fillRect(0, -8, 4, 16);
    // Klinge: flache Farbflächen statt Verlauf
    c.fillStyle = '#9aa4b2'; swordShape(c, len); c.fill();
    c.fillStyle = '#e8eef6'; c.fillRect(5, -4, len - 16, 2.5);
    c.fillStyle = '#5c6470'; c.fillRect(5, 1.5, len - 16, 2.5);
    if (glowing) {
      fx(c, (cc) => {
        cc.globalCompositeOperation = 'lighter';
        cc.strokeStyle = 'rgba(255,150,50,0.8)'; cc.lineWidth = 3;
        swordShape(cc, len); cc.stroke();
      });
    }
    c.restore();
  }

  function drawPlayer(c, p, t) {
    const P = playerPose(p, t);

    const full = p.energy >= ENERGY.max && !p.dead;
    if (full) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 8);
      fx(c, (cc) => glow(cc, L.aura, 0, -42, 152, 152, pulse));
    }

    c.scale(p.facing, p.crouching ? 0.68 : 1);
    if (p.dead) c.rotate(-Math.min(1, p.deadT * 2.4) * 1.5);
    else c.rotate(P.lean);

    const by = P.bob, hipY = -36 + by;

    // Whirl-Ring
    if (P.whirl) {
      const a = p.whirl.t * 26;
      drawTrail(c, 0, -42, a - 2.4, a, 1, '255,190,110', 62);
      drawTrail(c, 0, -42, a + Math.PI - 2.4, a + Math.PI, 0.8, '255,190,110', 62);
    }

    drawLeg(c, -3, hipY, P.legB, P.bendB, SKIN_D);

    const shX = 6, shY = -62 + by;
    const handX = shX + Math.cos(P.arm) * 22, handY = shY + Math.sin(P.arm) * 22;
    const bsx = -7, bsy = -62 + by;

    if (!P.block) {
      const bx = P.back[0], byy = P.back[1] + by;
      limb3(c, bsx, bsy, (bsx + bx) / 2 - 2, (bsy + byy) / 2 + 2, bx, byy, 8, SKIN_D);
      c.fillStyle = SKIN_D; ell(c, bx, byy, 4.5, 4.5); c.fill();
    }

    // Rumpf
    c.fillStyle = SKIN;
    c.beginPath();
    c.moveTo(-9, hipY); c.lineTo(9, hipY); c.lineTo(14, -63 + by);
    c.quadraticCurveTo(0, -70 + by, -13, -63 + by); c.closePath(); c.fill();
    c.fillStyle = '#8a5434';
    c.beginPath(); c.moveTo(-9, hipY); c.lineTo(-2, hipY); c.lineTo(-4, -64 + by); c.lineTo(-13, -63 + by); c.closePath(); c.fill();
    c.fillStyle = '#d89a68'; c.fillRect(6, -60 + by, 6, 3);          // Lichtkante Brust
    c.strokeStyle = '#7a4a2c'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(3, -50 + by); c.lineTo(9, -50 + by); c.moveTo(3, -45 + by); c.lineTo(9, -45 + by); c.stroke();
    limb(c, -11, -63 + by, 9, -40 + by, 4, LEATHER);
    // Gürtel & Lendenschurz
    c.fillStyle = FUR;
    c.beginPath();
    c.moveTo(-11, hipY - 2); c.lineTo(11, hipY - 2); c.lineTo(10, hipY + 14);
    c.lineTo(5, hipY + 10); c.lineTo(1, hipY + 16); c.lineTo(-4, hipY + 10); c.lineTo(-10, hipY + 15);
    c.closePath(); c.fill();
    c.fillStyle = '#2e1f14'; c.fillRect(-11, hipY - 5, 22, 5);
    c.fillStyle = '#e0b850'; c.fillRect(1, hipY - 5, 5, 5);
    // Fell-Schulter
    c.fillStyle = FUR; ell(c, -6, -63 + by, 10, 6, -0.2); c.fill();
    c.fillStyle = '#7a5838'; c.fillRect(-12, -67 + by, 10, 2.5);

    // vorderes Bein / Tritt
    if (P.kick > 0) drawLeg(c, 3, hipY, P.kick * 1.55, (1 - P.kick) * 1.3, SKIN);
    else drawLeg(c, 3, hipY, P.legA, P.bendA, SKIN);

    // Kopf
    const hx = 3, hy = -76 + by;
    c.fillStyle = SKIN_D; c.fillRect(-1, hy + 4, 7, 7);
    c.fillStyle = HAIR;
    c.beginPath(); c.moveTo(hx - 2, hy - 8); c.quadraticCurveTo(hx - 19, hy - 4, hx - 15, hy + 17);
    c.lineTo(hx - 9, hy + 10); c.lineTo(hx - 6, hy + 18); c.lineTo(hx - 2, hy + 6); c.closePath(); c.fill();
    c.fillStyle = SKIN; ell(c, hx, hy, 8, 9); c.fill();
    c.fillStyle = HAIR;
    c.beginPath(); c.moveTo(hx - 2, hy + 3); c.lineTo(hx + 8, hy + 2); c.lineTo(hx + 6, hy + 11); c.lineTo(hx, hy + 13); c.lineTo(hx - 4, hy + 7); c.closePath(); c.fill();
    c.fillStyle = '#4a4f58'; c.beginPath(); c.arc(hx, hy - 2, 9.5, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = '#8a909c'; c.fillRect(hx - 10, hy - 4, 20, 3); c.fillRect(hx + 5, hy - 3, 3, 7);
    c.fillStyle = '#b0b6c0'; c.fillRect(hx - 4, hy - 10, 6, 2.5);
    c.fillStyle = '#e2d4b0';
    c.beginPath(); c.moveTo(hx - 6, hy - 7); c.quadraticCurveTo(hx - 19, hy - 9, hx - 16, hy - 25); c.quadraticCurveTo(hx - 12, hy - 13, hx - 2, hy - 10); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(hx + 5, hy - 8); c.quadraticCurveTo(hx + 18, hy - 11, hx + 15, hy - 26); c.quadraticCurveTo(hx + 11, hy - 14, hx + 1, hy - 10); c.closePath(); c.fill();
    c.fillStyle = p.dead ? '#3a2a20' : '#ffcf7a'; c.fillRect(hx + 3, hy - 1.5, 3.5, 3);

    if (P.block) {
      const bx = handX - 3, byy = handY + 4;
      limb3(c, bsx, bsy, (bsx + bx) / 2, (bsy + byy) / 2 + 6, bx, byy, 8, SKIN_D);
    }

    // Schwertarm + Schwert
    if (P.trail) drawTrail(c, shX, shY, P.trail[0], P.trail[1], P.trailA);
    limb(c, shX, shY, handX, handY, 8.5, SKIN);
    limb(c, shX + Math.cos(P.arm) * 13, shY + Math.sin(P.arm) * 13, shX + Math.cos(P.arm) * 20, shY + Math.sin(P.arm) * 20, 9.5, LEATHER);
    drawSword(c, handX, handY, P.sword, full);
    c.fillStyle = SKIN_D; ell(c, handX, handY, 4.6, 4.6); c.fill();

    // Blockschild aus Licht
    if (P.block) {
      const pf = p.perfectFlash > 0, bf = p.blockFlash > 0;
      const rgb = pf ? '255,255,255' : '130,175,255';
      const a = pf ? 1 : bf ? 0.8 : (Math.floor(t * 8) % 2 ? 0.45 : 0.32);
      fx(c, (cc) => {
        cc.globalCompositeOperation = 'lighter';
        cc.fillStyle = `rgba(${rgb},${a * 0.2})`;
        cc.beginPath(); cc.moveTo(4, -46); cc.arc(4, -46, 40, -1.2, 1.2); cc.closePath(); cc.fill();
        cc.strokeStyle = `rgba(${rgb},${a})`; cc.lineWidth = pf ? 6 : 4;
        cc.beginPath(); cc.arc(4, -46, 40, -1.2, 1.2); cc.stroke();
      });
    }
  }

  /* ---------------- Gegner ---------------- */
  function windupK(e) { return e.state === 'windup' ? clamp(1 - e.t / e.T.windup, 0, 1) : 0; }

  function drawGhoul(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 12) * (moving ? 1 : 0.12);
    const wk = windupK(e), atk = e.state === 'attack', stag = e.state === 'stagger';
    const by = wk * 6 + Math.sin(e.animT * 4);
    const SK = col('#76866f'), SKD = col('#4b5848'), SKL = col('#a2b294');

    limb3(c, -4, -26 + by, -10 - run * 6, -13 + by * 0.5, -6 - run * 9, 0, 6, SKD);
    const bh = atk ? [38, -40] : wk ? [-2, -58] : [18 - run * 5, -10];
    limb3(c, 8, -42 + by, 12, -28 + by, bh[0] - 4, bh[1], 5, SKD);

    c.fillStyle = SK;
    ell(c, 6, -36 + by, 17, 11, atk ? 0.2 : 0.55 - wk * 0.3 + (stag ? -0.4 : 0)); c.fill();
    c.fillStyle = SKL;
    for (let i = 0; i < 4; i++) { c.fillRect(-7 + i * 5, -46 + by - i * 1.5, 3, 3); }
    c.fillStyle = SKD;
    for (let i = 0; i < 3; i++) c.fillRect(2 + i * 5, -38 + by, 2, 8);

    limb3(c, 2, -26 + by, 8 + run * 6, -13 + by * 0.5, 4 + run * 9, 0, 6.5, SK);

    const hx = atk ? 28 : 22, hy = -44 + by - (atk ? 2 : 0);
    c.fillStyle = SK; ell(c, hx, hy, 9, 8); c.fill();
    c.fillStyle = SKL; c.fillRect(hx - 4, hy - 7, 8, 2.5);
    c.fillStyle = col('#1a1012');
    const open = atk || wk > 0.5 ? 5 : 2;
    c.beginPath(); c.moveTo(hx + 2, hy + 3); c.lineTo(hx + 10, hy + 2 + open); c.lineTo(hx + 3, hy + 7); c.closePath(); c.fill();
    glowEye(c, hx + 4, hy - 2, col('#c8ff7a'), wk > 0 || atk, 2);

    const fh = atk ? [46, -38] : wk ? [4, -64] : [26 + run * 5, -12];
    limb3(c, 12, -42 + by, 18, -30 + by, fh[0], fh[1], 5.5, SK);
    c.strokeStyle = col('#e8e0c8'); c.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(fh[0], fh[1]); c.lineTo(fh[0] + 7, fh[1] + i * 3.5 + 2); c.stroke(); }
  }

  function drawCultist(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 9) * (moving ? 1 : 0);
    const wk = windupK(e), atk = e.state === 'attack', rec = e.state === 'recover';

    c.fillStyle = col('#141018');
    ell(c, -6 + run * 5, -2, 6, 3); c.fill();
    ell(c, 6 - run * 5, -2, 6, 3); c.fill();

    // Sichelarm (hinten)
    let wa = 1.3;
    if (wk > 0) wa = lerp(1.2, -2.4, easeOut(wk));
    else if (atk) wa = 0.6;
    else if (rec) wa = 0.9;
    const sx = -4, sy = -58;
    const hx = sx + Math.cos(wa) * 20, hy = sy + Math.sin(wa) * 20;
    if (atk) drawTrail(c, sx, sy, -2.4, 0.6, 0.7, '220,120,120', 34);
    limb(c, sx, sy, hx, hy, 6, col('#231c2b'));
    c.save(); c.translate(hx, hy); c.rotate(wa - 0.2);
    c.strokeStyle = col('#4a3a2a'); c.lineWidth = 3; c.beginPath(); c.moveTo(-4, 0); c.lineTo(16, 0); c.stroke();
    c.strokeStyle = col('#c4cad2'); c.lineWidth = 3.5; c.beginPath(); c.arc(16, -9, 10, Math.PI * 0.5, Math.PI * 1.6, true); c.stroke();
    c.restore();

    // Robe
    c.fillStyle = col('#2a2233');
    c.beginPath(); c.moveTo(-17, 0); c.lineTo(17, 0); c.lineTo(11, -62); c.lineTo(-11, -62); c.closePath(); c.fill();
    c.fillStyle = col('#3a3046'); c.fillRect(2, -60, 4, 56);
    c.fillStyle = col('#1c1624'); c.fillRect(-8, -30, 3, 28);
    c.fillStyle = col('#8a2434'); c.fillRect(-17, -5, 34, 4); c.fillRect(-11, -36, 22, 4);

    // Kapuze
    c.fillStyle = col('#1f1828');
    c.beginPath(); c.moveTo(-12, -58); c.quadraticCurveTo(-13, -86, 3, -88); c.quadraticCurveTo(16, -82, 13, -58); c.closePath(); c.fill();
    c.fillStyle = col('#30283c'); c.fillRect(-6, -84, 8, 3);
    c.fillStyle = '#050308'; ell(c, 7, -70, 5.5, 7); c.fill();
    glowEye(c, 5, -71, col('#ff6a3a'), wk > 0 || atk, 1.4);
    glowEye(c, 10, -71, col('#ff6a3a'), wk > 0 || atk, 1.4);

    // Schild
    const broken = e.shieldBroken > 0;
    const aside = wk > 0 || atk || rec;
    c.save();
    if (broken) { c.translate(12, -14); c.rotate(1.15); }
    else if (aside) { c.translate(4, -38); c.rotate(-0.4); }
    else c.translate(17, -40);
    limb(c, -10, -16, -2, 0, 5, col('#231c2b'));
    rr(c, -7, -26, 14, 52, 5);
    c.fillStyle = col('#454a56'); c.fill();
    c.strokeStyle = broken ? (Math.floor(t * 12) % 2 ? '#ffb050' : '#ff7a2a') : col('#9aa0ac');
    c.lineWidth = 2.5; c.stroke();
    c.fillStyle = col('#5a606c'); c.fillRect(-5, -24, 3, 48);
    c.fillStyle = col('#8a1a1a'); ell(c, 0, 0, 4, 4); c.fill();
    c.fillStyle = col('#8a1a1a'); c.fillRect(-1.5, -18, 3, 11); c.fillRect(-1.5, 7, 3, 11);
    if (broken) {
      c.strokeStyle = '#120c10'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-6, -14); c.lineTo(1, -4); c.lineTo(-3, 6); c.lineTo(5, 16); c.stroke();
    }
    c.restore();
  }

  function drawArcher(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 10) * (moving ? 1 : 0);
    const wk = windupK(e);
    const BONE = col('#d8d0bc'), BD = col('#8f8878');

    // zerrissener Umhang
    c.fillStyle = col('#2a2434');
    c.beginPath(); c.moveTo(-2, -66); c.lineTo(-17, -30); c.lineTo(-11, -34); c.lineTo(-15, -20); c.lineTo(-6, -32); c.lineTo(-3, -40); c.closePath(); c.fill();

    limb3(c, -2, -34, -4 - run * 6, -17, -3 - run * 9, 0, 4, BD);
    limb3(c, 2, -34, 4 + run * 6, -17, 3 + run * 9, 0, 4, BONE);
    c.fillStyle = BONE; ell(c, 0, -35, 7, 3.5); c.fill();
    limb(c, 0, -35, 2, -60, 3.5, BONE);
    c.strokeStyle = BONE; c.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(3, -57 + i * 5, 7 - i, 2.2, 0, 0, Math.PI); c.stroke(); }

    c.fillStyle = BONE; ell(c, 4, -68, 7, 7.5); c.fill();
    c.fillStyle = BD; c.fillRect(2, -63, 8, 4);
    c.fillStyle = '#120e14'; c.fillRect(4, -71.5, 5, 5);
    glowEye(c, 6.5, -69, col('#7ad0ff'), wk > 0, 1.3);

    const bowX = 20, bowY = -ARROW.height;
    const pull = wk > 0 ? easeOut(wk) : 0;
    const tipX = bowX - 10 + 24 * Math.cos(1.15), tipDy = 24 * Math.sin(1.15);
    const sx = tipX - pull * 16;
    limb(c, 0, -58, sx, bowY, 3, BD);
    c.strokeStyle = col('#7a5232'); c.lineWidth = 3.5;
    c.beginPath(); c.arc(bowX - 10, bowY, 24, -1.15, 1.15); c.stroke();
    c.strokeStyle = col('#d8d0c0'); c.lineWidth = 2;
    c.beginPath(); c.moveTo(tipX, bowY - tipDy); c.lineTo(sx, bowY); c.lineTo(tipX, bowY + tipDy); c.stroke();
    if (pull > 0) {
      limb(c, sx, bowY, sx + 34, bowY, 2.5, col('#8a6a4a'));
      c.fillStyle = col('#c8ccd2');
      c.beginPath(); c.moveTo(sx + 34, bowY - 4); c.lineTo(sx + 42, bowY); c.lineTo(sx + 34, bowY + 4); c.fill();
    }
    limb(c, 3, -58, bowX + 12, bowY, 3, BONE);
  }

  function drawBrute(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 6) * (moving ? 1 : 0);
    const wk = windupK(e), atk = e.state === 'attack', rec = e.state === 'recover';
    const SK = col('#5f6a75'), SKD = col('#434b54'), SKL = col('#8a96a2'), IRON = col('#33363d');
    const by = wk * 4 + Math.sin(e.animT * 2.5) * 1.5;

    limb3(c, -10, -48, -12 - run * 6, -24, -12 - run * 10, -2, 14, SKD);
    limb3(c, 10, -48, 12 + run * 6, -24, 12 + run * 10, -2, 14, SK);
    c.fillStyle = col('#1e1a1e'); ell(c, -10 - run * 10, -3, 10, 5); c.fill(); ell(c, 14 + run * 10, -3, 10, 5); c.fill();

    limb3(c, -20, -86 + by, -28, -66 + by, -24, -48 + by, 12, SKD);

    c.fillStyle = col('#3a2a22');
    c.beginPath(); c.moveTo(-18, -52); c.lineTo(20, -52); c.lineTo(16, -28); c.lineTo(2, -34); c.lineTo(-14, -30); c.closePath(); c.fill();

    c.fillStyle = SK;
    c.beginPath(); c.moveTo(-20, -48 + by); c.lineTo(22, -48 + by); c.lineTo(30, -92 + by);
    c.quadraticCurveTo(4, -104 + by, -26, -92 + by); c.closePath(); c.fill();
    c.fillStyle = col('#6d7884'); ell(c, 6, -64 + by, 16, 13); c.fill();
    c.fillStyle = SKL; c.fillRect(4, -94 + by, 18, 3);
    limb(c, -22, -90 + by, 22, -52 + by, 5, IRON);
    c.strokeStyle = col('#2a2028'); c.lineWidth = 2;
    c.beginPath(); c.moveTo(-10, -78 + by); c.lineTo(-2, -70 + by); c.moveTo(-8, -72 + by); c.lineTo(-4, -76 + by); c.stroke();

    c.fillStyle = SK; ell(c, 10, -102 + by, 10, 10); c.fill();
    c.fillStyle = IRON; rr(c, 6, -111 + by, 15, 17, 3); c.fill();
    c.fillStyle = col('#5a5e68'); c.fillRect(8, -110 + by, 11, 2.5);
    const eyeCol = e.unblockable && (wk > 0 || atk) ? '#ff3030' : '#ffcc33';
    c.fillStyle = eyeCol; c.fillRect(9, -105.5 + by, 11, 3);
    if (wk > 0 || atk) { c.fillStyle = '#fff0b0'; c.fillRect(12, -105.5 + by, 4, 3); }

    c.fillStyle = IRON; ell(c, 22, -90 + by, 13, 8); c.fill();
    c.fillStyle = col('#9aa0ac');
    for (let i = 0; i < 3; i++) {
      const px = 12 + i * 8;
      c.beginPath(); c.moveTo(px, -95 + by); c.lineTo(px + 3, -106 + by); c.lineTo(px + 6, -95 + by); c.fill();
    }

    let aa = 0.9;
    if (wk > 0) aa = lerp(0.9, -2.2, easeOut(wk));
    else if (atk) aa = lerp(-2.2, 1.0, clamp(1 - e.t / e.T.active, 0, 1));
    else if (rec) aa = 1.1;
    const shx = 20, shy = -86 + by;
    const hx = shx + Math.cos(aa) * 30, hy = shy + Math.sin(aa) * 30;
    if (atk) drawTrail(c, shx, shy, -2.2, aa, 0.9, e.unblockable ? '255,60,40' : '220,220,230', 60);
    limb(c, shx, shy, hx, hy, 12, SK);
    c.save(); c.translate(hx, hy); c.rotate(aa - 0.4);
    c.fillStyle = col('#3a2618'); c.fillRect(-6, -2.5, 22, 5);
    c.beginPath(); c.moveTo(14, -10); c.lineTo(60, -14); c.lineTo(64, 6); c.lineTo(14, 6); c.closePath();
    c.fillStyle = col('#7c828c'); c.fill();
    c.fillStyle = col('#d8dce2'); c.fillRect(14, 3, 50, 3);
    if (e.unblockable && (wk > 0 || atk)) {
      c.strokeStyle = Math.floor(t * 20) % 2 ? '#ff2a1a' : '#ff8a5a'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(14, -10); c.lineTo(60, -14); c.lineTo(64, 6); c.lineTo(14, 6); c.closePath(); c.stroke();
    }
    c.restore();
    c.fillStyle = SK; ell(c, hx, hy, 7, 7); c.fill();
  }

  const DRAWERS = { ghoul: drawGhoul, cultist: drawCultist, archer: drawArcher, brute: drawBrute };

  function drawEnemy(c, e, t) {
    shadow(c, e.x, e.w * 0.6, GROUND_Y - e.y);
    const red = e.unblockable && (e.state === 'windup' || e.state === 'attack');
    if (e.elite || red) {
      const pulse = 0.7 + 0.3 * Math.sin(t * (red ? 20 : 5));
      const rad = e.h * 0.85;
      glow(c, red ? L.redAura : L.eliteAura, e.x, e.y - e.h / 2, rad * 2, rad * 2, pulse * e.spawnAlpha);
    }
    const col = e.flash > 0 ? () => '#ffffff' : (x) => x;
    spriteDraw(e.x, e.y, (sc) => {
      sc.scale(e.facing * e.scale, e.scale);
      DRAWERS[e.type](sc, e, t, col);
    }, { alpha: e.spawnAlpha });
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

  // Tastenbeschriftung; '{space}' wird je nach Sprache ersetzt
  const keyLabel = (q) => (q === '{space}' ? tr('key.space') : q);

  function drawStrip(c, y, alpha) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = stepA(alpha);
    let total = 0;
    const parts = tr('strip').map(([rawKeys, label]) => {
      const keys = rawKeys.map(keyLabel);
      let w = 0;
      keys.forEach((q) => { w += snap(Math.max(24, measure(c, q, 1) + 14)) + 4; });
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
    if (full && !p.dead) {
      if (blink(t, 3, 0.65)) text(c, tr('hud.whirl'), x - 2, ey + eh + 24, { scale: 2, align: 'left', color: '#ffd34a', glow: '#8a2a08' });
    } else {
      text(c, tr('hud.energy'), x + w + 14, ey + eh / 2, { scale: 1, align: 'left', baseline: 'middle', color: '#b8a080' });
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
    for (const [keys, label, sub] of tr('controls.rows')) {
      let kx = x;
      for (const q of keys) kx += drawKey(c, keyLabel(q), kx, y) + 4;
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

    drawControlRows(c, px + 36, py + 100, 38);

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
    drawControlRows(c, VIEW_W / 2 - 250, 172, 32);
    text(c, tr('pause.resume'), VIEW_W / 2, 448, { scale: 2, color: '#ffd9a0' });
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
    if (!blinkOff) spriteDraw(p.x, p.y, (sc) => drawPlayer(sc, p, t));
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
