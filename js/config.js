'use strict';

/* =========================================================
   Baalbarian – Konstanten, Balancing & Hilfsfunktionen
   ========================================================= */

const GAME_VERSION = '0.10.35'; // bei größeren Änderungen um 0.0.1 erhöhen (siehe CLAUDE.md)

const VIEW_W = 960;
const VIEW_H = 540;
const ARENA_W = 1920;          // Arena = 2 Bildschirmbreiten
const GROUND_Y = 452;          // Bodenhöhe (Füße)
const STEP = 1 / 60;           // feste Logik-Schrittweite
const INTRO_DUR = 3.0;         // Studio-Intro vor dem Hauptmenü (s), jede Eingabe überspringt
const INTRO_PING = 0.55;       // Zeitpunkt von Ping und Aufblitzen am Logo-Rand (s)
const WAKE_FLARE = 0.8;        // Startbildschirm: Aufflammen der Glut bis zum Intro (s)
const STORY_CHAR = 0.032;      // Storybild: Schreibtempo je Zeichen (s)
const STORY_HOLD = 2.4;        // … so lange bleibt eine fertig geschriebene Zeile mindestens stehen (s)
const STORY_BPM = 56;          // … Tempo der Stücke dazu (story.* in js/audio.js)
const STORY_BAR = 240 / STORY_BPM;   // … ein Takt (s)
const STORY_BARS = 3;          // … Standzeit eines Bildes in Takten; geblättert wird auf dem Taktanfang
const STORY_LATE = 2 * STORY_BAR;    // … dritter Takt: späte Regung im Bild (s seit Seitenbeginn)
const STORY_STRIKE = 0.6;      // … Ende „Thron zerschlagen“: Zeitpunkt des Hiebs auf der zweiten Seite (s)
const STORY_BEAT = 1.1;        // … Aschenacht, dritte Seite: Abstand der Herzschläge (s)
const WAKE_WAIT = 1.5;         // gibt der Browser den Ton nach einer Eingabe so lange nicht frei, geht es stumm weiter (s)
// Gleichzeitige Gegner und Angriffs-Token hängen von der Welle ab: siehe waveDifficulty() in js/waves.js

// Feste Menü- und Systemtasten (nicht umbelegbar). Umbelegbare Aktionen: siehe DEFAULT_BINDINGS.
// Menünavigation: Pfeiltasten fest, dazu die Tastatur-Codes der Bewegungsaktionen (navPressed in js/menu.js).
// Controller (Pad…-Codes, js/gamepad.js): Steuerkreuz und linker Stick navigieren, A bestätigt, B geht zurück.
const KEYS = {
  menuUp:    ['ArrowUp', 'PadUp', 'PadLsUp'],
  menuDown:  ['ArrowDown', 'PadDown', 'PadLsDown'],
  menuLeft:  ['ArrowLeft', 'PadLeft', 'PadLsLeft'],
  menuRight: ['ArrowRight', 'PadRight', 'PadLsRight'],
  clear:   ['Backspace', 'Delete', 'PadX'],
  resetBinds: ['KeyR', 'PadY'],   // im Belegungsmenü: Standard wiederherstellen
  bindTab: ['Tab', 'PadRB', 'PadLB'],   // im Belegungsmenü: Reiter wechseln
  openBinds: ['Tab', 'PadY'],     // in der Steuerungsübersicht: Tastenbelegung öffnen
  start:   ['Enter', 'NumpadEnter', 'PadA'],   // bestätigen – ENTER spricht auch Händler und Tor an (A nicht: Sprung)
  pause:   ['Escape', 'PadMenu'], // ESC / Start pausiert immer; dazu die Aktion „pause“
  exportScores: ['KeyE'],
  importScores: ['KeyI'],
  changelog: ['KeyN', 'PadView'],   // im Hauptmenü: Chronik der Versionen (V ist im Mausmodus Vollbild)
  update: ['KeyU', 'PadX'],         // im Hauptmenü: neue Spielversion laden (js/update.js), nur wenn das Banner steht
  heroInfo: ['KeyI', 'PadY'],       // in der Barbarenwahl: Kampfweise des Barbaren (Infobildschirm); I sonst nur in der Ruhmeshalle
  heroGuise: ['KeyG', 'PadRB'],     // in der Barbarenwahl: Gestalt (Farben und Beiname)
  // lange Listen (Chronik): seitenweise blättern, an Anfang / Ende springen, Gruppe vor / zurück am Pad
  pageUp:   ['PageUp'],
  pageDown: ['PageDown'],
  listHome: ['Home'],
  listEnd:  ['End'],
  groupPrev: ['PadLB'],
  groupNext: ['PadRB'],
  back:   ['Escape', 'PadB'],
  // Namenseingabe der Ruhmeshalle: mit dem Pad wählt A Buchstaben, X löscht, Start meißelt ein
  nameOk:   ['Enter', 'NumpadEnter', 'PadMenu'],
  nameChar: ['PadA'],
  nameDel:  ['PadX'],
};

// Umbelegbare Aktionen (Reihenfolge = Liste im Belegungsmenü), je Modus zwei Plätze.
// Kampfaktionen und allgemeine Aktionen teilen sich einen Pool: ein Code gehört immer nur einer Aktion.
// Maus-Codes: Mouse0 links, Mouse1 Mitte, Mouse2 rechts, Mouse3/Mouse4 Daumentasten, WheelUp/WheelDown
const COMBAT_ACTIONS = ['left', 'right', 'up', 'down', 'slash', 'kick', 'block', 'dodge', 'special', 'smash', 'potion'];
const SYSTEM_ACTIONS = ['interact', 'reroll', 'pause', 'help', 'mute', 'lang', 'crt', 'fullscreen'];
const ACTIONS = [...COMBAT_ACTIONS, ...SYSTEM_ACTIONS];
// Reiter im Belegungsmenü (Name: bind.tab.<id>)
const BIND_TABS = [
  { id: 'combat', actions: COMBAT_ACTIONS },
  { id: 'general', actions: SYSTEM_ACTIONS },
];
// Steuerungsmodi: der Controller funktioniert in jedem Modus zusätzlich; im Modus „Controller“ zeigen alle
// Hinweise seine Tasten, die Tastatur gilt dort mit der Belegung von „Nur Tastatur“
const CONTROL_MODES = ['keyboard', 'mouse', 'gamepad'];
const SYSTEM_DEFAULTS = {
  interact: ['KeyE', null],   // Händler ansprechen, durchs Tor treten (ENTER geht immer)
  reroll:  ['KeyR', null],    // Segenswahl: Knochenwürfel einsetzen
  pause:   ['KeyP', null],    // ESC pausiert zusätzlich immer
  help:    ['KeyH', null],    // Tastenleiste ein/aus
  mute:    ['KeyM', null],
  lang:    ['KeyT', null],    // Sprache wechseln / switch language
  crt:     ['KeyC', null],    // Röhren-Filter / CRT filter
  fullscreen: ['KeyF', null], // Vollbild (Fullscreen-API) / fullscreen
};
const DEFAULT_BINDINGS = {
  keyboard: {
    left:    ['KeyA', 'ArrowLeft'],
    right:   ['KeyD', 'ArrowRight'],
    up:      ['KeyW', 'ArrowUp'],
    down:    ['KeyS', 'ArrowDown'],
    slash:   ['KeyJ', null],
    kick:    ['KeyK', null],
    block:   ['KeyL', null],
    dodge:   ['ShiftLeft', 'ShiftRight'],
    special: ['Space', null],
    smash:   [null, null],      // Erdspalter auf eigener Taste (Ducken in der Luft geht immer)
    potion:  ['KeyQ', 'KeyU'],
    ...SYSTEM_DEFAULTS,
  },
  mouse: {
    left:    ['KeyA', null],
    right:   ['KeyD', null],
    up:      ['KeyW', null],
    down:    ['KeyS', null],
    slash:   ['Mouse0', null],
    kick:    ['KeyF', 'Mouse3'],
    block:   ['Mouse2', null],
    dodge:   ['ShiftLeft', 'Mouse4'],
    special: ['Space', 'Mouse1'],
    smash:   [null, null],
    potion:  ['KeyQ', null],
    ...SYSTEM_DEFAULTS,
    fullscreen: ['KeyV', null], // F ist hier Tritt
  },
  // Controller: gilt immer zusätzlich zum Tastaturmodus (eigene Seite im Belegungsmenü)
  gamepad: {
    left:    ['PadLsLeft', 'PadLeft'],
    right:   ['PadLsRight', 'PadRight'],
    up:      ['PadA', null],
    down:    ['PadLsDown', 'PadDown'],
    slash:   ['PadX', null],
    kick:    ['PadY', null],
    block:   ['PadLT', null],
    dodge:   ['PadB', null],
    special: ['PadRT', null],
    smash:   [null, null],
    potion:  ['PadLB', null],
    interact: ['PadUp', 'PadLsUp'],   // beim Händler / vor dem Tor nach oben drücken
    reroll:  ['PadRB', null],
    pause:   [null, null],            // Start pausiert immer (KEYS.pause)
    help:    ['PadView', null],
    mute:    [null, null],
    lang:    [null, null],
    crt:     [null, null],
    fullscreen: [null, null],   // Controller-Tasten gelten nicht als Nutzergeste – der Browser lehnt das Vollbild ab
  },
};
// Developer-Modus (nur mit index.html?dev=1, js/dev.js): feste Schnelltasten im Kampf.
// F1, F5, F11 und F12 bleiben dem Browser (Hilfe, Neuladen, Vollbild, Entwicklerwerkzeuge).
const DEV_KEYS = {
  menu:    ['Backquote'],   // ^ auf QWERTZ, ` auf QWERTY: Dev-Menü
  god:     ['F2'],
  oneHit:  ['F3'],
  killAll: ['F4'],
  skip:    ['F6'],          // Welle überspringen, im Bosskampf die Phase
  refill:  ['F7'],          // heilen, volle Wut und Ausdauer
  hitbox:  ['F8'],
  speed:   ['F9'],          // Spieltempo durchschalten
};
const DEV_SPEEDS = [0.25, 0.5, 1, 2, 4];

const HOLD_ACTIONS = ['left', 'right', 'down', 'block'];   // gehalten – das Mausrad kann sie nicht auslösen
const RESERVED_CODES = ['Escape', 'Enter', 'NumpadEnter', 'PadMenu']; // Pause und Menüs bleiben immer erreichbar

const PLAYER = {
  speed: 240,
  jumpV: 640,
  jumpV2: 560,           // Doppelsprung: einmal pro Luftphase
  gravity: 1900,
  maxHp: 100,
  w: 36,
  h: 80,
  crouchH: 52,
  invuln: 0.9,           // Unverwundbarkeit nach einem vollen Treffer (s) – gegen Trefferketten mehrerer Gegner
  perfectWindow: 0.15,   // Block kurz vor dem Treffer = perfekter Block
  blockReduce: 0.8,      // −80 % Schaden beim Blocken
  blockSpeed: 0.4,
  crouchSpeed: 0.3,
  blockEndCd: 0.1,
  buffer: 0.12,          // Eingabepuffer für Angriffe
};

// Reichweite = Abstand über die Körperkante hinaus
const ATTACKS = {
  slash: { windup: 0.10, active: 0.08, recovery: 0.28, dmg: 20, reach: 70, kb: 220, hitstop: 0.05, shake: 5, energy: 8, top: -88, bottom: -10 },
  kick:  { windup: 0.06, active: 0.08, recovery: 0.20, dmg: 6,  reach: 45, kb: 420, hitstop: 0.03, shake: 3, energy: 4, top: -56, bottom: -14 },
};

