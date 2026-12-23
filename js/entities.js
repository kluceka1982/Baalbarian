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
      z: 'play',               // Tiefe (MOTE_Z in js/biomes.js); andere setzt nur emitMote
    });
  }
}

function fxSparks(g, x, y, dir, colors = ['#ffffff', '#ffe6b0', '#ffc070'], n = 8) {
  fxBurst(g, x, y, { n, colors, angle: dir > 0 ? 0 : Math.PI, spread: 2.2, speed: [120, 360], life: [0.12, 0.3], size: [1, 2.2], grav: 300, add: true, drag: 3 });
}

function addShake(g, m) { g.shake = Math.max(g.shake, m); Pad.rumble(m); }   // Controller rüttelt mit

/* Bodenspuren (nur Optik, drawMarks in js/render.js): Blut, Brandflecken, Risse. Höchstens max zugleich, die älteste geht
   zuerst; nach life Sekunden sind sie verweht, die letzten fade davon lösen sie sich im Raster auf */
const MARKS = { max: 40, life: 20, fade: 4 };
/** kind: 'blood' | 'burn' | 'crack', x = Mitte, r = halbe Breite (Einheiten), col = Farbe des Blutes */
function addMark(g, kind, x, r, col = null) {
  r = clamp(Math.round(r / 8) * 8, 8, 96);
  // auf einem gleichen, frischen Fleck kein zweiter: er bleibt nur länger liegen
  const same = g.marks.find((m) => m.kind === kind && m.biome === g.biome && Math.abs(m.x - x) < 14 && m.r >= r);
  if (same && kind !== 'blood') { same.at = g.time; return; }
  g.marks = g.marks.filter((m) => g.time - m.at < MARKS.life && m.biome === g.biome);
  g.marks.push({ kind, x, r, col, at: g.time, biome: g.biome, cam: g.cam.x, v: Math.floor(Math.random() * 4), j: kind === 'blood' ? 3 + Math.floor(Math.random() * 9) : 5 });
  if (g.marks.length > MARKS.max) g.marks.shift();
}

/* Wucht schwerer Schläge (nur Optik, beides rechnet allein aus dem Alter): Druckwelle, die durch die Kulisse läuft (js/gl.js,
   nur mit WebGL), und Brocken, die zur Kamera fliegen und unten aus dem Bild fallen (drawDebris in js/render.js) */
const SHOCK = { max: 2, dur: 0.25, r: 300, px: 3 };       // Reichweite (Einheiten), größte Verschiebung (Weltpixel)
const DEBRIS = { max: 8, dur: 0.7, up: [430, 580], side: [60, 300], grav: 2400 };
function addShock(g, x, y = GROUND_Y - 10) {
  g.shocks = g.shocks.filter((s) => g.time - s.at < SHOCK.dur).concat({ x, y, at: g.time }).slice(-SHOCK.max);
}
/** kind: 'stone' | 'wood'. Die Brocken fliegen vom Barbaren weg */
function addDebris(g, x, kind = 'stone') {
  const n = 2 + Math.floor(Math.random() * 3), away = x >= g.player.x ? 1 : -1;
  const add = Array.from({ length: n }, (_, i) => ({ x: x + away * i * 14, vx: away * lerp(...DEBRIS.side, (i + Math.random()) / n), vy: -rand(...DEBRIS.up), kind, v: Math.floor(Math.random() * 4), big: i === 0, at: g.time }));
  g.debris = g.debris.filter((d) => g.time - d.at < DEBRIS.dur).concat(add).slice(-DEBRIS.max);
}

/* Portal, durch das ein Gegner kommt: sein Bild wächst dabei aus der Tiefe nach vorn (fromDepth, drawEnemy in js/render.js) */
function enemyPortal(g, e, o = {}) {
  e.fromDepth = true;
  g.portals.push({ x: e.x, t: 0, dur: 1.1, h: e.h, ...o });
}

