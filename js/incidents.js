'use strict';

/* =========================================================
   Zufall in den Wellen, Paket (c) (docs/zufalls-wellen.md §3, §6):
   - Zwischenfälle: unangekündigt mitten in der Welle (INCIDENTS),
     höchstens einer je Welle, sobald 40–70 % der Welle gefallen sind
   - neue Wellen-Ereignisse mit eigener Laufzeitlogik: Seuche,
     Erdbeben, Goldrausch, Champions-Nacht (Werte in WAVE_EVENTS)
   - Baals Wette: Omen-Wahl vor der Welle (Zustand WAGER)
   Texte: incident.*, event.<id>.*, wager.*, fx.* in js/i18n.js
   ========================================================= */

/* from = erste Welle mit Zwischenfällen, at = Auslöseschwelle (Anteil gefallener Gegner), wraith = Goldgeist (Frist s,
   Goldwert vor den Faktoren), altar = Blutaltar (Aufsteigen, Lebensdauer, Stehzeit, Reichweite, Heilung, Raserei s),
   reinforce = Springer der Verstärkung, gas/cavein/fireRain = Zahl der Gefahren, dmg = Grundschaden (× g.diff.dmg),
   lava = Lavaflut (Breite als Anteil der Arena, Herein-, Halte-, Rückzugszeit s) */
const INCIDENT = {
  from: 6, at: [0.4, 0.7],
  wraith: { time: 10, gold: 40 },
  altar: { rise: 0.6, life: 12, hold: 2, reach: 46, heal: 0.15, rage: 8, sink: 0.6 },
  reinforce: 3, gas: 4, cavein: 6, fireRain: 5, gravebreak: 3,
  dmg: { roots: 12, rubble: 14, fire: 14, lava: 10, rats: 8, surge: 10, arrows: 12, avalanche: 10, wyrmfire: 14 },
  wyrmshadow: { warn: 1.2, burn: 0.7, w: 1 / 3 },              // Drachenschatten: Warnband (s), Brenndauer, Breite (Anteil des Bildes)
  rattide: { speed: 480, band: 90 },
  stormsurge: { speed: 420, band: 140, drag: 200, warn: 1 },   // Springflut: mitgerissen um drag px
  arrowhail: { volleys: 3, gap: 0.55, w: 200 },                // Pfeilhagel: Salven, Abstand (s), Breite der Bänder
  avalanche: { speed: 520, band: 160, push: 250, warn: 1.5 },  // Lawine: Schneebrett, Schub px (im Sprung die Hälfte)
  sandstorm: { life: 6, wind: 70, warn: 0.8 },                 // Sandsturm: Dauer (s), Wind (px/s), Ankündigung
  quakeRocks: 2,                                               // Frostpass: Lawinenbrocken je Erdbeben
  lava: { w: 0.28, in: 3, hold: 2, out: 1 },
  settle: 2.5,     // so lange (s) wartet das Wellenende nach dem Zwischenfall, damit er sich entfalten kann
};

// Zufällige Stelle im Bild, mindestens min px vom Barbaren entfernt
function incidentSpot(g, min = 0) {
  const p = g.player, lo = Math.max(Arena.l + 50, g.cam.x + 50), hi = Math.min(Arena.r - 50, g.cam.x + VIEW_W - 50);
  for (let i = 0; i < 12; i++) {
    const x = rand(lo, hi);
    if (Math.abs(x - p.x) >= min) return x;
  }
  return clamp(p.x + (p.x < (lo + hi) / 2 ? 1 : -1) * min, lo, hi);
}
// Springer-Typ der laufenden Welle (in der Hölle aus einem beliebigen Reich)
const incidentLunger = (g) => (biomeFor(g.wave).id === 'hell' ? pick(pathRealms()) : biomeFor(g.wave)).roster.lunger;
// mehrere Stellen im Bild mit Mindestabstand zueinander
function incidentSpots(g, n, gap, first) {
  const xs = first !== undefined ? [first] : [];
  for (let k = 0; xs.length < n && k < n * 20; k++) {
    const x = incidentSpot(g);
    if (xs.every((o) => Math.abs(o - x) >= gap)) xs.push(x);
  }
  while (xs.length < n) xs.push(incidentSpot(g));
  return xs;
}

