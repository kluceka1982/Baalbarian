'use strict';

/* =========================================================
   Studio-Intro: Pixel-Logos, beim ersten Gebrauch gebacken.
   - Brotlaib im Dark-Fantasy-Stil (verkohlte Kruste, glühende
     Einschnitte) mit eisernem Gamepad davor
   - GlowishCoding-Zeichen: leuchtende Klammern < ✦ >
   Alles prozedural bzw. als Zeichenraster – keine Bilddatei,
   nur gezeichnet, nie ausgelesen (läuft per file://).
   Ablauf und Zeichnen: drawIntro in js/render.js.
   ========================================================= */

const IntroArt = (() => {
  const INK = '#06040a';
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  // Farbstufe aus einer Leiste, mit geordnetem Dithering
  function ramp(cols, f, x, y) {
    const v = clamp(f, 0, 1) * (cols.length - 1);
    let i = Math.floor(v);
    if (v - i > bay(x, y)) i++;
    return cols[Math.min(cols.length - 1, i)];
  }

  const CRUST = ['#120604', '#26100a', '#3e1a0e', '#5a2812', '#7a3a18', '#a0561f', '#c8803a'];
  const BACKLIGHT = '#8a1c0c';   // Höllenschein von rechts unten auf der Kruste
  const IRON = ['#16141e', '#272533', '#3c3a4c', '#5a5870', '#8684a0'];
  const RED = ['#ff6a48', '#c81914', '#7a0a0a'];
  const GOLD = ['#ffe08a', '#d89a48', '#8a5a20'];

  function grid(w, h) { return { w, h, px: new Array(w * h).fill(null) }; }
  const get = (G, x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h ? null : G.px[y * G.w + x]);
  const set = (G, x, y, col) => { if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.px[y * G.w + x] = col; };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // Kontur: jedes leere Feld neben einem gefüllten wird Tinte
  function outline(G) {
    const add = [];
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      if (get(G, x, y)) continue;
      if (N4.some(([dx, dy]) => get(G, x + dx, y + dy))) add.push([x, y]);
    }
    for (const [x, y] of add) set(G, x, y, INK);
  }

  // Abstand eines Punkts zur Strecke a–b, dazu Lage entlang (0…1) und Seite
  function seg(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
    const q = clamp(((px - ax) * vx + (py - ay) * vy) / L2, 0, 1);
    const dx = px - (ax + vx * q), dy = py - (ay + vy * q);
    return { d: Math.hypot(dx, dy), q, side: vx * (py - ay) - vy * (px - ax) };
  }

  /* ---------- Brotlaib mit Gamepad ---------- */
  function bakeBread() {
    const W = 66, H = 41, CX = 33;
    const G = grid(W, H);

    // Umriss des Laibs je Spalte: knorrige Kuppel, flacher Boden mit runden Enden
    const RX = 28.5;
    const top = (nx) => 20 - 16 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(nx), 2.4)), 0.55)
      + 0.8 * Math.sin(nx * 11 + 0.4) + 0.5 * Math.sin(nx * 23 + 1.3);
    const bot = (nx) => 31 - 11 * Math.pow(Math.abs(nx), 6);
    const inLoaf = (x, y) => {
      const nx = (x + 0.5 - CX) / RX, py = y + 0.5;
      return Math.abs(nx) < 1 && py >= top(nx) && py <= bot(nx);
    };

    // Einschnitte: drei schräge Kerben, die wie Glutrisse leuchten
    const cuts = [-0.48, 0, 0.48].map((n) => {
      const cx = CX + n * RX, cy = top(n) + 6.5;
      return { ax: cx - 4.5, ay: cy + 2.6, bx: cx + 4.5, by: cy - 2.6 };
    });

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = (x + 0.5 - CX) / RX;
      if (Math.abs(nx) >= 1) continue;
      const yt = top(nx), yb = bot(nx), py = y + 0.5;
      if (py < yt || py > yb) continue;
      const v = (py - yt) / Math.max(1, yb - yt);
      // Licht von oben links, Unterseite verkohlt, Brandflecken
      let b = 0.9 - 0.8 * v - 0.28 * nx;
      if (py - yt < 1.6) b += 0.2;
      if (yb - py < 2.6) b -= 0.3;
      if (Math.abs(nx) > 0.82) b -= 0.15;
      if (hash(x, y) < 0.06) b -= 0.3;
      let col = ramp(CRUST, b, x, y);
      if (nx > 0.15 && v > 0.35 && (!inLoaf(x + 1, y) || !inLoaf(x, y + 1))) col = BACKLIGHT;

      if (py - yt > 1.4) {
        for (const c of cuts) {
          const s = seg(x + 0.5, py, c.ax, c.ay, c.bx, c.by);
          if (s.d < 0.8) { col = s.q > 0.3 && s.q < 0.7 ? '#fff0c0' : '#ffd34a'; break; }
          if (s.d < 1.45) { col = '#ff7a2a'; break; }
          if (s.d < 2.1) { col = s.side < 0 ? '#a8300c' : '#5a1a08'; break; }
          if (s.d < 2.8 && s.side < 0 && s.q > 0.05 && s.q < 0.95) { col = CRUST[6]; break; }   // aufgeworfene Kante
        }
      }
      set(G, x, y, col);
    }

    // Gamepad: zwei runde Griffe, verbunden durch einen Steg
    const LX = 21, RXp = 45, PY = 33, PR = 5.7;
    const inPad = (px, py) => Math.hypot(px - LX, py - PY) < PR || Math.hypot(px - RXp, py - PY) < PR
      || (px > LX && px < RXp && py > PY - 4.4 && py < PY + 4.2);
    // Kabel ringelt sich links heraus
    const cord = [];
    for (let s = 0; s <= 15; s++) cord.push([Math.round(LX - 6 - s), Math.round(PY + 1 + 2.2 * Math.sin(s * 0.55 + 0.8))]);

    // Tinte unter Kabel und Pad (eigene Kontur vor dem Brot)
    for (const [x, y] of cord) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!dx || !dy) set(G, x + dx, y + dy, INK);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (inPad(x + 0.5, y + 0.5)) continue;
      if (N4.some(([dx, dy]) => inPad(x + dx + 0.5, y + dy + 0.5))) set(G, x, y, INK);
    }
    for (const [x, y] of cord) set(G, x, y, (x + y) % 3 ? IRON[1] : IRON[2]);

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (!inPad(px, py)) continue;
      let b = 0.95 - 0.75 * (py - (PY - 5.7)) / 11;
      if (!inPad(px, py - 1)) b += 0.25;          // Oberkante glänzt
      if (!inPad(px, py + 1)) b -= 0.2;
      set(G, x, y, ramp(IRON, b, x, y));
    }
    // Steuerkreuz (linker Griff)
    for (let i = -3; i <= 2; i++) {
      for (const j of [-1, 0]) {
        set(G, LX + i, PY + j, IRON[0]);
        set(G, LX + j, PY + i, IRON[0]);
      }
    }
    set(G, LX - 1, PY - 3, IRON[3]); set(G, LX, PY - 3, IRON[2]);
    // Knöpfe (rechter Griff): oben/rechts Blut, links/unten Gold
    const btn = (x, y, C) => { set(G, x, y, C[0]); set(G, x + 1, y, C[1]); set(G, x, y + 1, C[1]); set(G, x + 1, y + 1, C[2]); };
    btn(RXp - 1, PY - 4, RED); btn(RXp + 2, PY - 1, RED);
    btn(RXp - 4, PY - 1, GOLD); btn(RXp - 1, PY + 2, GOLD);
    // Select/Start und ein glimmendes Lämpchen
    for (const sx of [CX - 4, CX + 2]) { set(G, sx, PY + 1, IRON[0]); set(G, sx + 1, PY, IRON[0]); }
    set(G, CX - 1, PY - 3, '#ff7a2a'); set(G, CX, PY - 3, '#ffd34a');

    outline(G);

    // Randpixel der Silhouette, im Uhrzeigersinn ab oben (für das Aufblitzen)
    const CY = 21, rim = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!get(G, x, y)) continue;
      if (N4.some(([dx, dy]) => !get(G, x + dx, y + dy))) {
        const a = Math.atan2(y + 0.5 - CY, x + 0.5 - CX);
        rim.push({ x, y, a: (a + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2), ox: Math.sign(x + 0.5 - CX), oy: Math.sign(y + 0.5 - CY) });
      }
    }
    rim.sort((p, q) => p.a - q.a);
    return { ...toCanvas(G), rim, cx: CX, cy: CY };
  }

  /* ---------- GlowishCoding-Zeichen ---------- */
  const GLYPH = [
    '....aA.........Aa....',
    '...aA.....w.....Aa...',
    '..aA......a......Aa..',
    '.aA......aAa......Aa.',
    'aA....waaAwAaaw....Aa',
    '.Av......aAa......vA.',
    '..Av......a......vA..',
    '...Av.....w.....vA...',
    '....Av.........vA....',
  ];
  const GLYPH_PAL = { a: '#8af4ff', A: '#2ab8d8', v: '#6a3ac8', w: '#ffffff' };

  function bakeGlyph() {
    const G = grid(GLYPH[0].length + 2, GLYPH.length + 2);
    GLYPH.forEach((row, y) => [...row].forEach((ch, x) => { if (GLYPH_PAL[ch]) set(G, x + 1, y + 1, GLYPH_PAL[ch]); }));
    outline(G);
    return toCanvas(G);
  }

  function toCanvas(G) {
    const cv = document.createElement('canvas');
    cv.width = G.w; cv.height = G.h;
    const c = cv.getContext('2d');
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      const col = get(G, x, y);
      if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
    }
    return { cv, w: G.w, h: G.h };
  }

  let art = null;
  return {
    get() { return art || (art = { bread: bakeBread(), glyph: bakeGlyph() }); },
  };
})();
