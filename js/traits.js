'use strict';

/* =========================================================
   Gegner-Eigenheiten: ab dem Finsterwald hat jeder Gegnertyp
   eine eigene Mechanik zusätzlich zu seiner Kampfrolle.
   Die Blutruinen (Ghul, Kultist, Skelettschütze, Brut) bleiben
   auf Normal ohne Eigenheit – dort lernt man die Grundregeln.
   Ab Hart sind die Eigenheiten erwacht (NG_PLUS.awake, awake()):
   die Ruinen bekommen eigene (awakeOnly), alle anderen eine
   verschärfte Stufe. Dazu die Aschenacht: Aschegänger und Blitzschlag.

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
/* Erwachte Eigenheiten (Hart, Albtraum):
   Blutruinen – feedReach = so weit (px) wittert der Ghul Überreste, feed = so lange (s) frisst er,
   offerAt = Kultist ritzt sich unter diesem Lebensanteil, offer = Dauer des Opferrufs (s), offerHeal = Heilung des Nächsten
   (Anteil seines Lebens), offerReach = Reichweite (px), chain = Ausholen des Kettenhiebs der Brut (s) */
const AWAKE = { feedReach: 260, feed: 1.5, offerAt: 0.3, offer: 0.8, offerHeal: 0.5, offerReach: 420, chain: 0.4 };
/* Verschärfte Stufe der übrigen Eigenheiten (Hart, Albtraum):
   lunges = Nachsätze des Werwolfs, kickCounter = Ausholen des Gegenhiebs auf einen Tritt (× WARN.counter),
   web = Netz-Dauer der Spinne (s, dafür jeder Schuss), wave2 = Abstand der zweiten Wurzelwelle (s),
   reburrow = so schnell taucht die Moorleiche nach einem Fehlgriff erneut ab (s), sweepEvery = jeder n-te Angriff fegt,
   puddleW/puddleLife = größere, längere Giftlache, regen = Ruhezeit des Moortrolls (s), evade/evadeCd = Ausweichen
   des Goblins (Chance, Abklingzeit), counter = Ausholen seines Konters (s), bashStamina/bashPush/bashDaze = Schildstoß,
   bomb2 = Abstand der zweiten Bombe (px), roar/rage = Brüllen kürzer, Kriegsschrei länger (s), blastR = Radius des
   Feuertods, burn = Brand am brennenden Schild (s), pillar2 = Abstand der zweiten Feuersäule (px),
   recharge = Ausholen des zweiten Ansturms (× WARN.charge) */
const SHARP = {
  lunges: 2, kickCounter: 1.5, web: 1.5, wave2: 0.35, reburrow: 0.6, sweepEvery: 2, puddleW: 1.35, puddleLife: 4,
  regen: 1.5, evade: 0.55, evadeCd: 2, counter: 0.28, bashStamina: 65, bashPush: 620, bashDaze: 0.35, bomb2: 80,
  roar: 0.75, rage: 7, blastR: 95, burn: 3.5, pillar2: 90, recharge: 0.6,
};

