'use strict';

/* =========================================================
   Kampfsystem: Hitboxen, Schaden, Blocken, Rückstoß, Punkte
   ========================================================= */

function comboMult(g) {
  return Math.min(4, 1 + Math.floor(g.comboHits / 5) * 0.5);
}

function playerAttackBox(p, a) {
  const c = a.cfg;
  const front = p.w / 2 + c.reach;
  const k = p.crouching ? PLAYER.crouchH / PLAYER.h : 1;
  const top = p.y + c.top * k, bottom = p.y + c.bottom * k;
  return { x: p.facing > 0 ? p.x : p.x - front, y: top, w: front, h: bottom - top };
}

// wird während des aktiven Fensters eines Angriffs jeden Schritt aufgerufen;
// jeder Gegner kann pro Angriff nur einmal getroffen werden
function playerAttack(g, p, a) {
  const box = playerAttackBox(p, a);
  const dir = p.facing;
  let landed = false;

  for (const e of g.enemies) {
    if (e.dead || e.ghost || a.hit.has(e)) continue;
    if (!aabb(box, e.hurtbox())) continue;
    a.hit.add(e);
    const tt = trait(e);
    if (tt && tt.evade && tt.evade(e, g, a.type)) continue;   // Schwarzgoblin springt davon

    // Schattenbarbar (js/shadow.js): sein Block hält den Hieb ab, ein Tritt bricht ihn
    const pr = e.duelist ? e.parry(g, p, a) : null;
    if (pr === 'blocked') continue;
    if (pr === 'broken') {
      hitEnemy(g, e, a.cfg.dmg, a.cfg.kb, dir, a.type, 0.7);
      p.gainEnergy(a.cfg.energy);
      landed = true;
      continue;
    }

    if (e.shieldUp(p)) {
      const sx = e.x + e.facing * e.w * 0.45, sy = e.y - e.h * 0.55;
      const cleaved = a.type === 'slash' && !a.riposte && cleaveCount(g, e, p);   // Schildspalter (Grakhul)
      if (a.type === 'slash' && !a.riposte && !cleaved) {
        // Schild hält den Hieb ab – der erste Axthieb reißt ihn schon an
        e.kbVx = dir * 160;
        fxSparks(g, sx, sy, -dir, ['#ffffff', '#b8cfff', '#8fa8d8'], 10);
        fxText(g, e.x, e.y - e.h - 16, tr(e.cleaveN ? 'fx.shieldCracked' : 'fx.blockedKick'), '#9fb4d8', 13, 0.9);
        Sfx.clang();
        g.hitstop = Math.max(g.hitstop, 0.03);
        addShake(g, 2);
        if (tt && tt.onShield) tt.onShield(e, g, 'slash');   // Gegenhieb, brennender Schild
        continue;
      }
      // Tritt, Riposte (Korvan) oder der zweite Axthieb (Grakhul) brechen die Deckung
      if (cleaved && tt && tt.onShield) tt.onShield(e, g, 'slash');   // die Axt trifft den Schild trotzdem: Brand, Gegenhieb
      e.shieldBroken = 2.6;
      e.cleaveN = 0;
      Stats.add(cleaved ? 'shieldsCleaved' : 'guardsBroken');
      fxSparks(g, sx, sy, dir, ['#ffb35a', '#ffffff', '#ff7a2a'], cleaved ? 22 : 14);
      fxText(g, e.x, e.y - e.h - 30, tr(cleaved ? 'fx.shieldCleaved' : 'fx.shieldBroken'), '#ffb35a', 15, 1.1);
      Sfx.shieldBreak();
      if (cleaved) { Sfx.shieldSplit(); addShake(g, 6); }
      hitEnemy(g, e, a.cfg.dmg, a.cfg.kb, dir, a.type, 0.55);
      if (!e.dead && a.type === 'kick' && tt && tt.onShield) tt.onShield(e, g, 'kick');   // erwachter Geweihjäger kontert auch den Tritt
      p.gainEnergy(a.cfg.energy);
      landed = true;
      continue;
    }

    hitEnemy(g, e, a.cfg.dmg, a.cfg.kb, dir, a.type, 0.25);
    p.gainEnergy(a.cfg.energy);
    landed = true;
  }

  // Aschenacht: ein Tritt löscht Aschehäufchen vor dem Barbaren
  if (a.type === 'kick' && g.ashes.length) douseAshes(g, box.x - ASH.kick / 2, box.x + box.w + ASH.kick / 2);
  // Arena-Objekte (js/arena.js): der Tritt wirft Säulen um und lässt Pulverfässer rollen
  if (a.type === 'kick') propKick(g, box, dir, a);

  // Boss (js/bosses.js): Trefferzonen, dazu tritt der Tritt Geschosse zurück
  if (g.boss) {
    if (bossStrike(g, p, a, box) === 'hit') { p.gainEnergy(a.cfg.energy); landed = true; }
    if (a.type === 'kick') bossKick(g, p, a, box);
  }

  // Erdstoß (Blutsegen): ein Tritt lässt alle Gegner ringsum taumeln
  if (landed && a.type === 'kick' && p.mods.quake && !a.quaked) {
    a.quaked = true;
    for (const e of g.enemies) {
      if (e.dead || e.ghost || Math.abs(e.x - p.x) - e.w / 2 > 90 + p.w / 2) continue;
      e.stagger(0.6);
      e.kbVx = (e.x >= p.x ? 1 : -1) * 160 * e.T.kbResist;
    }
    fxBurst(g, p.x + dir * 30, GROUND_Y, { n: 22, jx: 60, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 220], life: [0.3, 0.7], grav: 600 });
    addShake(g, 7);
  }

  if (landed) {
    a.landed = true;   // Klingenkette: der Hieb hat getroffen
    g.hitstop = Math.max(g.hitstop, a.cfg.hitstop * (a.riposte || a.lunge ? 1.6 : 1));
    addShake(g, a.cfg.shake);
    if (a.type === 'slash') Sfx[p.def.sfx.hit](); else Sfx.kickHit();
  }
}