/* weight = Gewicht je Stufe [Normal, Hart, Albtraum], biome = nur in diesem Reich (in der Hölle alle Reichs-
   Zwischenfälle), danger = tiefer Gong statt heller Glocke, start(g) = löst ihn aus */
const INCIDENTS = {
  // drei Springer brechen zugleich aus Portalen, über maxAlive hinaus (ohne Aschehäufchen)
  reinforce: { weight: [1, 1.5, 2], danger: true,
    start(g) {
      const p = g.player;
      for (let i = 0; i < INCIDENT.reinforce; i++) {
        const side = i % 2 ? -1 : 1;
        let x = clamp(p.x + side * rand(300, 420), Arena.l + 30, Arena.r - 30);
        if (Math.abs(x - p.x) < 220) x = clamp(p.x - side * rand(300, 420), Arena.l + 30, Arena.r - 30);
        const e = new Enemy(incidentLunger(g), x, g.diff, {});
        e.summoned = true;
        e.facing = p.x >= x ? 1 : -1;
        g.enemies.push(e);
        g.portals.push({ x, t: 0, dur: 1.1, h: e.h });
      }
    } },
  // ein flüchtiges, goldenes Wesen: greift nie an, entkommt nach INCIDENT.wraith.time s; erlegt ein Goldregen
  wraith: { weight: [2, 1, 0.5],
    start(g) {
      const p = g.player;
      const x = clamp(p.x + (Math.random() < 0.5 ? -1 : 1) * rand(260, 360), Arena.l + 40, Arena.r - 40);
      const e = new Enemy(incidentLunger(g), x, g.diff, { bounty: true });
      e.wraith = true; e.summoned = true;
      e.bountyT = e.bountyMax = INCIDENT.wraith.time;
      e.facing = p.x >= x ? 1 : -1;
      g.enemies.push(e);
      g.portals.push({ x, t: 0, dur: 1.1, h: e.h });
    } },
  // Blutaltar: wer daneben steht, bekommt volle Wut und Leben – aber die Horde rast
  altar: { weight: [2, 1, 1],
    start(g) { g.altar = { x: incidentSpot(g, 160), t: 0, hold: 0, used: false, sinkT: 0 }; } },
  // Finsterwald: zwei Wurzelwellen laufen von beiden Bildrändern aufeinander zu
  roots: { biome: 'forest', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dmg = Math.round(INCIDENT.dmg.roots * g.diff.dmg);
      g.hazards.push({ kind: 'wave', x: Math.max(Arena.l + 10, g.cam.x + 10), dir: 1, t: 0, dmg });
      g.hazards.push({ kind: 'wave', x: Math.min(Arena.r - 10, g.cam.x + VIEW_W - 10), dir: -1, t: 0, dmg });
      Sfx.stomp();
    } },
  // Totenmoor: Giftlachen blubbern hoch, mit Warnkreis
  gas: { biome: 'swamp', weight: [1, 1.5, 2], danger: true,
    start(g) {
      for (const x of incidentSpots(g, INCIDENT.gas, 110, clamp(g.player.x + rand(-30, 30), Arena.l + 50, Arena.r - 50))) {
        g.hazards.push({ kind: 'echo', echo: 'swamp', x, t: 0 });
      }
    } },
  // Schwarze Stollen: Brocken fallen nacheinander, der erste nahe beim Barbaren
  cavein: { biome: 'cave', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dmg = Math.round(INCIDENT.dmg.rubble * g.diff.dmg);
      incidentSpots(g, INCIDENT.cavein, 70, clamp(g.player.x + rand(-40, 40), Arena.l + 50, Arena.r - 50))
        .forEach((x, i) => g.hazards.push({ kind: 'rubble', cave: true, x, t: -i * 0.35, dmg }));
    } },
  // Krähenfriedhof: drei Grabhunde brechen ohne Portal mitten im Feld aus dem Boden (aufspringende Erde warnt)
  gravebreak: { biome: 'graveyard', weight: [1, 1.5, 2], danger: true,
    start(g) {
      incidentSpots(g, INCIDENT.gravebreak, 120).forEach((x, i) => {
        const away = Math.abs(x - g.player.x) < 100 ? clamp(x + (x < g.player.x ? -120 : 120), Arena.l + 40, Arena.r - 40) : x;
        g.hazards.push({ kind: 'gravebreak', x: away, t: -i * 0.25, warn: 1 });
      });
    } },
  // Pestdorf: ein Rattenschwarm flutet von einem Rand zum anderen – springen, sonst Fäulnis
  rattide: { biome: 'blight', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dir = g.player.x < (g.cam.x + VIEW_W / 2) ? -1 : 1;    // aus der Richtung, in die der Barbar blickt
      const x = dir > 0 ? Math.max(Arena.l, g.cam.x) - 60 : Math.min(Arena.r, g.cam.x + VIEW_W) + 60;
      g.hazards.push({ kind: 'rattide', x, dir, t: 0, warn: 0.8, dmg: Math.round(INCIDENT.dmg.rats * g.diff.dmg) });
      Sfx.squelch();
    } },
  // Wrackküste: ein Brecher rollt von der Seeseite über die ganze Arena – springen, sonst mitgerissen
  stormsurge: { biome: 'shore', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const x = dir > 0 ? Math.max(Arena.l, g.cam.x) - 40 : Math.min(Arena.r, g.cam.x + VIEW_W) + 40;
      g.hazards.push({ kind: 'stormsurge', x, dir, t: 0, warn: INCIDENT.stormsurge.warn, dmg: Math.round(INCIDENT.dmg.surge * g.diff.dmg), hit: new Set() });
      Sfx.surf();
    } },
  // Feld der Gefallenen: Geisterschützen am Horizont – drei Salven fallen in Warnbänder, die erste nahe beim Barbaren
  arrowhail: { biome: 'field', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const A = INCIDENT.arrowhail, dmg = Math.round(INCIDENT.dmg.arrows * g.diff.dmg);
      incidentSpots(g, A.volleys, A.w + 20, clamp(g.player.x + rand(-40, 40), Arena.l + 60, Arena.r - 60))
        .forEach((x, i) => g.hazards.push({ kind: 'volley', x, t: 0, delay: i * A.gap, warn: VOLLEY.warn, w: A.w, dmg, foes: true }));
      Sfx.volley();
    } },
  // Frostpass: ein Schneebrett rauscht von einem Arenarand heran – im richtigen Moment springen
  avalanche: { biome: 'pass', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const x = dir > 0 ? Math.max(Arena.l, g.cam.x) - 40 : Math.min(Arena.r, g.cam.x + VIEW_W) + 40;
      g.hazards.push({ kind: 'avalanche', x, dir, t: 0, warn: INCIDENT.avalanche.warn, dmg: Math.round(INCIDENT.dmg.avalanche * g.diff.dmg), hit: new Set() });
      Sfx.avalanche();
    } },
  // Drachenhort: ein Schatten zieht über die Arena, dann fegt ein Feuerstreifen aus der Höhe über ein Drittel des Bildes –
  // er trifft dich und Gegner, Aschehäufchen darin stehen sofort auf
  wyrmshadow: { biome: 'lair', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const S = INCIDENT.wyrmshadow, w = Math.round(VIEW_W * S.w);
      const x = clamp(g.player.x + rand(-90, 90), Math.max(Arena.l, g.cam.x) + w / 2, Math.min(Arena.r, g.cam.x + VIEW_W) - w / 2);
      g.hazards.push({ kind: 'wyrmband', x, w, t: 0, warn: S.warn, burn: S.burn, dmg: Math.round(INCIDENT.dmg.wyrmfire * g.diff.dmg),
        foes: true, kill: 'wyrmshadow', ashRise: true, shadow: true, dir: Math.random() < 0.5 ? -1 : 1, hit: new Set() });
      Sfx.wyrmRoar();
    } },
  // Sternenturm (Gelegenheit): ein Riss öffnet sich über der Arena – 5 s sind alle Gegner und ihre Geschosse halb so schnell
  timerift: { biome: 'spire', weight: [1, 1, 0.75],
    start(g) {
      g.timeRift = g.time + TIMERIFT.life;
      fxText(g, clamp(g.player.x, g.cam.x + 220, g.cam.x + VIEW_W - 220), g.player.y - 126, tr('fx.timeSlowed'), '#d8c0ff', 15, 1.6);
      Sfx.timeRift();
    } },
  // Knochenwüste: 6 s enge Sicht, der Wind schiebt alle am Boden in eine Richtung (Pfeile im Sand zeigen sie)
  sandstorm: { biome: 'desert', weight: [1, 1.5, 2], danger: true,
    start(g) {
      g.hazards.push({ kind: 'sandstorm', t: 0, dir: Math.random() < 0.5 ? -1 : 1, warn: INCIDENT.sandstorm.warn });
      Sfx.windHowl();
    } },
  // Höllengemäuer: Feuersäulen mit Warnkreis, eine immer unter dem Barbaren (in Hart halb so oft – dort blitzt es schon)
  firerain: { biome: 'hell', weight: [1, 0.75, 2], danger: true,
    start(g) {
      const dmg = Math.round(INCIDENT.dmg.fire * g.diff.dmg);
      incidentSpots(g, INCIDENT.fireRain, 90, g.player.x)
        .forEach((x, i) => g.hazards.push({ kind: 'pillar', x, t: -i * 0.3, dmg }));
    } },
  // Höllengemäuer: Lava kriecht von beiden Arenarändern herein und weicht wieder zurück
  lavasurge: { biome: 'hell', weight: [1, 1.5, 2], danger: true,
    start(g) {
      const dmg = Math.round(INCIDENT.dmg.lava * g.diff.dmg);
      for (const side of [-1, 1]) g.hazards.push({ kind: 'lava', side, t: 0, w: 0, dmg, surge: true });
    } },
};
const INCIDENT_IDS = Object.keys(INCIDENTS);

