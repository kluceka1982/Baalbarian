'use strict';

/* =========================================================
   Ulgroth, der Aasberg (Feld der Gefallenen, neu geformt v0.10.22; Logik: js/bosses.js)
   Der Berg steht hinter dem Feld und besteht aus einzelnen Gefallenen. sculpt() setzt sie aus Kugeln, Gliedern und
   Schilden in einen Tiefenpuffer und leuchtet das Ergebnis aus (Sonne von rechts oben, Schlagschatten, dunkle Fugen).
   Alles wird beim Laden einmal gebacken (warm); im Kampf werden nur noch Bilder gesetzt:
     Leib (Schultern, Bauch) · Haupt mit Maul in vier Weiten · Arme aus Leiberklumpen · Hände · Glutlöcher · Scheiterhaufen
   Maße der Bilder in Weltpixeln (1 = 2 Einheiten), Bezugspunkt (0, 0) = Mitte und Fuß des Bergs, y nach unten.

   makeUlgroth(H, A): H wie in js/bossart.js, A = dessen Zeichenhelfer
   ========================================================= */
function makeUlgroth(H, A) {
  const { snap, box, glow } = H;
  const { mix, shakeOf, blinkOn, qa } = A;
  const L = () => H.layers();
  const G = GROUND_Y;

  /* ---------------- Stoffe ---------------- */
  const pal = (...cols) => H.bands(cols.map((c, i) => [i / (cols.length - 1), c]), 9);
  const MAT = {
    gore: pal('#080303', '#1a0a09', '#32120f', '#502018', '#7c3e2a'),
    flesh: pal('#0b0808', '#281f20', '#54433c', '#886e5a', '#d2b68e'),
    pale: pal('#080909', '#202625', '#454e47', '#74785f', '#bcb68c'),
    bone: pal('#0c0907', '#33291f', '#6a5a44', '#a8926c', '#f0dcac'),
    steel: pal('#050608', '#191c23', '#383f49', '#68707a', '#c8c4b6'),
    brass: pal('#080503', '#2a190c', '#563416', '#8a602e', '#dcb468'),
    red: pal('#080304', '#240b0b', '#481411', '#6e251a', '#aa5434'),
    blue: pal('#040508', '#0f151e', '#212d3a', '#40505c', '#868e8a'),
    hide: pal('#070403', '#20150f', '#40291b', '#694a32', '#a07c54'),
    wood: pal('#080403', '#2a180e', '#583620', '#8c5c36', '#cc9860'),
    char: pal('#040203', '#120a0a', '#261614', '#443028', '#7a5a48'),
    dark: pal('#020102', '#050203', '#0c0506', '#180a0a', '#240e0c'),
    mud: pal('#060303', '#1c0e0a', '#3a2016', '#5e3824', '#906040'),
  };
  const MATS = Object.keys(MAT), MI = Object.fromEntries(MATS.map((k, i) => [k, i]));
  const EMBER = H.bands([[0, '#5a1206', 0], [0.3, '#a82c0a', 0.8], [0.65, '#ff7a24'], [1, '#ffe08a']], 6);
  const KEY = [0.6, -0.56, 0.57], FILL = [-0.5, 0.55, 0.67];       // Sonne rechts oben, Widerschein vom Feld links unten

  /* ---------------- Bildhauer ---------------- */
  // w × h Weltpixel, (ox, oy) = Lage des Bezugspunkts im Bild; z zeigt zum Betrachter
  function sculpt(w, h, ox, oy) {
    const n = w * h, VOID = -1e6;
    const Z = new Float32Array(n).fill(VOID), N = new Float32Array(n * 3), M = new Uint8Array(n), T = new Float32Array(n);
    const put = (i, z, a, b, c, m, t) => { if (z > Z[i]) { Z[i] = z; N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = c; M[i] = m; T[i] = t; } };
    const S = {
      w, h, ox, oy, Z,
      // Ellipsoid, in der Bildebene um rot gedreht
      egg(x, y, z, rx, ry, rz, rot, m, t = 1) {
        x += ox; y += oy;
        const R = Math.max(rx, ry), cs = Math.cos(rot), sn = Math.sin(rot), mi = MI[m];
        for (let py = Math.max(0, Math.floor(y - R)); py <= Math.min(h - 1, Math.ceil(y + R)); py++) {
          for (let px = Math.max(0, Math.floor(x - R)); px <= Math.min(w - 1, Math.ceil(x + R)); px++) {
            const dx = px + 0.5 - x, dy = py + 0.5 - y, u = (dx * cs + dy * sn) / rx, v = (dy * cs - dx * sn) / ry, q = 1 - u * u - v * v;
            if (q <= 0) continue;
            const k = Math.sqrt(q), a = u / rx, b = v / ry, c = k / rz, l = Math.hypot(a, b, c);
            put(py * w + px, z + k * rz, (a * cs - b * sn) / l, (a * sn + b * cs) / l, c / l, mi, t);
          }
        }
      },
      ball(x, y, z, r, m, t) { S.egg(x, y, z, r, r, r, 0, m, t); },
      // Glied: verjüngt sich von a nach b; bandT(q) = Helligkeit entlang des Glieds
      cone(ax, ay, az, ra, bx, by, bz, rb, m, t = 1, bandT) {
        const len = Math.hypot(bx - ax, by - ay, bz - az), k = Math.max(1, Math.ceil(len / 0.7));
        for (let i = 0; i <= k; i++) { const q = i / k; S.ball(mix(ax, bx, q), mix(ay, by, q), mix(az, bz, q), mix(ra, rb, q), m, bandT ? t * bandT(q) : t); }
      },
      // Schild: gewölbte Scheibe, um tilt gegen die Blickrichtung gekippt (Kipprichtung ang)
      shield(x, y, z, r, ang, tilt, m, seed = 0) {
        x += ox; y += oy;
        const cs = Math.cos(ang), sn = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
        for (let py = Math.max(0, Math.floor(y - r)); py <= Math.min(h - 1, Math.ceil(y + r)); py++) {
          for (let px = Math.max(0, Math.floor(x - r)); px <= Math.min(w - 1, Math.ceil(x + r)); px++) {
            const dx = px + 0.5 - x, dy = py + 0.5 - y, u = (dx * cs + dy * sn) / ct / r, v = (dy * cs - dx * sn) / r, d = Math.hypot(u, v);
            if (d > 1) continue;
            const boss = d < 0.27, rim = d > 0.8, dome = boss ? 0.9 : rim ? 0.5 : 0.25, a = u * dome * ct + st, b = v * dome, c = ct, l = Math.hypot(a, b, c);
            const cross = Math.abs(u) < 0.13 || Math.abs(v) < 0.13, half = seed % 3 === 1 && u * v > 0, crack = seed % 4 === 2 && Math.abs(u * 0.6 + v - 0.22) < 0.07;
            put(py * w + px, z - u * r * st + (1 - d * d) * r * 0.25 + (boss ? 1.4 : rim ? 0.6 : 0), (a * cs - b * sn) / l, (a * sn + b * cs) / l, c / l,
              MI[boss || rim ? 'steel' : seed % 3 === 0 && cross ? 'hide' : m], crack ? 0.25 : half && !rim && !boss ? 1.7 : rim && Math.floor(Math.atan2(v, u) * 2.5) % 2 ? 0.8 : 1);
          }
        }
      },
      // Fläche z = f(x, y) (null = leer), geformt nach ihrer Steigung
      surface(f, m, t = 1) {
        for (let py = 0; py < h; py++) {
          for (let px = 0; px < w; px++) {
            const x = px + 0.5 - ox, y = py + 0.5 - oy, z = f(x, y);
            if (z === null) continue;
            const zx = f(x + 1, y), zy = f(x, y + 1), a = zx === null ? 0.5 : z - zx, b = zy === null ? 0.5 : z - zy, l = Math.hypot(a, b, 1);
            put(py * w + px, z, a / l, b / l, 1 / l, MI[m], t);
          }
        }
      },
      // ausstanzen: f(x, y) liefert die Tiefe des Lochs, null = unberührt
      carve(f, m) {
        for (let i = 0; i < n; i++) {
          const z = f(i % w + 0.5 - ox, Math.floor(i / w) + 0.5 - oy);
          if (z !== null && Z[i] > VOID) { Z[i] = z; N[i * 3] = 0; N[i * 3 + 1] = 0; N[i * 3 + 2] = 1; M[i] = MI[m]; T[i] = 1; }
        }
      },
      erase(f) { for (let i = 0; i < n; i++) if (f(i % w + 0.5 - ox, Math.floor(i / w) + 0.5 - oy)) Z[i] = VOID; },
      // Oberkante der Form an der Stelle x
      top(x) { const px = Math.round(x + ox); for (let y = 0; y < h; y++) if (Z[y * w + px] > VOID) return y - oy; return 0; },
      /* ausleuchten: big(x, y) = Licht der großen Form (Faktor), ember = Glut in den Fugen (zweites Bild).
         liefert { pic, veins } */
      light(o = {}) {
        const K = new Float32Array(n), E = o.ember ? new Float32Array(n) : null;
        const ring = [];
        for (const r of [2, 5, 9]) for (let a = 0; a < 8; a++) ring.push([Math.round(Math.cos(a * 0.785 + r) * r), Math.round(Math.sin(a * 0.785 + r) * r), r]);
        for (let i = 0; i < n; i++) {
          if (Z[i] <= VOID) { K[i] = -1; continue; }
          const px = i % w, py = (i - px) / w, z = Z[i];
          let oc = 0, near = 0;
          for (const [dx, dy, r] of ring) {
            const X = px + dx, Y = py + dy;
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const d = Z[Y * w + X] - z;
            if (d > 0) oc += Math.min(1, d / (r * 1.3));
          }
          for (const j of [px > 0 ? i - 1 : i, px < w - 1 ? i + 1 : i, py > 0 ? i - w : i, py < h - 1 ? i + w : i]) near = Math.max(near, Z[j] - z);
          const ao = clamp(1 - oc / 15, 0, 1);
          const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], kd = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
          let sh = 1;
          for (let s = 1.5; kd > 0 && s < 26; s += 1 + s * 0.12) {
            const X = Math.round(px + KEY[0] / 0.82 * s), Y = Math.round(py + KEY[1] / 0.82 * s);
            if (X < 0 || Y < 0 || X >= w || Y >= h) break;
            const over = Z[Y * w + X] - (z + s * KEY[2] / 0.82) - 0.8;
            if (over > 0) { sh = Math.min(sh, 1 - Math.min(1, over / 2.5) * 0.85); if (sh < 0.2) break; }
          }
          const fd = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]);
          const x = px + 0.5 - ox, y = py + 0.5 - oy;
          K[i] = clamp((0.1 + kd * sh * 0.86 + fd * 0.16) * (0.2 + 0.8 * ao) * T[i] * (near > 2.6 ? 0.45 : 1) * (o.big ? o.big(x, y) : 1), 0, 1);
          if (E) E[i] = o.ember(x, y) * (o.pit && M[i] === MI.dark ? 1 : clamp((M[i] === MI.gore ? 0.62 - ao : o.pit ? 0.4 - ao : -1) * 2, 0, 0.62));      // Glut nur in den Fugen, nicht auf den Leibern
        }
        // dunkle Kontur für alles, was frei vor dem Bild steht
        if (o.rim) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (Z[i] <= VOID && (Z[i - 1] > VOID || Z[i + 1] > VOID || Z[i - w] > VOID || Z[i + w] > VOID)) { K[i] = 0; M[i] = MI.dark; } }
        const at = (a) => (X, Y) => a[(Y >> 1) * w + (X >> 1)];
        const pic = H.makeLayer(w * 2, h * 2, (c) => {
          for (const m of new Set(M)) H.dither(c, 0, 0, w * 2, h * 2, (X, Y) => { const i = (Y >> 1) * w + (X >> 1); return K[i] < 0 || M[i] !== m ? null : K[i]; }, MAT[MATS[m]]);
          if (o.over) o.over(c);
        });
        const veins = E && H.makeLayer(w * 2, h * 2, (c) => H.dither(c, 0, 0, w * 2, h * 2, (X, Y) => { const v = at(E)(X, Y); return v > 0.04 ? v : null; }, EMBER), null);
        return { cv: pic.c, veins: veins && veins.c, ax: ox, ay: oy };
      },
    };
    return S;
  }

  /* ---------------- Die Gefallenen ---------------- */
  /* ein Leib: (x, y, z) = Hüfte, ang = Richtung zum Kopf, len = Länge. Nordmänner (Stahl, blaues Tuch), Stierlegion
     (Messing, rotes Tuch) und Geplünderte (nackt, zum Teil schon Gerippe) */
  function body(S, r, x, y, z, ang, len, o = {}) {
    const s = len / 27, ux = Math.cos(ang), uy = Math.sin(ang), at = (a, b, dz = 0) => [x + (ux * a - uy * b) * s, y + (uy * a + ux * b) * s, z + dz * s];
    const kind = o.kind ?? (o.bare && r() < o.bare ? 0.6 + r() * 0.4 : r()), north = kind < 0.32, legion = kind >= 0.32 && kind < 0.6, bones = kind > 0.9;
    const skin = o.skin || (bones ? 'bone' : r() < 0.45 ? 'pale' : 'flesh'), coat = o.coat || (north ? (r() < 0.5 ? 'blue' : 'hide') : legion ? (r() < 0.6 ? 'red' : 'brass') : skin);
    const legs = north ? 'hide' : legion ? 'red' : skin, t = o.t || 1, ribs = bones || (skin === 'pale' && coat === skin && r() < 0.6);
    const bow = (r() - 0.5) * 5, P = at(0, 0), C = at(8, bow, 1), W = (rr) => rr * s;
    S.cone(...P, W(2.5), ...C, W(3.5), coat, t, ribs ? (q) => (q > 0.35 && Math.floor(q * 13) % 2 ? 0.4 : 1) : legion && coat === 'brass' ? (q) => (Math.floor(q * 9) % 3 ? 1 : 0.45) : (q) => (Math.abs(q - 0.12) < 0.09 ? 0.45 : 1));
    // Beine
    for (const b of [-1, 1]) {
      const a = b * (1.4 + r() * 2.2), k = at(-6.5, a + (r() - 0.5) * 6, r() * 3), f = at(-11 - r() * 2.5, a * 1.6 + (r() - 0.5) * 8, r() * 2);
      S.cone(...at(-0.5, b * 1.4), W(1.95), ...k, W(1.5), legs, t); S.cone(...k, W(1.45), ...f, W(1), bones ? 'bone' : skin, t); S.ball(...f, W(1.45), bones ? 'bone' : 'hide', t * 0.8);
    }
    // Arme: einer hängt, einer greift
    for (const b of [-1, 1]) {
      const sh = at(8.6, bow + b * 3.2, 1), a = r() * 3.4 - 1.2, e = at(8.6 + Math.sin(a) * 5, bow + b * (3.4 + Math.cos(a) * 4.6), 1 + r() * 2.5), a2 = a + (r() - 0.4) * 2.2, h = at(8.6 + Math.sin(a) * 5 + Math.sin(a2) * 5, bow + b * (3.4 + Math.cos(a) * 4.6 + Math.cos(a2) * 4.4), 1 + r() * 3);
      S.cone(...sh, W(1.5), ...e, W(1.15), north || legion ? coat : skin, t); S.cone(...e, W(1.1), ...h, W(0.8), skin, t * 1.05); S.ball(...h, W(1.2), skin, t * 1.1);
      if (north || legion) S.ball(sh[0], sh[1], sh[2] + 0.5, W(2), legion ? 'brass' : 'steel', t);
    }
    // Haupt: Gesicht mit Augenhöhlen und offenem Mund, darüber Helm
    const h = at(13.6, bow * 1.25 + (r() - 0.5) * 2, 2), hr = W(2.75);
    S.cone(...C, W(1.5), ...h, W(1.4), skin, t * 0.8);
    S.ball(...h, hr, skin, t * 1.12);
    if (s > 0.62) {
      const face = r() < 0.5 ? ang : ang + (r() - 0.5) * 1.4, fx = Math.cos(face), fy = Math.sin(face);
      for (const b of [-1, 1]) S.ball(h[0] + (fx * 0.3 - fy * b * 1.15) * s, h[1] + (fy * 0.3 + fx * b * 1.15) * s, h[2] + hr * 0.75, W(0.75), 'dark');
      S.ball(h[0] - fx * 1.35 * s, h[1] - fy * 1.35 * s, h[2] + hr * 0.62, W(0.8), 'dark');
      if (north || legion) {
        S.egg(h[0] + fx * 1.5 * s, h[1] + fy * 1.5 * s, h[2] + 0.7 * s, W(2.1), W(3), W(2.9), face, legion ? 'brass' : 'steel', t);
        if (north && r() < 0.5) for (const b of [-1, 1]) S.cone(h[0] + (fx * 1.6 - fy * b * 2.6) * s, h[1] + (fy * 1.6 + fx * b * 2.6) * s, h[2], W(0.9), h[0] + (fx * 4.4 - fy * b * 3.8) * s, h[1] + (fy * 4.4 + fx * b * 3.8) * s, h[2] + 1, 0.4, 'bone', t);
        if (legion && r() < 0.6) S.cone(h[0] + fx * 3.4 * s, h[1] + fy * 3.4 * s, h[2] + 1.5, W(1.1), h[0] + fx * 5.6 * s, h[1] + fy * 5.6 * s, h[2], W(0.7), 'red', t * 1.2);
      }
    }
  }
  // Speer, Schwert oder Pfeil, der im Berg steckt: Wurzel (x, y, z), Richtung a
  function shaft(S, r, x, y, z, a, len, kind = 'spear') {
    const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len, e = (q) => [mix(x, X, q), mix(y, Y, q), z + 2];
    if (kind === 'sword') {
      S.cone(...e(0), 1.1, ...e(0.7), 1.1, 'steel', 1.1);
      const q = e(0.72), n = [-Math.sin(a) * 3.4, Math.cos(a) * 3.4];
      S.cone(q[0] - n[0], q[1] - n[1], q[2], 0.8, q[0] + n[0], q[1] + n[1], q[2], 0.8, 'brass'); S.cone(...e(0.75), 0.8, ...e(1), 0.8, 'hide'); S.ball(...e(1), 1.2, 'brass');
      return;
    }
    S.cone(...e(0), 0.75, ...e(1), 0.75, 'wood');
    if (kind === 'arrow') { S.cone(...e(0.75), 1.2, ...e(1), 1.4, 'bone'); return; }
    if (kind === 'axe') { const q = e(0.88); for (let i = 0; i <= 5; i++) { const w = 1.2 + i * 0.6, d = 0.8 + i * 0.95, nx = -Math.sin(a), ny = Math.cos(a); S.cone(q[0] + nx * d - Math.cos(a) * w, q[1] + ny * d - Math.sin(a) * w, q[2] + 1, 0.7, q[0] + nx * d + Math.cos(a) * w, q[1] + ny * d + Math.sin(a) * w, q[2] + 1, 0.7, 'steel', 0.8 + i * 0.1); } return; }
    if (kind === 'broken') { S.ball(...e(1), 1.1, 'bone'); return; }
    S.cone(...e(0.96), 1.7, X + Math.cos(a) * 6, Y + Math.sin(a) * 6, z + 2, 0.4, 'steel', 1.15);
  }

  /* ---------------- Große Form ---------------- */
  // Ellipsoide [x, y, z, rx, ry, rz]; f = Oberfläche, big = ihr Licht
  function mass(list) {
    const hit = (x, y) => {
      let z = null, e0 = null;
      for (const e of list) { const u = (x - e[0]) / e[3], v = (y - e[1]) / e[4], q = 1 - u * u - v * v; if (q > 0) { const k = e[2] + Math.sqrt(q) * e[5]; if (z === null || k > z) { z = k; e0 = [u / e[3], v / e[4], Math.sqrt(q) / e[5]]; } } }
      return [z, e0];
    };
    return {
      f: (x, y) => hit(x, y)[0],
      big(x, y) {
        const n = hit(x, y)[1];
        if (!n) return 1;
        const l = Math.hypot(...n), k = (n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2]) / l;
        return 0.4 + 0.92 * Math.max(0, k);
      },
    };
  }
  // die Fläche mit Leibern bedecken: Raster step, Richtung flow(x, y), Länge size(x, y); skip(x, y) = freihalten
  function cover(S, r, f, o) {
    const [x0, y0, x1, y1] = o.area;
    for (let gy = y0, row = 0; gy < y1; gy += o.step * 0.72, row++) {
      for (let gx = x0 + (row % 2) * o.step / 2; gx < x1; gx += o.step) {
        const x = gx + (r() - 0.5) * o.step * 0.7, y = gy + (r() - 0.5) * o.step * 0.6, z = f(x, y), q = [r(), r(), r()];
        if (z === null || (o.skip && o.skip(x, y))) continue;
        body(S, r, x, y, z - 1.5 + q[0] * 2.5, o.flow(x, y) + (q[1] - 0.5) * (o.wild ?? 1), o.size * (0.86 + q[2] * 0.3), { ...o.look });
      }
    }
  }
  const glut = (seed) => (x, y) => clamp((Math.sin(x * 0.11 + seed) * Math.sin(y * 0.13 + seed * 2.1) + Math.sin(x * 0.05 - y * 0.07 + seed) * 0.8 + 0.7) * 0.9, 0, 1);

  /* ---------------- Teile ---------------- */
  const TORSO = [[0, 6, -34, 146, 74, 34], [0, -6, -22, 96, 78, 34], [-92, -44, -14, 50, 44, 30], [92, -44, -14, 50, 44, 30], [-128, 0, -14, 30, 40, 20], [128, 0, -14, 30, 40, 20], [-34, -14, -6, 40, 36, 20], [34, -14, -6, 40, 36, 20]];
  const HEAD = [[0, -72, 0, 47, 42, 34], [0, -46, 2, 38, 34, 30]];
  const MAW = [0, -59];                                         // Mitte des Mauls (Bildmaß zum Haupt)
  const mawR = (k) => [25 + k * 3, 14 + k * 17];
  // Augen: [x, y, Größe, zum Haupt?]
  const EYES = [[-25, -92, 2, 1], [25, -92, 2, 1], [0, -103, 1, 1], [-58, -58, 1, 0], [58, -58, 1, 0], [-39, -20, 0, 0], [41, -22, 0, 0]];
  const SIDE_MAWS = [[-70, -30], [72, -33]];
  // Glutlöcher: je verbranntem Kadaver klafft eines mehr
  const HOLES = [[-75, -58], [62, -46], [-30, -8], [91, -22], [-100, -36], [84, -72], [-56, -40], [104, -52],
    [4, -10], [-88, -76], [48, -12], [-86, -14], [28, -6], [-121, -20], [121, -18], [-46, -74], [-112, -60], [66, -8]];

  function eyeSocket(S, x, y, z, r) {
    S.carve((X, Y) => (((X - x) / (r * 1.3)) ** 2 + ((Y - y) / r) ** 2 < 1 ? z - 9 : null), 'dark');
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; S.ball(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.12, z, r * 0.34, 'bone', 0.72 + (i % 3) * 0.12); }
  }
  function teeth(S, r, x, y, z, rx, ry, len, n, blades) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + 0.1, ca = Math.cos(a), sa = Math.sin(a);
      const l = len * (0.7 + r() * 0.5) * (0.5 + 0.5 * Math.abs(sa)), bx = x + ca * rx, by = y + sa * ry, steel = blades && i % 4 === 1;
      S.cone(bx, by, z, steel ? 1.3 : 2.1, bx - ca * l * 0.75, by - sa * l, z + 2.5, 0.35, steel ? 'steel' : 'bone', steel ? 1.05 : 0.95 + r() * 0.2);
    }
  }
  function bakeTorso() {
    const r = mulberry32(4711), S = sculpt(324, 142, 162, 134), F = mass(TORSO);
    S.surface((x, y) => { const z = F.f(x, y); return z === null ? null : z - 5; }, 'gore', 0.5);
    // Strom der Leiber: von den Flanken aufwärts zum Maul
    const flow = (x, y) => Math.atan2(MAW[1] + 14 - y, -x) + (x < 0 ? 0.5 : -0.5) * Math.exp(-Math.abs(x) / 60);
    const eye = (x, y) => EYES.some((e) => !e[3] && Math.hypot(x - e[0], y - e[1]) < 8) || SIDE_MAWS.some((e) => Math.hypot(x - e[0], y - e[1]) < 11);
    cover(S, r, F.f, { area: [-158, -92, 160, 12], step: 16, size: 32, flow, wild: 1.3, skip: eye, look: { bare: 0.4 } });
    for (const [x, y, rr, a, q, m, s] of [[-104, -66, 9, 2.4, 0.5, 'red', 0], [-84, -8, 10, 1.2, 0.35, 'blue', 1], [-52, -58, 8, 2, 0.5, 'hide', 3], [-20, -2, 9, 1.6, 0.45, 'red', 2], [18, -24, 7, 0.4, 0.4, 'blue', 3], [54, -30, 8, 0.6, 0.45, 'red', 1], [96, -8, 10, 1, 0.4, 'blue', 0], [106, -64, 9, 0.3, 0.55, 'red', 3], [80, -82, 8, -0.6, 0.6, 'hide', 2], [-128, -26, 8, 2.7, 0.6, 'blue', 6], [130, -24, 8, 0.4, 0.6, 'red', 4], [-60, -84, 7, -2, 0.6, 'red', 6]]) S.shield(x, y, F.f(x, y) + 3, rr, a, q, m, s);
    for (const [x, y, a, l, k] of [[-70, -44, -2.3, 30, 'sword'], [-36, -26, -2, 24, 'broken'], [40, -40, -1, 26, 'axe'], [74, -20, -0.7, 26, 'spear'], [108, -30, -0.4, 24, 'arrow'], [100, -46, -0.9, 20, 'arrow'], [-114, -10, -2.6, 28, 'spear'], [-12, -14, -1.3, 20, 'arrow'], [88, -52, -0.6, 18, 'arrow'], [-96, -30, -2.8, 18, 'arrow'], [24, -8, -0.8, 24, 'sword']]) shaft(S, r, x, y, F.f(x, y) + 1, a, l, k);
    // Lanzenwald auf den Schultern
    for (let i = 0; i < 16; i++) {
      const sd = i % 2 ? 1 : -1, x = sd * (56 + r() * 74), y = S.top(x) + 8, a = -Math.PI / 2 + sd * (0.12 + Math.abs(x) * 0.004) + (r() - 0.5) * 0.5;
      shaft(S, r, x, y, -20, a, 20 + r() * 16, ['spear', 'spear', 'broken', 'axe', 'spear', 'arrow'][i % 6]);
    }
    for (const [x, y, s] of EYES.filter((e) => !e[3])) eyeSocket(S, x, y, F.f(x, y) + 2, 3 + s * 1.2);
    return S.light({ big: (x, y) => F.big(x, y) * clamp(1.05 - Math.max(0, y + 26) / 70, 0.55, 1) * (0.5 + 0.5 * clamp((Math.hypot(x / 52, (y + 66) / 50) - 0.86) * 4, 0, 1)), ember: glut(1.3) });
  }
  function bakeHead(k) {
    const r = mulberry32(815), S = sculpt(190, 140, 95, 138), [rx, ry] = mawR(k), jaw = k * 9;
    const F = mass([HEAD[0], [HEAD[1][0], HEAD[1][1] + jaw * 0.6, HEAD[1][2], HEAD[1][3], HEAD[1][4] + jaw * 0.4, HEAD[1][5]]]);
    // Kranz aus Lanzen hinter dem Haupt
    for (let i = 0; i < 19; i++) {
      const a = -Math.PI / 2 + (i - 9) * 0.155 + (r() - 0.5) * 0.08, l = 54 + r() * 12 + Math.abs(i - 9) * 2.4 - (i % 2) * 7;
      shaft(S, r, Math.cos(a) * 20, -72 + Math.sin(a) * 12, -30, a, Math.min(l, a > -2.2 && a < -0.94 ? 47 + (i % 3) * 2 : 74), ['spear', 'broken', 'spear', 'axe', 'spear'][i % 5]);
    }
    // die Stoßzähne einer Kriegsbestie als Hörner
    for (const sd of [-1, 1]) {
      const P = [[30, -92, 4, 7], [52, -98, 0, 6.2], [70, -108, -3, 4.8], [80, -121, -4, 3], [82, -132, -4, 0.8]], n = sd < 0 ? 3 : 4;      // links abgebrochen
      for (let i = 0; i < n; i++) S.cone(sd * P[i][0], P[i][1], P[i][2], P[i][3], sd * P[i + 1][0], P[i + 1][1], P[i + 1][2], P[i + 1][3], 'bone', 1, (q) => (Math.floor(q * 7) % 3 ? 1 : 0.8) * (i ? 1 : 0.6 + q * 0.4));
      for (const q of [36, 44]) S.cone(sd * q, -101, 3, 1.6, sd * (q + 1), -88, 9, 1.6, 'hide');      // Riemen
    }
    S.surface((x, y) => { const z = F.f(x, y); return z === null ? null : z - 5; }, 'gore', 0.5);
    const e = (x, y) => Math.hypot((x - MAW[0]) / rx, (y - MAW[1] - jaw * 0.4) / ry), my = MAW[1] + jaw * 0.4;
    const nearEye = (x, y) => EYES.some((q) => q[3] && Math.hypot((x - q[0]) * 0.8, y - q[1]) < 5 + q[2] * 3);
    // Leiber schrauben sich um das Maul
    cover(S, r, F.f, { area: [-50, -114, 52, -8], step: 12.5, size: 24, wild: 0.6, look: { bare: 0.75, t: 1.05 }, flow: (x, y) => Math.atan2((y - my) / ry, x / rx) + 1.35, skip: (x, y) => e(x, y) < 1.02 || nearEye(x, y) });
    // Lippen: ein Ring aus Rümpfen
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = Math.cos(a) * rx * 1.08, y = my + Math.sin(a) * ry * 1.1, z = F.f(x, y); if (z !== null) S.egg(x, y, z, 4.6 + r() * 2, 2.4, 3.2, a + 1.57 + (r() - 0.5) * 0.5, i % 4 ? 'gore' : 'flesh', i % 4 ? 1.15 : 0.8); }
    S.carve((x, y) => { const d = e(x, y); return d < 1 ? 14 - (1 - d) * 34 : null; }, 'dark');
    const tz = 30;
    teeth(S, r, MAW[0], my, tz - 9, rx * 0.72, ry * 0.7, 5 + k * 4, 14, false);
    teeth(S, r, MAW[0], my, tz, rx * 1.02, ry * 1.02, 8 + k * 6, 17, true);
    // Brauen: zwei Leiber, die sich über die Augen neigen; Augenhöhlen
    for (const [x, y, s, hd] of EYES) if (hd) eyeSocket(S, x, y, F.f(x, y) + 2, 3 + s * 1.6);
    for (const sd of [-1, 1]) {
      S.cone(sd * 9, -92, 38, 3, sd * 24, -101, 32, 3.8, 'steel', 1.05, (q) => (Math.floor(q * 6) % 2 ? 1 : 0.65)); S.cone(sd * 24, -101, 32, 3.8, sd * 38, -100, 22, 2.4, 'steel', 0.95, (q) => (Math.floor(q * 6) % 2 ? 1 : 0.65));
      S.shield(sd * 40, -74, F.f(sd * 40, -74) + 3, 8, sd > 0 ? 0.2 : 2.9, 0.7, sd > 0 ? 'red' : 'blue', 1);
    }
    S.shield(-13, -108, F.f(-13, -106) + 3, 6, -1.8, 0.7, 'hide', 3);
    shaft(S, r, 14, -104, 26, -0.7, 20, 'arrow'); shaft(S, r, 33, -84, 26, -0.35, 22, 'arrow'); shaft(S, r, -30, -106, 22, -2.2, 22, 'sword');
    const o = S.light({ big: F.big, ember: glut(2.6) });
    // Schlund: Glut am Grund, je weiter offen, desto heller
    if (k > 0) {
      const throat = H.makeLayer(S.w * 2, S.h * 2, (c) => H.dither(c, 0, 0, S.w * 2, S.h * 2, (X, Y) => { const x = X / 2 - S.ox, y = Y / 2 - S.oy, d = Math.hypot(x / (rx * 0.62), (y - my - ry * 0.16) / (ry * 0.56)); return d < 1 ? (1 - d) * (0.5 + k * 0.7) : null; }, EMBER), null);
      const c = o.cv.getContext('2d');
      c.drawImage(throat.c, 0, 0);
    }
    return o;
  }
  // Seitenmaul, geschlossen und aufgerissen
  function bakeSideMaw(k) {
    const r = mulberry32(66), S = sculpt(36, 34, 18, 17), rx = 8.5 + k, ry = 4 + k * 5;
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; S.egg(Math.cos(a) * rx * 1.25, Math.sin(a) * ry * 1.35, 2, 4.4, 2.9, 3.4, a + 1.57, i % 3 ? 'gore' : 'pale', 0.95); }
    S.erase((x, y) => Math.hypot(x / (rx * 1.75), y / (ry * 1.9)) > 1);
    S.carve((x, y) => (Math.hypot(x / rx, y / ry) < 1 ? -8 : null), 'dark');
    teeth(S, r, 0, 0, 3, rx, ry, 4 + k * 2, 11, false);
    return S.light();
  }
  // Klumpen aus Leibern: Glieder des Arms (i = Spielart)
  function bakeClump(i) {
    const r = mulberry32(300 + i), S = sculpt(56, 56, 28, 28), F = mass([[0, 0, 0, 15.5, 15.5, 14]]);
    S.surface((x, y) => { const z = F.f(x, y); return z === null ? null : z - 4; }, 'gore', 0.5);
    cover(S, r, F.f, { area: [-12, -11, 13, 14], step: 10, size: 24, wild: 1.6, flow: () => 1.2 + i * 1.1, look: { bare: 0.5 } });
    if (i % 2) S.shield(4 - i, 2, 15, 7.5, i, 0.4, i === 1 ? 'red' : 'blue', i);
    else shaft(S, r, -2, 0, 12, -2 + i * 0.7, 24, i === 2 ? 'spear' : 'arrow');
    S.erase((x, y) => Math.hypot(x, y) > 23);
    return S.light({ big: F.big, ember: glut(i), rim: true });
  }
  // Hand (side = −1 links, 1 rechts): claw greift, hold mit einem Gefallenen, fist geballt, grip = Finger über dem Horizont
  // Finger: ein dunkler Strang, auf dem ein Gefallener kopfüber hängt; die Klaue ist ein Zahn der Kriegsbestie
  function finger(S, P, r, tip) {
    for (let i = 0; i < P.length - 1; i++) S.cone(...P[i], ...P[i + 1], 'flesh', 0.5);
    const a = P[0], b = P[P.length - 1], p = P[P.length - 2], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    body(S, r, mix(a[0], b[0], 0.42), mix(a[1], b[1], 0.42), Math.max(...P.map((q) => q[2] + q[3])) - 1.5, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.max(18, len * 1.25), { bare: 0.7 });
    S.cone(b[0], b[1], b[2] + 1, b[3] * 0.72, b[0] + (b[0] - p[0]) / l * tip, b[1] + (b[1] - p[1]) / l * tip, b[2] + 1, 0.3, 'bone');
  }
  function bakeHand(kind, side) {
    const r = mulberry32(90), S = sculpt(76, 70, 38, 32), sx = (x) => x * side;
    if (kind === 'grip') {
      for (let i = 0; i < 4; i++) { const x = -19 + i * 12.5; finger(S, [[sx(x * 0.8), -4, -2, 6], [sx(x), -9, 5, 5.6], [sx(x * 1.08), 3, 10, 4.6], [sx(x * 1.1), 12, 11, 3.4]], r, 6); }
      body(S, r, sx(-6), -9, 7, side > 0 ? 0.2 : 2.9, 24, { bare: 1 }); S.shield(sx(15), -9, 12, 6, 0.6, 0.45, 'red', 0);
      S.erase((x, y) => y < -17);
      return S.light({ rim: true });
    }
    const F = mass([[0, -3, 0, 17, 15, 13]]);
    S.surface((x, y) => { const z = F.f(x, y); return z === null ? null : z - 4; }, 'gore', 0.5);
    if (kind === 'hold') body(S, r, sx(-2), 15, 6, side > 0 ? 0.35 : 2.8, 30, { kind: 0.7, skin: 'pale' });
    if (kind === 'fist') {
      for (let i = 0; i < 4; i++) { const x = -14 + i * 9.4; finger(S, [[sx(x), -6, 10, 5.4], [sx(x * 1.04), 7, 13, 5.6], [sx(x * 0.94), 14, 7, 4.6]], r, 2); }
      finger(S, [[sx(-17), -3, 6, 5], [sx(-11), 8, 17, 4.4], [sx(2), 10, 19, 3.6]], r, 4);
    } else {
      const w = kind === 'hold' ? 0.8 : 1.15;
      for (let i = 0; i < 4; i++) { const x = -13 + i * 9, k = (i - 1.5) * 4.6 * w; finger(S, [[sx(x), 3, 7, 5.4], [sx(x + k), 14 - Math.abs(k) * 0.4, 11, 4.6], [sx(x + k * 1.1), 24 - Math.abs(k) * 0.5, 13, 3.6]], r, 8); }
      finger(S, [[sx(-14), -4, 8, 5.4], [sx(-24), 4, 12, 4.4], [sx(-24), 14, 15, 3.4]], r, 7);
    }
    cover(S, r, F.f, { area: [-12, -14, 13, 2], step: 11, size: 21, wild: 1.4, flow: () => 1.57 + side * 0.5 });
    S.shield(sx(8), -7, 15, 6.5, 0.6, 0.4, side > 0 ? 'red' : 'blue', 1);
    shaft(S, r, sx(-8), -12, 4, -1.57 - side * 0.35, 18, 'spear'); shaft(S, r, sx(9), -12, 2, -1.57 + side * 0.3, 14, 'broken');
    return S.light({ ember: glut(5) });
  }
  // die Faust aus der Tiefe, von vorn gesehen (Fußpunkt unten in der Mitte)
  function bakeFist() {
    const r = mulberry32(77), S = sculpt(108, 104, 54, 102), F = mass([[0, -46, 0, 41, 34, 30], [-29, -21, 12, 13, 21, 18], [-10, -20, 16, 13, 21, 20], [10, -20, 16, 13, 21, 20], [29, -22, 12, 13, 21, 18]]);
    S.surface((x, y) => { const z = F.f(x, y); return z === null ? null : z - 5; }, 'gore', 0.5);
    cover(S, r, F.f, { area: [-44, -80, 46, -34], step: 13, size: 30, wild: 1.8, flow: (x) => 1.57 + x * 0.02 });
    cover(S, r, F.f, { area: [-38, -30, 40, -4], step: 13, size: 24, wild: 0.6, flow: () => 1.57 });
    for (const [x, m, s] of [[-29, 'blue', 1], [-10, 'red', 0], [10, 'hide', 2], [29, 'red', 3]]) S.shield(x, -27, 38, 9, 1.57, 0.35, m, s);      // Schilde als Knöchel
    finger(S, [[-40, -44, 18, 9], [-24, -36, 34, 8.4], [-2, -42, 40, 7]], r, 9);
    for (const [x, y, a, l, k] of [[-22, -70, -2.1, 26, 'spear'], [16, -74, -1.3, 26, 'broken'], [30, -58, -0.6, 22, 'sword'], [2, -66, -1.7, 24, 'arrow'], [24, -46, -0.4, 22, 'arrow']]) shaft(S, r, x, y, F.f(x, y) || 10, a, l, k);
    S.erase((x, y) => y > 0);
    return S.light({ big: F.big, rim: true });
  }
  // Glutloch: verkohlte Leiber um einen glühenden Krater (Glut im zweiten Bild)
  function bakeHole(i) {
    const r = mulberry32(500 + i), S = sculpt(34, 28, 17, 14), F = mass([[0, 0, 0, 13.5, 10, 5]]), wob = (x, y) => Math.hypot(x / 13.5, y / 10.5) + Math.sin(Math.atan2(y, x) * 5 + i * 2) * 0.1;
    S.surface((x, y) => (wob(x, y) < 1 ? 0 : null), 'char');
    for (let q = 0; q < 6; q++) { const a = q + i; body(S, r, Math.cos(a) * 8, Math.sin(a) * 6, 1, a + 1.7, 17, { skin: 'char', coat: 'char', kind: 0.95 }); }
    S.erase((x, y) => wob(x, y) > 1.05);
    S.carve((x, y) => (wob(x, y) < 0.52 ? -7 + wob(x, y) * 6 : null), 'dark');
    for (let q = 0; q < 4; q++) S.cone(-6 + q * 4, -5, 2, 0.9, -7 + q * 4.6, 5, 1, 0.7, 'char', 1.6);      // Rippen vor der Glut
    return S.light({ ember: (x, y) => clamp(1.05 - wob(x, y) * 1.4, 0, 1), pit: true });
  }
  // greifende Arme, die aus dem Berg ragen: vier Bilder je Seite
  function bakeReach(i, side) {
    const S = sculpt(24, 26, 12, 23), a = [0, 0.35, 0.6, 0.3][i], x1 = side * (1 + a * 5), y1 = -8, x2 = side * (3 - a * 8), y2 = -15 - a * 2, m = side > 0 ? 'flesh' : 'pale';
    S.cone(0, 0, 0, 2.3, x1, y1, 2, 1.8, m); S.cone(x1, y1, 2, 1.7, x2, y2, 4, 1.2, m, 1.1); S.ball(x2, y2, 4, 1.7, m, 1.1);
    for (let f = -1; f <= 1; f++) S.cone(x2, y2, 5, 0.8, x2 + f * 2.6 + (i === 2 ? -side : 0), y2 - 4 + Math.abs(f), 5, 0.5, m, 1.2);
    return S.light();
  }
  // Wall aus Toten am Horizont: verdeckt die Kante, an der der Leib hinter der Ebene verschwindet
  function bakeFoot() {
    const r = mulberry32(29), S = sculpt(400, 40, 200, 18), top = (x) => -5 + Math.sin(x * 0.05) * 2.5 + Math.sin(x * 0.13 + 1) * 1.6 + Math.abs(x) * 0.028, f = (x, y) => (y < top(x) || y > 14 ? null : (y - top(x)) * 1.3);
    S.surface((x, y) => { const z = f(x, y); return z === null ? null : z - 2; }, 'mud');
    for (let i = 0; i < 74; i++) { const x = -190 + i * 5.2 + (r() - 0.5) * 5, y = top(x) + 2 + r() * 9, z = f(x, y); if (z !== null) body(S, r, x, y, z, (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.7, 17 + y * 0.35); }
    for (let i = 0; i < 9; i++) { const x = -176 + i * 44 + r() * 14; if (i % 2) S.shield(x, top(x) + 5, 9, 5.5, 1.57, 0.7, i % 4 === 1 ? 'red' : 'blue', i); shaft(S, r, x + 9, top(x) + 3, 2, -1.57 + (r() - 0.5) * 0.9, 9 + r() * 8, i % 3 ? 'spear' : 'broken'); }
    const edge = (x) => 9 + Math.sin(x * 0.21) * 2 + Math.sin(x * 0.57 + 2) * 1.6 - Math.max(0, Math.abs(x) - 140) * 0.18;
    S.erase((x, y) => y > edge(x) || Math.abs(x) > 194);
    return S.light({ big: (x, y) => clamp(1.1 - (y + 4) * 0.045, 0.4, 1) });
  }
  // Scheiterhaufen: Lagen über Kreuz, Pfahl mit Schädel; hot = verkohlt und voller Glut
  function bakePyre(hot) {
    const r = mulberry32(13), S = sculpt(60, 72, 30, 68), W = hot ? 'char' : 'wood';
    S.cone(0, 0, -6, 2.2, 0, -52, -6, 1.7, W, 1, (q) => (Math.floor(q * 23) % 5 ? 1 : 0.6)); S.cone(-9, -42, -4, 1.5, 9, -44, -4, 1.4, W);
    S.ball(0, -52, -2, 4.4, hot ? 'char' : 'bone', 1.1); S.egg(0, -48.4, -1, 2.6, 2.2, 3, 0, hot ? 'char' : 'bone');
    for (const b of [-1, 1]) S.ball(b * 1.7, -52, 2, 1.15, 'dark');
    if (!hot) { S.shield(-9, -36, 0, 4.6, 0, 0.3, 'red', 1); S.cone(9, -44, -3, 0.6, 10, -35, -2, 0.6, 'hide'); S.ball(10, -33, -1, 2.6, 'steel'); }
    for (let l = 0; l < 4; l++) {
      const y = -4 - l * 6.2, hw = 17 - l * 2.7;
      if (l % 2) for (let i = 0; i < 5 - (l >> 1); i++) { const x = -hw + 2 + i * (hw * 2 - 4) / (4 - (l >> 1)); S.cone(x, y, -4, 3.2, x + 0.6, y + 0.8, 9, 3.2, W, 0.8); S.egg(x + 0.6, y + 0.9, 11.4, 2.6, 2.6, 1, 0, hot ? 'char' : 'hide', 1.25); S.ball(x + 0.6, y + 0.9, 12.2, 0.8, W, 0.6); }
      else for (const z of [2, 7]) S.cone(-hw - r() * 2.5, y + (r() - 0.5) * 1.5, z, 3.1, hw + r() * 2.5, y + (r() - 0.5) * 1.5, z, 2.7, W, 1, (q) => (Math.floor(q * 17) % 6 ? 1 : 0.62));
    }
    body(S, r, -4, -26, 4, 0.25, 21, hot ? { skin: 'char', coat: 'char', kind: 0.95 } : { kind: 0.7 });
    for (const [x, a] of [[-19, -1.15], [19, -2]]) S.cone(x, 0, 6, 1.6, x + Math.cos(a) * 26, Math.sin(a) * 26, 8, 1.2, W);
    S.erase((x, y) => y > 0);
    return S.light({ ember: hot ? (x, y) => clamp(1.5 + y / 34, 0, 1) * 1.7 : null, pit: true, rim: true });
  }

  /* ---------------- Vorrat ---------------- */
  const pics = {}, BAKE = { torso: bakeTorso, foot: bakeFoot, fist: bakeFist, pyre: () => bakePyre(false), pyreHot: () => bakePyre(true) };
  for (let i = 0; i < 4; i++) BAKE['head' + i] = () => bakeHead(i / 3);
  for (let i = 0; i < 5; i++) BAKE['clump' + i] = () => bakeClump(i);
  for (let i = 0; i < 3; i++) BAKE['hole' + i] = () => bakeHole(i);
  for (let i = 0; i < 2; i++) BAKE['maw' + i] = () => bakeSideMaw(i);
  for (const s of [-1, 1]) {
    for (const k of ['claw', 'hold', 'fist', 'grip']) BAKE[k + s] = () => bakeHand(k, s);
    for (let i = 0; i < 4; i++) BAKE['reach' + i + s] = () => bakeReach(i, s);
  }
  const names = Object.keys(BAKE);
  const pic = (k) => pics[k] || (pics[k] = BAKE[k]());
  const warm = () => { const k = names.find((q) => !pics[q]); if (k) pic(k); return !!k; };
  // Bild setzen: (x, y) = Bezugspunkt in Einheiten
  const set = (c, p, x, y, cv = p.cv) => c.drawImage(cv, snap(x) - p.ax * 2, snap(y) - p.ay * 2, cv.width * 2, cv.height * 2);

  /* ---------------- Haltung ---------------- */
  // so tief steckt der Berg noch hinter dem Horizont (Auftritt) bzw. sackt er zusammen (Todeskampf)
  const sink = (b) => (b.mode === 'intro' ? (1 - easeOut(clamp((b.introK - 0.25) / 0.6, 0, 1))) * 290 : 0) + (b.dead ? b.dieT * b.dieT * 22 : 0);
  const openOf = (b) => clamp(clamp((b.roar || 0) * 1.6, 0, 1) + (b.act === 'throw' ? 0.6 : b.act === 'reach' ? 0.35 : b.act === 'fistWind' ? 0.45 : 0) + (b.dead ? 0.7 : 0), 0, 1);
  // das Haupt atmet, reckt sich beim Brüllen und fällt im Tod vornüber
  const headDy = (b, t) => (b.dead ? Math.min(26, b.dieT * 14) : snap(Math.sin(t * 1.1) * 2.4) - 4 * clamp((b.roar || 0) * 1.6, 0, 1) + (b.act === 'fistWind' ? 4 : 0));
  const armRest = (b, side, t) => [b.x + shakeOf(b) + side * ULG_POSE.rest[0], G - ULG.base + ULG_POSE.rest[1] + sink(b) + Math.sin(t * 1.3) * 4];
  const nearRest = (b) => b.handY === undefined || b.handY > G - ULG.base - 26;

  // Arm: Klumpen von der Schulter über den Ellbogen zur Hand (glow = Glut in den Fugen)
  function arm(c, b, side, hx, hy, veins, hand) {
    const B = G - ULG.base + sink(b), sx = b.x + shakeOf(b) + side * 190, sy = B - 128, ex = (sx + hx) / 2 + side * 40, ey = (sy + hy) / 2 - 30, n = 8;
    for (let i = 0; i <= n; i++) {
      const q = i / n, u = 1 - q, x = u * u * sx + 2 * u * q * ex + q * q * hx, y = u * u * sy + 2 * u * q * ey + q * q * hy, p = pic('clump' + (i * 3 + (side > 0 ? 1 : 0)) % 5);
      if (i === n && !hand) break;
      set(c, p, x, y);
      if (veins) { c.globalAlpha = veins; set(c, p, x, y, p.veins); c.globalAlpha = 1; }
    }
    if (hand) set(c, pic(hand + side), hx, hy);
  }
  // zerfetztes Feldzeichen auf der Schulter: Tuch in Spalten, vom Wind bewegt
  function banner(c, x, y, hgt, w, cols, t, dir) {
    box(c, x - 2, y - hgt, 4, hgt + 12, '#1a0e0a'); box(c, x - 2, y - hgt, 2, hgt + 12, '#5a3a24');
    for (let i = 0; i < w; i += 2) {
      const q = i / w, wv = Math.sin(t * 3 - q * 5 + x) * q * 6, len = 34 - ((i * 7) % 11) * q - q * 8;
      for (const [a, z, k] of [[0, 1, wv > Math.sin(t * 3 - (q + 0.1) * 5 + x) * q * 6 ? 1 : 0], [0.12, 0.2, 2]]) box(c, x + dir * (i + 2) - (dir < 0 ? 2 : 0), snap(y - hgt + 4 + wv + len * a + q * 5), 2, snap(len * z), cols[k]);
    }
  }

  // Augen: glühende Schlitze; die kleinen blinzeln
  function eyes(c, cx, B, hy, t, side, rage, headOnly) {
    EYES.forEach(([ex, ey, s, hd], i) => {
      if (headOnly && !hd) return;
      if (i > 1 && (t * 0.7 + i * 1.9) % 3.4 < 0.16) return;
      const x = snap(cx + ex * 2), y = snap(B + ey * 2 + (hd ? hy : 0)), w = [4, 6, 12][s], hot = rage ? '#ffd860' : '#ff8a2c';
      if (s > 1) {      // die großen: schräge Schlitze, innen tiefer
        const d = ex < 0 ? 1 : -1;
        for (let j = -5; j <= 5; j++) {
          const X = x + j * 2, Y = y + snap(d * j * 0.75), a = Math.abs(j), hh = a > 4 ? 2 : a > 2 ? 4 : 8;
          box(c, X, Y - hh / 2 - 2, 2, hh + 4, '#b8380c'); box(c, X, Y - hh / 2, 2, hh, a > 3 ? '#ff7a20' : hot); if (a < 3 && hh > 4) box(c, X, Y - 2, 2, 4, '#fff2b0');
        }
        box(c, x + side * 2, y - 4, 2, 8, '#4a0c04');
        return;
      }
      box(c, x - w, y - 2, w * 2, 4, rage ? '#ff7a20' : '#c8400e');
      box(c, x - w + 2, y - 2, w * 2 - 4, 4, hot);
      if (s) { box(c, x - w / 2, y - 2, w, 4, '#fff2b0'); box(c, x - 2 + side * 2, y - 2, 2, 4, '#4a0c04'); }
    });
  }

  /* ---------------- Leib (wird in js/render.js je Bild gebacken: Treffer-Blitz, Kontur) ---------------- */
  function drawBody(c, b, t) {
    const cx = b.x + shakeOf(b), B = G - ULG.base + sink(b), side = b.side || 1, alive = !b.dead, rage = b.phase > 0 && alive;
    const beat = rage ? Math.round((0.62 + 0.38 * Math.sin(t * 5)) * 4) / 4 : b.dead ? clamp(1 - b.dieT / 1.5, 0, 1) : 0;
    c.imageSmoothingEnabled = false;
    // der ruhende Arm stützt sich hinten auf den Horizont
    const rest = armRest(b, -side, t);
    arm(c, b, -side, rest[0], rest[1], beat);
    const T = pic('torso');
    banner(c, cx - 176, B - 172, 62, 40, ['#481210', '#6a2016', '#8e5a32'], t, -1);
    banner(c, cx + 182, B - 168, 66, 40, ['#1a2634', '#2e4252', '#6e7a74'], t + 2, 1);
    set(c, T, cx, B);
    if (beat) { c.globalAlpha = beat; set(c, T, cx, B, T.veins); c.globalAlpha = 1; }
    // greifende Arme
    for (const [i, x, y, s] of [[0, -118, -44, 1], [1, -46, -34, -1], [2, 108, -42, -1], [3, 52, -4, 1], [4, -64, -8, 1], [5, 84, -84, -1], [6, 20, -8, -1]]) {
      const q = Math.floor(t * (rage ? 7 : 3.4) + i * 1.7) % 6, f = b.dead ? 0 : q < 4 ? q : 6 - q;
      set(c, pic('reach' + f + s), cx + x * 2, B + y * 2 + 12);
    }
    const open = openOf(b), hy = headDy(b, t);
    for (const [x, y] of SIDE_MAWS) set(c, pic('maw' + (open > 0.4 ? 1 : 0)), cx + x * 2, B + y * 2);
    // Glutlöcher: verkohlte Krater
    const nh = Math.min(HOLES.length, b.burned || 0);
    for (let i = 0; i < nh; i++) {
      const p = pic('hole' + i % 3), x = cx + HOLES[i][0] * 2, y = B + HOLES[i][1] * 2;
      set(c, p, x, y);
      if (alive) { c.globalAlpha = Math.round((0.72 + 0.28 * Math.sin(t * 7 + i * 2.1)) * 4) / 4; set(c, p, x, y, p.veins); c.globalAlpha = 1; }
    }
    const P = pic('head' + Math.round(open * 3));
    set(c, P, cx, B + hy);
    if (beat) { c.globalAlpha = beat; set(c, P, cx, B + hy, P.veins); c.globalAlpha = 1; }
    if (alive) eyes(c, cx, B, hy, t, side, rage);
    // der handelnde Arm vor dem Berg; im Faustschlag zeichnet die Gefahr die Faust selbst
    const h = b.handX === undefined ? armRest(b, side, t) : [b.handX + shakeOf(b), b.handY + sink(b)];
    const act = b.act === 'fist' ? null : nearRest(b) ? null : b.act === 'fistWind' ? 'fist' : b.act === 'reach' && b.at < 0.5 ? 'hold' : 'claw';
    arm(c, b, side, h[0], h[1], beat, act);
  }

  // über der Ebene, ungebacken: der Wall am Horizont, die aufgestützten Hände, Glühen; k = Blende der Ebene
  function deepOver(c, b, t, k = 1) {
    const s = sink(b), B = G - ULG.base + s, cx = b.x + shakeOf(b), hor = G - ULG.base - 22, p2 = b.phase > 0;
    c.save();
    c.imageSmoothingEnabled = false; c.globalAlpha = qa(k);
    set(c, pic('foot'), b.x, G - ULG.base - 14);
    // im Auftritt greifen zuerst die Hände über den Horizont
    const up = b.mode === 'intro' ? clamp((b.introK - 0.14) / 0.12, 0, 1) : b.dead ? clamp(1 - (b.dieT - 0.7) / 0.6, 0, 1) : 1;
    if (up > 0) for (const sd of [-1, 1]) {
      const act = sd === (b.side || 1);
      if (act && (!nearRest(b) || b.act === 'fist')) continue;
      set(c, pic('grip' + sd), b.x + sd * ULG_POSE.rest[0], hor + 6 + (1 - up) * 40 + snap(Math.sin(t * 1.3 + sd) * 1.2));
    }
    c.restore();
    if (b.dead && b.dieT > 1.2) return;
    const fl = 0.42 + 0.14 * Math.sin(t * (p2 ? 9 : 4)), hy = headDy(b, t);
    for (const [ex, ey, sz, hd] of EYES) {
      const y = B + ey * 2 + (hd ? hy : 0);
      if (y < hor) glow(c, L().fireGlow, cx + ex * 2, y, (p2 ? 34 : 26) + sz * 18, (p2 ? 24 : 18) + sz * 12, fl + (p2 ? 0.08 : 0));
    }
    const open = openOf(b), my = B + MAW[1] * 2 + hy;
    if (open > 0.1 && my < hor) glow(c, L().fireGlow, cx, my + 14, 150, 130, open * (p2 ? 0.45 : 0.6));
    const nh = Math.min(HOLES.length, b.burned || 0);
    for (let i = 0; i < nh; i++) if (B + HOLES[i][1] * 2 < hor) glow(c, L().fireGlow, cx + HOLES[i][0] * 2, B + HOLES[i][1] * 2, 56, 42, 0.36 + 0.16 * Math.sin(t * 7 + i * 1.7));
  }

  /* ---------------- Scheiterhaufen ---------------- */
  function pyre(c, x, t, lit, seed) {
    const X = snap(x), p = pic(lit > 0 ? 'pyreHot' : 'pyre');
    c.save(); c.imageSmoothingEnabled = false;
    c.globalAlpha *= 0.5; box(c, X - 46, G - 2, 92, 6, '#000000'); c.globalAlpha *= 2;
    if (lit > 0) for (const [d, w, h] of [[-15, 22, 74], [14, 24, 82], [0, 30, 112]]) H.pixFlame(c, X + d, G - 26, w, h * lit, t, seed + d);      // hinter dem Stoß
    set(c, p, X, G + 2);
    if (lit > 0) {
      c.globalAlpha = Math.round((0.75 + 0.25 * Math.sin(t * 6 + seed)) * 4) / 4;
      set(c, p, X, G + 2, p.veins);
      c.globalAlpha = 1;
      for (const [d, y, w, h] of [[-28, 6, 13, 34], [27, 6, 13, 38], [-13, 20, 15, 38], [13, 22, 15, 42], [0, 8, 16, 26]]) H.pixFlame(c, X + d, G - y, w, h * lit, t * 1.1, seed + d);
    }
    c.restore();
    // kalt: ein dünner Rauchfaden
    if (!(lit > 0)) for (let k = 0; k < 6; k++) {
      const q = (t * 0.3 + k / 6 + seed * 0.37) % 1;
      c.save(); c.globalAlpha *= qa(0.5 * (1 - q)); box(c, snap(X - 4 + Math.sin(q * 6 + k) * 8), snap(G - 52 - q * 86), snap(4 + q * 6), 4, '#5a5054'); c.restore();
    }
  }
  function back(c, b, t) {
    if (b.introK <= 0.05) return;
    for (let i = 0; i < 2; i++) {
      const lit = i === b.lit && !b.dead ? clamp(0.25 + (b.litT || 0) / 0.5, 0, 1) : 0;
      pyre(c, ulgPyreX(i), t, b.mode === 'intro' ? lit * clamp((b.introK - 0.6) / 0.3, 0, 1) : lit, i * 3);
    }
  }
  function front(c, b, t) {
    if (b.dead || b.introK < 0.7) return;
    const x = ulgPyreX(b.lit), k = clamp((b.litT || 0) / 0.5, 0, 1);
    glow(c, L().fireGlow, x, G - 60, 230, 180, (0.22 + 0.06 * Math.sin(t * 11)) * k);
    // Zeiger über dem brennenden Haufen: hierhin gehört der Kadaver
    if (b.mode === 'fight' && blinkOn(t, 3)) { const y = G - 158 + Math.sin(t * 5) * 4; box(c, x - 8, y, 16, 4, '#ffd34a'); box(c, x - 4, y + 4, 8, 4, '#ffd34a'); box(c, x - 2, y + 8, 4, 2, '#ffd34a'); }
  }

  // die Faust rast heran (Gefahr „ulgfist“): Arm vom Ansatz hinter dem Horizont, sc = Größe in Zehnteln
  function fist(c, sx, sy, fx, fy, sc) {
    for (let i = 0; i < 9; i++) {
      const k = i / 9, q = Math.max(3, Math.round((0.5 + 1.25 * k) * Math.max(0.35, sc) * 10)) / 10, p = pic('clump' + (i * 2) % 5);
      H.drawSpriteXf(c, p, mix(sx, fx, k), mix(sy, fy - 96 * sc, k), 0, q);
    }
    H.drawSpriteXf(c, pic('fist'), fx, fy, 0, sc);
  }

  /* ---------------- Bildnis und Wappen ---------------- */
  // Bildnis (Abspann, Tafeln): das Haupt mit Hörnern und Lanzenkranz, freigestellt und verkleinert
  function portrait() {
    const P = pic('head1'), k = 0.6;
    const full = H.makeLayer(P.cv.width * 2, P.cv.height * 2, (c) => { c.imageSmoothingEnabled = false; set(c, P, P.ax * 2, P.ay * 2); eyes(c, P.ax * 2, P.ay * 2, 0, 0, 1, false, true); }).c;
    return H.makeLayer(full.width * 2 * k, full.height * 2 * k, (c, w, h) => { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(full, 0, 0, w, h); }).c;
  }
  // Wappen am Lebensbalken (15 × 15 Weltpixel): gehörnter Aasschädel mit Glutaugen und Zahnkranz
  const CREST = ['b.............b', 'bb.s...s...s.bb', '.bb.s..s..s.bb.', '.bbbffsfsffbbb.', '..bfFFfffFFfb..', '..gFffgfgffFg..', '.fgoOfgggfOog..', '.gfooggfggoofg.', 'gFffggwkwggffFg', 'gfgwkwkkkwkwgfg', 'Fgwkkkrrrkkkwgf', 'gFkwkrrRrrkwkFg', 'gfgwkwkrkwkwgfg', '.gFfgwkwkwgfFg.', '..ggfFgggfFgg..'];
  const CREST_COL = { b: '#e0c890', s: '#a8b0b4', f: '#8a6a58', F: '#c49a78', g: '#4a1c16', o: '#ff7a20', O: '#fff0a0', w: '#fff0d0', k: '#0c0404', r: '#c8400e', R: '#ffc050' };
  const crest = () => H.makeLayer(30, 30, (c) => CREST.forEach((row, y) => [...row].forEach((q, x) => { if (CREST_COL[q]) box(c, x * 2, y * 2, 2, 2, CREST_COL[q]); }))).c;

  return { body: drawBody, back, front, deepOver, portrait, crest, fist, warm, sink };
}
