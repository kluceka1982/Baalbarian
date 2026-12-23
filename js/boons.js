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
    whirlRadius: 1, whirlHits: 3,   // whirlHits: 3 = Grundzahl des Barbaren (heroWhirl), Sturmwirbel +1
    smashCdCut: 0, smashRadius: 1, magma: false,   // Erdspalter: Abklingzeit −s, Reichweite, Glutkrater
    // Händler (js/shop.js): Kettenpanzer, Trollblut, Sturmrune, Bebenstein, Rabenschwinge, Salamanderhaut,
    // Alchemistenkessel, Geierkralle, Höllenstahl/Blutpakt (allDmg), Dornenpanzer, Seelenkäfig, Ewige Glut;
    // außerdem Eisensporen (kickDmg/kickKb), Eisenlunge (staminaRegen), Vampirzahn (killHeal), Wirbelkette (whirlRadius),
    // Duellantenring (perfectWindow), Feldscherbeutel (waveHeal), Henkersmal (execute), Krone des Zorns (frenzy)
    dmgTaken: 1, regen: 0, whirlDmg: 1, smashDmg: 1, jump: 1, dotTaken: 1, potionHeal: 0,
    goldMul: 1, magnet: 0, allDmg: 1, thorns: 0, soulPotion: false, phoenixMax: 1,
    oath: false,           // Schwur des Unbeugsamen: „Unbeugsam“ lädt sich bei jedem Händler neu
    mirror: false, quake: false, undying: false, frenzy: 0, execute: 0,
    // Händler seit v0.8.9: Wolfspelzmantel (Geschosse), Trophäengürtel (Champions), Schildbuckel (Stufen), Kriegerzopf (Kombo),
    // Schlachtgesang (Wut je Welle), Barbarenwaren (Riposte, Endschlag, Eiserner Wille, Fluchbruch, Fluchbruch-Heilung,
    // Blutung, Raserei), Erdungsrune (Blitz), Aschenurne (Aschegänger), Traumfänger (Pulshieb), Wucherbrief (Schuld)
    shotTaken: 1, champDmg: 1, shieldBash: 0, comboKeep: 0, warsong: 0,
    riposteDmg: 0, finisherDmg: 1, ironCut: 0, hexDmg: 1, hexHeal: 0, bleedDmg: 1, rageStep: 0,
    boltTaken: 1, ashCut: 0, pulse: 0, debt: 0,
    stacks: {},            // id → wie oft gewählt
    curses: {},            // Albtraumsegen / Fluchwahl: Fluch-id → Stufe 1 bzw. 2 (verschärft), bis zum Ende des Laufs (CURSES)
    // Endloser Abstieg: gezahlte Zehnte, Lebensmaximum zu Laufbeginn (Untergrenze des Zehnts),
    // Abgrundsegen: id → Kreis, in dem er zuletzt genommen wurde (je Kreis höchstens einmal)
    tithes: 0, hpStart: 0, abyssAt: {},
  };
}

// Stufe eines Segens am Barbaren (0 = nicht genommen) – so wirken alle Segen ohne eigenen Wert in mods
const boonN = (p, id) => (p && p.mods && p.mods.stacks[id]) || 0;
const giftPct = (k) => fmtInt(Math.round(k * 100));

/* Zusätze zur Beschreibung (note in BOONS und SHOP_ITEMS), nur wenn sie gerade zutreffen; sonst '' */
// Stufe (NG_PLUS.leech): Tötungen heilen weniger
const noteLeech = () => { const k = runTier().leech || 1; return k < 1 ? tr('note.leech', { tier: tierName(), n: giftPct(k) }) : ''; };
// Blutung und Glutkrater laufen an Player.outMul vorbei (bleedTick, scorch)
const noteDot = (p) => (heroPerk(p.hero, 'bleed') || boonN(p, 'k_pierce') || p.mods.magma ? tr('note.noDot') : '');
const withNote = (text, it, p) => { const n = it.note ? it.note(p) : ''; return n ? text + ' ' + n : text; };
// Combo-Zuschlag (Schlächterrausch, Krone des Zorns): je Stufe, Treffer je Stufe, Höchstwert
const comboArgs = (k) => ({ n: fmtNum(k * 100, 1), hits: fmtInt(COMBO.hits), max: fmtNum(k * 100 * COMBO.max, 1) });
// Dauer der Glut: bei Vesh'kar brennt der Bannkreis, so lange er liegt (smashImpact)
const magmaLife = (p) => (heroSmash(p.hero).ward ? (boonN(p, 'v_ward') ? KIN.ward.life : WARD.life) + p.mx.wardLife : CRATER.life);

