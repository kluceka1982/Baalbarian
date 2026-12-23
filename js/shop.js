'use strict';

/* =========================================================
   Gold & Händler: Gegner lassen Münzen fallen, nach jedem
   Boss (alle 5 Wellen) und zu Beginn jedes New Game+ tritt
   ein Händler in die Arena. Sein Laden hat Reiter (SHOP_TABS);
   jeder Besuch legt nur eine Auswahl aus (Shop.rollStock).
   Alles gilt für den laufenden Lauf (auch über New Game+;
   Waren mit Stufen erhalten je zweiter NG+-Stufe eine weitere, capGrow).
   Seit v0.9.7: alle Preise × SHOP_PRICE und × Preisfaktor der Stufe (NG_PLUS.price).
   Texte: shop.<id>.name / shop.<id>.desc in js/i18n.js,
   Platzhalter aus desc() – Zahlen über fmtInt / fmtDec1.
   ========================================================= */

const GOLD = {
  role: { lunger: 2, guard: 3, ranged: 3, heavy: 6, duelist: SHADOW.gold },   // Grundwert je Kampfrolle (duelist = Schattenbarbar)
  elite: 4,              // Kopfgeld-Ziel und Schattenbarbar zahlen vierfach (Champions: NG_PLUS[n].champGold)
  perWave: 0.04,         // +4 % je Welle
  magnet: 120,           // ab dieser Entfernung fliegen Münzen zum Barbaren
  pickup: 28,
  life: 14,              // danach verglühen liegengebliebene Münzen (letzte 3 s blinkend)
  big: 5,                // ab diesem Wert eine große Münze
};

const POTION = { max: 3, heal: 0.4, cd: 0.6 };
const DICE_MAX = 3;         // so viele Knochenwürfel trägt der Barbar
const BLOODLUST_HEAL = 2;   // Blutrauschtrunk: Leben je Tötung
// Trankplätze samt Trankgürtel
const potionMax = (p) => POTION.max + ((p.gear && p.gear.belt) || 0);

// New-Game+-Stufe des laufenden Laufs (0 vor dem ersten Abspann)
// Stufe für Obergrenzen, Sperren und Preise: Blutarena g.ng, Endloser Abstieg Kreis − 1 (ohne Deckel)
const ngLevel = () => { try { return (g.mode === 'endless' ? g.circle - 1 : g.ng) || 0; } catch (e) { return 0; } };
// Zuwachs der Obergrenzen von Segen und Waren: eine Stufe je every NG+-Stufen bzw. Kreise, höchstens max
// (Normal und Hart +0, Albtraum +1; Abstieg: Kreis III–IV +1, V–VI +2, ab VII +3)
const CAP_GROW = { every: 2, max: 3 };
const capGrow = () => Math.min(CAP_GROW.max, Math.floor(ngLevel() / CAP_GROW.every));
// Preis einer Stufe; jenseits der Liste (New Game+) je Stufe × 1,5, auf 5 gerundet
const tier = (list, lv) => (lv < list.length ? list[lv]
  : Math.round(list[list.length - 1] * Math.pow(1.5, lv - list.length + 1) / 5) * 5);

/* Waren; level = Anzahl der bisherigen Käufe.
   max        Stufen (endlich) – erhalten je NG+-Stufe eine weitere, außer fixedMax
   ng         erst ab dieser New-Game+-Stufe (Höllenwaren)
   hero       nur für diesen Barbaren (Barbarenwaren)
   core       liegt immer aus; alles andere wird je Besuch gezogen (SHOP_TABS, Shop.rollStock)
   w          Gewicht beim Ziehen (Standard 1)
   buff       Abschnitts-Vorrat: wirkt bis zum nächsten Händler (p.buffs)
   once       je Händlerbesuch nur einmal
   loan       Kredit: price() ist das ausgezahlte Gold, nichts wird abgezogen (Wucherbrief)
   full(p)    gerade nichts mehr tragbar · why(p) eigener Grund (i18n-Schlüssel) oder null
   avail(p)   darf überhaupt ausliegen (Fluchbrecher nur mit Fluch)
   descKey(p) anderer Beschreibungstext (Barbaren-Varianten)
   note(p)    Zusatz hinter der Beschreibung, wenn er gerade gilt (js/boons.js: noteLeech, noteDot)
   preview    false: keine Wertvorschau (js/status.js previewStats) */