// Zwischenfall für Welle n würfeln (free = freies Budget großer Überraschungen) oder null
function pickIncident(n, g, free) {
  if (START_INCIDENT) return START_INCIDENT;
  if (n < INCIDENT.from || free < 1 || hasEvent(g, 'duel') || hasEvent(g, 'tribunal')) return null;
  if (Math.random() >= runTier().waves.incident) return null;
  const b = biomeFor(n).id, ng = clamp(g.ng, 0, NG_MAX), w = {};
  for (const id of INCIDENT_IDS) {
    const I = INCIDENTS[id];
    if (I.biome && b !== 'hell' && I.biome !== b) continue;
    if (id === 'sandstorm' && (hasEvent(g, 'fog') || terrorK(g) > 0)) continue;   // nie in einer Nebelwelle, nie während eines Albdrucks
    if (id === 'avalanche' && hasEvent(g, 'quake')) continue;                 // keine Lawine während eines Erdbebens
    if (id === 'timerift' && hasEvent(g, 'bloodmoon')) continue;              // kein Zeitriss im Blutmond (hebt sich auf)
    w[id] = I.weight[ng] * (id === g.incidentLast ? 0.25 : 1);   // derselbe selten zweimal hintereinander
  }
  return pickWeighted(w);
}

function fireIncident(g, I) {
  I.done = true;
  I.settle = INCIDENT.settle;
  g.incidentLast = I.id;
  const D = INCIDENTS[I.id], p = g.player;
  D.start(g);
  const tx = clamp(p.x, g.cam.x + 220, g.cam.x + VIEW_W - 220);
  fxText(g, tx, p.y - 150, tr('incident.' + I.id), D.danger ? '#ff8a5a' : '#ffd34a', 18, 1.8);
  Sfx.incident(!!D.danger);
}

