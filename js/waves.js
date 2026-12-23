'use strict';

/* =========================================================
   Wellen: Schwierigkeit, Zusammensetzung, Freischaltung, Hinweise
   Abschnitte siehe js/biomes.js. Welle 1–20 steigt sanft an,
   Welle 21–25 (Höllengemäuer) steil. Nach der fünften Welle jedes
   Abschnitts folgt ein Bosskampf (js/bosses.js), nach Baal das Ende
   des Durchlaufs – mit New Game+ (NG_PLUS in js/config.js) härter.
   ========================================================= */

const LAST_WAVE = 25;      // danach wartet Baal, dann der Abspann

/**
 * Kennwerte einer Welle. a = Fortschritt in Welle 1–20, b = Wellen jenseits der 20, ng = New-Game+-Stufe.
 * hp/dmg/speed sind Faktoren auf die Grundwerte der Gegner.
 */
function waveDifficulty(n, ng = 0) {
  const N = tierRow(ng);
  // steep: in der Stufe Normal steigen die Höllenwellen langsamer an
  const a = Math.min(n, 20) - 1, b = Math.max(0, n - 20) * N.steep;
  return {
    hp: (1 + 0.07 * a) * (1 + 0.14 * b) * N.hp,
    dmg: (1 + 0.05 * a) * (1 + 0.08 * b) * N.dmg,
    speed: Math.min(1.15, 1 + 0.008 * a) * Math.min(1.25, 1 + 0.02 * b) * N.speed,
    count: Math.round((n <= 20 ? 5 + 15 * Math.pow(a / 19, 0.6) : Math.min(40, 20 + 2 * b)) * N.count),
    maxAlive: (n <= 20 ? 6 : 7) + N.alive,            // gleichzeitig auf dem Feld
    attackers: 2 + N.tokens + (N.tokensLate && n >= N.tokensLate ? 1 : 0),   // Angriffs-Token (Hart: eines mehr ab Welle 11)
    spawn: (n <= 20 ? 1.4 - 0.03 * a : Math.max(0.45, 0.83 - 0.04 * b)) * N.spawn,
    // Flüche (Albtraumsegen): Champions-Horde, Rote Klingen
    elite: Math.min(0.6, (n <= 20 ? 0 : 0.12 + 0.03 * (n - 21) * N.steep) + N.elite + curseV('horde')),   // Elite-Chance je Gegner
    unblock: (n < 9 ? 0 : n <= 10 ? 0.3 : n <= 15 ? 0.35 : n <= 20 ? 0.4 : 0.5) * N.unblock + curseV('crimson'),   // rote Hiebe der Schwergewichte
  };
}

// In welcher Welle ein Gegnertyp zum ersten Mal auftritt
function introWave(type) {
  const b = biomeOfType(type), role = ENEMY_TYPES[type].role;
  if (b.id === 'ruins') return { lunger: 1, guard: 2, ranged: 3, heavy: 4 }[role];
  return realmFrom(b) + { lunger: 0, guard: 0, ranged: 1, heavy: 2 }[role];
}

// Gegnertypen dieser Welle je Rolle: [{ type, w }]; in der Hölle aus allen Reichen dieses Durchgangs
function wavePool(n) {
  const cur = biomeFor(n);
  const sources = cur.id === 'hell' ? pathRealms() : [cur];
  const pool = {};
  for (const r of ROLES) {
    pool[r] = [];
    for (const b of sources) {
      const type = b.roster[r];
      if (introWave(type) <= n) pool[r].push({ type, w: b === cur ? 2 : 1 });
    }
  }
  return pool;
}

function pickWeighted(w) {
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return Object.keys(w)[0];
}

function pickFrom(list) {
  let r = Math.random() * list.reduce((s, x) => s + x.w, 0);
  for (const x of list) { r -= x.w; if (r <= 0) return x.type; }
  return list[0].type;
}

