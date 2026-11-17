'use strict';

/* =========================================================
   Sprite-Generator (Werkzeug, nicht Teil des Spiels).
   Erzeugt die Pixel-Sprites als PNG-Bögen für assets/sprites/
   – benutzt von tools/sprite-export.html.

   Jede Figur besteht aus handgezeichneten Teilen (Kopf, Rumpf,
   Lendenschurz, Füße …) als Zeichenraster und pixelgenauen
   Gliedmaßen/Waffen ohne Kantenglättung. Pro Animationsbild wird
   eine Pose zusammengesetzt.

   Raster: 1 Zeichen = 1 Weltpixel. '.' = durchsichtig.
   Koordinaten der Posen: (0, 0) = Boden in der Mitte zwischen den
   Füßen, y nach oben negativ. Alle Figuren schauen nach rechts.
   Licht fällt von oben rechts (der Mond).
   ========================================================= */

const SpriteGen = (() => {
  const LIGHT = [0.55, -0.83];

  /* ---------------- Paletten ---------------- */
  const PAL = {
    player: {
      k: '#1c100c',                                              // Kontur
      H: '#f4bc88', s: '#cc8450', S: '#94522e', q: '#5c2e1a',    // Haut
      h: '#2a1810', j: '#52382a',                                // Haar
      F: '#b08454', f: '#74502e', g: '#40291a',                  // Fell
      L: '#80502c', l: '#4c2e1a',                                // Leder
      G: '#f4cc5c', y: '#a87828',                                // Gold
      M: '#e8ecf4', m: '#9aa2b0', n: '#565c6a',                  // Helm
      W: '#fff6e0', w: '#d8c498', v: '#907c54',                  // Hörner
      e: '#ffe27a',                                              // Auge
      B: '#ffffff', b: '#b8c4d6', c: '#68768a',                  // Klinge
    },
  };
  PAL.ghoul = {
    k: '#10140e',
    G: '#aec09a', g: '#76866f', d: '#4b5848', D: '#2c3829',     // fahle Haut
    c: '#2e241e', C: '#4e3c30',                                 // Lumpen
    W: '#f4ecd6', w: '#c8bc9c',                                 // Krallen & Zähne
    R: '#8a1c1c', e: '#c8ff7a', E: '#ffffff',
  };
  PAL.cultist = {
    k: '#0e0a12',
    R: '#40364c', r: '#2a2233', q: '#17111d',                   // Robe
    B: '#a82c3c', b: '#5a1622',                                 // rote Borte
    e: '#ff6a3a', E: '#ffffff',
    W: '#e4eaf2', w: '#9aa2ae', L: '#5a4632', l: '#3a2c20',     // Sichel
    M: '#d4dae4', m: '#9aa0ac', S: '#6a7080', s: '#454a56', z: '#2c3038',   // Schild
    X: '#b02020', x: '#5a0e0e', o: '#ffb050',
  };
  PAL.shield = PAL.cultist;
  PAL.archer = {
    k: '#120e14',
    W: '#f4ecd8', w: '#d0c8b4', v: '#8f8878', V: '#5a5448',     // Knochen
    c: '#2a2434', C: '#3e3650', d: '#191520',                   // Umhang
    B: '#b07a44', b: '#7a5232', s: '#e0d8c8',                   // Bogen & Sehne
    a: '#8a6a4a', t: '#dce0e6', f: '#b02424',                   // Pfeil
    e: '#7ad0ff', E: '#ffffff',
  };
  PAL.brute = {
    k: '#0c0a0e',
    S: '#9ca8b4', s: '#66727e', t: '#46505a', T: '#2a323a',     // Haut
    I: '#767a84', i: '#40444c', j: '#202228',                   // Eisen
    M: '#eef0f4', m: '#8e949e', n: '#4e535c',                   // Hackbeil
    L: '#6e4c34', l: '#3e2a1e', F: '#463c40', f: '#262024',     // Leder & Stiefel
    W: '#d4dae4', e: '#ffcc33', E: '#fff2b8',
  };

  // Paletten-Varianten (überschreiben einzelne Farben)
  const ELITE_CULT = { R: '#64303a', r: '#44202a', q: '#22090f', B: '#e8b848', b: '#8a6a20', e: '#ffd040', X: '#e8b848', x: '#8a5a10' };
  const VARIANTS = {
    player: {
      glow: { B: '#fffbe8', b: '#ffd88a', c: '#e88a30' },       // Klinge glüht bei voller Energie
    },
    ghoul: { elite: { G: '#e08a70', g: '#a4443a', d: '#682220', D: '#3a1010', e: '#ffd040', c: '#2a1a0a', C: '#5a3a14', W: '#fff0b0', w: '#e0b860' } },
    cultist: { elite: ELITE_CULT },
    shield: { elite: ELITE_CULT },
    archer: { elite: { W: '#ffe6a8', w: '#d8b070', v: '#9a6a3a', V: '#5a3a1e', c: '#4a1018', C: '#6e1c26', d: '#2a080c', e: '#ff5030' } },
    brute: {
      elite: { S: '#c08a84', s: '#8a5450', t: '#5e3232', T: '#381c1c', I: '#c09a48', i: '#7a5a20', e: '#ffd040' },
      rage: { e: '#ff2a20', E: '#ffb0a0', M: '#ffc0b0', m: '#d8402e', n: '#7a1a14' },
      eliteRage: { S: '#c08a84', s: '#8a5450', t: '#5e3232', T: '#381c1c', I: '#c09a48', i: '#7a5a20', e: '#ff2a20', E: '#ffb0a0', M: '#ffc0b0', m: '#d8402e', n: '#7a1a14' },
    },
  };
  // Abdunkeln für Gliedmaßen auf der lichtabgewandten Seite
  const SHADE = { H: 's', s: 'S', S: 'q', F: 'f', f: 'g', L: 'l', l: 'g', j: 'h', W: 'w', w: 'v', M: 'm', m: 'n' };
  const shadeRamp = (r) => r.map((ch) => SHADE[ch] || ch);

  /* ---------------- handgezeichnete Teile ---------------- */
  const PARTS = {
    player: {
      // Hörnerhelm, Gesicht nach rechts, Haar hinten. Anker: Halsansatz.
      head: { ax: 7, ay: 15, rows: [
        '.k..............k.',
        'kWk............kWk',
        'kwk............kwk',
        'kwWk...kkkk...kwWk',
        '.kwWkkkmMMMkkkwWk.',
        '.kvwWnmmmMMMMMwvk.',
        '..kvvnmmmmMMMMvk..',
        '..knnmmmmmmMMMnk..',
        '.knMnMnnMnnMnnMnk.',
        '..khhhSssssssk....',
        '..khhhSssSqesk....',
        '..khjhSsssssHsk...',
        '..khhhSssssSsk....',
        '..khhhqSsssSk.....',
        '.khhjhkqSSSk......',
        '.khhhhkqSsk.......',
        '.khjhhk...........',
        '..khhk............',
        '...kk.............',
      ] },
      // Rumpf mit Fell-Schulterstück, Brustriemen und Gürtel. Anker: Hüftmitte (Gürtelunterkante).
      torso: { ax: 9, ay: 14, rows: [
        '...kkkkkk..kkkkk..',
        '..kgFFfFFk.kSsHHk.',
        '.kgfFfFFfFkkSssHHk',
        'kgffFfFfFfgkSsssHk',
        'kgfgfFfgfgfkSssHHk',
        '.kggfgfgkLlSssHHsk',
        '..kqSSsssLlsssHHsk',
        '..kqSSssssLlSSSSsk',
        '..kqSssSssLlsHsHsk',
        '..kqSsssSSsLlsHssk',
        '..kqSssSssssLlHssk',
        '..kqqSssSSsssLlsSk',
        '..kllllllGGGlllllk',
        '..klLLLLLGyGLLLLlk',
        '...kkkkkkkkkkkkkk.',
      ] },
      // Fell-Lendenschurz. Anker: Mitte der Oberkante.
      loin: { ax: 7, ay: 0, rows: [
        '.kgfFfFFfFfFfgk.',
        '.kgffFfFfFfFffk.',
        '..kgfgffFfFfgk..',
        '..kgk.kgfFgk.k..',
        '......kgk.......',
      ] },
      // Lederschuh flach / mit gesenkter Spitze. Anker: Knöchel.
      foot: { ax: 2, ay: 0, rows: [
        'kLLLk..',
        'klLLLLk',
        'kkkkkkk',
      ] },
      footToe: { ax: 1, ay: 0, rows: [
        'kLLk',
        'klLLk',
        '.klLk',
        '..kk',
      ] },
      // Tritt: Sohle zeigt nach vorn
      footKick: { ax: 1, ay: 2, rows: [
        '.kk',
        'kLLk',
        'kLLk',
        'klLk',
        'klLk',
        '.kk.',
      ] },
    },
  };

  PARTS.ghoul = {
    // gebeugter Rumpf mit Wirbelhöckern; Anker: Hüfte
    body: { ax: 4, ay: 8, rows: [
      '.......kkkk.......',
      '.....kkGGGGkk.....',
      '....kGGgGgGGGkk...',
      '...kgGgggggGGGGk..',
      '..kdgggggggggGGGk.',
      '..kddggdgdgggggGk.',
      '.kDddddgdgggggggk.',
      '.kDDdddddddgggdk..',
      '.kcccDdddddddkk...',
      '.kcCccckkkkkk.....',
      '..kkkkk...........',
    ] },
    // Kopf mit geschlossenem / aufgerissenem Maul; Anker: Hals
    headClosed: { ax: 1, ay: 5, rows: [
      '..kkkk....',
      '.kGGGGkk..',
      'kgGGGeGGk.',
      'kggggGGGGk',
      'kdgggggggk',
      'kDdRWRWRk.',
      '.kDdddkk..',
      '..kkkk....',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '..kkkk....',
      '.kGGGGkk..',
      'kgGGGeGGk.',
      'kggggGGGGk',
      'kdggggggGk',
      'kDdWkWkWk.',
      'kDdRRRRRk.',
      '.kdWkWkWk.',
      '..kkkkkk..',
    ] },
  };
  PARTS.cultist = {
    // Kapuze, Öffnung nach rechts, glühende Augen; Anker: Mitte unten (Schulterlinie)
    hood: { ax: 6, ay: 11, rows: [
      '....kkkk......',
      '...kRRrrk.....',
      '..kRrrrrrk....',
      '.kRrrrrrrqk...',
      '.kRrrqqqqqrk..',
      'kRrrqkkkkkqk..',
      'kRrrqkkekekk..',
      'kRrrqkkkkkkk..',
      'kRrrrqkkkkqk..',
      'kRrrrrqqqqrk..',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  PARTS.archer = {
    // Totenschädel nach rechts, leuchtende Augenhöhle; Anker: Halswirbel
    skull: { ax: 3, ay: 8, rows: [
      '..kkkkk..',
      '.kwWWWWk.',
      'kwwWWWWWk',
      'kvwWWkkWk',
      'kvwWkekWk',
      'kvwwWkkWk',
      '.kvwwWWk.',
      '.kvWkWkWk',
      '..kkkkkk.',
    ] },
    // Brustkorb; Anker: Wirbelsäule unten
    ribs: { ax: 2, ay: 9, rows: [
      '.kkkkkk.',
      'kWkWWWwk',
      'kwkkkkWk',
      'kWkWWWwk',
      'kvkkkkwk',
      '.kWWWwk.',
      '.kvkkkk.',
      '..kWwk..',
      '..kwk...',
      '..kvk...',
    ] },
    pelvis: { ax: 3, ay: 1, rows: [
      '.kkkkk.',
      'kwWWWwk',
      'kvkkkvk',
      '.k...k.',
    ] },
  };
  PARTS.brute = {
    // Eisenhelm mit leuchtendem Sehschlitz; Anker: Hals
    helm: { ax: 5, ay: 11, rows: [
      '..kkkkkkk...',
      '.kIIIIIIik..',
      'kIIiiiiiijk.',
      'kIiiiiiiijk.',
      'kIikkkkkkkk.',
      'kIikEeeeeek.',
      'kIikkkkkkkk.',
      'kIiiiiiiijk.',
      'kiiiiiiiijk.',
      '.kjjjjjjjk..',
      '.ksSssSssk..',
      '..kkkkkkk...',
    ] },
    // Stachel-Schulterstück; Anker: Mitte
    pauldron: { ax: 5, ay: 4, rows: [
      '.k...k...k.',
      'kWk.kWk.kWk',
      'kWkkkWkkkWk',
      'kIIIIIIIIik',
      'kIiiiiiiiik',
      '.kiiiiiiijk',
      '..kjjjjjjk.',
      '...kkkkkk..',
    ] },
    // Eisengürtel und Lederschurz; Anker: Mitte oben
    belt: { ax: 11, ay: 0, rows: [
      'kIIIIIIIIIIIIIIIIIIIIIk',
      'kiiiiiiiiiIIIiiiiiiiijk',
      '.kkkkkkkkkkkkkkkkkkkkk.',
      '..klLLLLLLLLLLLLLLLlk..',
      '...klLLLLLLLLLLLLLlk...',
      '....klLLLLLLLLLLLlk....',
      '.....kkLLLLkkLLLkk.....',
      '.......kkkk..kkk.......',
    ] },
    boot: { ax: 4, ay: 0, rows: [
      '.kFFFFk...',
      'kFfffFFFk.',
      'kffffffffk',
      'kkkkkkkkkk',
    ] },
  };
  // Turmschild mit rotem Zeichen; Anker: Mitte
  const SHIELD_ROWS = (() => {
    const rows = ['.kkkkkk.', 'kmmmmMMk'];
    for (let i = 0; i < 22; i++) {
      if (i >= 8 && i <= 12) rows.push(['kmzXXXMk', 'kmXXxXXk', 'kmXxzxXk', 'kmXXxXXk', 'kmzXXXMk'][i - 8]);
      else if (i >= 2 && i <= 19) rows.push('kmzsXSMk');
      else rows.push('kmzssSMk');
    }
    rows.push('kmmmmMMk', '.kkkkkk.');
    return rows;
  })();
  const CRACK = [2, 3, 3, 4, 5, 4, 3, 3, 4, 5, 5, 4, 3, 4, 5, 6, 5, 4];
  const SHIELD_BROKEN = SHIELD_ROWS.map((r, i) => {
    const j = i - 4;
    if (j < 0 || j >= CRACK.length) return r;
    const c = CRACK[j];
    return r.slice(0, c) + 'k' + r.slice(c + 1, c + 2).replace(/[a-zA-Z]/, 'o') + r.slice(c + 2);
  });
  // Teil um 90° drehen (im Uhrzeigersinn) – verlustfrei
  function rot90(P) {
    const h = P.rows.length, w = Math.max(...P.rows.map((r) => r.length));
    const rows = [];
    for (let c = 0; c < w; c++) {
      let s = '';
      for (let r = h - 1; r >= 0; r--) s += P.rows[r][c] || '.';
      rows.push(s);
    }
    return { ax: h - 1 - P.ay, ay: P.ax, rows };
  }
  PARTS.shield = {
    shield: { ax: 4, ay: 13, rows: SHIELD_ROWS },
    broken: rot90({ ax: 4, ay: 13, rows: SHIELD_BROKEN }),
  };

  /* ---------------- Raster & Pinsel ---------------- */
  class Grid {
    constructor(w, h, ox, oy) {
      this.w = w; this.h = h; this.ox = ox; this.oy = oy;
      this.d = new Array(w * h).fill(null);
    }
    set(x, y, ch) {
      const c = Math.round(x) + this.ox, r = Math.round(y) + this.oy;
      if (c < 0 || r < 0 || c >= this.w || r >= this.h) return;
      this.d[r * this.w + c] = ch;
    }
  }

  function part(G, P, x, y, o = {}) {
    const ox = Math.round(x), oy = Math.round(y);
    P.rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        let ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        if (o.map && o.map[ch]) ch = o.map[ch];
        if (o.shade) ch = SHADE[ch] || ch;
        const cx = o.flip ? P.ax - c : c - P.ax;
        G.set(ox + cx, oy + r - P.ay, ch);
      }
    });
  }

  /**
   * Gliedmaßen-Kette: Segmente [a, b, radius, farbrampe(hell, mittel, dunkel)].
   * Erst alle Konturen, dann alle Füllungen – so entstehen keine Linien an den Gelenken.
   */
  function chain(G, segs, outline = true) {
    const fills = [];
    for (const [a, b, r, ramp] of segs) {
      const [x1, y1] = a, [x2, y2] = b;
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
      const len = Math.sqrt(L2);
      let nx = len > 1e-3 ? -dy / len : LIGHT[0], ny = len > 1e-3 ? dx / len : LIGHT[1];
      if (nx * LIGHT[0] + ny * LIGHT[1] < 0) { nx = -nx; ny = -ny; }
      const R = r + 1;
      const xa = Math.floor(Math.min(x1, x2) - R), xb = Math.ceil(Math.max(x1, x2) + R);
      const ya = Math.floor(Math.min(y1, y2) - R), yb = Math.ceil(Math.max(y1, y2) + R);
      for (let y = ya; y <= yb; y++) {
        for (let x = xa; x <= xb; x++) {
          const t = L2 > 1e-6 ? clamp(((x - x1) * dx + (y - y1) * dy) / L2, 0, 1) : 0;
          const ex = x - (x1 + t * dx), ey = y - (y1 + t * dy);
          const d = Math.hypot(ex, ey);
          if (d <= r) {
            const s = (ex * nx + ey * ny) / Math.max(0.8, r);
            fills.push([x, y, s > 0.34 ? ramp[0] : s < -0.4 ? ramp[2] : ramp[1]]);
          } else if (outline && d <= R) G.set(x, y, 'k');
        }
      }
    }
    for (const [x, y, ch] of fills) G.set(x, y, ch);
  }

  /* ---------------- Barbar ---------------- */
  const SK = ['H', 's', 'S'], FUR = ['F', 'f', 'g'], LEA = ['L', 'l', 'l'];
  const BLADE = ['B', 'b', 'c'], GOLD = ['G', 'G', 'y'];

  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const rnd = (p) => [Math.round(p[0]), Math.round(p[1])];

  // Bein aus Hüfte, Oberschenkelwinkel a (0 = senkrecht, + = nach vorn) und Kniebeugung
  function legPts(hip, a, bend) {
    const knee = add(hip, [Math.sin(a) * 8, Math.cos(a) * 8]);
    const sa = a - bend;
    const ankle = add(knee, [Math.sin(sa) * 7, Math.cos(sa) * 7]);
    return { hip, knee: rnd(knee), ankle: rnd(ankle), sa };
  }

  function drawLeg(G, P, leg, back, toe, foot) {
    const sk = back ? shadeRamp(SK) : SK, fur = back ? shadeRamp(FUR) : FUR;
    const mid = [lerp(leg.knee[0], leg.ankle[0], 0.4), lerp(leg.knee[1], leg.ankle[1], 0.4)];
    chain(G, [[leg.hip, leg.knee, 2.5, sk], [leg.knee, mid, 2.1, sk]]);
    chain(G, [[mid, leg.ankle, 2.6, fur]]);
    part(G, P[foot || (toe ? 'footToe' : 'foot')], leg.ankle[0], leg.ankle[1], { shade: back });
  }

  function drawArm(G, sh, elbow, hand, back) {
    const sk = back ? shadeRamp(SK) : SK, lea = back ? shadeRamp(LEA) : LEA;
    const cuff = [lerp(elbow[0], hand[0], 0.35), lerp(elbow[1], hand[1], 0.35)];
    chain(G, [[sh, elbow, 2.3, sk], [elbow, cuff, 2.0, sk]]);
    chain(G, [[cuff, hand, 2.1, lea]]);
  }

  function drawFist(G, hand, back) {
    chain(G, [[hand, hand, 1.8, back ? shadeRamp(SK) : SK]]);
  }

  function drawSwordPx(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const P = (d, side = 0) => [hand[0] + dx * d - dy * side, hand[1] + dy * d + dx * side];
    chain(G, [[P(2.5), P(19), 1.05, BLADE], [P(19), P(22), 0.55, BLADE]]);
    chain(G, [[P(1.5, -3), P(1.5, 3), 0.75, GOLD]]);
    chain(G, [[P(-3), P(0), 0.8, LEA]]);
    chain(G, [[P(-4), P(-4), 1.0, GOLD]]);
  }

  /**
   * Pose des Barbaren → Raster.
   * o: { lx, up (Oberkörper tiefer), legF/legB: [a, beugung], toeF/toeB, footF (Teilname),
   *      armF/armB: [ellbogen, hand] relativ zur Schulter, sword: Winkel | null,
   *      swordBehind, armBehind (Schwertarm hinter dem Körper), head: [dx, dy] }
   * Der tiefste Punkt (Fuß oder Knie) steht immer auf dem Boden.
   */
  function barbarian(G, o) {
    const P = PARTS.player;
    const lx = o.lx || 0, up = o.up || 0;
    let hipY = -19;
    const legF = legPts([2, hipY + 1], o.legF[0], o.legF[1]);
    const legB = legPts([-2, hipY + 1], o.legB[0], o.legB[1]);
    const bottom = Math.max(legF.ankle[1] + 2, legB.ankle[1] + 2, legF.knee[1] + 3, legB.knee[1] + 3);
    const shift = -1 - bottom;
    const S = (p) => [p[0], p[1] + shift];
    const mv = (lg) => ({ hip: S(lg.hip), knee: S(lg.knee), ankle: S(lg.ankle) });
    hipY += shift;
    const bodyY = hipY + up;

    const shF = [lx + 5, bodyY - 11], shB = [lx - 4, bodyY - 11];
    const armB = o.armB, armF = o.armF;
    const elB = add(shB, armB[0]), haB = add(shB, armB[1]);
    const elF = add(shF, armF[0]), haF = add(shF, armF[1]);
    const hd = o.head || [0, 0];
    const sword = () => { if (o.sword !== null && o.sword !== undefined) drawSwordPx(G, haF, o.sword); };
    const frontArm = () => { drawArm(G, shF, elF, haF, false); };

    if (o.armBehind) { sword(); frontArm(); drawFist(G, haF, false); }
    drawArm(G, shB, elB, haB, true);
    drawFist(G, haB, true);
    drawLeg(G, P, mv(legB), true, o.toeB);
    drawLeg(G, P, mv(legF), false, o.toeF, o.footF);
    part(G, P.torso, lx, bodyY);
    part(G, P.loin, lx, hipY + 1);
    part(G, P.head, lx + 1 + hd[0], bodyY - 14 + hd[1]);
    if (!o.armBehind) {
      if (o.swordBehind) sword();
      frontArm();
      if (!o.swordBehind) sword();
      drawFist(G, haF, false);
    }
  }

  /**
   * Pose in k Vierteldrehungen im Uhrzeigersinn gedreht (verlustfrei) und auf den Boden gestellt.
   * o.center: waagerecht um x = 0 zentrieren (+ o.dx), sonst nur um o.dx verschieben.
   */
  function rotated(G, pose, k, o = {}) {
    const T = new Grid(G.w, G.h, G.ox, G.oy);
    barbarian(T, pose);
    const pts = [];
    let minX = 1e9, maxX = -1e9, maxY = -1e9;
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) {
      const ch = T.d[r * T.w + c];
      if (ch === null) continue;
      let x = c - T.ox, y = r - T.oy;
      for (let i = 0; i < (k & 3); i++) [x, y] = [-y, x];
      pts.push([x, y, ch]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const dx = (o.dx || 0) - (o.center ? Math.round((minX + maxX) / 2) : 0), dy = -1 - maxY;
    for (const [x, y, ch] of pts) G.set(x + dx, y + dy, ch);
  }

  // am Boden liegender Barbar: gegen den Uhrzeigersinn gedreht, Kopf nach hinten
  function lying(G, pose) {
    rotated(G, pose, 3, { dx: 18 });
    drawSwordPx(G, [-12, -2], -0.06);      // fallengelassenes Schwert
  }

  // Ausweichrolle: Hechtsprung, dann eingerollt im Uhrzeigersinn (Vorwärtsrolle)
  const ROLL_DIVE = { lx: 5, up: 8, legF: [1.2, 2.3], legB: [-1.0, 0.25], toeB: true, head: [5, 6], armF: [[6, 3], [11, 5]], armB: [[5, 4], [9, 6]], sword: Math.PI + 0.35, swordBehind: true };
  const ROLL_TUCK = { lx: 4, up: 9, legF: [1.7, 2.9], legB: [1.3, 2.8], toeB: true, head: [4, 8], armF: [[5, 4], [8, 8]], armB: [[3, 5], [6, 8]], sword: Math.PI + 0.5, swordBehind: true };

  // Grundhaltung: Schwert schräg nach vorn oben
  const ARM_F_IDLE = [[3, 5], [5, 10]];
  const ARM_B_IDLE = [[-2, 6], [-2, 11]];
  const STANCE = { legF: [0.32, 0.3], legB: [-0.32, 0.12] };

  const RUN = [
    // [Vorderbein a, Beugung], [Hinterbein a, Beugung], Fußspitzen, Armschwung
    { legF: [0.75, 0.3], legB: [-0.6, 0.35], toeB: true, sw: 1 },
    { legF: [0.35, 0.15], legB: [-0.15, 1.5], toeB: true, sw: 0.4 },
    { legF: [-0.2, 0.2], legB: [0.5, 1.2], sw: -0.4 },
    { legF: [-0.6, 0.35], legB: [0.75, 0.3], toeF: true, sw: -1 },
    { legF: [-0.15, 1.5], legB: [0.35, 0.15], toeF: true, sw: -0.4 },
    { legF: [0.5, 1.2], legB: [-0.2, 0.2], sw: 0.4 },
  ];

  // Wirbel: Schwert in vier Richtungen um den Körper
  const WHIRL_POSES = [
    { armF: [[5, 1], [10, 2]], sword: 0.05 },                          // nach vorn
    { armF: [[4, 4], [7, 8]], sword: 0.8 },                            // nach unten
    { armF: [[-5, 1], [-10, 2]], sword: Math.PI - 0.05, armBehind: true },   // nach hinten
    { armF: [[2, -5], [3, -10]], sword: -Math.PI / 2 - 0.15 },         // nach oben
  ];

  const FRAMES = {
    player: {
      idle0: (G) => barbarian(G, { ...STANCE, armF: ARM_F_IDLE, armB: ARM_B_IDLE, sword: -0.6 }),
      idle1: (G) => barbarian(G, { ...STANCE, up: 1, armF: [[3, 5], [5, 9]], armB: [[-2, 5], [-2, 10]], sword: -0.62 }),
      jumpUp: (G) => barbarian(G, { legF: [1.0, 1.9], legB: [0.15, 1.5], toeB: true, armF: [[4, -1], [8, -4]], armB: [[-4, 3], [-7, 6]], sword: -0.95 }),
      fall: (G) => barbarian(G, { legF: [0.45, 0.6], legB: [-0.35, 0.9], toeF: true, toeB: true, armF: [[4, -2], [8, -5]], armB: [[-4, -1], [-8, -2]], sword: -0.75 }),
      // tief geduckt: Pfeile (31 px über dem Boden) fliegen über die Hörner hinweg
      crouch: (G) => barbarian(G, { lx: 3, up: 7, legF: [1.3, 2.5], legB: [-0.1, 2.3], toeB: true, head: [3, 6], armF: [[5, 1], [9, 2]], armB: [[0, 3], [3, 5]], sword: -0.2 }),
      slashWind: (G) => barbarian(G, { lx: -1, legF: [0.45, 0.35], legB: [-0.35, 0.15], armF: [[-1, -6], [-5, -10]], armB: [[1, 5], [4, 9]], sword: -2.3, swordBehind: true }),
      slashHit: (G) => barbarian(G, { lx: 2, legF: [0.8, 0.45], legB: [-0.6, 0.15], toeB: true, armF: [[6, 2], [11, 7]], armB: [[-4, 4], [-8, 7]], sword: 0.95 }),
      slashFollow: (G) => barbarian(G, { lx: 1, legF: [0.7, 0.4], legB: [-0.5, 0.15], armF: [[5, 4], [9, 9]], armB: [[-3, 5], [-6, 9]], sword: 0.35 }),
      kickWind: (G) => barbarian(G, { lx: -1, legF: [1.25, 2.1], legB: [-0.1, 0.1], armF: [[3, 3], [6, 0]], armB: [[-4, 3], [-8, 5]], sword: -1.1 }),
      kickHit: (G) => barbarian(G, { lx: -2, legF: [1.5, 0.05], legB: [-0.2, 0.15], footF: 'footKick', armF: [[3, 3], [5, -1]], armB: [[-4, 2], [-8, 3]], sword: -1.2 }),
      block: (G) => barbarian(G, { lx: -1, legF: [0.45, 0.4], legB: [-0.4, 0.15], armF: [[4, 4], [7, 2]], armB: [[-2, 6], [-1, 10]], sword: -1.5 }),
      hurt: (G) => barbarian(G, { lx: -2, legF: [0.5, 0.3], legB: [-0.25, 0.5], toeF: true, head: [-1, 0], armF: [[1, -5], [-1, -10]], armB: [[-5, -2], [-9, -4]], sword: -1.9, swordBehind: true }),
      dieFall: (G) => barbarian(G, { lx: -2, up: 2, legF: [1.4, 2.6], legB: [0.2, 2.5], toeB: true, head: [-1, 1], armF: [[3, 5], [6, 9]], armB: [[-4, 3], [-7, 7]], sword: 0.42 }),
      dieLie: (G) => lying(G, { legF: [0.5, 0.9], legB: [0.1, 0.3], armF: [[2, 6], [3, 11]], armB: [[-2, 6], [-1, 11]], sword: null }),
    },
  };
  RUN.forEach((r, i) => {
    FRAMES.player['run' + i] = (G) => barbarian(G, {
      lx: 1, legF: r.legF, legB: r.legB, toeF: r.toeF, toeB: r.toeB,
      armF: [[3, 5], [6, 9 - Math.round(r.sw)]],
      armB: [[-2 - Math.round(r.sw * 2), 5], [-2 - Math.round(r.sw * 4), 10 - Math.abs(Math.round(r.sw))]],
      sword: -0.75 + r.sw * 0.08,
    });
  });
  WHIRL_POSES.forEach((w, i) => {
    FRAMES.player['whirl' + i] = (G) => barbarian(G, { legF: [0.5, 0.5], legB: [-0.45, 0.3], armB: [[-4, 3], [-8, 5]], ...w });
  });
  FRAMES.player.roll0 = (G) => barbarian(G, ROLL_DIVE);
  for (let i = 1; i <= 3; i++) FRAMES.player['roll' + i] = (G) => rotated(G, ROLL_TUCK, i, { center: true });

  /* ---------------- Monster-Helfer ---------------- */
  function limbPts(hip, a, bend, l1, l2) {
    const knee = add(hip, [Math.sin(a) * l1, Math.cos(a) * l1]);
    const sa = a - bend;
    const ankle = add(knee, [Math.sin(sa) * l2, Math.cos(sa) * l2]);
    return { hip, knee: rnd(knee), ankle: rnd(ankle) };
  }
  const offY = (lg, s) => ({ hip: [lg.hip[0], lg.hip[1] + s], knee: [lg.knee[0], lg.knee[1] + s], ankle: [lg.ankle[0], lg.ankle[1] + s] });

  /* ---------------- Ghul ---------------- */
  const GH = ['G', 'g', 'd'], GHd = ['g', 'd', 'D'], CLAW = ['W', 'w', 'w'];

  function claws(G, el, hand) {
    const ang = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
    chain(G, [-0.6, 0, 0.6].map((d) => [hand, [hand[0] + Math.cos(ang + d) * 3.4, hand[1] + Math.sin(ang + d) * 3.4], 0.45, CLAW]));
  }

  function ghoulLeg(G, lg, ramp) {
    chain(G, [[lg.hip, lg.knee, 2.0, ramp], [lg.knee, lg.ankle, 1.4, ramp]]);
    chain(G, [[lg.ankle, add(lg.ankle, [3, 0]), 1.0, ramp]]);
    G.set(lg.ankle[0] + 4, lg.ankle[1] + 1, 'w');
  }

  /**
   * o: { legF/legB: [a, beugung], body: [dx, dy], sh: [dx, dy], head: [dx, dy], open, alert,
   *      armF/armB: [ellbogen, hand] relativ zur Schulter }
   */
  function ghoul(G, o) {
    const P = PARTS.ghoul;
    const lf = limbPts([2, -10], o.legF[0], o.legF[1], 5, 6);
    const lb = limbPts([-2, -10], o.legB[0], o.legB[1], 5, 6);
    const bottom = Math.max(lf.ankle[1] + 2, lb.ankle[1] + 2, lf.knee[1] + 3, lb.knee[1] + 3);
    const s = -1 - bottom;
    const bd = o.body || [0, 0];
    const hip = [bd[0], -11 + s + bd[1]];
    const sh = add(hip, add([9, -5], o.sh || [0, 0]));
    const shB = add(sh, [-3, 1]);
    const elB = add(shB, o.armB[0]), haB = add(shB, o.armB[1]);
    const elF = add(sh, o.armF[0]), haF = add(sh, o.armF[1]);

    chain(G, [[shB, elB, 1.6, GHd], [elB, haB, 1.4, GHd]]);
    claws(G, elB, haB);
    ghoulLeg(G, offY(lb, s), GHd);
    ghoulLeg(G, offY(lf, s), GH);
    part(G, P.body, hip[0], hip[1]);
    const hd = add(hip, add([12, -5], o.head || [0, 0]));
    part(G, o.open ? P.headOpen : P.headClosed, hd[0], hd[1], o.alert ? { map: { e: 'E' } } : {});
    chain(G, [[sh, elF, 1.7, GH], [elF, haF, 1.5, GH]]);
    claws(G, elF, haF);
  }

  const GHOUL_WALK = [
    { legF: [0.7, 1.5], legB: [-0.35, 1.0], sw: 1 },
    { legF: [0.25, 1.3], legB: [0.1, 1.7], sw: 0.3 },
    { legF: [-0.35, 1.0], legB: [0.7, 1.5], sw: -1 },
    { legF: [0.1, 1.7], legB: [0.25, 1.3], sw: -0.3 },
  ];
  FRAMES.ghoul = {
    windup: (G) => ghoul(G, { legF: [0.95, 2.0], legB: [-0.2, 1.8], body: [-1, 1], sh: [-1, -2], head: [-1, -3], open: true, alert: true, armF: [[1, -6], [-1, -12]], armB: [[0, -5], [-3, -10]] }),
    attack: (G) => ghoul(G, { legF: [0.15, 0.3], legB: [-0.9, 0.35], body: [2, -1], head: [2, -2], open: true, alert: true, armF: [[6, 2], [13, 4]], armB: [[5, 4], [11, 6]] }),
    recover: (G) => ghoul(G, { legF: [0.6, 1.7], legB: [-0.3, 1.5], body: [0, 1], head: [1, 2], armF: [[3, 5], [6, 10]], armB: [[2, 5], [4, 10]] }),
    stagger: (G) => ghoul(G, { legF: [0.0, 1.0], legB: [-0.6, 0.8], body: [-2, 0], sh: [-2, -1], head: [-2, -3], open: true, armF: [[-3, -2], [-7, -5]], armB: [[-4, 0], [-8, -2]] }),
  };
  GHOUL_WALK.forEach((w, i) => {
    FRAMES.ghoul['walk' + i] = (G) => ghoul(G, {
      legF: w.legF, legB: w.legB, head: [0, Math.abs(w.sw) > 0.5 ? 0 : -1],
      armF: [[2 + Math.round(w.sw * 2), 5], [5 + Math.round(w.sw * 3), 9]],
      armB: [[2 - Math.round(w.sw * 2), 5], [4 - Math.round(w.sw * 3), 9]],
    });
  });

  /* ---------------- Kultist ---------------- */
  // Robe Zeile für Zeile: Lichtkante rechts, Schatten links, Falten, rote Borten
  function robe(G, o) {
    const top = -26, hem = -2, lean = o.lean || 0, sway = o.sway || 0;
    for (let y = top; y <= hem; y++) {
      const t = (y - top) / (hem - top);
      const hw = Math.round(lerp(5.5, 9.5, t));
      const cx = Math.round(lean * (1 - t) + sway * t * t);
      const x0 = cx - hw, x1 = cx + hw;
      const f1 = cx + Math.round(lerp(-1, -4, t) + sway * t * 0.6), f2 = cx + Math.round(lerp(1, 4, t));
      for (let x = x0; x <= x1; x++) {
        let ch;
        if (x === x0 || x === x1 || y === top || y === hem) ch = 'k';
        else if (y === -18 || y === -17 || y === -4) ch = x >= x1 - 3 ? 'B' : 'b';
        else if (x >= x1 - 2) ch = 'R';
        else if (x <= x0 + 2) ch = 'q';
        else if (t > 0.3 && x === f1) ch = 'q';
        else if (t > 0.4 && x === f2) ch = 'R';
        else ch = 'r';
        G.set(x, y, ch);
      }
    }
  }

  function sickle(G, sh, wa) {
    const hand = add(sh, [Math.cos(wa) * 10, Math.sin(wa) * 10]);
    chain(G, [[sh, hand, 1.7, ['r', 'q', 'q']]]);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha);
    const end = add(hand, [dx * 8, dy * 8]);
    chain(G, [[add(hand, [-dx * 2, -dy * 2]), end, 0.9, ['L', 'l', 'l']]]);
    // Klinge: Bogen um einen Punkt neben dem Griffende
    const cx = end[0] - dy * 4.5, cy = end[1] + dx * 4.5;
    const a0 = Math.atan2(end[1] - cy, end[0] - cx);
    const pts = [];
    for (let i = 0; i <= 6; i++) { const a = a0 - (i / 6) * 3.0; pts.push([cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5]); }
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1], i < 4 ? 0.9 : 0.55, ['W', 'w', 'w']]);
    chain(G, segs);
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }

  /** o: { step (-1…1), sway, lean, wa (Sichelwinkel), alert, handF } */
  function cultist(G, o) {
    const st = o.step || 0, lean = o.lean || 0;
    chain(G, [[[-4 + st * 3, -2], [-1 + st * 3, -2], 1.3, ['r', 'q', 'q']]]);
    chain(G, [[[2 - st * 3, -2], [5 - st * 3, -2], 1.3, ['R', 'r', 'q']]]);
    sickle(G, [lean - 3, -23], o.wa);
    robe(G, o);
    part(G, PARTS.cultist.hood, lean, -25, o.alert ? { map: { e: 'E' } } : {});
    const shF = [lean + 3, -22], hand = add(shF, o.handF || [5, 7]);
    chain(G, [[shF, hand, 1.7, ['R', 'r', 'q']]]);
    chain(G, [[hand, hand, 1.4, ['r', 'q', 'q']]]);
  }

  FRAMES.cultist = {
    windup: (G) => cultist(G, { lean: -1, wa: -2.3, alert: true, handF: [2, 6] }),
    attack: (G) => cultist(G, { lean: 2, sway: -1, wa: 0.55, alert: true, step: 0.6, handF: [3, 7] }),
    recover: (G) => cultist(G, { lean: 1, wa: 0.95, handF: [3, 8] }),
    stagger: (G) => cultist(G, { lean: -2, sway: 1, wa: -0.4, step: -0.5, handF: [1, 5] }),
  };
  [0, 1, 0, -1].forEach((st, i) => {
    FRAMES.cultist['walk' + i] = (G) => cultist(G, { step: st, sway: -st, wa: 2.15 - st * 0.12 });
  });

  /* ---------------- Skelettschütze ---------------- */
  const BONE = ['W', 'w', 'v'], BONEd = ['w', 'v', 'V'];

  // zerrissener Umhang hinter dem Rücken
  function cloak(G, x, y, flap) {
    for (let r = 0; r < 19; r++) {
      const w = Math.round(2 + r * 0.42 + (r > 10 ? flap : 0));
      const x0 = x - w, x1 = x;
      for (let c = x0; c <= x1; c++) {
        const tatter = r > 13 && ((c * 7 + r * 3) % 5 === 0 || (r > 16 && (c * 5) % 3 !== 0));
        if (tatter) continue;
        const edge = c === x0 || c === x1 || r === 0 || r === 18;
        G.set(c, y + r, edge ? 'k' : c >= x1 - 1 ? 'C' : c <= x0 + 1 ? 'd' : 'c');
      }
    }
  }

  function bow(G, cx, cy, pull, nocked) {
    const R = 12, pts = [];
    for (let i = 0; i <= 8; i++) { const a = -1.15 + (i / 8) * 2.3; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
    const segs = [];
    for (let i = 0; i < 8; i++) segs.push([pts[i], pts[i + 1], i === 0 || i === 7 ? 0.7 : 1.0, ['B', 'b', 'b']]);
    chain(G, segs);
    const top = pts[0], bot = pts[8];
    const sx = top[0] - pull * 8, sy = cy;
    chain(G, [[top, [sx, sy], 0.45, ['s', 's', 's']], [[sx, sy], bot, 0.45, ['s', 's', 's']]], false);
    if (nocked) {
      chain(G, [[[sx, sy], [sx + 17, sy], 0.45, ['a', 'a', 'a']]], false);
      chain(G, [[[sx + 17, sy], [sx + 20, sy], 0.8, ['t', 't', 't']]]);
      G.set(sx - 1, sy - 1, 'f'); G.set(sx - 1, sy + 1, 'f'); G.set(sx, sy - 1, 'f'); G.set(sx, sy + 1, 'f');
    }
    return [sx, sy];
  }

  /** o: { legF/legB, pull (0…1), nocked, lean, alert, flap, bowArm: [ellbogen] } */
  function archer(G, o) {
    const P = PARTS.archer, lean = o.lean || 0;
    const lf = limbPts([1, -17], o.legF[0], o.legF[1], 8, 7);
    const lb = limbPts([-1, -17], o.legB[0], o.legB[1], 8, 7);
    const s = -1 - Math.max(lf.ankle[1] + 1, lb.ankle[1] + 1);
    const hipY = -17 + s;
    cloak(G, lean - 1, hipY - 15, o.flap || 0);
    const by = -ARROW.height / 2;
    const sh = [lean + 1, hipY - 13];
    // Zieharm (hinten) zur Sehne
    const leg = (lg, ramp) => {
      const L2 = offY(lg, s);
      chain(G, [[L2.hip, L2.knee, 1.3, ramp], [L2.knee, L2.ankle, 1.1, ramp]]);
      chain(G, [[L2.ankle, add(L2.ankle, [3, 0]), 0.8, ramp]]);
    };
    leg(lb, BONEd);
    leg(lf, BONE);
    part(G, P.pelvis, lean * 0.5, hipY);
    chain(G, [[[lean * 0.5, hipY], [lean, hipY - 5], 0.8, BONE]]);
    part(G, P.ribs, lean, hipY - 4);
    part(G, P.skull, lean + 1, hipY - 14, o.alert ? { map: { e: 'E' } } : {});
    const grip = [lean + 17, by];
    const string = bow(G, lean + 5, by, o.pull || 0, o.nocked);
    const elB = add(sh, [3, 2]);
    chain(G, [[sh, elB, 1.1, BONEd], [elB, string, 1.0, BONEd]]);
    const elF = add(sh, o.bowArm || [7, -1]);
    chain(G, [[sh, elF, 1.2, BONE], [elF, grip, 1.1, BONE]]);
    chain(G, [[grip, grip, 1.2, BONE]]);
  }

  FRAMES.archer = {
    draw0: (G) => archer(G, { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 0.35, nocked: true, alert: true }),
    draw1: (G) => archer(G, { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 0.7, nocked: true, alert: true, lean: -1 }),
    draw2: (G) => archer(G, { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 1, nocked: true, alert: true, lean: -1 }),
    shoot: (G) => archer(G, { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: -0.15, lean: 1, flap: 1 }),
    stagger: (G) => archer(G, { legF: [0.1, 0.3], legB: [-0.55, 0.3], pull: 0, lean: -2, flap: 2 }),
  };
  [[0.55, 0.2, -0.45, 0.25], [0.2, 0.15, -0.1, 0.9], [-0.45, 0.25, 0.55, 0.2], [-0.1, 0.9, 0.2, 0.15]].forEach((w, i) => {
    FRAMES.archer['walk' + i] = (G) => archer(G, { legF: [w[0], w[1]], legB: [w[2], w[3]], pull: 0, flap: i % 2 });
  });

  /* ---------------- Brut ---------------- */
  const BR = ['S', 's', 't'], BRd = ['s', 't', 'T'];

  // massiger Rumpf Zeile für Zeile: Schatten links, Licht rechts, Bauch, Eisenriemen
  function bruteTorso(G, hipY, lean) {
    const top = hipY - 23, bot = hipY;
    for (let y = top; y <= bot; y++) {
      const t = (y - top) / (bot - top);
      let x0 = Math.round(lerp(-12, -10, t) + lean * (1 - t)), x1 = Math.round(lerp(16, 11, t) + lean * (1 - t));
      if (y === top) { x0 += 5; x1 -= 4; } else if (y === top + 1) { x0 += 2; x1 -= 2; } else if (y === top + 2) { x0 += 1; x1 -= 1; }
      for (let x = x0; x <= x1; x++) {
        const u = (x - x0) / (x1 - x0);
        let ch = x === x0 || x === x1 || y === top ? 'k' : u < 0.16 ? 'T' : u < 0.38 ? 't' : u > 0.84 ? 'S' : 's';
        const bx = (x - (lean * 0.3 + 4)) / 7.5, byy = (y - (hipY - 8)) / 6.5;
        if (ch !== 'k' && bx * bx + byy * byy < 1) ch = bx > 0.25 && byy < 0.3 ? 'S' : 's';
        if (ch !== 'k' && bx * bx + byy * byy >= 1 && bx * bx + byy * byy < 1.25 && byy > 0) ch = 't';
        G.set(x, y, ch);
      }
    }
    // Eisenriemen schräg über die Brust
    const a = [lean - 9, top + 3], b = [lean + 11, bot - 4];
    chain(G, [[a, b, 1.3, ['I', 'i', 'j']]]);
    G.set(Math.round(lerp(a[0], b[0], 0.3)), Math.round(lerp(a[1], b[1], 0.3)), 'W');
    G.set(Math.round(lerp(a[0], b[0], 0.65)), Math.round(lerp(a[1], b[1], 0.65)), 'W');
  }

  // Hackbeil: Klinge als gedrehtes Rechteck, Schneide unten hell
  function cleaver(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;   // n zeigt zur Schneide
    chain(G, [[add(hand, [-dx * 4, -dy * 4]), add(hand, [dx * 6, dy * 6]), 1.0, ['L', 'l', 'l']]]);
    const L0 = 5, L1 = 30, W0 = -6, W1 = 3;
    const xs = [], ys = [];
    for (const l of [L0, L1]) for (const w of [W0, W1]) { xs.push(hand[0] + dx * l + nx * w); ys.push(hand[1] + dy * l + ny * w); }
    const xa = Math.floor(Math.min(...xs)) - 2, xb = Math.ceil(Math.max(...xs)) + 2;
    const ya = Math.floor(Math.min(...ys)) - 2, yb = Math.ceil(Math.max(...ys)) + 2;
    const fills = [];
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x - hand[0], py = y - hand[1];
      const l = px * dx + py * dy, w = px * nx + py * ny;
      const wTop = l > L1 - 4 ? W0 + (l - (L1 - 4)) * 1.2 : W0;     // abgeschrägte Spitze
      const inside = l >= L0 && l <= L1 && w >= wTop && w <= W1;
      const ring = l >= L0 - 1 && l <= L1 + 1 && w >= wTop - 1 && w <= W1 + 1;
      if (inside) fills.push([x, y, w > W1 - 1.2 ? 'M' : w < W0 + 1.5 ? 'n' : 'm']);
      else if (ring) G.set(x, y, 'k');
    }
    for (const [x, y, ch] of fills) G.set(x, y, ch);
  }

  /** o: { legF/legB, lean, aa (Armwinkel), armB: [ellbogen, hand], alert } */
  function brute(G, o) {
    const P = PARTS.brute, lean = o.lean || 0;
    const lf = limbPts([5, -24], o.legF[0], o.legF[1], 11, 10);
    const lb = limbPts([-5, -24], o.legB[0], o.legB[1], 11, 10);
    const s = -1 - Math.max(lf.ankle[1] + 3, lb.ankle[1] + 3);
    const hipY = -24 + s;
    const shB = [lean - 9, hipY - 19], shF = [lean + 11, hipY - 19];
    const elB = add(shB, o.armB[0]), haB = add(shB, o.armB[1]);
    chain(G, [[shB, elB, 3.2, BRd], [elB, haB, 2.8, BRd]]);
    chain(G, [[haB, haB, 2.6, BRd]]);
    const leg = (lg, ramp, back) => {
      const L2 = offY(lg, s);
      chain(G, [[L2.hip, L2.knee, 3.6, ramp], [L2.knee, L2.ankle, 3.1, ramp]]);
      part(G, P.boot, L2.ankle[0], L2.ankle[1], back ? { map: { F: 'f' } } : {});
    };
    leg(lb, BRd, true);
    leg(lf, BR, false);
    part(G, P.belt, lean * 0.3, hipY - 1);
    bruteTorso(G, hipY - 1, lean);
    part(G, P.helm, lean + 5, hipY - 24, o.alert ? { map: { e: 'E', E: 'E' } } : {});
    const aa = o.aa, hand = add(shF, [Math.cos(aa) * 14, Math.sin(aa) * 14]);
    const el = add(shF, [Math.cos(aa) * 7 + Math.sin(aa) * 2, Math.sin(aa) * 7 - Math.cos(aa) * 2]);
    if (o.bladeBehind) cleaver(G, hand, aa - 0.4);
    chain(G, [[shF, el, 3.3, BR], [el, hand, 2.9, BR]]);
    if (!o.bladeBehind) cleaver(G, hand, aa - 0.4);
    chain(G, [[hand, hand, 2.6, BR]]);
    part(G, P.pauldron, shF[0], shF[1] - 1);
  }

  FRAMES.brute = {
    windup0: (G) => brute(G, { legF: [0.35, 0.25], legB: [-0.3, 0.1], lean: -1, aa: -0.7, armB: [[-3, 7], [-1, 13]], alert: true }),
    windup1: (G) => brute(G, { legF: [0.4, 0.3], legB: [-0.35, 0.1], lean: -2, aa: -2.2, armB: [[-2, 7], [1, 12]], alert: true, bladeBehind: true }),
    attack: (G) => brute(G, { legF: [0.6, 0.45], legB: [-0.5, 0.1], lean: 3, aa: 0.75, armB: [[-4, 8], [-6, 15]], alert: true }),
    recover: (G) => brute(G, { legF: [0.5, 0.4], legB: [-0.4, 0.1], lean: 2, aa: 1.1, armB: [[-4, 8], [-5, 15]] }),
    stagger: (G) => brute(G, { legF: [0.25, 0.2], legB: [-0.5, 0.35], lean: -3, aa: -0.3, armB: [[-5, 5], [-10, 8]] }),
  };
  [[0.4, 0.2, -0.3, 0.15], [0.15, 0.1, 0.0, 0.7], [-0.3, 0.15, 0.4, 0.2], [0.0, 0.7, 0.15, 0.1]].forEach((w, i) => {
    FRAMES.brute['walk' + i] = (G) => brute(G, {
      legF: [w[0], w[1]], legB: [w[2], w[3]], lean: i % 2, aa: 0.9 + (i % 2) * 0.08,
      armB: [[-3 + (i === 2 ? 2 : i === 0 ? -2 : 0), 8], [-2 + (i === 2 ? 3 : i === 0 ? -3 : 0), 14]],
    });
  });

  // Schild als eigene Ebene über dem Kultisten
  FRAMES.shield = {
    up: (G) => part(G, PARTS.shield.shield, 9, -16),
    aside: (G) => part(G, PARTS.shield.shield, -2, -19),
    broken: (G) => part(G, PARTS.shield.broken, 7, -7),
  };

  /* ---------------- Export: Bögen im festen Raster ---------------- */
  const COLS = 8, MARGIN = 2;
  // Dateinamen der Farbvarianten pro Figur (Basis + Variante)
  const VARIANT_FILES = {
    player: { glow: 'player-glow.png' },
    ghoul: { elite: 'ghoul-elite.png' },
    cultist: { elite: 'cultist-elite.png' },
    shield: { elite: 'shield-elite.png' },
    archer: { elite: 'archer-elite.png' },
    brute: { elite: 'brute-elite.png', rage: 'brute-rage.png', eliteRage: 'brute-elite-rage.png' },
  };

  function rasterize(fn) {
    const G = new Grid(160, 128, 80, 112);
    fn(G);
    let x0 = G.w, x1 = -1, y0 = G.h, y1 = -1;
    for (let r = 0; r < G.h; r++) for (let c = 0; c < G.w; c++) {
      if (G.d[r * G.w + c] === null) continue;
      if (c < x0) x0 = c; if (c > x1) x1 = c; if (r < y0) y0 = r; if (r > y1) y1 = r;
    }
    if (x1 < 0) { x0 = x1 = G.ox; y0 = y1 = G.oy - 1; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const cells = [];
    for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) cells.push(G.d[r * G.w + c]);
    return { w, h, ax: G.ox - x0, ay: G.oy - y0, cells };
  }

  const roundUp8 = (v) => Math.ceil(v / 8) * 8;
  const cache = {};

  // Raster, Zellgröße und Fußpunkt einer Figur (gemeinsam für alle Bilder)
  function layout(type) {
    if (cache[type]) return cache[type];
    const names = Object.keys(FRAMES[type]);
    const imgs = names.map((n) => rasterize(FRAMES[type][n]));
    let left = 0, right = 0, up = 0, down = 0;
    for (const im of imgs) {
      left = Math.max(left, im.ax); right = Math.max(right, im.w - im.ax);
      up = Math.max(up, im.ay); down = Math.max(down, im.h - im.ay);
    }
    const cw = roundUp8(left + right + MARGIN * 2), ch = roundUp8(up + down + MARGIN * 2);
    const fx = MARGIN + left + Math.floor((cw - (left + right + MARGIN * 2)) / 2);
    const fy = ch - MARGIN - down;
    const cols = Math.min(COLS, names.length);
    cache[type] = { names, imgs, cell: [cw, ch], foot: [fx, fy], cols, rows: Math.ceil(names.length / cols) };
    return cache[type];
  }

  function palette(type, variant) {
    return variant && variant !== 'normal' ? { ...PAL[type], ...(VARIANTS[type] || {})[variant] } : PAL[type];
  }

  // Bogen als Canvas (1 Pixel = 1 Weltpixel)
  function sheet(type, variant = 'normal') {
    const Lt = layout(type), pal = palette(type, variant);
    const cv = document.createElement('canvas');
    cv.width = Lt.cols * Lt.cell[0]; cv.height = Lt.rows * Lt.cell[1];
    const c = cv.getContext('2d');
    Lt.imgs.forEach((im, i) => {
      const ox = (i % Lt.cols) * Lt.cell[0] + Lt.foot[0] - im.ax;
      const oy = Math.floor(i / Lt.cols) * Lt.cell[1] + Lt.foot[1] - im.ay;
      for (let r = 0; r < im.h; r++) for (let col = 0; col < im.w; col++) {
        const ch = im.cells[r * im.w + col];
        if (ch === null) continue;
        c.fillStyle = pal[ch] || '#ff00ff';
        c.fillRect(ox + col, oy + r, 1, 1);
      }
    });
    return cv;
  }

  // Zeichenvorlage: Bogen vergrößert, Raster, Bildnamen, Fußpunkt markiert
  function guide(type, scale = 4) {
    const Lt = layout(type), src = sheet(type);
    const lab = 12;
    const cv = document.createElement('canvas');
    cv.width = src.width * scale; cv.height = Lt.rows * (Lt.cell[1] * scale + lab);
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#1e1826'; c.fillRect(0, 0, cv.width, cv.height);
    Lt.names.forEach((n, i) => {
      const col = i % Lt.cols, row = Math.floor(i / Lt.cols);
      const x = col * Lt.cell[0] * scale, y = row * (Lt.cell[1] * scale + lab);
      c.fillStyle = (col + row) % 2 ? '#2a2234' : '#241e2e';
      c.fillRect(x, y, Lt.cell[0] * scale, Lt.cell[1] * scale);
      c.drawImage(src, col * Lt.cell[0], row * Lt.cell[1], Lt.cell[0], Lt.cell[1], x, y, Lt.cell[0] * scale, Lt.cell[1] * scale);
      c.strokeStyle = '#4a3e58'; c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, Lt.cell[0] * scale - 1, Lt.cell[1] * scale - 1);
      // Bodenlinie und Fußpunkt
      c.fillStyle = 'rgba(120,200,255,0.5)';
      c.fillRect(x, y + Lt.foot[1] * scale, Lt.cell[0] * scale, 1);
      c.fillStyle = '#ff4060';
      c.fillRect(x + Lt.foot[0] * scale, y + Lt.foot[1] * scale - 3, scale, 6);
      c.fillStyle = '#d8c8b0'; c.font = '10px monospace';
      c.fillText(`${i}: ${n}`, x + 3, y + Lt.cell[1] * scale + 10);
    });
    return cv;
  }

  function manifest(type) {
    const Lt = layout(type);
    return { sheet: `${type}.png`, cell: Lt.cell, foot: Lt.foot, cols: Lt.cols, frames: Lt.names, variants: VARIANT_FILES[type] || {} };
  }

  // Inhalt von assets/sprites/manifest.js
  function manifestJs() {
    const types = Object.keys(FRAMES);
    const lines = types.map((t) => {
      const m = manifest(t);
      return `  ${t}: {\n    sheet: '${m.sheet}', cell: [${m.cell.join(', ')}], foot: [${m.foot.join(', ')}], cols: ${m.cols},\n` +
        `    frames: [${m.frames.map((f) => `'${f}'`).join(', ')}],\n` +
        `    variants: { ${Object.entries(m.variants).map(([k, v]) => `${k}: '${v}'`).join(', ')} },\n  },`;
    });
    return `'use strict';

/* =========================================================
   Sprite-Manifest – beschreibt die Bögen in diesem Ordner.
   Erzeugt von tools/sprite-export.html; von Hand anpassbar.

   Jeder Bogen ist ein Raster aus gleich großen Zellen (cell = [Breite, Höhe]),
   zeilenweise in der Reihenfolge von frames, cols Zellen pro Zeile.
   foot = Fußpunkt in jeder Zelle (Boden, Mitte zwischen den Füßen).
   1 Bildpixel = 1 Weltpixel. Alle Figuren schauen nach rechts.
   variants: optionale Farbvarianten mit demselben Raster; fehlt eine
   Datei, nimmt das Spiel den normalen Bogen.
   ========================================================= */

const SPRITE_MANIFEST = {
${lines.join('\n')}
};
`;
  }

  // Alle zu exportierenden Dateien: [{ name, canvas }] (Bögen + Vorlagen)
  function files() {
    const out = [];
    for (const t of Object.keys(FRAMES)) {
      out.push({ name: `${t}.png`, canvas: sheet(t) });
      for (const [v, file] of Object.entries(VARIANT_FILES[t] || {})) out.push({ name: file, canvas: sheet(t, v) });
      out.push({ name: `guides/${t}-guide.png`, canvas: guide(t) });
    }
    return out;
  }

  return { types: () => Object.keys(FRAMES), layout, sheet, guide, manifest, manifestJs, files };
})();
