'use strict';

/* =========================================================
   Bosse: nach der fünften Welle jedes Abschnitts ein eigener
   Kampf in einer gesperrten Arena (ein Bildschirm breit).
   Jeder Boss verlangt eine eigene Taktik und hat zwei Phasen,
   Baal im Höllengemäuer drei.
   Ab Hart sind die Bosse erwacht (NG_PLUS.awake): frühere Phasengrenzen
   (wake) und je ein neuer Kniff (b.awake). Im Albtraum (NG_PLUS.dream)
   sind sie zudem entfesselt: eine dritte Phase bei BOSS_WAKE.unchain,
   in der das Echo des zuletzt besiegten Bosses im Herzschlag mitkämpft;
   Baal ruft in seiner letzten Phase alle vier Echos im Wechsel.

     ruins  – Blutgötze: zurückgetretene Schädel verletzen ihn und brechen sein Siegel auf (Nahkampf-Fenster);
              Blutsichel (ducken), in Phase 2 rückt er vor, Schädel treiben ihn zurück, Blutpilger heilen ihn
     forest – Spinnenkönigin: hängt hoch oben, nur Sprunghiebe treffen
     swamp  – Moorhydra: Köpfe, die danebenbeißen, stecken fest
     cave   – Vharog: Knochenschild vorn, Rückentreffer reizen ihn zum Rückhieb, Ansturm in die Wand betäubt ihn, Kreischen stößt weg
     hell   – Baal: Kugeln zurücktreten → parieren → Herz und Erdspalter

   Ablauf (js/game.js): startBoss → Boss.update → bossDie → bossCleared.
   Geschosse der Bosse liegen mit boss: true in g.arrows (updateBossShot),
   eigene Gefahren in g.hazards (updateBossHazard). Gezeichnet wird alles
   in js/bossart.js. Texte: boss.<id>, boss.<id>.sub, boss.<id>.p2/p3,
   fx.* und hint.boss.* in js/i18n.js.

   Hooks je Boss (BOSS_DEFS):
     init(b, g)          Startwerte
     update(b, g, dt)    Kampf (nur im Modus 'fight' und solange der Barbar lebt)
     idle(b, g, dt)      Auftritt, Phasenwechsel, Barbar tot
     parts(b)            Trefferzonen: { x, y, w, h, mul?, clang?, hit?(g, kind, dmg, dir), smash?(g) }
     target(b)           Ziel eines zurückgetretenen Geschosses (oder null)
     phase(b, g)         beim Phasenwechsel
     bbox(b)             Bereich, den die Zeichnung belegt (zum Backen)
   ========================================================= */

const BOSS = {
  arena: [480, 1440],   // gesperrter Bildschirm in der Arenamitte
  intro: 2.8,           // Auftritt: unverwundbar, greift nicht an
  phaseT: 2.2,          // Phasenwechsel
  dieT: 3.4,            // Todeskampf, danach Belohnung (Baal: länger)
  score: 5000,          // Punkte × Platz im Durchgang (1 = Ruinen … 5 = Hölle)
  gold: 45,             // Gold × Platz im Durchgang
  backT: 0.42,          // Flugzeit eines zurückgetretenen Geschosses
  kickPad: 20,          // der Tritt erreicht Geschosse etwas großzügiger
};
const BOSS_IDS = ['ruins', 'forest', 'swamp', 'cave', 'hell'];
const bossNo = (id) => BOSS_IDS.indexOf(id) + 1;   // Heimatplatz (gewohnte Folge)
/* Tiefenfaktor: die Portale stellen jeden mittleren Boss an jeden Platz. Leben und Schaden skalieren mit
   k[Platz] / k[Heimatplatz], die Pausen gedämpft (÷ Faktor^tempoExp). Ruinen und Hölle stehen immer gleich. */
const BOSS_DEPTH = { k: { 2: 0.85, 3: 1.0, 4: 1.15 }, tempoExp: 0.5 };
// Platz des Bosses in diesem Durchgang (?depth= erzwingt ihn für den Boss aus ?boss=)
const bossPos = (id) => (typeof START_DEPTH !== 'undefined' && START_DEPTH && id === START_BOSS ? START_DEPTH : realmPos(id) || bossNo(id));
function bossDepth(id, D) {
  const k = BOSS_DEPTH.k, at = k[bossPos(id)], home = k[D.home || bossNo(id)];
  return at && home ? at / home : 1;
}
/* Entfesselt (Albtraum): unchain = Lebensanteil, ab dem die dritte Phase beginnt, unchainTempo = Faktor auf die Pausen
   in dieser Phase, echoWarn = Vorwarnung (s) der Echos ohne eigene (Netz, Giftlache), rotate = so viele Herzschläge
   ruft Baal dasselbe Echo, bevor das nächste folgt */
const BOSS_WAKE = { unchain: 0.25, unchainTempo: 0.85, echoWarn: 0.9, rotate: 4 };
// Baals letzte Gestalt ruft die vier Echos dieses Durchgangs in Pfadfolge
const echoRotation = () => realmOrder().slice(0, 4);
// Farbe der Echo-Warnkreise je Herkunft
const ECHO_COL = { ruins: '#ff6a5a', forest: '#d8d0ff', swamp: '#9ae05a', cave: '#e0a84a', hell: '#ff8a2a' };

/* ---------------- Hilfen ---------------- */
function bossShot(g, o) {
  const s = Object.assign({ boss: true, t: 0, life: 8, vx: 0, vy: 0, grav: 0, r: 12, dead: false, mode: 'fly' }, o);
  g.arrows.push(s);
  return s;
}

// Wurf im Bogen: landet nach T Sekunden bei (tx, ty)
function lobShot(s, tx, ty, T, grav) {
  s.mode = 'lob'; s.grav = grav; s.tx = tx;
  s.vx = (tx - s.x) / T;
  s.vy = (ty - s.y - 0.5 * grav * T * T) / T;
}

function bossSpawnAdd(g, type, x, o = {}) {
  x = clamp(x, Arena.l + 40, Arena.r - 40);
  const e = new Enemy(type, x, g.diff, { elite: false, hpMul: o.hpMul || 1 });
  e.facing = g.player.x >= x ? 1 : -1;
  g.enemies.push(e);
  g.portals.push({ x, t: 0, dur: 1.1, h: e.h });
  fxBurst(g, x, GROUND_Y - e.h / 2, { n: 12, jx: 10, jy: e.h / 2, colors: ['#5a2a7a', '#8a4ab0', '#2a1438'], angle: -Math.PI / 2, spread: 2.5, speed: [10, 60], life: [0.5, 1.0], grav: -40, add: true, ground: false });
  return e;
}
const addsAlive = (g) => g.enemies.reduce((n, e) => n + (e.dead ? 0 : 1), 0);

// Schaden am Barbaren mit den Werten des Durchlaufs (New Game+)
const bossHurt = (g, b, base, x, o) => damagePlayer(g, Math.round(base * b.N.dmg), x, o || {});
// Zurückgetretene Geschosse: fester Anteil des Lebens (in NG+ mehr Treffer nötig)
const kickDmg = (b, frac) => Math.ceil(b.maxHp * frac / Math.sqrt(b.N.hp));

// Abschnitt am Boden, in dem sich der Barbar befindet (für Bodenwellen und Explosionen)
const playerLow = (p, h = 60) => p.y > GROUND_Y - h;

/* ---------------- Der Boss ---------------- */
class Boss {
  constructor(id, g) {
    this.id = id; this.D = BOSS_DEFS[id];
    // Faktoren der Schwierigkeitsstufe; Leben und Schaden der Bosse eigens (bossHp/bossDmg), damit
    // die Erleichterungen der Stufe Normal nur die Wellen betreffen
    const N = ngOf(g.ng);
    this.N = { ...N, hp: N.bossHp * (cursed('lords') ? CURSE.lords : 1), dmg: N.bossDmg };   // Fluch Zorn der Fürsten
    // Tiefenfaktor: ein Boss fern seines gewohnten Platzes wird zäher bzw. schwächer
    this.depth = bossDepth(id, this.D);
    this.N.hp *= this.depth; this.N.dmg *= this.depth; this.N.tempo /= this.depth ** BOSS_DEPTH.tempoExp;
    this.awake = !!N.awake;      // Hart, Albtraum: frühere Phasengrenzen und ein neuer Kniff
    this.unchained = !!N.dream;  // Albtraum: dritte Phase mit Echo
    this.maxHp = Math.round(this.D.hp * this.N.hp);
    this.mode = 'intro'; this.t = BOSS.intro;
    this.phase = 0;
    this.anim = 0; this.flash = 0; this.clangT = 0;
    this.dead = false; this.dieT = 0; this.done = false;
    this.act = 'idle'; this.at = 1; this.n = 0;
    this.tell = null;          // Ankündigung über dem Boss: { x, y, red }
    this.shake = 0;
    this.D.init(this, g);
    this.hp = this.maxHp; this.hpLag = this.maxHp;
    // Lebensgrenzen der Phasen (absolute Werte; die Hydra legt sie selbst fest); erwacht früher
    if (!this.phaseHp) this.phaseHp = ((this.awake && this.D.wake) || this.D.phases || []).map((f) => Math.round(this.maxHp * f));
    // Entfesselt: eine weitere Phase gegen Ende (nicht Baal – er ruft in seiner letzten Phase alle Echos)
    this.unchainPhase = -1;
    if (this.unchained && this.id !== 'hell') {
      const base = this.D.unchainBase ? this.D.unchainBase(this) : this.maxHp;
      this.phaseHp.push(Math.round(base * BOSS_WAKE.unchain));
      this.unchainPhase = this.phaseHp.length;
    }
    this.echo = null; this.echoAll = false; this.echoPrev = undefined;
  }

  // Pausen und Ausholzeiten werden in NG+ kürzer
  cd(s) { return s * this.N.tempo; }
  get introK() { return this.mode === 'intro' ? clamp(1 - this.t / BOSS.intro, 0, 1) : 1; }
  get phases() { return this.phaseHp.length + 1; }

  parts() { return this.mode === 'fight' && this.D.parts ? this.D.parts(this) : []; }

