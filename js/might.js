'use strict';

/* =========================================================
   Blutmaß (Blutadel, docs/blutadel.md §5): eine unsichtbare Wertung, wie stark der Barbar ist.
   P = Segen-Stufen (seltene doppelt) + Warenstufen (starke Waren nach gearW gewichtet) + (Lebensmaximum − Startwert) / hpPer.
   P_ref = Erwartung je Stufe bzw. Kreis und Welle (aus dem Code geschätzt: Pflicht-Segen, seltene Segen nach den
   Bossen, Warenkäufe aus dem Gold je Durchgang; echte Läufe aus dem Erbe justieren nur noch die Zahlen).
   Überschuss E = P − P_ref ergibt Faktoren für Wellen und Bosse (gedeckelt, nie unter 1).
   Wellen (Paket 6): startWave legt die Faktoren auf g.diff (Might.wave) – gewöhnliche Gegner und Gefahren voll,
   Sondergegner (Champions, Schwergewichte, Hauptleute, Schatten) nur mit dem Anteil special (Might.cut).
   Bosse (Paket 7): startBoss gibt die Faktoren dem Boss-Konstruktor (Leben bossHp, Schaden wie die Wellen);
   ihr Gefolge bleibt ohne Blutmaß. Gemessen wird bei jedem Wellen- und Bossstart (g.might); mit ?dev=1 kommt jeder
   Messpunkt ins Protokoll (baalbarian.might, Ringpuffer), das das Dev-Menü (Reiter „Blutmaß“) als JSON exportiert.
   ?might=N setzt P fest (Testlauf).
   ========================================================= */

const MIGHT = {
  // Blutarena: Stufe → [Start in Welle 1, + je Welle]; Normal hat keine Erwartung.
  // Seit v0.9.7 geschätzt für die seltenere Segenswahl (jede zweite Welle und vor dem Boss, keine Zusatzwahl aus
  // Kopfgeld und Wette, Blutreliquie einmal je Besuch, teurere Waren) – echte Erbe-Läufe (?dev=1) justieren nach
  ref: { 1: [48, 2.1], 2: [105, 2.3] },
  // Endloser Abstieg: ab Kreis from base, + perCircle je weiteren Kreis, + perWave je Welle (Kreis I: keine Erwartung)
  endless: { from: 2, base: 48, perCircle: 57, perWave: 2.2 },
  wave: { hp: 0.012, hpMax: 2.0, dmg: 0.006, dmgMax: 1.45 },
  boss: { hp: 0.015, hpMax: 2.2 },   // Boss-Schaden wie in den Wellen
  // Endloser Abstieg: die Deckel wachsen je Kreis ab Kreis II um so viel, damit auch Abgrund-Barbaren Gegenwind spüren
  endlessCap: { hp: 0.1, dmg: 0.05, bossHp: 0.15 },
  // starke Waren zählen mehr als eine Stufe (übrige: 1)
  gearW: { hellsteel: 3, bloodpact: 4, wrathcrown: 2, oath: 3, headsman: 2, armor: 1.5 },
  special: 0.5,                      // Anteil des Überschusses für Sondergegner (Champions, Schwergewichte, Hauptleute, Schatten)
  hpPer: 20,                         // so viel zusätzliches Lebensmaximum zählt einen Punkt
  rareW: 2,                          // seltene Segen zählen doppelt
  logMax: 3000,
  store: 'baalbarian.might',
};

