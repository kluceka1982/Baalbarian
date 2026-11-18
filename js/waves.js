'use strict';

/* =========================================================
   Wellen: Schwierigkeit, Zusammensetzung, Freischaltung, Hinweise
   Abschnitte siehe js/biomes.js. Welle 1–20 steigt sanft an,
   ab Welle 21 (Höllen-Gemäuer) steil und ohne Ende.
   ========================================================= */

/**
 * Kennwerte einer Welle. a = Fortschritt in Welle 1–20, b = Wellen jenseits der 20.
 * hp/dmg/speed sind Faktoren auf die Grundwerte der Gegner.
 */
function waveDifficulty(n) {
  const a = Math.min(n, 20) - 1, b = Math.max(0, n - 20);
  return {
    hp: (1 + 0.07 * a) * (1 + 0.14 * b),
    dmg: (1 + 0.05 * a) * (1 + 0.08 * b),
    speed: Math.min(1.15, 1 + 0.008 * a) * Math.min(1.25, 1 + 0.02 * b),
    count: n <= 20 ? Math.round(5 + 15 * Math.pow(a / 19, 0.6)) : Math.min(40, 20 + 2 * b),
    maxAlive: n <= 20 ? 6 : n <= 25 ? 7 : 8,          // gleichzeitig auf dem Feld
    attackers: n <= 25 ? 2 : 3,                       // Angriffs-Token
    spawn: n <= 20 ? 1.4 - 0.03 * a : Math.max(0.45, 0.83 - 0.04 * b),
    elite: n <= 20 ? 0 : Math.min(0.5, 0.12 + 0.03 * (n - 21)),   // Elite-Chance je Gegner
    unblock: n < 9 ? 0 : n <= 10 ? 0.3 : n <= 15 ? 0.35 : n <= 20 ? 0.4 : 0.5,   // rote Hiebe der Schwergewichte
  };
}

// In welcher Welle ein Gegnertyp zum ersten Mal auftritt
function introWave(type) {
  const b = biomeOfType(type), role = ENEMY_TYPES[type].role;
  if (b.id === 'ruins') return { lunger: 1, guard: 2, ranged: 3, heavy: 4 }[role];
  return b.from + { lunger: 0, guard: 0, ranged: 1, heavy: 2 }[role];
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

function buildWave(n) {
  const D = waveDifficulty(n);
  const hell = n > 20;
  const pool = wavePool(n);
  const base = hell ? { lunger: 0.32, guard: 0.26, ranged: 0.2, heavy: 0.22 } : { lunger: 0.4, guard: 0.25, ranged: 0.2, heavy: 0.15 };
  const weights = {};
  for (const r of ROLES) if (pool[r].length) weights[r] = base[r];
  const caps = hell
    ? { ranged: 4 + Math.floor((n - 21) / 5), heavy: 3 + Math.floor((n - 21) / 5) }
    : { ranged: 2 + Math.floor(n / 8), heavy: 1 + Math.floor((n - 1) / 7) };
  const counts = { lunger: 0, guard: 0, ranged: 0, heavy: 0 };
  const list = [];

  // neu freigeschaltete Typen tauchen garantiert auf
  for (const r of ROLES) for (const x of pool[r]) if (introWave(x.type) === n) { list.push(x.type); counts[r]++; }

  while (list.length < D.count) {
    let r = pickWeighted(weights);
    if (caps[r] !== undefined && counts[r] >= caps[r]) r = 'lunger';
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
  const queue = easy.map((type) => ({ type, elite: false }))
    .concat(list.map((type) => ({ type, elite: Math.random() < D.elite })));

  // Abschnitts-Finale: Champion(s) zum Schluss
  if (n % 5 === 0) {
    if (!hell) queue.push({ type: biomeFor(n).roster.heavy, elite: true });
    else {
      const heavies = BIOMES.map((b) => b.roster.heavy);
      for (let i = 0; i < 1 + Math.floor((n - 20) / 10); i++) queue.push({ type: pick(heavies), elite: true });
    }
  }
  return queue;
}

function spawnInterval(n) {
  return waveDifficulty(n).spawn;
}

function waveHint(n) {
  const b = biomeFor(n), k = n - b.from;
  if (n === 9) return tr('hint.9');
  if (n % 5 === 0) return n <= 20 ? tr('hint.champion.' + b.id) : tr('hint.horde');
  if (b.id === 'ruins' && k <= 3) return tr('hint.' + n);
  if (b.id !== 'ruins' && k <= 2) return tr('hint.' + b.id + '.' + (k + 1));
  const lines = tr('lines.' + b.id);
  return lines[n % lines.length];
}