/* ---------- Spieler: der Barbar ---------- */
class Player {
  // mx = Meister-Werte des Barbaren (js/mastery.js): bleiben über reset() hinweg, resetRun legt sie fest
  constructor() { this.hero = 'sword'; this.mx = { ...MX_NEUTRAL }; this.reset(); }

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
    this.autoWalk = null;      // per Mausklick zum Händler / Tor: { target, x }
    this.blocking = false; this.blockTime = 0; this.blockCd = 0; this.blockFlash = 0; this.perfectFlash = 0;
    this.whirl = null;
    this.stamina = STAMINA.max; this.staminaLag = STAMINA.max; this.staminaFlash = 0;
    this.staminaGain = 0;      // Ausdauerleiste blinkt grün (perfekter Block gibt Ausdauer zurück)
    this.dodge = null; this.dodgeCd = 0;
    this.rollEndT = 0;         // gerade aus der Rolle: Springer setzen nach (READ.rollWindow)
    this.momentumT = 0;        // Schwung (Blutsegen): der erste Hieb nach der Rolle trifft härter
    this.shadowKickT = 0;      // Schattentritt (Bund-Segen): der erste Tritt nach der Rolle
    this.secondWind = false;   // Zweiter Atem (Bund-Segen): in dieser Welle schon verbraucht
    this.aegis = 0;            // Blutschild (Blutsegen): so viele volle Treffer schluckt er noch in dieser Welle
    this.aegisFlash = 0;
    this.airJumps = 0;         // Doppelsprung schon verbraucht?
    this.jump2Paid = 0;        // für den laufenden Doppelsprung bezahlte Ausdauer (der Erdspalter erstattet sie)
    this.landT = 0;            // Landung aus dem Doppelsprung: so lange kein Angriff, Block, Rolle oder Sprung
    this.flipT = 0;            // Salto des Doppelsprungs (Restzeit)
    this.smash = null;         // Erdspalter: { phase: 'hang' | 'fall' | 'land', t, trail, ghostT }
    this.smashCd = 0;
    this.smashReady = true;    // Erdspalter bereit gemeldet? (beim Start: keine Meldung)
    this.smashReadyT = 0;      // so lange steht die Bereit-Zeile im HUD
    this.riposteT = 0;         // Riposte (Korvan): so lange ist der nächste Hieb eine Riposte
    this.chainN = 0;           // Klingenkette (Korvan): treffende Hiebe in Folge
    this.chainT = 0;           // … so lange darf der nächste Hieb noch anschließen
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
    this.buffs = {};           // Abschnitts-Vorräte bis zum nächsten Händler: warpaint, warhorn, ward
    this.potionCd = 0; this.potionFlash = 0;
    this.calmT = 0;            // Sekunden seit dem letzten Treffer (Trollblut)
    this.regenAcc = 0; this.regenShown = 0;   // Heilung in ganzen Punkten, Anzeige gebündelt
    // Gegner-Eigenheiten (js/traits.js)
    this.slowT = 0;            // Netz der Riesenspinne: langsamer, keine Rolle
    this.chill = null;         // Kälte (Affix Eisig): { t, k } – so lange um den Anteil k langsamer, rollen geht
    this.dot = null;           // Gift oder Brand: { kind, t, dps, acc, shown }
    this.blight = null;        // Fäulnis (Pestdorf): { t, acc, shown, src } – neben Gift und Brand, halbiert die Heilung
    this.frost = null;         // Frost (Frostpass, v0.7.7): { n, t, frozenT } – Stapel bis FROST.max, beim letzten eingefroren
    this.blindT = 0;           // Blendung (Sonnenlegionär): enger Sichtkreis
    this.iceT = 0;             // auf Eis (Eisfläche, Raureif): rutscht nach, längerer Bremsweg
    this.grip = null;          // Würgegriff des Seepockenhünen: { t, by, acc, shown, mash } (updateGrip in js/traits.js)
    this.shade = null;         // Schattenfluch des Schattens von Vesh'kar: { n, t, pop } (shadeMark in js/shadow.js)
    this.rageLv = 0;           // Raserei (Rhazka): zuletzt angezeigte Stufe
  }

  // New Game+: alles Vorläufige zurücksetzen, aber Blutsegen, Lebensmaximum, Ausrüstung
  // und Vorräte behalten (Gold liegt in g.gold). Unbeugsam lädt sich neu auf, wenn gewählt.
  carryOver() {
    const keep = {
      mods: this.mods, maxHp: this.maxHp, gear: this.gear,
      potions: this.potions, phoenix: this.phoenix, dice: this.dice,
    };
    this.reset();
    Object.assign(this, keep);
    if (this.mods.stacks.undying) this.mods.undying = true;
    this.hp = this.maxHp; this.hpLag = this.maxHp;
  }

  // Gift/Brand: Schaden in ganzen Punkten, Anzeige gebündelt; zählt als Treffer für „makellos“
  updateDot(dt, g) {
    const d = this.dot;
    if (!d) return;
    if (Dev.god) { this.dot = null; return; }   // Developer-Modus: Gottmodus – Gift und Brand prallen ab
    d.t -= dt;
    d.acc += d.dps * dt;
    if (d.acc >= 1) {
      const n = Math.floor(d.acc);
      d.acc -= n;
      Stats.hurt(Math.min(n, this.hp));
      this.hp -= n; d.shown += n;
      if (d.src) g.lastFoe = d.src;   // Gift/Brand: Quelle als Todesursache
      this.calmT = 0;
      g.waveDamaged = true;
      Deeds.on('hurt');
      if (Math.random() < 0.6) {
        if (d.kind === 'bleed') fxBurst(g, this.x + rand(-12, 12), this.y - rand(30, 70), { n: 2, colors: ['#a01818', '#701010', '#c02a2a'], angle: Math.PI / 2, spread: 0.5, speed: [10, 40], life: [0.3, 0.6], size: [1.5, 2.5], grav: 600 });
        else fxBurst(g, this.x + rand(-12, 12), this.y - rand(10, 70), { n: 2, colors: d.kind === 'fire' ? ['#ffb35a', '#ff7a2a', '#ff3c14'] : ['#b8ff7a', '#7ac83a', '#d090ff'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 70], life: [0.3, 0.6], size: [1, 2.2], grav: -60, add: d.kind === 'fire', ground: false });
      }
      if (this.hp <= 0 && !cheatDeath(g)) { playerDie(g); this.dot = null; return; }
    }
    if (d.shown >= 3 || (d.t <= 0 && d.shown > 0)) {
      fxText(g, this.x, this.y - 96, '−' + fmtInt(d.shown), d.kind === 'fire' ? '#ffa040' : d.kind === 'bleed' ? '#ff5a4a' : '#b8ff7a', 13, 0.6);
      d.shown = 0;
    }
    if (d.t <= 0) this.dot = null;
  }

  // Fäulnis: 1 Schaden/s (Salamanderhaut: weniger), neben dem Scheiterhaufen brennt sie aus (js/arena.js)
  updateBlight(dt, g) {
    const d = this.blight;
    if (!d) return;
    if (Dev.god) { this.blight = null; return; }
    d.t -= dt;
    d.acc += BLIGHT.dps * this.mods.dotTaken * dt;
    if (Math.random() < dt * 5) fxBurst(g, this.x + rand(-12, 12), this.y - rand(10, 70), { n: 1, colors: ['#9ab04a', '#c8e05a', '#5a7a2a'], angle: -Math.PI / 2, spread: 0.5, speed: [10, 40], life: [0.4, 0.8], size: [1, 2], grav: -30, ground: false });
    if (d.acc >= 1) {
      const n = Math.floor(d.acc);
      d.acc -= n;
      Stats.hurt(Math.min(n, this.hp));
      this.hp -= n; d.shown += n;
      if (d.src) g.lastFoe = d.src;
      this.calmT = 0;
      g.waveDamaged = true;
      Deeds.on('hurt');
      if (this.hp <= 0 && !cheatDeath(g)) { playerDie(g); this.blight = null; return; }
    }
    if (d.shown >= 3 || (d.t <= 0 && d.shown > 0)) {
      fxText(g, this.x, this.y - 96, '−' + fmtInt(d.shown), '#c8e05a', 13, 0.6);
      d.shown = 0;
    }
    if (d.t <= 0) this.blight = null;
  }

  get bodyH() { return this.crouching || this.dodge ? PLAYER.crouchH : PLAYER.h; }
  hurtbox() { return { x: this.x - this.w / 2, y: this.y - this.bodyH, w: this.w, h: this.bodyH }; }
  busy() { return !!this.attack || !!this.whirl || !!this.dodge || !!this.smash || this.landT > 0; }
  // Zeit (s) bis zur Landung bei freiem Fall – 0 am Boden (Gegner passen die Landung ab)
  landIn() {
    if (this.onGround) return 0;
    const h = Math.max(0, GROUND_Y - this.y), vy = this.vy, gr = PLAYER.gravity;
    return (-vy + Math.sqrt(vy * vy + 2 * gr * h)) / gr;
  }
  // im Schweben und Sturz des Erdspalters unverwundbar
  get smashInvuln() { return !!this.smash && this.smash.phase !== 'land'; }
  // Wirbel und Erdspalter des gewählten Barbaren (heroWhirl / heroSmash in js/config.js)
  get whirlCfg() { return heroWhirl(this.hero); }
  get smashCfg() { return heroSmash(this.hero); }
  perk(id) { return heroPerk(this.hero, id); }
  // Treffer des Wirbels: Grundzahl des Barbaren, Sturmwirbel +1
  get whirlHits() { return this.whirlCfg.hits + (this.mods.whirlHits - WHIRL.hits) + this.mx.whirlHits; }
  // Reichweite des Wirbels samt Sturmwirbel und Wirbelkette
  get whirlRadius() { return this.whirlCfg.radius * this.mods.whirlRadius * this.mx.whirlRadius; }
  // Abklingzeit des Erdspalters samt Erdgrollen (Blutsegen)
  get smashCdMax() { return Math.max(SMASH.cdMin, this.smashCfg.cd - this.mods.smashCdCut - this.mx.smashCd); }
  // Faktor auf allen ausgeteilten Schaden: Höllenstahl, Blutpakt, Kriegsbemalung
  // Letztes Gefecht (Blutsegen): angeschlagen trifft alles härter
  get lastStand() { return boonN(this, 'laststand') > 0 && !this.dead && this.hp < this.maxHp * GIFT.laststand.hp; }
  get outMul() { return this.mods.allDmg * this.mx.dmg * (this.buffs.warpaint ? SHOP_BUFF.warpaint : 1) * (this.lastStand ? 1 + GIFT.laststand.mul * boonN(this, 'laststand') : 1); }
  get whirlDmg() { return Math.round(this.whirlCfg.dmg * this.mods.whirlDmg * this.mx.ws * this.outMul); }
  get smashDmg() { return Math.round(this.smashCfg.dmg * this.mods.smashDmg * this.mx.ws * this.outMul); }
  // Raserei (Rhazka): Stufe 0..RAGE.max/RAGE.step nach der Kombo, Faktor aufs Tempo von Hieb, Tritt und Lauf
  // Hetzjagd hebt die Obergrenze; Meisterschaft: höhere Obergrenze (mehr Stufen) und mehr je Stufe
  // Combo-Stufe ungedeckelt (comboMult endet bei ×4 – sonst wäre die Narbe „Entfesselt“ mit Hetzjagd wirkungslos)
  rageStage(g) { return this.perk('rage') && g ? Math.min(Math.round(((boonN(this, 'r_hunt') ? KIN.hunt.rage : RAGE.max) + this.mx.rageMax) / RAGE.step), Math.floor(g.comboHits / 5)) : 0; }
  get rageStep() { return RAGE.step + this.mx.rageStep + this.mods.rageStep; }   // Witterungskraut (Händler)
  rageK(g) { return 1 + this.rageStage(g) * this.rageStep; }
  // unverwundbar mitten in der Rolle
  // Schattenöl (Händler): länger
  get dodgeInvuln() { return !!this.dodge && this.dodge.t >= DODGE.iStart && this.dodge.t <= DODGE.iEnd + (this.buffs.shadowoil ? SHOP_BUFF.shadowoil : 0); }

  gainEnergy(n) {
    if (this.whirl || this.dead) return;   // Wirbel lädt sich nicht selbst wieder auf
    this.energy = Math.min(ENERGY.max, this.energy + n * this.mods.energyGain * this.mx.energy * (this.buffs.ragebrew ? SHOP_BUFF.ragebrew : 1));   // Wutelixier (Händler)
  }

  // Ausdauer abziehen; reicht sie nicht, blinkt die Leiste und es passiert nichts
  spendStamina(n) {
    n *= curseV('brittle');   // Fluch Brüchiger Stahl (Albtraumsegen)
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
    this.rollEndT = Math.max(0, this.rollEndT - dt);
    this.momentumT = Math.max(0, this.momentumT - dt);
    this.shadowKickT = Math.max(0, this.shadowKickT - dt);
    // Zweiter Atem (Bund-Segen): einmal je Welle, sobald das Leben unter die Schwelle fällt
    if (!this.secondWind && !this.dead && this.hp > 0 && this.hp < this.maxHp * BOND.wind.hp && boonN(this, 'b_wind') && g && !vowDry()) {
      this.secondWind = true;
      healPlayer(g, this.maxHp * BOND.wind.heal, 18, 1.2);
      fxText(g, this.x, this.y - 146, tr('fx.secondWind'), '#c8ffb0', 15, 1.2);
      Sfx.potion();
    }
    this.aegisFlash = Math.max(0, this.aegisFlash - dt);
    this.landT = Math.max(0, this.landT - dt);
    this.staminaFlash = Math.max(0, this.staminaFlash - dt);
    this.staminaGain = Math.max(0, this.staminaGain - dt);
    this.healFlash = Math.max(0, this.healFlash - dt);
    this.maxHpFlash = Math.max(0, this.maxHpFlash - dt);
    this.potionCd = Math.max(0, this.potionCd - dt);
    this.potionFlash = Math.max(0, this.potionFlash - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    if (this.chill && (this.chill.t -= dt) <= 0) this.chill = null;
    this.mireT = Math.max(0, (this.mireT || 0) - dt);   // Dornenhecke, Treibsand (js/arena.js)
    this.smashCd = Math.max(0, this.smashCd - dt);
    // Erdspalter wieder bereit → Ton, Fließtext und für kurze Zeit eine HUD-Zeile (wie beim Wirbel)
    this.smashReadyT = Math.max(0, this.smashReadyT - dt);
    if (this.smashCd > 0) this.smashReady = false;
    else if (!this.smashReady) {
      this.smashReady = true;
      if (!this.dead) {
        this.smashReadyT = 3;
        Sfx.smashReady();
        fxText(g, this.x, this.y - 134, tr('fx.smashReady'), '#ffb35a', 18, 1.3);
      }
    }
    this.flipT = Math.max(0, this.flipT - dt);
    this.riposteT = Math.max(0, this.riposteT - dt);
    if (this.shade) { this.shade.pop = Math.max(0, this.shade.pop - dt); if ((this.shade.t -= dt) <= 0) this.shade = null; }
    if (!this.attack && this.chainN > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chainN = 0; }
    // Raserei (Rhazka): jede neue Stufe flammt kurz auf; reißt die Kombo, sinkt sie still auf 0
    if (g && this.perk('rage')) {
      const lv = this.rageStage(g);
      if (lv > this.rageLv && !this.dead) {
        fxText(g, this.x, this.y - 118, tr('fx.rage', { n: fmtInt(Math.round(lv * this.rageStep * 100)) }), '#ff6a5a', 14, 0.9);
        fxBurst(g, this.x, this.y - 50, { n: 12, jx: 12, jy: 24, colors: ['#ff4a3a', '#ff9a6a', '#a8d8ff'], angle: -Math.PI / 2, spread: 1.4, speed: [40, 140], life: [0.25, 0.5], size: [1, 2], grav: -40, add: true, ground: false });
        Sfx.rage(lv);
      }
      this.rageLv = lv;
    }
    this.calmT += dt;
    if (this.holdCd > 0) this.holdCd -= dt;   // Festhalten (Grube, Geisterhand): Schutz vor dem nächsten
    if (!this.dead) this.updateDot(dt, g);
    if (!this.dead) this.updateBlight(dt, g);
    if (!this.dead) updateFrost(g, this, dt);
    this.blindT = Math.max(0, this.blindT - dt);
    this.iceT = Math.max(0, this.iceT - dt);
    // Trollblut: nach 3 s ohne Treffer langsame Heilung, in ganzen Punkten (eine Zahl je 5 Leben)
    if (this.mods.regen > 0 && !this.dead && this.calmT >= WARE.trollCalm && this.hp < this.maxHp && !vowDry()) {
      this.regenAcc += this.mods.regen * healMul(this) * dt;   // Fäulnis: halbe Heilung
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
    // in der Luft kein Nachladen (Dauerspringen kostet), im Bosskampf schon
    if (!this.dead && !this.dodge && (this.onGround || (g && g.boss))) this.stamina = Math.min(STAMINA.max, this.stamina + STAMINA.regen * this.mods.staminaRegen * this.mx.stamina * frostRegen(this) * (this.buffs.ration ? SHOP_BUFF.ration : 1) * dt);   // Eiserne Ration (Händler)
    if (this.staminaLag > this.stamina) this.staminaLag = Math.max(this.stamina, this.staminaLag - 60 * dt);
    else this.staminaLag = this.stamina;

    if (this.dead) {
      this.autoWalk = null;
      this.deadT += dt;
      this.vx = 0;
      this.smash = null;
      this.physics(dt);
      return;
    }

    const left = Controls.down('left'), right = Controls.down('right');

    // Hinlaufen per Mausklick: jede eigene Bewegungs- oder Kampfeingabe übernimmt wieder
    if (this.autoWalk && (Controls.anyDown(['left', 'right', 'down', 'block'])
      || Controls.anyPressed(['up', 'slash', 'kick', 'dodge', 'special', 'smash', 'potion']))) this.autoWalk = null;

    // Würgegriff: Tritt-Hämmern befreit, sonst keine Eingaben außer dem Trank
    if (this.grip) {
      updateGrip(g, this, dt);
      if (this.grip) { if (Controls.pressed('potion')) this.drinkPotion(g); this.vx = 0; this.physics(dt, g); return; }
    }
    // eingefroren (Frost): keine Bewegung, keine Eingaben – ein Treffer sprengt das Eis
    if (this.frost && this.frost.frozenT > 0) {
      this.vx = 0; this.blocking = false; this.crouching = false; this.buffer = null;
      this.attack = null; this.dodge = null;
      this.physics(dt, g);
      return;
    }

    // --- Spezialattacke ---
    if (Controls.pressed('special') && !this.whirl && !this.smash) {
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

    // --- Erdspalter: nach dem Doppelsprung nach unten (oder eigene Taste) ---
    if ((Controls.pressed('down') || Controls.pressed('smash')) && !this.onGround && this.airJumps > 0 && !this.smash && !this.whirl && !this.dodge) this.trySmash(g);

    if (this.smash) this.updateSmash(dt, g);
    else if (this.dodge) this.updateDodge(dt, g);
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
    this.crouching = Controls.down('down') && this.onGround && !this.whirl && !this.dodge && !this.smash;

    // --- Bewegung (in Rolle und Erdspalter bestimmen updateDodge/updateSmash das Tempo) ---
    let move = (right ? 1 : 0) - (left ? 1 : 0);
    if (this.autoWalk) {
      const d = this.autoWalk.x - this.x;
      move = Math.abs(d) > 6 ? Math.sign(d) : 0;
    }
    if (!this.dodge && !this.smash) {
      let speed = PLAYER.speed * this.mods.speed * this.mx.speed * (this.slowT > 0 ? SLOW.factor : 1) * (this.chill ? 1 - this.chill.k : 1) * (this.mireT > 0 ? this.mireK : 1) * this.rageK(g);
      if (this.attack) speed = 0;
      else if (this.whirl) speed *= this.whirl.cfg.move;   // Klingensturm: volles Tempo, Schlachtmühle: steht
      else if (this.blocking) speed *= PLAYER.blockSpeed;
      else if (this.crouching) speed *= PLAYER.crouchSpeed;
      // auf Eis: der Barbar rutscht nach (doppelter Bremsweg), am Boden außerhalb von Hieb und Wirbel
      if (this.iceT > 0 && this.onGround && !this.attack && !this.whirl) this.vx = lerp(this.vx, move * speed, 1 - Math.exp(-ICE.grip * dt));
      else this.vx = move * speed;
      // Reißwirbel (Rhazka): bohrt sich in der Blickrichtung vom Start durch die Arena, bis er abprallt
      const w = this.whirl;
      // im Treibsand und im Bodennetz der Spinnenkönigin halbe Strecke
      if (w && w.cfg.drill) {
        // ebenso im Rattenteppich des Rattenkönigs (den Zeitbann verrechnet schon mireK)
        const web = g && g.hazards.some((h) => (h.kind === 'webzone' && Math.abs(this.x - h.x) < 56) || (h.rats && Math.abs(this.x - h.x) < 60));
        this.vx = w.stop ? 0 : w.dir * w.speed * (this.mireT > 0 ? this.mireK : 1) * (web ? 0.5 : 1) * (this.iceT > 0 ? ICE.drill : 1);
      }
      // Drehen nur im Trefferfenster gesperrt – in Ausholen und Erholphase reagiert die Richtungstaste sofort,
      // damit auch beim Angriffsspam (Puffer startet den nächsten Hieb im selben Frame) ein Seitenwechsel klappt
      const a = this.attack;
      const swinging = a && a.t >= a.cfg.windup && a.t < a.cfg.windup + a.cfg.active;
      if (move !== 0 && !swinging && !this.blocking && !this.whirl) this.facing = move;
    }

    // kleiner Ausfallschritt beim Hieb, beim Ausfallstich (Klingenkette) ein weiter Satz
    if (this.attack && this.attack.type === 'slash') {
      const a = this.attack;
      if (a.t >= a.cfg.windup && a.t < a.cfg.windup + a.cfg.active) this.vx = this.facing * (a.lunge ? CHAIN.lunge : 70);
    }

    if (Controls.pressed('up') && !this.attack && !this.dodge && !this.smash && this.landT <= 0) {
      if (this.onGround) {
        this.vy = -PLAYER.jumpV * this.mods.jump;
        this.onGround = false;
        this.crouching = false;
        Sfx.jump();
      } else if (this.airJumps < 1 && !this.whirl) {
        // Doppelsprung mit Salto, einmal pro Luftphase
        this.airJumps++;
        this.vy = -PLAYER.jumpV2 * this.mods.jump;
        // kostet Ausdauer, soweit vorhanden – verhindert wird er nie (Erdspalter), im Bosskampf frei
        this.jump2Paid = 0;
        if (!(g && g.boss)) {
          const cost = AIR.jump2Cost * Math.max(GIFT.windstep.floor, 1 - GIFT.windstep.cut * boonN(this, 'windstep'));   // Sturmflug (Blutsegen)
          this.jump2Paid = Math.min(this.stamina, cost);
          this.stamina -= this.jump2Paid;
          if (this.jump2Paid < cost) this.staminaFlash = 0.45;
        }
        this.flipT = SMASH.flip;
        Sfx.jump();
        fxBurst(g, this.x, this.y, { n: 10, colors: ['#e8dcc8', '#b8a890', '#ffe6b0'], angle: Math.PI / 2, spread: 2.4, speed: [40, 120], life: [0.2, 0.4], size: [1, 2.2], grav: 0, drag: 4, ground: false });
      }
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
    const sm = this.smash;
    if (!(sm && sm.phase === 'hang')) this.vy += PLAYER.gravity * dt;   // im Schweben hält er inne
    const x0 = this.x;
    // Wind (Sandsturm, Schneesturm): schiebt den Barbaren am Boden, außerhalb seines Wirbels
    const wind = this.onGround && !this.whirl ? windVx(g) : 0;
    this.x += (this.vx + this.kbVx + wind) * dt;
    this.y += this.vy * dt;
    // Barrikade des Pestbüttels: am Boden eine Wand – darüber springen oder sie zertreten
    if (g && g.hazards.length && this.y > GROUND_Y - WALL.h) this.x = barrierStop(g, x0, this.x, this.w / 2);
    this.kbVx *= Math.max(0, 1 - (this.iceT > 0 ? 4.5 : 9) * dt);   // auf Eis längerer Bremsweg
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y; this.vy = 0; this.onGround = true;
      // Landung aus dem Doppelsprung (ohne Erdspalter, nicht im Bosskampf): kurz gebunden
      if (wasAir && this.airJumps > 0 && !sm && !(g && g.boss)) this.landT = AIR.landLag;
      this.airJumps = 0; this.flipT = 0; this.jump2Paid = 0;
      if (sm && sm.phase !== 'land' && g) {
        sm.phase = 'land'; sm.t = 0;
        smashImpact(g, this);
      } else if (wasAir && g) {
        Sfx.land();
        fxBurst(g, this.x, GROUND_Y, { n: 6, colors: ['#3a3040', '#4a4050'], angle: -Math.PI / 2, spread: 2.6, speed: [30, 90], life: [0.25, 0.45], grav: 200 });
      }
    } else this.onGround = false;
    this.x = clamp(this.x, Arena.l + 30, Arena.r - 30);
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
    Stats.add('potions');
    Deeds.on('potion');   // Ruhmestat „Asket“ verwirkt
    this.potionCd = POTION.cd;
    this.potionFlash = 0.5;
    healPlayer(g, this.maxHp * (POTION.heal + this.mods.potionHeal), 18, 1.2, true);
    Sfx.potion();
    fxBurst(g, this.x, this.y - 40, { n: 18, jx: 14, jy: 30, colors: ['#7ad07a', '#c8ffb0', '#3a9a3a'], angle: -Math.PI / 2, spread: 1.6, speed: [30, 120], life: [0.4, 0.8], size: [1, 2.4], grav: -60, add: true, ground: false });
  }

  // Werte des Angriffs samt Blutsegen (Schaden, Rückstoß, Schlächterrausch je Kombo-Stufe)
  // Korvan: Riposte nach dem perfekten Block, Ausfallstich am Ende der Klingenkette
  startAttack(type, g) {
    const m = this.mods, mx = this.mx, raw = heroAttack(this.hero, type);
    // Meisterschaft: Grundschaden, Reichweite und Ausholen des Hiebs
    const base = type === 'slash' ? { ...raw, dmg: raw.dmg + mx.slash, reach: raw.reach + mx.reach, windup: raw.windup * mx.windup } : raw;
    const frenzy = 1 + m.frenzy * ((comboMult(g) - 1) / 0.5);
    // Fallwucht: Hieb und Tritt in der Luft · Schwung: der erste Hieb nach der Rolle (Blutsegen, GIFT)
    const swing = type === 'slash' && this.momentumT > 0 && boonN(this, 'momentum') > 0;
    const gift = (this.onGround ? 1 : 1 + GIFT.skyfall.mul * boonN(this, 'skyfall')) * (swing ? 1 + GIFT.momentum.mul * boonN(this, 'momentum') : 1);
    if (type === 'slash') this.momentumT = 0;
    // Schattentritt (Bund-Segen): der erste Tritt nach der Rolle trifft doppelt und lässt lange taumeln
    const shadowKick = type === 'kick' && this.shadowKickT > 0 && boonN(this, 'b_shadow') > 0;
    if (type === 'kick') this.shadowKickT = 0;
    const cfg = { ...base,
      dmg: Math.round(base.dmg * (type === 'slash' ? m.slashDmg : m.kickDmg) * frenzy * gift * (shadowKick ? BOND.shadow.mul : 1) * this.outMul),
      kb: base.kb * (type === 'kick' ? m.kickKb : 1) };
    // Raserei (Rhazka): Ausholen, Treffen und Erholen schneller
    const rk = this.rageK(g);
    if (rk > 1) { cfg.windup /= rk; cfg.active /= rk; cfg.recovery /= rk; }
    const a = { type, t: 0, cfg, hit: new Set(), swung: false, cut: 0, shadowKick };
    if (type === 'slash' && this.riposteT > 0 && this.perk('riposte')) {
      a.riposte = true;
      this.riposteT = 0;
      cfg.dmg = Math.round(cfg.dmg * RIPOSTE.mul * mx.riposteMul * (1 + m.riposteDmg));   // Fechterhandschuh (Händler)
      Stats.add('ripostes');
    } else if (type === 'slash' && this.perk('chain') && this.chainN >= CHAIN.n - 1 && this.chainT > 0) {
      a.lunge = true;
      cfg.dmg = Math.round(cfg.dmg * CHAIN.mul * mx.chainMul);
      cfg.reach += CHAIN.reach + mx.chainReach;
      cfg.kb *= CHAIN.kb;
      Stats.add('lunges');
    }
    if (type !== 'slash') this.chainN = 0;   // ein Tritt reißt die Klingenkette
    this.attack = a;
    Stats.add(type === 'kick' ? 'kicks' : 'slashes');
  }

  updateAttack(dt, g) {
    const a = this.attack, c = a.cfg;
    a.t += dt;
    const aStart = c.windup, aEnd = c.windup + c.active;
    if (a.t >= aStart && !a.swung) {
      a.swung = true;
      if (a.type === 'slash') {
        Sfx[this.def.sfx.swing]();
        if (a.lunge) Sfx.lunge();
        if (a.riposte) Sfx.riposte();
      } else Sfx.kickWhoosh();
      if (a.riposte) fxText(g, this.x + this.facing * 20, this.y - 112, tr('fx.riposte'), '#ffffff', 17, 0.8);
      else if (a.lunge) fxText(g, this.x + this.facing * 20, this.y - 112, tr('fx.lunge'), '#ffe6b0', 15, 0.7);
    }
    // Doppelschnitt (Rhazka): das Trefferfenster zerfällt in cuts Schnitte, jeder trifft jeden Gegner einmal
    if (c.cuts > 1 && a.t >= aStart && a.t < aEnd) {
      const k = Math.min(c.cuts - 1, Math.floor(((a.t - aStart) / c.active) * c.cuts));
      if (k > a.cut) { a.cut = k; a.hit = new Set(); Sfx[this.def.sfx.swing](k); }
    }
    if (a.t >= aStart && a.t < aEnd) playerAttack(g, this, a);
    if (a.t >= aEnd + c.recovery) {
      this.attack = null;
      // Klingenkette: treffende Hiebe zählen hoch, der Ausfallstich schließt sie ab
      if (a.type === 'slash' && this.perk('chain')) {
        // Fechtmeister (Barbaren-Segen): nach der treffenden Riposte ist der nächste Hieb sofort der Ausfallstich
        if (a.landed && a.riposte && boonN(this, 'k_flow')) { this.chainN = CHAIN.n - 1; this.chainT = KIN.flow.gap; }
        else if (a.landed && !a.lunge) { this.chainN++; this.chainT = CHAIN.gap + this.mx.chainGap; } else this.chainN = 0;
      }
      // Meisterschaft (Korvan, Grad 85): die treffende Riposte gibt Wut
      if (a.landed && a.riposte && this.mx.riposteEnergy > 0) this.gainEnergy(this.mx.riposteEnergy);
    }
  }

  // Rolle in Laufrichtung (ohne Richtungstaste in Blickrichtung);
  // aus der Erholphase eines Angriffs heraus erlaubt, nicht aus Ausholen/Treffer
  tryDodge(g, left, right) {
    if (this.dodge || this.whirl || this.smash || !this.onGround || this.dodgeCd > 0 || this.landT > 0) return;
    if (this.attack && this.attack.t < this.attack.cfg.windup + this.attack.cfg.active) return;
    if (this.slowT > 0) {          // im Netz gefangen: keine Rolle
      Sfx.denied();
      fxText(g, this.x, this.y - 100, tr('fx.slowed'), '#e8e8f0', 13, 0.6);
      return;
    }
    if (!this.spendStamina(STAMINA.cost * this.mods.rollCost)) {
      Sfx.denied();
      fxText(g, this.x, this.y - 100, tr('fx.noStamina'), '#8a7f90', 13, 0.6);
      return;
    }
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    const dir = move || this.facing;
    this.facing = dir;
    this.dodge = { t: 0, dir, dodged: false, ghostT: 0, trail: [] };
    this.attack = null; this.buffer = null; this.chainN = 0;
    this.blocking = false; this.crouching = false;
    Sfx.dodge();
    fxBurst(g, this.x - dir * 10, GROUND_Y, { n: 8, colors: ['#3a3040', '#4a4050', '#5a5060'], angle: dir > 0 ? Math.PI + 0.4 : -0.4, spread: 1.2, speed: [40, 130], life: [0.25, 0.5], grav: 200 });
  }

  updateDodge(dt, g) {
    const d = this.dodge;
    d.t += dt;
    const q = Math.min(1, d.t / DODGE.dur);
    this.vx = d.dir * DODGE.speed * lerp(1.15, 0.55, q) * (this.mireT > 0 && this.mireK <= PROP.quicksand.slow ? PROP.quicksand.roll : 1)   // im Treibsand kürzer
      * (this.iceT > 0 ? ICE.roll : 1);                                                                                                   // auf Eis weiter
    // Nachbilder: letzte Positionen samt Rollfortschritt
    d.ghostT -= dt;
    if (d.ghostT <= 0) {
      d.ghostT = 0.045;
      d.trail.push({ x: this.x, y: this.y, q });
      if (d.trail.length > 3) d.trail.shift();
    }
    if (boonN(this, 'spikes') > 0) rollSpikes(g, this, d);   // Dornenrolle (Blutsegen)
    if (d.t >= DODGE.dur) {
      this.dodge = null;
      // Schattenöl (Händler): die volle Verlängerung, auch über das Ende der Rolle hinaus
      if (this.buffs.shadowoil) this.invuln = Math.max(this.invuln, DODGE.iEnd + SHOP_BUFF.shadowoil - DODGE.dur);
      this.dodgeCd = DODGE.cd;
      this.momentumT = GIFT.momentum.window;
      this.shadowKickT = BOND.shadow.window;
      this.rollEndT = tierAI().rollWindow;
    }
  }

  // Erdspalter: nur aus dem Doppelsprung heraus und nach abgelaufener Abklingzeit
  trySmash(g) {
    if (this.smashCd > 0) {
      Sfx.denied();
      fxText(g, this.x, this.y - 100, tr('fx.smashCd', { n: fmtInt(Math.ceil(this.smashCd)) }), '#8a7f90', 13, 0.6);
      return;
    }
    this.smash = { phase: 'hang', t: 0, trail: [], ghostT: 0 };
    // Raubvogelsturz (Rhazka): Landepunkt voraus, schon im Schweben als Schatten am Boden zu sehen
    if (this.smashCfg.dive) {
      this.smash.dive = true;
      this.smash.landX = clamp(this.x + this.facing * DIVE.dist * this.mods.jump, Arena.l + 30, Arena.r - 30);
      Sfx.diveScreech();
    }
    // der Doppelsprung, aus dem der Erdspalter kommt, kostet nichts
    this.stamina = Math.min(STAMINA.max, this.stamina + this.jump2Paid);
    this.jump2Paid = 0;
    Stats.add('smashes');
    this.attack = null; this.buffer = null; this.blocking = false; this.crouching = false;
    this.vx = 0; this.vy = 0; this.kbVx = 0; this.flipT = 0;
    Sfx.smashDive();
    Sfx.shoutSmash(this.def.voice);
  }

  updateSmash(dt, g) {
    const s = this.smash;
    s.t += dt;
    this.vx = 0;
    if (s.phase === 'hang') {
      this.vy = 0;
      if (s.t >= SMASH.hang) {
        s.phase = 'fall'; s.t = 0;
        // schräger Sturz: so schnell zur Seite, dass er genau am Landepunkt aufkommt
        if (s.dive) s.vx = (s.landX - this.x) / Math.max(0.06, (GROUND_Y - this.y) / DIVE.fallV);
      }
    } else if (s.phase === 'fall') {
      this.vy = s.dive ? DIVE.fallV : SMASH.fallV;
      if (s.dive) this.vx = s.vx;
      s.ghostT -= dt;
      if (s.ghostT <= 0) {
        s.ghostT = 0.03;
        s.trail.push({ x: this.x, y: this.y });
        if (s.trail.length > 4) s.trail.shift();
      }
    } else if (s.t >= SMASH.recover) this.smash = null;   // 'land': kurze Erholung nach dem Aufprall
  }

  startWhirl(g) {
    this.whirl = { t: 0, idx: 0, kills: 0, cfg: this.whirlCfg, n: this.whirlHits, fin: false };
    // Reißwirbel (Rhazka): Richtung und Tempo stehen beim Start fest; hitN = Treffer je Gegner (höchstens DRILL.perFoe)
    if (this.whirl.cfg.drill) {
      Object.assign(this.whirl, { dir: this.facing, speed: (DRILL.dist + this.mx.drillDist) * this.mods.whirlRadius / this.whirl.cfg.duration, hitN: new Map(), stop: false, x0: this.x });
      Stats.add('drills');
    }
    this.chainN = 0;
    Stats.add('whirls');
    this.energy = 0; this.energyReady = false;
    this.attack = null; this.buffer = null; this.blocking = false; this.dodge = null;
    if (this.whirl.cfg.pull) Sfx.vortex(); else if (this.whirl.cfg.drill) Sfx.drill(); else Sfx.whirl();
    Sfx.shoutWhirl(this.def.voice);
    addShake(g, 4);
  }

  updateWhirl(dt, g) {
    const w = this.whirl, W = w.cfg;
    w.t += dt;
    if (W.drill) drillStep(g, this, w);   // Reißwirbel: Weg frei? Asche, Säulen, Fässer (js/combat.js)
    // Treffer gleichmäßig über die Dauer verteilt (3 → 0,1 / 0,3 / 0,5 s; Sturmwirbel: +1);
    // mit Endschlag (Schlachtmühle) nur über die Drehphase, danach Ausholen und Schlag
    const n = w.n, span = whirlSpan(W);
    while (w.idx < n && w.t >= ((w.idx + 0.5) * span) / n) {
      whirlHit(g, this);
      w.idx++;
    }
    if (W.finisher && !w.fin && w.t >= W.duration * W.finisher.at) { w.fin = true; whirlFinisher(g, this); }
    if (w.t >= W.duration) {
      Stats.whirlEnd(w.kills);
      if (w.kills >= 3) {
        addScore(g, 200);
        fxText(g, this.x, this.y - 130, tr('fx.multiKill'), '#ffd34a', 18, 1.4);
      }
      this.whirl = null;
    }
  }
}

/* ---------- Gegner ---------- */
// Zorn der Schwergewichte (ab Hart, NG_PLUS.wrath, WRATH): schneller, kürzeres Ausholen, Hiebe lassen ihn nicht mehr taumeln
function heavyWrath(e, g) {
  e.wrath = true;
  e.speed *= WRATH.speed;
  e.windupMul *= WRATH.windup;
  e.steamT = 0;
  fxText(g, e.x, e.y - e.h - 30, tr('fx.wrath'), '#ff4a3a', 18, 1.2);
  fxBurst(g, e.x, e.y - e.h * 0.7, {
    n: 22, jx: e.w / 3, jy: e.h / 5, colors: ['#ff4a3a', '#c02a1a', '#6a1a1a', '#8a6a6a'],
    angle: -Math.PI / 2, spread: 1.4, speed: [40, 140], life: [0.5, 1.0], size: [2, 4], grav: -90, drag: 1.4, ground: false,
  });
  Sfx.roar();
}
// … solange er anhält: roter Dampf steigt von den Schultern auf
function heavySteam(e, g, dt) {
  if ((e.steamT -= dt) > 0 || e.state === 'submerged') return;
  e.steamT = WRATH.steam;
  fxBurst(g, e.x, e.y - e.h * 0.85, {
    n: 3, jx: e.w / 3, jy: 6, colors: ['#ff5a3a', '#d8382a', '#ff8a5a'],
    angle: -Math.PI / 2, spread: 0.7, speed: [25, 70], life: [0.5, 1.0], size: [2, 4], grav: -70, drag: 1.5, ground: false, add: true,
  });
}

class Enemy {
  // D = Kennwerte der Welle (g.diff, ggf. vom Wellen-Ereignis verändert),
  // entry = Eintrag aus buildWave: { elite, hpMul, bounty }
  constructor(type, x, D, entry = {}) {
    const T = ENEMY_TYPES[type];
    const elite = !!entry.elite;
    this.type = type; this.T = T; this.elite = elite;
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0; this.kbVx = 0;
    const RT = runTier(), heavy = T.role === 'heavy';
    this.captain = !!entry.captain;    // Champion-Hauptmann (js/captains.js): eigener Faktor statt champHp/champDmg
    const hpK = this.captain ? RT.captainHp || CAPTAIN.hpBase : elite ? RT.champHp : 1;
    // Champions und Schwergewichte je Stufe (NG_PLUS: champHp/champDmg, heavyHp/heavyDmg – beide multiplizieren sich)
    // Blutmaß (js/might.js): Sondergegner wachsen nur mit dem halben Überschuss
    const special = this.captain || elite || heavy;
    this.maxHp = Math.round(T.hp * D.hp * hpK * (heavy ? RT.heavyHp : 1) * (entry.hpMul || 1) * (special ? Might.cut(D, 'hp') : 1));
    this.bounty = !!entry.bounty;      // Kopfgeld-Ziel: flieht, greift nie an, entkommt nach BOUNTY.time
    this.bountyT = BOUNTY.time;
    this.leapT = 0;                    // Kopfgeld-Ziel springt über den Barbaren, wenn es in der Ecke sitzt
    this.hp = this.maxHp;
    this.dmg = Math.round(T.dmg * D.dmg * (this.captain ? CAPTAIN.dmg : elite ? RT.champDmg : 1) * (heavy ? RT.heavyDmg : 1) * (special ? Might.cut(D, 'dmg') : 1));
    this.speed = T.speed * D.speed * rand(0.9, 1.1);
    // Champions sind gleich groß gezeichnet (*-elite.png); nur der Hauptmann ist größer – Körper, Hieb und Sonderangriffe
    // wachsen mit dem Bild (scale, reach, js/traits.js)
    this.scale = this.captain ? CAPTAIN.scale : 1;
    this.w = T.w * this.scale; this.h = T.h * this.scale;
    this.facing = -1;
    this.state = 'spawn'; this.t = 0.6;
    this.cooldown = rand(0.3, 0.9);
    this.hasToken = false;
    this.flash = 0; this.shieldBroken = 0; this.hpShowT = 0;
    this.waitDist = rand(MOB.lurk[0], MOB.lurk[1]);
    this.blockWait = null;   // sitzt gerade einen gehaltenen Block aus: Restzeit (s), 0 = Geduld am Ende
    this.attackHit = false; this.unblockable = false;
    this.animT = rand(0, 10);
    this.spawnAlpha = 0;
    this.dead = false;
    // Eigenheiten (js/traits.js)
    this.attackN = 0;        // Zahl der begonnenen Angriffe („jeder dritte …“)
    this.traitT = rand(1, 3); // Abklingzeit der Eigenheit
    this.special = null;     // laufender Sonderangriff: stomp | sweep | bash | charge
    this.lastRes = null;     // Ergebnis des letzten Treffers (damagePlayer)
    this.rageT = 0;          // Kriegsschrei: schneller und angriffslustiger
    this.stunned = false;    // vom Erdspalter betäubt (Zustand 'stagger')
    // Standfestigkeit (nur Schwergewichte, POISE in js/config.js)
    this.poiseN = 0;         // Taumler in Folge
    this.poiseDecay = 0;     // verfällt, dann zählt die Folge neu
    this.poiseT = 0;         // abgeschüttelt: so lange gepanzert
    this.shrugged = false;   // gerade abgeschüttelt (liest hitEnemy in js/combat.js)
    this.wrath = false;      // Zorn (ab Hart, NG_PLUS.wrath, heavyWrath): schneller, Hiebe lassen ihn nicht taumeln
    this.steamT = 0;         // … Takt des roten Dampfs
    // Champion-Affixe (js/affixes.js)
    this.windupMul = 1;      // Faktor auf das Ausholen (Flink)
    // Vesh'kar (js/combat.js, js/traits.js)
    this.hex = null;         // Fluchmale: { n, t, pop }
    this.bleed = null;       // Blutung (Rhazka): { t, acc, shown } (bleedTick in js/combat.js)
    this.wardT = 0;          // steht im Bannkreis: so lange noch (s) – langsamer, holt langsamer aus, springt nicht
    this.wardK = 1;          // … Faktor aufs Lauftempo
    this.affixes = entry.affixes && entry.affixes.length ? entry.affixes.slice() : null;
    if (this.affixes) affixDo(this, 'setup');
    // Eisenhaut (Heimsuchung, js/hauntings.js): Schildträger tragen Gepanzert-Platten (ohne Nachwachsen; Tritt bricht sie)
    if (this.T.role === 'guard' && !(this.plates > 0) && hauntOn('ironskin') && affixAllowed('ironclad', type, runTier())) {
      this.plates = HAUNT.plates; this.ironskin = true;
    }
  }

  // unberührbar: erscheint gerade oder ist abgetaucht
  get ghost() { return this.state === 'spawn' || this.state === 'submerged' || this.state === 'blink'; }   // Leerenpirscher: mitten im Blinzeln
  // Reichweite des Hiebs am gezeichneten Bild (Hauptmann: Maßstab 1,2, bis zur gemessenen Waffenspitze, CAPTAIN_TIP)
  get reach() { return (this.captain ? Math.max(this.T.reach, CAPTAIN_TIP[this.type] || 0) : this.T.reach) * this.scale; }
  // Lauftempo samt Kriegsschrei
  get pace() { return this.speed * (this.rageT > 0 ? 1.25 : 1); }

  hurtbox() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  onScreen(g) { return this.x > g.cam.x + 20 && this.x < g.cam.x + VIEW_W - 20; }

  shieldUp(p) {
    if (!this.T.shield || this.shieldBroken > 0 || this.pilgrim) return false;   // Blutpilger tragen keinen Schild
    if (this.incorporeal) return false;      // Geisterritter: körperlos gleitet der Hieb auch durch den Schild
    if (this.hatchOut) return false;         // Wrackplünderer: der Lukendeckel ist unterwegs
    if (this.state === 'windup' || this.state === 'attack' || this.state === 'recover') return false;
    const toPlayer = p.x >= this.x ? 1 : -1;
    return toPlayer === this.facing;
  }

  stagger(t) {
    // eigene Zustände der Eigenheiten (Knochenhaufen, Blähbauch, Letzter Ansturm) lassen sich nicht umwerfen
    const tt = trait(this);
    if (tt && tt.holdState && tt.holdState(this)) return;
    // eine laufende Betäubung (Erdspalter) wird durch gewöhnliche Treffer nicht verkürzt
    if (this.stunned && this.state === 'stagger') t = Math.max(this.t, t);
    else this.stunned = false;
    // Gedränge: mitten im Übersprung getroffen – stürzt ab und taumelt länger (Text in update, dort ist g bekannt)
    if (this.state === 'vault' && this.y < GROUND_Y - 1) { t = Math.max(t, JOSTLE.downed); this.downedFx = true; }
    this.vault = null; this.shoveAt = null;
    if (this.cast || this.chan) affixCancel(this);   // Affix-Fähigkeit: ohne Wirkung vorbei, Abklingzeit neu
    this.state = 'stagger';
    this.t = t;
    this.vx = 0;
    this.hasToken = false;
    this.special = null;
    this.second = false;     // unterbrochener Doppelsprung (Werwolf) gilt als beendet
    this.spawnAlpha = 1;      // z. B. beim Versinken getroffen: wieder ganz sichtbar
  }

  // führungslos (Hauptmann gefallen, js/captains.js): t s auf der Flucht vom Barbaren weg, ohne anzugreifen
  rout(t) {
    const tt = trait(this);
    if (this.dead || this.bounty || (tt && tt.holdState && tt.holdState(this))) return;
    if (this.cast || this.chan) affixCancel(this);
    this.state = 'rout'; this.t = t;
    this.hasToken = false; this.special = null; this.vault = null; this.shoveAt = null; this.stunned = false;
  }

  // Betäubung durch den Erdspalter: wie Taumeln, aber länger und mit Sternen über dem Kopf
  stun(t) {
    const tt = trait(this);
    if (tt && tt.holdState && tt.holdState(this)) return;
    this.stunned = false;
    this.stagger(t);
    this.stunned = true;
  }

  // gepanzert: Schwergewichte beim Angriff, im Ansturm und im Kriegsschrei (nur ein Tritt unterbricht ihn)
  armored(kind) {
    if (this.state === 'charge') return true;
    // Affix-Fähigkeit (js/affixes.js): in Ankündigung und Kanalisierung lassen ihn nur Tritt und Erdspalter taumeln
    if (this.state === 'cast' || this.state === 'channel') return kind !== 'kick' && kind !== 'smash';
    if (kind === 'hex') return this.state === 'roar';   // Fluchbruch: durch Panzer und Standfestigkeit, nicht durchs Brüllen
    if (this.poiseT > 0) return true;
    if (this.platedHit) { this.platedHit = false; return true; }   // Gepanzert (Affix): der Hieb prallt ab
    if (this.state === 'roar') return kind !== 'kick';
    if (this.wrath && kind !== 'kick' && kind !== 'smash') return true;   // Zorn: nur Tritt und Erdspalter bringen ihn ins Wanken
    return this.T.armor && (this.state === 'windup' || this.state === 'attack');
  }

  // gibt true zurück, wenn der Gegner stirbt
  takeHit(dmg, kb, dir, staggerT, kind) {
    this.hp -= dmg;
    this.flash = 0.09;
    this.hpShowT = 2.5;
    const armored = this.armored(kind);
    this.kbVx = dir * kb * this.T.kbResist * (armored ? 0.25 : 1);
    if (this.hp <= 0) return true;
    if (armored) return false;
    if (this.T.role === 'heavy' && kind !== 'hex') {
      // Standfestigkeit: eine lange Trefferfolge schüttelt das Schwergewicht ab
      const PO = runTier().poise || POISE;   // je Stufe (NG_PLUS.poise)
      if (this.poiseN >= PO.hits) {
        this.poiseN = 0; this.poiseDecay = 0;
        this.poiseT = PO.armorT;
        this.cooldown = 0;
        this.shrugged = true;
        return false;
      }
      this.poiseN++;
      this.poiseDecay = POISE.window;
    }
    this.stagger(staggerT);
    return false;
  }

  update(dt, g) {
    if (this.dead) return;      // in diesem Frame erschlagen: keine Angriffe, Pfeile oder Stampfer mehr
    this.animT += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.shieldBroken = Math.max(0, this.shieldBroken - dt);
    this.cooldown = Math.max(0, this.cooldown - dt * (this.rageT > 0 ? 1.6 : 1));
    this.hpShowT = Math.max(0, this.hpShowT - dt);
    if (this.soulT > 0) this.soulT -= dt;           // Rune der fremden Seele (Baals Traum)
    this.traitT = Math.max(0, this.traitT - dt);
    this.rageT = Math.max(0, this.rageT - dt);
    this.poiseT = Math.max(0, this.poiseT - dt);
    this.mireT = Math.max(0, (this.mireT || 0) - dt);   // Dornenhecke, Treibsand (js/arena.js)
    if (this.mired > 0) this.mired -= dt;
    if (this.poiseDecay > 0) { this.poiseDecay -= dt; if (this.poiseDecay <= 0) this.poiseN = 0; }
    if (this.wardT > 0) this.wardT -= dt;
    if (this.hex) { this.hex.pop = Math.max(0, this.hex.pop - dt); if ((this.hex.t -= dt) <= 0) this.hex = null; }
    if (this.bleed) { bleedTick(g, this, dt); if (this.dead) return; }
    // Zorn der Schwergewichte (ab Hart): hier geprüft, damit jede Schadensquelle zählt (Blutung, Glut, Arena-Objekte)
    if (this.wrath) heavySteam(this, g, dt);
    else if (this.T.role === 'heavy' && !this.bounty && this.state !== 'spawn' && this.hp > 0) {
      const W = Math.max(runTier().wrath, hauntOn('giants') ? HAUNT.giants : 0);   // Kolossnacht: Zorn schon ab der Hälfte
      if (W > 0 && this.hp < this.maxHp * W) heavyWrath(this, g);
    }

    const p = g.player;
    const dx = p.x - this.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
    const tt = trait(this);
    if (tt && tt.update) tt.update(this, g, dt);
    affixDo(this, 'update', g, dt);
    if (this.affixes) affixTick(this, g, dt);    // aktive Affix-Fähigkeiten: Abklingzeit, Ankündigung
    if (this.downedFx) {     // Gedränge: im Übersprung getroffen (stagger)
      this.downedFx = false;
      fxText(g, this.x, this.y - this.h - 24, tr('fx.vaultDowned'), '#ffd34a', 15, 1.0);
    }

    // Kopfgeld-Ziel: läuft die Zeit ab, entkommt es durch ein Portal
    this.leapT = Math.max(0, this.leapT - dt);
    if (this.bounty && this.state !== 'spawn' && !p.dead) {
      this.bountyT -= dt;
      if (this.bountyT <= 0) {
        this.dead = true;
        g.portals.push({ x: this.x, t: 0, dur: 1.1, h: this.h });
        fxText(g, this.x, this.y - this.h - 30, tr(this.wraith ? 'fx.wraithEscaped' : 'fx.bountyEscaped'), '#c8a0e8', 16, 1.6);
        Sfx.merchant();
        return;
      }
    }

    switch (this.state) {
      case 'spawn':
        this.t -= dt;
        this.spawnAlpha = clamp(1 - this.t / 0.6, 0, 1);
        this.facing = dir; this.vx = 0;
        if (this.t <= 0) { this.state = 'move'; this.spawnAlpha = 1; if (this.affixes) affixAnnounce(this, g); }
        break;
      case 'cast':           // Affix-Fähigkeit kündigt sich an (js/affixes.js) – Tritt oder Erdspalter brechen sie ab
        affixCastStep(this, g, dt, dir);
        break;
      case 'channel':        // Affix-Fähigkeit wirkt über Zeit (Blutsog, Hechtsprung)
        affixChanStep(this, g, dt);
        if (this.dead) return;
        break;
      case 'move':
        this.facing = dir;
        if (this.pilgrim) { pilgrimWalk(this, g); break; }   // Blutpilger des Götzen (js/bosses.js)
        this.think(g, p, dist, dir, dt);
        break;
      case 'kneel':          // Blutpilger opfert sich dem Götzen – ein Treffer unterbricht ihn
        pilgrimKneel(this, g, dt);
        if (this.dead) return;
        break;
      case 'windup':
        this.vx = 0;
        this.t -= dt * (this.wardT > 0 ? WARD.windup : 1) * (riftOn(g) ? TIMERIFT.slow : 1);   // im Bannkreis (und im Zeitriss) holt er langsamer aus
        if (this.t <= 0) this.beginAttack(g, p);
        break;
      case 'attack':
        this.t -= dt;
        if (this.T.role === 'lunger' && dist < 24) this.vx = 0;
        if (!(tt && tt.attackTick && tt.attackTick(this, g, p))) this.attackTick(g, p);
        if (this.t <= 0) {
          this.state = 'recover';
          this.poiseT = 0;     // nach dem Gegenschlag ist das Schwergewicht wieder verwundbar
          this.t = this.T.recover * eventMod(g, 'recover');
          this.vx = 0;
          this.hasToken = false;
          this.special = null;
          if (tt && tt.attackEnd) tt.attackEnd(this, g, this.lastRes);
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
        if (this.t <= 0) { this.state = 'move'; this.stunned = false; this.cooldown = Math.max(this.cooldown, 0.3); }
        break;
      case 'rout':           // führungslos (Hauptmann gefallen): weg vom Barbaren
        this.t -= dt;
        this.facing = -dir; this.vx = -dir * this.pace * 1.1;
        if (this.t <= 0) { this.state = 'move'; this.cooldown = Math.max(this.cooldown, 0.3); }
        break;
      case 'vault': {        // Gedränge: der Springer setzt über seinen Vordermann (startVault)
        const v = this.vault;
        this.facing = dir;
        if (!v) { this.state = 'move'; break; }
        if (!v.air) {
          this.vx = 0;
          v.crouch -= dt;
          if (v.crouch > 0) break;
          // Absprung: Scheitel über dem Kopf des Vordermanns, Landung dicht vor dem Barbaren – nie hinter ihm
          const v0 = Math.sqrt(2 * 1900 * v.h), air = 2 * v0 / 1900;
          this.vy = -v0;
          this.vx = (vaultLand(p, this, v.side) - this.x) / air;
          v.air = true;
          dust(g, this.x, 4);
          Sfx.dodge();
          break;
        }
        v.airT += dt;
        if (v.airT > 0.05 && this.y >= GROUND_Y) {
          this.state = 'move'; this.vault = null; this.vx = 0;
          this.cooldown = Math.max(this.cooldown, JOSTLE.land);
          dust(g, this.x, 4);
        }
        break;
      }
      case 'shove': {        // Gedränge: das Schwergewicht stößt den Vordermann beiseite (startShove) – ohne Schaden
        this.vx = 0;
        this.facing = dir;
        this.t -= dt;
        if (this.t > 0) break;
        const b = this.shoveAt, side = this.x >= p.x ? 1 : -1;
        this.shoveAt = null;
        this.state = 'move';
        if (b && !b.dead && MOB_STATES[b.state] && b.y >= GROUND_Y - 1
            && Math.abs(b.x - this.x) < (b.w + this.w) / 2 + MOB.gap + 30) {
          b.stagger(JOSTLE.shove.stagger);
          // fliegt mit einem Hüpfer am Schwergewicht vorbei nach hinten: der Rückstoß klingt mit 8/s ab (Physik in update),
          // zurückgelegt werden also kbVx / 8 px – so viel, dass er `past` px hinter dem Schwergewicht aufkommt
          const go = side * (this.x - b.x) + (b.w + this.w) / 2 + MOB.gap + JOSTLE.shove.past;
          b.kbVx = side * go * 8;
          b.vy = -JOSTLE.shove.hop;
          fxText(g, this.x, this.y - this.h - 20, tr('fx.shoved'), '#ffb35a', 15, 0.9);
          Sfx.bash();
          addShake(g, 2);
        }
        break;
      }
      default:            // eigene Zustände der Eigenheiten (abtauchen, brüllen, Ansturm)
        if (tt && tt.state) tt.state(this, g, dt, p, dist, dir);
        else this.state = 'move';
    }

    // Arena-Objekte: Schützen und Wächter meiden Treibsand, Hecke und Lavaspalte (js/arena.js)
    if (this.state === 'move') this.vx = propAvoid(g, this, this.vx, dt);

    // Physik – Flieger (Gipfelharpyie) steuern ihre Höhe selbst (js/traits.js)
    if (!this.fly) this.vy += 1900 * dt;
    // Treibsand und Bannkreis verrechnet – im Bannkreis nie langsamer als dessen eigener Faktor (≥ WARD.slow)
    // (dazu Zeitriss und Zeitbann: wie der Treibsand verrechnet)
    let slowK = (this.mireT > 0 ? this.mireK : 1) * (this.wardT > 0 ? this.wardK : 1) * (riftOn(g) ? TIMERIFT.slow : 1);
    if (this.wardT > 0) slowK = Math.max(slowK, Math.min(this.wardK, WARD.slow));
    // Wind (Sandsturm, Schneesturm): schiebt alle am Boden, Schwergewichte weniger – wen der Bannkreis niederhält, den nicht
    const wind = this.y >= GROUND_Y - 1 && !this.ghost && !(this.wardT > 0) ? windVx(g) * this.T.kbResist * 0.7 : 0;
    this.x += (this.vx * slowK + this.kbVx + wind) * dt;
    this.y += this.vy * dt;
    this.iceT = Math.max(0, (this.iceT || 0) - dt);
    this.kbVx *= Math.max(0, 1 - (this.iceT > 0 ? 1.6 : 8) * dt);   // auf Eis schlittert er weit
    if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; }
    // Barrikaden des Pestbüttels halten nur den Barbaren auf – Gegner gehen hindurch
    this.x = clamp(this.x, Arena.l + 20, Arena.r - 20);
  }

  think(g, p, dist, dir, dt) {
    const T = this.T;
    this.pressing = false;   // rückt auf einen Angriff vor (Gedränge, updateJostle)
    if (p.dead) { this.vx = 0; return; }

    // Kopfgeld-Ziel: flieht; sitzt es in der Ecke, springt es über den Barbaren hinweg
    if (this.bounty) {
      if (this.leapT > 0) return;
      const cornered = (this.x < Arena.l + 60 && dir > 0) || (this.x > Arena.r - 60 && dir < 0);
      if (cornered && dist < 120 && this.cooldown <= 0 && this.y >= GROUND_Y && !(this.wardT > 0)) {
        this.vx = dir * this.speed * 1.7; this.vy = -620;
        this.leapT = 0.55; this.cooldown = rand(2.5, 3.5);
        Sfx.dodge();
        return;
      }
      this.vx = -dir * this.speed * BOUNTY.flee;
      return;
    }

    // Leibwache eines Hauptmanns: hält sich vor ihm, bis der Barbar herankommt (js/captains.js)
    if (this.guardOf && bodyguardThink(this, g, p, dist, dir)) return;

    // Zangenschlag (Hart, updatePincer in js/game.js): heranrücken und auf den Partner warten – den Hieb löst der Takt beider aus
    if (g.pincer && (g.pincer.a === this || g.pincer.b === this)) {
      this.vx = dist > this.reach + p.w / 2 - 10 ? dir * this.pace : 0;
      return;
    }

    const tt = trait(this);
    if (tt && tt.think && tt.think(this, g, p, dist, dir)) return;

    if (T.ranged) {
      // hinter den eigenen Nahkämpfern bleiben, aber im Bild
      const side = -dir;
      let front = 0;
      for (const o of g.enemies) {
        if (o === this || o.dead || o.ghost || o.T.ranged || (o.x >= p.x ? 1 : -1) !== side) continue;
        front = Math.max(front, Math.abs(o.x - p.x));
      }
      const want = Math.min(RANGED_AI.maxDist, Math.max(T.preferDist, front + RANGED_AI.behind));
      // stürmt der Barbar heran, weicht der Schütze zurück – außer er steht schon am Rand
      const rush = p.dodge ? p.dodge.dir === side : Math.sign(p.vx) === side && Math.abs(p.vx) > 40;
      const edgeAhead = side < 0 ? this.x <= Math.max(Arena.l, g.cam.x) + 40
        : this.x >= Math.min(Arena.r, g.cam.x + VIEW_W) - 40;
      if (dist > want + 40) this.vx = dir * this.pace;
      else if (!edgeAhead && rush && dist < want - 60) this.vx = -dir * this.pace * RANGED_AI.flee;
      else if (!edgeAhead && (dist < want - 120 || (front > 0 && dist < front + RANGED_AI.behind / 2))) this.vx = -dir * this.pace;
      else this.vx = 0;
      // kehrt ihm der Barbar den Rücken zu, ist der nächste Schuss schneller bereit
      if (p.facing !== side) this.cooldown = Math.max(0, this.cooldown - dt * tierAI().backShot);
      // Runenspiegel in der Schusslinie: er geht erst um ihn herum (js/arena.js)
      if (g.props.length && mirrorBetween(g, this.x, p.x)) { this.vx = dir * this.pace; return; }
      if (dist < 620 && this.cooldown <= 0 && this.onScreen(g) && g.takeToken(this)) this.startWindup(g);
      return;
    }

    const engage = this.reach + p.w / 2 - 6;
    if (dist > engage) {
      const canPress = g.canToken(this);
      this.pressing = canPress;
      if (canPress || dist > this.waitDist + 20) this.vx = dir * this.pace;
      // ohne Token zügig zurück auf Lauerabstand (z. B. nach dem eigenen Angriff), außerhalb der Erdstoß-Reichweite
      else if (dist < this.waitDist - MOB.lurkIn) this.vx = -dir * this.pace * MOB.backoff;
      else this.vx = Math.sin(this.animT * 2) * this.pace * 0.2;   // lauern
    } else this.vx = 0;

    // Block aussitzen: hält der Barbar seine Deckung gegen ihn, wartet der Gegner auf die Lücke –
    // höchstens READ.wait s, dann schlägt er doch zu. Schwergewichte warten nicht (roter Hieb, startWindup).
    let burst = false;
    const guarded = p.blocking && p.blockTime > READ.blockHold && p.facing === -dir;
    if (T.role !== 'heavy' && guarded && dist <= engage + 4) {
      if (this.blockWait === null) { const w = tierAI().wait; this.blockWait = rand(w[0], w[1]); }
      this.blockWait = Math.max(0, this.blockWait - dt);
    } else if (this.blockWait !== null) {
      burst = this.blockWait > 0 && !p.blocking;   // die Deckung fällt: sofort hinein
      this.blockWait = null;
    }
    // Landung abpassen: springt der Barbar, holt der Gegner erst so aus, dass der Hieb bei der Landung trifft
    let airWait = false;
    if (!p.onGround && !p.smash) {
      const tl = p.landIn(), landX = p.x + p.vx * tl;
      airWait = tl > T.windup * eventMod(g, 'tempo') + T.active / 2 || Math.abs(landX - this.x) > engage + 4;
    }
    const holding = (this.blockWait !== null && this.blockWait > 0) || airWait;
    // Springer setzen nach einer Rolle nach
    const chase = T.role === 'lunger' && p.rollEndT > 0 && dist <= engage + READ.rollChase;
    if (chase) burst = true;

    // Nahkampf-Angriffe gestaffelt: nie zwei im selben Augenblick (außer beim Hineinstoßen in eine Lücke)
    if ((dist <= engage + 4 || chase) && this.cooldown <= 0 && !holding
        && (burst || (g.meleeGapT || 0) <= 0) && g.takeToken(this)) {
      g.meleeGapT = tierAI().stagger;
      this.startWindup(g);
    }
  }

  // o (optional, sonst aus der Eigenheit): { special, windup, unblockable }
  startWindup(g, o = null) {
    const tt = trait(this);
    if (!o && tt && tt.windup) o = tt.windup(this, g);
    o = o || {};
    this.state = 'windup';
    this.special = o.special || null;
    this.windupDur = (o.windup || this.T.windup) * eventMod(g, 'tempo') * this.windupMul;   // Blutmond, Flink: kürzeres Ausholen
    this.t = this.windupDur;
    this.vx = 0;
    this.blockWait = null;
    // Schwergewichte gegen einen Blockenden: öfter der rote Hieb (erst ab den Wellen mit roten Hieben)
    const p = g.player;
    let unblock = g.diff.unblock;
    // (nicht die erwachte Brut: sie hat dafür den Kettenhieb)
    if (unblock > 0 && p.blocking && p.facing === (this.x >= p.x ? 1 : -1) && !(tt && tt.noBlockBreak)) unblock += tierAI().heavyUnblock;
    this.unblockable = o.unblockable !== undefined ? o.unblockable
      : this.T.role === 'heavy' && Math.random() < unblock;
    Sfx.enemyWindup(this.unblockable);
  }

  beginAttack(g, p) {
    this.state = 'attack';
    this.t = this.T.active;
    this.attackHit = false;
    this.lastRes = null;
    this.attackN++;
    const tt = trait(this);
    if (tt && tt.beginAttack && tt.beginAttack(this, g, p)) return;
    const role = this.T.role;
    if (role === 'lunger') {
      this.vx = this.facing * 230; this.vy = -200;
      // Barbar in der Luft: der Satz geht ihm nach oben hinterher
      const feet = GROUND_Y - p.y;
      if (!p.onGround && feet > 30) {
        const rise = clamp(feet - this.h + 20, 0, AIR.leapMax);
        this.vy = -Math.max(200, Math.sqrt(2 * 1900 * rise));
      }
      if (this.wardT > 0) this.vy = 0;   // im Bannkreis: kein Satz, nur ein Stoß am Boden
    }
    else if (role === 'guard') this.vx = this.facing * 80;
    else if (role === 'heavy') { addShake(g, 5); Sfx.kickHit(); }
    else if (role === 'ranged') {
      const a = spawnProjectile(g, this);
      if (tt && tt.projectile) tt.projectile(this, g, a);
      this.attackHit = true;
      Sfx.shoot(this.T.proj);
    }
  }

  // Trefferzone des gewöhnlichen Hiebs (auch für die Hitbox-Anzeige, js/render.js)
  attackBox() {
    const r = this.reach;
    const up = this.T.role === 'heavy' ? AIR.heavyUp * this.scale : 0;   // Überkopfhieb der Schwergewichte reicht höher
    return { x: this.facing > 0 ? this.x : this.x - r, y: this.y - this.h - up, w: r, h: this.h + up };
  }

  attackTick(g, p) {
    if (this.attackHit || p.dead) return;
    if (aabb(this.attackBox(), p.hurtbox())) {
      this.attackHit = true;
      this.lastRes = damagePlayer(g, this.dmg, this.x, { unblockable: this.unblockable, attacker: this });
    }
  }
}

/* ---------- Schwarm: Abstand der Gegner untereinander (MOB in js/config.js) ---------- */
// Zwei Gegner auf derselben Seite des Barbaren stehen nie ineinander: der weiter entfernte weicht nach außen.
// Wer ein Angriffs-Token hat, läuft durch Gegner ohne Token hindurch – sonst versperrt ihm ein Zurückweichender den Weg.
// Wer gerade ausholt oder zuschlägt, wird nicht verschoben; Eigenheiten-Zustände (abtauchen, brüllen, Ansturm) ebenso wenig.
const MOB_STATES = { move: true, recover: true, stagger: true, windup: true, rout: true };
function separateEnemies(g, dt) {
  const p = g.player;
  const list = g.enemies.filter((e) => !e.dead && !e.bounty && !e.duelist && MOB_STATES[e.state] && e.y >= GROUND_Y - 1);
  const step = MOB.push * dt;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const side = a.x >= p.x ? 1 : -1;
      // Schützen weichen selbst hinter die Nahkämpfer zurück (Enemy.think) – zwischen beiden keine Abstoßung
      if ((b.x >= p.x ? 1 : -1) !== side || a.hasToken !== b.hasToken || !!a.T.ranged !== !!b.T.ranged) continue;
      if (a.guardOf === b || b.guardOf === a) continue;   // Leibwache tritt durch ihren Hauptmann hindurch vor ihn (js/captains.js)
      const need = (a.w + b.w) / 2 + MOB.gap, d = Math.abs(a.x - b.x);
      if (d >= need) continue;
      const out = Math.abs(a.x - p.x) >= Math.abs(b.x - p.x) ? a : b;
      if (out.state === 'windup') continue;
      out.x = clamp(out.x + side * Math.min(need - d, step), Arena.l + 20, Arena.r - 20);
    }
  }
}