  update(dt, g) {
    this.anim += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.clangT = Math.max(0, this.clangT - dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    if (this.hpLag > this.hp) this.hpLag = Math.max(this.hp, this.hpLag - this.maxHp * 0.25 * dt);
    else this.hpLag = this.hp;

    if (this.dead) {
      this.dieT += dt;
      if (this.D.dying) this.D.dying(this, g, dt);
      const bb = this.D.bbox(this);
      if (Math.random() < dt * 14) {
        const x = bb.x + rand(0.15, 0.85) * bb.w, y = bb.y + rand(0.2, 0.9) * bb.h;
        fxBurst(g, x, y, { n: 10, jx: 10, jy: 10, colors: this.D.blood.concat(['#ffb35a', '#ffe080']), spread: Math.PI * 2, speed: [40, 200], life: [0.3, 0.8], size: [1.5, 3.5], grav: 200, add: true, ground: false });
        if (Math.random() < 0.3) { Sfx.boom(); addShake(g, 6); }
      }
      if (this.dieT >= (this.D.dieT || BOSS.dieT) && !this.done) { this.done = true; bossCleared(g); }
      return;
    }
    if (this.mode === 'intro' || this.mode === 'phase') {
      this.t -= dt;
      this.tell = null;
      if (this.D.idle) this.D.idle(this, g, dt);
      if (this.t <= 0) {
        this.mode = 'fight';
        if (this.D.start) this.D.start(this, g);
      }
      return;
    }
    if (g.player.dead) { this.tell = null; if (this.D.idle) this.D.idle(this, g, dt); return; }
    if (this.echo || this.echoAll) bossEcho(g, this);
    this.D.update(this, g, dt);
  }
}

/* ---------------- Schaden, Phasen, Tod ---------------- */
// Blut und Zahl ohne Lebensabzug (z. B. nachgewachsene Hydraköpfe)
function bossHitFx(g, b, dmg, x, y, kind) {
  fxBurst(g, x, y, { n: kind === 'kick' ? 6 : 12, colors: b.D.blood, spread: Math.PI * 2, speed: [80, 300], life: [0.35, 0.7], size: [1.5, 3.2], grav: 800 });
  fxSparks(g, x, y, x >= g.player.x ? 1 : -1, undefined, 6);
  fxText(g, x + rand(-10, 10), y - 20, fmtInt(Math.round(dmg)),
    kind === 'bleed' ? '#ff5a5a' : kind === 'whirl' || kind === 'smash' || kind === 'back' ? '#ffcf6a' : kind === 'kick' ? '#d8c8b0' : '#fff2dc',
    kind === 'slash' || kind === 'back' ? 20 : kind === 'bleed' ? 13 : 15, 0.7);
}

// gibt true zurück, wenn der Treffer zählte
function bossDamage(g, b, dmg, x, y, kind) {
  if (!b || b.mode !== 'fight' || b.dead) return false;
  if (Dev.oneHit) dmg = Math.max(dmg, b.hp);   // Developer-Modus: jeder Hieb bis zur nächsten Phasengrenze
  dmg = Math.max(1, Math.round(dmg));
  b.hp -= dmg;
  Stats.hit(dmg);
  b.flash = 0.1;
  g.comboHits++;
  g.bestMult = Math.max(g.bestMult, comboMult(g));
  bossHitFx(g, b, dmg, x, y, kind);
  const next = b.phaseHp[b.phase];
  if (next !== undefined && b.hp <= next) {
    b.hp = Math.max(1, next);
    bossPhase(g, b);
  } else if (b.hp <= 0) bossDie(g, b);
  return true;
}

// Hieb auf eine unverwundbare Stelle: Funken, Klirren, Hinweis (nicht zu oft)
function bossClang(g, b, x, y, key) {
  fxSparks(g, x, y, x >= g.player.x ? -1 : 1, ['#ffffff', '#b8cfff', '#8fa8d8'], 10);
  Sfx.clang();
  g.hitstop = Math.max(g.hitstop, 0.03);
  if (b.clangT <= 0) {
    b.clangT = 1.2;
    fxText(g, x, y - 30, tr(key || 'fx.bossImmune'), '#9fb4d8', 14, 1.0);
  }
}

function bossPhase(g, b) {
  b.phase++;
  b.mode = 'phase'; b.t = BOSS.phaseT;
  b.tell = null;
  g.arrows = g.arrows.filter((a) => !a.boss);
  g.hazards = g.hazards.filter((h) => h.kind === 'lava' || h.kind === 'crater');
  g.hitstop = Math.max(g.hitstop, 0.15);
  addShake(g, 14);
  b.shake = 10;
  Sfx.bossPhase();
  if (b.phase === b.unchainPhase) { bossUnchain(g, b); return; }   // Albtraum: entfesselt, das Muster bleibt
  b.act = 'idle'; b.at = 1;
  const title = tr(b.awake ? 'boss.phaseAwake' : 'boss.phase', { n: fmtInt(b.phase + 1) });
  g.banners.push({ title, sub: tr('boss.' + b.id + '.p' + (b.phase + 1)), dur: 2.4, t: 0, boss: true });
  if (b.D.phase) b.D.phase(b, g);
  // Baal im Albtraum: in seiner letzten Gestalt kehren alle Echos wieder
  if (b.unchained && b.id === 'hell' && b.phase === b.phaseHp.length) {
    b.echoAll = true;
    b.N.tempo *= BOSS_WAKE.unchainTempo;
    g.banners.push({ title: tr('boss.unchained'), sub: tr('boss.echo.all'), dur: 2.6, t: 0, boss: true });
    // und der Schattenbarbar tritt ein letztes Mal an seine Seite (js/shadow.js), mit Wirbel
    const p = g.player;
    spawnShadow(g, p.x < (Arena.l + Arena.r) / 2 ? Arena.r - 120 : Arena.l + 120, { realm: 'hell', whirl: true, hpMul: SHADOW.baalHp });
  }
}

/* ---------------- Entfesselt (Albtraum): das Echo des vorigen Bosses ---------------- */
// Echo = der zuletzt besiegte Boss dieses Durchlaufs; der erste Boss hat kein Vorbild – der Traum erinnert sich an Baal
function bossUnchain(g, b) {
  const last = g.bossesSlain.length ? g.bossesSlain[g.bossesSlain.length - 1].id : null;
  b.echo = last && last !== b.id && BOSS_IDS.includes(last) ? last : 'hell';
  b.N.tempo *= BOSS_WAKE.unchainTempo;            // holt schneller aus
  g.banners.push({ title: tr('boss.unchained'), sub: tr('boss.echo.' + b.echo), dur: 2.6, t: 0, boss: true });
}

// im Takt des Herzschlags: das Echo schickt seine Gefahr (Baal: alle vier im Wechsel)
function bossEcho(g, b) {
  const f = tierBeat(g.time), wrapped = f < (b.echoPrev === undefined ? f : b.echoPrev);
  b.echoPrev = f;
  if (!wrapped) return;
  const rot = echoRotation();
  const id = b.echoAll ? rot[Math.floor(g.time / (TIER_BEAT * BOSS_WAKE.rotate)) % rot.length] : b.echo;
  spawnEcho(g, b, id);
}

function spawnEcho(g, b, id) {
  const p = g.player, px = clamp(p.x, Arena.l + 40, Arena.r - 40);
  const dmg = (n) => Math.round(n * b.N.dmg);
  switch (id) {
    case 'ruins': {        // Bodenwelle vom fernen Rand – springen
      const from = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
      g.hazards.push({ kind: 'wave', x: from > 0 ? Arena.r - 30 : Arena.l + 30, dir: -from, t: 0, dmg: dmg(14) });
      Sfx.stomp(); addShake(g, 5);
      break;
    }
    case 'forest':         // Netz am Boden unter dem Barbaren
    case 'swamp':          // Giftlache unter dem Barbaren
      g.hazards.push({ kind: 'echo', echo: id, x: px, t: 0 });
      Sfx.burrow();
      break;
    case 'cave':           // Geröll: einer auf den Barbaren, einer daneben
      g.hazards.push({ kind: 'rubble', cave: true, x: px, t: 0, dmg: dmg(14) });
      g.hazards.push({ kind: 'rubble', cave: true, x: clamp(px + (Math.random() < 0.5 ? -1 : 1) * rand(120, 200), Arena.l + 40, Arena.r - 40), t: -0.3, dmg: dmg(14) });
      break;
    default:               // 'hell' – Feuersäule unter dem Barbaren
      g.hazards.push({ kind: 'pillar', x: px, t: 0, dmg: dmg(18) });
      Sfx.shoot('fire');
  }
}

// Gefolge zerfällt zu Asche – ohne Punkte, Gold, Heilung oder Todeseffekte (Imp-Explosion)
function dissolveAdds(g) {
  for (const e of g.enemies) {
    if (e.dead) continue;
    e.dead = true;
    fxBurst(g, e.x, e.y - e.h / 2, { n: 20, jx: e.w / 2, jy: e.h / 2, colors: ['#3a3438', '#59505a', '#ff7a2a'], angle: -Math.PI / 2, spread: 1.8, speed: [20, 110], life: [0.6, 1.2], grav: -60, ground: false });
  }
}

function bossDie(g, b) {
  b.hp = 0; b.dead = true; b.mode = 'dead'; b.dieT = 0; b.tell = null;
  dissolveAdds(g);        // Gefolge zerfällt mit seinem Herrn
  g.arrows = g.arrows.filter((a) => !a.boss);
  g.hazards = [];
  g.player.dot = null;      // Brand/Gift des Bosses erlischt mit ihm – sonst stirbt man noch im Todeskampf
  g.hitstop = Math.max(g.hitstop, 0.3);
  addShake(g, 18);
  Sfx.bossDie();
  const no = bossPos(b.id);   // Lohn nach Platz im Durchgang – die Summe je Durchgang bleibt gleich
  const pts = addScore(g, BOSS.score * no);
  const bb = b.D.bbox(b), cx = clamp(bb.x + bb.w / 2, g.cam.x + 200, g.cam.x + VIEW_W - 200);
  fxText(g, cx, bb.y + 40, tr('fx.bossSlain'), '#ffd34a', 26, 2.4);
  fxText(g, cx, bb.y + 72, '+' + fmtInt(pts), '#ffb35a', 20, 2.4);
  spillGold(g, cx, bb.y + bb.h * 0.6, Math.round(BOSS.gold * no * (1 + GOLD.perWave * (g.wave - 1))), 30);
}

/* ---------------- Angriffe des Barbaren auf den Boss (aus js/combat.js) ---------------- */
// eine Trefferzone treffen; Ergebnis: 'hit' | 'clang' | null
function bossPartHit(g, b, part, dmg, kind, dir) {
  const cx = part.x + part.w / 2, cy = part.y + part.h / 2;
  if (part.hit) return part.hit(g, kind, dmg, dir);
  if (part.clang) { bossClang(g, b, cx, cy, part.clang); return 'clang'; }
  return bossDamage(g, b, dmg * (part.mul || 1), cx, cy, kind) ? 'hit' : null;
}

// Hieb oder Tritt: jeder Angriff trifft den Boss höchstens einmal
function bossStrike(g, p, a, box) {
  const b = g.boss;
  if (!b || a.hit.has(b)) return null;
  for (const part of b.parts()) {
    if (!aabb(box, part)) continue;
    a.hit.add(b);
    // Pulshieb (Baals Traum): auch gegen Bosse, aber schwächer
    const pulse = pulseNow(g);
    if (pulse) { Sfx.pulse(); Stats.add('pulses'); }
    const res = bossPartHit(g, b, part, a.cfg.dmg * (pulse ? DREAM.pulseBoss : 1), a.type, p.facing);
    if (res === 'hit' && a.type === 'slash') {
      bossHex(g, b, part, p.facing);        // Fluchmal (Vesh'kar, js/combat.js)
      bossBleedOn(g, b, part);              // Blutung (Rhazka)
    }
    return res;
  }
  return null;
}

// Wirbel (dmg: Endschlag der Schlachtmühle, sonst ein gewöhnlicher Wirbeltreffer)
function bossWhirl(g, p, dmg = p.whirlDmg) {
  const b = g.boss;
  if (!b) return false;
  const rad = p.whirlRadius, cy = p.y - 40;
  for (const part of b.parts()) {
    const dx = clamp(p.x, part.x, part.x + part.w) - p.x, dy = clamp(cy, part.y, part.y + part.h) - cy;
    if (Math.abs(dx) > rad || Math.abs(dy) > rad) continue;
    const hit = bossPartHit(g, b, part, dmg * (pulseNow(g) ? DREAM.pulseBoss : 1), 'whirl', dx >= 0 ? 1 : -1) === 'hit';
    if (hit) { bossHex(g, b, part, dx >= 0 ? 1 : -1); bossBleedOn(g, b, part); }
    return hit;
  }
  return false;
}

// Erdspalter: trifft Zonen nahe am Boden; manche reagieren eigens (Baals Faust)
function bossSmash(g, p, rad) {
  const b = g.boss;
  if (!b) return false;
  for (const part of b.parts()) {
    if (part.y + part.h < GROUND_Y - 40) continue;
    const dx = clamp(p.x, part.x, part.x + part.w) - p.x;
    if (Math.abs(dx) > rad) continue;
    if (part.smash) { part.smash(g); return true; }
    const hit = bossPartHit(g, b, part, p.smashDmg, 'smash', dx >= 0 ? 1 : -1) === 'hit';
    if (hit) bossHex(g, b, part, dx >= 0 ? 1 : -1);
    return hit;
  }
  return false;
}

// zurückgeworfenes Geschoss der Spiegelklinge
function bossMirrorHit(g, a) {
  const b = g.boss;
  if (!b) return false;
  for (const part of b.parts()) {
    if (Math.abs(a.x - (part.x + part.w / 2)) > part.w / 2 + 12 || a.y < part.y - 20 || a.y > part.y + part.h + 20) continue;
    bossPartHit(g, b, part, a.dmg * 2, 'slash', Math.sign(a.vx) || 1);
    return true;
  }
  return false;
}

// Tritt gegen Geschosse: tretbare fliegen zurück, Stachelkugeln verletzen
function bossKick(g, p, a, box) {
  let landed = false;
  const k = BOSS.kickPad;
  const kb = { x: box.x - k, y: box.y - k, w: box.w + 2 * k, h: box.h + 2 * k };
  for (const s of g.arrows) {
    if (!s.boss || s.dead || s.mode === 'back' || a.hit.has(s) || (!s.kickable && !s.spiked)) continue;
    if (!aabb(kb, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })) continue;
    a.hit.add(s);
    if (s.spiked) {
      fxText(g, p.x, p.y - 124, tr('fx.spiked'), '#ff6a4a', 15, 1.0);
      fxSparks(g, s.x, s.y, -p.facing, ['#ffffff', '#c8ccd8', '#ff6a4a'], 10);
      damagePlayer(g, s.dmg, s.x, { unblockable: true });
      continue;
    }
    kickBack(g, p, s);
    landed = true;
  }
  return landed;
}

function kickBack(g, p, s) {
  const b = g.boss;
  const tg = b && b.D.target ? b.D.target(b) : null;
  if (!tg) { shotBreak(g, s); return; }
  s.mode = 'back'; s.friendly = true;
  s.x0 = s.x; s.y0 = s.y; s.tx = tg.x; s.ty = tg.y; s.t = 0;
  s.life = 3;
  g.hitstop = Math.max(g.hitstop, 0.07);
  addShake(g, 5);
  addScore(g, 50);
  p.gainEnergy(6);
  fxText(g, p.x + p.facing * 30, p.y - 110, tr('fx.kickBack'), '#ffd34a', 16, 0.8);
  fxBurst(g, s.x, s.y, { n: 14, colors: ['#ffffff', '#ffe080', '#ffb35a'], spread: Math.PI * 2, speed: [60, 220], life: [0.15, 0.35], size: [1, 2.4], grav: 0, add: true, ground: false });
  Sfx.kickBack();
}

/* ---------------- Geschosse der Bosse ---------------- */
function shotBreak(g, s) {
  s.dead = true;
  const col = s.kind === 'orb' ? ['#ffe080', '#ff9a3a', '#ff4a1a'] : s.kind === 'spike' ? ['#c8ccd8', '#7a8090', '#ffffff']
    : s.kind === 'web' ? ['#ffffff', '#c8c8d8'] : s.kind === 'venom' ? ['#b8ff7a', '#7ac83a']
    : s.kind === 'sickle' ? ['#ff3a2a', '#ff8a6a', '#8a0a0a'] : ['#e8dcc8', '#ff7a2a', '#ffb35a'];
  fxBurst(g, s.x, s.y, { n: 14, colors: col, spread: Math.PI * 2, speed: [60, 220], life: [0.2, 0.5], size: [1.2, 3], grav: 400, add: s.kind === 'orb' || s.kind === 'skull' });
}