// Vorräte: Wetzstein, Zorntrunk, Proviant, Schattenöl; Kriegsbemalung (Schaden ×), Steinhaut (erlittener Schaden ×),
// Krähenmünze (Gold ×) – gelesen in Player.outMul, damagePlayer, dropGold, Bossgold, Ei, Goldgeist und im Status
const SHOP_BUFF = { whetstone: 1.2, ragebrew: 1.4, ration: 1.3, shadowoil: 0.1, warpaint: 1.15, stoneskin: 0.85, crowcoin: 1.3 };
// Preisfaktor aller Waren (base) bzw. von Heiltrank und Würfel (core); Kredite, Reliquien und Fluchbrecher ausgenommen
const SHOP_PRICE = { base: 1.5, core: 1.25, coreIds: ['potion', 'dice'], flat: ['relic', 'forbidden', 'cursebreaker'] };
// Werte der Waren, die desc() und apply() teilen
const WARE = {
  blade: 0.12, armor: 0.1, heart: 20, troll: 0.4, trollCalm: 3, boots: { speed: 0.06, roll: 0.1 }, bracers: { cost: 0.15, chip: 0.2 },
  salamander: 0.25, spurs: { dmg: 0.15, kb: 0.2 }, ironlung: 0.15, fang: 1, wolfcloak: 0.12, trophy: 0.1, warbraid: 0.2,
  brew: 0.1, rune: { energy: 0.15, whirl: 0.2, pull: 0.1 }, quake: { cd: 1, dmg: 0.25, dmgMax: 0.5 }, raven: { jump: 0.1, reach: 0.1 },
  greed: 0.1, magnet: 40, chain: 0.08, duelring: 0.2, fieldkit: 0.05, warsong: 15,
  fencer: 0.25, stormblade: 1, wedge: 0.25, ironbelt: 0.1, hexbone: 0.25, harvestvial: 2, bloodletter: 0.25, scentherb: 0.01,
  hellsteel: 0.12, thorns: 0.4, headsman: 0.05, wrathcrown: 0.025, groundrune: 0.5, ashurn: 0.35,
  bloodpact: 0.25, bloodpactHp: 0.8, dream: 0.25,
};
// Kopfgeld und gewonnene Wette: Beutel Gold nach der Welle (× Goldfaktoren und Wellenstaffel wie dropGold)
const EVENT_PURSE = { bounty: 60, wager: 60 };
const SHOP_HAGGLE = 0.05;     // Feilschmünze: je Stufe −5 % auf alle Preise
const HELL_NG2 = 1.25;        // Höllenwaren der Hart-Stufe kosten in Albtraum mehr (dort fließt doppeltes Gold)
// Wucherbrief: base Gold × Goldfaktor der Stufe, zurück beim nächsten Händler mit interest Zins;
// was der Beutel nicht hergibt, nimmt der Händler aus dem Leib: 1 Lebensmaximum je blood Gold
const LOAN = { base: 200, interest: 0.3, blood: 10, minHp: 40 };
const atSmashMin = (p) => p.smashCdMax <= SMASH.cdMin;   // Bebenstein: Abklingzeit schon am Minimum
const loanGold = () => Math.round(LOAN.base * runTier().gold / 5) * 5;
const loanDue = (n) => Math.round(n * (1 + LOAN.interest) / 5) * 5;