// Wählbare Barbaren. attacks überschreibt einzelne Angriffe aus ATTACKS, whirl und smash einzelne Werte aus WHIRL
// und SMASH (sonst gilt der Standard); perks = Eigenheiten. Tritt, Block, Rolle und Doppelsprung sind für alle gleich.
//   sprite = Bogen in assets/sprites/manifest.js, trail = Farbe (r,g,b) und Radius der Hiebspur,
//   sfx = Namen der Töne in Sfx, icon = Symbol in der Ruhmeshalle (ICONS in js/render.js),
//   voice = Stimmlage der Kampfschreie (1 = normal, kleiner = tiefer)
//   perks: riposte (RIPOSTE), chain (Klingenkette, CHAIN), ironWill (IRONWILL), cleave (Schildspalter, CLEAVE),
//          curse (Fluchmal, HEX), harvest (Seelenernte: Wut je Fluchbruch, HEX.energy),
//          bleed (Blutung, BLEED), rage (Raserei: schneller je Kombo-Stufe, RAGE)
//   attacks.slash.cuts = so viele Schnitte in einem Hieb (jeder trifft jeden Gegner einmal)
const HEROES = {
  // Korvan, der Duellant: schnelle Klinge, Riposte nach dem perfekten Block, Ausfallstich am Ende der Klingenkette;
  // Klingensturm (mehr, leichtere Treffer, volles Lauftempo), Sturzklinge (kleiner, kürzer betäubt, schneller bereit)
  sword: {
    sprite: 'player', icon: 'sword', voice: 1,
    attacks: {},
    whirl: { duration: 0.9, hits: 5, dmg: 10, kb: 80, move: 1, style: 'storm' },
    smash: { radius: 100, stun: 1.2, cd: 5 },
    perks: { riposte: true, chain: true },
    trail: { rgb: '255,200,140', rad: 52 },
    sfx: { swing: 'swing', hit: 'hit' },
  },
  // Grakhul, der Unaufhaltsame: zweihändige Kriegsaxt, langes Ausholen, verheerender Treffer
  // (Energie je Treffer höher, damit der Wirbel etwa gleich schnell lädt); Eiserner Wille, Schildspalter;
  // Schlachtmühle (steht still, weiter, Endschlag), Erdriss (Schockwelle über den Boden, länger Abklingzeit)
  axe: {
    sprite: 'axeman', icon: 'axe', voice: 0.88,
    attacks: {
      slash: { windup: 0.22, active: 0.10, recovery: 0.50, dmg: 30, reach: 84, kb: 320, hitstop: 0.08, shake: 8, energy: 12, top: -96, bottom: -6 },
    },
    whirl: { duration: 1.1, hits: 3, radius: 140, kb: 40, move: 0, style: 'mill',
      finisher: { raise: 0.65, at: 0.85, dmg: 30, stagger: 0.8, kb: 420 } },
    smash: { cd: 10, rift: { reach: 240, speed: 800, stun: 1.0 } },
    perks: { ironWill: true, cleave: true },
    trail: { rgb: '255,160,110', rad: 64 },
    sfx: { swing: 'axeSwing', hit: 'axeHit' },
  },
  // Vesh'kar, der Blutrufer: Knochenstab auf mittlere Reichweite, Fluchmale (HEX) und Seelenernte;
  // Seelensog (zieht heran statt wegzustoßen, pull), Blutbann (kürzer betäubt, dafür ein Bannkreis, WARD)
  staff: {
    sprite: 'hexer', icon: 'staff', voice: 0.8, aura: 'hexGlow',
    attacks: {
      slash: { windup: 0.16, active: 0.10, recovery: 0.30, dmg: 14, reach: 90, kb: 200, hitstop: 0.05, shake: 5, energy: 9, top: -96, bottom: -8 },
    },
    whirl: { duration: 0.9, hits: 3, dmg: 10, radius: 125, kb: 0, move: 0.35, style: 'vortex', pull: true },
    smash: { dmg: 10, stun: 0.8, ward: true },
    perks: { curse: true, harvest: true },
    trail: { rgb: '190,110,255', rad: 60 },
    sfx: { swing: 'staffSwing', hit: 'staffHit' },
  },
  // Rhazka, die Krallenbestie: zwei Metallklauen, Doppelschnitt auf kurze Reichweite (wenig Energie je Schnitt),
  // Blutung (BLEED) und Raserei (RAGE); Reißwirbel (bohrt sich waagerecht durch die Arena, DRILL),
  // Raubvogelsturz (schräg voraus, der Gegner am Landepunkt wird aufgespießt, DIVE)
  claw: {
    sprite: 'clawer', icon: 'claw', voice: 1.25, aura: 'clawGlow',
    attacks: {
      slash: { windup: 0.07, active: 0.14, recovery: 0.13, dmg: 9, reach: 55, kb: 110, hitstop: 0.03, shake: 3, energy: 4, top: -86, bottom: -12, cuts: 2 },
    },
    whirl: { duration: 0.6, hits: 6, dmg: 7, radius: 58, kb: 150, move: 0, style: 'drill', drill: true },
    smash: { radius: 90, stun: 1.0, dive: true },
    perks: { bleed: true, rage: true },
    trail: { rgb: '150,205,255', rad: 46 },
    sfx: { swing: 'clawSwing', hit: 'clawHit' },
  },
};
const HERO_IDS = Object.keys(HEROES);
const isHeroId = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(HEROES, id);   // nie Object-Erbstücke wie „toString“
const heroId = (id) => (isHeroId(id) ? id : 'sword');
const heroAttack = (id, type) => HEROES[heroId(id)].attacks[type] || ATTACKS[type];
const heroPerk = (id, perk) => !!(HEROES[heroId(id)].perks || {})[perk];

// Wirbel: hits Treffer (Sturmwirbel +1), gleichmäßig über die Dauer verteilt; move = Lauftempo im Wirbel (Faktor)
//   finisher = Endschlag: bis raise·Dauer drehen (dort fallen die Treffer), dann Ausholen, bei at·Dauer der Schlag
//     (Schaden, Taumeln, Rückstoß), danach geduckt bis zum Ende; style = Zeichnung des Rings
const WHIRL = { duration: 0.6, hits: 3, dmg: 15, radius: 110, kb: 380, move: 0.5, style: 'ring' };
const heroWhirl = (id) => ({ ...WHIRL, ...(HEROES[heroId(id)].whirl || {}) });
// Zeitspanne, über die sich die Treffer des Wirbels verteilen (mit Endschlag: nur die Drehphase)
const whirlSpan = (W) => W.duration * (W.finisher ? W.finisher.raise : 1);
// Eigenheiten der Barbaren (perks in HEROES):
//   Riposte: nach einem perfekten Block ist der nächste Hieb binnen window s eine Riposte (Schaden × mul, bricht die Deckung)
//   Klingenkette: der n. treffende Hieb in Folge (Start ≤ gap s nach dem Ende des vorigen) wird zum Ausfallstich:
//     Reichweite +reach, Schaden × mul, Rückstoß × kb, Satz nach vorn mit lunge px/s
//   Eiserner Wille: ein voller Treffer im Ausholen oder Treffen des Hiebs bricht ihn nicht ab, Schaden × mul
//   Schildspalter: hits Axthiebe auf denselben Schild binnen window s brechen die Deckung
// Gewöhnliche Blutsegen, die an eine Handlung knüpfen (js/boons.js) – Wirkung je Stufe, gelesen über boonN(p, id):
//   spikes = Schaden der Rolle durch einen Gegner · momentum = Zuschlag auf den ersten Hieb nach der Rolle (window s)
//   skyfall = Zuschlag auf Hiebe und Tritte in der Luft · windstep = Nachlass auf die Ausdauer des Doppelsprungs (nie unter floor)
//   reprisal = Wut und Ausdauer je perfektem Block · crusher = Zuschlag gegen Taumelnde und Betäubte
//   opener = Zuschlag auf den ersten Treffer gegen Unverletzte · tempo = Anteil der Kombo, der einen vollen Treffer übersteht (höchstens cap)
//   reaper = Ausdauer je Tötung · laststand = Zuschlag auf allen Schaden unter hp Leben · hoard = Gold
//   lean = Chance, dass eine Karte der gewöhnlichen Wahl aus schon getragenen Segen stammt (Neigung)
const GIFT = {
  spikes: { dmg: 8 }, momentum: { mul: 0.3, window: 1.5 }, skyfall: { mul: 0.2 }, windstep: { cut: 0.3, floor: 0.1 },
  reprisal: { energy: 10, stamina: 10 }, crusher: { mul: 0.2 }, opener: { mul: 0.3 }, tempo: { keep: 0.25, cap: 0.8 },
  reaper: { stamina: 5 }, laststand: { hp: 0.35, mul: 0.15 }, hoard: { mul: 0.07 }, lean: 0.6,
  frenzy: 0.05,   // Raserei (selten): Zuschlag je Combo-Stufe
  quake: { reach: 90, stagger: 0.6 },   // Erdstoß (selten): Umkreis und Taumeln nach einem treffenden Tritt
};
// Barbaren-Segen (seltene Blutsegen je Barbar, js/boons.js) – verändern Eigenheit, Wirbel oder Erdspalter:
//   Korvan:   flow = so lange gilt die Kette nach der Riposte · pierce = Taumeln durch den Ausfallstich · gale = Sekunden je Wirbeltreffer
//   Grakhul:  wall = Faktor des Eisernen Willens und Wut je durchgestandenem Treffer · sunder = Zuschlag auf Taumelnde und Betäubte
//   Vesh'kar: spread = Reichweite des überspringenden Mals · feast = Heilung je Fluchbruch · ward = Dauer des Bannkreises, Mal alle every s
//   Rhazka:   deep = Stapel der Blutung · scent = Reichweite und Wut beim Tod eines Blutenden · hunt = Obergrenze der Raserei
const KIN = {
  flow: { gap: 1.0 }, pierce: { stagger: 0.6 }, gale: { cut: 0.5 },
  wall: { mul: 0.5, energy: 15 }, sunder: { mul: 1.5 },
  spread: { reach: 120 }, feast: { heal: 3 }, ward: { life: 6, every: 1.5 },
  deep: { max: 3 }, scent: { reach: 100, energy: 5 }, hunt: { rage: 0.3 },
};
// Bund-Segen (seltene Blutsegen, js/boons.js): erscheinen erst, wenn beide Voraussetzungen (needs) getragen werden
//   counter = Umkreis und Taumeln nach dem perfekten Block · rush = ab dieser Combo (mult) heilen Tötungen heal-fach, dazu Wut
//   shadow = Fenster nach der Rolle, Faktor und Taumeln des Tritts · bolt = Wut je Getroffenem des Erdspalters
//   wind = unter hp Leben einmal je Welle heal des Lebens zurück
const BOND = {
  counter: { reach: 90, stagger: 0.6 }, rush: { mult: 2, heal: 1.5, energy: 5 }, shadow: { window: 1, mul: 2, stagger: 0.9 },
  bolt: { energy: 8 }, wind: { hp: 0.3, heal: 0.15 },
};
// Aufstehen statt sterben (cheatDeath): Anteil des Lebensmaximums bei Unbeugsam bzw. Phönixfeder
const REVIVE = { undying: 0.3, phoenix: 0.5 };
// Combo-Stufen (comboMult): alle hits Treffer eine, höchstens max
const COMBO = { hits: 5, max: 6 };
const RIPOSTE = { window: 1.2, mul: 2 };
const CHAIN = { gap: 0.5, n: 3, reach: 40, mul: 1.5, kb: 1.5, lunge: 260 };
const IRONWILL = { mul: 0.7, floor: 0.25 };   // floor: Eisenwille-Gurt (Händler) dämpft nie stärker
// Schildbuckel (Händler): je Stufe stagger s längeres Taumeln nach dem perfekten Block, push Rückstoß beim Block
const SHIELD_BASH = { base: 0.7, stagger: 0.3, push: 140 };
const CLEAVE = { hits: 2, window: 2 };
//   Fluchmal (Vesh'kar): Hieb, Seelensog und Blutbann setzen je ein Mal (auch durch einen Schild), höchstens max;
//     das max. Mal lässt den Fluch zerbersten: dmg Schaden (× Hiebschaden-Segen), durchschlägt Panzer und Standfestigkeit,
//     bricht die Panzerung von Gepanzert, stoppt Regeneration calm s; Male verblassen nach fade s ohne neues Mal.
//     Seelenernte: jeder Fluchbruch gibt energy Wut. shade = Schattenfluch des Schattenbarbaren am Barbaren
//     (Schaden × Hiebschaden des Schattens, Taumeln daze s)
//   Seelensog: zieht jeden Getroffenen bis auf gap px an den Rand des Barbaren heran (nicht Bosse, Kopfgeld, Schatten)
//   Bannkreis (Blutbann): liegt life s in der Breite des Aufpralls; Gegner darin laufen mit slow (Kopfgeld-Ziel,
//     Goldgeist: fleeSlow), holen mit windup-fachem Tempo aus, springen und tauchen nicht
const HEX = { max: 3, fade: 4, dmg: 25, kb: 160, stagger: 0.6, calm: 3, energy: 10, shade: 1.2, daze: 0.35 };
const VORTEX = { gap: 6 };
const WARD = { life: 3, slow: 0.4, fleeSlow: 0.7, windup: 0.5 };
//   Blutung (Rhazka): Krallenhieb, Reißwirbel und Aufspießen lassen bluten – t s lang dps Schaden je Sekunde, stapelt
//     nicht (frischt nur auf), stoppt die Regeneration, geht durch jeden Panzer; shade = Blutung des Schattens am Barbaren
//   Raserei: je Kombo-Stufe (alle 5 Treffer) step schneller (Hieb, Tritt, Lauf), höchstens max; ein voller Treffer am
//     Barbaren reißt die Kombo und damit die Raserei ab
//   Reißwirbel: bohrt sich dist px (× Sturmwirbel/Wirbelkette) in Blickrichtung durch die Arena, trifft jeden Gegner
//     höchstens perFoe-mal; prallt an Arenawand, Säule, Stürmendem und gehobenem Schild ab und dreht dort aus
//   Raubvogelsturz: stürzt schräg mit fallV px/s, Landepunkt dist px voraus (Rabenschwinge: × Sprungkraft); wer am Landepunkt
//     steht (reach px), wird aufgespießt: Erdspalter-Schaden × impale, Betäubung stun s (Champions × SMASH.eliteStun)
const BLEED = { t: 2, dps: 3, shade: 2.5, shadeT: 2 };
const RAGE = { step: 0.05, max: 0.2 };
const DRILL = { dist: 260, perFoe: 2 };
const DIVE = { dist: 120, fallV: 1150, reach: 28, impale: 3, stun: 2.2 };
const ENERGY = { max: 100, kill: 15, perfectBlock: 10 };