// Opferruf: der nächste verletzte Gegner in Reichweite
function offerTarget(g, e) {
  let best = null, bd = AWAKE.offerReach;
  for (const o of g.enemies) {
    if (o === e || o.dead || o.bounty || o.duelist || o.hp >= o.maxHp) continue;
    const d = Math.abs(o.x - e.x);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// Eigenheiten erwacht (Hart und Albtraum, NG_PLUS.awake): die Blutruinen haben eigene, alle anderen eine verschärfte Stufe
const awake = () => typeof g !== 'undefined' && !!ngOf(g.ng).awake;
// Kopfgeld-Ziele und Aschegänger haben keine Eigenheit; die der Blutruinen erwachen erst ab Hart.
// In Baals Traum (Albtraum) trägt jeder Typ die Eigenheit eines anderen (soulOf, g.soulSwap).
const trait = (e) => {
  if (e.bounty || e.ashen) return null;
  const tt = TRAITS[soulOf(e.type)];
  return tt && (!tt.awakeOnly || awake()) ? tt : null;
};
// Typ, dessen Eigenheit ein Gegnertyp trägt (sonst er selbst)
const soulOf = (type) => (typeof g !== 'undefined' && g.soulSwap && g.soulSwap[type]) || type;

/* Fremde Seelen würfeln: je Kampfrolle bekommt jeder der fünf Typen (einer je Reich) die Eigenheit eines anderen
   derselben Rolle – keiner behält seine eigene. Rollengleiche Eigenheiten nutzen dieselben Hooks. */
function rollSouls() {
  const out = {};
  for (const r of ROLES) {
    const types = BIOMES.map((b) => b.roster[r]);
    let donors;
    do {
      donors = types.slice();
      for (let i = donors.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [donors[i], donors[j]] = [donors[j], donors[i]]; }
    } while (donors.some((d, i) => d === types[i]));
    types.forEach((t, i) => { out[t] = donors[i]; });
  }
  return out;
}

// gültige Seelenzuordnung (Runenstein): bekannte Typen, gleiche Kampfrolle
function validSouls(o) {
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const [t, d] of Object.entries(o)) {
    if (Object.prototype.hasOwnProperty.call(ENEMY_TYPES, t) && Object.prototype.hasOwnProperty.call(ENEMY_TYPES, d)
        && ENEMY_TYPES[t].role === ENEMY_TYPES[d].role) out[t] = d;
  }
  return Object.keys(out).length ? out : null;
}

// Gift oder Brand am Barbaren: Schaden über Zeit in ganzen Punkten (Player.update)
function afflict(g, kind, t, dps, src) {
  const p = g.player;
  if (p.dead) return;
  if (p.buffs.ward) { wardOff(g); return; }     // Bannsiegel
  dps *= p.mods.dotTaken;                         // Salamanderhaut
  if (p.dot && p.dot.kind === kind) { p.dot.t = Math.max(p.dot.t, t); if (src) p.dot.src = src; return; }
  p.dot = { kind, t, dps, acc: 0, shown: 0, src: src || null };   // src = Gegnerart (Statistik)
  // kind: 'fire' | 'poison' | 'bleed' (Schatten der Rhazka, js/shadow.js)
  fxText(g, p.x, p.y - 120, tr(kind === 'fire' ? 'fx.burning' : kind === 'bleed' ? 'fx.bleeding' : 'fx.poisoned'), kind === 'fire' ? '#ffa040' : kind === 'bleed' ? '#ff5a4a' : '#b8ff7a', 14, 0.9);
  Sfx[kind === 'fire' ? 'burn' : kind === 'bleed' ? 'impale' : 'poison']();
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
    // erwachte Sumpfhexe: größere Lache, die länger bleibt
    g.hazards.push({ kind: 'puddle', x: a.x, t: 0, life: a.big ? SHARP.puddleLife : HAZARD.puddle.life, w: a.big ? HAZARD.puddle.w * SHARP.puddleW : HAZARD.puddle.w, src: a.src });
    fxBurst(g, a.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#8a3ac8', '#d090ff', '#3a1450'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
    Sfx.poison();
  } else {
    g.hazards.push({ kind: 'bomb', x: a.x, t: 0, fuse: HAZARD.bomb.fuse, r: HAZARD.bomb.r, dmg: a.dmg, src: a.src });
    Sfx.fuse();
  }
}

// Explosion: trifft den Barbaren im Radius (unblockbar, die Rolle schützt) und zündet Pulverfässer (js/arena.js);
// fire = wer zündet ('foe', 'chain', 'world'), ohne Angabe ein Gegner, sobald src gesetzt ist
function explode(g, x, r, dmg, colors, src, fire) {
  const p = g.player;
  if (!p.dead && Math.abs(p.x - x) < r + p.w / 2 && p.y > GROUND_Y - r - 60) damagePlayer(g, dmg, x, { unblockable: true, src });
  fxBurst(g, x, GROUND_Y - 20, { n: 40, jx: 10, jy: 10, colors, angle: -Math.PI / 2, spread: Math.PI * 2, speed: [80, 320], life: [0.3, 0.8], size: [1.5, 3.5], grav: 300, add: true, ground: false });
  fxBurst(g, x, GROUND_Y, { n: 16, jx: r * 0.6, colors: ['#3a3040', '#5a5060', '#2a2428'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 200], life: [0.4, 0.9], grav: 500 });
  addShake(g, 9);
  Sfx.boom();
  propFire(g, x, r, fire || (src ? 'foe' : 'world'));
}

function updateHazards(g, dt) {
  const p = g.player;
  for (const h of g.hazards) {
    h.t += dt;
    switch (h.kind) {
      case 'wave': {        // Wurzelwelle: läuft am Boden, wer nicht springt, wird getroffen
        if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }   // zweite Welle der erwachten Moderhüne
        h.x += h.dir * HAZARD.wave.speed * dt;
        if (Math.random() < dt * 40) fxBurst(g, h.x, GROUND_Y, { n: 1, jx: 8, colors: ['#5a3a1e', '#8a6a3a', '#3a2a14'], angle: -Math.PI / 2, spread: 0.8, speed: [60, 160], life: [0.25, 0.5], size: [1.5, 3], grav: 700 });
        if (!h.hit && !p.dead && Math.abs(p.x - h.x) < 22 + p.w / 2 && p.y > GROUND_Y - 26) {
          if (damagePlayer(g, h.dmg, h.x - h.dir * 40, { unblockable: true, src: h.src }) !== 'ignored') h.hit = true;
        }
        if (h.t > HAZARD.wave.life || h.x < Arena.l || h.x > Arena.r) h.dead = true;
        break;
      }
      case 'puddle':        // Giftlache: vergiftet, solange man darin steht
        if (!p.dead && p.onGround && Math.abs(p.x - h.x) < (h.w || HAZARD.puddle.w) / 2) afflict(g, 'poison', 0.8, HAZARD.puddle.dps, h.src);
        if (Math.random() < dt * 6) fxBurst(g, h.x + rand(-36, 36), GROUND_Y - 2, { n: 1, colors: ['#d090ff', '#8a3ac8'], angle: -Math.PI / 2, spread: 0.4, speed: [10, 40], life: [0.3, 0.6], size: [1, 2], grav: -20, ground: false });
        if (h.t > h.life) h.dead = true;
        break;
      case 'bomb':          // Bombe des Speerwerfers: Lunte, dann Explosion
        if (h.t >= h.fuse) { explode(g, h.x, h.r, h.dmg, ['#ffd34a', '#ff7a2a', '#ffffff', '#c83a14'], h.src); h.dead = true; }
        break;
      case 'blast':         // Feuerimp: glüht nach und zerplatzt
        if (h.t >= h.fuse) {
          explode(g, h.x, h.r, h.dmg, ['#ff7a2a', '#ffb35a', '#ff3c14', '#ffe080'], h.src);
          h.dead = true;
          // erwachter Feuerimp: entzündet Aschehäufchen – der Aschegänger steigt sofort auf
          if (h.ignite) for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - h.x) < h.r + 10) riseAsh(g, a, true);
        }
        break;
      case 'crater':        // Glutkrater des Barbaren (Blutsegen): versengt Gegner, die darin stehen
        scorch(g, h.x, CRATER.w / 2, dt);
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
      case 'rift':          // Erdriss des Barbaren (Grakhul): Schockwelle über den Boden (js/combat.js)
        riftUpdate(g, h, dt);
        break;
      case 'ward':          // Bannkreis des Blutbanns (Vesh'kar): bremst, verlangsamt das Ausholen, verbietet Sprünge
        for (const e of g.enemies) {
          if (e.dead || e.duelist || Math.abs(e.x - h.x) - e.w / 2 > h.w) continue;
          e.wardT = 0.12;
          e.wardK = e.bounty ? WARD.fleeSlow : WARD.slow;
          // nie langsamer als der Bannkreis selbst (Treibsand darunter verrechnet sich, Enemy.update)
          if (Math.random() < dt * 6) fxBurst(g, e.x + rand(-e.w / 2, e.w / 2), GROUND_Y - 2, { n: 1, colors: ['#c890ff', '#8a3ae0', '#ff3a5a'], angle: -Math.PI / 2, spread: 0.3, speed: [30, 80], life: [0.3, 0.6], size: [1, 2], grav: -40, add: true, ground: false });
        }
        if (g.ashes.length) douseAshes(g, h.x - h.w, h.x + h.w);   // Aschenacht: kein Häufchen glimmt im Kreis
        if (h.burn) scorch(g, h.x, h.w, dt);                       // Glutkrater: der Bannkreis brennt
        if (h.t > h.life) h.dead = true;
        break;
      case 'ember':         // Glutspur eines brennenden Champions (Affix, js/affixes.js)
        updateEmber(g, h);
        break;
      case 'bolt':          // Blitzschlag (Aschenacht): Warnkreis, dann Einschlag – trifft Barbar und Gegner
        if (!h.struck && h.t >= BOLT.warn) boltStrike(g, h);
        if (h.t >= BOLT.warn + 0.35) h.dead = true;
        break;
      default:              // Geröll, Netze, Eier, Giftatem, Lava der Bosse (js/bosses.js)
        updateBossHazard(g, h, dt);
    }
  }
  g.hazards = g.hazards.filter((h) => !h.dead);
}

