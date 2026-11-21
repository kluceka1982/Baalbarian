'use strict';

/* =========================================================
   Effekte, Spieler, Gegner, Pfeile
   ========================================================= */

/* ---------- Effekte ---------- */
function fxText(g, x, y, text, color = '#fff', size = 16, life = 0.9) {
  g.texts.push({ x, y, text, color, size, life, max: life, vy: -55 });
}

function fxBurst(g, x, y, o) {
  const n = o.n || 8;
  for (let i = 0; i < n; i++) {
    const a = (o.angle ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
    const sp = rand(o.speed ? o.speed[0] : 60, o.speed ? o.speed[1] : 200);
    const life = rand(o.life ? o.life[0] : 0.3, o.life ? o.life[1] : 0.6);
    g.particles.push({
      x: x + rand(-(o.jx || 0), o.jx || 0),
      y: y + rand(-(o.jy || 0), o.jy || 0),
      vx: Math.cos(a) * sp + (o.vx || 0),
      vy: Math.sin(a) * sp + (o.vy || 0),
      life, max: life,
      size: rand(o.size ? o.size[0] : 1.5, o.size ? o.size[1] : 3),
      color: pick(o.colors),
      grav: o.grav ?? 400,
      drag: o.drag ?? 1.5,
      add: !!o.add,
      ground: o.ground ?? true,
    });
  }
}

function fxSparks(g, x, y, dir, colors = ['#ffffff', '#ffe6b0', '#ffc070'], n = 8) {
  fxBurst(g, x, y, { n, colors, angle: dir > 0 ? 0 : Math.PI, spread: 2.2, speed: [120, 360], life: [0.12, 0.3], size: [1, 2.2], grav: 300, add: true, drag: 3 });
}

function addShake(g, m) { g.shake = Math.max(g.shake, m); }

/* ---------- Spieler: der Barbar ---------- */
class Player {
  constructor() { this.hero = 'sword'; this.reset(); }

  // gewählter Barbar (HEROES in js/config.js) – bleibt über reset() hinweg erhalten
  get def() { return HEROES[heroId(this.hero)]; }

  reset() {
    this.x = ARENA_W / 2; this.y = GROUND_Y;
    this.vx = 0; this.vy = 0; this.kbVx = 0;
    this.facing = 1; this.onGround = true;
    this.w = PLAYER.w;
    this.maxHp = PLAYER.maxHp; this.hp = this.maxHp; this.hpLag = this.maxHp;
    this.energy = 0; this.energyReady = false;
    this.attack = null; this.buffer = null;
    this.blocking = false; this.blockTime = 0; this.blockCd = 0; this.blockFlash = 0; this.perfectFlash = 0;
    this.whirl = null;
    this.stamina = STAMINA.max; this.staminaLag = STAMINA.max; this.staminaFlash = 0;
    this.dodge = null; this.dodgeCd = 0;
    this.invuln = 0; this.hurtT = 0;
    this.crouching = false;
    this.dead = false; this.deadT = 0;
    this.animT = 0; this.runPhase = 0;
    this.mods = newMods();     // Blutsegen dieses Durchlaufs (js/boons.js)
    this.healFlash = 0;        // Lebensleiste blinkt grün nach einer Heilung
    this.maxHpFlash = 0;       // Lebenszahl leuchtet golden, wenn das Maximum steigt
    // Händler (js/shop.js)
    this.gear = {};            // Ware → Anzahl der Käufe
    this.potions = 0; this.phoenix = 0; this.dice = 0;
    this.potionCd = 0; this.potionFlash = 0;
    this.calmT = 0;            // Sekunden seit dem letzten Treffer (Trollblut)
    this.regenAcc = 0; this.regenShown = 0;   // Heilung in ganzen Punkten, Anzeige gebündelt
  }

  get bodyH() { return this.crouching || this.dodge ? PLAYER.crouchH : PLAYER.h; }
  hurtbox() { return { x: this.x - this.w / 2, y: this.y - this.bodyH, w: this.w, h: this.bodyH }; }
  busy() { return !!this.attack || !!this.whirl || !!this.dodge; }
  // unverwundbar mitten in der Rolle
  get dodgeInvuln() { return !!this.dodge && this.dodge.t >= DODGE.iStart && this.dodge.t <= DODGE.iEnd; }

  gainEnergy(n) {
    if (this.whirl || this.dead) return;   // Wirbel lädt sich nicht selbst wieder auf
    this.energy = Math.min(ENERGY.max, this.energy + n * this.mods.energyGain);
  }

  // Ausdauer abziehen; reicht sie nicht, blinkt die Leiste und es passiert nichts
  spendStamina(n) {
    if (this.stamina < n) { this.staminaFlash = 0.45; return false; }
    this.stamina -= n;
    return true;
  }

  update(dt, g) {
    this.animT += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.blockCd = Math.max(0, this.blockCd - dt);
    this.blockFlash = Math.max(0, this.blockFlash - dt);
    this.perfectFlash = Math.max(0, this.perfectFlash - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.staminaFlash = Math.max(0, this.staminaFlash - dt);
    this.healFlash = Math.max(0, this.healFlash - dt);
    this.maxHpFlash = Math.max(0, this.maxHpFlash - dt);
    this.potionCd = Math.max(0, this.potionCd - dt);
    this.potionFlash = Math.max(0, this.potionFlash - dt);
    this.calmT += dt;
    // Trollblut: nach 3 s ohne Treffer langsame Heilung, in ganzen Punkten (eine Zahl je 5 Leben)
    if (this.mods.regen > 0 && !this.dead && this.calmT >= 3 && this.hp < this.maxHp) {
      this.regenAcc += this.mods.regen * dt;
      if (this.regenAcc >= 1) {
        const n = Math.floor(this.regenAcc);
        this.regenAcc -= n;
        this.hp = Math.min(this.maxHp, this.hp + n);
        this.regenShown += n;
        if (this.regenShown >= 5 || this.hp >= this.maxHp) {
          fxText(g, this.x, this.y - 110, tr('wave.heal', { n: fmtInt(this.regenShown) }), '#7ad07a', 12, 0.8);
          this.regenShown = 0;
        }
      }
    }
    if (this.hpLag > this.hp) this.hpLag = Math.max(this.hp, this.hpLag - 35 * dt);
    else this.hpLag = this.hp;
    // regeneriert ständig – nur während der Rolle nicht, damit volle Ausdauer genau 4 Rollen am Stück trägt
    if (!this.dead && !this.dodge) this.stamina = Math.min(STAMINA.max, this.stamina + STAMINA.regen * this.mods.staminaRegen * dt);
    if (this.staminaLag > this.stamina) this.staminaLag = Math.max(this.stamina, this.staminaLag - 60 * dt);
    else this.staminaLag = this.stamina;

    if (this.dead) {
      this.deadT += dt;
      this.vx = 0;
      this.physics(dt);
      return;
    }

    const left = Controls.down('left'), right = Controls.down('right');

    // --- Spezialattacke ---
    if (Controls.pressed('special') && !this.whirl) {
      if (this.energy >= ENERGY.max) this.startWhirl(g);
      else {
        Sfx.denied();
        fxText(g, this.x, this.y - 100, tr('fx.noEnergy'), '#8a7f90', 13, 0.6);
      }
    }

    // --- Heiltrank ---
    if (Controls.pressed('potion')) this.drinkPotion(g);

    // --- Ausweichrolle ---
    if (Controls.pressed('dodge')) this.tryDodge(g, left, right);

    // --- Angriffe (gepuffert) ---
    if (Controls.pressed('slash')) this.buffer = { type: 'slash', t: PLAYER.buffer };
    if (Controls.pressed('kick')) this.buffer = { type: 'kick', t: PLAYER.buffer };

    if (this.dodge) this.updateDodge(dt, g);
    else if (this.whirl) this.updateWhirl(dt, g);
    else if (this.attack) this.updateAttack(dt, g);

    if (!this.busy() && this.buffer && this.blockCd <= 0) {
      this.blocking = false;
      this.startAttack(this.buffer.type, g);
      this.buffer = null;
    }
    if (this.buffer) {
      this.buffer.t -= dt;
      if (this.buffer.t <= 0) this.buffer = null;
    }

    // --- Blocken ---
    const wantBlock = Controls.down('block');
    if (!this.busy() && wantBlock) {
      if (!this.blocking) {
        if (this.blockCd <= 0) { this.blocking = true; this.blockTime = 0; }
      } else this.blockTime += dt;
    } else if (this.blocking) {
      this.blocking = false;
      this.blockCd = PLAYER.blockEndCd;
    }

    // --- Ducken ---
    this.crouching = Controls.down('down') && this.onGround && !this.whirl && !this.dodge;

    // --- Bewegung (in der Rolle bestimmt updateDodge das Tempo) ---
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    if (!this.dodge) {
      let speed = PLAYER.speed * this.mods.speed;
      if (this.attack) speed = 0;
      else if (this.whirl) speed *= 0.5;
      else if (this.blocking) speed *= PLAYER.blockSpeed;
      else if (this.crouching) speed *= PLAYER.crouchSpeed;
      this.vx = move * speed;
      if (move !== 0 && !this.attack && !this.blocking && !this.whirl) this.facing = move;
    }

    // kleiner Ausfallschritt beim Hieb
    if (this.attack && this.attack.type === 'slash') {
      const a = this.attack;
      if (a.t >= a.cfg.windup && a.t < a.cfg.windup + a.cfg.active) this.vx = this.facing * 70;
    }

    if (Controls.pressed('up') && this.onGround && !this.attack && !this.dodge) {
      this.vy = -PLAYER.jumpV;
      this.onGround = false;
      this.crouching = false;
      Sfx.jump();
    }

    if (this.onGround && Math.abs(this.vx) > 1) this.runPhase += Math.abs(this.vx) * dt * 0.045;

    this.physics(dt, g);

    // Energie voll → deutliches Signal
    if (this.energy >= ENERGY.max && !this.energyReady) {
      this.energyReady = true;
      Sfx.energyFull();
      fxText(g, this.x, this.y - 112, tr('fx.whirlReady'), '#ffd34a', 18, 1.3);
    }
  }

  physics(dt, g) {
    const wasAir = !this.onGround;
    this.vy += PLAYER.gravity * dt;
    this.x += (this.vx + this.kbVx) * dt;
    this.y += this.vy * dt;
    this.kbVx *= Math.max(0, 1 - 9 * dt);
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y; this.vy = 0; this.onGround = true;
      if (wasAir && g) {
        Sfx.land();
        fxBurst(g, this.x, GROUND_Y, { n: 6, colors: ['#3a3040', '#4a4050'], angle: -Math.PI / 2, spread: 2.6, speed: [30, 90], life: [0.25, 0.45], grav: 200 });
      }
    } else this.onGround = false;
    this.x = clamp(this.x, 30, ARENA_W - 30);
  }

  // Heiltrank vom Händler: sofortige Heilung, kurze Sperre gegen Doppeldruck
  drinkPotion(g) {
    if (this.potionCd > 0) return;
    if (this.potions <= 0 || this.hp >= this.maxHp) {
      Sfx.denied();
      fxText(g, this.x, this.y - 100, tr(this.potions <= 0 ? 'fx.noPotion' : 'fx.fullHealth'), '#8a7f90', 13, 0.6);
      this.potionCd = 0.3;
      return;
    }
    this.potions--;
    this.potionCd = POTION.cd;
    this.potionFlash = 0.5;
    healPlayer(g, this.maxHp * POTION.heal, 18, 1.2);
    Sfx.potion();
    fxBurst(g, this.x, this.y - 40, { n: 18, jx: 14, jy: 30, colors: ['#7ad07a', '#c8ffb0', '#3a9a3a'], angle: -Math.PI / 2, spread: 1.6, speed: [30, 120], life: [0.4, 0.8], size: [1, 2.4], grav: -60, add: true, ground: false });
  }

  // Werte des Angriffs samt Blutsegen (Schaden, Rückstoß, Schlächterrausch je Kombo-Stufe)
  startAttack(type, g) {
    const m = this.mods, base = heroAttack(this.hero, type);
    const frenzy = 1 + m.frenzy * ((comboMult(g) - 1) / 0.5);
    const cfg = { ...base,
      dmg: Math.round(base.dmg * (type === 'slash' ? m.slashDmg : m.kickDmg) * frenzy),
      kb: base.kb * (type === 'kick' ? m.kickKb : 1) };
    this.attack = { type, t: 0, cfg, hit: new Set(), swung: false };
  }

  updateAttack(dt, g) {
    const a = this.attack, c = a.cfg;
    a.t += dt;
    const aStart = c.windup, aEnd = c.windup + c.active;
    if (a.t >= aStart && !a.swung) {
      a.swung = true;
      if (a.type === 'slash') Sfx[this.def.sfx.swing](); else Sfx.kickWhoosh();
    }
    if (a.t >= aStart && a.t < aEnd) playerAttack(g, this, a);
    if (a.t >= aEnd + c.recovery) this.attack = null;
  }

  // Rolle in Laufrichtung (ohne Richtungstaste in Blickrichtung);
  // aus der Erholphase eines Angriffs heraus erlaubt, nicht aus Ausholen/Treffer
  tryDodge(g, left, right) {
    if (this.dodge || this.whirl || !this.onGround || this.dodgeCd > 0) return;
    if (this.attack && this.attack.t < this.attack.cfg.windup + this.attack.cfg.active) return;
    if (!this.spendStamina(STAMINA.cost * this.mods.rollCost)) {
      Sfx.denied();
      fxText(g, this.x, this.y - 100, tr('fx.noStamina'), '#8a7f90', 13, 0.6);
      return;
    }
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    const dir = move || this.facing;
    this.facing = dir;
    this.dodge = { t: 0, dir, dodged: false, ghostT: 0, trail: [] };
    this.attack = null; this.buffer = null;
    this.blocking = false; this.crouching = false;
    Sfx.dodge();
    fxBurst(g, this.x - dir * 10, GROUND_Y, { n: 8, colors: ['#3a3040', '#4a4050', '#5a5060'], angle: dir > 0 ? Math.PI + 0.4 : -0.4, spread: 1.2, speed: [40, 130], life: [0.25, 0.5], grav: 200 });
  }

  updateDodge(dt, g) {
    const d = this.dodge;
    d.t += dt;
    const q = Math.min(1, d.t / DODGE.dur);
    this.vx = d.dir * DODGE.speed * lerp(1.15, 0.55, q);
    // Nachbilder: letzte Positionen samt Rollfortschritt
    d.ghostT -= dt;
    if (d.ghostT <= 0) {
      d.ghostT = 0.045;
      d.trail.push({ x: this.x, y: this.y, q });
      if (d.trail.length > 3) d.trail.shift();
    }
    if (d.t >= DODGE.dur) {
      this.dodge = null;
      this.dodgeCd = DODGE.cd;
    }
  }

  startWhirl(g) {
    this.whirl = { t: 0, idx: 0, kills: 0 };
    this.energy = 0; this.energyReady = false;
    this.attack = null; this.buffer = null; this.blocking = false; this.dodge = null;
    Sfx.whirl();
    addShake(g, 4);
  }

  updateWhirl(dt, g) {
    const w = this.whirl;
    w.t += dt;
    // Treffer gleichmäßig über die Dauer verteilt (3 → 0,1 / 0,3 / 0,5 s; Sturmwirbel: 4)
    const n = this.mods.whirlHits;
    while (w.idx < n && w.t >= ((w.idx + 0.5) * WHIRL.duration) / n) {
      whirlHit(g, this);
      w.idx++;
    }
    if (w.t >= WHIRL.duration) {
      if (w.kills >= 3) {
        g.score += 200;
        fxText(g, this.x, this.y - 130, tr('fx.multiKill'), '#ffd34a', 18, 1.4);
      }
      this.whirl = null;
    }
  }
}

/* ---------- Gegner ---------- */
class Enemy {
  // D = Kennwerte der Welle (g.diff, ggf. vom Wellen-Ereignis verändert),
  // entry = Eintrag aus buildWave: { elite, hpMul, bounty }
  constructor(type, x, D, entry = {}) {
    const T = ENEMY_TYPES[type];
    const elite = !!entry.elite;
    this.type = type; this.T = T; this.elite = elite;
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0; this.kbVx = 0;
    this.maxHp = Math.round(T.hp * D.hp * (elite ? 1.6 : 1) * (entry.hpMul || 1));
    this.bounty = !!entry.bounty;      // Kopfgeld-Ziel: flieht, greift nie an, entkommt nach BOUNTY.time
    this.bountyT = BOUNTY.time;
    this.leapT = 0;                    // Kopfgeld-Ziel springt über den Barbaren, wenn es in der Ecke sitzt
    this.hp = this.maxHp;
    this.dmg = Math.round(T.dmg * D.dmg * (elite ? 1.25 : 1));
    this.speed = T.speed * D.speed * rand(0.9, 1.1);
    this.scale = elite ? 1.18 : 1;
    this.w = T.w * this.scale; this.h = T.h * this.scale;
    this.facing = -1;
    this.state = 'spawn'; this.t = 0.6;
    this.cooldown = rand(0.3, 0.9);
    this.hasToken = false;
    this.flash = 0; this.shieldBroken = 0; this.hpShowT = 0;
    this.waitDist = rand(150, 240);
    this.attackHit = false; this.unblockable = false;
    this.animT = rand(0, 10);
    this.spawnAlpha = 0;
    this.dead = false;
  }

  hurtbox() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  onScreen(g) { return this.x > g.cam.x + 20 && this.x < g.cam.x + VIEW_W - 20; }

  shieldUp(p) {
    if (!this.T.shield || this.shieldBroken > 0) return false;
    if (this.state === 'windup' || this.state === 'attack' || this.state === 'recover') return false;
    const toPlayer = p.x >= this.x ? 1 : -1;
    return toPlayer === this.facing;
  }

  stagger(t) {
    this.state = 'stagger';
    this.t = t;
    this.vx = 0;
    this.hasToken = false;
  }

  // gibt true zurück, wenn der Gegner stirbt
  takeHit(dmg, kb, dir, staggerT) {
    this.hp -= dmg;
    this.flash = 0.09;
    this.hpShowT = 2.5;
    const armored = this.T.armor && (this.state === 'windup' || this.state === 'attack');
    this.kbVx = dir * kb * this.T.kbResist * (armored ? 0.25 : 1);
    if (this.hp <= 0) return true;
    if (!armored) this.stagger(staggerT);
    return false;
  }

  update(dt, g) {
    this.animT += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.shieldBroken = Math.max(0, this.shieldBroken - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.hpShowT = Math.max(0, this.hpShowT - dt);

    const p = g.player;
    const dx = p.x - this.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;

    // Kopfgeld-Ziel: läuft die Zeit ab, entkommt es durch ein Portal
    this.leapT = Math.max(0, this.leapT - dt);
    if (this.bounty && this.state !== 'spawn' && !p.dead) {
      this.bountyT -= dt;
      if (this.bountyT <= 0) {
        this.dead = true;
        g.portals.push({ x: this.x, t: 0, dur: 1.1, h: this.h });
        fxText(g, this.x, this.y - this.h - 30, tr('fx.bountyEscaped'), '#c8a0e8', 16, 1.6);
        Sfx.merchant();
        return;
      }
    }

    switch (this.state) {
      case 'spawn':
        this.t -= dt;
        this.spawnAlpha = clamp(1 - this.t / 0.6, 0, 1);
        this.facing = dir; this.vx = 0;
        if (this.t <= 0) { this.state = 'move'; this.spawnAlpha = 1; }
        break;
      case 'move':
        this.facing = dir;
        this.think(g, p, dist, dir);
        break;
      case 'windup':
        this.vx = 0;
        this.t -= dt;
        if (this.t <= 0) this.beginAttack(g, p);
        break;
      case 'attack':
        this.t -= dt;
        if (this.T.role === 'lunger' && dist < 24) this.vx = 0;
        this.attackTick(g, p);
        if (this.t <= 0) {
          this.state = 'recover';
          this.t = this.T.recover * eventMod(g, 'recover');
          this.vx = 0;
          this.hasToken = false;
        }
        break;
      case 'recover':
        this.vx = 0;
        this.t -= dt;
        if (this.t <= 0) { this.state = 'move'; this.cooldown = rand(0.5, 1.2); }
        break;
      case 'stagger':
        this.vx = 0;
        this.t -= dt;
        if (this.t <= 0) { this.state = 'move'; this.cooldown = Math.max(this.cooldown, 0.3); }
        break;
    }

    // Physik
    this.vy += 1900 * dt;
    this.x += (this.vx + this.kbVx) * dt;
    this.y += this.vy * dt;
    this.kbVx *= Math.max(0, 1 - 8 * dt);
    if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
    this.x = clamp(this.x, 20, ARENA_W - 20);
  }

  think(g, p, dist, dir) {
    const T = this.T;
    if (p.dead) { this.vx = 0; return; }

    // Kopfgeld-Ziel: flieht; sitzt es in der Ecke, springt es über den Barbaren hinweg
    if (this.bounty) {
      if (this.leapT > 0) return;
      const cornered = (this.x < 60 && dir > 0) || (this.x > ARENA_W - 60 && dir < 0);
      if (cornered && dist < 120 && this.cooldown <= 0 && this.y >= GROUND_Y) {
        this.vx = dir * this.speed * 1.7; this.vy = -620;
        this.leapT = 0.55; this.cooldown = rand(2.5, 3.5);
        Sfx.dodge();
        return;
      }
      this.vx = -dir * this.speed * BOUNTY.flee;
      return;
    }

    if (T.ranged) {
      if (dist > T.preferDist + 40) this.vx = dir * this.speed;
      else if (dist < T.preferDist - 120) this.vx = -dir * this.speed;
      else this.vx = 0;
      if (dist < 620 && this.cooldown <= 0 && this.onScreen(g) && g.takeToken(this)) this.startWindup(g);
      return;
    }

    const engage = T.reach + p.w / 2 - 6;
    if (dist > engage) {
      const canPress = this.hasToken || g.tokensFree() > 0;
      if (canPress || dist > this.waitDist + 20) this.vx = dir * this.speed;
      else if (dist < this.waitDist - 40) this.vx = -dir * this.speed * 0.5;
      else this.vx = Math.sin(this.animT * 2) * this.speed * 0.2;   // lauern
    } else this.vx = 0;

    if (dist <= engage + 4 && this.cooldown <= 0 && g.takeToken(this)) this.startWindup(g);
  }

  startWindup(g) {
    this.state = 'windup';
    this.windupDur = this.T.windup * eventMod(g, 'tempo');   // Blutmond: kürzeres Ausholen
    this.t = this.windupDur;
    this.vx = 0;
    this.unblockable = this.T.role === 'heavy' && Math.random() < g.diff.unblock;
    Sfx.enemyWindup(this.unblockable);
  }

  beginAttack(g, p) {
    this.state = 'attack';
    this.t = this.T.active;
    this.attackHit = false;
    const role = this.T.role;
    if (role === 'lunger') { this.vx = this.facing * 230; this.vy = -200; }
    else if (role === 'guard') this.vx = this.facing * 80;
    else if (role === 'heavy') { addShake(g, 5); Sfx.kickHit(); }
    else if (role === 'ranged') { spawnProjectile(g, this); this.attackHit = true; Sfx.shoot(this.T.proj); }
  }

  attackTick(g, p) {
    if (this.attackHit || p.dead) return;
    const r = this.T.reach * this.scale;
    const box = { x: this.facing > 0 ? this.x : this.x - r, y: this.y - this.h, w: r, h: this.h };
    if (aabb(box, p.hurtbox())) {
      this.attackHit = true;
      damagePlayer(g, this.dmg, this.x, { unblockable: this.unblockable, attacker: this });
    }
  }
}

/* ---------- Geschosse (Pfeil, Gift, Speer, Feuer) ---------- */
function spawnProjectile(g, e) {
  g.arrows.push({
    kind: e.T.proj || 'arrow',
    x: e.x + e.facing * 18,
    y: GROUND_Y - ARROW.height,
    vx: e.facing * ARROW.speed,
    dmg: e.dmg,
    life: 4,
    dead: false,
  });
}
