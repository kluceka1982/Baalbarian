'use strict';

/* =========================================================
   Der Laden des Wanderhändlers (drawShop in js/render.js):
   links sein Stand, rechts die Holztafel hinter der Warenliste.
   Der Stand besteht aus Sprite-Bögen mit gemeinsamem Ankerpunkt
   (Mitte der Unterkante, tools/sprite-generator.js), von hinten
   nach vorn: merchantstall/back (Waren am Balken), merchantbust
   (Brustbild), merchantglim (Laterne am Balken), merchantstall/
   front (Theke, Pfosten, Plane). Ein Bildpunkt = 2 Einheiten.
   Pinsel kommen aus js/render.js (P) und js/backdrops.js (K).
   ========================================================= */

function makeShopArt(P, K) {
  const { snap, box, dither, bands, makeLayer, makeGlow, glow, flick } = P;
  const { noise } = K;
  const lazy = (fn) => { let v; return () => v || (v = fn()); };

  const STALL = { w: 268, h: 300, foot: 306 };         // Bildausschnitt; foot = Lage des Ankerpunkts unter der Oberkante
  const HOOK = [88, -262], FLAME = [88, -194];         // Haken und Flamme der Laterne vom Ankerpunkt aus
  const EYES = [[18, -178], [46, -178]];
  const MOOD = 1.1;                                    // so lange freut er sich über einen Kauf bzw. blickt er streng

  /* ---------- Holztafel ---------- */
  // dunkle Bohlen in der Höhe der Warenzeilen (row), Eisen ringsum; hell = Reiter der Höllenwaren
  const WOOD = {
    plain: bands([[0, '#070406'], [0.35, '#130b0c'], [0.7, '#21140f'], [1, '#38241a']], 10),
    hell: bands([[0, '#060308'], [0.35, '#120a18'], [0.7, '#201228'], [1, '#382046']], 10),
  };
  const IRON = {
    plain: bands([[0, '#050406'], [0.4, '#241c20'], [0.75, '#54443e'], [1, '#927660']], 9),
    hell: bands([[0, '#050308'], [0.4, '#22182e'], [0.75, '#4e3a68'], [1, '#9070b8']], 9),
  };
  const boards = {};
  function board(w, h, y0, row, hell) {
    const kind = hell ? 'hell' : 'plain', key = [w, h, y0, kind].join('|');
    return boards[key] || (boards[key] = makeLayer(w, h, (c) => {
      dither(c, 0, 0, w, h, (x, y) => {
        const i = Math.floor((y - y0) / row), v = y - y0 - i * row, warp = noise(x * 0.012, i * 7) * 9;
        if (v < 2) return 0.04;
        const joint = Math.abs(x - (0.22 + noise(i * 3.7, 5) * 0.56) * w) < 1.5;      // Stoß zweier Bohlen
        if (joint) return 0.08;
        const grain = noise(x * 0.016 + i * 13, (v + warp) * 0.42), knot = Math.hypot((x - noise(i * 5.1, 11) * w) * 0.5, v - row * 0.5);
        return 0.37 + (noise(i * 2.3, 3) - 0.5) * 0.2 + (grain - 0.5) * 0.46 + (v < 4 ? 0.16 : 0) - (knot < 5 ? 0.16 : 0);
      }, WOOD[kind]);
      dither(c, 0, 0, w, h, (x, y) => {
        const e = Math.min(x, y, w - x, h - y);
        if (e > 6) return null;
        return e < 2 || e > 5 ? 0.03 : 0.42 + (x < 6 || y < 6 ? 0.2 : 0) + (noise(x * 0.14, y * 0.14) - 0.5) * 0.4;
      }, IRON[kind]);
      const [lo, hi] = hell ? ['#7a5a9a', '#d8b8f8'] : ['#8a6a4a', '#f0d0a0'];
      for (const x of [2, w - 10]) for (const y of [2, snap(h / 2) - 4, h - 10]) { box(c, x - 2, y - 2, 12, 12, '#050406'); box(c, x, y, 8, 8, lo); box(c, x, y, 4, 4, hi); }
    }, null));
  }

  /* ---------- Stand ---------- */
  // seine Miene nach einem Kauf oder einer Absage; flash = g.shopFlash
  let seen = null, mood = null, until = 0;
  function face(t, flash) {
    if (flash && flash !== seen) { mood = flash.ok ? 'glad' : 'stern'; until = t + MOOD; }
    seen = flash;
    if (mood && (t >= until || until - t > MOOD)) mood = null;
    if (mood) return mood;
    return t % 4.6 < 0.13 ? 'blink' : ['idle0', 'idle1', 'idle2', 'idle1'][Math.floor(t / 0.85) % 4];
  }
  const eyeGlow = lazy(() => ({
    normal: makeGlow(30, 24, [[0, '#ffc83a', 0.55], [0.5, '#d07818', 0.2], [1, '#6a2c08', 0]], 6),
    ashen: makeGlow(30, 24, [[0, '#ff8a2a', 0.55], [0.5, '#c04a10', 0.2], [1, '#5a1c06', 0]], 6),
    dream: makeGlow(30, 24, [[0, '#ff6ac0', 0.55], [0.5, '#b02a88', 0.2], [1, '#50103e', 0]], 6),
  }));

  /** Bild des Stands an (x, y), linke obere Ecke; look = { pal, glow } (MERCHANT_LOOK), light = Schein der Laterne */
  function stall(c, x, y, t, look, light, flash) {
    const f = face(t, flash), ax = x + STALL.w / 2, ay = y + STALL.foot, sway = Math.round(Math.sin(t * 1.5) * 1.2) * 2;
    const put = (type, frame, dx = 0, dy = 0) => {
      const s = Sprites.get(type, frame, { pal: look.pal });
      if (s) c.drawImage(s.cv, snap(ax + dx) - s.ax * 2, snap(ay + dy) - s.ay * 2, s.cv.width * 2, s.cv.height * 2);
    };
    c.save();
    c.beginPath(); c.rect(x, y, STALL.w, STALL.h); c.clip();
    c.imageSmoothingEnabled = false;
    box(c, x, y, STALL.w, STALL.h, '#0a0608');
    put('merchantstall', 'back');
    put('merchantbust', f);
    if (f !== 'blink') for (const [ex, ey] of EYES) glow(c, eyeGlow()[look.pal], ax + ex, ay + ey, f === 'glad' ? 76 : 48, f === 'glad' ? 60 : 38, f === 'glad' ? 1 : f === 'stern' ? 0.4 : 0.6);
    put('merchantglim', Math.floor(t * 6) % 2 ? 'lit1' : 'lit0', HOOK[0] + sway, HOOK[1]);
    put('merchantstall', 'front');
    glow(c, light, ax + FLAME[0] + sway, ay + FLAME[1], 250 * flick(t, 3), 250 * flick(t, 3), 0.8);
    c.restore();
  }

  return { STALL, board, stall, warm: () => { eyeGlow(); } };
}