const SHOP_ITEMS = {
  /* ---- Vorräte ---- */
  potion: { icon: 'potion', core: true, max: Infinity, price: () => 40,
    desc: (p) => ({ n: fmtInt((POTION.heal + p.mods.potionHeal) * 100), max: fmtInt(potionMax(p)) }),
    full: (p) => p.potions >= potionMax(p),
    apply(g, p) { p.potions++; } },
  dice: { icon: 'dice', core: true, max: Infinity, price: () => 50,
    desc: () => ({ max: fmtInt(DICE_MAX) }),
    full: (p) => p.dice >= DICE_MAX,
    apply(g, p) { p.dice++; } },
  phoenix: { icon: 'phoenix', max: Infinity, price: (lv) => Math.round(300 * Math.pow(1.5, lv) / 5) * 5,
    desc: () => ({ n: giftPct(REVIVE.phoenix) }),
    full: (p) => p.phoenix >= p.mods.phoenixMax,
    apply(g, p) { p.phoenix++; } },
  warpaint: { icon: 'warpaint', max: Infinity, buff: true, note: (p) => noteDot(p), price: () => 110,
    desc: () => ({ n: fmtInt(Math.round((SHOP_BUFF.warpaint - 1) * 100)) }) },
  warhorn: { icon: 'warhorn', max: Infinity, buff: true, price: () => 100,
    desc: () => ({}) },
  ward: { icon: 'ward', preview: false, max: Infinity, buff: true, price: () => 75,
    desc: () => ({}) },
  stoneskin: { icon: 'stoneskin', max: Infinity, buff: true, price: () => 110,     // js/combat.js damagePlayer
    desc: () => ({ n: fmtInt(Math.round((1 - SHOP_BUFF.stoneskin) * 100)) }) },
  crowcoin: { icon: 'crowcoin', max: Infinity, buff: true, price: () => 90,        // dropGold, Bossgold, Ei
    desc: () => ({ n: fmtInt(Math.round((SHOP_BUFF.crowcoin - 1) * 100)) }) },
  bloodlust: { icon: 'bloodlust', max: Infinity, buff: true, note: () => noteLeech(), price: () => 100,     // js/combat.js killEnemy
    desc: () => ({ n: fmtInt(BLOODLUST_HEAL) }) },
  whetstone: { icon: 'whetstone', max: Infinity, buff: true, price: () => 95,      // js/combat.js hitEnemy, js/bosses.js bossPartHit
    desc: () => ({ n: fmtInt(Math.round((SHOP_BUFF.whetstone - 1) * 100)) }) },
  bonecharm: { icon: 'bonecharm', max: Infinity, buff: true, price: () => 120,     // js/combat.js damagePlayer (p.charmUsed, startWave)
    desc: () => ({}) },
  ragebrew: { icon: 'ragebrew', max: Infinity, buff: true, price: () => 80,        // Player.gainEnergy
    desc: () => ({ n: fmtInt(Math.round((SHOP_BUFF.ragebrew - 1) * 100)) }) },
  ration: { icon: 'ration', max: Infinity, buff: true, price: () => 70,            // Player.update (Ausdauer)
    desc: () => ({ n: fmtInt(Math.round((SHOP_BUFF.ration - 1) * 100)) }) },
  shadowoil: { icon: 'shadowoil', max: Infinity, buff: true, price: () => 90,      // Player.dodgeInvuln
    desc: () => ({ n: fmtDec1(SHOP_BUFF.shadowoil) }) },

  /* ---- Rüstzeug ---- */
  blade: { icon: 'blade', max: 5, price: (lv) => tier([75, 140, 225, 330, 460], lv),
    desc: () => ({ n: giftPct(WARE.blade) }),
    apply(g, p) { p.mods.slashDmg += WARE.blade; p.mods.kickDmg += WARE.blade; } },
  armor: { icon: 'armor', max: 5, price: (lv) => tier([90, 165, 260, 380, 520], lv),
    desc: () => ({ n: giftPct(WARE.armor) }),
    apply(g, p) { p.mods.dmgTaken *= 1 - WARE.armor; } },       // multiplikativ: nähert sich nie 0
  heart: { icon: 'heart', max: 5, price: (lv) => tier([75, 140, 215, 310, 430], lv),
    desc: () => ({ n: fmtInt(WARE.heart) }),
    apply(g, p) { const n = WARE.heart; p.maxHp += n; p.maxHpFlash = 1.2; p.hp = Math.min(p.maxHp, p.hp + n); } },
  trollblood: { icon: 'troll', max: 5, price: (lv) => tier([75, 150, 240, 350, 480], lv),
    desc: () => ({ n: fmtDec1(WARE.troll), s: fmtInt(WARE.trollCalm) }),
    apply(g, p) { p.mods.regen += WARE.troll; } },
  boots: { icon: 'boots', max: 5, price: (lv) => tier([65, 120, 190, 280, 390], lv),
    desc: () => ({ n: giftPct(WARE.boots.speed), k: giftPct(WARE.boots.roll), max: giftPct(1 - BOON_FLOOR.roll) }),
    apply(g, p) { p.mods.speed += WARE.boots.speed; p.mods.rollCost = Math.max(BOON_FLOOR.roll, p.mods.rollCost - WARE.boots.roll); } },
  bracers: { icon: 'bracers', max: 5, price: (lv) => tier([70, 125, 200, 295, 410], lv),
    desc: () => ({ n: giftPct(WARE.bracers.cost), k: giftPct(WARE.bracers.chip) }),
    apply(g, p) { p.mods.blockCost = Math.max(BOON_FLOOR.block, p.mods.blockCost * (1 - WARE.bracers.cost)); p.mods.blockChip *= 1 - WARE.bracers.chip; } },
  salamander: { icon: 'salamander', max: 5, price: (lv) => tier([55, 105, 165, 240, 335], lv),
    desc: () => ({ n: giftPct(WARE.salamander) }),
    apply(g, p) { p.mods.dotTaken *= 1 - WARE.salamander; } },
  spurs: { icon: 'spurs', max: 5, price: (lv) => tier([65, 120, 190, 280, 390], lv),
    desc: () => ({ n: giftPct(WARE.spurs.dmg), k: giftPct(WARE.spurs.kb) }),
    apply(g, p) { p.mods.kickDmg += WARE.spurs.dmg; p.mods.kickKb += WARE.spurs.kb; } },
  ironlung: { icon: 'ironlung', max: 5, price: (lv) => tier([60, 115, 180, 265, 370], lv),
    desc: () => ({ n: giftPct(WARE.ironlung) }),
    apply(g, p) { p.mods.staminaRegen += WARE.ironlung; } },
  fang: { icon: 'fang', max: 5, note: () => noteLeech(), price: (lv) => tier([80, 150, 235, 345, 480], lv),
    desc: () => ({ n: fmtInt(WARE.fang) }),
    apply(g, p) { p.mods.killHeal += WARE.fang; } },
  wolfcloak: { icon: 'wolfcloak', max: 5, price: (lv) => tier([70, 130, 205, 300, 420], lv),   // damagePlayer (opts.shot)
    desc: () => ({ n: giftPct(WARE.wolfcloak) }),
    apply(g, p) { p.mods.shotTaken *= 1 - WARE.wolfcloak; } },
  trophy: { icon: 'trophy', max: 5, price: (lv) => tier([80, 150, 235, 345, 480], lv),          // hitEnemy (Champions, Schattenbarbar)
    desc: () => ({ n: giftPct(WARE.trophy) }),
    apply(g, p) { p.mods.champDmg += WARE.trophy; } },
  buckler: { icon: 'buckler', max: 3, price: (lv) => tier([85, 160, 250], lv),                  // damagePlayer (Block)
    desc: () => ({ n: fmtDec1(SHIELD_BASH.stagger) }),
    apply(g, p) { p.mods.shieldBash += 1; } },
  warbraid: { icon: 'warbraid', max: 3, fixedMax: true, price: (lv) => tier([90, 170, 270], lv), // damagePlayer (Kombo)
    desc: () => ({ n: giftPct(WARE.warbraid), max: giftPct(GIFT.tempo.cap) }),
    apply(g, p) { p.mods.comboKeep += WARE.warbraid; } },

  /* ---- Arkana ---- */
  relic: { icon: 'relic', preview: false, core: true, max: Infinity, once: true, price: (lv) => 200 + 125 * lv,   // je Besuch einmal (seit v0.9.7)
    desc: () => ({}),
    apply() { openBoonFromShop(false); } },
  belt: { icon: 'belt', max: 3, fixedMax: true, price: (lv) => tier([110, 200, 320], lv),
    desc: () => ({}),
    apply(g, p) { p.potions++; } },      // der neue Platz kommt gefüllt
  brew: { icon: 'brew', max: 5, price: (lv) => tier([90, 150, 225, 330, 460], lv),
    desc: () => ({ n: giftPct(WARE.brew) }),
    apply(g, p) { p.mods.potionHeal += WARE.brew; } },
  // Sturmrune: Vesh'kars Seelensog macht kaum Schaden – bei ihm wächst stattdessen der Sog
  stormrune: { icon: 'stormrune', max: 5, price: (lv) => tier([100, 175, 265, 380, 520], lv),
    desc: (p) => ({ n: giftPct(WARE.rune.energy), k: giftPct(heroId(p.hero) === 'staff' ? WARE.rune.pull : WARE.rune.whirl) }),
    descKey: (p) => (heroId(p.hero) === 'staff' ? 'shop.stormrune.descStaff' : null),
    apply(g, p) { p.mods.energyGain += WARE.rune.energy; if (heroId(p.hero) === 'staff') p.mods.whirlRadius += WARE.rune.pull; else p.mods.whirlDmg += WARE.rune.whirl; } },
  // Bebenstein: ist die Abklingzeit am Minimum, gibt jede weitere Stufe doppelt so viel Wucht
  quakestone: { icon: 'quakestone', max: 5, price: (lv) => tier([100, 175, 265, 380, 520], lv),
    desc: (p, owned) => ({ s: fmtInt(WARE.quake.cd), n: giftPct(atSmashMin(p) && !owned ? WARE.quake.dmgMax : WARE.quake.dmg), min: fmtInt(SMASH.cdMin) }),
    descKey: (p, owned) => (atSmashMin(p) && !owned ? 'shop.quakestone.descMax' : null),
    apply(g, p) {
      if (atSmashMin(p)) p.mods.smashDmg += WARE.quake.dmgMax;
      else { p.mods.smashCdCut += WARE.quake.cd; p.mods.smashDmg += WARE.quake.dmg; }
    } },
  ravenwing: { icon: 'ravenwing', max: 4, fixedMax: true, price: (lv) => tier([75, 140, 215, 310], lv),
    desc: () => ({ n: giftPct(WARE.raven.jump), h: giftPct(Math.pow(1 + WARE.raven.jump, 2) - 1), k: giftPct(WARE.raven.reach) }),   // Höhe wächst mit dem Quadrat der Sprungkraft
    descKey: (p) => (heroSmash(p.hero).dive ? 'shop.ravenwing.descClaw' : null),
    apply(g, p) { p.mods.jump += WARE.raven.jump; p.mods.smashRadius += WARE.raven.reach; } },
  greed: { icon: 'greed', max: 5, price: (lv) => tier([90, 150, 225, 330, 460], lv),
    desc: () => ({ n: giftPct(WARE.greed), k: giftPct(WARE.magnet / GOLD.magnet) }),
    apply(g, p) { p.mods.goldMul += WARE.greed; p.mods.magnet += WARE.magnet; } },
  // Wirbelkette: Rhazkas Reißwirbel hat einen festen Umkreis – bei ihr bohrt er sich weiter
  chain: { icon: 'chain', max: 5, price: (lv) => tier([85, 155, 240, 350, 480], lv),
    desc: () => ({ n: giftPct(WARE.chain) }),
    descKey: (p) => (heroId(p.hero) === 'claw' ? 'shop.chain.descClaw' : null),
    apply(g, p) { p.mods.whirlRadius += WARE.chain; } },
  duelring: { icon: 'duelring', max: 3, fixedMax: true, price: (lv) => tier([90, 170, 270], lv),
    desc: () => ({ n: fmtInt(PLAYER.perfectWindow * WARE.duelring * 1000) }),
    apply(g, p) { p.mods.perfectWindow += PLAYER.perfectWindow * WARE.duelring; } },
  fieldkit: { icon: 'fieldkit', max: 5, price: (lv) => tier([70, 130, 205, 300, 420], lv),
    desc: () => ({ n: giftPct(WARE.fieldkit) }),
    apply(g, p) { p.mods.waveHeal += WARE.fieldkit; } },
  crowmap: { icon: 'crowmap', preview: false, max: 2, fixedMax: true, price: (lv) => tier([150, 300], lv),     // Shop.slots
    desc: () => ({ n: fmtInt(1) }),
    apply(g) { Shop.topUp(g); } },
  haggler: { icon: 'haggler', max: 3, fixedMax: true, price: (lv) => tier([120, 220, 340], lv), // Shop.price
    desc: () => ({ n: fmtInt(Math.round(SHOP_HAGGLE * 100)) }) },
  ancestor: { icon: 'ancestor', max: 1, fixedMax: true, price: () => 320,                      // updateBoon (js/game.js)
    desc: () => ({}) },
  warsong: { icon: 'warsong', max: 3, price: (lv) => tier([80, 150, 235], lv),                  // startWave / startBoss
    desc: () => ({ n: fmtInt(WARE.warsong) }),
    apply(g, p) { p.mods.warsong += WARE.warsong; } },
  /* Barbarenwaren: nur für den gewählten Barbaren */
  fencer: { icon: 'fencer', hero: 'sword', max: 3, price: (lv) => tier([90, 170, 265], lv),     // Player.startAttack (Riposte)
    desc: () => ({ n: giftPct(WARE.fencer) }),
    apply(g, p) { p.mods.riposteDmg += WARE.fencer; } },
  stormblade: { icon: 'stormblade', hero: 'sword', max: 2, fixedMax: true, price: (lv) => tier([120, 230], lv),
    desc: () => ({ n: fmtInt(WARE.stormblade) }),
    apply(g, p) { p.mods.whirlHits += WARE.stormblade; } },
  wedge: { icon: 'wedge', hero: 'axe', max: 3, price: (lv) => tier([90, 170, 265], lv),         // whirlFinisher
    desc: () => ({ n: giftPct(WARE.wedge) }),
    apply(g, p) { p.mods.finisherDmg += WARE.wedge; } },
  ironbelt: { icon: 'ironbelt', hero: 'axe', max: 3, fixedMax: true, price: (lv) => tier([85, 160, 250], lv),   // damagePlayer (Eiserner Wille)
    desc: () => ({ n: giftPct(WARE.ironbelt), min: giftPct(IRONWILL.floor) }),
    apply(g, p) { p.mods.ironCut += WARE.ironbelt; } },
  hexbone: { icon: 'hexbone', hero: 'staff', max: 3, price: (lv) => tier([90, 170, 265], lv),   // hexBurst, bossHex
    desc: () => ({ n: giftPct(WARE.hexbone) }),
    apply(g, p) { p.mods.hexDmg += WARE.hexbone; } },
  harvestvial: { icon: 'harvestvial', hero: 'staff', max: 3, price: (lv) => tier([80, 150, 235], lv),   // hexGifts
    desc: () => ({ n: fmtInt(WARE.harvestvial) }),
    apply(g, p) { p.mods.hexHeal += WARE.harvestvial; } },
  bloodletter: { icon: 'bloodletter', hero: 'claw', max: 3, price: (lv) => tier([90, 170, 265], lv),     // bleedTick, bossBleedTick
    desc: () => ({ n: giftPct(WARE.bloodletter) }),
    apply(g, p) { p.mods.bleedDmg += WARE.bloodletter; } },
  scentherb: { icon: 'scentherb', hero: 'claw', max: 3, fixedMax: true, price: (lv) => tier([85, 160, 250], lv),   // Player.rageStep
    desc: () => ({ n: giftPct(WARE.scentherb) }),
    apply(g, p) { p.mods.rageStep += WARE.scentherb; } },

  /* ---- Höllenwaren (nur New Game+, feste Obergrenzen) ---- */
  hellsteel: { icon: 'hellsteel', note: (p) => noteDot(p), ng: 1, max: 3, fixedMax: true, price: (lv) => tier([375, 560, 800], lv),
    desc: () => ({ n: fmtInt(Math.round(WARE.hellsteel * 100)) }),
    apply(g, p) { p.mods.allDmg += WARE.hellsteel; } },
  thorns: { icon: 'thorns', ng: 1, max: 3, fixedMax: true, price: (lv) => tier([325, 500, 720], lv),
    desc: () => ({ n: giftPct(WARE.thorns) }),
    apply(g, p) { p.mods.thorns += WARE.thorns; } },
  soulcage: { icon: 'soulcage', ng: 1, max: 1, fixedMax: true, price: () => 440,
    desc: () => ({}),
    apply(g, p) { p.mods.soulPotion = true; } },
  embers: { icon: 'embers', ng: 1, max: 2, fixedMax: true, price: (lv) => tier([375, 600], lv),
    desc: () => ({}),
    apply(g, p) { p.mods.phoenixMax += 1; } },
  headsman: { icon: 'headsman', ng: 1, max: 3, fixedMax: true, price: (lv) => tier([350, 525, 750], lv),
    desc: (p, owned) => ({ n: giftPct(p.mods.execute + (owned ? 0 : WARE.headsman)), k: giftPct(WARE.headsman) }),   // Schwelle nach dem Kauf (im Status: die jetzige)
    apply(g, p) { p.mods.execute += WARE.headsman; } },
  wrathcrown: { icon: 'wrathcrown', ng: 1, max: 2, fixedMax: true, price: (lv) => tier([400, 600], lv),
    desc: () => comboArgs(WARE.wrathcrown),
    apply(g, p) { p.mods.frenzy += WARE.wrathcrown; } },
  // Erdungsrune, Aschenurne: nur auf der Stufe, die Blitze bzw. Aschegänger kennt (Hart)
  groundrune: { icon: 'groundrune', ng: 1, max: 1, fixedMax: true, price: () => 360,   // boltStrike (js/traits.js)
    desc: () => ({ n: giftPct(WARE.groundrune) }),
    avail: () => !!runTier().bolts,
    apply(g, p) { p.mods.boltTaken = 1 - WARE.groundrune; } },
  ashurn: { icon: 'ashurn', ng: 1, max: 2, fixedMax: true, price: (lv) => tier([300, 450], lv),   // leaveRemains (js/traits.js)
    desc: () => ({ n: giftPct(WARE.ashurn) }),
    avail: () => runTier().ashen > 0,
    apply(g, p) { p.mods.ashCut += WARE.ashurn; } },
  usury: { icon: 'usury', preview: false, ng: 1, max: Infinity, once: true, loan: true, price: () => loanGold(),   // Rückzahlung: settleDebt (js/game.js)
    desc: () => ({ n: fmtInt(loanGold()), k: fmtInt(loanDue(loanGold())), b: fmtInt(LOAN.blood), min: fmtInt(LOAN.minHp) }),
    why: (p) => (p.mods.debt > 0 ? 'shop.inDebt' : null),
    apply(g, p) { const n = loanGold(); g.gold += n; p.mods.debt += loanDue(n); } },
  forbidden: { icon: 'forbidden', preview: false, ng: 2, core: true, max: Infinity, once: true, price: (lv) => 800 + 400 * lv,
    desc: () => ({}),
    apply() { openBoonFromShop(true); } },
  bloodpact: { icon: 'bloodpact', note: (p) => noteDot(p), ng: 2, max: 1, fixedMax: true, price: () => 500,
    desc: () => ({ n: fmtInt(Math.round(WARE.bloodpact * 100)), k: fmtInt(Math.round((1 - WARE.bloodpactHp) * 100)) }),
    apply(g, p) {
      p.mods.allDmg += WARE.bloodpact;
      p.maxHp = Math.round(p.maxHp * WARE.bloodpactHp); p.maxHpFlash = 1.2;
      p.hp = Math.min(p.hp, p.maxHp); p.hpLag = Math.min(p.hpLag, p.maxHp);
    } },
  oath: { icon: 'oath', ng: 2, max: 1, fixedMax: true, price: () => 900,       // lädt „Unbeugsam“ bei jedem Händler neu (summonMerchant)
    desc: () => ({ n: giftPct(REVIVE.undying) }),
    apply(g, p) { p.mods.oath = true; p.mods.undying = true; } },
  // Fluchbrecher: löst einen zufälligen Fluch, der verdorbene Segen bleibt
  cursebreaker: { icon: 'cursebreaker', preview: false, ng: 2, max: Infinity, once: true, price: (lv) => 500 + 250 * lv,
    desc: () => ({}),
    avail: (p) => Boons.cursesOf(p).length > 0,
    why: (p) => (Boons.cursesOf(p).length ? null : 'shop.noCurse'),
    apply(g, p) {
      const id = pick(Boons.cursesOf(p));
      if (p.mods.curses[id] > 1) p.mods.curses[id]--;   // verschärfter Fluch: zurück auf Stufe 1
      else delete p.mods.curses[id];
      if (typeof Deeds !== 'undefined') Deeds.on('curseBroken');
      g.toast = { text: tr('toast.curseBroken', { name: tr('curse.' + id + '.name') }), t: 2.6 };
    } },
  dreamcatcher: { icon: 'dreamcatcher', ng: 2, max: 2, fixedMax: true, price: (lv) => tier([450, 650], lv),   // hitEnemy, bossStrike (Pulshieb)
    desc: () => ({ n: giftPct(WARE.dream), k: fmtNum(WARE.dream * 50, 1) }),
    avail: () => !!runTier().dream,   // wirkt nur auf den Pulshieb (Baals Traum; im Abstieg nur in Traum-Kreisen)
    apply(g, p) { p.mods.pulse += WARE.dream; } },
};
const SHOP_IDS = Object.keys(SHOP_ITEMS);