function shotGround(g, s) {
  const p = g.player, floor = GROUND_Y - s.r;
  switch (s.land) {
    case 'roll':
      if (!s.landed) {
        s.landed = true;
        // direkt auf dem Barbaren gelandet: der Schädel zerplatzt
        if (Math.abs(p.x - s.x) < 44 && playerLow(p, 70)) {
          s.dead = true;
          explode(g, s.x, 46, s.dmg, ['#ffe080', '#ff7a2a', '#ffffff', '#c83a14']);
          return;
        }
        s.mode = 'roll';
        s.vx = (p.x >= s.x ? 1 : -1) * s.rollV;
        s.vy = -170; s.grav = 1500;
        Sfx.land();
        dust(g, s.x, 4);
      }
      s.y = floor;
      if (s.vy > 0) s.vy = 0;
      return;
    case 'puddle':
      s.dead = true;
      g.hazards.push({ kind: 'puddle', x: s.x, t: 0, life: 4 });
      if (Math.abs(p.x - s.x) < 34 && playerLow(p)) afflict(g, 'poison', 2.5, 5);
      fxBurst(g, s.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#7ac83a', '#b8ff7a', '#3a6a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
      Sfx.poison();
      return;
    case 'web':
      s.dead = true;
      g.hazards.push({ kind: 'webzone', x: s.x, t: 0, life: 4.5 });
      return;
    case 'egg':
      s.dead = true;
      g.hazards.push({ kind: 'egg', x: s.x, t: 0, fuse: 1.6 });
      dust(g, s.x, 6);
      Sfx.land();
      return;
    default:
      shotBreak(g, s);
  }
}

function updateBossShot(g, s, dt) {
  const p = g.player, b = g.boss;
  s.t += dt; s.life -= dt;
  if (!b || b.dead || s.life <= 0) { shotBreak(g, s); return; }

  // zurückgetreten: fliegt im flachen Bogen auf die Schwachstelle
  if (s.mode === 'back') {
    const q = Math.min(1, s.t / BOSS.backT);
    s.x = lerp(s.x0, s.tx, q);
    s.y = lerp(s.y0, s.ty, q) - Math.sin(q * Math.PI) * 50;
    s.spin = (s.spin || 0) + dt * 30;
    if (Math.random() < 0.8) fxBurst(g, s.x, s.y, { n: 1, colors: ['#ffe080', '#ffb35a', '#ffffff'], spread: Math.PI * 2, speed: [10, 40], life: [0.15, 0.3], size: [1, 2.2], grav: 0, add: true, ground: false });
    if (q >= 1) {
      s.dead = true;
      fxBurst(g, s.x, s.y, { n: 30, colors: ['#ffe080', '#ff9a3a', '#ffffff', '#c83a14'], spread: Math.PI * 2, speed: [80, 300], life: [0.3, 0.7], size: [1.5, 3.5], grav: 200, add: true, ground: false });
      Sfx.boom();
      addShake(g, 9);
      if (b.D.kickHit) b.D.kickHit(b, g, s);
      else bossDamage(g, b, b.kickDmg, s.x, s.y, 'back');
    }
    return;
  }

  if (s.mode === 'home') {
    // Höllenkugel: schwebt auf Brusthöhe auf den Barbaren zu und lenkt träge nach
    const tx = p.x, ty = p.dead ? s.y : clamp(p.y - 38, GROUND_Y - 130, GROUND_Y - 34);
    const want = Math.atan2(ty - s.y, tx - s.x), cur = Math.atan2(s.vy, s.vx);
    let da = want - cur;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const a = cur + clamp(da, -s.turn * dt, s.turn * dt);
    s.vx = Math.cos(a) * s.speed; s.vy = Math.sin(a) * s.speed;
  } else s.vy += s.grav * dt;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.spin = (s.spin || 0) + dt * (s.mode === 'roll' ? s.vx / 14 : 8);

  if (s.mode !== 'home' && s.y >= GROUND_Y - s.r && s.vy >= 0) {
    shotGround(g, s);
    if (s.dead) return;
  }
  if (s.mode === 'roll') {
    if (Math.random() < dt * 30) fxBurst(g, s.x - Math.sign(s.vx) * s.r, GROUND_Y - 4, { n: 1, colors: s.kind === 'spike' ? ['#5a5060', '#8a8090'] : ['#ff7a2a', '#ffb35a', '#3a3040'], angle: -Math.PI / 2, spread: 1, speed: [20, 70], life: [0.2, 0.4], grav: -40, add: s.kind === 'skull', ground: false });
    if (s.x < Arena.l + 14 || s.x > Arena.r - 14) { shotBreak(g, s); return; }
  }
  if (s.x < Arena.l - 60 || s.x > Arena.r + 60 || s.y > GROUND_Y + 40) { s.dead = true; return; }

  if (p.dead) return;
  // Wirbel zerschlägt Geschosse
  if (p.whirl && Math.abs(s.x - p.x) < p.whirl.cfg.radius && Math.abs(s.y - (p.y - 40)) < 80) {
    shotBreak(g, s);
    Sfx.clang();
    return;
  }
  if (s.harm === false) return;           // harmlos (Spinneneier): fällt durch, schlüpft am Boden
  const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
  if (!aabb(box, p.hurtbox())) return;
  const from = s.vx > 0 ? s.x - 200 : s.x + 200;
  const res = damagePlayer(g, s.dmg, from, { unblockable: !!s.unblockable, slow: s.slow });
  if (res === 'ignored') return;          // durchgerollt
  if (res === 'hit' && s.burn) afflict(g, 'fire', 2, 4);
  if (res === 'hit' && s.poison) afflict(g, 'poison', 2.5, 5);
  if (s.kind === 'web' && res === 'hit') { s.dead = true; return; }
  shotBreak(g, s);
}

/* ---------------- Gefahren der Bosse (aus updateHazards, js/traits.js) ---------------- */
const RUBBLE = { warn: 1.0, w: 50 };
const LAVA = { min: 40, max: 230, dps: 3 };

function updateBossHazard(g, h, dt) {
  const p = g.player;
  switch (h.kind) {
    case 'echo':          // Echo-Warnkreis: nach BOSS_WAKE.echoWarn erscheint Netz oder Giftlache
      if (h.t >= BOSS_WAKE.echoWarn) {
        h.dead = true;
        if (h.echo === 'forest') g.hazards.push({ kind: 'webzone', x: h.x, t: 0, life: 3.5 });
        else {
          g.hazards.push({ kind: 'puddle', x: h.x, t: 0, life: 3.5 });
          fxBurst(g, h.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#7ac83a', '#b8ff7a', '#3a6a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
          Sfx.poison();
        }
      }
      break;
    case 'rubble':        // Geröll / Stalaktit: Schatten wächst, dann schlägt der Brocken ein
      if (!h.hit && h.t >= RUBBLE.warn) {
        h.hit = true;
        if (!p.dead && Math.abs(p.x - h.x) < RUBBLE.w / 2 + p.w / 2 && p.y > GROUND_Y - 130) damagePlayer(g, h.dmg, h.x, { unblockable: true });
        fxBurst(g, h.x, GROUND_Y - 8, { n: 18, jx: 14, colors: h.cave ? ['#4a4248', '#6a5e60', '#2a2428'] : ['#6a6270', '#8a8090', '#3a3440'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 900 });
        addShake(g, 5);
        Sfx.kickHit();
      }
      if (h.t >= RUBBLE.warn + 0.15) h.dead = true;
      break;
    case 'webzone':       // Netzteppich am Boden: verlangsamt
      if (!p.dead && p.onGround && Math.abs(p.x - h.x) < 56) {
        slowPlayer(g, 0.3, 13, 0.8);
      }
      if (h.t > h.life) h.dead = true;
      break;
    case 'egg':           // Eiersack: platzt auf, eine Spinne schlüpft
      if (h.t >= h.fuse) {
        h.dead = true;
        if (g.boss && !g.boss.dead && addsAlive(g) < 3) bossSpawnAdd(g, 'spider', h.x, { hpMul: 0.6 });
        fxBurst(g, h.x, GROUND_Y - 14, { n: 16, jx: 10, colors: ['#e8e0c8', '#a8d84a', '#7ab03a'], spread: Math.PI * 2, speed: [40, 160], life: [0.3, 0.6], grav: 600 });
        Sfx.burrow();
      }
      break;
    case 'breath': {      // Giftatem der Hydra: erst Ankündigung, dann Gaswolke über der halben Arena
      const live = h.t >= h.warn && h.t < h.warn + h.dur;
      if (live && !p.dead && p.x > h.l && p.x < h.r) afflict(g, 'poison', 2.5, h.dps);
      if (live && Math.random() < dt * 50) fxBurst(g, rand(h.l, h.r), GROUND_Y - rand(10, 150), { n: 1, colors: ['#9ae05a', '#5aa03a', '#c8ff9a'], spread: Math.PI * 2, speed: [10, 40], life: [0.6, 1.2], size: [2, 4], grav: -10, drag: 0.4, ground: false });
      if (h.t >= h.warn + h.dur) h.dead = true;
      break;
    }
    case 'lava': {        // Lava kriecht vom Arenarand herein (Breite steuert Baal)
      const edge = h.side < 0 ? Arena.l + h.w : Arena.r - h.w;
      const inside = h.side < 0 ? p.x < edge : p.x > edge;
      if (!p.dead && inside && p.y > GROUND_Y - 6) {
        const r = damagePlayer(g, h.dmg, h.side < 0 ? Arena.l : Arena.r, { unblockable: true, push: 420 });
        if (r === 'hit') afflict(g, 'fire', 1.5, LAVA.dps);
      }
      if (Math.random() < dt * (6 + h.w / 10)) {
        const x = h.side < 0 ? rand(Arena.l, edge) : rand(edge, Arena.r);
        fxBurst(g, x, GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.5, speed: [40, 140], life: [0.3, 0.7], size: [1, 2.6], grav: 200, add: true, ground: false });
      }
      break;
    }
  }
}

/* =========================================================
   Die einzelnen Bosse
   ========================================================= */
/* Blutgötze: pat1/pat2 = Angriffsfolge je Phase.
   SEAL: Siegelbruch – so viele Risse (zurückgetretene Schädel) lassen ihn vornübersacken; dann trifft jeder Hieb das offene
     Siegel (Zone sx/sy/sw/sh relativ zu Fuß und Absinken), bis time s um sind oder cap (Anteil Leben) erreicht ist.
     sink = so tief sackt er ab, in/out = Ab- und Aufrichten (s).
   ADVANCE (Phase 2): alle every s rückt er step px vor (dur s lang), bis vor ihm nur noch minRoom px Arena bleiben;
     jeder zurückgetretene Schädel drückt ihn push px zurück. An der Untergrenze holt er schneller aus (tempo).
   SICKLE: Blutsichel auf Kopfhöhe (y über dem Boden; ducken) bzw. am Boden (yLow; springen), gap = Abstand der Doppelsichel.
   PILGRIM (Phase 2): alle every s (zuerst nach first s) n Blutpilger vom linken Rand; wer den Götzen erreicht, kniet
     kneel s und heilt ihn um heal (nie über die Phasengrenze). */
const GOETZE = { x: 1300, wall: 175, headY: 330, throwT: 1.0, rollV: 240, rollV2: 300, kick: 0.045,
  pat1: ['throw', 'throw', 'slam', 'throw', 'sickle'], pat2: ['throw', 'sickle', 'throw', 'slam', 'throw', 'sickle'] };
const SEAL = { cracks: 3, time: 3.2, cap: 0.12, sink: 90, in: 0.4, out: 0.7, sx: -150, sy: 230, sw: 120, sh: 120 };
const ADVANCE = { every: 7, first: 2.5, step: 70, dur: 0.9, push: 50, shove: 320, minRoom: 300, tempo: 0.8 };
const SICKLE = { y: 84, yLow: 20, speed: 560, r: 14, dmg: 14, gap: 0.45, x: 250 };
const PILGRIM = { every: 15, first: 4, n: 2, heal: 0.05, kneel: 1.2, hp: 0.8, pace: 0.8 };
const QUEEN = { hangY: GROUND_Y - 285, lowY: GROUND_Y - 206, groundY: GROUND_Y - 48, w: 140, h: 92 };
const HYDRA = { bases: [690, 960, 1230], idleY: GROUND_Y - 250, regrow: 10, reach: 270 };
const VHAROG = { w: 84, h: 196, chargeH: 96, walk: 72, charge: 620, charge2: 730, shriekR: 230, shriekCd: 5, shriekCd2: 3.5,
  backMul: 0.5, wrathWind: 0.35, wrathWind2: 0.28 };   // Rückentreffer ohne Betäubung: halber Schaden, Rückhieb
const BAAL = { seat: 0.85, throneY: GROUND_Y - 102, w: 92, h: 214, heartHi: GROUND_Y - 248, heartLo: GROUND_Y - 96, kick: 0.05,
  awakeLava: 70 };   // erwacht: Lavabreite an jedem Rand schon ab Phase 1 (px)

const BOSS_DEFS = {
  /* ---------------- Blutruinen: der Blutgötze ---------------- */
  ruins: {
    hp: 600, phases: [0.5], wake: [0.6],
    blood: ['#6a6270', '#8a8090', '#3a3440'],
    init(b) {
      b.x = GOETZE.x; b.act = 'idle'; b.at = 1.2;
      b.arm = 0;         // 0 = Ruhe, 1 = ausgeholt (Wurf)
      b.fist = 0;        // 0 = Ruhe, 1 = erhoben, -1 = aufgeschlagen
      b.sweep = null;    // Armhaltung der Blutsichel: 'sweepWind' | 'sweep' | 'sweepLow'
      b.kickDmg = kickDmg(b, GOETZE.kick);
      b.cracks = 0;      // Risse im Brustsiegel (Siegelbruch)
      b.sink = 0;        // so tief ist er vornübergesackt (Einheiten)
      b.sealDmg = 0;     // Schaden am offenen Siegel in diesem Fenster
      b.advT = ADVANCE.every; b.shove = 0;     // Phase 2: Vorrücken, Rückdruck durch Schädel
      b.pilgrimT = PILGRIM.first;
    },
    bbox: (b) => ({ x: b.x - 260, y: GROUND_Y - 430, w: 420, h: 440 }),
    target: (b) => ({ x: b.x - 6, y: GROUND_Y - GOETZE.headY + b.sink }),
    // der ganze Götze ist Stein: Hiebe klirren ab – nur vornübergesackt liegt das offene Siegel frei
    parts(b) {
      const stone = { x: b.x - 150, y: GROUND_Y - 420 + b.sink, w: 300, h: 420 - b.sink, clang: 'fx.stone' };
      if (b.act !== 'slump') return [stone];
      const seal = { x: b.x + SEAL.sx, y: GROUND_Y - SEAL.sy + b.sink, w: SEAL.sw, h: SEAL.sh };
      seal.hit = (g, kind, dmg) => goetzeSealHit(g, b, seal, dmg, kind);
      return [seal, stone];
    },
    idle(b, g, dt) {
      b.arm = Math.max(0, b.arm - dt * 3); b.fist = 0; b.sweep = null;
      // ein Phasenwechsel (auch Entfesselt) beendet das Siegelfenster – er richtet sich auf
      if (b.act === 'slumpIn' || b.act === 'slump' || b.act === 'slumpOut') { b.act = 'idle'; b.at = 1; b.cracks = 0; }
      b.sink = Math.max(0, b.sink - dt * SEAL.sink / SEAL.out);
    },
    kickHit(b, g, s) {
      if (!bossDamage(g, b, b.kickDmg, s.x, s.y, 'back') || b.mode !== 'fight') return;
      // Phase 2: der eigene Zorn treibt ihn zurück
      if (b.phase > 0 && b.x + b.shove < GOETZE.x) {
        b.shove = Math.min(GOETZE.x - b.x, b.shove + ADVANCE.push);
        fxText(g, b.x - 150, GROUND_Y - 200, tr('fx.idolPushed'), '#ffd34a', 16, 0.9);
      }
      if (b.act === 'slumpIn' || b.act === 'slump' || b.act === 'slumpOut') return;
      b.cracks++;
      if (b.cracks < SEAL.cracks) {
        fxText(g, b.x - 40, GROUND_Y - 250, tr('fx.sealCrack', { n: fmtInt(b.cracks), max: fmtInt(SEAL.cracks) }), '#ff7a4a', 16, 1.0);
        return;
      }
      // Siegelbruch: er sackt vornüber, das Siegel liegt offen
      b.act = 'slumpIn'; b.at = SEAL.in; b.sealDmg = 0;
      b.arm = 0; b.fist = 0; b.sweep = null; b.tell = null; b.throws = 0;
      fxText(g, b.x - 60, GROUND_Y - 280, tr('fx.sealOpen'), '#ffd34a', 22, 1.6);
      g.hitstop = Math.max(g.hitstop, 0.12);
      addShake(g, 10); b.shake = 8;
      Sfx.quake();
    },
    update(b, g, dt) {
      const p = g.player, p2 = b.phase > 0;
      const minX = Arena.l + ADVANCE.minRoom + GOETZE.wall;
      const crowded = p2 && b.x <= minX + 1;
      const cd = (s) => b.cd(s) * (crowded ? ADVANCE.tempo : 1);   // an die Wand gedrängt: schneller
      // Rückdruck zurückgetretener Schädel (Phase 2)
      if (b.shove > 0) {
        const d = Math.min(b.shove, ADVANCE.shove * dt);
        b.x += d; b.shove -= d;
        if (Math.random() < dt * 30) fxBurst(g, b.x - 150, GROUND_Y - 4, { n: 1, colors: ['#4a4450', '#6a6270', '#8a8090'], angle: -Math.PI / 2, spread: 1.2, speed: [30, 110], life: [0.3, 0.6], grav: 500 });
      }
      // niemand kommt am Götzen vorbei
      const wall = b.x - GOETZE.wall;
      if (p.x > wall) { p.x = wall; if (p.kbVx > 0) p.kbVx = -p.kbVx * 0.4; }
      b.at -= dt;
      if (p2) {
        b.advT -= dt;
        b.pilgrimT -= dt;
        if (b.pilgrimT <= 0) { b.pilgrimT = PILGRIM.every; if (!g.enemies.some((e) => !e.dead && e.pilgrim)) goetzePilgrims(g, b); }
      }
      if (b.act !== 'slumpIn' && b.act !== 'slump' && b.act !== 'slumpOut') b.sink = Math.max(0, b.sink - dt * SEAL.sink / SEAL.out);
      switch (b.act) {
        case 'idle': {
          b.tell = null; b.sweep = null;
          b.arm = Math.max(0, b.arm - dt * 3);
          if (b.fist < 0) b.fist = Math.min(0, b.fist + dt * 2);
          if (b.at > 0) break;
          // Phase 2: er reißt sich vorwärts, solange vor ihm noch Platz ist
          if (p2 && b.advT <= 0 && b.x > minX + 1 && b.shove <= 0) {
            b.act = 'advance'; b.at = ADVANCE.dur; b.x0 = b.x; b.x1 = Math.max(minX, b.x - ADVANCE.step);
            b.tell = { x: b.x - 150, y: GROUND_Y - 330, red: false };
            Sfx.rumble(); addShake(g, 6);
            break;
          }
          const pat = p2 ? GOETZE.pat2 : GOETZE.pat1;
          const next = pat[b.n++ % pat.length];
          if (next === 'slam') { b.act = 'slamWind'; b.at = cd(p2 ? 0.9 : 1.05); Sfx.enemyWindup(true); }
          else if (next === 'sickle') { b.act = 'sickleWind'; b.at = cd(0.75); b.sweep = 'sweepWind'; Sfx.enemyWindup(false); }
          else { b.act = 'throwWind'; b.at = cd(0.75); b.throws = p2 ? 2 : 1; Sfx.enemyWindup(false); }
          break;
        }
        case 'advance': {
          const q = clamp(1 - b.at / ADVANCE.dur, 0, 1);
          b.x = lerp(b.x0, b.x1, easeOut(q));
          if (Math.random() < dt * 40) fxBurst(g, b.x - 160 + rand(-10, 10), GROUND_Y - 4, { n: 2, colors: ['#4a4450', '#6a6270', '#8a8090', '#3a3440'], angle: -Math.PI / 2, spread: 1.4, speed: [40, 160], life: [0.3, 0.7], size: [1.5, 3.5], grav: 600 });
          if (Math.random() < dt * 8) addShake(g, 3);
          if (b.at > 0) break;
          b.x = b.x1; b.tell = null;
          b.advT = ADVANCE.every;
          Sfx.stomp(); addShake(g, 8);
          b.act = 'idle'; b.at = cd(0.6);
          break;
        }
        case 'throwWind':
          b.arm = Math.min(1, b.arm + dt * 2.5);
          b.tell = { x: b.x - 150, y: GROUND_Y - 330, red: false };
          if (b.at > 0) break;
          // erwacht: Stachelkugeln schon in Phase 1 – erst hinsehen, dann treten
          goetzeThrow(g, b, p2 ? b.throws === 1 && Math.random() < 0.45 : b.awake && Math.random() < 0.3);
          b.arm = 0;
          if (--b.throws > 0) { b.at = cd(0.5); b.arm = 0.4; }
          else { b.act = 'idle'; b.at = cd(p2 ? 1.7 : 2.3); }
          break;
        case 'slamWind':
          b.fist = Math.min(1, b.fist + dt * 2);
          b.tell = { x: b.x - 190, y: GROUND_Y - 380, red: true };
          if (b.at > 0) break;
          b.fist = -1; b.tell = null;
          g.hazards.push({ kind: 'wave', x: b.x - 200, dir: -1, t: 0, dmg: Math.round(16 * b.N.dmg) });
          if (p2) for (let i = 0; i < 3; i++) g.hazards.push({ kind: 'rubble', x: rand(Arena.l + 60, wall - 20), t: -i * 0.35, dmg: Math.round(14 * b.N.dmg) });
          fxBurst(g, b.x - 190, GROUND_Y, { n: 30, jx: 30, colors: ['#4a4450', '#6a6270', '#8a1a1a'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.4, 0.8], size: [1.5, 3.5], grav: 800 });
          addShake(g, 12);
          Sfx.stomp();
          b.act = 'slamRec'; b.at = cd(0.7);
          break;
        case 'slamRec':
          if (b.at <= 0) { b.act = 'idle'; b.at = cd(p2 ? 1.0 : 1.4); }
          break;
        case 'sickleWind':
          b.tell = { x: b.x - 150, y: GROUND_Y - 330, red: false };
          if (b.at > 0) break;
          b.tell = null;
          goetzeSickle(g, b, false);
          b.sweep = 'sweep';
          // Phase 2: gleich darauf eine zweite Sichel am Boden – erst ducken, dann springen
          if (p2) { b.act = 'sickleGap'; b.at = SICKLE.gap; }
          else { b.act = 'sickleRec'; b.at = 0.35; }
          break;
        case 'sickleGap':
          if (b.at > SICKLE.gap * 0.5) break;
          b.sweep = 'sweepLow';
          if (b.at > 0) break;
          goetzeSickle(g, b, true);
          b.act = 'sickleRec'; b.at = 0.35;
          break;
        case 'sickleRec':
          if (b.at > 0) break;
          b.sweep = null;
          b.act = 'idle'; b.at = cd(p2 ? 1.5 : 1.9);
          break;
        case 'slumpIn':
          b.sink = SEAL.sink * clamp(1 - b.at / SEAL.in, 0, 1);
          if (b.at <= 0) { b.sink = SEAL.sink; b.act = 'slump'; b.at = SEAL.time; }
          break;
        case 'slump':
          b.sink = SEAL.sink;
          if (Math.random() < dt * 20) fxBurst(g, b.x + SEAL.sx + SEAL.sw * 0.6 + rand(-12, 12), GROUND_Y - SEAL.sy + b.sink + SEAL.sh * 0.5, { n: 1, colors: ['#ff3a2a', '#ffd34a', '#ff8a4a'], angle: -Math.PI / 2, spread: 1.2, speed: [20, 80], life: [0.3, 0.7], size: [1, 2.6], grav: -40, add: true, ground: false });
          if (b.at > 0 && b.sealDmg < b.maxHp * SEAL.cap) break;
          // das Siegel schließt sich – er richtet sich wieder auf
          if (b.sealDmg >= b.maxHp * SEAL.cap) fxText(g, b.x - 60, GROUND_Y - 250, tr('fx.sealShut'), '#ffb35a', 18, 1.2);
          b.cracks = 0;
          b.act = 'slumpOut'; b.at = SEAL.out;
          Sfx.rumble(); addShake(g, 5);
          break;
        case 'slumpOut':
          b.sink = SEAL.sink * clamp(b.at / SEAL.out, 0, 1);
          if (b.at <= 0) { b.sink = 0; b.act = 'idle'; b.at = cd(0.8); }
          break;
      }
    },
    phase(b) {
      b.arm = 0; b.fist = 0; b.sweep = null;
      b.cracks = 0; b.sealDmg = 0; b.n = 0;
      b.advT = ADVANCE.first; b.pilgrimT = PILGRIM.first;
    },
  },

  /* ---------------- Finsterwald: die Spinnenkönigin ---------------- */
  forest: {
    hp: 640, phases: [0.5], wake: [0.6],
    blood: ['#7ab03a', '#a8d84a', '#3a5a1a'],
    init(b) {
      b.x = 1160; b.y = QUEEN.hangY - 260; b.vy = 0;
      b.facing = -1; b.thread = true; b.ground = false;
      b.act = 'hang'; b.at = 1.4; b.shadowX = null;
    },
    bbox: (b) => ({ x: b.x - 150, y: b.y - 110, w: 300, h: 220 }),
    target: () => null,
    parts(b) {
      const box = { x: b.x - QUEEN.w / 2, y: b.y - QUEEN.h / 2, w: QUEEN.w, h: QUEEN.h };
      if (!b.ground) return [box];   // hängend nur per Doppelsprung erreichbar, herabgelassen schon im einfachen Sprung
      // am Boden gepanzert, nur festgesteckt (nach dem Sprung) verwundbar
      if (b.act === 'stuck') return [{ ...box, mul: 1.25 }];
      if (b.act === 'leap') return [];
      return [{ ...box, mul: 0.3 }];
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') { b.y = lerp(QUEEN.hangY - 260, QUEEN.hangY, easeOut(b.introK)); return; }
      // Phasenwechsel: der Faden reißt, sie stürzt herab
      if (b.mode === 'phase' && !b.thread && !b.ground) {
        b.vy += 1900 * dt; b.y += b.vy * dt;
        if (b.y >= QUEEN.groundY) {
          b.y = QUEEN.groundY; b.ground = true; b.vy = 0;
          addShake(g, 14); Sfx.stomp();
          fxBurst(g, b.x, GROUND_Y, { n: 30, jx: 60, colors: ['#3a3040', '#5a5060', '#2a3a14'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.4, 0.8], grav: 800 });
        }
      }
    },
    phase(b, g) {
      b.thread = false; b.vy = 0;
      for (const dx of [-60, 60]) {
        const s = bossShot(g, { kind: 'egg', land: 'egg', x: b.x + dx, y: b.y + 20, r: 14, harm: false, grav: 1200, vx: dx * 1.2 });
        s.dmg = 0;
      }
      b.act = 'walk'; b.at = 1.2; b.layT = 14;
    },
    update(b, g, dt) {
      const p = g.player, dx = p.x - b.x, dist = Math.abs(dx);
      b.at -= dt;
      if (!b.ground) {
        // ---- Phase 1: am Faden hoch über der Arena ----
        const low = b.act === 'low' || b.act === 'stab';
        const sp = low ? 55 : 120;
        if (b.act !== 'stab') b.x += clamp(dx, -sp * dt, sp * dt);
        b.x = clamp(b.x, Arena.l + 90, Arena.r - 90);
        b.facing = dx >= 0 ? 1 : -1;
        switch (b.act) {
          case 'hang':
            b.tell = null;
            b.y = lerp(b.y, QUEEN.hangY + Math.sin(b.anim * 1.6) * 8, Math.min(1, dt * 4));
            if (b.at > 0) break;
            b.n++;
            if (b.n % 3 === 0) { b.act = 'descend'; b.at = 0.7; Sfx.burrow(); }
            else { b.act = 'spit'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
            break;
          case 'spit':
            b.tell = { x: b.x, y: b.y - 70, red: false };
            if (b.at > 0) break;
            queenSpit(g, b, b.n % 2 === 0);
            b.act = 'hang'; b.at = b.cd(1.5);
            break;
          case 'descend':
            b.y = lerp(QUEEN.lowY, QUEEN.hangY, clamp(b.at / 0.7, 0, 1));
            if (b.at <= 0) { b.act = 'low'; b.at = 3.0; b.stabT = 1.0; }
            break;
          case 'low':
            b.y = QUEEN.lowY + Math.sin(b.anim * 3) * 4;
            b.tell = null;
            b.stabT -= dt;
            if (b.stabT <= 0 && dist < 100) { b.act = 'stab'; b.st = b.cd(0.45); b.tell = { x: b.x, y: b.y - 80, red: false }; Sfx.enemyWindup(false); break; }
            if (b.at <= 0) { b.act = 'ascend'; b.at = 0.7; }
            break;
          case 'stab':
            b.st -= dt;
            if (b.st > 0) break;
            {
              const box = { x: b.x - 80, y: b.y, w: 160, h: GROUND_Y - b.y };
              if (aabb(box, p.hurtbox())) bossHurt(g, b, 14, b.x, { attacker: { dead: false, stagger: () => { b.at = Math.max(b.at, 1.2); } } });
            }
            Sfx.sweep();
            b.act = 'low'; b.stabT = b.cd(1.2); b.tell = null;
            break;
          case 'ascend':
            b.y = lerp(QUEEN.hangY, QUEEN.lowY, clamp(b.at / 0.7, 0, 1));
            if (b.at <= 0) { b.act = 'hang'; b.at = b.cd(1.2); }
            break;
        }
        return;
      }

      // ---- Phase 2: Bodenkampf ----
      b.layT -= dt;
      switch (b.act) {
        case 'walk': {
          b.tell = null; b.shadowX = null;
          b.facing = dx >= 0 ? 1 : -1;
          const want = dist > 300 ? 1 : dist < 200 ? -1 : 0;
          b.x = clamp(b.x + b.facing * want * 90 * dt, Arena.l + 80, Arena.r - 80);
          if (b.at > 0) break;
          b.n++;
          if (b.layT <= 0 && addsAlive(g) < 2) { b.act = 'lay'; b.at = 0.6; }
          else if (b.n % 2) { b.act = 'leapWind'; b.at = b.cd(0.75); b.shadowX = clamp(p.x, Arena.l + 80, Arena.r - 80); Sfx.enemyWindup(true); }
          else { b.act = 'sprayWind'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
          break;
        }
        case 'leapWind':
          b.tell = { x: b.x, y: b.y - 80, red: true };
          b.shadowX = clamp(lerp(b.shadowX, p.x, Math.min(1, dt * 3)), Arena.l + 80, Arena.r - 80);
          if (b.at > 0) break;
          b.act = 'leap'; b.lt = 0; b.x0 = b.x; b.tx = b.shadowX; b.tell = null;
          Sfx.dodge();
          break;
        case 'leap': {
          b.lt += dt;
          const q = Math.min(1, b.lt / 0.85);
          b.x = lerp(b.x0, b.tx, q);
          b.y = QUEEN.groundY - Math.sin(q * Math.PI) * 230;
          if (q >= 1) {
            b.y = QUEEN.groundY; b.shadowX = null;
            if (!p.dead && Math.abs(p.x - b.x) < 100 && playerLow(p)) bossHurt(g, b, 22, b.x, { unblockable: true, push: 420 });
            g.rings.push({ x: b.x, t: 0, dur: 0.35, r: 100 });
            fxBurst(g, b.x, GROUND_Y, { n: 26, jx: 50, colors: ['#3a3040', '#5a5060', '#2a3a14'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 240], life: [0.3, 0.7], grav: 800 });
            addShake(g, 12); Sfx.stomp();
            if (b.awake) g.hazards.push({ kind: 'webzone', x: b.x, t: 0, life: 3.0 });   // erwacht: Netz an der Landestelle
            b.act = 'stuck'; b.at = 1.9;
          }
          break;
        }
        case 'stuck':
          if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(1.3); }
          break;
        case 'sprayWind':
          b.tell = { x: b.x, y: b.y - 80, red: false };
          if (b.at > 0) break;
          queenSpray(g, b);
          b.act = 'walk'; b.at = b.cd(1.6);
          break;
        case 'lay':
          if (b.at > 0) break;
          bossShot(g, { kind: 'egg', land: 'egg', x: b.x - b.facing * 40, y: b.y - 20, r: 14, harm: false, grav: 1200, vx: -b.facing * 140, vy: -300, dmg: 0 });
          b.layT = 15; b.act = 'walk'; b.at = b.cd(1.0);
          break;
      }
    },
  },

  /* ---------------- Totenmoor: die Moorhydra ---------------- */
  swamp: {
    hp: 1, phases: [],
    unchainBase: (b) => b.main.max,     // Entfesselt: wenn der Hauptkopf unter ein Viertel fällt
    blood: ['#3a5a4a', '#5a7a5a', '#1e2e24'],
    dieT: 3.6,
    init(b) {
      const head = Math.round(160 * b.N.hp), main = Math.round(560 * b.N.hp);
      b.maxHp = head * 3 + main;
      b.phaseHp = [main];
      b.heads = HYDRA.bases.map((bx, i) => hydraHead(bx, head, false, 0.6 + i * 0.35));
      b.main = hydraHead(960, main, true, 0);
      b.main.alive = false; b.main.s = 'down'; b.main.t = 99;
      b.strikeT = 1.2; b.breathT = 7;
    },
    bbox: () => ({ x: Arena.l, y: GROUND_Y - 360, w: Arena.r - Arena.l, h: 380 }),
    target: () => null,
    parts(b) {
      const out = [];
      for (const h of hydraAll(b)) {
        if (!h.alive || (h.s !== 'stuck' && h.s !== 'strike' && h.s !== 'recoil')) continue;
        const w = h.main ? 110 : 76, hh = h.main ? 70 : 52;
        out.push({ x: h.x - w / 2, y: h.y - hh / 2, w, h: hh, hit: (g, kind, dmg) => hydraHit(g, b, h, dmg, kind) });
      }
      return out;
    },
    idle(b, g, dt) {
      for (const h of hydraAll(b)) hydraAnim(b, h, dt);
    },
    phase(b) {
      const m = b.main;
      m.alive = true; m.s = 'rise'; m.t = 1.2; m.hp = m.max;
      b.heads.forEach((h, i) => { h.s = 'down'; h.t = 5 + i * 2.5; h.alive = false; h.max = Math.round(90 * b.N.hp); });
      // erwacht: ein vierter Nebenkopf wächst neben dem Hauptkopf nach
      if (b.awake) b.heads.push({ ...hydraHead(825, Math.round(90 * b.N.hp), false, 0), s: 'down', t: 3.5, alive: false });
      b.strikeT = 2.4; b.breathT = 5;
    },
    update(b, g, dt) {
      const p = g.player, p2 = b.phase > 0;
      for (const h of hydraAll(b)) {
        hydraAnim(b, h, dt);
        hydraTick(b, g, h, dt);
      }
      b.tell = null;
      for (const h of hydraAll(b)) if (h.alive && (h.s === 'windup' || h.s === 'breathWind')) b.tell = { x: h.x, y: h.y - 60, red: h.s === 'breathWind' };

      const busy = hydraAll(b).some((h) => h.s === 'windup' || h.s === 'strike' || h.s === 'breathWind');
      // Giftatem des Hauptkopfs (Phase 2)
      if (p2) {
        b.breathT -= dt;
        const m = b.main;
        if (b.breathT <= 0 && !busy && m.alive && m.s === 'idle') {
          m.s = 'breathWind'; m.t = b.cd(1.2);
          m.side = p.x < 960 ? -1 : 1;
          g.hazards.push({ kind: 'breath', l: m.side < 0 ? Arena.l : 960 - 40, r: m.side < 0 ? 960 + 40 : Arena.r, t: 0, warn: m.t, dur: 1.4, dps: 6, side: m.side });
          Sfx.roar();
          b.breathT = b.cd(9);
          return;
        }
      }
      b.strikeT -= dt;
      if (b.strikeT > 0 || busy) return;
      const idle = hydraAll(b).filter((h) => h.alive && h.s === 'idle');
      if (!idle.length) return;
      // bevorzugt der Kopf, in dessen Reichweite der Barbar steht
      idle.sort((a, c) => Math.abs(a.bx - p.x) - Math.abs(c.bx - p.x));
      const h = Math.random() < 0.7 ? idle[0] : pick(idle);
      h.s = 'windup'; h.t = b.cd(h.main ? 1.0 : 0.85);
      h.tx = clamp(p.x + p.vx * 0.25, h.bx - HYDRA.reach, h.bx + HYDRA.reach);
      h.tx = clamp(h.tx, Arena.l + 40, Arena.r - 40);
      Sfx.enemyWindup(false);
      const alive = b.heads.filter((x) => x.alive).length;
      b.strikeT = b.cd(p2 ? 1.5 : alive >= 3 ? 1.6 : alive === 2 ? 1.3 : 1.0);
    },
  },

  /* ---------------- Schwarze Stollen: Vharog der Ausgezehrte ---------------- */
  cave: {
    hp: 860, phases: [0.5], wake: [0.6],
    blood: ['#5a4a3a', '#3a2a20', '#1a120c'],
    init(b) {
      b.x = Arena.r + 120; b.facing = -1; b.vx = 0; b.kb = 0;
      b.act = 'walk'; b.at = 0.8; b.turnT = 0; b.bounced = false; b.crashes = 0;
      b.shriekCd = 2.5; b.behindT = 0;
    },
    // bossPhase setzt act = 'idle' – Vharog kennt keinen Leerlauf, also gleich wieder losschleichen
    phase(b) { b.act = 'walk'; b.at = b.cd(0.8); b.turnT = 0; b.behindT = 0; b.bounced = false; },
    bbox: (b) => ({ x: b.x - 170, y: GROUND_Y - 280, w: 340, h: 290 }),
    target: () => null,
    parts(b) {
      const charge = b.act === 'charge';
      const h = charge ? VHAROG.chargeH : VHAROG.h;
      return [{
        x: b.x - VHAROG.w / 2, y: GROUND_Y - h, w: VHAROG.w, h,
        // Wand: von vorn hält der Knochenschild (der Reißwirbel prallt ab, drillStep in js/combat.js)
        wall: (g) => !(b.act === 'stunned' || b.act === 'stagger') && (g.player.x - b.x) * b.facing > 0,
        hit: (g, kind, dmg) => {
          const p = g.player;
          const open = b.act === 'stunned' || b.act === 'stagger';
          const front = (p.x - b.x) * b.facing > 0;
          const cy = GROUND_Y - h * 0.55;
          if (kind === 'bleed') return bossDamage(g, b, dmg, b.x, cy, kind) ? 'hit' : null;   // Blutung (Rhazka): weder Schild noch Zorn
          if (!open && front) { bossClang(g, b, b.x + b.facing * VHAROG.w * 0.55, cy, 'fx.shielded'); p.kbVx = p.x < b.x ? -160 : 160; return 'clang'; }
          // in den Rücken, ohne dass er betäubt ist: zähe Haut und ein wütender Rückhieb
          if (!open) { const hit = bossDamage(g, b, dmg * VHAROG.backMul, b.x, cy, kind); if (hit && !b.dead && b.mode === 'fight') vharogWrath(g, b); return hit ? 'hit' : null; }
          return bossDamage(g, b, dmg * (b.act === 'stunned' ? 1.5 : 1), b.x, cy, kind) ? 'hit' : null;
        },
      }];
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') {        // schleicht gebeugt aus dem Dunkel herein
        b.x = lerp(Arena.r + 120, Arena.r - 220, easeOut(b.introK));
        b.vx = -1;
        b.walkT = (b.walkT || 0) + dt;
      } else b.vx = 0;
    },
    update(b, g, dt) {
      const p = g.player, p2 = b.phase > 0;
      const dx = p.x - b.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
      const shriekReady = b.shriekCd <= 0;
      b.at -= dt;
      b.shriekCd -= dt;
      b.vx = 0;
      switch (b.act) {
        case 'walk':
          b.tell = null;
          // wer ihm im Rücken klebt, wird weggekreischt
          b.behindT = dir !== b.facing && dist < 160 ? b.behindT + dt : 0;
          if (b.behindT > 0.25 && shriekReady) { vharogShriekWind(b, 0.55); break; }
          // dreht sich nach kurzem Zögern zum Barbaren um
          if (dir !== b.facing) { b.turnT += dt; if (b.turnT > 0.32) { b.facing = dir; b.turnT = 0; } }
          else b.turnT = 0;
          if (dist > 130 && dir === b.facing) b.vx = b.facing * VHAROG.walk;
          b.walkT = (b.walkT || 0) + (b.vx ? dt : 0);
          if (b.at > 0 || dir !== b.facing) break;
          b.n++;
          if (dist > 260 && b.n % 2) { b.act = 'chargeWind'; b.at = b.cd(0.95); Sfx.roar(); }
          else if (dist < 175) {
            const r = Math.random();
            if (shriekReady && r < 0.25) vharogShriekWind(b, 0.6);
            else if (r < 0.62) { b.act = 'clawWind'; b.at = b.cd(0.55); Sfx.enemyWindup(false); }
            else { b.act = 'swipeWind'; b.at = b.cd(0.9); Sfx.enemyWindup(true); }
          } else b.at = 0.25;
          break;
        case 'clawWind':
          b.tell = { x: b.x, y: GROUND_Y - VHAROG.h - 30, red: false };
          if (b.at > 0) break;
          b.act = 'claw'; b.at = 0.38; b.hitDone = false; Sfx.swing();
          break;
        case 'claw': {
          b.vx = b.facing * 430;
          b.tell = null;
          if (Math.random() < 0.5) dust(g, b.x - b.facing * 30);
          const r = VHAROG.w / 2 + 40;
          const box = { x: b.facing > 0 ? b.x : b.x - r, y: GROUND_Y - VHAROG.h * 0.75, w: r, h: VHAROG.h * 0.6 };
          if (!b.hitDone && aabb(box, p.hurtbox())) {
            b.hitDone = true; b.at = Math.min(b.at, 0.05);
            bossHurt(g, b, 16, b.x, { stamina: 50, push: 480, attacker: { dead: false, stagger: () => { b.act = 'stagger'; b.at = 1.0; } } });
            addShake(g, 6); Sfx.kickHit();
          }
          if (b.act === 'claw' && b.at <= 0) { b.act = 'recover'; b.at = b.cd(0.7); }
          break;
        }
        case 'swipeWind':
          b.tell = { x: b.x + b.facing * 40, y: GROUND_Y - VHAROG.h - 50, red: true };
          if (b.at > 0) break;
          {
            const reach = 160;
            const box = { x: b.facing > 0 ? b.x : b.x - reach, y: GROUND_Y - 150, w: reach, h: 150 };
            if (aabb(box, p.hurtbox())) bossHurt(g, b, 28, b.x, { unblockable: true });
            if (p2) for (const d of [-1, 1]) g.hazards.push({ kind: 'wave', x: b.x + b.facing * 130 + d * 20, dir: d, t: 0, dmg: Math.round(14 * b.N.dmg) });
            fxBurst(g, b.x + b.facing * 130, GROUND_Y, { n: 24, jx: 20, colors: ['#4a4248', '#6a5e60', '#e8dcc8'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.3, 0.7], grav: 800 });
            addShake(g, 11); Sfx.stomp();
          }
          b.act = 'recover'; b.at = b.cd(0.9); b.tell = null; b.slam = 0.5;
          break;
        case 'shriekWind':
          b.tell = { x: b.x, y: GROUND_Y - VHAROG.h - 40, red: true };
          if (b.at > 0) break;
          b.act = 'shriek'; b.at = 0.55; b.tell = null;
          vharogShriek(g, b);
          break;
        case 'shriek':
          if (b.at > 0) break;
          if (b.crashShriek) {    // erwacht: erst nach dem Kreischen greift die Betäubung des Wandaufpralls
            b.crashShriek = false;
            b.act = 'stunned'; b.at = p2 ? 2.7 : 3.0;
            fxText(g, b.x, GROUND_Y - VHAROG.h - 50, tr('fx.stunned'), '#ffd34a', 18, 1.4);
          } else { b.facing = dir; b.act = 'recover'; b.at = b.cd(0.5); }
          break;
        case 'chargeWind':
          b.tell = { x: b.x, y: GROUND_Y - VHAROG.h - 30, red: true };
          if (Math.random() < dt * 24) dust(g, b.x - b.facing * 40, 2);
          if (b.at > 0) break;
          b.act = 'charge'; b.hitDone = false; b.tell = null;
          addShake(g, 5); Sfx.charge();
          break;
        case 'charge': {
          b.vx = b.facing * (p2 ? VHAROG.charge2 : VHAROG.charge);
          if (Math.random() < dt * 30) dust(g, b.x - b.facing * 40, 2);
          const box = { x: b.x - VHAROG.w / 2, y: GROUND_Y - VHAROG.chargeH, w: VHAROG.w, h: VHAROG.chargeH };
          if (!b.hitDone && aabb(box, p.hurtbox())) {
            const r = bossHurt(g, b, 30, b.x - b.facing * 60, { unblockable: true, push: 560 });
            if (r !== 'ignored') { b.hitDone = true; b.act = 'recover'; b.at = b.cd(1.0); b.bounced = false; break; }
          }
          const wallL = Arena.l + VHAROG.w / 2 + 4, wallR = Arena.r - VHAROG.w / 2 - 4;
          if ((b.facing < 0 && b.x <= wallL) || (b.facing > 0 && b.x >= wallR)) vharogCrash(g, b);
          break;
        }
        case 'stunned':
          b.tell = null;
          if (b.at <= 0) {
            // rappelt sich auf und kreischt alles von sich, was ihm zu nah ist
            if (dist < VHAROG.shriekR - 30 && shriekReady) { b.facing = dir; vharogShriekWind(b, 0.5); }
            else { b.act = 'recover'; b.at = 0.6; }
          }
          break;
        case 'stagger':
          if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(0.6); }
          break;
        case 'recover':
          b.slam = Math.max(0, (b.slam || 0) - dt);
          if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(p2 ? 0.7 : 1.0); }
          break;
      }
      b.x += (b.vx + b.kb) * dt;
      b.kb *= Math.max(0, 1 - 8 * dt);
      b.x = clamp(b.x, Arena.l + VHAROG.w / 2, Arena.r - VHAROG.w / 2);
      // der Knochenschild versperrt den Weg: der Barbar kommt nur rollend an ihm vorbei
      if (!p.dodge && b.act !== 'charge' && p.y > GROUND_Y - VHAROG.h + 30) {
        const min = VHAROG.w / 2 + p.w / 2 + 2;
        if (Math.abs(p.x - b.x) < min) {
          let nx = b.x + (p.x >= b.x ? min : -min);
          // an der Wand eingeklemmt: er quetscht sich auf die andere Seite
          if (nx < Arena.l + 30 || nx > Arena.r - 30) nx = b.x + (p.x >= b.x ? -min : min);
          p.x = clamp(nx, Arena.l + 30, Arena.r - 30);
        }
      }
    },
  },

  /* ---------------- Höllengemäuer: Baal ---------------- */
  hell: {
    hp: 1500, phases: [0.66, 0.33], wake: [0.75, 0.4],
    blood: ['#ff7a2a', '#c02a10', '#5a0a04'],
    dieT: 4.6,
    init(b) {
      b.x = 960; b.y = BAAL.throneY; b.facing = -1; b.vx = 0;
      b.form = 'throne';          // throne → warrior → colossus
      b.act = 'sit'; b.at = 1.6;
      b.summonT = 7; b.pillarT = 4.5;
      b.kickDmg = kickDmg(b, BAAL.kick);
      b.hand = 0; b.slump = 0; b.combo = 0;
      b.fists = [{ side: -1, x: 760, y: 0, s: 'up', t: 0 }, { side: 1, x: 1160, y: 0, s: 'up', t: 0 }];
      b.lavaT = 0;
    },
    // erwacht: schon auf dem Thron kriecht Lava von den Rändern herein – die Arena ist schmaler
    start(b, g) {
      if (!b.awake || b.lavaSet) return;
      b.lavaSet = true;
      for (const side of [-1, 1]) g.hazards.push({ kind: 'lava', side, t: 0, w: BAAL.awakeLava, dmg: Math.round(10 * b.N.dmg) });
    },
    bbox(b) {
      if (b.form === 'warrior') {      // Baal samt den Trümmern seines Throns
        const l = Math.min(b.x - 160, 780), r = Math.max(b.x + 160, 1140);
        return { x: l, y: GROUND_Y - 300, w: r - l, h: 310 };
      }
      return { x: Arena.l + 40, y: 0, w: Arena.r - Arena.l - 80, h: GROUND_Y + 10 };
    },
    target(b) {
      if (b.form === 'throne') return { x: b.x, y: GROUND_Y - 300 * BAAL.seat };
      if (b.form === 'colossus') return { x: 960, y: baalHeartY(b) };
      return null;
    },
    parts(b) {
      if (b.form === 'warrior') {
        const open = b.act === 'stagger';
        return [{ x: b.x - BAAL.w / 2, y: GROUND_Y - BAAL.h, w: BAAL.w, h: BAAL.h, mul: open ? 1.3 : 0.25 }];
      }
      if (b.form === 'colossus') {
        const hy = baalHeartY(b), out = [{ x: 930, y: hy - 28, w: 60, h: 56, mul: b.slump > 0.5 ? 1.5 : 1 }];
        for (const f of b.fists) if (f.s === 'stuck') out.push({ x: f.x - 44, y: GROUND_Y - 64, w: 88, h: 64, clang: 'fx.fist', smash: (g) => baalStun(g, b, f) });
        return out;
      }
      return [];      // auf dem Thron unerreichbar
    },
    idle(b, g, dt) {
      b.hand = Math.max(0, b.hand - dt * 2);
      if (b.mode !== 'phase') return;
      // herabsteigen bzw. zur wahren Gestalt anwachsen
      const q = clamp(1 - b.t / BOSS.phaseT, 0, 1);
      if (b.form === 'warrior') {
        b.y = lerp(BAAL.throneY, GROUND_Y, easeOut(q));
        b.x = lerp(960, 960, q);
      } else if (b.form === 'colossus') b.rise = easeOut(q);
    },
    phase(b, g) {
      if (b.phase === 1) {
        b.form = 'warrior'; b.act = 'walk'; b.at = 1.0; b.y = BAAL.throneY;
        fxBurst(g, 960, GROUND_Y - 200, { n: 60, jx: 140, jy: 120, colors: ['#3a2428', '#5a3a3a', '#ff7a2a', '#ffb35a'], spread: Math.PI * 2, speed: [60, 300], life: [0.5, 1.2], size: [1.5, 4], grav: 500 });
      } else {
        b.form = 'colossus'; b.act = 'idle'; b.at = 1.4; b.rise = 0; b.x = 960; b.y = GROUND_Y;
        b.slump = 0; b.lavaT = 0;
        for (const f of b.fists) { f.s = 'up'; f.t = 0; }
        g.hazards = g.hazards.filter((h) => h.kind !== 'lava');   // erwacht lag schon Lava – die neue übernimmt
        for (const side of [-1, 1]) g.hazards.push({ kind: 'lava', side, t: 0, w: 0, dmg: Math.round(10 * b.N.dmg) });
        dissolveAdds(g);
      }
    },
    update(b, g, dt) {
      const p = g.player;
      b.at -= dt;
      b.hand = Math.max(0, b.hand - dt * 2);
      if (b.form === 'throne') return baalThrone(b, g, dt, p);
      if (b.form === 'warrior') return baalWarrior(b, g, dt, p);
      return baalColossus(b, g, dt, p);
    },
  },
};