// Ausdauer für Rolle und Block: volle Leiste = 4 Aktionen, leer → voll in ca. 7 s
// perfectBack = Ladungen, die ein perfekter Block zurückgibt
const STAMINA = { max: 100, cost: 25, regen: 20, perfectBack: 1 };

/* Meisterschaft (js/mastery.js): jeder Barbar steigt über alle Läufe hinweg bis Grad maxRank auf.
   Kurve: Grad n → n + 1 kostet base + step · (n − 1) EP. Nach dem höchsten Grad gibt es je star EP einen Ruhmesstern.
   xp = EP je Quelle: wave (überstandene Welle), boss + bossPos · Platz im Durchgang (bossPos), realm (Reich zum ersten Mal
   mit diesem Barbaren), victory (Baal gestürzt), kills (so viele Erschlagene geben 1 EP); tier = Faktor je Stufe (Normal, Hart, Albtraum) */
// MASTERY_HARD_HINT = ab diesem Grad weist die Stufenwahl auf Hart hin
const MASTERY_HARD_HINT = 50;
const MASTERY = {
  base: 60, step: 12, maxRank: 100, star: 1500,
  xp: { wave: 10, boss: 30, bossPos: 10, realm: 25, victory: 100, kills: 5 },
  tier: [1, 1.5, 2],
};
/* Meister-Werte des Barbaren (p.mx): neutral = keine Narbe. Faktoren (1) und Zuschläge (0):
   hp Leben · dmg ausgeteilter Schaden · stamina Ausdauer-Erholung · energy Wut-Gewinn · taken erlittener Schaden ·
   ws Wirbel- und Erdspalter-Schaden · speed Lauftempo · slash Hiebschaden (Grundwert) · reach Hiebreichweite · windup Ausholen ·
   perfectWin, riposteWin, riposteMul, riposteEnergy, chainMul, chainGap, chainReach, perfectBack (Korvan) ·
   ironMul, blockChip, finisher, cleaveWin, riftReach (Grakhul) · hexFade, hexDmg, hexEnergy, hexCalm, wardLife, smashStun (Vesh'kar) ·
   bleedT, bleedDps, bleedHeal, rageStep, rageMax, drillDist, impale, diveStun (Rhazka) · smashCd, whirlHits, whirlRadius (Wirbel/Erdspalter) */
const MX_NEUTRAL = {
  hp: 0, dmg: 1, stamina: 1, energy: 1, taken: 1, ws: 1, speed: 1, slash: 0, reach: 0, windup: 1,
  perfectWin: 0, riposteWin: 0, riposteMul: 1, riposteEnergy: 0, chainMul: 1, chainGap: 0, chainReach: 0, perfectBack: 0,
  ironMul: 1, blockChip: 1, finisher: 0, cleaveWin: 0, riftReach: 0,
  hexFade: 0, hexDmg: 0, hexEnergy: 0, hexCalm: 0, wardLife: 0, smashStun: 0,
  bleedT: 0, bleedDps: 0, bleedHeal: 0, rageStep: 0, rageMax: 0, drillDist: 0, impale: 0, diveStun: 0,
  smashCd: 0, whirlHits: 0, whirlRadius: 1,
};
/* Pfad je Barbar: base = die vier Grundnarben (jeder Grad, der nicht durch 5 teilbar ist, reihum Leben → Schaden →
   Ausdauer → Rollenwert; add je Narbe), scars = Barbaren-Narben auf Grad 5, 15 … 95 (add = Zuschlag, mul = Faktor).
   Texte: scar.base.<id>.* bzw. scar.<hero>.<id>.* in js/i18n.js */
const MASTERY_PATH = {
  sword: {
    base: [{ id: 'hp', key: 'hp', add: 2 }, { id: 'dmg', key: 'dmg', add: 0.0125 }, { id: 'stamina', key: 'stamina', add: 0.015 }, { id: 'energy', key: 'energy', add: 0.015 }],
    scars: [
      { rank: 5, id: 'steady', key: 'perfectWin', add: 0.03 }, { rank: 15, id: 'patience', key: 'riposteWin', add: 0.3 },
      { rank: 25, id: 'reply', key: 'riposteMul', mul: 2.25 / 2 }, { rank: 35, id: 'thrust', key: 'chainMul', mul: 1.75 / 1.5 },
      { rank: 45, id: 'plunge', key: 'smashCd', add: 1 }, { rank: 55, id: 'tempest', key: 'whirlHits', add: 1 },
      { rank: 65, id: 'flow', key: 'chainGap', add: 0.15 }, { rank: 75, id: 'breath', key: 'perfectBack', add: 1 },
      { rank: 85, id: 'fury', key: 'riposteEnergy', add: 10 }, { rank: 95, id: 'lunge', key: 'chainReach', add: 20 },
    ],
  },
  axe: {
    base: [{ id: 'hp', key: 'hp', add: 3 }, { id: 'dmg', key: 'dmg', add: 0.01 }, { id: 'stamina', key: 'stamina', add: 0.01 }, { id: 'taken', key: 'taken', add: -0.005 }],
    scars: [
      { rank: 5, id: 'iron', key: 'ironMul', mul: 0.6 / 0.7 }, { rank: 15, id: 'guard', key: 'blockChip', mul: 0.9 },
      { rank: 25, id: 'haste', key: 'windup', mul: 0.9 }, { rank: 35, id: 'mill', key: 'whirlRadius', mul: 1.1 },
      { rank: 45, id: 'finisher', key: 'finisher', add: 10 }, { rank: 55, id: 'sunder', key: 'cleaveWin', add: 1 },
      { rank: 65, id: 'rift', key: 'riftReach', add: 40 }, { rank: 75, id: 'quake', key: 'smashCd', add: 2 },
      { rank: 85, id: 'hide', key: 'taken', add: -0.05 }, { rank: 95, id: 'cleaver', key: 'slash', add: 5 },
    ],
  },
  staff: {
    base: [{ id: 'hp', key: 'hp', add: 2 }, { id: 'dmg', key: 'dmg', add: 0.0075 }, { id: 'stamina', key: 'stamina', add: 0.015 }, { id: 'ws', key: 'ws', add: 0.02 }],
    scars: [
      { rank: 5, id: 'linger', key: 'hexFade', add: 1 }, { rank: 15, id: 'break', key: 'hexDmg', add: 5 },
      { rank: 25, id: 'harvest', key: 'hexEnergy', add: 3 }, { rank: 35, id: 'ward', key: 'wardLife', add: 0.5 },
      { rank: 45, id: 'vortex', key: 'whirlRadius', mul: 1.1 }, { rank: 55, id: 'calm', key: 'hexCalm', add: 1 },
      { rank: 65, id: 'bind', key: 'smashStun', add: 0.2 }, { rank: 75, id: 'ruin', key: 'hexDmg', add: 5 },
      { rank: 85, id: 'reach', key: 'reach', add: 8 }, { rank: 95, id: 'maw', key: 'whirlHits', add: 1 },
    ],
  },
  claw: {
    base: [{ id: 'hp', key: 'hp', add: 1 }, { id: 'dmg', key: 'dmg', add: 0.01 }, { id: 'stamina', key: 'stamina', add: 0.02 }, { id: 'speed', key: 'speed', add: 0.0075 }],
    scars: [
      { rank: 5, id: 'gash', key: 'bleedT', add: 0.5 }, { rank: 15, id: 'vein', key: 'bleedDps', add: 1 },
      { rank: 25, id: 'frenzy', key: 'rageStep', add: 0.01 }, { rank: 35, id: 'drill', key: 'drillDist', add: 30 },
      { rank: 45, id: 'rage', key: 'rageMax', add: 0.05 }, { rank: 55, id: 'impale', key: 'impale', add: 0.5 },
      { rank: 65, id: 'talon', key: 'slash', add: 1 }, { rank: 75, id: 'pin', key: 'diveStun', add: 0.4 },
      { rank: 85, id: 'flood', key: 'bleedDps', add: 1 }, { rank: 95, id: 'feast', key: 'bleedHeal', add: 2 },
    ],
  },
};
/* Startvorteile auf Grad 10, 20 … 100 – für alle Barbaren gleich (Texte: scar.perk.<id>.*):
   potions/gold/dice zu Laufbeginn, rite = Erste Weihe vor Welle 1 (2 = selten), phoenix = Phönixfeder, haggle = Händlerrabatt */