// Schildspalter (Grakhul): zählt Axthiebe auf denselben Schild; true = dieser Hieb bricht ihn
// (auch für den Block des Schattenbarbaren, js/shadow.js)
function cleaveCount(g, e, p) {
  if (!p.perk('cleave')) return false;
  e.cleaveN = g.runTime - (e.cleaveAt ?? -99) <= CLEAVE.window ? (e.cleaveN || 0) + 1 : 1;
  e.cleaveAt = g.runTime;
  return e.cleaveN >= CLEAVE.hits;
}

function hitEnemy(g, e, dmg, kb, dir, kind, staggerT) {
  // Pulshieb (Baals Traum): Hieb, Tritt oder Wirbel im Herzschlag trifft härter
  const pulse = (kind === 'slash' || kind === 'kick' || kind === 'whirl') && pulseNow(g);
  if (pulse) dmg *= DREAM.pulseMul;
  dmg *= ironcladHit(g, e, kind);               // Gepanzert (Affix): Hiebe prallen ab, ein Tritt bricht die Panzerung
  if (Dev.oneHit) dmg = Math.max(dmg, e.hp);   // Developer-Modus: Ein-Treffer-Tod
  let killed = e.takeHit(dmg, kb, dir, staggerT, kind);
  const tt = trait(e);
  if (tt && tt.onHit) tt.onHit(e, g, kind);
  affixDo(e, 'onHit', g, kind);                 // Beschwörer, Stachelhaut
  // Standfestigkeit: das Schwergewicht schüttelt die Trefferfolge ab und schlägt sofort zurück
  if (e.shrugged) {
    e.shrugged = false;
    if (!killed) {
      fxText(g, e.x, e.y - e.h - 30, tr('fx.unshaken'), '#d8d0c0', 15, 1.0);
      Sfx.clang();
      const free = e.state === 'move' || e.state === 'recover' || (e.state === 'stagger' && !e.stunned);
      if (free && !g.player.dead) { e.hasToken = true; e.startWindup(g); }
    }
  }
  // Henkersstreich (Blutsegen): angeschlagene Gegner fallen durch jeden Treffer
  const ex = g.player.mods.execute;
  if (!killed && ex > 0 && e.hp <= e.maxHp * ex) {
    killed = true;
    fxText(g, e.x, e.y - e.h - 52, tr('fx.execute'), '#ff6a4a', 15, 1.0);
  }
  g.comboHits++;
  g.bestMult = Math.max(g.bestMult, comboMult(g));
  Stats.hit(dmg);

  const hx = e.x - dir * e.w * 0.2, hy = e.y - e.h * 0.62;
  fxBurst(g, hx, hy, {
    n: kind === 'kick' ? 5 : 12, colors: e.T.blood,
    angle: dir > 0 ? -0.3 : Math.PI + 0.3, spread: 1.6,
    speed: [80, 300], life: [0.35, 0.7], size: [1.5, 3.2], grav: 800,
  });
  fxSparks(g, hx, hy, dir, undefined, kind === 'kick' ? 4 : 7);
  fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(Math.round(dmg)),
    pulse ? '#ff4a4a' : kind === 'whirl' || kind === 'smash' ? '#ffcf6a' : kind === 'kick' ? '#d8c8b0' : '#fff2dc',
    kind === 'slash' || pulse ? 19 : 15, 0.7);
  if (pulse) {      // rotes Aufblitzen, tiefer Schlag
    Stats.add('pulses');
    fxBurst(g, hx, hy, { n: 16, jx: 6, jy: 6, colors: ['#ff2a2a', '#ff6a5a', '#8a0a14'], angle: 0, spread: Math.PI * 2, speed: [80, 220], life: [0.15, 0.35], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
    fxText(g, e.x, e.y - e.h - 30, tr('fx.pulse'), '#ff6a5a', 13, 0.6);
    Sfx.pulse();
  }

  if (killed) killEnemy(g, e);
}

// how: 'bolt' = vom Blitzschlag erschlagen (Umgebungs-Kill, Aschenacht), 'prop' = von einem Arena-Objekt (e.propKill, js/arena.js)
function killEnemy(g, e, how) {
  if (e.dead) return;
  e.dead = true;
  e.hasToken = false;
  const mult = (e.elite ? 2 : 1) * (e.ashen ? ASH.score : 1) * (how === 'bolt' ? BOLT.score : how === 'prop' ? PROP.score : 1);
  const nAff = e.affixes ? e.affixes.length : 0;   // Champion-Affixe: +AFFIX.score je Affix
  const pts = addScore(g, e.T.score * (1 + 0.1 * g.wave) * comboMult(g) * mult + AFFIX.score * nAff);
  g.kills++;
  Stats.killed(e);
  fxText(g, e.x, e.y - e.h - 36, '+' + fmtInt(pts), '#ffb35a', e.elite ? 24 : 18, 1.2);
  if (how === 'bolt') { fxText(g, e.x, e.y - e.h - 58, tr('fx.struckDown'), '#c8e0ff', 15, 1.2); Stats.add('boltKills'); }
  if (how === 'prop') { fxText(g, e.x, e.y - e.h - 58, tr('fx.prop.' + e.propKill), '#ffcf6a', 15, 1.2); Stats.add('propKills'); }

  // zerfällt zu Asche und Glut
  fxBurst(g, e.x, e.y - e.h / 2, {
    n: e.T.role === 'heavy' ? 46 : 28, jx: e.w / 2, jy: e.h / 2,
    colors: ['#3a3438', '#59505a', '#2a2428', '#ff7a2a', '#ffb35a'],
    angle: -Math.PI / 2, spread: 1.8, speed: [20, 110], life: [0.6, 1.4],
    size: [1.5, 3.5], grav: -60, drag: 1.2, ground: false,
  });

  Sfx.enemyDie(e.T.role === 'heavy');
  const p = g.player;
  if (p.whirl) p.whirl.kills++;
  else p.gainEnergy(ENERGY.kill);

  if (e.wraith) wraithGold(g, e);            // Goldgeist (Zwischenfall): ein Goldregen
  else if (!e.ashen) dropGold(g, e);         // Aschegänger zahlen kein Gold
  const tt = trait(e);
  if (tt && tt.onDeath) tt.onDeath(e, g);   // Feuerimp zerplatzt
  affixDo(e, 'onDeath', g);                  // Rachsüchtig
  const ash0 = g.ashes.length;
  leaveRemains(g, e);                        // Aschenacht: Aschehäufchen oder Überreste (js/traits.js)
  plagueDeath(g, e, g.ashes.length > ash0 && g.ashes[g.ashes.length - 1].rise);   // Seuche: Giftlache statt Häufchen
  if (e.duelist) shadowSlain(g, e);          // Schattenbarbar: zusätzliche Segenswahl (js/shadow.js)

  // Blutdurst (Blutsegen), Vampirzahn, Blutrauschtrunk: jede Tötung heilt
  const killHeal = (p.mods.killHeal + (p.buffs.bloodlust ? BLOODLUST_HEAL : 0)) * (cursed('toll') ? CURSE.toll : 1);   // Fluch Blutzoll
  if (killHeal > 0) healPlayer(g, killHeal, 15, 0.9);

  if (e.elite) {
    addShake(g, 10);
    fxText(g, e.x, e.y - e.h - 64, tr('fx.championSlain'), '#ffd34a', 20, 1.6);
    // Seelenkäfig (Höllenware): die Seele des Champions füllt einen Heiltrank
    if (p.mods.soulPotion && p.potions < potionMax(p)) {
      p.potions++; p.potionFlash = 0.5;
      fxText(g, p.x, p.y - 128, tr('fx.soulPotion'), '#c88aff', 14, 1.2);
      Sfx.potion();
    }
  }
  // Kopfgeld-Ziel erlegt (Wellen-Ereignis): Belohnung nach der Welle, Gold wie ein Champion
  if (e.bounty && !e.wraith) {
    g.bountyCaught = true;
    addShake(g, 8);
    fxText(g, e.x, e.y - e.h - 64, tr('fx.bountyClaimed'), '#ffd34a', 20, 1.6);
  }
}

// ein Treffer des Wirbels (Klingensturm, Schlachtmühle: Werte aus p.whirl.cfg)
function whirlHit(g, p) {
  const cy = p.y - 40, W = p.whirl ? p.whirl.cfg : p.whirlCfg, rad = p.whirlRadius;
  let any = false;
  for (const e of g.enemies) {
    if (e.dead || e.ghost) continue;
    const dx = e.x - p.x, dy = (e.y - e.h / 2) - cy;
    if (Math.abs(dx) - e.w / 2 > rad || Math.abs(dy) > rad) continue;
    if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 1.5);
    hitEnemy(g, e, p.whirlDmg, W.kb, dx >= 0 ? 1 : -1, 'whirl', 0.35);
    any = true;
  }
  if (g.boss && bossWhirl(g, p)) any = true;
  // Schlachtmühle: die Axt reißt am Rand ihrer Reichweite den Boden auf
  if (W.style === 'mill') {
    for (const s of [-1, 1]) fxBurst(g, p.x + s * rad, GROUND_Y, { n: 7, jx: 12, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 0.9, speed: [60, 200], life: [0.25, 0.5], size: [1.5, 3], grav: 700 });
    addShake(g, 4);
  }
  if (any) {
    g.hitstop = Math.max(g.hitstop, 0.035);
    addShake(g, W.style === 'mill' ? 8 : 6);
    Sfx.hit();
  }
}