/* ---------------- Blutgötze ---------------- */
function goetzeThrow(g, b, spiked) {
  const p = g.player;
  const x0 = b.x - 150, y0 = GROUND_Y - 270;
  const wall = b.x - GOETZE.wall;
  // landet zwischen Götze und Barbar; wer am Götzen klebt, bekommt den Schädel direkt ab
  let lx = p.x + rand(110, 170);
  if (lx > wall - 30) lx = p.x;
  const s = bossShot(g, {
    kind: spiked ? 'spike' : 'skull', land: 'roll', x: x0, y: y0, r: spiked ? 15 : 14,
    kickable: !spiked, spiked, rollV: spiked ? GOETZE.rollV2 : GOETZE.rollV * (b.phase ? 1.15 : 1),
    dmg: Math.round((spiked ? 18 : 14) * b.N.dmg), life: 9,
  });
  lobShot(s, lx, GROUND_Y - s.r, GOETZE.throwT, 1300);
  Sfx.shoot(spiked ? 'spear' : 'fire');
}

// Treffer auf das offene Siegel: voller Schaden, bis der Deckel (SEAL.cap) des Fensters erreicht ist
function goetzeSealHit(g, b, part, dmg, kind) {
  const before = b.hp;
  if (!bossDamage(g, b, dmg, part.x + part.w * 0.6, part.y + part.h * 0.4, kind)) return null;
  b.sealDmg += Math.max(0, before - b.hp);   // auch Blutung (Rhazka) zählt zur Schadensgrenze des Fensters
  if (kind !== 'bleed') g.hitstop = Math.max(g.hitstop, 0.05);
  return 'hit';
}

