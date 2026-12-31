'use strict';

/* =========================================================
   Vorspann „Der rote Mond“: fünf eigene Bilder, eines je Zeile
   (story.lines in js/i18n.js).
     0 Der Schläfer      Baal, versteinert auf seinem Thron, vor ihm die Kerzen der Betenden
     1 Der rote Mond     Blut läuft über den Mond, aus dem Tor des Gemäuers ziehen die Fackeln
     2 Die Horden        Wald, Moor und Stollen speien ihre Brut aus, dahinter brennen die Ruinen
     3 Der eine          der gewählte Barbar auf dem gestürzten Götzen vor der Mondscheibe
     4 Der Abstieg       die Treppe in die Tiefe; dort schlägt Baal die Augen auf
   Dazu die drei Enden mit der Schicksalswahl und die Storybilder vor den Stufen Hart (Aschenacht) und Albtraum (Baals Traum).
   Ebenen in Einheiten des 960×540-Spielraums (halb so groß gebacken, 15-Bit-Farben) wie js/backdrops.js, aber breiter als
   das Bild: PAD Einheiten je Seite für die Kamerafahrt. Sichtbar ist der Streifen zwischen den Kinobalken (y 56 bis rund 428).
   Die Pinsel kommen aus js/render.js (P) und js/backdrops.js (K).
   ========================================================= */

