'use strict';

/* =========================================================
   Gold & Händler: Gegner lassen Münzen fallen, nach jedem
   Boss (alle 5 Wellen) und zu Beginn jedes New Game+ tritt
   ein Händler in die Arena. Sein Laden hat Reiter (SHOP_TABS).
   Alles gilt für den laufenden Lauf (auch über New Game+;
   Waren mit Stufen erhalten je NG+-Stufe eine weitere).
   Texte: shop.<id>.name / shop.<id>.desc in js/i18n.js,
   Platzhalter aus desc() – Zahlen über fmtInt / fmtDec1.
   ========================================================= */

const GOLD = {
  role: { lunger: 2, guard: 3, ranged: 3, heavy: 6, duelist: SHADOW.gold },   // Grundwert je Kampfrolle (duelist = Schattenbarbar)
  elite: 4,              // Champions zahlen vierfach
  perWave: 0.04,         // +4 % je Welle
  magnet: 120,           // ab dieser Entfernung fliegen Münzen zum Barbaren
  pickup: 28,
  life: 14,              // danach verglühen liegengebliebene Münzen (letzte 3 s blinkend)
  big: 5,                // ab diesem Wert eine große Münze
};

const POTION = { max: 3, heal: 0.4, cd: 0.6 };
const BLOODLUST_HEAL = 3;   // Blutrauschtrunk: Leben je Kill
// Trankplätze samt Trankgürtel
const potionMax = (p) => POTION.max + ((p.gear && p.gear.belt) || 0);

// New-Game+-Stufe des laufenden Laufs (0 vor dem ersten Abspann)
const ngLevel = () => (typeof g !== 'undefined' && g.ng) || 0;
// Preis einer Stufe; jenseits der Liste (New Game+) je Stufe × 1,5, auf 5 gerundet
const tier = (list, lv) => (lv < list.length ? list[lv]
  : Math.round(list[list.length - 1] * Math.pow(1.5, lv - list.length + 1) / 5) * 5);

/* Waren; level = Anzahl der bisherigen Käufe.
   max      Stufen (endlich) – erhalten je NG+-Stufe eine weitere, außer fixedMax
   ng       erst ab dieser New-Game+-Stufe kaufbar (Höllenwaren)
   buff     Abschnitts-Vorrat: wirkt bis zum nächsten Händler (p.buffs)
   once     je Händlerbesuch nur einmal
   full(p)  gerade nichts mehr tragbar */