/* ---------- Aschenacht (Hart): Aschegänger und Blitzschlag ----------
   g.ashes: { x, type, t, rise } – rise = glimmendes Aschehäufchen, aus dem nach ASH.rise s ein Aschegänger steigt;
   sonst gewöhnliche Überreste (life), an denen der Ghul frisst (Leichenfresser). */

// Tod eines Wellengegners: Aschehäufchen (Hart) oder Überreste (sobald die Eigenheiten erwacht sind)
function leaveRemains(g, e) {
  if (g.stage !== 'wave' || g.boss || e.bounty || e.ashen || e.duelist || e.summoned) return;   // beschworene Springer: nichts
  const N = ngOf(g.ng);
  if (!e.elite && N.ashen > 0 && (START_ASHEN || Math.random() < N.ashen)) g.ashes.push({ x: e.x, type: e.type, t: 0, rise: true });
  else if (N.awake) g.ashes.push({ x: e.x, type: e.type, t: 0, rise: false, life: ASH.remains });
}

// Aschegänger steigt auf: gleicher Typ, ohne Eigenheit, kein Gold; full = mit vollem Leben (Blitz, Feuertod)
function riseAsh(g, h, full) {
  h.dead = true;
  Stats.add('ashRisen');
  const e = new Enemy(h.type, h.x, g.diff, { hpMul: full ? 1 : ASH.hp });
  e.ashen = true;
  e.facing = g.player.x >= h.x ? 1 : -1;
  g.enemies.push(e);
  fxBurst(g, h.x, GROUND_Y - 10, { n: 26, jx: 16, colors: ['#3a3438', '#6a6268', '#ff7a2a', '#ffb35a'], angle: -Math.PI / 2, spread: 0.9, speed: [60, 220], life: [0.4, 0.9], size: [1.5, 3], grav: 200, ground: false });
  Sfx.ashRise();
}