/* ---------- Gedränge (JOSTLE in js/config.js, nur in Wellen) ----------
   Steckt ein Vorrückender (pressing, Enemy.think) hinter einem Verbündeten fest, drängelt er nach seiner Rolle:
   Springer setzen über den Vordermann hinweg, Schwergewichte stoßen Kleinere beiseite (ohne Schaden).
   Schildträger sind eine Wand – an ihnen kommt nur ein Springer vorbei. Je Seite höchstens ein Manöver
   je tierAI().jostle Sekunden, damit die Ecke ein wenig Schutz bleibt. Nie im Bosskampf (auch nicht die Blutpilger). */
function updateJostle(g, dt) {
  const cd = g.jostleCd;
  cd[-1] = Math.max(0, cd[-1] - dt); cd[1] = Math.max(0, cd[1] - dt);
  const p = g.player;
  if (g.boss || g.stage !== 'wave' || g.state !== 'PLAYING' || p.dead) return;
  const mob = g.enemies.filter((e) => !e.dead && !e.bounty && !e.duelist && !e.pilgrim && !e.T.ranged
    && MOB_STATES[e.state] && e.y >= GROUND_Y - 1);
  for (const e of mob) {
    if (e.state !== 'move' || !e.pressing) { e.jostleT = 0; continue; }
    const side = e.x >= p.x ? 1 : -1, de = Math.abs(e.x - p.x);
    let b = null;      // der Verbündete direkt vor ihm
    for (const o of mob) {
      if (o === e || o.incorporeal || (o.x >= p.x ? 1 : -1) !== side) continue;   // durch den Geisterritter läuft man hindurch
      const d = de - Math.abs(o.x - p.x);
      if (d <= 0 || d >= (e.w + o.w) / 2 + MOB.gap + 4) continue;
      if (o.state === 'move' && o.pressing && o.pace >= e.pace * 0.8) continue;   // läuft selbst zügig vor
      if (!b || Math.abs(o.x - p.x) > Math.abs(b.x - p.x)) b = o;
    }
    if (!b) { e.jostleT = 0; continue; }
    e.jostleT = (e.jostleT || 0) + dt;
    if (e.jostleT < JOSTLE.wait || cd[side] > 0 || e.cooldown > 0 || !e.onScreen(g)) continue;
    const role = e.T.role, br = b.T.role;
    let done = false;
    if (role === 'lunger') done = !(e.wardT > 0) && !e.T.noJostle && startVault(g, e, b, side);   // im Bannkreis kein Übersprung; der Leerenpirscher blinzelt stattdessen
    else if (role === 'heavy' && br !== 'guard' && br !== 'heavy') done = startShove(e, b);
    if (done) { cd[side] = tierAI().jostle; e.jostleT = 0; }
  }
}

