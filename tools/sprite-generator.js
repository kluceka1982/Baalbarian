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
  // Axt-Barbar: dieselben Farbbuchstaben wie der Schwert-Barbar (Abdunkeln & Glüh-Variante greifen),
  // aber wettergegerbte Haut, Wolfsfell, dunkles Eisen und Knochen; dazu Eisengürtel, Kriegsbemalung, Holzschaft
  PAL.axeman = {
    k: '#140a0a',
    H: '#d89a70', s: '#a86a48', S: '#74422c', q: '#45241a',    // Haut
    h: '#4a1e12', j: '#7a3418',                                // Bart
    F: '#7a7064', f: '#4e443c', g: '#2a2420',                  // Wolfsfell
    L: '#5e3a22', l: '#36200f',                                // Leder
    G: '#c89a50', y: '#7a5a28',                                // Bronze
    M: '#a4aab4', m: '#5e6470', n: '#33363e',                  // dunkles Eisen (Helm, Schulterstück)
    W: '#f0e6cc', w: '#c4b48a', v: '#7c6a48',                  // Hörner & Knochen
    e: '#ff5a2a',                                              // glühender Sehschlitz
    B: '#f4f6fa', b: '#aab4c4', c: '#5c6678',                  // Axtblatt
    I: '#6a6e78', i: '#3c3f48',                                // Eisengürtel
    R: '#b0201a',                                              // Kriegsbemalung
    T: '#8a6038', t: '#56391e',                                // Holzschaft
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
    axeman: {
      glow: { B: '#fffbe8', b: '#ffd88a', c: '#e88a30' },       // Axtblatt glüht bei voller Energie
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

  // Axt-Barbar: martialischer – Eisen-Schädelhelm mit gewaltigen Hörnern, Bart, Kriegsbemalung,
  // gekreuzte Riemen, Eisengürtel mit Schädelschnalle, Stachel-Schulterstück
  PARTS.axeman = {
    // geschlossener Helm mit glühendem Sehschlitz, Nasenschutz, Bart darunter. Anker: Halsansatz.
    head: { ax: 8, ay: 15, rows: [
      'kk..................kk',
      'kWk................kWk',
      '.kWk..............kWk.',
      '.kwWk............kWwk.',
      '..kwWk...kkkkk..kWwk..',
      '..kvwWkkkmMMMMkkWwvk..',
      '...kvwnmmmMMMMMnwvk...',
      '...kvvnmmmmMMMMMnvk...',
      '....knmmmmmmMMMMMk....',
      '....knmmmmmkkkkkMk....',
      '....knmmmmkeeeeekk....',
      '....knmmmmmkkMkkMk....',
      '....knnmmmmmmMmmnk....',
      '....knnnnnnnnMnnk.....',
      '....khhhkSsssskk......',
      '...khjhhhhhjhhhk......',
      '...khhjhhhjhhhk.......',
      '...kjhhkkhhjhk........',
      '....kjk..khhk.........',
      '....khk...kjk.........',
      '.....k.....k..........',
    ] },
    // breiter Rumpf: Fell über dem Rücken, Bemalung, gekreuzte Riemen, Eisengürtel. Anker: Hüftmitte.
    torso: { ax: 10, ay: 14, rows: [
      '...kkkkkkk..kkkkkk..',
      '..kgFFfFFFk.kSWsWHWk',
      '.kgfFfFFfFFkkSssHHHk',
      'kgffFfFfFfgkSRRsHRHk',
      'kgfgfFfgfgfkSssRsHHk',
      '.kggfgfgkLlSssssHHsk',
      '..kqSRsssLlsssRHHHsk',
      '..kqSRssssLlSSSRHHsk',
      '..kqSssSsLlLlssHHHsk',
      '..kqSssSLlssLlsHsHsk',
      '..kqSssLlsSsssLlHssk',
      '..kqqSLlsSSssssLlsSk',
      '..kIIIIIIIWWIIIIIIIk',
      '..kiIIIIIWkWkIIIIIik',
      '...kkkkkkkkkkkkkkkk.',
    ] },
    // Wolfsfell mit Eisenplatten. Anker: Mitte der Oberkante.
    loin: { ax: 8, ay: 0, rows: [
      '.kgfFfFFfFfFfFgk.',
      '.kgffFkIkfFkIkfk.',
      '..kgfkIIkFfkIIkk.',
      '..kgfkiikgfkiik..',
      '..kgk.kk.kgk.kk..',
      '.......kgk.......',
    ] },
    // Fellstiefel. Anker: Knöchel.
    foot: { ax: 2, ay: 0, rows: [
      'kfFfk..',
      'kgfFFFk',
      'kkkkkkk',
    ] },
    footToe: { ax: 1, ay: 0, rows: [
      'kfFk',
      'kgfFk',
      '.kgFk',
      '..kk',
    ] },
    footKick: { ax: 1, ay: 2, rows: [
      '.kk',
      'kfFk',
      'kfFk',
      'kgFk',
      'kgFk',
      '.kk.',
    ] },
    // Stachel-Schulterstück über der vorderen Schulter. Anker: Schultergelenk.
    pauldron: { ax: 4, ay: 3, rows: [
      '.k..k..k.',
      'kWkkWkkWk',
      'kMMMMMMmk',
      'kMMMmmmnk',
      '.kmmmmnk.',
      '..knnnk..',
      '...kkk...',
    ] },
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
   * Zweihändige Kriegsaxt: langer Holzschaft (Hand im unteren Teil), großes halbmondförmiges Blatt
   * auf der Schlagseite (in Drehrichtung, d. h. +90° zum Schaft) und ein Dorn auf der Rückseite.
   * Blatt aus B/b/c → die Glüh-Variante färbt die Schneide.
   */
  const HAFT = ['T', 't', 't'], IRON = ['M', 'm', 'n'];
  function drawAxePx(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const P = (d, side = 0) => [hand[0] + dx * d - dy * side, hand[1] + dy * d + dx * side];
    const HC = 19, HL = 6.5, WMAX = 8;          // Blattmitte auf dem Schaft, halbe Blattlänge, Ausladung
    const width = (d) => {
      const q = (d - HC) / HL;
      return Math.abs(q) > 1 ? -1 : 2.5 + (WMAX - 2.5) * Math.sqrt(1 - q * q);
    };
    // Blatt und Dorn pixelweise im gedrehten Koordinatensystem (d entlang des Schafts, s seitlich)
    const fills = new Map();
    const x0 = Math.floor(hand[0] - 34), x1 = Math.ceil(hand[0] + 34);
    const y0 = Math.floor(hand[1] - 34), y1 = Math.ceil(hand[1] + 34);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const rx = x - hand[0], ry = y - hand[1];
      const d = rx * dx + ry * dy, s = -rx * dy + ry * dx;
      const w = width(d);
      if (s >= 0.5 && s <= w && (s > 3 || Math.abs(d - HC) <= 3.5)) {
        fills.set(x + ',' + y, s > w - 1.5 ? 'B' : s > w - 3.2 ? 'b' : 'c');
      } else if (s < -0.5 && -s <= 4 - Math.abs(d - HC) * 1.6) fills.set(x + ',' + y, 'm');
    }
    for (const key of fills.keys()) {
      const [x, y] = key.split(',').map(Number);
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!fills.has((x + ox) + ',' + (y + oy))) G.set(x + ox, y + oy, 'k');
      }
    }
    for (const [key, ch] of fills) {
      const [x, y] = key.split(',').map(Number);
      G.set(x, y, ch);
    }
    chain(G, [[P(-11), P(HC + 4), 1.0, HAFT]]);          // Schaft
    chain(G, [[P(-7), P(1.5), 1.15, LEA]]);              // Griffwicklung für beide Hände
    chain(G, [[P(-12), P(-13.5), 0.8, IRON]]);           // Knauf
    chain(G, [[P(HC - 3), P(HC + 3), 1.5, IRON]]);       // Tülle
    chain(G, [[P(HC + 4), P(HC + 7), 0.7, IRON]]);       // Spitze
  }

  /**
   * Pose des Barbaren → Raster.
   * o: { lx, up (Oberkörper tiefer), legF/legB: [a, beugung], toeF/toeB, footF (Teilname),
   *      armF/armB: [ellbogen, hand] relativ zur Schulter, sword: Winkel | null,
   *      swordBehind, armBehind (Schwertarm hinter dem Körper), head: [dx, dy] }
   * Der tiefste Punkt (Fuß oder Knie) steht immer auf dem Boden.
   */
  /*
   * Ausstattung eines Barbaren: Teile, Waffe, fallengelassene Waffe (dieLie).
   * twoHanded: die hintere Hand greift den Schaft grip Pixel unterhalb der vorderen Hand
   * (Pose mit grip: false greift nicht); die hintere Schulter liegt dann verdeckt bei lx + gripShoulder.
   */
  const KIT_SWORD = { parts: PARTS.player, weapon: drawSwordPx, dropped: { at: [-12, -2], ang: -0.06 } };
  const KIT_AXE = {
    parts: PARTS.axeman, weapon: drawAxePx, twoHanded: true, grip: 5, gripShoulder: 1,
    dropped: { at: [7, -5], ang: Math.PI - 0.04 },   // liegt auf dem Dorn, Blatt nach oben
  };

  function barbarian(G, o) {
    const kit = o.kit || KIT_SWORD, P = kit.parts;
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

    const hasWeapon = o.sword !== null && o.sword !== undefined;
    const grip = !!kit.twoHanded && o.grip !== false && hasWeapon;
    const shF = [lx + 5, bodyY - 11], shB = [lx + (grip ? kit.gripShoulder : -4), bodyY - 11];
    const armB = o.armB, armF = o.armF;
    const elF = add(shF, armF[0]), haF = add(shF, armF[1]);
    let elB, haB;
    if (grip) {
      haB = rnd([haF[0] - Math.cos(o.sword) * kit.grip, haF[1] - Math.sin(o.sword) * kit.grip]);
      elB = rnd([lerp(shB[0], haB[0], 0.5) - 2, lerp(shB[1], haB[1], 0.5) + 2]);
    } else {
      elB = add(shB, armB[0]); haB = add(shB, armB[1]);
    }
    const hd = o.head || [0, 0];
    const sword = () => {
      if (!hasWeapon) return;
      kit.weapon(G, haF, o.sword);
      if (grip) drawFist(G, haB, true);     // zweite Hand am Schaft
    };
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
    if (P.pauldron) part(G, P.pauldron, shF[0], shF[1]);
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
    const kit = pose.kit || KIT_SWORD;
    kit.weapon(G, kit.dropped.at, kit.dropped.ang);      // fallengelassene Waffe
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

  // Posen des Schwert-Barbaren
  const SWORD_POSES = {
    idle0: { ...STANCE, armF: ARM_F_IDLE, armB: ARM_B_IDLE, sword: -0.6 },
    idle1: { ...STANCE, up: 1, armF: [[3, 5], [5, 9]], armB: [[-2, 5], [-2, 10]], sword: -0.62 },
    jumpUp: { legF: [1.0, 1.9], legB: [0.15, 1.5], toeB: true, armF: [[4, -1], [8, -4]], armB: [[-4, 3], [-7, 6]], sword: -0.95 },
    fall: { legF: [0.45, 0.6], legB: [-0.35, 0.9], toeF: true, toeB: true, armF: [[4, -2], [8, -5]], armB: [[-4, -1], [-8, -2]], sword: -0.75 },
    // tief geduckt: Pfeile (31 px über dem Boden) fliegen über die Hörner hinweg
    crouch: { lx: 3, up: 7, legF: [1.3, 2.5], legB: [-0.1, 2.3], toeB: true, head: [3, 6], armF: [[5, 1], [9, 2]], armB: [[0, 3], [3, 5]], sword: -0.2 },
    slashWind: { lx: -1, legF: [0.45, 0.35], legB: [-0.35, 0.15], armF: [[-1, -6], [-5, -10]], armB: [[1, 5], [4, 9]], sword: -2.3, swordBehind: true },
    slashHit: { lx: 2, legF: [0.8, 0.45], legB: [-0.6, 0.15], toeB: true, armF: [[6, 2], [11, 7]], armB: [[-4, 4], [-8, 7]], sword: 0.95 },
    slashFollow: { lx: 1, legF: [0.7, 0.4], legB: [-0.5, 0.15], armF: [[5, 4], [9, 9]], armB: [[-3, 5], [-6, 9]], sword: 0.35 },
    kickWind: { lx: -1, legF: [1.25, 2.1], legB: [-0.1, 0.1], armF: [[3, 3], [6, 0]], armB: [[-4, 3], [-8, 5]], sword: -1.1 },
    kickHit: { lx: -2, legF: [1.5, 0.05], legB: [-0.2, 0.15], footF: 'footKick', armF: [[3, 3], [5, -1]], armB: [[-4, 2], [-8, 3]], sword: -1.2 },
    block: { lx: -1, legF: [0.45, 0.4], legB: [-0.4, 0.15], armF: [[4, 4], [7, 2]], armB: [[-2, 6], [-1, 10]], sword: -1.5 },
    hurt: { lx: -2, legF: [0.5, 0.3], legB: [-0.25, 0.5], toeF: true, head: [-1, 0], armF: [[1, -5], [-1, -10]], armB: [[-5, -2], [-9, -4]], sword: -1.9, swordBehind: true },
    dieFall: { lx: -2, up: 2, legF: [1.4, 2.6], legB: [0.2, 2.5], toeB: true, head: [-1, 1], armF: [[3, 5], [6, 9]], armB: [[-4, 3], [-7, 7]], sword: 0.42 },
    dieLie: { legF: [0.5, 0.9], legB: [0.1, 0.3], armF: [[2, 6], [3, 11]], armB: [[-2, 6], [-1, 11]], sword: null },
    run: RUN.map((r) => ({
      lx: 1, legF: r.legF, legB: r.legB, toeF: r.toeF, toeB: r.toeB,
      armF: [[3, 5], [6, 9 - Math.round(r.sw)]],
      armB: [[-2 - Math.round(r.sw * 2), 5], [-2 - Math.round(r.sw * 4), 10 - Math.abs(Math.round(r.sw))]],
      sword: -0.75 + r.sw * 0.08,
    })),
    whirl: WHIRL_POSES.map((w) => ({ legF: [0.5, 0.5], legB: [-0.45, 0.3], armB: [[-4, 3], [-8, 5]], ...w })),
    roll0: ROLL_DIVE,
    rollTuck: ROLL_TUCK,
  };

  // Posen des Axt-Barbaren: Axt beidhändig (die hintere Hand ergibt sich aus dem Griff, armB nur ohne Griff)
  const AXE_POSES = {
    idle0: { ...STANCE, armF: [[3, 5], [3, 9]], sword: -1.15 },
    idle1: { ...STANCE, up: 1, armF: [[3, 5], [3, 8]], sword: -1.18 },
    jumpUp: { legF: [1.0, 1.9], legB: [0.15, 1.5], toeB: true, armF: [[4, -1], [6, -4]], sword: -1.35 },
    fall: { legF: [0.45, 0.6], legB: [-0.35, 0.9], toeF: true, toeB: true, armF: [[4, -1], [7, -3]], sword: -1.0 },
    // geduckt: Axt flach nach vorn, damit Geschosse darüber hinwegfliegen
    crouch: { lx: 3, up: 7, legF: [1.3, 2.5], legB: [-0.1, 2.3], toeB: true, head: [3, 6], armF: [[5, 1], [8, 3]], sword: -0.15 },
    // weit über den Kopf ausgeholt, dann ein schwerer Abwärtshieb bis zum Boden
    slashWind: { lx: -1, legF: [0.45, 0.35], legB: [-0.35, 0.15], head: [-1, 0], armF: [[-1, -6], [-3, -11]], sword: -2.6, swordBehind: true },
    slashHit: { lx: 3, legF: [0.85, 0.5], legB: [-0.65, 0.15], toeB: true, head: [1, 1], armF: [[6, 1], [10, 5]], sword: 0.55 },
    slashFollow: { lx: 2, up: 2, legF: [0.8, 0.6], legB: [-0.55, 0.2], toeB: true, head: [1, 2], armF: [[5, 2], [8, 5]], sword: 0.72 },
    kickWind: { lx: -1, legF: [1.25, 2.1], legB: [-0.1, 0.1], armF: [[3, 3], [4, 0]], sword: -1.3 },
    kickHit: { lx: -2, legF: [1.5, 0.05], legB: [-0.2, 0.15], footF: 'footKick', armF: [[3, 3], [4, -1]], sword: -1.4 },
    block: { lx: -1, legF: [0.45, 0.4], legB: [-0.4, 0.15], armF: [[4, 3], [7, 1]], sword: -1.75 },
    hurt: { lx: -2, legF: [0.5, 0.3], legB: [-0.25, 0.5], toeF: true, head: [-1, 0], armF: [[1, -5], [-1, -10]], armB: [[-5, -2], [-9, -4]], sword: -1.9, swordBehind: true, grip: false },
    dieFall: { lx: -2, up: 2, legF: [1.4, 2.6], legB: [0.2, 2.5], toeB: true, head: [-1, 1], armF: [[3, 5], [6, 9]], armB: [[-4, 3], [-7, 7]], sword: 0.05, grip: false },
    dieLie: { legF: [0.5, 0.9], legB: [0.1, 0.3], armF: [[2, 6], [3, 11]], armB: [[-2, 6], [-1, 11]], sword: null },
    run: RUN.map((r) => ({
      lx: 1, legF: r.legF, legB: r.legB, toeF: r.toeF, toeB: r.toeB,
      armF: [[3, 4], [4, 8 - Math.round(r.sw)]],
      sword: -1.2 + r.sw * 0.06,
    })),
    // Wirbel wie beim Schwert, nur die Axt nach unten flacher (sonst schlüge sie in den Boden)
    whirl: WHIRL_POSES.map((w, i) => ({ legF: [0.5, 0.5], legB: [-0.45, 0.3], ...w, ...(i === 1 ? { armF: [[4, 3], [8, 5]], sword: 0.5 } : {}) })),
    roll0: { ...ROLL_DIVE, grip: false },
    rollTuck: { ...ROLL_TUCK, grip: false },
  };

  // Bildfolge eines Barbaren (Reihenfolge = Bildnamen im Manifest, render.js wählt nach Namen)
  function heroFrames(kit, X) {
    const f = (pose) => (G) => barbarian(G, { kit, ...pose });
    const F = {};
    for (const n of ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall']) F[n] = f(X[n]);
    F.dieLie = (G) => lying(G, { kit, ...X.dieLie });
    X.run.forEach((p, i) => { F['run' + i] = f(p); });
    X.whirl.forEach((p, i) => { F['whirl' + i] = f(p); });
    F.roll0 = f(X.roll0);
    for (let i = 1; i <= 3; i++) F['roll' + i] = (G) => rotated(G, { kit, ...X.rollTuck }, i, { center: true });
    return F;
  }

  const FRAMES = {
    player: heroFrames(KIT_SWORD, SWORD_POSES),
    axeman: heroFrames(KIT_AXE, AXE_POSES),
  };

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

  /* =========================================================
     Gegner der Abschnitte (ab v0.9): Finsterwald, Totenmoor,
     Schwarze Stollen, Höllengemäuer. Je Kampfrolle ein Baukasten:
     crawler (Springer), guardFig (Schildträger), spider/caster/
     Speerwerfer (Fernkämpfer), heavy (Schwergewicht). Die alten
     Figuren oben bleiben unverändert (pixelgleiche Bögen).
     ========================================================= */

  // gefüllte, schattierte Ellipse mit Kontur
  function blob(G, cx, cy, rx, ry, ramp) {
    const fills = [];
    for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
      for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          const s = dx * LIGHT[0] + dy * LIGHT[1];
          fills.push([x, y, s > 0.3 ? ramp[0] : s < -0.35 ? ramp[2] : ramp[1]]);
        } else if (((x - cx) / (rx + 1)) ** 2 + ((y - cy) / (ry + 1)) ** 2 <= 1) G.set(x, y, 'k');
      }
    }
    for (const [x, y, ch] of fills) G.set(x, y, ch);
  }

  // gefülltes Dreieck mit Kontur (Flügelhaut)
  function tri(G, a, b, c, ch) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const sg = area >= 0 ? 1 : -1;
    const ed = (p, u, v) => sg * ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0])) / Math.hypot(v[0] - u[0], v[1] - u[1]);
    const fills = [];
    for (let y = Math.floor(Math.min(a[1], b[1], c[1])) - 2; y <= Math.ceil(Math.max(a[1], b[1], c[1])) + 2; y++) {
      for (let x = Math.floor(Math.min(a[0], b[0], c[0])) - 2; x <= Math.ceil(Math.max(a[0], b[0], c[0])) + 2; x++) {
        const p = [x, y], m = Math.min(ed(p, a, b), ed(p, b, c), ed(p, c, a));
        if (m >= 0) fills.push([x, y]);
        else if (m >= -1.1) G.set(x, y, 'k');
      }
    }
    for (const [x, y] of fills) G.set(x, y, ch);
  }

  // Rasterteil um 90° drehen, Riss einziehen (für zerbrochene Schilde)
  function crackRows(rows) {
    const path = [0, 1, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 2, 1, 0, -1, 0, 1, 0];
    return rows.map((row, r) => {
      const j = r - 4;
      if (j < 0 || r > rows.length - 5) return row;
      const c = clamp(Math.floor(row.length / 2) + path[j % path.length], 1, row.length - 2);
      if (row[c] === '.') return row;
      return row.slice(0, c) + 'k' + row.slice(c + 1, c + 2).replace(/[a-zA-Z]/, 'o') + row.slice(c + 2);
    });
  }
  function shieldParts(rows) {
    const ax = Math.floor(Math.max(...rows.map((r) => r.length)) / 2), ay = Math.floor(rows.length / 2);
    return { shield: { ax, ay, rows }, broken: rot90({ ax, ay, rows: crackRows(rows) }) };
  }
  function shieldFrames(P) {
    return {
      up: (G) => part(G, P.shield, 9, -16),
      aside: (G) => part(G, P.shield, -2, -19),
      broken: (G) => part(G, P.broken, 7, -7),
    };
  }
  // Schildraster per Formel: fn(r, c) → Zeichen
  function rowsFrom(w, h, fn) {
    const rows = [];
    for (let r = 0; r < h; r++) { let s = ''; for (let c = 0; c < w; c++) s += fn(r, c); rows.push(s); }
    return rows;
  }

  /* ---------------- Springer (crawler) ---------------- */
  const CR = ['G', 'g', 'd'], CRd = ['g', 'd', 'D'];

  function crawlerLeg(G, lg, ramp, S) {
    chain(G, [[lg.hip, lg.knee, S.legR[0], ramp], [lg.knee, lg.ankle, S.legR[1], ramp]]);
    chain(G, [[lg.ankle, add(lg.ankle, [3, 0]), 1.0, ramp]]);
    G.set(lg.ankle[0] + 4, lg.ankle[1] + 1, 'w');
  }

  /**
   * Gebeugte Figur wie der Ghul, mit austauschbaren Teilen.
   * S: { body, headOpen, headClosed, l1, l2, legR, arm, claws, behind, mid, front }
   * o: Pose wie beim Ghul, dazu flap (Flügel/Schwanz) und spear (Speerwerfer)
   */
  function crawler(G, o, S) {
    const lf = limbPts([2, -10], o.legF[0], o.legF[1], S.l1, S.l2);
    const lb = limbPts([-2, -10], o.legB[0], o.legB[1], S.l1, S.l2);
    const bottom = Math.max(lf.ankle[1] + 2, lb.ankle[1] + 2, lf.knee[1] + 3, lb.knee[1] + 3);
    const s = -1 - bottom;
    const bd = o.body || [0, 0];
    const hip = [bd[0], -11 + s + bd[1]];
    const sh = add(hip, add([9, -5], o.sh || [0, 0]));
    const shB = add(sh, [-3, 1]);
    const elB = add(shB, o.armB[0]), haB = add(shB, o.armB[1]);
    const elF = add(sh, o.armF[0]), haF = add(sh, o.armF[1]);
    const ctx = { hip, sh, shB, elF, haF, elB, haB, o };
    if (S.behind) S.behind(G, ctx);
    chain(G, [[shB, elB, S.arm - 0.1, CRd], [elB, haB, S.arm - 0.3, CRd]]);
    if (S.claws) claws(G, elB, haB); else chain(G, [[haB, haB, 1.3, CRd]]);
    crawlerLeg(G, offY(lb, s), CRd, S);
    crawlerLeg(G, offY(lf, s), CR, S);
    part(G, S.body, hip[0], hip[1]);
    const hd = add(hip, add([12, -5], o.head || [0, 0]));
    part(G, o.open ? S.headOpen : S.headClosed, hd[0], hd[1], o.alert ? { map: { e: 'E' } } : {});
    if (S.mid) S.mid(G, ctx, hd);
    chain(G, [[sh, elF, S.arm, CR], [elF, haF, S.arm - 0.2, CR]]);
    if (S.claws) claws(G, elF, haF); else chain(G, [[haF, haF, 1.3, CR]]);
    if (S.front) S.front(G, ctx);
  }

  const CRAWL_POSES = {
    windup: { legF: [0.95, 2.0], legB: [-0.2, 1.8], body: [-1, 1], sh: [-1, -2], head: [-1, -3], open: true, alert: true, armF: [[1, -6], [-1, -12]], armB: [[0, -5], [-3, -10]], flap: 1 },
    attack: { legF: [0.15, 0.3], legB: [-0.9, 0.35], body: [2, -1], head: [2, -2], open: true, alert: true, armF: [[6, 2], [13, 4]], armB: [[5, 4], [11, 6]], flap: -1 },
    recover: { legF: [0.6, 1.7], legB: [-0.3, 1.5], body: [0, 1], head: [1, 2], armF: [[3, 5], [6, 10]], armB: [[2, 5], [4, 10]], flap: 0 },
    stagger: { legF: [0.0, 1.0], legB: [-0.6, 0.8], body: [-2, 0], sh: [-2, -1], head: [-2, -3], open: true, armF: [[-3, -2], [-7, -5]], armB: [[-4, 0], [-8, -2]], flap: 1 },
  };
  function crawlWalk(w) {
    return {
      legF: w.legF, legB: w.legB, head: [0, Math.abs(w.sw) > 0.5 ? 0 : -1], flap: w.sw,
      armF: [[2 + Math.round(w.sw * 2), 5], [5 + Math.round(w.sw * 3), 9]],
      armB: [[2 - Math.round(w.sw * 2), 5], [4 - Math.round(w.sw * 3), 9]],
    };
  }
  function crawlerFrames(S) {
    const F = {};
    for (const [n, o] of Object.entries(CRAWL_POSES)) F[n] = (G) => crawler(G, o, S);
    GHOUL_WALK.forEach((w, i) => { F['walk' + i] = (G) => crawler(G, crawlWalk(w), S); });
    return F;
  }

  // Schwanz als Kette hinter der Hüfte
  function tail(G, hip, pts, r0, ramp, tip) {
    const segs = [];
    let prev = add(hip, pts[0]);
    for (let i = 1; i < pts.length; i++) {
      const p = add(hip, pts[i]);
      segs.push([prev, p, Math.max(0.6, r0 - i * 0.35), ramp]);
      prev = p;
    }
    chain(G, segs);
    if (tip) tip(prev);
  }

  /* --- Werwolf --- */
  PARTS.werewolf = {
    body: { ax: 4, ay: 8, rows: [
      '.....k.k.k........',
      '....kGkGkGkkk.....',
      '...kGgGgGgGGGkk...',
      '..kgGgggggGGGGGk..',
      '.kdgggggggggGGGGk.',
      '.kddggdgdgggggGGk.',
      'kDddddgdgggggggGk.',
      'kDDdddddddgggggdk.',
      '.kcccDdddddddddk..',
      '.kcCccccCckkkkk...',
      '..kcCck.kCck......',
      '..kkkk...kkk......',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '.k..k........',
      'kGkkGk.......',
      'kgGGGGkk.....',
      'kgGGeGGGkkkk.',
      'kdgGGGGGGGGGk',
      'kDdgggggggWkk',
      '.kDdddRRRRk..',
      '..kkkkkkkk...',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '.k..k........',
      'kGkkGk.......',
      'kgGGGGkk.....',
      'kgGGeGGGkkkk.',
      'kdgGGGGGGGGGk',
      'kDdgggWkWkWkk',
      'kDdRRRRRRRk..',
      '.kDdWkWkWk...',
      '..kkkkkkk....',
    ] },
  };
  const WEREWOLF = {
    body: PARTS.werewolf.body, headClosed: PARTS.werewolf.headClosed, headOpen: PARTS.werewolf.headOpen,
    l1: 6, l2: 7, legR: [2.4, 1.7], arm: 2.0, claws: true,
    behind: (G, c) => tail(G, c.hip, [[-3, -3], [-8, -5 - (c.o.flap || 0)], [-12, -3 - (c.o.flap || 0) * 2], [-14, 0]], 2.0, CRd),
  };

  /* --- Moorleiche --- */
  PARTS.drowned = {
    body: { ax: 4, ay: 8, rows: [
      '.......kkkk.......',
      '.....kkGGGGkk.....',
      '....kGGgGgGGGkk...',
      '...kgGggggggGGGk..',
      '..khgggggggggGGGk.',
      '..khdggdgdgggggGk.',
      '.kDhdddgdgggggggk.',
      '.kDDdddddddgggdk..',
      '.kcccDdddddddkk...',
      '.kcCcchkkhcck.....',
      '..kkkhk..hkk......',
      '.....h....h.......',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '..kkkkk...',
      '.khGGGGkk.',
      'khgGGGeGGk',
      'khggggGGGk',
      'khdggggggk',
      'kDdRWRWRk.',
      '.kDdddkk..',
      '..kkkk....',
      '..h.......',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '..kkkkk...',
      '.khGGGGkk.',
      'khgGGGeGGk',
      'khggggGGGk',
      'khdggggggk',
      'kDdWkWkWk.',
      'kDdRRRRRk.',
      '.kdWkWkWk.',
      '..kkkkkk..',
    ] },
  };
  const weeds = (G, el, ha) => {
    const m = [lerp(el[0], ha[0], 0.5), lerp(el[1], ha[1], 0.5)];
    chain(G, [[m, add(m, [0, 3]), 0.4, ['h', 'h', 'h']], [el, add(el, [-1, 4]), 0.4, ['h', 'h', 'h']]], false);
  };
  const DROWNED = {
    body: PARTS.drowned.body, headClosed: PARTS.drowned.headClosed, headOpen: PARTS.drowned.headOpen,
    l1: 5, l2: 6, legR: [2.2, 1.6], arm: 1.9, claws: true,
    mid: (G, c) => weeds(G, c.elB, c.haB),
    front: (G, c) => weeds(G, c.elF, c.haF),
  };

  /* --- Schwarzgoblin --- */
  PARTS.goblin = {
    body: { ax: 4, ay: 7, rows: [
      '......kkkk......',
      '....kkGGGGkk....',
      '...kGGgGgGGGk...',
      '..kgGgggggGGGk..',
      '.kdgggggggggGk..',
      '.kDdddgdggggGk..',
      '.kDDddddddggk...',
      '.kcccccccckk....',
      '.kcCcCcCck......',
      '..kkkkkkk.......',
    ] },
    headClosed: { ax: 3, ay: 5, rows: [
      'k.....kkkk...',
      'kGk..kGGGGk..',
      '.kGkkGGgeGGk.',
      '..kgGggggGGGk',
      '..kgggggggGGkk',
      '...kdgRWRWRk.',
      '....kddddkk..',
      '.....kkkk....',
    ] },
    headOpen: { ax: 3, ay: 5, rows: [
      'k.....kkkk...',
      'kGk..kGGGGk..',
      '.kGkkGGgeGGk.',
      '..kgGggggGGGk',
      '..kgggggggGGkk',
      '...kdgWkWkWk.',
      '...kdRRRRRk..',
      '....kdWkWkk..',
      '.....kkkkk...',
    ] },
  };
  // Dolch in Verlängerung des Unterarms
  function dagger(G, el, ha) {
    const a = Math.atan2(ha[1] - el[1], ha[0] - el[0]), dx = Math.cos(a), dy = Math.sin(a);
    chain(G, [[add(ha, [dx * 1.5, dy * 1.5]), add(ha, [dx * 7, dy * 7]), 0.8, ['M', 'm', 'n']]]);
    chain(G, [[add(ha, [-dy * 2 + dx, dx * 2 + dy]), add(ha, [dy * 2 + dx, -dx * 2 + dy]), 0.6, ['n', 'n', 'n']]]);
  }
  const GOBLIN = {
    body: PARTS.goblin.body, headClosed: PARTS.goblin.headClosed, headOpen: PARTS.goblin.headOpen,
    l1: 4, l2: 5, legR: [1.8, 1.3], arm: 1.6, claws: false,
    front: (G, c) => dagger(G, c.elF, c.haF),
  };

  /* --- Feuerimp --- */
  PARTS.imp = {
    headClosed: { ax: 1, ay: 6, rows: [
      '..k....k..',
      '.kWk..kWk.',
      '.kwkkkkwk.',
      '.kGGGGGGk.',
      'kgGGGeGGGk',
      'kgggggGGGk',
      'kdgRWRWRk.',
      '.kDdddkk..',
      '..kkkk....',
    ] },
    headOpen: { ax: 1, ay: 6, rows: [
      '..k....k..',
      '.kWk..kWk.',
      '.kwkkkkwk.',
      '.kGGGGGGk.',
      'kgGGGeGGGk',
      'kgggggGGGk',
      'kdgWkWkWk.',
      'kDdRRRRRk.',
      '.kdWkWkWk.',
      '..kkkkkk..',
    ] },
  };
  function batWing(G, sh, flap) {
    const up = flap * 3;
    const t1 = add(sh, [-9, -12 - up]), t2 = add(sh, [-15, -5 - up * 0.5]), t3 = add(sh, [-11, 3]);
    tri(G, sh, t1, t2, 'N');
    tri(G, sh, t2, t3, 'n');
    chain(G, [[sh, t1, 0.7, ['w', 'w', 'w']], [sh, t2, 0.6, ['w', 'w', 'w']], [sh, t3, 0.5, ['w', 'w', 'w']]], false);
  }
  const IMP = {
    body: PARTS.ghoul.body, headClosed: PARTS.imp.headClosed, headOpen: PARTS.imp.headOpen,
    l1: 4, l2: 6, legR: [1.9, 1.3], arm: 1.6, claws: true,
    behind: (G, c) => {
      batWing(G, add(c.shB, [-2, -1]), c.o.flap || 0);
      tail(G, c.hip, [[-3, -2], [-7, 0], [-10, -3], [-12, -7]], 1.3, CRd, (p) => tri(G, add(p, [-2, 0]), add(p, [2, -1]), add(p, [0, -4]), 'D'));
    },
  };

  /* --- Goblin-Speerwerfer (Fernkämpfer auf Goblin-Körper) --- */
  function spear(G, a, b) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), dx = Math.cos(ang), dy = Math.sin(ang);
    chain(G, [[a, b, 0.6, ['L', 'l', 'l']]]);
    tri(G, add(b, [-dy * 1.6, dx * 1.6]), add(b, [dy * 1.6, -dx * 1.6]), add(b, [dx * 5, dy * 5]), 'M');
  }
  const THROWER = {
    body: PARTS.goblin.body, headClosed: PARTS.goblin.headClosed, headOpen: PARTS.goblin.headOpen,
    l1: 4, l2: 5, legR: [1.8, 1.3], arm: 1.6, claws: false,
    front: (G, c) => {
      const s = c.o.spear;
      if (s === 'up') spear(G, add(c.haF, [0, 6]), add(c.haF, [0, -12]));
      else if (s === 'aim') spear(G, add(c.haF, [-7, 1]), add(c.haF, [13, -1]));
    },
  };
  const THROW_POSES = {
    draw0: { legF: [0.4, 0.6], legB: [-0.35, 0.5], body: [-1, 0], alert: true, armF: [[-2, -4], [-5, -7]], armB: [[3, 3], [6, 6]], spear: 'aim' },
    draw1: { legF: [0.45, 0.7], legB: [-0.4, 0.5], body: [-1, 0], alert: true, armF: [[-3, -5], [-8, -7]], armB: [[4, 2], [7, 4]], spear: 'aim' },
    draw2: { legF: [0.5, 0.8], legB: [-0.45, 0.5], body: [-2, 0], head: [-1, 0], alert: true, open: true, armF: [[-4, -5], [-10, -7]], armB: [[5, 1], [9, 2]], spear: 'aim' },
    shoot: { legF: [0.6, 0.4], legB: [-0.7, 0.3], body: [2, -1], head: [2, -1], open: true, armF: [[5, -3], [11, -4]], armB: [[2, 4], [4, 8]] },
    stagger: { ...CRAWL_POSES.stagger },
  };
  function throwerFrames() {
    const F = {};
    for (const [n, o] of Object.entries(THROW_POSES)) F[n] = (G) => crawler(G, o, THROWER);
    GHOUL_WALK.forEach((w, i) => { F['walk' + i] = (G) => crawler(G, { ...crawlWalk(w), spear: 'up' }, THROWER); });
    return F;
  }

  /* ---------------- Schildträger (guardFig) ---------------- */
  // Waffenarm hinter dem Körper; liefert die Hand
  function weaponArm(G, sh, wa) {
    const hand = add(sh, [Math.cos(wa) * 10, Math.sin(wa) * 10]);
    chain(G, [[sh, hand, 1.7, ['r', 'q', 'q']]]);
    return hand;
  }
  function axeOn(G, sh, wa, big) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha), nx = -dy, ny = dx;
    const L = big ? 12 : 10, B = big ? 6 : 5;
    const end = add(hand, [dx * L, dy * L]);
    chain(G, [[add(hand, [-dx * 2, -dy * 2]), end, 0.9, ['L', 'l', 'l']]]);
    chain(G, [[add(end, [-dx * 1.5, -dy * 1.5]), add(end, [nx * B - dx * 1.5, ny * B - dy * 1.5]), big ? 2.0 : 1.6, ['W', 'w', 'w']]]);
    chain(G, [[add(end, [nx * B - dx * 3.5, ny * B - dy * 3.5]), add(end, [nx * B + dx * 1, ny * B + dy * 1]), 0.9, ['W', 'W', 'w']]]);
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }
  function flameSword(G, sh, wa) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha), nx = -dy, ny = dx;
    chain(G, [[add(hand, [-dx * 2, -dy * 2]), add(hand, [dx * 2, dy * 2]), 0.8, ['L', 'l', 'l']]]);
    chain(G, [[add(hand, [dx * 2 - nx * 2.5, dy * 2 - ny * 2.5]), add(hand, [dx * 2 + nx * 2.5, dy * 2 + ny * 2.5]), 0.7, ['B', 'b', 'b']]]);
    chain(G, [[add(hand, [dx * 3, dy * 3]), add(hand, [dx * 17, dy * 17]), 0.9, ['G', 'g', 'g']], [add(hand, [dx * 17, dy * 17]), add(hand, [dx * 19, dy * 19]), 0.5, ['G', 'g', 'g']]]);
    for (let i = 5; i <= 18; i += 2) {
      const side = (i % 4 === 1 ? 1 : -1), o1 = 2 + (i % 3 === 0 ? 1 : 0);
      G.set(hand[0] + dx * i + nx * side * o1, hand[1] + dy * i + ny * side * o1, i % 6 === 5 ? 'O' : 'o');
    }
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }

  /** S: { head, weapon(G, sh, wa), behind(G, o), overHead(G, o), arm, hand } – Robe wie beim Kultisten */
  function guardFig(G, o, S) {
    const st = o.step || 0, lean = o.lean || 0;
    if (S.behind) S.behind(G, o);
    chain(G, [[[-4 + st * 3, -2], [-1 + st * 3, -2], 1.3, ['r', 'q', 'q']]]);
    chain(G, [[[2 - st * 3, -2], [5 - st * 3, -2], 1.3, ['R', 'r', 'q']]]);
    S.weapon(G, [lean - 3, -23], o.wa);
    robe(G, o);
    if (S.underHead) S.underHead(G, o);
    part(G, S.head, lean, -25, o.alert ? { map: { e: 'E' } } : {});
    if (S.overHead) S.overHead(G, o);
    const shF = [lean + 3, -22], hand = add(shF, o.handF || [5, 7]);
    chain(G, [[shF, hand, 1.7, S.arm || ['R', 'r', 'q']]]);
    chain(G, [[hand, hand, 1.4, S.hand || ['r', 'q', 'q']]]);
  }
  const GUARD_POSES = {
    windup: { lean: -1, wa: -2.3, alert: true, handF: [2, 6] },
    attack: { lean: 2, sway: -1, wa: 0.55, alert: true, step: 0.6, handF: [3, 7] },
    recover: { lean: 1, wa: 0.95, handF: [3, 8] },
    stagger: { lean: -2, sway: 1, wa: -0.4, step: -0.5, handF: [1, 5] },
  };
  function guardFrames(S) {
    const F = {};
    for (const [n, o] of Object.entries(GUARD_POSES)) F[n] = (G) => guardFig(G, o, S);
    [0, 1, 0, -1].forEach((st, i) => { F['walk' + i] = (G) => guardFig(G, { step: st, sway: -st, wa: 2.15 - st * 0.12 }, S); });
    return F;
  }

  /* --- Geweihjäger --- */
  const antler = (G, lean, back) => {
    const r = back ? ['a', 'a', 'a'] : ['A', 'A', 'a'];
    const s = back ? -1 : 1, b = [lean + (back ? -1 : 2), -35];
    const m = add(b, [3 * s, -5]), t = add(m, [3 * s, -3]);
    chain(G, [[b, m, 0.8, r], [m, t, 0.6, r], [m, add(m, [-1 * s, -5]), 0.5, r], [add(b, [1.5 * s, -2.5]), add(b, [4 * s, -3]), 0.5, r]]);
  };
  const HUNTSMAN = {
    head: PARTS.cultist.hood,
    weapon: (G, sh, wa) => axeOn(G, sh, wa, false),
    underHead: (G, o) => antler(G, o.lean || 0, true),
    overHead: (G, o) => antler(G, o.lean || 0, false),
  };
  PARTS.shieldbark = shieldParts(rowsFrom(10, 24, (r, c) => {
    const corner = (r === 0 || r === 23) && (c === 0 || c === 9);
    if (corner) return '.';
    if (r === 0 || r === 23 || c === 0 || c === 9) return 'k';
    if (r === 4 || r === 5 || r === 18 || r === 19) return c === 8 ? 'S' : 's';
    if (r >= 9 && r <= 14 && [2, 4, 6].some((k) => c === k + ((r - 9) >> 1) - 1)) return 'X';
    return c % 3 === 0 ? 'z' : c >= 7 ? 'M' : 'm';
  }));

  /* --- Echsenkrieger --- */
  PARTS.lizard = {
    head: { ax: 6, ay: 11, rows: [
      '..kk..........',
      '.kBBk.........',
      '.kRRBkk.......',
      'kRRrRRRkk.....',
      'kRrrrrReRkk...',
      'kRrrrrrrRRRk..',
      'krrrrrrrrrRRk.',
      'kqrrrrrkkkkkk.',
      'kqqrrrWkWkWk..',
      '.kqqrrrrrrk...',
      '..kqqrrrrk....',
      '..kqqqrrk.....',
    ] },
  };
  const LIZARD = {
    head: PARTS.lizard.head,
    weapon: sickle,
    behind: (G, o) => {
      const sw = (o.step || 0) * 2;
      chain(G, [[[-5, -8], [-10, -4 + sw * 0.3], 2.2, ['R', 'r', 'q']], [[-10, -4 + sw * 0.3], [-15, -1], 1.5, ['r', 'q', 'q']], [[-15, -1], [-18, -1], 0.9, ['r', 'q', 'q']]]);
    },
  };
  PARTS.shieldshell = shieldParts(rowsFrom(12, 20, (r, c) => {
    const dx = (c - 5.5) / 6, dy = (r - 9.5) / 10, d = dx * dx + dy * dy;
    const d2 = ((c - 5.5) / 5) ** 2 + ((r - 9.5) / 9) ** 2;
    if (d > 1) return '.';
    if (d2 > 1) return 'k';
    if (d2 > 0.72) return c > 6 ? 'S' : 's';
    if (r >= 8 && r <= 11 && c >= 5 && c <= 6) return r === 8 || r === 11 ? 'x' : 'X';
    if (r % 5 === 2 || (c + ((r / 5) | 0) * 3) % 5 === 0) return 'z';
    return c > 6 ? 'M' : 'm';
  }));

  /* --- Ork-Schildwache --- */
  PARTS.orcguard = {
    head: { ax: 6, ay: 11, rows: [
      '...kkkkkk.....',
      '..kSSSSSsk....',
      '.kSsssssssk...',
      '.kSsssssssk...',
      'kssssssssssk..',
      'kHHHHHHHHHk...',
      'kHhHHkekHHHk..',
      'kHhhHHHHHHHHk.',
      'kHhhhHHWHWHk..',
      '.kHhhhhhhhk...',
      '..kHhhhhhk....',
      '..kkkkkkk.....',
    ] },
  };
  const ORCGUARD = {
    head: PARTS.orcguard.head,
    weapon: (G, sh, wa) => axeOn(G, sh, wa, true),
    arm: ['R', 'r', 'q'], hand: ['H', 'h', 'h'],
  };
  PARTS.shieldorc = shieldParts(rowsFrom(14, 24, (r, c) => {
    const spike = [3, 9, 15, 20].includes(r);
    if (c <= 1 || c >= 12) {
      if (!spike) return '.';
      return (c === 0 || c === 13) ? 'W' : 'k';
    }
    if (r === 0 || r === 23 || c === 2 || c === 11) return 'k';
    if ((r === 2 || r === 21) && (c === 4 || c === 9)) return 'S';
    if (r >= 9 && r <= 14 && c >= 5 && c <= 8) {
      if (r === 11 && (c === 5 || c === 8)) return 'k';                       // Schädel-Augen
      if (r === 13 && (c === 6 || c === 7)) return 'k';
      return r === 9 || c === 5 ? 'x' : 'X';
    }
    return c >= 9 ? 'm' : (r + c) % 7 === 0 ? 'z' : 's';
  }));

  /* --- Höllenritter --- */
  PARTS.hellknight = {
    head: { ax: 6, ay: 11, rows: [
      'k...........k.',
      'kWk.......kWk.',
      '.kwk.kkkk.kwk.',
      '..kwkSSSSkwk..',
      '...kSSssssSk..',
      '..kSssssssssk.',
      '..kSssssssssk.',
      '..kskkkkkkkk..',
      '..kskeeeeeek..',
      '..kskkkkkkkk..',
      '..kSsssssssk..',
      '..kSSssssSSk..',
    ] },
  };
  const HELLKNIGHT = { head: PARTS.hellknight.head, weapon: flameSword };
  PARTS.shieldhell = shieldParts((() => {
    const rows = ['.kkkkkk.', 'kmmmmMMk', 'kmoOoOMk', 'kmzoOoMk'];
    const skullRows = ['kmWWWWMk', 'kWWWWWWk', 'kWkWWkWk', 'kWWWWWWk', 'kmWkWkMk', 'kmzWWSMk'];
    for (let i = 0; i < 20; i++) {
      if (i >= 5 && i < 11) rows.push(skullRows[i - 5]);
      else rows.push('kmzsxSMk');
    }
    rows.push('kmmmmMMk', '.kkkkkk.');
    return rows;
  })());

  /* ---------------- Fernkämpfer ---------------- */
  /* --- Riesenspinne --- */
  const SPB = ['B', 'b', 'd'], SPBd = ['b', 'd', 'd'];
  function spider(G, o) {
    const rear = o.rear || 0, ph = o.ph || 0;
    const th = [5, -8 - rear * 6], ab = [-7, -11 + rear * 2];
    // Beine weit gespreizt: zwei Paare nach vorn, zwei nach hinten; alle hinter dem Leib gezeichnet
    const feet = [18, 13, -8, -15];
    const legs = (far) => feet.forEach((fx, i) => {
      const off = ((i + (far ? 1 : 0)) % 2 ? 1 : -1) * ph * 2.5;
      const hip = add(th, [-1 - i * 1.2, far ? -1 : 1]);
      let foot = [fx + off + (far ? (i < 2 ? -3 : 3) : 0), -1];
      if (i === 0 && rear > 0.3) foot = add(th, [10 + rear * 3, 2 - rear * 3]);   // Vorderbeine nach vorn gestreckt
      const knee = [hip[0] + (foot[0] - hip[0]) * 0.5, Math.min(hip[1], foot[1]) - 5 - (far ? 0 : 1)];
      const ramp = far ? SPBd : SPB;
      chain(G, [[hip, knee, 1.0, ramp], [knee, foot, 0.8, ramp]]);
    });
    legs(true);
    legs(false);
    blob(G, ab[0], ab[1], 8, 6.5, SPB);
    [[-1, -5], [0, -5], [-1, -4], [0, -3], [-1, -2], [0, -2]].forEach(([dx, dy]) => G.set(ab[0] + dx, ab[1] + dy, 'M'));
    [[-5, -3], [-3, -5], [2, -4], [-6, -1], [4, -2], [-2, -6]].forEach(([dx, dy]) => G.set(ab[0] + dx, ab[1] + dy, 'H'));
    blob(G, th[0], th[1], 5, 4, SPB);
    const eye = o.alert ? 'E' : 'e';
    G.set(th[0] + 3, th[1] - 2, eye); G.set(th[0] + 4, th[1] - 1, 'e'); G.set(th[0] + 2, th[1] - 1, 'e'); G.set(th[0] + 1, th[1] - 2, 'e');
    const f0 = [th[0] + 5, th[1] + 1];
    chain(G, [[f0, o.open ? add(f0, [2, 3]) : add(f0, [1, 2]), 0.6, ['F', 'F', 'F']]]);
    if (o.open) chain(G, [[add(f0, [-1, 1]), add(f0, [-1, 4]), 0.6, ['F', 'F', 'F']]]);
    if (o.spit) { G.set(f0[0] + 3, f0[1] + 1, 'V'); G.set(f0[0] + 4, f0[1], 'V'); G.set(f0[0] + 5, f0[1] + 2, 'V'); }
  }
  FRAMES.spider = {
    draw0: (G) => spider(G, { rear: 0.4, alert: true }),
    draw1: (G) => spider(G, { rear: 0.7, alert: true }),
    draw2: (G) => spider(G, { rear: 1, alert: true, open: true }),
    shoot: (G) => spider(G, { rear: 0.8, open: true, spit: true }),
    stagger: (G) => spider(G, { rear: 0.15, ph: -1 }),
  };
  [1, 0, -1, 0].forEach((ph, i) => { FRAMES.spider['walk' + i] = (G) => spider(G, { ph: ph || (i === 1 ? 0.3 : -0.3) }); });

  /* --- Sumpfhexe & Flammenbeschwörer: Robe, Wurfarm mit Kugel --- */
  function caster(G, o, S) {
    const st = o.step || 0, lean = o.lean || 0;
    chain(G, [[[-4 + st * 3, -2], [-1 + st * 3, -2], 1.3, ['r', 'q', 'q']]]);
    chain(G, [[[2 - st * 3, -2], [5 - st * 3, -2], 1.3, ['R', 'r', 'q']]]);
    const shB = [lean - 3, -22];
    chain(G, [[shB, add(shB, [-2, 8]), 1.6, ['r', 'q', 'q']]]);
    if (S.staff) chain(G, [[add(shB, [-3, 12]), add(shB, [-1, -8]), 0.7, ['y', 'y', 'y']]]);
    robe(G, o);
    part(G, S.head, lean, -25, o.alert ? { map: { e: 'E' } } : {});
    const shF = [lean + 3, -22], h = o.hand || [5, 7];
    const hand = add(shF, h), el = add(shF, [h[0] * 0.5 + (h[1] < 0 ? -1 : 1), h[1] * 0.5 + 1]);
    chain(G, [[shF, el, 1.7, ['R', 'r', 'q']], [el, hand, 1.5, ['R', 'r', 'q']]]);
    chain(G, [[hand, hand, 1.3, ['H', 'h', 'h']]]);
    if (o.orb) blob(G, hand[0] + 1, hand[1] - o.orb, o.orb, o.orb, ['O', 'O', 'o']);
  }
  function casterFrames(S) {
    const F = {
      draw0: (G) => caster(G, { hand: [-1, -8], orb: 1.5, alert: true }, S),
      draw1: (G) => caster(G, { hand: [-4, -10], orb: 2, alert: true, lean: -1 }, S),
      draw2: (G) => caster(G, { hand: [-6, -11], orb: 2.6, alert: true, lean: -1 }, S),
      shoot: (G) => caster(G, { hand: [9, -2], lean: 1, sway: -1, step: 0.4 }, S),
      stagger: (G) => caster(G, { hand: [1, 4], lean: -2, sway: 1, step: -0.5 }, S),
    };
    [0, 1, 0, -1].forEach((st, i) => { F['walk' + i] = (G) => caster(G, { step: st, sway: -st, hand: [4, 6 - Math.abs(st)], orb: 1.2 }, S); });
    return F;
  }
  PARTS.hag = {
    head: { ax: 6, ay: 11, rows: [
      '....kkkk......',
      '...kRRrrk.....',
      '..kRrrrrrk....',
      '.kRrrYyyyrk...',
      '.kRrYyHHHhk...',
      'kRrYyHHeHHkk..',
      'kRrYyhHHHHHHk.',
      'kRrYyhhHHkkk..',
      'kRrYyyhhHHk...',
      'kRrrYyyhhk....',
      '.kRrrYyyrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  PARTS.pyromancer = {
    head: { ax: 6, ay: 11, rows: [
      '.k........k...',
      'kYk......kYk..',
      'kyYk.kkkkYyk..',
      '.kyYkRRrrkk...',
      '..kRrrrrrrk...',
      '.kRrrqqqqqrk..',
      'kRrrqkkkkkqk..',
      'kRrrqkekekkk..',
      'kRrrqkkkkkkk..',
      'kRrrrqkkkkqk..',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* ---------------- Schwergewichte (heavy) ---------------- */
  /** S: { parts: { head, belt, boot, pauldron }, weapon(G, hand, ang), behind(G, hipY, lean, o), bootShade } */
  function heavy(G, o, S) {
    const P = S.parts, lean = o.lean || 0;
    const lf = limbPts([5, -24], o.legF[0], o.legF[1], 11, 10);
    const lb = limbPts([-5, -24], o.legB[0], o.legB[1], 11, 10);
    const s = -1 - Math.max(lf.ankle[1] + 3, lb.ankle[1] + 3);
    const hipY = -24 + s;
    const shB = [lean - 9, hipY - 19], shF = [lean + 11, hipY - 19];
    const elB = add(shB, o.armB[0]), haB = add(shB, o.armB[1]);
    if (S.behind) S.behind(G, hipY, lean, o);
    chain(G, [[shB, elB, 3.2, BRd], [elB, haB, 2.8, BRd]]);
    chain(G, [[haB, haB, 2.6, BRd]]);
    const leg = (lg, ramp, back) => {
      const L2 = offY(lg, s);
      chain(G, [[L2.hip, L2.knee, 3.6, ramp], [L2.knee, L2.ankle, 3.1, ramp]]);
      part(G, P.boot, L2.ankle[0], L2.ankle[1], back ? { map: S.bootShade || { F: 'f' } } : {});
    };
    leg(lb, BRd, true);
    leg(lf, BR, false);
    part(G, P.belt, lean * 0.3, hipY - 1);
    bruteTorso(G, hipY - 1, lean);
    part(G, P.head, lean + 5, hipY - 24, o.alert ? { map: { e: 'E', E: 'E' } } : {});
    const aa = o.aa, hand = add(shF, [Math.cos(aa) * 14, Math.sin(aa) * 14]);
    const el = add(shF, [Math.cos(aa) * 7 + Math.sin(aa) * 2, Math.sin(aa) * 7 - Math.cos(aa) * 2]);
    if (o.bladeBehind) S.weapon(G, hand, aa - 0.4);
    chain(G, [[shF, el, 3.3, BR], [el, hand, 2.9, BR]]);
    if (!o.bladeBehind) S.weapon(G, hand, aa - 0.4);
    chain(G, [[hand, hand, 2.6, BR]]);
    if (P.pauldron) part(G, P.pauldron, shF[0], shF[1] - 1);
  }
  const HEAVY_POSES = {
    windup0: { legF: [0.35, 0.25], legB: [-0.3, 0.1], lean: -1, aa: -0.7, armB: [[-3, 7], [-1, 13]], alert: true },
    windup1: { legF: [0.4, 0.3], legB: [-0.35, 0.1], lean: -2, aa: -2.2, armB: [[-2, 7], [1, 12]], alert: true, bladeBehind: true },
    attack: { legF: [0.6, 0.45], legB: [-0.5, 0.1], lean: 3, aa: 0.75, armB: [[-4, 8], [-6, 15]], alert: true },
    recover: { legF: [0.5, 0.4], legB: [-0.4, 0.1], lean: 2, aa: 1.1, armB: [[-4, 8], [-5, 15]] },
    stagger: { legF: [0.25, 0.2], legB: [-0.5, 0.35], lean: -3, aa: -0.3, armB: [[-5, 5], [-10, 8]] },
  };
  function heavyFrames(S) {
    const F = {};
    for (const [n, o] of Object.entries(HEAVY_POSES)) F[n] = (G) => heavy(G, o, S);
    [[0.4, 0.2, -0.3, 0.15], [0.15, 0.1, 0.0, 0.7], [-0.3, 0.15, 0.4, 0.2], [0.0, 0.7, 0.15, 0.1]].forEach((w, i) => {
      F['walk' + i] = (G) => heavy(G, {
        legF: [w[0], w[1]], legB: [w[2], w[3]], lean: i % 2, aa: 0.9 + (i % 2) * 0.08,
        armB: [[-3 + (i === 2 ? 2 : i === 0 ? -2 : 0), 8], [-2 + (i === 2 ? 3 : i === 0 ? -3 : 0), 14]],
      }, S);
    });
    return F;
  }

  // Waffen der Schwergewichte (Hand, Winkel)
  function club(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-4), P(8), 1.6, ['M', 'm', 'n']], [P(8), P(18), 2.6, ['M', 'm', 'n']], [P(18), P(27), 3.4, ['M', 'm', 'n']]]);
    [[11, 2], [16, -2], [22, 3], [25, -2]].forEach(([d, w]) => G.set(...P(d, w), 'n'));
    [[20, -3], [21, -3], [26, 3], [27, 2], [14, 2]].forEach(([d, w]) => G.set(...P(d, w), 'V'));
  }
  function anchorClub(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    const IR = ['M', 'm', 'n'];
    chain(G, [[P(-9), P(-9), 1.6, IR]]);
    chain(G, [[P(-6), P(26), 1.3, IR], [P(-6, -4), P(-6, 4), 0.9, IR]]);
    chain(G, [[P(26), P(22, 7), 1.5, IR], [P(22, 7), P(17, 9), 1.0, IR], [P(26), P(22, -7), 1.5, IR], [P(22, -7), P(17, -9), 1.0, IR]]);
    [[8, 1], [15, -1], [23, 5]].forEach(([d, w]) => G.set(...P(d, w), 'V'));
  }
  function flameAxe(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-4), P(27), 1.0, ['L', 'l', 'l']]]);
    chain(G, [[P(22, -2), P(21, -8), 2.8, ['M', 'm', 'n']], [P(22, 2), P(21, 8), 2.8, ['M', 'm', 'n']]]);
    chain(G, [[P(18, -10), P(25, -10), 1.0, ['W', 'w', 'w']], [P(18, 10), P(25, 10), 1.0, ['W', 'w', 'w']]]);
    // Flammen züngeln über die Schneiden
    [[-1, 0], [1, 0]].forEach(([s]) => {
      for (let d = 17; d <= 26; d += 3) chain(G, [[P(d, s * 12), P(d + 1, s * (14 + (d % 2) * 2)), 0.6, ['O', 'o', 'o']]], false);
    });
    chain(G, [[P(27, 0), P(30, 0), 0.7, ['O', 'o', 'o']]], false);
  }

  /* --- Moderhüne (Baumriese) --- */
  PARTS.treant = {
    head: { ax: 5, ay: 11, rows: [
      '.kVk.kVk.kVk',
      'kVvVkVvVkVvk',
      'kvVVVvVVVvk.',
      'kTtsSSSSssk.',
      'kTtssSSSssk.',
      'kTtkkkskkSk.',
      'kTtkeksekSk.',
      'kTttssssssk.',
      'kTtskkkkksk.',
      'kTttssssssk.',
      '.kTtttsssk..',
      '..kkkkkkk...',
    ] },
    belt: { ax: 11, ay: 0, rows: [
      'kTTTTTTTTTTTTTTTTTTTTTk',
      'kTtttttttttttttttttttTk',
      '.kkTtk.kTtk.kTtk.kTtkk.',
      '..kTk...kTk..kTtk.kTk..',
      '..kk.....kk...kk...kk..',
    ] },
    boot: { ax: 4, ay: 0, rows: [
      '.kssssk...',
      'ktttttsSk.',
      'kTtkkktsSk',
      'kk....kkkk',
    ] },
    pauldron: { ax: 5, ay: 4, rows: [
      '..kVkVk....',
      '.kVvVvVkk..',
      'kVvVvVvVvk.',
      'kvVvVvVvVk.',
      '.kvvvvvvvk.',
      '..kkkkkkk..',
    ] },
  };
  const TREANT = { parts: PARTS.treant, weapon: club, bootShade: { s: 't', S: 's' } };

  /* --- Moortroll --- */
  PARTS.troll = {
    head: { ax: 5, ay: 11, rows: [
      '..kkkkkkk...',
      '.kSSSSSssk..',
      'kSssssssstk.',
      'kSssksskstk.',
      'kssseSseSstk',
      'kssssSSSssk.',
      'ksssssSSSSk.',
      'kWsssssssWk.',
      'kWtkkkkktWk.',
      '.ktttttttk..',
      '..kTTTTTk...',
      '...kkkkk....',
    ] },
    belt: PARTS.brute.belt,
    boot: { ax: 4, ay: 0, rows: [
      '.kssssk...',
      'ksssssssk.',
      'kttttttttk',
      'kkkkkkkkkk',
    ] },
    pauldron: null,
  };
  const TROLL = {
    parts: PARTS.troll, weapon: anchorClub, bootShade: { s: 't', t: 'T' },
    behind: (G, hipY, lean) => {   // Moosbüschel auf dem Rücken
      for (let i = 0; i < 6; i++) chain(G, [[[lean - 11 + i * 2, hipY - 20], [lean - 13 + i * 2, hipY - 24 - (i % 2) * 2], 0.7, ['V', 'V', 'v']]]);
    },
  };

  /* --- Ork-Kriegsherr --- */
  PARTS.warlord = {
    head: { ax: 5, ay: 11, rows: [
      'k.........k.',
      'kWk.kkkk.kWk',
      '.kwkIIIIkwk.',
      '..kIIiiiijk.',
      '.kIiiiiiiijk',
      '.kjjjjjjjjk.',
      '.kSsskeskek.',
      '.kSssssssSk.',
      '.kSsSSSSssk.',
      '.kWsssssWsk.',
      '.kWtkkkktWk.',
      '..kkkkkkkk..',
    ] },
    belt: PARTS.brute.belt, boot: PARTS.brute.boot, pauldron: PARTS.brute.pauldron,
  };
  const WARLORD = { parts: PARTS.warlord, weapon: cleaver };

  /* --- Gehörnter Schlächter --- */
  PARTS.demon = {
    head: { ax: 5, ay: 11, rows: [
      '.k........k.',
      'kWk......kWk',
      'kwWk....kWwk',
      '.kwWkkkkWwk.',
      '..kSSSSSSk..',
      '.kSsssssssk.',
      '.kSskeskesk.',
      '.kSsssssssk.',
      '.ksSssssssk.',
      '.kWsRRRRsWk.',
      '..kWtkkkWk..',
      '...kkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: { ax: 4, ay: 0, rows: [
      '.ktttk....',
      'kttttttk..',
      'kTTTTTTTk.',
      'kkkkkkkkk.',
    ] },
    pauldron: PARTS.brute.pauldron,
  };
  const DEMON = {
    parts: PARTS.demon, weapon: flameAxe, bootShade: { t: 'T' },
    behind: (G, hipY, lean, o) => tail(G, [lean - 6, hipY - 4], [[0, 0], [-8, 4], [-14, 2 - (o.lean || 0)], [-18, -4], [-19, -9]], 2.0, BRd,
      (p) => tri(G, add(p, [-3, 1]), add(p, [3, 1]), add(p, [0, -5]), 'T')),
  };

  /* ---------------- Paletten der neuen Gegner ---------------- */
  const RAGE = { e: '#ff2a20', E: '#ffb0a0', M: '#ffc0b0', m: '#d8402e', n: '#7a1a14' };
  Object.assign(PAL, {
    werewolf: {
      k: '#120c0a', G: '#9a8a78', g: '#6a5a4e', d: '#463a34', D: '#2a221e',
      c: '#2a2a3a', C: '#3e3e52', W: '#f0e8d8', w: '#b8a890', R: '#8a1c1c', e: '#ffd040', E: '#ffffff',
    },
    drowned: {
      k: '#0c120e', G: '#a8b8a0', g: '#78907a', d: '#4e6452', D: '#2c3c30',
      c: '#2a3028', C: '#3e4a3a', h: '#3a5a2a', W: '#e0e4cc', w: '#a8ac94', R: '#3a1a1a', e: '#7affc8', E: '#ffffff',
    },
    goblin: {
      k: '#08060a', G: '#8a8496', g: '#5e5668', d: '#3a3244', D: '#221c2a',
      c: '#4a1a14', C: '#6a2a1a', W: '#e8e0c8', w: '#a89a80', R: '#8a1c1c', e: '#ff3a2a', E: '#ffd0a0',
      M: '#d8dee8', m: '#8a929e', n: '#4a505a', L: '#7a5a3a', l: '#4a3420',
    },
    imp: {
      k: '#0e0404', G: '#e0503a', g: '#a8302a', d: '#701a18', D: '#400c0c',
      c: '#2a0e0e', C: '#4a1a14', W: '#f0e0c0', w: '#b0986a', R: '#2a0606', e: '#ffd040', E: '#ffffff',
      N: '#7a1a1a', n: '#4a0c0c',
    },
    huntsman: {
      k: '#0c0a08', R: '#5a5a38', r: '#3c3c24', q: '#22220f', B: '#8a6a40', b: '#4e3a22',
      e: '#c8ff7a', E: '#ffffff', W: '#d8dce2', w: '#8a9098', L: '#6a4a2a', l: '#3e2a16', A: '#e8dcc0', a: '#a89878',
      M: '#a07a4a', m: '#7a5a32', z: '#3a2a16', S: '#8a8a92', s: '#5a5a62', X: '#a02020', x: '#5a0e0e', o: '#ffb050',
    },
    lizard: {
      k: '#08100a', R: '#6a9a52', r: '#46703a', q: '#284a22', B: '#d8b860', b: '#8a6a28',
      e: '#ffd040', E: '#ffffff', W: '#e4eaf2', w: '#9aa2ae', L: '#5a4632', l: '#3a2c20',
      M: '#8a8a5a', m: '#5e6238', z: '#2e3218', S: '#b0aa70', s: '#7a7a48', X: '#c83a2a', x: '#6a1a10', o: '#ffb050',
    },
    orcguard: {
      k: '#08080a', R: '#707078', r: '#4c4c56', q: '#2a2a32', B: '#8a5030', b: '#4a2a14',
      H: '#5a7a4a', h: '#3a5430', S: '#7a7a84', s: '#4a4a54', e: '#ff5a2a', E: '#ffd0a0',
      W: '#e8e0c8', w: '#a8a090', L: '#5a3a22', l: '#3a2414',
      M: '#8a8a94', m: '#5a5a64', z: '#2a2a32', X: '#8a2a1a', x: '#4a120a', o: '#ffb050',
    },
    hellknight: {
      k: '#060406', R: '#4a4450', r: '#2a2630', q: '#141218', B: '#c8401a', b: '#6a1a0a',
      S: '#6a6470', s: '#3e3a44', G: '#e8ecf4', g: '#9aa2b0', W: '#e8dcc0', w: '#a89878', e: '#ff5a1e', E: '#ffd060',
      L: '#2a1a1a', l: '#140a0a', o: '#ff7a1e', O: '#ffd060',
      M: '#5a5460', m: '#3a3440', z: '#1a1620', X: '#c8401a', x: '#6a1a0a',
    },
    spider: {
      k: '#0a080c', B: '#86768e', b: '#5a4c64', d: '#342a3e', H: '#a898b0', M: '#c02020',
      e: '#ff3a2a', E: '#ffffff', F: '#e8e0d0', V: '#9aff5a',
    },
    hag: {
      k: '#0a0a0c', R: '#4a4054', r: '#2e2838', q: '#1a1620', B: '#4a6a3a', b: '#2a4020',
      H: '#8a9a6a', h: '#5a6a44', Y: '#b8b8b0', y: '#7a7a74', O: '#d090ff', o: '#8a3ac8', e: '#ffd040', E: '#ffffff',
    },
    pyromancer: {
      k: '#080406', R: '#3a2020', r: '#241414', q: '#120808', B: '#c8401a', b: '#6a1a0a',
      H: '#c04030', h: '#7a2018', Y: '#e8dcc0', y: '#a89878', O: '#ffd060', o: '#ff6a1e', e: '#ffd040', E: '#ffffff',
    },
    treant: {
      k: '#0c0a08', S: '#7a6a4a', s: '#5a4a32', t: '#3e3222', T: '#241c12',
      I: '#3a6a2a', i: '#24461a', j: '#142a0e', W: '#8ab04a', V: '#6a9a3a', v: '#3e6a24',
      M: '#8a6a42', m: '#5e4628', n: '#3a2a16', L: '#4a3420', l: '#2a1c10', e: '#d8ff6a', E: '#ffffff',
    },
    troll: {
      k: '#0a0c08', S: '#8a9a7a', s: '#647458', t: '#46523c', T: '#2a3424',
      I: '#5a4a30', i: '#3a2e1c', j: '#22180c', W: '#e8e0c8', L: '#4a3a2a', l: '#2a2014',
      M: '#8a5a3a', m: '#5a3a22', n: '#3a2414', V: '#4a6a2a', v: '#2a4018', e: '#ffcc33', E: '#fff2b8',
    },
    warlord: {
      k: '#060806', S: '#4a5a44', s: '#34402e', t: '#222a1e', T: '#141a10',
      I: '#5a5a62', i: '#3a3a42', j: '#1e1e24', W: '#d8d4c8', w: '#a8a498',
      M: '#eef0f4', m: '#8e949e', n: '#4e535c', L: '#4a2c1c', l: '#2a180e', F: '#3a2e2a', f: '#1e1816',
      e: '#ff5a2a', E: '#ffd0a0',
    },
    demon: {
      k: '#0a0204', S: '#b0302a', s: '#7a1c18', t: '#4a0e0c', T: '#2a0606',
      I: '#3a3036', i: '#22181e', j: '#120a0e', W: '#e8dcc0', w: '#a89878', R: '#2a0606',
      M: '#7a6a72', m: '#4e4048', n: '#2a2026', L: '#3a2014', l: '#1e100a', o: '#ff7a1e', O: '#ffd060',
      e: '#ffd040', E: '#ffffff',
    },
  });
  PAL.thrower = PAL.goblin;
  PAL.shieldbark = PAL.huntsman;
  PAL.shieldshell = PAL.lizard;
  PAL.shieldorc = PAL.orcguard;
  PAL.shieldhell = PAL.hellknight;

  // Champions: goldene und glutrote Färbung wie bei den alten Elite-Varianten
  const EL_HUNT = { R: '#6a3a2a', r: '#4a2418', q: '#2a120a', B: '#e8b848', b: '#8a6a20', e: '#ffd040', A: '#ffe080', a: '#c09a48', X: '#e8b848', x: '#8a5a10', M: '#c09050', m: '#8a6030', S: '#e8b848', s: '#a07a28' };
  const EL_LIZ = { R: '#a8543a', r: '#7a3424', q: '#461a10', B: '#ffd060', b: '#c08a20', e: '#ff3a2a', M: '#a07a3a', m: '#7a5424', S: '#ffd060', s: '#c08a20', X: '#ffd060', x: '#8a5a10' };
  const EL_ORC = { R: '#a08850', r: '#70582a', q: '#3a2a10', B: '#e8b848', H: '#7a5a3a', h: '#4a3420', S: '#c09a48', s: '#7a5a20', X: '#e8b848', x: '#8a5a10', e: '#ffd040', M: '#c0a060', m: '#8a6a30' };
  const EL_HELL = { R: '#6a5020', r: '#4a3410', q: '#2a1a06', B: '#ffd060', b: '#c08a20', S: '#c09a48', s: '#7a5a20', e: '#ffffff', M: '#c0a060', m: '#8a6a30', o: '#ffd060', O: '#fff6c0', X: '#ffd060', x: '#c08a20' };
  const EL_GOB = { G: '#7a5a48', g: '#5a3a2e', d: '#3a2018', D: '#22100a', c: '#8a6a1a', C: '#c8a040', e: '#ffd040', M: '#ffe080', m: '#c09a48', L: '#c09a48', l: '#7a5a20' };
  const EL_TREANT = { V: '#e0a030', v: '#a0501a', W: '#ffd040', S: '#8a5a3a', s: '#6a3a22', e: '#ff7a2a', I: '#a0501a', i: '#6a2a10' };
  const EL_TROLL = { S: '#b08a7a', s: '#8a5a50', t: '#5e3232', T: '#381c1c', M: '#c09a48', m: '#7a5a20', e: '#ffd040' };
  const EL_WAR = { S: '#6a3a34', s: '#4a2420', t: '#2e1412', T: '#1a0a08', I: '#c09a48', i: '#7a5a20', e: '#ffd040' };
  const EL_DEMON = { S: '#6a5274', s: '#46365a', t: '#2a2036', T: '#160e1e', W: '#ffd060', w: '#c08a20', e: '#ffffff', o: '#ffd060', O: '#fff6c0' };
  Object.assign(VARIANTS, {
    werewolf: { elite: { G: '#a85a48', g: '#7a3428', d: '#4e1e18', D: '#2e0e0c', e: '#ff3a2a', W: '#fff0b0', w: '#e0b860' } },
    drowned: { elite: { G: '#d8c8a0', g: '#a8885a', d: '#6a4a2a', D: '#3a2412', h: '#8a6a1a', e: '#ffd040', c: '#3a1a0a', C: '#6a3a14' } },
    goblin: { elite: EL_GOB },
    thrower: { elite: EL_GOB },
    imp: { elite: { G: '#4a3a50', g: '#2e2434', d: '#1a1420', D: '#0e0a12', W: '#ffd060', w: '#c08a20', N: '#8a5a1a', n: '#5a3a10', e: '#ff7a2a' } },
    huntsman: { elite: EL_HUNT }, shieldbark: { elite: EL_HUNT },
    lizard: { elite: EL_LIZ }, shieldshell: { elite: EL_LIZ },
    orcguard: { elite: EL_ORC }, shieldorc: { elite: EL_ORC },
    hellknight: { elite: EL_HELL }, shieldhell: { elite: EL_HELL },
    spider: { elite: { B: '#6a4a20', b: '#4a3010', d: '#2a1a08', H: '#c8a040', M: '#ffd040', e: '#ffd040' } },
    hag: { elite: { R: '#5a2a3a', r: '#3a1a24', q: '#200a10', B: '#c8a040', b: '#7a5a20', O: '#ffd060', o: '#c07a1a', e: '#ff5a2a' } },
    pyromancer: { elite: { R: '#2a2a34', r: '#1a1a22', q: '#0a0a10', B: '#ffd060', b: '#c08a20', O: '#fff6c0', o: '#ffd060', Y: '#ffd060', y: '#c08a20' } },
    treant: { elite: EL_TREANT, rage: RAGE, eliteRage: { ...EL_TREANT, ...RAGE } },
    troll: { elite: EL_TROLL, rage: RAGE, eliteRage: { ...EL_TROLL, ...RAGE } },
    warlord: { elite: EL_WAR, rage: RAGE, eliteRage: { ...EL_WAR, ...RAGE } },
    demon: { elite: EL_DEMON, rage: RAGE, eliteRage: { ...EL_DEMON, ...RAGE } },
  });

  /* ---------------- Bilder der neuen Gegner ---------------- */
  Object.assign(FRAMES, {
    werewolf: crawlerFrames(WEREWOLF),
    huntsman: guardFrames(HUNTSMAN),
    shieldbark: shieldFrames(PARTS.shieldbark),
    treant: heavyFrames(TREANT),
    drowned: crawlerFrames(DROWNED),
    lizard: guardFrames(LIZARD),
    shieldshell: shieldFrames(PARTS.shieldshell),
    hag: casterFrames({ head: PARTS.hag.head, staff: true }),
    troll: heavyFrames(TROLL),
    goblin: crawlerFrames(GOBLIN),
    orcguard: guardFrames(ORCGUARD),
    shieldorc: shieldFrames(PARTS.shieldorc),
    thrower: throwerFrames(),
    warlord: heavyFrames(WARLORD),
    imp: crawlerFrames(IMP),
    hellknight: guardFrames(HELLKNIGHT),
    shieldhell: shieldFrames(PARTS.shieldhell),
    pyromancer: casterFrames({ head: PARTS.pyromancer.head }),
    demon: heavyFrames(DEMON),
  });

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
  // neue Figuren: Dateinamen aus den Varianten ableiten (eliteRage → typ-elite-rage.png)
  for (const t of Object.keys(FRAMES)) {
    if (VARIANT_FILES[t] || !VARIANTS[t]) continue;
    VARIANT_FILES[t] = {};
    for (const v of Object.keys(VARIANTS[t])) VARIANT_FILES[t][v] = `${t}-${v.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}.png`;
  }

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