// Aschehäufchen in Reichweite löschen (Tritt, Erdspalter, Rolle): +Wut; Rückgabe = Anzahl
// Glut am Boden (Glutkrater, brennender Bannkreis): CRATER.dps für jeden Gegner am Boden im Halbbreite hw um x
function scorch(g, x, hw, dt) {
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.y < GROUND_Y - 4 || Math.abs(e.x - x) - e.w / 2 > hw) continue;
    e.burnAcc = (e.burnAcc || 0) + CRATER.dps * dt;
    if (e.burnAcc < 1) continue;
    const n = Math.floor(e.burnAcc);
    e.burnAcc -= n;
    e.hp -= n; e.hpShowT = 2.5;
    e.burnShown = (e.burnShown || 0) + n;
    const tt = trait(e);
    if (tt && tt.onHit) tt.onHit(e, g, 'burn');   // stoppt z. B. die Regeneration des Moortrolls
    affixDo(e, 'onHit', g, 'burn');
    if (e.burnShown >= 4 || e.hp <= 0) {
      fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(e.burnShown), '#ffa040', 13, 0.6);
      e.burnShown = 0;
    }
    if (e.hp <= 0) killEnemy(g, e);
  }
  if (Math.random() < dt * 24 * Math.max(1, hw / (CRATER.w / 2))) fxBurst(g, x + rand(-hw, hw), GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [30, 110], life: [0.25, 0.6], size: [1, 2.4], grav: -80, add: true, ground: false });
}

function douseAshes(g, x0, x1) {
  let n = 0;
  for (const h of g.ashes) {
    if (h.dead || !h.rise || h.x < x0 || h.x > x1) continue;
    h.dead = true;
    n++;
    fxBurst(g, h.x, GROUND_Y - 6, { n: 22, jx: 14, colors: ['#4a4448', '#7a7278', '#2a2428', '#9a9098'], angle: -Math.PI / 2, spread: 1.6, speed: [40, 160], life: [0.4, 0.9], size: [1.5, 3], grav: 120, drag: 1.5, ground: false });
    fxText(g, h.x, GROUND_Y - 40, tr('fx.doused'), '#c8c0c8', 13, 0.8);
    g.player.gainEnergy(ASH.rage);
  }
  if (n) { Sfx.ashOut(); Stats.add('ashDoused', n); }
  return n;
}

// Blitze im Takt des Wetterleuchtens: der erste nahe beim Barbaren, der zweite mitten in den Lauernden
function spawnBolts(g) {
  const p = g.player;
  const view = (x) => clamp(x, Math.max(Arena.l + 40, g.cam.x + 40), Math.min(Arena.r - 40, g.cam.x + VIEW_W - 40));
  const dmg = Math.round(BOLT.dmg * g.diff.dmg);
  const xs = [view(p.x + rand(-BOLT.near, BOLT.near))];
  const lurk = [[], []];
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.T.ranged || e.hasToken) continue;
    const d = Math.abs(e.x - p.x);
    if (d >= MOB.lurk[0] - 40 && d <= MOB.lurk[1] + 40) lurk[e.x < p.x ? 0 : 1].push(e.x);
  }
  const pack = lurk[0].length >= lurk[1].length ? lurk[0] : lurk[1];
  let x2 = pack.length ? pack.reduce((s, x) => s + x, 0) / pack.length : p.x + (Math.random() < 0.5 ? -1 : 1) * rand(260, 400);
  x2 = view(x2);
  if (Math.abs(x2 - xs[0]) > BOLT.r * 2.2) xs.push(x2);
  for (const x of xs) g.hazards.push({ kind: 'bolt', x, t: 0, dmg });
}

function boltStrike(g, h) {
  h.struck = true;
  const p = g.player;
  if (!p.dead && Math.abs(p.x - h.x) < BOLT.r + p.w / 2) damagePlayer(g, h.dmg, h.x, { unblockable: true });
  for (const e of g.enemies) {
    if (e.dead || e.ghost || Math.abs(e.x - h.x) - e.w / 2 > BOLT.r) continue;
    const dmg = Math.max(1, Math.round(e.maxHp * (e.elite ? BOLT.elite : BOLT.foe)));
    const killed = e.takeHit(dmg, 240, e.x >= h.x ? 1 : -1, 0.6, 'bolt');
    const tt = trait(e);
    if (tt && tt.onHit) tt.onHit(e, g, 'bolt');
    affixDo(e, 'onHit', g, 'bolt');
    fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#c8e0ff', 15, 0.7);
    if (killed) killEnemy(g, e, 'bolt');
  }
  // ein Blitz in ein Aschehäufchen: der Aschegänger steigt sofort und mit vollem Leben auf
  for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - h.x) < BOLT.r + 10) riseAsh(g, a, true);
  fxBurst(g, h.x, GROUND_Y - 6, { n: 30, jx: 12, colors: ['#ffffff', '#c8e0ff', '#7aa8ff'], angle: -Math.PI / 2, spread: 2.2, speed: [80, 320], life: [0.15, 0.45], size: [1, 2.5], grav: 500, add: true });
  addShake(g, 7);
  g.boltFlash = 0.12;
  Sfx.bolt();
}

