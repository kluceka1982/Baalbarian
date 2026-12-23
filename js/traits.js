'use strict';

/* =========================================================
   Gegner-Eigenheiten: ab dem Finsterwald hat jeder Gegnertyp
   eine eigene Mechanik zusätzlich zu seiner Kampfrolle.
   Die Blutruinen (Ghul, Kultist, Skelettschütze, Brut) bleiben
   auf Normal ohne Eigenheit – dort lernt man die Grundregeln.
   Ab Hart sind die Eigenheiten erwacht (NG_PLUS.awake, awake()):
   die Ruinen bekommen eigene (awakeOnly), alle anderen eine
   verschärfte Stufe. Dazu die Aschenacht: Aschegänger und Blitzschlag.

   Hooks (alle optional), aufgerufen aus Enemy (js/entities.js)
   und dem Kampfsystem (js/combat.js):
     think(e, g, p, dist, dir)  → true = Eigenheit übernimmt diesen Schritt
     windup(e, g)               → Optionen für startWindup ({ special, windup, unblockable })
     beginAttack(e, g, p)       → true = ersetzt den normalen Angriff
     attackTick(e, g, p)        → true = eigene Trefferprüfung
     attackEnd(e, g, res)       → nach dem Angriff (res = Ergebnis von damagePlayer oder null)
     projectile(e, g, a)        → Geschoss abwandeln (Netz, Bogenwurf)
     state(e, g, dt, p, dist, dir) → eigene Zustände (abtauchen, brüllen, Ansturm)
     update(e, g, dt)           → jeden Schritt (Regeneration, Glut)
     evade(e, g, kind)          → true = Treffer verfällt (Rücksprung)
     onShield(e, g, kind)       → Treffer auf den erhobenen Schild
     onHit(e, g, kind)          → nach einem Treffer
     onDeath(e, g)              → beim Tod
     holdState(e)               → true = Taumeln und Betäubung (Erdspalter, Erdbeben, Glocke …) lassen den Zustand stehen
   Texte: fx.* in js/i18n.js, Hinweise je Abschnitt: hint.<biome>.1–3
   ========================================================= */

// Bogenwurf: Flugzeit, Schwerkraft, Abwurfhöhe über dem Boden
const LOB = { t: 0.9, grav: 1400, y: 64 };
// Gefahrenzonen am Boden (js/game.js: g.hazards)
const HAZARD = {
  wave: { speed: 330, life: 3 },
  puddle: { w: 96, life: 3, dps: 5 },
  bomb: { fuse: 0.65, r: 60 },
  blast: { fuse: 0.75, r: 70 },
  pillar: { warn: 1.0, burn: 0.35, w: 40 },
};
// Vorwarnzeiten der Eigenheiten (s): wie lange ein Gegner ausholt, bevor die Eigenheit zuschlägt.
// Großzügig bemessen, damit man den Konter (springen, rollen, treten) noch erkennen kann.
const WARN = {
  lunge2: 0.28,      // Werwolf: zweiter Satz
  counter: 0.3,      // Geweihjäger: Gegenhieb
  stomp: 0.9,        // Moderhüne: Wurzelwelle
  emerge: 0.55,      // Moorleiche: bricht hervor
  sweep: 1.5,        // Echsenkrieger: Schwanzfeger (× normales Ausholen)
  bash: 0.7,         // Ork-Schildwache: Schildstoß
  roar: 1.1,         // Ork-Kriegsherr: Kriegsschrei (Zeit, ihn per Tritt zu unterbrechen)
  charge: 0.9,       // Gehörnter Schlächter: Ansturm
};
const SLOW = { factor: 0.5 };
/* Fäulnis (Pestdorf, v0.7.3): t = Dauer (s), dps = Schaden je Sekunde, heal = Faktor auf jede Heilung,
   pyre = so schnell brennt sie neben dem Scheiterhaufen aus (s), pyreReach = Abstand zum Scheiterhaufen (px) */
const BLIGHT = { t: 6, dps: 1, heal: 0.5, pyre: 1, pyreReach: 80 };
/* Frost (Frostpass, v0.7.7): max = Stapel bis zum Einfrieren, regen = je Stapel weniger Ausdauer-Regeneration,
   thaw = so lange hält ein Stapel (s), freeze = so lange eingefroren (s), shatter = Schaden des Treffers, der das Eis sprengt */
const FROST = { max: 3, regen: 0.25, thaw: 3, freeze: 0.8, shatter: 1.2 };
/* Eis (Eisfläche, Raureif): grip = so schnell greift die Laufbewegung (1/s; kleiner = längerer Bremsweg),
   roll = die Rolle rutscht weiter, drill = der Reißwirbel schlittert weiter */
const ICE = { grip: 3.5, roll: 1.3, drill: 1.5 };
/* Erwachte Eigenheiten (Hart, Albtraum):
   Blutruinen – feedReach = so weit (px) wittert der Ghul Überreste, feed = so lange (s) frisst er,
   offerAt = Kultist ritzt sich unter diesem Lebensanteil, offer = Dauer des Opferrufs (s), offerHeal = Heilung des Nächsten
   (Anteil seines Lebens), offerReach = Reichweite (px), chain = Ausholen des Kettenhiebs der Brut (s) */
const AWAKE = { feedReach: 260, feed: 1.5, offerAt: 0.3, offer: 0.8, offerHeal: 0.5, offerReach: 420, chain: 0.4 };
/* Verschärfte Stufe der übrigen Eigenheiten (Hart, Albtraum):
   lunges = Nachsätze des Werwolfs, kickCounter = Ausholen des Gegenhiebs auf einen Tritt (× WARN.counter),
   web = Netz-Dauer der Spinne (s, dafür jeder Schuss), wave2 = Abstand der zweiten Wurzelwelle (s),
   reburrow = so schnell taucht die Moorleiche nach einem Fehlgriff erneut ab (s), sweepEvery = jeder n-te Angriff fegt,
   puddleW/puddleLife = größere, längere Giftlache, regen = Ruhezeit des Moortrolls (s), evade/evadeCd = Ausweichen
   des Goblins (Chance, Abklingzeit), counter = Ausholen seines Konters (s), bashStamina/bashPush/bashDaze = Schildstoß,
   bomb2 = Abstand der zweiten Bombe (px), roar/rage = Brüllen kürzer, Kriegsschrei länger (s), blastR = Radius des
   Feuertods, burn = Brand am brennenden Schild (s), pillar2 = Abstand der zweiten Feuersäule (px),
   recharge = Ausholen des zweiten Ansturms (× WARN.charge) */
const SHARP = {
  lunges: 2, kickCounter: 1.5, web: 1.5, wave2: 0.35, reburrow: 0.6, sweepEvery: 2, puddleW: 1.35, puddleLife: 4,
  regen: 1.5, evade: 0.55, evadeCd: 2, counter: 0.28, bashStamina: 65, bashPush: 620, bashDaze: 0.35, bomb2: 80,
  roar: 0.75, rage: 7, blastR: 95, burn: 3.5, pillar2: 90, recharge: 0.6,
};

/* ---------- Zerbrochene Reiche (v0.7.3) – Werte der neuen Eigenheiten, jeweils normal / verschärft (Hart, Albtraum) ----------
   HOWL  Grabhund:   t = Dauer des Heulens (s), reach = so weit reißt es das Rudel mit (px), cd = Abklingzeit (s)
   PHASE Geisterritter: solid = so lange körperlich nach seinem Angriff bzw. einem Tritt (s)
   WAIL  Banshee:    every = jeder n-te Schuss ist ein Klageschrei, rage = geraubte Wut, daze = Taumeln (s), speed = Faktor aufs Tempo
   PIT   Totengräber: every = jeder n-te Hieb, life = so lange bleibt das Grab offen (s), w = Breite (px), off = Abstand vor ihm,
                     hold = so lange hängt der Barbar fest, foeHold = so lange Hineingetretene (s)
   HOLD  Festhalten (Grube, Geisterhand): guard = Schutz vor dem nächsten Festhalten danach (s)
   WALL  Pestbüttel: every = Abklingzeit der Barrikade (s), hp = Tritte, bis sie bricht, w/h = Maße, off = Abstand, life = Dauer (s)
   MIASMA Pestdoktor: every = jede n-te Phiole, life = Dauer der Wolke (s), r = Radius, speed = Tempo, mit dem sie folgt (px/s)
   BLOAT Seuchenkoloss: at = Lebensanteil, ab dem er sich aufbläht, t = bis er platzt (s), r = Radius der Fäulnis, roll = Tempo,
                     wenn er getreten wird (px/s), foe = Schaden an Gegnern (Anteil ihres Lebens) */
const HOWL = { t: 0.8, sharpT: 0.5, reach: 400, sharpReach: 600, cd: [7, 9], leap: [260, 560] };
const PHASE = { solid: 2, sharpSolid: 1.5 };
const WAIL = { every: 3, rage: 30, sharpRage: 50, daze: 0.3, speed: 0.8 };
const PIT = { every: 3, life: 3, w: 56, off: 62, hold: 0.8, foeHold: 2 };
const HOLD = { guard: 2 };
const WALL = { every: 10, hp: 1, sharpHp: 2, w: 22, h: 56, off: 48, life: 14 };
const MIASMA = { every: 3, life: 6, r: 52, sharpR: 72, speed: 38, sharpSpeed: 66 };
const BLOAT = { at: 0.5, t: 4, sharpT: 3, r: 120, sharpR: 160, roll: 440, rollT: 1.3, foe: 0.45 };

/* ---------- Wrackküste und Feld der Gefallenen (v0.7.5) – jeweils normal / verschärft ----------
   SHELL  Schlickkrabbe: t = so lange nach einem Treffer im Panzer (s), flip = auf dem Rücken (s), flipMul = Schaden dabei,
                     counter = Ausholen des Scherenkonters (verschärft, s)
   HATCH  Wrackplünderer: windup = Ausholen des Wurfs (s), out = Flugzeit hinaus (s), speed = Tempo (px/s),
                     hold = Innehalten am Wendepunkt, harmlos (s), cd = Abklingzeit (s)
   LINE   Harpunier: every = jede n-te Harpune hängt an der Leine, gap = so dicht zieht sie heran (px), stab = Ausholen des Stoßes
   GRIP   Seepockenhüne: every = jeder n-te Angriff ist ein Griff, windup = rote Ankündigung (s), t = so lange hält er (s),
                     mash = jeder Tritt-Druck kürzt um (s), dps = Schaden je Sekunde (× sein Schaden), throw = Wurf (verschärft)
   STAND  Gefallener Berserker: chance = Anteil, der sich nach dem Todesstoß noch einmal aufbäumt, warn = Aufbäumen davor (s, er steht),
                     t = so lange stürmt er danach geradeaus (s), speed = Faktor aufs Tempo, dmg = Faktor auf den Schaden,
                     sharpTurns = so oft kehrt er verschärft um (turnWarn = kurzes Aufbäumen davor, turnT = Anteil von t)
   SHIELDWALL Geisterlegionär: reach = Abstand zum Nachbarn (px), split = so lange getrennt nach einem Erdspalter (s)
   VOLLEY Belagerungsschütze: every = jede n-te Salve geht in den Himmel, warn = Fallzeit (s), w = Breite des Bands (px)
   DRUM   Kriegstrommler: every = jeder n-te Angriff ist ein Trommelwirbel, warn = rote Ankündigung (s), beats = Schläge
                     (verschärft sharpBeats, dann nach beiden Seiten), gap = Takt (s), off = so weit vor ihm bricht die Welle
                     auf (px), dmg = Faktor auf den Schaden, tail = Nachhall nach dem letzten Schlag (s), open = offen danach (s) */
const SHELL = { t: 1, sharpT: 1.5, flip: 2, flipMul: 1.5, counter: 0.2 };
const HATCH = { windup: 0.55, out: 1.0, speed: 380, hold: 0.5, cd: [4, 6] };
const LINE = { every: 2, gap: 46, stab: 0.28 };
const GRIP = { every: 3, windup: 0.8, t: 1.5, mash: 0.2, dps: 0.3, throw: 2200 };
const STAND = { chance: 0.4, sharpChance: 0.65, warn: 0.5, sharpWarn: 0.35, t: 1.1, speed: 1.6, sharpSpeed: 1.9, dmg: 1.2,
  sharpTurns: 1, turnWarn: 0.25, turnT: 0.7 };
const SHIELDWALL = { reach: 80, sharpReach: 120, split: 3, max: 2, sharpMax: 3 };

// Schildwall: Geisterlegionäre mit gehobenem Schild, gleicher Blickrichtung und höchstens reach Abstand bilden
// Reihen; eine Reihe zählt höchstens max Schilde (verschärft sharpMax), längere zerfallen in mehrere Walle.
// e.walled = ein Nachbar im selben Wall (der Tritt stößt beide an), sonst null.
function shieldWalls(g) {
  const sharp = awake(), reach = sharp ? SHIELDWALL.sharpReach : SHIELDWALL.reach, max = sharp ? SHIELDWALL.sharpMax : SHIELDWALL.max;
  const p = g.player, row = [];
  for (const e of g.enemies) {
    if (e.dead || soulOf(e.type) !== 'legionnaire') continue;
    e.walled = null;
    if (!e.ghost && !(e.wallSplit > 0) && e.shieldUp(p)) row.push(e);
  }
  row.sort((a, b) => a.x - b.x);
  let run = [];
  const close = () => {
    for (let i = 0; i + 1 < run.length; i += max) {
      const grp = run.slice(i, i + max);
      if (grp.length < 2) break;
      grp.forEach((e, j) => { e.walled = grp[j + 1] || grp[j - 1]; });   // der rechte Nachbar (für die Schildlinie), am Ende der linke
    }
    run = [];
  };
  for (const e of row) {
    const last = run[run.length - 1];
    if (last && (last.facing !== e.facing || e.x - last.x > reach + (e.w + last.w) / 2)) close();
    run.push(e);
  }
  close();
}
const VOLLEY = { every: 3, warn: 1.2, w: 180, sharpW: 240 };
const DRUM = { every: 3, warn: 0.8, beats: 3, sharpBeats: 4, gap: 0.8, off: 46, dmg: 0.7, tail: 0.3, open: 1.6 };

/* ---------- Frostpass und Knochenwüste (v0.7.7) – jeweils normal / verschärft ----------
   HARPY  Gipfelharpyie: alt = Flughöhe über dem Boden (px, Sprunghöhe), hover = Abstand zum Barbaren beim Kreisen,
                     cd = Pause zwischen zwei Stürzen (s), warn = Ankündigung (Schatten am Boden), dive = Sturztempo (px/s),
                     open = nach der Landung offen (s), rise = Steigtempo (px/s)
   ROOT   Frostwächter: t = so lange festgefroren (s), cd = Pause danach, reach = so nah muss der Barbar sein (px)
   RIME   Eisschamane: every = jeder n-te Schuss vereist den Boden, life = Dauer (s), w = Breite (px)
   SNOWBALL Frostoger: every = jeder n-te Angriff, windup = rote Ankündigung (s), speed = Rolltempo (px/s), r0/r1 = Radius
                     am Anfang und höchstens, grow = Wachstum (px/s), life = längste Rollzeit (s), gap = Abstand des zweiten Balls (s)
   SANDLEAP Sandkriecher: travel = so lange unter dem Sand (s), warn = der Hügel wölbt sich (s), up = Absprungtempo, reach = so hoch
                     über ihm trifft der Ausbruch (px, auch Springende)
   GLARE  Sonnenlegionär: t = so lange hebt er den Schild (s), blind = Blendung (s), cd = Pause, reach = Abstand [min, max]
   DEVIL  Staubbeschwörer: every = jeder n-te Zauber, life = so lange wandert der Staubteufel (s), speed = Tempo, r = Radius,
                     toss = so hoch wirft er den Barbaren (px/s), gap = Abstand des zweiten (s)
   BONES  Knochenkoloss: t = so lange liegt der Haufen, bis er sich zusammensetzt (s), hp = Lebensanteil danach,
                     max = so oft setzt er sich zusammen
   WIND   Wind (Sandsturm, Schneesturm des Frostjarls): Schub in px/s */
const HARPY = { alt: 128, hover: [150, 230], cd: [1.6, 2.6], warn: 0.6, sharpWarn: 0.45, dive: 560, open: 0.8, rise: 380 };
const ROOT = { t: 3, cd: [5, 7], reach: 280 };
const RIME = { every: 2, life: 3, w: 110, sharpW: 160 };
const SNOWBALL = { every: 3, windup: 0.85, speed: 300, r0: 12, r1: 32, grow: 12, life: 5, gap: 0.6 };
const SANDLEAP = { travel: 2.4, warn: 0.5, up: 760, reach: 150 };
const GLARE = { t: 0.6, blind: 1.0, sharpBlind: 1.6, cd: [6, 8], reach: [90, 460] };
const DEVIL = { every: 3, life: 4, speed: 110, r: 22, toss: 780, gap: 0.6 };
const BONES = { t: 3, sharpT: 2, hp: 0.5, max: 1, sharpMax: 2 };
const WIND = { storm: 70, jarl: 55 };

/* ---------- Drachenhort und Sternenturm (v0.7.8) – jeweils normal / verschärft ----------
   HOARD     Drakling: steal = Anteil des Golds, max = höchstens, flee = so lange flieht er zum Rand (s), fleeSpeed = Tempo
   DRAGONCALL Schuppenritter: at = Lebensgrenzen für den Ruf, call = Ruf (s), warn = Warnband (s), burn = so lange brennt
                     das Band (s), w = Breite (px), n = Bänder (verschärft zwei)
   SCALEWARD Wyrmpriesterin: every = Abstand (s), n = geschützte Treffer, mul = Schaden darauf, reach = Reichweite (px)
   GOLDHIDE  Hortgolem: heal = Leben je gefressener Münze (Anteil), pull = so weit zieht er Münzen an (verschärft, px),
                     cd = Abstand abplatzender Münzen (s), hexStop = so lange stoppt ein Fluchbruch die Heilung (s)
   BLINK     Leerenpirscher: every = vor jedem n-ten Satz, warn = Flackern am Zielort (s), feint = erste Flackerstelle
                     (verschärft, s), behind = so weit hinter dem Barbaren (px), reach = Abstand [min, max]
   RUNECHARGE Runenwächter: max = Runen bis zur Entladung, push = Stoß, stamina = Ausdauer, fade = Runen verblassen (s), r = Reichweite
   GRAVWELL  Sternenseher: every = jede n-te Kugel, fly = Flugzeit, bis sie steht (s), speed = Flugtempo, pull = Sog (s),
                     r = Umkreis (px), force = Zug (px/s), core = Implosion (px)
   TIMEBAN   Leerenkoloss: every = jeder n-te Angriff, windup = Ausholen (s), r = Kreis (px), life = Dauer (s), slow = Faktor
   TIMERIFT  Zeitriss (Zwischenfall): life = Dauer (s), slow = Faktor auf Gegner und ihre Geschosse */
const HOARD = { steal: 0.05, sharpSteal: 0.08, max: 60, sharpMax: 100, flee: 2.2, fleeSpeed: 1.35, sharpFleeSpeed: 1.65 };
const DRAGONCALL = { at: [0.5], sharpAt: [0.5, 0.25], call: 0.5, warn: 1.2, burn: 0.6, w: 340, n: 1, sharpN: 2 };
const SCALEWARD = { every: 6, n: 3, mul: 0.5, reach: 420 };
const GOLDHIDE = { heal: 0.02, sharpHeal: 0.03, pull: 60, cd: 0.3, hexStop: 3 };
const BLINK = { every: 2, warn: 0.5, feint: 0.35, behind: 70, reach: [90, 380] };
const RUNECHARGE = { max: 3, sharpMax: 2, push: 900, stamina: 30, fade: 5, r: 110 };
const GRAVWELL = { every: 3, fly: 0.55, speed: 320, pull: 2, r: 220, sharpR: 300, force: 120, core: 60 };
const TIMEBAN = { every: 3, windup: 0.8, r: 180, sharpR: 240, life: 4, slow: 0.55 };
const TIMERIFT = { life: 5, slow: 0.5 };

// Zeitriss (Zwischenfall): Gegner und ihre Geschosse halb so schnell
const riftOn = (g) => !!(g && g.timeRift && g.timeRift > g.time);
// steht x in einem Zeitbann-Kreis (außer dem des Leerenkolosses skip selbst)?
const inTimeban = (g, x, skip) => g.hazards.some((h) => h.kind === 'timeban' && h.owner !== skip && Math.abs(x - h.x) < h.r);
// Faktor auf gegnerische Geschosse an x (Zeitriss, Zeitbann)
const shotSlow = (g, x) => (riftOn(g) ? TIMERIFT.slow : 1) * (g.hazards.length && inTimeban(g, x) ? TIMEBAN.slow : 1);

