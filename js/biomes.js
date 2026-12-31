'use strict';

/* =========================================================
   Abschnitte (Biome): alle 5 Wellen eine neue Kulisse mit
   eigenen Gegnern. Ab Welle 21 bleibt das Höllen-Gemäuer,
   dort kehren alle Gegner zurück – auch als Champions.

   roster: Gegnertyp je Kampfrolle (siehe ENEMY_TYPES)
   light:  Lichtquellen an TORCH_X (Art, Lichtschein, Funken)
   embers: Partikel-Emitter (every = Sekunden je Partikel,
           at = ground | air | top, o = Optionen für fxBurst,
           z = Tiefe laut MOTE_Z oder eine Liste davon, die reihum
           gilt; ohne z auf der Spielebene)
   fog:    Farbe und Stärke der Nebelschwaden
   haze:   Dunst über den fernen Ebenen in der Nebelfarbe (1 = normal)
   Nur mit WebGL-Schicht (Standardwerte: LIGHT in js/render.js):
   ambient: Grundlicht, lightK: wie stark Lichter die Kulisse aufhellen
   (helle Böden brauchen weniger), rimUp: Glut von unten als Randlicht,
   shaft:  Lichtfahnen vom Mond bzw. der Sonne, Farbe und Stärke,
   wet:    Spiegelung in den Wasserstellen der Kulisse (groundWet in
   js/backdrops.js): Farbe, Stärke, Wellen; Arena-Objekte: PROP_WET,
   heat:   Hitzeflimmern der Kulisse (1 = höchstens 2 Weltpixel)
   Die Kulissen selbst zeichnet js/backdrops.js.
   ========================================================= */

const TORCH_X = [190, 650, 1270, 1730];
const ROLES = ['lunger', 'guard', 'ranged', 'heavy'];

// Partikel in drei Tiefen: size, speed und par (Parallax) im Verhältnis zur Spielebene. Vorn höchstens max zugleich,
// keep Einheiten Abstand zum Barbaren, nur zwischen top und bottom (darüber und darunter liegt das HUD)
const MOTE_Z = {
  back: { size: 0.6, speed: 0.6, par: 0.6 },
  play: { size: 1, speed: 1, par: 1 },
  front: { size: 1.8, speed: 1.5, par: 1.3, max: 12, keep: 90, top: 110, bottom: 480 },
};

// spiegelnde Arena-Objekte (nur mit WebGL-Schicht): Farbe, Stärke, Wellen (Weltpixel)
const PROP_WET = {
  tidepool: { col: '#8ac8f0', k: 0.6, wave: 1 },
  ice: { col: '#d8f0ff', k: 0.5, wave: 0 },
};

