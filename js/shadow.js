'use strict';

/* =========================================================
   Der Schattenbarbar (Baals Traum, nur Albtraum)
   Baal träumt von dem, der ihn zweimal erschlagen hat: ein schwarzes Abbild des gewählten Barbaren.
   Gleiche Bilder, gleiche Angriffe (heroAttack – Korvan schnell, Grakhul schwer, nur etwas länger angekündigt),
   Block mit perfektem Block, Ausweichrolle, im Höllengemäuer und an Baals Seite auch der Wirbel in der Form seines
   Vorbilds (heroWhirl: Klingensturm bzw. Schlachtmühle mit Endschlag). Er springt nie.
   Riposte (Korvan) und der zweite Axthieb in Folge (Grakhul) brechen seinen Block wie ein Tritt; bei Vesh'kar sickert
   das Fluchmal durch den Block, und das letzte Mal bricht ihn. Sein eigener Stab zeichnet den Barbaren (Schattenfluch),
   sein Seelensog zieht ihn heran. Der Schatten der Rhazka schlägt doppelt (ein voller Treffer lässt bluten) und bohrt
   sich mit dem Reißwirbel quer durch die Arena – darüberspringen oder durchrollen; ihren Block bricht nur der Tritt.
   Er kämpft außerhalb des Angriffsdirektors (eigenes, festes Token) und liest den Barbaren immer mit den
   Albtraum-Werten der Gegner-KI: sitzt einen Block aus und bricht ihn mit dem Tritt, setzt nach der Rolle nach,
   passt die Landung ab. Nach einem vollen Treffer am Barbaren (Atempause) tritt er zurück und hebt die Klinge zum Gruß.
   Konter: ein Tritt bricht seinen Block wie bei einem Schildträger; nach seinem Angriff ist er lange offen.
   Werte: SHADOW in js/config.js · Auftritt: shadowDue in js/game.js · Zeichnung: drawShadow in js/render.js

   Schattentribunal (ab v0.9.4, Blutadel §3.3; ab Hart, im Abstieg ab Kreis II): einmal je Durchgang eine reine
   Schattenwelle mit den drei ANDEREN Barbaren (o.hero), in zufälliger Folge, höchstens zwei zugleich (tribunalTick).
   Sie teilen sich ein Token: immer greift nur einer an, der andere hält Abstand. Asche-Regel (Hart, Asche-Kreise):
   eigenes Ereignis in Abschnittswelle 3 oder 4 zu 30 % je Reich, sicher im Höllengemäuer, KI der Stufe (tierAI).
   Traum-Regel (Albtraum, Traum- und Misch-Kreise): tritt zu 30 % an die Stelle des gewöhnlichen Schattens eines
   Reichs, sicher im Höllengemäuer, Albtraum-KI. Lohn: Gold je Schatten, 3.000 Punkte, eine seltene Segenswahl.
   ========================================================= */