// Hortdieb (Drakling): stiehlt Gold – die Münzen fliegen sichtbar zu ihm –, dann flieht er zum Rand
function hoardSteal(g, e) {
  const p = g.player, sharp = awake();
  const n = Math.min(sharp ? HOARD.sharpMax : HOARD.max, Math.floor(g.gold * (sharp ? HOARD.sharpSteal : HOARD.steal)));
  if (n <= 0) return;
  g.gold -= n;
  e.loot = (e.loot || 0) + n;
  fxText(g, p.x, p.y - 128, tr('fx.goldStolen', { n: fmtInt(n) }), '#ffd34a', 15, 1.0);
  const ang = Math.atan2((e.y - e.h * 0.5) - (p.y - 50), e.x - p.x);
  fxBurst(g, p.x, p.y - 50, { n: Math.min(24, 6 + Math.round(n / 3)), jx: 8, jy: 14, colors: ['#ffd34a', '#fff0a0', '#c89a2a'], angle: ang, spread: 0.35, speed: [260, 420], life: [0.2, 0.35], size: [1.5, 2.6], grav: 0, add: true, ground: false });
  Sfx.goldSteal();
  e.state = 'flee'; e.t = HOARD.flee; e.fleeDir = e.x >= p.x ? 1 : -1; e.hasToken = false; e.vx = 0;
}

// Blinzeln (Leerenpirscher): Zielort neben dem Barbaren (side = 1 rechts, −1 links)
const blinkSpot = (p, side) => clamp(p.x + side * BLINK.behind, Arena.l + 30, Arena.r - 30);
function blinkStart(g, e, p) {
  const sharp = awake();
  e.state = 'blink'; e.vx = 0; e.spawnAlpha = 0;
  e.blinkFeint = sharp;                                    // verschärft: die erste Flackerstelle vor ihm ist eine Finte
  e.blinkX = blinkSpot(p, sharp ? p.facing : -p.facing);
  e.t = BLINK.warn + (sharp ? BLINK.feint : 0);
  fxBurst(g, e.x, e.y - e.h * 0.5, { n: 16, jx: e.w / 3, jy: e.h / 3, colors: ['#c08aff', '#7a4ad8', '#ffffff'], spread: Math.PI * 2, speed: [40, 160], life: [0.2, 0.4], size: [1, 2.4], grav: 0, add: true, ground: false });
  Sfx.blink();
}

// Runenwächter: der geladene Schild entlädt sich – stößt weg und kostet Ausdauer
function runeBurst(g, e) {
  const p = g.player, R = RUNECHARGE;
  e.runes = 0; e.runePop = 0.3;
  g.rings.push({ x: e.x + e.facing * 20, t: 0, dur: 0.35, r: R.r, hex: true });
  fxBurst(g, e.x + e.facing * e.w * 0.45, e.y - e.h * 0.55, { n: 26, jx: 8, jy: 20, colors: ['#e0c0ff', '#a070ff', '#80d8ff', '#ffffff'], spread: Math.PI * 2, speed: [80, 300], life: [0.2, 0.5], size: [1, 2.6], grav: 0, add: true, ground: false });
  fxText(g, e.x, e.y - e.h - 36, tr('fx.runeBurst'), '#d8b0ff', 15, 1.0);
  addShake(g, 5);
  Sfx.runeBurst();
  if (p.dead || Math.abs(p.x - e.x) > R.r + p.w / 2 || p.y < GROUND_Y - 160) return;
  p.kbVx = (p.x >= e.x ? 1 : -1) * R.push;
  p.stamina = Math.max(0, p.stamina - R.stamina);
  p.blocking = false;
}

// Schneewalze: ein Schneeball rollt vom Frostoger los (delay = zweiter Ball, verschärft)
function rollSnowball(g, e, delay) {
  g.hazards.push({ kind: 'snowball', x: e.x + e.facing * (e.w / 2 + 14), dir: e.facing, t: 0, delay, r: SNOWBALL.r0, spin: 0,
    dmg: Math.round(e.dmg * 0.8), src: e.type, owner: e, carry: [], hit: false,
    blaze: !!(e.affixes && e.affixes.includes('blazing')) });   // Brennend: der Ball zieht eine Glutspur
  if (!delay) Sfx.snowRoll();
}
// der Schneeball zerschellt: Mitgerissene nehmen Schaden (an Wand oder Objekt; Umgebungs-Kill)
function snowballBurst(g, h, crash) {
  h.dead = true;
  for (const e of h.carry) {
    if (e.dead) continue;
    if (crash) { if (!propHit(g, e, 'snowball', 220, -h.dir, 0.6)) e.stun(0.6); }
    else e.stagger(0.5);
  }
  fxBurst(g, h.x, GROUND_Y - h.r, { n: 30, jx: h.r * 0.7, jy: h.r * 0.7, colors: ['#ffffff', '#e4f0ff', '#b8d0e8'], spread: Math.PI * 2, speed: [60, 260], life: [0.4, 0.8], size: [1.5, 3.5], grav: 500 });
  if (crash) addShake(g, 6);
  Sfx.snowBurst();
}
// Staubteufel des Staubbeschwörers (delay = zweiter, verschärft)
function spawnDevil(g, e, delay) {
  g.hazards.push({ kind: 'dustdevil', x: e.x + e.facing * 30, t: 0, delay, dmg: Math.round(e.dmg * 0.6), src: e.type, spin: Math.random() * 6 });
  if (!delay) Sfx.dustDevil();
}
// Sandsturm und Schneesturm: enge Sicht (render.js drawStorm), solange er weht
function stormSight(g, kind, dir) { g.storm = { until: g.time + 0.2, kind, dir }; }
const stormOn = (g) => !!(g && g.storm && g.storm.until > g.time);

// Festhalten (Grube, Geisterhand): kurz am Boden gebannt, danach HOLD.guard s Schutz – nie eine Kette
function holdPlayer(g, t, key) {
  const p = g.player;
  if (p.dead || Dev.god || p.dodgeInvuln || p.holdCd > 0 || !p.onGround) return false;
  p.landT = Math.max(p.landT, t);
  p.mireT = Math.max(p.mireT || 0, t); p.mireK = 0;
  p.vx = 0; p.kbVx = 0; p.dodge = null;
  p.holdCd = t + HOLD.guard;
  fxText(g, p.x, p.y - 120, tr(key), '#b8a878', 14, 0.9);
  Sfx.squelch();
  return true;
}

// Leinenharpune: der Barbar wird zum Schützen herangerissen (Rückstoß klingt mit 9/s ab, Player.physics)
function pullPlayer(g, e) {
  const p = g.player;
  if (p.dead || Dev.god || !e || e.dead || p.dodgeInvuln || p.grip) return false;
  const d = e.x - p.x, go = Math.abs(d) - (e.w + p.w) / 2 - LINE.gap;
  if (go < 12) return false;
  p.kbVx = Math.sign(d) * go * 9;
  p.landT = Math.max(p.landT, 0.3);
  p.blocking = false; p.attack = null; p.buffer = null;
  fxText(g, p.x, p.y - 128, tr('fx.hooked'), '#a8d8ff', 14, 0.9);
  Sfx.chain();
  // verschärft: ein Stoß, sobald er heran ist
  if (awake() && e.state !== 'windup' && e.state !== 'attack') e.stabT = 0.35;
  return true;
}

// Würgegriff des Seepockenhünen: hält und schüttelt (Schaden über Zeit), Tritt-Hämmern befreit schneller.
// Teilt sich die Schutzzeit mit Grube und Geisterhand (holdPlayer, HOLD.guard) – nie eine Kette.
function gripPlayer(g, e) {
  const p = g.player;
  if (!holdPlayer(g, GRIP.t, 'fx.gripped')) return false;
  p.grip = { t: GRIP.t, by: e, acc: 0, shown: 0, mash: 0 };
  p.kbVx = 0; p.vy = 0; p.blocking = false; p.attack = null; p.buffer = null;
  p.x = clamp(e.x + e.facing * (e.w / 2 + p.w / 2 - 4), Arena.l + 30, Arena.r - 30);
  e.state = 'grip'; e.t = GRIP.t; e.vx = 0; e.hasToken = true;
  Sfx.grab();
  return true;
}

// je Schritt (Player.update): Schütteln, Tritt-Hämmern, Ende des Griffs
function updateGrip(g, p, dt) {
  const G = p.grip, e = G.by;
  if (Controls.pressed('kick')) {
    G.t -= GRIP.mash; G.mash++;
    fxBurst(g, p.x, p.y - 50, { n: 5, jx: 10, jy: 16, colors: ['#d8c8b0', '#ffffff', '#a8c8d8'], spread: Math.PI * 2, speed: [60, 160], life: [0.15, 0.3], size: [1, 2], grav: 300 });
    Sfx.kickHit();
  }
  p.buffer = null;
  G.t -= dt;
  p.landT = Math.max(0, Math.min(p.landT, G.t)); p.mireT = Math.max(0, Math.min(p.mireT, G.t));
  if (!e.dead && e.state === 'grip') {
    G.acc += e.dmg * GRIP.dps * p.mods.dmgTaken * dt;
    if (G.acc >= 1) {
      const n = Math.floor(G.acc);
      G.acc -= n;
      Stats.hurt(Math.min(n, p.hp));
      p.hp -= n; G.shown += n; p.calmT = 0;
      g.lastFoe = e.type; g.waveDamaged = true; Deeds.on('hurt', e);
      if (p.hp <= 0 && !cheatDeath(g)) { p.grip = null; playerDie(g); return; }
    }
    if (G.shown >= 3) { fxText(g, p.x, p.y - 96, '−' + fmtInt(G.shown), '#ff5a4a', 13, 0.6); G.shown = 0; }
    p.x = clamp(e.x + e.facing * (e.w / 2 + p.w / 2 - 4) + Math.sin(g.time * 40) * 3, Arena.l + 30, Arena.r - 30);
  }
  if (G.t > 0 && !e.dead && e.state === 'grip' && !p.dead) return;
  p.grip = null; p.landT = 0; p.mireT = 0;
  p.holdCd = Math.max(p.holdCd || 0, HOLD.guard);   // der Schutz läuft ab dem Loslassen – auch wer sich freihämmert
  if (G.mash) fxText(g, p.x, p.y - 128, tr('fx.gripBroken'), '#ffd34a', 14, 0.9);
  if (e.dead || e.state !== 'grip') return;
  e.state = 'recover'; e.t = 0.8; e.hasToken = false;
  // verschärft: er schleudert den Barbaren dorthin, wo die meisten Gegner stehen
  if (awake() && !p.dead) {
    let l = 0, r = 0;
    for (const o of g.enemies) if (!o.dead && o !== e) { if (o.x < p.x) l++; else r++; }
    const side = l === r ? -e.facing : (l > r ? -1 : 1);
    p.kbVx = side * GRIP.throw; p.vy = -340; p.onGround = false;
    p.invuln = Math.max(p.invuln, 0.3);
    fxText(g, p.x, p.y - 128, tr('fx.flung'), '#ffb35a', 15, 0.9);
    addShake(g, 6);
    Sfx.bash();
  }
}

// Barrikaden des Pestbüttels: halten den Barbaren am Boden auf (Gegner gehen hindurch) – x1 wird an der nächsten Bohle gestoppt
function barrierStop(g, x0, x1, half) {
  for (const h of g.hazards) {
    if (h.kind !== 'barricade' || h.dead) continue;
    const l = h.x - WALL.w / 2 - half, r = h.x + WALL.w / 2 + half;
    if (x0 <= l && x1 > l) x1 = l;
    else if (x0 >= r && x1 < r) x1 = r;
  }
  return x1;
}
// Barrikade an dieser Stelle (für Geschosse)
const barrierAt = (g, x) => g.hazards.some((h) => h.kind === 'barricade' && !h.dead && Math.abs(h.x - x) < WALL.w / 2 + 4);

// Barrikade zerschlagen (Tritt, Erdspalter); true = getroffen
function hitBarricade(g, h, n = 1) {
  h.hp -= n;
  fxBurst(g, h.x, GROUND_Y - WALL.h / 2, { n: 10, jx: 8, jy: 20, colors: ['#7a5a3a', '#5a3e24', '#a08058'], angle: -Math.PI / 2, spread: 2, speed: [60, 200], life: [0.3, 0.6], size: [1.5, 3], grav: 700 });
  if (h.hp > 0) { Sfx.clang(); return true; }
  h.dead = true;
  fxText(g, h.x, GROUND_Y - WALL.h - 20, tr('fx.barricadeBroken'), '#ffb35a', 14, 0.9);
  Sfx.shieldBreak();
  addShake(g, 3);
  return true;
}
// Tritt bzw. Erdspalter gegen Barrikaden im Bereich [x0, x1]
function breakBarricades(g, x0, x1, n = 1) {
  let any = false;
  for (const h of g.hazards) if (h.kind === 'barricade' && !h.dead && h.x + WALL.w / 2 >= x0 && h.x - WALL.w / 2 <= x1) any = hitBarricade(g, h, n) || any;
  return any;
}

// Miasma zerstreuen (Wirbel, Erdspalter)
function disperseMiasma(g, x, r) {
  for (const h of g.hazards) {
    if (h.kind !== 'miasma' || h.dead || Math.abs(h.x - x) > r + h.r) continue;
    h.dead = true;
    fxBurst(g, h.x, GROUND_Y - 40, { n: 24, jx: h.r * 0.7, jy: 30, colors: ['#9ab04a', '#c8e05a', '#5a7a2a'], spread: Math.PI * 2, speed: [60, 200], life: [0.4, 0.8], size: [2, 4], grav: -20, drag: 1.5, ground: false });
    fxText(g, h.x, GROUND_Y - 110, tr('fx.miasmaGone'), '#c8e05a', 13, 0.8);
  }
}

// Seuchenkoloss platzt: Fäulnis-Kreis, Schaden am Barbaren und an Gegnern ringsum
function bloatBurst(g, e) {
  if (e.burst) return;
  e.burst = true;
  const sharp = awake(), r = sharp ? BLOAT.sharpR : BLOAT.r, p = g.player;
  if (!p.dead && Math.abs(p.x - e.x) < r + p.w / 2 && p.y > GROUND_Y - 140) {
    damagePlayer(g, e.dmg, e.x, { unblockable: true, src: e.type });
    blightPlayer(g, BLIGHT.t, e.type);
  }
  for (const o of g.enemies) {
    if (o === e || o.dead || o.ghost || o.duelist || Math.abs(o.x - e.x) > r + o.w / 2) continue;
    const dir = o.x >= e.x ? 1 : -1;
    if (o.takeHit(Math.round(o.maxHp * (o.elite ? BLOAT.foe * 0.6 : BLOAT.foe)), 300, dir, 0.8, 'burst')) { o.propKill = 'burst'; killEnemy(g, o, 'prop'); }
  }
  g.hazards.push({ kind: 'blightcloud', x: e.x, t: 0, life: 1.2, r });
  fxBurst(g, e.x, e.y - e.h / 2, { n: 50, jx: e.w / 2, jy: e.h / 2, colors: ['#9ab04a', '#c8e05a', '#5a7a2a', '#3a4a1a'], spread: Math.PI * 2, speed: [80, 320], life: [0.4, 1.0], size: [2, 4], grav: 200, drag: 1, ground: false });
  addShake(g, 9);
  Sfx.boom();
  if (!e.dead) { e.hp = 0; killEnemy(g, e); }
}

// Opferruf: der nächste verletzte Gegner in Reichweite
function offerTarget(g, e) {
  let best = null, bd = AWAKE.offerReach;
  for (const o of g.enemies) {
    if (o === e || o.dead || o.bounty || o.duelist || o.hp >= o.maxHp) continue;
    const d = Math.abs(o.x - e.x);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// Eigenheiten erwacht (Hart und Albtraum, NG_PLUS.awake): die Blutruinen haben eigene, alle anderen eine verschärfte Stufe
const awake = () => typeof g !== 'undefined' && !!runTier().awake;
// Kopfgeld-Ziele und Aschegänger haben keine Eigenheit; die der Blutruinen erwachen erst ab Hart.
// In Baals Traum (Albtraum) trägt jeder Typ die Eigenheit eines anderen (soulOf, g.soulSwap).
const trait = (e) => {
  if (e.bounty || e.ashen) return null;
  const tt = TRAITS[soulOf(e.type)];
  return tt && (!tt.awakeOnly || awake()) ? tt : null;
};
// Typ, dessen Eigenheit ein Gegnertyp trägt (sonst er selbst)
const soulOf = (type) => (typeof g !== 'undefined' && g.soulSwap && g.soulSwap[type]) || type;

/* Fremde Seelen würfeln: je Kampfrolle bekommt jeder der fünf Typen (einer je Reich) die Eigenheit eines anderen
   derselben Rolle – keiner behält seine eigene. Rollengleiche Eigenheiten nutzen dieselben Hooks. */
function rollSouls() {
  const out = {};
  for (const r of ROLES) {
    const types = BIOMES.map((b) => b.roster[r]);
    let donors;
    do {
      donors = types.slice();
      for (let i = donors.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [donors[i], donors[j]] = [donors[j], donors[i]]; }
    } while (donors.some((d, i) => d === types[i]));
    types.forEach((t, i) => { out[t] = donors[i]; });
  }
  return out;
}

// gültige Seelenzuordnung (Runenstein): bekannte Typen, gleiche Kampfrolle
function validSouls(o) {
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const [t, d] of Object.entries(o)) {
    if (Object.prototype.hasOwnProperty.call(ENEMY_TYPES, t) && Object.prototype.hasOwnProperty.call(ENEMY_TYPES, d)
        && ENEMY_TYPES[t].role === ENEMY_TYPES[d].role) out[t] = d;
  }
  return Object.keys(out).length ? out : null;
}

// Gift oder Brand am Barbaren: Schaden über Zeit in ganzen Punkten (Player.update)
function afflict(g, kind, t, dps, src) {
  const p = g.player;
  if (p.dead) return;
  if (p.buffs.ward) { wardOff(g); return; }     // Bannsiegel
  dps *= p.mods.dotTaken;                         // Salamanderhaut
  if (kind === 'fire' && p.frost) {               // Brand löscht Frost (auch das Eis)
    p.frost = null;
    fxText(g, p.x, p.y - 140, tr('fx.thawed'), '#ffcf6a', 13, 0.8);
  }
  if (p.dot && p.dot.kind === kind) { p.dot.t = Math.max(p.dot.t, t); if (src) p.dot.src = src; return; }
  p.dot = { kind, t, dps, acc: 0, shown: 0, src: src || null };   // src = Gegnerart (Statistik)
  // kind: 'fire' | 'poison' | 'bleed' (Schatten der Rhazka, js/shadow.js)
  fxText(g, p.x, p.y - 120, tr(kind === 'fire' ? 'fx.burning' : kind === 'bleed' ? 'fx.bleeding' : 'fx.poisoned'), kind === 'fire' ? '#ffa040' : kind === 'bleed' ? '#ff5a4a' : '#b8ff7a', 14, 0.9);
  Sfx[kind === 'fire' ? 'burn' : kind === 'bleed' ? 'impale' : 'poison']();
}

// Fäulnis am Barbaren: Schaden über Zeit und halbe Heilung (läuft neben Gift und Brand, Player.updateBlight).
// Das Bannsiegel lässt sie abprallen, die Salamanderhaut mindert Schaden und Dauer.
function blightPlayer(g, t = BLIGHT.t, src) {
  const p = g.player;
  if (p.dead || Dev.god) return;
  if (p.buffs.ward) { wardOff(g); return; }
  t *= p.mods.dotTaken;
  if (p.blight) { p.blight.t = Math.max(p.blight.t, t); if (src) p.blight.src = src; return; }
  p.blight = { t, acc: 0, shown: 0, src: src || null, burn: 0 };
  fxText(g, p.x, p.y - 120, tr('fx.blighted'), '#c8e05a', 14, 0.9);
  Sfx.poison();
}

/* Frost am Barbaren: stapelt bis FROST.max, beim letzten Stapel FROST.freeze s eingefroren (danach leer).
   Das Bannsiegel lässt ihn abprallen, die Salamanderhaut lässt ihn schneller tauen; Frost löscht Brand und umgekehrt. */
function frostPlayer(g, src, n = 1) {
  const p = g.player;
  if (p.dead || Dev.god || p.grip) return false;
  if (p.buffs.ward) { wardOff(g); return false; }
  if (p.frost && p.frost.frozenT > 0) return false;
  if (p.dot && p.dot.kind === 'fire') {
    p.dot = null;
    fxText(g, p.x, p.y - 140, tr('fx.quenched'), '#c8e8ff', 13, 0.8);
  }
  const F = p.frost || (p.frost = { n: 0, t: 0, frozenT: 0, src: null });
  F.n = Math.min(FROST.max, F.n + n);
  F.t = FROST.thaw * p.mods.dotTaken;
  if (src) F.src = src;
  fxBurst(g, p.x, p.y - 50, { n: 8, jx: 12, jy: 30, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], spread: Math.PI * 2, speed: [20, 90], life: [0.3, 0.6], size: [1, 2], grav: 60, ground: false });
  // Eingefroren zählt zum Festhalten (Grube, Griff, Geisterhand): nicht, solange er festgehalten wird, und danach
  // HOLD.guard s Schutz vor dem nächsten Festhalten – nie eine Kette
  if (F.n >= FROST.max && p.holdCd > HOLD.guard) F.n = FROST.max - 1;
  if (F.n >= FROST.max) {
    F.frozenT = FROST.freeze;
    p.holdCd = Math.max(p.holdCd || 0, FROST.freeze + HOLD.guard);
    p.vx = 0; p.kbVx *= 0.3; p.dodge = null; p.attack = null; p.blocking = false;
    fxText(g, p.x, p.y - 128, tr('fx.frozen'), '#ffffff', 16, 1.0);
    addShake(g, 3);
    Sfx.freeze();
  } else {
    fxText(g, p.x, p.y - 120, tr('fx.frost', { n: fmtInt(F.n) }), '#a8dcff', 13, 0.8);
    Sfx.frost();
  }
  return true;
}