// Endschlag der Schlachtmühle (Grakhul): die Axt fährt zum Abschluss herab, wirft alles ringsum um
function whirlFinisher(g, p) {
  const F = p.whirl.cfg.finisher, cy = p.y - 40, rad = p.whirlRadius;
  const dmg = Math.round(F.dmg * p.mods.whirlDmg * p.outMul);
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead || e.ghost) continue;
    const dx = e.x - p.x, dy = (e.y - e.h / 2) - cy;
    if (Math.abs(dx) - e.w / 2 > rad || Math.abs(dy) > rad) continue;
    const dir = dx >= 0 ? 1 : -1;
    if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 2.6);
    hitEnemy(g, e, dmg, F.kb, dir, 'whirl', F.stagger);
    n++;
  }
  if (g.boss && bossWhirl(g, p, dmg)) n++;
  g.rings.push({ x: p.x, t: 0, dur: 0.3, r: rad });
  g.hitstop = Math.max(g.hitstop, n ? 0.09 : 0.04);
  addShake(g, n ? 12 : 8);
  Sfx.smash();
  Sfx.smashGrunt(p.def.voice);
  fxBurst(g, p.x + p.facing * 40, GROUND_Y, { n: 26, jx: 40, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 280], life: [0.3, 0.7], size: [1.5, 3.2], grav: 800 });
  fxText(g, p.x, p.y - 124, tr('fx.millSlam'), '#ffcf6a', 16, 0.9);
}