// Übersprung: der Springer landet dicht vor dem Barbaren (vaultLand), also vor seinem Vordermann –
// der rückt danach nach außen (separateEnemies), beide tauschen die Plätze.
function vaultLand(p, e, side) {
  return clamp(p.x + side * ((p.w + e.w) / 2 + 2), Arena.l + 20, Arena.r - 20);
}
function startVault(g, e, b, side) {
  if (side * (e.x - vaultLand(g.player, e, side)) < e.w) return false;   // lohnt keinen Sprung
  e.state = 'vault'; e.vx = 0; e.hasToken = false;
  e.vault = { side, h: b.h + JOSTLE.vault.over, crouch: JOSTLE.vault.crouch, air: false, airT: 0 };
  return true;
}

// Stoß: kurzes Ausholen, dann fliegt der Vordermann beiseite (Enemy.update, Zustand 'shove')
function startShove(e, b) {
  e.state = 'shove'; e.t = JOSTLE.shove.windup; e.vx = 0; e.hasToken = false;
  e.shoveAt = b;
  return true;
}

/* ---------- Zangenschlag (nur Hart, tierAI().pincer) ----------
   Höchstens alle tierAI().pincer Sekunden stimmen sich zwei lauernde Nahkämpfer auf gegenüberliegenden Seiten ab:
   beide bekommen ein Token (auch über die Zahl der Angreifer hinaus), rücken heran und holen im selben Augenblick aus.
   Der Block deckt nur eine Seite – rollen oder einen vorher wegtreten. Nie zwei Schwergewichte, nie in der Atempause
   des Angriffsdirektors, nie im Bosskampf. Bricht ab, wenn einer taumelt, fällt, die Seite wechselt oder zu lange braucht. */