// Untergrenzen der Kosten-Segen: Rollen und Blocken werden nie ganz gratis (auch nicht mit NG+-Stufen)
const BOON_FLOOR = { roll: 0.2, block: 0.1 };
const floorCut = (per, n, floor) => giftPct(1 - Math.max(floor, 1 - per * n));   // Gesamtersparnis in % nach n Stufen

/* desc(p) = Wirkung einer Stufe (boon.<id>.desc; descKey(p) = anderer Text), note(p) = Zusatz, wenn er gerade gilt,
   hp = so viel Lebensmaximum je Stufe, sofort geheilt (Boons.apply – die Vorschau in js/status.js rechnet damit, ohne zu heilen),
   sum(n) = Gesamtwirkung bei Stufe n (boon.<id>.sum, kurz –
   steht in der Listenzeile des Status-Bildschirms). Nur der Beitrag des Segens, ohne Händlerware.
   preview: false = keine Wertvorschau (previewStats, js/status.js).
   sum: true = Gesamtwirkung hat dieselben Werte wie desc() (seltene Segen, nur eine Stufe). */
const BOONS = {
  /* ---- gewöhnlich ---- */
  ironhide: { max: 5, hp: 20, desc: () => ({ n: fmtInt(20) }), sum: (n) => ({ n: fmtInt(20 * n) }), apply() {} },
  steel:    { max: 5, desc: () => ({ n: fmtInt(15) }), sum: (n) => ({ n: fmtInt(15 * n) }), apply(m) { m.slashDmg += 0.15; } },
  boots:    { max: 3, desc: () => ({ n: fmtInt(50), k: fmtInt(25) }), sum: (n) => ({ n: fmtInt(50 * n), k: fmtInt(25 * n) }), apply(m) { m.kickDmg += 0.5; m.kickKb += 0.25; } },
  blood:    { max: 4, desc: () => ({ n: fmtInt(20) }), sum: (n) => ({ n: fmtInt(20 * n) }), apply(m) { m.staminaRegen += 0.2; } },
  serpent:  { max: 3, desc: () => ({ n: fmtInt(20), max: giftPct(1 - BOON_FLOOR.roll) }), sum: (n) => ({ n: floorCut(0.2, n, BOON_FLOOR.roll) }),
    apply(m) { m.rollCost = Math.max(BOON_FLOOR.roll, m.rollCost - 0.2); } },   // NG+ hebt die Obergrenze: Rollen nie ganz gratis
  thirst:   { max: 3, note: noteLeech, desc: () => ({ n: fmtInt(2) }), sum: (n) => ({ n: fmtInt(2 * n) }), apply(m) { m.killHeal += 2; } },
  wrath:    { max: 3, desc: () => ({ n: fmtInt(25) }), sum: (n) => ({ n: fmtInt(25 * n) }), apply(m) { m.energyGain += 0.25; } },
  vigil:    { max: 3, desc: () => ({ n: fmtInt(40) }), sum: (n) => ({ n: fmtInt(40 * n) }), apply(m) { m.perfectWindow += 0.04; } },
  bulwark:  { max: 3, desc: () => ({ n: fmtInt(25), k: fmtInt(15) }), sum: (n) => ({ n: floorCut(0.25, n, BOON_FLOOR.block), k: floorCut(0.15, n, BOON_FLOOR.block) }),
    apply(m) { m.blockChip = Math.max(BOON_FLOOR.block, m.blockChip - 0.25); m.blockCost = Math.max(BOON_FLOOR.block, m.blockCost - 0.15); } },
  mend:     { max: 3, desc: () => ({ n: fmtInt(10) }), sum: (n) => ({ n: fmtInt(10 * n) }), apply(m) { m.waveHeal += 0.1; } },
  fleet:    { max: 3, desc: () => ({ n: fmtInt(8) }), sum: (n) => ({ n: fmtInt(8 * n) }), apply(m) { m.speed += 0.08; } },
  rift:     { max: 3, desc: () => ({ n: fmtInt(1), k: fmtInt(10), min: fmtInt(SMASH.cdMin) }), sum: (n) => ({ n: fmtInt(n), k: fmtInt(10 * n) }), apply(m) { m.smashCdCut += 1; m.smashRadius += 0.1; } },
  // an eine Handlung geknüpft (GIFT in js/config.js): wirken über ihren Stapel – boonN(p, id) im Kampfcode
  spikes:    { max: 3, desc: () => ({ n: fmtInt(GIFT.spikes.dmg) }), sum: (n) => ({ n: fmtInt(GIFT.spikes.dmg * n) }), apply() {} },
  momentum:  { max: 3, desc: () => ({ n: giftPct(GIFT.momentum.mul), s: fmtDec1(GIFT.momentum.window) }), sum: (n) => ({ n: giftPct(GIFT.momentum.mul * n) }), apply() {} },
  skyfall:   { max: 3, desc: () => ({ n: giftPct(GIFT.skyfall.mul) }), sum: (n) => ({ n: giftPct(GIFT.skyfall.mul * n) }), apply() {} },
  windstep:  { max: 2, fixedMax: true, desc: () => ({ n: giftPct(GIFT.windstep.cut) }), sum: (n) => ({ n: floorCut(GIFT.windstep.cut, n, GIFT.windstep.floor) }), apply() {} },
  reprisal:  { max: 3, desc: () => ({ n: fmtInt(GIFT.reprisal.energy), k: fmtInt(GIFT.reprisal.stamina) }),
    sum: (n) => ({ n: fmtInt(GIFT.reprisal.energy * n), k: fmtInt(GIFT.reprisal.stamina * n) }), apply() {} },
  aegis:     { max: 2, fixedMax: true, desc: () => ({}), sum: (n) => ({ n: fmtInt(n) }), apply(m, p) { p.aegis = (p.aegis || 0) + 1; } },
  crusher:   { max: 3, desc: () => ({ n: giftPct(GIFT.crusher.mul) }), sum: (n) => ({ n: giftPct(GIFT.crusher.mul * n) }), apply() {} },
  opener:    { max: 3, desc: () => ({ n: giftPct(GIFT.opener.mul) }), sum: (n) => ({ n: giftPct(GIFT.opener.mul * n) }), apply() {} },
  tempo:     { max: 3, desc: () => ({ n: giftPct(GIFT.tempo.keep), max: giftPct(GIFT.tempo.cap) }), sum: (n) => ({ n: giftPct(Math.min(GIFT.tempo.cap, GIFT.tempo.keep * n)) }), apply() {} },
  reaper:    { max: 3, desc: () => ({ n: fmtInt(GIFT.reaper.stamina) }), sum: (n) => ({ n: fmtInt(GIFT.reaper.stamina * n) }), apply() {} },
  laststand: { max: 3, note: noteDot, desc: () => ({ n: giftPct(GIFT.laststand.mul), k: giftPct(GIFT.laststand.hp) }),
    sum: (n) => ({ n: giftPct(GIFT.laststand.mul * n), k: giftPct(GIFT.laststand.hp) }), apply() {} },
  hoard:     { max: 3, desc: () => ({ n: giftPct(GIFT.hoard.mul) }), sum: (n) => ({ n: giftPct(GIFT.hoard.mul * n) }), apply(m) { m.goldMul += GIFT.hoard.mul; } },

  /* ---- selten (nach Bossen) ---- */
  storm:    { rare: true, max: 1, descKey: (p) => (heroWhirl(p.hero).drill ? 'boon.storm.descClaw' : null), desc: () => ({ n: fmtInt(35), max: fmtInt(DRILL.perFoe) }), sum: true, apply(m) { m.whirlRadius += 0.35; m.whirlHits += 1; } },
  mirror:   { rare: true, max: 1, desc: () => ({}), apply(m) { m.mirror = true; } },
  quake:    { rare: true, max: 1, desc: () => ({ r: fmtInt(GIFT.quake.reach), s: fmtDec1(GIFT.quake.stagger) }), apply(m) { m.quake = true; } },
  undying:  { rare: true, max: 1, desc: () => ({ n: giftPct(REVIVE.undying) }), sum: true, apply(m) { m.undying = true; } },
  frenzy:   { rare: true, max: 1, desc: () => comboArgs(GIFT.frenzy), sum: true, apply(m) { m.frenzy += GIFT.frenzy; } },
  execute:  { rare: true, max: 1, desc: () => ({ n: fmtInt(15) }), sum: true, apply(m) { m.execute += 0.15; } },
  magma:    { rare: true, max: 1, desc: (p) => ({ s: fmtNum(magmaLife(p), 1), n: fmtInt(CRATER.dps) }), sum: true, apply(m) { m.magma = true; } },

  /* ---- Barbaren-Segen: selten, nur für ihren Barbaren (hero), nach jedem Boss ist einer im Angebot (KIN in js/config.js) ---- */
  k_flow:   { rare: true, max: 1, hero: 'sword', desc: () => ({ s: fmtNum(KIN.flow.gap, 1) }), apply() {} },
  k_pierce: { rare: true, max: 1, hero: 'sword', desc: () => ({ t: fmtInt(BLEED.t), n: fmtInt(BLEED.dps), s: fmtDec1(KIN.pierce.stagger) }), apply() {} },
  k_gale:   { rare: true, max: 1, hero: 'sword', desc: () => ({ n: fmtDec1(KIN.gale.cut) }), sum: true, apply() {} },
  g_after:  { rare: true, max: 1, hero: 'axe', desc: () => ({}), apply() {} },
  g_wall:   { rare: true, max: 1, hero: 'axe', desc: () => ({ n: giftPct(1 - KIN.wall.mul), from: giftPct(1 - IRONWILL.mul), k: fmtInt(KIN.wall.energy) }), sum: true, apply() {} },
  g_sunder: { rare: true, max: 1, hero: 'axe', desc: () => ({ n: giftPct(KIN.sunder.mul - 1) }), sum: true, apply() {} },
  v_spread: { rare: true, max: 1, hero: 'staff', desc: () => ({ r: fmtInt(KIN.spread.reach) }), apply() {} },
  v_feast:  { rare: true, max: 1, hero: 'staff', desc: () => ({ n: fmtInt(KIN.feast.heal) }), sum: true, apply() {} },
  v_ward:   { rare: true, max: 1, hero: 'staff', desc: () => ({ n: fmtInt(KIN.ward.life), from: fmtInt(WARD.life), s: fmtDec1(KIN.ward.every) }), sum: true, apply() {} },
  r_deep:   { rare: true, max: 1, hero: 'claw', desc: () => ({ n: fmtInt(KIN.deep.max) }), sum: true, apply() {} },
  r_scent:  { rare: true, max: 1, hero: 'claw', desc: () => ({ n: fmtInt(KIN.scent.energy), r: fmtInt(KIN.scent.reach) }), sum: true, apply() {} },
  r_hunt:   { rare: true, max: 1, hero: 'claw', desc: () => ({ n: giftPct(KIN.hunt.rage), from: giftPct(RAGE.max) }), sum: true, apply() {} },

  /* ---- Bund-Segen: selten, für alle Barbaren – im Angebot erst, wenn beide Segen aus needs getragen werden (BOND in js/config.js) ---- */
  b_counter: { rare: true, max: 1, needs: ['vigil', 'bulwark'], desc: () => ({ r: fmtInt(BOND.counter.reach), s: fmtDec1(BOND.counter.stagger) }), apply() {} },
  b_rush:    { rare: true, max: 1, needs: ['thirst', 'wrath'], note: noteLeech, desc: () => ({ n: fmtDec1(BOND.rush.mult), h: fmtDec1(BOND.rush.heal), k: fmtInt(BOND.rush.energy) }), sum: true, apply() {} },
  b_shadow:  { rare: true, max: 1, needs: ['boots', 'serpent'], desc: () => ({ s: fmtInt(BOND.shadow.window), n: fmtInt(BOND.shadow.mul), t: fmtDec1(BOND.shadow.stagger) }), sum: true, apply() {} },
  b_bolt:    { rare: true, max: 1, needs: ['rift', 'wrath'], desc: () => ({ n: fmtInt(BOND.bolt.energy) }), sum: true, apply() {} },
  b_wind:    { rare: true, max: 1, needs: ['ironhide', 'mend'], desc: () => ({ n: giftPct(BOND.wind.heal), k: giftPct(BOND.wind.hp) }), sum: true, apply() {} },

  /* ---- Abgrundsegen (nur Endloser Abstieg): selten, stapelbar ohne Obergrenze, je Kreis höchstens einmal;
         sie füllen die seltene Wahl, sobald Barbaren-, Bund- und seltene Segen vergeben sind ---- */
  abyssmark: { rare: true, abyss: true, max: Infinity, note: noteDot, desc: () => ({ n: giftPct(ABYSS.dmg) }), sum: (n) => ({ n: giftPct(ABYSS.dmg * n) }),
    apply(m) { m.allDmg += ABYSS.dmg; } },
  soulplate: { rare: true, abyss: true, max: Infinity, desc: () => ({ n: giftPct(1 - ABYSS.plate) }), sum: (n) => ({ n: giftPct(1 - ABYSS.plate ** n) }),
    apply(m) { m.dmgTaken *= ABYSS.plate; } },
  undyingblood: { rare: true, abyss: true, max: Infinity, get hp() { return ABYSS.hp; }, desc: () => ({ n: fmtInt(ABYSS.hp) }), sum: (n) => ({ n: fmtInt(ABYSS.hp * n) }), apply() {} },
  goldmaw: { rare: true, abyss: true, max: Infinity, desc: () => ({ n: giftPct(ABYSS.gold) }), sum: (n) => ({ n: giftPct(ABYSS.gold * n) }),
    apply(m) { m.goldMul += ABYSS.gold; } },
  /* ---- Ersatz, wenn nichts mehr übrig ist ---- */
  offering: { fallback: true, preview: false, max: Infinity, desc: () => ({ n: fmtInt(30), s: fmtInt(500) }),
    apply(m, p, g) { healPlayer(g, p.maxHp * 0.3, 16, 1.4); addScore(g, 500); } },
};