// Erdspalter: Aufprall nach dem Sturz – betäubt alles ringsum, durchschlägt Panzer, Schild und Ausweichen
// (Sturzklinge: kleiner und kürzer; Erdriss: danach läuft eine Schockwelle über den Boden, siehe riftUpdate)
function smashImpact(g, p) {
  let n = 0;
  const S = p.smashCfg;
  const rad = S.radius * p.mods.smashRadius;   // Erdgrollen (Blutsegen) vergrößert die Reichweite
  const hit = new Set();
  for (const e of g.enemies) {
    if (e.dead || e.ghost) continue;
    const dx = e.x - p.x;
    if (Math.abs(dx) - e.w / 2 > rad) continue;
    hit.add(e);
    smashHitEnemy(g, p, e, dx >= 0 ? 1 : -1, S.stun, S.kb);
    n++;
  }
  // Erdriss: die Welle trifft Boss-Zonen auf ihrer ganzen Länge
  const reach = S.rift ? Math.max(rad, S.rift.reach * p.mods.smashRadius) : rad;
  if (g.boss && bossSmash(g, p, reach)) { p.gainEnergy(SMASH.energy); n++; }
  if (S.rift) {
    g.hazards.push({ kind: 'rift', x: p.x, t: 0, front: rad, reach, speed: S.rift.speed, stun: S.rift.stun, hit, dmg: p.smashDmg });
    Sfx.rift();
  }
  douseAshes(g, p.x - rad, p.x + rad);       // Aschenacht: der Aufprall löscht Aschehäufchen ringsum
  propSmash(g, p, rad);                      // Arena-Objekte: Säulen stürzen, Fässer rollen davon
  p.smashCd = p.smashCdMax;
  p.invuln = Math.max(p.invuln, SMASH.invuln);
  g.rings.push({ x: p.x, t: 0, dur: 0.35, r: rad });
  // Glutkrater (seltener Blutsegen): brennender Boden an der Aufschlagstelle
  if (p.mods.magma) {
    g.hazards.push({ kind: 'crater', x: p.x, t: 0, life: CRATER.life });
    Sfx.burn();
  }
  g.hitstop = Math.max(g.hitstop, n ? 0.08 : 0.04);
  addShake(g, n ? 11 : 7);
  Sfx.smash();
  Sfx.smashGrunt(p.def.voice);
  fxBurst(g, p.x, GROUND_Y, { n: 34, jx: 50, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#9a8a70'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 320], life: [0.35, 0.8], size: [1.5, 3.5], grav: 900 });
  fxBurst(g, p.x, GROUND_Y - 4, { n: 18, jx: 30, colors: ['#ffe6b0', '#ffb35a', '#ff7a2a'], angle: -Math.PI / 2, spread: 2.6, speed: [120, 380], life: [0.15, 0.35], size: [1, 2.2], grav: 300, add: true, drag: 3 });
  if (n >= 3) {
    addScore(g, 100);
    fxText(g, p.x, p.y - 130, tr('fx.smashMulti'), '#ffd34a', 18, 1.3);
  }
}

// ein Gegner im Erdspalter (Aufprall oder Erdriss-Welle): Schaden, Betäubung, Rückstoß, Wut
function smashHitEnemy(g, p, e, dir, stun, kb) {
  if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 2.6);
  hitEnemy(g, e, p.smashDmg, kb, dir, 'smash', 0.25);
  if (!e.dead) {
    e.stun(stun * (e.elite ? SMASH.eliteStun : 1));
    e.kbVx = dir * kb * e.T.kbResist;   // auch gepanzerte werden zurückgestoßen
  }
  p.gainEnergy(SMASH.energy);
}

// Erdriss (Grakhul): die Schockwelle läuft nach beiden Seiten über den Boden und trifft jeden Gegner einmal –
// wer springt oder fliegt, entgeht ihr. Löscht Aschehäufchen und stößt Arena-Objekte an (wie der Erdspalter).
function riftUpdate(g, h, dt) {
  const p = g.player, from = h.front;
  h.front = Math.min(h.reach, h.front + h.speed * dt);
  if (h.front >= h.reach && from >= h.reach) {   // ausgelaufen: der Riss glimmt noch kurz nach
    h.hold = (h.hold || 0) + dt;
    if (h.hold > 0.5) h.dead = true;
    return;
  }
  for (const e of g.enemies) {
    if (e.dead || e.ghost || h.hit.has(e) || e.y < GROUND_Y - 4) continue;
    const dx = e.x - h.x;
    if (Math.abs(dx) - e.w / 2 > h.front) continue;
    h.hit.add(e);
    smashHitEnemy(g, p, e, dx >= 0 ? 1 : -1, h.stun, SMASH.kb * 0.6);
    Stats.add('riftHits');
  }
  for (const s of [-1, 1]) {
    const a = h.x + s * from, b = h.x + s * h.front;
    douseAshes(g, Math.min(a, b), Math.max(a, b));
    if (Math.random() < 0.7) fxBurst(g, b, GROUND_Y, { n: 2, jx: 6, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 0.8, speed: [80, 220], life: [0.25, 0.5], size: [1.5, 3], grav: 800 });
  }
  propRift(g, h, from);
}

// Ergebnis: 'ignored' | 'blocked' | 'perfect' | 'hit'
function damagePlayer(g, amount, srcX, opts = {}) {
  const p = g.player;
  if (p.dead || p.invuln > 0 || p.whirl || p.smashInvuln) return 'ignored';
  if (Dev.god) return 'ignored';                // Developer-Modus: Gottmodus
  if (p.dodgeInvuln) {
    // durch die Rolle ausgewichen (auch unblockbaren Hieben)
    if (!p.dodge.dodged) {
      p.dodge.dodged = true;
      Stats.add('dodges');
      fxText(g, p.x, p.y - 80, tr('fx.dodged'), '#c8e8b8', 13, 0.7);
    }
    return 'ignored';
  }

  amount = Math.max(1, Math.round(amount * p.mods.dmgTaken * (p.buffs.stoneskin ? 0.8 : 1)));   // Kettenpanzer, Steinhautsalbe
  // Todesursache für die Statistik: Gegnerart des Angreifers bzw. seines Geschosses / seiner Falle
  const foe = opts.src || (opts.attacker instanceof Enemy ? opts.attacker.type : null);
  if (foe) g.lastFoe = foe;
  p.calmT = 0;
  const fromDir = srcX >= p.x ? 1 : -1;
  const frontal = fromDir === p.facing;
  const hx = p.x + p.facing * 22, hy = p.y - 50;
  let guardBroken = false;

  if (p.blocking && frontal && !opts.unblockable) {
    if (p.blockTime <= PLAYER.perfectWindow + p.mods.perfectWindow) {
      // perfekter Block: kein Schaden, Energie, Gegner taumelt
      Sfx.perfectBlock();
      fxText(g, p.x, p.y - 110, tr('fx.perfect'), '#ffffff', 20, 0.9);
      fxSparks(g, hx, hy, p.facing, ['#ffffff', '#dfe8ff', '#a8c4ff'], 18);
      p.gainEnergy(ENERGY.perfectBlock);
      p.perfectFlash = 0.3;
      if (p.perk('riposte')) p.riposteT = RIPOSTE.window;   // Korvan: der nächste Hieb ist eine Riposte
      // gibt eine Ausdauer-Ladung zurück (Ausdauerleiste blinkt grün)
      if (p.stamina < STAMINA.max) {
        p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.cost * STAMINA.perfectBack);
        p.staminaGain = 0.35;
      }
      addScore(g, 25);
      g.perfectBlocks++;
      Stats.add('perfect');
      g.hitstop = Math.max(g.hitstop, 0.06);
      addShake(g, 3);
      if (opts.attacker && !opts.attacker.dead) opts.attacker.stagger(0.7);
      return 'perfect';
    }
    if (p.spendStamina(STAMINA.cost * p.mods.blockCost)) {
      const chip = Math.max(1, Math.round(amount * (1 - PLAYER.blockReduce) * p.mods.blockChip));
      Stats.add('blocks');
      Stats.hurt(Math.min(chip, p.hp));   // nur echter Lebensverlust zählt
      p.hp -= chip;
      p.blockFlash = 0.18;
      Sfx.block();
      fxSparks(g, hx, hy, p.facing, ['#b8cfff', '#ffffff', '#7f9fd8'], 9);
      fxText(g, p.x, p.y - 100, tr('fx.block', { n: fmtInt(chip) }), '#9fb4d8', 13, 0.7);
      addShake(g, 2);
      thornsBack(g, opts.attacker, chip);
      // Schildstoß (Ork-Schildwache): zehrt zusätzlich an der Ausdauer und wirft zurück
      if (opts.stamina) { p.stamina = Math.max(0, p.stamina - opts.stamina); p.staminaFlash = 0.45; }
      if (opts.push) p.kbVx = -fromDir * opts.push;
      // erwachter Schildstoß: kurz taumeln (kein Angriff, Block, Rolle oder Sprung)
      if (opts.daze) { p.landT = Math.max(p.landT, opts.daze); p.hurtT = Math.max(p.hurtT, opts.daze); p.blocking = false; }
      if (p.hp <= 0 && !cheatDeath(g)) playerDie(g);
      return 'blocked';
    }
    // zu erschöpft: die Deckung bricht, der Treffer geht voll durch
    guardBroken = true;
    p.stamina = 0;
    p.blockCd = PLAYER.blockEndCd;
    Sfx.shieldBreak();
    fxSparks(g, hx, hy, p.facing, ['#ffb35a', '#ffffff', '#ff7a2a'], 12);
    fxText(g, p.x, p.y - 124, tr('fx.guardBreak'), '#ffb35a', 15, 1.1);
  }

  // voller Treffer – Eiserner Wille (Grakhul): im Ausholen oder Treffen des Hiebs bricht er nicht ab
  const pa = p.attack;
  const iron = !!pa && pa.type === 'slash' && pa.t < pa.cfg.windup + pa.cfg.active && p.perk('ironWill');
  if (iron) amount = Math.max(1, Math.round(amount * IRONWILL.mul));
  Stats.hurt(Math.min(amount, p.hp));
  p.hp -= amount;
  p.invuln = PLAYER.invuln;
  p.chainN = 0; p.riposteT = 0;
  if (!iron) {
    p.hurtT = 0.25;
    p.kbVx = -fromDir * Math.max(opts.push || 0, guardBroken ? 380 : 320);
  }
  // Netz (Riesenspinne): verlangsamt, keine Rolle – das Bannsiegel wehrt es ab, die Salamanderhaut verkürzt es
  if (opts.slow) slowPlayer(g, opts.slow, 14, 0.9);
  if (opts.attacker instanceof Enemy) affixDo(opts.attacker, 'onWound', g, amount);   // Vampirisch
  thornsBack(g, opts.attacker, amount);
  if (iron) {
    Stats.add('ironWill');
    Sfx.clang();
    fxSparks(g, hx, hy, p.facing, ['#ffffff', '#d8d0c0', '#ffb35a'], 10);
    fxText(g, p.x, p.y - 124, tr('fx.ironWill'), '#e8d8b8', 15, 0.9);
  } else {
    if (p.onGround) p.vy = -180;
    p.attack = null;
  }
  p.buffer = null; p.blocking = false; p.dodge = null; p.smash = null;
  g.comboHits = 0;
  g.reliefT = tierAI().relief;   // Angriffsdirektor: kurz ein Angreifer weniger
  g.waveDamaged = true;
  g.hurtFlash = 0.45;
  addShake(g, opts.unblockable ? 12 : 8);
  Sfx.playerHurt();
  fxBurst(g, p.x, p.y - 50, { n: 12, colors: ['#a01818', '#701010', '#c02a2a'], angle: fromDir > 0 ? Math.PI + 0.3 : -0.3, spread: 1.6, speed: [80, 260], life: [0.35, 0.7], grav: 800 });
  fxText(g, p.x, p.y - 100, '−' + fmtInt(amount), '#ff5a4a', 20, 0.9);
  if (p.hp <= 0 && !cheatDeath(g)) playerDie(g);
  return 'hit';
}