// je Schritt im Kampf (js/game.js updateWorld)
function updateAshNight(g, dt) {
  const p = g.player;
  for (const h of g.ashes) {
    if (h.dead) continue;
    h.t += dt;
    if (!h.rise) { if (h.t >= h.life) h.dead = true; continue; }
    // Überrollen löscht das Häufchen
    if (p.dodge && p.onGround && Math.abs(p.x - h.x) < ASH.roll) { douseAshes(g, h.x - 1, h.x + 1); continue; }
    if (h.t > ASH.rise - 1 && Math.random() < dt * 30) {   // letzte Sekunde: Funken schlagen hoch
      fxBurst(g, h.x + rand(-10, 10), GROUND_Y - 4, { n: 1, colors: ['#ffb35a', '#ff7a2a', '#ffe080'], angle: -Math.PI / 2, spread: 0.5, speed: [60, 160], life: [0.2, 0.5], size: [1, 2], grav: 100, add: true, ground: false });
      if (!h.warned) { h.warned = true; Sfx.ashCrackle(); }
    }
    if (h.t >= ASH.rise) riseAsh(g, h, false);
  }
  g.ashes = g.ashes.filter((h) => !h.dead);
  g.boltFlash = Math.max(0, (g.boltFlash || 0) - dt);
  // Blitzschlag: BOLT.warn s vor jedem Wetterleuchten erscheinen die Warnkreise
  // (der Zähler springt beim Blitz zurück – so geht keiner verloren, auch wenn Schritte ausfallen)
  const f = tierFlash(g.time + BOLT.warn), wrapped = f < (g.boltPrev === undefined ? f : g.boltPrev);
  g.boltPrev = f;
  if (wrapped && ngOf(g.ng).bolts && g.stage === 'wave' && !g.boss && g.wave >= BOLT.fromWave && g.waveIntroT <= 0
      && !g.gate && !(g.boonT > 0) && !p.dead) spawnBolts(g);
}

// rückt noch ein Aschegänger nach? (hält das Wellenende auf)
const ashPending = (g) => g.ashes.some((h) => h.rise && !h.dead);

/* ---------- Baals Traum (Albtraum): der Herzschlag als Takt ----------
   Pulshieb: Hieb, Tritt oder Wirbel im Herzschlag (±DREAM.pulse s) trifft härter.
   Albdruck: jeder DREAM.terrorEvery-te Schlag zieht die Sicht DREAM.terror s lang eng um den Barbaren zusammen –
   nur in Wellen, nicht im Bosskampf und nicht im Nebel (dort ist es ohnehin dunkel). Beides hängt an tierBeat(g.time). */
function pulseNow(g) {
  if (!ngOf(g.ng).dream) return false;
  const b = tierBeat(g.time);
  return b < DREAM.pulse || b > TIER_BEAT - DREAM.pulse;
}

const terrorCycle = () => TIER_BEAT * DREAM.terrorEvery;
const terrorOn = (g) => ngOf(g.ng).dream && g.stage === 'wave' && !g.boss && !hasEvent(g, 'fog');

// Stärke des Albdrucks: 0 = offen, 1 = so eng wie im Nebel (zieht sich zu, hält, öffnet sich)
function terrorK(g) {
  if (!terrorOn(g)) return 0;
  const c = terrorCycle(), ph = ((g.time % c) + c) % c;
  if (ph >= DREAM.terror) return 0;
  if (ph < DREAM.terrorIn) return ph / DREAM.terrorIn;
  if (ph > DREAM.terror - DREAM.terrorOut) return (DREAM.terror - ph) / DREAM.terrorOut;
  return 1;
}

// ist der Herzschlag gerade der letzte vor dem Albdruck? (doppelt und lauter – die Vorwarnung)
function terrorWarnBeat(g) {
  if (!terrorOn(g)) return false;
  const c = terrorCycle(), ph = ((g.time % c) + c) % c;
  return ph >= c - TIER_BEAT && ph < c - TIER_BEAT + 0.5;
}

// Schritte über den Boden: kurzer Staub (Schwanzfeger, Ansturm)
const dust = (g, x, n = 1) => fxBurst(g, x, GROUND_Y, { n, jx: 10, colors: ['#3a3040', '#5a5060', '#4a4050'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 110], life: [0.25, 0.5], grav: 300 });

