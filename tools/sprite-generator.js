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
  // Hexer (Vesh'kar): dieselben Farbbuchstaben (Abdunkeln & Glüh-Variante greifen) – aschfahle, bemalte Haut,
  // schwarzes Haar, Widderschädel als Maske, dunkle Kutte (M/m/n), Beinwickel (F/f/g), Knochenarmschienen (L/l),
  // Blutkristall am Stab (B/b/c), violette Runen (P/p), Blutbemalung (R), Knochen (W/w/v)
  PAL.hexer = {
    k: '#120a12',
    H: '#cfc2c8', s: '#9c8c98', S: '#6a5a6c', q: '#3e3246',    // aschfahle Haut
    h: '#181018', j: '#3a2838',                                // Haar
    F: '#5e3e62', f: '#3c2642', g: '#24142a',                  // Beinwickel
    L: '#a89878', l: '#6a5c48',                                // Knochenarmschienen (vergilbt)
    G: '#d8304a', y: '#7a1024',                                // Blutkristall am Gürtel
    M: '#54405c', m: '#33243c', n: '#1e1426',                  // Kutte
    W: '#f2ead6', w: '#cabe9e', v: '#8a7e62',                  // Widderschädel & Knochen
    e: '#d080ff',                                              // glühende Augenhöhle
    B: '#ffb8d0', b: '#e0304a', c: '#8a1030',                  // Blutkristall am Stab
    P: '#b468ff', p: '#6a2aa8',                                // Runen
    R: '#a01a2c',                                              // Blutbemalung
  };
  // Krallenbestie (Rhazka): dieselben Farbbuchstaben – bronzene Haut, wilde kupferrote Mähne mit Zopf, blaue
  // Kriegsbemalung (R), Wolfsfell über der Schulter (F/f/g, auch Beinwickel), Brust- und Hüftleder (M/m/n),
  // eiserne Fesseln als Armschienen (L/l), Kettenschnalle (G/y), Reißzahnkette (W/w/v), Klauen aus B/b/c
  PAL.clawer = {
    k: '#140a0c',
    H: '#e8ac84', s: '#b87652', S: '#844a32', q: '#4e281c',    // Haut
    h: '#8a2414', j: '#d0582a',                                // Mähne
    F: '#5c5258', f: '#3a3238', g: '#211c22',                  // Wolfsfell, Beinwickel
    L: '#9298a4', l: '#545a66',                                // Eisenfesseln
    G: '#b8bcc6', y: '#5e626c',                                // Kettenschnalle
    M: '#4a4e5e', m: '#30323e', n: '#1c1d26',                  // dunkles Leder
    W: '#f4ecd4', w: '#cabe9a', v: '#86785a',                  // Reißzähne
    e: '#ffc83a',                                              // Raubtierauge
    B: '#f4f8ff', b: '#a8b8d0', c: '#56647c',                  // Klauen
    R: '#3a72d8',                                              // Kriegsbemalung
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
    W: '#d4dae4', e: '#ffcc33', E: '#fff2b8', R: '#7a1a14',
  };

  // Paletten-Varianten (überschreiben einzelne Farben)
  /* Gezeichnet (Meisterschaft, Grad 100): eigene Palette je Barbar – marked und markedGlow (volle Energie: dazu die
     Glut der Waffe). Korvan: goldgefasste Klinge, blutroter Umhang, geschwärzter Helm mit Gold · Grakhul: schwarzes
     Fell, glimmende Brandrune im Axtblatt, Gold statt Bronze · Vesh'kar: blutrote Kutte, goldene Runen, Blutkristall ·
     Rhazka: blutgravierte Klauen, rote Kriegsbemalung, glühende Mähne */
  const MARKED = {
    player: { B: '#fff4c8', b: '#e8c060', c: '#a8702a', M: '#b8a890', m: '#6a5a44', n: '#2e2418', G: '#ffe080', y: '#c08a28',
      F: '#a02a20', f: '#6a1616', g: '#3a0a0a', e: '#ff7a3a' },
    axeman: { F: '#3a3236', f: '#262024', g: '#141014', B: '#ffe0c0', b: '#e07a4a', c: '#8a2a18', G: '#ffd34a', y: '#a87a20',
      R: '#ff3a20', M: '#8a7a70', m: '#4e4440', n: '#2a2220', e: '#ffd040' },
    hexer: { M: '#5a1a2a', m: '#3a1020', n: '#20080e', B: '#fff0f4', b: '#ff3a5a', c: '#9a0a24', P: '#ffd34a', p: '#b07a18',
      W: '#fff4dc', e: '#ffb040', R: '#e0203a' },
    clawer: { B: '#fff0e8', b: '#e08a80', c: '#8a2a2a', R: '#d8202a', j: '#f07a2a', h: '#a0300e', W: '#f8e8c0', e: '#ff6a3a',
      L: '#a08a60', l: '#5a4a30' },
  };
  const markedVariants = (m, glow) => ({ marked: m, markedGlow: { ...m, ...glow } });
  /* Ruhmestaten (js/deeds.js): Knochenweiß – bleiche Haut, Knochenrüstung, Waffe mit kaltem Glühen;
     Blutgold – Rüstung in Blutrot und Gold wie die Champions (Gold führt, anders als Gezeichnet mit Goldfassung) */
  const BONE_SKIN = { H: '#e8e0d4', s: '#bcb2a4', S: '#8a8072', q: '#544c44' };
  const BONE_EDGE = { B: '#f0faff', b: '#a8d8f0', c: '#5a8aa8', e: '#8ad8ff' };
  const PAL_BONE = {
    player: { ...BONE_SKIN, ...BONE_EDGE, h: '#d8d4cc', j: '#a8a49c', F: '#e4dcc8', f: '#b4aa94', g: '#7a7060', L: '#c8bca4', l: '#8a7e66',
      G: '#d8e8f0', y: '#8aa0b0', M: '#f4f0e4', m: '#c4bca8', n: '#847c6a', W: '#ffffff', w: '#e0d8c4', v: '#a49a84' },
    axeman: { ...BONE_SKIN, ...BONE_EDGE, h: '#e0dcd4', j: '#b0aaa0', F: '#e8e4dc', f: '#b8b2a8', g: '#7c766c', L: '#c8bca4', l: '#8a7e66',
      G: '#d8e8f0', y: '#8aa0b0', M: '#ece6d6', m: '#b4aa94', n: '#6e6656', W: '#ffffff', w: '#e0d8c4', v: '#a49a84',
      I: '#d8d0bc', i: '#9a907c', R: '#6ab8e8', T: '#c8bca4', t: '#8a7e66' },
    hexer: { H: '#ece6e4', s: '#c0b6b6', S: '#8a8086', q: '#544c56', h: '#e8e4e0', j: '#b0aaa6', F: '#d8d0c0', f: '#a49a88', g: '#6a6254',
      L: '#f0e8d4', l: '#b8ae96', G: '#a8e0ff', y: '#4a8ab0', M: '#e0d8c6', m: '#a89e8a', n: '#6a6252', W: '#ffffff', w: '#dcd4c0', v: '#9a9080',
      e: '#8ad8ff', B: '#e8f8ff', b: '#8ad0f8', c: '#3a7aa8', P: '#a8e8ff', p: '#4a9ad0', R: '#5aa8d8' },
    clawer: { H: '#ece4da', s: '#c0b4a6', S: '#8a7e72', q: '#544a42', h: '#c8c4bc', j: '#f0ece4', F: '#e8e4dc', f: '#b8b2a8', g: '#7c766c',
      L: '#d8d0bc', l: '#9a907c', G: '#e8e4dc', y: '#a49a8c', M: '#c8bca4', m: '#8a7e66', n: '#54493a', W: '#ffffff', w: '#e0d8c4', v: '#a49a84',
      e: '#8ad8ff', B: '#f4fcff', b: '#b8e0f8', c: '#5a8ab0', R: '#6ab8e8' },
  };
  const GOLD_ARMOR = { F: '#a8141c', f: '#6a0a10', g: '#3a0408', G: '#ffe07a', y: '#c08a20', W: '#ffe8a0', w: '#e0a840', v: '#9a6a18' };
  const PAL_BLOODGOLD = {
    player: { ...GOLD_ARMOR, L: '#5a1014', l: '#300608', M: '#ffd34a', m: '#c08a20', n: '#6a4408', e: '#ff4a2a',
      B: '#fff0b0', b: '#ffc040', c: '#b0601a' },
    axeman: { ...GOLD_ARMOR, L: '#5a1014', l: '#300608', M: '#ffd34a', m: '#c08a20', n: '#6a4408', e: '#ff4a2a',
      B: '#fff0b0', b: '#ffc040', c: '#b0601a', I: '#e0a830', i: '#8a5a10', R: '#ffd34a', T: '#5a1014', t: '#300608' },
    hexer: { ...GOLD_ARMOR, M: '#d8a030', m: '#9a6a18', n: '#5a3a08', L: '#ffd34a', l: '#a87a20', G: '#ff3a3a', y: '#8a0a10', e: '#ff4a2a',
      B: '#ffe0e0', b: '#ff2a3a', c: '#8a0a18', P: '#ff4a3a', p: '#a01020', R: '#ffd34a' },
    clawer: { ...GOLD_ARMOR, L: '#ffd34a', l: '#a87a20', M: '#8a0e18', m: '#5a0810', n: '#2e0408', e: '#ffd040',
      B: '#fff4c0', b: '#ffc848', c: '#b07018', R: '#ffd34a', h: '#5a0a0a', j: '#a8141c' },
  };
  /* Lohn der Tiefe (Endloser Abstieg, Kreis VI): Abgrund – Rüstung in Schwarz und Violett, aschfahle Haut,
     Waffe mit kalt-violettem Glimmen (bei voller Energie lodert es weiß-violett) */
  const ABYSS_SKIN = { H: '#c8c2cc', s: '#9893a2', S: '#686474', q: '#3c3846' };
  const ABYSS_EDGE = { B: '#f0e4ff', b: '#c0a0f0', c: '#6a3aa8', e: '#c88aff' };
  const ABYSS_ARMOR = { F: '#3a2a4c', f: '#241a32', g: '#120c1a', G: '#b07ae8', y: '#5a2e8a', W: '#d8ccec', w: '#9a88b8', v: '#5a4a74' };
  const PAL_ABYSS = {
    player: { ...ABYSS_SKIN, ...ABYSS_EDGE, ...ABYSS_ARMOR, h: '#2a2232', j: '#1a1420', L: '#3e3050', l: '#221a2e',
      M: '#2a2234', m: '#1a1422', n: '#0e0a14' },
    axeman: { ...ABYSS_SKIN, ...ABYSS_EDGE, ...ABYSS_ARMOR, h: '#2e2636', j: '#1c1624', L: '#3e3050', l: '#221a2e',
      M: '#2a2234', m: '#1a1422', n: '#0e0a14', I: '#4a3a62', i: '#2a2040', R: '#b070ff', T: '#3e3050', t: '#221a2e' },
    hexer: { ...ABYSS_SKIN, ...ABYSS_EDGE, ...ABYSS_ARMOR, h: '#2e2636', j: '#1c1624', L: '#6a4a9a', l: '#3a2a5a',
      M: '#2a2234', m: '#1a1422', n: '#0e0a14', P: '#d0a8ff', p: '#7a4ab8', R: '#a060f0' },
    clawer: { ...ABYSS_SKIN, ...ABYSS_EDGE, ...ABYSS_ARMOR, h: '#1e1826', j: '#3a2e48', L: '#4a3a62', l: '#2a2040',
      M: '#2a2234', m: '#1a1422', n: '#0e0a14', R: '#b070ff' },
  };
  const ABYSS_GLOW = { B: '#ffffff', b: '#e4ccff', c: '#a060ff', e: '#f4e0ff' };
  const deedVariants = (hero, boneGlow, goldGlow) => ({
    bone: PAL_BONE[hero], boneGlow: { ...PAL_BONE[hero], ...boneGlow },
    gold: PAL_BLOODGOLD[hero], goldGlow: { ...PAL_BLOODGOLD[hero], ...goldGlow },
    abyss: PAL_ABYSS[hero], abyssGlow: { ...PAL_ABYSS[hero], ...ABYSS_GLOW, ...(hero === 'hexer' ? { P: '#f4e4ff', p: '#c080ff' } : {}),
      ...(hero === 'clawer' || hero === 'axeman' ? { R: '#e0c0ff' } : {}) },
  });
  const ELITE_CULT = { R: '#64303a', r: '#44202a', q: '#22090f', B: '#e8b848', b: '#8a6a20', e: '#ffd040', X: '#e8b848', x: '#8a5a10' };
  const VARIANTS = {
    player: {
      glow: { B: '#fffbe8', b: '#ffd88a', c: '#e88a30' },       // Klinge glüht bei voller Energie
      ...markedVariants(MARKED.player, { B: '#fffbe8', b: '#ffd88a', c: '#e88a30' }),
      ...deedVariants('player', { B: '#ffffff', b: '#c8f0ff', c: '#6ac8ff' }, { B: '#ffffff', b: '#ffe080', c: '#ff5a2a' }),
    },
    axeman: {
      glow: { B: '#fffbe8', b: '#ffd88a', c: '#e88a30' },       // Axtblatt glüht bei voller Energie
      ...markedVariants(MARKED.axeman, { B: '#fffbe8', b: '#ffb070', c: '#e8502a' }),
      ...deedVariants('axeman', { B: '#ffffff', b: '#c8f0ff', c: '#6ac8ff' }, { B: '#ffffff', b: '#ffe080', c: '#ff5a2a' }),
    },
    hexer: {
      glow: { B: '#ffffff', b: '#f0a0ff', c: '#b040ff', P: '#f0c8ff', p: '#c060ff', e: '#ffe0ff' },   // Kristall und Runen lodern
      ...markedVariants(MARKED.hexer, { B: '#ffffff', b: '#ff8aa8', c: '#e0204a', P: '#fff0a0', p: '#ffc040', e: '#ffe8c0' }),
      ...deedVariants('hexer', { B: '#ffffff', b: '#c8f0ff', c: '#6ac8ff', P: '#e0f8ff', p: '#8ad8ff', e: '#e0f8ff' },
        { B: '#ffffff', b: '#ff8a8a', c: '#ff3a2a', P: '#ffd0a0', p: '#ff7a3a', e: '#fff0a0' }),
    },
    clawer: {
      glow: { B: '#ffffff', b: '#c8e8ff', c: '#5aa0ff', R: '#8ac8ff', e: '#fff0a0' },   // Klauen und Bemalung glühen eisblau
      ...markedVariants(MARKED.clawer, { B: '#ffffff', b: '#ffb0a0', c: '#e0403a', R: '#ff6a4a', e: '#fff0a0' }),
      ...deedVariants('clawer', { B: '#ffffff', b: '#d0f4ff', c: '#6ac8ff', R: '#c0ecff', e: '#e0f8ff' },
        { B: '#ffffff', b: '#ffe890', c: '#ff6a2a', R: '#fff0a0', e: '#ffffff' }),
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

  // Hexer: Widderschädel als Maske mit gewundenem Horn, darunter bemaltes Kinn, langes schwarzes Haar;
  // Kutte über dem Rücken, nackte Brust mit Rune und Knochenkette, Strickgürtel mit Blutkristall
  PARTS.hexer = {
    // Anker: Halsansatz
    head: { ax: 7, ay: 15, rows: [
      '.....kkkkkk.......',
      '...kkWWWWWWkk.....',
      '..kWWWWWWWWWWk....',
      '.kwkkkWWWWWwWWk...',
      'kwkWWWkWWWWWWWWk..',
      'kwkWvwWkWWWkkkWk..',
      'kwkwkvWkWWkeekwWk.',
      'kvwkvwkWWWkkkwwWWk',
      '.kvwwkWwwWWwwwwwk.',
      '..kkkkvvwvkvkvkk..',
      '..khhhkSssssHsk...',
      '..khhhkSsRRsssHk..',
      '..khjhkqSssssk....',
      '.khhjhkqSSSsk.....',
      '.khhhhhkqSsk......',
      '.khjhhjhkk........',
      '..khhhhk..........',
      '..khjhk...........',
      '...khhk...........',
      '....kk............',
    ] },
    // Anker: Hüftmitte (Gürtelunterkante)
    torso: { ax: 9, ay: 14, rows: [
      '...kkkkkk..kkkkk..',
      '..knMMmMMk.kSsHHk.',
      '.knmMmMMmMkkSssHHk',
      'knmmMmMmMmnkSWkWHk',
      'knmnmMmnmnmkSsWsHk',
      '.knnmnmnkLlSsPsHsk',
      '..kqSSsssLlssPPHsk',
      '..kqSRssssLlSPSSsk',
      '..kqSRsSssLlsHsHsk',
      '..kqSssSSSsLlsHssk',
      '..kqSssSssssLlHssk',
      '..kqqSssSSsssLlsSk',
      '..knnnnnnGGGnnnnnk',
      '..knMMMMMGyGMMMMnk',
      '...kkkkkkkkkkkkkk.',
    ] },
    // lange Kutte bis zu den Knien, Runen am Saum. Anker: Mitte der Oberkante.
    loin: { ax: 8, ay: 0, rows: [
      '.knmMmMMmMmMmMnk.',
      '.knmmMmMmMmMmMnk.',
      '..knmnmmMmMmMnk..',
      '..knmnPmmMmpMnk..',
      '..knmkpkmMmkPmk..',
      '..knk.knmMnk.kk..',
      '.......knnk......',
    ] },
    // Beinwickel. Anker: Knöchel.
    foot: { ax: 2, ay: 0, rows: [
      'kfFfk..',
      'kgfFFfk',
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
    // kleiner Schädel als Schulterstück über der vorderen Schulter. Anker: Schultergelenk.
    pauldron: { ax: 4, ay: 3, rows: [
      '..kkkkk..',
      '.kWWWWwk.',
      'kWkkWkkwk',
      'kWWWWWwwk',
      '.kwkwkvk.',
      '..kkkkk..',
    ] },
  };

  // Krallenbestie: kein Helm – wilde Mähne, ein langer Zopf über den Rücken, blauer Streifen über den Augen,
  // gefletschte Zähne; Wolfsfell über der hinteren Schulter, Brustleder, Reißzahnkette, Lederstreifen an der Hüfte
  PARTS.clawer = {
    // Anker: Halsansatz
    head: { ax: 7, ay: 15, rows: [
      '.....k..k.........',
      '....kjkkjk.k......',
      '...khhjhhjkjk.....',
      '..khjhhhhhjhhk....',
      '.khhhhjhhhhhjhk...',
      '.khjhhhhhjhhhhhk..',
      'khhhhjhhhhhjhhhjk.',
      'khjhhhhhjhhhhhjhhk',
      '.khhhjhkkkkkkhhhk.',
      '..khhhhSsssssshk..',
      '..khhhSRRRReRRk...',
      '..khjhSsssssHsk...',
      '..khhhSssssSsk....',
      '..khhhqSsWkWSk....',
      '.khhjhkqSWWWk.....',
      '.khhhhkqSsk.......',
      '.khjhhk...........',
      '..khjhk...........',
      '..khhk............',
      '.khjk.............',
      '.kjhk.............',
      '..kk..............',
    ] },
    // Anker: Hüftmitte (Gürtelunterkante)
    torso: { ax: 9, ay: 14, rows: [
      '...kkkkkk..kkkkk..',
      '..kgFFfFFk.kSsHHk.',
      '.kgfFfFFfFkkSWsWHk',
      'kgffFfFfknMMMMMMMk',
      'kgfgfFfknmMMmMMMmk',
      '.kggfgfknmmmmmmmnk',
      '..kqSSssskkkkkkHsk',
      '..kqSRssssssSSSssk',
      '..kqSRsSssssHsHssk',
      '..kqSsssSSssHsHssk',
      '..kqSssSsssssHHssk',
      '..kqqSssSSsssSssSk',
      '..kmmmmmmGGGmmmmmk',
      '..knMMMMMGyGMMMMnk',
      '...kkkkkkkkkkkkkk.',
    ] },
    // Lederstreifen. Anker: Mitte der Oberkante.
    loin: { ax: 7, ay: 0, rows: [
      '.knmMmMMmMmMmnk.',
      '.knmmMmMmMmMmnk.',
      '..knmkMmkmMknk..',
      '..knk.kmk.kmk...',
      '......kmk.......',
    ] },
    // Beinwickel aus Fell. Anker: Knöchel.
    foot: { ax: 2, ay: 0, rows: [
      'kfFfk..',
      'kgfFFfk',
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
      '.........k.',
      '........kWk',
      '..kkkkkkIik',
      '.kIIIIIIIik',
      'kIIiiiiiIIk',
      'kIiWiiiWiik',
      'kjjjjjjjjjk',
      'kIIIIIIIIik',
      '.kiiiiiiijk',
      '..kkkkkkkk.',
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

  /*
   * Knochenstab des Hexers: langer Schaft aus Knochen (Hand etwa im unteren Drittel), oben ein kleiner Widderschädel,
   * darüber der Blutkristall aus B/b/c → die Glüh-Variante lässt ihn lodern. Unten eine Knochenspitze.
   */
  const BONE_STAFF = ['W', 'w', 'v'], CRYSTAL = ['B', 'b', 'c'];
  function drawStaffPx(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const P = (d, side = 0) => [hand[0] + dx * d - dy * side, hand[1] + dy * d + dx * side];
    chain(G, [[P(-13), P(24), 0.95, BONE_STAFF]]);                       // Schaft
    chain(G, [[P(-15), P(-13), 0.6, BONE_STAFF]]);                       // Spitze
    chain(G, [[P(-2.5), P(2.5), 1.25, LEA]]);                            // Griff (Knochenschiene)
    chain(G, [[P(8), P(9.5), 1.3, ['G', 'G', 'y']]]);                    // Blutschnur
    chain(G, [[P(24.5), P(29.5), 3.1, BONE_STAFF], [P(27), P(29, 3.2), 1.6, BONE_STAFF]]);   // Schädel mit Horn
    G.set(...rnd(P(27.5, -1.2)), 'k'); G.set(...rnd(P(27.5, 1.2)), 'e');   // Augenhöhlen
    chain(G, [[P(31), P(36.5), 1.5, CRYSTAL], [P(36.5), P(38.5), 0.7, CRYSTAL]]);   // Blutkristall
  }

  /*
   * Metallklaue der Krallenbestie: eine Eisenschelle um die Faust (die gesprengte Fessel), davor drei lange,
   * leicht gekrümmte Klingen aus B/b/c (die Glüh-Variante lässt sie eisblau leuchten). back = hintere Hand (dunkler).
   */
  const CLAW_BACK = ['b', 'c', 'c'];
  function drawClawPx(G, hand, ang, back = false) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const P = (d, side = 0) => [hand[0] + dx * d - dy * side, hand[1] + dy * d + dx * side];
    const ramp = back ? CLAW_BACK : BLADE;
    const segs = [];
    for (const s of [-2.2, 0, 2.2]) {
      const len = s === 0 ? 18 : 15.5;
      segs.push([P(2, s * 0.7), P(len - 4, s), 0.55, ramp], [P(len - 4, s), P(len, s + 1.6), 0.45, ramp]);
    }
    chain(G, segs);
    chain(G, [[P(-1.5), P(1.5), 2.0, back ? ['l', 'l', 'g'] : ['L', 'l', 'l']]]);   // Eisenschelle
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

  const KIT_STAFF = { parts: PARTS.hexer, weapon: drawStaffPx, dropped: { at: [-14, -2], ang: -0.04 } };
  // dual: auch die hintere Hand trägt die Waffe (Winkel swordB, sonst in Unterarmrichtung)
  const KIT_CLAW = { parts: PARTS.clawer, weapon: drawClawPx, dual: true, dropped: { at: [-14, -1], ang: -0.08 } };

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
    if (kit.dual && hasWeapon) kit.weapon(G, haB, o.swordB ?? Math.atan2(haB[1] - elB[1], haB[0] - elB[0]), true);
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

  // Posen des Hexers: der Stab steht im Ruhen fast senkrecht neben ihm, sonst wie das Schwert geführt
  // (ein langer Überkopfschlag), im Sturz voran nach unten
  const STAFF_POSES = {
    ...SWORD_POSES,
    idle0: { ...STANCE, armF: [[3, 5], [5, 9]], armB: ARM_B_IDLE, sword: -1.42 },
    idle1: { ...STANCE, up: 1, armF: [[3, 5], [5, 8]], armB: [[-2, 5], [-2, 10]], sword: -1.44 },
    jumpUp: { ...SWORD_POSES.jumpUp, sword: -1.25 },
    fall: { ...SWORD_POSES.fall, sword: -1.05 },
    crouch: { ...SWORD_POSES.crouch, sword: -0.12 },
    slashWind: { ...SWORD_POSES.slashWind, sword: -2.45 },
    block: { lx: -1, legF: [0.45, 0.4], legB: [-0.4, 0.15], armF: [[4, 3], [7, 1]], armB: [[-2, 6], [-1, 10]], sword: -1.62 },
    run: SWORD_POSES.run.map((r, i) => ({ ...r, sword: -1.3 + RUN[i].sw * 0.06 })),
  };

  // Posen der Krallenbestie: geduckter Raubtierstand, beide Klauen nach vorn; der Hieb ist ein Doppelschnitt –
  // slashHit reißt die vordere Klaue herab, slashFollow stößt die hintere nach (zweiter Schnitt)
  const CLAW_POSES = {
    ...SWORD_POSES,
    idle0: { lx: 1, up: 2, legF: [0.45, 0.5], legB: [-0.4, 0.35], armF: [[4, 4], [8, 7]], armB: [[2, 5], [5, 9]], sword: 0.35, swordB: 0.55 },
    idle1: { lx: 1, up: 3, legF: [0.45, 0.55], legB: [-0.4, 0.4], armF: [[4, 4], [8, 6]], armB: [[2, 5], [5, 8]], sword: 0.3, swordB: 0.5 },
    jumpUp: { ...SWORD_POSES.jumpUp, sword: -0.7, swordB: 0.9 },
    fall: { ...SWORD_POSES.fall, sword: -0.4, swordB: 0.3 },
    crouch: { ...SWORD_POSES.crouch, sword: 0.05, swordB: 0.25 },
    slashWind: { lx: -1, legF: [0.5, 0.4], legB: [-0.4, 0.2], armF: [[-1, -6], [-5, -10]], armB: [[-3, 4], [-7, 6]], sword: -2.2, swordB: Math.PI - 0.3, swordBehind: true },
    slashHit: { lx: 3, legF: [0.85, 0.5], legB: [-0.6, 0.15], toeB: true, armF: [[6, 2], [11, 6]], armB: [[-4, 4], [-8, 6]], sword: 0.8, swordB: Math.PI - 0.5 },
    slashFollow: { lx: 4, up: 1, legF: [0.9, 0.55], legB: [-0.65, 0.2], toeB: true, head: [1, 0], armF: [[2, 6], [3, 11]], armB: [[5, 2], [11, 3]], sword: 1.3, swordB: 0.15 },
    kickWind: { ...SWORD_POSES.kickWind, sword: -0.6, swordB: 0.6 },
    kickHit: { ...SWORD_POSES.kickHit, sword: -0.7, swordB: 0.5 },
    // Block: beide Klauen gekreuzt vor der Brust
    block: { lx: -1, legF: [0.45, 0.4], legB: [-0.4, 0.15], armF: [[4, 3], [6, -1]], armB: [[3, 5], [7, 2]], sword: -1.1, swordB: -0.6 },
    hurt: { ...SWORD_POSES.hurt, sword: -1.7, swordB: Math.PI + 0.6 },
    dieFall: { ...SWORD_POSES.dieFall, sword: 1.2, swordB: 1.5 },
    run: SWORD_POSES.run.map((r, i) => ({ ...r, up: 1, sword: 0.45 + RUN[i].sw * 0.15, swordB: 0.7 - RUN[i].sw * 0.2 })),
    whirl: WHIRL_POSES.map((w, i) => ({ legF: [0.5, 0.5], legB: [-0.45, 0.3], armB: [[-4, 3], [-8, 5]], ...w, swordB: [Math.PI, Math.PI + 0.8, 0, -0.8][i] })),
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
    hexer: heroFrames(KIT_STAFF, STAFF_POSES),
    clawer: heroFrames(KIT_CLAW, CLAW_POSES),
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
    const P = o.parts || PARTS.archer, lean = o.lean || 0;   // parts: eigene Teile (Belagerungsschütze)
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

  // Brut: seit v0.7.13 ein Schwergewicht wie die anderen (heavy(), BRUTE weiter unten) – hier nur der Platz im Bogen-Verzeichnis
  FRAMES.brute = {};

  // Schild als eigene Ebene über dem Kultisten
  FRAMES.shield = {
    up: (G) => part(G, PARTS.shield.shield, 9, -16),
    aside: (G) => part(G, PARTS.shield.shield, -2, -19),
    broken: (G) => part(G, PARTS.shield.broken, 7, -7),
  };

  /* =========================================================
     Gegner der Abschnitte (ab v0.4.0): Finsterwald, Totenmoor,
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

  /* ---------------- Schwergewichte (heavy) ----------------
     Seit v0.7.13 ein gemeinsames Gerüst mit Buckel: Hüfte, Beine, vordere Schulter, Armwinkel und Waffe
     liegen wie zuvor (Hiebspur in js/render.js), der Kopf sitzt tiefer zwischen den Schultern.
     S: { parts: { head, belt, boot, pauldron }, weapon(G, hand, ang, C), bootShade, strap (false = keine Schärpe,
          sonst Farbrampe), behind(G, C) vor dem Rumpf (ragt über den Umriss hinaus), body(G, C) auf dem Rumpf,
          over(G, C) zuletzt (über Arm und Schulterstück), fist(G, hand, C) }
     C: { hipY, lean, o, shB, shF, hand, top, topAt(x), backX(y), mask, dot(x, y, ch) } */

  // Umriss des Rumpfs: oben ein Buckel über dem Nacken, vorn und hinten gerundete Schultern
  function torsoShape(hipY, lean) {
    const top = hipY - 23, bot = hipY;
    const span = (y) => { const t = clamp((y - top) / (bot - top), 0, 1); return [lerp(-12.5, -10, t) + lean * (1 - t), lerp(16, 11, t) + lean * (1 - t)]; };
    const [sx0, sx1] = span(top);
    const topAt = (x) => {
      const hx = (x - (lean - 2)) / 9;
      let e = top - 6 * Math.max(0, 1 - hx * hx);
      const dl = x - sx0, dr = sx1 - x;
      if (dl < 4) e += (4 - dl) * 0.9;
      if (dr < 5) e += (5 - dr) * 0.8;
      return e;
    };
    const inside = (x, y) => {
      if (y > bot) return true;            // unten schließt der Gürtel an: keine Kontur
      const [x0, x1] = span(y);
      return x >= x0 - 0.5 && x <= x1 + 0.5 && y >= topAt(x) - 0.5;
    };
    return { top, bot, span, topAt, inside, backX: (y) => span(y)[0] };
  }

  // Rumpf zeichnen; gibt die Innenfläche (Maske) für Details zurück
  function heavyTorso(G, T, lean) {
    const mask = new Set();
    const fills = [];
    for (let y = T.top - 6; y <= T.bot; y++) {
      const [x0, x1] = T.span(y);
      for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1) + 1; x++) {
        if (!T.inside(x, y)) continue;
        if (!T.inside(x - 1, y) || !T.inside(x + 1, y) || !T.inside(x, y - 1)) { G.set(x, y, 'k'); continue; }
        const u = (x - x0) / (x1 - x0), dt = y - T.topAt(x);
        let ch = u < 0.14 ? 'T' : u < 0.36 ? 't' : u > 0.84 ? 'S' : 's';
        if (dt < 2.2 && u > 0.3) ch = 'S';                 // Licht von oben auf Buckel und Schultern
        else if (dt < 2.2 && u > 0.14) ch = 's';
        const hipY = T.bot;
        const bx = (x - (lean * 0.3 + 4)) / 7.5, byy = (y - (hipY - 8)) / 6.5, b2 = bx * bx + byy * byy;
        if (b2 < 1) ch = bx > 0.25 && byy < 0.3 ? 'S' : 's';             // Wanst
        else if (b2 < 1.25 && byy > 0) ch = 't';
        fills.push([x, y, ch]);
        mask.add(x + ',' + y);
      }
    }
    for (const [x, y, ch] of fills) G.set(x, y, ch);
    // Brustmuskel: Falte unter der Brust, darüber Glanz
    for (let x = Math.round(lean) + 1; x <= Math.round(lean) + 13; x++) {
      const q = (x - (lean + 7)) / 6, y = Math.round(T.top + 9 + q * q * 2.2);
      if (mask.has(x + ',' + y)) G.set(x, y, 't');
      if (x > lean + 7 && mask.has(x + ',' + (y - 1))) G.set(x, y - 1, 'S');
    }
    // Bauchnabel und Furche zwischen den Brustmuskeln
    for (let y = Math.round(T.top + 4); y <= Math.round(T.top + 8); y++) if (mask.has(Math.round(lean + 7) + ',' + y)) G.set(Math.round(lean + 7), y, 't');
    const nv = [Math.round(lean * 0.3 + 5), Math.round(T.bot - 6)];
    if (mask.has(nv[0] + ',' + nv[1])) G.set(nv[0], nv[1], 't');
    return mask;
  }

  // Schärpe/Riemen schräg über die Brust (ramp = Farbrampe), Nieten in W
  function strap(G, C, ramp, studs = 'W') {
    const a = [C.lean - 9, C.top + 3], b = [C.lean + 11, C.hipY - 5];
    chain(G, [[a, b, 1.3, ramp]]);
    if (studs) for (const q of [0.3, 0.65]) G.set(Math.round(lerp(a[0], b[0], q)), Math.round(lerp(a[1], b[1], q)), studs);
    return [a, b];
  }

  function heavy(G, o, S) {
    const P = S.parts, lean = o.lean || 0;
    const lf = limbPts([5, -24], o.legF[0], o.legF[1], 11, 10);
    const lb = limbPts([-5, -24], o.legB[0], o.legB[1], 11, 10);
    const s = -1 - Math.max(lf.ankle[1] + 3, lb.ankle[1] + 3);
    const hipY = -24 + s;
    const shB = [lean - 9, hipY - 19], shF = [lean + 11, hipY - 19];
    const elB = add(shB, o.armB[0]), haB = add(shB, o.armB[1]);
    const T = torsoShape(hipY - 1, lean);
    const aa = o.aa, hand = add(shF, [Math.cos(aa) * 14, Math.sin(aa) * 14]);
    const C = { hipY: hipY - 1, lean, o, shB, shF, hand, haB, top: T.top, topAt: T.topAt, backX: T.backX, mask: null, strap: null };
    C.rimY = (x) => Math.ceil(T.topAt(x) - 0.5);
    C.dot = (x, y, ch) => { x = Math.round(x); y = Math.round(y); if (C.mask && C.mask.has(x + ',' + y)) G.set(x, y, ch); };
    if (S.behind) S.behind(G, C);
    chain(G, [[shB, elB, 3.2, BRd], [elB, haB, 2.8, BRd]]);
    chain(G, [[haB, haB, 2.6, BRd]]);
    if (S.fistB) S.fistB(G, haB, C);
    const leg = (lg, ramp, back) => {
      const L2 = offY(lg, s);
      chain(G, [[L2.hip, L2.knee, 3.6, ramp], [L2.knee, L2.ankle, 3.1, ramp]]);
      if (S.leg) S.leg(G, L2, back, C);
      part(G, P.boot, L2.ankle[0], L2.ankle[1], back ? { map: S.bootShade || { F: 'f' } } : {});
    };
    leg(lb, BRd, true);
    leg(lf, BR, false);
    part(G, P.belt, lean * 0.3, hipY - 1);
    C.mask = heavyTorso(G, T, lean);
    if (S.strap !== false) C.strap = strap(G, C, S.strap || ['I', 'i', 'j'], S.studs === undefined ? 'W' : S.studs);
    if (S.body) S.body(G, C);
    const hd = P.head;
    part(G, hd, lean + 4, hipY - 23, o.alert ? { map: { e: 'E', E: 'E' } } : {});
    const el = add(shF, [Math.cos(aa) * 7 + Math.sin(aa) * 2, Math.sin(aa) * 7 - Math.cos(aa) * 2]);
    if (o.bladeBehind) S.weapon(G, hand, aa - 0.4, C);
    chain(G, [[shF, el, 3.3, BR], [el, hand, 2.9, BR]]);
    if (!o.bladeBehind) S.weapon(G, hand, aa - 0.4, C);
    chain(G, [[hand, hand, 2.6, BR]]);
    if (S.fist) S.fist(G, hand, C);
    if (P.pauldron) part(G, P.pauldron, shF[0], shF[1] - 1);
    if (S.over) S.over(G, C);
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

  // Knöchel: drei dunkle Kerben vorn an der Faust; claws = Krallenfarbe (vorn heraus)
  function knuckles(G, hand, claws) {
    const [x, y] = rnd(hand);
    G.set(x + 2, y - 1, 't'); G.set(x + 2, y + 1, 't'); G.set(x + 1, y - 2, 'S');
    if (claws) for (const dy of [-1, 1]) { G.set(x + 3, y + dy, 'k'); G.set(x + 4, y + dy, claws); G.set(x + 5, y + dy, 'k'); }
  }

  /* Waffen der Schwergewichte (Hand, Winkel) – Lage und Länge wie bisher */
  // Hackbeil: Klinge als gedrehtes Rechteck, Schneide unten hell; Loch im Rücken, Scharten in der Schneide, Blut (R)
  function cleaver(G, hand, ang, C, o = {}) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;   // n zeigt zur Schneide
    const P = (d, w = 0) => add(hand, [dx * d + nx * w, dy * d + ny * w]);
    chain(G, [[add(hand, [-dx * 4, -dy * 4]), add(hand, [dx * 6, dy * 6]), 1.0, ['L', 'l', 'l']]]);
    const L0 = 5, L1 = 30, W0 = -6, W1 = 3;
    const xs = [], ys = [];
    for (const l of [L0, L1]) for (const w of [W0, W1]) { xs.push(hand[0] + dx * l + nx * w); ys.push(hand[1] + dy * l + ny * w); }
    const xa = Math.floor(Math.min(...xs)) - 2, xb = Math.ceil(Math.max(...xs)) + 2;
    const ya = Math.floor(Math.min(...ys)) - 2, yb = Math.ceil(Math.max(...ys)) + 2;
    const nick = (l) => o.saw ? (Math.floor(l / 3) % 2 === 0) : (l > 12 && l < 14) || (l > 21 && l < 22.6);
    const fills = [];
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x - hand[0], py = y - hand[1];
      const l = px * dx + py * dy, w = px * nx + py * ny;
      const wTop = l > L1 - 4 ? W0 + (l - (L1 - 4)) * 1.2 : W0;     // abgeschrägte Spitze
      const wBot = nick(l) ? W1 - 1 : W1;                              // Scharten bzw. Sägezähne
      const inside = l >= L0 && l <= L1 && w >= wTop && w <= wBot;
      const ring = l >= L0 - 1 && l <= L1 + 1 && w >= wTop - 1 && w <= wBot + 1;
      if (inside) fills.push([x, y, w > wBot - 1.2 ? 'M' : w < W0 + 1.5 ? 'n' : 'm']);
      else if (ring) G.set(x, y, 'k');
    }
    for (const [x, y, ch] of fills) G.set(x, y, ch);
    // Loch zum Aufhängen hinten oben, Nieten am Griff, Blutspur entlang der Schneide
    G.set(...rnd(P(25, -3.5)), 'k'); G.set(...rnd(P(26, -3.5)), 'k');
    G.set(...rnd(P(7, -2)), 'n'); G.set(...rnd(P(7, 1)), 'n');
    if (o.blood) for (const [d, w] of [[16, 1.6], [17, 1.6], [18, 0.6], [24, 1.6], [25, 0.6], [11, 0.4]]) G.set(...rnd(P(d, w)), o.blood);
    if (o.rust) for (const [d, w] of [[9, -3], [14, -4], [19, -1], [27, -2], [22, -4]]) G.set(...rnd(P(d, w)), o.rust);
  }

  // Keule: Schaft, nach vorn dicker; deco(P) zeichnet Eigenheiten (Astknoten, Eis, Edelsteine …)
  function club(G, hand, ang, C, deco) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-4), P(8), 1.6, ['M', 'm', 'n']], [P(8), P(18), 2.6, ['M', 'm', 'n']], [P(18), P(27), 3.4, ['M', 'm', 'n']]]);
    if (deco) deco(P);
    else {
      [[11, 2], [16, -2], [22, 3], [25, -2]].forEach(([d, w]) => G.set(...P(d, w), 'n'));
      [[20, -3], [21, -3], [26, 3], [27, 2], [14, 2]].forEach(([d, w]) => G.set(...P(d, w), 'V'));
    }
  }
  // Dornen/Zacken an einer Keule: Dreiecke mit Kontur, die aus dem Kopf ragen
  function clubSpikes(G, P, list, ch) {
    for (const [d, w, len] of list) {
      const sg = Math.sign(w) || 1;
      const base = P(d, w - sg * 1.5), a = P(d - 1.4, w - sg * 0.4), b = P(d + 1.4, w - sg * 0.4), tip = P(d + 0.6, w + sg * len);
      tri(G, a, b, tip, ch);
      G.set(...rnd(base), ch);
    }
  }
  // Anker als Keule (Moortroll): Schaft, Stock, zwei Flunken; Tang hängt herab
  function anchorClub(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    const IR = ['M', 'm', 'n'];
    chain(G, [[P(-9), P(-9), 1.6, IR]]);
    chain(G, [[P(-6), P(26), 1.3, IR], [P(-6, -4), P(-6, 4), 0.9, IR]]);
    chain(G, [[P(26), P(22, 7), 1.5, IR], [P(22, 7), P(17, 9), 1.0, IR], [P(26), P(22, -7), 1.5, IR], [P(22, -7), P(17, -9), 1.0, IR]]);
    // Spitzen der Flunken, Rostflecken, Tang
    G.set(...rnd(P(16, 10)), 'n'); G.set(...rnd(P(16, -10)), 'n');
    [[8, 1], [15, -1], [23, 5]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'V'));
    [[4, 0], [12, 1], [19, -1], [24, -6]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'n'));
    for (const [d, w] of [[10, 1], [21, -1]]) {
      const a = P(d, w);
      chain(G, [[a, add(a, [1, 4]), 0.5, ['V', 'V', 'v']], [add(a, [1, 4]), add(a, [0, 7]), 0.5, ['v', 'v', 'v']]], false);
    }
  }
  // Doppelaxt des Schlächters: Schaft, zwei Halbmondblätter mit heller Schneide, Flammen züngeln aus den Schneiden
  function flameAxe(G, hand, ang, C) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-4), P(29), 1.0, ['L', 'l', 'l']]]);
    for (const d of [2, 6]) G.set(...rnd(P(d, 0)), 'w');       // Wicklung am Griff
    const fills = [], ring = [];
    for (const sg of [-1, 1]) {
      // Blatt: zwischen dem Schaft (w = sg*1.5) und einer Schneide auf dem Bogen um (22, 0) mit Radius ~11
      for (let d = 13; d <= 31; d++) for (let w = 0; w <= 13; w++) {
        const ww = sg * w;
        const rr = Math.hypot(d - 22, w * 0.95);
        const spread = 1.6 + w * 0.8;                   // am Schaft schmal, zur Schneide hin weit ausgestellt
        const inside = w >= 1.5 && Math.abs(d - 22) <= spread && rr <= 10.5 && rr >= w * 0.7;
        if (!inside) continue;
        const edge = rr > 8.6, hot = rr > 9.6;
        fills.push([P(d, ww), hot ? 'W' : edge ? 'M' : Math.abs(d - 22) < 1.2 ? 'n' : d > 22 ? 'm' : 'n']);
        ring.push(P(d, ww));
      }
    }
    for (const p of ring) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) G.set(...rnd(add(p, [ox, oy])), 'k');
    for (const [p, ch] of fills) G.set(...rnd(p), ch);
    chain(G, [[P(19, 0), P(25, 0), 1.6, ['M', 'm', 'n']]]);     // Nabe
    chain(G, [[P(29), P(31), 1.2, ['M', 'm', 'n']]]);           // Spitze oben
    // Flammen an den Schneiden und über der Spitze
    for (const sg of [-1, 1]) for (const [d, len] of [[17, 2.5], [21, 4], [26, 3]]) {
      const b = P(d, sg * 10.4), t = P(d + 1.2, sg * (10.4 + len));
      chain(G, [[b, t, 0.6, ['O', 'o', 'o']]], false);
      G.set(...rnd(t), 'O');
    }
    chain(G, [[P(32, 0), P(35, 0.6), 0.7, ['O', 'o', 'o']]], false);
  }

  /* --- Zeichenhelfer für die Details der Schwergewichte (C aus heavy()) --- */
  function bodyLine(C, a, b, ch) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= n; i++) C.dot(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), ch);
  }
  function bodyPath(C, pts, ch) { for (let i = 1; i < pts.length; i++) bodyLine(C, pts[i - 1], pts[i], ch); }
  // genähte Narbe: dunkle Linie, quer dazu Stiche
  function scar(G, C, a, b, line = 'T', stitch = 'k') {
    bodyLine(C, a, b, line);
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n;
    for (let d = 1.5; d < n - 1; d += 2.5) {
      const p = [lerp(a[0], b[0], d / n), lerp(a[1], b[1], d / n)];
      C.dot(p[0] + nx, p[1] + ny, stitch); C.dot(p[0] - nx, p[1] - ny, stitch);
    }
  }
  // Glutriss: Rand ch, an den Knicken der helle Kern
  function glowCrack(C, pts, ch, core) {
    bodyPath(C, pts, ch);
    for (let i = 1; i < pts.length - 1; i++) C.dot(pts[i][0], pts[i][1], core);
  }
  // Punkt auf der Oberkante des Rumpfs (dy > 0 = nach innen)
  const onHump = (C, x, dy = 0) => [Math.round(x), C.rimY(Math.round(x)) + dy];
  // Dorn/Zacken: Dreieck mit Kontur, auf der Schattenseite eine dunkle Kante
  function spike(G, a, b, tip, light, dark) {
    tri(G, a, b, tip, light);
    if (!dark) return;
    const n = Math.ceil(Math.hypot(tip[0] - a[0], tip[1] - a[1]));
    for (let i = 1; i < n - 1; i++) G.set(Math.round(lerp(a[0], tip[0], i / n) + 0.6), Math.round(lerp(a[1], tip[1], i / n)), dark);
  }
  // kleiner Totenschädel als Trophäe (Anker: Mitte oben)
  const SKULL = { ax: 3, ay: 0, rows: ['.kkkkk.', 'kWWWWwk', 'kkkWkkk', 'kWWkWwk', '.kWWWk.', '.kWkWk.', '..kkk..'] };
  // Seepocke: heller Kegel mit dunkler Öffnung
  function barnacleBump(G, x, y, r) { blob(G, x, y, r, r * 0.85, ['V', 'V', 't']); G.set(Math.round(x), Math.round(y), 'k'); }
  // Eiterbeule: glänzende Blase
  function pustule(G, x, y, r) { blob(G, x, y, r, r, ['V', 'V', 't']); G.set(Math.round(x + r * 0.35), Math.round(y - r * 0.45), 'W'); }

  /* --- Brut: Eisenhelm mit Kammdornen und doppeltem Sehschlitz, Narben, Kettenriemen, Hackbeil mit Blut --- */
  PARTS.brute.head = { ax: 5, ay: 14, rows: [
    '......k..k....',
    '.....kWkkWk...',
    '...kkkIkkIkkk.',
    '..kjiiIIIIIIk.',
    '.kjiiiiiIIIIIk',
    '.kjiWiiiiWiIIk',
    '.kjiiiiiiiiiIk',
    '.kjikkkkkkkkkk',
    '.kjikeeeeeeeek',
    '.kjikeeeeeeeek',
    '.kjikkkkkkkkkk',
    '.kjiiiWiiWiiIk',
    '.kjjiiiiiiiiik',
    '..kksSsSsSsk..',
    '...kkkkkkkkk..',
  ] };
  const BRUTE = {
    parts: { head: PARTS.brute.head, belt: PARTS.brute.belt, boot: PARTS.brute.boot, pauldron: PARTS.brute.pauldron },
    weapon: (G, h, a, C) => cleaver(G, h, a, C, { blood: 'R' }),
    fist: (G, h) => knuckles(G, h),
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      scar(G, C, [L + 5, T0 + 9], [L + 12, T0 + 4]);
      scar(G, C, [L - 6, C.hipY - 9], [L + 1, C.hipY - 3]);
      const [a, b] = C.strap;     // Kettenglieder auf dem Eisenriemen
      for (let q = 0.06; q < 0.97; q += 0.11) G.set(Math.round(lerp(a[0], b[0], q)), Math.round(lerp(a[1], b[1], q)), 'j');
    },
  };
  Object.assign(FRAMES.brute, heavyFrames(BRUTE));

  /* --- Moderhüne (Baumriese): Astgeweih, Rindenfurchen, glühende Brusthöhle, Pilze auf dem Buckel --- */
  PARTS.treant = {
    head: { ax: 5, ay: 14, rows: [
      '.k.....k...k..',
      'kTk...kTk.kTk.',
      '.kTk.kTk.kTk..',
      '..kTkTtkkTk...',
      '..kVvVVvVWVk..',
      '.kVvVvVVWVVVk.',
      '.kTtsSSSsSSSk.',
      '.kTtkkkSskkkk.',
      '.kTtTeekSTeek.',
      '.kTtsTTsSsTTk.',
      '.kTtsskkkkksk.',
      '.kTtskTkTkTsk.',
      '.kTttkkkkkksk.',
      '..kTtttsssk...',
      '...kkkkkkkk...',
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
  const TREANT = {
    parts: PARTS.treant, bootShade: { s: 't', S: 's' }, strap: ['I', 'i', 'j'], studs: 'W',
    weapon: (G, h, a, C) => club(G, h, a, C, (P) => {
      [[11, 2], [16, -2], [22, 3], [25, -2]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'n'));
      clubSpikes(G, P, [[15, 2.2, 2], [23, -3.2, 2.5]], 'm');      // Aststummel
      [[20, -3], [21, -3], [26, 3], [27, 2], [14, 2]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'V'));
    }),
    behind: (G, C) => {     // Pilze wachsen aus dem Buckel
      for (const [dx, r] of [[-8, 2.4], [-4, 1.8], [-11, 1.5]]) {
        const [x, y] = onHump(C, C.lean + dx, 1);
        chain(G, [[[x, y], [x, y - 2], 0.7, ['W', 'W', 'V']]]);
        blob(G, x, y - 3, r, r * 0.6, ['O', 'o', 'o']);
      }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (let i = 0; i < 6; i++) {      // Rindenfurchen
        const x0 = L - 9 + i * 4.3;
        for (let y = T0 + 2; y <= C.hipY - 1; y++) C.dot(x0 + Math.sin(y * 0.55 + i) * 0.9, y, (y + i) % 5 ? 't' : 'T');
      }
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; C.dot(L - 4 + Math.cos(a) * 1.8, T0 + 16 + Math.sin(a) * 2.2, 'T'); }   // Astloch
      C.dot(L - 4, T0 + 16, 'k');
      const cx = L + 6, cy = T0 + 11;      // Glut in der Brusthöhle – flammt beim Ausholen auf
      for (let y = -3; y <= 3; y++) for (let x = -2; x <= 2; x++) {
        const q = (x / 1.6) ** 2 + (y / 2.4) ** 2;
        if (q <= 1) C.dot(cx + x, cy + y, C.o.alert && q < 0.4 ? 'E' : 'e');
        else if (q <= 1.9) C.dot(cx + x, cy + y, q <= 1.4 ? 'k' : 'T');
      }
      for (let x = Math.round(L - 12); x <= Math.round(L + 7); x++) {     // Moos auf Buckel und Schultern
        const y = C.rimY(x);
        G.set(x, y, 'V');
        if ((x + 40) % 3 === 0) { G.set(x, y - 1, 'W'); G.set(x, y - 2, 'k'); } else G.set(x, y - 1, 'k');
        C.dot(x, y + 1, (x + 40) % 3 ? 'V' : 'v');
        if ((x + 40) % 4 === 0) C.dot(x, y + 2, 'v');
      }
    },
    fist: (G, h) => knuckles(G, h),
  };

  /* --- Moortroll: Hauer, lange Nase, Warzen, Moosmähne; Anker als Keule --- */
  PARTS.troll = {
    head: { ax: 5, ay: 13, rows: [
      '...kkkkkkk....',
      '..kVVvVVvVk...',
      '.kVvsSSSSSsk..',
      '.kvsssSSSSSsk.',
      '.ktsskkkSkkkk.',
      '.ktssTeekTeek.',
      '.kttsssSSSSSSk',
      '.kttsssSsSSSsk',
      '.kttsWsstssWk.',
      '.kTtsWkkkkkWk.',
      '.kTttkRRRRkk..',
      '..kTtttssssk..',
      '...kTTTTTTk...',
      '....kkkkkk....',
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
    parts: PARTS.troll, weapon: anchorClub, bootShade: { s: 't', t: 'T' }, strap: ['I', 'i', 'j'], studs: 'W',
    behind: (G, C) => {     // Moosmähne über dem Buckel
      for (let i = 0; i < 7; i++) {
        const [bx, by] = onHump(C, C.lean - 11 + i * 2.2, 2);
        chain(G, [[[bx, by], [bx - 2 - (i % 2), by - 4 - (i % 3)], 0.9, ['V', 'V', 'v']]]);
      }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (const [dx, dy] of [[-6, 5], [3, 4], [9, 13], [-3, 15], [5, 19], [-8, 11], [12, 8], [-1, 21]]) { C.dot(L + dx, T0 + dy, 't'); C.dot(L + dx + 1, T0 + dy - 1, 'S'); }
      for (let x = Math.round(L - 11); x <= Math.round(L + 2); x++) {     // Moos hängt über die Schultern
        const y = C.rimY(x);
        C.dot(x, y + 1, 'V'); if (x % 2) C.dot(x, y + 2, 'v'); if (x % 3 === 0) C.dot(x, y + 3, 'v');
      }
    },
    fist: (G, h) => knuckles(G, h, 'W'),
  };

  /* --- Ork-Kriegsherr: Hörnerhelm, Hauer, Kriegsbemalung, Trophäenschädel, Sägebeil --- */
  PARTS.warlord = {
    head: { ax: 5, ay: 13, rows: [
      'kk..........kk',
      'kWk........kWk',
      '.kWk......kWk.',
      '.kwWkkkkkkWwk.',
      '..kwIIIIIIIwk.',
      '..kIiiiIIIIIk.',
      '.kjjjjjjjjjjjk',
      '.ksSskksSkkkk.',
      '.ksSkeeksSkeek',
      '.kRssssSSSRSk.',
      '.ksWssssssWsk.',
      '.ksWkkkkkkWk..',
      '..kttttttttk..',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt, boot: PARTS.brute.boot, pauldron: PARTS.brute.pauldron,
  };
  const WARLORD = {
    parts: PARTS.warlord, weapon: (G, h, a, C) => cleaver(G, h, a, C, { saw: true, blood: 'R' }), strap: ['I', 'i', 'j'], studs: 'W',
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      scar(G, C, [L - 7, T0 + 7], [L - 2, T0 + 13]);
      part(G, SKULL, Math.round(L * 0.3 + 8), C.hipY + 2);
    },
    fist: (G, h) => knuckles(G, h),
  };

  /* --- Gehörnter Schlächter: Bockshörner, Glutrisse, Knochendornen an Schulter und Buckel, Doppelaxt in Flammen --- */
  PARTS.demon = {
    head: { ax: 5, ay: 13, rows: [
      'kk..........kk',
      'kWk........kWk',
      'kwWk......kWwk',
      '.kwWk....kWwk.',
      '..kwWkkkkWwk..',
      '..kkSSSSSSSk..',
      '.kTssSSSSSSSk.',
      '.kTskkkSskkkk.',
      '.kTsTeekSTeek.',
      '.kTssssSSSSSk.',
      '.kTsRRRRRRRsk.',
      '.kTsWRWRRWRsk.',
      '..kTtssssssk..',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: { ax: 4, ay: 0, rows: [
      '.ktttk....',
      'kttttttk..',
      'kTTTTTTTk.',
      'kkkkkkkkk.',
    ] },
    pauldron: null,
  };
  const DEMON = {
    parts: PARTS.demon, weapon: flameAxe, bootShade: { t: 'T' }, strap: false,
    behind: (G, C) => {
      tail(G, [C.lean - 6, C.hipY - 3], [[0, 0], [-8, 4], [-14, 2 - (C.o.lean || 0)], [-18, -4], [-19, -9]], 2.0, BRd,
        (p) => tri(G, add(p, [-3, 1]), add(p, [3, 1]), add(p, [0, -5]), 'T'));
      for (const [dx, len] of [[-10, 4], [-6, 6], [-2, 5]]) {     // Knochendornen auf dem Buckel
        const [x, y] = onHump(C, C.lean + dx, 2);
        spike(G, [x - 1.6, y], [x + 1.6, y], [x - 3, y - len - 1], 'W', 'w');
      }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      glowCrack(C, [[L + 2, T0 + 3], [L + 4, T0 + 7], [L + 3, T0 + 9], [L + 6, T0 + 13], [L + 5, T0 + 16], [L + 7, T0 + 19]], 'o', 'O');
      glowCrack(C, [[L + 3, T0 + 9], [L, T0 + 12], [L - 1, T0 + 15]], 'o', 'O');
      glowCrack(C, [[L + 6, T0 + 13], [L + 10, T0 + 14]], 'o', 'o');
      glowCrack(C, [[L - 7, C.hipY - 12], [L - 5, C.hipY - 8], [L - 6, C.hipY - 5], [L - 3, C.hipY - 2]], 'o', 'O');
    },
    fist: (G, h) => knuckles(G, h, 'W'),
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
      O: '#d8c8a0', o: '#9a6a4a',
    },
    troll: {
      k: '#0a0c08', S: '#8a9a7a', s: '#647458', t: '#46523c', T: '#2a3424',
      I: '#5a4a30', i: '#3a2e1c', j: '#22180c', W: '#e8e0c8', L: '#4a3a2a', l: '#2a2014',
      M: '#8a5a3a', m: '#5a3a22', n: '#3a2414', V: '#4a6a2a', v: '#2a4018', e: '#ffcc33', E: '#fff2b8', R: '#3a1414',
    },
    warlord: {
      k: '#060806', S: '#4a5a44', s: '#34402e', t: '#222a1e', T: '#141a10',
      I: '#5a5a62', i: '#3a3a42', j: '#1e1e24', W: '#d8d4c8', w: '#a8a498',
      M: '#eef0f4', m: '#8e949e', n: '#4e535c', L: '#4a2c1c', l: '#2a180e', F: '#3a2e2a', f: '#1e1816',
      e: '#ff5a2a', E: '#ffd0a0', R: '#8a1a14',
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

  /* =========================================================
     Zerbrochene Reiche (v0.7.3): Krähenfriedhof und Pestdorf.
     Auf den gewohnten Rollen-Posen (crawlerFrames, guardFrames,
     casterFrames, heavyFrames) mit eigenen Rastern und Paletten.
     ========================================================= */

  /* --- Grabhund: Knochenhund mit fahlem Blick und Knochenschwanz --- */
  PARTS.gravehound = {
    body: { ax: 4, ay: 8, rows: [
      '.....k.k.k........',
      '....kGkGkGkkk.....',
      '...kGgGgGgGGGkk...',
      '..kgWgWgWgGGGGGk..',
      '.kdgWdWdWgggGGGGk.',
      '.kddWdWdWgggggGGk.',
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
      'kgWWWWkk.....',
      'kgWkeWWWkkkk.',
      'kdgWWWWWWWWWk',
      'kDdgwwwwwwWkk',
      '.kDdWkWkWkk..',
      '..kkkkkkkk...',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '.k..k........',
      'kGkkGk.......',
      'kgWWWWkk.....',
      'kgWkeWWWkkkk.',
      'kdgWWWWWWWWWk',
      'kDdgwwWkWkWkk',
      'kDdRRRRRRRk..',
      '.kDdWkWkWk...',
      '..kkkkkkk....',
    ] },
  };
  const GRAVEHOUND = {
    body: PARTS.gravehound.body, headClosed: PARTS.gravehound.headClosed, headOpen: PARTS.gravehound.headOpen,
    l1: 5, l2: 6, legR: [2.2, 1.6], arm: 1.9, claws: true,
    behind: (G, c) => tail(G, c.hip, [[-3, -3], [-8, -5 - (c.o.flap || 0)], [-12, -3 - (c.o.flap || 0) * 2], [-15, 0]], 1.5, ['W', 'w', 'w']),
  };

  /* --- Pestratte: gebückter Rattenmensch mit nacktem Schwanz --- */
  PARTS.plaguerat = {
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
      '.kk...........',
      'kGGk.kkk......',
      'kgGkkGGGkk....',
      '.kkGGGeGGGk...',
      '..kgGGGGGGGkk.',
      '..kdggggggGGRk',
      '...kdgWWkkkkk.',
      '....kkkk......',
    ] },
    headOpen: { ax: 3, ay: 5, rows: [
      '.kk...........',
      'kGGk.kkk......',
      'kgGkkGGGkk....',
      '.kkGGGeGGGk...',
      '..kgGGGGGGGkk.',
      '..kdgggggWkRk.',
      '...kdRRRRRk...',
      '...kdWWkkk....',
      '....kkkk......',
    ] },
  };
  const PLAGUERAT = {
    body: PARTS.plaguerat.body, headClosed: PARTS.plaguerat.headClosed, headOpen: PARTS.plaguerat.headOpen,
    l1: 4, l2: 5, legR: [1.8, 1.3], arm: 1.5, claws: true,
    behind: (G, c) => tail(G, c.hip, [[-3, -2], [-8, 0], [-13, -1 - (c.o.flap || 0)], [-17, -3 - (c.o.flap || 0)], [-20, -6]], 1.3, ['P', 'p', 'p']),
  };

  /* --- Geisterritter: Helm mit leeren, glühenden Augen, Geisterklinge, Grabplatte als Schild --- */
  PARTS.phantom = {
    head: { ax: 6, ay: 11, rows: [
      '....kkkkk.....',
      '...kMMMmmk....',
      '..kMMMMmmmk...',
      '..kMmmmmmmk...',
      '..kMkkkkkmk...',
      '..kMkekekmk...',
      '..kMkkkkkmk...',
      '..kMmmmmmmk...',
      '..kmMmMmmk....',
      '...kmmmmk.....',
      '..kRRrrrrRk...',
      '.kRRrrrrrrRk..',
    ] },
  };
  function ghostSword(G, sh, wa) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha), nx = -dy, ny = dx;
    chain(G, [[add(hand, [-dx * 2, -dy * 2]), add(hand, [dx * 2, dy * 2]), 0.8, ['L', 'l', 'l']]]);
    chain(G, [[add(hand, [dx * 2 - nx * 3, dy * 2 - ny * 3]), add(hand, [dx * 2 + nx * 3, dy * 2 + ny * 3]), 0.7, ['M', 'm', 'm']]]);
    chain(G, [[add(hand, [dx * 3, dy * 3]), add(hand, [dx * 19, dy * 19]), 0.9, ['B', 'b', 'b']], [add(hand, [dx * 19, dy * 19]), add(hand, [dx * 21, dy * 21]), 0.5, ['B', 'b', 'b']]]);
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }
  const PHANTOM = { head: PARTS.phantom.head, weapon: ghostSword };
  // Grabplatte: oben gerundet, eingemeißeltes Kreuz, unten Moos
  PARTS.shieldgrave = shieldParts(rowsFrom(12, 24, (r, c) => {
    const lo = [3, 2, 1][r] ?? 0, hi = [8, 9, 10][r] ?? 11;
    if (c < lo || c > hi) return '.';
    if (c === lo || c === hi || r === 0 || r === 23) return 'k';
    if ((c === 5 || c === 6) && r >= 5 && r <= 15) return 'X';
    if ((r === 8 || r === 9) && c >= 3 && c <= 8) return 'X';
    if (r >= 19 && (c + r) % 3 === 0) return 'x';
    return c >= 9 ? 'G' : c <= 2 ? 'z' : 'g';
  }));

  /* --- Pestbüttel: Kapuze und Ledermaske, Stachelkeule, Tür mit Pestkreuz als Schild --- */
  PARTS.warden = {
    head: { ax: 6, ay: 11, rows: [
      '....kkkk......',
      '...kRRrrk.....',
      '..kRrrrrrk....',
      '.kRrLLLLLrk...',
      '.kRLLLLLLLk...',
      'kRrLkeLLLLkk..',
      'kRrLLLLLLLLLk.',
      'kRrLlllLLkkk..',
      'kRrLLlllLk....',
      'kRrrLLllk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  function cudgel(G, sh, wa) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha);
    chain(G, [[add(hand, [-dx * 2, -dy * 2]), add(hand, [dx * 12, dy * 12]), 1.0, ['L', 'l', 'l']]]);
    const tip = add(hand, [dx * 14, dy * 14]);
    blob(G, tip[0], tip[1], 3, 3, ['S', 's', 's']);
    for (const a of [0, 1.6, 3.2, 4.7]) G.set(Math.round(tip[0] + Math.cos(ha + a) * 4), Math.round(tip[1] + Math.sin(ha + a) * 4), 'S');
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }
  const WARDEN = { head: PARTS.warden.head, weapon: cudgel };
  // Haustür mit Pestkreuz: senkrechte Bohlen, zwei Eisenbänder
  PARTS.shieldplague = shieldParts(rowsFrom(12, 26, (r, c) => {
    if ((r === 0 || r === 25) && (c === 0 || c === 11)) return '.';
    if (r === 0 || r === 25 || c === 0 || c === 11) return 'k';
    if ((c === 5 || c === 6) && r >= 7 && r <= 18) return 'X';
    if ((r === 11 || r === 12) && c >= 2 && c <= 9) return 'X';
    if (r === 4 || r === 5 || r === 20 || r === 21) return c === 10 ? 'S' : 's';
    return c % 4 === 0 ? 'z' : c % 4 === 1 ? 'M' : 'm';
  }));

  /* --- Banshee: Klagende mit weißem Haar und offenem Mund --- */
  PARTS.banshee = {
    head: { ax: 6, ay: 11, rows: [
      '....kkkk......',
      '...kYYYyk.....',
      '..kYYyyyyk....',
      '.kYyHHHHyyk...',
      '.kYyHeHeHyk...',
      'kYyyHHHHHyk...',
      'kYyyHkkkHyk...',
      'kYyyHkkkHyyk..',
      'kYyyyHHHyyyk..',
      'kYyyyyyyyyyk..',
      '.kYyyRrrryyyk.',
      'kYYyrrrrrrryyk',
    ] },
  };

  /* --- Pestdoktor: Krempenhut und Schnabelmaske, Gehstock --- */
  PARTS.plaguedoc = {
    head: { ax: 6, ay: 11, rows: [
      '..kkkkkkkk....',
      '.kRRRRRRRRk...',
      'kRRrrrrrrRRk..',
      '.kkkRrrrkkk...',
      '..kYYYYYYk....',
      '..kYkeYYYYkk..',
      '..kYYYYYYYYYk.',
      '..kYyYYYyyyyk.',
      '..kYyyYyykk...',
      '...kYyyyk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Totengräber: tiefe Kapuze, Lederschürze mit Flicken, Laterne vorn am Gürtel, rostige Schaufel --- */
  function shovel(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-8, -3), P(-8, 3), 0.8, ['L', 'l', 'l']]]);
    chain(G, [[P(-7), P(21), 1.1, ['L', 'l', 'l']]]);
    chain(G, [[P(21), P(28), 3.8, ['M', 'm', 'n']], [P(28), P(31), 2.4, ['M', 'm', 'n']]]);
    G.set(...rnd(P(26, -2)), 'n'); G.set(...rnd(P(29, 1)), 'W');
    for (const [d, w] of [[22, 2], [24, -3], [27, 3], [30, -1], [23, 0]]) G.set(...rnd(P(d, w)), 'R');     // Rost
    G.set(...rnd(P(32, 0)), 'k'); G.set(...rnd(P(31.5, 1)), 'k');                                         // Kerbe in der Kante
    for (const d of [3, 5, 16]) G.set(...rnd(P(d, 0)), 'l');                                               // Wicklung
  }
  PARTS.gravedigger = {
    head: { ax: 5, ay: 13, rows: [
      '....kkkkk.....',
      '..kkIIIIIkk...',
      '.kIIIIiiiIIk..',
      'kIIiiiiiiiiIk.',
      'kIiiijjjjjjiIk',
      'kIiijjTtttjjik',
      'kIiijtekktejik',
      'kIiijttsstttjk',
      'kIiijtkkkkktjk',
      'kIiijtWkWkttjk',
      'kiiiijtttttjjk',
      '.kiiijjjjjjik.',
      '.kkiiiiiiiikk.',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.brute.boot,
    pauldron: null,
  };
  const LANTERN = { ax: 2, ay: 0, rows: ['.kkk.', '.kMk.', 'kMMmk', 'keEek', 'keEek', 'kmMmk', '.kkk.'] };
  const GRAVEDIGGER = {
    parts: PARTS.gravedigger, weapon: shovel, strap: false,
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      // Lederschürze an einer Halsschnur
      bodyLine(C, [L + 2, T0 + 11], [L + 3, T0 + 2], 'l'); bodyLine(C, [L + 12, T0 + 11], [L + 10, T0 + 2], 'l');
      for (let y = T0 + 11; y <= C.hipY; y++) {
        const q = (y - T0 - 11) / 12, x0 = Math.round(L + 1 - q * 3), x1 = Math.round(L + 13 - q * 2);
        for (let x = x0; x <= x1; x++) C.dot(x, y, x === x0 || x === x1 || y === T0 + 11 ? 'k' : x - x0 < 3 ? 'l' : 'L');
      }
      const px = L + 6, py = T0 + 15;     // Flicken mit Stichen
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) C.dot(px + x, py + y, x === 0 || y === 0 || x === 3 || y === 3 ? 'k' : 'F');
      for (const [x, y] of [[-1, 1], [4, 2], [1, 4]]) C.dot(px + x, py + y, 'W');
      for (const [x, y] of [[3, 13], [10, 20], [4, 21]]) C.dot(L + x, T0 + y, 'l');     // Erde und Flecken
      // Laterne vorn am Gürtel, das Licht glimmt (beim Ausholen grell)
      part(G, LANTERN, Math.round(L * 0.3 + 11), C.hipY, C.o.alert ? { map: { e: 'E' } } : {});
    },
    fist: (G, h) => knuckles(G, h),
  };

  /* --- Seuchenkoloss: aufgedunsen, Eiterbeulen auf Buckel, Brust und Wanst, Bauchnaht, rostiges Hackbeil --- */
  PARTS.colossus = {
    head: { ax: 5, ay: 13, rows: [
      '...kkkkkkk....',
      '..kSSVSSSSk...',
      '.kSsVVsSSSSk..',
      'kTssssSSSVSSk.',
      'kTsskkksSkkkk.',
      'kTsskteksSeek.',
      'kTtsssssSVSSk.',
      'kTttsssSSSSsk.',
      'kTtskkkkkkksk.',
      'kTtkRWRRWRRk..',
      'kTtkRRRRRRk...',
      '.kTtkkkkkksk..',
      '..kTttttttk...',
      '...kkkkkkk....',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  const COLOSSUS = {
    parts: PARTS.colossus, weapon: (G, h, a, C) => cleaver(G, h, a, C, { blood: 'R', rust: 'n' }), bootShade: { s: 't', t: 'T' },
    strap: ['L', 'l', 'l'], studs: 'W',
    behind: (G, C) => {     // Beulen wölben sich über den Buckel
      for (const [dx, r] of [[-9, 2.6], [-4, 2.1], [-12, 1.7], [1, 1.5]]) { const [x, y] = onHump(C, C.lean + dx, 1); pustule(G, x, y - r * 0.5, r); }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      scar(G, C, [L + 7, T0 + 13], [L + 5, C.hipY - 1], 'T', 'k');      // Bauchnaht
      for (const [dx, dy, r] of [[-6, 9, 1.8], [10, 5, 1.4], [1, 19, 2.0], [-8, 17, 1.4], [12, 13, 1.2], [-2, 4, 1.1]]) pustule(G, L + dx, T0 + dy, r);
    },
    fist: (G, h) => knuckles(G, h),
  };

  Object.assign(PAL, {
    gravehound: {
      k: '#0a0a0e', G: '#8a8a96', g: '#5e5e6a', d: '#3a3a46', D: '#22222c',
      c: '#1a1a22', C: '#2a2a36', W: '#d8d4c4', w: '#9a9488', R: '#2a0e10', e: '#8affd8', E: '#ffffff',
    },
    plaguerat: {
      k: '#0a0806', G: '#8a7a66', g: '#62564a', d: '#40382e', D: '#26201a',
      c: '#3a3a1e', C: '#5a5a2a', W: '#e8d890', w: '#a89a60', R: '#c87a7a', e: '#c8ff4a', E: '#ffffff', P: '#c88080', p: '#8a4a4a',
    },
    phantom: {
      k: '#081012', R: '#5a8a8a', r: '#3a6064', q: '#203a3e', B: '#d8f0f0', b: '#8aa8b0',
      M: '#c8d8d8', m: '#8aa0a4', L: '#3a4a4e', l: '#22282a', e: '#8affd8', E: '#ffffff',
      G: '#9aa4a8', g: '#6a7478', z: '#3e464a', X: '#2a3236', x: '#4a6a3a', o: '#8affd8',
    },
    warden: {
      k: '#0a0806', R: '#5a5a3a', r: '#3a3a24', q: '#22220f', B: '#6a4a2a', b: '#3e2a16',
      L: '#7a5a3a', l: '#4a3420', S: '#8a8a94', s: '#4a4a54', e: '#c8e05a', E: '#ffffff',
      M: '#7a5a3a', m: '#5a3e24', z: '#3a2a18', X: '#b02020', x: '#6a1010', o: '#ffb050',
    },
    banshee: {
      k: '#0a0c10', R: '#4a5a6a', r: '#2e3a46', q: '#18202a', B: '#8a9aa8', b: '#5a6a78',
      H: '#c8d0d8', h: '#8a96a2', Y: '#e8ecf0', y: '#a8b0b8', O: '#b0fff0', o: '#4ac0b0', e: '#8affd8', E: '#ffffff',
    },
    plaguedoc: {
      k: '#080806', R: '#2a2a26', r: '#1a1a16', q: '#0c0c0a', B: '#5a4a32', b: '#3a2e1c',
      H: '#3a3a32', h: '#22221c', Y: '#c8b890', y: '#8a7a5a', O: '#c8e05a', o: '#7a9a3a', e: '#e03a2a', E: '#ffb0a0',
    },
    gravedigger: {
      k: '#0a0806', S: '#b0a89a', s: '#847c70', t: '#5a544c', T: '#36322c',
      I: '#4a3e34', i: '#2e261e', j: '#1a140e', M: '#a8aab0', m: '#6a6e76', n: '#3a3e46',
      L: '#7a5a3a', l: '#4a3420', F: '#3a3230', f: '#221c1a', W: '#d8d0b8', e: '#8affd8', E: '#ffffff', R: '#7a4a2a',
    },
    colossus: {
      k: '#080a06', S: '#9ab07a', s: '#728a5a', t: '#4e6240', T: '#2e3c26', V: '#d8e05a',
      I: '#5a4a30', i: '#3a2e1c', j: '#22180c', L: '#6a5a3a', l: '#3e3220', F: '#3a3a28', f: '#22221a',
      M: '#9a9088', m: '#6a5e54', n: '#3e3630', R: '#5a1a1a', W: '#e0d8a0', e: '#ffe040', E: '#ffffff',
    },
  });
  PAL.shieldgrave = PAL.phantom;
  PAL.shieldplague = PAL.warden;

  const EL_PHANTOM = { R: '#8a7a4a', r: '#5a4e2a', q: '#2e2614', M: '#ffe080', m: '#c09a48', B: '#fff6c0', b: '#c09a48', e: '#ffd040', G: '#c8b070', g: '#8a7a40', z: '#5a4a20', X: '#e8b848' };
  const EL_WARDEN = { R: '#6a3a2a', r: '#4a2418', q: '#2a120a', L: '#c09a48', l: '#7a5a20', M: '#a08850', m: '#70582a', X: '#e8b848', x: '#8a5a10', e: '#ffd040', S: '#e8b848', s: '#a07a28' };
  const EL_DIGGER = { S: '#c8b08a', s: '#9a7a5a', t: '#6a4a30', I: '#7a5a2a', i: '#5a3e18', M: '#ffe080', m: '#c09a48', e: '#ffd040' };
  const EL_COLOSSUS = { S: '#c0a870', s: '#9a7a48', t: '#6a4a28', T: '#3a2810', V: '#ff8a3a', e: '#ff5a2a' };
  Object.assign(VARIANTS, {
    gravehound: { elite: { G: '#a89a70', g: '#7a6a40', d: '#4e4220', D: '#2e260e', e: '#ffd040', W: '#fff0b0', w: '#e0b860' } },
    plaguerat: { elite: { G: '#a8885a', g: '#7a5a30', d: '#4e3618', D: '#2e1e0a', e: '#ffd040', c: '#6a5a1a', C: '#a08a30' } },
    phantom: { elite: EL_PHANTOM }, shieldgrave: { elite: EL_PHANTOM },
    warden: { elite: EL_WARDEN }, shieldplague: { elite: EL_WARDEN },
    banshee: { elite: { R: '#5a2a3a', r: '#3a1a24', q: '#200a10', Y: '#ffe080', y: '#c09a48', O: '#ffd060', o: '#c07a1a', e: '#ff5a2a' } },
    plaguedoc: { elite: { R: '#4a3a1a', r: '#2e240e', q: '#160e04', Y: '#ffe080', y: '#c09a48', O: '#ffd060', o: '#c07a1a', e: '#ffd040' } },
    gravedigger: { elite: EL_DIGGER, rage: RAGE, eliteRage: { ...EL_DIGGER, ...RAGE } },
    colossus: { elite: EL_COLOSSUS, rage: RAGE, eliteRage: { ...EL_COLOSSUS, ...RAGE } },
  });
  Object.assign(FRAMES, {
    gravehound: crawlerFrames(GRAVEHOUND),
    phantom: guardFrames(PHANTOM),
    shieldgrave: shieldFrames(PARTS.shieldgrave),
    banshee: casterFrames({ head: PARTS.banshee.head }),
    gravedigger: heavyFrames(GRAVEDIGGER),
    plaguerat: crawlerFrames(PLAGUERAT),
    warden: guardFrames(WARDEN),
    shieldplague: shieldFrames(PARTS.shieldplague),
    plaguedoc: casterFrames({ head: PARTS.plaguedoc.head, staff: true }),
    colossus: heavyFrames(COLOSSUS),
  });

  /* =========================================================
     Zerbrochene Reiche (v0.7.5): Wrackküste und Feld der Gefallenen.
     Auf den gewohnten Rollen-Posen mit eigenen Rastern und Paletten
     (seit v0.8.6 auch das Schwergewicht: der Kriegstrommler ersetzt das Kadaverross).
     ========================================================= */

  /* --- Schlickkrabbe: breiter Panzer mit Seepocken, Stielaugen, zwei Scheren --- */
  PARTS.reefclaw = {
    body: { ax: 8, ay: 7, rows: [
      '....kkkkkkkk......',
      '..kkGGGGGGGGkk....',
      '.kGGgGGBGGgGGGk...',
      'kgGgggGGGggGBGGk..',
      'kdgggBgggggggGGk..',
      'kddgggggggggggGk..',
      '.kDddddgdgdddgk...',
      '..kcCcCcCcCcCk....',
      '...kkkkkkkkkk.....',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      'k...k..',
      'ek.kek.',
      'kk.kk..',
      '.kGGk..',
      'kgGGGk.',
      'kdgggk.',
      '.kkkk..',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      'k...k..',
      'Ek.kEk.',
      'kk.kk..',
      '.kGGk..',
      'kgRRGk.',
      'kdRRgk.',
      '.kkkk..',
    ] },
  };
  // Schere an der Hand: dicke Klaue mit zwei Fingern in Armrichtung
  function pincer(G, el, hand, big) {
    const a = Math.atan2(hand[1] - el[1], hand[0] - el[0]), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const r = big ? 3.2 : 2.6;
    blob(G, hand[0] + dx * 1.5, hand[1] + dy * 1.5, r, r * 0.8, CR);
    chain(G, [[add(hand, [dx * 3 + nx * 1.2, dy * 3 + ny * 1.2]), add(hand, [dx * 7 + nx * 2, dy * 7 + ny * 2]), 0.9, ['W', 'w', 'w']],
      [add(hand, [dx * 3 - nx * 1.4, dy * 3 - ny * 1.4]), add(hand, [dx * 6 - nx * 2.4, dy * 6 - ny * 2.4]), 0.8, ['W', 'w', 'w']]]);
  }
  const REEFCLAW = {
    body: PARTS.reefclaw.body, headClosed: PARTS.reefclaw.headClosed, headOpen: PARTS.reefclaw.headOpen,
    l1: 4, l2: 4, legR: [1.3, 1.0], arm: 1.8, claws: false,
    behind: (G, c) => {   // zwei weitere Beinpaare hinter dem Panzer
      for (const dx of [-6, -2]) chain(G, [[add(c.hip, [dx, -1]), add(c.hip, [dx - 3, 3]), 0.9, CRd], [add(c.hip, [dx - 3, 3]), add(c.hip, [dx - 4, 9]), 0.7, CRd]]);
    },
    front: (G, c) => { pincer(G, c.elB, c.haB, false); pincer(G, c.elF, c.haF, true); },
  };

  /* --- Wrackplünderer: Kopftuch, Bart, Entermesser, Lukendeckel als Schild --- */
  PARTS.wrecker = {
    head: { ax: 6, ay: 11, rows: [
      '...kkkkk......',
      '..kNNNNnk.....',
      '.kNNnnnnnk....',
      '.kNnYYYYYk.k..',
      'kNnYYYYYYkNk..',
      'kNnYkeYYYYkk..',
      '.knYYYYYYYYk..',
      '..kHhYYyyyk...',
      '..kHhhHhHhk...',
      '...kHhhhhk....',
      '.kRrHhhrrrrk..',
      'kRRrrrrrrrrrk.',
    ] },
  };
  function cutlass(G, sh, wa) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha), nx = -dy, ny = dx;
    chain(G, [[add(hand, [-dx * 2 - nx * 1.5, -dy * 2 - ny * 1.5]), add(hand, [dx * 2 - nx * 2.5, dy * 2 - ny * 2.5]), 0.7, ['Y', 'y', 'y']]]);
    chain(G, [[add(hand, [dx * 2, dy * 2]), add(hand, [dx * 9 + nx * 0.8, dy * 9 + ny * 0.8]), 1.0, ['X', 'x', 'x']],
      [add(hand, [dx * 9 + nx * 0.8, dy * 9 + ny * 0.8]), add(hand, [dx * 15 + nx * 2.5, dy * 15 + ny * 2.5]), 0.9, ['X', 'x', 'x']]]);
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }
  const WRECKER = { head: PARTS.wrecker.head, weapon: cutlass };
  // Lukendeckel: quadratische Bohlenplatte mit Eisenbeschlag und Ring
  PARTS.shieldshore = shieldParts(rowsFrom(14, 18, (r, c) => {
    if ((r === 0 || r === 17) && (c === 0 || c === 13)) return '.';
    if (r === 0 || r === 17 || c === 0 || c === 13) return 'k';
    if (r === 1 || r === 16 || c === 1 || c === 12) return c >= 11 || r === 1 ? 'S' : 's';
    if ((r === 8 || r === 9) && c >= 5 && c <= 8) return r === 8 ? 'X' : 'x';
    if ((c === 5 || c === 8) && (r === 7 || r === 10)) return 'X';
    return c % 4 === 2 ? 'z' : c >= 9 ? 'M' : 'm';
  }));

  /* --- Harpunier: Ölzeug-Hut, wettergegerbt, Harpune an der Leine --- */
  PARTS.harpooner = {
    head: { ax: 6, ay: 11, rows: [
      '....kkkk......',
      '...kNNNnk.....',
      '..kNNnnnnk....',
      'kkNNNNNNNNkkk.',
      'knnnnnnnnnnnk.',
      '.kkSSSSSSkkk..',
      '..kSkeSSSSk...',
      '..kSSSSSSSSk..',
      '..ksHHSSsk....',
      '...kHHHHk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Seepockenhüne: Seepockenkrusten auf Buckel, Brust und Schulter, Tanghaar, Bootshaken mit Tau --- */
  function boathook(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-8), P(26), 1.1, ['L', 'l', 'l']]]);
    chain(G, [[P(26), P(32), 1.6, ['M', 'm', 'n']], [P(28), P(31, -5), 1.2, ['M', 'm', 'n']], [P(31, -5), P(27, -7), 0.9, ['M', 'm', 'n']]]);
    [[6, 1], [14, -1], [21, 1]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'V'));
    for (const d of [17, 18.5, 20, 24, 25.5]) { G.set(...rnd(P(d, -1)), 'W'); G.set(...rnd(P(d, 1)), 'W'); }   // Tauwicklung
    chain(G, [[P(25, 1), P(23, 5)], [P(23, 5), P(25, 8)]].map(([a, b]) => [a, b, 0.5, ['W', 'W', 'W']]), false);   // loses Tauende
  }
  PARTS.barnacle = {
    head: { ax: 5, ay: 13, rows: [
      '..kVkkVkkk....',
      '.kVVkSSVSSk...',
      'kgVsSSSSSSSk..',
      'kgssssSSSVSSk.',
      'kgsskkksSkkkk.',
      'kgssteeksSteek',
      'kgttsssSSSSSk.',
      'kgttsVsSSSSSk.',
      'kgtskkkkkkksk.',
      'kgtkWkWkWkWk..',
      '.kgtkkkkkkk...',
      '.kgTttttttk...',
      '..kgTTTTTk....',
      '...kkkkkk.....',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  const BARNACLE = {
    parts: PARTS.barnacle, weapon: boathook, bootShade: { s: 't', t: 'T' }, strap: false,
    behind: (G, C) => {     // Seepockenkruste auf dem Buckel
      for (const [dx, r] of [[-10, 1.8], [-6, 2.3], [-2, 1.7], [-13, 1.4]]) { const [x, y] = onHump(C, C.lean + dx, 1); barnacleBump(G, x, y - r * 0.5, r); }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (let i = 0; i < 3; i++) bodyPath(C, [[L - 9 + i * 2, T0 + 2 + i], [L - 3 + i * 2, T0 + 8 + i], [L + 4 + i * 2, T0 + 13 + i * 2], [L + 10, T0 + 18 + i]], i === 1 ? 't' : 'g');   // Tang quer über der Brust
      for (const [dx, dy, r] of [[-6, 13, 1.5], [-8, 19, 1.2], [3, 20, 1.4], [8, 7, 1.2], [-1, 16, 1.0], [11, 15, 1.1]]) barnacleBump(G, L + dx, T0 + dy, r);
    },
    over: (G, C) => {       // Tanghaar fällt vom Kopf über den Nacken; Seepocken auf der Schulter
      const L = C.lean, hy = C.hipY + 1;
      for (let i = 0; i < 4; i++) chain(G, [[[L + i * 1.4, hy - 36], [L - 2 - i * 0.6, hy - 29 + i]], [[L - 2 - i * 0.6, hy - 29 + i], [L - 4 - i, hy - 20 + i * 2]]].map(([a, b]) => [a, b, 0.6, ['g', 'g', 'g']]), false);
      barnacleBump(G, C.shF[0] - 1, C.shF[1] - 2, 1.6); barnacleBump(G, C.shF[0] + 3, C.shF[1] - 1, 1.2);
    },
    fist: (G, h) => knuckles(G, h),
  };

  /* --- Gefallener Berserker: Fellmantel, gehörnter Helm, klaffende Wunden, Handbeil --- */
  PARTS.berserker = {
    body: { ax: 4, ay: 8, rows: [
      '.....kkkk.........',
      '...kkFFFFkkk......',
      '..kFfFFfFFGGk.....',
      '.kfFfffGGgGGGk....',
      '.kffGgRgggGGGk....',
      '.kfdgggggRgGGk....',
      'kfDddgdgggggGk....',
      'kfDDddddddggk.....',
      '.kcccDdddddk......',
      '.kcCccCcCck.......',
      '..kcCck.kk........',
      '..kkkk............',
    ] },
    headClosed: { ax: 2, ay: 6, rows: [
      'k.........k.',
      'wk.kkkk..kw.',
      '.wkMMMMk.w..',
      '..kMmmmMk...',
      '.kMkkkkkk...',
      '.kmGeGGGGk..',
      '.kGGGGGGk...',
      '..kHHHHk....',
      '..kkkkk.....',
    ] },
    headOpen: { ax: 2, ay: 6, rows: [
      'k.........k.',
      'wk.kkkk..kw.',
      '.wkMMMMk.w..',
      '..kMmmmMk...',
      '.kMkkkkkk...',
      '.kmGEGGGGk..',
      '.kGGkRRkk...',
      '..kHRRHk....',
      '..kkkkk.....',
    ] },
  };
  const BERSERKER = {
    body: PARTS.berserker.body, headClosed: PARTS.berserker.headClosed, headOpen: PARTS.berserker.headOpen,
    l1: 5, l2: 6, legR: [2.2, 1.6], arm: 2.0, claws: false,
    front: (G, c) => {   // Handbeil in der vorderen Hand
      const a = Math.atan2(c.haF[1] - c.elF[1], c.haF[0] - c.elF[0]) - 1.2, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      chain(G, [[add(c.haF, [-dx * 2, -dy * 2]), add(c.haF, [dx * 9, dy * 9]), 0.7, ['L', 'l', 'l']]]);
      chain(G, [[add(c.haF, [dx * 7, dy * 7]), add(c.haF, [dx * 7 + nx * 4, dy * 7 + ny * 4]), 1.6, ['M', 'm', 'm']]]);
    },
  };

  /* --- Geisterlegionär: Helm mit Kamm, fahles Gesicht, Kurzschwert, Langschild --- */
  PARTS.legionnaire = {
    head: { ax: 6, ay: 11, rows: [
      '..kkkkkkk.....',
      '.kCCCCCCCk....',
      '..kkMMMMkk....',
      '.kMMmmmmMk....',
      'kMmMMMMMMMk...',
      'kMmkkkkkkMk...',
      'kMmkekekkMk...',
      'kMmkkkkkkmk...',
      '.kmMmmmmMk....',
      '..kmMMMmk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  function gladius(G, sh, wa) {
    const hand = weaponArm(G, sh, wa);
    const ha = wa - 0.2, dx = Math.cos(ha), dy = Math.sin(ha), nx = -dy, ny = dx;
    chain(G, [[add(hand, [dx * 2 - nx * 2.5, dy * 2 - ny * 2.5]), add(hand, [dx * 2 + nx * 2.5, dy * 2 + ny * 2.5]), 0.7, ['Y', 'y', 'y']]]);
    chain(G, [[add(hand, [dx * 3, dy * 3]), add(hand, [dx * 14, dy * 14]), 1.1, ['B', 'b', 'b']], [add(hand, [dx * 14, dy * 14]), add(hand, [dx * 16, dy * 16]), 0.6, ['B', 'b', 'b']]]);
    chain(G, [[hand, hand, 1.5, ['r', 'q', 'q']]]);
  }
  const LEGIONNAIRE = { head: PARTS.legionnaire.head, weapon: gladius };
  // Langschild der Legion: gewölbt, rostrot, Bronzebuckel und Blitzzeichen
  PARTS.shieldfield = shieldParts(rowsFrom(12, 26, (r, c) => {
    if ((r === 0 || r === 25) && (c <= 1 || c >= 10)) return '.';
    if (r === 0 || r === 25 || c === 0 || c === 11 || ((r === 1 || r === 24) && (c === 1 || c === 10))) return 'k';
    if (c === 1 || c === 10 || r === 1 || r === 24) return 'Y';
    const dx = c - 5.5, dy = r - 12.5;
    if (dx * dx + dy * dy < 5) return dx + dy < 0 ? 'Y' : 'y';
    if ((r === 5 || r === 20) && c > 2 && c < 9) return 'y';
    if ((r === 6 + Math.round(c * 0.6) && c < 5) || (r === 19 - Math.round((11 - c) * 0.6) && c > 6)) return 'X';
    return c >= 8 ? 'M' : c <= 2 ? 'z' : 'm';
  }));

  /* --- Belagerungsschütze: Skelett mit Eisenhut und Langbogen --- */
  PARTS.siegearcher = {
    skull: { ax: 3, ay: 8, rows: [
      '.kkkkkkk..',
      'kMMMMMMMk.',
      'kkmmmmmkkk',
      '.kwWWkkWk.',
      'kvwWkekWk.',
      'kvwwWkkWk.',
      '.kvwwWWk..',
      '.kvWkWkWk.',
      '..kkkkkk..',
    ] },
    ribs: PARTS.archer.ribs,
    pelvis: PARTS.archer.pelvis,
  };

  /* --- Kriegstrommler: aufgedunsener Gefallener mit Eisenhut, Kriegstrommel vor dem Bauch, Knochenschlägel
         und einem zerfetzten Feldzeichen auf dem Rücken --- */
  PARTS.wardrummer = {
    head: { ax: 5, ay: 13, rows: [
      '....kkkkkk....',
      '..kkIIIIIIkk..',
      '.kIIIiiiiIIIk.',
      'kIIiiiiiiiiIIk',
      'kjjjjjjjjjjjjk',
      '.kTsssSSSSSSk.',
      '.kTsskkSSkkSk.',
      '.kTskeekSkeek.',
      '.kTtssssSSSSk.',
      '.kTttskksSSsk.',
      '.kTtkkkkkkksk.',
      '..ktkWkWkWkk..',
      '..kTttttttk...',
      '...kkkkkkk....',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.brute.boot,
    pauldron: null,
  };
  // Schlägel: Schenkelknochen mit einem Kopf aus gewickeltem Fell
  function drumMallet(G, hand, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang), P = (d, w = 0) => add(hand, [dx * d - dy * w, dy * d + dx * w]);
    chain(G, [[P(-4), P(19), 1.1, ['M', 'm', 'n']]]);
    blob(G, P(-5)[0], P(-5)[1], 1.7, 1.7, ['M', 'm', 'n']);        // Gelenkkopf am Griffende
    blob(G, P(23)[0], P(23)[1], 4.2, 4.2, ['W', 'w', 'n']);        // Kopf
    for (const w of [-2, 0, 2]) G.set(...rnd(P(19, w)), 'l');      // Schnürung
    G.set(...rnd(P(24, -1)), 'R'); G.set(...rnd(P(25, 1)), 'R'); G.set(...rnd(P(23, 2)), 'R');   // Blut
  }
  const DRUMMER = {
    parts: PARTS.wardrummer, weapon: drumMallet, strap: ['L', 'l', 'l'],
    behind: (G, C) => {     // Feldzeichen: Stange mit Schädel und zerfetztem Wimpel, der nach hinten weht
      const base = [C.lean - 8, C.top + 6], tip = [C.lean - 13, C.top - 19];
      const at = (q, dx = 0, dy = 0) => [lerp(base[0], tip[0], q) + dx, lerp(base[1], tip[1], q) + dy];
      tri(G, at(0.86), at(0.5), at(0.72, -12, 1), 'R');
      tri(G, at(0.5), at(0.32), at(0.4, -8, 3), 'Q');
      chain(G, [[base, tip, 0.8, ['M', 'm', 'n']]]);
      part(G, SKULL, tip[0], tip[1] - 6);
    },
    body: (G, C) => {       // Kriegstrommel vor dem Wanst: Kessel aus Leder, Schnürung, vorn das gespannte Fell
      const cx = C.lean * 0.3 + 12, cy = C.hipY - 9;
      blob(G, cx, cy, 9.5, 10.5, ['L', 'l', 'l']);
      for (let i = 0; i < 3; i++) {
        const x0 = cx - 6.5 + i * 3;
        for (let q = 0; q <= 1.001; q += 0.07) G.set(Math.round(x0 + (q < 0.5 ? q : 1 - q) * 3.4), Math.round(cy - 6 + 12 * q), 'w');
      }
      blob(G, cx + 5, cy, 5, 10, ['W', 'w', 'w']);
      for (const [x, y] of [[1, -4], [2, -3], [0, -1], [1, -1], [2, 0], [1, 2], [3, 3], [1, 5]]) G.set(Math.round(cx + 4 + x), Math.round(cy + y), 'R');   // blutige Handabdrücke
    },
    over: (G, C) => {       // Narben auf der Schulter, ein abgebrochener Pfeil im Buckel
      const [x, y] = onHump(C, C.lean - 4, 0);
      chain(G, [[[x, y + 1], [x - 3, y - 7], 0.5, ['M', 'm', 'n']]], false);
      G.set(x - 3, y - 8, 'R'); G.set(x - 4, y - 7, 'R');
    },
    fist: (G, h) => knuckles(G, h),
  };

  Object.assign(PAL, {
    reefclaw: {
      k: '#0e0806', G: '#d0743e', g: '#a04a24', d: '#6e2c14', D: '#401a0a',
      c: '#d8b890', C: '#f0d8b0', B: '#a8a498', W: '#f0d8b0', w: '#c89a70', R: '#5a1a10', e: '#ffd060', E: '#ffffff',
    },
    wrecker: {
      k: '#0a0a0c', R: '#3a4a5a', r: '#26323e', q: '#141a22', B: '#8a7a5a', b: '#5a4a32',
      N: '#a02a20', n: '#6a1a14', Y: '#c8a080', y: '#9a7458', H: '#5a5048', h: '#3a322c',
      M: '#7a5a3a', m: '#5a3e24', L: '#6a4a2a', l: '#3e2a18', S: '#8a9098', s: '#5a6068', z: '#3a2818', X: '#c8ccd4', x: '#6a6e76',
      o: '#1a120a', e: '#ffd060', E: '#ffffff',
    },
    harpooner: {
      k: '#0a0a0c', R: '#4a5a3a', r: '#2e3a24', q: '#182014', B: '#c8b040', b: '#8a7a28',
      N: '#d8b030', n: '#8a6a14', S: '#c8a080', s: '#9a7458', H: '#6a6058', h: '#4a4038',
      O: '#a8b0b8', o: '#5a626a', y: '#7a5a34', e: '#7affe0', E: '#ffffff',
    },
    barnacle: {
      k: '#060a0c', S: '#8aa8ac', s: '#62808a', t: '#405a62', T: '#26383e', V: '#e0d8c0', g: '#3a5a2a',
      I: '#5a6068', i: '#3a3e44', j: '#22262a', L: '#6a5a3a', l: '#3e3220', F: '#2a3236', f: '#1a2024',
      M: '#9aa0a8', m: '#646a72', n: '#3a3e44', W: '#e0e0d0', e: '#7affe0', E: '#ffffff',
    },
    berserker: {
      k: '#0e0808', G: '#b0a090', g: '#80705e', d: '#544638', D: '#322820',
      F: '#6a5a44', f: '#4a3c2a', c: '#3a2a20', C: '#5a4030', R: '#a01810', H: '#c8c0b0',
      M: '#8a8a90', m: '#5a5a62', w: '#d8d0b8', L: '#6a4a2a', l: '#3e2a18', e: '#ff5a2a', E: '#ffd0a0',
    },
    legionnaire: {
      k: '#0a0808', R: '#8a3a2a', r: '#5a2218', q: '#30120c', B: '#d8dce4', b: '#8a909a',
      C: '#c84a2a', M: '#c8b090', m: '#8a7458', Y: '#d8a850', y: '#9a7028', z: '#4a1810', X: '#e8c070',
      o: '#1a0806', e: '#ffb08a', E: '#ffffff',
    },
    siegearcher: {
      k: '#100a0c', W: '#e0d4c0', w: '#b8aa94', v: '#7e7264', V: '#4e463c',
      c: '#4a1e18', C: '#6a2a20', d: '#2a100c', M: '#7a7a80', m: '#4a4a52',
      B: '#8a6a40', b: '#5a4428', s: '#e0d8c8', a: '#7a5a3a', t: '#dce0e6', f: '#b02424', e: '#ff8a4a', E: '#ffd0a0',
    },
    wardrummer: {
      k: '#0a0706', S: '#a89c8c', s: '#7e7264', t: '#564c42', T: '#322a24',
      I: '#6e6e76', i: '#46464e', j: '#26262c', M: '#e0d4bc', m: '#b0a48c', n: '#6a5e4c',
      L: '#7a4a2a', l: '#4a2a16', F: '#3a2e28', f: '#221a16', W: '#e8dcc0', w: '#b8a888',
      R: '#8a1a12', Q: '#5a100c', e: '#ff6a2a', E: '#ffd0a0',
    },
  });
  PAL.shieldshore = PAL.wrecker;
  PAL.shieldfield = PAL.legionnaire;

  const EL_WRECK = { R: '#5a4a2a', r: '#3e3018', q: '#20180a', N: '#e0b040', n: '#a07a18', X: '#ffe080', x: '#c09a48', e: '#ffd040', S: '#e8c060', s: '#a08030' };
  const EL_LEGION = { R: '#8a7a3a', r: '#5a4e24', q: '#2e2810', M: '#ffe6a0', m: '#c8a860', C: '#ffd040', Y: '#fff0a0', y: '#d8b040', e: '#ffd040' };
  const EL_BARN = { S: '#c0b088', s: '#9a8a60', t: '#6a5a38', V: '#ffe080', M: '#ffe080', m: '#c09a48', e: '#ffd040' };
  const EL_DRUM = { S: '#c8b088', s: '#9a8460', t: '#6a5a3a', I: '#e0b040', i: '#a07a18', j: '#5a4208', L: '#8a6a20', l: '#5a4410', W: '#fff0c0', w: '#e0c080', e: '#ffd040' };
  Object.assign(VARIANTS, {
    reefclaw: { elite: { G: '#e8c060', g: '#b08a30', d: '#7a5a14', D: '#4a3408', e: '#ff5a2a', B: '#fff0b0' } },
    wrecker: { elite: EL_WRECK }, shieldshore: { elite: EL_WRECK },
    harpooner: { elite: { R: '#5a4a2a', r: '#3e3018', q: '#20180a', N: '#ffe080', n: '#c09a48', O: '#ffe080', o: '#c09a48', e: '#ffd040' } },
    barnacle: { elite: EL_BARN, rage: RAGE, eliteRage: { ...EL_BARN, ...RAGE } },
    berserker: { elite: { F: '#c8a060', f: '#8a6a30', G: '#e0c8a0', g: '#a88a60', M: '#ffe080', m: '#c09a48', e: '#ffd040' } },
    legionnaire: { elite: EL_LEGION }, shieldfield: { elite: EL_LEGION },
    siegearcher: { elite: { W: '#ffe6a8', w: '#d8b070', v: '#9a6a3a', V: '#5a3a1e', c: '#4a3a10', C: '#7a6a20', M: '#ffe080', m: '#c09a48', e: '#ffd040' } },
    wardrummer: { elite: EL_DRUM, rage: RAGE, eliteRage: { ...EL_DRUM, ...RAGE } },
  });
  Object.assign(FRAMES, {
    reefclaw: crawlerFrames(REEFCLAW),
    wrecker: guardFrames(WRECKER),
    shieldshore: shieldFrames(PARTS.shieldshore),
    harpooner: casterFrames({ head: PARTS.harpooner.head, staff: true }),
    barnacle: heavyFrames(BARNACLE),
    berserker: crawlerFrames(BERSERKER),
    legionnaire: guardFrames(LEGIONNAIRE),
    shieldfield: shieldFrames(PARTS.shieldfield),
    wardrummer: heavyFrames(DRUMMER),
  });
  // Belagerungsschütze: die Posen des Skelettschützen mit eigenem Schädel
  {
    const poses = {
      draw0: { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 0.35, nocked: true, alert: true },
      draw1: { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 0.7, nocked: true, alert: true, lean: -1 },
      draw2: { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: 1, nocked: true, alert: true, lean: -1 },
      shoot: { legF: [0.35, 0.2], legB: [-0.35, 0.1], pull: -0.15, lean: 1, flap: 1 },
      stagger: { legF: [0.1, 0.3], legB: [-0.55, 0.3], pull: 0, lean: -2, flap: 2 },
    };
    [[0.55, 0.2, -0.45, 0.25], [0.2, 0.15, -0.1, 0.9], [-0.45, 0.25, 0.55, 0.2], [-0.1, 0.9, 0.2, 0.15]].forEach((w, i) => {
      poses['walk' + i] = { legF: [w[0], w[1]], legB: [w[2], w[3]], pull: 0, flap: i % 2 };
    });
    FRAMES.siegearcher = Object.fromEntries(Object.entries(poses).map(([n, o]) => [n, (G) => archer(G, { ...o, parts: PARTS.siegearcher })]));
  }

  /* =========================================================
     Zerbrochene Reiche (v0.7.7): Frostpass und Knochenwüste.
     Gipfelharpyie (Flügel hinter dem Körper, flap = Flügelschlag), Frostwächter, Eisschamane, Frostoger,
     Eiswicht (Gefolge Hrimgars); Sandkriecher (Skorpionschwanz), Sonnenlegionär, Staubbeschwörer, Knochenkoloss.
     ========================================================= */

  /* --- Gipfelharpyie: gefiederter Leib, wildes Haar, Krallen; zwei Flügel schlagen hinter ihr --- */
  PARTS.harpy = {
    body: { ax: 4, ay: 7, rows: [
      '....kkkkk.......',
      '..kkGGGGGkk.....',
      '.kGgGgGgGGGk....',
      'kgGgSgSgGGGGk...',
      'kdgSSSSSgGGGk...',
      'kddgSSSSggGk....',
      '.kDddgdgdggk....',
      '..kcCcCcCck.....',
      '...kkkkkkk......',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '.kkkk....',
      'kHHHHkk..',
      'kHhSSSSk.',
      'kHSSeSSk.',
      'kHhSSSYYk',
      'kHHSSSkk.',
      '.kHhkk...',
      '..kk.....',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '.kkkk....',
      'kHHHHkk..',
      'kHhSSSSk.',
      'kHSSESSk.',
      'kHhSSSYYk',
      'kHHSRRRk.',
      '.kHhkk...',
      '..kk.....',
    ] },
  };
  const HARPY_S = {
    body: PARTS.harpy.body, headClosed: PARTS.harpy.headClosed, headOpen: PARTS.harpy.headOpen,
    l1: 4, l2: 5, legR: [1.5, 1.1], arm: 1.5, claws: true,
    behind: (G, c) => {   // Flügel: vier gefächerte Schwungfedern, Deckfedern am Ansatz; flap hebt bzw. senkt die Spitzen
      const f = c.o.flap || 0, r = add(c.sh, [-3, 1]);
      const fan = [[-20, -18 - f * 10], [-25, -10 - f * 7], [-25, -1 - f * 4], [-18, 7 - f]];
      for (let i = 0; i < fan.length - 1; i++) {
        const a = add(r, fan[i]), b = add(r, fan[i + 1]);
        const m = [Math.round((a[0] + b[0]) / 2 + 3), Math.round((a[1] + b[1]) / 2)];   // Kerbe zwischen den Federspitzen
        tri(G, r, a, m, i % 2 ? 'F' : 'f');
        tri(G, r, m, b, i % 2 ? 'f' : 'F');
      }
      tri(G, r, add(r, [-12, -10 - f * 6]), add(r, [-11, 5]), 'F');
      chain(G, [[r, add(r, [-12, -10 - f * 6]), 0.9, ['W', 'w', 'w']]], false);
    },
  };

  /* --- Eiswicht: kleiner Eisgeist mit Zackenrücken (Gefolge Hrimgars) --- */
  PARTS.icewight = {
    body: { ax: 4, ay: 6, rows: [
      '...k.k.k....',
      '..kGkGkGkk..',
      '.kGgGgGgGGk.',
      'kgggWgggGGk.',
      'kddgggggggk.',
      '.kDdddddgk..',
      '..kkkkkkk...',
    ] },
    headClosed: { ax: 1, ay: 4, rows: [
      'k.k....',
      'kGkk...',
      'kgGGGk.',
      'kgeGGWk',
      'kdgGGk.',
      '.kkkk..',
    ] },
    headOpen: { ax: 1, ay: 4, rows: [
      'k.k....',
      'kGkk...',
      'kgGGGk.',
      'kgEGGWk',
      'kdRRRk.',
      '.kkkk..',
    ] },
  };
  const ICEWIGHT = {
    body: PARTS.icewight.body, headClosed: PARTS.icewight.headClosed, headOpen: PARTS.icewight.headOpen,
    l1: 3, l2: 4, legR: [1.2, 1.0], arm: 1.3, claws: true,
  };

  /* --- Frostwächter: Fellhelm, Bart, Axt, runder Schild mit Eiskruste --- */
  PARTS.frostwarden = {
    head: { ax: 6, ay: 11, rows: [
      '..kkkkkk......',
      '.kMMMMMmk.....',
      'kMMmmmmmmk....',
      'kFfFfFfFfFk...',
      '.kYYYYYYyk....',
      '.kYkeYYYYyk...',
      '.kYYYYYYYYk...',
      '.kWWYyyyWWk...',
      '..kWWWWWWk....',
      '...kWwWwk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  const FROSTWARDEN = { head: PARTS.frostwarden.head, weapon: (G, sh, wa) => axeOn(G, sh, wa, false) };
  PARTS.shieldpass = shieldParts(rowsFrom(14, 20, (r, c) => {
    const dx = c - 6.5, dy = (r - 9.5) * 0.72, d = Math.hypot(dx, dy);
    if (d > 7.3) return '.';
    if (d > 6.4) return 'k';
    if (d > 5.4) return dx + dy > 2 ? 'S' : 's';
    if (d < 1.6) return dx + dy < 0 ? 'S' : 's';
    if ((r + c * 2) % 7 === 0 || (r < 6 && (c + r) % 3 === 0)) return 'I';   // Eiskruste
    return c >= 9 ? 'M' : c % 3 === 1 ? 'z' : 'm';
  }));

  /* --- Eisschamane: Kapuze mit Eiszacken, fahles Gesicht, Stab mit Eiskugel --- */
  PARTS.rimeshaman = {
    head: { ax: 6, ay: 11, rows: [
      '.k..k..k......',
      'kIkkIkkIk.....',
      'kRIRRIRRIk....',
      'kRrrrrrrrk....',
      'kRrHHHHHrrk...',
      'kRrHkeHHHrk...',
      'kRrHHHHHHHk...',
      'kRrHhHHHkk....',
      'kRrrHhhhk.....',
      '.kRrrrrrrk....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Frostoger: weiße Mähne, Hauer, Eiszapfenbart, Eiszacken aus dem Buckel, Keule mit Eisdornen --- */
  PARTS.frostogre = {
    head: { ax: 5, ay: 13, rows: [
      '..kkWkkWkk....',
      '.kWWwWWwWWk...',
      'kWwwSSSSSSWk..',
      'kWwsssSSSSSSk.',
      'kwtskkksSkkkk.',
      'kwtskeeksSkeek',
      'kwtsssssSSSSk.',
      'kwttsssSSSSSk.',
      'kWtsWkkkkkWsk.',
      'kWWsWkkkkkWk..',
      '.kWWwWwWwWk...',
      '..kWkwkWkwk...',
      '...kVk.kVk....',
      '....k...k.....',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  const FROSTOGRE = {
    parts: PARTS.frostogre, bootShade: { s: 't', t: 'T' }, strap: ['I', 'i', 'j'], studs: 'W',
    weapon: (G, h, a, C) => club(G, h, a, C, (P) => {
      clubSpikes(G, P, [[16, 2.6, 2.5], [20, -3.2, 3], [24, 3.4, 3], [27, -3, 2.5]], 'V');
      [[12, 1], [18, -1], [23, 1]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'n'));
      [[21, 2], [25, -1], [26, 2]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'V'));
    }),
    behind: (G, C) => {     // Eiszacken brechen aus dem Buckel
      for (const [dx, len, tilt] of [[-11, 4, -2], [-7, 7, -2], [-3, 6, -1], [1, 4, 0]]) {
        const [x, y] = onHump(C, C.lean + dx, 2);
        spike(G, [x - 1.6, y], [x + 1.6, y], [x + tilt, y - len - 2], 'V', 'w');
      }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (let i = 0; i < 5; i++) bodyLine(C, [L + 2 + i * 2, T0 + 1], [L + 1 + i * 2, T0 + 4 + (i % 2) * 2], i % 2 ? 'w' : 'W');   // Brustmähne
      for (let x = Math.round(L - 12); x <= Math.round(L + 13); x++) C.dot(x, C.rimY(x) + 1, (x + 40) % 3 ? 'W' : 'w');      // Reif auf den Schultern
      for (const [dx, dy] of [[-7, 9], [-4, 16], [8, 18], [-9, 14]]) { C.dot(L + dx, T0 + dy, 'w'); C.dot(L + dx + 1, T0 + dy, 'W'); }
    },
    fist: (G, h) => knuckles(G, h, 'W'),
  };

  /* --- Sandkriecher: Skorpionwesen, Scheren vorn, Stachelschwanz über dem Rücken --- */
  PARTS.dunestalker = {
    body: { ax: 8, ay: 7, rows: [
      '....kkkkkkkk......',
      '..kkGGGGGGGGkk....',
      '.kGGgGkGGkgGGGk...',
      'kgGgggGGGggGkGGk..',
      'kdgggkggggkggGGk..',
      'kddgggggggggggGk..',
      '.kDddddgdgdddgk...',
      '..kcCcCcCcCcCk....',
      '...kkkkkkkkkk.....',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '.......',
      '.kkkk..',
      'kGGGGk.',
      'kgeGeGk',
      'kdgggWk',
      '.kkkkk.',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '.......',
      '.kkkk..',
      'kGGGGk.',
      'kgEGEGk',
      'kdRRRWk',
      '.kkWkk.',
    ] },
  };
  const DUNESTALKER = {
    body: PARTS.dunestalker.body, headClosed: PARTS.dunestalker.headClosed, headOpen: PARTS.dunestalker.headOpen,
    l1: 4, l2: 4, legR: [1.3, 1.0], arm: 1.8, claws: false,
    behind: (G, c) => {
      for (const dx of [-6, -2]) chain(G, [[add(c.hip, [dx, -1]), add(c.hip, [dx - 3, 3]), 0.9, CRd], [add(c.hip, [dx - 3, 3]), add(c.hip, [dx - 4, 9]), 0.7, CRd]]);
      const f = c.o.flap || 0;   // Schwanz: hoch über den Rücken, die Spitze zuckt beim Ausholen nach vorn
      tail(G, c.hip, [[-8, -2], [-14, -8], [-14, -16 - f], [-8, -22 - f * 2], [-1, -21 - f * 3]], 2.2, ['G', 'g', 'd'],
        (p) => chain(G, [[p, add(p, [4, 3]), 1.0, ['W', 'w', 'w']]]));
    },
    front: (G, c) => { pincer(G, c.elB, c.haB, false); pincer(G, c.elF, c.haF, true); },
  };

  /* --- Sonnenlegionär: Bronzehelm mit Sonnenkamm, Sichelschwert, polierter Rundschild --- */
  PARTS.sunlegion = {
    head: { ax: 6, ay: 11, rows: [
      '...kOkOk......',
      '..kOOOOOk.....',
      '.kMMMMMMMk....',
      'kMMmmmmmmMk...',
      'kMmkkkkkkMk...',
      'kMmkekYYYMk...',
      'kMmkYYYYYmk...',
      'kMmMYyyyMk....',
      '.kmMmmmmMk....',
      '..kmMMMmk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  const SUNLEGION = { head: PARTS.sunlegion.head, weapon: cutlass };
  PARTS.shielddesert = shieldParts(rowsFrom(14, 20, (r, c) => {
    const dx = c - 6.5, dy = (r - 9.5) * 0.72, d = Math.hypot(dx, dy);
    if (d > 7.3) return '.';
    if (d > 6.4) return 'k';
    if (d > 5.6) return 'y';
    if (d < 2) return 'O';                                       // Sonnenscheibe
    const a = Math.atan2(dy, dx);
    if (d < 4.6 && Math.abs(Math.sin(a * 4)) < 0.3) return 'O';  // Strahlen
    return dx + dy < -1.5 ? 'B' : dx + dy < 2 ? 'Y' : 'y';       // polierter Glanz oben links
  }));

  /* --- Staubbeschwörer: Turban mit Schleier, Stab mit Sandkugel --- */
  PARTS.dustcaller = {
    head: { ax: 6, ay: 11, rows: [
      '...kkkkk......',
      '..kNNNnNk.....',
      '.kNnNNNnNk....',
      'kNNNnNNNnk....',
      'kNnkYYYYYk....',
      'kNnYkeYYYkk...',
      'kNnRRRRRRRRk..',
      'kNnRrrrrrrk...',
      '.kNRrrrrrk....',
      '..kRrrrrk.....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Knochenkoloss: Riesenskelett – gehörnter Schädel mit Kiefer, Brustkorb mit Brustbein, Wirbeldornen, Oberschenkelknochen als Keule --- */
  PARTS.bonecolossus = {
    head: { ax: 5, ay: 13, rows: [
      'kk..........kk',
      'kWk........kWk',
      '.kWk......kWk.',
      '..kWkkkkkkWk..',
      '..kSSSSSSSSSk.',
      '.kSssSSSSSSSk.',
      '.ksskkkSSkkkk.',
      '.ksskeekSkeek.',
      '.ksskkksSkkkk.',
      '.ktsssSkSSSsk.',
      '.ktsskkkkkksk.',
      '..ktkWkWkWkk..',
      '..kTWkWkWkWk..',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  const BONECOLOSSUS = {
    parts: PARTS.bonecolossus, bootShade: { s: 't', t: 'T' }, strap: false,
    weapon: (G, h, a, C) => club(G, h, a, C, (P) => {      // Oberschenkelknochen: zwei Gelenkknorren am Ende
      blob(G, ...P(26.5, 2.2), 2.3, 2.3, ['M', 'm', 'n']);
      blob(G, ...P(26.5, -2.2), 2.3, 2.3, ['M', 'm', 'n']);
      [[12, 1], [18, -1], [21, 2], [9, -1]].forEach(([d, w]) => G.set(...rnd(P(d, w)), 'n'));
    }),
    behind: (G, C) => {     // Wirbeldornen auf dem Buckel
      for (const [dx, len] of [[-11, 3], [-8, 4], [-5, 5], [-2, 4], [1, 3]]) {
        const [x, y] = onHump(C, C.lean + dx, 2);
        spike(G, [x - 1.2, y], [x + 1.2, y], [x - 1.5, y - len - 1], 'W', 'w');
      }
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (const key of C.mask) {
        const [x, y] = key.split(',').map(Number), dy = y - T0;
        if (dy < 4) continue;
        const dark = x < L - 5;
        if (dy > 18) {     // Bauchhöhle hinter den Rippen, die Wirbelsäule läuft hindurch
          const spine = x === L + 1 || x === L + 2;
          G.set(x, y, spine ? ((y % 2) ? (x === L + 2 ? 'S' : 's') : 'k') : (x < L - 6 || x > L + 9) ? 't' : 'T');
          continue;
        }
        if (x === L + 6 || x === L + 7) { G.set(x, y, x === L + 7 ? 'W' : 'S'); continue; }   // Brustbein
        const curve = ((x - (L + 6)) / 9) ** 2 * 3;      // Rippen biegen sich zu den Flanken nach unten
        const ph = (dy - 4 - curve) / 3.3, f = ph - Math.floor(ph);
        if (ph < 0) continue;
        G.set(x, y, f < 0.22 ? (dark ? 's' : 'W') : f < 0.55 ? (dark ? 't' : 's') : f < 0.8 ? 'T' : 'k');
      }
    },
    fist: (G, h) => knuckles(G, h),
  };

  Object.assign(PAL, {
    harpy: {
      k: '#0a0a0e', G: '#7a8494', g: '#545c6a', d: '#363c48', D: '#20242c', S: '#c8b0a0', c: '#2a2e36', C: '#4a505c',
      H: '#2a2230', h: '#1a141e', Y: '#d8a83a', R: '#6a1a1a', W: '#c8d0dc', w: '#8a94a4', F: '#6a7484', f: '#444c5a',
      e: '#ffd040', E: '#ffffff',
    },
    icewight: {
      k: '#081018', G: '#c8ecff', g: '#8ac8f0', d: '#4a8ac0', D: '#2a5a8a', W: '#ffffff', w: '#a8dcff', R: '#1a3a5a',
      e: '#ffffff', E: '#ffffff',
    },
    frostwarden: {
      k: '#080a0e', R: '#3a4a5a', r: '#26323e', q: '#141a22', B: '#6a5a44', b: '#3e3424',
      M: '#8a929c', m: '#5a626c', F: '#d8d0c0', f: '#a89a88', Y: '#c8a088', y: '#9a7458', W: '#e8ecf0', w: '#b8c0c8',
      L: '#6a4a2a', l: '#3e2a18', S: '#8a929c', s: '#4a525c', z: '#3a2818', I: '#c8ecff', e: '#7ad0ff', E: '#ffffff',
    },
    rimeshaman: {
      k: '#080a10', R: '#4a5a7a', r: '#2e3a52', q: '#18202e', B: '#a8dcff', b: '#5a8ab0',
      H: '#c8d4e0', h: '#8a9aaa', I: '#e8f8ff', y: '#c8d8e8', O: '#e8f8ff', o: '#7ac0f0', e: '#7ad0ff', E: '#ffffff',
    },
    frostogre: {
      k: '#06080c', S: '#8aa0c0', s: '#647a9a', t: '#445a76', T: '#28384e', W: '#e8f0f8', w: '#b0c0d0',
      I: '#5a4a3a', i: '#3a2e22', j: '#221a12', L: '#6a5a4a', l: '#3e3426', F: '#3a3a42', f: '#22222a',
      M: '#c8ecff', m: '#7ab0d8', n: '#3a6a98', V: '#ffffff', e: '#7ad0ff', E: '#ffffff',
    },
    dunestalker: {
      k: '#0e0a06', G: '#c8a070', g: '#9a7448', d: '#6a4a28', D: '#3e2a14',
      c: '#d8c098', C: '#f0dcb8', W: '#f0e0c0', w: '#b89a70', R: '#5a1a10', e: '#ff4a2a', E: '#ffffff',
    },
    sunlegion: {
      k: '#0e0806', R: '#8a5a2a', r: '#5a3a1a', q: '#2e1c0c', B: '#d8c8a0', b: '#9a8a60',
      M: '#d8a040', m: '#9a6a20', O: '#ffe070', Y: '#c8906a', y: '#9a6a48', X: '#e8c070', x: '#9a7a3a',
      S: '#ffe070', s: '#c89a30', z: '#5a3a14', e: '#ffb04a', E: '#ffffff',
    },
    dustcaller: {
      k: '#0e0a06', R: '#7a5a3a', r: '#523c26', q: '#2e2214', B: '#c8a070', b: '#8a6a40',
      N: '#d8c8a8', n: '#a8987a', Y: '#a87a58', H: '#a87a58', h: '#7a5a3a', y: '#6a4a2a', O: '#e0c090', o: '#a88050',
      e: '#ffb04a', E: '#ffffff',
    },
    bonecolossus: {
      k: '#0e0a08', S: '#e0d4bc', s: '#b0a48c', t: '#7a6e5c', T: '#4a4034', W: '#f0e8d8', w: '#c8bca4',
      I: '#5a4a3a', i: '#3a2e22', j: '#221a12', L: '#8a7a60', l: '#5a4e3c', F: '#4a4034', f: '#2a2420',
      M: '#e0d4bc', m: '#a89a80', n: '#6a5e4c', V: '#4a4034', e: '#ff6a2a', E: '#ffd0a0',
    },
  });
  PAL.shieldpass = PAL.frostwarden;
  PAL.shielddesert = PAL.sunlegion;

  const EL_FROSTWARD = { R: '#5a4a2a', r: '#3e3018', q: '#20180a', M: '#ffe080', m: '#c09a48', F: '#fff0c0', e: '#ffd040', S: '#e8c060', s: '#a08030' };
  const EL_SUNLEG = { R: '#8a2a2a', r: '#5a1a1a', q: '#2e0a0a', M: '#fff0a0', m: '#e0b040', O: '#ffffff', e: '#ff5a2a' };
  const EL_FOGRE = { S: '#c0b088', s: '#9a8a60', t: '#6a5a38', W: '#ffe080', M: '#ffe080', m: '#c09a48', e: '#ffd040' };
  const EL_BONEC = { S: '#ffe6a8', s: '#d8b070', t: '#9a6a3a', T: '#5a3a1e', W: '#fff0c0', e: '#ffd040' };
  Object.assign(VARIANTS, {
    harpy: { elite: { G: '#c8a060', g: '#8a6a30', d: '#5a4218', F: '#c8a060', f: '#8a6a30', W: '#ffe6a0', H: '#5a3a10', e: '#ff5a2a' } },
    icewight: { elite: { G: '#ffe6a0', g: '#e0b050', d: '#a07a20', e: '#ff5a2a' } },
    frostwarden: { elite: EL_FROSTWARD }, shieldpass: { elite: EL_FROSTWARD },
    rimeshaman: { elite: { R: '#5a4a2a', r: '#3e3018', q: '#20180a', I: '#ffe080', O: '#ffd060', o: '#c07a1a', e: '#ffd040' } },
    frostogre: { elite: EL_FOGRE, rage: RAGE, eliteRage: { ...EL_FOGRE, ...RAGE } },
    dunestalker: { elite: { G: '#e8c060', g: '#b08a30', d: '#7a5a14', D: '#4a3408', e: '#ff2a2a', W: '#fff0b0' } },
    sunlegion: { elite: EL_SUNLEG }, shielddesert: { elite: EL_SUNLEG },
    dustcaller: { elite: { R: '#5a2a3a', r: '#3a1a24', q: '#200a10', N: '#ffe080', n: '#c09a48', O: '#ffd060', o: '#c07a1a', e: '#ff5a2a' } },
    bonecolossus: { elite: EL_BONEC, rage: RAGE, eliteRage: { ...EL_BONEC, ...RAGE } },
  });
  Object.assign(FRAMES, {
    harpy: crawlerFrames(HARPY_S),
    icewight: crawlerFrames(ICEWIGHT),
    frostwarden: guardFrames(FROSTWARDEN),
    shieldpass: shieldFrames(PARTS.shieldpass),
    rimeshaman: casterFrames({ head: PARTS.rimeshaman.head, staff: true }),
    frostogre: heavyFrames(FROSTOGRE),
    dunestalker: crawlerFrames(DUNESTALKER),
    sunlegion: guardFrames(SUNLEGION),
    shielddesert: shieldFrames(PARTS.shielddesert),
    dustcaller: casterFrames({ head: PARTS.dustcaller.head, staff: true }),
    bonecolossus: heavyFrames(BONECOLOSSUS),
  });

  /* =========================================================
     Zerbrochene Reiche (v0.7.8): Drachenhort und Sternenturm.
     Drakling (Schwingen und Schwanz), Schuppenritter, Wyrmpriesterin, Hortgolem;
     Leerenpirscher (schattenhafte Bestie), Runenwächter, Sternenseher, Leerenkoloss.
     ========================================================= */

  /* --- Drakling: kleiner Drache mit Hörnern, Schwingen und Schwanz --- */
  PARTS.drakeling = {
    body: { ax: 4, ay: 7, rows: [
      '....kkkkk.......',
      '..kkGkGkGkk.....',
      '.kGgGgGgGGGk....',
      'kgGgSgSgGGGGk...',
      'kdgSSSSSgGGGk...',
      'kddgSSSSggGk....',
      '.kDddgdgdggk....',
      '..kcCcCcCck.....',
      '...kkkkkkk......',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '.k..k.....',
      'kYk.kYk...',
      'kGGGGGkk..',
      'kGgGeGGGk.',
      'kdgGGGGWWk',
      'kDdgggkkk.',
      '.kkkkk....',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '.k..k.....',
      'kYk.kYk...',
      'kGGGGGkk..',
      'kGgGEGGGWk',
      'kdgGGkkRRk',
      'kDdggWRRk.',
      '.kkkkkkk..',
    ] },
  };
  const DRAKELING = {
    body: PARTS.drakeling.body, headClosed: PARTS.drakeling.headClosed, headOpen: PARTS.drakeling.headOpen,
    l1: 4, l2: 4, legR: [1.6, 1.2], arm: 1.5, claws: true,
    behind: (G, c) => {
      const f = c.o.flap || 0, r = add(c.sh, [-4, 0]);
      // Schwingen: lederne Haut zwischen drei Fingerknochen
      const fan = [[-16, -16 - f * 8], [-21, -8 - f * 5], [-18, 0 - f * 2]];
      for (let i = 0; i < fan.length - 1; i++) tri(G, r, add(r, fan[i]), add(r, fan[i + 1]), i % 2 ? 'F' : 'f');
      for (const p of fan) chain(G, [[r, add(r, p), 0.6, ['Y', 'Y', 'y']]], false);
      // Schwanz mit Hornspitze
      tail(G, c.hip, [[-8, 0], [-14, -2], [-19, -6], [-23, -12]], 2.0, ['G', 'g', 'd'], (p) => tri(G, add(p, [-2, 2]), add(p, [2, -1]), add(p, [-1, -6]), 'Y'));
    },
  };

  /* --- Schuppenritter: Helm mit Drachenkamm, Goldbesatz, Axt; Schild aus Drachenschuppen --- */
  PARTS.scaleguard = {
    head: { ax: 6, ay: 11, rows: [
      '...kYk........',
      '..kYYYk.......',
      '.kMMYMMk......',
      'kMMmmmmMk.....',
      'kMmkkkkkMk....',
      'kMmkeYYYMk....',
      'kMmkYYYYmk....',
      'kMmMYyyMk.....',
      '.kmMmmmMk.....',
      '..kmYYmk......',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  const SCALEGUARD = { head: PARTS.scaleguard.head, weapon: (G, sh, wa) => axeOn(G, sh, wa, false) };
  PARTS.shieldlair = shieldParts(rowsFrom(14, 20, (r, c) => {
    const half = r < 13 ? 6.6 : 6.6 - (r - 12) * 0.85, dx = c - 6.5;   // Drachenform: oben breit, unten spitz
    if (Math.abs(dx) > half + 0.6 || r > 19) return '.';
    if (Math.abs(dx) > half - 0.4 || r === 0) return 'k';
    if (Math.abs(dx) < 1 && r > 2 && r < 16) return 'Y';                         // goldener Mittelgrat
    return (r + (c % 2) * 2) % 4 === 0 ? 'k' : dx > 0 ? (r % 4 < 2 ? 'S' : 's') : (r % 4 < 2 ? 's' : 'z');   // Schuppenreihen
  }));

  /* --- Wyrmpriesterin: Kapuze mit Hornkrone, Schleier aus Goldketten, Stab mit Drachenfeuer --- */
  PARTS.wyrmspeaker = {
    head: { ax: 6, ay: 11, rows: [
      'k.....k.......',
      'kWk..kWk......',
      '.kRRRRRk......',
      'kRrrrrrrk.....',
      'kRrHHHHHrk....',
      'kRrHkeHHHk....',
      'kRrHHHHHHk....',
      'kRrBbBbBk.....',
      'kRrrBhhhk.....',
      '.kRrrrrrrk....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Hortgolem: Zackenkrone, Edelsteinaugen, Münzkruste und Edelsteine im Leib, Risse mit Goldadern, Goldbarren als Keule --- */
  PARTS.hoardgolem = {
    head: { ax: 5, ay: 13, rows: [
      '..k..k..k..k..',
      '.kWkkWkkWkkWk.',
      '.kWWWWWWWWWWk.',
      'kTsSVsSSVSSVSk',
      'kTssssSSSSSSSk',
      'kTsskkkSSkkkSk',
      'kTskVeekSkVeek',
      'kTssskkSSkkkSk',
      'kTsWssSSSSWSSk',
      'kTtsWkkkkkkSk.',
      'kTtskTTTTTksk.',
      '.kTtskkkkksk..',
      '..kTtttssssk..',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  // Münze (2×2) und Edelstein (mit Kontur) im Rumpf
  function coin(C, x, y) { C.dot(x, y, 'W'); C.dot(x + 1, y, 'w'); C.dot(x, y + 1, 'w'); C.dot(x + 1, y + 1, 't'); }
  function gem(C, x, y) { for (const [dx, dy] of [[0, -1], [-1, 0], [2, 0], [1, -1], [0, 2], [1, 2], [-1, 1], [2, 1]]) C.dot(x + dx, y + dy, 'k'); C.dot(x, y, 'W'); C.dot(x + 1, y, 'V'); C.dot(x, y + 1, 'V'); C.dot(x + 1, y + 1, 'V'); }
  const HOARDGOLEM = {
    parts: PARTS.hoardgolem, bootShade: { s: 't', t: 'T' }, strap: false,
    weapon: (G, h, a, C) => club(G, h, a, C, (P) => {      // Goldbarren mit eingelassenen Steinen
      for (const d of [11, 17, 23]) for (const w of [-2, -1, 0, 1, 2]) G.set(...rnd(P(d, w)), 'n');
      for (const [d, w] of [[20, 1], [25.5, -1]]) { G.set(...rnd(P(d, w)), 'V'); G.set(...rnd(P(d + 1, w)), 'k'); }
      G.set(...rnd(P(14, -1)), 'W'); G.set(...rnd(P(26, 2)), 'W');
    }),
    behind: (G, C) => {     // Münzhaufen und ein Kelch, im Buckel festgebacken
      for (const [dx, r] of [[-9, 2.4], [-5, 1.9], [-12, 1.6]]) { const [x, y] = onHump(C, C.lean + dx, 1); blob(G, x, y - r * 0.4, r, r * 0.8, ['W', 'S', 's']); }
      const [cx, cy] = onHump(C, C.lean - 3, 1);
      chain(G, [[[cx, cy], [cx, cy - 3], 0.7, ['W', 'S', 's']]]);
      blob(G, cx, cy - 5, 2.2, 1.6, ['W', 'S', 's']); G.set(cx, cy - 6, 'k'); G.set(cx + 1, cy - 6, 'k');
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (const pts of [[[L - 8, T0 + 3], [L - 5, T0 + 8], [L - 7, T0 + 12], [L - 3, T0 + 17]], [[L + 10, T0 + 15], [L + 7, T0 + 19], [L + 8, T0 + 22]]]) {
        bodyPath(C, pts, 'T');
        for (let i = 1; i < pts.length; i++) C.dot((pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2, 'W');     // Goldader im Riss
      }
      for (const [dx, dy] of [[-4, 4], [1, 9], [-9, 15], [5, 20], [-2, 20], [9, 9], [-6, 21]]) coin(C, L + dx, T0 + dy);
      gem(C, L + 6, T0 + 15);
    },
    fist: (G, h) => knuckles(G, h),
  };

  /* --- Leerenpirscher: schattenhafte Bestie aus Sternenstaub, dürre Läufe, glühende Augen --- */
  PARTS.voidstalker = {
    body: { ax: 4, ay: 7, rows: [
      '..k.k.k.k.......',
      '.kGkGkGkGkk.....',
      'kGgGgSgGgGGk....',
      'kgggggggSgGGk...',
      'kdggSgggggGGk...',
      'kddgggggggGk....',
      '.kDddSdddggk....',
      '..kDDDDDDk......',
      '...kkkkkkk......',
    ] },
    headClosed: { ax: 1, ay: 5, rows: [
      '..k......',
      '.kGk.....',
      'kGGGGkk..',
      'kgeGeGGk.',
      'kdgggGWk.',
      '.kDdkkk..',
      '..kk.....',
    ] },
    headOpen: { ax: 1, ay: 5, rows: [
      '..k......',
      '.kGk.....',
      'kGGGGkk..',
      'kgEGEGGk.',
      'kdgkRRRk.',
      '.kDdWkWk.',
      '..kkkk...',
    ] },
  };
  const VOIDSTALKER = {
    body: PARTS.voidstalker.body, headClosed: PARTS.voidstalker.headClosed, headOpen: PARTS.voidstalker.headOpen,
    l1: 5, l2: 6, legR: [1.3, 1.0], arm: 1.4, claws: true,
    behind: (G, c) => {
      const f = c.o.flap || 0;   // dürrer Schwanz mit leuchtender Spitze
      tail(G, c.hip, [[-8, 0], [-15, -1], [-21, -5 - f], [-25, -11 - f * 2]], 1.4, ['g', 'd', 'D'], (p) => blob(G, p[0], p[1], 1.6, 1.6, ['E', 'S', 'S']));
    },
  };

  /* --- Runenwächter: Steinhelm mit leuchtender Rune, Hellebarde; runder Runenschild --- */
  PARTS.runesentinel = {
    head: { ax: 6, ay: 11, rows: [
      '..kkkkkk......',
      '.kMMMMMMk.....',
      'kMMmPmmmMk....',
      'kMmmPPmmMk....',
      'kMmkkkkkMk....',
      'kMmkekYYMk....',
      'kMmkYYYYmk....',
      'kMmMYyyMk.....',
      '.kmMmmmMk.....',
      '..kmmmmk......',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };
  const RUNESENTINEL = { head: PARTS.runesentinel.head, weapon: (G, sh, wa) => axeOn(G, sh, wa, true) };
  PARTS.shieldspire = shieldParts(rowsFrom(14, 20, (r, c) => {
    const dx = c - 6.5, dy = (r - 9.5) * 0.72, d = Math.hypot(dx, dy);
    if (d > 7.3) return '.';
    if (d > 6.4) return 'k';
    if (d > 5.5) return dx + dy > 1 ? 'S' : 's';
    if (Math.abs(d - 3.6) < 0.55) return 'P';                                    // Runenkreis
    if (d < 1.2 || (d < 3 && Math.abs(dx) < 0.6)) return 'P';                    // Runenzeichen
    return dx + dy < 0 ? 'M' : c % 3 === 1 ? 'z' : 'm';
  }));

  /* --- Sternenseher: Kapuze mit Sternenkrone, verhülltes Gesicht, Stab mit Sternkugel --- */
  PARTS.starseer = {
    head: { ax: 6, ay: 11, rows: [
      '.k...k...k....',
      'kOk.kOk.kOk...',
      '.kRRRRRRRk....',
      'kRrrrrrrrk....',
      'kRrkkkkkrrk...',
      'kRrkOkOkkrk...',
      'kRrkkkkkkkk...',
      'kRrrkkkkk.....',
      'kRrrrHhhk.....',
      '.kRrrrrrrk....',
      '.kRrrrrrrrrrk.',
      'kRRrrrrrrrrrrk',
    ] },
  };

  /* --- Leerenkoloss: gehörnter Helm mit Sehschlitz, Panzerplatten voller Sterne, Sternbilder, glühender Runenkern, zerrissener Sternenumhang --- */
  PARTS.voidcolossus = {
    head: { ax: 5, ay: 13, rows: [
      'k...........k.',
      'kWk........kWk',
      '.kWk......kWk.',
      '..kWkkkkkkWk..',
      '..kSSSSSSSSSk.',
      '.kSsSSVSSSSSk.',
      '.ksskkkkkkkkkk',
      '.ksskEeeeeeEEk',
      '.ksskkkkkkkkkk',
      '.ktssSSVSSSSk.',
      '.ktsssSSSSSsk.',
      '..ktsTTTTTsk..',
      '..kTsssssssk..',
      '...kkkkkkkk...',
    ] },
    belt: PARTS.brute.belt,
    boot: PARTS.troll.boot,
    pauldron: null,
  };
  const VOIDCOLOSSUS = {
    parts: PARTS.voidcolossus, bootShade: { s: 't', t: 'T' }, strap: false,
    weapon: (G, h, a, C) => club(G, h, a, C, (P) => {      // Kristallkeule mit Facetten und Sternfunken
      for (const [d, w] of [[13, 1], [18, -1], [22, 2], [26, -1]]) G.set(...rnd(P(d, w)), 'n');
      for (const [d, w] of [[15, -1], [20, 1], [24, -2], [27, 1]]) G.set(...rnd(P(d, w)), 'V');
    }),
    behind: (G, C) => {     // zerrissener Umhang mit Sternen
      const L = C.lean, hy = C.hipY + 1;
      polyFill(G, [[L - 8, hy - 22], [L - 14, hy - 20], [L - 20, hy + 6], [L - 17, hy + 3], [L - 15, hy + 9], [L - 12, hy + 5], [L - 9, hy + 10], [L - 6, hy - 4]], ['L', 'l', 'l']);
      for (const [dx, dy] of [[-14, -10], [-16, 0], [-11, -16], [-13, 5], [-17, -5]]) G.set(L + dx, hy + dy, 'V');
      for (const [dx, dy] of [[-12, -6], [-15, 2]]) G.set(L + dx, hy + dy, 'w');
    },
    body: (G, C) => {
      const L = C.lean, T0 = C.top;
      for (const sy of [8, 16]) for (let x = Math.round(L - 13); x <= Math.round(L + 16); x++) {    // Plattenfugen
        const y = T0 + sy + Math.round(((x - L - 4) / 10) ** 2 * 2);
        C.dot(x, y, 'k'); C.dot(x, y + 1, 'S');
      }
      const stars = [[-6, 4], [2, 6], [-3, 12], [9, 11], [-7, 19], [5, 20], [12, 18], [-9, 11]];
      bodyPath(C, [[L - 6, T0 + 4], [L - 3, T0 + 12], [L - 9, T0 + 11]], 'w');       // Sternbild
      bodyPath(C, [[L + 5, T0 + 20], [L + 12, T0 + 18]], 'w');
      for (const [dx, dy] of stars) C.dot(L + dx, T0 + dy, 'V');
      const cx = L + 5, cy = T0 + 12, g = C.o.alert ? 'E' : 'e';      // Runenkern: Raute, beim Ausholen grell
      for (const [dx, dy] of [[0, -2], [-1, -1], [1, -1], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, 2]]) C.dot(cx + dx, cy + dy, g);
      C.dot(cx, cy, 'E'); for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) C.dot(cx + dx, cy + dy, 'k');
    },
    fist: (G, h) => knuckles(G, h),
  };

  Object.assign(PAL, {
    drakeling: {
      k: '#0e0606', G: '#a8301a', g: '#7a1e10', d: '#4e1208', D: '#2a0804', S: '#e0b070', c: '#3a1a10', C: '#5a2a1a',
      Y: '#e8d8a8', y: '#a8946a', R: '#5a0a04', W: '#f4ecd8', w: '#b8ac90', F: '#8a2a1a', f: '#5a1a10',
      e: '#ffd040', E: '#ffffff',
    },
    scaleguard: {
      k: '#0e0806', R: '#6a1a14', r: '#46100c', q: '#260806', B: '#d8a040', b: '#8a5a1a',
      M: '#8a3a24', m: '#5a2214', Y: '#ffd34a', y: '#a87a28', W: '#e8ecf0', w: '#b8c0c8',
      L: '#6a4a2a', l: '#3e2a18', S: '#c84a2a', s: '#8a2a18', z: '#4a1a10', e: '#ffb040', E: '#ffffff',
    },
    wyrmspeaker: {
      k: '#0e0608', R: '#5a1a2a', r: '#3a0e1a', q: '#1e060c', B: '#ffd34a', b: '#a87a28', W: '#e8d8b0',
      H: '#d8b0a0', h: '#a07a6a', y: '#8a6a3a', O: '#ffb030', o: '#e0501a', e: '#ffcc40', E: '#ffffff',
    },
    hoardgolem: {
      k: '#0e0a04', S: '#d8a840', s: '#a87a28', t: '#7a5418', T: '#4a3010', W: '#fff0a0', w: '#e0c070',
      I: '#5a4a3a', i: '#3a2e22', j: '#221a12', L: '#6a5a4a', l: '#3e3426', F: '#5a4a3a', f: '#3a2e22',
      M: '#ffe080', m: '#c89a3a', n: '#7a5418', V: '#3ad0ff', e: '#ff3a3a', E: '#ffd0d0',
    },
    voidstalker: {
      k: '#06040c', G: '#4a3a7a', g: '#2e2452', d: '#1c1638', D: '#0e0a20', S: '#c8b0ff', R: '#7a1a8a',
      W: '#e8e0ff', w: '#a090d0', e: '#e0a0ff', E: '#ffffff',
    },
    runesentinel: {
      k: '#080610', R: '#3a2a5a', r: '#261a3e', q: '#120c22', B: '#8a7ab0', b: '#5a4a80',
      M: '#8a8a9a', m: '#5a5a6a', P: '#c08aff', Y: '#b0a0a0', y: '#7a6a6a', W: '#e0e4ec', w: '#a8b0bc',
      L: '#4a3a2a', l: '#2a2018', S: '#9a9aaa', s: '#5a5a6a', z: '#3a3a4a', e: '#c08aff', E: '#ffffff',
    },
    starseer: {
      k: '#06060e', R: '#2a2a5a', r: '#1a1a3e', q: '#0c0c22', B: '#c8b0ff', b: '#7a5ad8',
      H: '#c8c0d8', h: '#8a80a0', y: '#8a7a5a', O: '#ffffff', o: '#a070ff', e: '#e0d0ff', E: '#ffffff',
    },
    voidcolossus: {
      k: '#06040c', S: '#4a3a6a', s: '#32264a', t: '#201834', T: '#120c20', W: '#c8b0ff', w: '#8a6ad8',
      I: '#2a2240', i: '#1a142a', j: '#0e0a18', L: '#3a2a5a', l: '#221838', F: '#2a2240', f: '#1a142a',
      M: '#a070ff', m: '#6a3ad8', n: '#3a1a7a', V: '#ffffff', e: '#e0a0ff', E: '#ffffff',
    },
  });
  PAL.shieldlair = PAL.scaleguard;
  PAL.shieldspire = PAL.runesentinel;

  const EL_SCALEG = { R: '#2a2a2a', r: '#1a1a1a', q: '#0a0a0a', M: '#ffe080', m: '#c09a48', S: '#ffd34a', s: '#c09a30', e: '#ff4a2a' };
  const EL_RUNES = { R: '#5a4a2a', r: '#3e3018', q: '#20180a', M: '#ffe080', m: '#c09a48', P: '#ffd34a', e: '#ffd040', S: '#e8c060', s: '#a08030' };
  const EL_HGOLEM = { S: '#f0f0f8', s: '#c0c4d0', t: '#8a8e9a', T: '#5a5e6a', W: '#ffffff', M: '#ffffff', m: '#c0c4d0', V: '#ff3a8a', e: '#ffd040' };
  const EL_VCOL = { S: '#6a4a2a', s: '#4a3018', t: '#2e1c0c', W: '#ffe080', w: '#c09a48', M: '#ffd34a', m: '#c09a30', e: '#ffd040' };
  Object.assign(VARIANTS, {
    drakeling: { elite: { G: '#c89a3a', g: '#8a6a20', d: '#5a4210', F: '#c89a3a', f: '#8a6a20', e: '#ff3a2a' } },
    scaleguard: { elite: EL_SCALEG }, shieldlair: { elite: EL_SCALEG },
    wyrmspeaker: { elite: { R: '#2a2a2a', r: '#1a1a1a', q: '#0a0a0a', B: '#ffffff', O: '#fff0a0', o: '#ffb030', e: '#ff4a2a' } },
    hoardgolem: { elite: EL_HGOLEM, rage: RAGE, eliteRage: { ...EL_HGOLEM, ...RAGE } },
    voidstalker: { elite: { G: '#c89a3a', g: '#8a6a20', d: '#5a4210', S: '#ffe080', e: '#ff4a2a' } },
    runesentinel: { elite: EL_RUNES }, shieldspire: { elite: EL_RUNES },
    starseer: { elite: { R: '#5a4a2a', r: '#3e3018', q: '#20180a', O: '#ffe080', o: '#ffb030', e: '#ffd040' } },
    voidcolossus: { elite: EL_VCOL, rage: RAGE, eliteRage: { ...EL_VCOL, ...RAGE } },
  });
  Object.assign(FRAMES, {
    drakeling: crawlerFrames(DRAKELING),
    scaleguard: guardFrames(SCALEGUARD),
    shieldlair: shieldFrames(PARTS.shieldlair),
    wyrmspeaker: casterFrames({ head: PARTS.wyrmspeaker.head, staff: true }),
    hoardgolem: heavyFrames(HOARDGOLEM),
    voidstalker: crawlerFrames(VOIDSTALKER),
    runesentinel: guardFrames(RUNESENTINEL),
    shieldspire: shieldFrames(PARTS.shieldspire),
    starseer: casterFrames({ head: PARTS.starseer.head, staff: true }),
    voidcolossus: heavyFrames(VOIDCOLOSSUS),
  });

  /* =========================================================
     Bosse (ab v0.5.1, js/bosses.js). Große Figuren mit eigenem
     Rastermaß (GRID). Der Blutgötze steht weiter unten bei den
     räumlichen Formen (idolBody, idolArm).
     ========================================================= */
  const GRID = {};

  // Linie aus Einzelpixeln (Risse, Glutadern)
  function crack(G, pts, ch, core) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
      for (let k = 0; k <= n; k++) {
        const x = Math.round(lerp(x1, x2, k / n)), y = Math.round(lerp(y1, y2, k / n));
        G.set(x, y, ch);
        if (core && k % 2 === 0) G.set(x + 1, y, core);
      }
    }
  }

  /* ---------------- Nachbearbeitung der Boss-Bilder (v0.7.11) ----------------
     Läuft auf dem fertigen Raster eines Bildes (rasterize), fügt keine Pixel hinzu und
     nimmt keine weg – Umriss, Zellgröße und Fußpunkt bleiben gleich. Verändert werden nur
     Zeichen, die in einer der Rampen (hell → dunkel) stehen; Glut, Augen und Kontur bleiben.
       rim    Kantenlicht: Rand oben/rechts eine Stufe heller (Licht von oben rechts)
       shade  Schattenkante: Rand unten/links eine Stufe dunkler
       dith   weicher Übergang: an Stufen derselben Rampe ein Schachbrett-Saum
       grain  Körnung (Anteil 0…1): einzelne Pixel eine Stufe dunkler bzw. heller
       sel    farbige Kontur: Außenkontur oben/rechts in der dunkelsten Stufe der Rampe
       seed   Versatz der Körnung (je Figur anders)
       grainDark  Körnung nur nach dunkel (kleine Figuren: keine hellen Sprenkel) */
  const POST = {};
  const pHash = (x, y, s) => { const v = Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453; return v - Math.floor(v); };
  function postPass(G, P) {
    const { w, h } = G, src = G.d.slice(), d = G.d;
    const up = {}, dn = {}, last = {};
    for (const r of P.ramps) r.forEach((c, i) => { if (i > 0 && !(c in up)) up[c] = r[i - 1]; if (i < r.length - 1 && !(c in dn)) dn[c] = r[i + 1]; if (!(c in last)) last[c] = r[r.length - 1]; });
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : src[y * w + x]);
    const edge = (c) => c === null || c === 'k';
    const inRamp = (c) => c !== null && c in last;
    const seed = P.seed || 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = src[y * w + x];
      if (c === null) continue;
      if (c === 'k') {
        // farbige Kontur: außen (Leerraum oben/rechts), innen eine mindestens 2 px dicke Fläche unten/links
        if (!P.sel || !(at(x, y - 1) === null || at(x + 1, y) === null)) continue;
        const fb = at(x, y + 1), fl = at(x - 1, y);
        const f = inRamp(fb) && inRamp(at(x, y + 2)) ? fb : inRamp(fl) && inRamp(at(x - 2, y)) ? fl : null;
        if (f && at(x, y - 1) === null && at(x + 1, y) === null) d[y * w + x] = last[f];
        continue;
      }
      if (!inRamp(c)) continue;
      const eu = edge(at(x, y - 1)), er = edge(at(x + 1, y)), ed = edge(at(x, y + 1)), el = edge(at(x - 1, y));
      let out = c;
      if (P.rim && up[c] && (eu || er) && !(ed || el)) out = up[c];
      else if (P.shade && dn[c] && (ed || el) && !(eu || er)) out = dn[c];
      else if (P.dith && up[c] && (x + y) % 2 === 0 && (at(x + 1, y) === up[c] || at(x, y - 1) === up[c])) out = up[c];
      else if (P.grain) {
        const q = pHash(x, y, seed);
        if (q < P.grain * 0.65 && dn[c]) out = dn[c];
        else if (q < P.grain && up[c] && !P.grainDark) out = up[c];
      }
      d[y * w + x] = out;
    }
  }
  // Schwergewichte (v0.7.13): Kantenlicht, Schattenkante, Dither, Körnung und farbige Kontur wie bei den Bossen.
  // Die Glanzfarbe A (über S) leitet palette() aus S ab – so stimmt sie auch bei Champion und Zorn.
  const HEAVY_TYPES = ['brute', 'treant', 'troll', 'warlord', 'demon', 'gravedigger', 'colossus', 'barnacle', 'frostogre', 'bonecolossus', 'hoardgolem', 'voidcolossus', 'wardrummer'];
  const HEAVY_RAMPS = [['A', 'S', 's', 't', 'T'], ['I', 'i', 'j'], ['M', 'm', 'n'], ['L', 'l'], ['F', 'f'], ['W', 'w']];
  const HEAVY_EXTRA = { treant: [['W', 'V', 'v'], ['O', 'o']], troll: [['V', 'v']] };
  HEAVY_TYPES.forEach((t, i) => {
    const ramps = [...HEAVY_RAMPS, ...(HEAVY_EXTRA[t] || [])].map((r) => r.filter((c) => c === 'A' || c in PAL[t])).filter((r) => r.length > 1);
    POST[t] = { ramps, rim: true, shade: true, dith: true, grain: 0.05, grainDark: true, sel: true, seed: 11 + i };
  });

  /* ---------------- Helfer für die Bosse ---------------- */
  // gefülltes Vieleck mit Kontur; Schattierung nach Lage im Umriss (Licht von oben rechts)
  function polyFill(G, pts, ramp, o = {}) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1;
    const y0 = Math.floor(Math.min(...ys)) - 1, y1 = Math.ceil(Math.max(...ys)) + 1;
    const inside = (x, y) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const W = x1 - x0 + 1, Hh = y1 - y0 + 1, map = new Uint8Array(W * Hh);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) map[(y - y0) * W + (x - x0)] = inside(x, y) ? 1 : 0;
    const at = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && map[(y - y0) * W + (x - x0)];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (at(x, y)) {
        if (o.flat) { G.set(x, y, ramp[1]); continue; }
        const s = ((x - x0) / Math.max(1, x1 - x0)) * 0.55 - ((y - y0) / Math.max(1, y1 - y0)) * 0.83;
        G.set(x, y, s > (o.hi ?? -0.05) ? ramp[0] : s < (o.lo ?? -0.5) ? ramp[2] : ramp[1]);
      } else if (o.outline !== false && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) G.set(x, y, 'k');
    }
  }
  const rotP = (p, a, c = [0, 0]) => [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)];
  const mirP = (pts) => pts.map(([x, y]) => [-x, y]);

  // Mischung zweier Punkte
  const az2 = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
  // alles unter der Bodenzeile verwerfen (Klingenspitzen, Schwänze, Ratten)
  function groundClip(G) { for (let r = G.oy + 1; r < G.h; r++) for (let c = 0; c < G.w; c++) G.d[r * G.w + c] = null; }

  /* ---------------- Der Dünenschlund (Fußpunkt = Austrittsstelle im Sand, schaut nach rechts) ----------------
     Ein riesiger Sandwurm (~125 px über dem Sand), als räumliche Form berechnet: überlappende Hornplatten mit dunklem Fleisch in
     den Fugen, Rückendornen, Hakenborsten am Bauch; im Leib stecken Speere der Legion. Der Kopf schließt sich mit fünf
     Kieferlappen zum Schnabel; offen klappen sie auf wie eine Blüte, innen Zahnreihen und ein glimmender Rachen.
     shut0/1 = geschlossen, open0–3 = lauschend offen, roar0/1 = speiend, arc0/1 = Bogen durch Sand und Luft, dead.
     Phase 2: Variante wrath (Glut in den Fugen). Im Spiel wird er unterhalb der Bodenzeile abgeschnitten. */
  PAL.dunemaw = {
    k: '#0c0505',
    0: '#21120c', 1: '#3e2618', 2: '#624229', 3: '#8a643f', 4: '#b38c5a', 5: '#d8b580', 6: '#f6e2b4',      // Hornplatten
    a: '#1a0707', b: '#38100f', c: '#5e1e18', d: '#8a3626', f: '#b85c42',                                  // Fleisch, Fugen
    A: '#140405', B: '#320809', C: '#5e1110', D: '#92221a', F: '#cc4a24',                                  // Schlund
    t: '#3e2c1e', u: '#86704e', v: '#c8b68e', w: '#fff2d2',                                                // Zähne, Dornen
    o: '#ff7a2a', O: '#ffba58', Q: '#fff0b8', e: '#ffae34', E: '#fff4c4',                                  // Rachenglut, Augen
    s: '#24140c', S: '#55351f', T: '#8c6038', m: '#54300f', M: '#a56c28', N: '#efbe62',                    // Speerschaft, Bronze
  };
  VARIANTS.dunemaw = { wrath: {
    0: '#1c0c0a', 1: '#381a14', 2: '#5a2e20', 3: '#824a30', 4: '#ac7044', 5: '#d69a62', 6: '#f8cc94',
    a: '#3a0804', b: '#74160a', c: '#b8320e', d: '#f0641c', f: '#ffb04a', C: '#7a140c', D: '#c03012', F: '#f86a22', e: '#ff4a22', E: '#ffd0a0',
  } };
  Object.assign(GRID, { dunemaw: [340, 220, 170, 200] });
  const dmV = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dmDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dmLen = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const dmNorm = (a) => { const l = dmLen(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dmCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dmHash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const dmNoise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return lerp(lerp(dmHash(i, j), dmHash(i + 1, j), a), lerp(dmHash(i, j + 1), dmHash(i + 1, j + 1), a), b);
  };
  const DM_RAMP = { plate: '0123456', flesh: 'abcdf', maw: 'ABCDF', horn: 'tuvw', wood: 'sST', bronze: 'mMN' };
  /* o: { curve (vier Stützpunkte vom Sand zum Kopf, y nach oben), ang (Blick hebt sich, rad), turn (Kopf dreht zum Betrachter, rad),
     open (0 zu … 1 weit), spin (Zahnkranz dreht sich), r0/r1 (Halbmesser am Sand bzw. am Kopf), dim (erloschen), low (kurze Dornen), bare (ohne Speere) } */
  function dunemaw(G, o) {
    const [p0, p1, p2, p3] = o.curve, M = 44, r0 = o.r0 || 27, r1 = o.r1 || 20, open = o.open || 0, spin = o.spin || 0;
    // Mittellinie mit Bogenlänge, Richtung T und Rückenseite D
    const L = [];
    for (let i = 0; i <= M; i++) {
      const q = i / M, w = 1 - q, k = [w * w * w, 3 * w * w * q, 3 * w * q * q, q * q * q];
      L.push({ p: [0, 1].map((a) => p0[a] * k[0] + p1[a] * k[1] + p2[a] * k[2] + p3[a] * k[3]) });
    }
    let len = 0;
    L.forEach((l, i) => { if (i) len += Math.hypot(l.p[0] - L[i - 1].p[0], l.p[1] - L[i - 1].p[1]); l.s = len; });
    const ringN = Math.round(len / 12.5), RL = len / ringN;
    const radius = (s) => lerp(r0, r1, s / len) + Math.sin(s / len * Math.PI) * 1.5;
    const at = (s) => {
      let i = 1; while (i < M && L[i].s < s) i++;
      const a = L[i - 1], b = L[i], q = (s - a.s) / (b.s - a.s || 1), t = dmNorm([b.p[0] - a.p[0], b.p[1] - a.p[1], 0]);
      return { p: [lerp(a.p[0], b.p[0], q), lerp(a.p[1], b.p[1], q), 0], t, d: [-t[1], t[0], 0] };
    };
    // Kegel und Stäbe: [A, B, Halbmesser A, Halbmesser B, Material], nach Ringen bzw. am Kopf sortiert
    const spikes = [], headBits = [];
    const around = (c, phi) => dmNorm([c.d[0] * Math.cos(phi), c.d[1] * Math.cos(phi), Math.sin(phi)]);
    for (let i = 0; i < ringN; i++) {
      const s = (i + 0.3) * RL, c = at(s), R = radius(s), list = [];
      const cone = (phi, l, w, back, mat) => { const n = around(c, phi), a = dmV(c.p, n, R * 0.92); list.push([a, dmV(dmV(a, n, l), c.t, -back), w, 0.3, mat]); };
      cone(0, (o.low ? 7 : 11) + (i % 3) * (o.low ? 1.5 : 2.5), 3, 6, 'horn'); cone(0.8, 6 + (i % 2) * 2, 2.1, 4, 'horn'); cone(-0.8, 6, 2.1, 4, 'horn');
      cone(2.15, 5, 1.2, -3, 'horn'); cone(2.6, 5, 1.1, -3, 'horn');
      spikes.push(list);
    }
    // Speere der Legion stecken zwischen den Platten
    if (!o.bare) for (const [k, phi, ex, ey, ez] of [[0.36, 0.95, -23, 17, 8], [0.66, 0.75, -26, 6, 10]]) {
      const c = at(k * len), i = Math.min(ringN - 1, Math.floor(k * ringN)), n = around(c, phi), a = dmV(c.p, n, radius(k * len) * 0.86), e = [a[0] + ex, a[1] + ey, a[2] + ez], u = [ex, ey, ez];
      spikes[i].push([a, e, 1.25, 1.1, 'wood']); spikes[i].push([dmV(a, u, 0.22), dmV(a, u, 0.34), 2, 2, 'bronze']); spikes[i].push([dmV(a, u, 0.94), e, 1.8, 1.8, 'bronze']);
    }
    // Kopf: Achse U, dazu zwei Querachsen
    const hp = [p3[0], p3[1], 0], ct = Math.cos(o.turn || 0), U = [Math.cos(o.ang) * ct, Math.sin(o.ang) * ct, Math.sin(o.turn || 0)];
    const X = dmNorm([-Math.sin(o.ang), Math.cos(o.ang), 0]), Y = dmCross(U, X);
    const HP = (a, r, psi) => dmV(dmV(dmV(hp, U, a), X, Math.cos(psi) * r), Y, Math.sin(psi) * r);
    const petals = [];
    for (let i = 0; i < 5; i++) {
      const psi = (i + 0.5) * Math.PI * 2 / 5, K = [[5, 17, lerp(9.6, 11.5, open)], [17, lerp(16, 25, open), lerp(9, 11, open)], [lerp(29, 24, open), lerp(9.5, 32, open), lerp(5.2, 7.5, open)], [lerp(41, 29, open), lerp(1.5, 36, open), lerp(1, 2, open)]];
      const pts = K.map(([a, r, w]) => ({ c: HP(a, r, psi), w }));
      const out = dmNorm(dmV(HP(0, 1, psi), hp, -1)), side = dmNorm(dmCross(U, out));
      petals.push({ pts, side, out });
      if (open > 0.05) {      // Zähne an beiden Kanten, ein Haken an der Spitze
        for (let j = 0; j < 7; j++) {
          const q = 0.1 + j * 0.36, n = Math.min(2, Math.floor(q)), f = q - n, A = pts[n], B = pts[n + 1], w = lerp(A.w, B.w, f) * 0.8, c = [0, 1, 2].map((k) => lerp(A.c[k], B.c[k], f));
          for (const m of [-1, 1]) { const b = dmV(c, side, m * w); headBits.push([b, dmV(dmV(dmV(b, out, -5.5 + j * 0.3), side, -m * 1.6), U, 2.5 * open), 1.5, 0.25, 'horn']); }
        }
        headBits.push([pts[3].c, dmV(dmV(pts[3].c, out, -5), U, 5), 1.8, 0.3, 'horn']);
      }
      else for (let j = 0; j < 8; j++) {      // geschlossen: Hauer greifen über die Naht
        const q = 0.35 + j * 0.3, n = Math.min(2, Math.floor(q)), f = q - n, A = pts[n], B = pts[n + 1], w = lerp(A.w, B.w, f), m = j % 2 ? 1 : -1, c = [0, 1, 2].map((k) => lerp(A.c[k], B.c[k], f));
        const b = dmV(dmV(c, side, m * w * 0.86), out, 1.6); headBits.push([b, dmV(dmV(b, side, m * (3.4 - j * 0.2)), U, -1.6), 1.25, 0.3, 'horn']);
      }
    }
    if (open > 0.05) for (const [n, a, r, l, sh] of [[15, 9, 15.5, 7, 0], [11, 2, 11.5, 5, 0.3]]) for (let i = 0; i < n; i++) {      // Zahnkränze im Rachen
      const psi = (i + sh + spin) * Math.PI * 2 / n;
      headBits.push([HP(a, r, psi), HP(a + 2, r - l, psi), 1.5, 0.25, 'horn']);
    }
    // Stirndornen und Augen an der sichtbaren Seite; im Raum gesucht, damit sie bei jeder Kopfdrehung sitzen
    for (const [psi, l] of [[0, 12], [0.75, 9], [-0.75, 9], [1.5, 6]]) headBits.push([HP(-6, 20, psi), dmV(HP(-6, 20 + l, psi), U, -9), 3, 0.3, 'horn']);
    const eyes = [];
    for (const [psi, a, r] of [[0.62, 1, 2.7], [1.02, -1, 2.3], [0.95, 5, 1.8], [1.4, 1, 1.8], [0.3, 4, 1.7]]) eyes.push([HP(a, 21.5, o.turn > 0.2 ? psi * 0.8 : psi + 0.25), r]);
    let mat = '', aux = 0;
    const capsule = (x, y, z, C) => {
      const [A, B, ra, rb] = C, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], ax = x - A[0], ay = y - A[1], az = z - A[2];
      const q = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz)));
      return dmLen(ax - dx * q, ay - dy * q, az - dz * q) - ra - (rb - ra) * q;
    };
    function scene(x, y, z) {
      let d = 1e3; mat = ''; aux = 0;
      const put = (v, m, a = 0) => { if (v < d) { d = v; mat = m; aux = a; } };
      // Leib: nächster Punkt auf der Mittellinie
      let best = 1e9, bi = 0, bq = 0;
      for (let i = 0; i < M; i++) {
        const a = L[i].p, b = L[i + 1].p, dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
        const ex = x - a[0] - dx * q, ey = y - a[1] - dy * q, v = ex * ex + ey * ey;
        if (v < best) { best = v; bi = i; bq = q; }
      }
      const A = L[bi], B = L[bi + 1], s = lerp(A.s, B.s, bq), rad = Math.sqrt(best + z * z), R = radius(s);
      if (rad > R + 22) put(rad - R - 14, 'plate');
      else {
        const tx = B.p[0] - A.p[0], ty = B.p[1] - A.p[1], tl = Math.hypot(tx, ty), cx = lerp(A.p[0], B.p[0], bq), cy = lerp(A.p[1], B.p[1], bq);
        const up = ((x - cx) * -ty + (y - cy) * tx) / tl, phi = Math.atan2(z, up), ap = Math.abs(phi), end = Math.max(0, dmLen(x - cx, y - cy, 0) - rad);
        const ring = s / RL + (dmNoise(phi * 3 + 20, Math.floor(s / RL) * 3.7) - 0.5) * 0.16, i = Math.floor(ring), t = ring - i;
        const back = ap < 1.95;
        // Platte: unten ausgestellt, oben unter der nächsten; Längskiele. Bauch: weiche Falten
        let r = back ? (t < 0.84 ? R * (1.06 - t * 0.2) : R * 0.82) : R * (0.86 + 0.06 * Math.abs(Math.sin(ring * Math.PI * 2)));
        if (back && t < 0.84) r += 0.9 * Math.cos(phi * 7.8) + (dmNoise(phi * 6 + i * 9, t * 5) - 0.5) * 1.3;
        put((rad - r) * 0.72 + end, back && t < 0.84 ? 'plate' : 'flesh', back ? (t < 0.13 ? 1 : t > 0.66 ? -1 : 0) : 0);
        for (let k = Math.max(0, i - 1); k <= Math.min(ringN - 1, i + 1); k++) for (const C of spikes[k]) put(capsule(x, y, z, C), C[4]);
      }
      // Kopf
      const hx = x - hp[0], hy = y - hp[1], hz = z - hp[2], hd = dmLen(hx, hy, hz);
      if (hd > 62) { put(hd - 48, 'plate'); return d; }
      const ha = hx * U[0] + hy * U[1] + hz * U[2], hr = Math.sqrt(Math.max(0, hd * hd - ha * ha));
      const psi = Math.atan2(hx * Y[0] + hy * Y[1] + hz * Y[2], hx * X[0] + hy * X[1] + hz * X[2]);
      // Schädelkapsel mit Nahtleisten
      const bulge = 22.5 + 1.1 * Math.cos(psi * 5) + (dmNoise(psi * 5 + 50, ha * 0.2) - 0.5) * 1.2;
      let v = Math.max((dmLen(ha * 1.15 + 3, hr, 0) - bulge) * 0.8, ha - 11), m = 'plate', x2 = Math.abs(((psi / (Math.PI * 2) * 5 + 5.5) % 1) - 0.5) > 0.45 ? -1 : 0;
      if (open > 0.05) {      // Rachen: Trichter in die Tiefe, auch durch den Hals
        const cav = hr - (ha > -16 ? 11 + (ha + 16) * 0.2 : 11 - (-16 - ha));
        if (-cav > v) { v = -cav * 0.8; m = 'maw'; x2 = ha; }
        if (-cav * 0.8 > d) { d = -cav * 0.8; mat = 'maw'; aux = ha; }
      }
      put(v, m, x2);
      for (const P of petals) for (let n = 0; n < 3; n++) {
        const a = P.pts[n], b = P.pts[n + 1], dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], dz = b.c[2] - a.c[2], ax = x - a.c[0], ay = y - a.c[1], az = z - a.c[2];
        const q = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz))), e = [ax - dx * q, ay - dy * q, az - dz * q];
        const w = lerp(a.w, b.w, q), si = dmDot(e, P.side), th = 3.1 - (n + q) * 0.5, rest = Math.sqrt(Math.max(0, dmDot(e, e) - si * si));
        const bow = rest;      // leicht gewölbt
        const g = Math.sqrt((si / w) * (si / w) + (bow / th) * (bow / th)), dd = (g - 1) * (g > 1.6 ? th * 0.9 : th * 0.7);
        const dl = Math.hypot(dx, dy, dz), nx = dmCross([dx / dl, dy / dl, dz / dl], P.side), inner = dmDot(e, nx) * (dmDot(nx, P.out) < 0 ? 1 : -1) > 0.3;
        put(dd, inner && open > 0.05 ? 'maw' : 'plate', inner && open > 0.05 ? 10 + (Math.abs(si) / w > 0.7 ? 3 : 0) : Math.abs(si) / w > 0.9 ? -2 : Math.abs(si) < 1.1 ? 1 : 0);
      }
      for (const C of headBits) put(capsule(x, y, z, C), C[4]);
      for (const [c, r] of eyes) { const w = dmLen(x - c[0], y - c[1], z - c[2]); put(w - r, 'eye', 0); if (w - r - 1.1 < d) put(w - r - 1.1 + (dmDot([x - c[0], y - c[1], z - c[2]], dmNorm(dmV(c, hp, -1))) > 0.4 ? 1.5 : 0), 'flesh', 0); }
      return d;
    }
    const key = dmNorm([0.5, 0.72, 0.5]), fill = dmNorm([-0.75, 0.05, 0.35]), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const depth = new Float32Array(G.w * G.h).fill(-1e3);
    for (let r = 0; r <= G.oy; r++) for (let c = 0; c < G.w; c++) {
      const x = c - G.ox + 0.01, y = G.oy - r + 0.01;
      let z = 62, d = 0, hit = false;
      for (let i = 0; i < 90 && z > -50; i++) { d = scene(x, y, z); if (d < 0.12) { hit = true; break; } z -= Math.max(0.12, d * 0.8); }
      if (!hit) continue;
      const m = mat, ax = aux, e = 0.35;
      depth[r * G.w + c] = z;
      const n = dmNorm([scene(x + e, y, z) - scene(x - e, y, z), scene(x, y + e, z) - scene(x, y - e, z), scene(x, y, z + e) - scene(x, y, z - e)]);
      const go = (v, q) => scene(x + v[0] * q, y + v[1] * q, z + v[2] * q);
      const ao = Math.max(0, Math.min(1, 0.2 + (go(n, 1.5) / 1.5 + go(n, 5) / 5) * 0.44));
      let sh = 1;
      const kl = Math.max(0, dmDot(n, key));
      if (kl > 0) for (let q = 1.6, i = 0; i < 10 && q < 36; i++) { const h = go(key, q); sh = Math.min(sh, Math.max(0, h * 5 / q)); if (sh <= 0.02) break; q += Math.max(1.4, h); }
      let k = (0.1 + kl * (0.25 + 0.75 * sh) * 0.85 + Math.max(0, dmDot(n, fill)) * 0.2) * (0.35 + 0.65 * ao);
      let ch, ramp = DM_RAMP[m] || DM_RAMP.plate;
      const grit = dmNoise(x * 0.55 + z * 0.3, y * 0.55), th = (BAYER[(r & 3) * 4 + (c & 3)] + 0.5) / 16 - 0.5;
      if (m === 'plate') {
        k = k * (0.86 + grit * 0.3) + (ax === 1 ? 0.13 : ax === -1 ? -0.1 : ax === -2 ? -0.3 : 0) + (n[1] > 0.72 ? 0.05 : 0);
        if (Math.abs(dmNoise(x * 0.16 + z * 0.1 + 7, y * 0.16) - 0.5) < 0.022) k -= 0.2;      // Risse
      } else if (m === 'maw') {
        if (ax < 10) { const q = Math.max(0, Math.min(1, (4 - ax) / 20)); k = k * 0.8 + 0.1 + (o.dim ? 0 : q * 0.55); if (!o.dim && q > 0.62) ramp = 'FoOQ', k = (q - 0.62) * 2.4; }
        else k = k * 0.95 + (ax > 12 ? 0.18 : 0.08) + (grit > 0.62 ? 0.12 : 0);
      } else if (m === 'horn') k = k * 1.15 + 0.12;
      else if (m === 'flesh') k *= 1.15;
      if (m === 'eye') ch = o.dim ? 'b' : n[0] * 0.3 + n[1] * 0.8 + n[2] * 0.3 > 0.55 ? 'E' : 'e';
      else ch = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(Math.max(0, Math.min(0.999, k)) * ramp.length + th * 0.8)))];
      G.d[r * G.w + c] = ch;
    }
    // Kontur außen; innen eine dunkle Linie, wo ein Teil deutlich vor dem nächsten liegt
    const src = G.d.slice(), dark = { 6: '3', 5: '2', 4: '1', 3: '1', 2: '0', 1: '0', w: 'u', v: 't', u: 't', f: 'b', d: 'b', c: 'a', F: 'C', D: 'B', T: 's', N: 'm' };
    for (let r = 0; r <= G.oy; r++) for (let c = 0; c < G.w; c++) {
      const i = r * G.w + c, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (c + a < 0 || c + a >= G.w || r + b < 0 || r + b > G.oy ? -1 : i + a + b * G.w)).filter((q) => q >= 0);
      if (src[i] === null) { if (nb.some((q) => src[q] !== null)) G.d[i] = 'k'; } else if (nb.some((q) => depth[q] - depth[i] > 5)) G.d[i] = dark[src[i]] || src[i];
    }
    groundClip(G);
  }
  // steigt aus dem Sand, bäumt sich auf bzw. neigt sich lauschend zum Barbaren hinab – der offene Schlund liegt in Hiebhöhe
  const DM_UP = (dx, dy) => [[4, -14], [-10, 40], [-10 + dx, 84], [10 + dx, 98 + dy]], DM_BEND = (dx, dy) => [[2, -14], [-22, 70], [-4 + dx, 120 + dy], [22 + dx, 60 + dy]];
  FRAMES.dunemaw = {
    shut: (G) => dunemaw(G, { curve: DM_UP(0, 0), ang: 0.42, turn: 0.25 }),
    shut1: (G) => dunemaw(G, { curve: DM_UP(2, -2), ang: 0.32, turn: 0.32 }),
    open0: (G) => dunemaw(G, { curve: DM_BEND(0, 0), ang: -0.3, turn: 1.0, open: 0.9 }),
    open1: (G) => dunemaw(G, { curve: DM_BEND(1, -1), ang: -0.3, turn: 1.0, open: 1, spin: 0.25 }),
    open2: (G) => dunemaw(G, { curve: DM_BEND(2, -2), ang: -0.32, turn: 1.02, open: 0.9, spin: 0.5 }),
    open3: (G) => dunemaw(G, { curve: DM_BEND(1, -1), ang: -0.31, turn: 1.01, open: 0.78, spin: 0.75 }),
    roar: (G) => dunemaw(G, { curve: DM_UP(-6, -2), ang: 0.7, turn: 0.85, open: 0.85 }),
    roar1: (G) => dunemaw(G, { curve: DM_UP(-7, 0), ang: 0.76, turn: 0.85, open: 1, spin: 0.5 }),
    arc: (G) => dunemaw(G, { curve: [[-98, -16], [-62, 54], [-2, 58], [36, 27]], ang: -0.45, turn: 0.4, open: 0.8, r0: 18, r1: 18, low: true }),
    arc1: (G) => dunemaw(G, { curve: [[-96, -16], [-64, 50], [-4, 61], [36, 28]], ang: -0.4, turn: 0.4, open: 0.95, spin: 0.5, r0: 18, r1: 18, low: true }),
    dead: (G) => dunemaw(G, { curve: [[-84, -12], [-48, 40], [2, 22], [34, 12]], ang: -0.12, turn: 0.5, open: 0.4, r0: 20, r1: 18, dim: true }),
  };

  /* ---------------- Ignareth, die Aschenschwinge (alle Teile schauen nach rechts) ----------------
     Räumlich berechnet wie der Dünenschlund, aber in vier Teilen, die js/bossart.js zusammensetzt:
       ignarethhead   Haupt, Ankerpunkt = Kiefergelenk
       ignarethneck   ein Halsring je Größe (g0 am Haupt … g4 am Leib) und Richtung; Ankerpunkt = Mitte des Rings
       ignarethpaw    Arm und Pranke, Ankerpunkt = Boden unter der Pranke; up1 … up8 = erhoben, slam = aufgeschlagen
       ignarethden    Fels mit Höhlenmaul (back) und Hort davor (front), Ankerpunkt = Boden am Höhlenrand
     Phase 2: Variante wrath – dieselben Bilder, in den Rissen zwischen den Schuppen (S/T) glüht es. */
  const IG_PAL = {
    k: '#070304',
    0: '#12080a', 1: '#271012', 2: '#471a1a', 3: '#712a22', 4: '#a0452e', 5: '#cf7448', 6: '#f6b884',      // Schuppen
    a: '#23120c', b: '#4a2a17', c: '#7e4f28', d: '#b48146', e: '#dfb67a', f: '#fbe6b8',                    // Kehle, Bauchschilde
    g: '#1d1512', h: '#4c3a2c', i: '#8a7356', j: '#c6b08a', l: '#f1e4c2', W: '#fffbea',                    // Horn, Zähne
    m: '#200810', n: '#4c1018', p: '#852420', q: '#c04a2c',                                                // Haut der Kämme
    A: '#1a0406', B: '#460c0e', C: '#861e1a', D: '#c4483a',                                                // Rachen, Zunge
    o: '#e2501a', O: '#ff9c34', Q: '#fff0a0',                                                              // Glut
    y: '#ffa81e', Y: '#fff2a8', S: '#1a0b0d', T: '#2c1212',                                                // Auge, Risse
    z: '#241206', s: '#472708', t: '#99641a', u: '#e2aa3a', v: '#fff0a6',                                                // Gold
  };
  const IG_WRATH = {
    1: '#2e0c0c', 2: '#5a1410', 3: '#922214', 4: '#cc421c', 5: '#f47a34', 6: '#ffc880',
    n: '#6a1410', p: '#b0301a', q: '#f0682a', S: '#ff7a1e', T: '#a82c0e', y: '#ffe25a', Y: '#ffffff',
  };
  for (const t of ['ignarethhead', 'ignarethneck', 'ignarethpaw']) { PAL[t] = IG_PAL; VARIANTS[t] = { wrath: IG_WRATH }; }
  Object.assign(GRID, { ignarethhead: [250, 180, 120, 100], ignarethneck: [110, 110, 55, 55], ignarethpaw: [210, 200, 140, 180] });
  const IG_RAMP = { scale: '0123456', stone: '0123456', belly: 'abcdef', horn: 'ghijl', tooth: 'hijlW', skin: 'mnpq', maw: 'ABCD', gold: 'stuv', heap: 'zstu', wood: 'gabcd' };
  const IG_TON = {};      // Material: [Licht, Grund, Tönung, Tönung mit dem Licht, Glanz], sofern keine eigene Regel in igRender steht
  const IG_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // Material des nächstgelegenen Teils: Name, Aufhellung, Muster (setzen die Formen in ihrer Abstandsfunktion)
  let igD = 0, igM = '', igT = 0;
  const igPut = (d, m, tone = 0) => { if (d < igD) { igD = d; igM = m; igT = tone; } };
  const igJoin = (a, b, k) => { const m = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - m * m * k * 0.25; };
  const igCarve = (a, b, k) => -igJoin(-a, b, k);
  const igBall = (x, y, z, rx, ry, rz) => { const k0 = dmLen(x / rx, y / ry, z / rz), k1 = dmLen(x / rx / rx, y / ry / ry, z / rz / rz); return k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz); };
  let igQ = 0;      // Lage auf der zuletzt gemessenen Kapsel (0 … 1)
  const igCap = (x, y, z, A, B) => {      // A, B = [x, y, z, Halbmesser]
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], ax = x - A[0], ay = y - A[1], az = z - A[2];
    igQ = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz)));
    return dmLen(ax - dx * igQ, ay - dy * igQ, az - dz * igQ) - A[3] - (B[3] - A[3]) * igQ;
  };
  // Kette aus Kapseln; ring > 0: Ringwülste (Hörner)
  const igChain = (x, y, z, P, ring = 0) => {
    let d = 1e3;
    for (let i = 0; i < P.length - 1; i++) {
      let v = igCap(x, y, z, P[i], P[i + 1]);
      if (ring && v < 4) v -= Math.sin((i + igQ) * ring) * 0.45 * (1 - (i + igQ) / P.length);
      d = i ? igJoin(d, v, 1.5) : v;
    }
    return d;
  };
  // Hautfläche: Abstand zu einem dünnen Dreieck
  const igSheet = (x, y, z, A, B, C, th) => {
    const p = [x, y, z], ba = dmV(B, A, -1), cb = dmV(C, B, -1), ac = dmV(A, C, -1), pa = dmV(p, A, -1), pb = dmV(p, B, -1), pc = dmV(p, C, -1), n = dmCross(ba, ac);
    const side = Math.sign(dmDot(dmCross(ba, n), pa)) + Math.sign(dmDot(dmCross(cb, n), pb)) + Math.sign(dmDot(dmCross(ac, n), pc));
    const edge = (e, q) => { const h = Math.max(0, Math.min(1, dmDot(e, q) / dmDot(e, e))), r = dmV(q, e, -h); return dmDot(r, r); };
    return Math.sqrt(side < 2 ? Math.min(edge(ba, pa), edge(cb, pb), edge(ac, pc)) : dmDot(n, pa) ** 2 / dmDot(n, n)) - th;
  };
  // Schuppenreihen: u läuft zum Haupt, jede Reihe liegt mit rundem Rand auf der hinteren. Liefert die Aufhellung
  const igScales = (u, v) => {
    const i = Math.floor(u), loc = (r) => { const w = v + (r & 1) * 0.5, c = Math.floor(w), b = w - c - 0.5; return [r + 2 * b * b * 1.1, c]; };
    const [e0, c0] = loc(i);
    if (u >= e0) return (u - e0 < 0.24 ? 0.2 : 0.07 - (u - e0) * 0.12) + (dmHash(i, c0 + 40) - 0.5) * 0.1;
    return (e0 - u < 0.22 ? -0.36 : -0.08) + (dmHash(i - 1, loc(i - 1)[1] + 40) - 0.5) * 0.1;
  };
  const igTurn = (a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => [x * c - y * s, x * s + y * c]; };
  /* Form abtasten, ausleuchten und rastern. o: { scene(x, y, z) → Abstand, setzt Material; near/far (Strahl in z), tilt (Blick von
     oben), heat(x, y, z) = Glut 0…1, ground = am Boden abschneiden, edge(x, y) = Farbe der Kontur, gap = Tiefensprung für die Innenlinie, dark = Grundhelligkeit der Schuppen,
     inner = eigene Farben der Innenlinie, paint(x, y, z, n, m, k) = Zeichen, das die Farbreihe ersetzt (Runen, Blut, Risse), oder null } */
  function igRender(G, o) {
    const key = dmNorm([0.42, 0.78, 0.46]), fill = dmNorm([0.35, -0.8, 0.35]), rim = dmNorm([-0.8, 0.35, -0.35]);
    const tilt = o.tilt || 0, gap = o.gap || 4.5, scene = o.scene, depth = new Float32Array(G.w * G.h).fill(-1e3), last = o.ground ? G.oy : G.h - 1;
    // Blöcke zu 8 Pixeln tasten sich gemeinsam vor: leere fallen weg, die übrigen Strahlen beginnen kurz vor der Form
    const BL = 8, bw = Math.ceil(G.w / BL), starts = new Map();
    const startOf = (c, r) => {
      const bc = c >> 3, br = r >> 3, id = br * bw + bc;
      if (starts.has(id)) return starts.get(id);
      const x = (bc + 0.5) * BL - G.ox, Y = G.oy - (br + 0.5) * BL, reach = BL * 0.75;
      let z = o.near;
      for (let i = 0; i < 80 && z > o.far; i++) { const d = scene(x, Y + z * tilt, z) - reach; if (d < 0.2) break; z -= Math.max(0.2, d * 0.78); }
      starts.set(id, z);
      return z;
    };
    for (let r = 0; r <= last; r++) for (let c = 0; c < G.w; c++) {
      const x = c - G.ox + 0.01, Y = G.oy - r + 0.01;
      let z = startOf(c, r), hit = false;
      for (let i = 0; i < 110 && z > o.far; i++) { const d = scene(x, Y + z * tilt, z); if (d < 0.1) { hit = true; break; } z -= Math.max(0.1, d * 0.78); }
      if (!hit) continue;
      const y = Y + z * tilt, m = igM, tone = igT, e = 0.4;
      depth[r * G.w + c] = z;
      const n = dmNorm([scene(x + e, y, z) - scene(x - e, y, z), scene(x, y + e, z) - scene(x, y - e, z), scene(x, y, z + e) - scene(x, y, z - e)]);
      const go = (v, q) => scene(x + v[0] * q, y + v[1] * q, z + v[2] * q);
      const ao = Math.max(0, Math.min(1, 0.15 + (go(n, 1.5) / 1.5 + go(n, 6) / 6) * 0.46));
      const kl = Math.max(0, dmDot(n, key));
      let sh = 1;
      if (kl > 0) for (let q = 1.4, i = 0; i < 12 && q < 44; i++) { const h = go(key, q); sh = Math.min(sh, Math.max(0, h * 6 / q)); if (sh <= 0.02) break; q += Math.max(1.3, h); }
      // Lichtschacht von oben, Widerschein des Golds von unten, dünne Kante im Rücken
      let k = (0.09 + kl * (0.22 + 0.78 * sh) * 0.86 + Math.max(0, dmDot(n, fill)) * 0.27 + Math.max(0, dmDot(n, rim)) * 0.1) * (0.32 + 0.68 * ao);
      const spec = Math.max(0, dmDot(dmNorm(dmV(key, [0, 0, 1])), n)) ** 26 * sh;
      const heat = o.heat ? o.heat(x, y, z, n) : 0, grit = dmNoise(x * 0.5 + z * 0.3 + 90, y * 0.5 + 40), th = (IG_BAYER[(r & 3) * 4 + (c & 3)] + 0.5) / 16 - 0.5;
      let ramp = IG_RAMP[m], ch;
      if (m === 'scale') {
        k = k * ((o.dark || 0.8) + grit * 0.1) + tone * (0.25 + k * 1.1) + spec * 0.2;
        const v = Math.abs(dmNoise(x * 0.085 + z * 0.07 + 11, y * 0.1 + 5) - 0.5);
        if (tone < -0.1 && v < 0.05) ch = v < 0.03 ? 'S' : 'T'; else if (v < 0.008) ch = 'S';
      } else if (m === 'belly') k = k * 1.12 + 0.05 + tone;
      else if (m === 'horn') k = k * 1.05 + 0.04 + tone + spec * 0.3;
      else if (m === 'tooth') k = k * 1.15 + 0.2 + tone + spec * 0.3;
      else if (m === 'skin') k = k * 1.2 + 0.06 + tone;
      else if (m === 'maw') k = k * 0.95 + 0.06 + tone;
      else if (m === 'wood') k = k * 0.7 + tone;
      else if (m === 'heap') k = k * 0.72 + tone * 0.4 + (n[1] > 0.8 ? 0.06 : 0);
      else if (m === 'gold') k = k * 1.25 + 0.12 + tone + spec * 0.7;
      else if (m === 'stone') k = k * (0.9 + grit * 0.16) + tone * (0.3 + k) + spec * 0.12;
      else if (m === 'chitin') k = k * 0.92 + tone * (0.3 + k) + spec * 0.6;
      else if (m === 'velvet') k = k * (0.78 + grit * 0.2) + tone * (0.3 + k);
      else if (m === 'flesh') k = k * (1.3 + grit * 0.16) + 0.08 + tone * (0.3 + k);
      else if (m === 'iron') k = k * 1.1 + 0.06 + tone * 0.8 + spec * 0.6;
      else if (m === 'nail') k = k * 0.95 + tone + spec * 0.6;
      else if (m === 'steel' || m === 'crow' || m === 'blood') k = k * 1.1 + 0.08 + tone * 0.8 + spec * 0.6;
      else if (m[0] === 'f' && m[1] === 'u') k = k * (1.12 + grit * 0.3) + 0.05 + tone * (0.4 + k);      // Fell der Ratten
      else if (m === 'pink') k = k * 1.1 + 0.14 + tone + spec * 0.3;
      else if (m === 'mask' || m === 'brass') k = k * 1.05 + 0.1 + tone + spec * 0.4;
      else if (m === 'cowl') k = k * 0.95 + 0.1 + tone;
      else if (m === 'soul') k = k * 1.15 + 0.3 + tone + spec * 0.3;
      else if (m === 'hide' || m === 'hair') k = k * 0.95 + 0.05 + tone;
      else if (m === 'kraken' || m === 'sucker') k = k * (m === 'sucker' ? 1.05 : 0.9) + (m === 'sucker' ? 0.1 : 0.05) + tone * (0.4 + k) + spec * 0.45;      // nasse Krakenhaut
      else if (m === 'coat') k = k * 0.98 + 0.07 + tone;
      else if (m === 'plank' || m === 'tang') k = k * 1.05 + 0.08 + tone;
      else if (IG_TON[m]) { const q = IG_TON[m]; k = k * q[0] + q[1] + tone * (q[2] + k * q[3]) + spec * q[4]; }
      if (m === 'ink') ch = 'k'; else if (m === 'ember') ch = 'x'; else if (m === 'eye') ch = 'y'; else if (m === 'glint') ch = 'Y';
      if (o.paint) { const q = o.paint(x, y, z, n, m, k); if (q) ch = q; }
      if (heat > 0 && !ch) {
        if (m === 'maw') { k += heat * 0.9; if (k > 0.72) { ramp = 'oOQ'; k = (k - 0.72) * 1.5; } } else k += heat * 0.3;
      }
      if (!ch) ch = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(Math.max(0, Math.min(0.999, k)) * ramp.length + th * 0.75)))];
      G.d[r * G.w + c] = ch;
    }
    // Kontur außen; innen eine dunkle Linie, wo ein Teil deutlich vor dem nächsten liegt
    const src = G.d.slice(), dark = { 6: '3', 5: '2', 4: '1', 3: '1', 2: '0', 1: '0', f: 'c', e: 'b', d: 'b', c: 'a', b: 'a', W: 'i', l: 'h', j: 'h', i: 'g', h: 'g', q: 'n', p: 'm', n: 'm', D: 'B', C: 'A', v: 't', u: 's', t: 's' };
    for (let r = 0; r <= last; r++) for (let c = 0; c < G.w; c++) {
      const i = r * G.w + c, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (c + a < 0 || c + a >= G.w || r + b < 0 || r + b > last ? -1 : i + a + b * G.w)).filter((q) => q >= 0);
      if (src[i] === null) { if (nb.some((q) => src[q] !== null)) G.d[i] = o.edge ? o.edge(c - G.ox, G.oy - r) : 'k'; } else if (nb.some((q) => depth[q] - depth[i] > gap)) G.d[i] = (o.inner && o.inner[src[i]]) || dark[src[i]] || src[i];
    }
  }

  /* ---- Haupt ---- Raum der Form: x zur Schnauze, y nach oben, z zur Seite (gespiegelt); Kiefergelenk im Ursprung */
  // Bogen durch drei Punkte [x, y, z], Halbmesser r0 → r1
  const igArc = (A, B, C, r0, r1, n) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n, w = 1 - q; return [0, 1, 2].map((a) => A[a] * w * w + B[a] * 2 * w * q + C[a] * q * q).concat(r0 + (r1 - r0) * Math.pow(q, 1.25)); });
  const IG_HORNS = [
    { p: igArc([-2, 23, 9], [-46, 38, 24], [-84, 62, 17], 6.6, 0.4, 7), ring: 7 },      // Haupthörner
    { p: igArc([-12, 14, 14], [-34, 17, 27], [-54, 27, 28], 4.2, 0.3, 4), ring: 7 },
    { p: igArc([-10, 3, 16], [-26, 1, 27], [-42, 3, 29], 3.2, 0.3, 3), ring: 0 },
    { p: igArc([-6, -7, 15], [-18, -13, 22], [-29, -15, 23], 2.6, 0.3, 3), ring: 0 },
    { p: [[34, 18, 9, 2.4], [28, 25, 12, 0.3]], ring: 0 }, { p: [[24, 23, 12, 2.8], [15, 32, 16, 0.3]], ring: 0 },                 // Brauendornen
  ];
  const IG_CREST = [[73, 11, 4.2, 63, 30], [60, 13, 2.6, 53, 22], [48, 16, 2.2, 42, 23], [12, 27, 2.8, 3, 37], [0, 27, 3, -10, 37], [-11, 23, 3, -22, 32]];
  // Zähne: [x, z, Länge, Halbmesser]; der Oberkiefer greift außen über den Unterkiefer
  const IG_UP = [[80, 4, 7, 1.7], [74, 6.4, 12, 2.3], [67, 7.4, 6, 1.5], [60, 8.4, 9, 1.9], [53, 9.4, 5, 1.4], [46, 10.2, 7.5, 1.7], [39, 11, 5, 1.4], [32, 11.8, 6, 1.5], [25, 12.6, 4, 1.3]];
  const IG_LOW = [[77, 3.4, 9, 1.9], [70, 5, 5, 1.4], [63, 6, 7, 1.6], [56, 7, 4.5, 1.3], [49, 8, 6, 1.5], [42, 8.8, 4, 1.2], [35, 9.6, 5, 1.3], [28, 10.4, 3.5, 1.2]];
  /** o: { pitch (Schnauze hebt sich, rad), jaw (Unterkiefer sinkt, rad), yaw (zum Betrachter gedreht), fire (Glut im Rachen 0…1),
         lid (Auge 0 offen … 1 zu), tongue (hängt heraus), dim (erloschen) } */
  function ignarethHead(G, o = {}) {
    const yaw = o.yaw === undefined ? 0.4 : o.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw), P = igTurn(-(o.pitch || 0)), J = igTurn(o.jaw || 0), jaw = o.jaw || 0, lid = o.lid || 0;
    const toModel = (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, [a, b] = P(X, y); return [a, b, Z]; };
    const scene = (vx, vy, vz) => {
      const [x, y, zz] = toModel(vx, vy, vz), z = Math.abs(zz);
      igD = 1e3; igM = 'scale'; igT = 0;
      // Oberkopf
      let d = igBall(x + 2, y - 12, z, 23, 16, 16);
      d = igJoin(d, igCap(x, y, z, [12, 10, 0, 14], [76, 5, 0, 8.4]), 7);
      d = igJoin(d, igBall(x - 78, y - 6, z, 10, 7.4, 9), 4);
      d = igJoin(d, igCap(x, y, z, [50, 12, 6, 2], [31, 19, 12.4, 3.4]), 2.4);
      d = igJoin(d, igCap(x, y, z, [31, 19, 12.4, 3.4], [8, 24, 14.4, 5]), 2.4);
      d = igJoin(d, igCap(x, y, z, [52, 3, 9.4, 2.6], [4, 5, 15, 6]), 4);                         // Jochbein
      d = igJoin(d, igCap(x, y, z, [82, 1.4, 6, 1.8], [26, 1.2, 12.4, 2.2]), 1.6);                 // Lefze
      d = igJoin(d, igBall(x + 16, y - 3, z, 18, 17, 15), 8);                                     // Nacken
      d = igCarve(d, igBall(x - 25, y - 13.4, z - 15, 9, 4.6, 6.4), 1.4);
      d = igCarve(d, igBall(x - 85, y - 9, z - 6.4, 3.8, 2.2, 3), 1);
      d = igCarve(d, igBall(x - 52, y - 8.6, z - 14, 13, 2.2, 3.4), 2);                            // Furche an der Schnauze
      if (x > 4) d = igCarve(d, igBall(x - 44, y + 6.4, z, 42, 7, 9.6), 1.4);                     // Gaumen
      let tone = 0, mat = 'scale';
      const low = x > 4 && y < 1.4 && z < 11.2 - x * 0.055;
      if (d < 2) {
        if (low) { mat = 'maw'; tone = Math.sin(x * 0.9) * 0.08; }
        else if (y < 2.6 && x > 22) { mat = 'skin'; tone = 0.05; }
        else {
          const a = Math.atan2(z, y - 5), big = x > 30 && a < 0.62;
          tone = big ? igScales(x / 9, a * 1.3 + 0.5) : igScales(x / 6.6, a * (x > 40 ? 1.7 : 2.5));
        }
      }
      igPut(d * 0.86, mat, tone);
      // Auge unter dem Brauenwulst: Schlitzpupille, Lid
      const ex = x - 25, ey = y - 13.2, ez = z - 10.2, eb = dmLen(ex * 0.78, ey, ez) - 4.6;
      if (eb < igD) {
        const cut = 1.9 - lid * 4.6, up = ey + ex * 0.34;
        if (up > cut || lid >= 1) igPut(eb - 0.35, 'skin', up > cut && up < cut + 1 ? -0.2 : 0.02);
        else if (Math.abs(ex - 1) < 0.8) igPut(eb, 'ink');
        else igPut(eb, ey > -1.4 && Math.abs(ex - 1) < 2.4 ? 'glint' : 'eye');
      }
      // Hörner mit Ringwülsten, die Spitzen heller; Krone eines Königs steckt am vorderen Haupthorn
      for (let h = 0; h < IG_HORNS.length; h++) {
        const H = IG_HORNS[h], A = H.p[0], E = H.p[H.p.length - 1];
        const far = dmLen(x - (A[0] + E[0]) / 2, y - (A[1] + E[1]) / 2, z - (A[2] + E[2]) / 2) - dmLen(A[0] - E[0], A[1] - E[1], A[2] - E[2]) / 2 - 9;
        if (far > igD) continue;
        igPut(igChain(x, y, z, H.p, H.ring) * 0.9, 'horn', dmLen(x - A[0], y - A[1], z - A[2]) * 0.004 - 0.12 + (H.ring ? Math.sin(dmLen(x - A[0], y - A[1], z - A[2]) * 0.78) * 0.09 : 0));
      }
      if (zz > 0) {
        const c = [-30, 34, 17.2], t = dmNorm([-41, 18, 5]), w = [x - c[0], y - c[1], z - c[2]], a = dmDot(w, t), q = dmV(w, t, -a), rr = dmLen(...q), ph = Math.atan2(q[2], dmDot(q, dmNorm([0.4, 0.91, 0])));
        const spike = Math.max(0, 1 - Math.abs(((ph / Math.PI * 3.5 + 7.5) % 1) - 0.5) * 2.4) * 8;
        igPut(Math.max(Math.abs(rr - 7.6 - a * 0.22) - 0.8, a - 1.4 - spike, -3.4 - a) * 0.5, 'gold', Math.abs(a - 0.6) < 0.7 ? -0.3 : 0);
      }
      // Dornen auf Schnauze und Scheitel
      for (const [bx, by, br, tx, ty] of IG_CREST) igPut(igCap(x, y, z, [bx, by, 0, br], [tx, ty, 0, 0.3]) * 0.9, 'horn', -0.06);
      // Kamm: Haut zwischen den Wangendornen
      if (x < 2 && x > -46) {
        const s1 = [-10, 13, 14], s2 = [-46, 22.5, 28], s3 = [-9, 2, 15.5], s4 = [-37, 2, 28.6], s5 = [-6, -8, 14.5], s6 = [-26, -14.5, 22.6], m1 = [-29, 9, 24], m2 = [-22, -6.5, 22];
        for (const [a, b, c] of [[s1, s2, m1], [s1, m1, s3], [s3, m1, s4], [s3, s4, m2], [s3, m2, s5], [s5, m2, s6]]) igPut(igSheet(x, y, z, a, b, c, 0.55) * 0.9, 'skin', Math.sin(Math.atan2(y - 3, x - 6) * 26) * 0.07);
      }
      for (const [tx, tz, l, r] of IG_UP) if (Math.abs(x - tx) < igD + 4) igPut(igCap(x, y, z, [tx, 1.6, tz, r], [tx - 1.8 - l * 0.12, 0.6 - l, tz + 0.3, 0.25]) * 0.92, 'tooth', (0.6 - y) / l * 0.2 - 0.12);
      // Unterkiefer
      const [jx, jy] = J(x, y);
      let j = igCap(jx, jy, z, [-1, -4, 12.6, 6.6], [26, -9.5, 9.6, 5]);
      j = igJoin(j, igCap(jx, jy, z, [26, -9.5, 9.6, 5], [74, -6.4, 4.2, 3.6]), 3);
      j = igJoin(j, igBall(jx - 76, jy + 7, z, 8, 4.8, 6.6), 3);
      j = igJoin(j, igBall(jx - 34, jy + 9.4, z, 40, 4.2, 8.4), 3);
      j = igJoin(j, igBall(jx + 6, jy + 7, z, 17, 10, 11), 6);
      if (jx > 6) j = igCarve(j, igBall(jx - 44, jy + 1.6, z, 39, 5, 7), 1.4);
      if (j < igD) {
        const inn = jx > 5 && z < 10.4 - jx * 0.07 && jy > -7.4, lip = jy > -4.6 && jx > 16 && jx < 74;
        const under = jy < -9 + Math.max(0, jx - 30) * 0.07;
        igPut(j * 0.86, inn ? 'maw' : lip ? 'skin' : under ? 'belly' : 'scale', inn ? 0 : lip ? 0 : under ? (((jx / 5.4) % 1 + 1) % 1 < 0.22 ? -0.26 : 0.03) : igScales(jx / 6.6, jy * 0.17 + 9));
      }
      for (const [tx, tz, l, r] of IG_LOW) if (Math.abs(jx - tx) < igD + 4) igPut(igCap(jx, jy, z, [tx, -4.6, tz, r], [tx - 1, -4.2 + l, tz + 0.2, 0.25]) * 0.92, 'tooth', (jy + 4) / l * 0.2 - 0.14);
      for (const [bx, tx, ty] of [[64, 56, -20], [50, 41, -20], [34, 24, -21]]) igPut(igCap(jx, jy, z, [bx, -9.6, bx > 60 ? 0 : 5, 2.2], [tx, ty, bx > 60 ? 0 : 7, 0.3]) * 0.9, 'horn', -0.04);
      // Zunge
      if (jaw > 0.12 || o.tongue) {
        const w = o.tongue || 0, T = w ? [[10, -4, 0, 4.4], [50, -2.4, 3, 4], [72, -2, 9, 3], [80, -12, 11, 1.6]] : [[10, -5, 0, 4.6], [36, -2 + jaw * 4, 0, 4.2], [58, 1 + jaw * 8, 0, 3], [72, -1 + jaw * 12, 0, 1]];
        const zt = w ? zz : z;
        for (let i = 0; i < 3; i++) { const v = igCap(jx, jy, zt, T[i], T[i + 1]); igPut(v * 0.9, 'maw', zt * zt < 1.2 ? 0.1 : 0.26); }
      }
      return igD;
    };
    // Glut: am hellsten tief im Schlund, färbt Zähne und Lefzen von innen
    const heat = o.fire ? (vx, vy, vz) => {
      const [x, y, z] = toModel(vx, vy, vz);
      if (x < 2 || Math.abs(z) > 13) return 0;
      const mid = -Math.tan(jaw * 0.5) * x, off = Math.abs(y - mid) / (4 + x * 0.42);
      return o.fire * Math.max(0, 1.12 - x / 84) * Math.max(0, 1.25 - off * 0.6);
    } : null;
    igRender(G, { scene, near: 62, far: -62, heat });
  }
  FRAMES.ignarethhead = {
    shut: (G) => ignarethHead(G, { jaw: 0.02 }),
    shut1: (G) => ignarethHead(G, { jaw: 0.06, pitch: 0.03 }),
    blink: (G) => ignarethHead(G, { jaw: 0.02, lid: 1 }),
    snarl: (G) => ignarethHead(G, { jaw: 0.24, pitch: 0.06, lid: 0.25 }),
    open: (G) => ignarethHead(G, { jaw: 0.42, pitch: 0.1, fire: 0.75, lid: 0.2 }),
    breath: (G) => ignarethHead(G, { jaw: 0.64, pitch: 0.24, fire: 1.05, lid: 0.35 }),
    breath1: (G) => ignarethHead(G, { jaw: 0.68, pitch: 0.27, fire: 1.2, lid: 0.35 }),
    rear: (G) => ignarethHead(G, { jaw: 0.3, pitch: 0.42, fire: 0.8 }),
    lob: (G) => ignarethHead(G, { jaw: 0.66, pitch: 0.46, fire: 1.2, lid: 0.3 }),
    bite: (G) => ignarethHead(G, { jaw: 0.62, pitch: 0.26, lid: 0.15 }),
    daze: (G) => ignarethHead(G, { jaw: 0.12, pitch: 0.02, yaw: 0.5, lid: 0.72, tongue: 1 }),
    daze1: (G) => ignarethHead(G, { jaw: 0.16, pitch: 0.05, yaw: 0.5, lid: 1, tongue: 1 }),
    dead: (G) => ignarethHead(G, { jaw: 0.2, pitch: 0.03, yaw: 0.5, lid: 1, tongue: 1 }),
  };

  /* ---- Halsring ---- R = Halbmesser, a = Richtung zum Haupt; ein Band von 9 Pixeln bleibt sichtbar, den Rest deckt der nächste */
  const IG_NECK = { sizes: [17, 19.5, 22, 24.5, 27], from: -75, step: 15, n: 13, band: 9 };
  function ignarethRing(G, R, deg) {
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), k = R / 21, back = -8.5;
    const scene = (x, y, z) => {
      const s = x * ca + y * sa, d = -x * sa + y * ca, phi = Math.atan2(z, d), ap = Math.abs(phi), rad = Math.sqrt(d * d + z * z * 1.3);
      igD = 1e3; igM = 'scale'; igT = 0;
      const u = (s - back) / 4.5, belly = ap > 2.05;
      const v = phi * 2.6 + 20, b = v + 0.5 - Math.floor(v + 0.5) - 0.5, lip = belly ? 0 : 9.9 * b * b * 0.8;      // hinterer Rand in Schuppenbögen
      const r = R * (1.06 - (s - back) * 0.009) + (belly ? 0.7 : 0);
      const shade = s > back + IG_NECK.band - 2.2 ? -0.16 : 0;      // Schatten des nächsten Rings
      const tone = belly ? (s < back + 1.4 ? 0.2 : ap < 2.2 ? -0.3 : 0.02) + shade : igScales(u, v - 0.5) + shade;
      igPut(Math.max(rad - r, back + lip - s, s - 9) * 0.8, belly ? 'belly' : 'scale', tone);
      const cone = (f, l, w) => { const n = [-sa * Math.cos(f), ca * Math.cos(f), Math.sin(f) * 0.88], A = [n[0] * R * 0.92 + ca * -1, n[1] * R * 0.92 + sa * -1, n[2] * R * 0.92]; igPut(igCap(x, y, z, [...A, w], [A[0] + n[0] * l - ca * 8 * k, A[1] + n[1] * l - sa * 8 * k, A[2] + n[2] * l, 0.3]) * 0.9, 'horn', -0.04); };
      cone(0, 13 * k, 3.2 * k); cone(0.75, 6 * k, 2 * k); cone(-0.75, 6 * k, 2 * k);
      return igD;
    };
    // zwischen den Ringen keine schwarze Kontur, nur an Rücken und Bauch
    igRender(G, { scene, near: 40, far: -40, dark: 0.68, edge: (x, y) => { const s = x * ca + y * sa, d = -x * sa + y * ca; return (s < back + 2 || s > 8) && Math.abs(d) < R * 0.96 ? '0' : 'k'; } });
  }
  FRAMES.ignarethneck = {};
  IG_NECK.sizes.forEach((R, g) => { for (let i = 0; i < IG_NECK.n; i++) FRAMES.ignarethneck[`g${g}a${i}`] = (G) => ignarethRing(G, R, IG_NECK.from + i * IG_NECK.step); });

  /* ---- Arm und Pranke ---- up = 0 … 1 erhoben; flat = aufgeschlagen, curl = Zehen greifen */
  function ignarethPaw(G, o = {}) {
    const up = o.up || 0, py = 9 + up * 80, spread = o.flat ? 1.35 : 1 + up * 0.25, droop = up * 0.9, W = igTurn(up * 0.35);
    const Sh = [-112, 70, -6, 31], El = [-62 + up * 6, 58 + up * 44, 6, 19], Wr = [-17, py + 10 + up * 2, 0, 11.5];
    const toes = [-17, -6, 6, 18].map((z, i) => {
      const zz = z * spread, len = i === 0 || i === 3 ? 0.86 : 1, lift = o.flat ? -1.5 : o.curl && i > 1 ? 4 : 1.5;
      const q = (a, b) => W(a, b).map((v, j) => v + (j ? py : 0));
      const A = q(2, 3), B = q(2 + 16 * len, 8 + lift * 1.4 - droop * 2), C = q(2 + 27 * len, 0.5 - droop * 5), D = q(2 + 39 * len, 2.5 - droop * 9), E = q(2 + 51 * len, -8 - droop * 17);
      return { skin: [[...A, z * 0.6, 7], [...B, zz, 5.6], [...C, zz * 1.12, 4.4]], claw: igArc([...C, zz * 1.12], [...D, zz * 1.2], [...E, zz * 1.22], 4, 0.3, 4) };
    });
    const armTone = (x, y, z, A, B) => {      // Schuppen um die Kapsel, Reihen zur Schulter hin
      const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), s = ((x - A[0]) * dx + (y - A[1]) * dy) / l, d = ((y - A[1]) * dx - (x - A[0]) * dy) / l;
      return [s, Math.atan2(z - A[2], d)];
    };
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'scale'; igT = 0;
      const d1 = igCap(x, y, z, Sh, El), d2 = igCap(x, y, z, El, Wr), pb = igBall(x + 1, y - py - 3, z, 19, 11, 17);
      let d = igJoin(igJoin(d1, d2, 5), pb, 7);
      if (d < 2) {
        const near2 = d2 < d1, [s, ph] = near2 ? armTone(x, y, z, El, Wr) : armTone(x, y, z, Sh, El), in2 = Math.abs(ph) > 2.25;
        igPut(d * 0.86, in2 ? 'belly' : 'scale', in2 ? (((s / 7) % 1 + 1) % 1 < 0.2 ? -0.28 : 0) : igScales(s / (near2 ? 6 : 8.5), ph * (near2 ? 2.1 : 2.6) + 9));
      } else igPut(d * 0.86, 'scale');
      // Ellbogendornen und Kamm auf dem Unterarm
      for (const [t, l, w] of [[0.02, 22, 5], [0.28, 14, 3.8], [0.52, 10, 3]]) {
        const bx = lerp(El[0], Wr[0], t) + 5, by = lerp(El[1], Wr[1], t) + lerp(El[3], Wr[3], t) * 0.95;
        igPut(igCap(x, y, z, [bx, by, 4, w], [bx - l * 0.8, by + l * 0.75, 6, 0.3]) * 0.9, 'horn', -0.05);
      }
      // Goldreif am Handgelenk
      { const t = dmNorm([Wr[0] - El[0], Wr[1] - El[1], 0]), c = [Wr[0] - t[0] * 9, Wr[1] - t[1] * 9, 2], w = [x - c[0], y - c[1], z - c[2]], a = dmDot(w, t), rr = dmLen(...dmV(w, t, -a));
        igPut(Math.max(Math.abs(rr - 13.4) - 1.1, Math.abs(a) - 3.2) * 0.8, 'gold', Math.abs(a) < 0.7 ? -0.3 : 0); }
      for (const T of toes) {
        const t = igChain(x, y, z, T.skin);
        if (t < igD) igPut(t * 0.9, 'scale', igScales((x + 200) / 4.6, (y - py) * 0.13 + z * 0.11 + 9) * 0.8);
        igPut(igChain(x, y, z, T.claw) * 0.9, 'horn', 0.06 - Math.max(0, x - T.claw[0][0]) * 0.012);
      }
      { const A = W(-12, 0), B = W(-22, -2 - droop * 6), C = W(-27, -8 - droop * 9); igPut(igChain(x, y, z, [[A[0], A[1] + py, 9, 4.6], [B[0], B[1] + py, 13, 3], [C[0], C[1] + py, 14, 0.3]]) * 0.9, 'horn', -0.08); }
      return igD;
    };
    igRender(G, { scene, near: 52, far: -48, tilt: 0.3, ground: true, dark: 0.68 });
  }
  FRAMES.ignarethpaw = { rest: (G) => ignarethPaw(G), rest1: (G) => ignarethPaw(G, { curl: true }) };
  for (let i = 1; i <= 8; i++) FRAMES.ignarethpaw['up' + i] = (G) => ignarethPaw(G, { up: i / 8 });
  FRAMES.ignarethpaw.slam = (G) => ignarethPaw(G, { flat: true });

  /* ---- Höhlenmaul und Hort ---- */
  PAL.ignarethden = { ...IG_PAL,
    0: '#0b0608', 1: '#1b1013', 2: '#31201d', 3: '#4e3425', 4: '#75502f', 5: '#a8783e', 6: '#e2b060',      // Fels im Goldlicht
    m: '#100609', n: '#1f0c0d', p: '#361612', q: '#54241a' };                                             // ihr Leib im Dunkel
  Object.assign(GRID, { ignarethden: [170, 250, 96, 242] });
  function ignarethCave(G) {
    const edge = (y) => 9 + (dmNoise(y * 0.045, 3) - 0.5) * 20 + (dmNoise(y * 0.16, 9) - 0.5) * 7 + Math.max(0, y - 130) ** 2 * 0.0036;
    // Maul der Höhle: gezackter Rand, oben Tropfsteine wie Zähne
    const hole = (x, y) => {
      const dx = (x + 42) / 41, dy = (y - 88) / 62, a = Math.atan2(dy, dx), l = Math.hypot(dx, dy) - 1 + (dmNoise(a * 2.4 + 9, 4) - 0.5) * 0.2 + (dmNoise(a * 8 + 30, 7) - 0.5) * 0.1;
      let v = l * 42;
      for (const [sx, len, w] of [[-70, 26, 6], [-54, 38, 7], [-39, 24, 5], [-27, 31, 5.5], [-15, 17, 4]]) {
        const top = 88 + 62 * Math.sqrt(Math.max(0, 1 - ((sx + 42) / 41) ** 2)) + 4, q = (top - y) / len;
        if (q > -0.3 && q < 1) v = Math.max(v, w * (1 - Math.max(0, q)) - Math.abs(x - sx - Math.sin(y * 0.3) * 0.7));
      }
      return v;
    };
    const height = (x, y) => {
      const u = Math.min(1, Math.max(0, (edge(y) - x) / 34)), rnd = Math.sqrt(1 - (1 - u) * (1 - u)) * 20, h = hole(x, y);
      const strata = Math.abs(((y + x * 0.22 + dmNoise(x * 0.05, y * 0.05) * 22) / 15 % 1 + 1) % 1 - 0.5) * 7;
      return rnd + strata + dmNoise(x * 0.09 + 5, y * 0.07) * 13 + dmNoise(x * 0.27, y * 0.22 + 8) * 5 + Math.max(0, 1 - Math.abs(h - 5) / 6) * 5 - Math.max(0, 3 - h) * 3;
    };
    const L = dmNorm([0.55, 0.62, 0.5]), F = dmNorm([0.4, -0.75, 0.45]);
    for (let r = 0; r <= G.oy; r++) for (let c = 0; c < G.w; c++) {
      const x = c - G.ox, y = G.oy - r;
      if (x > edge(y)) continue;
      const th = (IG_BAYER[(r & 3) * 4 + (c & 3)] + 0.5) / 16 - 0.5, h = hole(x, y), i = r * G.w + c;
      if (h < 0) {      // im Dunkel ruht ihr Leib: eine Windung mit Schuppen, unten vom Gold beschienen
        const dx = x + 66, dy = y - 44, rr = Math.hypot(dx, dy * 1.1), sc = igScales(rr / 7, Math.atan2(dy, dx) * 7 + 20);
        const k = Math.max(0, Math.min(1, (h + 26) / 26)) * 0.12 + (rr < 58 ? (0.3 + sc * 1.1 + Math.max(0, 1 - rr / 58) * 0.35) * Math.max(0, 1 - y / 110) * 1.5 : 0);
        const lv = Math.floor(k * 5 + th * 0.8 + 0.2);
        G.d[i] = lv <= 0 ? 'k' : 'mnpq'[Math.min(3, lv - 1)];
        continue;
      }
      const H = height(x, y), n = dmNorm([H - height(x + 1, y), H - height(x, y + 1), 1.3]);
      let sh = 1;
      for (let q = 2; q < 22; q += 2) sh = Math.min(sh, 1 - Math.max(0, height(x + L[0] * q, y + L[1] * q) - H - q * 0.85) * 0.2);
      let k = 0.05 + Math.max(0, dmDot(n, L)) * (0.25 + 0.75 * Math.max(0, sh)) * 0.62 + Math.max(0, dmDot(n, F)) * 0.36 * Math.max(0.1, 1 - y / 190);
      k *= 0.62 + 0.38 * Math.max(0, 1 - y / 240) + (edge(y) - x < 3 ? 0.35 : 0);
      let ch = '0123456'[Math.max(0, Math.min(6, Math.floor(Math.max(0, Math.min(0.999, k)) * 7 + th * 0.8)))];
      // Goldadern, Krallenspuren
      const ore = Math.abs(dmNoise(x * 0.06 + 60, y * 0.045 + 3) - 0.5);
      if (ore < 0.02 && dmNoise(x * 0.05 + 7, y * 0.05 + 70) > 0.6 && dmHash(x, y) > 0.3) ch = k > 0.4 ? 'v' : k > 0.2 ? 'u' : 't';
      for (let j = 0; j < 4; j++) { const cx = -2 + j * 4.5 - (y - 176) * 0.32; if (y > 160 - j * 3 && y < 196 - j * 4) { if (Math.abs(x - cx) < 1) ch = '0'; else if (Math.abs(x - cx + 1.5) < 0.6) ch = '5'; } }
      if (h < 1.2) ch = '0';
      G.d[i] = ch;
    }
    const src = G.d.slice();
    for (let r = 0; r <= G.oy; r++) for (let c = 1; c < G.w - 1; c++) { const i = r * G.w + c; if (src[i] === null && (src[i - 1] !== null || (r > 0 && src[i - G.w] !== null) || (r < G.oy && src[i + G.w] !== null))) G.d[i] = 'k'; }
  }
  // Hort vor der Höhle: Münzhang, darin Kelch, Truhe, Schwert und der Schädel eines Königs
  function ignarethHoard(G) {
    const top = (x) => 17 / (1 + Math.exp((x + 8) / 11)) + 4 + 4 * Math.exp(-(((x - 2) / 12) ** 2)) + (dmNoise(x * 0.12, 5) - 0.5) * 5;
    const box = (x, y, z, w, h, d) => { const a = Math.abs(x) - w, b = Math.abs(y) - h, c = Math.abs(z) - d; return Math.min(Math.max(a, b, c), 0) + dmLen(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)); };
    const rot = igTurn(-0.28), blade = igTurn(-1.12);
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'gold'; igT = 0;
      const h = top(x) - z * 0.45 - (x > 14 ? (x - 14) * 0.4 : 0);
      igPut((y - h) * 0.66, 'heap', (dmNoise(x * 0.16, z * 0.3 + y * 0.3 + 30) - 0.5) * 0.5);
      { const [a, b] = rot(x + 47, y - 21); igPut(box(a, b, z - 2, 13, 7, 8) - 0.8, 'wood', Math.abs(Math.abs(a) - 8) < 1.4 ? 0.3 : ((b + 20) % 4 < 1 ? -0.2 : -0.1)); igPut(Math.max(dmLen(0, b - 7, z - 2) - 8.6, Math.abs(a) - 14, 7 - b), 'wood', Math.abs(Math.abs(a) - 8) < 1.6 ? 0.35 : -0.06); igPut(box(a, b - 4, z - 10.6, 2, 2.6, 1), 'gold', 0.1); }
      { const a = x + 23, b = y - 16, q = Math.hypot(a - b * 0.22, z - 3), prof = b > 9 ? 3 + Math.sqrt(Math.max(0, b - 9)) * 1.9 : b < 1.5 ? 5 - b : 1.3 + (Math.abs(b - 5) < 1.2 ? 1.2 : 0); igPut(Math.max(q - prof, b - 18, -b) * 0.6, 'gold', 0.12); }
      { const a = x + 3, b = y - 10, c = z - 5; igPut(igJoin(igBall(a, b - 2, c, 8.4, 7.4, 7), igBall(a - 3.6, b + 5, c, 5.2, 4.6, 4.6), 2), 'tooth', -0.14);
        igPut(igBall(a - 2.6, b - 1.2, c - 6, 2.3, 2, 2.4), 'ink'); igPut(igBall(a - 7.4, b - 1, c - 3, 1.8, 1.9, 2.4), 'ink'); igPut(igBall(a - 6, b + 3.2, c - 4, 1, 1.4, 1.6), 'ink');
        const rr = Math.hypot(a + 1, c), ph = Math.atan2(c, a + 1); igPut(Math.max(Math.abs(rr - 7.8) - 0.9, b - 8 - Math.max(0, Math.cos(ph * 6)) * 6, 5.4 - b) * 0.6, 'gold', 0.1); }
      { const [a, b] = blade(x + 34, y - 14); igPut(Math.max(Math.abs(b) - 1.7 + Math.max(0, a - 24) * 0.4, -a, a - 29, Math.abs(z - 4) - 0.8) * 0.8, 'tooth', b > 0 ? 0.1 : -0.25); }
      return igD;
    };
    igRender(G, { scene, near: 70, far: -30, ground: true });
    // Münzen: helle Scheiben mit Schatten, oben dichter; dazwischen Edelsteine
    const heap = (x, y) => { const i = (G.oy - y) * G.w + x + G.ox; return i >= 0 && 'zstu'.includes(G.d[i] || '-'); };
    for (let i = 0; i < 620; i++) {
      const x = Math.floor(-96 + dmHash(i, 1) * 125), y = Math.floor(top(x) + 6 - dmHash(i, 2) ** 1.6 * 36), b = dmHash(i, 3);
      if (y < 1 || !heap(x, y) || !heap(x + 1, y) || !heap(x, y - 1) || !heap(x + 1, y - 1)) continue;
      const lit = y > top(x) * 0.5 ? b > 0.3 : b > 0.75;
      G.set(x, -y, lit ? 'v' : 'u'); G.set(x + 1, -y, 'u'); if (b > 0.5 && heap(x + 2, y)) G.set(x + 2, -y, 't'); G.set(x, -y + 1, 's'); G.set(x + 1, -y + 1, 's');
    }
    for (const [x, y, a, b] of [[-30, 8, 'C', 'D'], [-13, 5, 'C', 'D'], [12, 3, 'C', 'D'], [-62, 9, 'C', 'D']]) { G.set(x, -y, a); G.set(x + 1, -y, b); G.set(x, -y - 1, b); G.set(x + 1, -y - 1, 'W'); }
  }
  FRAMES.ignarethden = { back: (G) => ignarethCave(G), front: (G) => ignarethHoard(G) };

  /* =========================================================
     Blutgötze (v0.10.9) – als räumliche Form berechnet wie Ignareth (igRender), verwandt mit dem gestürzten Haupt der Kulisse
     (fallenDist in js/backdrops.js): gehörnter, bärtiger Götze auf einem Sockel mit Blutrunen, im Maul brennt ein Ofen.
     idol = Sockel, Rumpf, Haupt und hinterer Arm (Fußpunkt = Boden), idolarm = vorderer Arm (Ankerpunkt = Schulter).
     Feste Punkte, auf die js/bosses.js und js/bossart.js bauen: Augen (±16, 163), Siegel (0, 84), Schulter (50, 116), Hände in FRAMES
     ========================================================= */
  const IDOL_PAL = {
    k: '#08060a', 0: '#110c13', 1: '#201924', 2: '#352c39', 3: '#4f4452', 4: '#6d5f6e', 5: '#928388', 6: '#c4b0aa',       // Stein
    g: '#1e130f', h: '#432e22', i: '#76563c', j: '#a98a62', l: '#dcc69c', W: '#f4ead0', w: '#b8a888',                     // Horn, Hauer
    A: '#160507', B: '#3a0a0a', C: '#741810', D: '#b8381a', o: '#ec6a22', O: '#ffa83a', Q: '#fff0b0',                       // Glutmaul
    s: '#1e110d', t: '#432616', u: '#6e4424', v: '#a87840',                                                             // Bronze
    R: '#9c1a1a', r: '#5c0e12', G: '#ff5a2a', T: '#c22a1a', Y: '#ffd34a', S: '#0a0508', y: '#ff3a2a', c: '#120a0e',
    f: '#a8300e', F: '#ff9a3a', V: '#434a3a', b: '#2f362b', a: '#1c211b',
  };
  PAL.idol = IDOL_PAL; PAL.idolarm = IDOL_PAL;
  Object.assign(GRID, { idol: [250, 250, 115, 242], idolarm: [200, 260, 80, 120] });
  // Blutrunen (5×7)
  const IDOL_RUNES = [
    ['r...r', '.r.r.', '..r..', '.rrr.', '..r..', '.r.r.', 'r...r'],
    ['rrrrr', 'r....', 'rrrr.', 'r....', 'r....', 'r..r.', 'rrrr.'],
    ['..r..', '.rrr.', 'r.r.r', '..r..', '..r..', '.r.r.', 'r...r'],
  ];
  const IDOL_EYE = [16, 163, 9.5, 5.8];
  // Hörner: gespiegelt; das der abgewandten Seite bricht in Phase 2
  const IDOL_HORN = [[28, 176, -2, 10.5], [47, 180, -6, 9.4], [64, 190, -5, 7.4], [73, 206, 0, 5.2], [71, 221, 5, 3], [63, 232, 8, 0.4]];
  const IDOL_FANGS = [[4, 144.5, 138, 2], [10, 144, 135, 2.4], [16, 143, 139, 1.8], [6.5, 131, 135.5, 1.9], [12.5, 131.5, 141, 2.8]];      // [x, y Wurzel, y Spitze, Halbmesser]
  const idolBox = (x, y, z, hx, hy, hz, r) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; return dmLen(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };
  // Fugen zwischen den Blöcken, aus denen er gemauert ist: Aufhellung
  const idolJoint = (x, y, bw, bh) => { const row = Math.floor(y / bh), u = x / bw + (row & 1) * 0.5, ey = y - row * bh, ex = (u - Math.floor(u)) * bw; return ey < 1 || ex < 1 ? -0.2 : ey > bh - 1.2 ? 0.08 : (dmHash(Math.floor(u) + 9, row + 70) - 0.5) * 0.1; };
  // Risse der Phase 2 als Linienzüge: Glut in der Mitte, dunkler Rand, zu den Enden hin dünner
  const IDOL_CRACKS = [
    [[-31, 124], [-22, 108], [-32, 92], [-21, 74], [-27, 57]], [[-32, 92], [-41, 84], [-39, 73]], [[37, 120], [27, 101], [39, 84], [31, 66], [36, 57]], [[27, 101], [17, 105]],
    [[6, 181], [12, 175], [10, 169]], [[-29, 159], [-22, 150], [-27, 141]], [[27, 152], [21, 145], [25, 134], [18, 122]], [[-10, 200], [-4, 194], [-8, 190]],
    [[-66, 129], [-55, 120], [-61, 109], [-52, 103]], [[48, 134], [56, 122], [51, 113], [66, 104]], [[-77, 96], [-71, 84], [-78, 74]],
    [[-60, 34], [-50, 20], [-57, 9], [-52, 0]], [[44, 34], [54, 18], [47, 7], [52, 0]], [[54, 18], [66, 13]], [[-6, 32], [-12, 19], [-4, 9]],
  ];
  function idolVein(x, y) {
    let best = 9, wide = 0;
    const X = x + (dmNoise(y * 0.45, x * 0.1 + 4) - 0.5) * 4.4, Y = y + (dmNoise(x * 0.45, y * 0.1 + 9) - 0.5) * 3;
    for (const L of IDOL_CRACKS) for (let i = 0; i < L.length - 1; i++) {
      const [ax, ay] = L[i], bx = L[i + 1][0] - ax, by = L[i + 1][1] - ay, q = Math.max(0, Math.min(1, ((X - ax) * bx + (Y - ay) * by) / (bx * bx + by * by))), d = Math.hypot(X - ax - bx * q, Y - ay - by * q);
      if (d < best) { best = d; wide = 0.5 + 1.3 * Math.sin(Math.PI * (0.12 + 0.76 * (i + q) / (L.length - 1))); }
    }
    return best < wide * 0.42 ? 'Y' : best < wide ? 'G' : best < wide + 1 ? 'S' : null;
  }
  /** o: { cracked (Phase 2: Glutrisse, ein Horn gebrochen), slump (vornübergesackt, das Siegel klafft), breath (Ofen lodert) } */
  function idolBody(G, o) {
    const hot = o.cracked ? 1 : 0.7, puff = o.breath ? 0.7 : 0;
    // Siegelbruch: ab der Hüfte sackt er nach vorn (Schulter dann bei IDOL_SHOULDER_SLUMP, js/bossart.js)
    const back = (X, Y) => { if (!o.slump || Y <= 40) return [X, Y]; const y = (Y - 4.8) / 0.88; return [X - (y - 40) * 0.22, y]; };
    const scene = (X, Y, z) => {
      const [x, y] = back(X, Y), ax = Math.abs(x);
      igD = 1e3; igM = 'stone'; igT = 0;
      // Sockel: Deckplatte, Block, Fußplatte
      if (y < 60) {
        igPut(idolBox(x, y - 29.5, z + 4, 79, 4, 40, 1.4), 'stone', 0.05);
        igPut(idolBox(x, y - 15, z + 4, 73, 14, 34, 1), 'stone', 0);
        igPut(idolBox(x, y - 3, z + 4, 79, 4, 40, 1.4), 'stone', -0.02);
        for (const [sx, sz, r] of [[60, 41, 5], [70, 39, 4.4], [64.5, 38, 4.6]]) {      // Schädel als Opfergaben an den Ecken
          const h = sx === 64.5 ? 12 : 4.6, d = Math.min(igBall(ax - sx, y - h, z - sz, r, r, r), igBall(ax - sx, y - h + 3.4, z - sz - 1.6, r * 0.6, r * 0.6, r * 0.6));
          if (d < igD) igPut(igCarve(d, igBall(Math.abs(ax - sx) - 1.9, y - h + 0.4, z - sz - r, 1.4, 1.6, 2.4), 0.4), 'tooth', -0.34);
        }
      }
      // Rock in schweren Falten, Gürtel
      if (y < 66) {
        const w = 47 + Math.max(0, 50 - y) * 0.42, fold = Math.sin(x * 0.52) * 1.5 * Math.max(0, Math.min(1, (52 - y) / 10));
        igPut(Math.max(igBall(x, 0, z, w - fold, 60, 27 - fold), y - 50, 31 - y) * 0.8, 'stone', -0.04);
        igPut(Math.max(igBall(x, 0, z, 49.5, 60, 29.5), Math.abs(y - 52) - 4) * 0.8, 'gold', Math.abs(y - 52) > 2.6 ? 0.1 : (Math.floor((x + 200) / 6) % 2 ? -0.16 : 0));
      }
      // Rumpf: Bauch, Brustkorb, Brustmuskeln, Schlüsselbeine
      if (y > 40 && y < 150) {
        let d = igBall(x, y - 74, z, 44 + puff * 0.5, 40, 24 + puff);
        d = igJoin(d, igBall(x, y - 104, z + 2, 51 + puff, 26, 24), 9);
        d = igJoin(d, igBall(ax - 22, y - 108, z - 15, 21, 12, 9 + puff), 3.4);
        d = igJoin(d, igCap(x, y, z, [0, 118, 8, 17], [0, 134, 4, 16]), 5);      // Hals
        for (const [mx, my] of [[31, 86], [30, 74], [27, 62]]) d = igJoin(d, igBall(ax - mx, y - my, z - 15, 9, 5.4, 6), 2.6);      // Flanken
        igPut(d * 0.85, 'stone', d < 2 ? idolJoint(x + 60, y, 26, 17) * (y < 100 ? 1 : 0.6) : 0);
        // Siegel: Bronzering auf der Brust, darin eine Mulde
        const sd = Math.hypot(x, y - 86.4);
        if (sd < 30) { const zz = Math.abs(z - 24 - puff) - 4; igPut(Math.max(Math.abs(sd - 14) - 2.6, zz) * 0.85, 'gold', Math.abs(sd - 14) < 0.7 ? -0.22 : 0.1); igPut(Math.max(sd - 12.5, Math.abs(z - 20) - 3.6) * 0.85, 'stone', -0.12); }
        // Schultern mit gestuften Platten
        for (let i = 0; i < 3; i++) igPut(igBall(ax - 51 - i * 2.4, y - 119 + i * 4.6, z - 1, 21.5 - i * 0.6, 17 - i * 1.4, 21) * 0.85, 'stone', 0.03 - i * 0.02);
      }
      // hinterer Arm, die Faust ruht auf dem Sockel
      if (x < -28 && y < 136) {
        let d = igCap(x, y, z, [-52, 114, -4, 13], [-76, 86, -6, 11.5]);
        d = igJoin(d, igCap(x, y, z, [-76, 86, -6, 11.5], [-77, 58, 2, 10]), 3);
        igPut(d * 0.9, 'stone', -0.03);
        igPut(Math.max(Math.abs(dmLen(x + 76.6, (y - 64) * 0.2, z) - 11.4) - 1.6, Math.abs(y - 66) - 5) * 0.8, 'gold', Math.abs(y - 66) > 3.4 ? 0.1 : -0.06);
        let f = igBall(x + 77, y - 46, z - 5, 14.5, 12.5, 13);
        for (let i = 0; i < 4; i++) f = igJoin(f, igCap(x, y, z, [-88 + i * 7.4, 51, 14, 4.4], [-88 + i * 7.4, 39, 15, 3.8]), 0.9);
        igPut(f * 0.9, 'stone', 0);
      }
      // Haupt
      if (y > 92) {
        let d = igBall(x, y - 172, z + 2, 34, 29, 31);
        d = igJoin(d, igBall(x, y - 150, z - 4, 29, 25, 25), 8);
        d = igJoin(d, igCap(ax, y, z, [4, 169.5, 32, 4.8], [29, 178, 20, 5.6]), 2.4);                  // Brauen, finster zur Nase gezogen
        d = igJoin(d, igCap(x, y, z, [0, 171, 31, 4], [0, 153, 39, 6]), 2);
        d = igJoin(d, igBall(ax - 5.6, y - 152, z - 34, 4.6, 4, 5), 1.6);
        d = igJoin(d, igCap(ax, y, z, [16, 153.5, 27, 5.6], [29, 160, 11, 5.6]), 3);
        d = igCarve(d, igBall(ax - IDOL_EYE[0], y - IDOL_EYE[1], z - 31, IDOL_EYE[2], IDOL_EYE[3], 11), 1.6);
        d = igCarve(d, igBall(ax - 24, y - 146, z - 28, 7, 9, 7), 3);                                   // eingefallene Wangen
        // Bart in Lockenreihen; darüber das aufgerissene Maul
        if (y < 142) {
          const curl = 1.9 * Math.abs(Math.sin(y * 0.36)) * Math.abs(Math.cos(x * 0.33)) - 0.8;
          d = igJoin(d, Math.max(igBall(x, y - 126, z - 14, 27, 25, 19), 104.5 + ax * 0.22 - y) - curl, 2);
        }
        d = igCap(ax, y, z, [3, 149.4, 37, 3], [23, 143.5, 27, 2.6]) < 0.4 && d > 0.4 ? igCap(ax, y, z, [3, 149.4, 37, 3], [23, 143.5, 27, 2.6]) : d;      // Lippenbart
        const mouth = igBall(x, y - 138, z - 32, 20, 7.6, 17);
        if (mouth < d + 40) d = igCarve(d, mouth, 1);
        const inside = igBall(x, y - 138, z - 32, 21.2, 8.6, 19) < 0.6;
        igPut(d * 0.82, inside ? 'maw' : 'stone', inside ? 0 : y < 131 && d < 3 ? (Math.abs(Math.sin(y * 0.36)) < 0.24 || Math.abs(Math.cos(x * 0.33)) < 0.2 ? -0.2 : 0.04) : 0);
        for (const [fx, y0, y1, r] of IDOL_FANGS) igPut(igCap(ax, y, z, [fx, y0, 35.5 - fx * 0.42, r], [fx, y1, 36.5 - fx * 0.42, 0.4]) * 0.9, 'tooth', 0);
        // Stirnreif aus Bronze mit Buckel, darüber die gerippte Kappe
        igPut(Math.max(igBall(x, y - 172, z + 2, 36.6, 33, 33.6), Math.abs(y - 185) - 5) * 0.78, 'gold', Math.abs(y - 185) > 3.4 ? 0.12 : -0.08);
        igPut(igBall(x, y - 186, z - 30, 6.6, 7, 5) * 0.8, 'gold', 0.12);
        // Hörner
        const broken = o.cracked && x < 0, H = broken ? IDOL_HORN.slice(0, 3) : IDOL_HORN;
        let h = igChain(ax, y, z, H, 7);
        if (broken) h = Math.max(h, ax + (y - 180) * 0.5 - 59 - dmNoise(y * 0.5, z * 0.5) * 7);
        igPut(h * 0.9, 'horn', 0);
        igPut(Math.max(igCap(ax, y, z, [30, 176.6, -2, 12.4], [38, 178.4, -4, 11.8]), 0) + 0.01, 'gold', 0);
      }
      return igD;
    };
    const paint = (X, Y, z, n, m, k) => {
      const [x, y] = back(X, Y), ax = Math.abs(x);
      // Augen
      const ex = ax - IDOL_EYE[0], ey = y - IDOL_EYE[1];
      if (y > 150 && z > 12 && (ex / 9) ** 2 + (ey / 5.4) ** 2 < 1) {
        const r = Math.hypot(ex, ey * 1.3);
        return o.slump ? (r < 2 ? 'r' : 'S') : o.cracked ? (r < 2.6 ? 'Q' : r < 4.2 ? 'O' : r < 5.6 ? 'G' : 'S') : r < 2.4 ? 'O' : r < 4 ? 'y' : r < 5.2 ? 'r' : 'S';
      }
      // Siegel in der Mulde
      const sx = x, sy = y - 86.4, sd = Math.hypot(sx, sy);
      if (sd < 12.4 && z > 14 && y < 104) {
        if (o.slump) return sd < 4 ? (o.breath ? 'Q' : 'Y') : sd < 7 ? 'Y' : sd < 9.6 ? 'G' : 'T';
        const dia = Math.abs(sx) / 5.4 + Math.abs(sy) / 10.6;
        if (dia < 1) return o.cracked ? (dia < 0.5 ? 'Y' : 'G') : dia < 0.4 && o.breath ? 'G' : sx > 0.2 ? 'R' : 'r';
        return null;
      }
      if (o.slump && m === 'stone' && sd < 44 && y > 50 && z > 8) {      // vom Siegel strahlen Glutrisse aus
        const a = Math.atan2(sy, sx) + (dmNoise(sd * 0.16, 3) - 0.5) * 0.9, u = Math.abs(((a / (Math.PI / 4)) % 1 + 1.5) % 1 - 0.5) * (Math.PI / 4) * sd;
        if (u < 1.5 - sd * 0.02) return u < 0.7 ? 'Y' : 'G';
      }
      // Runen auf dem Sockel
      if (y > 7 && y < 25 && n[2] > 0.7 && ax < 72 && y < 23) for (let i = 0; i < 6; i++) {
        const cx = Math.floor(x + 66.5 - i * 25), cy = Math.floor(21.5 - y), row = IDOL_RUNES[i % 3][cy];
        if (row && row[cx] === 'r') return o.cracked ? (cy % 3 ? 'G' : 'Y') : cy % 2 ? 'R' : 'r';
      }
      if (m !== 'stone') return null;
      // Blut: aus Augen und Maul, vom Siegel über den Rock, in Bahnen über den Sockel
      const run = (cx, y0, y1, w, s) => y < y0 && y > y1 && Math.abs(x - cx - (dmNoise(y * 0.13, s) - 0.5) * 3) < w * (0.45 + 0.55 * (y - y1) / (y0 - y1));
      if (z > 8 && (run(-16, 158, 118, 1.5, 1) || run(17, 158, 112, 1.6, 2) || run(-7, 131, 106, 1.6, 3) || run(9, 131, 109, 1.3, 4) || run(2, 74, 40, 2, 5) || run(-5, 73, 52, 1.3, 6) || run(7, 73, 58, 1.1, 7)))
        return o.cracked && y > 150 ? 'G' : k > 0.4 ? 'R' : 'r';
      if (y < 33 && n[2] > 0.5 && (run(-40, 33, 6, 1.8, 8) || run(-77, 33, 12, 1.4, 9) || run(31, 33, 16, 1.4, 10) || run(3, 33, 9, 2.2, 11))) return k > 0.4 ? 'R' : 'r';
      if (o.cracked) { const v = idolVein(x, y); if (v) return v; }
      // Flechten auf dem, was nach oben zeigt
      if (n[1] > 0.55 && z > -16 && dmNoise(x * 0.17 + 5, z * 0.17 + y * 0.09) > 0.74) return k > 0.5 ? 'V' : 'b';
      return null;
    };
    const heat = (X, Y, z) => { const [, y] = back(X, Y); return y > 126 && y < 150 && z > 0 ? (o.slump ? 0.2 : hot + (o.breath ? 0.3 : 0)) * Math.max(0.25, Math.min(1, (30 - z) / 22)) : 0; };
    igRender(G, { scene, near: 52, far: -48, tilt: 0.06, ground: true, heat, paint });
  }

  // Schädel in der Wurfhand (13×13)
  const IDOL_SKULL = [
    '...kkkkkkk...', '..kWWWWWWwk..', '.kWWWWWWWWwk.', 'kWWWWWWWWWWwk', 'kWcccWWWcccwk', 'kWcccWWWcccwk',
    'kWWWWWcWWWWwk', '.kWWWcccWWwk.', '..kWWWWWWwk..', '..kWcWcWcwk..', '..kWWWWWWwk..', '...kkkkkkk...',
  ];
  const IDOL_FLAME = ['....F....', '...FFF...', '..FfFfF..', '.FfFfFfF.', 'FfffFfffF'];
  // vorderer Arm, Ursprung = Schulter; el und ha = Ellbogen und Hand relativ dazu (Weltpixel, y nach unten)
  function idolArm(G, o) {
    const E = [o.el[0], -o.el[1], 4], H = [o.ha[0], -o.ha[1], 8], u = dmNorm(dmV(H, E, -1)), p = [-u[1], u[0], 0], ul = dmNorm(E);
    const at = (a, b, z) => [H[0] + u[0] * a + p[0] * b, H[1] + u[1] * a + p[1] * b, H[2] + z];
    const fingers = [-9.6, -3.2, 3.2, 9.6].map((b) => (o.skull ? [[...at(4, b, 6), 4.4], [...at(13, b * 1.05, 9), 3.8], [...at(19, b * 0.8, 7), 3]] : [[...at(6, b, 6), 4.6], [...at(9, b, 13), 4.3], [...at(0, b * 0.95, 15), 3.8]]));
    const ring = (x, y, z, C, D, r, h) => { const w = [x - C[0], y - C[1], z - C[2]], a = dmDot(w, D), rr = dmLen(...dmV(w, D, -a)); return [Math.max(Math.abs(rr - r) - 1.5, Math.abs(a) - h) * 0.8, a]; };
    const wr = [0, 1, 2].map((i) => lerp(E[i], H[i], 0.62)), up = [0, 1, 2].map((i) => E[i] * 0.52);
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'stone'; igT = 0;
      let d = igCap(x, y, z, [0, 0, 0, 14], [E[0] * 0.5, E[1] * 0.5, 3, 13.6]);
      d = igJoin(d, igCap(x, y, z, [E[0] * 0.5, E[1] * 0.5, 3, 13.6], [...E, 11]), 2);
      const f = igCap(x, y, z, [...E, 11.4], [...H, 9.4]);
      igPut(igJoin(d, f, 1.4) * 0.9, 'stone', Math.abs(d - f) < 1 ? -0.14 : 0);
      igPut(igBall(x - E[0], y - E[1], z - E[2] - 3, 9.5, 9.5, 10) * 0.85, 'stone', 0.03);
      { const [q, a] = ring(x, y, z, up, ul, 14, 3.4); igPut(q, 'gold', Math.abs(a) > 2 ? 0.1 : -0.12); }
      { const [q, a] = ring(x, y, z, wr, u, 11.4, 7); igPut(q, 'gold', Math.abs(a) > 5.2 ? 0.12 : Math.abs(a) < 1 ? -0.2 : 0); }
      let h = igBall(x - H[0], y - H[1], z - H[2], 13.6, 13.6, 11);
      for (const F of fingers) h = igJoin(h, igChain(x, y, z, F), 0.8);
      h = igJoin(h, igCap(x, y, z, [...at(-4, -12, 5), 4.6], [...at(o.skull ? 9 : 4, -15, 11), 4]), 1);
      igPut(h * 0.88, 'stone', 0);
      return igD;
    };
    const paint = (x, y, z, n, m, k) => {
      if (m !== 'stone') return null;
      const a = (x - H[0]) * u[0] + (y - H[1]) * u[1], v = dmNoise(x * 0.3 + 60, y * 0.11 + 8);
      if (a > -12 && v > 0.7 - a * 0.01) return k > 0.62 ? 'R' : 'r';      // die Faust ist blutverkrustet
      const c = Math.abs(dmNoise(x * 0.07 + 13, y * 0.07 + 3) - 0.5); return c < 0.012 ? 'S' : null;
    };
    igRender(G, { scene, near: 44, far: -34, paint });
    if (o.skull) {
      part(G, { ax: 6, ay: 12, rows: IDOL_SKULL }, o.ha[0], o.ha[1] - 12);
      part(G, { ax: 4, ay: 4, rows: IDOL_FLAME }, o.ha[0], o.ha[1] - 25);
    }
  }
  FRAMES.idol = {
    body0: (G) => idolBody(G, {}),
    body1: (G) => idolBody(G, { breath: true }),
    cracked0: (G) => idolBody(G, { cracked: true }),
    cracked1: (G) => idolBody(G, { cracked: true, breath: true }),
    slump0: (G) => idolBody(G, { cracked: true, slump: true }),
    slump1: (G) => idolBody(G, { cracked: true, slump: true, breath: true }),
  };
  FRAMES.idolarm = {
    rest: (G) => idolArm(G, { el: [26, 30], ha: [26, 64] }),
    raise: (G) => idolArm(G, { el: [32, 12], ha: [33, 8] }),
    throw: (G) => idolArm(G, { el: [36, -9], ha: [38, -50], skull: true }),
    fistUp: (G) => idolArm(G, { el: [39, -34], ha: [52, -76] }),
    fistSlam: (G) => idolArm(G, { el: [44, 41], ha: [48, 99] }),
    // Blutsichel: quer vor der Brust ausholen, dann nach vorn fegen (Kopfhöhe bzw. am Boden)
    sweepWind: (G) => idolArm(G, { el: [-10, 20], ha: [-36, 6] }),
    sweep: (G) => idolArm(G, { el: [38, 26], ha: [76, 64] }),
    sweepLow: (G) => idolArm(G, { el: [36, 50], ha: [62, 110] }),
  };

  /* =========================================================
     Vharog der Ausgezehrte (v0.10.14) – als räumliche Form berechnet wie die Spinnenkönigin (igRender). Fußpunkt = Boden,
     schaut nach rechts; x nach vorn, y nach oben, z zum Betrachter. Haut über Rippen und Sehnen, das Rückgrat liegt blank
     (dort ist er verwundbar), geborstene Fesseln an Handgelenk und Knöchel. Der Schild ist aus Oberschenkelknochen, Rippen und
     Schädeln gebunden. Phase 2: Variante wrath – Adern, Augen und der Schädel im Schild glühen.
     ========================================================= */
  PAL.vharog = {
    k: '#08060a', 0: '#150f18', 1: '#30263a', 2: '#584858', 3: '#887472', 4: '#b6a08e', 5: '#dccaac', 6: '#f8eed2',      // Haut
    g: '#1a120e', h: '#4c3a28', i: '#8c724c', j: '#c8ac78', l: '#efdcae', W: '#fff6dc',                                // Knochen
    a: '#160e0c', b: '#301e18', c: '#543626', d: '#865c3c', e: '#b08458', f: '#d8b080',                                // Leder
    m: '#16121a', n: '#38303c', p: '#6e6268', q: '#b4a8a4',                                                            // Haar
    z: '#0c0c12', s: '#1a1a24', t: '#444456', u: '#7c7c94', v: '#ccd0e4',                                              // Eisen
    S: '#0c090e', T: '#2a2430', H: '#584c5a', V: '#a89a9c',                                                            // Hörner, Krallen
    A: '#1a0406', B: '#460c0e', C: '#861e1a', D: '#c4483a', o: '#e2501a', O: '#ff9c34', Q: '#fff0a0',
    y: '#ffc83a', Y: '#fff6c8', r: '#5e4660', R: '#8e6c7c', x: '#0a0608',
  };
  VARIANTS.vharog = { wrath: { 2: '#64424a', 3: '#966458', 4: '#c4907a', 5: '#e6be9e', r: '#c82c14', R: '#ff7a30', x: '#ff6a24', y: '#ff5a26', Y: '#ffe6b0', n: '#40282e', p: '#7a5852' } };
  Object.assign(GRID, { vharog: [220, 180, 100, 160] });
  Object.assign(IG_RAMP, { flesh: '0123456', nail: 'STHV', iron: 'zstuv', hide: 'abcde', hair: 'mnpq' });
  const vhAt = (p, r) => [p[0], p[1], p[2], r];
  const vhMix = (a, b, q) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * q);
  const vhBall = (x, y, z, p, r) => dmLen(x - p[0], y - p[1], z - p[2]) - r;

  /* Schild im eigenen Raum: U quer (+ = Vorderkante), V hoch, W aus der Fläche heraus */
  function vhShieldForm(U, V, w) {
    const au = Math.abs(U), W = w + U * U * 0.018 + V * V * 0.004;
    igPut(Math.max(au - 12, Math.abs(V) - 23.5, (au + Math.abs(V) - 32) * 0.7, Math.abs(W + 1) - 0.8) * 0.85, 'hide', -0.12);
    // Rand: zwei Oberschenkelknochen mit Gelenkköpfen
    igPut(igCap(au, V, W, [12.2, -22, 0.6, 1.7], [12.2, 22, 0.6, 1.7]) * 0.9, 'tooth', -0.24);
    if (Math.abs(V) > 17) for (const k of [-1.7, 1.7]) igPut(igBall(au - 12.2 - k, Math.abs(V) - 24, W - 0.6, 2.4, 2.8, 2.6) * 0.9, 'tooth', -0.2);
    // Rippen, nach unten geschwungen
    if (au < 14) for (const v0 of [20.5, 16, 11.5, -7.5, -12]) { const e = V - v0 + au * au * 0.028; if (Math.abs(e) < igD + 3) igPut(Math.max(Math.hypot(e, W - 1.4 + au * 0.05) - 1.35, au - 12.4) * 0.85, 'tooth', -0.32); }
    // Riemen
    for (const [v0, s] of [[9, 0.16], [-14.6, -0.12]]) igPut(Math.max(Math.abs(V - v0 - U * s) - 1.2, Math.abs(W) - 2.9, au - 13.8) * 0.85, 'hide', 0.12);
    // gehörnter Schädel in der Mitte
    if (Math.abs(V - 1) < igD + 16) {
      let d = igBall(U, V - 5, W - 3, 8, 7, 6);
      d = igJoin(d, igCap(U, V, W, [0, 0, 5, 5], [0, -6.4, 5.4, 3.6]), 2.4);
      d = igJoin(d, igCap(au, V, W, [6.2, 1, 4.4, 1.7], [3.4, -2.4, 7, 1.8]), 1.6);
      igPut(d * 0.88, 'tooth', -0.12);
      igPut(igBall(au - 3.7, V - 3, W - 8.6, 2.5, 2.3, 2.6) * 0.9, 'ember');
      igPut(igBall(au - 0.8, V + 3, W - 9.4, 1.1, 1.8, 1.6) * 0.9, 'ink');
      for (const tx of [0.9, 2.8]) igPut(igCap(au, V, W, [tx, -7.5, 7.4, 0.9], [tx, tx > 2 ? -12 : -10.4, 7.6, 0.4]) * 0.9, 'tooth', 0.1);
      igPut(igChain(au, V, W, [[6.4, 8, 3, 2.4], [12, 10.4, 5, 2], [15.6, 16.4, 5.4, 1.2], [14.6, 21, 5, 0.3]], 5) * 0.88, 'nail', 0.1);
    }
    // zwei kleine Schädel darunter, einer oben
    const small = (a, b, c) => {
      igPut(igJoin(igBall(a, b, c, 4.6, 4.3, 4), igBall(a, b + 3.8, c - 0.8, 2.7, 2.6, 2.8), 1.4) * 0.9, 'tooth', -0.26);
      igPut(igBall(Math.abs(a) - 1.9, b + 0.3, c - 3.4, 1.35, 1.4, 1.6) * 0.9, 'ink'); igPut(igBall(a, b + 2.8, c - 3.4, 0.7, 0.9, 1.2) * 0.9, 'ink');
    };
    if (V < -8) small(au - 5.6, V + 18, W - 2.4);
    if (V > 12) small(U, V - 21.5, W - 2.6);
    // Hauer an der Vorderkante
    if (U > 6) for (const [v0, l] of [[15, 9], [-1, 11], [-17, 9]]) igPut(igCap(U, V, W, [12, v0, 1, 2.1], [12 + l, v0 + 3, 5, 0.3]) * 0.9, 'tooth', -0.16);
  }

  /** o: { hip, sh, head (Mitte des Schädels), tip (Kopfneigung, + = hoch), jaw (offen, rad), legs: [[Knie, Knöchel, Zehen] hinten, vorn],
          elbow, hand, claw (Winkel), curl (Finger gekrümmt), felbow, fhand, shield, lean, flat (Schild liegt), dim (Augen erloschen), yaw } */
  function vharog(G, o) {
    const hip = o.hip || [0, 50], sh = o.sh || [12, 84], hd = o.head || [24, 88], yaw = o.yaw ?? 0.5, cf = Math.cos(yaw), sf = Math.sin(yaw);
    const L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    // Rumpfraum: a = längs zum Hals, f = nach vorn, l = zur Seite (+ = Schildarm)
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const parts = [], add = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const ac = L * 0.66, backOf = (a) => -Math.max(3.4, 9 * Math.sqrt(Math.max(0, 1 - ((a - ac) / 15.5) ** 2)));

    // Rumpf: eingefallener Bauch, Brustkorb mit Rippen, Beckenkämme
    const W0 = T(0, -0.6, 0), W1 = T(ac - 7, -2.2, 0), ST0 = T(ac + 9, 6.4, 0), ST1 = T(ac - 6, 8.6, 0);
    const torso = [T(-6, 0, 9), T(-6, 0, -9), T(L + 4, 0, 13), T(L + 4, 0, -13), T(ac, 10, 0), T(ac, -10, 0)];
    add(torso, 6, (x, y, z) => {
      const dx = x - hip[0], dy = y - hip[1], a = dx * A[0] + dy * A[1], b = dx * F[0] + dy * F[1], f = b * cf + z * sf, l = -b * sf + z * cf, al = Math.abs(l);
      const chest = igBall(a - ac, f, l, 15, 9.4, 11), s = (a + f * 0.42 + al * 0.1 - ac + 40) / 4.7, r = Math.cos((s % 1) * Math.PI * 2);
      const on = Math.max(0, Math.min(1, (11 - (a - ac)) / 5)) * Math.max(0, Math.min(1, (f + 8) / 4)) * (al < 1.6 ? 0.2 : 1);
      let d = chest - (r > 0 ? r * 1.05 : r * 0.9) * on;
      d = igCarve(d, igBall(a - ac + 14.5, f - 8, l, 11, 10, 10), 2.4);                                   // eingefallener Bauch unter dem Rippenbogen
      d = igJoin(d, igCap(x, y, z, vhAt(W0, 3.8), vhAt(W1, 3.5)), 2.4);
      d = igJoin(d, igBall(a + 1, f + 0.6, l, 5.4, 5.6, 7.4), 2.5);
      d = igJoin(d, igBall(a - 2.6, f - 1.6, al - 6, 3.8, 2.4, 2.4), 1.4);                             // Beckenkamm
      igPut(d * 0.8, 'flesh', on > 0.4 && chest < 3 ? (r < -0.3 ? -0.5 : r > 0.3 ? 0.22 : 0) : 0);
      igPut(igCap(x, y, z, vhAt(ST0, 1.5), vhAt(ST1, 1.2)) * 0.85, 'flesh', 0.1);
      // Schlüsselbein, Schulterblatt, Schulterkugel
      igPut(igCap(a, f, al, [L - 1, 6, 1, 1.2], [L - 0.5, 1.5, 10, 1.6]) * 0.85, 'flesh', 0.14);
      igPut(igJoin(igBall(a - L + 6, f + 6.6, al - 6.4, 7.5, 2.2, 4), igBall(a - L + 1.6, f + 0.6, al - 11, 4, 4, 3.8), 2) * 0.85, 'flesh', 0.04);
    });
    // blankes Rückgrat
    const spine = Array.from({ length: 13 }, (_, i) => { const a = -4 + (L + 6) * i / 12; return T(a, backOf(a) - 0.4, 0); });
    add(spine, 4, (x, y, z) => { spine.forEach((p, i) => { const q = Math.min(1, 0.55 + i * 0.05), e = [p[0] - F[0] * 3.4 * cf * q - A[0] * 1.4, p[1] - F[1] * 3.4 * cf * q - A[1] * 1.4, p[2] - 3.4 * sf * q]; igPut(vhBall(x, y, z, p, 1.9) * 0.9, 'tooth', -0.18); igPut(igCap(x, y, z, vhAt(p, 1.5), vhAt(e, 0.5)) * 0.9, 'tooth', 0.02); }); });

    // Lendenschurz aus Häuten an einer Kette
    const b0 = T(1.5, 5.4, 6.5), b1 = T(1.5, 5.4, -6), b2 = [hip[0] + 5, Math.max(1, hip[1] - 17), 5], b3 = T(1, -4.6, 7), b4 = [hip[0] - 5, Math.max(1, hip[1] - 14), 7], b5 = [hip[0] + 2, Math.max(1, hip[1] - 11), 9];
    add([b0, b1, b2, b3, b4, b5], 3, (x, y, z) => {
      const rag = (dmNoise(x * 0.6 + 9, y * 0.12) - 0.5) * 0.24;
      igPut(igSheet(x, y, z, b0, b1, b2, 0.8) * 0.85, 'hide', rag); igPut(igSheet(x, y, z, b0, b3, b5, 0.8) * 0.85, 'hide', rag - 0.04); igPut(igSheet(x, y, z, b3, b5, b4, 0.7) * 0.85, 'hide', rag - 0.1);
      const dx = x - hip[0], dy = y - hip[1], a = dx * A[0] + dy * A[1], b = dx * F[0] + dy * F[1], f = b * cf + z * sf, l = -b * sf + z * cf, ph = Math.atan2(l, f);
      igPut((Math.hypot(Math.hypot(f / 0.86, l) - 7.8, a - 1.6) - 1.1 - (Math.sin(ph * 14) > 0 ? 0.35 : 0)) * 0.7, 'iron', Math.sin(ph * 14) > 0 ? 0.14 : -0.2);
    });

    // geborstene Fessel: Reif und ein Stück Kette, das nach unten hängt
    const cuff = (P, Q, q, r, n) => {
      const c = vhMix(P, Q, q), u = dmNorm(dmV(Q, P, -1)), links = Array.from({ length: n }, (_, i) => [c[0] - 0.4 * i, Math.max(1, c[1] - r - 1.6 - i * 2.9), c[2] + 1]);
      add([c, ...links], r + 2.5, (x, y, z) => {
        const e = [x - c[0], y - c[1], z - c[2]], a = dmDot(e, u), d = dmLen(e[0] - u[0] * a, e[1] - u[1] * a, e[2] - u[2] * a);
        igPut(Math.max(d - r, Math.abs(a) - 1.9) * 0.85, 'iron', Math.abs(a) > 1.1 ? 0.14 : -0.1);
        links.forEach((p, i) => igPut(igBall(x - p[0], y - p[1], z - p[2], i % 2 ? 0.8 : 1.5, 1.9, i % 2 ? 1.5 : 0.8) * 0.8, 'iron', i % 2 ? -0.1 : 0.16));
      });
    };
    // Arm: Oberarm, knotiger Ellbogen, Elle und Speiche, lange Krallenfinger
    const arm = (S, E, H, tone, ang, curl) => {
      const n = dmNorm(dmCross(dmNorm(dmV(H, E, -1)), [0, 0, 1])), o1 = 1.35, M = vhMix(S, E, 0.42), fing = [];
      if (ang !== null) for (let k = 0; k < 5; k++) {
        const s = k - 1.5, th = k === 4, aa = ang + (th ? 0.95 : s * 0.2), d = [Math.cos(aa), Math.sin(aa)], bb = aa - (th ? 0.5 : curl), e = [Math.cos(bb), Math.sin(bb)], l1 = th ? 3.6 : 5.4 - Math.abs(s) * 0.5, l2 = th ? 6 : 10.4 - Math.abs(s) * 1.1;
        const p0 = [H[0] - Math.sin(ang) * s * (th ? 0 : 1.2) + Math.cos(ang) * 1.6, H[1] + Math.cos(ang) * s * (th ? 0 : 1.2) + Math.sin(ang) * 1.6, H[2] + (th ? 2 : s * 1.2)], p1 = [p0[0] + d[0] * l1, p0[1] + d[1] * l1, p0[2] + (th ? 1 : s * 0.4)], p2 = [p1[0] + e[0] * l2, p1[1] + e[1] * l2, p1[2]];
        for (const p of [p1, p2]) p[1] = Math.max(0.8, p[1]);
        fing.push([p0, p1, p2]);
      }
      add([S, E, H, ...fing.flat()], 5, (x, y, z) => {
        let d = igCap(x, y, z, vhAt(S, 2.6), vhAt(E, 1.7)); d = igJoin(d, vhBall(x, y, z, M, 2.7), 2.2); d = igJoin(d, vhBall(x, y, z, E, 2.9), 1);
        const w = (p, k) => [p[0] + n[0] * o1 * k, p[1] + n[1] * o1 * k, p[2] + n[2] * o1 * k];
        const f1 = igCap(x, y, z, vhAt(w(E, 1), 1.6), vhAt(w(H, 0.6), 1.2)), f2 = igCap(x, y, z, vhAt(w(E, -1), 1.7), vhAt(w(H, -0.6), 1.2)), f = Math.min(f1, f2);
        igPut(igJoin(d, f, 0.8) * 0.88, 'flesh', tone + (f < d && Math.abs(f1 - f2) < 0.7 ? -0.26 : 0));
        igPut(igBall(x - H[0], y - H[1], z - H[2], 2.6, 2.6, 2.8) * 0.9, 'flesh', tone);
        for (const [p0, p1, p2] of fing) { igPut(igCap(x, y, z, vhAt(p0, 1.15), vhAt(p1, 1)) * 0.9, 'flesh', tone); igPut(vhBall(x, y, z, p1, 1.35) * 0.9, 'flesh', tone + 0.14); igPut(igCap(x, y, z, vhAt(p1, 1.1), vhAt(p2, 0.3)) * 0.9, 'tooth', tone - 0.02 - igQ * 0.1); }
      });
    };
    const leg = (H, K, N, Z, tone) => {
      const calf = vhMix(K, N, 0.3), bk = dmNorm([-(K[1] - N[1]), K[0] - N[0], 0]), heel = [N[0] - 2.6, N[1] + 0.6, N[2]], th = vhMix(H, K, 0.36);
      calf[0] += bk[0] * 1.2; calf[1] += bk[1] * 1.2;
      const toes = [-1, 0, 1].map((k) => [[Z[0], Z[1] + 1.4, Z[2] + k * 1.2], [Z[0] + 4.4, 1.9, Z[2] + k * 2.6], [Z[0] + 8.4 - Math.abs(k), 0.9, Z[2] + k * 3.4]]);
      add([H, K, N, Z, heel, ...toes.flat()], 6, (x, y, z) => {
        let d = igCap(x, y, z, vhAt(H, 3.7), vhAt(K, 1.9)); const dent = igQ; d = igJoin(d, vhBall(x, y, z, th, 3.5), 3);
        d = igJoin(d, vhBall(x, y, z, K, 3.3), 1);
        d = igJoin(d, igCap(x, y, z, vhAt(K, 1.7), vhAt(N, 1.4)), 1); d = igJoin(d, vhBall(x, y, z, calf, 1.9), 2);
        d = igJoin(d, igCap(x, y, z, vhAt(calf, 1.1), vhAt(heel, 1)), 0.7);                              // Achillessehne
        d = igJoin(d, vhBall(x, y, z, N, 2.3), 0.8); d = igJoin(d, igCap(x, y, z, vhAt(N, 1.9), vhAt([Z[0], Z[1] + 1.6, Z[2]], 2)), 1);
        const groove = dent > 0.2 && dent < 0.85 && Math.abs(Math.sin((z - H[2]) * 0.9 + dent * 2)) < 0.2 ? -0.2 : 0;
        igPut(d * 0.86, 'flesh', tone + groove);
        for (const [p0, p1, p2] of toes) { igPut(igCap(x, y, z, vhAt(p0, 1.5), vhAt(p1, 1.3)) * 0.9, 'flesh', tone); igPut(igCap(x, y, z, vhAt(p1, 1.25), vhAt(p2, 0.3)) * 0.9, 'nail', 0.12); }
      });
    };
    const legs = o.legs || [[[0, 32], [-10, 12], [-3, 1]], [[14, 32], [4, 12], [11, 1]]];
    const V3 = (p, z) => [p[0], p[1], z];
    legs.forEach(([K, N, Z], i) => { const s = i ? 1 : -1; leg(T(-1.5, 0, s * 6), V3(K, s * 7.5), V3(N, s * 7), V3(Z, s * 7.5), i ? 0 : -0.1); if (!i) cuff(V3(K, -7.5), V3(N, -7), 0.8, 3.2, 3); });
    // Krallenarm (hinten), Schildarm (vorn)
    const SB = T(L - 2, 0.5, -11.5), hb = o.hand || [-2, 44], H1 = V3(hb, o.handZ ?? -11), eb = o.elbow || [lerp(SB[0], hb[0], 0.5) - 5, lerp(SB[1], hb[1], 0.5) - 1], E1 = V3(eb, -14);
    arm(SB, E1, H1, -0.08, o.claw ?? Math.atan2(hb[1] - eb[1], hb[0] - eb[0]), o.curl ?? 0.35); cuff(E1, H1, 0.8, 2.9, 4);
    const SF = T(L - 2, 0.5, 11.5), sd = o.shield, hf = o.fhand || [sd[0] - 5, sd[1] + 1], ef = o.felbow || [lerp(SF[0], hf[0], 0.5) - 4, lerp(SF[1], hf[1], 0.5) - 7], H2 = V3(hf, o.flat ? 12 : 9), E2 = V3(ef, 15);
    arm(SF, E2, H2, 0.02, o.flat ? Math.atan2(hf[1] - ef[1], hf[0] - ef[0]) : null, 0.4);
    // Schild
    {
      const up = o.flat ? dmNorm([1, 0.05, 0]) : [-Math.sin(o.lean || 0), Math.cos(o.lean || 0), 0], n0 = o.flat ? [0, 0.72, 0.69] : [0.7, 0, 0.71], N = dmNorm(dmV(n0, up, -dmDot(n0, up))), Uv = dmCross(up, N), O = [sd[0], sd[1], o.flat ? 2 : 12];
      const at = (u, v, w) => dmV(dmV(dmV(O, Uv, u), up, v), N, w);
      add([at(-17, -27, -4), at(17, 27, -4), at(-17, 27, 9), at(24, -27, 9), at(24, 20, 0), at(-17, -27, 9), at(17, 27, 9)], 1, (x, y, z) => { const p = [x - O[0], y - O[1], z - O[2]]; vhShieldForm(dmDot(p, Uv), dmDot(p, up), dmDot(p, N)); });
    }

    // Hals mit Sehnen, Haupt
    const hr = 0.36, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), J = igTurn(o.jaw ?? 0.14), HZ = 3;
    const Hp = (x, y, z) => { const [a, b] = Pf(x, y); return [hd[0] + a * ch - z * shh, hd[1] + b, HZ + a * shh + z * ch]; };
    const nk0 = T(L - 1, -2, 0), nk1 = Hp(-4, -4, 0), nk2 = T(L - 1, 4.6, 2.4), nk3 = Hp(0, -7, 3);
    add([nk0, nk1, nk2, nk3], 5, (x, y, z) => { igPut(igCap(x, y, z, vhAt(nk0, 3.9), vhAt(nk1, 3.3)) * 0.9, 'flesh', -0.1); igPut(igCap(x, y, z, vhAt(nk2, 1.1), vhAt(nk3, 1)) * 0.9, 'flesh', 0.08); });
    // strähniges Haar hängt vom Hinterkopf
    const hair = [[-7, 5, 3, 25, 1.3], [-8.4, 2, 5, 21, 1.1], [-6, 7, 0, 29, 1.3], [-8.6, 1, -3, 20, 1.2], [-3, 7.6, 5.6, 17, 1], [-8, -2, 5, 15, 1]].map(([x, y, z, l, r], i) => { const p = Hp(x, y, z), sw = (o.hair || 0) * l; return [vhAt(p, r), [p[0] - 4.6 - sw * 0.4, p[1] - l * 0.4, p[2] + 0.6, r], [p[0] - 5 - sw - (i % 3) * 1.4, Math.max(1, p[1] - l), p[2] + 1, 0.3]]; });
    add(hair.flat(), 3, (x, y, z) => { for (const h of hair) igPut(igChain(x, y, z, h) * 0.85, 'hair', 0.16 + Math.sin(x * 2.2 + z) * 0.1); });
    const HN = [igArc([-2, 8, 4.4], [-17, 10, 9], [-15, 25, 9], 2.7, 0.3, 6), igArc([-2, 8, 4.4], [-11, 10, 8], [-14, 14, 9], 2.7, 1.8, 3)];      // das hintere Horn ist abgebrochen
    add([Hp(-14, -8, 9), Hp(14, 14, -9), Hp(-20, 27, 14), Hp(-20, 12, -14), Hp(12, -20, 5), Hp(-2, -16, -8)], 3, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x0, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch, az = Math.abs(z), x = x0 > 2 ? 2 + (x0 - 2) * 1.16 : x0;
      let d = igBall(x + 2, y - 2.8, z, 8.8, 8.2, 7.2);
      d = igJoin(d, igCap(x, y, z, [3, -1.6, 0, 5], [8.6, -3, 0, 3.6]), 2.4);
      d = igJoin(d, igCap(x, y, az, [7.6, 4.2, 1.6, 1.6], [2, 5.4, 6, 1.7]), 1.4);                       // Brauenwulst
      d = igJoin(d, igCap(x, y, az, [7.4, -1.6, 4.6, 1.5], [-1.6, -1, 7, 1.7]), 1.2);                    // Jochbein
      d = igCarve(d, igBall(x - 6, y - 1.5, az - 5.6, 3.5, 2.7, 3), 0.8);
      d = igCarve(d, igBall(x - 2.6, y + 5, az - 6.6, 3.6, 2.6, 2.6), 1);                                // eingefallene Wange
      igPut(d * 0.86, 'flesh', x < -1 && y > 1 && Math.abs(Math.sin(x * 0.9 + y * 0.5)) < 0.16 ? -0.16 : 0.06);
      igPut(igBall(x - 11.2, y + 1.2, az - 1.3, 1.2, 1.7, 1) * 0.86, 'ink');
      igPut(igBall(x - 5.2, y - 1.5, az - 4.2, 2.6, 2.3, 2.5) * 0.86, 'ink');
      if (!o.dim) igPut(igBall(x - 6.2, y - 1.4, az - 5.4, 1.6, 1.4, 1.5) * 0.86, dmLen(x - 7.2, y - 1.6, az - 6.4) < 1 ? 'glint' : 'eye');
      for (const [tx, tz, l] of [[11, 1, 3.4], [10, 2.7, 4.6], [8, 3.6, 3], [6, 4, 3], [4, 4.4, 2.6]]) igPut(igCap(x, y, az, [tx, -5, tz, 0.95], [tx + 0.2, -5.6 - l, tz, 0.35]) * 0.9, 'tooth', 0.08);
      igPut(igBall(x - 4, y + 6, z, 5.6, 2, 3.4) * 0.8, 'maw', -0.1);
      // Unterkiefer
      const [jx, jy] = J(x + 1, y + 3.5);
      let j = igCap(jx, jy, az, [0, -1.2, 5.4, 1.9], [4, -5.6, 4.2, 1.7]); j = igJoin(j, igCap(jx, jy, az, [4, -5.6, 4.2, 1.7], [11, -5.4, 1.4, 1.8]), 1.2);
      igPut(j * 0.86, 'flesh', -0.02);
      igPut(igBall(jx - 6, jy + 4.6, z, 5, 1.2, 3) * 0.8, 'maw', 0.05);
      for (const [tx, tz, l] of [[11.6, 0.9, 2.6], [10.6, 2.4, 5.4], [8.6, 3.3, 2.6], [6.6, 3.9, 2.6]]) igPut(igCap(jx, jy, az, [tx, -4.4, tz, 0.95], [tx + 0.3, -4.2 + l, tz + (l > 5 ? 0.9 : 0), 0.35]) * 0.9, 'tooth', 0.04);
      igPut(igChain(x, y, az, z > 0 ? HN[0] : HN[1], 7) * 0.86, 'nail', -0.04);
    });

    const scene = (x, y, z) => {
      igD = 1e3; igM = 'flesh'; igT = 0;
      for (const [lo, hi, f] of parts) {
        const e = dmLen(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2]));
        if (e > igD) continue;
        if (e > 3) { igPut(e, 'flesh'); continue; }
        f(x, y, z);
      }
      return igD;
    };
    const paint = (x, y, z, n, m, k) => {
      if (m === 'flesh') {
        const q = (a, b) => dmNoise(a * 0.15 + z * 0.1 + 20, b * 0.11 + 7), v = q(x, y), g = Math.hypot(q(x + 1, y) - v, q(x, y + 1) - v) + 0.012;      // Adern unter der Haut
        return Math.abs(v - 0.5) / g < 0.52 && k > 0.12 ? (k > 0.42 ? 'R' : 'r') : null;
      }
      if (m === 'tooth' && dmNoise(x * 0.34 + 3, y * 0.2 + 51) + dmHash(x | 0, y | 0) * 0.14 > 0.93) return k > 0.5 ? 'C' : 'B';      // altes Blut
      return null;
    };
    igRender(G, { scene, near: 42, far: -36, tilt: 0.06, ground: true, paint });
  }

  FRAMES.vharog = {};
  [1, 0, -1, 0].forEach((ph, i) => {
    const up = i % 2 ? 1 : 0;
    FRAMES.vharog['walk' + i] = (G) => vharog(G, {
      hip: [2, 50 + up], sh: [12, 82 + up], head: [25, 87 + up], tip: -0.08, hair: ph * 0.04,
      legs: [[[0 - ph * 4, 32], [-10 - ph * 6, 12 + (ph < 0 ? 2 : 0)], [-3 - ph * 7, 1 + (i === 3 ? 3 : 0)]], [[14 + ph * 4, 32], [4 + ph * 6, 12], [11 + ph * 7, 1 + (i === 1 ? 3 : 0)]]],
      hand: [-6 - ph * 3, 42], shield: [30, 45 + up],
    });
  });
  Object.assign(FRAMES.vharog, {
    clawWind: (G) => vharog(G, { sh: [8, 83], head: [20, 89], tip: 0.05, elbow: [-14, 70], hand: [-26, 62], claw: 2.3, shield: [27, 46], lean: 0.05 }),
    claw: (G) => vharog(G, { hip: [4, 48], sh: [18, 79], head: [32, 82], tip: -0.12, jaw: 0.4, elbow: [28, 74], hand: [42, 72], handZ: -4, claw: 0, curl: 0.25, hair: 0.3,
      legs: [[[-2, 30], [-14, 12], [-10, 1]], [[18, 30], [10, 12], [18, 1]]], shield: [30, 40] }),
    swipeWind: (G) => vharog(G, { sh: [10, 83], head: [22, 89], tip: 0.12, jaw: 0.35, elbow: [-4, 100], hand: [4, 114], claw: 1.5, curl: 0.5, shield: [29, 45] }),
    swipe: (G) => vharog(G, { hip: [4, 46], sh: [20, 77], head: [32, 80], tip: -0.25, jaw: 0.4, elbow: [33, 62], hand: [47, 34], handZ: 0, claw: -1.1, curl: 0.3, hair: 0.3,
      legs: [[[-2, 28], [-14, 12], [-10, 1]], [[18, 28], [10, 12], [18, 1]]], shield: [27, 39] }),
    shriekWind: (G) => vharog(G, { sh: [8, 83], head: [14, 96], tip: 0.5, jaw: 0.35, elbow: [-14, 82], hand: [-24, 92], claw: 2.3, shield: [25, 45] }),
    shriek: (G) => vharog(G, { sh: [14, 81], head: [30, 89], tip: 0.1, jaw: 0.85, elbow: [-12, 88], hand: [-22, 100], claw: 2, curl: 0.6, shield: [27, 43], hair: 0.45 }),
    chargeWind: (G) => vharog(G, { hip: [-4, 36], sh: [16, 46], head: [28, 49], tip: 0.5, jaw: 0.3, elbow: [20, 26], hand: [24, 6], claw: -0.3, hair: 0.1,
      legs: [[[-2, 22], [-14, 9], [-8, 1]], [[8, 20], [0, 9], [8, 1]]], shield: [39, 27], lean: -0.16 }),
    charge: (G) => vharog(G, { hip: [-6, 38], sh: [18, 44], head: [31, 47], tip: 0.5, jaw: 0.5, elbow: [22, 25], hand: [28, 7], claw: -0.4, hair: 0.9,
      legs: [[[-12, 24], [-24, 11], [-30, 3]], [[12, 22], [6, 7], [14, 1]]], shield: [42, 27], lean: -0.26 }),
    stunned: (G) => vharog(G, { hip: [-2, 31], sh: [12, 55], head: [25, 49], tip: -0.45, jaw: 0.45, dim: true, flat: true, shield: [-32, 10],
      elbow: [10, 30], hand: [16, 6], claw: -0.3, felbow: [16, 38], fhand: [26, 22],
      legs: [[[6, 5], [-8, 5], [-14, 1]], [[14, 18], [8, 7], [15, 1]]] }),
    stagger: (G) => vharog(G, { hip: [-2, 50], sh: [0, 83], head: [9, 92], tip: 0.35, jaw: 0.55, elbow: [-14, 66], hand: [-20, 56], shield: [23, 51], lean: 0.1, hair: -0.3,
      legs: [[[-4, 32], [-14, 12], [-8, 1]], [[10, 32], [0, 12], [8, 1]]] }),
    dead: (G) => vharog(G, { hip: [-8, 13], sh: [18, 15], head: [35, 11], tip: -0.1, jaw: 0.6, dim: true, flat: true, shield: [-34, 10], yaw: 0.8,
      elbow: [28, 14], hand: [40, 4], claw: 0, felbow: [18, 6], fhand: [30, 4],
      legs: [[[-18, 10], [-30, 8], [-36, 1]], [[-8, 7], [-22, 5], [-28, 1]]] }),
  });

  /* =========================================================
     Azhul, der Gruftkönig (v0.10.16) – als räumliche Form berechnet wie Vharog (igRender). Fußpunkt = Boden, schaut nach rechts;
     x nach vorn, y nach oben, z zum Betrachter. Der Leib ist geliehenes totes Fleisch: die Brust steht offen, zwischen den Rippen
     brennt die Seele. Totenschädel in der Kapuze des Leichentuchs, darüber die hohe Krone, geborstene Fesseln, Klauen mit altem
     Blut, der Rabe auf der Schulter. Phase 2: Variante wrath – Seele, Augen und Adern gleißen.
     ========================================================= */
  PAL.azhul = {
    k: '#07070b', 0: '#0e1213', 1: '#252b2a', 2: '#474c43', 3: '#6f705b', 4: '#99957a', 5: '#c6bd9a', 6: '#eee6c8',      // Leichenhaut
    g: '#17150f', h: '#484236', i: '#877d64', j: '#beb391', l: '#e8dfc1', W: '#fffbe8',                                // Knochen
    a: '#110911', b: '#2a1421', c: '#4c2134', d: '#793a48', e: '#ab6a6c', f: '#d09a90',                                // Leichentuch
    m: '#1a1c21', n: '#42464a', p: '#7a7f80', q: '#b9beb8',                                                            // Bart
    s: '#352310', t: '#7a5222', u: '#c28e3a', v: '#ffe39a',                                                            // Krone
    z: '#0b0c11', E: '#1c2029', F: '#424a58', G: '#7c8798', I: '#ccd6e2',                                              // Eisen
    S: '#0c0b0e', T: '#28262a', H: '#57534e', V: '#a8a294', 7: '#0a0c14', 8: '#1f2434', 9: '#4c5874',                  // Zehen, Rabe
    A: '#1c0507', B: '#480c0f', C: '#881c1a', D: '#c63c30',
    o: '#06211f', O: '#125048', Q: '#2f9c86', x: '#8affd8', y: '#8affd8', Y: '#f2fffb', r: '#50574a', R: '#7f826c',
  };
  VARIANTS.azhul = { wrath: { 1: '#1d2b2c', 2: '#3c4d48', o: '#0c3a36', O: '#1f8a78', Q: '#5ae8c4', x: '#c4fff0', y: '#7affdc', Y: '#ffffff', r: '#2fae94', R: '#8affe0', C: '#a81e1a', D: '#ea4a34', c: '#561e34', 9: '#4c8a8a' } };
  PAL.azhulsoul = { k: '#06211f', o: '#0c3f3a', O: '#1f7a6a', Q: '#4cc8a8', x: '#9affe0', Y: '#f2fffb' };
  VARIANTS.azhulsoul = { wrath: { k: '#0c3a36', o: '#1a6a5e', O: '#3ab89a', Q: '#8affd8', x: '#d8fff2', Y: '#ffffff' } };
  Object.assign(GRID, { azhul: [250, 190, 125, 170], azhulsoul: [90, 70, 48, 44] });
  Object.assign(IG_RAMP, { steel: 'zEFGI', crow: '789', blood: 'ABCD', cave: 'oOQxY', soul: 'koOQxY' });
  const azBay = (x, y) => (IG_BAYER[(Math.round(y) & 3) * 4 + (Math.round(x) & 3)] + 0.5) / 16 - 0.5;

  /* Schädel im eigenen Raum: x zum Gesicht, y nach oben, z zur Seite. J dreht den Unterkiefer */
  function azSkull(x0, y, z, J, dim) {
    const az = Math.abs(z), x = x0 > 2 ? 2 + (x0 - 2) * 1.08 : x0;
    let d = igBall(x + 1.4, y - 2.4, z, 8.4, 7.6, 7);
    d = igJoin(d, igCap(x, y, z, [3, -1.6, 0, 4.5], [7.2, -3.4, 0, 3.4]), 2.2);
    d = igJoin(d, igCap(x, y, az, [7.4, 4, 1.4, 1.5], [3, 5, 5.8, 1.6]), 1.2);                          // Brauenwulst
    d = igJoin(d, igCap(x, y, az, [7.2, -2.2, 4.2, 1.5], [-1, -1.4, 6.6, 1.4]), 1);                     // Jochbein
    d = igCarve(d, igBall(x - 6.6, y - 0.9, az - 3.7, 3.4, 2.9, 2.6), 0.7);
    d = igCarve(d, igBall(x - 3, y + 5.4, az - 6, 3.6, 2.4, 2.4), 0.9);                                  // hohle Wange
    const seam = Math.abs(z * 0.7 - 1.6 - Math.sin(x * 1.2) * 0.8) < 0.34 && y > 5 ? -0.34 : 0;
    igPut(d * 0.86, 'tooth', -0.16 + seam);
    igPut(igBall(x - 5.6, y - 0.8, az - 3.5, 2.8, 2.6, 2.3) * 0.86, 'ink');
    igPut(igBall(x - 10.2, y + 2, az - 0.7, 1.1, 1.8, 0.9) * 0.86, 'ink');
    if (!dim) igPut(igBall(x - 7.6, y - 0.7, az - 3.6, 1.8, 1.6, 1.6) * 0.86, dmLen(x - 9, y - 0.9, az - 3.4) < 1 ? 'glint' : 'eye');
    for (const [tx, tz, l] of [[10.2, 0.8, 2.6], [9.7, 2.1, 3.8], [8.2, 3.1, 2.4], [6.4, 3.6, 2.2]]) igPut(igCap(x, y, az, [tx, -5.4, tz, 0.85], [tx + 0.1, -5.6 - l, tz, 0.42]) * 0.9, 'tooth', 0.12);
    igPut(igBall(x - 4, y + 6, z, 5, 1.6, 3) * 0.8, 'ink');
    const [jx, jy] = J(x + 1, y + 2.6);
    let j = igCap(jx, jy, az, [0, -1.4, 5.4, 1.5], [3.4, -6.4, 4, 1.5]); j = igJoin(j, igCap(jx, jy, az, [3.4, -6.4, 4, 1.5], [10, -7, 1.2, 1.7]), 1);
    igPut(j * 0.86, 'tooth', -0.16);
    for (const [tx, tz, l] of [[10.8, 0.8, 2.4], [9.8, 2, 3.6], [8, 3, 2.2], [6.2, 3.6, 2]]) igPut(igCap(jx, jy, az, [tx, -5.6, tz, 0.8], [tx + 0.1, -5.4 + l, tz, 0.4]) * 0.9, 'tooth', 0.02);
  }
  // Krone im Raum des Schädels: Reif mit Seelensteinen, neun Zacken wie Turmspitzen, einer abgebrochen
  const AZ_SPIKES = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2 + 0.18, h = [15, 8, 13.5, 7, 13, 3, 12, 7.5, 13.5][i]; return [Math.cos(a), Math.sin(a), h]; });
  function azCrown(x, y, z) {
    const q = Math.sqrt((x + 1) * (x + 1) + z * z), ph = Math.atan2(z, x + 1);
    igPut(Math.max(Math.abs(q - 8.5) - 0.9, Math.abs(y - 9.2) - 2.6) * 0.85, 'gold', Math.abs(y - 9.2) > 1.8 ? 0.02 : -0.26);
    for (const [c, s, h] of AZ_SPIKES) {
      const A = [c * 8.5 - 1, 11, s * 8.5], B = [c * 10 - 1.4, 12 + h, s * 9.6];
      igPut(igCap(x, y, z, [...A, 1.7], [...B, 0.2]) * 0.88, 'gold', (s < -0.2 ? -0.3 : -0.12) + igQ * 0.12);
    }
    for (const a of [0.18, 0.88, -0.52]) igPut(igBall(x + 1 - Math.cos(a) * 9.4, y - 9.2, z - Math.sin(a) * 9.4, 1.2, 1.5, 1.2) * 0.88, 'ember');
  }

  /** o: Haltung in Bildpixeln, y nach unten wie im Bogen: { hip, sh, head, legs: [[Knie, Knöchel] hinten, vorn], handF, handB,
          cF, cB (Krallenwinkel), bF, bB (Ellbogen), cape (Schwung), capeUp, jaw, tip (Kopfneigung), dim (Seele fort), noCrow, noCrown, flat } */
  function azhul(G, o) {
    const up = (p) => [p[0], -p[1]], hip = up(o.hip || [0, -54]), sh = up(o.sh || [7, -86]), hd = up(o.head || [15, -100]), yaw = o.yaw ?? 0.95, cf = Math.cos(yaw), sf = Math.sin(yaw);
    const L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const parts = [], add = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const ac = L * 0.68, heart = T(ac - 1, 3.4, 0), local = (x, y, z) => { const dx = x - hip[0], dy = y - hip[1], b = dx * F[0] + dy * F[1]; return [dx * A[0] + dy * A[1], b * cf + z * sf, -b * sf + z * cf]; };

    // Brustkorb: freie Rippen um die Seele, am Rücken und über den Schultern spannt noch Haut
    const ST0 = T(ac + 8, 7.6, 0), ST1 = T(ac + 1, 10, 0);
    add([T(ac - 15, 0, 12), T(ac - 15, 0, -12), T(ac + 13, 0, 12), T(ac + 13, 0, -12), T(ac, 12, 0), T(ac, -12, 0)], 3, (x, y, z) => {
      const [a, f, l] = local(x, y, z), al = Math.abs(l), chest = igBall(a - ac, f, l, 14.5, 10.4, 12.4);
      const s = (a + f * 0.45 + al * 0.08 - ac + 44) / 5.4, u = (s - Math.round(s)) * 5.4, low = a - ac < -4 ? 3.4 + (ac - 4 - a) * 0.5 : 0;
      igPut(Math.max(Math.hypot(chest + 0.5, u * 0.9) - 1.15, Math.abs(a - ac) - 11, f > 0 ? low - al : -9) * 0.74, 'tooth', -0.1);
      const rag = dmNoise(a * 0.32 + 9, l * 0.3 + 30) * 5;
      igPut(Math.max(Math.abs(chest) - 0.8, Math.min(f + 5.4 - rag, 11.6 - (a - ac) - rag)) * 0.74, 'flesh', u > -0.8 && u < 0.8 ? 0.16 : -0.16);
      igPut(igBall(a - ac, f + 2.4, l, 12, 6.4, 9.4) * 0.8, 'cave');
      if (!o.dim) igPut((igBall(a - ac + 1, f - 3.4, l, 5.4, 3.4, 4) - Math.sin(a * 1.9) * 0.4) * 0.8, 'heart');
      igPut(igCap(x, y, z, vhAt(ST0, 1.5), vhAt(ST1, 1)) * 0.85, 'tooth', 0);
    });
    // Schlüsselbeine, Schulterblätter, Schulterkugeln
    add([T(L, 7, 11), T(L, 7, -11), T(L, -8, 12), T(L, -8, -12), T(L - 14, -8, 10), T(L - 14, -8, -10)], 5, (x, y, z) => {
      const [a, f, l] = local(x, y, z), al = Math.abs(l);
      igPut(igCap(a, f, al, [L - 2, 6, 1, 1.1], [L - 1.4, 1, 10, 1.5]) * 0.85, 'tooth', -0.06);
      igPut(igJoin(igBall(a - L + 6, f + 6.4, al - 6.4, 7.5, 2.2, 4), igBall(a - L + 2, f, al - 11.4, 4, 4, 3.8), 2) * 0.85, 'flesh', 0.04);
    });
    // Rückgrat bis zum Becken; am Bauch fehlt das Fleisch, nur Sehnen halten ihn
    const spine = Array.from({ length: 6 }, (_, i) => T(-1 + (ac - 9) * i / 5, -2.4, 0)), SN = [[4.6, 1.5], [-4.6, 1.5], [2.4, 3.4]].map(([l, f]) => [T(1, f, l), T(ac - 9, f + 1, l * 1.5), T((ac - 8) / 2, f - 2.4, l * 0.6)]);
    add([...spine, ...SN.flat(), T(-4, 0, 9), T(-4, 0, -9)], 5, (x, y, z) => {
      const [a, f, l] = local(x, y, z), al = Math.abs(l);
      for (const p of spine) igPut(vhBall(x, y, z, p, 2.5) * 0.88, 'tooth', -0.16);
      igPut(igCap(x, y, z, vhAt(spine[0], 1.7), vhAt(spine[5], 1.7)) * 0.88, 'flesh', -0.3);
      for (const [p, q, m] of SN) igPut(Math.min(igCap(x, y, z, vhAt(p, 1), vhAt(m, 0.7)), igCap(x, y, z, vhAt(m, 0.7), vhAt(q, 1))) * 0.88, 'flesh', -0.04);
      igPut(igJoin(igBall(a, f, l, 4.6, 4.8, 6.4), igBall(a - 3, f - 1, al - 6, 4.4, 2.4, 2.6), 1.4) * 0.85, 'tooth', -0.2);
    });

    // Lendentuch an einem Strick, vorn eine lange zerfetzte Bahn
    const sw = -(o.cape || 0) * 0.7, b0 = T(1.5, 5, 6.5), b1 = T(1.5, 5, -6), b3 = T(1, -4.6, 7), fy = (v) => Math.max(1, hip[1] - v);
    const b2 = [hip[0] + 5 + sw, fy(26), 6], b4 = [hip[0] - 5 + sw * 0.6, fy(17), 8], b5 = [hip[0] + 1 + sw * 0.6, fy(13), 10];
    add([b0, b1, b2, b3, b4, b5], 3, (x, y, z) => {
      const rag = Math.sin(x * 1.15 + z * 0.8 + dmNoise(y * 0.14, 3) * 3) * 0.13;
      igPut(igSheet(x, y, z, b0, b1, b2, 0.8) * 0.85, 'hide', rag); igPut(igSheet(x, y, z, b0, b3, b5, 0.8) * 0.85, 'hide', rag - 0.06); igPut(igSheet(x, y, z, b3, b5, b4, 0.7) * 0.85, 'hide', rag - 0.12);
      const [a, f, l] = local(x, y, z), ph = Math.atan2(l, f);
      igPut((Math.hypot(Math.hypot(f / 0.86, l) - 7.4, a - 1.8) - 1.1) * 0.75, 'gold', Math.sin(ph * 12) > 0 ? 0.04 : -0.24);
    });

    // Leichentuch: Fläche vom Nacken bis zum Saum, quer in Falten gelegt, Saum und Löcher zerfetzt
    const c0 = T(L + 1, -5, 0), hem = o.capeTo ? up(o.capeTo) : [hip[0] - 17 + (o.cape || 0), o.capeUp ? hip[1] - 22 : Math.max(3, hip[1] - 42)], CL = Math.hypot(hem[0] - c0[0], hem[1] - c0[1]), D = [(hem[0] - c0[0]) / CL, (hem[1] - c0[1]) / CL];
    const D3 = [D[0], D[1], 0], lat = dmV(T(0, 0, 1), T(0, 0, 0), -1), W3 = dmNorm(dmV(lat, D3, -dmDot(lat, D3))), N3 = dmCross(W3, D3), back = dmDot(N3, dmV(T(0, -1, 0), T(0, 0, 0), -1)) < 0 ? -1 : 1, N = N3.map((v) => v * back);
    const capePt = (s, h, w) => dmV(dmV(dmV(c0, D3, s), N, h), W3, w);
    add([capePt(-3, 8, 19), capePt(-3, -9, -19), capePt(CL + 4, 8, 19), capePt(CL + 4, -9, -19), capePt(-3, -9, 19), capePt(CL + 4, -9, 19), capePt(CL + 4, 8, -19)], 1, (x, y, z) => {
      const e = [x - c0[0], y - c0[1], z - c0[2]], s = dmDot(e, D3), h = dmDot(e, N), w = dmDot(e, W3), t = Math.max(0, Math.min(1, s / CL)), aw = Math.abs(w);
      const fold = Math.sin(w * 0.72 + s * 0.035 + 1.2), H0 = Math.sin(t * Math.PI) * 3.4 + fold * (0.7 + t * 2.6) - w * w * (0.032 - t * 0.02);
      const end = CL + 2 - dmNoise(w * 0.42 + 31, 5) * 20 - Math.abs((((w + 60) * 0.24) % 1) - 0.5) * 12;
      let d = Math.max(Math.abs(h - H0) - 0.75, s - end, -s - 3, aw - 13 - t * 5);
      if (t > 0.35) d = Math.max(d, (dmNoise(s * 0.17 + 60, w * 0.2 + 8) - 0.8) * 16);
      igPut(d * 0.56, 'hide', fold * 0.15 - 0.05 + (s > end - 1.6 ? 0.18 : 0));
    });
    // Kragen des Tuchs um die Schultern
    add([T(L + 1, 0, 15), T(L + 1, 0, -15), T(L + 1, 11, 0), T(L + 1, -13, 0)], 5, (x, y, z) => {
      const [a, f, l] = local(x, y, z), ph = Math.atan2(l, f + 1), rr = Math.hypot((f + 1.5) / 0.78, l), fold = Math.sin(ph * 9 + a * 0.5);
      igPut((Math.hypot((rr - 8.8) * 0.8, (a - L - 0.4 + rr * 0.12) * 0.86) - 3 - fold * 0.5) * 0.7, 'hide', fold * 0.16);
    });

    const cuff = (P, Q, q, r, n) => {
      const c = vhMix(P, Q, q), u = dmNorm(dmV(Q, P, -1)), links = Array.from({ length: n }, (_, i) => [c[0] - 0.5 * i - (o.capeUp ? i : 0), Math.max(1, c[1] - r - 1.6 - i * 2.9), c[2] + 1]);
      add([c, ...links], r + 2.5, (x, y, z) => {
        const e = [x - c[0], y - c[1], z - c[2]], a = dmDot(e, u), d = dmLen(e[0] - u[0] * a, e[1] - u[1] * a, e[2] - u[2] * a);
        igPut(Math.max(d - r, Math.abs(a) - 2.6) * 0.85, 'steel', Math.abs(a) > 1.6 ? 0.14 : -0.08);
        links.forEach((p, i) => igPut(igBall(x - p[0], y - p[1], z - p[2], i % 2 ? 0.8 : 1.5, 1.9, i % 2 ? 1.5 : 0.8) * 0.8, 'steel', i % 2 ? -0.1 : 0.16));
      });
    };
    // Arm: dürrer Oberarm, Ellbogenknoten, Elle und Speiche liegen halb frei, vier lange Klauen und Daumen
    const arm = (S, E, H, tone, ang, curl) => {
      const n = dmNorm(dmCross(dmNorm(dmV(H, E, -1)), [0, 0, 1])), M = vhMix(S, E, 0.42), fing = [];
      for (let k = 0; k < 5; k++) {
        const s = k - 1.5, th = k === 4, aa = ang + (th ? 0.95 : s * 0.24), d = [Math.cos(aa), Math.sin(aa)], bb = aa - (th ? 0.5 : curl), e = [Math.cos(bb), Math.sin(bb)], l1 = th ? 4 : 6.6 - Math.abs(s) * 0.6, l2 = th ? 6 : 9.6 - Math.abs(s);
        const p0 = [H[0] - Math.sin(ang) * s * (th ? 0 : 1.4) + Math.cos(ang) * 1.6, H[1] + Math.cos(ang) * s * (th ? 0 : 1.4) + Math.sin(ang) * 1.6, H[2] + (th ? 2 : s * 1.2)], p1 = [p0[0] + d[0] * l1, p0[1] + d[1] * l1, p0[2] + (th ? 1 : s * 0.4)], p2 = [p1[0] + e[0] * l2, p1[1] + e[1] * l2, p1[2]];
        for (const p of [p1, p2]) p[1] = Math.max(0.8, p[1]);
        fing.push([p0, p1, p2]);
      }
      add([S, E, H, ...fing.flat()], 5, (x, y, z) => {
        let d = igCap(x, y, z, vhAt(S, 2.8), vhAt(E, 1.6)); d = igJoin(d, vhBall(x, y, z, M, 2.9), 2.2);
        igPut(d * 0.88, 'flesh', tone); igPut(vhBall(x, y, z, E, 2.8) * 0.88, 'tooth', tone - 0.14);
        const w = (p, k) => [p[0] + n[0] * 1.5 * k, p[1] + n[1] * 1.5 * k, p[2] + n[2] * 1.5 * k];
        const f1 = igCap(x, y, z, vhAt(w(E, 1), 1.6), vhAt(w(H, 0.6), 1.3)), f2 = igCap(x, y, z, vhAt(w(E, -1), 1.6), vhAt(w(H, -0.6), 1.2));
        igPut(f1 * 0.88, 'flesh', tone - 0.04); igPut(f2 * 0.88, 'tooth', tone - 0.26);
        igPut(igBall(x - H[0], y - H[1], z - H[2], 2.8, 2.8, 3) * 0.9, 'flesh', tone);
        for (const [p0, p1, p2] of fing) { igPut(igCap(x, y, z, vhAt(p0, 1.25), vhAt(p1, 1)) * 0.9, 'tooth', tone - 0.22); igPut(vhBall(x, y, z, p1, 1.4) * 0.9, 'tooth', tone - 0.04); const c = igCap(x, y, z, vhAt(p1, 1.15), vhAt(p2, 0.35)) * 0.9; igPut(c, igQ > 0.48 ? 'blood' : 'tooth', tone); }
      });
    };
    const leg = (H, K, NN, tone) => {
      const calf = vhMix(K, NN, 0.3), th = vhMix(H, K, 0.36), Z = [NN[0] + 4, NN[1] - 2.4, NN[2]], heel = [NN[0] - 3.4, Math.max(1, NN[1] - 2.8), NN[2]]; calf[0] -= 1.2;
      const lift = Math.max(0, NN[1] - 5), toes = [-1, 0, 1].map((k) => [[Z[0], Z[1] + 0.6, Z[2] + k * 1.2], [Z[0] + 4, 1.9 + lift, Z[2] + k * 2.6], [Z[0] + 7.6 - Math.abs(k), 0.9 + lift * 0.8, Z[2] + k * 3.4]]);
      add([H, K, NN, Z, heel, ...toes.flat()], 6, (x, y, z) => {
        let d = igCap(x, y, z, vhAt(H, 3.6), vhAt(K, 1.8)); const dent = igQ; d = igJoin(d, vhBall(x, y, z, th, 3.4), 3);
        d = igJoin(d, igCap(x, y, z, vhAt(K, 1.6), vhAt(NN, 1.4)), 1); d = igJoin(d, vhBall(x, y, z, calf, 2), 2);
        d = igJoin(d, igCap(x, y, z, vhAt(NN, 1.8), vhAt(heel, 1.4)), 0.8); d = igJoin(d, igCap(x, y, z, vhAt(NN, 2), vhAt(Z, 1.9)), 1);
        igPut(d * 0.86, 'flesh', tone + (dent > 0.15 && dent < 0.85 && Math.abs(Math.sin((z - H[2]) * 0.9 + dent * 2)) < 0.22 ? -0.24 : 0));
        igPut(igBall(x - K[0] - 0.8, y - K[1], z - K[2], 3, 3.4, 3) * 0.88, 'tooth', tone - 0.24);                                             // Kniescheibe
        igPut(igCap(x, y, z, [K[0] + 1.6, K[1] - 2.4, K[2] + 0.6, 1], [NN[0] + 1.2, NN[1] + 2, NN[2] + 0.6, 0.8]) * 0.88, 'tooth', tone - 0.26);      // Schienbein liegt frei
        for (const [p0, p1, p2] of toes) { igPut(igCap(x, y, z, vhAt(p0, 1.4), vhAt(p1, 1.2)) * 0.9, 'tooth', tone - 0.14); igPut(igCap(x, y, z, vhAt(p1, 1.2), vhAt(p2, 0.3)) * 0.9, 'nail', 0.12); }
      });
    };
    const V3 = (p, z) => [p[0], p[1], z], legs = o.legs || [[[-4, -29], [-8, -4]], [[8, -30], [8, -4]]];
    legs.forEach(([K, Q], i) => { const s = i ? 1 : -1, k = V3(up(K), s * 7), q = V3(up(Q), s * 7); q[1] = Math.max(3.4, q[1]); leg(T(-1.5, 0, s * 5.6), k, q, i ? 0 : -0.12); if (i) cuff(k, q, 0.78, 3.2, 2); });
    const reach = (S, h, bend, z0, z1, tone, ang) => {
      const p = up(h), dx = p[0] - S[0], dy = p[1] - S[1], l = Math.hypot(dx, dy) || 1, E = [S[0] + dx * 0.48 + dy / l * bend * 6, S[1] + dy * 0.48 - dx / l * bend * 6, z0], H = [p[0], Math.max(2.6, p[1]), z1];
      arm(S, E, H, tone, -ang, -0.45); cuff(E, H, 0.72, 2.9, 4);
    };
    const SB = T(L - 2, 0, -12), SF = T(L - 2, -2, 13);
    reach(SB, o.handB || [-6, -38], o.bB ?? 0.6, -14, -11, -0.14, o.cB ?? 1.6);
    reach(SF, o.handF || [20, -36], o.bF ?? 0.6, 15, 12, 0.02, o.cF ?? 1.35);

    // letztes Stück der Rüstung auf der vorderen Schulter: drei geschobene Platten mit Dornen
    const pa = T(L + 1, 1, 13), spk = [[-5, 7], [5.5, 6]].map(([f, h]) => [T(L + 1, f, 14), T(L + 1 + h, f * 2, 17)]);
    add([pa, T(L - 9, 0, 19), T(L - 6, 8, 14), T(L - 6, -8, 14), ...spk.flat()], 4, (x, y, z) => {
      const [a, f, l] = local(x, y, z), b = a - L, plate = Math.max(0, Math.min(2, Math.floor((2.4 - b) / 3.6)));
      igPut(Math.max(igBall(b + 1.6, f, l - 12.4, 6.6, 6.8, 6.2) - plate * 0.5 - Math.max(0, ((2.4 - b) / 3.6) % 1) * 0.6, -6.6 - b, 9 - l) * 0.8, 'steel', (((2.4 - b) / 3.6 + 9) % 1) > 0.8 ? 0.3 : -0.04);
      for (const [p, q] of spk) igPut(igCap(x, y, z, vhAt(p, 1.9), vhAt(q, 0.3)) * 0.88, 'steel', 0.06);
    });

    // Hals, Haupt mit Kapuze, Bart und Krone
    const hr = 0.68, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), J = igTurn(0.08 + (o.jaw || 0) * 0.13), HZ = 3;
    const Hp = (x, y, z) => { const [a, b] = Pf(x, y); return [hd[0] + a * ch - z * shh, hd[1] + b, HZ + a * shh + z * ch]; };
    const nk0 = T(L - 1, -1, 0), nk1 = Hp(-3, -4, 0);
    add([nk0, nk1], 5, (x, y, z) => igPut(igCap(x, y, z, vhAt(nk0, 3.4), vhAt(nk1, 3)) * 0.9, 'tooth', -0.3));
    const beard = [[9, 1.4, 15], [8, -1.6, 13], [6.4, 3.6, 12], [9.6, 0, 18], [5, -3.6, 10]].map(([x, z, l], i) => { const p = Hp(x - (o.jaw || 0) * 0.8, -8.6 - (o.jaw || 0), z), s = (o.cape || 0) * 0.3; return [vhAt(p, 1.3), [p[0] + 0.6 + s * 0.4, p[1] - l * 0.5, p[2] + 0.5, 1.1], [p[0] - 1.4 + s, Math.max(1, p[1] - l), p[2] + (i % 2), 0.3]]; });
    if (!o.flat) add(beard.flat(), 2, (x, y, z) => { for (const h of beard) igPut(igChain(x, y, z, h) * 0.86, 'hair', 0.1 + Math.sin(x * 2.4 + z) * 0.12); });
    add([Hp(-15, -14, 11), Hp(13, 28, -11), Hp(-15, 28, 11), Hp(-15, -14, -11), Hp(13, -20, 6), Hp(13, 28, 11)], 2, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch;
      azSkull(x, y, z, J, o.dim);
      if (!o.noHood) { const fold = Math.sin(Math.atan2(y, x + 3) * 7 + z * 0.3); igPut(igCarve(igBall(x + 3, y + 1.4, z, 10.8, 12.4, 10.2) - fold * 0.4, igBall(x - 7, y + 0.6, z, 12.4, 10.4, 8.6), 1) * 0.76, 'hide', fold * 0.14 - 0.02); }
      if (!o.noCrown) azCrown(x, y, z);
    });
    if (o.noCrown) {      // die Krone liegt daneben
      const [kx, ky] = [o.crownAt[0], -o.crownAt[1]], R = igTurn(0.9);
      add([[kx - 20, 0, -12], [kx + 16, 26, 14]], 1, (x, y, z) => { const [a, b] = R(x - kx, y - ky); azCrown(a - 1, b + 9, z - 2); });
    }
    // Rabe auf dem Schulterstück
    if (!o.noCrow) {
      const cp = T(L + 4, 0, 13), CX = cp[0] - 3, CY = cp[1] + 6.4, CZ = cp[2];
      add([[CX - 13, CY - 8, CZ - 5], [CX + 11, CY + 11, CZ + 5]], 1, (x, y, z) => {
        const a = x - CX, b = y - CY, c = z - CZ;
        let d = igBall(a * 0.92 - b * 0.38, a * 0.38 + b * 0.92, c, 5.6, 3.6, 3.4); d = igJoin(d, igBall(a - 4, b - 5, c - 0.4, 2.9, 2.7, 2.6), 1.6);
        igPut(d * 0.86, 'crow', 0.1 + Math.sin(a * 1.8 + b * 1.2) * 0.14);
        igPut(igCap(a, b, c, [-3, -1.6, 0, 1.7], [-11, -4.6, 0, 0.8]) * 0.88, 'crow', 0);
        igPut(igCap(a, b, c, [6, 5, 0.4, 1.1], [10, 3.8, 0.6, 0.3]) * 0.88, 'hair', 0.1);
        igPut(igBall(a - 5, b - 5.8, c - 2.4, 0.9, 0.9, 1) * 0.88, 'ember');
        for (const q of [-0.4, 1.8]) igPut(igCap(a, b, c, [q, -2.6, 0.6, 0.5], [q + 0.4, -7, 0.8, 0.5]) * 0.88, 'crow', 0.2);
      });
    }

    const scene = (x, y, z) => {
      igD = 1e3; igM = 'flesh'; igT = 0;
      for (const [lo, hi, f] of parts) {
        const e = dmLen(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2]));
        if (e > igD) continue;
        if (e > 3) { igPut(e, 'flesh'); continue; }
        f(x, y, z);
      }
      return igD;
    };
    const paint = (x, y, z, n, m, k) => {
      const e = [heart[0] - x, heart[1] - y, heart[2] - z], d = dmLen(...e), b = azBay(x, y);
      if (m === 'heart') return d + b * 2 < 5 ? 'Y' : 'x';
      if (m === 'cave') { const q = o.dim ? 0 : 1.3 - d / 11 + b * 0.2; return 'koOQx'[Math.max(0, Math.min(4, Math.floor(q * 5)))]; }
      if (!o.dim && (m === 'tooth' || m === 'hide') && d < 14 && d > 0.1) {      // Widerschein der Seele
        const q = Math.max(0, dmDot(n, e) / d) * (1.25 - d / 13) + b * 0.24;
        if (q > 0.7) return 'x'; if (q > 0.46) return 'Q';
      }
      if (m === 'flesh') {
        const q = (a, c) => dmNoise(a * 0.15 + z * 0.1 + 20, c * 0.11 + 7), v = q(x, y), g = Math.hypot(q(x + 1, y) - v, q(x, y + 1) - v) + 0.012;
        return Math.abs(v - 0.5) / g < 0.5 && k > 0.14 ? (k > 0.42 ? 'R' : 'r') : null;
      }
      if (m === 'gold' && dmNoise(x * 0.3 + 17, y * 0.26 + z * 0.2) > 0.7) return k > 0.4 ? 'h' : 'g';      // angelaufen
      return null;
    };
    igRender(G, { scene, near: 44, far: -40, tilt: 0.06, ground: true, paint });
  }

  FRAMES.azhul = {};
  [1, 0, -1, 0].forEach((ph, i) => {
    const up = i % 2 ? -1 : 0;
    FRAMES.azhul['walk' + i] = (G) => azhul(G, {
      hip: [0, -55 + up], sh: [7, -87 + up], head: [15, -101 + up], tip: -0.1,
      legs: [[[-4 - ph * 4, -29], [-8 - ph * 9, ph < 0 ? -6 : -4]], [[8 + ph * 4, -30], [8 + ph * 9, i === 1 ? -6 : -4]]],
      handF: [19 + ph * 3, -36 + up], cF: 1.35, bF: 1.5, handB: [-6 - ph * 3, -38 + up], cB: 1.6, cape: ph * 2,
    });
  });
  Object.assign(FRAMES.azhul, {
    comboWind: (G) => azhul(G, { hip: [-1, -53], sh: [0, -88], head: [6, -101], tip: 0.12, handF: [-6, -116], cF: -1.9, bF: -0.8, handB: [-12, -42], cB: 1.9, cape: 2, jaw: 2,
      legs: [[[-8, -29], [-13, -4]], [[9, -30], [12, -4]]] }),
    combo: (G) => azhul(G, { hip: [4, -50], sh: [14, -82], head: [23, -93], tip: -0.12, handF: [50, -58], cF: 0.3, bF: 0.3, handB: [2, -40], cB: 1.3, cape: -5, jaw: 3,
      legs: [[[-6, -28], [-14, -4]], [[14, -30], [20, -4]]] }),
    thrustWind: (G) => azhul(G, { hip: [-2, -36], sh: [8, -68], head: [18, -79], tip: -0.2, handF: [30, -5], cF: 0.9, bF: -0.5, handB: [14, -5], cB: 1, bB: -0.5, jaw: 2,
      legs: [[[-10, -8], [-24, -4]], [[10, -33], [11, -4]]] }),
    leapWind: (G) => azhul(G, { hip: [-2, -40], sh: [4, -71], head: [14, -81], tip: -0.05, handF: [-18, -46], cF: 2.7, handB: [-26, -42], cB: 2.9, cape: 4, jaw: 2,
      legs: [[[4, -26], [-12, -4]], [[16, -27], [12, -4]]] }),
    leap: (G) => azhul(G, { hip: [0, -56], sh: [6, -87], head: [14, -100], tip: 0.1, handF: [44, -98], cF: -0.6, bF: 1.9, handB: [-24, -106], cB: -2.3, bB: 0.6, capeUp: true, cape: -10, noCrow: true, jaw: 4,
      legs: [[[-10, -38], [-18, -26]], [[12, -40], [8, -28]]] }),
    scytheWind: (G) => azhul(G, { hip: [-2, -50], sh: [-4, -83], head: [2, -97], tip: 0.05, handF: [-30, -24], cF: 2.9, handB: [-36, -30], cB: 3.0, cape: 3, jaw: 1,
      legs: [[[-9, -28], [-15, -4]], [[8, -28], [13, -4]]] }),
    scythe: (G) => azhul(G, { hip: [4, -46], sh: [16, -73], head: [26, -83], tip: -0.15, handF: [64, -18], cF: 0.05, bF: 0.25, handB: [52, -22], cB: 0.1, bB: 0.25, cape: -6, jaw: 4,
      legs: [[[-6, -26], [-18, -4]], [[14, -26], [22, -4]]] }),
    recover: (G) => azhul(G, { hip: [-2, -53], sh: [-2, -84], head: [4, -96], tip: -0.35, handF: [10, -30], cF: 1.5, handB: [-12, -32], cB: 1.7, cape: 4,
      legs: [[[-7, -29], [-12, -4]], [[6, -29], [8, -4]]] }),
    collapse: (G) => azhul(G, { hip: [-2, -32], sh: [8, -61], head: [17, -66], tip: -0.5, handF: [28, -5], cF: 0.4, handB: [12, -5], cB: 0.2, dim: true, noCrow: true, jaw: 3,
      legs: [[[-10, -8], [-24, -4]], [[10, -28], [12, -4]]] }),
    rise: (G) => azhul(G, { hip: [0, -55], sh: [3, -88], head: [9, -101], handF: [15, -38], cF: 1.5, bF: 1.4, handB: [-8, -40], cB: 1.6, cape: 1, noCrow: true }),
    dead: (G) => azhul(G, { hip: [-14, -9], sh: [18, -11], head: [35, -11], tip: 0.1, yaw: 0.75, handF: [24, -3], cF: 0.2, bF: 0.3, handB: [4, -4], cB: 0.2, capeTo: [-50, -5], dim: true, noCrow: true, noCrown: true, flat: true, crownAt: [62, -8], jaw: 3,
      legs: [[[-28, -10], [-42, -4]], [[-26, -7], [-40, -4]]] }),
  });

  /* Seele (Ankerpunkt = Schädelmitte; liegend: Boden): derselbe Schädel aus Licht, dahinter wehende Fahnen */
  function azSeele(G, o) {
    const J = igTurn(o.jaw), hr = 0.42, ch = Math.cos(hr), shh = Math.sin(hr), S = 0.86, [hx, hy] = o.at;
    igRender(G, {
      near: 30, far: -30, tilt: 0.06, ground: !!o.lie, edge: () => 'o',
      scene(x, y, z) {
        igD = 1e3; igM = 'soul'; igT = 0;
        const px = (x - hx) / S, pz = z / S;
        azSkull(px * ch + pz * shh, (y - hy) / S, -px * shh + pz * ch, J, true);
        igD *= S; if (igM !== 'ink') igM = 'soul';
        for (const p of o.wisps) igPut(igChain(x, y, z, p) * 0.8, 'soul', -0.16);
        if (o.lie) {      // Rippen und Arm des hingestreckten Königs
          const c = igBall(x + 5, y - 5, z, 10, 5.4, 7), s = (x + 40) / 3.6, u = (s - Math.round(s)) * 3.6;
          igPut(Math.max(Math.hypot(c + 0.4, u) - 1, Math.abs(x + 5) - 9) * 0.76, 'soul', 0.1); igPut(igBall(x + 5, y - 5, z, 8.4, 3.8, 5) * 0.8, 'soul', -0.42);
        }
        return igD;
      },
    });
  }
  const azWisps = (k) => [[[-3, 1, 2, 4.6], [-10, 2 + k, 1, 3], [-16, -1 - k, 0, 1.8], [-23, 2 + k, 0, 0.3]], [[-3, -4, 1, 3], [-9, -6 - k, 2, 2], [-17, -5 + k * 2, 1, 0.3]], [[-4, 5, 0, 3], [-10, 7 - k, 0, 1.8], [-18, 6 + k, 0, 0.3]]];
  FRAMES.azhulsoul = {
    fly0: (G) => azSeele(G, { at: [0, 0], jaw: 0.5, wisps: azWisps(0) }),
    fly1: (G) => azSeele(G, { at: [0, 0], jaw: 0.35, wisps: azWisps(1.6) }),
    down: (G) => azSeele(G, { at: [11, 8.4], jaw: 0.3, lie: true, wisps: [[[2, 6, 7, 1.7], [6, 1.6, 10, 1.5], [15, 1.4, 10, 0.5]], [[-12, 5, 0, 3], [-16, 2.6, 2, 2.2], [-20, 1.4, 2, 0.4]], [[-12, 5, -3, 2.6], [-17, 6, -3, 1.4], [-20, 5, -3, 0.3]]] }),
  };

  /* =========================================================
     Der Rattenkönig (v0.10.18) – als räumliche Form berechnet wie Azhul (igRender). Fußpunkt = Boden, schaut nach rechts;
     x nach vorn, y nach oben, z zum Betrachter. Ein buckliger Berg aus lebenden Ratten: jede ist eine eigene Form, ihre
     Schwänze laufen am Bauch in den namengebenden Knoten zusammen, in dem die Seuche glimmt – alle Leiber streben strahlenförmig
     von ihm weg. Darüber das Haupt unter einer Lederkapuze: Pestmaske, deren Schnabel im Biss aufklafft, und eine Knochenkrone.
     Zwei Arme aus Rattenleibern enden in Knochenkrallen. Drei Größen (Suffix '', M, S): die Ratten bleiben fast gleich groß,
     es werden weniger. Phase 2: Variante wrath – Knoten, Gläser und die Risse der Maske gleißen.
     ========================================================= */
  PAL.ratking = {
    k: '#0a0806',
    a: '#1a120c', b: '#33241a', c: '#563e2a', d: '#7e6042', e: '#a88860', f: '#d2b68a',      // braune Ratten
    0: '#101011', 1: '#232327', 2: '#3b3b42', 3: '#5a5a60', 4: '#7f7e79', 5: '#aca99a',      // graue Ratten
    m: '#150f10', n: '#2c2020', p: '#4a3734', q: '#74594e',                                  // schwarze Ratten
    A: '#34141a', B: '#74343a', C: '#b86a68', D: '#eaa89c',                                  // Schwänze, Ohren, Pfoten
    g: '#1d1810', h: '#50462f', i: '#8f8260', j: '#c6ba92', l: '#e9e0c0', W: '#fffbea',      // Knochen
    s: '#3a2a18', t: '#6e5434', u: '#ad8e5e', v: '#dcc496',                                  // Leder der Maske
    7: '#0e100c', 8: '#23271a', 9: '#474c30',                                                // Kapuze
    E: '#1a130a', F: '#4e3a18', G: '#92702c', I: '#dcb45a',                                  // Messing
    o: '#1c2a08', O: '#4c6e12', Q: '#90c422', x: '#d4ff5a', y: '#c8ff4a', Y: '#fbffe0', r: '#4a3a22', R: '#8a6a40',
  };
  VARIANTS.ratking = { wrath: { o: '#3a4a08', O: '#8ab018', Q: '#d8f840', x: '#faffb0', y: '#f4ff6a', Y: '#ffffff', r: '#a8e02a', R: '#eaff7a', B: '#8e2c34', C: '#d85c58', D: '#ffb0a0', 9: '#5a6a2a' } };
  Object.assign(GRID, { ratking: [250, 170, 110, 145], ratkingrat: [44, 30, 24, 22] });
  Object.assign(IG_RAMP, { furA: 'abcdef', furB: '012345', furC: 'mnpq', pink: 'ABCD', mask: 'stuv', cowl: '789', brass: 'EFGI', pest: 'oOQxY' });
  const rkH = (i, s) => dmHash(i * 7 + 3, s * 13 + 5);
  const RK_MAT = ['furA', 'furB', 'furA', 'furC', 'furB'];

  /* eine Ratte: P = Bauch auf der Unterlage, D = Blickrichtung, N = Rücken, s = Größe, m = Fell, up = hebt den Kopf,
     tail = Punkte des Schwanzes im Raum, legs = Beine (nur im Lauf), dim = Augen erloschen. Liefert [min, max, Form] */
  function rkRatte({ P, D, N, s, m, tone = 0, up = 0, tail, legs, dim, seed = 0 }) {
    const S = dmCross(D, N), at = (a, h, l) => [0, 1, 2].map((i) => P[i] + (D[i] * a + N[i] * h + S[i] * l) * s), T = tail.map((p, i) => [...p, (1.25 - i / tail.length * 0.95) * s]);
    const pts = [at(-7, 0, 5), at(-7, 0, -5), at(-6, 7, 0), at(12, 2 + up, 0), at(11, 0, 0), at(5, 8 + up, 3), at(5, 8 + up, -3), at(4, -1, 5), at(4, -1, -5), ...tail];
    const lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - 1.6 * s), hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + 1.6 * s);
    return [lo, hi, (x, y, z) => {
      const e = [(x - P[0]) / s, (y - P[1]) / s, (z - P[2]) / s], a = dmDot(e, D), h = dmDot(e, N), l = dmDot(e, S), al = Math.abs(l);
      const q = igBall(a, h - 3, l, 10, 6, 6);
      if (q < 6) {
        let d = igBall(a - 0.6, h - 2.9, l, 4.6, 3, 3);
        d = igJoin(d, igBall(a + 2.4, h - 3.7, l, 4.4, 4, 3.8), 1);      // runder Rücken
        d = igJoin(d, igCap(a, h, l, [5, 3.2 + up * 0.5, 0, 2.6], [10.2, 1.9 + up, 0, 0.9]), 0.7);
        igPut(d * s * 0.84, m, tone + (dmNoise(a * 0.45 + seed * 9, l * 1.5 + 30 + h * 0.4) - 0.5) * 0.55 - (h < 1.4 ? 0.14 : 0) - (a > 2.2 && a < 3.6 ? 0.1 : 0));      // Strähnen, dunkler Hals
        igPut(igBall(a - 4.2, h - 6 - up * 0.5, al - 1.8, 0.95, 1.7, 1.15) * s * 0.84, 'pink', l * S[2] < 0 ? -0.3 : 0);
        igPut(igBall(a - 7.2, h - 3.5 - up * 0.72, al - 1.4, 0.85, 0.85, 0.75) * s * 0.84, dim ? 'ink' : 'eye');
        igPut(igBall(a - 11, h - 1.9 - up, l, 0.7, 0.7, 0.7) * s * 0.84, 'pink', 0.2);
        if (legs) for (const [p0, p1] of legs) igPut(igCap(a, h, l, p0, p1) * s * 0.84, 'pink', p0[2] < 0 ? -0.3 : 0);
        else igPut(igCap(a, h, al, [3.8, 1, 2, 0.8], [5.8, -0.4, 2.6, 0.5]) * s * 0.84, 'pink', -0.24);
      } else igPut((q - 3) * s * 0.84, m);
      igPut(igChain(x, y, z, T) * 0.85, 'pink', -0.06);
    }];
  }

  /* Pestmaske im eigenen Raum: x zum Schnabel, y nach oben, z zur Seite; J dreht die untere Schnabelhälfte */
  function rkMaske(x, y, z, J, open, dim) {
    const az = Math.abs(z);
    let d = igBall(x + 1, y - 1, z, 9.4, 9.6, 8.4);
    d = igJoin(d, igCap(x, y, az, [6, 5.2, 2.4, 1.8], [-1, 6.4, 6.4, 1.6]), 1.4);
    let b = igChain(x, y, z, [[5, 0.6, 0, 6], [14, 0, 0, 4.6], [23, -3.2, 0, 3], [31, -9, 0, 0.7]]);
    b = Math.max(b, -(y + 1.6 + Math.max(0, x - 8) * 0.24));                                   // Unterkante: die Naht
    d = igJoin(d, b, 1.6);
    const seam = Math.abs(z) < 0.55 && x > 2 ? -0.4 : Math.abs(Math.sin(x * 1.1)) < 0.3 && x > 12 && az < 2 ? -0.2 : 0;
    igPut(d * 0.8, 'mask', 0.04 + seam);
    // untere Hälfte
    const [jx, jy] = J(x - 2, y + 2);
    let j = igChain(jx, jy, z, [[2, -1.6, 0, 4.6], [11, -2.6, 0, 3.4], [20, -5.6, 0, 2], [26.5, -9.4, 0, 0.5]]);
    j = Math.max(j, jy + 1.2 + Math.max(0, jx - 6) * 0.24);
    igPut(j * 0.8, 'mask', -0.16);
    if (open) {
      igPut(igBall(x - 7, y + 3.4, z, 8, 3.4, 3.4) * 0.8, 'pest', -0.3);
      for (let i = 0; i < 6; i++) { const u = 6 + i * 3.2; igPut(igCap(x, y, az, [u, -1.6 - Math.max(0, u - 8) * 0.24, 2.9 - i * 0.4, 0.95], [u + 0.5, -5 - Math.max(0, u - 8) * 0.24 - (i % 2 ? 0 : 1.6), 2.7 - i * 0.4, 0.3]) * 0.88, 'tooth', 0.1); }
      for (let i = 0; i < 5; i++) { const u = 5 + i * 3.4; igPut(igCap(jx, jy, az, [u, -1.4 - Math.max(0, u - 6) * 0.24, 2.4 - i * 0.35, 0.85], [u + 0.5, 1.8 - Math.max(0, u - 6) * 0.24, 2.4 - i * 0.35, 0.3]) * 0.88, 'tooth', 0.04); }
    }
    // Gläser in Messing
    const gx = x - 6, gy = y - 2.4, gz = az - 6, r = Math.sqrt((gx * 0.62 - gz * 0.62) ** 2 + gy * gy), w = gx * 0.7 + gz * 0.7;
    igPut((Math.hypot(r - 3.7, w - 0.4) - 1.15) * 0.8, 'brass', 0.06);
    igPut(Math.max(igBall(gx, gy, gz, 3.6, 3.5, 3.6), w - 1.6) * 0.8, dim ? 'ink' : dmLen(gx - 1.6, gy - 1.3, gz - 0.6) < 1.7 ? 'glint' : 'eye');
    // Riemen
    igPut(Math.max(igBall(x + 1, y - 1, z, 9.9, 10.1, 8.9), Math.abs(y - 2.4 + x * 0.1) - 1, x - 3) * 0.8, 'cowl', 0.1);
  }
  // Knochenkrone im Raum des Hauptes: Reif aus gebundenen Knochen, Zacken aus Rippen und Unterarmknochen, vorn ein Rattenschädel
  const RK_SPIKES = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + 0.35, h = [13, 7.5, 14, 7, 12, 3, 13, 8, 15, 7][i]; return [Math.cos(a), Math.sin(a), h]; });
  function rkKrone(x, y, z) {
    const q = Math.sqrt((x + 1) * (x + 1) + z * z), ph = Math.atan2(z, x + 1), kn = Math.cos(ph * 9);
    igPut(Math.hypot((q - 9) * 0.9, (y - 9.4) * 0.6) - 1.5 - kn * 0.3, 'tooth', kn < -0.6 ? -0.4 : -0.16);
    for (const [c, s, h] of RK_SPIKES) {
      const A = [c * 9 - 1, 10, s * 9], M = [c * 10.6 - 1, 10 + h * 0.55, s * 10.6], B = [c * 10.6 - 1.4, 10 + h, s * 10.6];
      igPut(igChain(x, y, z, [[...A, 2], [...M, 1.35], [...B, 0.25]]) * 0.86, 'tooth', s < -0.2 ? -0.42 : -0.02 - (1 - igQ) * 0.1);
    }
    let d = igBall(x - 9, y - 11, z, 3, 3, 2.7); d = igJoin(d, igCap(x, y, z, [10, 10, 0, 2], [14.6, 8.6, 0, 1]), 1);
    igPut(d * 0.86, 'tooth', 0.06);
    igPut(igBall(x - 10.8, y - 11.4, Math.abs(z) - 2, 1, 1.1, 1) * 0.86, 'ink');
  }

  /** o: { tall, wide, lean, dy, head: [x, y], tip, jaw, fc, bc (Krallen [x, y]), fe, be (Ellbogen), fa, ba (Krallenwinkel), ph (0–3 Gewimmel),
          dead, roll (Viertelumdrehung) } – Maße in Bildpixeln der vollen Größe, y nach oben; k = Größe des Mantels */
  function ratKing(G, o, k) {
    const H = (o.tall || 1) * k, W = (o.wide || 1) * k, ln = (o.lean || 0) * k, ph = o.ph || 0, rs = 0.92 + 0.2 * k, roll = o.roll, R = 37 * k;
    const parts = [], put = (p) => parts.push(p), box = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    // Kern: breiter Fuß, Buckel im Rücken, Schultern nach vorn; gewälzt eine Kugel, tot ein flacher Haufen
    const core = roll !== undefined ? (x, y, z) => dmLen(x, y - R, z * 1.25) * 0.94 - (R - 4 * rs) * 0.94
      : o.dead ? (x, y, z) => igJoin(igBall(x + 4 * k, y, z, 40 * k, 17 * k, 24 * k), igBall(x + 16 * k, y - 8 * k, z, 20 * k, 16 * k, 18 * k), 8)
      : (x, y, z) => {
        let d = igBall(x - ln * 0.2, y - 15 * H, z, 32 * W, 25 * H, 25 * k);
        d = igJoin(d, igBall(x + 6 * W - ln * 0.6, y - 45 * H, z, 24 * W, 26 * H, 21 * k), 9 * k);
        return igJoin(d, igBall(x - 9 * W - ln, y - 58 * H, z, 14 * W, 13 * H, 15 * k), 8 * k);
      };
    const grad = (x, y, z) => dmNorm([core(x + 0.5, y, z) - core(x - 0.5, y, z), core(x, y + 0.5, z) - core(x, y - 0.5, z), core(x, y, z + 0.5) - core(x, y, z - 0.5)]);
    const onFace = (x, y) => { let z = 60; for (let i = 0; i < 60; i++) { const d = core(x, y, z); if (d < 0.1) return z; z -= Math.max(0.1, d * 0.8); if (z < -2) return null; } return z; };
    // der Knoten am Bauch
    const spin = roll !== undefined ? igTurn(-roll * Math.PI / 2) : null, KX = roll !== undefined ? 0 : o.dead ? 6 * k : 6 * W + ln * 0.5, KY = roll !== undefined ? R : o.dead ? 11 * k : 31 * H, KZ = onFace(KX, KY), KN = [KX, KY, KZ], kr = 7.6 * Math.sqrt(k);
    // das Haupt
    const hk = 0.32 + 0.68 * k, hd = roll !== undefined ? [R * 0.5, R * 1.08] : o.dead ? [33 * k, 11 * hk] : [(o.head ? o.head[0] : 21) * W + ln, (o.head ? o.head[1] : 66) * H], HZ = roll !== undefined ? 23 * k : o.dead ? 22 * k : 9 * k;

    // Ratten: in Ringen um den Knoten, dazu ein Kranz am Umriss; alle streben von ihm weg und zeigen dem Betrachter die Flanke
    const rats = [], rat = (p, sn, i, rimmed, far) => {
      const h1 = rkH(i, 1), h2 = rkH(i, 2), h3 = rkH(i, 3), s = rs * (0.92 + 0.34 * h1), wob = ph * Math.PI / 2 + i * 2.4;
      let a = Math.atan2(p[1] - KY, p[0] - KX) + (h2 - 0.5) * (rimmed ? 1 : far ? 2.2 : 0.8) + (rimmed ? 0 : 0.2) + Math.sin(wob) * 0.05;
      if (p[1] < 9 * rs && roll === undefined) a = Math.cos(a) < 0 ? Math.PI - 0.1 : 0.1;                       // unten laufen sie am Boden
      let D = [Math.cos(a), Math.sin(a), 0]; D = dmNorm(dmV(dmV(D, sn, -dmDot(D, sn) * 0.8), sn, rimmed ? 0.1 : 0.16));
      const flip = spin ? (h3 < 0.5 ? 1 : -1) : D[0] < 0 ? -1 : 1, side = dmNorm([-D[1] * flip, D[0] * flip, 0]);
      let N = dmV([side[0], side[1], side[2]], sn, 0.42 + h3 * 0.3); N = dmNorm(dmV(N, D, -dmDot(N, D)));
      const P = dmV(dmV(dmV(p, D, Math.sin(wob) * 0.9), N, -2.8 * s), sn, 1.2 * s); if (roll === undefined) P[1] = Math.max(P[1], 0.8);
      const B = dmV(dmV(P, D, -6.4 * s), N, 2.4 * s), nb = [-D[0], -D[1], -D[2]], lim = rimmed ? 9 * s : 13 * s;
      let to = dmV(KN, B, -1); const l = dmLen(...to), tl = Math.min(l, lim); to = dmV([0, 0, 0], to, 1 / (l || 1));
      const wig = Math.sin(wob * 1.3) * 1.5, tail = [B, ...[0.34, 0.68, 1].map((q, n) => { const m = dmV(dmV(B, dmV(nb, dmV(to, nb, -1), q), tl * q), N, n % 2 ? wig : -wig), g = core(...m); return g < 0.9 ? dmV(m, grad(...m), 0.9 - g) : g > 4 ? dmV(m, sn, 2 - g) : m; })];
      for (const q of tail) q[1] = Math.max(1, q[1]);
      rats.push(rkRatte({ P, D, N, s, m: RK_MAT[Math.floor(h3 * 5) % 5], tone: (rkH(i, 4) - 0.5) * 0.2, up: (rimmed ? 1.8 : 1.2) + rkH(i, 5 + (ph >> 1)) * 1.6, tail, dim: o.dead || h1 < 0.3, seed: rkH(i, 11) * 40 }));
    };
    let i = 0;
    for (let v = 0; v < 8; v++) {
      const rr = kr + (7 + v * 9.6) * rs, nn = Math.floor(Math.PI * 2 * rr / (10.6 * rs));
      for (let u = 0; u < nn; u++) {
        i++;
        const a = (u + (v & 1) * 0.5 + (rkH(i, 8) - 0.5) * 0.4) / nn * Math.PI * 2 + v * 0.5 - (spin ? roll * Math.PI / 2 : 0), r1 = rr + (rkH(i, 9) - 0.5) * 4, x = KX + Math.cos(a) * r1, y = KY + Math.sin(a) * r1;
        if (y < 2.6 * rs || core(x, y, 0) > -4 * rs) continue;
        const z = onFace(x, y); if (z === null || (!o.dead && Math.hypot(x - hd[0], y - hd[1]) < 8 * hk)) continue;
        rat([x, y, z], grad(x, y, z), i, false, v > 1);
      }
    }
    const ring = 200; let acc = 5 * rs, last = null, C = roll !== undefined ? [0, R] : o.dead ? [-4 * k, 2] : [0, 34 * H], n = 200;
    for (let q = 0; q <= ring; q++) {
      const a = roll !== undefined ? q / ring * Math.PI * 2 - roll * Math.PI / 2 : -0.75 + q / ring * (Math.PI + 1.5), c = Math.cos(a), s = Math.sin(a);
      let r = 0; for (let j = 0; j < 80; j++) { const d = core(C[0] + c * r, C[1] + s * r, 0); if (d > -0.1) break; r += Math.max(0.1, -d * 0.8); }
      const p = [C[0] + c * r, C[1] + s * r, 0]; if (last) acc += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
      if (acc < 11 * rs || p[1] < 2.5 * rs) continue;
      acc = 0; n++; 
      if (!o.dead && Math.hypot(p[0] - hd[0], p[1] - hd[1]) < 13 * hk) continue;
      rat([p[0], p[1], (rkH(n, 6) - 0.4) * 9], grad(...p), n, true);
    }
    rats.forEach(put);
    put([[-60, -8, -40], [60, 110, 40], (x, y, z) => igPut(core(x, y, z) * 0.85, 'furC', -0.42)]);
    // Knoten: verschlungene Schwänze um die glimmende Seuche
    const loops = Array.from({ length: 7 }, (_, j) => { const a0 = j * 0.7 + (spin ? -roll * Math.PI / 2 : 0), t = 0.5 + 0.5 * rkH(j, 21); return Array.from({ length: 6 }, (_, m) => { const a = a0 + m * 0.62, r = kr * (0.35 + 0.75 * Math.abs(Math.cos(m * 0.6 + j * 1.3 * t))); return [KX + Math.cos(a) * r, KY + Math.sin(a) * r, KZ + 3.8 - r * 0.28 + Math.sin(m * 2.1 + j) * 1.4, 1.25 - Math.abs(m - 2.5) * 0.12]; }); });
    box(loops.flat(), 4, (x, y, z) => { igPut(igBall(x - KX, y - KY, z - KZ, kr * 1.05, kr * 1.05, 3.4) * 0.85, 'pest', o.dead ? -0.5 : 0); for (const L of loops) igPut(igChain(x, y, z, L) * 0.85, 'pink', 0.04); });

    // Arme aus Ratten, die sich aneinander festbeißen; Knochenkrallen
    const arm = (S, E, Hn, ang, back, id) => {
      const fing = [];
      for (let j = 0; j < 4; j++) {
        const s = j - 1.5, aa = ang + s * 0.3, bb = aa - 0.5, p0 = [Hn[0] + Math.cos(ang) * 2 - Math.sin(ang) * s * 1.7, Hn[1] + Math.sin(ang) * 2 + Math.cos(ang) * s * 1.7, Hn[2] + s * 1.6], l1 = 5.6 * hk, l2 = 8.4 * hk;
        const p1 = [p0[0] + Math.cos(aa) * l1, p0[1] + Math.sin(aa) * l1, p0[2] + s], p2 = [p1[0] + Math.cos(bb) * l2, p1[1] + Math.sin(bb) * l2, p1[2]]; for (const p of [p1, p2]) p[1] = Math.max(0.8, p[1]);
        fing.push([p0, p1, p2]);
      }
      box([S, E, Hn, ...fing.flat()], 6, (x, y, z) => {
        igPut(igJoin(igCap(x, y, z, [...S, 5.4 * k], [...E, 3.8 * k]), igCap(x, y, z, [...E, 3.8 * k], [...Hn, 2.8 * k]), 2) * 0.86, 'furC', back ? -0.42 : -0.3);
        for (const [p0, p1, p2] of fing) { igPut(igCap(x, y, z, [...p0, 1.9], [...p1, 1.5]) * 0.88, 'tooth', back ? -0.36 : -0.12); igPut(igBall(x - p1[0], y - p1[1], z - p1[2], 2, 2, 2) * 0.88, 'tooth', back ? -0.3 : 0); igPut(igCap(x, y, z, [...p1, 1.8], [...p2, 0.3]) * 0.88, 'tooth', back ? -0.26 : 0.06); }
      });
      const segs = [[S, E, 0.3], [S, E, 0.92], [E, Hn, 0.72]];
      segs.forEach(([a, b, q], j) => {
        const D = dmNorm(dmV(b, a, -1)), side = dmNorm(dmCross(D, [0, 0, 1])), Nn = dmNorm([side[0] * -0.45, side[1] * -0.45 + 0.25, 0.8]), N = dmNorm(dmV(Nn, D, -dmDot(Nn, D)));
        const P = dmV(vhMix(a, b, q), N, (3.4 - j * 0.6) * k), s = rs * (1 - j * 0.07), B = dmV(P, D, -6 * s), tail = [dmV(B, N, 2 * s), dmV(dmV(B, D, -4 * s), N, 2.4 * s), dmV(dmV(B, D, -8 * s), N, 1.4 * s), [B[0] - D[0] * 10 * s, B[1] - D[1] * 10 * s - 3, B[2] + 2]];
        put(rkRatte({ P, D, N, s, m: back ? 'furC' : RK_MAT[(j + id) % 3], tone: back ? -0.12 : 0.04, up: 0.4, tail, dim: o.dead }));
      });
    };
    if (roll === undefined) {
      const p3 = (p, z) => [p[0] * W + ln, p[1] * H, z * k], sb = p3([-6, 60], -15), sf = p3([12, 53], 15);
      const bc = p3(o.bc || [-30, 14], -20), be = p3(o.be || [-32, 40], -22), fc = p3(o.fc || [37, 14], 20), fe = p3(o.fe || [35, 38], 22);
      if (o.dead) { arm([14 * k, 14 * k, 2], [36 * k, 20 * k, -2], [56 * k, 8, -2], -0.4, false, 0); arm([-24 * k, 14 * k, 4], [-42 * k, 13 * k, 8], [-50 * k, 5, 10], Math.PI + 0.3, false, 1); }
      else { arm(sb, be, bc, o.ba ?? -1.9, true, 1); arm(sf, fe, fc, o.fa ?? -1.2, false, 0); }
    }

    // Haupt: Kapuze, Maske, Krone
    const hr = roll !== undefined ? 0.75 : 0.5, ch = Math.cos(hr), shh = Math.sin(hr), tip = (o.tip || 0) + (roll !== undefined ? -roll * Math.PI / 2 : 0), P = igTurn(-tip), Pf = igTurn(tip), J = igTurn(o.jaw || 0);
    if (spin) { const p = spin(hd[0], hd[1] - R); hd[0] = p[0]; hd[1] = p[1] + R; }
    const Hp = (x, y, z) => { const [a, b] = Pf((x * ch - z * shh) * hk, y * hk); return [hd[0] + a, hd[1] + b, HZ + (x * shh + z * ch) * hk]; };
    const cs = []; for (const x of [-15, 33]) for (const y of [-20, 30]) for (const z of [-14, 14]) cs.push(Hp(x, y, z));
    box(cs, 1, (vx, vy, vz) => {
      const [u, v] = P(vx - hd[0], vy - hd[1]), pz = vz - HZ, x = (u * ch + pz * shh) / hk, y = v / hk, z = (-u * shh + pz * ch) / hk;
      const d0 = igD; igD = d0 / hk;
      rkMaske(x, y, z, J, (o.jaw || 0) > 0.1, o.dead);
      const fold = Math.sin(Math.atan2(y, x + 3) * 8 + z * 0.4), rag = dmNoise(x * 0.4 + 40, z * 0.4 + 9) * 7;
      igPut(Math.max(igCarve(igBall(x + 3.4, y + 1, z, 12.2, 13.4, 11.6) - fold * 0.5, igBall(x - 8, y, z, 13, 11, 9.6), 1), -(y + 13 - rag)) * 0.72, 'cowl', fold * 0.16 + 0.04);
      if (!o.dead) rkKrone(x + 1, y - 1.4, z);
      igD = igD === d0 / hk ? d0 : igD * hk;
    });
    if (o.dead) {      // die Krone ist davongerollt
      const kx = -43 * k, ky = 9.4 * hk, Q = igTurn(1.15);
      box([[kx - 24, 0, -4], [kx + 18, 26, 26]], 1, (x, y, z) => { const [a, b] = Q((x - kx) / hk, (y - ky) / hk), d0 = igD; igD = d0 / hk; rkKrone(a, b + 9, (z - 14) / hk); igD = igD === d0 / hk ? d0 : igD * hk; });
    }

    const scene = (x, y, z) => {
      igD = 1e3; igM = 'furC'; igT = 0;
      for (const [lo, hi, f] of parts) {
        const e = dmLen(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2]));
        if (e > igD) continue;
        if (e > 3) { igPut(e, 'furC'); continue; }
        f(x, y, z);
      }
      return igD;
    };
    const paint = (x, y, z, n, m, kk) => {
      const b = azBay(x, y), e = [KX - x, KY - y, KZ + 2 - z], d = dmLen(...e);
      if (m === 'pest') { const q = o.dead ? 0.1 : 1.15 - d / (kr * 1.5) + b * 0.3; return 'oOQxY'[Math.max(0, Math.min(4, Math.floor(q * 5)))]; }
      if (!o.dead && (m === 'pink' || m[0] === 'f') && d < kr * 2.1 && d > 0.1) {      // Widerschein der Seuche
        const q = Math.max(0, dmDot(n, e) / d) * (1.2 - d / (kr * 2)) + b * 0.24;
        if (q > 0.66) return 'Q'; if (q > 0.46) return 'O';
      }
      if (m === 'mask') {      // Risse und altes Blut
        const v = dmNoise(x * 0.17 + z * 0.1 + 71, y * 0.17 + 13), g = Math.hypot(dmNoise((x + 1) * 0.17 + z * 0.1 + 71, y * 0.17 + 13) - v, dmNoise(x * 0.17 + z * 0.1 + 71, (y + 1) * 0.17 + 13) - v) + 0.012;
        return Math.abs(v - 0.5) / g < 0.42 && kk > 0.15 ? (kk > 0.5 ? 'R' : 'r') : null;
      }
      return null;
    };
    igRender(G, { scene, near: 52, far: -46, tilt: 0.06, ground: true, paint, gap: 3 });
  }

  FRAMES.ratking = {};
  for (const [sfx, k] of [['', 1], ['M', 0.85], ['S', 0.75]]) {
    const P = (o) => (G) => ratKing(G, o, k);
    for (let i = 0; i < 4; i++) FRAMES.ratking['walk' + i + sfx] = P({ ph: i, head: [21, 66 + (i & 1)], fc: [37 + [2, 0, -2, 0][i], 14 + (i === 1 ? 3 : 0)], bc: [-30 - [2, 0, -2, 0][i], 14 + (i === 3 ? 3 : 0)] });
    Object.assign(FRAMES.ratking, {
      ['biteWind' + sfx]: P({ lean: -5, tall: 1.03, head: [17, 69], tip: 0.35, jaw: 0.3, fe: [37, 36], fc: [46, 24], fa: 0.3, be: [-32, 58], bc: [-34, 76], ba: 1.8 }),
      ['bite' + sfx]: P({ ph: 1, lean: 9, tall: 0.96, head: [31, 60], tip: -0.12, jaw: 0.62, fe: [38, 48], fc: [50, 38], fa: 0, be: [-26, 42], bc: [-28, 20], ba: -1.6 }),
      ['carpetWind' + sfx]: P({ ph: 2, tall: 1.14, wide: 0.93, head: [13, 69], tip: 0.42, jaw: 0.5, fe: [44, 62], fc: [54, 88], fa: 1.1, be: [-36, 68], bc: [-38, 90], ba: 1.8 }),
      ['rollWind' + sfx]: P({ ph: 3, tall: 0.8, wide: 1.06, lean: 3, head: [28, 62], tip: -0.2, fe: [31, 28], fc: [37, 8], fa: -1.2, be: [-34, 34], bc: [-34, 8], ba: -1.9 }),
      ['recover' + sfx]: P({ ph: 1, lean: -4, tall: 0.94, head: [20, 62], tip: -0.4, jaw: 0.18, fe: [31, 32], fc: [30, 9], fa: -1.4, be: [-30, 34], bc: [-28, 9], ba: -1.8 }),
      ['dead' + sfx]: P({ dead: true, tip: -0.2, jaw: 0.25 }),
    });
    for (let i = 0; i < 4; i++) FRAMES.ratking['roll' + i + sfx] = P({ roll: i, ph: i });
  }

  // einzelne Ratte (abgeschlagen, Rattenteppich, Rattenflut); Fußpunkt = Boden
  PAL.ratkingrat = PAL.ratking;
  VARIANTS.ratkingrat = { wrath: { y: '#f4ff6a', B: '#8e2c34', C: '#d85c58', D: '#ffb0a0' } };
  function rkLaeufer(G, m, ph, air) {
    const yaw = 0.3, D = dmNorm([Math.cos(yaw), air ? 0.12 : 0, Math.sin(yaw)]), N = dmNorm(dmV([0, 1, 0], D, -D[1])), s = 1.12, y0 = air ? 5 : ph ? 2.3 : 1.7, P = [-4, y0, 0];      // die Nase ragt so weit über den Fußpunkt wie die Trefferzone des Teppichs (RATKING.carpet.front)
    const st = air ? [[6, 3], [6, 3], [-7, -4], [-7, -4]] : ph ? [[3, -1], [6.4, 2.4], [-1, 3], [-6.4, -3.4]] : [[6.4, 2.4], [3, -1], [-6.4, -3.4], [-1, 3]], fy = (air ? 1 : 0) - y0 / s + 0.7;
    const legs = [[3.6, 2.2], [3.6, -2.2], [-3, 2.8], [-3, -2.8]].map(([a, l], i) => [[a, 1.6, l, 1.1], [st[i][0], air ? 0 : fy + (i % 3 ? 0.6 : 0), l * 1.1, 0.7]]);
    const w = air ? -3 : ph ? 1.4 : -1.2, tail = [[-7, y0 + 3, 0], [-11, y0 + 2.6 + w, 0], [-15.4, y0 + 1.6 - w * 0.4, 1], [-20, y0 + 2.4 + w * 0.8, 1]].map(([a, h, z]) => [a * Math.cos(yaw) - 4, Math.max(0.9, h), z]);
    const [lo, hi, f] = rkRatte({ P, D, N, s, m, tone: 0.06, up: 0.8, tail, legs });
    igRender(G, { near: 14, far: -14, tilt: 0.1, ground: true, gap: 3, scene: (x, y, z) => { igD = 1e3; igM = m; igT = 0; const e = dmLen(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2])); if (e > 3) igD = e; else f(x, y, z); return igD; } });
  }
  FRAMES.ratkingrat = {
    crawl0: (G) => rkLaeufer(G, 'furA', 0),
    crawl1: (G) => rkLaeufer(G, 'furA', 1),
    grey0: (G) => rkLaeufer(G, 'furB', 0),
    grey1: (G) => rkLaeufer(G, 'furB', 1),
    air: (G) => rkLaeufer(G, 'furA', 0, true),
  };

  /* =========================================================
     Draugmar, der Ertrunkene Kapitän (v0.10.20) – als räumliche Form berechnet wie Azhul (igRender). Fußpunkt = Boden, schaut nach
     rechts; x nach vorn, y nach oben, z zum Betrachter. Halb Kapitän, halb Krake, und mit seinem Schiff verwachsen: aus dem
     Rücken brechen Spanten mit Plankenresten, daran hängt eine Laterne voll Geisterlicht. Der Bauch ist aufgerissen, darin glimmt
     dasselbe Licht wie in den Pforten des Wracks. Krakenarme mit Saugnäpfen tragen ihn, der hintere Arm ist selbst einer. Dreispitz
     mit Goldborte, Tangbart, Seepocken. Der Anker hängt in der vorderen Pranke; im Flug und an der Kette zeichnet ihn
     draugmaranchor. Die Handpunkte müssen zu draugHand (js/bosses.js) passen. Phase 2: Variante wrath.
     ========================================================= */
  PAL.draugmar = {
    k: '#05070a',
    0: '#0c1412', 1: '#1e2e2a', 2: '#3a5046', 3: '#5e7564', 4: '#879a7c', 5: '#b2bf94', 6: '#e2e6c2', K: '#35505a', L: '#64868a',      // aufgedunsene Haut, Adern
    m: '#17070f', n: '#3c1020', p: '#6c1f32', q: '#9c3a44', M: '#cc6a60', N: '#f0aa8c',                                             // Krakenhaut
    A: '#3a1c24', B: '#84565a', C: '#c89c90', D: '#f6dcc4',                                                                         // Saugnäpfe
    a: '#080d14', b: '#122230', c: '#1f3a4c', d: '#345a6a', e: '#588488', f: '#92b4a6',                                             // Mantel
    s: '#33210e', t: '#77501e', u: '#c08c38', v: '#ffe09a',                                                                         // Goldborte
    7: '#0c0d13', 8: '#262a34', 9: '#505a66',                                                                                       // Filz des Dreispitzes
    g: '#17160f', h: '#4a4636', i: '#8a8268', j: '#c0b896', l: '#e8e2c6', W: '#fffdec',                                            // Knochen, Seepocken
    S: '#130d0a', T: '#30221a', H: '#5c4632', V: '#947a56',                                                                         // Spanten
    r: '#142a16', R: '#30602a', Z: '#74a044',                                                                                       // Tang
    z: '#0b0d12', E: '#20262f', F: '#4a5562', G: '#8492a0', I: '#d4e0e8', X: '#4c2614', U: '#96542a',                              // Eisen, Rost
    o: '#062530', O: '#10606c', Q: '#36b4b0', x: '#92ffe8', y: '#92ffe8', Y: '#f4fffc',                                             // Seelenlicht
  };
  VARIANTS.draugmar = { wrath: { o: '#0c4048', O: '#1c9a98', Q: '#6af4dc', x: '#d0fff6', y: '#c4fff4', Y: '#ffffff', K: '#1f8a88', L: '#6ae8d8',
    n: '#54101e', p: '#96222c', q: '#cc423c', M: '#f47a54', N: '#ffc49a', c: '#24485a', R: '#3f8a34', Z: '#a4d85a' } };
  PAL.draugmaranchor = PAL.draugmar;
  VARIANTS.draugmaranchor = { hot: { z: '#6a8aa8', E: '#a8c8e8', F: '#d4e8fc', G: '#f4faff', I: '#ffffff', X: '#b8d4f0', U: '#e8f4ff', H: '#a8c8e8', V: '#e8f4ff', T: '#8aa8c8' } };
  Object.assign(GRID, { draugmar: [330, 250, 160, 230], draugmaranchor: [90, 80, 45, 56] });
  Object.assign(IG_RAMP, { kraken: 'mnpqMN', sucker: 'ABCD', coat: 'abcdef', plank: 'STHV', tang: 'rRZ' });

  // glatte Kurve durch räumliche Stützpunkte (Catmull-Rom), n Stücke
  function dgCurve3(pts, n) {
    const out = [], S = pts.length - 1;
    for (let k = 0; k <= n; k++) {
      const g = Math.min(S - 1e-6, k / n * S), i = Math.floor(g), t = g - i, t2 = t * t, t3 = t2 * t, p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(S, i + 2)]];
      out.push([0, 1, 2].map((d) => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t2 + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t3)));
    }
    return out;
  }
  /* Krakenarm: verjüngte Kette mit zwei Reihen Saugnäpfen auf der Seite side (+1/-1). Kommt in Stücken zu vier Gliedern in die
     Teileliste, damit der Strahl nur nahe Stücke misst */
  function dgTentakel(add, pts, r0, r1, side = 1, tone = 0, n = 16, floor = true, face = 0.42) {
    const P = dgCurve3(pts, n), R = P.map((_, i) => r0 + (r1 - r0) * Math.pow(i / n, 0.82)), seg = [], WP = [0];
    if (floor) P.forEach((p, i) => { p[1] = Math.max(p[1], R[i] * 0.86); });
    for (let i = 0; i < n; i++) {
      const e = dmV(P[i + 1], P[i], -1), l = dmLen(...e) || 1, t = dmNorm(e);
      let N = [-t[1] * side, t[0] * side, face]; N = dmNorm(dmV(N, t, -dmDot(N, t)));
      seg.push({ A: vhAt(P[i], R[i]), B: vhAt(P[i + 1], R[i + 1]), t, N, C: dmCross(t, N) });
      WP.push(WP[i] + l / (0.98 * (R[i] + R[i + 1]) / 2));
    }
    for (let k = 0; k < n; k += 4) {
      const e = Math.min(n, k + 4);
      add(P.slice(k, e + 1), R[k] + 1.4, (x, y, z) => {
        let d = 1e3, bi = k, bq = 0;
        for (let i = k; i < e; i++) { const v = igCap(x, y, z, seg[i].A, seg[i].B); if (v < d) { d = v; bi = i; bq = igQ; } }
        const s = seg[bi], r = s.A[3] + (s.B[3] - s.A[3]) * bq, o = [x - s.A[0] - (s.B[0] - s.A[0]) * bq, y - s.A[1] - (s.B[1] - s.A[1]) * bq, z - s.A[2] - (s.B[2] - s.A[2]) * bq], h = dmDot(o, s.N), w = WP[bi] + (WP[bi + 1] - WP[bi]) * bq;
        const spot = dmNoise(w * 2.1 + 40 + r0 * 9, dmDot(o, s.C) / r * 1.3 + 20);
        igPut((d - Math.sin(w * 6.28) * 0.05 * r) * 0.88, 'kraken', tone + (h > r * 0.1 ? 0.02 : spot > 0.64 ? -0.3 : spot < 0.24 ? 0.1 : 0));
        if (r > 1.5 && h > 0 && d < 4) {
          const u = (w - Math.round(w)) * 0.98 * r, b = Math.abs(dmDot(o, s.C)) - r * 0.45, q = Math.hypot(u, b);
          igPut((dmLen(u, b, (h - r * 0.88) * 1.3) - r * 0.36) * 0.76, 'sucker', tone * 0.6 + (q < r * 0.16 ? -0.55 : 0.04));
        }
      });
    }
  }
  /* Anker: Ring bei P, Schaft in Richtung ang (rad, y nach oben), Stock quer zum Betrachter gekippt */
  function dgAnker(add, P, ang, len, k = 1) {
    const c = Math.cos(ang), s = Math.sin(ang), at = (u, v, w = 0) => [P[0] + c * u - s * v, P[1] + s * u + c * v, P[2] + w];
    const arms = [1, -1].map((q) => igArc([len, 0, 0], [len - 1 * k, q * 11 * k, 0], [len - 12 * k, q * 14.5 * k, 0], 2.7 * k, 1.5 * k, 5));
    add([at(-4 * k, -17 * k, 7), at(-4 * k, 17 * k, -7), at(len + 4 * k, 17 * k, 7), at(len + 4 * k, -17 * k, -7)], 2, (x, y, z) => {
      const dx = x - P[0], dy = y - P[1], u = dx * c + dy * s, v = -dx * s + dy * c, w = z - P[2];
      igPut((Math.hypot(Math.hypot(u, v) - 3.1 * k, w) - 1.05 * k) * 0.86, 'steel', 0.06);
      igPut(igCap(u, v, w, [3 * k, 0, 0, 1.9 * k], [len, 0, 0, 2.6 * k]) * 0.88, 'steel', 0);
      igPut(igCap(u, v, w, [6.4 * k, -9.5 * k, -4 * k, 1.3 * k], [6.4 * k, 9.5 * k, 4 * k, 1.3 * k]) * 0.88, 'steel', 0.08);
      for (const q of [1, -1]) igPut(igBall(u - 6.4 * k, v - q * 9.5 * k, w - q * 4 * k, 1.9 * k, 1.9 * k, 1.9 * k) * 0.88, 'steel', 0.12);
      for (const a of arms) igPut(igChain(u, v, w, a) * 0.86, 'steel', 0);
      const av = Math.abs(v), fu = u - len + 11 * k, fv = av - 13.4 * k, a1 = fu * 0.5 + fv * 0.86, a2 = fu * 0.86 - fv * 0.5;      // Flunken
      igPut(Math.max(igBall(a2, a1, w, 6.4 * k, 1.9 * k, 4.6 * k)) * 0.8, 'steel', 0.14);
      igPut(igCap(u, av, w, [len - 14 * k, 14.6 * k, 0, 1.6 * k], [len - 19 * k, 17 * k, 0, 0.3]) * 0.86, 'steel', 0.18);
    });
  }
  // Seepocke: Kegelstumpf mit dunklem Loch; Mitte p, Achse nach außen a
  function dgPocke(x, y, z, p, a, r) {
    const e = [x - p[0], y - p[1], z - p[2]], h = dmDot(e, a), q = dmLen(e[0] - a[0] * h, e[1] - a[1] * h, e[2] - a[2] * h);
    igPut(Math.max(q - r + Math.max(0, h) * 0.42, h - r * 1.05, -h - r) * 0.72, h > r * 0.72 && q < r * 0.36 ? 'ink' : 'tooth', -0.14 + Math.sin(Math.atan2(e[1], e[0] + e[2]) * 5) * 0.12);
  }

  // Haupt im eigenen Raum (x zum Gesicht, y nach oben, z zur Seite): aufgedunsen, tote Augenhöhlen mit Seelenlicht, Rachen
  function dgHaupt(x, y, z, open, dim) {
    const az = Math.abs(z);
    let d = igBall(x, y - 1, z, 9.4, 10, 8.8);
    d = igJoin(d, igBall(x - 3.4, y + 6.4 + open * 1.6, z, 6.4, 4.8 + open, 6.6), 3);                         // Kinn
    d = igJoin(d, igBall(x - 5.2, y + 2, az - 5, 4.2, 4, 3.6), 1.6);                                          // Hängebacken
    d = igJoin(d, igCap(x, y, az, [8.8, 4.4, 0.8, 1.7], [4.6, 5.2, 6.8, 1.8]), 1.2);                          // Brauenwulst
    d = igCarve(d, igBall(x - 8.4, y - 1.6, az - 3.7, 3.1, 2.7, 2.6), 0.8);
    d = igCarve(d, igBall(x - 10.4, y + 5.6 + open * 0.8, z, 6, 1.1 + open * 2.8, 4.6), 0.6);
    igPut(d * 0.84, 'flesh', y < -1 ? -0.06 : 0.02);
    igPut(igBall(x - 7.6, y - 1.6, az - 3.6, 2.4, 2.4, 2.2) * 0.86, 'ink');
    if (!dim) igPut(igBall(x - 9, y - 1.5, az - 3.7, 1.5, 1.5, 1.5) * 0.86, dmLen(x - 10.4, y - 1.8, az - 3.6) < 1.1 ? 'glint' : 'eye');
    igPut(igJoin(igCap(x, y, z, [9.4, 3.4, 0, 1.3], [11.6, -1.4, 0, 2]), igBall(x - 10.6, y + 1.6, az - 1.5, 1.4, 1.3, 1.2), 0.8) * 0.86, 'flesh', 0.08);      // Nase
    igPut(igBall(x - 6, y + 5.6 + open * 0.8, z, 5, 1 + open * 2.6, 4.4) * 0.8, 'ink');
    if (open > 0.4 && !dim) igPut(igBall(x - 7.4, y + 5.8 + open * 0.9, z, 4.2, open * 2, 2.9) * 0.8, 'maulglut');
    for (const [tx, tz, l] of [[10.4, 0.9, 1.7], [9.8, 2.5, 2.4], [8.4, 3.9, 1.6]]) {
      igPut(igCap(x, y, az, [tx, -4.4 + open * 2, tz, 0.8], [tx + 0.1, -4.6 + open * 2 - l, tz, 0.4]) * 0.9, 'tooth', 0.1);
      igPut(igCap(x, y, az, [tx - 0.8, -7 - open * 3.4, tz, 0.8], [tx - 0.7, -6.8 - open * 3.4 + l * 0.9, tz, 0.4]) * 0.9, 'tooth', 0);
    }
    for (const [p, r] of [[[4.4, -3.4, 8.6], 2], [[1, -0.4, 8.9], 1.7], [[2, -5.6, 8.4], 1.5], [[-1.6, 3.4, 8.8], 1.3]]) dgPocke(x, y, z, p, dmNorm([p[0] * 0.3, p[1] * 0.2, p[2]]), r);
  }
  // Dreispitz im Raum des Haupts: drei hochgeschlagene Krempen mit Goldborte, Kopfteil, Totenkopf als Kokarde
  function dgHut(x0, y0, z) {
    const R = igTurn(-0.1), [x, y] = R(x0 + 0.6, y0 - 7.4), q = Math.hypot(x, z), a1 = x * 0.5 + z * 0.866, a2 = x * 0.5 - z * 0.866, e = Math.max(-x * 0.96, a1, a2);
    const torn = dmNoise(x * 0.42 + 13, z * 0.42 + 31), top = 9.6 - Math.max(0, q - 11.5) * 0.24 - (torn > 0.72 ? (torn - 0.72) * 22 : 0);
    igPut(Math.max(e - 10, Math.abs(y) - 0.9) * 0.76, 'cowl', -0.24);
    const wall = Math.max(Math.abs(e - 10 - y * 0.34) - 0.95, -y - 0.8, y - top);
    igPut(wall * 0.72, y > top - 1.9 ? 'gold' : 'cowl', y > top - 1.9 ? 0.02 : -0.02 + (dmNoise(x * 0.3 + 5, y * 0.4 + z * 0.3) - 0.5) * 0.3);
    igPut(Math.max(igBall(x, y - 3, z, 8.6, 10.4, 8.6), -y) * 0.82, 'cowl', -0.12);
    // Kokarde auf der Krempe, die zum Betrachter zeigt
    const u = (-x * 0.866 + z * 0.5) * 0.84, h = a1 - 11.2 - y * 0.34, v = (y - 4.6) * 0.84;
    if (h > -3) {
      const eye = Math.hypot(Math.abs(u) - 1.5, v - 0.2) < 1.15 || (Math.abs(u) < 0.6 && v < -1 && v > -2);
      igPut(igJoin(igBall(u, v - 0.6, h, 3.7, 3.3, 1.7), igBall(u, v + 2.7, h, 2.1, 1.9, 1.5), 0.8) * 0.8, eye ? 'ink' : 'tooth', v < -2.2 && Math.abs((u + 9) % 1.4 - 0.7) < 0.24 ? -0.5 : 0);
      for (const s of [1, -1]) igPut(igCap(u, v, h, [-5.6 * s, -3.6, -0.6, 0.8], [5.6 * s, 2.8, -0.6, 0.8]) * 0.84, 'tooth', -0.2);
    }
    for (const [p, r] of [[[-3.6, 11.6, 5], 1.7], [[-6.6, 10, 4], 1.3]]) dgPocke(x, y, z, p, dmNorm([p[0], 6, p[2] * 1.4]), r);
  }

  /** o: Haltung in Bildpixeln, y nach unten wie im Bogen: { hip, sh, head, tip (Kopfneigung), open (Rachen 0…1), handF, bF (Ellbogen),
          anchor: Winkel des hängenden Ankers (rad, null = nicht in der Hand), lash: Punkte des Tentakelarms ab der hinteren Schulter,
          lashZ (Tiefe seiner Spitze, > 0 = vor dem Leib), rp (Wellenschlag der Beine), dig (in den Boden gestemmt), legs, sway, yaw, dim } */
  function draugmar(G, o) {
    const up = (p) => [p[0], -p[1]], hip = up(o.hip || [0, -48]), sh = up(o.sh || [3, -92]), hd = up(o.head || [13, -112]), yaw = o.yaw ?? 1.02, cf = Math.cos(yaw), sf = Math.sin(yaw), sw = o.sway || 0;
    const L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const parts = [], add = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const local = (x, y, z) => { const dx = x - hip[0], dy = y - hip[1], b = dx * F[0] + dy * F[1]; return [dx * A[0] + dy * A[1], b * cf + z * sf, -b * sf + z * cf]; };
    const wound = T(12, 13, 3), glut = T(13, 8, 2);

    // Rumpf: Wanst und Brust, der Bauch aufgerissen; darüber der offene Kapitänsmantel als Schale
    const torso = (a, f, l) => igJoin(igBall(a - 14, f - 3.4, l, 17, 14.4, 16.4), igBall(a - L + 8, f + 0.6, l, 13, 11.6, 16.8), 7);
    const box = [T(-8, 19, 20), T(-8, 19, -20), T(L + 4, 19, 20), T(L + 4, -14, -20), T(-8, -14, 20), T(-8, -14, -20)];
    add(box, 3, (x, y, z) => {
      const [a, f, l] = local(x, y, z), b = torso(a, f, l), al = Math.abs(l), wx = a - 12.6 + (dmNoise(l * 0.4 + 7, a * 0.3) - 0.5) * 4, wl = l - 2.6 + (dmNoise(a * 0.4, l * 0.3 + 40) - 0.5) * 4;
      const hole = igBall(wx, f - 16.5, wl, 10.4, 9.4, 8.2), body = igCarve(b, hole, 1.4);
      igPut(body * 0.8, hole < 1.9 ? 'kraken' : 'flesh', hole < 1.9 ? 0.12 : 0);
      igPut(igBall(a - 12.6, f - 5.4, l - 2, 9.6, 8, 8.4) * 0.8, 'cave');
      // Mantelschale, vorn offen, Borte an der Kante
      const open = 8.6 + Math.max(0, 1 - Math.abs(a - 13) / 16) * 5.4 + Math.max(0, a - L + 6) * 0.3, cut = Math.min(f - 1, open - al), fold = Math.sin(l * 0.8 + a * 0.16) * 0.4;
      const shell = Math.max(Math.abs(b - 2.1 - fold) - 1.1, cut, a - L - 2, -a - 6);
      igPut(shell * 0.72, f > 1 && cut > -2.2 ? 'gold' : 'coat', f > 1 && cut > -2.2 ? -0.06 : fold * 0.2 + (dmNoise(a * 0.2 + 3, l * 0.2 + 9) - 0.5) * 0.24);
      // Knöpfe, quer gespannte Kette über der Brust
      for (let i = 0; i < 3; i++) { const p = [L - 7 - i * 6.6, 0, 0]; if (Math.abs(a - p[0]) < 4 && f > 0) igPut((dmLen(a - p[0], (b - 3.4) * 1.2, al - open - 3.4) - 1.5) * 0.76, 'gold', 0.16); }
    });
    // Rippensplitter um die Wunde, Gedärm aus Fühlern
    const spl = [[-1.2, 8.4, 1.6], [-0.4, 9, 1.2], [0.5, 8.6, 1.7], [1.3, 9, 1.3], [2.3, 8.2, 1.5], [3.1, 8.6, 1.2], [4, 8.6, 1.6]].map(([w, r, t]) => { const c = Math.cos(w), s = Math.sin(w); return [vhAt(T(12.6 + c * (r + 1.4), 15.4 - Math.abs(c) * 1.8, 2.6 + s * r), t), vhAt(T(12.6 + c * (r - 5), 18.4, 2.6 + s * (r - 4.4)), 0.3)]; });
    add(spl.flat(), 2, (x, y, z) => { for (const [p, q] of spl) igPut(igCap(x, y, z, p, q) * 0.86, 'tooth', -0.02); });
    if (!o.dim) {
      const w0 = T(8, 12, 2);
      dgTentakel(add, [w0, [w0[0] + 9, w0[1] - 5, w0[2] + 6], [w0[0] + 15 + sw * 0.4, w0[1] + 1, w0[2] + 7], [w0[0] + 13, w0[1] + 7, w0[2] + 8], [w0[0] + 9, w0[1] + 6, w0[2] + 9]], 3, 0.7, -1, 0.04, 10, false);
      dgTentakel(add, [T(6, 11, 5), [w0[0] - 1, w0[1] - 9, w0[2] + 13], [w0[0] + 2 - sw * 0.5, w0[1] - 19, w0[2] + 14], [w0[0] + 8 - sw * 0.5, w0[1] - 20, w0[2] + 14]], 2.8, 0.6, 1, 0, 10, false);
    }

    // Mantelschöße: Glocke von der Hüfte, vorn offen, in Bahnen zerrissen
    const SK = o.skirt ?? 34, sk = (d) => 17 + d * 0.5;
    add([T(2, 18, 20), T(2, -18, -20), T(2, -18, 20), T(2, 18, -20), [hip[0] - 46 - sw, hip[1] - SK - 2, 38], [hip[0] + 32, hip[1] - SK - 2, -38]], 2, (x, y, z) => {
      const d = Math.max(0, hip[1] + 1 - y), px = x - hip[0] + (0.2 * d) + sw * d / 26, f = px * cf + z * sf, l = -px * sf + z * cf, ph = Math.atan2(l, f), rr = Math.hypot(f * 1.04, l), fold = Math.sin(ph * 8 + 1) * (0.4 + d * 0.07);
      const end = SK - dmNoise(ph * 2.6 + 20, 4) * 12 - Math.abs(((ph + 9) * 1.5) % 1 - 0.5) * 8;
      let e = Math.max(Math.abs(rr - sk(d) - fold) - 1, y - hip[1] - 2, d - end, (0.72 - Math.abs(ph)) * 13);
      if (d > 9) e = Math.max(e, (dmNoise(ph * 5 + 60, y * 0.2 + 8) - 0.8) * 14);
      igPut(e * 0.62, d > end - 1.8 && d < 31 ? 'gold' : 'coat', d > end - 1.8 ? -0.2 : fold * 0.1 - 0.05);
    });
    // Gürtel mit Schließe
    add([T(1, 18, 19), T(1, -16, -19), T(1, -16, 19), T(1, 18, -19)], 4, (x, y, z) => {
      const [a, f, l] = local(x, y, z), rr = Math.hypot((f - 1.6) / 0.96, l);
      igPut(Math.max(Math.abs(rr - 17.4) - 1, Math.abs(a + 1.4) - 2.1) * 0.74, 'plank', 0.02);
      igPut(Math.max(Math.abs(Math.max(Math.abs(a + 1.4) - 1.6, Math.abs(l + 1) - 2.4)) - 0.9, Math.abs(f - 19.6) - 1) * 0.74, 'gold', 0.1);
    });

    // Krakenleib unter dem Mantel, daraus die Arme, auf denen er kriecht
    add([[hip[0] - 19, hip[1] - 20, -16], [hip[0] + 19, hip[1] + 3, 16]], 2, (x, y, z) => igPut(igBall(x - hip[0], y - hip[1] + 8, z, 18, 11, 15) * 0.84, 'kraken', -0.12));
    const rp = o.rp || 0, dig = o.dig || 0, hy = hip[1] - 6, hx = hip[0];
    const legs = o.legs || [
      [[hx - 8, hy, -8], [hx - 26, hy - 8, -13], [-36 - dig * 5, 15 + rp, -15], [-48 - dig * 5, 4, -14], [-60 - dig * 4, 4 - rp * 0.3, -12], [-66 - dig * 2, 11 - dig * 8 + rp, -10], [-60 - dig * 6, 16 - dig * 14, -9]],
      [[hx + 8, hy, -8], [hx + 26, hy - 8, -13], [38 + dig * 3, 14 - rp, -15], [48 + dig * 4, 4, -14], [58 + dig * 5, 4 + rp * 0.3, -12], [63 + dig * 4, 11 - dig * 8 - rp, -10], [57 + dig * 6, 15 - dig * 13, -9]],
      [[hx - 9, hy, 7], [hx - 20, hy - 14, 15], [-24 + rp * 1.4, 8, 19], [-35 + rp, 4, 21], [-46 + rp * 0.6, 4, 20], [-51, 10 - dig * 7 - rp * 0.6, 18], [-46, 13 - dig * 10, 17]],
      [[hx + 9, hy, 7], [hx + 20, hy - 14, 15], [25 - rp * 1.4, 8, 19], [37 - rp, 4, 21], [48 - rp * 0.6, 4, 20], [53, 10 - dig * 7 + rp * 0.6, 18], [48, 14 - dig * 11, 17]],
      [[hx, hy - 2, 11], [hx - 3, hy - 20, 21], [-1 + rp, 7, 25], [9 + rp * 1.4, 3.6, 27], [18 + rp, 4.4, 26], [21, 9 + rp * 0.5, 25]],
    ];
    legs.forEach((p, i) => dgTentakel(add, p, i < 2 ? 8 : i < 4 ? 7.8 : 6.6, 1, [-1, 1, -1, 1, 1][i], i < 2 ? -0.24 : -0.02, i === 4 ? 16 : 20));

    // Schiffsspanten brechen aus dem Rücken, Plankenreste und Tau dazwischen, an der höchsten hängt die Laterne
    const RB = (a, b, z) => [hip[0] + A[0] * a - F[0] * b, hip[1] + A[1] * a - F[1] * b, z];      // a am Leib hinauf, b nach hinten
    const ribs = [0, 1, 2, 3].map((i) => igArc(RB(3 + i * 11.5, 7, -4), RB(-5 + i * 12.5, [30, 34, 34, 34][i], 1), RB([20, 30, 45, 62][i], [36, 42, 37, 47][i], 5), 2.9, 1.5, 7));
    add(ribs.flat(), 5, (x, y, z) => {
      ribs.forEach((r, i) => { const d = igChain(x, y, z, r), e = r[7]; igPut(Math.max(d, dmLen(x - e[0], y - e[1], z - e[2]) < 5 ? (y - e[1]) - 0.6 + dmNoise(x * 0.9 + i * 5, z) * 2.4 : -9) * 0.84, 'plank', 0.1 + (dmNoise(x * 0.5 + i * 7, y * 0.5) - 0.5) * 0.16); });
    });
    // zwei Plankenbahnen außen über den Spanten, an beiden Enden abgebrochen
    for (const [q, i0, i1, o0, o1] of [[0.5, 0, 2, -0.35, 0.4], [0.3, 1, 3, -0.4, 0.25]]) {
      const at = (i) => { const g = q * 7, n = Math.floor(g), c = Math.max(0, Math.min(3, i)); return vhMix(ribs[c][n], ribs[c][n + 1], g - n); }, C = [];
      for (let i = i0; i <= i1; i++) C.push(at(i));
      C[0] = dmV(C[0], dmV(at(i0 + 1), at(i0), -1), o0); C[C.length - 1] = dmV(C[C.length - 1], dmV(at(i1), at(i1 - 1), -1), o1);
      add(C, 6, (x, y, z) => { for (let i = 0; i < C.length - 1; i++) {
        const P = C[i], e = dmNorm(dmV(C[i + 1], P, -1)), l = dmLen(...dmV(C[i + 1], P, -1)), W = dmNorm(dmCross(e, [0, 0, 1])), v = [x - P[0], y - P[1], z - P[2] - 3], u = dmDot(v, e), w = dmDot(v, W), h = dmDot(v, dmCross(W, e)), end = i === 0 ? -u - dmNoise(w * 0.8 + 3, q * 40) * 3 : -9, end2 = i === C.length - 2 ? u - l + dmNoise(w * 0.8 + 9, q * 30) * 4 : -9;
        igPut(Math.max(Math.abs(w) - 2.3, Math.abs(h) - 1, u - l - 0.6, -u - 0.6, end, end2) * 0.8, 'plank', 0.18 - (Math.abs(w + 0.6 + dmNoise(u * 0.2 + i * 9, q * 9)) < 0.4 ? 0.3 : 0) - (Math.hypot(u - 1, Math.abs(w) - 1.4) < 0.8 ? 0.5 : 0));
      } });
    }
    const tipR = ribs[3][7], LT = [tipR[0] - 1 + sw * 0.7, tipR[1] - 13, tipR[2] + 1];
    add([tipR, [LT[0], LT[1] - 7, LT[2]]], 5.5, (x, y, z) => {
      igPut(igCap(x, y, z, vhAt(tipR, 0.6), vhAt([LT[0], LT[1] + 6, LT[2]], 0.6)) * 0.86, 'steel', 0.1);
      const px = x - LT[0], py = y - LT[1], pz = z - LT[2], q = Math.hypot(px, pz), ph = Math.atan2(pz, px);
      igPut(Math.max(q - 3.7 + Math.max(0, py - 3) * 1.1, Math.abs(Math.abs(py) - 4.2) - 1) * 0.76, 'steel', 0.06);
      igPut(Math.max(Math.hypot(q - 3.5, Math.sin(ph * 3) * 1.6) - 0.75, Math.abs(py) - 4) * 0.7, 'steel', 0);
      igPut(igBall(px, py, pz, 2.8, 3.5, 2.8) * 0.84, o.dim ? 'cowl' : 'laterne');
    });
    // Tang hängt von den Spanten
    const hang = [[1, 7, 12], [2, 5, 10], [0, 6, 9], [3, 4, 8]].map(([r, n, l], i) => { const p = ribs[r][n]; return [vhAt(p, 1.2), [p[0] - 0.6 + sw * 0.3, p[1] - l * 0.5, p[2] + 1.4, 1], [p[0] + (i % 2 ? 1 : -1.4) + sw * 0.6, Math.max(1, p[1] - l), p[2] + 1.4, 0.3]]; });
    add(hang.flat(), 2, (x, y, z) => { for (const h of hang) igPut(igChain(x, y, z, h) * 0.84, 'tang', Math.sin(y * 1.3) * 0.16); });

    // der Tentakelarm aus der hinteren Schulter
    const SB = T(L - 5, -1, -15), lash = (o.lash || [[-24, -70], [-30, -52], [-24, -38], [-14, -36], [-12, -44]]).map(up), lz = o.lashZ ?? -14;
    dgTentakel(add, [SB, ...lash.map((p, i) => [p[0], p[1], SB[2] + (lz - SB[2]) * Math.min(1, (i + 1) / 2)])], 8, 1.1, o.lashSide ?? 1, lz > 0 ? 0.04 : -0.08, 24);
    add([SB, T(L + 2, -1, -14)], 11, (x, y, z) => { const [a, f, l] = local(x, y, z); igPut((igBall(a - L + 3, f, l + 14, 7.4, 9, 8) + Math.sin(f * 1.1) * 0.3) * 0.82, 'coat', -0.08); });

    // Kragen, Schulterstücke mit Fransen
    add([T(L, 12, 14), T(L, -14, -14), T(L + 11, -14, 14), T(L + 11, 12, -14)], 3, (x, y, z) => {
      const [a, f, l] = local(x, y, z), h = a - L, rr = Math.hypot(f + 1.4, l), ph = Math.atan2(l, f + 1.4);
      const e = Math.max(Math.abs(rr - 9 - h * 0.34) - 1.1, h - 9 - Math.cos(ph) * -1.6, -h - 3, (0.85 - Math.abs(ph)) * 9);
      igPut(e * 0.74, h > 7 - Math.cos(ph) * -1.6 ? 'gold' : 'coat', h > 7 ? -0.02 : 0.06);
    });
    const epau = (s, tone) => {
      const c = T(L + 1.4, -0.4, s * 16);
      add([c], 13, (x, y, z) => {
        const [a, f, l] = local(x, y, z), h = a - L - 1, w = l * s - 15.4;
        igPut(igBall(h, f + 0.4, w, 2.8, 7.4, 7.6) * 0.76, 'gold', tone + (Math.abs(Math.hypot(f + 0.4, w) - 4.6) < 0.7 ? -0.28 : 0));
        const r = Math.hypot(f + 0.4, w), ph = Math.atan2(f + 0.4, w); igPut(Math.max(Math.abs(r - 7) - 0.9, h - 0.4, -h - 6 - Math.sin(ph * 5) * 0.8, -w - 2) * 0.66, 'gold', tone + (Math.sin(ph * 26) > 0 ? 0.06 : -0.34));
        if (s > 0) { dgPocke(h, f, w, [2.2, 3, -2], [1, 0, 0.2], 1.8); dgPocke(h, f, w, [2.2, -1, 2.6], [1, 0, 0.3], 1.5); }
      });
    };
    epau(-1, -0.16);

    // vorderer Arm: Mantelärmel bis zum Ellbogen zerrissen, darunter fahles, gequollenes Fleisch, Kette um den Unterarm
    const SF = T(L - 5, -0.6, 17), hp = up(o.handF || [35, -72]), H = [hp[0], hp[1], o.handZ ?? 18], dx = H[0] - SF[0], dy = H[1] - SF[1], ln = Math.hypot(dx, dy) || 1, bd = (o.bF ?? 1) * 8, E = [SF[0] + dx * 0.46 + dy / ln * bd, SF[1] + dy * 0.46 - dx / ln * bd, SF[2] + 4];
    const uE = dmNorm(dmV(H, E, -1)), eH = dmLen(...dmV(H, E, -1));
    add([SF, E, H], 9.5, (x, y, z) => {
      let d = igCap(x, y, z, vhAt(SF, 6.4), vhAt(E, 5.6)); const q1 = igQ; d = igJoin(d, igCap(x, y, z, vhAt(E, 5.8), vhAt(H, 3.2)), 2);
      d = igJoin(d, vhBall(x, y, z, vhMix(E, H, 0.34), 6.2), 2);
      igPut(d * 0.86, 'flesh', 0.02);
      const s1 = igCap(x, y, z, vhAt(SF, 8), vhAt(E, 7.8)), rag = dmNoise(x * 0.5 + 9, z * 0.5 + y * 0.3) * 0.34, fo = Math.sin(igQ * 15 + z * 0.4) * 0.4;
      igPut(Math.max(s1 - fo, (igQ - 0.94 + rag) * 13) * 0.76, 'coat', fo * 0.24);
      const e = dmV([x, y, z], E, -1), a = dmDot(e, uE), r = dmLen(e[0] - uE[0] * a, e[1] - uE[1] * a, e[2] - uE[2] * a), w = Math.atan2(z - E[2], (x - E[0]) * uE[1] - (y - E[1]) * uE[0]) / 6.283;
      const t = (a / eH - 0.4) * 5 - w, u = (t - Math.round(t)) * eH / 5; if (a > eH * 0.36 && a < eH * 0.88) igPut((Math.hypot(r - 6.1 + (a / eH) * 1.6, u) - 1.15 - Math.sin(w * 6.283 * 5 + a) * 0.4) * 0.66, 'steel', 0.05);
      dgPocke(x, y, z, [E[0] + 1, E[1] + 1, E[2] + 5.6], [0, 0.2, 0.98], 2); dgPocke(x, y, z, [E[0] - 2.6, E[1] - 1.6, E[2] + 5.2], [0, 0, 1], 1.5);
    });
    epau(1, 0.02);
    // Pranke: vier Finger um den Ring geschlossen
    const n2 = [-uE[1], uE[0], 0], HH = dmV(H, uE, 1.6), hq = (u, v, w) => { const p = dmV(dmV(HH, uE, u), n2, v); return [p[0], p[1], p[2] + w]; };
    const fing = [0, 1, 2, 3].map((k) => { const v = (1.5 - k) * 3.1, l = [0.4, 1, 0.7, -0.4][k]; return [hq(0.6, v * 0.8, 3.6), hq(5 + l, v, 5), hq(6.4 + l, v * 0.96, 1.6), hq(3.4 + l, v * 0.9, -0.6)]; }), th = [hq(-2, 4, 3), hq(1.4, 7, 5), hq(5.4, 5.6, 6.4)];
    add([H, ...fing.flat(), ...th], 5, (x, y, z) => {
      igPut(igCap(x, y, z, vhAt(hq(-2, 0, 0), 4), vhAt(hq(1.6, 0, 0.6), 5.2)) * 0.86, 'flesh', -0.06);
      for (const f of fing) { for (let k = 0; k < 3; k++) igPut(igCap(x, y, z, vhAt(f[k], 1.55), vhAt(f[k + 1], 1.4)) * 0.88, 'flesh', k ? -0.12 : 0.1); igPut(vhBall(x, y, z, f[1], 1.95) * 0.88, 'flesh', 0.26); }
      for (let k = 0; k < 2; k++) igPut(igCap(x, y, z, vhAt(th[k], 1.9), vhAt(th[k + 1], 1.5)) * 0.88, 'flesh', 0.2);
    });
    if (o.anchor !== null && o.anchor !== undefined) dgAnker(add, [H[0] + uE[0] * 3, Math.max(4, H[1] + uE[1] * 3), H[2] + 1.6], o.anchor, o.ankerLen || 40, 1.2);

    // Haupt mit Bart und Dreispitz
    const HS = 1.24, hr = 0.78, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), HZ = 5, op = o.open || 0;
    const Hp = (x, y, z) => { const [a, b] = Pf(x * HS, y * HS); return [hd[0] + a * ch - z * HS * shh, hd[1] + b, HZ + a * shh + z * HS * ch]; };
    const nk0 = T(L - 2, 0, 0), nk1 = Hp(-1.6, -5, 0);
    add([nk0, nk1], 10, (x, y, z) => igPut(igCap(x, y, z, vhAt(nk0, 9), vhAt(nk1, 7.6)) * 0.88, 'flesh', -0.1 + (Math.sin(igQ * 22) > 0.7 ? -0.3 : 0)));
    const BD = [[8.6, 0, 19, 1], [7.4, 3, 23, 0], [7.4, -3, 20, 0], [5.4, 5, 17, 1], [5.2, -5, 16, 1], [3, 6.6, 20, 0], [1, 7.6, 14, 1], [9.2, 1.6, 13, 0], [6.4, 1.2, 26, 1], [-1, 8, 16, 0]];
    BD.forEach(([bx, bz, l, tent], i) => {
      const p = Hp(bx, -8 - op * 2.6, bz), s = sw * (0.6 + (i % 3) * 0.3), g = o.dim ? 0.3 : 1, yq = (v) => Math.max(1.2, p[1] - v * g), out = o.dim ? l * 0.7 : 0;
      const c = [[p[0], p[1], p[2]], [p[0] + 1.6 + s * 0.3 + out * 0.4, yq(l * 0.36), p[2] + 1.6], [p[0] + (i % 2 ? 1.6 : -0.8) + s * 0.8 + out * 0.8, yq(l * 0.72), p[2] + 1.8], [p[0] + (i % 2 ? 4.4 : -3) + s + out, yq(l * (tent ? 0.86 : 1)), p[2] + 2]];
      if (tent) dgTentakel(add, c, 2.7, 0.6, i % 4 ? 1 : -1, 0.06, 8, false);
      else { const q = dgCurve3(c, 6).map((v, k) => vhAt(v, 1.8 - k * 0.24)); add(q, 2, (x, y, z) => igPut((igChain(x, y, z, q) - Math.sin(y * 1.5) * 0.3) * 0.8, 'tang', Math.sin(y * 1.5 + i) * 0.2)); }
    });
    add([Hp(-14, -14, 12), Hp(22, 24, -14), Hp(-16, 24, 14), Hp(-16, -14, -14), Hp(20, -14, 14), Hp(20, 24, 14)], 3, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch, d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; dgHaupt(x / HS, y / HS, z / HS, op, o.dim); if (!o.noHat) dgHut(x / HS, y / HS, z / HS); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    if (o.noHat) {      // der Hut liegt daneben
      const [kx, ky, w] = o.hatAt, R = igTurn(w);
      add([[kx - 24, 0, -20], [kx + 24, 30, 24]], 1, (x, y, z) => { const [a, b] = R(x - kx, y - ky), d0 = igD, m0 = igM, t0 = igT, zz = z - 8; igD = 1e3; dgHut((a * ch + zz * shh) / HS, b / HS + 7, (-a * shh + zz * ch) / HS); igD *= HS; if (igD > d0) { igD = d0; igM = m0; igT = t0; } });
    }
    if (o.beside) dgAnker(add, [o.beside[0], -o.beside[1], -20], o.beside[2], 40, 1.2);

    // Hüllquader in zwei Stufen: je vier Nachbarn der Teileliste gemeinsam, dann einzeln
    const n = parts.length, gn = Math.ceil(n / 4), HB = new Float64Array(n * 6), GB = new Float64Array(gn * 6);
    parts.forEach(([lo, hi], i) => { for (let q = 0; q < 3; q++) { HB[i * 6 + q] = lo[q]; HB[i * 6 + 3 + q] = hi[q]; } });
    for (let g = 0; g < gn; g++) for (let q = 0; q < 3; q++) { const m = parts.slice(g * 4, g * 4 + 4); GB[g * 6 + q] = Math.min(...m.map((p) => p[0][q])); GB[g * 6 + 3 + q] = Math.max(...m.map((p) => p[1][q])); }
    const gap2 = (B, i, x, y, z) => { const a = x < B[i] ? B[i] - x : x > B[i + 3] ? x - B[i + 3] : 0, b = y < B[i + 1] ? B[i + 1] - y : y > B[i + 4] ? y - B[i + 4] : 0, c = z < B[i + 2] ? B[i + 2] - z : z > B[i + 5] ? z - B[i + 5] : 0; return a * a + b * b + c * c; };
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'flesh'; igT = 0;
      for (let g = 0; g < gn; g++) {
        const e = gap2(GB, g * 6, x, y, z), m = igD > 0 ? igD : 0;
        if (e > m * m) continue;
        for (let i = g * 4, l = Math.min(n, i + 4); i < l; i++) {
          const h = gap2(HB, i * 6, x, y, z), v = igD > 0 ? igD : 0;
          if (h > v * v) continue;
          if (h > 9) { igPut(Math.sqrt(h), 'flesh'); continue; }
          parts[i][2](x, y, z);
        }
      }
      return igD;
    };
    const mouth = Hp(9, -5.6, 0), lamps = o.dim ? [] : [[wound, 17], [LT, 15], ...(op > 0.4 ? [[mouth, 14]] : [])];
    const paint = (x, y, z, n, m, k) => dgFarbe(x, y, z, n, m, k, lamps, glut, o.dim);
    igRender(G, { scene, near: 52, far: -48, tilt: 0.07, ground: true, paint, inner: DG_INNEN });
  }
  const DG_INNEN = { N: 'q', M: 'p', e: 'c', f: 'd', I: 'F', G: 'E', F: 'z', V: 'T', H: 'S', T: 'S', Z: 'r', R: 'r', 9: '7', 8: '7' };
  // Farben jenseits der Reihen: Widerschein des Seelenlichts, Adern, Rost, angelaufenes Gold
  function dgFarbe(x, y, z, n, m, k, lamps, glut, dim) {
    const b = azBay(x, y);
    if (m === 'cave') { const q = dim ? 0.1 : 1.24 - dmLen(x - glut[0], y - glut[1], z - glut[2]) / 13 + b * 0.24; return 'koOQxY'[Math.max(0, Math.min(5, Math.floor(q * 5.4)))]; }
    if (m === 'maulglut') return b > 0 ? 'x' : 'Q';
    if (m === 'laterne') return n[2] + b * 0.6 > 0.72 ? 'Y' : 'x';
    if (m !== 'ink' && m !== 'eye' && m !== 'glint') for (const [p, r] of lamps) {
      const e = [p[0] - x, p[1] - y, p[2] + 4 - z], d = dmLen(...e);
      if (d > r || d < 0.1) continue;
      const q = Math.max(0, dmDot(n, e) / d) * (1.2 - d / r) + b * 0.22;
      if (q > 0.78) return 'x'; if (q > 0.52) return 'Q'; if (q > 0.36 && m !== 'tooth' && m !== 'gold') return 'O';
    }
    if (m === 'flesh') {
      const q = (a, c) => dmNoise(a * 0.13 + z * 0.1 + 20, c * 0.1 + 7), v = q(x, y), g = Math.hypot(q(x + 1, y) - v, q(x, y + 1) - v) + 0.012;
      return Math.abs(v - 0.5) / g < 0.5 && k > 0.2 ? (k > 0.5 ? 'L' : 'K') : null;
    }
    if (m === 'steel' && dmNoise(x * 0.62 + 17, y * 0.55 + z * 0.3) > 0.63) return k > 0.36 ? 'U' : k > 0.14 ? 'X' : null;
    if (m === 'gold' && dmNoise(x * 0.3 + 47, y * 0.3 + z * 0.24) > 0.72) return k > 0.4 ? 'e' : 'c';      // Grünspan
    return null;
  }

  FRAMES.draugmar = {};
  // Kriechen: eine Welle läuft durch die Arme, der Leib hebt und senkt sich
  const dgGang = (ph, up, swy) => ({
    hip: [0, -48 + up], sh: [3, -92 + up], head: [14, -110 + up], tip: -0.04, sway: swy, rp: ph * 5.5, handF: [35, -72], anchor: -Math.PI / 2 - ph * 0.05,
    lash: [[-26 - ph, -72], [-34, -54], [-31 + ph * 2, -38], [-20 + ph * 2, -33], [-15 + ph, -40], [-19, -46]],
  });
  [1, 0, -1, 0].forEach((ph, i) => { FRAMES.draugmar['walk' + i] = (G) => draugmar(G, dgGang(ph, i % 2 ? -1 : 0, ph * 2)); });
  const dgRuhe = [[-26, -72], [-34, -54], [-31, -38], [-20, -33], [-15, -40], [-19, -46]], DG_HANG = -Math.PI / 2;
  Object.assign(FRAMES.draugmar, {
    lashLowWind: (G) => draugmar(G, { hip: [-2, -47], sh: [-4, -91], head: [6, -110], tip: 0.05, handF: [28, -70], anchor: DG_HANG + 0.1, rp: 2, sway: 2,
      lash: [[-30, -76], [-44, -42], [-58, -14], [-74, -7], [-85, -13], [-81, -21]], lashSide: -1 }),
    lashLow: (G) => draugmar(G, { hip: [5, -44], sh: [13, -84], head: [25, -100], tip: -0.15, handF: [30, -58], handZ: 12, bF: 1.5, anchor: DG_HANG - 0.3, rp: -3, sway: -4, open: 0.4,
      lash: [[10, -64], [36, -26], [64, -7], [88, -4], [104, -5], [110, -11]], lashZ: 4, lashSide: -1 }),
    lashHighWind: (G) => draugmar(G, { hip: [-1, -48], sh: [-3, -92], head: [7, -111], tip: 0.1, handF: [29, -70], anchor: DG_HANG + 0.1, sway: 2,
      lash: [[-32, -108], [-40, -132], [-54, -146], [-65, -139], [-62, -129]], lashSide: -1 }),
    lashHigh: (G) => draugmar(G, { hip: [4, -46], sh: [11, -88], head: [21, -106], tip: -0.06, handF: [34, -62], bF: 1.4, anchor: DG_HANG - 0.2, sway: -4, rp: -2, open: 0.4,
      lash: [[8, -68], [38, -52], [70, -45], [96, -43], [109, -47], [108, -54]], lashZ: -10, lashSide: -1 }),
    slamWind: (G) => draugmar(G, { hip: [-2, -50], sh: [-5, -95], head: [4, -114], tip: 0.2, handF: [27, -72], anchor: DG_HANG + 0.12, sway: 3, open: 0.6,
      lash: [[-30, -116], [-26, -146], [-6, -164], [20, -167], [38, -158], [38, -149]], lashSide: -1 }),
    slam: (G) => draugmar(G, { hip: [6, -42], sh: [15, -80], head: [28, -95], tip: -0.25, handF: [28, -52], handZ: 12, bF: 1.6, anchor: DG_HANG - 0.5, sway: -5, rp: -4, open: 0.6,
      lash: [[2, -122], [36, -136], [70, -104], [87, -48], [97, -9], [108, -6]], lashZ: -16, lashSide: -1 }),
    spitWind: (G) => draugmar(G, { hip: [2, -46], sh: [9, -89], head: [22, -105], tip: -0.02, open: 1, handF: [34, -66], bF: 1.3, anchor: DG_HANG - 0.1, sway: -4, lash: dgRuhe }),
    cannonWind: (G) => draugmar(G, { hip: [0, -48], sh: [1, -92], head: [11, -111], tip: 0.14, handF: [31, -71], anchor: DG_HANG, open: 0.5,
      lash: [[-26, -112], [-20, -140], [2, -155], [30, -154], [50, -147], [60, -151]], lashSide: -1 }),
    anchorWind: (G) => draugmar(G, { hip: [-3, -50], sh: [-6, -96], head: [6, -113], tip: 0.02, handF: [-8, -150], handZ: 26, bF: -0.7, anchor: 2.5, rp: 2, sway: 4, open: 0.7,
      lash: [[-32, -76], [-42, -50], [-40, -30], [-28, -25], [-22, -33]] }),
    anchorSwing: (G) => draugmar(G, { hip: [5, -45], sh: [14, -86], head: [25, -104], tip: -0.1, handF: [50, -76], bF: 0.7, anchor: null, rp: -4, sway: -6, open: 1,
      lash: [[-22, -80], [-42, -66], [-58, -70], [-68, -82], [-62, -90]] }),
    hooked0: (G) => draugmar(G, { hip: [-6, -44], sh: [-16, -85], head: [-6, -102], tip: 0.12, handF: [28, -86], bF: 0.3, anchor: null, sway: 5, dig: 1, open: 0.8,
      lash: [[-42, -64], [-54, -34], [-64, -10], [-72, -3], [-80, -5]], lashSide: -1 }),
    hooked1: (G) => draugmar(G, { hip: [-8, -42], sh: [-20, -82], head: [-11, -99], tip: 0.24, handF: [25, -84], bF: 0.3, anchor: null, sway: 7, dig: 1, open: 1,
      lash: [[-45, -62], [-57, -32], [-67, -9], [-75, -3], [-83, -6]], lashSide: -1 }),
    recover: (G) => draugmar(G, { hip: [-1, -44], sh: [2, -85], head: [12, -99], tip: -0.3, handF: [30, -58], bF: 1.4, anchor: DG_HANG, sway: 1, open: 0.5,
      lash: [[-24, -64], [-32, -40], [-34, -16], [-24, -5], [-12, -5]] }),
    stagger: (G) => draugmar(G, { hip: [-4, -46], sh: [-14, -88], head: [-8, -108], tip: 0.45, handF: [16, -112], bF: 0.4, anchor: -0.9, open: 1, rp: 4, sway: 5,
      lash: [[-40, -100], [-54, -118], [-68, -112], [-72, -98], [-64, -92]], lashSide: -1 }),
    dead: (G) => draugmar(G, { hip: [-20, -15], sh: [22, -18], head: [42, -13], tip: 0.35, yaw: 0.95, dim: true, open: 0.6, skirt: 8, noHat: true, hatAt: [74, 5, -0.35], handF: [44, -4], bF: -0.4, anchor: null, beside: [-70, -46, -1.32],
      lash: [[2, -10], [-10, -4], [-26, -3], [-38, -6]], lashZ: 26,
      legs: [[[-24, 14, -8], [-42, 16, -13], [-58, 6, -15], [-74, 4, -14], [-88, 4, -12], [-96, 7, -10]], [[-20, 12, -8], [-26, 24, -16], [-40, 26, -18], [-52, 12, -18], [-62, 4, -16], [-70, 4, -14]],
        [[-26, 12, 7], [-40, 10, 15], [-50, 5, 20], [-60, 4, 23], [-70, 4, 20], [-74, 8, 16]], [[-16, 8, 9], [-20, 5, 22], [-30, 4, 29], [-42, 4, 31], [-52, 4, 28], [-54, 8, 25]], [[-14, 8, 11], [-6, 5, 22], [4, 4, 30], [16, 4, 32], [26, 4, 30], [30, 7, 27]]] }),
  });
  // Anker im Flug (Flunken voran, der Ring zieht die Kette nach), Kettenglieder flach und hochkant, Kanonenkugel
  const dgTeil = (G, build, near = 26) => {
    const parts = []; build((pts, m, f) => parts.push(f));
    igRender(G, { near, far: -near, tilt: 0.05, gap: 3, inner: DG_INNEN, scene: (x, y, z) => { igD = 1e3; igM = 'steel'; igT = 0; for (const f of parts) f(x, y, z); return igD; }, paint: (x, y, z, n, m, k) => dgFarbe(x, y, z, n, m, k, [], [0, 0, 0], true) });
  };
  FRAMES.draugmaranchor = {
    anchor: (G) => dgTeil(G, (add) => dgAnker(add, [-19, 30, 0], 0, 40, 1.25)),
    link: (G) => dgTeil(G, (add) => add([], 0, (x, y, z) => igPut((Math.hypot(Math.hypot(Math.max(0, Math.abs(x) - 1.6), y - 2) - 1.9, z) - 0.95) * 0.86, 'steel', 0.12)), 8),
    link2: (G) => dgTeil(G, (add) => add([], 0, (x, y, z) => igPut((Math.hypot(Math.hypot(Math.max(0, Math.abs(x) - 1.6), z) - 1.9, y - 2) - 0.95) * 0.86, 'steel', -0.04)), 8),
    ball: (G) => dgTeil(G, (add) => add([], 0, (x, y, z) => igPut(igBall(x, y - 6, z, 6.4, 6.4, 6.4), 'steel', -0.12)), 12),
  };

  /* =========================================================
     Hrimgar, der Frostjarl (v0.10.24) – als räumliche Form berechnet wie Draugmar (igRender). Fußpunkt = Boden, schaut nach
     rechts; x nach vorn, y nach oben, z zum Betrachter. Ein gebückter Frostriese auf krummen Beinen, die hintere Faust stützt ihn wie
     einen Affen, die vordere schwingt die Gletscherkeule: einen Baumstamm mit einem Eisblock, in dem ein Krieger steckt. Fahle,
     frostverbrannte Haut mit Runen aus Waid, zottiger Pelz, Hauer, Bart aus Raureif und Eiszapfen, eiserne Krone.
     Der Gletscherpanzer (Kürass, Schulterstücke, Schienen, Zackengrat, Eiskrone) ist ein eigenes Eisteil, durch das der Leib
     schimmert. Ohne Panzer: dieselben Haltungen als n-Bilder (nwalk0 …). Phase 2: Variante wrath.
     ========================================================= */
  PAL.hrimgar = {
    k: '#05070c',
    0: '#14141f', 1: '#2b2b3d', 2: '#48485d', 3: '#6b6a80', 4: '#918fa3', 5: '#b9b6c6', 6: '#e0dee8', Z: '#4a3a5c', x: '#8a2430',      // Haut, Frostbrand, Narben
    a: '#110d0d', b: '#292020', c: '#473831', d: '#6c5747', e: '#94806c', f: '#c6b9a6',                                               // Pelz
    m: '#26334a', n: '#4e627e', p: '#7f94ad', q: '#b2c5d6', M: '#dce9f2', N: '#ffffff',                                               // Mähne, Raureif
    G: '#0d2845', H: '#1b4a76', I: '#3377a8', J: '#5ea9d6', K: '#9bd9f4', L: '#d6f5ff', W: '#ffffff',                                 // Gletschereis
    g: '#142c48', h: '#294c6e', i: '#466f90', j: '#7099b2',                                                                           // was durchs Eis schimmert
    S: '#1a110c', T: '#39271a', U: '#60462f', V: '#8c6c4a',                                                                           // Stamm, Leder
    s: '#38220f', t: '#79531f', u: '#ba8a3a', v: '#f2d284',                                                                           // Bronze
    z: '#0b0d13', E: '#272f3b', F: '#525f71', X: '#93a3b7',                                                                           // Eisen
    A: '#4a4438', B: '#8a8068', C: '#c6bb9c', D: '#f2ead4',                                                                           // Hauer, Knochen
    R: '#3f7cc4', r: '#2b5384', o: '#0f3454', O: '#3c9ad0', Q: '#c4f2ff', y: '#8fe0ff', Y: '#ffffff',                                 // Waid, Rachen, Augen
  };
  VARIANTS.hrimgar = { wrath: { R: '#7ae6ff', r: '#3aa4dc', Z: '#5a2a5c', x: '#d03038', o: '#2a78b0', O: '#7ad4ff', Q: '#ffffff', y: '#e0fbff',
    H: '#1e5c96', I: '#3a92cc', J: '#74c8f0', K: '#b4ecff', L: '#ecfcff', g: '#1a3c66', h: '#326496', c: '#4e352c', d: '#785440' } };
  Object.assign(GRID, { hrimgar: [380, 260, 190, 236] });
  Object.assign(IG_RAMP, { jhaut: '0123456', fujarl: 'abcdef', maehne: 'mnpqMN', eis: 'GHIJKL', stamm: 'STUV', jgold: 'stuv', jeisen: 'zEFX', hauer: 'ABCD' });
  Object.assign(IG_TON, { jhaut: [1.06, 0.06, 0.3, 1.1, 0.12], maehne: [1.05, 0.03, 1.2, 0, 0], eis: [0.92, 0.2, 1, 0, 0.7], stamm: [1.05, 0.08, 1, 0, 0], jgold: [1.15, 0.1, 1, 0, 0.6], jeisen: [1.1, 0.06, 0.8, 0, 0.6], hauer: [1.1, 0.18, 1, 0, 0.3] });
  const HGK = 1.22, hgk = (p) => [p[0] * HGK, p[1] * HGK], hgkG = (p) => [p[0] * HGK, p[1] > -14 ? p[1] : p[1] * HGK];      // Haltungen im Grundmaß; am Boden bleibt am Boden

  // Zotteln: überlappende spitze Strähnen; u läuft in Fallrichtung (Reihen), v quer. Liefert [Höhe 0…1, Tönung]
  function hgZotten(u, v) {
    const i = Math.floor(u), tip = (r) => { const w = v + (r & 1) * 0.5 + dmHash(r, 7) * 0.4, c = Math.floor(w), b = Math.abs(w - c - 0.5) * 2; return [r + 1 + (1 - b) * (0.55 + dmHash(r + 9, c + 30) * 0.45), b, c]; };
    const st = (w) => (dmNoise(w * 5 + 50, u * 0.6 + 20) - 0.5) * 0.26;
    const [e, b, c] = tip(i - 1);
    if (u < e) return [Math.min(1, 0.35 + (u - i + 1) * 0.42) - b * 0.22, 0.02 + st(v) + (e - u < 0.3 ? 0.24 : 0.04) + (dmHash(i, c) - 0.5) * 0.12];
    const [, b1, c1] = tip(i);
    return [Math.max(0, 0.1 + (u - i) * 0.4 - b1 * 0.15), (u - e < 0.24 ? -0.42 : -0.12) + st(v) + (dmHash(i + 1, c1) - 0.5) * 0.12];
  }
  // gleichmäßig verteilte Richtungen für die Schlifflächen des Eises
  const HG_FLAECHEN = Array.from({ length: 30 }, (_, i) => { const y = 1 - (i + 0.5) / 15, r = Math.sqrt(1 - y * y), a = i * 2.39996 + dmHash(i, 3) * 0.5; return [Math.cos(a) * r, y, Math.sin(a) * r, 0.93 + dmHash(i, 8) * 0.1]; });
  /* Eisklumpen mit Schlifflächen: Ellipsoid aus Ebenen. Helle Grate, jede Fläche mit eigener Tönung */
  function hgKlumpen(x, y, z, rx, ry, rz, cut = -9, m = 'eis') {
    const far = igBall(x, y, z, rx, ry, rz); if (far > 6) { igPut(Math.max(far - 1.5, cut), m); return; }
    let d = -9, e = -9, n = 0; const px = x / rx, py = y / ry, pz = z / rz;
    for (let i = 0; i < 30; i++) { const F = HG_FLAECHEN[i], v = px * F[0] + py * F[1] + pz * F[2] - F[3]; if (v > d) { e = d; d = v; n = i; } else if (v > e) e = v; }
    const r = Math.min(rx, ry, rz);
    igPut(Math.max(d * r, cut) * 0.86, m, (d - e) * r < 0.55 ? 0.3 : (dmHash(n, 5) - 0.5) * 0.24);
  }
  // Kristall von A nach B (Spitze), fünfseitig, Halbmesser r
  function hgKristall(add, A, B, r, seed = 0) {
    const e = dmV(B, A, -1), l = dmLen(...e), a = dmNorm(e), s0 = dmNorm(dmCross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t0 = dmCross(a, s0);
    const dirs = [0, 1, 2, 3, 4].map((i) => { const w = i * 1.2566 + dmHash(seed, i) * 0.4; return [0, 1, 2].map((q) => s0[q] * Math.cos(w) + t0[q] * Math.sin(w)); });
    add([A, B], r + 0.5, (x, y, z) => {
      const p = [x - A[0], y - A[1], z - A[2]], u = dmDot(p, a), R = u < l * 0.45 ? r * (0.86 + 0.14 * u / l / 0.45) : r * (l - u) / (l * 0.55);
      let d = -99, f = -99, n = 0;
      for (let i = 0; i < 5; i++) { const v = dmDot(p, dirs[i]); if (v > d) { f = d; d = v; n = i; } else if (v > f) f = v; }
      igPut(Math.max(d - R, -u - r) * (l > r * 2 ? 0.88 : 0.7), 'eis', d - f < 0.5 ? 0.32 : (dmHash(n + seed * 3, 6) - 0.5) * 0.26 + (u / l) * 0.12);
    });
  }
  // Schiene aus Eis um ein Glied: sechskantig, oben und unten schräg gebrochen
  function hgSchiene(add, A, B, r0, r1, seed) {
    const e = dmV(B, A, -1), l = dmLen(...e), a = dmNorm(e), s0 = dmNorm(dmCross(a, [0.2, 0.1, 1])), t0 = dmCross(a, s0);
    const dirs = Array.from({ length: 7 }, (_, i) => { const w = i * 0.8976 + dmHash(seed, i) * 0.5; return [0, 1, 2].map((q) => s0[q] * Math.cos(w) + t0[q] * Math.sin(w)); });
    add([A, B], Math.max(r0, r1) + 2, (x, y, z) => {
      const p = [x - A[0], y - A[1], z - A[2]], u = dmDot(p, a), R = r0 + (r1 - r0) * Math.max(0, Math.min(1, u / l));
      let d = -99, f = -99, n = 0;
      for (let i = 0; i < 7; i++) { const v = dmDot(p, dirs[i]) - (u > l * 0.5 ? (dmHash(i, seed + 4) - 0.5) * 2 : 0); if (v > d) { f = d; d = v; n = i; } else if (v > f) f = v; }
      const rand = (dmHash(n, seed + 9) - 0.3) * 4;
      igPut(Math.max(d - R, u - l - rand, -u + rand * 0.6) * 0.8, 'eis', d - f < 0.55 || Math.abs(u - l * 0.52) < 0.5 ? 0.3 : (dmHash(n + (u > l * 0.52 ? 9 : 0), seed) - 0.5) * 0.24);
    });
  }
  // Gletscherkeule: Hand P, Richtung ang (y nach oben); Eisblock um die Mitte u = 40
  const HG_BLOCK = [41, 20, 14.5, 13.5];
  function hgKeule(add, P, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), at = (u, v, w = 0) => [P[0] + c * u - s * v, P[1] + s * u + c * v, P[2] + w], loc = (x, y, z) => { const dx = x - P[0], dy = y - P[1]; return [dx * c + dy * s, -dx * s + dy * c, z - P[2]]; };
    add([at(-17, 0), at(34, 0)], 6, (x, y, z) => {
      const [u, v, w] = loc(x, y, z), ph = Math.atan2(w, v), bark = Math.sin(ph * 5 + dmNoise(u * 0.16, ph) * 6) * 0.45;
      const r = 3.5 + Math.max(0, u) * 0.045 + (u < -13 ? 1.2 : 0);
      igPut(Math.max(Math.hypot(v, w) - r - bark, -u - 16, u - 40) * 0.8, 'stamm', bark * 0.34);
      igPut(igCap(u, v, w, [15, 2, 0, 1.8], [19, 7.4, 2, 1.1]) * 0.86, 'stamm', 0.05);
      for (const q of [-9, 10, 13.5]) igPut((Math.hypot(Math.hypot(v, w) - r - 0.3, u - q - Math.sin(ph + q) * 0.8) - 1) * 0.76, q > 0 ? 'jeisen' : 'stamm', 0.1);      // Eisenbänder, Lederwicklung
    });
    const [bu, ru, rv, rw] = HG_BLOCK;
    add([at(bu - ru, -rv), at(bu + ru, rv), at(bu - ru, rv), at(bu + ru, -rv)], rw + 1, (x, y, z) => { const [u, v, w] = loc(x, y, z); hgKlumpen(u - bu, v, w, ru, rv, rw, -9, 'block'); });
    for (const [u, v, w, du, dv, dw, r, i] of [[50, 6, 4, 15, 8, 3, 4, 1], [53, -4, 2, 14, -5, 5, 4.4, 2], [42, 11, 0, 5, 14, 2, 4, 3], [30, 10, 5, -4, 11, 4, 3.4, 4], [40, -11, 3, 3, -13, 3, 4, 5], [28, -9, 0, -4, -9, 2, 3.2, 6], [44, 4, 11, 4, 4, 10, 3.6, 7]]) hgKristall(add, at(u - du * 0.2, v - dv * 0.2, w - dw * 0.2), at(u + du * 0.62, v + dv * 0.62, w + dw * 0.62), r, i + 20);
    return loc;
  }

  // Haupt im eigenen Raum (x zum Gesicht, y nach oben, z zur Seite)
  function hgHaupt(x, y, z, open, dim, ice) {
    const az = Math.abs(z), J = open * 2.6;
    let d = igBall(x + 1, y - 1, z, 10, 10.4, 9.4);
    d = igJoin(d, igBall(x - 5, y + 7.4 + J, z, 7.6, 4.8, 8), 2.4);                                            // Unterkiefer
    d = igJoin(d, igBall(x - 5.6, y + 2.2, az - 5.4, 4, 3.2, 3.6), 1.6);                                       // Wangen
    d = igJoin(d, igCap(x, y, az, [9.4, 4, 0, 2.2], [5, 5.6, 7.8, 2.1]), 1);                                 // Brauenwulst
    d = igCarve(d, igBall(x - 9.4, y - 0.4, az - 4.1, 3.4, 2.6, 3), 0.7);
    d = igCarve(d, igBall(x - 11, y + 5 + J * 0.5, z, 6.4, 0.9 + open * 2.6, 5.6), 0.5);
    igPut(d * 0.84, 'jhaut', y > 5 ? -0.1 : 0);
    igPut(igBall(x - 8.4, y - 0.4, az - 4, 2.6, 2.4, 2.8) * 0.86, 'ink');
    if (!dim) igPut(igBall(x - 10.4, y - 0.4, az - 4.1, 2.3, 1.9, 2.3) * 0.86, dmLen(x - 12.4, y - 0.5, az - 4.5) < 1.5 ? 'glint' : 'eye');
    igPut(igJoin(igCap(x, y, z, [10.4, 2, 0, 1.5], [12.4, -2.2, 0, 2.3]), igBall(x - 11.4, y + 2.4, az - 2, 1.7, 1.6, 1.7), 0.8) * 0.86, 'jhaut', 0.1);      // breite Nase
    igPut(igBall(x - 6.4, y + 5 + J * 0.5, z, 5.4, 0.8 + open * 2.4, 5.2) * 0.8, 'ink');
    if (open > 0.4 && !dim) igPut(igBall(x - 7.6, y + 5.4 + J * 0.5, z, 4.4, open * 1.9, 3.6) * 0.8, 'maulglut');
    igPut(igJoin(igCap(x, y, az, [10.6, -6.4 - J, 4.4, 1.8], [13, -4 - J, 6, 1.6]), igCap(x, y, az, [13, -4 - J, 6, 1.6], [13.6, -0.6 - J, 7.6, 0.35]), 0.8) * 0.88, 'hauer', 0.08);      // Hauer
    for (const tz of [1, 2.8]) igPut(igCap(x, y, az, [11.4, -4 + open, tz, 0.8], [11.5, -5.6 + open, tz, 0.5]) * 0.9, 'hauer', -0.1);
    igPut(Math.max(igCap(x, y, az, [-1.4, 0.6, 8.6, 2.2], [-5.4, 4.6, 14, 0.5]), -9) * 0.84, 'jhaut', -0.06);      // Ohren, Ring
    igPut((Math.hypot(Math.hypot(x + 3.4, y - 0.2) - 1.7, az - 11.6) - 0.6) * 0.8, 'jgold', 0.1);
    // Mähne: Kappe aus Zotteln über Schädel und Nacken
    const [h, tn] = hgZotten((9 - y) * 0.2 + (x + 10) * -0.06, Math.atan2(z, -x + 2) * 3.2), cap = igJoin(igBall(x + 2.6, y - 1.6, z, 11, 11, 10.8), igBall(x + 6, y + 7, z, 9, 11, 11.4), 4) - h * 1.5;
    igPut(Math.max(cap, x - 3.4 - Math.max(0, y - 6) * 0.5, -y - 16) * 0.72, 'maehne', tn);
    // eiserne Krone, rostig und verbogen
    const R = igTurn(0.12), [cx, cy] = R(x + 1.6, y - 8.2), q = Math.hypot(cx, z * 1.04), ph = Math.atan2(z, cx), k = ph / 0.7854, kr = Math.round(k), sp = (k - kr) * 0.7854 * 10.6, hh = 5.6 + (dmHash(kr & 7, 21) > 0.4 ? 2.6 : -1.6);
    igPut(Math.max(Math.abs(q - 10.9) - 0.9, Math.abs(cy) - 1.9) * 0.76, 'jeisen', Math.abs(cy) > 1.3 ? 0.14 : 0);
    igPut(Math.max(Math.abs(q - 10.9 - Math.max(0, cy) * 0.1) - 0.8, Math.abs(sp) - 2.4 * Math.max(0, 1 - cy / (hh + 0.4)), -cy, cy - hh) * 0.7, 'jeisen', 0.06);
    igPut(igBall(cx - 11.6, cy, z, 1.2, 1.7, 1.7) * 0.8, 'jgold', 0.2);
  }

  /** o: Haltung im Grundmaß, y nach unten: { hip, sh, head, tip (Kopfneigung), legs: [[Knie, Knöchel] nah, fern], handF, handB, bF, bB (Ellbogen),
          cAng (Keule, rad, y nach unten), clubZ, open (Rachen 0…1), sway, yaw, dim, naked, clubAt } */
  function hrimgar(G, o) {
    const up = (p) => [p[0], -p[1]], hip = up(hgk(o.hip || [-10, -46])), sh = up(hgk(o.sh || [8, -84])), hd = up(hgk(o.head || [38, -78])), sw = o.sway || 0, ice = !o.naked;
    const yaw = o.yaw ?? 0.66, cf = Math.cos(yaw), sf = Math.sin(yaw), L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const local = (x, y, z) => { const dx = x - hip[0], dy = y - hip[1], b = dx * F[0] + dy * F[1]; return [dx * A[0] + dy * A[1], b * cf + z * sf, -b * sf + z * cf]; };
    const leib = [], eis = [], mk = (L0) => (pts, m, f) => L0.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const add = mk(leib), ad2 = mk(eis), gd = Math.max(0.3, Math.min(1, A[1]));

    // Rumpf: Brustkorb, Nacken, Wanst
    const torso = (a, f, l) => igJoin(igJoin(igBall(a - L + 7, f - 1, l, 17, 16.5, 25), igBall(a - 13, f - 4, l, 18, 18.5, 19), 9), igBall(a - L, f + 7, l, 11, 11, 18), 6);
    const box = (a0, a1, f0, f1, w) => [a0, a1].flatMap((a) => [f0, f1].flatMap((f) => [T(a, f, w), T(a, f, -w)]));
    add(box(-6, L + 11, -18, 23, 26), 2, (x, y, z) => {
      const [a, f, l] = local(x, y, z); let d = torso(a, f, l);
      if (f > 0) {
        d = igJoin(d, igBall(a - L + 10, f - 14, Math.abs(l) - 9.4, 7.4, 5, 9.6), 2.2);                          // Brust
        d += Math.max(0, 1 - Math.abs(l) / 1.3) * 0.9 + Math.max(0, 1 - Math.abs(((a - 4) % 8) - 4) / 1) * (a < 26 && a > 2 && Math.abs(l) < 9 ? 0.6 : 0);
        d = Math.min(d, 9e9);
      }
      igPut(d * 0.8, 'jhaut', 0);
    });
    // Pelzmantel: liegt als Kragen über Schultern und Nacken und hängt den Rücken hinab
    add([...box(L - 20, L + 15, -24, 14, 31), [hip[0] - 44 + sw, Math.max(0, hip[1] - 38), 26], [hip[0] - 8, hip[1], -26]], 3, (x, y, z) => {
      const [a0, f0, l] = local(x, y, z), low = Math.max(0, 14 - a0), a = Math.max(a0, 14), f = f0 - low * 0.42 * gd + (sw * low) / 60, b = torso(a, f, l);
      const [h, tn] = hgZotten((L + 12 - a0) / 9.5, (Math.atan2(l, -f) * 21) / 8.4), front = f0 - 1 - Math.max(0, a0 - L + 9) * 0.62;
      const end = -24 * gd - dmNoise(l * 0.22 + 5, 3) * 9 + (1 - Math.abs(((l + 40) / 5.6) % 1 - 0.5) * 2) * -4;
      igPut(Math.max(b - 3 - h * 4.4 + (low > 0 ? low * 0.02 : 0), -(b - 0.6), front, end - a0) * 0.6, 'fujarl', tn + (a0 > L - 2 ? 0.1 : 0) + (dmNoise(x * 0.2, y * 0.2) - 0.5) * 0.06);
    });

    // Lendenpelz, Gürtel mit Bronzeplatte, Schädel erschlagener Feinde
    const SK = o.skirt ?? 23, wx = (x, y) => x - hip[0] + 0.14 * Math.max(0, hip[1] - y) + (sw * Math.max(0, hip[1] - y)) / 40;
    add([T(5, 20, 20), T(5, -20, -20), [hip[0] - 26, hip[1] - SK - 5, 24], [hip[0] + 26, hip[1] - SK - 5, -24]], 5, (x, y, z) => {
      const d = Math.max(0, hip[1] + 3 - y), px = wx(x, y), f = px * cf + z * sf, l = -px * sf + z * cf, ph = Math.atan2(l, f), r = Math.hypot(f, l * 1.02), [h, tn] = hgZotten(d / 10, (ph * 20) / 7.6);
      const end = SK + (1 - Math.abs(((ph + 9) * 3.7) % 1 - 0.5) * 2) * 4 - dmNoise(ph * 3 + 20, 4) * 5;
      igPut(Math.max(r - 18.6 - d * 0.2 - h * 3, y - hip[1] - 4, d - end, 12 - r) * 0.66, 'fujarl', tn - 0.02);
    });
    add(box(-2, 7, -21, 26, 22), 3, (x, y, z) => {
      const [a, f, l] = local(x, y, z), rr = Math.hypot(f - 3, l);
      igPut(Math.max(Math.abs(rr - 20.4) - 1.1, Math.abs(a - 2.4) - 2.5) * 0.74, 'stamm', Math.abs(a - 2.4) > 1.7 ? 0.14 : 0);
      const v = f - 23.2; igPut(Math.max(Math.hypot(a - 2.4, l - 1) - 5.2, Math.abs(v) - 1.3) * 0.76, 'jgold', Math.abs(Math.hypot(a - 2.4, l - 1) - 3.6) < 0.6 ? -0.3 : 0.08);
    });
    for (const [l, dr] of [[11, 7], [18.5, 9]]) {
      const p = T(0, 3 + Math.sqrt(Math.max(0, 430 - l * l)), l), q = [p[0] + sw * 0.3, p[1] - dr, p[2] + 1.6];
      add([p, q], 5.4, (x, y, z) => {
        igPut(igCap(x, y, z, vhAt(p, 0.6), vhAt(q, 0.6)) * 0.86, 'stamm', 0.1);
        const a = (x - q[0]) * 0.8 - (z - q[2]) * 0.6, c = (x - q[0]) * 0.6 + (z - q[2]) * 0.8, h = y - q[1];
        const e = igJoin(igBall(a, h, c, 3.8, 3.7, 3.8), igBall(a, h + 3.4, c - 0.8, 2.4, 1.9, 2.6), 0.8);
        igPut(e * 0.82, c > 1.4 && (Math.hypot(Math.abs(a) - 1.5, h + 0.2) < 1.15 || (h < -3 && Math.abs((a + 8) % 1.3 - 0.65) < 0.25)) ? 'ink' : 'hauer', -0.12);
      });
    }

    // Beine: krumm und stämmig, Fellstiefel mit Riemen, frostschwarze Zehen
    const legs = (o.legs || [[[-20, -26], [-24, -5]], [[2, -26], [4, -5]]]).map(([a, b]) => [up(hgk(a)), up(hgkG(b))]);
    legs.forEach(([kn, an], i) => {
      const s = i ? -1 : 1, H = T(-3, -1, s * 12), K = [kn[0], kn[1], s * 17], N = [an[0], an[1] + 4, s * 15], tn = i ? -0.16 : 0, e = dmV(N, K, -1), ln = dmLen(...e), ax = dmNorm(e);
      add([H, K, N], 14.5, (x, y, z) => {
        let d = igJoin(igCap(x, y, z, vhAt(H, 13), vhAt(K, 9.6)), igCap(x, y, z, vhAt(K, 9.6), vhAt(N, 7.6)), 3);
        d = igJoin(d, igBall(x - K[0] - 6.6, y - K[1] - 0.6, z - K[2] - 1, 4, 5, 5.4), 2);                          // Kniescheibe
        igPut(d * 0.86, 'jhaut', tn);
        const p = dmV([x, y, z], K, -1), u = dmDot(p, ax), rr = dmLen(p[0] - ax[0] * u, p[1] - ax[1] * u, p[2] - ax[2] * u), ph = Math.atan2(z - K[2], x - K[0] - ax[0] * u), [h, t2] = hgZotten(u / 8 + 0.3, ph * 1.45);
        igPut(Math.max(rr - 9 - h * 3, ln * 0.42 - u, u - ln - 5) * 0.66, 'fujarl', tn + t2);
        for (const g of [0.56, 0.82]) igPut((Math.hypot(rr - 11, u - ln * g - Math.sin(ph) * 1.6) - 1) * 0.72, 'stamm', tn + 0.1);
      });
      const fl = o.dim ? 0.2 : 1;
      add([[an[0] - 9, an[1] - 5, N[2]], [an[0] + 17, an[1] + 5, N[2]]], 9, (x, y, z) => {
        const u = x - an[0], v = y - an[1], w = z - N[2] - u * 0.12;
        const [h, t2] = hgZotten((u + 9) / 6, Math.atan2(w, v + 2) * 2.2);
        igPut(Math.max(igBall(u - 3, v + 0.4, w, 12, 6, 8.4) - h * 1.4, -v - 5.2) * 0.7, 'fujarl', tn + t2);
        for (let q = -1; q <= 1; q++) { igPut(igCap(u, v, w, [11, -1.8, q * 4.4, 2.8], [15 * fl + 0.6, -2.6, q * 4.8, 2.3]) * 0.86, 'jhaut', tn - 0.2); igPut(igCap(u, v, w, [16.6, -2.2, q * 5, 1.1], [18.6, -4, q * 5.2, 0.3]) * 0.86, 'jeisen', 0); }
      });
      if (ice) {
        const a = vhMix(K, N, -0.12), b = vhMix(K, N, 0.62); hgSchiene(ad2, a, b, 11.4, 12.4, 31 + i);
        hgKristall(ad2, [K[0] + 6, K[1] + 1, K[2] + 3], [K[0] + 13, K[1] + 13, K[2] + 5], 4.4, 33 + i);
        hgKristall(ad2, [K[0] - 5, K[1] - 5, K[2] + 3], [K[0] - 15, K[1] + 3, K[2] + 6], 3.6, 35 + i);
      }
    });

    // Arme: dicker als ein Oger. Zwei Glieder fester Länge, der Ellbogen weicht nach bend aus
    const arm = (S, H, bend, s, tn) => {
      const e = dmV(H, S, -1), d = dmLen(...e) || 1, n = dmNorm(e), hh = Math.min(24, Math.sqrt(Math.max(9, 43 * 43 - d * d / 4))), sd = dmNorm(dmCross(n, [0, 0, 1]));
      const E = [0, 1, 2].map((i) => S[i] + e[i] * 0.5 + sd[i] * hh * bend + (i === 2 ? s * 5 : 0)), u1 = dmNorm(dmV(E, S, -1)), l1 = dmLen(...dmV(E, S, -1)), u2 = dmNorm(dmV(H, E, -1)), l2 = dmLen(...dmV(H, E, -1));
      add([S, E, H], 14, (x, y, z) => {
        let q = igBall(x - S[0], y - S[1], z - S[2], 12.6, 12, 12);
        q = igJoin(q, igCap(x, y, z, vhAt(S, 10.4), vhAt(E, 8.6)), 3); q = igJoin(q, vhBall(x, y, z, vhMix(S, E, 0.52), 11), 3);
        q = igJoin(q, igCap(x, y, z, vhAt(E, 8.8), vhAt(H, 7)), 2); q = igJoin(q, vhBall(x, y, z, vhMix(E, H, 0.34), 10.8), 3);
        const pm = dmV([x, y, z], S, -1), vm = dmDot(pm, u1) / l1, wm = Math.atan2(z - S[2] - (E[2] - S[2]) * vm, pm[0] * sd[0] + pm[1] * sd[1] - (u1[0] * sd[0] + u1[1] * sd[1]) * vm * l1);
        const fur = vm > 0.2 && vm < 0.95 ? Math.max(0, 1 - Math.abs(wm - 1.25 - Math.sin(vm * 5) * 0.3) * 5) : 0, del = Math.max(0, 1 - Math.abs(vm - 0.3 - Math.cos(wm * 1.6) * 0.1) * 13);
        q += Math.max(fur, del) * 1.3;
        igPut(q * 0.84, 'jhaut', tn - Math.max(fur, del) * 0.16);
        const p = dmV([x, y, z], E, -1), u = dmDot(p, u2), rr = dmLen(p[0] - u2[0] * u, p[1] - u2[1] * u, p[2] - u2[2] * u), ph = Math.atan2(z - E[2], p[0] * sd[0] + p[1] * sd[1]), [h, t2] = hgZotten((u / l2 - 0.52) * 3.6, ph * 1.5);
        igPut(Math.max(rr - 8.6 - h * 3, l2 * 0.55 - u, u - l2 * 0.86) * 0.66, 'fujarl', tn + t2);
        igPut((Math.hypot(rr - 10.8, u - l2 * 0.68) - 1.1) * 0.7, 'stamm', tn + 0.1);
        const p1 = dmV([x, y, z], S, -1), v = dmDot(p1, u1), r1 = dmLen(p1[0] - u1[0] * v, p1[1] - u1[1] * v, p1[2] - u1[2] * v);
        for (const g of [0.74, 0.86]) igPut((Math.hypot(r1 - 10.4, (v - l1 * g) * 0.7) - 1.3) * 0.72, 'jgold', tn + (Math.sin(Math.atan2(z - S[2], p1[0]) * 9) > 0.5 ? -0.2 : 0.06));      // Jarlsringe
      });
      if (ice) {
        hgSchiene(ad2, vhMix(E, H, -0.06), vhMix(E, H, 0.52), 12.2, 12.8, 41 + s);
        const o1 = dmNorm([sd[0] * bend, sd[1] * bend, s * 0.5]);
        for (const [g, l, r, w] of [[0.02, 17, 4.6, 0], [0.24, 13, 4, 0.5]]) { const c = vhMix(E, H, g); hgKristall(ad2, dmV(c, o1, 7), dmV(dmV(c, o1, 7 + l), u2, -7 + w), r, 43 + s + Math.round(g * 20)); }
      }
      return { E, u1, u2, l1, l2, S, sd };
    };
    const SB = T(L - 6, 0, -25), hb = up(hgkG(o.handB || [26, -7])), HB = [hb[0], hb[1], o.handBZ ?? -14], AB = arm(SB, HB, (o.bB ?? 1) * 0.6, -1, -0.17);
    const SF = T(L - 6, 0, 25), hf = up(hgkG(o.handF || [50, -42])), HF = [hf[0], hf[1], o.handZ ?? 24], AF = arm(SF, HF, o.bF ?? 1, 1, 0.02);
    const cAng = -(o.cAng ?? 0.6);
    // Fäuste: vier Finger um den Schaft bzw. Knöchel am Boden
    const faust = (H, u, tn, grip) => {
      const n = [-u[1], u[0], 0], at = (a, b, w) => [H[0] + u[0] * a + n[0] * b, H[1] + u[1] * a + n[1] * b, H[2] + w];
      const f = [0, 1, 2, 3].map((i) => { const b = (i - 1.5) * 4.3; return grip ? [at(-1.5 + (i % 3 ? 0.6 : 0), b, 5.4), at(4.4, b, 6.6), at(6.4, b, 1.4)] : [at(1, (i - 1.5) * 1.2, (i - 1.5) * 4.4), at(6.6, (i - 1.5) * 1.2 + 1.4, (i - 1.5) * 4.7), at(6.8, -3.4, (i - 1.5) * 4.5)]; });
      const th = grip ? [at(-4, -4, 5), at(1, -8, 7), at(5.4, -6.6, 8)] : [at(-2, 5, 5), at(4, 6.4, 7), at(7, 3, 7.4)];
      add([H, ...f.flat(), ...th], 6, (x, y, z) => {
        igPut(vhBall(x, y, z, at(-1, 0, 0), 8.2) * 0.86, 'jhaut', tn - 0.04);
        for (const q of f) { igPut(igCap(x, y, z, vhAt(q[0], 2.7), vhAt(q[1], 2.7)) * 0.86, 'jhaut', tn + 0.06); igPut(igCap(x, y, z, vhAt(q[1], 2.7), vhAt(q[2], 2.3)) * 0.86, 'jhaut', tn - 0.18); igPut(vhBall(x, y, z, q[1], 3) * 0.88, 'jhaut', tn - 0.3); }
        for (let i = 0; i < 2; i++) igPut(igCap(x, y, z, vhAt(th[i], 2.9), vhAt(th[i + 1], 2.4)) * 0.86, 'jhaut', tn + 0.08);
      });
    };
    faust(HB, o.dim ? [1, 0, 0] : o.fistB || (HB[1] < 14 ? [0.25, -0.97, 0] : [AB.u2[0], AB.u2[1], 0]), -0.16, false);
    const cd = [Math.cos(cAng), Math.sin(cAng), 0], cn = [cd[1], -cd[0], 0], sg = cn[0] * AF.u2[0] + cn[1] * AF.u2[1] >= 0 ? 1 : -1;
    faust(HF, [cn[0] * sg, cn[1] * sg, 0], 0.02, true);
    const CP = o.clubAt ? [o.clubAt[0], -o.clubAt[1], o.clubAt[2] || -14] : dmV(HF, [cn[0] * sg, cn[1] * sg, 0.1], 2.4), kl = hgKeule(add, CP, cAng);

    // Haupt: tief vorn zwischen den Schultern
    const HS = 1.3, hr = 0.82, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), HZ = 7, op = o.open || 0;
    const Hp = (x, y, z) => { const [a, b] = Pf(x * HS, y * HS); return [hd[0] + a * ch - z * HS * shh, hd[1] + b, HZ + a * shh + z * HS * ch]; };
    const nk0 = T(L - 4, 6, 0), nk1 = Hp(-4, -3, 0);
    add([nk0, nk1], 15, (x, y, z) => igPut(igCap(x, y, z, vhAt(nk0, 14), vhAt(nk1, 10)) * 0.88, 'jhaut', -0.12));
    add([Hp(-16, -20, 15), Hp(18, 22, -15), Hp(-16, 22, 15), Hp(-16, -20, -15), Hp(18, -18, 15), Hp(18, 22, 15)], 2, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch, d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; hgHaupt(x / HS, y / HS, z / HS, op, o.dim, ice); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    // Bart: Strähnen aus Raureif, die in Eiszapfen enden; zwei geflochtene Zöpfe mit Bronzeringen am Schnauzbart
    const BD = [[10, 0, 30, 0], [9.4, 3, 24, 1], [9.4, -3, 25, 1], [7.6, 5.6, 27, 0], [7.4, -5.6, 21, 0], [5, 7.6, 21, 1], [4.6, -7.6, 17, 1], [2, 8.8, 17, 0], [9, 1.4, 19, 1], [6.6, 2.4, 33, 1], [6.4, -2, 28, 0], [11, -1.4, 15, 1]];
    BD.forEach(([bx, bz, l, zapf], i) => {
      const p = Hp(bx, -9.6 - op * 2.4, bz), s = sw * (0.5 + (i % 3) * 0.3), g = o.dim ? 0.25 : 1, out = o.dim ? l * 0.7 : 0, y = (v) => Math.max(1.4, p[1] - v * g);
      const c = [[p[0], p[1] + 2, p[2]], [p[0] + 1 + s * 0.3 + out * 0.4, y(l * 0.34), p[2] + 2], [p[0] + (i % 2 ? 1.4 : -0.6) + s * 0.8 + out * 0.8, y(l * 0.7), p[2] + 1.8], [p[0] - 1.4 + s + out, y(l), p[2] + 0.6]], q = dgCurve3(c, 7).map((v, k) => vhAt(v, 3.4 - k * 0.42));
      add(q, 2, (x, y0, z) => { const d = igChain(x, y0, z, q), k = (p[1] - y0) / (l * g); igPut((d - Math.sin(y0 * 1.1 + i * 2) * 0.25) * 0.8, zapf && k > 0.62 ? 'zapfen' : 'maehne', zapf && k > 0.62 ? 0.1 : (dmNoise(x * 1.1 + i * 5, y0 * 0.18) - 0.5) * 0.5 - (1 - Math.min(1, k * 2)) * 0.06); });
    });
    for (const s of [1, -1]) {
      const p0 = Hp(12, -3.6, s * 2), p1 = Hp(10.4, -5.6, s * 8), l = 25, g = o.dim ? 0.2 : 1, y = (v) => Math.max(1.6, p1[1] - v * g), c = dgCurve3([p0, p1, [p1[0] + 1.4 + sw * 0.4, y(l * 0.5), p1[2] + s * 1.4], [p1[0] + sw * 0.8, y(l), p1[2] + s]], 8).map((v, k) => vhAt(v, 2.6 - Math.max(0, k - 4) * 0.22));
      add(c, 3, (x, y0, z) => { igPut((igChain(x, y0, z, c) - Math.abs(Math.sin(y0 * 0.9)) * 0.7) * 0.76, 'maehne', 0.08 - Math.abs(Math.sin(y0 * 0.9 + x * 0.5)) * 0.24); const r = c[7]; igPut(Math.max(dmLen(x - r[0], 0, z - r[2]) - 3, Math.abs(y0 - r[1]) - 1.9) * 0.76, 'jgold', 0.1); });
    }

    // Gletscherpanzer
    const CR = [];
    if (ice) {
      ad2(box(L - 32, L + 10, -6, 30, 30), 1, (x, y, z) => { const [a, f, l] = local(x, y, z), cut = Math.max(-f - 3, Math.max(0, 5 - Math.abs(l)) * 0.5 + L - 27 - a); hgKlumpen(a - L + 9, f - 1.6, l, 21, 21.6, 28.6, cut); });
      for (const s of [1, -1]) {
        const c = T(L - 2, 0, s * 26), n = T(L + 18, -2, s * 34);
        ad2([c], 19, (x, y, z) => { const [a, f, l] = local(x, y, z); hgKlumpen(a - L + 2, f, (l - s * 26) * s, 13.6, 16.6, 13.6, L - 11 - a); });
        [[0, 0, 0, 23, 6.4], [-9, 0, 2, 17, 5], [9, 0, -1, 15, 5], [2, 0, 8, 13, 4.4]].forEach(([f, , w, l, r], i) => hgKristall(ad2, T(L + 5, f, s * (26 + w)), T(L + 5 + l * (s < 0 ? 0.55 : 1), f * 1.5 - 4, s * (31 + w * 1.7 + i)), r, 51 + i + s));
      }
      // Zackengrat vom Kreuz bis zum Nacken, dahinter die großen Schollen
      [[4, -17, 5, 20, 5.4, -0.2], [13, -19, -5, 24, 6.4, 0], [22, -20, 6, 28, 7.2, 0.25], [32, -20, -3, 32, 8, 0.55], [42, -17, 5, 33, 8, 0.95], [50, -11, -5, 27, 7, 1.5], [28, -18, 15, 21, 6, 0.4], [41, -14, 16, 22, 6, 0.9], [16, -17, 14, 17, 5, 0.1]].forEach(([a, f, l, len, r, u], i) => {
        const q = 1 / Math.hypot(1, u); hgKristall(ad2, T(a, f + 5, l), T(a + len * u * q, f - len * q, l * 1.35), r, 61 + i);
      });
      // Eiskrone um das Eisen
      for (const [w, l, r, b] of [[0, 14, 3.6, 0.3], [0.75, 17, 4, 0.2], [-0.75, 15, 3.8, 0.2], [1.6, 21, 4.4, 0.1], [-1.6, 18, 4.2, 0.1], [2.5, 17, 4, 0.3], [3.4, 20, 4.2, 0.3]]) { const c = Math.cos(w), s = Math.sin(w); hgKristall(ad2, Hp(-1.6 + c * 10, 8, s * 10), Hp(-3.4 + c * (10 + l * 0.3), 9 + l * 0.86, s * (10 + l * 0.32)), r * 1.1, 71 + Math.round(w * 9)); }
    }
    else if (!o.dim) [[11, -20, -3, 15, 6, 0], [21, -22, 8, 20, 7, 0.2], [32, -23, 0, 18, 7.4, 0.5], [42, -20, 10, 23, 7.4, 0.95], [50, -14, 0, 19, 6.4, 1.4]].forEach(([a, f, l, len, r, u], i) => { const q = 1 / Math.hypot(1, u); hgKristall(ad2, T(a, f + 6, l), T(a + len * u * q, f - len * q, l * 1.2), r, 61 + i); });
    for (const [x0, y0, z0, x1, y1, z1, r] of o.schollen || []) hgKristall(ad2, [x0, y0, z0], [x1, y1, z1], r, 81 + Math.round(x0));

    const bau = (parts) => {      // Hüllquader in zwei Stufen wie bei Draugmar
      const n = parts.length, gn = Math.ceil(n / 4), HX = new Float64Array(n * 6), GX = new Float64Array(gn * 6);
      parts.forEach(([lo, hi], i) => { for (let q = 0; q < 3; q++) { HX[i * 6 + q] = lo[q]; HX[i * 6 + 3 + q] = hi[q]; } });
      for (let g = 0; g < gn; g++) for (let q = 0; q < 3; q++) { const m = parts.slice(g * 4, g * 4 + 4); GX[g * 6 + q] = Math.min(...m.map((p) => p[0][q])); GX[g * 6 + 3 + q] = Math.max(...m.map((p) => p[1][q])); }
      const gap2 = (B, i, x, y, z) => { const a = x < B[i] ? B[i] - x : x > B[i + 3] ? x - B[i + 3] : 0, b = y < B[i + 1] ? B[i + 1] - y : y > B[i + 4] ? y - B[i + 4] : 0, c = z < B[i + 2] ? B[i + 2] - z : z > B[i + 5] ? z - B[i + 5] : 0; return a * a + b * b + c * c; };
      return (x, y, z) => {
        for (let g = 0; g < gn; g++) {
          const m = igD > 0 ? igD : 0; if (gap2(GX, g * 6, x, y, z) > m * m) continue;
          for (let i = g * 4, l = Math.min(n, i + 4); i < l; i++) { const h = gap2(HX, i * 6, x, y, z), v = igD > 0 ? igD : 0; if (h > v * v) continue; if (h > 9) igPut(Math.sqrt(h), 'jhaut'); else parts[i][2](x, y, z); }
        }
      };
    };
    const sL = bau(leib), sE = bau(eis), nackt = (x, y, z) => { igD = 1e3; igM = 'jhaut'; igT = 0; sL(x, y, z); return igD; };
    const scene = (x, y, z) => { igD = 1e3; igM = 'jhaut'; igT = 0; sL(x, y, z); sE(x, y, z); return igD; };
    if (o.punkte) { o.punkte({ auge: Hp(11.4, -0.2, 0), maul: Hp(12, -5.4, 0), hand: HF, block: [CP[0] + cd[0] * 40, CP[1] + cd[1] * 40] }); return; }
    const mouth = Hp(9, -5.4, 0), TILT = 0.07, key = dmNorm([0.42, 0.78, 0.46]);
    const runen = [[[8, L - 6], [8, L - 17]], [[8, L - 7], [13, L - 10]], [[8, L - 12], [13, L - 15]], [[-8, L - 6], [-8, L - 17]], [[-8, L - 9], [-13, L - 6]], [[-8, L - 13], [-13, L - 10]], [[4, 16], [-4, 21]], [[4, 21], [-4, 16]], [[0, 12], [0, 25]]];
    const strich = (u, v, list) => { let b = 9; for (const [p, q] of list) { const dx = q[0] - p[0], dy = q[1] - p[1], w = Math.max(0, Math.min(1, ((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy))); b = Math.min(b, Math.hypot(u - p[0] - dx * w, v - p[1] - dy * w)); } return b; };
    const paint = (x, y, z, n, m, k) => {
      const b = azBay(x, y);
      if (m === 'maulglut') return b > 0 ? 'Q' : 'O';
      if (m === 'zapfen') return 'IJKLW'[Math.max(0, Math.min(4, Math.floor(k * 5 + 0.6 + b)))];
      if (m === 'block') {      // der Erfrorene im Eisblock
        const [u0, v, w] = kl(x, y, z), u = u0 - HG_BLOCK[0], c = (a, r) => Math.hypot(u - a[0], v - a[1]) - r, seg = (p, q, r) => strich(u, v, [[p, q]]) - r;
        if (k > 0.97) return 'W';
        if (c([5.4, 1], 4.4) < 0) return c([6, 2.9], 1.15) < 0 || c([6, -0.9], 1.15) < 0 || seg([2.8, 0], [2.8, 2], 0.8) < 0 ? 'k' : v > 1 || b > 0.1 ? 'M' : 'q';
        if (c([8.4, 1], 4.6) < 0 || seg([9, 4.6], [13, 7.6], 1.1) < 0 || seg([9, -2.6], [13, -5.6], 1.1) < 0) return b > 0.1 ? 'F' : 'E';
        if (seg([-1, 5], [5, 9.6], 1.5) < 0 || c([7, 9.8], 2.2) < 0) return u > 4 ? 'q' : 'h'; if (seg([-1, -4], [-9, -8], 1.5) < 0) return 'h';
        if (seg([-1, 1], [-14, 0], 4.8) < 0) return seg([1, 4], [-9, -4], 0.9) < 0 ? 'F' : c([-6, 0], 1.6) < 0 ? 't' : b > 0 ? 'E' : 'g';
        return 'GHIJKL'[Math.max(0, Math.min(5, Math.floor((k * 0.9 + 0.24) * 6 + b * 0.8)))];
      }
      if (m === 'eis') {
        if (k > 0.94) return 'W';
        // was hinter dem Eis liegt: der Leib, dunkler je tiefer; ohne Leib dahinter leuchtet das Eis selbst
        let t = 0, d = 0; for (; t < 15; t += Math.max(0.9, d * 0.9)) { d = nackt(x, y - t * TILT, z - t); if (d < 0.35) break; }
        if (t < 15) {
          const e = 0.8, X = x, Y = y - t * TILT, Z = z - t, g = dmNorm([nackt(X + e, Y, Z) - d, nackt(X, Y + e, Z) - d, nackt(X, Y, Z + e) - d]), q = Math.max(0, dmDot(g, key));
          if (k > 0.66 + t * 0.004) return null;
          const v = 0.22 + q * 0.62 - t * 0.022 + (k - 0.4) * 0.5 + b * 0.24;
          return 'Gghij'[Math.max(0, Math.min(4, Math.floor(v * 5)))];
        }
        return k > 0.5 ? null : 'HIJK'[Math.max(0, Math.min(3, Math.floor((k * 1.5 + 0.1) * 4 + b * 0.8)))];
      }
      if (!o.dim && op > 0.4 && m !== 'ink' && m !== 'eye') { const e = [mouth[0] - x, mouth[1] - y, mouth[2] + 5 - z], d = dmLen(...e); if (d < 15 && Math.max(0, dmDot(n, e) / d) * (1.2 - d / 15) + b * 0.2 > 0.5) return 'O'; }
      if ((m === 'fujarl' || m === 'stamm') && n[1] > 0.7 && k > 0.42 && dmNoise(x * 0.16 + 60, z * 0.2 + y * 0.08) > 0.5) return k > 0.5 ? 'M' : 'q';      // Schnee auf allem, was nach oben zeigt
      if (m === 'jeisen' && dmNoise(x * 0.5 + 9, y * 0.5 + z * 0.3) > 0.66) return k > 0.4 ? 'U' : 'T';
      if (m === 'jhaut') {
        const [a, f, l] = local(x, y, z);
        if (f > 6 && a > 6 && a < L && Math.abs(l) < 16 && !o.dim && torso(a, f, l) < 2.4) {
          const s = strich(l, a, runen); if (s < 0.85) return k > 0.34 ? 'R' : 'r';
          const nar = strich(l, a, [[[14, 26], [3, 8]]]); if (nar < 0.75) return 'x'; if (nar < 2.2 && Math.abs((a + l * 0.6) % 4) < 0.7) return '1';
        }
        const p1 = dmV([x, y, z], AF.S, -1), v = dmDot(p1, AF.u1) / AF.l1, r1 = dmLen(...dmV(p1, AF.u1, -v * AF.l1));      // Waidband am Oberarm
        if (v > 0.3 && v < 0.66 && r1 < 13.5 && z > 8) { const w = Math.atan2(z - AF.S[2], p1[0]) * 4, h = Math.abs((w % 2 + 2) % 2 - 1) * 0.12; if (Math.abs(v - 0.42 - h) < 0.024 || Math.abs(v - 0.62) < 0.022) return k > 0.34 ? 'R' : 'r'; }
        if (n[1] > 0.1 && dmNoise(x * 0.2 + 31, y * 0.2 + z * 0.12 + 8) + b * 0.22 > 0.82) return k > 0.62 ? 'M' : k > 0.4 ? 'q' : null;      // Raureif auf der Haut
        if (dmNoise(x * 0.2 + 77, y * 0.2 + z * 0.15 + 50) > 0.8 && k > 0.2 && k < 0.62) return b > 0 ? 'Z' : null;      // Frostbrand
      }
      return null;
    };
    igRender(G, { scene, near: 58, far: -58, tilt: TILT, ground: true, paint, inner: HG_INNEN });
  }
  const HG_INNEN = { N: 'p', M: 'p', q: 'n', p: 'n', n: 'm', L: 'J', K: 'I', J: 'I', I: 'H', H: 'G', W: 'J', j: 'h', i: 'g', h: 'g', V: 'T', U: 'S', T: 'S', v: 't', u: 's', t: 's', X: 'E', F: 'E', E: 'z', D: 'B', C: 'A', B: 'A', R: 'r', Z: '1' };

  const HG_POSE = {
    clubWind: { hip: [-12, -50], sh: [2, -92], head: [34, -88], tip: 0.12, handF: [-6, -126], handZ: 14, cAng: -2.3, handB: [39, -8], bF: 0.8, open: 0.5, legs: [[[-22, -28], [-28, -5]], [[0, -28], [6, -5]]] },
    club: { hip: [-4, -44], sh: [16, -78], head: [46, -70], tip: -0.12, handF: [62, -46], cAng: 0.75, handB: [46, -8], open: 0.6, legs: [[[-16, -24], [-26, -5]], [[10, -26], [16, -5]]] },
    breathWind: { hip: [-12, -48], sh: [4, -90], head: [35, -94], tip: 0.3, open: 0.8, handF: [44, -48], handB: [37, -8], cAng: 0.9, sway: 3, legs: [[[-22, -27], [-26, -5]], [[0, -27], [4, -5]]] },
    breath: { hip: [-8, -46], sh: [10, -82], head: [44, -78], tip: -0.06, open: 1, handF: [48, -42], handB: [43, -7], cAng: 0.8, sway: -4 },
    spearWind: { hip: [-12, -50], sh: [4, -92], head: [34, -88], tip: 0.1, handF: [46, -50], cAng: 1.0, handB: [10, -128], bB: 1, open: 0.4, legs: [[[-22, -28], [-26, -5]], [[0, -28], [4, -5]]] },
    leapWind: { hip: [-14, -36], sh: [6, -70], head: [36, -64], tip: 0.1, handF: [40, -16], cAng: 0.25, handB: [37, -6], legs: [[[-10, -22], [-26, -5]], [[12, -22], [2, -5]]] },
    leap: { hip: [-12, -54], sh: [8, -92], head: [38, -90], tip: 0.06, handF: [26, -126], cAng: -1.15, bF: 0.7, handB: [40, -88], bB: 0.7, sway: -4, open: 0.7, legs: [[[-18, -36], [-30, -26]], [[6, -38], [-4, -24]]] },
    recover: { hip: [-11, -46], sh: [4, -82], head: [34, -74], tip: -0.24, handF: [42, -38], handB: [37, -7], cAng: 0.9, open: 0.3 },
    stagger: { hip: [-14, -48], sh: [-4, -88], head: [24, -90], tip: 0.4, handF: [2, -124], handB: [30, -44], cAng: -1.9, open: 0.9, bF: 0.8, sway: 4, legs: [[[-24, -27], [-30, -5]], [[-2, -27], [2, -5]]], bB: 1 },
    dead: { hip: [-22, -13], sh: [20, -16], head: [44, -13], tip: -0.2, dim: true, open: 0.4, skirt: 8, handF: [52, -8], handZ: 30, handB: [50, -7], handBZ: -24, bF: 0.3, bB: 0.3, cAng: Math.PI - 0.04, clubAt: [-46, -12, -26],
      legs: [[[-40, -7], [-58, -6]], [[-38, -8], [-54, -6]]] },
  };
  [1, 0, -1, 0].forEach((ph, i) => {
    const u = i % 2 ? -1 : 0;
    HG_POSE['walk' + i] = { hip: [-10, -46 + u], sh: [8, -84 + u], head: [39, -78 + u], sway: ph * 2, legs: [[[-20 - ph * 4, -26], [-24 - ph * 7, -5]], [[2 + ph * 4, -26], [4 + ph * 7, -5]]], handF: [48 + ph * 2, -42 + u], handB: [41 - ph * 6, -7], cAng: 0.7 };
  });
  FRAMES.hrimgar = {};
  for (const naked of [false, true]) for (const n of ['walk0', 'walk1', 'walk2', 'walk3', 'clubWind', 'club', 'breathWind', 'breath', 'spearWind', 'leapWind', 'leap', 'recover', 'stagger', 'dead'])
    FRAMES.hrimgar[(naked ? 'n' : '') + n] = (G, more) => hrimgar(G, { ...HG_POSE[n], naked, ...more });
  // Bruchstücke des Panzers, fliegen beim Zerspringen davon: zwei Platten, zwei Kristalle
  PAL.hrimgareis = PAL.hrimgar;
  GRID.hrimgareis = [70, 70, 35, 50];
  const hgStueck = (G, bau) => {
    const parts = []; bau((pts, m, f) => parts.push(f));
    igRender(G, { near: 20, far: -20, tilt: 0.05, gap: 4, inner: HG_INNEN, scene: (x, y, z) => { igD = 1e3; igM = 'eis'; igT = 0; for (const f of parts) f(x, y, z); return igD; }, paint: (x, y, z, n, m, k) => (k > 0.94 ? 'W' : null) });
  };
  FRAMES.hrimgareis = {
    platte0: (G) => hgStueck(G, (add) => add([], 0, (x, y, z) => hgKlumpen(x, y - 12, z, 12, 9, 7, x * 0.5 + y - 17))),
    platte1: (G) => hgStueck(G, (add) => add([], 0, (x, y, z) => hgKlumpen(x, y - 12, z, 8, 10, 6, x - y * 0.4 - 1))),
    zacke0: (G) => hgStueck(G, (add) => hgKristall(add, [-7, 7, 0], [11, 21, 3], 5.4, 64)),
    zacke1: (G) => hgStueck(G, (add) => hgKristall(add, [7, 9, 0], [-9, 14, 4], 4.2, 71)),
  };

  /* =========================================================
     Spinnenkönigin (v0.10.10) – als räumliche Form berechnet wie Ignareth (igRender). Ankerpunkt = Körpermitte, der Boden liegt
     QN_FLOOR Pixel darunter. x nach vorn, y nach oben, z zum Betrachter. Samtiger Hinterleib mit Knochendornen und einem roten
     Totenkopf als Brutmal, Knochenkrone auf der Kopfbrust, acht Augen, gegliederte Beine mit Dornen und Klauen.
     Phase 2: Variante wrath – Brutmal, Augen und Gelenke glühen.
     ========================================================= */
  PAL.queen = {
    k: '#07050a', 0: '#0c0812', 1: '#1a1325', 2: '#2d2140', 3: '#46335c', 4: '#664d7e', 5: '#9279a8', 6: '#d6c4de',       // Chitin
    g: '#1c1418', h: '#4c3e3a', i: '#8a7a66', j: '#c8b896', l: '#efe4c6', W: '#fffae6',                                // Knochen, Klauen
    m: '#180c1c', n: '#321a36', p: '#56305a', q: '#8a5486',                                                          // Haut an den Gelenken
    A: '#1a0408', B: '#46090e', C: '#8a1a1c', D: '#d0443a',
    R: '#a82426', r: '#6a1218', y: '#ff3a2c', Y: '#ffd8b0', V: '#9aff5a', v: '#4c9a2c', S: '#0c0812', T: '#1a1325', H: '#59436e',
  };
  VARIANTS.queen = { wrath: { 4: '#744a82', 5: '#a878b0', B: '#7a1a10', R: '#ff6a34', r: '#c43018', D: '#ffb45a', y: '#ffb42c', Y: '#ffffff', n: '#3e141c', p: '#7c2422', q: '#d65a2a' } };
  Object.assign(GRID, { queen: [250, 230, 122, 92] });
  const QN_FLOOR = 24;
  IG_RAMP.chitin = IG_RAMP.velvet = '0123456';
  const QN_ABD = [-31, 7, 0], QN_SPINES = [[-10, 30, 0, 12], [-22, 33, 0, 17], [-35, 33, 0, 17], [-46, 28, 0, 14], [-55, 19, 0, 10], [-17, 28, 13, 9], [-31, 29, 15, 11], [-45, 25, 13, 9]];
  const QN_CROWN = [[[7, 13, 0], [1, 38, 0], 2.8], [[10, 13, 6], [5, 31, 9], 2.4], [[14, 12, 9.5], [12, 26, 14], 2.2], [[19, 10, 10], [21, 21, 15], 1.9], [[16, 13, 0], [14, 28, 0], 2.2]];
  /** o: { by (Höhe), pitch (Neigung, + = Kopf hoch), feet: [[x, y] je Bein: Seite vorn 0–3, Seite hinten 0–3], knee (Höhe der Knie),
      kn: { Bein: [x, y] } einzelne Knie, open (Giftklauen 0–1), venom, breath, cock (Hinterleib nach unten/vorn gekippt), dead } */
  function queen(G, o) {
    const by = o.by || 0, pt = o.pitch || 0, open = o.open || 0, puff = 1 + (o.breath || 0) * 0.03, rot = igTurn(pt), back = igTurn(-pt), abd = igTurn(-(o.cock || 0));
    const legs = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) {
      const n = s * 4 + i, sg = s ? -1 : 1, [fx, fy] = o.feet[n], [bx0, by0] = rot(17 - i * 8, -5), base = [bx0, by0 + by, sg * 12];
      const fz = sg * [24, 33, 40, 38][i], K = o.kn && o.kn[n], kh = (o.knee ?? 33) - [5, 0, 1, 6][i];
      const kx = K ? K[0] : base[0] + (fx - base[0]) * [0.34, 0.4, 0.46, 0.44][i], ky = K ? K[1] : Math.max(kh + by * 0.5, fy + 20), knee = [kx, ky, sg * (12 + (Math.abs(fz) - 12) * [0.6, 0.62, 0.85, 0.9][i])];
      const A = o.an && o.an[n], an = A ? [A[0], A[1], fz * 0.95] : [lerp(kx, fx, 0.74), lerp(ky, fy, 0.62), lerp(knee[2], fz, 0.86)], ft = [fx, fy, fz];
      const box = [0, 1, 2].map((a) => [Math.min(base[a], knee[a], an[a], ft[a]) - 6, Math.max(base[a], knee[a], an[a], ft[a]) + 6]);
      // Dornen am Schienbein, nach außen
      const out = Math.sign(fx - base[0]) || 1, spur = [0.3, 0.62].map((q) => { const p = [0, 1, 2].map((a) => lerp(knee[a], an[a], q)); return [[...p, 1.5], [p[0] + out * 6.5, p[1] + 3.5, p[2] + sg * 1.5, 0.3]]; });
      legs.push({ base, knee, an, ft, box, spur, s });
    }
    const L = (p, r) => [...p, r];
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'chitin'; igT = 0;
      const [X, Y] = back(x, y - by), az = Math.abs(z);
      // Hinterleib, am Stiel gekippt; Querfurchen und zwei Dornenreihen
      if (X < 12) {
        const [ux, uy] = abd(X + 6, Y - 2), ax = ux - QN_ABD[0] + 6, ay = uy - QN_ABD[1] + 2;
        let d = igBall(ax, ay, z, 30 * puff, 25 * puff, 26 * puff);
        d = igJoin(d, igBall(ax + 22, ay + 6, z, 13, 12, 12), 9);
        const seg = Math.sin((ax + ay * ay * 0.012) * 0.62);
        if (d < 3) d += Math.max(0, seg - 0.82) * 2.4;
        igPut(d * 0.9, 'velvet', seg > 0.82 ? -0.12 : 0);
        if (ay > 6) for (const [sx, sy, sz, len] of QN_SPINES) {
          const q = az - sz, bx = ux - sx, yy = uy - sy + 4;
          if (Math.abs(bx + len * 0.3) < len && Math.abs(q) < 8) igPut(igCap(bx, yy, q, [0, 0, 0, 3], [-len * 0.45, len, sz * 0.25, 0.3]), 'horn', yy < 4 ? -0.16 : 0);
        }
        for (const [sx, sz] of [[-60, 3], [-59, -3]]) igPut(igCap(ux, uy, z, [sx + 5, -4, sz, 3.2], [sx - 3, -9, sz * 1.3, 1.4]), 'skin', 0);      // Spinnwarzen
      }
      if (X > -14) {
        // Stiel, Kopfbrust mit Rückenfurche, Haupt
        let d = igBall(X - 12, Y - 1, z, 21, 13.5, 17.5);
        d = igJoin(d, igCap(X, Y, z, [-10, 1, 0, 6], [0, 1, 0, 8]), 3);
        const groove = Math.abs(Math.sin(Math.atan2(z, X - 8) * 4)) < 0.13 && Y > 4 ? -0.16 : 0;
        igPut(d * 0.95, 'chitin', groove);
        igPut(igBall(X - 33, Y + 1, z, 12, 11, 12.5) * 0.95, 'chitin', 0.06);
        igPut(igBall(X - 34, Y - 8, z, 11, 3.6, 11.5) * 0.9, 'chitin', 0.14);                                                        // Stirnwulst
        // Knochenkrone: Reif und geschwungene Zacken
        igPut(Math.max(Math.abs(dmLen((X - 13) / 1.05, z, 0) - 10.5) - 1.6, Math.abs(Y - 13.2 + (X - 13) * 0.16) - 2) * 0.75, 'horn', -0.04);
        if (Y > 6) for (const [a, b, r] of QN_CROWN) igPut(igCap(X, Y, a[2] ? az : z, [...a, r], [...b, 0.3]), 'horn', 0.05);
        // Augen
        for (const [ex, ey, ez, r] of [[43.4, 2, 4, 3.1], [39.6, 3.6, 9.6, 2.4], [40, -3, 10, 1.6], [34, 3.4, 12.2, 1.7]]) { const d2 = dmLen(X - ex, Y - ey, az - ez) - r; igPut(d2, o.dead ? 'skin' : dmLen(X - ex - 1, Y - ey - 1.1, az - ez - 1) < 1.5 ? 'glint' : 'eye', 0); }
        // Kieferklauen: dicke Grundglieder, lange Giftzähne
        const ca = open * 4;
        igPut(igCap(X, Y, az, [39, -6, 5, 5.8], [44 + ca, -14, 6 + open, 4.6]), 'chitin', 0.03);
        igPut(igChain(X, Y, az, [[44 + ca, -15, 6 + open, 3.2], [47 + ca * 2, -22, 6.2 + open * 2, 2.3], [42 + ca * 2.6, -29, 5 + open * 2, 0.3]]), 'tooth', 0);
        // Taster
        igPut(igChain(X, Y, az, [[31, -6, 10, 2.8], [44, 0 + open * 3, 14, 2.4], [51, -10 + open * 5, 14, 2], [50, -17 + open * 7, 13, 1]]), 'chitin', -0.02);
      }
      for (const l of legs) {
        const [bx, bY, bz] = l.box, far = Math.max(bx[0] - x, x - bx[1], bY[0] - y, y - bY[1], bz[0] - z, z - bz[1]);
        if (far > igD) continue;
        if (far > 6) { igPut(far, 'chitin', 0); continue; }
        const t = l.s ? -0.1 : 0;
        const f = igCap(x, y, z, L(l.base, 3.2), L(l.knee, 3.5)), fq = igQ; igPut(f - Math.sin(fq * Math.PI) * 0.8, 'chitin', t);
        const b = igCap(x, y, z, L(l.knee, 3.1), L(l.an, 2.2)), bq = igQ; igPut(b - Math.sin(bq * Math.PI) * 0.5, 'chitin', t + (Math.abs(bq - 0.5) < 0.05 ? -0.2 : 0));
        igPut(dmLen(x - l.knee[0], y - l.knee[1], z - l.knee[2]) - 4.1, 'skin', t + 0.06);
        igPut(dmLen(x - l.an[0], y - l.an[1], z - l.an[2]) - 2.7, 'skin', t);
        const c = igCap(x, y, z, L(l.an, 2.1), L(l.ft, 0.5)); igPut(c, igQ > 0.55 ? 'tooth' : 'chitin', t);
        for (const [a, e] of l.spur) igPut(igCap(x, y, z, a, e), 'horn', t);
      }
      return igD;
    };
    const paint = (x, y, z, n, m, k) => {
      if (m !== 'velvet') return null;
      const [X, Y] = back(x, y - by), [ux, uy] = abd(X + 6, Y - 2), u = ux + 6 + 29, v = uy + 2 - 8, au = Math.abs(u);
      // Brutmal: ein Totenkopf auf der Flanke
      if (z > 8) {
        const wob = (dmNoise(x * 0.42 + 7, y * 0.42) - 0.5) * 0.42, bu = au + (dmNoise(y * 0.5, x * 0.2) - 0.5) * 1.4;
        const cran = Math.hypot(u / 12.5, (v - 3) / 10.5) + wob, eye = Math.hypot((bu - 5.2) / 3.5, (v - 0.4 + au * 0.24) / 3.6) < 1, nose = au < 1.7 && v < -3 && v > -7 + au, jaw = au < 7.4 - (v + 14) * 0.05 + wob * 3 && v > -14 && v < -4;
        if ((cran < 1 || jaw) && !eye && !nose) {
          if (v < -8 && (Math.abs(v + 10.6) < 0.6 || Math.abs((au + 0.7) % 3 - 1.5) < 0.5)) return '0';
          const q = k * 1.7 + (dmNoise(x * 0.9, y * 0.35) - 0.5) * 0.7 - Math.max(0, cran - 0.7) * 0.9 + (((Math.floor(x) + Math.floor(y)) & 1) - 0.5) * 0.16;
          return q > 0.86 ? 'D' : q > 0.5 ? 'R' : q > 0.24 ? 'r' : 'B';
        }
        if (cran < 1 && (eye || nose)) return '0';
      }
      // helle Haarbüschel in Strichen, die nach hinten laufen
      const hair = dmNoise(x * 0.5 + y * 0.9, y * 0.16 - x * 0.1 + 30);
      return hair > 0.8 && k > 0.2 ? 'H' : hair < 0.16 ? '1' : null;
    };
    igRender(G, { scene, near: 48, far: -48, tilt: 0.14, paint });
    // Haarsaum: Borsten stehen von der Kontur ab, am Hinterleib dichter
    const src = G.d.slice();
    for (let r = 2; r < G.h - 2; r++) for (let c = 2; c < G.w - 2; c++) {
      if (src[r * G.w + c] !== 'k') continue;
      const px = c - G.ox, py = G.oy - r, onAbd = px < -6 && py > -24 + by && Math.hypot((px + 30) / 40, (py - by - 6) / 32) < 1.15;
      if (dmHash(c, r + 7) > (onAbd ? 0.52 : 0.16)) continue;
      for (const [dx, dy] of onAbd ? [[-1, -1], [1, -1], [-1, 1]] : [[0, -1]]) if (src[(r + dy) * G.w + c + dx] === null && src[(r + dy) * G.w + c] === null) {
        G.d[(r + dy) * G.w + c + dx] = 'k'; if (onAbd && dmHash(c + 3, r) > 0.5) G.d[(r + dy * 2) * G.w + c + dx * 2] ??= 'k';
        break;
      }
    }
    if (o.venom) for (const [dx, dy] of [[0, 0], [1, 3], [-1, 7]]) { const [X, Y] = rot(43 + open * 10, -31); G.set(X + dx, -(Y + by) + dy, dy < 5 ? 'V' : 'v'); G.set(X + dx, -(Y + by) + dy + 1, 'v'); }
  }
  // Beinstellungen: Füße [x, y] je Bein (vordere Seite 0–3, hintere 0–3)
  const qnGround = (w = 1, off = [0, 0, 0, 0, 0, 0, 0, 0], lift = []) => [62, 35, -36, -70, 56, 29, -31, -64].map((x, i) => [x * w + off[i], -QN_FLOOR + (i < 4 ? 3 : 0) + (lift[i] || 0)]);
  const qnHang = (sw) => [[56, -26], [30, -38], [-14, -44], [-44, -36], [50, -18], [22, -34], [-20, -36], [-54, -20]].map(([x, y], i) => [x + (i % 2 ? sw : -sw), y + (i % 3 - 1) * sw * 0.7]);
  const qnWalk = (p) => { const off = [], lift = []; for (let i = 0; i < 8; i++) { const a = p * Math.PI / 2 + ((i % 4) % 2 === (i < 4 ? 0 : 1) ? 0 : Math.PI); off.push(Math.cos(a) * 7); lift.push(Math.max(0, -Math.sin(a)) * 9); } return qnGround(1, off, lift); };
  const QN_STAB = { feet: [[34, -99], [4, -101], [-30, -34], [-60, -18], [20, -98], [-14, -100], [-24, -30], [-54, -14]], kn: { 0: [40, -22], 1: [20, -30], 4: [30, -24], 5: [4, -30] }, an: { 0: [38, -66], 1: [10, -70], 4: [25, -66], 5: [-8, -70] } };
  FRAMES.queen = {
    hang0: (G) => queen(G, { pitch: -0.2, feet: qnHang(-3), knee: 25, kn: { 3: [-13, 17] } }),
    hang1: (G) => queen(G, { pitch: -0.2, feet: qnHang(0), knee: 26, kn: { 3: [-13, 17] }, breath: 1, open: 0.2 }),
    hang2: (G) => queen(G, { pitch: -0.2, feet: qnHang(3), knee: 25, kn: { 3: [-13, 17] }, breath: 1, open: 0.4 }),
    spit: (G) => queen(G, { pitch: 0.12, feet: qnHang(5), knee: 31, breath: 2, open: 1, venom: true }),
    stabWind: (G) => queen(G, { pitch: 0.08, open: 0.7, feet: [[58, 26], [44, 16], [-28, -36], [-60, -20], [52, 30], [38, 22], [-22, -32], [-54, -16]], kn: { 0: [38, 40], 1: [26, 44], 4: [33, 42], 5: [22, 44] }, an: { 0: [58, 36], 1: [44, 30], 4: [52, 40], 5: [39, 35] }, knee: 25 }),
    stab: (G) => queen(G, { pitch: -0.26, open: 1, knee: 24, ...QN_STAB }),
    walk0: (G) => queen(G, { by: 5, pitch: 0.06, feet: qnWalk(0) }),
    walk1: (G) => queen(G, { by: 6, pitch: 0.06, feet: qnWalk(1) }),
    walk2: (G) => queen(G, { by: 5, pitch: 0.06, feet: qnWalk(2), breath: 1 }),
    walk3: (G) => queen(G, { by: 6, pitch: 0.06, feet: qnWalk(3), breath: 1 }),
    crouch: (G) => queen(G, { by: 0, pitch: 0.14, feet: qnGround(1.02), knee: 40, open: 1 }),
    spray: (G) => queen(G, { by: 7, pitch: 0.24, feet: qnGround(0.96), knee: 32, open: 1, venom: true, breath: 2 }),
    lay: (G) => queen(G, { by: 7, pitch: 0, feet: qnGround(1), cock: 0.3, breath: 2 }),
    leap: (G) => queen(G, { pitch: 0.2, feet: [[48, 6], [30, -14], [-46, -40], [-76, -36], [44, 12], [24, -10], [-40, -36], [-70, -30]], knee: 30, open: 0.6 }),
    fall: (G) => queen(G, { pitch: -0.14, feet: [[66, -14], [44, -34], [-38, -34], [-70, -8], [60, -6], [36, -28], [-32, -28], [-62, 0]], knee: 42, open: 1 }),
    stuck0: (G) => queen(G, { by: 2, pitch: 0.02, feet: qnGround(1.1), knee: 35, open: 0.3 }),
    stuck1: (G) => queen(G, { by: 3, pitch: 0.1, feet: qnGround(1.1), knee: 38, open: 0.8, breath: 2 }),
    dead: (G) => queen(G, { by: 2, dead: true, pitch: 0.04, feet: [[26, 4], [16, 2], [-2, 4], [-12, 6], [24, 8], [14, 6], [0, 8], [-10, 10]], kn: { 0: [44, 24], 1: [28, 33], 2: [-6, 35], 3: [-24, 30], 4: [40, 27], 5: [24, 36], 6: [-4, 38], 7: [-20, 33] }, an: { 0: [40, 8], 1: [27, 10], 2: [-10, 12], 3: [-26, 12], 4: [37, 12], 5: [24, 14], 6: [-8, 16], 7: [-22, 16] } }),
  };

  /* ---------------- Moorhydra (alle Teile schauen nach rechts) ----------------
     Räumlich berechnet wie Ignareth, in vier Bögen, die js/bossart.js zusammensetzt:
       hydrahead    Haupt, Ankerpunkt = Mitte des Schädels; ohne Vorsilbe Nebenkopf, m… = gekrönter Hauptkopf
       hydraneck    ein Halsring je Größe (g0 am Haupt … g5 am Leib) und Richtung; Ankerpunkt = Mitte des Rings
       hydrastump   abgeschlagener Hals (cut) und nachwachsende Knospe (bud0 … bud2), Ankerpunkt = Wasserlinie
       hydrabody    der Buckel im Morast, verwachsen mit den Versenkten, Ankerpunkt = Wasserlinie in der Arenamitte
     Phase 2: Variante wrath – Augen glühen rot, in den Rissen steht Gift (S/T) */
  const HY_PAL = {
    k: '#040807',
    0: '#0a1210', 1: '#16231c', 2: '#283d2a', 3: '#425f38', 4: '#69864a', 5: '#9db062', 6: '#e2e6a4',      // Schuppen
    a: '#1f150e', b: '#453018', c: '#77592c', d: '#ab8746', e: '#d9bc74', f: '#f8eab4',                    // Kehle, Bauchschilde
    g: '#1a1711', h: '#4a4330', i: '#8a8260', j: '#c6bf92', l: '#efe9c4', W: '#fffff0',                    // Horn, Zähne, Gebein
    m: '#1a0712', n: '#43102c', p: '#782244', q: '#b8465e',                                                // Haut der Segel
    A: '#12040a', B: '#3e0a20', C: '#7e1c3a', D: '#c85068',                                                // Rachen, Zunge
    o: '#3c9a1e', O: '#96e63c', Q: '#f2ffb8',                                                              // Gift
    y: '#e4e64a', Y: '#ffffe0', S: '#080f0c', T: '#121e18',                                                // Auge, Risse
    z: '#241a08', s: '#4c360c', t: '#96701e', u: '#dcae40', v: '#fff2ac',                                  // Gold
    H: '#0a160c', I: '#1b3417', J: '#3f5f22', K: '#86a23c',                                                // Algen
  };
  const HY_WRATH = { 5: '#a8ba5a', q: '#cc4236', p: '#8c1f32', S: '#a6f23c', T: '#3e7a1a', y: '#ff5a24', Y: '#ffe29a' };
  for (const t of ['hydrahead', 'hydraneck', 'hydrastump', 'hydrabody']) { PAL[t] = HY_PAL; VARIANTS[t] = { wrath: HY_WRATH }; }
  Object.assign(GRID, { hydrahead: [230, 210, 105, 115], hydraneck: [90, 90, 45, 45], hydrastump: [90, 90, 45, 70], hydrabody: [370, 120, 185, 96] });
  IG_RAMP.weed = 'HIJK'; IG_RAMP.flesh = '01234';

  // Fächer der Halskrause: Strahlen vom Kiefer nach hinten, dazwischen Haut. [Ansatz, Spitze angelegt, Spitze gespreizt]
  const HY_FAN = [
    [[-10, 20, 7], [-34, 25, 9], [-26, 52, 16]], [[-13, 13, 13], [-40, 15, 17], [-42, 38, 32]], [[-13, 4, 15], [-41, 3, 20], [-50, 14, 40]],
    [[-11, -5, 14], [-36, -8, 19], [-46, -12, 38]], [[-7, -12, 11], [-27, -17, 15], [-33, -34, 28]],
  ];
  // Zähne: lange, krumme Nadeln. [x, z, Länge, Halbmesser]
  const HY_UP = [[76, 2.6, 13, 1.8], [70, 5, 9, 1.5], [63, 6.4, 15, 2], [56, 7.4, 8, 1.4], [49, 8.4, 11, 1.7], [42, 9.2, 7, 1.4], [35, 10, 9, 1.5], [28, 10.8, 6, 1.3]];
  const HY_LOW = [[73, 3, 14, 1.8], [66, 4.8, 8, 1.4], [59, 5.8, 12, 1.7], [52, 6.8, 7, 1.3], [45, 7.6, 9, 1.5], [38, 8.4, 6, 1.2], [31, 9.2, 7, 1.3]];
  // Knochenkrone des Hauptkopfs: Hörner im Kranz, ein Reif aus Tempelgold, vorn die Mondsichel der Blutrufer
  const HY_CROWN = [igArc([4, 24, 0], [-2, 40, 0], [-20, 58, 0], 4.2, 0.4, 4), igArc([10, 22, 8], [8, 38, 15], [-6, 54, 21], 3.8, 0.4, 4), igArc([-6, 22, 10], [-16, 36, 19], [-34, 46, 25], 3.8, 0.4, 4), igArc([-16, 17, 12], [-32, 25, 22], [-52, 28, 27], 3.4, 0.4, 4)];
  /** o: { k (Größe), main (gekrönt), pitch (Schnauze hebt sich, rad), jaw (Unterkiefer sinkt), yaw, flare (Halskrause 0…1), lid, sac (Kehlsack
         0…1), venom (Gift im Rachen 0…1), tongue, limp } */
  function hydraSkull(G, o = {}) {
    const K = o.k || 0.64, yaw = o.yaw === undefined ? 0.42 : o.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw), jaw = o.jaw || 0, lid = o.lid || 0, flare = o.flare || 0, sac = o.sac || 0, main = o.main;
    const P = igTurn(-(o.pitch || 0)), J = igTurn(jaw), Pv = igTurn(o.pitch || 0), OFF = 22;      // Ankerpunkt liegt im Schädel, nicht im Kiefergelenk
    const toModel = (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, [a, b] = P(X, y); return [a + OFF, b + 4, Z]; };
    const toView = (a, b, z) => { const [X, y] = Pv(a - OFF, b - 4); return [X * cy - z * sy, y, X * sy + z * cy]; };
    const FAN = HY_FAN.map(([a, s, f]) => [a, [0, 1, 2].map((i) => lerp(s[i], f[i], flare))]);
    // Algen hängen lotrecht, wohin der Kopf sich auch neigt: [Ansatz im Schädel, Länge]
    const WEED = (main ? [[-4, 26, 9, 26], [-14, 16, 14, 34], [22, 1, 11, 20], [-2, -14, 9, 26], [40, -1, 9, 16]] : [[-12, 16, 13, 24], [18, 1, 12, 15], [0, -13, 9, 20]]).map(([a, b, z, l], i) => {
      const p = toView(a, b, z), s = (i % 2 ? 1 : -1) * 2.2; return [[...p, 2], [p[0] + s, p[1] - l * 0.5, p[2] + 2, 1.7], [p[0] - s * 0.4, p[1] - l, p[2] + 2, 0.5]];
    });
    const scene = (ux, uy, uz) => {
      const vx = ux / K, vy = uy / K, vz = uz / K, [x, y, zz] = toModel(vx, vy, vz), z = Math.abs(zz);
      igD = 1e3; igM = 'scale'; igT = 0;
      // Schädel: flach und lang wie bei einer Muräne, die Brauen stehen als Knochenwülste vor
      let d = igBall(x + 2, y - 9, z, 23, 15, 16.5);
      d = igJoin(d, igCap(x, y, z, [12, 9, 0, 12.5], [70, 3.4, 0, 6.6]), 8);
      d = igJoin(d, igBall(x - 74, y - 5, z, 8, 6.6, 7.4), 4);
      d = igJoin(d, igCap(x, y, z, [46, 11, 5.5, 2], [28, 17, 12.4, 3.6]), 2.6);
      d = igJoin(d, igCap(x, y, z, [28, 17, 12.4, 3.6], [4, 20, 14.4, 4.4]), 2.6);
      d = igJoin(d, igCap(x, y, z, [44, 2, 10, 2.4], [0, 2, 16, 6.6]), 5);                          // Kaumuskel
      d = igJoin(d, igCap(x, y, z, [78, 0.6, 4.6, 1.7], [22, 0.4, 12, 2.4]), 1.8);                  // Lefze
      d = igJoin(d, igBall(x + 18, y - 1, z, 17, 15.5, 14.5), 8);                                  // Nacken
      d = igCarve(d, igBall(x - 24, y - 11.6, z - 15, 9.4, 5, 6.6), 1.6);
      d = igCarve(d, igBall(x - 79, y - 7.6, z - 4.6, 3, 2, 2.6), 1);
      d = igCarve(d, igBall(x - 50, y - 7, z - 12.6, 14, 2, 3.4), 2);
      if (x > 4) d = igCarve(d, igBall(x - 42, y + 6.2, z, 40, 6.6, 9.4), 1.4);
      let tone = 0, mat = 'scale';
      if (d < 2) {
        const a = Math.atan2(z, y - 4);
        if (x > 4 && y < 1.2 && z < 11 - x * 0.06) { mat = 'maw'; tone = Math.sin(x * 0.8) * 0.1; }
        else if (y < 2 && x > 20) { mat = 'skin'; tone = 0.04; }
        else {
          const wart = dmNoise(x * 0.32 + 7, a * 5 + 3);      // Warzen zwischen den Schuppen
          tone = igScales(x / 7.4, a * (x > 38 ? 1.6 : 2.3)) + (wart > 0.76 ? 0.16 : 0);
        }
      }
      igPut(d * 0.86, mat, tone);
      // Auge: vorgewölbt, senkrechter Schlitz
      const ex = x - 25, ey = y - 11.6, ez = z - 10.6, eb = dmLen(ex * 0.8, ey, ez) - 5;
      if (eb < igD) {
        const cut = 2.3 - lid * 5.4, up = ey + ex * 0.36;
        if (up > cut || lid >= 1) igPut(eb - 0.4, 'scale', up > cut && up < cut + 1.2 ? -0.2 : 0.02);
        else if (Math.abs(ex - 1.2) < 0.95 && !o.limp) igPut(eb, 'ink');
        else igPut(eb, o.limp ? 'belly' : ey > -1.6 && Math.abs(ex - 1.2) < 3 ? 'glint' : 'eye');
      }
      // Scheitelkamm: Segel auf Dornen
      if (z < 6 && x < 30 && x > -44 && !main) {
        const S0 = [[20, 21], [6, 23], [-9, 21], [-23, 14]], S1 = [[10, 31], [-8, 40 + flare * 6], [-26, 36 + flare * 8], [-40, 24 + flare * 8]];
        for (let i = 0; i < 4; i++) { igPut(igCap(x, y, z, [...S0[i], 0, 1.9], [...S1[i], 0, 0.4]) * 0.9, 'horn', -0.08); if (i) { igPut(igSheet(x, y, z, [...S0[i - 1], 0], [...S1[i - 1], 0], [...S0[i], 0], 0.6) * 0.9, 'skin', -0.04); igPut(igSheet(x, y, z, [...S1[i - 1], 0], [...S0[i], 0], [S1[i][0] * 0.85 + S0[i][0] * 0.15, S1[i][1] * 0.85 + S0[i][1] * 0.15, 0], 0.6) * 0.9, 'skin', 0.06); } }
      }
      if (main) {
        for (let i = 0; i < 4; i++) { const H = HY_CROWN[i]; igPut(igChain(x, y, i ? z : Math.abs(zz), H, 7) * 0.9, 'horn', 0.02 + (y - 20) * 0.004); }
        const cx = x + 1, cv = y - 19.4 + cx * 0.05, rr = Math.sqrt(cx * cx * 0.62 + z * z * 1.1);          // Reif
        igPut(Math.max(Math.abs(rr - 14.6) - 1.8, Math.abs(cv) - 3.2 - (Math.abs(((Math.atan2(z, cx) * 4 + 9) % 1) - 0.5) < 0.2 ? 1.8 : 0)) * 0.8, 'gold', Math.abs(cv) < 0.8 ? -0.32 : 0.02);
        const mx = x - 20, my = y - 31, m1 = Math.hypot(my, zz) - 9.4, m2 = Math.hypot(my - 4.6, zz) - 8;      // Sichel, Spitzen nach oben
        igPut(Math.max(m1, -m2, Math.abs(mx + my * 0.2) - 1.5) * 0.8, 'gold', 0.16);
      }
      // Halskrause: Dornen und Haut
      if (x < 4) for (let i = 0; i < FAN.length; i++) {
        const [a, b] = FAN[i];
        igPut(igCap(x, y, z, [...a, 2.3], [...b, 0.4]) * 0.9, 'horn', -0.1);
        if (!i) continue;
        const [a0, b0] = FAN[i - 1], mid = [0, 1, 2].map((q) => (b0[q] + b[q]) / 2 * 0.82 + (a0[q] + a[q]) / 2 * 0.18), st = Math.sin(dmLen(x + 6, y, z) * 0.62) * 0.12;
        for (const [p, q, r] of [[a0, b0, mid], [a0, mid, a], [a, mid, b]]) igPut(igSheet(x, y, z, p, q, r, 0.55) * 0.9, 'skin', st);
      }
      for (const [tx, tz, l, r] of HY_UP) if (Math.abs(x - tx) < igD + 5) igPut(igChain(x, y, z, [[tx, 1.4, tz, r], [tx + 1.4, 1 - l * 0.55, tz + 1.2, r * 0.7], [tx - 1.6, 0.8 - l, tz + 0.6, 0.25]]) * 0.92, 'tooth', (0.6 - y) / l * 0.2 - 0.16);
      // Unterkiefer, darunter der Kehlsack
      const [jx, jy] = J(x, y);
      let j = igCap(jx, jy, z, [-1, -4, 13, 6.4], [26, -8.6, 9.4, 4.6]);
      j = igJoin(j, igCap(jx, jy, z, [26, -8.6, 9.4, 4.6], [70, -5.8, 3.6, 3.2]), 3);
      j = igJoin(j, igBall(jx - 72, jy + 6.2, z, 7, 4.2, 5.6), 3);
      j = igJoin(j, igBall(jx - 34, jy + 8.6 + sac * 5, z, 38, 3.8 + sac * 9, 8 + sac * 5), 3);
      j = igJoin(j, igBall(jx + 8, jy + 8 + sac * 6, z, 17 + sac * 4, 10 + sac * 11, 11 + sac * 6), 6);
      if (jx > 6) j = igCarve(j, igBall(jx - 42, jy + 1.2, z, 37, 4.8, 6.6), 1.4);
      if (j < igD) {
        const inn = jx > 5 && z < 10 - jx * 0.075 && jy > -7, lip = jy > -4.2 && jx > 16 && jx < 71, under = jy < -7.6 + Math.max(0, jx - 30) * 0.06;
        igPut(j * 0.86, inn ? 'maw' : lip ? 'skin' : under ? 'belly' : 'scale', inn || lip ? 0 : under ? (((jx / 6 + jy * 0.03) % 1 + 1) % 1 < 0.24 ? -0.28 : 0.03) + sac * 0.1 : igScales(jx / 7.4, jy * 0.17 + 9));
      }
      for (const [tx, tz, l, r] of HY_LOW) if (Math.abs(jx - tx) < igD + 5) igPut(igChain(jx, jy, z, [[tx, -4.4, tz, r], [tx + 1.6, -4 + l * 0.55, tz + 1.4, r * 0.7], [tx - 1, -3.8 + l, tz + 0.8, 0.25]]) * 0.92, 'tooth', (jy + 4) / l * 0.2 - 0.18);
      // Bartfäden am Kinn, gespaltene Zunge
      for (const [bx, bz, l] of [[66, 3, 17], [54, 5, 13]]) igPut(igChain(jx, jy, z, [[bx, -9, bz, 1.7], [bx - 5, -9 - l * 0.6, bz + 2, 1.2], [bx - 3, -9 - l, bz + 3, 0.3]]) * 0.9, 'skin', 0);
      if (jaw > 0.3 || o.tongue) {
        const w = o.tongue ? 1 : 0, T = w ? [[10, -4, 0, 4], [48, -2.4, 4, 3.4], [72, -3, 9, 2.2]] : [[10, -5, 0, 4], [38, -1 + jaw * 6, 0, 3.4], [66, 3 + jaw * 16, 0, 1.8]], zt = w ? zz : z, E = T[2];
        for (let i = 0; i < 2; i++) igPut(igCap(jx, jy, zt, T[i], T[i + 1]) * 0.9, 'maw', zt * zt < 1.2 ? 0.1 : 0.3);
        for (const f of [-1, 1]) igPut(igCap(jx, jy, w ? zz - f * 3 : zz - f * 3, [E[0], E[1], E[2] - f * 3, 1.5], [E[0] + 12, E[1] + (w ? -9 : 7), E[2] + f * 3, 0.3]) * 0.9, 'maw', 0.34);
      }
      for (const W of WEED) {
        if (vx < W[1][0] - 9 - igD || vx > W[1][0] + 9 + igD) continue;
        igPut((igChain(vx, vy, vz, W) + Math.sin(vy * 1.1) * 0.5) * 0.8, 'weed', Math.sin(vy * 1.4 + vx) * 0.2);
      }
      return igD * K;
    };
    const heat = o.venom ? (ux, uy, uz) => {
      const [x, y, z] = toModel(ux / K, uy / K, uz / K);
      if (sac && y < -6 && x < 60) return o.venom * 0.9 * Math.max(0, 1 - Math.abs(x - 12) / 60);
      if (x < 2 || Math.abs(z) > 13) return 0;
      return o.venom * Math.max(0, 1.1 - x / 80) * Math.max(0, 1.25 - Math.abs(y + Math.tan(jaw * 0.5) * x) / (4 + x * 0.42) * 0.6);
    } : null;
    igRender(G, { scene, near: 62 * K, far: -62 * K, heat, dark: 0.95 });
  }
  // Neigung und Kiefer je Bild; js/bossart.js (HY_FR) braucht dieselben Werte für Hals, Augen und Rachen
  const HY_POSE = {
    idle: { jaw: 0.1, pitch: -0.1, flare: 0.1 }, idle1: { jaw: 0.17, pitch: -0.06, flare: 0.2 }, blink: { jaw: 0.1, pitch: -0.1, flare: 0.1, lid: 1 },
    hiss: { jaw: 0.42, pitch: 0.14, flare: 0.6, lid: 0.2 }, rear: { jaw: 0.72, pitch: 0.3, flare: 1, lid: 0.1 },
    strike: { jaw: 0.9, pitch: -0.5, flare: 0.5, lid: 0.15 }, stuck: { jaw: 0.5, pitch: -0.56, flare: 0.8, lid: 0.1 }, stuck1: { jaw: 0.62, pitch: -0.5, flare: 1, lid: 0.7 },
    dead: { jaw: 0.3, pitch: -0.4, flare: 0, limp: 1, tongue: 1, yaw: 0.55 },
  };
  const HY_MAIN = { ...HY_POSE, gulp: { jaw: 0.06, pitch: 0.36, flare: 0.7, sac: 1, venom: 0.8 }, breath: { jaw: 0.74, pitch: -0.1, flare: 1, sac: 0.35, venom: 1.2, lid: 0.3 }, breath1: { jaw: 0.8, pitch: -0.06, flare: 0.9, sac: 0.2, venom: 1.35, lid: 0.3 } };
  FRAMES.hydrahead = {};
  for (const [n, p] of Object.entries(HY_POSE)) FRAMES.hydrahead[n] = (G) => hydraSkull(G, p);
  for (const [n, p] of Object.entries(HY_MAIN)) FRAMES.hydrahead['m' + n] = (G) => hydraSkull(G, { ...p, main: true, k: 0.86 });

  /* ---- Halsring ---- R = Halbmesser, deg = Richtung zum Haupt; band Pixel bleiben sichtbar, den Rest deckt der nächste Ring */
  const HY_NECK = { sizes: [10, 12, 14, 16.5, 19, 22], from: -75, step: 15, n: 17, band: 8 };
  function hydraRing(G, R, deg) {
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), k = R / 15, back = -7;
    const scene = (x, y, z) => {
      const s = x * ca + y * sa, d = -x * sa + y * ca, phi = Math.atan2(z, d), ap = Math.abs(phi), rad = Math.sqrt(d * d + z * z * 1.2);
      igD = 1e3; igM = 'scale'; igT = 0;
      const belly = ap > 1.95, v = phi * 2.2 + 20, b = v + 0.5 - Math.floor(v + 0.5) - 0.5, lip = belly ? 0 : 7.4 * b * b * 0.8;
      const r = R * (1.07 - (s - back) * 0.012) + (belly ? 0.6 : 0), shade = s > back + HY_NECK.band - 2 ? -0.16 : 0;
      igPut(Math.max(rad - r, back + lip - s, s - 8) * 0.8, belly ? 'belly' : 'scale', belly ? (s < back + 1.3 ? 0.2 : ap < 2.12 ? -0.3 : -0.1) + shade : igScales((s - back) / 4, v - 0.5) + shade);
      // Rückensegel: ein Dorn je Ring, dahinter die Haut bis zum nächsten
      const N = (h, q) => [-sa * (R * 0.9 + h) + ca * q, ca * (R * 0.9 + h) + sa * q, 0], A = N(0, -1), T = N(11 * k, -8 * k), B = N(0, 9), C = N(8 * k, 4);
      igPut(igCap(x, y, z, [...A, 2 * k], [...T, 0.4]) * 0.9, 'horn', -0.06);
      igPut(igSheet(x, y, z, A, T, C, 0.6) * 0.9, 'skin', 0.02); igPut(igSheet(x, y, z, A, C, B, 0.6) * 0.9, 'skin', -0.06);
      return igD;
    };
    igRender(G, { scene, near: 32, far: -32, dark: 0.82, edge: (x, y) => { const s = x * ca + y * sa, d = -x * sa + y * ca; return (s < back + 2 || s > 7) && Math.abs(d) < R * 0.96 ? '0' : 'k'; } });
  }
  FRAMES.hydraneck = {};
  HY_NECK.sizes.forEach((R, g) => { for (let i = 0; i < HY_NECK.n; i++) FRAMES.hydraneck[`g${g}a${i}`] = (G) => hydraRing(G, R, HY_NECK.from + i * HY_NECK.step); });

  /* ---- Stumpf und Knospe ---- */
  function hydraStump(G, o) {
    const R = 16, h = o.h, bud = o.bud || 0;
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'scale'; igT = 0;
      const lean = x - y * y * 0.004, ang = Math.atan2(z, -lean), ap = Math.abs(ang), rad = Math.hypot(lean, z), belly = ap > 1.95, top = h + (dmNoise(ang * 3 + 9, 4) - 0.5) * 9;
      const r = R * (1.1 - y * 0.006) + Math.sin(y * 0.78) * 0.5;
      igPut(Math.max(rad - r, y - top) * 0.8, y > top - 3 ? 'maw' : belly ? 'belly' : 'scale', y > top - 3 ? 0.12 : belly ? ((y / 7 % 1 + 1) % 1 < 0.22 ? -0.28 : 0.02) : igScales(y / 6, ang * 2.2 + 20));
      if (!bud) {
        igPut(Math.max(Math.hypot(lean + 1, z) - 5.4, y - top - 4, top - 8 - y) * 0.8, 'horn', Math.hypot(lean + 1, z) < 2.6 ? -0.5 : 0.1);      // Wirbel ragt heraus
        for (const [a, l] of [[0.6, 10], [1.7, 15], [2.6, 8]]) igPut(igChain(x, y, z, [[-Math.cos(a) * R * 0.9, top - 2, Math.sin(a) * R * 0.9, 2.6], [-Math.cos(a) * R * 1.14, top - l * 0.6, Math.sin(a) * R * 1.14, 1.8], [-Math.cos(a) * R * 1.14, top - l - 4, Math.sin(a) * R * 1.14, 0.8]]) * 0.9, 'maw', 0.24);
      } else {
        const b = igBall(lean - 1, y - h - 5 * bud, z, 8 + 6 * bud, 9 + 13 * bud, 8 + 6 * bud);      // Knospe: rohes Fleisch, darin schon Augen
        igPut(b * 0.84, 'skin', Math.sin(y * 0.8 + Math.sin(ang * 3)) * 0.12);
        for (const [ey, ez, er] of [[h + 14 * bud, 8.6, 3.4], [h + 6 * bud, 11, 2.2]]) igPut(dmLen(lean - 8 * bud - 1, y - ey, z - ez * bud) - er * bud, Math.abs(lean - 8 * bud - 2) < 0.9 ? 'ink' : 'eye');
      }
      return igD;
    };
    igRender(G, { scene, near: 32, far: -32, ground: true, dark: 0.9 });
  }
  FRAMES.hydrastump = { cut: (G) => hydraStump(G, { h: 25 }), bud0: (G) => hydraStump(G, { h: 25, bud: 0.45 }), bud1: (G) => hydraStump(G, { h: 26, bud: 0.75 }), bud2: (G) => hydraStump(G, { h: 27, bud: 1 }) };

  /* ---- Rumpf ---- ein Buckel mit zwei Schlingen, Dornensegel auf dem Grat; im Fleisch stecken die Toten, die man ihr versenkte */
  const HY_DEAD = [[-74, 13, 28, -0.4], [-30, 26, 34, 0.25], [38, 20, 36, -0.2], [86, 12, 26, 0.5], [6, 9, 39, 0.1], [-112, 10, 20, 0.3], [122, 9, 20, -0.3]];
  function hydraHump(G, o = {}) {
    const br = o.breath || 0, H = (x) => { const c = Math.max(0, 1 - (x / 104) ** 2), l = Math.max(0, 1 - ((Math.abs(x) - 135) / 34) ** 2); return Math.max(41 * Math.sqrt(c) * (1 + br * 0.05), 22 * Math.sqrt(l)); };
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'scale'; igT = 0;
      let d = igBall(x, y + 4, z, 108, 44 + br * 2, 40 + br);
      for (const s of [-1, 1]) { d = igJoin(d, igBall(x - s * 135, y + 6, z, 36, 28, 25), 8); d = igJoin(d, igBall(x - s * 62, y + 2, z - 12, 30, 27, 26), 10); }
      d = igCarve(d, igCap(x, y, z, [-60, 60, 34, 14], [60, 60, 34, 14]), 4);
      if (d < 3) { const a = Math.atan2(z, y + 14), fold = Math.abs(Math.sin(x * 0.05 + Math.sin(a * 2) * 0.4)); d += (1 - fold) ** 4 * 2; igPut(d * 0.8, a > 1.42 ? 'belly' : 'scale', a > 1.42 ? -0.1 + (((x / 9) % 1 + 1) % 1 < 0.2 ? -0.2 : 0) : igScales(x / 6.4, a * 5.2) + (dmNoise(x * 0.12, a * 5) > 0.76 ? 0.14 : 0)); } else igPut(d * 0.8, 'scale');
      // Dornensegel auf dem Grat
      if (Math.abs(z) < 5 + igD) for (let i = -4; i <= 4; i++) {
        const bx = i * 21, h0 = H(bx) - 5, l = 24 - Math.abs(i) * 3, tip = [bx - 9, h0 + l, 0], n = [bx + 21, H(bx + 21) - 5, 0];
        if (Math.abs(x - bx) > 30 + igD) continue;
        igPut(igCap(x, y, z, [bx, h0, 0, 3.4], [...tip, 0.5]) * 0.9, 'horn', -0.04);
        if (i < 4) { igPut(igSheet(x, y, z, [bx, h0, 0], tip, [bx + 11, h0 + l * 0.42, 0], 0.7) * 0.9, 'skin', 0); igPut(igSheet(x, y, z, [bx, h0, 0], [bx + 11, h0 + l * 0.42, 0], n, 0.7) * 0.9, 'skin', -0.06); }
      }
      // die Versenkten: Gesichter und Schädel drücken sich durch die Haut, Rippen und Arme stehen heraus
      for (let i = 0; i < HY_DEAD.length; i++) {
        const [dx, dy, dz, rot] = HY_DEAD[i];
        if (Math.abs(x - dx) > 22 + igD) continue;
        const c = Math.cos(rot), s = Math.sin(rot), X = (x - dx) * c - (y - dy) * s, Y = (x - dx) * s + (y - dy) * c, Z = z - dz, ax = Math.abs(X), bone = i % 2 === 0;
        let f = igJoin(igBall(X, Y - 2, Z, 7.4, 8, 7), igBall(X, Y + 5, Z - 1.6, 4.8, 5.4, 5), 3);
        f = igCarve(f, igBall(ax - 3, Y - 1.4, Z - 6.4, 2.3, 2.5, 3.4), 0.8); f = igCarve(f, igBall(X, Y + 6.4, Z - 6, 2.2, 3.4, 3.4), 0.8); f = igCarve(f, igBall(X, Y + 1.8, Z - 7.4, 0.9, 1.5, 2), 0.4);
        igPut(f * 0.84, bone ? 'horn' : 'flesh', bone ? -0.06 : 0.3);
      }
      for (const [ax, ay, az, dir] of [[-52, 17, 33, -1], [62, 14, 33, 1], [-94, 8, 24, -1]]) {      // greifende Arme
        if (Math.abs(x - ax) > 26 + igD) continue;
        const hx = ax + dir * 9, hy = ay + 15, hz = az + 7;
        igPut(igChain(x, y, z, [[ax, ay - 4, az - 4, 2.6], [ax + dir * 7, ay + 5, az + 6, 2], [hx, hy, hz, 1.6]]) * 0.9, 'horn', 0);
        for (let q = -1; q <= 2; q++) igPut(igChain(x, y, z, [[hx, hy, hz, 1.4], [hx + dir * (q * 2.4), hy + 5, hz, 1], [hx + dir * (q * 3 + 2), hy + 7 - Math.abs(q), hz + 2, 0.4]]) * 0.9, 'horn', 0.05);
      }
      for (let i = 0; i < 5; i++) { const x0 = 14 + i * 7; if (Math.abs(x - x0) < 12 + igD) igPut(igChain(x, y, z, [[x0, 33 - i * 1.6, 20, 1.6], [x0 + 3, 30 - i * 1.6, 32, 1.5], [x0 + 4, 18 - i, 40, 0.5]]) * 0.9, 'horn', -0.05); }
      // Algen hängen vom Grat
      for (let i = 0; i < 9; i++) { const x0 = -96 + i * 24 + (i % 3) * 4; if (Math.abs(x - x0) > 6 + igD) continue; const h0 = H(x0) * 0.8; igPut((igChain(x, y, z, [[x0, h0, 24, 2.4], [x0 + 2, h0 * 0.55, 37, 2], [x0 - 1, h0 * 0.1, 42, 0.8]]) + Math.sin(y * 1.1) * 0.4) * 0.8, 'weed', Math.sin(y * 1.3 + i) * 0.2); }
      return igD;
    };
    igRender(G, { scene, near: 56, far: -46, ground: true, dark: 0.5 });
  }
  FRAMES.hydrabody = { rest: (G) => hydraHump(G), rest1: (G) => hydraHump(G, { breath: 1 }) };

  /* =========================================================
     Malakar, der Sternenfresser (v0.10.26) – als räumliche Form berechnet wie Hrimgar (igRender). Fußpunkt = Saum der Kutte (er
     schwebt), schaut nach rechts; x nach vorn, y nach oben, z zum Betrachter. Ein ausgezehrter Hexenmeister in zerschlissener Kutte
     mit Goldborte: Die Brust ist aufgebrochen, zwischen den gespreizten Rippen brennt ein verschluckter Stern, dessen Licht durch
     Risse in Hals und Gesicht dringt. Unter der Kutte ist kein Leib mehr, nur Nachthimmel. Hinter der Kapuze steht ein Strahlenkranz
     aus Messing; der Stab hält einen Kristallsplitter zwischen zwei Krallen. Phase 2: Variante wrath. Kleinteile: malakarorb.
     ========================================================= */
  PAL.malakar = {
    k: '#04030a',
    0: '#0b0918', 1: '#18122e', 2: '#291e4a', 3: '#403068', 4: '#5e4a8c', 5: '#8872b4', 6: '#b8a4dc',      // Kutte
    a: '#10060f', b: '#2a0f26', c: '#4c1f3e', d: '#78385a',                                                 // Futter
    m: '#1c1622', n: '#3e3340', p: '#6c5c64', q: '#9c8b8a', M: '#ccbeb2', N: '#f2e9da',                     // Haut, Knochen
    A: '#3e3a58', B: '#7c789c', C: '#bcb8d4', D: '#f0eefa',                                                 // Bart
    s: '#38220f', t: '#79531f', u: '#ba8a3a', v: '#f2d284',                                                 // Messing
    S: '#140d14', T: '#2e2028', U: '#523c40', V: '#84665c',                                                 // Stab
    G: '#170a36', H: '#361a70', I: '#5c36b0', J: '#8c62e4', K: '#c0a0ff', L: '#eee2ff', W: '#ffffff',      // Kristall
    z: '#07060f', E: '#130f2a', F: '#241a4c',                                                               // Nachthimmel in der Kutte
    O: '#6a48c4', P: '#a88cf4', Q: '#e2d4ff', y: '#d4b8ff', Y: '#ffffff',                                   // Sternenlicht, Augen
  };
  VARIANTS.malakar = { wrath: { 0: '#140610', 1: '#280e22', 2: '#421834', 3: '#62264a', 4: '#8a3c64', 5: '#b46488', 6: '#dc9cb4', a: '#0c0614', b: '#1c1030', c: '#322050', d: '#523a7c',
    G: '#2e0830', H: '#641464', I: '#a02c9c', J: '#dc58cc', K: '#ff9cec', L: '#ffe0fa', E: '#1c0a26', F: '#381442', O: '#a838b0', P: '#f07ae0', Q: '#ffd4f6', y: '#ffa8f0' } };
  Object.assign(GRID, { malakar: [260, 220, 130, 196] });
  Object.assign(IG_RAMP, { mrobe: '0123456', mfutter: 'abcd', mhaut: 'mnpqMN', mbart: 'ABCD', mstab: 'STUV' });
  Object.assign(IG_TON, { mrobe: [1.02, 0.03, 1, 0.4, 0.12], mfutter: [0.9, 0.02, 1, 0, 0], mhaut: [1.12, 0.06, 1, 0, 0.15], mbart: [1.1, 0.14, 1, 0, 0.1], mstab: [1.15, 0.08, 1, 0, 0.15] });
  const MK_INNEN = { 6: '3', 5: '2', 4: '1', 3: '1', 2: '0', 1: '0', d: 'b', c: 'a', b: 'a', N: 'p', M: 'p', q: 'n', p: 'n', n: 'm', D: 'B', C: 'A', B: 'A', v: 't', u: 's', t: 's', V: 'T', U: 'S', T: 'S', W: 'J', L: 'J', K: 'I', J: 'I', I: 'H', H: 'G' };
  // vierzackiger Stern wie die Pupille des Auges am Himmel: zwei schlanke Nadeln und ein Kern
  const mkStern = (u, v, w, r) => igJoin(igJoin(igBall(u, v, w, r * 0.2, r * 1.6, r * 0.24), igBall(u, v, w, r * 1.15, r * 0.2, r * 0.24), r * 0.3), igBall(u, v, w, r * 0.38, r * 0.38, r * 0.34), r * 0.4);

  // Haupt im eigenen Raum (x zum Gesicht, y nach oben, z zur Seite)
  function mkHaupt(x, y, z, open, dim) {
    const az = Math.abs(z), J = open * 2.4;
    let d = igBall(x + 0.6, y - 1.6, z, 8.6, 8.8, 7.6);
    d = igJoin(d, igBall(x - 3.6, y + 6.4 + J, z, 5, 4.4, 4.4), 3);                                      // schmaler Kiefer
    d = igJoin(d, igBall(x - 5, y + 1, az - 4.6, 2.6, 1.7, 2.2), 1.2);                                    // Jochbein
    d = igJoin(d, igCap(x, y, az, [8.2, 3, 0, 1.5], [5, 4.6, 5.8, 1.5]), 1);                             // Braue
    d = igCarve(d, igBall(x - 7.6, y - 0.6, az - 3.4, 2.8, 2.5, 2.4), 0.6);
    d = igCarve(d, igBall(x - 4.4, y + 4.6 + J * 0.4, az - 5.4, 4, 2.6, 2), 0.9);                         // hohle Wangen
    d = igCarve(d, igBall(x - 9, y + 5.2 + J * 0.5, z, 4.4, 0.7 + open * 2.2, 2.7), 0.4);
    igPut(d * 0.82, 'mhaut', 0);
    igPut(igBall(x - 6.4, y - 0.6, az - 3.3, 2.1, 2.1, 2.1) * 0.86, 'ink');
    if (!dim) igPut(igBall(x - 8, y - 0.6, az - 3.4, 1.7, 1.4, 1.6) * 0.86, dmLen(x - 9.4, y - 0.7, az - 3.6) < 1 ? 'glint' : 'eye');
    igPut(igJoin(igCap(x, y, z, [8, 2.4, 0, 1], [11.4, -1.8, 0, 1.2]), igCap(x, y, z, [11.4, -1.8, 0, 1.2], [9, -3, 0, 1.3]), 0.6) * 0.86, 'mhaut', 0.14);      // Hakennase
    igPut(igBall(x - 5.4, y + 5.2 + J * 0.5, z, 3.9, 0.5 + open * 2.1, 2.5) * 0.8, open > 0.25 && !dim ? 'rachen' : 'ink');
    // Kapuze: tief über der Stirn, hinten in eine Spitze gezogen
    const c0 = igJoin(igJoin(igBall(x + 2, y - 2.6, z, 12.4, 12.6, 11.8), igCap(x, y, z, [-3, 7, 0, 9], [-9, 17, 0, 3.4]), 5), igCap(x, y, z, [-4, -4, 0, 11], [-7, -13, 0, 13]), 5), rim = x - 2.4 + Math.max(0, -y - 2) * 0.5 - Math.max(0, y - 3) * 0.62;
    const falte = Math.sin(Math.atan2(y - 2, x + 3) * 7 + az * 0.35) * 0.4;
    igPut(Math.max(c0 - falte, -(c0 + 1.7), rim, -y - 13) * 0.74, c0 < -0.9 ? 'mfutter' : 'mrobe', rim > -1.7 ? 0.26 : falte * 0.16);
    // Stirnreif mit drei Sternsplittern
    const [cx, cy] = igTurn(0.26)(x + 1.6, y - 8.6), q = Math.hypot(cx, z * 1.06), sp = Math.atan2(z, cx), k = Math.round(sp / 0.62), hh = k === 0 ? 8 : Math.abs(k) === 1 ? 5.4 : 3.4;
    igPut(Math.max(Math.abs(q - 12.2) - 0.9, Math.abs(cy) - 1.3) * 0.76, 'jgold', Math.abs(cy) > 0.8 ? 0.16 : 0);
    if (Math.abs(k) < 4) igPut(Math.max(Math.abs(q - 12.4 - Math.max(0, cy) * 0.14) - 0.8, Math.abs(sp - k * 0.62) * 10.6 - 1.7 * Math.max(0, 1 - cy / hh), -cy, cy - hh) * 0.7, 'jgold', 0.12);
    igPut(igBall(cx - 13, cy + 0.2, z, 1.4, 2.5, 1.9) * 0.8, 'edel');
  }

  /** o (alles in Bildpunkten, y nach oben): { hip, sh, head [x, y], tip (Kopfneigung), open (Mund 0…1), handF, handB [x, y, z], bF, bB (Ellbogen),
          sAng (Stab, rad), grip (Griff längs des Stabs), wave (Phase des Stoffs), trail (Kutte weht nach hinten), rib (Rippen gespreizt 0…1), star (Licht 0…1), claw (Finger gespreizt), dim } */
  function malakar(G, o) {
    const hip = o.hip || [-2, 50], sh = o.sh || [5, 85], hd = o.head || [16, 101], wv = o.wave || 0, tr = o.trail ?? 9, rib = o.rib ?? 0.35, st = o.star ?? 0.8, op = o.open ?? 0.25;
    const yaw = 0.98, cf = Math.cos(yaw), sf = Math.sin(yaw), L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const local = (x, y, z) => { const dx = x - hip[0], dy = y - hip[1], b = dx * F[0] + dy * F[1]; return [dx * A[0] + dy * A[1], b * cf + z * sf, -b * sf + z * cf]; };
    const parts = [], add = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const box = (a0, a1, f0, f1, w) => [a0, a1].flatMap((a) => [f0, f1].flatMap((f) => [T(a, f, w), T(a, f, -w)]));

    // Rumpf: Brustkorb, Wespentaille, knochige Schultern; vorn aufgebrochen
    const leib = (a, f, l) => igJoin(igJoin(igBall(a - L + 10, f + 0.5, l, 14, 9.6, 12.4), igBall(a - 9, f + 0.6, l, 14, 5.4, 7.4), 5), igBall(a - L + 2, f + 1, Math.abs(l) - 10, 4.6, 4.6, 5), 3);
    const kluft = (a, f, l) => igBall(a - L + 13, f - 8.4, l, 11.6, 8.6, 5.4 + rib * 2.4), SC = [L - 13, 7.4, 0], SP = T(...SC);
    add(box(-4, L + 6, -11, 14, 16), 2, (x, y, z) => {
      const [a, f, l] = local(x, y, z), b = leib(a, f, l), rp = Math.sin((a - Math.abs(l) * 0.5) * 1.45);
      igPut(igCarve(b - (a > 12 && a < L - 2 ? rp * 0.5 : 0), kluft(a, f, l), 0.8) * 0.8, 'mhaut', a > 12 ? rp * 0.1 : -0.06);
      if (!o.dim) igPut(mkStern(l, a - SC[0], f - SC[1], 6 + st * 2) * 0.8, 'stern');
      for (let i = 0; i < 4; i++) {      // aufgebogene Rippen
        const a0 = L - 22 + i * 5.2, w = 5.6 + rib * 3.4 - Math.abs(i - 1.6) * 0.9, al = Math.abs(l), q = [[a0 - 1, 6, w + 3, 1.5], [a0, 10.6 + rib * 1.6, w + 1.6 + rib * 2, 1.3], [a0 + 1, 13 + rib * 3.6, w - 1.6 + rib * 3.6, 0.5]];
        igPut(igChain(a, f, al, q) * 0.86, 'rippe', 0.1);
      }
    });
    // Kutte am Leib: vorn klafft sie bis zum Gürtel
    add(box(-4, L + 5, -15, 15, 20), 2, (x, y, z) => {
      const [a, f, l] = local(x, y, z), ph = Math.atan2(l, f), b = leib(a, f, l), fa = Math.sin(ph * 9 + a * 0.12) * 0.5, w = 1.6 + Math.max(0, Math.min(1, (a - 3) / 13)) * (8.4 + rib * 3);
      const e = Math.max(b - 2.7 - fa, -(b - 1.1), f > 0 ? w - Math.abs(l) : -9, a - L - 3, -a - 2);
      const saum = f > 0 && Math.abs(l) - w < 1.7;
      igPut(e * 0.74, b < 1.7 ? 'mfutter' : saum ? 'jgold' : 'mrobe', saum ? -0.05 : fa * 0.24);
    });
    add(box(-3, 5, -11, 12, 12), 2, (x, y, z) => {      // Gürtel mit Astrolab
      const [a, f, l] = local(x, y, z), rr = Math.hypot(f * 1.14, l);
      igPut(Math.max(Math.abs(rr - 9.7) - 1, Math.abs(a - 0.6) - 1.9) * 0.76, 'mstab', Math.abs(a - 0.6) > 1.2 ? 0.2 : 0);
    });
    const AP = T(-5, 10.6, 1); AP[2] += 1.4;
    add([AP], 7, (x, y, z) => { const u = x - AP[0], v = y - AP[1], w = z - AP[2], r = Math.hypot(u, v); igPut(Math.min(Math.hypot(r - 4.4, w) - 1, Math.max(Math.abs(u + v * 0.5) - 0.5, r - 4, Math.abs(w) - 0.7), Math.max(Math.abs(v - u * 0.5) - 0.5, r - 4, Math.abs(w) - 0.7), r - 1.3 + Math.abs(w) * 0.4) * 0.76, 'jgold', 0.1); });

    // Rock der Kutte: zerfetzter Kegel, vorn offen; darin nichts als Nachthimmel
    const H = hip[1], rock = (x, y, z) => { const d = Math.max(0, H - y), k = d / 50, px = x - hip[0] + tr * k ** 1.7 - Math.sin(wv - k * 2.6) * 1.8 * k, f = px * cf + z * sf, l = -px * sf + z * cf; return [d, k, f, l, Math.atan2(l, f)]; };
    const radius = (k, ph) => 9.4 + k * 9.5 + k * k * 4 + (Math.sin(ph * 7 + wv) * 1.5 + Math.sin(ph * 12 - wv * 2 + 1) * 0.8) * (0.25 + k);
    const fetzen = (ph, w = 0) => { const s = Math.sin(ph) * 9, c = Math.cos(ph) * 9, u = (ph / Math.PI + 1) * 7 + w, i = Math.floor(u), t = 1 - Math.abs(u - i - 0.5) * 2; return H - 21 + dmNoise(s * 0.5 + 30, c * 0.5 + 7) * 7 + t * (8 + dmHash(i % 14, 5) * 12); };
    const zipfel = Math.min(-1, hip[1] - H);
    add([[hip[0] - 34 - tr, 0, 30], [hip[0] + 34, H + 4, -30]], 1, (x, y, z) => {
      if (y < zipfel - 2) { igPut(2, 'mrobe'); return; }
      const [d, k, f, l, ph] = rock(x, y, z), r = Math.hypot(f * 1.1, l), R = radius(k, ph), end = fetzen(ph), w = 0.16 + k * 0.62;
      const e = Math.max(Math.abs(r - R) - 0.9, y - H - 2, d - end, (w - Math.abs(ph)) * Math.max(3, r)), innen = r < R - 0.3;
      const saum = !innen && (Math.abs(ph) - w) * r < 1.9, fa = Math.sin(ph * 7 + wv + 0.7);
      igPut(e * 0.56, innen ? 'mfutter' : saum ? 'jgold' : 'mrobe', saum ? -0.06 : fa * 0.12 + (end - d < 2.4 ? -0.14 : 0));
      // Nachthimmel: füllt die Kutte und tropft in Fäden unter dem Saum hervor
      const e2 = H - 13 + dmNoise(Math.sin(ph) * 3 + 60, Math.cos(ph) * 3 + wv * 0.4) * 14 - Math.abs(Math.sin(ph * 4)) * 5;
      igPut(Math.max(r - R * 0.8, y - H, d - e2) * 0.6, 'nacht');
    });

    // Schultermantel mit hochgezogenen Spitzen, gefiedert
    for (const s of [1, -1]) {
      const p0 = T(L - 2, -1, s * 7), p1 = T(L + 2.5, -2, s * 18), p2 = T(L + 11, -4, s * 27);
      add([p0, p1, p2, T(L - 13, 0, s * 20)], 9, (x, y, z) => {
        const [a, f, l0] = local(x, y, z), l = l0 * s, c = igJoin(igCap(x, y, z, vhAt(p0, 7), vhAt(p1, 6)), igCap(x, y, z, vhAt(p1, 6), vhAt(p2, 0.6)), 3), fe = Math.sin(Math.atan2(a - L + 3, f) * 6 + l * 0.3) * 0.5;
        igPut((c - fe) * 0.78, l > 25.5 ? 'jgold' : 'mrobe', l > 25.5 ? 0.05 : fe * 0.24 + 0.05);
        // Behang aus drei Lagen Federn
        const u = L + 1 - a, rr = Math.hypot(f * 1.1, l - 13), ph = Math.atan2(l - 13, f), lag = Math.min(2, Math.floor(u / 5)), t = 1 - Math.abs(((ph * 2.6 + lag * 0.5) % 1 + 1) % 1 - 0.5) * 2;
        igPut(Math.max(rr - 8 - u * 0.2 - (u - lag * 5) * 0.16, -(rr - 5), u - 11 - t * 6, -u) * 0.62, 'mrobe', (u % 5 > 4 ? -0.2 : 0) + (t < 0.2 ? -0.16 : 0.04));
      });
    }
    // Stehkragen hinter dem Haupt
    const kr = T(L - 1, -1, 0);
    add([...box(L - 2, L + 19, -20, 8, 18)], 1, (x, y, z) => {
      const [a, f, l] = local(x, y, z), q = a - L + 1, ph = Math.abs(Math.atan2(l, f + 2)), R = 9 + q * 0.42, r = Math.hypot(f + 2, l), t = 1 - Math.abs(((ph * 2.1 + 0.35) % 1) - 0.5) * 2, top = 9 + t * 7 - Math.max(0, 1.7 - ph) * 9;
      igPut(Math.max(Math.abs(r - R) - 0.9, -q, q - top, (1.05 - ph) * r) * 0.62, q > top - 1.6 ? 'jgold' : r < R ? 'mfutter' : 'mrobe', 0.04 + Math.cos(ph * 13) * 0.1);
    });
    // Stoffbahnen wehen im Rücken
    [[-8, -7, -34, 10, 6.4, 0], [-9, 3, -28, 4, 5.4, 1.7], [-6, -14, -42, 22, 5, 3.1]].forEach(([x0, zc, x1, y1, hw, pf], i) => {
      const X0 = sh[0] + x0, Y0 = sh[1] - 4, X1 = hip[0] + x1 * (0.62 + Math.min(tr, 13) * 0.042), c = Math.cos(0.5), s = Math.sin(0.5);
      add([[X0 + 8, Y0, zc + 8], [X1 - 8, y1, zc - 8], [X0 + 8, y1, zc + 8]], 3, (x, y, z) => {
        const u = Math.max(0, Math.min(1, (Y0 - y) / (Y0 - y1))), xc = X0 + (X1 - X0) * u ** 1.25 + Math.sin(u * 5.4 - wv + pf) * 3.2 * u, a = (x - xc) * c + (z - zc) * s, n = -(x - xc) * s + (z - zc) * c, w = hw * (1 - u * 0.45) - dmNoise(y * 0.5, i * 9) * 1.6;
        const e = y1 + Math.abs(((a * 0.3 + 5) % 1) - 0.5) * 14 + dmNoise(a * 0.7 + 9, i) * 5;
        igPut(Math.max(Math.abs(a) - w, Math.abs(n - Math.sin(a * 0.9 + u * 3) * 1) - 0.9, y - Y0, e - y) * 0.56, 'mrobe', -0.08 + Math.sin(a * 0.9 + u * 3) * 0.12);
      });
    });

    // Arme: dürr, in weiten Ärmeln, die zerfetzt vom Unterarm hängen
    const arm = (S, Hd, bend, tn, seed) => {
      const e = dmV(Hd, S, -1), d = dmLen(...e) || 1, n = dmNorm(e), hh = Math.min(17, Math.sqrt(Math.max(6, 25 * 25 - d * d / 4))), sd = dmNorm(dmCross(n, [0, 0, 1])), E = [0, 1, 2].map((i) => S[i] + e[i] * 0.48 + sd[i] * hh * bend);
      const u2 = dmNorm(dmV(Hd, E, -1)), l2 = dmLen(...dmV(Hd, E, -1)), W = vhMix(E, Hd, 0.72), tief = 19 * Math.min(1, Math.hypot(W[0] - E[0], W[2] - E[2]) / 12);
      add([S, E, Hd, [W[0], W[1] - tief, W[2]], [E[0], E[1] - tief, E[2]]], 9, (x, y, z) => {
        igPut(igJoin(igCap(x, y, z, vhAt(E, 2.5), vhAt(Hd, 1.9)), vhBall(x, y, z, vhMix(E, Hd, 0.3), 2.9), 2) * 0.86, 'mhaut', tn);
        const f1 = Math.sin((x - y) * 0.7 + seed) * 0.4, a1 = igCap(x, y, z, vhAt(S, 6.4), vhAt(E, 5));
        igPut((a1 - f1) * 0.8, 'mrobe', tn + f1 * 0.26);
        const p = dmV([x, y, z], E, -1), u = dmDot(p, u2), rr = dmLen(p[0] - u2[0] * u, p[1] - u2[1] * u, p[2] - u2[2] * u), R = 4.8 + Math.max(0, u / l2) * 3.4, end = l2 * 0.72;
        igPut(Math.max(Math.abs(rr - R - f1) - 0.9, -u - 2, u - end) * 0.7, end - u < 1.8 ? 'jgold' : rr < R ? 'mfutter' : 'mrobe', tn + f1 * 0.26);
        // Behang: hängt lotrecht vom Unterarm
        const g = Math.max(0, Math.min(1, u / end)), ax = [E[0] + u2[0] * u, E[1] + u2[1] * u, E[2] + u2[2] * u], q = Math.max(0, Math.min(1, ((x - E[0]) * (W[0] - E[0]) + (z - E[2]) * (W[2] - E[2])) / ((W[0] - E[0]) ** 2 + (W[2] - E[2]) ** 2 + 0.01))), y0 = E[1] + (W[1] - E[1]) * q, xh = E[0] + (W[0] - E[0]) * q, zh = E[2] + (W[2] - E[2]) * q;
        const len = (6 + q * tief * 0.7) * (0.72 + dmNoise(q * 6 + seed, 3) * 0.5) + Math.abs(((q * 3.4 + seed) % 1) - 0.5) * 7;
        igPut(Math.max(Math.hypot(x - xh, z - zh - Math.sin(y * 0.3 + wv + seed) * 0.9) - 1.1 - (y0 - y) * 0.02, y - y0, y0 - 3 - len - y) * 0.56, 'mrobe', tn - 0.08 + Math.sin(q * 16 + seed) * 0.12);
      });
      return { E, u2 };
    };
    // Hand: lange, knochige Finger; grip = um den Stab, sonst gespreizte Klaue
    const hand = (P, u, tn, grip, claw) => {
      const nn = [-u[1], u[0], 0], at = (a, b, w) => [P[0] + u[0] * a + nn[0] * b, P[1] + u[1] * a + nn[1] * b, P[2] + w], f = [];
      for (let i = 0; i < 4; i++) { const b = (i - 1.5) * (grip ? 2.2 : 1.7 + claw * 0.9), g = (i - 1.5) * claw; f.push(grip ? [at(-1, b, 3), at(2.6, b, 3.4), at(3.4, b, 0.4)] : [at(1.6, b, 0), at(5.6, b + g * 1.5, 1.2), at(9.4 - Math.abs(i - 1.5) * 0.8, b + g * 2.2 - (1 - claw) * 2, 0.4)]); }
      f.push(grip ? [at(-2, -3, 2), at(1, -4.6, 3.6), at(3, -3, 4)] : [at(-0.6, 2.4, 1.6), at(2.4, 5 + claw * 1.4, 2.6), at(5.6, 6.4 + claw * 2, 2)]);
      add([P, ...f.flat()], 3, (x, y, z) => {
        igPut(vhBall(x, y, z, P, 2.7) * 0.86, 'mhaut', tn);
        for (const q of f) { igPut(igCap(x, y, z, vhAt(q[0], 1.15), vhAt(q[1], 1.1)) * 0.88, 'mhaut', tn + 0.1); igPut(igCap(x, y, z, vhAt(q[1], 1.1), vhAt(q[2], 0.55)) * 0.88, 'mhaut', tn + 0.02); }
      });
    };
    const SB = T(L - 3, -1, 14), SF = T(L - 3, -1, -14), HB = o.handB || [-26, 52, 12], HF = o.handF || [33, 62, 4], AB = arm(SB, HB, o.bB ?? 1, 0.04, 3), AF = arm(SF, HF, o.bF ?? -1, -0.04, 8);
    hand(HB, o.fB || [AB.u2[0], AB.u2[1], 0], -0.08, false, o.claw ?? 0.5);

    if (o.tot) {      // zusammengesunken: ein Haufen leerer Stoff, durch den Schlitz schaut der Nachthimmel
      parts.length = 0;
      add([[-46, 0, 26], [40, 24, -24]], 2, (x, y, z) => {
        const fa = Math.sin(x * 0.42 + Math.sin(z * 0.2) * 1.4 + y * 0.25) * 1 + (dmNoise(x * 0.16 + 5, z * 0.2 + y * 0.1) - 0.5) * 3.4;
        const e = igJoin(igJoin(igBall(x + 6, y, z, 38, 9.4, 21), igBall(x - 12, y - 3, z + 3, 17, 14, 13), 7), igBall(x + 20, y - 2, z + 4, 12, 9, 12), 6) - fa, sl = igBall(x + 9 - y * 0.6, y - 5, z - 15, 14, 3.4, 9);
        igPut(Math.max(e, -sl) * 0.66, sl < 1.5 ? 'jgold' : y < 1.8 && Math.sin(x * 1.3 + z) > -0.2 ? 'jgold' : 'mrobe', sl < 1.5 ? -0.08 : fa * 0.07);
        igPut((e + 2.4) * 0.66, 'nacht');
      });
      hand([-31, 3.4, 21], [-0.96, 0.1, 0], -0.04, false, 0.7);
    }

    // Stab aus einem Stück: knorriges Holz, Messingringe, zwei Krallen um den Kristallsplitter
    const sA = o.sAng ?? 1.5, sd = [Math.cos(sA), Math.sin(sA), 0], sn = [-sd[1], sd[0], 0], gr = o.grip ?? 0, ST = o.stabAt || dmV(HF, [0, 0, 1], 1.4), at = (u, v = 0, w = 0) => [ST[0] + sd[0] * (u - gr) + sn[0] * v, ST[1] + sd[1] * (u - gr) + sn[1] * v, ST[2] + w], U0 = -46, U1 = 40;
    const stab = (x, y, z) => { const dx = x - ST[0], dy = y - ST[1]; return [dx * sd[0] + dy * sd[1] + gr, dx * sn[0] + dy * sn[1], z - ST[2]]; };
    add([at(U0), at(U1)], 4, (x, y, z) => {
      const [u, v, w] = stab(x, y, z), kn = Math.sin(u * 0.33) * 0.5, r = 1.5 + Math.abs(Math.sin(u * 0.21 + 1)) * 0.5 + (u > U1 - 6 ? 0.7 : 0);
      igPut(Math.max(Math.hypot(v - kn, w) - r, Math.abs(u - (U0 + U1) / 2) - (U1 - U0) / 2) * 0.8, 'mstab', Math.sin(u * 0.9 + v) * 0.08);
      for (const q of [U0 + 1, U0 + 5, -9, 12, U1 - 7, U1 - 2]) igPut(Math.max(Math.hypot(v - Math.sin(q * 0.33) * 0.5, w) - 2.7, Math.abs(u - q) - 0.9) * 0.76, 'jgold', 0.08);
      igPut(igCap(u, v, w, [U0, 0, 0, 1.4], [U0 - 7, 0, 0, 0.3]) * 0.84, 'jgold', 0);
    });
    for (const s of [1, -1]) { const c = dgCurve3([[U1 - 2, 0], [U1 + 3, s * 7.4], [U1 + 12, s * 8.4], [U1 + 21, s * 3.4]].map(([u, v]) => (o.tot ? at(u, 0, v) : at(u, v))), 8).map((p, i) => vhAt(p, 2 - i * 0.2)); add(c, 2, (x, y, z) => igPut(igChain(x, y, z, c) * 0.84, 'jgold', 0.06)); }
    const KP = at(U1 + 12); hgKristall(add, KP, at(U1 + 26), 4.4, 5); hgKristall(add, KP, at(U1 + 3), 4.2, 9);
    if (!o.tot) hand(HF, [sn[0] * -1, sn[1] * -1, 0], 0.06, true, 0);

    // Haupt, Hals, Strahlenkranz
    const HS = 1.12, hr = 1.02, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), HZ = 5;
    const Hp = (x, y, z) => { const [a, b] = Pf(x * HS, y * HS); return [hd[0] + a * ch - z * HS * shh, hd[1] + b, HZ + a * shh + z * HS * ch]; };
    const n0 = T(L - 2, 2, 0), n1 = Hp(-1, -6, 0);
    add([n0, n1], 6, (x, y, z) => { const c = igCap(x, y, z, vhAt(n0, 5), vhAt(n1, 3.8)); igPut((c - Math.sin(Math.atan2(z - n0[2], x - n0[0]) * 6) * 0.5) * 0.84, 'mhaut', -0.12); });
    add([Hp(-21, -15, 15), Hp(16, 23, -15), Hp(-21, 23, 15), Hp(-21, -15, -15), Hp(16, -15, 15), Hp(16, 23, 15)], 2, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch, d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; mkHaupt(x / HS, y / HS, z / HS, op, o.dim); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    // Bart: kurzer Kinnzopf und zwei lange, geteilte Strähnen, die am Stern vorbeiwehen
    [[8, 0, 13, 0, 1.9], [6.4, 2.6, 16, 1, 1.6], [6.4, -2.6, 15, -1, 1.5], [7.4, 3.8, 33, 4.4, 1.7], [7.4, -3.8, 30, -4, 1.6], [5.6, 4.6, 25, 6, 1.3]].forEach(([bx, bz, l, aus, r], i) => {
      const p = Hp(bx, -8.6 - op * 2, bz), g = o.dim ? 0.3 : 1, w = (q) => Math.sin(wv + i - q * 3) * 1.6 * q, vor = (o.bart ?? 2) + (i > 2 ? 3 : 0);
      const c = dgCurve3([[p[0], p[1] + 1, p[2]], [p[0] + 1.5 + vor * 0.5, p[1] - l * 0.3 * g, p[2] + aus * 0.7 + 1], [p[0] + vor + w(0.6), p[1] - l * 0.7 * g, p[2] + aus + 1.6], [p[0] + vor * 0.3 + w(1), Math.max(2, p[1] - l * g), p[2] + aus]], 8).map((v, k) => vhAt(v, r - k * r * 0.1));
      add(c, 2, (x, y, z) => igPut((igChain(x, y, z, c) - Math.sin(y * 1.3 + i * 2) * 0.2) * 0.8, 'mbart', (dmNoise(x * 1.2 + i * 5, y * 0.2) - 0.5) * 0.5));
    });
    const HC = o.kranz || [hd[0] - 7, hd[1] + 3, -13], hw = o.kranzYaw ?? 0.42, hc = Math.cos(hw), hs = Math.sin(hw), dreh = o.dreh || 0;
    if (HC) add([dmV(HC, [30, 30, 14]), dmV(HC, [-30, -30, -14])], 0, (x, y, z) => {
      const dx = x - HC[0], v = y - HC[1], dz = z - HC[2], u = dx * hc + dz * hs, w = -dx * hs + dz * hc, r = Math.hypot(u, v), an = Math.atan2(v, u) - dreh, i = Math.round(an / (Math.PI / 8)), q = Math.abs(an - i * Math.PI / 8) * r, lang = i & 1 ? 23.6 : 28;
      igPut((Math.hypot(r - 19, w) - 1.25) * 0.86, 'jgold', 0.02); igPut((Math.hypot(r - 15.4, w) - 0.7) * 0.86, 'jgold', -0.12);
      if (i & 1) igPut(Math.max(Math.hypot(q, w) - 0.7, r - lang, 15 - r) * 0.8, 'jgold', 0);
      else igPut(Math.max(Math.hypot(q * 0.9, w * 1.3) - 2.2 * Math.max(0, (lang - r) / 9), 18.6 - r, r - lang) * 0.72, 'jgold', 0.12);
      if (i & 1) igPut((Math.hypot(Math.hypot(q, w), r - lang) - 1.4) * 0.84, 'jgold', 0.14);
    });

    const n = parts.length, HX = new Float64Array(n * 6);
    parts.forEach(([lo, hi], i) => { for (let q = 0; q < 3; q++) { HX[i * 6 + q] = lo[q]; HX[i * 6 + 3 + q] = hi[q]; } });
    const scene = (x, y, z) => {
      igD = 1e3; igM = 'mrobe'; igT = 0;
      for (let i = 0, B = 0; i < n; i++, B += 6) {
        const a = x < HX[B] ? HX[B] - x : x > HX[B + 3] ? x - HX[B + 3] : 0, b = y < HX[B + 1] ? HX[B + 1] - y : y > HX[B + 4] ? y - HX[B + 4] : 0, c = z < HX[B + 2] ? HX[B + 2] - z : z > HX[B + 5] ? z - HX[B + 5] : 0, h = a * a + b * b + c * c, v = igD > 0 ? igD : 0;
        if (h > v * v) continue; if (h > 9) igPut(Math.sqrt(h), 'mrobe'); else parts[i][2](x, y, z);
      }
      return igD;
    };
    if (o.punkte) { o.punkte({ stern: SP, auge: Hp(9, -0.6, 0), kristall: KP, hand: HB, orb: o.orb || HB }); return; }
    const MU = Hp(8, -5.4, 0), licht = (x, y, z, nr, Q, reach) => { const e = dmV(Q, [x, y, z], -1), d = dmLen(...e); return d > reach ? 0 : Math.max(0, dmDot(nr, e) / d) * (1 - d / reach); };
    const paint = (x, y, z, nr, m, k) => {
      const b = azBay(x, y);
      if (m === 'stern') { const d = dmLen(x - SP[0], y - SP[1], z - SP[2]); return d < 7 + b * 3 ? 'Y' : 'Q'; }
      if (m === 'rachen') return b > -0.1 ? 'Q' : 'P';
      if (m === 'edel' && !o.dim) return k > 0.7 ? 'W' : k > 0.35 ? 'K' : 'I';
      if (m === 'nacht') { const h = dmHash(Math.round(x), Math.round(y)); if (h > 0.984) return 'Y'; if (h > 0.965) return 'P'; const q = 1 - Math.abs(nr[2]) + b * 0.5 + (dmNoise(x * 0.13 + 7, y * 0.13 + 3) - 0.5) * 0.9; return q > 0.72 ? 'F' : q > 0.38 ? 'E' : 'z'; }
      if (m === 'eis') return o.dim ? 'GH'[k > 0.5 ? 1 : 0] : k > 0.94 ? 'W' : null;
      if (m === 'edel' && o.dim) return 'H';
      if (o.dim || m === 'eye' || m === 'glint') return null;
      const [a, f, l] = local(x, y, z);
      // das Sternenlicht: im Brustkorb gleißend, auf Rippen, Kinn und Ärmeln als Widerschein
      let g = licht(x, y, z, nr, SP, 27) * st * 0.95;
      if (m === 'mhaut' && kluft(a, f, l) < 0.9) {      // die Höhle um den Stern: dunkel, zum Stern hin aufglühend
        const q = (Math.abs(l) / 13) ** 0.7 + (Math.abs(a - SC[0]) / 17) ** 0.7 - (st - 0.8) * 0.4 + b * 0.22;
        return q < 0.5 ? 'P' : q < 0.72 ? 'O' : q < 0.92 ? 'H' : q < 1.1 ? 'F' : 'E';
      }
      if (op > 0.25) g = Math.max(g, licht(x, y, z, nr, MU, 9) * op);
      g += b * 0.2;
      if (m === 'rippe') return g > 0.5 || k > 0.52 ? 'N' : k > 0.3 || g > 0.3 ? 'M' : k > 0.16 ? 'q' : 'p';
      if (m === 'ink') return null;
      if (g > 0.74) return 'Q'; if (g > 0.52) return 'P'; if (g > 0.38 && k < 0.5) return 'O';
      if (m === 'mhaut') {      // Risse, durch die das Licht dringt
        const v = Math.abs(dmNoise(x * 0.24 + 11, y * 0.2 + z * 0.14 + 3) - 0.5); if (v < 0.022 && y > hip[1] + 10) return st > 0.4 ? 'Q' : 'P'; if (v < 0.05 && y > hip[1] + 10) return 'n';
      }
      if (m === 'mrobe' && y < H && y > 3) {      // gestickte Sterne über dem Saum
        const [d, , , , ph] = rock(x, y, z), u = ph * 7, v = d / 6.5, i = Math.floor(u), j = Math.floor(v), du = (u - i - 0.5) * 3.2, dv = (v - j - 0.5) * 6.5;
        if (Math.abs(ph) < 1.3 && d > 16 && d < 40 && dmHash(i, j) > 0.78 && Math.min(Math.abs(du), Math.abs(dv)) < 0.55 && Math.abs(du) + Math.abs(dv) < 1.5 && nr[2] > 0.45) return k > 0.34 ? 'u' : 't';
      }
      return null;
    };
    igRender(G, { scene, near: 44, far: -44, tilt: o.tot ? 0.14 : 0.05, ground: o.tot, gap: 3.4, paint, inner: MK_INNEN });
  }
  const MK_POSE = {
    cast: { hip: [-6, 50], sh: [0, 86], head: [12, 101], tip: -0.08, open: 0.6, handF: [34, 67, 8], sAng: 0.3, grip: 20, handB: [-30, 98, 14], bB: -1, fB: [-0.2, 0.98, 0], claw: 1, rib: 0.6, star: 1, trail: 13, wave: 1 },
    rally: { hip: [-4, 49], sh: [12, 82], head: [26, 94], tip: -0.2, open: 0.7, handF: [25, 50, 14], sAng: -1.2, grip: 17, handB: [-26, 62, 14], claw: 0.8, rib: 0.5, star: 1, trail: 20, wave: 2.4 },
    star: { hip: [-3, 51], sh: [2, 88], head: [11, 105], tip: 0.3, open: 0.8, handF: [34, 114, 4], bF: 1, sAng: 1.36, grip: 4, handB: [-32, 108, 12], bB: -1, fB: [-0.3, 0.95, 0], claw: 1, rib: 0.7, star: 1, trail: 6, wave: 3.6 },
    dazed: { hip: [2, 47], sh: [-9, 80], head: [-5, 97], tip: 0.62, open: 1, handF: [30, 44, 8], sAng: 0.95, grip: 16, handB: [-38, 48, 14], claw: 0.9, rib: 1, star: 1.15, trail: -4, wave: 5, bart: 11 },
    dead: { tot: true, dim: true, hip: [-4, 3], sh: [18, 8], head: [32, 10], tip: 0.95, open: 0.8, star: 0, stabAt: [-6, 3.6, 28], sAng: Math.PI - 0.03, kranz: [-33, 13, -15], kranzYaw: 0.75, dreh: 0.2, trail: 0 },
  };
  FRAMES.malakar = {};
  for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2, s = Math.sin(w); FRAMES.malakar['float' + i] = (G, m) => malakar(G, { wave: w, star: 0.8 + s * 0.12, dreh: i * Math.PI / 16, sh: [5, 85 + (i === 1 ? 1 : 0)], head: [16, 101 + (i === 1 ? 1 : 0)], handF: [38, 62 + Math.round(s), 4], sAng: 1.4, handB: [-27 - Math.round(s), 52, 12], ...m }); }
  for (const n of ['cast', 'rally', 'star', 'dazed', 'dead']) FRAMES.malakar[n] = (G, m) => malakar(G, { ...MK_POSE[n], ...m });
  // Kleinteile: Arkankugeln (weiß, aufblitzend, violett)
  PAL.malakarorb = { k: '#05040a', q: '#120c22', O: '#e0c8ff', o: '#8a4ad8', P: '#ffffff', p: '#c8b0ff' };
  Object.assign(GRID, { malakarorb: [40, 40, 20, 26] });
  FRAMES.malakarorb = {
    white: (G) => { blob(G, 0, -13, 6, 6, ['P', 'p', 'o']); G.set(2, -16, 'P'); },
    flash: (G) => { blob(G, 0, -13, 7, 7, ['P', 'P', 'p']); for (const [dx, dy] of [[-10, -13], [10, -13], [0, -24], [0, -2]]) G.set(dx, dy, 'P'); },
    violet: (G) => { blob(G, 0, -13, 6, 6, ['O', 'o', 'q']); G.set(2, -16, 'p'); },
  };

  /* =========================================================
     Baal, der Blutgott (v0.10.28) – als räumliche Form berechnet wie Malakar (igRender). x nach vorn, y nach oben, z zum Betrachter.
     Ein gehörnter Stiergott in schwarzem Eisen und Gold, die Handfesseln noch an den Armen. Wo das Herz sein sollte, klafft hinter
     den Rippen ein leeres Loch – es hängt am Himmel in Ketten. Erst die wahre Gestalt trägt es selbst in der Brust; sackt sie
     zusammen, spreizen sich die Rippen, und das Herz liegt frei.
       baal           sitzend (sit, sitCast; Fußpunkt = Boden vor dem Thron) und Krieger (Boden, schaut nach rechts)
       baalthrone     Thron, heil und zerbrochen
       baalcolossus   Rumpf, Haupt und Flügel der wahren Gestalt (der Unterleib steckt im Boden)
       baalfist       ihr rechter Arm mit Faust, Ankerpunkt = Mitte der Faust: rest, r… erhoben, s… am Boden; die Zahl ist der Abstand
                      der Faust von der Mitte in Pixeln (m = minus). js/bossart.js nimmt das nächste Bild
       baalpauldron   Schulterstück, verdeckt den Ansatz des Arms
     ========================================================= */
  PAL.baal = {
    k: '#050205',
    0: '#15040a', 1: '#300812', 2: '#560e18', 3: '#80181c', 4: '#ac2a22', 5: '#d64c32', 6: '#f59066',      // Haut
    A: '#1e1212', B: '#4e3a30', C: '#93795a', D: '#d4bd90', N: '#fff0cc',                                   // Horn, Knochen, Hauer
    s: '#38160a', t: '#7c4414', u: '#c88a2a', v: '#ffe08a',                                                 // Gold
    z: '#0a0609', E: '#231a22', F: '#483a46', X: '#8a7884',                                                 // schwarzes Eisen
    a: '#12040a', b: '#280812', c: '#4a0e18', d: '#7a2020',                                                 // Flügelhaut, Fell
    G: '#0d090d', H: '#201820', I: '#3a2e38', J: '#5e4e58', K: '#8e7c80',                                   // Basalt
    S: '#16080a', T: '#3a1016', U: '#6a1a1c', V: '#9a3426',                                                 // Tuch
    m: '#3a0408', n: '#7a0a10', p: '#b81a1a', q: '#ee4a30', M: '#ff9e74',                                   // Herz
    o: '#8a1a08', x: '#e0480e', O: '#ff7a1e', Q: '#ffc04a', Y: '#fff4bc', y: '#ffd23a',                     // Glut, Augen
  };
  PAL.baalthrone = PAL.baal; PAL.baalcolossus = PAL.baal; PAL.baalfist = PAL.baal; PAL.baalpauldron = PAL.baal;
  Object.assign(GRID, { baal: [260, 220, 130, 214], baalthrone: [220, 224, 110, 218], baalcolossus: [440, 236, 220, 228], baalfist: [420, 300, 210, 160], baalpauldron: [116, 120, 58, 74] });
  Object.assign(IG_RAMP, { bhaut: '0123456', bhorn: 'ABCDN', bflug: 'abcd', bfell: 'abcd', basalt: 'GHIJK', btuch: 'STUV', bherz: 'mnpqM', rippe5: 'BCDN' });
  Object.assign(IG_TON, { bhaut: [1.06, 0.05, 0.4, 1, 0.2], bhorn: [1.05, 0.06, 1, 0, 0.35], bflug: [1.05, 0.05, 1, 0, 0], bfell: [0.95, 0.02, 1, 0, 0], basalt: [1.02, 0.03, 0.4, 0.9, 0.2], btuch: [1.05, 0.04, 1, 0, 0], bherz: [1.05, 0.12, 0.6, 0.6, 0.5], rippe5: [1.05, 0.1, 1, 0, 0.2] });
  const BA_INNEN = { 6: '3', 5: '2', 4: '1', 3: '1', 2: '0', 1: '0', N: 'C', D: 'B', C: 'A', B: 'A', v: 't', u: 's', t: 's', X: 'E', F: 'z', E: 'z', d: 'b', c: 'a', b: 'a', K: 'H', J: 'H', I: 'G', H: 'G', V: 'T', U: 'S', T: 'S', M: 'p', q: 'n', p: 'm', n: 'm' };
  // Teileliste mit Hüllquadern in zwei Stufen (wie Hrimgar): add(Punkte, Rand, Form) und die fertige Abstandsfunktion
  function baTeile() {
    const parts = [], add = (pts, m, f) => parts.push([[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - m), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + m), f]);
    const bau = () => {
      const n = parts.length, gn = Math.ceil(n / 4), HX = new Float64Array(n * 6), GX = new Float64Array(gn * 6);
      parts.forEach(([lo, hi], i) => { for (let q = 0; q < 3; q++) { HX[i * 6 + q] = lo[q]; HX[i * 6 + 3 + q] = hi[q]; } });
      for (let g = 0; g < gn; g++) for (let q = 0; q < 3; q++) { const m = parts.slice(g * 4, g * 4 + 4); GX[g * 6 + q] = Math.min(...m.map((p) => p[0][q])); GX[g * 6 + 3 + q] = Math.max(...m.map((p) => p[1][q])); }
      const gap2 = (B, i, x, y, z) => { const a = x < B[i] ? B[i] - x : x > B[i + 3] ? x - B[i + 3] : 0, b = y < B[i + 1] ? B[i + 1] - y : y > B[i + 4] ? y - B[i + 4] : 0, c = z < B[i + 2] ? B[i + 2] - z : z > B[i + 5] ? z - B[i + 5] : 0; return a * a + b * b + c * c; };
      return (x, y, z) => {
        igD = 1e3; igM = 'bhaut'; igT = 0;
        for (let g = 0; g < gn; g++) {
          const m = igD > 0 ? igD : 0; if (gap2(GX, g * 6, x, y, z) > m * m) continue;
          for (let i = g * 4, l = Math.min(n, i + 4); i < l; i++) { const h = gap2(HX, i * 6, x, y, z), v = igD > 0 ? igD : 0; if (h > v * v) continue; if (h > 9) igPut(Math.sqrt(h), 'bhaut'); else parts[i][2](x, y, z); }
        }
        return igD;
      };
    };
    return { add, bau };
  }
  // Schädel: kleiner Totenkopf mit Blick w (rad um die Hochachse), Halbmesser r
  function baSchaedel(add, P, r, w = 0, dunkel = -0.05) {
    const c = Math.cos(w), s = Math.sin(w);
    add([P], r * 1.9, (x, y, z) => {
      const X = x - P[0], Z = z - P[2], a = (X * c - Z * s) / r, h = (y - P[1]) / r, b = (X * s + Z * c) / r;
      const d = igJoin(igBall(a, h, b, 1, 0.96, 1), igBall(a, h + 0.86, b - 0.24, 0.62, 0.5, 0.64), 0.24) * r;
      igPut(d * 0.82, b > 0.3 && (Math.hypot(Math.abs(a) - 0.4, h + 0.06) < 0.27 || Math.hypot(a, h + 0.46) < 0.13 || (h < -0.8 && Math.abs(((a * 4 + 9) % 1) - 0.5) < 0.18)) ? 'ink' : 'bhorn', dunkel);
    });
  }
  // Kette aus Gliedern entlang der Punkte P, Gliedlänge 2·l; jedes zweite steht quer
  function baKette(add, P, l, r = 0.95, m = 'jeisen') {
    let rest = 0, i = 0;
    for (let k = 1; k < P.length; k++) {
      const e = dmV(P[k], P[k - 1], -1), L = dmLen(...e) || 1, t = dmNorm(e);
      let q = rest;
      for (; q < L; q += l * 1.45, i++) {
        const M = dmV(P[k - 1], t, q), quer = i & 1, n0 = dmNorm(dmCross(t, Math.abs(t[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])), n1 = dmCross(t, n0), a = quer ? dmNorm(dmV(n1, n0, 0.35)) : n0, b = dmCross(t, a);
        add([M], l * 1.4 + r, (x, y, z) => { const p = [x - M[0], y - M[1], z - M[2]], u = dmDot(p, t), v = dmDot(p, a), w = dmDot(p, b); igPut((Math.hypot(Math.hypot(Math.max(0, Math.abs(u) - l * 0.42), v) - l * 0.52, w) - r) * 0.82, m, quer ? -0.06 : 0.08); });
      }
      rest = q - L;
    }
  }
  /* Haupt im eigenen Raum (x zum Gesicht, y nach oben, z zur Seite). horn = 'hoch' (geschwungen wie eine Leier) oder 'breit' (wahre Gestalt) */
  const BA_HORN = {
    hoch: dgCurve3([[-1, 7, 6], [-3, 11.5, 15], [-3, 15, 23], [0, 23, 28.5], [4, 32, 25.5]], 9).map((p, i) => vhAt(p, 4.5 - i * 0.46)),
    breit: dgCurve3([[-1, 6, 6], [-3, 10, 17], [-2, 9.5, 28], [3, 12, 38], [9, 20.5, 43]], 10).map((p, i) => vhAt(p, 5 - i * 0.46)),
    widder: dgCurve3([[-3, 3, 7.6], [-8.6, -0.6, 11.6], [-5, -8.4, 13.6], [2.4, -9.4, 14], [6.4, -5, 14.8]], 8).map((p, i) => vhAt(p, 3.2 - i * 0.35)),
  };
  function baHaupt(x, y, z, open, dim, horn) {
    const az = Math.abs(z), J = open * 4.4;
    let d = igBall(x + 1, y - 2, z, 9.6, 9.4, 8.8);
    d = igJoin(d, igCap(x, y, z, [3, -2.4, 0, 6.4], [10.6, -4.6, 0, 4.7]), 2.6);                             // Stierschnauze
    d = igJoin(d, igCap(x, y, az, [1, -2, 6, 3.6], [7, -4.4, 4.2, 2.8]), 1.8);                               // Jochbein
    d = igJoin(d, igJoin(igBall(x - 2.4, y + 10 + J, z, 7.6, 4.2, 6.6), igBall(x - 8.6, y + 10.8 + J, z, 3.6, 3.2, 4), 2), 1.6);      // Unterkiefer
    d = igJoin(d, igCap(x, y, az, [11, 1, 0.6, 2.4], [5.6, 6.8, 8, 2.6]), 0.9);                              // zornige Brauen
    d = igCarve(d, igBall(x - 9.6, y - 0.4, az - 4.8, 3.6, 2.6, 2.8), 0.6);
    d = igCarve(d, igBall(x - 11, y + 8 + J * 0.5, z, 8.2, 0.9 + open * 3.2, 5.6), 0.5);
    d -= az < 3 && x > 6 && y > -3 ? Math.sin(y * 2.4 + x) * 0.22 : 0;                                       // Runzeln auf der Nase
    igPut(d * 0.82, 'bhaut', y > 6 ? -0.06 : 0);
    igPut(igBall(x - 8.4, y - 0.4, az - 4.7, 2.7, 2.4, 2.5) * 0.86, 'ink');
    if (!dim) { const ey = y - 0.2 - (az - 4.9) * 0.42; igPut(igBall(x - 10.2, ey, az - 4.9, 2, 1.25, 2.6) * 0.8, dmLen(x - 12, ey, az - 4.6) < 1.1 ? 'glint' : 'eye'); }
    igPut(igBall(x - 14.8, y + 3.6, az - 1.9, 1.2, 1.1, 1) * 0.86, 'ink');                                   // Nüstern
    igPut(igBall(x - 7.4, y + 8 + J * 0.5, z, 6.4, 0.7 + open * 3, 5) * 0.8, open > 0.4 && !dim ? 'rachen' : 'ink');
    // Zähne: oben Fänge, unten Hauer, die nach oben greifen
    for (const [tx, tz, l, r] of [[14, 1.1, 2.2, 0.75], [13.2, 3, 4.4, 1.05], [10.4, 4.6, 2.4, 0.8], [7.4, 5.2, 2, 0.75]]) igPut(igCap(x, y, az, [tx, -7.2, tz, r], [tx + 0.2, -7.2 - l, tz, 0.25]) * 0.88, 'bhorn', 0.12);
    igPut(igJoin(igCap(x, y, az, [10.6, -9.6 - J, 5, 1.7], [12.4, -7.4 - J, 6.6, 1.4]), igCap(x, y, az, [12.4, -7.4 - J, 6.6, 1.4], [12.6, -2.6 - J, 7.4, 0.3]), 0.7) * 0.86, 'bhorn', 0.16);
    for (const tz of [1.2, 3]) igPut(igCap(x, y, az, [12.2, -9.6 - J, tz, 0.8], [12.5, -7.6 - J, tz, 0.3]) * 0.88, 'bhorn', 0.05);
    igPut((Math.hypot(Math.hypot(z, y + 8.4) - 2.5, (x - 15) + (y + 8) * 0.12) - 0.72) * 0.8, 'jgold', 0.14);      // Nasenring
    // Kinndornen und Bartzopf mit Goldring
    for (const [bz, l] of [[2, 5], [5, 3.6]]) igPut(igCap(x, y, az, [8.4 - bz * 0.5, -13 - J, bz, 1.5], [9.6 - bz * 0.7, -13 - J - l, bz * 1.15, 0.3]) * 0.86, 'bhorn', -0.04);
    // Hörner: ringförmig gewulstet; das zweite Paar rollt sich an den Wangen ein
    igPut(igChain(x, y, az, BA_HORN[horn || 'hoch'], 6.3) * 0.84, 'bhorn', 0.02);
    igPut(igChain(x, y, az, BA_HORN.widder, 6.3) * 0.84, 'bhorn', -0.14);
    { const H = BA_HORN[horn || 'hoch'][3], q = dmLen(x - H[0], y - H[1], az - H[2]); if (q < 12) { const t = dmNorm(dmV(BA_HORN[horn || 'hoch'][4], BA_HORN[horn || 'hoch'][2], -1)), u = (x - H[0]) * t[0] + (y - H[1]) * t[1] + (az - H[2]) * t[2]; igPut(Math.max(Math.sqrt(Math.max(0, q * q - u * u)) - H[3] - 0.9, Math.abs(u) - 1.6) * 0.8, 'jgold', Math.abs(u) > 1 ? 0.16 : 0); } }
    // Krone: goldener Reif, tief in die Stirn genagelt, mit Zacken
    const [cx, cy] = igTurn(0.16)(x + 1.2, y - 8.2), q = Math.hypot(cx, z * 1.05), sp = Math.atan2(z, cx), k = Math.round(sp / 0.6), hh = k === 0 ? 11 : Math.abs(k) === 1 ? 8 : 6;
    igPut(Math.max(Math.abs(q - 9.7) - 1, Math.abs(cy) - 1.8) * 0.76, 'jgold', Math.abs(cy) > 1.1 ? 0.14 : -0.04);
    if (Math.abs(k) < 5) igPut(Math.max(Math.abs(q - 9.9 - Math.max(0, cy) * 0.1) - 0.9, Math.abs(sp - k * 0.6) * 9.6 - 2.2 * Math.max(0, 1 - cy / hh), -cy, cy - hh) * 0.68, 'jgold', 0.1);
    igPut(igBall(cx - 10.8, cy, z, 1.4, 1.9, 2) * 0.8, 'rubin');
  }
  // gemeinsame Farbregeln: Glutadern in der Haut, Loch in der Brust, Rubin, Klinge
  const baAder = (x, y, z, w) => Math.abs(dmNoise(x * w + 11, y * w * 0.86 + z * w * 0.6 + 3) - 0.5);
  // Haut der wahren Gestalt: fleckig und zerfurcht, die Adern brechen ab; d = Abstand vom Herzen
  function baGrob(x, y, z, k, b, d) {
    const v = baAder(x, y, z * 0.6, 0.055), da = dmNoise(x * 0.031 + 50, y * 0.031 + 9) > 0.44 + d * 0.0009, br = 0.016 * Math.max(0.5, 1.4 - d / 130);
    if (da) { if (v < br) return b > -0.25 ? 'O' : 'x'; if (v < br * 1.8) return 'x'; if (v < br * 3) return k > 0.3 ? '2' : '1'; }
    const f = baAder(x + 70, y + 30, z, 0.115), g = baAder(x + 20, y * 0.7 + 5, z, 0.21), kk = k * 0.88 - 0.02 + (dmNoise(x * 0.1 + 5, y * 0.12 + z * 0.05) - 0.5) * 0.24 + (dmNoise(x * 0.42, y * 0.42 + z * 0.2) - 0.5) * 0.12 - (f < 0.022 ? 0.16 : 0) - (g < 0.016 ? 0.1 : 0) + (f > 0.022 && f < 0.045 ? 0.05 : 0);
    return '0123456'[Math.max(0, Math.min(6, Math.floor(Math.max(0, Math.min(0.999, kk)) * 7 + b * 0.8)))];
  }
  function baFarbe(x, y, z, n, m, k, b) {
    if (m === 'rachen') return b > 0 ? 'Q' : 'O';
    if (m === 'rubin') return k > 0.66 ? 'Y' : k > 0.36 ? 'O' : 'o';
    if (m === 'glutstein') return b > 0.12 ? 'Q' : 'O';
    return null;
  }

  /** o (Bildpunkte im Grundmaß, y nach oben): { S (Maßstab), yaw (Blick), hip, sh, head, tip, hr (Kopf zum Betrachter gedreht), open, legs: [[Knie, Sprung, Huf] nah, fern] je [x, y, z],
          handF (Schwerthand, nah), handB, bF, bB (Ellbogen), sAng (Klinge, rad), spread (Flügel 0…1), sitz, orb, sway, leib (nur der Leib, ohne Flügel und Klinge: zum Nachmessen der Trefferzonen) } */
  function baal(G, o) {
    const S = o.S || 1, hip = o.hip || [-3, 53], sh = o.sh || [3, 94], hd = o.head || [13, 111], sw = o.sway || 0, op = o.open || 0, dim = false;
    const yaw = o.yaw ?? 0.8, cf = Math.cos(yaw), sf = Math.sin(yaw), L = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]), A = [(sh[0] - hip[0]) / L, (sh[1] - hip[1]) / L], F = [A[1], -A[0]];
    const T = (a, f, l) => { const b = f * cf - l * sf; return [hip[0] + A[0] * a + F[0] * b, hip[1] + A[1] * a + F[1] * b, f * sf + l * cf]; };
    const local = (x, y, z) => { const dx = x - hip[0], dy = y - hip[1], b = dx * F[0] + dy * F[1]; return [dx * A[0] + dy * A[1], b * cf + z * sf, -b * sf + z * cf]; };
    const { add, bau } = baTeile(), box = (a0, a1, f0, f1, w) => [a0, a1].flatMap((a) => [f0, f1].flatMap((f) => [T(a, f, w), T(a, f, -w)]));

    // Rumpf: gewaltiger Brustkorb, schmale Hüfte; mitten in der Brust das leere Loch
    const leib = (a, f, l) => {
      let d = igJoin(igJoin(igBall(a - L + 9, f, l, 16, 13, 22.4), igBall(a - 6, f + 0.4, l, 14, 9, 11.4), 9), igBall(a - L, f + 3, l, 8, 8, 15), 5);
      if (f > 0) d = igJoin(d, igBall(a - L + 7, f - 8.8, Math.abs(l) - 11, 8, 5.2, 9.4), 1.6);              // Brustmuskeln
      if (f > 0 && a > 0 && a < L - 15) { const c = Math.abs(l) - 3.6, i = (a - 1) % 6.4 - 3.2; d = igJoin(d, igBall(i, f - 7.4 - a * 0.05, c, 3, 3.4, 3.6), 0.8); }      // Bauchmuskeln
      if (Math.abs(l) > 9 && a > 6 && a < L - 14) d += Math.max(0, Math.sin((a + Math.abs(l) * 0.7) * 1.2)) * 0.5;      // Sägemuskel
      return d;
    };
    const LO = [L - 14, 12, 0], loch = (a, f, l) => igBall(a - LO[0], f - LO[1], l, 11.4, 9.4, 7.8 - Math.max(0, LO[0] - a) * 0.22);
    add(box(-9, L + 8, -13, 17, 21), 2, (x, y, z) => { const [a, f, l] = local(x, y, z); igPut(igCarve(leib(a, f, l), loch(a, f, l), 0.8) * 0.8, 'bhaut', a > L + 2 ? -0.06 : 0); });
    add(box(L - 27, L - 2, 6, 20, 12), 2, (x, y, z) => {      // Rippen als Gitter vor dem Loch
      const [a, f, l] = local(x, y, z), al = Math.abs(l);
for (let i = 0; i < 4; i++) { const a0 = LO[0] + 7.6 - i * 4.8, w = 9.6 - Math.max(0, i - 1) * 1.2, q = [[a0 + 2, 10, w, 1.4], [a0 + 0.8, 13.4, w - 2.8, 1.25], [a0 - 0.8, 14.6, 2.1, 0.45]]; igPut(igChain(a, f, al, q) * 0.86, 'rippe5', -0.02); }
    });

    // Gürtel mit Fratze, Lendentuch mit Goldsaum, Schädel an den Hüften
    const GP = T(-0.6, 13.6, 0);
    add(box(-6, 5, -15, 17, 18), 2, (x, y, z) => {
      const [a, f, l] = local(x, y, z), rr = Math.hypot(f * 1.12, l * 0.9);
      igPut(Math.max(Math.abs(rr - 13) - 1.8, Math.abs(a + 0.4) - 3.6) * 0.74, Math.abs(a + 0.4) > 2.4 ? 'jgold' : 'jeisen', 0.02);
    });
    baSchaedel(add, [GP[0], GP[1], GP[2] + 0.6], 4.2, -(Math.PI / 2 - yaw), 0.05);
    const H = hip[1] - 1.5, tl = o.tuch ?? 30;
    add([[hip[0] - 26, H + 2, 26], [hip[0] + 28, H - tl - 6, -26]], 2, (x, y, z) => {
      const d = Math.max(0, H - y), px = x - hip[0] + sw * d * 0.05, f = px * cf + z * sf, l = -px * sf + z * cf, r = Math.hypot(f * 1.08, l * 0.92), ph = Math.atan2(l, f);
      const fa = Math.sin(ph * 8) * (0.3 + d * 0.03), vorn = Math.abs(l) < 7.4 - d * 0.03, R = 12.6 + d * (o.sitz ? 0.02 : 0.2), end = vorn ? tl - Math.abs(l) * 0.5 - dmNoise(l * 0.9 + 9, 2) * 5 : 0;
      if (vorn) igPut(Math.max(Math.abs((f > 0 ? r : r) - R - fa - (o.sitz ? 6 : 0)) - 1, d - end, y - H - 2, Math.abs(l) - 7.4) * 0.6, Math.abs(l) > 5.6 ? 'jgold' : 'btuch', fa * 0.2);
      // Schurzplatten aus Eisen, drei Reihen
      const i = Math.floor(d / 6), u = ph * 2.6 + (i & 1) * 0.5, t = Math.abs(u - Math.round(u)) * 2, dd = d - i * 6;
      if (d < 20 && !o.sitz) igPut(Math.max(Math.abs(r - 13.4 - d * 0.42 - dd * 0.16) - 0.9, dd - 6.8 + t * 2.4, d - 20 + t * 3, y - H, vorn && f > 0 ? 7.4 - Math.abs(l) : -9) * 0.6, 'jeisen', t > 0.84 ? -0.24 : dd > 4.4 - t * 2 ? 0.16 : 0);
    });

    // Bocksbeine: Schenkel und Fell, eiserne Schiene am Knie, gespaltene Hufe
    const legs = o.legs || [[[7, 32, 12], [-7, 15, 12], [0, 3, 13]], [[1, 32, -11], [-13, 15, -12], [-6, 3, -13]]];
    legs.forEach(([kn, sp, hf], i) => {
      const s = i ? -1 : 1, HJ = o.sitz ? T(-3, 1, (o.sitz ? 1 : 1) * s * 8) : T(-7, 0, s * 8), tn = i && !o.sitz ? -0.14 : 0, ax = dmNorm(dmV(sp, kn, -1)), ln = dmLen(...dmV(sp, kn, -1));
      add([HJ, kn, sp], 12, (x, y, z) => {
        let d = igJoin(igCap(x, y, z, vhAt(HJ, 9.4), vhAt(kn, 7)), igCap(x, y, z, vhAt(kn, 7), vhAt(sp, 4.2)), 2.6);
        d = igJoin(d, vhBall(x, y, z, vhMix(kn, sp, 0.3), 6), 2.4);
        igPut(d * 0.84, 'bhaut', tn);
        const p = dmV([x, y, z], kn, -1), u = dmDot(p, ax), rr = dmLen(p[0] - ax[0] * u, p[1] - ax[1] * u, p[2] - ax[2] * u), ph = Math.atan2(p[2] - ax[2] * u, p[0] - ax[0] * u), [h, t2] = hgZotten(u / 5.4 + 3, ph * 1.4);
        igPut(Math.max(rr - 6 + u * 0.08 - h * 2.4, ln * 0.24 - u, u - ln - 3) * 0.66, 'bfell', tn + t2 + 0.04);
      });
      const vor = dmNorm([o.sitz ? s * -0.25 : 1, 0.1, o.sitz ? 1 : 0.25]);
      add([kn], 10, (x, y, z) => { const c = dmV(kn, vor, 3.6), e = igBall(x - c[0], y - c[1], z - c[2], 5.8, 7, 5.8); igPut(Math.max(e, -(dmDot(dmV([x, y, z], kn, -1), vor) - 1.6)) * 0.8, 'jeisen', tn + (e > -0.6 ? 0 : 0.1)); igPut(igCap(x, y, z, vhAt(dmV(c, vor, 4.6), 1.9), vhAt(dmV(c, vor, 10.6), 0.3)) * 0.86, 'bhorn', tn); });
      add([sp, hf, [hf[0] + vor[0] * 8, 0, hf[2] + vor[2] * 8]], 7, (x, y, z) => {
        const p = dmV([x, y, z], sp, -1), e = dmV(hf, sp, -1), l2 = dmLen(...e), a2 = dmNorm(e), u = dmDot(p, a2), rr = dmLen(p[0] - a2[0] * u, p[1] - a2[1] * u, p[2] - a2[2] * u), [h, t2] = hgZotten(u / 5 + 7, Math.atan2(p[2], p[0]) * 1.3);
        igPut(Math.max(igCap(x, y, z, vhAt(sp, 3.8), vhAt(hf, 3.6)) - h * (1 + Math.max(0, u / l2) * 1.7), -9) * 0.68, 'bfell', tn + t2);
        const fx = (x - hf[0]) * vor[0] + (z - hf[2]) * vor[2], fz = Math.abs(-(x - hf[0]) * vor[2] + (z - hf[2]) * vor[0]), q = y - hf[1] + 0.6;
        igPut(Math.max(igBall(fx - 2.4, q + 0.6, fz - 2.3, 6.4 - Math.max(0, q) * 0.6, 4.6, 2.9), -y + 0.1) * 0.78, 'jeisen', tn - 0.12);
      });
    });

    // Arme: Muskelstränge, eiserne Armschiene, Handfessel mit abgerissener Kette
    const arm = (P0, Hd, bend, s, tn) => {
      const e = dmV(Hd, P0, -1), d = dmLen(...e) || 1, n = dmNorm(e), l = 25, hh = Math.min(19, Math.sqrt(Math.max(6, l * l - d * d / 4))), sd = dmNorm(dmCross(n, o.armN || [0, 0, 1])), E = [0, 1, 2].map((i) => P0[i] + e[i] * 0.5 + sd[i] * hh * bend + (i === 2 ? s * 2 : 0));
      const u2 = dmNorm(dmV(Hd, E, -1)), l2 = dmLen(...dmV(Hd, E, -1));
      add([P0, E, Hd], 11, (x, y, z) => {
        let q = vhBall(x, y, z, P0, 10.6);
        q = igJoin(q, igCap(x, y, z, vhAt(P0, 8.4), vhAt(E, 6.4)), 2.4); q = igJoin(q, vhBall(x, y, z, vhMix(P0, E, 0.56), 9), 2);
        q = igJoin(q, igCap(x, y, z, vhAt(E, 6.6), vhAt(Hd, 4.8)), 1.6); q = igJoin(q, vhBall(x, y, z, vhMix(E, Hd, 0.3), 8.2), 2.4);
        igPut(q * 0.84, 'bhaut', tn);
        const p = dmV([x, y, z], E, -1), u = dmDot(p, u2) / l2, rr = dmLen(...dmV(p, u2, -u * l2)), ph = Math.atan2(p[2] - u2[2] * u * l2, p[0] * sd[0] + p[1] * sd[1]);
        igPut(Math.max(rr - 8.4 + u * 1.9 - Math.abs(Math.sin(ph * 3)) * 0.4, (0.34 - u) * l2, (u - 0.8) * l2) * 0.76, Math.abs(u - 0.57) > 0.17 ? 'jgold' : 'jeisen', tn + 0.02);
        igPut((Math.hypot(rr - 6.8, (u - 0.93) * l2) - 1.7) * 0.78, 'jeisen', tn + 0.14);
      });
      for (const g of [0.44, 0.62]) { const c = vhMix(E, Hd, g), aus = dmNorm(dmV(dmV(sd, [0, 0, 1], 0.5 * s), [0, 0, 0])), r = bend < 0 ? -1 : 1; add([dmV(c, aus, 5 * r), dmV(c, aus, 14 * r)], 2.6, (x, y, z) => igPut(igCap(x, y, z, vhAt(dmV(c, aus, 5 * r), 2.2), vhAt(dmV(c, aus, 13 * r), 0.3)) * 0.86, 'jeisen', tn + 0.12)); }
      const c0 = dmV(vhMix(E, Hd, 0.93), [0, -6.4, 0]); baKette(add, [c0, [c0[0] - sw * 0.3, c0[1] - (o.kette ?? 13), c0[2] + 1]], 2.5, 0.85);
      return { E, u2 };
    };
    // Faust oder Klaue; u = Richtung, grip = um den Griff
    const hand = (P, u, tn, grip, klaue) => {
      const w = dmNorm(dmCross(u, o.sitz && !grip ? [0, 0, 1] : [0, 0, 1])), at = (a, b, c) => [0, 1, 2].map((i) => P[i] + u[i] * a + w[i] * b + (i === 2 ? c : 0)), f = [];
      for (let i = 0; i < 4; i++) { const b = (i - 1.5) * 3; f.push(grip ? [at(-1, b, 4.4), at(3.4, b, 5), at(4.6, b, 1)] : [at(2.6, b, 0.6), at(7, b * (1 + klaue * 0.5), 2 - klaue * 2), at(10.6 - (1 - klaue) * 3, b * (1 + klaue * 0.8), 3 - klaue * 1 + (1 - klaue) * 2)]); }
      f.push(grip ? [at(-3, -3.6, 4), at(1, -6, 5.4), at(4, -4.8, 6)] : [at(-1, 4, 1.6), at(2.6, 7.4, 3), at(6, 8.4, 3)]);
      add([P, ...f.flat()], 4, (x, y, z) => {
        igPut(vhBall(x, y, z, P, 5.2) * 0.86, 'bhaut', tn);
        for (const q of f) { igPut(igCap(x, y, z, vhAt(q[0], 2), vhAt(q[1], 1.9)) * 0.86, 'bhaut', tn + 0.08); igPut(igCap(x, y, z, vhAt(q[1], 1.8), vhAt(q[2], grip ? 1.5 : 0.5)) * 0.86, grip ? 'bhaut' : 'bhorn', tn - 0.02); }
      });
    };
    const SF = T(L - 4, 0, 23), SB = T(L - 4, 0, -23), HF = o.handF || [31, 62, 18], HB = o.handB || [12, 58, -22], AF = arm(SF, HF, o.bF ?? 1, 1, 0.02), AB = arm(SB, HB, o.bB ?? 1, -1, o.sitz ? 0.02 : -0.12);
    hand(HB, o.uB || [AB.u2[0], AB.u2[1], AB.u2[2]], o.sitz ? 0 : -0.1, false, o.kB ?? 0.6);

    // Schwert: Klinge aus schwarzem Eisen mit glühender Schneide
    const sA = o.sAng ?? 0.3, sd = [Math.cos(sA), Math.sin(sA), 0], sn = [-sd[1], sd[0], 0], BL = o.sLen || 50, at = (u, v, w = 0) => [HF[0] + sd[0] * u + sn[0] * v, HF[1] + sd[1] * u + sn[1] * v, HF[2] + 1.6 + w];
    if (!o.sitz && !o.leib) {
      add([at(-14, -11, 3), at(BL + 9, 11, -3), at(-14, 11, 3), at(BL + 9, -11, -3)], 2, (x, y, z) => {
        const dx = x - HF[0], dy = y - HF[1], u = dx * sd[0] + dy * sd[1], v = dx * sn[0] + dy * sn[1], w = z - HF[2] - 1.6;
        igPut(Math.max(Math.hypot(v, w) - 1.7 - Math.sin(u * 2.4) * 0.2, Math.abs(u + 1) - 11) * 0.84, 'btuch', 0.06);
        igPut(igBall(u + 12, v, w, 2.6, 2.6, 2.6) * 0.86, 'rubin');
        const g = Math.abs(v); igPut(igJoin(igCap(u, g, w, [7, 0, 0, 2.3], [7.6, 6, 0, 1.8]), igCap(u, g, w, [7.6, 6, 0, 1.8], [11.4, 10, 0, 0.4]), 1) * 0.84, 'jgold', 0.04);
        // breites Blatt mit Widerhaken, zur Spitze hin wieder breiter
        const q = (u - 9) / BL, br = 4 + Math.sin(Math.max(0, q) * 5.4 + 0.3) * 1.1 + q * 1.7, zack = Math.max(0, Math.abs(((u * 0.092) % 1 + 1) % 1 - 0.5) - 0.32) * 7, ende = Math.max(0, u - BL - 1) * 0.72;
        const rand = br + zack - ende - g;
        igPut(Math.max(-rand * 0.8, Math.abs(w) - 0.5 - Math.max(0, Math.min(1.3, rand * 0.42)), 8.6 - u) * 0.72, rand < 1.7 ? 'schneide' : g < 1.15 && u > 13 && u < BL - 5 ? 'runen' : 'jeisen', 0.02);
      });
      hand(HF, [sn[0] * -1, sn[1] * -1, 0], 0.06, true, 0);
    } else if (o.sitz) hand(HF, o.uF || [AF.u2[0], AF.u2[1], AF.u2[2]], 0.02, false, o.kF ?? 0.2);
    if (o.orb && !o.leib) add([o.orb], 9, (x, y, z) => { const r = dmLen(x - o.orb[0], y - o.orb[1], z - o.orb[2]); igPut((r - 6.4 - (dmNoise(x * 0.5 + 3, y * 0.5 + z * 0.4) - 0.5) * 2.6) * 0.8, 'glutball'); });

    // Schulterstücke: drei Eisenlagen mit Goldrand und Dornen
    for (const s of [1, -1]) {
      const c = T(L - 2, -0.5, s * 24), tn = s < 0 && !o.sitz ? -0.1 : 0;
      add([c, T(L + 9, 0, s * 35), T(L - 12, 0, s * 26)], 13, (x, y, z) => {
        const [a, f, l0] = local(x, y, z), l = l0 * s, h = a - L + 2, w = l - 23;
        for (let i = 0; i < 3; i++) {
          const g = i * 4.6, e = igBall(h + g * 0.8, f + 0.5, w - i * 1.2, 9.8 - i * 0.3, 11.2 - i * 0.5, 10.6), cut = -(h + g) + 1.4 - w * 0.12;
          const u = Math.max(Math.abs(e) - 0.8, cut - 1, -w - 7, i ? h + g - 5.6 : -99); igPut(u * 0.76, h + g < 0.5 + w * -0.12 ? 'jgold' : 'jeisen', tn + 0.02);
        }
        for (const [q, m] of [[0.25, 11], [0.95, 13], [1.65, 9]]) { const c1 = Math.sin(q), c2 = Math.cos(q); igPut(igCap(h, f + 0.5, w, [c1 * 8.6, 0, c2 * 9, 2.7], [c1 * (8.6 + m), -1.4, c2 * (9 + m * 0.8), 0.3]) * 0.84, 'bhorn', tn - 0.02); }
      });
    }
    add(box(L - 6, L + 9, -11, 15, 18), 1, (x, y, z) => {      // goldener Halsberg
      const [a, f, l] = local(x, y, z), q = a - L + 1, r = Math.hypot(f * 1.15, l * 0.86) - 9.6 - Math.max(0, 5 - q) * 0.6;
      igPut(Math.max(Math.abs(r) - 1, -q - 1, q - 5.4) * 0.72, Math.abs(q - 2) < 2.2 ? 'jeisen' : 'jgold', 0.04);
    });

    // Flügel: Fledermausschwingen, zerfetzt
    const sp = o.spread ?? 0.2;
    if (!o.leib) for (const s of [1, -1]) {
      const W = (a, f, l) => T(a, f, l * s), w0 = W(L - 8, -10, 7), e1 = W(L + 13 + sp * 8, -17, 24 + sp * 16), e2 = W(L + 2 + sp * 18, -21, 40 + sp * 24), tips = [W(L - 24 + sp * 14, -20, 48 + sp * 26), W(L - 42 + sp * 6, -19, 38 + sp * 20), W(L - 50, -16, 24 + sp * 12)], c = W(L - 34, -11, 7), tn = s < 0 ? -0.08 : 0;
      const kn = [[w0, e1, 2.9, 2.3], [e1, e2, 2.3, 1.7], ...tips.map((t) => [e2, t, 1.6, 0.4])];
      for (const [p, q, r0, r1] of kn) add([p, q], 3.4, (x, y, z) => igPut(igCap(x, y, z, vhAt(p, r0), vhAt(q, r1)) * 0.86, 'bflug', 0.26 + tn));
      add([e1, W(L + 23 + sp * 10, -17, 23 + sp * 17)], 2.4, (x, y, z) => igPut(igCap(x, y, z, vhAt(e1, 2), vhAt(W(L + 23 + sp * 10, -17, 23 + sp * 17), 0.3)) * 0.86, 'bhorn', 0));
      for (const [p, q, r] of [[e1, e2, tips[0]], [e2, tips[0], tips[1]], [e2, tips[1], tips[2]], [e2, tips[2], c], [e2, c, w0], [e2, w0, e1]]) add([p, q, r], 1.4, (x, y, z) => igPut((igSheet(x, y, z, p, q, r, 0.55) + Math.max(0, dmNoise(x * 0.2 + 60, y * 0.2 + z * 0.1) - 0.74) * 9) * 0.8, 'bflug', tn + (dmNoise(x * 0.12, y * 0.12) - 0.5) * 0.16));
    }

    // Haupt auf dem Stiernacken
    const HS = 1, hr = o.hr ?? 0.72, ch = Math.cos(hr), shh = Math.sin(hr), tip = o.tip || 0, P = igTurn(-tip), Pf = igTurn(tip), HZ = o.hz ?? 4;
    const Hp = (x, y, z) => { const [a, b] = Pf(x * HS, y * HS); return [hd[0] + a * ch - z * HS * shh, hd[1] + b, HZ + a * shh + z * HS * ch]; };
    const n0 = T(L - 3, 1, 0), n1 = Hp(-3, -4, 0);
    add([n0, n1], 13, (x, y, z) => igPut((igCap(x, y, z, vhAt(n0, 11), vhAt(n1, 8.4)) - Math.sin(Math.atan2(z - n0[2], x - n0[0]) * 7) * 0.4) * 0.86, 'bhaut', -0.1));
    const HB8 = [[-13, -27, 31], [18, 36, -31], [-13, 36, 31], [-13, -27, -31], [18, -27, 31], [18, 36, 31], [18, -27, -31], [-13, 36, -31]];
    add(HB8.map((p) => Hp(...p)), 1, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - HZ, [x, y] = P(px * ch + pz * shh, vy - hd[1]), z = -px * shh + pz * ch, d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; baHaupt(x / HS, y / HS, z / HS, op, dim, 'hoch'); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });

    const s1 = bau(), scene = S === 1 ? s1 : (x, y, z) => s1(x / S, y / S, z / S) * S;
    const sc = (p) => p.map((v) => v * S);
    if (o.punkte) { o.punkte({ augeN: sc(Hp(12, -0.4, 5)), augeF: sc(Hp(12, -0.4, -5)), maul: sc(Hp(13, -8, 0)), loch: sc(T(...LO)), hand: sc(HF), spitze: sc(at(BL + 7, 0)), orb: sc(o.orb || HF), scheitel: sc(Hp(0, 12, 0)) }); return; }
    const LP = T(...LO), MU = Hp(12, -8, 0), glut = (x, y, z, n, Q, r) => { const e = dmV(Q, [x, y, z], -1), d = dmLen(...e); return d > r ? 0 : Math.max(0, dmDot(n, e) / d) * (1 - d / r); };
    const orb = o.orb;
    const paint = (X, Y, Z, n, m, k) => {
      const b = azBay(X, Y), x = X / S, y = Y / S, z = Z / S;
      if (m === 'glutball') { const r = 1 - Math.max(0, n[2]) + b * 0.4; return r < 0.25 ? 'Y' : r < 0.55 ? 'Q' : r < 0.86 ? 'O' : 'x'; }
      if (m === 'schneide') return b > 0.1 ? 'Q' : 'O';
      if (m === 'runen') { const u = (x - HF[0]) * sd[0] + (y - HF[1]) * sd[1], q = ((u % 6) + 6) % 6; return q < 3.6 ? (b > 0.2 ? 'Q' : 'O') : 'o'; }
      const c = baFarbe(x, y, z, n, m, k, b); if (c) return c;
      if (m === 'ink' || m === 'eye' || m === 'glint') return null;
      const [a, f, l] = local(x, y, z);
      if (m === 'bhaut' && loch(a, f, l) < 0.9 && f > 0 && leib(a, f, l) < 1.4) {      // das leere Loch: schwarz, nur der Rand glimmt noch
        const e = loch(a, f, l), q = e + b * 0.7; return leib(a, f, l) > -1.7 && q > -0.8 ? (b > 0 ? 'x' : 'o') : leib(a, f, l) > -3 ? 'm' : b > 0.2 ? 'm' : 'k';
      }
      let g = glut(x, y, z, n, MU, 16) * op * 1.1;
      if (orb) g = Math.max(g, glut(x, y, z, n, orb, 30) * 1.2);
      if (!o.sitz && m !== 'jeisen') { const u = Math.max(4, Math.min(BL, (x - HF[0]) * sd[0] + (y - HF[1]) * sd[1])); g = Math.max(g, glut(x, y, z, n, at(u, 0), 15) * 0.7); }
      g += b * 0.2;
      if (g > 0.72) return 'Q'; if (g > 0.5) return 'O'; if (g > 0.36 && k < 0.5) return 'x';
      if (m === 'bhaut') { const v = y > hip[1] + 4 ? baAder(x, y, z, 0.1) : 1; if (v < 0.017) return k > 0.34 ? 'O' : 'x'; if (v < 0.04) return k > 0.3 ? '2' : '1'; }
      return null;
    };
    igRender(G, { scene, near: 62 * S, far: -62 * S, tilt: 0.05, ground: true, gap: 3.6 * S, paint, inner: BA_INNEN });
  }
  const BA_LEG = (ph, u = 0) => [[[7 + ph * 5, 32 + u, 12], [-7 + ph * 8, 15 + Math.max(0, -ph) * 3, 12], [0 + ph * 11, 3 + Math.max(0, -ph) * 0, 13]], [[1 - ph * 5, 32 + u, -11], [-13 - ph * 8, 15 + Math.max(0, ph) * 3, -12], [-6 - ph * 11, 3, -13]]];
  const BA_POSE = {
    comboWind: { hip: [-5, 52], sh: [-3, 93], head: [8, 111], tip: 0.05, open: 0.4, handF: [-13, 121, 20], bF: -1, sAng: 2.45, handB: [27, 72, -20], legs: [[[10, 33, 12], [-3, 15, 12], [6, 3, 13]], [[-6, 32, -11], [-22, 15, -12], [-17, 3, -13]]], spread: 0.35 },
    comboWind2: { hip: [-4, 50], sh: [0, 90], head: [12, 106], tip: -0.12, open: 0.4, handF: [-20, 62, 26], bF: 1, sAng: 3.5, handB: [28, 66, -20], legs: [[[10, 31, 12], [-3, 15, 12], [8, 3, 13]], [[-6, 31, -11], [-22, 15, -12], [-16, 3, -13]]], spread: 0.3 },
    combo: { hip: [3, 48], sh: [15, 86], head: [29, 100], tip: -0.24, open: 0.8, handF: [37, 58, 22], bF: 0.8, sAng: -0.62, sLen: 36, handB: [-10, 58, -24], bB: 1, legs: [[[21, 30, 12], [10, 15, 12], [20, 3, 13]], [[-4, 30, -11], [-22, 16, -12], [-20, 3, -13]]], spread: 0.55, sway: -5 },
    combo2: { hip: [3, 48], sh: [14, 87], head: [28, 102], tip: -0.14, open: 0.8, handF: [33, 82, 22], bF: 0.7, sAng: 0.42, sLen: 36, handB: [-8, 60, -24], legs: [[[21, 30, 12], [10, 15, 12], [20, 3, 13]], [[-4, 30, -11], [-22, 16, -12], [-20, 3, -13]]], spread: 0.55, sway: -5 },
    stompWind: { hip: [-6, 55], sh: [-6, 97], head: [4, 116], tip: 0.24, open: 1, handF: [26, 66, 22], sAng: 0.95, handB: [-4, 64, -30], legs: [[[17, 52, 13], [9, 32, 13], [19, 20, 14]], [[-4, 32, -11], [-15, 15, -12], [-7, 3, -13]]], spread: 0.8, sway: -3 },
    rowWind: { hip: [-4, 53], sh: [-2, 95], head: [9, 113], tip: 0.2, open: 1, handF: [24, 112, 20], bF: 1, sAng: 1.36, handB: [28, 84, -20], bB: 1, spread: 0.7, sway: 2 },
    recover: { hip: [0, 45], sh: [11, 82], head: [26, 93], tip: -0.34, open: 0.5, handF: [38, 47, 22], sAng: -0.92, sLen: 38, handB: [16, 40, -18], legs: [[[15, 28, 12], [2, 14, 12], [11, 3, 13]], [[-3, 28, -11], [-20, 14, -12], [-15, 3, -13]]], spread: 0.1 },
    stagger: { hip: [-8, 47], sh: [-20, 84], head: [-13, 104], tip: 0.66, open: 1, handF: [22, 50, 26], bF: 1, sAng: -0.7, sLen: 44, handB: [-38, 56, -26], bB: -1, legs: [[[8, 30, 12], [0, 14, 12], [11, 3, 13]], [[-12, 29, -11], [-26, 14, -12], [-24, 3, -13]]], spread: 0.95, sway: 5 },
  };
  const BA_SITZ = { S: 1.26, sitz: true, yaw: 1.44, hip: [0, 44], sh: [1, 85], head: [1.4, 99], hz: 13, hr: 1.4, tip: -0.06, spread: 0.32, tuch: 28, kette: 10,
    legs: [[[-20, 41, 27], [-23, 18, 22], [-23, 3, 26]], [[20, 41, 27], [23, 18, 22], [23, 3, 26]]], handF: [-50, 67, 24], handB: [50, 67, 24], uF: [-0.12, -0.86, 0.5], uB: [0.12, -0.86, 0.5], kF: 0.5, kB: 0.5, bF: -0.7, bB: 0.7 };
  FRAMES.baal = {
    sit: (G, m) => baal(G, { ...BA_SITZ, ...m }),
    sitCast: (G, m) => baal(G, { ...BA_SITZ, open: 0.9, tip: 0.08, spread: 0.6, handF: [-41, 87, 26], bF: -1, uF: [-0.1, 0.98, 0.1], kF: 1, orb: [-41.5, 104, 27], ...m }),
  };
  [0, 1, 0, -1].forEach((ph, i) => { const u = i % 2 ? -1 : 0.6; FRAMES.baal['walk' + i] = (G, m) => baal(G, { S: 1.08, hip: [-3, 53 + u], sh: [4, 94 + u], head: [15, 111 + u], handF: [30 - ph * 3, 61 + u, 20], sAng: 0.42 + ph * 0.05, handB: [12 + ph * 6, 57 + u, -23], legs: BA_LEG(i === 2 ? 0.25 : ph, u), sway: ph * 3, spread: 0.18 + (i % 2) * 0.06, ...m }); });
  for (const n of Object.keys(BA_POSE)) FRAMES.baal[n] = (G, m) => baal(G, { S: 1.08, ...BA_POSE[n], ...m });

  /* ---- Thron ---- Basalt mit Goldkanten, Strahlen wie die schwarze Sonne, Schädel auf den Lehnen und am Fuß; auf der Lehne glüht Baals Siegel.
     Sitzfläche 48 Pixel über dem Boden (STORY_SEAT in js/render.js), Lehnen bei ±66. broken: in der Mitte geborsten, zwei Splitter bleiben stehen */
  const BA_SIEGEL = [[[-6, 5], [6, 5]], [[6, 5], [0, -6]], [[0, -6], [-6, 5]], [[0, 8], [0, -9]], [[-6, 5], [-8, 8]], [[-8, 8], [-7, 10]], [[6, 5], [8, 8]], [[8, 8], [7, 10]]];
  const baStrich = (u, v, list) => { let b = 99; for (const [p, q] of list) { const dx = q[0] - p[0], dy = q[1] - p[1], w = Math.max(0, Math.min(1, ((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy))); b = Math.min(b, Math.hypot(u - p[0] - dx * w, v - p[1] - dy * w)); } return b; };
  const baQuader = (x, y, z, X, Y, Z, hx, hy, hz, r = 1.2) => idolBox(x - X, y - Y, z - Z, hx, hy, hz, r);
  function baThron(G, broken) {
    const { add, bau } = baTeile(), riss = (x, y, z) => {      // Abstand zur Bruchfläche: < 0 = weggebrochen
      const s = x < 0 ? -1 : 1, ax = Math.abs(x), zack = (dmNoise(y * 0.11 + 7 * s, z * 0.05 + 3) - 0.5) * 26 + (dmNoise(y * 0.4 + 30, z * 0.2 + s) - 0.5) * 7;
      const top = (s < 0 ? 128 : 152) - Math.max(0, ax - 52) * (s < 0 ? 2.4 : 1.2) - Math.max(0, 52 - ax) * 0.5 + zack * 0.8;
      return Math.min(ax - 34 - y * (s < 0 ? 0.13 : 0.1) - zack * 0.6, top - y);
    };
    const cut = broken ? (d, x, y, z) => Math.max(d, -riss(x, y, z) * 0.6) : (d) => d;
    const st = (pts, m, f) => add(pts, m + (broken ? 4 : 0), f);
    // Stufen, Sitzblock, Lehnen
    st([[-90, 0, -26], [90, 13, 36]], 2, (x, y, z) => { igPut(cut(Math.min(baQuader(x, y, z, 0, 3, 3, 88, 3.4, 31), baQuader(x, y, z, 0, 9, 0, 83, 3.6, 28)), x, y, z) * 0.8, 'basalt', Math.abs(((x + (y > 6 ? 14 : 0) + 200) % 28) - 14) < 0.5 ? -0.4 : 0); });
    st([[-54, 10, -20], [54, 50, 20]], 2, (x, y, z) => { igPut(cut(baQuader(x, y, z, 0, 29, 0, 52, 18, 18), x, y, z) * 0.8, 'basalt', 0); igPut(cut(baQuader(x, y, z, 0, 47, 1, 52, 1.8, 18.6, 0.8), x, y, z) * 0.8, 'jgold', 0); });
    for (const s of [-1, 1]) {
      st([[s * 50, 10, -22], [s * 82, 80, 26]], 2, (x, y, z) => {
        const fl = Math.max(0, Math.sin((x - s * 66) * 0.62)) * 0.9 * (y > 18 && y < 66 ? 1 : 0);
        igPut(cut(baQuader(x, y, z, s * 66, 42, 0, 13.4 - fl * 0, 32, 22) + (z > 18 ? fl : 0), x, y, z) * 0.78, 'basalt', 0);
        igPut(cut(Math.min(baQuader(x, y, z, s * 66, 74, 1, 15.4, 3.4, 24), baQuader(x, y, z, s * 66, 14, 1, 15.4, 3, 24)), x, y, z) * 0.8, 'basalt', 0.06);
        igPut(cut(baQuader(x, y, z, s * 66, 69.4, 1.6, 14.6, 0.9, 23.6, 0.4), x, y, z) * 0.8, 'jgold', 0.05);
      });
      // Pfeiler hinten mit Hornspitzen und Dornen
      st([[s * 50, 60, -34], [s * 78, 206, -8]], 2, (x, y, z) => {
        const u = Math.hypot((x - s * 60) * 1, (z + 20) * 1), k = Math.max(0, Math.cos(Math.atan2(z + 20, x - s * 60) * 6)) * 0.7;
        igPut(cut(Math.max(u - 9 - k + (y > 150 ? (y - 150) * 0.02 : 0), y - 172, 50 - y), x, y, z) * 0.78, 'basalt', 0);
        for (const q of [84, 122, 160, 172]) igPut(cut(Math.max(u - 11, Math.abs(y - q) - 1.7), x, y, z) * 0.78, 'jgold', 0);
      });
      if (!broken || s > 0) for (const [y0, dx, dy, r] of [[172, 11, 33, 5.4], [152, 17, 15, 3.4], [134, 17, 13, 3.2], [116, 16, 11, 3]]) if (!broken || y0 < 130) { const p = [[s * 62, y0, -20], [s * (62 + dx * 0.75), y0 + dy * 0.4, -18], [s * (62 + dx), y0 + dy, -16]], q = dgCurve3(p, 5).map((v, i) => vhAt(v, r - i * r * 0.19)); add(q, 2, (x, y, z) => igPut(igChain(x, y, z, q, 5) * 0.84, 'bhorn', -0.06)); }
      if (!broken) { baSchaedel(add, [s * 66, 82, 17], 6.6, s * 0.2, -0.04); baKette(add, dgCurve3([[s * 58, 150, -8], [s * 47, 122, -2], [s * 53, 96, 6], [s * 62, 78, 14]], 10), 3.4, 1.15); }
    }
    // Rückenlehne: Spitzgiebel aus Quadern, Rand aus Gold, darauf der Strahlenkranz mit dem Siegel
    const giebel = (x, y) => { const ax = Math.abs(x); return Math.max(ax - 50, (y - 196 + ax * ax * 0.018 + ax * 0.32) * 0.72); };
    st([[-54, 40, -34], [54, 200, -10]], 2, (x, y, z) => {
      const g = giebel(x, y), row = Math.floor(y / 17), fx = ((x + (row & 1) * 13 + 260) % 26) - 13, fuge = Math.min(Math.abs((y % 17) - 8.5) > 8 ? 0 : 9, Math.abs(Math.abs(fx) - 13)) < 0.6;
      igPut(cut(Math.max(g, Math.abs(z + 22) - 9 + (fuge ? 0.6 : 0), 40 - y), x, y, z) * 0.74, 'basalt', fuge ? -0.4 : (dmHash(row, Math.floor((x + (row & 1) * 13 + 260) / 26)) - 0.5) * 0.16);
      igPut(cut(Math.max(Math.abs(g + 2.4) - 2.4, Math.abs(z + 20) - 9.4, 48 - y), x, y, z) * 0.74, 'jgold', 0);
    });
    if (!broken) {
      const CY = 137;
      add([[-46, CY - 46, -16], [46, CY + 52, -6]], 2, (x, y, z) => {
        const u = x, v = y - CY, r = Math.hypot(u, v), an = Math.atan2(v, u), i = Math.round(an / (Math.PI / 10)), q = Math.abs(an - i * Math.PI / 10) * r, lang = i & 1 ? 34 : 43;
        igPut(Math.hypot(r - 25, z + 12) * 0.86 - 1.9, 'jgold', 0.04);
        igPut(Math.max(Math.hypot(q, (z + 12) * 1.2) - 2.6 * Math.max(0, (lang - r) / (lang - 24)), 24 - r, r - lang, giebel(x, y) + 4) * 0.7, 'jgold', i & 1 ? -0.12 : 0.04);
        igPut(Math.max(r - 23.4, Math.abs(z + 13) - 1.2) * 0.8, 'schwarz');
      });
      for (const [x, y, r] of [[0, 178, 6], [-27, 60, 4.4], [27, 60, 4.4]]) baSchaedel(add, [x, y, -10], r, 0, -0.04);
    }
    // Gebeine am Fuß
    const HF = broken ? [[-46, 5, 40, 5], [-35, 4, 44, 4.4], [-22, 4, 40, 4.6], [-7, 4, 44, 5], [8, 4, 38, 4.4], [24, 4, 43, 4.8], [38, 4, 40, 4.4], [52, 5, 44, 5]] : [[-80, 18, 24, 5], [-70, 17, 27, 4.4], [80, 18, 24, 5], [71, 17, 28, 4.6], [-40, 17, 26, 4.8], [-31, 16, 28, 4.2], [40, 17, 26, 4.8], [32, 16, 28, 4], [-84, 5, 38, 4.6], [84, 5, 38, 4.6], [-74, 4, 40, 4], [73, 4, 40, 4.2]];
    HF.forEach(([x, y, z, r], i) => baSchaedel(add, [x, y, z], r, (dmHash(i, 3) - 0.5) * 1.6, -0.12));
    if (broken) [[-24, 7, 16, 13, 9, 11, 3], [6, 5, 10, 10, 7, 9, 5], [24, 8, 20, 12, 10, 10, 8], [-6, 13, -4, 14, 9, 10, 9], [40, 12, 26, 9, 8, 8, 4], [-60, 6, 34, 10, 7, 8, 2], [74, 6, 34, 11, 7, 9, 6]].forEach(([X, Y, Z, rx, ry, rz, w]) => {
      const R = igTurn(w); add([[X - rx - 4, 0, Z - rz - 4], [X + rx + 4, Y + ry + 4, Z + rz + 4]], 1, (x, y, z) => { const [a, b] = R(x - X, y - Y); hgKlumpen(a, b, z - Z, rx, ry, rz, -9, 'basalt'); });
    });
    const scene = bau(), SY = 137, sig = BA_SIEGEL.map(([p, q]) => [[p[0] * 1.7, p[1] * 1.7], [q[0] * 1.7, q[1] * 1.7]]);
    igRender(G, { scene, near: 66, far: -44, tilt: 0.05, ground: true, gap: 4.4, inner: BA_INNEN, paint(x, y, z, n, m, k) {
      const b = azBay(x, y), c = baFarbe(x, y, z, n, m, k, b); if (c) return c;
      if (m === 'schwarz') { const s = baStrich(x, y - SY, sig); return s < 1.1 ? 'Q' : s < 2.1 ? 'O' : s < 3.4 + b * 2 ? 'o' : Math.hypot(x, y - SY) > 21 + b * 2 ? 'H' : 'G'; }
      if (broken && (m === 'basalt' || m === 'jgold')) { const r = riss(x, y, z); if (r < 1.4 && y > 6 && Math.abs(x) < 78) { const v = baAder(x, y, z, 0.13); return v < 0.03 ? 'O' : v < 0.07 ? 'x' : v < 0.11 ? 'o' : k > 0.5 ? 'J' : null; } }
      if (m === 'basalt') { const v = baAder(x, y, z, 0.06); if (v < 0.01 && y < 70) return 'x'; if (v < 0.02) return 'G'; }
      if (m === 'bhorn' && y < 24 && n[1] < 0.1 && b > 0.1) return 'B';
      return null;
    } });
  }
  FRAMES.baalthrone = { intact: (G) => baThron(G, false), broken: (G) => baThron(G, true) };

  /* ---- Wahre Gestalt ---- Rumpf bis zur Hüfte im Boden, das Haupt tief zwischen den Schultern, damit es unter der Anzeige sichtbar bleibt.
     o: { open (Rachen), auf (Rippen gespreizt 0…1: das Herz liegt frei), schlag (Herz 0…1), tip } */
  const BA_HERZ = [0, 124], BA_SCHULTER = [98, 130];
  function baHerz(x, y, z, k) {      // Herz im eigenen Maß wie am Himmel: Kammern, Bogen, Gefäßstümpfe
    let d = igJoin(igBall(x - 1.4, y - 1, z, 9.4 * k, 9.6 * k, 8.6 * k), igCap(x, y, z, [1, -3, 0, 7.4 * k], [4, -13, 1, 2.2 * k]), 4);
    d = igJoin(d, igBall(x + 5, y - 2, z - 2, 6.4 * k, 7.4 * k, 6 * k), 1.8);
    d = igJoin(d, igCap(x, y, z, [0, 7, 0, 4], [1.6, 15.6, -1, 3.2]), 1.4); d = igJoin(d, igCap(x, y, z, [-3, 6, 3, 3.4], [-8.4, 13, 2, 2.6]), 1); d = igJoin(d, igCap(x, y, z, [5, 6, 0, 3], [10.6, 11.4, -2, 2.2]), 1);
    return d;
  }
  function baKoloss(G, o) {
    const { add, bau } = baTeile(), op = o.open || 0, auf = o.auf || 0, HX = BA_HERZ[0], HY = BA_HERZ[1], hk = 1.14 + auf * 0.12 + (o.schlag || 0) * 0.13, HZ = 44 + auf * 6;
    // Leib: Bauch, Brustkorb, Schulterberg
    const leib = (x, y, z) => {
      const ax = Math.abs(x); let d = igBall(x, y - 106, z, 92, 52, 44);
      d = igJoin(d, igBall(x, y - 40, z - 2, 70, 66, 36), 26);
      d = igJoin(d, igCap(ax, y, z, [30, 146, -8, 22], [98, 130, -4, 28]), 16);
      d = igJoin(d, igBall(ax - 49, y - 110, z - 32, 36, 25, 19), 2.4);                                          // Brustmuskeln
      for (let i = 0; i < 3; i++) d = igJoin(d, igBall(ax - 15, y - 74 + i * 24, z - 33 + i * 1.5, 13.6, 11.4, 10), 1.6);      // Bauchmuskeln
      if (ax > 34 && y < 96) d += Math.max(0, Math.sin((y - ax * 0.62) * 0.36)) * 3.4 * Math.min(1, (ax - 34) / 12);      // Sägemuskel
      return d;
    };
    const wunde = (x, y, z) => igBall(x - HX, y - HY + 4, z - 50, 21 + auf * 7, 26 + auf * 4, 26);
    add([[-130, -8, -44], [130, 172, 58]], 2, (x, y, z) => igPut(igCarve(leib(x, y, z), wunde(x, y, z), 2) * 0.76, 'bhaut', 0));
    add([[HX - 19, HY - 30, HZ - 14], [HX + 19, HY + 22, HZ + 15]], 2, (x, y, z) => igPut(baHerz(x - HX, y - HY + 1 + auf * 5, z - HZ, hk) * 0.84, 'bherz', 0));
    // Rippen: greifen von beiden Seiten vor das Herz; zusammengesackt sind sie aufgebogen
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const y0 = HY + 17 - i * 9.4, w = 25 - Math.abs(i - 1.6) * 1.6 + auf * 6, t = dgCurve3([[HX + s * w, y0 + 3, 40], [HX + s * (w - 4 + auf * 12), y0 + 1, 55 + auf * 5], [HX + s * (3.4 + auf * 29), y0 - 3 + auf * 3, 60 + auf * 15]], 6).map((p, j) => vhAt(p, 3 - j * 0.38));
      add(t, 1, (x, y, z) => igPut(igChain(x, y, z, t) * 0.86, 'rippe5', i > 3 ? -0.1 : 0));
    }
    // Ketten, die einst das Herz hielten: quer über den Leib, um die Hüften
    const flaeche = (x, y) => { let z = 66; for (let i = 0; i < 60 && z > 4; i++) { const d = leib(x, y, z); if (d < 2.6) break; z -= Math.max(0.5, d * 0.5); } return [x, y, Math.max(4, z)]; }, SZ = flaeche(0, 58)[2] + 1.6;
    for (const L of [[[-104, 118], [-66, 92], [-34, 70], [0, 58], [44, 34], [82, 8]], [[104, 118], [70, 88], [40, 72], [0, 58], [-42, 36], [-80, 10]]]) baKette(add, dgCurve3(L.map(([x, y]) => [x, y, 0]), 26).map(([x, y]) => flaeche(x, y)), 6.2, 2);
    add([[-9, 48, 30], [9, 68, 62]], 1, (x, y, z) => { const u = Math.abs(x), v = Math.abs(y - 58); igPut(Math.max(Math.max(u, v) - 7.4, Math.abs(z - SZ) - 2.6) * 0.8, Math.hypot(x, y - 59) < 2 || (u < 1.1 && y < 59 && y > 53.4) ? 'ink' : 'jeisen', 0.16); });      // das Schloss, aufgesprengt
    // eiserner Kragen mit Goldrand und Hauern
    add([[-78, 128, -26], [78, 164, 44]], 2, (x, y, z) => {
      const r = Math.hypot(x * 0.62, (z + 4) * 1.2), h = y - 146 + Math.abs(x) * 0.12;
      igPut(Math.max(Math.abs(r - 41 + h * 0.4) - 2.6, Math.abs(h) - 8, 8 - Math.abs(x) * (z > 0 ? 1 : 9)) * 0.62, Math.abs(h) > 5.6 ? 'jgold' : 'jeisen', 0.03);
    });
    for (const s of [-1, 1]) for (const [x, y, z, dx, dy, r] of [[50, 148, 24, 6, 22, 5.4], [63, 146, 10, 12, 25, 6], [38, 148, 32, 3, 16, 4.4]]) { const p = [vhAt([s * x, y, z], r), vhAt([s * (x + dx * 0.4), y + dy * 0.55, z + 3], r * 0.66), vhAt([s * (x + dx), y + dy, z + 2], 0.4)]; add(p, 2, (X, Y, Z) => igPut(igChain(X, Y, Z, p, 4) * 0.84, 'bhorn', -0.04)); }

    // Flügel
    for (const s of [1, -1]) {
      const W = (x, y, z) => [s * x, y, z], w0 = W(48, 134, -34), e1 = W(120, 196, -46), e2 = W(182, 176, -52), tips = [W(212, 92, -50), W(186, 34, -48), W(140, 2, -44)], c = W(84, 20, -36);
      for (const [p, q, a, b] of [[w0, e1, 7, 5.6], [e1, e2, 5.6, 4], ...tips.map((t) => [e2, t, 3.6, 1])]) add([p, q], 8, (x, y, z) => igPut(igCap(x, y, z, vhAt(p, a), vhAt(q, b)) * 0.86, 'bflug', 0.24));
      { const h = [vhAt(e1, 5), vhAt(W(130, 222, -44), 0.5)]; add(h, 2, (x, y, z) => igPut(igChain(x, y, z, h) * 0.86, 'bhorn', -0.06)); }
      for (const [p, q, r] of [[e1, e2, tips[0]], [e2, tips[0], tips[1]], [e2, tips[1], tips[2]], [e2, tips[2], c], [e2, c, w0], [e2, w0, e1]]) add([p, q, r], 2, (x, y, z) => igPut((igSheet(x, y, z, p, q, r, 0.9) + Math.max(0, dmNoise(x * 0.09 + 60, y * 0.09) - 0.74) * 26) * 0.8, 'bflug', -0.03 + (dmNoise(x * 0.06, y * 0.06) - 0.5) * 0.2 + (Math.abs(dmNoise(x * 0.07 + 9, y * 0.1) - 0.5) < 0.02 ? 0.16 : 0)));
    }
    // Haupt
    const S = 2.05, hd = [0, 172 + op * 3, 33], tip = o.tip ?? -0.1, P = igTurn(-tip), Pf = igTurn(tip), Hp = (x, y, z) => { const [a, b] = Pf(x * S, y * S); return [hd[0] - z * S, hd[1] + b, hd[2] + a]; };
    const E = [];
    for (const a of [-13, 19]) for (const b of [-22, 29]) for (const c of [-46, 46]) E.push(Hp(a, b, c));
    add([[-30, 128, 0], [30, 172, 30]], 14, (x, y, z) => igPut(igCap(x, y, z, [0, 140, -4, 30], [0, 166, 22, 19]) * 0.86, 'bhaut', -0.12));
    add(E, 2, (vx, vy, vz) => {
      const [x, y] = P(vz - hd[2], vy - hd[1]), z = -(vx - hd[0]), d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; baHaupt(x / S, y / S, z / S, op, o.matt, 'breit'); igD *= S;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    const scene = bau();
    if (o.punkte) { o.punkte({ auge: Hp(12, -0.2, 4.8), maul: Hp(13, -8, 0), herz: [HX, HY] }); return; }
    const MU = Hp(12, -9, 0), HE = [HX, HY, HZ + 12], glut = (x, y, z, n, Q, r) => { const e = dmV(Q, [x, y, z], -1), d = dmLen(...e); return d > r ? 0 : Math.max(0, dmDot(n, e) / d) * (1 - d / r); }, hell = 0.75 + (o.schlag || 0) * 0.35;
    igRender(G, { scene, near: 80, far: -70, tilt: 0.04, gap: 7, inner: BA_INNEN, paint(x, y, z, n, m, k) {
      const b = azBay(x, y);
      if (m === 'bherz') { const v = baAder(x + 40, y, z, 0.2); return v < 0.03 ? 'Q' : v < 0.055 ? 'O' : 'npqqM'[Math.max(0, Math.min(4, Math.floor(k * 5.4 + (auf > 0.5 ? 0.4 : 0.2) + b * 0.7)))]; }
      const c = baFarbe(x, y, z, n, m, k, b); if (c) return c;
      if (m === 'ink' || m === 'eye' || m === 'glint') return null;
      const w = wunde(x, y, z);
      if (m === 'bhaut' && w < 2 && z < 60 && Math.abs(x) < 40) { const q = Math.hypot(x - HX - 1, (y - HY + 1) * 0.86) / (19 + auf * 3 + (o.schlag || 0) * 3) + b * 0.24 + (dmNoise(x * 0.2 + 5, y * 0.2) - 0.5) * 0.5; return w > 0.6 ? (b > -0.1 ? 'x' : 'o') : q < 0.92 ? 'o' : q < 1.12 ? 'n' : q < 1.36 ? 'm' : 'k'; }
      let g = glut(x, y, z, n, HE, 62) * hell * 1.1; if (op > 0.2) g = Math.max(g, glut(x, y, z, n, MU, 34) * op);
      g += b * 0.2;
      if (m === 'rippe5') return g > 0.8 && k < 0.5 ? 'Q' : null;
      if (g > 0.78) return 'Q'; if (g > 0.55) return 'O'; if (g > 0.4 && k < 0.5) return 'x';
      if (m === 'bhaut') return baGrob(x, y, z, k, b, Math.hypot(x - HX, y - HY));
      return null;
    } });
  }
  FRAMES.baalcolossus = {
    torso: (G, m) => baKoloss(G, { open: 0.1, ...m }), beat: (G, m) => baKoloss(G, { open: 0.1, schlag: 1, ...m }),
    roar: (G, m) => baKoloss(G, { open: 1, schlag: 0.6, tip: 0.02, ...m }),
    stun: (G, m) => baKoloss(G, { matt: true, open: 0.7, auf: 1, tip: -0.34, ...m }), stunbeat: (G, m) => baKoloss(G, { matt: true, open: 0.7, auf: 1, schlag: 1, tip: -0.34, ...m }),
  };

  /* ---- Arm der wahren Gestalt ---- von der Schulter (BA_SCHULTER) zur Faust im Ursprung; dx = Abstand der Faust von der Mitte, hoch = Höhe
     der Faust über dem Boden. Vor allem Muskeln, Eisen und die Ketten, die das Herz hielten */
  function baArm(G, dx, hoch, art) {
    const { add, bau } = baTeile(), P0 = [BA_SCHULTER[0] + 7 - dx, BA_SCHULTER[1] - 2 - hoch, -12], Hd = [0, 0, 0], e = dmV(Hd, P0, -1), d = dmLen(...e), n = dmNorm(e), l = art === 'rest' ? 58 : 84;
    const hh = Math.min(l * 0.96, Math.sqrt(Math.max(200, l * l - d * d / 4))); let sd = [-n[1], n[0], 0]; if (sd[0] < 0) sd = [n[1], -n[0], 0];
    const E = [0, 1, 2].map((i) => P0[i] + e[i] * 0.5 + sd[i] * hh * (art === 's' ? 0.82 : 0.9) + (i === 2 ? 8 : 0));
    const H0 = dmV(Hd, dmNorm(dmV(E, Hd, -1)), 14), u1 = dmNorm(dmV(E, P0, -1)), l1 = dmLen(...dmV(E, P0, -1)), u2 = dmNorm(dmV(H0, E, -1)), l2 = dmLen(...dmV(H0, E, -1)), s2 = dmNorm(dmCross(u2, [0, 0, 1]));
    add([P0, E, H0], 32, (x, y, z) => {
      let q = vhBall(x, y, z, P0, 23);
      q = igJoin(q, igCap(x, y, z, vhAt(P0, 20), vhAt(E, 17)), 6); q = igJoin(q, vhBall(x, y, z, vhMix(P0, E, 0.5), 24), 5);
      q = igJoin(q, igCap(x, y, z, vhAt(E, 18), vhAt(H0, 14)), 4); q = igJoin(q, vhBall(x, y, z, vhMix(E, H0, 0.3), 22), 6);
      const p1 = dmV([x, y, z], P0, -1), v = dmDot(p1, u1) / l1, w1 = Math.atan2(p1[2] + 6, p1[0] * -u1[1] + p1[1] * u1[0]);
      if (v > 0.1 && v < 0.95) q += Math.max(0, 1 - Math.abs(w1 - 1.5 - Math.sin(v * 5) * 0.3) * 6) * 1.4;
      igPut(q * 0.84, 'bhaut', 0);
      const p = dmV([x, y, z], E, -1), u = dmDot(p, u2) / l2, o1 = dmV(p, u2, -u * l2), rr = dmLen(...o1), ph = Math.atan2(o1[2], dmDot(o1, s2));
      igPut(Math.max(rr - 21 + u * 4.6 - Math.abs(Math.sin(ph * 3)) * 0.8, (0.4 - u) * l2, (u - 0.94) * l2) * 0.76, Math.abs(u - 0.67) > 0.235 ? 'jgold' : 'jeisen', 0.02);
    });
    for (const [g, s, l0] of [[0.5, 1, 20], [0.68, 1, 17], [0.86, 1, 13], [0.6, 0, 0]]) if (l0) { const c = vhMix(E, H0, g), a = dmNorm(dmV(dmV(s2, [0, 0, 0]), [0, 0, 1], 0.35)), sg = a[0] > 0 ? 1 : -1, q = [vhAt(dmV(c, a, 14 * sg), 5), vhAt(dmV(c, a, (18 + l0) * sg), 0.5)]; add(q, 2, (x, y, z) => igPut(igChain(x, y, z, q, 4) * 0.86, 'jeisen', 0.12)); }
    // Kette, in Windungen um den Unterarm; ein Ende hängt herab
    const K = []; for (let i = 0; i <= 26; i++) { const g = 0.5 + i / 26 * 0.36, w = i * 0.4, c = vhMix(E, H0, g), r = 22.4 - g * 5; K.push([c[0] + s2[0] * Math.cos(w) * r, c[1] + s2[1] * Math.cos(w) * r, c[2] + Math.sin(w) * r]); }
    baKette(add, K, 5.6, 1.8);
    if (art !== 's') { const c = K[26]; baKette(add, [c, [c[0] + 3, c[1] - 24, c[2] + 2], [c[0] + 2, c[1] - 40, c[2] + 2]], 5, 1.6); }
    // Faust: am Boden auf den Knöcheln, sonst geballt zum Betrachter
    const unten = art === 's', F = (x, y, z) => (unten ? [x, y, z] : [x, y + 2, z]);
    add([[-27, -21, -20], [27, 23, 30]], 2, (x, y, z) => {
      igPut(igBall(x, y - 3, z, 22, 16, 17) * 0.86, 'bhaut', 0);
      for (let i = 0; i < 4; i++) {
        const X = (i - 1.5) * 10.8, a = F(X, 8, 9), b = F(X * 1.04, 3 - (i === 3 ? 1 : 0), 21), c = F(X, -12, 19), q = F(X, -14, 8);
        igPut(igCap(x, y, z, vhAt(a, 6.4), vhAt(b, 6.6)) * 0.86, 'bhaut', 0.05); igPut(igCap(x, y, z, vhAt(b, 6.2), vhAt(c, 5.4)) * 0.86, 'bhaut', 0); igPut(igCap(x, y, z, vhAt(c, 5.2), vhAt(q, 4)) * 0.86, 'bhaut', -0.1);
        igPut(igCap(x, y, z, vhAt(b, 4), vhAt([b[0], b[1] + 4.6, b[2] + 6.4], 0.6)) * 0.84, 'bhorn', -0.04);      // Knöcheldornen
      }
      igPut(Math.max(Math.abs(Math.hypot(y + 5, (z - 19) * 1) - 6.6) - 1, Math.abs(x - 5.4) - 3) * 0.8, 'jgold', 0.08); igPut(igBall(x - 5.4, y + 4, z - 27, 3, 3.4, 2) * 0.84, 'rubin');      // Siegelring
      igPut(igJoin(igCap(x, y, z, [-19, -2, 8, 6.4], [-16, -9, 22, 5.6]), igCap(x, y, z, [-16, -9, 22, 5.6], [-3, -10, 26, 4.4]), 1.6) * 0.86, 'bhaut', 0.06);      // Daumen
    });
    const scene = bau();
    igRender(G, { scene, near: 62, far: -62, tilt: 0.04, gap: 6, inner: BA_INNEN, paint(x, y, z, n, m, k) {
      const b = azBay(x, y), c = baFarbe(x, y, z, n, m, k, b); if (c) return c;
      if (m === 'bhaut') return baGrob(x - P0[0] + 90, y - P0[1] + 130, z, k * 0.94, b, 70);
      return null;
    } });
  }
  const BA_ARM = { r: 150, s: 18 };      // Höhe der Faust in Pixeln je Haltung (js/bossart.js, baalArm)
  FRAMES.baalfist = { rest: (G) => baArm(G, 146, 75, 'rest') };
  for (const a of ['r', 's']) for (let dx = -80; dx <= 220; dx += 20) FRAMES.baalfist[a + (dx < 0 ? 'm' + -dx : dx)] = (G) => baArm(G, dx, BA_ARM[a], a);

  FRAMES.baalpauldron = { iron: (G) => {
    const { add, bau } = baTeile();
    add([[-38, -34, -34], [40, 34, 34]], 2, (x, y, z) => {
      for (let i = 0; i < 4; i++) { const g = i * 11, e = igBall(x + 2 - i * 2.4, y + g * 0.62, z, 33 - i * 0.6, 30 - i, 30), cut = -(y + g) + 9 - x * 0.2; igPut(Math.max(Math.abs(e) - 1.4, cut - 4, i ? y + g - 13 : -99, -x - 30) * 0.74, y + g < 8.4 + x * -0.2 ? 'jgold' : 'jeisen', 0.02); }
      igPut(Math.max(Math.hypot(x + 4, y - 13) - 9.4, Math.abs(z - 30) - 3) * 0.8, 'schwarz');
      igPut((Math.hypot(Math.hypot(x + 4, y - 13) - 9.6, z - 32) - 1.5) * 0.8, 'jgold', 0.08);
    });
    for (const [x, y, z, dx, dy, r] of [[8, 24, 6, 8, 26, 6.6], [24, 14, 8, 22, 18, 6.2], [-14, 25, 4, -4, 20, 5.4], [30, 0, 8, 22, 4, 5]]) { const p = [vhAt([x, y, z], r), vhAt([x + dx * 0.5, y + dy * 0.45, z + 3], r * 0.62), vhAt([x + dx, y + dy, z + 2], 0.4)]; add(p, 2, (X, Y, Z) => igPut(igChain(X, Y, Z, p, 4) * 0.84, 'bhorn', -0.02)); }
    igRender(G, { scene: bau(), near: 50, far: -40, tilt: 0.04, gap: 5, inner: BA_INNEN, paint(x, y, z, n, m, k) { const b = azBay(x, y); if (m === 'schwarz') { const s = baStrich(x + 4, y - 13, BA_SIEGEL.map(([p, q]) => [[p[0] * 0.72, p[1] * 0.72], [q[0] * 0.72, q[1] * 0.72]])); return s < 0.8 ? 'Q' : s < 1.7 ? 'O' : 'z'; } return baFarbe(x, y, z, n, m, k, b); } });
  } };

  /* =========================================================
     Der Wanderhändler (v0.10.35) – als räumliche Form berechnet wie Malakar (igRender). Fußpunkt = Boden, schaut nach rechts;
     x nach vorn, y nach oben, z zum Betrachter. Ein gebeugter Alter in geflickter Kutte mit Schulterfell, Kapuze tief im Gesicht:
     Man sieht nur zwei goldene Augen, eine lange Nase und den Bart. Der Karren (merchantcart) steht für sich, damit er beim Umdrehen
     stehen bleibt; sein Fußpunkt ist der des Händlers. Die Laterne (merchantlamp) hängt am Haken des Stabs (HD_HAKEN, in
     js/render.js als LAMP_HOOK) und pendelt; ihr Ankerpunkt ist der Haken. Stufen: Varianten ashen (Aschenacht), dream (Baals Traum).
     ========================================================= */
  const HD_PAL = {
    k: '#07040a',
    0: '#0d0813', 1: '#1b1222', 2: '#2d2038', 3: '#443150', 4: '#5f486c', 5: '#83698c', 6: '#ad95b0',      // Kutte
    a: '#150c0a', b: '#33201a', c: '#5a3c2a', d: '#87613f', e: '#b48f60', f: '#dcc090',                     // Fell, Sackleinen
    m: '#2a1412', n: '#5c3224', p: '#9c6444', q: '#d8a274',                                                 // Haut
    A: '#3c3840', B: '#76707a', C: '#b2aaae', D: '#ece4dc',                                                 // Bart, Gebein
    s: '#3c2208', t: '#85561a', u: '#d09a34', v: '#ffe694',                                                 // Gold
    S: '#160c0a', T: '#38221a', U: '#664430', V: '#98704c',                                                 // Holz
    z: '#0c0a10', E: '#25222c', F: '#504c5a', X: '#96949e',                                                 // Eisen
    g: '#280a0e', h: '#5c1418', i: '#98282a', j: '#d05a44',                                                 // rotes Tuch
    G: '#0c2a1c', H: '#1e6038', I: '#4caa58', J: '#b8f09a', K: '#1c1a44', L: '#4a4aa0', M: '#9aa8f0',      // Trankglas
    y: '#ffc83a', Y: '#fff4b8', o: '#c8641c', O: '#ff9a34', Q: '#ffe07a', W: '#fffbe0',                     // Augen, Laternenlicht
  };
  const HD_ASHEN = { 0: '#0c0c10', 1: '#1a1a20', 2: '#2c2c34', 3: '#45454e', 4: '#66656e', 5: '#8f8d94', 6: '#c0bcbe',
    a: '#100e10', b: '#28252a', c: '#474248', d: '#6e676a', e: '#9a9292', f: '#c8c0ba', g: '#1c0c0c', h: '#421a16', i: '#702c20', j: '#a85038',
    m: '#241a1a', n: '#4e403c', p: '#867068', q: '#c0a898', y: '#ff8a2a', Y: '#ffe0a0' };
  const HD_DREAM = { 0: '#10030c', 1: '#200818', 2: '#380e2a', 3: '#54163c', 4: '#74244e', 5: '#963c66', 6: '#bc6c88',
    a: '#120818', b: '#261432', c: '#402652', d: '#603e78', e: '#866298', f: '#b492c4', g: '#1a0826', h: '#3a1058', i: '#6a2494', j: '#a858d0',
    m: '#24101e', n: '#523048', p: '#8c5c78', q: '#c898ac', y: '#ff6ac0', Y: '#ffe0f4' };
  for (const t of ['merchant', 'merchantcart', 'merchantlamp']) PAL[t] = HD_PAL;
  VARIANTS.merchant = VARIANTS.merchantcart = { ashen: HD_ASHEN, dream: HD_DREAM };
  VARIANTS.merchantlamp = { ashen: { o: '#a83a14', O: '#f07024', Q: '#ffb050', W: '#ffeccc' }, dream: { o: '#a02a90', O: '#e858c0', Q: '#ffa8e4', W: '#fff0fc' } };
  Object.assign(GRID, { merchant: [110, 90, 46, 82], merchantcart: [130, 100, 90, 92], merchantlamp: [40, 44, 20, 12] });
  Object.assign(IG_RAMP, { krobe: '0123456', kfell: 'abcdef', khaut: 'mnpq', kbart: 'ABCD', kholz: 'STUV', ktuch: 'ghij', ksack: 'bcdef', kgruen: 'GHIJ', kblau: 'KLM' });
  Object.assign(IG_TON, { krobe: [1.12, 0.06, 1, 0.4, 0.06], kfell: [1.05, 0.06, 1, 0, 0], khaut: [1.2, 0.16, 1, 0, 0.2], kbart: [1.15, 0.2, 1, 0, 0.1], kholz: [1.15, 0.1, 1, 0, 0.08],
    ktuch: [1.12, 0.08, 1, 0, 0], ksack: [1.05, 0.08, 1, 0, 0], kgruen: [0.9, 0.18, 1, 0, 0.9], kblau: [0.9, 0.18, 1, 0, 0.9] });
  const HD_INNEN = { 6: '3', 5: '2', 4: '1', 3: '1', 2: '0', 1: '0', f: 'd', e: 'c', d: 'b', c: 'a', b: 'a', q: 'n', p: 'n', n: 'm', D: 'B', C: 'A', B: 'A', v: 't', u: 's', t: 's', V: 'T', U: 'S', T: 'S', X: 'E', F: 'z', E: 'z', j: 'h', i: 'g', h: 'g', J: 'H', I: 'G', H: 'G', M: 'L', L: 'K' };
  const HD_HAKEN = [31, 57];
  const hdFrac = (v) => v - Math.floor(v);

  // Haupt im eigenen Raum (x zum Gesicht, y nach oben, z zur Seite), Halbmesser der Kapuze rund 10
  function hdHaupt(x, y, z, lid, fein = false) {
    const az = Math.abs(z);
    igPut(igBall(x - 0.5, y + 0.5, z, 7.4, 7.6, 6.6) * 0.86, 'ink');
    if (lid < 1) igPut(igBall(x - 7.2, y - 0.8, az - 3, 1.5, 1.35 * (1 - lid * 0.6), 1.7) * 0.86, dmLen(x - 8.4, y - 0.9, az - 3) < 0.9 ? 'glint' : 'eye');
    const nase = igJoin(igCap(x, y, z, [6.6, 0.6, 0, 1.5], [11.6, -3.4, 0, 1.7]), igBall(x - 11.8, y + 3.8, z, 1.9, 1.8, 1.8), 1);
    igPut(igJoin(nase, igBall(x - 6.6, y + 2.8, az - 3.2, 2, 1.5, 2), 1) * 0.86, 'khaut', 0.06);
    if (fein) {      // im Laden: Wangen, Brauen, Warze, Schnurrbart
      igPut((igBall(x - 5.6, y + 1.2, az - 3.6, 2.4, 1.5, 2.2) - Math.sin(y * 5) * 0.08) * 0.84, 'khaut', -0.12); igPut(igCap(x, y, az, [8.3, 2.5, 1, 0.55], [6.8, 3.4, 5, 0.7]) * 0.84, 'kbart', 0.05);
      igPut(vhBall(x, y, z, [12.4, -3, 1.3], 0.5) * 0.84, 'khaut', -0.1); igPut((igCap(x, y, az, [9.4, -5, 0.6, 1.1], [7.4, -7.6, 5, 0.4]) - Math.sin(z * 5) * 0.12) * 0.82, 'kbart', 0.12);
    }
    // Bart: breiter Bausch, in eine Spitze auslaufend
    const bart = igJoin(igBall(x - 7, y + 6.6, z, 4, 3, 4.6), igCap(x, y, z, [9, -8, 0, 3.6], [12.4, -17.5, 0, 0.6]), 2) - Math.sin(z * 2.6 + y * 0.4) * 0.3, str = fein ? Math.sin(z * 4.4 + Math.sin(y * 0.8) * 1.6 + (x - y) * 0.5) : 0;
    igPut((bart - str * 0.16) * 0.82, 'kbart', Math.sin(z * 2.6 + y * 0.4) * 0.14 + (str < -0.55 ? -0.24 : str * 0.1));
    // Kapuze: tief über der Stirn, die Spitze fällt nach hinten
    const c0 = igJoin(igJoin(igBall(x + 1, y - 0.8, z, 10, 10, 9.6), igJoin(igCap(x, y, z, [-3, 5, 0, 7], [-11, 9, 0, 3.8]), igCap(x, y, z, [-11, 9, 0, 3.8], [-17.5, 3.4, 2, 1.2]), 2), 4), igCap(x, y, z, [-2, -5, 0, 9], [-4, -11, 0, 9.6]), 4);
    const rim = x - 3.6 + Math.max(0, -y - 1) * 0.42 - Math.max(0, y - 2) * 0.72, falte = Math.sin(Math.atan2(y - 1, x + 3) * 6 + az * 0.4) * 0.4;
    igPut(Math.max(c0 - falte, -(c0 + 1.5), rim, -y - 11) * 0.74, c0 < -0.8 ? 'ink' : 'krobe', rim > -1.6 ? 0.2 : falte * 0.2);
  }

  // Arme: weite Ärmel, knochige Hände
  const hdArm = (add, S, H, bieg, tn) => {
    const e = dmV(H, S, -1), d = dmLen(...e) || 1, n = dmNorm(e), hh = Math.min(9, Math.sqrt(Math.max(4, 144 - d * d / 4))), sd = dmNorm(dmCross(n, [0, 0, 1])), E = [0, 1, 2].map((i) => S[i] + e[i] * 0.5 + sd[i] * hh * bieg), u2 = dmNorm(dmV(H, E, -1)), l2 = dmLen(...dmV(H, E, -1));
    add([S, E, H], 9, (x, y, z) => {
      igPut(igCap(x, y, z, vhAt(E, 1.9), vhAt(H, 1.6)) * 0.86, 'khaut', tn);
      const f1 = Math.sin((x - y) * 0.9) * 0.35;
      igPut((igCap(x, y, z, vhAt(S, 5.6), vhAt(E, 4.6)) - f1) * 0.8, 'krobe', tn + f1 * 0.24);
      const p = dmV([x, y, z], E, -1), u = dmDot(p, u2), rr = dmLen(p[0] - u2[0] * u, p[1] - u2[1] * u, p[2] - u2[2] * u), R = 4 + Math.max(0, u / l2) * 2.2 + Math.max(0, -(p[1] - u2[1] * u) / 6) * Math.max(0, u / l2) * 1.5;
      igPut(Math.max(rr - R - f1, -(rr - R + 1.3 + Math.max(0, l2 * 0.4 - u)), -u - 2, u - l2 * 0.76) * 0.7, rr < R - 0.8 ? 'ink' : 'krobe', l2 * 0.76 - u < 1.4 ? 0.14 : tn + f1 * 0.24);
    });
    return u2;
  };
  const hdFinger = (add, P, u, v, griff) => {
    const f = [], w = dmCross(u, v), p = (a, b, c) => [0, 1, 2].map((i) => P[i] + u[i] * a + v[i] * b + w[i] * c);
    for (let i = 0; i < 4; i++) f.push(griff ? [p(-1, (i - 1.5) * 1.7, 2.2), p(1.8, (i - 1.5) * 1.7, 2.2), p(2.4, (i - 1.5) * 1.7, 0)] : [p(1.2, 0, (i - 1.5) * 1.3), p(3.6, 0.2, (i - 1.5) * 1.7), p(5.6, 1.5, (i - 1.5) * 1.9)]);
    if (!griff) f.push([p(-0.4, 0.6, 1.8), p(1.4, 2.2, 2.8), p(3, 3.2, 2.4)]);
    add([P, ...f.flat()], 2, (x, y, z) => { igPut(vhBall(x, y, z, P, 2.1) * 0.86, 'khaut', 0.06); for (const q of f) { igPut(igCap(x, y, z, vhAt(q[0], 0.95), vhAt(q[1], 0.85)) * 0.88, 'khaut', 0.14); igPut(igCap(x, y, z, vhAt(q[1], 0.85), vhAt(q[2], 0.55)) * 0.88, 'khaut', 0.08); } });
  };
  const hdQuader = (x, y, z, a, b, r = 0.4) => { const c = [0, 1, 2].map((i) => [x, y, z][i] - (a[i] + b[i]) / 2), h = [0, 1, 2].map((i) => Math.abs(b[i] - a[i]) / 2 - r), q = [0, 1, 2].map((i) => Math.abs(c[i]) - h[i]); return dmLen(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  const hdSack = (add, cx, cy, cz, r, tn) => add([[cx, cy, cz], [cx, cy + r, cz]], r * 1.3, (x, y, z) => igPut((igJoin(igBall(x - cx, y - cy, z - cz, r, r * 0.95, r * 0.9), igCap(x, y, z, [cx, cy + r * 0.8, cz, r * 0.26], [cx + 1, cy + r * 1.3, cz, r * 0.34]), 1.6) - Math.sin((x - cx) * 1.3 + y * 0.3) * 0.25) * 0.82, 'ksack', tn + Math.sin((x - cx) * 1.3 + y * 0.3) * 0.08));
  const hdKrug = (add, cx, r, m, tn = 0, boden = 29, cz = 12) => { const y0 = boden + r; add([[cx, y0, cz], [cx, y0 + r * 2, cz]], r * 1.2, (x, y, z) => { igPut(igJoin(igBall(x - cx, y - y0, z - cz, r, r, r), igCap(x, y, z, [cx, y0 + r, cz, r * 0.42], [cx, y0 + r * 1.6, cz, r * 0.4]), 0.8) * 0.84, m, tn); igPut(Math.max(Math.hypot(x - cx, z - cz) - r * 0.46, Math.abs(y - y0 - r * 1.8) - r * 0.3) * 0.84, 'kholz', 0.2); }); };
  /** o: { atem (0…1), kopf [dx, dy], neig (Haupt nickt, rad), hand [x, y, z] der freien Hand, bieg (Ellbogen), offen (Handfläche nach oben), muenze (Münzen in der Hand: 0 keine), lid } */
  function haendler(G, o = {}) {
    const { add, bau } = baTeile(), at = o.atem || 0, up = at * 1.1, sh = [1, 36 + up], hd = [8.6 + (o.kopf ? o.kopf[0] : 0), 43.6 + up + (o.kopf ? o.kopf[1] : 0)];
    // Kutte: weiter Kegel, vorn übereinandergeschlagen, Saum in Fetzen
    const ax = (y) => -1.5 + (y / 38) ** 1.6 * 3, rad = (y) => (y < 21 ? 13.6 - y * 0.2 : 9.4 + Math.sin((y - 21) / 17 * Math.PI) * 1.4);
    add([[-17, 0, 14], [16, 42 + up, -14]], 1, (x, y, z) => {
      const dx = x - ax(Math.min(y, 38)), ph = Math.atan2(z, dx), r = Math.hypot(dx, z * 1.06), k = Math.max(0, 1 - y / 24), fa = Math.sin(ph * 8 + Math.sin(y * 0.12) * 1.2) * (0.25 + k * 0.85);
      const saum = 1.4 + dmNoise(ph * 3.2 + 20, 4) * 2.6 + Math.max(0, Math.sin(ph * 11)) * 1.2, R = rad(Math.min(y, 38)) + fa;
      const nah = Math.abs(ph - 0.62 - y * 0.012) * r;      // Kante des Umschlags
      igPut(Math.max(r - R, y - 38 - up, saum - y) * 0.66, 'krobe', nah < 0.7 && y < 34 ? -0.26 : fa * 0.16 + (y < saum + 1.8 ? -0.12 : 0));
    });
    add([[-7, 0, 4], [12, 5, -8]], 3, (x, y, z) => { for (const [fx, fz] of [[5.4, 6], [1.4, -5]]) igPut(igJoin(igBall(x - fx, y - 1.8, z - fz, 5.4, 2.4, 2.7), igBall(x - fx - 4.6, y - 2, z - fz, 2, 2, 2), 1) * 0.84, 'kholz', -0.08); });
    // Buckel und Schulterfell in zwei zottigen Lagen
    const BU = [-5, 34 + up, 0];
    add([BU, sh], 15, (x, y, z) => {
      const c = igJoin(igBall(x - BU[0], y - BU[1], z, 9.4, 8.6, 10.6), igBall(x - sh[0] - 2, y - sh[1] + 1, z, 9.4, 6.4, 11.6), 4), ph = Math.atan2(z, x - 0.5), t = Math.abs(hdFrac(ph * 2.3 + (y > 32 + up ? 0.5 : 0)) - 0.5) * 2;
      const zott = Math.sin(ph * 21 + y * 0.5) * 0.35, unt = 26 + up + t * 4.6, mitte = Math.abs(y - 33 - up - t * 3) < 0.7;
      igPut(Math.max(c - 1.1 - zott, unt - y) * 0.7, 'kfell', mitte ? -0.24 : zott * 0.3 + (y - unt < 1.4 ? -0.1 : 0.02));
    });
    add([[9, 33 + up, 9]], 4, (x, y, z) => { const r = Math.hypot(x - 8.6, y - 33 - up, z - 9.4); igPut((r - 2.3) * 0.84, r < 9 && Math.hypot(x - 9.2, y - 33.4 - up) < 0.9 ? 'ink' : 'jgold', 0.08); });      // Fibel
    // Gürtel mit Schnalle, Geldkatze, Schlüsselring und Schriftrollen
    add([[-13, 17, 13], [13, 23, -13]], 1, (x, y, z) => { const dx = x - ax(20), r = Math.hypot(dx, z * 1.06), ph = Math.atan2(z, dx); igPut(Math.max(Math.abs(r - 11) - 0.9, Math.abs(y - 20.4) - 1.5) * 0.76, Math.abs(ph - 0.75) < 0.17 ? 'jgold' : 'kholz', Math.abs(ph - 0.75) < 0.17 ? 0.1 : Math.sin(ph * 26) * 0.08); });
    add([[1, 15, 13]], 6, (x, y, z) => {
      igPut(igJoin(igBall(x - 1, y - 14.2, z - 12, 4.1, 4.4, 3.6), igCap(x, y, z, [1, 18, 11.6, 1.6], [1, 20, 11, 1.2]), 1.4) * 0.84, 'ksack', 0.06 + Math.sin((x - 1) * 1.6 + y * 0.3) * 0.1);
      igPut(Math.max(Math.abs(Math.hypot(x - 1, z - 11.8) - 2.1) - 0.5, Math.abs(y - 17.9) - 0.6) * 0.8, 'jgold', 0.1);
    });
    add([[-7, 15, 10]], 6, (x, y, z) => { const r = Math.hypot(x + 7.4, y - 15.4); igPut((Math.hypot(r - 2.8, z - 10.6) - 0.55) * 0.84, 'jgold', 0.05); for (const [a, l] of [[-0.4, 5], [0.1, 6.4], [0.6, 4.6]]) igPut(igCap(x, y, z, [-7.4 + a * 3, 12.6, 10.8, 0.55], [-7.4 + a * 5, 12.6 - l, 11, 0.8]) * 0.84, 'jeisen', 0.16); });

    // Stab: knorrig, oben zum Haken gebogen
    const stab = dgCurve3([[20, 0, 1], [20.6, 20, 1], [19.6, 40, 1], [20.4, 54, 1], [23, 61.5, 1], [28, 62.6, 1], [31, 60, 1]], 5).map((p, i) => vhAt([p[0] + Math.sin(i * 1.7) * 0.4, p[1], p[2]], 1.5 - i * 0.022));
    add(stab, 2, (x, y, z) => igPut((igChain(x, y, z, stab) - Math.sin(y * 0.8 + x) * 0.16) * 0.82, 'kholz', 0.05 + Math.sin(y * 0.8 + x) * 0.1));
    add([[20, 0, 1], [20, 53, 1]], 3, (x, y, z) => { for (const [q, r] of [[1.4, 2.1], [45, 2.1], [48, 2.1]]) igPut(Math.max(Math.hypot(x - 20, z - 1) - r, Math.abs(y - q) - (q < 5 ? 1.8 : 0.7)) * 0.78, q < 5 ? 'jeisen' : 'jgold', 0.08); });
    add([[31, 59, 1]], 3, (x, y, z) => igPut((Math.hypot(Math.hypot(x - 31, y - 58.4) - 1.4, z - 1) - 0.5) * 0.84, 'jeisen', 0.2));
    // Glücksbringer am Stab: ein Zahn und eine Feder
    add([[18, 43, 3], [16, 33, 4]], 3, (x, y, z) => { igPut(igCap(x, y, z, [18.6, 45, 2.6, 0.4], [17.4, 39, 4, 0.4]) * 0.84, 'kholz', 0.1); igPut(igCap(x, y, z, [17.4, 39, 4, 1.2], [16.4, 34.6, 4, 0.3]) * 0.84, 'kbart', 0.1); });
    const HF = [19.6, 30 + up * 0.5, 2.4];
    hdArm(add, [5, 34 + up, -5], HF, -0.6, -0.04); hdFinger(add, HF, [0.8, 0, 0.6], [0, 1, 0], true);

    // freie Hand
    const HB = o.hand || [6, 24.5, 14.5], SB = [-3, 34 + up, 11], uB = hdArm(add, SB, HB, o.bieg ?? -0.6, 0.03);
    if (o.offen) hdFinger(add, HB, dmNorm([uB[0], uB[1] * 0.3, uB[2]]), [0, 1, 0], false); else hdFinger(add, HB, dmNorm([0.8, -0.1, 0.4]), [0, 1, 0], false);
    if (o.muenze) for (const [cx, cy] of o.muenze) add([[HB[0] + cx, HB[1] + cy, HB[2] + 1]], 3, (x, y, z) => igPut(Math.max(Math.hypot(x - HB[0] - cx, y - HB[1] - cy) - 1.9, Math.abs(z - HB[2] - 1) - 0.8) * 0.8, 'jgold', 0.2));

    // Haupt, zum Betrachter gedreht
    const HS = 0.92, yw = 0.62, ch = Math.cos(yw), sn = Math.sin(yw), P = igTurn(-(o.neig || 0) + 0.1), lid = o.lid || 0;
    add([[hd[0] - 16, hd[1] - 16, -14], [hd[0] + 15, hd[1] + 15, 16]], 1, (vx, vy, vz) => {
      const px = vx - hd[0], pz = vz - 2, [x, y] = P(px * ch + pz * sn, vy - hd[1]), z = -px * sn + pz * ch, d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; hdHaupt(x / HS, y / HS, z / HS, lid); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    const scene = bau();
    igRender(G, { scene, near: 32, far: -26, tilt: 0.05, ground: true, gap: 3, inner: HD_INNEN, paint: (x, y, z, n, m, k) => {
      if (m === 'krobe' && y < 30) {      // Flicken mit Nähten
        for (const [fx, fy, w, h, r] of [[8.4, 8, 2.8, 3, 0.15]]) {
          const u = (x - fx) + (y - fy) * r, v = (y - fy) - (x - fx) * r; if (z < 2 || Math.abs(u) > w || Math.abs(v) > h) continue;
          if (Math.abs(u) > w - 0.9 || Math.abs(v) > h - 0.9) return Math.round(u + v) & 1 ? 'e' : null;
          return 'ghij'[Math.max(0, Math.min(3, Math.floor(k * 5.4 + azBay(x, y) * 0.8)))];
        }
      }
      return null;
    } });
  }
  FRAMES.merchant = {};
  for (let i = 0; i < 4; i++) FRAMES.merchant['idle' + i] = (G) => haendler(G, { atem: [0, 0.5, 1, 0.5][i], kopf: [0, [0, 0, 0.4, 0.4][i]] });
  FRAMES.merchant.blink = (G) => haendler(G, { lid: 1 });
  FRAMES.merchant.count0 = (G) => haendler(G, { neig: -0.22, kopf: [0, -0.6], hand: [12, 28, 15], offen: true, muenze: [[4, 2.4]] });
  FRAMES.merchant.count1 = (G) => haendler(G, { neig: -0.12, kopf: [0, -0.2], hand: [12, 28.6, 15], offen: true, muenze: [[4, 9]] });
  FRAMES.merchant.offer0 = (G) => haendler(G, { atem: 0.4, neig: 0.08, hand: [-19, 31, 12], bieg: 0.5, offen: true });
  FRAMES.merchant.offer1 = (G) => haendler(G, { atem: 0.9, neig: 0.12, hand: [-20, 33, 12], bieg: 0.5, offen: true });

  // Karren mit Plane; x von −64 bis −14, die Deichsel ruht vorn auf einer Stütze
  function haendlerKarren(G) {
    const { add, bau } = baTeile(), X0 = -61, X1 = -19, XM = -40;
    const holz = (a, b, tn = 0, m = 'kholz') => add([a, b], 1.5, (x, y, z) => igPut(hdQuader(x, y, z, a, b) * 0.86, m, tn + Math.sin((Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? y * 1.7 + x * 0.12 : x * 1.7 + y * 0.12)) * 0.07));
    // Kasten: Boden, drei Bretter je Seite, Eisenbänder
    holz([X0, 15, -12], [X1, 17.4, 12], -0.1);
    for (const z of [11, -13]) for (let i = 0; i < 3; i++) holz([X0 - 1, 17.6 + i * 3.7, z], [X1 + 1, 20.9 + i * 3.7, z + 2], [0.02, 0.1, -0.03][i]);
    holz([X0 - 1.6, 16, -12], [X0 + 0.4, 28, 12], -0.05); holz([X1 - 0.4, 16, -12], [X1 + 1.6, 28, 12], 0.06);
    for (const x of [X0 + 3, XM, X1 - 3]) add([[x, 15, 14], [x, 29, 14]], 3, (px, y, z) => { igPut(hdQuader(px, y, z, [x - 1.2, 15.6, 12.4], [x + 1.2, 28.8, 13.8]) * 0.86, 'jeisen', 0); for (const h of [17.6, 26.8]) igPut(igBall(px - x, y - h, z - 13.8, 0.9, 0.9, 0.8) * 0.86, 'jeisen', 0.34); });
    // Räder mit Speichen, Eisenreif und Nabe
    for (const [z0, tn] of [[16, 0.04], [-16, -0.16]]) add([[XM - 13, 0, z0 - 2], [XM + 13, 26, z0 + 2]], 1, (x, y, z) => {
      const u = x - XM, v = y - 12.6, r = Math.hypot(u, v), w = z - z0, a = Math.atan2(v, u) + 0.2, i = Math.round(a / (Math.PI / 4)), q = Math.abs(a - i * Math.PI / 4) * r;
      igPut(Math.max(Math.abs(r - 10.6) - 1.3, Math.abs(w) - 1.4) * 0.82, 'kholz', tn + 0.06); igPut(Math.max(Math.abs(r - 12.3) - 0.6, Math.abs(w) - 1.6) * 0.82, 'jeisen', tn + 0.1);
      igPut(Math.max(q - 0.95, r - 10, Math.abs(w) - 0.9) * 0.8, 'kholz', tn + 0.08); igPut(Math.max(r - 3.1, Math.abs(w) - 2.2) * 0.84, 'kholz', tn - 0.04); igPut(igBall(u, v, w - Math.sign(z0) * 2.2, 1.6, 1.6, 1.3) * 0.84, 'jeisen', 0.3);
    });
    // Deichsel und Stütze
    for (const z of [8, -8]) { const p = [[X1, 18.6, z, 1.5], [X1 + 9, 19, z, 1.4], [X1 + 15, 21, z * 0.9, 1.2]]; add(p, 2, (x, y, zz) => igPut(igChain(x, y, zz, p) * 0.84, 'kholz', z > 0 ? 0.08 : -0.12)); }
    add([[X1 + 3, 0, 8], [X1 + 1, 18, 8]], 3, (x, y, z) => igPut(igCap(x, y, z, [X1 + 1, 18, 8, 1.2], [X1 + 3.4, 1, 8, 1]) * 0.84, 'kholz', 0));
    // Pfosten und Plane: geflicktes Tuch, in der Mitte durchhängend, mit Zacken und Münzen am Rand
    for (const [x, z] of [[X0, 11], [X1, 11], [X0, -11], [X1, -11]]) holz([x - 1, 26, z - 1], [x + 1, 60, z + 1], z > 0 ? 0.06 : -0.14);
    const dach = (x, z) => { const u = (x - XM) / 25; return 58.6 + u * u * 3.4 + (1 - (z / 16) ** 2) * 6 + Math.sin(x * 0.5) * 0.35; };
    add([[X0 - 5, 47, -17], [X1 + 5, 71, 17]], 1, (x, y, z) => {
      const zz = Math.max(-15, Math.min(15, z)), xx = Math.max(X0 - 4, Math.min(X1 + 4, x)), h = dach(xx, zz), aus = Math.max(Math.abs(x - XM) - 25, Math.abs(z) - 15), bahn = Math.floor((x - X0 + 4) / 7.15);
      igPut(Math.max(Math.abs(y - h) - 0.9, aus) * 0.7, bahn & 1 ? 'ktuch' : 'ksack', -0.3 + (dmNoise(x * 0.3 + 4, z * 0.3 + 9) - 0.5) * 0.36);
      // Behang vorn und hinten
      const g = hdFrac((x - X0 + 4) / 7.15), za = 7.4 - Math.abs(g - 0.5) * 7, y0 = dach(xx, 15);
      igPut(Math.max(Math.abs(Math.abs(z) - 15.2 - Math.sin(x * 0.9) * 0.3) - 0.7, y - y0 - 0.6, y0 - za - y, Math.abs(x - XM) - 25) * 0.66, bahn & 1 ? 'ktuch' : 'ksack', -0.12 + Math.sin(x * 0.9) * 0.1 + (dmNoise(x * 0.4 + 2, y * 0.4) - 0.5) * 0.3);
    });
    for (let i = 0; i < 7; i++) { const x = X0 - 4 + (i + 0.5) * 7.15, y = dach(x, 15) - 8.4; add([[x, y, 15.6]], 2.4, (a, b, c) => igPut(Math.max(Math.hypot(a - x, b - y) - 1.3, Math.abs(c - 15.6) - 0.6) * 0.84, 'jgold', 0.12)); }

    // Ladung: Säcke, Truhe, Fass mit Klingen, Krüge auf dem Rand
    hdSack(add, -54, 32, 2, 7, 0.02); hdSack(add, -47.6, 30.4, 6, 5.6, 0.1);
    add([[-41, 27, -4], [-25, 40, 9]], 2, (x, y, z) => {      // Truhe, einen Spalt offen, Gold quillt hervor
      const u = x + 33, band = Math.abs(Math.abs(u) - 5) < 1.1, v = hdQuader(x, y, z, [-40.6, 25, -4], [-25.4, 32.6, 8.6]), [a, b] = igTurn(-0.32)(z + 4, y - 34.4), dk = Math.max(Math.hypot((a - 6) * 0.9, b) - 5.8, -b, Math.abs(u) - 7.6);
      igPut(v * 0.84, band ? 'jgold' : 'kholz', band ? 0 : 0.1 + Math.sin(y * 2) * 0.05); igPut(dk * 0.8, band ? 'jgold' : 'kholz', band ? 0.06 : 0.12);
      igPut((igBall(u, y - 32.6, z - 5, 6.8, 2.4, 4) - Math.sin(x * 2.1) * Math.sin(z * 2.3 + y) * 0.4) * 0.8, 'jgold', 0.18 + Math.sin(x * 2.7 + y * 3) * 0.14);
      igPut(Math.max(Math.hypot(u, y - 30) - 1.7, Math.abs(z - 9) - 0.6) * 0.84, Math.hypot(u, y - 29.8) < 0.8 ? 'ink' : 'jgold', 0.14);
    });
    hdKrug(add, -23.4, 2.7, 'kgruen'); hdKrug(add, -58, 2.5, 'kblau', 0.04);
    // unter der Plane: Kette, Schädel, Kelle, Hörnchen und zwei Klingen
    const schnur = (x, y1, z = 9) => add([[x, 58, z], [x, y1, z]], 1.4, (a, b, c) => igPut(igCap(a, b, c, [x, 58, z, 0.45], [x, y1, z, 0.45]) * 0.84, 'kholz', 0.1));
    schnur(-54, 50); baSchaedel(add, [-54, 47, 9], 2.9, 0.3, 0.06);
    schnur(-28, 50); add([[-28, 49, 9], [-28, 40, 9]], 4, (x, y, z) => { igPut(Math.max(Math.abs(Math.hypot(x + 28, y - 46.4) - 3) - 0.8, Math.abs(z - 9) - 0.7) * 0.84, 'jgold', 0.1); igPut(igBall(x + 28, y - 42.4, z - 9, 1.4, 1.7, 1.2) * 0.84, 'ktuch', 0.4); });
    for (const [x, l, tn] of [[-45.6, 13, 0.1], [-41, 15.4, 0.2]]) add([[x, 57, 8], [x, 40, 8]], 4, (a, b, c) => { const u = a - x, v = 55 - b; igPut(Math.max(Math.abs(u) - 1.7 * Math.min(1, (l + 3 - v) / 4), Math.abs(c - 8) - 0.7 + Math.abs(u) * 0.3, 3 - v, v - l - 3) * 0.74, 'jeisen', tn + (u > 0 ? 0.24 : 0)); igPut(Math.max(Math.abs(u) - 3, Math.abs(v - 2.4) - 0.8, Math.abs(c - 8) - 1) * 0.84, 'jgold', 0.1); igPut(igCap(a, b, c, [x, 58, 8, 0.9], [x, 53, 8, 0.9]) * 0.84, 'kholz', 0); });
    const fz = 9; add([[-37, 57, fz], [-34, 44, fz]], 4, (x, y, z) => { const p = [[-36, 56, fz, 0.5], [-35.4, 49, fz, 2.3], [-33.4, 45, fz, 1.2], [-31, 44.4, fz, 0.4]]; igPut(igChain(x, y, z, p, 5) * 0.8, 'kbart', -0.04); });
    igRender(G, { scene: bau(), near: 26, far: -26, tilt: 0.12, ground: true, gap: 3, inner: HD_INNEN });
  }
  FRAMES.merchantcart = { rest: (G) => haendlerKarren(G) };

  // Laterne: Ankerpunkt = Haken; Eisenkorb mit Dach, dahinter die Flamme
  function haendlerLaterne(G, o = {}) {
    const { add, bau } = baTeile(), K = o.K || 1;
    add([[0, 1, 0], [0, -4, 0]], 2, (x, y, z) => { igPut((Math.hypot(Math.hypot(x, y + 1.4) - 1.5, z) - 0.55) * 0.84, 'jeisen', 0.2); });
    add([[-7, -21, -7], [7, -3, 7]], 1, (x, y, z) => {
      const r = Math.hypot(x, z), a = Math.atan2(z, x) + 0.3, i = Math.round(a / (Math.PI / 3)), q = Math.abs(a - i * Math.PI / 3) * r;
      igPut(Math.max(r - 1 - Math.max(0, -y - 3) * 1.3, y + 2.8, -y - 7.4) * 0.66, 'jeisen', 0.08); igPut(Math.max(r - 6.2, Math.abs(y + 7.6) - 0.7) * 0.8, 'jgold', 0);
      igPut(Math.max(r - 5.4, Math.abs(y + 18.4) - 1.1) * 0.8, 'jeisen', 0.12); igPut(igBall(x, y + 20, z, 2, 1.4, 2) * 0.8, 'jgold', 0);
      igPut(Math.max(q - 0.65, Math.abs(r - 5) - 0.6, Math.abs(y + 13) - 5.4) * 0.76, 'jeisen', 0.14); igPut(Math.max(r - 4.2, Math.abs(y + 13) - 5) * 0.8, 'licht');
    });
    const form = bau(), scene = (x, y, z) => form(x / K, y / K, z / K) * K;
    igRender(G, { scene, near: 10 * K, far: -10 * K, tilt: 0.08, gap: 3 * K, inner: HD_INNEN, paint: (vx, vy, vz, n, m) => {
      if (m !== 'licht') return null;
      const x = vx / K, y = vy / K;
      const f = o.f || 0, u = x - Math.sin((y + 18) * 0.5 + f) * 0.5, d = Math.hypot(u * 1.5, (y + 14.2) * (y > -14.2 ? 0.55 - f * 0.08 : 1)) + azBay(vx, vy) * 1.3;
      return d < 1.5 ? 'W' : d < 3 ? 'Q' : d < 4.6 ? 'O' : 'o';
    } });
  }
  FRAMES.merchantlamp = { lit0: (G) => haendlerLaterne(G), lit1: (G) => haendlerLaterne(G, { f: 1.6 }) };

  /* ---- Der Stand im Laden (drawShop in js/render.js) ---- drei Bögen mit gemeinsamem Ankerpunkt (Mitte der Unterkante), 134 × 154
     Pixel: merchantstall (back: Waren am Balken, front: Theke, Pfosten und Plane), dazwischen merchantbust, dazu merchantglim, die große
     Laterne am Balken (Ankerpunkt = Haken, HD_BALKEN). Die Laterne beleuchtet alles (hdLampe) */
  const HD_BALKEN = [44, 131], HD_FLAMME = [44, 97, 26];
  for (const t of ['merchantstall', 'merchantbust', 'merchantglim']) PAL[t] = HD_PAL;
  VARIANTS.merchantstall = VARIANTS.merchantbust = { ashen: HD_ASHEN, dream: HD_DREAM };
  VARIANTS.merchantglim = VARIANTS.merchantlamp;
  Object.assign(GRID, { merchantstall: [134, 154, 67, 154], merchantbust: [134, 154, 67, 154], merchantglim: [70, 90, 35, 12] });
  // Malt k mit dem Licht der Laterne neu: Umgebung gedämpft, zur Flamme hin hell. x, y, z in Bildpunkten
  const hdLampe = (x, y, z, n, m, k, dunkel = 0.62) => {
    const R = IG_RAMP[m]; if (!R) return null;
    const e = [HD_FLAMME[0] - x, HD_FLAMME[1] - y, HD_FLAMME[2] - z], d = dmLen(...e), l = Math.max(0, dmDot(n, e) / d + 0.12) * Math.min(1.15, 46 / (d + 14));
    return R[Math.max(0, Math.min(R.length - 1, Math.floor(Math.max(0, Math.min(0.999, k * dunkel + l * 0.62 * (0.5 + k * 0.7))) * R.length + azBay(x, y) * 0.75)))];
  };

  /** Brustbild hinter der Theke. o: { atem, lid (0 offen … 1 zu), neig, hoch (rechte Hand hebt eine Münze, 0…1) } */
  function haendlerBild(G, o = {}) {
    const K = 2.45, { add, bau } = baTeile(), up = (o.atem || 0) * 0.42, ho = o.hoch || 0, HD = [1.4, 35 + up, 5];
    // Leib und Buckel
    add([[-20, 4, -12], [18, 30 + up, 10]], 1, (x, y, z) => {
      const fa = Math.sin(x * 0.8 + Math.sin(y * 0.3) * 1.4) * 0.35, c = igJoin(igBall(x + 1, y - 14 - up * 0.6, z + 1, 15.4, 14.6, 8.6), igBall(x + 1, y - 22 - up, z, 14, 6, 7.6), 4);
      igPut((c - fa) * 0.76, 'krobe', Math.abs(x - 2.6 - (y - 20) * 0.12) < 0.42 && z > 4 ? -0.3 : fa * 0.24);
    });
    add([[-22, 16, -16], [20, 41, 12]], 1, (x, y, z) => {      // Schulterfell über dem Buckel, drei Lagen
      const c = igJoin(igBall(x + 9.6, y - 28 - up, z + 5.4, 11.4, 10.4, 9.4), igBall(x, y - 24 - up, z + 0.4, 17, 6.4, 9), 4), sx = x * 0.42 + Math.sin(y * 0.7) * 0.12, lag = hdFrac((y + Math.abs(hdFrac(sx + Math.floor(y / 3.6) * 0.5) - 0.5) * 3.2) / 3.6), t = Math.abs(hdFrac(sx) - 0.5) * 2, zo = (dmNoise(x * 1.5 + y * 0.5, y * 0.32 + 7) - 0.5) * 0.7;
      igPut(Math.max(c - 0.7 - zo - (1 - lag) * 0.5, 18.4 + up + t * 3 + Math.abs(x) * 0.08 - y) * 0.7, 'kfell', (lag < 0.16 ? -0.2 : lag > 0.62 ? 0.1 : 0) + zo * 0.6);
    });
    add([[8.2, 23.6 + up, 9.4]], 4, (x, y, z) => { const u = x - 8.2, v = y - 22.6 - up, r = Math.hypot(u, v); igPut(Math.max(r - 2.5, Math.abs(z - 9.4) - 0.9 + r * 0.16) * 0.84, r < 0.9 ? 'ktuch' : 'jgold', r < 0.9 ? 0.5 : Math.abs(r - 1.7) < 0.3 ? -0.3 : 0.1); });
    // Kette mit Münzen über der Brust
    const kt = dgCurve3([[-9, 25 + up, 8.4], [-4, 18.4 + up, 10.4], [2.6, 17.4 + up, 10.6], [7.4, 22 + up, 9.8]], 7);
    kt.forEach((p, i) => add([p], 1.8, (x, y, z) => igPut(Math.max(Math.hypot(x - p[0], y - p[1]) - (i % 3 === 1 ? 1.25 : 0.62), Math.abs(z - p[2]) - 0.5) * 0.84, 'jgold', i % 3 === 1 ? 0.12 : -0.1)));
    // Arme: die eine Hand liegt auf dem Gold, die andere hebt eine Münze
    const HL = [-12.4, 16.2, 13.4], HR = [15.4 + ho * 3.2, 17.8 + ho * 7.2, 13];
    hdArm(add, [-14.4, 23 + up, 1], HL, -0.5, 0.02); hdArm(add, [14, 23 + up, 1], HR, 0.55, 0.02);
    hdFinger(add, HL, dmNorm([0.72, -0.34, 0.6]), dmNorm([0.36, 0.93, 0.1]), false);
    hdFinger(add, HR, dmNorm([-0.5, 0.62, 0.6]), dmNorm([0.6, 0.76, -0.2]), false);
    const MZ = [HR[0] - 3, HR[1] + 5.4, HR[2] + 3.4];
    add([MZ], 3, (x, y, z) => { const r = Math.hypot(x - MZ[0], y - MZ[1]); igPut(Math.max(r - 2.1, Math.abs(z - MZ[2] - (x - MZ[0]) * 0.3) - 0.45) * 0.8, 'jgold', Math.abs(r - 1.55) < 0.22 ? -0.2 : 0.16); });
    for (const [H, a] of [[HL, 1], [HR, 2]]) add([H], 5, (x, y, z) => { const p = [H[0] + (a === 1 ? 2 : -0.6), H[1] + (a === 1 ? -0.4 : 1.4), H[2] + 2.6]; igPut((Math.hypot(Math.hypot(x - p[0], y - p[1]) - 1.05, z - p[2]) - 0.36) * 0.84, 'jgold', 0.12); });      // Ringe
    // Haupt, fast dem Betrachter zugewandt
    const HS = 1.13, yw = 0.98, ch = Math.cos(yw), sn = Math.sin(yw), P = igTurn(-(o.neig || 0) + 0.06), lid = o.lid ?? 0.34;
    const kopf = (vx, vy, vz) => { const px = vx - HD[0], pz = vz - HD[2], [x, y] = P(px * ch + pz * sn, vy - HD[1]); return [x / HS, y / HS, (-px * sn + pz * ch) / HS]; };
    add([[HD[0] - 18, HD[1] - 22, -16], [HD[0] + 18, HD[1] + 18, 24]], 1, (vx, vy, vz) => {
      const [x, y, z] = kopf(vx, vy, vz), d0 = igD, m0 = igM, t0 = igT;
      igD = 1e3; hdHaupt(x, y, z, lid, true); igD *= HS;
      if (igD > d0) { igD = d0; igM = m0; igT = t0; }
    });
    const form = bau(), scene = (x, y, z) => form(x / K, y / K, z / K) * K;
    igRender(G, { scene, near: 24 * K, far: -18 * K, tilt: 0.05, gap: 5, inner: HD_INNEN, paint: (x, y, z, n, m, k) => {
      if (m === 'krobe') {      // Naht am Rand der Kapuze, Flicken
        const [a, b, c] = kopf(x / K, y / K, z / K), rim = a - 3.6 + Math.max(0, -b - 1) * 0.42 - Math.max(0, b - 2) * 0.72;
        if (Math.hypot(b, c) < 13 && Math.abs(rim + 2.5) < 0.22 && Math.sin(Math.atan2(b, c) * 26) > 0) return 'e';
        const u = c - 5.6 + (b - 6) * 0.2, v = b - 6.4; if (a > -4 && Math.abs(u) < 2.3 && Math.abs(v) < 2.2) { if (Math.max(Math.abs(u) / 2.3, Math.abs(v) / 2.2) > 0.82) return Math.sin((u + v) * 5) > 0 ? 'e' : null; return hdLampe(x, y, z, n, 'ktuch', k); }
      }
      return hdLampe(x, y, z, n, m, k);
    } });
  }
  FRAMES.merchantbust = {};
  for (let i = 0; i < 3; i++) FRAMES.merchantbust['idle' + i] = (G) => haendlerBild(G, { atem: i / 2 });
  FRAMES.merchantbust.blink = (G) => haendlerBild(G, { lid: 1 });
  FRAMES.merchantbust.glad = (G) => haendlerBild(G, { atem: 1, hoch: 1, neig: 0.08, lid: 0 });        // Handel perfekt
  FRAMES.merchantbust.stern = (G) => haendlerBild(G, { lid: 0.85, neig: -0.1 });             // nicht genug Gold

  // Waren am Balken, im Halbdunkel hinter ihm
  function standHinten(G) {
    const K = 2.1, { add, bau } = baTeile(), Y = 62.4;
    const holz = (a, b, tn = 0) => add([a, b], 1.5, (x, y, z) => igPut(hdQuader(x, y, z, a, b) * 0.86, 'kholz', tn + Math.sin((Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? y * 2.2 + x * 0.12 : x * 2.2 + y * 0.12)) * 0.08));
    holz([-33, Y - 1.2, -1], [33, Y + 1.4, 1.6], 0.04);
    holz([-33, 34, -8], [33, 36, -3], 0); holz([-33, 14, -10], [33, 60, -9], -0.42);      // Bord und Rückwand
    const schnur = (x, y1, z = 2) => add([[x, Y, z], [x, y1, z]], 1.4, (a, b, c) => igPut(igCap(a, b, c, [x, Y, z, 0.32], [x, y1, z, 0.32]) * 0.84, 'ksack', 0));
    schnur(-28, 55); baSchaedel(add, [-28, 51.6, 2], 3.4, 0.35, 0.02);
    for (const [x, l, w, tn] of [[-21.4, 17, 1.5, 0.04], [-16.6, 13, 2.1, 0.1]]) add([[x, Y, 2], [x, Y - l - 9, 2]], 4, (a, b, c) => {      // Klingen, Spitze nach unten
      const u = a - x, v = Y - 1 - b; igPut(igCap(a, b, c, [x, Y - 1, 2, 0.8], [x, Y - 6, 2, 0.8]) * 0.84, 'kholz', Math.sin(b * 5) * 0.14); igPut(Math.max(Math.abs(u) - 3, Math.abs(v - 5.8) - 0.7, Math.abs(c - 2) - 0.9) * 0.84, 'jgold', 0.06);
      igPut(Math.max(Math.abs(u) - w * Math.min(1, (l + 7 - v) / 4), Math.abs(c - 2) - 0.6 + Math.abs(u) * 0.3, 6 - v, v - l - 7) * 0.72, 'jeisen', tn + (Math.abs(u) < 0.32 ? -0.3 : u > 0 ? 0.22 : 0));
    });
    // rechts: Kräuterbund, Horn, Kupferpfanne, Glücksringe
    schnur(14.6, 57); add([[14.6, 57, 2], [14.6, 46, 2]], 4, (x, y, z) => { const v = 57 - y; igPut((igBall(x - 14.6, y - 51.4, z - 2, 1 + v * 0.26, 6, 1.8) - Math.sin(x * 5 + y * 1.4) * 0.3) * 0.74, 'kgruen', -0.24 + Math.sin(x * 5 + y * 1.4) * 0.16); });
    const hp = [[29.6, 60, 2, 0.4], [30.6, 54, 2, 2.4], [28.6, 49, 2, 1.7], [25.4, 47.4, 2, 0.5]]; add(hp, 3, (x, y, z) => igPut(igChain(x, y, z, hp, 6) * 0.8, 'kbart', -0.08));
    // auf dem Bord: Säcke, Krüge, Buch und Truhe
    hdSack(add, -29, 40, -5, 4.6, 0); hdKrug(add, -21.6, 2.3, 'kblau', 0, 36, -5); hdKrug(add, 21.4, 2.6, 'kgruen', -0.04, 36, -5); hdSack(add, 29.6, 39.8, -5, 4.2, 0.04);
    for (const [y, l, tn] of [[36, 5, 0], [38, 4.2, 0.1]]) add([[-18, y, -8], [-9, y + 2, -2]], 1, (x, yy, z) => igPut(hdQuader(x, yy, z, [-13 - l, y, -8], [-13 + l, y + 1.8, -2.6]) * 0.86, 'ktuch', tn));
    const form = bau(), scene = (x, y, z) => form(x / K, y / K, z / K) * K;
    igRender(G, { scene, near: 9 * K, far: -13 * K, tilt: 0.06, gap: 4, inner: HD_INNEN, paint: (x, y, z, n, m, k) => hdLampe(x, y, z, n, m, k, 0.42) });
  }

  // Theke mit Gold, Waage, Tränken und Dolch, dazu Pfosten und Plane davor
  function standVorn(G) {
    const K = 2.1, { add, bau } = baTeile(), T = 14.6;
    const holz = (a, b, tn = 0) => add([a, b], 1.5, (x, y, z) => igPut(hdQuader(x, y, z, a, b) * 0.86, 'kholz', tn + Math.sin((Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? y * 2.4 + z * 2 + Math.sin(x * 0.2) : x * 2.4 + Math.sin(y * 0.3))) * 0.08));
    for (const x of [-31.4, 31.4]) holz([x - 1.7, 12, 9], [x + 1.7, 80, 12], 0.02);
    holz([-36, T - 2.4, 6], [36, T, 20], 0.1);
    for (let i = 0; i < 6; i++) holz([-36 + i * 12, -6, 15], [-24.3 + i * 12, T - 2.6, 17], [0, -0.07, 0.05, -0.04, 0.03, -0.06][i]);
    for (const y of [1.6, 9]) { add([[-36, y, 17], [36, y, 18]], 1, (x, yy, z) => igPut(hdQuader(x, yy, z, [-36, y - 1, 16.4], [36, y + 1, 17.8], 0.3) * 0.86, 'jeisen', -0.04)); for (let i = 0; i < 6; i++) add([[-30 + i * 12, y, 18]], 1, (x, yy, z) => igPut(igBall(x + 30 - i * 12, yy - y, z - 17.8, 0.8, 0.8, 0.7) * 0.86, 'jeisen', 0.34)); }
    // Tuch über der Kante, mit Fransen und gesticktem Mond
    add([[-9, 2, 6], [11, T + 1, 22]], 1, (x, y, z) => {
      const u = x - 1, f = Math.sin(u * 1.5) * 0.22, za = 3.4 + Math.abs(u) * 0.34;
      igPut(Math.max(Math.abs(u) - 9.4, hdQuader(x, y, z, [-9, T - 0.6, 7], [11, T + 0.6 + f, 20.6], 0.3)) * 0.8, 'ktuch', Math.abs(u) > 8.4 ? 0.3 : f * 0.3);
      const m = Math.max(Math.hypot(u, y - 8.8) - 2.7, 2.3 - Math.hypot(u - 1.3, y - 9.6)) < 0;
      igPut(Math.max(Math.abs(u) - 9.4, Math.abs(z - 20.6 - f) - 0.5, y - T, za - y) * 0.76, m || y - za < 1 ? 'jgold' : 'ktuch', m ? 0.06 : y - za < 1 ? Math.sin(x * 5) * 0.2 : f * 0.6);
    });
    // Münzen: ein Haufen unter der linken Hand, Stapel daneben
    add([[-25, T, 8], [-11, T + 5, 18]], 2, (x, y, z) => { const c = igBall(x + 17.6, y - T + 0.6, z - 14, 8.4, 4.4, 4.6), w = Math.sin(x * 2.7 + z) * Math.sin(y * 3 + z * 2.4 + x * 0.6); igPut((c - w * 0.3) * 0.74, 'jgold', 0.02 + w * 0.26); });
    for (const [x, z, h] of [[-9.6, 17.4, 5], [-6.4, 18.4, 3], [12.6, 17.6, 4]]) add([[x, T, z], [x, T + h * 0.9, z]], 2.2, (a, y, c) => { const i = Math.floor((y - T) / 0.9), dx = Math.sin(i * 2.3 + x) * 0.3; igPut(Math.max(Math.hypot(a - x - dx, c - z) - 1.7, y - T - h * 0.9, T - y) * 0.8, 'jgold', hdFrac((y - T) / 0.9) < 0.3 ? -0.26 : 0.1); });
    // Waage
    const WX = -23.6, WY = T + 13; add([[WX, T, 14], [WX, WY + 2, 14]], 2.6, (x, y, z) => { igPut(igJoin(igCap(x, y, z, [WX, T, 14, 0.7], [WX, WY, 14, 0.5]), igBall(x - WX, y - T, z - 14, 2.8, 1.2, 2.6), 1) * 0.82, 'jgold', 0.02); igPut(vhBall(x, y, z, [WX, WY + 1, 14], 0.9) * 0.84, 'jgold', 0.1); });
    const WL = [WX - 5, WY - 1.4, 14.4], WR = [WX + 5.4, WY + 1.2, 14.4]; add([WL, WR], 1.4, (x, y, z) => igPut(igCap(x, y, z, vhAt(WL, 0.42), vhAt(WR, 0.42)) * 0.84, 'jgold', 0.06));
    for (const p of [WL, WR]) add([p, [p[0], p[1] - 6.4, p[2]]], 3.6, (x, y, z) => { for (const s of [-1, 1]) igPut(igCap(x, y, z, vhAt(p, 0.26), [p[0] + s * 2.5, p[1] - 5.4, p[2], 0.26]) * 0.84, 'jgold', -0.1); const c = igBall(x - p[0], y - p[1] + 5.2, z - p[2], 3, 1.7, 2.6); igPut(Math.max(c, y - p[1] + 5.2) * 0.8, 'jgold', 0.08); });
    // Tränke und Dolch
    hdKrug(add, 21.6, 3.1, 'ktuch', 0.3, T, 15); hdKrug(add, 28, 2.5, 'kgruen', 0.04, T, 17); hdKrug(add, 27.4, 2.6, 'kblau', 0.04, T, 11);
    add([[13, T, 18], [25, T + 2, 21]], 2, (x, y, z) => { const [a, b] = igTurn(0.12)(x - 17, z - 19.4), v = y - T - 0.5; igPut(Math.max(Math.abs(b) - 0.9 * Math.min(1, (a + 5.6) / 2.4), Math.abs(v) - 0.4, a - 1.6, -a - 5.6) * 0.76, 'jeisen', 0.24); igPut(Math.max(Math.abs(a - 1.9) - 0.5, Math.abs(b) - 1.7, Math.abs(v) - 0.7) * 0.84, 'jgold', 0.06); igPut(igCap(a, b, v, [2.4, 0, 0, 0.7], [5.4, 0, 0, 0.7]) * 0.84, 'ktuch', Math.sin(a * 5) * 0.16); });
    // Plane: Bahnen mit Zacken, Münzen an den Spitzen
    const kante = (x) => 66.6 + (x / 34) ** 2 * 2.6;
    add([[-37, 58, 10], [37, 80, 18]], 1, (x, y, z) => {
      const B = 9.2, g = hdFrac((x + 32.2) / B), i = Math.floor((x + 32.2) / B), za = kante(x) - 5.6 + Math.abs(g - 0.5) * 7.6, f = Math.sin(x * 1.1 + y * 0.12) * 0.5, fl = dmNoise(x * 0.36 + 3, y * 0.36) - 0.5;
      igPut(Math.max(Math.abs(z - 13.6 - f + (y - 70) * 0.2) - 0.6, za - y) * 0.62, i & 1 ? 'ktuch' : 'ksack', -0.06 + f * 0.24 + fl * 0.34 + (y - za < 0.9 ? 0.16 : 0));
    });
    for (let i = -4; i < 4; i++) { const x = -32.2 + (i + 4.5) * 9.2, y = kante(x) - 7; if (Math.abs(x) < 33) add([[x, y, 15]], 2, (a, b, c) => { const r = Math.hypot(a - x, b - y); igPut(Math.max(r - 1.35, Math.abs(c - 15) - 0.5) * 0.84, 'jgold', Math.abs(r - 0.8) < 0.2 ? -0.1 : 0.14); }); }
    const form = bau(), scene = (x, y, z) => form(x / K, y / K, z / K) * K;
    igRender(G, { scene, near: 24 * K, far: 4 * K, tilt: 0.2, gap: 4.5, inner: HD_INNEN, paint: (x, y, z, n, m, k) => hdLampe(x, y, z, n, m, k, y > 110 ? 0.5 : 0.66) });
  }
  FRAMES.merchantstall = { back: (G) => standHinten(G), front: (G) => standVorn(G) };

  FRAMES.merchantglim = { lit0: (G) => haendlerLaterne(G, { K: 2.1 }), lit1: (G) => haendlerLaterne(G, { K: 2.1, f: 1.6 }) };

  /* ---------------- Export: Bögen im festen Raster ---------------- */
  const COLS = 8, MARGIN = 2;
  // Dateinamen der Farbvarianten pro Figur (Basis + Variante)
  const VARIANT_FILES = {
    player: { glow: 'player-glow.png', marked: 'player-marked.png', markedGlow: 'player-marked-glow.png',
      bone: 'player-bone.png', boneGlow: 'player-bone-glow.png', gold: 'player-gold.png', goldGlow: 'player-gold-glow.png',
      abyss: 'player-abyss.png', abyssGlow: 'player-abyss-glow.png' },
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

  // size: [Breite, Höhe, Ursprung x, Ursprung y] – Bosse brauchen ein größeres Raster (GRID)
  function rasterize(fn, size = [160, 128, 80, 112], post = null) {
    const G = new Grid(size[0], size[1], size[2], size[3]);
    fn(G);
    if (post) postPass(G, post);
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
    const imgs = names.map((n) => rasterize(FRAMES[type][n], GRID[type], POST[type]));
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

  const mixHex = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function palette(type, variant) {
    const p = variant && variant !== 'normal' ? { ...PAL[type], ...(VARIANTS[type] || {})[variant] } : PAL[type];
    return HEAVY_TYPES.includes(type) ? { ...p, A: mixHex(p.S, '#ffffff', 0.3) } : p;
  }
  // fehlende Palettenfarben einmal je Figur/Variante melden (sonst magenta)
  const missing = new Set();
  function colorOf(pal, ch, type, variant) {
    if (pal[ch]) return pal[ch];
    const key = type + '/' + variant + '/' + ch;
    if (!missing.has(key)) { missing.add(key); console.warn(`[sprites] ${type} (${variant}): Farbe '${ch}' fehlt in der Palette`); }
    return '#ff00ff';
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
        c.fillStyle = colorOf(pal, ch, type, variant);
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
