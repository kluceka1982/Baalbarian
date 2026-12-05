'use strict';

/* =========================================================
   Champion-Affixe (docs/zufalls-wellen.md §2): Champions tragen
   zufällige Zusatzregeln, die sich mit Kampfrolle und Eigenheit
   mischen. Wie viele, regelt NG_PLUS[n].waves (affixes, affix2,
   marked): Normal 1 (ab Welle 6 ein gezeichneter Champion je Welle),
   Hart 1 und zu 25 % 2, Albtraum 2.

   Affixe nutzen nur ergänzende Hooks – nie die, die einen Schritt
   übernehmen (think, beginAttack, attackTick, state, evade); die
   bleiben der Eigenheit (js/traits.js) vorbehalten:
     setup(e)              → im Konstruktor (Tempo, Panzerung)
     update(e, g, dt)      → jeden Schritt
     onHit(e, g, kind)     → nach einem Treffer
     onWound(e, g, n)      → der Champion hat dem Barbaren n Leben genommen (voller Treffer)
     onDeath(e, g)         → beim Tod
   Ausschlüsse: notSoul = nicht zu dieser getragenen Eigenheit (soulOf),
   notRole = nicht für diese Kampfrolle.
   Texte: affix.<id>, fx.* in js/i18n.js
   ========================================================= */

/* gold/score = Lohn je Affix (Gold +50 %, +100 Punkte), markedFrom = ab dieser Welle der gezeichnete Champion (Normal),
   vampiric.heal = Heilung × Schaden, vengeful = Feuertod wie der Feuerimp, swift = Lauftempo und Ausholen,
   ironclad = Hiebe, die abprallen, und ihr Schadensanteil, summoner = bei diesem Lebensanteil zwei Springer im Abstand dist,
   blazing = Glutspur (Abstand der Glutflecken, Lebensdauer, Breite, Brand), shrouded = alle every s für dur s fast
   unsichtbar (Deckkraft alpha), commanding = Radius des Rasens, thorned = Schaden je Hieb am Barbaren */
const AFFIX = {
  gold: 0.5, score: 100, markedFrom: 6,
  vampiric: { heal: 2 },
  vengeful: { r: 80, dmg: 1.2 },
  swift: { speed: 1.3, windup: 0.85 },
  ironclad: { plates: 3, dmg: 0.3 },
  summoner: { at: 0.5, n: 2, dist: 90 },
  blazing: { gap: 30, life: 2.5, w: 34, burn: 2, dps: 3 },
  shrouded: { every: 6, dur: 1.5, alpha: 0.12, fade: 0.25 },
  commanding: { r: 300, rage: 0.6 },
  thorned: { dmg: 2 },
};