/* Reiter des Ladens (Name: shop.tab.<id>); ng = erst ab dieser NG+-Stufe sichtbar.
   items = Pool des Reiters; jeder Besuch legt davon slots Plätze aus (Grundwaren zuerst, Krähenkarte +1 je Stufe).
   Mehr als SHOP_ROWS Waren: die Liste scrollt (g.shopTop) */
const SHOP_TABS = [
  { id: 'supplies', slots: 6, items: ['potion', 'dice', 'phoenix', 'warpaint', 'warhorn', 'ward', 'stoneskin', 'crowcoin', 'bloodlust',
    'whetstone', 'bonecharm', 'ragebrew', 'ration', 'shadowoil'] },
  { id: 'gear', slots: 5, items: ['blade', 'armor', 'heart', 'trollblood', 'boots', 'bracers', 'salamander', 'spurs', 'ironlung', 'fang',
    'wolfcloak', 'trophy', 'buckler', 'warbraid'] },
  { id: 'craft', slots: 5, items: ['relic', 'belt', 'brew', 'stormrune', 'quakestone', 'ravenwing', 'greed', 'chain', 'duelring', 'fieldkit',
    'crowmap', 'haggler', 'ancestor', 'warsong', 'fencer', 'stormblade', 'wedge', 'ironbelt', 'hexbone', 'harvestvial', 'bloodletter', 'scentherb'] },
  { id: 'hell', ng: 1, slots: 5, items: ['forbidden', 'hellsteel', 'thorns', 'soulcage', 'embers', 'headsman', 'wrathcrown', 'groundrune', 'ashurn',
    'usury', 'bloodpact', 'oath', 'cursebreaker', 'dreamcatcher'] },
];
const SHOP_ROWS = 7;       // sichtbare Zeilen der Warenliste
// Ziehen der Auslage: besessene, noch steigerbare Waren (Stammware) zählen owned-fach,
// was beim letzten Besuch auslag seen-fach, nach einem Knochenwürfel im Laden rerolled-fach
const SHOP_ROLL = { owned: 2, seen: 0.5, rerolled: 0.2 };

