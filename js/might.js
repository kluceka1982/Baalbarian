'use strict';

/* =========================================================
   Blutmaß (Blutadel, docs/blutadel.md §5): eine unsichtbare Wertung, wie stark der Barbar ist.
   P = Segen-Stufen (seltene doppelt) + Warenstufen + (Lebensmaximum − Startwert) / hpPer.
   P_ref = Erwartung je Stufe bzw. Kreis und Welle (Arbeitswerte, die echte Kurve kommt aus Messläufen).
   Überschuss E = P − P_ref ergibt Faktoren für Wellen und Bosse (gedeckelt, nie unter 1).
   Paket 0 misst nur: die Faktoren wirken noch nirgends. Gemessen wird bei jedem Wellen- und
   Bossstart (g.might); mit ?dev=1 kommt jeder Messpunkt ins Protokoll (baalbarian.might, Ringpuffer),
   das das Dev-Menü (Reiter „Blutmaß“) als JSON exportiert. ?might=N setzt P fest (Testlauf).
   ========================================================= */

const MIGHT = {
  // Blutarena: Stufe → [Start in Welle 1, + je Welle]; Normal hat keine Erwartung
  ref: { 1: [40, 1.2], 2: [70, 1.2] },
  // Endloser Abstieg: ab Kreis from die Albtraum-Kurve, + perCircle je weiteren Kreis (Kreis I: keine Erwartung)
  endless: { from: 2, base: 70, perCircle: 30, perWave: 1.2 },
  wave: { hp: 0.012, hpMax: 1.5, dmg: 0.006, dmgMax: 1.25 },
  boss: { hp: 0.015, hpMax: 1.6 },   // Boss-Schaden wie in den Wellen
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
    for (const [, n] of Shop.gearList(p)) gear += n;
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
    const W = MIGHT.wave, B = MIGHT.boss, e = Math.max(0, E || 0);
    return {
      hp: Math.min(W.hpMax, 1 + W.hp * e),
      dmg: Math.min(W.dmgMax, 1 + W.dmg * e),
      bossHp: Math.min(B.hpMax, 1 + B.hp * e),
    };
  },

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
