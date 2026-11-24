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
  const N = ngOf(ng);
  // steep: in der Stufe Normal steigen die Höllenwellen langsamer an
  const a = Math.min(n, 20) - 1, b = Math.max(0, n - 20) * N.steep;
  return {
    hp: (1 + 0.07 * a) * (1 + 0.14 * b) * N.hp,
    dmg: (1 + 0.05 * a) * (1 + 0.08 * b) * N.dmg,
    speed: Math.min(1.15, 1 + 0.008 * a) * Math.min(1.25, 1 + 0.02 * b) * N.speed,
    count: Math.round((n <= 20 ? 5 + 15 * Math.pow(a / 19, 0.6) : Math.min(40, 20 + 2 * b)) * N.count),
    maxAlive: (n <= 20 ? 6 : 7) + N.alive,            // gleichzeitig auf dem Feld
    attackers: 2 + N.tokens,                          // Angriffs-Token
    spawn: (n <= 20 ? 1.4 - 0.03 * a : Math.max(0.45, 0.83 - 0.04 * b)) * N.spawn,
    // Flüche (Albtraumsegen): Champions-Horde, Rote Klingen
    elite: Math.min(0.6, (n <= 20 ? 0 : 0.12 + 0.03 * (n - 21) * N.steep) + N.elite + (cursed('horde') ? CURSE.horde : 0)),   // Elite-Chance je Gegner
    unblock: (n < 9 ? 0 : n <= 10 ? 0.3 : n <= 15 ? 0.35 : n <= 20 ? 0.4 : 0.5) * N.unblock + (cursed('crimson') ? CURSE.crimson : 0),   // rote Hiebe der Schwergewichte
  };
}

// In welcher Welle ein Gegnertyp zum ersten Mal auftritt
function introWave(type) {
  const b = biomeOfType(type), role = ENEMY_TYPES[type].role;
  if (b.id === 'ruins') return { lunger: 1, guard: 2, ranged: 3, heavy: 4 }[role];
  return realmFrom(b) + { lunger: 0, guard: 0, ranged: 1, heavy: 2 }[role];
}