const Might = {
  // Bestandteile von P (ohne ?might)
  parts(p) {
    let boons = 0;
    for (const [id, n] of Object.entries(p.mods.stacks || {})) {
      const B = BOONS[id];
      if (!B || B.fallback || !(n > 0)) continue;
      boons += n * (B.rare ? MIGHT.rareW : 1);
    }
    let gear = 0;
    for (const [id, n] of Shop.gearList(p)) gear += n * (MIGHT.gearW[id] || 1);
    const start = p.mods.hpStart > 0 ? p.mods.hpStart : PLAYER.maxHp + ((p.mx && p.mx.hp) || 0);
    const hp = Math.max(0, p.maxHp - start) / MIGHT.hpPer;
    return { boons, gear, hp, total: boons + gear + hp };
  },

  // Erwartung in Welle w des laufenden Durchgangs; null = keine (Normal, Kreis I)
  ref(w = g.wave) {
    const n = Math.max(0, Math.min(LAST_WAVE, w | 0) - 1);
    if (isEndless()) {
      const E = MIGHT.endless;
      return g.circle >= E.from ? E.base + E.perCircle * (g.circle - E.from) + E.perWave * n : null;
    }
    const r = MIGHT.ref[g.ng];
    return r ? r[0] + r[1] * n : null;
  },

  // Faktoren aus dem Überschuss E (null = keine Erwartung → alles ×1)
  factors(E) {
    const W = MIGHT.wave, B = MIGHT.boss, C = MIGHT.endlessCap, e = Math.max(0, E || 0);
    const k = isEndless() ? Math.max(0, (g.circle | 0) - 1) : 0;   // Abstieg: Deckel wachsen je Kreis ab II
    return {
      hp: Math.min(W.hpMax + C.hp * k, 1 + W.hp * e),
      dmg: Math.min(W.dmgMax + C.dmg * k, 1 + W.dmg * e),
      bossHp: Math.min(B.hpMax + C.bossHp * k, 1 + B.hp * e),
    };
  },

  // Kennwerte einer Welle mit dem Blutmaß: Leben und Schaden voll, die Faktoren bleiben für Might.cut am D
  wave(D, m) {
    const f = m.f;
    return { ...D, hp: D.hp * f.hp, dmg: D.dmg * f.dmg, might: { hp: f.hp, dmg: f.dmg } };
  },
  // Sondergegner: nur der Anteil special des Überschusses (1 + (f − 1)·special statt f); ohne Blutmaß am D → 1
  cut(D, key) {
    const f = D && D.might ? D.might[key] : 1;
    return f > 1 ? (1 + (f - 1) * MIGHT.special) / f : 1;
  },
  // Faktor für Sondergegner (Dev-Menü)
  half(f) { return 1 + (f - 1) * MIGHT.special; },

  // vollständige Messung für den laufenden Stand
  read() {
    const parts = this.parts(g.player);
    const forced = START_MIGHT >= 0;
    const P = forced ? START_MIGHT : parts.total;
    const ref = this.ref();
    const E = ref === null ? null : P - ref;
    return { ...parts, P, forced, ref, E, f: this.factors(E) };
  },

  // Wellen- bzw. Bossstart: Messung ablegen, mit ?dev=1 protokollieren
  measure(at) {
    const m = this.read();
    g.might = m;
    if (Dev.on) this.record(m, at);
    return m;
  },

  /* ---------- Protokoll (nur Developer-Modus) ---------- */
  // im Speicher gehalten (das Dev-Menü liest die Länge in jedem Bild)
  log() {
    if (!this.cache) { const l = Store.get(MIGHT.store, []); this.cache = Array.isArray(l) ? l : []; }
    return this.cache;
  },
  record(m, at) {
    const r2 = (x) => (x === null ? null : Math.round(x * 100) / 100);
    const entry = {
      t: new Date().toISOString(), run: g.runId, ver: GAME_VERSION, hero: heroId(g.player.hero),
      mode: isEndless() ? 'endless' : 'arena', ng: g.ng, circle: isEndless() ? g.circle : 0,
      wave: g.wave, abs: absWave(), at,
      P: r2(m.P), boons: m.boons, gear: m.gear, hp: r2(m.hp), ref: r2(m.ref), E: r2(m.E),
      forced: m.forced, practice: !!g.practice,
    };
    const l = this.log();
    l.push(entry);
    if (l.length > MIGHT.logMax) l.splice(0, l.length - MIGHT.logMax);
    Store.set(MIGHT.store, l);
    console.info('[might]', at, 'wave', entry.abs, 'P', entry.P, '(boons', entry.boons, 'gear', entry.gear, 'hp', entry.hp + ')', 'ref', entry.ref, 'E', entry.E);
  },
  clearLog() { this.cache = []; Store.set(MIGHT.store, []); },
  // Protokoll als JSON-Datei (Muster: Export der Ruhmeshalle in js/highscores.js)
  exportFile() {
    const now = new Date(), pad = (n) => String(n).padStart(2, '0');
    const data = { game: 'Baalbarian', kind: 'might', gameVersion: GAME_VERSION, exported: now.toISOString(), config: MIGHT, entries: this.log() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `baalbarian-might-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