const Shop = {
  level(p, id) { return p.gear[id] || 0; },
  // Grundpreis × SHOP_PRICE (Heiltrank und Würfel core, Reliquien und Fluchbrecher ohne) × Preisfaktor der Stufe
  // (NG_PLUS.price, im Abstieg je Kreis mehr); Fluch Gier des Händlers (Albtraumsegen): alle Preise höher, auf 5 gerundet
  // Meisterschaft (Grad 90) und Feilschmünze: alle Preise niedriger; Höllenwaren der Hart-Stufe in Albtraum teurer
  price(p, id) {
    const it = SHOP_ITEMS[id], v = it.price(this.level(p, id));
    if (it.loan) return v;
    const base = SHOP_PRICE.flat.includes(id) ? 1 : SHOP_PRICE.coreIds.includes(id) ? SHOP_PRICE.core : SHOP_PRICE.base;
    const k = base * (runTier().price || 1) * curseV('greed') * (1 - ((g.mxPerks && g.mxPerks.haggle) || 0))
      * (1 - SHOP_HAGGLE * this.level(p, 'haggler')) * (it.ng === 1 && ngLevel() >= 2 ? HELL_NG2 : 1);
    return k !== 1 ? Math.round(v * k / 5) * 5 : v;
  },
  // Obergrenze: Waren mit Stufen erhalten je zweiter New-Game+-Stufe eine weitere (capGrow, außer fixedMax)
  max(id) {
    const it = SHOP_ITEMS[id], m = it.max;
    return Number.isFinite(m) && !it.fixedMax ? m + capGrow() : m;
  },
  locked(id) { return ngLevel() < (SHOP_ITEMS[id].ng || 0); },
  soldOut(p, id) { return this.level(p, id) >= this.max(id); },
  full(p, id) { const it = SHOP_ITEMS[id]; return !!(it.full && it.full(p)); },
  active(p, id) { return !!SHOP_ITEMS[id].buff && !!p.buffs[id]; },
  boughtNow(g, id) { return !!SHOP_ITEMS[id].once && !!g.merchant && !!g.merchant.bought[id]; },
  // Beschreibung samt Zusatz (Barbaren-Varianten); owned = schon im Besitz (Status) statt vor dem Kauf (Laden)
  desc(p, id, owned) {
    const it = SHOP_ITEMS[id];
    return withNote(tr((it.descKey && it.descKey(p, owned)) || 'shop.' + id + '.desc', it.desc(p, owned)), it, p);
  },
  // sichtbare Reiter: die Höllenwaren erst in New Game+
  tabs() { return SHOP_TABS.filter((tb) => ngLevel() >= (tb.ng || 0)); },

  /* ---------- Auslage ---------- */
  // darf ausliegen: Stufe erreicht, passender Barbar, eigene Bedingung
  fits(p, id) {
    const it = SHOP_ITEMS[id];
    return !this.locked(id) && (!it.hero || it.hero === heroId(p.hero)) && (!it.avail || it.avail(p));
  },
  slots(tb) { return tb.slots + this.level(g.player, 'crowmap'); },
  // Waren eines Reiters: die Auslage des Händlers (Entwicklermodus „volles Sortiment“: der ganze Pool)
  items(tb) {
    const p = g.player;
    if (Dev.on && Dev.fullShop) return tb.items.filter((id) => !SHOP_ITEMS[id].hero || SHOP_ITEMS[id].hero === heroId(p.hero));
    const st = g.merchant && g.merchant.stock && g.merchant.stock[tb.id];
    return st || tb.items.filter((id) => SHOP_ITEMS[id].core && this.fits(p, id));
  },
  // Auslage eines Reiters ziehen: have = schon ausliegend (Grundwaren), avoid = eben gesehen (seltener)
  rollTab(g, tb, avoid, avoidK, have) {
    const p = g.player, core = (id) => !!SHOP_ITEMS[id].core;
    const got = have ? have.slice() : tb.items.filter((id) => core(id) && this.fits(p, id));
    const w = {};
    for (const id of tb.items) {
      if (got.includes(id) || core(id) || !this.fits(p, id) || this.soldOut(p, id)) continue;
      let k = SHOP_ITEMS[id].w || 1;
      if (this.level(p, id) > 0 && Number.isFinite(SHOP_ITEMS[id].max)) k *= SHOP_ROLL.owned;   // Stammware
      if (avoid.includes(id)) k *= avoidK;
      w[id] = k;
    }
    while (got.length < this.slots(tb) && Object.keys(w).length) {
      const id = pickWeighted(w);
      got.push(id);
      delete w[id];
    }
    // Grundwaren zuerst, sonst in der Reihenfolge des Pools
    const at = (id) => (core(id) ? -1 : 0) * 1000 + tb.items.indexOf(id);
    return got.sort((a, b) => at(a) - at(b));
  },
  // neue Auslage für alle sichtbaren Reiter (summonMerchant); merkt sie sich für den nächsten Besuch
  rollStock(g, avoidK = SHOP_ROLL.seen) {
    const avoid = g.shopSeen || [], stock = {};
    for (const tb of this.tabs()) stock[tb.id] = this.rollTab(g, tb, avoid, avoidK);
    g.merchant.stock = stock;
    g.shopSeen = Object.values(stock).flat();
  },
  // Krähenkarte: die neuen Plätze füllen sich sofort
  topUp(g) {
    if (!g.merchant || !g.merchant.stock) return;
    for (const tb of this.tabs()) {
      const cur = g.merchant.stock[tb.id] || [];
      g.merchant.stock[tb.id] = this.rollTab(g, tb, [], 1, cur);
    }
    g.shopSeen = Object.values(g.merchant.stock).flat();
  },
  // Knochenwürfel im Laden: einmal je Besuch eine neue Auslage – was eben auslag, kommt kaum wieder
  rerollable(g) { return !!g.merchant && !g.merchant.rerolled; },
  reroll(g) {
    g.player.dice--;
    Stats.add('dice');
    this.rollStock(g, SHOP_ROLL.rerolled);
    g.merchant.rerolled = true;
  },
  // Auslage des Runensteins prüfen: nur bekannte Reiter und Waren, keine doppelten; ungültig → null
  cleanStock(o) {
    if (!o || typeof o !== 'object') return null;
    const out = {};
    for (const tb of SHOP_TABS) {
      const a = o[tb.id];
      if (!Array.isArray(a)) continue;
      out[tb.id] = [...new Set(a.filter((id) => tb.items.includes(id)))];
    }
    return Object.keys(out).length ? out : null;
  },

  // null = kaufbar, sonst i18n-Schlüssel des Grundes
  why(g, id) {
    const p = g.player, it = SHOP_ITEMS[id];
    if (this.locked(id)) return isEndless() ? 'shop.lockedEndless' : 'shop.locked';
    if (this.soldOut(p, id)) return 'shop.soldOut';
    if (this.active(p, id)) return 'shop.active';
    if (this.boughtNow(g, id)) return 'shop.oncePerVisit';
    const own = it.why && it.why(p);
    if (own) return own;
    if (this.full(p, id)) return 'shop.full';
    if (!it.loan && g.gold < this.price(p, id)) return 'shop.tooPoor';
    return null;
  },

  buy(g, id) {
    const p = g.player, it = SHOP_ITEMS[id];
    if (!it.loan) {
      const price = this.price(p, id);
      g.gold -= price;
      Stats.add('goldSpent', price);
    }
    Stats.add('bought');
    p.gear[id] = this.level(p, id) + 1;
    Deeds.on('buy', id, p.gear[id]);   // Ruhmestaten: Geizkragen verwirkt, Voll geschmiedet, Mit Blut besiegelt
    if (g.merchant) g.merchant.bought[id] = true;
    if (it.buff) p.buffs[id] = true;
    if (it.apply) it.apply(g, p);     // Reliquien wechseln selbst in die Segenswahl
  },

  // gekaufte Ausrüstung mit Stufen, für den Status-Bildschirm: [[id, n], …]
  gearList(p) {
    return SHOP_IDS.filter((id) => Number.isFinite(SHOP_ITEMS[id].max) && this.level(p, id) > 0).map((id) => [id, this.level(p, id)]);
  },
};