// je Schritt in der Welle: Auslöser, Blutaltar, Lavaflut, Erdbeben
function updateIncidents(g, dt) {
  const p = g.player, I = g.incident;
  if (I && !I.done && g.stage === 'wave' && g.waveIntroT <= 0 && !p.dead) {
    const left = g.queue.length + g.enemies.filter((e) => !e.dead && !e.summoned).length;
    // wartet, solange ein Albdruck oder ein angekündigter Zangenschlag läuft – spätestens beim letzten Gegner
    // kommt er trotzdem (das Wellenende wartet auf ihn, incidentPending)
    const last = !g.queue.length && left <= 1;
    if ((1 - left / Math.max(1, I.total) >= I.at || last) && terrorK(g) <= 0 && !(g.pincer && !last)) fireIncident(g, I);
  }
  if (I && I.done && I.settle > 0) I.settle -= dt;
  updateAltar(g, dt);
  for (const h of g.hazards) if (h.surge) lavaSurge(h);
  updateQuake(g, dt);
}

function updateAltar(g, dt) {
  const a = g.altar, A = INCIDENT.altar, p = g.player;
  if (!a) return;
  a.t += dt;
  if (a.sinkT > 0) { a.sinkT -= dt; if (a.sinkT <= 0) g.altar = null; return; }
  if (a.t >= A.life) { a.sinkT = A.sink; return; }
  if (a.t < A.rise || a.used) return;
  const near = !p.dead && p.onGround && Math.abs(p.x - a.x) < A.reach;
  a.hold = near ? a.hold + dt : Math.max(0, a.hold - dt * 2);
  if (near && Math.random() < dt * 14) fxBurst(g, a.x + rand(-14, 14), GROUND_Y - 40, { n: 1, colors: ['#ff3a2a', '#ff8a6a', '#8a0a0a'], angle: -Math.PI / 2, spread: 0.5, speed: [30, 90], life: [0.4, 0.8], grav: -60, add: true, ground: false });
  if (a.hold < A.hold) return;
  a.used = true;
  a.sinkT = A.sink;
  p.energy = ENERGY.max;
  healPlayer(g, p.maxHp * A.heal, 16, 1.2);
  for (const e of g.enemies) if (!e.dead) e.rageT = Math.max(e.rageT, A.rage);
  fxText(g, clamp(p.x, g.cam.x + 260, g.cam.x + VIEW_W - 260), p.y - 150, tr('fx.altar'), '#ff6a5a', 16, 2);
  fxBurst(g, a.x, GROUND_Y - 30, { n: 30, jx: 16, jy: 20, colors: ['#ff2a1a', '#ff8a5a', '#ffd34a'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 220], life: [0.4, 0.9], grav: -40, add: true, ground: false });
  addShake(g, 6);
  Sfx.roar();
}