/* ---------- Albtraumsegen (Baals Traum, nur Albtraum: NG_PLUS.taint) ----------
   In einer gewöhnlichen Segenswahl ist mit dieser Chance eine Karte verdorben: doppelte Wirkung (zwei Stufen),
   dafür ein Fluch bis zum Ende des Laufs. Nur Segen, deren doppelte Stufe noch unter die Obergrenze passt;
   jeder Fluch kommt einmal. Nie nach Bossen. Die Flüche sind die Kreisflüche aus docs/endlos-modus.md §4
   und nutzen nur vorhandene Stellschrauben. Der Fluch liegt in p.mods.curses – Runenstein und Erbe tragen ihn mit.
   CURSE = Stärke je Fluch (Faktor oder Zuschlag); Texte: curse.<id>.name / curse.<id>.desc */
const CURSE = {
  drought: 0.5,    // Blutdürre: Heilung nach der Welle × (waveCleared)
  greed: 1.3,      // Gier des Händlers: Preise × (Shop.price)
  restless: 1,     // Unruhe: Angriffs-Token + (g.attackers)
  horde: 0.1,      // Champions-Horde: Champion-Chance + (waveDifficulty)
  crimson: 0.15,   // Rote Klingen: Anteil roter Hiebe + (waveDifficulty)
  gold: 2,         // Verfluchtes Gold: Münzen verglühen so viel schneller, am Wellenende wird nichts eingesammelt
  omens: 2,        // Dunkle Omen: Ereignisse so viel häufiger, ohne Zusatzheilung (pickEvent, waveCleared)
  toll: 0.5,       // Blutzoll: Heilung durch Kills × (killEnemy)
  brittle: 1.15,   // Brüchiger Stahl: Ausdauerkosten × (Player.spendStamina)
  lords: 1.25,     // Zorn der Fürsten: Leben der Bosse × (Boss)
};
const cursePct = (k) => fmtInt(Math.round(Math.abs(k) * 100));
const CURSES = {
  drought:  { desc: (lv = 1) => ({ n: cursePct(1 - curseV('drought', lv)) }) },
  greed:    { desc: (lv = 1) => ({ n: cursePct(curseV('greed', lv) - 1) }) },
  restless: { desc: (lv = 1) => ({ n: fmtInt(curseV('restless', lv)) }) },
  horde:    { desc: (lv = 1) => ({ n: cursePct(curseV('horde', lv)) }) },
  crimson:  { desc: (lv = 1) => ({ n: cursePct(curseV('crimson', lv)) }) },
  gold:     { desc: (lv = 1) => ({ n: fmtInt(curseV('gold', lv)) }) },
  omens:    { desc: (lv = 1) => ({ n: fmtInt(curseV('omens', lv)) }) },
  toll:     { desc: (lv = 1) => ({ n: cursePct(1 - curseV('toll', lv)) }) },
  brittle:  { desc: (lv = 1) => ({ n: cursePct(curseV('brittle', lv) - 1) }) },
  lords:    { desc: (lv = 1) => ({ n: cursePct(curseV('lords', lv) - 1) }) },
};
const CURSE_IDS = Object.keys(CURSES);
/* Stufe eines Fluchs (0 = nicht getragen, 2 = verschärft) und seine Wirkung: Stufe 2 wirkt doppelt.
   add = Zuschlag (× Stufe), cut = Abzug vom Faktor 1 (× Stufe, nie unter 0), mul = Zuschlag auf den Faktor 1 (× Stufe) */
