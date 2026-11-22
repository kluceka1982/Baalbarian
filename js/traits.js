'use strict';

/* =========================================================
   Gegner-Eigenheiten: ab dem Finsterwald hat jeder Gegnertyp
   eine eigene Mechanik zusätzlich zu seiner Kampfrolle.
   Die Blutruinen (Ghul, Kultist, Skelettschütze, Brut) bleiben
   ohne Eigenheit – dort lernt man die Grundregeln.

   Hooks (alle optional), aufgerufen aus Enemy (js/entities.js)
   und dem Kampfsystem (js/combat.js):
     think(e, g, p, dist, dir)  → true = Eigenheit übernimmt diesen Schritt
     windup(e, g)               → Optionen für startWindup ({ special, windup, unblockable })
     beginAttack(e, g, p)       → true = ersetzt den normalen Angriff
     attackTick(e, g, p)        → true = eigene Trefferprüfung
     attackEnd(e, g, res)       → nach dem Angriff (res = Ergebnis von damagePlayer oder null)
     projectile(e, g, a)        → Geschoss abwandeln (Netz, Bogenwurf)
     state(e, g, dt, p, dist, dir) → eigene Zustände (abtauchen, brüllen, Ansturm)
     update(e, g, dt)           → jeden Schritt (Regeneration, Glut)
     evade(e, g, kind)          → true = Treffer verfällt (Rücksprung)
     onShield(e, g, kind)       → Treffer auf den erhobenen Schild
     onHit(e, g, kind)          → nach einem Treffer
     onDeath(e, g)              → beim Tod
   Texte: fx.* in js/i18n.js, Hinweise je Abschnitt: hint.<biome>.1–3
   ========================================================= */

// Bogenwurf: Flugzeit, Schwerkraft, Abwurfhöhe über dem Boden
const LOB = { t: 0.9, grav: 1400, y: 64 };
// Gefahrenzonen am Boden (js/game.js: g.hazards)
const HAZARD = {
  wave: { speed: 330, life: 3 },
  puddle: { w: 96, life: 3, dps: 5 },
  bomb: { fuse: 0.65, r: 60 },
  blast: { fuse: 0.75, r: 70 },
  pillar: { warn: 1.0, burn: 0.35, w: 40 },
};
// Vorwarnzeiten der Eigenheiten (s): wie lange ein Gegner ausholt, bevor die Eigenheit zuschlägt.
// Großzügig bemessen, damit man den Konter (springen, rollen, treten) noch erkennen kann.
const WARN = {
  lunge2: 0.28,      // Werwolf: zweiter Satz
  counter: 0.3,      // Geweihjäger: Gegenhieb
  stomp: 0.9,        // Moderhüne: Wurzelwelle
  emerge: 0.55,      // Moorleiche: bricht hervor
  sweep: 1.5,        // Echsenkrieger: Schwanzfeger (× normales Ausholen)
  bash: 0.7,         // Ork-Schildwache: Schildstoß
  roar: 1.1,         // Ork-Kriegsherr: Kriegsschrei (Zeit, ihn per Tritt zu unterbrechen)
  charge: 0.9,       // Gehörnter Schlächter: Ansturm
};
const SLOW = { factor: 0.5 };

const trait = (e) => (e.bounty ? null : TRAITS[e.type] || null);

// Gift oder Brand am Barbaren: Schaden über Zeit in ganzen Punkten (Player.update)
function afflict(g, kind, t, dps, src) {
  const p = g.player;
  if (p.dead) return;
  if (p.buffs.ward) { wardOff(g); return; }     // Bannsiegel
  dps *= p.mods.dotTaken;                         // Salamanderhaut
  if (p.dot && p.dot.kind === kind) { p.dot.t = Math.max(p.dot.t, t); if (src) p.dot.src = src; return; }
  p.dot = { kind, t, dps, acc: 0, shown: 0, src: src || null };   // src = Gegnerart (Statistik)
  fxText(g, p.x, p.y - 120, tr(kind === 'fire' ? 'fx.burning' : 'fx.poisoned'), kind === 'fire' ? '#ffa040' : '#b8ff7a', 14, 0.9);
  Sfx[kind === 'fire' ? 'burn' : 'poison']();
}