/* ---------- Wellen-Ereignisse ----------
   Einzelne Wellen bekommen einen angekündigten Modifikator mit eigener Belohnung.
   keepsRoster = lässt alle Rollen zu (darf in Wellen liegen, die einen neuen Gegnertyp einführen)
   diff(D)     = verändert die Kennwerte aus waveDifficulty()
   roles       = nur diese Kampfrollen, count = Faktor auf die Gegnerzahl, capsAdd = höhere Deckel
   weights     = andere Rollengewichte, hpMul = Faktor auf das Leben
   tempo / recover = Faktor auf Ausholen bzw. Erholung der Gegner, gold = Faktor auf Münzen
   score       = Punkte beim Überstehen
   champions   = alle Gegner sind Champions (Champions-Nacht), wager = Baals Wette (Omen-Wahl vor der Welle, js/incidents.js)
   captain     = ein Hauptmann mit Leibwache gleich zu Beginn, die Horde regeneriert, solange er lebt (Leibgarde, js/captains.js)
   ng          = erst ab dieser Stufe (eventAllowed in js/incidents.js; zählt nicht für die Ruhmestat Omendeuter)
   tribunal    = Schattentribunal: reine Schattenwelle mit den drei anderen Barbaren (js/shadow.js)
   own         = eigener Fahrplan (tribunalDue), nie aus dem Beutel gezogen
   Laufzeitlogik von Seuche, Erdbeben, Goldrausch und Wette: js/incidents.js
   Texte: event.<id>, event.<id>.sub, event.<id>.reward in js/i18n.js */
// Zusätzliche Heilung (Anteil des Lebens) nach jeder überstandenen Ereignis-Welle, zur normalen Wellenheilung hinzu
const EVENT_HEAL = 0.1;
// Baals Wette: Schaden der Gegner und Goldfaktor (auch im Kartentext wager.accept.desc)
const WAGER_STAKE = { dmg: 1.25, gold: 2 };

const WAVE_EVENTS = {
  bloodmoon: { keepsRoster: true, gold: 2, tempo: 0.85, recover: 0.8,
    diff: (D) => ({ ...D, speed: D.speed * 1.15, attackers: D.attackers + 1 }) },
  siege: { roles: ['guard', 'ranged'], count: 0.8, capsAdd: { ranged: 2 }, score: 750 },
  hunt: { roles: ['lunger'], count: 1.8, hpMul: 0.7, score: 500,
    diff: (D) => ({ ...D, maxAlive: D.maxAlive + 2, spawn: D.spawn * 0.5 }) },
  duel: { duel: true, hpMul: 2, score: 1000 },
  bounty: { keepsRoster: true, bounty: true },
  fog: { keepsRoster: true, weights: { ranged: 0.35 }, score: 750 },
  // seit v0.6.3 (docs/zufalls-wellen.md §6)
  plague: { keepsRoster: true, score: 750 },
  champions: { keepsRoster: true, champions: true, count: 0.5, gold: 1.5, score: 1000 },
  quake: { keepsRoster: true, score: 750 },
  goldrush: { keepsRoster: true, gold: 2.5 },
  wager: { keepsRoster: true, wager: true, gold: WAGER_STAKE.gold, diff: (D) => ({ ...D, dmg: D.dmg * WAGER_STAKE.dmg }) },
  // seit v0.9.4 (Blutadel, docs/blutadel.md §3.2): Leibgarde, erst ab Hart
  warband: { keepsRoster: true, captain: true, count: 0.7, gold: 1.5, score: 1500, ng: 1 },
  // seit v0.9.4 (Blutadel §3.3): Schattentribunal, ab Hart, einmal je Durchgang
  tribunal: { tribunal: true, score: 3000, ng: 1, own: true },
};
const EVENT_IDS = Object.keys(WAVE_EVENTS);
const BOUNTY = { flee: 0.95, time: 15 };   // Kopfgeld-Ziel: Fluchttempo, Sekunden bis zur Flucht durchs Portal

/* ---------- Doppeltes Omen (Albtraum, ab Welle 21) ----------
   Zwei verträgliche Ereignisse zugleich – dieselben Paare wie im Endlosen Abstieg (docs/endlos-modus.md §7). */
const OMEN_PAIRS = [['bloodmoon', 'fog'], ['bloodmoon', 'hunt'], ['siege', 'fog'], ['bounty', 'fog'],
  ['goldrush', 'bloodmoon'], ['quake', 'hunt'], ['plague', 'siege'], ['warband', 'fog'], ['warband', 'bloodmoon']];
const omenPair = (a, b) => a !== b && OMEN_PAIRS.some((p) => p.includes(a) && p.includes(b));