// Blutsichel: fliegt waagerecht quer durch die Arena – hoch (ducken) oder am Boden (springen)
function goetzeSickle(g, b, low) {
  bossShot(g, {
    kind: 'sickle', low, x: b.x - SICKLE.x, y: GROUND_Y - (low ? SICKLE.yLow : SICKLE.y), r: SICKLE.r,
    vx: -SICKLE.speed, dmg: Math.round(SICKLE.dmg * b.N.dmg), life: 4,
  });
  Sfx.sweep();
  addShake(g, 3);
  if (!low && !b.sickleTold) {   // einmal pro Kampf: Hinweis zum Ducken
    b.sickleTold = true;
    fxText(g, g.player.x, g.player.y - 130, tr('fx.duck'), '#ffe0a0', 15, 1.4);
  }
}

// Blutpilger (Phase 2): schreiten vom linken Rand zum Götzen und opfern sich ihm
function goetzePilgrims(g, b) {
  for (let i = 0; i < PILGRIM.n; i++) {
    const e = bossSpawnAdd(g, 'cultist', Arena.l + 50 + i * 80, { hpMul: PILGRIM.hp });
    e.pilgrim = true;
    e.facing = 1;
  }
  fxText(g, Arena.l + 120, GROUND_Y - 160, tr('fx.pilgrims'), '#ff6a5a', 18, 1.6);
  Sfx.enemyWindup(true);
}