// Lavaflut: Breite aus der Lebenszeit der Gefahrenzone
function lavaSurge(h) {
  const L = INCIDENT.lava, max = (Arena.r - Arena.l) * L.w;
  if (h.t < L.in) h.w = max * h.t / L.in;
  else if (h.t < L.in + L.hold) h.w = max;
  else if (h.t < L.in + L.hold + L.out) h.w = max * (1 - (h.t - L.in - L.hold) / L.out);
  else { h.w = 0; h.dead = true; }
}

/* ---------- Erdbeben (Ereignis) ----------
   every = Abstand der Beben (s), warn = Vorwarnung, jump = Sprungsignal vor dem Stoß (kürzer als die Flugzeit),
   daze = Taumeln. Im Albtraum fällt das Beben auf den dritten Herzschlag jedes Albdruck-Zyklus – also nie mit dem
   Albdruck zusammen. */
const QUAKE = { every: 8, warn: 1.6, jump: 0.55, daze: 0.6 };

// Fortschritt der Vorwarnung 0..1 (für Bildzeichen und Staub), sonst -1
function quakeWarnK(g) {
  if (!hasEvent(g, 'quake') || g.stage !== 'wave' || g.waveIntroT > 0 || g.player.dead) return -1;
  const t = quakeIn(g);
  return t <= QUAKE.warn ? clamp(1 - t / QUAKE.warn, 0, 1) : -1;
}

function quakeIn(g) {
  if (runTier().dream) {
    const c = terrorCycle(), ph = ((g.time % c) + c) % c;
    return ((2 * TIER_BEAT - ph) % c + c) % c;
  }
  return g.quakeT;
}

function updateQuake(g, dt) {
  if (!hasEvent(g, 'quake') || g.stage !== 'wave' || g.waveIntroT > 0 || g.player.dead) return;
  g.quakeT -= dt;
  const t = quakeIn(g);
  if (t <= QUAKE.warn) {           // Vorwarnung: Staub rieselt, der Boden reißt, die Kamera zittert immer stärker
    const q = clamp(1 - t / QUAKE.warn, 0, 1);
    if (!g.quakeWarned) { g.quakeWarned = true; Sfx.rumble(QUAKE.warn); Pad.rumble(6); }
    if (t <= QUAKE.jump && !g.quakeCued) { g.quakeCued = true; Sfx.propCreak(); }   // jetzt springen
    if (Math.random() < dt * (30 + 60 * q)) fxBurst(g, g.cam.x + rand(0, VIEW_W), GROUND_Y, { n: 2, jx: 10, colors: ['#7a6a50', '#9a8a70', '#d8c8a8'], angle: -Math.PI / 2, spread: 0.8, speed: [40, 140 + 80 * q], life: [0.3, 0.7], grav: 400 });
    if (Math.random() < dt * 14) fxBurst(g, g.cam.x + rand(20, VIEW_W - 20), 20, { n: 1, jx: 30, colors: ['#9a8a70', '#d8c8a8'], angle: Math.PI / 2, spread: 0.2, speed: [20, 60], life: [0.8, 1.4], grav: 500, ground: false });
    g.shake = Math.max(g.shake, 1.5 + 4 * q);
  }
  // Beben: entweder der Zähler ist abgelaufen oder (Albtraum) der Takt ist gerade umgesprungen
  const hit = runTier().dream ? (g.quakePrev !== undefined && t > g.quakePrev + 1) : t <= 0;
  g.quakePrev = t;
  if (!hit) return;
  g.quakeT = QUAKE.every;
  g.quakeWarned = false; g.quakeCued = false;
  quakeStrike(g);
}