const BIOMES = [
  {
    id: 'ruins', from: 1,
    roster: { lunger: 'ghoul', guard: 'cultist', ranged: 'archer', heavy: 'brute' },
    light: {
      kind: 'torch', y: 135, r: 240,
      stops: [[0, '#ff8232', 0.24], [0.4, '#ff5a1e', 0.09], [1, '#ff3c14', 0]],
      spark: { y: 126, colors: ['#ffb35a', '#ffd34a'] },
    },
    embers: [
      { every: 0.06, at: 'ground', z: ['play', 'back', 'play', 'play', 'back', 'front'], o: { colors: ['#ff7a2a', '#ffb35a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.5, speed: [15, 45], life: [2.5, 5], size: [0.8, 2], grav: -6, drag: 0.15, add: true, ground: false } },
    ],
    fog: { color: '#a0586a', alpha: 0.9 },
    haze: 0.3,
    shaft: { col: '#e0503a', k: 0.2 },
    wet: { col: '#ff6a5a', k: 0.4, wave: 0.4 },
  },
  {
    id: 'forest', from: 6,
    roster: { lunger: 'werewolf', guard: 'huntsman', ranged: 'spider', heavy: 'treant' },
    light: {
      kind: 'lantern', y: 128, dx: 22, r: 210,
      stops: [[0, '#ffc864', 0.22], [0.45, '#ff9a3c', 0.08], [1, '#ff7a28', 0]],
      spark: { y: 136, colors: ['#ffe08a', '#ffc060'], rate: 1.5 },
    },
    embers: [
      // Glühwürmchen
      { every: 0.16, at: 'air', z: ['back', 'play'], o: { colors: ['#d8ff7a', '#b0e860', '#fff6a0'], spread: Math.PI * 2, speed: [4, 18], life: [2, 4.5], size: [0.8, 1.8], grav: 0, drag: 0.1, add: true, ground: false } },
      // fallendes Laub
      { every: 0.3, at: 'top', z: ['play', 'front', 'back'], o: { colors: ['#4a3a1e', '#6a4a22', '#3a2a14', '#5a2a14'], angle: Math.PI / 2, spread: 1.6, speed: [10, 30], life: [6, 9], size: [1.6, 2.6], grav: 14, drag: 0.4, ground: true } },
    ],
    fog: { color: '#7a9a8e', alpha: 1.15 },
    haze: 0.4,
    shaft: { col: '#a8c8e0', k: 0.14 },
    wet: { col: '#b8d8b0', k: 0.4, wave: 0.5 },
  },
  {
    id: 'swamp', from: 11,
    roster: { lunger: 'drowned', guard: 'lizard', ranged: 'hag', heavy: 'troll' },
    light: {
      kind: 'wisp', y: 120, r: 200,
      stops: [[0, '#64ffc8', 0.2], [0.45, '#3cc8a0', 0.08], [1, '#1e8c78', 0]],
      spark: { y: 118, colors: ['#9affe0', '#5ae0b8'], rate: 3 },
    },
    embers: [
      // Irrlicht-Funken
      { every: 0.12, at: 'air', z: ['back', 'play', 'play'], o: { colors: ['#7affc8', '#4ad0a0', '#b0fff0'], spread: Math.PI * 2, speed: [4, 16], life: [1.5, 3.5], size: [0.8, 1.6], grav: -4, drag: 0.2, add: true, ground: false } },
      // Faulgas-Blasen aus dem Morast
      { every: 0.22, at: 'ground', o: { colors: ['#5a7a5a', '#7a9a6a', '#3a5a3a'], angle: -Math.PI / 2, spread: 0.3, speed: [6, 16], life: [0.6, 1.3], size: [1.4, 2.6], grav: -10, drag: 0.5, ground: false } },
    ],
    fog: { color: '#6aa08c', alpha: 1.2 },
    haze: 0.35,
    lightK: 1.7,
    shaft: { col: '#a0d8c0', k: 0.14 },
    wet: { col: '#8ae0b0', k: 0.45, wave: 1 },
  },
  {
    id: 'cave', from: 16,
    roster: { lunger: 'goblin', guard: 'orcguard', ranged: 'thrower', heavy: 'warlord' },
    light: {
      kind: 'stake', y: 135, r: 230,
      stops: [[0, '#ff7a32', 0.26], [0.4, '#ff501e', 0.1], [1, '#ff3c14', 0]],
      spark: { y: 126, colors: ['#ffb35a', '#ffd34a'] },
    },
    embers: [
      // Staub rieselt von der Decke
      { every: 0.1, at: 'top', z: ['play', 'back', 'play', 'front'], o: { colors: ['#6a5e60', '#4a4248', '#8a7e78'], angle: Math.PI / 2, spread: 0.5, speed: [8, 22], life: [5, 8], size: [0.8, 1.6], grav: 4, drag: 0.3, ground: false } },
      // Wassertropfen
      { every: 0.45, at: 'top', o: { colors: ['#7a9ab0', '#9ac0d8'], angle: Math.PI / 2, spread: 0.05, speed: [40, 70], life: [1.2, 1.6], size: [1.2, 1.8], grav: 500, drag: 0, ground: true } },
    ],
    fog: { color: '#5a5268', alpha: 0.8 },
    haze: 0.35,
    wet: { col: '#a0aee8', k: 0.42, wave: 0.6 },
  },
  // ---- Zerbrochene Reiche (v0.7.3): kommen nur über die Portalwahl, an jede mittlere Stelle ----
  {
    id: 'graveyard',
    roster: { lunger: 'gravehound', guard: 'phantom', ranged: 'banshee', heavy: 'gravedigger' },
    light: {
      kind: 'gravelantern', y: 128, r: 200,
      stops: [[0, '#8affd8', 0.2], [0.45, '#4ac0b0', 0.08], [1, '#2a7a8a', 0]],
      spark: { y: 124, colors: ['#c0fff0', '#8affd8'], rate: 1.5 },
    },
    embers: [
      // treibende Seelenlichter
      { every: 0.18, at: 'air', z: ['back', 'play', 'play'], o: { colors: ['#b0ffe8', '#7ae8d0', '#e0fff8'], spread: Math.PI * 2, speed: [3, 12], life: [2.5, 5], size: [0.8, 1.6], grav: -3, drag: 0.15, add: true, ground: false } },
      // fallende schwarze Federn
      { every: 0.5, at: 'top', z: ['play', 'front'], o: { colors: ['#1a1820', '#2a2632', '#121016'], angle: Math.PI / 2, spread: 1.6, speed: [8, 22], life: [6, 9], size: [1.6, 2.6], grav: 10, drag: 0.5, ground: true } },
    ],
    fog: { color: '#76849e', alpha: 1.0 },
    haze: 0.3,
    shaft: { col: '#a8c0e8', k: 0.14 },
    lightK: 1.7,
    wet: { col: '#a0b4e4', k: 0.42, wave: 0.6 },
  },
  {
    id: 'blight',
    roster: { lunger: 'plaguerat', guard: 'warden', ranged: 'plaguedoc', heavy: 'colossus' },
    light: {
      kind: 'pyre', y: 132, r: 230,
      stops: [[0, '#e0c850', 0.22], [0.4, '#c0a030', 0.09], [1, '#8a7a1a', 0]],
      spark: { y: 126, colors: ['#f0e070', '#c8d050'], rate: 3 },
    },
    embers: [
      // Fliegenschwärme
      { every: 0.09, at: 'air', z: ['play', 'back', 'play', 'play', 'front'], o: { colors: ['#1a1a12', '#2a2a1a', '#3a3a22'], spread: Math.PI * 2, speed: [20, 60], life: [0.8, 1.6], size: [0.8, 1.2], grav: 0, drag: 0.05, ground: false } },
      // grünliche Miasma-Schwaden
      { every: 0.2, at: 'ground', z: ['play', 'back'], o: { colors: ['#7a9a3a', '#5a7a2a', '#9ab04a'], angle: -Math.PI / 2, spread: 0.6, speed: [5, 14], life: [2, 4], size: [2, 3.4], grav: -3, drag: 0.4, ground: false } },
    ],
    fog: { color: '#8a8c50', alpha: 0.9 },
    haze: 0.3,
    shaft: { col: '#d8d088', k: 0.14 },
    lightK: 1.7,
    wet: { col: '#c8c070', k: 0.4, wave: 0.6 },
  },
  // ---- v0.7.5 ----
  {
    id: 'shore',
    roster: { lunger: 'reefclaw', guard: 'wrecker', ranged: 'harpooner', heavy: 'barnacle' },
    light: {
      kind: 'beacon', y: 130, r: 220,
      stops: [[0, '#ffa860', 0.2], [0.42, '#e07a3a', 0.08], [1, '#a04a2a', 0]],
      spark: { y: 124, colors: ['#ffd0a0', '#ffa860'], rate: 5 },
    },
    embers: [
      // schräger Regen im Wind
      { every: 0.025, at: 'top', z: ['back', 'play', 'back', 'play', 'front'], o: { colors: ['#8aa8c0', '#a8c4d8', '#6a88a0'], angle: Math.PI / 2 - 0.35, spread: 0.06, speed: [420, 520], life: [0.9, 1.2], size: [0.8, 1.2], grav: 0, drag: 0, ground: false } },
      // Gischt am Boden
      { every: 0.14, at: 'ground', o: { colors: ['#d8eaf4', '#a8c8dc', '#ffffff'], angle: -Math.PI / 2 - 0.3, spread: 0.7, speed: [30, 90], life: [0.4, 0.9], size: [1, 2], grav: 160, drag: 0.4, ground: false } },
    ],
    fog: { color: '#5a7c96', alpha: 1.05 },
    haze: 0.3,
    shaft: { col: '#a8c8e8', k: 0.14 },
    lightK: 1.7,
    wet: { col: '#90b8d8', k: 0.45, wave: 1 },
  },
  {
    id: 'field',
    roster: { lunger: 'berserker', guard: 'legionnaire', ranged: 'siegearcher', heavy: 'wardrummer' },
    light: {
      kind: 'lancefire', y: 132, r: 230,
      stops: [[0, '#ff8a3a', 0.24], [0.4, '#e0501e', 0.09], [1, '#a02a14', 0]],
      spark: { y: 126, colors: ['#ffb35a', '#ff7a2a'], rate: 4 },
    },
    embers: [
      // Krähenfedern
      { every: 0.45, at: 'top', z: ['play', 'front'], o: { colors: ['#1a1418', '#2a2026', '#120c10'], angle: Math.PI / 2, spread: 1.6, speed: [8, 22], life: [6, 9], size: [1.6, 2.6], grav: 10, drag: 0.5, ground: true } },
      // glimmende Asche
      { every: 0.08, at: 'ground', z: ['play', 'back', 'play', 'back', 'front'], o: { colors: ['#ff7a2a', '#ffb35a', '#c84a1a'], angle: -Math.PI / 2, spread: 0.6, speed: [12, 40], life: [2, 4], size: [0.8, 1.8], grav: -5, drag: 0.15, add: true, ground: false } },
    ],
    fog: { color: '#a8683c', alpha: 1 },
    haze: 0.3,
    shaft: { col: '#ffb868', k: 0.14 },
    lightK: 1.7,
    wet: { col: '#e89a5a', k: 0.4, wave: 0.6 },
  },
  // ---- v0.7.7 ----
  {
    id: 'pass',
    roster: { lunger: 'harpy', guard: 'frostwarden', ranged: 'rimeshaman', heavy: 'frostogre' },
    light: {
      kind: 'windbrazier', y: 126, r: 220,
      stops: [[0, '#ffb06a', 0.22], [0.42, '#e07a3a', 0.08], [1, '#7a5a8a', 0]],
      spark: { y: 118, colors: ['#ffd8a8', '#ffb06a'], rate: 5 },
    },
    embers: [
      // Schneetreiben, schräg im Wind
      { every: 0.03, at: 'top', z: ['play', 'back', 'play', 'back', 'play', 'front'], o: { colors: ['#ffffff', '#e4f0ff', '#c8dcf0'], angle: Math.PI / 2 - 0.55, spread: 0.25, speed: [90, 150], life: [2.5, 3.6], size: [0.9, 1.8], grav: 0, drag: 0, ground: false } },
      // Pulverschnee-Böen am Boden
      { every: 0.12, at: 'ground', o: { colors: ['#f0f6ff', '#d8e6f4', '#ffffff'], angle: -Math.PI / 2 + 0.9, spread: 0.5, speed: [40, 110], life: [0.6, 1.2], size: [1, 2.2], grav: 40, drag: 0.5, ground: false } },
    ],
    fog: { color: '#8cb4d0', alpha: 1 },
    haze: 0.25,
    wet: { col: '#a8d8f0', k: 0.45, wave: 0 },
    lightK: 1.4,
    shaft: { col: '#c8dcff', k: 0.1 },
  },
  {
    id: 'desert',
    roster: { lunger: 'dunestalker', guard: 'sunlegion', ranged: 'dustcaller', heavy: 'bonecolossus' },
    light: {
      kind: 'obelisk', y: 112, r: 230,
      stops: [[0, '#ff6a3a', 0.24], [0.4, '#d0401e', 0.09], [1, '#8a2a14', 0]],
      spark: { y: 104, colors: ['#ffb07a', '#ff6a3a'], rate: 4 },
    },
    embers: [
      // waagrecht treibender Sand
      { every: 0.035, at: 'air', z: ['play', 'back', 'play', 'back', 'play', 'front'], o: { colors: ['#c8a070', '#a88050', '#e0c090'], angle: 0.08, spread: 0.12, speed: [160, 240], life: [1.6, 2.6], size: [0.8, 1.5], grav: 0, drag: 0, ground: false } },
      // Hitzeflimmern über dem Boden
      { every: 0.1, at: 'ground', o: { colors: ['#ffe0b0', '#f0c890', '#fff0d0'], angle: -Math.PI / 2, spread: 0.3, speed: [6, 18], life: [1.2, 2.2], size: [1.2, 2.4], grav: -4, drag: 0.3, add: true, ground: false } },
    ],
    fog: { color: '#c09a6a', alpha: 1.0 },
    lightK: 1.4,
    shaft: { col: '#ffc890', k: 0.12 },
    heat: 0.8,
  },
  // ---- v0.7.8 ----
  {
    id: 'lair',
    roster: { lunger: 'drakeling', guard: 'scaleguard', ranged: 'wyrmspeaker', heavy: 'hoardgolem' },
    light: {
      kind: 'hoard', y: 150, r: 250,
      stops: [[0, '#ffc84a', 0.22], [0.42, '#e0902a', 0.08], [1, '#8a4a1a', 0]],
      spark: { y: 150, colors: ['#fff0a0', '#ffd34a'], rate: 3 },
    },
    embers: [
      // glitzernder Goldstaub
      { every: 0.07, at: 'air', z: ['play', 'back', 'front', 'play', 'back'], o: { colors: ['#fff0a0', '#ffd34a', '#ffe8c0'], spread: Math.PI * 2, speed: [3, 14], life: [2, 4], size: [0.7, 1.6], grav: 2, drag: 0.2, add: true, ground: false } },
      // Rauchfäden aus den Goldbergen
      { every: 0.14, at: 'ground', z: ['back', 'play'], o: { colors: ['#3a3028', '#4a3e34', '#2a221c'], angle: -Math.PI / 2, spread: 0.3, speed: [10, 26], life: [2.5, 4], size: [1.4, 2.8], grav: -6, drag: 0.3, ground: false } },
    ],
    fog: { color: '#b08040', alpha: 0.8 },
    haze: 0.4,
    lightK: 2.2,
    rimUp: '#7a3a10',
    heat: 0.7,
  },
  {
    id: 'spire',
    roster: { lunger: 'voidstalker', guard: 'runesentinel', ranged: 'starseer', heavy: 'voidcolossus' },
    light: {
      kind: 'crystal', y: 118, r: 220,
      stops: [[0, '#c08aff', 0.22], [0.42, '#7a4ad8', 0.08], [1, '#3a1a7a', 0]],
      spark: { y: 116, colors: ['#e8d0ff', '#c08aff'], rate: 3 },
    },
    embers: [
      // aufsteigende Runenfunken
      { every: 0.09, at: 'ground', z: ['play', 'back', 'play', 'front'], o: { colors: ['#e0c0ff', '#a070ff', '#80d8ff'], angle: -Math.PI / 2, spread: 0.4, speed: [20, 50], life: [1.8, 3.2], size: [0.8, 1.8], grav: -8, drag: 0.15, add: true, ground: false } },
      // langsam treibender Sternenstaub
      { every: 0.08, at: 'air', z: ['back', 'play'], o: { colors: ['#ffffff', '#d8e4ff', '#c8b0ff'], spread: Math.PI * 2, speed: [2, 9], life: [3, 5], size: [0.6, 1.4], grav: 0, drag: 0.1, add: true, ground: false } },
    ],
    fog: { color: '#6468a8', alpha: 0.7 },
    haze: 0.25,
    wet: { col: '#c8b8e8', k: 0.42, wave: 0 },
    lightK: 1.6,
    shaft: { col: '#ffd8a0', k: 0.08 },
  },
  {
    id: 'hell', from: 21,
    roster: { lunger: 'imp', guard: 'hellknight', ranged: 'pyromancer', heavy: 'demon' },
    light: {
      kind: 'brazier', y: 100, r: 270,
      stops: [[0, '#ff6a28', 0.24], [0.4, '#ff3c14', 0.09], [1, '#c81e0a', 0]],
      spark: { y: 104, colors: ['#ffb35a', '#ffd34a', '#ff7a2a'], rate: 12 },
    },
    embers: [
      // dichte Glut
      { every: 0.035, at: 'ground', z: ['play', 'back', 'play', 'back', 'play', 'front'], o: { colors: ['#ff7a2a', '#ffb35a', '#ff4a1a', '#ffd34a'], angle: -Math.PI / 2, spread: 0.7, speed: [25, 80], life: [2, 4], size: [0.8, 2.2], grav: -10, drag: 0.15, add: true, ground: false } },
      // Asche
      { every: 0.1, at: 'top', z: ['play', 'back'], o: { colors: ['#3a3438', '#59505a', '#2a2428'], angle: Math.PI / 2, spread: 1.2, speed: [10, 30], life: [5, 8], size: [1.2, 2.4], grav: 8, drag: 0.3, ground: false } },
    ],
    fog: { color: '#5c3440', alpha: 0.7 },
    haze: 0.2,
    wet: { col: '#d8604a', k: 0.4, wave: 0.5 },
    shaft: { col: '#ff9a50', k: 0.07 },
    rimUp: '#7a2410',
    heat: 1,
  },
];

const BIOME = Object.fromEntries(BIOMES.map((b) => [b.id, b]));
const REALM_IDS = BIOMES.map((b) => b.id);   // alle Reiche: Ruinen, die mittleren, zuletzt die Hölle

/* Reihenfolge der Reiche (g.realmOrder, auf jeder Stufe): Ruinen vorn, Hölle hinten, dazwischen drei mittlere.
   Die Plätze bis zum laufenden Reich sind der gegangene Pfad, die späteren vorläufig mit den übrigen Reichen belegt –
   die Portalwahl nach jedem Boss (js/game.js, summonMerchant) tauscht das gewählte Reich auf den nächsten Platz.
   Jedes Reich umfasst fünf Wellen; ab Welle 21 bleibt die Hölle. */
const MID_REALMS = REALM_IDS.slice(1, -1);   // Reiche, zwischen denen die Portale wählen
// gewohnte Folge eines Durchgangs (Start der vorläufigen Plätze; Titelbild, Testläufe)
const RUN_ORDER = [REALM_IDS[0], ...MID_REALMS.slice(0, 3), REALM_IDS[REALM_IDS.length - 1]];
const realmOrder = () => (typeof g !== 'undefined' && g.realmOrder) || RUN_ORDER;
// Reiche dieses Durchgangs (für die Hölle: Gegner, Objekte und Verstärkung nur aus ihnen)
const pathRealms = () => realmOrder().map((id) => BIOME[id]);
// erste Welle eines Reichs (nicht im Durchgang: wie an seinem Platz in der gewohnten Folge bzw. als 2. Reich)
const realmFrom = (b) => {
  const i = realmOrder().indexOf(b.id);
  return (i >= 0 ? i : Math.max(1, RUN_ORDER.indexOf(b.id))) * 5 + 1;
};
// Platz eines Reichs im Durchgang (1 = Ruinen … 5 = Hölle)
const realmPos = (id) => realmOrder().indexOf(id) + 1;

function biomeFor(wave) {
  const order = realmOrder();
  return BIOME[order[clamp(Math.ceil(wave / 5) - 1, 0, order.length - 1)]];
}

// ein Reich auf einen Platz des Durchgangs setzen (Testläufe, Dev-Sprünge): steht es schon im Durchgang, tauscht es
function placeRealm(id, slot) {
  if (!g.realmOrder) g.realmOrder = RUN_ORDER.slice();
  const order = g.realmOrder, j = order.indexOf(id);
  if (j === slot) return;
  if (j >= 0) [order[slot], order[j]] = [order[j], order[slot]];
  else order[slot] = id;
}

// gültige Reihenfolge (Runenstein, Testparameter): Ruinen vorn, Hölle hinten, dazwischen drei verschiedene mittlere
function validRealms(list) {
  if (!Array.isArray(list) || list.length !== 5) return false;
  const mid = list.slice(1, -1);
  return list[0] === REALM_IDS[0] && list[4] === REALM_IDS[REALM_IDS.length - 1]
    && mid.every((id) => MID_REALMS.includes(id)) && new Set(mid).size === mid.length;
}

// Abschnitt, aus dem ein Gegnertyp stammt
function biomeOfType(type) {
  return BIOMES.find((b) => ROLES.some((r) => b.roster[r] === type)) || BIOMES[0];
}