// Verhalten der Pilger (aus Enemy.update): zur Wand vor dem Götzen gehen, dort knien
function pilgrimWalk(e, g) {
  const b = g.boss;
  if (!b || b.dead || b.id !== 'ruins') { e.vx = 0; return; }
  const tx = b.x - GOETZE.wall - 6, d = tx - e.x;
  e.facing = d >= 0 ? 1 : -1;
  if (Math.abs(d) > 10) { e.vx = e.facing * e.speed * PILGRIM.pace; return; }
  e.vx = 0;
  e.state = 'kneel'; e.t = PILGRIM.kneel;
  fxText(g, e.x, e.y - e.h - 40, tr('fx.offering'), '#ff4a3a', 15, 1.0);
  Sfx.enemyWindup(true);
}

function pilgrimKneel(e, g, dt) {
  e.vx = 0;
  e.t -= dt;
  if (Math.random() < dt * 16) fxBurst(g, e.x + rand(-6, 6), e.y - e.h * 0.55, { n: 1, colors: e.T.blood, angle: Math.PI / 2, spread: 0.6, speed: [20, 80], life: [0.3, 0.6], grav: 500 });
  if (e.t > 0) return;
  // das Opfer: der Pilger vergeht, der Götze trinkt
  e.dead = true;
  const b = g.boss;
  fxBurst(g, e.x, e.y - e.h / 2, { n: 26, jx: e.w / 2, jy: e.h / 2, colors: ['#ff3a2a', '#ff8a6a', '#8a0a0a'], angle: -Math.PI / 2, spread: 1.2, speed: [40, 160], life: [0.4, 0.9], grav: -80, add: true, ground: false });
  if (b && !b.dead) bossHeal(g, b, PILGRIM.heal, e.x + 60, e.y - e.h - 40);
}