class Shadow extends Enemy {
  // o.realm = Reich, dessen Schildträger Leben und Schaden vorgibt; o.whirl = mit Wirbel; o.hpMul = Faktor aufs Leben;
  // o.hero = Vorbild (sonst der gewählte Barbar), o.ai = Gegner-KI (sonst Albtraum), o.tribunal = Schatten des Tribunals
  constructor(x, D, o = {}) {
    super('shadow', x, D, {});
    const S = SHADOW, hero = isHeroId(o.hero) ? o.hero : g.player.hero;
    this.duelist = true;
    this.tribunal = !!o.tribunal;
    this.ai = o.ai || aiOf(NG_MAX);
    this.hero = hero;
    this.def = HEROES[heroId(hero)];
    const ref = ENEMY_TYPES[BIOME[o.realm || biomeFor(Math.max(1, g.wave)).id].roster.guard];
    // Blutmaß (js/might.js): Schatten sind Sondergegner, nur der halbe Überschuss
    this.maxHp = this.hp = Math.round(ref.hp * D.hp * S.hp * (o.hpMul || 1) * Might.cut(D, 'hp'));
    const base = ref.dmg * D.dmg * S.dmg * Might.cut(D, 'dmg');
    // Hieb und Tritt mit den Zeiten des Barbaren – etwas länger angekündigt, länger offen danach
    this.cfg = {};
    for (const type of ['slash', 'kick']) {
      const h = heroAttack(hero, type);
      this.cfg[type] = { ...h, windup: h.windup + S.tell, recovery: h.recovery * S.recovery,
        dmg: Math.round(type === 'slash' ? base * (h.dmg / ATTACKS.slash.dmg) : base * S.kick) };
    }
    // Wirbel in der Form des Vorbilds; Schaden je Treffer im Verhältnis zum Standard-Wirbel
    this.W = heroWhirl(hero);
    this.whirlDmg = Math.round(base * S.whirl * (this.W.dmg / WHIRL.dmg));
    this.finDmg = this.W.finisher ? Math.round(base * S.whirl * (this.W.finisher.dmg / WHIRL.dmg)) : 0;
    this.whirlOn = !!o.whirl;
    this.speed = PLAYER.speed * S.speed * Math.min(1.1, D.speed);
    // dieselben Felder wie der Barbar – die Zeichnung (playerFrame in js/render.js) liest sie
    this.attack = null; this.blocking = false; this.blockTime = 0; this.dodge = null; this.whirl = null;
    this.hurtT = 0; this.runPhase = 0; this.onGround = true; this.flipT = 0; this.smash = null; this.crouching = false;
    this.perfectFlash = 0; this.blockFlash = 0;
    this.guardT = 0;           // Restzeit des Blocks
    this.readA = null;         // zuletzt gelesener Angriff des Barbaren (je Angriff eine Entscheidung)
    this.riposte = false;      // nach einem perfekten Block: sofortiger, schneller Gegenhieb
    this.rollCd = 0;
    this.whirlT = S.whirlFirst;
    this.hitsN = 0; this.hitsT = 0;   // Trefferfolge – nach SHADOW.escape Treffern rollt er heraus
    this.saluted = false;      // Gruß in der laufenden Atempause schon gezeigt
    this.state = 'spawn'; this.t = S.rise;
    this.cooldown = 0.4;
  }

  // unberührbar: beim Erscheinen, mitten in der Rolle und im Wirbel (wie der Barbar)
  get ghost() {
    return this.state === 'spawn' || !!this.whirl || (!!this.dodge && this.dodge.t >= DODGE.iStart && this.dodge.t <= DODGE.iEnd);
  }
  shieldUp() { return false; }

  // Reichweite eines Angriffs von Körpermitte zu Körpermitte (wie playerAttackBox)
  reachOf(type, p) { return this.w / 2 + this.cfg[type].reach + p.w / 2 - 8; }

  stagger(t) {
    super.stagger(t);
    this.attack = null; this.whirl = null; this.dodge = null;
    this.blocking = false; this.riposte = false;
    this.hurtT = Math.min(t, 0.3);
  }

  takeHit(dmg, kb, dir, staggerT, kind) {
    this.hitsN++; this.hitsT = 1.2;
    return super.takeHit(dmg, kb, dir, staggerT, kind);
  }

  /* Treffer des Barbaren auf den gehobenen Block (playerAttack in js/combat.js):
     'blocked' = abgewehrt, 'broken' = der Tritt bricht die Deckung, null = kein Block (gewöhnlicher Treffer) */
  parry(g, p, a) {
    if (!this.blocking || (p.x >= this.x ? 1 : -1) !== this.facing) return null;
    const sx = this.x + this.facing * 18, sy = this.y - 50;
    // Vesh'kar: das letzte Fluchmal bricht die Deckung (der Fluch zerbirst dann im Hieb, hitEnemy in js/combat.js)
    const hexBreak = a.type === 'slash' && p.perk('curse') && (this.hex ? this.hex.n : 0) >= HEX.max - 1;
    if (a.type === 'kick' || a.riposte || hexBreak || cleaveCount(g, this, p)) {
      this.cleaveN = 0;
      this.blocking = false; this.state = 'move'; this.guardT = 0;
      fxSparks(g, sx, sy, p.facing, ['#ffb35a', '#ffffff', '#ff7a2a'], 14);
      fxText(g, this.x, this.y - this.h - 30, tr('fx.guardBreak'), '#ffb35a', 15, 1.1);
      Sfx.shieldBreak();
      Stats.add('guardsBroken');
      return 'broken';
    }
    if (this.blockTime <= SHADOW.perfect) {
      // perfekter Block: der Barbar taumelt kurz, der Schatten kontert sofort
      this.perfectFlash = 0.3;
      Sfx.perfectBlock();
      fxSparks(g, sx, sy, -p.facing, ['#ffffff', '#ff6a6a', '#8a0a14'], 18);
      fxText(g, this.x, this.y - this.h - 30, tr('fx.perfect'), '#ff8a8a', 16, 0.9);
      p.attack = null; p.buffer = null;
      p.landT = Math.max(p.landT, SHADOW.daze); p.hurtT = Math.max(p.hurtT, SHADOW.daze);
      p.kbVx = (p.x >= this.x ? 1 : -1) * 200;
      this.riposte = true;
      this.guardT = Math.min(this.guardT, 0.05);
      g.hitstop = Math.max(g.hitstop, 0.06);
      addShake(g, 3);
    } else {
      this.blockFlash = 0.18;
      this.kbVx = -this.facing * 140;
      Sfx.block();
      fxSparks(g, sx, sy, -p.facing, ['#ff9a9a', '#ffffff', '#a02030'], 9);
      g.hitstop = Math.max(g.hitstop, 0.03);
      addShake(g, 2);
    }
    if (a.type === 'slash' && p.perk('curse')) hexMark(g, this, p.facing);   // das Mal sickert durch den Block
    return 'blocked';
  }