// Gegnertypen dieser Welle je Rolle: [{ type, w }]; in der Hölle aus allen Abschnitten
function wavePool(n) {
  const cur = biomeFor(n);
  const sources = cur.id === 'hell' ? BIOMES : [cur];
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
   Texte: event.<id>, event.<id>.sub, event.<id>.reward in js/i18n.js */
// Zusätzliche Heilung (Anteil des Lebens) nach jeder überstandenen Ereignis-Welle, zur normalen Wellenheilung hinzu
const EVENT_HEAL = 0.1;

const WAVE_EVENTS = {
  bloodmoon: { keepsRoster: true, gold: 2, tempo: 0.85, recover: 0.8,
    diff: (D) => ({ ...D, speed: D.speed * 1.15, attackers: D.attackers + 1 }) },
  siege: { roles: ['guard', 'ranged'], count: 0.8, capsAdd: { ranged: 2 }, score: 750 },
  hunt: { roles: ['lunger'], count: 1.8, hpMul: 0.7, score: 500,
    diff: (D) => ({ ...D, maxAlive: D.maxAlive + 2, spawn: D.spawn * 0.5 }) },
  duel: { duel: true, hpMul: 2, score: 1000 },
  bounty: { keepsRoster: true, bounty: true },
  fog: { keepsRoster: true, weights: { ranged: 0.35 }, score: 750 },
};
const EVENT_IDS = Object.keys(WAVE_EVENTS);
const BOUNTY = { flee: 0.95, time: 15 };   // Kopfgeld-Ziel: Fluchttempo, Sekunden bis zur Flucht durchs Portal

// aktives Ereignis der laufenden Welle (oder null)
const waveEvent = (g) => (g.event ? WAVE_EVENTS[g.event] : null);
// Zahlenwert des aktiven Ereignisses, sonst def
const eventMod = (g, key, def = 1) => { const ev = waveEvent(g); return ev && ev[key] !== undefined ? ev[key] : def; };

/**
 * Ereignis für Welle n: Ruinen und Champion-Wellen nie. Welle 6–20: genau eines je Abschnitt,
 * in Abschnittswelle 3 (nur Ereignisse, die alle Rollen zulassen – dort kommt das neue Schwergewicht)
 * oder 4. Ab Welle 21: 35 % je Welle, nie zweimal hintereinander. Gezogen aus einem gemischten Beutel.
 */
function pickEvent(n, g) {
  if (n <= 5 || n % 5 === 0) return null;
  const afterEvent = g.eventWave === n - 1;
  let rosterOnly = false;
  if (n <= 20) {
    const k = n - realmFrom(biomeFor(n));
    if (k === 2) {
      if (Math.random() < 0.5 / (cursed('omens') ? CURSE.omens : 1)) return null;   // Fluch Dunkle Omen: häufiger
      rosterOnly = true;
    } else if (k !== 3 || afterEvent) return null;
  } else if (afterEvent || Math.random() >= 0.35 * (cursed('omens') ? CURSE.omens : 1)) return null;

  if (!g.eventBag.length) {
    g.eventBag = EVENT_IDS.slice();
    for (let i = g.eventBag.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [g.eventBag[i], g.eventBag[j]] = [g.eventBag[j], g.eventBag[i]];
    }
  }
  const i = g.eventBag.findIndex((id) => !rosterOnly || WAVE_EVENTS[id].keepsRoster);
  if (i < 0) return pick(EVENT_IDS.filter((id) => WAVE_EVENTS[id].keepsRoster));
  return g.eventBag.splice(i, 1)[0];
}

function buildWave(n, ev = null, ng = 0) {
  const D = waveDifficulty(n, ng);
  const hell = n > 20;
  const src = () => (hell ? pick(BIOMES) : biomeFor(n));

  // Duell: ein einzelner, besonders zäher Champion
  if (ev && ev.duel) return [{ type: src().roster[pick(['guard', 'heavy'])], elite: true, hpMul: ev.hpMul }];

  const pool = wavePool(n);
  const base = Object.assign(
    hell ? { lunger: 0.32, guard: 0.26, ranged: 0.2, heavy: 0.22 } : { lunger: 0.4, guard: 0.25, ranged: 0.2, heavy: 0.15 },
    ev && ev.weights);
  const allowed = (r) => !ev || !ev.roles || ev.roles.includes(r);
  const weights = {};
  for (const r of ROLES) if (pool[r].length && allowed(r)) weights[r] = base[r];
  const caps = hell
    ? { ranged: 4 + Math.floor((n - 21) / 5), heavy: 3 + Math.floor((n - 21) / 5) }
    : { ranged: 2 + Math.floor(n / 8), heavy: 1 + Math.floor((n - 1) / 7) };
  if (ev && ev.capsAdd) for (const r in ev.capsAdd) caps[r] += ev.capsAdd[r];
  const counts = { lunger: 0, guard: 0, ranged: 0, heavy: 0 };
  const capped = (r) => caps[r] !== undefined && counts[r] >= caps[r];
  const total = Math.round(D.count * (ev && ev.count ? ev.count : 1));
  const list = [];

  // neu freigeschaltete Typen tauchen garantiert auf (sofern das Ereignis ihre Rolle zulässt)
  for (const r of ROLES) if (allowed(r)) for (const x of pool[r]) if (introWave(x.type) === n) { list.push(x.type); counts[r]++; }

  while (list.length < total) {
    let r = pickWeighted(weights);
    if (capped(r)) r = Object.keys(weights).find((k) => !capped(k)) || r;
    counts[r]++;
    list.push(pickFrom(pool[r]));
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

  // Kopfgeld: ein markierter Springer mitten in der Welle
  if (ev && ev.bounty) queue.splice(Math.floor(queue.length / 2), 0, { type: src().roster.lunger, elite: false, bounty: true });
  // Abschnitts-Finale: kein Champion mehr – nach dieser Welle wartet der Boss (js/bosses.js)
  return queue;
}

function waveHint(n) {
  const b = biomeFor(n), k = n - realmFrom(b);
  if (n === 9) return tr('hint.9');
  if (n % 5 === 0) return tr('hint.boss.' + b.id);    // der Boss kündigt sich an
  if (b.id === 'ruins' && k <= 3) return tr('hint.' + n);
  if (b.id !== 'ruins' && k <= 2) return tr('hint.' + b.id + '.' + (k + 1));
  const lines = tr('lines.' + b.id);
  return lines[n % lines.length];
}