// Boss heilen – nie über die Grenze der laufenden Phase
function bossHeal(g, b, frac, x, y) {
  const cap = b.phase > 0 ? b.phaseHp[b.phase - 1] : b.maxHp;
  const n = Math.round(Math.min(cap - b.hp, b.maxHp * frac));
  if (n <= 0) return;
  b.hp += n;
  fxText(g, x, y, tr('fx.pilgrimSacrifice', { n: fmtInt(n) }), '#ff6a5a', 16, 1.3);
  Sfx.regen();
}

/* ---------------- Spinnenkönigin ---------------- */
function queenSpit(g, b, web) {
  const p = g.player;
  const x0 = b.x + b.facing * 40, y0 = b.y + 30;
  if (web) {
    // Netz: gezielter Schuss schräg nach unten, verlangsamt
    const tx = p.x, ty = p.y - 40, d = Math.hypot(tx - x0, ty - y0) || 1, sp = 420;
    bossShot(g, { kind: 'web', land: 'web', x: x0, y: y0, vx: (tx - x0) / d * sp, vy: (ty - y0) / d * sp, r: 12, dmg: Math.round(8 * b.N.dmg), slow: 2, life: 4 });
    Sfx.shoot('venom');
  } else {
    const s = bossShot(g, { kind: 'venom', land: 'puddle', x: x0, y: y0, r: 11, dmg: Math.round(12 * b.N.dmg), poison: true, life: 4 });
    lobShot(s, clamp(p.x + p.vx * 0.3, Arena.l + 30, Arena.r - 30), GROUND_Y - s.r, 0.9, 1200);
    Sfx.shoot('poison');
  }
}

function queenSpray(g, b) {
  const p = g.player;
  for (let i = -1; i <= 1; i++) {
    const tx = clamp(p.x + i * 130, Arena.l + 30, Arena.r - 30);
    const s = bossShot(g, { kind: 'web', land: 'web', x: b.x + b.facing * 50, y: b.y - 20, r: 12, dmg: Math.round(8 * b.N.dmg), slow: 2, life: 4 });
    lobShot(s, tx, GROUND_Y - 12, 0.8, 1300);
  }
  const s = bossShot(g, { kind: 'venom', land: 'puddle', x: b.x + b.facing * 50, y: b.y - 30, r: 11, dmg: Math.round(12 * b.N.dmg), poison: true, life: 4 });
  lobShot(s, clamp(p.x, Arena.l + 30, Arena.r - 30), GROUND_Y - s.r, 1.0, 1200);
  Sfx.shoot('venom');
}

/* ---------------- Moorhydra ---------------- */
function hydraHead(bx, hp, main, delay) {
  return { bx, x: bx, y: GROUND_Y + 40, tx: bx, hp, max: hp, main, alive: true, s: 'rise', t: 0.9 + delay, rise: 0, flash: 0, sway: Math.random() * 6, side: 1 };
}
const hydraAll = (b) => b.heads.concat([b.main]);

// Kopfposition je Zustand (weich nachgeführt)
function hydraAnim(b, h, dt) {
  h.flash = Math.max(0, h.flash - dt);
  h.sway += dt;
  const idleX = h.bx + Math.sin(h.sway * 1.3) * 18, idleY = HYDRA.idleY - (h.main ? 40 : 0) + Math.sin(h.sway * 2.1) * 8;
  let tx = idleX, ty = idleY, k = 6;
  switch (h.s) {
    case 'down': tx = h.bx; ty = GROUND_Y + 60; k = 4; break;
    case 'rise': tx = idleX; ty = lerp(GROUND_Y + 60, idleY, clamp(1 - h.t / 1.0, 0, 1)); k = 10; break;
    case 'windup': tx = h.bx + (h.bx - h.tx) * 0.25; ty = idleY - 50; k = 8; break;
    case 'breathWind': tx = h.bx - h.side * 60; ty = idleY - 40; k = 5; break;
    case 'breath': tx = h.bx + h.side * 40; ty = idleY + 30; k = 5; break;
    case 'strike': tx = h.tx; ty = GROUND_Y - 26; k = 30; break;
    case 'stuck': tx = h.tx; ty = GROUND_Y - 24 + Math.sin(h.sway * 20) * 2; k = 30; break;
    case 'recoil': k = 5; break;
    case 'severed': tx = h.x; ty = GROUND_Y + 80; k = 2; break;
  }
  h.x += (tx - h.x) * Math.min(1, dt * k);
  h.y += (ty - h.y) * Math.min(1, dt * k);
}

function hydraTick(b, g, h, dt) {
  const p = g.player;
  h.t -= dt;
  switch (h.s) {
    case 'down':           // abgeschlagen: wächst in Phase 2 nach
      if (b.phase > 0 && !h.main && h.t <= 0) { h.s = 'rise'; h.t = 1.0; h.alive = true; h.hp = h.max; Sfx.emerge(); }
      break;
    case 'rise': if (h.t <= 0) h.s = 'idle'; break;
    case 'windup':
      if (h.t <= 0) { h.s = 'strike'; h.t = 0.16; Sfx.sweep(); }
      break;
    case 'strike':
      if (h.t > 0) break;
      {
        const w = h.main ? 110 : 84;
        const box = { x: h.tx - w / 2, y: GROUND_Y - 80, w, h: 80 };
        let res = null;
        if (aabb(box, p.hurtbox())) {
          res = bossHurt(g, b, h.main ? 24 : 18, h.tx + (h.bx > p.x ? 40 : -40), { push: 380, attacker: { dead: false, stagger: () => { h.parried = true; } } });
        }
        fxBurst(g, h.tx, GROUND_Y, { n: 18, jx: 30, colors: ['#3a5a4a', '#5a7a5a', '#2a3a2a'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 220], life: [0.3, 0.7], grav: 700 });
        addShake(g, 6); Sfx.stomp();
        if (h.parried) { h.parried = false; h.s = 'stuck'; h.t = 2.0; fxText(g, h.tx, GROUND_Y - 120, tr('fx.stunned'), '#ffd34a', 15, 1.0); }
        else if (res === 'hit' || res === 'blocked') { h.s = 'recoil'; h.t = 0.5; }
        else { h.s = 'stuck'; h.t = h.main ? 1.8 : 1.6; fxText(g, h.tx, GROUND_Y - 110, tr('fx.headStuck'), '#c8e8b8', 13, 0.9); }
      }
      break;
    case 'stuck':
      if (Math.random() < dt * 20) fxBurst(g, h.x + rand(-30, 30), GROUND_Y - 2, { n: 1, colors: ['#3a5a4a', '#5a7a5a'], angle: -Math.PI / 2, spread: 0.6, speed: [30, 90], life: [0.2, 0.5], grav: 500 });
      if (h.t <= 0) { h.s = 'recoil'; h.t = 0.5; }
      break;
    case 'recoil': if (h.t <= 0) h.s = 'idle'; break;
    case 'breathWind':
      if (h.t <= 0) { h.s = 'breath'; h.t = 1.4; Sfx.poison(); for (const dx of [-90, 90]) g.hazards.push({ kind: 'puddle', x: clamp(h.bx + h.side * 260 + dx, Arena.l + 50, Arena.r - 50), t: 0, life: 5 }); }
      break;
    case 'breath': if (h.t <= 0) h.s = 'idle'; break;
    case 'severed': if (h.t <= 0) { h.s = 'down'; h.t = HYDRA.regrow; } break;
  }
}

function hydraHit(g, b, h, dmg, kind) {
  if (Dev.oneHit && !h.main) dmg = Math.max(dmg, h.hp);   // Developer-Modus: Kopf fällt mit einem Hieb
  dmg = Math.max(1, Math.round(dmg));
  h.flash = 0.1;
  if (h.main) {
    // solange Nebenköpfe leben, schützen sie den Hauptkopf
    const guarded = b.heads.some((x) => x.alive);
    if (guarded && b.clangT <= 0) { b.clangT = 1.4; fxText(g, h.x, h.y - 70, tr('fx.guarded'), '#9fb4d8', 13, 1.0); }
    return bossDamage(g, b, dmg * (guarded ? 0.5 : 1), h.x, h.y, kind) ? 'hit' : null;
  }
  if (b.phase === 0) {
    const amt = Math.min(dmg, h.hp);
    h.hp -= dmg;
    if (h.hp <= 0) hydraSever(g, b, h);
    bossDamage(g, b, amt, h.x, h.y, kind);
  } else {
    h.hp -= dmg;
    Stats.hit(dmg);
    bossHitFx(g, b, dmg, h.x, h.y, kind);
    g.comboHits++;
    if (h.hp <= 0) hydraSever(g, b, h);
  }
  return 'hit';
}

function hydraSever(g, b, h) {
  h.alive = false; h.s = 'severed'; h.t = 0.8;
  fxText(g, h.x, h.y - 60, tr('fx.headSevered'), '#ffd34a', 18, 1.4);
  fxBurst(g, h.x, h.y, { n: 40, jx: 20, jy: 20, colors: b.D.blood.concat(['#8a1a1a']), spread: Math.PI * 2, speed: [80, 320], life: [0.4, 0.9], size: [1.5, 3.5], grav: 700 });
  addShake(g, 10);
  Sfx.enemyDie(true);
  addScore(g, 500);
}

/* ---------------- Vharog ---------------- */
function vharogCrash(g, b) {
  const p2 = b.phase > 0;
  b.vx = 0;
  b.x = clamp(b.x, Arena.l + VHAROG.w / 2, Arena.r - VHAROG.w / 2);
  b.crashes++;
  g.hitstop = Math.max(g.hitstop, 0.12);
  addShake(g, 16);
  Sfx.boom();
  fxBurst(g, b.x + b.facing * 50, GROUND_Y - 90, { n: 40, jx: 20, jy: 70, colors: ['#4a4248', '#6a5e60', '#2a2428', '#e8dcc8'], angle: b.facing > 0 ? Math.PI : 0, spread: 1.8, speed: [80, 300], life: [0.4, 0.9], size: [1.5, 3.5], grav: 800 });
  if (p2) {
    for (let i = 0; i < 4; i++) g.hazards.push({ kind: 'rubble', cave: true, x: rand(Arena.l + 60, Arena.r - 60), t: -i * 0.3, dmg: Math.round(15 * b.N.dmg) });
    if (b.crashes % 2 === 0 && addsAlive(g) < 2) bossSpawnAdd(g, 'goblin', b.facing > 0 ? Arena.l + 60 : Arena.r - 60);
  }
  // Phase 2: jeder zweite Ansturm prallt ab und kommt sofort zurück
  if (p2 && !b.bounced && b.crashes % 2 === 0) {
    b.bounced = true;
    b.facing = -b.facing;
    b.act = 'chargeWind'; b.at = b.cd(0.5);
    return;
  }
  b.bounced = false;
  // erwacht: kreischt einmal, bevor die Betäubung greift – Abstand halten, dann zuschlagen
  if (b.awake) {
    b.crashShriek = true;
    b.facing = g.player.x >= b.x ? 1 : -1;
    vharogShriekWind(b, 0.4);
    return;
  }
  b.act = 'stunned'; b.at = p2 ? 2.7 : 3.0;
  fxText(g, b.x, GROUND_Y - VHAROG.h - 50, tr('fx.stunned'), '#ffd34a', 18, 1.4);
}

