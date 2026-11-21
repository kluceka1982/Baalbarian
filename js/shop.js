'use strict';

/* =========================================================
   Gold & Händler: Gegner lassen Münzen fallen, nach jeder
   Champion-Welle (alle 5 Wellen) tritt ein Händler in die
   Arena. Alles gilt nur für den laufenden Durchlauf.
   Texte: shop.<id>.name / shop.<id>.desc in js/i18n.js,
   Platzhalter aus desc() – Zahlen über fmtInt / fmtDec1.
   ========================================================= */

const GOLD = {
  role: { lunger: 2, guard: 3, ranged: 3, heavy: 6 },   // Grundwert je Kampfrolle
  elite: 4,              // Champions zahlen vierfach
  perWave: 0.04,         // +4 % je Welle
  magnet: 120,           // ab dieser Entfernung fliegen Münzen zum Barbaren
  pickup: 28,
  life: 14,              // danach verglühen liegengebliebene Münzen (letzte 3 s blinkend)
  big: 5,                // ab diesem Wert eine große Münze
};

const POTION = { max: 3, heal: 0.4, cd: 0.6 };

// Waren in der Reihenfolge der Ladenliste; level = Anzahl der bisherigen Käufe
const SHOP_ITEMS = {
  potion: { icon: 'potion', max: Infinity, price: () => 30,
    desc: () => ({ n: fmtInt(POTION.heal * 100), max: fmtInt(POTION.max) }),
    full: (p) => p.potions >= POTION.max,
    apply(g, p) { p.potions++; } },
  blade: { icon: 'blade', max: 3, price: (lv) => [60, 110, 180][lv],
    desc: () => ({ n: fmtInt(12) }),
    apply(g, p) { p.mods.slashDmg += 0.12; p.mods.kickDmg += 0.12; } },
  armor: { icon: 'armor', max: 3, price: (lv) => [70, 130, 210][lv],
    desc: () => ({ n: fmtInt(10) }),
    apply(g, p) { p.mods.dmgTaken -= 0.1; } },
  trollblood: { icon: 'troll', max: 3, price: (lv) => [60, 120, 190][lv],
    desc: () => ({ n: fmtDec1(0.4), s: fmtInt(3) }),
    apply(g, p) { p.mods.regen += 0.4; } },
  phoenix: { icon: 'phoenix', max: Infinity, price: (lv) => Math.round(250 * Math.pow(1.5, lv) / 5) * 5,
    desc: () => ({ n: fmtInt(50) }),
    full: (p) => p.phoenix > 0,
    apply(g, p) { p.phoenix = 1; } },
  relic: { icon: 'relic', max: Infinity, price: (lv) => 120 + 60 * lv,
    desc: () => ({}),
    apply(g) { openBoonFromShop(); } },
  dice: { icon: 'dice', max: Infinity, price: () => 40,
    desc: () => ({ max: fmtInt(3) }),
    full: (p) => p.dice >= 3,
    apply(g, p) { p.dice++; } },
};
const SHOP_IDS = Object.keys(SHOP_ITEMS);

const Shop = {
  level(p, id) { return p.gear[id] || 0; },
  price(p, id) { return SHOP_ITEMS[id].price(this.level(p, id)); },
  soldOut(p, id) { return this.level(p, id) >= SHOP_ITEMS[id].max; },
  full(p, id) { const it = SHOP_ITEMS[id]; return !!(it.full && it.full(p)); },

  // null = kaufbar, sonst i18n-Schlüssel des Grundes
  why(g, id) {
    const p = g.player;
    if (this.soldOut(p, id)) return 'shop.soldOut';
    if (this.full(p, id)) return 'shop.full';
    if (g.gold < this.price(p, id)) return 'shop.tooPoor';
    return null;
  },

  buy(g, id) {
    const p = g.player, it = SHOP_ITEMS[id];
    g.gold -= this.price(p, id);
    p.gear[id] = this.level(p, id) + 1;
    it.apply(g, p);
  },

  // gekaufte Ausrüstung mit Stufen, für das Pausemenü: [[id, n], …]
  gearList(p) {
    return ['blade', 'armor', 'trollblood'].filter((id) => this.level(p, id) > 0).map((id) => [id, this.level(p, id)]);
  },
};

/* ---------- Münzen ---------- */
function dropGold(g, e) {
  // Champions und das Kopfgeld-Ziel zahlen vierfach, der Blutmond verdoppelt alles
  const mult = (e.elite || e.bounty ? GOLD.elite : 1) * eventMod(g, 'gold');
  let v = Math.round(GOLD.role[e.T.role] * mult * (1 + GOLD.perWave * (g.wave - 1)));
  // in Münzen stückeln: große zu 5, kleine zu 1–2, höchstens 8 – die letzte nimmt den Rest
  const coins = [];
  while (v > 0) {
    const c = coins.length === 7 ? v : v >= GOLD.big ? GOLD.big : Math.min(v, 1 + ((Math.random() * 2) | 0));
    coins.push(c);
    v -= c;
  }
  for (const c of coins) {
    g.coins.push({
      x: e.x + rand(-8, 8), y: e.y - e.h * 0.5,
      vx: rand(-150, 150), vy: rand(-420, -240),
      v: c, big: c >= GOLD.big, t: 0, life: GOLD.life,
      ground: false, pull: false, spin: rand(0, 6),
    });
  }
  // einmalig: Hinweis, wofür das Gold gut ist
  if (!Store.get('baalbarian.goldHint', false)) {
    Store.set('baalbarian.goldHint', true);
    g.toast = { text: tr('toast.firstGold'), t: 4 };
  }
}

function updateCoins(g, dt) {
  const p = g.player;
  for (const c of g.coins) {
    c.t += dt;
    c.spin += dt * 8;
    const dx = p.x - c.x, dy = (p.y - 40) - c.y;
    const d = Math.hypot(dx, dy);
    if (!p.dead && c.t > 0.35 && (c.pull || d < GOLD.magnet)) {
      // Sog: wird schneller, je länger er zieht
      c.pull = true;
      const sp = 380 + 900 * Math.min(1, c.t * 0.5);
      c.vx = (dx / (d || 1)) * sp; c.vy = (dy / (d || 1)) * sp;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (d < GOLD.pickup) {
        c.dead = true;
        g.gold += c.v;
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
    c.x = clamp(c.x, 20, ARENA_W - 20);
    c.life -= dt;
    if (c.life <= 0) c.dead = true;
  }
  g.coins = g.coins.filter((c) => !c.dead);
}

// Welle geschafft: alles Gold fliegt zum Barbaren
function gatherCoins(g) {
  for (const c of g.coins) { c.pull = true; c.t = Math.max(c.t, 0.35); }
}