  update(dt, g) {
    if (this.dead) return;
    const S = SHADOW;
    this.animT += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.perfectFlash = Math.max(0, this.perfectFlash - dt);
    this.blockFlash = Math.max(0, this.blockFlash - dt);
    this.rollCd = Math.max(0, this.rollCd - dt);
    if (this.whirlOn) this.whirlT -= dt;
    if (this.hitsT > 0) { this.hitsT -= dt; if (this.hitsT <= 0) this.hitsN = 0; }
    if (this.hex) { this.hex.pop = Math.max(0, this.hex.pop - dt); if ((this.hex.t -= dt) <= 0) this.hex = null; }
    if (this.bleed) { bleedTick(g, this, dt); if (this.dead) return; }
    if (g.reliefT <= 0) this.saluted = false;
    this.hpShowT = 1;            // Lebensleiste immer sichtbar (wie bei Champions)

    const p = g.player;
    const dx = p.x - this.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;

    switch (this.state) {
      case 'spawn':
        this.t -= dt;
        this.spawnAlpha = clamp(1 - this.t / S.rise, 0, 1);
        this.facing = dir; this.vx = 0;
        if (this.t <= 0) { this.state = 'move'; this.spawnAlpha = 1; }
        break;
      case 'move':
        this.facing = dir;
        this.think(g, p, dist, dir, dt);
        break;
      case 'windup':
      case 'attack':
        this.updateAttack(g, p, dt, dir);
        break;
      case 'block':
        this.vx = 0;
        this.facing = dir;
        this.blockTime += dt;
        this.blocking = this.blockTime >= 0;   // hebt den Block mit kurzer Verzögerung (je Angriff gewürfelt)
        this.guardT -= dt;
        // hält, solange der gelesene Angriff noch trifft
        if (this.guardT <= 0 && !(p.attack && p.attack.t < p.attack.cfg.windup + p.attack.cfg.active)) {
          this.blocking = false; this.state = 'move';
          if (!this.riposte) this.cooldown = Math.min(this.cooldown, 0.15);
        }
        break;
      case 'roll': {
        const d = this.dodge, q = Math.min(1, d.t / DODGE.dur);
        d.t += dt;
        this.vx = d.dir * DODGE.speed * lerp(1.15, 0.55, q);
        d.ghostT -= dt;
        if (d.ghostT <= 0) {
          d.ghostT = 0.045;
          d.trail.push({ x: this.x, y: this.y, q });
          if (d.trail.length > 3) d.trail.shift();
        }
        if (d.t >= DODGE.dur) {
          this.dodge = null; this.state = 'move';
          this.cooldown = Math.min(this.cooldown, 0.12);   // aus der Rolle heraus gleich zuschlagen
        }
        break;
      }
      case 'whirl': {
        const w = this.whirl, W = this.W;
        const near = () => Math.abs(p.x - this.x) < W.radius + p.w / 2 && Math.abs((p.y - 40) - (this.y - 40)) < W.radius;
        const span = whirlSpan(W);
        w.t += dt;
        this.vx = dir * this.pace * W.move;
        // Reißwirbel: in der Startrichtung quer durch die Arena, an der Wand dreht er aus; trifft höchstens perFoe-mal
        if (W.drill) {
          const wall = (w.dir > 0 && this.x >= Arena.r - 21) || (w.dir < 0 && this.x <= Arena.l + 21);
          this.vx = wall ? 0 : w.dir * DRILL.dist / W.duration;
        }
        while (w.idx < W.hits && w.t >= ((w.idx + 0.5) * span) / W.hits) {
          w.idx++;
          if (W.drill) {       // Reißwirbel: trifft den Barbaren höchstens DRILL.perFoe-mal, nicht wenn er darüber springt
            if ((w.n || 0) < DRILL.perFoe && Math.abs(p.x - this.x) < W.radius + p.w / 2 && p.y > this.y - 70
                && damagePlayer(g, this.whirlDmg, this.x, { unblockable: true, attacker: this }) !== 'ignored') w.n = (w.n || 0) + 1;
            continue;
          }
          if (near()) {
            const res = damagePlayer(g, this.whirlDmg, this.x, { unblockable: true, attacker: this });
            // Seelensog: reißt den Barbaren an sich heran – herausrollen
            if (W.pull && res !== 'ignored') p.kbVx = Math.sign(this.x - p.x) * Math.max(0, Math.abs(this.x - p.x) - (this.w + p.w) / 2 - VORTEX.gap) * 9;
          }
        }
        // Endschlag der Schlachtmühle: herausrollen oder darüberspringen
        if (W.finisher && !w.fin && w.t >= W.duration * W.finisher.at) {
          w.fin = true;
          g.rings.push({ x: this.x, t: 0, dur: 0.3, r: W.radius });
          addShake(g, 8);
          Sfx.smash();
          if (near()) damagePlayer(g, this.finDmg, this.x, { unblockable: true, attacker: this, push: 420 });
          // der Schatten Grakhuls: sein Endschlag läutet die Totenglocke und löst das Katapult aus (Albtraum, js/arena.js)
          if (propFoes(g)) for (const o of g.props) {
            if (o.dead || Math.abs(o.x - this.x) - propW(o) / 2 > W.radius) continue;
            if (o.id === 'bell' && !(o.ringT > 0)) bellRing(g, o);
            else if (o.id === 'catapult' && !o.fired) catapultFire(g, o, o.x >= this.x ? 1 : -1);
          }
        }
        if (w.t >= W.duration) { this.whirl = null; this.state = 'move'; this.cooldown = 0.8; this.whirlT = S.whirlCd; }
        break;
      }
      case 'salute':
        // Atempause: einen Schritt zurück, die Klinge zum Gruß gehoben
        this.t -= dt;
        this.facing = dir;
        this.vx = this.t > S.salute * 0.45 ? -dir * this.pace * 0.5 : 0;
        if (this.t <= 0) { this.state = 'move'; this.cooldown = Math.max(this.cooldown, 0.3); }
        break;
      case 'stagger':
        this.vx = 0;
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'move'; this.stunned = false;
          this.cooldown = Math.max(this.cooldown, 0.2);
          // eine Trefferfolge schüttelt er ab: er rollt heraus
          if (this.hitsN >= S.escape && !p.dead) { this.hitsN = 0; this.tryRoll(g, -dir); }
        }
        break;
      default:
        this.state = 'move';
    }