function quakeStrike(g) {
  const p = g.player;
  if (!p.dead && p.onGround && !p.dodgeInvuln && !p.whirl && !p.smash) {
    p.landT = Math.max(p.landT, QUAKE.daze); p.hurtT = Math.max(p.hurtT, QUAKE.daze);
    p.blocking = false; p.attack = null; p.buffer = null;
    fxText(g, p.x, p.y - 120, tr('fx.quaked'), '#d8c8a8', 14, 0.9);
  }
  for (const e of g.enemies) if (!e.dead && !e.ghost && e.y >= GROUND_Y - 1) e.stagger(QUAKE.daze);
  for (let i = 0; i < 10; i++) fxBurst(g, g.cam.x + rand(0, VIEW_W), GROUND_Y, { n: 3, jx: 20, colors: ['#3a3040', '#5a5060', '#7a6a50', '#9a8a70'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 220], life: [0.4, 0.8], grav: 700 });
  addShake(g, 12);
  Sfx.quake();
  propQuake(g);                // Lavaspalten brechen sofort auf (js/arena.js)
  // Frostpass: Lawinenbrocken lösen sich; Knochenwüste: eingegrabene Sandkriecher werden herausgeschüttelt
  const b = biomeFor(g.wave).id;
  const from = (id) => b === id || (b === 'hell' && g.enemies.some((e) => !e.dead && biomeOfType(e.type).id === id));
  if (from('pass')) {
    const dmg = Math.round(INCIDENT.dmg.rubble * g.diff.dmg);
    incidentSpots(g, INCIDENT.quakeRocks, 120, clamp(p.x + rand(-60, 60), Arena.l + 50, Arena.r - 50))
      .forEach((x, i) => g.hazards.push({ kind: 'rubble', snow: true, x, t: -i * 0.35, dmg }));
  }
  if (from('desert')) {
    for (const e of g.enemies) {
      if (e.dead || soulOf(e.type) !== 'dunestalker' || (e.state !== 'submerged' && e.state !== 'burrow' && e.state !== 'erupt')) continue;
      e.state = 'stagger'; e.t = QUAKE.daze + 0.4; e.spawnAlpha = 1; e.vx = 0; e.vy = -300; e.traitT = 4;
      sandPuff(g, e.x, 10);
    }
  }
}

/* ---------- Seuche (Ereignis): jeder Gefallene hinterlässt eine kleine Giftlache ----------
   In Hart entweder Lache oder Aschehäufchen, nie beides (ashed = es entstand gerade ein glimmendes Häufchen). */
const PLAGUE = { w: 70, life: 2.5 };
function plagueDeath(g, e, ashed) {
  if (!hasEvent(g, 'plague') || ashed || e.duelist || g.stage !== 'wave') return;
  // im Pestdorf und bei Gegnern aus ihm: Fäulnis- statt Giftlachen
  const blight = biomeFor(g.wave).id === 'blight' || biomeOfType(e.type).id === 'blight';
  g.hazards.push({ kind: 'puddle', x: e.x, t: 0, life: PLAGUE.life, w: PLAGUE.w, src: e.type, blight });
  fxBurst(g, e.x, GROUND_Y - 4, { n: 10, jx: 14, colors: blight ? ['#7a9a3a', '#c8e05a', '#3a4a1a'] : ['#8a3ac8', '#d090ff', '#3a1450'], angle: -Math.PI / 2, spread: 1.4, speed: [40, 140], life: [0.3, 0.6], grav: 600 });
}

// Goldrausch (Ereignis): Münzen verglühen nach life s statt nach GOLD.life
const GOLD_RUSH = { life: 5 };