const SHOP_ITEMS = {
  /* ---- Vorräte ---- */
  potion: { icon: 'potion', max: Infinity, price: () => 40,
    desc: (p) => ({ n: fmtInt((POTION.heal + p.mods.potionHeal) * 100), max: fmtInt(potionMax(p)) }),
    full: (p) => p.potions >= potionMax(p),
    apply(g, p) { p.potions++; } },
  phoenix: { icon: 'phoenix', max: Infinity, price: (lv) => Math.round(300 * Math.pow(1.5, lv) / 5) * 5,
    desc: () => ({ n: fmtInt(50) }),
    full: (p) => p.phoenix >= p.mods.phoenixMax,
    apply(g, p) { p.phoenix++; } },
  dice: { icon: 'dice', max: Infinity, price: () => 50,
    desc: () => ({ max: fmtInt(3) }),
    full: (p) => p.dice >= 3,
    apply(g, p) { p.dice++; } },
  warpaint: { icon: 'warpaint', max: Infinity, buff: true, price: () => 110,
    desc: () => ({ n: fmtInt(25) }) },
  warhorn: { icon: 'warhorn', max: Infinity, buff: true, price: () => 100,
    desc: () => ({}) },
  ward: { icon: 'ward', max: Infinity, buff: true, price: () => 75,
    desc: () => ({}) },
  stoneskin: { icon: 'stoneskin', max: Infinity, buff: true, price: () => 110,     // js/combat.js damagePlayer
    desc: () => ({ n: fmtInt(20) }) },
  crowcoin: { icon: 'crowcoin', max: Infinity, buff: true, price: () => 90,        // dropGold
    desc: () => ({ n: fmtInt(50) }) },
  bloodlust: { icon: 'bloodlust', max: Infinity, buff: true, price: () => 100,     // js/combat.js killEnemy
    desc: () => ({ n: fmtInt(BLOODLUST_HEAL) }) },

  /* ---- Rüstzeug ---- */
  blade: { icon: 'blade', max: 5, price: (lv) => tier([75, 140, 225, 330, 460], lv),
    desc: () => ({ n: fmtInt(12) }),
    apply(g, p) { p.mods.slashDmg += 0.12; p.mods.kickDmg += 0.12; } },
  armor: { icon: 'armor', max: 5, price: (lv) => tier([90, 165, 260, 380, 520], lv),
    desc: () => ({ n: fmtInt(10) }),
    apply(g, p) { p.mods.dmgTaken *= 0.9; } },       // multiplikativ: nähert sich nie 0
  heart: { icon: 'heart', max: 5, price: (lv) => tier([75, 140, 215, 310, 430], lv),
    desc: () => ({ n: fmtInt(20) }),
    apply(g, p) { p.maxHp += 20; p.maxHpFlash = 1.2; p.hp = Math.min(p.maxHp, p.hp + 20); } },
  trollblood: { icon: 'troll', max: 5, price: (lv) => tier([75, 150, 240, 350, 480], lv),
    desc: () => ({ n: fmtDec1(0.4), s: fmtInt(3) }),
    apply(g, p) { p.mods.regen += 0.4; } },
  boots: { icon: 'boots', max: 5, price: (lv) => tier([65, 120, 190, 280, 390], lv),
    desc: () => ({ n: fmtInt(6), k: fmtInt(10) }),
    apply(g, p) { p.mods.speed += 0.06; p.mods.rollCost = Math.max(0.2, p.mods.rollCost - 0.1); } },
  bracers: { icon: 'bracers', max: 5, price: (lv) => tier([70, 125, 200, 295, 410], lv),
    desc: () => ({ n: fmtInt(15), k: fmtInt(20) }),
    apply(g, p) { p.mods.blockCost *= 0.85; p.mods.blockChip *= 0.8; } },
  salamander: { icon: 'salamander', max: 5, price: (lv) => tier([55, 105, 165, 240, 335], lv),
    desc: () => ({ n: fmtInt(25) }),
    apply(g, p) { p.mods.dotTaken *= 0.75; } },
  spurs: { icon: 'spurs', max: 5, price: (lv) => tier([65, 120, 190, 280, 390], lv),
    desc: () => ({ n: fmtInt(15), k: fmtInt(20) }),
    apply(g, p) { p.mods.kickDmg += 0.15; p.mods.kickKb += 0.2; } },
  ironlung: { icon: 'ironlung', max: 5, price: (lv) => tier([60, 115, 180, 265, 370], lv),
    desc: () => ({ n: fmtInt(15) }),
    apply(g, p) { p.mods.staminaRegen += 0.15; } },
  fang: { icon: 'fang', max: 5, price: (lv) => tier([80, 150, 235, 345, 480], lv),
    desc: () => ({ n: fmtInt(1) }),
    apply(g, p) { p.mods.killHeal += 1; } },

  /* ---- Arkana ---- */
  relic: { icon: 'relic', max: Infinity, price: (lv) => 150 + 75 * lv,
    desc: () => ({}),
    apply() { openBoonFromShop(false); } },
  belt: { icon: 'belt', max: 3, fixedMax: true, price: (lv) => tier([110, 200, 320], lv),
    desc: () => ({}),
    apply(g, p) { p.potions++; } },      // der neue Platz kommt gefüllt
  brew: { icon: 'brew', max: 5, price: (lv) => tier([90, 150, 225, 330, 460], lv),
    desc: () => ({ n: fmtInt(10) }),
    apply(g, p) { p.mods.potionHeal += 0.1; } },
  stormrune: { icon: 'stormrune', max: 5, price: (lv) => tier([100, 175, 265, 380, 520], lv),
    desc: () => ({ n: fmtInt(15), k: fmtInt(20) }),
    apply(g, p) { p.mods.energyGain += 0.15; p.mods.whirlDmg += 0.2; } },
  quakestone: { icon: 'quakestone', max: 5, price: (lv) => tier([100, 175, 265, 380, 520], lv),
    desc: () => ({ s: fmtInt(1), n: fmtInt(25), min: fmtInt(SMASH.cdMin) }),
    apply(g, p) { p.mods.smashCdCut += 1; p.mods.smashDmg += 0.25; } },
  ravenwing: { icon: 'ravenwing', max: 4, fixedMax: true, price: (lv) => tier([75, 140, 215, 310], lv),
    desc: () => ({ n: fmtInt(10), k: fmtInt(10) }),
    apply(g, p) { p.mods.jump += 0.1; p.mods.smashRadius += 0.1; } },
  greed: { icon: 'greed', max: 5, price: (lv) => tier([90, 150, 225, 330, 460], lv),
    desc: () => ({ n: fmtInt(15) }),
    apply(g, p) { p.mods.goldMul += 0.15; p.mods.magnet += 40; } },
  chain: { icon: 'chain', max: 5, price: (lv) => tier([85, 155, 240, 350, 480], lv),
    desc: () => ({ n: fmtInt(8) }),
    apply(g, p) { p.mods.whirlRadius += 0.08; } },
  duelring: { icon: 'duelring', max: 3, fixedMax: true, price: (lv) => tier([90, 170, 270], lv),
    desc: () => ({ n: fmtInt(20) }),
    apply(g, p) { p.mods.perfectWindow += PLAYER.perfectWindow * 0.2; } },
  fieldkit: { icon: 'fieldkit', max: 5, price: (lv) => tier([70, 130, 205, 300, 420], lv),
    desc: () => ({ n: fmtInt(5) }),
    apply(g, p) { p.mods.waveHeal += 0.05; } },

  /* ---- Höllenwaren (nur New Game+, feste Obergrenzen) ---- */
  hellsteel: { icon: 'hellsteel', ng: 1, max: 3, fixedMax: true, price: (lv) => tier([375, 560, 800], lv),
    desc: () => ({ n: fmtInt(20) }),
    apply(g, p) { p.mods.allDmg += 0.2; } },
  thorns: { icon: 'thorns', ng: 1, max: 3, fixedMax: true, price: (lv) => tier([325, 500, 720], lv),
    desc: () => ({ n: fmtInt(40) }),
    apply(g, p) { p.mods.thorns += 0.4; } },
  soulcage: { icon: 'soulcage', ng: 1, max: 1, fixedMax: true, price: () => 440,
    desc: () => ({}),
    apply(g, p) { p.mods.soulPotion = true; } },
  embers: { icon: 'embers', ng: 1, max: 2, fixedMax: true, price: (lv) => tier([375, 600], lv),
    desc: () => ({}),
    apply(g, p) { p.mods.phoenixMax += 1; } },
  headsman: { icon: 'headsman', ng: 1, max: 3, fixedMax: true, price: (lv) => tier([350, 525, 750], lv),
    desc: (p, owned) => ({ n: fmtInt(Math.round((p.mods.execute + (owned ? 0 : 0.05)) * 100)), k: fmtInt(5) }),   // Schwelle nach dem Kauf (im Status: die jetzige)
    apply(g, p) { p.mods.execute += 0.05; } },
  wrathcrown: { icon: 'wrathcrown', ng: 1, max: 2, fixedMax: true, price: (lv) => tier([400, 600], lv),
    desc: () => ({ n: fmtInt(4) }),
    apply(g, p) { p.mods.frenzy += 0.04; } },
  forbidden: { icon: 'forbidden', ng: 2, max: Infinity, once: true, price: (lv) => 600 + 300 * lv,
    desc: () => ({}),
    apply() { openBoonFromShop(true); } },
  bloodpact: { icon: 'bloodpact', ng: 2, max: 1, fixedMax: true, price: () => 500,
    desc: () => ({ n: fmtInt(35), k: fmtInt(20) }),
    apply(g, p) {
      p.mods.allDmg += 0.35;
      p.maxHp = Math.round(p.maxHp * 0.8); p.maxHpFlash = 1.2;
      p.hp = Math.min(p.hp, p.maxHp); p.hpLag = Math.min(p.hpLag, p.maxHp);
    } },
  oath: { icon: 'oath', ng: 2, max: 1, fixedMax: true, price: () => 650,       // lädt „Unbeugsam“ bei jedem Händler neu (summonMerchant)
    desc: () => ({ n: fmtInt(30) }),
    apply(g, p) { p.mods.oath = true; p.mods.undying = true; } },
};
const SHOP_IDS = Object.keys(SHOP_ITEMS);