    if (this.onGround && Math.abs(this.vx) > 1 && this.state === 'move') this.runPhase += Math.abs(this.vx) * dt * 0.045;

    // Physik wie die übrigen Gegner (er springt nie)
    this.vy += 1900 * dt;
    this.x += (this.vx + this.kbVx) * dt;
    this.y += this.vy * dt;
    this.kbVx *= Math.max(0, 1 - 8 * dt);
    if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
    this.x = clamp(this.x, Arena.l + 20, Arena.r - 20);
  }

  think(g, p, dist, dir, dt) {
    const S = SHADOW, A = this.ai;
    if (p.dead) { this.vx = 0; return; }
    // Tribunal: ein gemeinsames Token – greift ein anderer Schatten gerade an, wartet dieser
    const mate = this.tribunal ? g.enemies.find((o) => o !== this && !o.dead && o.tribunal && (o.attack || o.whirl)) : null;

    // 1. ausweichen: Wirbel oder Erdspalter des Barbaren
    if ((p.whirl && dist < p.whirlRadius + 50)
        || (p.smash && p.smash.phase !== 'land' && dist < p.smashCfg.radius * p.mods.smashRadius + 30)) {
      if (this.tryRoll(g, -dir)) return;
    }
    // 2. Atempause nach einem vollen Treffer am Barbaren: zurücktreten und grüßen
    if (g.reliefT > 0 && !this.saluted) {
      this.saluted = true;
      this.state = 'salute'; this.t = S.salute; this.riposte = false;
      Deeds.on('salute');   // Geheimnis „Ein Gruß aus dem Traum“
      return;
    }
    // 3. den Angriff des Barbaren lesen – je Angriff eine Entscheidung: blocken, ausrollen oder den Treffer nehmen
    const pa = p.attack;
    if (pa && pa !== this.readA && p.facing === -dir && pa.t < pa.cfg.windup + pa.cfg.active
        && dist < this.w / 2 + pa.cfg.reach + p.w / 2 + 30) {
      this.readA = pa;
      const r = Math.random();
      if (r < S.block) {
        // so gehoben, dass der Block beim Treffer mal frisch (perfekt), mal schon länger steht
        const delay = Math.max(0, pa.cfg.windup - pa.t - rand(0.04, 0.32));
        this.state = 'block'; this.blockTime = -delay; this.blocking = false;
        this.guardT = S.guard + delay;
        this.vx = 0;
        return;
      }
      if (r < S.block + S.roll && this.tryRoll(g, Math.random() < 0.5 ? dir : -dir)) return;
    }
    // 4. Wirbel (Höllengemäuer und Baal)
    if (!mate && this.whirlOn && this.whirlT <= 0 && dist < S.whirlReach && p.onGround) {
      this.startAttack(g, 'whirl');
      return;
    }

    // Lücken: gerade aus der Rolle, in der Erholphase eines Angriffs, gebunden nach der Landung
    const recovering = pa && pa.t >= pa.cfg.windup + pa.cfg.active;
    const opening = p.rollEndT > 0 || recovering || p.landT > 0;
    const quick = this.riposte || opening;
    // Block aussitzen: hält der Barbar die Deckung gegen ihn, wartet er – dann bricht sie ein Tritt
    const guarded = p.blocking && p.facing === -dir && p.blockTime > READ.blockHold;
    if (guarded) {
      if (this.blockWait === null) this.blockWait = rand(A.wait[0], A.wait[1]);
      this.blockWait = Math.max(0, this.blockWait - dt);
    } else this.blockWait = null;
    const type = guarded ? 'kick' : Math.random() < S.kickMix ? 'kick' : 'slash';
    const reach = this.reachOf(guarded ? 'kick' : 'slash', p);
    // Landung abpassen: der Hieb trifft, wenn der Barbar aufkommt
    let airWait = false;
    if (!p.onGround && !p.smash) {
      const c = this.cfg.slash, tl = p.landIn(), landX = p.x + p.vx * tl;
      airWait = tl > c.windup + c.active / 2 || Math.abs(landX - this.x) > reach + 4;
    }

    // Abstand: zwischen zwei Angriffen knapp außer Reichweite, sonst heran – in eine Lücke schneller
    const ready = !mate && (this.cooldown <= 0 || quick);
    // der wartende Schatten steht nicht im Rücken des angreifenden (gleiche Seite, zu dicht): weiter zurück
    const crowd = mate && (mate.x >= p.x) === (this.x >= p.x) && Math.abs(mate.x - this.x) < 50 ? 60 : 0;
    const want = ready ? reach - 10 : reach + S.space + crowd;
    if (dist > want + 8) this.vx = dir * this.pace * (quick ? S.dash : 1);
    else if (!ready && dist < want - 30) this.vx = -dir * this.pace * 0.6;
    else this.vx = 0;

    if (ready && dist <= reach && !airWait && (!guarded || this.blockWait <= 0)) {
      this.startAttack(g, type, quick ? S.quick : 1);
    }
  }

  // Rolle in Richtung d; nicht, wenn sie an den Rand führte oder noch abklingt
  tryRoll(g, d) {
    if (this.rollCd > 0) return false;
    const to = this.x + d * 170;
    if (to < Arena.l + 40 || to > Arena.r - 40) {
      d = -d;
      const back = this.x + d * 170;
      if (back < Arena.l + 40 || back > Arena.r - 40) return false;
    }
    this.state = 'roll';
    this.dodge = { t: 0, dir: d, trail: [], ghostT: 0 };
    this.facing = d;
    this.blocking = false; this.attack = null; this.riposte = false;
    this.rollCd = SHADOW.rollCd;
    Sfx.dodge();
    fxBurst(g, this.x - d * 10, GROUND_Y, { n: 8, colors: ['#1a1018', '#2a1a24', '#5a0a1a'], angle: d > 0 ? Math.PI + 0.4 : -0.4, spread: 1.2, speed: [40, 130], life: [0.25, 0.5], grav: 200 });
    return true;
  }

  // type: 'slash' | 'kick' | 'whirl'; k = Faktor auf das Ausholen (Gegenhieb, Lücke)
  startAttack(g, type, k = 1) {
    this.riposte = false;
    this.blockWait = null;
    this.vx = 0;
    if (type === 'whirl') {
      this.attack = { type, t: 0, cfg: { windup: SHADOW.whirlTell, active: 0, recovery: 0 }, hit: false };
      this.unblockable = true;
    } else {
      const c = this.cfg[type];
      this.attack = { type, t: 0, cfg: { ...c, windup: c.windup * k }, hit: false, swung: false };
      this.unblockable = false;
    }
    this.state = 'windup';
    this.windupDur = this.attack.cfg.windup;
    this.t = this.windupDur;
    Sfx.enemyWindup(this.unblockable);
  }

  updateAttack(g, p, dt, dir) {
    const a = this.attack, c = a.cfg;
    a.t += dt;
    this.vx = 0;
    if (a.t < c.windup) { this.state = 'windup'; this.t = c.windup - a.t; return; }
    if (a.type === 'whirl') {
      // aus dem Ausholen in den Wirbel
      this.attack = null; this.unblockable = false;
      this.whirl = { t: 0, idx: 0, fin: false, cfg: this.W, dir: this.facing };
      this.state = 'whirl';
      if (this.W.pull) Sfx.vortex(); else if (this.W.drill) Sfx.drill(); else Sfx.whirl();
      addShake(g, 4);
      return;
    }
    this.state = 'attack';
    if (!a.swung) {
      a.swung = true;
      if (a.type === 'slash') Sfx[this.def.sfx.swing](); else Sfx.kickWhoosh();
    }
    // Doppelschnitt (Schatten der Rhazka): der zweite Schnitt darf noch einmal treffen
    if (c.cuts > 1 && a.t < c.windup + c.active) {
      const k = Math.min(c.cuts - 1, Math.floor(((a.t - c.windup) / c.active) * c.cuts));
      if (k > (a.cut || 0)) { a.cut = k; a.hit = false; Sfx[this.def.sfx.swing](k); }
    }
    if (a.t < c.windup + c.active) {
      if (a.type === 'slash') this.vx = this.facing * 70;   // kleiner Ausfallschritt wie beim Barbaren
      if (a.type === 'kick' && propFoes(g)) { a.byShadow = true; propKick(g, playerAttackBox(this, a), this.facing, a); }   // tritt Säulen und Fässer (js/arena.js)
      if (!a.hit && !p.dead && aabb(playerAttackBox(this, a), p.hurtbox())) {
        a.hit = true;
        const o = { attacker: this };
        // sein Tritt gegen einen Blockenden zehrt an der Ausdauer und lässt kurz taumeln (wie der Schildstoß)
        if (a.type === 'kick') Object.assign(o, { stamina: SHADOW.kickStamina, push: c.kb, daze: SHADOW.kickDaze });
        const res = damagePlayer(g, c.dmg, this.x, o);
        if (res === 'hit' || res === 'blocked') {
          g.hitstop = Math.max(g.hitstop, c.hitstop);
          if (a.type === 'slash') Sfx[this.def.sfx.hit](); else Sfx.kickHit();
        }
        if (res === 'hit' && a.type === 'slash' && heroPerk(this.hero, 'curse')) shadeMark(g, this);   // Schattenfluch
        // Schattenblut: jeder volle Krallentreffer reißt den Barbaren auf (der zweite Schnitt trifft ihn in der
        // Unverwundbarkeit nach dem ersten nicht mehr – er zählt, wenn der erste abgeblockt wurde)
        if (res === 'hit' && a.type === 'slash' && heroPerk(this.hero, 'bleed')) afflict(g, 'bleed', BLEED.shadeT, BLEED.shade, 'shadow');
      }
    }
    if (a.t >= c.windup + c.active + c.recovery) {
      this.attack = null;
      this.state = 'move';
      this.cooldown = rand(SHADOW.cd[0], SHADOW.cd[1]);
    }
  }
}