const CURSE_KIND = { drought: 'cut', toll: 'cut', greed: 'mul', brittle: 'mul', lords: 'mul', gold: 'mul', omens: 'mul', restless: 'add', horde: 'add', crimson: 'add' };
const curseLv = (id) => { try { return (g.player.mods.curses || {})[id] | 0; } catch (e) { return 0; } };
function curseV(id, lv = curseLv(id)) {
  const k = CURSE[id], kind = CURSE_KIND[id];
  if (!lv) return kind === 'add' ? 0 : 1;
  return kind === 'add' ? k * lv : kind === 'cut' ? Math.max(0, 1 - (1 - k) * lv) : 1 + (k - 1) * lv;
}
// Abgrundsegen: dmg = Schaden +, plate = erlittener Schaden ×, hp = Lebensmaximum + (heilt ebenso viel), gold = Gold +
const ABYSS = { dmg: 0.06, plate: 0.95, hp: 20, gold: 0.1 };
// liegt dieser Fluch auf dem Barbaren? (ältere Spielstände haben noch keine Flüche;
// beim Laden von js/game.js ist g noch nicht angelegt – waveDifficulty läuft dort schon einmal)
const cursed = (id) => {
  try { return !!g.player && !!(g.player.mods.curses || {})[id]; } catch (e) { return false; }
};