function updatePincer(g, dt) {
  const p = g.player, A = tierAI();
  if (g.pincerFx) {
    const fx = g.pincerFx;
    fx.t += dt;
    if (fx.t >= fx.dur) {
      // überstanden: keiner der beiden hat voll getroffen (Statistik)
      if (!p.dead && fx.a.lastRes !== 'hit' && fx.b.lastRes !== 'hit') Stats.add('pincers');
      g.pincerFx = null;
    }
  }
  const pc = g.pincer;
  if (pc) {
    const sideOf = (e) => (e.x >= p.x ? 1 : -1);
    const fine = (e, s) => !e.dead && e.state === 'move' && sideOf(e) === s && g.enemies.includes(e);
    pc.t -= dt;
    if (p.dead || g.stage !== 'wave' || pc.t <= 0 || !fine(pc.a, pc.sa) || !fine(pc.b, pc.sb)) {
      for (const e of [pc.a, pc.b]) if (e.state === 'move') e.hasToken = false;
      g.pincer = null;
      g.pincerT = PINCER.retry;
      return;
    }
    const ready = (e) => Math.abs(p.x - e.x) <= e.reach + p.w / 2 - 2;
    if (p.onGround && ready(pc.a) && ready(pc.b)) {
      pc.a.startWindup(g); pc.b.startWindup(g);
      g.pincerFx = { a: pc.a, b: pc.b, t: 0, dur: Math.max(pc.a.windupDur, pc.b.windupDur) + 0.15 };
      g.meleeGapT = A.stagger;
      g.pincer = null;
      g.pincerT = A.pincer;
      Sfx.pincer();
    }
    return;
  }
  // ruht in Wellen mit der Formation Hinterhalt (sonst Angriff von zwei Seiten und im Rücken zugleich)
  if (A.pincer <= 0 || g.stage !== 'wave' || g.wave < PINCER.fromWave || g.form.id === 'ambush' || p.dead || g.state !== 'PLAYING') return;
  g.pincerT -= dt;
  if (g.pincerT > 0 || g.reliefT > 0 || p.hp < p.maxHp * A.lowHp) return;
  // je Seite der nächste lauernde Nahkämpfer
  let left = null, right = null;
  // Flieger (Harpyie), Eingegrabene und körperlose Geisterritter nehmen nicht teil
  const free = (e) => !(e.dead || e.bounty || e.duelist || e.T.ranged || e.state !== 'move' || e.hasToken || e.cooldown > 0 || e.feeding
    || e.fly || e.incorporeal || e.ghost || !e.onScreen(g));
  for (const e of g.enemies) {
    if (!free(e)) continue;
    const d = Math.abs(e.x - p.x);
    if (d > e.waitDist + 60) continue;
    if (e.x < p.x) { if (!left || d < Math.abs(left.x - p.x)) left = e; }
    else if (!right || d < Math.abs(right.x - p.x)) right = e;
  }
  // fehlt eine Seite, kann ein Leerenpirscher der zweite Partner sein: er blinzelt auf die Gegenseite
  if (!!left !== !!right) {
    const have = left || right, side = left ? 1 : -1;
    const vs = g.enemies.find((e) => e !== have && soulOf(e.type) === 'voidstalker' && free(e) && !(e.wardT > 0) && Math.abs(e.x - p.x) < 600);
    if (vs) {
      vs.x = clamp(p.x + side * vs.waitDist, Arena.l + 30, Arena.r - 30);
      vs.facing = p.x >= vs.x ? 1 : -1;
      fxBurst(g, vs.x, vs.y - vs.h * 0.5, { n: 18, jx: vs.w / 3, jy: vs.h / 3, colors: ['#c08aff', '#7a4ad8', '#ffffff'], spread: Math.PI * 2, speed: [40, 160], life: [0.2, 0.4], size: [1, 2.4], grav: 0, add: true, ground: false });
      Sfx.blink();
      if (left) right = vs; else left = vs;
    }
  }
  if (!left || !right || (left.T.role === 'heavy' && right.T.role === 'heavy')) return;
  left.hasToken = right.hasToken = true;
  g.pincer = { a: left, b: right, sa: -1, sb: 1, t: PINCER.gather };
}

/* ---------- Geschosse (Pfeil, Gift, Speer, Feuer; Netz und Bogenwürfe: js/traits.js) ---------- */
function spawnProjectile(g, e) {
  const a = {
    kind: e.T.proj || 'arrow',
    x: e.x + e.facing * 18,
    y: GROUND_Y - ARROW.height,
    vx: e.facing * ARROW.speed,
    dmg: e.dmg,
    life: 4,
    dead: false,
    src: e.type,          // Gegnerart (Todesursache in der Statistik)
    shooter: e,           // Schütze (Blutdurst, js/hauntings.js)
  };
  // Barbar in der Luft: auf die Höhe zielen, in der er beim Eintreffen sein wird (landet er vorher, bleibt der Schuss flach)
  const p = g.player;
  if (!p.onGround && !p.smash) {
    const t = Math.max(0.05, Math.abs(p.x - a.x) / ARROW.speed);
    if (t < p.landIn()) {
      const feet = p.y + p.vy * t + 0.5 * PLAYER.gravity * t * t;
      a.vy = clamp((feet - p.bodyH / 2 - a.y) / t, -AIR.aimVyMax, AIR.aimVyMax);
    }
  }
  g.arrows.push(a);
  return a;
}