// Geschoss in einen Bogenwurf verwandeln, der dort landet, wo der Barbar gerade steht
function makeLob(g, a, kind, land) {
  const p = g.player;
  const tx = clamp(p.x + p.vx * 0.25, Arena.l + 30, Arena.r - 30);
  a.lob = true; a.kind = kind; a.land = land; a.tx = tx;
  a.y = GROUND_Y - LOB.y;
  a.vx = (tx - a.x) / LOB.t;
  a.vy = (LOB.y - 0.5 * LOB.grav * LOB.t * LOB.t) / LOB.t;
  a.life = 3;
}

function updateLob(g, a, dt) {
  a.vy += LOB.grav * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
  a.life -= dt;
  if (a.y < GROUND_Y - 4 && a.life > 0) return;
  a.dead = true;
  if (a.land === 'puddle') {
    g.hazards.push({ kind: 'puddle', x: a.x, t: 0, life: HAZARD.puddle.life, src: a.src });
    fxBurst(g, a.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#8a3ac8', '#d090ff', '#3a1450'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
    Sfx.poison();
  } else {
    g.hazards.push({ kind: 'bomb', x: a.x, t: 0, fuse: HAZARD.bomb.fuse, r: HAZARD.bomb.r, dmg: a.dmg, src: a.src });
    Sfx.fuse();
  }
}

// Explosion: trifft den Barbaren im Radius (unblockbar, die Rolle schützt)
function explode(g, x, r, dmg, colors, src) {
  const p = g.player;
  if (!p.dead && Math.abs(p.x - x) < r + p.w / 2 && p.y > GROUND_Y - r - 60) damagePlayer(g, dmg, x, { unblockable: true, src });
  fxBurst(g, x, GROUND_Y - 20, { n: 40, jx: 10, jy: 10, colors, angle: -Math.PI / 2, spread: Math.PI * 2, speed: [80, 320], life: [0.3, 0.8], size: [1.5, 3.5], grav: 300, add: true, ground: false });
  fxBurst(g, x, GROUND_Y, { n: 16, jx: r * 0.6, colors: ['#3a3040', '#5a5060', '#2a2428'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 200], life: [0.4, 0.9], grav: 500 });
  addShake(g, 9);
  Sfx.boom();
}

function updateHazards(g, dt) {
  const p = g.player;
  for (const h of g.hazards) {
    h.t += dt;
    switch (h.kind) {
      case 'wave': {        // Wurzelwelle: läuft am Boden, wer nicht springt, wird getroffen
        h.x += h.dir * HAZARD.wave.speed * dt;
        if (Math.random() < dt * 40) fxBurst(g, h.x, GROUND_Y, { n: 1, jx: 8, colors: ['#5a3a1e', '#8a6a3a', '#3a2a14'], angle: -Math.PI / 2, spread: 0.8, speed: [60, 160], life: [0.25, 0.5], size: [1.5, 3], grav: 700 });
        if (!h.hit && !p.dead && Math.abs(p.x - h.x) < 22 + p.w / 2 && p.y > GROUND_Y - 26) {
          if (damagePlayer(g, h.dmg, h.x - h.dir * 40, { unblockable: true, src: h.src }) !== 'ignored') h.hit = true;
        }
        if (h.t > HAZARD.wave.life || h.x < Arena.l || h.x > Arena.r) h.dead = true;
        break;
      }
      case 'puddle':        // Giftlache: vergiftet, solange man darin steht
        if (!p.dead && p.onGround && Math.abs(p.x - h.x) < HAZARD.puddle.w / 2) afflict(g, 'poison', 0.8, HAZARD.puddle.dps, h.src);
        if (Math.random() < dt * 6) fxBurst(g, h.x + rand(-36, 36), GROUND_Y - 2, { n: 1, colors: ['#d090ff', '#8a3ac8'], angle: -Math.PI / 2, spread: 0.4, speed: [10, 40], life: [0.3, 0.6], size: [1, 2], grav: -20, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      case 'bomb':          // Bombe des Speerwerfers: Lunte, dann Explosion
        if (h.t >= h.fuse) { explode(g, h.x, h.r, h.dmg, ['#ffd34a', '#ff7a2a', '#ffffff', '#c83a14'], h.src); h.dead = true; }
        break;
      case 'blast':         // Feuerimp: glüht nach und zerplatzt
        if (h.t >= h.fuse) { explode(g, h.x, h.r, h.dmg, ['#ff7a2a', '#ffb35a', '#ff3c14', '#ffe080'], h.src); h.dead = true; }
        break;
      case 'crater':        // Glutkrater des Barbaren (Blutsegen): versengt Gegner, die darin stehen
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 4 || Math.abs(e.x - h.x) - e.w / 2 > CRATER.w / 2) continue;
          e.burnAcc = (e.burnAcc || 0) + CRATER.dps * dt;
          if (e.burnAcc < 1) continue;
          const n = Math.floor(e.burnAcc);
          e.burnAcc -= n;
          e.hp -= n; e.hpShowT = 2.5;
          e.burnShown = (e.burnShown || 0) + n;
          const tt = trait(e);
          if (tt && tt.onHit) tt.onHit(e, g, 'burn');   // stoppt z. B. die Regeneration des Moortrolls
          if (e.burnShown >= 4 || e.hp <= 0) {
            fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(e.burnShown), '#ffa040', 13, 0.6);
            e.burnShown = 0;
          }
          if (e.hp <= 0) killEnemy(g, e);
        }
        if (Math.random() < dt * 24) fxBurst(g, h.x + rand(-CRATER.w / 2, CRATER.w / 2), GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [30, 110], life: [0.25, 0.6], size: [1, 2.4], grav: -80, add: true, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      case 'pillar':        // Feuersäule: Zielkreis, dann Flammen
        if (!h.lit && h.t >= HAZARD.pillar.warn) {
          h.lit = true;
          Sfx.pillar();
          addShake(g, 4);
          if (!p.dead && Math.abs(p.x - h.x) < HAZARD.pillar.w / 2 + p.w / 2) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: h.src });
        }
        if (h.lit && Math.random() < dt * 60) fxBurst(g, h.x + rand(-16, 16), GROUND_Y - rand(0, 140), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [80, 200], life: [0.2, 0.5], size: [1.5, 3], grav: -100, add: true, ground: false });
        if (h.t >= HAZARD.pillar.warn + HAZARD.pillar.burn) h.dead = true;
        break;
      default:              // Geröll, Netze, Eier, Giftatem, Lava der Bosse (js/bosses.js)
        updateBossHazard(g, h, dt);
    }
  }
  g.hazards = g.hazards.filter((h) => !h.dead);
}