// Netz am Barbaren (Riesenspinne, Netzteppich der Spinnenkönigin)
function slowPlayer(g, t, size, life) {
  const p = g.player;
  if (p.buffs.ward) { wardOff(g); return; }
  if (p.slowT <= 0) fxText(g, p.x, p.y - 124, tr('fx.slowed'), '#e8e8f0', size, life);
  p.slowT = Math.max(p.slowT, t * p.mods.dotTaken);
}

// Bannsiegel: Gift, Brand und Netz prallen ab (Hinweis höchstens alle 1,5 s)
function wardOff(g) {
  const p = g.player;
  if (g.runTime - (p.wardShown || -9) < 1.5) return;
  p.wardShown = g.runTime;
  fxText(g, p.x, p.y - 124, tr('fx.warded'), '#c8b0ff', 13, 0.8);
}

// Dornenpanzer: ein Teil des Nahkampfschadens trifft den Angreifer (nur Wellengegner, keine Bosse)
function thornsBack(g, e, n) {
  const p = g.player;
  if (!p.mods.thorns || !(e instanceof Enemy) || e.dead) return;
  // ohne Taumeln und Rückstoß: der Angriff des Gegners läuft weiter
  const dmg = Math.max(1, Math.round(n * p.mods.thorns));
  e.hp -= dmg; e.flash = 0.09; e.hpShowT = 2.5;
  fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#c88aff', 14, 0.7);
  fxBurst(g, e.x, e.y - e.h * 0.6, { n: 6, colors: ['#c88aff', '#7a3aa0', '#ffd34a'], spread: Math.PI * 2, speed: [40, 140], life: [0.2, 0.4], size: [1, 2], grav: 200, add: true });
  if (e.hp <= 0) killEnemy(g, e);
}

