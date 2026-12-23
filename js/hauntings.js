'use strict';

/* =========================================================
   Heimsuchungen je Reich (Blutadel, ab v0.9.4) – Konzept: docs/blutadel.md §4 und §6

   Ab Hart trägt jedes Tor beim Würfeln des Angebots (summonMerchant, rerollGates in js/game.js) eine Heimsuchung:
   eine Regel für alle Wellen des Reichs dahinter, nie im Bosskampf. Das Tor zeigt Siegel, Name und 1–3 Schädel
   (Gefahr), am Tor die Kurzbeschreibung. Lohn: Gold und Punkte + HAUNT.pay[Gefahr] (mehrere addieren sich).
   Wie viele: NG_PLUS[n].haunts je Tor in die mittleren Reiche und die Hölle, hauntRuins je Tor in die Ruinen
   (Hart: Ruinen ohne – die Atempause; Albtraum: alle fünf, die der Ruinen zeigt das Tor beim NG+-Start).
   Endloser Abstieg ab Kreis IV: zwei je Reich, eine in den Ruinen, ab Kreis VIII je Tor mindestens eine mit Gefahr ≥ 2.
   Die Heimsuchung gehört zum Tor: ein Trugportal lügt nur über das Reich, der Knochenwürfel würfelt sie mit neu.
   Ausgeschlossen ist, was die Stufe ohnehin bringt (excl: Blitzschlag, Aschegänger).

   Eintrag: col = Farbe, sig = Siegel (5 × 5 wie AFFIXES), danger = Gefahr 1–3, excl(T) = auf dieser Stufe nicht,
   diff(D) = Änderung an den Wellenwerten (waveDifficulty, in startWave und buildWave). Die übrigen Regeln lesen
   hauntOn(id) an ihren Stellen (Konstruktor Enemy, leaveRemains, Blitztakt, damagePlayer, buildWave, pickTheme,
   waveCleared, killEnemy, captainEntries, Zorn der Schwergewichte, startWave).
   Zustand: g.haunt = { realm, ids } – gesetzt in passGate, gezählt und geräumt in bossCleared.
   Texte: haunt.<id>.name / .desc in js/i18n.js. ?haunt=<id>[,<id>] legt sie für jedes Tor (und das erste Reich) fest.
   ========================================================= */

// pay = Lohn je Gefahrenstufe, plates = Gepanzert-Platten der Schildträger (Eisenhaut), restless = Chance auf ein Aschehäufchen, ranks = Dichte Reihen (alive mehr, Spawnabstand ×),
// thirst = Heilung × angerichteter Schaden (Blutdurst), lords = Champion-Chance (Fürstenblut), giants = Zorn unter diesem
// Lebensanteil (Kolossnacht), crimson = rote Hiebe (Rote Stunde), moonKill = Kill-Heilung (Mondlose Nacht),
// ashfall = Aschenregen (alle every s n[0]–n[1] Glutflecken, warn s Ankündigung, life s Brenndauer, spread = Streuung)
const HAUNT = {
  pay: [0, 0.15, 0.3, 0.5], plates: 2,
  restless: 0.3, ranks: { alive: 2, spawn: 0.8 }, thirst: 0.25, lords: 0.15, giants: 0.5, crimson: 0.15, moonKill: 3,
  ashfall: { every: 7, first: 4, n: [2, 3], warn: 1.0, life: 3, spread: 260, gap: 60 },
};