// zwei Ereignisse zu einem verbinden: Faktoren multiplizieren, Rollen schneiden, Gewichte und Deckel zusammenlegen
function combineEvents(a, b) {
  const out = Object.assign({}, a, b);
  for (const k of ['gold', 'tempo', 'recover', 'count', 'hpMul']) {
    if (a[k] !== undefined || b[k] !== undefined) out[k] = (a[k] !== undefined ? a[k] : 1) * (b[k] !== undefined ? b[k] : 1);
  }
  out.keepsRoster = !!(a.keepsRoster && b.keepsRoster);
  out.bounty = !!(a.bounty || b.bounty);
  out.champions = !!(a.champions || b.champions);
  out.captain = !!(a.captain || b.captain);
  delete out.ng;
  if (a.roles && b.roles) out.roles = a.roles.filter((r) => b.roles.includes(r));
  else out.roles = a.roles || b.roles;
  out.weights = Object.assign({}, a.weights, b.weights);
  out.capsAdd = Object.assign({}, a.capsAdd);
  for (const r in b.capsAdd || {}) out.capsAdd[r] = (out.capsAdd[r] || 0) + b.capsAdd[r];
  out.diff = a.diff && b.diff ? (D) => b.diff(a.diff(D)) : a.diff || b.diff;
  delete out.score;      // Belohnungen zahlt waveCleared je Ereignis einzeln
  return out;
}
const comboCache = {};

// aktives Ereignis der laufenden Welle (oder null); beim Doppelten Omen beide verbunden
const waveEvent = (g) => {
  if (!g.event) return null;
  if (!g.event2) return WAVE_EVENTS[g.event];
  const key = g.event + '+' + g.event2;
  return comboCache[key] || (comboCache[key] = combineEvents(WAVE_EVENTS[g.event], WAVE_EVENTS[g.event2]));
};
// IDs der aktiven Ereignisse (0–2) und ob ein bestimmtes darunter ist
const eventIds = (g) => (g.event ? (g.event2 ? [g.event, g.event2] : [g.event]) : []);
const hasEvent = (g, id) => !!id && (g.event === id || g.event2 === id);
// Zahlenwert des aktiven Ereignisses, sonst def
const eventMod = (g, key, def = 1) => { const ev = waveEvent(g); return ev && ev[key] !== undefined ? ev[key] : def; };

// führt Welle n einen neuen Gegnertyp ein? Dann nur Ereignisse, die alle Rollen zulassen
function introducesType(n) {
  const pool = wavePool(n);
  return ROLES.some((r) => pool[r].some((x) => introWave(x.type) === n));
}

// nächstes Ereignis aus dem gemischten Beutel (eventAllowed in js/incidents.js: Wette, Goldrausch)
function drawEvent(g, rosterOnly, n) {
  if (!g.eventBag.length) {
    g.eventBag = EVENT_IDS.slice();
    for (let i = g.eventBag.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [g.eventBag[i], g.eventBag[j]] = [g.eventBag[j], g.eventBag[i]];
    }
  }
  const ok = (id) => (!rosterOnly || WAVE_EVENTS[id].keepsRoster) && eventAllowed(id, n, g);
  const i = g.eventBag.findIndex(ok);
  if (i < 0) return pick(EVENT_IDS.filter(ok));
  return g.eventBag.splice(i, 1)[0];
}

/**
 * Ereignis für Welle n: Ruinen und Champion-Wellen nie, nie zweimal hintereinander.
 * Welle 6–20 je Stufe (NG_PLUS[n].waves): Normal klassisch genau eines je Reich (Abschnittswelle 3 zur Hälfte,
 * sonst 4); Hart und Albtraum in Abschnittswelle 2–4 je eventRate, höchstens eventMax je Reich, mindestens eines
 * (spätestens Abschnittswelle 4). Ab Welle 21: eventHell je Welle. Fluch Dunkle Omen: doppelt so oft (höchstens 90 %).
 */
function pickEvent(n, g) {
  const W = runTier().waves, omens = curseV('omens');
  // Endloser Abstieg ab Kreis II (ruinEvents): auch die Ruinen kennen Ereignisse, ab ihrer zweiten Welle
  if ((n <= 5 && !(W.ruinEvents && n >= 2)) || n % 5 === 0 || g.eventWave === n - 1) return null;
  let chance;
  if (n <= 20) {
    const b = biomeFor(n), k = n - realmFrom(b), had = g.eventCount[b.id] || 0;
    if (had >= W.eventMax) return null;
    if (!W.eventRate) chance = k === 2 ? 1 - 0.5 / omens : k === 3 ? 1 : 0;
    else if (k < 1 || k > 3) return null;
    else chance = k === 3 && !had ? 1 : Math.min(0.9, W.eventRate * omens);
  } else chance = Math.min(0.9, W.eventHell * omens);
  if (Math.random() >= chance) return null;
  return drawEvent(g, introducesType(n), n);
}