const TRAITS = {
  /* ---------------- Blutruinen (erst ab Hart, awakeOnly) ---------------- */
  // Ghul – Leichenfresser: kauert über frischen Überresten; ununterbrochen heilt er voll und wächst zum Champion
  ghoul: {
    awakeOnly: true,
    think(e, g, p) {
      let h = e.feeding;
      if (h && (h.dead || !g.ashes.includes(h))) { e.feeding = null; h = null; }
      if (!h) {
        if (e.elite || e.hasToken || e.traitT > 0 || e.cooldown > 0) return false;
        let best = AWAKE.feedReach;
        for (const a of g.ashes) {
          const d = Math.abs(a.x - e.x);
          if (!a.dead && !a.eater && d < best) { best = d; h = a; }
        }
        if (!h) return false;
        h.eater = e; e.feeding = h;
      }
      const dx = h.x - e.x;
      if (Math.abs(dx) > 6) { e.vx = Math.sign(dx) * e.pace * 1.15; e.facing = Math.sign(dx); return true; }
      e.state = 'feed'; e.t = AWAKE.feed; e.vx = 0;
      Sfx.burrow();
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      const h = e.feeding;
      if (!h || h.dead || !g.ashes.includes(h)) { e.feeding = null; e.state = 'move'; return; }
      if (e.wardT > 0) { h.eater = null; e.feeding = null; e.state = 'move'; e.traitT = 1; return; }   // der Bannkreis verwehrt das Mahl
      e.t -= dt;
      if (Math.random() < dt * 10) fxBurst(g, e.x + e.facing * 14, GROUND_Y - 10, { n: 1, colors: e.T.blood, angle: -Math.PI / 2, spread: 1.2, speed: [40, 120], life: [0.2, 0.5], grav: 600 });
      if (e.t > 0) return;
      h.dead = true;      // verschlungen: aus diesem Häufchen steigt nichts mehr
      e.feeding = null;
      e.traitT = 99;      // nur einmal
      e.elite = true; e.scale = 1.18;
      e.w = e.T.w * e.scale; e.h = e.T.h * e.scale;
      e.maxHp = Math.round(e.maxHp * 1.6); e.hp = e.maxHp;
      e.dmg = Math.round(e.dmg * 1.25);
      e.hpShowT = 2.5;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.gorged'), '#ff7a2a', 16, 1.2);
      Sfx.howl();
      e.state = 'recover'; e.t = 0.5;
    },
    onHit(e) {
      if (e.feeding) { e.feeding.eater = null; e.feeding = null; e.traitT = 2; }
    },
    onDeath(e) { if (e.feeding) e.feeding.eater = null; },
  },

  // Kultist – Opferruf: angeschlagen ritzt er sich und heilt den nächsten Gegner; ein Treffer unterbricht ihn
  cultist: {
    awakeOnly: true,
    think(e, g) {
      if (e.offered || e.hp > e.maxHp * AWAKE.offerAt || e.cooldown > 0 || !e.onScreen(g)) return false;
      if (!offerTarget(g, e)) return false;
      e.offered = true;                     // ein Versuch – unterbrochen ist unterbrochen
      e.hasToken = false;
      e.state = 'offer'; e.t = AWAKE.offer; e.vx = 0;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.offering'), '#ff4a3a', 15, 1.0);
      Sfx.enemyWindup(true);
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      if (e.bleed) { e.state = 'recover'; e.t = 0.6; return; }   // blutet er schon (Rhazka), versiegt das Opfer
      e.t -= dt;
      if (Math.random() < dt * 16) fxBurst(g, e.x + rand(-6, 6), e.y - e.h * 0.55, { n: 1, colors: e.T.blood, angle: Math.PI / 2, spread: 0.6, speed: [20, 80], life: [0.3, 0.6], grav: 500 });
      if (e.t > 0) return;
      const o = offerTarget(g, e);
      if (o) {
        // ein Fluchmal am Kultisten (Vesh'kar) halbiert das Blut, das er opfert
        const n = Math.round(Math.min(o.maxHp - o.hp, o.maxHp * AWAKE.offerHeal * (e.hex ? 0.5 : 1)));
        o.hp += n; o.hpShowT = 2.5;
        fxText(g, o.x, o.y - o.h - 24, '+' + fmtInt(n), '#ff6a5a', 15, 1.0);
        fxBurst(g, o.x, o.y - o.h / 2, { n: 18, jx: o.w / 2, jy: o.h / 2, colors: ['#ff3a2a', '#ff8a6a', '#8a0a0a'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.4, 0.8], grav: -60, add: true, ground: false });
        Sfx.regen();
      }
      e.hp = Math.max(1, e.hp - Math.round(e.maxHp * 0.1));   // der Preis des Opfers
      e.hpShowT = 2.5;
      e.state = 'recover'; e.t = 0.6;
    },
  },

  // Skelettschütze – Salve: jeder dritte Schuss sind drei Pfeile – flach, Kopfhöhe und hoch bzw. auf den Springenden
  archer: {
    awakeOnly: true,
    projectile(e, g, a) {
      if (e.attackN % 3) return;
      const flat = { ...a, y: GROUND_Y - 24, vy: 0, x: a.x - e.facing * 10 };
      const second = a.vy ? { ...a, y: GROUND_Y - ARROW.height, vy: 0 } : { ...a, y: GROUND_Y - 118, vy: 0 };
      second.x = a.x - e.facing * 20;
      g.arrows.push(flat, second);
    },
  },

  // Brut – Kettenhieb: wird ein Hieb geblockt, folgt sofort ein zweiter, roter
  brute: {
    awakeOnly: true,
    noBlockBreak: true,     // dafür kein Zusatz auf rote Hiebe gegen Blockende (READ.heavyUnblock)
    attackEnd(e, g, res) {
      if (e.chain) { e.chain = false; return; }
      if (res !== 'blocked' || e.dead || g.player.dead) return;
      e.chain = true;
      e.hasToken = true;
      e.startWindup(g, { windup: AWAKE.chain, unblockable: true });
    },
  },

  /* ---------------- Finsterwald ---------------- */
  // Werwolf – Doppelsprung: geht der Satz ins Leere oder wird geblockt, folgt sofort ein zweiter
  werewolf: {
    attackEnd(e, g, res) {
      if (!e.second) e.leaps = 0;           // neuer Angriff (auch nach einem unterbrochenen Satz)
      const max = awake() ? SHARP.lunges : 1;   // erwacht: setzt zweimal nach
      if (res === 'hit' || res === 'perfect' || g.player.dead || e.dead || e.leaps >= max) { e.second = false; e.leaps = 0; return; }
      e.leaps++;
      e.second = true;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.lunge2 });
      Sfx.howl();
    },
  },

  // Geweihjäger – Gegenhieb: ein Hieb auf den erhobenen Schild löst sofort einen Konter aus
  huntsman: {
    // erwacht: kontert auch einen Tritt von vorn – etwas später, nachdem der Schild zerbricht
    onShield(e, g, kind) {
      if (e.traitT > 0 || !(kind === 'slash' || (kind === 'kick' && awake()))) return;
      e.traitT = 1.2;
      e.hasToken = true;
      e.startWindup(g, { windup: WARN.counter * (kind === 'kick' ? SHARP.kickCounter : 1) });
      fxText(g, e.x, e.y - e.h - 44, tr('fx.counter'), '#ffd34a', 15, 0.9);
    },
  },

  // Riesenspinne – Netz: jeder zweite Schuss verlangsamt
  spider: {
    // erwacht: jeder Schuss ist ein Netz, dafür hält es kürzer
    projectile(e, g, a) {
      const sharp = awake();
      if (!sharp && e.attackN % 2) return;
      a.kind = 'web'; a.dmg = Math.max(1, Math.round(e.dmg * 0.4)); a.slow = sharp ? SHARP.web : 2;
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
      // erwacht: eine zweite Welle folgt dicht dahinter
      if (awake()) g.hazards.push({ kind: 'wave', x: e.x + e.facing * 40, dir: e.facing, t: 0, delay: SHARP.wave2, dmg: Math.round(e.dmg * 0.7), src: e.type });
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
      if (dist < (e.reburrow ? 0 : 140) || dist > 520 || e.traitT > 0 || e.y < GROUND_Y || !e.onScreen(g) || e.wardT > 0) return false;   // im Bannkreis kein Abtauchen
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
          e.emerged = true;
          e.facing = dir;
          e.hasToken = true;
          e.beginAttack(g, p);
          e.vx = 0; e.vy = -420;
        }
      }
    },
    // erwacht: greift sie nach dem Auftauchen daneben, taucht sie sofort erneut ab (einmal je Anlauf)
    attackEnd(e, g, res) {
      if (!e.emerged) return;
      e.emerged = false;
      if (awake() && !e.reburrow && res !== 'hit' && res !== 'perfect') { e.reburrow = true; e.traitT = SHARP.reburrow; }
      else e.reburrow = false;
    },
  },

  // Echsenkrieger – Schwanzfeger: jeder dritte Angriff fegt flach über den Boden (unblockbar), erwacht jeder zweite
  lizard: {
    windup(e) {
      if ((e.attackN + 1) % (awake() ? SHARP.sweepEvery : 3)) return null;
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
      a.big = awake();       // erwacht: größere Lache, die länger bleibt
    },
  },

  // Moortroll – Regeneration: nach 2 s ohne Treffer heilt er sich
  troll: {
    update(e, g, dt) {
      e.calmT = (e.calmT || 0) + dt;
      if (e.calmT < (awake() ? SHARP.regen : 2) || e.hp >= e.maxHp || e.ghost) return;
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
    // erwacht: weicht öfter aus und kontert nach der Landung
    evade(e, g, kind) {
      const sharp = awake();
      if (kind !== 'slash' || e.wardT > 0 || e.traitT > 0 || (e.state !== 'move' && e.state !== 'recover') || Math.random() >= (sharp ? SHARP.evade : 0.35)) return false;
      e.traitT = sharp ? SHARP.evadeCd : 3;
      e.counterT = sharp ? 0.45 : 0;
      const away = e.x >= g.player.x ? 1 : -1;
      e.kbVx = away * 420; e.vy = -360;
      e.state = 'move'; e.cooldown = Math.max(e.cooldown, 0.4);
      dust(g, e.x, 6);
      fxText(g, e.x, e.y - e.h - 16, tr('fx.evaded'), '#c8e8b8', 13, 0.7);
      Sfx.evade();
      return true;
    },
    update(e, g, dt) {
      if (!(e.counterT > 0)) return;
      e.counterT -= dt;
      if (e.counterT > 0) return;
      if (e.state === 'move' && e.y >= GROUND_Y && !g.player.dead) { e.hasToken = true; e.startWindup(g, { windup: SHARP.counter }); }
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
        // erwacht: der Stoß schleudert weiter und lässt den Barbaren kurz taumeln, auch durch den Block
        const sharp = awake();
        e.lastRes = damagePlayer(g, e.dmg, e.x, { attacker: e, stamina: sharp ? SHARP.bashStamina : 50, push: sharp ? SHARP.bashPush : 460, daze: sharp ? SHARP.bashDaze : 0 });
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
      if (!awake()) return;
      // erwacht: eine zweite Bombe, etwas weiter geworfen
      const b = { ...a, tx: clamp(a.tx + e.facing * SHARP.bomb2, Arena.l + 30, Arena.r - 30) };
      b.vx = (b.tx - b.x) / LOB.t;
      g.arrows.push(b);
    },
  },

  // Ork-Kriegsherr – Kriegsschrei: macht alle Gegner ringsum schneller; ein Tritt unterbricht ihn
  warlord: {
    think(e, g, p, dist) {
      if (e.traitT > 0 || e.cooldown > 0 || dist > 520 || !e.onScreen(g)) return false;
      if (!g.enemies.some((o) => o !== e && !o.dead && Math.abs(o.x - e.x) < 400)) return false;
      e.state = 'roar'; e.t = WARN.roar * (awake() ? SHARP.roar : 1); e.vx = 0;
      e.traitT = rand(9, 12);
      Sfx.enemyWindup(false);
      return true;
    },
    state(e, g, dt) {
      e.vx = 0;
      e.t -= dt;
      if (Math.random() < dt * 12) fxBurst(g, e.x + e.facing * 20, e.y - e.h * 0.8, { n: 1, colors: ['#ff4a3a', '#ff8a5a'], angle: -Math.PI / 2, spread: 2.4, speed: [40, 110], life: [0.3, 0.6], size: [1, 2], grav: 0, add: true, ground: false });
      if (e.t > 0) return;
      const rage = awake() ? SHARP.rage : 5;
      for (const o of g.enemies) if (!o.dead && Math.abs(o.x - e.x) < 400) o.rageT = rage;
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
      const sharp = awake();   // erwacht: größere Explosion, entzündet Aschehäufchen
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: HAZARD.blast.fuse, r: sharp ? SHARP.blastR : HAZARD.blast.r, dmg: Math.round(e.dmg * 1.2), src: e.type, ignite: sharp });
      Sfx.fuse();
    },
  },

  // Höllenritter – Brennender Schild: wer mit der Klinge auf den Schild schlägt, fängt Feuer
  hellknight: {
    burnShield: true,        // Fluchmal (Vesh'kar): die Glut frisst das Mal statt den Stab zu entzünden (js/combat.js)
    update(e, g, dt) {
      if (e.shieldUp(g.player) && Math.random() < dt * 8) {
        fxBurst(g, e.x + e.facing * e.w * 0.45, e.y - e.h * rand(0.3, 0.8), { n: 1, colors: ['#ffb35a', '#ff7a2a', '#ff3c14'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 60], life: [0.3, 0.6], size: [1, 2], grav: -40, add: true, ground: false });
      }
    },
    onShield(e, g, kind) {
      // Holz statt Klinge: der Knochenstab des Hexers fängt kein Feuer
      if (kind === 'slash' && !g.player.perk('curse')) afflict(g, 'fire', awake() ? SHARP.burn : 2, 3, e.type);
    },
  },

  // Flammenbeschwörer – Feuersäule: jeder zweite Zauber lässt unter dem Barbaren Flammen aufsteigen
  pyromancer: {
    beginAttack(e, g, p) {
      if (e.attackN % 2) return false;
      e.attackHit = true;
      g.hazards.push({ kind: 'pillar', x: p.x, t: 0, dmg: Math.round(e.dmg * 1.1), src: e.type });
      // erwacht: eine zweite Säule daneben, auf der Seite, zu der der Barbar läuft
      if (awake()) {
        const side = p.vx ? Math.sign(p.vx) : (Math.random() < 0.5 ? -1 : 1);
        g.hazards.push({ kind: 'pillar', x: clamp(p.x + side * SHARP.pillar2, Arena.l + 30, Arena.r - 30), t: 0, dmg: Math.round(e.dmg * 1.1), src: e.type });
      }
      Sfx.shoot('fire');
      return true;
    },
  },

  // Gehörnter Schlächter – Ansturm: stürmt aus der Ferne quer durch die Arena (unblockbar)
  demon: {
    think(e, g, p, dist) {
      if (dist < 250 || dist > 900 || e.traitT > 0 || e.cooldown > 0 || !e.onScreen(g) || !g.takeToken(e)) return false;
      e.traitT = rand(6, 8);
      e.recharged = false;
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
        // erwacht: dreht um und stürmt ein zweites Mal
        if (awake() && !e.recharged && !p.dead) {
          e.recharged = true;
          e.attackHit = false;
          e.facing = p.x >= e.x ? 1 : -1;
          e.hasToken = true;
          e.startWindup(g, { special: 'charge', windup: WARN.charge * SHARP.recharge, unblockable: true });
          return;
        }
        e.state = 'recover'; e.t = 0.9;
        e.hasToken = false;
      }
    },
  },
};
