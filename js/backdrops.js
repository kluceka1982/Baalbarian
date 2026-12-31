'use strict';

/* =========================================================
   Kulissen der Abschnitte (siehe js/biomes.js).
   Jeder Abschnitt liefert die Parallax-Ebenen sky / far / mid /
   ground / front (in Einheiten des 960×540-Spielraums, werden
   halb so groß gebacken und auf 15-Bit-Farben gebracht) und seine
   Lichtquelle: light (Sprite-Pass, Fuß = 0/0; davor lightPic(i),
   falls es ein fertiges Bild { cv, ax, ay } gibt) oder lightDirect
   (direkt in die Welt). Optional: skyFx/farFx/midFx (animiert über
   der Ebene, Einheiten, ox/oy = Lage der Ebene), groundGlow
   (pulsierender Schein, additiv), lightPos, moon ([x, y, r] des
   Mondes bzw. der Sonne am Himmel – dort färbt der Blutmond, und von
   dort fallen die Lichtfahnen; moonRed: er ist schon rot gemalt).
   Nur mit WebGL-Schicht: groundWet (Maske der spiegelnden Flächen im
   Boden, weiß) und frontDense (hoher Vordergrund, der sich um den
   Barbaren öffnet – ohne Durchsicht nähme er die Sicht).
   Die Pinsel (dither, box …) kommen aus js/render.js.
   ========================================================= */

function makeBackdrops(P) {
  const { snap, box, dither, bands, pixEllipse, ell, flame, flick, makeLayer, MW, RW, BW, PAR_FRONT } = P;
  // Vordergrund (front) bleibt unter den Füßen: nichts darf über FRONT_TOP hinausragen
  const FRONT_MAX = VIEW_H - GROUND_Y - 8, FRONT_TOP = VIEW_H - FRONT_MAX;
  const FRONT_SPAN = ARENA_W * PAR_FRONT + VIEW_W;

  /* =========================================================
     BLUTRUINEN – Welle 1–5: die geborstene Kathedrale
     Der Blutmond steht hinter der Fensterrose, davor liegt das abgeschlagene Haupt eines Kolosses Baals
     ========================================================= */
  // Rose: Mitte und Halbmesser auf der fernen Ebene. In der Bildmitte (Kamera 480) deckt sie sich genau mit dem Mond
  const CATH = { x: 502, foot: 372, ry: 158, rad: 50, moon: [430, 158, 46] };
  function bakeSky(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.008, y * 0.02) - 0.5) * 0.16, bands([
      [0, '#07050c'], [0.42, '#160c1a'], [0.75, '#34121e'], [1, '#5a1c22'],
    ], 10));
    const r = mulberry32(5);
    const STAR = ['#4a4462', '#7a7498', '#b8b0e0', '#e8e2ff'];
    for (let i = 0; i < 90; i++) {
      const b = r(), x = snap(r() * w), y = snap(r() * h * 0.42);
      c.fillStyle = STAR[Math.min(3, Math.floor(b * 4))];
      c.fillRect(x, y, 2, 2);
      if (b > 0.93) {          // helle Sterne als kleines Kreuz
        c.fillStyle = STAR[1];
        c.fillRect(x - 2, y, 2, 2); c.fillRect(x + 2, y, 2, 2); c.fillRect(x, y - 2, 2, 2); c.fillRect(x, y + 2, 2, 2);
      }
    }
    // Blutmond: weiter Schein, damit er auch neben der Fassade durch die Bresche glüht
    const [mx, my, mr] = CATH.moon;
    halo(c, mx, my, 330, [[0, '#ff4a2e', 0.62], [0.3, '#c8281e', 0.38], [0.6, '#8c1419', 0.16], [1, '#780a14', 0]], 9);
    disc(c, mx, my, mr, [[0, '#ffc49a'], [0.35, '#f0764e'], [0.7, '#c83a28'], [1, '#7a1614']]);
    [[-14, -8, 9], [12, 10, 7], [6, -18, 5], [-6, 16, 6], [22, -6, 4]].forEach(([dx, dy, r2]) => { pixEllipse(c, mx + dx, my + dy, r2, r2 * 0.8, '#b8382a'); pixEllipse(c, mx + dx + 1, my + dy + 1, r2 - 2, r2 * 0.8 - 2, '#a02c22'); });
    // Wolkenbänke, zum Mond hin rot gesäumt
    const rc = mulberry32(6);
    cloudBank(c, rc, 560, 118, 300, '#140a14', '#8a2a24', 18, '#2a101a');
    cloudBank(c, rc, 690, 190, 280, '#1a0c16', '#6a1e20', 16, '#30121a');
    cloudBank(c, rc, -40, 150, 300, '#140a14', '#6a1e20', 18, '#2a101a');
    cloudBank(c, rc, 60, 230, 260, '#200e18', '#7a2422', 14, '#381420');
    cloudBank(c, rc, 760, 70, 230, '#0e0812', '#3a1420', 12);
    cloudBank(c, rc, 130, 70, 220, '#0c0810', '#2e1220', 10);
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

  /* ---- Mauerwerk ---- */
  // Quadermauer: Helligkeit an (x, y) aus Fugen, Ton je Stein, Lichtkante oben links und Verwitterung
  function masonry(x, y, bw, bh, seed, tone) {
    const row = Math.floor(y / bh), sx = x / bw + (row & 1) * 0.5 + wyrmHash(row, seed) * 0.25, col = Math.floor(sx), ex = (sx - col) * bw, ey = y - row * bh;
    if (ey < 2 || ex < 2) return tone * 0.42;
    const own = wyrmHash(col + seed * 13, row);
    return tone * (own > 0.94 ? 0.55 : 1) + (own - 0.5) * 0.16 + (ey < 4 || ex < 4 ? 0.09 : 0) + (wyrmNoise(x * 0.09, y * 0.09 + seed) - 0.5) * 0.22;
  }
  // Spitzbogen: Abstand nach innen (> 0 = in der Öffnung); hw = halbe Breite, ys = Kämpferhöhe, foot = Schwelle
  function ogive(dx, y, hw, ys, foot) {
    if (y > foot) return -9;
    return y > ys ? hw - Math.abs(dx) : hw * 1.5 - Math.hypot(Math.abs(dx) + hw * 0.5, y - ys);
  }
  /* Gebautes aus einer Helligkeitsfunktion: f(x, y) = 0…1, null = Luft. Kanten zum Himmel leuchten im Mondlicht, am stärksten auf der
     Seite, die zu mx zeigt */
  function litStone(c, x, y, w, h, f, cols, mx, rim = 0.5) {
    dither(c, x, y, w, h, (X, Y) => {
      const k = f(X, Y);
      if (k === null) return null;
      const s = X < mx ? 1 : -1;
      const edge = f(X + 2 * s, Y) === null ? 1 : f(X, Y - 2) === null ? 0.75 : f(X - 2 * s, Y) === null ? 0.12 : 0;
      return clamp(k + edge * rim, 0, 1);
    }, cols);
  }
  const RUIN = {
    far: bands([[0, '#07040a'], [0.22, '#170d18'], [0.48, '#38202c'], [0.72, '#6a3a40'], [0.88, '#a85e52'], [1, '#e89a78']], 12),
    dim: bands([[0, '#0c0710'], [0.35, '#24121e'], [0.7, '#4a2430'], [1, '#8a4240']], 8),
    mid: bands([[0, '#070509'], [0.28, '#1a121c'], [0.55, '#33222e'], [0.8, '#583842'], [1, '#94605a']], 10),
    head: bands([[0, '#08060b'], [0.14, '#17121b'], [0.36, '#332c38'], [0.6, '#5a5160'], [0.82, '#8a7d86'], [1, '#c8b2aa']], 12),
    blood: ['#2a060c', '#5e0c14', '#a01a1c', '#d8382c'],
  };

  /* ---- Fassade ---- */
  const cathTop = perLine((x) => {      // Mauerkrone je Spalte
    const dx = x - CATH.x, jag = (s, a) => (wyrmNoise(x * 0.11, s) - 0.5) * a + (wyrmNoise(x * 0.03, s + 4) - 0.5) * a;
    if (dx < -198) return 999;
    if (dx < -98) {                          // linker Turm: Zinnenkranz mit Fialen, eine ist abgebrochen
      const u = dx + 198;
      if (u < 12) return 78 + Math.abs(u - 6) * 5;
      if (u > 88) return 92 + Math.abs(u - 94) * 3;
      return 104 + (Math.floor(u / 10) % 2 ? 10 : 0);
    }
    if (dx < 14) return 126 - (dx + 98) * 0.72 + (dx > -6 ? jag(3, 8) : 0);      // Giebel, zur Bresche hin abgerissen
    if (dx < 98) return 102 + (dx - 14) * 1.15 + jag(7, 34);
    if (dx < 196) return 214 + (dx - 98) * 0.62 + jag(11, 44);                    // rechter Turm: eingestürzt
    return 999;
  });
  // Risse, die von der Rose ausgehen
  const cathCrack = (dx, dy) => Math.abs(wyrmNoise(Math.atan2(dy, dx) * 2.4 + 20, Math.hypot(dx, dy) * 0.02) - 0.5) < 0.012;
  function cathStone(x, y) {
    const dx = x - CATH.x, ax = Math.abs(dx), dy = y - CATH.ry, foot = CATH.foot;
    if (y > foot || y < cathTop(x)) return null;
    const tower = ax > 98, tx = ax - 147, d = Math.hypot(dx, dy);
    // Fensterrose
    if (d < CATH.rad) {
      const a = Math.atan2(dy, dx), torn = a > -1.5 && a < 0.35 + (wyrmNoise(d * 0.14, 9) - 0.5) * 0.9;
      const spoke = Math.abs((((a / (Math.PI / 6)) % 1) + 1.5) % 1 - 0.5) * (Math.PI / 6) * d;
      const pa = (Math.floor(a / (Math.PI / 6)) + 0.5) * (Math.PI / 6), pet = Math.hypot(dx - Math.cos(pa) * 39, dy - Math.sin(pa) * 39);
      if (torn && d > 19) return null;
      if (d < 5 || Math.abs(d - 17) < 2.2) return 0.3;
      if (d > 17 && d < 32 && spoke < 1.7) return 0.24;
      if (d >= 30 && Math.abs(pet - 9.6) < 1.8) return 0.28;
      if (d > 45 && pet > 9) return 0.16;
      return null;
    }
    // Bresche von der Rose bis über die Kante
    const br = Math.atan2(dy, dx) + (wyrmNoise(d * 0.09, 17) - 0.5) * 0.7;
    if (br > -1.12 && br < -0.42 && d < 150) return null;
    const spill = 0.34 * Math.exp(-(d - CATH.rad) / 34), fire = 0.16 * Math.exp(-(foot - y) / 46), haze = 0.1 * Math.exp(-(foot - y) / 80);
    if (d < 60) return d < 53 ? 0.82 : d < 55 ? 0.1 : d < 58 ? 0.6 : 0.12;      // Wulst um die Rose
    // Portale: gestaffelte Bögen, dahinter Dunkel
    const pw = tower ? 20 : 30, pd = ogive(tower ? tx : dx, y, pw + (tower ? 10 : 22), tower ? 340 : 330, foot);
    if (pd > 0 && !(dx > 98)) {
      const depth = tower ? 10 : 22;
      if (pd > depth) return 0.03;
      const q = pd / 5.5, f = q - Math.floor(q);
      return clamp((f < 0.3 ? 0.62 : f < 0.7 ? 0.34 : 0.08) - pd * 0.006 + fire, 0, 1);
    }
    // Schallöffnungen im linken Turm (offen, die Glocke hängt darin) und ein Lanzettfenster
    if (dx < -98) {
      const bell = Math.max(ogive(tx + 17, y, 12, 152, 204), ogive(tx - 17, y, 12, 152, 204));
      if (bell > 0) return bell < 2.2 ? 0.55 : null;
      const lan = ogive(tx, y, 9, 246, 290);
      if (lan > 0) return lan < 2.2 ? 0.5 : 0.02;
    } else if (dx > 98) {
      const lan = ogive(tx + 6, y, 9, 262, 304);
      if (lan > 0) return lan < 2.2 ? 0.5 : 0.02;
    }
    // Königsgalerie: Nischen mit Standbildern
    if (!tower && y > 222 && y < 250) {
      const u = (((dx + 96) % 19.2) + 19.2) % 19.2 - 9.6, i = Math.floor((dx + 96) / 19.2), au = Math.abs(u);
      if (ogive(u, y, 7.6, 231, 248) > 0) {
        const cutHead = i === 2 || i === 6 || i === 7, by = y - 230;
        const body = (by > 4 && au < 3.4 + by * 0.12) || (!cutHead && Math.hypot(u, y - 231) < 3.2);
        return body && i !== 8 ? 0.62 - u * 0.05 : 0.04;
      }
      return 0.44 + spill;
    }
    // Gesimse
    for (const g of tower ? [118, 214, 316] : [218, 252]) if (y >= g && y < g + 8) return (y < g + 2 ? 0.86 : y < g + 5 ? 0.5 : 0.06) + spill * 0.5;
    // Strebepfeiler: linke Flanke hell, rechte dunkel
    const bx = tower ? Math.min(Math.abs(ax - 105), Math.abs(ax - 189)) : Math.abs(ax - 90);
    const near = tower ? (Math.abs(ax - 105) < Math.abs(ax - 189) ? 105 : 189) : 90, bu = (dx < 0 ? near - ax : ax - near);
    let k = masonry(x, y, 20, 10, 3, 0.3) + spill + fire + haze;
    if (bx < 8) k += bu < -4 ? 0.2 : bu > 3 ? -0.16 : 0.06;
    if (cathCrack(dx, dy) && d < 190) return 0.03;
    // Blut ist aus der Rose über die Wand gelaufen (dunkle Bahnen, Farbe kommt in cathBlood darüber)
    return clamp(k, 0, 1);
  }

  /* Haupt des Kolosses (relief): x zur Seite (gespiegelt), y nach oben, z zum Gesicht. Bärtiger Götze mit Stirnreif und zwei Hörnern,
     das ferne ist abgebrochen; es liegt schräg im Schutt und schaut zur Rose */
  const FALLEN = { at: [816, 304], key: [-0.62, 0.72, 0.3], fill: [-0.2, -0.5, 0.8] };
  const FALLEN_EYE = [0.33, 0.04, 0.86, 0.23, 0.15, 0.34];
  const FALLEN_HORN = [[0.62, 0.62, -0.05, 0.25], [1.08, 0.78, -0.12, 0.21], [1.42, 1.14, -0.06, 0.16], [1.5, 1.62, 0.1, 0.1], [1.34, 2.0, 0.3, 0.02]];
  function fallenDist(px, y, z) {
    const x = Math.abs(px);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    const join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    let d = ball(0, 0.36, -0.12, 0.78, 0.84, 0.92);
    d = join(d, ball(0, -0.26, 0.24, 0.62, 0.72, 0.58), 0.2);
    // Brauen (finster zur Nase gezogen), Nasenrücken, Nasenflügel, Wangen
    d = join(d, bone(0.08, 0.17, 0.95, 0.1, 0.62, 0.4, 0.56, 0.13), 0.05);
    d = join(d, bone(0, 0.24, 0.88, 0.09, 0, -0.24, 1.14, 0.14), 0.05);
    d = join(d, ball(0.14, -0.27, 0.98, 0.1, 0.09, 0.13), 0.04);
    d = join(d, bone(0.42, -0.2, 0.7, 0.13, 0.62, -0.08, 0.3, 0.12), 0.07);
    d = carve(d, ball(...FALLEN_EYE), 0.05);
    d = carve(d, ball(0, -0.6, 0.9, 0.3, 0.13, 0.36), 0.05);                         // Mund, zum Schrei geöffnet
    d = join(d, bone(0.04, -0.42, 1.02, 0.1, 0.5, -0.72, 0.74, 0.07), 0.03);        // Schnurrbart
    // Bart in Lockenreihen
    if (y < -0.3) {
      const curl = 0.055 * Math.abs(Math.sin(y * 11)) * Math.abs(Math.cos(x * 10.5 + z * 6)) - 0.03;
      d = join(d, Math.max(ball(0, -1.02, 0.46, 0.64, 0.78, 0.56), -1.6 - y) - curl, 0.05);
      d = carve(d, ball(0, -0.6, 0.98, 0.26, 0.1, 0.34), 0.04);
    }
    // Stirnreif mit Buckel, Kappe darüber
    d = Math.min(d, Math.max(ball(0, 0.34, -0.1, 0.87, 0.94, 1.02), Math.abs(y - 0.62) - 0.1));
    d = Math.min(d, wyrmBall(x, y - 0.62, z - 0.9, 0.15, 0.17, 0.12));
    for (let i = 0; i < (px > 0 ? 4 : 1); i++) {
      const A = FALLEN_HORN[i], B = FALLEN_HORN[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
      const q = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), r = A[3] + (B[3] - A[3]) * q;
      d = join(d, wyrmLen(x - A[0] - dx * q, y - A[1] - dy * q, z - A[2] - dz * q) - r * (1 + 0.08 * Math.sin((i + q) * 20)), i ? 0.03 : 0.08);
    }
    return d * 0.92;
  }
  const fallen = relief({
    dist: fallenDist, axes: reliefAxes({ yaw: 0.5, pitch: 0.02, roll: 0.24 }), s: 74, box: { x: -140, y: -180, w: 146, h: 160 },
    key: FALLEN.key, fill: FALLEN.fill, fillK: 0.16,
    tint(p) {
      const [ex, ey, ez, ew, eh, el] = FALLEN_EYE, hollow = Math.hypot((Math.abs(p[0]) - ex) / ew, (p[1] - ey) / eh, (p[2] - ez) / el) < 1.03 ? 0.2 : 1;
      const grain = 0.62 + 0.5 * wyrmNoise(p[2] * 7 + p[0] * 6 + 40, p[1] * 8 + 9) + 0.2 * wyrmNoise(p[2] * 2 + p[0] * 2, p[1] * 2.5);
      const joint = Math.abs(((p[1] + 5.02) % 0.62) - 0.31) > 0.297 ? 0.5 : 1;      // aus Blöcken gemauert
      const beard = p[1] < -0.8 && p[2] > 0 ? 0.42 + 0.75 * Math.abs(Math.sin(p[1] * 13)) * Math.abs(Math.cos(Math.abs(p[0]) * 12 + p[2] * 5)) : 1;
      return grain * joint * beard * hollow * (Math.abs(wyrmNoise(p[0] * 1.7 + p[2] * 0.8 + 52, p[1] * 1.9 + 31) - 0.5) < 0.014 ? 0.35 : 1);
    },
  });
  const ruinsWarm = () => fallen.warm();

  let fallenEyes = [], cathDrips = [];
  function bakeMountains(c, w, h) {
    const r = mulberry32(4), { x: cx, foot, ry, rad } = CATH;
    // ferne Hügel im roten Dunst, darauf brennt das Land
    const hills = ridgeFn(312, 18, 12, 4, 19), hill = perLine(hills);
    dither(c, 0, 250, w, h - 250, (x, y) => (y < hill(x) ? null : clamp(0.62 - (y - hill(x)) / 150 + (wyrmNoise(x * 0.04, y * 0.08) - 0.5) * 0.24 + (y - hill(x) < 2 ? 0.3 : 0), 0, 1)), RUIN.dim);
    // Reste des Langhauses hinter der Fassade: offene Fensterwände, zum Rand hin immer weiter eingestürzt
    const nave = (x0, x1, dir, top0, fall, seed) => {
      const crown = perLine((x) => { const q = (dir > 0 ? x - x0 : x1 - x) / (x1 - x0); return top0 + q * q * fall + (wyrmNoise(x * 0.06, seed) - 0.5) * 46 + (wyrmNoise(x * 0.2, seed + 3) - 0.5) * 16; });
      litStone(c, x0, 100, x1 - x0, foot + 10 - 100, (x, y) => {
        if (x < x0 || x > x1 || y < crown(x) || y > foot + 8) return null;
        const u = (((x - x0) % 78) + 78) % 78 - 39, win = ogive(u, y, 20, 246, 326);
        if (win > 0) return win < 2.4 ? 0.62 : Math.abs(u) < 1.4 && wyrmHash(Math.floor((x - x0) / 78), seed) > 0.4 ? 0.3 : null;
        if (win > -5) return 0.16;
        if (Math.abs(u) > 33) return masonry(x, y, 14, 10, seed, 0.44) + (u * dir > 0 ? 0.1 : -0.1);      // Wandpfeiler
        return masonry(x, y, 18, 10, seed, 0.3) + 0.14 * Math.exp(-(foot - y) / 60);
      }, RUIN.dim, cx, 0.42);
    };
    nave(cx + 150, cx + 540, 1, 196, 120, 23);
    nave(cx - 470, cx - 170, -1, 214, 110, 31);
    // Glasreste in der Rose: dunkles Rot, Violett und Bernstein vor dem Mond
    const GLASS = [[112, 8, 22, 0.8], [46, 16, 72, 0.8], [140, 48, 16, 0.72], [84, 8, 40, 0.8]].map((q) => [q]);
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) * Math.PI / 6 - Math.PI, sector = wyrmHash(i, 77);
      if ((a > -1.6 && a < 0.5) || sector > 0.72) continue;
      const px = cx + Math.cos(a) * 39, py = ry + Math.sin(a) * 39;
      dither(c, px - 10, py - 10, 20, 20, (x, y) => (Math.hypot(x - px, y - py) < 9 ? 0 : null), GLASS[i % 4]);
      dither(c, cx - 34, ry - 34, 68, 68, (x, y) => { const d = Math.hypot(x - cx, y - ry), q = Math.atan2(y - ry, x - cx); return d > 19 && d < 32 && Math.abs(q - a) < 0.24 && wyrmHash(i, 9) > 0.35 ? 0 : null; }, GLASS[(i + 2) % 4]);
    }
    litStone(c, cx - 200, 60, 400, foot - 58, cathStone, RUIN.far, cx - 40, 0.5);
    // Glocken im linken Turm
    for (const [bx, by, s] of [[cx - 164, 158, 1], [cx - 130, 160, 0.86]]) {
      box(c, bx - 1, by - 14, 2, 14, '#0c070c');
      c.fillStyle = '#120a10'; c.beginPath(); c.moveTo(bx - 4 * s, by); c.quadraticCurveTo(bx - 7 * s, by + 14 * s, bx - 11 * s, by + 24 * s); c.lineTo(bx + 11 * s, by + 24 * s); c.quadraticCurveTo(bx + 7 * s, by + 14 * s, bx + 4 * s, by); c.closePath(); c.fill();
      box(c, bx + 4 * s, by + 6, 2, 16 * s, '#a04a3a'); box(c, bx - 1, by + 24 * s, 4, 4, '#120a10');
    }
    // aus dem Hauptportal glimmt es rot; ein Torflügel hängt schief in der Angel
    dither(c, cx - 30, 288, 60, foot - 288, (x, y) => (ogive(x - cx, y, 29, 330, foot) > 0 ? clamp((y - 296) / 76 - Math.abs(x - cx) / 90 + (wyrmNoise(x * 0.12, y * 0.08) - 0.5) * 0.3, 0, 1) : null),
      bands([[0, '#0a0307'], [0.5, '#2a080d'], [0.85, '#6a1414'], [1, '#b8361e']], 8));
    hoardPoly(c, cx + 12, foot, 0.06, [[0, 0], [3, -62], [10, -58], [18, -44], [18, 0]], ['#050306', '#160a0d', '#4e1c1a']);
    for (const x of [18, 24]) box(c, cx + x, foot - 44, 2, 44, '#090508');

    // Freitreppe, breit ausgetreten; darauf läuft das Blut aus dem Portal herab (ruinsFarFx lässt es glänzen)
    for (let i = 0; i < 6; i++) {
      const y = foot + i * 5, hw = 74 + i * 15;
      dither(c, cx - hw, y, hw * 2, 6, (X, Y) => {
        const wear = wyrmNoise(X * 0.07, i * 3);
        if (Math.abs(X - cx) > hw - wear * 10) return null;
        return clamp((Y - y < 2 ? 0.86 : 0.2) - Math.abs(X - cx) / 500 + (wear - 0.5) * 0.3, 0, 1);
      }, RUIN.far);
    }
    const flow = (y) => 9 + (y - foot) * 0.62;
    dither(c, cx - 60, foot - 6, 120, 40, (x, y) => {
      const q = flow(y) + (wyrmNoise(x * 0.12, y * 0.1) - 0.5) * 9, d = Math.abs(x - cx + 4) / q;
      return d > 1 ? null : clamp(0.55 - d * 0.5 + ((y - foot) % 5 < 2 ? 0.34 : 0), 0, 1);
    }, bands([[0, RUIN.blood[0]], [0.5, RUIN.blood[1]], [0.85, RUIN.blood[2]], [1, RUIN.blood[3]]], 6));
    // Blut aus der Rose: Bahnen unter dem Maßwerk
    cathDrips = [];
    for (const [dx, len] of [[-38, 60], [-24, 104], [-11, 46], [3, 132], [16, 70], [30, 38]]) {
      const x = snap(cx + dx), y0 = snap(ry + Math.sqrt(rad * rad - dx * dx) + 2);
      for (let y = 0; y < len; y += 2) { const q = y / len; box(c, x + snap((wyrmNoise(y * 0.06, dx + 50) - 0.5) * 6), y0 + y, q < 0.3 ? 4 : 2, 2, q < 0.5 ? RUIN.blood[1] : RUIN.blood[0]); }
      cathDrips.push({ x, y: y0, len });
    }

    // Schutt vor der Fassade, darin das Haupt
    const drift = perLine((x) => foot + 24 - 34 * Math.exp(-(((x - cx - 170) / 60) ** 2)) - 22 * Math.exp(-(((x - FALLEN.at[0] - 40) / 110) ** 2)) - 26 * Math.exp(-(((x - cx + 270) / 90) ** 2)) - 10 * Math.exp(-(((x - 1060) / 90) ** 2)) + (wyrmNoise(x * 0.05, 5) - 0.5) * 12);
    const scree = (off, k, seed) => dither(c, 0, 300, w, h - 300, (x, y) => {
      const d = y - drift(x) - off - (wyrmHash(x >> 3, seed) - 0.5) * 8;
      if (d < 0) return null;
      if (off === 0 && Math.abs(x - cx) < 130 && y < foot + 30) return null;      // Treppe bleibt frei
      const cell = wyrmHash(Math.floor(x / 9 + wyrmNoise(x * 0.1, y * 0.1) * 1.5), Math.floor(y / 6) + seed * 31);
      return clamp((0.62 + (cell - 0.5) * 0.5 + (d < 3 ? 0.34 : 0) - d / 110) * k - Math.abs(x - cx) / 1900, 0, 1);
    }, RUIN.far);
    scree(0, 0.9, 1);
    fallen.draw(c, ...FALLEN.at, RUIN.head);
    // Blut aus Augen und Mund des Hauptes
    fallenEyes = [[0.33, -0.1, 0.9], [-0.33, -0.1, 0.9], [0.02, -0.66, 0.96]].map((p) => fallen.pt(...FALLEN.at, ...p).map(snap));
    fallenEyes.forEach(([x, y], i) => {
      for (let k = 0; k < [44, 38, 40][i]; k += 2) box(c, x + snap(k * 0.24 + (wyrmNoise(k * 0.1, i) - 0.5) * 5), y + k, i === 2 && k < 20 ? 6 : 4, 2, k < 16 ? RUIN.blood[2] : RUIN.blood[1]);
    });
    scree(20, 0.78, 2);
    // Dunst am Boden
    dither(c, 0, 350, w, GROUND_Y - 350, (x, y) => 1 - (y - 350) / (GROUND_Y - 350) + (wyrmNoise(x * 0.01, y * 0.04) - 0.5) * 0.5, bands([[0, '#5a1c28', 0.32], [0.5, '#5a1c28', 0.16], [1, '#5a1c28', 0]], 5), true);
  }
  // Blut glänzt auf der Treppe und tropft aus Rose, Augen und Mund; im Portal pulst die Glut
  // calm (0…1): im Bosskampf versinkt das Haupt im Dunst, sonst schaute es hinter dem Blutgötzen hervor
  function ruinsFarFx(c, t, ox, oy, calm = 0) {
    const cx = ox + CATH.x, foot = oy + CATH.foot;
    if (calm > 0) {
      c.save(); c.globalAlpha = Math.round(calm * 8) / 8 * 0.5;
      pixEllipse(c, ox + FALLEN.at[0] + 14, oy + FALLEN.at[1] + 4, 142, 122, '#260a12'); pixEllipse(c, ox + FALLEN.at[0] + 10, oy + FALLEN.at[1] + 6, 122, 104, '#260a12');
      c.restore();
    }
    for (let i = 0; i < 12; i++) {      // Glanz läuft die Stufen hinab
      const q = (t * 0.16 + i / 12 + wyrmHash(i, 3)) % 1, y = snap(foot + q * 30), wd = 4 + q * 16;
      box(c, cx - 4 + (wyrmHash(i, 8) - 0.5) * wd * 1.6, y, 2 + (i % 3) * 2, 2, i % 3 ? RUIN.blood[3] : '#ff8a68');
    }
    cathDrips.forEach((d, i) => { const q = (t * (0.1 + (i % 3) * 0.03) + i * 0.37) % 1; box(c, ox + d.x, oy + d.y + q * d.len, 2, 4, RUIN.blood[3]); });
    if (!calm) fallenEyes.forEach(([x, y], i) => { const q = (t * 0.22 + i * 0.41) % 1; box(c, ox + x + snap(q * 10), oy + y + q * 40, 2, 4, '#ff5a40'); });
    const k = 0.5 + 0.5 * Math.sin(t * 1.3);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05 + Math.round(k * 6) / 6 * 0.08;
    box(c, cx - 20, foot - 34, 36, 34, '#c02a18'); box(c, cx - 14, foot - 20, 26, 20, '#ff5a2a');
    c.restore();
  }
  // Krähen kreisen um den Turm, Fledermäuse ziehen vorbei
  function ruinsSkyFx(c, t, ox, oy) {
    flyers(c, t, ox, oy, { n: 5, y0: 60, y1: 190, sp: 38, size: 2, col: '#0a0508', seed: 3, flap: 11 });
    flyers(c, t, ox, oy, { n: 6, sp: 30, size: 2, col: '#0a0508', seed: 8, circle: [290, 92] });
  }

  /* ---- Mittelebene: das Seitenschiff ---- In der Bildmitte bleibt alles niedrig, damit Rose, Treppe und Haupt frei stehen;
     Licht vom Mond, also von der Mitte her. Gedämpft, damit sich Gegner und die umwerfbaren Säulen klar abheben */
  const NAVE = { mid: 646, wood: ['#070406', '#22141a', '#4a2c2c'], iron: ['#060407', '#1a141c', '#4e3a42'], bone: ['#0c070a', '#54434a', '#8c7570'], wax: ['#120a0c', '#6e5a50', '#b09a82'] };
  let ruinCandles = [], ruinCages = [], ruinFlags = [];
  // Bündelpfeiler: drei Dienste mit runder Schattierung, Basis, Schaftring und Kapitell; broken = Krone geborsten
  function navePier(c, x, base, hw, hh, broken, seed) {
    const side = x < NAVE.mid ? 1 : -1, crown = perLine((X) => (broken ? (wyrmNoise(X * 0.13, seed) - 0.5) * 44 + (X - x) * side * -0.5 : 0));
    litStone(c, x - hw - 14, base - hh - 26, hw * 2 + 28, hh + 32, (X, Y) => {
      const up = base - Y, u = (X - x) / hw, au = Math.abs(X - x);
      if (up < 0) return 0.2;
      if (up < 22) return au < hw + 10 - Math.floor(up / 8) * 3 ? masonry(X, Y, 26, 8, seed, 0.34) + (up % 8 > 5 ? 0.16 : 0) : null;
      const top = hh - crown(X);
      if (!broken && up > hh - 18) return up < hh && au < hw + (up - hh + 18) * 0.6 ? (up > hh - 4 ? 0.62 : up > hh - 8 ? 0.12 : 0.3 + 0.2 * Math.abs(Math.sin(X * 0.5 + up * 0.3))) : null;      // Blattkapitell
      if (up > top || au > hw) return null;
      if (Math.abs(up - hh * 0.55) < 5) return up > hh * 0.55 + 2 ? 0.6 : 0.24;                          // Schaftring
      const s = ((u + 1) * 1.5) % 1, round = 0.5 + side * (s - 0.5) * 0.9;
      if (s < 0.1) return 0.03;
      const band = Y % 34 < 2 ? -0.16 : 0;
      return clamp(0.12 + round * 0.34 + band + side * u * 0.08 + (wyrmNoise(X * 0.1, Y * 0.07 + seed) - 0.5) * 0.22 - (Math.abs(wyrmNoise(X * 0.05 + seed, Y * 0.03) - 0.5) < 0.014 ? 0.3 : 0), 0, 1);
    }, RUIN.mid, NAVE.mid, 0.36);
  }
  // Rest eines Gewölbebogens: Kreisbogen um (x, y), a0…a1 im Bogenmaß, das freie Ende ist abgebrochen
  function naveRib(c, x, y, rad, wd, a0, a1, seed) {
    litStone(c, x - rad - wd, y - rad - wd, (rad + wd) * 2, rad + wd * 2, (X, Y) => {
      const d = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x), e = Math.abs(d - rad);
      if (e > wd / 2 || a < a0 || a > a1 + (wyrmNoise(d * 0.3, seed) - 0.5) * 0.12) return null;
      const stone = (a * rad / 22) % 1;
      return Math.abs(stone) < 0.1 ? 0.06 : clamp(0.28 + (d > rad ? 0.14 : -0.08) + (wyrmNoise(X * 0.1, Y * 0.1) - 0.5) * 0.24, 0, 1);
    }, RUIN.mid, NAVE.mid, 0.3);
  }
  // Mauer mit Spitzbogenfenstern, durch die man die Ferne sieht. topFn = Krone; wins = [Mitte, halbe Breite, Kämpfer, Sohlbank] über Grund
  function naveWall(c, x0, x1, base, topFn, wins, seed) {
    const top = perLine(topFn);
    litStone(c, x0, base - 260, x1 - x0, 266, (X, Y) => {
      const up = base - Y;
      if (X < x0 || X > x1 || up > top(X)) return null;
      for (const [wx, hw, ys, sill] of wins) {
        const g = ogive(X - wx, Y, hw, base - ys, base - sill);
        if (g > 0) return g < 3 ? 0.5 : Math.abs(X - wx) < 1.5 && up < ys + 6 ? 0.22 : null;
        if (g > -7) return g > -2.5 ? 0.08 : 0.42;
      }
      return masonry(X, Y, 24, 12, seed, 0.3) + (up > top(X) - 3 ? 0.1 : 0) - 0.1 * Math.exp(-up / 24);
    }, RUIN.mid, NAVE.mid, 0.3);
  }
  // Schutthaufen aus behauenen Blöcken; der Kamm liegt im Licht
  function naveHeap(c, cx, hw, hh, base, seed, k = 1) {
    const lift = perLine((x) => { const u = (x - cx) / hw; return Math.abs(u) > 1 ? -99 : hh * (1 - u * u) + (wyrmNoise(x * 0.09, seed) - 0.5) * hh * 0.4; });
    const side = cx < NAVE.mid ? 1 : -1;
    dither(c, cx - hw, base - hh * 1.4, hw * 2, hh * 1.4 + 6, (x, y) => {
      const bw = 15, row = Math.floor((y + wyrmNoise(x * 0.05, seed) * 9) / 9), sx = x / bw + wyrmHash(row, seed) + wyrmNoise(x * 0.07, row) * 0.7, col = Math.floor(sx), own = wyrmHash(col, row + seed * 7);
      const d = y - base + lift(x) - own * 5;
      if (d < 0) return null;
      const ex = sx - col, seam = ex < 0.12 ? -0.24 : 0;
      return clamp((0.34 + (own - 0.5) * 0.4 + seam + (d < 3 ? 0.34 : 0) + side * (x - cx) / hw * 0.14 - d / (hh * 3.4)) * k, 0, 1);
    }, RUIN.mid);
  }
  // Trauernder aus Stein: kniet, das Haupt gesenkt, die Hände auf dem Schwertknauf; dir = Blickrichtung
  function naveMourner(c, x, base, dir) {
    const P0 = ['#0a070b', '#2a1d26', '#5e3e42'], p = (pts, cols = P0) => hoardPoly(c, x, base, 0, pts.map(([a, b]) => [a * dir, b]), cols);
    box(c, x - 34, base - 18, 68, 18, '#1a121a'); box(c, x - 38, base - 22, 76, 6, '#3a2830'); box(c, x - 38, base - 22, 76, 2, '#6e4a4c');
    for (let k = 0; k < 5; k++) box(c, x - 26 + k * 12, base - 12, 6, 2, '#5e0c14');      // Runenzeile
    p([[-24, -22], [-28, -44], [-20, -70], [-6, -84], [10, -78], [16, -54], [26, -40], [28, -22]]);      // Mantel
    p([[-6, -80], [14, -74], [24, -56], [18, -52], [4, -62]]);                                         // Arm zum Schwert
    p([[-8, -82], [-10, -98], [0, -108], [12, -102], [16, -90], [10, -82]]);                       // Kapuze
    box(c, x + (dir > 0 ? 6 : -12), base - 98, 6, 12, '#060407');
    litLine(c, [[x + 24 * dir, base - 60], [x + 24 * dir, base - 22]], 4, NAVE.iron); litLine(c, [[x + 14 * dir, base - 52], [x + 34 * dir, base - 52]], 4, NAVE.iron);
    for (const [a, b, l] of [[-14, -60, 30], [-4, -64, 36], [8, -50, 24]]) litLine(c, [[x + a * dir, base + b], [x + (a - 4) * dir, base + b + l]], 1, ['#120c12', '#120c12', '#120c12']);
  }
  // Kerzen auf dem Schutt: tropfendes Wachs; die Flammen zeichnet ruinsMidFx
  function naveCandles(c, r, x, y, n) {
    for (let i = 0; i < n; i++) {
      const cx = snap(x + (i - (n - 1) / 2) * 8 + r() * 3), hh = snap(6 + r() * 14), cy = snap(y + r() * 4);
      box(c, cx - 4, cy - 2, 8, 4, NAVE.wax[0]); box(c, cx - 2, cy - hh, 4, hh, NAVE.wax[1]); box(c, cx - 2, cy - hh, 2, hh, NAVE.wax[2]); box(c, cx - 4, cy - 2, 6, 2, NAVE.wax[1]);
      ruinCandles.push([cx, cy - hh, r() * 9]);
    }
  }
  function bakeRuins(c, w, h) {
    const r = mulberry32(42), base = GROUND_Y - 6;
    ruinCandles = []; ruinCages = []; ruinFlags = [];
    const jag = (x, s, a) => (wyrmNoise(x * 0.05, s) - 0.5) * a + (wyrmNoise(x * 0.17, s + 2) - 0.5) * a * 0.4;
    // Seitenwände: außen hoch, zur Mitte hin eingestürzt
    naveWall(c, -4, 356, base, (x) => 214 - Math.max(0, x - 210) * 1.15 + jag(x, 3, 40), [[60, 24, 116, 44], [164, 24, 116, 44], [262, 20, 72, 34]], 5);
    naveWall(c, 1100, w + 4, base, (x) => 226 - Math.max(0, 1236 - x) * 1.35 + jag(x, 9, 40), [[1190, 17, 60, 30], [1296, 24, 118, 44], [1366, 20, 118, 44]], 8);
    // Pfeiler mit Gewölberesten; zwischen ihnen hängen Käfige und Fahnen
    naveRib(c, 206, base - 262, 92, 15, -Math.PI, -0.95, 4); naveRib(c, 1150, base - 262, 96, 15, -1.5, 0, 7); naveRib(c, 20, base - 262, 92, 15, -1.9, 0, 6); naveRib(c, 1352, base - 262, 104, 15, -Math.PI, -0.9, 6);
    navePier(c, 113, base, 21, 270, false, 11); navePier(c, 1246, base, 21, 270, false, 12);
    navePier(c, 330, base, 18, 178, true, 13); navePier(c, 1010, base, 18, 52, true, 14);
    navePier(c, 470, base, 15, 70, true, 15); navePier(c, 862, base, 15, 58, true, 17);
    ruinCages.push([206, base - 346, 96, 30, 46], [1306, base - 346, 60, 30, 46]);
    ruinFlags.push([113, base - 236, 26, 104, 0], [1246, base - 236, 26, 112, 2], [330, base - 128, 20, 62, 4]);

    // toter Baum, der durch die Mauer gebrochen ist, an seinem Ast ein Gehenkter
    const tree = [];
    const grow = (x0, y0, ang, len, wd, d) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      tree.push([x0, y0, x1, y1, wd]);
      if (d > 0) { grow(x1, y1, ang - 0.32 - r() * 0.34, len * 0.74, wd * 0.66, d - 1); grow(x1, y1, ang + 0.3 + r() * 0.34, len * 0.7, wd * 0.6, d - 1); }
    };
    grow(1192, base + 4, -Math.PI / 2 + 0.1, 58, 12, 5); grow(1196, base - 58, -2.75, 44, 6, 1);
    c.lineCap = 'round';
    for (const [o, col, thin] of [[0, '#080507', 0], [-1.5, '#3e262a', 3]]) for (const [a, b, x, y, wd] of tree) { if (wd - thin < 1) continue; c.strokeStyle = col; c.lineWidth = thin ? wd * 0.3 : Math.max(2.5, wd); c.beginPath(); c.moveTo(a + o, b); c.lineTo(x + o, y); c.stroke(); }
    hanged(c, 1160, base - 76, 8, '#0a0609', '#5a3032');

    // steinerne Trauernde, Schutt, Säulentrommeln
    naveMourner(c, 396, base, 1); naveMourner(c, 735, base, -1);
    for (const [x, hw, hh, s] of [[60, 120, 34, 1], [250, 90, 30, 2], [520, 96, 26, 3], [800, 100, 26, 4], [1080, 110, 36, 5], [1210, 80, 30, 6], [1360, 90, 38, 7]]) naveHeap(c, x, hw, hh, base + 4, s);
    for (const [x, rad] of [[548, 17], [880, 15], [1090, 18], [196, 17]]) {      // umgestürzte Trommeln, Stirnseite zum Betrachter
      const y = base - rad + 2, s = x < NAVE.mid ? 1 : -1;
      dither(c, x - rad * 2.6, y - rad, rad * 5.2, rad * 2 + 2, (X, Y) => {
        const dx = (X - x) / rad, dy = (Y - y) / rad, d = Math.hypot(dx, dy), body = -s * (X - x);
        if (d < 1) return d > 0.86 ? 0.66 : d < 0.18 ? 0.02 : clamp(0.36 - dy * 0.14 + (wyrmNoise(X * 0.14, Y * 0.14) - 0.5) * 0.3, 0, 1);
        if (body < 0 || body > rad * 1.5 || Math.abs(dy) > 1) return null;
        return clamp(0.4 - dy * 0.34 + (Math.floor(Math.asin(dy) * 5) % 2 ? -0.14 : 0), 0, 1);
      }, RUIN.mid);
    }
    // aufgespießte Schädel und Speere derer, die hier zuletzt standen
    for (const [x, hh, lean] of [[292, 104, -0.06], [586, 62, 0.14], [716, 58, -0.12], [930, 66, 0.1], [1130, 92, -0.05]]) {
      const tx = x + Math.sin(lean) * hh, ty = base - Math.cos(lean) * hh;
      litLine(c, [[x, base + 4], [tx, ty]], 3, NAVE.wood); litLine(c, [[tx, ty], [tx + Math.sin(lean) * 12, ty - 12]], 2.4, NAVE.iron);
      pixEllipse(c, tx, ty + 6, 8, 8, NAVE.bone[0]); pixEllipse(c, tx, ty + 5, 6, 6, NAVE.bone[1]); pixEllipse(c, tx - 1, ty + 2, 4, 3, NAVE.bone[2]);
      box(c, tx - 4, ty + 4, 2, 4, NAVE.bone[0]); box(c, tx + 2, ty + 4, 2, 4, NAVE.bone[0]); box(c, tx - 2, ty + 10, 6, 4, NAVE.bone[1]);
      box(c, tx - 1, ty + 14, 2, 14 + r() * 16, RUIN.blood[1]);
    }
    for (const [x, y, n] of [[356, base - 6, 3], [436, base - 4, 4], [612, base - 2, 3], [690, base - 2, 2], [896, base - 6, 4], [972, base - 4, 3], [150, base - 10, 3], [1290, base - 12, 4]]) naveCandles(c, r, x, y, n);
    box(c, 0, base - 2, w, h - base + 2, '#0b0709');
    // roter Dunst zwischen den Steinen
    dither(c, 0, base - 70, w, 76, (x, y) => (y - base + 70) / 76 + (wyrmNoise(x * 0.012, y * 0.03) - 0.5) * 0.4, bands([[0, '#6a2230', 0], [0.6, '#6a2230', 0.08], [1, '#7a2c34', 0.16]], 4), true);
  }
  // Käfige pendeln an ihren Ketten, Blutfahnen wehen, Kerzen flackern
  function ruinsMidFx(c, t, ox, oy) {
    for (const [fx, fy, wd, len, s] of ruinFlags) {
      const x = ox + fx, y = oy + fy;
      if (x < -40 || x > VIEW_W + 40) continue;
      box(c, x - wd / 2 - 4, y - 4, wd + 8, 4, '#2a1a1c'); box(c, x - wd / 2 - 4, y - 4, wd + 8, 2, '#6a4038');
      for (let i = 0; i < len; i += 2) {
        const q = i / len, sway = Math.round(Math.sin(t * 1.6 - i * 0.045 + s) * 2.4 * q) * 2, fold = Math.sin(i * 0.05 - t * 1.6 + s);
        const tear = q > 0.72 ? snap((q - 0.72) * 40 * wyrmHash(i >> 2, s + 5)) : 0, hw = wd / 2;
        box(c, x - hw + sway, y + i, wd - tear, 2, fold > 0.3 ? '#5a1216' : '#480e13');
        box(c, x - hw + sway, y + i, 2, 2, '#8a2a24'); box(c, x + hw - 6 + sway - tear, y + i, 4, 2, '#2a080c');
        const m = Math.abs(i - len * 0.36), mk = m < 12 ? 9 - m * 0.4 : 0;      // Baals gehörntes Zeichen
        if (mk > 0) { box(c, x - mk + sway, y + i, 4, 2, '#b08a54'); box(c, x + mk - 4 + sway, y + i, 4, 2, '#8a6438'); if (i > len * 0.36) box(c, x - 1 + sway, y + i, 2, 2, '#b08a54'); }
      }
    }
    ruinCages.forEach(([kx, ky, chain, wd, hh], n) => {
      const x = ox + kx, a = Math.sin(t * 0.8 + n * 2) * 0.05;
      if (x < -60 || x > VIEW_W + 60) return;
      for (let k = 0; k < chain; k += 6) box(c, x + a * k, oy + ky + k, 2, 4, '#0c080c');
      const kx2 = snap(x + a * chain), y = snap(oy + ky + chain);
      box(c, kx2 - 4, y - 4, 10, 4, '#120c12'); box(c, kx2 - wd / 2 + 4, y, wd - 6, 4, '#120c12');
      pixEllipse(c, kx2 + 3, y + hh - 26, 6, 6, '#7a6460'); box(c, kx2 + 1, y + hh - 26, 2, 4, '#0c070a'); box(c, kx2 + 5, y + hh - 26, 2, 4, '#0c070a');      // der Gefangene
      box(c, kx2 - 2, y + hh - 18, 10, 2, '#5e4a4a'); box(c, kx2, y + hh - 14, 8, 2, '#5e4a4a'); box(c, kx2 + 2, y + hh - 20, 2, 14, '#7a6460'); box(c, kx2 - 8, y + hh - 6, 18, 4, '#5e4a4a');
      for (let k = 0; k <= wd; k += 6) { box(c, kx2 - wd / 2 + k, y + 4, 2, hh - 4, '#120c12'); }
      box(c, kx2 - wd / 2, y + 4, 2, hh - 4, '#6a4a48'); box(c, kx2 - wd / 2 - 2, y + hh, wd + 6, 4, '#120c12'); box(c, kx2 - wd / 2 - 2, y + hh * 0.5, wd + 6, 2, '#2a1c22');
    });
    ruinCandles.forEach(([kx, ky, s]) => {
      const x = ox + kx, y = oy + ky;
      if (x < -10 || x > VIEW_W + 10) return;
      const f = Math.sin(Math.floor(t * 9) * 1.7 + s), sway = f > 0.6 ? 2 : 0;
      box(c, x - 1, y - 4, 2, 4, '#ff8a3a'); box(c, x - 1 + sway, y - (f > 0 ? 8 : 6), 2, 4, '#ffd890');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.1; pixEllipse(c, x, y - 4, 10, 9, '#ff7a30'); c.restore();
    });
  }

  /* ---- Boden: Platten des Mittelschiffs, zum Betrachter hin breiter. Blut steht in den Fugen und in flachen Lachen ----
     Die Lachen spiegeln (ruinsWet), liegen aber dunkel genug, dass sie niemand für eine Ankündigung hält */
  const ruinPool = (x, y) => wyrmNoise(x * 0.0085 + 11, y * 0.034 + 2) * 0.78 + wyrmNoise(x * 0.045, y * 0.13) * 0.22 - 0.7;      // > 0: hier steht Blut
  function bakeGround(c, w, h) {
    const r = mulberry32(77), ROWS = 4.6, fade = (y) => 1 - 0.7 * Math.pow(y / h, 0.8);
    const SLAB = bands([[0, '#08060a'], [0.25, '#1a131a'], [0.5, '#34262e'], [0.75, '#5a4046'], [1, '#94685e']], 9);
    const GORE = bands([[0, '#120306'], [0.4, '#2c070c'], [0.75, '#5a0f14'], [1, '#a83028']], 7);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = Math.pow(y / h, 0.62) * ROWS, row = Math.floor(p), f = p - row, wide = 92 + row * 8, sx = x / wide + row * 0.5 + wyrmHash(row, 13) * 0.3, col = Math.floor(sx), e = (sx - col) * wide;
      const tone = wyrmHash(col + 7, row + 60), jag = wyrmNoise(x * 0.12, y * 0.3) * 1.6;
      if (y < 4) return 0.7 + tone * 0.16 + (wyrmNoise(x * 0.1, 2) - 0.5) * 0.5;                          // Kante im Fackelschein
      if (e < 1.4 + jag || f < 0.07) return 0.02;
      if (tone > 0.5 && Math.abs(wyrmNoise(x * 0.035 + col * 9, y * 0.09 + row * 7) - 0.5) < 0.018) return 0.05;      // Riss
      const bevel = f < 0.2 || e < 4.5 ? 0.16 : wide - e < 3 ? -0.1 : 0;
      const seal = tone > 0.9 && Math.abs(Math.hypot((e - wide / 2) / wide * 2.4, (f - 0.5) * 2) - 0.7) < 0.1 ? -0.2 : 0;      // eingemeißelte Ringe auf Grabplatten
      return clamp((0.4 + tone * 0.2 + bevel + seal + (wyrmNoise(x * 0.06, y * 0.14) - 0.5) * 0.3 + (wyrmNoise(x * 0.3, y * 0.5) - 0.5) * 0.14) * fade(y), 0, 1);
    }, SLAB);
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 5) return null;
      const g = ruinPool(x, y), p = Math.pow(y / h, 0.62) * ROWS, seam = p % 1 < 0.07;
      if (g < 0) return seam && g > -0.16 ? 0.5 : null;                                                     // aus den Lachen in die Fugen gelaufen
      return clamp((g < 0.018 ? 0.75 : 0.36 + (wyrmNoise(x * 0.05, y * 0.4) - 0.5) * 0.3) * (fade(y) + 0.1), 0, 1);
    }, GORE);
    // Splitter, Knochen, Schädel, Klingen und Helme der Gefallenen
    for (let i = 0; i < 110; i++) { const x = r() * w, y = 6 + r() * 34, s = 2 + r() * 5; box(c, x, y + 2, s + 2, 2, '#0c080c'); box(c, x, y, s, 2, r() < 0.4 ? '#7a5852' : '#4a363c'); }
    bones(c, r, w, 14, '#7a6660');
    for (let i = 0; i < 6; i++) { const x = (i + 0.2 + r() * 0.6) * w / 6, y = 12 + r() * 14; box(c, x - 6, y + 4, 18, 2, '#0c080c'); skull(c, x, y, '#7e6c66', '#b09c90'); }
    for (let i = 0; i < 7; i++) {
      const x = snap((i + r() * 0.8) * w / 7), y = snap(12 + r() * 20);
      if (i % 2) { box(c, x, y + 2, 28, 2, '#0a070b'); box(c, x, y, 24, 2, '#8a7a80'); box(c, x - 2, y - 2, 2, 6, '#6a4a34'); box(c, x - 8, y, 6, 2, '#3a2420'); }
      else { pixEllipse(c, x, y, 8, 5, '#2a2028'); pixEllipse(c, x - 1, y - 1, 6, 3, '#5a4a52'); box(c, x - 6, y + 2, 12, 2, '#0a070b'); box(c, x - 12, y - 4, 4, 2, '#8a7870'); box(c, x + 8, y - 4, 4, 2, '#8a7870'); }
    }
  }
  const ruinsWet = (c, w, h) => dither(c, 0, 5, w, h - 5, (x, y) => (ruinPool(x, y) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]);

  /* Vordergrund: Schutt der Kathedrale, nur der Kamm glimmt. Je Haufen ein Fundstück – alles bleibt unter den Füßen (FRONT_TOP) */
  function bakeBranches(c) {
    const r = mulberry32(99), base = VIEW_H + 6, INK = ['#030204', '#0d080c', '#54282a'], IRON = ['#030204', '#0e0a0e', '#5a3434'];
    const HEAP = bands([[0, '#030204'], [0.5, '#0d080c'], [0.8, '#2a161a'], [1, '#6e3632']], 7);
    for (let i = 0; i < 9; i++) {
      const x = 30 + i * (FRONT_SPAN / 9) + r() * 90, hh = 34 + r() * 14, fx = x + 100;
      switch (i % 5) {
        case 0:                                                                                              // Chorgitter, verbogen
          for (let k = 0; k < 6; k++) { const px = fx - 20 + k * 17, top = VIEW_H - 66 + (k % 3) * 5, lean = (k - 2) * 1.6; litLine(c, [[px, base], [px + lean, top]], 3, IRON); hoardPoly(c, px + lean, top, 0.03 * k, [[-5, 0], [0, -11], [5, 0]], IRON, 2); }
          litLine(c, [[fx - 26, VIEW_H - 44], [fx + 76, VIEW_H - 38]], 3, IRON);
          break;
        case 1:                                                                                              // Kapitell und Trommel
          hoardPoly(c, fx + 10, VIEW_H - 8, -0.24, [[-34, -46], [36, -46], [30, -34], [22, -14], [22, 20], [-22, 20], [-22, -14], [-30, -34]], INK);
          for (let k = -2; k < 3; k++) litLine(c, [[fx + 2 + k * 10, VIEW_H - 38 - k * 2], [fx + 8 + k * 9, VIEW_H - 8]], 1.6, [INK[0], '#2a161a', '#2a161a']);
          break;
        case 2: {                                                                                            // Kopf eines Standbilds, die Augen leer
          hoardPoly(c, fx + 24, VIEW_H - 22, 0.32, [[-24, 26], [-28, -6], [-22, -30], [-6, -40], [14, -38], [26, -22], [28, 4], [20, 26]], INK);
          hoardPoly(c, fx + 24, VIEW_H - 22, 0.32, [[-30, -20], [-24, -32], [26, -30], [30, -18]], IRON);
          for (const m of [-10, 10]) hoardPoly(c, fx + 24 + m, VIEW_H - 26 + m * 0.3, 0.32, [[-6, -3], [6, -3], [4, 4], [-4, 4]], ['#030204', '#030204', '#030204']);
          litLine(c, [[fx + 24, VIEW_H - 24], [fx + 20, VIEW_H - 12]], 3, INK); box(c, fx + 12, VIEW_H - 20, 2, 16, '#6e1216'); box(c, fx + 30, VIEW_H - 14, 2, 14, '#6e1216');
          break;
        }
        case 3:                                                                                              // Schwerter der Gefallenen, ein Hörnerhelm
          hoardSword(c, fx - 6, base, 78, -0.16, INK, IRON); hoardSword(c, fx + 30, base, 64, 0.26, INK, IRON);
          pixEllipse(c, fx + 62, VIEW_H - 16, 20, 18, IRON[2]); pixEllipse(c, fx + 63, VIEW_H - 14, 20, 18, INK[1]); box(c, fx + 42, VIEW_H - 18, 42, 4, '#2a161a');
          for (const s of [-1, 1]) litLine(c, [[fx + 62 + s * 18, VIEW_H - 22], [fx + 62 + s * 32, VIEW_H - 28], [fx + 62 + s * 34, VIEW_H - 44]], 5, INK);
          break;
        default:                                                                                             // Stück Maßwerk
          for (const [o, col] of [[0, '#030204'], [0, INK[1]], [-1.5, INK[2]]]) {
            c.strokeStyle = col; c.lineWidth = col === '#030204' ? 11 : col === INK[1] ? 8 : 2;
            c.beginPath(); c.arc(fx + 24 + o, VIEW_H + 2 + o, 58, Math.PI * 1.06, Math.PI * 1.78); c.stroke();
            for (const a of [1.2, 1.42, 1.62]) { c.beginPath(); c.moveTo(fx + 24 + o, VIEW_H + 4); c.lineTo(fx + 24 + Math.cos(Math.PI * a) * 56 + o, VIEW_H + 2 + Math.sin(Math.PI * a) * 56); c.stroke(); }
          }
      }
      for (const [dx, hw, k, s] of [[0, 122 + r() * 26, 1, 0], [140, 98, 0.62, 3]]) {
        const cx = x + dx, top = perLine((X) => { const u = (X - cx) / hw; return base - hh * k * Math.max(0, Math.cos(u * Math.PI / 2)) ** 1.1 - (wyrmHash(Math.floor(X / 14 + s), i) - 0.5) * 9 - wyrmNoise(X * 0.2, i + 30) * 3; });
        dither(c, cx - hw, VIEW_H - 70, hw * 2, 76, (X, Y) => {
          const d = Y - top(X);
          if (d < 0) return null;
          const cell = wyrmHash(Math.floor(X / 14 + s), Math.floor((Y + X * 0.2) / 10) + i);
          return clamp((d < 2 ? 0.95 : 0.5 - d * 0.012 + (cell - 0.5) * 0.36) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
      }
    }
  }

  // Fackel: eiserner Feuerkorb auf dem Stumpf eines Pfeilers, daran Ketten und ein Schädel
  function drawTorch(c, i, t) {
    const b = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    b(-18, -8, 36, 8, '#1c141a'); b(-18, -8, 36, 2, '#6a4a48'); b(-14, -16, 28, 8, '#2a1e26'); b(-14, -16, 28, 2, '#5a4044');
    b(-10, -92, 20, 76, '#2a1e26'); b(-10, -92, 4, 76, '#6a4a4a'); b(-4, -92, 2, 76, '#120c12'); b(4, -92, 2, 76, '#120c12'); b(6, -92, 4, 76, '#1a121a');
    b(-10, -56, 20, 4, '#120c12'); b(-10, -58, 20, 2, '#5a4044');
    b(-14, -100, 28, 8, '#33242c'); b(-14, -100, 28, 2, '#8a5c50'); b(-14, -94, 28, 2, '#140d14');
    b(-2, -112, 4, 12, '#140e14');
    c.beginPath(); c.moveTo(-18, -122); c.lineTo(18, -122); c.lineTo(10, -108); c.lineTo(-10, -108); c.closePath(); c.fillStyle = '#1e161c'; c.fill();
    for (const x of [-16, -8, 0, 8, 14]) b(x, -128, 2, 14, '#140e14');
    b(-18, -122, 36, 2, '#a05a3a'); b(-14, -112, 28, 2, '#5a3830');
    if (i % 2) { b(-6, -84, 12, 10, '#8a7a70'); b(-6, -84, 12, 2, '#bcaa9a'); b(-4, -80, 2, 4, '#0a070a'); b(2, -80, 2, 4, '#0a070a'); b(-4, -74, 8, 4, '#7a6a62'); b(-2, -68, 2, 14, '#6e1216'); }
    else { for (let k = 0; k < 5; k++) b(12 + (k % 2) * 2, -110 + k * 6, 2, 4, '#3a2a30'); b(-6, -90, 2, 26, '#5e0c14'); b(0, -90, 2, 14, '#6e1216'); }
    // Flackern in festen Schritten (wie Animationsbilder)
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 10) + i) * 2);
    flame(c, 0, -121, 13, 33 * f, sway, '#c8341a');
    flame(c, 0, -121, 9, 22 * f, sway * 0.8, '#ff8a2a');
    flame(c, 0, -121, 4, 12 * f, sway * 0.5, '#fff0b0');
    for (const x of [-12, -4, 4, 10]) b(x, -126, 2, 8, '#2a1a18');
  }

  /* Hoher Vordergrund (frontDense): dunkle Umrisse über die ganze Bildhöhe, selten genug, dass höchstens zwei zugleich
     im Bild stehen. at = Stellen auf der Ebene (Einheiten), draw(x, i) zeichnet einen */
  const DENSE = '#07060a';
  const denseAt = (at, draw) => at.forEach((x, i) => draw(snap(x), i));

  /* =========================================================
     Gemeinsame Pinsel für die neuen Abschnitte
     ========================================================= */
  // senkrechter Verlauf in Farbstufen
  function vgrad(c, x, y0, w, y1, stops, n, atop = false) {
    dither(c, x, y0, w, y1 - y0, (px, py) => (py - y0) / (y1 - y0), bands(stops, n), atop);
  }
  // runder Lichtschein in Farbstufen (Mond, Sonne, Kristalle)
  function halo(c, cx, cy, rad, stops, n = 6) {
    dither(c, cx - rad, cy - rad, rad * 2, rad * 2, (x, y) => Math.hypot(x - cx, y - cy) / rad, bands(stops, n));
  }
  function disc(c, cx, cy, rad, stops, lx = -0.3, ly = -0.35) {
    dither(c, cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4, (x, y) => {
      if (Math.hypot(x - cx, y - cy) > rad) return null;
      return Math.hypot(x - (cx + lx * rad), y - (cy + ly * rad)) / (rad * 1.5);
    }, bands(stops, 6));
  }
  function stars(c, w, n, seed, cols, maxY) {
    const r = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      const b = r(), x = snap(r() * w), y = snap(r() * maxY);
      c.fillStyle = cols[Math.min(cols.length - 1, Math.floor(b * cols.length))];
      c.fillRect(x, y, 2, 2);
    }
  }
  // Ast-Rekursion als Strich (wie der tote Baum der Ruinen)
  function branchTree(c, r, x0, y0, ang, len, wd, d, col, spread = 0.35) {
    c.strokeStyle = col; c.lineCap = 'round';
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    c.lineWidth = Math.max(2.5, wd); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    if (d > 0) {
      branchTree(c, r, x1, y1, ang - spread - r() * 0.35, len * 0.72, wd * 0.65, d - 1, col, spread);
      branchTree(c, r, x1, y1, ang + spread * 0.85 + r() * 0.35, len * 0.68, wd * 0.6, d - 1, col, spread);
    }
    return [x1, y1];
  }
  // Tanne als Stufen-Silhouette; rim = Mondkante links
  function pine(c, x, base, h, col, rim) {
    const tiers = 5;
    for (let y = base - h; y < base - h * 0.08; y += 2) {
      const f = (y - (base - h)) / h;
      const local = (f * tiers) % 1;
      const hw = snap((0.18 + 0.82 * f) * (0.35 + 0.65 * local) * h * 0.2) + 2;
      box(c, x - hw, y, hw * 2, 2, col);
      if (rim) box(c, x - hw, y, 2, 2, rim);
    }
    box(c, x - 2, base - h * 0.1, 4, h * 0.1 + 2, col);
  }
  // Pixel-Schädel (Boden, Totems)
  function skull(c, x, y, s = '#8a8274', hi = '#b0a896') {
    x = snap(x); y = snap(y);
    box(c, x - 4, y - 4, 10, 8, s);
    box(c, x - 4, y - 4, 10, 2, hi);
    box(c, x - 2, y, 2, 2, '#0a080c'); box(c, x + 2, y, 2, 2, '#0a080c');
    box(c, x - 2, y + 4, 6, 2, s);
  }
  // Geröll und Knochen auf dem Boden
  function rubble(c, r, w, n, cols, y0 = 6, y1 = 16) {
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = y0 + r() * (y1 - y0), rx = 2 + r() * 4, ry = 1.5 + r() * 2;
      box(c, x - rx, y - ry, rx * 2, Math.max(2, ry * 2), cols[(r() * cols.length) | 0]);
    }
  }
  function bones(c, r, w, n, col = '#6a6258') {
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = 8 + r() * 14, a = r() * Math.PI, l = 7 + r() * 7;
      c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'square';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); c.stroke();
    }
  }
  // Risse im Boden
  function cracks(c, r, w, n, col) {
    c.strokeStyle = col; c.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      let x = r() * w, y = 6 + r() * 56;
      c.beginPath(); c.moveTo(x, y);
      for (let q = 0; q < 4; q++) { x += r() * 14 - 4; y += r() * 8 - 3; c.lineTo(x, y); }
      c.stroke();
    }
  }
  // Pixel-Flamme (animiert, Zeile für Zeile): Fuß bei x/y, Breite w, Höhe h
  function pixFlame(c, x, y, w, h, t, seed) {
    const layers = [[1, 1, '#a8200c'], [0.7, 0.72, '#ff6a1e'], [0.38, 0.42, '#ffd070']];
    const fl = 0.85 + 0.15 * Math.sin(Math.floor(t * 12) * 1.7 + seed);
    for (const [kw, kh, col] of layers) {
      const H = h * kh * fl;
      for (let k = 0; k < H; k += 2) {
        const f = k / H;
        const sway = Math.round(Math.sin(Math.floor(t * 10) * 0.9 + seed + f * 3) * f * 4);
        const hw = snap((w / 2) * kw * Math.pow(1 - f, 0.7) * (0.85 + 0.15 * Math.sin(seed * 3 + k * 0.4 + Math.floor(t * 10))));
        if (hw > 0) box(c, x - hw + sway, y - k - 2, hw * 2, 2, col);
      }
    }
  }

  // Wolkenbank aus Pixelspalten: gewölbte Oberkante mit Lichtsaum, ausgefranste Unterkante
  function cloudBank(c, r, x, y, w, col, rim, th = 14, under) {
    const bumps = [];
    for (let i = 0, n = 3 + Math.floor(w / 50); i < n; i++) bumps.push([r() * w, 12 + r() * 26, 5 + r() * th]);
    const ph = r() * 9;
    for (let xx = 0; xx < w; xx += 2) {
      let top = 2;
      for (const [p, hw, hh] of bumps) { const d = Math.abs(xx - p) / hw; if (d < 1) top = Math.max(top, hh * Math.sqrt(1 - d * d)); }
      const taper = Math.min(1, xx / 30, (w - xx) / 30);
      const t0 = snap(y - top * taper), b0 = snap(y + 2 + taper * (4 + (Math.sin(xx * 0.19 + ph) > 0.2 ? 4 : 0)));
      if (b0 <= t0) continue;
      box(c, x + xx, t0, 2, b0 - t0, col);
      if (rim && top * taper > 3) box(c, x + xx, t0, 2, 2, rim);
      if (under && b0 - t0 > 6) box(c, x + xx, b0 - 2, 2, 2, under);
    }
  }
  // Mondsichel: Scheibe, aus der ein versetzter Kreis ausgespart wird (Himmel und Schein bleiben sichtbar)
  function crescent(c, cx, cy, rad, stops, ox, oy, k = 0.92) {
    dither(c, cx - rad - 2, cy - rad - 2, rad * 2 + 4, rad * 2 + 4, (x, y) => {
      if (Math.hypot(x - cx, y - cy) > rad || Math.hypot(x - (cx + ox), y - (cy + oy)) < rad * k) return null;
      return Math.hypot(x - (cx - rad * 0.4), y - (cy - rad * 0.4)) / (rad * 1.6);
    }, bands(stops, 6));
  }
  // schräge Lichtbahn (Mondlicht durch Dunst), nur auf schon gedeckte Pixel
  function shaft(c, x, y, w, h, slant, col, a) {
    dither(c, Math.min(x, x + slant) - 2, y, w + Math.abs(slant) + 4, h, (px, py) => {
      const q = (py - y) / h, l = x + slant * q;
      if (px < l || px > l + w) return null;
      return q * 0.8 + Math.abs((px - l) / w - 0.5) * 0.8;
    }, bands([[0, col, a], [0.6, col, a * 0.4], [1, col, 0]], 4), true);
  }
  // Gehenkter am Strick (Silhouette), Kopf zur Seite gekippt
  function hanged(c, x, y, len, col, rim) {
    x = snap(x); y = snap(y);
    box(c, x, y, 2, len, col);
    const by = y + len;
    pixEllipse(c, x + 2, by + 6, 5, 6, col);
    box(c, x - 4, by + 10, 10, 22, col);
    box(c, x - 6, by + 12, 2, 18, col); box(c, x + 6, by + 12, 2, 16, col);
    box(c, x - 4, by + 32, 4, 18, col); box(c, x + 2, by + 32, 4, 20, col);
    box(c, x - 4, by + 50, 4, 2, col);
    if (rim) { box(c, x + 4, by + 2, 2, 8, rim); box(c, x + 4, by + 12, 2, 18, rim); }
  }
  // Käfig an einer Kette, darin Gebeine
  function cage(c, x, y, chain, w, h, col, bone) {
    x = snap(x); y = snap(y); w = snap(w);
    for (let k = 0; k < chain; k += 6) box(c, x, y + k, 2, 4, col);
    const top = y + chain;
    box(c, x - 2, top - 2, 6, 4, col);
    box(c, x - w / 2 + 2, top + 2, w - 4, 2, col);
    box(c, x - w / 2, top + 4, w, 2, col); box(c, x - w / 2, top + h, w + 2, 2, col);
    for (let k = 0; k <= w; k += 6) box(c, x - w / 2 + k, top + 4, 2, h, col);
    if (bone) {
      skull(c, x - 2, top + h - 6, bone, bone);
      box(c, x - w / 2 + 4, top + h - 2, w - 8, 2, bone);
      for (let k = 0; k < 3; k++) box(c, x + 4 + k * 4, top + h - 10 + k * 2, 2, 6, bone);
    }
  }
  // Spinnennetz: Speichen und Ringe zwischen zwei Winkeln
  function web(c, x, y, rad, col, a0, span) {
    c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'butt';
    const n = 5, pts = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + span * i / (n - 1);
      pts.push([Math.cos(a), Math.sin(a)]);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + pts[i][0] * rad, y + pts[i][1] * rad); c.stroke();
    }
    for (let ring = 0.32; ring < 1; ring += 0.28) {
      c.beginPath();
      pts.forEach(([dx, dy], i) => { const px = x + dx * rad * ring, py = y + dy * rad * ring + 3 * ring; if (i) c.lineTo(px, py); else c.moveTo(px, py); });
      c.stroke();
    }
  }
  // Pfahl mit aufgespießtem Schädel
  function pike(c, x, base, h, col, bone, hi) {
    x = snap(x);
    box(c, x - 2, base - h, 4, h, col);
    box(c, x - 1, base - h - 10, 2, 10, '#5a5054');
    skull(c, x, base - h + 6, bone, hi);
  }

  /* ---------- Live-Bausteine (Fx-Hooks, Einheiten; ox/oy = Lage der Ebene) ---------- */
  // Augenpaare im Dunkel: blinzeln, verlöschen und tauchen wieder auf
  function blinkEyes(c, list, t, ox, oy) {
    for (const e of list) {
      const x = ox + e.x;
      if (x < -20 || x > VIEW_W + 20) continue;
      const vis = Math.sin(t * e.sp + e.s * 7.3);
      if (vis < -0.35) continue;
      const ph = (t * 0.37 + e.s) % 1;
      const shut = ph < 0.035 || (ph > 0.07 && ph < 0.09);
      const dx = Math.round(Math.sin(t * 0.21 + e.s * 3)) * 2 * (e.look || 0);
      const y = oy + e.y;
      if (shut) { box(c, x - 2 + dx, y + 2, 4, 2, e.dim); box(c, x + e.gap - 2 + dx, y + 2, 4, 2, e.dim); continue; }
      const half = vis < -0.1, ew = e.w || 2;
      box(c, x + dx, y + (half ? 2 : 0), ew, half ? 2 : 4 - (e.w ? 0 : 2), e.col);
      box(c, x + e.gap + dx, y + (half ? 2 : 0), ew, half ? 2 : 4 - (e.w ? 0 : 2), e.col);
      if (!half && e.glow) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25;
        box(c, x - 2 + dx, y - 2, e.gap + 6, 6, e.col);
        c.restore();
      }
    }
  }
  // Flatterer (Fledermäuse, Krähen) auf Bahnen über den Himmel; o: n, y0, y1, sp, size, col, seed
  function flyers(c, t, ox, oy, o) {
    const span = VIEW_W + 240;
    for (let i = 0; i < o.n; i++) {
      const sd = o.seed + i * 1.618;
      const sp = o.sp * (0.7 + ((i * 37) % 10) / 20) * (i % 3 ? 1 : -1);
      let x = ((sd * 733 + t * sp) % span + span) % span - 120;
      const y = oy + o.y0 + ((i * 97) % 100) / 100 * (o.y1 - o.y0) + Math.sin(t * 1.3 + sd * 2) * 14;
      if (o.circle) {            // kreisen um einen Punkt (Krähen über dem Feld)
        const a = t * o.sp / 90 * (i % 2 ? 1 : -1) + sd * 2;
        x = o.circle[0] + Math.cos(a) * (60 + (i * 23) % 80);
        const yy = oy + o.circle[1] + Math.sin(a) * (16 + (i * 7) % 20);
        wing(c, x + ox, yy, Math.floor(t * 7 + i * 3) % 2, o.size, o.col);
        continue;
      }
      wing(c, x, y, Math.floor(t * (o.flap || 8) + i * 3) % 2, o.size, o.col);
    }
  }
  function wing(c, x, y, up, s, col) {
    x = snap(x); y = snap(y);
    box(c, x - 2, y, 4, 2, col);
    if (up) { box(c, x - 2 - 2 * s, y - 2, 2 * s, 2, col); box(c, x + 2, y - 2, 2 * s, 2, col); if (s > 1) { box(c, x - 4 - 2 * s, y - 4, 2, 2, col); box(c, x + 2 + 2 * s, y - 4, 2, 2, col); } }
    else { box(c, x - 2 - 2 * s, y + 2, 2 * s, 2, col); box(c, x + 2, y + 2, 2 * s, 2, col); }
  }
  // Fensterlicht, das flackert und ab und zu ganz erlischt; list: {x, y, w, h, s}
  function flickerWins(c, list, t, ox, oy, cols) {
    for (const wn of list) {
      const x = ox + wn.x;
      if (x < -40 || x > VIEW_W + 40) continue;
      const k = Math.floor(t * 6 + wn.s * 11);
      const f = Math.sin(k * 1.7 + wn.s * 5) + Math.sin(k * 0.31 + wn.s);
      if (f < -1.3) continue;
      box(c, x, oy + wn.y, wn.w, wn.h, f > 0.9 ? cols[2] : f > -0.4 ? cols[1] : cols[0]);
    }
  }

  /* =========================================================
     FINSTERWALD – Welle 6–10: der Galgenbaum
     Ein riesiger toter Baum auf der Lichtung, an seinen Ästen Gehenkte, Käfige und Kokons; der Mond steht hinter dem Galgenast
     ========================================================= */
  // Fuß des Baums auf der fernen Ebene, Mond am Himmel. In der Arenamitte hängt der Galgenast genau vor der Scheibe
  const GALLOWS = { x: 722, foot: 398, moon: [508, 176, 66], shrine: [676, 392] };
  const WOOD = {
    far: bands([[0, '#040807'], [0.2, '#0a1311'], [0.42, '#16241f'], [0.64, '#2e4538'], [0.84, '#728e6c'], [1, '#d6e6b8']], 12),
    near: bands([[0, '#040706'], [0.25, '#0b130f'], [0.5, '#17241b'], [0.75, '#2f4430'], [1, '#6f8c5e']], 10),
    body: bands([[0, '#040606'], [0.3, '#0e1513'], [0.6, '#2a352c'], [1, '#a8bc90']], 8),
    silk: bands([[0, '#101a18'], [0.3, '#2c3e38'], [0.62, '#647c70'], [1, '#dcead0']], 9),
  };
  /* Rundholz: gebogene, sich verjüngende Röhren mit Tiefe, einzeln eingetragen und zusammen beleuchtet. Für Stämme, Wurzeln, Äste
     und hängende Leiber. path([[x, y, Halbmesser, Tiefe], …]); paint(c, Farbreihe, { moon: [x, y], … }) */
  function timber(x0, y0, w, h) {
    const W = w >> 1, H = h >> 1, N = W * H;
    const Z = new Float32Array(N).fill(-1e6), NX = new Float32Array(N), NY = new Float32Array(N), U = new Float32Array(N), A = new Float32Array(N), T = new Float32Array(N);
    function seg(a, b, u0, seed, rough, tone) {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 0.01, m = Math.max(a[2], b[2]) * (1 + rough) + 2;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - x0) / 2)), i1 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + m - x0) / 2));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - y0) / 2)), j1 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + m - y0) / 2));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const X = x0 + i * 2 + 1 - a[0], Y = y0 + j * 2 + 1 - a[1], q = clamp((X * dx + Y * dy) / (len * len), 0, 1);
        const px = X - dx * q, py = Y - dy * q, d = Math.hypot(px, py), r0 = lerp(a[2], b[2], q);
        if (d > r0 * (1 + rough) + 1) continue;
        const side = X * dy - Y * dx > 0 ? 1 : -1, u = u0 + q * len;
        const r = Math.max(1.05, r0 * (1 + rough * (wyrmNoise(u * 0.045 + seed, side * 5 + seed) + wyrmNoise(u * 0.16 + seed, side * 9) * 0.6 - 0.8) * 1.25));
        if (d > r) continue;
        const s = d / r, z = lerp(a[3] || 0, b[3] || 0, q) + Math.sqrt(1 - s * s) * r, k = j * W + i;
        if (z <= Z[k]) continue;
        Z[k] = z; NX[k] = px / r; NY[k] = py / r; U[k] = u + seed * 37; A[k] = side * Math.asin(s); T[k] = r0 > 5 ? tone : -tone;
      }
    }
    return {
      path(pts, { seed = 1, rough = 0.16, tone = 1 } = {}) {
        const at = (i) => pts[clamp(i, 0, pts.length - 1)], out = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const P0 = at(i - 1), P1 = at(i), P2 = at(i + 1), P3 = at(i + 2), n = Math.max(2, Math.ceil(Math.hypot(P2[0] - P1[0], P2[1] - P1[1]) / 9));
          for (let k = i ? 1 : 0; k <= n; k++) {
            const q = k / n;
            out.push([0, 1, 2, 3].map((d) => {
              const p1 = P1[d] || 0, p2 = P2[d] || 0;
              if (d > 1) return lerp(p1, p2, q);
              return 0.5 * (2 * p1 + (p2 - P0[d]) * q + (2 * P0[d] - 5 * p1 + 4 * p2 - P3[d]) * q * q + (3 * p1 - P0[d] - 3 * p2 + P3[d]) * q * q * q);
            }));
          }
        }
        let u = 0;
        for (let i = 0; i < out.length - 1; i++) { seg(out[i], out[i + 1], u, seed, rough, tone); u += Math.hypot(out[i + 1][0] - out[i][0], out[i + 1][1] - out[i][1]); }
        return out;
      },
      // kahle Zweige: knicken bei jeder Gabelung
      twig(r, x, y, a, len, rad, depth, seed) {
        const a1 = a + (r() - 0.5) * 0.7, mx = x + Math.cos(a) * len * 0.5, my = y + Math.sin(a) * len * 0.5, ex = mx + Math.cos(a1) * len * 0.5, ey = my + Math.sin(a1) * len * 0.5;
        this.path([[x, y, rad], [mx, my, rad * 0.8], [ex, ey, rad * 0.55]], { seed: seed + depth, rough: 0.1 });
        if (depth <= 0) return;
        const s = r() < 0.5 ? -1 : 1;
        this.twig(r, ex, ey, a1 + s * (0.3 + r() * 0.4), len * (0.62 + r() * 0.2), rad * 0.55, depth - 1, seed + 3);
        this.twig(r, mx, my, a - s * (0.5 + r() * 0.5), len * (0.45 + r() * 0.25), rad * 0.5, depth - 1, seed + 7);
      },
      /* moon: Ort des Lichts (dahinter: es fasst nur die Kanten), reach: wie weit es trägt, fill: matter Schein von vorn, bark: Stärke der
         Rinde, fire: [x, y, Reichweite] = Feuerschein in eigener Farbreihe (fireCols), fog(x, y) = Dunst 0…1 als Aufhellung */
      paint(c, cols, { moon, reach = 300, fill = 0.3, bark = 1, rim = 1, fire = null, fireCols = null, fog = null }) {
        const lit = (X, Y, L, back) => {
          const k = ((Y - y0) >> 1) * W + ((X - x0) >> 1), z = Z[k];
          const nx = NX[k], ny = NY[k], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const lx = L[0] - X, ly = L[1] - Y, l = Math.hypot(lx, ly) || 1, ux = lx / l, uy = ly / l;
          let e = Math.max(0, (nx * ux + ny * uy) * (1 - back * 0.1) - nz * back + (1 - back) * 0.25);
          for (const s of [4, 9, 16]) {      // was davor liegt, wirft Schatten
            const i = Math.round((X + ux * s - x0) / 2), j = Math.round((Y + uy * s - y0) / 2);
            if (i >= 0 && j >= 0 && i < W && j < H && Z[j * W + i] > z + 3 + s * 0.5) { e *= 0.35; break; }
          }
          return e * Math.exp(-l / L[2]);
        };
        dither(c, x0, y0, w, h, (X, Y) => {
          const k = ((Y - y0) >> 1) * W + ((X - x0) >> 1);
          if (k < 0 || k >= N || Z[k] < -1e5) return null;
          const nx = NX[k], ny = NY[k], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), thick = T[k] > 0;
          let grain = 1;
          if (bark && thick) {
            const g = wyrmNoise(A[k] * 5.2 + 40, U[k] * 0.03) * 0.65 + wyrmNoise(A[k] * 11 + 9, U[k] * 0.07) * 0.35;
            grain = 1 + bark * (Math.abs(g - 0.5) < 0.045 ? -0.62 : (g - 0.5) * 1.5);
          }
          const front = Math.max(0, -nx * 0.15 - ny * 0.45 + nz * 0.72) * fill;
          return clamp((0.04 + front) * grain * Math.abs(T[k]) + lit(X, Y, [moon[0], moon[1], reach], 0.42) * 1.5 * rim * (0.6 + 0.4 * grain) + (fog ? fog(X, Y) : 0), 0, 1);
        }, cols);
        if (fire) dither(c, x0, y0, w, h, (X, Y) => {
          const k = ((Y - y0) >> 1) * W + ((X - x0) >> 1);
          if (k < 0 || k >= N || Z[k] < -1e5) return null;
          return clamp(lit(X, Y, fire, 0.05) * 1.25, 0, 1);
        }, fireCols, true);
      },
    };
  }
  const WOOD_FIRE = bands([[0, '#5a2a10', 0], [0.25, '#5a2a10', 0.45], [0.6, '#8a4a1c', 0.55], [1, '#d08a40', 0.7]], 7);
  // Seide: Speichen zu Ankerpunkten, dazwischen durchhängende Fäden
  function silkWeb(c, cx, cy, anchors, rings, col, hi) {
    c.lineCap = 'butt'; c.lineWidth = 2;
    c.strokeStyle = col;
    for (const [x, y] of anchors) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); }
    for (let k = 1; k <= rings; k++) {
      const q = k / (rings + 0.6);
      c.strokeStyle = k % 2 ? col : hi;
      c.beginPath();
      anchors.forEach(([x, y], i) => {
        const px = lerp(cx, x, q), py = lerp(cy, y, q);
        if (!i) { c.moveTo(px, py); return; }
        const [ox, oy] = anchors[i - 1], qx = lerp(cx, ox, q), qy = lerp(cy, oy, q);
        c.quadraticCurveTo(lerp((px + qx) / 2, cx, 0.16), lerp((py + qy) / 2, cy, 0.16) + 2, px, py);
      });
      c.stroke();
    }
  }
  // Tanne im Dunst: ausgefranste Lagen, unten geht sie in die Nebelfarbe über
  function mistFir(c, x, base, h, seed, cols, moonX) {
    const s = x < moonX ? 1 : -1, wide = h * 0.19, tiers = 6 + (seed % 3);
    const half = (y, side) => {
      const f = (y - base + h) / h;
      if (f < 0) return -1;
      const q = f * tiers + wyrmHash(seed, side + 5) * 0.5, l = q - Math.floor(q);
      return 1 + (0.06 + 0.94 * f) * (0.3 + 0.7 * l) * wide * (0.7 + 0.55 * wyrmHash(Math.floor(q), seed + side)) + (wyrmHash(y >> 1, seed + side * 3) - 0.5) * 4;
    };
    dither(c, x - wide * 1.5, base - h, wide * 3, h, (X, Y) => {
      const d = X - x, hw = half(Y, d > 0 ? 1 : 0);
      if (Math.abs(d) > hw) return null;
      const f = (Y - base + h) / h, edge = d * s > hw - 3 ? 0.2 * (1 - f) : 0;
      return clamp(0.05 + f * f * 0.95 + edge + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 0.1, 0, 1);
    }, cols);
  }

  /* Was an den Ästen hängt: fertige kleine Bilder mit dem Strick oben, die forestFarFx zeilenweise pendeln lässt.
     L = Länge des Stricks, lx/ly = Richtung zum Mond */
  function hangPic(kind, L, lx, ly, seed, s = 1, dye = { rope: '#1c2620', body: WOOD.body, noose: '#4a5a44' }) {
    const w = 56, h = Math.ceil((L + 66 * s) / 2) * 2, m = w / 2;
    const { c: cv } = makeLayer(w, h, (c) => {
      const T = timber(0, 0, w, h), light = { moon: [m + lx, L + 20 + ly], reach: 420, fill: 0.34, bark: 0 };
      const Y = (v) => L + v * s, X = (v) => m + v * s, R = (v) => v * s;
      if (kind === 'cage') {
        cage(c, m, 0, L, 30 * s, 44 * s, '#26342c', '#8a947c');
        box(c, X(-15), L + 6, 2, 40 * s, '#5e785c'); box(c, X(-15), L + 4, 30 * s, 2, '#5e785c');
        return;
      }
      box(c, m - 1, 0, 2, L + 4, kind === 'silk' ? '#7a9488' : dye.rope);
      if (kind === 'silk') {
        T.path([[X(0), Y(0), R(2)], [X(0), Y(8), R(7)], [X(1), Y(22), R(10)], [X(0), Y(38), R(8)], [X(-1), Y(50), R(3)], [X(0), Y(56), 1.2]], { seed, rough: 0.1 });
        T.paint(c, WOOD.silk, Object.assign(light, { fill: 0.5 }));
        for (let y = Y(4); y < Y(50); y += 5) dither(c, m - 14, y - 4, 28, 10, (px, py) => (Math.abs(py - y - (px - m) * (Math.floor(y) % 2 ? 0.22 : -0.18)) < 1 ? 0 : null), bands([[0, '#c4d6bc', 0.55], [1, '#c4d6bc', 0.55]], 2), true);
        if (seed % 2) { box(c, X(-4), Y(14), 3, 3, '#0a100e'); box(c, X(3), Y(14), 3, 3, '#0a100e'); box(c, X(-2), Y(20), 5, 2, '#0a100e'); }      // ein Gesicht drückt sich durch
        else { T.path([[X(8), Y(20), R(2.4)], [X(14), Y(28), R(2)], [X(15), Y(38), 1.4]], { seed }); T.paint(c, WOOD.silk, light); }                      // ein Arm hängt heraus
        return;
      }
      // Gehenkter: Kopf zur Seite gekippt, Arme schlaff oder auf dem Rücken, zerlumpter Rock
      const k = seed % 2 ? 1 : -1;
      T.path([[X(k * 4), Y(7), R(5.4), 3], [X(k * 3), Y(9), R(4.6), 3]], { seed, rough: 0.04 });
      T.path([[X(0), Y(15), R(6.2)], [X(0), Y(24), R(6.6)], [X(-k), Y(32), R(5.6)]], { seed, rough: 0.08 });
      for (const a of [-1, 1]) {
        T.path([[X(a * 6), Y(15), R(2.9), 1], [X(a * 8.5), Y(25), R(2.4), 1], [X(a * 7.5), Y(37), R(1.9), 1]], { seed: seed + a });
        T.path([[X(a * 3 - k), Y(32), R(3.6)], [X(a * 4), Y(44), R(3)], [X(a * 3.4), Y(55), R(2.3)], [X(a * 4 + k * 1.5), Y(58), R(2.2)]], { seed: seed + a * 2 });
      }
      T.paint(c, dye.body, light);
      dither(c, m - 14, Y(26), 28, 22 * s, (px, py) => {
        const v = (py - Y(26)) / (22 * s), hem = 0.55 + wyrmHash(Math.floor(px / 4), seed) * 0.5;
        if (v > hem || Math.abs(px - m) > (6 + v * 5) * s) return null;
        return (px - m) * Math.sign(lx) > (4 + v * 5) * s ? 0.75 : 0.18 + wyrmNoise(px * 0.3, seed) * 0.25;
      }, dye.body);
      box(c, X(k * 2) - 3, Y(12), 8, 2, dye.noose);      // Schlinge
    });
    return cv;
  }
  // [Art, x auf der Ebene, Stricklänge, Größe]; die Höhe kommt vom Ast
  const HANGING = [
    ['silk', 446, 34, 0.8], ['man', 486, 30, 0.95], ['cage', 530, 44, 0.9], ['man', 570, 26, 1], ['man', 604, 58, 0.95], ['silk', 640, 30, 1],
    ['man', 796, 36, 1], ['silk', 828, 62, 0.95], ['cage', 866, 30, 0.95], ['man', 908, 40, 0.85],
  ];
  let hanging = [], mawPic = null;

  function forestSky(c, w, h) {
    const [mx, my, mr] = GALLOWS.moon;
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.007, y * 0.018) - 0.5) * 0.2, bands([
      [0, '#03060a'], [0.35, '#081214'], [0.65, '#10211f'], [0.85, '#1a322e'], [1, '#28443b'],
    ], 11));
    stars(c, w, 70, 13, ['#2e3c3a', '#4a5a56', '#8a9a92'], h * 0.42);
    halo(c, mx, my, 340, [[0, '#cfe4b4', 0.5], [0.22, '#94bc98', 0.32], [0.5, '#5a8a74', 0.16], [1, '#2e5048', 0]], 9);
    disc(c, mx, my, mr, [[0, '#fbfbe4'], [0.45, '#e2eac4'], [0.75, '#b4c89c'], [1, '#7c987c']]);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {      // Meere und Krater
      if (Math.hypot(x - mx, y - my) > mr - 3) return null;
      const n = wyrmNoise(x * 0.045 + 3, y * 0.05 + 8) * 0.7 + wyrmNoise(x * 0.12, y * 0.12) * 0.3;
      return n > 0.52 ? (n - 0.52) * 4 : null;
    }, bands([[0, '#b8ca9e', 0.5], [1, '#8ea684', 0.9]], 4));
    // Wolkenschleier, die am Mond ausfransen
    dither(c, 0, 60, w, 230, (x, y) => {
      const n = wyrmNoise(x * 0.012 + y * 0.01, y * 0.05 + 4) * 0.65 + wyrmNoise(x * 0.035, y * 0.11 + 9) * 0.35, d = Math.hypot(x - mx, y - my);
      const k = (n - 0.54) * 5 * Math.min(1, Math.abs(y - 60) / 40, (290 - y) / 60);
      return k <= 0 || (d < mr + 4 && n < 0.66) ? null : clamp(k, 0, 1);
    }, bands([[0, '#16302c', 0.35], [1, '#0a1716', 0.85]], 5));
  }

  function forestFar(c, w, h) {
    const r = mulberry32(31), { x: tx, foot } = GALLOWS, [mx0, my] = GALLOWS.moon, mx = mx0 + 72;      // Mond aus Sicht der Ebene, Kamera in der Mitte
    // drei Lagen Tannen, je ferner, desto heller im Dunst; über der Lichtung bleiben sie niedrig
    const open = (x) => 1 - 0.55 * Math.exp(-(((x - 640) / 210) ** 2));
    const LAYERS = [
      [368, 70, 60, 15, [[0, '#162828'], [0.5, '#1c3231'], [1, '#223c39']]],
      [386, 96, 80, 21, [[0, '#0d1a19'], [0.5, '#132523'], [1, '#1b302e']]],
      [406, 130, 110, 34, [[0, '#070f0f'], [0.5, '#0b1817'], [1, '#132523']]],
    ];
    LAYERS.forEach(([base, h0, h1, step, stops], n) => {
      const cols = bands(stops, 7);
      for (let x = -20; x < w + 20; x += step * (0.5 + r())) {
        const o = open(x);
        if (n === 2 && Math.abs(x - tx) < 210) continue;
        mistFir(c, snap(x), base, (h0 + r() * h1) * o, 11 + ((r() * 900) | 0), cols, mx);
      }
      dither(c, 0, base - 70, w, 100, (x, y) => Math.abs(y - base + 6) / 60 + (wyrmNoise(x * 0.012, y * 0.05 + n * 7) - 0.5) * 0.7,
        bands([[0, '#3e5a58', 0.26], [0.5, '#324b49', 0.13], [1, '#263e3c', 0]], 6), true);
    });
    // Hügel der Lichtung, mit Gras am Kamm; darauf der Baum
    const hill = perLine((x) => 414 - 24 * Math.exp(-(((x - tx) / 150) ** 2)) + Math.sin(x * 0.02) * 3 + (wyrmNoise(x * 0.4, 3) - 0.5) * 7);
    const knoll = (off, k) => dither(c, 0, 370, w, h - 370, (x, y) => {
      const d = y - hill(x) - off;
      if (d < 0) return null;
      const near = Math.exp(-Math.abs(x - mx) / 330);
      return clamp((d < 3 ? 0.5 + near * 0.4 : 0.3 * near + 0.12 - d / 260 + (wyrmNoise(x * 0.06, y * 0.16) - 0.5) * 0.26) * k, 0, 1);
    }, WOOD.far);
    knoll(0, 1);

    const T = timber(tx - 340, -20, 600, 460), P = (pts, seed, rough, tone) => T.path(pts, { seed, rough, tone });
    // Äste: hinten zuerst, der lange nach links ist der Galgen
    const bough = P([[tx, 214, 20, -4], [tx - 40, 160, 16, 2], [tx - 100, 128, 12.5, 4], [tx - 160, 122, 10, 4], [tx - 222, 130, 7.5, 4], [tx - 272, 122, 5, 4], [tx - 306, 98, 2.4, 4]], 3, 0.2);
    const right = P([[tx + 4, 206, 19, -4], [tx + 54, 160, 14, 0], [tx + 112, 142, 10, 0], [tx + 166, 148, 6.5, 0], [tx + 206, 134, 3, 0]], 5, 0.2);
    P([[tx, 190, 19], [tx - 8, 130, 14], [tx + 14, 76, 9.5], [tx + 2, 28, 6], [tx + 16, -18, 4]], 7, 0.18);
    P([[tx - 6, 142, 11], [tx - 50, 92, 7.5], [tx - 96, 70, 5.4], [tx - 134, 38, 3.4], [tx - 150, 0, 1.8]], 9, 0.16);
    P([[tx + 8, 108, 10], [tx + 58, 80, 6.6], [tx + 94, 44, 4.4], [tx + 138, 14, 2.4]], 11, 0.16);
    P([[tx + 14, 262, 14], [tx + 50, 236, 11], [tx + 76, 232, 9]], 13, 0.14);                             // abgebrochener Aststumpf
    const rt = mulberry32(57);
    for (const [line, up] of [[bough, 1], [right, 1]]) for (let i = 9; i < line.length - 1; i += 4) T.twig(rt, line[i][0], line[i][1], -Math.PI / 2 + (rt() - 0.5) * 1.7 * up, 26 + rt() * 24, Math.max(1.8, line[i][2] * 0.4), 2, i);
    for (const [x, y, a, l] of [[tx - 306, 98, -2.2, 26], [tx + 206, 134, -0.5, 30], [tx - 134, 38, -2.7, 34], [tx - 92, 70, -2.0, 34], [tx + 94, 44, 0.1, 38], [tx + 138, 14, -0.7, 24], [tx + 10, 78, -2.3, 40], [tx + 4, 34, -0.7, 36], [tx - 48, 94, 2.7, 34]]) T.twig(rt, x, y, a, l, 2.6, 2, 60 + l);
    // Stamm: drei verdrehte Stränge, Wurzeln krallen sich in den Hügel
    P([[tx + 2, foot + 14, 42], [tx - 4, 346, 32], [tx + 5, 290, 27], [tx - 2, 236, 25], [tx + 2, 180, 19]], 1, 0.16);
    P([[tx - 34, foot + 10, 17, 14], [tx - 26, 342, 15, 14], [tx - 4, 286, 13, 20], [tx + 16, 232, 12, 12], [tx + 8, 180, 9, 6]], 15, 0.2);
    P([[tx + 34, foot + 12, 18, 10], [tx + 25, 350, 14, 12], [tx + 22, 298, 11, 8], [tx - 14, 226, 11, 14], [tx - 30, 176, 9, 10]], 17, 0.2);
    for (const [dx, len, rad, dip, z] of [[-30, -120, 13, 12, 8], [-24, -74, 11, 22, 16], [-8, -36, 10, 30, 22], [12, 34, 10, 30, 22], [26, 82, 12, 20, 14], [34, 132, 12, 10, 6]]) {
      P([[tx + dx, 356, rad, z], [tx + dx + len * 0.35, foot - 10, rad * 0.85, z], [tx + dx + len * 0.7, foot + dip * 0.5, rad * 0.55, z], [tx + dx + len, foot + dip, rad * 0.25, z]], 20 + dx, 0.22);
    }
    const [sx, sy] = GALLOWS.shrine;
    T.paint(c, WOOD.far, { moon: [mx, my], reach: 300, fill: 0.24, fire: [sx, sy, 34], fireCols: WOOD_FIRE });
    // Netze zwischen den Ästen
    silkWeb(c, tx - 86, 98, [[tx - 128, 40], [tx - 92, 72], [tx - 52, 92], [tx - 44, 122], [tx - 74, 134], [tx - 112, 124], [tx - 146, 116]], 5, '#5c7a6c', '#9ab8a0');
    silkWeb(c, tx + 62, 116, [[tx + 16, 92], [tx + 52, 86], [tx + 92, 50], [tx + 108, 134], [tx + 70, 152], [tx + 30, 172], [tx + 12, 130]], 4, '#3e564c', '#6c8a7a');
    // Opfergaben zwischen den Wurzeln: Schädelhaufen und Kerzen der Jäger
    for (const [dx, dy, col] of [[-34, 6, 0], [-22, 4, 1], [-8, 7, 0], [6, 9, 0], [16, 5, 1], [-15, -3, 1], [-28, -2, 0]]) skull(c, sx + dx, sy + dy, col ? '#6e5c40' : '#5a4e3a', col ? '#e0b070' : '#b08850');
    for (const [dx, hh] of CANDLES) { box(c, sx + dx, sy + 6 - hh, 4, hh, '#c0a878'); box(c, sx + dx, sy + 6 - hh, 2, hh, '#f0deb0'); }
    knoll(22, 0.8);
    // Dunst über der Lichtung
    dither(c, 0, 372, w, GROUND_Y - 372, (x, y) => 1 - (y - 372) / 80 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.7, bands([[0, '#3e5a58', 0.26], [0.5, '#324b49', 0.13], [1, '#263e3c', 0]], 6), true);

    mawPic = bakeMaw();
    const yAt = (line, x) => line.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b));
    hanging = HANGING.map(([kind, x, L, s], i) => {
      const p = yAt(x < tx ? bough : right, x), y = snap(p[1] + p[2] * 0.5);
      return { cv: hangPic(kind, L, mx - x, my - y - L, i + 3, s), x: snap(x), y, L, s: i * 1.7, k: kind === 'cage' ? 0.6 : 1 };
    });
  }
  /* Schlund im Stamm: ein Astloch wie ein schreiender Mund, darüber zwei Knoten. Eigenes Bild, das forestFarFx über die Ebene legt:
     Der Schleier der Ferne (HAZE) machte das Schwarz sonst grau */
  const bakeMaw = () => makeLayer(56, 88, (c) => dither(c, 0, 0, 56, 88, (x, y) => {
    const u = x - 28, wob = (wyrmNoise(x * 0.12, y * 0.09) - 0.5) * 0.45;
    const d = Math.hypot((u + (y - 58) * 0.06) / (y > 58 ? 10 : 12), (y - 58) / 23) + wob;
    const e = Math.min(Math.hypot((u + 13) / 7, (y - 20 - (u + 13) * 0.45) / 4.5), Math.hypot((u - 13) / 6.5, (y - 18 + (u - 13) * 0.45) / 4.5)) + wob * 0.5;
    const k = Math.min(d, e);
    if (k > 1.22) return null;
    if (k > 1) return y > 58 || u > 4 ? 0.85 : 0.5;                            // Wulst, unten und rechts im Licht
    return wyrmHash(x >> 2, 3) > 0.62 && Math.abs(y - 58) > 23 * (0.35 + wyrmHash(x >> 2, 5) * 0.4) && d < 1 ? 0.45 : 0;      // Holzsplitter wie Zähne
  }, bands([[0, '#020404'], [0.5, '#1a2822'], [1, '#4a6250']], 7)));
  const CANDLES = [[-42, 12], [-2, 16], [11, 10], [24, 14]];      // [Abstand vom Schrein, Höhe]
  // Pendeln: das Bild wird in Streifen gleicher Verschiebung gezeichnet, damit die Pixel ganz bleiben
  function sway(c, o, x, y, t, amp) {
    const a = (Math.sin(t * 0.9 + o.s) + 0.35 * Math.sin(t * 2.1 + o.s * 3)) * amp * o.k, H = o.cv.height, W = o.cv.width;
    let from = 0, off = 0;
    for (let j = 0; j <= H; j++) {
      const v = snap(a * (j * 2 / 80));
      if (j < H && v === off) continue;
      if (j > from) c.drawImage(o.cv, 0, from, W, j - from, x - W + off, y + from * 2, W * 2, (j - from) * 2);
      from = j; off = v;
    }
  }
  function forestFarFx(c, t, ox, oy) {
    for (const o of hanging) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 5);
    const sx = ox + GALLOWS.shrine[0], sy = oy + GALLOWS.shrine[1];
    CANDLES.forEach(([dx, hh], i) => {
      const f = flick(t, i * 3) > 0.86 ? 6 : 4;
      box(c, sx + dx, sy + 6 - hh - f, 2 + (i % 2) * 2, f, '#ff9a3a'); box(c, sx + dx, sy + 6 - hh - 2, 2, 2, '#fff0b0');
    });
    c.drawImage(mawPic.c, ox + GALLOWS.x - 28, oy + 260, 56, 88);
    // in den Knoten über dem Schlund glimmt es, dann erlischt es wieder
    const ember = Math.round(Math.max(0, Math.sin(t * 0.5)) * 5) / 5;
    if (ember > 0) {
      c.save(); c.globalAlpha = ember * 0.8;
      for (const dx of [-14, 12]) { box(c, ox + GALLOWS.x + dx, oy + 278, 4, 2, '#d85a22'); box(c, ox + GALLOWS.x + dx, oy + 280, 2, 2, '#ffb050'); }
      c.restore();
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05 + Math.round(flick(t, 2) * 4) / 4 * 0.05;
    pixEllipse(c, sx - 8, sy, 46, 24, '#ff8a2a'); pixEllipse(c, sx - 8, sy, 26, 14, '#ffb04a');
    c.restore();
  }
  // Raben kreisen um die Krone
  function forestSkyFx(c, t, ox, oy) {
    flyers(c, t, ox, oy, { n: 6, sp: 26, size: 2, col: '#060a0a', seed: 5, circle: [600, 74] });
  }

  // Augen im Dunkel des Waldes (blinzeln in forestMidFx)
  const forestEyes = [];
  let forestSwing = [];
  function forestMid(c, w, h) {
    const r = mulberry32(47), base = GROUND_Y - 6, moon = [716, 150];
    forestEyes.length = 0; forestSwing = [];
    // Unterholz in zwei Lagen: Laubkuppen mit Mondkante, zur Mitte hin niedrig, damit der Baum frei steht
    const brush = (top, amp, seed, k, cols) => {
      const crown = perLine((x) => top - amp * (0.35 + 0.65 * Math.min(1, Math.abs(x - 720) / 460)) * (0.35 + wyrmNoise(x * 0.018, seed) * 0.9) - Math.abs(Math.sin(x * 0.055 + seed)) * 7 - wyrmHash(x >> 2, seed) * 6);
      dither(c, 0, top - amp * 1.5, w, h - top + amp * 1.5, (x, y) => {
        const d = y - crown(x);
        if (d < 0) return null;
        const leaf = wyrmHash((x + (y >> 2) * 3) >> 2, (y >> 2) + seed * 7);
        return clamp(((d < 3 ? 0.6 : d < 14 ? 0.34 : 0.16) + (leaf - 0.5) * 0.3 * Math.exp(-d / 30)) * k * (0.55 + 0.6 * Math.exp(-Math.abs(x - moon[0]) / 420)), 0, 1);
      }, cols);
    };
    brush(base - 14, 44, 3, 1, bands([[0, '#0a1613'], [0.5, '#183028'], [1, '#4a7058']], 7));
    for (let i = 0; i < 12; i++) {
      const red = r() < 0.4, x = snap(r() * w);
      forestEyes.push({ x, y: snap(base - 18 - r() * (Math.abs(x - 720) > 380 ? 36 : 12)), gap: red ? 8 : 6, col: red ? '#ff4a2a' : '#c8ff6a', dim: '#0a100c', s: r() * 10, sp: 0.2 + r() * 0.3, glow: red, look: 1 });
    }
    // mächtige Stämme nur an den Seiten: Sie rahmen die Lichtung und verdecken weder Mond noch Stamm des Galgenbaums
    const T = timber(0, -20, w + 2, h + 20), rt = mulberry32(91);
    const TR = [[58, 40, 14], [296, 30, -16], [1206, 32, 16], [1362, 42, -10]];
    TR.forEach(([x, R, lean], i) => {
      T.path([[x, base + 10, R * 1.35], [x + lean * 0.2, base - 70, R], [x + lean * 0.9, 250, R * 0.86], [x + lean * 0.6, 120, R * 0.84], [x + lean * 1.5, -30, R * 0.95]], { seed: 30 + i, rough: 0.14 });
      T.path([[x - R * 0.7, base + 8, R * 0.5, R * 0.7], [x - R * 0.4, 330, R * 0.4, R * 0.7], [x + lean * 0.9 + R * 0.3, 190, R * 0.34, R * 0.6], [x + lean + R * 0.1, 60, R * 0.3, R * 0.5]], { seed: 40 + i, rough: 0.2 });
      for (const [k, len, z] of [[-1, 1.9, 6], [1, 2.1, 6], [-0.5, 1.1, 26], [0.6, 1.2, 26]]) T.path([[x + k * R * 0.6, base - 48, R * 0.42, z], [x + k * R * len * 0.7, base - 14, R * 0.3, z], [x + k * R * len * 1.35, base + 6, R * 0.12, z]], { seed: 50 + i * 3 + k, rough: 0.2 });
      const s = x < 720 ? 1 : -1;
      const b = T.path([[x + lean * 0.7, 150, R * 0.42, 4], [x + s * R * 1.9, 100, R * 0.28, 4], [x + s * R * 3.4, 96, R * 0.17, 4], [x + s * R * 4.4, 72, R * 0.08, 4]], { seed: 60 + i, rough: 0.2 });
      for (let q = 6; q < b.length; q += 4) T.twig(rt, b[q][0], b[q][1], (rt() < 0.6 ? -1 : 1) * (0.7 + rt() * 0.9) + (s < 0 ? Math.PI : 0), 24 + rt() * 20, 2.6, 2, q + i);
      T.path([[x - s * R * 0.4, 236, R * 0.34, 4], [x - s * R * 1.6, 206, R * 0.22, 4], [x - s * R * 2.3, 210, R * 0.18, 4]], { seed: 70 + i, rough: 0.2 });
      forestSwing.push({ cv: hangPic(i % 2 ? 'silk' : 'man', 40 + i * 9, moon[0] - x, -120, i + 4, 1.25), x: snap(x + s * R * 2.6), y: 98, s: i * 2.3, k: 1 });
    });
    // gestürzter Stamm, Baumstumpf, knorrige Schösslinge
    T.path([[486, base - 4, 17], [560, base - 12, 16], [650, base - 9, 13], [700, base - 14, 11]], { seed: 81, rough: 0.16 });
    T.twig(rt, 610, base - 20, -1.2, 32, 4, 2, 83); T.twig(rt, 546, base - 24, -1.9, 22, 3.4, 1, 84);
    T.path([[902, base + 8, 26], [900, base - 22, 18], [902, base - 36, 17]], { seed: 86, rough: 0.12 });
    for (const [k, l] of [[-1, 46], [1, 52]]) T.path([[902 + k * 12, base - 12, 8, 8], [902 + k * l * 0.6, base - 2, 5, 8], [902 + k * l, base + 6, 2, 8]], { seed: 87 + k });
    for (const [x, a] of [[424, -1.35], [782, -1.75], [1052, -1.5]]) { T.path([[x, base + 6, 7], [x + Math.cos(a) * 24, base - 26, 5]], { seed: x, rough: 0.2 }); T.twig(rt, x + Math.cos(a) * 24, base - 26, a, 40, 4.4, 3, x); }
    T.paint(c, WOOD.near, { moon, reach: 520, fill: 0.42, rim: 0.85 });
    // Schnittfläche des Stumpfs mit Jahresringen, darin das Beil eines Jägers
    dither(c, 884, base - 46, 36, 14, (x, y) => { const d = Math.hypot((x - 902) / 17, (y - base + 39) / 6); return d > 1 ? null : 0.55 + (Math.floor(d * 5) % 2 ? 0.2 : 0) + (wyrmHash(x >> 1, y) - 0.5) * 0.2; }, WOOD.near);
    c.strokeStyle = '#33281a'; c.lineWidth = 4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(906, base - 40); c.lineTo(930, base - 78); c.stroke();
    hoardPoly(c, 904, base - 40, 0, [[-8, 4], [-4, -12], [8, -8], [6, 2]], ['#141c1a', '#3a4a46', '#a8c0ac']);
    // Netze an den Stämmen
    const silk = ['#2c4038', '#4c665a'];
    silkWeb(c, 152, 146, [[96, 96], [150, 98], [206, 92], [236, 150], [200, 214], [130, 226], [98, 170]], 5, ...silk);
    silkWeb(c, 1116, 150, [[1174, 112], [1110, 100], [1066, 88], [1062, 150], [1100, 206], [1172, 220]], 5, ...silk);
    silkWeb(c, 654, base - 34, [[618, base - 46], [640, base - 60], [690, base - 28], [664, base - 18], [622, base - 22]], 3, ...silk);
    // Pfähle der Jäger mit aufgespießten Schädeln, Speere, Gebeine
    for (const [x, hh] of [[452, 62], [838, 74], [986, 58], [1104, 66]]) pike(c, x, base + 4, hh, '#1a1a12', '#6e7460', '#a8b492');
    c.lineWidth = 3;
    for (const [x, dx] of [[720, 14], [734, -10], [1010, 12]]) { c.strokeStyle = '#2a2418'; c.beginPath(); c.moveTo(x, base + 4); c.lineTo(x + dx, base - 66); c.stroke(); hoardPoly(c, x + dx, base - 66, dx / 70, [[-3, 0], [0, -14], [3, 0]], ['#1a2422', '#5a6e64', '#b4c8b0']); }
    for (const [x, y] of [[120, 3], [350, 4], [520, 2], [760, 4], [876, 5], [1150, 3], [1290, 4]]) skull(c, x, base - y, '#5e6452', '#98a486');
    brush(base + 6, 20, 9, 0.85, bands([[0, '#070d0a'], [0.5, '#101c14'], [1, '#33482e']], 6));
    dither(c, 0, base - 60, w, h - base + 60, (x, y) => Math.abs(y - base + 8) / 46 + (wyrmNoise(x * 0.014, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#4a7464', 0.26], [0.5, '#4a7464', 0.12], [1, '#3a6054', 0]], 5), true);
  }

  /* Waldboden: Erde, Moos und Laub, zum Betrachter hin gröber und dunkler; in Senken steht Wasser (forestWet spiegelt dort) */
  const forestPool = (x, y, h) => wyrmNoise(x * 0.0085 + 21, y / h * 2.1 + 6) * 0.8 + wyrmNoise(x * 0.05, y * 0.12 + 2) * 0.2 - 0.7 - Math.max(0, 0.16 - y / h) * 1.2;      // > 0: Wasser
  function forestWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (forestPool(x, y, h) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function forestGround(c, w, h) {
    const r = mulberry32(77), fade = (y) => 1 - 0.66 * Math.pow(y / h, 0.8);
    const EARTH = bands([[0, '#040504'], [0.3, '#0d100b'], [0.55, '#1c1d12'], [0.8, '#35331e'], [1, '#5e5632']], 9);
    const MOSS = bands([[0, '#050806'], [0.35, '#0f1a10'], [0.65, '#22361e'], [1, '#5c7a3c']], 8);
    const POOL = bands([[0, '#040908'], [0.5, '#0b1a18'], [0.85, '#1e3a34'], [1, '#7ca088']], 7);
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.72 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.6;
      const s = 0.4 + y / h, lump = wyrmNoise(x * 0.03 / s, y * 0.09 / s) - 0.5, grit = wyrmHash(x >> 1, y >> 1) - 0.5;
      return clamp((0.5 + lump * 0.7 + (wyrmNoise(x * 0.16 / s, y * 0.4 / s) - 0.5) * 0.4 + grit * 0.12) * fade(y), 0, 1);
    }, EARTH);
    // Moospolster: Oberkante im Mondlicht
    const moss = (x, y) => wyrmNoise(x * 0.014 + 3, y / h * 2.6 + 11) * 0.65 + wyrmNoise(x * 0.07, y * 0.16) * 0.35 - 0.5;
    dither(c, 0, 0, w, h, (x, y) => {
      const m = moss(x, y);
      if (m < 0 || forestPool(x, y, h) > -0.02) return null;
      return clamp((0.44 + (moss(x, y - 4) < 0 ? 0.4 : 0) + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.34 + (wyrmNoise(x * 0.12, y * 0.3) - 0.5) * 0.4) * fade(y), 0, 1);
    }, MOSS);
    // Laub: liegt in Haufen, einzeln mit Schatten darunter
    const LEAF = [['#6a4a22', '#8e6a30'], ['#4a3218', '#6a4a22'], ['#5a2e16', '#84441e'], ['#3a3a1c', '#5a5a2c']], DIM = [['#2c2010', '#3c2c16'], ['#22180c', '#30220f'], ['#2a160c', '#3a1e10'], ['#1c1e10', '#2a2c18']];
    for (let i = 0; i < 620; i++) {
      const x = snap(r() * w), y = snap(5 + r() * (h - 12)), k = (r() * 4) | 0, big = y > 34 ? 2 : 0;
      if (forestPool(x, y, h) > 0 && r() < 0.8) continue;
      if (wyrmNoise(x * 0.02, y * 0.07 + 30) < 0.42 && r() < 0.75) continue;
      const [mid, hi] = (y > 34 ? DIM : LEAF)[k];
      box(c, x, y + 2, 4 + big, 2, '#070806'); box(c, x, y, 4 + big, 2, mid); box(c, x + (k % 2) * 2, y - (k > 1 ? 2 : 0), 2, 2, hi);
    }
    // Wasser in den Senken: dunkler Spiegel mit hellem Saum oben
    dither(c, 0, 0, w, h, (x, y) => {
      const p = forestPool(x, y, h);
      if (p < 0) return p > -0.022 ? 0.02 : null;
      return forestPool(x, y - 4, h) < 0 ? 0.1 : clamp(0.42 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (forestPool(x, y + 3, h) < 0 ? 0.4 : 0), 0, 1) * (0.5 + 0.5 * fade(y));
    }, POOL);
    // Wurzeln laufen quer durch den Boden
    const T = timber(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      let x = (i + r() * 0.7) * w / 12, y = 10 + r() * 30, R = 3.4 + y * 0.09;
      const dir = r() < 0.5 ? -1 : 1, pts = [[x, y - 2, R * 0.4, -2]];
      const bow = r() < 0.5 ? -1 : 1;
      for (let q = 0; q < 5; q++) { x += dir * (14 + r() * 18); y += (q % 2 ? 1 : -1) * bow * (1 + r() * 8) + r() * 4; pts.push([x, clamp(y, 5, h - 12), R * (1 - q * 0.17), q === 2 ? 1 : -0.5]); }
      T.path(pts, { seed: 130 + i, rough: 0.25 });
      if (r() < 0.7) T.path([pts[2], [pts[2][0] + dir * 22, pts[2][1] + 7, R * 0.5], [pts[2][0] + dir * 46, pts[2][1] + 11, 1.2]], { seed: 160 + i, rough: 0.2 });
    }
    T.paint(c, bands([[0, '#040504'], [0.3, '#15120b'], [0.6, '#352a18'], [0.85, '#665636'], [1, '#a09a6c']], 9), { moon: [w / 2, -900], reach: 2400, fill: 0.5, rim: 0.6 });
    // Pilze in Grüppchen: rote Hüte und solche, die fahl leuchten
    for (let i = 0; i < 13; i++) {
      const x0 = snap((i + 0.15 + r() * 0.7) * w / 13), y0 = snap(12 + r() * 22), pale = i % 3 === 0;
      if (forestPool(x0, y0, h) > -0.02) continue;
      for (let k = 0, n = 2 + ((r() * 3) | 0); k < n; k++) {
        const x = x0 + k * 8 - (k % 2) * 2, y = y0 + ((r() * 3) | 0) * 2, hh = 4 + ((r() * 3) | 0) * 2, s = k ? 2 : 4;
        box(c, x - 2, y, 8, 2, '#050705');
        box(c, x, y - hh, 2, hh, pale ? '#8ab4a0' : '#a89a7a');
        box(c, x - s, y - hh - 2, s * 2 + 2, 2, pale ? '#5aa88a' : '#6a1c14'); box(c, x - s + 2, y - hh - 4, s * 2 - 2, 2, pale ? '#b4f0d0' : '#a8382a');
        if (!pale && s > 2) box(c, x, y - hh - 4, 2, 2, '#e8d0b0');
      }
    }
    bones(c, r, w, 10, '#6a6a54');
    for (let i = 0; i < 4; i++) { const x = (i + 0.2 + r() * 0.6) * w / 4, y = 14 + r() * 12; box(c, x - 6, y + 5, 16, 2, '#050705'); skull(c, x, y, '#6a6a56', '#a4a486'); }
    // Halme an der Bodenkante
    for (let x = 0; x < w; x += 6 + r() * 16) box(c, x, 2, 2, 4 + ((r() * 3) | 0) * 2, r() < 0.4 ? '#5c7a3c' : '#1c2a16');
  }
  function forestMidFx(c, t, ox, oy) {
    blinkEyes(c, forestEyes, t, ox, oy);
    for (const o of forestSwing) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
  }

  // Farnwedel: gebogene Rippe, Fiedern laufen zur Spitze hin aus; die Oberseite fängt etwas Licht
  function fern(c, x, y, len, n, seed, [dark, hi]) {
    for (let k = 0; k < n; k++) {
      const u = n > 1 ? k / (n - 1) * 2 - 1 : 0, L = len * (0.78 + 0.22 * wyrmHash(k, seed)), dx = u * L * 0.95, dy = L * (1 - 0.55 * u * u);
      for (let q = 0; q <= 1; q += 0.045) {
        const X = x + dx * q, Y = y - dy * (1.55 * q - 0.55 * q * q * (1 + Math.abs(u))), leaf = (1 - q) * 13 * Math.min(1, q * 5) + 2;
        box(c, X - 1, Y, 3, 3, dark);
        for (const s of [-1, 1]) for (let e = 0; e < leaf; e += 2) box(c, X + s * e, Y + e * 0.55 - (s === Math.sign(u) ? 0 : e * 0.25), 2, 2, e > leaf - 3 && s < 0 ? hi : dark);
      }
    }
  }
  /* Vordergrund: dunkle Mooshügel, nur der Kamm im Mondlicht. Dazwischen im Wechsel Wurzeln, Hirschschädel, Pilze, Fangeisen und Farn;
     alles bleibt unter den Füßen (FRONT_TOP) */
  function forestFront(c) {
    const r = mulberry32(103), base = VIEW_H + 6, FERN = ['#050a07', '#22341f'];
    const HEAP = bands([[0, '#020302'], [0.45, '#070c08'], [0.8, '#182416'], [1, '#4c6638']], 8);
    const BARK = bands([[0, '#020302'], [0.4, '#0a0d09'], [0.75, '#26301f'], [1, '#6c7c50']], 8), BONE = bands([[0, '#050604'], [0.35, '#24241a'], [0.7, '#5e5a42'], [1, '#aca47e']], 8);
    const W = Math.ceil(FRONT_SPAN / 2) * 2 + 200, top0 = FRONT_TOP - 2;
    const wood = timber(0, top0, W, VIEW_H - top0 + 2), bone = timber(0, top0, W, VIEW_H - top0 + 2), late = [];
    const N = 10;
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 80, fx = x + 100, s = i % 2 ? 1 : -1;
      switch (i % 5) {
        case 0:                                                                                     // Wurzelbogen mit Netz
          wood.path([[fx - 62, base + 6, 13], [fx - 38, VIEW_H - 46, 11], [fx + 6, VIEW_H - 62, 9], [fx + 44, VIEW_H - 38, 8], [fx + 66, base + 4, 7]], { seed: 200 + i, rough: 0.22 });
          wood.path([[fx - 34, VIEW_H - 48, 7, 4], [fx - 14, VIEW_H - 30, 5, 4], [fx - 8, base + 4, 4, 4]], { seed: 210 + i, rough: 0.2 });
          wood.path([[fx + 10, VIEW_H - 62, 5], [fx + 26, VIEW_H - 72, 3], [fx + 44, VIEW_H - 74, 1.6]], { seed: 220 + i, rough: 0.2 });
          late.push(() => silkWeb(c, fx + 20, VIEW_H - 26, [[fx - 10, VIEW_H - 32], [fx + 2, VIEW_H - 52], [fx + 26, VIEW_H - 48], [fx + 46, VIEW_H - 28], [fx + 40, VIEW_H - 6]], 3, '#1a2620', '#34463a'));
          break;
        case 1: {                                                                                   // Hirschschädel, das Geweih bleibt flach
          const y = VIEW_H - 24;
          bone.path([[fx - s * 14, y - 12, 13], [fx, y - 6, 11], [fx + s * 18, y + 6, 7], [fx + s * 32, y + 14, 5]], { seed: 230 + i, rough: 0.06 });
          for (const [k, z] of [[-1, 3], [1, -4]]) {
            const ax = fx - s * 18 + k * 8;
            bone.path([[ax, y - 22, 4.4, z], [ax + k * 24 - s * 6, y - 34, 3.8, z], [ax + k * 48 - s * 8, y - 36, 3, z], [ax + k * 68, y - 46, 1.4, z]], { seed: 240 + i + k, rough: 0.12 });
            bone.path([[ax + k * 22, y - 34, 3, z], [ax + k * 26, y - 50, 1.3, z]], { seed: 250 + i }); bone.path([[ax + k * 44, y - 36, 2.8, z], [ax + k * 44, y - 52, 1.3, z]], { seed: 252 + i });
          }
          late.push(() => { pixEllipse(c, fx - s * 2, y - 10, 5, 5, '#030403'); box(c, fx + s * 25, y + 8, 4, 4, '#030403'); });
          break;
        }
        case 2:                                                                                     // Pilze, groß und nah, mit fahlem Rand
          late.push(() => [[-26, 40, 15], [4, 60, 22], [30, 34, 13]].forEach(([dx, hh, hw], n) => {
            const X = fx + dx, Y = VIEW_H - hh;
            dither(c, X - 5, Y, 10, hh + 4, (px) => 0.3 + (px < X - 2 ? 0.35 : 0), BARK);
            dither(c, X - hw, Y - hw * 0.7, hw * 2, hw, (px, py) => {
              const u = (px - X) / hw, v = (py - Y) / (hw * 0.7);
              if (v > 0.12 + 0.1 * Math.abs(u) || u * u + v * v > 1) return null;
              const spot = wyrmHash(Math.floor((px + n * 7) / 7), Math.floor(py / 5)) > 0.8 ? 0.25 : 0;
              return clamp(0.22 + (u * u + v * v > 0.76 && v < -0.1 ? 0.5 : 0) + spot - u * 0.12, 0, 1);
            }, bands([[0, '#030605'], [0.4, '#0e1e1a'], [0.75, '#2c5a4c'], [1, '#8cd0b0']], 7));
          }));
          break;
        case 3:                                                                                     // Fangeisen der Jäger und ein Speer
          late.push(() => {
            const y = VIEW_H - 16, IRON = ['#040504', '#1a201c', '#64746a'];
            for (const k of [-1, 1]) {
              const at = (q) => [fx + k * (6 + Math.sin(q * Math.PI / 2) * 34), y - 2 - (1 - Math.cos(q * Math.PI / 2)) * 34];
              litLine(c, [0, 0.25, 0.5, 0.75, 1].map(at), 5, IRON);
              for (let q = 0.3; q <= 1.01; q += 0.175) { const [X, Y] = at(q); hoardPoly(c, X, Y, 0, [[-4, 3], [-k * 15, -5], [4, -4]], ['#040504', '#38443c', '#9cac9c'], 2); }
            }
            litLine(c, [[fx - 46, y], [fx + 46, y]], 5, IRON); litLine(c, [[fx + 46, y], [fx + 62, y + 8], [fx + 80, y + 4], [fx + 96, y + 14]], 3, IRON);
            litLine(c, [[fx - 70, base], [fx - 40, VIEW_H - 58]], 4, ['#030403', '#17150c', '#4a4228']); hoardPoly(c, fx - 40, VIEW_H - 58, 0.46, [[-5, 2], [0, -18], [5, 2]], IRON, 2);
          });
          break;
        default: late.push(() => { fern(c, fx + 34, base, 62, 5, i, FERN); fern(c, fx - 20, base, 72, 7, i + 9, FERN); });
      }
    }
    wood.paint(c, BARK, { moon: [W / 2, -1400], reach: 5000, fill: 0.34, rim: 0.7 });
    bone.paint(c, BONE, { moon: [W / 2, -1400], reach: 5000, fill: 0.62, rim: 0.5, bark: 0.3 });
    late.forEach((f) => f());
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 60, hh = 24 + r() * 14;
      for (const [dx, hw, k, s] of [[10, 118 + r() * 30, 1, 0], [170, 96, 0.66, 3]]) {
        const cx = x + dx, top = perLine((X) => base - hh * k * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 1.1 - wyrmNoise(X * 0.06, i * 7 + s) * 7 - wyrmHash(X >> 1, i + s) * 5);
        dither(c, cx - hw, VIEW_H - 64, hw * 2, 70, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.9 : 0.6 - d * 0.02 + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 0.3 * Math.max(0, 1 - d / 26)) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
      }
      if (i % 5 !== 4) fern(c, x + 196, base, 36 + r() * 12, 5, i + 30, FERN);
    }
  }

  /* Laterne: knorriger Pfahl aus einem toten Ast, daran hängt eine eiserne Laterne; am Stamm Seil, Schädel oder Rune.
     Einmal gebacken (lightPic), die Flamme hinter dem Glas entsteht je Bild neu (forestLight). Fuß = (44, 172) */
  let forestLamps = null;
  const forestLightPic = (i) => (forestLamps || bakeLamps())[i % 2];
  const bakeLamps = () => (forestLamps = [0, 1].map((n) => bowlPic(makeLayer(104, 178, (c) => {
    const X = 44, Y = 172, T = timber(0, 0, 104, 178), IRON = ['#080a0a', '#2c3230', '#7c8a80'];
    const cols = bands([[0, '#080706'], [0.3, '#1e1a12'], [0.6, '#463a26'], [0.85, '#8a7044'], [1, '#e0b468']], 10);
    T.path([[X - 1, Y + 2, 9], [X - 5, Y - 34, 6.5], [X + 2 + n * 2, Y - 78, 5.8], [X - 4, Y - 120, 5.4], [X - 1, Y - 150, 4.6], [X - 9, Y - 168, 2]], { seed: 300 + n, rough: 0.24 });
    T.path([[X - 3, Y - 138, 4.4, 1], [X + 8, Y - 153, 4, 1], [X + 22, Y - 154, 3.4, 1], [X + 33, Y - 160, 1.6, 1]], { seed: 304 + n, rough: 0.2 });
    T.path([[X - 3, Y - 108, 2.6, 3], [X + 6, Y - 128, 2.4, 3], [X + 15, Y - 150, 2.2, 3]], { seed: 308 + n, rough: 0.16 });
    for (const [dx, z] of [[-24, 3], [-12, 6], [13, 6], [25, 3]]) T.path([[X - 1, Y - 18, 5, z], [X + dx * 0.55, Y - 7, 4, z], [X + dx, Y + 1, 1.6, z]], { seed: 312 + dx, rough: 0.2 });
    T.path([[X - 3, Y - 92, 3.4, 2], [X - 15, Y - 104 - n * 6, 2.4, 2], [X - 19, Y - 118 - n * 6, 1.2, 2]], { seed: 320 + n });
    T.paint(c, cols, { moon: [X + 22, Y - 126], reach: 70, fill: 0.44, rim: 1, bark: 0.8 });
    // Kette und Laterne (Glas bei 15…29 / −136…−118, siehe light in js/biomes.js)
    for (let k = 0; k < 8; k += 4) box(c, X + 21, Y - 152 + k, 2, 2, '#7c8a80');
    hoardPoly(c, X + 22, Y - 138, 0, [[-10, 0], [-5, -7], [5, -7], [10, 0]], IRON, 2);
    box(c, X + 12, Y - 138, 20, 2, IRON[2]); box(c, X + 12, Y - 118, 20, 4, IRON[1]); box(c, X + 12, Y - 118, 20, 2, IRON[2]); box(c, X + 18, Y - 114, 8, 2, IRON[1]);
    box(c, X + 12, Y - 136, 2, 18, IRON[1]); box(c, X + 30, Y - 136, 2, 18, IRON[1]);
    // Seilwicklung, Schädel bzw. eingeritzte Rune
    for (let k = 0; k < 4; k++) box(c, X - 9, Y - 66 + k * 4, 15, 2, k % 2 ? '#8a7650' : '#5a4a2e');
    if (n) skull(c, X - 3, Y - 78, '#8a8468', '#d8cca0');
    else { box(c, X - 3, Y - 98, 2, 16, '#e08a3a'); box(c, X - 7, Y - 94, 10, 2, '#a85a24'); box(c, X - 5, Y - 86, 8, 2, '#a85a24'); }
    for (let k = 0; k < 16; k++) box(c, X - 24 + k * 3, Y - 2 - (k * 7 % 5), 2, 6, k % 3 ? '#26361c' : '#4c6a30');      // Gras am Fuß
  }), 22, 86)));
  function forestLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6;
    c.fillStyle = f > 0.9 ? '#ffc864' : '#f0a63e'; c.fillRect(14, -136, 16, 18);
    c.fillStyle = '#c8742a'; c.fillRect(14, -136, 16, 2); c.fillRect(14, -120, 4, 2); c.fillRect(26, -120, 4, 2);
    c.fillStyle = '#2c3230'; c.fillRect(21, -136, 2, 4);
    flame(c, 22, -119, 4, 13 * f, Math.round(Math.sin(Math.floor(t * 10) + i)), '#fff4c0');
  }

  /* Dornenhecke (Arena-Objekt, gezeichnet in js/render.js): verschlungene Ranken mit fingerlangen Dornen, Blutrosen und Beeren.
     Zwei Fassungen, 124 × 60, Fuß = (62, 56) */
  let hedgePics = null;
  const thornHedge = (i) => (hedgePics || (hedgePics = [0, 1].map((n) => bowlPic(makeLayer(124, 62, (c) => {
    const X = 62, Y = 56, r = mulberry32(401 + n * 8), hw = 46;
    const CANE = bands([[0, '#070906'], [0.3, '#1c2214'], [0.6, '#44502a'], [0.85, '#7e8c48'], [1, '#c4cc84']], 9), LEAF = bands([[0, '#060a06'], [0.4, '#16280f'], [0.75, '#35561f'], [1, '#76a03c']], 7);
    // dichtes Laub im Innern
    dither(c, X - hw - 4, Y - 32, hw * 2 + 8, 34, (x, y) => {
      const u = (x - X) / (hw + 3), top = Y - 27 * Math.pow(Math.max(0, 1 - u * u), 0.42) + (wyrmNoise(x * 0.12, 7 + n) - 0.5) * 13;
      if (Math.abs(u) > 1 || y < top) return null;
      const leaf = wyrmHash((x + (y >> 2) * 3) >> 2, (y >> 2) + n * 50);
      return clamp(0.3 - (y - top) * 0.012 + (leaf - 0.5) * 0.4 + (y - top < 3 ? 0.2 : 0), 0, 1);
    }, LEAF);
    const T = timber(0, 0, 124, 62), spikes = [];
    // vier dicke Ranken, die sich überkreuzen; die Dornen stehen nach außen ab
    for (const [k, a, b, hh, R] of n ? [[0, -46, 28, 40, 4.4], [1, 44, 2, 30, 3.8], [2, -28, 46, 20, 3.4], [3, 6, -44, 26, 3.2]] : [[0, -44, 6, 36, 4.2], [1, 40, -14, 40, 4], [2, -20, 44, 28, 3.6], [3, 14, -46, 24, 3.4]]) {
      const A = X + a, B = X + b;
      const line = T.path([[A, Y + 2, R, k], [A + (B - A) * 0.12, Y - hh * 0.75, R * 0.95, k], [A + (B - A) * 0.5, Y - hh, R * 0.85, k + 1], [A + (B - A) * 0.88, Y - hh * 0.62, R * 0.7, k], [B, Y - 2, R * 0.5, k]], { seed: 410 + k + n * 20, rough: 0.16 });
      for (let q = 2; q < line.length - 1; q += 2) {
        const [x0, y0] = line[q - 1], [x1, y1] = line[q + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, s = (x1 > x0 ? 1 : -1) * (q % 6 === 4 ? -1 : 1);
        spikes.push([line[q][0], line[q][1], (y1 - y0) / l * s, -(x1 - x0) / l * s, line[q][2]]);
      }
    }
    T.paint(c, CANE, { moon: [X - 20, -60], reach: 400, fill: 0.72, rim: 0.7, bark: 0 });
    for (const [x, y, nx, ny, R] of spikes) {      // breiter Ansatz, helle Spitze
      const L = R + 9;
      for (let q = R - 1; q < L; q += 1) { const wd = q < R + 3 ? 4 : 2; box(c, x + nx * q - wd / 2, Math.min(Y - 2, y + ny * q) - wd / 2, wd, wd, q > L - 4 ? '#fff4cc' : q < R + 3 ? '#8a7648' : '#d0c08c'); }
    }
    // Blutrosen und Beeren
    for (const [dx, dy] of n ? [[-12, 34], [2, 13], [36, 9]] : [[-32, 11], [8, 34], [26, 14]]) {
      const x = X + dx, y = Y - dy;
      pixEllipse(c, x, y, 6, 5, '#3a060a'); pixEllipse(c, x, y - 1, 5, 4, '#8a1418'); box(c, x - 3, y - 4, 4, 2, '#d83a30'); box(c, x + 1, y - 1, 2, 2, '#d83a30'); box(c, x - 1, y, 2, 2, '#3a060a');
    }
    for (let k = 0; k < 4; k++) { const x = X - hw + 8 + r() * (hw * 2 - 16), y = Y - 6 - r() * 18; box(c, x, y, 4, 4, '#5a0c10'); box(c, x, y, 2, 2, '#e84a3a'); }
  }), 31, 28))))[Math.abs(Math.round(i)) % 2];

  /* =========================================================
     TOTENMOOR – Welle 11–15: die versunkene Stadt der Blutrufer
     Ein schiefer Mondtempel sinkt in den schwarzen See, in seiner geborstenen Kuppel liegt der Mond. Unter Wasser brennt noch Licht
     ========================================================= */
  // Fuß des Tempels und Wasserlinie auf der fernen Ebene. In der Arenamitte (Kamera 480) liegt der Mond genau in der Bresche der Kuppel
  const SUNK = { x: 622, foot: 396, lean: -0.11, moon: [588, 156, 54] };
  const SUNK_MOON = SUNK.moon[0] + 72;      // Mond aus Sicht der fernen Ebene, Kamera in der Mitte
  const DROWN = {
    far: bands([[0, '#03080a'], [0.18, '#081517'], [0.4, '#143029'], [0.62, '#2c5545'], [0.82, '#75a07a'], [1, '#e2efbc']], 14),
    haze: bands([[0, '#0c1c1c'], [0.4, '#143029'], [0.75, '#214539'], [1, '#3e6c57']], 9),
    near: bands([[0, '#030607'], [0.22, '#0a1514'], [0.48, '#17291f'], [0.72, '#334c35'], [0.9, '#6d8a5c'], [1, '#a8c086']], 12),
    lake: bands([[0, '#03090b'], [0.45, '#07171a'], [0.8, '#0f2c2c'], [1, '#1f4c45']], 9),
    ghost: bands([[0, '#1c8a70', 0], [0.4, '#1c8a70', 0.28], [0.75, '#3cc8a0', 0.42], [1, '#9affdc', 0.6]], 7),
    shroud: bands([[0, '#0a1212'], [0.3, '#26342e'], [0.62, '#5c6e5c'], [1, '#c4d0a8']], 9),
  };
  /* Runder Bau mit Tiefe: Halbmesser R(v) über der Höhe v, um lean geneigt, von unten gesehen (Gesimse wölben sich nach oben und
     zeigen ihre dunkle Unterseite; tilt < 0: von oben, die Deckfläche ist zu sehen). tex(ang, v, r, d) = Helligkeit dazu (Zahl) oder
     [Wert] für eine feste, d = Abstand von der Achse; cut(ang, v) = dort fehlt die
     Wand, man sieht hinein und durch. key = Licht (rechts, oben, vorn) */
  function rotunda(c, o) {
    const { x, foot, h, R, tex, cut } = o, sl = Math.sin(o.lean || 0), cl = Math.cos(o.lean || 0), T = o.tilt ?? 0.24, Rm = o.rad + 2;
    const n0 = Math.hypot(...o.key), key = o.key.map((v) => v / n0), low = o.low ?? 0;
    const reach = Rm + Math.abs(sl) * (h + 30);
    dither(c, x - reach, foot - h - Rm * Math.abs(T) - 8, reach * 2, h + Rm * Math.abs(T) + 10 + low, (X, Y) => {
      const dx = X - x, dy = Y - foot, a = dx * cl + dy * sl, b = dx * sl - dy * cl;
      if (Y > foot + low || Math.abs(a) > Rm) return null;
      for (let z = Rm; z > 0; z -= 1.5) {
        const v = b - T * z;
        if (v > h) continue;
        const r = R(v);
        if (r < 0.5 || a * a + z * z > r * r) continue;
        const ang = Math.atan2(a, z);
        if (cut && cut(ang, v)) {
          if (!cut(ang - 0.07 * Math.sign(key[0]), v) || !cut(ang, v - 4)) return 0.6;      // Bruchkante im Licht
          const back = -Math.sqrt(Math.max(0, r * r - a * a)), vb = b - T * back;
          if (vb > h || R(vb) < Math.abs(a) || cut(Math.PI - ang, vb)) return null;
          return clamp(0.1 + (o.inner || 0) * Math.exp(-Math.max(0, vb - o.innerV) / 40) + (masonry(ang * r, vb, 18, 9, 7, 0.2) - 0.1) * 0.5, 0, 1);
        }
        const s = clamp((R(v + 1.5) - R(v - 1.5)) / 3, -4, 4), nl = Math.hypot(1, s), nx = a / r / nl, ny = -s / nl, nz = z / r / nl;
        const lit = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]), k = tex(ang, v, r, Math.hypot(a, z));
        if (Array.isArray(k)) return k[0];
        return clamp((0.05 + lit * 0.62 + nz * 0.07 - (ny < -0.5 ? 0.06 : 0)) * (0.55 + k * 1.5) + (o.add || 0), 0, 1);
      }
      return null;
    }, o.cols);
  }
  // Rundbogen: Abstand nach innen (> 0 = in der Öffnung); hw = halbe Breite, v0…v1 = Sohle und Kämpfer
  const roundArch = (u, v, hw, v0, v1) => (v < v0 ? v - v0 : v < v1 ? hw - Math.abs(u) : hw - Math.hypot(u, v - v1));
  // n Bögen rund um den Bau: [Abstand nach innen, seitliche Lage, Nummer]
  function archRing(ang, v, r, n, hw, v0, v1, turn = 0) {
    const q = (ang + turn) / (Math.PI * 2) * n, i = Math.floor(q), u = (q - i - 0.5) * Math.PI * 2 / n * r;
    return [roundArch(u, v, hw, v0, v1), u, i];
  }
  // Quader, Algenbahnen unter den Gesimsen, Risse, helle Wasserränder über dem See
  function drownedStone(ang, v, r, seed, bw = 16, bh = 8) {
    const u = ang * r, weed = wyrmNoise(u * 0.16 + seed, v * 0.014) * 0.7 + wyrmNoise(u * 0.4, v * 0.03 + seed) * 0.3;
    const crack = Math.abs(wyrmNoise(u * 0.028 + seed * 3, v * 0.034) - 0.5) < 0.011 ? -0.3 : 0;
    const tide = v < 34 ? 0.1 * Math.sin(v * 0.9 + wyrmNoise(u * 0.05, 2) * 3) * (1 - v / 34) - 0.1 * (1 - v / 34) : 0;
    return masonry(u, v + 900, bw, bh, seed, 0.36) + crack + tide - Math.max(0, weed - 0.56) * 1.3;
  }

  /* ---- Mondtempel: zwei Säulengeschosse, Tambour, Rippenkuppel; oben rechts ist sie aufgebrochen ---- */
  const TEMPLE = { h: 262, rad: 140, dome: 172 };
  const templeR = (v) => {
    if (v < 74) return 124;
    if (v < 86) return 130 + Math.floor((v - 74) / 4) * 3;
    if (v < 132) return 96;
    if (v < 143) return 101 + Math.floor((v - 132) / 4) * 3;
    if (v < TEMPLE.dome - 8) return 79;
    if (v < TEMPLE.dome) return 87;
    const q = (v - TEMPLE.dome) / 88;
    return q < 1 ? 84 * Math.sqrt(1 - q * q) : 0;
  };
  const templeCut = (ang, v) => {
    // links steht die Schale noch hoch, rechts ist sie bis auf den Tambour herausgebrochen; hinten bleibt etwas mehr stehen
    const s = Math.sin(ang), w = (wyrmNoise(ang * 4 + 30, 6) - 0.5) * 30 + (wyrmNoise(ang * 13 + 9, v * 0.12) - 0.5) * 12;
    return v + w > 188 + 78 * clamp(0.16 - s * 1.05, 0, 1.2) + (Math.cos(ang) < 0 ? 9 : 0);
  };
  function templeTex(ang, v, r) {
    if (v < 74) {                              // Säulenhalle: hohe Bögen, davor Halbsäulen
      const [g, u, i] = archRing(ang, v, r, 20, 11.5, -40, 44);
      if (g > 0) return g < 2.4 ? [u < 0 ? 0.5 : 0.16] : [Math.max(0.02, 0.2 - v / 260) * (wyrmHash(i, 5) > 0.5 ? 1 : 0.4)];
      if (g > -3.4) return 0.62;
      const e = 19.5 - Math.abs(u);
      return e < 4.4 ? 0.58 - (e / 4.4) * 0.1 + (v > 60 && v < 66 ? 0.3 : 0) : drownedStone(ang, v, r, 3);
    }
    if (v < 86) return (v - 74) % 4 < 1.4 ? 0.1 : 0.5 + (Math.floor(ang * r / 5) % 2 ? 0.16 : 0);
    if (v < 132) {                             // Galerie: Zwillingsfenster, dazwischen Mondsicheln
      const [g, u, i] = archRing(ang, v, r, 26, 6.4, 94, 114, 0.1);
      if (g > 0) return g < 1.8 ? [u < 0 ? 0.46 : 0.14] : [0.03];
      if (g > -2.2) return 0.6;
      const m = Math.hypot(Math.abs(u) - 11.6, v - 123);
      if (i % 2 && m < 4.6 && Math.hypot(Math.abs(u) - 13, v - 124.6) > 3.8) return 0.95;
      return drownedStone(ang, v, r, 5, 14, 7);
    }
    if (v < 143) return (v - 132) % 4 < 1.4 ? 0.1 : 0.55;
    if (v < TEMPLE.dome - 8) { const [g, u] = archRing(ang, v, r, 24, 5, 146, 153); return g > 0 ? [g < 1.6 && u < 0 ? 0.4 : 0.03] : drownedStone(ang, v, r, 7, 12, 6); }
    if (v < TEMPLE.dome) return (v - TEMPLE.dome) % 4 > -1.4 ? 0.12 : 0.6;
    // Kuppel: Rippen, dazwischen Schuppen aus Bleiplatten
    const n = 18, q = ang / (Math.PI * 2) * n, f = Math.abs(q - Math.floor(q) - 0.5) * 2;
    if (f > 0.84) return 0.72;
    if (f > 0.76) return 0.12;
    const row = Math.floor(v / 7), tile = Math.floor(q * 4 + (row & 1) * 0.5);
    return 0.36 + (wyrmHash(tile, row) - 0.5) * 0.24 + (v - row * 7 < 1.5 ? -0.2 : 0) - Math.max(0, wyrmNoise(q * 3, v * 0.02) - 0.55) * 1.2;
  }

  // schlanke Türme: Ring mit Balkon, Fensterspirale; cap = 'onion' | 'cone' | null (abgebrochen)
  function sunkTower(c, x, foot, rad, h, lean, cap, seed, cols, o = {}) {
    const side = x < SUNK_MOON ? 1 : -1, belt = h * 0.68;
    const R = (v) => {
      if (v > h) {
        const q = (v - h) / (rad * (cap === 'cone' ? 3.4 : 2.7));
        if (!cap || q > 1) return 0;
        return cap === 'cone' ? (q < 0.05 ? rad * 1.25 : rad * 1.2 * (1 - q)) : q < 0.55 ? rad * (0.92 + 0.42 * Math.sin((q / 0.55) * Math.PI) ** 0.8) : Math.max(1, rad * 0.9 * (1 - (q - 0.55) / 0.45) ** 1.7);
      }
      if (v > h - 6) return rad * 1.18;
      if (Math.abs(v - belt) < 5) return rad * 1.34;
      if (v > belt - 12 && v < belt) return rad * (1.02 + (v - belt + 12) * 0.024);
      return rad * (1.1 - 0.12 * clamp(v / h, 0, 1));
    };
    const top = cap ? h + rad * (cap === 'cone' ? 3.4 : 2.7) : h;
    rotunda(c, {
      x, foot, h: top, rad: rad * 1.36, lean, R, cols, low: o.low, add: o.add, key: [side * 0.8, 0.4, 0.2], inner: 0, innerV: 0,
      cut: cap ? null : (ang, v) => v + (wyrmNoise(ang * 3 + seed, 4) - 0.5) * h * 0.34 + (wyrmNoise(ang * 9, seed) - 0.5) * 12 > h * 0.84,
      tex(ang, v, r) {
        if (v > h) return cap === 'cone' ? 0.34 + (Math.floor(v / 5) % 2 ? 0.12 : 0) + (wyrmHash(Math.floor(ang * r / 5), Math.floor(v / 5)) - 0.5) * 0.24 : 0.34 + (Math.abs(((ang * 12 / Math.PI + 40) % 1) - 0.5) > 0.38 ? 0.3 : 0);
        if (v > h - 6 || Math.abs(v - belt) < 5) return Math.abs(v - belt + 1) < 1 ? 0.1 : 0.55 + (Math.floor(ang * r / 4) % 2 ? 0.14 : 0);
        const turn = Math.floor(v / 40), [g, u] = archRing(ang, v - turn * 40, r, 7, Math.min(5, rad * 0.16), 14, 24, turn * 0.42 + seed);
        if (g > 0) return [g < 1.6 ? 0.42 : 0.03];
        return g > -1.8 ? 0.56 : drownedStone(ang, v, r, seed, 13, 7);
      },
    });
  }
  // Brücke auf Rundbögen; der Steg endet zwischen x0 und x1 abgebrochen (torn = Seite der Bruchstelle)
  function sunkBridge(c, x0, x1, top, foot, torn, seed) {
    litStone(c, x0, top - 12, x1 - x0, foot - top + 12, (X, Y) => {
      const e = torn > 0 ? x1 - X : X - x0;
      if (X < x0 || X > x1 || Y > foot || Y < top - (Math.floor(X / 7) % 3 ? 7 : 3) || e < 5 + wyrmNoise(Y * 0.12, seed) * 24) return null;
      const u = (((X - x0) % 46) + 46) % 46 - 23, g = roundArch(u, foot - Y, 17, -9, foot - top - 32);
      if (g > 0) return g < 2 ? 0.48 : null;
      if (g > -3) return 0.4;
      return masonry(X, Y, 14, 8, seed, 0.3) + (Math.abs(Y - top) < 2 ? 0.24 : 0) - Math.max(0, wyrmNoise(X * 0.2, Y * 0.02) - 0.58);
    }, DROWN.far, SUNK_MOON, 0.34);
  }

  function swampSky(c, w, h) {
    const [mx, my, mr] = SUNK.moon;
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.006, y * 0.016) - 0.5) * 0.2, bands([
      [0, '#03070b'], [0.35, '#071417'], [0.65, '#0d2523'], [0.86, '#18392f'], [1, '#27503d'],
    ], 12));
    stars(c, w, 60, 17, ['#22362f', '#40564a', '#7e9684'], h * 0.36);
    halo(c, mx, my, 330, [[0, '#d8e8a8', 0.5], [0.2, '#9cc094', 0.32], [0.5, '#4e8a6e', 0.16], [1, '#1f5044', 0]], 10);
    disc(c, mx, my, mr, [[0, '#fbfbdc'], [0.45, '#e4ecb8'], [0.75, '#b2c890'], [1, '#71946c']], 0.2, -0.3);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {
      if (Math.hypot(x - mx, y - my) > mr - 3) return null;
      const n = wyrmNoise(x * 0.05 + 13, y * 0.055 + 2) * 0.7 + wyrmNoise(x * 0.13, y * 0.13) * 0.3;
      return n > 0.53 ? (n - 0.53) * 4 : null;
    }, bands([[0, '#b8cc94', 0.5], [1, '#8aa67c', 0.9]], 4));
    // Dunstbänke: weich ausgefranst, vor der Scheibe nur hauchdünn
    dither(c, 0, 40, w, 270, (x, y) => {
      const n = wyrmNoise(x * 0.009 + y * 0.012, y * 0.045 + 14) * 0.65 + wyrmNoise(x * 0.03, y * 0.11 + 2) * 0.35, d = Math.hypot(x - mx, y - my);
      const k = (n - 0.52) * 4.6 * Math.min(1, (y - 40) / 50, (310 - y) / 70);
      return k <= 0 || d < mr + 3 ? null : clamp(k * Math.min(1, (d - mr) / 50), 0, 1);
    }, bands([[0, '#15352e', 0.3], [0.6, '#0c211f', 0.6], [1, '#081716', 0.85]], 6));
  }

  let sunkLights = [], sunkDeep = [];      // brennende Fenster über und unter Wasser: [x, y, Breite, Höhe, Zufall]
  function swampFar(c, w, h) {
    const { x: tx, foot, lean } = SUNK, r = mulberry32(41);
    // ferne Türme im Dunst
    for (const [x, rad, hh, ln, cap] of [[30, 13, 120, -0.06, 'onion'], [128, 17, 84, 0.1, null], [268, 12, 150, 0.05, 'cone'], [430, 15, 118, -0.12, 'onion'], [812, 14, 146, 0.09, 'cone'], [846, 18, 90, -0.05, null], [1000, 12, 170, 0.06, 'onion'], [1076, 19, 104, -0.09, null]]) sunkTower(c, x, foot, rad, hh, ln, cap, (x * 7) % 31, DROWN.haze, { add: 0.12 });
    dither(c, 0, foot - 170, w, 170, (x, y) => (y - foot + 170) / 170 + (wyrmNoise(x * 0.01, y * 0.03) - 0.5) * 0.5, bands([[0, '#3c6e5a', 0], [0.5, '#2c5a4a', 0.16], [1, '#3c6e5a', 0.42]], 6), true);
    // Brücken vom Tempel zu den Türmen, beide geborsten
    sunkBridge(c, 748, 880, foot - 62, foot, -1, 4);
    sunkBridge(c, 330, 482, foot - 54, foot, 1, 9);
    // vordere Türme: jeder sinkt in eine andere Richtung
    sunkTower(c, 330, foot, 27, 168, -0.15, 'cone', 3, DROWN.far);
    sunkTower(c, 902, foot, 30, 190, 0.17, 'onion', 11, DROWN.far);
    sunkTower(c, 1016, foot, 38, 112, -0.07, null, 19, DROWN.far);
    sunkTower(c, 84, foot, 34, 136, 0.08, null, 23, DROWN.far);
    // eine Kuppel, von der nur noch die Kappe herausragt
    const cap = (x, rad, hh, ln, seed) => rotunda(c, {
      x, foot, h: hh, rad, lean: ln, tilt: 0.1, cols: DROWN.far, key: [x < SUNK_MOON ? 0.8 : -0.8, 0.5, 0.15], R: (v) => (v < 0 ? rad : rad * Math.sqrt(Math.max(0, 1 - (v / hh) ** 2))),
      tex(ang, v) { const q = ang * 16 / Math.PI / 2, f = Math.abs(q - Math.floor(q) - 0.5) * 2; return f > 0.82 ? 0.7 : 0.34 + (wyrmHash(Math.floor(q * 3), Math.floor(v / 6) + seed) - 0.5) * 0.26 + ((v + 60) % 6 < 1.4 ? -0.18 : 0); },
    });
    cap(208, 60, 50, 0.1, 2); cap(768, 38, 30, -0.12, 5);
    // der Tempel
    rotunda(c, { x: tx, foot, h: TEMPLE.h, rad: TEMPLE.rad, lean, R: templeR, tex: templeTex, cut: (ang, v) => v > 150 && templeCut(ang, v), cols: DROWN.far, key: [0.72, 0.5, 0.3], inner: 0.34, innerV: 168 });
    // Efeu und Algen hängen von den Simsen
    const at = (a, v) => [tx + a * Math.cos(lean) + v * Math.sin(lean), foot + a * Math.sin(lean) - v * Math.cos(lean)];
    for (let i = 0; i < 54; i++) {
      const low = i % 2, rr = low ? 132 : 104, a = (r() * 2 - 1) * rr * 0.98, z = Math.sqrt(rr * rr - a * a), [X, Y] = at(a, (low ? 76 : 134) + 0.24 * z), L = 8 + r() * r() * 46;
      for (let k = 0; k < L; k += 2) box(c, X + snap(Math.sin(k * 0.12 + i) * 1.6), Y + k, k < L * 0.5 && i % 3 ? 4 : 2, 2, k % 6 < 2 ? '#2c5545' : '#0c1f1b');
    }
    // Lichter, die nie jemand angezündet hat
    sunkLights = [];
    for (const [i, n, rr, v0, wd, hh] of [[-2, 20, 124, 14, 8, 26], [1, 20, 124, 10, 8, 30], [3, 20, 124, 16, 8, 24], [-5, 26, 96, 98, 6, 12], [0, 26, 96, 98, 6, 12], [4, 26, 96, 98, 6, 12]]) {
      const ang = (i + 0.5) / n * Math.PI * 2 - (n === 26 ? 0.1 : 0), [X, Y] = at(Math.sin(ang) * rr, v0 + 0.24 * Math.cos(ang) * rr);
      sunkLights.push([snap(X), snap(Y), wd * Math.max(0.4, Math.cos(ang)), hh, r() * 9]);
    }
    for (const [X, Y] of [[314, 318], [932, 262], [922, 318], [1012, 340], [92, 322]]) sunkLights.push([X, Y, 4, 10, r() * 9]);
    dither(c, 0, foot - 90, w, 90, (x, y) => {      // Geisterschein steigt aus dem Wasser an den Mauern hoch
      const d = foot - y;
      return clamp(Math.exp(-d / 26) * (0.5 + 0.5 * Math.exp(-(((x - tx) / 210) ** 2))) + (wyrmNoise(x * 0.05, y * 0.06) - 0.5) * 0.2, 0, 1);
    }, DROWN.ghost, true);

    // der See: dunkel, dann das Spiegelbild der Stadt zeilenweise, zum Ufer hin unruhiger
    dither(c, 0, foot, w, h - foot, (x, y) => clamp(0.86 - (y - foot) / 70 + (wyrmNoise(x * 0.01, y * 0.2) - 0.5) * 0.3 + 0.2 * Math.exp(-(((x - SUNK_MOON) / 90) ** 2)), 0, 1), DROWN.lake);
    for (let y = 0; y < 66; y += 2) {
      const off = snap((wyrmNoise(y * 0.35, 8) - 0.5) * (3 + y * 0.32)), src = Math.round((foot - 2 - y * 2.5) / 2);
      if (src < 0) break;
      c.globalAlpha = 0.6 * (1 - y / 84);
      c.drawImage(c.canvas, 0, src, c.canvas.width, 1, off, foot + y, c.canvas.width * 2, 2);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 150; i++) { const q = r(), y = snap(foot + 2 + q * q * 56), l = 6 + q * 34 * r(); box(c, r() * w, y, l, 2, r() < 0.45 ? '#2a5c50' : r() < 0.6 ? '#143430' : '#04100f'); }
    // tief unten: Fenster versunkener Häuser
    sunkDeep = [];
    for (let i = 0; i < 26; i++) { const x = snap(r() * w), y = snap(foot + 12 + r() * 36); sunkDeep.push([x, y, 4 + ((r() * 3) | 0) * 2, 4, r() * 9]); }
    dither(c, 0, foot - 34, w, 60, (x, y) => 1 - Math.abs(y - foot + 2) / 32 + (wyrmNoise(x * 0.013, y * 0.05) - 0.5) * 0.7, bands([[0, '#5a9a80', 0], [0.5, '#4a8a72', 0.1], [1, '#8ac0a0', 0.32]], 5), true);
  }
  // Fenster glimmen, Mondlicht zittert auf dem See, Totenlichter treiben, ab und zu bricht ein Rücken durch die Fläche
  function swampFarFx(c, t, ox, oy) {
    const foot = oy + SUNK.foot;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, wd, hh, s] of sunkLights) {
      const p = Math.round((0.5 + 0.5 * Math.sin(t * 0.7 + s)) * 5) / 5, X = ox + x, Y = oy + y;
      if (X < -20 || X > VIEW_W + 20) continue;
      c.globalAlpha = 0.1 + p * 0.14; pixEllipse(c, X, Y - hh / 2, wd + 6, hh * 0.7 + 4, '#2ab890');
      c.globalAlpha = 0.25 + p * 0.5; box(c, X - wd / 2, Y - hh, wd, hh, '#48d8ac'); box(c, X - wd / 2, Y - hh * 0.45, wd, hh * 0.45, '#b4ffe0');
    }
    for (const [x, y, wd, hh, s] of sunkDeep) {
      const p = Math.sin(t * 0.5 + s * 3) + 0.4 * Math.sin(t * 1.7 + s);
      if (p < -0.4) continue;
      const X = ox + x + snap(Math.sin(t * 1.1 + s) * 3);
      c.globalAlpha = 0.2 + 0.16 * p; box(c, X, oy + y, wd, hh, '#48d8ac'); box(c, X - 2, oy + y + hh + 2, wd + 4, 2, '#1c8a70');
    }
    const mx = SUNK.moon[0];
    for (let k = 0; k < 26; k++) {      // Mondstraße: folgt dem Mond, nicht der Ebene
      const wob = snap(Math.sin(t * 1.9 + k * 1.7) * (3 + k * 0.5)), len = 26 + k * 0.9 + Math.sin(t * 2.6 + k * 2.3) * 16;
      c.globalAlpha = 0.34 * (1 - k / 34); box(c, mx - len / 2 + wob, foot + 2 + k * 2, len, 2, k % 3 ? '#8aa870' : '#dcecb0');
    }
    c.restore();
    for (let i = 0; i < 12; i++) {      // Totenlichter auf kleinen Schalen
      const x = snap(((i * 101 + t * (1.4 + (i % 3))) % 1160) - 30 + ox), y = snap(foot + 8 + (i * 29) % 26 + Math.sin(t * 0.9 + i * 2) * 1.4), f = flick(t, i) > 0.88;
      box(c, x - 4, y, 10, 2, '#0a0f0c'); box(c, x - 2, y - 2, 6, 2, '#5a4a30'); box(c, x, y - (f ? 8 : 6), 2, f ? 6 : 4, '#ffb050'); box(c, x, y - 4, 2, 2, '#fff0c0');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.14; pixEllipse(c, x + 1, y - 3, 10, 7, '#ff9a3a'); c.globalAlpha = 0.3; box(c, x - 1, y + 4, 4, 2, '#ff9a3a'); box(c, x + snap(Math.sin(t * 3 + i)), y + 8, 2, 2, '#c8702a'); c.restore();
    }
    const q = (t % 34) / 7;            // alle 34 s zieht etwas Großes vorbei
    if (q < 1) {
      const n = Math.floor(t / 34), dir = n % 2 ? -1 : 1, x0 = ox + 560 + dir * (q - 0.5) * 260, y0 = foot + 30;
      for (let k = 0; k < 4; k++) {
        const up = Math.sin(clamp(q * 1.6 - k * 0.14, 0, 1) * Math.PI) * (15 - k * 2.5), x = x0 - dir * k * 34;
        if (up < 2) continue;
        for (let j = 0; j < up; j += 2) { const hw = 15 * Math.sqrt(1 - (j / up) ** 2); box(c, x - hw, y0 - j, hw * 2, 2, j > up - 4 ? '#3c6e58' : '#061211'); }
        box(c, x - 2, y0 - up - 4, 4, 6, '#061211'); box(c, x - 22, y0 + 2, 44, 2, '#4a8a74');
      }
    }
  }

  /* ---- Mittelebene ----
     Standbild eines Blutrufers (relief): Kapuze, leere Augen, in den Händen eine Schale, in der noch Geisterfeuer brennt */
  const CALLER = { s: 74, bowl: [0, 0.34, 0.92] };
  function callerDist(px, y, z) {
    const x = Math.abs(px), join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    const wide = 0.33 + Math.max(0, 0.45 - y) * 0.12, fold = 0.05 * Math.sin(Math.atan2(px, z) * 11 + y * 1.2) * clamp((0.4 - y) * 1.6, 0, 1);
    let d = Math.max((Math.hypot(x, z * 1.2) - wide - fold) * 0.8, y - 0.5, -1.7 - y);
    d = join(d, ball(0, 0.46, -0.02, 0.45, 0.24, 0.32), 0.12);
    d = join(d, ball(0, 0.95, 0, 0.3, 0.4, 0.34), 0.12);                             // Kapuze mit Zipfel
    d = join(d, bone(0, 1.16, -0.08, 0.16, 0, 1.44, -0.26, 0.03), 0.1);
    d = carve(d, ball(0, 0.88, 0.32, 0.19, 0.29, 0.24), 0.03);
    let f = ball(0, 0.88, 0.1, 0.155, 0.235, 0.17);                                  // Antlitz im Schatten
    f = carve(f, ball(0.066, 0.92, 0.27, 0.045, 0.05, 0.07), 0.02); f = carve(f, ball(0, 0.75, 0.25, 0.05, 0.03, 0.05), 0.02);
    d = Math.min(d, f);
    d = join(d, bone(0.38, 0.44, 0.02, 0.15, 0.38, 0.1, 0.3, 0.14), 0.08);            // Arme vorgestreckt, die weiten Ärmel hängen herab
    d = join(d, bone(0.38, 0.1, 0.3, 0.14, 0.24, 0.2, 0.62, 0.12), 0.05);
    d = join(d, wyrmBall(x - 0.29, y + 0.06, z - 0.52, 0.09, 0.3, 0.13), 0.06);
    d = Math.min(d, bone(0.23, 0.2, 0.64, 0.06, 0.14, 0.2, 0.86, 0.05));
    const [, by, bz] = CALLER.bowl, bowl = Math.max(ball(0, by, bz, 0.25, 0.18, 0.25), y - by - 0.03);
    return Math.min(d, carve(bowl, ball(0, by + 0.07, bz, 0.2, 0.13, 0.2), 0.02)) * 0.85;
  }
  const caller = relief({
    dist: callerDist, axes: reliefAxes({ yaw: 0.95, pitch: -0.06, roll: 0.06 }), s: CALLER.s, box: { x: -86, y: -122, w: 84, h: 112 }, key: [-0.72, 0.56, 0.42], fill: [0.5, -0.2, 0.8], fillK: 0.2,
    tint(p) {
      const weed = wyrmNoise(p[0] * 9 + p[2] * 7 + 40, p[1] * 1.3 + 9), grain = 0.7 + 0.5 * wyrmNoise(p[2] * 9 + p[0] * 8 + 20, p[1] * 9 + 9);
      return grain * (weed > 0.6 ? 0.5 : 1) * (Math.abs(wyrmNoise(p[0] * 2.1 + p[2] + 12, p[1] * 2.3 + 31) - 0.5) < 0.014 ? 0.3 : 1) * (p[1] < -0.75 ? 0.6 : 1);
    },
  });
  let callerFire = [], swampSwing = [], ferryLamp = null;
  // versunkenes Haus: nur noch der Dachfirst schaut heraus, Schindeln fehlen
  function sunkRoof(c, x, base, hw, hh, lean, seed) {
    const s = x < 740 ? 1 : -1;
    c.lineCap = 'butt';
    dither(c, x - hw - 14, base - hh - 10, hw * 2 + 28, hh + 12, (X, Y) => {
      const up = base - Y - (X - x) * lean, q = up / hh, u = (X - x) / hw;
      if (up < 0 || q > 1) return null;
      const gable = u * s > 0.3;                                                       // Giebelseite zum Mond hin
      const e = gable ? 1 - q * 0.7 - (u * s - 0.3) : 1 - Math.abs(u) - q * 0.25;
      if (e < 0) return null;
      if (gable) return u * s - 0.3 < 0.05 ? 0.12 : e < 0.06 ? 0.8 : 0.3 + (Math.floor(X / 6) % 2 ? 0.1 : 0) - (Math.hypot((u * s - 0.55) * hw, up - hh * 0.3) < 6 ? 0.3 : 0);
      const row = Math.floor(up / 7), t = Math.floor(X / 9 + (row & 1) * 0.5), gone = wyrmHash(t + seed, row) > 0.84;
      if (gone) return 0.03;
      return clamp((q > 0.93 ? 0.8 : 0.36) + (wyrmHash(t, row + seed) - 0.5) * 0.26 + (up % 7 < 1.5 ? -0.22 : 0), 0, 1);
    }, DROWN.near);
  }
  // Schilf und Rohrkolben; lean = Windrichtung
  function reeds(c, r, x, base, n, hh, col, hi, cob = '#33241a') {
    for (let k = 0; k < n; k++) {
      const X = x + (k - n / 2) * 4 + r() * 4, H = hh * (0.55 + r() * 0.5), bend = (r() - 0.4) * H * 0.3, head = r() < 0.4;
      for (let y = 0; y < H; y += 2) { const q = y / H; box(c, X + bend * q * q, base - y, 2, 2, q > 0.72 && k % 3 === 0 ? hi : col); }
      if (head) { box(c, X + bend - 1, base - H - 4, 4, 12, cob); box(c, X + bend - 1, base - H - 4, 2, 10, '#5c4630'); box(c, X + bend, base - H - 10, 2, 6, col); }
    }
  }
  function swampMid(c, w, h) {
    const r = mulberry32(53), base = GROUND_Y - 6, MX = SUNK.moon[0] + 216, near = DROWN.near;      // Mond aus Sicht der Ebene
    callerFire = []; swampSwing = [];
    const pillar = (x, rad, hh, lean, seed, o = {}) => rotunda(c, {
      x, foot: base + 4, h: hh, rad: rad * 1.42, lean, cols: near, key: [x < MX ? 0.85 : -0.85, 0.35, 0.22], tilt: 0.16, inner: 0, innerV: 0,
      R: (v) => (v < 12 ? rad * 1.4 : v < 20 ? rad * 1.24 : !o.torn && v > hh - 26 ? rad * (1 + (v - hh + 26) / 26 * 0.36) : rad * (1.02 - v * 0.0003)),
      cut: o.torn ? (ang, v) => v + (wyrmNoise(ang * 2.4 + seed, 3) - 0.5) * 60 + (wyrmNoise(ang * 9, seed) - 0.5) * 14 > hh * 0.86 : null,
      tex(ang, v, q) {
        if (v < 20 || (!o.torn && v > hh - 26)) return 0.42 + (v % 7 < 1.6 ? -0.26 : 0) + (wyrmNoise(ang * 6, v * 0.2) - 0.5) * 0.3;
        if (o.band && Math.abs(v - o.band) < 17) {      // Reliefband: Mondphasen
          const f = ang / (Math.PI * 2) * 12, i = Math.floor(f), u = (f - i - 0.5) * Math.PI * 2 / 12 * q, d = Math.hypot(u, v - o.band);
          if (Math.abs(v - o.band) > 14) return 0.7;
          return d < 7 && Math.hypot(u - ((i * 5) % 11) + 5, v - o.band) > 6 ? 0.85 : 0.2;
        }
        const f = ang / (Math.PI * 2) * 22, g = Math.abs(f - Math.floor(f) - 0.5) * 2;      // Kannelüren
        return 0.3 + g * 0.26 + (v % 46 < 2 ? -0.24 : 0) + (wyrmNoise(ang * q * 0.1, v * 0.06 + seed) - 0.5) * 0.3 - Math.max(0, wyrmNoise(ang * q * 0.2 + seed, v * 0.012) - 0.56) * 1.6;
      },
    });
    // Rahmen links und rechts: Säulen eines Prachttors, zur Mitte hin bleibt der Blick auf den See frei
    pillar(54, 34, 520, 0.02, 4, { band: 214 }); pillar(262, 24, 210, -0.1, 7, { torn: true });
    pillar(1346, 36, 520, -0.03, 14, { band: 236 }); pillar(1150, 23, 150, 0.16, 17, { torn: true });
    pillar(552, 13, 44, 0.2, 21, { torn: true }); pillar(930, 14, 62, -0.12, 25, { torn: true });
    // Dächer der Unterstadt
    sunkRoof(c, 176, base, 72, 66, 0.08, 3); sunkRoof(c, 1244, base, 80, 74, -0.1, 8); sunkRoof(c, 690, base, 50, 26, 0.1, 5); sunkRoof(c, 880, base, 44, 22, -0.12, 11);

    // tote Weiden mit Moosbärten
    const T = timber(0, -20, w + 2, h + 20), rt = mulberry32(17);
    for (const [x, R, s] of [[148, 17, 1], [1262, 18, -1]]) {
      T.path([[x, base + 8, R * 1.5], [x + s * 6, base - 60, R], [x - s * 10, 286, R * 0.82], [x + s * 8, 190, R * 0.66], [x + s * 34, 120, R * 0.46], [x + s * 84, 86, R * 0.28], [x + s * 138, 92, R * 0.12]], { seed: x, rough: 0.2 });
      T.path([[x + s * 4, 210, R * 0.5], [x - s * 26, 140, R * 0.36], [x - s * 44, 60, R * 0.24], [x - s * 40, -20, R * 0.18]], { seed: x + 3, rough: 0.2 });
      T.path([[x - s * 8, 262, R * 0.4], [x + s * 40, 222, R * 0.24], [x + s * 74, 216, R * 0.1]], { seed: x + 5, rough: 0.2 });
      for (const [k, l] of [[-1, 60], [1, 66], [-0.4, 34], [0.5, 36]]) T.path([[x + k * 10, base - 34, 6, 8], [x + k * l * 0.7, base - 12, 4.4, 8], [x + k * l, base + 6, 2, 8]], { seed: x + k * 9, rough: 0.2 });
      for (const [a, b, g] of [[84, 86, -1.1], [34, 122, -1.9], [-44, 62, -2.4], [72, 216, -0.5], [120, 90, 0.2]]) T.twig(rt, x + s * a, b, s > 0 ? g : Math.PI - g, 34, 3, 2, x + a);
      for (let i = 0; i < 9; i++) swampSwing.push([snap(x + s * (-40 + i * 21)), snap(i < 2 ? 78 : i < 4 ? 156 - i * 16 : 90 + Math.abs(i - 6) * 3), 34 + rt() * 74, rt() * 6]);
    }
    T.paint(c, near, { moon: [MX, 140], reach: 560, fill: 0.36, rim: 0.9 });

    // zwei Blutrufer aus Stein: Sie wachen beiderseits des Sees, dem linken fehlt das Haupt
    const pic = makeLayer(180, 230, (q) => caller.draw(q, 90, 124, near));
    for (const [x, s, y] of [[1034, 1, base - 62], [404, -1, base - 54]]) {
      c.save(); c.translate(x, y); c.scale(s, 1);
      if (s < 0) {      // Bruch am Hals: Zeile für Zeile abgeschnitten
        for (let X = 0; X < 180; X += 2) { const cut = 78 + snap((wyrmNoise(X * 0.11, 3) - 0.5) * 16 + (X - 90) * 0.16); c.drawImage(pic.c, X / 2, cut / 2, 1, (230 - cut) / 2, X - 90, cut - 124, 2, 230 - cut); }
      } else c.drawImage(pic.c, -90, -124, 180, 230);
      c.restore();
      const [bx, by] = caller.pt(0, 0, 0, 0.38, 0.92);
      callerFire.push([snap(x + bx * s), snap(y + by), s > 0 ? 1 : 0.7]);
      dither(c, x - 80, y - 110, 160, 180, (X, Y) => {      // Widerschein des Feuers auf Antlitz, Ärmeln und Schale
        const d = Math.hypot(X - x - bx * s, (Y - y - by + 12) * 0.9);
        return d > 60 ? null : clamp((1 - d / 60) ** 1.7 * (0.62 + (wyrmNoise(X * 0.09, Y * 0.09) - 0.5) * 0.5), 0, 1);
      }, DROWN.ghost, true);
    }

    // Kahn des Fährmanns, noch immer unterwegs
    const kx = 770, ky = base - 12;
    hoardPoly(c, kx, ky, -0.05, [[-72, -22], [-54, -8], [-30, 6], [34, 6], [60, -8], [78, -26], [62, -16], [30, -8], [-30, -8], [-58, -14]], ['#040606', '#1b1c14', '#6e7048']);
    for (const k of [-34, -8, 18, 42]) box(c, kx + k, ky - 6, 2, 10, '#070a08');
    hoardPoly(c, kx - 30, ky - 8, 0, [[-12, 0], [-14, -26], [-8, -44], [2, -50], [10, -42], [12, -20], [14, 0]], ['#040606', '#141c18', '#4a5c44']);      // Fährmann, vornübergesunken
    pixEllipse(c, kx - 24, ky - 50, 9, 9, '#0a100e'); pixEllipse(c, kx - 21, ky - 49, 5, 6, '#93a078'); box(c, kx - 22, ky - 50, 2, 2, '#040606'); box(c, kx - 18, ky - 50, 2, 2, '#040606');
    litLine(c, [[kx - 14, ky - 30], [kx + 4, ky - 34]], 3, ['#040606', '#6a7458', '#a8b48a']); litLine(c, [[kx + 6, ky + 8], [kx - 4, ky - 92]], 2.6, ['#040606', '#2a2618', '#7c7a50']);
    litLine(c, [[kx + 70, ky - 22], [kx + 74, ky - 58], [kx + 64, ky - 62]], 2.4, ['#040606', '#2a2618', '#7c7a50']);
    ferryLamp = [kx + 64, ky - 56];
    // Tote im Leichentuch treiben am Ufer, beschwert mit Steinen
    const S = timber(300, base - 60, 800, 80), DEAD = [[588, 1, 6], [842, -1, 4], [962, 1, 8], [338, -1, 6]];
    for (const [x, s, y] of DEAD) {
      S.path([[x - s * 30, base - y, 5], [x - s * 24, base - y - 3, 7.4], [x - s * 14, base - y - 2, 6.4], [x, base - y - 4, 10], [x + s * 22, base - y - 2, 8], [x + s * 42, base - y, 4.6], [x + s * 48, base - y - 3, 4]], { seed: x, rough: 0.07 });
    }
    S.paint(c, DROWN.shroud, { moon: [MX, 100], reach: 700, fill: 0.5, rim: 0.7, bark: 0.4 });
    for (const [x, s, y] of DEAD) for (const k of [-18, -2, 16, 32]) box(c, x + s * k, base - y - 12, 2, 16, '#2a2a1c');
    // Hände der Ertrunkenen
    for (const [x, hh, s] of [[470, 28, 1], [636, 22, -1], [828, 26, 1], [990, 34, -1], [1090, 24, 1], [318, 30, -1]]) {
      const B = ['#050807', '#3c4c3c', '#8a9c78'], wx = x + s * 5, wy = base - hh;
      litLine(c, [[x, base + 4], [wx, wy]], 4, B);
      for (const [a, l] of [[-0.9, 9], [-0.35, 13], [0.1, 14], [0.55, 11]]) { const m = [wx + Math.sin(a) * l * 0.6, wy - Math.cos(a) * l * 0.6]; litLine(c, [[wx, wy], m, [m[0] + Math.sin(a + s * 0.7) * 6, m[1] - Math.cos(a + s * 0.7) * 5]], 1.6, B); }
      litLine(c, [[wx, wy + 3], [wx + s * 9, wy - 2]], 1.6, B);
    }
    // Uferschlamm mit Schilf, darin Pfähle und Schädel
    const bank = perLine((x) => base - 4 - 9 * wyrmNoise(x * 0.02, 5) - 12 * Math.min(1, Math.abs(x - 720) / 600) - wyrmHash(x >> 1, 2) * 3);
    dither(c, 0, base - 40, w, h - base + 40, (x, y) => { const d = y - bank(x); return d < 0 ? null : clamp((d < 3 ? 0.62 : 0.26 - d * 0.006 + (wyrmNoise(x * 0.08, y * 0.2) - 0.5) * 0.24) * (0.7 + 0.5 * Math.exp(-Math.abs(x - MX) / 300)), 0, 1); }, near);
    for (let x = 0; x < w; x += 26 + r() * 52) reeds(c, r, x, base + 2, 4 + ((r() * 5) | 0), Math.abs(x - 720) < 330 ? 30 : 58, '#0d1a14', '#4a6a48');
    for (const [x, hh] of [[232, 66], [600, 34], [912, 40], [1112, 60]]) { litLine(c, [[x, base + 6], [x + 4, base - hh]], 5, ['#040606', '#1c1c12', '#5c5e3e']); box(c, x - 1, base - hh * 0.6, 10, 2, '#6e6a44'); box(c, x - 1, base - hh * 0.6 + 4, 10, 2, '#4a4830'); }
    for (const x of [120, 656, 1086]) skull(c, x, base - 2, '#56624e', '#94a47e');
    dither(c, 0, base - 60, w, h - base + 60, (x, y) => Math.abs(y - base + 10) / 46 + (wyrmNoise(x * 0.013, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#4a8a74', 0.22], [0.5, '#4a8a74', 0.1], [1, '#3a705c', 0]], 5), true);
  }
  // Geisterfeuer in den Schalen, Moosbärte schwingen, die Laterne des Fährmanns pendelt
  function swampMidFx(c, t, ox, oy) {
    for (const [x, y, L, s] of swampSwing) {
      const X = ox + x;
      if (X < -20 || X > VIEW_W + 20) continue;
      for (let k = 0; k < L; k += 2) {
        const q = k / L, dx = snap(Math.sin(t * 0.9 + s + k * 0.02) * 5 * q * q);
        box(c, X + dx, oy + y + k, q < 0.45 ? 6 : q < 0.8 ? 4 : 2, 2, s > 3 ? '#1c3226' : '#13221b');
        if (q < 0.7) box(c, X + dx, oy + y + k, 2, 2, '#38543e');
      }
    }
    callerFire.forEach(([x, y, k], i) => {
      const X = ox + x, Y = oy + y, f = Math.round(flick(t, i + 3) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 8) + i * 2) * 2);
      if (X < -60 || X > VIEW_W + 60) return;
      flame(c, X, Y + 4, 10 * k, 30 * f * k, sway, '#1c8a70'); flame(c, X, Y + 4, 7 * k, 20 * f * k, sway * 0.8, '#5ae0b4'); flame(c, X, Y + 4, 3 * k, 11 * f * k, sway * 0.5, '#e8fff4');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.07; pixEllipse(c, X, Y - 8, 44 * k, 36 * k, '#2ab890'); pixEllipse(c, X, Y - 8, 24 * k, 22 * k, '#5ae0b4'); c.restore();
    });
    if (ferryLamp) {
      const [x, y] = ferryLamp, X = snap(ox + x + Math.sin(t * 1.1) * 2), Y = oy + y;
      box(c, X, Y - 6, 2, 6, '#0a0f0c'); box(c, X - 4, Y, 10, 12, '#141a12'); box(c, X - 2, Y + 2, 6, 8, flick(t, 5) > 0.88 ? '#ffd078' : '#e89a40'); box(c, X, Y + 4, 2, 4, '#fff4c8');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.12; pixEllipse(c, X + 1, Y + 6, 26, 20, '#ff9a3a'); c.restore();
    }
  }

  /* ---- Boden: das alte Pflaster der Uferstraße, halb im Schlamm; dazwischen steht schwarzes Wasser (swampWet spiegelt dort) ---- */
  const swampPool = (x, y, h) => wyrmNoise(x * 0.007 + 31, y / h * 2.3 + 4) * 0.82 + wyrmNoise(x * 0.045, y * 0.12 + 7) * 0.18 - 0.58 - Math.max(0, 0.13 - y / h) * 1.6;      // > 0: Wasser
  function swampWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (swampPool(x, y, h) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function swampGround(c, w, h) {
    const r = mulberry32(79), fade = (y) => 1 - 0.64 * Math.pow(y / h, 0.8), ROWS = 5.2;
    const MUD = bands([[0, '#040605'], [0.3, '#0d130f'], [0.55, '#1b231a'], [0.8, '#35402b'], [1, '#6a7448']], 9);
    const STONE = bands([[0, '#050808'], [0.3, '#121c1a'], [0.55, '#28362f'], [0.8, '#4a5c4a'], [1, '#8c9c74']], 9);
    const POOL = bands([[0, '#02080a'], [0.45, '#07181a'], [0.8, '#133632'], [1, '#6aa88c']], 8);
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.76 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.6;
      const s = 0.4 + y / h;
      return clamp((0.48 + (wyrmNoise(x * 0.03 / s, y * 0.1 / s) - 0.5) * 0.8 + (wyrmNoise(x * 0.15 / s, y * 0.4 / s) - 0.5) * 0.4 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.1) * fade(y), 0, 1);
    }, MUD);
    // Pflastersteine: verkantet, manche fehlen, Moos in den Fugen
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 4 || swampPool(x, y, h) > -0.03) return null;
      const p = Math.pow(y / h, 0.62) * ROWS, row = Math.floor(p), f = p - row, wide = 34 + row * 9, sx = x / wide + row * 0.5 + wyrmHash(row, 23) * 0.4, col = Math.floor(sx), e = sx - col, own = wyrmHash(col + 9, row + 40);
      if (own < 0.24 || wyrmNoise(x * 0.012, row * 0.6 + 50) < 0.36) return null;
      const d = Math.min(e, 1 - e) * wide, g = Math.min(f, 1 - f) * 12, round = Math.min(d, g * 1.2) - wyrmNoise(x * 0.14, y * 0.3) * 2.4;
      if (round < 0.4) return 0.03;
      return clamp((0.36 + own * 0.26 + (f < 0.3 ? 0.26 : f > 0.76 ? -0.14 : 0) + (wyrmNoise(x * 0.12, y * 0.3) - 0.5) * 0.36) * fade(y), 0, 1);
    }, STONE);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = swampPool(x, y, h);
      if (p < 0) return p > -0.02 ? 0.02 : null;
      return swampPool(x, y - 4, h) < 0 ? 0.08 : clamp(0.4 + (wyrmNoise(x * 0.018, y * 0.5) - 0.5) * 0.7 + (swampPool(x, y + 3, h) < 0 ? 0.46 : 0), 0, 1) * (0.5 + 0.5 * fade(y));
    }, POOL);
    // Seerosen mit fahlen Blüten auf dem Wasser
    for (let i = 0, n = 0; i < 900 && n < 46; i++) {
      const x = snap(r() * w), y = snap(9 + r() * (h - 26)), s = 0.7 + y / h * 1.2;
      if (swampPool(x, y, h) < 0.03 || swampPool(x + 10, y, h) < 0.02 || swampPool(x - 10, y, h) < 0.02) continue;
      n++;
      pixEllipse(c, x, y + 1, 8 * s, 3 * s, '#030807'); pixEllipse(c, x, y, 7 * s, 2.6 * s, y > 40 ? '#14301f' : '#214a2c'); box(c, x - 3 * s, y - 2 * s, 5 * s, 2, y > 40 ? '#24482e' : '#4a7c46'); box(c, x + 2, y, 6 * s, 2, '#07181a');
      if (n % 4 === 0) { box(c, x - 4, y - 4, 8, 2, '#8a9c8c'); box(c, x - 2, y - 6, 4, 4, '#dce8d0'); box(c, x, y - 4, 2, 2, '#c8a850'); }
    }
    bones(c, r, w, 12, '#6a705a');
    for (let i = 0; i < 6; i++) { const x = (i + 0.2 + r() * 0.6) * w / 6, y = 12 + r() * 12; box(c, x - 6, y + 5, 16, 2, '#040605'); skull(c, x, y, '#646e58', '#a4b08a'); }
    for (let i = 0; i < 8; i++) {      // Opfermünzen und Scherben mit Mondsichel
      const x = snap((i + r() * 0.8) * w / 8), y = snap(10 + r() * 20);
      if (swampPool(x, y, h) > -0.02) continue;
      if (i % 2) { box(c, x, y, 4, 2, '#b89a4a'); box(c, x + 8, y + 4, 4, 2, '#7a6430'); box(c, x - 6, y + 4, 4, 2, '#8e7438'); }
      else { box(c, x - 6, y + 2, 16, 4, '#040605'); box(c, x - 6, y, 14, 4, '#3a4a3e'); box(c, x - 6, y, 14, 2, '#6a7c62'); }
    }
    for (let x = 0; x < w; x += 7 + r() * 18) box(c, x, 2, 2, 4 + ((r() * 3) | 0) * 2, r() < 0.35 ? '#5a7a48' : '#182418');
  }

  /* Vordergrund: Schlammhügel, nur der Kamm im Mondlicht. Dazwischen Schilf, ein steinernes Haupt, ein Krug mit Geisterlicht,
     eine Hand und eine geborstene Säule; alles bleibt unter den Füßen (FRONT_TOP) */
  function swampFront(c) {
    const r = mulberry32(107), base = VIEW_H + 6, N = 10, INK = ['#020404', '#0a1210', '#3c5a46'], BONE = ['#030504', '#2a3428', '#7e8e6a'];
    const HEAP = bands([[0, '#020303'], [0.45, '#060c0a'], [0.8, '#14231b'], [1, '#48684c']], 8);
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 80, fx = x + 100, hh = 26 + r() * 12;
      switch (i % 5) {
        case 0: reeds(c, r, fx, base, 11, 74, '#060d0a', '#30493a', '#120d08'); reeds(c, r, fx + 60, base, 7, 58, '#060d0a', '#30493a', '#120d08'); break;
        case 1:                                                                                     // Haupt eines Blutrufers, bis zu den Augen versunken
          caller.draw(c, snap(fx + 20), VIEW_H + 36, bands([[0, '#020404'], [0.3, '#0a1210'], [0.6, '#1a2c23'], [0.85, '#3c5a44'], [1, '#6c8a62']], 9));
          break;
        case 2:                                                                                     // Urne, aus dem Riss glimmt es
          rotunda(c, {
            x: fx + 6, foot: base + 8, h: 74, rad: 32, lean: 0.36, tilt: -0.3, key: [-0.5, 0.7, 0.5], cols: bands([[0, '#020404'], [0.3, '#0a1210'], [0.6, '#1c2e25'], [0.85, '#3e5c48'], [1, '#7c9a70']], 9),
            R: (v) => (v > 74 ? 0 : v > 68 ? 17 : v > 58 ? 11 : 30 * Math.sqrt(Math.max(0, 1 - ((v - 28) / 34) ** 2))),
            tex: (a, v, q, d) => (v > 70 && d < 11 ? [0] : v > 40 && v < 47 ? (Math.floor(a * 6 + 20) % 2 ? 0.75 : 0.15) : 0.4 + (wyrmNoise(a * 6, v * 0.15) - 0.5) * 0.3),
          });
          litLine(c, [[fx + 12, VIEW_H - 40], [fx + 20, VIEW_H - 28], [fx + 14, VIEW_H - 20], [fx + 22, VIEW_H - 6]], 2, ['#020404', '#1c8a70', '#8affd8']);
          break;
        case 3: {                                                                                   // Knochenhand greift aus dem Schlamm, um das Gelenk ein Strick
          const wx = fx + 4, wy = VIEW_H - 26;
          litLine(c, [[fx - 6, base], [wx, wy]], 8, BONE);
          for (const [a, l] of [[-0.95, 22], [-0.45, 30], [0.02, 33], [0.46, 28]]) { const m = [wx + Math.sin(a) * l * 0.6, wy - Math.cos(a) * l * 0.6]; litLine(c, [[wx + a * 7, wy], m, [m[0] + Math.sin(a + 0.6) * l * 0.42, m[1] - Math.cos(a + 0.6) * l * 0.36]], 3.4, BONE); }
          litLine(c, [[wx + 2, wy + 6], [wx + 18, wy], [wx + 26, wy - 10]], 3.4, BONE);
          litLine(c, [[wx - 10, wy + 10], [wx + 8, wy + 13]], 3, ['#020303', '#4a4028', '#7c6c42']); litLine(c, [[wx + 8, wy + 13], [wx + 30, wy + 24], [wx + 58, base]], 2.4, ['#020303', '#3a3220', '#5c5034']);
          break;
        }
        default:                                                                                    // Säulentrommel, Seerosen
          rotunda(c, { x: fx + 10, foot: base, h: 48, rad: 40, lean: -0.24, tilt: -0.34, cols: bands([[0, '#020404'], [0.3, '#0a1210'], [0.6, '#1c2e25'], [0.85, '#3e5c48'], [1, '#7c9a70']], 9), key: [-0.2, 0.9, 0.4], R: (v) => (v > 48 ? 0 : v > 38 ? 36 : 29), tex: (a, v, q, d) => (v > 46 ? (Math.abs(d - 24) < 1.6 || d < 5 ? 0.02 : 0.24) : v > 38 ? 0.5 : 0.3 + Math.abs(((a * 4 + 20) % 1) - 0.5) * 0.6) });
          reeds(c, r, fx + 74, base, 6, 52, '#060d0a', '#30493a', '#120d08');
      }
      for (const [dx, hw, k, s] of [[10, 122 + r() * 28, 1, 0], [170, 98, 0.62, 3]]) {
        const cx = x + dx, top = perLine((X) => base - hh * k * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 1.1 - wyrmNoise(X * 0.07, i * 7 + s) * 8 - wyrmHash(X >> 2, i + s) * 2);
        dither(c, cx - hw, VIEW_H - 62, hw * 2, 68, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.9 : 0.56 - d * 0.02 + (wyrmNoise(X * 0.09, Y * 0.2) - 0.5) * 0.4) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
      }
      reeds(c, r, x + 212, base, 4, 40, '#060d0a', '#30493a', '#120d08');
    }
  }

  // Irrlicht: der Schädel eines Versenkten, in Geisterfeuer gehüllt; schwebt frei, kein Sprite – direkt in die Welt gezeichnet
  const wispPos = (i, t) => [Math.sin(t * 0.7 + i * 2) * 16, Math.sin(t * 1.3 + i) * 10];
  const WISP = ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'X--XX--X', 'XX-XX-XX', '.xX--Xx.', '..XXXX..', '..X-X-..'];      // X hell, x Schatten, - Höhlen
  let wispHalo = null;
  const bakeWisp = () => wispHalo || (wispHalo = makeLayer(88, 88, (c) => halo(c, 44, 44, 43, [[0, '#5ae0b4', 0.62], [0.3, '#3cc8a0', 0.34], [0.65, '#1c8a70', 0.14], [1, '#1c8a70', 0]], 9), null));
  function swampLightDirect(c, x, i, t) {
    const [dx, dy] = wispPos(i, t), cx = snap(x + dx), cy = snap(GROUND_Y - 120 + dy), f = Math.round(flick(t, i) * 6) / 6;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 + f * 0.2; c.drawImage(bakeWisp().c, cx - 44, cy - 44, 88, 88); c.restore();
    for (let k = 5; k > 0; k--) {      // Schweif aus Funken
      const [tx, ty] = wispPos(i, t - k * 0.16);
      box(c, x + tx + Math.sin(t * 5 + k * 2) * 2, GROUND_Y - 112 + ty + k * 4, k < 3 ? 4 : 2, 2, k < 3 ? '#5ae0b4' : '#1c8a70');
    }
    const lean = clamp(-Math.cos(t * 0.7 + i * 2) * 5, -5, 5) + Math.round(Math.sin(Math.floor(t * 9) + i) * 1.4);
    const lick = (k) => 0.75 + 0.25 * Math.sin(Math.floor(t * 10) * 1.9 + i + k * 2.4);      // drei Zungen, jede flackert für sich
    for (const [dx, w, h, col] of [[-6, 7, 32, '#147a64'], [6, 7, 28, '#147a64'], [0, 11, 44, '#1f9a7c'], [-4, 5, 22, '#4ae0b4'], [5, 4, 18, '#4ae0b4'], [0, 7, 30, '#6af0c8']]) flame(c, cx + dx, cy + 8, w, h * f * lick(dx), lean * (h / 26), col);
    WISP.forEach((row, j) => { for (let k = 0; k < 8; k++) if (row[k] !== '.') box(c, cx - 8 + k * 2, cy - 6 + j * 2, 2, 2, row[k] === 'X' ? '#dcfff2' : row[k] === 'x' ? '#5f9c88' : '#04201c'); });
  }

  /* Treibsand (Arena-Objekt, gezeichnet in js/render.js): ein Strudel aus Schlamm in zehn Bildern, am Rand Schädel, Rippen und eine
     Hand, die niemand mehr ergriffen hat. 156 × 48, Mitte = (78, 34) */
  let mirePics = null;
  const mirePit = (t) => (mirePics || (mirePics = Array.from({ length: 10 }, (_, n) => bowlPic(makeLayer(156, 48, (c) => {
    const X = 78, Y = 34, HW = PROP.quicksand.w / 2, B = ['#070806', '#6a6a4c', '#c0b88c'];
    const MIRE = bands([[0, '#0a0906'], [0.25, '#241d12'], [0.5, '#4c3f26'], [0.75, '#7c6a40'], [1, '#c4ac70']], 10);
    dither(c, 0, 0, 156, 48, (x, y) => {
      const u = (x - X) / HW, v = (y - Y) / 11, d = Math.hypot(u, v) + (wyrmNoise(x * 0.12, y * 0.2) - 0.5) * 0.08;
      if (d > 1) return null;
      if (d > 0.88) return v > 0 ? 0.8 - Math.abs(u) * 0.3 : 0.1;                        // Rand: unten Licht, oben Schatten
      const arm = Math.sin(Math.atan2(v, u) * 3 + d * 9 + n / 10 * Math.PI * 2);
      return clamp(0.12 + d * 0.5 + arm * 0.2 * (0.4 + d) + (wyrmNoise(x * 0.2, y * 0.4 + n) - 0.5) * 0.12, 0, 1);
    }, MIRE);
    skull(c, X - 46, Y - 4, B[1], B[2]);
    for (let k = 0; k < 3; k++) litLine(c, [[X + 38 + k * 8, Y + 2], [X + 41 + k * 8, Y - 9 + k * 2], [X + 47 + k * 8, Y - 11 + k * 3]], 1.8, B);
    litLine(c, [[X - 14, Y - 3], [X - 12, Y - 15]], 3.4, B);
    for (const [a, l] of [[-0.8, 8], [-0.2, 11], [0.35, 10]]) litLine(c, [[X - 12, Y - 15], [X - 12 + Math.sin(a) * l, Y - 15 - Math.cos(a) * l]], 1.6, B);
  }), 39, 17))))[Math.floor(t * 7) % 10];
  const swampWarm = () => caller.warm() || (bakeWisp(), mirePit(0), false);

  /* =========================================================
     SCHWARZE STOLLEN – Welle 16–20: die Kampfgrube
     Ein riesiges Tretrad hängt schief über einem Schacht ohne Grund, an seinem Kranz Käfige und Gehenkte. Kaltes Licht fällt von den
     Kristallen der Decke, warmes steigt aus der Grube; auf ihren Rängen johlen die Orks
     ========================================================= */
  // Rad (Nabe, Halbmesser, Drehung aus der Bildebene, Tiefe) und Grube auf der fernen Ebene, dazu der große Kristall als kaltes Licht
  const PIT = { x: 604, y: 206, r: 112, yaw: 0.62, deep: 56, mouth: [604, 374, 266, 42], gem: [846, 96], steps: 15, turn: 2.6 };
  const MINE = {
    mist: bands([[0, '#05050c'], [0.3, '#0c0e1c'], [0.6, '#1a2038'], [0.85, '#303a5a'], [1, '#4c5a7e']], 14),
    rock: bands([[0, '#040409'], [0.2, '#0c0c18'], [0.42, '#1b1b30'], [0.64, '#343654'], [0.84, '#6a7098'], [1, '#c0cdf0']], 14),
    near: bands([[0, '#030307'], [0.25, '#0b0a14'], [0.5, '#1a1828'], [0.75, '#343048'], [1, '#77729a']], 12),
    wood: bands([[0, '#050406'], [0.22, '#120e14'], [0.46, '#2a2028'], [0.68, '#4c3a3c'], [0.86, '#86685a'], [1, '#d8b898']], 12),
    pit: bands([[0, '#07060d'], [0.22, '#1c1018'], [0.45, '#4a1e18'], [0.68, '#94401c'], [0.86, '#d8782a'], [1, '#ffd27a']], 12),
    body: bands([[0, '#040406'], [0.35, '#15121a'], [0.7, '#38303a'], [1, '#a8968e']], 8),
    warm: bands([[0, '#5a200c', 0], [0.25, '#6a2810', 0.4], [0.6, '#b0541e', 0.55], [1, '#ffb45a', 0.75]], 8),
    cold: bands([[0, '#4a5ac8', 0], [0.4, '#5a6ad8', 0.16], [1, '#a8b8ff', 0.44]], 7),
    iron: ['#060609', '#2a2a36', '#7a7c92'],
  };
  /* Gebrochener Fels: kantige Flächen in zwei Größen, jede mit eigener Neigung, dazwischen Spalten; für den Ausschnitt x0, y0, w, h.
     lit(x, y, lx, ly, reach) = Licht von einem Punkt, face(x, y) = matter Schein von vorn */
  function crag(x0, y0, w, h, seed, k = 1) {
    const W = (w >> 1) + 2, H = (h >> 1) + 2, NX = new Float32Array(W * H), NY = new Float32Array(W * H), F = new Float32Array(W * H);
    let gap = 0, id = 0;
    const cell = (x, y, sd) => {                     // nächster Kern: id = seine Kennung, gap = Abstand zur Bruchkante
      const i0 = Math.floor(x), j0 = Math.floor(y);
      let a = 9, b = 9;
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
        const dx = i + 0.1 + 0.8 * wyrmHash(i + sd, j) - x, dy = j + 0.1 + 0.8 * wyrmHash(i, j + sd * 5 + 3) - y, d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; id = i * 57 + j * 131 + sd; } else if (d < b) b = d;
      }
      gap = Math.sqrt(b) - Math.sqrt(a);
    };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const X = (x0 + i * 2) * k, Y = (y0 + j * 2) * k, q = j * W + i, bend = (wyrmNoise(X * 0.02, Y * 0.02 + seed) - 0.5) * 26;
      cell((X + Y * 0.3 + bend) / 50, (Y + bend) / 72, seed);
      const big = id, g1 = gap;
      cell((X - Y * 0.22 + bend) / 19, (Y + X * 0.16) / 25, seed + 40);
      const own = wyrmHash(big, 7);
      NX[q] = (wyrmHash(big, 1) - 0.5) * 1.7 + (wyrmHash(id, 2) - 0.5) * 1.1; NY[q] = (wyrmHash(big, 3) - 0.5) * 1.5 + (wyrmHash(id, 4) - 0.5) * 1.1;
      F[q] = (0.62 + own * 0.5 + (wyrmNoise(X * 0.13, Y * 0.13) - 0.5) * 0.45) * (g1 < 0.045 ? 0.12 : g1 < 0.09 ? 0.6 : 1) * (gap < 0.05 ? 0.5 : 1);
    }
    const at = (x, y) => clamp((y - y0) >> 1, 0, H - 1) * W + clamp((x - x0) >> 1, 0, W - 1);
    return {
      lit(x, y, lx, ly, reach) {
        const i = at(x, y), dx = lx - x, dy = ly - y, l = Math.sqrt(dx * dx + dy * dy) + 1, nx = NX[i], ny = NY[i];
        return Math.max(0, (0.3 + (nx * dx + ny * dy) / l) / Math.sqrt(1 + nx * nx + ny * ny)) * F[i] * Math.exp(-l / reach);
      },
      face: (x, y) => { const i = at(x, y); return (0.13 - NY[i] * 0.035) * F[i]; },
    };
  }
  // Kristallgruppe: sechsseitige Säulen, jede mit dunkler, heller und gleißender Fläche. list: [Winkel, Länge, halbe Breite]
  function gemCluster(c, x, y, list) {
    for (const [a, len, hw] of list) {
      c.save(); c.translate(x, y); c.rotate(a);
      const face = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo(u * hw, -v * len) : c.moveTo(u * hw, -v * len))); c.closePath(); c.fill(); };
      face([[-1.25, 0], [-1.25, 0.82], [0, 1.05], [1.25, 0.82], [1.25, 0]], '#0b0c22');
      face([[-1, 0], [-1, 0.8], [-0.1, 1], [-0.3, 0.72], [-0.3, 0]], '#8aa0f4');
      face([[-0.3, 0], [-0.3, 0.72], [-0.1, 1], [0.45, 0.74], [0.45, 0]], '#4a58c4');
      face([[0.45, 0], [0.45, 0.74], [-0.1, 1], [1, 0.8], [1, 0]], '#262c74');
      face([[-0.86, 0.3], [-0.86, 0.78], [-0.56, 0.84], [-0.56, 0.3]], '#e4ecff');
      c.restore();
    }
  }
  /* Stollenmund: Stützholz, dahinter Feuerschein, oben und unten zugespitzte Pfähle wie Zähne. hw = halbe Breite, hh = Höhe */
  function toothGate(c, x, foot, hw, hh, seed, glow, s = 1) {
    dither(c, x - hw - 8, foot - hh - 10, hw * 2 + 16, hh + 14, (X, Y) => {
      const u = X - x, v = foot - Y, g = v < 0 ? -1 : v < hh * 0.55 ? hw - Math.abs(u) : hw - Math.hypot(u, (v - hh * 0.55) * hw / (hh * 0.45));
      const e = g + (wyrmNoise(X * 0.1, Y * 0.1 + seed) - 0.5) * 7;
      if (e < 0) return null;
      const cell = 10 * s, i = Math.floor(X / cell), f = Math.abs(X / cell - i - 0.5) * 2, long = (0.55 + wyrmHash(i, seed) * 0.6) * (1 - f);
      if (v < long * 24 * s) return 0.02 + (X / cell - i > 0.5 ? 0.12 : 0);
      if (hh * 0.96 - Math.abs(u) * 0.3 - v < long * 30 * s) return 0.02;
      return clamp(glow * (0.98 - v / hh * 0.85 - Math.abs(u) / hw * 0.4) + (wyrmNoise(X * 0.13, Y * 0.1) - 0.5) * 0.2, 0.05, 1);
    }, MINE.pit);
    const T = timber(x - hw - 24, foot - hh - 24, hw * 2 + 48, hh + 34), R = 4.2 * s;
    T.path([[x - hw - 3, foot + 4, R * 1.1], [x - hw + 2, foot - hh * 0.86, R]], { seed, rough: 0.2 });
    T.path([[x + hw + 3, foot + 4, R * 1.1], [x + hw - 3, foot - hh * 0.9, R]], { seed: seed + 1, rough: 0.2 });
    T.path([[x - hw - 11, foot - hh * 0.84, R * 1.1, 4], [x, foot - hh * 0.9, R, 4], [x + hw + 11, foot - hh * 0.9, R * 1.1, 4]], { seed: seed + 2, rough: 0.2 });
    T.paint(c, MINE.wood, { moon: PIT.gem, reach: 340, fill: 0.34, rim: 0.7, fire: [x, foot - 6, hh * 0.8], fireCols: MINE.warm });
    skull(c, x - 1, foot - hh * 0.9 - 1, '#6a6070', '#b0aac0');
  }

  /* ---- Rad ----
     Ein Speichenabstand (30°) wird in PIT.steps Bildern gebacken, danach wiederholt es sich; so dreht es sich ohne Ende */
  const WHEEL = { w: 272, h: 290 };
  const wheelAt = (a, r, d) => { const { yaw, deep } = PIT, x = Math.cos(a) * r, z = d * deep; return [x * Math.cos(yaw) + z * Math.sin(yaw), Math.sin(a) * r - z * 0.16, -x * Math.sin(yaw) + z * Math.cos(yaw)]; };
  const wheelPics = [];
  const pitLight = (x0, y0) => ({ moon: [PIT.gem[0] - x0, PIT.gem[1] - y0], reach: 330, fill: 0.36, rim: 1, fire: [PIT.x - x0, 372 - y0, 105], fireCols: MINE.warm });
  function bakeWheel(n) {
    const { w, h } = WHEEL, mx = w / 2, my = h / 2, R = PIT.r, A = Math.PI / 6, off = n / PIT.steps * A;
    return makeLayer(w, h, (c) => {
      const P = (a, r, d, rad) => { const [x, y, z] = wheelAt(a, r, d); return [mx + x, my + y, rad, z]; };
      const disc = (T, d, k) => {
        for (let i = 0; i < 12; i++) {
          const a = off + i * A, arc = (r, rad, seed) => T.path([0, 0.25, 0.5, 0.75, 1].map((q) => P(a + q * A, r, d, rad)), { seed, rough: 0.12 });
          arc(R, 7.6 * k, 3); arc(R * 0.56, 3.6 * k, 5);
          T.path([P(a, 8, d, 5.6 * k), P(a, R * 0.5, d, 4.8 * k), P(a, R, d, 5.2 * k)], { seed: 7, rough: 0.16 });
          if (d > 0) T.path([P(a, R * 0.56, d, 2.6), P(a + A * 0.5, R * 0.97, d, 2.6)], { seed: 9, rough: 0.16 });              // Streben
          if (d > 0) T.path([P(a + A / 2, R + 2, d, 4.4), P(a + A / 2 + 0.03, R + 20, d, 0.8)], { seed: 11, rough: 0.05, tone: 1.4 });   // Dornen
        }
      };
      const lamp = pitLight(PIT.x - mx, PIT.y - my), B = timber(0, 0, w, h), T = timber(0, 0, w, h);
      disc(B, -0.5, 0.84);
      for (let i = 0; i < 24; i++) B.path([P(off + i * A / 2, R - 1, -0.5, 2.4), P(off + i * A / 2, R - 1, 0.5, 2.8)], { seed: 13, rough: 0.1 });   // Trittsprossen
      B.paint(c, MINE.wood, Object.assign({}, lamp, { fill: 0.16, rim: 0.42 }));
      disc(T, 0.5, 1);
      T.path([P(0, 0, -0.62, 12), P(0, 0, 0.62, 13)], { seed: 17, rough: 0.05 });
      T.paint(c, MINE.wood, Object.assign({}, lamp, { fill: 0.5, rim: 1.15 }));
      // Eisenbänder und Nägel, wo die Speichen den Kranz fassen
      for (let i = 0; i < 12; i++) for (const r of [R, R * 0.56]) {
        const [x, y] = P(off + i * A, r, 0.5, 0), s = r === R ? 4 : 3;
        pixEllipse(c, x, y, s + 1, s + 1, MINE.iron[0]); pixEllipse(c, x, y, s, s, MINE.iron[1]); box(c, x - 1, y - s + 1, 3, 2, MINE.iron[2]);
      }
    }).c;
  }
  const bakeWheels = () => { if (wheelPics.length < PIT.steps) wheelPics.push(bakeWheel(wheelPics.length)); return wheelPics.length < PIT.steps; };
  // Gerüst: hinten und vorn je zwei schiefe Stämme, die sich über der Nabe kreuzen
  function pitFrame(T, front, dx = 0, dy = 0) {
    const [ax, ay] = wheelAt(0, 0, front ? 0.66 : -0.66), x = PIT.x + ax - dx, y = PIT.y + ay - dy, k = front ? 1 : 0.76, z = front ? 60 : -60;
    const L = [[x + 24 * k, y - 60 * k, 5 * k, z], [x, y, 8 * k, z], [x - 62 * k, y + 104 * k, 9.4 * k, z], [x - 92 * k, y + (front ? 214 : 172 * k), 11 * k, z]];
    const Q = [[x - 30 * k, y - 48 * k, 4.6 * k, z + 6], [x, y, 8 * k, z + 6], [x + 54 * k, y + 96 * k, 9 * k, z + 6], [x + 98 * k, y + (front ? 211 : 168 * k), 11 * k, z + 6]];
    T.path(L, { seed: 21 + k, rough: 0.16, tone: k }); T.path(Q, { seed: 25 + k, rough: 0.16, tone: k });
    T.path([[x - 86 * k, y + 122 * k, 5.4 * k, z + 12], [x + 4, y + 130 * k, 5 * k, z + 12], [x + 92 * k, y + 120 * k, 5.4 * k, z + 12]], { seed: 29, rough: 0.2, tone: k });
    T.path([[x - 60 * k, y + 126 * k, 3.6 * k, z + 9], [x + 78 * k, y + 166 * k, 3.4 * k, z + 9]], { seed: 31, rough: 0.2, tone: k });
    return [x, y];
  }
  // was am Kranz hängt: [Nummer der Speiche, Art, Kettenlänge]
  const RIDERS = [[0, 'captive', 16], [2, 'man', 20], [4, 'bones', 14], [6, 'captive', 22], [8, 'man', 14], [10, 'open', 18]];
  let riders = [], frameFront = null, pitCrowd = [], pitGates = [], gemGlints = [];
  function riderPic(kind, L, seed) {
    if (kind === 'man') return hangPic('man', L, 160, -80, seed, 0.92, { rope: '#4a4654', body: MINE.body, noose: '#6a5a50' });
    return makeLayer(56, L + 62, (c) => {
      const m = 28, top = L, IRON = '#3a3a4a', HI = '#8a8ca8';
      for (let k = 0; k < L; k += 6) { box(c, m - 1, k, 2, 4, HI); box(c, m + 1, k + 2, 2, 2, IRON); }
      if (kind === 'captive') {                    // kauernder Gefangener, die Arme hängen durch die Stäbe
        pixEllipse(c, m + 1, top + 22, 6, 6, '#3c2c30'); box(c, m - 3, top + 18, 4, 2, '#8a6a60'); box(c, m - 1, top + 22, 2, 2, '#0a080c');
        pixEllipse(c, m, top + 36, 10, 9, '#2c2028'); box(c, m - 9, top + 32, 2, 8, '#6a4e4a');
        box(c, m + 8, top + 30, 10, 4, '#4a3634'); box(c, m + 16, top + 32, 4, 10, '#4a3634'); box(c, m + 16, top + 32, 2, 8, '#8a6a60');
      } else if (kind === 'bones') {
        skull(c, m - 3, top + 36, '#7a7480', '#c0bccc'); for (let k = 0; k < 4; k++) box(c, m + 5 + k * 3, top + 30 + k * 2, 2, 8, '#8a8490'); box(c, m - 9, top + 42, 18, 2, '#8a8490');
      }
      box(c, m - 3, top - 2, 7, 5, IRON);
      dither(c, m - 14, top, 28, 48, (X, Y) => {     // Korb mit gewölbtem Dach
        const u = Math.abs(X - m), v = Y - top, w = v < 12 ? 13 * Math.sqrt(1 - ((12 - v) / 12) ** 2) : 13;
        if (u > w) return null;
        if (v > 44 || Math.abs(v - 12) < 1.5 || Math.abs(v - 28) < 1.2 || u > w - 2) return X < m ? 0.35 : 0.85;
        return (X - m + 60) % 6 < 2 ? 0.55 : null;
      }, bands([[0, '#101018'], [0.5, '#34343f'], [1, '#8f92b0']], 6));
      if (kind === 'open') { box(c, m + 13, top + 12, 11, 2, HI); box(c, m + 22, top + 12, 2, 32, IRON); box(c, m + 17, top + 12, 2, 32, IRON); box(c, m + 13, top + 42, 11, 2, IRON); }      // die Tür steht offen
    }).c;
  }

  function caveSky(c, w, h) {
    // Dunst in der großen Höhle: über der Grube am hellsten, damit sich das Rad davor abhebt
    dither(c, 0, 0, w, h, (x, y) => {
      const d = Math.hypot((x - 532) / 400, (y - 232) / 190);
      return clamp(1.02 - d * 0.8 + (wyrmNoise(x * 0.008 + 3, y * 0.016) - 0.5) * 0.34 + (wyrmNoise(x * 0.03, y * 0.05 + 7) - 0.5) * 0.14, 0, 1);
    }, MINE.mist);
    // ferne Pfeiler, die sich im Dunst verlieren
    for (const [x, hw, k] of [[300, 26, 0.4], [410, 13, 0.62], [664, 15, 0.6], [772, 30, 0.36]]) {
      const wide = perLine((y) => hw * (0.6 + ((y / 400 - 0.5) * 2) ** 2 * 0.9) + (wyrmNoise(y * 0.05, hw) - 0.5) * hw * 0.5);
      dither(c, x - hw * 2, 0, hw * 4, 420, (X, Y) => (Math.abs(X - x) > wide(Y) ? null : clamp(k + (X > x + wide(Y) * 0.5 ? 0.12 : 0) - Math.abs(Y - 230) / 700 + (wyrmNoise(X * 0.1, Y * 0.02) - 0.5) * 0.12, 0, 1)), MINE.mist);
    }
    // Feuerschein aus der Tiefe
    dither(c, 0, 210, w, 250, (x, y) => clamp(1 - Math.hypot((x - 532) / 360, (y - 410) / 170), 0, 1), bands([[0, '#8a3414', 0], [0.4, '#a8461a', 0.22], [1, '#ff9a40', 0.62]], 8), true);
  }

  function caveFar(c, w, h) {
    const r = mulberry32(67), [gx, gy] = PIT.gem, [px, py, prx, pry] = PIT.mouth;
    pitCrowd = []; pitGates = []; gemGlints = [];
    const K = crag(0, 0, w, h, 5), fireK = (x, y) => K.lit(x, y, px, 384, 120);
    const gems = [[gx, gy, 150], [238, 262, 80], [1046, 300, 70]];
    const rock = (x, y, k = 1) => {
      let v = K.face(x, y) * k;
      for (const [X, Y, q] of gems) if (Math.abs(x - X) < q * 3) v += K.lit(x, y, X, Y, q) * 1.1;
      return clamp(v, 0, 1);
    };
    // Decke, Wände und Grubenrand in einem Zug: überall Fels, in der Mitte offen
    const roof = perLine((x) => {
      let y = 44 + 150 * Math.min(1, Math.abs(x - 590) / 520) ** 2.4 + (wyrmNoise(x * 0.028, 4) - 0.5) * 44 + (wyrmNoise(x * 0.11, 9) - 0.5) * 14;
      for (const [tx, hw, len] of TIPS) { const d = Math.abs(x - tx) / hw; if (d < 1) y += len * (1 - d) ** 1.5; }
      return y;
    });
    const wallL = perLine((y) => 326 + (wyrmNoise(y * 0.022, 21) - 0.5) * 90 + (wyrmNoise(y * 0.09, 23) - 0.5) * 20 - Math.max(0, 210 - y) * 0.5 + Math.max(0, y - 300) * 0.4);
    const wallR = perLine((y) => 878 + (wyrmNoise(y * 0.02, 31) - 0.5) * 96 + (wyrmNoise(y * 0.08, 33) - 0.5) * 20 + Math.max(0, 190 - y) * 0.45 - Math.max(0, y - 300) * 0.4);
    const rim = perLine((x) => 356 + Math.abs(x - px) * 0.016 + (wyrmNoise(x * 0.06, 41) - 0.5) * 9);
    const solid = (x, y) => y < roof(x) || x < wallL(y) || x > wallR(y) || y > rim(x);
    // hinterer Rang: eine Felswand im Dunst mit Lichtern, noch vor dem Rad
    dither(c, 260, 262, 700, 110, (x, y) => {
      const top = 300 + Math.sin(x * 0.013) * 9 + (wyrmNoise(x * 0.05, 51) - 0.5) * 22;
      if (y < top) return null;
      return clamp(0.34 + (y - top < 3 ? 0.2 : 0) + K.face(x, y) * 0.7 - 0.12 + (y - top) / 320, 0, 1);
    }, MINE.mist);
    dither(c, 0, 0, w, h, (x, y) => {
      if (!solid(x, y)) return null;
      const edge = !solid(x, y + 3) ? 0.22 : !solid(x + 3, y) || !solid(x - 3, y) ? 0.16 : y > rim(x) && !solid(x, y - 3) ? 0.34 : 0;
      return clamp(rock(x, y) + edge * Math.exp(-Math.abs(x - 620) / 420), 0, 1);
    }, MINE.rock);
    dither(c, 0, 90, w, h - 90, (x, y) => (solid(x, y) ? clamp(fireK(x, y) * 1.7, 0, 1) : null), MINE.warm, true);
    // Kristallsplitter und Erz in den Spalten
    for (let i = 0; i < 90; i++) {
      const x = snap(r() * w), y = snap(60 + r() * 290);
      if (!solid(x, y) || !solid(x + 6, y - 8) || !solid(x - 6, y + 6) || wyrmNoise(x * 0.012, y * 0.014 + 60) < 0.5) continue;
      const hh = 2 + ((r() * 4) | 0) * 2; box(c, x - 2, y - hh + 2, 6, hh, '#0b0c22'); box(c, x, y - hh, 2, hh, '#7f92ec'); box(c, x + 2, y - hh + 2, 2, hh - 2, '#333c94');
    }

    // die Grube: Ränge aus Stein, jeder tiefer und enger, zuunterst Glut
    const TIERS = 3, ring = (k) => [prx * (1 - k * 0.18), pry * (1 - k * 0.16), py + k * 10];
    const inside = (x, y, [rx, ry, cy], drop = 0) => ((x - px) / rx) ** 2 + ((y - cy - drop) / ry) ** 2 < 1;
    dither(c, px - prx - 4, py - pry - 4, prx * 2 + 8, h - py + pry, (x, y) => {
      if (!inside(x, y, ring(0))) return null;
      const wob = (wyrmNoise(x * 0.09, y * 0.09) - 0.5) * 0.2;
      for (let k = 0; k < TIERS; k++) {
        const e = ring(k), heat = 0.16 + k * 0.08;
        if (!inside(x, y, e, 10)) {                                                                  // Wand des Rangs mit dunklen Zellen
          const a = Math.atan2((y - e[2]) / e[1], (x - px) / e[0]), q = a * e[0] / 15, f = Math.abs(q - Math.floor(q) - 0.5);
          if (!inside(x, y, e, 2)) return 0.56 + k * 0.08;                                           // Kante im Feuerschein
          return f < 0.24 && inside(x, y, e, 4) ? 0.05 : clamp(heat + 0.1 + wob, 0, 1);
        }
        if (!inside(x, y, ring(k + 1))) return clamp(heat - 0.06 + wob, 0, 1);
      }
      const e = ring(TIERS);
      return clamp(0.5 + ((y - e[2]) / e[1] + 1) * 0.3 + wob, 0.3, 1);
    }, MINE.pit);
    for (let k = 0; k < TIERS; k++) {
      const [rx, ry, cy] = ring(k);
      for (let i = 0, n = 16 - k * 3; i < n; i++) {
        const a = Math.PI * (1.08 + 0.84 * (i + r() * 0.8) / n), x = px + Math.cos(a) * rx * 0.93, y = cy + 10 + Math.sin(a) * ry * 0.9;
        pitCrowd.push([snap(x), snap(y), 8 + ((r() * 3) | 0) * 2, r() < 0.28 ? 2 : r() < 0.4 ? 1 : 0, r() * 9]);
      }
    }

    dither(c, px - prx - 20, py, prx * 2 + 40, 60, (x, y) => {      // vordere Lippe: dunkler Fels mit glühender Kante
      const q = (x - px) / prx, e = Math.abs(q) < 1 ? py + pry * Math.sqrt(1 - q * q) - 3 + (wyrmNoise(x * 0.08, 71) - 0.5) * 7 : 999, d = y - e;
      return d < 0 || e > 900 ? null : d < 3 ? 0.62 - Math.abs(q) * 0.3 : clamp(0.13 - d / 300 + (wyrmNoise(x * 0.07, y * 0.12) - 0.5) * 0.12, 0, 1);
    }, MINE.pit);

    // Stollenmünder in den Wänden, dazu Stege und Leitern
    const GATES = [[92, 330, 32, 74, 3, 0.95, 1], [226, 214, 20, 46, 5, 0.75, 0.8], [118, 176, 15, 34, 7, 0.5, 0.7], [1004, 318, 32, 76, 9, 0.95, 1], [926, 214, 18, 42, 11, 0.7, 0.8], [1064, 190, 16, 36, 13, 0.55, 0.7]];
    for (const [x, f, hw, hh] of GATES) dither(c, x - hw * 2.4, f - hh * 1.6, hw * 4.8, hh * 2, (X, Y) => 1 - Math.hypot((X - x) / (hw * 2.3), (Y - f + hh * 0.4) / (hh * 1.1)), bands([[0, '#8a3414', 0], [0.5, '#a8481a', 0.14], [1, '#ff9a40', 0.3]], 6), true);
    for (const [x, f, hw, hh, s, glow, k] of GATES) { toothGate(c, x, f, hw, hh, s, glow, k); pitGates.push([x, f, hw, hh, s]); }
    const T = timber(0, 120, w, 300);
    const deck = (x0, x1, y, s) => {
      T.path([[x0, y, 3.4, 4], [(x0 + x1) / 2, y + 2, 3, 4], [x1, y - 1, 3.4, 4]], { seed: s, rough: 0.2 });
      for (let x = x0 + 8; x < x1; x += 22) T.path([[x, y, 2.4], [x + 5, y + 26 + wyrmHash(x | 0, s) * 16, 1.8]], { seed: s + x, rough: 0.2 });
    };
    const ladder = (x, y0, y1, lean) => { for (const d of [-5, 5]) T.path([[x + d, y0, 1.7, 6], [x + d + lean, y1, 1.7, 6]], { seed: x + d }); for (let y = y0 + 5; y < y1; y += 8) T.path([[x - 5 + lean * (y - y0) / (y1 - y0), y, 1.2, 7], [x + 5 + lean * (y - y0) / (y1 - y0), y, 1.2, 7]], { seed: y }); };
    deck(30, 176, 332, 41); deck(188, 280, 216, 43); deck(84, 156, 178, 45); deck(944, 1080, 320, 47); deck(896, 966, 216, 49); deck(1034, 1100, 192, 51);
    ladder(190, 218, 330, -34); ladder(132, 180, 330, -8); ladder(966, 216, 318, 22); ladder(1046, 194, 318, -6);
    T.paint(c, MINE.wood, { moon: PIT.gem, reach: 420, fill: 0.36, rim: 0.7, fire: [px, 372, 150], fireCols: MINE.warm });

    // Kristalle: der große an der Decke ist das Licht der Höhle
    for (const [x, y, rad] of [[gx, gy, 210], [238, 262, 90], [1046, 300, 80]]) dither(c, x - rad, y - rad, rad * 2, rad * 2, (X, Y) => 1 - Math.hypot(X - x, Y - y) / rad, MINE.cold, true);
    gemCluster(c, gx + 14, gy - 62, [[Math.PI * 0.72, 66, 9], [Math.PI * 1.36, 58, 8], [Math.PI * 0.86, 104, 13], [Math.PI * 1.2, 92, 11], [Math.PI * 1.03, 128, 16]]);
    dither(c, gx - 50, 0, 120, gy - 34, (x, y) => (Math.hypot((x - gx - 12) / 46, (y - gy + 84) / (32 + (wyrmNoise(x * 0.14, 3) - 0.5) * 26)) < 1 ? clamp(K.face(x, y) + K.lit(x, y, gx, gy + 20, 90) * 1.4 + 0.08, 0, 1) : null), MINE.rock);
    gemCluster(c, 226, 288, [[-0.75, 24, 4.5], [0.8, 30, 5], [-0.3, 40, 6.5], [0.3, 48, 7]]);
    gemCluster(c, 1052, 322, [[-0.7, 26, 5], [0.7, 20, 4], [-0.2, 40, 6.5]]);
    for (const [x, y] of [[gx - 2, gy + 30], [gx + 40, gy + 6], [gx - 34, gy + 10], [240, 246], [1044, 286]]) gemGlints.push([snap(x), snap(y), r() * 10]);

    // Gerüst: hintere Beine auf der Ebene, vordere als eigenes Bild vor dem Rad
    const B = timber(PIT.x - 150, 90, 300, 330);
    pitFrame(B, false);
    B.paint(c, MINE.wood, { moon: PIT.gem, reach: 300, fill: 0.2, rim: 0.7, fire: [px, 372, 90], fireCols: MINE.warm });
    frameFront = makeLayer(300, 300, (f) => {
      const F = timber(0, 0, 300, 300), [x, y] = pitFrame(F, true, PIT.x - 150, 120);
      F.paint(f, MINE.wood, pitLight(PIT.x - 150, 120));
      pixEllipse(f, x, y, 15, 15, MINE.iron[0]); pixEllipse(f, x, y, 13, 13, MINE.iron[1]); pixEllipse(f, x + 1, y - 1, 9, 9, '#3e3e50'); pixEllipse(f, x, y, 5, 5, MINE.iron[0]);      // Nabe
      for (let k = 0; k < 8; k++) box(f, x + Math.cos(k * 0.785) * 11 - 1, y + Math.sin(k * 0.785) * 11 - 1, 2, 2, MINE.iron[2]);
      for (const [bx, by, a] of [[x - 46, y + 78, 0.52], [x + 42, y + 74, -0.5]]) { f.save(); f.translate(bx, by); f.rotate(a); for (const v of [-7, 0, 7]) { box(f, -11, v, 22, 3, '#6a5c50'); box(f, -11, v + 2, 22, 2, '#15101a'); } f.restore(); }      // Taue
      skull(f, x - 20, y - 40, '#7a7484', '#ccc8dc'); skull(f, x + 18, y - 48, '#7a7484', '#ccc8dc');
    }).c;
    riders = RIDERS.map(([i, kind, L], n) => ({ cv: riderPic(kind, L, n + 2), a: i * Math.PI / 6, s: n * 1.7, k: kind === 'man' ? 1 : 0.5 }));
    while (bakeWheels());
    // Dunst über der Grube
    dither(c, 0, 330, w, GROUND_Y - 330, (x, y) => 1 - Math.abs(y - 400) / 70 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.8, bands([[0, '#5a5470', 0], [0.5, '#5a5470', 0.1], [1, '#6e6480', 0.24]], 6), true);
  }
  // Tropfsteine der Decke: [x, halbe Breite, Länge]
  const TIPS = [[60, 34, 60], [150, 22, 96], [214, 28, 50], [300, 18, 84], [372, 30, 46], [446, 14, 70], [508, 20, 30], [690, 22, 36], [744, 15, 66], [800, 26, 30], [946, 24, 90], [1000, 16, 60], [1062, 34, 84]];

  // Das Rad dreht sich, was daran hängt, bleibt im Lot; Ketten laufen in den Schacht, die Ränge johlen, Feuer und Kristalle leben
  function caveFarFx(c, t, ox, oy) {
    const cx = ox + PIT.x, cy = oy + PIT.y, tick = Math.floor(t * 60 / (PIT.turn * 60 / PIT.steps)), n = ((tick % PIT.steps) + PIT.steps) % PIT.steps;
    const turn = tick / PIT.steps * Math.PI / 6, [px, py] = PIT.mouth, beat = Math.max(0, 1 - ((t * 1.6) % 1) * 3);
    // Horde auf den Rängen: reißt im Takt der Trommeln die Waffen hoch
    for (const [x, y, hh, kind, s] of pitCrowd) {
      const X = ox + x, up = Math.sin(t * 5 + s * 4) > 0.5 || beat > 0.6 && s > 4 ? 2 : 0, Y = oy + y - up;
      box(c, X - 2, Y - hh, 8, 4, '#0b070c'); box(c, X, Y - hh + 4, 4, hh - 4, '#0b070c'); box(c, X, Y - hh - 4, 4, 4, '#0b070c'); box(c, X - 2, Y - hh - 4, 8, 2, '#0b070c');
      if (kind) box(c, X - 4, Y - hh - 8 - up, 2, hh + 6, '#0b070c');
      if (kind === 2) { const f = flick(t, s) > 0.86 ? 6 : 4; box(c, X - 6, Y - hh - 10 - up - f, 4, f, '#ff8a2a'); box(c, X - 5, Y - hh - 10 - up, 2, 2, '#ffe0a0'); }
    }
    // Ketten, vom Kranz senkrecht hinab
    const run = snap(t * PIT.r * Math.PI / 6 / PIT.turn) % 12;
    for (const [a, dir] of [[Math.PI, 1], [0, -1]]) {
      const [dx, dy] = wheelAt(a, PIT.r + 5, 0), X = snap(cx + dx), y0 = cy + dy, y1 = oy + py + 22;
      for (let y = y0 + ((run * dir + 12) % 12) - 12; y < y1; y += 12) { if (y >= y0) { box(c, X - 1, y, 4, 8, '#0a0a10'); box(c, X, y, 2, 6, '#5c5e74'); } if (y + 7 >= y0) box(c, X, y + 7, 2, 4, '#8a6a58'); }
    }
    const pic = wheelPics[n], hang = () => {
      for (const o of riders) { const [dx, dy] = wheelAt(o.a + turn, PIT.r + 2, 0.3); sway(c, o, snap(cx + dx), snap(cy + dy), t, 5); }
    };
    if (pic) c.drawImage(pic, snap(cx - WHEEL.w / 2), snap(cy - WHEEL.h / 2), WHEEL.w, WHEEL.h);
    hang();
    if (frameFront) c.drawImage(frameFront, cx - 150, oy + 120, 300, 300);
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.05 + Math.round((flick(t, 4) * 0.5 + beat * 0.5) * 4) / 4 * 0.06;
    pixEllipse(c, ox + px, oy + py + 22, 190, 40, '#ff8a2a'); pixEllipse(c, ox + px, oy + py + 26, 110, 26, '#ffb04a');
    for (const [x, f, hw, hh, s] of pitGates) { c.globalAlpha = Math.round(flick(t, s) * 4) / 4 * 0.07; pixEllipse(c, ox + x, oy + f - hh * 0.16, hw * 0.8, hh * 0.2, '#ff8a2a'); }
    for (let i = 0; i < 16; i++) {                        // Funken steigen aus dem Schacht
      const q = (t * 0.13 + i * 0.137) % 1, x = px + Math.sin(i * 2.4) * 130 + Math.sin(t * 0.8 + i) * 10;
      c.globalAlpha = (1 - q) * 0.8; box(c, ox + x, oy + py + 10 - q * 230, 2, 2, i % 3 ? '#ff8a3a' : '#ffd070');
    }
    c.restore();
    for (const [x, y, s] of gemGlints) {
      const ph = (t * 0.34 + s) % 1;
      if (ph > 0.08) continue;
      const k = ph > 0.02 && ph < 0.06 ? 8 : 4, X = ox + x, Y = oy + y;
      box(c, X - k, Y, k * 2 + 2, 2, '#c8d4ff'); box(c, X, Y - k, 2, k * 2 + 2, '#c8d4ff'); box(c, X, Y, 2, 2, '#ffffff');
    }
  }

  /* ---- Mittelebene: Rand der Grube. In der Mitte niedrig, damit Rad und Ränge frei stehen ---- */
  // Kriegstrommel von schräg vorn: Fell, Spannseile, Schädel am Reif. caveMidFx lässt das Fell beben
  function warDrum(c, x, y, R, s, cols = MINE.wood) {
    const at = (q) => x + s * q;
    dither(c, x - R * 1.6, y - R - 6, R * 3.2, R * 2 + 12, (X, Y) => {
      const u = (X - x) * s, v = Y - y, face = Math.hypot((u + R * 0.24) / (R * 0.8), v / R);
      if (face < 0.9) {                                              // Fell mit aufgemalter Hand
        const hand = Math.hypot((u + R * 0.24) / 0.8, v - R * 0.16) < R * 0.24 || (v < R * 0.12 && v > -R * (0.5 - Math.abs(u + R * 0.24) / R * 0.5) && Math.abs((((u + R * 0.24) / (R * 0.15) + 10.5) % 1) - 0.5) < 0.3 && Math.abs(u + R * 0.24) < R * 0.28);
        return hand ? 0.12 : clamp(0.7 - face * 0.34 - v / R * 0.16 + (wyrmNoise(X * 0.09, Y * 0.09) - 0.5) * 0.3, 0, 1);
      }
      if (face < 1) return 0.3 + (wyrmHash(Math.floor(Math.atan2(v, u) * 7), 3) > 0.5 ? 0.3 : 0);
      const w = R * (1 + 0.1 * Math.sin(clamp(u / R, 0, 1) * Math.PI));
      if (u < -R * 0.24 || u > R * 0.86 + 0.42 * Math.sqrt(Math.max(0, R * R - v * v)) - R * 0.3 || Math.abs(v) > w) return null;
      const rope = Math.abs(((v / R * 2.6 + u / R * 1.2 + 20) % 1) - 0.5) < 0.09 || Math.abs(((v / R * 2.6 - u / R * 1.2 + 20) % 1) - 0.5) < 0.09;
      return clamp(0.36 - v / R * 0.2 + (rope ? 0.3 : 0) + (Math.floor((v + 200) / 8) % 2 ? 0.05 : 0) - (Math.abs(v) > w - 3 ? 0.2 : 0), 0, 1);
    }, cols);
    for (const a of [-2.3, -1.57, -0.84]) skull(c, at(-R * 0.24 + Math.cos(a) * R * 0.86), y + Math.sin(a) * R * 1.03, '#7a7078', '#c4b8b4');
  }
  // Lore voll Erz und Kristall; tilt = umgekippt
  function mineCart(c, x, y, tilt, seed) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    for (let i = 0; i < 9; i++) { const a = -26 + i * 6.4, hh = 6 + wyrmHash(i, seed) * 9; c.fillStyle = i % 3 === 1 ? '#4a58c4' : '#1c1a28'; c.beginPath(); c.moveTo(a - 5, -36); c.lineTo(a - 1, -36 - hh); c.lineTo(a + 6, -36); c.closePath(); c.fill(); if (i % 3 === 1) { c.fillStyle = '#b4c4ff'; c.fillRect(a - 2, -36 - hh + 3, 2, hh - 4); } }
    hoardPoly(c, 0, 0, 0, [[-34, -38], [34, -38], [25, -9], [-25, -9]], ['#060509', '#28232e', '#64586a']);
    c.fillStyle = '#74667a'; c.fillRect(-36, -40, 72, 3); c.fillStyle = '#16121a'; c.fillRect(-36, -37, 72, 2);
    for (const k of [-18, 0, 18]) { c.fillStyle = '#16121a'; c.fillRect(k * 0.9 - 1, -35, 4, 25); c.fillStyle = '#8a7c8c'; for (const v of [-32, -16]) c.fillRect(k * 0.9, v, 2, 2); }
    c.fillStyle = '#6a3420'; c.fillRect(-22, -28, 8, 12); c.fillRect(8, -24, 10, 9);       // Rost
    c.restore();
    for (const k of [-15, 15]) { const wx = x + k * Math.cos(tilt) + 6 * Math.sin(tilt), wy = y + k * Math.sin(tilt) - 6 * Math.cos(tilt); pixEllipse(c, wx, wy, 8, 8, '#060509'); pixEllipse(c, wx, wy, 6, 6, '#3a3442'); pixEllipse(c, wx, wy, 3, 3, '#0c0a10'); box(c, wx - 3, wy - 6, 6, 2, '#8a7c90'); }
  }
  let caveSwing = [], caveDrums = [];
  function caveMid(c, w, h) {
    const r = mulberry32(83), base = GROUND_Y - 6, PX = 748, GX = 990;      // Grube und Kristall aus Sicht der Ebene, Kamera in der Mitte
    caveSwing = []; caveDrums = [];
    const K = crag(0, 0, w, h, 17, 0.8), gems = [[206, base - 30, 70], [1236, base - 34, 76]];
    // Felspfeiler rahmen das Bild, unten eine Halde, in der Mitte nur kniehoch
    const PILE = [[-10, 86, 0], [268, 34, 1], [1128, 36, 2], [1400, 92, 3]];
    const sides = PILE.map(([, hw, s]) => perLine((y) => hw * (0.62 + Math.abs((y / base - 0.52) * 2) ** 2.2 * 0.75) + (wyrmNoise(y * 0.024, s * 9) - 0.5) * hw * 0.45 + (wyrmNoise(y * 0.09, s * 9 + 4) - 0.5) * 7));
    const heap = perLine((x) => base - 6 - 34 * Math.min(1, Math.max(0, Math.abs(x - PX) - 190) / 330) * (0.4 + wyrmNoise(x * 0.016, 61) * 0.9) - wyrmNoise(x * 0.07, 63) * 9);
    const solid = (x, y) => y > heap(x) || PILE.some(([px], i) => Math.abs(x - px - (y - base) * (i % 2 ? 0.05 : -0.03)) < sides[i](y));
    dither(c, 0, 0, w, h, (x, y) => {
      if (!solid(x, y)) return null;
      const s = x < PX ? 1 : -1, edge = !solid(x + 3 * s, y) ? 0.3 : y > heap(x) && !solid(x, y - 3) ? 0.36 : !solid(x - 3 * s, y) ? 0.05 : 0;
      let v = K.face(x, y) * 0.9 + K.lit(x, y, GX, 90, 300) * 0.55 + edge * Math.exp(-Math.abs(x - PX) / 560);
      for (const [X, Y, q] of gems) if (Math.abs(x - X) < 200) v += K.lit(x, y, X, Y, q);
      return clamp(v, 0, 1);
    }, MINE.near);
    dither(c, 0, 150, w, h - 150, (x, y) => (solid(x, y) ? clamp(K.lit(x, y, PX, 390, 190) * 1.3, 0, 1) : null), MINE.warm, true);

    const T = timber(0, 0, w + 2, h), P = (pts, seed, rough = 0.18) => T.path(pts, { seed, rough });
    // Förderturm links und Trommelbühne rechts: Stämme, Streben, Bohlen
    const tower = (x, W2, top, s) => {
      for (const k of [-1, 1]) { P([[x + k * W2, base + 6, 7.5, k * 4], [x + k * W2 * 0.86, base - 90, 6.6, k * 4], [x + k * W2 * 0.7, top, 6, k * 4]], s + k); }
      P([[x - W2 * 1.3, top + 8, 5.6, 10], [x + W2 * 1.3, top + 4, 5.6, 10]], s + 3);
      P([[x - W2 * 1.02, base - 74, 4.8, 10], [x + W2 * 1.02, base - 78, 4.8, 10]], s + 5);
      P([[x - W2 * 0.84, base - 76, 3.8, 6], [x + W2 * 0.7, top + 8, 3.6, 6]], s + 7); P([[x + W2 * 0.96, base - 4, 3.8, 6], [x - W2 * 0.86, base - 74, 3.6, 6]], s + 9);
    };
    tower(410, 46, 210, 101); tower(1040, 58, 306, 121);
    P([[330, 176, 5.4, 12], [410, 204, 6, 12], [524, 178, 4.6, 12], [560, 166, 3.6, 12]], 141);                  // Kranarm des Turms
    for (let k = 0; k < 9; k++) P([[984 + k * 14, 300, 6, 16], [988 + k * 14, 306, 5.4, 18]], 150 + k, 0.1);      // Bohlen der Bühne
    // Zaun der Kampfgrube: zugespitzte Pfähle, nach innen geneigt; in der Mitte fehlen welche
    for (let x = 486, i = 0; x < 1000; x += 15 + r() * 9, i++) {
      if (Math.abs(x - 716) < 74 && i % 3) continue;
      const hh = (18 + r() * 18) * (Math.abs(x - PX) < 150 ? 0.7 : 1), lean = (PX - x) * 0.03 + (r() - 0.5) * 8;
      P([[x, base + 6, 4.4, 14], [x + lean * 0.7, base - hh * 0.72, 3.9, 14], [x + lean, base - hh - 5, 0.8, 14]], 170 + i, 0.14);
    }
    P([[500, base - 15, 2.6, 19], [580, base - 18, 2.4, 19], [640, base - 13, 2.4, 19]], 220); P([[806, base - 14, 2.4, 19], [900, base - 19, 2.4, 19], [990, base - 14, 2.6, 19]], 221);
    // Stollenportal links am Pfeiler: Stützen, Kappe
    for (const x of [98, 178]) P([[x, base + 6, 9, 10], [x + (x < 130 ? 4 : -4), base - 104, 8, 10]], 230 + x);
    P([[80, base - 104, 9, 14], [138, base - 112, 8.4, 14], [198, base - 106, 9, 14]], 233);
    dither(c, 98, base - 106, 80, 112, (x, y) => clamp(0.4 * Math.exp(-(base - y) / 40) - Math.abs(x - 138) / 200 + (wyrmNoise(x * 0.12, y * 0.09) - 0.5) * 0.16, 0, 1), MINE.pit);
    T.paint(c, MINE.wood, { moon: [GX, 90], reach: 620, fill: 0.42, rim: 0.6, fire: [PX, 380, 230], fireCols: MINE.warm });
    // Seilwicklungen und Schädel an den Balken
    for (const [x, y] of [[372, base - 74], [450, base - 78], [986, base - 76], [1094, base - 80], [102, base - 102], [174, base - 104]]) for (const v of [-5, 0, 5]) { box(c, x - 9, y + v, 19, 3, '#74624e'); box(c, x - 9, y + v + 2, 19, 2, '#17121a'); }
    for (const x of [128, 146]) skull(c, x, base - 108, '#7a7078', '#c8bcc0');
    // Trommeln: eine große auf der Bühne, eine kleinere am Boden
    for (const [x, y, R, s] of [[1044, 258, 44, 1], [322, base - 28, 30, -1]]) { warDrum(c, x, y, R, s); caveDrums.push([x - s * R * 0.24, y, R]); }
    // Kristalle zwischen den Steinen
    for (const [x, y, rad] of gems) dither(c, x - rad, y - rad, rad * 2, rad * 2, (X, Y) => 0.85 - Math.hypot(X - x, Y - y) / rad, MINE.cold, true);
    gemCluster(c, 212, base - 4, [[-0.7, 26, 5], [0.75, 30, 5.5], [-0.25, 50, 8], [0.25, 38, 7]]);
    gemCluster(c, 1236, base - 2, [[-0.8, 30, 6], [0.8, 26, 5], [0.3, 46, 8], [-0.25, 60, 9]]);
    // Gleis mit Schwellen, Loren
    for (let x = 0; x < w; x += 20) { box(c, x, base - 2, 12, 5, '#1a1218'); box(c, x, base - 2, 12, 2, '#4a3834'); }
    box(c, 0, base - 5, w, 4, '#0c0a10'); box(c, 0, base - 5, w, 2, '#7a7288');
    mineCart(c, 596, base - 5, 0, 3); mineCart(c, 1172, base - 8, -0.5, 7);
    for (let i = 0; i < 26; i++) { const x = 1100 + r() * 56, s = 3 + r() * 5; hoardPoly(c, x, base - 1 - r() * 5, r() * 3, [[-s, 0], [0, -s], [s, 0], [0, s * 0.6]], i % 4 ? ['#060509', '#28232e', '#64586a'] : ['#0b0c22', '#4a58c4', '#c4d0ff'], 2); }
    // Pfähle mit Schädeln
    for (const [x, hh] of [[540, 84], [866, 92], [936, 70], [1290, 78]]) pike(c, x, base + 4, hh, '#2a1e20', '#857a80', '#d0c4c4');
    // Banner der Grubenherren am Turm
    dither(c, 392, 222, 40, 86, (x, y) => {
      const u = (x - 412) / 17, v = (y - 222) / 80, wave = Math.sin(v * 6 + u) * 0.12;
      if (Math.abs(u) > 1 || v > 0.84 + wyrmHash(x >> 2, 5) * 0.2 - Math.abs(u) * 0.1) return null;
      const hand = Math.hypot(x - 412, (y - 266) * 0.9) < 7 || (y > 246 && y < 264 && Math.abs(((x - 402.5) / 5.5) % 1 - 0.5) < 0.32 && Math.abs(x - 412) < 11 && y > 248 + Math.abs(x - 413) * 0.5);
      return hand ? 1 : clamp(0.36 + wave - u * 0.12 + (wyrmNoise(x * 0.12, y * 0.12) - 0.5) * 0.3, 0, 0.74);
    }, bands([[0, '#1c060a'], [0.4, '#4e0e12'], [0.74, '#8a2018'], [0.8, '#a89a90'], [1, '#d8ccc0']], 9));
    // Hängendes an Kranarm und Decke: pendelt (caveMidFx)
    const hung = (kind, x, y, L, s) => caveSwing.push({ cv: riderPic(kind, L, caveSwing.length + 4), x: snap(x), y, s: x, k: s });
    hung('captive', 546, 172, 40, 0.5); hung('bones', 1262, -4, 128, 0.6); hung('man', 208, -4, 150, 0.9);
    dither(c, 0, base - 50, w, h - base + 50, (x, y) => Math.abs(y - base + 6) / 44 + (wyrmNoise(x * 0.014, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#6a6284', 0.22], [0.5, '#5a5474', 0.1], [1, '#4a4664', 0]], 5), true);
  }
  // Käfige pendeln, die Trommeln schlagen: Das Fell bebt, Staub springt vom Rand
  function caveMidFx(c, t, ox, oy) {
    for (const o of caveSwing) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
    const q = (t * 1.6) % 1;
    for (const [x, y, R] of caveDrums) {
      if (q > 0.4 || ox + x < -60 || ox + x > VIEW_W + 60) continue;
      const k = q / 0.4;
      c.save(); c.globalAlpha = Math.round((1 - k) * 5) / 5 * 0.7;
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; box(c, ox + x + Math.cos(a) * R * 0.72 * k, oy + y + Math.sin(a) * R * 0.88 * k, 2, 2, '#f0d8b0'); }
      for (let i = 0; i < 6; i++) box(c, ox + x + (i - 2.5) * R * 0.3, oy + y - R - k * (6 + (i * 7) % 9), 2, 2, '#8a7c88');
      c.restore();
    }
  }

  /* Boden der Grube: gebrochene Platten, zertretener Schutt, Bohlenstege und Gitter über alten Zellen. In den Mulden steht
     Sickerwasser und spiegelt (caveWet) */
  const cavePool = (x, y, h) => wyrmNoise(x * 0.0078 + 51, y / h * 2.2 + 14) * 0.8 + wyrmNoise(x * 0.05, y * 0.13 + 27) * 0.2 - 0.67 - Math.max(0, 0.15 - y / h) * 1.4;      // > 0: Wasser
  const CAVE_DECK = [[330, 210], [1040, 170], [1560, 230]], CAVE_GRATE = [[720, 40], [1364, 34], [170, 44]];      // Stege [x, Breite], Gitter [x, y]
  const onDeck = (x, y) => CAVE_DECK.some(([a, b]) => x > a - y * 0.35 && x < a + b + y * 0.35);
  function caveWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (cavePool(x, y, h) > 0.012 && !onDeck(x, y) ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function caveGround(c, w, h) {
    const r = mulberry32(89), fade = (y) => 1 - 0.64 * Math.pow(y / h, 0.8);
    const DIRT = bands([[0, '#040408'], [0.3, '#0d0b14'], [0.55, '#1c1824'], [0.8, '#383040'], [1, '#6c5e6c']], 9);
    const SLAB = bands([[0, '#050509'], [0.3, '#14131f'], [0.55, '#292738'], [0.8, '#4c4a62'], [1, '#9290b0']], 10);
    const POOL = bands([[0, '#04050a'], [0.5, '#0c1122'], [0.85, '#242e54'], [1, '#8a9cd8']], 7);
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.76 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.6;
      const s = 0.4 + y / h;
      return clamp((0.4 + (wyrmNoise(x * 0.04 / s, y * 0.1 / s) - 0.5) * 0.5 + (wyrmNoise(x * 0.16 / s, y * 0.4 / s) - 0.5) * 0.3 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.12) * fade(y), 0, 1);
    }, DIRT);
    // Platten: unregelmäßige Vielecke, zum Betrachter hin größer; manche fehlen
    const plate = (x, y) => {
      const v = Math.pow(y / h, 0.7) * 3.6 + 0.35, wide = 58 + v * 18, u = (x - 960) / wide + 40, i0 = Math.floor(u), j0 = Math.floor(v);
      let a = 9, b = 9, id = 0, hy = 0;
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
        const dx = i + 0.12 + 0.76 * wyrmHash(i + 31, j) - u, dy = j + 0.12 + 0.76 * wyrmHash(i, j + 77) - v, d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; id = i * 57 + j * 131; hy = dy; } else if (d < b) b = d;
      }
      return [Math.sqrt(b) - Math.sqrt(a), id, hy];
    };
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 4 || cavePool(x, y, h) > -0.03) return null;
      const [gap, id, hy] = plate(x, y), own = wyrmHash(id, 5), worn = wyrmNoise(x * 0.1, y * 0.24) * 0.05;
      if (own < 0.16) return null;
      if (gap < 0.055 + worn) return 0.03;
      const edge = gap < 0.15 + worn ? (hy > 0.08 ? 0.3 : hy < -0.08 ? -0.14 : 0.06) : 0, crack = Math.abs(wyrmNoise(x * 0.03 + id, y * 0.1) - 0.5) < 0.016 ? -0.26 : 0;
      return clamp((0.45 + (own - 0.58) * 0.5 + edge + crack + (wyrmNoise(x * 0.05, y * 0.14) - 0.5) * 0.24 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.06) * fade(y) * 1.15, 0, 1);
    }, SLAB);
    // Sickerwasser: dunkler Spiegel, der hintere Rand im Schatten, der vordere hell
    dither(c, 0, 0, w, h, (x, y) => {
      const p = cavePool(x, y, h);
      if (p < 0) return p > -0.02 ? 0.02 : null;
      return cavePool(x, y - 4, h) < 0 ? 0.08 : clamp(0.4 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (cavePool(x, y + 3, h) < 0 ? 0.44 : 0), 0, 1) * (0.5 + 0.5 * fade(y));
    }, POOL);
    // altes Blut, in die Fugen gelaufen
    for (let i = 0; i < 7; i++) {
      const x0 = (i + 0.2 + r() * 0.6) * w / 7, y0 = 16 + r() * 30, rx = 22 + r() * 26;
      dither(c, x0 - rx * 1.4, y0 - 12, rx * 2.8, 26, (x, y) => {
        const d = Math.hypot((x - x0) / rx, (y - y0) / (rx * 0.2)) + (wyrmNoise(x * 0.06, y * 0.18 + i) - 0.5) * 0.9;
        return d > 1 || cavePool(x, y, h) > 0 ? null : clamp(1 - d, 0, 1);
      }, bands([[0, '#2c0a10', 0.55], [0.5, '#420c12', 0.7], [1, '#6a1416', 0.75]], 5), true);
    }
    // Gitter über den Zellen: unten schwach Glut, Hände greifen durch die Stäbe
    for (const [gx, gy] of CAVE_GRATE) {
      const wd = (y) => 44 + (y - gy) * 0.5, H = 22;
      dither(c, gx - 66, gy - 4, 132, H + 8, (x, y) => {
        const q = Math.abs(x - gx) / wd(y), v = (y - gy) / H;
        if (v < -0.14 || v > 1.14 || q > 1.08) return null;
        if (v < 0 || v > 1 || q > 1) return v < 0 ? 0.3 : v > 1 ? 0.86 : 0.6;                       // Rahmen
        const bar = (((x - gx) / wd(y) * 5.5 + 40) % 1);
        if (bar < 0.3) return bar < 0.13 ? 0.82 : 0.44;
        if (Math.abs(v - 0.5) < 0.09) return 0.6;
        return 0.02 + (v > 0.55 ? 0.14 : 0);
      }, bands([[0, '#050406'], [0.16, '#2a100c'], [0.3, '#1a1822'], [0.6, '#3a3848'], [1, '#7e7c96']], 9));
      for (const dx of [-22, 14]) { box(c, gx + dx, gy + 6, 10, 4, '#6a4c46'); box(c, gx + dx, gy + 6, 10, 2, '#a07a6a'); for (let k = 0; k < 4; k++) box(c, gx + dx + k * 3, gy + 10, 2, 4, '#7a5a50'); }
    }
    // Bohlenstege quer über die Mulden
    for (const [a, b] of CAVE_DECK) dither(c, a - 40, 2, b + 80, h - 2, (x, y) => {
      const rowY = Math.pow(y / h, 0.72) * 5, row = Math.floor(rowY), f = rowY - row;
      const l = a - y * 0.35 + (wyrmHash(row, a) - 0.5) * 26, R = a + b + y * 0.35 + (wyrmHash(row, a + 5) - 0.5) * 26;
      if (x < l || x > R || row > 3 || wyrmHash(row, a + 9) < 0.14) return x > l + 4 && x < R + 5 && row <= 4 && f < 0.12 ? 0.01 : null;
      if (f > 0.9) return 0.02;
      const nail = (x - l < 12 && x - l > 8 || R - x < 12 && R - x > 8) && Math.abs(f - 0.45) < 0.14;
      const split = Math.abs(wyrmNoise(x * 0.012 + row * 9, y * 0.12) - 0.5) < 0.02;
      return clamp(((nail ? 0.95 : 0.46) + (f < 0.16 ? 0.24 : 0) + (split ? -0.34 : 0) + (wyrmNoise(x * 0.035, y * 0.7 + row * 7) - 0.5) * 0.5 + (wyrmHash(row, a + 3) - 0.5) * 0.2) * fade(y), 0, 1);
    }, bands([[0, '#050406'], [0.3, '#1a1216'], [0.55, '#35262a'], [0.8, '#5e463e'], [1, '#a4806a']], 9));
    // Kiesel und Erzsplitter
    for (let i = 0; i < 120; i++) {
      const x = snap(r() * w), y = snap(5 + r() * (h - 14)), s = y > 36 ? 2 : 0;
      if (cavePool(x, y, h) > -0.01 || onDeck(x, y)) continue;
      if (i % 11 === 0) { box(c, x, y - 4 - s, 4, 6 + s, '#4a58c4'); box(c, x, y - 4 - s, 2, 4 + s, '#b4c4ff'); box(c, x - 2, y + 2, 8, 2, '#050509'); continue; }
      box(c, x, y + 2, 6 + s, 2, '#050509'); box(c, x, y, 4 + s, 2 + (i % 3 ? 0 : 2), y > 36 ? '#282434' : '#3e3a50'); box(c, x, y, 2 + s, 2, y > 36 ? '#3c384c' : '#6c688a');
    }
    // Ketten mit Handschellen, zerbrochene Speere, Gebeine
    for (let i = 0; i < 6; i++) {
      let x = (i + r() * 0.6) * w / 6 + 40, y = 16 + r() * 26;
      for (let k = 0; k < 9; k++) { box(c, x, y + 2, 6, 2, '#050509'); box(c, x, y, 6, 2, k % 2 ? '#74748c' : '#3e3e50'); if (k % 2) box(c, x + 2, y, 2, 2, '#0a0a10'); x += 6; y += Math.round(Math.sin(k * 0.9 + i)) * 2; }
      c.strokeStyle = '#050509'; c.lineWidth = 5; c.beginPath(); c.arc(x + 6, y + 1, 6, 0, 7); c.stroke(); c.strokeStyle = '#74748c'; c.lineWidth = 2.5; c.beginPath(); c.arc(x + 6, y, 6, 0, 7); c.stroke();
    }
    for (let i = 0; i < 6; i++) { const x = r() * w, y = 12 + r() * 20, a = (r() - 0.5) * 0.5, ex = x + Math.cos(a) * 44, ey = y + Math.sin(a) * 14; litLine(c, [[x, y], [ex, ey]], 3, ['#050406', '#3c2a26', '#7e6050']); hoardPoly(c, ex, ey, a + Math.PI / 2, [[-4, 0], [0, -14], [4, 0]], MINE.iron, 2); }
    bones(c, r, w, 14, '#6e6872');
    for (let i = 0; i < 6; i++) { const x = (i + 0.2 + r() * 0.6) * w / 6, y = 12 + r() * 16; box(c, x - 6, y + 5, 16, 2, '#050509'); skull(c, x, y, '#746e7c', '#b8b2c4'); }
  }

  /* Vordergrund: Abraumhalden im Dunkel, nur der Kamm im kalten Licht. Dazwischen im Wechsel Spitzhacke und Schaufel, Kristalle,
     ein Lorenrad mit Kette, der Schädel eines Orks und Pfähle; alles bleibt unter den Füßen (FRONT_TOP) */
  function caveFront(c) {
    const r = mulberry32(109), base = VIEW_H + 6, N = 10, W = Math.ceil(FRONT_SPAN / 2) * 2 + 240;
    const HEAP = bands([[0, '#020204'], [0.4, '#08070d'], [0.75, '#1b1928'], [1, '#5c5a7c']], 9), WOOD_N = ['#030204', '#150f12', '#5a4238'], IRON_N = ['#030305', '#13131b', '#62647c'], BONE = ['#040305', '#1e1a20', '#8a8290'];
    const K = crag(0, VIEW_H - 84, W, 90, 71, 0.9);
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0:                                                                                     // Spitzhacke und Schaufel im Abraum
          litLine(c, [[fx - 26, base], [fx + 4, VIEW_H - 62]], 5, WOOD_N);
          c.save(); c.translate(fx + 4, VIEW_H - 62); c.rotate(0.44); hoardPoly(c, 0, 0, 0, [[-36, 13], [-20, -2], [0, -8], [20, -2], [36, 13], [18, 5], [0, 1], [-18, 5]], IRON_N, 2); c.restore();
          litLine(c, [[fx + 60, base], [fx + 46, VIEW_H - 46]], 4, WOOD_N); hoardPoly(c, fx + 45, VIEW_H - 48, -0.22, [[-10, 2], [-11, -16], [0, -26], [11, -16], [10, 2]], IRON_N, 2);
          break;
        case 1:                                                                                     // Kristalle, groß und nah
          for (const [a, len, hw] of [[-0.75, 40, 7], [0.72, 46, 8], [-0.3, 60, 10], [0.24, 74, 12]]) {
            c.save(); c.translate(fx, base); c.rotate(a);
            const f = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([u, v], k) => (k ? c.lineTo(u * hw, -v * len) : c.moveTo(u * hw, -v * len))); c.closePath(); c.fill(); };
            f([[-1.2, 0], [-1.2, 0.8], [0, 1.03], [1.2, 0.8], [1.2, 0]], '#030308'); f([[-1, 0], [-1, 0.78], [-0.1, 0.98], [-0.3, 0.7], [-0.3, 0]], '#343e88'); f([[-0.3, 0], [-0.3, 0.7], [-0.1, 0.98], [1, 0.78], [1, 0]], '#12163a');
            f([[-0.96, 0.2], [-0.96, 0.78], [-0.7, 0.83], [-0.7, 0.2]], '#8a9cf0');
            c.restore();
          }
          break;
        case 2: {                                                                                   // Lorenrad mit Kette
          const y = VIEW_H - 32;
          for (const [R, col] of [[36, '#030305'], [34, '#5a5c74'], [32, '#14141c'], [25, '#030305'], [23, '#4a4c62'], [22, '#0a0a10']]) { c.fillStyle = col; ell(c, fx + (R === 32 || R === 22 ? 1.5 : 0), y + (R === 32 || R === 22 ? 1.5 : 0), R, R); c.fill(); }
          for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; litLine(c, [[fx, y], [fx + Math.cos(a) * 25, y + Math.sin(a) * 25]], 5, IRON_N); }
          c.fillStyle = '#5a5c74'; ell(c, fx, y, 9, 9); c.fill(); c.fillStyle = '#14141c'; ell(c, fx + 1, y + 1, 8, 8); c.fill();
          for (let k = 0; k < 8; k++) { c.strokeStyle = k % 2 ? '#3c3e52' : '#1c1c28'; c.lineWidth = 4; c.beginPath(); c.ellipse(fx + 40 + k * 11, VIEW_H - 24 + Math.sin(k * 0.8) * 5 + k, k % 2 ? 7 : 6, k % 2 ? 4 : 2, 0.2, 0, 7); c.stroke(); }
          break;
        }
        case 3:                                                                                     // Schädel eines Orks: Hauer, Eisenhaube
          c.save(); c.translate(fx + 8, VIEW_H - 30); c.rotate(0.14);
          hoardPoly(c, 0, 0, 0, [[-28, -14], [-22, -34], [0, -42], [22, -34], [28, -12], [22, 8], [16, 26], [-14, 28], [-22, 10]], BONE, 3);
          hoardPoly(c, 0, 0, 0, [[-31, -14], [-25, -36], [0, -45], [25, -36], [31, -13], [0, -20]], IRON_N, 2);
          c.fillStyle = '#030204'; ell(c, -11, -6, 8, 7); c.fill(); ell(c, 12, -5, 8, 7); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(-4, 9); c.lineTo(5, 9); c.closePath(); c.fill();
          for (let k = -2; k < 3; k++) c.fillRect(k * 6 - 1, 15, 2, 10);
          for (const s of [-1, 1]) hoardPoly(c, s * 17, 20, 0, [[-5, 4], [-3, -8], [s * 6, -24], [4, -6], [5, 4]], ['#040305', '#4a424a', '#c8bec0'], 2);
          c.restore();
          break;
        default:                                                                                    // Pfähle mit Strick
          for (const [dx, hh, l] of [[-34, 58, -7], [-10, 74, 3], [16, 62, 8], [40, 70, -4]]) hoardPoly(c, fx + dx, base, 0, [[-8, 0], [l - 6, -hh + 16], [l, -hh], [l + 6, -hh + 16], [8, 0]], WOOD_N, 2);
          for (const v of [0, 5]) litLine(c, [[fx - 44, VIEW_H - 30 + v], [fx, VIEW_H - 26 + v], [fx + 50, VIEW_H - 32 + v]], 2.5, ['#030204', '#2a201c', '#7a6450']);
      }
      for (const [dx, hw, hh, s] of [[10, 122 + r() * 26, 32 + r() * 12, 0], [168, 98, 20, 3]]) {      // Halden davor
        const cx = x + dx, top = perLine((X) => base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 1.1 - (wyrmNoise(X * 0.05, i * 7 + s) - 0.2) * 12 - wyrmHash(X >> 3, i + s) * 5);
        dither(c, cx - hw, VIEW_H - 70, hw * 2, 76, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.82 : 0.2 + K.face(X, Y) * 1.6 + K.lit(X, Y, X - 300, Y - 500, 9000) * 0.5 - d * 0.008) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
      }
    }
  }

  /* Pechfeuer der Grube: roher Stamm mit Eisenkorb, daran Hauer, Schädel und Ketten. Der Stamm ist gebacken (lightPic), Flammen und
     Korbstäbe davor entstehen je Bild neu (caveLight). Fuß = (44, 164) */
  let caveStakes = null;
  const caveLightPic = (i) => (caveStakes || (caveStakes = [0, 1].map((n) => bowlPic(makeLayer(88, 170, (c) => {
    const X = 44, Y = 164, T = timber(0, 0, 88, 170), cols = bands([[0, '#070509'], [0.3, '#20161a'], [0.6, '#4a3430'], [0.85, '#946a4a'], [1, '#f0b870']], 10);
    T.path([[X, Y + 2, 7.5], [X + 2 - n * 4, Y - 44, 6], [X - 1 + n * 2, Y - 90, 5.4], [X, Y - 116, 5.4]], { seed: 340 + n, rough: 0.2 });
    for (const k of [-1, 1]) T.path([[X + k * 22, Y + 1, 3.6, 5], [X + k * 11, Y - 12, 3.8, 5], [X, Y - 32, 3.4, 5]], { seed: 344 + k + n, rough: 0.2 });
    T.path([[X - 24, Y - 1, 3.4, 9], [X, Y - 5, 3.8, 9], [X + 24, Y - 1, 3.4, 9]], { seed: 348 + n, rough: 0.2 });
    T.path([[X - 20, Y - 92 + n * 3, 2.8, 8], [X, Y - 95, 3.2, 8], [X + 20, Y - 90 - n * 3, 2.8, 8]], { seed: 350 + n, rough: 0.2 });      // Querholz
    T.paint(c, cols, { moon: [X, Y - 134], reach: 80, fill: 0.44, bark: 0.8 });
    for (const y of [-37, -33, -29, -98, -94]) { box(c, X - 8, Y + y, 17, 2, '#7a6248'); box(c, X - 8, Y + y + 2, 17, 2, '#1c1412'); }
    // Korb: Boden, Reif, hintere Stäbe
    hoardPoly(c, X, Y - 112, 0, [[-6, 6], [-11, 0], [11, 0], [6, 6]], MINE.iron, 2);
    for (const k of [-1, 1]) litLine(c, [[X + k * 9, Y - 112], [X + k * 14, Y - 122], [X + k * 14, Y - 132]], 2.5, MINE.iron);
    box(c, X - 11, Y - 116, 22, 4, '#2a1410'); box(c, X - 9, Y - 116, 4, 2, '#c84a1a'); box(c, X + 1, Y - 116, 6, 2, '#ff8a2a');
    // Schädel mit Hauern in der Mitte, am Querholz Ketten mit Knochen
    const S = n ? ['#7a7078', '#cabec0'] : ['#8a7e76', '#dccab4'];
    dither(c, X - 10, Y - 90, 21, 24, (x, y) => {
      const u = (x - X - 0.5) / 9, v = (y - Y + 80) / 9;
      if (v < 0.55 ? u * u + (v / 1.02) ** 2 > 1 : Math.abs(u) > 0.62 || v > 1.35) return null;
      if (Math.hypot((Math.abs(u) - 0.42) / 0.3, (v - 0.12) / 0.34) < 1 || (Math.abs(u) < 0.14 && v > 0.42 && v < 0.72)) return 0;
      return v > 0.92 && (x >> 1) % 2 ? 0.2 : clamp(0.72 - v * 0.3 - u * 0.12, 0, 1);
    }, bands([[0, '#0a070a'], [0.5, S[0]], [1, S[1]]], 7));
    for (const k of [-1, 1]) { box(c, X + k * 7 - (k > 0 ? 1 : 2), Y - 74, 3, 6, S[1]); box(c, X + k * 9 - 1, Y - 78, 2, 6, S[1]); }
    for (const [k, len] of [[-1, 4 + n * 2], [1, 6 - n * 2]]) {
      for (let q = 0; q < len; q++) { box(c, X + k * 18 - 1, Y - 88 + q * 5, 3, 3, '#7a7c92'); box(c, X + k * 18, Y - 85 + q * 5, 2, 2, '#2a2a36'); }
      const y = Y - 88 + len * 5; if ((k > 0) === !!n) skull(c, X + k * 18 - 1, y + 4, ...S); else { box(c, X + k * 18 - 1, y, 3, 12, S[0]); box(c, X + k * 18 - 3, y - 1, 7, 3, S[1]); box(c, X + k * 18 - 3, y + 11, 7, 3, S[1]); }
    }
  }), 22, 82))))[i % 2];
  function caveLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 10) + i) * 2);
    flame(c, -6, -116, 6, 22 * f, sway * 0.6, '#a8260c'); flame(c, 7, -116, 6, 20 * f, sway * 0.7, '#a8260c');
    flame(c, 0, -116, 12, 50 * f, sway, '#c8341a');
    flame(c, 0, -116, 9, 36 * f, sway * 0.8, '#ff8a2a');
    flame(c, 0, -116, 4, 21 * f, sway * 0.5, '#fff0b0');
    c.fillStyle = '#16121a'; for (const x of [-9, -1, 7]) c.fillRect(x, -130, 3, 18);
    c.fillStyle = '#c87a4a'; for (const x of [-9, -1, 7]) c.fillRect(x, -130, 1, 18);
    c.fillStyle = '#2a2a36'; c.fillRect(-15, -132, 30, 4); c.fillStyle = '#a89080'; c.fillRect(-15, -132, 30, 2);
  }

  /* Pulverfass (Arena-Objekt, gezeichnet in js/render.js): stehend 40 × 46 mit Fuß (20, 44), rollend der Deckel in 16 Drehungen,
     36 × 36 um die Mitte. Breite und Höhe wie bisher */
  let kegPics = null;
  function bakeKegs() {
    const WOOD_K = bands([[0, '#0c0608'], [0.25, '#38190e'], [0.5, '#6e3a1a'], [0.75, '#a8642a'], [1, '#eaa85a']], 11), IRON_K = bands([[0, '#0a0a10'], [0.4, '#30303e'], [0.75, '#66687e'], [1, '#c0c4dc']], 8);
    // Brandzeichen: rote Flamme auf verkohltem Holz, weithin zu erkennen (−1 = außerhalb)
    const mark = (u, v) => { const q = (v + 8) / 14; return Math.hypot(u, v) > 9 ? -1 : q > 0 && q < 1 && Math.abs(u - Math.sin(v * 0.7) * 0.9) < 5 * Math.sin(Math.pow(q, 1.5) * Math.PI) + 0.6 ? (Math.abs(u) < 1.7 && v > -1 && v < 5 ? 2 : 1) : 0; };
    const BRAND = [[34, 12, 10, 1], [226, 58, 20, 1], [255, 200, 96, 1]];
    const stand = makeLayer(40, 46, (c) => {
      const X = 20, Y = 44, half = (v) => 12.4 + 2.8 * Math.sin(clamp(v / 33, 0, 1) * Math.PI);
      box(c, X - 14, Y - 1, 28, 3, '#070508');
      const part = (iron) => dither(c, 2, 8, 36, 38, (x, y) => {
        const v = Y - y, u = (x - X) / half(v);
        if (v < 0 || v > 33 || Math.abs(u) > 1) return null;
        const hoop = Math.min(Math.abs(v - 6), Math.abs(v - 27)) < 2.2;
        if (hoop !== iron) return null;
        const a = Math.asin(clamp(u, -1, 1)), lit = Math.cos(a + 0.75);
        if (iron) return clamp(0.06 + lit * 0.5 + (Math.floor(a * 6 + 40) % 4 === 0 ? 0.3 : 0), 0, 1);
        const q = a * 4.2 + 20, s = q - Math.floor(q);
        return clamp(0.12 + lit * 0.62 + (wyrmHash(Math.floor(q), 9) - 0.5) * 0.2 - (s < 0.16 ? 0.3 : 0) + (wyrmNoise(x * 0.3, y * 0.09) - 0.5) * 0.24 + (v > 31 ? 0.2 : 0), 0, 1);
      }, iron ? IRON_K : WOOD_K);
      part(false); part(true);
      dither(c, X - 10, Y - 28, 20, 22, (x, y) => { const m = mark((x - X) * 1.12, y - Y + 16.5); return m < 0 ? null : m / 2; }, BRAND);
      box(c, X - 4, Y - 35, 9, 3, '#1a0e0c'); box(c, X - 4, Y - 36, 9, 2, '#8a5628');                     // Spund mit Pech
      box(c, X + 1, Y - 40, 2, 6, '#e0cfa0'); box(c, X + 3, Y - 42, 2, 4, '#e0cfa0');                     // Lunte
      for (const [dx, dy] of [[-12, 1], [-15, 1], [13, 0]]) box(c, X + dx, Y + dy, 2, 2, '#3a3a48');      // verschüttetes Pulver
    });
    const roll = Array.from({ length: 16 }, (_, n) => makeLayer(36, 36, (c) => {
      const a0 = n * Math.PI / 8, ca = Math.cos(a0), sa = Math.sin(a0);
      dither(c, 0, 0, 36, 36, (x, y) => {
        const X = x - 18, Y = y - 18, d = Math.hypot(X, Y);
        if (d > 16.6) return null;
        const lit = 0.5 - (X + Y) / 40;
        if (d > 14.4) return 0;
        if (d > 11) return clamp(0.2 + lit * 0.6 + (Math.floor((Math.atan2(Y, X) - a0) * 8 / Math.PI + 32) % 4 === 0 ? 0.3 : 0), 0.15, 1);
        const u = X * ca + Y * sa, v = -X * sa + Y * ca, q = u / 5.4 + 20.5, s = q - Math.floor(q);
        return clamp(0.24 + lit * 0.5 - (s < 0.18 ? 0.26 : 0) + (wyrmHash(Math.floor(q), 4) - 0.5) * 0.2 - (d > 9.6 ? 0.2 : 0), 0, 1);
      }, WOOD_K);
      dither(c, 0, 0, 36, 36, (x, y) => { const X = x - 18, Y = y - 18, d = Math.hypot(X, Y); return d > 14.4 || d < 11 ? null : clamp(0.62 - (X + Y) / 44 + (Math.floor((Math.atan2(Y, X) - a0) * 8 / Math.PI + 32) % 4 === 0 ? 0.3 : 0), 0, 1); }, IRON_K);
      dither(c, 0, 0, 36, 36, (x, y) => { const X = x - 18, Y = y - 18, m = mark(X * ca + Y * sa, -X * sa + Y * ca + 1); return m < 0 ? null : m / 2; }, BRAND);
    }));
    return (kegPics = { stand, roll });
  }
  const kegPic = () => kegPics || bakeKegs();

  /* =========================================================
     HÖLLENGEMÄUER – ab Welle 21: das Herz in Ketten
     Vor der schwarzen Sonne hängt ein Herz, größer als ein Haus. Zwei steinerne Riesen halten es an Ketten über dem Blutsee, in den alles
     fließt, was die Reiche verloren haben. Es schlägt im Takt der Horde; steigt Baals wahre Gestalt herauf, hängen die Ketten leer
     ========================================================= */
  const HSUN = { x: 620, y: 206, r: 134 };
  const HEART = { x: HSUN.x + 72, y: 214, s: 88 };      // auf der fernen Ebene; Kamera in der Mitte: genau vor der Sonne
  const HLAKE = 366;                                     // Ufer drüben
  const HELL = {
    sky: bands([[0, '#06050b'], [0.3, '#120a16'], [0.55, '#28101c'], [0.78, '#561a1c'], [0.92, '#a03c1e'], [1, '#f08a3a']], 15),
    flare: bands([[0, '#5a1410', 0], [0.2, '#8a2412', 0.5], [0.45, '#d84e18', 0.85], [0.75, '#ffa83c'], [1, '#fff4c8']], 9),
    flesh: bands([[0, '#090206'], [0.14, '#23060d'], [0.34, '#4a0c14'], [0.55, '#80181a'], [0.76, '#b43424'], [0.9, '#f07444'], [1, '#ffd8a0']], 15),
    vein: bands([[0, '#ff3a1a', 0], [0.35, '#ff4a1e', 0.3], [0.7, '#ff8a30', 0.7], [1, '#ffe890', 0.95]], 6),
    iron: bands([[0, '#050406'], [0.25, '#15121a'], [0.5, '#332d38'], [0.74, '#6a5a5e'], [0.9, '#c07a50'], [1, '#ffd09a']], 12),
    giant: bands([[0, '#050409'], [0.2, '#110e18'], [0.42, '#272131'], [0.62, '#48394a'], [0.8, '#8a5048'], [0.92, '#dc8044'], [1, '#ffd08a']], 14),
    wall: bands([[0, '#06050a'], [0.3, '#130e18'], [0.6, '#291c2a'], [0.82, '#54303a'], [0.94, '#a45434'], [1, '#f0a058']], 12),
    lake: bands([[0, '#050207'], [0.28, '#12060c'], [0.55, '#2c0a12'], [0.74, '#5c1218'], [0.9, '#ac3420'], [1, '#ff9a50']], 13),
    near: bands([[0, '#050407'], [0.26, '#120e16'], [0.52, '#2a212c'], [0.76, '#523e46'], [0.92, '#9a6450'], [1, '#e8a878']], 12),
    skin: bands([[0, '#060408'], [0.3, '#1c1218'], [0.58, '#432a30'], [0.82, '#84544c'], [1, '#e09a6c']], 10),
    bone: ['#0a0709', '#5c4a48', '#a88c78'],
    ember: bands([[0, '#1c0508'], [0.3, '#6a1208'], [0.6, '#e85a1a'], [0.85, '#ffb848'], [1, '#fff4c0']], 8),
  };
  /* Herzschlag 0…1 (Doppelschlag) und Sekunden seit dem letzten: im Albtraum genau auf dem Herzschlag der Horde, sonst dreimal so schnell */
  const heartEvery = () => (typeof g !== 'undefined' && g && g.player && lookTier().look >= 2 ? TIER_BEAT : TIER_BEAT / 3);
  const heartAge = (t) => { const p = heartEvery(); return ((t % p) + p) % p; };
  function heartBeat(t) {
    const b = heartAge(t), hit = (d, at) => (d < at ? 0 : d < at + 0.07 ? (d - at) / 0.07 : Math.max(0, 1 - (d - at - 0.07) / 0.3));
    return Math.max(hit(b, 0), hit(b, 0.26) * 0.72);
  }
  // Hat Baal es sich geholt? Dann hängen die Ketten leer
  const heartGone = () => typeof g !== 'undefined' && !!g && g.state !== 'TITLE' && ((!!g.boss && g.boss.id === 'hell' && (g.boss.form === 'colossus' || g.boss.dead)) || (g.stage === 'after' && g.biome === 'hell'));

  /* ---- Himmel ---- */
  const sunFlame = (a, d, ph) => {      // Kranz: a = Winkel, d = Abstand vom Rand, ph = 0…1 (läuft rund)
    const c1 = Math.cos(ph * Math.PI * 2) * 1.1, s1 = Math.sin(ph * Math.PI * 2) * 1.1, X = Math.cos(a), Y = Math.sin(a);
    const n = wyrmNoise(X * 3.4 + c1 + 20, Y * 3.4 + s1 + 20) * 0.6 + wyrmNoise(X * 9 + s1 + 50 + d * 0.02, Y * 9 - c1 + 50) * 0.4;
    const len = 7 + Math.max(0, n - 0.34) ** 1.5 * 150;
    return clamp(1.12 - d / len, 0, 1);
  };
  const smokeAt = (x, y) => { const q = wyrmNoise(x * 0.006 + 3, y * 0.014) * 3; return wyrmNoise(x * 0.009 + q * 0.5, y * 0.026 + q * 0.3) * 0.6 + wyrmNoise(x * 0.03 + q, y * 0.062) * 0.28 + wyrmNoise(x * 0.09, y * 0.15 + q) * 0.12; };
  function hellSky(c, w, h) {
    const S = HSUN;
    dither(c, 0, 0, w, h, (x, y) => {
      const d = Math.hypot(x - S.x, (y - S.y) * 1.08), n = smokeAt(x, y), near = Math.exp(-Math.max(0, d - S.r) / 120), up = smokeAt(x + (S.x - x) * 0.03, y + (S.y - y) * 0.05);
      const edge = clamp((n - up) * 5, -0.3, 0.45);      // Rauchkanten, die zur Sonne zeigen, glühen
      return clamp(0.1 + (y / HLAKE) ** 2 * 0.24 + near * 0.42 + (n - 0.5) * (0.42 + near * 0.5) + edge * (0.18 + near * 0.9), 0, 0.97);
    }, HELL.sky);
    dither(c, S.x - 250, S.y - 210, 500, 430, (x, y) => { const d = Math.hypot(x - S.x, y - S.y) - S.r; return d < 0 ? 1 : clamp(1 - d / 72, 0, 1) ** 1.6 * 0.6; }, bands([[0, '#c8401a', 0], [0.5, '#e8641e', 0.3], [1, '#ffb050', 0.6]], 8));
    dither(c, S.x - S.r - 2, S.y - S.r - 2, S.r * 2 + 4, S.r * 2 + 4, (x, y) => { const d = Math.hypot(x - S.x, y - S.y); return d > S.r ? null : clamp((d / S.r) ** 7 * 0.9 + (wyrmNoise(x * 0.02, y * 0.02) - 0.5) * 0.12, 0, 1); }, bands([[0, '#050207'], [0.5, '#0d050b'], [0.85, '#2c0a0e'], [1, '#7a1e12']], 7));
    sunRings();
  }
  let sunPics = null;
  const SUN_N = 10, SUN_W = 2 * (HSUN.r + 74);
  const sunRings = () => sunPics || (sunPics = Array.from({ length: SUN_N }, (_, f) => makeLayer(SUN_W, SUN_W, (c, w) => dither(c, 0, 0, w, w, (x, y) => {
    const dx = x - w / 2, dy = y - w / 2, d = Math.hypot(dx, dy) - HSUN.r;
    if (d < -5 || d > 72) return null;
    if (d < 0) return clamp(1 + d / 5, 0, 1) * 0.6;
    const k = sunFlame(Math.atan2(dy, dx), d, f / SUN_N);
    return k > 0.02 ? k : null;
  }, HELL.flare)).c));
  function hellSkyFx(c, t, ox, oy) {
    const S = HSUN, P = sunRings();
    c.drawImage(P[Math.floor(t * 7) % SUN_N], ox + S.x - SUN_W / 2, oy + S.y - SUN_W / 2, SUN_W, SUN_W);
    // Asche und Funken treiben langsam um die Sonne
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4 + t * (0.016 + (i % 5) * 0.005), rr = S.r + 18 + ((i * 47) % 190), y = oy + S.y + Math.sin(a) * rr * 0.86;
      if (y > HLAKE) continue;
      c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.7 + i * 2); box(c, ox + S.x + Math.cos(a) * rr, y, 2, 2, i % 3 ? '#ff8a3a' : '#ffd890');
    }
    c.globalAlpha = 1;
  }

  // Kapsel bzw. Ellipsoid mit festen Maßen als Funktion (x, y, z) → Abstand: ohne neue Listen je Aufruf, das spart beim Laden Sekunden
  const capAt = ([ax, ay, az], ra, [bx, by, bz], rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, n = 1 / (dx * dx + dy * dy + dz * dz), dr = rb - ra; return (x, y, z) => { const X = x - ax, Y = y - ay, Z = z - az; let q = (X * dx + Y * dy + Z * dz) * n; q = q < 0 ? 0 : q > 1 ? 1 : q; const u = X - dx * q, v = Y - dy * q, w = Z - dz * q; return Math.sqrt(u * u + v * v + w * w) - ra - dr * q; }; };
  const ballAt = (cx, cy, cz, rx, ry, rz) => { const a = 1 / rx, b = 1 / ry, e = 1 / rz, m = -Math.min(rx, ry, rz); return (x, y, z) => { const u = (x - cx) * a, v = (y - cy) * b, w = (z - cz) * e, k0 = Math.sqrt(u * u + v * v + w * w), p = u * a, q = v * b, r = w * e, k1 = Math.sqrt(p * p + q * q + r * r); return k1 > 0 ? k0 * (k0 - 1) / k1 : m; }; };
  /* ---- Das Herz ---- x nach rechts, y nach oben, z zum Betrachter, 1 = HEART.s Einheiten. q = Schwellung 0…1; die Eisenbänder geben nicht
     nach, dazwischen quillt der Muskel hervor */
  const HBAND = [[0.34, 0.94, 0.03, -0.1], [-0.42, 0.9, 0.05, -0.16]];      // Ebenen der Bänder: Normale, Abstand
  const bandAt = (i, x, y, z) => { const [a, b, e, k] = HBAND[i]; return a * x + b * y + e * z - k; };
  function heartDist(q) {
    const v = 1 + q * 0.075, u = 1 + (1 - q) * 0.07, J = wyrmJoin;
    const left = ballAt(0.04, -0.06, 0, 0.62 * v, 0.68 * v, 0.54 * v), apex = capAt([0.06, -0.24, 0.06], 0.46 * v, [0.2, -0.92, 0.12], 0.15 * v), right = ballAt(-0.3, 0.02, 0.2, 0.4 * v, 0.5 * v, 0.38 * v);
    const furrow = capAt([0.04, 0.4, 0.68], 0.045, [0.1, -0.5, 0.56], 0.02), earL = ballAt(-0.5, 0.48, 0.04, 0.3 * u, 0.25 * u, 0.3), earR = ballAt(0.46, 0.52, 0.02, 0.32 * u, 0.24 * u, 0.28);
    const tubes = [[[0.04, 0.4, -0.02], 0.2, [0, 0.9, 0.02], 0.185, 0.04], [[0, 0.9, 0.02], 0.185, [0.18, 1.14, -0.04], 0.175, 0.04], [[0.18, 1.14, -0.04], 0.175, [0.46, 1.08, -0.14], 0.155, 0.04], [[0.46, 1.08, -0.14], 0.155, [0.62, 0.84, -0.22], 0.13, 0.04],
      [[-0.14, 0.36, 0.36], 0.18, [-0.26, 0.78, 0.32], 0.165, 0.04], [[-0.26, 0.78, 0.32], 0.165, [-0.56, 0.98, 0.2], 0.14, 0.04], [[-0.56, 0.98, 0.2], 0.14, [-0.84, 0.92, 0.1], 0.115, 0.04],
      [[0.1, 1.2, -0.04], 0.09, [0.06, 1.7, -0.02], 0.075, 0.07], [[0.34, 1.16, -0.08], 0.08, [0.42, 1.7, -0.04], 0.06, 0.07], [[-0.46, 0.6, -0.1], 0.13, [-0.34, 1.7, -0.1], 0.1, 0.06]].map(([A, ra, B, rb, k]) => [capAt(A, ra, B, rb), k]);
    return (x, y, z) => {
      let d = y > 1.05 ? 9 : J(left(x, y, z), apex(x, y, z), 0.3);
      if (y <= 1.05) {
        d = J(d, right(x, y, z), 0.1);
        if (z > 0.3) d = -J(-d, furrow(x, y, z), 0.09);                 // Furche zwischen den Kammern
        if (y > 0) { const ear = 0.022 * Math.sin(y * 26 + x * 9) * Math.sin(x * 21 + z * 8); d = J(J(d, earL(x, y, z) + ear, 0.05), earR(x, y, z) + ear, 0.05); }
      }
      if (y > 0.1) for (let i = 0; i < tubes.length; i++) d = J(d, tubes[i][0](x, y, z), tubes[i][1]);
      if (d > 0.14) return d * 0.84 - 0.03;
      if (y < 0.5) {      // Kranzgefäße treten hervor, unter den Bändern ist der Muskel eingeschnürt
        if (z > 0 && d < 0.06) d -= Math.max(0, 0.034 - veinDist(x, y)) * 0.8;
        for (let i = 0; i < 2; i++) { const e = bandAt(i, x, y, z); if (Math.abs(e) > 0.6) continue; d += 0.055 * Math.exp(-((e / 0.11) ** 2)) - (0.012 + q * 0.03) * Math.exp(-(((Math.abs(e) - 0.24) / 0.11) ** 2)); }
      }
      return d * 0.84;
    };
  }
  // Kranzgefäße: Linienzüge auf der Vorderseite, die sich verzweigen; Ergebnis = Abstand
  const HVEIN = [[[0.02, 0.34], [-0.02, 0.12], [0.07, -0.18], [0.09, -0.48], [0.17, -0.82]], [[-0.01, 0.14], [-0.2, 0.02], [-0.4, -0.06], [-0.5, -0.24]], [[0.05, -0.12], [-0.1, -0.3], [-0.16, -0.52], [-0.08, -0.7]], [[0, 0.2], [0.24, 0.1], [0.46, 0.06], [0.58, -0.1]], [[0.24, 0.1], [0.36, -0.1], [0.4, -0.34]], [[0.09, -0.4], [0.26, -0.46], [0.36, -0.6]], [[-0.1, 0.3], [-0.34, 0.24], [-0.56, 0.14], [-0.62, -0.08]], [[-0.2, 0.02], [-0.26, -0.2], [-0.36, -0.36]]];
  const HSEG = HVEIN.flatMap((V) => V.slice(1).map((B, i) => [V[i][0], V[i][1], B[0] - V[i][0], B[1] - V[i][1], i / V.length]));
  function veinDist(x, y) {
    const X = x + (wyrmNoise(y * 9 + 5, x * 3) - 0.5) * 0.07, Y = y + (wyrmNoise(x * 9 + 9, y * 3) - 0.5) * 0.07;
    let m = 9;
    for (const [ax, ay, dx, dy, thin] of HSEG) { const u = X - ax, v = Y - ay, q = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy))), d = Math.sqrt((u - dx * q) ** 2 + (v - dy * q) ** 2) + thin * 0.014; if (d < m) m = d; }
    return m;
  }
  const heartVein = (p) => (p[2] < 0 || p[1] > 0.4 ? 0 : Math.max(0, 1 - veinDist(p[0], p[1]) / 0.036));
  const HAX = reliefAxes({ yaw: -0.16, pitch: 0.04, roll: 0 }), HLIGHT = { key: [-0.5, 0.62, 0.62], fill: [0.75, -0.3, 0.2] }, HBOX = { x: -96, y: -152, w: 96, h: 124 };
  let heartPics = null;
  const HBEATS = 3;
  // Formen: je Schwellung der Muskel, zuletzt die Bänder mit dem Schloss (beim Laden zeilenweise gerechnet, siehe hellWarm)
  const heartForms = [];
  function heartForm(step) {
    if (heartForms[step]) return heartForms[step];
    const o = { axes: HAX, s: HEART.s, box: HBOX, ...HLIGHT, fillK: 0.42 };
    if (step < HBEATS) return (heartForms[step] = relief({ ...o, dist: heartDist(step / (HBEATS - 1)), tint(p) {
      // Fasern laufen schräg um den Muskel, dazu Flecken; die Gefäße dunkeln zu den Wurzeln hin ab
      const fib = wyrmNoise(p[0] * 4 + p[1] * 3, p[1] * 17 - p[0] * 12 + p[2] * 5), blot = wyrmNoise(p[0] * 2.4 + 60, p[1] * 2.6 + p[2] * 2 + 60);
      return (0.3 + 0.4 * fib + 0.32 * blot) * (1 + heartVein(p) * 0.5) * (p[1] > 0.7 ? clamp(1.16 - (p[1] - 0.7) * 0.66, 0.4, 1) : 0.98);
    } }));
    const rest = heartDist(0.35), ring = 0.09;
    return (heartForms[step] = relief({ ...o,
      dist(x, y, z) {
        const X = x - 0.06, Y = y + 0.15, Z = z - 0.66;      // Schloss, wo sich die Bänder kreuzen
        const lock = Math.min(Math.max(Math.abs(X) - 0.13, Math.abs(Y) - 0.16, Math.abs(Z) - 0.06), Math.abs(wyrmLen(X, Y - 0.17, 0) - ring) + Math.abs(Z) * 0.6 - 0.028), band = Math.min(Math.abs(bandAt(0, x, y, z)), Math.abs(bandAt(1, x, y, z))) - 0.058;
        return Math.min(lock, band > 0.2 ? band : Math.max(rest(x, y, z) - 0.05, band)) * 0.8;
      },
      tint(p) {
        const key = Math.hypot(p[0] - 0.06, p[1] + 0.13) < 0.034 || (Math.abs(p[0] - 0.06) < 0.016 && p[1] < -0.13 && p[1] > -0.23), u = p[0] * 0.93 - p[1] * 0.36, rivet = Math.abs(((u * 5.2) % 1 + 1) % 1 - 0.5) < 0.11 ? 1.45 : 1;
        return p[2] > 0.7 && key ? 0.08 : (0.72 + 0.5 * wyrmNoise(p[0] * 9, p[1] * 9 + p[2] * 4)) * rivet;
      },
    }));
  }
  function bakeHeart(step) {
    heartPics = heartPics || { flesh: [], glow: null, band: null };
    const pic = (fn, soft) => makeLayer(HBOX.w * 2, HBOX.h * 2, fn, soft).c;
    if (step < HBEATS) heartPics.flesh[step] = heartPics.flesh[step] || pic((c) => heartForm(step).draw(c, -HBOX.x, -HBOX.y, HELL.flesh));
    else if (!heartPics.band) {
      // Glut in den Kranzgefäßen: in der Bildebene, auf die Wölbung der Vorderseite geschätzt
      heartPics.glow = pic((c) => dither(c, 0, 0, HBOX.w * 2, HBOX.h * 2, (X, Y) => { const x = ((X + HBOX.x) / HEART.s - 0.085) / 0.987, y = -(Y + HBOX.y) / HEART.s; if (Math.abs(x) > 0.7 || y > 0.45 || y < -0.9) return null; const d = veinDist(x, y); return d > 0.05 ? null : 1 - d / 0.05; }, HELL.vein), null);
      heartPics.band = pic((c) => heartForm(step).draw(c, -HBOX.x, -HBOX.y, HELL.iron, 0.04));
    }
    return heartPics;
  }
  const heartReady = () => { for (let i = 0; i <= HBEATS; i++) if (!heartPics || (i < HBEATS ? !heartPics.flesh[i] : !heartPics.band)) bakeHeart(i); return heartPics; };

  /* Kette entlang eines Linienzugs: abwechselnd offene Glieder von vorn und schmale von der Seite. s = halbe Gliedlänge, lx/ly = Ort des Lichts */
  function hellChain(c, pts, s, cols = HELL.iron, lx = HEART.x, ly = HEART.y, k = 1) {
    let left = 0;
    for (let i = 0, n = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax), ca = Math.cos(a), sa = Math.sin(a), step = s * 1.42;
      let u = left;
      for (; u < l; u += step, n++) {
        const x = ax + ca * u, y = ay + sa * u, open = n % 2 === 0, W = open ? s * 0.62 : s * 0.24, th = Math.max(1.15, s * 0.2), m = s + 3, ll = Math.hypot(lx - x, ly - y) || 1, ux = (lx - x) / ll, uy = (ly - y) / ll;
        dither(c, x - m, y - m, m * 2, m * 2, (X, Y) => {
          const p = (X - x) * ca + (Y - y) * sa, q = -(X - x) * sa + (Y - y) * ca, pe = Math.max(0, Math.abs(p) - (s - W)) * Math.sign(p), r = Math.hypot(pe, q);
          const d = open ? Math.abs(r - W + th) - th : r - W;
          if (d > 1.1) return null;
          if (d > 0) return 0.02;
          const out = open ? (r > W - th ? 1 : -1) : 1, nx = pe * ca - q * sa, ny = pe * sa + q * ca, nn = Math.hypot(nx, ny) || 1;
          return clamp((0.4 + (nx * ux + ny * uy) / nn * out * 0.34 + (open ? 0 : 0.1) + (wyrmHash(X | 0, Y | 0) - 0.5) * 0.12) * k, 0.03, 1);
        }, cols);
      }
      left = u - l;
    }
  }
  const sagLine = (ax, ay, bx, by, sag, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [lerp(ax, bx, q), lerp(ay, by, q) + Math.sin(q * Math.PI) * sag]; });

  /* ---- Die Kettenhalter ---- Riesen aus Stein, bis zur Hüfte im Blutsee. x zum Herzen hin, y nach oben; der rechte ist gespiegelt */
  const GIANT = { s: 100, y: 388, left: HEART.x - 268, right: HEART.x + 268, near: [0.62, 0.98, 0.4], far: [0.92, 1.2, -0.16] };
  // Hörner: aus der Schläfe nach außen, dann im Bogen nach vorn oben
  const giantHorn = [[-0.24, 1.72, 0.17, 0.1], [-0.4, 1.8, 0.4, 0.092], [-0.42, 2.02, 0.56, 0.066], [-0.26, 2.2, 0.56, 0.016]];
  const GIANT_EYE = [0.03, 1.6, 0.11];
  const giantForm = (() => {
    const B = ballAt, C = capAt, both = (fn) => [fn(1), fn(-1)];
    return {      // [Form, weicher Übergang]
      low: [[C([-0.1, -0.1, 0], 0.4, [-0.34, 0.5, 0], 0.32), 0], [C([-0.06, -0.06, 0.26], 0.27, [0.5, 0.1, 0.44], 0.2), 0.1], ...[0.68, 0.5, 0.32].map((yy) => [B(0.02 - (yy - 0.3) * 0.32, yy, 0.13, 0.15, 0.1, 0.17), 0.035])],      // Bauch, Schenkel (das Knie steht aus dem Blut), Bauchmuskeln
      chest: [[B(-0.42, 0.92, 0, 0.44, 0.44, 0.56), 0.16], ...both((s) => [B(-0.14, 0.99, 0.22 * s, 0.24, 0.2, 0.26), 0.05]), [B(-0.4, 1.2, 0.5, 0.28, 0.25, 0.25), 0.05], [B(-0.36, 1.2, -0.48, 0.26, 0.24, 0.24), 0.05],
        // Arme: ziehen die Kette straff
        [C([-0.38, 1.16, 0.54], 0.19, [0.1, 0.8, 0.66], 0.165), 0.04], [C([0.1, 0.8, 0.66], 0.17, [0.58, 0.97, 0.42], 0.1), 0.03], [C([-0.3, 1.2, -0.48], 0.18, [0.3, 1.04, -0.5], 0.15), 0.04], [C([0.3, 1.04, -0.5], 0.15, [0.86, 1.18, -0.18], 0.1), 0.03], [C([0.36, 0.89, 0.54], 0.16, [0.48, 0.935, 0.475], 0.155), 0.01],
        ...[GIANT.near, GIANT.far].flatMap(([hx, hy, hz]) => [[B(hx, hy, hz, 0.13, 0.14, 0.14), 0.03], ...[0, 1, 2].map((k) => [B(hx + 0.05, hy + 0.08 - k * 0.075, hz + 0.1, 0.08, 0.036, 0.065), 0.01])])],
      // Haupt: Nacken, Schädel, Stirnwulst, Nase, vorgeschobener Kiefer
      head: [[C([-0.42, 1.3, 0], 0.24, [-0.24, 1.56, 0], 0.2), 0.08], [B(-0.17, 1.68, 0, 0.25, 0.26, 0.23), 0.05], [C([0.02, 1.7, -0.13], 0.06, [0.02, 1.7, 0.15], 0.065), 0.03], [C([0.07, 1.66, 0], 0.045, [0.14, 1.53, 0], 0.062), 0.025], [C([-0.1, 1.46, 0], 0.17, [0.06, 1.42, 0], 0.12), 0.04]],
      eye: B(GIANT_EYE[0] + 0.03, GIANT_EYE[1], GIANT_EYE[2], 0.08, 0.042, 0.075), mouth: C([0.12, 1.455, 0.14], 0.02, [0.14, 1.455, -0.1], 0.02), beard: C([0.02, 1.36, 0], 0.13, [0.08, 1.02, 0.02], 0.05),
      horn: [0, 1, 2].map((i) => { const [ax, ay, az, ra] = giantHorn[i], [bx, by, bz, rb] = giantHorn[i + 1]; return C([ax, ay, az], ra, [bx, by, bz], rb); }),
    };
  })();
  function giantDist(x, y, z) {
    const J = wyrmJoin, F = giantForm;
    let d = 9;
    const add = (list) => { for (let i = 0; i < list.length; i++) { const k = list[i][1], e = list[i][0](x, y, z); d = k ? J(d, e, k) : Math.min(d, e); } };
    if (y < 1.2) add(F.low);
    if (y > 0.2) add(F.chest);
    if (y > 0.8) {
      add(F.head);
      d = -J(-d, F.eye(x, y, z), 0.015); d = -J(-d, F.mouth(x, y, z), 0.015);
      if (y < 1.5) d = J(d, F.beard(x, y, z) - 0.016 * Math.sin(y * 44) * Math.cos(z * 26), 0.03);
    }
    if (y > 1.4) { const Z = Math.abs(z), ring = 0.007 * Math.sin((y * 1.4 + Z) * 46); for (let i = 0; i < 3; i++) d = J(d, F.horn[i](x, y, Z) + ring, 0.02); }
    return d * 0.88;
  }
  const giant = relief({
    dist: giantDist, axes: reliefAxes({ yaw: 0.5, pitch: 0.02, roll: 0 }), s: GIANT.s, box: { x: -140, y: -222, w: 132, h: 118 },
    key: [0.8, 0.5, 0.42], fill: [-0.35, 0.55, 0.75], fillK: 0.27,
    tint(p) {
      const [ex, ey, ez] = GIANT_EYE;
      if (Math.hypot(p[0] - ex, (p[1] - ey) * 1.5, Math.abs(p[2]) - ez) < 0.062) return 5;      // Glut in den Höhlen
      const joint = Math.abs((((p[1] + p[0] * 0.12) % 0.34) + 0.34) % 0.34 - 0.17) > 0.16 ? 0.6 : 1, grain = 0.62 + 0.42 * wyrmNoise(p[0] * 7 + p[2] * 5, p[1] * 8 + 3) + 0.16 * wyrmNoise(p[0] * 21, p[1] * 21 + p[2] * 9);
      const crack = Math.abs(wyrmNoise(p[0] * 2.6 + p[2] * 1.4 + 17, p[1] * 2.4 + 5) - 0.5) < 0.014 ? 0.3 : 1, wet = p[1] < 0.2 + wyrmNoise(p[0] * 8, 3) * 0.2 ? 0.6 : 1;
      return grain * joint * crack * wet * 0.9;
    },
  });
  const giantPt = (side, p) => { const [x, y] = giant.pt(0, 0, ...p); return [(side < 0 ? GIANT.left : GIANT.right) - side * x, GIANT.y + y]; };

  /* Ketten am Herzen: straff (Herz da) oder gerissen (leer). Ausschnitt der fernen Ebene ab HCH */
  const HCH = { x: HEART.x - 200, y: 0, w: 400, h: 420 };
  let heartChains = null;
  const chainPics = () => heartChains || (heartChains = [true, false].map((taut) => makeLayer(HCH.w, HCH.h, (c) => {
    const O = ([x, y]) => [x - HCH.x, y - HCH.y], L = [HEART.x - HCH.x, HEART.y - HCH.y], go = (a, b, sag, s, k) => hellChain(c, sagLine(...O(a), ...O(b), sag), s, HELL.iron, ...L, k);
    const hx = HEART.x, hy = HEART.y;
    for (const side of [-1, 1]) {
      const near = giantPt(side, GIANT.near), far = giantPt(side, GIANT.far);
      if (taut) { go(far, [hx + side * 52, hy - 20], 5, 8, 0.8); go(near, [hx + side * 50, hy + 26], 9, 10); }
      else { go(far, [far[0] + side * -8, 392], 0, 8, 0.8); go(near, [near[0] - side * 10, 396], 0, 10); }
    }
    for (const [x0, x1, y1, s, len] of [[-118, -44, -34, 8, 150], [128, 48, -38, 8, 118]]) {
      if (taut) go([hx + x0, -8], [hx + x1, hy + y1], -3, s, 0.9); else go([hx + x0, -8], [hx + x0 * 0.86, len], 0, s, 0.9);
    }
    if (taut) go([hx + 22, hy + 82], [hx + 30, 398], 0, 8, 0.85);
  }).c));

  /* ---- Mauern der Hölle ---- gestaffelte Türme zu beiden Seiten, zur Sonne hin niedriger; Maßwerk, Simse, wenige Fenster mit Glut */
  const HTOWER = [[-30, 118, -20, 0], [104, 78, 96, 1], [186, 70, 172, 2], [262, 62, 236, 1], [330, 52, 288, 2], [1000, 56, 262, 1], [1040, 84, 178, 2], [1118, 96, 60, 0]];      // [Mitte, halbe Breite…]
  const hellWins = [];
  function hellTower(c, x, hw, top, kind, n) {
    const mx = HEART.x, s = x < mx ? 1 : -1, crown = perLine((X) => top + rough(X, 40 + n, 22) + (Math.floor((X - x + 400) / 12) % 2 ? 7 : 0));
    const tone = 0.2 + 0.1 * clamp(1 - Math.abs(x - mx) / 620, 0, 1);
    litStone(c, x - hw - 8, top - 26, hw * 2 + 16, HLAKE - top + 34, (X, Y) => {
      const dx = X - x, u = dx / hw, v = Y - top;
      const lip = [44, 128, 236].some((q) => v > q && v < q + 9) ? 5 : 0;
      if (Math.abs(dx) > hw - 4 + lip || Y < crown(X)) return null;
      const haze = clamp((Y - HLAKE + 90) / 90, 0, 1) * 0.14, flank = u * s * 0.12;
      if (lip) return clamp(0.3 + flank + (((v - 44) % 1) < 2 ? 0.1 : 0) + haze, 0, 1);
      // hohe Blendbögen, darin schlanke Säulen
      const bay = hw / (kind === 0 ? 2 : 1.4), bx = (((dx + bay * 20) % (bay * 1)) + bay) % bay - bay / 2, sec = v < 128 ? [62, 126] : v < 236 ? [146, 234] : [254, 420], o = ogive(bx, Y, bay * 0.32, top + sec[0] + bay * 0.36, top + sec[1]);
      if (o > 0) { if (o < 2) return tone + 0.26; return clamp(Math.abs(bx) < 1.4 ? 0.3 : 0.05 + haze, 0, 1); }
      return clamp(masonry(X + n * 40, Y, 17, 9, 51 + n, tone) + flank + haze - Math.max(0, wyrmNoise(X * 0.05, Y * 0.011 + n) - 0.6) * 0.5, 0, 1);
    }, HELL.wall, mx, 0.5);
  }
  function hellFar(c, w, h) {
    const mx = HEART.x, E = HELL;
    hellWins.length = 0;
    // ferne Zinnen im Dunst hinter dem See
    const back = perLine((x) => { const d = Math.abs(x - mx); return 352 - Math.max(0, d - 150) * 0.24 + rough(x, 21, 30) - (Math.floor(x / 9) % 2 ? 4 : 0) - (wyrmHash(Math.floor(x / 46), 33) > 0.6 ? 26 + (1 - Math.abs((x / 46) % 1 - 0.5) * 2) * 22 : 0); });
    dither(c, 0, 150, w, HLAKE - 146, (x, y) => (y < back(x) ? null : clamp(0.46 + (y - 330) / 130 - (y - back(x) < 2 ? -0.16 : 0) + (wyrmNoise(x * 0.05, y * 0.1) - 0.5) * 0.14, 0, 1)), bands([[0, '#120a14'], [0.5, '#22101a'], [0.8, '#401a22'], [1, '#6a2a26']], 8));
    HTOWER.map((q, i) => [...q, i]).sort((a, b) => Math.abs(b[0] - mx) < Math.abs(a[0] - mx) ? 1 : -1).forEach(([x, hw, top, kind, i]) => hellTower(c, x, hw, top, kind, i));
    for (const [x, y, ww] of [[92, 236, 7], [206, 330, 6], [1052, 262, 6], [1096, 196, 7], [30, 180, 8]]) {
      dither(c, x - ww - 4, y - ww * 2 - 4, ww * 2 + 8, 40, (X, Y) => { const o = ogive(X - x, Y, ww, y, y + 20); return o > 0 ? (Math.abs(X - x) < 1.2 || Math.abs(Y - y - 6) < 1 ? 0.1 : 0.95 - (Y - y + ww) / 60) : o > -3 ? 0 : null; }, E.ember);
      hellWins.push([x, y + 4]);
    }
    // Blutsee: die Sonne liegt als Ring darin, das Herz als dunkler Fleck
    dither(c, 0, HLAKE, w, h - HLAKE, (x, y) => {
      const q = (y - HLAKE) / 90, k = 0.16 + q, dx = x - mx, n = wyrmNoise(x * 0.02 / k, y * 0.24 / Math.sqrt(k)) * 0.62 + wyrmNoise(x * 0.065 / k + 9, y * 0.55) * 0.38;
      const ring = Math.exp(-(((Math.abs(dx) - 128) / (26 + q * 40)) ** 2)), mid = Math.exp(-((dx / 70) ** 2)), far = Math.exp(-((dx / 330) ** 2));
      return clamp(0.24 + far * 0.14 - q * 0.16 + (n - 0.5) * (0.4 + ring * 0.7) + ring * 0.3 + mid * 0.1 + (y < HLAKE + 3 ? 0.34 * far : 0), 0, 1);
    }, E.lake);
    dither(c, 0, HLAKE - 34, w, 60, (x, y) => clamp(1 - Math.abs(y - HLAKE + 2) / 32 + (wyrmNoise(x * 0.014, y * 0.05) - 0.5) * 0.9, 0, 1), bands([[0, '#4a2430', 0], [0.6, '#5c2c34', 0.2], [1, '#8a4a44', 0.36]], 6));
    // Riesen; am See werden sie nass und spiegeln sich
    const G2 = makeLayer(264, 236, (b) => giant.draw(b, 140, 222, E.giant));
    for (const side of [-1, 1]) {
      const gx = side < 0 ? GIANT.left : GIANT.right;
      c.save(); c.translate(snap(gx), 0); if (side > 0) c.scale(-1, 1);
      c.drawImage(G2.c, -140, GIANT.y - 222, 264, 236); c.restore();
      dither(c, gx - 130, GIANT.y - 4, 260, 34, (x, y) => { const q = (y - GIANT.y + 4) / 34, top = 4 + wyrmNoise(x * 0.05, 3) * 7, d = Math.abs(x - gx) - 84; if (y - GIANT.y + 4 < top || d > 40) return null; return clamp(0.2 + (wyrmNoise(x * 0.05, y * 0.4) - 0.5) * 0.5 + (y - GIANT.y + 4 < top + 2 ? 0.45 : 0) - q * 0.1, 0, 1); }, E.lake);
      // Kette über den Rücken hinab
      const b = giantPt(side, [-0.62, 1.36, 0.42]), e = giantPt(side, [-1.0, 0.06, 0.2]); hellChain(c, sagLine(...b, ...e, 0), 9, E.iron, mx, HEART.y, 0.62);
    }
    chainPics();
  }
  // Adern des Herzens: laufen aus den Gefäßen hinauf in die Finsternis. Zwei Fassungen: Fleisch und Glut (dort wandert der Schlag hinauf)
  const HROOT = { x: HEART.x - 150, w: 300, h: 124 };
  let heartRoots = null;
  const rootPics = () => heartRoots || (heartRoots = [0, 1].map((hot) => makeLayer(HROOT.w, HROOT.h, (c) => {
    const T = timber(0, 0, HROOT.w, HROOT.h), root = (pts, seed) => T.path(pts.map(([x, y, r]) => [150 + x, y, r]), { seed, rough: 0.16 });
    root([[5, 112, 6.4], [4, 88, 7.2], [-2, 58, 7.4], [16, 26, 8.4], [4, -12, 10]], 5); root([[33, 108, 5], [36, 84, 5.8], [46, 50, 6], [84, 22, 6.8], [118, -10, 8]], 9); root([[-33, 116, 9.4], [-30, 88, 9.2], [-36, 56, 8.8], [-74, 30, 9], [-96, -12, 11]], 13);
    root([[16, 30, 4], [46, 16, 3.6], [58, -8, 4]], 21); root([[-60, 38, 4], [-30, 14, 3.4], [-34, -8, 3.4]], 23);
    T.paint(c, hot ? HELL.vein : HELL.flesh, { moon: hot ? [150, 60] : [96, 150], reach: hot ? 900 : 340, fill: hot ? 1.1 : 0.34, bark: 0.5, rim: hot ? 0 : 0.6 });
  }, hot ? null : true).c));
  const heartS = { k: 1, t: 0 };
  let heartHalo = null;
  const heartGlow = () => heartHalo || (heartHalo = makeLayer(320, 320, (c) => dither(c, 0, 0, 320, 320, (x, y) => Math.hypot(x - 160, y - 160) / 160, bands([[0, '#ff5a24', 0.5], [0.35, '#e03414', 0.26], [0.7, '#a01a10', 0.09], [1, '#6a0c0c', 0]], 8)), null).c);
  // Storybilder: heat = Glut (0…1), sonst undefined
  function hellFarFx(c, t, ox, oy, calm = 0, heat) {
    const H = heartReady(), Ch = chainPics(), X = ox + HEART.x, Y = oy + HEART.y, dt = clamp(t - heartS.t, 0, 0.1), beat = heartBeat(t), age = heartAge(t), dim = 1 - calm * 0.45;
    heartS.t = t;
    if (heat === undefined) heartS.k = clamp(heartS.k + (heartGone() ? -dt * 1.1 : dt * 2), 0, 1); else heartS.k = clamp((heat - 0.3) / 0.1, 0, 1);
    const k = Math.round(heartS.k * 10) / 10;
    // Wellen laufen vom Tropfpunkt über den See
    for (let i = 0; i < 2; i++) {
      const q = (age + i * heartEvery() / 2) / heartEvery(), rr = 16 + q * 210;
      c.globalAlpha = (1 - q) * 0.55 * k;
      for (let a = 0; a < 40; a++) { const y = oy + 392 + Math.sin(a / 40 * Math.PI * 2) * rr * 0.12; if (y < oy + HLAKE + 3) continue; box(c, X + 20 + Math.cos(a / 40 * Math.PI * 2) * rr, y, 6, 2, a % 3 ? '#a02a1a' : '#e86a34'); }
    }
    c.globalAlpha = 1;
    if (!(heat <= 0.3)) for (const [i, [x, y]] of hellWins.entries()) { const f = 0.5 + 0.5 * Math.sin(t * 5 + i * 2.1); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.24 + Math.round(f * 4) * 0.04; c.drawImage(heartGlow(), ox + x - 40, oy + y - 40, 80, 80); c.restore(); }
    if (k < 1) { c.globalAlpha = 1 - k; c.drawImage(Ch[1], ox + HCH.x, oy + HCH.y, HCH.w, HCH.h); c.globalAlpha = 1; }
    if (k <= 0) { c.drawImage(rootPics()[0], ox + HROOT.x, oy, HROOT.w, HROOT.h); return; }
    // Blut steigt in Fäden aus dem See zur Herzspitze
    for (let n = 0; n < 3; n++) for (let y = 392; y > 288; y -= 4) {
      const q = (392 - y) / 104, x = X + 20 + Math.sin(q * 5 + n * 2.1 + t * 0.9) * (16 * (1 - q) + 2) + n * 2, on = ((q * 3 - t * 1.4 + n * 0.37) % 1 + 1) % 1;
      if (on > 0.8) continue;
      c.globalAlpha = k * (on < 0.2 ? 1 : 0.75); box(c, x, oy + y, on < 0.2 ? 4 : 2, 4, on < 0.2 ? '#f0603a' : n ? '#7a1418' : '#a82220');
    }
    c.globalAlpha = k;
    const f = Math.round(beat * (HBEATS - 1));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * dim * (0.2 + Math.round(beat * 6) / 6 * 0.24); c.drawImage(heartGlow(), X - 170, Y - 170, 340, 340); c.restore();
    c.globalAlpha = k; c.drawImage(H.flesh[f], X + HBOX.x, Y + HBOX.y, HBOX.w * 2, HBOX.h * 2);
    c.globalAlpha = 1; c.drawImage(rootPics()[0], ox + HROOT.x, oy, HROOT.w, HROOT.h);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * dim * (0.16 + Math.round(beat * 6) / 6 * 0.74); c.drawImage(H.glow, X + HBOX.x, Y + HBOX.y, HBOX.w * 2, HBOX.h * 2);
    c.restore();
    c.globalAlpha = k; c.drawImage(H.band, X + HBOX.x, Y + HBOX.y, HBOX.w * 2, HBOX.h * 2); c.drawImage(Ch[0], ox + HCH.x, oy + HCH.y, HCH.w, HCH.h);
    // der Schlag läuft als Glut die Adern hinauf
    const wave = 124 - age / 0.75 * 150;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [d, hh, a] of [[0, 8, 0.4], [8, 14, 0.95], [22, 16, 0.6], [38, 20, 0.28]]) {
      const y0 = clamp(snap(wave + d), 0, HROOT.h), y1 = clamp(snap(wave + d + hh), 0, HROOT.h);
      if (y1 > y0) { c.globalAlpha = k * dim * a; c.drawImage(rootPics()[1], 0, y0 / 2, HROOT.w / 2, (y1 - y0) / 2, ox + HROOT.x, oy + y0, HROOT.w, y1 - y0); }
    }
    c.restore();
    // Tropfen
    for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i * 0.29) % 1; if (q > 0.06) { c.globalAlpha = k; box(c, X + 14 + i * 5, oy + lerp(300, 392, q * q), 2, 6, '#d03a24'); } }
    c.globalAlpha = 1;
  }

  /* ---- Mittelgrund: das Ufer. Verdammte schleppen Ketten, aus steinernen Fratzen bricht das Blut der Reiche, dazwischen bleibt der Blick frei ---- */
  const HMID = HSUN.x + 216;
  const hellShore = perLine((x) => 410 + Math.sin(x * 0.011 + 1) * 4 + rough(x, 61, 11) - 9 * Math.exp(-(((x - 470) / 70) ** 2)) - 9 * Math.exp(-(((x - 1168) / 70) ** 2)));
  const HSPOUT = [[470, 330, 1], [1168, 326, -1]];
  // Fratze am Pfeiler: Widderhörner, tiefe Brauen, der aufgerissene Mund ist ein Auslauf
  const maskForm = (() => {
    const B = ballAt, C = capAt, horn = [];
    let A = [0.5, 0.56, 0.1], ra = 0.2;      // Widderhorn: Spirale
    for (let i = 1; i <= 7; i++) { const w = i * 0.72, R = 0.42 - i * 0.026, E = [0.56 + 0.36 * Math.sin(w * 0.6) + i * 0.022, 0.34 + Math.cos(w) * R, 0.02 + i * 0.05 - Math.sin(w) * 0.16], rb = 0.2 - i * 0.024; horn.push(C(A, ra, E, rb)); A = E; ra = rb; }
    return { horn, skull: B(0, 0.2, 0, 0.72, 0.66, 0.6), jaw: B(0, -0.42, 0.12, 0.56, 0.52, 0.52), cheek: B(0.42, -0.02, 0.38, 0.2, 0.17, 0.2), eye: B(0.27, 0.13, 0.62, 0.18, 0.11, 0.24), brow: C([0.05, 0.16, 0.72], 0.1, [0.56, 0.46, 0.4], 0.11),
      nose: C([0, 0.14, 0.7], 0.09, [0, -0.1, 0.84], 0.13), maw: B(0, -0.52, 0.62, 0.33, 0.29, 0.5), teeth: [C([0.2, -0.27, 0.6], 0.055, [0.2, -0.47, 0.62], 0.012), C([0.09, -0.27, 0.6], 0.055, [0.09, -0.37, 0.62], 0.012), C([0.22, -0.78, 0.56], 0.06, [0.24, -0.56, 0.62], 0.012)] };
  })();
  function maskDist(px, y, z) {
    const x = Math.abs(px), J = wyrmJoin, F = maskForm;
    let d = J(J(F.skull(x, y, z), F.jaw(x, y, z), 0.2), F.cheek(x, y, z), 0.1);
    d = -J(-d, F.eye(x, y, z), 0.04); d = J(J(d, F.brow(x, y, z), 0.05), F.nose(x, y, z), 0.05); d = -J(-d, F.maw(x, y, z), 0.04);
    for (const f of F.teeth) d = Math.min(d, f(x, y, z));
    for (const f of F.horn) d = J(d, f(x, y, z), 0.02);
    return d * 0.86;
  }
  let hellMasks = null;
  const maskPics = () => hellMasks || (hellMasks = [1, -1].map((dir) => makeLayer(124, 116, (c) => relief({
    dist: maskDist, axes: reliefAxes({ yaw: dir * 0.3, pitch: 0.04, roll: 0 }), s: 40, box: { x: -62, y: -58, w: 62, h: 58 },
    key: [dir * 0.75, 0.55, 0.5], fill: [-dir * 0.5, 0.2, 0.8], fillK: 0.26,
    tint: (p) => (Math.hypot((Math.abs(p[0]) - 0.27) / 0.09, (p[1] - 0.1) / 0.06) < 1 && p[2] > 0.2 ? 6 : (0.62 + 0.5 * wyrmNoise(p[0] * 7 + 9, p[1] * 7 + p[2] * 3)) * (Math.hypot(p[0] / 0.3, (p[1] + 0.52) / 0.26) < 1 && p[2] < 0.5 ? 0.3 : 1)),
  }).draw(c, 62, 58, HELL.near.map(([a, b, d, e]) => [a * 0.8, b * 0.76, d * 0.8, e]))).c));
  /* Verdammter: haul = stemmt sich in die Kette, fall = auf den Knien. Fuß bei (ax, ay), Blick nach rechts */
  function damned(kind, s, lx, ly, seed) {
    const w = Math.ceil(84 * s / 2) * 2, h = Math.ceil(76 * s / 2) * 2, m = w / 2, f = h - 4;
    const cv = makeLayer(w, h, (c) => {
      const T = timber(0, 0, w, h), P = (pts, tone = 1) => T.path(pts.map(([x, y, r, z = 0]) => [m + x * s, f + y * s, Math.max(1.05, r * s), z * s]), { seed: seed + pts.length, rough: 0.14, tone });
      if (kind === 'haul') {
        P([[-6, -25, 4.6], [3, -34, 5.2], [11, -41, 5.6]]); P([[13, -44, 2.6], [18, -46, 4.4, 2]]);                                 // Rumpf, Kopf hängt
        P([[-6, -24, 3.8, 3], [-1, -13, 3, 3], [-10, -1, 2, 3], [-6, 0, 1.8, 3]]); P([[-7, -24, 3.6, -3], [-16, -13, 2.8, -3], [-25, -2, 1.9, -3], [-21, 0, 1.6, -3]]);
        P([[11, -42, 2.4, 6], [17, -34, 2, 7], [12, -37, 1.6, 8]]); P([[8, -41, 2.4, -4], [0, -44, 2, 7]]);
      } else {
        P([[-7, -11, 4.8], [-3, -21, 5], [5, -28, 5.2]]); P([[7, -30, 2.4], [13, -29, 4.4, 2]]);
        P([[-7, -11, 4, 3], [6, -8, 3, 3], [4, -1, 2.2, 3], [-6, 0, 1.8, 3]]); P([[-8, -10, 3.8, -3], [-2, -4, 2.8, -3], [-16, -1, 1.8, -3]]);
        P([[5, -27, 2.2, 5], [12, -17, 1.8, 5], [17, -2, 1.5, 5]]); P([[3, -27, 2.2, -4], [14, -14, 1.7, -4], [23, -1, 1.4, -4]]);
      }
      T.paint(c, HELL.skin, { moon: [m + lx, f - 30 * s + ly], reach: 620, fill: 0.42, bark: 0.45, rim: 0.9 });
      box(c, m + (kind === 'haul' ? 15 : 10) * s, f - (kind === 'haul' ? 42 : 26) * s, 6 * s, 2, '#2a1814');
    }).c;
    return { cv, ax: m, ay: f };
  }
  // Käfig aus Eisenbändern mit Gebein, hängt an einem Galgen
  function hellCage(c, x, y, s) {
    const B = ['#050406', '#3c3038', '#a86a4c'];
    for (let k = 0; k < 3; k++) skull(c, x - 6 * s + k * 6 * s, y + 40 * s - (k % 2) * 4, '#54403c', '#94705c');
    for (const u of [-1, -0.45, 0.45, 1]) litLine(c, [[x, y], [x + u * 13 * s, y + 9 * s], [x + u * 14 * s, y + 38 * s], [x + u * 9 * s, y + 47 * s]], 1.8 * s, B);
    for (const [yy, ww] of [[9, 13], [25, 14.5], [40, 14]]) litLine(c, [[x - ww * s, y + yy * s], [x, y + (yy + 2) * s], [x + ww * s, y + yy * s]], 1.8 * s, B);
  }
  function hellGibbet(c, x, base, top, dir, s) {
    const T = timber(x - 90, top - 20, 180, base - top + 30);
    T.path([[x, base + 4, 6.4 * s], [x + dir * 2, (base + top) / 2, 5.4 * s], [x - dir * 1, top, 4.6 * s]], { seed: 5 + (x | 0), rough: 0.14 });
    T.path([[x - dir * 12, top + 8, 3.4, 4], [x + dir * 30, top + 3, 3.8, 4], [x + dir * 62, top - 3, 2.8, 4]], { seed: 9 + (x | 0), rough: 0.12 }); T.path([[x + dir * 1, top + 40, 2.8, 5], [x + dir * 26, top + 6, 2.6, 5]], { seed: 3 });
    T.paint(c, HELL.near, { moon: [HMID, HSUN.y], reach: 560, fill: 0.3, bark: 0.8, rim: 0.9 });
    const cx = x + dir * 50; hellChain(c, [[cx, top + 4], [cx, top + 44]], 5, HELL.iron, HMID, HSUN.y, 0.8); hellCage(c, cx, top + 44, 1.1 * s);
  }
  let hellFlames = [];
  function hellMid(c, w, h) {
    const E = HELL, mx = HMID;
    hellFlames = [];
    // Rahmen: gewaltige Pfeiler an den Enden
    spirePier(c, 212, 214, 424, 17, -1, 207, mx, 0.62, E.near); spirePier(c, 1246, 226, 424, 17, 1, 209, mx, 0.62, E.near);
    spirePier(c, 52, 60, 428, 32, 1, 203, mx, 0.86, E.near); spirePier(c, 1352, 48, 428, 32, -1, 205, mx, 0.86, E.near);
    hellGibbet(c, 316, 416, 236, 1, 1); hellGibbet(c, 1050, 416, 262, 1, 0.86);
    // Auslaufpfeiler unter den Fratzen
    for (const [x, y] of HSPOUT) litStone(c, x - 34, y - 8, 68, 120, (X, Y) => {
      const u = (X - x) / (Y > y + 78 ? 32 : Y > y + 70 ? 29 : 24), v = Y - y;
      if (Math.abs(u) > 1 || v < -4 + rough(X, 71, 8)) return null;
      return clamp(masonry(X, Y, 22, 13, 73, 0.3) + (X < mx ? u : -u) * 0.14 - (Math.abs(X - x) < 9 && v > 20 ? 0.12 : 0), 0, 1);
    }, E.near, mx, 0.45);
    // Ufer: gebrochener Basalt, an der Kante glänzt das Blut
    dither(c, 0, 380, w, h - 380, (x, y) => {
      const top = hellShore(x), d = y - top, near = Math.exp(-(((x - mx) / 320) ** 2));
      if (d < 0) return null;
      const n = Math.floor(x / 27 + wyrmNoise(x * 0.03, 5) * 1.4), own = wyrmHash(n, 81);
      if (d < 3) return 0.5 + near * 0.3 + (own - 0.5) * 0.2;
      return clamp(0.26 + near * 0.08 + (own - 0.5) * 0.18 - d * 0.004 + (wyrmNoise(x * 0.06, y * 0.13) - 0.5) * 0.34 - (Math.abs(wyrmNoise(x * 0.05, y * 0.05 + 8) - 0.5) < 0.02 ? 0.16 : 0), 0.02, 1);
    }, E.near);
    const at = (x) => hellShore(snap(x) + 1) + 3;
    // Schädelhaufen und Pfähle
    const r = mulberry32(1213);
    for (const [cx, n, hw, hh] of [[392, 26, 46, 22], [604, 10, 26, 10], [1010, 11, 30, 11], [1236, 30, 50, 25], [134, 20, 44, 18]]) for (let i = 0; i < n; i++) {
      const q = r() * 2 - 1, up = (1 - q * q) * hh * (1 - i / n), x = cx + q * hw, k = 0.5 + 0.5 * Math.exp(-(((x - mx) / 420) ** 2));
      skull(c, x, at(x) - 3 - up, k > 0.7 ? '#644c48' : '#46363a', k > 0.7 ? '#a87e66' : '#745a56');
    }
    for (const [x, hh, a] of [[424, 74, 0.1], [648, 40, -0.12], [968, 46, 0.14], [1212, 82, -0.08], [1116, 58, 0.1]]) { litLine(c, [[x, at(x) + 2], [x + a * hh, at(x) - hh]], 3, ['#050406', '#2c2028', '#7c5444']); skull(c, x + a * hh, at(x) - hh + 6, '#6a504a', '#b08670'); }
    // Kettenzüge der Verdammten
    for (const [x0, dir, list] of [[250, 1, ['haul', 'haul', 'fall']], [1112, -1, ['haul', 'fall', 'haul']]]) {
      const L = list.map((kind, i) => [kind, x0 + dir * i * 44, 1.06 + (i % 2) * 0.06]);
      const line = L.map(([kind, x]) => [x + dir * 4, at(x) - (kind === 'haul' ? 44 : 27)]);
      hellChain(c, [[x0 - dir * 66, at(x0 - dir * 60) + 2], [x0 - dir * 34, at(x0) - 22], ...line, [line[2][0] + dir * 26, line[2][1] + 14], [line[2][0] + dir * 40, 424]], 6, E.iron, mx, HSUN.y, 0.8);
      L.forEach(([kind, x, s], i) => { const F = damned(kind, s, Math.abs(mx - x), HSUN.y - at(x) + 40, 1301 + i * 7 + (dir < 0 ? 50 : 0)); setFrozen(c, F, x, at(x) + 3, dir < 0); });
    }
    // Fratzen, Becken
    for (const [i, [x, y, dir]] of HSPOUT.entries()) {
      c.drawImage(maskPics()[i], snap(x - 62), snap(y - 58), 124, 116);
      dither(c, x - 40, at(x) - 12, 80, 18, (X, Y) => { const v = (Y - at(x) + 12) / 18, u = (X - x) / (38 - v * 8); return Math.abs(u) > 1 ? null : v < 0.2 ? 0.86 : clamp(0.5 - v * 0.3 + (X < mx ? u : -u) * 0.16, 0, 1); }, E.near);
      dither(c, x - 34, at(x) - 12, 68, 5, (X) => 0.55 + (wyrmNoise(X * 0.1, 4) - 0.5) * 0.4, E.lake);
    }
    // Feuerschalen an den großen Pfeilern
    for (const [x, y] of [[106, 268], [1298, 262]]) { litLine(c, [[x + (x < mx ? -24 : 24), y - 6], [x, y + 6]], 3, ['#050406', '#3c3038', '#a86a4c']); dither(c, x - 15, y - 4, 30, 12, (X, Y) => { const v = (Y - y + 4) / 12; return Math.abs(X - x) > 14 - v * v * 9 ? null : v < 0.2 ? 0.9 : 0.5 - v * 0.3; }, E.iron); hellFlames.push([x, y - 2]); }
  }
  function hellMidFx(c, t, ox, oy) {
    const age = heartAge(t), surge = 0.5 + 0.5 * Math.max(0, 1 - age * 2.2);      // mit jedem Schlag schießt mehr Blut nach
    for (const [i, [x, y, dir]] of HSPOUT.entries()) {
      const X = ox + x + dir * 9, end = hellShore(snap(x) + 1) - 8, y0 = y + 26;
      if (X < -60 || X > VIEW_W + 60) continue;
      for (let Y = y0; Y < end; Y += 2) {
        const q = (Y - y0) / (end - y0), hw = 3 + Math.round(surge * 2) + (wyrmNoise(Y * 0.12 - t * 9, i * 5) > 0.55 ? 1 : 0), bx = X + dir * Math.sqrt(q) * 9;
        box(c, bx - hw - 1, oy + Y, hw * 2 + 2, 2, '#26060c'); box(c, bx - hw, oy + Y, hw * 2 - 1, 2, '#5e0e14');
        if (wyrmNoise(Y * 0.07 - t * 7, 3 + i) > 0.46) box(c, bx - hw + 2, oy + Y, 2, 2, '#b83a26');
      }
      for (let k = 0; k < 7; k++) { const q = (t * 1.9 + k * 0.143) % 1, a = (k - 3) * 6; box(c, X + dir * 9 + a * q, oy + end - Math.sin(q * Math.PI) * (6 + (k % 3) * 4), 2, 2, k % 2 ? '#c8342a' : '#7a1216'); }
    }
    for (const [i, [x, y]] of hellFlames.entries()) if (ox + x > -40 && ox + x < VIEW_W + 40) pixFlame(c, ox + x, oy + y, 20, 34, t, i * 3 + 1);
  }

  /* ---- Boden: Basaltkruste. Die meisten Fugen sind kalt, in manchen steht die Lava; dazwischen Lachen vom See ---- */
  function hellCrust(x, y) {      // Scholle an dieser Stelle: e = Abstand zur Fuge (ungefähr Einheiten), own = Eigenwert
    const sq = 1 + y * 0.012, u = (x + (wyrmNoise(x * 0.05, y * 0.16) - 0.5) * 16) / 62, v = Math.sqrt(y + 4) * 0.62 + (wyrmNoise(x * 0.04 + 9, y * 0.1) - 0.5) * 0.3, i0 = Math.floor(u), j0 = Math.floor(v);
    let a = 9, b = 9, own = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const d = Math.hypot(u - i - 0.15 - wyrmHash(i, j * 7 + 3) * 0.7, v - j - 0.15 - wyrmHash(i + 40, j * 5 + 1) * 0.7);
      if (d < a) { b = a; a = d; own = wyrmHash(i * 3 + 1, j + 17); } else if (d < b) b = d;
    }
    return { e: (b - a) * 26 / sq, own };
  }
  const lavaAt = (x, y) => clamp((wyrmNoise(x * 0.0062 + 2, y * 0.02 + 4) - 0.53) * 6, 0, 0.8) * clamp((y - 5) / 8, 0, 1);      // 0…1: wie heiß die Fugen hier sind
  const bloodAt = (x, y) => wyrmNoise(x * 0.0105 + 31, y * 0.042 + 6) * 0.76 + wyrmNoise(x * 0.05, y * 0.14 + 3) * 0.24 - 0.66;      // > 0: Lache
  const hellPool = (x, y) => (y > 6 && lavaAt(x, y) < 0.05 ? bloodAt(x, y) : -1);
  const hellWet = (c, w, h) => dither(c, 0, 0, w, h, (x, y) => (hellPool(x, y) > 0.008 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]);
  function hellGround(c, w, h) {
    const r = mulberry32(131), E = HELL, fade = (y) => 1 - 0.5 * (y / h) ** 0.8;
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.86;
      const s = hellCrust(x, y), hot = lavaAt(x, y);
      if (s.e < 1.8) return 0.03;
      return clamp((0.36 + (s.own - 0.5) * 0.22 + (s.e < 5 ? 0.12 : 0) + (wyrmNoise(x * 0.05, y * 0.13) - 0.5) * 0.34 + (wyrmNoise(x * 0.22, y * 0.3) - 0.5) * 0.16 - hot * 0.1) * fade(y), 0.03, 1);
    }, E.near);
    dither(c, 0, 0, w, h, (x, y) => { const p = hellPool(x, y); if (p < 0) return null; return p < 0.012 ? 0.3 : clamp(0.36 + (wyrmNoise(x * 0.03, y * 0.3) - 0.5) * 0.4 + (hellPool(x, y - 2) < 0 ? 0.36 : 0) - y * 0.002, 0, 1); }, E.lake);
    dither(c, 0, 0, w, h, (x, y) => { const hot = lavaAt(x, y); if (hot < 0.05) return null; const e = hellCrust(x, y).e, wd = 1 + hot * 2.8; return e > wd ? null : clamp((1 - e / wd) * 0.8 + hot * 0.4, 0, 1); }, E.ember);
    dither(c, 0, 0, w, h, (x, y) => { const hot = lavaAt(x, y); if (hot < 0.05) return null; const e = hellCrust(x, y).e; return e > 14 ? null : (1 - e / 14) * hot; }, bands([[0, '#c8401a', 0], [0.5, '#c8401a', 0.16], [1, '#ff7a2a', 0.4]], 5), true);
    // Gebein, gesprengte Fesseln, Pfeile der Reiche
    for (let i = 0; i < 22; i++) {
      const x = (i + 0.15 + r() * 0.7) * w / 22, y = 11 + r() * 34;
      if (lavaAt(x, y) > 0.1) continue;
      switch (i % 5) {
        case 0: case 3: skull(c, x, y, '#5c4a48', '#b0907a'); break;
        case 1: hellChain(c, sagLine(x - 26, y + 2, x + 24, y - 1, 5, 8), 5, E.iron, x, y - 60, 0.95); break;
        case 2: for (const [dx, dy, l] of [[-8, 0, 16], [2, 5, 12], [6, -3, 10]]) { box(c, x + dx, y + dy, l, 4, '#1a1012'); box(c, x + dx, y + dy, l - 2, 2, '#8c7264'); } break;
        default: litLine(c, [[x - 14, y + 4], [x + 12, y - 3]], 2, ['#070506', '#54362a', '#a87450']); litLine(c, [[x + 12, y - 3], [x + 19, y - 5]], 3, ['#070506', '#6a5a5e', '#e0b090']);
      }
    }
  }
  function hellGroundGlow(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => { const hot = lavaAt(x, y); if (hot < 0.05) return null; const e = hellCrust(x, y).e; return e > 12 ? null : (1 - e / 12) ** 1.4 * hot; }, bands([[0, '#ff5014', 0], [0.4, '#ff5a1a', 0.16], [1, '#ffaa3c', 0.5]], 6));
  }

  /* Vordergrund: was die Reiche verloren haben, im Gegenlicht; alles bleibt unter den Füßen (FRONT_TOP) */
  function hellFront(c) {
    const r = mulberry32(1447), base = VIEW_H + 6, N = 10, top0 = FRONT_TOP + 4, dim = (cols, k) => cols.map(([a, b, d, e]) => [a * k, b * k, d * k, e]), ST = dim(HELL.near, 0.6), IR = dim(HELL.iron, 0.62), LI = ['#030204', '#1c1418', '#74483a'];
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 104;
      switch (i % 5) {
        case 0:      // aufgeschossene Kette
          for (const [rr, y] of [[44, 4], [40, -8], [33, -19]]) hellChain(c, Array.from({ length: 15 }, (_, k) => { const a = Math.PI * (1 + k / 14); return [fx + Math.cos(a) * rr, VIEW_H + y + Math.sin(a) * 11]; }), 9, IR, fx, 300, 1); break;
        case 1:      // Schädel
          for (const [dx, y, d] of [[-30, -6, 1], [-8, -10, -1], [16, -7, 1], [36, -4, -1], [-18, -24, 1], [6, -27, 1], [24, -22, -1], [-3, -42, -1]]) hoardSkull(c, fx + dx, VIEW_H + y, d, y < -20 ? ['#030204', '#3c2c2e', '#9a6c54'] : ['#030204', '#2a1e22', '#6c4a40']); break;
        case 2:      // eiserne Dornen
          for (const [dx, hh, l] of [[-40, 40, -6], [-22, 62, -3], [-2, 70, 2], [18, 54, 5], [36, 44, 9]]) dither(c, fx + dx - 14, Math.max(top0, base - hh), 34, hh, (X, Y) => { const q = (Y - base + hh) / hh, u = (X - fx - dx - l * (1 - q)) / (1 + q * 6); return Math.abs(u) > 1 ? null : clamp(0.62 - Math.abs(u + 0.4) * 0.5 - q * 0.2, 0, 1); }, IR); break;
        case 3:      // versunkene Krone eines Riesen
          dither(c, fx - 60, top0, 120, base - top0, (X, Y) => { const u = (X - fx) / 54, v = VIEW_H + 2 - Y, tine = Math.abs(((u + 1) * 2.5) % 1 - 0.5) * 2, up = 26 + (1 - tine) * 34 * (wyrmHash(Math.floor((u + 1) * 2.5), 5) > 0.2 ? 1 : 0.4); if (Math.abs(u) > 1 || v > up || v < -8) return null; return clamp((v > 18 && v < 23 ? 0.7 : 0.42) - Math.abs(u + 0.3) * 0.3 + (v > up - 3 ? 0.36 : 0) + (wyrmNoise(X * 0.12, Y * 0.12) - 0.5) * 0.3, 0, 1); }, dim(bands([[0, '#090406'], [0.35, '#2e160c'], [0.65, '#7a4418'], [1, '#ffc868']], 9), 0.62)); break;
        default:     // geborstener Pfeiler
          dither(c, fx - 46, top0 + 8, 94, base - top0, (X, Y) => { const u = (X - fx) / 40, v = Y - top0 - 20 - u * 9 - rough(X, 91, 14); if (Math.abs(u) > 1 || v < 0) return null; return clamp((v < 3 ? 0.76 : 0.3) - u * 0.12 - v * 0.004 + (wyrmNoise(X * 0.09, Y * 0.09) - 0.5) * 0.28 - (Math.floor(v) % 22 < 2 ? 0.2 : 0), 0, 1); }, ST);
          litLine(c, [[fx - 40, VIEW_H - 26], [fx + 40, VIEW_H - 20]], 5, LI);
      }
      for (const [dx, hw, hh, s] of [[4, 112 + r() * 26, 28 + r() * 10, 0], [164, 88, 22, 3]]) {
        const cx = x + dx, top = perLine((X) => Math.max(top0, base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) - wyrmNoise(X * 0.09, i * 7 + s) * 14 + 10));
        dither(c, cx - hw, VIEW_H - 74, hw * 2, 80, (X, Y) => { const d = Y - top(X); return d < 0 ? null : clamp((d < 3 ? 0.6 : 0.2 - d * 0.006) + (wyrmNoise(X * 0.08, Y * 0.14) - 0.5) * 0.24, 0, 1); }, ST);
      }
    }
  }
  // Hoher Vordergrund (frontDense): schwere Ketten aus dem Dunkel, einige mit Haken
  function hellDense(c) {
    const r = mulberry32(617), D = bands([[0, '#030204'], [0.5, '#0e0a0e'], [0.8, '#241618'], [1, '#6a3828']], 8);
    denseAt([250, 336, 860, 1500, 1930, 2016, 2360], (x, i) => {
      const len = 190 + r() * 130;
      hellChain(c, [[x, -14], [x + 2, len]], 17, D, x + 300, 160, 0.95);
      if (i % 2 === 0) {
        litLine(c, [[x + 2, len - 4], [x + 2, len + 24], [x - 4, len + 42], [x - 18, len + 48], [x - 30, len + 40], [x - 33, len + 24]], 8, ['#030204', '#120c10', '#4a2820']);
        hoardPoly(c, x - 33, len + 26, 0, [[-7, 0], [0, -16], [5, 2]], ['#030204', '#120c10', '#4a2820']);
      }
    });
  }

  /* Feuerbecken: gehörnter Schädel trägt auf eisernen Klauen die Schale. Zwei Fassungen. Fuß = (48, 124) */
  let hellBowls = null;
  const hellLightPic = (i) => (hellBowls || (hellBowls = [1, -1].map((dir) => bowlPic(makeLayer(96, 128, (c) => {
    const X = 48, Y = 124, B = ['#050406', '#231c24', '#6e4a3c'], IR = HELL.iron.map(([a, b, d, e]) => [a * 0.74, b * 0.7, d * 0.7, e]);
    // Dreibein aus Klauen, dazwischen hängt eine Kette mit einem Schloss
    for (const s of [-1, 1, 0]) { const f = s * 25 + (s ? 0 : dir * 5); litLine(c, [[X + s * 13, Y - 60], [X + s * 9, Y - 38], [X + s * 13, Y - 18], [X + f, Y - 1]], 3.6, B); hoardPoly(c, X + f, Y, 0, [[-5, 0], [-2, -5], [3, -4], [s < 0 ? -9 : 9, 0]], B, 2); }
    litLine(c, [[X - 10, Y - 34], [X + 10, Y - 34]], 2.6, B); hellChain(c, [[X, Y - 34], [X, Y - 14]], 4, IR, X, Y - 120, 0.9);
    // Schale: tief, mit Reif und Dornenkranz
    dither(c, X - 33, Y - 78, 66, 30, (x, y) => {
      const v = (y - Y + 78) / 28, hw = v < 0.2 ? 32 : 30 * Math.sqrt(Math.max(0, 1 - ((v - 0.16) / 0.86) ** 2)), u = (x - X) / hw;
      if (Math.abs(u) > 1 || v > 1) return null;
      if (v < 0.08) return 1; if (v < 0.2) return 0.66 - u * 0.24; if (v < 0.27) return 0.03;
      return clamp(0.46 - u * 0.34 - v * 0.2 + (Math.abs(((u + 1) * 3.5) % 1 - 0.5) < 0.07 ? 0.2 : 0) + (wyrmNoise(x * 0.2, y * 0.2) - 0.5) * 0.3, 0, 1);
    }, IR);
    for (const s of [-1, 1]) { litLine(c, [[X + s * 28, Y - 72], [X + s * 36, Y - 78], [X + s * 37, Y - 90]], 3, B); litLine(c, [[X + s * 18, Y - 54], [X + s * 27, Y - 58], [X + s * 31, Y - 66]], 2.4, B); }
    hoardSkull(c, X + dir * 2, Y - 60, dir, ['#080507', '#54403a', '#92705a']);
    for (let k = 0; k < 10; k++) box(c, X - 27 + k * 5.6, Y - 79 - (k % 3), 6, 4, k % 2 ? '#ff8a2a' : '#4a0f08');
  }), 24, 62))))[i % 2];
  function hellLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 9) + i) * 3), lick = Math.round(Math.sin(Math.floor(t * 10) * 1.7 + i * 2) * 4);
    flame(c, -14, -78, 9, 27 * f + lick, sway - 3, '#8e1e0a'); flame(c, 14, -78, 9, 24 * f - lick, sway + 3, '#8e1e0a');
    flame(c, 0, -78, 18, 50 * f, sway, '#c23412');
    flame(c, -7, -78, 7, 24 * f + lick, sway, '#ff7a24'); flame(c, 3, -78, 12, 36 * f, sway * 0.8, '#ff8a2a');
    flame(c, 0, -78, 7, 21 * f, sway * 0.5, '#ffd060'); flame(c, 0, -78, 4, 11 * f, sway * 0.3, '#fff4c0');
  }

  /* Lavaspalte (Arena-Objekt, gezeichnet in js/render.js): aufgeworfene Kruste, darin Glut; bricht sie auf, steht eine Lohe in voller Breite */
  let hellRift = null;
  const riftPics = () => hellRift || (hellRift = [0, 1].map((hot) => makeLayer(100, 28, (c) => {
    const lip = (X, s) => 5 + wyrmNoise(X * 0.16, s) * 5, mid = (X) => 15 + (wyrmNoise(X * 0.09, 3) - 0.5) * 6;
    dither(c, 0, 0, 100, 28, (X, Y) => {
      const u = Math.abs(X - 50) / 47, gap = (3.4 + wyrmNoise(X * 0.2, 9) * 2.4) * Math.sqrt(Math.max(0, 1 - u * u)), d = Y - mid(X);
      if (u > 1) return null;
      if (Math.abs(d) < gap) return null;
      const k = (Math.abs(d) - gap) / (lip(X, d < 0 ? 5 : 7) * (1 - u * u * 0.7));
      return k > 1 ? null : clamp(0.74 - k * 0.5 + (d < 0 ? 0.08 : -0.06) + (wyrmNoise(X * 0.24, Y * 0.3) - 0.5) * 0.4, 0.04, 1);
    }, HELL.near);
    dither(c, 0, 0, 100, 28, (X, Y) => { const u = Math.abs(X - 50) / 47, gap = (3.4 + wyrmNoise(X * 0.2, 9) * 2.4) * Math.sqrt(Math.max(0, 1 - u * u)), d = Math.abs(Y - mid(X)); return u > 1 || d >= gap ? null : clamp((1 - d / gap) * (hot ? 0.7 : 0.4) + (hot ? 0.4 : 0.1) - u * 0.2, 0, 1); }, HELL.ember);
  }).c));
  // hot = bricht gerade aus, q = 0…1 seit dem Aufbruch, w = Breite der Gefahr
  function hellFissure(c, x, G, w, t, hot, q, blink) {
    c.drawImage(riftPics()[hot || blink ? 1 : 0], snap(x) - 50, G - 13, 100, 28);
    if (!hot) return;
    const hh = 96 * Math.min(1, q * 3) * (0.86 + 0.14 * Math.sin(t * 30));      // Zungen nebeneinander: die Glut füllt die volle Breite
    for (const [kw, kh, col] of [[1, 1, '#7e1a0a'], [0.8, 0.86, '#d8441a'], [0.52, 0.66, '#ff8a28'], [0.24, 0.44, '#ffd870']]) for (let dx = -w / 2 + 3; dx < w / 2 - 2; dx += 2) {
      const u = dx / (w / 2 * kw); if (Math.abs(u) > 1) continue;
      const top = snap(hh * kh * (0.5 + 0.62 * wyrmNoise(dx * 0.09 + kw * 9, t * 11)) * (1 - Math.abs(u) ** 3 * 0.6)); box(c, snap(x) + dx, G - top, 2, top, col);
    }
    for (let i = 0; i < 9; i++) { const z = (t * 1.7 + i * 0.111) % 1, dx = (i - 4) * 9; box(c, x + dx * (0.6 + z * 0.8), G - Math.sin(z * Math.PI) * hh * (0.9 + (i % 3) * 0.16), 4, 4, i % 2 ? '#ffd060' : '#ff6a20'); }
  }
  const HELL_WARM = [...Array.from({ length: HBEATS + 1 }, (_, i) => () => bakeHeart(i)), sunRings, () => rootPics(), () => maskPics(), () => (hellLightPic(0), riftPics(), heartGlow()), () => chainPics()];
  let hellWarmN = 0;
  const hellWarm = () => { if (giant.warm()) return true; for (let i = 0; i <= HBEATS; i++) if (heartForm(i).warm()) return true; if (hellWarmN < HELL_WARM.length) HELL_WARM[hellWarmN++](); return hellWarmN < HELL_WARM.length; };

  /* =========================================================
     KRÄHENFRIEDHOF – Zerbrochene Reiche: der geborstene Glockenturm
     Über der Totenstadt ragt ein aufgerissener Turm, darin schwingt die gesprungene Totenglocke; Krähen kreisen um ihn
     ========================================================= */
  // Turm: Fuß auf der fernen Ebene, bell = Größe der Glocke darin, Mond am Himmel. In der Arenamitte steht die Sichel links neben der Glockenstube
  const BELFRY = { x: 682, foot: 398, s: 82, bell: 0.68, base: -1.9, yaw: 0.74, pitch: 0.13, roll: 0, moon: [430, 170, 56], swing: 0.27, pace: 1.12, steps: 15, pivot: [0, 1.36, 0] };
  const BELFRY_AT = [BELFRY.x, snap(BELFRY.foot + BELFRY.base * BELFRY.s)];
  const GRAVE_MOON = BELFRY.moon[0] + 72;      // Mond aus Sicht der fernen Ebene, Kamera in der Mitte
  const GRAVE = {
    haze: bands([[0, '#10152a'], [0.4, '#202a48'], [0.75, '#3a4866'], [1, '#667690']], 9),
    far: bands([[0, '#04050c'], [0.18, '#0d1122'], [0.4, '#222a44'], [0.62, '#475272'], [0.82, '#8894b0'], [1, '#e8eef8']], 14),
    near: bands([[0, '#030409'], [0.22, '#0b0d18'], [0.48, '#1d2234'], [0.72, '#3c445c'], [0.9, '#7c88a2'], [1, '#bcc8da']], 12),
    earth: bands([[0, '#040408'], [0.3, '#100f18'], [0.6, '#22212e'], [0.85, '#403e4e'], [1, '#6e7084']], 10),
    // Bronze mit Grünspan; die oberste Stufe ist das Seelenlicht im Sprung der Glocke
    bell: [...bands([[0, '#07070a'], [0.2, '#1c1714'], [0.42, '#463420'], [0.64, '#86662e'], [0.84, '#ccA050'], [1, '#fce8b0']], 12), [150, 255, 214, 1]],
    ghost: bands([[0, '#1c8a78', 0], [0.4, '#1c8a78', 0.26], [0.75, '#46c8ac', 0.42], [1, '#a8ffe4', 0.62]], 7),
    body: bands([[0, '#040408'], [0.35, '#12131e'], [0.7, '#343a4e'], [1, '#a4b0c4']], 8),
    iron: ['#05060b', '#1e2230', '#5e687e'], bone: ['#07080d', '#5c6070', '#a8aebc'], wood: ['#06060a', '#2a2228', '#6a5a58'],
  };

  /* ---- Glockenturm (relief) ----
     x und z sind die beiden Mauerseiten, die Ecke +x+z zeigt zum Betrachter: Dort ist die Glockenstube bis ins Dach herausgebrochen */
  const slab = (x, y, z, a, b, d) => {
    const p = Math.abs(x) - a, q = Math.abs(y) - b, r = Math.abs(z) - d;
    return wyrmLen(Math.max(p, 0), Math.max(q, 0), Math.max(r, 0)) + Math.min(Math.max(p, q, r), 0);
  };
  // Spitzbogen im Schnitt: < 0 = in der Öffnung
  const lancet = (u, v, hw, v0, v1) => Math.max(v < v1 ? Math.abs(u) - hw : Math.sqrt((Math.abs(u) + hw * 0.6) ** 2 + (v - v1) ** 2) - hw * 1.6, v0 - v);
  const belfryTear = (x, y, z) => {      // > 0: dort fehlt das Mauerwerk; gezackt in Steinlagen
    const row = Math.floor(y * 9), jag = (wyrmHash(row, 5) - 0.5) * 0.2 + (wyrmHash(Math.floor((x - z) * 5), row >> 1) - 0.5) * 0.16;
    const low = 0.4 + (wyrmNoise((x - z) * 3 + 9, 4) - 0.5) * 0.36;
    return Math.min(x + z - 0.74 - jag - Math.max(0, 0.75 - y) * 0.3 + Math.max(0, y - 1.55) * 0.55, y - low);
  };
  function belfryDist(x, y, z) {
    const ax = Math.abs(x), az = Math.abs(z);
    let d = slab(x, y + 0.92, z, 0.7, 1.04, 0.7);
    if (y < -1.3) {
      d = Math.min(d, slab(x, y + 1.76, z, 0.84, 0.2, 0.84), slab(x, y + 1.5, z, 0.78, 0.08, 0.78));
      d = Math.max(d, -Math.max(lancet(x + 0.02, y, 0.24, -1.95, -1.28), 0.5 - z));           // Tor
    }
    d = Math.min(d, slab(ax - 0.68, y + 0.95, az - 0.68, 0.12, 1.0, 0.12), slab(x, y + 0.78, z, 0.76, 0.045, 0.76));      // Eckstreben, Gesims
    if (y > -0.75 && y < 0) d = Math.max(d, -Math.max(lancet(x, y, 0.085, -0.6, -0.26), 0.5 - z), -Math.max(lancet(z, y, 0.085, -0.6, -0.26), 0.5 - x));
    d = Math.min(d, slab(x, y - 0.08, z, 0.8, 0.05, 0.8), slab(x, y - 0.17, z, 0.86, 0.05, 0.86));
    if (y > -0.1) {
      // Glockenstube: vier Pfeiler, hohe Bögen, Gesims und der Stumpf des Helms
      let b = Math.max(slab(x, y - 0.85, z, 0.76, 0.68, 0.76), -slab(x, y - 0.86, z, 0.6, 0.66, 0.6));
      const open = Math.min(lancet(x, y, 0.45, 0.3, 0.92), lancet(z, y, 0.45, 0.3, 0.92));
      b = Math.max(b, -open);
      b = Math.min(b, Math.max(slab(x, y - 1.55, z, 0.85, 0.06, 0.85), -slab(x, y - 1.55, z, 0.55, 0.2, 0.55)));
      if (y > 1.4) {
        const hw = 0.82 - (y - 1.6) * 0.5, m = Math.max(ax, az);
        const top = 2.12 + (wyrmNoise(x * 4 + 3, z * 4 + 11) - 0.5) * 0.5 - (x + z) * 0.42;      // abgebrochener Helm
        b = Math.min(b, Math.max((m - hw) * 0.88, -(m - hw + 0.07) * 0.88, 1.6 - y, (y - top) * 0.6));
      }
      b = Math.max(b, belfryTear(x, y, z) * 0.6);
      d = Math.min(d, b);
      if (y > 1.05) d = Math.min(d, wyrmBone(x + 0.66, y - 1.4, z - 0.66, 0.075, 1.32, 0, -1.32, 0.075));                     // Glockenbalken
    }
    return d * 0.94;
  }
  // Riss von der Bresche hinab bis zum Tor, auf der linken Mauer
  const belfryCrack = (u, y) => Math.abs(u - 0.32 + (y + 0.1) * 0.16 - (wyrmNoise(y * 4.5, 8) - 0.5) * 0.36 - (wyrmNoise(y * 13, 3) - 0.5) * 0.09) < 0.012 + Math.max(0, y + 1.2) * 0.02;
  const belfry = relief({
    dist: belfryDist, axes: reliefAxes(BELFRY), s: BELFRY.s, box: { x: -112, y: -200, w: 114, h: 182 }, key: [-0.78, 0.46, 0.42], fill: [0.75, 0.2, 0.62], fillK: 0.2,
    tint([x, y, z]) {
      const left = Math.abs(z) > Math.abs(x) - 0.001, u = left ? x : z;
      if (y > 1.63) {      // Schieferdach in Lagen, einzelne Platten fehlen
        const row = Math.floor(y * 15), own = wyrmHash(Math.floor(u * 9 + (row & 1) * 0.5), row);
        return (own > 0.86 ? 0.16 : 0.5 + own * 0.4) * (y * 15 - row < 0.22 ? 0.4 : 1);
      }
      if (Math.abs(x + z) < 0.09 && y > 1.3 && y < 1.5 && Math.abs(x) < 0.62) return 0.6 + 0.4 * wyrmNoise((x - z) * 9, y * 50);
      const inner = y > 0.3 && Math.max(Math.abs(x), Math.abs(z)) < 0.62 ? 0.6 : 1;
      if (left && y < 0.1 && z > 0 && belfryCrack(u, y)) return 0.06;
      const st = masonry(u * 82 + 400, (3 - y) * 82, 17, 9, left ? 3 : 7, 0.42), damp = Math.max(0, wyrmNoise(u * 9, y * 1.1 + 30) - 0.52) * 1.5 * clamp(0.5 - y * 0.6, 0, 1);
      return clamp((0.26 + st * 1.7) * inner - damp, 0.06, 1.25);
    },
  });

  /* ---- Totenglocke: hängt am Balken, wird in BELFRY.steps Lagen gebacken; ein Sprung zieht sich vom Rand herauf ---- */
  const BELL_R = [[-0.02, 0.1], [-0.1, 0.3], [-0.2, 0.38], [-0.45, 0.42], [-0.7, 0.485], [-0.86, 0.57], [-0.96, 0.62], [-1.02, 0.6]];
  const bellR = (y) => {
    if (y > BELL_R[0][0]) return BELL_R[0][1];
    for (let i = 1; i < BELL_R.length; i++) if (y >= BELL_R[i][0]) { const [a, p] = BELL_R[i - 1], [b, q] = BELL_R[i]; return lerp(p, q, (y - a) / (b - a)); }
    return 0.6;
  };
  const bellCrack = (a, y, k) => y < -0.3 && Math.abs(a - 0.52 - (wyrmNoise(y * 9, 2) - 0.5) * 0.5 - (wyrmNoise(y * 26, 6) - 0.5) * 0.16) < (0.03 + Math.max(0, -y - 0.45) * 0.12) * k;
  function bellDist(x, y, z) {
    const q = Math.sqrt(x * x + z * z), v = y + 0.1, r = bellR(v);
    let d = Math.max((q - r) * 0.72, v + 0.02, -1.02 - v);
    for (const b of [-0.22, -0.52, -0.84]) d = Math.min(d, Math.sqrt((q - bellR(b)) ** 2 + (v - b) ** 2) - 0.032);      // Zierringe: breiter als ein Weltpixel, sonst flimmern sie
    if (v < -0.16) d = Math.max(d, -(Math.max((q - r + 0.07) * 0.72, v + 0.16)));
    return Math.min(d, slab(x, y + 0.04, z, 0.05, 0.1, 0.13)) * 0.94;
  }
  const bellAt = (n) => (n / (BELFRY.steps - 1) * 2 - 1) * BELFRY.swing;
  const bells = [];
  // roll = Ausschlag, s = Größe, split = Breite des Sprungs (0 = heil)
  const castBell = (roll, s, frame, split) => relief({
    dist: bellDist, axes: reliefAxes({ yaw: 0, pitch: 0.2, roll }), s, box: frame, key: [-0.74, 0.5, 0.45], fill: [0.8, -0.1, 0.5], fillK: 0.2,
    tint([x, y, z]) {
      const a = Math.atan2(x, z), v = y + 0.1, q = Math.sqrt(x * x + z * z);
      if (q < bellR(v) - 0.03 && v < -0.16) return 0.12;
      if (split && z > 0 && bellCrack(a, v, split)) return 400;                      // Seelenlicht bricht durch den Sprung
      const text = v > -0.48 && v < -0.26 && Math.abs(v + 0.37) < 0.075 && wyrmHash(Math.floor(a * 14), Math.floor(v * 26)) > 0.5 ? 0.55 : 1;      // Inschrift
      const green = wyrmNoise(a * 3.4 + 5, v * 3 + 2) * 0.7 + wyrmNoise(a * 11, v * 9) * 0.3;
      return (0.62 + 0.24 * wyrmNoise(a * 8, v * 14) - Math.max(0, green - 0.55) * 1.2) * text;
    },
  });
  const bakeBell = (n) => makeLayer(136, 128, (c) => castBell(BELFRY.roll + bellAt(n), BELFRY.s * BELFRY.bell, { x: -68, y: -12, w: 68, h: 58 }, 1).draw(c, 68, 12, GRAVE.bell)).c;
  let belfryFront = null;      // was vor der Glocke steht (Bruchkante, hängender Bogen): liegt über ihr
  const graveWarm = () => {
    if (belfry.warm()) return true;
    if (bells.length < BELFRY.steps) { bells.push(bakeBell(bells.length)); return true; }
    return angel.warm() || (graveLampPic(0), tollPic(), cryptPic(), false);
  };

  /* Weinender Engel (relief): Hände vor dem Gesicht, große Schwingen, das Gewand fällt in Falten auf den Sockel */
  function angelDist(px, y, z) {
    const x = Math.abs(px), join = wyrmJoin;
    const ball = (a, b, d, rx, ry, rz) => wyrmBall(x - a, y - b, z - d, rx, ry, rz);
    const bone = (a, b, d, ra, e, f, g, rb) => wyrmBone(x - a, y - b, z - d, ra, e - a, f - b, g - d, rb);
    const q = clamp((0.45 - y) / 1.55, 0, 1), fold = 0.02 * Math.sin(Math.atan2(px, z) * 11 + y * 1.3) * q;
    let d = Math.max(Math.sqrt(px * px + z * z * 1.5) - 0.2 - q * q * 0.26 - fold, y - 0.62, -1.12 - y) * 0.86;      // Gewand
    d = join(d, ball(0, 0.62, 0, 0.27, 0.26, 0.17), 0.1);
    d = join(d, bone(0, 0.8, 0.02, 0.09, 0, 1.02, 0.14, 0.1), 0.05);
    d = Math.min(d, ball(0, 1.17, 0.2, 0.19, 0.23, 0.21));                                                          // gesenktes Haupt
    d = Math.min(d, ball(0, 1.24, 0.1, 0.225, 0.23, 0.22), bone(0.17, 1.14, 0.04, 0.09, 0.22, 0.72, 0.06, 0.05));     // Haar
    d = join(d, bone(0.25, 0.74, 0, 0.1, 0.36, 0.52, 0.22, 0.085), 0.05);                                           // Arme
    d = Math.min(d, bone(0.36, 0.52, 0.22, 0.09, 0.1, 0.98, 0.4, 0.055), ball(0.085, 1.09, 0.42, 0.07, 0.13, 0.05));
    // Schwingen: Bug hoch über den Schultern, die Federn fallen dahinter bis zum Saum
    const w = (x - 0.16) / 0.78, back = z + 0.2 + w * 0.16;
    if (w > -0.4 && w < 1.3) {
      const crest = 1.02 + 0.52 * Math.sin(clamp(w, 0, 1) * 2.0) - Math.max(0, w - 0.8) * 1.4, hem = -0.62 + 0.9 * clamp(w, 0, 1) ** 1.6;
      const quill = 0.03 * Math.abs(Math.sin(w * 13 + (y < 0.7 ? 0 : 1.2)));
      d = Math.min(d, Math.max((y - crest) * 0.7, (hem - y + quill * 2.4) * 0.7, (x - 0.98) * 0.9, (0.1 - x), Math.abs(back) - 0.05 - quill));
    }
    return Math.min(d, slab(px, y + 1.22, z, 0.5, 0.1, 0.36), slab(px, y + 1.46, z, 0.42, 0.16, 0.3), slab(px, y + 1.68, z, 0.54, 0.08, 0.4)) * 0.9;
  }
  const ANGEL = { s: 62, foot: 1.74 };
  const angel = relief({
    dist: angelDist, axes: reliefAxes({ yaw: 0.42, pitch: 0.06, roll: 0.02 }), s: ANGEL.s, box: { x: -68, y: -112, w: 68, h: 112 }, key: [-0.66, 0.5, 0.62], fill: [0.8, 0.1, 0.5], fillK: 0.15,
    tint([x, y, z]) {
      const moss = Math.max(0, wyrmNoise(x * 5 + 7, y * 1.6 + z) - 0.55) * 1.3, tear = y < 1.0 && y > -0.2 && z > 0.1 && Math.abs(Math.abs(x) - 0.09 - (wyrmNoise(y * 6, 3) - 0.5) * 0.05) < 0.02 ? 0.3 : 1;
      const wing = z < -0.1 && Math.abs(x) > 0.2 && y > -0.7 ? 0.6 + 0.4 * Math.abs(Math.sin((Math.abs(x) - 0.2) * 21 + (Math.floor(y * 3) & 1) * 1.6)) : 1;
      return (0.72 + 0.4 * wyrmNoise(x * 9 + z * 5, y * 9) - moss) * tear * wing;
    },
  });

  /* Grabmal aus einer Helligkeitsfunktion: u quer, v über dem Boden, um tilt gekippt. kind = crypt | obelisk | cross | slab | table */
  function tomb(c, kind, x, foot, w, hh, seed, cols, mx, { tilt = 0, add = 0, rim = 0.42, scale = 1 } = {}) {
    const hw = w / 2, ct = Math.cos(tilt), st = Math.sin(tilt), side = x < mx ? 1 : -1, m = 1.7 * scale;
    const stone = (X, Y, k) => masonry(X + seed * 31, Y, 13 * scale, 7 * scale, seed, k);
    const f = {
      crypt(u, v, X, Y) {
        const a = Math.abs(u), wall = hh * 0.62;
        if (v > hh) return v < hh + 13 * scale && a < m || Math.abs(v - hh - 8 * scale) < m && a < 5 * scale ? 0.5 : null;
        if (v > wall) {
          const e = hw * 1.08 * (1 - (v - wall) / (hh - wall)) - a;
          if (v < wall + 4 * scale) return a > hw * 1.1 ? null : v < wall + 1.5 * scale ? 0.1 : 0.62;
          return e < 0 ? null : e < 4 * scale ? 0.56 : Math.hypot(u, v - wall - (hh - wall) * 0.38) < 5 * scale ? 0.06 : stone(X, Y, 0.28);
        }
        if (a > hw) return null;
        const g = roundArch(u, v, hw * 0.27, -9, hh * 0.27);
        if (g > 0) return g < 1.6 ? 0.5 : 0.02;
        if (v < 5 * scale) return 0.5;
        const p = Math.min(Math.abs(a - hw * 0.86), Math.abs(a - hw * 0.46)) / (hw * 0.1);
        if (p < 1) return (v > wall - 6 * scale || v < 9 * scale ? 0.66 : 0.52) - (u * side > 0 ? 0 : 0.1) - p * 0.14;
        return a < hw * 0.46 ? stone(X, Y, 0.27) : 0.13;
      },
      obelisk(u, v, X, Y) {
        const a = Math.abs(u), foot = hh * 0.2;
        if (v < foot) return a > hw * (v < foot * 0.4 ? 1 : 0.8) ? null : v > foot - 2 * scale || Math.abs(v - foot * 0.4) < 1.4 ? 0.64 : 0.32;
        const r = hw * (0.56 - 0.24 * (v - foot) / (hh - foot)) * (v > hh * 0.93 ? (hh - v) / (hh * 0.07) : 1);
        return a > r ? null : clamp(0.34 + (u * side > r * 0.2 ? 0.14 : -0.06) + (stone(X, Y, 0.3) - 0.3) * 0.5, 0, 1);
      },
      cross(u, v, X, Y) {
        const a = Math.abs(u), t = Math.max(1.6, hw * 0.24), y0 = hh * 0.68;
        if (Math.abs(Math.hypot(u, v - y0) - hw * 0.62) < t * 0.44 && seed % 3 === 0) return 0.42;
        if (v > hh || !(a < t || (Math.abs(v - y0) < t && a < hw && !(seed % 5 === 0 && u > hw * 0.3)))) return null;
        return 0.34 + (u * side > 0 ? 0.12 : 0) + (wyrmNoise(X * 0.15, Y * 0.15) - 0.5) * 0.3;
      },
      slab(u, v, X, Y) {
        const top = hh - hw * 0.7, a = Math.abs(u), e = v < top ? hw - a : seed % 3 ? hw - Math.hypot(u, (v - top) * 1.4) : (hh - v) * 0.8 - a * 0.5 + hw * 0.2;
        if (a > hw || v > hh || e < 0) return null;
        if (e < 2 * scale) return 0.52;
        const line = hh * 0.62 - v;
        if (hw > 8 && line > 0 && line < hh * 0.36 && a < hw * 0.62 && line % (5 * scale) < 1.8 && wyrmHash(Math.floor(X / 3), Math.floor(line / 5) + seed) > 0.25) return 0.1;
        return clamp(0.32 + (wyrmNoise(X * 0.12 + seed, Y * 0.12) - 0.5) * 0.36 - Math.max(0, 0.16 - v / hh) * 0.8, 0.04, 1);
      },
    }[kind];
    litStone(c, x - w - hh * Math.abs(st) - 12, foot - hh - 24 * scale, w * 2 + hh * Math.abs(st) * 2 + 24, hh + 26 * scale + w * Math.abs(st), (X, Y) => {
      if (Y > foot + 2) return null;
      const dx = X - x, dy = foot - Y, k = f(dx * ct - dy * st, dx * st + dy * ct, X, Y);
      return k === null || dx * st + dy * ct < -3 ? null : clamp(k + add, 0, 1);
    }, cols, mx, rim);
  }

  /* ---- Krähen ---- Flugbilder nach rechts und sitzende, 1 Zeichen = 1 Weltpixel; X Leib, x Glanz, o Auge */
  const CROW_FLY = [
    ['...XX......', '...XXX.....', '....XXX....', 'XX..XXXXX..', '.XXXXXXXXXX', '...XXXXX...'],
    ['...........', '.XXXX......', '...XXXXXX..', 'XX.XXXXXXX.', '.XXXXXXXXXX', '...XXXX....'],
    ['...........', '...........', 'XX..XXXXX..', '.XXXXXXXXXX', '..XXXXXX...', '.XXXX......', '.XX........'],
    ['...........', '...........', 'XX..XXXXX..', '.XXXXXXXXXX', '...XXXXX...', '....XXX....', '....XX.....'],
  ];
  const CROW_SIT = [
    ['....XXX..', '....XoXXX', '...XXXX..', '..xXXX...', '.xXXXX...', 'XXXXX....', 'XX.X.X...'],
    ['.........', '...XXX...', '...XoXXX.', '..xXXX...', '.xXXXX...', 'XXXXX....', 'XX.X.X...'],
    ['...XXX...', 'XXXoX....', '..XXXX...', '..xXXX...', '.xXXXX...', 'XXXXX....', 'XX.X.X...'],
  ];
  const crowPics = new Map();
  function crowPic(set, n, dir, col, hi) {
    const key = [set === CROW_FLY ? 'f' : 's', n, dir, col].join();
    let p = crowPics.get(key);
    if (!p) {
      const rows = set[n], W = rows[0].length;
      crowPics.set(key, p = makeLayer(W * 2, rows.length * 2, (c) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') box(c, (dir > 0 ? i : W - 1 - i) * 2, j * 2, 2, 2, ch === 'X' ? col : ch === 'x' ? hi : '#a8ffe4'); }))));
    }
    return p.c;
  }
  const crowFly = (c, x, y, t, s, dir, col) => { const p = crowPic(CROW_FLY, [0, 1, 2, 3, 2, 1][Math.floor(t * 9 + s * 5) % 6], dir, col, col); c.drawImage(p, snap(x) - 10, snap(y) - 6, p.width * 2, p.height * 2); };
  // sitzend: Fuß bei (x, y); schaut sich um, pickt, schlägt beim Glockenschlag kurz mit den Flügeln
  function crowSit(c, x, y, t, s, dir, startle, col = '#07080f', hi = '#46526e') {
    if (startle > 0.55 && s % 1 < 0.7) { crowFly(c, x, y - 8 - startle * 10, t * 1.6, s, dir, col); return; }
    const q = (t * 0.23 + s * 1.37) % 1, p = crowPic(CROW_SIT, q < 0.08 || (q > 0.13 && q < 0.18) ? 1 : q > 0.6 && q < 0.82 ? 2 : 0, dir, col, hi);
    c.drawImage(p, snap(x) - 8, snap(y) - 14, p.width * 2, p.height * 2);
  }
  // Schwung der Glocke −1…1 und Nachhall 1 → 0 nach jedem Schlag (am Ende jedes Schwungs)
  const bellPhase = (t) => { const p = t * BELFRY.pace, q = ((p / Math.PI - 0.5) % 1 + 1) % 1; return [Math.sin(p), Math.max(0, 1 - q * 1.5), Math.floor(p / Math.PI - 0.5)]; };

  function graveyardSky(c, w, h) {
    const [mx, my, mr] = BELFRY.moon;
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.006, y * 0.016 + 5) - 0.5) * 0.2, bands([
      [0, '#04050d'], [0.32, '#0a0e20'], [0.6, '#161d38'], [0.84, '#2b3654'], [1, '#4c5a76'],
    ], 13));
    stars(c, w, 90, 211, ['#262e48', '#4a5474', '#8c98b8', '#dfe6f8'], h * 0.5);
    halo(c, mx, my, 300, [[0, '#c8d4ec', 0.42], [0.22, '#8c9cc4', 0.26], [0.55, '#4a5a88', 0.13], [1, '#2a3660', 0]], 10);
    disc(c, mx, my, mr - 2, [[0, '#2c3654'], [1, '#1e2742']]);                      // aschfahles Licht auf der dunklen Seite
    crescent(c, mx, my, mr, [[0, '#ffffff'], [0.45, '#e6ecf6'], [0.8, '#b0bcd2'], [1, '#76849f']], 22, -12, 0.92);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {                          // Krater
      const n = wyrmNoise(x * 0.06 + 13, y * 0.065 + 2) * 0.7 + wyrmNoise(x * 0.15, y * 0.15) * 0.3;
      return Math.hypot(x - mx, y - my) > mr - 3 || Math.hypot(x - mx - 22, y - my + 12) < mr * 0.92 + 2 || n < 0.54 ? null : (n - 0.54) * 5;
    }, bands([[0, '#b4c0d6', 0.5], [1, '#8492ac', 0.9]], 4));
    // zerrissene Wolken, um den Mond hell gesäumt
    dither(c, 0, 30, w, 290, (x, y) => {
      const n = wyrmNoise(x * 0.008 + y * 0.014, y * 0.04 + 24) * 0.62 + wyrmNoise(x * 0.028, y * 0.1 + 2) * 0.38, d = Math.hypot(x - mx, y - my);
      const k = (n - 0.5) * 4.4 * Math.min(1, (y - 30) / 50, (320 - y) / 80);
      return k <= 0 || d < mr + 3 ? null : clamp(k * Math.min(1, (d - mr) / 40), 0, 1);
    }, bands([[0, '#141a30', 0.12], [0.4, '#0f1428', 0.5], [1, '#080b18', 0.86]], 9));
    const rc = mulberry32(212);      // Fetzen vor und unter der Sichel, vom Mond gesäumt
    cloudBank(c, rc, mx - 200, my + 62, 250, '#0c1022', '#5c6a90', 12, '#161c34'); cloudBank(c, rc, mx + 20, my + 34, 190, '#0a0e1e', '#8492b6', 9, '#161c34'); cloudBank(c, rc, mx - 130, my - 44, 120, '#0a0d1c', '#6a789e', 6);
  }
  function graveyardSkyFx(c, t, ox, oy) {
    const [mx, my] = BELFRY.moon;
    for (let i = 0; i < 9; i++) {      // ein ferner Zug quer am Mond vorbei
      const x = ((t * 15 + i * 23 + (i % 3) * 9) % 1240) - 140;
      wing(c, ox + x, oy + my + 26 + Math.abs(i - 4) * 7 - x * 0.05 + Math.sin(t * 1.4 + i) * 4, Math.floor(t * 5 + i * 1.7) % 2, 2, x > mx - 60 && x < mx + 60 ? '#060811' : '#0a0e1c');
    }
  }

  let graveCandles = [], graveCrows = [], graveWindows = [], ringer = null;
  function graveyardFar(c, w, h) {
    const r = mulberry32(223), { x: tx, foot } = BELFRY, MX = GRAVE_MOON, [ax, ay] = BELFRY_AT;
    graveCandles = []; graveCrows = []; graveWindows = [];
    const KIND = ['slab', 'cross', 'slab', 'obelisk', 'cross', 'crypt', 'slab'];
    // Totenstadt am Hang: Reihe über Reihe, jede näher, größer und dunkler
    const terrace = (line, cols, add, size, step, seed, skip) => {
      const top = perLine(line);
      const put = [];
      for (let x = -10; x < w + 10; x += step * (0.5 + r() * 0.9)) {
        const k = KIND[(r() * KIND.length) | 0], big = k === 'crypt' ? 2.3 : k === 'obelisk' ? 1 : 0.62, hh = size * (k === 'crypt' ? 1.35 : k === 'obelisk' ? 1.9 : 1) * (0.75 + r() * 0.5);
        if (!(skip && skip(x))) put.push([k, x, big * size * (0.8 + r() * 0.4), hh, (r() - 0.5) * (k === 'crypt' || k === 'obelisk' ? 0.05 : 0.26)]);
        if (k === 'crypt') x += size * 1.3;
      }
      for (const [k, x, tw, hh, tilt] of put) tomb(c, k, x, line(x) + 5, tw, hh, (x * 7 | 0) % 29 + 1, cols, MX, { tilt, add, rim: 0.36, scale: Math.max(0.6, size / 34) });
      dither(c, 0, 250, w, h - 250, (x, y) => {
        const d = y - top(x);
        return d < 0 ? null : clamp(0.34 + add + (d < 3 ? 0.26 * Math.exp(-Math.abs(x - MX) / 380) : 0) - d / 130 + (wyrmNoise(x * 0.05, y * 0.11 + seed) - 0.5) * 0.26, 0, 1);
      }, cols);
      for (const [k, x, , hh] of put) {
        if (r() < 0.34) graveCandles.push([snap(x + (r() - 0.5) * 10), snap(line(x) + 5), r() * 9]);
        if (k !== 'crypt' && size > 20 && r() < 0.3) graveCrows.push([snap(x), line(x) + 5 - hh, r() * 9, r() < 0.5 ? 1 : -1]);
      }
    };
    const veil = (y0, a) => dither(c, 0, y0, w, 100, (x, y) => (1 - Math.abs(y - y0 - 50) / 50) * (1.15 + (wyrmNoise(x * 0.011, y * 0.04) - 0.5) * 1.1), bands([[0, '#5a6a8c', 0], [0.5, '#4e5e80', a * 0.5], [1, '#7484a4', a]], 6), true);
    terrace((x) => 312 + Math.sin(x * 0.006 + 1) * 13 + Math.sin(x * 0.021) * 4 - 26 * Math.exp(-(((x - 960) / 170) ** 2)) - 22 * Math.exp(-(((x - 180) / 190) ** 2)), GRAVE.haze, 0.1, 17, 17, 3);
    // Zypressen im Dunst
    for (const [x, hh] of [[60, 92], [92, 70], [250, 84], [352, 62], [806, 76], [900, 98], [934, 74], [1056, 90]]) {
      const b = 330, wd = perLine((y) => hh * 0.1 * Math.sin(clamp((b - y) / hh, 0, 1) ** 0.6 * Math.PI) + (wyrmHash(y >> 1, x) - 0.5) * 4);
      dither(c, x - 16, b - hh, 32, hh, (X, Y) => (Math.abs(X - x) > wd(Y) ? null : 0.12 + (Y - b + hh) / hh * 0.3 + ((MX - x) * (X - x) > 0 && Math.abs(X - x) > wd(Y) - 2.5 ? 0.24 : 0)), GRAVE.haze);
    }
    veil(276, 0.34);
    terrace((x) => 344 + Math.sin(x * 0.009 + 2.4) * 9 + Math.sin(x * 0.03) * 3 - 16 * Math.exp(-(((x - 60) / 130) ** 2)), GRAVE.far, 0.07, 27, 26, 7, (x) => Math.abs(x - tx) < 96);
    veil(312, 0.3);

    // Hügel mit dem Turm
    const knoll = perLine((x) => foot + 6 - 14 * Math.exp(-(((x - tx) / 150) ** 2)) + 10 * Math.min(1, Math.abs(x - tx) / 420) + (wyrmNoise(x * 0.05, 5) - 0.5) * 9);
    dither(c, 0, 330, w, h - 330, (x, y) => {
      const d = y - knoll(x);
      return d < 0 ? null : clamp(0.34 + (d < 3 ? 0.3 * Math.exp(-Math.abs(x - MX) / 420) : 0) - d / 170 + (wyrmNoise(x * 0.06, y * 0.14) - 0.5) * 0.3 - 0.16 * Math.exp(-(((x - tx - 90) / 70) ** 2)), 0, 1);
    }, GRAVE.far);
    belfry.draw(c, ax, ay, GRAVE.far);
    // Grünspan läuft unter dem Gesims die Mauer hinab, Seelenlicht liegt in der Glockenstube
    const P = (x, y, z) => belfry.pt(ax, ay, x, y, z), [gx, gy] = P(0, 0.62, 0);
    dither(c, gx - 74, gy - 70, 148, 130, (x, y) => 0.92 - Math.hypot((x - gx) / 72, (y - gy) / 62) + (wyrmNoise(x * 0.08, y * 0.08) - 0.5) * 0.16, GRAVE.ghost, true);
    belfryFront = makeLayer(228, 200, (f) => {
      belfry.draw(f, 112, 200, GRAVE.far, 0.04);
      dither(f, 112 + gx - ax - 74, 200 + gy - ay - 70, 148, 130, (x, y) => 0.8 - Math.hypot((x - 112 - gx + ax) / 72, (y - 200 - gy + ay) / 62) + (wyrmNoise(x * 0.08, y * 0.08) - 0.5) * 0.16, GRAVE.ghost, true);
    }).c;
    while (bells.length < BELFRY.steps) bells.push(bakeBell(bells.length));
    for (const [x, y, z, ww, hh] of [[0, -0.5, 0.7, 6, 22], [0.7, -0.5, 0, 6, 22]]) { const [X, Y] = P(x, y, z); graveWindows.push([snap(X), snap(Y) - 6, ww, hh, r() * 9]); }
    const [dx, dy] = P(-0.02, -1.5, 0.6); graveWindows.push([snap(dx), snap(dy), 14, 30, 4]);

    // Bruch am Fuß: herabgestürzte Quader, die Spitze des Helms mit dem Kreuz liegt im Gras
    const Q = mulberry32(37), STONE = ['#05060c', '#262e46', '#7e8aa6'];
    for (let i = 0; i < 46; i++) {
      const q = Q(), side = Q() < 0.62 ? -1 : 1, x = tx + side * (40 + q * q * 130), y = knoll(x) + 2 + Q() * 16, s = (3 + Q() * 8) * (1 - q * 0.4);
      hoardPoly(c, x, y, (Q() - 0.5) * 0.9, [[-s * 1.2, 0], [-s * 1.1, -s], [s * 1.1, -s * 1.1], [s * 1.3, 0]], STONE, 2);
    }
    const sx = tx - 142, sy = knoll(sx) + 10;
    hoardPoly(c, sx, sy, -0.16, [[52, -4], [50, -40], [30, -38], [-34, -10], [-36, -5], [32, 2]], ['#05060c', '#1c2238', '#7e8aa6']);
    for (let k = 0; k < 6; k++) litLine(c, [[sx + 40 - k * 12, sy - 40 + k * 5.6], [sx + 42 - k * 11, sy - 10 + k * 1.2]], 1, ['#05060c', '#0c1020', '#3a4462']);
    litLine(c, [[sx - 34, sy - 2], [sx - 62, sy + 4]], 2.4, GRAVE.iron); litLine(c, [[sx - 50, sy - 8], [sx - 46, sy + 12]], 2.4, GRAVE.iron);

    // vordere Reihe am Hang, vor dem Turm frei
    terrace((x) => 404 + Math.abs(x - tx) * 0.012 + Math.sin(x * 0.017) * 4, GRAVE.far, 0, 36, 40, 13, (x) => Math.abs(x - tx + 30) < 190);
    // Krähen auf dem Turm
    for (const [x, y, z] of [[-0.8, 1.62, 0.8], [-0.4, 1.62, 0.84], [0.84, 1.62, -0.5], [-0.84, 0.22, 0.86], [-0.5, 0.22, 0.86], [0.86, 0.22, 0.1], [0.86, 0.22, 0.5], [0.86, 0.22, -0.7], [-0.5, 2.2, 0.2], [0.78, -0.73, 0.4], [-0.6, -0.73, 0.78]]) { const [X, Y] = P(x, y, z); graveCrows.push([snap(X), snap(Y), r() * 9, r() < 0.5 ? 1 : -1]); }
    graveCrows.push([sx + 48, sy - 46, 2.3, -1], [sx + 10, sy - 26, 5.1, 1]);
    // der Glöckner hängt an seinem eigenen Seil
    const [rx, ry] = P(-0.36, 0.24, 0.86);
    ringer = { cv: hangPic('man', 74, -200, -60, 3, 0.62, { rope: '#5a6078', body: GRAVE.body, noose: '#8c90a4' }), x: snap(rx), y: snap(ry), s: 1.4, k: 0.5 };
    dither(c, 0, 360, w, GROUND_Y - 360, (x, y) => 1 - Math.abs(y - 420) / 60 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.8, bands([[0, '#5a688a', 0], [0.5, '#5a688a', 0.12], [1, '#7c8cac', 0.3]], 6), true);
  }

  // Die Glocke schwingt; bei jedem Schlag treiben Funken aus Seelenlicht hinaus und der Schwarm stiebt auseinander
  function graveyardFarFx(c, t, ox, oy) {
    const [ax, ay] = BELFRY_AT, X = ox + ax, Y = oy + ay, [sw, ring] = bellPhase(t);
    for (const [x, y, s] of graveCandles) {      // Grablichter
      const f = flick(t, s) > 0.86, px = ox + x;
      if (px < -10 || px > VIEW_W + 10) continue;
      box(c, px, oy + y - 6, 2, 6, '#5a1a1c'); box(c, px, oy + y - (f ? 10 : 8), 2, f ? 4 : 2, '#ff8a4a');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f ? 0.2 : 0.13; pixEllipse(c, px + 1, oy + y - 6, 5, 5, '#e0502a'); c.restore();
    }
    for (const [x, y, ww, hh, s] of graveWindows) {
      const p = Math.round((0.5 + 0.5 * Math.sin(t * 0.8 + s)) * 5) / 5;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.06 + p * 0.1; pixEllipse(c, ox + x, oy + y, ww * 1.6, hh * 0.8, '#46c8ac'); c.globalAlpha = 0.12 + p * 0.26; box(c, ox + x - ww / 2, oy + y - hh / 2, ww, hh, '#5ad8b8');
      c.restore();
    }
    // Glocke samt Klöppel, davor die Bruchkante
    const n = clamp(Math.round((sw + 1) / 2 * (BELFRY.steps - 1)), 0, BELFRY.steps - 1), [px, py] = belfry.pt(X, Y, ...BELFRY.pivot);
    const lag = BELFRY.swing * Math.sin(t * BELFRY.pace - 0.5) * 1.25 + BELFRY.roll, long = 92 * BELFRY.bell, cx = px - Math.sin(lag) * long, cy = py + Math.cos(lag) * long;
    box(c, snap(cx) - 1, snap(cy) - 18, 3, 18, '#14100e'); pixEllipse(c, snap(cx), snap(cy), 6, 6, '#0a0808'); pixEllipse(c, snap(cx) - 1, snap(cy) - 1, 3, 3, '#6a5836');
    if (bells[n]) c.drawImage(bells[n], snap(px) - 68, snap(py) - 12, 136, 128);
    if (belfryFront) c.drawImage(belfryFront, X - 112, Y - 200, 228, 200);
    if (ringer) sway(c, ringer, ox + ringer.x, oy + ringer.y, t * 1.24, 4);
    const by = py + 44;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const k of [1, 0.8, 0.6, 0.4]) { c.globalAlpha = 0.012 + Math.round(ring * 6) / 6 * 0.028; pixEllipse(c, snap(px), snap(by), 84 * k, 60 * k, '#46c8ac'); }
    if (ring > 0) {      // nur ein Hauch aus Funken: Warnkreise im Kampf müssen anders aussehen
      const q = 1 - ring, R = 70 + q * 260;
      c.globalAlpha = Math.round((1 - q) * 6) / 6 * 0.3;
      for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + wyrmHash(i, 3) * 0.12, y = by + Math.sin(a) * R * 0.5; if (y < oy + 392) box(c, px + Math.cos(a) * R * (0.94 + wyrmHash(i, 5) * 0.12), y, 2, 2, '#7ae8cc'); }
    }
    c.restore();
    for (const [x, y, s, dir] of graveCrows) if (ox + x > -20 && ox + x < VIEW_W + 20) crowSit(c, ox + x, oy + y, t, s, dir, ring);
    // der Schwarm um den Turm: zwei gegenläufige Ringe, der hintere kleiner und blasser
    for (let i = 0; i < 44; i++) {
      const back = i % 3 === 0, a = (t * (0.32 + (i % 7) * 0.035) + i * 2.399) * (i % 2 ? 1 : -1), wide = 96 + (i * 37) % 130 + ring * 46;
      const x = px + Math.cos(a) * wide, y = by - 20 - ((i * 53) % 96) + Math.sin(a) * 26 + Math.sin(t * 1.7 + i) * 5, dir = -Math.sin(a) * (i % 2 ? 1 : -1) > 0 ? 1 : -1;
      if (y < oy + 6 || (!back && Math.abs(x - px) < 74 && y > py - 20)) continue;      // die Glocke bleibt frei
      if (back) wing(c, x, y, Math.floor(t * 7 + i) % 2, 2, '#161c30'); else crowFly(c, x, y, t, i * 0.37, dir, '#070912');
    }
  }

  /* ---- Mittelebene: Mausoleen und Engel rahmen das Bild, in der Mitte bleiben die Gräber niedrig ---- */
  let graveDoors = [], graveHands = [], midCandles = [], midCrows = [];
  function graveyardMid(c, w, h) {
    const r = mulberry32(239), base = GROUND_Y - 6, MX = 640, C = 720, N = GRAVE.near;
    graveDoors = []; graveHands = []; midCandles = []; midCrows = [];
    const earth = perLine((x) => base - 5 - 20 * Math.min(1, Math.max(0, Math.abs(x - C) - 210) / 300) - wyrmNoise(x * 0.03, 61) * 9 - wyrmHash(x >> 1, 2) * 2);
    // Mausoleen: das Tor von innen aufgedrückt, der Flügel liegt davor
    for (const [x, tw, hh, s, tilt] of [[150, 190, 196, 5, -0.03], [1262, 206, 212, 11, 0.035]]) {
      tomb(c, 'crypt', x, base + 2, tw, hh, s, N, MX, { tilt, scale: 1.7, rim: 0.4 });
      const g = tw * 0.135;
      dither(c, x - g, base - hh * 0.42, g * 2, hh * 0.42, (X, Y) => { const a = roundArch(X - x, base - Y, g - 2, -9, hh * 0.27); return a < 1 ? null : clamp(0.95 - (base - Y) / (hh * 0.5) + (wyrmNoise(X * 0.1, Y * 0.08) - 0.5) * 0.3, 0, 1); }, GRAVE.ghost, true);
      const dir = x < C ? 1 : -1;
      hoardPoly(c, x + dir * g * 2.3, base + 2, dir * 0.32, [[-g, 0], [-g, -hh * 0.36], [-g * 0.4, -hh * 0.44], [g * 0.5, -hh * 0.45], [g, -hh * 0.36], [g, 0]], ['#04050a', '#1f2538', '#7c88a2']);
      const ddx = x + dir * g * 2.3 + dir * hh * 0.07;
      box(c, ddx - 2, base - hh * 0.32, 4, 30, '#0a0c16'); box(c, ddx - 10, base - hh * 0.27, 20, 4, '#0a0c16');
      // Risse und Efeu
      for (let i = 0; i < 26; i++) { const X = x + (r() - 0.5) * tw * 0.94, y0 = base - hh * (0.56 + r() * 0.06), L = 12 + r() * r() * 90; for (let k = 0; k < L; k += 2) box(c, X + snap(Math.sin(k * 0.1 + i) * 3), y0 + k, k % 8 < 4 ? 4 : 2, 2, k % 10 < 3 ? '#3a4a52' : '#0e141c'); }
      graveDoors.push([x, base - hh * 0.16, g, hh * 0.34, r() * 9]);
      for (const q of [-0.42, 0.2, 0.36]) midCrows.push([snap(x + q * tw), base - hh * 0.64 - (1 - Math.abs(q) / 0.54) * hh * 0.36, r() * 9, r() < 0.5 ? 1 : -1]);
    }
    // Engel auf hohen Sockeln
    for (const x of [378, 1052]) angel.draw(c, x, snap(base - ANGEL.foot * ANGEL.s + 4), N);
    midCrows.push([1036, base - ANGEL.s * 3.42, 3.3, -1]);
    // tote Bäume an den Rändern
    const T = timber(0, 0, w + 2, h), R = mulberry32(77);
    for (const [x, s, k] of [[22, 1, 1], [1382, -1, 1.1], [520, -1, 0.42], [948, 1, 0.4]]) {
      T.path([[x - s * 4, base + 8, 15 * k], [x, base - 70 * k, 10.5 * k], [x + s * 16 * k, base - 150 * k, 8 * k], [x + s * 10 * k, base - 210 * k, 5.6 * k]], { seed: x, rough: 0.24 });
      for (const [q, a, l, d] of [[70, -0.7, 74, 2], [130, -2.3, 60, 2], [160, -0.5, 84, 3], [208, -1.9, 62, 3], [208, -1.1, 70, 3]]) T.twig(R, x + s * (q > 100 ? 12 : 3) * k, base - q * k, s > 0 ? a : -Math.PI - a, l * k, 5 * k, d, x + q);
    }
    T.paint(c, N, { moon: [MX, 120], reach: 620, fill: 0.34, rim: 0.75 });
    // Gräber: außen hoch, in der Mitte niedrig
    const put = [];
    for (let x = 262; x < 1170; x += 24 + r() * 40) {
      const far = clamp((Math.abs(x - C) - 90) / 260, 0, 1), hh = 22 + far * 34 + r() * 14;
      if (Math.abs(x - 378) < 46 || Math.abs(x - 1052) < 46) continue;
      put.push([r() < 0.36 ? 'cross' : r() < 0.12 && far > 0.5 ? 'obelisk' : 'slab', x, hh]);
    }
    for (const [k, x, hh] of put) {
      const tw = k === 'cross' ? hh * 0.6 : k === 'obelisk' ? hh * 0.5 : 18 + r() * 12;
      tomb(c, k, x, base + 1, tw, k === 'obelisk' ? hh * 1.8 : hh, (x | 0) % 23 + 1, N, MX, { tilt: (r() - 0.5) * 0.34, scale: 1.1, rim: 0.42 });
      if (r() < 0.2) midCrows.push([snap(x), base - hh * (k === 'obelisk' ? 1.8 : 1), r() * 9, r() < 0.5 ? 1 : -1]);
    }
    dither(c, 0, base - 60, w, h - base + 60, (x, y) => { const d = y - earth(x); return d < 0 ? null : clamp((d < 3 ? 0.6 : 0.36 - d * 0.008) * (0.62 + 0.5 * Math.exp(-Math.abs(x - MX) / 340)) + (wyrmNoise(x * 0.09, y * 0.2) - 0.5) * 0.3, 0, 1); }, GRAVE.earth);
    // offene Gräber: Erdwall, Grube, der Sarg hochgekippt, der Deckel daneben
    for (const [x, dir] of [[568, 1], [862, -1], [286, 1], [1154, -1]]) {
      dither(c, x - 44, base - 26, 88, 34, (X, Y) => { const q = Math.abs(X - x + dir * 8) / 40, top = base - 2 - 17 * Math.max(0, 1 - q * q) + (wyrmNoise(X * 0.16, x) - 0.5) * 6; return q > 1 || Y < top ? null : clamp((Y - top < 3 ? 0.78 : 0.42 - (Y - top) * 0.012) + (wyrmHash(X >> 2, Y >> 2) - 0.5) * 0.24, 0, 1); }, GRAVE.earth);
      hoardPoly(c, x + dir * 26, base + 2, dir * 0.42, [[-9, 0], [-13, -34], [-8, -46], [8, -46], [13, -34], [9, 0]], GRAVE.wood);
      hoardPoly(c, x + dir * 26, base + 1, dir * 0.42, [[-5, -3], [-9, -33], [-5, -42], [5, -42], [9, -33], [5, -3]], ['#030307', '#07070d', '#14131c'], 1);
      litLine(c, [[x - dir * 30, base], [x - dir * 40, base - 42]], 2.4, GRAVE.wood); hoardPoly(c, x - dir * 40, base - 40, -dir * 0.24, [[-5, 0], [-6, -13], [0, -17], [6, -13], [5, 0]], GRAVE.iron, 2);      // Schaufel
      graveHands.push([x - dir * 4, base - 10, dir, r() * 9]);
    }
    // Eisenzaun mit Lücken, einzelne Felder hängen schief
    for (let x = 440, i = 0; x < 1010; x += 11, i++) {
      if (Math.abs(x - C) < 84 || wyrmHash(i >> 2, 9) < 0.3) continue;
      const lean = (wyrmHash(i >> 2, 4) - 0.5) * 9, hh = 27 + (i % 4 === 0 ? 6 : 0);
      litLine(c, [[x, base], [x + lean, base - hh]], i % 4 ? 1.6 : 2.6, GRAVE.iron); box(c, x + lean - 1, base - hh - 5, 3, 5, '#5e687e');
      for (const v of [9, 22]) litLine(c, [[x + lean * v / hh, base - v], [x + 11 + lean * v / hh, base - v]], 1.2, GRAVE.iron);
    }
    // Grablichter in Gruppen, Schädel, Gebein
    for (const [x, n] of [[470, 4], [650, 3], [792, 3], [920, 5], [346, 5], [1090, 4], [100, 3], [1206, 4]]) for (let i = 0; i < n; i++) midCandles.push([snap(x + i * 8 + r() * 4), snap(earth(x + i * 8) + 5), 6 + ((r() * 4) | 0) * 2, r() * 9]);
    for (const [x, hh, , s] of midCandles) { box(c, x - 2, hh - 1, 6, 2, '#0a0a12'); }
    for (const x of [612, 834, 230, 1178, 990]) skull(c, x, base - 3, '#6c7284', '#b4bccc');
    dither(c, 0, base - 60, w, h - base + 60, (x, y) => Math.abs(y - base + 10) / 46 + (wyrmNoise(x * 0.013, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#7484a6', 0.24], [0.5, '#66769a', 0.11], [1, '#5a6a8c', 0]], 5), true);
  }
  // Hände tasten aus den Gräbern, in den Mausoleen pulst Seelenlicht, Kerzen flackern, Krähen schauen sich um
  function graveyardMidFx(c, t, ox, oy) {
    const [, ring] = bellPhase(t);
    for (const [x, y, hw, hh, s] of graveDoors) {
      const X = ox + x;
      if (X < -120 || X > VIEW_W + 120) continue;
      const p = Math.round((0.5 + 0.5 * Math.sin(t * 0.9 + s)) * 6) / 6;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [k, a] of [[1.5, 0.03], [1.15, 0.04], [0.8, 0.07]]) { c.globalAlpha = a * (0.5 + p); pixEllipse(c, X, oy + y + 16, hw * k, hh * 0.62 * k, '#5ad8b8'); }
      c.restore();
      const q = (t * 0.07 + s) % 1;            // eine Gestalt tritt bis an die Schwelle und verlischt
      if (q < 0.4) {
        c.save(); c.globalAlpha = Math.round(Math.sin(q / 0.4 * Math.PI) * 5) / 5 * 0.8;
        const Y = oy + y + hh * 0.5 - 4;
        pixEllipse(c, X, Y - 38, 6, 8, '#04060a'); for (let k = 0; k < 36; k += 2) box(c, X - 5 - k * 0.14, Y - 32 + k, 10 + k * 0.28, 2, '#04060a');
        box(c, X - 4, Y - 40, 2, 2, '#a8ffe4'); box(c, X + 2, Y - 40, 2, 2, '#a8ffe4');
        c.restore();
      }
    }
    for (const [x, y, dir, s] of graveHands) {
      const X = ox + x, up = Math.sin(t * 0.6 + s * 2);
      if (up < -0.2 || X < -30 || X > VIEW_W + 30) continue;
      const hh = snap(Math.min(1, up + 0.2) * 20), g = Math.sin(t * 3 + s) > 0 ? 2 : 0, Y = oy + y;
      litLine(c, [[X, Y + 4], [X + dir * 2, Y - hh]], 3, GRAVE.bone);
      for (const [a, l] of [[-0.8, 7], [-0.25, 10], [0.25, 10], [0.75, 8]]) litLine(c, [[X + dir * 2, Y - hh], [X + dir * 2 + Math.sin(a) * l, Y - hh - Math.cos(a) * l + g]], 1.2, GRAVE.bone);
    }
    for (const [x, y, hh, s] of midCandles) {
      const X = ox + x, Y = oy + y, f = flick(t, s) > 0.86 ? 6 : 4;
      if (X < -10 || X > VIEW_W + 10) continue;
      box(c, X, Y - hh, 4, hh, '#7a2422'); box(c, X, Y - hh, 2, hh, '#c0483a'); box(c, X, Y - hh - f, 2, f, '#ffa050'); box(c, X, Y - hh - 2, 2, 2, '#fff0c0');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f > 4 ? 0.1 : 0.07; pixEllipse(c, X + 1, Y - hh - 2, 11, 9, '#ff6a2a'); pixEllipse(c, X + 1, Y - hh - 2, 6, 5, '#ff8a3a'); c.restore();
    }
    for (const [x, y, s, dir] of midCrows) if (ox + x > -20 && ox + x < VIEW_W + 20) crowSit(c, ox + x, oy + y, t, s, dir, ring, '#05060b', '#5a6684');
  }

  /* ---- Boden: gefrorene Erde zwischen eingesunkenen Grabplatten; in den Mulden steht Regenwasser und spiegelt (graveWet) ---- */
  const gravePool = (x, y, h) => wyrmNoise(x * 0.0074 + 71, y / h * 2.2 + 9) * 0.8 + wyrmNoise(x * 0.048, y * 0.12 + 33) * 0.2 - 0.66 - Math.max(0, 0.15 - y / h) * 1.5;      // > 0: Wasser
  // Grabplatten: [x, y, halbe Länge, halbe Tiefe, Schräge, Bild: 0 Kreuz, 1 Totenkopf, 2 Schrift]
  const GRAVE_SLABS = [[110, 21, 84, 13, 0.6, 0], [330, 38, 92, 17, -0.4, 1], [560, 22, 80, 13, 0.3, 2], [790, 40, 96, 18, 0.4, 0], [1010, 21, 82, 13, -0.5, 1], [1236, 39, 94, 17, 0.2, 2],
    [1450, 22, 82, 13, 0.4, 0], [1660, 38, 90, 17, -0.3, 1], [1850, 21, 78, 13, 0.3, 2]];
  const slabAt = (x, y) => {
    for (let i = 0; i < GRAVE_SLABS.length; i++) {
      const [X, Y, l, d, k] = GRAVE_SLABS[i], v = (y - Y) / d, u = (x - X - (y - Y) * k) / l;
      if (Math.abs(v) < 1.3 && Math.abs(u) < 1.06) return [i, u, v];
    }
    return null;
  };
  function graveWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (gravePool(x, y, h) > 0.012 && !slabAt(x, y) ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function graveyardGround(c, w, h) {
    const r = mulberry32(251), fade = (y) => 1 - 0.62 * Math.pow(y / h, 0.8);
    const EARTH = bands([[0, '#040409'], [0.28, '#0c0d17'], [0.52, '#1b1d2c'], [0.76, '#363a4e'], [1, '#747c94']], 10);
    const SLAB = bands([[0, '#05060c'], [0.28, '#151a29'], [0.54, '#303850'], [0.8, '#5e6a88'], [1, '#b0bcd4']], 11);
    const POOL = bands([[0, '#04060d'], [0.5, '#0d1628'], [0.85, '#2a3c60'], [1, '#a4b8dc']], 7);
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.74 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.7;
      const s = 0.4 + y / h, clod = wyrmNoise(x * 0.07 / s, y * 0.2 / s);
      return clamp((0.34 + (wyrmNoise(x * 0.02 / s, y * 0.07 / s) - 0.5) * 0.4 + (clod - wyrmNoise(x * 0.07 / s, (y + 3) * 0.2 / s)) * 0.7 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.05) * fade(y), 0, 1);
    }, EARTH);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = gravePool(x, y, h);
      if (p < 0) return p > -0.02 ? 0.02 : null;
      return gravePool(x, y - 4, h) < 0 ? 0.08 : clamp(0.42 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (gravePool(x, y + 3, h) < 0 ? 0.44 : 0), 0, 1) * (0.5 + 0.5 * fade(y));
    }, POOL);
    // Platten: hintere Kante im Mondlicht, vorn die Dicke des Steins, eingehauene Zeichen, Sprünge und Moos
    dither(c, 0, 0, w, h, (x, y) => {
      const q = slabAt(x, y);
      if (!q) return null;
      const [i, u, v] = q, [, , l, d, , kind] = GRAVE_SLABS[i], au = Math.abs(u), chip = (wyrmNoise(x * 0.12, y * 0.3 + i) - 0.5) * 0.12;
      if (v > 1) return au > 1 || v > 1 + 4 / d ? (v < 1 + 7 / d ? 0.01 : null) : 0.2 * fade(y);
      if (v < -1 || au > 1 + chip) return v > -1.12 || au < 1.03 ? 0.02 : null;
      const own = wyrmHash(i, 6), split = u - (own - 0.5) * 1.1 - v * 0.16 - (wyrmNoise(v * 3 + i, 4) - 0.5) * 0.3;
      if (Math.abs(split) < 0.014) return 0.02;
      if (own > 0.7 && split > 0.62 - v * 0.3) return null;      // eine Ecke fehlt
      let k = 0.62 + (split > 0 ? 0.05 : -0.05) + (wyrmNoise(x * 0.03, y * 0.1 + i * 3) - 0.5) * 0.2 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.04;
      if (v < -1 + 2.4 / d) k += 0.36; else if (au > 0.955 || v > 0.86) k += 0.12; else if (Math.abs(au - 0.9) < 0.012 || Math.abs(Math.abs(v) - 0.72) < 0.09) k -= 0.2;
      const cut = (a, b) => (kind === 0 ? (Math.abs(b) < 0.17 && a > -0.68 && a < 0.6) || (Math.abs(a + 0.26) < 0.075 && Math.abs(b) < 0.62)
        : kind === 1 ? (Math.hypot((a + 0.3) / 0.17, b / 0.52) < 1 && !(Math.hypot((a + 0.27) / 0.05, (Math.abs(b) - 0.24) / 0.14) < 1)) || (Math.abs(a + 0.09) < 0.05 && Math.abs(b) < 0.3) || (a > 0.12 && a < 0.7 && Math.abs(((b + 1) * 2.4) % 1 - 0.5) < 0.17 && Math.abs(b) < 0.5 && wyrmHash(Math.floor(a * 26), i) > 0.3)
          : a > -0.7 && a < 0.72 && Math.abs(b) < 0.58 && Math.abs(((b + 1) * 2.6) % 1 - 0.5) < 0.17 && wyrmHash(Math.floor(a * 24), Math.floor((b + 1) * 2.6) + i * 9) > 0.28);
      if (cut(u, v)) k -= 0.4; else if (cut(u, v - 2.4 / d)) k += 0.14;
      const moss = wyrmNoise(x * 0.07 + 40, y * 0.2 + i);
      return clamp((k - Math.max(0, moss - 0.64) * 0.8) * fade(y) * 1.1, 0, 1);
    }, SLAB);
    // Kiesel, bereiftes Gras in Büscheln
    for (let i = 0; i < 70; i++) {
      const x = snap(r() * w), y = snap(5 + r() * (h - 14)), s = y > 36 ? 2 : 0;
      if (gravePool(x, y, h) > -0.01 || slabAt(x, y)) continue;
      box(c, x, y + 2, 6 + s, 2, '#040409'); box(c, x, y, 4 + s, 2 + (i % 3 ? 0 : 2), y > 36 ? '#252a3c' : '#3c435a'); box(c, x, y, 2 + s, 2, y > 36 ? '#3a4158' : '#707c98');
    }
    for (let i = 0; i < 40; i++) {
      const x0 = r() * w, y0 = 5 + r() * r() * 56, n = 4 + ((r() * 5) | 0);
      if (gravePool(x0, y0, h) > 0.03) continue;
      if (slabAt(x0, y0)) continue;
      for (let k = 0; k < n; k++) { const x = snap(x0 + (k - n / 2) * 3), hh = 4 + ((r() * 4) | 0) * 2, lean = k < n / 2 ? -2 : 2; box(c, x, y0 - hh * 0.5, 2, hh * 0.5 + 2, '#111a22'); box(c, x + (hh > 6 ? lean : 0), y0 - hh, 2, hh * 0.5 + 1, k % 3 ? '#2b3b48' : '#7d95a4'); }
    }
    // schwarze Federn, Gebein, Totenköpfe
    for (let i = 0; i < 16; i++) { const x = snap(r() * w), y = snap(8 + r() * 46), d = i % 2 ? 2 : -2; box(c, x, y, 6, 2, '#05060c'); box(c, x + d, y - 2, 6, 2, '#0b0e1a'); box(c, x + d * 2, y - 2, 2, 2, '#4a5878'); }
    bones(c, r, w, 9, '#666c80');
    for (let i = 0; i < 7; i++) { const x = (i + 0.2 + r() * 0.6) * w / 7, y = 12 + r() * 16; box(c, x - 6, y + 5, 16, 2, '#05060c'); skull(c, x, y, '#6c7286', '#b8c0d2'); }
  }

  /* Vordergrund: Erdhügel im Dunkel, nur der Kamm im Mondlicht. Dazwischen im Wechsel Grabsteine, ein offener Sarg, eine Krähe auf
     dem Kreuz, die abgebrochene Schwinge eines Engels und Zaun mit Dornenranken; alles bleibt unter den Füßen (FRONT_TOP) */
  const BIG_CROW = [[-34, 8], [-20, 0], [-14, -12], [-2, -22], [8, -26], [12, -34], [20, -37], [27, -33], [40, -29], [27, -26], [24, -18], [16, -6], [4, 2], [-14, 5]];
  function graveyardFront(c) {
    const r = mulberry32(263), base = VIEW_H + 6, N = 10;
    const HEAP = bands([[0, '#020205'], [0.4, '#080a13'], [0.75, '#1a2034'], [1, '#5c6a8c']], 9), STONE = bands([[0, '#030307'], [0.3, '#0a0d18'], [0.6, '#191f32'], [0.85, '#363f5a'], [1, '#7886a6']], 10);
    const WOOD_N = ['#030306', '#14121a', '#52485a'], IRON_N = ['#030306', '#10131e', '#5a6680'], BONE = ['#030306', '#22242e', '#8c92a4'], CROW = ['#030306', '#07080f', '#3e4a68'];
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0:                                                                                     // zwei schiefe Grabsteine
          tomb(c, 'slab', fx - 26, base, 58, 74, 4, STONE, fx + 999, { tilt: -0.13, scale: 1.8, rim: 0.5 });
          tomb(c, 'slab', fx + 44, base, 46, 52, 3, STONE, fx + 999, { tilt: 0.2, scale: 1.8, rim: 0.5 });
          break;
        case 1: {                                                                                   // offener Sarg, eine Hand auf dem Rand
          hoardPoly(c, fx + 6, VIEW_H - 16, -0.12, [[-66, 26], [-72, -4], [-52, -22], [48, -26], [70, -10], [66, 26]], WOOD_N, 3);
          hoardPoly(c, fx + 6, VIEW_H - 16, -0.12, [[-58, 2], [-46, -14], [44, -18], [60, -6], [56, 4]], ['#030306', '#040409', '#0c0d16'], 2);
          litLine(c, [[fx - 8, VIEW_H - 24], [fx - 16, VIEW_H - 48]], 5, BONE);
          for (const [a, b, d, e] of [[-26, -56, -32, -46], [-20, -60, -26, -68], [-13, -60, -12, -71], [-8, -56, -1, -64]]) litLine(c, [[fx - 16, VIEW_H - 48], [fx + a, VIEW_H + b], [fx + d, VIEW_H + e]], 2.4, BONE);
          break;
        }
        case 2:                                                                                     // Krähe auf einem umgesunkenen Kreuz
          tomb(c, 'cross', fx - 4, base, 60, 60, 2, STONE, fx + 999, { tilt: 0.34, scale: 2, rim: 0.5 });
          hoardPoly(c, fx + 34, VIEW_H - 41, 0.05, BIG_CROW, CROW, 2); box(c, fx + 52, VIEW_H - 74, 4, 4, '#8affd8');
          for (const d of [2, 10]) litLine(c, [[fx + 32 + d, VIEW_H - 42], [fx + 30 + d, VIEW_H - 30]], 2, CROW);
          break;
        case 3:                                                                                     // Schwinge eines Engels, Feder für Feder
          for (let k = 8; k >= 0; k--) { const a = -0.42 - k * 0.13, L = 88 - k * 5, X = fx - 44 + k * 3, Y = VIEW_H + 4 - k * 2; hoardPoly(c, X, Y, a, [[0, -6], [L * 0.7, -7], [L, 0], [L * 0.7, 6], [0, 6]], ['#030307', k % 2 ? '#151a2a' : '#1b2134', '#6a789a'], 2); }
          break;
        default:                                                                                    // Zaunfeld mit Dornenranke
          for (let k = 0; k < 6; k++) { const X = fx - 40 + k * 17, hh = 60 + (k % 2) * 8, l = (k - 3) * 2; litLine(c, [[X, base], [X + l, VIEW_H - hh + 10]], 4, IRON_N); hoardPoly(c, X + l, VIEW_H - hh + 10, 0, [[-5, 0], [0, -11], [5, 0]], IRON_N, 2); }
          litLine(c, [[fx - 50, VIEW_H - 34], [fx + 56, VIEW_H - 38]], 3.4, IRON_N);
          for (let k = 0; k < 22; k++) { const X = fx - 54 + k * 5.4, Y = VIEW_H - 32 + Math.sin(k * 0.75) * 13; litLine(c, [[X, Y], [X + 5.4, VIEW_H - 32 + Math.sin((k + 1) * 0.75) * 13]], 2.4, ['#030306', '#171420', '#4a4258']); if (k % 3 === 0) litLine(c, [[X, Y], [X + 3, Y - 8]], 1.2, ['#030306', '#171420', '#6a6078']); }
      }
      for (const [dx, hw, hh, s] of [[10, 122 + r() * 26, 30 + r() * 12, 0], [168, 98, 20, 3]]) {      // Erdhügel davor
        const cx = x + dx, top = perLine((X) => base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 1.1 - (wyrmNoise(X * 0.05, i * 7 + s) - 0.2) * 12 - wyrmHash(X >> 2, i + s) * 3);
        dither(c, cx - hw, VIEW_H - 70, hw * 2, 76, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.84 : 0.34 - d * 0.009 + (wyrmNoise(X * 0.09, Y * 0.16) - 0.5) * 0.3) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
        for (let X = cx - hw * 0.8; X < cx + hw * 0.8; X += 7 + r() * 16) for (let k = -2; k <= 2; k++) { const L = 8 + r() * 12, y0 = top(snap(X)) + 3; litLine(c, [[X + k * 2, y0], [X + k * 4, Math.max(FRONT_TOP + 4, y0 - L)]], 1, ['#030306', '#121826', k ? '#2c384e' : '#7486a4']); }
      }
    }
  }

  /* Totenleuchte: steinerner Pfeiler mit Lichthäuschen, darin brennt eine Seelenflamme. Der Stein ist gebacken (relief, lightPic),
     die Flamme entsteht je Bild neu (graveyardLight). Fuß = (32, 164) */
  function lanternDist(x, y, z) {
    const ax = Math.abs(x), az = Math.abs(z), q = Math.max(ax, az, (ax + az) * 0.72);
    let d = Math.min(slab(x, y + 1.94, z, 0.5, 0.08, 0.5), slab(x, y + 1.78, z, 0.39, 0.09, 0.39), slab(x, y + 1.6, z, 0.3, 0.1, 0.3));
    d = Math.min(d, Math.max(q - 0.17 - 0.03 * Math.cos(clamp((y + 1.5) / 2.1, 0, 1) * Math.PI), y - 0.62, -1.6 - y));                 // achteckiger Schaft
    for (const [v, b] of [[-0.42, 0.24], [0.62, 0.27], [0.74, 0.36]]) d = Math.min(d, Math.max(q - b, Math.abs(y - v) - 0.055));      // Ringe, Kapitell
    let house = Math.max(slab(x, y - 1.09, z, 0.33, 0.33, 0.33), -slab(x, y - 1.1, z, 0.25, 0.3, 0.25), -Math.min(lancet(x, y, 0.2, 0.84, 1.1), lancet(z, y, 0.2, 0.84, 1.1)));
    house = Math.min(house, slab(x, y - 1.42, z, 0.41, 0.045, 0.41), Math.max((Math.max(ax, az) - 0.4 + (y - 1.46) * 0.78) * 0.78, 1.46 - y, y - 1.96));
    for (const s of [-1, 1]) house = Math.min(house, wyrmBone(x - s * 0.36, y - 1.46, z - 0.36, 0.05, 0, 0.17, 0, 0.012));                // Fialen
    return Math.min(d, house, slab(x, y - 2.02, z, 0.032, 0.16, 0.032), slab(x, y - 2.06, z, 0.1, 0.03, 0.032)) * 0.92;
  }
  let graveLamps = null;
  const graveLampPic = (i) => (graveLamps || (graveLamps = [0, 1].map((n) => bowlPic(makeLayer(64, 168, (c) => {
    const X = 32, Y = 164;
    relief({
      dist: lanternDist, axes: reliefAxes({ yaw: n ? 0.36 : -0.3, pitch: 0.05, roll: 0 }), s: 40, box: { x: -28, y: -90, w: 28, h: 86 }, key: [-0.62, 0.42, 0.55], fill: [0.8, 0.3, 0.5], fillK: 0.24,
      tint([x, y, z]) {
        const u = x + z * 0.6, joint = Math.abs(((y + 3.02) % 0.46) - 0.23) > 0.215 && y < 0.6 ? 0.45 : 1, crack = Math.abs(u * 0.7 - (wyrmNoise(y * 5 + n * 7, 2) - 0.5) * 0.5) < 0.014 && y < 0.3 ? 0.3 : 1;
        const run = Math.max(0, wyrmNoise(u * 9 + n * 5, y * 1.3) - 0.55) * 1.4;
        return (y > 1.47 && y < 1.95 ? 0.62 + 0.35 * (Math.floor(y * 14) % 2) : 0.8 + 0.4 * wyrmNoise(u * 10, y * 10)) * joint * crack - run * 0.5;
      },
    }).draw(c, X, Y - 80, bands([[0, '#06070d'], [0.26, '#141826'], [0.54, '#2a2e3e'], [0.8, '#50546a'], [1, '#a09cac']], 12));
    // Seelenlicht auf dem Stein ringsum
    dither(c, 0, Y - 170, 64, 110, (x, y) => 0.3 - Math.hypot((x - X) / 60, (y - Y + 122) / 66) * 0.5, GRAVE.ghost, true);
    dither(c, X - 10, Y - 142, 20, 32, (x, y) => { const e = -lancet(x - X, y * -1, 6.5, 112 - Y, 126 - Y); return e < 0 ? null : clamp(0.1 + (y - Y + 142) / 60 + (e < 1.6 ? -0.1 : 0), 0, 1); }, bands([[0, '#04090d'], [0.5, '#0b2a2e'], [1, '#1c5a56']], 6));
    // am Fuß Grablichter, eine Kette mit Totenkopf
    for (const [dx, hh] of n ? [[-20, 8], [-14, 5], [17, 7]] : [[13, 5], [19, 9]]) { box(c, X + dx, Y - 4 - hh, 5, hh + 3, '#5c1c20'); box(c, X + dx, Y - 4 - hh, 2, hh + 3, '#b04438'); box(c, X + dx + 1, Y - 8 - hh, 2, 4, '#ffa050'); }
    const s = n ? 1 : -1;
    for (let k = 0; k < 5; k++) { box(c, X + s * 11 - 1, Y - 104 + k * 5, 3, 3, '#7a869e'); box(c, X + s * 11, Y - 101 + k * 5, 2, 2, '#1c2234'); }
    skull(c, X + s * 11 - 1, Y - 76, '#7c8498', '#ccd4e2');
  }), 16, 82))))[i % 2];
  function graveyardLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 8) + i * 2) * 1.6);
    flame(c, 0, -113, 5, 20 * f, sway * 0.5, '#2aa890');
    flame(c, 0, -113, 3.6, 15 * f, sway * 0.5, '#7af0d0');
    flame(c, 0, -113, 2, 8 * f, sway * 0.3, '#f4fffb');
  }

  /* Totenglocke der Arena (gezeichnet aus js/render.js): Glockenstuhl mit Schindeldach, darin dieselbe Bronze wie im Turm.
     Nach dem ersten Schlag bricht Seelenlicht durch einen Sprung – der nächste zerbricht sie. Breite und Höhe wie bisher */
  const TOLL = { n: 9, max: 0.36, s: 32, hang: 95 };
  let tollPics = null;
  function bakeToll() {
    const frame = bowlPic(makeLayer(84, 126, (c) => {
      const X = 42, Y = 122, T = timber(0, 0, 84, 126), cols = bands([[0, '#08070b'], [0.28, '#231b1e'], [0.55, '#4c3c38'], [0.8, '#8a7060'], [1, '#d0b498']], 10);
      for (const k of [-1, 1]) {
        T.path([[X + k * 28, Y + 1, 4.8, 4], [X + k * 26, Y - 50, 4.2, 4], [X + k * 25, Y - 104, 4, 4]], { seed: 410 + k, rough: 0.18 });
        T.path([[X + k * 36, Y + 1, 3, 2], [X + k * 27, Y - 26, 2.6, 2]], { seed: 414 + k, rough: 0.18 });      // Strebe
        T.path([[X + k * 26, Y - 78, 2.4, 6], [X + k * 14, Y - 96, 2.4, 6]], { seed: 418 + k, rough: 0.14 });    // Kopfband
      }
      T.path([[X - 31, Y - 97, 4, 9], [X, Y - 98, 4.4, 9], [X + 31, Y - 97, 4, 9]], { seed: 421, rough: 0.16 });
      T.path([[X - 28, Y - 14, 2.6, 7], [X + 28, Y - 11, 2.6, 7]], { seed: 423, rough: 0.16 });
      T.paint(c, cols, { moon: [X - 160, Y - 190], reach: 460, fill: 0.5, rim: 0.7, bark: 0.8 });
      // Schindeldach mit First
      dither(c, 0, 0, 84, 30, (x, y) => {
        const v = (y - 3) / 21, u = Math.abs(x - X) / (12 + v * 27), row = Math.floor(v * 4), own = wyrmHash(Math.floor((x + row * 4) / 8), row + 3);
        if (v < 0 || v > 1 + own * 0.12 || u > 1 || own > 0.93 && v > 0.3) return null;
        return clamp(0.5 - (x - X) / 110 + (own - 0.5) * 0.34 - (v * 4 - row > 0.78 ? 0.3 : 0) + (v < 0.1 ? 0.3 : 0), 0, 1);
      }, bands([[0, '#07080f'], [0.35, '#1c2030'], [0.65, '#3e465c'], [1, '#98a4bc']], 9));
      for (const k of [-1, 1]) for (const v of [0, 4]) { box(c, X + k * 25 - 6, Y - 101 + v, 12, 2, '#8a7c70'); box(c, X + k * 25 - 6, Y - 99 + v, 12, 2, '#120f14'); }      // Taue
      skull(c, X - 1, Y - 13, '#7c8498', '#ccd4e2');
    }), 21, 61);
    const swing = [false, true].map((cracked) => Array.from({ length: TOLL.n }, (_, n) => bowlPic(makeLayer(64, 60, (c) => castBell((n / (TOLL.n - 1) * 2 - 1) * TOLL.max, TOLL.s, { x: -32, y: -8, w: 32, h: 27 }, cracked ? 1.7 : 0).draw(c, 32, 8, GRAVE.bell)), 16, 4)));
    return (tollPics = { frame, swing });
  }
  const tollPic = () => tollPics || bakeToll();
  // x, G = Fuß; o = Objekt (ringT: Nachschwingen, rings: Schläge); bare: nur die Form, für den Schatten
  function tollBell(c, x, G, o, t, bare) {
    const { frame, swing } = tollPic(), a = o.ringT > 0 ? Math.sin(o.ringT * 18) * o.ringT * 0.4 : bare ? 0 : Math.sin(t * 0.9 + o.x) * 0.02, n = clamp(Math.round((a / TOLL.max + 1) / 2 * (TOLL.n - 1)), 0, TOLL.n - 1);
    const put = (p, X, Y) => c.drawImage(p.cv, X - p.ax * 2, Y - p.ay * 2, p.cv.width * 2, p.cv.height * 2);
    put(frame, x, G);
    const lag = a * 1.3, cx = snap(x - Math.sin(lag) * 37), cy = snap(G - TOLL.hang + Math.cos(lag) * 37);
    box(c, cx - 2, cy - 4, 4, 6, '#0a0808'); box(c, cx - 2, cy, 4, 2, '#7a6238');
    put(swing[o.rings > 0 ? 1 : 0][n], x, G - TOLL.hang);
    if (bare) return;
    // aus dem Sprung fallen Seelenfunken
    if (o.rings > 0) for (let k = 0; k < 3; k++) { const q = (t * 0.7 + k / 3) % 1; if (q < 0.8) box(c, snap(cx + 8 + Math.sin(k * 2.4 + t) * 5), snap(cy - 2 + q * 34), 2, 2, q < 0.4 ? '#c0fff0' : '#46c8ac'); }
    // eine Krähe wacht auf dem First, bis die Glocke schlägt
    if (!o.rings) crowSit(c, x + (Math.floor(o.x) % 2 ? 6 : -6), G - 117, t, o.x * 0.13, Math.floor(o.x) % 2 ? 1 : -1, 0, '#07080f', '#5a6684');
    else if (o.ringT > 0) { const q = 1 - o.ringT / 0.9; crowFly(c, x + (Math.floor(o.x) % 2 ? 1 : -1) * q * 110, G - 126 - q * 90, t * 1.6, o.x, Math.floor(o.x) % 2 ? 1 : -1, '#07080f'); }
  }

  /* Steinsärge des Bosskampfs (gezeichnet aus js/bossart.js): Truhe mit Nischen, darin ein gekrönter Totenkopf zwischen Trauernden;
     auf dem Deckel liegt das Bild des Königs. Zugetreten liegt der Deckel auf, offen lehnt er daneben. Breite 82, Höhe 96 wie die
     Trefferzone (AZHUL.coffinW/H). Fuß der Truhe = (56, 118), Mitte des Deckels = (56, 40), Fuß des angelehnten = (34, 98) */
  const CRYPT = { s: 41, yaw: -0.2, pitch: -0.38 };
  function cryptDist(x, y, z) {
    const ax = Math.abs(x), front = Math.abs(z - 0.5) - 0.11;
    let d = slab(x, y - 0.09, z, 0.88, 1.0, 0.46);
    d = Math.max(d, -Math.max(lancet(x, y, 0.29, -0.62, 0.42), front), -Math.max(lancet(ax - 0.57, y, 0.17, -0.62, 0.36), front));
    d = Math.min(d, slab(x, y + 0.92, z, 0.98, 0.08, 0.56), slab(x, y + 0.79, z, 0.92, 0.06, 0.5), slab(x, y - 1.05, z, 0.96, 0.07, 0.54), slab(x, y - 0.93, z, 0.91, 0.05, 0.49));
    d = Math.max(d, -slab(x, y - 0.8, z, 0.8, 0.7, 0.33));
    // gekrönter Totenkopf über gekreuzten Knochen
    let e = wyrmJoin(wyrmBall(x, y - 0.16, z - 0.4, 0.19, 0.19, 0.14), wyrmBall(x, y + 0.04, z - 0.42, 0.12, 0.13, 0.11), 0.05);
    e = Math.max(e, -wyrmBall(ax - 0.08, y - 0.13, z - 0.56, 0.055, 0.06, 0.1));
    e = Math.min(e, slab(x, y - 0.33, z - 0.42, 0.17, 0.035, 0.08));
    for (const [k, h] of [[0, 0.17], [0.13, 0.13]]) e = Math.min(e, wyrmBone(ax - k, y - 0.35, z - 0.44, 0.035, k * 0.2, h, 0, 0.008));
    for (const s of [-1, 1]) e = Math.min(e, wyrmBone(x + 0.19 * s, y + 0.5, z - 0.44, 0.035, 0.38 * s, 0.26, 0, 0.035));
    // Trauernde in Kapuzen
    e = Math.min(e, wyrmBone(ax - 0.57, y + 0.5, z - 0.4, 0.13, 0, 0.5, 0, 0.07), wyrmBall(ax - 0.57, y - 0.13, z - 0.42, 0.08, 0.1, 0.09));
    return Math.min(d, e) * 0.88;
  }
  function cryptLidDist(x, y, z) {
    const az = Math.abs(z);
    let d = Math.min(slab(x, y, z, 1.02, 0.06, 0.58), slab(x, y - 0.08, z, 0.94, 0.04, 0.5));
    // der König: Kissen, Haupt mit Krone, gefaltete Hände, Gewand bis zu den Füßen
    let k = wyrmJoin(wyrmBall(x - 0.16, y - 0.2, z, 0.34, 0.2, 0.25), wyrmBone(x - 0.1, y - 0.18, az - 0.08, 0.14, -0.78, 0, 0, 0.09), 0.08);
    k = Math.min(k, slab(x - 0.68, y - 0.14, z, 0.17, 0.05, 0.26), wyrmBall(x - 0.63, y - 0.3, z, 0.15, 0.16, 0.14), wyrmBall(x + 0.72, y - 0.22, az - 0.09, 0.05, 0.11, 0.06));
    k = Math.min(k, Math.max(Math.abs(Math.hypot(y - 0.3, z) - 0.17) - 0.03, Math.abs(x - 0.76) - 0.05));
    for (let i = 0; i < 5; i++) { const a = -0.3 + i * 0.94; k = Math.min(k, wyrmBone(x - 0.8, y - 0.3 - Math.sin(a) * 0.17, z - Math.cos(a) * 0.17, 0.035, 0.17, Math.sin(a) * 0.03, Math.cos(a) * 0.03, 0.006)); }
    k = Math.min(k, wyrmBone(x - 0.36, y - 0.2, az - 0.24, 0.07, -0.26, 0.17, -0.2, 0.05), wyrmBone(x - 0.12, y - 0.4, z, 0.045, -0.66, -0.06, 0, 0.03), slab(x - 0.02, y - 0.39, z, 0.035, 0.035, 0.15));      // Arme, Schwert
    return Math.min(d, k) * 0.86;
  }
  let crypt = null;
  function bakeCrypt() {
    const STONE = bands([[0, '#06070d'], [0.2, '#1b1d2c'], [0.42, '#43475c'], [0.68, '#7f8499'], [1, '#d2d3de']], 12), SOUL = bands([[0, '#062a28'], [0.4, '#1f8a78'], [0.75, '#8affd8'], [1, '#f2fffb']], 6);
    const light = { key: [-0.5, 0.55, 0.85], fill: [0.8, 0.1, 0.5], fillK: 0.3, s: CRYPT.s };
    const worn = (u, v, seed) => {      // Flecken, Risse, Moos
      const crack = Math.abs(wyrmNoise(u * 2.4 + seed, v * 1.7 + 4) - 0.5) < 0.014 ? 0.35 : 1;
      return (0.92 + 0.26 * wyrmNoise(u * 9 + seed, v * 9)) * crack - Math.max(0, wyrmNoise(u * 4 + 30, v * 1.4 + seed) - 0.62) * 0.8;
    };
    const chest = reliefAxes({ yaw: CRYPT.yaw, pitch: CRYPT.pitch, roll: 0 }), inside = ([x, y, z]) => Math.abs(x) < 0.82 && Math.abs(z) < 0.345 && y < 1.09 && y > 0.05;
    const body = makeLayer(112, 124, (c) => {
      pixEllipse(c, 56, 118, 48, 5, '#05060b');
      relief({ ...light, dist: cryptDist, axes: chest, box: { x: -52, y: -56, w: 52, h: 54 }, tint: (p) => (inside(p) ? 0.2 : p[2] > 0.37 && p[2] < 0.42 && Math.abs(p[1]) < 0.75 ? 0.45 : 1) * worn(p[0] + p[2] * 0.6, p[1], 3) }).draw(c, 56, 72, STONE);
    });
    const soul = makeLayer(112, 124, (c) => relief({ ...light, dist: cryptDist, axes: chest, box: { x: -52, y: -56, w: 52, h: 24 }, tint: (p) => (inside(p) ? 0.7 + 1.5 * wyrmNoise(p[0] * 5, p[2] * 9 + p[1] * 4) : -1) }).draw(c, 56, 72, SOUL));
    const lid = makeLayer(112, 64, (c) => relief({ ...light, dist: cryptLidDist, axes: chest, box: { x: -52, y: -36, w: 52, h: 32 }, tint: (p) => worn(p[0], p[2] + p[1], 11) }).draw(c, 56, 40, STONE));
    const lean = makeLayer(76, 104, (c) => {
      pixEllipse(c, 36, 98, 22, 4, '#05060b');
      relief({ ...light, dist: (x, y, z) => cryptLidDist(y, z, -x), axes: reliefAxes({ yaw: 0.45, pitch: -0.1, roll: 0.13 }), box: { x: -36, y: -52, w: 36, h: 52 }, tint: (p) => worn(p[1], p[0] + p[2], 11) }).draw(c, 36, 54, STONE);
    });
    return (crypt = { body, soul, lid, lean });
  }
  const cryptPic = () => crypt || bakeCrypt();

  /* =========================================================
     PESTDORF – Zerbrochene Reiche: die vernagelte Pestkirche
     Man hat die Kranken in die Kirche getrieben und das Portal vernagelt. Drinnen brennt noch Licht, und aus Fenstern und Dach
     quellen die Ratten
     ========================================================= */
  // Kirche: Bezugspunkt über dem Fuß der ganzen Front, base = Schwelle im Formmaß. In der Arenamitte steht der Mond rechts neben dem Helm
  const KIRK = { x: 452, foot: 402, s: 67, base: -1.3, yaw: -0.5, pitch: 0.12, roll: 0, moon: [596, 164, 58] };
  const KIRK_AT = [KIRK.x, snap(KIRK.foot + KIRK.base * KIRK.s)];
  const BLIGHT_MOON = KIRK.moon[0] + 72;      // Mond aus Sicht der fernen Ebene, Kamera in der Mitte
  const PEST = {
    haze: bands([[0, '#12150d'], [0.4, '#252a17'], [0.75, '#454b26'], [1, '#7d8248']], 9),
    // Stein im fahlen Mondlicht; die oberste Stufe ist das Kerzenlicht hinter den Fenstern
    kirk: [...bands([[0, '#050604'], [0.18, '#10130c'], [0.4, '#282b1b'], [0.62, '#4c4e36'], [0.82, '#837f5a'], [1, '#d6cda2']], 14), [255, 176, 70, 1]],
    plaster: bands([[0, '#070705'], [0.24, '#191a11'], [0.5, '#363523'], [0.76, '#605b3c'], [1, '#a69c6a']], 11),
    wood: bands([[0, '#040403'], [0.24, '#0f0c08'], [0.5, '#241b11'], [0.75, '#4b3a23'], [1, '#a08756']], 11),
    roof: bands([[0, '#050504'], [0.28, '#12120d'], [0.56, '#25251a'], [0.82, '#484530'], [1, '#928a5e']], 11),
    red: bands([[0, '#2a0705'], [0.4, '#641009'], [0.75, '#a82416'], [1, '#e2482a']], 7),
    lamp: bands([[0, '#3a1604'], [0.4, '#a4520e'], [0.75, '#f09a30'], [1, '#ffe08a']], 7),
    shroud: bands([[0, '#0b0b08'], [0.3, '#2b2a1e'], [0.6, '#69644a'], [0.85, '#a89f78'], [1, '#ddd2a4']], 10),
    earth: bands([[0, '#050503'], [0.3, '#12110a'], [0.6, '#262314'], [0.85, '#453f24'], [1, '#7a7046']], 10),
    fire: bands([[0, '#7a3a08', 0], [0.3, '#7a3a08', 0.3], [0.7, '#c06a18', 0.44], [1, '#f0a840', 0.6]], 7),
    beam: ['#060503', '#2c2115', '#7a6238'], iron: ['#050504', '#24241c', '#7a765a'], bone: ['#090806', '#6a6448', '#c0b68a'], cloth: ['#0b0a07', '#565138', '#a89e74'],
  };

  /* ---- Kirche (relief) ---- x quer zur Front, z zum Betrachter: Treppengiebel mit Portal vorn, dahinter das Schiff mit aufgerissenem
     Dach, rechts der Turm mit schiefem Helm */
  const kirkGable = (ax) => 1.52 - Math.floor(ax / 0.21) * 0.25;
  const kirkHole = (y, z) => Math.hypot((z + 1.32) / 0.62, (y - 0.72) / 0.4) - 1 + (wyrmNoise(z * 6 + 4, y * 7) - 0.5) * 0.7;      // < 0: dort fehlt das Dach
  const kirkSide = (z) => { const u = ((z + 0.06) % 0.6 + 0.6) % 0.6 - 0.3; return u; };                                          // Lage im Joch der Längswand
  // Bretter vor dem Portal: [Höhe, Schräge, halbe Länge]
  const KIRK_PLANKS = [[-1.1, 0.1, 0.5], [-0.93, -0.17, 0.53], [-0.72, 0.06, 0.52], [-0.52, -0.1, 0.5], [-0.31, 0.2, 0.42]];
  const kirkLean = (y) => (y > 1.5 ? (y - 1.5) ** 2 * 0.1 : 0);
  const kirkTorn = (ang, y) => y > 1.72 && y < 2.4 && Math.abs(ang - 0.35) < 0.62 + (wyrmNoise(y * 8, 3) - 0.5) * 0.6;            // Loch im Helm
  function kirkDist(x, y, z) {
    const ax = Math.abs(x);
    let d = 9;
    if (z < 0.4 && x < 1.3) {
      let nave = slab(x, y + 0.56, z + 1.25, 0.86, 0.76, 1.25);
      if (x < -0.6 && y < 0.1 && y > -1) nave = Math.max(nave, -Math.max(lancet(kirkSide(z), y, 0.13, -0.86, -0.24), x + 0.77));      // Fenster der Längswand
      d = nave;
      const u = kirkSide(z + 0.3);
      if (z < 0.1 && z > -2.6) d = Math.min(d, Math.max(slab(x + 0.92, y + 0.66, u, 0.13, 0.66, 0.075), (-(x + 0.92) * 0.7 + y - 0.02) * 0.8));      // Strebepfeiler
      // Dach als Schale, Sparren tragen, was übrig ist
      const slope = 0.747 * ax + 0.665 * (y - 1.24);
      let roof = Math.max(slope, -slope - 0.07, 0.12 - y, Math.abs(z + 1.27) - 1.3);
      if (x < 0.12) roof = Math.max(roof, -kirkHole(y, z) * 0.3);
      const zz = z - Math.round(z / 0.24) * 0.24, q = clamp(((ax - 0.94) * -0.94 + (y - 0.14) * 1.04) / 1.965, 0, 1);
      const raft = Math.max(wyrmLen(ax - 0.94 + q * 0.94, y - 0.14 - q * 1.04, zz) - 0.034, Math.abs(z + 1.27) - 1.26);
      d = Math.min(d, roof, raft, Math.max(wyrmLen(x, y - 1.2, 0) - 0.05, Math.abs(z + 1.27) - 1.3));
    }
    // Front: Treppengiebel, oben bröckelnd
    let front = Math.max(Math.abs(z - 0.06) - 0.1, ax - 1.02, (y - kirkGable(ax) + (wyrmNoise(x * 7, 6) - 0.4) * 0.12) * 0.7, -1.3 - y);
    if (z > -0.05) {
      front = Math.max(front, -Math.max(lancet(x, y, 0.35, -1.4, -0.62), 0.05 - z), -Math.max(Math.hypot(x, y - 0.42) - 0.27, 0.08 - z));
      front = Math.max(front, -Math.max(lancet(ax - 0.68, y, 0.1, -0.7, -0.08), 0.08 - z), -Math.max(lancet(x, y, 0.07, 0.86, 1.08), 0.08 - z));
      const arch = lancet(x, y, 0.4, -1.4, -0.62);
      front = Math.min(front, Math.max(Math.abs(arch) - 0.045, Math.abs(z - 0.19) - 0.06), Math.max(Math.abs(Math.hypot(x, y - 0.42) - 0.3) - 0.035, Math.abs(z - 0.17) - 0.045));
      if (ax < 0.62 && y < 0) for (const [h, a, l] of KIRK_PLANKS) { const ca = Math.cos(a), sa = Math.sin(a), Y = y - h; front = Math.min(front, slab(x * ca + Y * sa, Y * ca - x * sa, z - 0.27, l, 0.062, 0.022)); }
      if (ax < 0.9) front = Math.min(front, slab(x, y + 1.27, z - 0.3, 0.62, 0.05, 0.22), slab(x, y + 1.19, z - 0.25, 0.5, 0.05, 0.15));      // Stufen
    }
    d = Math.min(d, front, slab(ax - 1.0, y + 0.62, z - 0.13, 0.1, 0.72, 0.14), slab(x, y + 0.02, z - 0.13, 1.03, 0.03, 0.08));
    // Turm
    const tx = x - 1.46, tz = z + 0.2, atx = Math.abs(tx), atz = Math.abs(tz), m = Math.max(atx, atz);
    if (x > 0.7) {
      let t = slab(tx, y - 0.05, tz, 0.41, 1.35, 0.41);
      if (y > 0.5) t = Math.max(t, -slab(tx, y - 0.98, tz, 0.31, 0.4, 0.31), -Math.min(lancet(tx, y, 0.2, 0.66, 1.0), lancet(tz, y, 0.2, 0.66, 1.0)));
      else if (y > -0.7) t = Math.max(t, -Math.max(lancet(tx, y, 0.07, -0.4, -0.1), 0.3 - tz), -Math.max(lancet(tz, y, 0.07, -0.4, -0.1), 0.3 + tx));
      t = Math.min(t, slab(tx, y - 1.42, tz, 0.49, 0.05, 0.49), slab(tx, y - 0.52, tz, 0.45, 0.035, 0.45), slab(tx, y + 0.56, tz, 0.45, 0.035, 0.45), slab(tx, y + 1.2, tz, 0.47, 0.1, 0.47));
      t = Math.min(t, slab(atx - 0.38, y + 0.5, atz - 0.38, 0.09, 0.82, 0.09));
      if (y > 1.38) {      // Helm: achteckig, vom Feuer verzogen, vorn aufgerissen
        const lx = tx - kirkLean(y), al = Math.abs(lx), oct = Math.max(al, atz, (al + atz) * 0.72), hw = 0.47 * (1 - (y - 1.46) / 1.62);
        let h = Math.max((oct - hw) * 0.92, 1.46 - y, y - 3.04);
        h = Math.max(h, -(oct - hw + 0.06) * 0.92);
        const ang = Math.atan2(lx, tz);
        if (kirkTorn(ang, y)) h = Math.max(h, 0.03);
        const k8 = Math.PI / 4, a8 = Math.abs(ang - Math.round(ang / k8) * k8);
        h = Math.min(h, Math.max(wyrmLen(Math.hypot(lx, tz) * Math.sin(a8), 0, Math.hypot(lx, tz) * Math.cos(a8) - hw * 0.98) - 0.026, 1.46 - y, y - 3.0) * 0.8);
        h = Math.min(h, slab(lx, y - 3.2, tz, 0.018, 0.2, 0.018), slab(lx, y - 3.24, tz, 0.1, 0.02, 0.02));      // Kreuz
        t = Math.min(t, h);
      }
      d = Math.min(d, t);
    }
    return d * 0.88;
  }
  const kirk = relief({
    dist: kirkDist, axes: reliefAxes(KIRK), s: KIRK.s, box: { x: -160, y: -236, w: 152, h: 174 }, key: [0.66, 0.46, 0.6], fill: [-0.82, 0.24, 0.5], fillK: 0.5,
    tint([x, y, z]) {
      const ax = Math.abs(x);
      if (x < 0.9) {
        // Kerzenlicht hinter den Scheiben, dazwischen Blei
        if (z < 0.1 && z > 0 && Math.hypot(x, y - 0.42) < 0.275) { const a = Math.atan2(x, y - 0.42), q = Math.hypot(x, y - 0.42); return q < 0.06 || Math.abs(((a / Math.PI * 4 + 8) % 1) - 0.5) > 0.36 || Math.abs(q - 0.17) < 0.02 ? 0.12 : wyrmHash(Math.floor(a / Math.PI * 4 + 8), q > 0.17 ? 1 : 2) > 0.72 ? 0.04 : 400; }
        if (z < 0.1 && z > 0 && lancet(ax - 0.68, y, 0.1, -0.7, -0.08) < 0.01) return Math.abs(((y * 6 + 9) % 1) - 0.5) > 0.36 ? 0.1 : wyrmNoise(y * 5, x * 9) > 0.62 ? 0.05 : 400;
        if (x < -0.74 && x > -0.8 && lancet(kirkSide(z), y, 0.13, -0.86, -0.24) < 0.01) { const n = Math.floor((z + 3.06) / 0.6); return Math.abs(kirkSide(z)) < 0.02 || Math.abs(((y * 5 + 9) % 1) - 0.5) > 0.4 ? 0.1 : n === 1 && y > -0.5 ? 0.05 : 400; }
        if (z > 0.02 && z < 0.14 && lancet(x, y, 0.35, -1.4, -0.62) < 0.01) return Math.abs(((x * 7 + 9) % 1) - 0.5) > 0.42 ? 0.05 : Math.abs(((x * 7 + 9) % 1) - 0.5) > 0.36 && y > -1.15 ? 400 : 0.42;      // Tor: Licht in den Fugen
        if (z > 0.24 && z < 0.3 && ax < 0.6 && y < -0.1 && y > -1.2) return 0.86 + (wyrmNoise(x * 5, y * 40) - 0.5) * 0.7;                                                   // Bretter
      }
      if (x > 0.9 && y > 1.47) {
        const row = Math.floor(y * 15), own = wyrmHash(Math.floor((x - z) * 9 + (row & 1) * 0.5), row);
        return (own > 0.88 ? 0.2 : 0.5 + own * 0.36) * (y * 15 - row < 0.22 ? 0.45 : 1);
      }
      if (x < 1.0 && z < -0.03 && y > 0.13) {
        const slope = 0.747 * ax + 0.665 * (y - 1.24);
        if (slope < -0.02) return Math.abs(slope) < 0.075 && kirkHole(y, z) > -0.4 ? 0.5 : 0.8;      // Sparren
        const row = Math.floor(y * 13), own = wyrmHash(Math.floor(z * 8 + (row & 1) * 0.5), row);
        return (own > 0.9 ? 0.2 : 0.62 + own * 0.5) * (y * 13 - row < 0.2 ? 0.4 : 1) * (1 - Math.max(0, wyrmNoise(z * 3, y * 4 + 5) - 0.55));
      }
      const side = x < -0.8 && z < -0.05, u = side ? z : x + z * 0.4;
      const st = masonry(u * 67 + 400, (4 - y) * 67, 15, 8, side ? 4 : 9, 0.42), run = Math.max(0, wyrmNoise(u * 10, y * 1.2 + 11) - 0.54) * 1.5 * clamp(0.6 - y * 0.5, 0, 1);
      return clamp(((0.24 + st * 1.62) - run) * (side ? 1 : 0.74), 0.05, 1.12);
    },
  });

  /* ---- Fachwerkhaus ---- o: x, foot, hw = halbe Breite, h1/h2 = Höhe der Geschosse, hr = Dach, lean = Neigung, s = Maß der Teile, seed,
     side = Traufseite vorn (Dachfläche sichtbar), door = Lage der Tür (null = keine), cross = Pestkreuz, lit = Licht in den Ritzen.
     part liefert je Punkt [Schicht, Helligkeit]: 0 Putz, 1 Holz, 2 Dach, 3 Licht, 4 rote Farbe */
  function plagueHouse(o) {
    const { x, foot, hw, h1, h2, hr, s = 1, seed, lean = 0, side = false, door = null, cross = false, lit = 0 } = o, jut = 8 * s, H = (a, b) => wyrmHash(a + seed * 17, b), beams = [];
    const add = (a, b, c, d, wd) => beams.push([a, b, c, d, wd * s, Math.hypot(c - a, d - b) || 1]);
    const n1 = Math.max(3, Math.round(hw * 2 / (32 * s))), up = hw + jut;
    add(-hw, 3 * s, hw, 3 * s, 3.4); add(-up, h1, up, h1, 4.4); add(-up, h1 + 9 * s, up, h1 + 9 * s, 2.4); add(-up, h2, up, h2, 3.6);
    for (let i = 0; i <= n1; i++) {
      const a = -hw + 3 * s + (hw * 2 - 6 * s) * i / n1, b = -up + 3 * s + (up * 2 - 6 * s) * i / n1;
      add(a, 0, a + (H(i, 1) - 0.5) * 3 * s, h1, 3); add(b, h1, b + (H(i, 2) - 0.5) * 3 * s, h2, 3);
      if (i < n1) {
        const w1 = (hw * 2 - 6 * s) / n1, w2 = (up * 2 - 6 * s) / n1;
        if (H(i, 3) < 0.45 && (door === null || Math.abs(a + w1 / 2 - door) > 24 * s)) add(a, 4 * s, a + w1, h1 * 0.62, 2.2);
        if (H(i, 4) < 0.4) { add(b, h1 + 8 * s, b + w2, h2, 2.2); if (H(i, 5) < 0.5) add(b + w2, h1 + 8 * s, b, h2, 2.2); }
      }
      add(a, h1 - 12 * s, a + (a < 0 ? -1 : 1) * jut, h1, 2.2);
    }
    if (!side) { add(0, h2, 0, h2 + hr, 2.6); add(-up * 0.52, h2 + hr * 0.4, up * 0.52, h2 + hr * 0.4, 2.6); add(-up * 0.6, h2, -up * 0.2, h2 + hr * 0.4, 2); add(up * 0.6, h2, up * 0.2, h2 + hr * 0.4, 2); }
    // Fenster [Mitte, unten, halbe Breite, Höhe, dunkel oder Licht]
    const wins = [];
    for (let i = 0; i < n1; i++) {
      const a = -hw + hw * 2 * (i + 0.5) / n1, b = -up + up * 2 * (i + 0.5) / n1;
      if (H(i, 7) < 0.6 && (door === null || Math.abs(a - door) > 27 * s)) wins.push([a, h1 * 0.36, 8.5 * s, 23 * s, H(i, 8) < lit]);
      if (H(i, 9) < 0.72) wins.push([b, h1 + (h2 - h1) * 0.34, 8 * s, 21 * s, H(i, 10) < lit]);
    }
    if (!side) wins.push([up * 0.17 * (H(1, 1) < 0.5 ? 1 : -1), h2 + hr * 0.47, 6 * s, 14 * s, H(3, 3) < lit]);
    const eave = up + 11 * s, sag = (u) => (side ? Math.sin(clamp((u / eave + 1) / 2, 0, 1) * Math.PI) * 7 * s : 0);
    const part = (X, Y) => {
      const v = foot - Y, u = X - x - lean * v, au = Math.abs(u);
      if (v < -4 || v > h2 + hr + 4) return null;
      const grime = 1 - 0.5 * Math.exp(-v / (24 * s));
      // Dach
      const q = (v - h2 + 8 * s + (side ? sag(u) : 0)) / (hr + 8 * s);
      const half = side ? eave - 26 * s * q : eave * (1 - q);
      if (q > 0 && q <= 1 && au < half) {
        if (side || half - au < 9 * s) {
          const row = Math.floor(v / (6 * s)), own = H(Math.floor((u + (row & 1) * 4 * s) / (9 * s)), row), hole = side ? wyrmNoise(u * 0.03 / s + seed, v * 0.045 / s) : 0;
          if (hole > 0.7) { const r = ((u / (12 * s)) % 1 + 1) % 1; return r < 0.26 ? [1, 0.6] : [2, 0.02]; }
          if (own > 0.93) return [2, 0.04];
          return [2, clamp((0.42 + (own - 0.5) * 0.3 - (v / (6 * s) - row < 0.26 ? 0.24 : 0) + (side ? q * 0.16 : 0) + (hole > 0.65 ? -0.2 : 0)), 0, 1)];
        }
      } else if (v > h2 || au > (v > h1 ? up : hw)) return null;
      // Tür mit Brettern
      if (door !== null && Math.abs(u - door) < 17 * s && v < 54 * s) {
        const du = (u - door) / s, dv = v / s, arms = Math.abs(dv - 34 - (wyrmNoise(du * 0.3, seed) - 0.5) * 3) < 3.6 && Math.abs(du) < 12.5, post = Math.abs(du - (wyrmNoise(dv * 0.14, seed + 2) - 0.5) * 2) < 3.4 && dv > 9 && dv < 49;
        if (Math.abs(du) > 14 || dv > 50) return [1, 0.62];
        for (const [h, a] of [[15, 0.16], [27, -0.2], [42, 0.09]]) { const e = dv - h - du * a; if (Math.abs(e) < 3.4) { if (cross && (arms || post)) return [4, 0.6 + e * 0.06]; return Math.abs(Math.abs(du) - 11) < 1.2 && Math.abs(e) < 1.2 ? [1, 0.05] : [1, 0.6 + e * 0.07 + (wyrmNoise(X * 0.12, Y * 0.5) - 0.5) * 0.24]; } if (e < -3.4 && e > -6) return [1, 0.06]; }
        if (cross && (arms || post)) return [4, 0.4 + (wyrmNoise(X * 0.2, Y * 0.2) - 0.5) * 0.5];
        if (cross && Math.abs(Math.abs(du) - 7 + H(2, du > 0 ? 1 : 2) * 3) < 1.1 && dv > 30 - H(4, du > 0 ? 1 : 2) * 16 && dv < 33) return [4, 0.3];
        const joint = Math.abs(((du + 28) % 7) - 3.5) > 2.8;
        return joint ? (lit > 0.3 && dv > 5 ? [3, 0.34] : [1, 0.02]) : [1, 0.28 + (wyrmNoise(X * 0.15, Y * 0.06) - 0.5) * 0.2];
      }
      // Fenster: vernagelt, in manchen brennt noch Licht
      for (const [a, b, wd, wh, on] of wins) {
        const e = u - a, f = v - b;
        if (Math.abs(e) > wd + 2.4 * s || f < -2.4 * s || f > wh + 2.4 * s) continue;
        for (const [h, k] of [[0.26, 0.2], [0.68, -0.16]]) { const g = (f - wh * h - e * k) / s; if (Math.abs(g) < 3) return [1, 0.64 + g * 0.08 + (wyrmNoise(X * 0.14, Y * 0.4) - 0.5) * 0.2]; if (g < -3 && g > -5) return [1, 0.05]; }
        if (Math.abs(e) > wd || f < 0 || f > wh) return [1, 0.46];
        if (Math.abs(e) < 1.2 * s) return [1, 0.1];
        return on ? [3, 0.85 - Math.abs(f / wh - 0.4) * 0.8] : [1, 0.01];
      }
      let best = null, under = 0;
      for (const [a, b, c, d, wd, len] of beams) {
        const dx = c - a, dy = d - b, t = clamp(((u - a) * dx + (v - b) * dy) / (len * len), 0, 1), px = u - a - dx * t, py = v - b - dy * t, dist = Math.hypot(px, py);
        if (dist < wd) best = Math.max(best || 0, 0.34 + (py > 0 ? 0.24 : -0.04) * (Math.abs(dy) < Math.abs(dx) ? 1 : 0.3) + (px * (x < o.mx ? 1 : -1) > wd * 0.3 && Math.abs(dy) > Math.abs(dx) ? 0.24 : 0));
        else if (dist < wd + 3 * s && py < 0) under = 0.16;
      }
      if (best !== null) return [1, clamp((best + (wyrmNoise(X * 0.1 + seed, Y * 0.1) - 0.5) * 0.24) * grime, 0, 1)];
      // Putz: Flecken, Laufspuren, abgeplatzt bis aufs Flechtwerk
      const rot = wyrmNoise(u * 0.045 / s + seed * 3, v * 0.05 / s), run = Math.max(0, wyrmNoise(u * 0.16 / s, v * 0.018 / s + seed) - 0.52) * 1.1;
      if (rot > 0.71) return [1, Math.floor(v / (3.4 * s)) % 2 ? 0.34 : 0.1];
      return [0, clamp((0.56 + (wyrmNoise(X * 0.09, Y * 0.12) - 0.5) * 0.24 - run - under - (rot > 0.68 ? 0.24 : 0) - (v > h2 - 12 * s && v < h2 ? 0.2 : 0) - (v > h1 - 9 * s && v < h1 ? 0.24 : 0)) * grime, 0, 1)];
    };
    const reach = eave + Math.abs(lean) * (h2 + hr) + 6;
    return { part, box: [x - reach + Math.min(0, lean) * 4, foot - h2 - hr - 6, reach * 2 + 8, h2 + hr + 10] };
  }
  // aus der Nähe: jede Schicht in ihrer Farbreihe, Kanten zum Mond hin hell. fires = [[x, y, Reichweite]] färben sie warm
  function drawHouse(c, o, cols = [PEST.plaster, PEST.wood, PEST.roof, PEST.lamp, PEST.red]) {
    const { part, box: B } = plagueHouse(o), side = o.x < o.mx ? 1 : -1, far = o.dim || 0;
    cols.forEach((pal, L) => dither(c, ...B, (X, Y) => {
      const p = part(X, Y);
      if (!p || p[0] !== L) return null;
      if (L === 3) return p[1];
      const edge = part(X + 2 * side, Y) === null ? 0.3 : part(X, Y - 2) === null ? 0.24 : 0;
      return clamp(p[1] * (0.82 + 0.3 * clamp(1 - Math.abs(X - o.mx) / 700, 0, 1)) + edge - far, 0, 1);
    }, pal));
  }
  // im Dunst: dasselbe Haus in einer Farbreihe
  function hazeHouse(c, o, cols, add) {
    const { part, box: B } = plagueHouse(o), side = o.x < o.mx ? 1 : -1;
    dither(c, ...B, (X, Y) => {
      const p = part(X, Y);
      if (!p || p[0] === 3) return null;
      const edge = part(X + 2 * side, Y) === null || part(X, Y - 2) === null ? 0.3 : 0;
      return clamp([0.56, 0.12, 0.3, 0, 0.2][p[0]] * 0.6 + p[1] * 0.4 + edge + add - 0.04, 0, 1);
    }, cols);
    dither(c, ...B, (X, Y) => { const p = part(X, Y); return p && p[0] === 3 ? p[1] : null; }, PEST.lamp);
  }

  function blightSky(c, w, h) {
    const [mx, my, mr] = KIRK.moon;
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.006, y * 0.017 + 8) - 0.5) * 0.24, bands([
      [0, '#070805'], [0.34, '#12150b'], [0.62, '#262a13'], [0.84, '#474a1f'], [1, '#6e6a2c'],
    ], 13));
    stars(c, w, 34, 307, ['#2a2a1c', '#4c4a32', '#8a8660'], h * 0.3);
    halo(c, mx, my, 310, [[0, '#e6da86', 0.46], [0.24, '#b0a452', 0.28], [0.55, '#6e7030', 0.13], [1, '#3c441c', 0]], 10);
    disc(c, mx, my, mr, [[0, '#fffbd6'], [0.4, '#efe4a0'], [0.75, '#c8b468'], [1, '#86743a']]);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {      // Flecken wie Beulen
      const n = wyrmNoise(x * 0.055 + 3, y * 0.06 + 9) * 0.7 + wyrmNoise(x * 0.14, y * 0.14) * 0.3;
      return Math.hypot(x - mx, y - my) > mr - 3 || n < 0.55 ? null : (n - 0.55) * 5;
    }, bands([[0, '#c0a85a', 0.45], [1, '#8a7436', 0.85]], 4));
    // Rauchdecke, zum Mond hin aufgerissen
    dither(c, 0, 0, w, 330, (x, y) => {
      const n = wyrmNoise(x * 0.0065 - y * 0.012, y * 0.03 + 41) * 0.62 + wyrmNoise(x * 0.026, y * 0.085 + 6) * 0.38, d = Math.hypot(x - mx, (y - my) * 1.2);
      const k = (n - 0.44) * 3.6 * Math.min(1, (330 - y) / 130) * clamp((d - mr * 0.7) / 90, 0, 1);
      return k <= 0 ? null : clamp(k, 0, 1);
    }, bands([[0, '#22260f', 0.12], [0.4, '#161909', 0.5], [1, '#0a0c06', 0.86]], 9));
    const rc = mulberry32(308);
    cloudBank(c, rc, mx - 30, my + 40, 230, '#14170b', '#a89a50', 10, '#23270f'); cloudBank(c, rc, mx - 190, my - 26, 170, '#10130a', '#6e6a34', 8); cloudBank(c, rc, mx + 60, my - 48, 170, '#0f1209', '#5c5a2c', 8);
  }

  /* Rauch: aufsteigende Ballen in vier gebackenen Größen; der Wind treibt sie nach rechts am Mond vorbei */
  let puffs = null;
  const puffPics = () => puffs || (puffs = [18, 30, 44, 60].map((d, i) => makeLayer(d, d, (c) => dither(c, 0, 0, d, d, (x, y) => {
    const u = (x - d / 2) / (d / 2), v = (y - d / 2) / (d / 2), q = Math.hypot(u, v) + (wyrmNoise(x * 0.13 + i * 5, y * 0.13) - 0.5) * 0.7;
    return q > 0.94 ? null : clamp(0.42 + u * 0.3 - v * 0.34 + (wyrmNoise(x * 0.1, y * 0.1 + i) - 0.5) * 0.5, 0, 1);
  }, bands([[0, '#14160c', 0.7], [0.5, '#26281a', 0.62], [0.8, '#434428', 0.52], [1, '#7a7444', 0.44]], 6))).c));
  function plume(c, x, y, t, seed, high, wind) {
    const P = puffPics(), n = 13;
    for (let i = 0; i < n; i++) {
      const q = (t * 0.045 + i / n + seed * 0.37) % 1, p = P[Math.min(3, (q * 4.4) | 0)], d = p.width * 2;
      const px = x + wind * q ** 1.4 + Math.sin(q * 7 + seed * 2 + i) * 9 * q, py = y - q * high;
      if (px < -60 || px > VIEW_W + 60) continue;
      c.globalAlpha = Math.round(Math.min(1, q * 9, (1 - q) * 2.2) * 6) / 6 * 0.8;
      c.drawImage(p, snap(px - d / 2), snap(py - d / 2), d, d);
    }
    c.globalAlpha = 1;
  }

  let blightFires = [], blightWins = [], kirkGaps = [], ratRuns = [], blightHung = [];
  function blightFar(c, w, h) {
    const r = mulberry32(311), [ax, ay] = KIRK_AT, MX = BLIGHT_MOON, P = (x, y, z) => kirk.pt(ax, ay, x, y, z);
    blightFires = []; blightWins = []; kirkGaps = []; ratRuns = [];
    const veil = (y0, a, seed) => dither(c, 0, y0, w, 100, (x, y) => (1 - Math.abs(y - y0 - 50) / 50) * (1.15 + (wyrmNoise(x * 0.011, y * 0.04 + seed) - 0.5) * 1.1), bands([[0, '#6e7032', 0], [0.5, '#62642c', a * 0.5], [1, '#8e8c46', a]], 6), true);
    // Dorf am Hang: Reihe über Reihe
    const terrace = (line, s, step, cols, add, seed, skip) => {
      const top = perLine(line);
      for (let x = -20, i = 0; x < w + 30; x += step * (0.7 + r() * 0.6), i++) {
        if (skip && skip(x)) continue;
        hazeHouse(c, { x: snap(x), foot: snap(line(x)) + 8, hw: (30 + r() * 20) * s, h1: (34 + r() * 14) * s, h2: (70 + r() * 26) * s, hr: (44 + r() * 26) * s, lean: (r() - 0.5) * 0.14, s: s * 0.72, seed: seed + i, side: r() < 0.45, lit: 0.16, mx: MX }, cols, add);
      }
      dither(c, 0, 250, w, h - 250, (x, y) => {
        const d = y - top(x);
        return d < 0 ? null : clamp(0.3 + add + (d < 3 ? 0.22 * Math.exp(-Math.abs(x - MX) / 380) : 0) - d / 150 + (wyrmNoise(x * 0.05, y * 0.11 + seed) - 0.5) * 0.26, 0, 1);
      }, cols);
    };
    terrace((x) => 326 + Math.sin(x * 0.006 + 2) * 10 + Math.sin(x * 0.02) * 4, 0.55, 40, PEST.haze, 0.1, 3);
    veil(284, 0.24, 1);
    const hill2 = (x) => 360 + Math.sin(x * 0.008 + 0.6) * 8 - 10 * Math.exp(-(((x - 900) / 160) ** 2));
    terrace(hill2, 0.86, 66, PEST.haze, -0.06, 41, (x) => x > KIRK.x - 178 && x < KIRK.x + 142);
    for (const x of [212, 780, 962]) blightFires.push([x, snap(hill2(x)) + 6, 0.8, x]);
    veil(322, 0.22, 5);

    // Kirchhügel und Kirche
    const knoll = perLine((x) => KIRK.foot + 8 - 9 * Math.exp(-(((x - KIRK.x) / 190) ** 2)) + (wyrmNoise(x * 0.05, 5) - 0.5) * 8);
    dither(c, 0, 340, w, h - 340, (x, y) => {
      const d = y - knoll(x);
      return d < 0 ? null : clamp(0.34 + (d < 3 ? 0.28 * Math.exp(-Math.abs(x - MX) / 420) : 0) - d / 170 + (wyrmNoise(x * 0.06, y * 0.14) - 0.5) * 0.3, 0, 1);
    }, PEST.earth);
    kirk.draw(c, ax, ay, PEST.kirk);
    // Kerzenschein auf dem Stein rings um Portal und Fenster
    const warm = (x, y, z, rad, k) => { const [X, Y] = P(x, y, z); dither(c, X - rad, Y - rad, rad * 2, rad * 2, (a, b) => k - Math.hypot(a - X, b - Y) / rad * k, PEST.fire, true); };
    warm(0, -0.8, 0.3, 50, 0.5); warm(0, 0.42, 0.2, 38, 0.6); warm(-0.68, -0.3, 0.2, 24, 0.5); warm(0.68, -0.3, 0.2, 24, 0.5); warm(-0.8, 0.66, -1.32, 46, 0.62);
    for (const z of [-0.36, -0.96, -2.16]) warm(-0.8, -0.5, z, 20, 0.34);
    // Portal: ein Bohlentor, durch dessen Fugen Licht fällt, kreuz und quer mit Brettern vernagelt. Gemalt auf der Ebene z der Front
    const onPlane = (z, x0, y0, x1, y1, fn, cols) => {
      const O = P(0, 0, z), A = P(1, 0, z), B = P(0, 1, z), a = A[0] - O[0], b = B[0] - O[0], e = A[1] - O[1], f = B[1] - O[1], det = a * f - b * e;
      const at = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => P(x, y, z)), X0 = Math.min(...at.map((q) => q[0])), Y0 = Math.min(...at.map((q) => q[1]));
      dither(c, X0, Y0, Math.max(...at.map((q) => q[0])) - X0, Math.max(...at.map((q) => q[1])) - Y0, (X, Y) => { const u = X - O[0], v = Y - O[1]; return fn((u * f - v * b) / det, (v * a - u * e) / det, X, Y); }, cols);
    };
    const inGate = (x, y) => y > -1.16 && lancet(x, y, 0.37, -1.4, -0.62) < 0, slit = (x) => Math.abs(((x / 0.145 + 9) % 1) - 0.5) > 0.37;
    onPlane(0.1, -0.42, -1.2, 0.42, -0.02, (x, y, X, Y) => (inGate(x, y) ? 0.16 + (wyrmNoise(X * 0.2, Y * 0.06) - 0.5) * 0.24 + (lancet(x, y, 0.37, -1.4, -0.62) > -0.05 ? -0.14 : 0) : null), PEST.wood);
    onPlane(0.1, -0.42, -1.2, 0.42, -0.02, (x, y) => (inGate(x, y) && slit(x) && lancet(x, y, 0.37, -1.4, -0.62) < -0.05 ? clamp(0.5 + (wyrmNoise(x * 9, y * 5) - 0.5) * 1.3, 0, 1) : null), PEST.lamp);
    const BOARD = bands([[0, '#050403'], [0.2, '#1a120a'], [0.5, '#4a3520'], [0.78, '#83643a'], [1, '#c2a468']], 10);
    for (const [h, a, l] of KIRK_PLANKS) onPlane(0.3, -0.66, h - 0.24, 0.66, h + 0.24, (x, y, X, Y) => {
      const ca = Math.cos(a), sa = Math.sin(a), u = x * ca + (y - h) * sa, v = (y - h) * ca - x * sa, end = l + (wyrmHash(Math.floor(v * 40), 3) - 0.5) * 0.05;
      if (Math.abs(u) > end || v > 0.07 || v < -0.115) return null;
      if (v < -0.07) return 0.02;                                                                     // Schatten auf dem Tor
      return Math.abs(Math.abs(u) - l + 0.07) < 0.018 && Math.abs(v) < 0.03 ? 0.04 : clamp(0.56 + v * 4 + (wyrmNoise(X * 0.07, v * 60) - 0.5) * 0.4, 0.1, 1);
    }, BOARD);
    // das rote Kreuz über Tor und Bretter gestrichen, die Farbe ist gelaufen
    const daub = (x0, y0, x1, y1, wd) => {      // Strich auf der Ebene der Bretter
      const z = 0.3, A = P(x0, y0, z), B = P(x1, y1, z), dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy);
      dither(c, Math.min(A[0], B[0]) - wd - 2, Math.min(A[1], B[1]) - wd - 2, Math.abs(dx) + wd * 2 + 4, Math.abs(dy) + wd * 2 + 4, (X, Y) => {
        const q = ((X - A[0]) * dx + (Y - A[1]) * dy) / (len * len), e = Math.abs((X - A[0]) * dy - (Y - A[1]) * dx) / len;
        return q < -0.03 || q > 1.03 + (wyrmNoise(X * 0.3, 2) - 0.5) * 0.1 || e > wd * (0.82 + 0.4 * wyrmNoise(X * 0.2, Y * 0.2)) ? null : clamp(0.72 + (wyrmNoise(X * 0.16, Y * 0.3) - 0.5) * 0.7, 0, 1);
      }, PEST.red, true);
    };
    daub(0, -0.14, 0.01, -1.18, 5); daub(-0.33, -0.5, 0.33, -0.47, 4.6);
    for (const [x, y0, l] of [[-0.29, -0.55, 0.3], [-0.16, -0.54, 0.16], [0.17, -0.52, 0.24], [0.28, -0.52, 0.42]]) daub(x, y0, x, y0 - l, 1.2);
    // Licht, das zwischen den Brettern flackert (blightFarFx)
    for (const [x, y, z, ww, hh] of [[-0.145, -0.61, 0.1, 2, 8], [0.145, -0.83, 0.1, 2, 8], [-0.29, -0.82, 0.1, 2, 8], [0.29, -0.62, 0.1, 2, 6], [-0.145, -1.02, 0.1, 2, 6]]) { const [X, Y] = P(x, y, z); kirkGaps.push([snap(X), snap(Y), ww, hh, r() * 9]); }
    for (const [x, y, z, ww, hh] of [[0, 0.42, 0.1, 34, 36], [-0.68, -0.32, 0.1, 12, 44], [0.68, -0.32, 0.1, 12, 44], [-0.78, -0.5, -0.36, 12, 42], [-0.78, -0.5, -0.96, 12, 42], [-0.78, -0.5, -2.16, 12, 42]]) { const [X, Y] = P(x, y, z); blightWins.push([snap(X), snap(Y), ww, hh, r() * 9]); }
    // Rattenwege: aus Rose, Fenstern und Dach die Mauer hinab und über den Hügel davon
    const run = (pts) => ratRuns.push(pts.map((p) => (p.length > 2 ? P(...p) : p)));
    const G = KIRK.foot + 6;
    run([[0.04, 0.24, 0.2], [0.42, 0.0, 0.24], [0.5, -0.9, 0.24], [0.62, -1.25, 0.4], [KIRK.x + 120, G], [KIRK.x + 230, G + 12]]);
    run([[-0.1, 0.24, 0.2], [-0.44, -0.1, 0.24], [-0.5, -0.8, 0.24], [-0.7, -1.25, 0.4], [KIRK.x - 90, G + 4], [KIRK.x - 220, G + 14]]);
    run([[-0.7, 0.45, -1.2], [-0.92, 0.15, -1.1], [-0.88, -0.7, -1.2], [-0.95, -1.28, -1.1], [KIRK.x - 130, G + 8], [KIRK.x - 60, G + 16]]);
    // Bruch unter dem Dachloch, Grabhügel und schiefe Kreuze vor der Kirche
    const Q = mulberry32(39), STONE = ['#060604', '#30321f', '#8c885c'];
    for (let i = 0; i < 26; i++) { const q = Q(), x = KIRK.x - 86 - q * 90, y = knoll(x) + 2 + Q() * 12, k = 2 + Q() * 5; hoardPoly(c, x, y, (Q() - 0.5) * 0.9, [[-k * 1.2, 0], [-k, -k], [k, -k], [k * 1.2, 0]], STONE, 2); }
    for (const [x, a, k] of [[KIRK.x + 150, 0.2, 1], [KIRK.x + 178, -0.14, 0.8], [KIRK.x + 204, 0.3, 1.1], [KIRK.x + 246, -0.2, 0.9], [KIRK.x - 196, -0.2, 1], [KIRK.x - 222, 0.16, 0.8], [KIRK.x + 300, 0.1, 1]]) {
      const y = knoll(snap(x)) + 5;
      dither(c, x - 16, y - 8, 32, 12, (X, Y) => { const q = Math.abs(X - x) / 15; return q > 1 || Y < y - 6 * (1 - q * q) ? null : clamp(0.7 - (Y - y + 6) * 0.05, 0, 1); }, PEST.earth);
      litLine(c, [[x, y], [x + Math.sin(a) * 24 * k, y - 24 * k]], 2.2, PEST.beam); litLine(c, [[x + Math.sin(a) * 17 * k - 6, y - 17 * k - a * 5], [x + Math.sin(a) * 17 * k + 6, y - 17 * k + a * 5]], 2, PEST.beam);
    }
    for (const [x, k] of [[KIRK.x + 262, 1], [30, 1.1]]) blightFires.push([snap(x), snap(knoll(snap(x))) + 8, k, x]);
    for (const [x, y, k] of blightFires) {      // Scheite der Pestfeuer
      halo(c, x, y - 12, 66 * k, [[0, '#ffb040', 0.36], [0.4, '#c07a20', 0.18], [1, '#6a5a1a', 0]], 6);
      for (let i = 0; i < 7; i++) litLine(c, [[x - 17 * k + i * 5 * k, y + 1], [x + (3 - i) * 3 * k, y - 13 * k]], 2.4 * k, ['#050403', '#23180c', '#8a5a26']);
    }
    dither(c, 0, 360, w, GROUND_Y - 360, (x, y) => 1 - Math.abs(y - 424) / 56 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.8, bands([[0, '#6c6e34', 0], [0.5, '#6c6e34', 0.12], [1, '#94904c', 0.28]], 6), true);
  }

  // Ratte im Lauf, 1 Zeichen = 1 Weltpixel: X Leib, x Rücken, - Schwanz, o Auge
  const RAT_RUN = [
    ['.........x...', '-....xxxXXXX.', '.--XXXXXXXXoX', '...XX.X..X.X.'],
    ['.........x...', '.-...xxxXXXX.', '-.-XXXXXXXXoX', '....X.XX.X...'],
  ];
  const ratPics = new Map();
  function ratPic(n, dir) {
    const key = n * 2 + (dir > 0 ? 1 : 0);
    let p = ratPics.get(key);
    if (!p) { const W = RAT_RUN[n][0].length; ratPics.set(key, p = makeLayer(W * 2, 8, (c) => RAT_RUN[n].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') box(c, (dir > 0 ? i : W - 1 - i) * 2, j * 2, 2, 2, ch === 'X' ? '#0c0b07' : ch === 'x' ? '#5a5236' : ch === '-' ? '#6a4636' : '#ff5a30'); })))); }
    return p.c;
  }
  // Licht flackert hinter Scheiben und Brettern, Finger tasten durch die Ritzen, Ratten strömen, die Pestfeuer rauchen
  function blightFarFx(c, t, ox, oy) {
    for (const [x, y, k, s] of blightFires) if (ox + x > -260 && ox + x < VIEW_W + 60) plume(c, ox + x, oy + y - 26 * k, t, s % 9, 250 * k, 130);
    { const [x, y] = kirk.pt(ox + KIRK_AT[0], oy + KIRK_AT[1], -0.4, 0.9, -1.32); plume(c, x, y, t, 4.2, 190, 60); }      // auch aus dem Dach zieht Rauch
    for (const [x, y, k, s] of blightFires) {
      const X = ox + x, Y = oy + y;
      if (X < -40 || X > VIEW_W + 40) continue;
      pixFlame(c, X - 7 * k, Y - 6, 13 * k, 20 * k, t, s); pixFlame(c, X + 7 * k, Y - 6, 13 * k, 17 * k, t, s + 3); pixFlame(c, X, Y - 8, 18 * k, 34 * k, t, s + 5);
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, ww, hh, s] of blightWins) {
      const X = ox + x, f = flick(t, s);
      if (X < -40 || X > VIEW_W + 40) continue;
      c.globalAlpha = Math.round(f * 5) / 5 * 0.09; pixEllipse(c, X, oy + y, ww * 1.5, hh * 0.9, '#ff9a30'); c.globalAlpha *= 1.3; pixEllipse(c, X, oy + y, ww * 0.8, hh * 0.55, '#ffb850');
    }
    c.restore();
    for (const [x, y, ww, hh, s] of kirkGaps) {
      const X = ox + x, Y = oy + y, k = Math.sin(t * 0.7 + s * 2);
      box(c, X - ww / 2, Y - hh / 2, ww, hh, k > 0.72 ? '#0a0603' : flick(t, s) > 0.86 ? '#ffb040' : '#c8741e');      // jemand geht am Licht vorbei
      if (k > 0.5 && k < 0.86) for (let i = 0; i < 3; i++) box(c, X - 4 + i * 4, Y - 1 + (i === 1 ? -2 : 0), 2, 6, '#c8b884');      // Finger
    }
    ratRuns.forEach((pts, n) => {
      const seg = [];
      let len = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
      for (let i = 0; i < 20; i++) {
        let q = ((t * 34 + i * len / 20 + wyrmHash(i, n) * 14) % len), k = 0;
        while (k < seg.length - 1 && q > seg[k]) { q -= seg[k]; k++; }
        const f = q / seg[k], x = ox + lerp(pts[k][0], pts[k + 1][0], f) + (wyrmHash(i, n + 5) - 0.5) * 14, y = oy + lerp(pts[k][1], pts[k + 1][1], f) + (k > 2 ? wyrmHash(i, n + 9) * 7 : 0);
        if (x < -10 || x > VIEW_W + 10) continue;
        const dx = pts[k + 1][0] - pts[k][0], dir = dx > 0 ? 1 : -1, steep = Math.abs(pts[k + 1][1] - pts[k][1]) > Math.abs(dx), hop = Math.floor(t * 9 + i) % 2 * 2;
        if (steep) { box(c, x, y - 2, 4, 6, '#0b0a06'); box(c, x + (hop ? 0 : 2), y - 8, 2, 6, '#1a1510'); }
        else { box(c, x - 3, y - 2 - hop * 0.5, 8, 4, '#0b0a06'); box(c, x - dir * 8, y, 6, 2, '#1a1510'); }
      }
    });
  }

  /* ---- Mittelebene: Fachwerkhäuser rahmen das Bild, davor bleibt der Kirchplatz frei. Karren, Brunnen und Tote liegen niedrig ---- */
  // Leib im Leichentuch, geschnürt; (x, y) = Kopf, a = Richtung zu den Füßen
  function shrouded(T, x, y, len, a, rad, seed, z = 0) {
    const at = (q, k, dy = 0) => [x + Math.cos(a) * len * q, y + Math.sin(a) * len * q + dy, rad * k, z];
    T.path([at(0, 0.44), at(0.07, 0.8), at(0.13, 0.74), at(0.19, 0.42, 1), at(0.29, 0.96, -1), at(0.48, 0.84), at(0.74, 0.54, 1), at(0.92, 0.42, 1), at(0.96, 0.66, -3), at(1, 0.5, -5)], { seed, rough: 0.04 });
  }
  const bind = (c, x, y, len, a, rad, col = '#17140c') => { for (const q of [0.2, 0.42, 0.64, 0.86]) { const X = x + Math.cos(a) * len * q, Y = y + Math.sin(a) * len * q, k = rad * (q < 0.5 ? 0.95 : 0.7); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(X + Math.sin(a) * k, Y - Math.cos(a) * k); c.lineTo(X - Math.sin(a) * k + 2, Y + Math.cos(a) * k); c.stroke(); } };
  function cartWheel(c, x, y, R, turn, cols = PEST.wood) {
    dither(c, x - R - 2, y - R - 2, R * 2 + 4, R * 2 + 4, (X, Y) => {
      const u = X - x, v = Y - y, q = Math.hypot(u, v), a = ((Math.atan2(v, u) + turn) / (Math.PI / 4) % 1 + 1) % 1;
      if (q > R) return null;
      if (q > R * 0.8) return q > R - 1.6 ? 0.04 : 0.56 - (u + v) / R * 0.2 + (wyrmNoise(X * 0.2, Y * 0.2) - 0.5) * 0.2;
      if (q < R * 0.24) return q < R * 0.09 ? 0.02 : 0.66;
      const e = Math.min(a, 1 - a) * q * Math.PI / 4;
      return e < 2.1 ? 0.6 : e < 3.4 ? 0.03 : null;
    }, cols);
  }
  // Vogelscheuche in Mantel, Hut und Schnabelmaske: Hier geht es nicht weiter
  function beakWarden(c, x, base, hh, dir, k = 1) {
    const top = base - hh;
    litLine(c, [[x, base + 2], [x + dir * 2, top]], 4 * k, PEST.beam); litLine(c, [[x - 24 * k, top + 25 * k], [x + 24 * k, top + 21 * k]], 3.4 * k, PEST.beam);
    dither(c, x - 32 * k, top + 12 * k, 64 * k, 74 * k, (X, Y) => {      // zerschlissener Mantel
      const v = (Y - top - 14 * k) / (62 * k), u = (X - x) / k, hem = 0.78 + wyrmHash(X >> 2, x | 0) * 0.3, half = v < 0.24 ? 25 - Math.abs(v - 0.12) * 20 : 11 + v * 9;
      if (v < 0 || v > hem || Math.abs(u) > half || v > 0.24 && v < 0.42 && Math.abs(u) > 12) return null;
      return clamp(0.3 + (x < 700 ? 1 : -1) * u * 0.012 + Math.sin(u * 0.62) * 0.1 - v * 0.14 + (Math.abs(u) < 1.6 ? -0.18 : 0) + (half - Math.abs(u) < 2.4 ? 0.2 : 0), 0, 1);
    }, PEST.roof);
    const y = top + 5 * k;
    hoardPoly(c, x, y, 0, [[-7 * k, -7 * k], [7 * k, -7 * k], [8 * k, 5 * k], [-6 * k, 8 * k]], PEST.cloth, 2);
    hoardPoly(c, x + dir * 5 * k, y - k, 0, [[0, -5 * k], [dir * 24 * k, 9 * k], [dir * 2 * k, 6 * k]], PEST.bone, 2);
    pixEllipse(c, x + dir * 3 * k, y - 2 * k, 4 * k, 4 * k, '#080704'); box(c, x + dir * 3 * k - 1, y - 3 * k, 3, 3, '#d8c24a');
    hoardPoly(c, x - dir * k, y - 7 * k, dir * 0.08, [[-19 * k, 1], [19 * k, 1], [18 * k, -3 * k], [9 * k, -4 * k], [7 * k, -13 * k], [-7 * k, -13 * k], [-9 * k, -4 * k], [-18 * k, -3 * k]], ['#040403', '#1a190f', '#726c44'], 2);
  }

  let pestCart = [0, 0], midRats = [], midLamps = [];
  function blightMid(c, w, h) {
    const r = mulberry32(331), base = GROUND_Y - 6, MX = KIRK.moon[0] + 216;
    midLamps = []; midRats = []; blightHung = [];
    const house = (o) => drawHouse(c, Object.assign({ foot: base + 2, mx: MX }, o));
    // hintere Reihe im Schatten, davor die großen Häuser
    house({ x: 338, hw: 52, h1: 62, h2: 112, hr: 66, lean: -0.05, s: 0.82, seed: 23, side: true, lit: 0.2, dim: 0.1 });
    house({ x: 1046, hw: 50, h1: 60, h2: 108, hr: 78, lean: 0.06, s: 0.82, seed: 31, lit: 0.3, dim: 0.1 });
    house({ x: 72, hw: 82, h1: 88, h2: 158, hr: 104, lean: 0.045, seed: 5, door: 22, cross: true, lit: 0.34 });
    house({ x: 238, hw: 62, h1: 80, h2: 142, hr: 88, lean: -0.035, s: 0.96, seed: 12, door: -14, cross: true, lit: 0.2 });
    house({ x: 1168, hw: 74, h1: 84, h2: 150, hr: 72, lean: 0.03, seed: 8, side: true, door: -26, cross: true, lit: 0.42 });
    house({ x: 1330, hw: 78, h1: 90, h2: 164, hr: 108, lean: -0.05, seed: 17, door: 8, cross: true, lit: 0.3 });

    const earth = perLine((x) => base - 4 - wyrmNoise(x * 0.03, 61) * 7 - 7 * Math.exp(-(((x - 520) / 90) ** 2)) - wyrmHash(x >> 1, 2) * 2);
    // Galgen: zwei am Strick, das Schild um den Hals
    const T = timber(0, 0, w + 2, h), light = { moon: [MX, 150], reach: 560, fill: 0.44, rim: 0.7 };
    T.path([[944, base + 6, 7], [946, base - 80, 6], [943, base - 164, 5.4]], { seed: 301 }); T.path([[928, base - 158, 5], [990, base - 160, 4.6], [1034, base - 156, 3.8]], { seed: 303 });
    T.path([[946, base - 112, 3.6, 4], [984, base - 156, 3.4, 4]], { seed: 305 });
    // Brunnen: zwei Pfosten und die Winde
    for (const x of [348, 402]) T.path([[x, base, 4.4], [x + 1, base - 74, 3.8]], { seed: 310 + x });
    T.path([[342, base - 52, 3.6, 5], [410, base - 52, 3.6, 5]], { seed: 316 });
    // Deichsel und Rungen des Karrens
    const kx = 806, ky = base - 34;
    T.path([[kx + 60, ky + 4, 3.4, 6], [kx + 104, ky + 24, 3, 6], [kx + 132, base, 2.6, 6]], { seed: 320 }); T.path([[kx - 66, ky + 2, 4.2, 8], [kx, ky + 4, 4.6, 8], [kx + 66, ky + 2, 4.2, 8]], { seed: 322 });
    for (const x of [-60, -30, 0, 30, 60]) T.path([[kx + x, ky + 4, 2.6, 9], [kx + x * 1.08, ky - 24, 2.2, 9]], { seed: 325 + x });
    T.path([[kx - 68, ky - 18, 2.4, 11], [kx + 68, ky - 19, 2.4, 11]], { seed: 331 });
    // Zaun, wo der Platz endet
    for (let x = 520, i = 0; x < 760; x += 14 + r() * 5, i++) { if (i % 5 === 3) continue; T.path([[x, base + 4, 3], [x + (r() - 0.5) * 8, base - 20 - r() * 12, 2.4]], { seed: 340 + i }); }
    T.path([[516, base - 13, 2.2, 4], [610, base - 16, 2.2, 4], [690, base - 11, 2, 4]], { seed: 361 });
    // Brunnenrand und Schieferdach
    dither(c, 336, base - 30, 78, 34, (X, Y) => { const u = (X - 375) / 38; return Math.abs(u) > 1 ? null : Y < base - 25 ? 0.72 : clamp(masonry(Math.asin(u) * 46 + 400, Y, 15, 8, 6, 0.42) + u * 0.12 - u * u * 0.2, 0, 1); }, PEST.plaster);
    // die Toten auf dem Karren
    const S = timber(kx - 100, base - 120, 210, 124), heap = [[-58, -8, 74, 0.04, 9], [54, -10, 76, Math.PI + 0.08, 9.5], [-50, -24, 78, 0.1, 9], [50, -27, 72, Math.PI - 0.06, 8.6], [-30, -41, 66, 0.03, 8.4]];
    heap.forEach(([x, y, l, a, rad], i) => shrouded(S, kx + x, ky + y, l, a, rad, 70 + i, i * 2));
    S.paint(c, PEST.shroud, { moon: [MX, 150], reach: 460, fill: 0.8, rim: 0.8, bark: 0.16 });
    heap.forEach(([x, y, l, a, rad]) => bind(c, kx + x, ky + y, l, a, rad));
    T.paint(c, PEST.wood, light);
    const FL = PEST.bone;      // ein Arm und ein Bein hängen heraus
    litLine(c, [[kx - 40, ky - 20], [kx - 47, ky - 2], [kx - 44, ky + 14]], 4, FL); for (const d of [-3, 0, 3]) litLine(c, [[kx - 44, ky + 14], [kx - 44 + d, ky + 21]], 1.2, FL);
    litLine(c, [[kx + 38, ky - 30], [kx + 72, ky - 24], [kx + 78, ky - 6], [kx + 86, ky - 4]], 4.4, FL);
    cartWheel(c, kx - 36, base - 19, 23, 0.2); cartWheel(c, kx + 38, base - 19, 23, 0.6);
    pestCart = [kx, ky - 44];
    dither(c, 326, base - 100, 98, 32, (X, Y) => { const v = (Y - base + 98) / 28, u = Math.abs(X - 375) / (4 + v * 44), row = Math.floor(v * 4), own = wyrmHash(Math.floor((X + row * 4) / 8), row + 3); return v < 0 || v > 1 || u > 1 || own > 0.93 ? null : clamp(0.46 + (X - 375) / 140 + (own - 0.5) * 0.34 - (v * 4 - row > 0.78 ? 0.3 : 0), 0, 1); }, PEST.roof);
    litLine(c, [[375, base - 52], [375, base - 36]], 1.4, PEST.beam); hoardPoly(c, 375, base - 26, 0, [[-7, -10], [7, -10], [5, 2], [-5, 2]], PEST.beam, 2);

    dither(c, 0, base - 40, w, h - base + 40, (x, y) => { const d = y - earth(x); return d < 0 ? null : clamp((d < 3 ? 0.62 : 0.36 - d * 0.008) * (0.62 + 0.5 * Math.exp(-Math.abs(x - MX) / 380)) + (wyrmNoise(x * 0.09, y * 0.2) - 0.5) * 0.3, 0, 1); }, PEST.earth);
    // Reihe der Toten vor der Kirche, noch nicht abgeholt; Kalk ringsum
    const D = timber(480, base - 60, 340, 70), row = [[500, 62, 0.02], [578, 60, -0.02], [718, 62, Math.PI + 0.02], [738, 58, 0.03]];
    row.forEach(([x, l, a], i) => shrouded(D, x, base - 9, l, a, 9.5, 90 + i, 0));
    shrouded(D, 530, base - 25, 62, 0.06, 9, 97, 3);
    D.paint(c, PEST.shroud, { moon: [MX, 150], reach: 460, fill: 0.8, rim: 0.8, bark: 0.16 });
    row.forEach(([x, l, a]) => bind(c, x, base - 9, l, a, 9.5)); bind(c, 530, base - 25, 62, 0.06, 9);
    for (let i = 0; i < 90; i++) { const x = 490 + r() * 270; box(c, x, base - 1 - r() * 4, 2 + (r() < 0.3 ? 2 : 0), 2, r() < 0.4 ? '#d8d0a8' : '#8a8460'); }
    // Särge am Haus, Fässer, Pestwächter auf dem Pfahl
    for (const [x, a, k] of [[1092, 0.12, 1], [1070, 0.2, 0.94]]) { hoardPoly(c, x, base + 2, a, [[-11, 0], [-16, -44], [-9, -62], [9, -62], [16, -44], [11, 0]].map((p) => p.map((q) => q * k)), PEST.beam); box(c, x + 6, base - 46 * k, 3, 24, '#7a1a10'); box(c, x, base - 40 * k, 14, 3, '#7a1a10'); }
    for (const [x, k] of [[440, 0.9], [1238, 1.05], [1262, 0.9]]) {
      dither(c, x - 18 * k, base - 38 * k, 36 * k, 40 * k, (X, Y) => { const v = (base + 1 - Y) / (38 * k), u = (X - x) / (17 * k * (0.86 + 0.14 * Math.sin(clamp(v, 0, 1) * Math.PI))); if (v > 1 || Math.abs(u) > 1) return null; if (Math.abs(v - 0.2) < 0.05 || Math.abs(v - 0.78) < 0.05) return 0.74 + u * 0.16; return clamp((Math.abs(((Math.asin(u) * 3 + 9) % 1) - 0.5) > 0.42 ? 0.1 : 0.44) + (x < MX ? u : -u) * 0.2 + (v > 0.95 ? 0.2 : 0), 0, 1); }, PEST.wood);
    }
    beakWarden(c, 898, base + 2, 104, -1, 1.05);      // links bliebe er vor der Kirche stehen
    // Pestlaternen an den Häusern
    for (const [x, y] of [[158, base - 92], [1096, base - 90]]) { litLine(c, [[x - 10, y - 10], [x + 6, y - 12]], 2, PEST.iron); box(c, x + 3, y - 10, 2, 6, '#24241c'); hoardPoly(c, x + 4, y + 8, 0, [[-6, 0], [-7, -12], [0, -17], [7, -12], [6, 0]], PEST.iron, 2); box(c, x + 1, y - 2, 6, 8, '#ffb84a'); midLamps.push([x + 4, y + 2, r() * 9]); }
    // Gehenkte
    const hung = (x, L, seed, k) => blightHung.push({ cv: hangPic('man', L, 80, -60, seed, 0.96, { rope: '#5e5234', body: PEST.shroud.slice(0, 8), noose: '#8a7a4c' }), x, y: base - 154, s: seed, k });
    hung(986, 34, 2, 0.6); hung(1022, 48, 5, 0.5);
    for (const x of [612, 890, 700, 1140]) skull(c, x, base - 3, '#7a7452', '#bcb284');
    for (let i = 0; i < 9; i++) midRats.push([r() * w, 26 + r() * 40, r() < 0.5 ? -1 : 1, r() * 9]);
    dither(c, 0, base - 60, w, h - base + 60, (x, y) => Math.abs(y - base + 8) / 48 + (wyrmNoise(x * 0.013, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#8a8c48', 0.24], [0.5, '#767a3c', 0.11], [1, '#6a6e34', 0]], 5), true);
  }
  // Gehenkte pendeln, Ratten huschen, Fliegen kreisen über dem Karren
  function blightMidFx(c, t, ox, oy) {
    for (const o of blightHung) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
    const kx = ox + pestCart[0], ky = oy + pestCart[1];
    if (kx > -90 && kx < VIEW_W + 90) for (let i = 0; i < 24; i++) { const a = t * (1.6 + (i % 5) * 0.4) + i * 2.4; box(c, kx + Math.cos(a) * (22 + (i * 7) % 52), ky - 6 + Math.sin(a * 1.3) * (9 + (i * 3) % 16), 2, 2, i % 4 ? '#080804' : '#4a4826'); }
    const span = RW + 80;
    for (const [x0, sp, dir, s] of midRats) {      // laufen in Schüben, halten inne
      const p = t * 0.5 + s, go = Math.floor(p) + Math.min(1, (p % 1) * 1.7), x = ox + ((x0 + dir * go * sp * 2) % span + span) % span - 40;
      if (x < -30 || x > VIEW_W + 30) continue;
      c.drawImage(ratPic(p % 1 < 0.58 ? Math.floor(t * 11 + s) % 2 : 0, dir), snap(x) - 12, oy + GROUND_Y - 14, 26, 8);
    }
    for (const [x, y, s] of midLamps) {
      const X = ox + x;
      if (X < -40 || X > VIEW_W + 40) continue;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [k, a] of [[34, 0.05], [22, 0.07], [11, 0.12]]) { c.globalAlpha = a * (flick(t, s) > 0.86 ? 1 : 0.7); pixEllipse(c, X, oy + y, k, k, '#ffa040'); }
      c.restore();
    }
  }

  /* ---- Boden: Kopfsteinpflaster unter Schlamm, zwei Karrenspuren; in den Senken steht fauliges Wasser und spiegelt (blightWet) ---- */
  const pestPool = (x, y, h) => wyrmNoise(x * 0.0076 + 91, y / h * 2.2 + 17) * 0.8 + wyrmNoise(x * 0.05, y * 0.13 + 13) * 0.2 - 0.63 - Math.max(0, 0.15 - y / h) * 1.5;      // > 0: Wasser
  function blightWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (pestPool(x, y, h) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function blightGround(c, w, h) {
    const r = mulberry32(347), fade = (y) => 1 - 0.6 * Math.pow(y / h, 0.8);
    const STONE = bands([[0, '#050503'], [0.26, '#12110b'], [0.52, '#2a281a'], [0.78, '#524c32'], [1, '#a89c6c']], 11);
    const MUD = bands([[0, '#050402'], [0.35, '#120f07'], [0.7, '#271f10'], [1, '#54451f']], 8);
    const POOL = bands([[0, '#050603'], [0.5, '#171a0a'], [0.85, '#3e4218'], [1, '#b4ac58']], 7);
    // Steinreihen werden nach vorn größer
    const rowOf = (y) => Math.log(1 + y * 0.05) * 9.4, yOf = (q) => (Math.exp(q / 9.4) - 1) / 0.05;
    const mud = (x, y) => wyrmNoise(x * 0.012 + 5, y * 0.03 + 3) * 0.7 + wyrmNoise(x * 0.06, y * 0.12) * 0.3;
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.72 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.7;
      const q = rowOf(y), row = Math.floor(q), y0 = yOf(row), hh = yOf(row + 1) - y0, wd = hh * 2 + 5, col = Math.floor(x / wd + (row & 1) * 0.5 + wyrmHash(row, 3) * 0.6), own = wyrmHash(col, row);
      const u = (x / wd + (row & 1) * 0.5 + wyrmHash(row, 3) * 0.6 - col) * 2 - 1, v = (y - y0) / hh * 2 - 1, e = Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6;
      if (e > 0.86) return 0.04;
      return clamp((0.4 + (own - 0.5) * 0.3 - v * 0.24 + u * 0.05 - (e > 0.6 ? 0.1 : 0) + (v < -0.4 && e < 0.7 ? 0.16 : 0) + (wyrmNoise(x * 0.14, y * 0.2) - 0.5) * 0.16) * fade(y) * 1.12, 0, 1);
    }, STONE);
    dither(c, 0, 0, w, h, (x, y) => {      // Schlamm in den Fugen und Spuren
      const rut = Math.min(...[20, 44].map((a) => Math.abs(y - a - Math.sin(x * 0.006 + a) * 3) / (a * 0.1 + 1))), k = mud(x, y) + (rut < 1 ? 0.2 : 0);
      if (y < 3 || k < 0.58) return null;
      return clamp((0.42 + (mud(x, y) - mud(x, y + 3)) * 5 + (rut < 1 ? -0.14 : 0) + (rut > 1 && rut < 1.5 ? 0.2 : 0) + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.08) * fade(y) * 1.2, 0, 1);
    }, MUD);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = pestPool(x, y, h);
      if (p < 0) return p > -0.02 ? 0.02 : null;
      return pestPool(x, y - 4, h) < 0 ? 0.08 : clamp(0.44 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (pestPool(x, y + 3, h) < 0 ? 0.42 : 0), 0, 1) * (0.5 + 0.5 * fade(y));
    }, POOL);
    // Schaum auf dem Wasser, Stroh, Knochen, tote Ratten
    for (let i = 0; i < 60; i++) { const x = snap(r() * w), y = snap(10 + r() * (h - 18)); if (pestPool(x, y, h) > 0.03) { box(c, x, y, 4, 2, '#5c6424'); box(c, x, y, 2, 2, '#a8ac50'); } }
    for (let i = 0; i < 90; i++) { const x = r() * w, y = 5 + r() * 50, a = (r() - 0.5) * 0.9, l = 6 + r() * 9; if (pestPool(x, y, h) > 0) continue; c.strokeStyle = i % 3 ? '#4a3e1c' : '#8a7634'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5); c.stroke(); }
    bones(c, r, w, 10, '#7a7250');
    for (let i = 0; i < 7; i++) {
      const x = snap((i + 0.2 + r() * 0.6) * w / 7), y = snap(14 + r() * 24), d = i % 2 ? 1 : -1;
      if (i % 3 === 0) { box(c, x - 6, y + 5, 16, 2, '#050503'); skull(c, x, y, '#7e7854', '#c8bc8c'); continue; }
      box(c, x - 9, y + 3, 20, 2, '#050503'); pixEllipse(c, x, y, 8, 4, '#0c0a06'); pixEllipse(c, x - 1, y - 1, 6, 2, '#4c4430'); box(c, x + d * 8 - 2, y - 1, 6, 4, '#0c0a06'); box(c, x + d * 8, y - 1, 2, 2, '#4c4430');
      for (const k of [-4, 2]) box(c, x + k, y - 7, 2, 4, '#6a4636'); box(c, x - d * 14 - 4, y + 1, 10, 2, '#6a4636');
    }
  }

  /* Vordergrund: Schutthügel im Dunkel, nur der Kamm im Mondlicht. Im Wechsel ein umgestürztes Fass, die Maske eines toten Pestarztes,
     ein gebrochenes Rad, vernagelte Bretter mit rotem Kreuz und eine Ratte auf einem Schädel; alles bleibt unter den Füßen (FRONT_TOP) */
  const BIG_RAT = [[-40, 6], [-36, -8], [-22, -20], [-4, -24], [12, -20], [20, -24], [25, -29], [31, -24], [30, -18], [44, -8], [46, -4], [30, 2], [26, 8]];
  function blightFront(c) {
    const r = mulberry32(359), base = VIEW_H + 6, N = 10;
    const HEAP = bands([[0, '#030302'], [0.4, '#0c0b06'], [0.75, '#252213'], [1, '#7a7040']], 9), WOOD_N = bands([[0, '#030302'], [0.3, '#0f0b06'], [0.6, '#241a0e'], [0.85, '#4c3a1e'], [1, '#927844']], 10);
    const W3 = ['#030302', '#1a140b', '#6e5a32'], BONE = ['#040403', '#3a3624', '#a89e70'], RAT = ['#030302', '#0f0d08', '#5c5436'];
    const rat = (x, y, a, k) => {
      hoardPoly(c, x, y, a, BIG_RAT.map(([p, q]) => [p * k, q]), RAT, 2); box(c, x + 34 * k - 2, y - 14, 4, 4, '#ff5a30');
      litLine(c, [[x - 38 * k, y + 2], [x - 58 * k, y - 6], [x - 76 * k, y + 4]], 2.6, ['#030302', '#2c1c14', '#7a503c']);
    };
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0:                                                                                     // Fass auf der Seite, eine Ratte kriecht heraus
          dither(c, fx - 60, VIEW_H - 62, 112, 68, (X, Y) => { const u = (X - fx + 4) / 52, v = (Y - VIEW_H + 24) / (32 - u * u * 7); if (Math.abs(u) > 1 || Math.abs(v) > 1) return null; if (Math.abs(Math.abs(u) - 0.62) < 0.07) return clamp(0.66 - v * 0.4, 0, 1); return clamp((Math.abs(((Math.asin(v) * 3.4 + 9) % 1) - 0.5) > 0.43 ? 0.06 : 0.4) - v * 0.34 + (wyrmNoise(X * 0.05, Y * 0.3) - 0.5) * 0.24, 0, 1); }, WOOD_N);
          pixEllipse(c, fx + 48, VIEW_H - 22, 10, 27, '#030302'); rat(fx + 74, VIEW_H - 18, 0.06, 0.8);
          break;
        case 1:                                                                                     // Schnabelmaske und Hut
          hoardPoly(c, fx - 4, VIEW_H - 18, -0.1, [[-34, 14], [-38, -10], [-24, -34], [2, -38], [20, -26], [74, 6], [78, 12], [22, 8], [10, 20]], BONE, 3);
          pixEllipse(c, fx - 4, VIEW_H - 36, 11, 11, '#030302'); pixEllipse(c, fx - 4, VIEW_H - 36, 8, 8, '#5c5a1c'); box(c, fx - 8, VIEW_H - 42, 6, 4, '#e0d868');
          for (let k = 0; k < 5; k++) box(c, fx + 18 + k * 9, VIEW_H - 32 + k * 5, 3, 3, '#0c0a06');
          litLine(c, [[fx - 36, VIEW_H - 24], [fx - 70, VIEW_H - 14]], 3, W3); hoardPoly(c, fx - 66, VIEW_H - 6, 0.24, [[-52, 4], [48, 4], [44, -4], [22, -7], [17, -36], [-18, -38], [-24, -7], [-50, -4]], ['#030302', '#100f09', '#5a5434'], 3);
          break;
        case 2:                                                                                     // gebrochenes Rad
          cartWheel(c, fx, VIEW_H - 14, 52, 0.3, WOOD_N); hoardPoly(c, fx + 58, VIEW_H - 4, 0.5, [[-40, -4], [36, -6], [44, 0], [36, 5], [-40, 5]], W3, 3);
          break;
        case 3:                                                                                     // Bretterwand mit Pestkreuz
          for (let k = 0; k < 5; k++) { const X = fx - 44 + k * 21, hh = 60 + wyrmHash(k, i) * 14, a = (wyrmHash(k, i + 4) - 0.5) * 0.12; hoardPoly(c, X, base, a, [[-9, 0], [-9, -hh + 6], [-3, -hh], [5, -hh + 3], [9, -hh + 8], [9, 0]], W3, 3); }
          hoardPoly(c, fx - 2, VIEW_H - 24, -0.07, [[-64, -5], [62, -5], [60, 5], [-62, 5]], W3, 3);
          dither(c, fx - 30, VIEW_H - 62, 56, 60, (X, Y) => { const u = X - fx + 2 + (wyrmNoise(Y * 0.1, 3) - 0.5) * 4, v = Y - VIEW_H + 40 + (wyrmNoise(X * 0.1, 7) - 0.5) * 4; return (Math.abs(u) < 5 && v > -19) || (Math.abs(v) < 4.6 && Math.abs(u) < 22) || (Math.abs(Math.abs(u) - 17) < 1.4 && v > 0 && v < 9 + u * 0.4) ? clamp(0.5 + (wyrmNoise(X * 0.14, Y * 0.14) - 0.5) * 0.8, 0, 1) : null; }, PEST.red.slice(0, 5), true);
          break;
        default:                                                                                    // Ratte auf dem Schädel
          hoardSkull(c, fx - 30, VIEW_H - 24, -1, BONE); hoardSkull(c, fx + 40, VIEW_H - 14, 1, BONE); rat(fx - 2, VIEW_H - 32, -0.05, 1);
      }
      for (const [dx, hw, hh, s] of [[10, 122 + r() * 26, 30 + r() * 12, 0], [168, 98, 20, 3]]) {      // Schutt davor
        const cx = x + dx, top = perLine((X) => base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 1.1 - (wyrmNoise(X * 0.05, i * 7 + s) - 0.2) * 12 - wyrmHash(X >> 2, i + s) * 3);
        dither(c, cx - hw, VIEW_H - 70, hw * 2, 76, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.84 : 0.34 - d * 0.009 + (wyrmNoise(X * 0.09, Y * 0.16) - 0.5) * 0.3) - Math.max(0, (X - cx) / hw) * 0.3, 0, 1);
        }, HEAP);
        for (let X = cx - hw * 0.8; X < cx + hw * 0.8; X += 9 + r() * 18) { const L = 8 + r() * 14, a = -1.57 + (r() - 0.5) * 2.2, y0 = top(snap(X)) + 3; litLine(c, [[X, y0], [X + Math.cos(a) * L, Math.max(FRONT_TOP + 4, y0 + Math.sin(a) * L)]], 1.2, ['#030302', '#2a220f', '#8a7838']); }      // Stroh
      }
    }
  }

  /* Pestfeuer: Eisenkorb voller Kräuter auf einem Pfahl, daran Maske, Kräuterbündel und Räucherkugel. Gebacken (lightPic),
     die Flamme entsteht je Bild neu (blightLight). Fuß = (36, 168) */
  let pestLamps = null;
  const pestLampPic = (i) => (pestLamps || (pestLamps = [0, 1].map((n) => bowlPic(makeLayer(76, 172, (c) => {
    const X = 38, Y = 168, s = n ? 1 : -1, T = timber(0, 0, 76, 172);
    T.path([[X - s * 2, Y, 6.4], [X + s, Y - 60, 5.4], [X, Y - 116, 5]], { seed: 380 + n, rough: 0.2 });
    T.path([[X - 17, Y, 3.6, 3], [X - 2, Y - 34, 3, 3]], { seed: 384 + n }); T.path([[X + 17, Y, 3.6, 3], [X + 2, Y - 30, 3, 3]], { seed: 386 + n });
    T.path([[X - s * 6, Y - 92, 2.8, 6], [X + s * 24, Y - 98, 2.4, 6]], { seed: 388 + n });
    T.paint(c, PEST.wood, { moon: [X, Y - 190], reach: 260, fill: 0.62, rim: 0.8, fire: [X, Y - 140, 70], fireCols: PEST.fire });
    for (const v of [30, 34, 88, 92]) { box(c, X - 7, Y - v, 14, 2, '#8a7a4c'); box(c, X - 7, Y - v + 2, 14, 2, '#0e0c07'); }
    // Korb: Reifen und gebogene Bänder, dahinter Glut
    dither(c, X - 15, Y - 136, 30, 22, (x, y) => { const v = (y - Y + 136) / 22, hw = 14 - v * v * 7; return Math.abs(x - X) > hw ? null : clamp(1 - v * 0.9 + (wyrmNoise(x * 0.3, y * 0.3) - 0.5) * 0.7, 0, 1); }, PEST.lamp);
    for (const k of [-1, -0.5, 0, 0.5, 1]) litLine(c, [[X + k * 16, Y - 138], [X + k * 14, Y - 126], [X + k * 6, Y - 114]], 2, PEST.iron);
    for (const [v, hw] of [[137, 17], [125, 14]]) litLine(c, [[X - hw, Y - v], [X + hw, Y - v]], 2, PEST.iron);
    // Räucherkugel an der Kette bzw. Kräuterbündel, darunter die Maske
    const hx = X + s * 22;
    for (let k = 0; k < 5; k++) box(c, hx - 1, Y - 96 + k * 4, 2, 2, k % 2 ? '#24241c' : '#8a8460');
    if (n) { pixEllipse(c, hx, Y - 70, 8, 8, '#050504'); pixEllipse(c, hx, Y - 70, 6, 6, '#3a3826'); pixEllipse(c, hx - 2, Y - 72, 3, 3, '#a89e6a'); for (const d of [-4, 0, 4]) box(c, hx + d - 1, Y - 69, 2, 3, '#ffb040'); }
    else for (const [a, l] of [[-0.5, 20], [-0.22, 25], [0.05, 27], [0.3, 24], [0.55, 18]]) litLine(c, [[hx, Y - 76], [hx + Math.sin(a) * l, Y - 76 + Math.cos(a) * l]], 2, ['#050603', '#2c3414', '#7e8a3c']);
    hoardPoly(c, X - s * 2, Y - 72, 0, [[-8, -9], [8, -9], [8, 4], [3, 9], [-6, 8]], PEST.cloth, 2); hoardPoly(c, X - s * 3, Y - 72, 0, [[0, -5], [-s * 26, 11], [-s * 24, 14], [0, 7]], PEST.bone, 2);
    pixEllipse(c, X - s * 4, Y - 74, 4, 4, '#080704'); box(c, X - s * 4 - 1, Y - 75, 2, 2, '#e0c850');
  }), 19, 84))))[i % 2];
  function blightLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 9) + i) * 2), lick = Math.round(Math.sin(Math.floor(t * 10) * 1.7 + i * 2) * 3);
    flame(c, -6, -136, 6, 17 * f + lick, sway - 2, '#8a5a10'); flame(c, 7, -136, 6, 15 * f - lick, sway + 2, '#8a5a10');
    flame(c, 0, -135, 10, 30 * f, sway, '#a87818');
    flame(c, 0, -135, 7, 21 * f, sway * 0.8, '#e8bc3a');
    flame(c, 0, -135, 3.4, 11 * f, sway * 0.5, '#fff4b0');
  }

  /* Scheiterhaufen der Arena (gezeichnet aus js/render.js): kreuzweise geschichtete Scheite, am Pfahl zwei Tote im Leichentuch.
     Gebacken, davor und dahinter Flammen. Breite und Höhe wie bisher; Fuß = (48, 108) */
  let pyrePics = null;
  const pyrePic = () => pyrePics || (pyrePics = bowlPic(makeLayer(96, 112, (c) => {
    const X = 48, Y = 108, T = timber(0, 0, 96, 112), S = timber(0, 0, 96, 112), LOG = bands([[0, '#070403'], [0.25, '#1c100a'], [0.5, '#3c2414'], [0.76, '#7a4a24'], [1, '#d89650']], 11);
    T.path([[X, Y - 10, 4], [X + 1, Y - 60, 3.6], [X, Y - 98, 3]], { seed: 401 });
    T.path([[X - 15, Y - 78, 2.4, 4], [X + 15, Y - 82, 2.4, 4]], { seed: 402 });
    [[36, 6, 0], [30, 15, 1], [32, 24, 0], [23, 32, 1]].forEach(([hw, v, k], i) => {
      if (k) for (let q = -hw + 4; q <= hw - 4; q += 11) T.path([[X + q, Y - v, 5, 16], [X + q + 1, Y - v - 1, 5, 20]], { seed: 410 + i * 9 + q, rough: 0.06, tone: 1.25 });
      else T.path([[X - hw, Y - v, 5, 12], [X, Y - v - 1, 5.4, 12], [X + hw, Y - v + 1, 4.8, 12]], { seed: 404 + i, rough: 0.12 });
    });
    for (const [a, b] of [[-38, -14], [38, 14]]) T.path([[X + a, Y, 3, 22], [X + b, Y - 38, 2.6, 22]], { seed: 440 + a });
    T.paint(c, LOG, { moon: [X, Y - 56], reach: 70, fill: 0.5, rim: 0.9, fire: [X, Y - 40, 50], fireCols: PEST.fire });
    for (const [k, y, l] of [[-1, 90, 52], [1, 86, 50]]) {      // Kopf auf die Brust gesunken, die Füße in den Scheiten
      S.path([[X + k * 13, Y - y, 4.6, 6], [X + k * 12.6, Y - y + 5, 5.2, 6], [X + k * 12.4, Y - y + 9, 3.6, 6]], { seed: 450 + k, rough: 0.06, tone: 1.2 });
      S.path([[X + k * 13, Y - y + 13, 6.4], [X + k * 13.4, Y - y + 22, 7.4], [X + k * 12.6, Y - y + 34, 5.6], [X + k * 12, Y - y + l, 4.4]], { seed: 454 + k, rough: 0.12 });
    }
    S.paint(c, bands([[0, '#0c0704'], [0.25, '#3a2618'], [0.55, '#866644'], [0.8, '#c8a876'], [1, '#f4e0ac']], 10), { moon: [X, Y - 130], reach: 130, fill: 0.8, rim: 0.7, bark: 0.6 });
    dither(c, 0, Y - 62, 96, 40, (x, y) => (y - Y + 62) / 40 + (wyrmNoise(x * 0.2, y * 0.2) - 0.5) * 0.6, bands([[0, '#120904', 0], [0.5, '#120904', 0.4], [1, '#120904', 0.8]], 5), true);      // unten verkohlt
    for (const k of [-1, 1]) for (const v of [72, 56]) { box(c, X + k * 13 - 7, Y - v, 15, 2, '#d0b070'); box(c, X + k * 13 - 7, Y - v + 2, 15, 2, '#120904'); }
    [[33, 6], [30, 24]].forEach(([hw, v]) => { box(c, X - hw, Y - v - 5, hw * 2, 2, '#c07a3a'); });
  }), 24, 54));
  // bare: nur die Form, für den Schatten
  function pestPyre(c, x, G, t, bare) {
    const p = pyrePic(), X = snap(x);
    if (!bare) for (const [d, wd, hh] of [[-14, 22, 58], [15, 22, 52], [0, 26, 74]]) pixFlame(c, X + d, G - 26, wd, hh, t, x + d);
    c.drawImage(p.cv, X - p.ax * 2, G - p.ay * 2, p.cv.width * 2, p.cv.height * 2);
    if (bare) return;
    for (const [d, y, wd, hh] of [[-25, 8, 15, 38], [24, 8, 15, 40], [-10, 24, 14, 32], [10, 22, 14, 30], [0, 6, 16, 28]]) pixFlame(c, X + d, G - y, wd, hh, t * 1.1, x * 0.3 + d);
    for (let i = 0; i < 6; i++) { const q = (t * 0.6 + i / 6 + wyrmHash(i, x | 0)) % 1; box(c, X + Math.sin(q * 6 + i * 2) * 14 + (i - 3) * 6, G - 40 - q * 84, 2, 2, q < 0.5 ? '#ffd070' : '#c85a1e'); }      // Funken
  }
  const blightWarm = () => kirk.warm() || (puffPics(), pestLampPic(0), pyrePic(), [0, 1].forEach((n) => { ratPic(n, 1); ratPic(n, -1); }), false);

  /* =========================================================
     WRACKKÜSTE – Zerbrochene Reiche: das falsche Leuchtfeuer
     Auf der Klippe brennt der Leuchtturm wieder. Sein Feuer hat ein Kriegsschiff auf das Riff gelockt: Es liegt in zwei Hälften,
     im Bruch steht der Mond, und in den Geschützpforten glimmt, was an Bord geblieben ist
     ========================================================= */
  // Bruchstelle, Wasserlinie und Laterne auf der fernen Ebene. In der Arenamitte (Kamera 480) steht der Mond genau im Bruch
  const REEF = { gap: 520, sea: 330, foot: 402, moon: [448, 178, 54], lamp: [930, 151], cliff: 836 };
  const REEF_MOON = REEF.moon[0] + 72;
  const SALT = {
    // Holz im Mondlicht; die oberste Stufe ist das Geisterlicht hinter den Pforten
    hull: [...bands([[0, '#02040a'], [0.16, '#070f1c'], [0.38, '#192f46'], [0.6, '#3c5f78'], [0.82, '#7c9eb0'], [1, '#d6e6e8']], 14), [150, 232, 255, 1]],
    haze: bands([[0, '#0a1422'], [0.4, '#152739'], [0.75, '#284258'], [1, '#4c6c82']], 9),
    sea: bands([[0, '#030812'], [0.3, '#081626'], [0.6, '#143048'], [0.85, '#346078'], [1, '#9cc4d0']], 12),
    rock: bands([[0, '#020409'], [0.25, '#080f1a'], [0.5, '#132234'], [0.75, '#2c465c'], [1, '#7c9cae']], 11),
    tower: bands([[0, '#04070e'], [0.25, '#0f1c2c'], [0.5, '#294056'], [0.78, '#5e7e94'], [1, '#c4d6da']], 12),
    sail: bands([[0, '#050a13'], [0.3, '#15263a'], [0.62, '#3e5c74'], [0.86, '#86a4b2'], [1, '#d0dede']], 10),
    // Strandgut aus der Nähe: Treibholz, Gebein, Segeltuch
    drift: bands([[0, '#030509'], [0.24, '#0c1118'], [0.5, '#232830'], [0.76, '#4e5254'], [1, '#a8a694']], 12),
    bone: bands([[0, '#05070b'], [0.24, '#161d24'], [0.52, '#3a454b'], [0.8, '#737f7c'], [1, '#b4b8a6']], 12),
    cloth: bands([[0, '#070a10'], [0.3, '#232d38'], [0.62, '#5c6a72'], [1, '#c0c8c0']], 9),
    sand: bands([[0, '#030509'], [0.3, '#0c1219'], [0.6, '#1c2630'], [0.85, '#394854'], [1, '#76888e']], 10),
    lamp: bands([[0, '#5a2408'], [0.4, '#c8681a'], [0.75, '#ffb850'], [1, '#fff2b8']], 7),
    fire: bands([[0, '#8a4414', 0], [0.3, '#8a4414', 0.3], [0.7, '#d07a28', 0.46], [1, '#ffbe5c', 0.66]], 7),
    ghost: bands([[0, '#2a7a9a', 0], [0.4, '#2a7a9a', 0.24], [0.75, '#5ab8dc', 0.4], [1, '#b8f0ff', 0.6]], 7),
    line: ['#03060c', '#1c2e40', '#6a8a9c'], iron: ['#04060a', '#28323c', '#8494a0'], wood: ['#04060a', '#2a2e32', '#82837a'], rib: ['#05070b', '#5c6868', '#ccd0bc'],
  };

  /* ---- Das Wrack (relief) ---- Jede Hälfte zählt e vom Bruch ins Schiff hinein, z zum Betrachter, y nach oben. Bug und Heck teilen
     sich Rumpf, Spanten und Decks; der Riss im Holz ist je Plankengang anders tief */
  const WRECK = {
    stern: { s: 116, at: [-66, -72], len: 2.25, dir: -1, yaw: 0.74, pitch: -0.1, roll: 0.13, seed: 3, fill: [-0.42, 0.5, 0.76], box: { x: -276, y: -190, w: 190, h: 150 }, key: [0.86, 0.36, 0.42] },
    bow: { s: 112, at: [74, -66], len: 2.1, dir: 1, yaw: -0.76, pitch: -0.08, roll: -0.2, seed: 11, fill: [0.42, 0.5, 0.76], box: { x: -104, y: -200, w: 190, h: 154 }, key: [-0.86, 0.36, 0.42] },
  };
  const wreckRail = (W, e) => 0.32 + e * e * 0.05 + (W.dir < 0 ? (e > 0.85 ? 0.3 : 0) + (e > 1.55 ? 0.28 : 0) : e > 1.15 ? 0.26 : 0);
  const wreckHalf = (W, e, y) => {      // halbe Breite des Rumpfs
    const b = y < -0.12 ? 0.54 * Math.sqrt(Math.max(0, 1 - ((y + 0.12) / 0.68) ** 2)) : 0.54 - (y + 0.12) ** 2 * 0.13;
    const wale = Math.abs(y + 0.14) < 0.026 || Math.abs(y - 0.19) < 0.022 || Math.abs(y + 0.44) < 0.022 ? 0.02 : 0;
    if (W.dir < 0) return b * (1 - (e > 1.5 && y < 0.05 ? ((e - 1.5) / 0.75) ** 2 * (0.05 - y) * 0.9 : 0)) + wale;
    const l = 2.0 + clamp(y, -0.7, 0.6) * 0.32, q = (e - 0.75) / (l - 0.75);
    return q > 1 ? -0.1 : q > 0 ? b * Math.sqrt(1 - q ** 2.2) + wale : b + wale;
  };
  const wreckTear = (W, y, z) => (z > 0 ? 0.3 : 0.06) + wyrmHash(Math.floor(y / 0.058) + 90, W.seed + (z > 0 ? 0 : 5)) * 0.26 + wyrmNoise(y * 3.2 + W.seed, z > 0 ? 2 : 7) * 0.42;
  const wreckGap = (W, e, y, z) => (z > 0 && e < 1.7 ? wyrmNoise(e * 3.1 + W.seed * 3, y * 4.6 + W.seed) - 0.7 : -1);      // > 0: dort fehlen Planken
  // Geschützpforten [Höhe, erste Lage, Abstand]; der Rest hat Seitenfenster in der Kajüte
  const PORTS = [[-0.28, 0.62, 0.32], [0.04, 0.78, 0.32]];
  function wreckDist(W) {
    return (x, y, z) => {
      const e = x * W.dir, az = Math.abs(z), hw = wreckHalf(W, e, y), side = (az - hw) * 0.72, rail = wreckRail(W, e);
      let shell = Math.max(Math.abs(side + 0.028) - 0.028, (y - rail) * 0.9, -0.8 - y, wreckTear(W, y, z) - e, e - W.len);
      if (shell < 0.3) {
        shell = Math.max(shell, wreckGap(W, e, y, z) * 0.16);
        const bal = e - Math.round(e / 0.09) * 0.09;      // Reling: Lücken zwischen den Stützen
        shell = Math.max(shell, -Math.max(Math.abs(y - rail + 0.085) - 0.045, 0.014 - Math.abs(bal)));
        if (z > 0) for (const [py, e0, st] of PORTS) { const i = clamp(Math.round((e - e0) / st), 0, 3), q = e - e0 - i * st; shell = Math.min(shell, slab(q, y - py - 0.088, side - 0.045, 0.058, 0.009, 0.05)); }
      }
      let d = shell;
      // Decks, Spanten, Kiel, Schott
      for (const [yd, from] of [[0.17, 0.12], [-0.17, 0.0], [-0.5, -0.1]]) d = Math.min(d, Math.max(Math.abs(y - yd - e * e * 0.03) - 0.022, side + 0.05, from + wyrmHash(Math.floor(z / 0.07) + 40, yd * 10 + W.seed | 0) * 0.24 - e, e - W.len + 0.06));
      if (W.dir < 0) d = Math.min(d, Math.max(Math.abs(y - 0.5) - 0.022, side + 0.04, 0.86 - e, e - W.len + 0.06), Math.max(Math.abs(y - 0.82) - 0.022, side + 0.04, 1.56 - e, e - W.len + 0.06), Math.max(Math.abs(e - 0.9) - 0.025, side + 0.04, y - 0.52, 0.17 - y), Math.max(Math.abs(e - 1.6) - 0.025, side + 0.04, y - 0.84, 0.5 - y));
      else d = Math.min(d, Math.max(Math.abs(y - 0.46) - 0.022, side + 0.04, 1.16 - e, e - W.len + 0.2), Math.max(Math.abs(e - 1.2) - 0.025, side + 0.04, y - 0.48, 0.17 - y));
      const i = Math.round(e / 0.155), ee = e - i * 0.155, tall = i < 5 ? 0.24 - wyrmHash(i + 7, W.seed + (z > 0 ? 1 : 2)) * (i < 2 ? 0.8 : 0.34) : 0.2;
      d = Math.min(d, Math.max(Math.abs(side + 0.074) - 0.03, Math.abs(ee) - 0.024, y - tall, -0.05 - e, e - 1.7, -0.8 - y));
      d = Math.min(d, slab(e - W.len / 2 + 0.12, y + 0.8, z, W.len / 2 + 0.1, 0.05, 0.045), Math.max(Math.abs(e - 1.45) - 0.03, side + 0.03, y - 0.17));
      return d * 0.9;
    };
  }
  const wreckTint = (W) => ([x, y, z]) => {
    const e = x * W.dir, hw = wreckHalf(W, e, y), outer = z > 0 && z > hw - 0.022, rail = wreckRail(W, e);
    if (outer && y < rail) {
      for (const [py, e0, st] of PORTS) {
        const i = clamp(Math.round((e - e0) / st), 0, 3), q = Math.abs(e - e0 - i * st), v = Math.abs(y - py);
        if (q < 0.052 && v < 0.056) return wyrmHash(i + 3, W.seed + (py > 0 ? 4 : 9)) > 0.42 ? 400 : 0.02;
        if (q < 0.07 && v < 0.074) return 0.3;
      }
      if (W.dir < 0 && e > 1.62 && y > 0.5) {      // Kajütenfenster
        const q = ((e - 1.62) / 0.19 % 1 + 1) % 1 - 0.5, v = y - 0.68 - (e * e * 0.05 - 0.13);
        if (Math.abs(q) < 0.27 && v > -0.1 && v < 0.1 - q * q * 0.7) return 400;
        if (Math.abs(q) < 0.4 && v > -0.14 && v < 0.15) return 1.1;
      }
    }
    const row = Math.floor(y / 0.058), f = y / 0.058 - row, own = wyrmHash(Math.floor(e * 2.2 + wyrmHash(row, 4) * 3), row + W.seed);
    let k = 0.62 + (own - 0.5) * 0.44 + (wyrmNoise(e * 7, y * 60) - 0.5) * 0.36;
    if (f < 0.2) k *= 0.4;
    if (Math.abs(((e * 2.2 + wyrmHash(row, 4) * 3) % 1) - 0.02) < 0.03) k *= 0.5;      // Stoß der Planken
    if (outer && y > -0.08 && y < 0.155) k *= 1.65;                                      // verblichenes Pfortenband
    k *= 1 - Math.max(0, wyrmNoise(e * 10, y * 1.1 + W.seed) - 0.55) * 1.7;             // Rost und Tang laufen herab
    if (y < -0.42) k *= wyrmNoise(e * 24, y * 24) > 0.62 ? 1.5 : 0.7;                    // Seepocken
    return clamp(k, 0.05, 1.3);
  };
  const wreckForm = (W) => relief({ dist: wreckDist(W), axes: reliefAxes(W), s: W.s, box: W.box, key: W.key, fill: W.fill, fillK: 0.56, tint: wreckTint(W) });
  const wreckStern = wreckForm(WRECK.stern), wreckBow = wreckForm(WRECK.bow);
  const wreckPt = (W, F, e, y, z) => F.pt(REEF.gap + W.at[0], REEF.foot + W.at[1], e * W.dir, y, z);

  // zerrissenes Segel unter einer Rah von (x0, y0) nach (x1, y1); lit = Seite, von der der Mond scheint
  function tornSail(c, x0, y0, x1, y1, len, seed, lit, cols = SALT.sail) {
    const w = x1 - x0;
    dither(c, x0, Math.min(y0, y1), w, len + Math.abs(y1 - y0) + 8, (X, Y) => {
      const u = (X - x0) / w, v = (Y - lerp(y0, y1, u)) / len, n = wyrmNoise(u * 5 + seed, seed), slit = wyrmNoise(u * 13 + seed, v * 1.1 + 4);
      const hem = 0.42 + n * 0.62 + (wyrmHash(X >> 2, seed) - 0.5) * 0.12, pull = Math.abs(u - 0.5) * 2;
      if (v < 0 || v > hem || pull > 1 - v * 0.16 + (wyrmNoise(v * 7, seed) - 0.5) * 0.12 || (slit > 0.7 && v > 0.16)) return null;
      return clamp(0.54 + (lit > 0 ? u - 0.5 : 0.5 - u) * 0.44 + Math.sin(u * 19 + v * 3 + seed) * 0.13 + (hem - v < 0.05 ? 0.16 : 0) - v * 0.12 + (wyrmNoise(X * 0.1, Y * 0.06) - 0.5) * 0.24, 0, 1);
    }, cols);
  }
  // Wanten: Taue laufen von der Mastspitze zur Reling, dazwischen Webeleinen
  function shrouds(c, x, y, x0, x1, yb, n, col, hi) {
    c.lineCap = 'butt'; c.lineWidth = 2; c.strokeStyle = col;
    for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(lerp(x0, x1, i / n), yb); c.stroke(); }
    c.strokeStyle = hi;
    for (let q = 0.24; q < 1; q += 0.11) { c.beginPath(); c.moveTo(lerp(x, x0, q), lerp(y, yb, q)); c.lineTo(lerp(x, x1, q), lerp(y, yb, q)); c.stroke(); }
  }
  // Wrack im Dunst: Rumpf im Umriss, Mast und Rah
  function farWreck(c, x, foot, s, lean, seed, add) {
    const ca = Math.cos(lean), sa = Math.sin(lean), L = 58 * s;
    for (const [dx, hh, wd] of [[-26, 92, 30], [8, 116, 40], [38, 70, 24]]) {
      if (wyrmHash(seed, dx + 60) < 0.2) continue;
      const cut = hh * s * (0.6 + wyrmHash(seed + 1, dx + 60) * 0.4), P = (u, v) => [x + u * s * ca + v * sa, foot + u * s * sa - v * ca];
      litLine(c, [P(dx, 0), P(dx, cut)], 1.8 * s, ['#0e1a2a', '#16283a', '#38546a']);
      if (cut > 50 * s) { const a = P(dx - wd * 0.6, cut * 0.8), b = P(dx + wd * 0.6, cut * 0.72); litLine(c, [a, b], 1.4 * s, ['#0e1a2a', '#16283a', '#38546a']); tornSail(c, Math.min(a[0], b[0]) + 2, a[1], Math.max(a[0], b[0]) - 2, b[1], 34 * s, seed + dx, x < REEF_MOON ? 1 : -1, SALT.haze); }
    }
    dither(c, x - L * 1.3, foot - 48 * s, L * 2.6, 60 * s, (X, Y) => {
      const u = ((X - x) * ca + (Y - foot) * sa) / L, v = (foot - Y) * ca / s + (X - x) * sa / s;
      if (Y > foot || Math.abs(u) > 1.1) return null;
      const top = 15 + u * u * 12 + (u < -0.55 ? 13 : 0) + (u > 0.75 ? 7 : 0) - (wyrmNoise(u * 6 + seed, 3) > 0.6 ? 9 : 0), low = u > 0.7 ? (u - 0.7) * 44 : u < -0.95 ? 12 : -9;
      if (v > top || v < low) return null;
      return clamp(0.34 + add + (top - v < 3 ? 0.3 : 0) - (Math.abs(v - 7) < 2 && Math.floor(u * 9 + 20) % 2 ? 0.24 : 0) + (wyrmNoise(X * 0.1, Y * 0.3) - 0.5) * 0.2, 0, 1);
    }, SALT.haze);
  }
  // Felszacken: kantige Flächen, die Seite zum Mond hin hell, oben nass glänzend
  function crags(c, x0, x1, bottom, top, seed, cols, lx, add = 0, big = 1) {
    const at = perLine((x) => { const a = Math.abs(((x + wyrmNoise(x * 0.02, seed) * 40) / 34 % 1) - 0.4), b = Math.abs(((x + 400) / 13 + wyrmNoise(x * 0.05, seed + 3) * 1.6) % 1 - 0.5); return top(x) + a * 26 + b * 9 - 12; });
    let hi = 1e9; for (let x = x0; x < x1; x += 2) hi = Math.min(hi, at(x + 1));
    dither(c, x0, hi - 2, x1 - x0, bottom - hi + 2, (X, Y) => {
      const d = Y - at(X), s = X < lx ? 1 : -1;
      if (d < 0) return null;
      const u = (X * 0.075 + Y * 0.03 * s) / big + wyrmNoise(X * 0.03, Y * 0.03 + seed) * 1.6, v = (Y * 0.045 - X * 0.02 * s) / big, i = Math.floor(u), own = wyrmHash(i, Math.floor(v + wyrmHash(i, seed) * 3) + seed), slope = (at(X + 4 * s) - at(X - 4 * s)) * 0.045;
      return clamp(0.34 + slope + (own - 0.5) * 0.34 + (d < 3 ? 0.3 : 0) - Math.min(0.3, d * 0.008 / big) - (Math.abs(u - i - 0.04) < 0.06 ? 0.16 : 0) + (wyrmNoise(X * 0.13, Y * 0.16) - 0.5) * 0.3 + add, 0, 1);
    }, cols);
  }

  function shoreSky(c, w, h) {
    const [mx, my, mr] = REEF.moon;
    dither(c, 0, 0, w, h, (x, y) => y / 360 + (wyrmNoise(x * 0.006, y * 0.017 + 5) - 0.5) * 0.26, bands([
      [0, '#04060d'], [0.3, '#0a1322'], [0.6, '#14263a'], [0.85, '#264258'], [1, '#41657c'],
    ], 13));
    stars(c, w, 30, 401, ['#1c2838', '#445a70', '#a0b8c8'], h * 0.28);
    halo(c, mx, my, 320, [[0, '#d4e8f4', 0.5], [0.22, '#7ea6c0', 0.28], [0.55, '#3a5c7a', 0.13], [1, '#1a2c44', 0]], 10);
    disc(c, mx, my, mr, [[0, '#fbfffa'], [0.4, '#dcebee'], [0.75, '#a8c0cc'], [1, '#64809a']]);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {
      const n = wyrmNoise(x * 0.05 + 23, y * 0.055 + 12) * 0.7 + wyrmNoise(x * 0.13, y * 0.13 + 4) * 0.3;
      return Math.hypot(x - mx, y - my) > mr - 3 || n < 0.53 ? null : (n - 0.53) * 4.4;
    }, bands([[0, '#a8c0c8', 0.5], [1, '#7894a6', 0.85]], 4));
    // Sturmwolken, vom Wind schräg gezogen; um den Mond aufgerissen, ihr Rand leuchtet
    const storm = (x, y) => wyrmNoise(x * 0.0062 + y * 0.013, y * 0.03 + 61) * 0.62 + wyrmNoise(x * 0.024 + y * 0.03, y * 0.08 + 9) * 0.38;
    dither(c, 0, 0, w, 330, (x, y) => {
      const d = Math.hypot(x - mx, (y - my) * 1.25), k = (storm(x, y) - 0.42) * 3.8 * Math.min(1, (330 - y) / 120) * clamp((d - mr * 0.72) / 84, 0, 1);
      return k <= 0 ? null : clamp(k, 0, 1);
    }, bands([[0, '#1a2c42', 0.16], [0.4, '#0c1626', 0.55], [1, '#050912', 0.9]], 9));
    dither(c, 0, 0, w, 330, (x, y) => {
      const d = Math.hypot(x - mx, y - my), e = storm(x, y) - storm(x - (x - mx) / (d + 1) * 8, y - (y - my) / (d + 1) * 8);
      return d < mr || e < 0.035 ? null : clamp(e * 9 * Math.exp(-d / 190), 0, 1);
    }, bands([[0, '#6a90aa', 0], [0.4, '#7ea4ba', 0.3], [1, '#d8ecf0', 0.7]], 6));
    const rc = mulberry32(402);
    for (let i = 0; i < 7; i++) shaft(c, 30 + i * 146 + rc() * 50, 150, 44 + rc() * 30, 200, -62, '#7c9cb4', 0.1);      // Regenschleier
  }
  // Wetterleuchten hinter dem Wrack: ein verästelter Blitz, dazu glimmt die Wolke auf
  function shoreSkyFx(c, t, ox, oy) {
    flyers(c, t, ox, oy, { n: 7, y0: 120, y1: 250, sp: 34, size: 2, flap: 3, col: '#0a1420', seed: 17 });
    const P = 6.7, n = Math.floor(t / P), q = t - n * P;
    if (q > 0.42) return;
    const x0 = ox + [150, 700, 260, 640, 60][n % 5] + ((n * 53) % 50), rng = mulberry32(n * 13 + 7), a = q < 0.07 || (q > 0.12 && q < 0.2) ? 1 : 0.4 * (1 - q / 0.42);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [k, rad] of [[0.1, 130], [0.12, 80], [0.14, 44]]) { c.globalAlpha = stepped(k * a); pixEllipse(c, x0, oy + 74, rad * 1.7, rad * 0.5, '#8ab0d8'); }
    if (q < 0.22) {
      const fork = (x, y, end, wd, dx) => {
        while (y < end) {
          const nx = x + (rng() - 0.5) * 26 + dx, ny = y + 8 + rng() * 14;
          for (let k = 0; k < ny - y; k += 2) box(c, lerp(x, nx, k / (ny - y)), y + k, wd, 2, wd > 2 ? '#e8f4ff' : '#9cc4e8');
          if (wd > 2 && rng() < 0.24) fork(nx, ny, ny + 40 + rng() * 60, 2, rng() < 0.5 ? -7 : 7);
          x = nx; y = ny;
        }
      };
      c.globalAlpha = a; fork(x0, oy + 80, oy + 330, 4, 0);
    }
    c.restore();
  }
  const stepped = (a) => Math.round(a * 40) / 40;

  let ghostPorts = [], reefFoam = [], wreckHung = [], wreckLamp = [0, 0];
  function shoreFar(c, w, h) {
    const { gap, sea, foot, lamp, cliff } = REEF, MX = REEF_MOON, r = mulberry32(409), S = WRECK.stern, B = WRECK.bow;
    ghostPorts = []; reefFoam = []; wreckHung = [];
    // See: zum Horizont hin feiner gerippelt, unter dem Mond hell
    dither(c, 0, sea, w, h - sea, (x, y) => {
      const q = (y - sea) / 90, k = 0.14 + q * 1.1, n = wyrmNoise(x * 0.022 / k, y * 0.22 / Math.sqrt(k)) * 0.65 + wyrmNoise(x * 0.07 / k + 9, y * 0.5) * 0.35;
      const path = Math.exp(-(((x - MX) / (70 + q * 90)) ** 2));
      return clamp(0.5 - q * 0.26 + (n - 0.5) * (0.5 + path * 0.7) + path * 0.2 + (y < sea + 3 ? 0.24 : 0), 0, 1);
    }, SALT.sea);
    // Schiffsfriedhof am Horizont: Das Feuer brennt nicht zum ersten Mal
    for (const [x, y, s, a, k] of [[66, 8, 0.62, -0.2, 1], [176, 4, 0.46, 0.16, 2], [806, 6, 0.5, -0.14, 5], [1040, 8, 0.6, 0.12, 7]]) farWreck(c, x, sea + y, s, a, k, 0.12);
    dither(c, 0, sea - 40, w, 90, (x, y) => 1 - Math.abs(y - sea - 6) / 44 + (wyrmNoise(x * 0.012, y * 0.05 + 3) - 0.5) * 0.9, bands([[0, '#4c6c84', 0], [0.5, '#4c6c84', 0.2], [1, '#7698ac', 0.4]], 6), true);
    farWreck(c, 118, sea + 34, 1.15, 0.2, 13, -0.08);
    // Klippe und Leuchtturm
    crags(c, cliff - 14, w, h, (x) => 296 + 84 * clamp(1 - (x - cliff + 14) / 46, 0, 1) ** 1.6 - Math.sin(x * 0.03) * 6 + (Math.abs(x - lamp[0]) < 36 ? 0 : 5), 3, SALT.rock, MX, 0, 1.7);
    crags(c, cliff - 56, w, h, (x) => 396 - 44 * clamp((x - cliff + 50) / 150, 0, 1) - Math.sin(x * 0.045) * 9, 8, SALT.rock, MX, -0.03, 1.3);
    { const [lx, ly] = lamp, base = 282, H = base - ly - 10;
      rotunda(c, {
        x: lx, foot: base, h: H, rad: 34, cols: SALT.tower, key: [-0.86, 0.3, 0.32], lean: 0, tilt: 0.14,
        R: (v) => (v > H - 5 ? 27 : v > H - 9 ? 23 : v < 10 ? 28 : 24 - v / H * 7),
        tex: (a, v, q) => {
          if (v > H - 9 || v < 10) return 0.55;
          if (Math.abs(a - 0.1) < 0.16 && [30, 66].some((k) => Math.abs(v - k) < 7)) return [0.02];
          return masonry(a * q + 300, v + 500, 11, 7, 6, 0.4) + (Math.floor((v + a * 9) / 24) % 2 ? 0.24 : -0.06) - Math.max(0, wyrmNoise(a * 7, v * 0.03) - 0.56) * 1.4;
        },
      });
      dither(c, lx - 13, ly - 12, 26, 24, (X, Y) => (Math.abs(((X - lx + 40) % 8) - 4) < 1.2 ? 0 : 1 - Math.hypot(X - lx, Y - ly) / 26), SALT.lamp);
      for (const s of [-1, 0, 1]) box(c, lx + s * 13 - 1, ly - 13, 2, 26, '#05080e');
      for (let k = -26; k <= 26; k += 6) box(c, lx + k, ly + 4, 2, 9, '#0a1220'); box(c, lx - 28, ly + 3, 56, 2, '#6c8ca0');
      dither(c, lx - 20, ly - 34, 40, 22, (X, Y) => { const q = (Y - ly + 34) / 22, u = (X - lx) / (3 + 16 * Math.sqrt(q)); return Math.abs(u) > 1 ? null : 0.5 - u * 0.36; }, SALT.tower);
      box(c, lx - 1, ly - 46, 2, 14, '#4c6a80'); box(c, lx - 5, ly - 42, 10, 2, '#4c6a80');
      for (const k of [30, 66]) { box(c, lx + 1, base - k - 5, 4, 9, '#d07a28'); box(c, lx + 1, base - k - 1, 4, 3, '#ffc868'); }
      dither(c, lx - 90, ly - 60, 180, 190, (X, Y) => { const d = Math.hypot(X - lx, Y - ly); return d > 88 ? null : (1 - d / 88) ** 1.8; }, SALT.fire, true);
      // Haus der Plünderer unter dem Turm
      crags(c, lx + 26, lx + 104, 340, () => 285, 5, SALT.rock, MX, 0.16, 1.7);
      hoardPoly(c, lx + 62, 283, 0, [[-26, 6], [-26, -20], [-30, -20], [-8, -38], [16, -38], [32, -20], [28, -20], [28, 6]], SALT.line); box(c, lx + 52, 270, 6, 6, '#ffb850'); box(c, lx + 72, 270, 6, 6, '#c8681a');
      dither(c, lx, 226, 130, 120, (X, Y) => { const d = Math.hypot(X - lx - 64, (Y - 278) * 1.2); return d > 60 ? null : (1 - d / 60) ** 1.6 * 0.7; }, SALT.fire, true);
      for (let k = 0; k < 11; k++) { box(c, cliff + 20 + k * 6, 346 - k * 6, 10, 2, '#4c5c64'); if (k % 2) box(c, cliff + 22 + k * 6, 334 - k * 6, 2, 12, '#22303c'); }      // Stiege im Fels
    }

    // Masten zuerst, der Rumpf verdeckt ihren Fuß
    const T = timber(0, 0, w + 2, h), Ps = (e, y, z) => wreckPt(S, wreckStern, e, y, z), Pb = (e, y, z) => wreckPt(B, wreckBow, e, y, z);
    const mast = (a, b, r0, seed) => T.path([[a[0], a[1], r0], [(a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2, r0 * 0.84], [b[0], b[1], r0 * 0.6]], { seed, rough: 0.08 });
    const s1 = Ps(0.62, 0.1, 0), s2 = Ps(1.42, 0.5, 0), b1 = Pb(0.92, 0.1, 0), t1 = [s1[0] - 30, 92], t2 = [s2[0] - 32, 106], u1 = [b1[0] + 42, 84];
    const prow = Pb(1.95, 0.34, 0), sprit = [prow[0] + 92, prow[1] - 44];
    const on = (a, b, q, d = 0) => [lerp(a[0], b[0], q) + d, lerp(a[1], b[1], q)];
    shrouds(c, ...on(s1, t1, 0.8), s1[0] - 40, s1[0] + 6, s1[1] - 14, 4, '#0a1626', '#1c3044'); shrouds(c, ...on(s2, t2, 0.8), s2[0] - 44, s2[0] - 4, s2[1] - 12, 4, '#0a1626', '#1c3044');
    shrouds(c, ...on(b1, u1, 0.82), b1[0] - 8, b1[0] + 48, b1[1] - 18, 4, '#0a1626', '#1c3044');
    for (const [p, q, sag] of [[t1, t2, 12], [u1, sprit, 26], [on(b1, u1, 0.6), sprit, 18], [t2, [t2[0] - 62, 236], 10], [t1, [gap - 34, 262], -16]]) { c.strokeStyle = '#16283a'; c.lineWidth = 2; c.beginPath(); c.moveTo(...p); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag, ...q); c.stroke(); }
    mast(s1, t1, 6, 501); mast(s2, t2, 5, 503); mast(b1, u1, 6, 505); mast(Pb(1.6, 0.36, 0), sprit, 5, 507);
    const yard = (p, l, r1, a, seed) => { const d = [Math.cos(a) * l, Math.sin(a) * l], k = [Math.cos(a) * r1, Math.sin(a) * r1]; T.path([[p[0] - d[0], p[1] - d[1], 1.8, 4], [p[0], p[1], 3.4, 4], [p[0] + k[0], p[1] + k[1], 1.8, 4]], { seed, rough: 0.06 }); return [[p[0] - d[0], p[1] - d[1]], [p[0] + k[0], p[1] + k[1]]]; };
    const y1 = yard(on(s1, t1, 0.72), 66, 48, -0.1, 511), y2 = yard(on(s1, t1, 0.98), 36, 30, -0.06, 513), y3 = yard(on(s2, t2, 0.78), 44, 34, -0.18, 515), y4 = yard(on(b1, u1, 0.74), 46, 72, 0.16, 517), y5 = yard(on(b1, u1, 1), 28, 40, 0.1, 519);
    for (const [[p, q], l, k, a, b, s] of [[y1, 66, 3, 0.06, 0.62, 1], [y2, 34, 8, 0.1, 0.94, 1], [y3, 56, 14, 0.05, 0.9, 1], [y4, 72, 21, 0.4, 0.96, -1], [y5, 36, 27, 0.08, 0.7, -1]]) {
      const P = [lerp(p[0], q[0], a), lerp(p[1], q[1], a)], Q = [lerp(p[0], q[0], b), lerp(p[1], q[1], b)];
      tornSail(c, P[0], P[1] + 2, Q[0], Q[1] + 2, l, k, s);
    }
    T.paint(c, SALT.hull.slice(0, 14), { moon: [MX, REEF.moon[1]], reach: 420, fill: 0.24, rim: 1 });
    // Krähennest mit einem, der nicht herabkam
    { const [x, y] = on(b1, u1, 0.88); hoardPoly(c, x, y, 0.12, [[-14, -10], [14, -10], [10, 4], [-10, 4]], SALT.line, 2); pixEllipse(c, x + 2, y - 15, 4, 4, '#54707e'); litLine(c, [[x + 8, y - 6], [x + 17, y + 6]], 2, SALT.line); }

    wreckStern.draw(c, gap + S.at[0], foot + S.at[1], SALT.hull); wreckBow.draw(c, gap + B.at[0], foot + B.at[1], SALT.hull);
    // Geisterlicht im aufgerissenen Bauch und an den Pforten
    const cold = (x, y, rad, k) => dither(c, x - rad, y - rad, rad * 2, rad * 2, (a, b) => { const q = Math.hypot(a - x, b - y) / rad; return q > 1 ? null : (1 - q) ** 1.5 * k; }, SALT.ghost, true);
    for (const [p, k] of [[Ps(0.5, -0.34, 0), 0.9], [Pb(0.5, -0.32, 0), 0.8]]) { cold(p[0], p[1], 48, k); ghostPorts.push([snap(p[0]), snap(p[1]), 40, 26, r() * 9, 1]); }
    for (const [W, P] of [[S, Ps], [B, Pb]]) for (const [py, e0, st] of PORTS) for (let i = 0; i < 4; i++) {
      if (wyrmHash(i + 3, W.seed + (py > 0 ? 4 : 9)) <= 0.42 || (W.dir > 0 && i > 2)) continue;
      const e = e0 + i * st, [x, y] = P(e, py, wreckHalf(W, e, py)); cold(x, y, 18, 0.6); ghostPorts.push([snap(x), snap(y), 12, 9, r() * 9, 0]);
    }
    { const [x, y] = Ps(1.95, 0.72, wreckHalf(S, 1.95, 0.7)); cold(x, y, 34, 0.6); ghostPorts.push([snap(x), snap(y), 30, 13, 4, 0]); }
    // Anker am Kettenrest
    { const [ax, ay] = Pb(1.42, 0.0, 0.5); litLine(c, [[ax, ay], [ax + 2, ay + 38]], 1.6, SALT.line); litLine(c, [[ax + 2, ay + 36], [ax + 3, ay + 62]], 3, SALT.line); litLine(c, [[ax - 10, ay + 54], [ax - 4, ay + 63], [ax + 3, ay + 65], [ax + 10, ay + 62], [ax + 15, ay + 53]], 2.6, SALT.line); litLine(c, [[ax - 6, ay + 42], [ax + 10, ay + 41]], 2, SALT.line); }
    const hung = (p, L, seed, k) => wreckHung.push({ cv: hangPic('man', L, p[0] < MX ? 60 : -60, -40, seed, 0.62, { rope: '#22384c', body: SALT.sail.slice(0, 9), noose: '#5c7c90' }), x: snap(p[0]), y: snap(p[1]), s: seed, k });
    hung([lerp(y1[0][0], y1[1][0], 0.78), lerp(y1[0][1], y1[1][1], 0.78)], 20, 2, 0.6); hung([lerp(y1[0][0], y1[1][0], 0.93), lerp(y1[0][1], y1[1][1], 0.93)], 32, 5, 0.5); hung([lerp(y4[0][0], y4[1][0], 0.16), lerp(y4[0][1], y4[1][1], 0.16)], 26, 4, 0.5);
    wreckLamp = [snap(sprit[0]), snap(sprit[1])];

    // Riff vor dem Rumpf, Gischt in den Fugen
    const reef = (x) => foot + 6 - 26 * Math.exp(-(((x - gap) / 50) ** 2)) - 17 * Math.exp(-(((x - 350) / 60) ** 2)) - 22 * Math.exp(-(((x - 676) / 62) ** 2)) - 10 * Math.exp(-(((x - 250) / 30) ** 2)) - 14 * Math.exp(-(((x - 782) / 24) ** 2));
    dither(c, 210, foot - 24, 620, 60, (x, y) => { const d = y - reef(x) - 6 + (wyrmNoise(x * 0.09, 4) - 0.5) * 16; return d < 0 ? null : clamp(0.92 - d * 0.05 + (wyrmNoise(x * 0.07, y * 0.3) - 0.5) * 0.9, 0, 1); }, bands([[0, '#0a1a2a', 0], [0.4, '#2c5068', 0.5], [0.75, '#7aa2b4', 0.8], [1, '#e4f2f4', 0.95]], 8));
    crags(c, 226, 816, foot + 10, (x) => reef(x) + 6 + (wyrmNoise(x * 0.03, 8) - 0.5) * 16, 21, SALT.rock, MX, 0.04);
    for (const x of [252, 352, 452, 520, 596, 678, 782]) reefFoam.push([x, snap(reef(x)) + 2, r() * 7, 0.7 + r() * 0.6]);
    reefFoam.push([cliff - 30, 390, 2, 1.2], [cliff - 6, 378, 5, 1]);
    dither(c, 0, 346, w, 80, (x, y) => 1 - Math.abs(y - 404) / 46 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.9, bands([[0, '#5a7e94', 0], [0.5, '#5a7e94', 0.12], [1, '#8cb0c0', 0.3]], 6), true);
  }

  let lampGlow = null;
  const lampPic = () => lampGlow || (lampGlow = makeLayer(200, 200, (c) => halo(c, 100, 100, 99, [[0, '#ffb050', 0.6], [0.2, '#e8822c', 0.34], [0.5, '#a8501a', 0.14], [1, '#6a300e', 0]], 10), null).c);
  let ghostGlow = null;
  const ghostPic = () => ghostGlow || (ghostGlow = makeLayer(80, 80, (c) => halo(c, 40, 40, 39, [[0, '#b0f0ff', 0.8], [0.25, '#4aa8d0', 0.42], [0.6, '#2a7a9a', 0.14], [1, '#1a4a6a', 0]], 9), null).c);
  // Lichtkegel des Leuchtturms: dreht sich, steht kurz zum Betrachter hin und fährt dann über die See
  function lampBeam(c, x, y, t) {
    const a = t * 0.42, side = Math.cos(a), face = Math.sin(a);      // face > 0: zum Betrachter
    const L = 900 * Math.abs(side), dir = side < 0 ? -1 : 1, power = 0.5 + 0.5 * Math.max(0, face + 0.3) / 1.3;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [k, col] of [[1, '#ff9a3a'], [0.62, '#ffb860'], [0.28, '#ffe0a0']]) for (let d = 14; d < L; d += 8) {
      const q = d / 900, hw = snap((5 + d * (0.05 + 0.12 * Math.max(0, face))) * k), X = x + dir * d;
      if (X < -8 || X > VIEW_W + 8) continue;
      c.globalAlpha = Math.round(170 * power * (1 - q) * clamp((L - d) / (L * 0.7 + 1), 0, 1)) / 1000;
      box(c, X, y + d * 0.075 - hw, 8, Math.max(2, hw * 2), col);
    }
    const f = Math.max(0, face) ** 6;      // Blendung, wenn das Licht herschaut
    const g = snap(100 + f * 90); c.globalAlpha = stepped(0.55 + f * 0.45); c.drawImage(lampPic(), snap(x) - g, snap(y) - g, g * 2, g * 2);
    c.restore();
    box(c, x - 4, y - 5, 8, 10, flick(t, 3) > 0.9 ? '#fffbe0' : '#ffe8a0');
  }
  function shoreFarFx(c, t, ox, oy) {
    const { sea, foot, lamp, moon } = REEF;
    lampBeam(c, ox + lamp[0], oy + lamp[1], t);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, rx, ry, s, big] of ghostPorts) {
      const p = Math.round((0.5 + 0.5 * Math.sin(t * 0.8 + s * 2)) * 5) / 5;
      c.globalAlpha = (big ? 0.2 : 0.4) + p * 0.3; c.drawImage(ghostPic(), snap(ox + x) - snap(rx * 2.2), snap(oy + y) - snap(ry * 2.2), snap(rx * 2.2) * 2, snap(ry * 2.2) * 2);
    }
    for (let k = 0; k < 30; k++) {      // Mondstraße, nur wo offenes Wasser ist
      const y = sea + 4 + k * 2, wob = snap(Math.sin(t * 1.7 + k * 1.7) * (3 + k * 0.6)), len = 20 + k * 1.1 + Math.sin(t * 2.4 + k * 2.3) * 14;
      if (y > foot - 24) break;
      c.globalAlpha = 0.36 * (1 - k / 44); box(c, moon[0] - len / 2 + wob, oy + y, len, 2, k % 3 ? '#7ca4bc' : '#e0f2f8');
    }
    c.restore();
    for (let i = 0; i < 34; i++) {      // Schaumkronen auf der offenen See
      const q = ((i * 37) % 60) / 60, y = sea + 8 + q * 56, x = ox + ((i * 211 + t * (6 + q * 16)) % 1180) - 30, ph = (t * 0.4 + i * 0.31) % 1, wx = x - ox;
      if (ph > 0.7 || (wx > 226 && wx < 1200) || x < -20 || x > VIEW_W) continue;
      box(c, x, oy + y, (4 + q * 12) * Math.sin(ph / 0.7 * Math.PI), 2, ph < 0.35 ? '#a8c8d4' : '#4c7086');
    }
    for (const o of wreckHung) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
    { const x = snap(ox + wreckLamp[0] + Math.sin(t * 1.3) * 3), y = oy + wreckLamp[1];      // Laterne am Bugspriet
      box(c, x, y, 2, 10, '#22384c'); box(c, x - 4, y + 10, 10, 12, '#0a1420'); box(c, x - 2, y + 12, 6, 8, flick(t, 4) > 0.88 ? '#c8f8ff' : '#6cc4e4');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; c.drawImage(ghostPic(), x - 39, y - 24, 80, 80); c.restore(); }
    for (const [x, y, s, k] of reefFoam) {      // Brecher schlagen gegen das Riff
      const q = ((t * 0.24 + s) % 1) / 0.42;
      if (q > 1 || ox + x < -60 || ox + x > VIEW_W + 60) continue;
      for (let i = 0; i < 26; i++) {
        const a = wyrmHash(i, s * 10 | 0), b = wyrmHash(i + 40, s * 10 | 0), px = (a - 0.5) * 60 * k * (0.4 + q), py = (26 + b * 34) * k * Math.sin(Math.min(1, q * (1 + a * 0.2)) * Math.PI) * (1 - Math.abs(a - 0.5) * 1.3);
        if (py < 3) continue;
        const z = q < 0.45 && b < 0.6 ? 4 : 2; box(c, ox + x + px, oy + y + 6 - py, z, z, b < 0.4 ? '#e8f4f6' : b < 0.75 ? '#9cc0ce' : '#5a8298');
      }
    }
  }

  /* ---- Mittelebene: der Strand der Strandräuber ----
     Galionsfigur (relief): eine Betende in geschnitztem Gewand, die Krone aus Korallen, der Leib läuft in eine Volute aus */
  function figureDist(px, y, z) {
    const x = Math.abs(px), join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    const fold = 0.03 * Math.sin(Math.atan2(px, z + 0.25) * 12 + y) * clamp((0.2 - y) * 2, 0, 1);
    let d = bone(0, 0.36, -0.04, 0.24, 0, -0.1, -0.06, 0.22);
    d = join(d, bone(0, -0.1, -0.06, 0.25, 0, -1.1, -0.2, 0.33) - fold, 0.2);
    d = join(d, bone(0.12, 0.47, -0.05, 0.12, 0.3, 0.4, -0.05, 0.1), 0.08);
    d = join(d, bone(0, 0.5, -0.02, 0.09, 0, 0.8, 0.03, 0.085), 0.05);
    // Haar: glatt am Scheitel, in Strähnen hinter die Schultern
    d = Math.min(d, wyrmBall(x, y - 1.05, z + 0.08, 0.235, 0.25, 0.235)); d = join(d, bone(0.18, 1.0, -0.1, 0.1, 0.3, 0.2, -0.2, 0.07) + Math.sin(y * 24) * 0.012, 0.04);
    let f = ball(0, 0.98, 0.07, 0.175, 0.255, 0.18);
    f = carve(f, ball(0.075, 1.0, 0.27, 0.06, 0.035, 0.06), 0.02); f = join(f, bone(0, 1.03, 0.24, 0.018, 0, 0.92, 0.28, 0.034), 0.02); f = carve(f, ball(0, 0.83, 0.25, 0.055, 0.016, 0.05), 0.01);
    d = Math.min(d, f);
    d = Math.min(d, Math.max(Math.abs(Math.hypot(x, z + 0.05) - 0.215) - 0.02, Math.abs(y - 1.2) - 0.035));      // Reif mit drei Zacken
    for (const [a, z0, l] of [[0, 0.16, 0.2], [0.15, 0.1, 0.15]]) d = Math.min(d, bone(a, 1.2, z0, 0.04, a * 1.2, 1.22 + l, z0, 0.01));
    // Ärmel, vor der Brust gefaltete Hände
    d = join(d, bone(0.33, 0.38, -0.03, 0.09, 0.34, 0.04, 0.14, 0.09), 0.04);
    d = Math.min(d, bone(0.34, 0.04, 0.14, 0.095, 0.07, 0.34, 0.36, 0.055));
    d = Math.min(d, bone(0.035, 0.32, 0.37, 0.05, 0.015, 0.56, 0.36, 0.026));
    return d * 0.86;
  }
  const figurehead = relief({
    dist: figureDist, axes: reliefAxes({ yaw: -0.42, pitch: -0.02, roll: 0.15 }), s: 80, box: { x: -76, y: -124, w: 76, h: 112 }, key: [0.8, 0.42, 0.42], fill: [-0.7, 0.2, 0.7], fillK: 0.36,
    tint([x, y, z]) {
      const face = y > 0.76 && z > 0.12, grain = Math.abs(wyrmNoise(x * 6 + z * 5, y * 1.3 + 4) - 0.5) < 0.05 ? 0.6 : 1, crack = Math.abs(wyrmNoise(x * 3 + z * 2 + 8, y * 1.1) - 0.52) < 0.014 ? 0.3 : 1;
      if (y > 1.16) return 1.25;
      if (face) return Math.abs(x) > 0.02 && Math.abs(x) < 0.12 && Math.abs(y - 1.0) < 0.016 ? 0.2 : 1.05;
      const hair = y > 0.2 && z < 0.02 && Math.abs(x) > 0.1 ? 0.5 : 1, weed = wyrmNoise(x * 9 + 4, y * 1.6 + z * 6) > 0.68 ? 0.45 : 1;
      return clamp(0.8 * grain * crack * hair * weed * (Math.abs(y - 0.12) < 0.03 ? 1.4 : 1), 0.05, 1.3);
    },
  });
  /* Schädel des Seeungeheuers (relief): flache Stirn, lange Schnauze, die Zähne greifen ineinander */
  function maulerDist(px, y, z) {
    const x = Math.abs(px), join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    let d = ball(0, 0.16, -0.4, 0.46, 0.34, 0.5);
    d = join(d, bone(0, 0.1, 0, 0.3, 0, -0.05, 1.5, 0.15), 0.2); d = join(d, ball(0, -0.05, 1.56, 0.24, 0.14, 0.2), 0.08);
    d = join(d, bone(0.24, 0.36, 0.26, 0.07, 0.46, 0.4, -0.5, 0.11), 0.07); d = join(d, bone(0.4, -0.02, 0.2, 0.09, 0.56, -0.04, -0.6, 0.12), 0.08);
    d = carve(d, ball(0.38, 0.2, 0.06, 0.18, 0.15, 0.2), 0.05); d = carve(d, ball(0.5, 0.18, -0.46, 0.16, 0.12, 0.17), 0.04); d = carve(d, ball(0.12, 0.08, 1.52, 0.07, 0.08, 0.13), 0.03);
    d = join(d, bone(0, 0.44, -0.3, 0.07, 0, 0.62, -0.86, 0.02), 0.08);      // Scheitelkamm
    let j = bone(0.5, -0.12, -0.5, 0.11, 0.28, -0.46, 0.5, 0.1); j = join(j, bone(0.28, -0.46, 0.5, 0.1, 0.06, -0.62, 1.5, 0.08), 0.06);
    d = Math.min(d, j);
    if (z > 0.1 && z < 1.8) {
      const i = Math.round((z - 0.3) / 0.17), q = 0.3 + clamp(i, 0, 7) * 0.17, xs = lerp(0.27, 0.13, (q - 0.3) / 1.2), l = 0.13 + (i % 3 === 0 ? 0.1 : 0);
      d = Math.min(d, bone(xs, -0.06 - q * 0.04, q, 0.036, xs * 1.1, -0.1 - q * 0.04 - l, q + 0.02, 0.006), bone(xs * 0.96, -0.36 - q * 0.14, q + 0.08, 0.034, xs * 1.05, -0.2 - q * 0.14, q + 0.09, 0.006));
    }
    return d * 0.86;
  }
  const mauler = relief({
    dist: maulerDist, axes: reliefAxes({ yaw: 0.98, pitch: -0.1, roll: 0.05 }), s: 68, box: { x: -128, y: -60, w: 116, h: 58 }, key: [-0.6, 0.66, 0.44], fill: [0.3, 0.2, 0.9], fillK: 0.24,
    tint([x, y, z]) {
      return (0.72 + 0.36 * wyrmNoise(z * 5 + x * 3, y * 7)) * (Math.abs(wyrmNoise(z * 2.6 + 7, y * 3.4 + x * 2) - 0.5) < 0.018 ? 0.45 : 1) * (y < -0.36 ? 0.7 : 1) * (Math.hypot((Math.abs(x) - 0.38) / 0.18, (y - 0.2) / 0.15, (z - 0.06) / 0.2) < 1.04 ? 0.2 : 1);
    },
  });
  // Fass, stehend oder (a) geneigt; Reifen aus Eisen
  function cask(c, x, base, hh, a, cols = SALT.drift, mx = 664) {
    const hw = hh * 0.4, ca = Math.cos(a), sa = Math.sin(a), s = x < mx ? 1 : -1;
    dither(c, x - hh, base - hh * 1.15, hh * 2, hh * 1.3, (X, Y) => {
      const dx = X - x, dy = base - Y - hw * Math.abs(sa), v = (dy * ca + dx * sa) / hh, u = (dx * ca - dy * sa) / (hw * (0.82 + 0.18 * Math.sin(clamp(v, 0, 1) * Math.PI)));
      if (v < 0 || v > 1 || Math.abs(u) > 1 || Y > base + 3) return null;
      if (Math.abs(v - 0.2) < 0.045 || Math.abs(v - 0.8) < 0.045) return clamp(0.4 + u * s * 0.4, 0, 1);
      if (v > 0.965) return 0.7;
      return clamp(0.44 + u * s * 0.34 - u * u * 0.2 + (Math.abs(((Math.asin(u) * 2.6 + 9) % 1) - 0.5) > 0.42 ? -0.26 : 0) + (wyrmNoise(X * 0.2, Y * 0.06) - 0.5) * 0.3, 0, 1);
    }, cols);
  }

  let shoreHung = [], strandLamps = [], gulls = [];
  function shoreMid(c, w, h) {
    const r = mulberry32(419), base = GROUND_Y - 6, MX = REEF.moon[0] + 216, D = SALT.drift;
    shoreHung = []; strandLamps = []; gulls = [];
    // auslaufende See, darüber die Kämme der Brecher
    dither(c, 0, base - 40, w, 44, (x, y) => {
      const q = (y - base + 40) / 40, n = wyrmNoise(x * 0.016, y * 0.24) * 0.6 + wyrmNoise(x * 0.05, y * 0.4 + 5) * 0.4, path = Math.exp(-(((x - MX) / 130) ** 2));
      return clamp(0.4 + (n - 0.5) * 0.8 + path * 0.16 - q * 0.08, 0, 1);
    }, SALT.sea);
    for (const [y0, th, s] of [[base - 33, 5, 3], [base - 21, 7, 9]]) {
      const crest = perLine((x) => y0 + Math.sin(x * 0.011 + s) * 4 + (wyrmNoise(x * 0.04, s) - 0.5) * 6), on = perLine((x) => clamp((wyrmNoise(x * 0.012, s + 20) - 0.36) * 3.4, 0, 1));
      dither(c, 0, y0 - 14, w, 40, (x, y) => { const d = y - crest(x), k = on(x) * th; return d < -k || d > k * 1.6 || k < 1 ? null : d < 0 ? clamp(0.7 + (wyrmNoise(x * 0.2, y * 0.4) - 0.5) * 0.8, 0, 1) : clamp(0.42 - d / k * 0.3 + (wyrmNoise(x * 0.12, y * 0.3) - 0.5) * 0.6, 0, 1); }, bands([[0, '#0a1a2a', 0.2], [0.4, '#2c5068', 0.7], [0.75, '#7aa2b4', 0.9], [1, '#e4f2f4', 1]], 8));
    }

    const T = timber(0, -20, w + 2, h + 20), light = { moon: [MX, 150], reach: 600, fill: 0.46, rim: 0.85 };
    // Rahmen: links und rechts das Gerippe gestrandeter Schiffe, die Spanten bis über den Bildrand
    const hulk = (x0, s, n) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + s * i * 34, H = [470, 430, 330, 236, 150][i] ?? 90, q = i / n;
        T.path([[x + s * 30, base + 8, 11 - i, i], [x - s * 6, base - H * 0.24, 10 - i, i], [x - s * 22, base - H * 0.52, 9 - i, i], [x - s * 8, base - H * 0.8, 7.4 - i * 0.8, i], [x + s * (18 - q * 10), base - H, 5 - i * 0.5, i]], { seed: x | 0, rough: 0.12, tone: 1 - q * 0.1 });
      }
      for (let k = 0; k < 9; k++) {      // Planken, die noch halten
        const y = base - 24 - k * 42, reach = Math.max(1, n - 1 - k * 0.5 - wyrmHash(k, x0 | 0) * 1.4), bend = -s * 16 * Math.sin(Math.min(1, (24 + k * 42) / 300) * Math.PI);
        if (k === 3 || k === 6) continue;
        T.path([[x0 - s * 40, y - 4, 7, -12], [x0 + s * reach * 17 + bend, y, 7, -12], [x0 + s * reach * 34 + bend, y + 5 + wyrmHash(k, 4) * 12, 5, -12]], { seed: 600 + k + (x0 | 0), rough: 0.1, tone: 0.72 });
      }
    };
    hulk(34, 1, 5); hulk(1366, -1, 5);
    // Galgenpfähle mit dem Netz dazwischen
    T.path([[470, base + 6, 6.4], [474, base - 70, 5.4], [468, base - 134, 4.4]], { seed: 621 }); T.path([[598, base + 6, 6], [592, base - 60, 5], [600, base - 120, 4]], { seed: 623 });
    T.path([[452, base - 126, 3.4, 5], [530, base - 128, 3.6, 5], [616, base - 114, 3, 5]], { seed: 625 });
    // Spill und Balken im Sand, Pfahl mit den Laternen der Strandräuber
    T.path([[1086, base + 6, 5.4], [1092, base - 66, 4.6], [1088, base - 128, 3.8]], { seed: 635 }); T.path([[1088, base - 118, 3, 4], [1056, base - 126, 2.4, 4]], { seed: 637 });
    for (const [x, y, l, a, q] of [[210, 2, 120, -0.1, 6], [664, 3, 92, 0.07, 5], [838, 2, 70, -0.12, 4], [1186, 2, 130, 0.08, 6.4]]) T.path([[x - l / 2, base - y + a * l / 2, q], [x, base - y - 2, q * 1.05], [x + l / 2, base - y - a * l / 2, q * 0.7]], { seed: x, rough: 0.2 });
    for (let i = 0; i < 4; i++) T.twig(r, [262, 1132, 178, 1226][i], base - 6, -1.2 + i * 0.25, 24, 3, 2, 640 + i * 7);
    T.paint(c, D, light);

    // das Seeungeheuer: Rippen als Bögen über den Strand, Wirbel, davor der Schädel
    const B = timber(780, base - 170, 330, 190), rib = (x, H, z, seed, r0) => B.path([[x + 6, base - 14, r0 * 0.8, z], [x - H * 0.24, base - H * 0.42, r0, z], [x - H * 0.16, base - H * 0.84, r0 * 0.8, z], [x + H * 0.14, base - H, r0 * 0.3, z]], { seed, rough: 0.12 });
    for (let i = 0; i < 7; i++) { const x = 912 + i * 23, H = 72 + Math.sin((i + 0.8) / 7.4 * Math.PI) * 52; rib(x + 15, H * 0.82, -8, 660 + i, 3.4); if (i !== 4) rib(x, H, 6, 670 + i, 5.4); else B.path([[x + 6, base - 14, 4.4, 6], [x - 10, base - 40, 4.6, 6]], { seed: 674 }); }
    for (let i = 0; i < 15; i++) B.path([[892 + i * 13, base - 12 - Math.sin(i / 14 * Math.PI) * 5, 5.6 - i * 0.2, 10], [899 + i * 13, base - 12 - Math.sin(i / 14 * Math.PI) * 5, 6 - i * 0.2, 10]], { seed: 690 + i, rough: 0.2 });
    B.paint(c, SALT.bone, { moon: [MX, 150], reach: 600, fill: 0.5, rim: 0.9, bark: 0.5 });
    mauler.draw(c, 894, base - 38, SALT.bone);

    // Schleppnetz zwischen den Pfählen, zerrissen; davor hängen die Ertrunkenen, die darin waren (shoreMidFx)
    dither(c, 466, base - 130, 142, 124, (X, Y) => {
      const u = (X - 472) / 122, t0 = base - 124 + 16 * Math.abs(Math.sin(u * Math.PI * 3)), hem = base - 26 - wyrmNoise(X * 0.05, 7) * 46, hole = Math.hypot((X - 506) / 17, (Y - base + 66) / 21);
      if (u < 0 || u > 1 || Y < t0 || Y > hem || hole < 1) return null;
      if (Y < t0 + 2) return 1;
      const bow = Math.sin(u * Math.PI * 3) * 3 * (Y - t0) / 60, p = (X + bow + (Y - t0) + 600) % 12, q = (X + bow - (Y - t0) + 600) % 12;
      return p < 2 || q < 2 ? 0.34 + (p < 2 && q < 2 ? 0.4 : 0) + (u > 0.7 ? 0.2 : 0) : null;
    }, bands([[0, '#121a22'], [0.5, '#3c4a50'], [1, '#8c9890']], 6));
    for (const [x, y] of [[494, base - 60], [530, base - 40], [566, base - 52], [586, base - 34]]) { pixEllipse(c, x, y, 4, 4, '#04060a'); pixEllipse(c, x, y, 3, 3, '#5c5a4c'); box(c, x - 2, y - 2, 2, 2, '#a09a82'); }

    // Galionsfigur, vom Schiff gerissen und in den Sand gerammt
    figurehead.draw(c, 356, base - 70, D);

    // Anker, halb versunken, die Kette läuft zum Wasser
    { const x = 698, y = base - 6, a = 0.42, P = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), y + u * Math.sin(a) - v * Math.cos(a)], I = SALT.iron;
      litLine(c, [P(0, -4), P(0, 92)], 7, I); litLine(c, [P(-26, 78), P(26, 78)], 5.4, SALT.wood);
      litLine(c, [P(-38, 22), P(-30, 6), P(-14, -4), P(0, -7), P(14, -4), P(30, 6), P(38, 22)], 6.4, I);
      for (const s of [-1, 1]) { const [X, Y] = P(s * 38, 22); hoardPoly(c, X, Y, a, [[-8 * s, 4], [0, -13], [9 * s, 6]], I, 2); }
      const [X, Y] = P(0, 97); c.strokeStyle = '#04060a'; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, 7, 0, 7); c.stroke(); c.strokeStyle = '#4c5c68'; c.lineWidth = 3; c.stroke();
      for (let k = 0; k < 9; k++) { const cx = X + 6 + k * 6.4, cy = Y + 6 + k * k * 1.15; if (cy < base) { pixEllipse(c, cx, cy, k % 2 ? 2 : 4, 4, '#04060a'); pixEllipse(c, cx, cy - 1, k % 2 ? 1 : 3, 2, '#6c7c88'); } } }
    // Kanone auf dem Seitenstück, das Rohr zeigt zur See
    { const x = 236, y = base - 16; dither(c, x - 50, y - 26, 104, 42, (X, Y) => { const u = (X - x) * 0.98 - (Y - y) * 0.17, v = (Y - y) * 0.98 + (X - x) * 0.17, R0 = u < -36 ? 0 : u < -30 ? 12 : 12.5 - (u + 30) * 0.05 + (Math.abs(u + 14) < 2 || Math.abs(u - 12) < 2 || u > 42 ? 2 : 0); if (u > 48 || Math.abs(v) > R0) return null; return u > 45 ? (Math.abs(v) < 5 ? 0 : 0.6) : clamp(0.5 - v / R0 * 0.42 + (wyrmNoise(X * 0.15, Y * 0.15) - 0.5) * 0.3, 0, 1); }, SALT.rock);
      pixEllipse(c, x - 38, y + 6, 5, 5, '#22303c'); cartWheel(c, x - 12, base - 4, 13, 0.3, D); }
    // Beute: Kisten, Fässer, eine Truhe, aus der Gold quillt
    cask(c, 428, base + 2, 38, 0.06); cask(c, 404, base + 2, 30, -0.3); cask(c, 1158, base + 2, 40, -0.05); cask(c, 1190, base + 2, 32, 0.34);
    { const x = 1122, y = base; hoardPoly(c, x, y, -0.05, [[-25, 2], [-25, -20], [25, -20], [25, 2]], SALT.wood); hoardPoly(c, x - 3, y - 22, -0.5, [[-25, 0], [-25, -9], [-16, -15], [16, -15], [25, -9], [25, 0]], SALT.wood); for (const k of [-17, 14]) box(c, x + k, y - 20, 4, 21, '#5c6c76');
      dither(c, x - 24, y - 30, 48, 12, (X, Y) => { const u = (X - x) / 23; return Math.abs(u) > 1 || Y < y - 21 - 8 * (1 - u * u) ? null : wyrmHash(X >> 1, Y >> 1) * 0.8 + 0.1; }, bands([[0, '#2e1c08'], [0.5, '#8a6420'], [1, '#e8c868']], 6)); for (let i = 0; i < 14; i++) box(c, x - 36 + r() * 70, base - 1 - r() * 4, 4, 2, i % 3 ? '#8a6824' : '#dcb850'); }
    // Pfahl mit Schiffslaternen: So wurde das falsche Feuer gelegt, bevor der Turm brannte
    for (const [x, y] of [[1058, base - 112], [1102, base - 88]]) { litLine(c, [[x, y - 14], [x, y - 8]], 1.2, SALT.iron); hoardPoly(c, x, y + 8, 0, [[-7, 0], [-8, -12], [0, -18], [8, -12], [7, 0]], SALT.iron, 2); box(c, x - 4, y - 3, 8, 8, '#e08a34'); box(c, x - 2, y - 1, 4, 5, '#ffdc8a'); strandLamps.push([x, y + 1, r() * 9]); }
    litLine(c, [[1090, base - 98], [1103, base - 102]], 2, SALT.wood);
    // Schädel auf Rudern als Warnung
    for (const [x, hh, a] of [[646, 52, -0.1], [1018, 44, -0.12], [300, 50, -0.08]]) { const X = x + a * hh; litLine(c, [[x, base + 4], [X, base - hh]], 2.8, SALT.wood); hoardPoly(c, x + a * 14, base - 12, a, [[-5, 10], [-6, -8], [6, -8], [5, 10]], SALT.wood, 2); skull(c, X, base - hh - 2, '#7c8680', '#c8cebc'); }

    // Kiesbank mit Tang und Muscheln; das Wasser zieht Zungen hinein
    const bank = perLine((x) => base - 4 - wyrmNoise(x * 0.018, 61) * 9 - 5 * Math.min(1, Math.abs(x - 700) / 500) - wyrmHash(x >> 1, 2) * 2);
    dither(c, 0, base - 30, w, h - base + 30, (x, y) => { const d = y - bank(x); return d < 0 ? null : clamp((d < 3 ? 0.78 : 0.42 - d * 0.01) * (0.68 + 0.5 * Math.exp(-Math.abs(x - MX) / 380)) + (wyrmHash(x >> 2, y >> 1) - 0.5) * 0.24 + (wyrmNoise(x * 0.08, y * 0.2) - 0.5) * 0.24, 0, 1); }, SALT.sand);
    for (let i = 0; i < 40; i++) { const x = r() * w, l = 10 + r() * 18; c.strokeStyle = i % 3 ? '#14201c' : '#2e443a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, base - 2 + r() * 4); c.quadraticCurveTo(x + l * 0.5, base - 9 + r() * 5, x + l, base + r() * 3); c.stroke(); }
    const hung = (x, y, L, seed, k) => shoreHung.push({ cv: hangPic('man', L, x < MX ? 80 : -80, -60, seed, 0.96, { rope: '#3c4648', body: SALT.cloth, noose: '#8c9484' }), x, y: snap(y), s: seed, k });
    hung(134, base - 300, 60, 2, 0.6); hung(1282, base - 280, 44, 5, 0.6); hung(500, base - 126, 22, 4, 0.5); hung(536, base - 128, 40, 7, 0.45); hung(572, base - 121, 16, 10, 0.55);
    for (const [x, y] of [[1090, base - 142], [470, base - 148], [980, base - 128]]) gulls.push([x, y, r() * 9]);
    dither(c, 0, base - 64, w, h - base + 64, (x, y) => Math.abs(y - base + 10) / 50 + (wyrmNoise(x * 0.013, y * 0.05 + 3) - 0.5) * 0.8, bands([[0, '#7698ac', 0.24], [0.5, '#5a7e94', 0.11], [1, '#466478', 0]], 5), true);
  }
  // Möwen auf den Pfählen: äugen umher, plustern sich; . leer, X hell, x grau, o dunkel, y Schnabel
  const GULL = ['......XX.', '.....XoXy', 'o....XXX.', '.oxxxXXX.', '..xxxXXX.', '...XXXX..', '....y.y..'];
  function shoreMidFx(c, t, ox, oy) {
    for (const o of shoreHung) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
    for (const [x, y, s] of strandLamps) {
      const X = ox + x;
      if (X < -40 || X > VIEW_W + 40) continue;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [k, a] of [[34, 0.05], [22, 0.07], [11, 0.12]]) { c.globalAlpha = a * (flick(t, s) > 0.86 ? 1 : 0.7); pixEllipse(c, X, oy + y, k, k, '#ffa040'); }
      c.restore();
    }
    for (const [x, y, s] of gulls) {
      const dir = Math.sin(t * 0.23 + s) > 0 ? 1 : -1, duck = Math.sin(t * 0.9 + s * 3) > 0.94 ? 2 : 0, X = snap(ox + x);
      if (X < -20 || X > VIEW_W + 20) continue;
      GULL.forEach((row, j) => { for (let k = 0; k < 9; k++) if (row[k] !== '.') box(c, X + dir * (k * 2 - 8) - (dir < 0 ? 2 : 0), oy + y + j * 2 + (j < 3 ? duck : 0), 2, 2, { X: '#a8b8bc', x: '#54666e', o: '#0a1016', y: '#c89440' }[row[k]]); });
    }
    // Auslaufende Wellen: eine Zunge aus Schaum läuft den Kies hinauf und zieht sich zurück
    const base = oy + GROUND_Y - 6;
    for (const [sp, s, amp] of [[0.13, 0, 12], [0.1, 0.5, 9]]) {
      const n = Math.floor(t * sp + s), q = (t * sp + s) % 1, run = q < 0.4 ? Math.sin(q / 0.4 * Math.PI / 2) : 1 - (q - 0.4) / 0.6, a = q < 0.4 ? 0.8 : 0.8 * (1 - (q - 0.4) / 0.6);
      if (a < 0.06) continue;
      c.globalAlpha = Math.round(a * 6) / 6;
      for (let x = -(((-ox) % 8 + 8) % 8); x < VIEW_W; x += 8) {
        const wx = x - ox, k = wyrmNoise(wx * 0.013 + n * 7, n + s * 9) * 0.8 + wyrmNoise(wx * 0.05, n * 3) * 0.2, y = base - 12 + run * amp * k * 1.6;
        if (k < 0.3) continue;
        box(c, x, y, 8, 2, q < 0.5 ? '#c4dade' : '#7c9cac'); if (wyrmHash(wx >> 3, n) > 0.55) box(c, x + 2, y - 4, 4, 2, '#5c7e90');
      }
    }
    c.globalAlpha = 1;
  }

  /* ---- Boden: runder schwarzer Kies, nass vom Regen; in den Senken steht Meerwasser und spiegelt (shoreWet) ---- */
  const brine = (x, y, h) => wyrmNoise(x * 0.0066 + 131, y / h * 2.2 + 27) * 0.8 + wyrmNoise(x * 0.05, y * 0.13 + 33) * 0.2 - 0.6 - Math.max(0, 0.15 - y / h) * 1.5;      // > 0: Wasser
  function shoreWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (brine(x, y, h) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function shoreGround(c, w, h) {
    const r = mulberry32(431), fade = (y) => 1 - 0.58 * Math.pow(y / h, 0.8);
    const PEB = bands([[0, '#020408'], [0.24, '#0a1018'], [0.5, '#1c2733'], [0.76, '#40515f'], [1, '#a4b8c0']], 12);
    const SAND = bands([[0, '#04070c'], [0.4, '#0e161f'], [0.75, '#212d38'], [1, '#4e5e68']], 8);
    const POOL = bands([[0, '#02060c'], [0.45, '#08182a'], [0.8, '#1c4058'], [1, '#90bccc']], 8);
    // Kiesel: gestreute Mitten im verschobenen Raster, nach vorn größer; der nächste gewinnt
    const rowOf = (y) => Math.log(1 + y * 0.045) * 12, yOf = (q) => (Math.exp(q / 12) - 1) / 0.045;
    const sandy = (x, y) => wyrmNoise(x * 0.011 + 5, y * 0.03 + 63) * 0.7 + wyrmNoise(x * 0.06, y * 0.12 + 9) * 0.3;
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.72 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.7;
      const q = rowOf(y), row = Math.floor(q);
      let best = 9, own = 0, bu = 0, bv = 0;
      for (let j = row - 1; j <= row + 1; j++) {
        if (j < 0) continue;
        const y0 = yOf(j), hh = yOf(j + 1) - y0, wd = hh * 2.1 + 3, f = x / wd + (j & 1) * 0.5 + wyrmHash(j, 3), i0 = Math.floor(f);
        for (let i = i0 - 1; i <= i0 + 1; i++) {
          const a = wyrmHash(i, j), b = wyrmHash(i + 50, j + 9), u = (f - i - 0.5 - (a - 0.5) * 0.5) * 2, v = (y - y0 - hh * (0.5 + (b - 0.5) * 0.5)) / hh * 2, e = Math.hypot(u, v) / (0.66 + b * 0.44);
          if (e < best) { best = e; own = a; bu = u; bv = v; }
        }
      }
      if (best > 0.98) return 0.03;
      return clamp((0.38 + (own - 0.5) * 0.42 - bv * 0.26 - bu * 0.08 - best * best * 0.12 + (own > 0.6 && Math.hypot(bu + 0.2, bv + 0.4) < 0.26 ? 0.5 : 0)) * fade(y) * 1.1, 0, 1);
    }, PEB);
    dither(c, 0, 0, w, h, (x, y) => {      // Sandzungen mit Rippeln
      const k = sandy(x, y);
      if (y < 3 || k < 0.56) return null;
      return clamp((0.44 + (sandy(x, y) - sandy(x, y + 3)) * 5 + Math.sin(y * 1.1 + wyrmNoise(x * 0.03, 4) * 9) * 0.1 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.12) * fade(y) * 1.2, 0, 1);
    }, SAND);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = brine(x, y, h);
      if (p < 0) return p > -0.02 ? 0.02 : null;
      return brine(x, y - 4, h) < 0 ? 0.08 : clamp(0.44 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (brine(x, y + 3, h) < 0 ? 0.46 : 0), 0, 1) * (0.55 + 0.45 * fade(y));
    }, POOL);
    // Schaumreste, Tang, Muscheln und Seesterne, ein Tau, Münzen
    for (let i = 0; i < 130; i++) { const x = snap(r() * w), y = snap(8 + r() * (h - 16)), p = brine(x, y, h); if (p > -0.05 && p < 0.02) { box(c, x, y, 4 + (i % 3) * 2, 2, '#54707e'); box(c, x, y, 2, 2, '#b4ccd2'); } }
    for (let i = 0; i < 46; i++) { const x = r() * w, y = 6 + r() * 48, l = 12 + r() * 20; if (brine(x, y, h) > 0) continue; c.lineWidth = 2; for (const [o, col] of [[1, '#04070a'], [0, i % 3 ? '#1c2c24' : '#3c5444']]) { c.strokeStyle = col; c.beginPath(); c.moveTo(x, y + o * 2); c.bezierCurveTo(x + l * 0.3, y - 5 + o * 2, x + l * 0.6, y + 5 + o * 2, x + l, y - 1 + o * 2); c.stroke(); } }
    for (let i = 0; i < 26; i++) { const x = snap(r() * w), y = snap(7 + r() * 40); if (brine(x, y, h) > 0) continue; box(c, x - 2, y + 2, 8, 2, '#04070a'); box(c, x, y, 4, 2, i % 4 ? '#8c948c' : '#a87c6c'); if (i % 4 === 0) { box(c, x - 2, y, 8, 2, '#8c5c50'); box(c, x, y - 2, 4, 6, '#8c5c50'); box(c, x, y, 2, 2, '#c89484'); } }
    bones(c, r, w, 10, '#6c7870');
    for (let i = 0; i < 6; i++) { const x = (i + 0.2 + r() * 0.6) * w / 6, y = 13 + r() * 14; box(c, x - 6, y + 5, 16, 2, '#04070a'); skull(c, x, y, '#6c7870', '#b4bcac'); }
    for (const x0 of [260, 1180]) { const pts = Array.from({ length: 9 }, (_, k) => [x0 + k * 22, 24 + Math.sin(k * 1.1 + x0) * 9 + k]); litLine(c, pts, 2.6, ['#04070a', '#3c3a32', '#8c846c']); }
    for (let i = 0; i < 12; i++) { const x = snap(r() * w), y = snap(9 + r() * 24); if (brine(x, y, h) < -0.02) { box(c, x, y, 4, 2, i % 3 ? '#7c6430' : '#c8a450'); } }
  }

  /* Vordergrund: nasse Felsen, nur der Kamm im Mondlicht. Im Wechsel ein Steuerrad, die Mündung einer Kanone, Schädel im
     Tang mit einer Flaschenpost, Tauwerk am Poller und ein geborstenes Beiboot; alles bleibt unter den Füßen (FRONT_TOP) */
  function shoreFront(c) {
    const r = mulberry32(443), base = VIEW_H + 6, N = 10;
    const ROCK = bands([[0, '#010204'], [0.4, '#050a12'], [0.75, '#142434'], [1, '#62889c']], 9), IRON_N = bands([[0, '#010204'], [0.35, '#0a121c'], [0.7, '#22323f'], [1, '#7c98a8']], 9), WOOD_N = bands([[0, '#020304'], [0.35, '#0c0e12'], [0.7, '#2a2c2e'], [1, '#807c6c']], 9);
    const W3 = ['#020304', '#16181b', '#646256'], BONE = ['#030406', '#38423f', '#a4ac9c'], ROPE = ['#020304', '#2a2822', '#7c745c'];
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0: {                                                                                   // Steuerrad, halb im Sand
          const X = fx, Y = VIEW_H - 10, R = 40;
          for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; if (Math.sin(a) > 0.5) continue; litLine(c, [[X, Y], [X + Math.cos(a) * (R + 13), Math.max(FRONT_TOP + 5, Y + Math.sin(a) * (R + 13))]], 4, W3); }
          dither(c, X - R - 6, Y - R - 6, R * 2 + 12, R + 24, (px, py) => { const q = Math.hypot(px - X, py - Y); return q < 11 ? 0.5 - (py - Y) / 26 : Math.abs(q - R + 4) > 5 ? null : clamp(0.46 - (py - Y) / R * 0.4 + (wyrmNoise(px * 0.15, py * 0.15) - 0.5) * 0.4, 0, 1); }, WOOD_N);
          pixEllipse(c, X, Y, 4, 4, '#a08038');
          break;
        }
        case 1:                                                                                     // Kanonenrohr
          dither(c, fx - 70, VIEW_H - 62, 150, 68, (X, Y) => {
            const a = -0.24, u = (X - fx) * Math.cos(a) + (Y - VIEW_H + 24) * Math.sin(a), v = (Y - VIEW_H + 24) * Math.cos(a) - (X - fx) * Math.sin(a), R0 = 21 - u * 0.05 + (u > 52 ? 5 : Math.abs(u - 20) < 3 || Math.abs(u + 28) < 3 ? 2.5 : 0);
            return u > 62 || Math.abs(v) > R0 ? null : clamp(0.42 - v / R0 * 0.5 + (wyrmNoise(X * 0.12, Y * 0.12) - 0.5) * 0.36, 0, 1);
          }, IRON_N);
          pixEllipse(c, fx + 66, VIEW_H - 40, 7, 19, '#0c1722'); pixEllipse(c, fx + 67, VIEW_H - 40, 4, 12, '#010204');
          break;
        case 2:                                                                                     // Schädel im Tang, eine Flasche mit Brief (keine Krabbe: die gäbe es als Gegner)
          hoardSkull(c, fx + 40, VIEW_H - 17, 1, BONE); hoardSkull(c, fx - 20, VIEW_H - 28, -1, BONE);
          for (const [a, b] of [[-46, 22], [-34, 30], [6, 24], [22, 34], [58, 20]]) litLine(c, [[fx + a, base], [fx + a + 4, VIEW_H - b * 0.6], [fx + a - 3, VIEW_H - b - 6]], 2.6, ['#020403', '#14261e', '#3e6450']);
          hoardPoly(c, fx + 84, VIEW_H - 24, 0.5, [[-20, 8], [-20, -8], [8, -8], [14, -4], [26, -4], [26, 4], [14, 4], [8, 8]], ['#020403', '#16342c', '#7ab8a0'], 2); box(c, fx + 72, VIEW_H - 34, 14, 5, '#b8b094');
          break;
        case 3:                                                                                     // Poller mit Tau
          for (const [dx, hh] of [[-26, 60], [34, 48]]) dither(c, fx + dx - 13, VIEW_H - hh, 26, hh + 6, (X, Y) => { const u = (X - fx - dx) / 12, v = Y - VIEW_H + hh; return Math.abs(u) > 1 || v < 3 * u * u ? null : v < 6 ? 0.8 : clamp(0.44 - u * 0.34 - u * u * 0.16 + (wyrmNoise(X * 0.3, Y * 0.05) - 0.5) * 0.5, 0, 1); }, WOOD_N);
          for (let k = 0; k < 4; k++) litLine(c, [[fx - 40, VIEW_H - 38 + k * 7], [fx - 26, VIEW_H - 34 + k * 7], [fx - 12, VIEW_H - 38 + k * 7]], 4, ROPE);
          litLine(c, [[fx - 12, VIEW_H - 34], [fx + 6, VIEW_H - 14], [fx + 22, VIEW_H - 26]], 3.6, ROPE); litLine(c, [[fx + 22, VIEW_H - 26], [fx + 46, VIEW_H - 23]], 4, ROPE); litLine(c, [[fx + 46, VIEW_H - 22], [fx + 78, VIEW_H - 4], [fx + 104, base]], 3.6, ROPE);
          break;
        default:                                                                                    // Bug eines Beiboots
          hoardPoly(c, fx, VIEW_H - 2, -0.1, [[-78, 8], [-74, -14], [-20, -22], [38, -34], [74, -50], [70, -30], [54, -6], [30, 10]], W3, 3);
          for (const [a, b] of [[-8, -8], [2, 0]]) litLine(c, [[fx - 74, VIEW_H + a + 2], [fx - 10, VIEW_H + a - 8], [fx + 60, VIEW_H + b - 32]], 1.4, W3);
          for (const k of [-54, -28, 0, 24]) litLine(c, [[fx + k, VIEW_H], [fx + k - 3, VIEW_H - 32 - (k + 54) * 0.12]], 3, W3);
      }
      for (const [dx, hw, hh, s] of [[10, 118 + r() * 26, 36 + r() * 12, 0], [170, 94, 26, 3]]) {      // Felsen davor
        const cx = x + dx, top = perLine((X) => Math.max(FRONT_TOP + 4, base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 0.8 - Math.abs(((X * 0.021 + s + i * 0.37) % 1) - 0.5) * 18 - (wyrmNoise(X * 0.06, i * 7 + s) - 0.4) * 10 + 8));
        dither(c, cx - hw, VIEW_H - 74, hw * 2, 80, (X, Y) => {
          const d = Y - top(X), slope = (top(X + 5) - top(X - 5)) * 0.03;
          if (d < 0) return null;
          const own = wyrmHash(Math.floor(X * 0.05 + Y * 0.04), Math.floor(Y * 0.05 - X * 0.012) + i);
          return clamp((d < 3 ? 0.82 : 0.36 - d * 0.009 + (own - 0.5) * 0.24) + slope * (d < 14 ? 1 : 0.4) + (wyrmNoise(X * 0.09, Y * 0.16) - 0.5) * 0.3 + (d > 3 && wyrmHash(X >> 1, Y >> 1) > 0.985 ? 0.4 : 0), 0, 1);
        }, ROCK);
      }
    }
  }

  /* Signalfeuer der Strandräuber: Eisenkorb auf einem Mastrest, daran Netz und Schwimmer bzw. Rettungsring und Glocke. Gebacken
     (lightPic), die Flamme entsteht je Bild neu (shoreLight). Fuß = (38, 168) */
  let beacons = null;
  const beaconPic = (i) => (beacons || (beacons = [0, 1].map((n) => bowlPic(makeLayer(76, 172, (c) => {
    const X = 38, Y = 168, s = n ? 1 : -1, T = timber(0, 0, 76, 172);
    T.path([[X - s * 3, Y, 7], [X + s, Y - 60, 5.8], [X, Y - 118, 5]], { seed: 480 + n, rough: 0.18 });
    T.path([[X - 18, Y, 3.4, 3], [X - 2, Y - 36, 2.8, 3]], { seed: 484 + n }); T.path([[X + 18, Y, 3.4, 3], [X + 2, Y - 32, 2.8, 3]], { seed: 486 + n });
    T.path([[X - s * 14, Y - 86, 2.4, 6], [X + s * 26, Y - 94, 2.2, 6]], { seed: 488 + n });
    T.paint(c, SALT.drift, { moon: [X, Y - 190], reach: 260, fill: 0.7, rim: 0.8, fire: [X, Y - 140, 74], fireCols: SALT.fire });
    for (const v of [44, 48, 52, 108, 112]) { box(c, X - 7, Y - v, 14, 2, '#8c846c'); box(c, X - 7, Y - v + 2, 14, 2, '#0c0d10'); }
    dither(c, X - 15, Y - 137, 30, 22, (x, y) => { const v = (y - Y + 137) / 22, hw = 14 - v * v * 7; return Math.abs(x - X) > hw ? null : clamp(1 - v * 0.9 + (wyrmNoise(x * 0.3, y * 0.3) - 0.5) * 0.7, 0, 1); }, SALT.lamp);
    for (const k of [-1, -0.5, 0, 0.5, 1]) litLine(c, [[X + k * 17, Y - 140], [X + k * 14, Y - 126], [X + k * 6, Y - 114]], 2, SALT.iron);
    for (const [v, hw] of [[138, 18], [126, 14]]) litLine(c, [[X - hw, Y - v], [X + hw, Y - v]], 2, SALT.iron);
    const hx = X + s * 22, hy = Y - 90;
    if (n) {      // Schiffsglocke
      litLine(c, [[hx, hy], [hx, hy + 6]], 1.2, SALT.iron); hoardPoly(c, hx, hy + 24, 0, [[-9, 0], [-6, -5], [-5, -14], [0, -18], [5, -14], [6, -5], [9, 0]], ['#0c0804', '#6a4a1c', '#dcae58'], 2); box(c, hx - 1, hy + 24, 3, 4, '#3a2810');
    } else {      // Netz mit Schwimmern
      dither(c, hx - 12, hy - 1, 26, 44, (x, y) => { const v = (y - hy) / 42, hw = 11 * (1 - v * 0.5) * (0.7 + 0.3 * Math.sin(v * 9)); if (v < 0 || Math.abs(x - hx) > hw) return null; return (x + y + 400) % 8 < 2 || (x - y + 400) % 8 < 2 ? 0.8 : null; }, SALT.drift);
      for (const [a, b] of [[-5, 14], [5, 24], [-2, 38]]) { pixEllipse(c, hx + a, hy + b, 4, 4, '#1c4a40'); box(c, hx + a - 2, hy + b - 2, 2, 2, '#8ad0b8'); }
    }
    skull(c, X - s * 14, Y - 82, '#8c948a', '#d4d8c4');
  }), 19, 84))))[i % 2];
  function shoreLight(c, i, t) {      // der Wind reißt an der Flamme
    const f = Math.round(flick(t, i) * 6) / 6, wind = 5 + Math.round(Math.sin(Math.floor(t * 8) + i) * 2.4);
    for (const [dx, wd, hh, k, col] of [[0, 13, 32, 1, '#a83e14'], [-5, 7, 24, 1.1, '#e0641e'], [5, 6, 20, 1.2, '#e0641e'], [0, 9, 25, 0.9, '#ff9434'], [0, 5, 14, 0.6, '#fff0b8']]) flame(c, dx, -135, wd, hh * f * (0.9 + 0.1 * Math.sin(t * 13 + dx)), wind * k, col);
    for (let k = 0; k < 3; k++) { const q = (t * 0.9 + k / 3 + i * 0.2) % 1; box(c, 6 + q * 34 + Math.sin(q * 8 + k) * 3, -150 - q * 22, 2, 2, q < 0.5 ? '#ffd070' : '#c85a1e'); }
  }

  /* Gezeitentümpel (Arena-Objekt, gezeichnet in js/render.js): Felsbecken mit klarem Meerwasser, Seesternen und Seeigeln.
     Acht Bilder, in denen das Licht über den Grund läuft. 132 × 36, Mitte = (66, 20) */
  let tidePics = null;
  const tidePic = (t) => (tidePics || (tidePics = Array.from({ length: 8 }, (_, n) => bowlPic(makeLayer(132, 36, (c) => {
    const X = 66, Y = 19, HW = PROP.tidepool.w / 2, a = n / 8 * Math.PI * 2;
    dither(c, 0, 0, 132, 36, (x, y) => {
      const u = (x - X) / HW, v = (y - Y) / 10, d = Math.hypot(u, v) + (wyrmNoise(x * 0.11, y * 0.2) - 0.5) * 0.12;
      return d > 1.2 || d < 0.94 ? null : clamp((v > 0 ? 0.5 : 0.7) + (wyrmHash(Math.floor(Math.atan2(v, u) * 7), 3) - 0.5) * 0.5 - (d > 1.12 ? 0.3 : 0), 0, 1);
    }, SALT.rock);
    dither(c, 0, 0, 132, 36, (x, y) => {
      const u = (x - X) / HW, v = (y - Y) / 10, d = Math.hypot(u, v) + (wyrmNoise(x * 0.11, y * 0.2) - 0.5) * 0.08;
      if (d > 0.97) return null;
      const net = Math.abs(Math.sin(x * 0.17 + Math.sin(y * 0.5 + a) * 1.4) + Math.sin(x * 0.09 - y * 0.6 + Math.cos(a) * 1.2));
      return clamp((v < -0.62 ? 0.12 : 0.36 + (1 - d) * 0.2) + (net < 0.22 ? 0.3 : 0) + (d > 0.86 && v > 0 ? 0.34 : 0), 0, 1);
    }, bands([[0, '#04121f'], [0.3, '#0c3048'], [0.6, '#226480'], [0.85, '#5cb0c8'], [1, '#d4f4f8']], 9));
    box(c, X - 24, Y, 8, 2, '#b06a54'); box(c, X - 22, Y - 2, 4, 6, '#b06a54'); box(c, X - 22, Y, 2, 2, '#e8a888'); box(c, X + 20, Y + 2, 6, 4, '#0c1420'); box(c, X + 18, Y + 4, 10, 2, '#28384a'); box(c, X + 6, Y - 4, 4, 2, '#a8b8a8');
    for (const k of [-34, 34]) for (let q = 0; q < 3; q++) box(c, X + k + q * 4 - 4, Y - 8 - (q % 2) * 2 + Math.abs(k) * 0.04, 2, 8, q % 2 ? '#3c6450' : '#1c3a30');
  }), 33, 10))))[Math.floor(t * 5) % 8];
  // Ringe, wo der Regen fällt
  function tidePool(c, x, G, t) {
    const p = tidePic(t + x * 0.01), X = snap(x);
    c.drawImage(p.cv, X - p.ax * 2, G + 2 - p.ay * 2, p.cv.width * 2, p.cv.height * 2);
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.9 + i / 3) % 1, n = Math.floor(t * 0.9 + i / 3), cx = X + (wyrmHash(n, i + (x | 0)) - 0.5) * 62, rr = 2 + q * 9;
      c.save(); c.globalAlpha *= Math.round((1 - q) * 4) / 4; box(c, cx - rr, G + 1, 4, 2, '#d4f4f8'); box(c, cx + rr - 4, G + 1, 4, 2, '#d4f4f8'); if (q < 0.2) box(c, cx - 1, G - 3, 2, 4, '#ffffff'); c.restore();
    }
  }
  /* Wrackteile an den Rändern der Kapitänsarena (js/bossart.js, draugBack): ein Stück Bordwand mit Spanten, aus der Pforte ragt die
     Kanone, die für ihn feuert. 150 × 230, Bezug = (20, 210) am Boden, am rechten Rand gespiegelt */
  let wreckBits = null;
  const wreckBit = (n) => (wreckBits || (wreckBits = [0, 1].map((i) => bowlPic(makeLayer(150, 230, (c) => {
    const X = 20, Y = 210, sd = i * 37 + 5, T = timber(0, 0, 150, 230), RUST = bands([[0, '#05070b'], [0.3, '#1c1a1c'], [0.6, '#4a3a32'], [0.82, '#7c6452'], [1, '#c0b49c']], 10);
    // Spanten ragen über die Bordwand und biegen sich nach innen
    for (const [x, h, k, r] of [[X + 2, 196, 12, 6], [X + 27, i ? 170 : 188, 16, 5.4], [X + 52, i ? 150 : 124, 13, 5]]) T.path([[x, Y + 4, r + 1], [x + 4, Y - h * 0.5, r], [x + k * 0.8, Y - h * 0.82, r * 0.9], [x + k * 1.7, Y - h, r * 0.66]], { seed: sd + x, rough: 0.1 });
    T.paint(c, SALT.drift, { moon: [140, 30], reach: 260, fill: 0.3, rim: 1 });
    const edge = perLine((row) => 66 - row * 1.2 + wyrmHash(row, sd) * 26 - (row > 11 ? (row - 11) * 13 : 0)), port = [X + 30, Y - 132];
    dither(c, 0, 20, 150, 194, (x, y) => {
      const v = Y - y, u = x - X, bow = Math.sin(clamp(v / 170, 0, 1) * 2.6) * 7, row = Math.floor(v / 10.5), f = v / 10.5 - row;
      if (v < 0 || v > 176 - wyrmNoise(u * 0.12, sd) * 26 || u > edge(row) + bow + (wyrmNoise(y * 0.9, x * 0.3 + sd) - 0.5) * 4) return null;
      const px = Math.abs(x - port[0]), py = Math.abs(y - port[1]);
      if (px < 14 && py < 13) return 0.02;
      if (px < 19 && py < 18) return px > 16.5 || py > 15.5 ? 0.3 : 0.78;
      if (wyrmNoise(u * 0.055 + sd, v * 0.07 + 3) > 0.71 && v < 116) return null;      // fehlende Planken: dahinter die Spanten
      const own = wyrmHash(Math.floor((u + wyrmHash(row, sd) * 60) / 46), row + sd);
      let k = 0.34 + own * 0.2 + clamp(u / 70, 0, 1) * 0.22 + (wyrmNoise(x * 0.06, y * 0.9) - 0.5) * 0.24;
      if (f < 0.2) k *= 0.35; else if (f > 0.8) k += 0.08;
      if (row === 5 || row === 9) k += 0.14;
      if (Math.abs(u % 27 - 6) < 1.2 && f > 0.4 && f < 0.7) k = 0.12;                       // Nägel
      if (v < 46) k = k * 0.8 + (wyrmNoise(x * 0.4, y * 0.4 + sd) > 0.64 ? 0.4 : 0);         // Seepocken
      return clamp(k - Math.max(0, wyrmNoise(x * 0.2, y * 0.02 + sd) - 0.56) * 0.9, 0.04, 1);
    }, RUST);
    // Kanone in der Pforte, die Mündung zeigt schräg nach oben ins Feld
    const [gx, gy] = port, a = -0.34, at = (u, v) => [gx + Math.cos(a) * u - Math.sin(a) * v, gy + Math.sin(a) * u + Math.cos(a) * v];
    dither(c, gx - 14, gy - 40, 90, 60, (x, y) => {
      const u = (x - gx) * Math.cos(a) + (y - gy) * Math.sin(a), v = -(x - gx) * Math.sin(a) + (y - gy) * Math.cos(a), ring = Math.abs(u - 14) < 3 || Math.abs(u - 34) < 2 || u > 45, hw = 10 - u * 0.05 + (ring ? 2.4 : 0);
      if (u < -8 || u > 51 || Math.abs(v) > hw) return null;
      return clamp(0.66 - Math.abs(v + hw * 0.4) / hw * 0.6 + (ring ? 0.14 : 0) - (wyrmNoise(x * 0.3, y * 0.3) > 0.66 ? 0.16 : 0), 0, 1);
    }, bands([[0, '#04060a'], [0.35, '#1a222c'], [0.65, '#465462'], [1, '#b4c4d0']], 9));
    pixEllipse(c, ...at(51, 0), 5, 10, '#5c6c7a'); pixEllipse(c, ...at(52, 0), 3, 7, '#05070a');
    // Tang und Tau, Schädel am Fuß
    for (const [x, y, l] of [[X + 8, 92, 26], [X + 44, 118, 22], [X + 60, 150, 16], [X + 20, 128, 14]]) for (let q = 0; q < l; q += 4) box(c, x + (q % 8 ? 2 : 0), y + q, 4, 4, q % 8 ? '#1c3a2a' : '#34583a');
    litLine(c, [[X + 12, 34], [X + 34, 66], [X + 62, 72]], 2, SALT.iron); litLine(c, [[X + 62, 72], [X + 66, 104]], 2, SALT.iron);
    skull(c, X + 74 + i * 6, Y - 8, '#8c948a', '#d4d8c4');
  }), 10, 105))))[n];
  function wreckEdge(c, x, G, right) {
    const p = wreckBit(right ? 1 : 0), X = snap(x);
    c.save(); c.translate(X, G); if (right) c.scale(-1, 1);
    c.drawImage(p.cv, -p.ax * 2, -p.ay * 2, p.cv.width * 2, p.cv.height * 2);
    c.restore();
  }
  const shoreWarm = () => wreckStern.warm() || wreckBow.warm() || figurehead.warm() || mauler.warm() || (lampPic(), beaconPic(0), tidePic(0), wreckBit(0), false);

  /* =========================================================
     FELD DER GEFALLENEN – Zerbrochene Reiche: die Schlacht endet nie
     Vor der riesigen Sonne ist eine Kriegsbestie in die Knie gebrochen, auf ihrem Rücken brennt der Belagerungsturm. Auf dem Kamm
     dahinter kämpfen die Geister beider Heere weiter; wer fällt, steht im Nebel wieder auf
     ========================================================= */
  // Bestie (Mitte des Rumpfs) und Boden auf der fernen Ebene. In der Arenamitte (Kamera 480) stehen Haupt und Stoßzähne vor der Sonne
  const WARFIELD = { x: 462, foot: 400, sun: [604, 232, 94], clash: 922, tower: [396, 214] };
  const WARSUN = WARFIELD.sun[0] + 72;
  const WAR = {
    hide: bands([[0, '#070407'], [0.14, '#160c10'], [0.34, '#33191a'], [0.56, '#663426'], [0.78, '#ae6636'], [1, '#ffd894']], 14),
    wood: bands([[0, '#060304'], [0.24, '#190d0c'], [0.5, '#3e2016'], [0.76, '#7e4824'], [1, '#e8a45a']], 12),
    haze: bands([[0, '#2a1414'], [0.4, '#48231a'], [0.75, '#7a4424'], [1, '#c07c3a']], 9),
    hill: bands([[0, '#0a0507'], [0.3, '#1c0e0f'], [0.6, '#3a1c16'], [0.85, '#6e3a20'], [1, '#d08a44']], 10),
    // aus der Nähe: Eisen, Leiber, Gebein, Schlamm
    iron: bands([[0, '#050406'], [0.24, '#14121a'], [0.5, '#34303a'], [0.76, '#6e6462'], [1, '#dcc098']], 12),
    flesh: bands([[0, '#070405'], [0.26, '#1e1212'], [0.54, '#46302a'], [0.8, '#866450'], [1, '#d8b088']], 11),
    mud: bands([[0, '#050304'], [0.3, '#130b0a'], [0.6, '#2c1a14'], [0.85, '#573522'], [1, '#a87444']], 10),
    red: bands([[0, '#0a0304'], [0.3, '#2c080a'], [0.62, '#5c1512'], [0.85, '#8c3220'], [1, '#c87c4c']], 9),
    blue: bands([[0, '#06070b'], [0.3, '#131a26'], [0.62, '#2a3846'], [0.85, '#526470'], [1, '#a09f90']], 9),
    ember: bands([[0, '#7a2408'], [0.4, '#d85a18'], [0.75, '#ffac48'], [1, '#fff0b0']], 7),
    fire: bands([[0, '#8a3410', 0], [0.3, '#8a3410', 0.32], [0.7, '#d8702a', 0.48], [1, '#ffb858', 0.68]], 7),
    line: ['#060304', '#2c1812', '#8a5230'], steel: ['#060507', '#302c33', '#887a6a'], bone: ['#080506', '#5a4838', '#b89c74'], gold: ['#0c0604', '#7a5218', '#e8b850'],
  };

  /* ---- Die Kriegsbestie (relief) ---- x zur Seite (gespiegelt, −x ist die nahe Flanke), y nach oben, z zum Haupt. Sie kniet vorn, der
     Rücken ist gepanzert, die Flanke bis auf die Rippen offen; der ferne Stoßzahn ist abgebrochen */
  const BRUTE_TUSK = [[0.26, 0.54, 2.24, 0.15], [0.54, 0.3, 2.62, 0.15], [0.76, 0.3, 3.1, 0.125], [0.76, 0.66, 3.52, 0.09], [0.56, 1.2, 3.72, 0.014]];
  const BRUTE_TRUNK = [[0, 0.62, 2.4, 0.2], [0.04, 0.3, 2.6, 0.16], [0.02, 0.12, 2.82, 0.13], [-0.18, 0.09, 3.04, 0.1], [-0.42, 0.1, 3.0, 0.075], [-0.5, 0.17, 2.84, 0.05]];
  const bruteLame = (z) => { const q = (z + 1.4) / 0.29; return q - Math.floor(q); };
  const brutePlate = (y, z) => (z < -1.42 || z > 1.42 ? -1 : y - (z > 1.0 ? 1.16 - (z - 1) * 0.3 : 1.36 + Math.abs(bruteLame(z) - 0.5) * 0.1));      // > 0: unter dem Panzer
  function bruteDist(px, y, z) {
    const x = Math.abs(px), join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    // Rumpf: hinten hoch, vorn eingeknickt
    let d = ball(0, 1.24, -0.98, 0.62, 0.7, 0.74);
    d = join(d, ball(0, 1.2, -0.05, 0.74, 0.8, 1.05), 0.3);
    d = join(d, ball(0, 1.16, 0.78, 0.62, 0.74, 0.6), 0.25);
    d = join(d, bone(0, 1.14, 1.05, 0.46, 0, 0.92, 1.72, 0.36), 0.2);
    if (px < 0) {      // offene Flanke, darin die Rippen
      d = carve(d, ball(0.72, 1.0, -0.52, 0.3, 0.33, 0.42), 0.05);
      for (const q of [-0.8, -0.6, -0.4, -0.22]) d = Math.min(d, bone(0.6, 1.4, q, 0.034, 0.75, 1.02, q - 0.03, 0.04), bone(0.75, 1.02, q - 0.03, 0.04, 0.58, 0.66, q + 0.02, 0.028));
    }
    const pl = brutePlate(y, z);
    if (pl > -0.05) d -= clamp(pl * 14 + 0.7, 0, 1) * (0.035 + 0.035 * bruteLame(z));      // Schienen des Panzers, dachziegelartig
    for (const q of [-1.02, 0.34]) if (Math.abs(z - q) < 0.09) d -= 0.028 * clamp(3 - Math.abs(z - q) * 34, 0, 1);      // Gurte des Turms
    // Vorderbeine gekniet, Hinterbeine halb eingeknickt
    d = join(d, bone(0.44, 1.0, 0.8, 0.32, 0.56, 0.32, 1.22, 0.21), 0.14); d = join(d, bone(0.56, 0.2, 1.2, 0.2, 0.62, 0.15, 0.55, 0.17), 0.08); d = join(d, ball(0.62, 0.15, 0.46, 0.21, 0.19, 0.16), 0.05);
    d = join(d, bone(0.42, 1.1, -1.05, 0.38, 0.54, 0.58, -0.78, 0.27), 0.14); d = join(d, bone(0.54, 0.56, -0.78, 0.25, 0.56, 0.14, -1.12, 0.2), 0.08); d = join(d, ball(0.56, 0.07, -1.08, 0.25, 0.12, 0.27), 0.05);
    d = Math.min(d, bone(0, 1.5, -1.62, 0.07, 0.02, 0.7, -1.86, 0.03));      // Schwanz
    // Haupt: hohe Stirn, Rüsselansatz, Kiefer; Rossstirn mit Dorn
    let h = ball(0, 0.92, 1.98, 0.42, 0.5, 0.42);
    h = join(h, bone(0, 0.8, 2.2, 0.3, 0, 0.56, 2.42, 0.21), 0.16);
    h = join(h, bone(0.14, 1.02, 2.3, 0.09, 0.38, 0.94, 2.1, 0.11), 0.08); h = join(h, bone(0.3, 0.72, 2.0, 0.16, 0.24, 0.5, 2.28, 0.15), 0.1);
    h = carve(h, ball(0.35, 0.82, 2.27, 0.1, 0.08, 0.12), 0.03);
    if (x < 0.27 - (y - 1) * 0.1 && y > 0.74 && z > 2) h -= 0.035;
    h = Math.min(h, bone(0, 1.14, 2.34, 0.075, 0, 1.46, 2.74, 0.008), bone(0.17, 1.3, 2.14, 0.05, 0.22, 1.56, 2.3, 0.008));
    h = join(h, bone(0.12, 0.42, 2.0, 0.15, 0.06, 0.3, 2.36, 0.09), 0.08);
    d = join(d, h, 0.12);
    d = Math.min(d, Math.max(ball(0.56, 0.84, 1.72, 0.07, 0.52, 0.36), (wyrmNoise(y * 6, z * 5 + 3) - 0.7) * 0.2));      // zerfetztes Ohr
    const limb = (P, X, n, ring, k) => {
      let e = 9;
      for (let i = 0; i < n; i++) {
        const A = P[i], B = P[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], q = clamp(((X - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
        e = join(e, wyrmLen(X - A[0] - dx * q, y - A[1] - dy * q, z - A[2] - dz * q) - (A[3] + (B[3] - A[3]) * q) * (1 + ring * Math.sin((i + q) * k)), 0.04);
      }
      return e;
    };
    if (z > 1.9) d = Math.min(join(d, limb(BRUTE_TRUNK, px, 5, 0.06, 30), 0.1), limb(BRUTE_TUSK, x, px < 0 ? 4 : 1, 0.02, 20));
    // Dornen auf den Schienen vor und hinter dem Turm
    if (y > 1.5) for (const [q, top] of [[-1.26, 1.86], [0.62, 1.88], [0.92, 1.8], [1.2, 1.58]]) d = Math.min(d, bone(0, top - 0.08, q, 0.07, 0, top + 0.26, q - 0.1, 0.008));
    return d * 0.84;
  }
  const brute = relief({
    dist: bruteDist, axes: reliefAxes({ yaw: -0.94, pitch: -0.06, roll: -0.05 }), s: 97, box: { x: -190, y: -246, w: 276, h: 134 }, key: [0.66, 0.7, 0.12], fill: [-0.55, 0.25, 0.8], fillK: 0.26,
    tint([x, y, z]) {
      const near = Math.abs(x), nz = wyrmNoise(z * 7 + 9, y * 7 + near * 3);
      if (z > 2.1 && Math.hypot((near - 0.35) / 0.12, (y - 0.82) / 0.1, (z - 2.27) / 0.16) < 1.1) return 0.08;                 // Auge, erloschen
      if (z > 2.3 && y < 0.95 && near > 0.2 && Math.min(...BRUTE_TUSK.map((p, i) => (i < 4 ? wyrmBone(near - p[0], y - p[1], z - p[2], p[3], BRUTE_TUSK[i + 1][0] - p[0], BRUTE_TUSK[i + 1][1] - p[1], BRUTE_TUSK[i + 1][2] - p[2], BRUTE_TUSK[i + 1][3]) : 9))) < 0.03) return (1.5 - 0.3 * nz) * (Math.abs(wyrmNoise(z * 3, y * 12) - 0.5) < 0.03 ? 0.5 : 1);
      if (x < 0 && Math.hypot((near - 0.72) / 0.3, (y - 1.0) / 0.35, (z + 0.52) / 0.44) < 1.05) return near > 0.55 && [-0.8, -0.6, -0.4, -0.22].some((q) => Math.abs(z - q) < 0.055) ? 1.5 : 0.3;      // Rippen in der Wunde
      for (const q of [-1.02, 0.34]) if (Math.abs(z - q) < 0.075) return Math.floor(y * 16 + near * 8) % 2 ? 0.95 : 0.3;            // Kettengurte
      const pl = brutePlate(y, z), plate = pl > 0 || (z > 2 && y > 0.74 && near < 0.27);
      if (plate) return (0.86 + 0.34 * nz) * (pl > 0 && bruteLame(z) < 0.1 ? 0.25 : 1) * (pl > 0 && pl < 0.05 ? 1.4 : 1) * (Math.abs(((near * 5 + 0.5) % 1) - 0.5) < 0.07 && Math.abs(bruteLame(z) - 0.8) < 0.09 ? 0.3 : 1) * (wyrmNoise(z * 4, y * 1.2 + near * 2) > 0.68 ? 0.55 : 1);
      // Haut: Falten quer, unten zottiges Fell
      const fold = Math.abs(wyrmNoise(z * 3.4 + y * 1.4, y * 8) - 0.5) < 0.05 ? 0.5 : 1, fur = y < 0.9 ? 0.6 + 0.8 * wyrmNoise(z * 22 + near * 9, y * 2.2) : 1;
      return clamp((0.58 + 0.3 * nz) * fold * fur, 0.05, 1.4);
    },
  });
  const brutePt = (x, y, z) => brute.pt(WARFIELD.x, WARFIELD.foot, x, y, z);

  function fieldSky(c, w, h) {
    const [sx, sy, sr] = WARFIELD.sun;
    dither(c, 0, 0, w, h, (x, y) => y / 372 + (wyrmNoise(x * 0.006, y * 0.02 + 7) - 0.5) * 0.2, bands([
      [0, '#08060b'], [0.26, '#170d14'], [0.5, '#38191a'], [0.72, '#73361e'], [0.9, '#b06a2c'], [1, '#cc8a3c'],
    ], 14));
    halo(c, sx, sy, 380, [[0, '#ffd890', 0.62], [0.28, '#f09a48', 0.38], [0.55, '#b0522a', 0.18], [1, '#5a2018', 0]], 11);
    disc(c, sx, sy, sr, [[0, '#fff6d0'], [0.4, '#ffe098'], [0.72, '#ffb458'], [1, '#e07a34']], 0, -0.3);
    // Rauchbänke ziehen in Schlieren über den Himmel; an der Sonne reißen sie auf, ihr Rand glüht
    const smoke = (x, y) => wyrmNoise(x * 0.0052 - y * 0.008, y * 0.028 + 31) * 0.64 + wyrmNoise(x * 0.021 - y * 0.02, y * 0.085 + 5) * 0.36;
    dither(c, 0, 0, w, 330, (x, y) => {
      const d = Math.hypot(x - sx, (y - sy) * 1.3), k = (smoke(x, y) - 0.43) * 3.6 * Math.min(1, (330 - y) / 130) * clamp((d - sr * 0.5) / 130, 0.16, 1);
      return k <= 0 ? null : clamp(k, 0, 1);
    }, bands([[0, '#4a2018', 0.12], [0.4, '#22100f', 0.5], [1, '#0a0609', 0.88]], 9));
    dither(c, 0, 0, w, 330, (x, y) => {
      const d = Math.hypot(x - sx, y - sy), e = smoke(x, y) - smoke(x - (x - sx) / (d + 1) * 8, y - (y - sy) / (d + 1) * 8);
      return d < sr || e < 0.035 ? null : clamp(e * 9 * Math.exp(-d / 210), 0, 1);
    }, bands([[0, '#c06a30', 0], [0.4, '#d88440', 0.3], [1, '#ffdc98', 0.7]], 6));
    dither(c, sx - sr, sy - sr, sr * 2, sr * 2, (x, y) => {      // dünne Bänder vor der Scheibe, zum Horizont hin dichter
      const v = (y - sy) / sr, n = wyrmNoise(x * 0.012, y * 0.11 + 3) * 0.7 + wyrmNoise(x * 0.04, y * 0.2) * 0.3;
      return Math.hypot(x - sx, y - sy) > sr || n < 0.62 - v * 0.2 ? null : clamp((n - 0.62 + v * 0.2) * 3.4, 0, 1);
    }, bands([[0, '#d8702e', 0.3], [1, '#8a3a1e', 0.75]], 4));
  }
  function fieldSkyFx(c, t, ox, oy) {
    flyers(c, t, ox, oy, { n: 9, sp: 46, size: 2, col: '#12080a', seed: 11, circle: [330, 128] });
    flyers(c, t, ox, oy, { n: 6, y0: 150, y1: 250, sp: 26, size: 1, flap: 5, col: '#2a1210', seed: 5 });
  }

  /* ---- Die Geister beider Heere ---- 1 Zeichen = 1 Weltpixel, Blick nach rechts; X Leib, x Kante, o Schild, = Klinge */
  const GHOST_ART = {
    march: [
      ['....xx.......', '...xXXx......', '...XXXX......', '....XX.oo....', '..xXXXXoo....', '..XXXXXoo....', '===XXXXoo====', '..XXXX.oo....', '...XXX.......', '...XXXX......', '..XX..XX.....', '..X....X.....', '.XX....XX....'],
      ['....xx.......', '...xXXx......', '...XXXX......', '....XX.oo....', '..xXXXXoo....', '..XXXXXoo....', '===XXXXoo====', '..XXXX.oo....', '...XXX.......', '...XXX.......', '...XXX.......', '....XX.......', '....XXX......'],
    ],
    fight: [
      ['.........=...', '....xx..=....', '...xXXx=.....', '...XXXX......', '....XXXX.....', '.ooXXXX......', '.ooXXX.......', '.ooXXX.......', '...XXXX......', '..XX..XX.....', '..X....X.....', '.XX....XX....'],
      ['.............', '.....xx......', '....xXXx.....', '....XXXX.....', '.....XX......', '..ooXXXXX====', '..ooXXXX...=.', '..ooXXX......', '...XXXX......', '..XXX.XX.....', '.XX....XX....', '.X.....XX....'],
      ['...xx........', '..xXXx.......', '..XXXX.......', '...XXX..oo...', '...XXXXXoo...', '..XXXXX.oo...', '..XXXX.......', '...XXX.......', '...XXXX......', '....XXXX.....', '....XX.XX....', '....XX..XX...'],
      ['.............', '.............', '.............', '.............', '.............', '.............', '.............', '..........xx.', '...XXXXXXXXX.', '.XXXXXoo.XXX.', 'XX..XXoo.....', 'X............'],
    ],
    ride: [
      ['.....xx..........', '....xXXx.........', '.....XX.....=====', '....XXXX====.....', '....XXXX....xX...', '.X.XXXXXX..XXXX..', 'XXXXXXXXXXXXX.XX.', 'X.XXXXXXXXXX.....', '..XXXXXXXXX......', '..XX.....XX......', '.XX.......XX.....', 'XX.........X.....'],
      ['.....xx..........', '....xXXx.........', '.....XX.....=====', '....XXXX====.....', '....XXXX....xX...', '.X.XXXXXX..XXXX..', 'XXXXXXXXXXXXX.XX.', 'X.XXXXXXXXXX.....', '..XXXXXXXXX......', '...XXX.XXX.......', '....XX.XX........', '...XX...XX.......'],
    ],
  };
  let ghostPics = null;
  const ghostArt = () => ghostPics || (ghostPics = Object.fromEntries(Object.entries(GHOST_ART).map(([k, list]) => [k, list.map((rows) => [1, -1].map((dir) => {
    const W = rows[0].length, H = rows.length, cv = makeLayer(W * 2, H * 2, (c) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      c.globalAlpha = j > H - 4 ? [0.7, 0.45, 0.25][j - H + 3] : 1;      // unten löst er sich im Nebel auf
      box(c, (dir > 0 ? i : W - 1 - i) * 2, j * 2, 2, 2, { X: '#1c5270', x: '#a0e4f8', o: '#5cb0d0', '=': '#e8fdff' }[ch]);
    })), null).c;
    return cv;
  }))])));
  const ghost = (c, kind, n, dir, x, y, a) => {
    if (x < -40 || x > VIEW_W + 40 || a <= 0.03) return;
    const p = ghostArt()[kind][n][dir > 0 ? 0 : 1];
    c.globalAlpha = Math.round(clamp(a, 0, 1) * 10) / 10;
    c.drawImage(p, snap(x) - p.width, snap(y) - p.height * 2 + 2, p.width * 2, p.height * 2);
  };
  // Kamm hinter der Bestie: hier treffen die Heere aufeinander
  const warRidge = ridgeFn(346, 9, 5, 2, 569);
  // Treffen bei cx (Ebene): je Paar schlagen zwei aufeinander ein, bis einer fällt; von beiden Seiten rückt Nachschub an
  function ghostClash(c, t, ox, oy, cx, reachL, reachR, pairs, seed, k) {
    const Y = (x) => oy + warRidge(x) + 6;
    for (const [dir, reach] of [[1, reachL], [-1, reachR]]) for (let row = 0; row < 2; row++) {
      const n = Math.floor(reach / 31), v = 9 + row * 3;
      for (let i = 0; i < n; i++) {
        const q = ((t * v + i * 31 + row * 14 + seed * 17) % reach) / reach, id = i * 3 + row + (dir > 0 ? 0 : 50) + seed * 7, x = cx - dir * (24 + (1 - q) * reach), rider = wyrmHash(id, 7) > 0.86;
        const a = Math.min(1, q * 5, (1 - q) * 6) * (row ? 1 : 0.7) * k, step = Math.floor(t * 5 + wyrmHash(id, 3) * 9) % 2;
        ghost(c, rider ? 'ride' : 'march', step, dir, ox + x, Y(x) - (row ? 0 : 7) + (step ? 0 : 2), a);
        if (!rider && wyrmHash(id, 11) > 0.86) {      // Feldzeichen
          const X = snap(ox + x - dir * 4), top = Y(x) - 50;
          box(c, X, top, 2, 40, '#7cc4de'); for (let j = 0; j < 9; j++) box(c, X - dir * (2 + j * 2), top + 2 + snap(Math.sin(t * 5 - j * 0.7 + id) * (1 + j * 0.24)), 2, 14 - (j > 6 ? 4 : 0), dir > 0 ? '#2e7896' : '#5a5a9c');
        }
      }
    }
    for (let i = 0; i < pairs; i++) {
      const P = 3.1 + wyrmHash(i, seed) * 1.3, u = t / P + wyrmHash(i, seed + 4), n = Math.floor(u), q = u - n, lose = wyrmHash(n, i + seed) > 0.5 ? 1 : -1, x = cx + (i - (pairs - 1) / 2) * 22 + Math.sin(i * 2.3) * 8, y = Y(x) + (i % 2 ? 4 : -2);
      for (const dir of [1, -1]) {
        const hitT = (q * P * 2.2 + (dir > 0 ? 0 : 0.5)) % 1, falls = dir === lose && q > 0.62, rise = clamp((q - 0.02) / 0.12, 0, 1);
        if (falls) ghost(c, 'fight', q < 0.68 ? 2 : 3, dir, ox + x - dir * (13 + clamp((q - 0.62) * 40, 0, 7)), y, (1 - clamp((q - 0.76) / 0.2, 0, 1)) * k);
        else ghost(c, 'fight', q > 0.62 ? 0 : hitT < 0.55 ? 0 : 1, dir, ox + x - dir * (12 - (hitT > 0.55 ? 3 : 0)), y, (n >= 0 && dir === (wyrmHash(n - 1, i + seed) > 0.5 ? 1 : -1) ? rise : 1) * k);
      }
      const s = (q * P * 2.2) % 1;      // Funken, wo die Klingen sich treffen
      if (q < 0.62 && s > 0.55 && s < 0.7) { c.globalAlpha = k; box(c, ox + x - 1, y - 16, 4, 2, '#f4ffff'); box(c, ox + x, y - 20, 2, 10, '#c8f4ff'); }
    }
    c.globalAlpha = 1;
  }

  // Rauch: weiche Ballen in vier Größen, von unten von der Glut gefärbt
  let warPuffs = null;
  const puffPic = (n) => (warPuffs || (warPuffs = [0, 1, 2, 3].map((i) => {
    const R = 14 + i * 9;
    return makeLayer(R * 2, R * 2, (c) => dither(c, 0, 0, R * 2, R * 2, (x, y) => { const d = Math.hypot(x - R, y - R) / R + (wyrmNoise(x * 0.11 + i * 9, y * 0.11) - 0.5) * 0.6; return d > 1 ? null : 1 - d; }, bands(i ? [[0, '#2a1614', 0], [0.3, '#2a1614', 0.34], [1, '#140b0d', 0.66]] : [[0, '#6a2c16', 0], [0.4, '#5a2616', 0.5], [1, '#2a1412', 0.8]], 6)), null).c;
  })))[n];
  function warSmoke(c, x, y, t, seed, high, wind, n = 13) {
    for (let i = 0; i < n; i++) {
      const q = (t * 0.045 + i / n + seed * 0.37) % 1, p = puffPic(q < 0.12 ? 0 : q < 0.36 ? 1 : q < 0.68 ? 2 : 3), X = x + wind * q ** 1.5 + Math.sin(q * 8 + i * 2 + seed) * 8, Y = y - high * q ** 0.86;
      if (X < -70 || X > VIEW_W + 70) continue;
      c.globalAlpha = Math.round(Math.min(1, q * 9, (1 - q) * 2.4) * 8) / 8;
      c.drawImage(p, snap(X) - p.width, snap(Y) - p.height, p.width * 2, p.height * 2);
    }
    c.globalAlpha = 1;
  }

  // Belagerungsturm aus Bohlen: tx/ty = Mitte des Fußes, a = Neigung, H = Höhe, hw = halbe Breite; oben zerborsten, innen glüht es
  function siegeTower(c, tx, ty, hw, H, a, seed, cols, mx, glowK = 1, add = 0) {
    const ca = Math.cos(a), sa = Math.sin(a), pad = hw * 1.5 + H * Math.abs(sa);
    const loc = (X, Y) => [(X - tx) * ca + (Y - ty) * sa, (X - tx) * sa - (Y - ty) * ca], st = H / 3.2;
    const crown = (u) => H - wyrmNoise(u * 0.09 + seed, seed) * H * 0.3 - (u > hw * 0.1 ? wyrmNoise(u * 0.2, seed + 3) * H * 0.22 : 0);
    const f = (X, Y) => {
      const [u, v] = loc(X, Y), fl = Math.floor(v / st), e = v - fl * st, W = hw * (1 - v / H * 0.16);
      if (v < 0) return null;
      const ledge = v > st * 0.8 && (e > st - 4 || e < 3);                                  // Balkenköpfe der Stockwerke stehen über
      if (Math.abs(u) > W + (ledge ? 5 : 0) || v > crown(u)) return null;
      if (ledge) return e < 3 && e >= 1.5 ? 0.1 : 0.62 + add;
      const post = Math.abs(Math.abs(u) - W + 3) < 3 || (Math.abs(u) < 2.4 && fl % 2 === 0);
      const slit = Math.abs(Math.abs(u) - W * 0.46) < 3 && e > st * 0.36 && e < st * 0.78;
      if (slit) return fl > 0 && wyrmHash(fl + (u > 0 ? 9 : 0), seed) > 0.4 ? 2 : 0.02;
      const col = Math.floor((u + 200) / 5.4), own = wyrmHash(col, seed + fl);
      if (!post && own > 0.9 - v / H * 0.16) return v > H * 0.5 && wyrmNoise(u * 0.2, v * 0.1) > 0.44 ? 2 : 0.03;      // fehlende Bohle
      const brace = Math.abs(u / W - (e / st * 2 - 1) * (fl % 2 ? 1 : -1)) < 0.07;
      return clamp((post ? 0.5 : brace ? 0.46 : 0.26 + own * 0.16 + (((u + 200) % 5.4) < 1.6 ? -0.18 : 0)) + u / W * 0.1 * (tx < mx ? 1 : -1) + (wyrmNoise(X * 0.24, Y * 0.05) - 0.5) * 0.2 + add - Math.max(0, v / H - 0.66) * 0.5, 0.02, 1);
    };
    litStone(c, tx - pad - 8, ty - H - 6, pad * 2 + 16, H + 14, (X, Y) => { const k = f(X, Y); return k === null ? null : k > 1 ? 0.02 : k; }, cols, mx, 0.46);
    if (glowK > 0) dither(c, tx - pad, ty - H, pad * 2, H + 4, (X, Y) => { const k = f(X, Y); return k !== null && k > 1 ? clamp(0.7 - (wyrmNoise(X * 0.3, Y * 0.3) - 0.5), 0, 1) * glowK : null; }, WAR.ember);
    return (u, v) => [tx + u * ca + v * sa, ty + u * sa - v * ca];
  }

  const fieldFires = [], fieldSmoke = [], fieldRags = [];
  function fieldFar(c, w, h) {
    const r = mulberry32(569), { x: bx, foot, clash } = WARFIELD, S = WARSUN;
    fieldFires.length = fieldSmoke.length = fieldRags.length = 0;
    // brennende Stadt im Dunst, um die es einmal ging
    const wall = perLine((x) => {
      const q = Math.floor(x / 26), own = wyrmHash(q, 31), n = wyrmNoise(x * 0.02, 4), keep = Math.abs(x - 916) < 26 ? 58 : Math.abs(x - 1006) < 16 ? 46 : Math.abs(x - 120) < 20 ? 44 : 0;
      return 338 - (own > 0.4 ? 14 + own * 20 : 9) * (0.6 + n * 0.8) - keep - (Math.floor(x / 5) % 2 ? 3 : 0) - (own > 0.8 ? Math.abs((x % 26) - 13) * -1.2 + 16 : 0);
    });
    dither(c, 0, 230, w, 130, (x, y) => (y < wall(x) ? null : clamp(0.5 - (y - wall(x)) * 0.004 + (y < wall(x) + 3 ? 0.24 : 0) - (wyrmHash(x >> 2, y >> 2) > 0.94 ? 0.3 : 0) + 0.2 * Math.exp(-Math.abs(x - S) / 200), 0, 1)), WAR.haze);
    for (let i = 0; i < 34; i++) { const x = snap(r() * w), y = snap(wall(x) + 8 + r() * 22); box(c, x, y, 2, 4, i % 3 ? '#e07a2c' : '#ffc060'); }
    for (const [x, hh, a, k] of [[1052, 92, 0.16, 3], [748, 70, -0.1, 5], [58, 84, -0.12, 9]]) { const at = siegeTower(c, x, warRidge(x) + 10, hh * 0.24, hh, a, k, WAR.haze, S, 0.8, 0.1), [fx, fy] = at(0, hh * 0.8); fieldFires.push({ x: snap(fx), y: snap(fy), w: 16, h: 24 }); fieldSmoke.push([snap(fx), snap(fy) - 14, k, 190, 120]); }
    dither(c, 0, 270, w, 90, (x, y) => 1 - Math.abs(y - 330) / 58 + (wyrmNoise(x * 0.012, y * 0.05 + 3) - 0.5) * 0.9, bands([[0, '#c8803a', 0], [0.5, '#c8803a', 0.18], [1, '#d89048', 0.22]], 6), true);
    // Kamm: zertrampelte Erde, oben im Gegenlicht, dicht besteckt mit Lanzen und Pfählen
    const T = timber(0, 260, w + 2, 180), light = { moon: [S, 236], reach: 460, fill: 0.2, rim: 1 };
    for (let i = 0; i < 120; i++) { const x = r() * w, y = warRidge(x) + 8, l = 14 + r() * 24, a = (r() - 0.5) * 0.6; if (Math.abs(x - clash) < 96 && r() < 0.8) continue; T.path([[x, y, 1.1], [x + Math.sin(a) * l, y - l, 1]], { seed: i, rough: 0 }); }
    T.paint(c, WAR.hill, light);
    dither(c, 0, 320, w, h - 320, (x, y) => {
      const d = y - warRidge(x);
      if (d < 0) return null;
      return clamp((d < 3 ? 0.86 : 0.46 - d * 0.004) * (0.6 + 0.6 * Math.exp(-Math.abs(x - S) / 260)) + (wyrmNoise(x * 0.03, y * 0.16) - 0.5) * 0.3 + (wyrmHash(x >> 1, y >> 1) > 0.97 ? 0.2 : 0), 0, 1);
    }, WAR.hill);

    // Turm auf dem Rücken: zuerst, der Panzer verdeckt seinen Fuß
    const [tx, ty] = [brutePt(0, 1.92, -0.36)[0], brutePt(0, 1.92, -0.36)[1] + 4], at = siegeTower(c, tx, ty, 41, 128, -0.1, 21, WAR.wood, S);
    WARFIELD.tower = [tx, ty - 118];
    const B = timber(200, 60, 420, 200);
    for (const [u, v, U, V, q] of [[-38, 70, -44, 124, 3.4], [-12, 80, -8, 132, 3], [30, 58, 40, 104, 3.2], [-58, 78, 34, 82, 2.6]]) B.path([[...at(u, v), q], [...at(U, V), q * 0.7]], { seed: u + 90, rough: 0.1 });
    B.path([[...at(38, 40), 3], [...at(66, 34), 2.6], [...at(82, 16), 2]], { seed: 77 });      // Rest der Fallbrücke
    B.paint(c, WAR.wood, { moon: [S, 236], reach: 420, fill: 0.3, rim: 1 });
    for (const [u, v, k] of [[-24, 48, 0], [3, 46, 0], [27, 50, 0], [-14, 88, 0]]) warShield(c, ...at(u, v), 12, -0.1, k, u + 60);
    for (const [u, v, W, H] of [[-10, 104, 30, 46], [18, 84, 24, 34], [-30, 92, 20, 30]]) { const [X, Y] = at(u, v); fieldFires.push({ x: snap(X), y: snap(Y), w: W, h: H }); }
    { const [X, Y] = at(-4, 112); fieldSmoke.push([snap(X), snap(Y) - 24, 1, 150, 210]); }
    dither(c, tx - 90, ty - 190, 190, 190, (X, Y) => { const d = Math.hypot(X - tx + 4, Y - ty + 100) / 86; return d > 1 ? null : (1 - d) ** 1.7 * 0.6; }, WAR.fire, true);
    { const [X, Y] = at(-44, 124); fieldRags.push([snap(X), snap(Y), 34, 16, 0]); }

    brute.draw(c, bx, foot, WAR.hide);
    // Gurte halten den Turm; Speere und Pfeile stecken in Rücken, Hals und Flanke
    const spear = (x, y, z, l, a, rag) => { const [X, Y] = brutePt(x, y, z), ex = X + Math.sin(a) * l, ey = Y - Math.cos(a) * l; litLine(c, [[X, Y], [ex, ey]], 2, WAR.line); box(c, X - 2, Y - 1, 4, 4, '#2c0a0a'); if (rag) fieldRags.push([snap(ex), snap(ey) + 2, rag, 9, 1]); return [ex, ey]; };
    for (const s of [[-0.3, 1.86, 0.6, 62, -0.5], [-0.42, 1.74, 0.82, 74, 0.24, 20], [-0.2, 1.62, 1.16, 58, -0.2], [-0.4, 1.42, 1.36, 66, 0.5], [-0.62, 1.4, 0.5, 48, -0.9], [-0.7, 1.1, 0.16, 46, -1.15], [-0.4, 1.74, -1.16, 66, -0.42, 22], [-0.5, 1.5, -1.3, 52, -0.9], [-0.66, 1.0, -1.0, 40, -1.3], [-0.6, 0.94, 0.86, 44, -1.0], [0, 1.88, 0.98, 50, 0.06]]) spear(...s);
    for (let i = 0; i < 26; i++) { const z = -1.3 + r() * 2.5, y = 0.7 + r() * 0.9, [X, Y] = brutePt(-0.7 + Math.abs(y - 1.1) * 0.24, y, z), l = 8 + r() * 6; litLine(c, [[X, Y], [X - l * 0.8, Y - l * 0.6]], 1, WAR.line); box(c, X - l * 0.8 - 2, Y - l * 0.6 - 1, 4, 2, '#c8b090'); }
    // Blut rinnt aus der Flanke und steht unter dem Leib
    for (let i = 0; i < 9; i++) { const [X, Y] = brutePt(-0.72, 0.72 + r() * 0.1, -0.86 + i * 0.09); for (let k = 0, l = 16 + r() * 34; k < l; k += 2) box(c, X + (wyrmNoise(k * 0.1, i) - 0.5) * 6, Y + k, 2, 2, k < l * 0.4 ? '#3e0e0c' : '#2a0a0a'); }

    // Vorfeld: Hänge voller Gefallener bis an die Füße der Bestie
    const slope = perLine((x) => foot - 10 + Math.sin(x * 0.011 + 2) * 7 - 15 * Math.exp(-(((x - 770) / 90) ** 2)) - 12 * Math.exp(-(((x - 190) / 70) ** 2)) + (wyrmNoise(x * 0.07, 5) - 0.5) * 9);
    dither(c, 0, foot - 48, w, h - foot + 48, (x, y) => {
      const d = y - slope(x);
      if (d < 0) return null;
      const clut = wyrmNoise(x * 0.09, y * 0.24) * 0.6 + wyrmNoise(x * 0.24, y * 0.4 + 7) * 0.4;      // Leiber, Schilde, Helme als grobe Brocken
      return clamp((d < 2 ? 0.74 : 0.36) * (0.62 + 0.5 * Math.exp(-Math.abs(x - S) / 240)) + (clut - 0.5) * 0.85 - d * 0.004, 0, 1);
    }, WAR.hill);
    for (let i = 0; i < 54; i++) {
      const x = r() * w, y = slope(x) + 1 + r() * 8, k = i % 6, lit = x < S ? 1 : -1;
      if (k < 2) { pixEllipse(c, x, y, 7, 6, '#0a0506'); pixEllipse(c, x, y, 5, 4, k ? '#5a1c14' : '#36363e'); box(c, x + lit * 2 - 1, y - 4, 4, 2, '#d08a4c'); }
      else if (k < 4) { box(c, x - 9, y - 3, 18, 6, '#0a0506'); box(c, x - 8, y - 2, 13, 4, '#3a2620'); box(c, x + 5, y - 5, 6, 6, '#6e5244'); box(c, x + 5, y - 5, 6, 2, '#c08c58'); }
      else { const l = 20 + r() * 26, a = (r() - 0.5) * 0.9; litLine(c, [[x, y + 2], [x + Math.sin(a) * l, y - Math.cos(a) * l]], 1.2, WAR.line); }
    }
    dither(c, 0, 340, w, 90, (x, y) => 1 - Math.abs(y - 402) / 46 + (wyrmNoise(x * 0.012, y * 0.05) - 0.5) * 0.9, bands([[0, '#c07a3c', 0], [0.5, '#c07a3c', 0.1], [1, '#e0a058', 0.26]], 6), true);
  }
  let warGlow = null, ghostMist = null;
  const warGlowPic = () => warGlow || (warGlow = makeLayer(220, 220, (c) => halo(c, 110, 110, 109, [[0, '#ffa850', 0.55], [0.25, '#e0702a', 0.28], [0.6, '#9a3a16', 0.1], [1, '#5a1c0c', 0]], 9), null).c);
  const ghostMistPic = () => ghostMist || (ghostMist = makeLayer(240, 60, (c) => dither(c, 0, 0, 240, 60, (x, y) => { const d = Math.hypot((x - 120) / 118, (y - 34) / 25); return d > 1 ? null : (1 - d) * (0.6 + wyrmNoise(x * 0.05, y * 0.14) * 0.8); }, bands([[0, '#1c4a62', 0], [0.4, '#1c4a62', 0.36], [1, '#3a86a4', 0.62]], 7)), null).c);
  // calm: Bosskampf – die Geister verblassen, wenn sich das Feld selbst erhebt
  function fieldFarFx(c, t, ox, oy, calm = 0) {
    for (const [x, y, s, hh, wd] of fieldSmoke) warSmoke(c, ox + x, oy + y, t, s, hh, wd);
    const k = 1 - calm, { clash } = WARFIELD;
    if (k > 0.05) {
      const m = ghostMistPic();
      c.save();
      for (const [x, s] of [[clash - 90, 1], [clash + 10, 2], [clash + 110, 3], [70, 4], [180, 5]]) { c.globalAlpha = Math.round((0.6 + 0.25 * Math.sin(t * 0.7 + s * 2)) * k * 10) / 10; c.drawImage(m, snap(ox + x + Math.sin(t * 0.3 + s) * 14) - 120, snap(oy + warRidge(x)) - 34, 240, 60); }
      c.restore();
      ghostClash(c, t, ox, oy, clash, 116, 190, 7, 3, k); ghostClash(c, t + 40, ox, oy, 118, 118, 74, 3, 8, k);
      // Pfeile fliegen im flachen Bogen zwischen den Reihen
      for (let i = 0; i < 9; i++) {
        const u = t * 0.42 + Math.floor(i / 3) * 0.33 + (i % 3) * 0.025, n = Math.floor(u), q = (u - n) / 0.5, dir = (n + Math.floor(i / 3)) % 2 ? 1 : -1;
        if (q > 1) continue;
        const X = ox + clash - dir * (100 - q * 200) + i * 5, Y = oy + 324 - Math.sin(q * Math.PI) * 44;
        c.globalAlpha = 0.8 * k; box(c, X, Y, 4, 2, '#d0f6ff'); box(c, X - dir * 4, Y - Math.cos(q * Math.PI) * -2, 4, 2, '#5ca8c4');
      }
      c.globalAlpha = 1;
    }
    for (const [i, f] of fieldFires.entries()) { const x = ox + f.x; if (x > -40 && x < VIEW_W + 40) pixFlame(c, x, oy + f.y, f.w, f.h, t, i * 7 + 3); }
    { const [x, y] = WARFIELD.tower, f = flick(t, 2) > 0.86 ? 1 : 0.8, X = snap(ox + x), Y = snap(oy + y); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * f; c.drawImage(warGlowPic(), X - 110, Y - 90, 220, 220); c.restore();
      for (let i = 0; i < 16; i++) { const q = (t * (0.16 + (i % 4) * 0.03) + i * 0.618) % 1; box(c, X - 14 + wyrmHash(i, 3) * 40 + q * q * 120 + Math.sin(q * 9 + i) * 6, Y + 20 - q * 150, 2, 2, q < 0.4 ? '#ffd880' : q < 0.7 ? '#f08a38' : '#8a3418'); } }      // Funkenflug
    for (const [x, y, l, wd, k] of fieldRags) warRag(c, ox + x, oy + y, l, wd, t, x, k);
  }
  // Fetzen im Wind; k = 0 rot, 1 blaugrau
  function warRag(c, x, y, len, wd, t, s, k) {
    if (x < -50 || x > VIEW_W + 20) return;
    const [lo, mid, hi] = k ? ['#1c2430', '#3c4c5c', '#94a4a4'] : ['#3a0c0a', '#7e1e14', '#d86430'];
    for (let i = 0; i < len; i += 2) {
      const q = i / len, sw = snap(Math.sin(t * 5.4 - i * 0.24 + s) * 4 * q), hh = Math.max(2, snap(wd * (1 - q * 0.45) - (wyrmHash(i, s | 0) > 0.7 ? 4 * q : 0)));
      box(c, x + i, y + i * 0.2 + sw, 2, hh, Math.sin(t * 5.4 - i * 0.24 + s) > 0.3 ? lo : mid); box(c, x + i, y + i * 0.2 + sw, 2, 2, hi);
    }
  }
  /* ---- Mittelebene: die Gefallenen ---- */
  // Helm: k = 0 Legion (Kamm), 1 Nordheer (Hörner), 2 Topfhelm; dir = Blickrichtung
  function warHelm(c, x, y, dir, k, rot = 0, s = 1) {
    const P = (pts) => pts.map(([a, b]) => [a * dir * s, b * s]), I = WAR.steel;
    if (k === 0) hoardPoly(c, x, y, rot, P([[-9, -7], [-12, -15], [-4, -20], [6, -19], [11, -12], [7, -9]]), ['#0a0304', '#6a1610', '#c8482a'], 2);
    if (k === 1) for (const q of [-1, 1]) litLine(c, [[x + q * 7 * s, y - 6 * s], [x + q * 14 * s, y - 9 * s], [x + q * 15 * s, y - 18 * s]], 3 * s, WAR.bone);
    hoardPoly(c, x, y, rot, P(k === 2 ? [[-8, 7], [-8, -8], [-5, -11], [6, -11], [9, -8], [9, 7]] : [[-9, 5], [-9, -4], [-5, -11], [3, -12], [9, -6], [10, 6], [5, 8], [4, 0], [-2, 0], [-3, 7]]), I, 3);
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = I[0]; if (k === 2) { c.fillRect(-2 * s, -4 * s, 10 * s, 2); c.fillRect(2 * s, -4 * s, 2, 9 * s); } else c.fillRect((dir > 0 ? 0 : -7) * s, -1 * s, 7 * s, 2); c.restore();
  }
  // Schilde: 0 = Turmschild der Legion (rot, goldener Stierschädel), 1 = Rundschild des Nordheers (blaugrau, weiße Hand)
  function warShield(c, x, y, q, a, k, seed) {
    const ca = Math.cos(a), sa = Math.sin(a), R0 = q * 1.5;
    dither(c, x - R0, y - R0, R0 * 2, R0 * 2, (X, Y) => {
      const u = ((X - x) * ca + (Y - y) * sa) / q, v = ((Y - y) * ca - (X - x) * sa) / q, hack = wyrmNoise(Math.atan2(v, u) * 3 + seed, seed);
      if (k) {
        const d = Math.hypot(u, v);
        if (d > 1 - (hack > 0.72 ? 0.16 : 0)) return null;
        if (d > 0.86) return 0.7 - (u + v) * 0.2;
        if (d < 0.2) return u + v < 0 ? 1 : 0.6;
        const hand = (Math.abs(u) < 0.24 && v > 0.1 && v < 0.62) || (v > -0.62 && v < 0.2 && Math.abs(((u / 0.17 + 10.5) % 1) - 0.5) < 0.3 && Math.abs(u) < 0.42);
        return clamp((hand ? 0.86 : 0.38) - (u + v) * 0.12 - (Math.abs(((u * 3 + 9) % 1) - 0.5) > 0.44 ? 0.2 : 0) + (wyrmNoise(X * 0.2, Y * 0.2) - 0.5) * 0.34, 0, 1);
      }
      if (Math.abs(u) > 0.62 || Math.abs(v) > 1 - u * u * 0.3 - (hack > 0.7 ? 0.14 : 0)) return null;
      if (Math.abs(u) > 0.52 || Math.abs(v) > 0.88 - u * u * 0.3) return 0.82 - v * 0.1;
      const skullK = Math.hypot(u / 0.2, (v - 0.02) / 0.34) < 1 || Math.abs(v + 0.26 - Math.abs(u) * 0.5 + (Math.abs(u) > 0.24 ? (Math.abs(u) - 0.24) * 1.6 : 0)) < 0.07;
      if (skullK) return Math.abs(Math.abs(u) - 0.09) < 0.05 && Math.abs(v + 0.08) < 0.06 ? 0 : 1;
      return clamp(0.46 - u * 0.3 - v * 0.08 + (wyrmNoise(X * 0.16, Y * 0.16) - 0.5) * 0.4 - (Math.abs(wyrmNoise(X * 0.1 + seed, Y * 0.3) - 0.5) < 0.04 ? 0.3 : 0), 0, 1);
    }, k ? WAR.blue : WAR.red);
    for (const o of [0, 1]) pixEllipse(c, x + o * 0.5, y, 1, 1, '#0a0506');
  }
  // Leib eines Gefallenen in ein Rundholz-Bild: (x, y) = Hüfte, a = Richtung zum Kopf, bend = Krümmung
  function warBody(T, x, y, a, seed, bend = 0, z = 0) {
    const R = (k) => wyrmHash(seed, k) - 0.5, P = (l, n) => [x + Math.cos(a) * l - Math.sin(a) * n, y + Math.sin(a) * l + Math.cos(a) * n + bend * l * l / 400];
    T.path([[...P(-3, 0), 6.4, z], [...P(9, 0), 7, z], [...P(20, 0), 7.4, z], [...P(27, 1), 4, z]], { seed, rough: 0.1 });
    T.path([[...P(30, 1), 4.4, z + 1], [...P(34, 2), 4.8, z + 1]], { seed: seed + 1, rough: 0.05, tone: 1.2 });
    for (const s of [-1, 1]) {
      T.path([[...P(22, s * 6), 3.2, z + 2], [...P(16 + R(s + 3) * 16, s * 13), 2.6, z + 2], [...P(12 + R(s + 5) * 34, s * 20 + R(s + 9) * 8), 2, z + 2]], { seed: seed + 2 + s });
      T.path([[...P(-4, s * 3), 4.2, z], [...P(-17, s * 6 + R(s + 7) * 10), 3.4, z], [...P(-30, s * 4 + R(s + 11) * 14), 2.6, z], [...P(-34, s * 7 + R(s + 11) * 14), 2.8, z]], { seed: seed + 5 + s });
    }
  }
  const warTop = (cx, hw, hh, base, seed) => perLine((x) => { const u = (x - cx) / hw; return Math.abs(u) > 1 ? 999 : base + 4 - (hh + 4) * Math.cos(u * Math.PI / 2) ** 0.85 - (wyrmNoise(x * 0.06, seed) - 0.5) * 12; });
  /* Leichenberg: unten zertretene Rüstungen, darüber die Leiber, obenauf Schilde, Helme und Klingen */
  function warHeap(c, cx, hw, hh, base, seed, mx) {
    const r = mulberry32(seed), top = warTop(cx, hw, hh, base, seed);
    dither(c, cx - hw, base - hh - 14, hw * 2, hh + 22, (x, y) => {
      const d = y - top(x);
      if (d < 0) return null;
      const clut = wyrmNoise(x * 0.11 + seed, y * 0.17) * 0.6 + wyrmNoise(x * 0.27, y * 0.36 + seed) * 0.4;
      return clamp((d < 3 ? 0.62 : 0.34 - d * 0.003) + (clut - 0.5) * 0.9, 0, 1);
    }, WAR.mud);
    const n = Math.round(hw * hh / 420), B = timber(cx - hw - 50, base - hh - 60, hw * 2 + 100, hh + 76), A = timber(cx - hw - 50, base - hh - 60, hw * 2 + 100, hh + 76);
    for (let i = 0; i < n; i++) {
      const u = (r() * 2 - 1) * 0.86, x = cx + u * hw, y = Math.min(base - 4, top(x) + 6 + r() * hh * 0.7 * (i % 3 ? 1 : 0.2)), down = u > 0 ? 0.5 : Math.PI - 0.5;
      warBody(i % 3 === 1 ? A : B, x, y, down * (r() < 0.6 ? 1 : 0.2) + (r() - 0.5) * 0.9, seed * 3 + i * 13, 1.2, i);
    }
    const light = { moon: [mx, 170], reach: 620, fill: 0.44, rim: 0.95, bark: 0.5 };
    B.paint(c, WAR.flesh, light); A.paint(c, WAR.iron, light);
    for (let i = 0; i < Math.max(3, n * 0.7); i++) {
      const u = (r() * 2 - 1) * 0.84, x = cx + u * hw, y = Math.min(base - 6, top(x) + 4 + r() * hh * 0.55), k = i % 4;
      if (k === 0) warShield(c, x, y, 13 + r() * 5, (r() - 0.5) * 1.8, i % 8 ? 1 : 0, seed + i); else if (k === 2) warShield(c, x, y, 15 + r() * 4, (r() - 0.5) * 2, 0, seed + i);
      else if (k === 1) warHelm(c, x, y, r() < 0.5 ? 1 : -1, (seed + i) % 3, (r() - 0.5) * 1.2); else hoardSkull(c, x, y, r() < 0.5 ? 1 : -1, WAR.bone);
    }
    return top;
  }
  // Lanze mit Blatt, optional geborsten
  function warLance(c, x, y, l, a, broken) {
    const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l;
    litLine(c, [[x, y], [X, Y]], 2.4, WAR.line);
    if (broken) litLine(c, [[X, Y], [X + 9 * Math.cos(a) + 4, Y + 13]], 2, WAR.line);
    else hoardPoly(c, X, Y, a, [[-4, 2], [-5, -5], [0, -17], [5, -5], [4, 2]], WAR.steel, 2);
    return [X, Y];
  }
  // Tuch beider Heere, 26 × 46 Weltpixel: 0 = Stierschädel auf Rot, 1 = weiße Hand auf Blaugrau; unten in Fetzen, durchschossen
  let warCloths = null;
  const warCloth = (k) => (warCloths || (warCloths = [0, 1].map((i) => makeLayer(52, 96, (c) => dither(c, 0, 0, 52, 96, (x, y) => {
    const u = (x - 26) / 26, v = y / 96, hem = 0.72 + wyrmNoise(x * 0.14, i * 5 + 2) * 0.32 - (Math.floor(x / 6 + i) % 3 === 0 ? 0.1 : 0);
    if (v > hem || Math.hypot((u + 0.44) / 0.17, (v - 0.56) / 0.06) < 1 || Math.hypot((u - 0.56) / 0.13, (v - 0.24) / 0.05) < 1) return null;
    if (v < 0.04 || Math.abs(u) > 0.9) return 0.9;
    const w = v * 96, X = Math.abs(x - 26);
    const mark = i ? (X < 8 && w > 36 && w < 54) || (w > 16 && w < 40 && X < 13 && ((x - 26 + 30) % 6.6) > 1.8 && w > 20 + X * 0.5) || (x - 26 < -6 && x - 26 > -15 && Math.abs(w - 40 - (x - 26) * 0.5) < 4)
      : (Math.hypot(X / 9, (w - 34) / 13) < 1 && !(Math.hypot(X - 4, w - 32) < 2.6)) || (w > 14 && w < 32 && Math.abs(X - 8 - (32 - w) * 0.1 - Math.sin((32 - w) / 18 * 2.4) * 7) < 3.2) || (X < 5 && w > 44 && w < 56);
    return clamp((mark ? 0.94 : 0.46) + Math.sin(x * 0.3) * 0.1 - v * 0.12 + (wyrmNoise(x * 0.12, y * 0.06) - 0.5) * 0.4, 0, 1);
  }, i ? WAR.blue : WAR.red)).c)))[k];
  let fieldBanners = [], fieldCrows = [], fieldHung = [], fieldRagsMid = [];
  function fieldMid(c, w, h) {
    const r = mulberry32(577), base = GROUND_Y - 6, MX = WARFIELD.sun[0] + 216;
    fieldBanners = []; fieldCrows = []; fieldHung = []; fieldRagsMid = [];
    const light = { moon: [MX, 170], reach: 640, fill: 0.44, rim: 0.95 };
    // ferne Reihen: gebrochene Lanzen im Dunst
    const F = timber(0, base - 90, w + 2, 100);
    for (let i = 0; i < 74; i++) { const x = r() * w, l = 20 + r() * 34, a = (r() - 0.5) * 0.8; F.path([[x, base - 4, 1.4], [x + Math.sin(a) * l, base - 4 - Math.cos(a) * l, 1.1]], { seed: i, rough: 0 }); }
    F.paint(c, WAR.hill, light);

    // Rahmen links: umgestürzter Belagerungsturm auf Rädern; rechts: Sturmleitern an einem Palisadenstück
    const T = timber(0, -20, w + 2, h + 20);
    for (const [x0, x1, y1, q] of [[22, 6, -10, 11], [104, 84, 40, 9.6]]) T.path([[x0, base + 8, q], [(x0 + x1) / 2 + 2, (base + y1) / 2, q * 0.92], [x1, y1, q * 0.7]], { seed: x0, rough: 0.1 });
    for (let k = 0; k < 7; k++) { const y = base - 42 - k * 56, q = (base - y) / 440; T.path([[-6 - q * 12, y + 6, 6, 4], [118 - q * 26 - (k === 4 ? 40 : 0), y - 6, 5.4, 4]], { seed: 30 + k, rough: 0.14 }); if (k < 6 && k !== 3) T.path([[(k % 2 ? 8 : 96) - q * 14, y, 4, -4], [(k % 2 ? 96 : 8) - q * 14, y - 54, 4, -4]], { seed: 50 + k, rough: 0.1, tone: 0.8 }); }
    T.path([[86, 118, 5, 6], [150, 104, 4.4, 6], [176, 108, 3.4, 6]], { seed: 61 });      // Kranbalken, daran der Käfig
    for (let i = 0; i < 6; i++) { const x = 1290 + i * 21, H = [250, 300, 380, 420, 440, 460][i]; T.path([[x, base + 8, 10.4, i], [x + 3, base - H * 0.5, 9.6, i], [x + (i % 2 ? 5 : -2), base - H, 7, i], [x + 1, base - H - 20, 1.4, i]], { seed: 200 + i, rough: 0.12 }); }
    for (const v of [90, 210]) T.path([[1276, base - v, 5, 10], [1330, base - v - 3, 5, 10], [1400, base - v + 2, 5, 10]], { seed: v, rough: 0.12 });
    for (const [x0, x1, H] of [[1206, 1296, 262]]) { for (const o of [0, 26]) T.path([[x0 + o, base + 4, 4, 14], [x1 + o * 0.8, base - H, 3.2, 14]], { seed: 260 + o, rough: 0.06 }); for (let k = 1; k < 12; k++) if (k !== 5 && k !== 9) { const q = k / 12.4; T.path([[lerp(x0, x1, q) - 2, base - H * q, 2.4, 15], [lerp(x0 + 26, x1 + 21, q) + 2, base - H * q - 1, 2.4, 15]], { seed: 280 + k }); } }
    // Pfähle der Gepfählten, geschleppte Ramme
    const stakes = [[262, 150, -0.03, 1], [306, 118, 0.05, 0], [1124, 146, 0.04, 0], [1168, 112, -0.05, 1]];
    for (const [x, hh, a] of stakes) T.path([[x, base + 6, 4.4], [x + a * hh * 0.5, base - hh * 0.5, 3.8], [x + a * hh, base - hh, 1.2]], { seed: x, rough: 0.12 });
    T.path([[690, base - 12, 9], [744, base - 18, 9.6], [800, base - 24, 9]], { seed: 301, rough: 0.12 }); T.path([[716, base + 4, 4, 4], [742, base - 38, 3.6, 4], [768, base + 4, 4, 4]], { seed: 303 });
    T.paint(c, WAR.wood, light);
    { const X = 810, Y = base - 26;
      dither(c, X - 24, Y - 20, 60, 40, (x, y) => { const u = (x - X) / 30, v = (y - Y - u * 8) / (u < 0 ? 15 : 15 - u * 7), d = Math.hypot(Math.max(0, u - 0.3) * 1.5, Math.min(0, u + 0.3) * 2.4, v); return d > 1 ? null : Math.hypot(x - X - 8, y - Y + 2) < 3 || Math.hypot(x - X - 27, y - Y - 9) < 2.4 ? 0 : clamp(0.42 - v * 0.34 + u * 0.12 - (Math.abs(u + 0.36) < 0.06 ? 0.3 : 0) + (wyrmNoise(x * 0.2, y * 0.2) - 0.5) * 0.4, 0, 1); }, WAR.iron);
      litLine(c, Array.from({ length: 12 }, (_, k) => [X - 4 + Math.cos(-0.5 - k * 0.48) * (15 - k * 1.05), Y - 8 + Math.sin(-0.5 - k * 0.48) * (15 - k * 1.05)]), 5, ['#080506', '#5a4838', '#c0a478']); }      // Rammkopf: Widder aus Eisen
    // Bohlen und Schilde am Turm, Räder davor
    for (let k = 0; k < 9; k++) { const y = base - 66 - k * 36, x1 = 58 + wyrmHash(k, 5) * 40; if (k === 3 || k === 6) continue; dither(c, 0, y, x1, 26, (X, Y) => { const f = (Y - y) / 13 % 1, own = wyrmHash(Math.floor((Y - y) / 13) + k * 3, 8); return X > x1 - own * 18 ? null : f < 0.14 ? 0.03 : clamp(0.24 + own * 0.2 + X / 400 + (wyrmNoise(X * 0.05, Y * 0.6) - 0.5) * 0.3, 0, 1); }, WAR.wood); }
    warShield(c, 58, base - 186, 26, 0.1, 0, 3); warShield(c, 40, base - 292, 22, -0.2, 0, 5); cartWheel(c, 58, base - 20, 42, 0.2, WAR.wood); cartWheel(c, 150, base - 8, 24, 0.7, WAR.wood);

    // Gepfählte: der Leib hängt nach hinten durch, die Glieder schlaff
    for (const [x, hh, a, k] of stakes) {
      const B = timber(x - 50, base - hh - 30, 100, hh + 30), X = x + a * hh * 0.7, Y = base - hh * 0.72, s = k ? 1 : -1;
      B.path([[X, Y + 16, 5.6], [X + s, Y + 4, 6.4], [X + s * 3, Y - 8, 6.6], [X + s * 8, Y - 15, 4]], { seed: x, rough: 0.1 }); B.path([[X + s * 13, Y - 15, 4.6, 2], [X + s * 16, Y - 12, 4.8, 2]], { seed: x + 1, rough: 0.05 });
      for (const q of [-1, 1]) { B.path([[X + s * 4 + q * 4, Y - 9, 2.8, q], [X + s * 9 + q * 6, Y + 4, 2.4, q], [X + s * 9 + q * 7, Y + 18, 1.8, q]], { seed: x + 3 + q }); B.path([[X + q * 3, Y + 16, 3.6, q], [X + q * 5 - s * 2, Y + 30, 3, q], [X + q * 3 - s * 3, Y + 43, 2.2, q], [X + q * 4, Y + 47, 2.2, q]], { seed: x + 7 + q }); }
      B.paint(c, k ? WAR.flesh : WAR.iron, Object.assign({}, light, { fill: 0.5, bark: 0.4 }));
      for (let v = 0; v < 34; v += 2) box(c, X - 1 - a * v + (v % 6 ? 0 : 2), Y + 20 + v, 2, 2, v < 18 ? '#6a1812' : '#3c0e0c');
      litLine(c, [[x + a * hh * 0.86, base - hh * 0.86], [x + a * hh, base - hh - 4]], 2, WAR.line);
    }

    // Leichenberge; auf dem höchsten steckt eine Streitaxt: Hier stand der letzte Lebende
    const heaps = [[214, 96, 40, 11], [470, 104, 34, 23], [958, 122, 58, 37], [1150, 92, 38, 41]].map(([x, hw, hh, s]) => [x, hw, hh, warHeap(c, x, hw, hh, base, s, MX)]);
    { const x = 964, y = base - 54, P = (u, v) => [x + u * Math.cos(0.16) + v * Math.sin(0.16), y + u * Math.sin(0.16) - v * Math.cos(0.16)];
      litLine(c, [P(0, -6), P(0, 58)], 4, WAR.line); for (const v of [8, 12, 16, 50, 54]) { const [X, Y] = P(0, v); box(c, X - 3, Y, 6, 2, '#b8906a'); }
      const [X, Y] = P(0, 44); for (const s of [-1, 1]) hoardPoly(c, X, Y, 0.16, [[2 * s, -9], [12 * s, -13], [27 * s, -22], [31 * s, 0], [26 * s, 19], [12 * s, 9], [2 * s, 7]], ['#060507', '#4a444a', '#d8c0a0'], 3); pixEllipse(c, X, Y, 5, 5, '#0a0506'); pixEllipse(c, X, Y, 3, 3, '#b07a38'); box(c, P(28, 44)[0], P(28, 44)[1] - 10, 2, 18, '#fff0cc'); }
    // Kriegstrommel, umgestürzt, das Fell gerissen
    warDrum(c, 596, base - 26, 30, -1, WAR.wood); litLine(c, [[584, base - 46], [596, base - 26], [588, base - 12]], 3, ['#050304', '#0a0506', '#2c1812']);
    for (const [x, y, a] of [[636, base - 4, 1.2], [560, base - 2, -1.3]]) { const X = x + Math.sin(a) * 28, Y = y - Math.cos(a) * 28; litLine(c, [[x, y], [X, Y]], 3, WAR.line); pixEllipse(c, X, Y, 6, 5, '#0a0506'); pixEllipse(c, X, Y, 4, 3, '#a87c54'); }
    // Kriegsross samt Reiter: Rippen und Sattel
    { const X = 372, B = timber(X - 70, base - 60, 160, 70);
      B.path([[X - 40, base - 12, 11], [X - 16, base - 18, 14], [X + 14, base - 16, 13], [X + 34, base - 14, 9]], { seed: 401, rough: 0.1 }); B.path([[X + 34, base - 14, 8], [X + 52, base - 8, 6.4], [X + 62, base - 4, 5.4], [X + 78, base - 2, 3.6]], { seed: 403, rough: 0.08 });
      for (const [a, b, d] of [[-38, -58, -34], [-30, -46, -46], [20, 2, -42], [30, 44, -40]]) B.path([[X + a, base - 20, 5, 3], [X + (a + b) / 2, base - 26 + d * 0.3, 3.6, 3], [X + b, base + d, 2.6, 3]], { seed: 410 + a });
      B.paint(c, WAR.flesh, light); hoardPoly(c, X - 2, base - 30, 0.06, [[-16, 8], [-18, -4], [-10, 0], [6, 0], [14, -8], [16, 6]], ['#080405', '#4c1610', '#b0482a'], 2); for (let k = 0; k < 6; k++) box(c, X + 42 + k * 4, base - 18 + k * 2, 2, 8, '#160b0c'); }
    // Lanzen, Schwerter und Feldzeichen
    for (const [x, l, a, b] of [[180, 96, 0.14, 0], [246, 80, -0.2, 1], [420, 88, 0.22, 0], [452, 64, -0.3, 0], [520, 72, 0.12, 1], [668, 52, -0.36, 1], [848, 56, 0.3, 1], [902, 94, -0.2, 0], [924, 112, -0.06, 0], [1016, 84, 0.26, 0], [1100, 78, -0.16, 0], [1174, 74, 0.3, 0], [1210, 86, 0.1, 1]]) warLance(c, x, base + 4 - (heaps.reduce((m, q) => Math.max(m, Math.min(30, base - q[3](x) - 6)), 0)), l, a, b);
    for (const [x, y, l, a] of [[490, 28, 46, 0.12], [996, 38, 50, -0.2], [230, 34, 44, 0.2], [1134, 30, 48, -0.12], [650, 0, 46, 0.24]]) hoardSword(c, x, base - y + 6, l, a, WAR.steel, WAR.gold);
    for (const [x, hh, a, k] of [[156, 176, -0.05, 0], [440, 146, 0.06, 1], [1072, 172, -0.04, 0], [1240, 150, 0.05, 1]]) {
      const X = x + a * hh, Y = base - hh; litLine(c, [[x, base + 4], [X, Y]], 3.4, WAR.line); litLine(c, [[X - 28, Y + 6 + (k ? 3 : -2)], [X + 28, Y + 6 + (k ? -3 : 2)]], 3, WAR.line);
      if (k) { pixEllipse(c, X, Y - 6, 6, 6, '#080506'); pixEllipse(c, X, Y - 6, 4, 4, '#b8b0a0'); } else { hoardSkull(c, X - 2, Y - 10, 1, WAR.bone); for (const s of [-1, 1]) litLine(c, [[X + s * 7, Y - 12], [X + s * 15, Y - 16], [X + s * 16, Y - 25]], 3, WAR.gold); }
      fieldBanners.push([snap(X) - 26, snap(Y) + 8, k, x * 0.07]); fieldCrows.push([X + (k ? 20 : -20), Y + 4, x * 0.013, k ? -1 : 1]);
    }
    for (const [x, y, s, d] of [[214, base - 42, 0.2, 1], [488, base - 38, 1.3, -1], [922, base - 46, 2.2, 1], [1000, base - 54, 3.1, -1], [1162, base - 42, 4.4, -1], [366, base - 34, 5.2, 1], [596, base - 58, 6.1, 1], [744, base - 30, 7.7, 1]]) fieldCrows.push([x, y, s, d]);
    fieldHung.push({ cv: makeLayer(56, 92, (q) => cage(q, 28, 0, 40, 32, 48, '#54382a', '#c0a680')).c, x: 170, y: 112, s: 1, k: 0.4 }, { cv: hangPic('man', 40, -80, -60, 4, 1, { rope: '#2c1812', body: WAR.flesh.slice(0, 9), noose: '#a07a50' }), x: 1312, y: 152, s: 5, k: 0.5 });
    fieldRagsMid.push([84, 64, 40, 20, 0], [1378, 30, 30, 16, 1]);

    // Schlammbank davor: alles steckt mit den Füßen im Boden, dazwischen glimmt es noch
    const bank = perLine((x) => base - 3 - wyrmNoise(x * 0.02, 61) * 8 - wyrmHash(x >> 1, 2) * 2);
    dither(c, 0, base - 24, w, h - base + 24, (x, y) => { const d = y - bank(x); return d < 0 ? null : clamp((d < 3 ? 0.76 : 0.42 - d * 0.01) * (0.7 + 0.5 * Math.exp(-Math.abs(x - MX) / 380)) + (wyrmNoise(x * 0.09, y * 0.24) - 0.5) * 0.46, 0, 1); }, WAR.mud);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = base - 4 + r() * 5, l = 9 + r() * 9; litLine(c, [[x, y], [x - 3 + r() * 6, y - l]], 1, WAR.line); box(c, x - 4, y - l - 2, 6, 2, i % 2 ? '#d0b890' : '#a83c24'); }
    dither(c, 0, base - 70, w, h - base + 70, (x, y) => (y - base + 70) / 76 + (wyrmNoise(x * 0.013, y * 0.05 + 3) - 0.5) * 0.7, bands([[0, '#b87040', 0], [0.6, '#b87040', 0.08], [1, '#d89458', 0.2]], 5), true);
  }
  function fieldMidFx(c, t, ox, oy) {
    for (const o of fieldHung) if (ox + o.x > -40 && ox + o.x < VIEW_W + 40) sway(c, o, ox + o.x, oy + o.y, t, 6);
    for (const [x, y, l, wd, k] of fieldRagsMid) warRag(c, ox + x, oy + y, l, wd, t, x, k);
    // Feldzeichen: das Tuch schwingt zeilenweise, unten am weitesten
    for (const [x, y, k, s] of fieldBanners) {
      const X = ox + x, p = warCloth(k);
      if (X < -80 || X > VIEW_W + 30) continue;
      for (let j = 0; j < 48; j += 2) { const q = j / 48; c.drawImage(p, 0, j, 26, 2, X + snap(Math.sin(t * 1.7 + s - q * 2.6) * 7 * q + Math.sin(t * 4.1 + s - q * 7) * 2.4 * q + 4 * q), oy + y + j * 2, 52, 4); }
    }
    // Krähen: sitzen auf den Toten, eine nach der anderen fliegt auf, kreist und landet wieder
    for (const [x, y, s, dir] of fieldCrows) {
      const P = 11 + (s * 7) % 6, q = ((t / P + s * 0.37) % 1) / 0.3, X = ox + x, Y = oy + y;
      if (X < -120 || X > VIEW_W + 120) continue;
      if (q < 1) { const a = q * Math.PI * 2; crowFly(c, X + dir * Math.sin(a) * 74, Y - (1 - Math.cos(a)) * 32, t, s, Math.cos(a) * dir > 0 ? 1 : -1, '#0a0608'); } else crowSit(c, X, Y, t, s, dir, 0, '#0a0608', '#6a4a3c');
    }
  }

  /* ---- Boden: zertrampelter Schlamm mit Radspuren und Hufen; in den Senken steht Blut und spiegelt (fieldWet) ---- */
  const gore = (x, y, h) => wyrmNoise(x * 0.0068 + 211, y / h * 2.2 + 15) * 0.8 + wyrmNoise(x * 0.05, y * 0.13 + 33) * 0.2 - 0.675 - Math.max(0, 0.15 - y / h) * 1.5;      // > 0: Lache
  function fieldWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (gore(x, y, h) > 0.012 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function fieldGround(c, w, h) {
    const r = mulberry32(541), fade = (y) => 1 - 0.55 * Math.pow(y / h, 0.8), dry = (x, y) => gore(x, y, h) < -0.03;
    const MUD = bands([[0, '#050304'], [0.24, '#120a09'], [0.5, '#2a1912'], [0.76, '#573622'], [1, '#c08a56']], 13), POOL = bands([[0, '#090203'], [0.45, '#260609'], [0.8, '#5a1410'], [1, '#d07a4a']], 8);
    // Relief aus Klumpen; die Karrenspuren schneiden sich als Rinnen mit aufgeworfenem Rand hinein
    const ruts = [[24, 8, 0.0047, 1.4]].flatMap(([y0, amp, f, p]) => [[y0, amp, f, p], [y0 + 13, amp * 1.2, f, p]]);
    const height = (x, y) => {
      const q = Math.log(1 + y * 0.05) * 9;      // hinten flacher; x bleibt unverzerrt, sonst zieht die Stauchung das Muster zu Strähnen
      let v = wyrmNoise(x * 0.045, q * 0.5 + 3) * 0.44 + wyrmNoise(x * 0.11 + 9, q * 0.95 + 4) * 0.36 + wyrmNoise(x * 0.26, q * 1.7) * 0.2;
      for (const [y0, amp, f, p] of ruts) { const d = (y - y0 - Math.sin(x * f + p) * amp) / (2 + y0 * 0.04); if (Math.abs(d) < 2.4) v += (Math.abs(d) < 1 ? -0.34 + (Math.floor(x / 5) % 2 ? 0.1 : 0) : 0.1 * (2.4 - Math.abs(d))) * clamp(wyrmNoise(x * 0.012, y0) * 3 - 0.7, 0, 1); }
      return v;
    };
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.74 + (wyrmNoise(x * 0.09, 2) - 0.5) * 0.7;
      const v = height(x, y);
      return clamp((0.36 + (height(x, y + 2) - v) * -1.9 + (height(x + 2, y) - v) * 1.8 + (v - 0.5) * 0.8) * fade(y) + (wyrmHash(x >> 1, y >> 1) > 0.985 ? 0.24 : 0), 0, 1);
    }, MUD);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = gore(x, y, h);
      if (p < 0) return p > -0.022 ? 0.02 : null;
      return gore(x, y - 4, h) < 0 ? 0.06 : clamp(0.42 + (wyrmNoise(x * 0.02, y * 0.5) - 0.5) * 0.7 + (gore(x, y + 3, h) < 0 ? 0.44 : 0), 0, 1) * (0.55 + 0.45 * fade(y));
    }, POOL);
    // Huftritte
    for (let i = 0; i < 90; i++) { const x = snap(r() * w), y = snap(8 + r() * (h - 18)); if (!dry(x, y)) continue; box(c, x, y, 6, 2, '#0a0506'); box(c, x - 2, y + 2, 2, 2, '#0a0506'); box(c, x + 6, y + 2, 2, 2, '#0a0506'); box(c, x, y + 4, 6, 2, '#4c2e1e'); }
    // was von den Heeren blieb: Schilde, flach im Schlamm; Klingen, Helme, Gebein
    for (let i = 0; i < 11; i++) {
      const x = (i + 0.2 + r() * 0.6) * w / 11, y = 13 + r() * 34, q = 17 + r() * 6 + y * 0.12, k = i % 2, C = k ? WAR.blue : WAR.red;
      if (!dry(x, y)) continue;
      dither(c, x - q - 2, y - q * 0.42, q * 2 + 4, q, (X, Y) => { const u = (X - x) / q, v = (Y - y) / (q * 0.36), d = Math.hypot(u, v); if (d > 1.12) return null; if (d > 1) return v > 0 ? 0 : null; if (d > 0.84) return (v < 0 ? 0.62 : 0.4) * fade(y); if (d < 0.2) return 0.92 * fade(y); return clamp(0.34 + (Math.abs(u) < 0.08 || Math.abs(v) < 0.1 ? 0.24 : 0) + (wyrmNoise(X * 0.2, Y * 0.4 + i) - 0.5) * 0.5, 0, 1) * fade(y); }, C);
    }
    for (let i = 0; i < 22; i++) { const x = r() * w, y = 9 + r() * 42, a = (r() - 0.5) * 0.7, l = 15 + r() * 14; if (!dry(x, y)) continue; const dx = Math.cos(a) * l, dy = Math.sin(a) * l * 0.5; litLine(c, [[x - dx, y - dy], [x + dx, y + dy]], i % 3 ? 1.6 : 2.4, i % 3 ? WAR.line : ['#060405', '#4a4448', '#b8a48c']); if (i % 3 === 0) litLine(c, [[x - dx * 0.6 - 3, y - dy * 0.6 - 5], [x - dx * 0.6 + 3, y - dy * 0.6 + 5]], 2, WAR.gold); }
    for (let i = 0; i < 12; i++) { const x = r() * w, y = 14 + r() * 26; if (!dry(x, y)) continue; pixEllipse(c, x, y + 1, 8, 6, '#060405'); pixEllipse(c, x, y, 6, 5, i % 2 ? '#3a343a' : '#46281c'); box(c, x - 4, y - 4, 6, 2, '#b89a78'); box(c, x, y + 1, 5, 2, '#060405'); if (i % 3 === 0) { box(c, x - 8, y - 6, 8, 4, '#7c1c14'); box(c, x - 8, y - 6, 8, 2, '#b83c24'); } }
    bones(c, r, w, 14, '#7c6650');
    for (let i = 0; i < 6; i++) { const x = (i + 0.2 + r() * 0.6) * w / 6, y = 13 + r() * 14; box(c, x - 6, y + 5, 16, 2, '#060405'); skull(c, x, y, '#7c6650', '#ccb48c'); }
    for (let i = 0; i < 44; i++) { const x = snap(r() * w), y = snap(2 + r() * 30); box(c, x, y, 2, 8, '#3a2014'); box(c, x - 2, y - 2, 6, 2, i % 3 ? '#c4aa80' : '#a83c24'); box(c, x + 2, y + 6, 6, 2, '#060405'); }      // Pfeile
  }

  /* Vordergrund: aufgeworfener Schlamm, nur der Kamm im Abendlicht. Im Wechsel ein Karrenrad, ein Turmschild voller Pfeile, eine
     Faust, die noch ihr Schwert reckt, Helme auf Schädeln und eine geborstene Trommel; alles bleibt unter den Füßen (FRONT_TOP) */
  function fieldFront(c) {
    const r = mulberry32(557), base = VIEW_H + 6, N = 10, top0 = FRONT_TOP + 4;
    const near = (cols) => cols.map(([a, b, d, k]) => [a * 0.62, b * 0.6, d * 0.62, k]), MUD_N = bands([[0, '#010101'], [0.4, '#0a0606'], [0.75, '#2a1812'], [1, '#a4683a']], 9), W3 = ['#030202', '#201210', '#7a4c30'], I3 = ['#030203', '#24202a', '#8a7a6c'], B3 = ['#040303', '#4a3a30', '#b89c78'];
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0: cartWheel(c, fx, VIEW_H - 14, 48, 0.3, near(WAR.wood)); pixEllipse(c, fx, VIEW_H - 14, 5, 5, '#8a6a48'); break;
        case 1: {                                                                                   // Turmschild, von Pfeilen gespickt
          dither(c, fx - 60, top0, 130, base - top0, (X, Y) => {
            const a = 0.36, u = ((X - fx) * Math.cos(a) + (Y - VIEW_H + 6) * Math.sin(a)) / 34, v = ((Y - VIEW_H + 6) * Math.cos(a) - (X - fx) * Math.sin(a)) / 56;
            if (Math.abs(u) > 1 || v < -0.94 + u * u * 0.16) return null;
            if (Math.abs(u) > 0.86 || v < -0.8 + u * u * 0.16) return 0.86;
            return Math.hypot(u / 0.34, (v + 0.3) / 0.24) < 1 || Math.abs(v + 0.5 - Math.abs(u) * 0.3) < 0.05 ? 0.92 : clamp(0.42 - u * 0.24 + (wyrmNoise(X * 0.1, Y * 0.1) - 0.5) * 0.5, 0, 1);
          }, near(WAR.red));
          for (const [dx, dy, l, a] of [[-6, 34, 30, -0.7], [14, 26, 26, 0.5], [22, 42, 22, 0.9]]) { const X = fx + dx, Y = VIEW_H - dy, ex = X + Math.sin(a) * l, ey = Math.max(top0, Y - Math.cos(a) * l); litLine(c, [[X, Y], [ex, ey]], 1.6, W3); box(c, ex - 3, ey, 6, 4, '#a08a68'); }
          break;
        }
        case 2:                                                                                     // Panzerhandschuh mit Schwert
          litLine(c, [[fx, VIEW_H - 52], [fx + 5, base]], 8, I3); litLine(c, [[fx - 17, VIEW_H - 51], [fx + 17, VIEW_H - 55]], 5, ['#030202', '#5a3c14', '#a87a34']); litLine(c, [[fx - 1, VIEW_H - 54], [fx - 2, top0 + 5]], 4, W3); pixEllipse(c, fx - 2, top0 + 4, 5, 5, '#030202'); pixEllipse(c, fx - 2, top0 + 4, 3, 3, '#a87a34');
          litLine(c, [[fx + 66, base], [fx + 40, VIEW_H - 34], [fx + 12, VIEW_H - 62]], 12, I3); for (let k = 0; k < 4; k++) litLine(c, [[fx + 22 + k * 9, VIEW_H - 60 + k * 9], [fx + 14 + k * 9, VIEW_H - 48 + k * 9]], 1.6, ['#030203', '#040304', '#040304']);
          pixEllipse(c, fx + 1, VIEW_H - 64, 10, 9, '#030203'); for (let k = 0; k < 4; k++) { box(c, fx - 7, VIEW_H - 71 + k * 4, 14, 3, '#24202a'); box(c, fx - 7, VIEW_H - 71 + k * 4, 5, 2, '#8a7a6c'); }
          break;
        case 3:                                                                                     // Schädel unter Helmen
          hoardSkull(c, fx + 34, VIEW_H - 20, 1, B3); warHelm(c, fx + 32, VIEW_H - 28, 1, 0, 0.12, 1.3); hoardSkull(c, fx - 18, VIEW_H - 26, -1, B3); warHelm(c, fx - 18, VIEW_H - 34, -1, 1, -0.14, 1.3); hoardSkull(c, fx + 76, VIEW_H - 14, -1, B3);
          for (const [a, l, q] of [[-58, 44, -0.3], [62, 48, 0.24]]) litLine(c, [[fx + a, base], [fx + a + Math.sin(q) * l, base - Math.cos(q) * l]], 3, W3);
          break;
        default:                                                                                    // Lanzenbündel und zerrissenes Banner
          for (const [a, l, q] of [[-40, 72, 0.34], [-22, 66, 0.1], [6, 74, -0.28], [40, 60, 0.42]]) { const X = fx + a + Math.sin(q) * l, Y = Math.max(top0 + 10, base - Math.cos(q) * l); litLine(c, [[fx + a, base], [X, Y]], 3.4, W3); hoardPoly(c, X, Y, q, [[-4, 2], [-5, -3], [0, -12], [5, -3], [4, 2]], I3, 2); }
dither(c, fx - 56, VIEW_H - 52, 116, 58, (X, Y) => {
            const u = (X - fx + 56) / 116, t0 = VIEW_H - 46 + Math.sin(u * 5 + 0.6) * 5 + u * 8, fold = Math.sin(u * 26 + Y * 0.07 + wyrmNoise(u * 7, 3) * 4);
            return Y < t0 || wyrmNoise(X * 0.07, Y * 0.09 + 4) > 0.72 ? null : clamp((Y < t0 + 3 ? 0.8 : 0.4) + fold * 0.2 - (Y - t0) * 0.004 + (wyrmNoise(X * 0.2, Y * 0.1) - 0.5) * 0.2, 0, 1);
          }, near(WAR.red));
      }
      for (const [dx, hw, hh, s] of [[10, 118 + r() * 26, 32 + r() * 12, 0], [170, 94, 24, 3]]) {      // Schlammwälle davor
        const cx = x + dx, top = perLine((X) => Math.max(top0, base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 0.8 - (wyrmNoise(X * 0.05, i * 7 + s) - 0.4) * 12 - (wyrmNoise(X * 0.17, i + s) - 0.5) * 6 + 8));
        dither(c, cx - hw, VIEW_H - 74, hw * 2, 80, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.8 : 0.34 - d * 0.009) + (top(X + 4) - top(X - 4)) * -0.03 * (d < 12 ? 1 : 0.3) + (wyrmNoise(X * 0.1, Y * 0.18) - 0.5) * 0.5, 0, 1);
        }, MUD_N);
      }
    }
  }

  /* Feuerkorb der Heerlager: drei Lanzen, zum Bock gebunden, am Fuß Schild und Helm. Gebacken (lightPic), die Flamme und der Wimpel
     entstehen je Bild neu (fieldLight). Fuß = (38, 168) */
  let warFires = null;
  const warFirePic = (i) => (warFires || (warFires = [0, 1].map((n) => bowlPic(makeLayer(76, 172, (c) => {
    const X = 38, Y = 168, s = n ? 1 : -1, T = timber(0, 0, 76, 172);
    for (const [a, b, z] of [[-22, 9, 0], [22, -9, 1], [s * 4, -s * 2, 3]]) T.path([[X + a, Y, 3.4, z], [X + a * 0.2 + b * 0.1, Y - 84, 3, z], [X + b, Y - 124, 2.6, z]], { seed: 480 + n * 9 + z, rough: 0.08 });
    T.paint(c, WAR.wood, { moon: [X, Y - 190], reach: 260, fill: 0.7, rim: 0.7, fire: [X, Y - 140, 78], fireCols: WAR.fire });
    for (const v of [80, 84, 88, 92]) { box(c, X - 7, Y - v, 14, 2, v % 8 ? '#c09a68' : '#8a6a44'); box(c, X - 7, Y - v + 2, 14, 2, '#0c0706'); }
    dither(c, X - 15, Y - 137, 30, 22, (x, y) => { const v = (y - Y + 137) / 22, hw = 14 - v * v * 7; return Math.abs(x - X) > hw ? null : clamp(1 - v * 0.9 + (wyrmNoise(x * 0.3, y * 0.3) - 0.5) * 0.7, 0, 1); }, WAR.ember);
    for (const k of [-1, -0.5, 0, 0.5, 1]) litLine(c, [[X + k * 17, Y - 142], [X + k * 14, Y - 126], [X + k * 6, Y - 114]], 2, WAR.steel);
    for (const [v, hw] of [[138, 18], [126, 14]]) litLine(c, [[X - hw, Y - v], [X + hw, Y - v]], 2, WAR.steel);
    for (const k of [-1, 1]) litLine(c, [[X + k * 18, Y - 138], [X + k * 22, Y - 150]], 2, WAR.steel);
    warShield(c, X - s * 14, Y - 18, 17, s * 0.2, n, 7 + n); if (n) hoardSkull(c, X + s * 18, Y - 10, s, WAR.bone); else warHelm(c, X + s * 18, Y - 8, s, 1, 0.1);
  }), 19, 84))))[i % 2];
  function fieldLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, wind = 4 + Math.round(Math.sin(Math.floor(t * 8) + i) * 2);
    for (let k = 0; k < 24; k += 2) { const q = k / 24, sw = Math.round(Math.sin(t * 5 - k * 0.3 + i) * 3 * q); c.fillStyle = i % 2 ? '#3c4c5c' : '#7e1e14'; c.fillRect(8 + k, -92 + sw + k * 0.2, 2, 12 - k * 0.35); c.fillStyle = i % 2 ? '#94a4a4' : '#d86430'; c.fillRect(8 + k, -92 + sw + k * 0.2, 2, 2); }
    for (const [dx, wd, hh, k, col] of [[0, 13, 34, 1, '#a02a10'], [-5, 7, 25, 1.1, '#e0581a'], [5, 6, 21, 1.2, '#e0581a'], [0, 9, 26, 0.9, '#ff8e30'], [0, 5, 14, 0.6, '#ffeeb0']]) flame(c, dx, -137, wd, hh * f * (0.9 + 0.1 * Math.sin(t * 13 + dx)), wind * k, col);
    for (let k = 0; k < 3; k++) { const q = (t * 0.9 + k / 3 + i * 0.2) % 1; box(c, 4 + q * 26 + Math.sin(q * 8 + k) * 3, -152 - q * 24, 2, 2, q < 0.5 ? '#ffd070' : '#c85a1e'); }
  }

  /* Verwaistes Katapult (Arena-Objekt, gezeichnet in js/render.js): Gestell auf Scheibenrädern und Wurfarm mit Löffel, in dem der
     Brocken liegt. Der Arm ist in neun Stellungen gebacken; Drehpunkt 56 über dem Boden, Maße wie bisher */
  let siegePics = null;
  const siegePic = () => siegePics || (siegePics = {
    base: bowlPic(makeLayer(104, 76, (c) => {
      const X = 52, Y = 72, T = timber(0, 0, 104, 76), wheel = (x, R, k) => cartWheel(c, x, Y - R, R, k, WAR.wood);
      T.path([[X - 36, Y - 18, 4.6], [X + 36, Y - 18, 4.6]], { seed: 700, rough: 0.08 }); T.path([[X - 6, Y - 18, 4.4, 4], [X - 2, Y - 60, 3.8, 4]], { seed: 701 }); T.path([[X + 8, Y - 18, 4.4, 2], [X + 3, Y - 60, 3.8, 2]], { seed: 702 });
      T.path([[X + 30, Y - 20, 3, 5], [X + 4, Y - 50, 2.8, 5]], { seed: 703 }); T.path([[X - 30, Y - 20, 3, 5], [X - 4, Y - 46, 2.8, 5]], { seed: 704 }); T.path([[X - 15, Y - 59, 3.6, 8], [X + 15, Y - 59, 3.6, 8]], { seed: 705 });
      T.paint(c, WAR.wood, { moon: [X + 30, -80], reach: 300, fill: 0.72, rim: 0.7 });
      for (let k = 0; k < 6; k++) { box(c, X - 9, Y - 34 + k * 3, 18, 2, k % 2 ? '#0c0706' : '#b89468'); }      // Sehnenbündel
      wheel(X - 25, 13, 0.2); wheel(X + 25, 13, 0.6); box(c, X - 36, Y - 24, 6, 3, '#c8a878'); box(c, X + 30, Y - 24, 6, 3, '#c8a878');
      hoardSkull(c, X + 1, Y - 24, 1, WAR.bone);
    }), 26, 36),
    arm: Array.from({ length: 9 }, (_, i) => [1, 0].map((full) => bowlPic(makeLayer(168, 168, (c) => {
      const a = lerp(-1.25, 0.25, i / 8), at = (u, v) => [84 + Math.cos(a) * u + Math.sin(a) * v, 84 + Math.sin(a) * u - Math.cos(a) * v], T = timber(0, 0, 168, 168);
      T.path([[...at(0, -8), 4.6], [...at(0, 26), 3.8], [...at(0, 54), 3]], { seed: 710, rough: 0.06 });
      T.paint(c, WAR.wood, { moon: [120, -60], reach: 300, fill: 0.8, rim: 0.7 });
      for (const v of [16, 20, 38, 42]) { const [x, y] = at(0, v); pixEllipse(c, x, y, 4, 2, v % 4 ? '#0c0706' : '#c8a878'); }
      hoardPoly(c, ...at(0, 58), a, [[-13, -5], [13, -5], [9, 4], [-9, 4]], WAR.steel, 2);
      if (full) { const [x, y] = at(0, 67); dither(c, x - 11, y - 11, 22, 22, (X, Y) => { const d = Math.hypot(X - x, Y - y) / (9.4 + (wyrmNoise(X * 0.4, Y * 0.4) - 0.5) * 2); return d > 1 ? null : clamp(0.6 + (X - x - Y + y) * 0.026 - d * 0.2 + (wyrmNoise(X * 0.3, Y * 0.3 + 5) - 0.5) * 0.5, 0, 1); }, WAR.iron); }
      pixEllipse(c, 84, 84, 5, 5, '#0a0506'); pixEllipse(c, 84, 84, 3, 3, '#a08060');
    }), 42, 42))),
  });
  // arm: 0 = gespannt … 1 = ausgelöst
  function siegeEngine(c, x, G, dir, arm, fired) {
    const S = siegePic(), p = S.arm[Math.round(clamp(arm, 0, 1) * 8)][fired ? 1 : 0], put = (q, y) => c.drawImage(q.cv, -q.ax * 2, y - q.ay * 2, q.cv.width * 2, q.cv.height * 2);
    c.save(); c.translate(snap(x), G); if (dir < 0) c.scale(-1, 1);
    put(p, -56); put(S.base, 0);
    if (!fired) for (let k = 0; k < 9; k++) box(c, -34 + k * 0.4, -62 + k * 5, 2, 3, '#c8a878');      // das Seil hält ihn noch
    c.restore();
  }
  const fieldWarm = () => brute.warm() || (ghostArt(), puffPic(0), warGlowPic(), ghostMistPic(), warCloth(0), warFirePic(0), siegePic(), false);

  /* =========================================================
     FROSTPASS – Zerbrochene Reiche: die Brücke der Erfrorenen
     Eine gewaltige Hängebrücke führt über den Abgrund zum Turm der Jarle. Auf ihr stehen die Letzten, die fliehen wollten,
     so wie der Winter sie traf. Das Tor blieb zu, hinter den Fenstern brennt noch Licht
     ========================================================= */
  // Auf der fernen Ebene: Brückenköpfe links und rechts, Turm; Mond am Himmel (in der Arenamitte steht er über der Brückenmitte)
  const SPAN = { x0: 172, x1: 812, y0: 292, y1: 288, sag: 30, top0: 118, top1: 138, dip: 104, tower: 890, moon: [446, 164, 30] };
  const SPAN_MOON = SPAN.moon[0] + 72;
  const spanK = (x) => clamp((x - SPAN.x0) / (SPAN.x1 - SPAN.x0), 0, 1);
  const spanDeck = (x) => { const q = spanK(x); return lerp(SPAN.y0, SPAN.y1, q) + 4 * q * (1 - q) * SPAN.sag; };      // Lauffläche
  const spanRope = (x) => { const q = spanK(x); return lerp(SPAN.top0, SPAN.top1, q) + 4 * q * (1 - q) * SPAN.dip; };  // Tragseil
  const RIME = {
    peak: bands([[0, '#0c1326'], [0.3, '#1a2742'], [0.55, '#34486a'], [0.8, '#6f88aa'], [1, '#c4d8ea']], 12),
    crag: bands([[0, '#04060e'], [0.24, '#0b1222'], [0.5, '#1b2942'], [0.74, '#3f5678'], [0.9, '#8ba6c4'], [1, '#e2f0fa']], 13),
    ice: bands([[0, '#081426'], [0.25, '#133253'], [0.5, '#2a6488'], [0.74, '#62a8c4'], [0.9, '#b0e2ec'], [1, '#f4ffff']], 12),
    stone: bands([[0, '#05070f'], [0.25, '#10182a'], [0.5, '#273650'], [0.78, '#5a7192'], [1, '#c0d6ea']], 12),
    wood: bands([[0, '#04050a'], [0.3, '#10131f'], [0.6, '#29304a'], [0.85, '#5c7090'], [1, '#c4dcec']], 10),
    // Erfrorene: dunkler Leib, Reif an den Kanten
    dead: bands([[0, '#03050c'], [0.28, '#0b1424'], [0.55, '#1c3450'], [0.78, '#4c84a2'], [1, '#d4f4fa']], 11),
    near: bands([[0, '#050810'], [0.26, '#101a2c'], [0.52, '#25394f'], [0.78, '#4f7690'], [1, '#b8dce8']], 11),
    snow: bands([[0, '#0a1020'], [0.3, '#18243c'], [0.58, '#324764'], [0.82, '#64809e'], [1, '#b4cce0']], 11),
    fir: bands([[0, '#03060c'], [0.3, '#0a1420'], [0.6, '#182a3a'], [1, '#34506a']], 7),
  };
  // Zufall je Spalte als Zacken
  const rough = (x, s, a) => (wyrmNoise(x * 0.06, s) - 0.5) * a + (wyrmNoise(x * 0.23, s + 5) - 0.5) * a * 0.45;
  /* Gipfelkette: [x, y, Gefälle links, rechts]. Vom Gipfel läuft ein gewundener Grat herab, der Licht und Schatten trennt;
     darunter Rippen und blanker Fels, zum Tal hin geht alles in Dunst über (mist: [von, bis, Helligkeit]) */
  function alps(c, w, y1, list, seed, cols, mx, mist) {
    const at = perLine((x) => {
      let best = [9999, 0];
      list.forEach(([px, py, sl, sr], i) => { const d = x - px, y = py + Math.abs(d) * (d < 0 ? sl : sr) + rough(x, seed + i, 13) * Math.min(1, 0.25 + Math.abs(d) / 60); if (y < best[0]) best = [y, i]; });
      return best;
    });
    const y0 = Math.min(...list.map((p) => p[1])) - 14;
    dither(c, 0, y0, w, y1 - y0, (x, y) => {
      const [top, i] = at(x), d = y - top;
      if (d < 0) return null;
      const [px, py] = list[i], down = y - py, grat = px + (wyrmNoise(y * 0.022, seed + i * 3) - 0.5) * down * 0.75 + (wyrmNoise(y * 0.09, seed + i) - 0.5) * 14;
      const side = x - grat, s = side * (mx - px) > 0 ? 1 : 0;
      const rib = wyrmNoise(side * 0.045 + down * 0.018 * Math.sign(side) + seed, down * 0.012) - 0.5, fine = wyrmNoise(x * 0.11 + y * 0.05, y * 0.075 + seed) - 0.5;
      let k = (s ? 0.66 : 0.24) + rib * (s ? 0.75 : 0.42) + fine * 0.24;
      const bare = wyrmNoise(x * 0.13 + y * 0.05 * Math.sign(side) + seed, y * 0.05) * 0.6 + wyrmNoise(x * 0.32, y * 0.13 + seed) * 0.4 + rib * 0.6;      // blanker Fels, wo es zu steil für Schnee ist
      if (bare > 0.58) k -= Math.min(1, (bare - 0.58) * 7) * (s ? 0.34 : 0.14);
      if (d < 3 && s) k += 0.22;
      const q = clamp((y - mist[0]) / (mist[1] - mist[0]), 0, 1);
      return clamp(lerp(k, mist[2] + fine * 0.05, q * q * (3 - 2 * q)), 0, 1);
    }, cols);
  }
  // Steilwand: inside(x, y) = Abstand nach innen (< 0 = Luft), dir = Lichtseite. Klüfte laufen senkrecht, auf den Simsen liegt Schnee
  function rimeCrag(c, x, y, w, h, inside, seed, cols, dir, dark = 1) {
    const relf = (X, Y) => wyrmNoise(X * 0.075 + wyrmNoise(Y * 0.03, seed) * 0.9, Y * 0.006 + seed) * 0.62 + wyrmNoise(X * 0.17 + seed, Y * 0.03) * 0.38;
    dither(c, x, y, w, h, (X, Y) => {
      const d = inside(X, Y);
      if (d < 0) return null;
      const bump = clamp((relf(X - dir * 3, Y) - relf(X + dir * 3, Y)) * 2.2, -0.24, 0.3), ly = Y * 0.026 + wyrmNoise(X * 0.03, seed + 8) * 2.6, ledge = ly - Math.floor(ly);
      let k = 0.26 + bump + (relf(X, Y) - 0.5) * 0.35;
      if (ledge < 0.15 && wyrmNoise(X * 0.045, Math.floor(ly) * 7 + seed) > 0.44) k = 0.74 - ledge * 1.6 + bump * 0.4;
      if (inside(X, Y - 6) < 0) k = 0.86 + (wyrmNoise(X * 0.2, seed) - 0.5) * 0.2;
      else if (inside(X + dir * 4, Y) < 0) k += 0.24;
      return clamp(k * dark, 0, 1);
    }, cols);
  }
  // Eiszapfen: oben breit, läuft dünn aus, Lichtkante auf der Seite des Mondes
  function icicle(c, x, y, wd, len, mx, k = 0.7) {
    const s = x < mx ? 1 : -1, bend = (wyrmHash(x | 0, len | 0) - 0.5) * 3;
    dither(c, x - wd, y, wd * 2, len, (X, Y) => {
      const q = (Y - y) / len, hw = wd / 2 * Math.max(0, 1 - q) ** 0.8 * (0.86 + 0.24 * wyrmNoise(Y * 0.16, x)) + 0.3, dx = X - x - bend * q;
      if (Math.abs(dx) > Math.max(1, hw)) return null;
      return clamp(k * (0.6 + 0.5 * (dx * s) / Math.max(1, hw)) + (1 - q) * 0.1 + (wyrmNoise(X * 0.3, Y * 0.06) - 0.5) * 0.3, 0.06, 1);
    }, RIME.ice);
  }
  // Fransen aus Zapfen unter einer Kante
  function icicles(c, r, x0, x1, yAt, step, len, mx, k) {
    for (let x = x0; x < x1; x += step * (0.5 + r())) { const l = len * (0.25 + r() ** 2.2); icicle(c, x, yAt(x) - 1, 2.5 + l * 0.11, l + 4, mx, k); }
  }
  // Reif auf ein fertiges Figurenbild: Schnee auf allem, was nach oben zeigt, kleine Zapfen an den unteren Kanten
  function rime(c, w, h, snow, hi, seed, drip = 0.16) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2), a = c.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 100;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1) && on(x, y + 2) && (on(x - 1, y) || on(x + 1, y))) { box(c, x * 2, y * 2, 2, 2, hi); if (wyrmHash(x, seed) > 0.4) box(c, x * 2, y * 2 + 2, 2, 2, snow); }
      if (!on(x, y + 1) && y < H - 4 && wyrmHash(x + seed, y) < drip) box(c, x * 2, y * 2 + 2, 2, 2 + ((wyrmHash(x, y + seed) * 4) | 0) * 2, wyrmHash(y, x) > 0.5 ? '#8ccadc' : '#4c84a2');
    }
  }
  /* Erfrorene, Fuß bei (ax, ay), Blick nach rechts zum Turm; s = Größe, (lx, ly) = Richtung zum Mond.
     walk: gebeugt mit Bündel und Stab, mother: Kind im Arm, old: am Stock, reach: die Hand zum Tor, kneel, child, horse, cling: hängt an der Kante */
  function frozen(kind, s, lx, ly, seed, cols, opt = {}) {
    const w = Math.ceil((kind === 'horse' ? 92 : 64) * s / 2) * 2, h = Math.ceil((kind === 'cling' ? 74 : 66) * s / 2) * 2, m = w / 2, f = kind === 'cling' ? 4 : h - 8;
    const img = makeLayer(w, h, (c) => {
      const T = timber(0, 0, w, h);
      const P = (pts, tone = 1, rg = 0.14) => T.path(pts.map(([x, y, r, z = 0]) => [m + x * s, f + y * s, Math.max(1.05, r * s), z * s]), { seed: seed + pts.length, rough: rg, tone });
      const boots = (a, b) => { P([[a, -9, 3.6, -2], [a, -1.6, 3, -2], [a + 3, -1.4, 2.2, -2]]); P([[b, -9, 3.6, 2], [b, -1.6, 3, 2], [b + 3, -1.4, 2.2, 2]]); };
      if (kind === 'walk') {
        boots(-5, 4);
        P([[-1, -6, 8], [0, -17, 8.4], [4, -27, 7], [8, -34, 4.6]], 1, 0.2);
        P([[-6, -21, 5.4, 4], [-6, -30, 7.4, 4], [-3, -37, 4.6, 4]], 0.85, 0.22);      // Bündel auf dem Rücken
        P([[11, -38, 5.2, 4], [13.5, -36.5, 4.4, 4]], 1, 0.05);
        P([[6, -30, 3, 8], [12, -23, 2.6, 8], [17, -25, 2.2, 8]]); P([[17, -47, 1.1, 6], [18, 0, 1.1, 6]], 1, 0.02);
      } else if (kind === 'old') {
        boots(-4, 4);
        P([[-1, -6, 7.6], [-1, -16, 8], [4, -25, 7], [10, -29, 4.4]], 1, 0.2);
        P([[14, -31, 5, 4], [16.5, -28.5, 4, 4]], 1, 0.05); P([[17, -25, 3, 5], [17, -19, 1.4, 5]]);
        P([[7, -24, 2.8, 8], [13, -17, 2.3, 8], [18, -18, 2, 8]]); P([[18, -21, 1.1, 6], [20, 0, 1.1, 6]], 1, 0.02);
      } else if (kind === 'mother') {
        boots(-4, 4);
        P([[0, -5, 8.6], [-1, -17, 8], [1, -29, 6.4], [2, -36, 4]], 1, 0.18);
        P([[4, -40, 5.6, 3], [6, -38.5, 4.8, 3]], 1, 0.05);
        P([[4, -24, 4.6, 7], [11, -28, 4.4, 7]], 0.8, 0.1); P([[12, -31, 3.2, 9], [12.6, -30.6, 3, 9]], 1, 0.04);      // das Kind im Tuch
        P([[-1, -31, 3, 9], [2, -22, 2.8, 10], [11, -23, 2.2, 10]]);
      } else if (kind === 'reach') {
        boots(-7, 5);
        P([[-2, -6, 7.8], [0, -18, 7.6], [4, -30, 6.4], [6, -36, 4]], 1, 0.2);
        P([[9, -41, 5, 3], [11, -40, 4.4, 3]], 1, 0.05);
        P([[6, -33, 3, 7], [15, -39, 2.4, 7], [23, -46, 1.9, 7]]); P([[23, -46, 1.7, 7], [26, -50, 1.05, 7]], 1, 0.02); P([[23, -46, 1.7, 7], [28, -47, 1.05, 7]], 1, 0.02);
      } else if (kind === 'kneel') {
        P([[-13, -3, 3.4, 2], [-3, -4, 4.6, 2]]); P([[-5, -7, 7], [-2, -15, 8], [2, -24, 6.6], [5, -29, 4]], 1, 0.2); P([[-2, -8, 5, 5], [8, -5, 4, 5], [9, -2, 2.6, 5]]);
        P([[9, -32, 5.2, 4], [11.5, -29.5, 4.4, 4]], 1, 0.05);
        P([[3, -24, 3, 8], [9, -17, 2.5, 8], [13, -20, 2.2, 8]]); P([[2, -23, 2.8, -4], [11, -17, 2.4, -4], [14, -21, 2, -4]]);
      } else if (kind === 'sit') {      // zusammengesunken, die Knie an der Brust
        P([[-3, -5, 7.4], [-4, -13, 8], [-1, -21, 6.4], [1, -25, 4]], 1, 0.2); P([[5, -28, 5.2, 4], [7, -25.5, 4.4, 4]], 1, 0.05);
        P([[-1, -6, 4.4, 5], [9, -14, 3.8, 5], [12, -2, 3, 5]]); P([[-2, -19, 3, 8], [7, -13, 2.6, 8], [12, -12, 2.2, 8]]);
      } else if (kind === 'cling') {      // hängt an einer Hand unter der Brücke
        P([[0, 0, 2.2, 2], [1, 9, 2.4, 2], [3, 18, 2.8, 2]]); P([[7, 14, 4.6, 5], [8, 16, 4.2, 5]], 1, 0.05);
        P([[4, 19, 5.4], [5, 31, 6.4], [4, 40, 5]], 1, 0.2); P([[8, 21, 2.6, 4], [13, 31, 2.1, 4], [13, 40, 1.7, 4]]);
        P([[2, 38, 3.4], [1, 50, 2.6], [2, 58, 2.2], [5, 60, 1.6]]); P([[6, 38, 3.4, 3], [9, 49, 2.6, 3], [6, 58, 2, 3]]);
      } else if (kind === 'horse') {
        for (const [x, d, z] of [[-17, -2, -4], [9, 2, -4], [-13, 3, 4], [13, -2, 4]]) P([[x, -19, 4.4, z], [x + d, -10, 2.6, z], [x + d * 0.4, -1, 2.2, z]]);
        P([[-20, -25, 8], [-5, -23, 9], [10, -25, 8.4]], 1, 0.12); P([[11, -28, 6.6, 2], [19, -35, 4.8, 2], [24, -37, 4, 2]], 1, 0.1);
        P([[24, -37, 4, 3], [30, -29, 2.8, 3], [32, -26, 2.2, 3]], 1, 0.05); P([[-26, -27, 2.4], [-30, -16, 1.8], [-29, -7, 1.1]]);
      }
      T.paint(c, cols, { moon: [m + lx, f - 30 * s + ly], reach: 520, fill: opt.fill || 0.5, bark: 0.4, rim: opt.rim || 1 });
      rime(c, w, h, opt.snow || '#7ea6be', opt.hi || '#e4f6fc', seed, 0.13);
    }).c;
    return { cv: img, ax: m, ay: f };
  }
  const setFrozen = (c, F, x, y, flip = false) => { c.save(); c.translate(snap(x), snap(y)); if (flip) c.scale(-1, 1); c.drawImage(F.cv, -F.ax, -F.ay, F.cv.width * 2, F.cv.height * 2); c.restore(); };
  // Karren der Flüchtlinge mit Hausrat, Fuß der Räder bei y
  function fleeCart(c, x, y, s, cols, mx, snow) {
    const b = (dx, dy, w, h, k) => dither(c, x + dx * s, y + dy * s, w * s, h * s, (X, Y) => clamp(k + (Y - y - dy * s < 3 ? 0.4 : 0) + (wyrmNoise(X * 0.08, Y * 0.5) - 0.5) * 0.3, 0, 1), cols);
    b(-20, -32, 14, 14, 0.2); b(-7, -38, 13, 20, 0.28); b(7, -29, 13, 11, 0.16); b(-24, -19, 48, 7, 0.32);
    for (const dx of [-24, -10, 4, 21]) b(dx, -26, 3, 14, 0.36);
    b(22, -17, 22, 3, 0.3);
    const R = 11 * s, cy = y - R;
    dither(c, x - R - 4, cy - R, R * 2, R * 2, (X, Y) => { const dx = X - x + 4, dy = Y - cy, d = Math.hypot(dx, dy) / R, a = Math.atan2(dy, dx) * 8 / (Math.PI * 2); return d > 1 || (d < 0.74 && d > 0.24 && Math.abs(a - Math.round(a)) > 0.16) ? null : clamp(0.34 - dy / R * 0.3 + (dx * (mx - x) > 0 ? 0.14 : 0), 0, 1); }, cols);
    for (const [dx, dy, w] of [[-20, -34, 14], [-7, -40, 13], [7, -31, 13]]) { box(c, x + dx * s, y + dy * s, w * s, 4, snow); box(c, x + dx * s, y + dy * s, w * s, 2, '#eef8fc'); }
  }

  function passSky(c, w, h) {
    const [mx, my, mr] = SPAN.moon;
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y + (wyrmNoise(x * 0.006, y * 0.016) - 0.5) * 0.16, bands([
      [0, '#04050e'], [0.3, '#0a1024'], [0.58, '#16244a'], [0.8, '#2c4a70'], [1, '#4c7694'],
    ], 12));
    stars(c, w, 130, 503, ['#2c3a5c', '#4a5c84', '#8aa0c8', '#e4eeff'], 250);
    // Eishalo: Mond mit Ring und zwei Nebenmonden, wie an sehr kalten Nächten
    halo(c, mx, my, 250, [[0, '#d4ecff', 0.55], [0.16, '#8cb8dc', 0.3], [0.45, '#5078a8', 0.14], [1, '#1c3058', 0]], 9);
    dither(c, mx - 130, my - 130, 260, 260, (x, y) => { const d = Math.abs(Math.hypot(x - mx, y - my) - 112); return d > 7 ? null : d / 7; }, bands([[0, '#cfeaf8', 0.42], [0.5, '#8cb4e0', 0.2], [1, '#6a7cc0', 0]], 5), true);
    for (const s of [-1, 1]) dither(c, mx + s * 112 - 26, my - 14, 52, 28, (x, y) => Math.hypot((x - mx - s * 112) / 24, (y - my) / 11), bands([[0, '#f0fbff', 0.8], [0.4, '#a8d4ee', 0.4], [1, '#6a90c8', 0]], 6), true);
    disc(c, mx, my, mr, [[0, '#ffffff'], [0.5, '#e8f4fc'], [0.8, '#b8d0e6'], [1, '#86a4c8']]);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => { if (Math.hypot(x - mx, y - my) > mr - 3) return null; const n = wyrmNoise(x * 0.07 + 5, y * 0.08); return n > 0.55 ? (n - 0.55) * 4 : null; }, bands([[0, '#c0d6ea', 0.5], [1, '#94b2d2', 0.9]], 4));
  }
  /* Nordlicht: zwei Vorhänge als fertige Bilder, spaltenweise verschoben. Unten Türkis, nach oben Violett, mit senkrechten Strahlen */
  let aurora = null;
  const bakeAurora = () => aurora || (aurora = [
    [71, 158, 118, [[0, '#8a5ae0', 0], [0.4, '#7c5ad8', 0.16], [0.72, '#3cb4c0', 0.34], [0.94, '#7cf0d4', 0.6], [1, '#c0ffe8', 0.75]]],
    [83, 118, 92, [[0, '#c050c8', 0], [0.45, '#a050d0', 0.2], [0.8, '#4c8cd8', 0.32], [1, '#74e0e0', 0.55]]],
  ].map(([seed, base, tall, stops]) => makeLayer(1120, 200, (c, w, h) => {
    const low = perLine((x) => base + (wyrmNoise(x * 0.006, seed) - 0.5) * 80 + (wyrmNoise(x * 0.022, seed + 2) - 0.5) * 22);
    const ray = perLine((x) => (0.35 + 0.65 * wyrmNoise(x * 0.075, seed + 4)) * (0.55 + 0.6 * wyrmNoise(x * 0.3, seed + 6)) * clamp((wyrmNoise(x * 0.0065, seed + 9) - 0.24) * 3.2, 0, 1));
    dither(c, 0, 0, w, h, (x, y) => {
      const d = low(x) - y, r = ray(x);
      if (d < 0) return d < -54 ? null : (0.35 + 0.72 * r) * (1 + d / 54) ** 2.2 * 0.9;      // läuft auch nach unten weich aus
      const q = 1 - d / (tall * (0.5 + r));
      return q <= 0 ? null : q * (0.35 + 0.72 * r);
    }, bands(stops, 12));
  }, null).c));
  function passSkyFx(c, t, ox, oy) {
    const tick = Math.floor(t * 8) / 8;
    bakeAurora().forEach((cv, i) => {
      c.save(); c.globalAlpha = 0.72 + 0.2 * Math.sin(tick * (0.31 + i * 0.12) + i * 2);
      for (let x = 0; x < VIEW_W; x += 8) {
        const sx = clamp(Math.round((x + 80 + Math.sin(tick * 0.17 + x * 0.006 + i * 2) * 46 + Math.sin(tick * 0.41 + x * 0.021) * 14) / 2), 0, 556);
        c.drawImage(cv, sx, 0, 4, 100, ox + x, oy + snap(Math.sin(tick * 0.5 + x * 0.013 + i) * 6), 8, 200);
      }
      c.restore();
    });
  }

  // Wer auf der Brücke steht: [Art, x auf der fernen Ebene, Größe]
  const BRIDGE_FOLK = [
    ['old', 212, 1.12], ['mother', 262, 1.2], ['walk', 330, 1.22], ['horse', 428, 1.2], ['mother', 484, 1.2], ['child', 510, 0.76],
    ['walk', 552, 1.24], ['kneel', 590, 1.18], ['old', 640, 1.18], ['walk', 686, 1.22], ['child', 716, 0.78], ['reach', 752, 1.22], ['kneel', 794, 1.12],
  ];
  const BRIDGE_LAMPS = [[298, 1], [522, 0.8], [724, 1]];      // Laternen, in denen noch kaltes Licht glimmt
  const passGlow = (() => { let g = null; return () => g || (g = {
    cold: makeLayer(72, 72, (c) => dither(c, 0, 0, 72, 72, (x, y) => Math.hypot(x - 36, y - 36) / 36, bands([[0, '#d8ffff', 0.7], [0.3, '#7cd8ec', 0.34], [1, '#2c6cb0', 0]], 6)), null).c,
    warm: makeLayer(96, 96, (c) => dither(c, 0, 0, 96, 96, (x, y) => Math.hypot(x - 48, y - 48) / 48, bands([[0, '#ffd08a', 0.6], [0.3, '#f08a3a', 0.3], [1, '#8a3a2a', 0]], 6)), null).c,
  }); })();
  const PASS_WIN = [[-22, 122, 8, 16], [16, 122, 8, 16], [-3, 172, 8, 18]];      // erleuchtete Fenster, vom Turm aus
  let passFlag = null;

  function passFar(c, w, h) {
    const r = mulberry32(509), mx = SPAN_MOON, my = SPAN.moon[1], { tower: tx } = SPAN;
    // ferne Kette, davor eine nähere; in der Mitte bleibt das Tal offen
    alps(c, w, 420, [[40, 128, 0.8, 0.95], [178, 176, 0.8, 0.8], [300, 232, 0.6, 0.6], [700, 226, 0.6, 0.7], [806, 150, 0.95, 0.85], [956, 84, 1.0, 0.9], [1090, 140, 0.8, 0.8]], 3, RIME.peak, mx, [190, 330, 0.62]);
    alps(c, w, 440, [[-10, 172, 0.7, 0.9], [236, 282, 0.5, 0.5], [396, 316, 0.4, 0.34], [640, 312, 0.36, 0.5], [760, 268, 0.7, 0.8], [1010, 190, 0.8, 0.7], [1120, 170, 0.8, 0.8]], 23, RIME.crag, mx, [270, 400, 0.66]);
    // Dunst im Abgrund, leuchtet im Mondlicht
    dither(c, 0, 230, w, GROUND_Y - 230, (x, y) => {
      const n = wyrmNoise(x * 0.01, y * 0.035 + 3) * 0.7 + wyrmNoise(x * 0.03, y * 0.09) * 0.3;
      return clamp((y - 230) / 150 + (n - 0.5) * 0.8 - Math.abs(x - mx) / 1500, 0, 1);
    }, bands([[0, '#7ab0cc', 0], [0.4, '#6ea4c2', 0.16], [0.75, '#5c90b2', 0.32], [1, '#7cb2cc', 0.46]], 8), true);

    // Felswände der beiden Brückenköpfe
    const left = perLine((y) => 186 - (y - SPAN.y0) * 0.16 + rough(y, 41, 26)), right = perLine((y) => 800 + (y - SPAN.y1) * 0.1 + rough(y, 47, 26));
    const topL = perLine((x) => SPAN.y0 + 2 - Math.max(0, 120 - x) * 0.55 + rough(x, 43, 12) * clamp((150 - x) / 40, 0, 1)), topR = perLine((x) => SPAN.y1 + 2 - Math.max(0, x - 968) * 0.6 + rough(x, 49, 12) * clamp((x - 960) / 30, 0, 1));
    rimeCrag(c, 0, 200, 220, h - 200, (x, y) => Math.min(left(y) - x, y - topL(x)), 5, RIME.crag, 1);
    rimeCrag(c, 770, 200, w - 770, h - 200, (x, y) => Math.min(x - right(y), y - topR(x)), 9, RIME.crag, -1);
    // gefrorener Wasserfall unter dem Turm
    dither(c, 818, SPAN.y1, 82, 150, (x, y) => {
      const q = (y - SPAN.y1) / 150, l = 834 - q * 12 + rough(y, 3, 8), rr = 868 + q * 24 + rough(y, 6, 8);
      if (x < l || x > rr || q < 0.02) return null;
      const str = wyrmNoise(x * 0.2 + wyrmNoise(y * 0.03, 2) * 1.2, y * 0.012) * 0.7 + wyrmNoise(x * 0.5, y * 0.03) * 0.3;
      return clamp(0.12 + str * 0.95 - (x - l) / (rr - l) * 0.28 + q * 0.1, 0, 1);
    }, RIME.ice);

    // Turm der Jarle: Tor mit Fallgatter, Wehrgang, Fenster
    const half = (y) => (y < 104 ? 54 : 44 + (y - 104) * 0.05), jag = (x) => (Math.floor((x - tx + 54) / 12) % 2 ? 11 : 0);
    litStone(c, tx - 62, 60, 124, SPAN.y1 - 54, (x, y) => {
      const dx = x - tx;
      if (y < 72 + (y < 90 ? jag(x) : 0) || y > SPAN.y1 + 4 || Math.abs(dx) > half(y)) return null;
      const gate = ogive(dx + 4, y, 20, 240, SPAN.y1 + 2);
      if (gate > 0) return Math.abs(((dx + 104) % 8) - 4) < 1.2 || Math.abs(((y + 4) % 12) - 6) < 1.2 ? 0.34 : 0.02;
      if (gate > -6) return 0.42 + (wyrmNoise(x * 0.2, y * 0.2) - 0.5) * 0.3;
      if (y > 100 && y < 108) return 0.08;
      const round = 0.36 - dx / half(y) * 0.26;
      return clamp(masonry(x + 400, y, 15, 9, 7, round) - (y < 100 ? 0 : 0.03), 0, 1);
    }, RIME.stone, mx, 0.4);
    for (let k = 0; k < 9; k++) box(c, tx - 52 + k * 12, 104, 5, 8, '#0a0f1c');                       // Kragsteine
    for (const [dx, y, ww, hh] of PASS_WIN) { box(c, tx + dx - 2, y - 2, ww + 4, hh + 4, '#080b14'); box(c, tx + dx, y, ww, hh, '#f09a48'); box(c, tx + dx, y, ww, 4, '#ffd890'); box(c, tx + dx + ww / 2 - 1, y, 2, hh, '#1a1014'); box(c, tx + dx, y + hh / 2, ww, 2, '#1a1014'); }
    // Schnee auf den Zinnen, Eis über Wehrgang und Torbogen
    for (let x = tx - 54; x < tx + 54; x += 2) { const y = 72 + jag(x + 1); box(c, x, y - 3, 2, 5, x < tx + 20 ? '#e2f0fa' : '#8ba6c4'); }
    icicles(c, r, tx - 52, tx + 52, () => 110, 7, 34, mx, 0.72);
    icicles(c, r, tx - 26, tx + 18, (x) => 240 - Math.sqrt(Math.max(0, 1 - ((x - tx + 4) / 26) ** 2)) * 26, 5, 38, mx, 0.8);

    // Pfosten des linken Brückenkopfs: zwei Stämme mit Drachenhaupt, der hintere dunkler
    for (const [dx, tone, z] of [[-16, 0.7, 0], [4, 1, 6]]) {
      const x = SPAN.x0 + dx, T = timber(x - 40, 84, 90, 226);
      T.path([[x, 304, 10, z], [x + 1, 220, 8.5, z], [x, 140, 8, z], [x + 2, 116, 8, z]], { seed: 3 + dx, tone, rough: 0.12 });
      T.path([[x + 2, 118, 8, z], [x + 8, 106, 7.4, z], [x + 20, 104, 5.4, z], [x + 31, 110, 3.2, z]], { seed: 5, tone });      // Schnauze
      T.path([[x + 14, 116, 3.6, z], [x + 24, 119, 2.4, z], [x + 29, 117, 1.4, z]], { seed: 6, tone });
      T.path([[x + 4, 104, 4, z], [x - 6, 94, 2.8, z], [x - 16, 92, 1.2, z]], { seed: 7, tone });                                   // Horn
      T.paint(c, RIME.wood, { moon: [mx, my], reach: 420, fill: 0.4 });
      box(c, x + 14, 106, 4, 2, '#04050a');
      for (let k = 0; k < 4; k++) box(c, x - 9, 150 + k * 5, 19, 2, k % 2 ? '#29304a' : '#5c7090');
      box(c, x - 4, 96, 12, 3, '#e2f0fa'); box(c, x + 8, 100, 14, 3, '#c0d6ea');
      icicles(c, r, x + 6, x + 32, () => 116, 6, 18, mx, 0.8);
    }

    // hinteres Seil und Hänger, dunkler; die Tragseile laufen bis in die Turmmauer
    const rope = (fn, dx, dy, rad, tone, seed) => { const T = timber(140, 80, 740, 270), pts = []; for (let x = SPAN.x0; x <= SPAN.x1; x += 40) pts.push([x + dx, fn(x) + dy, rad]);
      if (fn === spanRope) pts.push([SPAN.tower - 42, SPAN.top1 - 24 + dy, rad]); T.path(pts, { seed, rough: 0.12, tone }); T.paint(c, RIME.wood, { moon: [mx, my], reach: 420, fill: 0.5, bark: 0.5 }); };
    rope(spanRope, -10, -8, 2.4, 0.6, 11);
    for (let x = SPAN.x0 + 22; x < SPAN.x1 - 10; x += 50) box(c, x - 8, spanRope(x) - 8, 2, spanDeck(x) - spanRope(x), '#18243c');
    // Eisvorhang unter der Brücke
    icicles(c, r, SPAN.x0 + 14, SPAN.x1 - 6, (x) => spanDeck(x) + 8, 7, 62, mx, 0.62);
    // Lauffläche: Balken quer, von der Stirnseite gesehen, darüber verharschter Schnee
    dither(c, SPAN.x0, 280, SPAN.x1 - SPAN.x0, 60, (x, y) => {
      const y0 = spanDeck(x), n = Math.floor(x / 9), own = wyrmHash(n, 5), d = y - y0 - (own - 0.5) * 3, ex = x - n * 9;
      if (d < -3 || d > 10 + own * 4) return null;
      if (d < 1 + wyrmNoise(x * 0.12, 4) * 3) return 0.94 - Math.max(0, d) * 0.1;
      if (ex < 1.6) return 0.03;
      return clamp(0.18 + own * 0.2 + (ex < 3.6 ? 0.18 : 0) - d * 0.012 + (Math.hypot(ex - 5, d - 6) < 1.7 ? 0.2 : 0), 0, 1);
    }, RIME.wood);
    // die Erfrorenen; der Karren hinter dem Pferd
    const put = (kind, x, s, y, seed) => {
      const K = kind === 'child' ? 'walk' : kind, lx = mx - x, ly = my - y + 30;
      setFrozen(c, frozen(K, s, lx, ly, seed, RIME.dead), x, y);
    };
    fleeCart(c, 374, spanDeck(374) - 1, 1.08, RIME.dead, mx, '#9cc0d4');
    BRIDGE_FOLK.forEach(([kind, x, s], i) => put(kind, x, s, spanDeck(x) - 1, 31 + i * 3));
    put('cling', 470, 0.9, spanDeck(470) + 6, 77); put('cling', 652, 0.86, spanDeck(652) + 6, 79);
    // vorderes Geländer und Tragseil, über den Figuren; an einer Stelle ist ein Hänger gerissen
    for (let x = SPAN.x0 + 26; x < SPAN.x1 - 10; x += 50) {
      const y0 = spanRope(x), y1 = spanDeck(x), torn = Math.abs(x - 598) < 8;
      if (torn) { for (let k = 0; k < 40; k += 2) box(c, x + Math.sin(k * 0.09) * 5, y0 + k, 2, 2, '#5c7090'); continue; }
      box(c, x, y0, 3, y1 - y0 + 6, '#29304a'); box(c, x, y0, 2, y1 - y0, x < mx ? '#10131f' : '#5c7090'); if (x < mx) box(c, x + 2, y0, 2, y1 - y0, '#5c7090');
      icicle(c, x + 1, y0 + 2, 5, 14 + r() * 20, mx, 0.8);
    }
    rope((x) => spanDeck(x) - 13 + Math.sin(x * 0.1257) * 2.5, 0, 0, 1.2, 0.8, 13);
    rope(spanRope, 0, 0, 3.6, 1, 17);
    icicles(c, r, SPAN.x0 + 8, SPAN.x1 - 4, (x) => spanRope(x) + 2, 9, 30, mx, 0.78);
    for (let x = SPAN.x0 + 4; x < SPAN.x1; x += 2) if (wyrmNoise(x * 0.08, 9) > 0.35) box(c, x, spanRope(x) - 5, 2, 3, '#e2f0fa');
    for (const [x, s] of BRIDGE_LAMPS) { const y = spanDeck(x) - 34; box(c, x - 1, y - 14, 2, 10, '#10131f'); box(c, x - 4, y - 4, 10, 12, '#10131f'); box(c, x - 2, y - 2, 6, 8, s ? '#a8f0f8' : '#4c84a2'); box(c, x - 4, y - 6, 10, 2, '#e2f0fa'); }
    // am Tor: wer es bis dorthin geschafft hat
    for (const [k, x, s, i] of [['kneel', 836, 1, 91], ['reach', 856, 1.02, 93], ['sit', 918, 1, 95], ['kneel', 942, 0.9, 97]]) put(k, x, s, SPAN.y1 + 3, i);

    passFlag = makeLayer(44, 104, (b) => {      // Banner der Jarle: gekrönter Wolfskopf auf Blutrot, unten zerfetzt
      dither(b, 0, 0, 44, 104, (x, y) => { const hem = 88 + rough(x, 5, 30); return y > hem || x < 3 || x > 41 ? null : clamp(0.5 + Math.sin(x * 0.34) * 0.2 - y / 300 + (wyrmNoise(x * 0.2, y * 0.1) - 0.5) * 0.3, 0, 1); }, bands([[0, '#2a0812'], [0.5, '#6e1420'], [1, '#b0322e']], 7));
      const S = '#d8c8a0'; for (const x of [12, 20, 28]) box(b, x, 26, 4, 8, S); box(b, 12, 32, 20, 6, S); box(b, 12, 42, 6, 8, S); box(b, 26, 42, 6, 8, S); box(b, 14, 46, 16, 10, S); box(b, 18, 56, 8, 10, S); box(b, 16, 50, 4, 2, '#3a0a14'); box(b, 24, 50, 4, 2, '#3a0a14');
      box(b, 2, 0, 40, 4, '#29304a');
    }).c;
    bakeAurora(); passGlow();
  }
  function passFarFx(c, t, ox, oy, calm = 0) {
    const G = passGlow(), { tower: tx } = SPAN, tick = Math.floor(t * 10) / 10;
    // Banner am Turm, zeilenweise im Wind
    if (passFlag) for (let j = 0; j < 52; j++) c.drawImage(passFlag, 0, j, 22, 1, ox + tx + 14 + snap(Math.sin(tick * 3.1 - j * 0.13) * j * 0.1 - j * 0.12), oy + 146 + j * 2 - 34, 44 * 0.8, 2);
    const glowAt = (cv, x, y, s, a) => { c.save(); c.globalAlpha = clamp(a, 0, 1); c.drawImage(cv, ox + snap(x - s / 2), oy + snap(y - s / 2), s, s); c.restore(); };
    for (const [i, [dx, y, ww, hh]] of PASS_WIN.entries()) glowAt(G.warm, tx + dx + ww / 2, y + hh / 2, 72, 0.55 + 0.12 * Math.sin(tick * 5 + i * 2));
    for (const [i, [x]] of BRIDGE_LAMPS.entries()) glowAt(G.cold, x + 1, spanDeck(x) - 32, 64, (0.62 + 0.25 * Math.sin(tick * 1.7 + i * 2.2)) * (1 - calm * 0.5));
    // Schnee weht vom Seil und von den Planken in die Tiefe
    for (let k = 0; k < 46; k++) {
      const q = (t * (0.22 + (k % 5) * 0.03) + k * 0.217) % 1, x0 = SPAN.x0 + ((k * 137) % 640), y0 = k % 3 ? spanDeck(x0) + 2 : spanRope(x0);
      c.globalAlpha = 0.8 * (1 - q); box(c, ox + x0 + q * 70 + Math.sin(q * 9 + k) * 4, oy + y0 + q * (k % 3 ? 74 : 34), q < 0.3 ? 4 : 2, 2, k % 4 ? '#c4e0ee' : '#ffffff');
    }
    c.globalAlpha = 1;
  }

  // verschneite Tanne aus der Nähe: hängende Lagen, oben Schnee, darunter dunkle Nadeln
  function snowFir(c, x, base, h, seed, mx, k = 1) {
    const tiers = 7 + (seed % 3), wide = h * 0.25, s = x < mx ? 1 : -1;
    box(c, x - h * 0.018, base - h * 0.16, h * 0.036 + 2, h * 0.17, '#080a12');
    dither(c, x - wide * 1.4, base - h, wide * 2.8, h * 0.95, (X, Y) => {
      const d = X - x, side = d > 0 ? 1 : 0, f = (Y - base + h) / (h * 0.92);
      const droop = Math.abs(d) / wide * 0.62, q = f * tiers - droop + wyrmNoise(X * 0.05, seed + side) * 0.35, n = Math.floor(q), l = q - n;
      if (q < 0 || n >= tiers) return null;
      const hw = ((n + 1) / tiers) ** 0.85 * wide * (0.72 + 0.5 * wyrmHash(n, seed + side)) * (0.45 + 0.6 * l) + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 5;
      if (Math.abs(d) > hw) return null;
      const load = 0.42 + wyrmNoise(X * 0.09, n * 5 + seed) * 0.3;      // Schneelast der Lage
      if (l < load) return clamp((0.5 + (d * s) / wide * 0.32 - l * 0.3 + (wyrmNoise(X * 0.16, Y * 0.16) - 0.5) * 0.3) * k, 0.06, 1);
      return clamp((0.1 + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 0.14) * k, 0, 1);
    }, RIME.snow);
  }
  // Mittelgrund: Schneewehen am Rand des Abgrunds, Tannen als Rahmen, davor die, die nicht einmal bis zur Brücke kamen
  const passDrift = (x) => GROUND_Y - 34 + Math.sin(x * 0.009 + 1) * 9 + Math.sin(x * 0.023) * 5 - 46 * Math.exp(-(((x - 70) / 150) ** 2)) - 54 * Math.exp(-(((x - 1330) / 160) ** 2));
  const PASS_CLOTH = [[392, 0, 0.9], [848, 1, 1]];      // Schals der Erfrorenen im Wind: [x, Farbe, Größe]
  function passMid(c, w, h) {
    const r = mulberry32(521), mx = 216 + SPAN.moon[0], lx = (x) => mx - x;
    const drift = (off, k, seed) => dither(c, 0, 300, w, h - 300, (x, y) => {
      const top = passDrift(x + seed * 90) + off + rough(x, seed, 5), d = y - top;
      if (d < 0) return null;
      const slope = (passDrift(x + seed * 90 + 8) - passDrift(x + seed * 90 - 8)) / 16 * (x < mx ? -1 : 1);
      return clamp((d < 3 ? 0.74 : 0.46 - d * 0.0066 + slope * 0.5 + (wyrmNoise(x * 0.018 + y * 0.03, y * 0.11 + seed) - 0.5) * 0.34) * k, 0, 1);
    }, RIME.snow);
    // Rahmen: hohe Tannen an den Enden, mit niedrigen in die Mitte auslaufend
    for (const [x, hh, s] of [[150, 190, 3], [236, 140, 5], [1160, 128, 6], [1238, 200, 8]]) snowFir(c, x, passDrift(x) + 14, hh, s, mx, 0.62);
    drift(0, 0.8, 1);
    for (const [x, hh, s] of [[36, 372, 11], [112, 250, 14], [1306, 262, 17], [1376, 380, 19]]) snowFir(c, x, passDrift(x) + 34, hh, s, mx, 0.8);
    // Schädelpfähle der Jarle: bis hierher und nicht weiter
    for (const [x, hh] of [[318, 96], [520, 82], [742, 88], [1010, 80], [1104, 100]]) {
      const y = passDrift(x) + 16;
      box(c, x, y - hh, 4, hh, '#0c0f1a'); box(c, x < mx ? x + 2 : x, y - hh, 2, hh, '#40566e'); skull(c, x + 1, y - hh + 14, '#7088a0', '#d4e8f4'); box(c, x, y - hh - 8, 4, 16, '#40566e');
      for (let k = 0; k < 3; k++) box(c, x - 3 + k * 4, y - hh + 20, 2, 4 + ((k * 5) % 3) * 4, '#8ccadc');
    }
    const near = (kind, x, s, seed, dy = 16, flip = false) => setFrozen(c, frozen(kind, s, flip ? -lx(x) : lx(x), -250, seed, RIME.near, { fill: 0.42, snow: '#5c809c', hi: '#c4e0ee' }), x, passDrift(x) + dy, flip);
    fleeCart(c, 446, passDrift(446) + 18, 1.5, RIME.near, mx, '#7c9cb4');
    near('horse', 548, 1.5, 201, 20);
    for (const [k, x, s, dy, flip] of [['sit', 388, 1.45, 20], ['kneel', 640, 1.4, 20], ['mother', 846, 1.4, 14], ['sit', 902, 1.4, 20, true], ['old', 1052, 1.4, 16]]) near(k, x, s, 207 + x, dy, flip);
    drift(26, 1, 2);
    // halb verweht: Hand, Schild, Stab
    for (const [x, a] of [[300, 0], [716, 1], [960, 0], [1140, 1]]) {
      const y = passDrift(x + 180) + 28;
      if (a) { disc(c, x, y - 2, 15, [[0, '#4c5c74'], [0.6, '#273650'], [1, '#10182a']]); disc(c, x, y - 2, 4, [[0, '#a8c0d4'], [1, '#40566e']]); box(c, x - 12, y - 15, 20, 3, '#c4dcec'); dither(c, x - 20, y + 2, 40, 16, (X, Y) => 0.6 - (Y - y) * 0.02, RIME.snow); }
      else { const T = timber(x - 20, y - 34, 40, 44); T.path([[x, y + 8, 3.6], [x + 1, y - 10, 2.8], [x + 3, y - 18, 3]], { seed: x }); for (const [dx, dy] of [[-3, -28], [1, -31], [6, -30], [9, -24]]) T.path([[x + 3, y - 18, 1.5], [x + dx, y + dy, 1.1]], { seed: x }); T.paint(c, RIME.near, { moon: [mx, 170], reach: 420, fill: 0.5, bark: 0.2 }); box(c, x, y - 31, 4, 2, '#e4f6fc'); }
    }
  }
  function passMidFx(c, t, ox, oy) {
    const tick = Math.floor(t * 12) / 12;
    for (const [x, k, s] of PASS_CLOTH) {      // zerrissene Schals, die noch wehen
      const y = passDrift(x) - (k ? 38 : 16);
      for (let i = 0; i < 15; i++) box(c, ox + x + i * 3 * s, oy + y - i * 0.5 + Math.sin(tick * 6 - i * 0.55 + k) * i * 0.42, 4, i > 11 ? 2 : 5, k ? (i % 4 ? '#5a1a26' : '#7c2a30') : (i % 4 ? '#24405a' : '#3a5c78'));
    }
    // Fegender Schnee über den Wehen
    for (let i = 0; i < 40; i++) {
      const x = ((i * 211 + t * (90 + (i % 5) * 26)) % 1500) - 40, sx = ox + x;
      if (sx < -30 || sx > VIEW_W + 10) continue;
      c.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(t * 1.4 + i)); box(c, sx, oy + passDrift(x) - 4 + ((i * 7) % 46) + Math.sin(t * 2 + i) * 3, 10 + (i % 4) * 6, 2, i % 3 ? '#a4c4da' : '#e4f4fc');
    }
    c.globalAlpha = 1;
  }
  /* ---- Boden: vom Wind gerippter Schnee, dazwischen blankes Eis, das spiegelt (passWet). Darunter liegen die, die den See
     neben der Brücke versucht haben ---- */
  const GLAZE = [[170, 33, 135, 15], [520, 36, 165, 17], [905, 30, 120, 13], [1235, 37, 160, 17], [1560, 31, 130, 14], [1830, 36, 110, 16]];      // [x, y, rx, ry]
  const glaze = (x, y) => {      // > 0: blankes Eis
    let v = -1;
    for (const [px, py, rx, ry] of GLAZE) if (Math.abs(x - px) < rx * 1.5) v = Math.max(v, 1 - Math.hypot((x - px) / rx, (y - py) / ry));
    return v < -0.6 ? v : v + (wyrmNoise(x * 0.03, y * 0.09 + 7) - 0.5) * 0.75 + (wyrmNoise(x * 0.11, y * 0.3) - 0.5) * 0.22;
  };
  function passWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => (y > 7 && glaze(x, y) > 0.03 ? 0 : null), [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function passGround(c, w, h) {
    const r = mulberry32(533), fade = (y) => 1 - 0.6 * Math.pow(y / h, 0.95), dry = (x, y) => glaze(x, y) < -0.12;
    const SNOW = bands([[0, '#070c1a'], [0.22, '#14203a'], [0.46, '#2e4562'], [0.7, '#62809e'], [0.88, '#a6c2d8'], [1, '#eef8fe']], 14);
    // weiche Wehen, darauf flache Windrippen mit einer Schattenkante; nach vorn ins Blau
    const height = (x, y) => { const q = Math.log(1 + y * 0.05) * 9; return wyrmNoise(x * 0.011, q * 0.42 + 3) * 0.7 + wyrmNoise(x * 0.034 + 7, q * 0.8) * 0.3; };
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.97;
      const v = height(x, y), q = Math.log(1 + y * 0.05) * 9, s = q * 0.62 + x * 0.0045 + wyrmNoise(x * 0.01, q * 0.35) * 2.6, f = s - Math.floor(s);
      const on = clamp(wyrmNoise(x * 0.014 + 5, Math.floor(s) * 3.1) * 2.6 - 1.05, 0, 1);      // jede Rippe reißt immer wieder ab
      const rip = f > 0.9 ? -0.26 : f > 0.76 ? 0.12 : 0;
      return clamp((0.8 + (height(x + 6, y) - v) * 1.6 + (v - 0.5) * 0.5 + rip * on + (wyrmNoise(x * 0.3, y * 0.5) - 0.5) * 0.05) * fade(y) + (wyrmHash(x >> 1, y >> 1) > 0.996 ? 0.25 : 0), 0, 1);
    }, SNOW);
    // blankes Eis: tief dunkelblau, zum Rand hin milchig, mit weißen Sprüngen
    dither(c, 0, 0, w, h, (x, y) => {
      const p = glaze(x, y);
      if (y < 7 || p < 0) return p > -0.05 && y > 5 ? 0.92 * (0.5 + 0.5 * fade(y)) : null;
      if (glaze(x, y - 3) < 0) return 0.1;
      const crack = Math.abs(wyrmNoise(x * 0.028 + y * 0.02, y * 0.07 + 40) - 0.5) < 0.012 || Math.abs(wyrmNoise(x * 0.05 - y * 0.05, y * 0.05 + 61) - 0.5) < 0.009;
      return clamp((0.24 + Math.max(0, 0.22 - p) * 1.2 + (wyrmNoise(x * 0.02, y * 0.4) - 0.5) * 0.24 + (crack ? 0.36 : 0)) * (0.5 + 0.5 * fade(y)), 0, 1);
    }, RIME.ice);
    // unter dem Eis: bleiche Gesichter und Hände, die dagegen drücken
    for (const [x, y, s] of [[150, 34, 1], [470, 38, -1], [588, 34, 1], [905, 31, -1], [1190, 38, 1], [1300, 36, -1], [1556, 32, 1], [1822, 37, -1]]) {
      dither(c, x - 17, y - 11, 34, 22, (X, Y) => {
        const u = (X - x) / 14, v = (Y - y) / 9, d = Math.hypot(u, v * (v > 0 ? 0.86 : 1));
        if (d > 1.16) return null;
        if (d > 1) return 0.1;
        if (Math.hypot((Math.abs(u) - 0.4) / 0.24, (v + 0.16) / 0.26) < 1 || Math.hypot(u / 0.2, (v - 0.6) / 0.3) < 1) return 0.03;
        return 0.78 - d * 0.3 - (Math.abs(u) < 0.1 && v > 0 ? 0.12 : 0);
      }, RIME.ice);
      const hx = x + s * 32;
      dither(c, hx - 8, y - 4, 16, 10, (X, Y) => (Math.hypot((X - hx) / 7, (Y - y - 1) / 4.2) > 1 ? null : 0.66), RIME.ice);
      for (let i = 0; i < 4; i++) box(c, hx - 7 + i * 4, y - 9 - (i % 3 ? 2 : 0), 2, 8 + (i % 3 ? 2 : 0), '#6cb0c8'); box(c, hx - s * 9, y - 1, 4, 2, '#6cb0c8');
    }
    // Fährten: eine Reihe Menschen, dazwischen Krallen
    for (const [x0, x1, y, k] of [[20, 420, 22, 0], [640, 1130, 30, 0], [980, 1440, 16, 1], [1380, 1900, 26, 0], [260, 900, 74, 1]]) for (let x = x0, i = 0; x < x1; x += k ? 26 : 19, i++) {
      const fy = y + (i % 2 ? 5 : 0) + Math.sin(x * 0.012) * 5;
      if (!dry(x, fy)) continue;
      if (k) { box(c, x, fy, 6, 3, '#3a5270'); for (const d of [0, 4]) box(c, x + 6, fy - 2 + d, 4, 2, '#3a5270'); }
      else { box(c, x, fy, 8, 4, '#3a5270'); box(c, x + 9, fy, 3, 3, '#3a5270'); }
      box(c, x, fy + (k ? 3 : 4), k ? 8 : 11, 2, '#c4dae8');
    }
    // was sie fallen ließen: Bündel, Schilde, Klingen, eine Puppe, Gebein; am unteren Rand jeweils angeweht
    const drift = (x, y, q) => dither(c, x - q, y, q * 2, q * 0.45, (X, Y) => (Math.hypot((X - x) / q, (Y - y - q * 0.1) / (q * 0.3)) > 1 ? null : clamp((0.72 - (Y - y) * 0.03) * fade(y), 0, 1)), SNOW);
    for (let i = 0; i < 20; i++) {
      const x = (i + 0.2 + r() * 0.6) * w / 20, y = 13 + r() * 36, q = 13 + y * 0.12;
      if (!dry(x, y)) continue;
      switch (i % 5) {
        case 0: warShield(c, x, y - 2, q, 0.4 + i, 1, i); drift(x + 3, y + 3, q + 5); break;
        case 1: litLine(c, [[x - 12, y + 4], [x + 13, y - 9]], 2, ['#04060e', '#3a4c68', '#c4dcec']); litLine(c, [[x + 5, y - 9], [x + 11, y - 3]], 2, ['#04060e', '#4a3a30', '#a08a6c']); drift(x - 8, y + 3, 11); break;
        case 2: pixEllipse(c, x, y, 11, 7, '#04060e'); pixEllipse(c, x, y, 9, 6, '#3c3440'); pixEllipse(c, x - 2, y - 2, 6, 3, '#6a5a60'); box(c, x - 1, y - 7, 2, 12, '#1c1822'); box(c, x - 8, y - 6, 12, 2, '#d4e8f4'); drift(x + 2, y + 4, 14); break;
        case 3: skull(c, x, y, '#6c8298', '#d4e8f4'); drift(x + 1, y + 5, 11); break;
        default: box(c, x - 4, y - 2, 8, 8, '#7c2a30'); box(c, x - 3, y - 8, 6, 6, '#b89c80'); box(c, x - 3, y - 8, 6, 2, '#4a3028'); box(c, x - 8, y - 1, 4, 2, '#b89c80'); box(c, x + 4, y + 1, 4, 2, '#b89c80'); box(c, x - 1, y - 5, 2, 2, '#04060e'); drift(x, y + 4, 10);
      }
    }
    for (let i = 0; i < 18; i++) { const x = r() * w, y = 6 + r() * 60; if (!dry(x, y)) continue; box(c, x, y, 4 + (i % 3) * 2, 2, i % 4 ? '#a8d4e4' : '#f4ffff'); box(c, x, y + 2, 4, 2, '#3c5674'); }      // Eisbrocken
  }

  /* Vordergrund: Schneewehen im Mondlicht, dahinter im Wechsel ein Runenstein, ein Karrenrad, eine Hand, vereiste Helme und
     geknickte Tannenspitzen; alles bleibt unter den Füßen (FRONT_TOP) */
  function passFront(c) {
    const r = mulberry32(547), base = VIEW_H + 6, N = 10, top0 = FRONT_TOP + 4;
    const dim = (cols, k = 0.6) => cols.map(([a, b, d, e]) => [a * k, b * k, d * k, e]), S = dim(RIME.snow, 0.72), W3 = ['#020309', '#121828', '#3c5068'], I3 = ['#020309', '#1a2438', '#5c7894'], B3 = ['#020309', '#2c3c50', '#86a4b8'];
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 108;
      switch (i % 5) {
        case 0: {      // Runenstein der Jarle
          dither(c, fx - 34, top0, 70, base - top0, (X, Y) => {
            const u = (X - fx - (Y - VIEW_H) * 0.12) / 25, v = (Y - top0) / 78;
            if (Math.abs(u) > 0.78 + v * 0.22 || v < 0.06 + u * u * 0.16 + (wyrmNoise(X * 0.1, 3) - 0.5) * 0.08) return null;
            if (v < 0.16 + u * u * 0.16) return 0.9;
            return clamp(0.36 - u * 0.2 + (wyrmNoise(X * 0.08, Y * 0.08) - 0.5) * 0.4, 0, 1);
          }, dim(RIME.stone));
          for (const [a, b, d, e] of [[-8, 26, 2, 24], [-6, 26, 8, 6], [2, 32, 8, 2], [6, 32, 2, 8], [-8, 58, 14, 2], [-2, 52, 2, 14]]) box(c, fx + a, top0 + b, d, e, '#4c9cb8');
          break;
        }
        case 1: cartWheel(c, fx, VIEW_H - 16, 46, 0.3, dim(RIME.wood, 0.8)); for (let k = -3; k < 4; k++) icicle(c, fx + k * 11, VIEW_H - 16 - Math.sqrt(46 * 46 - (k * 11) ** 2) * 0.78, 4, 12 + (k * k * 5) % 12, fx, 0.55); break;
        case 2: {      // eine Hand, die aus der Wehe ragt
          const T = timber(fx - 50, top0 - 6, 100, 96);
          T.path([[fx + 6, base, 10], [fx + 2, VIEW_H - 34, 8], [fx, VIEW_H - 44, 9]], { seed: 9, rough: 0.12 });
          for (const [dx, dy, ex, ey] of [[-6, -46, -16, -58], [-2, -50, -7, -70], [3, -50, 4, -73], [7, -47, 14, -66], [8, -40, 20, -48]]) T.path([[fx + dx * 0.6, VIEW_H - 42, 4], [fx + dx * 1.3, VIEW_H + dy - 6, 3.3], [fx + ex, VIEW_H + ey, 2]], { seed: 5 + dx, rough: 0.08 });
          T.paint(c, dim(RIME.near, 0.8), { moon: [fx - 90, top0 - 120], reach: 400, fill: 0.36, bark: 0.2 });
          break;
        }
        case 3: hoardSkull(c, fx + 34, VIEW_H - 24, 1, B3); warHelm(c, fx - 18, VIEW_H - 34, -1, 1, -0.14, 1.4); box(c, fx - 30, VIEW_H - 52, 20, 3, '#86a4b8'); hoardSkull(c, fx + 74, VIEW_H - 16, -1, B3); litLine(c, [[fx + 4, base], [fx + 16, top0 + 8]], 3.4, W3); hoardPoly(c, fx + 16, top0 + 12, 0.18, [[-5, 3], [-6, -3], [0, -11], [6, -3], [5, 3]], I3, 2); break;
        default: for (const [dx, hh, sd] of [[-34, 62, 3], [6, 74, 5], [44, 56, 7]]) snowFir(c, fx + dx, base + 12, hh + 6, sd, fx - 90, 0.62);
      }
      for (const [dx, hw, hh, s] of [[10, 118 + r() * 26, 32 + r() * 12, 0], [170, 94, 24, 3]]) {      // Wehen davor
        const cx = x + dx, top = perLine((X) => Math.max(top0, base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) ** 0.9 - (wyrmNoise(X * 0.03, i * 7 + s) - 0.4) * 10 + 8));
        dither(c, cx - hw, VIEW_H - 74, hw * 2, 80, (X, Y) => {
          const d = Y - top(X);
          return d < 0 ? null : clamp((d < 3 ? 0.86 : 0.4 - d * 0.011) + (top(X + 4) - top(X - 4)) * -0.03 * (d < 12 ? 1 : 0.4) + (wyrmNoise(X * 0.03 + Y * 0.05, Y * 0.16) - 0.5) * 0.3, 0, 1);
        }, S);
      }
    }
  }

  /* Feuerkorb der Jarle: beschlagener Pfahl mit eisernem Korb, auf der windabgewandten Seite lang vereist; mal mit Hirschschädel, mal mit
     Rundschild. Gebacken (lightPic), die Flamme schlägt im Wind zur Seite (passLight). Fuß = (38, 168) */
  let jarlFires = null;
  const passLightPic = (i) => (jarlFires || (jarlFires = [0, 1].map((n) => bowlPic(makeLayer(76, 172, (c) => {
    const X = 38, Y = 168, T = timber(0, 0, 76, 172), WOODY = bands([[0, '#05050a'], [0.28, '#17131a'], [0.55, '#3c2e2c'], [0.8, '#7a5e4c'], [1, '#d4b48c']], 11), IRON = ['#04050a', '#28303e', '#8094a8'];
    T.path([[X - 1, Y + 2, 7.4], [X + 1, Y - 50, 5.8], [X, Y - 112, 5.2]], { seed: 610 + n, rough: 0.12 });
    for (const s of [-1, 1]) T.path([[X + s * 17, Y + 1, 3.6, -3], [X + s * 3, Y - 34, 3, -3]], { seed: 613 + s, rough: 0.12 });      // Streben
    T.path([[X - 20, Y - 98, 2.8, 6], [X, Y - 100, 3.2, 6], [X + 20, Y - 97, 2.8, 6]], { seed: 616, rough: 0.1 });
    T.paint(c, WOODY, { moon: [X, Y - 200], reach: 260, fill: 0.72, rim: 0.7, fire: [X, Y - 138, 80], fireCols: WAR.fire });
    for (const v of [40, 78, 108]) { box(c, X - 8, Y - v, 16, 5, '#04050a'); box(c, X - 7, Y - v, 14, 3, '#3c4858'); box(c, X - 7, Y - v, 14, 2, '#94a8ba'); box(c, X - 1, Y - v, 2, 3, '#e4f0f8'); }
    // Korb: Glut hinter Eisenbändern
    dither(c, X - 17, Y - 138, 34, 26, (x, y) => { const v = (y - Y + 138) / 26, hw = 16 - v * v * 9; return Math.abs(x - X) > hw ? null : clamp(1 - v * 0.95 + (wyrmNoise(x * 0.3, y * 0.3 + n) - 0.5) * 0.7, 0, 1); }, WAR.ember);
    for (const k of [-1, -0.5, 0, 0.5, 1]) litLine(c, [[X + k * 19, Y - 146 - (k % 1 ? 0 : 4)], [X + k * 16, Y - 126], [X + k * 6, Y - 112]], 2, IRON);
    for (const [v, hw] of [[139, 19], [125, 15]]) litLine(c, [[X - hw, Y - v], [X + hw, Y - v]], 2, IRON);
    if (n) { warShield(c, X, Y - 62, 15, 0.3, 1, 21); box(c, X - 9, Y - 77, 14, 3, '#e4f0f8'); }
    else {      // Hirschschädel
      const B = ['#04050a', '#8a94a0', '#dce8ee'];
      for (const s of [-1, 1]) { litLine(c, [[X + s * 5, Y - 72], [X + s * 13, Y - 79], [X + s * 15, Y - 90]], 2, B); litLine(c, [[X + s * 12, Y - 78], [X + s * 20, Y - 82]], 2, B); }
      hoardPoly(c, X, Y - 64, 0, [[-8, -9], [8, -9], [9, -3], [4, 4], [4, 13], [-4, 13], [-4, 4], [-9, -3]], B, 2);
      for (const s of [-1, 1]) box(c, X + s * 5 - 2, Y - 69, 4, 4, '#04050a');
      box(c, X - 2, Y - 54, 2, 4, '#04050a'); box(c, X + 1, Y - 54, 2, 4, '#04050a');
    }
    // Eis: Zapfen am Querholz und Korb, Schnee auf allem, eine Wehe am Fuß
    for (const [dx, v, l, wd] of [[-19, 96, 22, 5], [-13, 96, 13, 4], [-7, 97, 9, 3], [11, 96, 16, 4], [18, 95, 30, 6], [-11, 124, 12, 3], [-15, 136, 18, 4]]) icicle(c, X + dx, Y - v, wd, l, X - 60, 0.85);
    box(c, X - 22, Y - 102, 14, 3, '#d8e8f0'); box(c, X + 8, Y - 101, 14, 3, '#d8e8f0'); box(c, X - 20, Y - 102, 10, 2, '#ffffff');
    dither(c, 4, Y - 16, 70, 20, (x, y) => { const top = Y - 13 * Math.cos((x - X + 4) / 32 * Math.PI / 2) - (wyrmNoise(x * 0.12, n) - 0.5) * 6 + 2, d = y - top; return Math.abs(x - X + 4) > 32 || d < 0 ? null : clamp((d < 3 ? 0.95 : 0.74 - d * 0.03) + (wyrmNoise(x * 0.1, y * 0.2) - 0.5) * 0.2, 0, 1); }, RIME.snow);
  }), 19, 84))))[i % 2];
  function passLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, gust = 0.75 + 0.35 * Math.sin(t * 0.9 + i * 1.3), wind = Math.round((9 + Math.sin(Math.floor(t * 9) + i) * 2) * gust);
    for (const [dx, wd, hh, k, col] of [[0, 14, 28, 1.2, '#a02a10'], [-6, 7, 20, 1.2, '#e0581a'], [6, 7, 22, 1.5, '#e0581a'], [0, 10, 22, 1.1, '#ff8e30'], [-1, 5, 12, 0.7, '#ffeeb0']]) flame(c, dx, -137, wd, hh * f * (0.9 + 0.1 * Math.sin(t * 13 + dx)), wind * k, col);
    for (let k = 0; k < 5; k++) { const q = (t * 1.1 + k / 5 + i * 0.2) % 1; box(c, 8 + q * 54 * gust, -150 - q * 18 + Math.sin(q * 8 + k) * 5, q < 0.4 ? 4 : 2, 2, q < 0.5 ? '#ffd070' : '#c85a1e'); }
  }

  /* Eisfläche (Arena-Objekt, gezeichnet in js/render.js): Loch im Schnee, darin klares Eis mit Sprüngen; darunter ein Gesicht und eine
     Hand, die von unten gegen das Eis drückt. Breite 140 wie die Wirkung */
  let sheetPics = null;
  const sheetPic = (n) => (sheetPics || (sheetPics = [0, 1].map((k) => bowlPic(makeLayer(164, 40, (c) => {
    const X = 82, Y = 16, rx = 71, ry = 9.5, rim = (x, y) => Math.hypot((x - X) / rx, (y - Y - 2) / ry) + (wyrmNoise(x * 0.09 + k * 30, y * 0.2) - 0.5) * 0.2;
    dither(c, 0, 0, 164, 40, (x, y) => {      // Schneerand, hinten höher
      const d = rim(x, y);
      return d < 0.98 || d > 1.16 + (y < Y ? 0.14 : 0) ? null : clamp((y < Y ? 0.96 : 0.76) - (d - 1) * 0.9 + (wyrmNoise(x * 0.2, y * 0.3) - 0.5) * 0.2, 0, 1);
    }, RIME.snow);
    dither(c, 0, 0, 164, 40, (x, y) => {
      const d = rim(x, y);
      if (d >= 0.98) return null;
      const crack = Math.abs(wyrmNoise(x * 0.06 + k * 9, y * 0.12 + 3) - 0.5) < 0.02 || Math.abs(wyrmNoise(x * 0.05 - y * 0.12 + 20, k * 5 + 0.5) - 0.5) < 0.014;
      if (y < Y - 4 && d > 0.8) return 0.22;
      return clamp(0.5 + (d > 0.84 ? 0.3 : 0) + (wyrmNoise(x * 0.03 + y * 0.09, k + 2) - 0.5) * 0.7 + (crack ? 0.4 : 0), 0, 1);
    }, RIME.ice);
    const fx = X - 22 + k * 40, s = k ? -1 : 1;
    dither(c, fx - 12, Y - 5, 24, 14, (x, y) => { const u = (x - fx) / 11, v = (y - Y - 2) / 6; if (Math.hypot(u, v) > 1) return null; return Math.hypot((Math.abs(u) - 0.38) / 0.22, (v + 0.15) / 0.32) < 1 || Math.hypot(u / 0.22, (v - 0.55) / 0.3) < 1 ? 0.02 : 0.3; }, RIME.ice);
    for (let i = 0; i < 4; i++) box(c, fx + s * 26 - 6 + i * 4, Y - 1 - (i % 3 ? 2 : 0), 2, 6, '#1c4a6c'); box(c, fx + s * 26 - 6, Y + 4, 14, 4, '#1c4a6c');
    for (const [dx, hh] of [[-74, 9], [-69, 13], [70, 11], [75, 7]]) dither(c, X + dx - 4, Y - hh + 4, 8, hh, (x, y) => { const q = (y - Y + hh - 4) / hh; return Math.abs(x - X - dx) > 0.6 + q * 3 ? null : 0.95 - (x > X + dx ? 0.35 : 0); }, RIME.ice);      // Eissplitter an den Enden
  }), 41, 8))))[n];
  function iceSheet(c, x, G, t) {
    const X = snap(x), p = sheetPic((x | 0) % 2);
    c.drawImage(p.cv, X - p.ax * 2, G - p.ay * 2, p.cv.width * 2, p.cv.height * 2);
    const q = (t * 0.35 + x * 0.001) % 1, u = (q * 2 - 1) * 58;      // Glanzlicht wandert schräg über das Eis
    for (let k = 0; k < 3; k++) box(c, X + u - k * 4, G - 2 + k * 4, 6, 2, k === 1 ? '#ffffff' : '#c8f0f8');
  }
  const passWarm = () => (passLightPic(0), sheetPic(0), false);

  /* =========================================================
     KNOCHENWÜSTE – Zerbrochene Reiche (v0.7.7)
     ========================================================= */
  function desertSky(c, w, h) {
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y, bands([
      [0, '#140808'], [0.4, '#3a1410'], [0.72, '#7a3418'], [1, '#b0602a'],
    ], 9));
    // rote Sonne im Staub
    const mx = 300, my = 190;
    halo(c, mx, my, 230, [[0, '#ff7a3a', 0.3], [0.45, '#c84a1e', 0.1], [1, '#7a2a14', 0]]);
    disc(c, mx, my, 44, [[0, '#ffc89a'], [0.5, '#ff6a3a'], [1, '#a82a14']]);
    // Staubschlieren ziehen vor der Sonne vorbei (gedithert statt Balken)
    dither(c, 0, my - 50, w, 110, (x, y) => {
      const v = Math.sin(x * 0.009 + y * 0.11) * 0.5 + Math.sin(x * 0.003 - y * 0.06) * 0.5;
      return 1 - Math.max(0, v) - Math.abs(y - my - 6) / 110;
    }, bands([[0, '#6a2c18', 0], [0.5, '#5a2414', 0.35], [1, '#4a1c10', 0.65]], 4), true);
    // Sandschleier am Horizont
    dither(c, 0, 250, w, 100, (x, y) => 1 - (y - 250) / 100 + Math.sin(x * 0.02) * 0.15,
      bands([[0, '#c87a40', 0.3], [0.5, '#a05a2a', 0.12], [1, '#7a3a1a', 0]], 4), true);
  }
  /* Der gefallene Titan (relief): Er sollte den roten Mond löschen. Er liegt auf dem Rücken im Sand, die Hand greift noch nach der
     Scheibe am Himmel, der Schädel ist zu ihr gekippt, dahinter wölbt sich der Brustkorb. Licht fällt von links aus der Sonne. */
  const TITAN = { hand: [384, 236], skull: [560, 214], cage: [812, 252], key: [-0.8, 0.42, 0.42], fill: [0.5, 0.75, -0.1] };
  const TITAN_BONE = bands([[0, '#160706'], [0.16, '#2c100a'], [0.38, '#562614'], [0.62, '#8c4822'], [0.84, '#c07a40'], [1, '#f0c08a']], 11);
  const titanTint = (p) => {      // Flecken und Risse
    const grain = 0.8 + 0.32 * wyrmNoise(p[2] * 5 + p[0] * 3 + 40, p[1] * 6 + 9);
    return grain * (Math.abs(wyrmNoise(p[2] * 2.4 + p[0] * 1.7 + 52, p[1] * 3.1 + 31) - 0.5) < 0.016 ? 0.5 : 1);
  };
  // Knochen mit verdickten Enden von A nach B
  function titanBone(x, y, z, A, B, r) {
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], ax = x - A[0], ay = y - A[1], az = z - A[2];
    const q = clamp((ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), e = (2 * q - 1) * (2 * q - 1);
    return wyrmLen(ax - dx * q, ay - dy * q, az - dz * q) - r * (0.82 + 0.42 * e * e);
  }
  // Brustkorb: x zur Seite, y nach oben, z zum Hals. Rippen als offene Bögen in Ebenen quer zur Wirbelsäule: [z, halbe Breite, Höhe,
  // Winkel der Spitze (0 = Scheitel) auf der nahen und der fernen Seite – groß = abgebrochen]
  const TITAN_RIBS = [
    [1.3, 0.66, 0.92, 0.36, 0.36], [0.95, 0.84, 1.1, 0.3, 0.3], [0.6, 0.95, 1.24, 0.26, 0.95], [0.25, 1.0, 1.3, 1.05, 0.26], [-0.1, 1.0, 1.28, 0.28, 0.28],
    [-0.45, 0.97, 1.18, 0.32, 0.32], [-0.8, 0.9, 1.02, 0.4, 1.15], [-1.15, 0.78, 0.8, 0.55, 0.45],
  ];
  function titanCageDist(px, y, z) {
    const x = Math.abs(px), side = px > 0 ? 3 : 4, zz = z + y * 0.22;
    let d = 9;
    const i0 = Math.round((1.3 - zz) / 0.35);
    for (let i = Math.max(0, Math.min(7, i0) - 1); i <= Math.min(7, Math.max(0, i0) + 1); i++) {
      const [rz, a, b, tip0, tip1] = TITAN_RIBS[i], tip = side === 3 ? tip0 : tip1;
      const u = x / a, v = y / b, phi = Math.atan2(u, v);
      let e;
      if (phi < tip) { const ex = x - a * Math.sin(tip), ey = y - b * Math.cos(tip); e = Math.sqrt(ex * ex + ey * ey); }
      else { const k0 = Math.sqrt(u * u + v * v), k1 = Math.sqrt(u * u / (a * a) + v * v / (b * b)); e = k1 > 0 ? Math.abs(k0 * (k0 - 1) / k1) : Math.min(a, b); }
      const dz = zz - rz, r = tip > 0.9 ? 0.062 : 0.024 + 0.044 * clamp((phi - tip) / 0.9, 0, 1);      // läuft zur Spitze hin dünn aus
      d = Math.min(d, Math.sqrt(e * e + dz * dz) - r);
    }
    // Schlüsselbein und Oberarm der nahen Seite
    d = Math.min(d, titanBone(x, y, z, [0.12, 0.66, 1.55], [0.92, 0.3, 1.5], 0.075));
    if (px > 0) d = Math.min(d, titanBone(x, y, z, [1.0, 0.18, 1.45], [1.3, -0.85, 2.7], 0.12));
    return d * 0.85;
  }
  // Schädel: x zur Seite (gespiegelt), y nach oben, z zum Gesicht; das ferne Horn ist abgebrochen
  const TITAN_EYE = [0.33, 0.1, 0.74, 0.22, 0.23, 0.42];
  const TITAN_HORN = [[0.54, 0.84, -0.1, 0.22], [1.0, 1.06, -0.3, 0.18], [1.36, 1.44, -0.36, 0.13], [1.44, 1.92, -0.14, 0.075], [1.26, 2.32, 0.2, 0.015]];
  const TITAN_TEETH = (() => {      // [x, y, z, Länge, Halbmesser], oben nach unten, unten (Länge < 0) nach oben
    const out = [];
    for (let i = 0; i < 5; i++) {
      const x = 0.055 + i * 0.095, z = 0.84 - x * x * 1.1;
      out.push([x, -0.6, z, i === 3 ? 0.36 : 0.19, i === 3 ? 0.07 : 0.058]);      // oben ein Reißzahn
      out.push([x, -1.24, z - 0.08, i === 2 ? -0.26 : -0.13, 0.055]);
    }
    return out;
  })();
  function titanSkullDist(px, y, z) {
    const x = Math.abs(px);
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    const join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    // Hirnschale, Gesicht, Oberkiefer
    let d = ball(0, 0.5, -0.28, 0.72, 0.76, 0.9);
    d = join(d, ball(0, -0.12, 0.32, 0.48, 0.52, 0.42), 0.2);
    d = join(d, bone(0, -0.42, 0.52, 0.28, 0, -0.56, 0.56, 0.27), 0.12);
    // Brauenwulst, Jochbein, Nasenbein
    d = join(d, bone(0.08, 0.36, 0.68, 0.1, 0.58, 0.4, 0.38, 0.12), 0.1);
    d = join(d, bone(0.36, -0.2, 0.66, 0.12, 0.7, -0.06, 0.16, 0.12), 0.1);
    d = join(d, bone(0.7, -0.06, 0.16, 0.12, 0.7, 0.02, -0.4, 0.07), 0.08);
    d = join(d, bone(0, 0.22, 0.72, 0.09, 0, 0.02, 0.86, 0.05), 0.08);
    // Höhlen: Auge, Nase, Schläfe
    d = carve(d, ball(...TITAN_EYE), 0.05);
    d = carve(d, ball(0.07, -0.2, 0.86, 0.1, 0.17, 0.26), 0.04);
    d = carve(d, ball(0.82, 0.14, 0.06, 0.13, 0.22, 0.2), 0.06);
    d = join(d, bone(0.6, 0.4, 0.4, 0.1, 0.66, -0.12, 0.36, 0.11), 0.07);      // Knochensteg neben dem Auge
    // Unterkiefer, herabgefallen
    if (y < 0.3) {
      let j = bone(0.66, -0.12, -0.12, 0.1, 0.58, -1.0, -0.04, 0.13);
      j = join(j, bone(0.58, -1.0, -0.04, 0.13, 0.2, -1.36, 0.62, 0.14), 0.1);
      j = join(j, ball(0, -1.37, 0.68, 0.28, 0.17, 0.16), 0.1);
      d = Math.min(d, j);
      if (z > 0.3 && x < 0.8) for (const [tx, ty, tz, l, r] of TITAN_TEETH) if (Math.abs(x - tx) - 0.1 < d) d = Math.min(d, bone(tx, ty, tz, r, tx * 1.03, ty - l, tz + 0.02, r * 0.45));
    }
    // Hörner mit Ringwülsten
    for (let i = 0; i < (px > 0 ? 4 : 1); i++) {
      const A = TITAN_HORN[i], B = TITAN_HORN[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
      const q = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), r = A[3] + (B[3] - A[3]) * q;
      d = join(d, wyrmLen(x - A[0] - dx * q, y - A[1] - dy * q, z - A[2] - dz * q) - r * (1 + 0.09 * Math.sin((i + q) * 24)), i ? 0.03 : 0.1);
    }
    return d;
  }
  // Hand: x nach rechts, y nach oben, z zum Betrachter. Je Finger die Gelenke von der Handwurzel bis zur Spitze
  const TITAN_FINGERS = [
    [[-0.02, -0.62, 0.22], [-0.5, -0.32, 0.42], [-0.92, 0.0, 0.42], [-1.16, 0.34, 0.34]],
    [[0.08, -0.62, 0.12], [-0.34, 0.14, 0.24], [-0.68, 0.7, 0.28], [-1.02, 0.98, 0.24], [-1.32, 0.98, 0.18]],
    [[0.18, -0.6, 0.04], [-0.06, 0.28, 0.08], [-0.26, 0.98, 0.1], [-0.58, 1.38, 0.08], [-0.92, 1.46, 0.04]],
    [[0.28, -0.6, -0.04], [0.22, 0.24, -0.08], [0.2, 0.92, -0.1], [-0.02, 1.36, -0.1], [-0.34, 1.52, -0.1]],
    [[0.38, -0.64, -0.12], [0.48, 0.08, -0.24], [0.6, 0.62, -0.28], [0.52, 0.98, -0.28], [0.3, 1.2, -0.26]],
  ];
  function titanHandDist(x, y, z) {
    let d = Math.min(titanBone(x, y, z, [0.98, -2.5, 0.1], [0.34, -0.92, 0.1], 0.13), titanBone(x, y, z, [0.72, -2.6, -0.12], [0.06, -0.94, 0.02], 0.1));      // Elle und Speiche
    for (const [cx, cy, cz, r] of [[0.02, -0.76, 0.12, 0.14], [0.2, -0.78, 0.06, 0.15], [0.36, -0.76, -0.02, 0.13]]) d = Math.min(d, wyrmLen(x - cx, y - cy, z - cz) - r);
    if (y > -0.9) for (const F of TITAN_FINGERS) for (let i = 0; i < F.length - 1; i++) d = Math.min(d, titanBone(x, y, z, F[i], F[i + 1], 0.095 - i * 0.013));
    return d;
  }
  const titanHand = relief({ dist: titanHandDist, axes: reliefAxes({ yaw: 0, pitch: 0, roll: 0 }), s: 58, box: { x: -90, y: -100, w: 84, h: 110 }, key: TITAN.key, fill: TITAN.fill, fillK: 0.22, tint: titanTint });
  const titanCage = relief({ dist: titanCageDist, axes: reliefAxes({ yaw: 0.92, pitch: 0.1, roll: -0.04 }), s: 128, box: { x: -330, y: -200, w: 290, h: 140 }, key: TITAN.key, fill: TITAN.fill, fillK: 0.22, tint: titanTint });
  const titanSkull = relief({
    dist: titanSkullDist, axes: reliefAxes({ yaw: 0.56, pitch: 0.12, roll: 0.22 }), s: 76, box: { x: -110, y: -190, w: 125, h: 155 }, key: TITAN.key, fill: TITAN.fill, fillK: 0.22,
    tint(p) {
      const [ex, ey, ez, ew, eh, el] = TITAN_EYE;      // tief in der Augenhöhle bleibt es schwarz
      return titanTint(p) * (Math.hypot((Math.abs(p[0]) - ex) / ew, (p[1] - ey) / eh, (p[2] - ez) / el) < 1.04 ? 0.3 : 1);
    },
  });
  const titanWarm = () => titanHand.warm() || titanCage.warm() || titanSkull.warm();

  const desertDune = (x) => 300 + Math.sin(x * 0.0085 + 2.2) * 22 + Math.sin(x * 0.021 + 0.7) * 7;      // Kamm der fernen Dünen
  // Sand vor dem Titanen: an Hand, Schädel und Brustkorb angeweht
  const desertDrift = (x) => {
    const bank = (at, wd, hh) => hh * Math.exp(-(((x - at) / wd) ** 2));
    return 322 - bank(TITAN.hand[0] + 34, 60, 22) - bank(TITAN.skull[0] + 30, 90, 14) - bank(TITAN.cage[0] + 10, 170, 24) + Math.sin(x * 0.017) * 5 + Math.sin(x * 0.06) * 1.5;
  };
  let titanEye = [0, 0];
  // Säulenhalle des Sonnenreichs, halb versunken. (cx, y) = Mitte am Boden; das Licht kommt von rechts, dort steht die Sonne
  function sunTemple(c, cx, y) {
    const STONE = bands([[0, '#0c0403'], [0.35, '#2e130a'], [0.7, '#743c1c'], [1, '#e09a5c']], 10), top = y - 76;
    // Quader: f(u, v) = Helligkeit, u und v laufen von 0 bis 1; null = weggebrochen
    const block = (x, yy, bw, bh, f) => dither(c, x, yy, bw, bh, (X, Y) => {
      const k = f((X - x) / bw, (Y - yy) / bh, X, Y);
      return k === null ? null : clamp(k + (wyrmNoise(X * 0.13, Y * 0.13) - 0.5) * 0.3, 0, 1);
    }, STONE);
    block(cx - 58, top + 6, 116, 72, () => 0.06);                                        // Dunkel der Halle
    block(cx - 14, top + 26, 28, 52, (u, v) => (Math.abs(u - 0.5) > 0.4 || v < 0.08 ? 0.3 : 0));      // Tor zum Allerheiligsten
    // Säulen mit Kanneluren, Kapitell und Basis; die vierte ist geborsten
    [-52, -28, 28, 52].forEach((dx, i) => {
      const h0 = i === 2 ? 38 : 0, x = cx + dx;
      block(x - 6, top + 6 + h0, 12, 72 - h0, (u, v, X) => (h0 && v < 0.2 && v < wyrmNoise(X * 0.4, 5) * 0.3 ? null : 0.2 + u * 0.55 + (Math.floor(X / 2) % 2 ? 0 : -0.14)));
      if (!h0) block(x - 9, top + 4, 18, 6, (u, v) => 0.35 + u * 0.4 - v * 0.2);
      block(x - 8, y - 14, 16, 6, (u) => 0.3 + u * 0.45);
    });
    // Gebälk mit Zahnschnitt, rechts über der geborstenen Säule weggebrochen; darüber der Giebel mit der Sonne
    block(cx - 66, top - 8, 132, 12, (u, v, X) => (u > 0.62 + v * 0.1 && u < 0.76 - v * 0.05 ? null : v < 0.25 ? 0.85 : v > 0.7 && Math.floor(X / 6) % 2 ? 0.08 : 0.42 + u * 0.2));
    block(cx - 62, top - 34, 124, 26, (u, v, X, Y) => {
      const rise = 1 - Math.abs(u - 0.5) * 2, d = rise - (1 - v);
      if (d < 0 || u > 0.6 + wyrmNoise(Y * 0.18, 3) * 0.1) return null;                       // rechte Hälfte fehlt
      if (d < 0.16) return u < 0.5 ? 0.45 : 0.85;
      const sun = Math.hypot(X - cx, Y - (top - 17));
      return sun < 5 ? 1 : sun < 7 ? 0.05 : 0.3;
    });
    // herabgestürzte Trommeln und Quader
    for (const [dx, dy, bw, bh] of [[20, -17, 16, 12], [40, -14, 12, 8], [70, -16, 18, 12], [84, -12, 10, 8], [-80, -13, 14, 8]]) block(cx + dx, y + dy, bw, bh, (u, v) => (v < 0.2 ? 0.8 : 0.22 + u * 0.4));
  }
  function desertFar(c, w, h) {
    const r = mulberry32(601);
    const lit = (x) => clamp(0.95 - Math.abs(x - 340) / 900, 0.3, 1);      // zur Sonne hin heller
    goldSlope(c, r, 0, w, desertDune, h, (x) => lit(x) * 0.8, [[0, '#260e09'], [0.4, '#401a0e'], [0.75, '#683016'], [1, '#a05a32']], 0);
    sunTemple(c, snap(w * 0.1), 330);
    titanCage.draw(c, ...TITAN.cage, TITAN_BONE);
    titanSkull.draw(c, ...TITAN.skull, TITAN_BONE);
    titanHand.draw(c, ...TITAN.hand, TITAN_BONE);
    titanEye = titanSkull.pt(...TITAN.skull, TITAN_EYE[0], TITAN_EYE[1] - 0.18, TITAN_EYE[2]).map(snap);
    goldSlope(c, r, 0, w, desertDrift, h, lit, [[0, '#2a100a'], [0.4, '#4a2010'], [0.75, '#76391a'], [1, '#c07440']], 0);
    for (let i = 0; i < 30; i++) box(c, r() * w, 340 + r() * 50, 4, 2, '#5a2a16');
    desertCrests.length = 0;
    for (let x = 30; x < w; x += 120 + r() * 80) desertCrests.push({ x: snap(x), y: Math.round(Math.min(desertDune(x), desertDrift(x))) });
  }
  // Sandschleier wehen von den Dünenkämmen, Sand rinnt aus der Augenhöhle, Geier kreisen zwischen Hand und Schädel
  const desertCrests = [];
  function desertFarFx(c, t, ox, oy) {
    desertCrests.forEach((p, i) => {
      const x0 = ox + p.x;
      if (x0 < -100 || x0 > VIEW_W + 20) return;
      for (let k = 0; k < 10; k++) {
        const q = (t * 0.5 + k / 10 + i * 0.29) % 1;
        c.save(); c.globalAlpha = 0.6 * (1 - q);
        box(c, x0 + q * 80, oy + p.y - 2 - q * 8 + Math.sin(q * 8 + k) * 3, q < 0.5 ? 4 : 2, 2, k % 2 ? '#c8905a' : '#e0b07a');
        c.restore();
      }
    });
    const ex = ox + titanEye[0], ey = oy + titanEye[1];
    for (let i = 0; i < 12; i++) {
      const q = (t * 0.7 + i / 12) % 1;
      box(c, ex + (i % 3) * 2 - 2 + q * 4, ey + q * q * 74, 2, q > 0.5 ? 4 : 2, i % 2 ? '#e0a060' : '#a8683a');
    }
    for (let i = 0; i < 3; i++) {
      const a = t * (0.2 + i * 0.03) + i * 2.3, x = ox + TITAN.hand[0] + 50 + Math.cos(a) * (120 + i * 26), y = oy + 116 + i * 16 + Math.sin(a) * 18;
      const up = (t * 0.35 + i * 0.4) % 1 < 0.3 && Math.floor(t * 6 + i) % 2 ? 4 : 0;      // meist im Gleitflug
      box(c, x - 12, y - up - 2, 6, 2, '#0c0403'); box(c, x - 8, y - up / 2, 8, 2, '#0c0403'); box(c, x - 2, y, 4, 4, '#0c0403'); box(c, x, y - up / 2, 8, 2, '#0c0403'); box(c, x + 6, y - up - 2, 6, 2, '#0c0403');
    }
  }
  /* Mittelebene der Knochenwüste: gedämpft, damit nichts mit Sonnenlegionären, Knochenkolossen oder Beute verwechselt wird. Licht wie dort von links.
     Hohe Obelisken stehen nur neben Hand und Schädel, dazwischen bleibt alles unter dem Kiefer (rund 130 Einheiten) */
  const WASTE = { bone: ['#140806', '#50342a', '#86603e'], wood: ['#100604', '#28130b', '#4c2a16'], bronze: ['#140905', '#402510', '#74481f'] };
  // Stab mit dunklem Rand und Licht auf der linken bzw. oberen Kante; pts = Linienzug
  function litLine(c, pts, wd, [ink, mid, hi]) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [o, lw, col] of [[0, wd + 3, ink], [0, wd, mid], [-wd * 0.25, Math.max(1.5, wd * 0.35), hi]]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + o, y + o) : c.moveTo(x + o, y + o))); c.stroke();
    }
  }
  // gebogene Rippe, läuft zur Spitze hin dünn aus; dir = Seite, zu der sie sich neigt
  function deadRib(c, x, y, len, dir, wd, [ink, mid, hi] = WASTE.bone) {
    const at = (q) => { const a = 2 * q * (1 - q), b = q * q; return [x - dir * len * 0.42 * a + dir * len * 0.4 * b, y - len * 0.75 * a - len * b]; };
    for (const [o, grow, col] of [[0, 1.6, ink], [0, 0, mid], [-1, -0.55, hi]]) for (let q = 0; q <= 1; q += 0.02) {
      const [X, Y] = at(q), rr = wd * (1 - q * 0.7) * (grow < 0 ? 1 + grow : 1) + Math.max(0, grow);
      box(c, X - rr + o * wd * 0.4, Y - 1, rr * 2, 2, col);
    }
  }
  // Düne: Luvseite im Licht mit Windrippeln, Leeseite im Schatten, dazwischen zieht sich der Grat geschwungen herab
  function wasteDune(c, cx, hw, hh, base, k, seed, cols = WASTE_SAND) {
    const peak = 0.22;
    const top = perLine((x) => {
      const u = (x - cx) / hw, v = clamp(u < peak ? (u + 1) / (peak + 1) : (1 - u) / (1 - peak), 0, 1);
      return base - hh * (0.35 * v + 0.65 * v * v * (3 - 2 * v)) + (wyrmNoise(x * 0.03, seed) - 0.5) * 4;
    });
    const edge = perLine((y) => { const q = clamp((y - base + hh) / hh, 0, 1); return cx + hw * (peak - Math.sin(q * 4.2) * 0.07 * (1 + q) + q * 0.16) + (wyrmNoise(y * 0.08, seed + 5) - 0.5) * 10; });
    dither(c, cx - hw, base - hh - 6, hw * 2, hh + 8, (x, y) => {
      const d = y - top(x);
      if (d < 0) return null;
      const fade = 1 - d / (hh + 10);
      if (x > edge(y)) return clamp((d < 2 ? 0.4 : 0.16) + 0.12 * fade + (wyrmNoise(x * 0.05, y * 0.12 + seed) - 0.5) * 0.08, 0, 1) * k;
      const ripple = Math.sin(y * 0.9 + x * 0.16 + wyrmNoise(x * 0.04, y * 0.07 + seed) * 7) * 0.05;
      return clamp((d < 2 ? 0.95 : 0.3 + 0.36 * fade + ripple + (wyrmNoise(x * 0.05, y * 0.12 + seed) - 0.5) * 0.16) * k, 0, 1);
    }, cols);
  }
  const WASTE_SAND = bands([[0, '#160907'], [0.3, '#2a130b'], [0.6, '#4a2412'], [1, '#a45c30']], 9);
  // Obelisk des Sonnenreichs, geneigt im Sand: Schauseite links im Licht mit Zeichenspalte und Sonnenscheibe; snapped = Spitze abgebrochen
  function wasteObelisk(c, x, y, oh, tilt, seed, snapped) {
    const co = Math.cos(tilt), si = Math.sin(tilt), cap = snapped ? 0 : 22, pad = oh * Math.abs(si) + 24;
    dither(c, x - pad, y - oh - cap - 4, pad * 2, oh + cap + 8, (X, Y) => {
      const dx = X - x, dy = Y - y, lx = dx * co + dy * si, ly = dx * si - dy * co;
      if (ly < -4 || ly > oh + cap) return null;
      if (snapped && ly > oh - 14 + lx * 0.5 + wyrmNoise(X * 0.16, seed) * 12) return null;
      const hw = ly > oh ? 11 * (1 - (ly - oh) / cap) : 19 - 8 * ly / oh, rim = hw * 0.4;
      if (Math.abs(lx) > hw) return null;
      if (hw - Math.abs(lx) < 2) return lx < 0 ? 0.8 : 0;
      const wear = (wyrmNoise(X * 0.12, Y * 0.12 + seed) - 0.5) * 0.24;
      if (Math.abs(wyrmNoise(X * 0.07 + seed, Y * 0.05) - 0.5) < 0.014) return 0;      // Riss
      if (lx > rim) return clamp(0.12 + wear * 0.5, 0, 1);
      const sun = Math.hypot(lx - (rim - hw) / 2, ly - oh * 0.72);
      if (sun < 7) return sun < 4 ? 1 : 0.08;
      const cx = Math.floor((lx + hw) / 4), cy = Math.floor(ly / 5);
      const glyph = ly < oh * 0.62 && ly > 26 && lx > -hw + 5 && lx < rim - 3 && ly % 15 > 4 && wyrmHash(cx + seed * 7, cy) < 0.5;
      return clamp((glyph ? 0.16 : 0.5) + wear + (ly > oh ? 0.16 : 0), 0, 1);
    }, bands([[0, '#110605'], [0.3, '#2c140c'], [0.6, '#5a2e18'], [1, '#a86030']], 8));
  }
  // Geier auf Beute oder Stein: geduckter Leib, Halskrause, kahler Kopf; dir = Blickrichtung
  function vulture(c, x, y, dir) {
    const b = (dx, dy, bw, bh, col) => box(c, dir > 0 ? x + dx : x - dx - bw, y + dy, bw, bh, col);
    b(-10, -16, 14, 10, '#0e0504'); b(-14, -10, 12, 8, '#0e0504'); b(-18, -4, 8, 6, '#0e0504'); b(-4, -6, 4, 6, '#0e0504');
    b(-8, -18, 12, 2, '#5a2c18'); b(-12, -12, 4, 2, '#3a1a10');
    b(2, -20, 4, 6, '#7a4a2e'); b(4, -24, 6, 6, '#5e2c1e'); b(10, -22, 4, 4, '#2a120c'); b(6, -22, 2, 2, '#a86030');
  }
  // Verurteilter am Balken, bis auf die Knochen ausgedörrt. (x, y) = Halsansatz; arms / legs: Gelenke relativ dazu, tilt = Kopfneigung
  function wasteDead(c, x, y, arms, legs, tilt) {
    for (const L of [...legs, ...arms]) litLine(c, L.map(([a, b]) => [x + a, y + b]), 2.6, WASTE.bone);
    litLine(c, [[x, y], [x + tilt * 0.3, y + 32]], 3, WASTE.bone);                                  // Wirbelsäule
    for (let k = 0; k < 5; k++) {                                                                    // Rippen
      const hw = [7, 9, 9, 8, 5][k];
      box(c, x - hw - 1, y + 3 + k * 4, hw * 2 + 2, 4, WASTE.bone[0]);
      box(c, x - hw, y + 3 + k * 4, hw * 2, 2, WASTE.bone[1]); box(c, x - hw, y + 3 + k * 4, hw, 2, WASTE.bone[2]);
    }
    box(c, x - 7, y + 30, 14, 6, WASTE.bone[0]); box(c, x - 6, y + 30, 12, 4, WASTE.bone[1]);          // Becken
    const hx = snap(x + tilt), hy = y - 9, face = tilt < 0 ? -2 : 2;                                  // Kopf, zur Seite gesunken
    pixEllipse(c, hx, hy, 9, 9, WASTE.bone[0]); pixEllipse(c, hx, hy, 7, 7, '#60402e'); pixEllipse(c, hx - 2, hy - 3, 4, 3, '#8e6844');
    box(c, hx + face - 4, hy, 4, 4, '#120605'); box(c, hx + face + 2, hy, 4, 4, '#120605');
    box(c, hx + face - 4, hy + 6, 8, 4, '#50342a'); box(c, hx + face - 2, hy + 6, 2, 4, '#120605');
  }
  let wasteRags = [];      // Stofffetzen, die desertMidFx im Wind flattern lässt: [x, y, Länge, Breite]
  function desertMid(c, w, h) {
    const r = mulberry32(613), base = GROUND_Y - 6;
    goldSlope(c, r, 0, w, (x) => base - 66 + Math.sin(x * 0.007 + 1) * 9 + Math.sin(x * 0.019) * 4, h, () => 0.42, [[0, '#1c0c08'], [0.5, '#34180d'], [1, '#6a3419']], 0);
    // hintere Dünen
    for (const [x, hw, hh, k] of [[90, 260, 84, 0.86], [1290, 270, 92, 0.7], [470, 250, 70, 0.92], [860, 300, 88, 0.8]]) wasteDune(c, x, hw, hh, base + 4, k, x);

    // Obelisken: zwei hohe am Rand, ein geborstener in der Mitte, seine Spitze liegt daneben
    wasteObelisk(c, 232, base, 176, -0.09, 3); wasteObelisk(c, 1016, base, 188, 0.08, 11); wasteObelisk(c, 1352, base, 150, -0.13, 19);
    wasteObelisk(c, 622, base, 92, 0.12, 27, true); wasteObelisk(c, 716, base - 8, 34, 1.32, 31);
    vulture(c, 232 - 15, base - 192, 1); vulture(c, 622 + 9, base - 80, -1);

    // halb versunkene Sonnenscheibe des Reichs
    const sx = 872, sy = base - 26;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.12), l = i === 5 ? 48 : 62; litLine(c, [[sx + Math.cos(a) * 40, sy + Math.sin(a) * 40], [sx + Math.cos(a) * l, sy + Math.sin(a) * l]], 5, WASTE.bronze); }
    dither(c, sx - 44, sy - 44, 88, 70, (x, y) => {
      const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy);
      if (d > 42) return null;
      if (d > 39 || Math.abs(d - 28) < 1.6) return 0;
      return clamp(0.42 - dx / 120 - dy / 110 + (d > 28 ? 0.14 : 0) + (wyrmNoise(x * 0.14, y * 0.14) - 0.5) * 0.5, 0, 1);
    }, bands([[0, WASTE.bronze[0]], [0.45, '#2e1a0c'], [0.75, '#523113'], [1, '#855626']], 7));

    // Verurteilte: am Querbalken, am Schragen, an den Handgelenken aufgehängt; ein Pfahl ist leer bis auf einen Arm
    wasteRags = [];
    litLine(c, [[404, base + 4], [408, base - 128]], 7, WASTE.wood); litLine(c, [[372, base - 104], [444, base - 108]], 5, WASTE.wood);
    wasteDead(c, 407, base - 100, [[[-4, 2], [-18, 0], [-33, -5]], [[4, 2], [18, 1], [34, -8]]], [[[-4, 34], [-7, 50], [-2, 66]], [[4, 34], [5, 50], [2, 68]]], -5);
    wasteRags.push([401, base - 68, 26, 8]);
    litLine(c, [[752, base + 4], [810, base - 112]], 6, WASTE.wood); litLine(c, [[812, base + 4], [754, base - 112]], 6, WASTE.wood);
    wasteDead(c, 782, base - 78, [[[-4, 2], [-15, -9], [-24, -26]], [[4, 2], [16, -8], [25, -25]]], [[[-4, 34], [-12, 48], [-20, 66]], [[4, 34], [14, 50]]], 4);
    litLine(c, [[1164, base + 4], [1160, base - 126]], 7, WASTE.wood); litLine(c, [[1160, base - 122], [1190, base - 122]], 5, WASTE.wood);
    wasteDead(c, 1184, base - 78, [[[-4, 2], [-7, -18], [-1, -40]], [[4, 2], [8, -18], [2, -40]]], [[[-4, 34], [-5, 52], [-3, 68]], [[4, 34], [6, 50], [4, 64]]], 5);
    wasteRags.push([1180, base - 46, 30, 10]); vulture(c, 1160, base - 125, 1);
    litLine(c, [[50, base + 4], [38, base - 116]], 7, WASTE.wood); litLine(c, [[8, base - 88], [72, base - 100]], 5, WASTE.wood);
    litLine(c, [[66, base - 97], [68, base - 78], [62, base - 62]], 2.6, WASTE.bone); wasteRags.push([12, base - 88, 22, 6]);

    // Gerippe von Lasttieren: Rückgrat, zwei Rippenreihen, langer Schädel
    for (const [x, n, len] of [[508, 6, 54], [1236, 5, 46]]) {
      const back = (k) => base - 16 - Math.sin((k + 0.5) / n * Math.PI) * 10;
      for (let k = 0; k < n; k++) deadRib(c, x + k * 13 + 8, back(k) + 4, len * (0.66 + 0.24 * Math.sin((k + 0.6) / n * Math.PI)), 1, 2.4, ['#100604', '#2a1810', '#3e261a']);
      for (let k = -1; k <= n; k++) { box(c, x + k * 13 - 5, back(k) - 3, 11, 8, WASTE.bone[0]); box(c, x + k * 13 - 4, back(k) - 2, 9, 5, WASTE.bone[1]); box(c, x + k * 13 - 4, back(k) - 2, 6, 2, WASTE.bone[2]); }
      for (let k = 0; k < n; k++) deadRib(c, x + k * 13, back(k) + 6, len * (0.74 + 0.3 * Math.sin((k + 0.6) / n * Math.PI)), 1, 3.2);
    }
    // ihre Schädel liegen davor im Sand
    for (const [x, y] of [[484, base - 16], [1214, base - 18]]) {
      litLine(c, [[x + 8, y - 4], [x + 18, y - 18], [x + 14, y - 28]], 3, WASTE.bone);      // Horn
      pixEllipse(c, x + 4, y, 11, 9, WASTE.bone[0]); pixEllipse(c, x - 10, y + 6, 13, 7, WASTE.bone[0]);
      pixEllipse(c, x + 4, y, 9, 7, WASTE.bone[1]); pixEllipse(c, x - 10, y + 6, 11, 5, WASTE.bone[1]);
      pixEllipse(c, x, y - 3, 8, 3, WASTE.bone[2]); box(c, x - 18, y + 2, 12, 2, WASTE.bone[2]); box(c, x + 2, y - 2, 6, 5, '#120605'); box(c, x - 18, y + 5, 4, 2, '#120605');
    }
    // Speere und Spiegelschilde der gefallenen Legion
    for (const [x, len, lean, rag] of [[330, 92, 0.16, 1], [560, 74, -0.3, 0], [940, 96, -0.12, 1], [956, 70, 0.24, 0], [1090, 84, 0.2, 0]]) {
      const tx = x + Math.sin(lean) * len, ty = base - Math.cos(lean) * len;
      litLine(c, [[x, base + 4], [tx, ty]], 2.4, WASTE.wood);
      litLine(c, [[tx, ty], [tx + Math.sin(lean) * 13, ty - 13]], 4, WASTE.bronze);
      if (rag) wasteRags.push([snap(tx), snap(ty) + 4, 28, 10]);
    }
    for (const [x, y, q] of [[356, base - 22, 22], [1116, base - 22, 24]]) {
      dither(c, x - q, y - q, q * 2, q * 2, (X, Y) => {      // runder Schild, schräg im Sand: Randwulst, Buckel, Spiegelglanz
        const dx = (X - x) / q, dy = (Y - y) / q * 1.12, d = Math.hypot(dx, dy);
        if (d > 1) return null;
        if (d > 0.9 || Math.abs(d - 0.7) < 0.06) return 0;
        if (d < 0.2) return dx + dy < 0 ? 1 : 0.3;
        return clamp(0.4 - dx * 0.28 - dy * 0.24 + (d > 0.7 ? 0.2 : 0) + (Math.abs(dx - dy * 0.6 + 0.2) < 0.09 ? 0.4 : 0), 0, 1);
      }, bands([[0, WASTE.bronze[0]], [0.45, '#2e1a0c'], [0.75, '#4e2f14'], [1, '#7c5228']], 7));
    }

    // vordere Dünen: alles steckt mit den Füßen im Sand
    for (const [x, hw, hh, k] of [[300, 210, 28, 0.62], [1180, 230, 30, 0.6], [690, 240, 26, 0.64], [-10, 160, 30, 0.6], [960, 180, 22, 0.6], [1400, 170, 32, 0.56], [500, 150, 20, 0.66]]) wasteDune(c, x, hw, hh, base + 6, k, x + 77);
    // Hitzeflimmern
    dither(c, 0, base - 60, w, 60, (x, y) => (y - (base - 60)) / 60, bands([[0, '#e0a060', 0], [0.6, '#e0a060', 0.05], [1, '#ffd0a0', 0.1]], 4), true);
  }
  // Stofffetzen flattern nach rechts im Wind, Sand kriecht in dünnen Schlangen über die Dünen
  function desertMidFx(c, t, ox, oy) {
    for (const [rx, ry, len, wd] of wasteRags) {
      const x = ox + rx, y = oy + ry;
      if (x < -40 || x > VIEW_W + 10) continue;
      for (let i = 0; i < len; i += 2) {
        const q = i / len, sway = Math.round(Math.sin(t * 5 - i * 0.28 + rx) * 3 * q) * 2, hh = Math.max(2, snap(wd * (1 - q * 0.6)));
        box(c, x + i, y + i * 0.35 + sway * 0.7, 2, hh, (i >> 1) % 5 === 4 ? '#2c0c08' : '#54160e');
        box(c, x + i, y + i * 0.35 + sway * 0.7, 2, 2, '#8a2e1a');
      }
    }
    for (let i = 0; i < 9; i++) {
      const q = (t * (0.05 + (i % 3) * 0.015) + i * 0.137) % 1, x = snap(((i * 211 + q * 420) % (RW + 80)) - 40 + ox), y = oy + GROUND_Y - 14 - (i % 4) * 11;
      if (x < -60 || x > VIEW_W) continue;
      c.save(); c.globalAlpha = q < 0.2 || q > 0.8 ? 0.2 : 0.4;
      for (let k = 0; k < 14; k++) box(c, x + k * 4, y + Math.sin(k * 0.6 + t * 3 + i) * 2, 4, 2, k % 4 ? '#b8764a' : '#e0a870');
      c.restore();
    }
  }
  function desertGround(c, w, h) {
    const r = mulberry32(631);
    // Windrippeln: nach vorn hin breiter, vom Rauschen verzogen; die Luvkante hell, dahinter Schatten
    dither(c, 0, 0, w, h, (x, y) => {
      const q = y / h, p = Math.pow(q, 0.62) * 9 + wyrmNoise(x * 0.007, q * 2.4) * 2.6 + wyrmNoise(x * 0.03, q * 5 + 9) * 0.5, f = p - Math.floor(p);
      const patch = wyrmNoise(x * 0.011 + 30, y * 0.05) - 0.5;
      return clamp(q * 0.94 + 0.05 + (f < 0.24 ? -0.2 : f < 0.5 ? 0.14 : 0.04) * (1 - q * 0.5) - patch * 0.16, 0, 1);
    }, bands([[0, '#8a5a32'], [0.3, '#5a3a20'], [0.7, '#2e1c10'], [1, '#120a06']], 8));
    box(c, 0, 0, w, 4, '#a87a4a'); box(c, 0, 0, w, 2, '#c8a070');
    for (let i = 0; i < 120; i++) box(c, r() * w, 4 + r() * 46, 2, 2, r() < 0.5 ? '#a87848' : '#5e3c20');      // Körner
    // Tonscherben, Knochen und Schädel, halb zugeweht: der Sand liegt vorn darüber
    for (let i = 0; i < 12; i++) { const x = r() * w, y = 12 + r() * 34; box(c, x, y, 8, 4, '#4a2010'); box(c, x, y, 6, 2, '#94522c'); box(c, x + 10, y + 2, 4, 2, '#7a3e20'); }
    bones(c, r, w, 14, '#9c8260');
    for (let i = 0; i < 5; i++) { const x = r() * w, y = 14 + r() * 16; box(c, x - 6, y + 4, 16, 2, '#3a2212'); skull(c, x, y, '#a08a68', '#d0bc94'); box(c, x - 6, y + 2, 14, 2, '#6a4426'); }
  }
  /* Vordergrund: fast schwarze Dünen, nur die Kante zur Sonne glimmt. Je Düne ein Fundstück – alles bleibt unter den Füßen (FRONT_TOP) */
  function desertFront(c) {
    const r = mulberry32(647), base = VIEW_H + 6;
    const SAND = bands([[0, '#050202'], [0.6, '#0b0504'], [1, '#34180d']], 6), INK = ['#050202', '#0d0605', '#2e150c'], EDGE = ['#050202', '#0b0504', '#43200f'];
    for (let i = 0; i < 9; i++) {
      const x = 30 + i * (FRONT_SPAN / 9) + r() * 90, hh = 44 + r() * 18, beast = i % 5 === 2, fx = x + (beast ? 136 : 96);
      switch (i % 5) {
        case 0: for (let k = 0; k < 4; k++) deadRib(c, fx + k * 19, base, [54, 72, 68, 50][k], 1, 5 - k * 0.4, EDGE); break;      // Rippenbogen
        case 1:                                                                                              // Speere und ein Schild
          litLine(c, [[fx, base], [fx + 22, VIEW_H - 60]], 4, INK); litLine(c, [[fx + 22, VIEW_H - 60], [fx + 26, VIEW_H - 70]], 6, EDGE); litLine(c, [[fx + 34, base], [fx + 20, VIEW_H - 40]], 4, INK);
          pixEllipse(c, fx + 56, VIEW_H - 8, 30, 28, EDGE[2]); pixEllipse(c, fx + 58, VIEW_H - 6, 30, 28, INK[0]); pixEllipse(c, fx + 58, VIEW_H - 6, 8, 8, INK[2]); pixEllipse(c, fx + 60, VIEW_H - 4, 8, 8, INK[0]);
          break;
        case 2: {                                                                                            // Rinderschädel von vorn, schräg im Sand
          const poly = (pts, col, o = 0) => { c.fillStyle = col; c.beginPath(); pts.forEach(([a, b], n) => (n ? c.lineTo(a + o, b + o) : c.moveTo(a + o, b + o))); c.closePath(); c.fill(); };
          c.save(); c.translate(fx + 40, VIEW_H + 2); c.rotate(-0.16);
          for (const [o, col] of [[0, EDGE[2]], [2.5, INK[1]]]) {
            for (const m of [-1, 1]) poly([[m * 12, -54], [m * 30, -56], [m * 42, -62], [m * 48, -74], [m * 50, -58], [m * 40, -47], [m * 26, -43], [m * 12, -44]], col, o);      // Hörner
            poly([[-15, -56], [0, -59], [15, -56], [20, -44], [15, -34], [9, -14], [10, 4], [-10, 4], [-9, -14], [-15, -34], [-20, -44]], col, o);      // Stirn, Schnauze
          }
          for (const m of [-1, 1]) { poly([[m * 7, -42], [m * 15, -44], [m * 14, -35], [m * 8, -34]], '#4a2814', 1); poly([[m * 2, -14], [m * 6, -12], [m * 4, -5]], '#3a1e10', 1); }      // Augen, Nüstern
          c.restore();
          break;
        }
        case 3: for (let k = 0; k < 3; k++) deadRib(c, fx + 50 - k * 22, base, [48, 64, 56][k], -1, 5, EDGE); break;      // Rippen, nach links geneigt
        default:                                                                                             // Spitze eines Obelisken
          for (const [o, col] of [[0, EDGE[2]], [3, INK[0]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(fx - 16 + o, base); c.lineTo(fx - 2 + o, VIEW_H - 54); c.lineTo(fx + 14, VIEW_H - 70 + o); c.lineTo(fx + 22, VIEW_H - 50); c.lineTo(fx + 26, base); c.closePath(); c.fill(); }
          for (let k = 0; k < 4; k++) box(c, fx + 2 - k, VIEW_H - 42 + k * 10, 8, 4, INK[2]);
      }
      wasteDune(c, x, 120 + r() * 30, hh, base, 0.95, i * 7 + 200, SAND);
      wasteDune(c, fx + 40, 110, (20 + r() * 8) * (beast ? 0.7 : 1), base, 0.8, i * 7 + 203, SAND);
    }
  }
  /* =========================================================
     DRACHENHORT – Zerbrochene Reiche (v0.7.8)
     Eine Höhle, deren Decke im Dunkel verschwindet, Berge aus Gold – bewusst ohne Lava (kein zweites Höllengemäuer)
     ========================================================= */
  function lairSky(c, w, h) {
    // keine Himmel: die Höhlendecke verliert sich im Schwarz, unten der Widerschein des Golds
    dither(c, 0, 0, w, h, (x, y) => y / GROUND_Y, bands([
      [0, '#040304'], [0.45, '#0e0a08'], [0.78, '#2a1a0c'], [1, '#5a3a14'],
    ], 9));
    const r = mulberry32(701);
    // Tropfsteine hängen aus dem Dunkel
    for (let x = 0; x < w; x += 30 + r() * 60) {
      const len = 30 + r() * 120;
      c.fillStyle = '#0a0706';
      c.beginPath(); c.moveTo(x - 10 - r() * 8, 0); c.lineTo(x + 10 + r() * 8, 0); c.lineTo(x + r() * 4, len); c.closePath(); c.fill();
    }
    // vereinzelte Glitzerpunkte: Gold in den Wänden
    for (let i = 0; i < 40; i++) box(c, snap(r() * w), snap(120 + r() * 200), 2, 2, r() < 0.5 ? '#6a4a1a' : '#a8782a');
  }
  /* Schädel des Urdrachen: einmalig beim Backen als plastische Form berechnet (Abstandsfunktion, Strahl je Weltpixel)
     und über eine Knochen-Farbreihe gerastert. Schädelraum: x zur Seite (gespiegelt), y nach oben, z zur Schnauze. */
  const WYRM = { s: 74, yaw: 0.86, pitch: 0.2, roll: 0.1 };    // Einheiten je Schädelmaß, Drehung nach links, Blick von unten, Neigung
  const WYRM_EYE = [0.7, 0.2, 0.34, 0.4, 0.29, 0.34];          // Augenhöhle: Mitte und Halbmesser
  const WYRM_HORNS = [      // Kette aus Punkten mit Halbmesser: [x, y, z, r]
    [[0.42, 0.62, -0.7, 0.25], [0.8, 1.08, -1.25, 0.2], [1.12, 1.62, -1.55, 0.14], [1.2, 2.2, -1.5, 0.08], [1.08, 2.65, -1.2, 0.02]],
    [[0.78, 0.3, -0.85, 0.17], [1.25, 0.42, -1.45, 0.12], [1.62, 0.75, -1.8, 0.06], [1.74, 1.1, -1.85, 0.015]],
    [[0.85, -0.2, -0.65, 0.13], [1.25, -0.32, -1.1, 0.07], [1.5, -0.28, -1.45, 0.015]],
  ];
  const WYRM_TEETH = (() => {      // [x, y, z, Länge, Halbmesser], oben nach unten, unten (Länge < 0) nach oben
    const out = [], len = [0.5, 0.3, 0.42, 0.24, 0.34, 0.2, 0.26, 0.16];
    for (let i = 0; i < 8; i++) { const q = i / 7; out.push([0.2 + 0.26 * Math.sqrt(q), -0.36 + q * 0.1, 2.06 - q * 1.65, len[i], 0.05 + len[i] * 0.09]); }
    for (let i = 0; i < 7; i++) { const q = i / 6; out.push([0.16 + 0.3 * Math.sqrt(q), -1.2 + q * 0.5, 1.72 - q * 1.35, -(len[(i + 1) % 8] * 0.9), 0.05 + len[(i + 1) % 8] * 0.07]); }
    return out;
  })();
  // Math.hypot wäre in diesen dicht aufgerufenen Helfern viel zu langsam
  const wyrmLen = (a, b, e) => Math.sqrt(a * a + b * b + e * e);
  function wyrmBall(x, y, z, rx, ry, rz) {
    const a = x / rx, b = y / ry, d = z / rz, k0 = wyrmLen(a, b, d), k1 = wyrmLen(a / rx, b / ry, d / rz);
    return k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
  }
  function wyrmBone(x, y, z, ra, dx, dy, dz, rb) {      // Kapsel vom Ursprung nach (dx, dy, dz), Halbmesser ra → rb
    const q = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)));
    return wyrmLen(x - dx * q, y - dy * q, z - dz * q) - ra - (rb - ra) * q;
  }
  function wyrmJoin(a, b, k) { const m = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - m * m * k * 0.25; }
  function wyrmDist(px, py, pz) {
    const x = Math.abs(px), y = py, z = pz;
    const ball = (cx, cy, cz, rx, ry, rz) => wyrmBall(x - cx, y - cy, z - cz, rx, ry, rz);
    const bone = (ax, ay, az, ra, bx, by, bz, rb) => wyrmBone(x - ax, y - ay, z - az, ra, bx - ax, by - ay, bz - az, rb);
    const join = wyrmJoin, carve = (a, b, k) => -wyrmJoin(-a, b, k);
    // Hirnschale, Schnauze, Nasenrücken
    let d = ball(0, 0.22, -0.45, 0.72, 0.56, 0.78);
    d = join(d, bone(0, 0.08, 0.1, 0.46, 0, -0.12, 1.85, 0.27), 0.22);
    d = join(d, ball(0, -0.1, 1.95, 0.33, 0.24, 0.3), 0.14);
    d = join(d, bone(0, 0.62, -0.1, 0.1, 0, 0.17, 1.75, 0.06), 0.14);
    // Brauenwulst, Jochbein, Oberkiefer
    d = join(d, bone(0.26, 0.4, 0.85, 0.09, 0.66, 0.62, 0.1, 0.17), 0.1);
    d = join(d, bone(0.66, 0.62, 0.1, 0.17, 0.72, 0.6, -0.7, 0.15), 0.1);
    d = join(d, bone(0.46, -0.16, 0.75, 0.13, 0.86, -0.14, -0.55, 0.17), 0.1);
    d = join(d, bone(0.44, -0.26, 0.3, 0.12, 0.2, -0.32, 2.0, 0.11), 0.1);
    // Höhlen: Auge, Schläfe, Wange, Nüster, Gaumen
    d = carve(d, ball(...WYRM_EYE), 0.06);
    d = carve(d, ball(0.84, 0.2, -0.46, 0.22, 0.17, 0.17), 0.05);
    d = carve(d, ball(0.5, 0.02, 0.98, 0.2, 0.1, 0.24), 0.05);
    d = carve(d, ball(0.27, -0.02, 1.95, 0.13, 0.09, 0.17), 0.04);
    d = carve(d, ball(0, -0.62, 0.9, 0.3, 0.42, 1.3), 0.08);
    d = join(d, bone(0.7, 0.56, -0.02, 0.1, 0.84, -0.1, -0.14, 0.12), 0.08);      // Knochensteg hinter dem Auge
    // Unterkiefer, weit aufgerissen
    if (y < 0.4) {
      let j = bone(0.8, -0.3, -0.5, 0.19, 0.5, -0.86, 0.45, 0.17);
      j = join(j, bone(0.5, -0.86, 0.45, 0.17, 0.18, -1.32, 1.75, 0.12), 0.1);
      j = join(j, ball(0, -1.36, 1.78, 0.26, 0.13, 0.2), 0.1);
      d = Math.min(d, j);
    }
    // Hörner mit Ringwülsten, Nasenhorn, Zacken auf dem Scheitel
    for (const H of WYRM_HORNS) {
      const a = H[0], e = H[H.length - 1], mx = x - (a[0] + e[0]) / 2, my = y - (a[1] + e[1]) / 2, mz = z - (a[2] + e[2]) / 2;
      const far = Math.max(0, d) + wyrmLen(a[0] - e[0], a[1] - e[1], a[2] - e[2]) / 2 + 0.4;
      if (mx * mx + my * my + mz * mz > far * far) continue;      // kann nicht näher liegen als das, was schon gefunden ist
      for (let i = 0; i < H.length - 1; i++) {
        const A = H[i], B = H[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
        const q = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
        const r = A[3] + (B[3] - A[3]) * q;
        d = join(d, wyrmLen(x - A[0] - dx * q, y - A[1] - dy * q, z - A[2] - dz * q) - r * (1 + 0.1 * Math.sin((i + q) * 26)), i ? 0.03 : 0.1);
      }
    }
    d = join(d, bone(0, 0.02, 1.8, 0.13, 0, 0.5, 1.72, 0.015), 0.08);
    for (let i = 0; i < 3; i++) d = join(d, bone(0, 0.66 - i * 0.02, 0.05 - i * 0.4, 0.09, 0, 1.0 - i * 0.02, -0.18 - i * 0.42, 0.012), 0.06);
    // Zähne
    if (y < 0 && x < 0.8 && z > 0.1) for (const [tx, ty, tz, l, r] of WYRM_TEETH) if (Math.abs(z - tz) - 0.2 < d) d = Math.min(d, bone(tx, ty, tz, r, tx * 1.04, ty - l, tz - 0.06, 0.008));
    return d;
  }
  // weiches Rauschen 0…1 für Flecken und Risse im Knochen
  const wyrmHash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // Werte je Spalte (bzw. Zeile) merken: beim Rastern fragt jedes Pixel denselben Kamm ab
  function perLine(fn) { const m = new Map(); return (v) => { let q = m.get(v); if (q === undefined) m.set(v, q = fn(v)); return q; }; }
  function wyrmNoise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return lerp(lerp(wyrmHash(i, j), wyrmHash(i + 1, j), a), lerp(wyrmHash(i, j + 1), wyrmHash(i + 1, j + 1), a), b);
  }
  /* Plastische Formen (Urdrache, Titan): eine Abstandsfunktion wird je Weltpixel mit einem Strahl abgetastet, ausgeleuchtet und
     über eine Farbreihe gerastert. Blickachsen im Raum der Form: R nach rechts, U nach oben, V zum Betrachter */
  function reliefAxes({ yaw, pitch, roll }) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const R = [cy, 0, -sy], V = [sy * cp, -sp, cy * cp], U = [sy * sp, cp, cy * sp];
    const cr = Math.cos(roll), sr = Math.sin(roll);      // Neigung: was nach links zeigt, hebt sich
    return { V, R: R.map((r, i) => r * cr + U[i] * sr), U: U.map((u, i) => u * cr - R[i] * sr) };
  }
  /* o: dist(x, y, z), axes, s (Einheiten je Formmaß), box (Ausschnitt um den Bezugspunkt, w × h in Weltpixeln), key und fill
     (Lichter als [rechts, oben, vorn]), fillK, tint(p) = Flecken, Risse, Höhlen als Faktor.
     Gerechnet wird einmal, eine große Form kostet rund eine Viertelsekunde: beim Laden zeilenweise (warm, true = noch nicht fertig),
     fehlt beim Zeichnen noch etwas, holt draw es nach. Helligkeit −1 = leer */
  function relief(o) {
    const { R, U, V } = o.axes, S = o.s, B = o.box, dist = o.dist;
    const dir = ([r, u, v]) => { const q = [0, 1, 2].map((i) => R[i] * r + U[i] * u + V[i] * v), n = Math.hypot(...q); return q.map((a) => a / n); };
    const key = dir(o.key), fill = dir(o.fill);
    const from = (X, Y) => { const u = X / S, v = -Y / S; return [R[0] * u + U[0] * v + V[0] * 3.2, R[1] * u + U[1] * v + V[1] * 3.2, R[2] * u + U[2] * v + V[2] * 3.2]; };
    // Blöcke zu 16 Einheiten tasten sich gemeinsam vor: leere fallen ganz weg, die übrigen Strahlen beginnen kurz vor dem Knochen
    const BL = 16, reach = BL * 0.71 / S + 0.03, starts = new Map();
    const startOf = (X, Y) => {
      const bx = Math.floor(X / BL), by = Math.floor(Y / BL), id = by * 4096 + bx + 2048;
      let t = starts.get(id);
      if (t !== undefined) return t;
      const a = from((bx + 0.5) * BL, (by + 0.5) * BL);
      t = 0;
      for (let i = 0; i < 40; i++) {
        const d = dist(a[0] - V[0] * t, a[1] - V[1] * t, a[2] - V[2] * t) - reach;
        if (d < 0.01) break;
        t += d * 0.9;
        if (t > 6.4) { t = -1; break; }
      }
      starts.set(id, t);
      return t;
    };
    let hitAt = 0;      // Tiefe des letzten Strahls (näher = größer)
    const light = (X, Y) => {
      let t = startOf(X, Y), d = 1, near = 1;
      if (t < 0) return -1;
      const a = from(X, Y);
      for (let i = 0; i < 44 && t < 6.4; i++) {
        d = dist(a[0] - V[0] * t, a[1] - V[1] * t, a[2] - V[2] * t);
        if (d < near) { near = d; hitAt = 3.2 - t; }
        if (d < 0.008) break;
        t += d * 0.9;
      }
      if (d > 0.02) return near < 0.02 ? 0 : -1;                      // dunkle Kontur
      const p = [0, 1, 2].map((i) => a[i] - V[i] * t), e = 0.012;
      const n = [dist(p[0] + e, p[1], p[2]) - d, dist(p[0], p[1] + e, p[2]) - d, dist(p[0], p[1], p[2] + e) - d];
      const nl = Math.hypot(...n) || 1;
      for (let i = 0; i < 3; i++) n[i] /= nl;
      const lit = (L) => Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      const at = (L, q) => dist(p[0] + L[0] * q, p[1] + L[1] * q, p[2] + L[2] * q);
      const ao = clamp(0.25 + (at(n, 0.08) / 0.08 + at(n, 0.25) / 0.25) * 0.42, 0, 1);
      const k = lit(key);
      let sh = 1;
      if (k > 0) for (let q = 0.08, i = 0; i < 9 && q < 1.8; i++) { const h = at(key, q); sh = Math.min(sh, h * 9 / q); if (sh <= 0) { sh = 0; break; } q += Math.max(0.05, h); }
      return (0.04 + k * sh * 0.95 + lit(fill) * o.fillK) * ao * o.tint(p);
    };
    const map = new Float32Array(B.w * B.h), deep = new Float32Array(B.w * B.h);
    let rows = 0;
    const bake = (n) => {
      for (const end = Math.min(B.h, rows + n); rows < end; rows++) {
        for (let i = 0; i < B.w; i++) { map[rows * B.w + i] = light(B.x + i * 2 + 1, B.y + rows * 2 + 1); deep[rows * B.w + i] = hitAt; }
      }
    };
    return {
      // Punkt der Form → Bild
      pt: (cx, cy, x, y, z) => [cx + (x * R[0] + y * R[1] + z * R[2]) * S, cy - (x * U[0] + y * U[1] + z * U[2]) * S],
      warm: () => { bake(5); return rows < B.h; },
      // front: nur zeichnen, was näher am Betrachter liegt (Tiefe im Formmaß, 0 = Mitte)
      draw(c, cx, cy, cols, front = -9) {
        bake(B.h);
        dither(c, cx + B.x, cy + B.y, B.w * 2, B.h * 2, (X, Y) => {
          const i = ((Y - cy - B.y) >> 1) * B.w + ((X - cx - B.x) >> 1), k = map[i];
          return k < 0 || deep[i] < front ? null : k;
        }, cols);
      },
    };
  }
  const wyrm = relief({
    dist: wyrmDist, axes: reliefAxes(WYRM), s: WYRM.s, box: { x: -190, y: -230, w: 200, h: 175 },
    key: [-0.3, 0.85, 0.45], fill: [-0.35, -0.8, 0.45], fillK: 0.3,      // Lichtschacht von oben, Widerschein des Golds von unten
    tint(p) {
      // Flecken und feine Risse
      const grain = 0.8 + 0.32 * wyrmNoise(p[2] * 5 + p[0] * 3, p[1] * 7), crack = Math.abs(wyrmNoise(p[2] * 2.6 + 7, p[1] * 3.4 + p[0] * 2) - 0.5) < 0.018 ? 0.5 : 1;
      // tief in der Augenhöhle bleibt es schwarz
      const [ex, ey, ez, ew, eh, el] = WYRM_EYE, hollow = Math.hypot((Math.abs(p[0]) - ex) / ew, (p[1] - ey) / eh, (p[2] - ez) / el) < 1.03 ? 0.22 : 1;
      return grain * crack * hollow;
    },
  });
  const WYRM_BONE = bands([[0, '#050303'], [0.16, '#1c0f08'], [0.36, '#4a2a12'], [0.58, '#8a5a28'], [0.8, '#cc9c58'], [1, '#fff0c8']], 11);

  // Kamm der fernen Goldberge
  const lairDune = ridgeFn(322, 20, 9, 3, 717);
  // Goldhang: Kamm im Licht, darunter gerastert in den Schatten, übersät mit Münzen (coins = 0: Sanddüne). lit(x) = 0…1 Helligkeit
  function goldSlope(c, r, x0, x1, topFn, bot, litFn, stops, coins) {
    const top = perLine(topFn), lit = perLine(litFn);
    dither(c, x0, 200, x1 - x0, bot - 200, (x, y) => {
      const d = y - top(x);
      if (d < 0) return null;
      const lump = wyrmNoise(x * 0.05, y * 0.11) * 0.3 + wyrmNoise(x * 0.16, y * 0.3) * 0.16;
      return clamp((lit(x) * (1 - d / 120) + lump - 0.22) * (d < 3 ? 1.5 : 1), 0, 1);
    }, bands(stops, 8));
    for (let i = 0; i < coins; i++) {
      const x = x0 + r() * (x1 - x0), d = 3 + r() * r() * 80, y = top(x) + d;
      if (y > bot || r() > lit(x) * 1.2) continue;
      box(c, x, y, r() < 0.4 ? 4 : 2, 2, d < 26 && r() < 0.35 ? '#ffe9a0' : r() < 0.06 ? '#b8402a' : '#c08a34');
      box(c, x, y + 2, 2, 2, '#2a1808');
    }
  }
  // Felssäule vom Boden bis in die Decke, in der Mitte schmal; die Kante zur Bildmitte fängt Licht
  function lairPillar(c, x, hw, side, seed, base) {
    const wide = perLine((Y) => hw * (0.55 + ((Y / base - 0.56) * 2) ** 2 * 0.75) + (wyrmNoise(Y * 0.045, seed) - 0.5) * hw * 0.5);
    const bend = perLine((Y) => (wyrmNoise(Y * 0.02, seed + 9) - 0.5) * hw * 0.6);
    dither(c, x - hw * 1.8, 0, hw * 3.6, base, (X, Y) => {
      const u = (X - x - bend(Y)) / wide(Y);
      if (Math.abs(u) > 1) return null;
      const groove = wyrmNoise(X * 0.09, Y * 0.014 + seed), edge = Math.max(0, u * side);
      return clamp((0.1 + edge * edge * edge * 0.75 + groove * 0.22) * (0.25 + 0.75 * Y / base), 0, 1);
    }, bands([[0, '#070403'], [0.35, '#1c100a'], [0.7, '#4a2e14'], [1, '#9a6a2c']], 7));
  }

  function lairFar(c, w, h) {
    const r = mulberry32(709);
    const cx = snap(w * 0.5), cy = 276, bright = (x) => clamp(1.05 - Math.abs(x - cx + 30) / 520, 0.2, 1);
    // Rückwand der Halle: Fels im Dunkel, hinter dem Schädel glimmt goldener Dunst
    const roof = perLine((x) => 70 + 100 * ((x - cx) / (w * 0.5)) ** 2 + wyrmNoise(x * 0.03, 3) * 60 + wyrmNoise(x * 0.12, 8) * 16);
    dither(c, 0, 0, w, 400, (x, y) => {
      if (y < roof(x)) return null;
      const glow = Math.max(0, 1 - Math.hypot((x - cx) / 420, (y - 300) / 250));
      return clamp(glow * 0.85 + (wyrmNoise(x * 0.022, y * 0.03) - 0.5) * 0.25 + (wyrmNoise(x * 0.09, y * 0.05) - 0.5) * 0.12, 0, 1);
    }, bands([[0, '#080504'], [0.3, '#170d08'], [0.6, '#35200e'], [1, '#6e4618']], 9));
    // Säulen, hinten schmal, vorn wuchtig
    lairPillar(c, cx - 262, 24, 1, 21, 350); lairPillar(c, cx + 306, 28, -1, 33, 350);
    lairPillar(c, cx - 420, 46, 1, 45, 370); lairPillar(c, cx + 458, 44, -1, 57, 370);
    goldSlope(c, r, 0, w, lairDune, 400, (x) => bright(x) * 0.8, [[0, '#120a05'], [0.35, '#3a220c'], [0.7, '#80561c'], [1, '#d8a044']], 260);
    // Gerippe hinter dem Schädel: Wirbel mit Dornen, darunter Rippenbögen, die im Gold versinken
    const spine = (q) => [cx + 78 + q * 250, 246 - Math.sin(q * 2.5) * 58 + q * 104];
    for (let i = 7; i >= 1; i--) {
      const [x, y] = spine(i / 8), len = 150 - Math.abs(i - 3) * 16;
      for (const [o, wd, col] of [[0, 9, '#0c0604'], [0, 6, '#5a3816'], [-2, 2, '#a87838']]) {
        c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x + o, y + o); c.bezierCurveTo(x + 34 + o, y + 10, x + 40 + o, y + len * 0.6, x + 4 + o, y + len); c.stroke();
      }
    }
    for (let i = 22; i >= 0; i--) {
      const [x, y] = spine(i / 22), s = 11 - i * 0.24;
      c.fillStyle = '#0c0604'; c.beginPath(); c.moveTo(x - s * 0.6, y); c.lineTo(x + s * 0.9, y - s * 2.9); c.lineTo(x + s * 0.8, y); c.closePath(); c.fill();
      c.fillStyle = '#7a4e20'; c.beginPath(); c.moveTo(x - s * 0.3, y); c.lineTo(x + s * 0.8, y - s * 2.5); c.lineTo(x + s * 0.4, y); c.closePath(); c.fill();
      pixEllipse(c, x, y, s * 0.85, s * 0.8, '#0c0604'); pixEllipse(c, x, y, s * 0.6, s * 0.6, '#6a441c'); box(c, x - s * 0.4, y - s * 0.6, s * 0.7, 2, '#c89a54');
    }
    // Schlund: Dunkel zwischen den Kiefern, darin glimmt es
    const maw = wyrm.pt(cx, cy, 0.05, -0.72, 0.75);
    c.fillStyle = '#050303'; c.beginPath();
    [[0.7, -0.2, -0.4], [0.42, -0.25, 0.6], [0.2, -0.35, 1.9], [-0.2, -0.35, 1.9], [-0.2, -1.35, 1.75], [0.2, -1.35, 1.75], [0.5, -0.9, 0.45]].forEach((q, i) => { const [x, y] = wyrm.pt(cx, cy, ...q); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.closePath(); c.fill();
    wyrm.draw(c, cx, cy, WYRM_BONE);
    lairMaw = [snap(maw[0]), snap(maw[1])];
    lairEye = wyrm.pt(cx, cy, 0.56, 0.17, 0.3).map(snap);
    // Lanzen gescheiterter Helden stecken in Stirn und Schnauze
    for (const [p, dx, dy] of [[[0.1, 0.72, -0.2], -34, -70], [[0.1, 0.16, 1.5], -46, -66]]) {
      const [x, y] = wyrm.pt(cx, cy, ...p);
      for (const [o, wd, col] of [[2, 4, '#0c0604'], [0, 2, '#8a5e2c']]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(x + o, y); c.lineTo(x + dx + o, y + dy); c.stroke(); }
      c.fillStyle = '#6a1c12'; c.beginPath(); c.moveTo(x + dx * 0.9, y + dy * 0.9); c.lineTo(x + dx * 0.9 + 20, y + dy * 0.9 + 6); c.lineTo(x + dx * 0.72 + 14, y + dy * 0.72 + 8); c.lineTo(x + dx * 0.7, y + dy * 0.7); c.closePath(); c.fill();   // zerfetzter Wimpel
    }
    // Hort davor: der Unterkiefer versinkt im Gold
    const drift = (x) => 362 - 16 * Math.exp(-(((x - cx - 90) / 120) ** 2)) - 14 * Math.exp(-(((x - cx + 110) / 46) ** 2)) - 12 * Math.exp(-(((x - cx + 190) / 90) ** 2)) + Math.sin(x * 0.021) * 6 + Math.sin(x * 0.09) * 2;
    goldSlope(c, r, 0, w, drift, h, bright, [[0, '#140a05'], [0.35, '#44290d'], [0.7, '#94641e'], [1, '#f8c458']], 420);
    // Kelche, Truhen und Klingen ragen heraus
    for (const [dx, kind] of [[-250, 0], [-196, 1], [-70, 2], [60, 0], [150, 1], [226, 2]]) {
      const x = snap(cx + dx), y = snap(drift(cx + dx)) + 4;
      if (kind === 0) { box(c, x - 6, y - 16, 12, 8, '#c8902e'); box(c, x - 8, y - 18, 16, 2, '#ffe08a'); box(c, x - 2, y - 8, 4, 8, '#8a5c1c'); box(c, x - 6, y - 16, 2, 8, '#ffd268'); }
      else if (kind === 1) { box(c, x - 16, y - 14, 32, 16, '#2c170a'); box(c, x - 16, y - 20, 32, 6, '#4a2a10'); box(c, x - 16, y - 14, 32, 2, '#c8902e'); box(c, x - 10, y - 20, 2, 22, '#8a5c1c'); box(c, x + 8, y - 20, 2, 22, '#8a5c1c'); box(c, x - 2, y - 14, 4, 4, '#ffe08a'); }
      else { box(c, x - 2, y - 40, 4, 34, '#6a5a50'); box(c, x - 2, y - 40, 2, 34, '#b8a088'); box(c, x - 8, y - 44, 16, 4, '#a87224'); box(c, x - 2, y - 52, 4, 8, '#4a2a10'); }
    }
    // Lichtschacht von der Höhlendecke auf den Schädel
    shaft(c, cx + 40, 0, 44, 330, -70, '#ffd890', 0.12);
    shaft(c, cx + 58, 0, 16, 300, -62, '#fff0c0', 0.1);
  }
  let lairMaw = [0, 0], lairEye = [0, 0];
  // Im Schädel schläft etwas: die Glut in Rachen und Augenhöhle geht im Takt des Atems, ab und zu öffnet sich darin ein Auge;
  // Staub sinkt durch den Lichtschacht
  // calm (0…1): im Bosskampf bleibt das Auge zu, damit der Schädel Ignareth nicht die Schau stiehlt
  function lairFarFx(c, t, ox, oy, calm = 0) {
    const mx = ox + lairMaw[0], my = oy + lairMaw[1], ex = ox + lairEye[0], ey = oy + lairEye[1];
    if (mx < -260 || mx > VIEW_W + 260) return;
    const step = (a) => Math.round(a * 20) / 20, breath = 0.5 + 0.5 * Math.sin(t * 0.9);
    const cyc = (t * 0.09) % 1;                                    // ein Zyklus ≈ 11 s
    const open = cyc < 0.45 ? 0 : cyc < 0.55 ? (cyc - 0.45) / 0.1 : cyc < 0.85 ? 1 : cyc < 0.9 ? 1 - (cyc - 0.85) / 0.05 : 0;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = step(0.05 + 0.1 * breath);
    pixEllipse(c, mx - 10, my - 6, 34, 14, '#c8401a'); pixEllipse(c, mx - 14, my - 6, 20, 8, '#e05a1e');
    c.globalAlpha = step(0.1 + 0.15 * breath + 0.1 * open);
    pixEllipse(c, ex, ey, 14, 10, '#a83414'); pixEllipse(c, ex, ey, 8, 6, '#e0601e');
    for (let i = 0; i < 14; i++) {
      const q = (t * (0.02 + (i % 4) * 0.006) + i * 0.37) % 1, px = mx + 150 - q * 60 + ((i * 29) % 44) - 22 + Math.sin(t * 0.6 + i) * 6;
      c.globalAlpha = Math.sin(q * Math.PI) > 0.5 ? 0.6 : 0.3;
      box(c, px, oy + 40 + q * 230, 2, 2, '#ffe0a0');
    }
    c.restore();
    if (open <= 0 || calm > 0) return;
    const look = Math.round(Math.sin(t * 0.7) * 1.4);
    for (let i = -5; i <= 5; i++) {                                // mandelförmig, das Lid fällt zur Schnauze hin ab, Schlitzpupille
      const hh = Math.round(open * (1 - (i / 6) ** 2) * 5) * 2;
      if (hh <= 0) continue;
      const yy = snap(ey - hh / 2 - i * 0.5), slit = i === look;
      box(c, ex + i * 2, yy, 2, hh, slit ? '#1a0604' : Math.abs(i) > 3 ? '#c8501a' : '#ff9a28');
      if (!slit && hh > 4 && Math.abs(i) < 4) box(c, ex + i * 2, yy + 2, 2, 2, '#ffd870');
    }
  }
  // Funkeln auf den Goldbergen
  const lairGlints = [];
  /* ---- Fundstücke des Horts ----
     Farbsätze wie bei WASTE: [Rand, Fläche, Lichtkante] */
  const HOARD = { iron: ['#0c0705', '#332821', '#7c664e'], bone: ['#0c0604', '#64472a', '#b98c56'], gold: ['#1c0e04', '#9a661c', '#f6cc62'],
    dark: ['#040201', '#0d0805', '#6a4a1c'], glow: ['#040201', '#120a04', '#9a6a22'] };
  // Vieleck mit Rand und Lichtkante links oben; pts um (x, y), gedreht um rot
  function hoardPoly(c, x, y, rot, pts, [ink, mid, hi], wd = 3) {
    c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
    const path = (o) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a + o, b + o) : c.moveTo(a + o, b + o))); c.closePath(); };
    path(0); c.strokeStyle = ink; c.lineWidth = wd; c.stroke();
    c.fillStyle = hi; c.fill(); c.clip();
    path(2); c.fillStyle = mid; c.fill();
    c.restore();
  }
  // Krone: Reif mit drei Zacken und Steinen, w = halbe Breite
  function hoardCrown(c, x, y, w, rot, cols, gems) {
    const h = w * 1.2;
    hoardPoly(c, x, y, rot, [[-w, 0], [-w * 1.24, -h], [-w * 0.5, -h * 0.46], [0, -h * 1.3], [w * 0.5, -h * 0.46], [w * 1.24, -h], [w, 0]], cols);
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = cols[0]; c.fillRect(-w, -h * 0.34, w * 2, 2);
    gems.forEach((g, i) => { c.fillStyle = g; c.fillRect(-w * 0.6 + i * w * 0.6 - 1, -h * 0.24, 3, 3); });
    c.restore();
  }
  // aufrechtes Schwert: Spitze bei (x, y), len nach oben, geneigt um rot
  function hoardSword(c, x, y, len, rot, blade, hilt) {
    const at = (a, b) => [x + Math.cos(rot) * a - Math.sin(rot) * b, y + Math.sin(rot) * a + Math.cos(rot) * b];
    litLine(c, [at(0, 0), at(0, -len * 0.74)], 4, blade);
    litLine(c, [at(-9, -len * 0.74), at(9, -len * 0.74)], 4, hilt);
    litLine(c, [at(0, -len * 0.76), at(0, -len * 0.94)], 3, hilt);
    const [px, py] = at(0, -len); pixEllipse(c, px, py, 4, 4, hilt[0]); pixEllipse(c, px, py, 2, 2, hilt[2]);
  }
  // Totenkopf im Halbprofil, dir = Blickrichtung
  function hoardSkull(c, x, y, dir, [ink, mid, hi]) {
    pixEllipse(c, x, y, 10, 9, ink); box(c, x + dir * 5 - 6, y + 2, 12, 10, ink);
    pixEllipse(c, x, y, 8, 7, mid); box(c, x + dir * 5 - 4, y + 4, 8, 6, mid); pixEllipse(c, x - 2, y - 3, 5, 3, hi);
    box(c, x + dir * 4 - 2, y - 1, 4, 4, ink); box(c, x + dir * 9 - 1, y + 3, 2, 2, ink);
    for (let k = 0; k < 2; k++) box(c, x + dir * 5 - 2 + k * 4, y + 8, 2, 2, ink);
  }
  // Schild mit Buckel und Strebenkreuz, halb im Gold
  function hoardShield(c, x, y, rad, [ink, mid, hi], boss) {
    pixEllipse(c, x, y, rad + 2, rad + 2, ink); pixEllipse(c, x, y, rad, rad, hi); pixEllipse(c, x + 2, y + 2, rad - 2, rad - 2, mid);
    box(c, x - rad + 4, y - 1, rad * 2 - 8, 2, ink); box(c, x - 1, y - rad + 4, 2, rad * 2 - 8, ink);
    pixEllipse(c, x, y, rad * 0.34, rad * 0.34, ink); pixEllipse(c, x - 1, y - 1, rad * 0.24, rad * 0.24, boss);
  }
  // kleiner Goldhaufen, in dem ein Fundstück steckt
  const HOARD_HEAP = [[0, '#0c0704'], [0.35, '#3a240c'], [0.7, '#80581c'], [1, '#e8b450']];
  const hoardHeap = (c, r, x, y, hw, hh, k) => goldSlope(c, r, x - hw, x + hw, (X) => y - hh * Math.max(0, Math.cos((X - x) / hw * Math.PI / 2)) ** 1.3 - wyrmNoise(X * 0.2, x) * 3, y + 2, () => k, HOARD_HEAP, Math.round(hw * 0.6));

  /* Könige und Ritter, die im Hort verbrannten: 0 = kniet auf sein Schwert gestützt, 1 = halb versunken, reckt eine Krone empor,
     2 = Helm auf dem Schwert, Schild daneben. (x, y) = Boden */
  function hoardDead(c, r, x, y, pose) {
    const { iron, bone, gold } = HOARD, L = (pts, wd, cols) => litLine(c, pts.map(([a, b]) => [x + a, y + b]), wd, cols);
    if (pose === 0) {
      hoardPoly(c, x, y, 0, [[-8, -46], [-20, -30], [-32, -2], [-24, -6], [-18, 0], [-12, -8], [-2, -2], [2, -40]], ['#0c0504', '#3e120c', '#6e2416']);   // Mantel
      hoardSword(c, x + 24, y, 62, 0.03, iron, gold);
      L([[-8, -16], [-16, -4], [-28, -2]], 6, iron); L([[-6, -16], [12, -18], [12, -1]], 7, iron);
      L([[-4, -40], [-7, -18]], 15, iron);
      for (let k = 0; k < 3; k++) box(c, x - 12 + k, y - 36 + k * 6, 12, 2, bone[k ? 1 : 2]);            // Rippen im aufgeplatzten Harnisch
      L([[-4, -40], [10, -34], [23, -46]], 5, iron); pixEllipse(c, x + 24, y - 47, 4, 3, bone[1]);
      pixEllipse(c, x - 6, y - 42, 8, 6, iron[0]); pixEllipse(c, x - 7, y - 43, 6, 4, iron[1]); box(c, x - 11, y - 47, 6, 2, iron[2]);
      hoardSkull(c, x + 5, y - 53, 1, bone);
      hoardCrown(c, x + 3, y - 59, 8, 0.2, gold, ['#c83a2a', '#3a98c0', '#c83a2a']);
      for (const [dx, dy, l] of [[-12, -40, 10], [-6, -40, 6], [6, -34, 8], [12, -18, 6]]) { box(c, x + dx, y + dy, 2, l, gold[1]); box(c, x + dx, y + dy, 2, 2, gold[2]); }      // geschmolzenes Gold rinnt herab
    } else if (pose === 1) {
      L([[-6, -22], [-22, -10], [-34, -4]], 5, iron);
      L([[4, -26], [16, -38], [18, -56]], 4, bone); for (const d of [-4, 0, 4]) L([[18, -56], [18 + d, -63]], 1.6, bone);
      hoardCrown(c, x + 19, y - 61, 9, 0.28, gold, ['#3a98c0', '#c83a2a', '#3a98c0']);
      L([[-2, -28], [2, 0]], 4, bone);
      for (let k = 0; k < 4; k++) { const hw = [11, 13, 12, 9][k]; box(c, x - hw - 1, y - 27 + k * 6, hw * 2 + 2, 5, bone[0]); box(c, x - hw, y - 26 + k * 6, hw * 2, 2, bone[1]); box(c, x - hw, y - 26 + k * 6, hw, 2, bone[2]); }
      L([[-10, -28], [6, -30]], 6, iron);
      hoardSkull(c, x - 6, y - 40, -1, bone);
    } else {
      hoardShield(c, x - 20, y - 14, 18, ['#0c0705', '#4a1a10', '#a0602a'], gold[2]);
      hoardSword(c, x + 10, y, 66, -0.1, iron, gold);
      hoardPoly(c, x + 15, y - 62, -0.1, [[-11, 8], [-11, -4], [-6, -12], [4, -13], [11, -6], [11, 8], [5, 10], [4, 0], [0, 0], [0, 10]], iron);                             // Helm
      hoardPoly(c, x + 15, y - 74, -0.1, [[-10, 2], [-20, -6], [-18, 6], [-8, 8]], ['#0c0504', '#5a1a10', '#98341c'], 2);                                                      // Federbusch
      L([[26, 0], [38, -12]], 6, iron); L([[38, -12], [46, -8]], 4, bone);
    }
    hoardHeap(c, r, x - 4, y, 44, 12, 0.72);
  }
  /* abgestreifte Drachenhaut, über das Gold drapiert: überlappende Schuppenreihen, auf dem Rücken noch die Dornen.
     Verblichene Bronze – Rot sähe aus wie ein glühender Brocken. (x, y) = Boden, dir = Seite, zu der sie abfällt */
  const HIDE_COLS = bands([[0, '#0a0504'], [0.25, '#2c190e'], [0.55, '#5e3c1e'], [0.8, '#a07036'], [1, '#f0c878']], 9);
  function hoardHide(c, r, x, y, hw, hh, dir) {
    const top = perLine((X) => { const u = (X - x) * dir / hw; return y - hh * Math.max(0, Math.cos((u + 0.2 - 0.2 * u * u) * Math.PI / 2)) ** 0.8 - Math.sin(X * 0.11) * 2; });
    for (let k = 0; k < 7; k++) {
      const X = x + dir * hw * (-0.78 + k * 0.23), Y = top(X) + 4, l = 15 - Math.abs(k - 2) * 1.8;
      litLine(c, [[X, Y], [X + dir * 3, Y - l * 0.6]], 5, HOARD.bone); litLine(c, [[X + dir * 3, Y - l * 0.6], [X + dir * 7, Y - l]], 2, HOARD.bone);
    }
    dither(c, x - hw, y - hh - 6, hw * 2, hh + 6, (X, Y) => {
      const d = Y - top(X), u = (X - x) / hw;
      if (d < 0 || Math.abs(u) > 0.97 - 0.05 * Math.sin(Y * 0.7)) return null;
      if (d < 2) return 0.86 - u * 0.3;
      const v = d / 9 + Math.sin(X * 0.05 + x) * 0.5 + 9, row = Math.floor(v), b = v - row, q = (X - x) / 13 + row * 0.5 + 99, a = Math.abs(q - Math.floor(q) - 0.5) * 2;
      if (b > 1 - a * a * 0.75 || a > 0.93) return 0.03;                                                      // Fuge unter der Schuppe
      return clamp(0.42 - u * 0.22 - d / hh * 0.2 + (b < 0.22 ? -0.2 : b > 0.52 && a < 0.6 ? 0.24 : 0) + (a < 0.16 ? 0.12 : 0) + (wyrmNoise(X * 0.09, Y * 0.12) - 0.5) * 0.24, 0, 1);
    }, HIDE_COLS);
  }
  function lairMidFx(c, t, ox, oy) {
    for (const gl of lairGlints) {
      const ph = (t * 0.4 + gl.s) % 1;
      if (ph > 0.06) continue;
      const x = ox + gl.x, y = oy + gl.y, k = ph < 0.03 ? 6 : 4;
      if (x < -10 || x > VIEW_W + 10) continue;
      box(c, x - k, y, k * 2 + 2, 2, '#fff8d0'); box(c, x, y - k, 2, k * 2 + 2, '#fff8d0');
    }
  }
  function lairMid(c, w, h) {
    const r = mulberry32(719);
    const base = GROUND_Y - 6;
    // Berge aus Gold und Geschmeide: Kamm im Widerschein, die Flanken gerastert in den Schatten
    lairGlints.length = 0;
    goldSlope(c, r, 0, w, (x) => base - 34 + Math.sin(x * 0.011) * 10 + Math.sin(x * 0.037) * 4, h, () => 0.5, [[0, '#0a0604'], [0.4, '#22140a'], [1, '#6a4618']], 200);
    for (let k = 0; k < 7; k++) {
      const cx = 90 + k * (w / 7) + r() * 80, hw = 90 + r() * 70, hh = 50 + r() * 50, lean = (r() - 0.5) * 0.5;
      const top = (x) => { const u = (x - cx) / hw; return base - hh * Math.max(0, Math.cos(u * Math.PI / 2)) ** 1.25 * (1 + lean * u) - wyrmNoise(x * 0.06, k) * 7 - wyrmNoise(x * 0.22, k + 20) * 3; };
      goldSlope(c, r, cx - hw, cx + hw, top, base + 2, (x) => clamp(0.7 - (x - cx) / hw * 0.36, 0.2, 1), [[0, '#0c0704'], [0.35, '#2e1c0a'], [0.7, '#6e4a18'], [1, '#d8a040']], 110);
      for (let i = 0; i < 5; i++) { const x = cx + (r() - 0.6) * hw; lairGlints.push({ x: snap(x), y: snap(top(x)) + 4, s: r() * 10 }); }
      for (let i = 0; i < 12; i++) {   // Edelsteine
        const x = cx + (r() - 0.5) * hw * 1.4, y = top(x) + 6 + r() * hh * 0.6;
        if (y < base) { const g = r() < 0.5; box(c, x, y, 4, 2, g ? '#c83a2a' : '#3a98c0'); box(c, x, y, 2, 2, g ? '#ff9a7a' : '#a8e8ff'); }
      }
    }
    // am Fuß der Berge sammelt sich Schatten, sonst enden die hellen Flanken wie abgeschnitten
    dither(c, 0, base - 30, w, h - base + 30, (x, y) => clamp((y - base + 30) / 32 + (wyrmNoise(x * 0.05, y * 0.1) - 0.5) * 0.3, 0, 1), bands([[0, '#0c0603', 0], [1, '#0c0603', 0.62]], 5), true);
    // abgestreifte Drachenhaut zwischen den Goldbergen
    for (const [q, dir] of [[0.115, 1], [0.44, -1], [0.79, 1]]) { hoardHide(c, r, snap(q * w), base, 62, 42, dir); hoardHeap(c, r, snap(q * w) + dir * 26, base, 46, 13, 0.7); }
    // die Könige, die hier Schutz suchten
    [[0.045, 2], [0.25, 0], [0.36, 1], [0.585, 2], [0.69, 0], [0.91, 1]].forEach(([q, pose]) => hoardDead(c, r, snap(q * w), base, pose));
    // Schuppen glitzern im Glutlicht
    dither(c, 0, base - 70, w, 70, (x, y) => (y - (base - 70)) / 70, bands([[0, '#ffc84a', 0], [0.6, '#ffc84a', 0.05], [1, '#ffe0a0', 0.07]], 4), true);
  }
  /* Boden: Steinplatten einer versunkenen Königshalle, zum Betrachter hin breiter, darüber verwehtes Gold.
     Münzen werden nach vorn größer; das Gold liegt in Zungen, damit Figuren und Warnkreise ruhigen Grund behalten */
  function lairGround(c, w, h) {
    const r = mulberry32(733), ROWS = 4.6;
    const rowOf = (y) => Math.pow(y / h, 0.62) * ROWS;
    const gold = (x, y) => wyrmNoise(x * 0.008 + 5, y / h * 1.7 + 3) * 0.72 + wyrmNoise(x * 0.04, y * 0.09) * 0.28 - 0.56;      // > 0: hier liegt Gold
    const STONE = bands([[0, '#0a0604'], [0.25, '#1e130a'], [0.5, '#3c2814'], [0.75, '#6a4a22'], [1, '#a87c3a']], 9);
    const COIN = bands([[0, '#1a0e05'], [0.3, '#4e3210'], [0.6, '#966620'], [1, '#f0c050']], 8);
    const fade = (y) => 1 - 0.72 * Math.pow(y / h, 0.8);
    dither(c, 0, 0, w, h, (x, y) => {
      const p = rowOf(y), row = Math.floor(p), f = p - row, wide = 104 + row * 6, sx = x / wide + row * 0.5 + wyrmHash(row, 3) * 0.3, col = Math.floor(sx), e = (sx - col) * wide;
      const tone = wyrmHash(col, row + 40), jag = wyrmNoise(x * 0.12, y * 0.3) * 1.6;
      if (y < 4) return 0.62 + tone * 0.2 + (wyrmNoise(x * 0.1, 2) - 0.5) * 0.5;                          // Kante im Widerschein
      if (e < 1.4 + jag || f < 0.07) return 0.02;                                                          // Fuge
      const crack = tone > 0.55 && Math.abs(wyrmNoise(x * 0.035 + col * 9, y * 0.09 + row * 7) - 0.5) < 0.016;
      if (crack) return 0.06;
      const bevel = f < 0.2 || e < 4.5 ? 0.16 : wide - e < 3 ? -0.1 : 0;
      return clamp((0.42 + tone * 0.2 + bevel + (wyrmNoise(x * 0.06, y * 0.14) - 0.5) * 0.3 + (wyrmNoise(x * 0.3, y * 0.5) - 0.5) * 0.14) * fade(y), 0, 1);
    }, STONE);
    // Goldzungen: Kante im Licht, darunter Schatten auf dem Stein
    dither(c, 0, 0, w, h, (x, y) => {
      const g = gold(x, y);
      if (g < 0) return g > -0.02 && y > 5 && gold(x, y - 4) > 0 ? 0 : null;
      return clamp((0.5 + (g < 0.025 ? 0.2 : 0) + (wyrmNoise(x * 0.09, y * 0.22) - 0.5) * 0.5 + (wyrmHash(x >> 1, y >> 1) - 0.5) * 0.36) * (fade(y) + 0.06), 0, 1);
    }, COIN);
    // einzelne Münzen: Oberseite hell, Schatten darunter
    for (let i = 0; i < 620; i++) {
      const x = r() * w, y = 5 + r() * r() * (h - 26), g = gold(x, y), lit = fade(y);
      if (g < -0.1 && r() < 0.86) continue;
      const cw = y < 22 ? 4 : 6, k = lit * (0.7 + r() * 0.5);
      box(c, x, y + 2, cw, 2, k > 0.6 ? '#3a220a' : '#1a0e05');
      box(c, x, y, cw, 2, k > 0.85 ? '#ffdc7a' : k > 0.6 ? '#d09a34' : k > 0.4 ? '#8a5e1e' : '#50340f');
    }
    for (let i = 0; i < 34; i++) {                                                                          // Edelsteine
      const x = r() * w, y = 8 + r() * 34, red = r() < 0.5;
      if (gold(x, y) < -0.06) continue;
      box(c, x, y, 4, 4, red ? '#7a1c14' : '#1c5a7a'); box(c, x, y, 2, 2, red ? '#ff7a5a' : '#8adcff');
    }
    bones(c, r, w, 9, '#7a6040');
    for (let i = 0; i < 4; i++) { const x = (i + 0.2 + r() * 0.6) * w / 4, y = 14 + r() * 14; box(c, x - 6, y + 4, 18, 2, '#120a05'); skull(c, x, y, '#7a6242', '#b4946a'); }
  }
  /* Vordergrund: dunkle Goldhaufen, nur der Kamm glimmt. Je Haufen ein Fundstück – alles bleibt unter den Füßen (FRONT_TOP) */
  function lairFront(c) {
    const r = mulberry32(743), base = VIEW_H + 6, { dark, glow } = HOARD;
    const HEAP = bands([[0, '#040201'], [0.45, '#0e0804'], [0.8, '#362109'], [1, '#8a5e1c']], 8);
    const ROCK = bands([[0, '#040201'], [0.45, '#120a06'], [1, '#6e4a1e']], 7);
    // Tropfstein vom Boden: gewulstet, die linke Flanke im Licht
    const stump = (x, hw, hh, seed) => dither(c, x - hw * 1.4, base - hh, hw * 2.8, hh, (X, Y) => {
      const q = (base - Y) / hh, wd = hw * (Math.pow(1 - q, 0.75) * (0.85 + 0.15 * Math.sin(q * 17 + seed)) + 0.06) , u = (X - x - (wyrmNoise(q * 3, seed) - 0.5) * hw * 0.5) / wd;
      if (Math.abs(u) > 1) return null;
      return clamp((u < -0.62 ? 0.85 : 0.34 - u * 0.24) + (wyrmNoise(X * 0.2, Y * 0.06 + seed) - 0.5) * 0.3 + q * 0.14, 0, 1);
    }, ROCK);
    for (let i = 0; i < 9; i++) {
      const x = 30 + i * (FRONT_SPAN / 9) + r() * 90, hh = 34 + r() * 14, fx = x + 104;
      switch (i % 5) {
        case 0:                                                                                              // Schwerter und ein Schild
          hoardSword(c, fx - 8, base, 76, -0.22, dark, glow); hoardSword(c, fx + 26, base, 66, 0.3, dark, glow);
          hoardShield(c, fx + 48, VIEW_H - 14, 28, ['#040201', '#100904', '#8a5e1c'], '#8a5e1c');
          break;
        case 1: stump(fx + 34, 15, 60, 3); stump(fx - 2, 20, 76, 1); stump(fx + 16, 11, 40, 6); break;        // Tropfsteine
        case 2:                                                                                              // Schädel eines Königs, die Krone verrutscht
          c.save(); c.translate(fx + 20, VIEW_H - 24); c.rotate(-0.12);
          for (const [o, col] of [[0, '#a07030'], [2.5, '#1c1108']]) {
            c.fillStyle = col; ell(c, o, o - 4, 27, 23); c.fill(); c.fillRect(-16 + o, 8 + o, 30, 20);
          }
          c.fillStyle = '#030201'; ell(c, -11, 0, 7, 8); c.fill(); ell(c, 10, 0, 7, 8); c.fill(); c.beginPath(); c.moveTo(-1, 6); c.lineTo(-5, 15); c.lineTo(3, 15); c.closePath(); c.fill();
          for (let k = -2; k < 3; k++) c.fillRect(k * 6 - 2, 19, 2, 9);
          c.fillStyle = '#6a4714'; c.fillRect(-16, 8, 10, 2); c.fillRect(5, 8, 10, 2);
          c.restore();
          hoardCrown(c, fx + 14, VIEW_H - 44, 20, -0.16, ['#040201', '#180d05', '#d09a38'], ['#7a2418', '#1c4a5a', '#7a2418']);
          break;
        case 3: {                                                                                            // offene Truhe, das Gold quillt heraus
          const tx = fx + 6, ty = VIEW_H - 30;
          hoardPoly(c, tx, ty, 0, [[-32, 0], [-38, -20], [-28, -34], [26, -34], [36, -20], [32, 0]], ['#040201', '#120b05', '#7a5218']);
          for (let k = -2; k < 3; k++) box(c, tx + k * 14 - 1, ty - 32, 2, 30, '#22150a');
          dither(c, tx - 30, ty - 12, 60, 14, (X, Y) => (Y < ty - 10 * Math.sqrt(Math.max(0, 1 - ((X - tx) / 30) ** 2)) ? null : 0.9 - (Y - ty + 12) * 0.03 + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 0.5), HEAP);
          hoardPoly(c, tx, ty, 0, [[-32, 0], [32, 0], [30, 38], [-30, 38]], ['#040201', '#0c0704', '#5a3c12']);
          box(c, tx - 24, ty + 2, 4, 34, '#2c1b09'); box(c, tx + 20, ty + 2, 4, 34, '#2c1b09'); box(c, tx - 5, ty + 2, 10, 12, '#4a3010'); box(c, tx - 1, ty + 6, 2, 5, '#040201');
          break;
        }
        default: for (let k = 0; k < 4; k++) deadRib(c, fx + 6 + k * 18, base, [52, 70, 74, 56][k], 1, 5 - k * 0.4, ['#040201', '#140c06', '#7a5628']);      // Rippen
      }
      for (const [dx, hw, k, s] of [[0, 126 + r() * 26, 1, 0], [146, 100, 0.62, 3]]) {
        const cx = x + dx, top = perLine((X) => { const u = (X - cx) / hw; return base - hh * k * Math.max(0, Math.cos(u * Math.PI / 2)) ** 1.2 - wyrmNoise(X * 0.07, i * 7 + s) * 6 - wyrmNoise(X * 0.24, i + 30) * 3; });
        dither(c, cx - hw, VIEW_H - 70, hw * 2, 76, (X, Y) => {
          const d = Y - top(X), u = (X - cx) / hw;
          if (d < 0) return null;
          return clamp((d < 2 ? 0.95 : 0.66 - d * 0.02 + (wyrmHash(X >> 1, Y >> 1) - 0.5) * 0.3 * Math.max(0, 1 - d / 30)) - Math.max(0, u) * 0.35, 0, 1);
        }, HEAP);
        for (let n = 0; n < 16; n++) {                                                                       // Münzen am Kamm
          const X = cx + (r() - 0.6) * hw * 1.3, d = 2 + r() * r() * 26;
          box(c, X, top(X) + d, 6, 2, d < 10 ? '#a87826' : '#5a3c12'); box(c, X, top(X) + d + 2, 6, 2, '#040201');
        }
      }
    }
  }
  /* Feuerschale des Horts: Sockel, Säule mit umlaufendem Goldwurm, Krallen halten die Schale voller Münzen.
     Einmal gebacken (warm) und als fertiges Bild gezeichnet (lightPic), nur die Flammen (light) entstehen je Bild neu. Fuß = (48, 150) */
  let lairBowls = null;
  // dunkle Kontur ringsum, wie sie spriteDraw den Flammen gibt
  const bowlPic = ({ c: src }, ax = 24, ay = 75) => {
    const mk = () => { const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; return cv; }, rim = mk(), out = mk(), a = rim.getContext('2d'), b = out.getContext('2d');
    a.drawImage(src, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = '#0a0608'; a.fillRect(0, 0, rim.width, rim.height);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.drawImage(rim, x, y);
    b.drawImage(src, 0, 0);
    return { cv: out, ax, ay };
  };
  const lairLightPic = (i) => (lairBowls || bakeBowls())[i % 2];
  const bakeBowls = () => (lairBowls = [1, -1].map((dir) => bowlPic(makeLayer(96, 156, (c) => {
    const X0 = 48, Y0 = 150, STONE = bands([[0, '#0a0604'], [0.3, '#251a11'], [0.6, '#54402a'], [1, '#b08a54']], 8), GOLD = bands([[0, '#1a0c04'], [0.3, '#5a3810'], [0.65, '#c08a2a'], [1, '#fff0a8']], 8);
    // liegende Scheibe bzw. Trommel: y0…y1 (nach oben), halbe Breite hw(q), Licht von links oben
    const drum = (y0, y1, hw, cols, k = 1) => dither(c, 0, Y0 - y1, 96, y1 - y0, (X, Y) => {
      const v = Y0 - Y, q = (v - y0) / (y1 - y0), u = (X - X0) / hw(q);
      if (Math.abs(u) > 1) return null;
      return clamp(((y1 - v < 2 ? 0.4 : v - y0 < 2 ? -0.22 : 0) + 0.52 - u * 0.3 - u * u * 0.3 + (wyrmNoise(X * 0.16 + y0, Y * 0.12) - 0.5) * 0.24) * k, 0, 1);
    }, cols);
    drum(0, 8, () => 28, STONE); drum(8, 16, (q) => 24 - q * 2, STONE);
    drum(16, 22, () => 17, GOLD, 0.85);
    const shaft = (q) => 13 - q * 2.5;
    dither(c, 0, Y0 - 100, 96, 78, (X, Y) => {
      const v = Y0 - Y, q = (v - 22) / 78, hw = shaft(q), u = (X - X0) / hw;
      const th = Math.asin(clamp(u, -1, 1)) / (Math.PI * 2);
      if (Math.abs(u) > 1) return null;
      const flute = Math.cos(th * Math.PI * 2 * 7) * 0.1, chip = Math.abs(wyrmNoise(X * 0.1 + dir * 9, Y * 0.07) - 0.5) < 0.02 ? -0.3 : 0;
      const p = ((v / 31 + th * dir) % 1 + 1) % 1 * 31;      // Schatten, den der Wurm auf den Stein wirft
      return clamp((0.5 - u * 0.32 - u * u * 0.26 + flute + chip + (wyrmNoise(X * 0.2, Y * 0.2) - 0.5) * 0.2) * (p > 24 ? 0.45 : 1) * (0.6 + q * 0.4), 0, 1);
    }, STONE);
    // Goldwurm: vorn sichtbare Windungen, leicht über den Rand hinaus
    dither(c, 0, Y0 - 100, 96, 78, (X, Y) => {
      const v = Y0 - Y, q = (v - 22) / 78, hw = shaft(q) + 3, u = (X - X0) / hw;
      if (Math.abs(u) > 1) return null;
      const th = Math.asin(u) / (Math.PI * 2), p = ((v / 31 + th * dir) % 1 + 1) % 1 * 31, wd = 9 - q * 2;
      if (p > wd) return null;
      if (p < 1.6 || wd - p < 1) return p < 1.6 ? 0.04 : 0.95;
      return clamp(0.28 + p / wd * 0.44 - u * 0.22 + (Math.floor(th * 44 + p * 0.25) % 2 ? 0.12 : -0.06), 0, 1);
    }, GOLD);
    drum(100, 104, () => 14, GOLD, 0.9); drum(104, 110, (q) => 13 + q * 4, STONE);
    drum(110, 130, (q) => 13 + 13 * Math.sqrt(q), GOLD, 0.8); drum(128, 133, () => 29, GOLD);
    for (let k = 0; k < 7; k++) box(c, X0 - 25 + k * 8, Y0 - 131, 2, 2, k % 2 ? '#c83a2a' : '#5a3810');
    // Krallen greifen von unten um die Schale
    for (const [a, b] of [[-15, -27], [0, 1], [15, 27]]) litLine(c, [[X0 + a * 0.6, Y0 - 106], [X0 + b * 0.94, Y0 - 118], [X0 + b, Y0 - 128], [X0 + b * 0.82, Y0 - 138]], 4, ['#0a0604', '#7a5a34', '#e0bc84']);
    // Münzen in der Schale und am Fuß
    const r = mulberry32(77 + dir);
    for (let k = 0; k < 40; k++) { const q = r() * 2 - 1, x = X0 + q * 22, y = Y0 - 133 - r() * 6 * (1 - q * q); box(c, x, y, 4, 2, r() < 0.5 ? '#ffd660' : '#b07a24'); box(c, x, y + 2, 4, 2, '#5a3810'); }
    for (let k = 0; k < 46; k++) { const q = r() * 2 - 1, x = X0 - 2 + q * 36, y = Y0 - 2 - r() * 11 * (1 - Math.abs(q)); box(c, x, y, 4, 2, r() < 0.4 ? '#f0c050' : '#9a6a20'); box(c, x, y + 2, 4, 2, '#2a1808'); }
  }))));
  function lairLight(c, i, t) {
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 8) + i) * 2), lick = Math.round(Math.sin(Math.floor(t * 10) * 1.7 + i * 2) * 3);
    flame(c, -9, -136, 7, 18 * f + lick, sway - 2, '#8a3208'); flame(c, 10, -136, 7, 16 * f - lick, sway + 2, '#8a3208');
    flame(c, 0, -136, 12, 32 * f, sway, '#a8480c');
    flame(c, -5, -136, 5, 16 * f + lick, sway, '#f08a20'); flame(c, 1, -136, 8, 23 * f, sway * 0.8, '#ffb030');
    flame(c, 0, -136, 4, 12 * f, sway * 0.5, '#fff0a0');
  }

  /* =========================================================
     STERNENTURM – Zerbrochene Reiche: das Auge der Leere
     Der Himmel ist wie Glas zersprungen. Durch das Loch blickt etwas herein, das dem Barbaren folgt; der geborstene Turm der Seher
     löst sich auf und treibt Stück um Stück darauf zu
     ========================================================= */
  // Auge am Himmel (Mitte, Halbmesser des Lochs), Turm und Fernrohr auf der fernen Ebene, Himmelskugel und Seher auf der mittleren
  const VOID_EYE = { x: 590, y: 184, rx: 200, ry: 94, w: 160, up: 62, low: 46, iris: 50, look: [50, 10] };
  const VOID_FAR = VOID_EYE.x + 72, VOID_MID = VOID_EYE.x + 216;      // Auge aus Sicht der Ebenen, Kamera in der Mitte
  const VOID = {
    sky: bands([[0, '#03040d'], [0.3, '#080e28'], [0.55, '#141f4c'], [0.76, '#2c3470'], [0.9, '#5a4a84'], [1, '#946a86']], 14),
    stone: bands([[0, '#04050d'], [0.22, '#0f1326'], [0.46, '#262d4c'], [0.68, '#4c5680'], [0.84, '#8c7a88'], [0.93, '#dca468'], [1, '#ffe6a8']], 14),
    rock: bands([[0, '#03040b'], [0.26, '#0c0f20'], [0.52, '#1f2542'], [0.74, '#434a74'], [0.88, '#8a6c74'], [1, '#f0c080']], 13),
    cloud: bands([[0, '#0a0e24'], [0.26, '#151c40'], [0.5, '#2a3264'], [0.7, '#52508c'], [0.85, '#a0748c'], [0.95, '#eab080'], [1, '#ffe8b4']], 14),
    brass: bands([[0, '#090406'], [0.22, '#28150c'], [0.46, '#643c16'], [0.7, '#b07a2c'], [0.88, '#ecc05c'], [1, '#fff6cc']], 12),
    robe: bands([[0, '#04040c'], [0.28, '#12132a'], [0.55, '#2c2e54'], [0.78, '#6a5e80'], [0.9, '#cc9464'], [1, '#ffe2a0']], 12),
    wood: bands([[0, '#050408'], [0.3, '#170f18'], [0.6, '#362431'], [0.85, '#735062'], [1, '#d8a070']], 10),
    lid: bands([[0, '#07030c'], [0.28, '#1e0c22'], [0.54, '#43203e'], [0.76, '#7c4152'], [0.9, '#c07858'], [1, '#ffcc88']], 12),
    ball: bands([[0, '#030208'], [0.5, '#0c0720'], [0.8, '#1c1240'], [1, '#34205c']], 9),
    iris: bands([[0, '#fff0b0'], [0.16, '#ffc850'], [0.4, '#e88428'], [0.62, '#a0401c'], [0.82, '#4a1830'], [1, '#080414']], 13),
    crystal: bands([[0, '#0c0626'], [0.25, '#2c1a6a'], [0.5, '#5c44c0'], [0.75, '#a48cf4'], [1, '#ffffff']], 10),
  };

  /* ---- Der zersprungene Himmel ---- Strahlen und Ringe wie bei einem Einschuss; zwischen zwei Strahlen läuft der Lochrand gerade */
  const PANE = 25;
  const paneAng = Array.from({ length: PANE + 1 }, (_, i) => ((i % PANE) + (wyrmHash(i % PANE, 811) - 0.5) * 0.62 + (i === PANE ? PANE : 0)) / PANE * Math.PI * 2);
  const paneRad = Array.from({ length: PANE + 1 }, (_, i) => 0.94 + wyrmHash(i % PANE, 823) * 0.24);
  function paneAt(x, y) {      // Scherbe an dieser Stelle: rho < 1 = im Loch
    const u = (x - VOID_EYE.x) / VOID_EYE.rx, v = (y - VOID_EYE.y) / VOID_EYE.ry, e = Math.hypot(u, v);
    let a = Math.atan2(v, u); if (a < paneAng[0]) a += Math.PI * 2; if (a < paneAng[0]) a += Math.PI * 2;
    let i = Math.min(PANE - 1, Math.max(0, Math.floor(a / (Math.PI * 2) * PANE) - 1));
    while (i < PANE - 1 && a >= paneAng[i + 1]) i++;
    const q = clamp((a - paneAng[i]) / (paneAng[i + 1] - paneAng[i]), 0, 1);
    return { u, v, e, i, q, rho: e / lerp(paneRad[i], paneRad[i + 1], q) };
  }
  // Ringsprung n zwischen den Strahlen i und i + 1, schräg gespannt
  const paneRing = (i, q, n) => lerp([1.24, 1.62, 2.2][n] + (wyrmHash(i, 831 + n) - 0.5) * 0.34, [1.24, 1.62, 2.2][n] + (wyrmHash((i + 1) % PANE, 831 + n) - 0.5) * 0.34, q);
  function paneCrack(x, y, P) {      // 0…1 = Sprung im Glas
    let k = 0;
    for (const j of [P.i, P.i + 1]) {
      const n = j % PANE, long = 1.3 + wyrmHash(n, 841) ** 2 * 1.9;
      if (P.rho > long || wyrmHash(n, 843) > 0.46) continue;
      const A = paneAng[j] + (wyrmNoise(P.rho * 2.6, n * 7) - 0.5) * 0.09 * Math.min(1, P.rho - 1), dx = Math.cos(A) * VOID_EYE.rx, dy = Math.sin(A) * VOID_EYE.ry, l = Math.hypot(dx, dy);
      const d = Math.abs((x - VOID_EYE.x) * dy - (y - VOID_EYE.y) * dx) / l;
      if (d < 1.25) k = Math.max(k, 0.86 * (1 - (P.rho - 1) / (long - 1)) ** 0.8);
    }
    for (let n = 0; n < 3; n++) if (n === 0 && wyrmHash(P.i, 851) > 0.78 && Math.abs(P.rho - paneRing(P.i, P.q, n)) * 120 < 1.5) k = Math.max(k, 0.52 - n * 0.2);
    return k;
  }

  /* ---- Das Auge ---- Augapfel, Iris (drei Weiten der Pupille) und Lider (fünf Stufen bis geschlossen) sind einzelne Bilder, damit es
     blicken und blinzeln kann. Der Bildmittelpunkt liegt auf VOID_EYE */
  const EYE_W = 480, EYE_H = 240;
  const eyeOpen = (dx, q) => {      // Lidspalte je Spalte: [oben, unten], in den Winkeln laufen beide zusammen
    const u = Math.abs(dx) / VOID_EYE.w, r = u >= 1 ? 0 : (1 - u * u) ** 0.72, tilt = dx * 0.055;
    return [tilt - r * lerp(VOID_EYE.up, -17, q) + (wyrmNoise(dx * 0.05, 3) - 0.5) * 5 * (1 - q), tilt + r * lerp(VOID_EYE.low, 18, q)];
  };
  let voidEye = null;
  const IRIS_R = 60;
  function bakeEye() {
    if (voidEye) return voidEye;
    const E = VOID_EYE, hole = (x, y) => paneAt(x - EYE_W / 2 + E.x, y - EYE_H / 2 + E.y);
    const IW = Math.ceil(IRIS_R * 0.55) * 4;
    const ball = makeLayer(EYE_W, EYE_H, (c, w, h) => dither(c, 0, 0, w, h, (x, y) => {
      if (hole(x, y).rho > 1) return null;
      const dx = x - w / 2, dy = y - h / 2, [a, b] = eyeOpen(dx, 0), d = Math.min(dy - a, b - dy);
      const vein = Math.min(Math.abs(wyrmNoise(dx * 0.034 + wyrmNoise(dy * 0.05, 4) * 1.4, dy * 0.075 + 9) - 0.5), Math.abs(wyrmNoise(dx * 0.05 + 30, dy * 0.045 + dx * 0.02) - 0.5) * 1.3);
      const rad = Math.hypot(dx / 178, dy / 88), star = wyrmHash(x >> 1, y >> 1) > 0.985 ? 0.5 : 0;
      return clamp(1.02 - rad ** 2 * 0.72 - Math.max(0, 1 - d / 20) * 0.42 - (vein < 0.018 && rad > 0.55 ? 0.12 * Math.min(1, (rad - 0.55) * 4) : 0) + (wyrmNoise(x * 0.07, y * 0.07) - 0.5) * 0.12 + star, 0, 1);
    }, VOID.ball)).c;
    // Pupille als vierzackiger Stern: > 0 = darin, ungefähr in Einheiten
    const pupil = (dx, dy, s) => (1 - (Math.abs(dx) / (s * 2.6)) ** 0.62 - (Math.abs(dy) / (s * 1.6 + IRIS_R * 0.52)) ** 0.62) * 16;
    const iris = [8, 12, 17].map((s) => makeLayer(IW, IW, (c) => {
      const m = IW / 2;
      dither(c, 0, 0, IW, IW, (x, y) => {
        const dx = x - m, dy = y - m, r = Math.hypot(dx, dy) / IRIS_R, a = Math.atan2(dy, dx), p = pupil(dx, dy, s);
        if (r > 1.05) return null;
        if (r > 0.97 || p > 0) return 1;
        const fib = wyrmNoise(a * 9 + 40, r * 2.2) * 0.6 + wyrmNoise(a * 23 + 90, r * 3) * 0.4;
        return clamp(0.12 + r * 0.72 + (fib - 0.5) * 0.6 * (0.4 + r) - Math.max(0, 1 + p / 9) * 0.34 + (dy < -12 ? 0.1 : 0), 0, 0.98);
      }, VOID.iris);
      dither(c, 0, 0, IW, IW, (x, y) => (pupil(x - m, y - m, s) > 1.5 ? 0 : null), [[4, 2, 10, 1], [4, 2, 10, 1]]);
      for (const [dx, dy, b] of [[0, -22, 1], [-3, -6, 0], [4, 8, 1], [-1, 24, 0], [6, -9, 0], [-7, 10, 0], [1, 0, 1]]) if (pupil(dx, dy, s) > 3) box(c, m + dx, m + dy, 2, 2, b ? '#f4eaff' : '#8c7ad8');      // darin ferne Sterne
      dither(c, m - 38, m - 38, 34, 26, (x, y) => { const d = Math.hypot((x - m + 24 + (y - m + 25) * 0.4) / 9, (y - m + 25) / 7); return d > 1 ? null : d; }, bands([[0, '#ffffff'], [0.7, '#fff0c0', 0.9], [1, '#fff0c0', 0.3]], 4));
    }, null).c);
    const lids = [0, 0.3, 0.6, 0.85, 1].map((q) => makeLayer(EYE_W, EYE_H, (c, w, h) => dither(c, 0, 0, w, h, (x, y) => {
      const P = hole(x, y);
      if (P.rho > 1) return null;
      const dx = x - w / 2, dy = y - h / 2, [a, b] = eyeOpen(dx, q), d = Math.max(a - dy, dy - b);
      if (d < 0) return null;
      const top = dy < (a + b) / 2, fold = d * (top ? 0.115 : 0.15) + wyrmNoise(dx * 0.02, top ? 5 : 8) * 1.3, f = fold - Math.floor(fold);
      let k = 0.5 - d * 0.0075 + (f < 0.16 ? -0.2 : f < 0.36 ? 0.13 : 0) + (wyrmNoise(x * 0.06, y * 0.13) - 0.5) * 0.3 + (wyrmNoise(x * 0.2, y * 0.25) - 0.5) * 0.12;
      if (d < 5) k = top ? 0.72 - d * 0.03 : 0.98 - d * 0.07;      // feuchter Lidrand
      if (d < 2 && top) k = 0.16;
      return clamp(k * clamp((1 - P.rho) * 7, 0, 1) ** 0.7 * (1 - 0.35 * Math.min(1, Math.abs(dx) / 220)), 0, 1);      // zum Lochrand hin ins Schwarze
    }, VOID.lid)).c);
    return (voidEye = { ball, iris, lids });
  }
  function drawEye(c, x, y, gx, gy, wide, lid, blood = false) {
    const E = bakeEye(), X = snap(x - EYE_W / 2), Y = snap(y - EYE_H / 2);
    if (lid < 4) { c.drawImage(E.ball, X, Y, EYE_W, EYE_H); const I = E.iris[wide], s = I.width; c.drawImage(I, snap(x + gx - s), snap(y + gy - s), s * 2, s * 2);
      if (blood) { c.save(); c.globalCompositeOperation = 'multiply'; pixEllipse(c, snap(x + gx), snap(y + gy), IRIS_R + 1, IRIS_R + 1, '#ff3a2a'); c.restore(); } }      // Blutmond: die Iris selbst wird rot
    c.drawImage(E.lids[lid], X, Y, EYE_W, EYE_H);
  }

  let paneGlow = null, paneBits = null;
  function spireSky(c, w, h) {
    const E = VOID_EYE;
    // Nacht mit Sternennebel; nahe am Loch ist jede Scherbe ein wenig verkippt
    dither(c, 0, 0, w, h, (x, y) => {
      const P = paneAt(x, y);
      if (P.rho < 1) return 0;
      const n = P.rho < paneRing(P.i, P.q, 0) ? 0 : P.rho < paneRing(P.i, P.q, 1) ? 1 : P.rho < paneRing(P.i, P.q, 2) ? 2 : 3;
      const tilt = n < 3 ? (wyrmHash(P.i * 5 + n, 861) - 0.5) * [0.34, 0.2, 0.08][n] : 0, sx = x + tilt * 120, sy = y - tilt * 60;
      const band = (sy - 120) + (sx - 480) * 0.32, neb = wyrmNoise(sx * 0.009, sy * 0.014 + 5) * 0.6 + wyrmNoise(sx * 0.028, sy * 0.036) * 0.4;
      return clamp(y / GROUND_Y * 0.86 + tilt * 0.8 + Math.exp(-((band / 130) ** 2)) * (neb - 0.3) * 0.62, 0, 1);
    }, VOID.sky);
    const r = mulberry32(801);
    for (let i = 0; i < 300; i++) {
      const b = r(), x = snap(r() * w), y = snap(r() * 330);
      if (paneAt(x, y).rho < 1.05) continue;
      box(c, x, y, 2, 2, ['#3a4478', '#6a78b4', '#b4c4f4', '#ffffff'][Math.min(3, Math.floor(b * 4))]);
      if (b > 0.96) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) box(c, x + dx, y + dy, 2, 2, '#6a78b4');
    }
    // Schein des Auges auf der Nacht
    dither(c, 0, 0, w, h, (x, y) => { const P = paneAt(x, y); return P.rho < 1 ? null : clamp((P.e - 0.9) / 1.5, 0, 1); }, bands([[0, '#ffc070', 0.5], [0.22, '#e07858', 0.3], [0.5, '#9a4a86', 0.15], [1, '#4a3a9a', 0]], 9));
    // Bruchkante: dickes Glas, auf der Innenseite hell; dahinter Schwärze
    dither(c, E.x - 260, E.y - 140, 520, 280, (x, y) => {
      const P = paneAt(x, y), d = (P.rho - 1) * (90 + 90 * Math.abs(P.u) / Math.max(0.01, P.e));
      if (d < 0 || d > 8) return null;
      return clamp((d < 2.4 ? 1 : 0.62 - d * 0.05) + (wyrmHash(P.i, 871) - 0.5) * 0.44, 0, 1);
    }, bands([[0, '#1a1c48'], [0.35, '#5a5a9c'], [0.65, '#c89c94'], [0.85, '#ffdc9c'], [1, '#ffffff']], 8));
    dither(c, 0, 0, w, h, (x, y) => { const P = paneAt(x, y); if (P.rho < 1.02 || P.rho > 4.2) return null; const k = paneCrack(x, y, P); return k > 0.04 ? k : null; }, bands([[0, '#4a5ca4', 0.2], [0.4, '#7c8cd0', 0.5], [0.75, '#d8b4b0', 0.75], [1, '#ffe8cc', 0.95]], 7));
    drawEye(c, E.x, E.y, 0, 8, 1, 0);
    paneGlow = makeLayer(w, 400, (b) => dither(b, 0, 0, w, 400, (x, y) => { const P = paneAt(x, y); if (P.rho < 1.02 || P.rho > 3.2) return null; const k = Math.max(paneCrack(x, y, P), paneCrack(x - 2, y, P) * 0.5, paneCrack(x + 2, y, P) * 0.5); return k > 0.1 ? k : null; }, bands([[0, '#6a4ac0', 0.12], [0.6, '#b870b8', 0.36], [1, '#ffc890', 0.7]], 5)), null).c;
    spireBits();
  }
  // lose Himmelsscherben: kleine Vielecke mit einem Stück Sternennacht darin
  const spireBits = () => paneBits || (paneBits = Array.from({ length: 8 }, (_, n) => makeLayer(44, 44, (c) => {
    const cor = Array.from({ length: 3 + (n % 3) }, (_, i, a = 3 + (n % 3)) => { const g = (i + wyrmHash(i, n + 881) * 0.7) / a * Math.PI * 2, q = 10 + wyrmHash(n, i + 883) * 10; return [22 + Math.cos(g) * q, 22 + Math.sin(g) * q * 0.8]; });
    const inside = (x, y) => { let m = 99; cor.forEach(([ax, ay], i) => { const [bx, by] = cor[(i + 1) % cor.length], l = Math.hypot(bx - ax, by - ay); m = Math.min(m, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l); }); return m; };
    dither(c, 0, 0, 44, 44, (x, y) => { const d = inside(x, y); return d < 0 ? null : d < 2 ? 1 : 0.16 + (x + y) * 0.006 + (wyrmHash(x | 0, (y | 0) + n) > 0.97 ? 0.6 : 0); }, bands([[0, '#0a1030'], [0.4, '#2c3678'], [0.7, '#8c8cd0'], [1, '#ffe8c0']], 7));
  }).c));
  const eyeS = { x: 0, y: 8, t: 0 };
  function spireSkyFx(c, t, ox, oy) {
    const E = VOID_EYE, dt = clamp(t - eyeS.t, 0, 0.1), on = typeof g !== 'undefined' && g && g.player && g.cam;
    eyeS.t = t;
    // Es folgt dem Barbaren, träge wie etwas sehr Großes
    const to = on ? clamp((g.player.x - g.cam.x - E.x) / 420, -1.25, 1) * E.look[0] : 0, ty = E.look[1] - (on ? clamp((GROUND_Y - g.player.y) / 14, 0, 12) : 0), k = 1 - Math.exp(-dt * 2.6);
    eyeS.x += (to - eyeS.x) * k; eyeS.y += (ty - eyeS.y) * k;
    const b = t % 9.7, q = b < 0.62 ? 1 - Math.abs(b / 0.31 - 1) : 0, wide = Math.sin(t * 0.7) > 0.45 ? 2 : Math.sin(t * 0.7) < -0.5 ? 0 : 1;
    drawEye(c, ox + E.x, oy + E.y, eyeS.x, eyeS.y, wide, Math.min(4, Math.round(q * 4.6)), !!on && hasEvent(g, 'bloodmoon'));
    if (paneGlow) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.round((0.32 + 0.24 * Math.sin(t * 1.3)) * 12) / 12; c.drawImage(paneGlow, ox, oy, VIEW_W, 400); c.restore(); }
    // Scherben und Sternenstaub kreisen und stürzen hinein
    const bits = spireBits();
    for (let i = 0; i < 9; i++) {
      const z = (t * (0.012 + (i % 4) * 0.004) + i * 0.171) % 1, a = i * 2.4 + z * 1.6, rr = lerp(2.0, 0.98, z * z), s = snap(lerp(1, 0.4, z) * (22 + (i % 3) * 10));
      c.globalAlpha = Math.min(1, z * 8, (1 - z) * 6); c.drawImage(bits[i % 8], ox + snap(E.x + Math.cos(a) * E.rx * rr - s / 2), oy + snap(E.y + Math.sin(a) * E.ry * rr - s / 2), s, s);
    }
    for (let i = 0; i < 70; i++) {
      const z = (t * (0.05 + (i % 5) * 0.012) + i * 0.137) % 1, a = i * 1.31 + z * z * 3.4, rr = lerp(2.5, 0.5, z ** 1.5);
      if (rr < 0.62) continue;
      c.globalAlpha = Math.min(0.9, z * 4); box(c, ox + E.x + Math.cos(a) * E.rx * rr, oy + E.y + Math.sin(a) * E.ry * rr, i % 6 ? 2 : 4, 2, i % 3 ? '#ffd89c' : '#c8c0ff');
    }
    c.globalAlpha = 1;
  }

  /* ---- Der Turm der Seher ---- Er steht links auf seiner Klippe, die Seite zum Auge ist aufgerissen: Böden, Regale, Kerzenlicht.
     Was oben fehlt, treibt als Trümmer davon (SPIRE_BITS, in spireFarFx) */
  const SPIRE = { x: 292, foot: 346, scope: [1000, 284] };
  const SPIRE_WIN = [[-36, 270], [-10, 312], [-90, 262], [-90, 300]];      // erleuchtete Fenster, vom Turm aus
  // [x, y, Bild, Größe, Hub, Phase] auf der fernen Ebene
  const SPIRE_BITS = [[306, 196, 0, 1, 4, 0], [350, 122, 1, 1, 6, 1.3], [416, 206, 4, 0.8, 6, 0.9], [444, 142, 3, 0.8, 7, 4.4], [478, 236, 5, 0.6, 6, 2.4]];
  const SPIRE_ISLES = [[74, 208, 6, 1, 4, 0.6], [1020, 146, 7, 1, 5, 2.2], [900, 92, 8, 0.7, 4, 3.7]];
  let spirePics = null, spireGlows = null;
  const shelfK = (u, v, seed) => {      // Bücherwand: Helligkeit an (u, v), Fächer zu 15 hoch
    const row = Math.floor(v / 15), e = v - row * 15, n = Math.floor(u / 4 + wyrmHash(row, seed) * 3), own = wyrmHash(n, row * 7 + seed);
    if (e > 12.5) return 0.4;
    return own < 0.2 || e < 2 + own * 5 ? 0.04 : 0.14 + own * 0.26 + ((u / 4 + wyrmHash(row, seed) * 3) % 1 < 0.3 ? -0.1 : 0);
  };
  // schwebendes Trumm: f(u, v) in eigenen Maßen, um rot gedreht und dann zum Auge hin ausgeleuchtet
  const spireChunk = (w, h, rot, f, cols = VOID.stone, rim = 0.42) => makeLayer(w, h, (c) => {
    const ca = Math.cos(rot), sa = Math.sin(rot);
    litStone(c, 0, 0, w, h, (x, y) => { const dx = x - w / 2, dy = y - h / 2; return f(dx * ca + dy * sa, dy * ca - dx * sa, x, y); }, cols, 9999, rim);
  }).c;
  function bakeSpire() {
    if (spirePics) return spirePics;
    const jag = (a, s, k) => ((wyrmNoise(a * 0.045, s) - 0.5) * 0.9 + (wyrmNoise(a * 0.16, s + 7) - 0.5) * 0.25) * k;
    const wall = (hw, hh, seed, win) => (u, v) => {      // Mauerstück mit Bruchrand
      if (Math.abs(u) > hw + jag(v, seed, 20) - Math.abs(v) * 0.12 || Math.abs(v) > hh + jag(u, seed + 3, 20)) return null;
      const o = win ? ogive(u, v, 6, -4, 13) : -9;
      if (o > 0) return Math.abs(u) < 1.2 ? 0.05 : 0.95;
      if (o > -3) return 0.5;
      return clamp(masonry(u + 200, v + 200, 13, 8, seed, 0.46 + u / hw * 0.24), 0, 1);
    };
    const isle = (hw, hh, seed) => (u, v, x, y) => {      // Fels, oben flach, unten zerklüftet
      const q = (v + hh * 0.4) / (hh * 1.4), half = hw * Math.max(0, 1 - q) ** 0.6 * (0.8 + wyrmNoise(v * 0.1, seed) * 0.42);
      if (q < jag(u, seed, 0.16) || q > 1 || Math.abs(u) > half) return null;
      const relf = (a) => wyrmNoise(a * 0.075 + wyrmNoise(v * 0.05, seed) * 1.6, v * 0.05 + a * 0.02 + seed);
      return clamp(0.36 + (relf(u - 4) - relf(u + 4)) * 1.3 + u / hw * 0.24 - q * 0.12 + (q < 0.12 ? 0.3 : 0) + (wyrmNoise(u * 0.2, v * 0.2) - 0.5) * 0.2, 0, 1);
    };
    /* Turmscheibe von unten gesehen: vorn die Mauer, darunter schaut man in den dunklen Zylinder mit Balken und Kerzenlicht.
       dome setzt die Kuppel der Sternwarte darauf: Kupferschalen mit Messingrippen, im Spalt das alte Rohr */
    const drum = (hw, hh, seed, wins, dome) => (u, v) => {
      const s = u / hw, arc = Math.sqrt(Math.max(0, 1 - s * s)) * 11, R = hw + 3;
      if (dome && v < -hh - arc + 2) {
        const e = Math.hypot(u / R, (v + hh) / (R * 0.94));
        if (e > 1) return Math.abs(u) < 1.6 && v > -hh - R * 0.94 - 13 ? 0.8 : null;
        const wd = Math.sqrt(Math.max(0.01, 1 - ((v + hh) / (R * 0.94)) ** 2)) * R, m = Math.asin(clamp(u / wd, -1, 1)) / 0.45, rib = Math.abs(m - Math.round(m));
        if (Math.abs(m - 1) < 0.42) return rib < 0.08 ? 0.62 : 0.03;
        return clamp(rib < 0.1 ? 0.84 : 0.4 + s * 0.26 + (v + hh) * -0.002 + (wyrmNoise(u * 0.12, v * 0.12) - 0.5) * 0.24, 0, 1);
      }
      if (Math.abs(s) > 1 || v < -hh - arc + (dome ? 0 : jag(u, seed, 24) + 6)) return null;
      const low = hh - arc + jag(u, seed + 3, 16);
      if (v > low) {
        if (v > hh + arc * 0.9 + jag(u, seed + 5, 6)) return null;
        if (v - low < 3) return 0.82;
        return Math.abs(((u + v * 0.4 + 60) % 17) - 8) < 1.6 ? 0.4 : 0.07;
      }
      for (const [wx, wy] of wins) { const o = ogive(u - wx, v, 6, wy - 3, wy + 14); if (o > 0) return Math.abs(u - wx) < 1.2 ? 0.05 : 0.97; if (o > -3) return 0.52; }
      if (dome && v < -hh - arc + 9) return 0.68 + s * 0.16;
      return clamp(masonry(Math.asin(clamp(s, -1, 1)) * hw + 300, v + arc + 200, 15, 9, seed, 0.38 + s * 0.24), 0, 1);
    };
    const stair = (u, v) => {      // Stück der Wendeltreppe
      const n = Math.floor((u + 30) / 9), top = 14 - n * 5;
      if (n < 0 || n > 6) return null;
      if (v < top || v > top + 12 + jag(u, 9, 10)) return null;
      return v < top + 2.5 ? 0.76 : (u + 30) % 9 < 1.6 ? 0.08 : 0.3 + (wyrmNoise(u * 0.2, v * 0.2) - 0.5) * 0.2;
    };
    return (spirePics = [
      spireChunk(150, 96, 0.1, drum(55, 20, 21, [[-22, 0], [16, 2]])), spireChunk(180, 180, 0.27, (u, v) => drum(50, 17, 23, [[-6, -2]], true)(u, v - 26)), spireChunk(76, 60, -0.5, wall(20, 15, 25, 0)),
      spireChunk(84, 72, -0.3, stair), spireChunk(60, 60, 0.9, wall(15, 15, 29, 1)), spireChunk(70, 56, 0.35, (u, v) => (Math.abs(u) > 24 || Math.abs(v) > 16 + jag(u, 4, 10) ? null : Math.abs(u) > 21 ? 0.5 : shelfK(u + 30, v + 30, 5))),
      spireChunk(120, 100, 0.03, isle(46, 40, 31), VOID.rock), spireChunk(130, 116, -0.05, isle(52, 48, 37), VOID.rock), spireChunk(90, 80, 0.06, isle(34, 32, 41), VOID.rock),
    ]);
  }
  const spireGlow = () => spireGlows || (spireGlows = {
    warm: makeLayer(96, 96, (c) => dither(c, 0, 0, 96, 96, (x, y) => Math.hypot(x - 48, y - 48) / 48, bands([[0, '#ffd890', 0.6], [0.3, '#f0924a', 0.28], [1, '#8a3a5a', 0]], 6)), null).c,
    star: makeLayer(120, 120, (c) => dither(c, 0, 0, 120, 120, (x, y) => Math.hypot(x - 60, y - 60) / 60, bands([[0, '#fffbe0', 0.9], [0.16, '#ffd870', 0.5], [0.5, '#e08a5a', 0.16], [1, '#6a3a8a', 0]], 7)), null).c,
  });
  // Messingrohr von (ax, ay) nach (bx, by), Halbmesser ra → rb, mit Ringen an den Stellen rings (0…1)
  function brassTube(c, ax, ay, bx, by, ra, rb, rings, seed = 1) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), m = Math.max(ra, rb) + 6;
    dither(c, Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.abs(dx) + m * 2, Math.abs(dy) + m * 2, (x, y) => {
      const q = ((x - ax) * dx + (y - ay) * dy) / (l * l), v = ((y - ay) * dx - (x - ax) * dy) / l * Math.sign(dx);
      if (q < 0 || q > 1) return null;
      const ring = rings.some((p) => Math.abs(q - p) * l < 3), R = lerp(ra, rb, q) + (ring ? 3 : 0), s = v / R;
      if (Math.abs(s) > 1) return null;
      if (Math.abs(s) > 1 - 1.6 / R) return 0.05;
      return clamp((s < -0.2 && s > -0.55 ? 0.94 : 0.66 - Math.abs(s + 0.35) * 0.55) * (ring ? 1.15 : 0.86) + (wyrmNoise(q * l * 0.08, v * 0.2 + seed) - 0.5) * 0.24, 0, 1);
    }, VOID.brass);
  }
  function spireFar(c, w, h) {
    const mx = VOID_FAR, { x: tx, foot } = SPIRE;
    // ferne Zacken stechen aus einem Wolkenmeer, das unter dem Auge golden aufleuchtet
    alps(c, w, 440, [[30, 262, 1.3, 1.1], [150, 296, 0.9, 1.1], [468, 306, 1.0, 0.9], [560, 326, 0.7, 0.8], [760, 300, 1.0, 1.2], [1070, 250, 1.1, 1.0]], 63, VOID.rock, mx, [280, 380, 0.5]);
    const billow = (x, y, n) => { const v = Math.abs(wyrmNoise(x * 0.013 + n * 9, n * 3 + y) - 0.5) * 2; return (1 - v) * 24 + (1 - Math.abs(wyrmNoise(x * 0.034, n * 5 + 1) - 0.5) * 2) * 11 + wyrmNoise(x * 0.09, n) * 3; };
    for (let n = 0; n < 4; n++) {
      const top = perLine((x) => 352 + n * 24 - billow(x, 0.5, n));
      dither(c, 0, 300, w, h - 300, (x, y) => {
        const d = y - top(x);
        if (d < 0) return null;
        const near = Math.exp(-(((x - mx) / 250) ** 2)), puff = wyrmNoise(x * 0.03 + n * 4, y * 0.06) * 0.6 + wyrmNoise(x * 0.08, y * 0.13 + n) * 0.4;
        return clamp((0.3 + near * 0.42) * (0.6 + 0.46 * Math.exp(-d / 16)) + (puff - 0.5) * 0.44 + (d < 3 ? 0.03 + near * 0.05 : 0) - n * 0.03, 0, 1);
      }, VOID.cloud);
    }
    // Klippe des Turms
    const cragHalf = perLine((y) => 84 + (y - foot) * 0.75 + rough(y, 71, 26)), cragTop = perLine((x) => foot - 4 + Math.abs(x - tx + 14) * 0.1 + rough(x, 73, 9));
    rimeCrag(c, tx - 200, foot - 16, 390, h - foot + 16, (x, y) => Math.min(cragHalf(y) - Math.abs(x - tx + 14), y - cragTop(x)), 13, VOID.rock, 1, 0.92);
    // Nebenturm mit spitzem Helm, dann der Hauptturm
    litStone(c, tx - 118, 140, 60, foot - 134, (x, y) => {
      const dx = x - tx + 90, roof = (y - 158) * 0.36;
      if (y < 214) return y < 158 || Math.abs(dx) > roof ? null : clamp(0.22 + dx / 22 * 0.24 + ((y + Math.abs(dx) * 0.3) % 7 < 1.6 ? -0.12 : 0.04) + (wyrmNoise(x * 0.2, y * 0.2) - 0.5) * 0.14, 0, 1);
      if (Math.abs(dx) > (y < 222 ? 19 : 15 + (y - 222) * 0.02)) return null;
      return y < 222 ? 0.46 : clamp(masonry(x, y, 11, 8, 17, 0.27 + dx / 15 * 0.18), 0, 1);
    }, VOID.stone, 9999, 0.4);
    box(c, tx - 91, 146, 2, 14, '#b07a2c'); box(c, tx - 93, 142, 6, 6, '#ecc05c');
    const half = (y) => 57 + Math.max(0, y - 312) * 0.36, crown = perLine((x) => 238 + rough(x, 81, 34) + Math.abs(x - tx + 8) * 0.16);
    const breach = (x, y) => 1 - Math.hypot((x - tx - 34) / 30, (y - 278) / 32) + (wyrmNoise(x * 0.09, y * 0.09 + 3) - 0.5) * 0.7;
    litStone(c, tx - 76, 200, 152, foot - 192, (x, y) => {
      const dx = x - tx;
      if (y < crown(x) || y > foot + 6 || Math.abs(dx) > half(y)) return null;
      const u = dx / half(y), open = breach(x, y);
      if (open > 0.1) {      // Innenleben: Böden, Regale, Treppe
        const fl = (y - 206) % 34;
        if (fl < 4 && fl >= 0) return fl < 1.6 ? 0.84 : 0.3;
        if (dx > 46) return 0.08;
        return clamp(shelfK(dx + 80, y - 206 + 340, 9) * 1.15 + 0.03, 0, 1);
      }
      if (open > 0) return 0.7 + (wyrmNoise(x * 0.3, y * 0.3) - 0.5) * 0.4;      // Bruchkante
      if (y > 318 && y < 322) return 0.52 + u * 0.2;
      return clamp(masonry(x + 300, y, 15, 9, 19, 0.3 + u * 0.24) - (open > -0.12 ? 0.08 : 0), 0, 1);
    }, VOID.stone, 9999, 0.46);
    for (const [dx, y] of SPIRE_WIN) {
      dither(c, tx + dx - 9, y - 16, 18, 34, (X, Y) => { const o = ogive(X - tx - dx, Y, 5, y - 2, y + 14); return o > 0 ? (Math.abs(X - tx - dx) < 1.2 ? 0.05 : 1 - (Y - y + 8) * 0.012) : o > -3 ? 0.12 : null; }, bands([[0, '#07060e'], [0.3, '#1a1c30'], [0.6, '#e08a3c'], [1, '#ffe8a8']], 6));
    }
    // abgerissene Ketten und Balken am Bruch
    for (const [x, y, l] of [[tx - 24, 214, 26], [tx + 26, 210, 30]]) for (let k = 0; k < l; k += 6) { box(c, x + Math.sin(k * 0.2) * 3, y + k, 2, 4, '#4c5680'); box(c, x + 2 + Math.sin(k * 0.2) * 3, y + k, 2, 2, '#dca468'); }

    // rechts: Klippe mit der Ruine der Sternwarte und dem großen Fernrohr, das noch immer auf das Auge zeigt
    const cliff = perLine((y) => 866 + (y - 300) * 0.1 + rough(y, 91, 34)), edge = perLine((x) => 318 - Math.max(0, x - 1040) * 0.55 + rough(x, 93, 10));
    const [sx, sy] = SPIRE.scope;
    dither(c, 880, 170, 228, 160, (x, y) => {      // Gerippe der Kuppel
      const dx = x - 1010, dy = y - 322, d = Math.hypot(dx, dy * 0.92), a = Math.atan2(-dy, dx), gone = wyrmNoise(a * 3.2, 5) > 0.66;
      if (dy > 0) return null;
      if (Math.abs(d - 124) < 3 && !gone) return 0.5 + (dx < 0 ? 0.24 : -0.16);
      if (d > 124 || Math.abs(dx) < 1) return null;
      for (const m of [0.34, 0.7]) { const rib = Math.sqrt(Math.max(0, 1 - (dy * 0.92 / 124) ** 2)) * 124 * m; if (Math.abs(Math.abs(dx) - rib) < 1.7 && wyrmNoise(y * 0.05 + m * 9 + (dx > 0 ? 7 : 0), 3) > 0.34) return 0.36 + (dx < 0 ? 0.16 : -0.1); }
      return Math.abs(dy + 62) < 1.6 && wyrmNoise(x * 0.04, 8) > 0.42 ? 0.4 : null;
    }, VOID.brass);
    rimeCrag(c, 800, 236, w - 800, h - 236, (x, y) => Math.min(x - cliff(y), y - edge(x)), 17, VOID.rock, -1);
    litStone(c, sx - 30, sy, 66, 66, (x, y) => (Math.abs(x - sx - 3) > 12 + Math.max(0, y - sy - 40) * 0.5 ? null : clamp(masonry(x, y, 11, 8, 23, 0.4 - (x - sx) / 80), 0, 1)), VOID.stone, mx, 0.4);
    const L = [sx - 118, sy - 36], R = [sx + 62, sy + 19];
    brassTube(c, sx + 34, sy + 10, R[0], R[1], 8, 6, [0.5, 1], 3); brassTube(c, sx - 40, sy - 12, sx + 40, sy + 12, 16, 11, [0, 0.55, 1], 5); brassTube(c, L[0], L[1], sx - 34, sy - 10, 21, 16, [0.02, 0.5, 0.86], 7);
    dither(c, L[0] - 14, L[1] - 26, 26, 54, (x, y) => { const d = Math.hypot((x - L[0] + (y - L[1]) * -0.3) / 6, (y - L[1]) / 21); return d > 1 ? null : d; }, bands([[0, '#ffffff'], [0.4, '#ffe08a'], [0.8, '#e07838'], [1, '#3a1430']], 7));
    dither(c, sx - 16, sy - 16, 36, 36, (x, y) => { const d = Math.hypot(x - sx - 2, y - sy - 1), a = Math.atan2(y - sy - 1, x - sx - 2) * 12 / Math.PI; return d > 15 || (d > 12.5 && Math.abs(a - Math.round(a)) > 0.27) ? null : d > 11 ? 0.8 : d < 3 ? 0.95 : 0.4 - (x - sx) * 0.016; }, VOID.brass);
    bakeSpire(); spireGlow();
  }
  function spireFarFx(c, t, ox, oy, calm = 0) {
    const pics = bakeSpire(), G = spireGlow(), tick = Math.floor(t * 10) / 10, ex = VOID_EYE.x, ey = VOID_EYE.y;
    const put = ([x, y, n, s, amp, ph]) => { const p = pics[n], w = p.width * 2 * s, h = p.height * 2 * s; c.drawImage(p, ox + snap(x - w / 2), oy + snap(y - h / 2 + Math.sin(t * 0.6 + ph) * amp), snap(w), snap(h)); };
    SPIRE_ISLES.forEach(put); SPIRE_BITS.forEach(put);
    // Steinchen, Seiten und Balken im Sog zum Auge
    for (let i = 0; i < 34; i++) {
      const q = (t * (0.035 + (i % 5) * 0.008) + i * 0.0731) % 1, a = (1 - q) ** 2, b = 2 * q * (1 - q), e = q * q, x0 = ox + SPIRE.x - 10 + ((i * 37) % 70), y0 = 150 + ((i * 53) % 130);
      const x = x0 * a + (x0 + 90) * b + (ex - 130) * e, y = y0 * a + (y0 - 70 + ((i * 29) % 80)) * b + ey * e + Math.sin(t * 1.5 + i) * 3;
      c.globalAlpha = Math.min(1, q * 8, (1 - q) * 5); const s = i % 7 ? (q < 0.6 ? 4 : 2) : 6;
      box(c, x, oy + y, s, i % 3 ? s : 2, i % 4 === 0 ? '#e8d8b0' : i % 2 ? '#4c5680' : '#8c7a88');
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [i, [dx, y]] of SPIRE_WIN.entries()) { c.globalAlpha = (0.42 + 0.1 * Math.sin(tick * 5 + i * 2.3)) * (1 - calm * 0.4); c.drawImage(G.warm, ox + SPIRE.x + dx - 30, oy + y - 28, 60, 60); }
    c.globalAlpha = (0.6 + 0.14 * Math.sin(tick * 3)) * (1 - calm * 0.4); c.drawImage(G.warm, ox + SPIRE.x - 16, oy + 228, 100, 100);
    c.globalAlpha *= 0.7; c.drawImage(G.warm, ox + SPIRE.x - 36, oy + 182 + snap(Math.sin(t * 0.6) * 4), 100, 60); c.drawImage(G.warm, ox + SPIRE.x + 6, oy + 128 + snap(Math.sin(t * 0.6 + 1.3) * 6), 90, 56);      // Licht in den offenen Scheiben
    c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 1.1); c.drawImage(G.star, ox + SPIRE.scope[0] - 162, oy + SPIRE.scope[1] - 80, 88, 88);      // das Auge spiegelt sich in der Linse
    c.restore(); c.globalAlpha = 1;
  }

  /* ---- Mittelgrund: die Terrasse der Sternwarte, am Rand schon weggebrochen. Seher knien versteinert vor dem Auge, in ihren leeren
     Höhlen glimmt sein Licht. Die Himmelskugel dreht sich noch (spireMidFx) */
  const ORRERY = { x: 612, y: 344, r: 54 };
  const SPIRE_SEERS = [['pray', 330, 1.36], ['reach', 842, 1.42], ['stand', 1096, 1.4]];
  const SPIRE_CANDLES = [[262, 420], [272, 420], [1150, 420]];
  const SPIRE_BOOKS = [['#141024', '#342242', '#5c4058'], ['#0c1428', '#1e3050', '#40587c'], ['#180c12', '#44202a', '#784640'], ['#14100c', '#3e301c', '#7c6440'], ['#0a1418', '#1a383c', '#40645f']];
  const terrace = perLine((x) => {      // Oberkante der Bruchsteine je Spalte
    const n = Math.floor(x / 34 + 0.4), own = wyrmHash(n, 901);
    return 412 + (own > 0.86 ? 16 : own * 9) + rough(x, 97, 3);
  });
  // Buch, liegend (w > h) oder stehend
  function tome(c, x, y, w, h, n) { const [ink, mid, hi] = SPIRE_BOOKS[((n % 5) + 5) % 5]; x = snap(x); y = snap(y); box(c, x, y, w, h, ink); box(c, x, y, w - 2, h - 2, mid); if (w > h) { box(c, x, y, w - 2, 2, hi); box(c, x + w - 4, y + 2, 2, h - 4, '#d8c49c'); } else { box(c, x, y, 2, h - 2, hi); box(c, x, y + 4, w - 2, 2, hi); } }
  function tomes(c, x, y, count, seed) { for (let i = 0; i < count; i++) { const w = 22 + ((wyrmHash(i, seed) * 5) | 0) * 2; tome(c, x - w / 2 + (wyrmHash(i, seed + 1) - 0.5) * 8, y - (i + 1) * 6, w, 6, (seed + i * 3) | 0); } }
  function candle(c, x, y, h = 8) { box(c, x - 2, y - h, 4, h, '#b8a07c'); box(c, x - 2, y - h, 2, h, '#f0dcb0'); box(c, x - 4, y, 8, 2, '#643c16'); }
  // Regal mit Büchern, mx = Lichtseite; oben abgebrochen
  function bookcase(c, x, y, w, h, seed, mx) {
    const top = perLine((X) => y + (wyrmNoise(X * 0.05, seed) - 0.3) * 34 * clamp((X - x) / w * (x < mx ? 1.4 : -1.4) + (x < mx ? 0 : 1.4), 0, 1));
    dither(c, x, y - 20, w, h + 20, (X, Y) => { const d = Y - top(X), e = (Y - y) % 26, u = X - x; if (d < 0) return null; return u < 6 || u > w - 6 ? 0.52 + (u < 6 === x > mx ? 0.2 : -0.12) : d < 3 ? 0.7 : e < 4 && e >= 0 ? 0.56 - e * 0.07 : 0.06; }, VOID.wood);
    for (let row = 0; row * 26 < h - 10; row++) {
      const base = y + (row + 1) * 26;
      for (let X = x + 7, i = 0; X < x + w - 12; i++) {
        const own = wyrmHash(i + row * 31, seed), bw = 4 + ((own * 97 | 0) % 3) * 2, bh = 12 + ((own * 53 | 0) % 4) * 2;
        if (own > 0.2 && base - bh > top(snap(X) + 1) + 2 && base <= y + h) { if (own > 0.93) { tomes(c, X + 12, base, 2, i + seed); X += 26; continue; } tome(c, X, base - bh, bw, bh, (own * 1000) | 0); }
        X += bw + (own < 0.08 ? 10 : 0);
      }
    }
  }
  // geborstener Pfeiler mit Rippenansatz; dir = Seite, zu der die Rippe auskragt
  function spirePier(c, x, top, base, hw, dir, seed, mx, k = 1, cols = VOID.stone) {
    const crown = perLine((X) => top + rough(X, seed, 26)), cap = top + 54;
    litStone(c, x - 110, top - 40, 220, base - top + 40, (X, Y) => {
      const dx = X - x, R = 104, ex = dx - dir * (R + hw - 8), rib = Math.hypot(ex, Y - cap);      // Rippe: Viertelkreis zum fehlenden Gewölbe
      const reach = (wyrmNoise(Y * 0.1, seed + 3) - 0.5) * 14;
      if (Y < cap && dx * dir > 0 && rib > R - 8 && rib < R + 9 && dx * dir < 58 + reach) return clamp((0.42 + (rib - R) * 0.03 - (Math.abs(rib - R) < 1.4 ? 0.3 : 0) + (wyrmNoise(X * 0.1, Y * 0.1) - 0.5) * 0.2) * k, 0, 1);
      const w = Y > base - 16 ? hw + 8 : Y > base - 24 ? hw + 3 : Math.abs(Y - cap) < 7 ? hw + 7 - Math.abs(Y - cap) * 0.4 : hw;
      if (Y < crown(X) || Math.abs(dx) > w) return null;
      const u = dx / w, s = X < mx ? 1 : -1, round = 0.33 + u * s * 0.24;
      if (Math.abs(Y - cap) < 7) return clamp((round + (Math.abs(Y - cap + 5) < 2 ? 0.24 : 0)) * k, 0, 1);
      const flute = Math.abs(((u + 1) * 2.5) % 1 - 0.5) < 0.12 && Y > cap && Y < base - 24 ? -0.13 : 0;
      return clamp((masonry(X + 500, Y, 60, 24, seed, round) + flute) * k, 0, 1);
    }, cols, mx, 0.4);
  }
  /* Seher in Kapuze und Kutte, Fuß bei (ax, ay), Blick nach rechts oben. pray: kniet mit gefalteten Händen, reach: beide Arme zum Auge,
     bow: die Stirn am Boden, stand: aufrecht mit Stab */
  function seer(kind, s, lx, ly, seed) {
    const w = Math.ceil(76 * s / 2) * 2, h = Math.ceil(90 * s / 2) * 2, m = w / 2, f = h - 6;
    let eye = null;
    const cv = makeLayer(w, h, (c) => {
      const T = timber(0, 0, w, h), P = (pts, tone = 1, rg = 0.12) => T.path(pts.map(([x, y, r, z = 0]) => [m + x * s, f + y * s, Math.max(1.05, r * s), z * s]), { seed: seed + pts.length, rough: rg, tone });
      const hood = (x, y) => { P([[x - 5, y + 9, 7, 3], [x - 1, y + 1, 7.4, 3], [x - 5, y - 8, 4, 3], [x - 12, y - 13, 1.2, 3]], 1, 0.08); eye = [x + 3, y]; };
      if (kind === 'bow') {
        P([[-22, -5, 7], [-10, -12, 10.5], [4, -11, 9], [14, -7, 6]], 1, 0.16); hood(20, -8); P([[8, -8, 3.4, 8], [22, -2, 2.8, 8], [32, -2, 2, 8]]);
      } else if (kind === 'stand') {
        P([[-1, -3, 12.5], [0, -20, 10.5], [1, -40, 9], [2, -52, 6.4]], 1, 0.16); hood(6, -60);
        P([[4, -47, 3.6, 8], [13, -38, 3.2, 8], [19, -42, 2.4, 8]]); P([[20, -74, 1.3, 6], [21, 0, 1.3, 6]], 1, 0.02); P([[16, -76, 1.2, 6], [20, -82, 1.6, 6], [25, -77, 1.2, 6], [20, -73, 1.2, 6]], 1, 0.02);
      } else {
        P([[-16, -4, 7.5], [-3, -6, 10.5], [8, -4, 7]], 1, 0.16); P([[-3, -8, 10.5], [-2, -22, 9.6], [1, -34, 7.6]], 1, 0.14); hood(5, -42);
        if (kind === 'pray') { P([[3, -31, 3.8, 9], [12, -24, 3.2, 9], [17, -33, 2.4, 9]]); P([[17, -33, 2.2, 10], [18, -40, 1.4, 10]], 1, 0.02); }
        else for (const [dx, z] of [[0, 9], [-7, -3]]) { P([[2 + dx, -31, 3.8, z], [12 + dx, -40, 3.6, z], [20 + dx, -54, 2.6, z]]); P([[20 + dx, -54, 2.2, z], [24 + dx, -61, 1.1, z]], 1, 0.02); P([[20 + dx, -54, 2, z], [19 + dx, -62, 1.05, z]], 1, 0.02); }
      }
      T.paint(c, VOID.robe, { moon: [m + lx, f - 34 * s + ly], reach: 620, fill: 0.34, bark: 0.42, rim: 0.8 });
      const [ex, ey] = [m + eye[0] * s, f + eye[1] * s]; pixEllipse(c, ex, ey, 5, 6, '#04040c'); box(c, ex - 1, ey - 1, 2, 2, '#ffd870'); box(c, ex + 3, ey - 1, 2, 2, '#ffd870');
    }).c;
    return { cv, ax: m, ay: f, ex: eye[0] * s + 1, ey: eye[1] * s };
  }
  let spireRings = null, spireEyes = [];
  // Himmelskugel: drei Messingringe um einen gefangenen Stern, 24 Bilder je halbe Drehung
  const orreryPics = () => spireRings || (spireRings = Array.from({ length: 24 }, (_, f) => makeLayer(136, 136, (c) => {
    const X = 68, Y = 68, z0 = [];
    [[54, 0.35, 0, 4], [45, -0.8, Math.PI * f / 24 + 0.9, 4], [35, 0.9, -Math.PI * f / 24 - 0.5, 3]].forEach(([R, tilt, yaw, wd], n) => {
      const N = R * 5;
      for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, px = Math.cos(a) * R, py = Math.sin(a) * R, x = n ? px * Math.cos(yaw) : px, z = n ? px * Math.sin(yaw) : py * 0.34, y = n ? py : py * 0.94;
        const sx = x * Math.cos(tilt) - y * Math.sin(tilt), sy = x * Math.sin(tilt) + y * Math.cos(tilt);
        z0.push([z, X + sx, Y + sy, wd, clamp(0.5 + z / R * 0.3 + (sx - sy) / R * 0.2 + (i % 12 < 2 ? 0.16 : 0), 0.1, 1)]);
      }
    });
    z0.sort((a, b) => a[0] - b[0]);
    const pal = ['#180e0c', '#3a2416', '#54381c', '#6e4c24', '#967034', '#c8a058'];
    let star = false;
    for (const [z, x, y, wd, k] of z0) { if (z > 0 && !star) { star = true; disc(c, X, Y, 9, [[0, '#ffd070'], [0.4, '#f0943c'], [0.8, '#b84a1a'], [1, '#6a1c28']]); } box(c, x - wd / 2, y - wd / 2, wd, wd, pal[Math.min(5, (k * 6) | 0)]); }
  }).c));
  function spireMid(c, w, h) {
    const mx = VOID_MID;
    // Rahmen: Pfeiler des geborstenen Saals und Bücherwände an den Enden
    spirePier(c, 226, 236, 420, 15, -1, 107, mx, 0.8); spirePier(c, 1172, 250, 420, 15, 1, 109, mx, 0.8);
    bookcase(c, 96, 268, 112, 150, 111, mx); bookcase(c, 1198, 284, 104, 134, 113, mx);
    spirePier(c, 58, 96, 424, 27, 1, 103, mx); spirePier(c, 1338, 80, 424, 27, -1, 105, mx);
    // Terrasse: Bruchsteine, dazwischen fehlt schon manches Stück
    dither(c, 0, 398, w, h - 398, (x, y) => {
      const top = terrace(x), d = y - top, n = x / 34 + 0.4, e = (n - Math.floor(n)) * 34, own = wyrmHash(Math.floor(n), 903), near = Math.exp(-(((x - mx) / 330) ** 2));
      if (d < 0) return null;
      if (d < 3) return 0.6 + near * 0.3 + (own - 0.5) * 0.14;
      if (d < 26 && (e < 2.4 || e > 32.6)) return 0.05;
      return clamp(0.27 + near * 0.1 + (own - 0.5) * 0.16 - d * 0.004 + (wyrmNoise(x * 0.07, y * 0.12) - 0.5) * 0.24, 0.03, 1);
    }, VOID.stone);
    const at = (x) => terrace(snap(x) + 1) + 3;
    // Himmelskugel: Sockel und Gabel, die Ringe zeichnet spireMidFx
    const { x: ox, y: oy, r: or } = ORRERY;
    brassTube(c, ox - 1, at(ox) + 6, ox + 1, oy + or - 6, 6, 4, [0.3, 0.9], 3);
    dither(c, ox - 34, at(ox) - 8, 68, 16, (x, y) => { const d = Math.abs(x - ox), q = (y - at(ox) + 8) / 16; return d > 20 + q * 14 ? null : clamp(0.62 - q * 0.5 - (x < ox ? 0.14 : 0) + (q < 0.16 ? 0.3 : 0), 0, 1); }, VOID.brass);
    dither(c, ox - or - 12, oy - 4, or * 2 + 24, or + 16, (x, y) => { const d = Math.hypot(x - ox, y - oy) - or - 6; return Math.abs(d) > 3 || y < oy + 6 ? null : 0.55 + (x - ox) / or * 0.25 - d * 0.07; }, VOID.brass);
    for (const [x, n, s] of [[238, 5, 3], [1172, 4, 27]]) tomes(c, x, at(x) + 3, n, s);      // nur am Rand: die Mitte bleibt frei für die Kämpfer
    // Seher
    spireEyes = [];
    for (const [i, [kind, x, s]] of SPIRE_SEERS.entries()) {
      const flip = x > mx, S = seer(kind, s, Math.abs(mx - x), VOID_EYE.y - at(x) + 48, 907 + i * 5), y = at(x) + 7;
      setFrozen(c, S, x, y, flip); spireEyes.push([x + (flip ? -S.ex : S.ex), y + S.ey]);
    }
    for (const [x, y] of SPIRE_CANDLES) candle(c, x, Math.min(y, at(x)) + 0, 8);
    orreryPics();
  }
  function spireMidFx(c, t, ox, oy) {
    const G = spireGlow(), { x, y } = ORRERY, pics = orreryPics(), tick = Math.floor(t * 10) / 10, fight = typeof g !== 'undefined' && g && g.boss && !g.boss.dead;
    c.drawImage(pics[Math.floor(t * 5) % 24], ox + x - 68, oy + y - 68, 136, 136);
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = (fight ? 0.14 : 0.3) + 0.08 * Math.sin(t * 2.1); c.drawImage(G.warm, ox + x - 54, oy + y - 54, 108, 108);
    for (const [i, [cx, cy]] of SPIRE_CANDLES.entries()) { c.globalAlpha = 0.5 + 0.12 * Math.sin(tick * 7 + i * 2); c.drawImage(G.warm, ox + cx - 26, oy + Math.min(cy, terrace(snap(cx) + 1) + 3) - 38, 52, 52); }
    c.restore(); c.globalAlpha = 1;
    for (const [i, [cx, cy]] of SPIRE_CANDLES.entries()) { const Y = Math.min(cy, terrace(snap(cx) + 1) + 3) - 8, f = Math.floor(t * 9 + i * 3) % 3; box(c, ox + cx - 2, oy + Y - 6, 4, 6, '#ff9a30'); box(c, ox + cx - (f ? 0 : 2), oy + Y - 8 - f, 2, 6, '#ffe890'); }
    // die Blicke der Seher flackern mit dem Auge
    for (const [i, [ex, ey]] of spireEyes.entries()) if (Math.sin(t * 1.3 + i * 1.9) > 0.1) { box(c, ox + ex - 1, oy + ey - 1, 2, 2, '#fffbe0'); }
    // Buchseiten lösen sich vom Boden und flattern hinauf
    for (let i = 0; i < 12; i += fight ? 3 : 1) {      // im Bosskampf weniger, damit seine Geschosse lesbar bleiben
      const q = (t * (0.045 + (i % 4) * 0.012) + i * 0.0833) % 1, x0 = 90 + ((i * 463) % 1230), sx = ox + lerp(x0, VOID_EYE.x - ox, q * q * 0.7) + Math.sin(t * 1.4 + i * 2) * 14, sy = oy + lerp(414, 214, q ** 1.4) + Math.sin(t * 2.2 + i) * 5;
      if (sx < -10 || sx > VIEW_W + 10) continue;
      const turn = Math.abs(Math.sin(t * 3.2 + i * 1.7)), pw = Math.max(2, snap((9 - q * 5) * turn) + 2);
      c.globalAlpha = Math.min(1, q * 9, (1 - q) * 4); box(c, sx, sy, pw, q > 0.6 ? 4 : 6, turn > 0.5 ? '#ecdcb4' : '#9c8a84'); if (pw > 6 && q < 0.6) box(c, sx + 2, sy + 2, pw - 4, 2, '#7a6458');
    }
    c.globalAlpha = 1;
  }

  /* ---- Boden: polierter Stein mit eingelegten Sternkarten aus Messing. Durch die Sprünge schimmert die Leere ---- */
  const CHART = [[150, 40], [560, 34], [985, 42], [1400, 34], [1790, 40]];
  const SPIRE_ROWS = [3, 15, 33, 57, 90];
  const starSlab = (x, y) => { let r = 0; while (r < 3 && y >= SPIRE_ROWS[r + 1]) r++; const s = x / 104 + (r & 1) * 0.5 + wyrmHash(r, 921) * 0.2, n = Math.floor(s); return { r, ex: (s - n) * 104, ey: y - SPIRE_ROWS[r], own: wyrmHash(n, 923 + r) }; };
  const voidGap = (x, y) => { const m = wyrmNoise(x * 0.007 + 3, 0.5) * 0.7 + wyrmNoise(x * 0.02, y * 0.03 + 8) * 0.3; return m < 0.55 ? 9 : Math.abs(wyrmNoise(x * 0.022 + wyrmNoise(x * 0.09, y * 0.12) * 0.35, y * 0.035 + 12) - 0.5) / Math.min(1, (m - 0.55) * 9); };      // < 0,03: Spalt
  function chartK(x, y) {      // eingelegtes Messing, 0 = keins
    for (const [n, [cx, cy]] of CHART.entries()) {
      const dx = x - cx, dy = (y - cy) * 4.4; if (Math.abs(dx) > 176) continue;
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + n, flat = Math.abs(dy) / Math.max(1, d) * 2.6;
      if (Math.abs(d - 166) < 3 + flat || Math.abs(d - 138) < 1.6 + flat) return 0.62 + wyrmHash(x >> 2, n) * 0.2;
      if (d > 143 && d < 163 && Math.abs(((a / Math.PI * 6) % 1 + 1) % 1 - 0.5) < 0.04) return 0.56;
      if (d < 137) for (let k = 0; k < 5; k++) {      // Fünfstern der Seher
        const a0 = k * Math.PI * 0.8 + n * 0.5, a1 = a0 + Math.PI * 0.8, ax = Math.cos(a0) * 137, ay = Math.sin(a0) * 137, bx = Math.cos(a1) * 137 - ax, by = Math.sin(a1) * 137 - ay;
        if (Math.abs((dx - ax) * by - (dy - ay) * bx) / Math.hypot(bx, by) < 1.8 + Math.abs(bx) / Math.hypot(bx, by) * 2.8) return 0.54;
      }
      if (d < 24) return d < 8 ? 0.95 : d > 19 ? 0.7 : 0;
    }
    return 0;
  }
  function spireWet(c, w, h) { dither(c, 0, 0, w, h, (x, y) => { if (y < 5) return null; const s = starSlab(x, y); return s.own > 0.26 && s.ex > 3 && s.ey > 1.6 && voidGap(x, y) > 0.05 && !chartK(x, y) && wyrmNoise(x * 0.03, y * 0.09 + 4) > 0.3 ? 0 : null; }, [[255, 255, 255, 1], [255, 255, 255, 1]]); }
  function spireGround(c, w, h) {
    const r = mulberry32(833), fade = (y) => 1 - 0.62 * (y / h) ** 0.9;
    dither(c, 0, 0, w, h, (x, y) => {
      if (y < 3) return 0.92;
      const s = starSlab(x, y);
      if (s.ex < 2.4 || s.ey < 1.6) return 0.05;
      return clamp((0.42 + (s.own - 0.5) * 0.2 + (s.ex < 6 || s.ey < 3.4 ? 0.14 : 0) + (wyrmNoise(x * 0.012 + y * 0.05, y * 0.2) - 0.5) * 0.24 + (Math.abs(wyrmNoise(x * 0.03 + y * 0.04, y * 0.09 + 21) - 0.5) < 0.014 ? 0.14 : 0)) * fade(y), 0, 1);
    }, VOID.stone);
    dither(c, 0, 0, w, h, (x, y) => { const k = y > 5 ? chartK(x, y) : 0; return k ? clamp((k + (wyrmNoise(x * 0.05, y * 0.2) - 0.5) * 0.5) * (0.45 + 0.6 * fade(y)), 0.12, 1) : null; }, VOID.brass);
    // Spalte: heller Bruchrand, darin Nacht mit Sternen
    dither(c, 0, 0, w, h, (x, y) => { const d = voidGap(x, y); if (y < 6 || d > 0.05) return null; if (d > 0.036) return voidGap(x, y - 2) < d ? 0.6 : 0.95; return wyrmHash(x >> 1, y >> 1) > 0.95 ? 0.8 : 0.1 + (0.036 - d) * -2 + y * 0.002; }, bands([[0, '#05030f'], [0.2, '#1c1048'], [0.5, '#5a3cb0'], [0.8, '#c4a4f0'], [1, '#ffe2b8']], 8));
    // Seiten, Bücher, Linsen, Zirkel, Gebein
    for (let i = 0; i < 26; i++) {
      const x = (i + 0.15 + r() * 0.7) * w / 26, y = 10 + r() * 38, q = 1 + y * 0.012;
      if (voidGap(x, y) < 0.08) continue;
      switch (i % 6) {
        case 0: tome(c, x, y, 20, 6, i); tome(c, x + 4, y - 6, 16, 6, i + 2); break;
        case 1: case 3: for (const [dx, dy, wd] of [[0, 0, 12], [15, 5, 10], [-11, 7, 8]]) { box(c, x + dx * q, y + dy, wd, 4, '#9c8c84'); box(c, x + dx * q, y + dy, wd - 2, 2, '#e4d4b0'); } break;
        case 2: pixEllipse(c, x, y, 9, 5, '#28150c'); pixEllipse(c, x, y, 8, 4, '#ecc05c'); pixEllipse(c, x, y, 6, 3, '#3a4c8c'); box(c, x - 3, y - 2, 4, 2, '#d8e4ff'); break;
        case 4: litLine(c, [[x - 9, y + 5], [x, y - 7], [x + 11, y + 3]], 2, ['#090406', '#8a5a20', '#fff0b0']); break;
        default: skull(c, x, y, '#6c6a88', '#e4c8a8');
      }
    }
  }

  /* Vordergrund: Trümmer der Sternwarte im Gegenlicht; alles bleibt unter den Füßen (FRONT_TOP) */
  function spireFront(c) {
    const r = mulberry32(847), base = VIEW_H + 6, N = 10, top0 = FRONT_TOP + 4, dim = (cols, k = 0.55) => cols.map(([a, b, d, e]) => [a * k, b * k, d * k, e]), BR = dim(VOID.brass, 0.6), ST = dim(VOID.stone, 0.62), CR = dim(VOID.crystal, 0.62);
    for (let i = 0; i < N; i++) {
      const x = 20 + i * (FRONT_SPAN / N) + r() * 70, fx = x + 104;
      switch (i % 5) {
        case 0:      // Zahnrad der Himmelskugel
          dither(c, fx - 52, top0, 104, base - top0, (X, Y) => {
            const dx = X - fx, dy = Y - VIEW_H - 4, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), tooth = ((a / Math.PI * 9) % 1 + 1) % 1 < 0.5 ? 6 : 0;
            if (d > 44 + tooth || d < 9) return null;
            if (d < 31 && d > 15 && Math.abs(((a / Math.PI * 2.5) % 1 + 1) % 1 - 0.5) > 0.12) return null;
            return clamp(0.5 - dy / 90 + dx / 160 + (d > 41 + tooth ? 0.24 : 0) + (wyrmNoise(X * 0.1, Y * 0.1) - 0.5) * 0.3 - 0.34, 0, 1);
          }, BR); break;
        case 1:      // Bücher mit Kerze
          for (let k = 0; k < 7; k++) { const [ink, mid, hi] = SPIRE_BOOKS[(k * 2 + i) % 5], wd = 46 + ((k * 7) % 4) * 6, by = base - (k + 1) * 9, bx = snap(fx - wd / 2 + ((k * 5) % 7) - 3); box(c, bx, by, wd, 9, '#030308'); box(c, bx + 2, by + 2, wd - 4, 6, ink); box(c, bx + 2, by, wd - 6, 2, k > 3 ? mid : ink); if (k === 6) box(c, bx + 6, by, wd - 16, 2, hi); }
          break;
        case 2:      // Kristalle
          for (const [dx, hh, wd, l] of [[-30, 48, 9, -0.2], [-10, 74, 12, 0.03], [14, 58, 10, 0.18], [34, 36, 8, 0.36]]) dither(c, fx + dx - 34, base - hh, 68, hh, (X, Y) => { const q = (Y - base + hh) / hh, u = (X - fx - dx - (1 - q) * hh * l) / (wd * Math.min(1, q * 3.2)); return Math.abs(u) > 1 ? null : clamp(u < -0.15 ? 0.2 : u < 0.4 ? 0.62 - q * 0.36 : 0.36 - q * 0.2, 0, 1); }, CR);
          break;
        case 3: hoardSkull(c, fx + 34, VIEW_H - 24, -1, ['#030308', '#3a3850', '#a08078']); hoardSkull(c, fx + 66, VIEW_H - 16, 1, ['#030308', '#2c2c46', '#7c6a78']);      // Schädel, geborstenes Rohr
          brassTubeDim(c, fx - 50, VIEW_H + 2, fx + 14, top0 + 24, 13, 17, [0.4, 0.96], BR); break;
        default:      // Säulentrommel
          dither(c, fx - 44, top0 + 10, 90, base - top0, (X, Y) => { const u = (X - fx) / 40, v = Y - top0 - 22 - u * 6; if (Math.abs(u) > 1 || v < -8 * Math.sqrt(1 - u * u)) return null; if (v < 8 * Math.sqrt(1 - u * u)) return 0.72 + (wyrmNoise(X * 0.1, Y * 0.2) - 0.5) * 0.3; return clamp(0.3 + u * 0.12 - v * 0.004 - (Math.abs(((u + 1) * 4) % 1 - 0.5) < 0.12 ? 0.18 : 0), 0, 1); }, ST);
      }
      for (const [dx, hw, hh, s] of [[4, 112 + r() * 26, 28 + r() * 10, 0], [164, 88, 22, 3]]) {      // Schutt davor, in Blöcken
        const cx = x + dx, top = perLine((X) => Math.max(top0, base - hh * Math.max(0, Math.cos((X - cx) / hw * Math.PI / 2)) - Math.floor(wyrmNoise(Math.floor(X / 13) * 0.7, i * 7 + s) * 4) * 4 + 10));
        dither(c, cx - hw, VIEW_H - 74, hw * 2, 80, (X, Y) => { const d = Y - top(X); return d < 0 ? null : clamp((d < 3 ? 0.62 : 0.22 - d * 0.006) + (X % 13 < 1.6 ? -0.1 : 0) + (wyrmHash(Math.floor(X / 13), i) - 0.5) * 0.16 + (wyrmNoise(X * 0.08, Y * 0.14) - 0.5) * 0.18, 0, 1); }, ST);
      }
    }
  }
  function brassTubeDim(c, ax, ay, bx, by, ra, rb, rings, cols) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), m = Math.max(ra, rb) + 6;
    dither(c, Math.min(ax, bx) - m, Math.max(FRONT_TOP, Math.min(ay, by) - m), Math.abs(dx) + m * 2, Math.abs(dy) + m * 2, (x, y) => {
      const q = ((x - ax) * dx + (y - ay) * dy) / (l * l), v = ((y - ay) * dx - (x - ax) * dy) / l, ring = rings.some((p) => Math.abs(q - p) * l < 3), s = v / (lerp(ra, rb, q) + (ring ? 3 : 0));
      return q < 0 || q > 1 || Math.abs(s) > 1 ? null : clamp((s < -0.2 && s > -0.55 ? 0.9 : 0.55 - Math.abs(s + 0.35) * 0.5) * (ring ? 1.2 : 0.85), 0, 1);
    }, cols);
  }

  /* Kristallleuchte: Messingständer mit drei Krallen, darüber schwebt ein Splitter, den Ringe halten. Gebacken (lightPic), Splitter und Funken
     zeichnet spireLight. Zwei Fassungen: gewundene Schlange oder Bücherstapel am Fuß. Fuß = (38, 168) */
  let spireLamps = null;
  const spireLightPic = (i) => (spireLamps || (spireLamps = [0, 1].map((n) => bowlPic(makeLayer(76, 172, (c) => {
    const X = 38, Y = 168, B = ['#090406', '#8a5a20', '#f4d080'];
    for (const s of [-1, 1]) { litLine(c, [[X, Y - 30], [X + s * 12, Y - 20], [X + s * 17, Y - 4], [X + s * 23, Y - 1]], 4, B); pixEllipse(c, X + s * 22, Y - 3, 4, 3, '#643c16'); }
    brassTube(c, X - 0.5, Y, X + 0.5, Y - 100, 5, 3.4, [0.05, 0.3, 0.62, 0.94], 11 + n);
    dither(c, X - 9, Y - 74, 18, 18, (x, y) => { const d = Math.hypot(x - X, (y - Y + 65) * 1.1); return d > 8.5 ? null : d > 7.4 ? 0.06 : clamp(0.8 - Math.hypot(x - X + 3, y - Y + 68) * 0.07, 0, 1); }, VOID.brass);
    if (n) for (let k = 0; k <= 60; k++) { const a = k * 0.34, y = Y - 24 - k * 0.62; if (Math.sin(a) > -0.1) { box(c, X + Math.cos(a) * 7 - 2, y - 1, 6, 5, '#1c0e20'); box(c, X + Math.cos(a) * 7 - 2, y - 1, 5, 3, k % 3 ? '#6a5cb0' : '#b8a4f0'); } }
    else tomes(c, X + 15, Y + 1, 3, 31), tomes(c, X - 17, Y + 1, 2, 35);
    // Kelch mit drei Krallen
    dither(c, X - 15, Y - 112, 30, 14, (x, y) => { const v = (y - Y + 112) / 14, hw = 14 - v * v * 10; return Math.abs(x - X) > hw ? null : v < 0.18 ? 0.92 : clamp(0.6 - (x - X) / 40 - v * 0.24, 0, 1); }, VOID.brass);
    for (const s of [-1, 1]) litLine(c, [[X + s * 12, Y - 110], [X + s * 19, Y - 124], [X + s * 17, Y - 140], [X + s * 10, Y - 149]], 3, B);
  }), 19, 84))))[i % 2];
  function spireLight(c, i, t) {
    const y = -132 + Math.round(Math.sin(t * 1.8 + i * 1.7) * 2) * 2, tri = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([a, b], k) => (k ? c.lineTo(a, y + b) : c.moveTo(a, y + b))); c.closePath(); c.fill(); };
    tri('#2c1a6a', [[0, -24], [10, -5], [6, 13], [0, 22], [-6, 13], [-10, -5]]); tri('#7a5ce0', [[0, -24], [-10, -5], [-6, 13], [0, 22], [1, -2]]); tri('#c4b0ff', [[0, -24], [-10, -5], [0, 0]]); tri('#a48cf4', [[0, -24], [10, -5], [0, 0]]);
    c.fillStyle = '#ffffff'; c.fillRect(-4, y - 12, 2, 8); c.fillRect(-2, y - 16, 2, 4); c.fillRect(-2, y + 4, 2, 4);
    for (let k = 0; k < 3; k++) { const a = t * 1.5 + k * 2.09 + i, q = Math.sin(a); if (q > -0.25) { c.fillStyle = k ? '#d8c8ff' : '#ffe2a0'; c.fillRect(snap(Math.cos(a) * 15), y + snap(q * 4) + (k - 1) * 9, 4, 4); } }
  }

  /* Runenspiegel (Arena-Objekt, gezeichnet in js/render.js): Steinrahmen mit Runen und Schlangenkrone, schräg gesehen. Das Glas zeigt nach
     o.face, darin blickt das Auge; der Rücken ist blanker Stein. cracked = nach dem ersten Hieb */
  let runeMirrors = null;
  const runeMirrorPics = () => runeMirrors || (runeMirrors = [0, 1].map((cracked) => bowlPic(makeLayer(64, 120, (c) => {
    const X = 32, Y = 116, cy = Y - 56, gx = X + 5;
    dither(c, X - 22, Y - 12, 44, 14, (x, y) => { const v = y - Y + 12, hw = v < 5 ? 15 : 20; return Math.abs(x - X) > hw ? null : v < 2 || (v > 5 && v < 7) ? 0.8 : 0.36 + (x - X) * 0.006; }, VOID.stone);
    dither(c, X - 20, Y - 108, 42, 98, (x, y) => {      // Rahmen: hinten dick, vorn schmal
      const v = (y - cy) / 48, e = Math.hypot((x - X) / 18, v), g0 = Math.hypot((x - gx) / 11.5, (y - cy) / 41);
      if (e > 1 && !(y > cy + 30 && Math.abs(x - X) < 8)) return null;
      if (g0 < 1) return null;
      if (g0 < 1.16) return 0.9;
      const a = Math.atan2(v, (x - X) / 15), n = (a / Math.PI * 11 + 22) % 1;
      return clamp(0.62 + (x - X) * 0.008 - v * 0.1 - (n < 0.12 ? 0.24 : 0) + (wyrmNoise(x * 0.16, y * 0.16) - 0.5) * 0.24, 0, 1);
    }, VOID.stone);
    dither(c, gx - 12, cy - 42, 24, 84, (x, y) => {
      const u = (x - gx) / 11.5, v = (y - cy) / 41, e = Math.hypot(u, v);
      if (e >= 1) return null;
      if (cracked && (Math.abs(wyrmNoise(x * 0.12, y * 0.05 + 3) - 0.5) < 0.05 || Math.abs((x - gx) * 0.9 + (y - cy) * 0.34 + 3) < 1.1)) return 0.04;
      return clamp(0.7 + ((u * 7 + v * 16 + 40) % 9 < 2.4 ? 0.3 : 0) - Math.abs(v) * 0.2 - (e > 0.86 ? 0.24 : 0), 0, 1);
    }, VOID.crystal);
    pixEllipse(c, gx, cy - 8, 9, 6, '#2c1a6a'); pixEllipse(c, gx, cy - 8, 7, 4, '#ffe8c8'); pixEllipse(c, gx, cy - 8, 3, 4, '#f08020'); box(c, gx - 1, cy - 11, 2, 6, '#1a0820');
    for (const s of [-1, 1]) litLine(c, [[X, Y - 104], [X + s * 8, Y - 111], [X + s * 13, Y - 105]], 3, ['#090406', '#8a5a20', '#f4d080']);
    disc(c, X, Y - 106, 4, [[0, '#ffffff'], [0.5, '#a48cf4'], [1, '#2c1a6a']]);
  }), 16, 58)));
  function runeMirror(c, o, G, t) {
    const x = snap(o.x), p = runeMirrorPics()[o.hits > 0 ? 1 : 0], k = o.turn > 0 ? Math.max(0.12, Math.abs(1 - o.turn / 0.25 * 2)) : 1, dir = o.turn > 0.125 ? -o.face : o.face, w = Math.max(6, snap(p.cv.width * 2 * k));
    c.save(); c.translate(x, 0); c.scale(dir, 1); c.drawImage(p.cv, -snap(w / 2), G - p.ay * 2, w, p.cv.height * 2);
    if (k > 0.9) {
      for (let i = 0; i < 5; i++) { const a = 2.2 + i * 0.46, on = Math.floor(t * 3 + i) % 5; box(c, snap(Math.cos(a) * 14) - 1, G - 56 + snap(Math.sin(a) * 38), 4, 4, on ? '#7a5ad8' : '#f0e0ff'); }
      if (o.flash > 0) pixEllipse(c, 5, G - 56, 11, 40, '#ffffff');
    }
    c.restore();
  }
  const SPIRE_WARM = [bakeEye, spireBits, bakeSpire, orreryPics, () => (spireLightPic(0), runeMirrorPics(), spireGlow())];
  let spireWarmN = 0;
  const spireWarm = () => { if (spireWarmN < SPIRE_WARM.length) SPIRE_WARM[spireWarmN++](); return spireWarmN < SPIRE_WARM.length; };


  // Glutschale auf einem Obeliskstumpf: rotes Feuer
  function desertLight(c, i, t) {
    c.fillStyle = '#1a0c08'; c.fillRect(-12, -100, 24, 100);
    c.fillStyle = '#3a1c10'; c.fillRect(-12, -100, 4, 100);
    c.fillStyle = '#5a2a16'; c.fillRect(-4, -70, 8, 8);
    c.fillStyle = '#2a1a12'; c.fillRect(-16, -112, 32, 12);
    c.fillStyle = '#6a4a2a'; c.fillRect(-16, -112, 32, 2);
    const f = Math.round(flick(t, i) * 6) / 6, sway = Math.round(Math.sin(Math.floor(t * 8) + i) * 2);
    flame(c, 0, -111, 11, 22 * f, sway, '#8a1a0a');
    flame(c, 0, -111, 7, 15 * f, sway * 0.8, '#ff5a2a');
    flame(c, 0, -111, 3, 8 * f, sway * 0.5, '#ffb07a');
  }

  return {
    shore: { sky: shoreSky, skyFx: shoreSkyFx, far: shoreFar, farFx: shoreFarFx, mid: shoreMid, midFx: shoreMidFx, ground: shoreGround, groundWet: shoreWet, front: shoreFront, light: shoreLight, lightPic: beaconPic, pool: tidePool, wreck: wreckEdge, moon: REEF.moon, warm: shoreWarm, bossVeil: ['#050a14', 0.42] },
    pass: { sky: passSky, skyFx: passSkyFx, far: passFar, farFx: passFarFx, mid: passMid, midFx: passMidFx, ground: passGround, groundWet: passWet, front: passFront, light: passLight, lightPic: passLightPic, sheet: iceSheet, warm: passWarm, moon: SPAN.moon, bossVeil: ['#0a1226', 0.42] },
    lair: { sky: lairSky, far: lairFar, farFx: lairFarFx, mid: lairMid, midFx: lairMidFx, ground: lairGround, front: lairFront, light: lairLight, lightPic: lairLightPic, warm: () => wyrm.warm() || (lairBowls || bakeBowls(), false), bossVeil: ['#1c1009', 0.62] },
    spire: { sky: spireSky, skyFx: spireSkyFx, far: spireFar, farFx: spireFarFx, mid: spireMid, midFx: spireMidFx, ground: spireGround, groundWet: spireWet, front: spireFront, light: spireLight, lightPic: spireLightPic, mirror: runeMirror, moon: [VOID_EYE.x, VOID_EYE.y, 66], moonRed: true, warm: spireWarm, bossVeil: ['#070918', 0.45] },
    desert: { sky: desertSky, far: desertFar, farFx: desertFarFx, mid: desertMid, midFx: desertMidFx, ground: desertGround, front: desertFront, light: desertLight, moon: [300, 190, 44], warm: titanWarm },
    field: { sky: fieldSky, skyFx: fieldSkyFx, far: fieldFar, farFx: fieldFarFx, mid: fieldMid, midFx: fieldMidFx, ground: fieldGround, groundWet: fieldWet, front: fieldFront, light: fieldLight, lightPic: warFirePic, engine: siegeEngine, flame: pixFlame, moon: WARFIELD.sun, warm: fieldWarm, bossVeil: ['#120806', 0.42] },
    ruins: { sky: bakeSky, skyFx: ruinsSkyFx, far: bakeMountains, farFx: ruinsFarFx, mid: bakeRuins, midFx: ruinsMidFx, ground: bakeGround, groundWet: ruinsWet, front: bakeBranches, light: drawTorch, moon: CATH.moon, moonRed: true, warm: ruinsWarm, bossVeil: ['#12060c', 0.42] },
    forest: { sky: forestSky, skyFx: forestSkyFx, far: forestFar, farFx: forestFarFx, mid: forestMid, midFx: forestMidFx, ground: forestGround, groundWet: forestWet, front: forestFront, light: forestLight, lightPic: forestLightPic, hedge: thornHedge, warm: () => (thornHedge(0), forestLightPic(0), false), moon: GALLOWS.moon, bossVeil: ['#081210', 0.4] },
    swamp: { sky: swampSky, far: swampFar, farFx: swampFarFx, mid: swampMid, midFx: swampMidFx, ground: swampGround, groundWet: swampWet, front: swampFront, lightDirect: swampLightDirect, lightPos: wispPos, mire: mirePit, warm: swampWarm, moon: SUNK.moon, bossVeil: ['#071210', 0.45] },
    cave: { sky: caveSky, far: caveFar, farFx: caveFarFx, mid: caveMid, midFx: caveMidFx, ground: caveGround, groundWet: caveWet, front: caveFront, light: caveLight, lightPic: caveLightPic, keg: kegPic, warm: () => bakeWheels() || (caveLightPic(0), kegPic(), false), bossVeil: ['#08080f', 0.42] },
    graveyard: { sky: graveyardSky, skyFx: graveyardSkyFx, far: graveyardFar, farFx: graveyardFarFx, mid: graveyardMid, midFx: graveyardMidFx, ground: graveyardGround, front: graveyardFront, groundWet: graveWet, light: graveyardLight, lightPic: graveLampPic, bell: tollBell, crypt: cryptPic, moon: BELFRY.moon, warm: graveWarm, bossVeil: ['#080b18', 0.42] },
    blight: { sky: blightSky, far: blightFar, farFx: blightFarFx, mid: blightMid, midFx: blightMidFx, ground: blightGround, groundWet: blightWet, front: blightFront, light: blightLight, lightPic: pestLampPic, pyre: pestPyre, moon: KIRK.moon, warm: blightWarm, bossVeil: ['#0c0e06', 0.42] },
    // Pinsel für die Bilder des Vorspanns (js/storyart.js), kein Abschnitt
    kit: { hash: wyrmHash, noise: wyrmNoise, perLine, join: wyrmJoin, ball: ballAt, cap: capAt, axes: reliefAxes, masonry, ogive, litStone, stars, timber, crag, chain: hellChain, sag: sagLine,
      litLine, poly: hoardPoly, skull, fir: mistFir, reeds, gems: gemCluster, silk: silkWeb, cage, pixFlame, flyers, heart: heartReady, heartBox: HBOX, HELL, MINE },
    hell: { sky: hellSky, skyFx: hellSkyFx, far: hellFar, farFx: hellFarFx, mid: hellMid, midFx: hellMidFx, ground: hellGround, groundWet: hellWet, groundGlow: hellGroundGlow, front: hellFront, frontDense: hellDense, light: hellLight, lightPic: hellLightPic, fissure: hellFissure, moon: [HSUN.x, HSUN.y, HSUN.r], moonRed: true, warm: hellWarm, bossVeil: ['#0a0509', 0.58] },
  };
}