// Rückhieb: wer ihn ungestraft von hinten schlägt, dem fährt er herumwirbelnd mit der Pranke entgegen
const VHAROG_WRATH_ACTS = ['walk', 'recover', 'clawWind', 'claw', 'chargeWind'];
function vharogWrath(g, b) {
  if (!VHAROG_WRATH_ACTS.includes(b.act)) return;
  const p = g.player;
  b.facing = p.x >= b.x ? 1 : -1;
  b.turnT = 0; b.behindT = 0; b.vx = 0;
  b.act = 'swipeWind'; b.at = b.cd(b.phase > 0 ? VHAROG.wrathWind2 : VHAROG.wrathWind);
  Sfx.roar();
  addShake(g, 6);
  fxBurst(g, b.x, GROUND_Y - VHAROG.h * 0.6, { n: 14, jx: 20, jy: 40, colors: ['#e8dcc8', '#6a5e60', '#3a2a20'], spread: Math.PI * 2, speed: [40, 160], life: [0.3, 0.6], size: [1.2, 2.8], grav: 300, ground: false });
  if ((b.wrathT || 0) <= b.anim) {
    b.wrathT = b.anim + 1.2;
    fxText(g, b.x, GROUND_Y - VHAROG.h - 50, tr('fx.wrath'), '#ff6a4a', 18, 1.0);
  }
}

// Kreischen ankündigen (rotes „!!“, Kopf in den Nacken)
function vharogShriekWind(b, t) {
  b.act = 'shriekWind'; b.at = b.cd(t); b.behindT = 0;
  b.shriekCd = b.phase > 0 ? VHAROG.shriekCd2 : VHAROG.shriekCd;
  Sfx.enemyWindup(true);
}

// Kreischen: raubt Ausdauer und stößt weg; die Rolle entgeht ihm, in Phase 2 schmerzt es
function vharogShriek(g, b) {
  const p = g.player;
  Sfx.shriek();
  addShake(g, 9);
  fxText(g, b.x, GROUND_Y - VHAROG.h - 46, tr('fx.shriek'), '#ffe8a0', 18, 1.0);
  const away = p.x >= b.x ? 1 : -1;
  if (p.dead || Math.abs(p.x - b.x) > VHAROG.shriekR || p.y < GROUND_Y - 300) return;
  if (b.phase > 0) {
    if (bossHurt(g, b, 8, b.x, { unblockable: true, push: 420 }) === 'ignored') return;
  } else {
    if (damagePlayerImmune(g)) return;
    p.kbVx = away * 420;
    if (p.onGround) p.vy = -140;
    p.blocking = false;
  }
  p.stamina = Math.max(0, p.stamina - 60);
  p.staminaFlash = 0.45;
}

// wie damagePlayer: Rolle, Unverwundbarkeit, Wirbel und Erdspalter schützen
function damagePlayerImmune(g) {
  const p = g.player;
  if (Dev.god) return true;                     // Developer-Modus: Gottmodus
  if (p.dodgeInvuln) {
    if (!p.dodge.dodged) { p.dodge.dodged = true; Stats.add('dodges'); fxText(g, p.x, p.y - 80, tr('fx.dodged'), '#c8e8b8', 13, 0.7); }
    return true;
  }
  return p.invuln > 0 || p.whirl || p.smashInvuln;
}

/* ---------------- Baal ---------------- */
const baalHeartY = (b) => lerp(BAAL.heartHi, BAAL.heartLo, b.slump) + (1 - (b.rise === undefined ? 1 : b.rise)) * 200;

function baalOrb(g, b, x, y) {
  const p = g.player;
  const a = Math.atan2(p.y - 40 - y, p.x - x);
  bossShot(g, {
    kind: 'orb', mode: 'home', x, y, r: 14, speed: 200, turn: 1.7,
    vx: Math.cos(a) * 200, vy: Math.sin(a) * 200,
    kickable: true, burn: true, dmg: Math.round(16 * b.N.dmg), life: 7,
  });
  Sfx.shoot('fire');
}

function baalThrone(b, g, dt, p) {
  b.pillarT -= dt; b.summonT -= dt;
  if (b.pillarT <= 0) {
    g.hazards.push({ kind: 'pillar', x: clamp(p.x, Arena.l + 30, Arena.r - 30), t: 0, dmg: Math.round(20 * b.N.dmg) });
    Sfx.shoot('fire');
    b.pillarT = b.cd(b.hp < b.maxHp * 0.83 ? 3.6 : 4.6);
  }
  if (b.summonT <= 0) {
    if (addsAlive(g) < 2) bossSpawnAdd(g, Math.random() < 0.6 ? 'imp' : 'pyromancer', p.x < 960 ? Arena.r - 70 : Arena.l + 70);
    b.summonT = b.cd(10);
  }
  switch (b.act) {
    case 'sit':
      b.tell = null;
      if (b.at > 0) break;
      b.act = 'orbWind'; b.at = b.cd(0.7);
      b.orbs = b.hp < b.maxHp * 0.83 ? 2 : 1;
      Sfx.enemyWindup(false);
      break;
    case 'orbWind':
      b.hand = 1;
      b.tell = { x: b.x - 120 * BAAL.seat, y: GROUND_Y - 360 * BAAL.seat, red: false };
      if (b.at > 0) break;
      baalOrb(g, b, b.x - 120 * BAAL.seat, GROUND_Y - 260 * BAAL.seat);
      if (--b.orbs > 0) b.at = b.cd(0.7);
      else { b.act = 'sit'; b.at = b.cd(2.6); }
      break;
  }
}

function baalWarrior(b, g, dt, p) {
  const dx = p.x - b.x, dist = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
  b.vx = 0;
  const strike = (dmg, reach) => {
    const box = { x: b.facing > 0 ? b.x : b.x - reach, y: GROUND_Y - BAAL.h, w: reach, h: BAAL.h };
    if (!aabb(box, p.hurtbox())) return;
    bossHurt(g, b, dmg, b.x, { attacker: { dead: false, stagger: () => { b.parried = true; } } });
  };
  switch (b.act) {
    case 'walk':
      b.tell = null;
      b.facing = dir;
      if (dist > 150) b.vx = dir * 95;
      b.walkT = (b.walkT || 0) + (b.vx ? dt : 0);
      if (b.at > 0) break;
      b.n++;
      if (dist < 210) { b.act = 'comboWind'; b.combo = 0; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
      else if (b.n % 2) { b.act = 'stompWind'; b.at = b.cd(0.85); Sfx.enemyWindup(true); }
      else { b.act = 'rowWind'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
      break;
    case 'comboWind':
      b.tell = { x: b.x, y: GROUND_Y - BAAL.h - 40, red: false };
      if (b.at > 0) break;
      b.act = 'combo'; b.at = 0.14; b.tell = null;
      b.vx = b.facing * 160;
      Sfx.swing();
      strike(22, 140);
      if (b.parried) {
        b.parried = false;
        b.act = 'stagger'; b.at = 2.0;
        fxText(g, b.x, GROUND_Y - BAAL.h - 40, tr('fx.parried'), '#ffffff', 18, 1.2);
        addShake(g, 8);
      }
      break;
    case 'combo':
      b.vx = b.facing * 120;
      if (b.at > 0) break;
      b.combo++;
      if (b.combo < 3) { b.act = 'comboWind'; b.at = b.cd(0.42); b.facing = dir; }
      else { b.act = 'recover'; b.at = b.cd(0.8); }
      break;
    case 'stompWind':
      b.tell = { x: b.x, y: GROUND_Y - BAAL.h - 40, red: true };
      if (b.at > 0) break;
      for (const d of [-1, 1]) g.hazards.push({ kind: 'wave', x: b.x + d * 60, dir: d, t: 0, dmg: Math.round(18 * b.N.dmg) });
      fxBurst(g, b.x, GROUND_Y, { n: 30, jx: 40, colors: ['#ff7a2a', '#ffb35a', '#3a2428'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.3, 0.7], grav: 800, add: true });
      addShake(g, 12); Sfx.stomp();
      b.act = 'recover'; b.at = b.cd(0.8); b.tell = null;
      break;
    case 'rowWind':
      b.tell = { x: b.x, y: GROUND_Y - BAAL.h - 40, red: false };
      if (b.at > 0) break;
      for (let i = 0; i < 4; i++) {
        const x = b.x + b.facing * (130 + i * 110);
        if (x > Arena.l + 20 && x < Arena.r - 20) g.hazards.push({ kind: 'pillar', x, t: -i * 0.25, dmg: Math.round(20 * b.N.dmg) });
      }
      Sfx.shoot('fire');
      b.act = 'recover'; b.at = b.cd(0.9); b.tell = null;
      break;
    case 'stagger':
      b.tell = null;
      if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(0.4); }
      break;
    case 'recover':
      if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(0.6); }
      break;
  }
  b.x = clamp(b.x + b.vx * dt, Arena.l + BAAL.w / 2, Arena.r - BAAL.w / 2);
}

// Erdspalter auf die feststeckende Faust: Baal sackt zusammen, das Herz sinkt herab
function baalStun(g, b, f) {
  if (b.act === 'stunned') return;
  f.s = 'up'; f.t = 0;
  // die andere Faust, die gerade ausholt, sinkt zurück (sonst hängt sie samt Warnring in der Luft)
  for (const o of b.fists) if (o !== f && o.s === 'raise') { o.s = 'up'; o.t = 0; }
  b.act = 'stunned'; b.at = 3.6;
  b.tell = null;
  g.hitstop = Math.max(g.hitstop, 0.15);
  addShake(g, 16);
  fxText(g, f.x, GROUND_Y - 140, tr('fx.baalStunned'), '#ffd34a', 20, 1.6);
  fxBurst(g, f.x, GROUND_Y - 30, { n: 40, jx: 30, colors: ['#ff7a2a', '#ffe080', '#3a2428'], spread: Math.PI * 2, speed: [80, 320], life: [0.4, 0.9], size: [1.5, 3.5], grav: 500, add: true });
  Sfx.boom();
  addScore(g, 300);
}

function baalColossus(b, g, dt, p) {
  // Lava: schwillt alle 14 s an und weicht wieder zurück
  b.lavaT += dt;
  const c = b.lavaT % 14;
  const lw = c < 4 ? lerp(LAVA.min, LAVA.max, c / 4) : c < 7 ? LAVA.max : c < 10 ? lerp(LAVA.max, LAVA.min, (c - 7) / 3) : LAVA.min;
  for (const h of g.hazards) if (h.kind === 'lava') h.w = lw;
  b.rise = Math.min(1, (b.rise || 0) + dt);

  for (const f of b.fists) {
    f.t -= dt;
    if (f.s === 'stuck' && f.t <= 0) { f.s = 'up'; f.t = 0; }
  }
  switch (b.act) {
    case 'idle':
      b.tell = null;
      b.slump = Math.max(0, b.slump - dt * 2);
      if (b.at > 0) break;
      b.n++;
      if (b.n % 3) {
        const f = b.fists[p.x < 960 ? 0 : 1];
        b.fist = f;
        f.s = 'raise'; f.tx = clamp(p.x, Arena.l + 60, Arena.r - 60); f.t = b.cd(1.15);
        b.act = 'fistWind';
        Sfx.enemyWindup(true);
      } else { b.act = 'orbWind'; b.at = b.cd(0.7); b.orbs = 2; Sfx.enemyWindup(false); }
      break;
    case 'fistWind': {
      const f = b.fist;
      if (f.t > 0.3) f.tx = clamp(lerp(f.tx, p.x, Math.min(1, dt * 2.5)), Arena.l + 60, Arena.r - 60);
      f.x = f.tx;
      b.tell = { x: f.x, y: GROUND_Y - 200, red: true };
      if (f.t > 0) break;
      f.s = 'stuck'; f.t = 2.7;
      if (!p.dead && Math.abs(p.x - f.x) < 84 && playerLow(p, 90)) bossHurt(g, b, 30, f.x, { unblockable: true, push: 460 });
      g.rings.push({ x: f.x, t: 0, dur: 0.35, r: 90 });
      fxBurst(g, f.x, GROUND_Y, { n: 34, jx: 40, colors: ['#3a2428', '#5a3a3a', '#ff7a2a', '#ffb35a'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 280], life: [0.3, 0.8], grav: 800 });
      addShake(g, 14); Sfx.stomp();
      b.act = 'idle'; b.at = b.cd(2.4); b.tell = null;
      fxText(g, f.x, GROUND_Y - 110, tr('fx.fistHint', { key: Controls.actionLabel('down') }), '#ffd34a', 13, 1.6);
      break;
    }
    case 'orbWind':
      b.hand = 1;
      b.tell = { x: 960, y: GROUND_Y - 380, red: false };
      if (b.at > 0) break;
      baalOrb(g, b, 960 + (b.orbs % 2 ? -150 : 150), GROUND_Y - 300);
      if (--b.orbs > 0) b.at = b.cd(0.6);
      else { b.act = 'idle'; b.at = b.cd(2.0); }
      break;
    case 'stunned':
      b.tell = null;
      b.slump = Math.min(1, b.slump + dt * 2.5);
      if (b.at <= 0) { b.act = 'idle'; b.at = b.cd(1.2); }
      break;
  }
}