// Wucherbrief: beim nächsten Händler zahlt der Barbar zurück; was fehlt, kostet Lebensmaximum (nie unter LOAN.minHp)
// Grüße des Händlers: der allgemeine Vorrat, dazu doppelt gewichtet die des Reichs (am Kreistor des Endlosen Abstiegs
// stattdessen die Torgrüße) und der Stufe – Asche, Traum, im Aschentraum beide. Gezogen wird über g.merchant.greet.
// lookTier(): vor dem Kreistor gilt noch das Gesicht des alten Kreises.
function merchantGreets() {
  const look = lookTier().look, out = tr('shop.greet').slice();
  const twice = (key) => { const l = tr(key); out.push(...l, ...l); };
  twice(g.circleGate ? 'shop.greet.gate' : 'shop.greet.' + (BIOME[g.biome] ? g.biome : 'ruins'));
  if (look === 1 || look === 3) twice('shop.greet.ash');
  if (look >= 2) twice('shop.greet.dream');
  return out;
}

function settleDebt(g) {
  const p = g.player, due = p.mods.debt;
  if (!(due > 0)) return;
  p.mods.debt = 0;
  const paid = Math.min(g.gold, due);
  g.gold -= paid;
  const blood = Math.ceil((due - paid) / LOAN.blood);
  if (blood > 0) {
    p.maxHp = Math.max(LOAN.minHp, p.maxHp - blood); p.maxHpFlash = 1.2;
    p.hp = Math.min(p.hp, p.maxHp); p.hpLag = Math.min(p.hpLag, p.maxHp);
  }
  pushBanner(() => ({ title: tr('shop.debt.title'), sub: tr(blood > 0 ? 'shop.debt.blood' : 'shop.debt.paid', { n: fmtInt(paid), k: fmtInt(blood) }) }), { dur: 3, elite: true });
}