// je Schritt (Player.update): Eis schmilzt, Stapel tauen einzeln ab
function updateFrost(g, p, dt) {
  const F = p.frost;
  if (!F) return;
  if (Dev.god) { p.frost = null; return; }
  if (F.frozenT > 0) {
    F.frozenT -= dt;
    if (F.frozenT <= 0) {
      p.frost = null;
      fxBurst(g, p.x, p.y - 50, { n: 14, jx: 14, jy: 40, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], spread: Math.PI * 2, speed: [40, 160], life: [0.25, 0.5], size: [1, 2.4], grav: 500 });
      Sfx.iceBreak();
    }
    return;
  }
  F.t -= dt;
  if (Math.random() < dt * 4 * F.n) fxBurst(g, p.x + rand(-12, 12), p.y - rand(10, 80), { n: 1, colors: ['#ffffff', '#c8ecff'], angle: Math.PI / 2, spread: 0.6, speed: [8, 24], life: [0.4, 0.8], size: [1, 1.6], grav: 20, ground: false });
  if (F.t > 0) return;
  F.n--;
  F.t = FROST.thaw * p.mods.dotTaken;
  if (F.n <= 0) p.frost = null;
}

// Faktor auf die Ausdauer-Regeneration (Frost: je Stapel weniger, eingefroren keine)
const frostRegen = (p) => (!p.frost ? 1 : p.frost.frozenT > 0 ? 0 : Math.max(0, 1 - FROST.regen * p.frost.n));

// Wind (Sandsturm, Schneesturm des Frostjarls): Schub in px/s für alle am Boden, solange er weht
const windVx = (g) => (g && g.wind && g.wind.until > g.time ? g.wind.vx : 0);
function blowWind(g, vx, t = 0.15) { g.wind = { vx, until: g.time + t }; }

// Blendung (Sonnenlegionär): enger Sichtkreis mit hellem Rand (render.js drawGlare)
function blindPlayer(g, t) {
  const p = g.player;
  if (p.dead || Dev.god) return false;
  if (p.blindT <= 0) fxText(g, p.x, p.y - 128, tr('fx.blinded'), '#fff0c0', 15, 0.9);
  p.blindT = Math.max(p.blindT, t);
  Sfx.glare();
  return true;
}

// Faktor auf jede Heilung des Barbaren (Fäulnis halbiert sie)
const healMul = (p) => (p.blight ? BLIGHT.heal : 1);

// Geschoss in einen Bogenwurf verwandeln, der dort landet, wo der Barbar gerade steht
function makeLob(g, a, kind, land) {
  const p = g.player;
  const tx = clamp(p.x + p.vx * 0.25, Arena.l + 30, Arena.r - 30);
  a.lob = true; a.kind = kind; a.land = land; a.tx = tx;
  a.y = GROUND_Y - LOB.y;
  a.vx = (tx - a.x) / LOB.t;
  a.vy = (LOB.y - 0.5 * LOB.grav * LOB.t * LOB.t) / LOB.t;
  a.life = 3;
}

function updateLob(g, a, dt) {
  a.vy += LOB.grav * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
  a.life -= dt;
  if (a.y < GROUND_Y - 4 && a.life > 0) return;
  a.dead = true;
  if (a.land === 'miasma') {
    const sharp = !!a.big;
    g.hazards.push({ kind: 'miasma', x: a.x, t: 0, life: MIASMA.life, r: sharp ? MIASMA.sharpR : MIASMA.r, speed: sharp ? MIASMA.sharpSpeed : MIASMA.speed, src: a.src });
    fxBurst(g, a.x, GROUND_Y - 6, { n: 18, jx: 16, colors: ['#9ab04a', '#c8e05a', '#3a4a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 600 });
    Sfx.poison();
    return;
  }
  if (a.land === 'puddle') {
    // erwachte Sumpfhexe: größere Lache, die länger bleibt
    g.hazards.push({ kind: 'puddle', x: a.x, t: 0, life: a.big ? SHARP.puddleLife : HAZARD.puddle.life, w: a.big ? HAZARD.puddle.w * SHARP.puddleW : HAZARD.puddle.w, src: a.src });
    fxBurst(g, a.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#8a3ac8', '#d090ff', '#3a1450'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
    Sfx.poison();
  } else {
    g.hazards.push({ kind: 'bomb', x: a.x, t: 0, fuse: HAZARD.bomb.fuse, r: HAZARD.bomb.r, dmg: a.dmg, src: a.src });
    Sfx.fuse();
  }
}

// Explosion: trifft den Barbaren im Radius (unblockbar, die Rolle schützt) und zündet Pulverfässer (js/arena.js);
// fire = wer zündet ('foe', 'chain', 'world'), ohne Angabe ein Gegner, sobald src gesetzt ist
function explode(g, x, r, dmg, colors, src, fire) {
  const p = g.player;
  if (!p.dead && Math.abs(p.x - x) < r + p.w / 2 && p.y > GROUND_Y - r - 60) damagePlayer(g, dmg, x, { unblockable: true, src });
  fxBurst(g, x, GROUND_Y - 20, { n: 40, jx: 10, jy: 10, colors, angle: -Math.PI / 2, spread: Math.PI * 2, speed: [80, 320], life: [0.3, 0.8], size: [1.5, 3.5], grav: 300, add: true, ground: false });
  fxBurst(g, x, GROUND_Y, { n: 16, jx: r * 0.6, colors: ['#3a3040', '#5a5060', '#2a2428'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 200], life: [0.4, 0.9], grav: 500 });
  g.blasts = g.blasts.filter((b) => g.time - b.at < 1).concat({ x, r, at: g.time, col: colors[1] });   // Lichtblitz (js/render.js, collectLights)
  addShake(g, 9);
  addMark(g, 'burn', x, r * 0.6);
  addShock(g, x, GROUND_Y - 20);
  Sfx.boom();
  propFire(g, x, r, fire || (src ? 'foe' : 'world'));
}

function updateHazards(g, dt) {
  const p = g.player;
  for (const h of g.hazards) {
    h.t += dt;
    switch (h.kind) {
      case 'wave': {        // Wurzelwelle: läuft am Boden, wer nicht springt, wird getroffen
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }   // zweite Welle der erwachten Moderhüne
        h.x += h.dir * HAZARD.wave.speed * dt;
        if (Math.random() < dt * 40) fxBurst(g, h.x, GROUND_Y, { n: 1, jx: 8, colors: ['#5a3a1e', '#8a6a3a', '#3a2a14'], angle: -Math.PI / 2, spread: 0.8, speed: [60, 160], life: [0.25, 0.5], size: [1.5, 3], grav: 700 });
        // Trefferzone wie gezeichnet: vorderster Brocken bei h.x + 6, Schweif bis h.x − 34 (js/render.js)
        if (!h.hit && !p.dead && Math.abs(p.x - (h.x - h.dir * 14)) < 20 + p.w / 2 && p.y > GROUND_Y - 26) {
          if (damagePlayer(g, h.dmg, h.x - h.dir * 40, { unblockable: true, src: h.src }) !== 'ignored') h.hit = true;
        }
        if (h.t > HAZARD.wave.life || h.x < Arena.l || h.x > Arena.r) h.dead = true;
        break;
      }
      case 'puddle':        // Giftlache: vergiftet, solange man darin steht (im Pestdorf: Fäulnis statt Gift)
        if (!p.dead && p.onGround && Math.abs(p.x - h.x) < (h.w || HAZARD.puddle.w) / 2) {
          if (h.blight) blightPlayer(g, BLIGHT.t, h.src); else afflict(g, 'poison', 0.8, HAZARD.puddle.dps, h.src);
        }
        if (Math.random() < dt * 6) fxBurst(g, h.x + rand(-36, 36), GROUND_Y - 2, { n: 1, colors: h.blight ? ['#c8e05a', '#7a9a3a'] : ['#d090ff', '#8a3ac8'], angle: -Math.PI / 2, spread: 0.4, speed: [10, 40], life: [0.3, 0.6], size: [1, 2], grav: -20, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      case 'bomb':          // Bombe des Speerwerfers: Lunte, dann Explosion
        if (h.t >= h.fuse) { explode(g, h.x, h.r, h.dmg, ['#ffd34a', '#ff7a2a', '#ffffff', '#c83a14'], h.src); h.dead = true; }
        break;
      case 'blast':         // Feuerimp: glüht nach und zerplatzt
        if (h.t >= h.fuse) {
          // Feuertod (Imp, rachsüchtiger Champion): Todesursache für die Ruhmestat „Funkenflug“
          Deeds.during('blast', () => explode(g, h.x, h.r, h.dmg, ['#ff7a2a', '#ffb35a', '#ff3c14', '#ffe080'], h.src));
          h.dead = true;
          // erwachter Feuerimp: entzündet Aschehäufchen – der Aschegänger steigt sofort auf
          if (h.ignite) for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - h.x) < h.r + 10) riseAsh(g, a, true);
        }
        break;
      case 'crater':        // Glutkrater des Barbaren (Blutsegen): versengt Gegner, die darin stehen
        scorch(g, h.x, CRATER.w / 2, dt);
        if (h.t > h.life) h.dead = true;
        break;
      case 'pillar':        // Feuersäule: Zielkreis, dann Flammen
        if (!h.lit && h.t >= HAZARD.pillar.warn) {
          h.lit = true;
          addMark(g, 'burn', h.x, HAZARD.pillar.w / 2);
          Sfx.pillar();
          addShake(g, 4);
          if (!p.dead && Math.abs(p.x - h.x) < HAZARD.pillar.w / 2 + p.w / 2) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src });
        }
        if (h.lit && Math.random() < dt * 60) fxBurst(g, h.x + rand(-16, 16), GROUND_Y - rand(0, 140), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [80, 200], life: [0.2, 0.5], size: [1.5, 3], grav: -100, add: true, ground: false });
        if (h.t >= HAZARD.pillar.warn + HAZARD.pillar.burn) h.dead = true;
        break;
      case 'rift':          // Erdriss des Barbaren (Grakhul): Schockwelle über den Boden (js/combat.js)
        riftUpdate(g, h, dt);
        break;
      case 'ward':          // Bannkreis des Blutbanns (Vesh'kar): bremst, verlangsamt das Ausholen, verbietet Sprünge
        for (const e of g.enemies) {
          if (e.dead || e.duelist || Math.abs(e.x - h.x) - e.w / 2 > h.w) continue;
          e.wardT = 0.12;
          e.wardK = e.bounty ? WARD.fleeSlow : WARD.slow;
          // nie langsamer als der Bannkreis selbst (Treibsand darunter verrechnet sich, Enemy.update)
          if (Math.random() < dt * 6) fxBurst(g, e.x + rand(-e.w / 2, e.w / 2), GROUND_Y - 2, { n: 1, colors: ['#c890ff', '#8a3ae0', '#ff3a5a'], angle: -Math.PI / 2, spread: 0.3, speed: [30, 80], life: [0.3, 0.6], size: [1, 2], grav: -40, add: true, ground: false });
        }
        // Bannmeister (Barbaren-Segen, Vesh'kar): der Kreis zeichnet in festem Takt jeden darin mit einem Mal
        if (h.markT > 0 && h.t >= h.markT) {
          h.markT += KIN.ward.every;
          for (const e of g.enemies.slice()) {
            if (e.dead || e.ghost || Math.abs(e.x - h.x) - e.w / 2 > h.w) continue;
            hexMark(g, e, e.x >= h.x ? 1 : -1);
          }
        }
        if (g.ashes.length) douseAshes(g, h.x - h.w, h.x + h.w);   // Aschenacht: kein Häufchen glimmt im Kreis
        if (h.burn) scorch(g, h.x, h.w, dt);                       // Glutkrater: der Bannkreis brennt
        // im eigenen brennenden Kreis brennt die Fäulnis des Barbaren aus (wie am Scheiterhaufen)
        if (h.burn && g.player.blight && !g.player.dead && Math.abs(g.player.x - h.x) < h.w) {
          g.player.blight = null;
          fxText(g, g.player.x, g.player.y - 120, tr('fx.blightBurned'), '#ffcf6a', 14, 0.9);
          Sfx.burn();
        }
        if (h.t > h.life) h.dead = true;
        break;
      case 'grave': {       // offenes Grab des Totengräbers: der Barbar hängt fest, hineingetretene Gegner stecken fest
        const hw = PIT.w / 2;
        if (!p.dead && p.onGround && Math.abs(p.x - h.x) < hw - 6 && !h.caught) { if (holdPlayer(g, PIT.hold, 'fx.pit')) h.caught = true; }
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.duelist || e.y < GROUND_Y - 4 || Math.abs(e.x - h.x) > hw || !(Math.abs(e.kbVx) > PROP.fling) || e.propCd > 0) continue;
          e.propCd = PIT.foeHold + 0.5; e.kbVx = 0; e.x = h.x;
          e.stagger(PIT.foeHold);
          fxText(g, e.x, e.y - e.h - 30, tr('fx.buried'), '#b8a878', 14, 1.0);
          dust(g, e.x, 6);
          Sfx.squelch();
        }
        if (h.t > h.life) { h.dead = true; dust(g, h.x, 4); }
        break;
      }
      case 'barricade':     // Bohlenbarrikade des Pestbüttels: hält Geschosse und den Barbaren auf, ein Tritt zerschlägt sie
        if (h.t > h.life) { h.dead = true; dust(g, h.x, 4); }
        break;
      case 'miasma': {      // Miasma des Pestdoktors: grüne Wolke folgt dem Barbaren und macht Fäulnis; Wirbel und Erdspalter zerstreuen sie
        if (!p.dead) h.x += clamp(p.x - h.x, -1, 1) * h.speed * dt;
        if (p.whirl && Math.abs(p.x - h.x) < h.r + p.whirl.cfg.radius) { disperseMiasma(g, p.x, p.whirl.cfg.radius); break; }
        if (!p.dead && Math.abs(p.x - h.x) < h.r && p.y > GROUND_Y - 110) blightPlayer(g, BLIGHT.t, h.src);
        if (Math.random() < dt * 14) fxBurst(g, h.x + rand(-h.r, h.r), GROUND_Y - rand(10, 80), { n: 1, colors: ['#9ab04a', '#7a9a3a', '#c8e05a'], spread: Math.PI * 2, speed: [5, 20], life: [0.6, 1.2], size: [2, 4], grav: -10, drag: 0.6, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      }
      case 'hatch': {       // Lukendeckel des Wrackplünderers: fliegt flach (Kniehöhe) hinaus und kehrt zurück – springen
        const o = h.owner;
        h.spin += dt * (h.phase === 'hold' ? 4 : 18);
        if (o.dead) { h.dead = true; dust(g, h.x, 4); break; }
        if (h.phase === 'out') {
          h.x += h.dir * HATCH.speed * dt;
          const wall = h.x <= Arena.l + 24 || h.x >= Arena.r - 24;
          if (wall) { h.x = clamp(h.x, Arena.l + 24, Arena.r - 24); addShake(g, 2); Sfx.clang(); }
          // verschärft: fliegt bis zur Wand und prallt dort ab
          if ((h.bounce ? wall : h.t >= HATCH.out) || (h.bounce && h.t > 4)) { h.phase = 'hold'; h.holdT = HATCH.hold; dust(g, h.x, 3); }
        } else if (h.phase === 'hold') {   // liegt kurz still am Wendepunkt, bevor er zurückkehrt
          h.holdT -= dt;
          if (h.holdT <= 0) { h.phase = 'back'; h.hit = false; }
        } else {
          const d = o.x - h.x;
          h.x += Math.sign(d) * Math.min(Math.abs(d), HATCH.speed * dt);
          if (Math.abs(d) < 18) { h.dead = true; o.hatchOut = false; o.shieldBroken = 0; Sfx.clang(); break; }
        }
        if (h.phase !== 'hold' && !h.hit && !p.dead && Math.abs(p.x - h.x) < 18 + p.w / 2 && p.y > GROUND_Y - 26) {
          if (damagePlayer(g, h.dmg, h.x - (h.phase === 'out' ? h.dir : -h.dir) * 40, { unblockable: true, src: h.src }) !== 'ignored') h.hit = true;
        }
        if (Math.random() < dt * (h.phase === 'hold' ? 4 : 20)) dust(g, h.x);
        break;
      }
      case 'stormsurge': {  // Springflut (Zwischenfall): ein Brecher rollt über die ganze Arena – wer am Boden steht, wird mitgerissen
        const S = INCIDENT.stormsurge;
        if (h.t < h.warn) break;
        h.x += h.dir * S.speed * dt;
        const front = h.x, back = h.x - h.dir * S.band;
        const inBand = (x) => (h.dir > 0 ? x <= front && x >= back : x >= front && x <= back);
        if (!h.hit.has(p) && !p.dead && p.y > GROUND_Y - 30 && inBand(p.x)) {
          h.hit.add(p);
          if (damagePlayer(g, h.dmg, h.x - h.dir * 60, { unblockable: true, push: S.drag * 9 }) === 'hit') p.kbVx = h.dir * S.drag * 9;
          else if (!p.dodgeInvuln) p.kbVx = h.dir * S.drag * 9;
          fxText(g, p.x, p.y - 128, tr('fx.swept'), '#a8d8ff', 14, 0.9);
        }
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.duelist || h.hit.has(e) || e.y < GROUND_Y - 30 || !inBand(e.x)) continue;
          h.hit.add(e);
          e.stagger(0.8); e.kbVx = h.dir * S.drag * 8 * e.T.kbResist;
        }
        for (const c of g.coins) if (c.ground && inBand(c.x) && !h.hit.has(c)) { h.hit.add(c); c.x = clamp(c.x + h.dir * S.drag, Arena.l + 20, Arena.r - 20); }
        if (g.ashes.length) douseAshes(g, Math.min(front, back), Math.max(front, back));
        if (Math.random() < dt * 40) fxBurst(g, front, GROUND_Y - rand(10, 40), { n: 1, colors: ['#d8f0ff', '#a8d8f0', '#ffffff'], angle: -Math.PI / 2 + h.dir * 0.6, spread: 0.8, speed: [80, 220], life: [0.3, 0.6], size: [1.5, 3], grav: 500 });
        if ((h.dir > 0 && back > Math.min(Arena.r, g.cam.x + VIEW_W) + 40) || (h.dir < 0 && back < Math.max(Arena.l, g.cam.x) - 40)) h.dead = true;
        break;
      }
      case 'boulder':       // Brocken des Katapults: Warnband am Einschlag, dann trifft er alle dort (js/arena.js)
        if (!h.struck && h.t >= h.warn) { h.struck = true; boulderImpact(g, h); }
        if (h.t >= h.warn + 0.3) h.dead = true;
        break;
      case 'volley': {      // Pfeilregen (Belagerungsschütze, Pfeilhagel): Warnband, dann fallen die Pfeile – ducken und Block nützen nichts
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }
        if (!h.struck && h.t >= h.warn) {
          h.struck = true;
          if (!p.dead && Math.abs(p.x - h.x) < h.w / 2 + p.w / 2) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src });
          if (h.foes) {
            for (const e of g.enemies) {
              if (e.dead || e.ghost || e.duelist || Math.abs(e.x - h.x) - e.w / 2 > h.w / 2) continue;
              const dmg = Math.max(1, Math.round(e.maxHp * (e.elite ? 0.15 : 0.3)));
              const killed = e.takeHit(dmg, 120, e.x >= h.x ? 1 : -1, 0.5, 'prop');
              fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#ffcf6a', 14, 0.7);
              if (killed) { e.propKill = 'arrowhail'; killEnemy(g, e, 'prop'); }
            }
          }
          for (let i = 0; i < 14; i++) fxBurst(g, h.x + rand(-h.w / 2, h.w / 2), GROUND_Y - 4, { n: 1, colors: ['#8a7a60', '#d8c8a8', '#5a4a3a'], angle: -Math.PI / 2, spread: 1.2, speed: [40, 140], life: [0.2, 0.5], size: [1, 2.4], grav: 700 });
          addShake(g, 4);
          Sfx.volley();
        }
        if (h.t >= h.warn + 0.4) h.dead = true;
        break;
      }
      case 'rime':          // Raureif des Eisschamanen: vereister Boden – wer darauf steht, rutscht
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }
        if (!h.formed) {
          h.formed = true;
          fxBurst(g, h.x, GROUND_Y - 4, { n: 16, jx: h.w * 0.4, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 120], life: [0.3, 0.6], size: [1, 2], grav: 300 });
          Sfx.frost();
        }
        if (!p.dead && p.onGround && Math.abs(p.x - h.x) < h.w / 2) p.iceT = 0.12;
        for (const e of g.enemies) if (!e.dead && !e.ghost && e.y >= GROUND_Y - 4 && Math.abs(e.x - h.x) < h.w / 2) e.iceT = 0.12;
        if (h.t > h.life) h.dead = true;
        break;
      case 'snowball': {    // Schneewalze des Frostogers: rollt, wächst, reißt Gegner mit, zerschellt an Wand oder Objekt – springen
        if (h.delay > 0) { h.delay -= dt; h.t = 0; if (h.delay <= 0) Sfx.snowRoll(); break; }
        h.x += h.dir * SNOWBALL.speed * dt;
        h.r = Math.min(SNOWBALL.r1, h.r + SNOWBALL.grow * dt);
        if (h.blaze && Math.abs(h.x - (h.emberX ?? -1e9)) >= AFFIX.blazing.gap) {
          h.emberX = h.x;
          g.hazards.push({ kind: 'ember', x: h.x, t: 0, life: AFFIX.blazing.life, src: h.src });
        }
        h.spin += h.dir * SNOWBALL.speed * dt / h.r;
        if (!h.hit && !p.dead && p.y > GROUND_Y - h.r * 2 + 6 && Math.abs(p.x - h.x) < h.r + p.w / 2) {
          const res = damagePlayer(g, h.dmg, h.x - h.dir * 40, { unblockable: true, src: h.src, push: 300 });
          if (res !== 'ignored') { h.hit = true; if (res === 'hit') frostPlayer(g, h.src); }
        }
        // ein Wirbel zerschlägt ihn; der Seelensog zieht ihn heran, er zerplatzt am Barbaren, und die Mitgerissenen prallen auf
        if (p.whirl && p.whirl.cfg.pull && Math.abs(p.x - h.x) < h.r + p.whirlRadius * 2 && p.y > GROUND_Y - 140) {
          h.x += Math.sign(p.x - h.x) * 300 * dt;
          if (Math.abs(p.x - h.x) < h.r + p.w / 2) { snowballBurst(g, h, true); break; }
        } else if (p.whirl && Math.abs(p.x - h.x) < h.r + p.whirlRadius && p.y > GROUND_Y - 140) { snowballBurst(g, h, false); break; }
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.duelist || e === h.owner || h.carry.includes(e) || e.y < GROUND_Y - 30 || Math.abs(e.x - h.x) > h.r + e.w / 2) continue;
          h.carry.push(e);
          fxText(g, e.x, e.y - e.h - 24, tr('fx.rolledUp'), '#e4f0ff', 13, 0.8);
        }
        for (const e of h.carry) {
          if (e.dead) continue;
          e.x = clamp(h.x + h.dir * h.r * 0.4, Arena.l + 20, Arena.r - 20); e.kbVx = 0;
          if (e.state !== 'stagger') e.stagger(0.4); else e.t = Math.max(e.t, 0.3);
        }
        if (Math.random() < dt * 24) fxBurst(g, h.x - h.dir * h.r, GROUND_Y - 2, { n: 1, jx: 4, colors: ['#ffffff', '#d8e6f4'], angle: -Math.PI / 2 - h.dir * 0.6, spread: 0.6, speed: [30, 90], life: [0.2, 0.4], grav: 400 });
        if (h.x <= Arena.l + 24 || h.x >= Arena.r - 24 || solidPropAt(g, h.x + h.dir * h.r, 2) || h.t > SNOWBALL.life) snowballBurst(g, h, true);
        break;
      }
      case 'dustdevil':     // Staubteufel des Staubbeschwörers: wandert auf den Barbaren zu und wirft ihn hoch – springen oder rollen
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }
        h.spin += dt * 14;
        if (!p.dead) h.x += clamp(p.x - h.x, -1, 1) * DEVIL.speed * dt;
        if (p.whirl && Math.abs(p.x - h.x) < DEVIL.r + p.whirlRadius) { h.dead = true; dust(g, h.x, 8); break; }
        if (!p.dead && !p.dodgeInvuln && !p.grip && Math.abs(p.x - h.x) < DEVIL.r + p.w / 2 && p.y > GROUND_Y - 60) {
          const res = damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src });
          if (res === 'hit') {
            p.vy = -DEVIL.toss; p.onGround = false; p.airJumps = 1; p.smash = null;   // ohne Doppelsprung
            fxText(g, p.x, p.y - 128, tr('fx.tossed'), '#e0c090', 14, 0.9);
          }
          if (res !== 'ignored') h.dead = true;
        }
        if (Math.random() < dt * 40) fxBurst(g, h.x + rand(-10, 10), GROUND_Y - rand(0, 70), { n: 1, colors: ['#c8a070', '#a88050', '#e0c090'], angle: -Math.PI / 2, spread: 2.4, speed: [30, 90], life: [0.3, 0.6], size: [1, 2], grav: -40, ground: false });
        if (h.t > DEVIL.life) { h.dead = true; dust(g, h.x, 4); }
        break;
      case 'splinters':     // Knochensplitter des Knochenhügels (js/arena.js)
        updateSplinters(g, h, dt);
        break;
      case 'wyrmband': {    // Feuerband aus der Höhe (Drachenruf, Drachenschatten, Ignareth): Warnband, dann brennt es – hinaus!
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }
        if (h.t < h.warn) break;
        const hw = h.w / 2, lo = h.x - hw, hi = h.x + hw;
        if (!h.lit) {
          h.lit = true;
          for (let x = lo + 60; x < hi; x += 130) addMark(g, 'burn', x, 64);
          addShake(g, 6);
          Sfx.wyrmBreath();
          propFire(g, h.x, hw, 'world');                  // Fässer zünden, Eier schlüpfen, Eis taut
          if (h.ashRise) for (const a of g.ashes) if (!a.dead && a.rise && a.x > lo && a.x < hi) riseAsh(g, a, true);   // Drachenschatten weckt die Asche
        }
        if (!h.hit.has(p) && !p.dead && !p.dodgeInvuln && p.x > lo - p.w / 2 && p.x < hi + p.w / 2 && p.y > GROUND_Y - 220) {
          h.hit.add(p);
          if (damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src }) === 'hit') afflict(g, 'fire', 2, 3, h.src);
        }
        if (h.foes) {
          for (const e of g.enemies) {
            if (e.dead || e.ghost || e.duelist || e === h.owner || h.hit.has(e) || e.x < lo || e.x > hi) continue;
            h.hit.add(e);
            propHit(g, e, h.kill || 'wyrmfire', 120, e.x >= h.x ? 1 : -1, 0.5);
          }
        }
        if (h.linger) scorch(g, h.x, hw, dt);           // erwachte Aschenschwinge: der Boden brennt nach
        else if (h.foes) scorch(g, h.x, hw, dt, h.kill || 'wyrmfire');   // das Band brennt, solange es lodert
        if (Math.random() < dt * 90) fxBurst(g, rand(lo, hi), GROUND_Y - rand(0, 200), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a', '#c02a10'], angle: Math.PI / 2 + rand(-0.2, 0.2), spread: 0.3, speed: [200, 420], life: [0.2, 0.45], size: [2, 4], grav: 0, add: true, ground: false });
        if (h.t > h.warn + h.burn) h.dead = true;
        break;
      }
      case 'gravwell': {    // Schwerkraftkugel des Sternensehers: fliegt, bleibt stehen, zieht alles heran und implodiert
        const G = GRAVWELL;
        if (h.t < G.fly) {
          h.x += h.dir * G.speed * dt * shotSlow(g, h.x);
          if (h.x < Arena.l + 30 || h.x > Arena.r - 30) h.t = G.fly;
          break;
        }
        if (!h.stood) { h.stood = true; fxText(g, h.x, h.y - 40, tr('fx.gravWell'), '#d8b0ff', 14, 0.9); Sfx.gravWell(); }
        if (h.t < G.fly + G.pull) {
          const k = (h.t - G.fly) / G.pull;
          if (!p.dead && !p.dodgeInvuln && !p.grip && Math.abs(p.x - h.x) < h.r) p.x += Math.sign(h.x - p.x) * Math.min(Math.abs(h.x - p.x), G.force * (0.6 + k * 0.6) * dt);
          for (const e of g.enemies) {
            if (e.dead || e.ghost || e.duelist || e === h.owner || Math.abs(e.x - h.x) > h.r) continue;
            e.x += Math.sign(h.x - e.x) * Math.min(Math.abs(h.x - e.x), G.force * (0.6 + k * 0.6) * e.T.kbResist * dt);
          }
          if (Math.random() < dt * 40) {
            const a = rand(0, Math.PI * 2), r = h.r * rand(0.4, 1);
            fxBurst(g, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r * 0.4, { n: 1, colors: ['#e0c0ff', '#a070ff', '#ffffff'], angle: a + Math.PI, spread: 0.1, speed: [r * 1.6, r * 2], life: [0.4, 0.5], size: [1, 2], grav: 0, add: true, ground: false });
          }
          break;
        }
        if (!h.done) {
          h.done = true;
          if (!p.dead && Math.abs(p.x - h.x) < G.core + p.w / 2) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src });
          for (const e of g.enemies) {
            if (e.dead || e.ghost || e.duelist || e === h.owner || Math.abs(e.x - h.x) > G.core + e.w / 2) continue;
            propHit(g, e, 'gravwell', 260, e.x >= h.x ? 1 : -1, 0.6);
          }
          fxBurst(g, h.x, h.y, { n: 34, jx: 6, jy: 6, colors: ['#ffffff', '#e0c0ff', '#a070ff', '#3a1a7a'], spread: Math.PI * 2, speed: [80, 320], life: [0.25, 0.6], size: [1.5, 3], grav: 0, add: true, ground: false });
          g.rings.push({ x: h.x, t: 0, dur: 0.3, r: G.core + 20, hex: true });
          addShake(g, 6);
          Sfx.implode();
        }
        if (h.t > G.fly + G.pull + 0.3) h.dead = true;
        break;
      }
      case 'timeban':       // Zeitbann des Leerenkolosses: im Kreis sind Barbar, Geschosse und andere Gegner halb so schnell
        if (!p.dead && Math.abs(p.x - h.x) < h.r) setMire(p, TIMEBAN.slow);
        for (const e of g.enemies) if (!e.dead && !e.ghost && e !== h.owner && Math.abs(e.x - h.x) < h.r) setMire(e, TIMEBAN.slow);
        if (Math.random() < dt * 20) fxBurst(g, h.x + rand(-h.r, h.r), GROUND_Y - rand(4, 120), { n: 1, colors: ['#c8b0ff', '#8a6ad8', '#e8e0ff'], angle: -Math.PI / 2, spread: 0.6, speed: [4, 14], life: [0.8, 1.4], size: [1, 2], grav: 0, add: true, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      case 'avalanche': {   // Lawine (Zwischenfall): ein Schneebrett rauscht heran – ein Sprung mildert sie
        const A = INCIDENT.avalanche;
        if (h.t < h.warn) {
          const ex = h.dir > 0 ? Math.max(Arena.l, g.cam.x) + 10 : Math.min(Arena.r, g.cam.x + VIEW_W) - 10;
          if (Math.random() < dt * 30) fxBurst(g, ex, GROUND_Y - rand(0, 90), { n: 1, colors: ['#ffffff', '#d8e6f4', '#b8c8d8'], angle: -Math.PI / 2 + h.dir * 0.8, spread: 0.8, speed: [40, 140], life: [0.4, 0.8], size: [1.5, 3], grav: 120, ground: false });
          break;
        }
        h.x += h.dir * A.speed * dt;
        const front = h.x, back = h.x - h.dir * A.band;
        const inBand = (x) => (h.dir > 0 ? x <= front && x >= back : x >= front && x <= back);
        if (!h.hit.has(p) && !p.dead && p.y > GROUND_Y - 150 && inBand(p.x)) {
          h.hit.add(p);
          if (p.y > GROUND_Y - 30) {
            const res = damagePlayer(g, h.dmg, h.x - h.dir * 60, { unblockable: true, push: A.push * 9 });
            if (res !== 'ignored') { p.kbVx = h.dir * A.push * 9; if (res === 'hit') frostPlayer(g, null); }
            fxText(g, p.x, p.y - 128, tr('fx.buriedSnow'), '#e4f0ff', 14, 0.9);
          } else if (!p.dodgeInvuln) {   // im Sprung: nur halber Schub, kein Frost
            p.kbVx = h.dir * A.push * 4.5;
            fxText(g, p.x, p.y - 128, tr('fx.rodeIt'), '#ffd34a', 14, 0.9);
          }
        }
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.duelist || h.hit.has(e) || e.y < GROUND_Y - 30 || !inBand(e.x)) continue;
          h.hit.add(e);
          e.stagger(0.8); e.kbVx = h.dir * A.push * 8 * e.T.kbResist;
        }
        for (const c of g.coins) if (c.ground && inBand(c.x) && !h.hit.has(c)) { h.hit.add(c); c.x = clamp(c.x + h.dir * A.push, Arena.l + 20, Arena.r - 20); }
        if (g.ashes.length) douseAshes(g, Math.min(front, back), Math.max(front, back));
        if (Math.random() < dt * 50) fxBurst(g, front - h.dir * rand(0, A.band), GROUND_Y - rand(10, 70), { n: 1, colors: ['#ffffff', '#e4f0ff', '#c8d8e8'], angle: -Math.PI / 2 + h.dir * 0.5, spread: 1, speed: [60, 200], life: [0.3, 0.7], size: [1.5, 3.5], grav: 300 });
        if ((h.dir > 0 && back > Math.min(Arena.r, g.cam.x + VIEW_W) + 40) || (h.dir < 0 && back < Math.max(Arena.l, g.cam.x) - 40)) h.dead = true;
        break;
      }
      case 'sandstorm': {   // Sandsturm (Zwischenfall): enge Sicht, Wind schiebt alle am Boden in eine Richtung
        const S = INCIDENT.sandstorm;
        if (h.t < h.warn) break;
        blowWind(g, h.dir * S.wind, 0.2);
        stormSight(g, 'sand', h.dir);
        if (Math.random() < dt * 60) fxBurst(g, (h.dir > 0 ? g.cam.x : g.cam.x + VIEW_W) + rand(-20, 20), GROUND_Y - rand(0, 260), { n: 1, colors: ['#c8a070', '#a88050', '#e0c090'], angle: h.dir > 0 ? 0.05 : Math.PI - 0.05, spread: 0.1, speed: [380, 520], life: [1.6, 2.4], size: [1, 2], grav: 0, ground: false });
        if (h.t > h.warn + S.life) h.dead = true;
        break;
      }
      case 'gravebreak':    // Grabbruch (Zwischenfall): die Erde springt auf, dann bricht ein Grabhund hervor
        if (h.t < 0) break;
        if (Math.random() < dt * 30) dust(g, h.x + rand(-14, 14), 2);
        if (h.t >= h.warn) {
          h.dead = true;
          const e = new Enemy('gravehound', h.x, g.diff, {});
          e.summoned = true;
          e.facing = p.x >= h.x ? 1 : -1;
          g.enemies.push(e);
          fxBurst(g, h.x, GROUND_Y - 4, { n: 20, jx: 16, colors: ['#3a2a20', '#5a4a3a', '#8affd8'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 700 });
          Sfx.emerge();
        }
        break;
      case 'rattide': {     // Rattenflut (Zwischenfall): ein Schwarm am Boden von Rand zu Rand – springen
        if (h.t < h.warn) { if (Math.random() < dt * 8) Sfx.squelch(); break; }
        h.x += h.dir * INCIDENT.rattide.speed * dt;
        const band = INCIDENT.rattide.band;
        if (!h.hit && !p.dead && Math.abs(p.x - (h.x - h.dir * band / 2)) < band / 2 + p.w / 2 && p.y > GROUND_Y - 26) {
          if (damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'plaguerat' }) !== 'ignored') { h.hit = true; blightPlayer(g, BLIGHT.t, 'plaguerat'); }
        }
        // von Bildrand zu Bildrand (spätestens am Arenarand)
        if ((h.dir > 0 && h.x > Math.min(Arena.r, g.cam.x + VIEW_W) + band + 40) || (h.dir < 0 && h.x < Math.max(Arena.l, g.cam.x) - band - 40)) h.dead = true;
        break;
      }
      case 'blightcloud':   // Fäulnis-Kreis des platzenden Seuchenkolosses (nur Bild)
        if (h.t > h.life) h.dead = true;
        break;
      case 'ember':         // Glutspur eines brennenden Champions (Affix, js/affixes.js)
        updateEmber(g, h);
        break;
      case 'ashfall':       // Aschenregen (Heimsuchung): Warnkreis, dann ein Glutfleck (js/hauntings.js)
        updateAshfall(g, h);
        break;
      case 'bolt':          // Blitzschlag (Aschenacht): Warnkreis, dann Einschlag – trifft Barbar und Gegner
        if (!h.struck && h.t >= BOLT.warn) boltStrike(g, h);
        if (h.t >= BOLT.warn + 0.35) h.dead = true;
        break;
      default:              // Geröll, Netze, Eier, Giftatem, Lava der Bosse (js/bosses.js)
        updateBossHazard(g, h, dt);
    }
  }
  g.hazards = g.hazards.filter((h) => !h.dead);
}