const AFFIXES = {
  // Vampirisch: heilt sich um das Doppelte des Schadens, den er am Barbaren anrichtet (blocken oder ausweichen)
  vampiric: {
    col: '#e8283c', notSoul: ['cultist', 'drakeling'], notRole: 'ranged',   // Geschosse tragen keinen Angreifer; Hortdieb: zu viel Ausgleich
    onWound(e, g, n) {
      if (e.dead) return;
      const h = Math.min(e.maxHp - e.hp, Math.round(n * AFFIX.vampiric.heal));
      if (h <= 0) return;
      e.hp += h; e.hpShowT = 2.5;
      fxText(g, e.x, e.y - e.h - 24, '+' + fmtInt(h), '#ff4a5a', 15, 1.0);
      fxBurst(g, e.x, e.y - e.h / 2, { n: 14, jx: e.w / 2, jy: e.h / 2, colors: ['#ff2a3a', '#ff7a8a', '#8a0a14'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.4, 0.8], grav: -60, add: true, ground: false });
      Sfx.regen();
    },
  },
  // Rachsüchtig: zerplatzt kurz nach dem Tod wie der Feuerimp (nach dem Todesstoß wegrollen)
  vengeful: {
    col: '#ffd34a', notSoul: ['imp', 'colossus', 'berserker', 'bonecolossus'],   // platzen ohnehin bzw. stürmen nach dem Tod noch einmal
    onDeath(e, g) {
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: HAZARD.blast.fuse, r: AFFIX.vengeful.r, dmg: Math.round(e.dmg * AFFIX.vengeful.dmg), src: e.type });
      Sfx.fuse();
    },
  },
  // Flink: schneller unterwegs, kürzeres Ausholen
  swift: {
    col: '#6ae8ff',
    setup(e) { e.speed *= AFFIX.swift.speed; e.windupMul *= AFFIX.swift.windup; },
    update(e, g, dt) {
      if (Math.abs(e.vx) > 40 && e.y >= GROUND_Y && Math.random() < dt * 14) {
        fxBurst(g, e.x - Math.sign(e.vx) * e.w * 0.4, GROUND_Y - rand(4, e.h * 0.8), { n: 1, colors: ['#6ae8ff', '#c8f8ff'], angle: e.vx > 0 ? Math.PI : 0, spread: 0.2, speed: [40, 90], life: [0.15, 0.3], size: [1, 2], grav: 0, add: true, ground: false });
      }
    },
  },
  // Gepanzert: die ersten Hiebe prallen ab (kein Taumeln, wenig Schaden) – ein Tritt bricht die Panzerung sofort
  ironclad: {
    col: '#a8bcd8', notSoul: ['reefclaw', 'frostwarden'],   // igelt sich ohnehin ein bzw. friert fest
    setup(e) { e.plates = AFFIX.ironclad.plates; },
  },
  // Beschwörer: ruft bei halbem Leben zwei Springer seines Reichs durch Portale (ohne Aschehäufchen)
  summoner: {
    col: '#ff7ad0', notSoul: 'bonecolossus',   // setzt sich ohnehin wieder zusammen
    onHit(e, g) {
      if (e.called || e.dead || e.hp > e.maxHp * AFFIX.summoner.at || g.stage !== 'wave') return;
      e.called = true;
      const type = biomeOfType(e.type).roster.lunger;
      for (let i = 0; i < AFFIX.summoner.n; i++) {
        const side = i % 2 ? 1 : -1;
        const x = clamp(e.x + side * AFFIX.summoner.dist, Arena.l + 30, Arena.r - 30);
        const m = new Enemy(type, x, g.diff, {});
        m.summoned = true;
        m.facing = g.player.x >= x ? 1 : -1;
        g.enemies.push(m);
        g.portals.push({ x, t: 0, dur: 1.1, h: m.h });
      }
      fxText(g, e.x, e.y - e.h - 44, tr('fx.summon'), AFFIXES.summoner.col, 16, 1.2);
      Sfx.howl();
    },
  },
  // Brennend: hinterlässt beim Laufen eine Glutspur, die den Barbaren in Brand setzt (springen)
  blazing: {
    col: '#ff8a2a',
    update(e, g, dt) {
      if (e.ghost || e.y < GROUND_Y - 1) return;
      if (e.emberX === undefined) e.emberX = e.x;
      if (Math.abs(e.x - e.emberX) < AFFIX.blazing.gap) return;
      e.emberX = e.x;
      g.hazards.push({ kind: 'ember', x: e.x, t: 0, life: AFFIX.blazing.life, src: e.type });
    },
  },
  // Schattenhaft: wird alle paar Sekunden fast unsichtbar – bleibt aber treffbar
  shrouded: {
    col: '#9a6aff', notSoul: ['drowned', 'phantom', 'dunestalker', 'voidstalker'],   // abgetaucht, körperlos bzw. blinzelt
    update(e, g, dt) {
      const S = AFFIX.shrouded;
      if (e.veilCd === undefined) e.veilCd = rand(1.5, S.every);
      if (e.veil > 0) { e.veil -= dt; return; }
      if (e.ghost) return;
      e.veilCd -= dt;
      if (e.veilCd > 0) return;
      e.veilCd = S.every; e.veil = S.dur;
      fxBurst(g, e.x, e.y - e.h / 2, { n: 12, jx: e.w / 2, jy: e.h / 2, colors: ['#3a2450', '#6a4a9a', '#1a1028'], angle: -Math.PI / 2, spread: 1.2, speed: [20, 70], life: [0.4, 0.8], grav: -30, drag: 1.5, ground: false });
      Sfx.burrow();
    },
  },
  // Gebieter: Gegner ringsum sind rasend, solange er lebt (wie beim Kriegsschrei)
  commanding: {
    col: '#f0e0b0', notSoul: ['warlord', 'gravehound', 'wyrmspeaker'],   // Kriegsschrei, Rudelheulen bzw. Schuppensegen
    update(e, g) {
      if (e.ghost) return;
      for (const o of g.enemies) {
        if (o === e || o.dead || o.bounty || o.duelist || Math.abs(o.x - e.x) > AFFIX.commanding.r) continue;
        o.rageT = Math.max(o.rageT, AFFIX.commanding.rage);
      }
    },
  },
  // Stachelhaut: jeder Hieb auf ihn kostet den Barbaren Leben – Tritte und Erdspalter nicht
  // (der Doppelschnitt der Krallen kostet nur einmal je Angriff)
  thorned: {
    col: '#9ad84a',
    onHit(e, g, kind) {
      const p = g.player, a = p.attack;
      if (kind !== 'slash' || p.dead || Dev.god) return;
      if (a) { a.thorned = a.thorned || new Set(); if (a.thorned.has(e)) return; a.thorned.add(e); }
      const n = Math.min(AFFIX.thorned.dmg, p.hp);
      Stats.hurt(n);
      p.hp -= n;
      p.calmT = 0;
      g.waveDamaged = true;
      Deeds.on('hurt', e);
      fxText(g, p.x, p.y - 100, '−' + fmtInt(n), '#b8ff6a', 15, 0.7);
      fxBurst(g, p.x + p.facing * 20, p.y - 50, { n: 6, colors: ['#9ad84a', '#4a8a2a', '#e8ffb0'], angle: -Math.PI / 2, spread: 2, speed: [40, 140], life: [0.2, 0.4], size: [1, 2], grav: 300 });
      Sfx.thorn();
      if (p.hp <= 0 && !cheatDeath(g)) { g.lastFoe = e.type; playerDie(g); }
    },
  },
};
const AFFIX_IDS = Object.keys(AFFIXES);