// Reiter des Ladens (Name: shop.tab.<id>); ng = erst ab dieser NG+-Stufe sichtbar.
// Mehr als SHOP_ROWS Waren: die Liste scrollt (g.shopTop)
const SHOP_TABS = [
  { id: 'supplies', items: ['potion', 'phoenix', 'dice', 'warpaint', 'warhorn', 'ward', 'stoneskin', 'crowcoin', 'bloodlust'] },
  { id: 'gear', items: ['blade', 'armor', 'heart', 'trollblood', 'boots', 'bracers', 'salamander', 'spurs', 'ironlung', 'fang'] },
  { id: 'craft', items: ['relic', 'belt', 'brew', 'stormrune', 'quakestone', 'ravenwing', 'greed', 'chain', 'duelring', 'fieldkit'] },
  { id: 'hell', ng: 1, items: ['hellsteel', 'thorns', 'soulcage', 'embers', 'headsman', 'wrathcrown', 'forbidden', 'bloodpact', 'oath'] },
];
const SHOP_ROWS = 7;       // sichtbare Zeilen der Warenliste

const Shop = {
  level(p, id) { return p.gear[id] || 0; },
  // Fluch Gier des Händlers (Albtraumsegen): alle Preise höher, auf 5 gerundet
  // Meisterschaft (Grad 90): alle Preise niedriger
  price(p, id) {
    const v = SHOP_ITEMS[id].price(this.level(p, id));
    const k = (cursed('greed') ? CURSE.greed : 1) * (1 - ((g.mxPerks && g.mxPerks.haggle) || 0));
    return k !== 1 ? Math.round(v * k / 5) * 5 : v;
  },
  // Obergrenze: Waren mit Stufen erhalten je New-Game+-Stufe eine weitere (außer fixedMax)
  max(id) {
    const it = SHOP_ITEMS[id], m = it.max;
    return Number.isFinite(m) && !it.fixedMax ? m + ngLevel() : m;
  },
  locked(id) { return ngLevel() < (SHOP_ITEMS[id].ng || 0); },
  soldOut(p, id) { return this.level(p, id) >= this.max(id); },
  full(p, id) { const it = SHOP_ITEMS[id]; return !!(it.full && it.full(p)); },
  active(p, id) { return !!SHOP_ITEMS[id].buff && !!p.buffs[id]; },
  boughtNow(g, id) { return !!SHOP_ITEMS[id].once && !!g.merchant && !!g.merchant.bought[id]; },
  // sichtbare Reiter: die Höllenwaren erst in New Game+
  tabs() { return SHOP_TABS.filter((tb) => ngLevel() >= (tb.ng || 0)); },

  // null = kaufbar, sonst i18n-Schlüssel des Grundes
  why(g, id) {
    const p = g.player;
    if (this.locked(id)) return 'shop.locked';
    if (this.soldOut(p, id)) return 'shop.soldOut';
    if (this.active(p, id)) return 'shop.active';
    if (this.boughtNow(g, id)) return 'shop.oncePerVisit';
    if (this.full(p, id)) return 'shop.full';
    if (g.gold < this.price(p, id)) return 'shop.tooPoor';
    return null;
  },

  buy(g, id) {
    const p = g.player, it = SHOP_ITEMS[id];
    const price = this.price(p, id);
    g.gold -= price;
    Stats.add('goldSpent', price);
    Stats.add('bought');
    p.gear[id] = this.level(p, id) + 1;
    if (g.merchant) g.merchant.bought[id] = true;
    if (it.buff) p.buffs[id] = true;
    if (it.apply) it.apply(g, p);     // Reliquien wechseln selbst in die Segenswahl
  },

  // gekaufte Ausrüstung mit Stufen, für den Status-Bildschirm: [[id, n], …]
  gearList(p) {
    return SHOP_IDS.filter((id) => Number.isFinite(SHOP_ITEMS[id].max) && this.level(p, id) > 0).map((id) => [id, this.level(p, id)]);
  },
};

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
      v: c, big: c >= GOLD.big, t: 0, life: (hasEvent(g, 'goldrush') ? GOLD_RUSH.life : GOLD.life) / (cursed('gold') ? CURSE.gold : 1),   // Goldrausch, Fluch Verfluchtes Gold
      ground: false, pull: false, spin: rand(0, 6),
    });
  }
}

function dropGold(g, e) {
  // Champions, das Kopfgeld-Ziel und der Schattenbarbar zahlen vierfach, der Blutmond verdoppelt alles,
  // New Game+ zahlt mehr (NG_PLUS.gold), Geierkralle und Krähenmünze ebenso, jedes Champion-Affix +50 % (AFFIX.gold)
  const mult = (e.elite || e.bounty || e.duelist ? GOLD.elite : 1) * eventMod(g, 'gold') * ngOf(g.ng).gold * g.player.mods.goldMul
    * (g.player.buffs.crowcoin ? 1.5 : 1) * (1 + AFFIX.gold * (e.affixes ? e.affixes.length : 0));
  spillGold(g, e.x, e.y - e.h * 0.5, Math.round(GOLD.role[e.T.role] * mult * (1 + GOLD.perWave * (g.wave - 1))));
  // einmalig: Hinweis, wofür das Gold gut ist
  if (!Store.get('baalbarian.goldHint', false)) {
    Store.set('baalbarian.goldHint', true);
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
