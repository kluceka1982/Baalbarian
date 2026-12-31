'use strict';

/* =========================================================
   Titelbild des Hauptmenüs: das Tor des Gemäuers.
   Zwei gefesselte Steinriesen tragen den Sturz, auf dem das Logo
   sitzt; als Schlussstein blickt Baals steinernes Haupt herab.
   Im dunklen Schlund liegen die Kacheln, tief unten pocht Glut.
   Auf den Stufen davor stehen die vier Barbaren.
   Ebenen in Einheiten des 960×540-Spielraums (halb so groß
   gebacken, 15-Bit-Farben) – wie js/backdrops.js. Die Pinsel
   kommen aus js/render.js (P) und js/backdrops.js (K), Baals Haupt
   aus js/storyart.js (S). layers = von hinten nach vorn: art malt
   die Ebene, fx belebt sie; zusammengesetzt wird in drawTitleScene
   (js/render.js). Dazu die Rahmen der Kacheln (frame); das Logo
   auf dem Sturz kommt aus js/logo.js.
   ========================================================= */

function makeTitleArt(P, K, S) {
  const { snap, box, dither, bands, makeLayer, makeGlow, glow, stepA, flick } = P;
  const { hash, noise, perLine, masonry, ogive, litStone } = K;
  const lazy = (fn) => { let v; return () => v || (v = fn()); };

  const MX = 480, SILL = 452;                                    // Mitte des Tors, Schwelle
  const MOON = [176, 74, 60];                                    // x, y, Radius
  const HALL = { hw: 294, top: 194, r: 60 };                     // Öffnung: halbe Breite, Sturzkante, Eckrundung
  const GATE = { hw: 398, top: 104 };
  const STEPS = [SILL, 472, 496, 524];                           // Kanten der Stufen
  const HEROES_AT = [[194, 470], [766, 470], [880, 470], [80, 470]];   // Korvan und Rhazka links, Grakhul und Vesh'kar rechts
  const BOWLS = [[24, 486], [936, 486]];
  const GOD = { at: [MX, 62], s: 42 };
  const TITAN = { s: 66, foot: 402, dx: 349 };                   // Steinriesen: Größe, Standhöhe, Abstand von der Mitte

  const C = {
    sky: bands([[0, '#06040a'], [0.3, '#150a14'], [0.55, '#30101a'], [0.78, '#66201c'], [0.92, '#ac4020'], [1, '#f08a3a']], 15),
    moon: bands([[0, '#6a1012'], [0.3, '#a02419'], [0.6, '#d64a2a'], [0.85, '#f58048'], [1, '#ffc08a']], 11),
    keep: bands([[0, '#050307'], [0.35, '#130910'], [0.7, '#321420'], [0.9, '#7a2c24'], [1, '#e8743c']], 11),
    stone: bands([[0, '#050407'], [0.2, '#120e15'], [0.42, '#2a212c'], [0.64, '#4a3a44'], [0.82, '#7c5a56'], [0.94, '#c08058'], [1, '#ffd09a']], 14),
    titan: bands([[0, '#060509'], [0.18, '#15121b'], [0.4, '#332b38'], [0.62, '#5c4c56'], [0.8, '#92706a'], [0.93, '#d09468'], [1, '#ffdca8']], 14),
    horn: bands([[0, '#07060a'], [0.3, '#2a2128'], [0.6, '#6a5856'], [0.85, '#b09a88'], [1, '#f4e0c0']], 13),
    brass: bands([[0, '#0a0608'], [0.3, '#33201a'], [0.6, '#7a5430'], [0.85, '#c89848'], [1, '#ffe8a0']], 12),
    iron: bands([[0, '#050406'], [0.3, '#17131b'], [0.6, '#393039'], [0.84, '#75605c'], [1, '#e0a878']], 12),
    hall: bands([[0, '#040206'], [0.3, '#0b060b'], [0.55, '#1a0b10'], [0.78, '#3c1214'], [0.92, '#7c2416'], [1, '#d85a24']], 13),
    heat: bands([[0, '#5a1008', 0], [0.25, '#7a1a0a', 0.3], [0.6, '#d0481a', 0.5], [1, '#ffb050', 0.75]], 8),
    under: bands([[0, '#7a200c', 0], [0.15, '#8a2a10', 0.3], [0.4, '#c04a18', 0.46], [0.7, '#f08a34', 0.6], [1, '#ffd890', 0.8]], 9),
    lava: bands([[0, '#3a0a06'], [0.3, '#9a2408'], [0.6, '#ff6a20'], [0.85, '#ffc050'], [1, '#fff0b0']], 9),
    eye: bands([[0, '#5a0a06'], [0.35, '#d02a10'], [0.7, '#ff8a2a'], [1, '#fff0a0']], 8),
  };

  /* ---------- Formen ---------- */
  // Baals Haupt als Schlussstein: der Schein aus dem Tor trifft ihn von unten
  const god = S.sculpt({
    dist: S.baalForm({ body: false, awake: true }), axes: K.axes({ yaw: 0, pitch: -0.1, roll: 0 }), s: GOD.s, box: { x: -108, y: -72, w: 108, h: 76 },
    key: [-0.55, 0.62, 0.56], fill: [0.7, 0.2, 0.5], fillK: 0.16, lamp: [0, -2.4, 2.6, 2.4],
    tint: (x, y, z) => (0.74 + 0.42 * noise(x * 7 + z * 5 + 40, y * 8 + 9)) * (Math.abs(noise(x * 2.2 + z + 52, y * 2.4 + 31) - 0.5) < 0.014 ? 0.35 : 1),
  });

  // Steinriese: ein bärtiger, gehörnter Träger in Schurz und Beinschienen, die Arme gegen den Sturz gestemmt.
  // x zur Seite (gespiegelt), y nach oben, Füße bei 0
  const titanForm = (() => {
    const B = K.ball, L = K.cap, chain = (pts) => pts.slice(1).map((b, i) => L(pts[i].slice(0, 3), pts[i][3], b.slice(0, 3), b[3]));
    return {
      leg: [...chain([[0.27, 0.06, 0.06, 0.15], [0.28, 0.46, 0.08, 0.19], [0.27, 0.72, 0.16, 0.16]]), L([0.27, 0.06, 0.1], 0.12, [0.32, 0.04, 0.42], 0.1)],
      kilt: L([0, 1.3, 0.02], 0.33, [0, 0.8, 0.06], 0.47), belt: B(0, 1.38, 0.03, 0.44, 0.13, 0.37), buckle: B(0, 1.37, 0.36, 0.13, 0.15, 0.1), flap: L([0, 1.24, 0.38], 0.15, [0, 0.5, 0.5], 0.13),
      trunk: [B(0, 1.66, 0.02, 0.38, 0.36, 0.3), B(0, 2.0, -0.02, 0.56, 0.36, 0.34), L([0.14, 1.86, 0], 0.27, [0.48, 2.16, -0.04], 0.25)],
      pec: B(0.27, 2.02, 0.22, 0.24, 0.17, 0.14),
      arm: chain([[0.58, 2.2, -0.02, 0.25], [0.88, 2.46, 0.08, 0.19], [0.82, 2.8, 0.12, 0.14], [0.74, 2.98, 0.14, 0.11]]), cuff: L([0.84, 2.66, 0.1], 0.19, [0.81, 2.82, 0.12], 0.16), hand: B(0.68, 3.02, 0.18, 0.2, 0.075, 0.18),
      skull: [B(0, 2.5, 0.2, 0.27, 0.31, 0.28), L([0, 2.2, 0], 0.26, [0, 2.44, 0.1], 0.24)], brow: L([0.04, 2.55, 0.48], 0.055, [0.24, 2.63, 0.36], 0.065), nose: L([0, 2.54, 0.48], 0.045, [0, 2.38, 0.56], 0.07), cheek: B(0.17, 2.36, 0.38, 0.09, 0.07, 0.09),
      eye: B(0.12, 2.48, 0.46, 0.085, 0.05, 0.1), beard: [L([0, 2.24, 0.36], 0.24, [0, 1.66, 0.46], 0.07), L([0.16, 2.24, 0.34], 0.12, [0.13, 1.86, 0.42], 0.04)],
      horn: chain([[0.2, 2.64, 0.2, 0.11], [0.42, 2.66, 0.2, 0.095], [0.54, 2.82, 0.24, 0.065], [0.47, 3.02, 0.3, 0.012]]),
    };
  })();
  const kiltAt = (x, y, z) => (y > 1.5 || y < 0.3 ? 9 : Math.min(Math.max(titanForm.kilt(x, y, z), 0.62 + 0.05 * Math.sin(x * 9) - y), titanForm.flap(x, y, z)) + 0.045 * Math.sin(Math.atan2(x, z + 0.1) * 13));
  function titanDist(px, y, z) {
    const x = Math.abs(px), J = K.join, F = titanForm;
    let d = 9;
    if (y < 1.9) {
      for (const q of F.leg) d = J(d, q(x, y, z), 0.04);
      if (y < 0.62) d -= 0.018 * (Math.abs(((y * 5) % 1 + 1) % 1 - 0.5) < 0.2 ? 1 : 0);      // Beinschienen
      d = Math.min(d, kiltAt(x, y, z), F.belt(x, y, z), F.buckle(x, y, z));
    }
    if (y > 1.1) {
      let b = 9;
      for (const q of F.trunk) b = J(b, q(x, y, z), 0.1);
      d = Math.min(d, J(b, F.pec(x, y, z), 0.03));
    }
    if (y > 1.4) {
      let a = 9;
      for (const q of F.arm) a = J(a, q(x, y, z), 0.05);
      d = Math.min(J(d, J(a, F.hand(x, y, z), 0.04), 0.03), F.cuff(x, y, z));
      let h = J(F.skull[0](x, y, z), F.skull[1](x, y, z), 0.06);
      h = J(h, F.brow(x, y, z), 0.03); h = J(h, F.nose(x, y, z), 0.03); h = J(h, F.cheek(x, y, z), 0.03);
      h = -J(-h, F.eye(x, y, z), 0.015);
      const lock = 0.03 * Math.abs(Math.sin(px * 24 + Math.sin(y * 14) * 0.8));
      h = J(h, Math.min(F.beard[0](x, y, z), F.beard[1](x, y, z)) + lock - 0.012, 0.02);
      for (const q of F.horn) h = Math.min(h, q(x, y, z) + 0.01 * Math.sin((y - x) * 50));
      d = Math.min(d, h);
    }
    return d * 0.82;
  }
  const titan = K.relief({
    dist: titanDist, axes: K.axes({ yaw: -0.3, pitch: -0.04, roll: 0 }), s: TITAN.s, box: { x: -84, y: -214, w: 84, h: 112 },
    key: [0.52, 0.3, 0.74], fill: [-0.75, -0.2, 0.55], fillK: 0.34,
    tint([px, y, z]) {
      const x = Math.abs(px), F = titanForm;
      if (y > 2.2 && Math.hypot(x - 0.12, (y - 2.48) * 1.5, z - 0.4) < 0.08) return 0.1;      // Höhlen, darin glimmt es (gateFx)
      const grain = 0.66 + 0.4 * noise(px * 8 + z * 5, y * 8 + 3) + 0.16 * noise(px * 21, y * 21 + z * 9), joint = Math.abs((((y + px * 0.1) % 0.46) + 0.46) % 0.46 - 0.23) > 0.222 ? 0.6 : 1;
      const crack = Math.abs(noise(px * 2.6 + z * 1.4 + 17, y * 2.4 + 5) - 0.5) < 0.014 ? 0.3 : 1;
      // Schurz und Bart aus dunklerem Stein, Gürtel, Schienen und Hörner heller
      const part = Math.min(F.belt(x, y, z), F.cuff(x, y, z), F.buckle(x, y, z)) < 0.03 ? 1.15 : kiltAt(x, y, z) < 0.05 ? 0.56 : Math.min(...F.beard.map((q) => q(x, y, z))) < 0.025 ? 0.5 : y > 2.2 && x < 0.32 ? 1.05 : Math.min(...F.horn.map((q) => q(x, y, z))) < 0.03 ? 1.2 : 0.82;
      return grain * joint * crack * part;
    },
  });

  /* ---------- Himmel ---------- */
  function sky(c, w, h) {
    const [mx, my, mr] = MOON, smoke = (x, y) => noise(x * 0.007 + 13, y * 0.026) * 0.6 + noise(x * 0.024, y * 0.07 + 5) * 0.4;
    dither(c, 0, 0, w, h, (x, y) => {
      const d = Math.hypot(x - mx, y - my), near = Math.exp(-Math.max(0, d - mr) / 130), n = smoke(x, y), up = smoke(x + (mx - x) * 0.05, y + (my - y) * 0.07), low = clamp((y - 180) / 280, 0, 1);
      return clamp(0.17 + low * 0.3 + near * 0.42 + (n - 0.5) * 0.6 + clamp((n - up) * 4, -0.2, 0.4) * (0.25 + near), 0, 1);
    }, C.sky);
    dither(c, mx - mr, my - mr, mr * 2, mr * 2, (x, y) => {
      const u = x - mx, v = y - my, d = Math.hypot(u, v) / mr;
      if (d > 1) return null;
      const sea = noise(x * 0.05 + 4, y * 0.056 + 8) * 0.6 + noise(x * 0.12, y * 0.14 + 20) * 0.4, veil = smoke(x, y);
      let k = 0.92 - d * d * 0.4 - (sea > 0.52 ? (sea - 0.5) * 2 : 0) + (noise(x * 0.3, y * 0.3) - 0.5) * 0.1;
      for (const [a, b, r] of [[-20, -16, 9], [16, 12, 11], [-6, 28, 7], [28, -18, 6]]) { const e = Math.hypot(u - a, v - b) / r; if (e < 1.15) k += e < 0.8 ? -0.12 : u - a + v - b > 0 ? 0.14 : -0.05; }
      return clamp(k - (veil > 0.6 ? (veil - 0.6) * 2.6 : 0), 0, 1);
    }, C.moon);
  }
  function skyFx(c, t) {
    // Wetterleuchten: kurzes Doppelflackern
    const lt = (t + 2.4) % 8.7;
    if (lt < 0.42) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(lt < 0.06 ? 0.9 : lt < 0.14 ? 0.2 : lt < 0.22 ? 0.6 : 0.15);
      box(c, -20, -20, VIEW_W + 40, 300, '#2a0f1c'); c.restore();
    }
    glow(c, moonGlow(), MOON[0], MOON[1], 420, 420, 0.5 + 0.18 * Math.sin(t * 1.1));
  }

  /* ---------- Ferne: Türme über und neben dem Tor ---------- */
  const TOWERS = [[262, 15, 44, 1], [300, 20, 78, 1], [36, 30, 116, 2], [-8, 26, 60, 1], [92, 17, 168, 1], [636, 17, 62, 1], [676, 23, 30, 2], [724, 18, 70, 1], [778, 27, 44, 2], [832, 19, 92, 1], [884, 30, 84, 2], [944, 28, 130, 1]];      // Mitte, halbe Breite, Kranz, Rang
  const wins = [];
  function far(c, w) {
    wins.length = 0;
    const back = perLine((x) => 232 - 60 * Math.abs(noise(x * 0.012, 21) - 0.5) * 2 - (hash(Math.floor(x / 34), 5) > 0.55 ? 24 + (1 - Math.abs((x / 34) % 1 - 0.5) * 2) * 34 : 0));
    dither(c, 0, 60, w, 420, (x, y) => (y < back(x) ? null : clamp(0.5 - (y - back(x)) / 300 + (noise(x * 0.05, y * 0.1) - 0.5) * 0.2 + (y - back(x) < 3 ? 0.16 : 0), 0, 0.7)), C.sky);
    [...TOWERS].sort((a, b) => a[1] - b[1]).forEach(([x, hw, top, kind], n) => {
      const lx = x < MOON[0] ? MOON[0] + 60 : MOON[0];
      litStone(c, x - hw - 12, top - 110, hw * 2 + 24, 480 - top + 110, (X, Y) => {
        const u = X - x, v = Y - top;
        if (v < 0) {      // Spitzhelm mit Dorn
          const hh = hw * 3.3, q = 1 + v / hh;
          return q > 0 && Math.abs(u) < (hw + 3) * q ** 1.25 ? 0.24 - u * 0.006 - (Math.floor(-v / 9) % 2 ? 0.06 : 0) : Math.abs(u) < 1.4 && v > -hh - 12 ? 0.2 : null;
        }
        const lip = v < 12 ? 4 : v > 70 && v < 78 ? 3 : 0;
        if (Math.abs(u) > hw + lip) return null;
        return clamp(masonry(X + n * 30, Y, 12, 7, n, 0.26) + (lip ? 0.12 : 0) + (v > 12 && v < 17 ? -0.16 : 0) - u / hw * 0.05 + clamp((Y - 300) / 500, 0, 0.16) - Math.max(0, noise(X * 0.09, Y * 0.02 + n) - 0.6) * 0.4, 0, 1);
      }, C.keep, lx, 0.5);
      // Hörner an den hohen Türmen
      if (kind > 1) for (const s of [-1, 1]) K.litLine(c, [[x + s * hw, top + 4], [x + s * (hw + 12), top - 4], [x + s * (hw + 16), top - 24]], 4, ['#050206', '#2a0c12', '#d8683a']);
      for (let y = top + 26; y < 420; y += 38) for (const s of hw > 22 ? [-1, 1] : [0]) if (hash(y | 0, x + s) > 0.3) {
        const X = snap(x + s * hw * 0.42), Y = snap(y);
        box(c, X - 2, Y - 2, 6, 10, '#060308'); wins.push([X, Y, hash(x, y | 0) * 9]);
      }
    });
  }
  function farFx(c, t) {
    for (const [x, y, i] of wins) { const f = flick(t * 0.6, i); box(c, x, y, 2, 6, f > 0.95 ? '#ffd060' : f > 0.86 ? '#ff7a2a' : '#8a2a10'); }
    K.flyers(c, t, 0, 0, { n: 7, y0: 14, y1: 96, sp: 34, size: 1, col: '#0a0508', seed: 3 });
  }

  /* ---------- Schlund: gestaffelte Bögen, tief unten Glut ---------- */
  // Tiefe an (x, y): Nummer des Bogens und Abstand zu seiner Kante
  const VAN = [MX, 372];
  function ribAt(x, y) {
    for (let i = 0; i < 6; i++) {
      const k = 1 / (1 + i * 0.36), hw = HALL.hw * k * 0.98, dx = Math.abs(x - VAN[0]), foot = VAN[1] + (SILL - VAN[1]) * k, spring = VAN[1] + (270 - VAN[1]) * k, rise = 74 * k;
      if (y > foot) return [i, -9, k];
      const e = y > spring ? hw - dx : (1 - Math.hypot(dx / hw, (spring - y) / rise)) * Math.min(hw, rise * 1.6);
      if (e < 13 * k) return [i, e, k];
    }
    return [6, 0, 0.3];
  }
  function depth(c) {
    dither(c, 160, 180, 640, 300, (x, y) => {
      const [i, e, k] = ribAt(x, y), warm = Math.exp(-Math.max(0, SILL + 8 - y) / 74) * Math.exp(-(((x - MX) / 330) ** 2));
      if (e < -5) {      // Bodenplatten, zur Tiefe hin schmaler
        const d = Math.max(0.05, (y - VAN[1]) / (SILL - VAN[1])), row = Math.floor(6 / d), col = Math.floor((x - MX) / d / 44 + (row & 1) * 0.5);
        return clamp(0.34 + warm * 0.36 + (hash(col, row) - 0.5) * 0.2 + (noise(x * 0.06, y * 0.2) - 0.5) * 0.2, 0, 1);
      }
      if (i > 5) return clamp(0.5 - (400 - y) / 190 + (noise(x * 0.03, y * 0.05) - 0.5) * 0.3, 0.04, 0.95);
      const q = e / (13 * k);
      if (e > 0) return clamp((q < 0.24 ? 0.5 : q < 0.42 ? 0.1 : q < 0.8 ? 0.3 : 0.44) * (0.52 + i * 0.05) + warm * 0.42 + (noise(x * 0.1, y * 0.1) - 0.5) * 0.12, 0, 1);
      return clamp(masonry(x, y, 22 * k + 6, 12 * k + 4, 3 + i, 0.17) + warm * 0.36, 0, 1);
    }, C.hall);
  }
  // pochender Schein aus der Tiefe
  const depthGlow = (c) => dither(c, 160, 180, 640, 300, (x, y) => {
    const [i, e] = ribAt(x, y), up = clamp(1 - (SILL - y) / 210, 0, 1), side = Math.exp(-(((x - MX) / 250) ** 2));
    return clamp(up * up * side * 0.8 + (e > 0 && e < 3 ? 0.3 * up : 0) + (i > 5 ? 0.24 * up : 0), 0, 1);
  }, C.heat);
  const beat = (t) => { const b = t % 3.2, hit = (d) => (d < 0 ? 0 : d < 0.12 ? d / 0.12 : Math.max(0, 1 - (d - 0.12) / 0.7)); return Math.max(hit(b), hit(b - 0.42) * 0.7); };
  function depthFx(c, t, put) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(0.34 + 0.14 * Math.sin(t * 0.9) + 0.5 * beat(t)); put('depthGlow'); c.restore();
    // Funken treiben aus dem Schlund
    c.save();
    for (let i = 0; i < 18; i++) {
      const p = (t * (0.07 + (i % 5) * 0.014) + i * 0.173) % 1, x = MX + (hash(i, 4) - 0.5) * 520 * (0.5 + p * 0.5) + Math.sin(t * 0.8 + i) * 12;
      c.globalAlpha = stepA((1 - p) * 0.8); box(c, x, SILL - p * 230, 2, 2, i % 3 ? '#ff7a2a' : '#ffd060');
    }
    c.restore();
  }

  /* ---------- Tor: Sturz, Pfeiler, Riesen, Haupt ---------- */
  // Abstand zur Öffnung (< 0 = in der Öffnung)
  function hallEdge(x, y) {
    const dx = Math.abs(x - MX), ex = dx - (HALL.hw - HALL.r), ey = HALL.top + HALL.r - y;
    return ex > 0 && ey > 0 ? Math.hypot(ex, ey) - HALL.r : Math.max(dx - HALL.hw, HALL.top - y);
  }
  const PLATE = { hw: 254, y0: 114, y1: 184 };                   // eingelassene Eisenplatte hinter dem Logo
  const crown = perLine((x) => { const u = Math.abs(x - MX); return GATE.top + (u > GATE.hw - 4 ? 0 : (Math.floor((u + 6) / 22) % 2 ? 6 : 0)) + (noise(x * 0.1, 3) - 0.5) * 5 + Math.max(0, noise(x * 0.03, 8) - 0.62) * 40; });
  function gateStone(x, y) {
    const u = Math.abs(x - MX), e = hallEdge(x, y), wide = GATE.hw + (y < 122 ? 10 : y > 184 && y < 200 ? 8 : y > TITAN.foot ? 14 : 0);
    if (e < 0 || u > wide || y > SILL + 4 || y < crown(x)) return null;
    // Schein aus dem Schlund auf den Laibungen, unten am stärksten
    const warm = 0.34 * Math.exp(-e / 16) * clamp((y - 180) / 200, 0.12, 1), wear = (noise(x * 0.09, y * 0.09) - 0.5) * 0.2, split = Math.abs(noise(x * 0.022 + 3, y * 0.03 + 9) - 0.5) < 0.007 ? -0.24 : 0;
    if (e < 22) { const q = e / 22; return clamp((q < 0.16 ? 0.62 : q < 0.3 ? 0.1 : q < 0.62 ? 0.4 : q < 0.72 ? 0.08 : 0.34) + warm + wear, 0, 1); }      // Wulst um die Öffnung
    if (y < 122) return clamp((y - crown(x) < 5 ? 0.66 : y < 116 ? 0.42 : 0.1) + wear + split, 0, 1);
    if (y > TITAN.foot) return clamp((y < TITAN.foot + 4 ? 0.7 : (y - TITAN.foot) % 13 < 2 ? 0.1 : 0.34) + warm * 0.6 + wear, 0, 1);      // Sockel
    if (y < 200) return clamp(y > 184 ? (y < 188 ? 0.62 : y < 196 ? 0.34 : 0.08) + wear : masonry(x, y, 46, 31, 7, 0.36) + split + warm * 0.5, 0, 1);
    // Nische hinter dem Riesen
    const n = ogive(u - TITAN.dx, y, 38, 250, TITAN.foot);
    return clamp(n > 0 ? (n < 3 ? 0.44 : 0.07 + warm * 0.3 + wear * 0.4) : masonry(x, y, 24, 15, 9, 0.3) + warm + split, 0, 1);
  }
  let eyes = [], titanEyes = [];
  function rivet(c, x, y) { box(c, x - 4, y - 4, 8, 8, '#050406'); box(c, x - 2, y - 4, 4, 6, '#75605c'); box(c, x - 4, y - 2, 6, 2, '#a88468'); box(c, x - 2, y - 2, 2, 2, '#e0a878'); }
  function gate(c) {
    // Eisentore, nach innen aufgeschlagen
    for (const s of [-1, 1]) dither(c, s < 0 ? MX - HALL.hw - 8 : MX + HALL.hw - 34, 190, 42, 270, (x, y) => {
      const q = (HALL.hw - Math.abs(x - MX)) / 30;      // 0 an der Angel … 1 an der Kante
      if (q < 0 || q > 1 || y < 200 + (1 - q) * 16 || y > SILL + 2 - q * 14) return null;
      const v = (y - 200) % 50, band = v < 9;
      return clamp((band ? 0.5 - (v > 6 ? 0.3 : 0) : 0.22 + ((x * 0.5 | 0) % 5 === 0 ? -0.12 : 0)) + (q > 0.88 ? 0.4 : 0) + (noise(x * 0.14, y * 0.07) - 0.5) * 0.24 + clamp((y - 300) / 500, 0, 0.3), 0, 1);
    }, C.iron);
    litStone(c, MX - GATE.hw - 20, 96, GATE.hw * 2 + 40, SILL - 88, gateStone, C.stone, MOON[0], 0.4);
    // Platte hinter dem Logo: dunkles Eisen mit genietetem Rand
    dither(c, MX - PLATE.hw, PLATE.y0, PLATE.hw * 2, PLATE.y1 - PLATE.y0, (x, y) => {
      const e = Math.min(PLATE.hw - Math.abs(x - MX), y - PLATE.y0, PLATE.y1 - y);
      if (e < 0) return null;
      if (e < 6) return e < 2 ? 0.02 : (y - PLATE.y0 < 6 ? 0.66 : PLATE.y1 - y < 6 ? 0.3 : 0.46) + (noise(x * 0.12, y * 0.12) - 0.5) * 0.3;
      if (e < 9) return 0.02;
      return clamp(0.13 + (noise(x * 0.05, y * 0.09) - 0.5) * 0.2 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.08 + Math.max(0, y - 160) * 0.004, 0, 0.36);
    }, C.iron);
    for (const s of [-1, 1]) {
      for (const X of [270, 372]) {      // Eisenbänder um den Sturz
        dither(c, MX + s * X - 9, 108, 18, 88, (x, y) => clamp(0.44 - Math.abs(x - MX - s * X) * 0.03 + (x < MX + s * X - 5 ? 0.2 : 0) + (noise(x * 0.2, y * 0.08) - 0.5) * 0.3, 0.05, 1), C.iron);
        for (const y of [118, 150, 184]) rivet(c, MX + s * X, y);
      }
      for (const X of [246, 124]) rivet(c, MX + s * X, PLATE.y1 - 2);
      // Dornen auf dem Sturz
      for (const [X, hh] of [[150, 22], [196, 30], [244, 26], [300, 34], [352, 40], [392, 30]]) K.litLine(c, [[MX + s * X, 110], [MX + s * (X + 3), 108 - hh * 0.5], [MX + s * (X + 10), 108 - hh]], 4, ['#050406', '#2a2028', s > 0 ? '#c07850' : '#8a5a48']);
    }
    // Riesen; der rechte ist gespiegelt
    const T = makeLayer(168, 224, (b) => titan.draw(b, 84, 214, C.titan));
    for (const s of [-1, 1]) {
      const x = MX + s * TITAN.dx;
      c.save(); c.translate(snap(x), 0); if (s > 0) c.scale(-1, 1); c.drawImage(T.c, -84, TITAN.foot - 214, 168, 224); c.restore();
      const inner = MX, ch = (a, b, sag, sz) => K.chain(c, K.sag(...a, ...b, sag), sz, C.iron, inner, 430, 0.9);
ch([x - 62, 224], [x - 40, 300], -10, 7); ch([x + 62, 224], [x + 40, 300], 10, 7); ch([x - 44, 296], [x + 44, 304], 16, 7);
    }
    titanEyes = [-1, 1].flatMap((s) => [-1, 1].map((e) => { const [x, y] = titan.pt(0, TITAN.foot, e * 0.12, 2.47, 0.4); return [snap(MX + s * TITAN.dx - s * x), snap(y), s + e]; }));
    // Haupt
    const pals = []; pals[S.STUFF.SKIN] = C.titan; pals[S.STUFF.HORN] = C.horn; pals[S.STUFF.GOLD] = C.brass; pals[S.STUFF.HAIR] = C.stone; pals[S.STUFF.EYE] = bands([[0, '#050305'], [1, '#2a1010']], 3); pals[S.STUFF.MAW] = C.iron; pals[S.STUFF.IRON] = C.iron; pals[S.STUFF.LID] = C.titan;
    god.draw(c, ...GOD.at, pals, 1.15); god.light(c, ...GOD.at, C.under, 1.1);
    eyes = [-1, 1].map((s) => god.pt(...GOD.at, s * 0.35, 0.03, 0.9).map(snap));
  }
  // die Augen liegen als eigenes Bild darüber, damit das Haupt blinzeln kann (der Stirnstein bleibt dunkel)
  const eyePic = lazy(() => makeLayer(220, 156, (c) => { const p = []; p[S.STUFF.EYE] = C.eye; god.draw(c, 110, 74, p, 1.5); c.clearRect(0, 0, 220, 74 - 0.3 * GOD.s); }));
  function gateFx(c, t) {
    for (const [x, y, i] of titanEyes) { const f = 0.5 + 0.5 * Math.sin(t * 0.9 + i); box(c, x, y, 2, 2, f > 0.6 ? '#ffb050' : '#e0501a'); glow(c, eyeGlow(), x + 1, y + 1, 18, 14, 0.4 + 0.3 * f); }
    const ek = 0.55 + 0.45 * Math.sin(t * 0.8);
    if ((t + 1.3) % 6.1 > 0.16) {
      c.drawImage(eyePic().c, GOD.at[0] - 110, GOD.at[1] - 74, 220, 156);
      for (const [x, y] of eyes) glow(c, eyeGlow(), x, y, 64, 44, 0.2 + 0.4 * ek);
    }
  }

  /* ---------- Stufen, Glutadern, Gebein ---------- */
  // Glut sucht sich ihren Weg zu beiden Seiten der Mitte hinab: dort steht kein Text
  const VEINS = [-1, 1].flatMap((s) => {
    const r = mulberry32(s > 0 ? 71 : 38), out = [];
    let x = MX + s * 208, y = SILL + 2;
    const main = [[x, y]];
    while (y < 556) { y += 5 + r() * 6; x += (r() - 0.5) * 18 + s * 2; main.push([x, y]); }
    out.push({ pts: main, w: 3.4 });
    for (let i = 0; i < 3; i++) {
      let [px, py] = main[2 + Math.floor(r() * (main.length - 6))];
      const dir = r() < 0.5 ? -1 : 1, pts = [[px, py]];
      for (let q = 0; q < 2 + r() * 2; q++) { px += dir * (8 + r() * 10); py += (r() - 0.3) * 9; pts.push([px, py]); }
      out.push({ pts, w: 1.5 });
    }
    return out;
  });
  const veinAt = (x, y) => {      // > 0: in der Ader
    let best = -99;
    for (const { pts, w } of VEINS) for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, q = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      best = Math.max(best, w - Math.hypot(x - ax - dx * q, (y - ay - dy * q) * 1.2));
    }
    return best;
  };
  const candles = [];
  function ground(c, w, h) {
    const lip = perLine((x) => (noise(x * 0.07, 2) - 0.5) * 3 + Math.max(0, noise(x * 0.045, 11) - 0.68) * 22);
    dither(c, 0, SILL - 6, w, h - SILL + 6, (x, y) => {
      let i = STEPS.length - 1;
      while (i >= 0 && y < STEPS[i] + lip(x + i * 90) * (0.6 + i * 0.2)) i--;
      if (i < 0) return null;
      const d = y - STEPS[i], hh = (STEPS[i + 1] || 556) - STEPS[i], tread = hh * 0.56, u = Math.abs(x - MX), row = i * 2 + (d > tread ? 1 : 0), bw = 58 + i * 12, s = x / bw + hash(row, 5) * 0.8, own = hash(Math.floor(s), row + 20);
      const warm = 0.24 * Math.exp(-((u / 300) ** 2)) * Math.exp(-i * 0.5) + BOWLS.reduce((a, [bx]) => a + 0.24 * Math.exp(-(((x - bx) / 120) ** 2)), 0);
      let k = d < tread ? 0.4 - d / tread * 0.1 : d < tread + 3 ? 0.6 : 0.17;
      if ((s - Math.floor(s)) * bw < 2.4) k *= 0.35;
      return clamp(k + warm * (d < tread + 3 ? 1 : 0.4) + (own - 0.5) * 0.12 + (noise(x * 0.09, y * 0.2) - 0.5) * 0.2 - i * 0.03 - (y > 510 ? (y - 510) / 160 : 0), 0, 1);
    }, C.stone);
    dither(c, 0, SILL, w, h - SILL, (x, y) => { const q = Math.abs(Math.abs(x - MX) - 208) > 130 ? -99 : veinAt(x, y); return q < -3 ? null : q < 0 ? 0 : clamp(0.26 + q * 0.17 + (noise(x * 0.2, y * 0.3) - 0.5) * 0.3, 0, 1); }, C.lava);
    // Gebein und Klingen am Rand
    const r = mulberry32(9);
    for (const [x, y] of [[132, 474], [146, 476], [139, 466], [118, 500], [256, 499], [826, 474], [840, 476], [712, 499], [700, 500], [900, 502], [52, 502]]) K.skull(c, x, y - 4, '#7a6a5e', '#c8a888');
    for (let i = 0; i < 26; i++) { const x = r() < 0.5 ? 40 + r() * 230 : 690 + r() * 230, y = 478 + r() * 50; box(c, x, y, 6 + r() * 8, 2, r() < 0.4 ? '#a08a78' : '#5c4c48'); }
    for (const [x, y, a] of [[112, 512, 0.24], [168, 520, -0.16], [806, 516, 0.2], [858, 512, -0.26]]) {
      const at = (q) => [x + a * q, y - q];
      K.litLine(c, [at(0), at(46)], 4, ['#050406', '#4a404a', '#c0a090']); K.litLine(c, [[at(46)[0] - 9, at(46)[1] + 2], [at(46)[0] + 9, at(46)[1] - 2]], 4, ['#050406', '#5a4030', '#c89848']); K.litLine(c, [at(50), at(62)], 3, ['#050406', '#3a2414', '#7a5030']);
    }
    // Kerzen auf den Stufen
    candles.length = 0;
    for (const [x, y, n] of [[222, 498, 4], [738, 498, 4], [146, 500, 3], [816, 500, 3], [66, 520, 3], [894, 520, 3]]) for (let i = 0; i < n; i++) {
      const X = snap(x + (i - n / 2) * 9 + r() * 4), Y = snap(y + r() * 6), hh = snap(6 + r() * 10);
      box(c, X - 2, Y - 2, 8, 4, '#3a2420'); box(c, X, Y - hh, 4, hh, '#8a6a4c'); box(c, X, Y - hh, 2, hh, '#d8a878'); candles.push([X + 2, Y - hh, r() * 9]);
    }
  }
  const groundGlow = (c, w, h) => dither(c, 0, SILL - 10, w, h - SILL + 10, (x, y) => { const q = Math.abs(Math.abs(x - MX) - 208) > 140 ? -99 : veinAt(x, y); return q < -14 ? null : clamp((q + 14) / 18, 0, 1) ** 1.6; }, C.heat);
  function groundFx(c, t, put) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = stepA(0.4 + 0.2 * Math.sin(t * 1.7) + 0.3 * beat(t)); put('groundGlow'); c.restore();
    for (const [x, y, s] of candles) {
      const f = flick(t * 0.7, s), sway = Math.round(Math.sin(t * 5 + s)) * 2;
      box(c, x - 1, y - 4, 2, 4, '#ffb040'); box(c, x - 1 + (f > 0.9 ? 0 : sway), y - 8, 2, 4, f > 0.84 ? '#ffe090' : '#ff8a32');
      glow(c, candleGlow(), x, y - 4, 44, 36, 0.4 + 0.3 * f);
    }
  }
  // Glutfunken vor allem, sie ziehen aus Schalen und Adern nach oben
  function sparks(c, t) {
    c.save();
    for (let i = 0; i < 30; i++) {
      const p = (t * (0.05 + (i % 7) * 0.012) + i * 0.173) % 1, left = i % 2, x = (left ? 20 + (i * 41) % 250 : 700 + (i * 53) % 250) + Math.sin(t * 0.7 + i) * 18;
      c.globalAlpha = stepA((1 - p) * 0.9); box(c, x, VIEW_H + 10 - p * 440, i % 5 ? 2 : 4, i % 5 ? 2 : 4, i % 3 ? '#ff8a32' : '#ffd34a');
    }
    c.restore();
  }

  /* ---------- Rahmen der Kacheln ---------- genietetes Eisen um dunklen Stein. kind: off, on (glüht), lock / lockOn (rostig, in Ketten),
     heat = Glut der gewählten Kachel, liegt pulsierend darüber */
  const RUST = bands([[0, '#050406'], [0.3, '#18141a'], [0.6, '#322a30'], [0.85, '#5c4a48'], [1, '#8a6a5c']], 10), frames = {};
  function frame(w, h, kind) {
    const key = [w, h, kind].join('|');
    if (frames[key]) return frames[key];
    const lock = kind === 'lock' || kind === 'lockOn', on = kind === 'on', gap = (x, y) => Math.min(x, y, w - x, h - y);
    const cut = (x, y) => Math.min(x, w - x) + Math.min(y, h - y) < 8;      // gekappte Ecken
    return (frames[key] = makeLayer(w, h, (c) => {
      if (kind === 'heat') { dither(c, 0, 0, w, h, (x, y) => (cut(x, y) || gap(x, y) < 7 ? null : clamp(0.9 - (gap(x, y) - 7) / 13, 0, 1) * 0.5 + clamp((y - h * 0.45) / h, 0, 1) * 0.62), C.heat); return; }
      dither(c, 0, 0, w, h, (x, y) => {      // Stein
        if (cut(x, y) || gap(x, y) < 5) return null;
        return clamp(masonry(x + 7, y + 5, 40, 20, 4, on ? 0.4 : 0.3) + (y < 14 ? -0.12 : 0), 0, 1);
      }, on ? bands([[0, '#080306', 0.86], [0.5, '#2a120e', 0.86], [1, '#5a2816', 0.86]], 8) : bands([[0, '#050307', 0.84], [0.5, '#130d14', 0.84], [1, '#2c2028', 0.84]], 8));
      dither(c, 0, 0, w, h, (x, y) => {      // Eisen
        const e = gap(x, y);
        if (cut(x, y) || e > 6) return null;
        if (e < 2 || Math.min(x, w - x) + Math.min(y, h - y) < 11) return 0;
        const lit = y === e || x === e;
        return clamp((lit ? 0.84 : 0.46) - (e > 4 ? 0.26 : 0) + (on ? 0.14 : 0) + (noise(x * 0.12, y * 0.12 + w) - 0.5) * 0.34, 0.05, 1);
      }, lock ? RUST : on ? C.brass : C.iron);
      if (lock) K.chain(c, K.sag(8, h > 70 ? 20 : 12, w - 8, h > 70 ? 20 : 12, h > 70 ? 16 : 10), h > 70 ? 8 : 6, RUST, w / 2, 0, kind === 'lockOn' ? 0.95 : 0.7);
      for (const x of [9, w - 9]) {      // Nieten nur oben, unten steht der Titel
        const X = snap(x) - 2, Y = 6;
        box(c, X - 2, Y - 2, 8, 8, '#050406'); box(c, X, Y, 4, 4, lock ? '#5c4a48' : on ? '#e0a848' : '#8a6a58'); box(c, X, Y, 2, 2, lock ? '#8a7468' : on ? '#fff0b0' : '#e0b088');
      }
    }, null));
  }

  const moonGlow = lazy(() => makeGlow(200, 200, [[0, '#ff5a2a', 0.36], [0.45, '#d02a1a', 0.18], [1, '#7a0a0a', 0]], 8));
  const eyeGlow = lazy(() => makeGlow(60, 60, [[0, '#ff5a1e', 0.75], [0.45, '#e02a10', 0.28], [1, '#7a0a06', 0]], 6));
  const candleGlow = lazy(() => makeGlow(40, 40, [[0, '#ffa040', 0.42], [0.5, '#d8501a', 0.15], [1, '#7a1a0a', 0]], 5));

  return {
    // [Name, Malfunktion, hart gerastert?] in Zeichenreihenfolge; *Glow legt fx selbst darüber
    layers: { sky: [sky], far: [far], depth: [depth], depthGlow: [depthGlow, null], gate: [gate], ground: [ground], groundGlow: [groundGlow, null] },
    fx: { sky: skyFx, far: farFx, depth: depthFx, gate: gateFx, ground: groundFx }, sparks,
    warm: [titan.warm, god.warm, () => { eyePic(); moonGlow(); eyeGlow(); candleGlow(); }],
    beat, frame, HEROES_AT, BOWLS, MOON,
  };
}