// Goldgeist erlegt: ein Goldregen
function wraithGold(g, e) {
  const mult = eventMod(g, 'gold') * runTier().gold * g.player.mods.goldMul * (g.player.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1) * hauntPay();
  spillGold(g, e.x, e.y - e.h * 0.5, Math.round(INCIDENT.wraith.gold * mult * (1 + GOLD.perWave * (absWave() - 1))), 20);
  fxText(g, e.x, e.y - e.h - 64, tr('fx.wraithCaught'), '#ffd34a', 18, 1.6);
  Stats.add('wraiths');
  Sfx.buy();
}

/* ---------- Baals Wette (Ereignis mit Omen-Wahl) ----------
   time = Bedenkzeit (s, danach abgelehnt), fromNormal = auf Normal erst ab dieser Welle */
// ausgewürfelter Zwischenfall, der noch kommt oder sich gerade entfaltet: hält das Wellenende auf
const incidentPending = (g) => !!g.incident && g.stage === 'wave' && (!g.incident.done || g.incident.settle > 0);

// time = Bedenkzeit (s), forced = Pause vor der Welle, wenn die Wette gilt (Albtraum, waves.wagerForced),
// fromNormal = auf Normal erst ab dieser Welle
const WAGER = { time: 5, forced: 3, fromNormal: 11 };

// darf das Ereignis in Welle n aus dem Beutel kommen?
function eventAllowed(id, n, g) {
  const ng = WAVE_EVENTS[id] && WAVE_EVENTS[id].ng;   // erst ab dieser Stufe (Leibgarde ab Hart; im Abstieg g.ng = Kreis − 1)
  if (ng && g.ng < ng) return false;
  if (WAVE_EVENTS[id] && WAVE_EVENTS[id].own) return false;   // Schattentribunal: eigener Fahrplan (tribunalDue, js/shadow.js)
  if (id === 'wager' && g.ng === 0 && n < WAGER.fromNormal) return false;
  if (id === 'goldrush' && cursed('gold')) return false;   // Verfluchtes Gold: kein Goldrausch
  return true;
}

function openWager(n, intro) {
  const forced = !!runTier().waves.wagerForced;   // Albtraum: die Wette gilt, Ablehnen ist versiegelt
  g.wager = { n, intro, t: forced ? WAGER.forced : WAGER.time, max: forced ? WAGER.forced : WAGER.time, sel: 0, forced, deny: 0 };
  g.event = null; g.event2 = null;
  g.player.buffer = null;
  setState('WAGER');
  Sfx.omen();
}

function chooseWager(accept) {
  const w = g.wager;
  if (!w) return;
  g.wager = null;
  if (accept) Stats.add('wagers');
  Sfx[accept ? 'curse' : 'select']();
  setState('PLAYING');
  g.forceEvent = [accept ? 'wager' : null];
  g.wagerChosen = true;
  try { startWave(w.n, w.intro); } finally { g.wagerChosen = false; }
  if (!accept) g.toast = { text: tr('wager.declined'), t: 2.2 };
}

function updateWager(dt) {
  const w = g.wager;
  w.t -= dt;
  w.deny = Math.max(0, w.deny - dt);
  if (w.forced) {          // nur Annehmen: Ablehnen wird verweigert, nach der Pause beginnt die Welle
    if (w.t <= 0) { chooseWager(true); return; }
    const click = Hits.click('wager');
    const no = (click && click.i === 1) || Input.wasPressed(['Digit2', 'Numpad2']) || navPressed('Left') || navPressed('Right');
    if (no) { w.deny = 0.5; Sfx.denied(); return; }
    if (click || Input.wasPressed(['Digit1', 'Numpad1']) || Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) chooseWager(true);
    return;
  }
  if (w.t <= 0) { chooseWager(false); return; }
  const hov = Hits.hover('wager'), click = Hits.click('wager');
  if (click) { chooseWager(click.i === 0); return; }
  if (hov && hov.i !== w.sel) { w.sel = hov.i; Sfx.select(); }
  if (navPressed('Left') || navPressed('Right')) { w.sel = 1 - w.sel; Sfx.select(); }
  if (Input.wasPressed(['Digit1', 'Numpad1'])) { chooseWager(true); return; }
  if (Input.wasPressed(['Digit2', 'Numpad2'])) { chooseWager(false); return; }
  if (Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) chooseWager(w.sel === 0);
}