// darf dieser Gegnertyp das Affix tragen? (Ausschlüsse nach getragener Eigenheit und Kampfrolle)
function affixAllowed(id, type) {
  const A = AFFIXES[id];
  const no = A.notSoul ? [].concat(A.notSoul) : [];
  return !no.includes(soulOf(type)) && !(A.notRole && ENEMY_TYPES[type].role === A.notRole);
}

// Affixe für einen Champion würfeln (zwei gleiche gibt es nicht); ?affix=… legt sie fest
function rollAffixes(type, ng, k) {
  if (START_AFFIX) return START_AFFIX.slice();
  const W = tierRow(ng).waves;
  if (k === undefined) k = W.affixes + (Math.random() < W.affix2 ? 1 : 0);
  const pool = AFFIX_IDS.filter((id) => affixAllowed(id, type));
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, k);
}

// Hook aller Affixe eines Gegners aufrufen
function affixDo(e, hook, g, a) {
  if (!e.affixes) return;
  for (const id of e.affixes) { const h = AFFIXES[id][hook]; if (h) h(e, g, a); }
}

// Deckkraft eines schattenhaften Champions (1 = voll sichtbar)
function veilAlpha(e) {
  if (!(e.veil > 0)) return 1;
  const S = AFFIX.shrouded;
  const k = Math.min(1, (S.dur - e.veil) / S.fade, e.veil / S.fade);
  return 1 - k * (1 - S.alpha);
}

// Gepanzert: Hieb oder Wirbel prallt ab (gibt den Schadensfaktor zurück); Tritt, Erdspalter und Fluchbruch brechen die Panzerung
function ironcladHit(g, e, kind) {
  if (!(e.plates > 0)) return 1;
  if (kind === 'kick' || kind === 'smash' || kind === 'hex') {
    e.plates = 0;
    fxText(g, e.x, e.y - e.h - 30, tr('fx.armorBroken'), AFFIXES.ironclad.col, 15, 1.1);
    fxSparks(g, e.x, e.y - e.h * 0.55, g.player.facing, ['#ffffff', '#c8d8f0', '#7a8aa8'], 14);
    Sfx.shieldBreak();
    return 1;
  }
  if (kind !== 'slash' && kind !== 'whirl') return 1;
  e.plates--;
  e.platedHit = true;          // liest Enemy.armored: kein Taumeln
  fxText(g, e.x, e.y - e.h - 16, tr('fx.glances'), AFFIXES.ironclad.col, 13, 0.8);
  fxSparks(g, e.x - g.player.facing * e.w * 0.2, e.y - e.h * 0.6, -g.player.facing, ['#ffffff', '#c8d8f0', '#8fa8d8'], 8);
  Sfx.clang();
  return AFFIX.ironclad.dmg;
}

// Glutspur (Brennend): versengt den Barbaren, solange er darin steht
function updateEmber(g, h) {
  const p = g.player;
  if (!p.dead && p.onGround && Math.abs(p.x - h.x) < AFFIX.blazing.w / 2 + p.w / 4) afflict(g, 'fire', AFFIX.blazing.burn, AFFIX.blazing.dps, h.src);
  if (Math.random() < 0.08) fxBurst(g, h.x + rand(-10, 10), GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [20, 70], life: [0.2, 0.5], size: [1, 2], grav: -60, add: true, ground: false });
  if (h.t > h.life) h.dead = true;
}
