'use strict';

/* =========================================================
   Der Schriftzug „BAALBARIAN“: eigene Buchstaben, geschmiedet wie
   Klingen – Mittelgrat, Dornen, Eisenfassung, die Füße in Blut
   getaucht. Der Ladebildschirm (js/loader.js, dort noch kalt, bis die
   Glut ihn erreicht) und das Hauptmenü (js/render.js) teilen ihn sich.
   Er steht deshalb weit vorn in index.html und braucht nur
   js/config.js und js/pixelfont.js. Alles wird je Schriftzug einmal
   gebacken; 1 Bildpunkt = 1 Weltpixel = 2 Einheiten.
   ========================================================= */

const Logo = (() => {
  /* ---------- Formen ----------
     Pfade in einem Feld der Höhe 100; w = Vorschub. Der erste und der letzte Buchstabe sind größer und tragen Schwünge
     (first / last). Zeichen ohne eigene Form kommen aus der Pixelschrift */
  const stem = (x, w) => `M${x - 9} -5 L${x + w * 0.5} 3 L${x + w + 8} -4 L${x + w} 13 Q${x + w - 4} 50 ${x + w} 86 L${x + w + 8} 104 L${x + w * 0.5} 98 L${x - 9} 105 L${x} 87 Q${x + 4} 50 ${x} 13 Z`;
  const GLYPH = {
    A: { w: 84, add: ['M38 2 L48 18 L25 86 L33 104 L14 98 L-6 105 L7 86 Z', 'M36 -16 L53 4 L80 86 L93 105 L70 98 L49 104 L56 87 L33 14 Z', 'M17 55 L42 68 L66 55 L70 68 L43 88 L13 68 Z'] },
    B: { w: 74, add: [stem(5, 25), 'M18 1 L52 1 L69 15 L68 34 L55 48 L74 62 L73 84 L55 100 L18 100 L18 82 L48 82 L55 75 L55 67 L46 58 L20 58 L20 41 L44 41 L50 34 L50 24 L44 18 L18 18 Z'] },
    I: { w: 34, add: [stem(5, 24), 'M-7 50 L17 37 L41 50 L17 63 Z'] },
    L: { w: 62, add: [stem(5, 25), 'M18 81 L46 81 L62 62 L60 88 L66 106 L46 100 L18 100 Z'] },
    N: { w: 86, add: [stem(6, 17), 'M-4 -6 L25 0 L70 70 L78 100 L78 116 L62 98 L12 24 Z', stem(63, 17)] },
    R: { w: 78, add: [stem(5, 25), 'M18 1 L53 1 L71 16 L71 40 L56 55 L20 60 L20 43 L46 43 L52 36 L52 25 L46 18 L18 18 Z', 'M33 50 L55 50 L73 86 L94 107 L66 101 L54 92 Z'] },
    first: ['M8 -4 C-12 2 -30 -8 -34 -34 C-24 -18 -8 -16 14 -14 Z', 'M6 84 C-16 86 -24 98 -8 104 L70 102 L230 109 L70 115 L-10 117 C-46 114 -38 78 6 72 Z', 'M-24 58 L12 40 L12 58 Z'],
    last: ['M78 -4 C98 2 112 -6 118 -30 C108 -16 92 -14 72 -14 Z', 'M80 84 C102 86 110 98 94 104 L16 102 L-144 109 L16 115 L96 117 C132 114 124 78 80 72 Z', 'M110 58 L74 40 L74 58 Z'],
  };
  const SIZE = { h: 31, big: 37, gap: 1.5, mx: 20, my: 15, deep: 3, ss: 4 };      // Buchstabenhöhe klein / groß, Abstand, Rand, Tiefe (Weltpixel), Feinraster

  /* ---------- Pinsel ---------- wie in js/render.js, das beim Laden noch fehlt */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bands = (stops, n) => Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1), j = Math.max(0, stops.findIndex(([p], q) => q < stops.length - 1 && f <= stops[q + 1][0])), [p0, c0] = stops[j], [p1, c1] = stops[j + 1];
    return [1, 3, 5].map((q) => { const v = Math.round(lerp(parseInt(c0.slice(q, q + 2), 16), parseInt(c1.slice(q, q + 2), 16), (f - p0) / (p1 - p0))); return (v & 0xf8) | (v >> 5); });
  });
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const snap = (v) => Math.round(v / 2) * 2;
  const lineOf = (fn) => { const m = []; return (x) => m[x] ?? (m[x] = fn(x)); };      // Wert je Spalte merken
  const step = (a, n = 5) => Math.ceil(clamp(a, 0, 1) * n) / n;
  // Bild in mehreren Lagen: [fn(x, y) = 0…1 oder null, Farbreihe], spätere decken frühere
  function picture(W, H, coats) {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), img = c.createImageData(W, H);
    for (const [fn, cols] of coats) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const f = fn(x, y);
      if (f === null) continue;
      const v = clamp(f, 0, 1) * (cols.length - 1), i = Math.floor(v), col = cols[Math.min(cols.length - 1, i + (v - i > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))];
      img.data.set([col[0], col[1], col[2], 255], (y * W + x) * 4);
    }
    c.putImageData(img, 0, 0);
    return cv;
  }
  const FORGE = {
    gold: bands([[0, '#1c0a06'], [0.18, '#4e2210'], [0.38, '#98561e'], [0.58, '#d89c44'], [0.78, '#fbdc8c'], [1, '#fffdf0']], 16),
    blood: bands([[0, '#140205'], [0.22, '#400709'], [0.45, '#86100f'], [0.68, '#c82a18'], [0.86, '#f4743a'], [1, '#ffe0b0']], 14),
    rim: bands([[0, '#08060a'], [0.35, '#241d26'], [0.65, '#544650'], [0.88, '#9a8480'], [1, '#e8ccb0']], 10),
    side: bands([[0, '#070204'], [0.5, '#2a080a'], [1, '#6a1810']], 6),
    // kalt, solange die Glut es noch nicht erreicht hat (Ladebildschirm)
    cold: bands([[0, '#0a090e'], [0.25, '#1c1a24'], [0.5, '#36333f'], [0.75, '#5a5664'], [1, '#8e8a98']], 12),
    coldRim: bands([[0, '#060509'], [0.5, '#1c1920'], [1, '#48424c']], 7),
    lava: bands([[0, '#3a0a06'], [0.3, '#9a2408'], [0.6, '#ff6a20'], [0.85, '#ffc050'], [1, '#fff0b0']], 9),
    ink: bands([[0, '#040205'], [1, '#040205']], 2), white: bands([[0, '#ffffff'], [1, '#ffffff']], 2),
  };

  /* ---------- Backen ---------- */
  // Abstand jedes Feinpunkts zum nächsten Punkt mit on = 0, in Weltpixeln (zwei Durchgänge)
  function distField(on, W, H, ss) {
    const d = new Float32Array(W * H), q = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = on[i] ? 1e4 : 0;
    const pull = (i, x, y, dx, dy, w) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) { const v = d[Y * W + X] + w; if (v < d[i]) d[i] = v; } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (d[i]) { pull(i, x, y, -1, 0, 1); pull(i, x, y, 0, -1, 1); pull(i, x, y, -1, -1, q); pull(i, x, y, 1, -1, q); } }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (d[i]) { pull(i, x, y, 1, 0, 1); pull(i, x, y, 0, 1, 1); pull(i, x, y, 1, 1, q); pull(i, x, y, -1, 1, q); } }
    for (let i = 0; i < d.length; i++) d[i] /= ss;
    return d;
  }
  const made = {};
  function get(str) {
    if (made[str]) return made[str];
    const { mx, my, deep, ss } = SIZE, src = document.createElement('canvas'), a = src.getContext('2d', { willReadFrequently: true }), chars = [...str];
    const size = (i) => (i === 0 || i === chars.length - 1 ? SIZE.big : SIZE.h), adv = (ch, i) => (GLYPH[ch] ? GLYPH[ch].w * size(i) / 100 : PixelFont.measure(a, ch, 4) + 2);
    const w = Math.ceil(chars.reduce((n, ch, i) => n + adv(ch, i) + SIZE.gap, -SIZE.gap)), W = (w + mx * 2 + 1) & ~1, H = SIZE.big + my * 2 + 1 & ~1, FW = W * ss, FH = H * ss;
    src.width = FW; src.height = FH;
    let at = mx;
    a.fillStyle = '#fff';
    chars.forEach((ch, i) => {
      const k = size(i) / 100 * ss, y = my + (i === 0 || i === chars.length - 1 ? 0 : 2), G = GLYPH[ch];
      a.setTransform(k, 0, 0, k, at * ss, y * ss);
      if (G) for (const d of [...G.add, ...(i === 0 ? GLYPH.first : i === chars.length - 1 ? GLYPH.last : [])]) a.fill(new Path2D(d));
      else { a.setTransform(1, 0, 0, 1, 0, 0); PixelFont.draw(a, ch, at * ss, y * ss, { scale: 4 * ss, color: '#fff', outline: null, baseline: 'top' }); }
      at += adv(ch, i) + SIZE.gap;
    });
    const img = a.getImageData(0, 0, FW, FH).data, on = new Uint8Array(FW * FH), off = new Uint8Array(FW * FH);
    for (let i = 0; i < on.length; i++) { on[i] = img[i * 4 + 3] > 127 ? 1 : 0; off[i] = 1 - on[i]; }
    const inn = distField(on, FW, FH, ss), out = distField(off, FW, FH, ss), half = ss >> 1;
    const val = (f, x, y) => { const X = clamp(Math.round(x * ss + half), 0, FW - 1), Y = clamp(Math.round(y * ss + half), 0, FH - 1); return f[Y * FW + X]; };
    // je Weltpixel: Tiefe im Buchstaben (e > 0) bzw. Abstand davon (o) und Richtung der Flanke
    const slope = (f, x, y) => { const gx = val(f, x + 0.75, y) - val(f, x - 0.75, y), gy = val(f, x, y + 0.75) - val(f, x, y - 0.75), l = Math.hypot(gx, gy); return [gx, gy, l]; };
    const isOn = (x, y) => x >= 0 && y >= 0 && x < W && y < H && val(inn, x, y) > 0, crack = (x, y) => Math.abs(noise(x * 0.085 + 5, y * 0.12 + 2) - 0.5) < 0.026 && noise(x * 0.04, y * 0.05 + 30) > 0.5;
    // Blut: steht an den Füßen und läuft von einigen Stellen weiter oben herab
    const bloodTop = lineOf((x) => my + SIZE.h * (0.78 - 0.26 * noise(x * 0.16, 4) - Math.max(0, noise(x * 0.33, 11) - 0.6) * 1.1));
    const paint = (c, fn, cols) => dither(c, 0, 0, W * 2, H * 2, (X, Y) => fn(X >> 1, Y >> 1), cols);
    const shade = (x, y) => {
      const e = val(inn, x, y), [gx, gy, l] = slope(inn, x, y), lit = l > 0.2 ? (gx * 0.5 + gy * 0.86) / l : 0, v = clamp((y - my) / SIZE.big, 0, 1);
      let k = 0.56 - v * 0.16 + lit * 0.3 + (noise(x * 0.34, y * 0.34) - 0.5) * 0.15 + (noise(x * 0.1, y * 0.13 + 9) - 0.5) * 0.12;
      if (e < 1) k += lit > 0 ? 0.24 : -0.16;                       // geschliffene Schneide
      else if (l < 0.75 && e > 1.6) k += 0.2;                       // Mittelgrat
      return crack(x, y) && e > 1 ? 0.04 : clamp(k, 0.1, 1);
    };
    const back = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 99 : val(inn, x, y) > 0 ? 0 : val(out, x, y));
    // Grund: Tinte und dunkle Kante nach unten, darauf die eiserne Fassung um das ganze Wort
    const base = (side, rim) => [
      [(x, y) => { for (let i = 0; i <= deep; i++) if (back(x, y - i) < 3.9) return 0; return null; }, FORGE.ink],
      [(x, y) => { for (let i = 1; i <= deep; i++) if (back(x, y - i) < 2.9) return 0.9 - i * 0.22 + (noise(x * 0.2, y * 0.3) - 0.5) * 0.5; return null; }, side],
      [(x, y) => {
        const o = back(x, y);
        if (o <= 0 || o >= 2.9) return null;
        if (o < 1.05) return 0;
        const [gx, gy, l] = slope(out, x, y);
        return clamp(0.42 - (l > 0.2 ? (gx * 0.5 + gy * 0.86) / l : 0) * 0.42 + (noise(x * 0.3, y * 0.3 + 40) - 0.5) * 0.3, 0.1, 1);
      }, rim],
    ];
    const pic = picture(W, H, [...base(FORGE.side, FORGE.rim),
      [(x, y) => (isOn(x, y) && y < bloodTop(x) ? shade(x, y) : null), FORGE.gold],
      [(x, y) => (isOn(x, y) && y >= bloodTop(x) ? shade(x, y) * 0.92 + (y - bloodTop(x) < 1 ? 0.16 : 0) : null), FORGE.blood]]);
    const cold = picture(W, H, [...base(FORGE.coldRim, FORGE.coldRim), [(x, y) => (isOn(x, y) ? shade(x, y) : null), FORGE.cold]]);
    const hot = picture(W, H, [[(x, y) => (isOn(x, y) && val(inn, x, y) > 1 && crack(x, y) ? 0.45 + 0.5 * noise(x * 0.2, y * 0.2) : null), FORGE.lava]]);
    const mask = picture(W, H, [[(x, y) => (isOn(x, y) ? 0 : null), FORGE.white]]), shine = document.createElement('canvas');
    shine.width = W; shine.height = H;
    // Tropfstellen: unterster Punkt einiger Spalten
    const drips = [];
    for (const q of [0.13, 0.31, 0.47, 0.64, 0.86]) { const x = Math.round(mx + q * w); let y = H - 1; while (y > 0 && !isOn(x, y)) y--; drips.push([x, y + 3]); }
    return (made[str] = { pic, cold, hot, mask, shine, drips, w: w * 2, W, H });
  }

  /* ---------- Zeichnen ---------- cx = Mitte, top = Oberkante der großen Buchstaben (Einheiten) */
  const place = (l, cx, top) => [snap(cx - l.w / 2) - SIZE.mx * 2, top - SIZE.my * 2, l.W * 2, l.H * 2];
  // schräger Lichtstreif auf dem Metall; at = Lage im Bild, bars = [Versatz, Breite, Deckkraft]
  function streak(c, l, box, at, bars, lean = 0.6) {
    const a = l.shine.getContext('2d');
    a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, l.W, l.H); a.fillStyle = '#fff4d0';
    for (let j = 0; j < l.H; j++) for (const [dx, w, k] of bars) { a.globalAlpha = k; a.fillRect(at + dx + Math.round((l.H - j) * lean), j, w, 1); }
    a.globalAlpha = 1; a.globalCompositeOperation = 'destination-in'; a.drawImage(l.mask, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(l.shine, ...box); c.restore();
  }
  // Hauptmenü: Blut tropft, Risse glühen im Takt (pulse 0…1), ab und zu wandert ein Glanz darüber. Rückgabe: Breite des Worts
  function draw(c, str, cx, top, t, pulse = 0) {
    const l = get(str), box = place(l, cx, top), q = (t % 7.5) / 1.5;
    c.save();
    l.drips.forEach(([dx, dy], i) => {
      const p = (t * 0.24 + i * 0.37) % 1, X = box[0] + dx * 2, Y = box[1] + dy * 2, fall = Math.max(0, p - 0.55) / 0.45;
      c.fillStyle = fall > 0 ? '#c8281a' : '#a01c14';
      if (fall > 0) { c.globalAlpha = step(1 - fall); c.fillRect(X, snap(Y + fall * fall * 60), 2, 6); } else c.fillRect(X, Y, 2, 2 + snap(p * 10));
    });
    c.restore();
    c.drawImage(l.pic, ...box);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = step(0.5 + 0.2 * Math.sin(t * 1.7) + 0.3 * pulse); c.drawImage(l.hot, ...box); c.restore();
    if (q < 1) streak(c, l, box, Math.round(-40 + q * (l.W + 80)), [[0, 6, 0.5], [-4, 2, 0.25], [9, 3, 0.25]]);
    return l.w;
  }
  // Ladebildschirm: kaltes Eisen, das von links her durchglüht (heat 0…1), mit heller Kante an der Glut
  function drawForge(c, str, cx, top, heat) {
    const l = get(str), box = place(l, cx, top), [x, y, , h] = box, cut = Math.round(l.W * clamp(heat, 0, 1));
    c.drawImage(l.cold, ...box);
    if (cut < 1) return;
    c.drawImage(l.pic, 0, 0, cut, l.H, x, y, cut * 2, h);
    c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(l.hot, 0, 0, cut, l.H, x, y, cut * 2, h); c.restore();
    if (cut < l.W) streak(c, l, box, cut, [[-10, 6, 0.2], [-4, 4, 0.5]], 0);
  }

  return { get, draw, drawForge };
})();