/* ---------- Aschenacht (Hart): Aschegänger und Blitzschlag ----------
   g.ashes: { x, type, t, rise } – rise = glimmendes Aschehäufchen, aus dem nach ASH.rise s ein Aschegänger steigt;
   sonst gewöhnliche Überreste (life), an denen der Ghul frisst (Leichenfresser). */

// Tod eines Wellengegners: Aschehäufchen (Hart) oder Überreste (sobald die Eigenheiten erwacht sind)
function leaveRemains(g, e) {
  if (g.stage !== 'wave' || g.boss || e.bounty || e.ashen || e.duelist || e.summoned) return;   // beschworene Springer: nichts
  const N = runTier();
  const ashen = Math.max(N.ashen, hauntOn('restless') ? HAUNT.restless : 0);   // Ruhelose Tote (Heimsuchung)
  if (!e.elite && ashen > 0 && (START_ASHEN || Math.random() < ashen * (1 - g.player.mods.ashCut))) g.ashes.push({ x: e.x, type: e.type, t: 0, rise: true });
  else if (N.awake) g.ashes.push({ x: e.x, type: e.type, t: 0, rise: false, life: ASH.remains });
}

// Aschegänger steigt auf: gleicher Typ, ohne Eigenheit, kein Gold; full = mit vollem Leben (Blitz, Feuertod)
function riseAsh(g, h, full) {
  h.dead = true;
  Stats.add('ashRisen');
  Deeds.on('ashRise');
  const e = new Enemy(h.type, h.x, g.diff, { hpMul: full ? 1 : ASH.hp });
  e.ashen = true;
  e.facing = g.player.x >= h.x ? 1 : -1;
  g.enemies.push(e);
  fxBurst(g, h.x, GROUND_Y - 10, { n: 26, jx: 16, colors: ['#3a3438', '#6a6268', '#ff7a2a', '#ffb35a'], angle: -Math.PI / 2, spread: 0.9, speed: [60, 220], life: [0.4, 0.9], size: [1.5, 3], grav: 200, ground: false });
  Sfx.ashRise();
}

// Aschehäufchen in Reichweite löschen (Tritt, Erdspalter, Rolle): +Wut; Rückgabe = Anzahl
// Glut am Boden (Glutkrater, brennender Bannkreis, Scheiterhaufen, Feuerband): CRATER.dps für jeden Gegner am Boden
// in Halbbreite hw um x; kill = Arena-Objekt, dessen Kill-Schriftzug ein Brandtod trägt (Umgebungs-Kill, z. B. 'pyre')
function scorch(g, x, hw, dt, kill) {
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.y < GROUND_Y - 4 || Math.abs(e.x - x) - e.w / 2 > hw) continue;
    e.burnAcc = (e.burnAcc || 0) + CRATER.dps * dt;
    if (e.burnAcc < 1) continue;
    const n = Math.floor(e.burnAcc);
    e.burnAcc -= n;
    e.hp -= n; e.hpShowT = 2.5;
    e.burnShown = (e.burnShown || 0) + n;
    const tt = trait(e);
    if (tt && tt.onHit) tt.onHit(e, g, 'burn');   // stoppt z. B. die Regeneration des Moortrolls
    affixDo(e, 'onHit', g, 'burn');
    if (e.burnShown >= 4 || e.hp <= 0) {
      fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(e.burnShown), '#ffa040', 13, 0.6);
      e.burnShown = 0;
    }
    if (e.hp <= 0) { if (kill) { e.propKill = kill; killEnemy(g, e, 'prop'); } else killEnemy(g, e); }
  }
  if (Math.random() < dt * 24 * Math.max(1, hw / (CRATER.w / 2))) fxBurst(g, x + rand(-hw, hw), GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [30, 110], life: [0.25, 0.6], size: [1, 2.4], grav: -80, add: true, ground: false });
}

function douseAshes(g, x0, x1) {
  let n = 0;
  for (const h of g.ashes) {
    if (h.dead || !h.rise || h.x < x0 || h.x > x1) continue;
    h.dead = true;
    n++;
    fxBurst(g, h.x, GROUND_Y - 6, { n: 22, jx: 14, colors: ['#4a4448', '#7a7278', '#2a2428', '#9a9098'], angle: -Math.PI / 2, spread: 1.6, speed: [40, 160], life: [0.4, 0.9], size: [1.5, 3], grav: 120, drag: 1.5, ground: false });
    fxText(g, h.x, GROUND_Y - 40, tr('fx.doused'), '#c8c0c8', 13, 0.8);
    g.player.gainEnergy(ASH.rage);
  }
  if (n) { Sfx.ashOut(); Stats.add('ashDoused', n); }
  return n;
}