function makeStoryArt(P, K) {
  const { snap, box, dither, bands, pixEllipse, makeLayer, glow, makeGlow, stepA, SOUL_COL } = P;
  const { hash, noise, join, perLine, litStone, masonry } = K;
  const PAD = 40, LW = VIEW_W + PAD * 2, MX = LW / 2, BOT = 430;      // Breite und Mitte einer Ebene, Unterkante des Bildes
  const layer = (fn, hard) => makeLayer(LW, VIEW_H, fn, hard);
  const ease = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  // Ebene zeichnen: pan = Lage der Kamera (Einheiten), par = Anteil der Ebene daran
  const put = (c, l, pan, par, dy = 0) => c.drawImage(l.c, snap(-PAD - pan * par), snap(dy), l.w, l.h);

  /* =========================================================
     Plastische Formen aus mehreren Stoffen: wie relief in js/backdrops.js, aber dist(x, y, z) setzt nebenbei mat (Stoff), und ein
     zweites Licht (lamp) wird getrennt gerechnet. draw rastert je Stoff mit eigener Farbreihe, light legt das zweite Licht darüber
     ========================================================= */
  let mat = 0;
  function sculpt(o) {
    const { R, U, V } = o.axes, S = o.s, B = o.box, dist = o.dist, N = B.w * B.h, far = 4.2;
    const turn = ([r, u, v]) => { const q = [0, 1, 2].map((i) => R[i] * r + U[i] * u + V[i] * v), n = Math.hypot(...q); return q.map((a) => a / n); };
    const key = turn(o.key), fill = turn(o.fill), lamp = o.lamp;
    const from = (X, Y, i) => R[i] * X / S - U[i] * Y / S + V[i] * far;
    const kk = new Float32Array(N).fill(-1), gg = new Float32Array(N), mm = new Uint8Array(N), BL = 16, reach = BL * 0.71 / S + 0.03, starts = new Map();
    const start = (X, Y) => {
      const bx = Math.floor(X / BL), by = Math.floor(Y / BL), id = by * 4096 + bx + 2048;
      let t = starts.get(id);
      if (t !== undefined) return t;
      const a = [0, 1, 2].map((i) => from((bx + 0.5) * BL, (by + 0.5) * BL, i));
      t = 0;
      for (let i = 0; i < 44; i++) {
        const d = dist(a[0] - V[0] * t, a[1] - V[1] * t, a[2] - V[2] * t) - reach;
        if (d < 0.01) break;
        t += d * 0.9;
        if (t > far * 2) { t = -1; break; }
      }
      starts.set(id, t);
      return t;
    };
    function pixel(X, Y, q) {
      let t = start(X, Y), d = 1, near = 1;
      if (t < 0) return;
      const ax = from(X, Y, 0), ay = from(X, Y, 1), az = from(X, Y, 2);
      for (let i = 0; i < 48 && t < far * 2; i++) { d = dist(ax - V[0] * t, ay - V[1] * t, az - V[2] * t); if (d < near) near = d; if (d < 0.008) break; t += d * 0.9; }
      if (d > 0.02) { if (near < 0.018) { kk[q] = 0; mm[q] = 0; } return; }
      const x = ax - V[0] * t, y = ay - V[1] * t, z = az - V[2] * t, m = mat, e = 0.012;
      let nx = dist(x + e, y, z) - d, ny = dist(x, y + e, z) - d, nz = dist(x, y, z + e) - d;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const ao = clamp(0.25 + (dist(x + nx * 0.08, y + ny * 0.08, z + nz * 0.08) / 0.08 + dist(x + nx * 0.25, y + ny * 0.25, z + nz * 0.25) / 0.25) * 0.42, 0, 1);
      const shade = (lx, ly, lz, end) => { let s = 1; for (let h, r = 0.08, i = 0; i < 9 && r < end; i++) { h = dist(x + lx * r, y + ly * r, z + lz * r); s = Math.min(s, h * 9 / r); if (s <= 0) return 0; r += Math.max(0.06, h); } return s; };
      const k = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]), f = Math.max(0, nx * fill[0] + ny * fill[1] + nz * fill[2]);
      mat = m;
      const tone = o.tint(x, y, z, m, ny);      // negativ = leuchtet selbst; tint darf auch den Stoff (mat) wechseln
      mm[q] = mat;
      if (tone < 0) { kk[q] = -tone; return; }
      kk[q] = clamp((0.05 + (k > 0 ? k * shade(...key, 1.8) : 0) * 0.95 + f * o.fillK) * ao * tone, 0.001, 1);
      if (lamp) {
        const lx = lamp[0] - x, ly = lamp[1] - y, lz = lamp[2] - z, l = Math.sqrt(lx * lx + ly * ly + lz * lz), g = Math.max(0, (nx * lx + ny * ly + nz * lz) / l);
        gg[q] = g > 0 ? g * shade(lx / l, ly / l, lz / l, Math.min(1.4, l)) * Math.exp(-l / lamp[3]) * ao * (0.4 + tone * 0.6) : 0;
      }
    }
    let rows = 0;
    const bake = (n) => { for (const end = Math.min(B.h, rows + n); rows < end; rows++) for (let i = 0; i < B.w; i++) pixel(B.x + i * 2 + 1, B.y + rows * 2 + 1, rows * B.w + i); };
    const at = (cx, cy) => (X, Y) => ((Y - cy - B.y) >> 1) * B.w + ((X - cx - B.x) >> 1);
    return {
      warm: () => { bake(6); return rows < B.h; },
      pt: (cx, cy, x, y, z) => [cx + (x * R[0] + y * R[1] + z * R[2]) * S, cy - (x * U[0] + y * U[1] + z * U[2]) * S],
      // pals: Stoff → Farbreihe (null = auslassen)
      draw(c, cx, cy, pals, gain = 1) {
        bake(B.h);
        const i = at(cx, cy);
        pals.forEach((cols, m) => cols && dither(c, cx + B.x, cy + B.y, B.w * 2, B.h * 2, (X, Y) => { const q = i(X, Y); return kk[q] < 0 || mm[q] !== m ? null : kk[q] * gain; }, cols));
      },
      light(c, cx, cy, cols, gain = 1) { bake(B.h); const i = at(cx, cy); dither(c, cx + B.x, cy + B.y, B.w * 2, B.h * 2, (X, Y) => { const q = i(X, Y); return kk[q] < 0 ? null : gg[q] * gain * (mm[q] === HAIR || mm[q] === IRON ? 0.5 : 1); }, cols, true); },
    };
  }

  /* ---- Baals Haupt ---- wie an der Figur (tools/sprite-generator.js, baHaupt): Stiergott mit geringelten Hörnern, Krone, Nasenring und
     Hauern. droop = 1: er liegt auf dem Rücken, der Bart sinkt zur Brust. wide: für schräge Blicke, sonst springt der
     Strahl seitlich über den Kopf hinweg. x zur Seite (gespiegelt), y nach oben, z zum Betrachter. open = Maul 0…1, awake = Augen offen */
  const SKIN = 0, HORN = 1, GOLD = 2, HAIR = 3, EYE = 4, MAW = 5, IRON = 6, LID = 7;
  const strand = (x, y, z) => Math.abs(Math.sin(x * 9.5 + Math.sin(y * 4.2 + x * 3) * 0.9 + z * 3));      // Strähnen von Mähne und Bart: 0 in der Furche, 1 obenauf
  function baalForm({ open = 0, awake = false, body = true, droop = 0, wide = false }) {
    const B = K.ball, C = K.cap, o = open * 0.42;
    const skull = B(0, 0.36, -0.12, 0.78, 0.84, 0.92), face = B(0, -0.2, 0.26, 0.64, 0.62, 0.6), brow = C([0.06, 0.12, 0.98], 0.12, [0.68, 0.46, 0.48], 0.15), nose = C([0, 0.2, 0.9], 0.1, [0, -0.2, 1.18], 0.17);
    const wing = B(0.17, -0.25, 1.1, 0.13, 0.11, 0.14), hole = B(0.11, -0.33, 1.27, 0.055, 0.045, 0.08), cheek = C([0.4, -0.16, 0.76], 0.15, [0.68, 0, 0.28], 0.14), lip = C([0, -0.5, 1.02], 0.1, [0.42, -0.5, 0.7], 0.12);
    const socket = B(0.35, 0.05, 0.94, 0.22, 0.12, 0.3), ball = B(0.35, 0.03, 0.72, 0.21, 0.15, 0.17), jaw = C([0, -0.84 - o, 0.74], 0.21, [0.44, -0.6 - o * 0.7, 0.3], 0.22), maw = B(0, -0.64 - o * 0.52, 0.98, 0.37 + o * 0.16, 0.05 + o * 0.78, 0.46), w = o * 0.2;
    const tusk = [C([0.29 + w, -0.76 - o, 0.94], 0.1, [0.42 + w, -0.54 - o, 1.1], 0.08), C([0.42 + w, -0.54 - o, 1.1], 0.08, [0.42 + w, -0.2 - o, 1.16], 0.012)], fang = C([0.27, -0.5, 1.0], 0.075, [0.25, -0.86, 1.04], 0.01), tooth = C([0.1, -0.52, 1.08], 0.05, [0.1, -0.68, 1.1], 0.01), low = C([0.15, -0.8 - o, 0.96], 0.055, [0.15, -0.6 - o, 1.0], 0.01);
    const mane = B(0, -0.12, -0.34, 1.12, 1.24, 0.7), beard = C([0, -1.0 - o * 1.25, 0.62 - o * 0.5 - droop * 0.2], 0.3, [0, -1.66 - o + droop * 0.1, 0.62 - droop * 0.84], 0.08), side = C([0.5, -0.78 - o * 0.8, 0.34 - o * 0.2], 0.2, [0.3, -1.4 - o, 0.6], 0.06), ear = C([0.78, 0.18, 0.02], 0.13, [1.14, 0.02, 0.06], 0.03);
    const cap = B(0, 0.34, -0.1, 0.89, 0.96, 1.04), spike = [0, 0.62, 1.2].map((a, i) => C([Math.sin(a) * 0.8, 0.84, Math.cos(a) * 0.92 - 0.06], 0.1, [Math.sin(a) * 0.94, 1.36 - i * 0.12, Math.cos(a) * 1.06 - 0.06], 0.012)), gem = B(0, 0.72, 0.9, 0.1, 0.12, 0.1);
    const HP = [[0.6, 0.6, -0.08, 0.3], [1.1, 0.74, -0.06, 0.275], [1.62, 0.74, 0.06, 0.225], [2.08, 0.98, 0.2, 0.15], [2.3, 1.5, 0.3, 0.02]], horn = HP.slice(1).map((b, i) => C(HP[i], HP[i][3], b, b[3]));
    const chest = B(0, -2.7, -0.3, 1.9, 1.4, 0.95), pec = B(0.62, -2.5, 0.3, 0.72, 0.6, 0.5), neck = C([0, -0.9, -0.1], 0.62, [0, -1.8, -0.2], 0.9), arm = C([1.95, -1.9, -0.3], 0.66, [2.5, -3.2, 0.1], 0.6), plate = B(1.74, -1.66, -0.2, 0.96, 0.62, 0.86);
    const prong = [[1.2, -1.2, 0.2, 1.3, -0.62], [1.75, -1.1, 0.1, 1.95, -0.4], [2.3, -1.3, 0.05, 2.62, -0.74]].map(([x, y, z, u, v]) => C([x, y, z], 0.16, [u, v, z + 0.05], 0.015));
    return (px, y, z) => {
      const x = Math.abs(px);
      let d, m = SKIN, e;
      const take = (v, n) => { if (v < d) { d = v; m = n; } };
      // Leib und Schulterstücke
      d = body && y < -0.7 ? join(join(chest(x, y, z), neck(x, y, z), 0.3), pec(x, y, z), 0.08) : 9;
      if (body && y < -0.2) { d = join(d, arm(x, y, z), 0.12); take(Math.max(plate(x, y, z), -1.9 - y + x * 0.1) - 0.03 * Math.max(0, Math.sin(y * 13 + x * 2)), IRON); for (const p of prong) take(p(x, y, z), HORN); }
      if (y > -2.4 && x < 1.5) {
        // Mähne und Bart in Strähnen
        const lock = 0.085 * strand(x, y, z) - 0.04;
        e = Math.max(mane(x, y, z), z - 0.42) - lock; if (y < 0.7) take(e * 0.9, HAIR);
        if (y < -0.5) take((join(beard(x, y, z), side(x, y, z), 0.12) - lock * 1.2) * 0.9, HAIR);
        let h = join(join(skull(x, y, z), face(x, y, z), 0.2), cheek(x, y, z), 0.09);
        h = join(h, brow(x, y, z), 0.05); h = join(h, nose(x, y, z), 0.05); h = join(h, wing(x, y, z), 0.04); h = join(h, lip(x, y, z), 0.06); h = join(h, jaw(x, y, z), 0.07); h = join(h, ear(x, y, z), 0.05);
        const cut = Math.min(socket(x, y, z), hole(x, y, z)), gap = maw(x, y, z);
        h = -join(-h, cut, 0.03);
        const inside = -gap > h - 0.004;
        h = -join(-h, gap, 0.03);
        take(h, inside && gap < 0.03 ? MAW : y > 0.76 && z < 0.7 ? HAIR : SKIN);
        const by = ball(x, y, z), slit = Math.abs(y + 0.03 - (x - 0.35) * 0.3);
        if (awake) take(by, EYE); else take(by - 0.07, slit < 0.022 ? MAW : LID);
        for (const p of tusk) take(p(x, y, z), HORN);
        if (open > 0.1) { take(fang(x, y, z), HORN); take(tooth(x, y, z), HORN); take(low(x, y, z), HORN); }
        // Nasenring, Krone mit Zacken und Stein
        take(Math.hypot(Math.hypot(x, y + 0.5) - 0.17, z - 1.22 - (y + 0.5) * 0.12) - 0.036, GOLD);
        if (y > 0.3) { e = Math.max(cap(x, y, z), Math.abs(y - 0.72 - z * 0.05) - 0.12); take(e, GOLD); take(Math.max(cap(x, y, z) - 0.03, Math.abs(Math.abs(y - 0.72 - z * 0.05) - 0.11) - 0.025), GOLD); for (const p of spike) take(p(x, y, z), GOLD); take(gem(x, y, z), EYE); }
      }
      if (wide && x >= 1.5 && y > -2.4) take(x - 1.2, SKIN);
      if (y > 0) {
        e = 9;
        for (let i = 0; i < horn.length; i++) e = join(e, horn[i](x, y, z), 0.05);
        if (e < 0.2) { const u = x * 0.9 + y * 0.6; if (Math.abs(x - 1.0) < 0.09 || Math.abs(x - 1.62) < 0.05) take(e - 0.03, GOLD); else take(e - 0.018 * Math.sin(u * 30), HORN); } else take(e, HORN);
      }
      mat = m;
      return d * 0.86;
    };
  }

  /* =========================================================
     0 Der Schläfer
     ========================================================= */
  const VAULT = {
    wall: bands([[0, '#05040a'], [0.25, '#0c0a16'], [0.5, '#1a1626'], [0.75, '#322a3c'], [0.92, '#5a4a58'], [1, '#8a7478']], 14),
    stone: bands([[0, '#050409'], [0.16, '#110e18'], [0.36, '#262230'], [0.58, '#474252'], [0.8, '#7c7480'], [1, '#c8bcb8']], 16),
    horn: bands([[0, '#07060a'], [0.3, '#24202a'], [0.6, '#5c5460'], [0.85, '#9a8e90'], [1, '#e0d2c4']], 13),
    gold: bands([[0, '#0a0708'], [0.3, '#2a2020'], [0.6, '#5e4838'], [0.85, '#a08050'], [1, '#f0d090']], 12),
    iron: bands([[0, '#040307'], [0.4, '#14121a'], [0.75, '#3a3644'], [1, '#8e8896']], 11),
    candle: bands([[0, '#6a200c', 0], [0.12, '#7a280e', 0.34], [0.35, '#b04a18', 0.52], [0.65, '#e88a34', 0.66], [1, '#ffd890', 0.85]], 9),
    near: bands([[0, '#030206'], [0.5, '#0a0710'], [0.8, '#1c1118'], [1, '#6a3420']], 9),
  };
  const SLEEP = { at: [MX, 214], s: 82 };
  const sleeper = sculpt({
    dist: baalForm({}), axes: K.axes({ yaw: 0, pitch: -0.08, roll: 0.06 }), s: SLEEP.s, box: { x: -252, y: -150, w: 252, h: 190 },
    key: [-0.42, 0.66, 0.62], fill: [0.7, 0.2, 0.5], fillK: 0.12, lamp: [0, -2.6, 3, 2.2],
    tint(x, y, z, m, up) {
      // Staub liegt auf allem, was nach oben zeigt; Risse, wo der Stein über der Haut gesprungen ist
      const grain = 0.62 + 0.5 * noise(x * 7 + z * 5 + 40, y * 8 + 9) + 0.18 * noise(x * 19, y * 19 + z * 7), crack = Math.abs(noise(x * 2.2 + z + 52, y * 2.4 + 31) - 0.5) < 0.016 ? 0.25 : 1;
      return grain * crack * (0.86 + Math.max(0, up) * 0.4) * (m === MAW ? 0.2 : m === HAIR ? 0.34 + 0.6 * strand(x, y, z) : m === LID ? 1.5 : 1);
    },
  });

  // Bündelpfeiler mit Spitzbogenansatz; lx = Seite, von der das Licht kommt
  function pillar(c, x, hw, top, foot, seed, tone, cols, lx, rim = 0.4) {
    litStone(c, x - hw * 2.4, top, hw * 4.8, foot - top, (X, Y) => {
      const v = Y - top, u = X - x, flare = v < 90 ? ((90 - v) / 90) ** 2 * hw * 1.3 : 0, base = foot - Y < 40 ? Math.floor((40 - foot + Y) / 10) * 3 : 0, half = hw + flare + base;
      if (Math.abs(u) > half) return null;
      const s = ((u / half + 1) * 2) % 1, round = 0.5 + (lx > x ? 1 : -1) * (s - 0.5) * 0.8;
      if (s < 0.09) return 0.02;
      return clamp(tone * (0.45 + round * 0.8) + (Math.abs(v - 104) < 5 ? 0.16 : 0) + (noise(X * 0.09, Y * 0.06 + seed) - 0.5) * 0.2 - (Math.abs(noise(X * 0.04 + seed, Y * 0.025) - 0.5) < 0.012 ? 0.2 : 0) + (Y % 38 < 2 ? -0.1 : 0), 0, 1);
    }, cols, lx, rim);
  }
  // Betender in Kutte, kniend; s = Größe, Kerzenlicht von rechts (dir = Blickrichtung)
  function monk(c, x, y, s, dir, cols) {
    const p = (pts, col) => K.poly(c, x, y, 0, pts.map(([a, b]) => [a * s * dir, b * s]), col, 2);
    p([[-9, 0], [-10, -7], [-5, -17], [1, -19], [6, -11], [7, 0]], cols);
    p([[-2, -16], [-2, -23], [3, -27], [8, -22], [7, -16]], cols);
    p([[2, -13], [10, -14], [11, -11], [3, -8]], cols);
  }
  // Glut unter den geschlossenen Lidern: er träumt
  const lidGlow = [-1, 1].map((s) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 0.2 + i * 0.05; return sleeper.pt(...SLEEP.at, s * x, -0.03 + (x - 0.35) * 0.3, 0.92); }));
  let flames0 = [];      // Kerzen: [x, y, Größe, Phase]
  function hallBack(c, cols = VAULT.wall, shaft = true) {
    const cy = 196;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {
      const d = Math.hypot(x - MX, (y - cy) * 1.1), a = Math.atan2(y - cy, x - MX);
      const bay = ((x - MX + 2600) % 130) - 65, arch = K.ogive(bay, y, 40, 190, 420);
      let k = masonry(x, y, 30, 15, 5, 0.3) - 0.04 + 0.16 * Math.exp(-(((d - 190) / 120) ** 2)) - Math.abs(x - MX) / 2600;
      if (arch > 0) k = arch < 3 ? 0.44 : 0.1 + 0.1 * Math.exp(-((y - 420) ** 2) / 9000); else if (arch > -8) k = 0.38 - (arch < -5 ? 0.24 : 0);
      // schwarze Sonne aus Stein hinter dem Haupt
      if (d < 214) {
        const ray = ((a / (Math.PI / 12)) % 1 + 1) % 1, tip = 176 + 34 * (1 - Math.abs(ray - 0.5) * 2);
        if (d < 150) k = d > 143 ? 0.62 : d > 138 ? 0.06 : d > 122 ? 0.34 + (Math.floor(a * 12) % 2 ? 0.1 : -0.1) : d > 118 ? 0.05 : 0.12 + (noise(x * 0.05, y * 0.05) - 0.5) * 0.12;
        else if (d < tip) k = 0.5 - (ray > 0.5 ? 0.24 : 0) - (d - 150) * 0.002; else if (d < tip + 5) k = 0.03;
      }
      return clamp(k + (noise(x * 0.03, y * 0.03 + 7) - 0.5) * 0.2 + (noise(x * 0.12, y * 0.012) - 0.5) * 0.1, 0, 1);
    }, cols);
    // Lichtschacht von links oben
    if (shaft) dither(c, 60, 40, 620, 380, (x, y) => { const u = (x - 60 - (y - 40) * 0.92) / 150; return u < 0 || u > 1 ? null : clamp(1 - (y - 40) / 400 - Math.abs(u - 0.5) * 0.7 + (noise(x * 0.05 - y * 0.05, 3) - 0.5) * 0.5, 0, 1); }, bands([[0, '#7a86b8', 0], [0.4, '#7a86b8', 0.07], [1, '#b8c0e8', 0.24]], 6), true);
    for (const [x, hw, t] of [[150, 26, 0.42], [890, 26, 0.36], [262, 17, 0.3], [780, 17, 0.26]]) pillar(c, x, hw, 40, 420, x, t, cols, MX, 0.36);
  }
  function hallMid(c) {
    const [X, Y] = SLEEP.at, S = VAULT;
    // Thronlehne
    litStone(c, X - 190, 90, 380, 340, (x, y) => { const u = Math.abs(x - X), top = 150 + (u > 150 ? -46 : 0) + (u - 150) * 0.2; if (u > 184 || y < top || u < 120) return null; return masonry(x, y, 26, 18, 9, 0.34) - (u > 176 ? 0.1 : 0); }, S.wall, X - 300, 0.4);
    sleeper.draw(c, X, Y, [S.stone, S.horn, S.gold, S.stone, S.iron, S.stone, S.iron, S.stone]);
    sleeper.light(c, X, Y, S.candle, 1.5);
    // Ketten halten ihn, Wurzeln und Weben haben ihn überwachsen
    for (const [a, b, sag, s] of [[[X - 330, 30], [X - 118, 330], 26, 11], [[X + 330, 30], [X + 118, 330], 26, 11], [[X - 200, 440], [X + 4, 372], -10, 11], [[X + 200, 440], [X + 4, 372], -10, 11]]) K.chain(c, K.sag(...a, ...b, sag), s, K.HELL.iron, X, 470, 0.66);
    const T = K.timber(0, 0, LW, VIEW_H), r = mulberry32(77);
    for (const [x0, x1, y1, rad] of [[404, 372, 224, 5], [444, 430, 128, 4], [628, 676, 250, 5], [560, 588, 120, 3.4], [340, 306, 190, 4], [712, 742, 180, 4]]) {
      T.path([[x0, 40, rad * 1.5], [x0 + (x1 - x0) * 0.2 + 8, 40 + (y1 - 40) * 0.4, rad * 1.1], [x1 + 6, 40 + (y1 - 40) * 0.75, rad * 0.8], [x1, y1, 1.2]], { seed: x0, rough: 0.2 });
      for (let i = 0; i < 2; i++) T.twig(r, lerp(x0, x1, 0.4 + i * 0.3), lerp(40, y1, 0.45 + i * 0.25), 1.2 + r() * 0.8, 34, rad * 0.5, 2, x0 + i);
    }
    T.paint(c, S.stone, { moon: [160, 20], reach: 520, fill: 0.26 });
    K.silk(c, X + 196, 176, [[X + 150, 116], [X + 196, 108], [X + 250, 140], [X + 262, 196], [X + 214, 236], [X + 160, 214]], 4, '#2c2a36', '#5a5666');
  }
  function hallFront(c) {
    const S = VAULT, r = mulberry32(31);
    flames0 = [];
    // Stufen vor dem Thron, vom Kerzenmeer beleuchtet
    dither(c, 0, 372, LW, 170, (x, y) => {
      const top = 378 + Math.abs(x - MX) * 0.03, d = y - top, st = Math.floor(d / 13), e = d - st * 13;
      if (d < 0 || (st === 0 && Math.abs(x - MX) > 210 + noise(x * 0.1, 2) * 16)) return null;
      return clamp((e < 3 ? 0.66 : 0.22) * (0.5 + 0.7 * Math.exp(-(((x - MX) / 260) ** 2))) + (noise(x * 0.08, y * 0.1) - 0.5) * 0.24, 0, 1);
    }, bands([[0, '#050307'], [0.3, '#150c10'], [0.55, '#3a1c16'], [0.8, '#8a4420'], [1, '#e8a050']], 12));
    for (let i = 0; i < 74; i++) {
      const q = r() * 2 - 1, x = MX + Math.sign(q) * Math.pow(Math.abs(q), 0.8) * 300, row = Math.floor(r() * 3), y = 380 + row * 13 + Math.abs(x - MX) * 0.03, h = 4 + r() * 13;
      box(c, x - 2, y - h, 4, h, '#7a5a40'); box(c, x - 2, y - h, 2, h, '#c89a68'); box(c, x - 4, y - 2, 8, 2, '#4a3026');
      flames0.push([x, y - h, 0.7 + r() * 0.6, r() * 9]);
    }
    const M = ['#050206', '#160a0c', '#b8602a'];
    for (const [x, y, s, d] of [[300, 418, 1.5, 1], [352, 408, 1.3, 1], [250, 432, 1.7, 1], [404, 420, 1.5, 1], [742, 418, 1.5, -1], [690, 409, 1.3, -1], [796, 432, 1.7, -1], [640, 422, 1.5, -1], [476, 434, 1.7, 1], [566, 435, 1.7, -1]]) monk(c, x, y, s, d, M);
    for (const [x, hw] of [[30, 40], [1010, 40]]) pillar(c, x, hw, 0, 470, x, 0.5, S.near, MX, 0.6);
  }

  /* =========================================================
     1 Der rote Mond
     ========================================================= */
  const MOON = { x: 452, y: 192, r: 134, n: 11 };
  const NIGHT = {      // je zwei Fassungen: unter fahlem Mond, unter Blut
    sky: [bands([[0, '#04050d'], [0.4, '#0b1022'], [0.7, '#1a2440'], [0.9, '#3a4a6c'], [1, '#6c80a4']], 14), bands([[0, '#090309'], [0.4, '#22080f'], [0.7, '#561016'], [0.9, '#a02a1c'], [1, '#e86a34']], 14)],
    rock: [bands([[0, '#04050a'], [0.3, '#0d121e'], [0.6, '#232c42'], [0.85, '#54648a'], [1, '#a8bce0']], 13), bands([[0, '#060307'], [0.3, '#1a090e'], [0.6, '#431219'], [0.85, '#9a2c20'], [1, '#ff8a4a']], 13)],
    keep: [bands([[0, '#030409'], [0.35, '#0a0e18'], [0.7, '#1e263a'], [1, '#8498c0']], 11), bands([[0, '#050206'], [0.35, '#13060b'], [0.7, '#36101a'], [1, '#ff7a40']], 11)],
    moon: [bands([[0, '#3a4660'], [0.3, '#6a7894'], [0.6, '#a4b0c4'], [0.85, '#d4dae0'], [1, '#f4f2e8']], 11), bands([[0, '#5c0c12'], [0.3, '#941c1a'], [0.6, '#cc3a26'], [0.85, '#f0703e'], [1, '#ffb27a']], 11)],
  };
  // Blut läuft von oben über die Scheibe; step 0…n: fahl … ganz rot
  const moonPic = (step) => makeLayer(MOON.r * 2 + 8, MOON.r * 2 + 8, (c, w) => {
    const R = MOON.r, m = w / 2, run = perLine((x) => 34 * noise(x * 0.05, 3) + 30 * Math.max(0, noise(x * 0.13, 9) - 0.42) * 3), edge = -R - 60 + step / MOON.n * (R * 2 + 70);
    const f = (x, y) => {
      const u = x - m, v = y - m, d = Math.hypot(u, v) / R;
      if (d > 1) return null;
      const sea = noise(x * 0.022 + 4, y * 0.026 + 8) * 0.6 + noise(x * 0.06, y * 0.07 + 20) * 0.4;
      let k = 0.86 - d * d * 0.42 - (sea > 0.52 ? (sea - 0.5) * 2 : 0) + (noise(x * 0.2, y * 0.2) - 0.5) * 0.12;
      for (const [a, b, r] of [[-40, -34, 17], [34, 18, 22], [-16, 52, 13], [58, -40, 11], [-66, 22, 12], [10, -74, 10]]) { const e = Math.hypot(u - a, v - b) / r; if (e < 1.12) k += e < 0.8 ? -0.13 : u - a + v - b > 0 ? 0.16 : -0.05; }
      return clamp(k, 0, 1);
    };
    const wet = (x, y) => y - m - edge - run(x);
    dither(c, 0, 0, w, w, (x, y) => (wet(x, y) < 0 ? null : f(x, y)), NIGHT.moon[0]);
    dither(c, 0, 0, w, w, (x, y) => { const q = wet(x, y), k = q < 0 ? f(x, y) : null; return k === null ? null : q > -7 && step < MOON.n ? k * 0.35 : k; }, NIGHT.moon[1]);
  });
  function moonSky(c, i) {
    const smoke = (x, y) => noise(x * 0.007 + 3, y * 0.024) * 0.6 + noise(x * 0.024, y * 0.07 + 5) * 0.4;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {
      const d = Math.hypot(x - MOON.x, y - MOON.y), near = Math.exp(-Math.max(0, d - MOON.r) / (i ? 170 : 90)), n = smoke(x, y), up = smoke(x + (MOON.x - x) * 0.05, y + (MOON.y - y) * 0.07);
      return clamp(0.12 + (y / 420) ** 2 * 0.2 + near * (i ? 0.46 : 0.34) + (n - 0.5) * 0.6 + clamp((n - up) * 4, -0.2, 0.4) * (0.2 + near), 0, 1);
    }, NIGHT.sky[i]);
    if (!i) K.stars(c, LW, 90, 12, ['#5a6a8a', '#8a9aba', '#d8e2f4'], 190);
  }
  // Das Gemäuer auf dem Felsen: [Mitte, halbe Breite, Spitze, Dach]
  const KEEP = [[622, 13, 236, 1], [648, 17, 200, 1], [680, 20, 162, 1], [718, 25, 126, 2], [758, 19, 172, 1], [788, 16, 206, 1], [816, 12, 236, 0], [598, 10, 256, 0]], KFOOT = 306, GATE = [706, 304];
  const keepWins = [];
  const hill = perLine((x) => { const d = Math.abs(x - 706); return 300 + Math.max(0, d - 110) * 0.42 + (noise(x * 0.03, 4) - 0.5) * 34 * Math.min(1, d / 130) + (noise(x * 0.12, 8) - 0.5) * 9; });
  // Serpentinen vom Tor herab in den Vordergrund
  const ROAD = [[706, 306], [672, 326], [734, 340], [776, 350], [690, 362], [560, 368], [452, 380], [540, 398], [650, 412], [700, 440]];
  const roadAt = (q) => { const n = ROAD.length - 1, i = Math.min(n - 1, Math.floor(q * n)), f = q * n - i; return [lerp(ROAD[i][0], ROAD[i + 1][0], f), lerp(ROAD[i][1], ROAD[i + 1][1], f)]; };
  function moonLand(c, i) {
    // ferne Zacken
    const far = perLine((x) => 316 - 60 * Math.abs(noise(x * 0.012, 21) - 0.5) * 2 - Math.abs(((x / 74) % 1) - 0.5) * 60 * noise(Math.floor(x / 74), 5));
    dither(c, 0, 200, LW, 340, (x, y) => (y < far(x) ? null : clamp(0.5 - (y - far(x)) / 260 + (noise(x * 0.05, y * 0.1) - 0.5) * 0.2 + (y - far(x) < 3 ? 0.18 : 0), 0, 0.74)), NIGHT.sky[i]);
    const G = K.crag(0, 200, LW, 340, 17, 1.2);
    dither(c, 0, 200, LW, 340, (x, y) => {
      const d = y - hill(x);
      if (d < 0) return null;
      const side = Math.exp(-(((x - MOON.x) / 300) ** 2));
      return clamp(G.lit(x, y, MOON.x + (x < MOON.x ? 60 : -60), 120, 330) * 1.1 + G.face(x, y) + (d < 3 ? 0.42 * side + 0.1 : 0) + clamp((y - 340) / 400, 0, 0.1), 0, 1);
    }, NIGHT.rock[i]);
    if (!i) keepWins.length = 0;
    // Mauern und Türme
    litStone(c, 572, 240, 280, 80, (x, y) => { const top = 268 + (Math.floor(x / 7) % 2 ? 5 : 0) + Math.abs(x - 706) * 0.06; return y < top || y > hill(x) + 4 ? null : clamp(masonry(x, y, 12, 7, 3, 0.26), 0, 1); }, NIGHT.keep[i], MOON.x, 0.5);
    [...KEEP].sort((a, b) => a[2] - b[2]).forEach(([x, hw, top, kind], n) => {
      litStone(c, x - hw - 12, top - 92, hw * 2 + 24, KFOOT - top + 102, (X, Y) => {
        const u = X - x, v = Y - top;
        if (Y > Math.max(KFOOT, hill(X) + 4)) return null;
        if (v < 0) { if (!kind) return null; const hh = hw * 3.1, q = 1 + v / hh; return q > 0 && Math.abs(u) < (hw + 2) * q ** 1.25 ? 0.2 - u * 0.006 - (Math.floor(-v / 9) % 2 ? 0.05 : 0) : Math.abs(u) < 1.2 && v > -hh - 10 ? 0.2 : null; }
        const lip = v < 12 ? 4 : 0;
        if (Math.abs(u) > hw + lip || (!kind && v < 5 && Math.floor(X / 6) % 2)) return null;
        // Hörner an den hohen Türmen
        return clamp(masonry(X + n * 30, Y, 11, 7, n, 0.24) + (lip ? 0.12 : 0) + (v > 8 && v < 14 ? -0.16 : 0) - Math.max(0, noise(X * 0.09, Y * 0.02 + n) - 0.6) * 0.4, 0, 1);
      }, NIGHT.keep[i], MOON.x, 0.5);
      if (kind > 1) for (const s of [-1, 1]) K.litLine(c, [[x + s * hw, top + 4], [x + s * (hw + 13), top - 4], [x + s * (hw + 17), top - 24]], 4, i ? ['#050206', '#2a0c12', '#ff7a40'] : ['#030409', '#141a28', '#8498c0']);
      if (!i) for (let y = top + 24; y < KFOOT - 30; y += 34) for (const s of hw > 18 ? [-1, 1] : [0]) if (hash(y | 0, x + s) > 0.25) keepWins.push([snap(x + s * hw * 0.42), snap(y), hash(x, y | 0) * 9]);
    });
    // Weg
    c.save(); c.globalCompositeOperation = 'source-atop';
    for (let q = 0; q < 1; q += 0.003) { const [x, y] = roadAt(q), w = 3 + q * 15; box(c, x - w, y - 1, w * 2, 2 + q * 3, hash(q * 999 | 0, 2) > 0.4 ? (i ? '#2a0c10' : '#161d2c') : (i ? '#4e181a' : '#263044')); }
    c.restore();
    const [gx, gy] = GATE;
    dither(c, gx - 18, gy - 42, 36, 44, (x, y) => (K.ogive(x - gx, y, 13, gy - 22, gy) > 0 ? 0 : K.ogive(x - gx, y, 17, gy - 24, gy) > 0 ? 1 : null), [NIGHT.keep[i][0], NIGHT.keep[i][7]]);
  }
  // Kamm im Vordergrund, darüber zieht die Horde
  const brink = perLine((x) => 410 + (noise(x * 0.012, 41) - 0.5) * 18 + (noise(x * 0.09, 44) - 0.5) * 5);
  function moonBrink(c) {
    const G = K.crag(0, 380, LW, 160, 29, 1);
    dither(c, 0, 380, LW, 160, (x, y) => { const d = y - brink(x); return d < 0 ? null : clamp(G.lit(x, y, MOON.x, 200, 300) * 0.8 + (d < 3 ? 0.5 * Math.exp(-(((x - MOON.x) / 380) ** 2)) : 0), 0, 1); }, NIGHT.rock[1]);
    const r = mulberry32(5), P2 = ['#050206', '#1c090d', '#a83420'];
    for (const [x, h, a] of [[90, 120, 0.1], [146, 84, -0.12], [896, 96, -0.1], [964, 130, 0.08], [330, 60, 0.14]]) { K.litLine(c, [[x, brink(snap(x) + 1) + 6], [x + a * h, brink(snap(x) + 1) - h]], 4, P2); K.skull(c, x + a * h, brink(snap(x) + 1) - h + 4, '#5a2a26', '#c8684a'); }
    for (let i = 0; i < 40; i++) { const x = snap(r() * LW) + 1; box(c, x, brink(x) - 3 - r() * 6, 2, 8, '#0a0406'); }
  }

  /* ---- Figuren der Horde ---- vorhandene Bögen, abgedunkelt und mit einer Lichtkante versehen (nur Compositing, kein Auslesen) */
  const figs = {};
  function fig(type, frame, flip, dark, rim, sx = 1, pal = 'normal') {
    const id = [type, frame, flip, dark, rim, sx, pal].join('|');
    if (figs[id]) return figs[id];
    const s = Sprites.get(type, frame, { flip, pal });
    if (!s) return null;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = s.cv.width + 2; cv.height = s.cv.height + 2; return cv; }, edge = mk(), a = edge.getContext('2d'), out = mk(), b = out.getContext('2d');
    a.drawImage(s.cv, 1, 1); a.globalCompositeOperation = 'source-in'; a.fillStyle = rim; a.fillRect(0, 0, edge.width, edge.height);
    b.drawImage(s.cv, 1, 1); b.globalCompositeOperation = 'source-atop'; b.fillStyle = dark; b.fillRect(0, 0, out.width, out.height);
    b.globalCompositeOperation = 'destination-over'; b.drawImage(edge, sx, 0); b.drawImage(edge, 0, -1);
    return (figs[id] = { cv: out, ax: s.ax + 1, ay: s.ay + 1 });
  }
  const putFig = (c, f, x, y) => { if (f) c.drawImage(f.cv, snap(x) - f.ax * 2, snap(y) - f.ay * 2, f.cv.width * 2, f.cv.height * 2); };
  const MARCH = [['ghoul', 44], ['ghoul', 40], ['brute', 74], ['cultist', 60], ['archer', 50], ['werewolf', 62], ['orcguard', 58], ['demon', 86], ['imp', 56], ['ghoul', 46], ['goblin', 48], ['colossus', 86], ['gravehound', 60], ['hellknight', 60], ['cultist', 50], ['troll', 84], ['drowned', 50]];
  const MARCH_W = MARCH.reduce((n, m) => n + m[1], 0);

  /* =========================================================
     2 Die Horden
     ========================================================= */
  const SIEGE = {
    sky: bands([[0, '#07040a'], [0.3, '#1a0c14'], [0.55, '#4a1a18'], [0.76, '#a03e1c'], [0.92, '#f08a34'], [1, '#ffd88a']], 15),
    town: bands([[0, '#050307'], [0.35, '#180b10'], [0.65, '#46201c'], [0.87, '#b8562a'], [1, '#ffc070']], 12),
    hill: bands([[0, '#050407'], [0.4, '#150d12'], [0.7, '#3a1f1e'], [0.9, '#8a4426'], [1, '#f0964a']], 12),
    wood: bands([[0, '#030605'], [0.25, '#0a1411'], [0.5, '#1c2f26'], [0.74, '#416049'], [0.9, '#8aa878'], [1, '#e0e8a8']], 13),
    fire: bands([[0, '#7a2c10', 0], [0.2, '#8a3814', 0.45], [0.6, '#d8742a', 0.62], [1, '#ffcc78', 0.85]], 7),
    bog: bands([[0, '#030707'], [0.3, '#0a1a1a'], [0.55, '#1c3a34'], [0.75, '#7a4a24'], [0.9, '#e0782c'], [1, '#ffd080']], 13),
    flesh: bands([[0, '#050a0a'], [0.3, '#142624'], [0.6, '#34544c'], [0.85, '#7aa08a'], [1, '#d8e8b8']], 11),
    rock: bands([[0, '#040409'], [0.25, '#0e0d1a'], [0.5, '#222038'], [0.72, '#454468'], [0.88, '#8480b4'], [1, '#d8d0f8']], 13),
  };
  const TOWNX = 540, TOWNY = 300;
  let townFires = [], townWins = [];
  function siegeSky(c) {
    const s = (x, y) => noise(x * 0.008 + y * 0.004, y * 0.02 + 9) * 0.6 + noise(x * 0.028, y * 0.05) * 0.4;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {
      const d = Math.hypot((x - TOWNX) * 0.62, y - TOWNY), near = Math.exp(-d / 120), n = s(x, y), low = s(x + (TOWNX - x) * 0.05, y + 12);
      return clamp(0.08 + near * 0.8 + (n - 0.5) * (0.34 + near * 0.5) + clamp((n - low) * 4, -0.2, 0.4) * (0.15 + near * 0.9), 0, 1);
    }, SIEGE.sky);
  }
  // brennende Stadt auf dem Hügel: Türme, Giebel, eine geborstene Kathedrale
  const TOWN = [[352, 14, 268, 0], [392, 20, 244, 1], [430, 13, 222, 2], [464, 24, 252, 1], [604, 30, 244, 1], [648, 15, 206, 2], [686, 22, 250, 1], [726, 13, 262, 0]];
  const townHill = perLine((x) => 292 + ((x - TOWNX) / 300) ** 2 * 60 + (noise(x * 0.04, 6) - 0.5) * 16);
  function siegeTown(c) {
    townFires = []; townWins = [];
    const bite = (x, n) => (noise(x * 0.16, n) - 0.5) * 34;
    TOWN.forEach(([x, hw, top, kind], n) => {
      litStone(c, x - hw - 6, top - 50, hw * 2 + 12, 130, (X, Y) => {
        const u = X - x, v = Y - top;
        if (Y > townHill(X) + 6) return null;
        if (kind === 1 && v < 0) return Math.abs(u) < hw * (1 + v / 34) && !(u > 2 && v < -8 + bite(X, n)) ? (((u + v) % 9 + 9) % 9 < 2 ? 0.05 : 0.2) : null;      // Giebel, Sparren
        if (Math.abs(u) > hw || v < (kind === 1 ? 0 : bite(X, n) * 0.6 + (Math.floor(X / 6) % 2 ? 4 : 0))) return null;
        const w = K.ogive(((u + 40) % 16) - 8, Y, 4, top + 24, top + 36);
        return w > 0 ? null : clamp(masonry(X, Y, 11, 6, n, 0.24), 0, 1);
      }, SIEGE.town, TOWNX, 0.55);
      townWins.push([x, top + 30, n]);
    });
    // Kathedrale: Giebel mit Fensterrose, ein Turm steht noch
    litStone(c, 480, 100, 124, 210, (x, y) => {
      const u = x - 540, top = u < -26 ? 152 + (Math.floor(x / 7) % 2 ? 6 : 0) - (u < -30 && u > -56 ? (28 - Math.abs(u + 43)) * 1.9 : 0) : u < 30 ? 204 + Math.abs(u - 2) * 0.9 : 220 + (u - 30) * 1.1 + bite(x, 4);
      if (u < -60 || u > 60 || y < top || y > townHill(x) + 6) return null;
      const d = Math.hypot(u - 2, y - 238);
      if (d < 17) return d < 3 || Math.abs(((Math.atan2(y - 238, u - 2) / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.43 ? 0.1 : null;
      if (d < 21) return 0.5;
      const w = u < -26 ? K.ogive(u + 43, y, 7, 180, 204) : K.ogive(u - 2, y, 9, 276, 304);
      return w > 0 ? null : clamp(masonry(x, y, 13, 7, 8, 0.26) + (y - top < 3 ? 0.1 : 0), 0, 1);
    }, SIEGE.town, TOWNX + 40, 0.55);
    const G = K.crag(0, 260, LW, 280, 38, 1.7);
    dither(c, 0, 260, LW, 280, (x, y) => { const d = y - townHill(x); return d < 0 ? null : clamp(G.lit(x, y, TOWNX, 270, 190) * 1.2 + G.face(x, y) * 0.8 + (d < 3 ? 0.3 : 0) * Math.exp(-(((x - TOWNX) / 260) ** 2)), 0, 1); }, SIEGE.hill);
    for (const [x, y, s] of [[374, 270, 1.1], [412, 262, 1.5], [448, 250, 1.2], [498, 262, 1.3], [572, 232, 2], [612, 246, 2.1], [654, 222, 1.4], [694, 256, 1.8], [734, 274, 1], [540, 296, 1.2], [470, 288, 1.4], [640, 290, 1.3]]) townFires.push([x, y, s, x * 0.7]);
  }
  // Moor: schwarzes Wasser, in dem der Brand liegt; Tote greifen heraus
  const shoreL = perLine((y) => 330 - (y - 330) * 0.5 + (noise(y * 0.07, 3) - 0.5) * 50), shoreR = perLine((y) => 724 + (y - 330) * 0.42 + (noise(y * 0.07, 13) - 0.5) * 50);
  const HANDS = [[404, 408, 1.1, 0.2], [462, 380, 0.8, -0.2], [640, 384, 0.85, 0.15], [596, 416, 1.2, -0.1], [688, 412, 1, 0.3], [508, 372, 0.6, 0.1], [360, 384, 0.8, 0.25]];
  function siegeLand(c) {
    dither(c, 0, 340, LW, 200, (x, y) => {
      const q = (y - 340) / 90, k = 0.24 + q, dx = x - TOWNX;
      if (y < 344 + noise(x * 0.05, 7) * 6) return null;
      const n = noise(x * 0.02 / k, y * 0.26) * 0.62 + noise(x * 0.07 / k + 9, y * 0.6) * 0.38;
      return clamp(0.2 + Math.exp(-((dx / 120) ** 2)) * (0.62 - q * 0.2) + Math.exp(-((dx / 300) ** 2)) * 0.14 + (n - 0.5) * 0.9, 0, 1);
    }, SIEGE.bog);
    // Ufer links und rechts
    const G = K.crag(0, 330, LW, 210, 43, 1.1);
    dither(c, 0, 330, LW, 210, (x, y) => { const d = shoreL(y) - x; return d < 0 || y < 350 + noise(x * 0.06, 2) * 14 ? null : clamp(G.lit(x, y, 500, 250, 240) + G.face(x, y) * 0.8 + (d < 4 ? 0.3 : 0), 0, 1); }, SIEGE.wood);
    dither(c, 0, 330, LW, 210, (x, y) => { const d = x - shoreR(y); return d < 0 || y < 350 + noise(x * 0.06, 12) * 14 ? null : clamp(G.lit(x, y, 580, 250, 240) + G.face(x, y) * 0.8 + (d < 4 ? 0.3 : 0), 0, 1); }, SIEGE.rock);
    const T = K.timber(300, 280, 440, 160), r = mulberry32(9);
    for (const [x, y, s, a] of HANDS) {
      const at = (u, v) => [x + (u + a * -v) * s, y + v * s];
      T.path([[...at(0, 6), 5.4 * s], [...at(2, -16), 4.4 * s], [...at(0, -34), 3.2 * s]], { seed: x, rough: 0.14 });
      T.path([[...at(-3, -34), 3 * s, 2], [...at(3, -42), 4 * s, 2]], { seed: x + 1, rough: 0.1 });
      for (let f = 0; f < 4; f++) { const u = -4 + f * 3.2; T.path([[...at(u, -42), 1.6 * s, 3], [...at(u * 1.7 + r() * 2, -52), 1.4 * s, 4], [...at(u * 1.5 + 3, -58 - r() * 5), 1.05, 6]], { seed: f, rough: 0.05 }); }
      T.path([[...at(4, -36), 1.6 * s, 4], [...at(11, -42), 1.3 * s, 5], [...at(12, -48), 1.05, 5]], { seed: 8 });
    }
    T.paint(c, SIEGE.flesh, { moon: [TOWNX, 270], reach: 230, fill: 0.36, bark: 0.4, rim: 0.7, fire: [TOWNX, 280, 90], fireCols: SIEGE.fire });
    for (const [x, y, s] of HANDS) for (let i = 0; i < 2; i++) box(c, x - (9 + i * 6) * s, y + 4 + i * 4, (18 + i * 12) * s, 2, i ? '#1c3a34' : '#c87a34');
    K.reeds(c, r, 356, 432, 10, 54, '#0a1512', '#5a7a4a'); K.reeds(c, r, 726, 432, 9, 48, '#0a1210', '#5a6a5a'); K.reeds(c, r, 566, 440, 6, 34, '#0a1210', '#7a5a34');
  }
  // links der Wald: Stämme mit Fratzen, Wurzeln, Äste, die ins Bild greifen
  let woodEyes = [], gemSpots = [];
  function siegeWood(c) {
    const T = K.timber(0, 0, 420, VIEW_H), r = mulberry32(61);
    for (const [x, h, s] of [[196, 330, 41], [272, 300, 47], [330, 260, 53]]) K.fir(c, x, 384, h, s, SIEGE.wood.slice(0, 7), 500);
    T.path([[92, 470, 46], [84, 380, 34], [100, 290, 27], [84, 200, 24], [110, 110, 20], [170, 60, 14]], { seed: 3, rough: 0.3 });
    T.path([[98, 270, 20, 6], [160, 214, 13, 8], [226, 196, 9, 8], [288, 214, 5, 8], [326, 250, 2, 8]], { seed: 7, rough: 0.24 });
    T.path([[96, 170, 14, 6], [170, 120, 10, 8], [252, 108, 7, 8], [336, 132, 4, 8], [380, 168, 1.6, 8]], { seed: 9, rough: 0.24 });
    T.path([[214, 470, 22, 9], [206, 392, 15, 9], [222, 312, 12, 9], [206, 236, 9, 9], [232, 160, 6, 9], [220, 90, 3, 9]], { seed: 13, rough: 0.3 });
    for (const [a, b, d, e] of [[60, 420, 170, 440], [120, 416, 250, 438], [200, 424, 300, 436], [220, 420, 330, 428]]) T.path([[a, b, 13, 12], [(a + d) / 2, b - 14, 9, 14], [d, e, 3, 12]], { seed: a, rough: 0.26 });
    for (const [x, y, a, l, w] of [[226, 196, -0.9, 44, 4], [288, 212, 0.9, 40, 3], [170, 120, -1.1, 50, 4.4], [252, 108, 0.9, 52, 3.6], [330, 130, 0.4, 38, 2.6], [214, 270, -0.4, 48, 4], [226, 180, -0.5, 40, 3]]) T.twig(r, x, y, a, l, w, 3, x);
    T.paint(c, SIEGE.wood, { moon: [TOWNX, 250], reach: 330, fill: 0.34, rim: 0.8, fire: [TOWNX, 280, 200], fireCols: SIEGE.fire });
    // Fratze im Stamm
    for (const [x, y, w, h] of [[86, 262, 11, 9], [112, 266, 9, 8]]) { pixEllipse(c, x, y, w, h, '#030504'); }
    dither(c, 70, 284, 60, 50, (x, y) => (Math.hypot((x - 98) / 20, (y - 304) / (13 + noise(x * 0.3, 2) * 12)) < 1 ? 0 : null), SIEGE.wood);
    woodEyes = [[86, 262, 0], [112, 266, 0], [150, 366, 1], [172, 392, 2], [262, 356, 3], [186, 300, 4], [246, 330, 5], [310, 368, 6], [148, 340, 7]];
    for (const [x, y, l] of [[262, 112, 40], [300, 212, 30]]) K.cage(c, x, y, l, 26, 38, '#1a2a22', '#8a9478');
    K.silk(c, 176, 170, [[150, 130], [196, 122], [224, 160], [214, 206], [170, 218], [142, 190]], 4, '#2c3e34', '#6a8070');
  }
  // rechts der Stollen: Fels, Holzstützen, Kristall
  function siegeMine(c) {
    const x0 = 680, G = K.crag(x0, 0, LW - x0, VIEW_H, 71, 1), edge = perLine((y) => 824 - (y - 60) * 0.12 - Math.exp(-(((y - 150) / 40) ** 2)) * 46 + (noise(y * 0.05, 5) - 0.5) * 60 + (noise(y * 0.2, 9) - 0.5) * 12 - Math.max(0, y - 360) * 0.8);
    const mx = 918, my = 412, hw = 62, hh = 146;
    const mouth = (x, y) => { const u = x - mx, v = my - y; return v < 0 ? -1 : v < hh * 0.55 ? hw - Math.abs(u) : hw - Math.hypot(u, (v - hh * 0.55) * hw / (hh * 0.45)); };
    dither(c, x0, 0, LW - x0, VIEW_H, (x, y) => {
      if (x < edge(y)) return null;
      const g = mouth(x, y) + (noise(x * 0.09, y * 0.09) - 0.5) * 12;
      if (g > 0) return null;
      return clamp(G.lit(x, y, TOWNX, 230, 300) * 0.9 + G.lit(x, y, mx, my - 60, 80) * 0.5 + G.face(x, y) + (x - edge(y) < 4 ? 0.3 : 0), 0, 1);
    }, SIEGE.rock);
    dither(c, mx - 80, my - 170, 160, 180, (x, y) => { const g = mouth(x, y) + (noise(x * 0.09, y * 0.09) - 0.5) * 12; return g > 0 ? clamp(0.1 + 0.6 * Math.exp(-Math.hypot(x - mx, (y - my + 34) * 0.8) / 36) + (noise(x * 0.09, y * 0.07) - 0.5) * 0.2, 0, 1) : null; }, bands([[0, '#05040d'], [0.3, '#14123a'], [0.6, '#3c3aa0'], [0.85, '#7c90f0'], [1, '#e0ecff']], 12));
    const T = K.timber(820, 220, 220, 220);
    T.path([[mx - hw - 6, my + 8, 9], [mx - hw + 2, my - hh * 0.82, 8]], { seed: 1, rough: 0.2 }); T.path([[mx + hw + 6, my + 8, 9], [mx + hw - 4, my - hh * 0.84, 8]], { seed: 2, rough: 0.2 });
    T.path([[mx - hw - 22, my - hh * 0.76, 9, 6], [mx, my - hh * 0.88, 8, 6], [mx + hw + 22, my - hh * 0.8, 9, 6]], { seed: 4, rough: 0.2 });
    T.paint(c, K.MINE.wood, { moon: [TOWNX, 240], reach: 460, fill: 0.36, rim: 0.8, fire: [mx, my - 30, 130], fireCols: K.MINE.cold });
    for (const u of [-34, 0, 34]) K.skull(c, mx + u, my - hh * 0.86 + Math.abs(u) * 0.12, '#5c5674', '#c0b8dc');
    gemSpots = [[806, 408, 0], [998, 330, 1], [852, 214, 2], [960, 176, 3]];
    K.gems(c, 806, 420, [[-0.5, 38, 7], [0.42, 34, 6], [-0.08, 56, 9]]); K.gems(c, 1000, 352, [[-0.7, 34, 6], [-0.2, 50, 8]]); K.gems(c, 846, 226, [[-1.2, 34, 6], [-0.7, 26, 5]]); K.gems(c, 962, 172, [[2.6, 34, 6], [3.3, 44, 7]]);
  }

  /* =========================================================
     3 Der eine
     ========================================================= */
  const LONE = { moon: [508, 226, 178], x: 508, y: 330 };
  const LONEC = {
    sky: bands([[0, '#08030a'], [0.35, '#1f0810'], [0.62, '#5a1218'], [0.84, '#b03420'], [1, '#ff8c4a']], 15),
    moon: bands([[0, '#6e1014'], [0.25, '#a82a1c'], [0.5, '#dc5428'], [0.75, '#f89048'], [0.92, '#ffc884'], [1, '#fff0c0']], 13),
    rock: bands([[0, '#050307'], [0.25, '#140a12'], [0.5, '#30181e'], [0.74, '#6e3028'], [0.9, '#d0683a'], [1, '#ffc488']], 14),
  };
  function loneSky(c, C = LONEC) {
    const [mx, my, mr] = LONE.moon, s = (x, y) => noise(x * 0.006 + 13, y * 0.026) * 0.6 + noise(x * 0.022, y * 0.08 + 5) * 0.4;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => { const d = Math.hypot(x - mx, y - my), near = Math.exp(-Math.max(0, d - mr) / 130), n = s(x, y); return clamp(0.14 + near * 0.46 + (n - 0.5) * 0.7 + clamp((n - s(x + (mx - x) * 0.06, y + (my - y) * 0.08)) * 4, -0.2, 0.4) * (0.2 + near), 0, 1); }, C.sky);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {
      const u = x - mx, v = y - my, d = Math.hypot(u, v) / mr;
      if (d > 1) return null;
      const sea = noise(x * 0.016 + 4, y * 0.02 + 8) * 0.6 + noise(x * 0.045, y * 0.05 + 20) * 0.4;
      let k = 0.9 - d * d * 0.36 - (sea > 0.5 ? (sea - 0.48) * 1.7 : 0) + (noise(x * 0.16, y * 0.16) - 0.5) * 0.1;
      for (const [a, b, r] of [[-92, -60, 26], [84, -84, 20], [112, 40, 30], [-120, 40, 18], [-46, -118, 15], [40, -130, 12]]) { const e = Math.hypot(u - a, v - b) / r; if (e < 1.1) k += e < 0.82 ? -0.1 : u - a + v - b > 0 ? 0.13 : -0.05; }
      const band = noise(x * 0.01 + 40, y * 0.09) * Math.exp(-(((y - 300) / 60) ** 2));      // Wolkenschleier vor der Scheibe
      return clamp(k - (band > 0.42 ? 0.34 : 0), 0, 1);
    }, C.moon);
  }
  // ferne Ruinen vor dem Mond
  function loneFar(c, C = LONEC) {
    const f = perLine((x) => 352 + (noise(x * 0.02, 3) - 0.5) * 20 + (noise(x * 0.1, 5) - 0.5) * 8), [mx] = LONE.moon;
    litStone(c, 0, 200, LW, 340, (x, y) => {
      if (y > f(x)) return clamp(0.32 - (y - f(x)) / 300 + (noise(x * 0.06, y * 0.1) - 0.5) * 0.2, 0, 1);
      const i = Math.floor(x / 58), h = hash(i, 91), u = x - (i + 0.5) * 58, hw = 9 + h * 12, top = f(x) - 30 - h * 74 + (noise(x * 0.2, i) - 0.5) * 26;
      if (h < 0.36 || Math.abs(u) > hw || y < top || (Math.abs(x - LONE.x) < 90)) return null;
      return K.ogive(u, y, 5, top + 30, top + 48) > 0 ? null : 0.2;
    }, C.rock.slice(0, 11), mx, 0.4);
  }
  // der Felssporn: gestürzter Götze, dessen Horn hinausragt; darauf Banner und Klingen der Gefallenen
  const spur = perLine((x) => { const u = x - LONE.x; const flat = Math.abs(u) < 70 ? 0 : (Math.abs(u) - 70); return LONE.y + flat * (u < 0 ? 0.6 : 0.95) + (noise(x * 0.07, 4) - 0.5) * Math.min(14, flat * 0.5) + (noise(x * 0.3, 9) - 0.5) * 3; });
  function loneSpur(c, C = LONEC, S = ['#060307', '#3a2026', '#f08a50'], bone = ['#5a2e2a', '#d88058']) {
    const G = K.crag(220, 300, 560, 240, 83, 1.1), [mx, my] = LONE.moon;
    dither(c, 220, 300, 560, 240, (x, y) => { const d = y - spur(x); return d < 0 ? null : clamp(G.lit(x, y, x < mx ? mx - 230 : mx + 230, my - 60, 420) * 0.9 + G.face(x, y) * 0.8 + (d < 3 ? 0.55 : d < 6 ? 0.2 : 0) - d / 420, 0, 1); }, C.rock);
    const at = (x) => spur(snap(x) + 1);
    for (const [x, h, a, g] of [[424, 62, -0.2, 1], [388, 44, 0.24, 1], [590, 56, 0.16, 1], [622, 40, -0.3, 1]]) {      // Schwerter im Fels
      const y = at(x) + 4, q = (u, v) => [x + a * v + u, y - v];
      K.litLine(c, [q(0, 0), q(0, h * 0.66)], 4, S); K.litLine(c, [q(-9, h * 0.66), q(9, h * 0.66)], 4, S); K.litLine(c, [q(0, h * 0.66), q(0, h * 0.95)], 3, S);
    }
    for (const [x, d] of [[456, 3], [566, 2], [410, 1], [640, 0], [360, 2], [604, 3]]) K.skull(c, x, at(x) - 2 + d, ...bone);
  }

  /* =========================================================
     4 Der Abstieg
     ========================================================= */
  const PITC = {
    rock: bands([[0, '#050206'], [0.25, '#14070c'], [0.5, '#380f12'], [0.72, '#86241a'], [0.88, '#e05c24'], [1, '#ffc060']], 15),
    skin: bands([[0, '#0a0206'], [0.16, '#26060e'], [0.36, '#560e16'], [0.56, '#8e1c1c'], [0.76, '#c83a28'], [0.9, '#f4744a'], [1, '#ffc49a']], 16),
    horn: bands([[0, '#0e0608'], [0.3, '#463028'], [0.6, '#96785a'], [0.85, '#dcc298'], [1, '#fff2d4']], 13),
    gold: bands([[0, '#140604'], [0.3, '#58300e'], [0.6, '#b4761e'], [0.85, '#f4c458'], [1, '#fff4c0']], 13),
    hair: bands([[0, '#060206'], [0.4, '#1c0a12'], [0.75, '#48181e'], [1, '#b04a30']], 10),
    iron: bands([[0, '#060307'], [0.35, '#1c1218'], [0.65, '#4a343c'], [0.88, '#a4746a'], [1, '#ffc8a0']], 12),
    maw: bands([[0, '#2a0406'], [0.25, '#c02c0c'], [0.5, '#ff8a2a'], [1, '#fff0a0']], 6),
    glow: bands([[0, '#c02c0c', 0], [0.12, '#c8340e', 0.34], [0.4, '#ff6a1c', 0.6], [0.75, '#ffa840', 0.8], [1, '#fff0a8', 0.94]], 9),
    dark: bands([[0, '#030104'], [0.4, '#0a0308'], [0.75, '#22080e'], [1, '#5c1414']], 11),
    stair: bands([[0, '#040206'], [0.3, '#120a10'], [0.55, '#2e1a1e'], [0.78, '#7a3424'], [0.92, '#e07034'], [1, '#ffd090']], 14),
  };
  const RISE = { at: [640, 236], s: 104 };
  const waker = sculpt({
    dist: baalForm({ open: 0.95, awake: true }), axes: K.axes({ yaw: -0.3, pitch: -0.1, roll: -0.03 }), s: RISE.s, box: { x: -310, y: -184, w: 316, h: 194 },
    key: [-0.5, 0.62, 0.6], fill: [0.8, 0.1, 0.4], fillK: 0.16, lamp: [-0.5, -3.2, 2.7, 2.4],
    tint(x, y, z, m) {
      if (m === EYE) {      // Iris wie Glut, senkrechter Schlitz; der Stein in der Krone nur matt
        if (y > 0.4) return -0.62;
        const u = Math.abs(x) - 0.33, q = Math.hypot(u / 0.2, (y - 0.03) / 0.13);
        return Math.abs(u) < 0.024 ? -0.02 : -clamp(1.05 - q * 0.62, 0.3, 1);
      }
      if (m === MAW) return -clamp(0.25 + (1.05 - z) * 0.9 + (noise(x * 9, y * 9) - 0.5) * 0.3, 0.12, 0.95);
      const vein = Math.abs(noise(x * 2.4 + z + 12, y * 2.6 + 61) - 0.5), grain = 0.6 + 0.46 * noise(x * 6 + z * 5 + 40, y * 7 + 9) + 0.2 * noise(x * 17, y * 17 + z * 7);
      if (m === SKIN && vein < 0.012 && y < 0.9) { mat = MAW; return -0.5; }      // unter der Haut brennt es
      return grain * (vein < 0.022 ? 0.5 : 1) * (m === HAIR ? 0.3 + 0.75 * strand(x, y, z) : m === IRON ? 0.62 : 1);
    },
  });
  const wakeEyes = [-1, 1].map((s) => waker.pt(...RISE.at, s * 0.35, 0.04, 0.88));
  function pitBack(c) {
    const G = K.crag(0, 0, LW, VIEW_H, 97, 0.8), hole = (x, y) => 250 + (y - 60) * -0.06 + (noise(y * 0.03, x > MX ? 3 : 8) - 0.5) * 90;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {
      const d = Math.abs(x - 620) - hole(x, y), n = noise(x * 0.02, y * 0.03);
      if (d < 0) return clamp(0.05 + Math.max(0, (y - 230) / 260) * 0.62 + (n - 0.5) * 0.26 - Math.abs(x - 620) / 3000, 0, 0.8);      // Rauch über der Glut
      return clamp(G.lit(x, y, 620, 470, 300) * 1.15 + G.face(x, y) * 0.6 + (d < 4 ? 0.2 * clamp((y - 100) / 200, 0, 1) : 0), 0, 1);
    }, PITC.rock);
    // Galerien im Fels: winzige Tore mit Glut, damit man die Größe ahnt
    for (const [x, y] of [[60, 150], [120, 250], [190, 176], [930, 140], [984, 236], [900, 300], [70, 330]]) { dither(c, x - 8, y - 20, 16, 22, (X, Y) => (K.ogive(X - x, Y, 5, y - 9, y) > 0 ? 1 : K.ogive(X - x, Y, 7, y - 10, y) > 0 ? 0 : null), [PITC.rock[0], [255, 138, 58, 1]]); box(c, x - 22, y, 44, 3, '#a8401c'); }
  }
  const pitWaker = (lit) => (c) => {
    const [X, Y] = RISE.at, S = PITC;
    if (!lit) { waker.draw(c, X, Y, [S.dark, S.dark, S.dark, S.dark, S.dark, S.dark, S.dark], 1.15); return; }
    waker.draw(c, X, Y, [S.skin, S.horn, S.gold, S.hair, S.maw, S.maw, S.iron], 1.12);
    waker.light(c, X, Y, S.glow, 1.35);
    // gesprengte Ketten
    for (const [a, b, sag, s] of [[[X - 240, 20], [X - 206, 240], 6, 13], [[X + 226, 20], [X + 238, 210], 8, 13]]) K.chain(c, K.sag(...a, ...b, sag), s, K.HELL.iron, X, 400, 0.9);
  };
  // die Treppe: in den Fels gehauen, die Stufen brechen über dem Abgrund ab
  const STEP0 = 250, STEP_Y = 326, STEP_W = 38, STEP_H = 17;
  const stairTop = (x) => (x < STEP0 ? STEP_Y : STEP_Y + Math.ceil((x - STEP0) / STEP_W) * STEP_H);
  function pitStair(c) {
    const G = K.crag(0, 300, 640, 240, 59, 1.1), end = 520;
    const under = perLine((x) => stairTop(x) + 60 + (noise(x * 0.04, 6) - 0.5) * 50 + Math.max(0, 200 - x) * 1.2 + 24 * Math.abs(((x / 76) % 1) - 0.5));
    dither(c, 0, 300, 640, 240, (x, y) => {
      const top = stairTop(x), d = y - top, brk = end + (noise(y * 0.09, 7) - 0.5) * 46;
      if (d < 0 || x > brk || y > under(x)) return null;
      const e = x < STEP0 ? 99 : STEP_W - (((x - STEP0) % STEP_W) + STEP_W) % STEP_W, block = d < 34 ? masonry(x, y, 38, 17, 5, 0.3) : G.face(x, y) * 1.6;
      return clamp(block + (d < 3 ? 0.5 : d < 5 ? 0.16 : 0) + (e < 4 && d < 20 ? 0.34 : 0) + G.lit(x, y, 640, 480, 200) * 0.5, 0, 1);
    }, PITC.stair);
    const S = ['#050206', '#2a1a1e', '#e07a40'];
    // Torbogen, durch den man eintritt
    pillar(c, 92, 34, 0, 330, 5, 0.42, PITC.stair, 600, 0.5);
    for (const [x, h] of [[214, 36], [328, 28], [404, 30]]) { const y = stairTop(x); K.litLine(c, [[x, y], [x, y - h]], 5, S); K.skull(c, x - 1, y - h - 2, '#6a3a30', '#e8a070'); }
    K.chain(c, K.sag(214, STEP_Y - 28, 328, stairTop(328) - 22, 18), 6, K.HELL.iron, 640, 440, 0.9); K.chain(c, K.sag(328, stairTop(328) - 22, 404, stairTop(404) - 24, 14), 6, K.HELL.iron, 640, 440, 0.9);
    // Trümmer, die in der Luft hängen
    for (const [x, y, w] of [[560, 470, 18], [548, 420, 9], [590, 444, 12]]) K.poly(c, x, y, 0.4, [[-w, -w * 0.5], [w * 0.7, -w * 0.7], [w, w * 0.4], [-w * 0.4, w * 0.6]], S);
  }

  /* =========================================================
     DIE ENDEN ---- je drei Bilder, eines je Strophe (credits.epilogue.* in js/i18n.js); der Streifen ist hier niedriger (y 56 bis 402)
       normal   das gestürzte Haupt in der Asche · der Aufstieg durch alle Schichten · das Herz
       throne   der leere Thron · die Krönung · der neue Blutgott vor dem goldenen Mond
       shatter  der leere Thron · der Hieb · die erste Morgenröte
     Der leere Thron steht auch hinter der Schicksalswahl (choice), dort ohne Kinobalken über die ganze Bildhöhe
     ========================================================= */
  const ASHEN = {
    wall: bands([[0, '#05050a'], [0.25, '#0c0d15'], [0.5, '#191b26'], [0.75, '#30333f'], [0.92, '#575a64'], [1, '#8c8c90']], 14),
    head: bands([[0, '#07070b'], [0.18, '#17171f'], [0.4, '#34343e'], [0.62, '#5c5a62'], [0.82, '#949096'], [1, '#dcd6d2']], 15),
    horn: bands([[0, '#0a090c'], [0.3, '#2c2a30'], [0.62, '#6c6668'], [0.86, '#aca49e'], [1, '#ece4d8']], 13),
    gold: bands([[0, '#0c0a0a'], [0.3, '#342a22'], [0.62, '#7a6240'], [0.86, '#c0a060'], [1, '#f8e0a0']], 12),
    floor: bands([[0, '#07070b'], [0.3, '#1b1b22'], [0.55, '#3a3940'], [0.78, '#6a666a'], [1, '#b8b0ac']], 13),
  };
  const FELL = { at: [622, 252], s: 88 };
  const fallenHead = sculpt({
    dist: baalForm({ open: 0.55, body: false }), axes: K.axes({ yaw: 0.16, pitch: -0.06, roll: -0.52 }), s: FELL.s, box: { x: -246, y: -206, w: 248, h: 200 },
    key: [-0.52, 0.56, 0.66], fill: [0.8, 0.1, 0.5], fillK: 0.24, lamp: [-0.4, -2.4, 1.8, 1.6],
    tint(x, y, z, m, up) {
      const grain = 0.58 + 0.5 * noise(x * 7 + z * 5 + 40, y * 8 + 9) + 0.2 * noise(x * 19, y * 19 + z * 7), split = Math.abs(noise(x * 1.7 + z + 22, y * 1.9 + 71) - 0.5);
      if (m === MAW) return 0.16;
      return grain * (split < 0.02 ? 0.12 : split < 0.04 ? 0.6 : 1) * (0.84 + Math.max(0, up) * 0.4) * (m === HAIR ? 0.34 + 0.6 * strand(x, y, z) : 1);
    },
  });
  // Aschefeld: Wehen, darin Splitter und Gebein
  const ashTop = perLine((x) => 372 - 34 * Math.exp(-(((x - 640) / 190) ** 2)) + (noise(x * 0.016, 5) - 0.5) * 22 + (noise(x * 0.09, 8) - 0.5) * 6);
  function ashField(c, top, cols, lx, seed) {
    dither(c, 0, 300, LW, 240, (x, y) => {
      const d = y - top(x);
      if (d < 0) return null;
      const w = noise(x * 0.014 + d * 0.02, d * 0.07 + seed), slope = (top(x + 6) - top(x - 6)) * (x < lx ? -1 : 1);
      return clamp(0.4 + slope * 0.03 + (d < 3 ? 0.3 : 0) + (w - 0.5) * 0.5 - d / 420 - Math.abs(x - lx) / 1900 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.12, 0, 1);
    }, cols);
  }
  function fallBack(c) {
    hallBack(c, ASHEN.wall);
    // leere Ketten hängen aus dem Gewölbe
    for (const [x, len, s] of [[210, 250, 10], [356, 170, 8], [470, 214, 9], [830, 236, 10], [742, 150, 8]]) K.chain(c, K.sag(x, 20, x + 8, len, 4), s, K.HELL.iron.map(([a, b, d, e]) => [(a + b + d) / 3 * 0.8, (a + b + d) / 3 * 0.8, (a + b + d) / 3 * 0.9, e]), 160, 60, 0.7);
  }
  function fallMid(c) {
    const A = ASHEN;
    ashField(c, (x) => ashTop(x) - 14, A.floor, 420, 3);
    fallenHead.draw(c, ...FELL.at, [A.head, A.horn, A.gold, A.head, A.head, A.head, A.head, A.head]);
    fallenHead.light(c, ...FELL.at, VAULT.candle, 0.7);
  }
  function fallFront(c) {
    const r = mulberry32(19), A = ASHEN;
    ashField(c, ashTop, A.floor, 420, 11);
    for (let i = 0; i < 26; i++) { const x = r() * LW, y = ashTop(snap(x) + 1) + r() * 26; K.poly(c, x, y, r() * 3, [[-7, -3], [2, -7], [8, 0], [0, 5]], ['#08080c', '#2c2c34', '#8a888c'], 2); }
    for (const [x, d] of [[300, 10], [420, 18], [474, 6], [860, 12], [905, 4], [150, 8]]) K.skull(c, x, ashTop(snap(x) + 1) + d, '#5a585c', '#a8a4a0');
    for (const [x0, a, l] of [[352, -0.3, 60], [900, 0.24, 72], [118, 0.2, 54]]) K.litLine(c, [[x0, ashTop(snap(x0) + 1) + 8], [x0 + a * l, ashTop(snap(x0) + 1) - l]], 4, ['#07070b', '#34343e', '#a8a4a4']);
  }

  /* ---- Der Aufstieg ---- ein hoher Schnitt durch die Welt: Glut, Stollen, Moor, Wald, oben die Ruinen unter dem Mond */
  const CLIMB = { h: 1330, top: 330, path: [[250, 1270], [650, 1180], [344, 1050], [700, 916], [348, 786], [690, 652], [366, 520], [640, 404], [540, 330], [610, 330]] };
  const climbLen = CLIMB.path.slice(1).reduce((L0, p, i) => [...L0, L0[L0.length - 1] + Math.hypot(p[0] - CLIMB.path[i][0], p[1] - CLIMB.path[i][1])], [0]);
  function climbAt(q) {
    const u = clamp(q, 0, 1) * climbLen[climbLen.length - 1];
    let i = 0;
    while (i < climbLen.length - 2 && u > climbLen[i + 1]) i++;
    const f = (u - climbLen[i]) / (climbLen[i + 1] - climbLen[i]), A = CLIMB.path[i], B = CLIMB.path[i + 1];
    return [lerp(A[0], B[0], f), lerp(A[1], B[1], f), B[0] > A[0] ? 1 : -1];
  }
  const STRATA = [      // [Unterkante, Farben]
    [560, SIEGE.wood], [800, bands([[0, '#040909'], [0.3, '#0c1c1c'], [0.6, '#234440'], [0.85, '#5a8c7c'], [1, '#c0e8c8']], 13)], [1050, SIEGE.rock], [2000, PITC.rock]];
  const climbLights = [[300, 1220, 'ember', 200], [640, 1290, 'ember', 260], [470, 1130, 'ember', 160], [760, 1010, 'cold', 170], [270, 940, 'cold', 170], [560, 870, 'cold', 120], [300, 700, 'mire', 170], [740, 740, 'mire', 150], [600, 600, 'mire', 110], [780, 480, 'moon', 180], [430, 420, 'moon', 200]];
  // Höhlung im Schnitt: > 0 = offen. Entlang des Wegs, dazu Kammern
  const climbOpen = (x, y) => {
    let d = 1e9;
    const P0 = CLIMB.path;
    for (let i = 0; i < P0.length - 2; i++) {
      const [ax, ay] = P0[i], [bx, by] = P0[i + 1], dx = bx - ax, dy = by - ay, u = x - ax, v = y + 44 - ay, q = clamp((u * dx + v * dy) / (dx * dx + dy * dy), 0, 1), e = Math.hypot(u - dx * q, v - dy * q);
      if (e < d) d = e;
    }
    return 78 - d + (noise(x * 0.022, y * 0.022) - 0.5) * 70 + (noise(x * 0.09, y * 0.09) - 0.5) * 16;
  };
  const climbSoil = perLine((x) => CLIMB.top + (x > 520 && x < 860 ? 0 : (noise(x * 0.02, 7) - 0.5) * 26) + (noise(x * 0.2, 4) - 0.5) * 4);
  // Boden des Wegs an einer Stelle; Stufen auf den Rampen
  const climbStep = (x, y) => { for (let i = 0; i < CLIMB.path.length - 2; i++) { const [ax, ay] = CLIMB.path[i], [bx, by] = CLIMB.path[i + 1], lo = Math.min(ax, bx) - 16, hi = Math.max(ax, bx) + 16; if (x < lo || x > hi) continue; const q = clamp((Math.floor(x / 14) * 14 + 7 - ax) / (bx - ax), 0, 1), t = Math.floor(lerp(ay, by, q) / 2) * 2; if (y >= t && y < t + 30 - Math.abs(((x / 48) % 1) - 0.5) * 14) return y - t; } return -1; };
  function climbSky(c) { loneSky(c); const F = layer((b) => loneFar(b)); c.drawImage(F.c, 0, -46, LW, VIEW_H); }
  function climbCut(c) {
    const G = K.crag(0, CLIMB.top - 20, LW, CLIMB.h - CLIMB.top + 20, 131, 1), depth = (y, x) => y + (noise(x * 0.012, 3) - 0.5) * 90 + (noise(x * 0.05, 6) - 0.5) * 26;
    const lamp = (x, y) => { let k = 0; for (const [lx, ly, , rr] of climbLights) if (Math.abs(ly - y) < 260) k += G.lit(x, y, lx, ly, rr * 0.42); return k; };
    const vals = new Float32Array(520 * (CLIMB.h >> 1)).fill(-1), kind = new Uint8Array(vals.length);
    for (let y = CLIMB.top - 24; y < CLIMB.h; y += 2) for (let x = 0; x < LW; x += 2) {
      const X = x + 1, Y = y + 1, soil = climbSoil(X);
      if (Y < soil) continue;
      const i = (y >> 1) * 520 + (x >> 1), z = depth(Y, X), st = climbStep(X, Y), open = climbOpen(X, Y);
      kind[i] = STRATA.findIndex(([b]) => z < b);
      if (st >= 0) vals[i] = clamp((st < 3 ? 0.82 : st < 6 ? 0.42 : 0.24) + lamp(X, Y) * 0.4 + (hash(x >> 3, y >> 3) - 0.5) * 0.1, 0, 1);
      else if (open > 0 && Y > soil + 12) vals[i] = clamp(0.2 * Math.exp(-open / 22) + lamp(X, Y) * 0.24 + (noise(X * 0.04, Y * 0.04) - 0.5) * 0.08, 0, 0.5);      // Rückwand der Höhle
      else vals[i] = clamp(G.face(X, Y) * 1.2 + lamp(X, Y) + (open > -5 ? 0.3 : 0) + (Y - soil < 3 ? 0.6 : 0), 0, 1);
    }
    STRATA.forEach(([, cols], n) => dither(c, 0, CLIMB.top - 24, LW, CLIMB.h - CLIMB.top + 24, (X, Y) => { const i = (Y >> 1) * 520 + (X >> 1); return kind[i] === n && vals[i] >= 0 ? vals[i] : null; }, cols));
    // Wald: Wurzeln brechen durch die Decke, oben stehen kahle Stämme
    const T = K.timber(0, 40, LW, 660), r = mulberry32(83);
    for (const [x, y, dx, len, rad] of [[210, 330, 60, 250, 13], [300, 336, -30, 190, 9], [470, 340, 20, 150, 7], [742, 332, 30, 260, 12], [860, 330, -60, 220, 13], [660, 336, -16, 120, 6], [950, 330, -20, 250, 10], [90, 330, 26, 230, 11]]) {
      T.path([[x, y + 16, rad * 0.8], [x + dx * 0.3 + 10, y + len * 0.35, rad * 0.8], [x + dx * 0.8 - 8, y + len * 0.7, rad * 0.5], [x + dx, y + len, 1.6]], { seed: x, rough: 0.3 });
      for (let i = 0; i < 2; i++) T.twig(r, x + dx * 0.5, y + len * (0.35 + i * 0.25), 1 + r() * 1.2, 44, rad * 0.4, 2, x + i);
    }
    for (const [x, h, w] of [[150, 210, 11], [900, 240, 12], [300, 130, 7], [980, 150, 8]]) { T.path([[x, 340, w], [x + 8, 340 - h * 0.5, w * 0.7], [x - 6, 340 - h, w * 0.4]], { seed: x + 1, rough: 0.3 }); for (let i = 0; i < 4; i++) T.twig(r, x + (i % 2 ? 4 : -2), 340 - h * (0.5 + i * 0.14), -1.57 + (i % 2 ? 0.8 : -0.8), 50, w * 0.36, 3, x + i * 5); }
    T.paint(c, SIEGE.wood.map(([a, b, d, e], i) => [a * 0.9 + i * 1.4, b * 0.82, d * 0.9, e]), { moon: [508, 226], reach: 420, fill: 0.3 });
    // Stollen: Kristalle und Stützen; Moor: Schädel und Schilf; Tiefe: Gebein und Ketten
    for (const [x, y, l] of [[770, 1030, [[-0.4, 46, 8], [0.3, 34, 6]]], [262, 962, [[0.4, 48, 8], [-0.2, 36, 7]]], [560, 836, [[2.9, 40, 7], [3.4, 28, 5]]]]) K.gems(c, x, y, l);
    for (const [x, y] of [[420, 1290], [560, 1240], [318, 1262], [250, 1068], [744, 900], [300, 800], [714, 668], [330, 540]]) K.skull(c, x, y - 4, '#6a5650', '#c0a48c');
    for (const [x, y0, y1] of [[520, 1090, 1190], [392, 1120, 1230], [600, 1100, 1160]]) K.chain(c, K.sag(x, y0, x + 6, y1, 0), 8, K.HELL.iron, 640, 1290, 0.9);
    K.reeds(c, r, 260, 772, 9, 40, '#0c1e1c', '#5a8c7c'); K.reeds(c, r, 740, 646, 8, 36, '#0c1e1c', '#5a8c7c');
  }

  /* ---- Das Herz ---- zwischen den Rippen des Gottes, halb in Asche begraben. Risse in der Asche glühen mit jedem Schlag */
  const EMB = { x: 520, y: 246 };
  const crackAt = (x, y) => { const a = Math.atan2((y - 356) * 1.9, x - EMB.x), d = Math.hypot(x - EMB.x, (y - 356) * 1.9); return Math.abs(noise(a * 3.4 + 30, d * 0.011) - 0.5) + d * 0.00005; };
  const pyreTop = perLine((x) => 346 - 26 * Math.exp(-(((x - EMB.x) / 150) ** 2)) + Math.abs(x - EMB.x) * 0.03 + (noise(x * 0.03, 15) - 0.5) * 14 + (noise(x * 0.14, 18) - 0.5) * 5);
  function pyreBack(c) {
    hallBack(c, ASHEN.wall.map(([a, b, d, e]) => [a * 0.8, b * 0.56, d * 0.62, e]), false);
    // geborstener Thron als Schatten dahinter
    dither(c, 330, 90, 380, 300, (x, y) => { const u = Math.abs(x - 520), top = 190 + (noise(x * 0.06, 9) - 0.5) * 120 - (u > 120 ? 40 : 0); return u > 168 || y < top || (u < 92 && y > 250) ? null : clamp(0.12 + (y - top < 3 ? 0.4 : 0) + (noise(x * 0.07, y * 0.07) - 0.5) * 0.12, 0, 1); }, bands([[0, '#040206'], [0.5, '#170a10'], [1, '#6a2a24']], 9));
  }
  // Rippen: Bögen, die sich über dem Herzen schließen; back = hintere Reihe
  function pyreRibs(c, back) {
    const T = K.timber(200, 60, 640, 360);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const w = 176 - i * 24, x = EMB.x + s * w, top = 120 + i * 30, sx = back ? 14 : -10;
      T.path([[x + s * 4, 400, 12 - i], [x + s * 22, 300, 11 - i, 4], [x + s * 2 + sx, 200 + i * 10, 9 - i * 0.8, 8], [EMB.x + s * (74 - i * 6) + sx, top + 4, 6.4 - i * 0.6, 12], [EMB.x + s * (26 - i * 3) + sx, top + 6 + i * 3, 2, 14]].slice(0, (i + (s > 0 ? 1 : 0)) % 3 === 0 && !back ? 4 : 5), { seed: i * 7 + s + (back ? 40 : 0), rough: 0.12 });
    }
    T.paint(c, back ? bands([[0, '#080406'], [0.4, '#2a1416'], [0.75, '#6a3228'], [1, '#c87048']], 11) : bands([[0, '#0a0608'], [0.25, '#2c2020'], [0.5, '#6a5048'], [0.75, '#b08a70'], [1, '#ffd8a8']], 14), { moon: [EMB.x, EMB.y + 10], reach: back ? 200 : 260, fill: back ? 0.12 : 0.3, bark: 0.4 });
  }
  function pyreFront(c) {
    ashField(c, pyreTop, bands([[0, '#07060a'], [0.3, '#1e191e'], [0.55, '#40353a'], [0.78, '#7c5a50'], [1, '#e8a878']], 13), EMB.x, 21);
    dither(c, 0, 300, LW, 240, (x, y) => (y > pyreTop(x) + 2 && crackAt(x, y) < 0.02 ? 0 : null), [[20, 8, 10, 1]]);
    const r = mulberry32(3);
    for (let i = 0; i < 18; i++) { const x = r() * LW; K.poly(c, x, pyreTop(snap(x) + 1) + 6 + r() * 30, r() * 3, [[-8, -3], [2, -7], [9, 1], [0, 5]], ['#08060a', '#30262c', '#a87860'], 2); }
  }
  const pyreCracks = (c) => dither(c, 0, 300, LW, 240, (x, y) => { const k = crackAt(x, y); return y > pyreTop(x) + 2 && k < 0.026 ? clamp(1.1 - k / 0.026 * 0.7 - Math.abs(x - EMB.x) / 560, 0, 1) : null; }, bands([[0, '#7a1408', 0.3], [0.4, '#e0480e', 0.8], [0.8, '#ffa83a'], [1, '#fff2b0']], 8));

  /* ---- Der leere Thron ---- x zur Seite (gespiegelt), y nach oben, z zum Betrachter; der Sitz liegt bei y = 0, 1 = THRONE.s Einheiten */
  const THRONE = { at: [MX, 296], s: 104 };
  const TROCK = { basalt: bands([[0, '#050306'], [0.2, '#150d14'], [0.42, '#2e2029'], [0.64, '#573c42'], [0.84, '#a06a52'], [1, '#ffc890']], 15), eye: bands([[0, '#3a0806'], [0.3, '#d8480e'], [0.7, '#ffb43a'], [1, '#fff6c0']], 7) };
  const HALLW = { wall: bands([[0, '#070307'], [0.25, '#150810'], [0.5, '#30121a'], [0.75, '#5e2422'], [0.92, '#a84a2c'], [1, '#ffa050']], 14) };
  const throneDist = (() => {
    const B = K.ball, C = K.cap, brick = (x, y, z, cx, cy, cz, a, b, d) => { const u = Math.abs(x - cx) - a, v = Math.abs(y - cy) - b, w = Math.abs(z - cz) - d; return Math.max(u, v, w) < 0 ? Math.max(u, v, w) : Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)); };
    const horns = [[[0.8, 1.5, -0.42, 0.17], [1.16, 1.72, -0.3, 0.14], [1.4, 2.06, -0.16, 0.085], [1.36, 2.42, -0.04, 0.012]], [[0.8, 0.78, -0.42, 0.11], [1.1, 0.88, -0.28, 0.085], [1.28, 1.14, -0.16, 0.012]], [[0.8, 0.14, -0.42, 0.1], [1.08, 0.2, -0.26, 0.075], [1.24, 0.42, -0.14, 0.012]]].map((h) => h.slice(1).map((b, i) => C(h[i], h[i][3], b, b[3])));
    const rays = Array.from({ length: 6 }, (_, i) => { const a = i * 0.36; return C([Math.sin(a) * 0.34, 1.46 + Math.cos(a) * 0.34, -0.24], 0.055, [Math.sin(a) * (0.66 - (i % 2) * 0.13), 1.46 + Math.cos(a) * (0.66 - (i % 2) * 0.13), -0.2], 0.01); });
    const skull = B(0.72, 0.5, 0.56, 0.17, 0.18, 0.2), jaw = B(0.72, 0.36, 0.64, 0.1, 0.09, 0.12), eye = B(0.79, 0.5, 0.74, 0.045, 0.045, 0.08), eye2 = B(0.65, 0.5, 0.74, 0.045, 0.045, 0.08);
    return (px, y, z) => {
      const x = Math.abs(px);
      let d = 9, m = IRON;
      const take = (v, n) => { if (v < d) { d = v; m = n; } };
      if (y > -0.4) {
        // Lehne, nach oben spitz, mit Goldrand; Pfosten
        const gable = (x * 0.74 + (y - 1.98) * 0.68), back = Math.max(brick(x, y, z, 0, 0.8, -0.46, 0.66, 1.3, 0.1), gable);
        take(back, IRON); take(Math.max(Math.abs(Math.max(x - 0.58, gable + 0.08)) - 0.028, Math.abs(z + 0.36) - 0.04, -y), GOLD);
        take(brick(x, y, z, 0.8, 0.7, -0.44, 0.1, 1.24, 0.13) - 0.03, IRON); for (const q of [0.5, 1.26]) take(brick(x, y, z, 0.8, q, -0.44, 0.13, 0.04, 0.16) - 0.02, GOLD);
        for (const h of horns) { let e = 9; for (const f of h) e = Math.min(e, f(x, y, z)); take(e - 0.008 * Math.sin((x + y) * 60), HORN); }
        // Strahlenkranz mit Baals Siegel
        const q = Math.hypot(x, y - 1.46); take(Math.max(Math.abs(q - 0.3) - 0.045, Math.abs(z + 0.3) - 0.06), GOLD); for (const f of rays) take(f(x, y, z), GOLD); take(Math.max(q - 0.26, Math.abs(z + 0.36) - 0.04), EYE);
      }
      if (y < 0.9) {
        take(brick(x, y, z, 0, -0.4, 0.04, 0.6, 0.38, 0.46) - 0.02, IRON); take(brick(x, y, z, 0, -0.02, 0.06, 0.6, 0.035, 0.5) - 0.012, GOLD);
        take(brick(x, y, z, 0.72, -0.24, 0.1, 0.12, 0.54, 0.5) - 0.02, IRON); take(brick(x, y, z, 0.72, 0.3, 0.1, 0.14, 0.03, 0.54) - 0.014, GOLD);
        let e = join(skull(x, y, z), jaw(x, y, z), 0.05); e = -join(-e, Math.min(eye(x, y, z), eye2(x, y, z)), 0.02); take(e, HORN);
        // Rautenfeld am Sitz
        take(Math.max((Math.abs(x) + Math.abs(y + 0.42) * 1.1) - 0.24, Math.abs(z - 0.52) - 0.03), GOLD); take(Math.max((Math.abs(x) + Math.abs(y + 0.42) * 1.1) - 0.15, Math.abs(z - 0.53) - 0.04), EYE);
        take(brick(x, y, z, 0, -0.92, 0.2, 1.16, 0.12, 0.72) - 0.015, IRON); take(brick(x, y, z, 0, -1.18, 0.34, 1.56, 0.12, 0.9) - 0.015, IRON);
      }
      mat = m;
      return d * 0.9;
    };
  })();
  const throneForm = sculpt({
    dist: throneDist, axes: K.axes({ yaw: 0, pitch: 0.05, roll: 0 }), s: THRONE.s, box: { x: -172, y: -262, w: 172, h: 204 },
    key: [-0.5, 0.6, 0.62], fill: [0.8, 0.1, 0.4], fillK: 0.2, lamp: [0, -1.5, 2.4, 1.9],
    tint(x, y, z, m) {
      if (m === EYE) {      // Siegel: gehörntes Auge aus Glut
        const cy = y > 0.6 ? 1.46 : -0.42, u = Math.abs(x), v = y - cy;
        if (cy < 0) return -0.72;
        const ring = Math.abs(Math.hypot(u, v + 0.03) - 0.1) < 0.026, horn = Math.abs(Math.hypot(u - 0.03, v - 0.13) - 0.12) < 0.024 && v < 0.12 && u > 0.05;
        return ring || horn || (u < 0.026 && Math.abs(v + 0.03) < 0.05) ? -0.86 : -0.06;
      }
      return (0.66 + 0.4 * noise(x * 8 + z * 5 + 9, y * 8 + 5) + 0.16 * noise(x * 22, y * 22 + z * 9)) * (m === IRON && Math.abs(noise(x * 2.3 + z + 5, y * 2.1 + 14) - 0.5) < 0.012 ? 0.3 : 1);
    },
  });
  const throneSeal = throneForm.pt(...THRONE.at, 0, 1.46, -0.3);
  function thronePaint(c) {
    const S = TROCK;
    throneForm.draw(c, ...THRONE.at, [S.basalt, PITC.horn, PITC.gold, S.basalt, S.eye, S.eye, S.basalt]);
    throneForm.light(c, ...THRONE.at, VAULT.candle, 0.7);
  }
  // Boden: Stufen, davor polierter Basalt mit glühenden Fugen
  const dais = (cols, k = 1) => (c) => dither(c, 0, 372, LW, 168, (x, y) => {
    const u = Math.abs(x - MX), st = u < 250 ? 396 : 412, d = y - st;
    if (d < 0) return null;
    if (d < (u < 250 ? 16 : 0)) return clamp((d < 3 ? 0.62 : 0.26) + (noise(x * 0.09, y * 0.1) - 0.5) * 0.18, 0, 1);
    const z = 90 / (y - 372), seam = Math.abs((((x - MX) * z * 0.022) % 1 + 1.5) % 1 - 0.5) < 0.03 * z || Math.abs(((z * 5.2) % 1) - 0.5) < 0.05;
    return clamp((seam ? 0.72 * k : 0.2) * Math.exp(-u / 620) + 0.34 * Math.exp(-((u / 120) ** 2)) * k + (noise(x * 0.04, y * 0.2) - 0.5) * 0.24, 0, 1);
  }, cols);
  function throneHall(c) { hallBack(c, HALLW.wall, false); dais(HALLW.wall)(c); }
  function throneCold(c) { hallBack(c, ASHEN.wall, false); dais(ASHEN.wall, 0.4)(c); }
  // im Vordergrund liegt, was von Baal blieb: sein Haupt als dunkler Umriss
  function throneNear(c) {
    const D = PITC.dark.map(([a, b, d, e]) => [a * 1.15, b * 1.2, d * 1.3, e]);
    fallenHead.draw(c, 150, 372, [D, bands([[0, '#0a0506'], [0.5, '#2e1a16'], [1, '#a8643c']], 9), bands([[0, '#0c0604'], [0.5, '#4a260e'], [1, '#e89a3c']], 9), D, D, D, D, D]);
    ashField(c, perLine((x) => 452 + (noise(x * 0.02, 33) - 0.5) * 20 - 34 * Math.exp(-(((x - 190) / 170) ** 2))), bands([[0, '#050305'], [0.5, '#160a0e'], [1, '#6a2c20']], 9), MX, 5);
  }

  /* ---- Krönung ---- Mantel über den Knien (der Barbar hat kein Sitzbild) und die Hörnerkrone */
  const mantlePic = (c) => {      // hinter ihm: Schultern bei y = 34, Mitte x = 80
    dither(c, 0, 0, 160, 150, (x, y) => {
      const u = x - 80, au = Math.abs(u), v = y - 34, w = 19 + v * 0.62 - Math.max(0, v - 60) * 0.3, hem = 100 + Math.sin(x * 0.5) * 3 - au * 0.12;
      if (v < 0 || au > w || v > hem) return null;
      return v > hem - 5 ? 0.98 : clamp(0.32 + 0.2 * Math.sin(u * 0.42 + Math.sin(v * 0.05) * 1.4) + (au > w - 4 ? 0.3 : 0) - (au < 16 ? 0.16 : 0), 0, 0.9);
    }, bands([[0, '#1c0408'], [0.3, '#4a0a10'], [0.6, '#8c1a1a'], [0.85, '#d04a2c'], [1, '#ffb868']], 11));
    for (let i = 0; i < 24; i++) { const u = (i - 11.5) * 1.9; box(c, 80 + u, 30 + Math.abs(u) * 0.24 + (i % 3) * 2, 2, 9, i % 2 ? '#d8c4a8' : '#8a7464'); }      // Pelzkragen
  };
  const legsPic = (c) => {        // davor: Knie zum Betrachter, Mitte x = 40, Sitzkante y = 10
    const Q = bands([[0, '#0a0506'], [0.3, '#2a1a16'], [0.6, '#5c3c2a'], [0.85, '#a87848'], [1, '#ffd890']], 10);
    dither(c, 0, 0, 80, 84, (x, y) => {
      const u = Math.abs(x - 40), v = y - 10, knee = Math.hypot((u - 15) / 10, (v - 2) / 9), shin = u > 9.5 && u < 21.5 && v > 0 && v < 54, boot = u > 7 && u < 24 && v >= 48 && v < 62, cloth = u < 9 && v > -6 && v < 44 + Math.sin(x) * 3;
      if (knee < 1) return clamp(1.02 - knee * 0.55 - (v > 4 ? 0.2 : 0), 0, 1);
      if (boot) return v < 51 ? 0.7 : 0.24 + (v > 57 ? -0.14 : 0);
      if (shin) return clamp(0.5 - Math.abs(u - 14) * 0.05 - v * 0.003 - (v % 14 < 2 ? 0.2 : 0), 0, 1);
      return cloth ? clamp(0.16 + 0.1 * Math.sin(x * 1.1) + (v > 38 ? 0.3 : 0), 0, 1) : null;
    }, Q);
  };
  const crownPic = (c) => {      // Mitte (40, 40) = Reif
    const H = ['#1a0c06', '#8a6a48', '#ffeac0'], G = ['#241004', '#c8861e', '#fff0a0'];
    for (const s of [-1, 1]) { K.litLine(c, [[40 + s * 12, 38], [40 + s * 22, 35], [40 + s * 28, 26], [40 + s * 27, 14]], 4, H); K.litLine(c, [[40 + s * 27, 18], [40 + s * 26, 10]], 2, H); }
    K.poly(c, 40, 44, 0, [[-14, 0], [-15, -9], [-9, -5], [-7, -14], [-3, -6], [0, -19], [3, -6], [7, -14], [9, -5], [15, -9], [14, 0]], G, 2);
    box(c, 38, 36, 4, 4, '#ff4a2a'); box(c, 38, 36, 2, 2, '#ffd0a0');
  };

  /* ---- Der neue Blutgott ---- gekrönt, im Pelz, das Gesicht im Schatten: nur Kanten im Licht des goldenen Mondes. So passt die Gestalt zu
     jedem Barbaren; wer es ist, zeigt seine Waffe (godArms) */
  const GILD = {
    sky: bands([[0, '#070308'], [0.35, '#1e0c08'], [0.62, '#583010'], [0.84, '#b87420'], [1, '#ffd060']], 15),
    moon: bands([[0, '#7a3c0c'], [0.25, '#b86c18'], [0.5, '#e8a430'], [0.75, '#ffd060'], [0.92, '#fff0a0'], [1, '#fffce0']], 13),
    rock: bands([[0, '#050305'], [0.25, '#140c0a'], [0.5, '#34200f'], [0.74, '#7a4c18'], [0.9, '#d8942c'], [1, '#ffe490']], 14),
    skin: bands([[0, '#060305'], [0.35, '#1c0e0c'], [0.65, '#5a3214'], [0.86, '#c07c28'], [1, '#ffe08a']], 13),
    fur: bands([[0, '#050304'], [0.35, '#17100e'], [0.65, '#4a3420'], [0.86, '#b08038'], [1, '#ffe8a0']], 12),
  };
  const GOD = { at: [508, 232], s: 92 };
  const godDist = (() => {
    const B = K.ball, C = K.cap, HP = [[0.36, 0.5, -0.06, 0.17], [0.74, 0.6, -0.04, 0.15], [1.08, 0.74, 0.04, 0.115], [1.3, 1.08, 0.1, 0.07], [1.28, 1.5, 0.14, 0.01]], horn = HP.slice(1).map((b, i) => C(HP[i], HP[i][3], b, b[3]));
    const skull = B(0, 0.1, 0, 0.36, 0.46, 0.42), jaw = B(0, -0.24, 0.1, 0.25, 0.28, 0.28), brow = C([0, 0.12, 0.4], 0.06, [0.26, 0.16, 0.28], 0.07), nose = C([0, 0.1, 0.4], 0.045, [0, -0.1, 0.5], 0.06), eye = B(0.15, 0.03, 0.42, 0.09, 0.045, 0.12), glint = B(0.15, 0.03, 0.34, 0.085, 0.05, 0.06);
    const hair = C([0.34, 0.1, -0.08], 0.2, [0.52, -0.86, 0.1], 0.1), nape = B(0, -0.1, -0.24, 0.46, 0.6, 0.3), band0 = B(0, 0.1, 0, 0.41, 0.52, 0.47), spike = [0, 0.62, 1.2].map((a, i) => C([Math.sin(a) * 0.36, 0.4, Math.cos(a) * 0.4], 0.055, [Math.sin(a) * 0.42, 0.78 - i * 0.07, Math.cos(a) * 0.44], 0.006));
    const fur = B(1.0, -0.98, -0.06, 0.62, 0.38, 0.5), ruff = C([0.2, -0.66, 0.26], 0.2, [0.8, -0.76, 0.16], 0.3), chest = B(0, -1.8, -0.1, 1.1, 1.1, 0.6), arm = C([1.26, -1.2, 0], 0.34, [1.5, -1.98, 0.34], 0.28), fore = C([1.5, -1.98, 0.34], 0.27, [1.3, -2.3, 0.86], 0.2), clasp = B(0, -0.98, 0.52, 0.15, 0.17, 0.12);
    return (px, y, z) => {
      const x = Math.abs(px);
      let d = 9, m = SKIN;
      const take = (v, n) => { if (v < d) { d = v; m = n; } };
      if (y < -0.4) {
        const lock = 0.1 * Math.abs(Math.sin(x * 13 + Math.sin(y * 9) * 1.1)) * Math.abs(Math.cos(y * 8 + x * 4)) - 0.04;
        d = chest(x, y, z); take(Math.min(arm(x, y, z), fore(x, y, z)), IRON); take(join(fur(x, y, z), ruff(x, y, z), 0.14) - lock, HAIR); take(clasp(x, y, z), GOLD);
      }
      if (y > -1.2 && x < 0.9) {
        let h = join(skull(x, y, z), jaw(x, y, z), 0.12); h = join(h, brow(x, y, z), 0.05); h = join(h, nose(x, y, z), 0.03); h = -join(-h, eye(x, y, z), 0.02); take(h, SKIN); take(glint(x, y, z), EYE);
        const lk = 0.045 * strand(x * 1.8, y, z) - 0.02; take(join(hair(x, y, z), nape(x, y, z), 0.12) - lk, HAIR);
        if (y > 0.1) { take(Math.max(band0(x, y, z), Math.abs(y - 0.36) - 0.075), GOLD); for (const f of spike) take(f(x, y, z), GOLD); }
      }
      if (y > 0.2) { let e = 9; for (const f of horn) e = join(e, f(x, y, z), 0.04); take(e - 0.01 * Math.sin((x + y) * 44), HORN); }
      mat = m;
      return d * 0.86;
    };
  })();
  const godForm = sculpt({
    dist: godDist, axes: K.axes({ yaw: 0.04, pitch: 0.1, roll: 0 }), s: GOD.s, box: { x: -178, y: -156, w: 178, h: 184 },
    key: [-0.78, 0.6, -0.12], fill: [0.8, 0.56, -0.12], fillK: 0.8, lamp: [0, -3, 2.6, 1.5],
    tint: (x, y, z, m) => (m === EYE ? -0.03 : (y < -0.9 && m === SKIN ? 0.4 + 0.5 * Math.abs(Math.sin(x * 7 + Math.sin(y * 3))) : 1) * (0.66 + 0.5 * noise(x * 8 + z * 5 + 9, y * 8 + 5)) * (m === HAIR ? 0.5 + 0.6 * noise(x * 24, y * 9) : 1)),
  });
  const godEyes = [-1, 1].map((s) => godForm.pt(...GOD.at, s * 0.15, 0.03, 0.42));
  function godPaint(c) {
    const S = GILD;
    godForm.draw(c, ...GOD.at, [S.skin, PITC.horn, PITC.gold, S.fur, S.skin, S.skin, S.skin], 1.15);
    godForm.light(c, ...GOD.at, VAULT.candle, 0.9);
  }
  // Waffe je Sprite: aufrecht neben ihm, die Faust liegt darauf
  function godArms(type) {
    return (c) => {
      const S = ['#080406', '#5a4634', '#ffe9a8'], D = ['#060304', '#2c1c14', '#c88a3a'], x = 646, fist = (a, b) => { for (let i = 0; i < 4; i++) K.poly(c, a - 14 + i * 9, b, 0, [[-5, -6], [4, -7], [5, 6], [-4, 7]], D, 2); };
      if (type === 'player') {      // Klinge nach oben
        K.poly(c, x, 304, 0, [[-8, 0], [8, 0], [7, -92], [0, -114], [-7, -92]], S); K.litLine(c, [[x, 300], [x, 216]], 2, D); K.litLine(c, [[x - 30, 306], [x + 30, 306]], 8, S); K.litLine(c, [[x, 312], [x, 352]], 7, D); fist(x, 324);
      } else if (type === 'axeman') {
        K.litLine(c, [[x, 440], [x, 196]], 7, D);
        for (const s of [-1, 1]) K.poly(c, x, 232, 0, [[s * 4, -20], [s * 26, -36], [s * 42, -26], [s * 48, 0], [s * 42, 26], [s * 26, 36], [s * 4, 20]], S);
        K.poly(c, x, 196, 0, [[-5, 0], [0, -22], [5, 0]], S); fist(x, 312);
      } else if (type === 'hexer') {
        K.litLine(c, [[x + 2, 440], [x, 330], [x + 3, 210]], 6, D); K.gems(c, x + 3, 196, [[0, 48, 8], [-0.5, 26, 5], [0.5, 26, 5]]);
        K.poly(c, x + 2, 204, 0, [[-15, -12], [-10, -20], [10, -20], [15, -12], [11, 4], [6, 6], [5, 14], [-5, 14], [-6, 6], [-11, 4]], S); for (const s of [-1, 1]) box(c, x + 1 + s * 6 - 3, 194, 6, 6, '#0a0406'); fist(x, 316);
      } else for (const s of [-1, 1]) {      // Krallen an beiden Fäusten
        const X = 508 + s * 134;
        for (let i = 0; i < 3; i++) K.poly(c, X + (i - 1) * 13, 330, s * 0.1 + (i - 1) * 0.12, [[-5, 0], [-6, -52], [s * 7, -98], [5, -50], [5, 0]], S);
        K.poly(c, X, 340, 0, [[-24, -14], [24, -14], [20, 14], [-20, 14]], D); fist(X, 342);
      }
    };
  }
  function godBack(c) {      // Pfosten und Hörner des Throns hinter ihm
    const D = GILD.rock.slice(0, 10);
    for (const s of [-1, 1]) {
      litStone(c, s < 0 ? 330 : 626, 150, 84, 390, (x, y) => { const u = Math.abs(x - 508) - 158, top = 196 + Math.abs(u) * 0.4 + (noise(x * 0.12, 5) - 0.5) * 8; return Math.abs(u) > 20 || y < top ? null : masonry(x, y, 24, 18, 5, 0.2); }, D, 508, 0.5);
      const X = (v) => 508 + s * v; K.litLine(c, [[X(158), 204], [X(186), 176], [X(206), 132], [X(198), 84]], 13, ['#060304', '#1c100c', '#ffc850']); K.litLine(c, [[X(199), 98], [X(192), 66]], 6, ['#060304', '#1c100c', '#ffc850']);
    }
  }

  /* ---- Die erste Morgenröte ---- */
  const MORN = {
    sky: bands([[0, '#241c40'], [0.2, '#4a3260'], [0.42, '#92506a'], [0.62, '#e0805a'], [0.8, '#ffb868'], [0.93, '#ffe298'], [1, '#fffbe0']], 18),
    rock: bands([[0, '#0c0a14'], [0.22, '#221c2c'], [0.45, '#4a3a44'], [0.68, '#8a6450'], [0.87, '#e0a064'], [1, '#fff0b8']], 14),
    far: bands([[0, '#2c2440'], [0.3, '#4a3650'], [0.6, '#8a5a60'], [0.85, '#d89068'], [1, '#ffe0a0']], 12),
    hill: bands([[0, '#1a1a26'], [0.3, '#2c3434'], [0.55, '#4e5a3e'], [0.78, '#94904a'], [1, '#ffe48a']], 12),
  };
  const SUN = { x: 560, y0: 420, y: 262, r: 62 };
  function mornSky(c) {
    const s = (x, y) => noise(x * 0.005 + 13, y * 0.03) * 0.6 + noise(x * 0.02, y * 0.09 + 5) * 0.4;
    dither(c, 0, 0, LW, VIEW_H, (x, y) => { const d = Math.hypot((x - SUN.x) * 0.7, y - 320), n = s(x, y), low = s(x + (SUN.x - x) * 0.04, y + 10); return clamp(0.06 + (y / 400) * 0.42 + 0.5 * Math.exp(-d / 150) + clamp((n - low) * 2.4, -0.07, 0.15) + (n - 0.5) * 0.14, 0, 1); }, MORN.sky);
    K.stars(c, LW, 40, 4, ['#6a5a86', '#a898c0'], 130);
  }
  const mornHill = perLine((x) => 340 + (noise(x * 0.011, 21) - 0.5) * 34 + (noise(x * 0.07, 25) - 0.5) * 5);
  function mornFar(c) {
    const f = perLine((x) => 322 - 70 * Math.abs(noise(x * 0.01, 31) - 0.5) * 2 + (noise(x * 0.06, 8) - 0.5) * 10);
    litStone(c, 0, 180, LW, 360, (x, y) => (y < f(x) ? null : clamp(0.42 + (y - f(x)) / 260 + (noise(x * 0.04, y * 0.08) - 0.5) * 0.12, 0, 1)), MORN.far, SUN.x, 0.3);
    // die Ruinen, verloschen; dazwischen wieder Grün
    litStone(c, 0, 180, LW, 360, (x, y) => {
      const i = Math.floor(x / 58), h = hash(i, 91), u = x - (i + 0.5) * 58, hw = 9 + h * 12, top = mornHill(x) - 30 - h * 80 + (noise(x * 0.2, i) - 0.5) * 26;
      if (y > mornHill(x) || h < 0.36 || Math.abs(u) > hw || y < top || Math.abs(x - SUN.x) < 100) return null;
      return K.ogive(u, y, 5, top + 30, top + 48) > 0 ? null : clamp(masonry(x, y, 12, 7, i, 0.24), 0, 1);
    }, MORN.rock, SUN.x, 0.55);
    dither(c, 0, 280, LW, 260, (x, y) => { const d = y - mornHill(x); return d < 0 ? null : clamp(0.5 + (d < 3 ? 0.4 : 0) - d / 150 + (noise(x * 0.05, y * 0.12) - 0.5) * 0.4 + 0.3 * Math.exp(-(((x - SUN.x) / 160) ** 2)), 0, 1); }, MORN.hill);
    const r = mulberry32(12);
    for (let i = 0; i < 9; i++) { const x = 60 + i * 112 + r() * 40, h = 40 + r() * 46; if (Math.abs(x - 508) > 120) K.fir(c, x, mornHill(snap(x) + 1) + 12, h, 40 + i, MORN.hill.slice(1, 9), SUN.x); }
  }
  function mornSpur(c) {
    loneSpur(c, { rock: MORN.rock }, ['#0c0a14', '#4a3a44', '#ffd890'], ['#7a6058', '#ffe0b0']);
    const r = mulberry32(8), at = (x) => spur(snap(x) + 1);
    for (let i = 0; i < 150; i++) {      // Gras und erste Blüten im Fels
      const x = 330 + r() * 380, y = at(x), h = 4 + r() * 11, l = (r() - 0.3) * 5;
      if (Math.abs(x - 508) < 26 && r() < 0.6) continue;
      for (let k = 0; k < h; k += 2) box(c, x + l * (k / h) ** 2, y - k, 2, 2, k > h * 0.55 ? '#d8d868' : k > h * 0.25 ? '#7a8c3c' : '#38482c');
      if (i % 7 === 0) { box(c, x + l - 2, y - h - 2, 4, 4, i % 2 ? '#ffe8f0' : '#ff9a7a'); box(c, x + l, y - h, 2, 2, '#ffd34a'); }
    }
  }
  const mornRays = (c) => dither(c, 0, 0, LW, VIEW_H, (x, y) => { const u = x - SUN.x, v = SUN.y - y, a = Math.atan2(v, u), d = Math.hypot(u, v); return v < -60 ? null : clamp((noise(a * 7 + 20, 3) - 0.42) * 3.2, 0, 1) * clamp(1.1 - d / 620, 0, 1) * clamp(d / 90, 0, 1); }, bands([[0, '#ffdc90', 0], [0.3, '#ffdc90', 0.08], [1, '#fff4c8', 0.3]], 7));

  /* ---- Scherben ---- den gemalten Thron in Bruchstücke zerlegen; was unter der Bruchlinie liegt, bleibt als Stumpf stehen */
  function breakThrone() {
    const src = need('throne', () => layer(thronePaint)).c, w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, r = mulberry32(27), seeds = [];
    for (let i = 0; i < 34; i++) seeds.push([MX / 2 + (r() - 0.5) * 156, 14 + r() * 158]);
    const own = new Int8Array(w * h).fill(-1), B = seeds.map(() => [w, h, 0, 0]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!d[(y * w + x) * 4 + 3]) continue;
      if (y > 166 + (noise(x * 0.16, 5) - 0.5) * 34 - (Math.abs(x - MX / 2) > 64 ? 26 : 0)) { own[y * w + x] = 100; continue; }
      let a = 1e9, k = 0;
      seeds.forEach(([sx, sy], i) => { const q = Math.hypot(x - sx + (noise(x * 0.2, y * 0.2) - 0.5) * 7, (y - sy) * 0.8); if (q < a) { a = q; k = i; } });
      own[y * w + x] = k;
      const b = B[k]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
    const cut = (x0, y0, cw, ch, id) => {
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      const c = cv.getContext('2d'), img = c.createImageData(cw, ch);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = (y + y0) * w + x + x0, o = (y * cw + x) * 4;
        if (id === 'edge') { if (own[i] < 0 || (own[i] === own[i + 1] && own[i] === own[i + w])) continue; if (own[i + 1] < 0 || own[i + w] < 0) continue; img.data.set([255, 214, 120, 255], o); continue; }
        if (own[i] !== id) continue;
        const rim = own[i - w] !== id && own[i - w] >= 0;      // frische Bruchkante glüht
        img.data.set(rim ? [255, 150, 60, 255] : [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], 255], o);
      }
      c.putImageData(img, 0, 0);
      return cv;
    };
    const bits = [];
    B.forEach(([x0, y0, x1, y1], i) => { if (x1 < x0) return; const mx = (x0 + x1) / 2 - MX / 2; bits.push({ cv: cut(x0, y0, x1 - x0 + 1, y1 - y0 + 1, i), x: x0 * 2, y: y0 * 2, h: (y1 - y0 + 1) * 2, vx: 60 + mx * 3.4 + (r() - 0.5) * 120, vy: -90 - r() * 260 - (160 - y0) * 0.5, rest: 396 + r() * 40 }); });
    return { bits, stump: { c: cut(0, 0, w, h - 1, 100), w: LW, h: VIEW_H - 2 }, edge: { c: cut(0, 0, w - 1, h - 1, 'edge'), w: LW - 2, h: VIEW_H - 2 } };
  }
  // Riss im Gewölbe, dahinter der Morgen
  const riftHalf = (y) => clamp((1 - (y - 30) / 236) * 104, 0, 200) * (0.72 + 0.6 * noise(y * 0.045, 3)) + (noise(y * 0.2, 9) - 0.5) * 12;
  const riftMid = (y) => 560 + (noise(y * 0.03, 14) - 0.5) * 44 - y * 0.1;
  const riftPic = (c) => {
    dither(c, 340, 0, 440, 280, (x, y) => { const e = riftHalf(y) - Math.abs(x - riftMid(y)); return e < 0 ? null : e < 4 ? 0.98 : clamp(0.42 + y / 520 + (noise(x * 0.012, y * 0.05) - 0.5) * 0.4, 0, 1); }, MORN.sky);
  };
  const riftBeam = (c) => dither(c, 240, 0, 620, 470, (x, y) => { const w = 60 + y * 0.5, u = (x - 550 + y * 0.12) / w; return Math.abs(u) > 1 ? null : clamp((1 - Math.abs(u)) * (1.05 - y / 620) + (noise(u * 5 + 9, 2) - 0.5) * 0.7, 0, 1); }, bands([[0, '#ffc888', 0], [0.4, '#ffd49a', 0.2], [1, '#fff0c8', 0.6]], 7));

  /* =========================================================
     DIE ASCHENACHT ---- vor der Stufe Hart, fünf Bilder, eines je Zeile (story.ash.lines): alles ist grau, nur die Glut hat Farbe
       0 der Thron in Trümmern · 1 die Glut darunter · 2 das Gesicht in der Asche · 3 Baal erhebt sich · 4 was fällt, steht wieder auf
     ========================================================= */
  const GREY = {
    sky: bands([[0, '#090a10'], [0.3, '#171922'], [0.55, '#30333e'], [0.78, '#5c5f6a'], [0.92, '#92949a'], [1, '#c8c6c4']], 15),
    disc: bands([[0, '#54565e'], [0.3, '#7c7e84'], [0.6, '#a8a8aa'], [0.85, '#d0cdc8'], [1, '#f0ebe0']], 12),
    rock: bands([[0, '#050509'], [0.25, '#101118'], [0.5, '#272933'], [0.74, '#565862'], [0.9, '#94949a'], [1, '#e0dcd4']], 14),
    ash: bands([[0, '#0b0b11'], [0.25, '#1f2028'], [0.5, '#42434c'], [0.74, '#76767c'], [0.9, '#aaa8a8'], [1, '#e4dfd8']], 14),
    coal: bands([[0, '#7a1408', 0.3], [0.4, '#e0480e', 0.8], [0.8, '#ffa83a'], [1, '#fff2b0']], 8),
    bone: bands([[0, '#0a0a0e'], [0.3, '#2a2a30'], [0.6, '#66646a'], [0.85, '#a8a49e'], [1, '#e8e0d4']], 13),
  };
  // Wetterleuchten: Doppelblitz ab der Zeit at (Uhr der Seite), im Takt mit dem Donner (storySounds in js/game.js)
  const flash = (pt, at = 0.05) => { const s = pt - at; return s < 0 ? 0 : s < 0.1 ? 1 : s < 0.2 ? 0.25 : s < 0.32 ? 0.8 : Math.max(0, 0.8 * (1 - (s - 0.32) / 0.7)); };
  // Mauerbrocken: gedrehter Quader mit heller Oberseite, Bruchkanten und Rissen; w = halbe Breite, (lx) = Seite des Lichts
  function chunk(c, x, y, w, a, cols, lx = MX) {
    const ca = Math.cos(a), sa = Math.sin(a), h = w * 0.62, s = lx > x ? 1 : -1;
    dither(c, x - w * 1.5, y - w * 1.5, w * 3, w * 3, (X, Y) => {
      const u = (X - x) * ca + (Y - y) * sa, v = -(X - x) * sa + (Y - y) * ca, r = (noise(X * 0.16 + x, Y * 0.16) - 0.5) * w * 0.5, e = Math.min(w - Math.abs(u), h - Math.abs(v)) + r * 0.6;
      if (e < 0) return null;
      const top = v < -h * 0.3 + u * 0.16, crack = Math.abs(noise(X * 0.09 + x, Y * 0.09 + 3) - 0.5) < 0.03;
      return clamp((top ? 0.68 : 0.32 + s * u / w * 0.14) + (e < 2.5 ? (v < 0 ? 0.2 : -0.24) : 0) - (crack ? 0.22 : 0) + (noise(X * 0.2, Y * 0.2) - 0.5) * 0.26, 0, 1);
    }, cols);
  }
  // gezackter Blitz von (x, y) abwärts, mit einem Ast
  function boltPic(c, x, y, len, seed, wd = 5) {
    const r = mulberry32(seed), pts = [[x, y]];
    while (pts[pts.length - 1][1] < y + len) { const [a, b] = pts[pts.length - 1]; pts.push([a + (r() - 0.5) * 44, b + 12 + r() * 20]); }
    const line = (p, w) => K.litLine(c, p, w, ['#5a62a0', '#c4ccf4', '#ffffff']);
    line(pts, wd);
    for (const i of [3, 6]) if (pts[i]) { const s = r() < 0.5 ? -1 : 1, q = [pts[i]]; for (let k = 0; k < 4; k++) { const [a, b] = q[k]; q.push([a + s * (10 + r() * 20), b + 8 + r() * 14]); } line(q, wd * 0.5); }
  }

  /* ---- 0 Der Thron in Trümmern ---- ein Kirchenschiff in die Tiefe: vier Bögen hintereinander, je weiter weg, desto heller der Aschedunst */
  const NAVE = [[178, 236, 430], [250, 216, 430], [340, 190, 418], [470, 150, 440]];      // [halbe Breite, Kämpferhöhe, Schwelle]
  const naveRift = (y) => 640 + (noise(y * 0.03, 77) - 0.5) * 60 + (y - 40) * 0.22;
  function naveBack(c) {
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {      // offener Himmel hinter der eingestürzten Apsis
      const n = noise(x * 0.008 + 4, y * 0.026) * 0.6 + noise(x * 0.03, y * 0.08 + 9) * 0.4, d = Math.hypot((x - MX) * 0.8, y - 300);
      return clamp(0.34 + 0.5 * Math.exp(-d / 150) + (n - 0.5) * 0.7 - (y < 130 ? (130 - y) / 400 : 0), 0, 1);
    }, GREY.sky);
    litStone(c, 330, 150, 380, 260, (x, y) => {      // Reste der Apsis: Mauerzähne mit leeren Fenstern
      const u = x - MX, top = 214 + Math.abs(noise(x * 0.05, 3) - 0.5) * 190 - Math.abs(u) * 0.34;
      return y < top || K.ogive(((u + 420) % 60) - 30, y, 13, 262, 350) > 0 ? null : 0.34 + masonry(x, y, 18, 10, 4, 0.16);
    }, GREY.sky.slice(1, 12), MX, 0.2);
  }
  function naveArch(c, i) {
    const [hw, ys, foot] = NAVE[i], far = 1 - i / 3;
    litStone(c, 0, 0, LW, VIEW_H, (x, y) => {
      const u = x - MX, torn = (noise(x * 0.045, y * 0.045 + i * 9) - 0.5) * 70 + (noise(x * 0.16, y * 0.16 + i) - 0.5) * 14;
      if (y > foot) return null;
      const o = K.ogive(u, y, hw, ys, foot);
      if (o > 0) return null;
      // das Gewölbe ist rechts oben aufgerissen: durch alle Bögen fällt derselbe Spalt
      const gap = 74 + i * 26 - Math.abs(x - naveRift(y) - i * 30) + torn;
      if (y < ys + 10 && gap > 0) return null;
      const rib = -o < 9 + i * 2 ? 0.5 - Math.abs(-o - 4 - i) * 0.03 : -o < 13 + i * 2 ? 0.05 : masonry(x, y, 22 + i * 7, 12 + i * 3, i, 0.24), shaft = y > ys && -o < 34 + i * 10 ? 0.12 * Math.sin((-o / (34 + i * 10)) * Math.PI * 3) : 0;
      return clamp((rib + shaft) * (1 - far * 0.3) + far * 0.34 - (i === 3 ? 0.05 : 0) + (y > foot - 60 ? (y - foot + 60) / 60 * 0.1 : 0), 0, 1);
    }, ASHEN.wall, MX + 60, 0.4 - i * 0.04);
  }
  const naveAsh = [396, 392, 402, 412].map((y0, i) => perLine((x) => y0 + (noise(x * (0.011 + i * 0.002), 50 + i) - 0.5) * 30 + (noise(x * 0.08, 60 + i) - 0.5) * 5 + (i === 1 ? 16 : 0) - (i === 3 ? 26 * Math.exp(-(((x - 180) / 150) ** 2)) + 46 * Math.exp(-(((x - 880) / 130) ** 2)) : 0)));
  // der Stumpf des Throns, erkaltet
  function coldStump(c, dy) {
    const S = L.bits.stump, put1 = () => c.drawImage(S.c, 0, dy, S.w, S.h);
    c.save(); put1();
    c.globalCompositeOperation = 'saturation'; c.globalAlpha = 0.75; c.fillStyle = '#808080'; c.fillRect(0, 0, LW, VIEW_H);
    c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1; put1();
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(88,90,104,0.45)'; c.fillRect(0, 0, LW, VIEW_H);
    c.restore();
  }
  function naveMid(c) {      // der Stumpf des Throns, halb verweht
    coldStump(c, -6);
    dither(c, 330, 250, 380, 170, (x, y) => clamp((noise(x * 0.03, y * 0.16) - 0.5) * 1.6 + (y - 350) / 120, 0, 1), bands([[0, '#76767e', 0], [0.4, '#76767e', 0.3], [1, '#a4a2a2', 0.75]], 6), true);
    const r = mulberry32(44);
    for (const [x, w, a] of [[356, 24, 0.5], [684, 30, -0.4], [734, 18, 0.9], [322, 15, -0.8]]) chunk(c, x, naveAsh[1](snap(x) + 1) - w * 0.2, w, a, GREY.ash);
    ashField(c, naveAsh[1], GREY.ash, MX, 31);
    for (const [x, w, a] of [[420, 12, 0.3], [628, 14, -0.7], [586, 9, 0.2]]) chunk(c, x, naveAsh[1](snap(x) + 1) + 4, w, a, GREY.ash);
    for (let i = 0; i < 20; i++) { const x = 180 + r() * 680; K.skull(c, x, naveAsh[1](snap(x) + 1) + 2 + r() * 16, '#5a5a60', '#b4b0ac'); }
  }
  // gestürzte Säule aus Trommeln, davor Wehen
  function naveFront(c) {
    ashField(c, naveAsh[2], GREY.ash, 420, 13);
    for (const [x, y, R0, w, a] of [[742, 402, 30, 44, 0.1], [806, 404, 31, 40, -0.06], [872, 398, 31, 46, 0.16], [956, 410, 32, 42, -0.12]]) dither(c, x - 60, y - 60, 120, 110, (X, Y) => {
      const ca = Math.cos(a), sa = Math.sin(a), u = (X - x) * ca + (Y - y) * sa, v = -(X - x) * sa + (Y - y) * ca, cap = Math.hypot((u + w / 2) / 11, v / R0);
      if (cap < 1) return clamp(0.66 - cap * 0.2 + (cap > 0.86 ? 0.2 : cap < 0.2 ? -0.5 : 0) + (noise(X * 0.1, Y * 0.1) - 0.5) * 0.3, 0, 1);
      if (Math.abs(v) > R0 || u < -w / 2 || u > w / 2 - 3 + (noise(Y * 0.2, x) - 0.5) * 8) return null;
      const th = Math.asin(v / R0); return clamp(0.5 - v / R0 * 0.42 - (Math.abs(((th * 3.4) % 1 + 1) % 1 - 0.5) < 0.12 ? 0.22 : 0) + (noise(X * 0.09, Y * 0.09) - 0.5) * 0.24, 0, 1);
    }, GREY.rock);
    for (const [ax, ay, len, s] of [[196, 30, 220, 11], [318, 30, 120, 8], [842, 30, 250, 11]]) K.chain(c, K.sag(ax, ay, ax + 8, ay + len, 3), s, K.HELL.iron.map(([a, b, d, e]) => { const m = (a + b + d) / 3; return [m * 0.86, m * 0.88, m, e]; }), 640, 60, 0.8);
    ashField(c, naveAsh[3], GREY.ash.slice(0, 12), 420, 3);
    for (const [x0, a, l] of [[226, 0.24, 62], [128, -0.2, 80], [444, -0.36, 44]]) K.litLine(c, [[x0, naveAsh[3](snap(x0) + 1) + 8], [x0 + a * l, naveAsh[3](snap(x0) + 1) - l]], 4, ['#07070b', '#34343e', '#a8a4a4']);
  }
  // Asche rinnt in dünnen Strähnen aus dem Gewölbe: [x, Quelle, Aufschlag, Breite]
  function trickle(c, t, list, X, dy = 0, cols = ['#6a6a72', '#a09c9c', '#4a4a52']) {
    for (const [x, y0, y1, w, p = 0] of list) {
      const a = Math.sin(t * 0.7 + p * 3) > -0.5 ? 1 : 0.4;
      for (let i = 0; i < 46; i++) { const q = (t * 0.8 + i / 46 + p) % 1, y = lerp(y0, y1, q * q * 0.6 + q * 0.4); c.globalAlpha = stepA(a * (0.95 - q * 0.4)); box(c, x + X + (hash(i, Math.floor(t * 0.8 + i / 46 + p) + (x | 0)) - 0.5) * w * (0.6 + q * 1.4), y + dy, i % 5 ? 2 : 4, 2 + (i % 4) * 2, cols[i % 3]); }
      for (let i = 0; i < 6; i++) { const q = (t * 1.1 + i / 6) % 1; c.globalAlpha = stepA((1 - q) * a * 0.8); box(c, x + X + (i - 2.5) * w * 0.8 * q, y1 + dy - Math.sin(q * Math.PI) * 8, 4, 2, cols[i % 3]); }
    }
    c.globalAlpha = 1;
  }

  /* ---- 1 Glut unter dem Thron ---- hoher Schnitt durch die Asche: Wehen, Schutt und Gebein, ganz unten ein Glutnest */
  const PITH = { h: 1060, x: 540, y: 884 };
  const pithTop = perLine((x) => 338 - 24 * Math.exp(-(((x - MX) / 220) ** 2)) + (noise(x * 0.014, 71) - 0.5) * 24 + (noise(x * 0.09, 72) - 0.5) * 5);
  const pithNest = (x, y) => 1 - Math.hypot((x - PITH.x) / 168, (y - PITH.y) / 86) + (noise(x * 0.03, y * 0.03 + 5) - 0.5) * 0.5;      // > 0 = Höhlung
  function pithCut(c) {
    const H = PITH.h, G = K.crag(0, 560, LW, H - 560, 151, 1);
    coldStump(c, -72);
    dither(c, 0, 280, LW, H - 280, (x, y) => {
      const d = y - pithTop(x);
      if (d < 0) return null;
      const warp = d + (noise(x * 0.01, y * 0.006) - 0.5) * 90, lay = noise(3, warp * 0.05) * 0.6 + noise(9, warp * 0.16) * 0.4, l = Math.hypot(x - PITH.x, y - PITH.y), warm = Math.exp(-l / 120);
      const rock = clamp((warp - 330) / 60 + (noise(x * 0.03, y * 0.03) - 0.5) * 2, 0, 1), ash = 0.34 + (lay - 0.5) * 0.7 + (noise(x * 0.16, y * 0.16) - 0.5) * 0.2 - d / 1500 + (d < 3 ? 0.4 : 0);
      if (rock > 0.5 && pithNest(x, y) > 0) return clamp(0.12 + 0.2 * noise(x * 0.06, y * 0.06), 0, 1);
      return clamp(rock > 0.5 ? G.face(x, y) * 1.5 + G.lit(x, y, PITH.x, PITH.y, 130) * 1.1 : ash * (rock > 0.3 ? 0.5 : 1) + warm * 0.2, 0, 1);
    }, GREY.rock);
    // warmer Schein auf dem Fels ringsum
    dither(c, PITH.x - 330, PITH.y - 260, 660, 440, (x, y) => { if (pithNest(x, y) > 0) return null; const e = G.lit(x, y, PITH.x, PITH.y + 10, 90); return clamp(e * 1.5, 0, 1) * clamp(1.35 - Math.hypot((x - PITH.x) / 330, (y - PITH.y + 40) / 215) * 1.35, 0, 1); }, PITC.glow, true);
    // Verschüttetes: Riesenhand, die nach der Glut greift, Ketten, Rippen, Schädel
    const T = K.timber(200, 380, 680, 470);
    T.path([[350, 392, 30], [372, 470, 25], [418, 560, 22], [446, 616, 25]], { seed: 5, rough: 0.12 });
    [[-22, 40, 5], [-4, 62, 9], [16, 66, 2], [36, 48, 7]].forEach(([u, l, s], i) => T.path([[446 + u * 0.6, 622, 11, 4], [462 + u * 1.5, 654, 9.4, 8], [470 + u * 1.7 + i * 3, 664 + l * 0.7, 7.4, 10], [474 + u * 1.5 + i * 5, 688 + l, 2.4, 10]], { seed: s, rough: 0.08 }));
    T.path([[440, 606, 11, 8], [410, 640, 9, 10], [416, 676, 3, 12]], { seed: 21, rough: 0.08 });
    for (let i = 0; i < 5; i++) T.path([[700 + i * 8, 470 + i * 30, 8], [770 + i * 4, 452 + i * 32, 7.4], [828 - i * 4, 486 + i * 31, 5.6], [840 - i * 6, 530 + i * 28, 1.6]], { seed: 30 + i, rough: 0.12 });
    T.path([[694, 446, 9], [708, 540, 9.6], [740, 636, 8]], { seed: 41, rough: 0.34 });
    T.paint(c, GREY.bone, { moon: [PITH.x, PITH.y - 60], reach: 380, fill: 0.44, bark: 0.4, fire: [PITH.x, PITH.y, 170], fireCols: SIEGE.fire });
    for (const [a, b, s] of [[[250, 330], [300, 700], 12], [[610, 340], [642, 742], 10]]) K.chain(c, K.sag(...a, ...b, 14), s, K.HELL.iron.map(([p, q, d, e]) => { const m = (p + q + d) / 3; return [m * 1.06, m * 0.96, m, e]; }), PITH.x, PITH.y, 0.8);
    const r = mulberry32(9);
    for (let i = 0; i < 46; i++) { const x = 40 + r() * 960, y = pithTop(snap(x) + 1) + 24 + r() * 330, w = 6 + r() * 12; if (r() < 0.4) K.skull(c, x, y, '#66646a', '#b8b2aa'); else chunk(c, x, y, w, r() * 3, GREY.rock, PITH.x); }
    chunk(c, 346, 398, 34, 0.4, GREY.rock, PITH.x); chunk(c, 372, 422, 18, -0.5, GREY.rock, PITH.x);
    // Glutbett: verkohlte Brocken
    for (let i = 0; i < 40; i++) { const q = r() * 2 - 1, x = PITH.x + q * 126, y = PITH.y + 40 - q * q * 22 + r() * 18, w = 7 + r() * 9; K.poly(c, x, y, r() * 3, [[-w, -w * 0.4], [w * 0.4, -w * 0.8], [w, w * 0.2], [0, w * 0.7]], ['#0a0406', '#1e1012', '#6a2a1a'], 2); }
  }
  const pithGlow = (c) => dither(c, 0, 560, LW, PITH.h - 560, (x, y) => {
    const l = Math.hypot(x - PITH.x, (y - PITH.y) * 1.3), v = noise(x * 0.07, y * 0.1 + 7) * 0.7 + noise(x * 0.17, y * 0.2) * 0.3, floor = y - PITH.y - 16 + ((x - PITH.x) / 126) ** 2 * 26;
    return pithNest(x, y) > -0.1 && floor > 0 && v > 0.47 ? clamp(1.2 - l / 200 + (v - 0.6) * 1.2, 0, 1) : null;
  }, GREY.coal);

  /* ---- 2 Das Gesicht in der Asche ---- Risse und Lidspalten sind ein eigener Stoff (MAW): er wird getrennt gezeichnet und glüht im Schlag */
  const FACE = { at: [580, 262], s: 150 };
  const cinder = sculpt({
    dist: baalForm({ open: 0.22, wide: true }), axes: K.axes({ yaw: 0.34, pitch: 0.02, roll: 0.1 }), s: FACE.s, box: { x: -350, y: -226, w: 372, h: 178 },
    key: [0.5, 0.62, 0.56], fill: [-0.8, 0.2, 0.4], fillK: 0.2, lamp: [0.1, -1.5, 2.1, 0.9],
    tint(x, y, z, m, up) {
      if (m === MAW) return -0.9;
      const vein = Math.abs(noise(x * 1.9 + z * 0.8 + 32, y * 2.1 + 11) - 0.5), fine = Math.abs(noise(x * 4.6 + z + 7, y * 4.4 + 51) - 0.5), grain = 0.6 + 0.46 * noise(x * 7 + z * 5 + 40, y * 8 + 9) + 0.2 * noise(x * 19, y * 19 + z * 7);
      if ((m === SKIN || m === LID) && (vein < 0.013 || (fine < 0.012 && vein < 0.09))) { mat = MAW; return -clamp(0.95 - Math.hypot(x, y + 0.2, z - 1) * 0.3, 0.35, 0.9); }
      return grain * (0.78 + 0.5 * noise(x * 34, y * 34 + z * 20)) * (vein < 0.03 ? 0.55 : 1) * (0.8 + Math.max(0, up) * 0.55) * (m === HAIR ? 0.34 + 0.6 * strand(x, y, z) : m === LID ? 1.2 : 1);
    },
  });
  const cinderNose = [-1, 1].map((s) => cinder.pt(...FACE.at, s * 0.11, -0.36, 1.3)), cinderEyes = [-1, 1].map((s) => cinder.pt(...FACE.at, s * 0.35, -0.03, 0.92));
  const faceAsh = perLine((x) => 392 - 34 * Math.exp(-(((x - 800) / 150) ** 2)) - 26 * Math.exp(-(((x - 320) / 130) ** 2)) + (noise(x * 0.013, 91) - 0.5) * 20 + (noise(x * 0.09, 92) - 0.5) * 5);
  function faceBack(c) {
    dither(c, 0, 0, LW, VIEW_H, (x, y) => { const n = noise(x * 0.006 + 40, y * 0.02) * 0.6 + noise(x * 0.024, y * 0.06 + 5) * 0.4; return clamp(0.1 + (n - 0.42) * 0.6 + 0.24 * Math.exp(-Math.hypot(x - 820, y - 110) / 170), 0, 0.8); }, ASHEN.wall);
    for (const [x, hw, t] of [[120, 30, 0.2], [330, 22, 0.14], [930, 34, 0.24]]) pillar(c, x, hw, 0, 430, x, t, ASHEN.wall, 700, 0.24);
  }
  function faceMid(c) {
    const A = ASHEN;
    cinder.draw(c, ...FACE.at, [A.head, A.horn, A.gold, A.head, A.head, [[14, 10, 14, 1], [22, 14, 18, 1]], A.head, A.head], 1.12);
  }
  function faceHot(c) { cinder.draw(c, ...FACE.at, [null, null, null, null, null, GREY.coal], 0.86); cinder.light(c, ...FACE.at, VAULT.candle, 0.8); }
  function faceFront(c) {
    ashField(c, (x) => faceAsh(x) - 10, GREY.ash, 760, 17); ashField(c, faceAsh, GREY.ash.slice(0, 12), 760, 23);
    const r = mulberry32(12);
    for (let i = 0; i < 24; i++) { const x = r() * LW; chunk(c, x, faceAsh(snap(x) + 1) + 4 + r() * 28, 5 + r() * 8, r() * 3, GREY.ash, 760); }
  }

  /* ---- 3 Baal erhebt sich ---- */
  const RISEN = { at: [MX, 214], s: 86 };
  const riser = sculpt({
    dist: baalForm({ open: 0.75, awake: true, wide: true }), axes: K.axes({ yaw: -0.1, pitch: -0.12, roll: 0.03 }), s: RISEN.s, box: { x: -270, y: -156, w: 270, h: 170 },
    key: [-0.6, 0.66, 0.4], fill: [0.8, 0.3, 0.3], fillK: 0.2, lamp: [0, -3.1, 2.7, 2.3],
    tint(x, y, z, m, up) {
      if (m === EYE) { if (y > 0.4) return -0.6; const q = Math.hypot((Math.abs(x) - 0.33) / 0.2, (y - 0.03) / 0.13); return Math.abs(Math.abs(x) - 0.33) < 0.024 ? -0.02 : -clamp(1.05 - q * 0.62, 0.3, 1); }
      if (m === MAW) return -clamp(0.25 + (1.05 - z) * 0.9 + (noise(x * 9, y * 9) - 0.5) * 0.3, 0.12, 0.95);
      const vein = Math.abs(noise(x * 1.7 + z + 12, y * 1.8 + 61) - 0.5), grain = 0.6 + 0.46 * noise(x * 6 + z * 5 + 40, y * 7 + 9) + 0.2 * noise(x * 17, y * 17 + z * 7);
      if ((m === SKIN || m === IRON) && vein < 0.014) { mat = MAW; return -clamp(0.4 - y * 0.12, 0.35, 0.85); }
      return grain * (vein < 0.03 ? 0.5 : 1) * (0.84 + Math.max(0, up) * 0.6) * (m === HAIR ? 0.3 + 0.75 * strand(x, y, z) : m === IRON ? 0.8 : 1);
    },
  });
  const riserEyes = [-1, 1].map((s) => riser.pt(...RISEN.at, s * 0.35, 0.04, 0.88));
  function riseSky(c) {
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {      // Aschewolke, die sich um die Mitte dreht
      const u = x - MX, v = (y - 170) * 1.5, d = Math.hypot(u, v), a = Math.atan2(v, u) + d * 0.006, n = lerp(0.5, noise(Math.cos(a) * 3.2 + 20, Math.sin(a) * 3.2 + d * 0.012), clamp(d / 90, 0, 1)) * 0.62 + noise(x * 0.03, y * 0.07) * 0.38;
      return clamp(0.2 + 0.4 * Math.exp(-d / 210) + (n - 0.5) * 0.9 - Math.max(0, d - 420) / 1600, 0, 0.92);
    }, GREY.sky);
    // geborstene Pfeiler und Bogenreste zu beiden Seiten
    litStone(c, 0, 40, LW, 400, (x, y) => {
      const u = Math.abs(x - MX), i = Math.floor(u / 96), v = u - i * 96 - 48, top = 96 + hash(i, x > MX ? 5 : 2) * 170 + (noise(x * 0.12, i) - 0.5) * 36;
      if (u < 236 || Math.abs(v) > 18 + (y > 360 ? 6 : 0)) return null;
      return y < top ? null : clamp(masonry(x, y, 18, 13, i, 0.22) + Math.sin((v / 18) * 5) * 0.06, 0, 1);
    }, ASHEN.wall, MX, 0.5);
  }
  const riseTop = perLine((x) => 372 + (noise(x * 0.012, 95) - 0.5) * 24 + (noise(x * 0.08, 96) - 0.5) * 6 - 20 * Math.exp(-(((Math.abs(x - MX) - 300) / 70) ** 2)));
  function riseBody(c) {
    const A = ASHEN, warm = (p, a, b) => p.map(([r0, g0, b0, e]) => [Math.min(255, r0 * a), g0, b0 * b, e]);
    riser.draw(c, ...RISEN.at, [warm(A.head, 1.06, 0.94), warm(A.horn, 1.05, 0.92), PITC.gold, A.floor, PITC.maw, PITC.maw, warm(A.floor, 1, 1)], 1.15);
    riser.light(c, ...RISEN.at, PITC.glow, 1.1);
  }
  // Pranken, die sich auf den Rand stemmen
  function riseHands(c) {
    const T = K.timber(0, 260, LW, 180);
    for (const s of [-1, 1]) {
      const X = (u) => MX + s * u;
      T.path([[X(258), 366, 22], [X(296), 346, 27, 4], [X(338), 352, 24, 4]], { seed: 6 + s, rough: 0.1 });
      for (let i = 0; i < 4; i++) T.path([[X(262 + i * 24), 350 - (i % 3) * 3, 14, 16], [X(262 + i * 26), 368 - (i % 3) * 3, 13, 24], [X(260 + i * 28), 392, 10, 28], [X(260 + i * 28), 420, 2.6, 28]], { seed: i * 3 + s, rough: 0.07 });
      T.path([[X(256), 366, 13, 14], [X(228), 380, 10, 22], [X(218), 408, 3, 24]], { seed: 17 + s, rough: 0.08 });
    }
    T.paint(c, ASHEN.head, { moon: [MX, 120], reach: 620, fill: 0.46, bark: 0.5, fire: [MX, 392, 150], fireCols: SIEGE.fire });
    dither(c, 0, 370, LW, 170, (x, y) => { const d = y - 398 - (noise(x * 0.07, 98) - 0.5) * 18, u = Math.abs(Math.abs(x - MX) - 296); return d < 0 || u > 104 - d * 0.4 ? null : clamp(0.46 + (d < 3 ? 0.3 : 0) - d / 200 + (noise(x * 0.1, y * 0.14) - 0.5) * 0.4, 0, 1); }, GREY.ash);
  }
  function riseFront(c) {
    ashField(c, riseTop, GREY.ash, MX, 27);
    dither(c, 0, 340, LW, 200, (x, y) => { const d = y - riseTop(x); return d < 1 ? null : clamp(0.95 * Math.exp(-(((x - MX) / 170) ** 2)) * Math.exp(-d / 20) * (0.7 + noise(x * 0.05, y * 0.14) * 0.6), 0, 1); }, PITC.glow, true);
  }

  /* ---- 4 Was fällt, steht wieder auf ---- derselbe Felssporn wie im Vorspann, jetzt unter einer Sonne aus Asche */
  const PALE = { sky: GREY.sky, moon: GREY.disc, rock: GREY.rock };
  // Häufchen, aus denen sie aufstehen: [Typ, Abstand zur Mitte, Fuß, Größe der Verzögerung, Reihe]
  const WAKE = (() => {
    const r = mulberry32(64), T = ['ghoul', 'brute', 'cultist', 'werewolf', 'orcguard', 'archer', 'goblin', 'hellknight', 'troll', 'drowned', 'demon', 'legionnaire'], out = [];
    for (const [n, gap, y, st] of [[16, 128, 398, 52], [14, 170, 436, 62]]) for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; out.push({ type: T[Math.floor(r() * T.length)], x: s * (gap + k * st + r() * 20), y: y + (r() - 0.5) * 12 - k * 1.5, at: 0.5 + k * 0.26 + r() * 0.5 + (y > 420 ? 0.5 : 0), near: y > 420 }); }
    return out;
  })();

  /* =========================================================
     BAALS TRAUM ---- vor der Stufe Albtraum, fünf Bilder, eines je Zeile (story.dream.lines): Violett und Blut, alles pocht im Herzschlag
     (o.pulse, heartPulse in js/render.js)
       0 der Barbar sinkt nieder · 1 Baal träumt · 2 die Reiche treiben · 3 der Schatten im Spiegel · 4 erwache
     ========================================================= */
  const DUSK = {
    sky: bands([[0, '#07030c'], [0.3, '#180a24'], [0.55, '#3c1640'], [0.78, '#82284e'], [0.92, '#cc525a'], [1, '#ffa890']], 16),
    wall: bands([[0, '#06030a'], [0.25, '#120918'], [0.5, '#29142e'], [0.75, '#4e2646'], [0.92, '#8c4460'], [1, '#d88078']], 14),
    rock: bands([[0, '#060309'], [0.25, '#150b1a'], [0.5, '#331c36'], [0.74, '#6e3a56'], [0.9, '#ba6872'], [1, '#ffc4ac']], 14),
    skin: bands([[0, '#08040b'], [0.18, '#1c0e22'], [0.4, '#41223e'], [0.62, '#7a4058'], [0.82, '#bc7478'], [1, '#ffd0b4']], 16),
    horn: bands([[0, '#0a060c'], [0.3, '#30222e'], [0.62, '#7c6064'], [0.86, '#c4a08e'], [1, '#fbe4c4']], 13),
    hair: bands([[0, '#050208'], [0.4, '#1a0c1e'], [0.75, '#43203a'], [1, '#96485a']], 11),
    lit: bands([[0, '#8c1430', 0], [0.12, '#9c1a34', 0.34], [0.4, '#dc3a3e', 0.55], [0.75, '#ff7a54', 0.72], [1, '#ffd0a0', 0.86]], 9),
  };
  const LIE_T = 1.9;      // ab dann liegt der Barbar

  /* ---- 0 Zweimal erschlagen ---- vor dem Stumpf des Throns liegen Baals Häupter: das ältere grau, das jüngere noch warm */
  const TWICE = { old: [788, 300], new: [812, 300] };      // beide im Bild des ungespiegelten Haupts; das alte wird gespiegelt gezeichnet
  const twiceLids = [-1, 1].map((s) => [0, 1, 2, 3, 4, 5].map((i) => { const x = 0.22 + i * 0.05; return fallenHead.pt(...TWICE.new, s * x, -0.03 + (x - 0.35) * 0.3, 0.92); }));
  const twiceAsh = perLine((x) => 398 + 10 * Math.exp(-(((x - MX) / 130) ** 2)) + (noise(x * 0.014, 101) - 0.5) * 18 + (noise(x * 0.09, 102) - 0.5) * 5);
  function twiceMid(c) {
    const S = L.bits.stump; c.drawImage(S.c, 0, -14, S.w, S.h);
    c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(48,18,48,0.5)'; c.fillRect(0, 0, LW, VIEW_H); c.restore();
    ashField(c, (x) => twiceAsh(x) - 14, DUSK.rock.slice(0, 12), MX, 61);
  }
  function twiceHeads(c) {
    const A = ASHEN, F = DUSK, old = layer((b) => { fallenHead.draw(b, ...TWICE.old, [A.head, A.horn, A.gold, A.floor, A.head, A.head, A.head, A.head], 0.9); });
    c.save(); c.translate(LW, 0); c.scale(-1, 1); c.drawImage(old.c, 0, 0, LW, VIEW_H); c.restore();
    fallenHead.draw(c, ...TWICE.new, [F.skin, F.horn, PITC.gold, F.hair, PITC.maw, PITC.maw, F.hair, F.skin], 1.1);
    fallenHead.light(c, ...TWICE.new, F.lit, 1);
  }
  let twiceWax = [];      // Kerzen: [x, y, Größe, Phase, erlischt bei]
  function twiceFront(c) {
    ashField(c, twiceAsh, DUSK.rock.slice(0, 12), MX, 67);
    const r = mulberry32(37);
    twiceWax = [];
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1, x = MX + s * (96 + r() * 250), y = twiceAsh(snap(x) + 1) + 3 + r() * 22, h = 4 + r() * 12;
      box(c, x - 2, y - h, 4, h, '#6a4450'); box(c, x - 2, y - h, 2, h, '#c8909a'); box(c, x - 4, y - 2, 8, 2, '#3a2030');
      twiceWax.push([x, y - h, 0.7 + r() * 0.6, r() * 9, 0.8 + Math.abs(x - MX) / 350 * -1.2 + 2.6 + r() * 0.5]);
    }
    for (const [x, w, a] of [[150, 16, 0.4], [930, 20, -0.3], [430, 8, 0.8]]) chunk(c, x, twiceAsh(snap(x) + 1) + 4, w, a, DUSK.rock);
  }

  /* ---- 1 Baal träumt ---- das schlafende Haupt liegt auf dem Rücken wie ein Gebirge: Krone links, Bart rechts, die Nase ragt auf */
  const RIDGE = { at: [548, 340], s: 150 };
  const ridge = sculpt({
    dist: baalForm({ body: false, droop: 1, wide: true }), axes: (() => { const a = -0.14, b = 0.12, R = [0, -Math.cos(b), -Math.sin(b)], u = [0, -Math.sin(b), Math.cos(b)], v = [-1, 0, 0]; return { R, U: u.map((q, i) => q * Math.cos(a) - v[i] * Math.sin(a)), V: v.map((q, i) => q * Math.cos(a) + u[i] * Math.sin(a)) }; })(),
    s: RIDGE.s, box: { x: -262, y: -210, w: 256, h: 128 }, key: [0.5, 0.8, 0.1], fill: [-0.7, 0.4, 0.5], fillK: 0.26, lamp: [-0.9, 0.2, 2, 0.9],
    tint(x, y, z, m, up) {
      const grain = 0.62 + 0.46 * noise(x * 7 + z * 5 + 40, y * 8 + 9) + 0.18 * noise(x * 19, y * 19 + z * 7), crack = Math.abs(noise(x * 2.2 + z + 52, y * 2.4 + 31) - 0.5) < 0.014 ? 0.3 : 1;
      return m === MAW ? 0.12 : grain * crack * (m === HAIR ? 0.24 + 1.1 * strand(x, y, z) : m === LID ? 1.3 : 1);
    },
  });
  // Lidspalten und Nase im Bild: nur die dem Betrachter zugewandte Seite (x < 0)
  const ridgeLid = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 0.18 + i * 0.05; return ridge.pt(...RIDGE.at, -x, -0.03 + (x - 0.35) * 0.3, 0.92); }), ridgeNose = ridge.pt(...RIDGE.at, -0.11, -0.36, 1.32);
  const RMOON = [770, 192];
  function ridgeSky(c) {
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {      // Traumwirbel um den Mond, der erst entsteht
      const u = x - RMOON[0], v = (y - RMOON[1]) * 1.3, d = Math.hypot(u, v), a = Math.atan2(v, u) - d * 0.008, n = lerp(0.5, noise(Math.cos(a) * 2.6 + 30, Math.sin(a) * 2.6 + d * 0.01), clamp(d / 90, 0, 1)) * 0.65 + noise(x * 0.02, y * 0.05 + 3) * 0.35;
      return clamp(0.2 + 0.3 * Math.exp(-d / 230) + (n - 0.5) * 0.9 + (y / 440) * 0.16, 0, 0.86);
    }, DUSK.sky);
    K.stars(c, LW, 150, 23, ['#5a3a6a', '#a878a8', '#ffe0e0'], 300);
  }
  const mist = (y0, seed, amp = 40) => perLine((x) => y0 + (noise(x * 0.01, seed) - 0.5) * amp + (noise(x * 0.04, seed + 1) - 0.5) * amp * 0.4);
  const cloudSea = (y0, seed, cols) => { const f = mist(y0, seed); return (c) => dither(c, 0, y0 - 40, LW, VIEW_H - y0 + 40, (x, y) => { const d = y - f(x); return d < 0 ? null : clamp(0.62 - d / 110 + (noise(x * 0.02, d * 0.06 + seed) - 0.5) * 0.7 + (d < 3 ? 0.2 : 0), 0, 1); }, cols); };
  function ridgeHead(c) {
    const F = DUSK;
    ridge.draw(c, ...RIDGE.at, [F.skin, F.horn, PITC.gold, F.hair, F.skin, F.hair, F.hair, F.skin], 1.15);
  }
  // Felsplatte vorn, auf der der Barbar schläft
  const slabTop = perLine((x) => 408 + Math.max(0, Math.abs(x - 262) - 120) * 0.5 + (noise(x * 0.06, 111) - 0.5) * 5);
  function ridgeSlab(c) {
    const G = K.crag(40, 380, 460, 160, 77, 1.2);
    dither(c, 40, 380, 460, 160, (x, y) => { const d = y - slabTop(x); return d < 0 ? null : clamp(G.face(x, y) * 1.3 + G.lit(x, y, 640, 150, 420) * 0.8 + (d < 3 ? 0.5 : 0), 0, 1); }, DUSK.rock);
  }

  /* ---- 2 Die Reiche treiben ---- dreizehn Inseln, jede mit dem Wahrzeichen ihres Reichs, in dessen Farbe. f(u, v, m) = Helligkeit an der
     Stelle u (zur Seite) und v (nach oben, Boden = 0), null = Luft; m(bw, bh) = Mauerwerk dort. lamps = Lichter [u, v, Breite, Höhe] */
  const tower = (u, v, x, hw, h, m, top = 6) => (Math.abs(u - x) > hw + (v > h - top ? 2 : 0) || v > h || (v > h - 4 && Math.floor((u + 99) / 4) % 2) ? null : m(8, 5) - (u - x) / hw * 0.08);
  const roof = (u, v, x, hw, y0, h) => (v < y0 || v > y0 + h || Math.abs(u - x) > hw * (1 - (v - y0) / h) ? null : 0.3 - (u - x) / hw * 0.1 + (Math.floor(v / 4) % 2 ? 0.06 : 0));
  const first = (...a) => { for (const k of a) if (k !== null) return k; return null; };
  const ISLES = {
    ruins: { w: 62, lamps: [[-2, 42, 6, 6], [-34, 50, 3, 8]], f(u, v, m) {
      const jag = (noise(u * 0.2 + 9, 3) - 0.5) * 22, d = Math.hypot(u, v - 44);
      if (d < 11) return d > 9 ? 0.6 : Math.abs(((Math.atan2(v - 44, u) / 0.785) % 1 + 1) % 1 - 0.5) > 0.4 ? 0.3 : null;
      if (K.ogive(u, -v, 7, -16, 0) > 0) return 0.02;
      return first(tower(u, v, -34, 12, 86, m), v < 60 + jag && Math.abs(u - 34) < 12 ? m(8, 5) : null, Math.abs(u) < 26 && v < 58 + (26 - Math.abs(u)) * 1.1 - (u > 4 ? 16 + jag : 0) ? m(9, 5) : null);
    } },
    forest: { w: 58, lamps: [], f: () => null, more(c, x, y) {
      const T = K.timber(0, 0, 220, 220), r = mulberry32(14);
      T.path([[x - 4, y + 6, 13], [x + 2, y - 26, 9], [x - 6, y - 56, 7], [x + 4, y - 86, 4]], { seed: 3, rough: 0.3 }); T.path([[x, y - 48, 6], [x + 28, y - 70, 4.4], [x + 60, y - 66, 2]], { seed: 5, rough: 0.2 });
      for (const [a, b, g, l, w] of [[-4, -60, -2.5, 34, 4], [4, -84, -1.2, 26, 3], [2, -80, -2, 28, 3], [40, -70, -0.9, 20, 2.4], [-2, -40, -2.8, 26, 3]]) T.twig(r, x + a, y + b, g, l, w, 2, a + 9);
      for (const s of [-1, 1]) T.path([[x + s * 6, y - 4, 6], [x + s * 24, y + 2, 4], [x + s * 36, y + 10, 1.6]], { seed: s + 4, rough: 0.2 });
      return T;
    }, hang: [[46, -66, 20], [58, -64, 13], [28, -70, 26]] },
    swamp: { w: 60, lamps: [[0, 16, 4, 6]], f(u, v0, m) {
      const v = v0 + u * 0.14 + 4;
      if (v < 6) return Math.abs(u) < 46 ? 0.5 - (v < 3 ? 0.2 : 0) : null;
      if (v < 42) { for (const x of [-34, -17, 0, 17, 34]) if (Math.abs(u - x) < 4.4 && !(x === 17 && v > 20 + noise(u, 2) * 8)) return 0.62 - (u - x) * 0.07 - (Math.floor(u + 90) % 3 ? 0 : 0.14); return v < 8 ? 0.3 : null; }
      if (u > 8 + (noise(v * 0.3, 4) - 0.5) * 10 && u < 28) return null;
      return v < 50 && Math.abs(u) < 42 ? m(10, 8) + 0.1 : v < 50 + (42 - Math.abs(u)) * 0.5 ? 0.42 + (Math.hypot(u, v - 58) < 6 ? -0.3 : 0) : null;
    }, drip: true },
    cave: { w: 56, lamps: [[0, 12, 12, 10]], f(u, v) {
      const top = 58 * Math.exp(-((u / 34) ** 2)) + (noise(u * 0.14 + 5, 8) - 0.5) * 18, g = K.ogive(u, -v, 15, -18, 0);
      if (v > top || Math.abs(u) > 50) return null;
      if (g > 0) return 0.04; if (g > -4) return 0.62;
      return 0.4 + (noise(u * 0.12, v * 0.12) - 0.5) * 0.7 - u * 0.004;
    }, gems: [[-30, 20, [[-0.5, 30, 5], [0.1, 40, 7], [0.6, 24, 4]]], [32, 14, [[-0.2, 34, 6], [0.5, 26, 5]]], [12, 46, [[0.2, 28, 5], [-0.4, 20, 4]]]] },
    graveyard: { w: 58, lamps: [[-1, 14, 3, 6]], f(u, v, m) {
      for (const [x, h] of [[-40, 18], [-28, 13], [30, 16], [43, 12]]) if ((Math.abs(u - x) < 2 && v < h) || (Math.abs(u - x) < 5 && Math.abs(v - h * 0.7) < 1.8)) return 0.6;
      if (v > 50 && v < 74 && K.ogive(u, -v, 8, -64, -50) > 0) return Math.abs(u) < 5 - Math.max(0, v - 60) * 0.5 && v > 54 && v < 70 ? 0.8 - Math.abs(u) * 0.1 : null;
      return first(tower(u, v, 0, 13, 78, m, 4), roof(u, v, 0, 15, 78, 34));
    } },
    blight: { w: 58, lamps: [[14, 18, 5, 8], [-22, 40, 4, 6]], f(u, v, m) {
      if (Math.abs(u - 14) < 9 && v < 26) { const p = Math.min(Math.abs((v - 13) - (u - 14) * 0.9), Math.abs((v - 13) + (u - 14) * 0.9)); return p < 2.4 ? 0.78 : 0.05; }
      return first(tower(u, v, -22, 9, 62, m, 3), roof(u, v, -22, 11, 62, 34), v < 34 && Math.abs(u - 12) < 26 ? m(9, 5) : null, v > 34 && noise(u * 0.2, v * 0.2) < 0.36 ? null : roof(u, v, 12, 30, 34, 26));
    } },
    shore: { w: 64, lamps: [[-30, 13, 4, 3], [-16, 13, 4, 3], [-2, 13, 4, 3]], f(u, v0) {
      const v = v0 - u * 0.12, top = 26 + (u / 40) ** 2 * 12 + (u < -38 ? 8 : 0), torn = 22 + (noise(v * 0.24, 7) - 0.5) * 26;
      if (Math.abs(u + 14) < 2.6 && v < 92 && v > 20) return 0.5;
      if (v > 46 && v < 84 && u > -12 && u < 22 + (noise(v * 0.2, 9) - 0.5) * 30 - Math.abs(v - 66) * 0.4) return noise(u * 0.16, v * 0.12 + 5) < 0.38 ? null : 0.66 - (u + 12) * 0.01;
      return v < 0 || u < -54 + (26 - v) * 0.5 || u > torn || v > top ? null : 0.4 + (Math.floor(v / 5) % 2 ? 0.08 : -0.06) + (v > top - 3 ? 0.22 : 0) + (noise(u * 0.06, v * 0.4) - 0.5) * 0.3;
    }, ribs: [30, 40, 50] },
    field: { w: 58, lamps: [[0, 58, 6, 5]], f(u, v) {
      for (const [x, h, k] of [[-44, 44, 0.12], [-34, 36, -0.1], [36, 48, 0.06], [46, 34, 0.2]]) if (v < h && Math.abs(u - x - v * k) < 1.5) return v > h - 7 ? 0.9 : 0.46;
      if (v > 84 && v < 112 && Math.abs(u) < 1.6) return 0.5;
      if (v > 94 && v < 110 && u > 0 && u < 26 + (noise(v * 0.4, 3) - 0.5) * 14) return 0.74 + Math.sin(u * 0.3) * 0.12;
      const hw = 22 - v * 0.1; if (v > 86 || Math.abs(u) > hw) return null;
      if (v < 12 && Math.hypot(Math.abs(u) - 13, v - 6) < 7) return Math.hypot(Math.abs(u) - 13, v - 6) < 2 ? 0.8 : 0.24;
      if (Math.abs(u) < 8 && (v % 28) > 14 && v < 80) return 0.05;
      return 0.4 + (Math.floor((u + 60) / 5) % 2 ? 0.08 : -0.04) + (v % 28 < 3 ? 0.24 : 0) + (noise(u * 0.2, v * 0.05) - 0.5) * 0.24;
    } },
    pass: { w: 66, lamps: [[-46, 56, 4, 8]], f(u, v, m) {
      const t = tower(u, v, -46, 11, 80, m); if (t !== null) return t;
      if (Math.abs(u - 46) < 8 && v < 34) return m(8, 5);
      if (u > 2 + (noise(v * 0.3, 2) - 0.5) * 8 && u < 22 + (noise(v * 0.3, 5) - 0.5) * 8) return null;
      if (u < -36 || u > 56) return null;
      if (v > 34 && v < 43) return 0.66 + (v > 40 ? 0.24 : 0); if (v >= 43 && v < 49 && Math.floor((u + 90) / 6) % 2) return 0.6;
      return v <= 34 && v > 34 - noise(u * 0.5 + 40, 6) ** 2 * 44 ? 0.85 : null;      // Eiszapfen
    } },
    desert: { w: 60, lamps: [[0, 78, 4, 4]], f(u, v) {
      const hw = 9 - v * 0.035;
      if (v < 86 && Math.abs(u) < hw) return 0.6 - u * 0.03 - (Math.floor(v / 7) % 2 && Math.abs(u) < hw - 3 ? 0.24 : 0);
      if (v >= 86 && v < 98 && Math.abs(u) < (98 - v) * 0.6) return 0.9;
      const p = 46 - Math.abs(u + 26) * 1.25; if (v < p) return u < -26 ? 0.3 + (Math.floor(v / 5) % 2 ? 0.06 : 0) : 0.52 + (Math.floor(v / 5) % 2 ? 0.08 : 0);
      return null;
    }, ribs: [22, 33, 44] },
    lair: { w: 58, lamps: [], f(u, v) {
      const top = 40 * Math.exp(-((u / 30) ** 2)) + (noise(u * 0.3 + 4, 6) - 0.5) * 6;
      for (const [x, h, k] of [[-22, 58, -0.2], [20, 54, 0.26]]) if (v < h && v > top - 4 && (Math.abs(u - x - (v - 20) * k) < 1.6 || (Math.abs(v - h + 10) < 1.6 && Math.abs(u - x - (v - 20) * k) < 7))) return 0.8;
      return v > top || Math.abs(u) > 52 ? null : hash(Math.floor(u / 3) + 60, Math.floor(v / 2)) * 0.6 + 0.3 - v * 0.002;
    }, crown: true },
    spire: { w: 54, lamps: [[-2, 97, 4, 8]], f(u, v, m) {
      const q = Math.hypot(u, v - 100), n = Math.floor(v / 26), off = [0, 3, -4, 5][n] || 0, hw = 14 - n * 2;
      if (q < 17) return q > 13.5 ? 0.86 : q < 9 ? 0.3 + q * 0.05 : null;
      return v > 80 || v % 26 > 20 + (noise(u * 0.3, n) - 0.5) * 6 || Math.abs(u - off) > hw ? null : m(7, 5) + 0.06;
    } },
    hell: { w: 62, lamps: [[-6, 6, 12, 16], [-30, 36, 3, 7], [28, 36, 3, 7], [-2, 50, 4, 8]], f(u, v, m) {
      for (const s of [-1, 1]) { const x = u * s - 14, y = v - 78; if (x > -4 && y > -4 && Math.abs(Math.hypot(x - 2, y - 18) - 17) < 4 - y * 0.07 && x > 0 && y < 30) return 0.7; }
      if (K.ogive(u, -v, 9, -14, 0) > 0) return 0.02;
      return first(tower(u, v, 0, 17, 76, m), tower(u, v, -30, 10, 56, m), tower(u, v, 30, 10, 50, m), roof(u, v, -30, 11, 56, 22), roof(u, v, 30, 11, 50, 22));
    }, drip: true },
  };
  const mixHex = (a, b, q) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), q)).toString(16).padStart(2, '0')).join('');
  // eine Insel als Bild (220 × 260, Boden der Mitte bei (110, 136)); dim = Dunst der Ferne 0…1
  const isle = (id, n, dim) => makeLayer(220, 260, (c) => {
    const I = ISLES[id], col = SOUL_COL[id], X = 110, Y = 136, cols = bands([[0, '#070309'], [0.28, mixHex(col, '#120716', 0.88)], [0.55, mixHex(col, '#241028', 0.66)], [0.78, mixHex(col, '#4a2440', 0.3)], [0.92, col], [1, mixHex(col, '#ffffff', 0.6)]], 14);
    const G = K.crag(0, 110, 220, 150, 200 + n * 7, 1.6), top = (x) => Y + (noise(x * 0.09, n) - 0.5) * 7, seed = n * 13;
    // Fels: oben flach, nach unten in Zapfen auslaufend
    dither(c, 0, 110, 220, 150, (x, y) => {
      const u = (x - X) / (I.w + 14), d = y - top(x), deep = (1 - Math.abs(u) ** 1.7) * (52 + 60 * noise(x * 0.06, seed) + 26 * noise(x * 0.2, seed + 1));
      if (Math.abs(u) >= 1 || d < 0 || d > deep) return null;
      return clamp(G.face(x, y) * 1.3 + G.lit(x, y, X - 60, 60, 120) * 0.7 + (d < 3 ? 0.62 : d < 6 ? 0.3 : 0) - d / 300, 0, 1);
    }, cols);
    const at = (u) => top(snap(X + u) + 1);
    if (I.more) { const T = I.more(c, X, Y); T.paint(c, cols, { moon: [40, 20], reach: 300, fill: 0.5 }); }
    if (I.ribs) { const T = K.timber(0, 0, 220, 200); I.ribs.forEach((u, i) => T.path([[X + u, Y + 6, 3.6], [X + u + 7, Y - 18, 3.2], [X + u + 2, Y - 40 + i * 6, 1.4]], { seed: i, rough: 0.1 })); T.paint(c, cols, { moon: [40, 20], reach: 300, fill: 0.7, bark: 0 }); }
    litStone(c, 0, 0, 220, 142, (x, y) => { const u = x - X, v = Y + 2 - y; return v < 0 ? null : I.f(u, v, (bw, bh) => masonry(x, y, bw, bh, n, 0.42)); }, cols, 40, 0.42);
    if (I.gems) for (const [u, v, l] of I.gems) K.gems(c, X + u, Y - v + 6, l);
    if (I.hang) for (const [u, v, l] of I.hang) { box(c, X + u, Y + v - 4, 2, l + 4, mixHex(col, '#1a0a20', 0.35)); box(c, X + u - 2, Y + v + l, 6, 6, col); box(c, X + u - 3, Y + v + l + 6, 8, 14, mixHex(col, '#120716', 0.5)); }
    if (I.crown) K.poly(c, X, Y - 38, 0.1, [[-13, 0], [-15, -12], [-7, -6], [0, -17], [7, -6], [15, -12], [13, 0]], ['#241004', '#c8861e', '#fff0a0'], 2);
    for (const [u, v, w, h] of I.lamps) { box(c, X + u, at(u) - v - h, w, h, mixHex(col, '#ffffff', w > 8 ? 0.1 : 0.45)); box(c, X + u + 2, at(u) - v - (w > 8 ? h * 0.6 : 2), Math.max(2, w - 4), w > 8 ? h * 0.6 : 2, mixHex(col, '#ffffff', 0.7)); }
    if (dim > 0) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = dim; c.fillStyle = '#2c1034'; c.fillRect(0, 0, 220, 260); c.restore(); }
  });
  // Bahn: [Reich, x, y, Tiefe 0…2]; aus der Mitte treiben sie an ihren Platz
  const DRIFT = [['shore', 140, 196, 0], ['desert', 292, 160, 0], ['pass', 448, 144, 0], ['spire', 604, 180, 0], ['lair', 866, 146, 0], ['graveyard', 748, 222, 1], ['forest', 200, 284, 1], ['cave', 386, 256, 1], ['swamp', 908, 280, 1], ['blight', 610, 292, 1], ['ruins', 282, 380, 2], ['hell', 470, 394, 2], ['field', 766, 384, 2]];
  function voidSky(c) {
    dither(c, 0, 0, LW, VIEW_H, (x, y) => {
      const u = x - MX, v = (y - 250) * 1.7, d = Math.hypot(u, v), a = Math.atan2(v, u) + d * 0.007, n = lerp(0.5, noise(Math.cos(a) * 3 + 50, Math.sin(a) * 3 + d * 0.01), clamp(d / 100, 0, 1)) * 0.7 + noise(x * 0.02 + 9, y * 0.05) * 0.3;
      return clamp(0.1 + 0.4 * Math.exp(-d / 180) + (n - 0.5) * 0.95, 0, 0.9);
    }, DUSK.sky);
    K.stars(c, LW, 170, 71, ['#5a3a6a', '#b088b0', '#ffe8e8'], 440);
  }
  // gekippt zeichnen, ohne zu drehen: Streifen von 4 Weltpixeln, jeder um ganze Pixel versetzt
  function tilted(c, im, x, y, slope, fold = 1) {
    const w = im.c.width, X = snap(x - im.w / 2), Y = snap(y);
    for (let i = 0; i < w; i += 4) { const o = Math.round((i - w / 2) * slope) * 2; if (fold > 0) c.drawImage(im.c, i, 0, 4, im.c.height, X + i * 2, Y + o, 8, im.h); else { c.save(); c.translate(0, Y + im.h + o); c.scale(1, -1); c.drawImage(im.c, i, 0, 4, im.c.height, X + i * 2, 0, 8, im.h); c.restore(); } }
  }

  /* ---- 3 Der Schatten ---- ein Schacht in der Tiefe, unten stilles Wasser. WL = Wasserlinie */
  const WL = 306;
  function wellBack(c) {
    dither(c, 0, 0, LW, WL, (x, y) => {      // runde Schachtwand: Steine, die zu den Seiten schmaler werden
      const u = clamp((x - MX) / 500, -1, 1), a = Math.asin(u), row = Math.floor(y / 22), bay = ((a / 0.36 + 9.5) % 1) - 0.5, n = K.ogive(bay * 100, y, 27, 176, WL - 8);
      const far = 0.62 - Math.abs(u) * 0.46, st = masonry(a * 330 + row * 9, y, 34, 22, 6, 0.3);
      if (n > 0) return clamp(0.05 + 0.12 * (y / WL), 0, 1);
      if (n > -7) return clamp(0.5 * far + 0.1, 0, 1);
      return clamp(st * far * 2.3 + 0.12 * Math.exp(-(((x - MX) / 130) ** 2)) - (y < 120 ? (120 - y) / 500 : 0) + (y > WL - 10 ? 0.16 : 0), 0, 1);
    }, DUSK.wall);
    // Licht fällt von oben in den Schacht
    dither(c, 300, 0, 440, WL, (x, y) => { const w = 60 + y * 0.32, q = (x - MX) / w; return Math.abs(q) > 1 ? null : clamp((1 - Math.abs(q)) * (1 - y / 460) + (noise(q * 4 + 9, 3) - 0.5) * 0.5, 0, 1); }, bands([[0, '#c86a8a', 0], [0.4, '#c86a8a', 0.16], [1, '#ffc8c0', 0.46]], 6), true);
    for (const [x, len, s] of [[262, 214, 11], [742, 250, 11], [356, 120, 8], [672, 96, 8], [120, 180, 12], [930, 150, 12]]) K.chain(c, K.sag(x, 0, x + 8, len, 4), s, K.HELL.iron.map(([a, b, d, e]) => [(a + b + d) / 3 * 0.95, (a + b + d) / 3 * 0.7, (a + b + d) / 3 * 0.95, e]), MX, 40, 0.8);
  }
  // Trittstein, auf dem der Barbar steht
  function wellStone(c) {
    const T = perLine((x) => WL - 7 + Math.max(0, Math.abs(x - 440) - 62) * 0.6 + (noise(x * 0.09, 121) - 0.5) * 4), G = K.crag(340, 280, 200, 60, 87, 1.6);
    dither(c, 340, 280, 200, 60, (x, y) => { const d = y - T(x); return d < 0 || y > WL + 5 ? null : clamp(G.face(x, y) * 1.5 + (d < 3 ? 0.66 : 0.1) - Math.abs(x - 440) / 500, 0, 1); }, DUSK.rock);
  }

  /* ---- 4 Erwache ---- der Mond ist ein Lid: step 0 (zu) … EYES (offen); dahinter Baals Auge */
  const EYES = 9;
  const dreamEye = (step) => makeLayer(LONE.moon[2] * 2 + 8, LONE.moon[2] * 2 + 8, (c, w) => {
    const R = LONE.moon[2], m = w / 2, o = step / EYES;
    const gap = (u) => (1 - Math.abs(u / R) ** 2.2) * R * 0.62 * o;
    dither(c, 0, 0, w, w, (x, y) => {
      const u = x - m, v = y - m, d = Math.hypot(u, v) / R;
      if (d > 1) return null;
      const e = Math.abs(v - 6) - gap(u);
      if (e < 0 && o > 0) return null;
      const sea = noise(x * 0.016 + 4, y * 0.02 + 8) * 0.6 + noise(x * 0.045, y * 0.05 + 20) * 0.4, fold = o > 0 && e < 34 ? (e < 5 ? 0.3 : Math.sin(e * 0.36 + noise(x * 0.03, 3) * 3) * 0.1 * (1 - e / 34)) : 0;
      return clamp(0.86 - d * d * 0.5 - (sea > 0.5 ? (sea - 0.48) * 1.7 : 0) + fold + (step ? 0 : Math.abs(v - 6 - Math.cos(u / R * 1.5) * 10) < 2.4 ? -0.5 : 0) + (noise(x * 0.16, y * 0.16) - 0.5) * 0.1, 0, 1);
    }, DREAM_MOON);
    if (o > 0) dither(c, 0, 0, w, w, (x, y) => {
      const u = x - m, v = y - m - 6, d = Math.hypot(u, v), e = gap(u) - Math.abs(v);
      if (Math.hypot(u, v + 6) > R || e <= 0) return null;
      const a = Math.atan2(v, u), slit = Math.abs(u) - 12 * Math.sqrt(Math.max(0, 1 - (v / 92) ** 2));
      if (d < 98) return slit < 0 ? 0 : clamp(1.02 - d / 130 + (noise(a * 9 + 30, d * 0.03) - 0.5) * 0.7 - (d > 90 ? 0.5 : 0) - (slit < 5 ? 0.3 : 0), 0.16, 1) * (e < 12 ? 0.55 : 1);
      return clamp(0.3 + (Math.abs(noise(a * 6 + 9, d * 0.02) - 0.5) < 0.05 ? 0.2 : 0) - (d - 98) / 420 - (e < 14 ? 0.12 : 0), 0.08, 1);
    }, PITC.skin.slice(0, 3).concat(bands([[0, '#5a0a12'], [0.3, '#b01c14'], [0.55, '#ff5a1c'], [0.8, '#ffb43a'], [1, '#fff4b0']], 11)));
  });
  const DREAM_MOON = bands([[0, '#3c0c24'], [0.3, '#741a34'], [0.6, '#b43a48'], [0.85, '#e4785e'], [1, '#ffc49a']], 13);
  const WOKE = { sky: DUSK.sky, moon: DREAM_MOON, rock: DUSK.rock };
  // die Decke: eine zweite Welt kopfüber. Gemalt mit dem Boden unten, beim Zeichnen gespiegelt
  const capTop = perLine((x) => 412 + (noise(x * 0.012, 131) - 0.5) * 34 + (noise(x * 0.08, 132) - 0.5) * 6 - 20 * Math.abs(x - MX) / 520);
  function capPic(c) {
    const G = K.crag(0, 360, LW, 180, 141, 1);
    litStone(c, 0, 200, LW, 260, (x, y) => {      // Türme und Dächer der Stadt
      const i = Math.floor(x / 46), h = hash(i, 143), u = x - (i + 0.5) * 46, hw = 9 + h * 11, top = capTop(x) - 26 - h * 74;
      if (y > capTop(x) + 6 || h < 0.22 || Math.abs(u) > hw || Math.abs(x - LONE.x) < 74) return null;
      if (y < top) return h > 0.5 && y > top - hw * 2.4 && Math.abs(u) < (y - top + hw * 2.4) / 2.4 ? 0.24 : null;
      return hash(Math.floor(u / 6) + i * 9, Math.floor(y / 12)) > 0.86 && y % 12 < 7 ? 1 : masonry(x, y, 11, 7, i, 0.26);
    }, DUSK.rock, LONE.moon[0], 0.5);
    dither(c, 0, 360, LW, 180, (x, y) => { const d = y - capTop(x); return d < 0 ? null : clamp(G.face(x, y) * 1.3 + G.lit(x, y, LONE.x, 200, 300) * 0.8 + (d < 3 ? 0.45 : 0), 0, 1); }, DUSK.rock);
  }
  // schwebende Scholle des Barbaren
  function raftPic(c) {
    const G = K.crag(330, 320, 360, 200, 83, 1.2), T = perLine((x) => LONE.y + 14 + (noise(x * 0.07, 4) - 0.5) * 6 + Math.max(0, Math.abs(x - LONE.x) - 96) * 0.4);
    dither(c, 330, 320, 360, 200, (x, y) => { const u = (x - LONE.x) / 142, d = y - T(x), deep = (1 - Math.abs(u) ** 1.8) * (54 + 50 * noise(x * 0.05, 151) + 22 * noise(x * 0.18, 152)); return Math.abs(u) >= 1 || d < 0 || d > deep ? null : clamp(G.face(x, y) * 1.4 + G.lit(x, y, LONE.x, 200, 260) * 0.9 + (d < 3 ? 0.6 : d < 6 ? 0.24 : 0), 0, 1); }, DUSK.rock);
    for (const [x, d] of [[430, 2], [592, 3], [404, 6]]) K.skull(c, x, T(snap(x) + 1) - 2 + d, '#5a3448', '#d88a88');
    for (const [x, h, a] of [[420, 54, -0.2], [600, 46, 0.24]]) { const y = T(snap(x) + 1) + 4, q = (u, v) => [x + a * v + u, y - v], S = ['#060309', '#46263c', '#e88a7a']; K.litLine(c, [q(0, 0), q(0, h * 0.66)], 4, S); K.litLine(c, [q(-8, h * 0.66), q(8, h * 0.66)], 4, S); K.litLine(c, [q(0, h * 0.66), q(0, h * 0.95)], 3, S); }
  }

  /* =========================================================
     Ablauf: Ebenen je Bild erst beim Bedarf (bzw. beim Laden, warm) gebacken
     ========================================================= */
  const L = {};
  const need = (id, fn) => L[id] || (L[id] = fn());
  const SCENES = {};
  SCENES.intro = [
    {      // 0 Der Schläfer
      steps: [() => sleeper.warm(), () => { need('hall0', () => layer((c) => hallBack(c))); }, () => { need('hall1', () => layer(hallMid)); }, () => { need('hall2', () => layer(hallFront)); }],
      draw(c, t, pt, o) {
        const pan = lerp(-32, 28, o.cam), dy = lerp(-8, 0, o.cam);
        put(c, L.hall0, pan, 0.35, dy * 0.4);
        const q = 0.5 + 0.5 * Math.sin(t * 0.9);      // er atmet: ganz langsam hebt sich der Leib
        put(c, L.hall1, pan, 0.65, dy * 0.7);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(Math.min(1, q * 0.8 + o.late), 6);
        for (const E of lidGlow) for (const [i, [x, y]] of E.entries()) box(c, x - PAD - snap(pan * 0.65), y + snap(dy * 0.7), 4, 2, i % 6 ? '#ff6a24' : '#a02c10');
        c.restore();
        if (o.late > 0) for (const E of lidGlow) glow(c, emberGlow(), E[E.length >> 1][0] - PAD - snap(pan * 0.65), E[E.length >> 1][1] + dy * 0.7, 120, 70, o.late * 0.8);      // im Schlaf zuckt das Lid, die Kerzen ducken sich
        candleGlow(c, MX - PAD - pan, 400, t);
        put(c, L.hall2, pan, 1, dy);
        for (const [x, y, s, p] of flames0) K.pixFlame(c, x - PAD - pan, y + dy + 1, 7 * s, 13 * s * (1 - 0.5 * o.late), t, p);
      },
    },
    {      // 1 Der rote Mond
      steps: [0, 1].flatMap((i) => [() => { need('night' + i, () => layer((c) => moonSky(c, i))); }, () => { need('land' + i, () => layer((c) => moonLand(c, i))); }]).concat(
        [() => { need('brink', () => layer(moonBrink)); }], Array.from({ length: MOON.n + 1 }, (_, i) => () => { need('moon' + i, () => moonPic(i)); })),
      draw(c, t, pt, o) {
        const wake = ease((pt - 0.5) / 2.6), pan = lerp(34, -28, o.cam), dy = lerp(10, 0, o.cam), red = (id, par, y) => { put(c, L[id + 0], pan, par, y); if (wake > 0) { c.save(); c.globalAlpha = stepA(wake, 10); put(c, L[id + 1], pan, par, y); c.restore(); } };
        red('night', 0.1, 0);
        const mx = snap(MOON.x - PAD - pan * 0.14), my = snap(MOON.y + dy * 0.2), M = L['moon' + Math.round(wake * MOON.n)];
        if (wake > 0) glow(c, moonGlow(), mx, my, 640, 640, wake * (0.8 + 0.2 * Math.sin(t * 1.8)));
        c.drawImage(M.c, snap(mx - M.w / 2), snap(my - M.h / 2), M.w, M.h);
        K.flyers(c, t, 0, 0, { n: 9, sp: 26, size: 2, col: '#0a0508', seed: 4, circle: [mx - 40, my - 30] });
        const lx = -PAD - snap(pan * 0.4), ly = snap(dy * 0.5);
        red('land', 0.4, dy * 0.5);
        // im Gemäuer gehen die Lichter an, dann quellen die Fackeln aus dem Tor
        for (const [x, y, p] of keepWins) if (wake > 0.25 + (p % 1) * 0.6) box(c, x + lx, y + ly, 2, 6, Math.sin(t * 5 + p) > -0.7 ? '#ffb04a' : '#c84a1a');
        if (wake > 0.5) { glow(c, emberGlow(), GATE[0] + lx, GATE[1] + ly - 12, 110, 80, 0.9); box(c, GATE[0] + lx - 8, GATE[1] + ly - 18, 16, 18, '#ffb04a'); box(c, GATE[0] + lx - 4, GATE[1] + ly - 24, 8, 24, '#ffd890'); }
        const len = clamp((pt - 2) / 10, 0, 1);
        for (let i = 0; i < 120; i++) {
          const q = (i / 120 + t * 0.012) % 1;
          if (q > len) continue;
          const [x, y] = roadAt(q), w = q * 12, X = x + lx + (hash(i, 3) - 0.5) * w * 2, Y = y + ly + (hash(i, 5) - 0.5) * q * 7, h = 3 + q * 13;
          box(c, X - 1 - q, Y - h, 2 + q * 5, h, '#0a0306');
          if (i % 2) { const f = Math.floor(t * 9 + i) % 3; box(c, X + 1 + q * 3, Y - h - 4 - q * 3, 2 + q * 2, 3 + q * 4, f ? '#ff9a3a' : '#ffe090'); if (q > 0.4 && i % 4 === 1) glow(c, emberGlow(), X, Y - h, 40, 30, 0.5); }
        }
        put(c, L.brink, pan, 1, dy);
        march(c, Math.max(0, pt - 1.5), -PAD - pan, dy, wake);
      },
    },
    {      // 2 Die Horden
      steps: [() => { need('siege0', () => layer(siegeSky)); }, () => { need('siege1', () => layer(siegeTown)); }, () => { need('siege2', () => layer(siegeLand)); }, () => { need('siege3', () => layer(siegeWood)); }, () => { need('siege4', () => layer(siegeMine)); }],
      draw(c, t, pt, o) {
        const pan = lerp(-36, 36, o.cam), dy = 0, X1 = -PAD - snap(pan * 0.3), X2 = -PAD - snap(pan * 0.7), X3 = -PAD - pan;
        put(c, L.siege0, pan, 0.1);
        glow(c, moonGlow(), TOWNX + X1, 262, 620, 300, 0.75 + 0.2 * Math.sin(t * 5) * Math.sin(t * 3.1));
        put(c, L.siege1, pan, 0.3);
        for (const [x, y, s, p] of townFires) K.pixFlame(c, x + X1, y + 8, 13 * s, 34 * s, t, p);
        for (let i = 0; i < 26; i++) {      // Rauch und Funken über der Stadt
          const q = (t * (0.1 + (i % 5) * 0.02) + i * 0.137) % 1, x = TOWNX + X1 + (hash(i, 2) - 0.5) * 380 + Math.sin(t + i) * 12 + q * 40;
          c.globalAlpha = stepA(1 - q); box(c, x, 262 - q * 200, i % 4 ? 2 : 4, i % 4 ? 2 : 4, i % 3 ? '#ff8a3a' : '#ffe090'); c.globalAlpha = 1;
        }
        // winzig: die ersten sind schon am Hang
        for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, q = (hash(i, 4) + t * 0.03) % 1, x = TOWNX + s * (310 - q * 200) + X1, y = townHill(snap(x - X1) + 1) + 3 + (1 - q) * (8 + (i % 5) * 5); box(c, x, y - 8, 4, 8, '#0a0408'); box(c, x + (Math.floor(t * 5 + i) % 2) * 2, y, 2, 2, '#0a0408'); if (i % 3 === 0) box(c, x + s * -4, y - 13, 2, 4, Math.floor(t * 8 + i) % 2 ? '#ffb04a' : '#ffe8a0'); }
        put(c, L.siege2, pan, 0.7);
        for (let i = 0; i < 24; i++) { const y = 352 + (i * 37) % 74, w = 8 + (i % 4) * 7, on = Math.sin(t * 2.2 + i * 1.9); if (on > 0) box(c, TOWNX + X2 + (hash(i, 6) - 0.5) * (90 + (y - 350) * 2.4) - w / 2, y, w * on, 2, i % 3 ? '#e8802e' : '#ffd080'); }
        const come = (d) => ease((pt - d) / 1.1);
        // Moor: Ertrunkene steigen aus dem Wasser
        c.save(); c.beginPath(); c.rect(0, 0, VIEW_W, 424); c.clip();
        for (const [x, y, d, flip, sp] of [[470, 404, 1.0, 0, 0.7], [560, 396, 1.5, 1, 0.9], [634, 414, 1.25, 1, 0.8]]) {
          const k = come(d), f = fig('drowned', 'walk' + (Math.floor(t * 2 * sp + x) % 4), !!flip, 'rgba(4,14,14,0.42)', '#ff9a4a', flip ? -1 : 1);
          if (k <= 0) continue;
          c.save(); c.beginPath(); c.rect(0, 0, VIEW_W, y); c.clip(); putFig(c, f, x + X2, y + 14 + (1 - k) * 66); c.restore();
          for (let i = 0; i < 2; i++) box(c, x + X2 - 22 - i * 8 - Math.sin(t * 2 + i) * 4, y - 2 + i * 4, 44 + i * 16, 2, i ? '#3a5a4a' : '#e8904a');
        }
        c.restore();
        put(c, L.siege4, pan, 0.8);
        const X4 = -PAD - snap(pan * 0.8), mk = come(1.7);
        if (mk > 0) for (const [type, x, y, sp] of [['troll', 930, 420, 1.4], ['goblin', 838, 424, 2.4], ['orcguard', 880, 432, 1.8], ['goblin', 780, 434, 2.4]]) putFig(c, fig(type, 'walk' + (Math.floor(t * 3 * sp / 2 + x) % 4), true, 'rgba(8,6,24,0.5)', type === 'troll' ? '#8c9cff' : '#ff9a5a', -1), x + X4 + (1 - mk) * 130 - (pt - 2) * 4, y);
        gemSpots.forEach(([x, y, p]) => glow(c, coldGlow(), x + X4, y, 110, 110, 0.5 + 0.4 * Math.sin(t * 1.6 + p * 2)));
        put(c, L.siege3, pan, 1);
        woodEyes.forEach(([x, y, p], i) => { if (pt < 0.2 + i * 0.12 || Math.sin(t * 0.9 + p * 4) < -0.86) return; const col = i < 2 ? '#e8ff8a' : i % 2 ? '#ff5a3a' : '#c8f070'; if (i < 2) box(c, x + X3 - 3, y - 1, 6, 4, col); else { box(c, x + X3, y, 4, 2, col); box(c, x + X3 + 9, y, 4, 2, col); } });
        const wk = come(0.3);
        if (wk > 0) for (const [type, x, y, sp] of [['werewolf', 262, 420, 2.4], ['spider', 330, 428, 3], ['ghoul', 200, 430, 2], ['treant', 128, 430, 1.2]]) putFig(c, fig(type, 'walk' + (Math.floor(t * 1.6 * sp + x) % 4), false, 'rgba(4,14,8,0.5)', type === 'treant' ? '#a8d080' : '#ff9a5a', 1), x + X3 - (1 - wk) * 130 + (pt - 1) * 4, y);
        const spd = 172 + Math.sin(t * 0.8) * 14;      // eine Spinne seilt sich ab
        box(c, 350 + X3, 60, 2, spd - 70, '#8aa08a'); putFig(c, fig('spider', 'draw0', false, 'rgba(4,14,8,0.6)', '#ff9a5a', 1), 352 + X3, spd + 24);
      },
    },
    {      // 3 Der eine
      steps: [() => { need('lone0', () => layer((c) => loneSky(c))); }, () => { need('lone1', () => layer((c) => loneFar(c))); }, () => { need('lone2', () => layer((c) => loneSpur(c))); }],
      draw(c, t, pt, o) {
        const pan = lerp(32, -30, o.cam), dy = lerp(14, 0, o.cam), [mx, my] = LONE.moon;
        put(c, L.lone0, pan, 0.1, dy * 0.2);
        glow(c, moonGlow(), mx - PAD, my, 800, 700, 0.4 + 0.16 * Math.sin(t * 1.4));
        K.flyers(c, t, 0, 0, { n: 8, sp: 30, size: 2, col: '#1a060a', seed: 7, circle: [mx - PAD + 70, my - 96] });
        put(c, L.lone1, pan, 0.4, dy * 0.5);
        const X = -PAD - pan;
        // hintere Reihe der Horde: ein Wall aus Leibern, Klingen und Fackeln
        const wall = (...a) => hordeWall(c, X, dy, t, ...a);
        wall(20, 398, 3, 'rgba(34,7,13,0.88)', '#8a2a1a', 1.6, 124);
        for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = LONE.x + s * (170 + (i >> 1) * 56) + X + Math.sin(t + i) * 4, y = 318 + (hash(i, 8) * 26) + dy; box(c, x, y, 2, 60, '#0c0408'); K.pixFlame(c, x + 1, y + 2, 9, 19, t, i * 2); glow(c, emberGlow(), x, y - 6, 64, 54, 0.6); }
        put(c, L.lone2, pan, 1, dy);
        banner(c, 452 + X, spur(453) + dy + 4, t);
        // der Barbar: Mondlicht im Rücken
        const hx = LONE.x + X, hy = LONE.y + dy + 2, frame = Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0', S = o.hero(frame, { pal: 'glow' });
        for (const [a, b] of [[-2, 0], [2, 0], [0, -2]]) spriteAt(c, o.sil(o.type, frame, false, '#ffd08a'), hx + a, hy + b);
        spriteAt(c, S, hx, hy);
        c.save(); c.globalAlpha = 0.18; spriteAt(c, o.sil(o.type, frame, false, '#14040a'), hx, hy); c.restore();
        wall(22, 446, 11, 'rgba(9,2,6,0.95)', '#c84a28', 2, 116, pt > STORY_LATE ? raised : null);
        for (let i = 0; i < 40; i++) { const q = (t * (0.07 + (i % 5) * 0.02) + i * 0.171) % 1; c.globalAlpha = stepA(1 - q); box(c, ((i * 151.3 + t * 26) % 1000) - 20 + Math.sin(t + i) * 10, 440 - q * 390, i % 5 ? 2 : 4, i % 5 ? 2 : 4, i % 3 ? '#ff8a3a' : '#ffe090'); } c.globalAlpha = 1;
      },
    },
    {      // 4 Der Abstieg
      steps: [() => waker.warm(), () => { need('pit0', () => layer(pitBack)); }, () => { need('pit1', () => layer(pitWaker(false))); }, () => { need('pit2', () => layer(pitWaker(true))); }, () => { need('pit3', () => layer(pitStair)); }],
      draw(c, t, pt, o) {
        const pan = lerp(-33, 30, o.cam), dy = lerp(-16, 0, o.cam), eyes = ease((pt - 0.5) / 0.35), lit = ease((pt - 1.1) / 1.3), X = -PAD - pan, quake = pt > 1 && pt < 2.2 ? Math.round(Math.sin(t * 71) * 2 * (2.2 - pt)) * 2 : Math.round(Math.sin(t * 71) * o.late) * 2;
        put(c, L.pit0, pan, 0.2, dy * 0.3);
        glow(c, pitGlow(), 620 + X, 470, 900, 520, 0.35 + 0.55 * lit + 0.08 * Math.sin(t * 6) + 0.3 * o.late);
        const hx = pan * 0.5 + quake, hy = dy * 0.6 + lerp(26, 0, lit) + Math.sin(t * 1.1) * 2;
        put(c, L.pit1, hx, 1, hy);
        if (lit > 0) { c.save(); c.globalAlpha = stepA(lit, 12); put(c, L.pit2, hx, 1, hy); c.restore(); }
        // die Augen schlagen auf
        if (eyes > 0) for (const [x, y] of wakeEyes) {
          const ex = x - PAD - snap(hx), ey = y + snap(hy);
          if (lit < 1) { const h = Math.max(2, snap(12 * eyes)); box(c, ex - 14, ey - h / 2, 28, h, '#ff9a2a'); box(c, ex - 8, ey - h / 2, 16, h, '#fff0a0'); }
          glow(c, emberGlow(), ex, ey, 150 + 90 * o.late, 90 + 50 * o.late, eyes * (0.75 + 0.2 * Math.sin(t * 9)));
        }
        put(c, L.pit3, pan, 1.15, dy);
        const X3 = -PAD - pan * 1.15, sx = 196 + X3, sy = STEP_Y + dy + 2, frame = Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0';
        for (const [a, b] of [[2, 0], [0, -2]]) spriteAt(c, o.sil(o.type, frame, false, lit > 0.5 ? '#ffa050' : '#7a2414'), sx + a, sy + b);
        spriteAt(c, o.hero(frame, {}), sx, sy);
        for (let i = 0; i < 54; i++) { const q = (t * (0.09 + (i % 6) * 0.025) + i * 0.171) % 1; c.globalAlpha = stepA((1 - q) * (0.3 + 0.7 * lit)); box(c, 200 + (i * 151.3) % 760 + Math.sin(t * 0.9 + i) * 18, 450 - q * 400, i % 4 ? 2 : 4, i % 4 ? 2 : 4, i % 3 ? '#ff7a2a' : '#ffe090'); } c.globalAlpha = 1;
      },
    },
  ];
  // Asche rieselt: n Flocken, a = Deckkraft
  function ashFall(c, t, n, a = 1, cols = ['#6a6870', '#a09ca0']) {
    for (let i = 0; i < n; i++) { const q = (t * (0.03 + (i % 5) * 0.009) + i * 0.211) % 1; c.globalAlpha = stepA(a * (0.9 - q * 0.4)); box(c, ((i * 151.3 + Math.sin(t * 0.5 + i) * 30 + q * 60) % 980) - 10, -10 + q * 460, i % 4 ? 2 : 4, 2, cols[i % cols.length]); }
    c.globalAlpha = 1;
  }
  function embers(c, t, n, a = 1, cols = ['#ff7a2a', '#ffe090']) {
    for (let i = 0; i < n; i++) { const q = (t * (0.08 + (i % 6) * 0.022) + i * 0.171) % 1; c.globalAlpha = stepA((1 - q) * a); box(c, (i * 151.3) % 960 + Math.sin(t * 0.9 + i) * 16, 450 - q * 420, i % 4 ? 2 : 4, i % 4 ? 2 : 4, cols[i % 3 ? 0 : 1]); }
    c.globalAlpha = 1;
  }
  const veil = (c, col, a, mode = 'multiply') => { if (a <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = mode; c.globalAlpha = stepA(a, 12); c.fillStyle = col; c.fillRect(0, 0, VIEW_W, VIEW_H); c.restore(); };

  const THRONE_STEPS = [() => throneForm.warm(), () => fallenHead.warm(), () => { need('hallw', () => layer(throneHall)); }, () => { need('throne', () => layer(thronePaint)); }, () => { need('thnear', () => layer(throneNear)); }];
  // der leere Thron: Halle, Thron, Glutschein; pan/dy = Kamera
  function throneRoom(c, t, pan, dy, heat = 1, late = 0) {      // late: das Siegel flammt auf
    put(c, L.hallw, pan, 0.4, dy * 0.4);
    glow(c, pitGlow(), MX - PAD - pan * 0.7, 250 + dy, 760, 560, heat * (0.42 + 0.1 * Math.sin(t * 1.6)));
    put(c, L.throne, pan, 0.8, dy);
    glow(c, emberGlow(), throneSeal[0] - PAD - snap(pan * 0.8), throneSeal[1] + dy, 190 + 190 * late, 160 + 160 * late, heat * (0.6 + 0.3 * Math.sin(t * 1.6) + 0.4 * late));
  }
  const EMPTY = {      // Der leere Thron
    steps: THRONE_STEPS,
    draw(c, t, pt, o) {
      const pan = lerp(-30, 28, o.cam), dy = o.kind === 'choice' ? 0 : lerp(-10, 0, o.cam);
      throneRoom(c, t, pan, dy, 1, o.late);
      heroAt(c, o, breathe(t), 296 - pan, 400 + dy, '#ff8a3a');
      put(c, L.thnear, pan, 1.3, dy);
      embers(c, t, 46);
    },
  };

  SCENES.normal = [
    {      // Der Blutgott liegt in Asche
      steps: [() => fallenHead.warm(), () => { need('fall0', () => layer(fallBack)); }, () => { need('fall1', () => layer(fallMid)); }, () => { need('fall2', () => layer(fallFront)); }],
      draw(c, t, pt, o) {
        const pan = lerp(34, -30, o.cam), dy = lerp(-10, 0, o.cam);
        put(c, L.fall0, pan, 0.35, dy * 0.4);
        ashFall(c, t, 40, 0.6);
        put(c, L.fall1, pan, 0.75, dy * 0.8);
        glow(c, emberGlow(), 640 - PAD - pan * 0.75, 366, 420 + 160 * o.late, 90 + 70 * o.late, 0.3 + 0.14 * Math.sin(t * 1.3) + 0.5 * o.late);      // ganz unten glimmt noch etwas
        put(c, L.fall2, pan, 1, dy);
        heroAt(c, o, breathe(t), 262 - PAD - pan, ashTop(263) + dy + 6, '#b8c0d0', { dirs: [[-2, 0], [0, -2]] });
        ashFall(c, t + 9, 46);
      },
    },
    {      // Der Aufstieg
      steps: [() => { need('climb0', () => layer(climbSky)); }, () => { need('climb1', () => makeLayer(LW, CLIMB.h, climbCut)); }],
      draw(c, t, pt, o) {
        const q = clamp((pt - 0.3) / 11, 0, 1), [hx, hy, dir] = climbAt(q), up = Math.min(CLIMB.h - 470, Math.max(0, hy - 270)), pan = clamp((hx - MX) * 0.12, -36, 36), X = -PAD - pan;
        put(c, L.climb0, pan, 0.2, Math.min(300, up * 0.3));
        c.drawImage(L.climb1.c, snap(X), snap(-up), LW, CLIMB.h);
        const G = { ember: emberGlow(), cold: coldGlow(), mire: mireGlow(), moon: moonGlow() };
        climbLights.forEach(([x, y, kind, rr], i) => { const Y = y - up; if (Y > -200 && Y < 640) glow(c, G[kind], x + X, Y, rr * 1.7, rr * 1.4, 0.55 + 0.25 * Math.sin(t * (kind === 'ember' ? 6 : 1.6) + i * 2)); });
        for (const [x, y] of [[360, 1300], [620, 1306], [470, 1296], [740, 1300]]) if (y - up < 480) K.pixFlame(c, x + X, y - up + 8, 20, 40, t, x);
        const run = q > 0 && q < 1;
        heroAt(c, o, run ? 'run' + (Math.floor(t * 7.5) % 6) : breathe(t), hx + X, Math.floor(hy / 2) * 2 - up + 2, up > 830 ? '#ff8a3a' : up > 560 ? '#8a9cff' : up > 300 ? '#6ac0a0' : '#ff9a5a', { flip: dir < 0 });
        // Glut unten, Tropfen im Moor, Funken des Mondes oben
        if (up > 600) embers(c, t, 40, clamp((up - 600) / 200, 0, 1));
        for (let i = 0; i < 16; i++) { const y = 560 + hash(i, 3) * 60, Y = y + ((t * 0.7 + hash(i, 4)) % 1) ** 2 * 170 - up; if (Y > 40 && Y < 420) box(c, 260 + hash(i, 5) * 520 + X, Y, 2, 6, '#8ad0c0'); }
      },
    },
    {      // Das Herz in der Asche; o.beat = Schläge seit Seitenbeginn (storyHeart in js/game.js)
      steps: [() => { need('pyre0', () => layer(pyreBack)); }, () => { need('pyre1', () => layer((c) => pyreRibs(c, true))); }, () => { need('pyre2', () => layer((c) => pyreRibs(c, false))); }, () => { need('pyre3', () => layer(pyreFront)); }, () => { need('pyre4', () => layer(pyreCracks, null)); }],
      draw(c, t, pt, o) {
        const b = o.beat % 1, hit = o.beat < 1 && b > 0.5 ? 0 : Math.max(0, 1 - b * 3) ** 1.5, wake = ease(pt / 10), pan = lerp(-30, 28, o.cam), dy = lerp(14, 0, o.cam), X = -PAD - pan, sh = hit > 0.7 && o.beat > 3 ? 2 : 0;
        put(c, L.pyre0, pan, 0.3, dy * 0.4);
        const hx = EMB.x + X, hy = EMB.y + dy + sh;
        glow(c, pitGlow(), hx, hy + 10, 760, 560, (0.22 + 0.3 * wake) + 0.45 * hit);
        put(c, L.pyre1, pan, 0.9, dy);
        const H = K.heart(), B = K.heartBox, f = Math.round(hit * (H.flesh.length - 1)), put2 = (im) => c.drawImage(im, snap(hx + B.x), snap(hy + B.y + 26), B.w * 2, B.h * 2);
        put2(H.flesh[f]);
        for (const [a, w] of [[-38, 9], [0, 8], [30, 6]]) { pixEllipse(c, hx + a, hy + B.y + 28, w + 3, 5, '#8c1c1c'); pixEllipse(c, hx + a, hy + B.y + 28, w, 3, '#160306'); }      // abgerissen
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(0.2 + 0.2 * wake + 0.6 * hit, 8); put2(H.glow); c.restore();
        put(c, L.pyre2, pan, 1.1, dy + sh);
        put(c, L.pyre3, pan, 1, dy + sh);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA((0.12 + 0.5 * wake) * (0.4 + 0.6 * hit) + 0.2 * hit, 10); put(c, L.pyre4, pan, 1, dy + sh); c.restore();
        // bei jedem Schlag springt Asche hoch
        for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, v = 30 + hash(i, 7) * 90, y = Math.sin(clamp(b * 1.6, 0, 1) * Math.PI) * v * (0.3 + 0.7 * wake); if (o.beat > 1 && b < 0.62) box(c, hx + s * (20 + hash(i, 9) * 190 + b * 40), 350 + dy - y, i % 3 ? 2 : 4, 2, i % 3 ? '#8a7470' : '#ff9a4a'); }
        embers(c, t, 50, 0.25 + 0.75 * wake);
      },
    },
  ];
  SCENES.choice = [EMPTY];
  SCENES.throne = [EMPTY,
    {      // Die Krönung: er sitzt, die Krone senkt sich, die Horden knien
      steps: [...THRONE_STEPS, () => { need('mantle', () => makeLayer(160, 150, mantlePic)); need('legs', () => makeLayer(80, 84, legsPic)); need('crown', () => makeLayer(80, 60, crownPic)); }],
      draw(c, t, pt, o) {
        const pan = lerp(30, -28, o.cam), dy = lerp(12, 0, o.cam), X = -PAD - snap(pan * 0.8), down = ease((pt - 1.4) / 1.3), on = pt > 2.7, flash = on ? Math.max(0, 1 - (pt - 2.7) / 0.8) : 0, gold = ease((pt - 2.7) / 3.5);
        throneRoom(c, t, pan, dy, 1, o.late);
        glow(c, goldGlow(), MX + X, 220 + dy, 820, 640, 0.6 * gold + 0.4 * flash);
        const sx = THRONE.at[0] + X, sy = THRONE.at[1] + dy + 2, a = clamp(pt / 0.6, 0, 1);
        c.save(); c.globalAlpha = stepA(a, 8);
        c.drawImage(L.mantle.c, sx - 80, sy - 68, 160, 150);
        c.save(); c.beginPath(); c.rect(sx - 90, sy - 150, 180, 150); c.clip(); heroAt(c, o, breathe(t), sx - 2, sy + 22, gold > 0.3 ? '#ffd860' : '#ff8a3a', { dirs: [[-2, 0], [2, 0], [0, -2]], pal: on ? 'glow' : 'normal' }); c.restore();
        c.drawImage(L.legs.c, sx - 40, sy - 12, 80, 84);
        c.restore();
        // die Krone brennt sich in die Stirn
        if (pt > 1.1) { const cy = lerp(sy - 190, sy - 64, down); if (!on || flash > 0) glow(c, emberGlow(), sx, cy, 120, 90, 0.7 + flash * 0.3); c.save(); c.globalAlpha = stepA((pt - 1.1) / 0.4, 8); c.drawImage(L.crown.c, snap(sx - 40), snap(cy - 40), 80, 60); c.restore(); if (on) for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i / 6) % 1; box(c, sx + (i - 2.5) * 5 + Math.sin(t * 5 + i) * 2, cy - 8 - q * 34, 2, 2, q < 0.5 ? '#ffe090' : '#ff7a2a'); } }
        // die Horden sinken auf die Knie, von innen nach außen
        for (const [n, y, seed, dark, rim, gap, d0] of [[14, 420, 23, 'rgba(26,8,8,0.8)', '#c86a28', 176, 3.1], [16, 452, 29, 'rgba(8,3,4,0.93)', '#ffa840', 170, 3.4]])
          hordeWall(c, -PAD - pan + 12, dy, t * 0.4, n, y, seed, dark, rim, 1, gap, (type, i) => (pt > d0 + (i >> 1) * 0.12 && Sprites.has(type, 'recover') ? 'recover' : 'walk0'), (i) => ease((pt - d0 - (i >> 1) * 0.12) / 0.5));
        embers(c, t, 40, 1, gold > 0.5 ? ['#ffb83a', '#fff0a0'] : undefined);
        veil(c, '#ffcf70', flash * 0.5, 'lighter');
      },
    },
    {      // Es lebe der Blutgott
      steps: [() => { need('gild0', () => layer((c) => loneSky(c, GILD))); }, () => { need('gild1', () => layer((c) => loneFar(c, GILD))); }, () => { need('gild2', () => layer(godBack)); }, () => godForm.warm(), () => { need('god', () => layer(godPaint)); }, () => { for (const id of Object.keys(HEROES)) { const ty = HEROES[id].sprite; need('arms' + ty, () => layer(godArms(ty))); } }],
      draw(c, t, pt, o) {
        const pan = lerp(-30, 28, o.cam), dy = lerp(26, 0, o.cam), X = -PAD - pan, eyes = ease((pt - 1.2) / 0.5), [mx, my] = LONE.moon, roar = eyes > 0.5;
        put(c, L.gild0, pan, 0.1, dy * 0.2);
        glow(c, goldGlow(), mx - PAD, my, 980, 860, 0.5 + 0.2 * Math.sin(t * 1.4) + 0.2 * eyes);
        put(c, L.gild1, pan, 0.35, dy * 0.5);
        hordeWall(c, X, dy * 0.8, t, 18, 384, 41, 'rgba(34,16,6,0.86)', '#b8741c', 1.6, 206, roar ? raised : null);
        put(c, L.gild2, pan, 0.7, dy * 0.9);
        put(c, L.god, pan, 0.85, dy);
        put(c, L['arms' + o.type], pan, 0.85, dy);
        // Augen aus Gold
        if (eyes > 0) for (const [ex, ey] of godEyes) { const x = snap(ex - PAD - pan * 0.85), y = snap(ey + dy); box(c, x - 6, y - 1, 12, eyes > 0.6 ? 4 : 2, '#ffe070'); box(c, x - 2, y - 1, 4, eyes > 0.6 ? 4 : 2, '#fffbe0'); glow(c, emberGlow(), x, y, 90, 56, eyes * (0.75 + 0.2 * Math.sin(t * 8))); }
        hordeWall(c, X, dy, t, 26, 440, 53, 'rgba(8,4,3,0.95)', '#e09a2c', 2, 96, roar ? raised : null);
        for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = mx + s * (130 + (i >> 1) * 62) + X, y = 312 + hash(i, 8) * 26 + dy - (roar ? Math.abs(Math.sin(t * 5 + i)) * 10 : 0); box(c, x, y, 2, 90, '#0c0604'); K.pixFlame(c, x + 1, y + 2, 9, 20, t, i * 2); glow(c, emberGlow(), x, y - 6, 64, 54, 0.6); }
        embers(c, t, 54, 1, ['#ffb83a', '#fff0a0']);
      },
    },
  ];
  // Haltung mit erhobener Waffe; jeder reißt sie in seinem eigenen Takt hoch
  function raised(type, i) { return Math.sin(performance.now() * 0.006 + i * 1.7) > -0.3 ? (Sprites.has(type, 'windup') ? 'windup' : Sprites.has(type, 'windup0') ? 'windup0' : 'draw1') : 'walk0'; }

  const STRIKE_T = STORY_STRIKE;
  SCENES.shatter = [EMPTY,
    {      // Der Hieb: der Thron zerbirst, das Feuer verlischt, das Gewölbe reißt auf
      steps: [...THRONE_STEPS, () => { need('hallc', () => layer(throneCold)); }, () => { need('bits', breakThrone); }, () => { need('rift', () => layer(riftPic)); }, () => { need('beam', () => layer(riftBeam, null)); }],
      draw(c, t, pt, o) {
        const q = pt - STRIKE_T, hit = q >= 0, sh = hit && q < 0.6 ? Math.round(Math.sin(t * 90) * 3 * (1 - q / 0.6)) * 2 : 0, pan = lerp(24, -22, o.cam) + sh, X = -PAD - snap(pan * 0.8), cool = ease((q - 0.5) / 3.6), open = ease((q - 2.8) / 5), S = L.bits;
        if (!hit) {
          throneRoom(c, t, pan, 0);
          if (q > -0.1) put(c, S.edge, pan, 0.8);
        } else {
          put(c, L.hallw, pan, 0.4);
          if (cool > 0) { c.save(); c.globalAlpha = stepA(cool, 12); put(c, L.hallc, pan, 0.4); c.restore(); }
          if (open > 0) {      // der Riss läuft von oben herab auf
            const X4 = -PAD - snap(pan * 0.4), tip = 30 + 250 * open, half = (y) => snap(riftHalf(y) * Math.min(1, (tip - y) / (30 + 60 * open)));      // vorn spitz
            c.save(); c.beginPath();
            for (let y = 0; y < tip; y += 2) { const w = half(y); if (w > 0) c.rect(snap(riftMid(y)) - w + X4, y, w * 2, 2); }
            c.clip(); put(c, L.rift, pan, 0.4); c.restore();
            if (open < 1) for (let y = 0; y < tip; y += 2) { const w = half(y); if (w > 0 && w < riftHalf(y) - 2) for (const e of [-w, w - 4]) box(c, snap(riftMid(y)) + e + X4, y, 4, 2, '#fff6d0'); }
          }
          glow(c, pitGlow(), MX + X, 250, 760, 560, (1 - cool) * 0.5);
          put(c, S.stump, pan, 0.8);
        }
        const man = () => heroAt(c, o, q < -0.3 ? breathe(t) : q < 0 ? 'slashWind' : q < 0.22 ? 'slashHit' : q < 0.6 ? 'slashFollow' : breathe(t), 338 + X + PAD, 400, open > 0.4 ? '#ffd8a0' : cool > 0.7 ? '#a0a8b8' : '#ff8a3a', { pal: q < 0.3 ? 'glow' : 'normal' });
        if (!hit) man();
        if (hit) {
          for (const B of S.bits) {      // Flug, Aufschlag, liegen bleiben
            const vy = B.vy, y1 = B.rest - B.h, fall = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * 620 * (y1 - B.y)))) / 620, u = Math.min(q, fall);
            c.drawImage(B.cv, snap(B.x + X + B.vx * u), snap(B.y + vy * u + 310 * u * u), B.cv.width * 2, B.cv.height * 2);
          }
          man();
          for (let i = 0; i < 46; i++) { const u = q * (0.8 + hash(i, 3)), a = hash(i, 4) * 6.28, v = 80 + hash(i, 5) * 300; if (u > 1.2) continue; c.globalAlpha = stepA(1.2 - u); box(c, MX + X + Math.cos(a) * v * u, 230 + Math.sin(a) * v * u * 0.7 + 160 * u * u, i % 3 ? 2 : 4, i % 3 ? 2 : 4, i % 2 ? '#ffd070' : '#ff7a2a'); } c.globalAlpha = 1;
          if (cool > 0.2) veil(c, '#7c86a8', (cool - 0.2) * 0.8 * (1 - open * 0.45));
          if (open > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(open, 10); put(c, L.beam, pan, 0.4); c.restore(); }
          veil(c, '#fff0d0', q < 0.4 ? 1 - q / 0.4 : 0, 'lighter');
        }
        if (cool < 1) embers(c, t, 46, 1 - cool);
        if (cool > 0.3) ashFall(c, t, 44, cool, open > 0.4 ? ['#c8a890', '#ffe8c0'] : ['#6a6870', '#a09ca0']);
      },
    },
    {      // Die erste Morgenröte: derselbe Fels wie im Vorspann, aber die Horde ist fort
      steps: [() => { need('morn0', () => layer(mornSky)); }, () => { need('morn1', () => layer(mornFar)); }, () => { need('morn2', () => layer(mornSpur)); }, () => { need('morn3', () => layer(mornRays, null)); }],
      draw(c, t, pt, o) {
        const rise = ease((pt - 0.2) / 9.5), pan = lerp(-32, 28, o.cam), dy = lerp(14, 0, o.cam), X = -PAD - pan, sx = SUN.x - PAD - pan * 0.15, sy = lerp(SUN.y0, SUN.y, rise);
        put(c, L.morn0, pan, 0.1, dy * 0.2);
        glow(c, sunGlow(), sx, sy, 900, 760, 0.3 + 0.7 * rise);
        pixEllipse(c, sx, sy, SUN.r + 4, SUN.r + 4, '#ffd070'); pixEllipse(c, sx, sy, SUN.r, SUN.r, '#ffeca0'); pixEllipse(c, sx, sy, SUN.r - 10, SUN.r - 10, '#fff8d8');
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(rise * (0.85 + 0.15 * Math.sin(t * 0.8)), 10); put(c, L.morn3, pan, 0.15, sy - SUN.y); c.restore();
        K.flyers(c, t, 0, 0, { n: 7, sp: 34, size: 2, col: '#4a3048', seed: 5, y0: 90, y1: 190, flap: 6 });
        put(c, L.morn1, pan, 0.4, dy * 0.5);
        put(c, L.morn2, pan, 1, dy);
        const hx = LONE.x + X, hy = LONE.y + dy + 2;
        heroAt(c, o, breathe(t * 0.7), hx, hy, '#fff0b0', { dirs: [[2, 0], [0, -2]] });
        veil(c, '#5a5080', (1 - rise) * 0.8);
        for (let i = 0; i < 34; i++) { const q = (t * (0.03 + (i % 5) * 0.01) + i * 0.171) % 1; c.globalAlpha = stepA(Math.sin(q * Math.PI) * rise); box(c, ((i * 151.3 + t * 12) % 1000) - 20, 420 - q * 260 + Math.sin(t + i) * 10, 2, 2, i % 3 ? '#ffe8a8' : '#fffbe0'); } c.globalAlpha = 1;      // Staub im Licht
      },
    },
  ];
  const warmBits = [() => throneForm.warm(), () => { need('throne', () => layer(thronePaint)); }, () => { need('bits', breakThrone); }];
  const naveFall = [[330, 60, 392, 16, 0.2], [676, 40, 388, 20, 0.6], [560, 90, 384, 10, 0.9], [812, 60, 372, 16, 0.4]];
  SCENES.ash = [
    {      // 0 Der Thron in Trümmern
      steps: [...warmBits, () => { need('nave0', () => layer(naveBack)); }, ...[0, 1, 2, 3].map((i) => () => { need('arch' + i, () => layer((c) => naveArch(c, i))); }), () => { need('nave1', () => layer(naveMid)); }, () => { need('nave2', () => layer(naveFront)); }, () => { need('nave3', () => layer((c) => boltPic(c, 668, 20, 300, 15))); }],
      draw(c, t, pt, o) {
        const pan = lerp(-34, 32, o.cam), dy = lerp(-8, 0, o.cam), k = Math.max(flash(pt), flash(pt, STORY_LATE) * 0.6), X = (p) => -PAD - snap(pan * p);
        put(c, L.nave0, pan, 0.06);
        if (k > 0) { veil(c, '#7a84b8', k * 0.6, 'lighter'); c.save(); c.globalAlpha = stepA(k); put(c, L.nave3, pan, 0.06); c.restore(); }
        glow(c, coldGlow(), MX + X(0.1), 300, 620, 380, 0.5 + 0.5 * k);
        for (const [i, p] of [[0, 0.14], [1, 0.26]]) put(c, L['arch' + i], pan, p, dy * p);
        put(c, L.nave1, pan, 0.36, dy * 0.4);
        put(c, L.arch2, pan, 0.5, dy * 0.6);
        trickle(c, t, naveFall.slice(0, 3), X(0.5), dy * 0.5);
        ashFall(c, t, 40, 0.7);
        put(c, L.arch3, pan, 0.86, dy);
        put(c, L.nave2, pan, 1, dy);
        trickle(c, t, naveFall.slice(3), X(1), dy);
        heroAt(c, o, breathe(t), 300 + X(1), naveAsh[3](301) + dy + 4, k > 0.2 ? '#e8ecff' : '#a8b0c4', { dirs: [[2, 0], [0, -2]] });
        ashFall(c, t + 9, 50);
      },
    },
    {      // 1 Die Glut darunter: die Kamera sinkt
      steps: [...warmBits, () => { need('nave0', () => layer(naveBack)); }, () => { need('pith0', () => makeLayer(LW, PITH.h, pithCut)); }, () => { need('pith1', () => makeLayer(LW, PITH.h, pithGlow, null)); }],
      draw(c, t, pt, o) {
        const up = ease((pt - 0.35) / 6) * (PITH.h - 470), pan = lerp(-28, 30, o.cam), X = -PAD - pan, hot = ease((pt - 2.6) / 5), b = 0.5 + 0.5 * Math.sin(t * 2.2), k = flash(pt);
        put(c, L.nave0, pan, 0.2, -up * 0.3);
        if (up < 330) { veil(c, '#7a84b8', k * 0.6, 'lighter'); put(c, L.arch1, pan, 0.5, -up * 0.7); }
        c.drawImage(L.pith0.c, snap(X), snap(-up), LW, PITH.h);
        const gx = PITH.x + X, gy = PITH.y - up;
        glow(c, pitGlow(), gx, gy + 20, 620, 400, 0.3 + hot * (0.4 + 0.2 * b));
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(0.25 + hot * (0.45 + 0.3 * b), 10); c.drawImage(L.pith1.c, snap(X), snap(-up), LW, PITH.h); c.restore();
        glow(c, emberGlow(), gx, gy + 40, 260, 130, 0.3 + 0.6 * hot);
        for (let i = 0; i < 34; i++) { const q = (t * (0.2 + (i % 5) * 0.05) + i * 0.171) % 1; c.globalAlpha = stepA((1 - q) * (0.4 + 0.6 * hot)); box(c, gx + (hash(i, 3) - 0.5) * 220 + Math.sin(t * 1.4 + i) * 8, gy + 44 - q * 110, i % 4 ? 2 : 4, i % 4 ? 2 : 4, i % 3 ? '#ff8a3a' : '#ffe090'); }
        c.globalAlpha = 1;
        if (up < 300) ashFall(c, t, 50, 1 - up / 300);
      },
    },
    {      // 2 Funke, Atemzug, Herzschlag; geschlagen wird alle STORY_BEAT Sekunden (Ton: storySounds in js/game.js)
      steps: [() => cinder.warm(), () => { need('face0', () => layer(faceBack)); }, () => { need('face1', () => layer(faceMid)); }, () => { need('face2', () => layer(faceHot, null)); }, () => { need('face3', () => layer(faceFront)); }],
      draw(c, t, pt, o) {
        const n = Math.floor(pt / STORY_BEAT), b = pt / STORY_BEAT - n, hit = n < 1 ? 0 : Math.max(0, 1 - b * 1.9) ** 1.4, wake = ease((pt - 0.7) / 7), pan = lerp(32, -28, o.cam), dy = lerp(8, 0, o.cam), sh = hit > 0.75 && n > 1 ? 2 : 0, X = -PAD - pan;
        put(c, L.face0, pan, 0.3, dy * 0.3);
        const [nx, ny] = [(cinderNose[0][0] + cinderNose[1][0]) / 2 + X, cinderNose[0][1] + dy];
        glow(c, pitGlow(), nx, ny + 30, 860, 560, wake * 0.34 + hit * 0.5);
        put(c, L.face1, pan, 1, dy + sh);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(wake * 0.42 + hit * 0.6, 12); put(c, L.face2, pan, 1, dy + sh); c.restore();
        for (const [ex, ey] of cinderEyes) glow(c, emberGlow(), ex + X, ey + dy + sh, 130, 70, wake * 0.4 + hit * 0.6);
        // ein Funke sinkt ihm ins Maul
        if (pt < 0.95) { const q = pt / 0.95, x = nx + (1 - q) * 210 - Math.sin(q * 7) * 26, y = 96 + (ny - 60) * q * q + 20 * q; glow(c, emberGlow(), x, y, 70, 60, 1); box(c, x - 2, y - 2, 4, 4, '#fff0b0'); for (let i = 1; i < 6; i++) box(c, x + i * 7 * (1 - q * 0.6), y - i * 6, 2, 2, i < 3 ? '#ffb04a' : '#c84a1a'); }
        put(c, L.face3, pan, 1.15, dy + sh);
        // Atem: aus beiden Nüstern fährt Asche, mit jedem Schlag ein Stoß
        for (const [j, [x, y]] of cinderNose.entries()) for (let i = 0; i < 40; i++) {
          const q = b + (i % 8) * 0.04 - 0.1; if (n < 1 || q <= 0 || q >= 1) continue;
          const a = 1.25 + (j ? -0.42 : 0.5) + (hash(i, j) - 0.5) * 0.7, v = (80 + hash(i, 5 + j) * 190) * (1 - (1 - q) ** 2);
          c.globalAlpha = stepA((1 - q) * 0.9); box(c, x + X + Math.cos(a) * v, y + dy + Math.sin(a) * v * 0.62 - q * q * 34, i % 3 ? 4 : 6, i % 3 ? 2 : 4, i % 5 === 0 ? '#ff9a4a' : i % 2 ? '#8c8a90' : '#c8c2bc');
        }
        c.globalAlpha = 1;
        ashFall(c, t, 30, 0.8);
        embers(c, t, 40, wake * 0.8);
      },
    },
    {      // 3 Baal erhebt sich
      steps: [() => riser.warm(), () => { need('rise0', () => layer(riseSky)); }, () => { need('rise1', () => layer(riseBody)); }, () => { need('rise2', () => layer(riseHands)); }, () => { need('rise3', () => layer(riseFront)); }, () => { need('rise4', () => layer((c) => { boltPic(c, 236, 20, 250, 8); boltPic(c, 838, 20, 210, 21, 4); })); }],
      draw(c, t, pt, o) {
        const up = ease((pt - 0.35) / 2.5), dn = (1 - up) * 262, hand = ease((pt - 0.2) / 0.7), eyes = ease((pt - 2.1) / 0.4), pan = lerp(-30, 28, o.cam), X = -PAD - pan, k = Math.max(flash(pt), flash(pt, 2.3)), sh = up > 0 && up < 1 ? Math.round(Math.sin(t * 67)) * 2 : 0;
        put(c, L.rise0, pan, 0.15);
        if (k > 0) { veil(c, '#7a84b8', k * 0.55, 'lighter'); c.save(); c.globalAlpha = stepA(k); put(c, L.rise4, pan, 0.15); c.restore(); }
        glow(c, pitGlow(), MX + X, 372, 900, 460, 0.45 + 0.35 * up + 0.08 * Math.sin(t * 6));
        put(c, L.rise1, pan, 0.8, dn + sh);
        const X1 = -PAD - snap(pan * 0.8);
        for (const [x, y] of riserEyes) glow(c, emberGlow(), x + X1, y + dn, 170 + 90 * o.late, 100 + 50 * o.late, eyes * (0.8 + 0.2 * Math.sin(t * 9)));
        // Asche rinnt von Hörnern und Schultern
        if (pt > 0.4) for (let i = 0; i < 90; i++) { const q = (t * (0.7 + (i % 4) * 0.12) + i * 0.137) % 1, u = (hash(i, 3) - 0.5) * 2, x = MX + u * 230, y = (Math.abs(u) > 0.55 ? 330 : 150 + Math.abs(u) * 60) + dn; if (y > 380) continue; c.globalAlpha = stepA((1 - q) * (up < 1 ? 1 : Math.max(0.25, 1 - (pt - 2.8) / 2))); box(c, x + X1, y + q * q * 170, 2, 6 + q * 8, i % 3 ? '#a4a0a0' : '#5c5a62'); }
        c.globalAlpha = 1;
        put(c, L.rise3, pan, 1, 0);
        if (hand > 0) { c.save(); c.beginPath(); c.rect(0, 0, VIEW_W, 424); c.clip(); put(c, L.rise2, pan, 1, (1 - hand) * 110); c.restore(); }
        // die Erschlagenen graben sich frei
        for (const [type, x, y, d, flip] of [['ghoul', 176, 412, 1.5, 0], ['brute', 256, 432, 2.1, 0], ['cultist', 92, 428, 2.4, 0], ['werewolf', 870, 414, 1.7, 1], ['orcguard', 792, 434, 2.2, 1], ['demon', 958, 430, 2.6, 1], ['goblin', 366, 436, 2.7, 0], ['ghoul', 668, 438, 2.5, 1]]) emerge(c, t, type, x + X, y, ease((pt - d) / 1.1), !!flip, '#ff8a3a');
        ashFall(c, t, 40);
        embers(c, t, 60, 0.4 + 0.6 * up);
      },
    },
    {      // 4 Was fällt, steht wieder auf
      steps: [() => { need('pale0', () => layer((c) => loneSky(c, PALE))); }, () => { need('pale1', () => layer((c) => loneFar(c, PALE))); }, () => { need('pale2', () => layer((c) => loneSpur(c, PALE, ['#07070b', '#3a3c46', '#c8c4c0'], ['#5a5a60', '#c0bab2']))); }, () => { need('pale3', () => layer((c) => { boltPic(c, 250, 20, 320, 33); boltPic(c, 800, 20, 260, 29, 4); })); }],
      draw(c, t, pt, o) {
        const pan = lerp(32, -30, o.cam), dy = lerp(14, 0, o.cam), [mx, my] = LONE.moon, X = -PAD - pan, k = Math.max(flash(pt), flash(pt, STORY_LATE) * 0.6);
        put(c, L.pale0, pan, 0.1, dy * 0.2);
        if (k > 0) { veil(c, '#7a84b8', k * 0.5, 'lighter'); c.save(); c.globalAlpha = stepA(k); put(c, L.pale3, pan, 0.1); c.restore(); }
        K.flyers(c, t, 0, 0, { n: 8, sp: 30, size: 2, col: '#14141a', seed: 7, circle: [mx - PAD + 70, my - 96] });
        put(c, L.pale1, pan, 0.4, dy * 0.5);
        glow(c, pitGlow(), mx - PAD, 430, 1100, 220, 0.3 + 0.3 * ease(pt / 3));
        const row = (near) => WAKE.forEach((W, i) => {
          if (W.near !== near) return;
          const x = LONE.x + W.x + X, y = W.y + dy, q = ease((pt - W.at) / 1.0), hot = clamp((pt - W.at + 0.9) / 0.9, 0, 1) * (1 - q * 0.6);
          glow(c, emberGlow(), x, y - 4, 90, 46, hot * (0.8 + 0.2 * Math.sin(t * 7 + i)));
          emerge(c, t, W.type, x, y, q, W.x > 0, near ? '#ff9a4a' : '#c86a3a', near);
          for (let j = 0; j < 7; j++) { const u = (j - 3) * 6; pixEllipse(c, x + u, y + 1, 7, 5 - Math.abs(j - 3), (j + i) % 3 ? '#3a3a42' : '#5c5a60'); if (hot > 0.3 && (j + Math.floor(t * 5) + i) % 3 === 0) box(c, x + u, y - 1, 2, 2, '#ffb04a'); }
        });
        row(false);
        put(c, L.pale2, pan, 1, dy);
        const hx = LONE.x + X, hy = LONE.y + dy + 2;
        heroAt(c, o, breathe(t), hx, hy, '#f0ece4', { dirs: [[-2, 0], [2, 0], [0, -2]], pal: 'glow' });
        row(true);
        ashFall(c, t, 60);
        embers(c, t, 46, 0.7);
      },
    },
  ];
  const ISLE_N = Object.keys(ISLES);
  const isleSteps = DRIFT.map(([id, , , z]) => () => { need('isle' + id, () => isle(id, ISLE_N.indexOf(id), [0.5, 0.2, 0][z])); });
  SCENES.dream = [
    {      // 0 Zweimal erschlagen: der Barbar sinkt nieder, die Kerzen verlöschen
      steps: [...warmBits, () => fallenHead.warm(), () => { need('twice0', () => layer((c) => hallBack(c, DUSK.wall, true))); }, () => { need('twice1', () => layer(twiceMid)); }, () => { need('twice2', () => layer(twiceHeads)); }, () => { need('twice3', () => layer(twiceFront)); }],
      draw(c, t, pt, o) {
        const pan = lerp(-32, 28, o.cam), dy = lerp(-10, 0, o.cam), X = -PAD - pan, gone = clamp((pt - 1.4) / 2.6, 0, 1);
        put(c, L.twice0, pan, 0.35, dy * 0.4);
        glow(c, veinGlow(), MX - PAD - pan * 0.4, 220, 900, 620, 0.25 + 0.5 * o.pulse * (0.4 + 0.6 * gone));
        put(c, L.twice1, pan, 0.7, dy * 0.7);
        put(c, L.twice2, pan, 0.9, dy);
        // unter den Lidern des jüngeren Haupts zuckt es, sobald der Barbar schläft
        const lid = ease((pt - LIE_T - 0.5) / 1.2) * (0.4 + 0.6 * o.pulse);
        if (lid > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(lid, 6); for (const E of twiceLids) for (const [x, y] of E) box(c, x - PAD - snap(pan * 0.9), y + dy, 4, 3, '#ff6a34'); c.restore(); }
        candleGlow(c, MX + X, 410, t, 1 - gone);
        const hx = MX - 22 + X, hy = twiceAsh(MX) - 2 + dy, fr = pt < 0.8 ? breathe(t) : pt < 1.45 ? 'crouch' : pt < LIE_T ? 'dieFall' : 'dieLie';
        heroAt(c, o, fr, hx, hy, gone < 0.8 ? '#ff9a5a' : '#c8607a', { dirs: [[-2, 0], [0, -2]] });
        put(c, L.twice3, pan, 1, dy);
        for (const [x, y, s, p, end] of twiceWax) {
          const X1 = x + X, Y1 = y + dy;
          if (pt < end) K.pixFlame(c, X1, Y1 + 1, 7 * s, 13 * s * clamp((end - pt) * 3, 0.3, 1), t, p);
          else for (let i = 0; i < 5; i++) { const q = (pt - end) * 0.6 - i * 0.1; if (q > 0 && q < 1) { c.globalAlpha = stepA((1 - q) * 0.8); box(c, X1 + Math.sin(q * 8 + p) * 6 * q, Y1 - q * 46, 2, 4, '#9a8094'); c.globalAlpha = 1; } }
        }
        ashFall(c, t, 40, 0.8, ['#6a5064', '#a88a9a']);
      },
    },
    {      // 1 Baal träumt: aus seinem Atem wächst der rote Mond
      steps: [() => ridge.warm(), () => { need('ridge0', () => layer(ridgeSky)); }, () => { need('ridge1', () => layer(ridgeHead)); }, () => { need('ridge2', () => layer(cloudSea(352, 161, DUSK.sky.slice(0, 13)))); }, () => { need('ridge3', () => layer(cloudSea(400, 167, DUSK.sky.slice(0, 11)))); }, () => { need('ridge4', () => layer(ridgeSlab)); }, () => { need('moon' + MOON.n, () => moonPic(MOON.n)); }],
      draw(c, t, pt, o) {
        const pan = lerp(26, -22, o.cam), X = -PAD - pan, grow = ease((pt - 0.7) / 8), M = L['moon' + MOON.n], mx = RMOON[0] - PAD - pan * 0.15, my = RMOON[1], br = Math.sin(t * 1.3) * 2;
        put(c, L.ridge0, pan, 0.08);
        glow(c, veinGlow(), mx, my, 760, 620, grow * (0.5 + 0.5 * o.pulse));
        if (grow > 0) {      // die Scheibe verdichtet sich von der Mitte her
          const r = MOON.r * grow;
          c.save(); c.beginPath();
          for (let y = -MOON.r; y < MOON.r; y += 4) { const e = r * (1.03 - (1 - grow) * 0.5 * noise(y * 0.05 + 9, t * 0.8)), w = e * e - y * y; if (w > 0) c.rect(snap(mx - Math.sqrt(w)), snap(my + y), snap(Math.sqrt(w) * 2), 4); }
          c.clip(); c.drawImage(M.c, snap(mx - M.w / 2), snap(my - M.h / 2), M.w, M.h); c.restore();
        }
        put(c, L.ridge1, pan, 0.5, br);
        const X1 = -PAD - snap(pan * 0.5), nx = ridgeNose[0] + X1, ny = ridgeNose[1] + br;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(0.35 + 0.65 * o.pulse, 8); for (const [x, y] of ridgeLid) box(c, x + X1, y + snap(br), 6, 4, '#ff5a2a'); c.restore();
        glow(c, emberGlow(), ridgeLid[3][0] + X1, ridgeLid[3][1], 150, 90, 0.3 + 0.7 * o.pulse);
        // Atem steigt aus der Nase und dreht sich in den Mond
        for (let i = 0; i < 120; i++) {
          const q = (t * 0.26 + i / 120) % 1, w = Math.sin(q * 6.28 * 1.2 + (i % 3) * 0.5) * 34 * Math.sin(q * Math.PI), x = lerp(nx, mx, ease(q)) + w + (hash(i, 7) - 0.5) * 26 * q, y = lerp(ny, my, q) - Math.sin(q * Math.PI) * 50 + (hash(i, 9) - 0.5) * 24 * q;
          c.globalAlpha = stepA(Math.sin(q * Math.PI) * 0.9); box(c, x, y, i % 3 ? 4 : 6, i % 3 ? 2 : 4, i % 4 ? '#c8506a' : '#ffb0a0');
        }
        c.globalAlpha = 1;
        put(c, L.ridge2, pan - Math.sin(t * 0.2) * 14, 0.7);
        put(c, L.ridge3, pan + Math.sin(t * 0.17) * 18, 0.9);
        put(c, L.ridge4, pan, 1.1);
        heroAt(c, o, 'dieLie', 262 - PAD - pan * 1.1, 414, '#ff9a8a', { dirs: [[2, 0], [0, -2]] });
        embers(c, t, 26, 0.6, ['#c84a6a', '#ffb0a0']);
      },
    },
    {      // 2 Die Reiche treiben
      steps: [() => { need('void', () => layer(voidSky)); }, ...isleSteps],
      draw(c, t, pt, o) {
        const pan = lerp(-34, 34, o.cam), out = 0.35 + 0.65 * ease((pt + 0.2) / 6);
        put(c, L.void, pan, 0.1);
        glow(c, veinGlow(), MX - PAD, 250, 1000, 700, 0.35 + 0.65 * o.pulse);
        DRIFT.forEach(([id, x, y, z], i) => {
          const im = L['isle' + id], p = [0.3, 0.7, 1.2][z], bob = Math.sin(t * (0.6 + (i % 4) * 0.13) + i * 1.9), X = MX + (x - MX) * out - PAD - pan * p + Math.sin(t * 0.2 + i) * 8, Y = 250 + (y - 250) * out + bob * (4 + z * 3), slope = Math.sin(t * 0.35 + i * 2.3) * 0.09;
          glow(c, soulLight(id), X, Y - 24, 260, 220, (0.5 + 0.3 * o.pulse) * (z ? 1 : 0.6) * clamp(out * 1.6 - 0.6, 0.12, 1));
          // Brocken brechen ab und fallen – mal hinab, mal hinauf
          for (let k = 0; k < 9; k++) { const q = (t * 0.22 + k * 0.113 + i * 0.07) % 1, s = k % 3 ? 1 : -1; c.globalAlpha = stepA(1 - q); box(c, X + (hash(k, i) - 0.5) * 100, Y + 44 + s * q * 90, k % 2 ? 4 : 6, 4, k % 2 ? '#1a0c1e' : mixHex(SOUL_COL[id], '#1a0a20', 0.6)); }
          c.globalAlpha = 1;
          tilted(c, im, X, Y - 136, slope);
          if (ISLES[id].drip) for (let k = 0; k < 16; k++) { const q = (t * 0.7 + k / 16) % 1; c.globalAlpha = stepA(1 - q); box(c, X + (id === 'hell' ? -44 : 50) + (hash(k, 3) - 0.5) * 6, Y + 4 + q * q * 130, 4, 6 + q * 6, SOUL_COL[id]); }
          c.globalAlpha = 1;
        });
        embers(c, t, 50, 0.8, ['#c84a6a', '#ffb0a0']);
      },
    },
    {      // 3 Der Schatten: erst folgt das Spiegelbild, dann nicht mehr, dann steigt es heraus
      steps: [() => { need('well0', () => layer(wellBack)); }, () => { need('well1', () => layer(wellStone)); }],
      draw(c, t, pt, o) {
        const pan = lerp(32, -28, o.cam), X = -PAD - pan, wake = ease((pt - 1.1) / 0.4), leave = ease((pt - 1.9) / 0.6), rise = ease((pt - 2.4) / 1.3), hx = 440 + X, sx = 640 + X;
        put(c, L.well0, pan, 0.5);
        glow(c, veinGlow(), MX - PAD - pan * 0.5, WL, 760, 300, 0.2 + 0.5 * o.pulse);
        // Wasser: die Halle steht kopfüber darin, Zeile für Zeile verschoben
        const W0 = L.well0.c, wave = (y) => Math.round(Math.sin(y * 0.21 + t * 1.9) * (1 + (y - WL) * 0.018)) * 2;
        box(c, 0, WL, VIEW_W, VIEW_H - WL, '#07030b');
        c.save(); c.globalAlpha = 0.5;
        for (let y = WL; y < 446; y += 2) { const sy = (WL >> 1) - 1 - ((y - WL) >> 1); if (sy >= 0) c.drawImage(W0, 0, sy, W0.width, 1, snap(-PAD - pan * 0.5) + wave(y), y, LW, 2); }
        c.restore();
        // sein Spiegelbild: der Schatten
        const fr = breathe(t), sfr = leave > 0 && leave < 1 ? 'slashWind' : wake > 0 ? 'idle0' : fr, shade = (x, yFoot, up, cutY) => {
          const s = o.hero(sfr, { pal: 'shadow', flip: !up && leave > 0 ? true : up }), r = o.hero(sfr, { pal: 'shadowRim', flip: !up && leave > 0 ? true : up });
          if (!s || !r) return;
          const w = s.cv.width, n = s.ay, put1 = (im, ox, oy) => { for (let j = 0; j < n; j++) { const y = up ? yFoot - j * 2 - 2 : yFoot + j * 2; if (up ? y > cutY : y < cutY) continue; c.drawImage(im, 0, n - 1 - j, w, 1, snap(x) - s.ax * 2 + (up ? 0 : wave(y)) + ox, y + oy, w * 2, 2); } };
          for (const [a, b] of [[-2, 0], [2, 0], [0, up ? -2 : 2]]) put1(r.cv, a, b);
          put1(s.cv, 0, 0);
        };
        const slide = lerp(hx, sx, leave);
        if (rise < 1) { c.save(); c.globalAlpha = stepA(1 - rise, 8); shade(slide, WL + 2, false, WL); c.restore(); }
        // Augen im Wasser, dann über Wasser; brow = ihre Höhe über dem Fuß in der Haltung idle0
        const brow = { player: 72, axeman: 74, hexer: 80, clawer: 70 }[o.type] || 72, eyes = (x, y, k, dir) => { if (k <= 0) return; glow(c, veinGlow(), x, y, 90, 60, k); box(c, x - 4 + dir * 3, y - 1, 4, k > 0.5 ? 4 : 2, '#ff3a2a'); box(c, x + 4 + dir * 3, y - 1, 4, k > 0.5 ? 4 : 2, '#ff3a2a'); };
        if (rise < 0.4) eyes(slide + wave(WL + brow), WL + brow, wake, leave > 0 ? -1 : 1);
        // Ringe
        for (let i = 0; i < 4; i++) for (const [x, k] of [[hx, 0.5], [sx, rise > 0 ? 1 : 0]]) { if (!k) continue; const q = (t * 0.4 + i / 4) % 1, rx = 40 + q * 170; c.globalAlpha = stepA((1 - q) * k); box(c, x - rx, WL + 3 + q * 22, rx * 0.5, 2, '#a84a68'); box(c, x + rx * 0.5, WL + 3 + q * 22, rx * 0.5, 2, '#a84a68'); c.globalAlpha = 1; }
        box(c, 0, WL, VIEW_W, 2, '#5a2440');
        put(c, L.well1, pan, 1);
        heroAt(c, o, fr, hx, WL - 5, '#ffb0a0', { dirs: [[0, -2], [2, 0]] });
        // er steigt heraus: Wasser rinnt von ihm ab
        if (rise > 0) {
          const h = (1 - rise) * 130;
          glow(c, veinGlow(), sx, WL - 50, 260, 260, rise * (0.6 + 0.4 * o.pulse));
          shade(sx, WL + 4 + snap(h), true, WL);
          eyes(sx, WL + 4 - brow + h, rise > 0.55 ? 1 : 0, -1);
          for (let i = 0; i < 26; i++) { const q = (t * 1.3 + i * 0.137) % 1; c.globalAlpha = stepA((1 - q) * (1.3 - rise)); box(c, sx + (hash(i, 5) - 0.5) * 70, Math.min(WL, WL - 90 + h + q * q * 110), 2, 6, '#8a2a48'); }
          c.globalAlpha = 1;
        }
        for (let i = 0; i < 20; i++) { const q = (t * 0.5 + hash(i, 2)) % 1; box(c, MX - PAD - 90 + hash(i, 4) * 180, q * q * WL, 2, 6, '#8a4a66'); }      // Tropfen im Lichtschacht
      },
    },
    {      // 4 Erwache: der Mond schlägt das Lid auf, über dem Barbaren hängt eine Welt kopfüber
      steps: [() => { need('woke0', () => layer((c) => loneSky(c, WOKE))); }, ...Array.from({ length: EYES + 1 }, (_, i) => () => { need('eye' + i, () => dreamEye(i)); }), () => { need('woke1', () => layer(capPic)); }, () => { need('woke2', () => layer(raftPic)); }, ...isleSteps],
      draw(c, t, pt, o) {
        const pan = lerp(32, -28, o.cam), X = -PAD - pan, dy = lerp(18, 0, o.cam), [mx, my] = LONE.moon, open = ease((pt - 1.2) / 1.1), blink1 = t % 5.3 < 0.14 && pt > 4 ? 0.2 : 1, E = L['eye' + Math.round(open * blink1 * EYES)], ex = mx - PAD - pan * 0.1, ey = my + 6;
        put(c, L.woke0, pan, 0.1);
        glow(c, veinGlow(), ex, ey, 1100, 900, 0.3 + 0.3 * open + 0.4 * o.pulse);
        c.drawImage(E.c, snap(ex - E.w / 2), snap(ey - E.h / 2), E.w, E.h);
        if (open > 0.5) glow(c, pitGlow(), ex, ey, 420, 300, (open - 0.5) * (0.7 + 0.6 * o.pulse));
        for (const [id, x, y, p, up] of [['ruins', 150, 250, 0.5, 1], ['spire', 846, 218, 0.4, -1], ['hell', 906, 356, 0.8, 1], ['forest', 214, 384, 0.9, -1]]) tilted(c, L['isle' + id], x - PAD - pan * p + Math.sin(t * 0.3 + x) * 6, y - (up > 0 ? 136 : 124) + Math.sin(t * 0.7 + x) * 7, Math.sin(t * 0.4 + x) * 0.1, up);
        // die Horde zieht an der Decke entlang
        c.save(); c.translate(0, 500 - dy); c.scale(1, -1);
        put(c, L.woke1, pan, 0.8);
        let x0 = 0;
        for (const [i, [type, w]] of MARCH.entries()) { const px = ((x0 - t * 20) % MARCH_W + MARCH_W) % MARCH_W; x0 += w; for (const x of [px, px + MARCH_W]) if (x < LW + 80) putFig(c, fig(type, 'walk' + (Math.floor(t * 4 + i * 1.3) % 4), true, 'rgba(16,4,16,0.84)', '#d8586a', mx > x ? 1 : -1), x - PAD - pan * 0.8, capTop(snap(x) + 1) + 4); }
        c.restore();
        const bob = snap(Math.sin(t * 0.9) * 4);
        // Glut und Steine fallen nach oben
        for (let i = 0; i < 70; i++) { const q = (t * (0.16 + (i % 5) * 0.05) + i * 0.171) % 1; c.globalAlpha = stepA(1.2 - q); box(c, (i * 151.3) % 980 - 10 + Math.sin(t + i) * 8, 450 - q * q * 400, i % 6 ? 2 : 6, i % 6 ? 6 : 6, i % 6 ? (i % 3 ? '#d8506a' : '#ffb0a0') : '#241026'); }
        c.globalAlpha = 1;
        put(c, L.woke2, pan, 1, dy + bob);
        const hx = LONE.x + X, hy = LONE.y + 18 + dy + bob, fr = pt < 0.5 ? 'dieLie' : pt < 1.0 ? 'crouch' : breathe(t);
        glow(c, veinGlow(), hx, hy - 40, 300, 240, 0.3 + 0.5 * o.pulse);
        heroAt(c, o, fr, hx, hy, '#ffd0a0', { dirs: [[-2, 0], [2, 0], [0, -2]], pal: pt > 1 ? 'glow' : 'normal' });
      },
    },
  ];
  const CROWD = ['ghoul', 'brute', 'cultist', 'werewolf', 'orcguard', 'demon', 'archer', 'goblin', 'hellknight', 'troll', 'drowned', 'colossus', 'legionnaire', 'imp', 'treant', 'gravehound'];
  const spriteAt = (c, s, x, y) => { if (s) c.drawImage(s.cv, snap(x) - s.ax * 2, snap(y) - s.ay * 2, s.cv.width * 2, s.cv.height * 2); };
  const KNEEL = { brute: 20, demon: 20, troll: 20, colossus: 20, treant: 20, cultist: 11, orcguard: 11, hellknight: 11, legionnaire: 11, archer: 11 };
  // Reihen der Horde zu beiden Seiten der Mitte; frame(type, i) = Haltung, sonst gehen sie
  function hordeWall(c, X, dy, t, n, y, seed, dark, rim, sp, gap, frame, kneel) {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, x = LONE.x + s * (gap + (i >> 1) * 44 + hash(i, seed) * 22) + X, type = CROWD[Math.floor(hash(i, seed + 7) * CROWD.length)];
      const f = fig(type, frame ? frame(type, i) : 'walk' + (Math.floor(t * sp + i * 1.7) % 4), s > 0, dark, rim, -s), X1 = x + Math.sin(t * 0.7 + i) * 3, Y1 = y + dy + (hash(i, seed + 2) - 0.5) * 10 - (i >> 1) * 1.5;
      // Knien: die Gestalt sinkt ein, was unter den Boden käme, fällt weg
      const low = kneel && f ? Math.round((KNEEL[type] || 0) * kneel(i)) : 0;
      if (low) c.drawImage(f.cv, 0, 0, f.cv.width, f.ay - low, snap(X1) - f.ax * 2, snap(Y1) - (f.ay - low) * 2, f.cv.width * 2, (f.ay - low) * 2); else putFig(c, f, X1, Y1);
    }
  }
  // der Barbar mit Lichtkante: edge = Farbe, dirs = Seiten, von denen sie kommt
  function heroAt(c, o, frame, x, y, edge, { dirs = [[2, 0], [0, -2]], flip = false, pal = 'normal' } = {}) {
    if (edge) for (const [a, b] of dirs) spriteAt(c, o.sil(o.type, frame, flip, edge), x + a, y + b);
    spriteAt(c, o.hero(frame, { flip, pal }), x, y);
  }
  // Aschegänger steigt aus dem Boden: q = 0 (verschüttet) … 1 (steht), Fuß bei (x, y)
  function emerge(c, t, type, x, y, q, flip, rim, near = true) {
    if (q <= 0) return;
    const f = fig(type, q < 1 && Sprites.has(type, 'stagger') ? 'stagger' : 'walk' + (Math.floor(t * 1.6 + x * 0.01) % 4), flip, near ? 'rgba(10,9,14,0.62)' : 'rgba(26,27,36,0.6)', rim, flip ? 1 : -1, 'ash');
    if (!f) return;
    c.save(); c.beginPath(); c.rect(0, 0, VIEW_W, snap(y)); c.clip(); putFig(c, f, x + (q < 1 ? Math.round(Math.sin(t * 23)) * 2 : 0), y + 2 + (1 - q) * f.ay * 2); c.restore();
  }
  const breathe = (t) => (Math.floor(t * 1.6) % 2 ? 'idle1' : 'idle0');
  // Marsch über den Kamm, von rechts nach links; t = Sekunden, seit der Mond sie geweckt hat (0: sie kauern noch im Dunkel)
  function march(c, t, ox, dy, wake) {
    let x = 0;
    MARCH.forEach(([type, w], i) => {
      const px = ((x - t * 22) % MARCH_W + MARCH_W) % MARCH_W;
      x += w;
      for (const X of [px, px + MARCH_W]) if (X < LW + 80) {
        const gx = X, y = brink(snap(gx) + 1) + dy + 4;
        putFig(c, fig(type, 'walk' + (Math.floor(t * 5 + (t ? i * 1.3 : 0)) % 4), true, 'rgba(16,3,8,0.93)', wake > 0.7 ? '#c8462a' : wake > 0.35 ? '#7a3a40' : '#2a3246', MOON.x > gx ? 1 : -1), gx + ox, y);
      }
    });
  }
  // zerfetztes Banner im Wind
  function banner(c, x, y, t) {
    box(c, x - 1, y - 176, 4, 176, '#1a0a0e'); box(c, x - 1, y - 176, 2, 176, '#a84a30');
    for (let i = 0; i < 46; i++) {
      const q = i / 46, w = Math.round(Math.sin(t * 3.4 - q * 6) * q * 5) * 2, torn = 54 - q * 12 - Math.max(0, noise(i * 0.3, 5) - 0.45) * 70 * q, X = x - 4 - i * 2;
      if (torn < 4) continue;
      box(c, X, y - 170 + w + q * 8, 2, torn, Math.sin(t * 3.4 - q * 6 + 1) > 0 ? '#7a1418' : '#4c0c12');
      if (torn > 20) box(c, X, y - 170 + w + q * 8, 2, 2, '#e05a34');
    }
  }
  const lazy = (fn) => { let v; return () => v || (v = fn()); };
  const moonGlow = lazy(() => makeGlow(200, 200, [[0, '#ff5a2a', 0.36], [0.45, '#d02a1a', 0.18], [1, '#7a0a0a', 0]], 8));
  const emberGlow = lazy(() => makeGlow(60, 60, [[0, '#ffb04a', 0.6], [0.4, '#ff6a1e', 0.24], [1, '#a82a0a', 0]], 6));
  const coldGlow = lazy(() => makeGlow(60, 60, [[0, '#9ab0ff', 0.4], [0.5, '#5a6ae0', 0.14], [1, '#2a2a8a', 0]], 5));
  const pitGlow = lazy(() => makeGlow(240, 160, [[0, '#ff7a24', 0.6], [0.4, '#e0400e', 0.28], [1, '#6a0a06', 0]], 9));
  const mireGlow = lazy(() => makeGlow(60, 60, [[0, '#9affd0', 0.34], [0.5, '#3aa088', 0.13], [1, '#1a4a44', 0]], 5));
  const goldGlow = lazy(() => makeGlow(200, 200, [[0, '#ffd860', 0.5], [0.4, '#e08a1e', 0.22], [1, '#6a3408', 0]], 9));
  const sunGlow = lazy(() => makeGlow(240, 240, [[0, '#fff0b0', 0.7], [0.25, '#ffc060', 0.36], [0.6, '#f07848', 0.14], [1, '#8a3a5a', 0]], 10));
  const veinGlow = lazy(() => makeGlow(200, 200, [[0, '#ff4a4a', 0.4], [0.4, '#c02048', 0.18], [1, '#5a0a3a', 0]], 9));      // Baals Traum: Schein im Herzschlag
  const soulGlows = {}, soulLight = (id) => soulGlows[id] || (soulGlows[id] = makeGlow(80, 80, [[0, SOUL_COL[id], 0.34], [1, SOUL_COL[id], 0]], 5));
  let warmGlow = null;
  function candleGlow(c, x, y, t, k = 1) {
    warmGlow = warmGlow || makeGlow(340, 110, [[0, '#ff9a3c', 0.34], [0.5, '#c84a18', 0.14], [1, '#7a1a0a', 0]], 7);
    glow(c, warmGlow, x, y, 680, 220, k * (0.75 + 0.1 * Math.sin(t * 7) + 0.08 * Math.sin(t * 11.3)));
  }

  // steps: alles vorab backen (js/loader.js); mehrfach genannte Schritte nur einmal
  return {
    // Baals Haupt fürs Titelbild (js/titleart.js); STUFF = Nummern der Stoffe in draw
    sculpt, baalForm, STUFF: { SKIN, HORN, GOLD, HAIR, EYE, MAW, IRON, LID },
    kinds: Object.keys(SCENES),
    bottom: (kind) => (['intro', 'ash', 'dream'].includes(kind) ? BOT : 402),
    steps: [...new Set(Object.values(SCENES).flat().flatMap((s) => s.steps))],
    draw(c, kind, page, t, pt, o) {
      const S = SCENES[kind][Math.min(page, SCENES[kind].length - 1)];
      for (const f of S.steps) while (f() === true);
      // cam: Kamerafahrt über die ganze Standzeit der Seite (o.len), sie kommt nie ganz zur Ruhe; late: eine späte Regung im dritten Takt
      const q = clamp(pt / o.len, 0, 1);
      o.cam = (q + ease(q)) / 2; o.late = ease((pt - STORY_LATE) / 0.6) * (1 - ease((pt - STORY_LATE - 1.4) / 2.4));
      S.draw(c, t, pt, o);
    },
  };
}