const HAUNTS = {
  // Eisenhaut: alle Schildträger tragen zwei Gepanzert-Platten (Tritt bricht sie, ironcladHit)
  ironskin: { col: '#a8bcd8', danger: 1, sig: ['xxxxx', 'x.x.x', 'xxxxx', 'x.x.x', '.xxx.'] },
  // Ruhelose Tote: Aschegänger wie in der Aschenacht
  restless: { col: '#ffb35a', danger: 1, sig: ['.xxx.', 'x.x.x', 'xxxxx', '.x.x.', 'x...x'], excl: (T) => T.ashen > 0 },
  // Gewitterhimmel: Blitzschlag wie in der Aschenacht
  stormsky: { col: '#c8e0ff', danger: 1, sig: ['...xx', '..xx.', '.xxxx', '..xx.', '.x...'], excl: (T) => !!T.bolts },
  // Dichte Reihen: mehr Gegner zugleich, schnellerer Nachschub
  ranks: { col: '#d8c8a0', danger: 2, sig: ['x.x.x', 'x.x.x', 'x.x.x', 'x.x.x', 'xxxxx'],
    diff: (D) => ({ ...D, maxAlive: D.maxAlive + HAUNT.ranks.alive, spawn: D.spawn * HAUNT.ranks.spawn }) },
  // Blutdurst: Gegner heilen sich am Schaden, den sie anrichten
  bloodthirst: { col: '#e8283c', danger: 2, sig: ['..x..', '.xxx.', 'xxxxx', 'xxxxx', '.xxx.'] },
  // Fürstenblut: mehr Champions, der Hauptmann trägt ein Affix mehr
  lordsblood: { col: '#ffd34a', danger: 2, sig: ['x.x.x', 'xxxxx', '.....', 'xxxxx', '.xxx.'],
    diff: (D) => ({ ...D, elite: Math.min(0.6, D.elite + HAUNT.lords) }) },
  // Kolossnacht: ein Schwergewicht mehr zugleich, Zorn schon ab der Hälfte
  giants: { col: '#c87a4a', danger: 2, sig: ['.xxx.', 'xxxxx', 'x.x.x', 'xxxxx', 'x...x'] },
  // Aschenregen: angekündigte Glutflecken fallen vom Himmel
  ashfall: { col: '#ff7a2a', danger: 2, sig: ['x..x.', '.x..x', 'x..x.', '.....', 'xxxxx'] },
  // Rote Stunde: mehr rote (unblockbare) Hiebe
  crimson: { col: '#ff3a4a', danger: 2, sig: ['.xxx.', 'x...x', 'x.x.x', 'x...x', '.xxx.'],
    diff: (D) => ({ ...D, unblock: D.unblock + HAUNT.crimson }) },
  // Mondlose Nacht: keine Heilung nach der Welle, dafür mehr Heilung je Kill
  moonless: { col: '#8a8ab8', danger: 3, sig: ['.xxx.', 'x...x', 'x...x', 'x...x', '.xxx.'] },
  // Rudelzeit: jede Welle ab der zweiten des Reichs ist ein Rudel
  packtime: { col: '#b8a07a', danger: 3, sig: ['x...x', 'xx.xx', 'x.x.x', '.xxx.', '..x..'] },
  // Kriegszug: die Leibgarde kommt sicher, der feste Hauptmann dazu
  warpath: { col: '#c0182a', danger: 3, sig: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'] },
};
const HAUNT_IDS = Object.keys(HAUNTS);
// Regeltext einer Heimsuchung (Tor, Banner, Pause, Status) mit den Zahlen aus HAUNT
const HAUNT_ARGS = {
  ironskin: () => ({ n: fmtInt(HAUNT.plates) }),
  restless: () => ({ n: fmtInt(HAUNT.restless * 100) }),
  ranks: () => ({ n: fmtInt(HAUNT.ranks.alive), k: fmtInt((1 - HAUNT.ranks.spawn) * 100) }),
  bloodthirst: () => ({ n: fmtInt(HAUNT.thirst * 100) }),
  lordsblood: () => ({ n: fmtInt(HAUNT.lords * 100) }),
  giants: () => ({ n: fmtInt(HAUNT.giants * 100) }),
  ashfall: () => ({ s: fmtInt(HAUNT.ashfall.every), k: fmtInt(HAUNT.ashfall.life) }),
  crimson: () => ({ n: fmtInt(HAUNT.crimson * 100) }),
  moonless: () => ({ n: fmtInt(HAUNT.moonKill * (runTier().leech || 1)) }),   // wie killEnemy: die Stufe mindert
};
const hauntDesc = (id) => tr('haunt.' + id + '.desc', HAUNT_ARGS[id] ? HAUNT_ARGS[id]() : undefined);

// aktive Heimsuchungen: nur in den Wellen des heimgesuchten Reichs, nie im Bosskampf
// (g fehlt beim Laden von js/game.js, wo waveDifficulty schon läuft – daher try)
const NO_HAUNTS = [];
function hauntIds() {
  try {
    const H = g.haunt;
    if (!H || g.stage !== 'wave' || g.boss || g.wave < 1 || biomeFor(g.wave).id !== H.realm) return NO_HAUNTS;
    return H.ids;
  } catch (e) { return NO_HAUNTS; }
}
const hauntOn = (id) => hauntIds().includes(id);
// Wellenwerte unter den aktiven Heimsuchungen
function hauntDiff(D) {
  for (const id of hauntIds()) if (HAUNTS[id].diff) D = HAUNTS[id].diff(D);
  return D;
}
// Lohnfaktor auf Gold und Punkte
const hauntPayOf = (ids) => 1 + (ids || []).reduce((s, id) => s + HAUNT.pay[HAUNTS[id].danger], 0);
const hauntPay = () => hauntPayOf(hauntIds());
const hauntDanger = (ids) => (ids || []).reduce((m, id) => Math.max(m, HAUNTS[id].danger), 0);

// Heimsuchungen für die n Tore eines Angebots auf Platz ns (je Tor eine Liste, sonst leer).
// Innerhalb eines Tors nie zweimal dieselbe, zwei Tore möglichst verschieden; hauntDire: je Tor mindestens eine mit Gefahr ≥ 2
function rollGateHaunts(ns, n) {
  const T = runTier();
  const k = START_HAUNT ? START_HAUNT.length : ns <= 0 ? T.hauntRuins || 0 : T.haunts || 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    if (START_HAUNT) { out.push(START_HAUNT.slice()); continue; }
    const pool = HAUNT_IDS.filter((id) => !(HAUNTS[id].excl && HAUNTS[id].excl(T)));
    const taken = out.flat();
    // frische zuerst (nicht schon am anderen Tor), sonst zufällig
    const order = pool.map((id) => [Math.random() + (taken.includes(id) ? 1 : 0), id]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    let pick = order.slice(0, Math.min(k, order.length));
    if (T.hauntDire && pick.length && hauntDanger(pick) < 2) {
      const dire = order.find((id) => HAUNTS[id].danger >= 2 && !pick.includes(id));
      if (dire) pick[pick.length - 1] = dire;
    }
    out.push(pick);
  }
  return out;
}

// Angebot ohne passende Heimsuchungen (älterer Runenstein, Dev.offer): nachwürfeln
function ensureGateHaunts(off) {
  if (!Array.isArray(off.haunts) || off.haunts.length !== off.list.length) off.haunts = rollGateHaunts(off.ns, off.list.length);
  return off.haunts;
}

/* ---------- Aschenregen: angekündigte Glutflecken (Hazard 'ashfall' → Glutfleck 'ember') ---------- */
// startWave: Takt zurücksetzen
function hauntWaveStart(g) {
  g.ashfallT = HAUNT.ashfall.first;
}
// je Schritt in der Welle (nach dem Intro, js/game.js updateWorld)
function hauntTick(g, dt) {
  if (!hauntOn('ashfall') || g.player.dead || g.waveIntroT > 0 || g.gate) return;
  g.ashfallT -= dt;
  if (g.ashfallT > 0) return;
  const A = HAUNT.ashfall, p = g.player;
  g.ashfallT = A.every;
  const view = (x) => clamp(x, Math.max(Arena.l + 30, g.cam.x + 30), Math.min(Arena.r - 30, g.cam.x + VIEW_W - 30));
  const xs = [view(p.x + rand(-30, 30))];
  const n = A.n[0] + ((Math.random() * (A.n[1] - A.n[0] + 1)) | 0);
  for (let tries = 0; xs.length < n && tries < 20; tries++) {
    const x = view(p.x + rand(-A.spread, A.spread));
    if (xs.every((o) => Math.abs(o - x) > AFFIX.blazing.w + A.gap)) xs.push(x);
  }
  for (const x of xs) g.hazards.push({ kind: 'ashfall', x, t: 0 });
  Sfx.ashCrackle();
}
// Hazard 'ashfall' (updateHazards, js/traits.js): nach der Ankündigung wird daraus ein Glutfleck
function updateAshfall(g, h) {
  if (h.t < HAUNT.ashfall.warn) return;
  h.dead = true;
  g.hazards.push({ kind: 'ember', x: h.x, t: 0, life: HAUNT.ashfall.life, src: null });
  fxBurst(g, h.x, GROUND_Y - 6, { n: 22, jx: AFFIX.blazing.w / 2, colors: ['#ffe080', '#ff9a3a', '#ff4a1a', '#5a4a48'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 220], life: [0.3, 0.7], size: [1, 2.6], grav: 500, add: true });
  Sfx.burn();
}

/* ---------- Kriegszug: die Leibgarde kommt sicher (einmal je Reich) ----------
   Zielwelle: Abschnittswelle 2 (mit zwei Hauptleuten je Reich: 3). Steht dort der Schatten oder das Tribunal,
   rückt sie weiter; braucht der feste Hauptmann die Welle (captainLast), weicht sie ihm – notfalls bis zur letzten.
   g.warpathDone[reich] wird in startWave gesetzt, in rollDream geräumt. */
function warpathDue(n, shadow, tribunal) {
  if (!hauntOn('warpath')) return false;
  const b = biomeFor(n);
  if ((g.warpathDone || {})[b.id]) return false;
  const k = n - realmFrom(b), last = k >= 4;
  const aim = (runTier().captains || 0) >= 2 ? 2 : 1;
  if (k < aim || tribunal) return false;
  if (shadow || (!last && captainLast(n))) return false;
  return true;
}

// bossCleared (js/game.js): der Herr des heimgesuchten Reichs ist gefallen – Zählung (Buch der Gefallenen) und Ruhmestaten
function hauntCleared(g, bossId) {
  const H = g.haunt;
  g.haunt = null;
  if (!H || H.realm !== bossId || !H.ids.length) return;
  for (const id of H.ids) Stats.haunt(id);
  Deeds.on('haunt', { danger: hauntDanger(H.ids) });
}

// Blutdurst: ein Gegner, der dem Barbaren n Leben genommen hat (Hieb, Schuss, geblockter Restschaden), heilt sich anteilig
function hauntThirst(g, e, n) {
  if (!(e instanceof Enemy) || e.dead || !(n > 0) || !hauntOn('bloodthirst')) return;
  vampHeal(e, g, n * HAUNT.thirst);
}