// Blitze im Takt des Wetterleuchtens: der erste nahe beim Barbaren, der zweite mitten in den Lauernden
function spawnBolts(g) {
  const p = g.player;
  const view = (x) => clamp(x, Math.max(Arena.l + 40, g.cam.x + 40), Math.min(Arena.r - 40, g.cam.x + VIEW_W - 40));
  const dmg = Math.round(BOLT.dmg * g.diff.dmg);
  const xs = [view(p.x + rand(-BOLT.near, BOLT.near))];
  const lurk = [[], []];
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.T.ranged || e.hasToken) continue;
    const d = Math.abs(e.x - p.x);
    if (d >= MOB.lurk[0] - 40 && d <= MOB.lurk[1] + 40) lurk[e.x < p.x ? 0 : 1].push(e.x);
  }
  const pack = lurk[0].length >= lurk[1].length ? lurk[0] : lurk[1];
  let x2 = pack.length ? pack.reduce((s, x) => s + x, 0) / pack.length : p.x + (Math.random() < 0.5 ? -1 : 1) * rand(260, 400);
  x2 = view(x2);
  if (Math.abs(x2 - xs[0]) > BOLT.r * 2.2) xs.push(x2);
  // Wrackküste: über dem Meer schlägt je Gewitter einer mehr ein
  if (biomeFor(g.wave).id === 'shore') {
    const x3 = view(p.x + (Math.random() < 0.5 ? -1 : 1) * rand(180, 380));
    if (xs.every((x) => Math.abs(x - x3) > BOLT.r * 2.2)) xs.push(x3);
  }
  for (const x of xs) g.hazards.push({ kind: 'bolt', x, t: 0, dmg });
}

function boltStrike(g, h) {
  h.struck = true;
  addMark(g, 'burn', h.x, BOLT.r * 0.7);
  const p = g.player;
  if (!p.dead && Math.abs(p.x - h.x) < BOLT.r + p.w / 2) damagePlayer(g, Math.max(1, Math.round(h.dmg * p.mods.boltTaken)), h.x, { unblockable: true });   // Erdungsrune (Händler)
  for (const e of g.enemies) {
    if (e.dead || e.ghost || Math.abs(e.x - h.x) - e.w / 2 > BOLT.r) continue;
    const dmg = Math.max(1, Math.round(e.maxHp * (e.elite ? BOLT.elite : BOLT.foe)));
    const killed = e.takeHit(dmg, 240, e.x >= h.x ? 1 : -1, 0.6, 'bolt');
    const tt = trait(e);
    if (tt && tt.onHit) tt.onHit(e, g, 'bolt');
    affixDo(e, 'onHit', g, 'bolt');
    fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#c8e0ff', 15, 0.7);
    if (killed) killEnemy(g, e, 'bolt');
  }
  // Gezeitentümpel (Wrackküste): das Wasser leitet – der Blitz trifft jeden, der in einem Tümpel steht
  const pools = g.props ? g.props.filter((o) => !o.dead && o.id === 'tidepool') : [];
  for (const o of pools) {
    const hw = PROP.tidepool.w / 2;
    if (Math.abs(o.x - h.x) < BOLT.r + hw) continue;    // liegt im Warnkreis: schon getroffen
    if (!p.dead && p.onGround && Math.abs(p.x - o.x) < hw) damagePlayer(g, h.dmg, o.x, { unblockable: true });
    for (const e of g.enemies) {
      if (e.dead || e.ghost || e.y < GROUND_Y - 4 || Math.abs(e.x - o.x) > hw) continue;
      if (propHit(g, e, 'tidepool', 200, e.x >= o.x ? 1 : -1, 0.6)) Stats.add('boltKills');   // gegrillt: zählt auch als Blitztod
    }
    fxBurst(g, o.x, GROUND_Y - 4, { n: 24, jx: hw * 0.8, colors: ['#ffffff', '#c8e0ff', '#7aa8ff'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 240], life: [0.15, 0.4], size: [1, 2.4], grav: 400, add: true });
  }
  // ein Blitz in ein Aschehäufchen: der Aschegänger steigt sofort und mit vollem Leben auf
  for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - h.x) < BOLT.r + 10) riseAsh(g, a, true);
  fxBurst(g, h.x, GROUND_Y - 6, { n: 30, jx: 12, colors: ['#ffffff', '#c8e0ff', '#7aa8ff'], angle: -Math.PI / 2, spread: 2.2, speed: [80, 320], life: [0.15, 0.45], size: [1, 2.5], grav: 500, add: true });
  addShake(g, 7);
  g.boltFlash = 0.12;
  Sfx.bolt();
}

// je Schritt im Kampf (js/game.js updateWorld)
function updateAshNight(g, dt) {
  const p = g.player;
  for (const h of g.ashes) {
    if (h.dead) continue;
    h.t += dt;
    if (!h.rise) { if (h.t >= h.life) h.dead = true; continue; }
    // Überrollen löscht das Häufchen
    if (p.dodge && p.onGround && Math.abs(p.x - h.x) < ASH.roll) { douseAshes(g, h.x - 1, h.x + 1); continue; }
    if (h.t > ASH.rise - 1 && Math.random() < dt * 30) {   // letzte Sekunde: Funken schlagen hoch
      fxBurst(g, h.x + rand(-10, 10), GROUND_Y - 4, { n: 1, colors: ['#ffb35a', '#ff7a2a', '#ffe080'], angle: -Math.PI / 2, spread: 0.5, speed: [60, 160], life: [0.2, 0.5], size: [1, 2], grav: 100, add: true, ground: false });
      if (!h.warned) { h.warned = true; Sfx.ashCrackle(); }
    }
    if (h.t >= ASH.rise) riseAsh(g, h, false);
  }
  g.ashes = g.ashes.filter((h) => !h.dead);
  g.boltFlash = Math.max(0, (g.boltFlash || 0) - dt);
  // Blitzschlag: BOLT.warn s vor jedem Wetterleuchten erscheinen die Warnkreise
  // (der Zähler springt beim Blitz zurück – so geht keiner verloren, auch wenn Schritte ausfallen)
  const f = tierFlash(g.time + BOLT.warn), wrapped = f < (g.boltPrev === undefined ? f : g.boltPrev);
  g.boltPrev = f;
  if (wrapped && (runTier().bolts || hauntOn('stormsky')) && g.stage === 'wave' && !g.boss && g.wave >= BOLT.fromWave && g.waveIntroT <= 0
      && !g.gate && !(g.boonT > 0) && !(g.vowT > 0) && !p.dead) spawnBolts(g);
}

// rückt noch ein Aschegänger nach? (hält das Wellenende auf)
const ashPending = (g) => g.ashes.some((h) => h.rise && !h.dead);

/* ---------- Baals Traum (Albtraum): der Herzschlag als Takt ----------
   Pulshieb: Hieb, Tritt oder Wirbel im Herzschlag (±DREAM.pulse s) trifft härter.
   Albdruck: jeder DREAM.terrorEvery-te Schlag zieht die Sicht DREAM.terror s lang eng um den Barbaren zusammen –
   nur in Wellen, nicht im Bosskampf und nicht im Nebel (dort ist es ohnehin dunkel). Beides hängt an tierBeat(g.time). */
function pulseNow(g) {
  if (!runTier().dream) return false;
  const b = tierBeat(g.time);
  return b < DREAM.pulse || b > TIER_BEAT - DREAM.pulse;
}

const terrorCycle = () => TIER_BEAT * DREAM.terrorEvery;
// (nicht im Sandsturm: dort ist die Sicht ohnehin eng)
const terrorOn = (g) => runTier().dream && g.stage === 'wave' && !g.boss && !hasEvent(g, 'fog') && !stormOn(g);

// Stärke des Albdrucks: 0 = offen, 1 = so eng wie im Nebel (zieht sich zu, hält, öffnet sich)
function terrorK(g) {
  if (!terrorOn(g)) return 0;
  const c = terrorCycle(), ph = ((g.time % c) + c) % c;
  if (ph >= DREAM.terror) return 0;
  if (ph < DREAM.terrorIn) return ph / DREAM.terrorIn;
  if (ph > DREAM.terror - DREAM.terrorOut) return (DREAM.terror - ph) / DREAM.terrorOut;
  return 1;
}

// ist der Herzschlag gerade der letzte vor dem Albdruck? (doppelt und lauter – die Vorwarnung)
function terrorWarnBeat(g) {
  if (!terrorOn(g)) return false;
  const c = terrorCycle(), ph = ((g.time % c) + c) % c;
  return ph >= c - TIER_BEAT && ph < c - TIER_BEAT + 0.5;
}

// Schritte über den Boden: kurzer Staub (Schwanzfeger, Ansturm)
const dust = (g, x, n = 1) => fxBurst(g, x, GROUND_Y, { n, jx: 10, colors: ['#3a3040', '#5a5060', '#4a4050'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 110], life: [0.25, 0.5], grav: 300 });