/* Schattenfluch (Schatten des Vesh'kar): jeder volle Stabhieb zeichnet den Barbaren, beim HEX.max. Mal zerbirst
   der Fluch – Zusatzschaden (× Kettenpanzer & Co.) und kurzes Taumeln. Male verblassen wie bei den Gegnern. */
function shadeMark(g, s) {
  const p = g.player;
  if (p.dead) return;
  const h = p.shade || (p.shade = { n: 0, t: 0, pop: 0 });
  h.n++; h.t = HEX.fade; h.pop = 0.25;
  if (h.n < HEX.max) { Sfx.hexMark(h.n); return; }
  p.shade = null;
  const n = Math.min(p.hp, Math.max(1, Math.round(s.cfg.slash.dmg * HEX.shade * p.mods.dmgTaken)));
  if (!Dev.god) { Stats.hurt(n); p.hp -= n; p.calmT = 0; g.waveDamaged = true; Deeds.on('hurt', s); }
  p.landT = Math.max(p.landT, HEX.daze); p.hurtT = Math.max(p.hurtT, HEX.daze);
  p.attack = null; p.buffer = null; p.blocking = false;
  fxBurst(g, p.x, p.y - 48, { n: 24, jx: 12, jy: 24, colors: ['#ff6a8a', '#8a1a3a', '#1a0a12', '#c050e0'], angle: -Math.PI / 2, spread: Math.PI * 2, speed: [60, 220], life: [0.25, 0.6], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
  fxText(g, p.x, p.y - 124, tr('fx.shadeBurst'), '#ff8aa8', 16, 1.0);
  if (!Dev.god) fxText(g, p.x, p.y - 100, '−' + fmtInt(n), '#ff5a4a', 20, 0.9);
  g.hurtFlash = 0.35;
  addShake(g, 6);
  Sfx.hexBurst();
  if (p.hp <= 0 && !cheatDeath(g)) playerDie(g);
}

/* ---------- Auftritt ---------- */
const SHADOW_NO_EVENT = { duel: true, bounty: true, fog: true, champions: true, warband: true };
const shadowOn = () => !!runTier().shadow || START_SHADOW > 0;

// Kommt der Schatten in Welle n? Einmal je Reich ab dem zweiten: Abschnittswelle 3 (zur Hälfte) oder 4 – nie zusammen
// mit Duell, Kopfgeld, Nebel oder Champions-Nacht. In Welle 4 weicht ihm ein solches Ereignis (shadowLast, js/game.js
// startWave), damit er in keinem Reich ausfällt. ?shadow=1: schon in der ersten Welle.
function shadowDue(n) {
  if (!shadowOn()) return false;
  const b = biomeFor(n);
  if (g.shadowDone[b.id]) return false;
  if (START_SHADOW > 0 && n === START_WAVE) return true;
  if (b.id === realmOrder()[0] || eventIds(g).some((id) => SHADOW_NO_EVENT[id])) return false;
  const k = n - realmFrom(b);
  return (k === 2 && Math.random() < 0.5) || k >= 3;
}

// letzte Gelegenheit im Reich (Abschnittswelle 4), der Schatten steht noch aus
function shadowLast(n) {
  if (!shadowOn()) return false;
  const b = biomeFor(n);
  if (g.shadowDone[b.id] || b.id === realmOrder()[0]) return false;
  return n - realmFrom(b) >= 3;
}

// Schatten erscheint durch ein schwarzrotes Portal (Welle: aus der Warteschlange, Baal: an seiner Seite)
function spawnShadow(g, x, o = {}) {
  const p = g.player;
  x = clamp(x, Arena.l + 40, Arena.r - 40);
  const e = new Shadow(x, g.diff, { realm: o.realm, hpMul: o.hpMul, hero: o.hero, ai: o.ai, tribunal: o.tribunal,
    whirl: o.whirl || biomeFor(Math.max(1, g.wave)).id === 'hell' });
  e.facing = p.x >= x ? 1 : -1;
  g.enemies.push(e);
  g.portals.push({ x, t: 0, dur: SHADOW.rise + 0.4, h: e.h, dark: true });
  fxBurst(g, x, GROUND_Y - e.h / 2, {
    n: 24, jx: 12, jy: e.h / 2, colors: ['#1a0a12', '#5a0a1a', '#a01a2a', '#0a0408'],
    angle: -Math.PI / 2, spread: 2.5, speed: [10, 70], life: [0.6, 1.2], grav: -40, ground: false,
  });
  const tx = clamp(x, g.cam.x + 160, g.cam.x + VIEW_W - 160);
  // Tribunal: mit dem Namen des fremden Barbaren
  fxText(g, tx, GROUND_Y - e.h - 60, e.tribunal ? tr('fx.shadowOf', { name: tr('hero.' + e.hero + '.name') }) : tr('fx.shadow'), '#ff5a5a', 22, 2.2);
  addShake(g, 5);
  Sfx.shadow();
  return e;
}

// Schatten fällt: Gold wie ein Champion (dropGold), in einer Welle eine zusätzliche Segenswahl
function shadowSlain(g, e) {
  Stats.add('shadows');
  if (!e.tribunal) Deeds.on('shadow', e);   // Ruhmestat „Unberührt vom Schatten“ (e.deedHit) – nur der eigene Schatten
  addShake(g, 10);
  fxText(g, e.x, e.y - e.h - 64, tr('fx.shadowFalls'), '#ff8a8a', 20, 1.8);
  fxBurst(g, e.x, e.y - e.h / 2, { n: 40, jx: e.w / 2, jy: e.h / 2, colors: ['#0a0408', '#1a0a12', '#5a0a1a', '#ff3a3a'], angle: -Math.PI / 2, spread: 2.2, speed: [30, 160], life: [0.6, 1.4], size: [1.5, 3.5], grav: -80, drag: 1.2, ground: false });
  Sfx.shadowFall();
  if (g.stage === 'wave' && !e.tribunal) g.bonusBoon = 'shadow';   // Tribunal: eine seltene Wahl am Ende (tribunalCleared)
}

/* ---------- Schattentribunal ---------- */
const tribunalOn = () => !!runTier().tribunal || START_TRIBUNAL > 0;
// Index in SHADOW.tribunal*: 0 = Asche-Regel (Hart), 1 = Traum-Regel (Albtraum, Traum- und Misch-Kreise)
const tribunalRule = () => (runTier().shadow ? 1 : 0);

// Asche-Regel: zu Beginn eines Reichs festlegen, ob (und in welcher Abschnittswelle) das Tribunal hier kommt
function tribunalPlan(n) {
  const b = biomeFor(n);
  if (n !== realmFrom(b)) return;
  g.tribunalAt = 0;
  if (!tribunalOn() || runTier().shadow || g.tribunalDone || b.id === realmOrder()[0]) return;
  if (b.id === 'hell' || Math.random() < 0.3) g.tribunalAt = n + (Math.random() < 0.5 ? 2 : 3);
}

// Kommt in Welle n das Tribunal? shadow = der gewöhnliche Schatten wäre jetzt dran (shadowDue)
function tribunalDue(n, shadow) {
  if (START_TRIBUNAL > 0 && n === START_WAVE && !g.tribunalDone) return true;
  if (!tribunalOn() || g.tribunalDone) return false;
  const b = biomeFor(n);
  if (b.id === realmOrder()[0]) return false;
  if (runTier().shadow) return shadow && (b.id === 'hell' || Math.random() < 0.3);
  return n === g.tribunalAt;
}

// Warteschlange: die drei anderen Barbaren in zufälliger Folge
function tribunalEntries(g) {
  const list = HERO_IDS.filter((h) => h !== heroId(g.player.hero));
  for (let i = list.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.map((hero) => ({ type: 'shadow', shadow: true, tribunal: true, hero }));
}

// statt spawnNext (js/game.js): höchstens zwei zugleich; der nächste kommt, wenn der stehende angeschlagen ist
// (tribunalJoin) oder nach tribunalJoinT s, steht keiner mehr, nach tribunalGap s
function tribunalTick(g, dt) {
  const T = g.tribunal, S = SHADOW, r = tribunalRule();
  T.since += dt;
  if (!g.queue.length) return;
  const alive = g.enemies.filter((e) => !e.dead && e.tribunal);
  if (alive.length >= 2) return;
  const go = alive.length
    ? alive[0].state !== 'spawn' && (alive[0].hp / alive[0].maxHp <= S.tribunalJoin[r] || T.since >= S.tribunalJoinT[r])
    : T.since >= S.tribunalGap || !T.n;
  if (!go) return;
  T.since = 0; T.n = (T.n || 0) + 1;
  spawnEnemy(g.queue.shift());
}

// Spawn-Optionen eines Tribunal-Schattens (spawnEnemy in js/game.js)
const tribunalOpts = (entry) => ({ hero: entry.hero, tribunal: true, hpMul: SHADOW.tribunalHp[tribunalRule()],
  ai: tribunalRule() ? aiOf(NG_MAX) : tierAI() });

// überstanden (waveCleared, vor dem Räumen von g.event): Zähler, Ruhmestaten, seltene Segenswahl
function tribunalCleared(g) {
  if (!g.tribunal) return;
  Stats.heroAdd('tribunals');
  Stats.add('tribunals');
  Deeds.on('tribunal', { untouched: !g.tribunal.hurt });
  g.bonusBoon = 'tribunal';
  g.tribunal = null;
}