const MASTERY_PERKS = [
  { rank: 10, id: 'potion', potions: 1 }, { rank: 20, id: 'gold', gold: 50 }, { rank: 30, id: 'dice', dice: 1 },
  { rank: 40, id: 'rite', rite: 1 }, { rank: 50, id: 'phoenix', phoenix: 1 }, { rank: 60, id: 'potion2', potions: 1 },
  { rank: 70, id: 'gold2', gold: 100 }, { rank: 80, id: 'dice2', dice: 1 }, { rank: 90, id: 'haggle', haggle: 0.1 },
  { rank: 100, id: 'rareRite', rite: 1 },
];
// Ausweichrolle: Dauer, Starttempo (fällt ab, ~170 px), Unverwundbarkeitsfenster, Abklingzeit
const DODGE = { dur: 0.36, speed: 560, iStart: 0.02, iEnd: 0.28, cd: 0.12 };
// Erdspalter: nach dem Doppelsprung (unten drücken) stürzt der Barbar herab und betäubt alles ringsum.
//   hang = Schweben vor dem Sturz, fallV = Sturztempo, recover = Erholung nach dem Aufprall (s),
//   radius = Reichweite ab Körpermitte, stun = Betäubung (Champions × eliteStun), cd = Abklingzeit ab Aufprall,
//   invuln = Unverwundbarkeit nach dem Aufprall (im Sturz ist er es ohnehin), flip = Dauer des Saltos beim Doppelsprung,
//   cdMin = kürzeste Abklingzeit (Erdgrollen und Bebenstein zusammen)
// Glutkrater (seltener Blutsegen): der Aufprall hinterlässt brennenden Boden, der Gegner darin versengt
const CRATER = { life: 3, dps: 8, w: 150 };
// Standfestigkeit der Schwergewichte: nach `hits` Taumlern in Folge (Abstand je < `window` s)
// schütteln sie den nächsten Treffer ab, sind `armorT` s gepanzert und schlagen sofort zurück.
// Erdspalter und Erdstoß betäuben sie trotzdem. Grundwerte (Normal); hits und armorT je Stufe in NG_PLUS[n].poise.
const POISE = { hits: 2, window: 1.0, armorT: 1.4 };
// Zorn der Schwergewichte (ab Hart, unter NG_PLUS[n].wrath Lebensanteil): roter Dampf und ein Brüllen,
//   speed = Faktor aufs Lauftempo, windup = Faktor aufs Ausholen, steam = Takt des Dampfs (s).
//   Hiebe lassen sie nicht mehr taumeln, Tritte schon; der Erdspalter betäubt sie weiter (Enemy.armored, heavyWrath).
const WRATH = { speed: 1.2, windup: 0.85, steam: 0.12 };
// Schwarmverhalten der Nahkämpfer (js/entities.js, js/game.js):
//   gap = Mindestlücke zwischen zwei Gegnern auf derselben Seite (px), lurk = Lauerabstand zum Barbaren (px,
//   außerhalb der Erdstoß-Reichweite), lurkIn = so weit darunter weicht ein Lauernder zurück, backoff = Tempo dabei,
//   stagger = Mindestabstand zwischen zwei Nahkampf-Angriffen (s), spawnBias = Chance, auf der leereren Seite zu erscheinen
const MOB = { gap: 14, lurk: [170, 250], lurkIn: 25, backoff: 0.85, stagger: 0.35, spawnBias: 0.7, push: 240 };
// Gedränge (nur in Wellen, updateJostle in js/entities.js): steckt ein Vorrückender hinter einem Verbündeten fest,
//   drängelt er je nach Rolle – Springer springen über ihn, Schwergewichte stoßen Kleinere beiseite, Schildträger sind eine Wand.
//   wait = so lange (s) muss er feststecken, cd = Pause je Seite nach einem Manöver (Hart; je Stufe über tierAI().jostle),
//   vault = Übersprung (crouch = Ducken vorher, s; over = Scheitel so hoch über dem Kopf des Vordermanns, px – daraus die Flugzeit),
//   shove = Stoß (windup = Ausholen, past = so weit hinter dem Schwergewicht landet der Gestoßene, px – daraus sein Rückstoß,
//   hop = sein Hüpfer, stagger = sein Taumeln; kein Schaden),
//   downed = Taumeln eines in der Luft getroffenen Springers (s), land = Atempause nach der Landung (cooldown, s)
const JOSTLE = { wait: 0.4, cd: 3.5, vault: { crouch: 0.2, over: 30 },
  shove: { windup: 0.25, past: 24, hop: 420, stagger: 0.6 }, downed: 1.0, land: 0.3 };
// Gegner lesen den Kampf (js/entities.js):
//   blockHold = so lange (s) muss ein Block stehen, bis Nahkämpfer ihn aussitzen, wait = so lange warten sie höchstens (s),
//   heavyUnblock = Zusatzchance der Schwergewichte auf den roten Hieb gegen einen Blockenden (erst ab Welle mit diff.unblock > 0),
//   rollWindow = so lange nach einer Rolle setzen Springer nach (s), rollChase = zusätzliche Reichweite dabei (px)
const READ = { blockHold: 0.35, wait: [0.4, 0.9], heavyUnblock: 0.25, rollWindow: 0.35, rollChase: 40 };
// Fernkämpfer: behind = so weit (px) hinter dem äußersten Nahkämpfer ihrer Seite, maxDist = höchstens so weit vom Barbaren,
//   flee = Tempo beim Zurückweichen vor einem Ansturm, backShot = zusätzliches Abklingen, wenn der Barbar ihnen den Rücken zukehrt
const RANGED_AI = { behind: 70, maxDist: 440, flee: 1.2, backShot: 0.6 };
// Angriffsdirektor (js/game.js): ein Token weniger bei Leben unter lowHp oder relief s nach einem vollen Treffer,
//   eines mehr bei einer Combo ab dominate Treffern, calm s ohne Treffer und mehr als der Hälfte Leben
const DIRECTOR = { lowHp: 0.3, relief: 2.0, dominate: 15, calm: 8 };
// Gegen das Dauerspringen (js/entities.js, js/game.js):
//   leapMax = so hoch (px) springen Springer einem Barbaren in der Luft höchstens nach,
//   heavyUp = so viel höher (px) reicht der Hieb der Schwergewichte, aimVyMax = steilste Flugbahn gezielter Geschosse (px/s),
//   jump2Cost = Ausdauer für den Doppelsprung (so viel wie eine Rolle; verhindert ihn nie, im Bosskampf frei, der Erdspalter erstattet sie),
//   in der Luft lädt die Ausdauer nicht nach (außer im Bosskampf, js/entities.js Player.update),
//   landLag = nach der Landung aus dem Doppelsprung so lange (s) kein Angriff, Block, Rolle oder Sprung
const AIR = { leapMax: 140, heavyUp: 40, aimVyMax: 300, jump2Cost: STAMINA.cost, landLag: 0.12 };
const SMASH = { hang: 0.08, fallV: 1500, recover: 0.25, radius: 130, dmg: 12, stun: 1.6, eliteStun: 0.6, kb: 200, energy: 4, cd: 8, invuln: 0.3, flip: 0.3, cdMin: 2 };
// Erdspalter je Barbar: Overrides aus HEROES.smash; rift = Erdriss (Schockwelle läuft bis reach px je Seite mit speed px/s,
//   betäubt am Boden stun s, Champions × eliteStun)
const heroSmash = (id) => ({ ...SMASH, ...(HEROES[heroId(id)].smash || {}) });

