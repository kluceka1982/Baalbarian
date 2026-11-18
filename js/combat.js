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
    if (e.dead || e.state === 'spawn' || a.hit.has(e)) continue;
    if (!aabb(box, e.hurtbox())) continue;
    a.hit.add(e);

    if (e.shieldUp(p)) {
      const sx = e.x + e.facing * e.w * 0.45, sy = e.y - e.h * 0.55;
      if (a.type === 'slash') {
        // Schild hält den Hieb ab
        e.kbVx = dir * 160;
        fxSparks(g, sx, sy, -dir, ['#ffffff', '#b8cfff', '#8fa8d8'], 10);
        fxText(g, e.x, e.y - e.h - 16, tr('fx.blockedKick'), '#9fb4d8', 13, 0.9);
        Sfx.clang();
        g.hitstop = Math.max(g.hitstop, 0.03);
        addShake(g, 2);
        continue;
      }
      // Tritt bricht die Deckung
      e.shieldBroken = 2.6;
      fxSparks(g, sx, sy, dir, ['#ffb35a', '#ffffff', '#ff7a2a'], 14);
      fxText(g, e.x, e.y - e.h - 30, tr('fx.shieldBroken'), '#ffb35a', 15, 1.1);
      Sfx.shieldBreak();
      hitEnemy(g, e, a.cfg.dmg, a.cfg.kb, dir, 'kick', 0.55);
      p.gainEnergy(a.cfg.energy);
      landed = true;
      continue;
    }

    hitEnemy(g, e, a.cfg.dmg, a.cfg.kb, dir, a.type, 0.25);
    p.gainEnergy(a.cfg.energy);
    landed = true;
  }

  if (landed) {
    g.hitstop = Math.max(g.hitstop, a.cfg.hitstop);
    addShake(g, a.cfg.shake);
    if (a.type === 'slash') Sfx.hit(); else Sfx.kickHit();
  }
}

function hitEnemy(g, e, dmg, kb, dir, kind, staggerT) {
  const killed = e.takeHit(dmg, kb, dir, staggerT);
  g.comboHits++;
  g.bestMult = Math.max(g.bestMult, comboMult(g));

  const hx = e.x - dir * e.w * 0.2, hy = e.y - e.h * 0.62;
  fxBurst(g, hx, hy, {
    n: kind === 'kick' ? 5 : 12, colors: e.T.blood,
    angle: dir > 0 ? -0.3 : Math.PI + 0.3, spread: 1.6,
    speed: [80, 300], life: [0.35, 0.7], size: [1.5, 3.2], grav: 800,
  });
  fxSparks(g, hx, hy, dir, undefined, kind === 'kick' ? 4 : 7);
  fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, String(Math.round(dmg)),
    kind === 'whirl' ? '#ffcf6a' : kind === 'kick' ? '#d8c8b0' : '#fff2dc',
    kind === 'slash' ? 19 : 15, 0.7);

  if (killed) killEnemy(g, e);
}

function killEnemy(g, e) {
  if (e.dead) return;
  e.dead = true;
  e.hasToken = false;
  const pts = Math.round(e.T.score * (1 + 0.1 * g.wave) * comboMult(g) * (e.elite ? 2 : 1));
  g.score += pts;
  g.kills++;
  fxText(g, e.x, e.y - e.h - 36, '+' + pts, '#ffb35a', e.elite ? 24 : 18, 1.2);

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

  if (e.elite) {
    addShake(g, 10);
    fxText(g, e.x, e.y - e.h - 64, tr('fx.championSlain'), '#ffd34a', 20, 1.6);
  }
}

function whirlHit(g, p) {
  const cy = p.y - 40;
  let any = false;
  for (const e of g.enemies) {
    if (e.dead || e.state === 'spawn') continue;
    const dx = e.x - p.x, dy = (e.y - e.h / 2) - cy;
    if (Math.abs(dx) - e.w / 2 > WHIRL.radius || Math.abs(dy) > WHIRL.radius) continue;
    if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 1.5);
    hitEnemy(g, e, WHIRL.dmg, WHIRL.kb, dx >= 0 ? 1 : -1, 'whirl', 0.35);
    any = true;
  }
  if (any) {
    g.hitstop = Math.max(g.hitstop, 0.035);
    addShake(g, 6);
    Sfx.hit();
  }
}