// Heilung mit grüner Zahl und grün blinkender Lebensleiste (gedeckelt bei maxHp)
function healPlayer(g, amount, size = 15, life = 1.0) {
  const p = g.player;
  const n = Math.min(Math.round(amount), p.maxHp - p.hp);
  if (n <= 0 || p.dead) return 0;
  p.hp += n;
  p.healFlash = 0.35;
  fxText(g, p.x, p.y - 110, tr('wave.heal', { n: fmtInt(n) }), '#7ad07a', size, life);
  return n;
}

// Unbeugsam (Blutsegen): einmal pro Lauf übersteht der Barbar einen tödlichen Treffer;
// danach rettet ihn eine Phönixfeder vom Händler
function cheatDeath(g) {
  const p = g.player;
  let frac, label, colors;
  if (p.mods.undying) {
    p.mods.undying = false;
    frac = 0.3; label = 'fx.undying'; Stats.add('undying'); colors = ['#ffd34a', '#ff7a2a', '#ffffff'];
  } else if (p.phoenix > 0) {
    p.phoenix--;
    frac = 0.5; label = 'fx.phoenix'; Stats.add('phoenix'); colors = ['#ff9a3a', '#ff4a1a', '#ffe080'];
  } else return false;
  p.hp = Math.round(p.maxHp * frac);
  p.invuln = 1.5;
  g.hitstop = Math.max(g.hitstop, 0.12);
  g.hurtFlash = 0.8;
  addShake(g, 14);
  fxText(g, p.x, p.y - 136, tr(label), '#ffd34a', 22, 1.8);
  fxBurst(g, p.x, p.y - 40, { n: 40, jx: 20, jy: 40, colors, angle: -Math.PI / 2, spread: 2.4, speed: [60, 260], life: [0.5, 1.1], size: [1.5, 3], grav: -60, add: true, ground: false });
  Sfx.boon();
  return true;
}

function playerDie(g) {
  const p = g.player;
  if (p.dead) return;
  p.hp = 0;
  p.dead = true; p.deadT = 0;
  p.attack = null; p.whirl = null; p.blocking = false; p.crouching = false; p.dodge = null; p.smash = null;
  for (const e of g.enemies) e.hasToken = false;
  g.deathT = 0;
  addShake(g, 12);
  Sfx.gameOver();
}