// Schritte über den Boden: kurzer Staub (Schwanzfeger, Ansturm)
const dust = (g, x, n = 1) => fxBurst(g, x, GROUND_Y, { n, jx: 10, colors: ['#3a3040', '#5a5060', '#4a4050'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 110], life: [0.25, 0.5], grav: 300 });

const TRAITS = {
  /* ---------------- Finsterwald ---------------- */
  // Werwolf – Doppelsprung: geht der Satz ins Leere oder wird geblockt, folgt sofort ein zweiter
  werewolf: {
    attackEnd(e, g, res) {
      if (e.second) { e.second = false; return; }
      if (res === 'hit' || res === 'perfect' || g.player.dead || e.dead) return;
      e.second = true;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.lunge2 });
      Sfx.howl();
    },
  },

  // Geweihjäger – Gegenhieb: ein Hieb auf den erhobenen Schild löst sofort einen Konter aus
  huntsman: {
    onShield(e, g, kind) {
      if (kind !== 'slash' || e.traitT > 0) return;
      e.traitT = 1.2;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.counter });
      fxText(g, e.x, e.y - e.h - 44, tr('fx.counter'), '#ffd34a', 15, 0.9);
    },
  },

  // Riesenspinne – Netz: jeder zweite Schuss verlangsamt
  spider: {
    projectile(e, g, a) {
      if (e.attackN % 2) return;
      a.kind = 'web'; a.dmg = Math.max(1, Math.round(e.dmg * 0.4)); a.slow = 2;
    },
  },

  // Moderhüne – Wurzelwelle: stampft aus der Ferne, eine Welle läuft am Boden heran
  treant: {
    think(e, g, p, dist) {
      if (dist < 200 || dist > 650 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(4, 6);
      e.startWindup(g, { special: 'stomp', windup: WARN.stomp, unblockable: true });
      return true;
    },
    beginAttack(e, g) {
      if (e.special !== 'stomp') return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'wave', x: e.x + e.facing * 40, dir: e.facing, t: 0, dmg: Math.round(e.dmg * 0.7), src: e.type });
      fxBurst(g, e.x + e.facing * 30, GROUND_Y, { n: 20, jx: 20, colors: ['#5a3a1e', '#8a6a3a', '#3a2a14'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 700 });
      addShake(g, 7);
      Sfx.stomp();
      return true;
    },
  },

  /* ---------------- Totenmoor ---------------- */
  // Moorleiche – Abtauchen: versinkt, wandert unsichtbar heran und bricht unter dem Barbaren hervor
  drowned: {
    think(e, g, p, dist) {
      if (dist < 140 || dist > 520 || e.traitT > 0 || e.y < GROUND_Y || !e.onScreen(g)) return false;
      e.state = 'burrow'; e.t = 0.45; e.vx = 0;
      Sfx.burrow();
      return true;
    },
    state(e, g, dt, p, dist, dir) {
      e.t -= dt;
      if (e.state === 'burrow') {          // versinkt
        e.vx = 0;
        e.spawnAlpha = clamp(e.t / 0.45, 0, 1);
        if (Math.random() < dt * 30) dust(g, e.x);
        if (e.t <= 0) { e.state = 'submerged'; e.t = 2.6; e.spawnAlpha = 0; }
      } else if (e.state === 'submerged') {   // unsichtbar unterwegs, nur Blasen
        e.vx = dir * e.pace * 1.3;
        e.spawnAlpha = 0;
        if (Math.random() < dt * 14) fxBurst(g, e.x + rand(-10, 10), GROUND_Y - 2, { n: 1, colors: ['#8aa88a', '#5a7a5a', '#c8e0c0'], angle: -Math.PI / 2, spread: 0.3, speed: [20, 60], life: [0.3, 0.6], size: [1.5, 3], grav: -30, ground: false });
        if (dist < 16 || e.t <= 0) { e.state = 'emerge'; e.t = WARN.emerge; e.vx = 0; Sfx.emerge(); }
      } else if (e.state === 'emerge') {   // bricht hervor und greift sofort an
        e.vx = 0;
        e.spawnAlpha = clamp(1 - e.t / WARN.emerge, 0, 1);
        if (Math.random() < dt * 40) dust(g, e.x, 2);
        if (e.t <= 0) {
          e.spawnAlpha = 1;
          e.traitT = rand(5, 7);
          e.facing = dir;
          e.hasToken = true;
          e.beginAttack(g, p);
          e.vx = 0; e.vy = -420;
        }
      }
    },
  },

  // Echsenkrieger – Schwanzfeger: jeder dritte Angriff fegt flach über den Boden (unblockbar)
  lizard: {
    windup(e) {
      if ((e.attackN + 1) % 3) return null;
      return { special: 'sweep', windup: e.T.windup * WARN.sweep, unblockable: true };
    },
    update(e, g, dt) {
      if (e.state === 'windup' && e.special === 'sweep' && Math.random() < dt * 20) dust(g, e.x + e.facing * 20);
    },
    beginAttack(e, g) {
      if (e.special !== 'sweep') return false;
      e.vx = e.facing * 120;
      e.t = e.T.active * 1.6;
      fxBurst(g, e.x + e.facing * 40, GROUND_Y, { n: 12, jx: 30, colors: ['#3a3040', '#5a5060', '#2a6a3a'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 160], life: [0.3, 0.6], grav: 400 });
      Sfx.sweep();
      return true;
    },
    attackTick(e, g, p) {
      if (e.special !== 'sweep') return false;
      if (e.attackHit || p.dead) return true;
      const r = e.T.reach * e.scale * 1.15;
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: GROUND_Y - 30, w: r, h: 30 };
      if (aabb(box, p.hurtbox())) {
        e.attackHit = true;
        e.lastRes = damagePlayer(g, e.dmg, e.x, { unblockable: true, attacker: e });
      }
      return true;
    },
  },

  // Sumpfhexe – Giftlache: jeder dritte Wurf geht im Bogen und hinterlässt eine Lache
  hag: {
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      makeLob(g, a, 'lobPoison', 'puddle');
    },
  },

  // Moortroll – Regeneration: nach 2 s ohne Treffer heilt er sich
  troll: {
    update(e, g, dt) {
      e.calmT = (e.calmT || 0) + dt;
      if (e.calmT < 2 || e.hp >= e.maxHp || e.ghost) return;
      if (!e.regen) { e.regen = true; Sfx.regen(); }
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
      e.hpShowT = Math.max(e.hpShowT, 0.6);
      if (Math.random() < dt * 10) fxBurst(g, e.x + rand(-e.w / 2, e.w / 2), e.y - rand(10, e.h), { n: 1, colors: ['#7ad07a', '#c8ffb0', '#3a9a3a'], angle: -Math.PI / 2, spread: 0.4, speed: [20, 60], life: [0.4, 0.8], size: [1, 2.2], grav: -40, add: true, ground: false });
    },
    onHit(e) { e.calmT = 0; e.regen = false; },
  },

  /* ---------------- Schwarze Stollen ---------------- */
  // Schwarzgoblin – Ausweichen: springt einem Hieb davon (Tritte treffen immer)
  goblin: {
    evade(e, g, kind) {
      if (kind !== 'slash' || e.traitT > 0 || (e.state !== 'move' && e.state !== 'recover') || Math.random() >= 0.35) return false;
      e.traitT = 3;
      const away = e.x >= g.player.x ? 1 : -1;
      e.kbVx = away * 420; e.vy = -360;
      e.state = 'move'; e.cooldown = Math.max(e.cooldown, 0.4);
      dust(g, e.x, 6);
      fxText(g, e.x, e.y - e.h - 16, tr('fx.evaded'), '#c8e8b8', 13, 0.7);
      Sfx.evade();
      return true;
    },
  },

  // Ork-Schildwache – Schildstoß: stürmt mit dem Schild voran, geblockt kostet das viel Ausdauer
  orcguard: {
    think(e, g, p, dist) {
      if (dist < 130 || dist > 320 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(4, 6);
      e.startWindup(g, { special: 'bash', windup: WARN.bash });
      return true;
    },
    beginAttack(e) {
      if (e.special !== 'bash') return false;
      e.t = 0.42;
      e.vx = e.facing * 480;
      Sfx.bash();
      return true;
    },
    attackTick(e, g, p) {
      if (e.special !== 'bash') return false;
      if (Math.random() < 0.5) dust(g, e.x - e.facing * 10);
      if (e.attackHit || p.dead) return true;
      // Schild auf Brusthöhe: wer rechtzeitig springt, kommt darüber hinweg
      const r = e.w / 2 + 16;
      const box = { x: e.facing > 0 ? e.x : e.x - r, y: e.y - e.h * 0.7, w: r, h: e.h * 0.7 };
      if (aabb(box, p.hurtbox())) {
        e.attackHit = true;
        e.vx = 0;
        e.lastRes = damagePlayer(g, e.dmg, e.x, { attacker: e, stamina: 50, push: 460 });
        addShake(g, 6);
        Sfx.kickHit();
      }
      return true;
    },
  },

  // Goblin-Speerwerfer – Bombe: jeder dritte Wurf ist eine Bombe im Bogen
  thrower: {
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      makeLob(g, a, 'bomb', 'bomb');
      a.dmg = Math.round(e.dmg * 1.4);
    },
  },

  // Ork-Kriegsherr – Kriegsschrei: macht alle Gegner ringsum schneller; ein Tritt unterbricht ihn
  warlord: {
    think(e, g, p, dist) {
      if (e.traitT > 0 || e.cooldown > 0 || dist > 520 || !e.onScreen(g)) return false;
      if (!g.enemies.some((o) => o !== e && !o.dead && Math.abs(o.x - e.x) < 400)) return false;
      e.state = 'roar'; e.t = WARN.roar; e.vx = 0;
      e.traitT = rand(9, 12);
      Sfx.enemyWindup(false);
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      e.t -= dt;
      if (Math.random() < dt * 12) fxBurst(g, e.x + e.facing * 20, e.y - e.h * 0.8, { n: 1, colors: ['#ff4a3a', '#ff8a5a'], angle: -Math.PI / 2, spread: 2.4, speed: [40, 110], life: [0.3, 0.6], size: [1, 2], grav: 0, add: true, ground: false });
      if (e.t > 0) return;
      for (const o of g.enemies) if (!o.dead && Math.abs(o.x - e.x) < 400) o.rageT = 5;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.warcry'), '#ff6a4a', 18, 1.2);
      addShake(g, 7);
      Sfx.roar();
      e.state = 'recover'; e.t = 0.5;
    },
  },

  /* ---------------- Höllengemäuer ---------------- */
  // Feuerimp – Feuertod: zerplatzt kurz nach dem Tod
  imp: {
    onDeath(e, g) {
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: HAZARD.blast.fuse, r: HAZARD.blast.r, dmg: Math.round(e.dmg * 1.2), src: e.type });
      Sfx.fuse();
    },
  },

  // Höllenritter – Brennender Schild: wer mit der Klinge auf den Schild schlägt, fängt Feuer
  hellknight: {
    update(e, g, dt) {
      if (e.shieldUp(g.player) && Math.random() < dt * 8) {
        fxBurst(g, e.x + e.facing * e.w * 0.45, e.y - e.h * rand(0.3, 0.8), { n: 1, colors: ['#ffb35a', '#ff7a2a', '#ff3c14'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 60], life: [0.3, 0.6], size: [1, 2], grav: -40, add: true, ground: false });
      }
    },
    onShield(e, g, kind) {
      if (kind === 'slash') afflict(g, 'fire', 2, 3, e.type);
    },
  },

  // Flammenbeschwörer – Feuersäule: jeder zweite Zauber lässt unter dem Barbaren Flammen aufsteigen
  pyromancer: {
    beginAttack(e, g, p) {
      if (e.attackN % 2) return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'pillar', x: p.x, t: 0, dmg: Math.round(e.dmg * 1.1), src: e.type });
      Sfx.shoot('fire');
      return true;
    },
  },

  // Gehörnter Schlächter – Ansturm: stürmt aus der Ferne quer durch die Arena (unblockbar)
  demon: {
    think(e, g, p, dist) {
      if (dist < 250 || dist > 900 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(6, 8);
      e.startWindup(g, { special: 'charge', windup: WARN.charge, unblockable: true });
      return true;
    },
    update(e, g, dt) {
      if (e.state === 'windup' && e.special === 'charge' && Math.random() < dt * 24) dust(g, e.x - e.facing * 20);
    },
    beginAttack(e, g, p) {
      if (e.special !== 'charge') return false;
      e.state = 'charge'; e.t = 1.4;
      e.chargeDir = e.facing;
      e.vx = e.facing * 520;
      addShake(g, 5);
      Sfx.charge();
      return true;
    },
    state(e, g, dt, p) {
      e.t -= dt;
      e.vx = e.chargeDir * 520;
      e.facing = e.chargeDir;
      if (Math.random() < dt * 30) dust(g, e.x - e.facing * 24, 2);
      if (!e.attackHit && !p.dead) {
        const box = { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
        if (aabb(box, p.hurtbox())) {
          const res = damagePlayer(g, Math.round(e.dmg * 1.2), e.x - e.chargeDir * 40, { unblockable: true, attacker: e });
          if (res !== 'ignored') e.attackHit = true;
        }
      }
      // Ende: Zeit um, Arenarand erreicht oder weit am Barbaren vorbei
      const past = (p.x - e.x) * e.chargeDir < -160;
      if (e.t <= 0 || e.x <= Arena.l + 26 || e.x >= Arena.r - 26 || past) {
        if (e.x <= Arena.l + 26 || e.x >= Arena.r - 26) { addShake(g, 8); Sfx.kickHit(); }
        e.vx = 0;
        e.state = 'recover'; e.t = 0.9;
        e.hasToken = false;
      }
    },
  },
};