// Ergebnis: 'ignored' | 'blocked' | 'perfect' | 'hit'
function damagePlayer(g, amount, srcX, opts = {}) {
  const p = g.player;
  if (p.dead || p.invuln > 0 || p.whirl) return 'ignored';
  if (p.dodgeInvuln) {
    // durch die Rolle ausgewichen (auch unblockbaren Hieben)
    if (!p.dodge.dodged) {
      p.dodge.dodged = true;
      fxText(g, p.x, p.y - 80, tr('fx.dodged'), '#c8e8b8', 13, 0.7);
    }
    return 'ignored';
  }

  const fromDir = srcX >= p.x ? 1 : -1;
  const frontal = fromDir === p.facing;
  const hx = p.x + p.facing * 22, hy = p.y - 50;
  let guardBroken = false;

  if (p.blocking && frontal && !opts.unblockable) {
    if (p.blockTime <= PLAYER.perfectWindow) {
      // perfekter Block: kein Schaden, Energie, Gegner taumelt
      Sfx.perfectBlock();
      fxText(g, p.x, p.y - 110, tr('fx.perfect'), '#ffffff', 20, 0.9);
      fxSparks(g, hx, hy, p.facing, ['#ffffff', '#dfe8ff', '#a8c4ff'], 18);
      p.gainEnergy(ENERGY.perfectBlock);
      p.perfectFlash = 0.3;
      g.score += 25;
      g.perfectBlocks++;
      g.hitstop = Math.max(g.hitstop, 0.06);
      addShake(g, 3);
      if (opts.attacker && !opts.attacker.dead) opts.attacker.stagger(0.7);
      return 'perfect';
    }
    if (p.spendStamina(STAMINA.cost)) {
      const chip = Math.max(1, Math.round(amount * (1 - PLAYER.blockReduce)));
      p.hp -= chip;
      p.blockFlash = 0.18;
      Sfx.block();
      fxSparks(g, hx, hy, p.facing, ['#b8cfff', '#ffffff', '#7f9fd8'], 9);
      fxText(g, p.x, p.y - 100, tr('fx.block', { n: chip }), '#9fb4d8', 13, 0.7);
      addShake(g, 2);
      if (p.hp <= 0) playerDie(g);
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

  // voller Treffer
  p.hp -= amount;
  p.invuln = PLAYER.invuln;
  p.hurtT = 0.25;
  p.kbVx = -fromDir * (guardBroken ? 380 : 320);
  if (p.onGround) p.vy = -180;
  p.attack = null; p.buffer = null; p.blocking = false; p.dodge = null;
  g.comboHits = 0;
  g.waveDamaged = true;
  g.hurtFlash = 0.45;
  addShake(g, opts.unblockable ? 12 : 8);
  Sfx.playerHurt();
  fxBurst(g, p.x, p.y - 50, { n: 12, colors: ['#a01818', '#701010', '#c02a2a'], angle: fromDir > 0 ? Math.PI + 0.3 : -0.3, spread: 1.6, speed: [80, 260], life: [0.35, 0.7], grav: 800 });
  fxText(g, p.x, p.y - 100, '−' + amount, '#ff5a4a', 20, 0.9);
  if (p.hp <= 0) playerDie(g);
  return 'hit';
}

function playerDie(g) {
  const p = g.player;
  if (p.dead) return;
  p.hp = 0;
  p.dead = true; p.deadT = 0;
  p.attack = null; p.whirl = null; p.blocking = false; p.crouching = false; p.dodge = null;
  for (const e of g.enemies) e.hasToken = false;
  g.deathT = 0;
  addShake(g, 12);
  Sfx.gameOver();
}
