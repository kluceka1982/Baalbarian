'use strict';

/* =========================================================
   Titelbild des Hauptmenüs: eigene Szene statt der Arena.
   Blutmond, Baals gehörnter Schatten in den Wolken über dem
   Logo, am Horizont das Höllengemäuer, Ruinen als Rahmen,
   Lavarisse und zwei Felsvorsprünge für die Barbaren.
   Ebenen in Einheiten des 960×540-Spielraums (halb so groß
   gebacken, 15-Bit-Farben) – wie js/backdrops.js. Die Pinsel
   kommen aus js/render.js; gezeichnet und belebt (Augen,
   Fenster, Funken, Barbaren) wird in drawTitleScene dort.
   Die Mitte bleibt ruhig, damit Logo und Menü lesbar sind.
   ========================================================= */

function makeTitleArt(P) {
  const { snap, box, dither, bands, pixEllipse, ell } = P;

  const HORIZON = 420;               // Fuß der fernen Berge
  const LEDGE_Y = 470;               // Standhöhe der Barbaren
  const MOON = [168, 116, 62];       // x, y, Radius
  const EYES = [[458, 66], [502, 66]];
  const HEROES_AT = [[186, LEDGE_Y], [774, LEDGE_Y], [884, LEDGE_Y], [86, LEDGE_Y]];   // Korvan und Rhazka links, Grakhul und Vesh'kar rechts

  // Fenster des Höllengemäuers (flackern zur Laufzeit)
  const WINDOWS = [];
  const KEEP_X = 480, KEEP_BASE = 414;
  const TOWERS = [[-96, 58, 18], [-58, 92, 22], [-20, 150, 26], [20, 118, 22], [58, 84, 20], [96, 52, 16]];
  TOWERS.forEach(([dx, th, tw], i) => {
    const x = snap(KEEP_X + dx - tw / 2 + tw / 2 - 2);
    for (let k = 0; k < Math.floor(th / 40); k++) WINDOWS.push([x, snap(KEEP_BASE - th + 22 + k * 36), i + k]);
  });

  // Lavarisse: Polylinien, gemeinsam für Boden und Glutschein
  const CRACKS = (() => {
    const r = mulberry32(313);
    const out = [];
    // Hauptstrom vom Tor des Gemäuers nach vorn
    const main = [[KEEP_X, 446]];
    let x = KEEP_X, y = 446;
    while (y < 560) { y += 10 + r() * 10; x += (r() - 0.5) * 34 + (y > 500 ? (x < KEEP_X ? 6 : -6) : 0); main.push([x, y]); }
    out.push({ pts: main, w: 6 });
    // Seitenrisse
    for (let i = 0; i < 9; i++) {
      const base = main[2 + Math.floor(r() * (main.length - 3))];
      const dir = r() < 0.5 ? -1 : 1;
      const pts = [[base[0], base[1]]];
      let px = base[0], py = base[1];
      for (let q = 0; q < 4 + r() * 4; q++) { px += dir * (14 + r() * 22); py += (r() - 0.35) * 10; pts.push([px, py]); }
      out.push({ pts, w: 2 + r() * 2 });
    }
    return out;
  })();

  function strokeCracks(c, extra, col) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const k of CRACKS) {
      c.lineWidth = k.w + extra;
      c.beginPath();
      k.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
  }

  function ridge(base, a1, a2, a3, seed) {
    const r = mulberry32(seed);
    const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    return (x) => base + Math.sin(x * 0.006 + p1) * a1 + Math.sin(x * 0.019 + p2) * a2 + Math.sin(x * 0.053 + p3) * a3;
  }
  function fillRidge(c, w, h, fn, col, rim) {
    for (let x = 0; x < w; x += 2) {
      const top = snap(fn(x));
      c.fillStyle = col; c.fillRect(x, top, 2, h - top);
      if (rim) { c.fillStyle = rim; c.fillRect(x, top, 2, 2); }
    }
  }

  /* ---------- Himmel: Verlauf, Sterne, Blutmond, Wolkenbank, Baals Schatten ---------- */
  function sky(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => y / HORIZON, bands([
      [0, '#040208'], [0.3, '#0c0612'], [0.62, '#220a16'], [0.85, '#4a1014'], [1, '#7a2212'],
    ], 11));

    const r = mulberry32(21);
    const STAR = ['#3a3450', '#6a6488', '#a8a0d0', '#e8e2ff'];
    for (let i = 0; i < 80; i++) {
      const b = r(), x = snap(r() * w), y = snap(r() * 230);
      if (Math.hypot(x - MOON[0], y - MOON[1]) < MOON[2] + 30) continue;
      c.fillStyle = STAR[Math.min(3, Math.floor(b * 4))];
      c.fillRect(x, y, 2, 2);
      if (b > 0.95) {
        c.fillStyle = STAR[1];
        c.fillRect(x - 2, y, 2, 2); c.fillRect(x + 2, y, 2, 2); c.fillRect(x, y - 2, 2, 2); c.fillRect(x, y + 2, 2, 2);
      }
    }

    // Blutmond mit Schein
    const [mx, my, mr] = MOON;
    dither(c, mx - 280, my - 280, 560, 560, (x, y) => Math.hypot(x - mx, y - my) / 270, bands([
      [0, '#d0301e', 0.55], [0.3, '#a01a1c', 0.28], [0.6, '#7a1018', 0.1], [1, '#5a0a10', 0],
    ], 7));
    const DISC = bands([[0, '#ffb088'], [0.3, '#ec6a48'], [0.65, '#b82a1e'], [1, '#5a0c10']], 7);
    dither(c, mx - mr - 2, my - mr - 2, mr * 2 + 4, mr * 2 + 4, (x, y) => {
      if (Math.hypot(x - mx, y - my) > mr) return null;
      return Math.hypot(x - (mx - 18), y - (my - 20)) / (mr * 1.5);
    }, DISC);
    [[-18, -6, 11], [16, 14, 9], [8, -24, 6], [-8, 24, 8], [28, -8, 5]].forEach(([dx, dy, q]) => pixEllipse(c, mx + dx, my + dy, q, q * 0.8, '#9a2418'));

    // Wolkenbank über der Mitte, vom Mond rot angestrahlt (Hintergrund für Baals Schatten)
    const cloudRow = (y0, x0, x1, col, seed) => {
      const rr = mulberry32(seed);
      for (let x = x0; x < x1; x += 2) {
        const v = Math.sin(x * 0.021 + seed) * 6 + Math.sin(x * 0.067 + seed * 2) * 3;
        const th = snap(8 + v + rr() * 2);
        if (th > 2) box(c, x, y0 - th / 2, 2, th, col);
      }
    };
    for (let i = 0; i < 11; i++) {
      const y0 = 18 + i * 22, span = 360 - Math.abs(i - 4) * 22;
      cloudRow(y0, KEEP_X - span, KEEP_X + span, i % 2 ? '#2a0c16' : '#3a1018', 50 + i);
    }
    cloudRow(150, 0, 380, '#1c0a14', 71);
    cloudRow(132, 40, 300, '#2a0c16', 72);
    cloudRow(186, 560, 960, '#1c0a14', 73);
    cloudRow(210, 640, 960, '#2a0c16', 74);

    // Baal ragt als riesiger Schatten hinter dem Logo auf: Hörner, Kopf und Schultern
    // (der Rumpf gibt Logo und Menü einen dunklen Grund, die Augen stehen frei über dem Logo)
    const SH = '#0a0408', RIM = '#6a1a1c';
    const shape = (dy, draw) => { c.save(); c.translate(0, dy); draw(); c.restore(); };
    const horn = (s) => {
      c.beginPath();
      c.moveTo(KEEP_X + s * 40, 58);
      c.quadraticCurveTo(KEEP_X + s * 150, 66, KEEP_X + s * 196, -24);
      c.quadraticCurveTo(KEEP_X + s * 176, 36, KEEP_X + s * 48, 30);
      c.closePath(); c.fill();
    };
    const body = () => {
      c.beginPath();
      c.moveTo(KEEP_X - 46, 96);
      c.quadraticCurveTo(KEEP_X - 120, 104, KEEP_X - 210, 150);
      c.quadraticCurveTo(KEEP_X - 250, 180, KEEP_X - 262, 280);
      c.lineTo(KEEP_X + 262, 280);
      c.quadraticCurveTo(KEEP_X + 250, 180, KEEP_X + 210, 150);
      c.quadraticCurveTo(KEEP_X + 120, 104, KEEP_X + 46, 96);
      c.closePath(); c.fill();
      ell(c, KEEP_X, 66, 52, 50); c.fill();
      // Kinnbart aus Flammenzacken
      c.beginPath(); c.moveTo(KEEP_X - 30, 100); c.lineTo(KEEP_X, 136); c.lineTo(KEEP_X + 30, 100); c.closePath(); c.fill();
    };
    c.fillStyle = '#9a3424';                 // Hörner fangen das Mondlicht
    shape(-4, () => { horn(-1); horn(1); });
    c.fillStyle = RIM;
    shape(-2, () => { horn(-1); horn(1); body(); });
    shape(0, () => { c.translate(-2, 0); body(); });
    shape(0, () => { c.translate(2, 0); body(); });
    c.fillStyle = SH;
    horn(-1); horn(1); body();
    // Krone aus Zacken auf der Stirn
    for (const [dx, hh] of [[-30, 14], [-15, 20], [0, 28], [15, 20], [30, 14]]) {
      for (let s = 0; s <= 8; s += 2) {
        const k = snap(hh * (1 - Math.abs(s - 4) / 5));
        box(c, KEEP_X + dx - 4 + s, 24 - k, 2, k + 2, SH);
      }
      box(c, KEEP_X + dx, 24 - hh - 2, 2, 2, RIM);
    }
    // Dunst über dem Rumpf, damit er nach unten im Himmel aufgeht
    dither(c, KEEP_X - 280, 160, 560, 120, (x, y) => (y - 160) / 120,
      bands([[0, '#220a16', 0], [1, '#3a0e16', 0.85]], 5));
    // Augenhöhlen (das Glimmen zeichnet drawTitleScene)
    for (const [ex, ey] of EYES) box(c, ex - 12, ey - 4, 24, 8, '#1e0608');
  }

  /* ---------- Ferne: Bergkämme und das Höllengemäuer ---------- */
  function far(c, w, h) {
    // hinterer Kamm, vom Horizont rot gesäumt
    fillRidge(c, w, h, ridge(HORIZON - 40, 22, 12, 4, 5), '#1e0a12', '#5a1a18');
    // Gemäuer auf dem Kamm
    const COL = '#0c050a', RIM = '#4a1214';
    box(c, KEEP_X - 120, KEEP_BASE - 34, 240, 40, COL);
    for (let x = KEEP_X - 120; x < KEEP_X + 120; x += 12) box(c, x, KEEP_BASE - 40, 6, 6, COL);   // Zinnen
    TOWERS.forEach(([dx, th, tw]) => {
      const x0 = snap(KEEP_X + dx - tw / 2);
      box(c, x0, KEEP_BASE - th, tw, th, COL);
      box(c, x0 + tw - 2, KEEP_BASE - th + 6, 2, th - 10, RIM);
      // Spitzdach in Stufen, mit Dorn
      for (let s = 0; s < tw + 8; s += 2) {
        const hh = snap((1 - Math.abs(s - (tw + 8) / 2) / ((tw + 8) / 2)) * tw * 1.5);
        box(c, x0 - 4 + s, KEEP_BASE - th - hh, 2, hh, COL);
      }
      box(c, snap(x0 + tw / 2 - 1), KEEP_BASE - th - snap(tw * 1.5) - 14, 2, 16, COL);
    });
    // Tor: glühender Bogen
    box(c, KEEP_X - 12, KEEP_BASE - 24, 24, 24, '#ff6a20');
    box(c, KEEP_X - 8, KEEP_BASE - 28, 16, 4, '#ff6a20');
    box(c, KEEP_X - 6, KEEP_BASE - 18, 12, 18, '#ffd060');
    // vorderer Kamm, dunkler
    fillRidge(c, w, h, (x) => {
      const d = Math.abs(x - KEEP_X);
      return ridge(HORIZON - 6, 14, 8, 3, 9)(x) + (d < 150 ? (150 - d) * 0.12 : 0);
    }, '#10060c', '#2a0c10');
    // Glutdunst am Horizont
    dither(c, 0, HORIZON - 70, w, 90, (x, y) => 1 - (y - (HORIZON - 70)) / 90,
      bands([[0, '#c83a14', 0.3], [0.5, '#8a1a10', 0.12], [1, '#5a0a08', 0]], 4), true);
  }

  /* ---------- Mitte: Ruinen als Rahmen links und rechts ---------- */
  function mid(c, w, h) {
    const COL = '#1a1220', COL_L = '#2c2034', COL_D = '#110c16', RIM = '#5a1c22';
    const column = (x, cw, top, broken, rimLeft) => {
      const base = 520;
      box(c, x - 8, base - 18, cw + 16, 18, COL);
      box(c, x - 8, base - 18, cw + 16, 2, COL_L);
      if (broken) {
        c.fillStyle = COL;
        c.beginPath();
        c.moveTo(x, base); c.lineTo(x, top + 12);
        c.lineTo(x + cw * 0.25, top - 8); c.lineTo(x + cw * 0.5, top + 10);
        c.lineTo(x + cw * 0.8, top); c.lineTo(x + cw, top + 18);
        c.lineTo(x + cw, base); c.closePath(); c.fill();
      } else {
        box(c, x, top, cw, base - top, COL);
        box(c, x - 8, top - 12, cw + 16, 12, COL);
        box(c, x - 8, top - 12, cw + 16, 2, COL_L);
      }
      for (let fx = x + 6; fx < x + cw - 4; fx += 8) box(c, fx, top + 16, 2, base - top - 40, COL_D);
      box(c, rimLeft ? x : x + cw - 2, top + 8, 2, base - top - 28, RIM);   // roter Mondschein
    };
    // Banner: zerfetztes Tuch mit Blutrune
    const banner = (x, y, bw, bh) => {
      box(c, x - 6, y - 4, bw + 12, 4, '#2a1a12');
      c.fillStyle = '#4a0a0e';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + bw, y);
      for (let s = 0; s <= 6; s++) c.lineTo(x + bw - s * bw / 6, y + bh - (s % 2 ? 18 : 0) - (s === 3 ? 10 : 0));
      c.closePath(); c.fill();
      box(c, x, y, 2, bh - 16, '#6a1218');
      const cx = x + bw / 2, cy = y + bh * 0.4;
      box(c, cx - 2, cy - 18, 4, 36, '#a02018');
      box(c, cx - 12, cy - 6, 24, 4, '#a02018');
      box(c, cx - 8, cy + 10, 4, 6, '#a02018'); box(c, cx + 4, cy + 10, 4, 6, '#a02018');
    };

    column(18, 52, 150, true, false);
    column(104, 30, 300, true, false);
    box(c, 0, 132, 140, 12, COL); box(c, 0, 132, 140, 2, COL_L);       // Querbalken
    banner(30, 146, 40, 150);
    column(890, 52, 120, false, true);
    column(836, 28, 330, true, true);
    banner(894, 140, 40, 130);
    // Trümmer am Fuß
    for (const [x, bw, bh] of [[150, 30, 14], [180, 18, 10], [780, 26, 12], [742, 16, 8]]) {
      box(c, x, 520 - bh, bw, bh, COL); box(c, x, 520 - bh, bw, 2, COL_L);
    }
  }

  /* ---------- Boden: Ebene mit Lavarissen, Felsvorsprünge für die Barbaren ---------- */
  function ground(c, w, h) {
    // Ebene vor dem Gemäuer
    dither(c, 0, HORIZON, w, h - HORIZON, (x, y) => (y - HORIZON) / (h - HORIZON), bands([
      [0, '#3a1412'], [0.25, '#24100e'], [0.6, '#140a0c'], [1, '#08050a'],
    ], 7));
    // Lava (heller Kern)
    strokeCracks(c, 2, '#5a1408');
    strokeCracks(c, 0, '#ff6a20');
    strokeCracks(c, -2, '#ffd060');

    // Felsvorsprünge (links/rechts), Oberkante = Standhöhe
    const ledge = (x0, x1, dir) => {
      const r = mulberry32(x0 + 7);
      c.fillStyle = '#100a10';
      c.beginPath();
      c.moveTo(x0, h);
      const pts = [];
      for (let x = x0; x <= x1; x += 10) {
        const inner = dir > 0 ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0);   // 0 außen … 1 zur Mitte
        const y = LEDGE_Y + (inner > 0.75 ? (inner - 0.75) * 160 : 0) + (r() - 0.5) * 3;
        pts.push([x, y]);
        c.lineTo(x, y);
      }
      c.lineTo(x1, h); c.closePath(); c.fill();
      // Kante: rot vom Lavaschein
      for (const [x, y] of pts) { box(c, x, y, 10, 2, '#4a1a16'); box(c, x, y + 2, 10, 2, '#24100e'); }
      // Schichtung
      for (let i = 0; i < 14; i++) {
        const x = x0 + r() * (x1 - x0), y = LEDGE_Y + 16 + r() * 50;
        box(c, x, y, 14 + r() * 24, 2, '#08050a');
      }
    };
    ledge(-10, 330, 1);
    ledge(630, 970, -1);

    // Schädel und Klingen im Fels
    const skull = (x, y) => {
      box(c, x - 6, y - 8, 14, 10, '#8a8274'); box(c, x - 6, y - 8, 14, 2, '#b0a896');
      box(c, x - 4, y - 4, 4, 2, '#0a080c'); box(c, x + 2, y - 4, 4, 2, '#0a080c');
    };
    skull(232, LEDGE_Y + 2); skull(268, LEDGE_Y + 2); skull(706, LEDGE_Y + 2);
    const blade = (x, y, lean) => {
      for (let i = 0; i < 40; i += 2) box(c, x + Math.round(i * lean / 2) * 2, y - i, 4, 2, i < 4 ? '#3a3440' : '#8a8494');
      box(c, x + Math.round(40 * lean / 2) * 2 - 8, y - 44, 20, 4, '#5a4030');
      box(c, x + Math.round(46 * lean / 2) * 2, y - 56, 4, 12, '#3a2414');
    };
    blade(52, LEDGE_Y + 4, 0.15);
    blade(910, LEDGE_Y + 4, -0.2);
  }

  function groundGlow(c) {
    strokeCracks(c, 16, 'rgba(255,80,20,0.14)');
    strokeCracks(c, 8, 'rgba(255,170,60,0.22)');
  }

  return { sky, far, mid, ground, groundGlow, MOON, EYES, WINDOWS, HEROES_AT, KEEP_X, KEEP_BASE, LEDGE_Y };
}