const TRAITS = {
  /* ---------------- Blutruinen (erst ab Hart, awakeOnly) ---------------- */
  // Ghul – Leichenfresser: kauert über frischen Überresten; ununterbrochen heilt er voll und wächst zum Champion
  ghoul: {
    awakeOnly: true,
    think(e, g, p) {
      let h = e.feeding;
      if (h && (h.dead || !g.ashes.includes(h))) { e.feeding = null; h = null; }
      if (!h) {
        if (e.elite || e.hasToken || e.traitT > 0 || e.cooldown > 0) return false;
        let best = AWAKE.feedReach;
        for (const a of g.ashes) {
          const d = Math.abs(a.x - e.x);
          if (!a.dead && !a.eater && d < best) { best = d; h = a; }
        }
        if (!h) return false;
        h.eater = e; e.feeding = h;
      }
      const dx = h.x - e.x;
      if (Math.abs(dx) > 6) { e.vx = Math.sign(dx) * e.pace * 1.15; e.facing = Math.sign(dx); return true; }
      e.state = 'feed'; e.t = AWAKE.feed; e.vx = 0;
      Sfx.burrow();
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      const h = e.feeding;
      if (!h || h.dead || !g.ashes.includes(h)) { e.feeding = null; e.state = 'move'; return; }
      if (e.wardT > 0) { h.eater = null; e.feeding = null; e.state = 'move'; e.traitT = 1; return; }   // der Bannkreis verwehrt das Mahl
      e.t -= dt;
      if (Math.random() < dt * 10) fxBurst(g, e.x + e.facing * 14, GROUND_Y - 10, { n: 1, colors: e.T.blood, angle: -Math.PI / 2, spread: 1.2, speed: [40, 120], life: [0.2, 0.5], grav: 600 });
      if (e.t > 0) return;
      h.dead = true;      // verschlungen: aus diesem Häufchen steigt nichts mehr
      e.feeding = null;
      e.traitT = 99;      // nur einmal
      e.elite = true; e.scale = 1;   // gleiche Figur wie zuvor (Champions werden nicht größer gezeichnet)
      e.w = e.T.w * e.scale; e.h = e.T.h * e.scale;
      e.maxHp = Math.round(e.maxHp * 1.6); e.hp = e.maxHp;
      e.dmg = Math.round(e.dmg * 1.25);
      e.hpShowT = 2.5;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.gorged'), '#ff7a2a', 16, 1.2);
      Sfx.howl();
      e.state = 'recover'; e.t = 0.5;
    },
    onHit(e) {
      if (e.feeding) { e.feeding.eater = null; e.feeding = null; e.traitT = 2; }
    },
    onDeath(e) { if (e.feeding) e.feeding.eater = null; },
  },

  // Kultist – Opferruf: angeschlagen ritzt er sich und heilt den nächsten Gegner; ein Treffer unterbricht ihn
  cultist: {
    awakeOnly: true,
    think(e, g) {
      if (e.offered || e.hp > e.maxHp * AWAKE.offerAt || e.cooldown > 0 || !e.onScreen(g)) return false;
      if (!offerTarget(g, e)) return false;
      e.offered = true;                     // ein Versuch – unterbrochen ist unterbrochen
      e.hasToken = false;
      e.state = 'offer'; e.t = AWAKE.offer; e.vx = 0;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.offering'), '#ff4a3a', 15, 1.0);
      Sfx.enemyWindup(true);
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      if (e.bleed) { e.state = 'recover'; e.t = 0.6; return; }   // blutet er schon (Rhazka), versiegt das Opfer
      e.t -= dt;
      if (Math.random() < dt * 16) fxBurst(g, e.x + rand(-6, 6), e.y - e.h * 0.55, { n: 1, colors: e.T.blood, angle: Math.PI / 2, spread: 0.6, speed: [20, 80], life: [0.3, 0.6], grav: 500 });
      if (e.t > 0) return;
      const o = offerTarget(g, e);
      if (o) {
        // ein Fluchmal am Kultisten (Vesh'kar) halbiert das Blut, das er opfert
        const n = Math.round(Math.min(o.maxHp - o.hp, o.maxHp * AWAKE.offerHeal * (e.hex ? 0.5 : 1)));
        o.hp += n; o.hpShowT = 2.5;
        fxText(g, o.x, o.y - o.h - 24, '+' + fmtInt(n), '#ff6a5a', 15, 1.0);
        fxBurst(g, o.x, o.y - o.h / 2, { n: 18, jx: o.w / 2, jy: o.h / 2, colors: ['#ff3a2a', '#ff8a6a', '#8a0a0a'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.4, 0.8], grav: -60, add: true, ground: false });
        Sfx.regen();
      }
      e.hp = Math.max(1, e.hp - Math.round(e.maxHp * 0.1));   // der Preis des Opfers
      e.hpShowT = 2.5;
      e.state = 'recover'; e.t = 0.6;
    },
  },

  // Skelettschütze – Salve: jeder dritte Schuss sind drei Pfeile – flach, Kopfhöhe und hoch bzw. auf den Springenden
  archer: {
    awakeOnly: true,
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      const flat = { ...a, y: GROUND_Y - 24, vy: 0, x: a.x - e.facing * 10 };
      const second = a.vy ? { ...a, y: GROUND_Y - ARROW.height, vy: 0 } : { ...a, y: GROUND_Y - 118, vy: 0 };
      second.x = a.x - e.facing * 20;
      g.arrows.push(flat, second);
    },
  },

  // Brut – Kettenhieb: wird ein Hieb geblockt, folgt sofort ein zweiter, roter
  brute: {
    awakeOnly: true,
    noBlockBreak: true,     // dafür kein Zusatz auf rote Hiebe gegen Blockende (READ.heavyUnblock)
    attackEnd(e, g, res) {
      if (e.chain) { e.chain = false; return; }
      if (res !== 'blocked' || e.dead || g.player.dead) return;
      e.chain = true;
      e.hasToken = true;
      e.startWindup(g, { windup: AWAKE.chain, unblockable: true });
    },
  },

  /* ---------------- Finsterwald ---------------- */
  // Werwolf – Doppelsprung: geht der Satz ins Leere oder wird geblockt, folgt sofort ein zweiter
  werewolf: {
    attackEnd(e, g, res) {
      if (!e.second) e.leaps = 0;           // neuer Angriff (auch nach einem unterbrochenen Satz)
      const max = awake() ? SHARP.lunges : 1;   // erwacht: setzt zweimal nach
      if (res === 'hit' || res === 'perfect' || g.player.dead || e.dead || e.leaps >= max) { e.second = false; e.leaps = 0; return; }
      e.leaps++;
      e.second = true;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.lunge2 });
      Sfx.howl();
    },
  },

  // Geweihjäger – Gegenhieb: ein Hieb auf den erhobenen Schild löst sofort einen Konter aus
  huntsman: {
    // erwacht: kontert auch einen Tritt von vorn – etwas später, nachdem der Schild zerbricht
    onShield(e, g, kind) {
      if (e.traitT > 0 || !(kind === 'slash' || (kind === 'kick' && awake()))) return;
      e.traitT = 1.2;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.counter * (kind === 'kick' ? SHARP.kickCounter : 1) });
      fxText(g, e.x, e.y - e.h - 44, tr('fx.counter'), '#ffd34a', 15, 0.9);
    },
  },

  // Riesenspinne – Netz: jeder zweite Schuss verlangsamt
  spider: {
    // erwacht: jeder Schuss ist ein Netz, dafür hält es kürzer
    projectile(e, g, a) {
      const sharp = awake();
      if (!sharp && e.attackN % 2) return;
      a.kind = 'web'; a.dmg = Math.max(1, Math.round(e.dmg * 0.4)); a.slow = sharp ? SHARP.web : 2;
    },
  },

  // Moderhüne – Wurzelwelle: stampft aus der Ferne, eine Welle läuft am Boden heran
  treant: {
    think(e, g, p, dist) {
      if (dist < 200 || dist > 650 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(4, 6);
      e.startWindup(g, { special: 'stomp', windup: WARN.stomp, unblockable: true });
      return true;
    },
    beginAttack(e, g) {
      if (e.special !== 'stomp') return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'wave', x: e.x + e.facing * 40 * e.scale, dir: e.facing, t: 0, dmg: Math.round(e.dmg * 0.7), src: e.type });
      // erwacht: eine zweite Welle folgt dicht dahinter
      if (awake()) g.hazards.push({ kind: 'wave', x: e.x + e.facing * 40 * e.scale, dir: e.facing, t: 0, delay: SHARP.wave2, dmg: Math.round(e.dmg * 0.7), src: e.type });
      fxBurst(g, e.x + e.facing * 30, GROUND_Y, { n: 20, jx: 20, colors: ['#5a3a1e', '#8a6a3a', '#3a2a14'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 700 });
      addShake(g, 7);
      Sfx.stomp();
      return true;
    },
  },

  /* ---------------- Totenmoor ---------------- */
  // Moorleiche – Abtauchen: versinkt, wandert unsichtbar heran und bricht unter dem Barbaren hervor
  drowned: {
    think(e, g, p, dist) {
      if (dist < (e.reburrow ? 0 : 140) || dist > 520 || e.traitT > 0 || e.y < GROUND_Y || !e.onScreen(g) || e.wardT > 0) return false;   // im Bannkreis kein Abtauchen
      e.state = 'burrow'; e.t = 0.45; e.vx = 0;
      Sfx.burrow();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.t -= dt;
      if (e.state === 'burrow') {          // versinkt
        e.vx = 0;
        e.spawnAlpha = clamp(e.t / 0.45, 0, 1);
        if (Math.random() < dt * 30) dust(g, e.x);
        if (e.t <= 0) { e.state = 'submerged'; e.t = 2.6; e.spawnAlpha = 0; }
      } else if (e.state === 'submerged') {   // unsichtbar unterwegs, nur Blasen
        e.vx = dir * e.pace * 1.3;
        e.spawnAlpha = 0;
        if (Math.random() < dt * 14) fxBurst(g, e.x + rand(-10, 10), GROUND_Y - 2, { n: 1, colors: ['#8aa88a', '#5a7a5a', '#c8e0c0'], angle: -Math.PI / 2, spread: 0.3, speed: [20, 60], life: [0.3, 0.6], size: [1.5, 3], grav: -30, ground: false });
        if (dist < 16 || e.t <= 0) { e.state = 'emerge'; e.t = WARN.emerge; e.vx = 0; Sfx.emerge(); }
      } else if (e.state === 'emerge') {   // bricht hervor und greift sofort an
        e.vx = 0;
        e.spawnAlpha = clamp(1 - e.t / WARN.emerge, 0, 1);
        if (Math.random() < dt * 40) dust(g, e.x, 2);
        if (e.t <= 0) {
          e.spawnAlpha = 1;
          e.traitT = rand(5, 7);
          e.emerged = true;
          e.facing = dir;
          e.hasToken = true;
          e.beginAttack(g, p);
          e.vx = 0; e.vy = -420;
        }
      }
    },
    // erwacht: greift sie nach dem Auftauchen daneben, taucht sie sofort erneut ab (einmal je Anlauf)
    attackEnd(e, g, res) {
      if (!e.emerged) return;
      e.emerged = false;
      if (awake() && !e.reburrow && res !== 'hit' && res !== 'perfect') { e.reburrow = true; e.traitT = SHARP.reburrow; }
      else e.reburrow = false;
    },
  },

  // Echsenkrieger – Schwanzfeger: jeder dritte Angriff fegt flach über den Boden (unblockbar), erwacht jeder zweite
  lizard: {
    windup(e) {
      if ((e.attackN + 1) % (awake() ? SHARP.sweepEvery : 3)) return null;
      return { special: 'sweep', windup: e.T.windup * WARN.sweep, unblockable: true };
    },
    update(e, g, dt) {
      if (e.state === 'windup' && e.special === 'sweep' && Math.random() < dt * 20) dust(g, e.x + e.facing * 20);
    },
    beginAttack(e, g) {
      if (e.special !== 'sweep') return false;
      e.vx = e.facing * 120;
      e.t = e.T.active * 1.6;
      fxBurst(g, e.x + e.facing * 40, GROUND_Y, { n: 12, jx: 30, colors: ['#3a3040', '#5a5060', '#2a6a3a'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 160], life: [0.3, 0.6], grav: 400 });
      Sfx.sweep();
      return true;
    },
    attackTick(e, g, p) {
      if (e.special !== 'sweep') return false;
      if (e.attackHit || p.dead) return true;
      const r = e.reach * 1.15;
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: GROUND_Y - 30 * e.scale, w: r, h: 30 * e.scale };   // Schweif am Boden (Hauptmann: × scale)
      if (aabb(box, p.hurtbox())) {
        e.attackHit = true;
        e.lastRes = damagePlayer(g, e.dmg, e.x, { unblockable: true, attacker: e });
      }
      return true;
    },
  },

  // Sumpfhexe – Giftlache: jeder dritte Wurf geht im Bogen und hinterlässt eine Lache
  hag: {
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      makeLob(g, a, 'lobPoison', 'puddle');
      a.big = awake();       // erwacht: größere Lache, die länger bleibt
    },
  },

  // Moortroll – Regeneration: nach 2 s ohne Treffer heilt er sich
  troll: {
    update(e, g, dt) {
      e.calmT = (e.calmT || 0) + dt;
      if (e.calmT < (awake() ? SHARP.regen : 2) || e.hp >= e.maxHp || e.ghost) return;
      if (!e.regen) { e.regen = true; Sfx.regen(); }
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
      e.hpShowT = Math.max(e.hpShowT, 0.6);
      if (Math.random() < dt * 10) fxBurst(g, e.x + rand(-e.w / 2, e.w / 2), e.y - rand(10, e.h), { n: 1, colors: ['#7ad07a', '#c8ffb0', '#3a9a3a'], angle: -Math.PI / 2, spread: 0.4, speed: [20, 60], life: [0.4, 0.8], size: [1, 2.2], grav: -40, add: true, ground: false });
    },
    onHit(e) { e.calmT = 0; e.regen = false; },
  },

  /* ---------------- Schwarze Stollen ---------------- */
  // Schwarzgoblin – Ausweichen: springt einem Hieb davon (Tritte treffen immer)
  goblin: {
    // erwacht: weicht öfter aus und kontert nach der Landung
    evade(e, g, kind) {
      const sharp = awake();
      if (kind !== 'slash' || e.wardT > 0 || e.traitT > 0 || (e.state !== 'move' && e.state !== 'recover') || Math.random() >= (sharp ? SHARP.evade : 0.35)) return false;
      e.traitT = sharp ? SHARP.evadeCd : 3;
      e.counterT = sharp ? 0.45 : 0;
      const away = e.x >= g.player.x ? 1 : -1;
      e.kbVx = away * 420; e.vy = -360;
      e.state = 'move'; e.cooldown = Math.max(e.cooldown, 0.4);
      dust(g, e.x, 6);
      fxText(g, e.x, e.y - e.h - 16, tr('fx.evaded'), '#c8e8b8', 13, 0.7);
      Sfx.evade();
      return true;
    },
    update(e, g, dt) {
      if (!(e.counterT > 0)) return;
      e.counterT -= dt;
      if (e.counterT > 0) return;
      if (e.state === 'move' && e.y >= GROUND_Y && !g.player.dead) { e.hasToken = true; e.startWindup(g, { windup: SHARP.counter }); }
    },
  },

  // Ork-Schildwache – Schildstoß: stürmt mit dem Schild voran, geblockt kostet das viel Ausdauer
  orcguard: {
    think(e, g, p, dist) {
      if (dist < 130 || dist > 320 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(4, 6);
      e.startWindup(g, { special: 'bash', windup: WARN.bash });
      return true;
    },
    beginAttack(e) {
      if (e.special !== 'bash') return false;
      e.t = 0.42;
      e.vx = e.facing * 480;
      Sfx.bash();
      return true;
    },
    attackTick(e, g, p) {
      if (e.special !== 'bash') return false;
      if (Math.random() < 0.5) dust(g, e.x - e.facing * 10);
      if (e.attackHit || p.dead) return true;
      // Schild auf Brusthöhe: wer rechtzeitig springt, kommt darüber hinweg
      const r = e.w / 2 + 16 * e.scale;   // Schild vor dem Körper (Hauptmann: × scale)
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: e.y - e.h * 0.7, w: r, h: e.h * 0.7 };
      if (aabb(box, p.hurtbox())) {
        e.attackHit = true;
        e.vx = 0;
        // erwacht: der Stoß schleudert weiter und lässt den Barbaren kurz taumeln, auch durch den Block
        const sharp = awake();
        e.lastRes = damagePlayer(g, e.dmg, e.x, { attacker: e, stamina: sharp ? SHARP.bashStamina : 50, push: sharp ? SHARP.bashPush : 460, daze: sharp ? SHARP.bashDaze : 0 });
        addShake(g, 6);
        Sfx.kickHit();
      }
      return true;
    },
  },

  // Goblin-Speerwerfer – Bombe: jeder dritte Wurf ist eine Bombe im Bogen
  thrower: {
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      makeLob(g, a, 'bomb', 'bomb');
      a.dmg = Math.round(e.dmg * 1.4);
      if (!awake()) return;
      // erwacht: eine zweite Bombe, etwas weiter geworfen
      const b = { ...a, tx: clamp(a.tx + e.facing * SHARP.bomb2, Arena.l + 30, Arena.r - 30) };
      b.vx = (b.tx - b.x) / LOB.t;
      g.arrows.push(b);
    },
  },

  // Ork-Kriegsherr – Kriegsschrei: macht alle Gegner ringsum schneller; ein Tritt unterbricht ihn
  warlord: {
    think(e, g, p, dist) {
      if (e.traitT > 0 || e.cooldown > 0 || dist > 520 || !e.onScreen(g)) return false;
      if (!g.enemies.some((o) => o !== e && !o.dead && Math.abs(o.x - e.x) < 400)) return false;
      e.state = 'roar'; e.t = WARN.roar * (awake() ? SHARP.roar : 1); e.vx = 0;
      e.traitT = rand(9, 12);
      Sfx.enemyWindup(false);
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      e.t -= dt;
      if (Math.random() < dt * 12) fxBurst(g, e.x + e.facing * 20, e.y - e.h * 0.8, { n: 1, colors: ['#ff4a3a', '#ff8a5a'], angle: -Math.PI / 2, spread: 2.4, speed: [40, 110], life: [0.3, 0.6], size: [1, 2], grav: 0, add: true, ground: false });
      if (e.t > 0) return;
      const rage = awake() ? SHARP.rage : 5;
      for (const o of g.enemies) if (!o.dead && Math.abs(o.x - e.x) < 400) o.rageT = rage;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.warcry'), '#ff6a4a', 18, 1.2);
      addShake(g, 7);
      Sfx.roar();
      e.state = 'recover'; e.t = 0.5;
    },
  },

  /* ---------------- Höllengemäuer ---------------- */
  // Feuerimp – Feuertod: zerplatzt kurz nach dem Tod
  imp: {
    onDeath(e, g) {
      const sharp = awake();   // erwacht: größere Explosion, entzündet Aschehäufchen
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: HAZARD.blast.fuse, r: sharp ? SHARP.blastR : HAZARD.blast.r, dmg: Math.round(e.dmg * 1.2), src: e.type, ignite: sharp });
      Sfx.fuse();
    },
  },

  // Höllenritter – Brennender Schild: wer mit der Klinge auf den Schild schlägt, fängt Feuer
  hellknight: {
    burnShield: true,        // Fluchmal (Vesh'kar): die Glut frisst das Mal statt den Stab zu entzünden (js/combat.js)
    update(e, g, dt) {
      if (e.shieldUp(g.player) && Math.random() < dt * 8) {
        fxBurst(g, e.x + e.facing * e.w * 0.45, e.y - e.h * rand(0.3, 0.8), { n: 1, colors: ['#ffb35a', '#ff7a2a', '#ff3c14'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 60], life: [0.3, 0.6], size: [1, 2], grav: -40, add: true, ground: false });
      }
    },
    onShield(e, g, kind) {
      // Holz statt Klinge: der Knochenstab des Hexers fängt kein Feuer
      if (kind === 'slash' && !g.player.perk('curse')) afflict(g, 'fire', awake() ? SHARP.burn : 2, 3, e.type);
    },
  },

  // Flammenbeschwörer – Feuersäule: jeder zweite Zauber lässt unter dem Barbaren Flammen aufsteigen
  pyromancer: {
    beginAttack(e, g, p) {
      if (e.attackN % 2) return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'pillar', x: p.x, t: 0, dmg: Math.round(e.dmg * 1.1), src: e.type });
      // erwacht: eine zweite Säule daneben, auf der Seite, zu der der Barbar läuft
      if (awake()) {
        const side = p.vx ? Math.sign(p.vx) : (Math.random() < 0.5 ? -1 : 1);
        g.hazards.push({ kind: 'pillar', x: clamp(p.x + side * SHARP.pillar2, Arena.l + 30, Arena.r - 30), t: 0, dmg: Math.round(e.dmg * 1.1), src: e.type });
      }
      Sfx.shoot('fire');
      return true;
    },
  },

  // Gehörnter Schlächter – Ansturm: stürmt aus der Ferne quer durch die Arena (unblockbar)
  demon: {
    think(e, g, p, dist) {
      if (dist < 250 || dist > 900 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(6, 8);
      e.recharged = false;
      e.startWindup(g, { special: 'charge', windup: WARN.charge, unblockable: true });
      return true;
    },
    update(e, g, dt) {
      if (e.state === 'windup' && e.special === 'charge' && Math.random() < dt * 24) dust(g, e.x - e.facing * 20);
    },
    beginAttack(e, g, p) {
      if (e.special !== 'charge') return false;
      e.state = 'charge'; e.t = 1.4;
      e.chargeDir = e.facing;
      e.vx = e.facing * 520;
      addShake(g, 5);
      Sfx.charge();
      return true;
    },
    state(e, g, dt, p) {
      e.t -= dt;
      e.vx = e.chargeDir * 520;
      e.facing = e.chargeDir;
      if (Math.random() < dt * 30) dust(g, e.x - e.facing * 24, 2);
      if (!e.attackHit && !p.dead) {
        const box = { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
        if (aabb(box, p.hurtbox())) {
          const res = damagePlayer(g, Math.round(e.dmg * 1.2), e.x - e.chargeDir * 40, { unblockable: true, attacker: e });
          if (res !== 'ignored') e.attackHit = true;
        }
      }
      // Ende: Zeit um, Arenarand erreicht oder weit am Barbaren vorbei
      const past = (p.x - e.x) * e.chargeDir < -160;
      if (e.t <= 0 || e.x <= Arena.l + 26 || e.x >= Arena.r - 26 || past) {
        if (e.x <= Arena.l + 26 || e.x >= Arena.r - 26) { addShake(g, 8); Sfx.kickHit(); }
        e.vx = 0;
        // erwacht: dreht um und stürmt ein zweites Mal
        if (awake() && !e.recharged && !p.dead) {
          e.recharged = true;
          e.attackHit = false;
          e.facing = p.x >= e.x ? 1 : -1;
          e.hasToken = true;
          e.startWindup(g, { special: 'charge', windup: WARN.charge * SHARP.recharge, unblockable: true });
          return;
        }
        e.state = 'recover'; e.t = 0.9;
        e.hasToken = false;
      }
    },
  },
  /* ---------------- Krähenfriedhof (Zerbrochene Reiche) ---------------- */
  // Grabhund – Rudelheulen: heult, dann setzen alle Grabhunde ringsum zugleich zum Satz an – ein Treffer bricht das Heulen
  gravehound: {
    think(e, g, p, dist) {
      if (dist < 150 || dist > 520 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || e.y < GROUND_Y) return false;   // heulen darf er auch im Bannkreis
      const sharp = awake();
      e.state = 'howl'; e.t = sharp ? HOWL.sharpT : HOWL.t; e.vx = 0;
      e.howlR = sharp ? HOWL.sharpReach : HOWL.reach;
      for (const o of g.enemies) if (!o.dead && soulOf(o.type) === 'gravehound' && Math.abs(o.x - e.x) < e.howlR) o.traitT = rand(HOWL.cd[0], HOWL.cd[1]);
      fxText(g, e.x, e.y - e.h - 40, tr('fx.howl'), '#c8d8ff', 15, 0.9);
      Sfx.howl();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.vx = 0; e.facing = dir;
      e.t -= dt;
      if (e.t > 0) return;
      // das Rudel springt: jeder Grabhund im Umkreis, der frei ist, setzt zum Barbaren an
      for (const o of g.enemies) {
        // im Bannkreis (Vesh'kar) springt keiner – das Heulen verhallt dort
        if (o.dead || o.ghost || soulOf(o.type) !== 'gravehound' || Math.abs(o.x - e.x) > e.howlR || o.y < GROUND_Y - 1 || o.wardT > 0) continue;
        if (o !== e && !(o.state === 'move' || o.state === 'recover')) continue;
        o.facing = p.x >= o.x ? 1 : -1;
        o.hasToken = true;
        o.startWindup(g, { special: 'pack', windup: 0.12 });
      }
      if (e.state === 'howl') e.state = 'move';
    },
    beginAttack(e, g, p) {
      if (e.special !== 'pack') return false;
      const d = Math.abs(p.x - e.x);
      e.t = clamp(d / 600, 0.3, 0.75);
      e.vx = e.facing * clamp(d / e.t, HOWL.leap[0], HOWL.leap[1]);
      e.vy = e.wardT > 0 ? 0 : -320;
      dust(g, e.x, 3);
      return true;
    },
  },

  // Geisterritter – Körperlos: Hiebe gleiten durch Schild und Leib; nach seinem Angriff und nach einem Tritt ist er kurz körperlich
  phantom: {
    update(e, g, dt) {
      e.solidT = Math.max(0, (e.solidT || 0) - dt);
      e.incorporeal = !(e.solidT > 0) && e.state !== 'spawn' && !e.ashen;
    },
    beginAttack(e) { e.solidT = awake() ? PHASE.sharpSolid : PHASE.solid; e.incorporeal = false; return false; },
    intangible(e, g, kind) { return e.incorporeal && kind !== 'kick' && kind !== 'smash' && kind !== 'burst'; },
    onHit(e, g, kind) { if (kind === 'kick' || kind === 'smash') { e.solidT = awake() ? PHASE.sharpSolid : PHASE.solid; e.incorporeal = false; } },
  },

  // Banshee – Klageschrei: jeder dritte Angriff ist ein Schrei auf Kopfhöhe, der durch den Block geht und Wut raubt
  banshee: {
    projectile(e, g, a) {
      if (e.attackN % WAIL.every) return;
      const sharp = awake();
      a.kind = 'wail'; a.unblockable = true;
      a.drain = sharp ? WAIL.sharpRage : WAIL.rage; a.daze = sharp ? WAIL.daze : 0;
      a.vx *= WAIL.speed; a.vy = 0;
      a.dmg = Math.max(1, Math.round(e.dmg * 0.6));
    },
  },

  // Totengräber – Grube: jeder dritte Hieb reißt vor ihm ein offenes Grab auf (verschärft: links und rechts)
  gravedigger: {
    beginAttack(e, g) {
      if (e.attackN % PIT.every) return false;
      const xs = awake() ? [e.x - PIT.off, e.x + PIT.off] : [e.x + e.facing * PIT.off];
      for (const x of xs) {
        const cx = clamp(x, Arena.l + 40, Arena.r - 40);
        g.hazards.push({ kind: 'grave', x: cx, t: 0, life: PIT.life, src: e.type });
        fxBurst(g, cx, GROUND_Y, { n: 14, jx: 22, colors: ['#5a4a3a', '#3a2a20', '#7a6a50'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 220], life: [0.3, 0.6], size: [1.5, 3], grav: 700 });
      }
      Sfx.stomp();
      return false;      // der Hieb selbst trifft wie gewohnt
    },
  },

  /* ---------------- Pestdorf (Zerbrochene Reiche) ---------------- */
  // Pestratte – Pestbiss: jeder Treffer verursacht Fäulnis (verschärft: sie kommen paarweise, spawnEnemy in js/game.js)
  plaguerat: {
    attackEnd(e, g, res) { if (res === 'hit') blightPlayer(g, BLIGHT.t, e.type); },
  },

  // Pestbüttel – Barrikade: stellt alle 10 s eine Bohlenbarrikade neben sich, die Geschosse und den Barbaren aufhält (Gegner gehen durch); ein Tritt zerschlägt sie
  warden: {
    think(e, g, p, dist) {
      if (dist < 120 || dist > 640 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || e.wardT > 0) return false;
      if (g.hazards.some((h) => h.kind === 'barricade' && !h.dead && h.owner === e)) return false;
      e.state = 'plant'; e.t = 0.5; e.vx = 0;
      e.traitT = WALL.every;
      Sfx.bash();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.vx = 0; e.facing = dir;
      e.t -= dt;
      if (e.t > 0) return;
      const x = clamp(e.x + dir * WALL.off, Arena.l + 30, Arena.r - 30);
      if (Math.abs(p.x - x) > p.w / 2 + WALL.w) {
        g.hazards.push({ kind: 'barricade', x, t: 0, life: WALL.life, hp: awake() ? WALL.sharpHp : WALL.hp, hpMax: awake() ? WALL.sharpHp : WALL.hp, owner: e });
        // Belagerung im Pestdorf (und im Höllengemäuer, wo der Pestbüttel mitkämpft): eine zweite Barrikade auf der
        // anderen Seite – nicht, wenn er im Albtraum nur als fremde Seele in einem anderen Reich steht
        if (hasEvent(g, 'siege') && ['blight', 'hell'].includes(biomeFor(g.wave).id)) g.hazards.push({ kind: 'barricade', x: clamp(e.x - dir * WALL.off, Arena.l + 30, Arena.r - 30), t: 0, life: WALL.life, hp: awake() ? WALL.sharpHp : WALL.hp, hpMax: awake() ? WALL.sharpHp : WALL.hp, owner: e });
        dust(g, x, 6);
        addShake(g, 3);
        Sfx.kickHit();
      }
      e.state = 'recover'; e.t = 0.4;
    },
  },

  // Pestdoktor – Miasma: jede dritte Phiole setzt eine Wolke frei, die dem Barbaren langsam folgt
  plaguedoc: {
    projectile(e, g, a) {
      if (e.attackN % MIASMA.every) return;
      makeLob(g, a, 'lobVial', 'miasma');
      a.big = awake();
    },
  },

  // Seuchenkoloss – Blähbauch: bei halbem Leben bläht er sich auf; ein Tritt lässt ihn davonrollen, sonst platzt er bei dir
  colossus: {
    update(e, g, dt) {
      if (e.inBloat) { if (e.state !== 'roll') e.bloatT -= dt; return; }
      if (e.dead || e.ghost || e.hp > e.maxHp * BLOAT.at || e.state === 'spawn') return;
      e.inBloat = true; e.bloated = true;
      e.bloatT = awake() ? BLOAT.sharpT : BLOAT.t;
      e.state = 'bloat'; e.special = null; e.hasToken = false;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.bloat'), '#c8e05a', 16, 1.1);
      Sfx.regen();
    },
    state(e, g, dt, p, dist, dir) {
      if (e.state === 'bloat') {            // schwillt an und schleppt sich heran
        e.facing = dir;
        e.vx = dist > 40 ? dir * e.pace * 0.8 : 0;
        if (Math.random() < dt * 16) fxBurst(g, e.x + rand(-e.w / 2, e.w / 2), e.y - rand(20, e.h), { n: 1, colors: ['#9ab04a', '#c8e05a'], spread: Math.PI * 2, speed: [10, 40], life: [0.4, 0.7], size: [1, 2.4], grav: -20, ground: false });
        if (e.bloatT <= 0 || dist < 34) bloatBurst(g, e);
      } else if (e.state === 'roll') {      // getreten: rollt davon und platzt bei den Gegnern
        e.t -= dt;
        e.vx = e.rollDir * BLOAT.roll;
        if (Math.random() < dt * 30) dust(g, e.x - e.rollDir * 20, 2);
        const hit = g.enemies.some((o) => o !== e && !o.dead && !o.ghost && Math.abs(o.x - e.x) < (o.w + e.w) / 2);
        if (e.t <= 0 || hit || e.x <= Arena.l + 30 || e.x >= Arena.r - 30) bloatBurst(g, e);
      }
    },
    // aufgebläht halten ihn Hiebe nicht auf; ein Tritt lässt ihn davonrollen
    onHit(e, g, kind) {
      if (!e.inBloat || e.burst || e.dead || e.state === 'roll') return;
      if (kind !== 'kick') { e.state = 'bloat'; return; }
      e.state = 'roll'; e.t = BLOAT.rollT; e.shrugged = false;
      e.rollDir = e.x >= g.player.x ? 1 : -1;
      fxText(g, e.x, e.y - e.h - 30, tr('fx.rolled'), '#ffb35a', 15, 0.9);
    },
    onDeath(e, g) { if (e.bloated && !e.burst) bloatBurst(g, e); },
    // aufgebläht oder rollend wirft ihn nichts um – sonst liefe er mit abgelaufener Lunte weiter, ohne zu platzen
    holdState(e) { return e.inBloat && !e.burst && (e.state === 'bloat' || e.state === 'roll'); },
  },

  /* ---------------- Wrackküste (Zerbrochene Reiche, v0.7.5) ---------------- */
  // Schlickkrabbe – Einigeln: nach jedem Treffer kurz im Panzer (Hiebe prallen ab); ein Tritt dreht sie auf den Rücken
  reefclaw: {
    deflect(e, g, kind) { return e.state === 'shell' && (kind === 'slash' || kind === 'whirl') ? 'fx.shellClang' : null; },
    taken(e, g) { return e.flipUntil > g.runTime ? SHELL.flipMul : 1; },
    onHit(e, g, kind) {
      if (e.dead) return;
      if (kind === 'kick' || kind === 'smash') {
        if (e.flipUntil > g.runTime) { if (kind === 'kick') { e.state = 'flipped'; e.t = e.flipUntil - g.runTime; } return; }
        e.flipUntil = g.runTime + SHELL.flip;
        if (kind === 'kick') { e.state = 'flipped'; e.t = SHELL.flip; e.vx = 0; e.hasToken = false; }
        fxText(g, e.x, e.y - e.h - 30, tr('fx.flipped'), '#ffb35a', 15, 1.0);
        Sfx.kickHit();
        return;
      }
      if (e.flipUntil > g.runTime) { e.state = 'flipped'; e.t = e.flipUntil - g.runTime; return; }   // auf dem Rücken bleibt sie liegen
      if (kind !== 'slash' && kind !== 'whirl' && kind !== 'hex') return;
      if (e.wardT > 0) return;       // im Bannkreis kein Einigeln
      e.state = 'shell'; e.t = awake() ? SHELL.sharpT : SHELL.t; e.vx = 0; e.hasToken = false; e.special = null;
    },
    state(e, g, dt, p, dist, dir) {
      e.vx = 0;
      e.t -= dt;
      if (e.t > 0) return;
      if (e.state === 'flipped') { e.state = 'recover'; e.t = 0.35; dust(g, e.x, 4); return; }
      e.state = 'move';
      // verschärft: aus dem Panzer heraus ein schneller Scherenkonter
      if (awake() && !p.dead && dist < e.reach + 60) { e.facing = dir; e.hasToken = true; e.startWindup(g, { windup: SHELL.counter }); }
    },
  },

  // Wrackplünderer – Lukendeckelwurf: wirft den Schild flach über den Boden, er kehrt zurück; bis dahin ist er ungedeckt
  wrecker: {
    think(e, g, p, dist) {
      if (dist < 150 || dist > 560 || e.hatchOut || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || e.y < GROUND_Y || !g.takeToken(e)) return false;
      e.traitT = rand(HATCH.cd[0], HATCH.cd[1]);
      e.startWindup(g, { special: 'hatch', windup: HATCH.windup });
      return true;
    },
    beginAttack(e, g) {
      if (e.special !== 'hatch') return false;
      e.attackHit = true;
      e.hatchOut = true;
      g.hazards.push({ kind: 'hatch', x: e.x + e.facing * 24 * e.scale, dir: e.facing, t: 0, phase: 'out', owner: e, bounce: awake(),
        dmg: Math.round(e.dmg * 0.9), src: e.type, spin: 0 });
      Sfx.throwHatch();
      return true;
    },
    onDeath(e) { e.hatchOut = false; },
  },

  // Harpunier – Leinenharpune: jede zweite Harpune hängt an einer Leine und reißt den Barbaren heran
  harpooner: {
    projectile(e, g, a) {
      if (!awake() && e.attackN % LINE.every) return;
      a.line = true; a.owner = e;
    },
    update(e, g, dt) {
      if (!(e.stabT > 0)) return;
      e.stabT -= dt;
      if (e.stabT > 0 || e.dead || g.player.dead || (e.state !== 'move' && e.state !== 'recover')) return;
      if (Math.abs(g.player.x - e.x) > (e.w + g.player.w) / 2 + LINE.gap + 40) return;
      e.facing = g.player.x >= e.x ? 1 : -1;
      e.hasToken = true;
      e.startWindup(g, { special: 'stab', windup: LINE.stab });
    },
    beginAttack(e) { if (e.special !== 'stab') return false; e.t = 0.14; return true; },
    attackTick(e, g, p) {
      if (e.special !== 'stab') return false;
      if (e.attackHit || p.dead) return true;
      const r = 70;
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: e.y - e.h * 0.8, w: r, h: e.h * 0.5 };
      if (aabb(box, p.hurtbox())) { e.attackHit = true; e.lastRes = damagePlayer(g, e.dmg, e.x, { attacker: e }); }
      return true;
    },
  },

  // Seepockenhüne – Würgegriff: rot angekündigter Griff, der hält und schüttelt; Tritt-Hämmern befreit schneller
  barnacle: {
    noBlockBreak: true,
    windup(e) { return (e.attackN + 1) % GRIP.every ? null : { special: 'grab', windup: GRIP.windup, unblockable: true }; },
    beginAttack(e) { if (e.special !== 'grab') return false; e.t = 0.22; e.vx = e.facing * 90; return true; },
    attackTick(e, g, p) {
      if (e.special !== 'grab') return false;
      if (e.attackHit || p.dead) return true;
      const r = e.reach;   // Griff: so weit wie der Hieb (Hauptmann: bis zur Waffenspitze)
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: e.y - e.h, w: r, h: e.h };
      if (aabb(box, p.hurtbox())) {
        e.attackHit = true;
        e.lastRes = damagePlayer(g, Math.round(e.dmg * 0.5), e.x, { unblockable: true, attacker: e });
        if (e.lastRes === 'hit' && !e.dead) gripPlayer(g, e);
      }
      return true;
    },
    state(e, g, dt, p, dist, dir) {    // 'grip': hält den Barbaren (updateGrip in Player.update löst ihn)
      e.vx = 0; e.facing = dir;
      if (!p.grip || p.grip.by !== e) { e.state = 'recover'; e.t = 0.6; e.hasToken = false; }
    },
  },

  /* ---------------- Feld der Gefallenen (Zerbrochene Reiche, v0.7.5) ---------------- */
  // Gefallener Berserker – Letzter Ansturm: mancher fällt beim Todesstoß nicht sofort – er bäumt sich rot auf und stürmt
  // dann einmal geradeaus (ohne nachzuführen): durchrollen, überspringen oder blocken. Verschärft kehrt er einmal um.
  berserker: {
    undying(e, g) {
      if (e.lastStood || e.ghost || e.duelist) return false;
      const sharp = awake();
      if (Math.random() >= (sharp ? STAND.sharpChance : STAND.chance)) return false;   // die übrigen fallen sofort
      e.lastStood = true;
      e.hp = 1; e.hpShowT = 2.5;
      e.state = 'laststand'; e.t = STAND.t; e.vx = 0;
      e.standWarn = sharp ? STAND.sharpWarn : STAND.warn; e.standDir = 0; e.standTurns = sharp ? STAND.sharpTurns : 0;
      e.stunned = false; e.special = null; e.hasToken = true; e.attackHit = false; e.bleed = null;
      e.standK = sharp ? STAND.sharpSpeed : STAND.speed;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.lastStand'), '#ff4a3a', 16, 1.1);
      Sfx.roar();
      return true;
    },
    deflect(e) { return e.state === 'laststand' ? 'fx.undying' : null; },
    // Erdspalter, Erdbeben und Glocke prallen ab wie Hiebe – sie beenden den Ansturm nicht
    holdState(e) { return e.state === 'laststand'; },
    update(e, g) { if (e.lastStood && e.state !== 'laststand' && !e.dead) { e.hp = 0; killEnemy(g, e); } },
    state(e, g, dt, p, dist, dir) {
      if (Math.random() < dt * 24) fxBurst(g, e.x, e.y - e.h * 0.6, { n: 1, jx: e.w / 3, jy: e.h / 3, colors: ['#ff3a2a', '#ff8a5a', '#8a0a0a'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 70], life: [0.3, 0.6], size: [1, 2.4], grav: -40, add: true, ground: false });
      // Aufbäumen: er steht und legt am Ende die Richtung fest – danach führt er nicht mehr nach
      if (e.standWarn > 0) {
        e.vx = 0; e.facing = dir;
        e.standWarn -= dt;
        if (e.standWarn <= 0) e.standDir = dir;
        return;
      }
      const sd = e.standDir || (e.standDir = dir);
      e.t -= dt;
      e.facing = sd;
      e.vx = sd * e.speed * e.standK;
      if (!e.attackHit && !p.dead && Math.abs(p.x - e.x) < (e.w + p.w) / 2 + 6 && p.y > e.y - e.h) {
        const res = damagePlayer(g, Math.round(e.dmg * STAND.dmg), e.x, { attacker: { dead: false, stagger() {} }, src: e.type });
        if (res !== 'ignored') { e.attackHit = true; e.standTurns = 0; e.t = Math.min(e.t, 0.15); }
        else if (p.dodgeInvuln) e.attackHit = true;   // durchgerollt: dieser Lauf ist verbraucht
      }
      // am Rand der Arena läuft er sich tot
      if (sd < 0 ? e.x <= Arena.l + 22 : e.x >= Arena.r - 22) { e.standTurns = 0; e.t = Math.min(e.t, 0.15); }
      // verschärft: am Barbaren vorbei, bäumt er sich kurz auf und stürmt einmal zurück
      if (e.standTurns > 0 && !p.dead && (p.x - e.x) * sd < -60) {
        e.standTurns--;
        e.standWarn = STAND.turnWarn; e.attackHit = false; e.t = STAND.t * STAND.turnT; e.vx = 0;
        return;
      }
      if (e.t > 0) return;
      e.hp = 0;
      e.state = 'recover';
      fxText(g, e.x, e.y - e.h - 30, tr('fx.falls'), '#c8a8a0', 13, 0.9);
      killEnemy(g, e);
    },
  },

  // Geisterlegionär – Schildwall: steht ein zweiter dicht neben ihm, verschränken sie die Schilde – Tritte brechen sie nicht
  legionnaire: {
    update(e, g, dt) {
      e.wallSplit = Math.max(0, (e.wallSplit || 0) - dt);
      if (g.wallT !== g.runTime || g.player.dead) { g.wallT = g.runTime; shieldWalls(g); }   // einmal je Schritt für alle
    },
    // jeder Erdspalter stößt den Wall auseinander
    onHit(e, g, kind) {
      if (kind !== 'smash' && kind !== 'burst') return;
      if (e.walled && !e.walled.dead) e.walled.wallSplit = SHIELDWALL.split;
      e.wallSplit = SHIELDWALL.split; e.walled = null;
    },
  },

  // Belagerungsschütze – Pfeilregen: jede dritte Salve geht steil in den Himmel und fällt in ein Warnband um den Barbaren
  siegearcher: {
    projectile(e, g, a) {
      const siege = hasEvent(g, 'siege');
      if (e.attackN % (siege ? 2 : VOLLEY.every)) return;
      a.dead = true;   // der Pfeil geht in den Himmel
      const p = g.player;
      g.hazards.push({ kind: 'volley', x: clamp(p.x + p.vx * 0.35, Arena.l + 40, Arena.r - 40), t: 0, warn: VOLLEY.warn,
        w: awake() ? VOLLEY.sharpW : VOLLEY.w, dmg: Math.round(e.dmg * 1.1), src: e.type });
      fxBurst(g, e.x + e.facing * 10, e.y - e.h * 0.8, { n: 8, jx: 4, colors: ['#d8c8a8', '#8a7a60'], angle: -Math.PI / 2 + e.facing * 0.25, spread: 0.15, speed: [600, 760], life: [0.3, 0.45], size: [1, 1.6], grav: 0, ground: false });
    },
  },

  // Kriegstrommler – Trommelwirbel: jeder dritte Angriff ist ein rot angekündigter Wirbel. Schlag um Schlag bricht vor ihm
  // eine Bodenwelle auf und läuft in Blickrichtung davon (springen – hinter ihm ist man sicher); verschärft schlägt er
  // einmal mehr, und die Wellen laufen nach beiden Seiten. Danach ist er außer Atem.
  wardrummer: {
    windup(e) { return (e.attackN + 1) % DRUM.every ? null : { special: 'drum', windup: DRUM.warn, unblockable: true }; },
    beginAttack(e) {
      if (e.special !== 'drum') { e.drumN = 0; return false; }   // ein unterbrochener Wirbel macht den nächsten Hieb nicht atemlos
      e.attackHit = true;                      // der Wirbel selbst trifft nicht – nur seine Wellen
      e.drumN = awake() ? DRUM.sharpBeats : DRUM.beats;
      e.drumK = 0;
      e.drumDur = (e.drumN - 1) * DRUM.gap + DRUM.tail;
      e.t = e.drumDur;
      e.drumAt = e.t + 1;
      return true;
    },
    attackTick(e, g) {
      if (e.special !== 'drum') return false;
      // Schlag k fällt k × gap nach dem ersten (e.t läuft im Angriff herunter)
      while (e.drumK < e.drumN && e.drumDur - e.t >= e.drumK * DRUM.gap) {
        e.drumK++;
        e.drumAt = e.t;                        // für die Pose (js/render.js enemyFrame)
        for (const d of awake() ? [e.facing, -e.facing] : [e.facing]) {
          g.hazards.push({ kind: 'wave', x: e.x + d * DRUM.off * e.scale, dir: d, t: 0, dmg: Math.round(e.dmg * DRUM.dmg), src: e.type });
          fxBurst(g, e.x + d * DRUM.off, GROUND_Y, { n: 12, jx: 16, colors: ['#5a3a2a', '#8a6a4a', '#3a2a1a'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 220], life: [0.3, 0.6], size: [1.5, 3.5], grav: 700 });
        }
        g.rings.push({ x: e.x, t: 0, dur: 0.3, r: 70 });
        addShake(g, 5);
        Sfx.wardrum();
      }
      return true;
    },
    attackEnd(e) { if (e.drumN) { e.drumN = 0; e.t = DRUM.open; } },
  },

  /* ---------------- Frostpass (Zerbrochene Reiche, v0.7.7) ---------------- */
  // Gipfelharpyie – Sturzflug: kreist in Sprunghöhe, stößt schräg herab (Schatten zeigt den Einschlag), landet und ist kurz offen.
  // In der Luft trifft sie nur ein Hieb im Sprung (oder ein Wirbel), Tritt und Erdspalter nur am Boden; getroffen stürzt sie ab.
  harpy: {
    think(e, g, p, dist) {
      if (e.fly || e.wardT > 0 || e.traitT > 0 || p.dead || e.y < GROUND_Y) return false;   // im Bannkreis kein Aufstieg
      e.state = 'rise'; e.fly = true; e.vy = 0; e.vx = 0; e.hasToken = false; e.diveN = 0;
      Sfx.wings();
      return true;
    },
    update(e, g) {
      // Hinterhalt: aus dem Portal in der Luft geht sie gleich in den Kreisflug über
      if (e.airSpawn) {
        if (e.state === 'spawn') return;
        e.airSpawn = false;
        if (e.state === 'move' && e.fly) { e.state = 'soar'; e.t = rand(HARPY.cd[0], HARPY.cd[1]); e.hoverD = rand(HARPY.hover[0], HARPY.hover[1]); return; }
      }
      // aus der Luft geholt (Taumeln, Zwischenfall, Seelensog): sie stürzt ab
      if (e.fly && !HARPY_AIR[e.state]) { e.fly = false; e.vy = Math.max(e.vy, 0); }
    },
    state(e, g, dt, p, dist, dir) {
      const sharp = awake(), top = GROUND_Y - HARPY.alt;
      if (e.state === 'rise') {
        e.vx = 0; e.vy = 0;
        e.y = Math.max(top, e.y - HARPY.rise * dt);
        if (e.y > top) return;
        if (e.diveN > 0) { harpyDive(e, g, p, HARPY.sharpWarn * 0.8); return; }   // verschärft: gleich der zweite Sturz
        e.state = 'soar'; e.t = rand(HARPY.cd[0], HARPY.cd[1]); e.hoverD = rand(HARPY.hover[0], HARPY.hover[1]);
        return;
      }
      if (e.state === 'soar') {
        e.facing = dir; e.vy = 0;
        const side = e.x >= p.x ? 1 : -1, want = clamp(p.x + side * e.hoverD, Arena.l + 40, Arena.r - 40);
        e.vx = clamp((want - e.x) * 3, -e.pace, e.pace);
        e.y = top + Math.sin(e.animT * 4) * 8;
        e.t -= dt;
        if (e.t <= 0 && !p.dead && e.onScreen(g) && g.takeToken(e)) harpyDive(e, g, p, sharp ? HARPY.sharpWarn : HARPY.warn);
        return;
      }
      if (e.state === 'dive') {      // Ankündigung: sie hält inne und kreischt, der Schatten markiert den Einschlag
        e.vx = 0; e.vy = 0;
        e.facing = e.diveX >= e.x ? 1 : -1;
        e.t -= dt;
        if (e.t > 0) return;
        const dx = e.diveX - e.x, dy = GROUND_Y - e.y, d = Math.max(1, Math.hypot(dx, dy));
        e.state = 'swoop'; e.svx = dx / d * HARPY.dive; e.svy = dy / d * HARPY.dive;
        e.attackHit = false; e.attackN++;
        Sfx.dodge();
        return;
      }
      if (e.state === 'swoop') {     // Sturz: trifft beim Vorbeiflug (blockbar), landet am Ziel
        e.vx = e.svx; e.vy = 0;
        e.y = Math.min(GROUND_Y, e.y + e.svy * dt);
        if (!e.attackHit && !p.dead && aabb({ x: e.x - e.w / 2 - 6, y: e.y - e.h, w: e.w + 12, h: e.h + 8 }, p.hurtbox())) {
          e.attackHit = true;
          damagePlayer(g, e.dmg, e.x - Math.sign(e.svx) * 40, { attacker: e });
        }
        if (e.y < GROUND_Y) return;
        e.fly = false; e.y = GROUND_Y; e.vx = 0;
        dust(g, e.x, 6);
        if (sharp && !e.diveN && !p.dead) { e.diveN = 1; e.fly = true; e.state = 'rise'; return; }
        e.state = 'recover'; e.t = HARPY.open; e.hasToken = false; e.diveN = 0;
      }
    },
    // ein Tritt geht unter ihr hindurch, solange sie fliegt
    evade(e, g, kind) { return e.fly && kind === 'kick'; },
    onHit(e, g, kind) {
      if (!e.fly || e.dead) return;
      e.fly = false; e.vy = 0;
      if (e.state !== 'stagger') e.stagger(0.8); else e.t = Math.max(e.t, 0.8);
      fxText(g, e.x, e.y - e.h - 24, tr('fx.harpyDowned'), '#ffd34a', 14, 0.9);
    },
  },

  // Frostwächter – Festfrieren: rammt den Schild in den Boden; dann bricht kein Tritt seine Deckung, nur der Sprung in
  // den Rücken oder ein Erdspalter. Verschärft gibt der Schild Frost, wenn man dagegen schlägt.
  frostwarden: {
    rooted(e) { return e.state === 'rooted' ? 'fx.rootedShield' : null; },
    think(e, g, p, dist, dir) {
      if (e.traitT > 0 || dist > ROOT.reach || dist < 40 || e.y < GROUND_Y || !e.onScreen(g) || e.wardT > 0 || e.shieldBroken > 0 || p.dead) return false;
      e.state = 'rooted'; e.t = ROOT.t; e.vx = 0; e.facing = dir; e.hasToken = false;
      e.traitT = ROOT.t + rand(ROOT.cd[0], ROOT.cd[1]);
      fxText(g, e.x, e.y - e.h - 30, tr('fx.rooted'), '#c8ecff', 14, 0.9);
      fxBurst(g, e.x + e.facing * 16, GROUND_Y - 4, { n: 16, jx: 12, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], angle: -Math.PI / 2, spread: 1.2, speed: [40, 140], life: [0.3, 0.6], size: [1, 2.4], grav: 400 });
      Sfx.freeze();
      return true;
    },
    state(e, g, dt) {      // festgefroren: er dreht sich nicht und weicht nicht zurück
      e.vx = 0; e.kbVx = 0;
      e.t -= dt;
      if (Math.random() < dt * 8) fxBurst(g, e.x + e.facing * rand(8, 22), GROUND_Y - rand(0, 40), { n: 1, colors: ['#ffffff', '#c8ecff'], angle: -Math.PI / 2, spread: 0.6, speed: [10, 30], life: [0.3, 0.6], size: [1, 1.6], grav: -10, ground: false });
      if (e.t > 0 && !(e.shieldBroken > 0)) return;
      e.state = 'move'; e.cooldown = Math.max(e.cooldown, 0.4);
    },
    onShield(e, g, kind) { if (e.state === 'rooted' && awake() && kind === 'slash') frostPlayer(g, e.type); },
  },

  // Eisschamane – Raureif: Treffer geben Frost; jeder zweite Schuss vereist den Boden unter dem Barbaren
  rimeshaman: {
    projectile(e, g, a) {
      a.frost = true;
      if ((e.attackN - 1) % RIME.every) return;
      const p = g.player, x = clamp(p.x, Arena.l + 40, Arena.r - 40);
      const delay = clamp(Math.abs(x - a.x) / Math.max(1, Math.abs(a.vx)), 0.1, 1.5);
      g.hazards.push({ kind: 'rime', x, t: 0, delay, life: RIME.life, w: awake() ? RIME.sharpW : RIME.w });
    },
  },

  // Frostoger – Schneewalze: rollt einen wachsenden Schneeball, der Gegner mitreißt und an Wand oder Objekt zerschellt
  frostogre: {
    windup(e) { return (e.attackN + 1) % SNOWBALL.every ? null : { special: 'snowball', windup: SNOWBALL.windup, unblockable: true }; },
    beginAttack(e, g) {
      if (e.special !== 'snowball') return false;
      e.attackHit = true;
      rollSnowball(g, e, 0);
      if (awake()) rollSnowball(g, e, SNOWBALL.gap);
      addShake(g, 3);
      return true;
    },
  },

  // Eiswicht (Gefolge des Frostjarls): zerspringt und gibt dem Barbaren viel Wut
  icewight: {
    onDeath(e, g) {
      if (!e.wightRage) return;
      g.player.gainEnergy(e.wightRage);
      fxText(g, e.x, e.y - e.h - 50, tr('fx.wightRage'), '#ffd34a', 13, 0.9);
    },
  },

  /* ---------------- Drachenhort (Zerbrochene Reiche, v0.7.8) ---------------- */
  // Drakling – Hortdieb: trifft sein Satz, stiehlt er Gold und flieht zum Rand (nie durch ein Portal); erschlagen gibt er
  // das Doppelte zurück. Im Goldrausch stiehlt er auch liegende Münzen; er trägt sein Diebesgut bei sich.
  drakeling: {
    attackEnd(e, g, res) { if (res === 'hit') hoardSteal(g, e); },
    state(e, g, dt) {      // 'flee': zum Rand, dort kämpft er weiter
      e.t -= dt;
      const edge = e.fleeDir > 0 ? Arena.r - 40 : Arena.l + 40;
      e.facing = e.fleeDir;
      e.vx = Math.abs(edge - e.x) > 12 ? e.fleeDir * e.speed * (awake() ? HOARD.sharpFleeSpeed : HOARD.fleeSpeed) : 0;
      if (e.loot && Math.random() < dt * 10) fxBurst(g, e.x, e.y - e.h * 0.5, { n: 1, colors: ['#ffd34a', '#fff0a0'], angle: -Math.PI / 2, spread: 2, speed: [20, 60], life: [0.2, 0.4], size: [1, 2], grav: 300 });
      if (e.t <= 0 || !e.vx) { e.state = 'move'; e.cooldown = 0.4; }
    },
    update(e, g) {
      if (!hasEvent(g, 'goldrush') || e.ghost || e.dead || !g.coins.length) return;
      for (const c of g.coins) {
        if (c.dead || c.pull || !c.ground || Math.abs(c.x - e.x) > e.w / 2 + 6) continue;
        c.dead = true;
        e.loot = (e.loot || 0) + c.v;
        Sfx.goldSteal();
      }
    },
    onDeath(e, g) {
      if (!(e.loot > 0)) return;
      spillGold(g, e.x, e.y - e.h * 0.5, e.loot * 2);
      fxText(g, e.x, e.y - e.h - 58, tr('fx.goldBack'), '#ffd34a', 15, 1.2);
    },
  },

  // Schuppenritter – Drachenruf: unter halbem Leben ruft er einmal den Atem von der Höhlendecke – ein Feuerband über seiner
  // Seite der Arena, das dich und Gegner trifft (verschärft: zwei Bänder, ein zweiter Ruf bei 25 %)
  scaleguard: {
    update(e, g) {
      if (e.dead || e.ghost || e.duelist || g.stage !== 'wave' || g.player.dead) return;
      const at = awake() ? DRAGONCALL.sharpAt : DRAGONCALL.at;
      e.callN = e.callN || 0;
      if (e.callN >= at.length || e.hp > e.maxHp * at[e.callN] || !MOB_STATES[e.state] || e.state === 'windup') return;
      e.callN++;
      e.state = 'dragoncall'; e.t = DRAGONCALL.call; e.vx = 0; e.hasToken = false; e.special = null;
      fxText(g, e.x, e.y - e.h - 30, tr('fx.dragonCall'), '#ff9a5a', 15, 1.0);
      Sfx.dragonCall();
    },
    state(e, g, dt, p, dist, dir) {
      e.vx = 0; e.facing = dir;
      e.t -= dt;
      if (e.t > 0) return;
      const W = DRAGONCALL.w, n = awake() ? DRAGONCALL.sharpN : DRAGONCALL.n;
      for (let i = 0; i < n; i++) {
        const x = clamp(e.x + dir * W * (i + 0.15), Arena.l + W / 2, Arena.r - W / 2);
        g.hazards.push({ kind: 'wyrmband', x, w: W, t: 0, delay: i * 0.3, warn: DRAGONCALL.warn, burn: DRAGONCALL.burn, dmg: Math.round(e.dmg * 1.2), src: e.type, owner: e, foes: true, hit: new Set() });
      }
      e.state = 'recover'; e.t = 0.5;
    },
  },

  // Wyrmpriesterin – Schuppensegen: segnet alle 6 s einen Verbündeten (verschärft zwei) – dessen nächste drei Treffer werden
  // halbiert (goldener Schimmer). Ein Tritt bricht den Segen sofort (hitEnemy in js/combat.js).
  wyrmspeaker: {
    update(e, g, dt) {
      if (e.dead || e.ghost || g.stage !== 'wave') return;
      e.blessT = (e.blessT === undefined ? rand(2, 4) : e.blessT) - dt;
      if (e.blessT > 0 || !e.onScreen(g)) return;
      e.blessT = SCALEWARD.every;
      const cand = g.enemies.filter((o) => o !== e && !o.dead && !o.ghost && !o.duelist && !o.bounty && !(o.scaleWard > 0) && Math.abs(o.x - e.x) < SCALEWARD.reach)
        .sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x)).slice(0, awake() ? 2 : 1);
      for (const o of cand) {
        o.scaleWard = SCALEWARD.n;
        fxText(g, o.x, o.y - o.h - 30, tr('fx.scaleWard'), '#ffd34a', 13, 0.9);
        const steps = 10;
        for (let i = 1; i < steps; i++) {
          const q = i / steps;
          fxBurst(g, lerp(e.x, o.x, q), lerp(e.y - e.h * 0.7, o.y - o.h * 0.6, q) - Math.sin(q * Math.PI) * 40, { n: 1, colors: ['#ffd34a', '#fff0a0'], spread: Math.PI * 2, speed: [5, 20], life: [0.3, 0.5], size: [1, 2], grav: 0, add: true, ground: false });
        }
      }
      if (cand.length) Sfx.scaleBless();
    },
  },

  // Hortgolem – Goldhaut: jeder Treffer lässt Münzen abplatzen; läuft er über liegende Münzen, heilt er sich daran
  // (verschärft mehr und er zieht sie an). Fluchbruch stoppt die Heilung 3 s, Blutung, solange sie tickt.
  hoardgolem: {
    onHit(e, g, kind) {
      if (kind === 'hex') e.mendStopT = GOLDHIDE.hexStop;
      if (e.dead || kind === 'burn' || kind === 'bolt' || (e.coinCd || 0) > 0) return;
      e.coinCd = GOLDHIDE.cd;
      spillGold(g, e.x, e.y - e.h * 0.6, 1 + (Math.random() < 0.5 ? 1 : 0));
    },
    update(e, g, dt) {
      e.coinCd = Math.max(0, (e.coinCd || 0) - dt);
      e.mendStopT = Math.max(0, (e.mendStopT || 0) - dt);
      if (e.ghost || e.dead || !g.coins.length) return;
      const sharp = awake();
      let healed = 0;
      for (const c of g.coins) {
        if (c.dead || c.pull || !c.ground) continue;
        const d = Math.abs(c.x - e.x);
        if (sharp && d < e.w / 2 + GOLDHIDE.pull) c.x += Math.sign(e.x - c.x) * Math.min(d, 90 * dt);
        if (d > e.w / 2 || e.hp >= e.maxHp) continue;   // satt (volles Leben): die Münze bleibt liegen
        c.dead = true;
        fxBurst(g, c.x, GROUND_Y - 6, { n: 4, colors: ['#ffd34a', '#fff0a0'], angle: -Math.PI / 2, spread: 1, speed: [30, 80], life: [0.2, 0.35], size: [1, 2], grav: 300 });
        if (e.mendStopT > 0 || e.bleed || e.hp >= e.maxHp) continue;
        const n = Math.max(1, Math.round(e.maxHp * (sharp ? GOLDHIDE.sharpHeal : GOLDHIDE.heal)));
        e.hp = Math.min(e.maxHp, e.hp + n); e.hpShowT = 2.5;
        healed += n;
      }
      if (healed) {
        fxText(g, e.x, e.y - e.h - 24, '+' + fmtInt(healed), '#ffd34a', 14, 0.8);
        if (!(e.mendFxT > g.time)) { e.mendFxT = g.time + 2; fxText(g, e.x, e.y - e.h - 44, tr('fx.goldMend'), '#ffd34a', 13, 0.9); }
        Sfx.coinMunch();
      }
    },
  },

  /* ---------------- Sternenturm (Zerbrochene Reiche, v0.7.8) ---------------- */
  // Leerenpirscher – Blinzeln: vor jedem zweiten Satz teleportiert er sich hinter den Barbaren (violettes Flackern am Zielort),
  // verschärft mit einer Finte davor. Im Bannkreis blinzelt er nicht.
  voidstalker: {
    think(e, g, p, dist) {
      if (e.wardT > 0 || e.traitT > 0 || e.cooldown > 0 || p.dead || !e.onScreen(g) || e.y < GROUND_Y) return false;
      if (e.attackN % BLINK.every !== 1 || dist < BLINK.reach[0] || dist > BLINK.reach[1] || !g.takeToken(e)) return false;
      blinkStart(g, e, p);
      return true;
    },
    state(e, g, dt, p) {   // 'blink'
      e.vx = 0; e.spawnAlpha = 0;
      e.t -= dt;
      if (e.blinkFeint && e.t <= BLINK.warn) {     // die Finte: er taucht doch auf der anderen Seite auf
        e.blinkFeint = false;
        e.blinkX = blinkSpot(p, -p.facing);
        Sfx.blink();
      }
      if (e.t > 0) return;
      e.x = e.blinkX; e.facing = p.x >= e.x ? 1 : -1; e.spawnAlpha = 1; e.traitT = 1;
      fxBurst(g, e.x, e.y - e.h * 0.5, { n: 18, jx: e.w / 3, jy: e.h / 3, colors: ['#c08aff', '#7a4ad8', '#ffffff'], spread: Math.PI * 2, speed: [40, 160], life: [0.2, 0.4], size: [1, 2.4], grav: 0, add: true, ground: false });
      fxText(g, e.x, e.y - e.h - 24, tr('fx.blink'), '#d8b0ff', 13, 0.7);
      e.hasToken = true;
      e.startWindup(g);
    },
  },

  // Runenwächter – Aufladen: jeder Hieb auf seinen Schild lädt eine Rune; nach drei (verschärft zwei) entlädt er eine Druckwelle.
  // Ein Tritt bricht die Deckung und entlädt ihn harmlos. Der Doppelschnitt lädt nur eine Rune (je Angriff einmal).
  runesentinel: {
    onShield(e, g, kind) {
      if (kind === 'kick') {
        if (e.runes > 0) { e.runes = 0; fxText(g, e.x, e.y - e.h - 44, tr('fx.runeDefused'), '#c8d8ff', 13, 0.8); Sfx.runeDefuse(); }
        return;
      }
      const max = awake() ? RUNECHARGE.sharpMax : RUNECHARGE.max;
      e.runes = (e.runes || 0) + 1; e.runeT = RUNECHARGE.fade; e.runePop = 0.25;
      fxText(g, e.x, e.y - e.h - 44, tr('fx.runeCharge', { n: fmtInt(e.runes), m: fmtInt(max) }), '#d8b0ff', 13, 0.7);
      Sfx.runeCharge(e.runes);
      if (e.runes >= max) runeBurst(g, e);
    },
    update(e, g, dt) {
      e.runePop = Math.max(0, (e.runePop || 0) - dt);
      if (e.runes > 0 && (e.runeT -= dt) <= 0) e.runes = 0;
    },
  },

  // Sternenseher – Schwerkraftkugel: jede dritte Kugel bleibt in der Luft stehen, zieht 2 s lang alles heran und implodiert
  starseer: {
    projectile(e, g, a) {
      if (e.attackN % GRAVWELL.every) return;
      a.dead = true;
      g.hazards.push({ kind: 'gravwell', x: a.x, y: GROUND_Y - 70, dir: e.facing, t: 0, r: awake() ? GRAVWELL.sharpR : GRAVWELL.r, dmg: Math.round(e.dmg * 1.3), src: e.type, owner: e });
    },
  },

  // Leerenkoloss – Zeitbann: jeder dritte Angriff stampft einen Kreis, in dem Barbar, Geschosse und andere Gegner halb so
  // schnell sind (er selbst nicht) – hinausrollen
  voidcolossus: {
    windup(e) {
      if ((e.attackN + 1) % TIMEBAN.every) return null;
      return { special: 'timeban', windup: TIMEBAN.windup, unblockable: false };
    },
    beginAttack(e, g) {
      if (e.special !== 'timeban') return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'timeban', x: e.x, t: 0, r: awake() ? TIMEBAN.sharpR : TIMEBAN.r, life: TIMEBAN.life, owner: e });
      g.rings.push({ x: e.x, t: 0, dur: 0.45, r: awake() ? TIMEBAN.sharpR : TIMEBAN.r, hex: true });
      fxText(g, e.x, e.y - e.h - 30, tr('fx.timeBan'), '#c8b0ff', 15, 1.0);
      addShake(g, 6);
      Sfx.timeBan();
      return true;
    },
  },

  /* ---------------- Knochenwüste (Zerbrochene Reiche, v0.7.7) ---------------- */
  // Sandkriecher – Sandsprung: gräbt sich ein (ein wandernder Hügel), bricht schräg nach oben hervor – trifft auch Springende
  dunestalker: {
    think(e, g, p, dist) {
      if (dist < (e.reburrow ? 0 : 140) || dist > 540 || e.traitT > 0 || e.y < GROUND_Y || !e.onScreen(g) || e.wardT > 0) return false;   // im Bannkreis kein Eingraben
      e.state = 'burrow'; e.t = 0.4; e.vx = 0;
      Sfx.burrowSand();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.t -= dt;
      if (e.state === 'burrow') {
        e.vx = 0;
        e.spawnAlpha = clamp(e.t / 0.4, 0, 1);
        if (Math.random() < dt * 30) sandPuff(g, e.x);
        if (e.t <= 0) { e.state = 'submerged'; e.t = SANDLEAP.travel; e.spawnAlpha = 0; }
      } else if (e.state === 'submerged') {   // unter dem Sand: nur ein wandernder Hügel
        e.vx = dir * e.pace * 1.35;
        e.spawnAlpha = 0;
        if (Math.random() < dt * 16) sandPuff(g, e.x);
        if (dist < 18 || e.t <= 0) { e.state = 'erupt'; e.t = SANDLEAP.warn; e.vx = 0; Sfx.emerge(); }
      } else if (e.state === 'erupt') {    // der Hügel wölbt sich, dann bricht er hervor
        e.vx = 0;
        e.spawnAlpha = clamp(1 - e.t / SANDLEAP.warn, 0, 0.35);
        if (Math.random() < dt * 40) sandPuff(g, e.x, 2);
        if (e.t <= 0) {
          e.spawnAlpha = 1;
          e.traitT = rand(5, 7);
          e.emerged = true;
          e.facing = dir;
          e.hasToken = true;
          e.state = 'attack'; e.t = 0.4; e.attackHit = false; e.lastRes = null; e.attackN++;
          e.special = 'erupt';
          e.vx = dir * 120; e.vy = -SANDLEAP.up;
          fxBurst(g, e.x, GROUND_Y - 4, { n: 24, jx: 16, colors: ['#c8a070', '#a88050', '#e0c090', '#6a5030'], angle: -Math.PI / 2, spread: 1.2, speed: [100, 300], life: [0.3, 0.7], size: [1.5, 3.5], grav: 700 });
          addShake(g, 3);
        }
      }
    },
    attackTick(e, g, p) {
      if (e.special !== 'erupt') return false;
      if (e.attackHit || p.dead) return true;
      const box = { x: e.x - e.w / 2 - 8, y: e.y - e.h - SANDLEAP.reach, w: e.w + 16, h: e.h + SANDLEAP.reach };
      if (aabb(box, p.hurtbox())) { e.attackHit = true; e.lastRes = damagePlayer(g, e.dmg, e.x, { attacker: e }); }
      return true;
    },
    // verschärft: nach einem Fehlgriff gräbt er sich sofort wieder ein
    attackEnd(e, g, res) {
      if (!e.emerged) return;
      e.emerged = false;
      if (awake() && !e.reburrow && res !== 'hit' && res !== 'perfect') { e.reburrow = true; e.traitT = SHARP.reburrow; }
      else e.reburrow = false;
    },
  },

  // Sonnenlegionär – Blendschild: hebt den polierten Schild; wer ihm dabei zugewandt ist, wird geblendet (abwenden oder rollen)
  sunlegion: {
    think(e, g, p, dist, dir) {
      if (e.traitT > 0 || dist < GLARE.reach[0] || dist > GLARE.reach[1] || !e.onScreen(g) || e.y < GROUND_Y || e.shieldBroken > 0 || p.dead || p.blindT > 0) return false;
      e.state = 'glare'; e.t = GLARE.t; e.vx = 0; e.facing = dir;
      e.traitT = rand(GLARE.cd[0], GLARE.cd[1]);
      Sfx.glint();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.vx = 0;
      e.t -= dt;
      if (Math.random() < dt * 14) fxBurst(g, e.x + e.facing * e.w * 0.45, e.y - e.h * 0.6 + rand(-14, 14), { n: 1, colors: ['#ffffff', '#fff0b0', '#ffd34a'], spread: Math.PI * 2, speed: [20, 70], life: [0.15, 0.35], size: [1, 2], grav: 0, add: true, ground: false });
      if (e.t > 0) return;
      const faces = p.facing === (e.x >= p.x ? 1 : -1);
      if (!p.dead && faces && !p.dodge && e.facing === dir && !(e.shieldBroken > 0)) blindPlayer(g, awake() ? GLARE.sharpBlind : GLARE.blind);
      e.state = 'recover'; e.t = 0.35;
    },
  },

  // Staubbeschwörer – Staubteufel: jeder dritte Zauber ruft einen Wirbelsturm, der auf den Barbaren zuwandert und ihn hochwirft
  dustcaller: {
    projectile(e, g, a) {
      if (e.attackN % DEVIL.every) return;
      a.dead = true;
      spawnDevil(g, e, 0);
      if (awake()) spawnDevil(g, e, DEVIL.gap);
    },
  },

  // Knochenkoloss – Zusammensetzen: gefällt zerfällt er zu einem Knochenhaufen und setzt sich mit halbem Leben wieder
  // zusammen – außer man tritt den Schädel weg oder trifft ihn mit einem Erdspalter (im Bannkreis zerfällt er endgültig)
  bonecolossus: {
    undying(e, g) {
      if (e.state === 'bones' || e.ghost || e.duelist) return false;
      if ((e.rebuilt || 0) >= (awake() ? BONES.sharpMax : BONES.max)) return false;
      e.hp = 1; e.hpShowT = 0;
      e.state = 'bones'; e.t = awake() ? BONES.sharpT : BONES.t;
      e.stunned = false; e.special = null; e.hasToken = false; e.attackHit = false; e.bleed = null; e.hex = null;
      e.vx = 0; e.kbVx = 0; e.poiseT = 0;
      fxText(g, e.x, e.y - 60, tr('fx.collapsed'), '#e8e0c8', 15, 1.0);
      fxBurst(g, e.x, e.y - e.h / 2, { n: 30, jx: e.w / 2, jy: e.h / 2, colors: ['#e8e0c8', '#b8ac90', '#7a705c'], angle: -Math.PI / 2, spread: 1.6, speed: [40, 200], life: [0.4, 0.8], size: [1.5, 3], grav: 800 });
      Sfx.bones();
      return true;
    },
    // als Haufen prallen Hiebe, Wirbel und Fluchbruch ab – nur Tritt und Erdspalter treffen den Schädel
    deflect(e, g, kind) { return e.state === 'bones' && kind !== 'kick' && kind !== 'smash' && kind !== 'burst' && kind !== 'prop' && kind !== 'bolt' ? 'fx.bonePile' : null; },
    onHit(e, g, kind) { if (e.state === 'bones' && kind === 'kick') fxText(g, e.x, e.y - 70, tr('fx.skullKicked'), '#ffd34a', 15, 1.0); },
    // als Haufen bleibt er liegen, bis er sich zusammensetzt (Erdbeben und Glocke stellen ihn nicht vorzeitig auf)
    holdState(e) { return e.state === 'bones'; },
    state(e, g, dt) {
      e.vx = 0; e.kbVx = 0;
      e.t -= dt;
      if (e.t < 0.8 && Math.random() < dt * 20) fxBurst(g, e.x + rand(-16, 16), GROUND_Y - 6, { n: 1, colors: ['#e8e0c8', '#b8ac90'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.2, 0.4], size: [1, 2], grav: 500 });
      if (e.t > 0) return;
      if (e.wardT > 0) { e.hp = 0; killEnemy(g, e); return; }   // im Bannkreis bleibt er liegen
      e.rebuilt = (e.rebuilt || 0) + 1;
      e.hp = Math.max(1, Math.round(e.maxHp * BONES.hp)); e.hpShowT = 2.5;
      e.state = 'recover'; e.t = 0.6;
      fxText(g, e.x, e.y - e.h - 30, tr('fx.reassembled'), '#e8e0c8', 15, 1.0);
      Sfx.bones();
    },
  },
};
// Zustände der fliegenden Harpyie
const HARPY_AIR = { rise: true, soar: true, dive: true, swoop: true };
// Sturz ansetzen: Ziel ist der Barbar (etwas vorausberechnet)
function harpyDive(e, g, p, warn) {
  e.state = 'dive'; e.t = warn; e.vx = 0;
  e.diveX = clamp(p.x + p.vx * 0.3, Arena.l + 30, Arena.r - 30);
  Sfx.screech();
}
// Sandwolke am Boden (Sandkriecher, Dünenschlund)
const sandPuff = (g, x, n = 1) => fxBurst(g, x, GROUND_Y, { n, jx: 10, colors: ['#c8a070', '#a88050', '#e0c090'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 120], life: [0.25, 0.55], grav: 300 });