// Gegnertypen. role bestimmt Verhalten und Darstellung:
//   lunger = Springer (Satz nach vorn), guard = Schildträger (Tritt bricht die Deckung),
//   ranged = Fernkämpfer (Geschoss auf Kopfhöhe), heavy = Schwergewicht (Panzerung, unblockbare Hiebe)
// trail = Farbe der Angriffsspur (r,g,b), proj = Geschoss-Aussehen, shieldSprite = Schild-Bogen
const ENEMY_TYPES = {
  /* ---- Ruinen (Welle 1–5) ---- */
  ghoul: {
    role: 'lunger', walkFps: 11,
    hp: 30, dmg: 8, speed: 150, w: 34, h: 58, reach: 46,
    windup: 0.38, active: 0.22, recover: 0.6, score: 100, kbResist: 1,
    blood: ['#3f5a2a', '#6b8a3a', '#2c3d1e'],
  },
  cultist: {
    role: 'guard', walkFps: 6, shieldSprite: 'shield', trail: '220,120,120',
    hp: 45, dmg: 11, speed: 85, w: 38, h: 78, reach: 40,
    windup: 0.45, active: 0.12, recover: 0.7, score: 150, kbResist: 0.85, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  archer: {
    role: 'ranged', walkFps: 7, proj: 'arrow',
    hp: 28, dmg: 9, speed: 95, w: 30, h: 74, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.3, score: 150, kbResist: 1.1, ranged: true, preferDist: 360,
    blood: ['#d8d2c0', '#9a948a', '#e8e2d0'],
  },
  brute: {
    role: 'heavy', walkFps: 5, trail: '220,220,230',
    hp: 110, dmg: 22, speed: 58, w: 60, h: 104, reach: 96,
    windup: 0.6, active: 0.15, recover: 1.0, score: 300, kbResist: 0.35, armor: true,
    blood: ['#6a1010', '#9a1a1a', '#3a0808'],
  },

  /* ---- Finsterwald (Welle 6–10) ---- */
  werewolf: {
    role: 'lunger', walkFps: 12,
    hp: 36, dmg: 9, speed: 172, w: 40, h: 60, reach: 50,
    windup: 0.34, active: 0.22, recover: 0.55, score: 130, kbResist: 0.9,
    blood: ['#7a1414', '#a02020', '#4a2a1a'],
  },
  huntsman: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldbark', trail: '210,190,140',
    hp: 50, dmg: 12, speed: 92, w: 38, h: 82, reach: 44,
    windup: 0.44, active: 0.12, recover: 0.7, score: 180, kbResist: 0.85, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  spider: {
    role: 'ranged', walkFps: 10, proj: 'venom',
    hp: 30, dmg: 10, speed: 125, w: 48, h: 34, reach: 0,
    windup: 0.6, active: 0.1, recover: 1.2, score: 170, kbResist: 1.2, ranged: true, preferDist: 320,
    blood: ['#7ab03a', '#a8d84a', '#3a5a1a'],
  },
  treant: {
    role: 'heavy', walkFps: 4, trail: '190,220,150',
    hp: 125, dmg: 24, speed: 52, w: 64, h: 108, reach: 100,
    windup: 0.65, active: 0.15, recover: 1.0, score: 340, kbResist: 0.3, armor: true,
    blood: ['#5a3a1e', '#8a6a3a', '#2a3a14'],
  },

  /* ---- Sumpf (Welle 11–15) ---- */
  drowned: {
    role: 'lunger', walkFps: 9,
    hp: 42, dmg: 10, speed: 140, w: 36, h: 58, reach: 48,
    windup: 0.4, active: 0.24, recover: 0.6, score: 150, kbResist: 0.9,
    blood: ['#3a5a4a', '#5a7a5a', '#1e2e24'],
  },
  lizard: {
    role: 'guard', walkFps: 7, shieldSprite: 'shieldshell', trail: '170,230,190',
    hp: 55, dmg: 13, speed: 100, w: 38, h: 78, reach: 40,
    windup: 0.42, active: 0.12, recover: 0.7, score: 200, kbResist: 0.85, shield: true,
    blood: ['#2a6a3a', '#4a9a4a', '#1a3a1e'],
  },
  hag: {
    role: 'ranged', walkFps: 6, proj: 'poison',
    hp: 34, dmg: 11, speed: 85, w: 32, h: 74, reach: 0,
    windup: 0.7, active: 0.1, recover: 1.2, score: 190, kbResist: 1.1, ranged: true, preferDist: 380,
    blood: ['#5a2a6a', '#8a4a9a', '#2a1430'],
  },
  troll: {
    role: 'heavy', walkFps: 5, trail: '200,210,190',
    hp: 140, dmg: 26, speed: 55, w: 66, h: 106, reach: 104,
    windup: 0.62, active: 0.15, recover: 1.0, score: 380, kbResist: 0.3, armor: true,
    blood: ['#3a5a2a', '#6a8a3a', '#1e2e14'],
  },

  /* ---- Höhle (Welle 16–20) ---- */
  goblin: {
    role: 'lunger', walkFps: 13,
    hp: 34, dmg: 10, speed: 188, w: 30, h: 48, reach: 42,
    windup: 0.3, active: 0.2, recover: 0.5, score: 150, kbResist: 1.1,
    blood: ['#2a1a2a', '#5a2a3a', '#120a12'],
  },
  orcguard: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldorc', trail: '230,200,170',
    hp: 64, dmg: 15, speed: 92, w: 42, h: 80, reach: 48,
    windup: 0.42, active: 0.12, recover: 0.7, score: 230, kbResist: 0.8, shield: true,
    blood: ['#3a1a1a', '#6a1a1a', '#1a0a0a'],
  },
  thrower: {
    role: 'ranged', walkFps: 11, proj: 'spear',
    hp: 34, dmg: 12, speed: 125, w: 30, h: 50, reach: 0,
    windup: 0.55, active: 0.1, recover: 1.1, score: 200, kbResist: 1.1, ranged: true, preferDist: 340,
    blood: ['#2a1a2a', '#5a2a3a', '#120a12'],
  },
  warlord: {
    role: 'heavy', walkFps: 5, trail: '230,230,240',
    hp: 155, dmg: 29, speed: 60, w: 66, h: 106, reach: 104,
    windup: 0.58, active: 0.15, recover: 1.0, score: 420, kbResist: 0.3, armor: true,
    blood: ['#3a1a1a', '#6a1a1a', '#1a0a0a'],
  },

  /* ---- Höllen-Gemäuer (ab Welle 21) ---- */
  imp: {
    role: 'lunger', walkFps: 13,
    hp: 42, dmg: 12, speed: 192, w: 32, h: 56, reach: 46,
    windup: 0.3, active: 0.22, recover: 0.5, score: 190, kbResist: 1,
    blood: ['#ff7a2a', '#c02a10', '#5a0a04'],
  },
  hellknight: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldhell', trail: '255,140,60',
    hp: 78, dmg: 17, speed: 95, w: 42, h: 82, reach: 60,
    windup: 0.42, active: 0.12, recover: 0.7, score: 280, kbResist: 0.8, shield: true,
    blood: ['#ff7a2a', '#c02a10', '#5a0a04'],
  },
  pyromancer: {
    role: 'ranged', walkFps: 6, proj: 'fire',
    hp: 42, dmg: 14, speed: 95, w: 32, h: 78, reach: 0,
    windup: 0.6, active: 0.1, recover: 1.1, score: 250, kbResist: 1.05, ranged: true, preferDist: 380,
    blood: ['#ff7a2a', '#c02a10', '#5a0a04'],
  },
  demon: {
    role: 'heavy', walkFps: 5, trail: '255,120,50',
    hp: 175, dmg: 32, speed: 62, w: 70, h: 120, reach: 110,
    windup: 0.58, active: 0.15, recover: 1.0, score: 500, kbResist: 0.28, armor: true,
    blood: ['#ff7a2a', '#c02a10', '#5a0a04'],
  },

  /* ---- Krähenfriedhof (Zerbrochene Reiche, v0.7.3) ---- */
  gravehound: {
    role: 'lunger', walkFps: 12,
    hp: 36, dmg: 9, speed: 176, w: 40, h: 50, reach: 48,
    windup: 0.34, active: 0.22, recover: 0.55, score: 160, kbResist: 0.95,
    blood: ['#4a4a5a', '#6a6a7a', '#2a2a36'],
  },
  phantom: {
    role: 'guard', walkFps: 5, shieldSprite: 'shieldgrave', trail: '160,240,220',
    hp: 50, dmg: 13, speed: 90, w: 40, h: 80, reach: 62,
    windup: 0.44, active: 0.12, recover: 0.7, score: 210, kbResist: 0.85, shield: true,
    blood: ['#8affd8', '#4ac0b0', '#2a6a6a'],
  },
  banshee: {
    role: 'ranged', walkFps: 6, proj: 'soul',
    hp: 32, dmg: 10, speed: 95, w: 32, h: 74, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 190, kbResist: 1.1, ranged: true, preferDist: 380,
    blood: ['#c8d8e8', '#8a9ab0', '#4a5a6a'],
  },
  gravedigger: {
    role: 'heavy', walkFps: 5, trail: '210,200,170',
    hp: 140, dmg: 25, speed: 55, w: 64, h: 104, reach: 100,
    windup: 0.62, active: 0.15, recover: 1.0, score: 380, kbResist: 0.3, armor: true,
    blood: ['#5a4a3a', '#3a2a20', '#1e140e'],
  },

  /* ---- Pestdorf (Zerbrochene Reiche, v0.7.3) ---- */
  plaguerat: {
    role: 'lunger', walkFps: 14,
    hp: 28, dmg: 8, speed: 196, w: 34, h: 44, reach: 42,
    windup: 0.3, active: 0.2, recover: 0.5, score: 140, kbResist: 1.1,
    blood: ['#5a6a2a', '#8a9a3a', '#2a3414'],
  },
  warden: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldplague', trail: '210,220,150',
    hp: 60, dmg: 14, speed: 88, w: 42, h: 80, reach: 56,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.8, shield: true,
    blood: ['#6a1a1a', '#9a2a1a', '#3a0a0a'],
  },
  plaguedoc: {
    role: 'ranged', walkFps: 6, proj: 'vial',
    hp: 36, dmg: 11, speed: 90, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 200, kbResist: 1.1, ranged: true, preferDist: 380,
    blood: ['#7a9a3a', '#5a7a2a', '#2a3414'],
  },
  colossus: {
    role: 'heavy', walkFps: 4, trail: '190,220,120',
    hp: 150, dmg: 26, speed: 50, w: 70, h: 108, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.28, armor: true,
    blood: ['#7a9a3a', '#5a7a2a', '#2a3a14'],
  },

  /* ---- Wrackküste (Zerbrochene Reiche, v0.7.5) ---- */
  reefclaw: {
    role: 'lunger', walkFps: 12,
    hp: 38, dmg: 9, speed: 168, w: 46, h: 40, reach: 46,
    windup: 0.34, active: 0.22, recover: 0.55, score: 160, kbResist: 0.9,
    blood: ['#c86a3a', '#8a3a1e', '#e8a070'],
  },
  wrecker: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldshore', trail: '150,200,230',
    hp: 56, dmg: 13, speed: 92, w: 40, h: 80, reach: 52,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.85, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  harpooner: {
    role: 'ranged', walkFps: 7, proj: 'harpoon',
    hp: 34, dmg: 11, speed: 92, w: 32, h: 76, reach: 0,
    windup: 0.7, active: 0.1, recover: 1.3, score: 200, kbResist: 1.05, ranged: true, preferDist: 360,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  barnacle: {
    role: 'heavy', walkFps: 4, trail: '170,210,220',
    hp: 150, dmg: 25, speed: 52, w: 70, h: 110, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.28, armor: true,
    blood: ['#3a5a6a', '#5a7a8a', '#1a2a34'],
  },

  /* ---- Feld der Gefallenen (Zerbrochene Reiche, v0.7.5) ---- */
  berserker: {
    role: 'lunger', walkFps: 12,
    hp: 36, dmg: 10, speed: 180, w: 36, h: 62, reach: 50,
    windup: 0.32, active: 0.22, recover: 0.55, score: 170, kbResist: 0.95,
    blood: ['#7a1414', '#a02020', '#4a0a0a'],
  },
  legionnaire: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldfield', trail: '230,140,110',
    hp: 56, dmg: 13, speed: 88, w: 40, h: 80, reach: 56,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.85, shield: true,
    blood: ['#d0a08a', '#8a5a4a', '#4a2a22'],
  },
  siegearcher: {
    role: 'ranged', walkFps: 7, proj: 'arrow',
    hp: 32, dmg: 10, speed: 92, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.25, score: 200, kbResist: 1.1, ranged: true, preferDist: 400,
    blood: ['#7a1414', '#a02020', '#4a0a0a'],
  },
  wardrummer: {
    role: 'heavy', walkFps: 4, trail: '220,150,120',
    hp: 150, dmg: 24, speed: 54, w: 70, h: 110, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.28, armor: true,
    blood: ['#5a3a2a', '#8a5a3a', '#2a1a12'],
  },

  /* ---- Frostpass (Zerbrochene Reiche, v0.7.7) ---- */
  harpy: {
    role: 'lunger', walkFps: 10, flyer: true,
    hp: 30, dmg: 9, speed: 170, w: 44, h: 46, reach: 46,
    windup: 0.34, active: 0.22, recover: 0.55, score: 170, kbResist: 1.0,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  frostwarden: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldpass', trail: '190,230,255',
    hp: 58, dmg: 13, speed: 86, w: 40, h: 80, reach: 44,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.8, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  rimeshaman: {
    role: 'ranged', walkFps: 6, proj: 'icicle',
    hp: 34, dmg: 10, speed: 90, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 200, kbResist: 1.1, ranged: true, preferDist: 380,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  frostogre: {
    role: 'heavy', walkFps: 4, trail: '200,230,255',
    hp: 155, dmg: 26, speed: 50, w: 72, h: 112, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.26, armor: true,
    blood: ['#6a2a3a', '#9a3a4a', '#3a1420'],
  },

  // Eiswicht: Gefolge des Frostjarls – schwach, sein Tod gibt viel Wut (js/bosses.js, Hrimgar)
  icewight: {
    role: 'lunger', walkFps: 12,
    hp: 14, dmg: 6, speed: 190, w: 34, h: 44, reach: 40,
    windup: 0.36, active: 0.2, recover: 0.6, score: 60, kbResist: 1.2,
    blood: ['#ffffff', '#c8ecff', '#7ac0f0'],
  },

  /* ---- Knochenwüste (Zerbrochene Reiche, v0.7.7) ---- */
  dunestalker: {
    role: 'lunger', walkFps: 12,
    hp: 34, dmg: 10, speed: 172, w: 48, h: 40, reach: 48,
    windup: 0.32, active: 0.22, recover: 0.55, score: 170, kbResist: 0.9,
    blood: ['#c8a04a', '#8a6a2a', '#e0c07a'],
  },
  sunlegion: {
    role: 'guard', walkFps: 6, shieldSprite: 'shielddesert', trail: '255,220,140',
    hp: 56, dmg: 13, speed: 90, w: 40, h: 80, reach: 52,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.85, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  dustcaller: {
    role: 'ranged', walkFps: 6, proj: 'sand',
    hp: 32, dmg: 10, speed: 92, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 200, kbResist: 1.1, ranged: true, preferDist: 380,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  bonecolossus: {
    role: 'heavy', walkFps: 4, trail: '230,220,190',
    hp: 140, dmg: 25, speed: 52, w: 74, h: 112, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.28, armor: true,
    blood: ['#d8d0b8', '#a89a80', '#5a5040'],
  },

  /* ---- Drachenhort (Zerbrochene Reiche, v0.7.8) ---- */
  drakeling: {
    role: 'lunger', walkFps: 12,
    hp: 30, dmg: 9, speed: 182, w: 46, h: 42, reach: 46,
    windup: 0.32, active: 0.22, recover: 0.55, score: 170, kbResist: 1.0,
    blood: ['#8a1a0a', '#c0401a', '#4a0a04'],
  },
  scaleguard: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldlair', trail: '255,200,90',
    hp: 60, dmg: 13, speed: 86, w: 40, h: 80, reach: 44,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.8, shield: true,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  wyrmspeaker: {
    role: 'ranged', walkFps: 6, proj: 'wyrmfire',
    hp: 32, dmg: 10, speed: 90, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 200, kbResist: 1.1, ranged: true, preferDist: 400,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  hoardgolem: {
    role: 'heavy', walkFps: 4, trail: '255,210,110',
    hp: 160, dmg: 25, speed: 48, w: 76, h: 112, reach: 100,
    windup: 0.66, active: 0.15, recover: 1.0, score: 400, kbResist: 0.24, armor: true,
    blood: ['#ffd34a', '#c89a2a', '#6a4a14'],
  },

  /* ---- Sternenturm (Zerbrochene Reiche, v0.7.8) ---- */
  voidstalker: {
    role: 'lunger', walkFps: 12, noJostle: true,   // blinzelt hinter den Barbaren, steckt nie fest (Gedränge)
    hp: 32, dmg: 10, speed: 176, w: 42, h: 58, reach: 46,
    windup: 0.32, active: 0.22, recover: 0.55, score: 170, kbResist: 1.0,
    blood: ['#5a2a8a', '#8a4ad0', '#2a0a4a'],
  },
  runesentinel: {
    role: 'guard', walkFps: 6, shieldSprite: 'shieldspire', trail: '190,150,255',
    hp: 58, dmg: 13, speed: 86, w: 40, h: 80, reach: 48,
    windup: 0.44, active: 0.12, recover: 0.7, score: 220, kbResist: 0.8, shield: true,
    blood: ['#5a2a8a', '#8a4ad0', '#2a0a4a'],
  },
  starseer: {
    role: 'ranged', walkFps: 6, proj: 'starbolt',
    hp: 32, dmg: 10, speed: 90, w: 32, h: 76, reach: 0,
    windup: 0.65, active: 0.1, recover: 1.2, score: 200, kbResist: 1.1, ranged: true, preferDist: 400,
    blood: ['#8a1a1a', '#b02020', '#5a0e0e'],
  },
  voidcolossus: {
    role: 'heavy', walkFps: 4, trail: '170,120,255',
    hp: 150, dmg: 26, speed: 50, w: 74, h: 112, reach: 100,
    windup: 0.64, active: 0.15, recover: 1.0, score: 400, kbResist: 0.26, armor: true,
    blood: ['#5a2a8a', '#8a4ad0', '#2a0a4a'],
  },

  /* ---- Baals Traum (Albtraum): der Schattenbarbar, ein Abbild des gewählten Barbaren (js/shadow.js) ----
     Leben, Schaden, Reichweite und Tempo setzt die Klasse Shadow aus SHADOW und dem Reich; hier nur Maße und Punkte */
  shadow: {
    role: 'duelist', walkFps: 0,
    hp: 1, dmg: 1, speed: 1, w: PLAYER.w, h: PLAYER.h, reach: ATTACKS.slash.reach,
    windup: 0.34, active: 0.08, recover: 0.4, score: 800, kbResist: 0.7,
    blood: ['#1a0a12', '#5a0a1a', '#0a0408'],
  },
};

/* Der Schattenbarbar (Baals Traum, js/shadow.js): einmal je Reich ab dem zweiten in Abschnittswelle 3 oder 4
   (sonst 5), nie zusammen mit Duell, Kopfgeld oder Nebel; ein letztes Mal an Baals Seite in dessen letzter Gestalt.
   hp/dmg = Faktor auf Leben bzw. Hiebschaden des Schildträgers seines Reichs (samt Wellenwerten; 1,6 = wie ein Champion),
   kick/whirl = Schaden von Tritt bzw. Wirbeltreffer (Anteil des Hiebs), tell = so viel länger (s) holt er aus als der
   Barbar, recovery = Faktor auf die Erholung, speed = Lauftempo (Anteil des Barbaren), rise = Erscheinen (s),
   block/roll = Chance, einen Angriff des Barbaren zu blocken bzw. ihm auszurollen, perfect = so lange (s) nach dem Heben
   ist sein Block perfekt: der Barbar taumelt daze s, der Schatten kontert mit quick × Ausholen; guard = so lange hält er
   den Block, space = so viel Abstand (px) über die Reichweite hinaus hält er zwischen zwei Angriffen, cd = Pause dazwischen,
   kickMix = Anteil der Tritte, dash = Tempo beim Nachsetzen in eine Lücke, rollCd = Abklingzeit der Rolle,
   escape = nach so vielen Treffern in Folge rollt er heraus, kickStamina/kickDaze = sein Tritt gegen einen Blockenden,
   whirlFirst/whirlCd/whirlTell/whirlReach = Wirbel (Höllengemäuer und Baal), salute = Gruß in der Atempause (s),
   gold = Grundwert der Münzen (× GOLD.elite wie ein Champion), baalHp = Faktor auf sein Leben an Baals Seite.
   Schattentribunal (ab v0.9.4, je [Asche-Regel (Hart), Traum-Regel (Albtraum)]): tribunalHp = Faktor auf das Leben
   jedes fremden Schattens, tribunalJoin = der nächste tritt hinzu, sobald der stehende unter diesen Lebensanteil fällt
   (oder nach tribunalJoinT s), tribunalGap = Pause (s), wenn keiner mehr steht */
const SHADOW = {
  hp: 1.6, dmg: 1, kick: 0.45, whirl: 0.8, tell: 0.24, recovery: 1.5, speed: 0.92, rise: 1.0,
  block: 0.45, roll: 0.15, perfect: 0.16, daze: 0.4, quick: 0.6, guard: 0.7, space: 40, cd: [0.6, 1.1], kickMix: 0.2,
  dash: 1.5, rollCd: 1.4, escape: 2, kickStamina: 50, kickDaze: 0.3,
  whirlFirst: 4, whirlCd: 9, whirlTell: 0.55, whirlReach: 130, salute: 0.9, gold: 4, baalHp: 0.5,
  tribunalHp: [0.65, 0.8], tribunalJoin: [0.35, 0.5], tribunalJoinT: [25, 20], tribunalGap: 0.8,
};

// Begehbarer Bereich: sonst die ganze Arena, im Bosskampf ein gesperrter Bildschirm (js/bosses.js).
// Barbar, Gegner, Münzen und Kamera bleiben darin.
const Arena = {
  l: 0, r: ARENA_W,
  set(l, r) { this.l = l; this.r = r; },
  reset() { this.l = 0; this.r = ARENA_W; },
};

/* Schwierigkeitsstufen = New-Game+-Stufen: 0 Normal (erster Durchlauf), 1 Hart (NG+1), 2 Albtraum (NG+2).
   Name: Schlüssel diff.<n> in js/i18n.js.
   hp/dmg/speed auf die Wellengegner, bossHp/bossDmg auf die Bosse, bossHeal = Anteil des fehlenden Lebens, der vor
   jedem Boss geheilt wird (1 = voll), count/spawn auf die Wellen,
   alive/tokens werden addiert, tokensLate = ab dieser Welle ein Angriffs-Token mehr, elite = zusätzliche Champion-Chance in jeder Welle,
   champHp/champDmg = Faktor auf Leben bzw. Schaden der Champions, champGold = Goldfaktor der Champions (dropGold),
   heavyHp/heavyDmg = zusätzlicher Faktor auf Leben bzw. Schaden der Schwergewichte (Rolle heavy, mal champHp/champDmg),
   poise = Standfestigkeit der Schwergewichte { hits, armorT } (POISE), wrath = Zorn unter diesem Lebensanteil (0 = aus, WRATH),
   stunCut = Faktor auf die Erdspalter-Betäubung der Schwergewichte (mal SMASH.eliteStun bei Champions),
   captains = Champion-Hauptleute je Reich (CAPTAIN, js/captains.js), captainHp = Faktor auf sein Leben (statt champHp,
   mal heavyHp), captainAffixes = so viele Affixe trägt er,
   haunts = Heimsuchungen je Tor in die mittleren Reiche und die Hölle, hauntRuins = je Tor in die Ruinen (HAUNTS, js/hauntings.js),
   hauntDire = jedes Tor trägt mindestens eine Heimsuchung mit Gefahr ≥ 2 (Endloser Abstieg ab Kreis VIII),
   tempo = Faktor auf die Pausen der Bosse, score = Punktefaktor,
   steep = Faktor auf die Steigung der Höllenwellen (ab Welle 21), unblock = Faktor auf den Anteil roter Hiebe,
   heal = Zusatzheilung nach jeder Welle und jedem Boss (Anteil Leben), potions = Heiltränke zu Laufbeginn,
   gold = Faktor auf das Gold der Gegner (die Wellenzählung beginnt in NG+ wieder bei 1), price = Preisfaktor des Händlers
   (Shop.price, Kredite ausgenommen), leech = Faktor auf die Heilung je Tötung (killEnemy),
   ai = Abweichungen der Gegner-KI von AI_BASE (siehe unten),
   awake = Eigenheiten erwacht: die Blutruinen haben eigene, alle anderen eine verschärfte Stufe (js/traits.js),
   ashen = Chance auf ein Aschehäufchen je erschlagenem Gegner (Aschenacht, ASH), bolts = Blitzschlag statt Wetterleuchten (BOLT),
   dream = Baals Traum (Albtraum): gewürfelte Reichsfolge, fremde Seelen, Pulshieb und Albdruck (DREAM),
   shadow = der Schattenbarbar tritt in jedem Reich ab dem zweiten auf (SHADOW, js/shadow.js),
   tribunal = einmal je Durchgang das Schattentribunal: die drei anderen Barbaren als Schatten (tribunalDue, js/shadow.js),
   taint = Chance auf eine verdorbene Karte in jeder gewöhnlichen Segenswahl (Albtraumsegen, CURSES in js/boons.js),
   waves = Zufall in den Wellen (js/waves.js, docs/zufalls-wellen.md):
     surprises = Budget großer Überraschungen je Welle (Ereignis und Schattenbarbar je 1, Doppeltes Omen 2),
     jitter = Streuung der Rollengewichte (±), eventRate = Ereignischance je Abschnittswelle 2–4 in Welle 6–20
     (0 = klassisch: genau eines je Reich), eventMax = höchstens so viele je Reich, eventHell = Chance ab Welle 21,
     omen = Anteil Doppelter Omen an den Ereignissen ab Welle 21, formations = Gewichte der Spawn-Muster,
     affixes = Affixe je Champion, affix2 = Chance auf ein weiteres (AFFIXES in js/affixes.js),
     champMin/champFrom = ab Welle champFrom mindestens champMin Champions je Welle (die zwei leichten Springer zählen nicht),
     affixTokens = so viele Affix-Fähigkeiten dürfen sich zugleich ankündigen,
     affixCd / affixTele = Faktor auf ihre Abklingzeiten bzw. Ankündigungen (affixTick), incident = Chance auf einen Zwischenfall (INCIDENTS in js/incidents.js),
     props = Arena-Objekte je Welle [min, max] (in der Hölle eines mehr), propsHurt = Faktor auf ihren Schaden am Barbaren,
     propsFoes = auch Gegner lösen sie aus (Ansturm, Schildstoß, Feuer, Tritt des Schattenbarbaren; PROPS in js/arena.js),
     shadowSurprises = Budget in Wellen mit dem Schattenbarbaren (sonst surprises), wagerForced = Baals Wette gilt immer,
     omenAll = Doppeltes Omen in jedem Reich ab der zweiten Abschnittswelle (Endloser Abstieg, statt erst ab Welle 21),
     ruinEvents = Ereignisse auch in den Ruinen (Abschnittswelle 2–4, Endloser Abstieg ab Kreis II).
   Außerdem: unchain = Herren entfesselt (dritte Phase bei 25 %, BOSS_WAKE), look = Gesicht der Stufe in Bild und Ton
   (0 keines, 1 Aschenacht, 2 Baals Traum, 3 Aschentraum; TIER_FX in js/render.js), music = Tempofaktor der Reichsthemen,
   retinue = Begleiter je Herr zu Kampfbeginn (Gefolge, js/bosses.js).
   Die laufende Zeile liefert runTier() (Blutarena: NG_PLUS[g.ng], Endloser Abstieg: circleTier(g.circle)). */
const NG_MAX = 2;
const NG_PLUS = [
  { hp: 0.9, dmg: 0.8,  speed: 1,    count: 1,    spawn: 1,   alive: 0, tokens: 0, elite: 0,   tempo: 1,    score: 1,
    bossHp: 1,   bossDmg: 1,    bossHeal: 1,   steep: 0.65, unblock: 0.7, heal: 0.1, potions: 1, gold: 1, price: 1, leech: 1,
    champHp: 1.6, champDmg: 1.25, champGold: 4,
    heavyHp: 1, heavyDmg: 1, poise: { hits: 2, armorT: 1.4 }, wrath: 0, stunCut: 1,
    captains: 0, captainHp: 0, captainAffixes: 0, haunts: 0, hauntRuins: 0,
    awake: false, ashen: 0, bolts: false, dream: false, shadow: false, tribunal: false, taint: 0, unchain: false, look: 0, music: 1, retinue: 0,
    waves: { surprises: 1, jitter: 0.2, eventRate: 0, eventMax: 1, eventHell: 0.35, omen: 0, affixes: 1, affix2: 0, champMin: 1, champFrom: 6, incident: 0.2,
             affixTokens: 1, affixCd: 1.5, affixTele: 1.2,
             props: [1, 2], propsHurt: 0.5, propsFoes: false,
             formations: { trickle: 4, twin: 2, surge: 2, flank: 2 } },
    ai: { relief: 2.5, lowHp: 0.35, dominate: 20, wait: [0.5, 1.1], heavyUnblock: 0.15, rollWindow: 0.25,
          backShot: 0.4, stagger: 0.45, spawnBias: 0.6, jostle: 6 } },
  { hp: 1.75, dmg: 1.45, speed: 1.05, count: 1.25, spawn: 0.9, alive: 1, tokens: 0, tokensLate: 11, elite: 0.12, tempo: 0.88, score: 1.5,
    bossHp: 1.8, bossDmg: 1.35, bossHeal: 0.6, steep: 1,    unblock: 1,   heal: 0,   potions: 0, gold: 1.25, price: 1.2, leech: 0.75,
    champHp: 1.8, champDmg: 1.3, champGold: 2.5,
    heavyHp: 1.35, heavyDmg: 1.1, poise: { hits: 2, armorT: 1.8 }, wrath: 0.35, stunCut: 0.75,
    captains: 1, captainHp: 4, captainAffixes: 2, haunts: 1, hauntRuins: 0,
    awake: true, ashen: 0.3, bolts: true, dream: false, shadow: false, tribunal: true, taint: 0, unchain: false, look: 1, music: 1, retinue: 0,
    waves: { surprises: 2, jitter: 0.3, eventRate: 0.35, eventMax: 2, eventHell: 0.5, omen: 0, affixes: 1, affix2: 0.5, champMin: 2, champFrom: 3, incident: 0.25,
             affixTokens: 2, affixCd: 1, affixTele: 1,
             props: [2, 2], propsHurt: 1, propsFoes: false,
             formations: { trickle: 3, twin: 2, surge: 2, flank: 1.5, ambush: 1.5 } },
    ai: { pincer: 12 } },
  { hp: 2.6, dmg: 1.85, speed: 1.1,  count: 1.5,  spawn: 0.8, alive: 2, tokens: 1, elite: 0.2, tempo: 0.78, score: 2,
    bossHp: 2.6, bossDmg: 1.7,  bossHeal: 0.4, steep: 1,    unblock: 1,   heal: 0,   potions: 0, gold: 1.5, price: 1.4, leech: 0.6,
    champHp: 2, champDmg: 1.35, champGold: 2.5,
    heavyHp: 1.6, heavyDmg: 1.15, poise: { hits: 1, armorT: 2.0 }, wrath: 0.4, stunCut: 0.6,
    captains: 1, captainHp: 5, captainAffixes: 3, haunts: 1, hauntRuins: 1,
    awake: true, ashen: 0, bolts: false, dream: true, shadow: true, tribunal: true, taint: 0.3, unchain: true, look: 2, music: 1, retinue: 0,
    waves: { surprises: 2, jitter: 0.4, eventRate: 0.5, eventMax: 2, eventHell: 0.6, omen: 0.2, affixes: 2, affix2: 0.25, champMin: 3, champFrom: 3, incident: 0.35,
             affixTokens: 3, affixCd: 0.85, affixTele: 1,
             props: [2, 3], propsHurt: 1, propsFoes: true, shadowSurprises: 3, wagerForced: true, champCount: 0.8,
             formations: { trickle: 3, twin: 1.5, surge: 1.5, flank: 1, ambush: 3 } },
    ai: { relief: 1.2, lowHp: 0.2, dominate: 12, wait: [0.3, 0.6], heavyUnblock: 0.35, rollWindow: 0.45,
          backShot: 0.9, stagger: 0.25, spawnBias: 0.85, beat: 0.3, jostle: 2.5 } },
];
const ngOf = (n) => NG_PLUS[Math.max(0, Math.min(NG_MAX, n | 0))];
// Zeile einer Stufe: Funktionen mit Parameter ng (waveDifficulty, buildWave, rollAffixes …) nehmen die Zahl oder die Zeile
const tierRow = (x) => (x && typeof x === 'object' ? x : ngOf(x));

/* Endloser Abstieg (docs/endlos-modus.md): ein Kreis = ein Durchgang der Blutarena (25 Wellen, fünf Herren).
   Kreis I–III übernehmen Normal, Hart (Aschenacht) und Albtraum (Baals Traum) vollständig. Ab Kreis IV wechseln die
   Regelwerke (gerade Kreise Asche, ungerade Traum), ab mixFrom gelten beide zugleich (Aschentraum). Die Zahlen rechnen ab
   Kreis IV vom Albtraum aus weiter (grow je Kreis, k = Kreis − 3):
   hp/dmg multiplikativ, speed/count/elite/score/gold/price/incident additiv mit Deckel, spawn/tempo multiplikativ mit Boden,
   leech sinkt je Kreis um leech (nie unter leechMin),
   alive +1 je zwei Kreise, tokens +1 je zwei Kreise ab V, Champions: champMin +champMin je Kreis (abgerundet, Deckel),
   champHp +champHp je Kreis (Deckel), affixCd × affixCd je Kreis (Boden), drei Affixe je Champion,
   Schwergewichte: heavyHp +heavyHp je Kreis (Standfestigkeit, Zorn und Betäubung wie im Albtraum),
   Hauptleute: zwei je Reich, ein Affix mehr je zwei Kreise (captainAffixes, Deckel captainAffixMax).
   Heimsuchungen: zwei je Reich, eine in den Ruinen; ab hauntDire mindestens eine mit Gefahr ≥ 2 je Tor.
   ashenMix = Aschehäufchen im Aschentraum (fremde Seelen und Häufchen wären sonst zu dicht), omenAll = Doppeltes Omen
   in Traum-Kreisen ab V und im Aschentraum, retinueFrom/retinue = Gefolge der Herren, retinueTempo = Tempo stattdessen
   für Herren mit eigenen Kriegern, music/musicMax = Musik je Kreis ab IV schneller.
   bossHeal = Teilheilung vor jedem Herrn ab Kreis IV, tithe/titheFloor = Baals Zehnt (Lebensmaximum × tithe, nie unter titheFloor des Startwerts), cursePts = Punkte je
   getragener Fluchstufe, circleBonus = Punkte × Kreis nach Baals Sturz, xp = Kreisfaktor der Meisterschaft ab Kreis IV. */
const ENDLESS = {
  mixFrom: 8,
  grow: { hp: 1.3, dmg: 1.15, speed: 0.03, speedMax: 1.25, count: 0.1, countMax: 2, spawn: 0.95, spawnMin: 0.6,
          gold: 0.25, price: 0.1, leech: 0.05, leechMin: 0.4,
          elite: 0.05, eliteMax: 0.4, tempo: 0.95, tempoMin: 0.6, score: 0.5, incident: 0.05, incidentMax: 0.5,
          aliveMax: 4, tokensMax: 3,
          champMin: 0.5, champMinMax: 6, champHp: 0.1, champHpMax: 2.6, affixCd: 0.95, affixCdMin: 0.6,
          heavyHp: 0.05, captainAffixMax: 4 },
  eventRate: 0.55, eventHell: 0.7, props: [3, 3], surprises: 3, ashenMix: 0.2, omenAll: 0.3, hauntDire: 8,
  retinueFrom: 4, retinue: 2, retinueTempo: 1.1, music: 0.03, musicMax: 0.12,
  tithe: 0.85, titheFloor: 0.4, cursePts: 0.2, circleBonus: 10000, bossHeal: 0.3,
  xp: { step: 0.25, max: 4 },
};
// Lohn der Tiefe (nur Zier): frame = glimmender Rahmen auf der Abgrund-Tafel und Abgrund-Siegel im Titelbild ab diesem Kreis,
// ember = Rahmen in Glut, palette = Palette „Abgrund“ für alle Barbaren, sobald irgendein Barbar diesen Kreis erreicht
const DEPTH_REWARD = { seal: 5, frame: 5, ember: 8, palette: 6 };
// Regelwerk eines Kreises: none (I), ash, dream, mix (Aschentraum)
const circleRule = (c) => (c <= 1 ? 'none' : c >= ENDLESS.mixFrom ? 'mix' : c % 2 === 0 ? 'ash' : 'dream');
const CIRCLE_TIERS = {};
function circleTier(c) {
  c = Math.max(1, c | 0);
  if (CIRCLE_TIERS[c]) return CIRCLE_TIERS[c];
  const base = NG_PLUS[Math.min(c - 1, NG_MAX)], ash = NG_PLUS[1], dream = NG_PLUS[2], G = ENDLESS.grow;
  const T = { ...base, waves: { ...base.waves, formations: { ...base.waves.formations } }, ai: { ...(base.ai || {}) } };
  const rule = circleRule(c);
  if (c >= 4) {
    const k = c - 3;
    T.hp = dream.hp * G.hp ** k; T.bossHp = dream.bossHp * G.hp ** k;
    T.dmg = dream.dmg * G.dmg ** k; T.bossDmg = dream.bossDmg * G.dmg ** k;
    T.speed = Math.min(G.speedMax, dream.speed + G.speed * k);
    T.count = Math.min(G.countMax, dream.count + G.count * k);
    T.spawn = Math.max(G.spawnMin, dream.spawn * G.spawn ** k);
    T.alive = Math.min(G.aliveMax, dream.alive + Math.ceil(k / 2));
    T.tokens = Math.min(G.tokensMax, dream.tokens + Math.floor(k / 2));
    T.elite = Math.min(G.eliteMax, dream.elite + G.elite * k);
    T.tempo = Math.max(G.tempoMin, dream.tempo * G.tempo ** k);
    T.score = dream.score + G.score * k;
    T.gold = dream.gold + G.gold * k; T.price = dream.price + G.price * k;   // Gold seit v0.9.7 langsamer als die Punkte
    T.leech = Math.max(G.leechMin, dream.leech - G.leech * k);
    T.bossHeal = ENDLESS.bossHeal;
    T.champHp = Math.min(G.champHpMax, dream.champHp + G.champHp * k);
    T.heavyHp = dream.heavyHp + G.heavyHp * k;
    T.captains = 2; T.captainAffixes = Math.min(G.captainAffixMax, dream.captainAffixes + Math.floor(k / 2));
    T.haunts = 2; T.hauntRuins = 1; T.hauntDire = c >= ENDLESS.hauntDire;
    Object.assign(T.waves, { eventRate: ENDLESS.eventRate, eventHell: ENDLESS.eventHell, affixes: 3, affix2: 0,
      champMin: Math.min(G.champMinMax, dream.waves.champMin + Math.floor(G.champMin * k)),
      affixCd: Math.max(G.affixCdMin, dream.waves.affixCd * G.affixCd ** k),
      incident: Math.min(G.incidentMax, dream.waves.incident + G.incident * k), props: ENDLESS.props.slice(),
      surprises: ENDLESS.surprises, shadowSurprises: ENDLESS.surprises });
  }
  if (rule === 'ash') {
    Object.assign(T, { ashen: ash.ashen, bolts: true, dream: false, shadow: false, taint: 0, ai: { ...ash.ai } });
    Object.assign(T.waves, { omen: 0, wagerForced: false });
  } else if (rule === 'dream' || rule === 'mix') {
    Object.assign(T, { ashen: rule === 'mix' ? ENDLESS.ashenMix : 0, bolts: rule === 'mix', dream: true, shadow: true,
      taint: dream.taint, ai: rule === 'mix' ? { ...dream.ai, ...ash.ai } : { ...dream.ai } });
    Object.assign(T.waves, { wagerForced: true, omen: c === 3 ? dream.waves.omen : 0 });
    if (c > 3) T.waves.omenAll = ENDLESS.omenAll;
  }
  if (c >= 2) T.waves.ruinEvents = true;
  T.awake = c >= 2; T.unchain = c >= 3;
  T.look = { none: 0, ash: 1, dream: 2, mix: 3 }[rule];
  T.music = c >= 4 ? 1 + Math.min(ENDLESS.musicMax, ENDLESS.music * (c - 3)) : 1;
  T.retinue = c >= ENDLESS.retinueFrom ? ENDLESS.retinue : 0;
  T.circle = c; T.rule = rule;
  return (CIRCLE_TIERS[c] = T);
}
// Laufende Stufe. g ist beim Laden von js/game.js noch nicht angelegt (waveDifficulty läuft dort schon) – daher try
function runTier() {
  let endless = false, n = 0;
  try { endless = g.mode === 'endless'; n = endless ? g.circle : g.ng; } catch (e) { /* noch kein g */ }
  return endless ? circleTier(n) : ngOf(n);
}
// Gesicht in Bild und Ton: vor dem Tor in den nächsten Kreis (g.circleGate) noch das des alten Kreises
const lookTier = () => { const T = runTier(); return T.circle && g.circleGate ? circleTier(T.circle - 1) : T; };
const isEndless = () => { try { return g.mode === 'endless'; } catch (e) { return false; } };
// Römische Ziffer (Kreise, Narben)
function roman(n) {
  n = Math.max(0, n | 0);
  if (!n || n > 3999) return String(n);
  let s = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']])
    while (n >= v) { s += r; n -= v; }
  return s;
}

/* Gegner-KI je Stufe: AI_BASE sind die Werte von Hart (= MOB, READ, RANGED_AI, DIRECTOR), NG_PLUS[n].ai weicht davon ab.
   Gelesen über tierAI() in js/game.js (Testparameter ?ai=…). Zusätzlich je Stufe:
   pincer = Zangenschlag (Hart): höchstens alle so viele Sekunden greifen zwei Nahkämpfer von beiden Seiten zugleich an (0 = aus),
   beat   = Herzschlag der Horde (Albtraum): so viele Sekunden um jeden Herzschlag ein Angreifer mehr (0 = aus),
   jostle = Gedränge: Pause (s) je Seite zwischen zwei Manövern (Übersprung, Stoß; JOSTLE.cd) */
const AI_BASE = {
  relief: DIRECTOR.relief, lowHp: DIRECTOR.lowHp, dominate: DIRECTOR.dominate,
  wait: READ.wait, heavyUnblock: READ.heavyUnblock, rollWindow: READ.rollWindow,
  backShot: RANGED_AI.backShot, stagger: MOB.stagger, spawnBias: MOB.spawnBias,
  pincer: 0, beat: 0, jostle: JOSTLE.cd,
};
// Zangenschlag: frühestens ab dieser Welle, so lange (s) dürfen beide brauchen, um heranzukommen,
// so viel (s) nach dem Wellenbeginn bzw. nach einem abgebrochenen Versuch geht es frühestens wieder
const PINCER = { fromWave: 3, gather: 2.5, first: 6, retry: 4 };
const AI_TIERS = NG_PLUS.map((N) => Object.freeze({ ...AI_BASE, ...(N.ai || {}) }));
const aiOf = (n) => AI_TIERS[Math.max(0, Math.min(NG_MAX, n | 0))];
// KI der laufenden Stufe (Endloser Abstieg: je Kreis zwischengespeichert)
const runAi = () => { const T = runTier(); return T.circle ? (T._ai || (T._ai = Object.freeze({ ...AI_BASE, ...(T.ai || {}) }))) : aiOf(NG_PLUS.indexOf(T)); };

/* Taktgeber der Stufen-Atmosphäre (reine Funktionen der Spielzeit g.time, damit Bild und Ton gleich laufen):
   Hart: Wetterleuchten im Zyklus von 22 s, Blitze bei 0 und 9 s · Albtraum: Herzschlag alle 4 s */
const TIER_FLASH_CYCLE = 22, TIER_FLASH_AT = [0, 9];
const tierFlash = (t) => {      // Sekunden seit dem letzten Wetterleuchten
  const p = ((t % TIER_FLASH_CYCLE) + TIER_FLASH_CYCLE) % TIER_FLASH_CYCLE;
  return p >= TIER_FLASH_AT[1] ? p - TIER_FLASH_AT[1] : p;
};
const TIER_BEAT = 4;

/* Aschenacht (Hart):
   ASH  – Aschehäufchen: rise = so lange (s) bis der Aschegänger aufsteigt, hp = sein Leben (Anteil), score = Punkteanteil,
          rage = Wut fürs Löschen, roll/kick = Reichweite beim Überrollen bzw. Treten (px um den Barbaren),
          remains = so lange (s) bleiben gewöhnliche Überreste liegen (Futter für den Leichenfresser)
   BOLT – Blitzschlag: warn = Vorwarnung (s), r = Radius (px), dmg = Grundschaden am Barbaren (× Wellenschaden),
          foe/elite = Schaden an Gegnern (Anteil ihres Lebens), near = Abstand des ersten Blitzes zum Barbaren,
          fromWave = erst ab dieser Welle, score = Punkteaufschlag für einen Blitz-Kill */
const ASH = { rise: 3, hp: 0.5, score: 0.5, rage: 5, roll: 26, kick: 30, remains: 4 };
const BOLT = { warn: 1.0, r: 46, dmg: 16, foe: 0.4, elite: 0.2, near: 200, fromWave: 3, score: 1.5 };

/* Baals Traum (Albtraum):
   pulse = Fenster um jeden Herzschlag (s), in dem ein Hieb, Tritt oder Wirbel ein Pulshieb ist,
   pulseMul / pulseBoss = Schadensfaktor gegen Gegner bzw. Bosse,
   terrorEvery = jeder n-te Herzschlag bringt den Albdruck, terror = seine Dauer (s), terrorIn/terrorOut = Zuziehen
   und Öffnen (s), soulShow = so lange (s) zeigt die Rune beim ersten Auftreten eines Typs seine fremde Seele */
const DREAM = { pulse: 0.2, pulseMul: 1.5, pulseBoss: 1.25, terrorEvery: 4, terror: 2, terrorIn: 0.3, terrorOut: 0.4, soulShow: 3 };
const tierBeat = (t) => ((t % TIER_BEAT) + TIER_BEAT) % TIER_BEAT;   // Sekunden seit dem letzten Herzschlag

// Geschosse fliegen auf Kopfhöhe – Ducken weicht aus. Aussehen je kind (arrow, venom, poison, spear, fire)
const ARROW = { speed: 430, height: 62 };

/* ---------- Hilfsfunktionen ---------- */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// deterministischer Zufall für die prozedurale Kulisse
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignorieren */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignorieren */ }
  },
};

/* ---------- Skalierung: ganzzahlig, damit jedes Weltpixel gleich groß ist ----------
   Im Vollbild füllt das Bild den Bildschirm (16:9 bleibt): passt kein ganzzahliger Faktor (z. B. 1440p),
   wird eine Stufe größer gezeichnet und gleichmäßig verkleinert – so bleiben Pixel und Scanlines gleich dick. */
// Bild füllt den Bildschirm: im Vollbild oder wenn das Fenster den ganzen Bildschirm bedeckt (F11)
const fillsScreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  || (Math.abs(window.innerWidth - screen.width) <= 1 && Math.abs(window.innerHeight - screen.height) <= 1);

// Canvas an das Fenster anpassen (js/game.js, js/loader.js); liefert die Gerätepixel je Weltpixel
function fitScreen(canvas) {
  const dpr = window.devicePixelRatio || 1, pw = VIEW_W / 2, ph = VIEW_H / 2;
  const fitDev = Math.min(window.innerWidth * dpr / pw, window.innerHeight * dpr / ph);
  let k = Math.max(2, Math.floor(fitDev));          // mind. 960×540, sonst wird die Schrift unlesbar
  let shown = Math.min(k, fitDev);                  // angezeigter Faktor
  if (fillsScreen() && fitDev - k > 0.01) { k = Math.ceil(fitDev); shown = fitDev; }
  if (canvas.width !== pw * k || canvas.height !== ph * k) { canvas.width = pw * k; canvas.height = ph * k; }
  canvas.style.width = (pw * shown / dpr) + 'px';
  canvas.style.height = (ph * shown / dpr) + 'px';
  canvas.style.imageRendering = shown < k ? 'auto' : 'pixelated';
  return k;
}

/* ---------- Grafikstufe (Option „Grafikeffekte“, js/menu.js) ----------
   full = alles, light = WebGL ohne Lichtfahnen und Glühen und mit gröberem Licht, classic = ohne WebGL-Schicht (js/gl.js).
   Per file:// lädt classic die PNG-Bögen statt der Pakete (js/sprites.js); die taugen nicht für WebGL, deshalb gilt der
   Wechsel zu einer anderen Stufe dort erst ab dem nächsten Start.
   ?gfx=… legt die Stufe für einen Aufruf fest: nicht gespeichert, ohne selbsttätiges Herunterschalten. */
const GFX_LEVELS = ['full', 'light', 'classic'];
const GFX_AUTO = { fps: 50, t: 3 };      // so lange unter dieser Bildrate im Kampf: eine Stufe herunter
const Gfx = (() => {
  const known = (v) => (GFX_LEVELS.includes(v) ? v : null);
  const url = known(new URLSearchParams(location.search).get('gfx'));
  const first = url || known(Store.get('baalbarian.gfx', null)) || 'full';
  const packed = location.protocol === 'file:' && first !== 'classic';
  let auto = !url, n = 0, t = 0, low = 0;
  return {
    level: first,           // gilt jetzt
    pick: first,            // steht in den Optionen (weicht ab, solange der Neustart aussteht)
    packed,                 // Sprites kommen aus den Paketen
    // Wahl des Spielers; false = gilt erst ab dem nächsten Start
    set(v) {
      this.pick = v;
      Store.set('baalbarian.gfx', v);
      auto = false;         // wer selbst wählt, behält seine Wahl
      if (v !== 'classic' && location.protocol === 'file:' && !packed) return false;
      this.level = v;
      return true;
    },
    // je Bild mit seiner Dauer (s): liefert die neue Stufe, wenn es im Kampf dauerhaft stockt. Nur für diese Sitzung
    watch(dt, fighting) {
      if (!auto || this.level === 'classic' || !fighting || dt >= 0.25) { n = t = low = 0; return null; }
      n++; t += dt;
      if (t < 1) return null;
      low = n / t < GFX_AUTO.fps ? low + 1 : 0;   // sekundenweise, damit ein einzelner Hänger nicht zählt
      n = t = 0;
      if (low < GFX_AUTO.t) return null;
      low = 0;
      return (this.level = this.pick = GFX_LEVELS[GFX_LEVELS.indexOf(this.level) + 1]);
    },
  };
})();