const Boons = {
  stack(p, id) { return p.mods.stacks[id] || 0; },
  // Obergrenze: stapelbare gewöhnliche Segen erhalten je zweiter New-Game+-Stufe eine weitere (capGrow, außer fixedMax)
  max(id) { const b = BOONS[id]; return b.rare || b.fixedMax || !Number.isFinite(b.max) ? b.max : b.max + capGrow(); },

  available(p, rare) {
    return Object.keys(BOONS).filter((id) => {
      const b = BOONS[id];
      if (b.abyss) return false;   // Abgrundsegen füllen nur die seltene Wahl im Abstieg (abyssFree)
      return !b.fallback && !!b.rare === rare && this.stack(p, id) < this.max(id) && (!b.hero || b.hero === heroId(p.hero))
        && (!b.needs || b.needs.every((n) => this.stack(p, n) > 0));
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
    // seltene Wahl: ein Segen des gespielten Barbaren ist immer dabei, solange einer übrig ist – weitere nur, wenn sonst nichts da ist
    if (rare) {
      const all = this.available(p, true);
      const own = shuffle(all.filter((id) => BOONS[id].hero)), rest = shuffle(all.filter((id) => !BOONS[id].hero));
      list = shuffle(own.splice(0, 1).concat(rest, own).slice(0, 3));
    }
    // Neigung: eine Karte der gewöhnlichen Wahl stammt bevorzugt aus schon getragenen Segen – so bleibt ein Stapel erreichbar
    if (!rare) {
      const held = this.available(p, false).filter((id) => this.stack(p, id) > 0 && !list.includes(id));
      if (list.length === 3 && held.length && !list.some((id) => this.stack(p, id) > 0) && Math.random() < GIFT.lean) list[(Math.random() * 3) | 0] = pick(held);
    }
    // Endloser Abstieg: ist die seltene Wahl erschöpft, füllen sie die Abgrundsegen (je Kreis einmal), sonst gewöhnliche
    if (rare && list.length < 3 && isEndless()) list = list.concat(shuffle(this.abyssFree(p)).slice(0, 3 - list.length));
    if (rare && list.length < 3) list = list.concat(shuffle(this.available(p, false)).slice(0, 3 - list.length));
    if (list.length < 3) list.push(BOON_FALLBACK);
    if (!rare) this.taint(p, list);
    return list;
  },

  // Albtraumsegen: eine Karte verdorben – list.taint = { i: Kartenindex, curse: Fluch-id } (?taint=1: jede Wahl)
  taint(p, list) {
    const chance = START_TAINT ? 1 : runTier().taint;
    if (!chance || Math.random() >= chance) return;
    const have = p.mods.curses || {};
    const free = CURSE_IDS.filter((c) => !have[c]);
    const can = list.map((id, i) => i).filter((i) => !BOONS[list[i]].fallback && this.stack(p, list[i]) + 2 <= this.max(list[i]));
    if (!free.length || !can.length) return;
    list.taint = { i: pick(can), curse: pick(free) };
  },

  // Abgrundsegen, die in diesem Kreis noch nicht genommen wurden
  abyssFree(p) {
    const at = p.mods.abyssAt || {};
    return Object.keys(BOONS).filter((id) => BOONS[id].abyss && at[id] !== g.circle);
  },

  // Fluch auflegen bzw. verschärfen (Stufe + 1, höchstens 2)
  curse(g, id) {
    const m = g.player.mods;
    m.curses = m.curses || {};
    m.curses[id] = Math.min(2, (m.curses[id] | 0) + 1);
  },
  cursesOf(p) { return CURSE_IDS.filter((id) => (p.mods.curses || {})[id]); },
  curseLvOf(p, id) { return (p.mods.curses || {})[id] | 0; },
  // Summe der Fluchstufen (Punktefaktor im Abstieg: +ENDLESS.cursePts je Stufe)
  curseLevels(p) { return CURSE_IDS.reduce((n, id) => n + ((p.mods.curses || {})[id] | 0), 0); },

  /* Fluchwahl am Kreistor (Endloser Abstieg): drei Flüche, die noch nicht getragen werden; sind alle zehn gezogen,
     kehren sie verschärft zurück (Stufe 2). Dazu als vierte Wahl Baals Zehnt (list.tithe = Index, list.sealed = an
     der Untergrenze). list.curse = true markiert die Wahl; ohne Fluch und ohne Zehnt gibt es keine (null). */
  curseRoll(p) {
    const have = p.mods.curses || {};
    let pool = CURSE_IDS.filter((id) => !have[id]);
    if (!pool.length) pool = CURSE_IDS.filter((id) => (have[id] | 0) < 2);
    for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const list = pool.slice(0, 3);
    const sealed = !this.titheOpen(p);
    if (!list.length && sealed) return null;
    list.push('tithe');
    list.curse = true; list.tithe = list.length - 1; list.sealed = sealed;
    return list;
  },
  // Baals Zehnt: das Lebensmaximum sinkt um 15 % – nie unter 40 % des Werts zu Laufbeginn
  titheLoss(p) { return Math.round(p.maxHp * (1 - ENDLESS.tithe)); },
  titheOpen(p) { return p.maxHp - this.titheLoss(p) >= ENDLESS.titheFloor * (p.mods.hpStart || p.maxHp); },
  tithe(g) {
    const p = g.player;
    p.maxHp = Math.max(1, p.maxHp - this.titheLoss(p));
    p.hp = Math.min(p.hp, p.maxHp); p.hpLag = Math.min(p.hpLag, p.maxHp);
    p.maxHpFlash = 1.2;
    p.mods.tithes = (p.mods.tithes | 0) + 1;
  },

  apply(g, id) {
    const p = g.player;
    p.mods.stacks[id] = this.stack(p, id) + 1;
    if (BOONS[id].abyss) (p.mods.abyssAt = p.mods.abyssAt || {})[id] = g.circle;
    const b = BOONS[id];
    if (b.hp) { p.maxHp += b.hp; p.maxHpFlash = 1.2; healPlayer(g, b.hp, 16, 1.4); }
    b.apply(p.mods, p, g);
  },

  // Beschreibung einer Stufe samt Zusatz (Karte, Status, Fließtext)
  desc(p, id) {
    const b = BOONS[id];
    return withNote(tr((b.descKey && b.descKey(p)) || 'boon.' + id + '.desc', b.desc(p)), b, p);
  },

  // Gesamtwirkung bei Stufe n als Kurztext (boon.<id>.sum) – null für Segen ohne Zahlenwirkung
  sumText(id, n) {
    const b = BOONS[id];
    if (!b || !b.sum) return null;
    return tr('boon.' + id + '.sum', b.sum === true ? b.desc(g.player) : b.sum(n));
  },

  // gewählte Segen in Tabellen-Reihenfolge: [[id, n], …] (ohne Blutopfer)
  taken(p) {
    return Object.keys(BOONS).filter((id) => !BOONS[id].fallback && this.stack(p, id) > 0).map((id) => [id, this.stack(p, id)]);
  },
};