// Doppeltes Omen: Partner zum Ereignis id (Albtraum ab Welle 21, Anteil W.omen; Endloser Abstieg in Traum-Kreisen
// ab V und im Aschentraum in jedem Reich, Anteil W.omenAll) oder null
function pickOmen2(n, g, id) {
  const W = runTier().waves, all = W.omenAll > 0, chance = all ? W.omenAll : W.omen;
  if ((!all && n <= 20) || !chance || Math.random() >= chance) return null;
  const ro = introducesType(n);
  const mates = EVENT_IDS.filter((x) => omenPair(id, x) && (!ro || WAVE_EVENTS[x].keepsRoster) && eventAllowed(x, n, g));
  if (!mates.length) return null;
  const inBag = mates.filter((x) => g.eventBag.includes(x));
  const mate = pick(inBag.length ? inBag : mates);
  const i = g.eventBag.indexOf(mate);
  if (i >= 0) g.eventBag.splice(i, 1);
  return mate;
}

/* ---------- Mischung: Streuung und Wellenthema ----------
   Ab Welle 3 werden die Rollengewichte je Welle gestreut (NG_PLUS[n].waves.jitter). Ab Welle 6 kann eine Welle
   ein Thema tragen: Rudel = eine Rolle ×2,5 (Deckel +2, Überschuss gedeckelter Rollen geht an sie),
   Streuner = 1–3 Gegner aus früheren Reichen dieses Laufs. */
const THEMES = ['ordinary', 'pack', 'strays'];
const THEME = { pack: 2.5, packCaps: 2, strays: [1, 3], jitterFrom: 3, from: 6 };

function pickTheme(n, ev) {
  if (ev && (ev.roles || ev.duel || ev.tribunal)) return 'ordinary';
  // Rudelzeit (Heimsuchung, js/hauntings.js): ab der zweiten Welle des Reichs immer ein Rudel – auch in den Ruinen
  if (hauntOn('packtime') && n - realmFrom(biomeFor(n)) >= 1) return 'pack';
  if (n < THEME.from) return 'ordinary';
  const r = Math.random();
  if (n > 20) return r < 0.35 ? 'pack' : 'ordinary';       // in der Hölle mischen sich die Reiche ohnehin
  return r < 0.6 ? 'ordinary' : r < 0.85 ? 'pack' : 'strays';
}

/* ---------- Formationen: Spawn-Muster der Welle (gelesen in spawnNext, js/game.js) ----------
   trickle = einer nach dem anderen, Seite nach spawnBias · twin = Doppelportal, je zwei zugleich links und rechts
   surge = Sturmflut, Stöße zu drei mit Pause · flank = erste Hälfte von einer Seite, dann von der anderen
   ambush = Hinterhalt, jeder vierte hinter dem Barbaren (nur Hart und Albtraum, NG_PLUS[n].waves.formations) */
const FORMATIONS = ['trickle', 'twin', 'surge', 'flank', 'ambush'];
const FORM = { from: 3, twinDelay: 1.6, surge: 3, surgeGap: 0.3, surgeRest: 3, ambushEvery: 4, ambushMin: 260, ambushWarn: 0.4 };

function pickFormation(n, ev, ng) {
  if (n < FORM.from || (ev && (ev.duel || ev.tribunal))) return 'trickle';
  return pickWeighted(tierRow(ng).waves.formations);
}

