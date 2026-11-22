'use strict';

/* =========================================================
   Blutsegen: nach jeder Welle wählt der Barbar 1 aus 3 Gaben.
   Gewöhnliche Segen sind stapelbar (bis max, in New Game+ höher), seltene gibt es
   nur nach Bossen (alle 5 Wellen), jeweils einmal.
   Alles gilt für den laufenden Lauf, auch über New Game+ (Player.carryOver).
   Texte: boon.<id>.name / boon.<id>.desc in js/i18n.js,
   Platzhalter aus desc() – Zahlen über fmtInt / fmtDec1.
   ========================================================= */

const BOON_FALLBACK = 'offering';

// Grundwerte: alles neutral. Wird in Player.reset() neu angelegt.
function newMods() {
  return {
    slashDmg: 1, kickDmg: 1, kickKb: 1,
    staminaRegen: 1, rollCost: 1, blockCost: 1, blockChip: 1,   // blockChip: Faktor auf den Restschaden beim Blocken
    killHeal: 0, energyGain: 1, perfectWindow: 0, waveHeal: 0.15, speed: 1,
    whirlRadius: 1, whirlHits: 3,
    smashCdCut: 0, smashRadius: 1, magma: false,   // Erdspalter: Abklingzeit −s, Reichweite, Glutkrater
    // Händler (js/shop.js): Kettenpanzer, Trollblut, Sturmrune, Bebenstein, Rabenschwinge, Salamanderhaut,
    // Alchemistenkessel, Geierkralle, Höllenstahl/Blutpakt (allDmg), Dornenpanzer, Seelenkäfig, Ewige Glut;
    // außerdem Eisensporen (kickDmg/kickKb), Eisenlunge (staminaRegen), Vampirzahn (killHeal), Wirbelkette (whirlRadius),
    // Duellantenring (perfectWindow), Feldscherbeutel (waveHeal), Henkersmal (execute), Krone des Zorns (frenzy)
    dmgTaken: 1, regen: 0, whirlDmg: 1, smashDmg: 1, jump: 1, dotTaken: 1, potionHeal: 0,
    goldMul: 1, magnet: 0, allDmg: 1, thorns: 0, soulPotion: false, phoenixMax: 1,
    oath: false,           // Schwur des Unbeugsamen: „Unbeugsam“ lädt sich bei jedem Händler neu
    mirror: false, quake: false, undying: false, frenzy: 0, execute: 0,
    stacks: {},            // id → wie oft gewählt
  };
}

const BOONS = {
  /* ---- gewöhnlich ---- */
  ironhide: { max: 5, desc: () => ({ n: fmtInt(20) }),
    apply(m, p, g) { p.maxHp += 20; p.maxHpFlash = 1.2; healPlayer(g, 20, 16, 1.4); } },
  steel:    { max: 5, desc: () => ({ n: fmtInt(15) }), apply(m) { m.slashDmg += 0.15; } },
  boots:    { max: 3, desc: () => ({ n: fmtInt(50), k: fmtInt(25) }), apply(m) { m.kickDmg += 0.5; m.kickKb += 0.25; } },
  blood:    { max: 4, desc: () => ({ n: fmtInt(20) }), apply(m) { m.staminaRegen += 0.2; } },
  serpent:  { max: 3, desc: () => ({ n: fmtInt(20) }), apply(m) { m.rollCost = Math.max(0.2, m.rollCost - 0.2); } },   // NG+ hebt die Obergrenze: Rollen nie ganz gratis
  thirst:   { max: 3, desc: () => ({ n: fmtInt(2) }), apply(m) { m.killHeal += 2; } },
  wrath:    { max: 3, desc: () => ({ n: fmtInt(25) }), apply(m) { m.energyGain += 0.25; } },
  vigil:    { max: 3, desc: () => ({ n: fmtInt(40) }), apply(m) { m.perfectWindow += 0.04; } },
  bulwark:  { max: 3, desc: () => ({ n: fmtInt(25), k: fmtInt(15) }), apply(m) { m.blockChip = Math.max(0.1, m.blockChip - 0.25); m.blockCost = Math.max(0.1, m.blockCost - 0.15); } },
  mend:     { max: 3, desc: () => ({ n: fmtInt(10) }), apply(m) { m.waveHeal += 0.1; } },
  fleet:    { max: 3, desc: () => ({ n: fmtInt(8) }), apply(m) { m.speed += 0.08; } },
  rift:     { max: 3, desc: () => ({ n: fmtInt(1), k: fmtInt(10) }), apply(m) { m.smashCdCut += 1; m.smashRadius += 0.1; } },

  /* ---- selten (nach Bossen) ---- */
  storm:    { rare: true, max: 1, desc: () => ({ n: fmtInt(35) }), apply(m) { m.whirlRadius += 0.35; m.whirlHits = 4; } },
  mirror:   { rare: true, max: 1, desc: () => ({}), apply(m) { m.mirror = true; } },
  quake:    { rare: true, max: 1, desc: () => ({}), apply(m) { m.quake = true; } },
  undying:  { rare: true, max: 1, desc: () => ({ n: fmtInt(30) }), apply(m) { m.undying = true; } },
  frenzy:   { rare: true, max: 1, desc: () => ({ n: fmtInt(8) }), apply(m) { m.frenzy += 0.08; } },
  execute:  { rare: true, max: 1, desc: () => ({ n: fmtInt(15) }), apply(m) { m.execute += 0.15; } },
  magma:    { rare: true, max: 1, desc: () => ({ s: fmtInt(CRATER.life), n: fmtInt(CRATER.dps) }), apply(m) { m.magma = true; } },

  /* ---- Ersatz, wenn nichts mehr übrig ist ---- */
  offering: { fallback: true, max: Infinity, desc: () => ({ n: fmtInt(30), s: fmtInt(500) }),
    apply(m, p, g) { healPlayer(g, p.maxHp * 0.3, 16, 1.4); addScore(g, 500); } },
};

const Boons = {
  stack(p, id) { return p.mods.stacks[id] || 0; },
  // Obergrenze: stapelbare gewöhnliche Segen erhalten je New-Game+-Stufe eine weitere
  max(id) { const b = BOONS[id]; return b.rare || !Number.isFinite(b.max) ? b.max : b.max + ngLevel(); },

  available(p, rare) {
    return Object.keys(BOONS).filter((id) => {
      const b = BOONS[id];
      return !b.fallback && !!b.rare === rare && this.stack(p, id) < this.max(id);
    });
  },

  // bis zu drei verschiedene Segen; selten nach Bossen, notfalls mit gewöhnlichen aufgefüllt
  roll(p, rare) {
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    let list = shuffle(this.available(p, rare)).slice(0, 3);
    if (rare && list.length < 3) list = list.concat(shuffle(this.available(p, false)).slice(0, 3 - list.length));
    if (list.length < 3) list.push(BOON_FALLBACK);
    return list;
  },

  apply(g, id) {
    const p = g.player;
    p.mods.stacks[id] = this.stack(p, id) + 1;
    BOONS[id].apply(p.mods, p, g);
  },

  // gewählte Segen in Tabellen-Reihenfolge: [[id, n], …] (ohne Blutopfer)
  taken(p) {
    return Object.keys(BOONS).filter((id) => !BOONS[id].fallback && this.stack(p, id) > 0).map((id) => [id, this.stack(p, id)]);
  },
};