// Abschnitts-Vorräte verlöschen, sobald der nächste Händler kommt; gibt die erloschenen zurück
function expireBuffs(g) {
  const p = g.player, gone = Object.keys(p.buffs);
  p.buffs = {};
  return gone;
}

/* ---------- Münzen ---------- */
// Wert v als Münzen verstreuen: große zu 5, kleine zu 1–2; höchstens max Münzen – die letzte nimmt den Rest
function spillGold(g, x, y, v, max = 8) {
  const coins = [];
  if (max > 8) while (v > GOLD.big * 2 && coins.length < max - 8) { coins.push(GOLD.big * 2); v -= GOLD.big * 2; }
  const cap = coins.length + 7;
  while (v > 0) {
    const c = coins.length === cap ? v : v >= GOLD.big ? GOLD.big : Math.min(v, 1 + ((Math.random() * 2) | 0));
    coins.push(c);
    v -= c;
  }
  const big = max > 8;
  for (const c of coins) {
    g.coins.push({
      x: x + rand(-8, 8) * (big ? 6 : 1), y,
      vx: rand(-150, 150) * (big ? 1.8 : 1), vy: rand(-420, -240) * (big ? 1.3 : 1),
      v: c, big: c >= GOLD.big, t: 0, life: (hasEvent(g, 'goldrush') ? GOLD_RUSH.life : GOLD.life) / curseV('gold'),   // Goldrausch, Fluch Verfluchtes Gold
      ground: false, pull: false, spin: rand(0, 6),
    });
  }
}