function buildWave(n, ev = null, ng = 0, theme = 'ordinary') {
  const D = hauntDiff(waveDifficulty(n, ng));   // Heimsuchungen: Fürstenblut hebt die Champion-Chance
  const hell = n > 20;
  const src = () => (hell ? pick(pathRealms()) : biomeFor(n));

  // Schattentribunal: die drei anderen Barbaren als Schatten, ohne Horde (tribunalTick in js/shadow.js lässt sie ein)
  if (ev && ev.tribunal) return tribunalEntries(g);
  // Duell: ein einzelner, besonders zäher Champion
  if (ev && ev.duel) {
    const type = src().roster[pick(['guard', 'heavy'])];
    return [{ type, elite: true, hpMul: ev.hpMul, affixes: rollAffixes(type, ng) }];
  }

  const pool = wavePool(n);
  // Hatz (nur Springer): ohne Gipfelharpyien – zu viele Flieger auf einmal. Im Frostpass hetzen dafür die Springer
  // der Reiche, die dieser Durchgang schon hinter sich hat
  if (ev && ev.roles && ev.roles.length === 1 && ev.roles[0] === 'lunger') {
    pool.lunger = pool.lunger.filter((x) => x.type !== 'harpy');
    if (!pool.lunger.length) {
      const order = realmOrder(), here = order.indexOf(biomeFor(n).id);
      const earlier = order.slice(0, Math.max(1, here)).map((id) => BIOME[id]).filter((b) => b.roster.lunger !== 'harpy');
      pool.lunger = (earlier.length ? earlier : [BIOME.ruins]).map((b) => ({ type: b.roster.lunger, w: 1 }));
    }
  }
  const base = Object.assign(
    hell ? { lunger: 0.32, guard: 0.26, ranged: 0.2, heavy: 0.22 } : { lunger: 0.4, guard: 0.25, ranged: 0.2, heavy: 0.15 },
    ev && ev.weights);
  const allowed = (r) => !ev || !ev.roles || ev.roles.includes(r);
  const weights = {};
  const j = n >= THEME.jitterFrom ? tierRow(ng).waves.jitter : 0;    // Streuung je Stufe
  for (const r of ROLES) if (pool[r].length && allowed(r)) weights[r] = base[r] * (j ? rand(1 - j, 1 + j) : 1);
  const caps = hell
    ? { ranged: 4 + Math.floor((n - 21) / 5), heavy: 3 + Math.floor((n - 21) / 5) }
    : { ranged: 2 + Math.floor(n / 8), heavy: 1 + Math.floor((n - 1) / 7) };
  if (ev && ev.capsAdd) for (const r in ev.capsAdd) caps[r] += ev.capsAdd[r];
  if (hauntOn('giants')) caps.heavy += 1;   // Kolossnacht (Heimsuchung): ein Schwergewicht mehr zugleich
  // Rudel: eine Rolle beherrscht die Welle (gedeckelte Rollen bekommen einen höheren Deckel)
  const packRole = theme === 'pack' ? pick(Object.keys(weights)) : null;
  if (packRole) {
    weights[packRole] *= THEME.pack;
    if (caps[packRole] !== undefined) caps[packRole] += THEME.packCaps;
  }
  const counts = { lunger: 0, guard: 0, ranged: 0, heavy: 0 };
  const capped = (r) => caps[r] !== undefined && counts[r] >= caps[r];
  // Ausweichrolle, wenn die gewürfelte gedeckelt ist: im Rudel dessen Rolle, sonst wie bisher die erste freie
  const spare = (r) => (packRole && !capped(packRole) ? packRole : Object.keys(weights).find((k) => !capped(k)) || r);
  // Champions-Nacht im Albtraum (und im Abstieg ab Kreis III): nur 40 % statt der Hälfte (waves.champCount der Stufe)
  // Bluteid „Horde“ (js/vows.js): mehr Gegner
  const V = activeVow();
  const total = Math.round(D.count * (ev && ev.count ? ev.count : 1) * (ev && ev.champions ? tierRow(ng).waves.champCount || 1 : 1) * (V && V.count ? V.count : 1));
  const list = [];

  // neu freigeschaltete Typen tauchen garantiert auf (sofern das Ereignis ihre Rolle zulässt)
  for (const r of ROLES) if (allowed(r)) for (const x of pool[r]) if (introWave(x.type) === n) { list.push(x.type); counts[r]++; }
  const intros = list.length;

  while (list.length < total) {
    let r = pickWeighted(weights);
    if (capped(r)) r = spare(r);
    counts[r]++;
    list.push(pickFrom(pool[r]));
  }

  // Streuner: Gegner derselben Rolle aus Reichen, die dieser Durchgang schon hinter sich hat (Pfad der Portale)
  if (theme === 'strays') {
    const order = realmOrder(), earlier = order.slice(0, order.indexOf(biomeFor(n).id)).map((id) => BIOME[id]);
    const idx = [];
    for (let i = intros; i < list.length; i++) idx.push(i);
    const m = Math.min(idx.length, THEME.strays[0] + ((Math.random() * (THEME.strays[1] - THEME.strays[0] + 1)) | 0));
    for (let s = 0; s < m && earlier.length; s++) {
      const i = idx.splice((Math.random() * idx.length) | 0, 1)[0];
      list[i] = pick(earlier).roster[ENEMY_TYPES[list[i]].role];
    }
  }

  // mischen, aber mit zwei leichten Gegnern (Springern) beginnen
  for (let i = list.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [list[i], list[j]] = [list[j], list[i]];
  }
  const easy = [];
  for (let i = 0; i < list.length && easy.length < 2;) {
    if (ENEMY_TYPES[list[i]].role === 'lunger') easy.push(list.splice(i, 1)[0]);
    else i++;
  }
  const hpMul = ev && ev.hpMul ? ev.hpMul : 1;
  const queue = easy.map((type) => ({ type, elite: false, hpMul }))
    .concat(list.map((type) => ({ type, elite: Math.random() < D.elite, hpMul })));
  // Mindestzahl an Champions (waves.champMin ab Welle champFrom; Normal: einer ab Welle 6, vor Welle 21 gibt es dort
  // sonst keine): fehlen welche, werden zufällige gewöhnliche Gegner nach den zwei leichten Springern zu Champions
  const W = tierRow(ng).waves;
  if (W.champMin && n >= W.champFrom) {
    const plain = [];
    for (let i = easy.length; i < queue.length; i++) if (!queue[i].elite) plain.push(queue[i]);
    let need = W.champMin - (queue.length - easy.length - plain.length);
    while (need-- > 0 && plain.length) plain.splice((Math.random() * plain.length) | 0, 1)[0].elite = true;
  }
  // Bluteid „Fürsten“ (js/vows.js): weitere Champions unter den gewöhnlichen Gegnern nach den zwei leichten Springern
  if (V && V.champ) {
    const plain = [];
    for (let i = easy.length; i < queue.length; i++) if (!queue[i].elite) plain.push(queue[i]);
    for (let k = 0; k < V.champ && plain.length; k++) plain.splice((Math.random() * plain.length) | 0, 1)[0].elite = true;
  }
  if (ev && ev.champions) for (const q of queue) q.elite = true;   // Champions-Nacht: alle Gegner sind Champions
  for (const q of queue) if (q.elite) q.affixes = rollAffixes(q.type, ng);

  // Kopfgeld: ein markierter Springer mitten in der Welle
  if (ev && ev.bounty) queue.splice(Math.floor(queue.length / 2), 0, { type: src().roster.lunger, elite: false, bounty: true });
  // Abschnitts-Finale: kein Champion mehr – nach dieser Welle wartet der Boss (js/bosses.js)
  return queue;
}

// Reihum statt gewürfelt: kein Zufall (der Lauf bleibt reproduzierbar), aber nie zweimal dieselbe Zeile hintereinander.
// Der Startpunkt wandert mit der Zahl der Läufe aus dem Buch der Gefallenen; je Vorrat (pool) ein eigener Zähler.
// Auch für die Zeile im Todesbild (pickOverLine in js/game.js).
const ROTA = { base: null, at: {} };
function rotaNext(pool, n) {
  if (ROTA.base === null) ROTA.base = Stats.data.c.runs | 0;
  const i = ROTA.at[pool] = pool in ROTA.at ? ROTA.at[pool] + 1 : ROTA.base;
  return n > 0 ? i % n : 0;
}

// Sprüche eines Reichs je Gesicht der Stufe (look, js/config.js): Aschenacht, Baals Traum, im Aschentraum beide
function waveLines(id, look = runTier().look) {
  if (!look) return tr('lines.' + id);
  const ash = look === 1 || look === 3 ? tr('lines.' + id + '.ash') : [];
  return look >= 2 ? ash.concat(tr('lines.' + id + '.dream')) : ash;
}

function waveHint(n) { return waveHintFn(n)(); }
// dieselbe Wahl als Funktion: die Zeile ist einmal gewählt (Rotation), der Text folgt der Sprache (Banner, js/game.js)
function waveHintFn(n) {
  const b = biomeFor(n), k = n - realmFrom(b);
  // Wer eine Stufe erreicht hat (Hart, Albtraum, im Abstieg ab Kreis II), kennt die Lernhinweise: in den Ruinen entfallen sie,
  // in den übrigen Reichen bleibt nur der erste – die Abschnittswellen 2 und 3 gehören dann den Sprüchen der Stufe
  const look = runTier().look, known = look >= 1;
  if (n === 9 && !known) return () => tr('hint.9');
  if (n % 5 === 0) return () => tr('hint.boss.' + b.id);    // der Boss kündigt sich an
  if (b.id === 'ruins' && k <= 3 && !known) return () => tr('hint.' + n);
  if (b.id !== 'ruins' && k <= (known ? 0 : 2)) return () => tr('hint.' + b.id + '.' + (k + 1));
  const i = rotaNext('lines.' + b.id + '.' + look, waveLines(b.id).length);
  return () => { const lines = waveLines(b.id, look); return lines[i % lines.length]; };
}