// Beutel Gold nach einer Ereignis-Welle (Kopfgeld, Wette): Grundwert × Goldfaktoren × Wellenstaffel, gleich im Beutel
const purseGold = (p, id) => Math.round(EVENT_PURSE[id] * runTier().gold * p.mods.goldMul * (p.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1)
  * (1 + GOLD.perWave * (absWave() - 1)));
function payPurse(g, id) {
  const n = purseGold(g.player, id);
  g.gold += n;
  Stats.add('goldGained', n);
  Sfx.coin(true);
  return n;
}

function dropGold(g, e) {
  // Champions zahlen je Stufe (NG_PLUS.champGold: Normal vierfach, ab Hart ×2,5, dort gibt es mehr von ihnen),
  // das Kopfgeld-Ziel und der Schattenbarbar vierfach, der Blutmond verdoppelt alles,
  // New Game+ zahlt mehr (NG_PLUS.gold), Geierkralle und Krähenmünze ebenso, jedes Champion-Affix +50 % (AFFIX.gold),
  // Heimsuchungen nach ihrer Gefahr (hauntPay, js/hauntings.js)
  const mult = (e.bounty || e.duelist ? GOLD.elite : e.captain ? runTier().champGold * CAPTAIN.gold : e.elite ? runTier().champGold : 1) * eventMod(g, 'gold') * runTier().gold * g.player.mods.goldMul
    * (g.player.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1) * (1 + AFFIX.gold * (e.affixes ? e.affixes.length : 0)) * hauntPay()
    * vowGold();   // Bluteid (js/vows.js)
  spillGold(g, e.x, e.y - e.h * 0.5, Math.round(GOLD.role[e.T.role] * mult * (1 + GOLD.perWave * (absWave() - 1))));
  // einmalig: Hinweis, wofür das Gold gut ist
  if (!Store.get('baalbarian.goldHint', false) && !g.goldHinted) {
    g.goldHinted = true;                                       // einmal je Seitenaufruf …
    if (!g.practice) Store.set('baalbarian.goldHint', true);   // … gespeichert nur in echten Läufen (Testläufe speichern nichts)
    g.toast = { text: tr('toast.firstGold'), t: 4 };
  }
}

function updateCoins(g, dt) {
  const p = g.player;
  const magnet = GOLD.magnet + p.mods.magnet;
  for (const c of g.coins) {
    c.t += dt;
    c.spin += dt * 8;
    const dx = p.x - c.x, dy = (p.y - 40) - c.y;
    const d = Math.hypot(dx, dy);
    if (!p.dead && c.t > 0.35 && (c.pull || d < magnet)) {
      // Sog: wird schneller, je länger er zieht
      c.pull = true;
      const sp = 380 + 900 * Math.min(1, c.t * 0.5);
      c.vx = (dx / (d || 1)) * sp; c.vy = (dy / (d || 1)) * sp;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (d < GOLD.pickup) {
        c.dead = true;
        g.gold += c.v;
        Stats.add('goldGained', c.v);
        Sfx.coin(c.big);
        fxText(g, p.x + rand(-10, 10), p.y - 92, '+' + fmtInt(c.v), '#ffd34a', 12, 0.6);
        fxBurst(g, c.x, c.y, { n: 4, colors: ['#ffd34a', '#fff0a0'], spread: Math.PI * 2, speed: [30, 90], life: [0.15, 0.3], size: [1, 2], grav: 0, add: true, ground: false });
      }
      continue;
    }
    c.vy += 1500 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.y >= GROUND_Y - 4) {
      c.y = GROUND_Y - 4;
      c.vy = Math.abs(c.vy) > 120 ? -c.vy * 0.4 : 0;
      c.vx *= 0.6;
      c.ground = true;
    }
    c.x = clamp(c.x, Arena.l + 20, Arena.r - 20);
    c.life -= dt;
    if (c.life <= 0) c.dead = true;
  }
  g.coins = g.coins.filter((c) => !c.dead);
}

// Welle geschafft: alles Gold fliegt zum Barbaren
function gatherCoins(g) {
  for (const c of g.coins) { c.pull = true; c.t = Math.max(c.t, 0.35); }
}
