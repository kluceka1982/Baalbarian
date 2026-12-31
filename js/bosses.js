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
     forest – Spinnenkönigin: hängt hoch oben, nur Sprunghiebe treffen; am Boden gepanzert, bis sie nach dem Sprung feststeckt
     swamp  – Moorhydra: Köpfe, die danebenbeißen, stecken fest (nur dann verwundbar)
     cave   – Vharog: Knochenschild vorn, Rückentreffer reizen ihn zum Rückhieb, Ansturm in die Wand betäubt ihn, Kreischen stößt weg
     graveyard – Azhul: unverwundbarer Leib, solange ein Sarg offen steht; alle drei Deckel zugleich zutreten → wehrlose Seele,
              nur sie nimmt Schaden; sind zwei zu, springt er auf einen und reißt ihn auf
     blight – Rattenkönig: im vollen Mantel aus Ratten unverwundbar – jeder Rattenteppich ist ein Stück Mantel und lässt
              ihn schrumpfen und offen, bis er zurückkehrt; Erdspalter und Wirbel zerquetschen den Teppich unterwegs
     shore  – Draugmar: zäh, bis der Ankerschwung (ducken/rollen) sich im Wrack verhakt
     field  – Ulgroth: der Aasberg hinter dem Feld, kein Hieb erreicht ihn – er schleudert Gefallene aufs Feld; ihre Kadaver
              tritt man in den brennenden Scheiterhaufen (links oder rechts), jedes Opfer reißt ein Stück aus ihm
     pass   – Hrimgar: Eispanzer, an dem Hiebe nur kratzen – jeder Wirbel sprengt ihn, dann ist er kurz nackt
     desert – Dünenschlund: spürt Erschütterungen und bricht dort hervor – wer stillsteht, lockt ihn mit offenem Schlund
              heraus; ein Erdspalter ködert ihn an den Aufprallpunkt
     lair   – Ignareth: Kopf aus der Höhle, Schuppen halten Hiebe ab – die Pranke stampft Felsbrocken von der Decke, getreten
              an den Kopf betäuben sie ihn (Nahkampf-Fenster); Flammenwalze (springen, Deckung hinter Brocken), Feuerbälle;
              in Phase 2 bringt ihr Feuer liegende Brocken zum Glühen – glühend verbrennen sie beim Tritt
     spire  – Malakar: hinter der Runenbarriere unverwundbar – seine Arkankugeln per Hieb zurückschlagen (Ballwechsel),
              bis er verfehlt und die Barriere bricht; in Phase 2 zwei Trugbilder, die seine Angriffe antäuschen und mit ihm die Plätze tauschen (nur der echte wirft einen Schatten)
     hell   – Baal: Kugeln zurücktreten → parieren → Erdspalter auf die Faust, dann das gesunkene Herz
   Zähe Zonen: mul < 1 und tough = Hinweistext (bossTough); key = fester Name der Zone (Blutung, js/combat.js).

   Ablauf (js/game.js): startBoss → Boss.update → bossDie → bossCleared.
   Geschosse der Bosse liegen mit boss: true in g.arrows (updateBossShot),
   eigene Gefahren in g.hazards (updateBossHazard). Gezeichnet wird alles
   in js/bossart.js. Texte: boss.<id>, boss.<id>.sub, boss.<id>.p2/p3,
   fx.* und hint.boss.* in js/i18n.js.

   Hooks je Boss (BOSS_DEFS):
     init(b, g)          Startwerte
     update(b, g, dt)    Kampf (nur im Modus 'fight' und solange der Barbar lebt)
     idle(b, g, dt)      Auftritt, Phasenwechsel, Barbar tot
     parts(b)            Trefferzonen: { x, y, w, h, mul?, clang?, hit?(g, kind, dmg, dir), smash?(g), only? }
                         (only: 'kick' = die Zone gibt es nur für den Tritt; Hiebe und Wirbel gehen an ihr vorbei)
     target(b)           Ziel eines zurückgetretenen Geschosses (oder null)
     kick(b, g, p, s)    eigener Tritt gegen ein Geschoss (true = erledigt, z. B. Ulgroths Kadaver schlittern)
     addDied(b, g, e)    ein Geworfener (e.carrion) ist gefallen (aus killEnemy, js/combat.js)
     deep                der Boss steht hinter dem Feld: body wird in der Kulisse gezeichnet (js/render.js)
     fromDepth           Auftritt aus der Tiefe: er steht schon an seinem Platz (approach), nur sein Bild kommt in Größenstufen
                         aus der Kulisse nach vorn (drawBoss in js/render.js)
     phase(b, g)         beim Phasenwechsel
     bbox(b)             Bereich, den die Zeichnung belegt (zum Backen)
   ========================================================= */

const BOSS = {
  arena: [480, 1440],   // gesperrter Bildschirm in der Arenamitte
  intro: 2.8,           // Auftritt: unverwundbar, greift nicht an
  near: 0.8,            // … Anteil davon, nach dem ein Herr aus der Tiefe (fromDepth) vorn angekommen ist
  phaseT: 2.2,          // Phasenwechsel
  dieT: 3.4,            // Todeskampf, danach Belohnung (Baal: länger)
  score: 5000,          // Punkte × Platz im Durchgang (1 = Ruinen … 5 = Hölle)
  gold: 45,             // Gold × Platz im Durchgang
  backT: 0.42,          // Flugzeit eines zurückgetretenen Geschosses
  kickPad: 20,          // der Tritt erreicht Geschosse etwas großzügiger
};
const BOSS_IDS = ['ruins', 'forest', 'swamp', 'cave', 'graveyard', 'blight', 'shore', 'field', 'pass', 'desert', 'lair', 'spire', 'hell'];   // Boss-ID = Reichs-ID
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
const ECHO_COL = { ruins: '#ff6a5a', forest: '#b8a8ff', swamp: '#9ae05a', cave: '#e0a84a', graveyard: '#9affc0', blight: '#8aa030', shore: '#5ab0ff', field: '#d06a4a', pass: '#e8f8ff', desert: '#f0e0b0', lair: '#ffe23a', spire: '#e070ff', hell: '#ff8a2a' };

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
  enemyPortal(g, e);
  fxBurst(g, x, GROUND_Y - e.h / 2, { n: 12, jx: 10, jy: e.h / 2, colors: ['#5a2a7a', '#8a4ab0', '#2a1438'], angle: -Math.PI / 2, spread: 2.5, speed: [10, 60], life: [0.5, 1.0], grav: -40, add: true, ground: false });
  return e;
}
// Stampfer eines Herrn am Boden: Risse, Druckwelle durch die Kulisse, Brocken zur Kamera (js/entities.js); r = halbe Breite der Risse
function bossStomp(g, x, r) { addMark(g, 'crack', x, r); addShock(g, x); addDebris(g, x); }
const addsAlive = (g) => g.enemies.reduce((n, e) => n + (e.dead ? 0 : 1), 0);

// Gefolge: zu Kampfbeginn n Krieger aus dem Reich des Herrn, links und rechts am Rand
const BOSS_RETINUE_TEMPO = ['field', 'blight', 'hell'];   // Ulgroths Geworfene, Pestratten, Baals Imps
function bossRetinue(g, b, n) {
  const R = (BIOME[b.id] || biomeFor(g.wave)).roster, types = [R.guard, R.lunger];
  // rechts nur bis vor die Wand des Herrn (Stein des Blutgötzen, Ignareths Höhle) – dahinter erreicht sie kein Hieb
  const wall = b.id === 'ruins' ? b.x - GOETZE.wall : b.id === 'lair' ? b.x - IGNA.wall : Infinity;
  const right = Math.min(Arena.r - 70, wall - 60);
  for (let i = 0; i < n; i++) bossSpawnAdd(g, types[i % types.length], i % 2 ? Arena.l + 70 : right);
}

// Schaden am Barbaren mit den Werten des Durchlaufs (New Game+)
const bossHurt = (g, b, base, x, o) => damagePlayer(g, Math.round(base * b.N.dmg), x, o || {});
// Zurückgetretene Geschosse: fester Anteil des Lebens (in NG+ mehr Treffer nötig)
const kickDmg = (b, frac) => Math.ceil(b.maxHp * frac / Math.sqrt(b.N.hp));

// Abschnitt am Boden, in dem sich der Barbar befindet (für Bodenwellen und Explosionen)
const playerLow = (p, h = 60) => p.y > GROUND_Y - h;

// Auftritt aus der Tiefe: o (der Herr oder der Rattenkönig) steht bei x und geht auf der Stelle, bis sein Bild vorn ist
function approach(b, o, x, dt) {
  const go = b.introK < BOSS.near;
  o.x = x; o.vx = go ? -1 : 0;
  if (go) o.walkT = (o.walkT || 0) + dt;
}

/* ---------------- Der Boss ---------------- */
class Boss {
  // might = Faktoren des Blutmaßes (js/might.js, Might.measure in startBoss): { bossHp, dmg }; fehlt bei Vorschaubildern
  constructor(id, g, might = null) {
    this.id = id; this.D = BOSS_DEFS[id];
    // Faktoren der Schwierigkeitsstufe; Leben und Schaden der Bosse eigens (bossHp/bossDmg), damit
    // die Erleichterungen der Stufe Normal nur die Wellen betreffen
    const N = runTier();
    this.N = { ...N, hp: N.bossHp * curseV('lords'), dmg: N.bossDmg };   // Fluch Zorn der Fürsten
    // Tiefenfaktor: ein Boss fern seines gewohnten Platzes wird zäher bzw. schwächer
    this.depth = bossDepth(id, this.D);
    this.N.hp *= this.depth; this.N.dmg *= this.depth; this.N.tempo /= this.depth ** BOSS_DEPTH.tempoExp;
    // Blutmaß (ab Hart): ein starker Barbar trifft auf einen zäheren, härteren Herrn (Phasenschutz bleibt)
    if (might) { this.N.hp *= might.bossHp; this.N.dmg *= might.dmg; }
    this.awake = !!N.awake;      // Hart, Albtraum: frühere Phasengrenzen und ein neuer Kniff
    this.unchained = !!N.unchain;  // Albtraum (Endloser Abstieg ab Kreis III): dritte Phase mit Echo
    // Gefolge (Endloser Abstieg ab Kreis IV): Herren, deren Kampf von eigenen Kriegern lebt, werden stattdessen schneller
    this.retinue = BOSS_RETINUE_TEMPO.includes(id) ? 0 : N.retinue || 0;
    if (N.retinue && !this.retinue) this.N.tempo /= ENDLESS.retinueTempo;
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
        if (this.retinue) { bossRetinue(g, this, this.retinue); this.retinue = 0; }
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
  if (kind !== 'bleed') {   // Blutung ist kein Treffer – wie bei den Wellengegnern keine Combo
    g.comboHits++;
    g.bestMult = Math.max(g.bestMult, comboMult(g));
  }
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
  g.arrows = g.arrows.filter((a) => !a.boss || a.mode === 'rest' || a.mode === 'slide');   // liegende Felsbrocken (Ignareth) und Kadaver (Ulgroth) bleiben liegen
  // ein Rattenteppich unterwegs kehrt mit dem Wechsel in den Mantel zurück (sonst bliebe der König offen, auch beim Entfesseln)
  for (const h of g.hazards) if (h.kind === 'ratcarpet' && !h.dead && h.owner) ratKingWhole(h.owner);
  g.hazards = g.hazards.filter((h) => h.kind === 'lava' || h.kind === 'crater' || h.kind === 'soulfire');   // Seelenfeuer trifft nach dem Phasenwechsel
  g.hitstop = Math.max(g.hitstop, 0.15);
  addShake(g, 14);
  b.shake = 10;
  Sfx.bossPhase();
  if (b.phase === b.unchainPhase) { bossUnchain(g, b); return; }   // Albtraum: entfesselt, das Muster bleibt
  b.act = 'idle'; b.at = 1;
  const ph = b.phase + 1, awake = b.awake;
  pushBanner(() => ({ title: tr(awake ? 'boss.phaseAwake' : 'boss.phase', { n: fmtInt(ph) }), sub: tr('boss.' + b.id + '.p' + ph) }), { dur: 2.4, boss: true });
  if (b.D.phase) b.D.phase(b, g);
  // Baal im Albtraum: in seiner letzten Gestalt kehren alle Echos wieder
  if (b.unchained && b.id === 'hell' && b.phase === b.phaseHp.length) {
    b.echoAll = true;
    b.N.tempo *= BOSS_WAKE.unchainTempo;
    pushBanner(() => ({ title: tr('boss.unchained'), sub: tr('boss.echo.all') }), { dur: 2.6, boss: true });
    // und der Schattenbarbar tritt ein letztes Mal an seine Seite (js/shadow.js), mit Wirbel – nur in Baals Traum
    const p = g.player;
    if (b.N.dream) spawnShadow(g, p.x < (Arena.l + Arena.r) / 2 ? Arena.r - 120 : Arena.l + 120, { realm: 'hell', whirl: true, hpMul: SHADOW.baalHp });
  }
}

/* ---------------- Entfesselt (Albtraum): das Echo des vorigen Bosses ---------------- */
// Echo = der zuletzt besiegte Boss dieses Durchlaufs; der erste Boss hat kein Vorbild – der Traum erinnert sich an Baal
function bossUnchain(g, b) {
  const last = g.bossesSlain.length ? g.bossesSlain[g.bossesSlain.length - 1].id : null;
  b.echo = last && last !== b.id && BOSS_IDS.includes(last) ? last : 'hell';
  b.N.tempo *= BOSS_WAKE.unchainTempo;            // holt schneller aus
  const echo = b.echo;
  pushBanner(() => ({ title: tr('boss.unchained'), sub: tr('boss.echo.' + echo) }), { dur: 2.6, boss: true });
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
    case 'graveyard':      // Geisterhand aus dem Boden – hält kurz fest
      g.hazards.push({ kind: 'ghosthand', x: px, t: 0, warn: BOSS_WAKE.echoWarn, dmg: dmg(12), hold: AZHUL.hold });
      Sfx.burrow();
      break;
    case 'blight':         // Pestwolke unter dem Barbaren
      g.hazards.push({ kind: 'echo', echo: id, x: px, t: 0 });
      Sfx.poison();
      break;
    case 'shore': {        // Ankerschwung vom fernen Arenarand auf Kopfhöhe – ducken
      const from = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
      bossShot(g, { kind: 'anchorecho', x: from > 0 ? Arena.r - 20 : Arena.l + 20, y: GROUND_Y - SICKLE.y, r: 16, vx: -from * 600, dmg: dmg(14), life: 4 });
      Sfx.chain();
      break;
    }
    case 'field':          // ein Gefallener stürzt aus der Tiefe auf den Barbaren herab – aus dem Warnkreis laufen oder rollen
      g.hazards.push({ kind: 'corpsethrow', echo: true, x: px, t: 0, warn: BOSS_WAKE.echoWarn + 0.3, type: ULG_FOES[Math.floor(Math.random() * ULG_FOES.length)],
        fx: (Arena.l + Arena.r) / 2, fy: GROUND_Y - ULG.handY, spin: 6, dmg: dmg(16) });
      Sfx.catapult();
      break;
    case 'pass':           // Eisspeer aus dem Boden unter dem Barbaren
      g.hazards.push({ kind: 'icespear', x: px, t: 0, warn: BOSS_WAKE.echoWarn, dmg: dmg(14) });
      Sfx.frost();
      break;
    case 'desert':         // Sandstrudel unter dem Barbaren – zieht zur Mitte
      g.hazards.push({ kind: 'sandpit', x: px, t: 0, warn: BOSS_WAKE.echoWarn, dur: 1, dmg: dmg(10) });
      Sfx.burrowSand();
      break;
    case 'lair': {         // Feuerball aus der Höhe: Warnkreis unter dem Barbaren
      const s = bossShot(g, { kind: 'fireball', land: 'fireball', x: px, y: GROUND_Y - 640, r: 13, dmg: dmg(14), burn: true, life: 4 });
      lobShot(s, px, GROUND_Y - s.r, BOSS_WAKE.echoWarn + 0.3, 400);
      Sfx.wyrmRoar();
      break;
    }
    case 'spire': {        // Arkankugel vom fernen Arenarand auf Kopfhöhe – ducken
      const from = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
      bossShot(g, { kind: 'voidorb', x: from > 0 ? Arena.r - 20 : Arena.l + 20, y: GROUND_Y - SICKLE.y, r: 14, vx: -from * 520, dmg: dmg(13), life: 4 });
      Sfx.arcaneCast();
      break;
    }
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
  g.arrows = g.arrows.filter((a) => !a.boss && a.friendly);   // auch Pfeile, Speere und Bomben des Gefolges erlöschen
  g.hazards = [];
  g.player.dot = null; g.player.blight = null; g.player.frost = null;   // Brand/Gift/Fäulnis des Bosses erlischt mit ihm – sonst stirbt man noch im Todeskampf
  g.hitstop = Math.max(g.hitstop, 0.3);
  addShake(g, 18);
  Sfx.bossDie();
  Deeds.on('bossDie', b);   // Ruhmestaten: Momentaufnahme des Todesstoßes
  const no = bossPos(b.id);   // Lohn nach Platz im Durchgang – die Summe je Durchgang bleibt gleich
  const pts = addScore(g, BOSS.score * no);
  const bb = b.D.bbox(b), cx = clamp(bb.x + bb.w / 2, g.cam.x + 200, g.cam.x + VIEW_W - 200);
  fxText(g, cx, bb.y + 40, tr('fx.bossSlain'), '#ffd34a', 26, 2.4);
  fxText(g, cx, bb.y + 72, '+' + fmtInt(pts), '#ffb35a', 20, 2.4);
  // Geierkralle und Krähenmünze (Händler) gelten auch hier
  spillGold(g, cx, bb.y + bb.h * 0.6, Math.round(BOSS.gold * no * (1 + GOLD.perWave * (absWave() - 1)) * g.player.mods.goldMul * (g.player.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1)), 30);
}

/* ---------------- Angriffe des Barbaren auf den Boss (aus js/combat.js) ---------------- */
// eine Trefferzone treffen; Ergebnis: 'hit' | 'clang' | null
function bossPartHit(g, b, part, dmg, kind, dir) {
  const cx = part.x + part.w / 2, cy = part.y + part.h / 2;
  dmg *= g.player.buffs.whetstone ? SHOP_BUFF.whetstone : 1;   // Wetzstein (Händler) – auch für Zonen mit eigener Trefferfunktion
  if (part.hit) return part.hit(g, kind, dmg, dir);
  if (part.clang) { bossClang(g, b, cx, cy, part.clang); return 'clang'; }
  const hit = bossDamage(g, b, dmg * (part.mul || 1), cx, cy, kind);
  if (hit && part.tough && kind !== 'bleed') bossTough(g, b, cx, cy, part.tough);
  return hit ? 'hit' : null;
}

// Treffer auf eine zähe Zone (mul < 1, außerhalb des Taktik-Fensters): Hinweis, nicht zu oft
function bossTough(g, b, x, y, key) {
  if (b.clangT > 0 || b.dead || b.mode !== 'fight') return;
  b.clangT = 1.4;
  fxText(g, x, y - 34, tr(key), '#9fb4d8', 13, 1.0);
}

// Hieb oder Tritt: jeder Angriff trifft den Boss höchstens einmal
function bossStrike(g, p, a, box) {
  const b = g.boss;
  if (!b || a.hit.has(b)) return null;
  for (const part of b.parts()) {
    if (part.only && part.only !== a.type) continue;   // Azhuls Sargdeckel: nur der Tritt
    if (!aabb(box, part)) continue;
    a.hit.add(b);
    // Pulshieb (Baals Traum): auch gegen Bosse, aber schwächer
    const pulse = pulseNow(g);
    if (pulse) { Sfx.pulse(); Stats.add('pulses'); }
    const res = bossPartHit(g, b, part, a.cfg.dmg * (pulse ? DREAM.pulseBoss + p.mods.pulse / 2 : 1), a.type, p.facing);   // Traumfänger: halb so viel
    if (a.type === 'slash' || a.type === 'kick') Deeds.on('strike', pulse);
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
  const W = p.whirl ? p.whirl.cfg : p.whirlCfg;
  const rad = W && W.drill ? W.radius : p.whirlRadius, cy = p.y - 40;   // Reißwirbel: Wirbel-Segen verlängern die Bohrstrecke, nicht den Radius
  for (const part of b.parts()) {
    if (part.only) continue;
    const dx = clamp(p.x, part.x, part.x + part.w) - p.x, dy = clamp(cy, part.y, part.y + part.h) - cy;
    if (Math.abs(dx) > rad || Math.abs(dy) > rad) continue;
    const hit = bossPartHit(g, b, part, dmg * (pulseNow(g) ? DREAM.pulseBoss + g.player.mods.pulse / 2 : 1), 'whirl', dx >= 0 ? 1 : -1) === 'hit';
    if (hit) { bossHex(g, b, part, dx >= 0 ? 1 : -1); bossBleedOn(g, b, part); }
    return hit;
  }
  return false;
}

// Erdspalter: trifft Zonen nahe am Boden; manche reagieren eigens (Baals Faust)
// Raubvogelsturz: eine liegende Zone (prone) genau am Landepunkt wird aufgespießt (DIVE.impale)
function bossSmash(g, p, rad) {
  const b = g.boss;
  if (!b) return false;
  if (b.D.smashAll && b.mode === 'fight') b.D.smashAll(b, g, p, rad);   // Rattenkönig: Ratten am Boden
  let many = false;
  for (const part of b.parts()) {
    if (part.y + part.h < GROUND_Y - 40) continue;
    const dx = clamp(p.x, part.x, part.x + part.w) - p.x;
    if (Math.abs(dx) > rad) continue;
    // smashMany (Azhuls Särge): der Erdspalter erfasst jede solche Zone in Reichweite und trifft dazu die erste übrige Zone
    if (part.smash && part.smashMany) { part.smash(g); many = true; continue; }
    if (part.smash) { part.smash(g); return true; }
    const pierce = part.prone && p.smashCfg.dive && Math.abs(dx) <= DIVE.reach;
    const hit = bossPartHit(g, b, part, p.smashDmg * (pierce ? DIVE.impale + p.mx.impale : 1), 'smash', dx >= 0 ? 1 : -1) === 'hit';
    if (hit) bossHex(g, b, part, dx >= 0 ? 1 : -1);
    if (hit && pierce) {
      Stats.add('impales');
      fxText(g, p.x, part.y - 40, tr('fx.impaled'), '#ff6a5a', 18, 1.1);
      Sfx.impale();
      bossBleedOn(g, b, part);
    }
    return hit || many;
  }
  return many;
}

// Hieb gegen Malakars Arkankugeln: im Trefferrahmen des Hiebs schlägt sie zurück (js/combat.js, playerAttack)
function bossSlashReturn(g, p, a, box) {
  if (a.returned || a.type !== 'slash' || a.cut > 0) return;   // Rhazka: nur der erste Schnitt schlägt zurück
  // kurze Waffen bekommen etwas mehr Spielraum vor der Klinge – das Fenster wird für alle vier ähnlich lang
  const pad = Math.max(0, MALA.padRef - a.cfg.reach) * 0.8 + 10;
  const kb = { x: p.facing > 0 ? box.x : box.x - pad, y: box.y - 16, w: box.w + pad, h: box.h + 32 };
  for (const s of g.arrows) {
    if (!s.arcane || !s.returnable || s.dead || s.mode !== 'fly') continue;
    if (!aabb(kb, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })) continue;
    if (Math.sign(s.vx) === p.facing) continue;                  // nur auf ihn zufliegende Kugeln
    a.returned = true;
    arcaneBack(g, s, heroId(p.hero) === 'axe' ? MALA.axeMul : 1);  // Grakhul holt lange aus, dafür fliegt sie schneller
    return;
  }
}

// zurückgeworfenes Geschoss der Spiegelklinge
function bossMirrorHit(g, a) {
  const b = g.boss;
  if (!b) return false;
  for (const part of b.parts()) {
    if (part.only) continue;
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
    const hw = s.kickW || s.r;   // liegende Kadaver (Ulgroth) sind breiter als hoch
    if (!aabb(kb, { x: s.x - hw, y: s.y - s.r, w: hw * 2, h: s.r * 2 })) continue;
    a.hit.add(s);
    if (s.hot > 0) {          // glühender Felsbrocken (Ignareth, Phase 2): verbrennt den Fuß und rührt sich nicht
      fxText(g, p.x, p.y - 124, tr('fx.boulderHot'), '#ff8a3a', 15, 1.0);
      fxBurst(g, s.x, s.y, { n: 12, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], spread: Math.PI * 2, speed: [40, 160], life: [0.2, 0.4], size: [1, 2.4], grav: -40, add: true, ground: false });
      if (damagePlayer(g, Math.round(IGNA.hotDmg * (g.boss ? g.boss.N.dmg : 1)), s.x, { unblockable: true, src: 'lair' }) === 'hit') afflict(g, 'fire', 2, 3, 'lair');
      continue;
    }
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
  if (b && b.D.kick && b.D.kick(b, g, p, s)) return;   // Ulgroths Kadaver schlittern über den Boden
  const tg = b && b.D.target ? b.D.target(b) : null;
  if (!tg) { shotBreak(g, s); return; }
  s.mode = 'back'; s.friendly = true;
  Stats.add('kicksBack'); Deeds.on('kickBack');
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
    : s.kind === 'sickle' ? ['#ff3a2a', '#ff8a6a', '#8a0a0a'] : s.kind === 'boulder' ? ['#4a4248', '#6a5e60', '#2a2428', '#8a7a60']
    : s.kind === 'fireball' ? ['#ffe080', '#ff9a3a', '#ff4a1a'] : s.kind === 'carcass' ? ['#3a2a24', '#6a4a3a', '#8a7a6a', '#d8d0b8']
    : ['#e8dcc8', '#ff7a2a', '#ffb35a'];
  const rock = s.kind === 'boulder';
  fxBurst(g, s.x, s.y, { n: rock ? 22 : 14, colors: col, spread: Math.PI * 2, speed: [60, 220], life: [0.2, 0.5], size: rock ? [1.5, 3.5] : [1.2, 3], grav: rock ? 800 : 400, add: s.kind === 'orb' || s.kind === 'skull' || s.kind === 'fireball' });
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
    case 'blast':          // Kanonenkugel Draugmars: schlägt mit einer Explosion ein
      s.dead = true;
      explode(g, s.x, DRAUG.blastR, s.dmg, ['#ffe080', '#ff9a3a', '#ffffff', '#5a5060']);
      return;
    case 'fireball': {     // Feuerball Ignareths: Explosion, kurze Nachglut; in Phase 2 glühen getroffene Brocken
      s.dead = true;
      explode(g, s.x, IGNA.lobR, s.dmg, ['#ffe080', '#ff9a3a', '#ffffff', '#c83a14'], 'lair');
      g.hazards.push({ kind: 'emberfloor', x: s.x, w: 90, t: 0, life: IGNA.floor, tick: 0 });
      if (s.heat) for (const r of ignaRocks(g)) if (Math.abs(r.x - s.x) < IGNA.lobR + r.r) ignaHeat(g, r);
      return;
    }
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
  if (s.arcane) { updateArcane(g, s, dt); return; }   // Malakars Arkankugeln: eigener Ballwechsel
  if (!b || b.dead || s.life <= 0) { shotBreak(g, s); return; }

  // liegender Felsbrocken (Ignareth): wartet auf einen Tritt, glüht (Phase 2) langsam aus; der Wirbel lässt ihn liegen
  if (s.kind === 'carcass' && (s.mode === 'rest' || s.mode === 'slide')) {   // Kadaver (Ulgroth): liegt oder schlittert
    if (s.mode === 'slide') ulgSlide(g, b, s, dt); else ulgCarcassRest(g, b, s, dt);
    return;
  }
  if (s.mode === 'rest') {
    if (s.hot > 0) {
      s.hot = Math.max(0, s.hot - dt);
      if (Math.random() < dt * 8 * (s.hot / IGNA.hotT + 0.3)) fxBurst(g, s.x + rand(-10, 10), s.y - s.r, { n: 1, colors: s.hot > 1.5 ? ['#ffb35a', '#ff7a2a'] : ['#5a5060', '#3a3440'], angle: -Math.PI / 2, spread: 0.6, speed: [20, 60], life: [0.4, 0.8], size: [1, 2.4], grav: -50, add: s.hot > 1.5, ground: false });
    }
    return;
  }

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
  const res = damagePlayer(g, s.dmg, from, { unblockable: !!s.unblockable, slow: s.slow, shot: true });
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
        else if (h.echo === 'blight') g.hazards.push({ kind: 'miasma', x: h.x, t: 0, life: 3, r: 50, speed: 0, src: 'blight' });
        else {
          g.hazards.push({ kind: 'puddle', x: h.x, t: 0, life: 3.5 });
          fxBurst(g, h.x, GROUND_Y - 4, { n: 14, jx: 20, colors: ['#7ac83a', '#b8ff7a', '#3a6a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 180], life: [0.3, 0.6], grav: 700 });
          Sfx.poison();
        }
      }
      break;
    case 'ratcarpet':     // Rattenteppich des Rattenkönigs: zur Wand, wenden, zurück zum König
      ratCarpetStep(g, h, dt);
      break;
    case 'ghosthand':     // Grabesstoß (Azhul): Warnkreis, dann greifen Geisterhände nach dem Barbaren
      if (!h.done && h.t >= h.warn) {
        h.done = true;
        if (!p.dead && Math.abs(p.x - h.x) < 30 + p.w / 2 && playerLow(p, 40)) {
          if (damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'graveyard' }) === 'hit') { holdPlayer(g, h.hold, 'fx.grabbed'); Deeds.on('boss', 'grabbed'); }
        }
        fxBurst(g, h.x, GROUND_Y - 6, { n: 16, jx: 20, colors: ['#8affd8', '#c8fff0', '#2a6a6a'], angle: -Math.PI / 2, spread: 0.8, speed: [80, 200], life: [0.3, 0.6], grav: 200, add: true, ground: false });
        Sfx.emerge();
      }
      if (h.t >= h.warn + 0.6) h.dead = true;
      break;
    case 'corpsethrow': { // Wurf Ulgroths (auch sein Echo): ein Gefallener fliegt aus der Tiefe heran, schlägt ein und steht auf
      if (h.t < h.warn) break;
      h.dead = true;
      if (!p.dead && Math.abs(p.x - h.x) < ULG.landR + p.w / 2 && playerLow(p, 90)) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'field' });
      fxBurst(g, h.x, GROUND_Y - 6, { n: 22, jx: 18, colors: ['#3a2a24', '#5a4a3a', '#8a6a4a', '#d8c8b0'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 260], life: [0.3, 0.7], size: [1.5, 3.5], grav: 900 });
      addShake(g, 6);
      Sfx.land(); Sfx.kickHit();
      const b = g.boss;
      if (!h.echo && b && !b.dead && b.D === BOSS_DEFS.field) ulgSpawn(g, b, h.type, h.x, h.hpMul);
      break;
    }
    case 'ulgfist': {     // Faust Ulgroths: der Schatten wächst, dann schlägt sie ein und bleibt kurz liegen
      if (!h.done && h.t >= h.warn) { h.done = true; ulgFistLand(g, g.boss, h); }
      if (h.t >= h.warn + ULG.fistStay) h.dead = true;
      break;
    }
    case 'soulfire': {    // Seelenfeuer eines verbrannten Kadavers: fährt in den Berg (wartet einen Phasenwechsel ab)
      const b = g.boss;
      if (!b || b.dead) { h.dead = true; break; }
      if (h.t < h.dur || b.mode !== 'fight') break;
      h.dead = true;
      b.shake = 8; b.roar = Math.max(b.roar, 0.7);
      Sfx.boom(); addShake(g, 8);
      bossDamage(g, b, b.kickDmg * h.n, h.tx, h.ty, 'back');
      break;
    }
    case 'icespear':      // Eisspeer (Hrimgar, sein Echo): Warnkreis, dann sticht ein Speer aus dem Boden
      if (h.t < 0) break;
      if (!h.done && h.t >= h.warn) {
        h.done = true;
        if (!p.dead && Math.abs(p.x - h.x) < 26 + p.w / 2 && playerLow(p, 70)) {
          if (damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'pass' }) === 'hit') frostPlayer(g, 'pass');
        }
        fxBurst(g, h.x, GROUND_Y - 20, { n: 18, jx: 10, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], angle: -Math.PI / 2, spread: 0.6, speed: [120, 320], life: [0.3, 0.6], size: [1.5, 3], grav: 500 });
        Sfx.iceBreak();
      }
      if (h.t >= h.warn + 0.7) h.dead = true;
      break;
    case 'frostbreath': { // Frostatem (Hrimgar): Kegel vor ihm – ducken hilft nicht, nur hinaus oder durchrollen
      if (h.t < h.warn) break;
      const inCone = !p.dead && (p.x - h.x) * h.dir > 0 && Math.abs(p.x - h.x) < HRIM.breathR && p.y > GROUND_Y - 190;
      h.tick -= dt;
      if (inCone && h.tick <= 0 && !p.dodgeInvuln) {
        h.tick = 0.35;
        if (!h.hit) { h.hit = true; damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'pass' }); }
        frostPlayer(g, 'pass');
      }
      if (Math.random() < dt * 60) fxBurst(g, h.x + h.dir * rand(20, 80), GROUND_Y - rand(120, 190), { n: 1, colors: ['#ffffff', '#e4f4ff', '#a8d8f0'], angle: h.dir > 0 ? 0.35 : Math.PI - 0.35, spread: 0.5, speed: [260, 420], life: [0.4, 0.7], size: [1.5, 3], grav: 120, drag: 0.6, ground: false });
      if (h.t >= h.warn + h.dur) h.dead = true;
      break;
    }
    case 'sandjet':       // Sandfontäne (Dünenschlund): Warnkreis, dann schießt eine Säule aus dem Boden
      if (h.t < 0) break;
      if (!h.done && h.t >= h.warn) {
        h.done = true;
        if (!p.dead && Math.abs(p.x - h.x) < 30 + p.w / 2 && playerLow(p, 110)) {
          if (damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'desert' }) === 'hit') { p.vy = -520; p.onGround = false; }
        }
        Sfx.sandBurst();
        addShake(g, 3);
      }
      if (h.done && h.t < h.warn + 0.5 && Math.random() < dt * 80) fxBurst(g, h.x + rand(-14, 14), GROUND_Y - 4, { n: 1, colors: ['#c8a070', '#a88050', '#e0c090'], angle: -Math.PI / 2, spread: 0.25, speed: [300, 520], life: [0.3, 0.6], size: [1.5, 3], grav: 700 });
      if (h.t >= h.warn + 0.6) h.dead = true;
      break;
    case 'firesweep': {   // Flammenwalze Ignareths: rollt am Boden nach links – springen, durchrollen oder hinter einem Brocken warten
      if (h.delay > 0) { h.delay -= dt; h.t = 0; break; }
      if (h.stop === undefined) {
        const x1 = h.x + h.dir * IGNA.sweepSpeed * dt;
        let block = null, edge = 0;
        for (const r of ignaRocks(g)) {
          const e = r.x - h.dir * r.r;
          if ((h.x - e) * h.dir < 0 && (x1 - e) * h.dir >= 0 && (!block || (e - edge) * h.dir < 0)) { block = r; edge = e; }
        }
        if (block) {           // ein liegender Brocken hält sie auf – Phase 1: er zerspringt dabei, Phase 2: er glüht davon
          h.x = edge; h.stop = 0;
          if (!p.dead && (p.x - edge) * h.dir > 0) Deeds.on('boss', 'stall');   // der Barbar wartete dahinter
          if (h.heat) ignaHeat(g, block);
          else { shotBreak(g, block); dust(g, block.x, 6); Sfx.kickHit(); }
          fxBurst(g, h.x, GROUND_Y - 30, { n: 24, jx: 8, jy: 20, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2 + h.dir * 0.6, spread: 1.4, speed: [100, 260], life: [0.3, 0.6], size: [1.5, 3.5], grav: -80, add: true, ground: false });
        } else h.x = x1;
      } else h.stop += dt;
      const live = h.stop === undefined || h.stop < 0.25;
      if (live && !h.hit && !p.dead && Math.abs(p.x - h.x) < IGNA.sweepW / 2 + p.w / 2 && p.y > GROUND_Y - IGNA.sweepH) {
        const res = damagePlayer(g, h.dmg, h.x - h.dir * 60, { unblockable: true, src: 'lair', push: 320 });
        if (res !== 'ignored') h.hit = true;
        if (res === 'hit') afflict(g, 'fire', 2, 3, 'lair');
      }
      if (Math.random() < dt * 70) fxBurst(g, h.x + rand(-IGNA.sweepW / 2, IGNA.sweepW / 2), GROUND_Y - rand(0, IGNA.sweepH * 0.8), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a', '#ffffff'], angle: -Math.PI / 2, spread: 0.8, speed: [60, 180], life: [0.25, 0.5], size: [1.5, 3.5], grav: -120, add: true, ground: false });
      if ((h.stop !== undefined && h.stop > 0.45) || h.x < Arena.l + 10 || h.x > Arena.r - 10) h.dead = true;
      break;
    }
    case 'boulderfall':   // Felsbrocken von der Höhlendecke (Ignareths Pranke): Schatten wächst, Einschlag, dann bleibt er liegen
      if (h.t < 0) break;
      if (h.t >= RUBBLE.warn) {
        h.dead = true;
        if (!p.dead && Math.abs(p.x - h.x) < IGNA.rockR + p.w / 2 && p.y > GROUND_Y - 130) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'lair' });
        fxBurst(g, h.x, GROUND_Y - 8, { n: 20, jx: 16, colors: ['#4a4248', '#6a5e60', '#2a2428', '#8a7a60'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 900 });
        addShake(g, 6);
        Sfx.kickHit();
        const b = g.boss;
        if (b && !b.dead && b.D === BOSS_DEFS.lair) ignaRock(g, b, h.x);
      }
      break;
    case 'emberfloor':    // Nachglut des erwachten Atems: wer am Boden darin steht, fängt Feuer
      if (!p.dead && p.onGround && Math.abs(p.x - h.x) < h.w / 2 && (h.tick -= dt) <= 0) { h.tick = 0.5; afflict(g, 'fire', 1.2, 4, 'lair'); }
      if (Math.random() < dt * 30) fxBurst(g, h.x + rand(-h.w / 2, h.w / 2), GROUND_Y - 2, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [30, 110], life: [0.25, 0.6], size: [1, 2.4], grav: -80, add: true, ground: false });
      if (h.t >= h.life) h.dead = true;
      break;
    case 'starfall':      // Sternenfall (Malakar): Warnkreis, dann schlägt ein Stern ein
      if (h.t < 0) break;
      if (!h.done && h.t >= h.warn) {
        h.done = true;
        if (!p.dead && Math.abs(p.x - h.x) < 34 + p.w / 2 && p.y > GROUND_Y - 200) damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'spire' });
        fxBurst(g, h.x, GROUND_Y - 10, { n: 26, jx: 10, colors: ['#ffffff', '#e0c8ff', '#a070ff'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 300], life: [0.3, 0.6], size: [1.5, 3], grav: 300, add: true, ground: false });
        addShake(g, 4);
        Sfx.implode();
      }
      if (h.t >= h.warn + 0.5) h.dead = true;
      break;
    case 'mawmound':      // Hügel über dem Dünenschlund: wölbt sich vor dem Durchbruch (nur Bild und Staub)
      if (Math.random() < dt * 30) sandPuff(g, h.x + rand(-30, 30));
      if (h.t >= h.warn) h.dead = true;
      break;
    case 'sandpit': {     // Sandstrudel (Echo des Dünenschlunds): zieht 1 s zur Mitte
      if (h.t < h.warn) break;
      if (!p.dead && p.onGround && Math.abs(p.x - h.x) < 70 && !p.dodgeInvuln) {
        p.x += clamp(h.x - p.x, -1, 1) * Math.min(Math.abs(h.x - p.x), 180 * dt);
        if (!h.hit && Math.abs(p.x - h.x) < 18) { h.hit = true; damagePlayer(g, h.dmg, h.x, { unblockable: true, src: 'desert' }); }
      }
      if (Math.random() < dt * 30) fxBurst(g, h.x + rand(-60, 60), GROUND_Y - 2, { n: 1, colors: ['#c8a070', '#a88050'], angle: -Math.PI / 2, spread: 1, speed: [20, 60], life: [0.3, 0.5], grav: 200 });
      if (h.t >= h.warn + h.dur) h.dead = true;
      break;
    }
    case 'rubble':        // Geröll / Stalaktit: Schatten wächst, dann schlägt der Brocken ein
      if (!h.hit && h.t >= RUBBLE.warn) {
        h.hit = true;
        if (!p.dead && Math.abs(p.x - h.x) < RUBBLE.w / 2 + p.w / 2 && p.y > GROUND_Y - 130) damagePlayer(g, h.dmg, h.x, { unblockable: true });
        fxBurst(g, h.x, GROUND_Y - 8, { n: 18, jx: 14, colors: h.snow ? ['#ffffff', '#c8d8e8', '#7a8a9a'] : h.cave ? ['#4a4248', '#6a5e60', '#2a2428'] : ['#6a6270', '#8a8090', '#3a3440'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 240], life: [0.3, 0.7], size: [1.5, 3.5], grav: 900 });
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
const QUEEN = { hangY: GROUND_Y - 285, lowY: GROUND_Y - 206, groundY: GROUND_Y - 48,
  back: 146, front: 96, top: 64, h: 110,      // Leib samt Haupt ohne Beine, am Sprite gemessen: hinter und vor der Mitte, darüber, Höhe
  eye: 84 };                                 // Augen vor der Mitte (Ausrufezeichen, Speien)
const HYDRA = { bases: [690, 960, 1230], idleY: GROUND_Y - 250, regrow: 10, reach: 270,
  skull: { side: [60, 46, 68], main: [84, 62, 98] },      // Schädel ohne Halskrause, am Sprite gemessen: hinter und vor dem Zielpunkt, darüber
  rest: { main: [0, -8], 690: [-30, 0], 825: [-20, 56], 960: [125, 60], 1230: [30, 0] } };   // Phase 2: Versatz der Ruhelage
const VHAROG = { w: 84, h: 196, chargeH: 96, walk: 72, charge: 620, charge2: 730, shriekR: 230, shriekCd: 5, shriekCd2: 3.5,
  backMul: 0.5, wrathWind: 0.35, wrathWind2: 0.28,      // Rückentreffer ohne Betäubung: halber Schaden, Rückhieb
  // Leib samt Knochenschild je Haltung am Sprite gemessen: [hinten, vorn, Höhe], +x = Blickrichtung
  box: { walk: [-40, 88, 196], charge: [-62, 114, 112], stunned: [-20, 72, 124] },
  clawR: 118, swipeR: 140 };   // Prankenhieb bis zur Klauenspitze, Hammerschlag bis zum Aufschlag
const vharogPose = (b) => (b.act === 'charge' ? 'charge' : b.act === 'stunned' ? 'stunned' : 'walk');
function vharogBox(b) {
  const k = VHAROG.box[vharogPose(b)];
  return { x: b.facing > 0 ? b.x + k[0] : b.x - k[1], y: GROUND_Y - k[2], w: k[1] - k[0], h: k[2] };
}
/* w = Breite für die Arenagrenzen, h = Höhe des Schwerthiebs; box = Trefferzone des Kriegers je Haltung [hinten, vorn, Höhe], am
   Sprite-Bogen gemessen (baal(…, { leib: true }) in tools/sprite-generator.js, ohne Flügel und Klinge); orb = Kugel über der Hand auf dem
   Thron, sigil = Siegel auf den Schulterstücken der wahren Gestalt (daraus kommen ihre Kugeln), fistW/fistH = Faust am Boden */
const BAAL = { throneY: GROUND_Y - 102, w: 92, h: 214, tellY: GROUND_Y - 338, orb: [-104, 262], sigil: [204, 286], fistW: 104, fistH: 78, heartHi: GROUND_Y - 248, heartLo: GROUND_Y - 96, kick: 0.05,
  awakeLava: 70,     // erwacht: Lavabreite an jedem Rand schon ab Phase 1 (px)
  box: { walk: [-48, 60, 264], comboWind: [-66, 50, 264], comboWind2: [-62, 60, 254], combo: [-46, 84, 246], combo2: [-46, 80, 250],
    stompWind: [-58, 50, 272], rowWind: [-52, 56, 266], recover: [-42, 78, 230], stagger: [-86, 40, 248] },
  heartMul: 0.25 };  // Herz des Kolosses, solange er nicht zusammengesackt ist (zurückgetretene Kugeln: voller Schaden)

// Haltung des Kriegers (auch Bildname; walk läuft in vier Bildern)
const baalPose = (b) => (b.act === 'comboWind' ? (b.combo % 2 ? 'comboWind2' : 'comboWind') : b.act === 'combo' ? (b.combo % 2 ? 'combo2' : 'combo')
  : BAAL.box[b.act] ? b.act : 'walk');
function baalBox(b) {
  const [r, f, h] = BAAL.box[baalPose(b)];
  return { x: b.facing > 0 ? b.x + r : b.x - f, y: GROUND_Y - h, w: f - r, h };
}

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
          Sfx.stomp(); bossStomp(g, b.x - 190, 72);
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
    bbox: (b) => ({ x: b.x - 160, y: b.y - 120, w: 320, h: 240 }),
    target: () => null,
    parts(b) {
      // Kopfbrust vorn, Hinterleib hinten; hängend kippt er höher
      const up = b.ground ? 0 : 14, box = { x: b.facing > 0 ? b.x - QUEEN.back : b.x - QUEEN.front, y: b.y - QUEEN.top - up, w: QUEEN.front + QUEEN.back, h: QUEEN.h + up };
      if (!b.ground) return [box];   // hängend nur per Doppelsprung erreichbar, herabgelassen schon im einfachen Sprung
      // am Boden gepanzert, nur festgesteckt (nach dem Sprung) verwundbar
      if (b.act === 'stuck') return [{ ...box, mul: 1.25 }];
      if (b.act === 'leap') return [];
      return [{ ...box, mul: 0.15, tough: 'fx.chitin' }];
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') { b.y = lerp(QUEEN.hangY - 260, QUEEN.hangY, easeOut(b.introK)); return; }
      // Phasenwechsel: der Faden reißt, sie stürzt herab
      if (b.mode === 'phase' && !b.thread && !b.ground) {
        b.vy += 1900 * dt; b.y += b.vy * dt;
        if (b.y >= QUEEN.groundY) {
          b.y = QUEEN.groundY; b.ground = true; b.vy = 0;
          addShake(g, 14); Sfx.stomp(); bossStomp(g, b.x, 88);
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
            b.tell = { x: b.x + b.facing * QUEEN.eye, y: b.y - 58, red: false };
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
            if (b.stabT <= 0 && dist < 100) { b.act = 'stab'; b.st = b.cd(0.45); b.tell = { x: b.x + b.facing * QUEEN.eye, y: b.y - 112, red: false }; Sfx.enemyWindup(false); break; }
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
            b.stabAt = b.anim;      // das Bild hält den Stich noch kurz (queenFrame in js/bossart.js)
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
          b.tell = { x: b.x + b.facing * QUEEN.eye, y: b.y - 78, red: true };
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
            addShake(g, 12); Sfx.stomp(); bossStomp(g, b.x, 72);
            if (b.awake) g.hazards.push({ kind: 'webzone', x: b.x, t: 0, life: 3.0 });   // erwacht: Netz an der Landestelle
            b.act = 'stuck'; b.at = 1.9;
          }
          break;
        }
        case 'stuck':
          if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(1.3); }
          break;
        case 'sprayWind':
          b.tell = { x: b.x + b.facing * QUEEN.eye, y: b.y - 78, red: false };
          if (b.at > 0) break;
          queenSpray(g, b);
          b.act = 'walk'; b.at = b.cd(1.6);
          break;
        case 'lay':
          if (b.at > 0) break;
          bossShot(g, { kind: 'egg', land: 'egg', x: clamp(b.x - b.facing * 100, Arena.l + 40, Arena.r - 40), y: b.y, r: 14, harm: false, grav: 1200, vx: -b.facing * 140, vy: -300, dmg: 0 });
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
        // verwundbar nur im Biss und festgesteckt (samt dem Zurückziehen danach) – nach einem Treffer oder Block zuckt der Kopf unversehrt zurück
        if (!h.alive || (h.s !== 'stuck' && h.s !== 'strike' && !(h.s === 'recoil' && h.open))) continue;
        const [back, front, up] = HYDRA.skull[h.main ? 'main' : 'side'], w = back + front;
        out.push({ key: h, x: h.x - (h.tx >= h.bx ? back : front), y: h.y - up, w, h: up + 24, hit: (g, kind, dmg) => hydraHit(g, b, h, dmg, kind) });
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
      // Ruhelage: Nebenköpfe weichen dem Hauptkopf aus, sonst verdeckt der mittlere ihn
      for (const h of hydraAll(b)) [h.ox, h.oy] = HYDRA.rest[h.main ? 'main' : h.bx];
      b.strikeT = 2.4; b.breathT = 5;
    },
    update(b, g, dt) {
      const p = g.player, p2 = b.phase > 0;
      // Phase 2: der mittlere Nebenkopf ruht im Rücken des Hauptkopfs, abseits seines Rachens (erwacht teilt er sich den Platz mit dem vierten)
      if (p2 && b.heads.length < 4 && Math.abs(p.x - 960) > 30) b.heads[1].ox = HYDRA.rest[960][0] * (p.x < 960 ? 1 : -1);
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
    fromDepth: true,
    hp: 860, phases: [0.5], wake: [0.6],
    blood: ['#5a4a3a', '#3a2a20', '#1a120c'],
    init(b) {
      b.x = Arena.r - 220; b.facing = -1; b.vx = 0; b.kb = 0;
      b.act = 'walk'; b.at = 0.8; b.turnT = 0; b.bounced = false; b.crashes = 0;
      b.shriekCd = 2.5; b.behindT = 0;
    },
    // bossPhase setzt act = 'idle' – Vharog kennt keinen Leerlauf, also gleich wieder losschleichen
    phase(b) { b.act = 'walk'; b.at = b.cd(0.8); b.turnT = 0; b.behindT = 0; b.bounced = false; },
    bbox: (b) => ({ x: b.x - 170, y: GROUND_Y - 280, w: 340, h: 290 }),
    target: () => null,
    parts(b) {
      const z = vharogBox(b), h = z.h;
      return [{
        x: z.x, y: z.y, w: z.w, h,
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
      if (b.mode === 'intro') approach(b, b, Arena.r - 220, dt);   // schleicht gebeugt aus dem Dunkel
      else b.vx = 0;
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
          const r = VHAROG.clawR;   // bis zur Spitze der Klaue im Bild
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
            const reach = VHAROG.swipeR;   // bis zum Staub des Aufschlags
            const box = { x: b.facing > 0 ? b.x : b.x - reach, y: GROUND_Y - 150, w: reach, h: 150 };
            if (aabb(box, p.hurtbox())) bossHurt(g, b, 28, b.x, { unblockable: true });
            if (p2) for (const d of [-1, 1]) g.hazards.push({ kind: 'wave', x: b.x + b.facing * 130 + d * 20, dir: d, t: 0, dmg: Math.round(14 * b.N.dmg) });
            fxBurst(g, b.x + b.facing * 130, GROUND_Y, { n: 24, jx: 20, colors: ['#4a4248', '#6a5e60', '#e8dcc8'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.3, 0.7], grav: 800 });
            addShake(g, 11); Sfx.stomp(); bossStomp(g, b.x + b.facing * 130, 56);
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
          const box = vharogBox(b);   // mit dem Knochenschild vorn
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
        // vorn hält der Schild den Barbaren auf Abstand, hinten der Leib (Ausdehnung je Haltung: VHAROG.box)
        const k = VHAROG.box[vharogPose(b)], front = (p.x - b.x) * b.facing >= 0;
        const min = (front ? k[1] : -k[0]) + p.w / 2 + 2;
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
  /* ---------------- Azhul, der Gruftkönig (Krähenfriedhof, v0.7.3; Seelenanker seit v0.8.4) ----------------
     Drei offene Sarkophage halten seine Seele im Leib. Der Leib selbst nimmt nie Schaden – nur die Seele.
     Ein Tritt, Erdspalter oder Reißwirbel schlägt einen Deckel zu (azhulShut); nach AZHUL.lid springt er wieder auf.
     Sind alle drei zugleich zu, reißt der Anker (b.seq: tear → down → rise): die Seele liegt wehrlos (AZHUL.downMul, cap),
     dann steigt er aus dem nächsten Sarg in einen neuen Leib. Sind zwei Deckel zu, springt er auf einen davon
     und reißt ihn auf (b.lidTgt). Erwacht drückt eine Geisterhand einen Deckel von innen auf (cf.push). */
  graveyard: {
    fromDepth: true,
    hp: 720, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#8affd8', '#4a8a7a', '#2a3a38'],
    init(b) {
      b.x = Arena.r - 220; b.facing = -1; b.vx = 0; b.y = 0;
      b.act = 'walk'; b.at = 1.0; b.n = 0; b.cN = 0;
      b.seq = null; b.bellT = AZHUL.bell; b.handT = AZHUL.hands[0];
      b.lidLeapT = AZHUL.lidLeapCd / 2; b.lidTgt = null; b.pushDone = false;
      // age = so lange schon zu, push = Rest der Warnung, bevor die Geisterhand ihn aufdrückt (erwacht)
      b.coffins = AZHUL.coffins.map((dx) => ({ x: (Arena.l + Arena.r) / 2 + dx, open: true, glow: false, shut: 0, age: 0, push: 0 }));
    },
    phase(b, g) {
      if (!b.seq) { b.act = 'walk'; b.at = b.cd(0.6); b.y = 0; b.lidTgt = null; }
      azhulBell(g, b);
    },
    bbox: (b) => ({ x: Math.min(b.x, ...b.coffins.map((c) => c.x)) - 170, y: GROUND_Y - 330, w: Math.max(b.x, ...b.coffins.map((c) => c.x)) - Math.min(b.x, ...b.coffins.map((c) => c.x)) + 340, h: 340 }),
    target: () => null,
    parts(b) {
      const out = [];
      const s = b.seq;
      // Särge: offene Deckel (und solche, die eine Geisterhand gerade aufdrückt) schlägt ein Tritt, Erdspalter oder
      // Reißwirbel zu. Sie stehen vor dem Leib: ein Tritt, der beides erreicht, gilt dem Deckel. Hiebe gehen vorbei (only).
      if (!s) {
        for (const cf of b.coffins) {
          if (!cf.open && !(cf.push > 0)) continue;
          out.push({ key: cf, only: 'kick', x: cf.x - AZHUL.coffinW / 2, y: GROUND_Y - AZHUL.coffinH, w: AZHUL.coffinW, h: AZHUL.coffinH,
            hit: (g) => (azhulShut(g, b, cf) ? 'hit' : null),
            smash: (g) => azhulShut(g, b, cf), smashMany: true,
            wall: () => cf.open || cf.push > 0,
            drill: (g) => azhulShut(g, b, cf) });
        }
      }
      // die Seele hat keinen Leib, der bluten könnte; die Zone folgt dem liegenden Sprite (gespiegelt rechts der Mitte)
      if (s && s.stage === 'down') {
        const soul = { key: 'soul', x: s.x - (s.x > (Arena.l + Arena.r) / 2 ? 40 : 36), y: GROUND_Y - AZHUL.soulH, w: AZHUL.soulW, h: AZHUL.soulH,
          mul: AZHUL.downMul, noBleed: true };
        soul.hit = (g, kind, dmg) => azhulSoulHit(g, b, soul, dmg, kind);
        out.push(soul);
      }
      // der geliehene Leib ist totes Fleisch: er nimmt nie Schaden, auch der neue nach dem Aufstieg nicht
      // (azhulFlesh; kein clang, damit der Reißwirbel weiter hindurchgeht) – verwundbar ist nur die ausgesperrte Seele
      if (!s || s.stage === 'rise') {
        const box = azhulBox(b);
        if (box) {
          const body = { key: 'body', ...box };
          body.hit = (g, kind) => azhulFlesh(g, b, body, kind);
          out.push(body);
        }
      }
      return out;
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') approach(b, b, Arena.r - 220, dt);
      else b.vx = 0;
    },
    update(b, g, dt) {
      const p = g.player, p2 = b.phase > 0;
      if (b.seq) { azhulSeq(g, b, dt); return; }
      // alle drei Deckel zugleich zu: der Anker reißt – auch mitten im Sprung, und bevor ein Deckel wieder aufspringt
      if (b.coffins.every((cf) => !cf.open)) { azhulTear(g, b); return; }
      azhulLids(g, b, dt);
      azhulHands(g, b, dt);
      b.lidLeapT -= dt;
      // Phase 2: die Totenglocke ruft Grabhunde nach
      if (p2 && (b.bellT -= dt) <= 0) azhulBell(g, b);
      b.at -= dt;
      const dx = p.x - b.x, dist = Math.abs(dx), tellY = GROUND_Y - AZHUL.top - 24;
      switch (b.act) {
        case 'walk': {
          // Deckelsprung: sind zwei Deckel zu, springt er auf den, der dem Barbaren ferner liegt, und reißt ihn auf
          const shut = b.coffins.filter((cf) => !cf.open);
          if (shut.length === 2 && b.lidLeapT <= 0) {
            b.lidTgt = Math.abs(shut[0].x - p.x) >= Math.abs(shut[1].x - p.x) ? shut[0] : shut[1];
            b.lidLeapT = AZHUL.lidLeapCd;
            b.vx = 0; b.leapX = b.lidTgt.x; b.facing = b.leapX >= b.x ? 1 : -1;
            b.act = 'leapWind'; b.at = b.cd(0.55); Sfx.enemyWindup(true);
            break;
          }
          b.facing = dx >= 0 ? 1 : -1;
          b.vx = dist > AZHUL.stop ? b.facing * AZHUL.speed * (p2 ? 1.2 : 1) : 0;
          b.walkT = (b.walkT || 0) + dt;
          if (b.at > 0) break;
          b.vx = 0; b.n++;
          if (dist < AZHUL.near) {
            // Nahkampf: Kombo, Kombo, Händereihe – in Phase 2 Fegehieb, Händereihe, Kombo
            if (p2 && b.n % 3 === 0) { b.act = 'scytheWind'; b.at = b.cd(0.75); Sfx.enemyWindup(true); }
            else if (b.n % 3 === (p2 ? 1 : 0)) { b.act = 'thrustWind'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
            else { b.act = 'comboWind'; b.cN = 0; b.at = b.cd(0.5); Sfx.enemyWindup(false); }
          } else if (b.n % 2) { b.act = 'thrustWind'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
          else { b.act = 'leapWind'; b.at = b.cd(0.55); b.leapX = clamp(p.x, Arena.l + 60, Arena.r - 60); Sfx.enemyWindup(true); }
          break;
        }
        case 'comboWind': {
          const red = b.cN === 2;
          b.tell = { x: b.x, y: tellY, red };
          if (b.at > 0) break;
          b.act = 'combo'; b.at = 0.16; b.hitDone = false;
          b.vx = b.facing * AZHUL.lunge;
          Sfx.sweep();
          break;
        }
        case 'combo': {
          b.vx *= 0.85;
          const r = AZHUL.comboR, box = { x: b.facing > 0 ? b.x : b.x - r, y: GROUND_Y - 180, w: r, h: 180 };
          if (!b.hitDone && aabb(box, p.hurtbox())) {
            b.hitDone = true;
            const red = b.cN === 2;
            bossHurt(g, b, red ? 24 : 16, b.x, { unblockable: red, stamina: red ? 0 : 30, push: 380,
              attacker: { dead: false, stagger: () => { b.act = 'recover'; b.at = 1.0; b.seqStun = true; } } });
          }
          if (b.at > 0) break;
          b.cN++;
          if (b.act !== 'combo') break;           // pariert: taumelt
          // der nächste Hieb dreht mit: hinter ihn rollen rettet nur vor einem
          if (b.cN < 3) { b.facing = p.x >= b.x ? 1 : -1; b.act = 'comboWind'; b.at = b.cd(b.cN === 2 ? 0.55 : 0.32); Sfx.enemyWindup(b.cN === 2); }
          else { b.act = 'recover'; b.at = b.cd(AZHUL.rest); }
          break;
        }
        case 'thrustWind':
          b.tell = { x: b.x, y: tellY, red: false };
          if (b.at > 0) break;
          // Grabesstoß: eine Reihe von drei Geisterhänden – unter dem Barbaren, dann links und rechts davon
          azhulHand(g, b, p.x);
          azhulHand(g, b, p.x - AZHUL.rowDx, AZHUL.rowGap);
          azhulHand(g, b, p.x + AZHUL.rowDx, AZHUL.rowGap);
          b.handT = Math.max(b.handT, AZHUL.handWarn);      // die Totenhände warten, bis die Reihe durch ist
          Sfx.burrow();
          b.act = 'recover'; b.at = b.cd(AZHUL.restCast);
          break;
        case 'leapWind':
          b.tell = { x: b.x, y: tellY, red: true };
          if (b.at > 0) break;
          b.act = 'leap'; b.at = AZHUL.leapT; b.leapFrom = b.x;
          Sfx.dodge();
          break;
        case 'leap': {
          const q = clamp(1 - b.at / AZHUL.leapT, 0, 1);
          b.x = lerp(b.leapFrom, b.leapX, q);
          b.y = -Math.sin(q * Math.PI) * 170;
          if (b.leapX !== b.leapFrom) b.facing = b.leapX > b.leapFrom ? 1 : -1;
          if (b.at > 0) break;
          b.y = 0;
          // Landung: wer im Ring steht, wird getroffen (rollen oder weglaufen)
          if (!p.dead && Math.abs(p.x - b.x) < AZHUL.landR + p.w / 2 && playerLow(p, 80)) bossHurt(g, b, 22, b.x, { unblockable: true });
          fxBurst(g, b.x, GROUND_Y, { n: 24, jx: AZHUL.landR * 0.6, colors: ['#3a3e44', '#5a5e64', '#8affd8'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.3, 0.7], size: [1.5, 3.5], grav: 800 });
          addShake(g, 9);
          Sfx.stomp(); bossStomp(g, b.x, 64);
          // Deckelsprung: er reißt den Deckel unter sich auf
          if (b.lidTgt) { if (!b.lidTgt.open) azhulOpen(g, b, b.lidTgt, true); b.lidTgt = null; }
          b.act = 'recover'; b.at = b.cd(AZHUL.rest);
          break;
        }
        case 'scytheWind':
          b.tell = { x: b.x, y: tellY, red: true };
          if (b.at > 0) break;
          b.act = 'scythe'; b.at = 0.22; b.hitDone = false;
          Sfx.sweep();
          break;
        case 'scythe': {
          // Sensenhieb auf Kniehöhe quer vor ihm – springen
          const r = AZHUL.scytheR, box = { x: b.facing > 0 ? b.x - 40 : b.x - r, y: GROUND_Y - 34, w: r + 40, h: 34 };
          if (!b.hitDone && aabb(box, p.hurtbox())) { b.hitDone = true; bossHurt(g, b, 20, b.x, { unblockable: true }); }
          if (b.at > 0) break;
          b.act = 'recover'; b.at = b.cd(AZHUL.rest);
          break;
        }
        case 'recover':
          b.vx = 0;
          if (b.at > 0) break;
          b.seqStun = false;
          b.act = 'walk'; b.at = b.cd(rand(AZHUL.pace[0], AZHUL.pace[1]));
          break;
        default: b.act = 'walk'; b.at = 0.5;
      }
      b.x = clamp(b.x + b.vx * dt, Arena.l + 50, Arena.r - 50);
    },
  },

  /* ---------------- Der Rattenkönig (Pestdorf, v0.7.3) ----------------
     Ein Knoten aus Ratten (b.kings: erst einer, in Phase 2 zwei kleinere mit geteilter Leiste).
     Der Mantel aus Ratten (k.coat von k.coatMax) bestimmt die Größe (k.k); im vollen Mantel ist der König
     unverwundbar. Jeder Rattenteppich ist ein Stück Mantel: er läuft zur Wand, kehrt um und lässt den König wieder
     wachsen – nur solange er fehlt, ist der König offen. Erdspalter, Erdriss, Wirbel und brennender Bannkreis
     zerquetschen den Teppich unterwegs; dann bleibt der Mantel offen, bis der König neue Ratten ruft. Jedes Fenster
     hat eine Schmerzgrenze (RATKING.pain): erst hetzt der Teppich heim, dann ruft er sofort. Schließt sich der Mantel,
     bleiben Pestratten als Nachzügler übrig (ratKingStray) – an ihnen lädt sich der Wirbel auf. In Phase 2
     greift immer nur ein König an, und nur er ist offen (b.turn); nach vier Zügen vereinen sie sich wieder. */
  blight: {
    fromDepth: true,
    hp: 680, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#5a4a3a', '#7a6a50', '#3a4a1a'],
    init(b) {
      b.facing = -1; b.split = false; b.joined = false; b.turn = null; b.turns = 0; b.strayAt = -1e9;
      b.kings = [{ x: Arena.r - 220, facing: -1, act: 'walk', at: 1.0, walk0: 1.0, vx: 0, n: 0, k: 1, walkT: 0, coat: 2, coatMax: 2, bareT: 0, lead: 0, took: 0, blows: 0, torn: false, callNow: false, acted: false }];
      b.x = b.kings[0].x;
    },
    phase(b, g) {
      if (b.phase === 1 && !b.split && b.kings.length === 1) ratKingSplit(g, b);
    },
    bbox: (b) => {
      const xs = b.kings.map((k) => k.x);
      return { x: Math.min(...xs) - 170, y: GROUND_Y - 260, w: Math.max(...xs) - Math.min(...xs) + 340, h: 270 };
    },
    target: () => null,
    parts(b) {
      return b.kings.map((k) => {
        const w = RATKING.w * k.k, h = ratKingH(k), lean = (RATKING.lean[k.act] || 0) * k.k * k.facing;
        return { x: k.x + lean - w / 2, y: GROUND_Y - h, w, h,
          hit: (g, kind, dmg, dir) => ratKingHit(g, b, k, kind, dmg, dir) };
      });
    },
    // Erdspalter: jede Form zerquetscht einen Rattenteppich im Radius
    smashAll(b, g, p, rad) { for (const h of ratCarpets(g)) if (ratCarpetIn(h, p.x, rad - 10)) ratCarpetCrush(g, b, h); },
    idle(b, g, dt) {
      if (b.mode === 'intro') approach(b, b.kings[0], Arena.r - 220, dt);
      b.x = b.kings[0].x;
    },
    update(b, g, dt) {
      b.tell = null;
      ratCarpetsCheck(g, b);
      // Phase 2: nur der König am Zug greift an und ist offen, der andere lauert im Mantel; nach den Zügen vereinen sie sich
      if (b.kings.length === 2) ratKingTurn(g, b);
      const two = b.kings.length === 2;
      for (const k of b.kings.slice()) ratKingThink(g, b, k, dt, !two || b.turn === k);
      b.x = b.kings[0].x; b.facing = b.kings[0].facing;
    },
  },

  /* ---------------- Draugmar, der Ertrunkene Kapitän (Wrackküste, v0.7.5) ----------------
     Der Ankerschwung fegt auf Kopf- und Sprunghöhe zum Arenarand: wer sich duckt oder durchrollt, lässt ihn ins Wrack
     krachen – der Anker verhakt sich, Draugmar zerrt wehrlos an der Kette (b.anchor). Phase 2: Sturm mit Flutwellen und
     Blitzen; ein Blitz unter der gespannten Kette fährt in den Kapitän. */
  shore: {
    fromDepth: true,
    hp: 700, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#5a7a7a', '#3a5a5a', '#c8d8c8'],
    init(b) {
      b.x = Arena.r - 240; b.facing = -1; b.vx = 0;
      b.act = 'walk'; b.at = 1.0; b.n = 0; b.cN = 0;
      b.anchor = null; b.floodT = DRAUG.flood; b.boltT = DRAUG.bolt; b.addT = 0;
    },
    phase(b, g) {
      b.act = 'walk'; b.at = b.cd(0.6); b.anchor = null;
      b.floodT = 2.5; b.boltT = 1.5;
      for (const s of [-1, 1]) bossSpawnAdd(g, 'wrecker', (Arena.l + Arena.r) / 2 + s * 360, { hpMul: 0.8 });
      b.addT = DRAUG.adds;
    },
    bbox: (b) => ({ x: Math.min(b.x, b.anchor ? b.anchor.x : b.x) - 240, y: GROUND_Y - 380, w: Math.abs((b.anchor ? b.anchor.x : b.x) - b.x) + 480, h: 390 }),
    target: () => null,
    parts(b) {
      const hooked = b.act === 'hooked', open = hooked || b.act === 'stagger';
      const h = DRAUG.hitH * (DRAUG.pose[b.act] || 1), zone = {
        key: 'body', x: b.x + (DRAUG.lean[b.act] || 0) * b.facing - DRAUG.w / 2, y: GROUND_Y - h, w: DRAUG.w, h,
        // aufgedunsen und salzverkrustet: zäh – nur an der Kette zerrend (oder pariert taumelnd) liegt er offen
        mul: hooked ? DRAUG.hookMul : open ? 1 : DRAUG.bodyMul, tough: open ? null : 'fx.drowned',
        // stehend hält der Anker in seiner Hand den Reißwirbel von vorn auf; ist der Anker geworfen oder zerrt er an
        // der Kette, bohrt er durch
        wall: (g) => !open && !b.anchor && (g.player.x - b.x) * b.facing > 0,
      };
      // die Krakenarme liegen breit am Boden: flache Zone, sonst wie der Leib (ein Hieb trifft nur eine von beiden)
      return [zone, { ...zone, x: b.x - DRAUG.legs[0] / 2, y: GROUND_Y - DRAUG.legs[1], w: DRAUG.legs[0], h: DRAUG.legs[1] }, {
        // Wrackteile an beiden Rändern: Holz und Eisen, Hiebe prallen ab
        x: Arena.l, y: GROUND_Y - DRAUG.wreckH, w: DRAUG.wreckW, h: DRAUG.wreckH, clang: 'fx.wreck',
      }, {
        x: Arena.r - DRAUG.wreckW, y: GROUND_Y - DRAUG.wreckH, w: DRAUG.wreckW, h: DRAUG.wreckH, clang: 'fx.wreck',
      }];
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') approach(b, b, Arena.r - 240, dt);
      else b.vx = 0;
    },
    update(b, g, dt) { draugmarThink(g, b, dt); },
  },

  /* ---------------- Ulgroth, der Aasberg (Feld der Gefallenen, neu v0.8.5) ----------------
     Ein Berg aus verwachsenen Gefallenen hinter dem Feld: kein Hieb erreicht ihn. Er greift in sich hinein und schleudert
     Krieger aufs Feld (js/bossart.js: aus der Tiefe herangezoomt). Wer von ihnen fällt, bleibt als Kadaver liegen und steht
     nach ULG.rise wieder auf. Links und rechts steht je ein Scheiterhaufen, nur einer brennt: ein Tritt lässt den Kadaver
     über den Boden schlittern – im brennenden Haufen verbrennt er, und das Seelenfeuer reißt ein Stück aus dem Berg.
     Dazu schlägt seine Faust aus der Tiefe aufs Feld. Phase 2: mehr Würfe, zwei Fäuste, der Sog zieht Kadaver zur Mitte. */
  field: {
    hp: 740, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#ffb35a', '#c84a1a', '#3a1a14'],
    deep: true,                    // steht hinter dem Feld: js/render.js zeichnet ihn in der Kulisse
    init(b) {
      b.x = (Arena.l + Arena.r) / 2; b.facing = -1;
      b.act = 'idle'; b.at = 1.4; b.n = 0;
      b.kickDmg = kickDmg(b, ULG.burn);
      b.lit = Math.random() < 0.5 ? 0 : 1;   // brennender Scheiterhaufen: 0 = links, 1 = rechts
      b.litT = 9; b.burnTick = 0;
      b.burned = 0;                  // verbrannte Kadaver (Glutlöcher im Berg)
      b.carcN = 0;                   // laufende Nummer der Kadaver (der älteste zerfällt zuerst)
      b.fists = 0; b.roar = 0; b.flow = 0;
      b.side = 1;                    // handelnder Arm: -1 = links, 1 = rechts
      b.handX = b.x + ULG_POSE.rest[0]; b.handY = GROUND_Y - ULG.base + ULG_POSE.rest[1];
    },
    phase(b, g) {
      b.act = 'idle'; b.at = b.cd(1.0); b.roar = 1.6;
      for (const s of g.arrows) if (s.boss && s.mode === 'slide') { s.mode = 'rest'; s.vx = 0; }
      Sfx.quake();
    },
    bbox: (b) => ({ x: b.x - 300, y: GROUND_Y - ULG.top, w: 600, h: ULG.top - ULG.base }),
    target: () => null,
    parts: () => [],               // keine Trefferzone: Schaden nur über die Scheiterhaufen
    idle(b, g, dt) {
      b.tell = null;
      b.roar = Math.max(0, b.roar - dt);
      b.litT += dt;
      ulgArm(b, dt, 'rest');
      if (b.mode === 'intro' && b.introK > 0.55 && !b.roared) { b.roared = true; b.roar = 1.6; Sfx.quake(); Sfx.wyrmRoar(); addShake(g, 12); }
    },
    // ein Tritt lässt den Kadaver schlittern (statt ihn zurückzuschleudern)
    kick(b, g, p, s) {
      if (s.kind !== 'carcass') return false;
      ulgKick(g, b, p, s);
      return true;
    },
    // ein Geworfener fällt: sein Kadaver bleibt liegen
    addDied(b, g, e) { if (!b.dead) ulgCarcass(g, b, e.x, e.type); },
    update(b, g, dt) { ulgrothThink(g, b, dt); },
  },

  /* ---------------- Hrimgar, der Frostjarl (Frostpass, v0.7.7) ----------------
     Ein Riese im Eispanzer: Hiebe, Tritte und Erdspalter kratzen nur – jeder Wirbel sprengt das Eis, dann ist er nackt,
     bis es nachwächst. Wut dafür geben perfekte Blocks gegen seine Keule und die Eiswichte aus dem Schnee.
     Blutung und Fluchbruch gehen durch den Panzer, sprengen ihn aber nicht. Phase 2: Schneesturm und Lawinenbrocken. */
  pass: {
    fromDepth: true,
    hp: 760, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#6a2a3a', '#9a3a4a', '#c8ecff'],
    init(b) {
      b.x = Arena.r - 260; b.facing = -1; b.vx = 0;
      b.act = 'walk'; b.at = 1.2; b.n = 0; b.cN = 0;
      b.armor = true; b.nakedT = 0; b.y = 0; b.wightT = HRIM.wights * 0.5; b.windDir = 1; b.windT = 0;
    },
    phase(b, g) {
      b.act = 'walk'; b.at = b.cd(0.6); b.y = 0;
      b.windT = 0; b.windDir = g.player.x < b.x ? -1 : 1;
    },
    bbox: (b) => ({ x: b.x - 270, y: GROUND_Y - 430 + Math.min(0, b.y || 0), w: 540, h: 440 }),
    target: () => null,
    parts(b) {
      // der Leib ragt gebückt nach vorn und bäumt sich beim Ausholen auf: eine Zone je Haltung, am Bogen nachgemessen
      const [r, f, h] = HRIM.box[b.act] || HRIM.box.walk;
      const part = { key: 'body', x: b.facing > 0 ? b.x + r : b.x - f, y: GROUND_Y - h + (b.y || 0), w: f - r, h };
      part.hit = (g, kind, dmg) => hrimgarHit(g, b, part, kind, dmg);
      // der Reißwirbel sprengt den Panzer und prallt dann ab (wie an einem Schild)
      part.wall = () => b.armor;
      part.drill = (g) => hrimgarShatter(g, b);
      return [part];
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') approach(b, b, Arena.r - 260, dt);
      else b.vx = 0;
    },
    update(b, g, dt) { hrimgarThink(g, b, dt); },
  },

  /* ---------------- Der Dünenschlund (Knochenwüste, v0.7.7) ----------------
     Ein riesiger Sandwurm: er spürt Erschütterungen und bricht dort hervor, wo der Barbar zuletzt am Boden lief.
     Wer stillsteht (oder in der Luft ist), gibt ihm nichts zu fühlen – dann taucht er suchend auf und lauscht mit
     offenem Schlund (×2). Jeder Erdspalter ködert ihn an den Aufprallpunkt (×1,5). Phase 2: Sandsturm, Bögen durch die Luft. */
  desert: {
    hp: 740, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#c8a04a', '#8a5a2a', '#e8c890'],
    init(b) {
      b.x = (Arena.l + Arena.r) / 2 + 200; b.facing = -1; b.vx = 0;
      b.act = 'under'; b.at = 1.2; b.n = 0; b.rise = 0;
      b.tx = b.x; b.stillT = 0; b.lure = null; b.ringT = 0; b.arc = null; b.windDir = 1;
    },
    phase(b, g) {
      b.act = 'dive'; b.at = 0.5; b.lure = null; b.arc = null;
      b.windDir = g.player.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
    },
    bbox: (b) => ({ x: b.x - 220, y: GROUND_Y - 360, w: 440, h: 370 }),
    target: () => null,
    parts(b) {
      if (b.rise < 0.6 || b.act === 'arc') return [];   // untergetaucht (oder im Bogen) hat er keine Zone
      const open = b.act === 'listen' || b.act === 'baited';
      const mawMul = b.act === 'listen' ? MAW.listenMul : b.act === 'baited' ? MAW.baitMul : 1;
      const out = [];
      if (open) out.push({ key: 'maw', x: b.x + b.facing * 80 - 52, y: GROUND_Y - 170, w: 104, h: 130, mul: mawMul });
      // der Panzer aus Sand und Zahnringen: Hiebe kratzen nur, der Reißwirbel prallt ab – außer er lauscht oder taumelt
      const soft = open || b.act === 'stagger';
      const H = (open ? MAW.bendH : MAW.h) * b.rise;       // lauschend beugt er sich herab
      out.push({ key: 'body', x: b.x - MAW.w / 2, y: GROUND_Y - H, w: MAW.w, h: H,
        mul: b.act === 'stagger' ? 1 : MAW.hideMul, tough: b.act === 'stagger' ? null : 'fx.mawHide', wall: () => !soft });
      return out;
    },
    // jeder Erdspalter ist eine laute Erschütterung: er bricht 1 s später am Aufprallpunkt hervor
    smashAll(b, g, p, rad) {
      if (b.act === 'arc' || b.act === 'listen' || b.act === 'baited') return;
      const S = p.smashCfg;
      let x = p.x;
      if (S.rift) x = p.x + (b.x >= p.x ? 1 : -1) * rad;   // Erdriss: am Ende seiner Welle (auf seiner Seite)
      x = clamp(x, Arena.l + 80, Arena.r - 80);
      b.lure = { x, t: MAW.lure };
      g.hazards.push({ kind: 'mawmound', x, t: 0, warn: MAW.lure, bait: true });
      fxText(g, x, GROUND_Y - 90, tr('fx.mawLured'), '#ffd34a', 14, 1.0);
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') {
        // Auftritt: er bricht einmal hervor, brüllt und taucht wieder ab
        const k = b.introK;
        b.rise = k < 0.7 ? easeOut(k / 0.7) : 1 - easeOut((k - 0.7) / 0.3) * 0.9;
        b.act = 'intro';
        if (Math.random() < dt * 30) sandPuff(g, b.x + rand(-60, 60), 2);
      } else { b.rise = Math.max(0, b.rise - dt * 2); b.vx = 0; }
    },
    update(b, g, dt) { maweThink(g, b, dt); },
  },

  /* ---------------- Ignareth, die Aschenschwinge (Drachenhort, v0.7.8; neu v0.8.3) ----------------
     Eine alte Drachin, die ihre Höhle am rechten Arenarand nicht verlässt: nur Kopf, Hals und eine Vorderpranke ragen
     heraus. Die Schuppen halten jeden Hieb ab. Stampft die Pranke, lösen sich Felsbrocken von der Decke – liegend tritt
     man sie ihr an den Kopf; nach IGNA.daze Treffern kracht der Kopf benommen zu Boden und liegt für Hiebe offen.
     Feueratem: eine Flammenwalze am Boden (springen, durchrollen, hinter einem Brocken Deckung) und Feuerbälle im Bogen.
     Phase 2: Feuer bringt liegende Brocken zum Glühen – glühend verbrennen sie beim Tritt, bis sie abkühlen. */
  lair: {
    hp: 780, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#8a1a0a', '#c0401a', '#ffd34a'],
    init(b) {
      b.x = IGNA.x; b.facing = -1;
      b.act = 'idle'; b.at = 1.4; b.n = 0;
      b.kickDmg = kickDmg(b, IGNA.kick);
      b.cracks = 0; b.dazeDmg = 0; b.closeT = 0;
      b.paw = 0;                     // 0 = Ruhe, 0…1 = erhoben, < 0 = aufgeschlagen
      b.rockN = 0;                   // laufende Nummer der Brocken (der älteste zerbröckelt zuerst)
      const r = ignaPoseFor(b, 'idle');
      b.hx = r.x; b.hy = r.y; b.open = 0;
    },
    phase(b) {
      b.act = 'idle'; b.at = b.cd(0.8); b.n = 0;
      b.cracks = 0; b.dazeDmg = 0; b.paw = 0;
    },
    bbox: (b) => ({ x: b.x - 460, y: GROUND_Y - 400, w: 620, h: 410 }),
    target: (b) => ({ x: b.hx - 30, y: b.hy - 6 }),
    parts(b) {
      const dazed = b.act === 'dazeIn' || b.act === 'daze';
      const head = { x: b.hx - IGNA.headL, y: b.hy - IGNA.headH / 2, w: IGNA.headW, h: IGNA.headH };
      const paw = { x: b.x - 170, y: GROUND_Y - 80 - Math.max(0, b.paw) * 160, w: 150, h: 80, clang: 'fx.wyrmScales' };
      if (!dazed) { head.clang = 'fx.wyrmScales'; return [head, paw]; }
      head.hit = (g, kind, dmg) => ignaHeadHit(g, b, head, dmg, kind);
      return [head, paw];
    },
    idle(b, g, dt) {
      b.tell = null;
      // ein Phasenwechsel (auch Entfesselt) beendet das Fenster – der Kopf hebt sich wieder
      if (b.act === 'dazeIn' || b.act === 'daze' || b.act === 'dazeOut') { b.act = 'idle'; b.at = 1; b.cracks = 0; }
      b.paw = b.paw > 0 ? Math.max(0, b.paw - dt * 3) : Math.min(0, b.paw + dt * 3);
      ignaMove(b, dt, b.mode === 'intro' ? 'intro' : 'idle');
      if (b.mode === 'intro' && b.introK > 0.65 && !b.roared) { b.roared = true; Sfx.wyrmRoar(); addShake(g, 10); }
    },
    kickHit(b, g, s) {
      if (!bossDamage(g, b, b.kickDmg, s.x, s.y, 'back') || b.mode !== 'fight') return;
      if (b.act === 'dazeIn' || b.act === 'daze' || b.act === 'dazeOut') return;
      b.cracks++;
      b.shake = 6;
      if (b.cracks < IGNA.daze) {
        fxText(g, b.hx, b.hy - 80, tr('fx.wyrmCrack', { n: fmtInt(b.cracks), max: fmtInt(IGNA.daze) }), '#ffb35a', 16, 1.0);
        Sfx.wyrmRoar();
        return;
      }
      // benommen: der Kopf kracht vor der Höhle zu Boden
      b.act = 'dazeIn'; b.at = IGNA.dazeIn; b.dazeDmg = 0; b.tell = null; b.paw = 0;
      g.hazards = g.hazards.filter((h) => h.kind !== 'firesweep');
      fxText(g, b.hx - 40, b.hy - 100, tr('fx.wyrmDazed'), '#ffd34a', 22, 1.6);
      g.hitstop = Math.max(g.hitstop, 0.12);
      Sfx.wyrmRoar();
    },
    dying(b, g, dt) { ignaMove(b, dt, 'dead'); },
    update(b, g, dt) { ignarethThink(g, b, dt); },
  },

  /* ---------------- Malakar, der Sternenfresser (Sternenturm, v0.7.8) ----------------
     Ein ausgezehrter Hexenmeister hinter einer Runenbarriere: unverwundbar, bis man seine Arkankugeln per Hieb
     zurückschlägt. Er spielt sie zurück, jedes Mal schneller, bis er verfehlt – die Kugel zerschlägt die Barriere,
     und er ist kurz verwundbar. Phase 2: zwei Trugbilder; nur der echte wirft einen Schatten. Sie schweben mit ihm,
     täuschen jeden Angriff mit an (Pose, „!“), aber nur der echte lässt ihn los; dazu tauschen sie immer wieder mit
     ihm die Plätze (Hütchenspiel). */
  spire: {
    hp: 700, home: 3, phases: [0.5], wake: [0.6],
    blood: ['#5a2a8a', '#a070ff', '#ffffff'],
    init(b) {
      b.x = Arena.r - 280; b.facing = -1; b.vx = 0; b.hover = 0;
      b.act = 'float'; b.at = 1.4; b.n = 0; b.barrier = true; b.openT = 0; b.rallyN = 0; b.fade = 1;
      b.images = [];
    },
    phase(b, g) {
      b.act = 'float'; b.at = b.cd(0.8); b.barrier = true; b.openT = 0; b.rallyN = 0;
      // Phase 2: zwei Trugbilder an den anderen Plätzen
      b.images = malakarSlots(g, b).slice(1).map((x) => ({ x, alive: true, respawnT: 0 }));
      b.shuffleT = rand(...MALA.shuffle);
    },
    bbox: (b) => ({ x: b.x - 140, y: GROUND_Y - MALA.h - 110, w: 280, h: MALA.h + 120 }),
    target: () => null,
    parts(b) {
      if (b.fade < 0.5) return [];                       // mitten im Teleport
      const out = [];
      for (const im of b.images) {
        if (!im.alive) continue;
        const part = { key: 'image', ...malakarBox(malakarPose(b, true), im.x, g.player.x < im.x ? -1 : 1) };
        part.hit = (g) => { malakarImageGone(g, b, im); Deeds.on('boss', 'decoy'); return 'hit'; };
        out.push(part);
      }
      const body = { key: 'body', ...malakarBox(malakarPose(b), b.x, b.facing) };
      if (b.barrier) { body.clang = 'fx.runeBarrier'; body.wall = () => true; }
      out.push(body);
      return out;
    },
    idle(b, g, dt) {
      if (b.mode === 'intro') { b.fade = clamp(b.introK * 1.4, 0, 1); b.act = 'float'; }
      b.hover += dt; b.vx = 0;
    },
    update(b, g, dt) { malakarThink(g, b, dt); },
  },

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
      if (b.form === 'throne') return { x: b.x, y: GROUND_Y - 250 };      // das Haupt
      if (b.form === 'colossus') return { x: 960, y: baalHeartY(b) };
      return null;
    },
    parts(b) {
      if (b.form === 'warrior') {
        const open = b.act === 'stagger';
        return [{ ...baalBox(b), mul: open ? 1.3 : 0.25 }];
      }
      if (b.form === 'colossus') {
        // das Herz glüht versiegelt hoch oben – erst wenn er nach dem Erdspalter auf die Faust zusammensackt, liegt es offen
        const hy = baalHeartY(b), sunk = b.slump > 0.5;
        const out = [{ key: 'heart', x: 924, y: hy - 30, w: 72, h: 72, mul: sunk ? 1.5 : BAAL.heartMul, tough: sunk ? null : 'fx.heartSealed' }];
        for (const f of b.fists) if (f.s === 'stuck') out.push({ key: f, x: f.x - BAAL.fistW / 2, y: GROUND_Y - BAAL.fistH, w: BAAL.fistW, h: BAAL.fistH, clang: 'fx.fist', smash: (g) => baalStun(g, b, f) });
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

/* ---------------- Azhul, der Gruftkönig ----------------
   Trefferzonen und Reichweiten sind am Sprite ausgemessen (assets/sprites/azhul.png, Bildpixel × 2 = Einheiten, x in
   Blickrichtung). Der Leichnam steht vornübergebeugt und lehnt sich je nach Haltung weit vor oder zurück, deshalb hat
   jedes Bild seine eigene Zone (recover = taumelnd nach einer Parade). Wer das Sprite ändert, misst neu.
   box = Leib-Zone je Haltung (b.act; stand = Gehen und alles Übrige): [hinten, vorn, Höhe, Unterkante]. Sie reicht vom
   Rücken unter dem Umhang bis vor den Schädel und bis zum Kronenreif; Kronenzacken, Umhangfetzen und ausgestreckte Arme
   zählen nicht. Unterkante > 0: angezogene Beine im Sprung.
   riseSink = so tief steckt er beim Aufstieg im Sarg (wie die Zeichnung), top = Oberkante der Krone (Anker für
   Ausrufezeichen und Fließtexte), soulW/soulH = liegende Seele,
   comboR = Reichweite der Klauenkombo (Klaue bei +138), scytheR = des Fegehiebs (Arme bis +164), near = ab diesem Abstand
   holt er zum Nahkampf aus, stop = so nah rückt er heran, landR = Radius der Sprunglandung (Ring am Boden),
   coffins = Abstand der drei Sarkophage zur Arenamitte, lid = so lange bleibt ein zugetretener Deckel zu (s, Phase 1/2),
   rattle = so lange rüttelt er vorher, lidLeapCd = Pause zwischen zwei Deckelsprüngen (s),
   pushAt/pushWarn = erwacht: ist ein Deckel so lange zu, drückt eine Geisterhand ihn nach der Warnung auf (einmal je Anlauf;
   ein zweiter Tritt schlägt ihn wieder zu), tearT = die Seele reißt los, downT/downMul = wehrlose Seele,
   cap = je Aussperren höchstens dieser Anteil seines Lebens an der Seele (danach entkommt sie sofort),
   lunge = Vorstoß je Kombohieb, rest/restCast = Pause nach einem Angriff bzw. nach dem Grabesstoß (s),
   pace = Gehzeit zwischen zwei Angriffen (s), riseT = so lange steigt er aus dem Sarg,
   handWarn/hold/handDmg = Geisterhand, hands = Takt der Totenhände (s, Phase 1/2), rowDx/rowGap = Abstand und
   Versatz der Händereihe beim Grabesstoß, bell = Totenglocke ruft nach (s),
   der Leib selbst nimmt nie Schaden (azhulFlesh) – verwundbar ist nur die ausgesperrte Seele */
const AZHUL = {
  box: {
    stand: [-46, 52, 228, 0], comboWind: [-50, 34, 228, 0], combo: [-46, 68, 214, 0], thrustWind: [-50, 60, 186, 0],
    leapWind: [-48, 50, 188, 0], leap: [-46, 48, 190, 36], scytheWind: [-50, 24, 220, 0], scythe: [-46, 74, 194, 0],
    recover: [-48, 34, 222, 0],
  },
  riseSink: 260, top: 256, soulW: 76, soulH: 32,
  speed: 110, comboR: 140, scytheR: 170, near: 160, stop: 100, lunge: 240, leapT: 0.7, landR: 80,
  rest: 0.6, restCast: 0.4, pace: [0.3, 0.6],
  coffins: [-330, 0, 330], coffinW: 82, coffinH: 96,
  lid: [7, 5.5], rattle: 1.5, lidLeapCd: 9, pushAt: 2.2, pushWarn: 1.8,
  tearT: 0.55, downT: 3, downMul: 1.75, cap: 0.25, riseT: 0.9,
  handWarn: 1.0, hold: 0.5, handDmg: 12, hands: [3.2, 2.4], rowDx: 110, rowGap: 0.25, bell: 15,
};

// Eine Geisterhand bricht bei x aus dem Boden (delay = so viel später beginnt ihr Warnkreis)
function azhulHand(g, b, x, delay = 0) {
  g.hazards.push({ kind: 'ghosthand', x: clamp(x, Arena.l + 30, Arena.r - 30), t: -delay, warn: AZHUL.handWarn, dmg: Math.round(AZHUL.handDmg * b.N.dmg), hold: AZHUL.hold });
}

// Totenhände: unabhängig von seinem Angriff greift im Takt AZHUL.hands eine Hand unter dem Barbaren hervor
// (Phase 2: dazu eine zweite in Laufrichtung) – auch, während die Seele wehrlos liegt
function azhulHands(g, b, dt) {
  if ((b.handT -= dt) > 0) return;
  const p = g.player, p2 = b.phase > 0;
  b.handT = AZHUL.hands[p2 ? 1 : 0];
  azhulHand(g, b, p.x);
  if (p2) azhulHand(g, b, p.x + (p.vx >= 0 ? 1 : -1) * AZHUL.rowDx, 0.3);
  Sfx.burrow();
}

// Hieb, Tritt, Wirbel oder Erdspalter auf den verankerten Leib: totes Fleisch spürt nichts. Kein Schaden, keine Wut –
// nur ein dumpfer Schlag und (nicht zu oft) der Hinweis auf die Särge. Eine Blutung erlischt.
function azhulFlesh(g, b, part, kind) {
  if (kind === 'bleed' || b.dead || b.mode !== 'fight') return null;
  const x = clamp(g.player.x, part.x, part.x + part.w), y = part.y + part.h * 0.45;
  fxBurst(g, x, y, { n: 6, colors: ['#5e6352', '#8e917c', '#2a3a38'], spread: Math.PI * 2, speed: [30, 110], life: [0.2, 0.4], size: [1, 2.2], grav: 500 });
  Sfx.block();
  g.hitstop = Math.max(g.hitstop, 0.03);
  if (b.clangT <= 0) {
    b.clangT = 1.2;
    fxText(g, b.x, GROUND_Y + (b.y || 0) - AZHUL.top - 14, tr('fx.anchored'), '#8affd8', 14, 1.0);   // über der Krone
  }
  return 'clang';
}

// Treffer auf die wehrlose Seele: zählt zum Deckel des Fensters (AZHUL.cap), danach entkommt sie
function azhulSoulHit(g, b, part, dmg, kind) {
  const before = b.hp;
  if (!bossDamage(g, b, dmg * AZHUL.downMul, part.x + part.w / 2, part.y + part.h / 2, kind)) return null;
  if (b.seq) b.seq.dmg = (b.seq.dmg || 0) + Math.max(0, before - b.hp);
  return 'hit';
}

// Leib-Zone passend zur Haltung; beim Aufstieg aus dem Sarg nur der Teil, der schon herausragt (null = noch nichts)
function azhulBox(b) {
  const s = b.seq;
  const [x0, x1, h0, lift] = AZHUL.box[b.seqStun ? 'recover' : b.act === 'recover' ? 'stand' : b.act] || AZHUL.box.stand;      // verschnaufend zeigt das Bild den Stand
  let h = h0;
  if (s && s.stage === 'rise') h -= clamp(s.t / AZHUL.riseT, 0, 1) * AZHUL.riseSink;
  if (h < 12) return null;
  return { x: b.facing > 0 ? b.x + x0 : b.x - x1, y: GROUND_Y + (b.y || 0) - lift - h, w: x1 - x0, h };
}

// Heilung des Bosses (Ratten): höchstens bis zur letzten Phasengrenze bzw. bis cap
function bossMend(g, b, frac, x, y, key, cap = b.phase > 0 ? b.phaseHp[b.phase - 1] : b.maxHp) {
  const n = Math.round(Math.min(cap - b.hp, b.maxHp * frac));
  if (n <= 0) return 0;
  b.hp += n;
  if (key) fxText(g, x, y, tr(key, { n: fmtInt(n) }), '#8affd8', 15, 1.2);
  return n;
}

// Deckel zutreten (Tritt, Erdspalter, Reißwirbel) – auch einen, den die Geisterhand gerade aufdrückt
function azhulShut(g, b, cf) {
  if (!cf.open && !(cf.push > 0)) return false;
  cf.open = false; cf.push = 0; cf.glow = false; cf.age = 0;
  cf.shut = AZHUL.lid[b.phase > 0 ? 1 : 0];
  fxBurst(g, cf.x, GROUND_Y - AZHUL.coffinH, { n: 16, jx: 26, colors: ['#3a3e44', '#6a6e74', '#8affd8'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 200], life: [0.3, 0.6], grav: 700 });
  fxText(g, cf.x, GROUND_Y - AZHUL.coffinH - 30, tr('fx.lidShut'), '#c8e8e0', 14, 0.9);
  addShake(g, 4);
  Sfx.kickHit();
  return true;
}

// Ein Deckel springt wieder auf (Zeit um, Geisterhand) oder wird aufgerissen (Deckelsprung: torn)
function azhulOpen(g, b, cf, torn) {
  cf.open = true; cf.push = 0; cf.glow = false; cf.shut = 0; cf.age = 0;
  fxBurst(g, cf.x, GROUND_Y - AZHUL.coffinH, { n: torn ? 14 : 8, jx: 26, colors: ['#3a3e44', '#6a6e74', '#8affd8'], angle: -Math.PI / 2, spread: 1.4, speed: [40, 160], life: [0.3, 0.5], grav: 700 });
  if (torn) fxText(g, cf.x, GROUND_Y - AZHUL.coffinH - 30, tr('fx.lidTorn'), '#ff8a6a', 14, 0.9);
  Sfx.burrow();
}

// Deckel-Zeitgeber: jeder zugetretene Deckel springt nach AZHUL.lid wieder auf. Erwacht drückt einmal je Anlauf eine
// Geisterhand den am längsten geschlossenen Deckel vorzeitig auf (cf.push = Warnung, der Sarg leuchtet).
function azhulLids(g, b, dt) {
  if (b.coffins.every((cf) => cf.open)) b.pushDone = false;
  for (const cf of b.coffins) {
    if (cf.open) continue;
    if (cf.push > 0) {
      if ((cf.push -= dt) <= 0) azhulOpen(g, b, cf, false);
      continue;
    }
    cf.age += dt;
    if ((cf.shut -= dt) <= 0) { azhulOpen(g, b, cf, false); continue; }
    if (b.awake && !b.pushDone && cf.age >= AZHUL.pushAt && cf.shut > AZHUL.pushWarn) {
      b.pushDone = true;
      cf.push = AZHUL.pushWarn; cf.glow = true;
      Sfx.emerge();
    }
  }
}

// Alle drei Deckel sind zu: der Leib bricht zusammen, die Seele reißt los und stürzt daneben zu Boden
function azhulTear(g, b) {
  const mid = (Arena.l + Arena.r) / 2;
  b.vx = 0; b.y = 0; b.tell = null; b.act = 'walk'; b.lidTgt = null; b.seqStun = false;
  for (const cf of b.coffins) { cf.glow = false; cf.push = 0; }
  const x0 = b.x + b.facing * 12, y0 = GROUND_Y - 154;       // aus der aufgerissenen Brust
  const to = clamp(b.x + (b.x > mid ? -100 : 100), Arena.l + 50, Arena.r - 50);
  b.seq = { stage: 'tear', t: AZHUL.tearT, x: x0, y: y0, x0, y0, to };
  fxText(g, b.x, GROUND_Y - AZHUL.top - 30, tr('fx.soulLocked'), '#ffd34a', 17, 1.3);
  fxBurst(g, x0, y0, { n: 18, colors: ['#8affd8', '#c8fff0', '#4ac0b0'], spread: Math.PI * 2, speed: [60, 220], life: [0.3, 0.7], size: [1, 2.6], grav: -20, add: true, ground: false });
  Stats.add('soulsLocked');
  addShake(g, 6);
  Sfx.shieldBreak();
  Sfx.howl();
}

function azhulSeq(g, b, dt) {
  const s = b.seq;
  b.tell = null;
  switch (s.stage) {
    case 'tear': {        // der Körper sackt zusammen, die Seele fährt im Bogen aus der Brust und schlägt auf
      s.t -= dt;
      const q = clamp(1 - s.t / AZHUL.tearT, 0, 1);
      s.x = lerp(s.x0, s.to, q); s.y = lerp(s.y0, GROUND_Y - 14, q) - Math.sin(q * Math.PI) * 90;
      if (Math.random() < dt * 30) fxBurst(g, s.x, s.y, { n: 1, colors: ['#8affd8', '#c8fff0', '#4ac0b0'], spread: Math.PI * 2, speed: [10, 40], life: [0.3, 0.6], size: [1, 2.4], grav: -20, add: true, ground: false });
      if (s.t > 0) return;
      s.stage = 'down'; s.t = AZHUL.downT; s.x = s.to;
      b.handT = Math.min(b.handT, 1);     // die Toten schützen sie: nach 1 s greift eine Hand nach dem Barbaren
      addShake(g, 4);
      Sfx.stomp();
      return;
    }
    case 'down': {        // wehrlose Seele – die Totenhände greifen weiter nach dem Barbaren
      s.t -= dt;
      azhulHands(g, b, dt);
      const full = (s.dmg || 0) >= b.maxHp * AZHUL.cap;      // Deckel des Fensters erreicht: sie entkommt sofort
      if (s.t > 0 && !full) return;
      if (full) fxText(g, s.x, GROUND_Y - 70, tr('fx.soulSlips'), '#8affd8', 16, 1.2);
      // sie flieht in den nächsten Sarg: alle Deckel springen auf, er steigt in einen neuen Leib
      const T = b.coffins.reduce((a, cf) => (Math.abs(cf.x - s.x) < Math.abs(a.x - s.x) ? cf : a));
      for (const cf of b.coffins) { cf.open = true; cf.glow = false; cf.push = 0; cf.shut = 0; cf.age = 0; }
      s.stage = 'rise'; s.t = AZHUL.riseT; s.x = T.x;
      b.x = T.x; b.facing = g.player.x >= b.x ? 1 : -1;
      Sfx.burrow();
      return;
    }
    case 'rise':          // steigt aus dem Sarg in einen neuen Körper
      b.x = s.x;
      s.t -= dt;
      if (s.t > 0) return;
      b.seq = null;
      b.pushDone = false;
      b.lidLeapT = Math.max(b.lidLeapT, AZHUL.lidLeapCd / 2);
      b.facing = g.player.x >= b.x ? 1 : -1;
      b.act = 'walk'; b.at = b.cd(0.6);
  }
}

// Totenglocke (Phase 2): zwei Grabhunde steigen aus dem Boden
function azhulBell(g, b) {
  b.bellT = AZHUL.bell;
  Sfx.toll();
  addShake(g, 3);
  for (let i = addsAlive(g); i < 2; i++) bossSpawnAdd(g, 'gravehound', i ? Arena.l + 60 : Arena.r - 60, { hpMul: 0.7 });
}

/* ---------------- Der Rattenkönig ----------------
   w/h = Maße des Rattenknotens bei voller Größe, speed = Tempo, rollV = Tempo des Wälzens.
   pose = Höhe des Knotens je Haltung als Faktor (am Sprite gemessen: aufgebäumt höher, geduckt und im Wälzen flacher),
   lean = so weit schiebt sich der Leib in einer Haltung nach vorn (× k.k);
   bite = der Biss bei voller Größe (× k.k): from = aus dieser Entfernung beißt er, reach = so weit reicht der Schnabel
   ab der Körpermitte, top = so hoch über dem Boden.
   Mantel: sizes[coatMax][coat] = Größe k.k je Mantelstand (die drei festen Sprite-Größen). Im vollen Mantel ist der
   König unverwundbar (ratKingCoat); mul = Schadensfaktor, sobald ein Stück fehlt (thin) oder gar kein Mantel mehr da
   ist (bare, nur die geteilten Könige). Im vollen Mantel schiebt er höchstens einen Angriff ein (k.lead), dann
   schickt er den Teppich.
   Teppich: carpet = der Pulk am Sprite gemessen, an beiden Enden rund 7 px knapper (front = so weit ragt die vorderste
   Ratte über h.x hinaus, tail = so weit reicht er dahinter, high = so hoch) – der ganze Pulk trifft, wer am Boden steht; carpetV / carpetBack = Tempo hin und zurück (erwacht: zurück × backAwake und ohne Pause an der Wand),
   turnT = so lange wimmelt er an der Wand, crushRage = Wut für einen zerquetschten Teppich, crushN = Ratten je Teppich
   (Statistik), flinch = so lange zuckt der König dann zusammen.
   Schmerzgrenze: pain = Anteil seines Lebens, den er in einem Fenster (k.took, seit dem letzten vollen Mantel) einsteckt,
   bis [0] der Teppich umkehrt und heimhetzt (frühestens nach dem zweiten Treffer; rushT = so lange hält er dafür inne,
   rushV = Tempo) bzw. [1] er sofort ruft.
   Ruf: bare = so lange bleibt er nach einem zerquetschten Teppich höchstens offen (Phase 1, Phase 2), callT = so lange
   bäumt er sich auf (dabei schon unverwundbar), burst = der Rattenschwall am Ende (Schaden, Reichweite über die
   Körperkante hinaus, Stoß) – trifft, wer dann noch am Boden neben ihm steht.
   Nachzügler (ratKingStray): stray.max = so viele Pestratten leben höchstens (ein König, zwei Könige), every = frühestens
   so lange nach der letzten bringt ein heimgekehrter Teppich die nächste (s; der Ruf füllt immer auf), hp = ihr Leben
   (Anteil), dist = so weit im Rücken des Barbaren erscheinen sie, gap = Abstand der zweiten dahinter, min = bleibt
   bis zur Wand weniger Platz, erscheinen sie auf der Seite des Königs.
   Stellung: rollPast = so weit wälzt er am Barbaren vorbei, rollEdge = Abstand des Wälzziels zur Wand, rollMin = kürzeste
   Strecke, homeEdge = näher an der Wand rückt er erst zur Mitte, homeTo = bis auf diesen Wandabstand.
   Phase 2: lurk = Abstand des lauernden Königs, joinTurns = nach so vielen Zügen (b.turns) vereinen sich beide wieder,
   fall = unter diesem Anteil seiner Hälfte bricht ein König zusammen, joinHeal = Heilung beim Vereinen */
const RATKING = {
  w: 156, h: 172, speed: 70, rollV: 420,
  pose: { carpetWind: 1.2, callWind: 1.2, rollWind: 0.85, roll: 0.95, biteWind: 1.05, bite: 0.95, recover: 0.93 }, lean: { bite: 20, rollWind: 8, biteWind: -4 }, bite: { from: 174, reach: 148, top: 117 },
  sizes: { 2: [0.75, 0.85, 1], 1: [0.75, 0.85] }, mul: { thin: 1, bare: 1.25 },
  carpet: { front: 12, tail: 98, high: 22 }, carpetV: 330, carpetBack: 220, backAwake: 2, turnT: 0.5, crushRage: 12, crushN: 11, flinch: 0.9,
  pain: [0.065, 0.17], rushT: 0.3, rushV: 700,
  bare: [3, 2.5], callT: 1.0, burst: { dmg: 10, reach: 90, push: 420 },
  stray: { max: [2, 1], every: 4, hp: 0.7, dist: 260, gap: 60, min: 150 },
  rollPast: 220, rollEdge: 120, rollMin: 160, homeEdge: 180, homeTo: 300,
  lurk: 260, joinTurns: 4, fall: 0.1, joinHeal: 0.1,
};

// Größe und Schadensfaktor folgen dem Mantel
function ratKingSize(k) { k.k = RATKING.sizes[k.coatMax][k.coat]; }
// Höhe des Knotens in seiner Haltung (Trefferzone, Wälzen, Ausrufezeichen)
const ratKingH = (k) => RATKING.h * k.k * (RATKING.pose[k.act] || 1);
const ratKingFull = (k) => k.coat >= k.coatMax;
// offen (verwundbar) ist er, solange ein Stück Mantel fehlt – außer im Ruf, da steigen die Ratten schon an ihm hoch
const ratKingOpen = (k) => k.coat < k.coatMax && k.act !== 'callWind';
const ratKingMul = (k) => (k.coat > 0 ? RATKING.mul.thin : RATKING.mul.bare);
// der Mantel ist wieder ganz: das Fenster ist zu, die Schmerzgrenze beginnt von vorn
function ratKingWhole(k) {
  k.coat = k.coatMax; ratKingSize(k);
  k.bareT = 0; k.lead = 0; k.took = 0; k.blows = 0; k.torn = false; k.callNow = false;
}
const ratCarpets = (g) => g.hazards.filter((h) => h.kind === 'ratcarpet' && !h.dead);
// liegt der Teppich (Kopf bei h.x, der Pulk rund 80 px dahinter) im Umkreis r um x?
const ratCarpetIn = (h, x, r) => Math.abs(h.x - h.dir * 40 - x) <= r + 40;

// Hieb, Tritt, Wirbel oder Erdspalter auf den vollen Mantel: die Ratten fangen alles ab. Kein Schaden, keine Wut –
// nur ein dumpfer Schlag, Fellfetzen und (nicht zu oft) der Hinweis auf den Teppich. Eine Blutung tickt nicht.
function ratKingCoat(g, b, k, kind) {
  if (kind === 'bleed' || b.dead || b.mode !== 'fight') return null;
  const w = RATKING.w * k.k, h = ratKingH(k);
  fxBurst(g, clamp(g.player.x, k.x - w / 2, k.x + w / 2), GROUND_Y - h * 0.5, { n: 7, colors: ['#5a4a3a', '#7a6a50', '#3a3028'], spread: Math.PI * 2, speed: [40, 130], life: [0.2, 0.4], size: [1, 2.2], grav: 500 });
  Sfx.block();
  g.hitstop = Math.max(g.hitstop, 0.03);
  if (b.clangT <= 0) {
    b.clangT = 1.4;
    fxText(g, k.x, GROUND_Y - h - 34, tr('fx.ratCoat'), '#9fb4d8', 13, 1.0);
  }
  return 'clang';
}

// Treffer am König: im Mantel und im Ruf wirkungslos, sonst Schaden × Mantel an der gemeinsamen Leiste (und seiner
// Hälfte). Der Schaden zählt zur Schmerzgrenze des Fensters (ratKingPain).
function ratKingHit(g, b, k, kind, dmg, dir) {
  if (!ratKingOpen(k) && !Dev.oneHit) return ratKingCoat(g, b, k, kind);
  const before = b.hp, y = GROUND_Y - RATKING.h * k.k / 2;
  if (!bossDamage(g, b, dmg * ratKingMul(k), k.x, y, kind)) return null;
  const lost = before - b.hp;
  if (b.kings.length > 1 && b.kings.includes(k) && lost > 0) {
    k.hp -= lost;
    if (k.hp <= k.hp0 * RATKING.fall && !b.dead) ratKingFalls(g, b, k);
  }
  // nur, wenn er noch steht und kämpft (nicht nach Teilung, Fall oder Tod)
  if (lost > 0 && b.kings.includes(k) && b.mode === 'fight' && !b.dead) {
    k.took += lost;
    if (kind !== 'bleed') k.blows++;
    ratKingPain(g, b, k);
  }
  return 'hit';
}

// Schmerzgrenze des Fensters: erst kehrt der Teppich um und hetzt heim, dann ruft der König sofort neue Ratten.
// Der Teppich kehrt frühestens nach dem zweiten Treffer um (k.blows) – sonst schlösse ein einzelner schwerer Hieb das Fenster.
function ratKingPain(g, b, k) {
  if (k.took >= b.maxHp * RATKING.pain[1]) { k.callNow = true; return; }
  if (k.took < b.maxHp * RATKING.pain[0] || k.blows < 2) return;
  const h = ratCarpets(g).find((o) => o.owner === k && !o.rush);
  if (!h) return;
  h.rush = true;
  if (!h.back) h.wait = RATKING.rushT;       // hält kurz inne, dann wendet er (und trifft auf dem Heimweg neu)
  fxText(g, h.x - h.dir * 40, GROUND_Y - 70, tr('fx.ratsHome'), '#c8e05a', 15, 1.1);
  Sfx.screech();
}

// Rattenteppich (g.hazards, kind 'ratcarpet'): läuft zur Wand, wimmelt dort kurz, kehrt zu seinem König zurück
// und wird wieder Mantel. Wer am Boden steht, wird je Laufrichtung einmal getroffen – springen. Es trifft der ganze
// Pulk: h.x ist die vorderste Ratte, h.len die Länge dahinter (wächst, während er aus dem König quillt). Beim Wenden
// drehen die Ratten auf der Stelle um: die letzte läuft nun voran.
function ratCarpetStep(g, h, dt) {
  const b = g.boss, p = g.player, C = RATKING.carpet, from = h.x;
  if (!b || b.dead || b.D !== BOSS_DEFS.blight) { h.dead = true; return; }
  // sein König ist gefallen oder im neuen Knoten aufgegangen: zum nächsten
  if (!b.kings.includes(h.owner)) h.owner = b.kings.reduce((a, o) => (Math.abs(o.x - h.x) < Math.abs(a.x - h.x) ? o : a));
  const k = h.owner;
  const ward = g.hazards.find((o) => o.kind === 'ward');
  h.held = !!ward && ratCarpetIn(h, ward.x, ward.w - 40);            // im Bannkreis steht er still
  if (h.held) return;
  // Seelensog (Vesh'kar) zieht ihn heran
  if (p.whirl && p.whirl.cfg.pull && Math.abs(h.x - p.x) < 280) { h.x += Math.sign(p.x - h.x) * 300 * dt; return; }
  if (h.wait > 0) {
    if ((h.wait -= dt) <= 0) { h.back = true; h.hit = false; }
  } else if (!h.back) {
    h.x += h.dir * RATKING.carpetV * dt;
    if (h.x <= Arena.l + 24 || h.x >= Arena.r - 24) {
      h.x = clamp(h.x, Arena.l + 24, Arena.r - 24);
      if (b.awake) { h.back = true; h.hit = false; } else h.wait = RATKING.turnT;   // erwacht: wendet ohne Pause
    }
    h.len = Math.min(C.tail, h.len + Math.abs(h.x - from));
  } else {
    // der König steht auf der anderen Seite: umdrehen, wo der Pulk liegt (steht er mitten im Pulk, geht der gleich in ihm auf)
    const d = Math.sign(k.x - h.x) || h.dir, over = d !== h.dir && Math.abs(k.x - h.x) <= h.len;
    if (d !== h.dir && !over) { h.x -= h.dir * Math.max(0, h.len - C.front); h.dir = d; }
    const back = RATKING.carpetBack * (b.awake ? RATKING.backAwake : 1), step = (h.rush ? Math.max(back, RATKING.rushV) : back) * dt;
    if (!over) { h.x += h.dir * step; h.len = Math.min(C.tail, h.len + step); }
    if (over || Math.abs(k.x - h.x) < RATKING.w * k.k * 0.35) {      // zurück im Knoten: der Mantel wächst nach
      h.dead = true;
      k.coat = Math.min(k.coatMax, k.coat + 1); ratKingSize(k);
      if (ratKingFull(k)) { ratKingWhole(k); ratKingStray(g, b, k, false); }     // der Mantel ist zu: eine passt nicht mehr hinein
      fxBurst(g, k.x, GROUND_Y - 20, { n: 12, jx: 30, colors: ['#5a4a3a', '#7a6a50', '#3a3028'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 200], life: [0.3, 0.5], grav: 600 });
      Sfx.squelch();
      return;
    }
  }
  const mid = h.x + h.dir * (C.front - h.len) / 2, half = (C.front + h.len) / 2;
  if (!h.hit && !p.dead && Math.abs(p.x - mid) < half + p.w / 2 && p.y > GROUND_Y - C.high) {
    if (damagePlayer(g, h.dmg, mid, { unblockable: true, src: h.src }) !== 'ignored') h.hit = true;
  }
}

// Wirbel, Seelensog, Erdriss und brennender Bannkreis (Glutkrater) zerquetschen einen Teppich; der Erdspalter über smashAll
function ratCarpetsCheck(g, b) {
  const p = g.player;
  const ward = g.hazards.find((o) => o.kind === 'ward');
  for (const h of ratCarpets(g)) {
    if (p.whirl && (p.whirl.cfg.pull ? Math.abs(h.x - p.x) < 40 : ratCarpetIn(h, p.x, p.whirlRadius - 30))) ratCarpetCrush(g, b, h);
    else if (ward && ward.burn && h.held) ratCarpetCrush(g, b, h);
    else if (g.hazards.some((o) => o.kind === 'rift' && Math.abs(h.x - o.x) <= o.front)) ratCarpetCrush(g, b, h);
  }
}

// der Teppich ist fort: sein König zuckt zusammen und bleibt offen, bis die Schmerzgrenze oder die Zeit (bare) ihn
// rufen lässt – einen weiteren Teppich schickt er in diesem Fenster nicht mehr (k.torn)
function ratCarpetCrush(g, b, h) {
  if (h.dead) return;
  h.dead = true;
  const x = h.x - h.dir * 40;
  fxBurst(g, x, GROUND_Y - 4, { n: 26, jx: 44, colors: ['#5a4a3a', '#8a2a1a', '#3a4a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [60, 220], life: [0.25, 0.6], grav: 700 });
  fxText(g, x, GROUND_Y - 70, tr('fx.carpetCrushed'), '#c8e05a', 15, 1.0);
  g.player.gainEnergy(RATKING.crushRage);
  Stats.add('ratsCrushed', RATKING.crushN);
  addShake(g, 4);
  Sfx.squelch();
  const k = h.owner;
  if (!b.kings.includes(k)) return;
  k.torn = true;
  if (k.act !== 'callWind') { k.act = 'recover'; k.at = RATKING.flinch; k.vx = 0; }
}

// Ruf: bäumt sich auf (schon unverwundbar), dann kriechen neue Ratten aus dem Boden – voller Mantel und ein Rattenschwall
function ratKingCall(g, b, k) {
  k.act = 'callWind'; k.at = b.cd(RATKING.callT); k.acted = true; k.callNow = false; k.vx = 0;
  fxText(g, k.x, GROUND_Y - ratKingH(k) - 40, tr('fx.kingCalls'), '#c8e05a', 15, 1.2);
  Sfx.screech();
}

// Nachzügler: schließt sich der Mantel, bleiben Pestratten übrig – etwas zum Zuschlagen, solange der König
// unverwundbar ist (und Wut für den Wirbel). Sie erscheinen im Rücken des Barbaren, vom König aus gesehen; ist dort
// zu wenig Platz bis zur Wand, auf der anderen Seite. Nach heimgekehrtem Teppich kommt eine (frühestens stray.every
// nach der letzten, b.strayAt), nach dem Ruf (call) füllt er auf – nie über RATKING.stray.max hinaus.
function ratKingStray(g, b, k, call) {
  const S = RATKING.stray, p = g.player, max = S.max[b.kings.length - 1], away = Math.sign(p.x - k.x) || 1;
  if (b.dead || b.mode !== 'fight' || p.dead || (!call && g.time - b.strayAt < S.every)) return;
  const n = call ? max : 1;
  for (let i = 0; i < n && addsAlive(g) < max; i++) {
    b.strayAt = g.time;
    const d = S.dist + i * S.gap;
    let x = clamp(p.x + away * d, Arena.l + 40, Arena.r - 40);
    if (Math.abs(x - p.x) < S.min) x = p.x - away * d;      // kein Platz im Rücken: auf der Seite des Königs
    bossSpawnAdd(g, 'plaguerat', x, { hpMul: S.hp });
  }
}

// geht eine Weile (walk0 = Startwert, daran misst sich der kurze Anlauf vor dem Biss)
function ratKingWalk(b, k, lo, hi) { k.act = 'walk'; k.at = b.cd(rand(lo, hi)); k.walk0 = k.at; }

// active = dieser König ist am Zug (allein immer; zu zweit nur einer, b.turn)
function ratKingThink(g, b, k, dt, active) {
  const p = g.player, dx = p.x - k.x, dist = Math.abs(dx), small = k.k < 1;
  const w = RATKING.w * k.k, h = RATKING.h * k.k, biteR = RATKING.bite.from * k.k;
  const tellY = () => GROUND_Y - ratKingH(k) - 26;      // Ausrufezeichen über dem Kopf der jeweiligen Haltung
  const wallD = Math.min(k.x - Arena.l, Arena.r - k.x);
  // Mantel fehlt und kein eigener Teppich ist unterwegs: die Zeit bis zum Ruf läuft
  if (k.coat >= k.coatMax) k.bareT = 0;
  else if (!ratCarpets(g).some((o) => o.owner === k) && (k.bareT += dt) >= RATKING.bare[b.phase > 0 ? 1 : 0]) k.callNow = true;
  // Schmerzgrenze erreicht oder Zeit um: er ruft sofort – nur Biss und Wälzen laufen noch zu Ende
  if (k.callNow && ['walk', 'recover', 'home', 'biteWind', 'carpetWind', 'rollWind'].includes(k.act)) ratKingCall(g, b, k);
  k.at -= dt;
  switch (k.act) {
    case 'walk': {
      const v = RATKING.speed * (small ? 1.3 : 1) * (b.phase > 0 ? 1.15 : 1);
      k.facing = dx >= 0 ? 1 : -1;
      k.walkT += dt;
      if (!active) {        // Phase 2, nicht am Zug: lauert auf Abstand und greift nicht an
        k.vx = dist < RATKING.lurk - 30 ? -k.facing * v : dist > RATKING.lurk + 60 ? k.facing * v : 0;
        if (k.at <= 0) { k.at = 0.3; k.walk0 = 0.3; }
        break;
      }
      k.vx = dist > w * 0.6 ? k.facing * v : 0;
      // weitergehen, bis die Zeit um ist – oder er nach kurzem Anlauf schon in Bissweite steht
      if (k.at > 0 && !(dist < biteR && k.walk0 - k.at >= b.cd(0.45))) break;
      k.vx = 0; k.n++;
      // immer nur ein Teppich unterwegs, und nach einem zerquetschten keiner mehr bis zum Ruf
      const far = dist >= biteR, canCarpet = k.coat > 0 && !k.torn && !ratCarpets(g).length;
      const full = ratKingFull(k);
      const carpet = () => { k.act = 'carpetWind'; k.at = b.cd(0.7); k.acted = true; Sfx.enemyWindup(true); };
      const roll = () => { k.act = 'rollWind'; k.at = b.cd(0.8); k.acted = true; if (full) k.lead++; Sfx.enemyWindup(true); };
      if (far && wallD < RATKING.homeEdge) { k.act = 'home'; k.at = 1.6; }
      else if (full && canCarpet && k.lead >= 1) carpet();     // im vollen Mantel höchstens ein Angriff, dann der Teppich
      else if (far && k.n % 3 === 2) roll();
      else if (canCarpet && (far || k.n % 2 === 1)) carpet();
      else if (!far) { k.act = 'biteWind'; k.at = b.cd(0.45); k.acted = true; if (full) k.lead++; Sfx.enemyWindup(false); }
      else if (k.n % 2) roll();
      else ratKingWalk(b, k, 0.5, 0.8);
      break;
    }
    case 'home': {          // von der Wand weg zur Mitte, bevor er wieder angreift
      k.facing = k.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
      k.vx = k.facing * RATKING.speed * 1.6 * (small ? 1.3 : 1);
      k.walkT += dt;
      if (k.at > 0 && wallD < RATKING.homeTo && dist >= biteR) break;
      k.vx = 0;
      ratKingWalk(b, k, 0.3, 0.5);
      break;
    }
    case 'biteWind':
      b.tell = { x: k.x, y: tellY(), red: false };
      if (k.at > 0) break;
      k.act = 'bite'; k.at = 0.18; k.hitDone = false;
      Sfx.sweep();
      break;
    case 'bite': {
      // der Schnabel stößt vor: Reichweite und Höhe am Sprite gemessen, sie schrumpfen mit dem König
      const r = RATKING.bite.reach * k.k, top = RATKING.bite.top * k.k, box = { x: k.facing > 0 ? k.x : k.x - r, y: GROUND_Y - top, w: r, h: top };
      if (!k.hitDone && aabb(box, p.hurtbox())) {
        k.hitDone = true;
        const res = bossHurt(g, b, small ? 12 : 16, k.x, { push: 320, attacker: { dead: false, stagger: () => { k.act = 'recover'; k.at = 1.0; } } });
        if (res === 'hit') blightPlayer(g, BLIGHT.t, 'blight');
      }
      if (k.at > 0) break;
      if (k.act === 'bite') { k.act = 'recover'; k.at = b.cd(0.8); }
      break;
    }
    case 'carpetWind':
      b.tell = { x: k.x, y: tellY(), red: true };
      if (k.at > 0) break;
      // Rattenteppich: ein Stück Mantel läuft am Boden davon – springen; der König schrumpft, bis es zurückkehrt
      g.hazards.push({ kind: 'ratcarpet', rats: true, x: k.x + k.facing * w * 0.5, dir: k.facing, t: 0, len: 0, owner: k, back: false, wait: 0, hit: false, held: false,
        dmg: Math.round((small ? 10 : 14) * b.N.dmg), src: 'blight' });
      k.coat--; ratKingSize(k);
      fxBurst(g, k.x + k.facing * w * 0.3, GROUND_Y - h * 0.4, { n: 14, jx: 20, jy: 30, colors: ['#5a4a3a', '#7a6a50', '#3a3028'], angle: k.facing > 0 ? -0.5 : Math.PI + 0.5, spread: 1.0, speed: [80, 240], life: [0.3, 0.6], grav: 700 });
      Sfx.squelch();
      k.act = 'recover'; k.at = b.cd(0.7);
      break;
    case 'rollWind':
      b.tell = { x: k.x, y: tellY(), red: true };
      if (k.at > 0) break;
      // Wälzen: am Barbaren vorbei und noch ein Stück weiter – nicht mehr bis an die Wand
      k.act = 'roll'; k.at = 1.8; k.hitDone = false; k.rollDir = k.facing;
      k.rollTo = clamp(p.x + k.rollDir * RATKING.rollPast, Arena.l + RATKING.rollEdge, Arena.r - RATKING.rollEdge);
      if ((k.rollTo - k.x) * k.rollDir < RATKING.rollMin) k.rollTo = k.x + k.rollDir * RATKING.rollMin;
      Sfx.charge();
      break;
    case 'roll': {        // durchrollen
      k.vx = k.rollDir * RATKING.rollV * (small ? 1.1 : 1);
      if (Math.random() < dt * 20) fxBurst(g, k.x - k.rollDir * w * 0.4, GROUND_Y, { n: 1, jx: 6, colors: ['#3a3020', '#5a4a3a'], angle: -Math.PI / 2, spread: 0.8, speed: [40, 120], life: [0.3, 0.5], grav: 600 });
      const top = ratKingH(k), box = { x: k.x - w / 2, y: GROUND_Y - top, w, h: top };
      if (!k.hitDone && aabb(box, p.hurtbox()) && bossHurt(g, b, small ? 16 : 22, k.x - k.rollDir * 40, { unblockable: true }) !== 'ignored') k.hitDone = true;
      const edge = (k.rollDir > 0 && k.x >= Arena.r - w / 2 - 10) || (k.rollDir < 0 && k.x <= Arena.l + w / 2 + 10);
      const there = (k.x - k.rollTo) * k.rollDir >= 0;
      if (k.at > 0 && !edge && !there) break;
      if (edge) { addShake(g, 7); Sfx.kickHit(); }
      k.vx = 0; k.act = 'recover'; k.at = b.cd(1.1);
      break;
    }
    case 'callWind': {
      b.tell = { x: k.x, y: tellY(), red: true };
      k.vx = 0;
      if (Math.random() < dt * 24) fxBurst(g, k.x + rand(-w, w) * 0.7, GROUND_Y, { n: 1, jx: 4, colors: ['#5a4a3a', '#7a6a50', '#3a3028'], angle: -Math.PI / 2, spread: 0.5, speed: [80, 200], life: [0.3, 0.5], grav: 500 });
      if (k.at > 0) break;
      ratKingWhole(k);
      for (const o of ratCarpets(g)) if (o.owner === k) o.dead = true;     // ein Teppich, der noch lebt, geht im Mantel auf
      // Rattenschwall: wer jetzt noch am Boden neben ihm steht, wird gebissen und weggestoßen
      const R = RATKING.burst, reach = RATKING.w * k.k / 2 + R.reach;
      fxBurst(g, k.x, GROUND_Y - 10, { n: 44, jx: reach, colors: ['#5a4a3a', '#7a6a50', '#3a3028'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 280], life: [0.3, 0.6], grav: 600 });
      if (!p.dead && Math.abs(p.x - k.x) < reach + p.w / 2 && playerLow(p)) bossHurt(g, b, R.dmg, k.x, { unblockable: true, push: R.push });
      ratKingStray(g, b, k, true);       // die Brut, die nicht mehr in den Mantel passt
      addShake(g, 5);
      Sfx.regen();
      k.act = 'recover'; k.at = b.cd(0.5);
      break;
    }
    case 'recover':
      k.vx = 0;
      if (k.at > 0) break;
      ratKingWalk(b, k, 1.0, 1.5);
      break;
    default: ratKingWalk(b, k, 0.5, 0.5);
  }
  const w1 = RATKING.w * k.k;
  k.x = clamp(k.x + k.vx * dt, Arena.l + w1 / 2, Arena.r - w1 / 2);
}

// Phase 2, ein Duell zur Zeit: der König am Zug schickt gleich seinen Teppich (lead = 1) und ist damit der einzige, der
// offen ist und angreift. Der Zug wechselt erst, wenn er wieder im vollen Mantel geht (Teppich zurück oder Ruf beendet);
// nach RATKING.joinTurns Zügen vereinen sich beide – also nie mitten in einem Fenster.
function ratKingTurnTo(b, k) {
  b.turn = k; k.acted = false; k.lead = 1;
  if (k.act === 'walk') ratKingWalk(b, k, 0.5, 0.8);
}
function ratKingTurn(g, b) {
  const a = b.turn;
  if (!b.kings.includes(a)) { ratKingTurnTo(b, b.kings[0]); return; }
  if (!a.acted || a.act !== 'walk' || !ratKingFull(a)) return;
  a.acted = false;
  if (++b.turns >= RATKING.joinTurns) { ratKingJoin(g, b); return; }
  ratKingTurnTo(b, b.kings.find((k) => k !== a));
}

// Phase 2: der Knoten reißt in zwei kleinere Könige auseinander, jeder mit einem Stück Mantel
function ratKingSplit(g, b) {
  const k0 = b.kings[0], half = b.hp / 2;
  const mk = (dx) => {
    const k = { ...k0, x: clamp(k0.x + dx, Arena.l + 80, Arena.r - 80), coatMax: 1, acted: false, hp: half, hp0: half, act: 'recover', at: 0.6, vx: 0 };
    ratKingWhole(k);
    return k;
  };
  b.kings = [mk(-120), mk(120)];
  // den ersten Zug hat der König, der dem Barbaren näher steht
  const px = g.player.x;
  ratKingTurnTo(b, Math.abs(b.kings[0].x - px) <= Math.abs(b.kings[1].x - px) ? b.kings[0] : b.kings[1]);
  b.split = true; b.turns = 0;
  fxBurst(g, k0.x, GROUND_Y - 60, { n: 40, jx: 50, jy: 40, colors: ['#5a4a3a', '#7a6a50', '#8a2a1a'], spread: Math.PI * 2, speed: [80, 280], life: [0.4, 0.8], grav: 600 });
  pushBanner(() => ({ title: tr('fx.kingSplits'), sub: tr('fx.kingSplitsSub') }), { dur: 2.2, boss: true });
}

// ein König bricht zusammen: der andere kämpft allein weiter (seine Größe folgt weiter dem Mantel)
function ratKingFalls(g, b, k) {
  b.kings = b.kings.filter((o) => o !== k);
  const rest = b.kings[0];
  b.hp = Math.max(1, Math.round(rest.hp));
  b.turn = null; rest.acted = false; rest.lead = 0; rest.callNow = false;
  // fällt die Leiste dabei unter die nächste Grenze (Entfesselt), beginnt die Phase jetzt – sonst höbe der nächste Treffer sie an
  const next = b.phaseHp[b.phase];
  if (next !== undefined && b.hp <= next && b.mode === 'fight' && !b.dead) bossPhase(g, b);
  fxBurst(g, k.x, GROUND_Y - 50, { n: 36, jx: 40, jy: 30, colors: ['#5a4a3a', '#7a6a50', '#8a2a1a'], spread: Math.PI * 2, speed: [80, 260], life: [0.4, 0.8], grav: 600 });
  fxText(g, k.x, GROUND_Y - 150, tr('fx.kingFalls'), '#ffd34a', 17, 1.3);
  addShake(g, 8);
  Sfx.enemyDie(true);
}

// die Züge sind um und beide leben: sie vereinen sich wieder, heilen und tragen den vollen Mantel
function ratKingJoin(g, b) {
  const [a, c] = b.kings;
  const k = { ...a, x: (a.x + c.x) / 2, coatMax: 2, acted: false, act: 'recover', at: 0.8, vx: 0 };
  delete k.hp; delete k.hp0;
  ratKingWhole(k);
  b.kings = [k]; b.turn = null;
  for (const h of ratCarpets(g)) h.dead = true;      // die Teppiche gehen im neuen Knoten auf
  b.joined = true;
  bossMend(g, b, RATKING.joinHeal, k.x, GROUND_Y - RATKING.h - 40, 'fx.kingsJoin');
  addShake(g, 6);
  Sfx.regen();
}

/* ---------------- Spinnenkönigin ---------------- */
function queenSpit(g, b, web) {
  const p = g.player;
  const x0 = b.x + b.facing * QUEEN.eye, y0 = b.y + 34;      // aus den Giftklauen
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
    const s = bossShot(g, { kind: 'web', land: 'web', x: b.x + b.facing * QUEEN.eye, y: b.y - 4, r: 12, dmg: Math.round(8 * b.N.dmg), slow: 2, life: 4 });
    lobShot(s, tx, GROUND_Y - 12, 0.8, 1300);
  }
  const s = bossShot(g, { kind: 'venom', land: 'puddle', x: b.x + b.facing * QUEEN.eye, y: b.y - 10, r: 11, dmg: Math.round(12 * b.N.dmg), poison: true, life: 4 });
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
  const idleX = h.bx + (h.ox || 0) + Math.sin(h.sway * 1.3) * 18, idleY = HYDRA.idleY + (h.oy || 0) - (h.main ? 40 : 0) + Math.sin(h.sway * 2.1) * 8;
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
        addShake(g, 6); Sfx.stomp(); bossStomp(g, h.tx, 40);
        h.open = !!h.parried || !(res === 'hit' || res === 'blocked');   // nur ein festgesteckter Kopf bleibt beim Zurückziehen offen
        if (h.parried) { h.parried = false; h.s = 'stuck'; h.t = 2.0; fxText(g, h.tx, GROUND_Y - 120, tr('fx.stunned'), '#ffd34a', 15, 1.0); }
        else if (!h.open) { h.s = 'recoil'; h.t = 0.5; }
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
      b.tell = { x: b.x + BAAL.orb[0], y: GROUND_Y - BAAL.orb[1] - 62, red: false };
      if (b.at > 0) break;
      baalOrb(g, b, b.x + BAAL.orb[0], GROUND_Y - BAAL.orb[1]);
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
      b.tell = { x: b.x, y: BAAL.tellY, red: false };
      if (b.at > 0) break;
      b.act = 'combo'; b.at = 0.14; b.tell = null;
      b.vx = b.facing * 160;
      Sfx.swing();
      strike(22, 140);
      if (b.parried) {
        b.parried = false;
        b.act = 'stagger'; b.at = 2.0;
        fxText(g, b.x, BAAL.tellY, tr('fx.parried'), '#ffffff', 18, 1.2);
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
      b.tell = { x: b.x, y: BAAL.tellY, red: true };
      if (b.at > 0) break;
      for (const d of [-1, 1]) g.hazards.push({ kind: 'wave', x: b.x + d * 60, dir: d, t: 0, dmg: Math.round(18 * b.N.dmg) });
      fxBurst(g, b.x, GROUND_Y, { n: 30, jx: 40, colors: ['#ff7a2a', '#ffb35a', '#3a2428'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.3, 0.7], grav: 800, add: true });
      addShake(g, 12); Sfx.stomp(); bossStomp(g, b.x, 72);
      b.act = 'recover'; b.at = b.cd(0.8); b.tell = null;
      break;
    case 'rowWind':
      b.tell = { x: b.x, y: BAAL.tellY, red: false };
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
      addShake(g, 14); Sfx.stomp(); bossStomp(g, f.x, 72);
      b.act = 'idle'; b.at = b.cd(2.4); b.tell = null;
      fxText(g, f.x, GROUND_Y - 110, tr('fx.fistHint', { key: Controls.actionLabel('down') }), '#ffd34a', 13, 1.6);
      break;
    }
    case 'orbWind':
      b.hand = 1;
      b.tell = { x: 960, y: GROUND_Y - 380, red: false };
      if (b.at > 0) break;
      baalOrb(g, b, 960 + (b.orbs % 2 ? -1 : 1) * BAAL.sigil[0], GROUND_Y - BAAL.sigil[1]);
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

/* ---------------- Draugmar, der Ertrunkene Kapitän (Wrackküste) ----------------
   w = Breite, h = Bezugshöhe (Ausrufezeichen), hitH = Höhe der Trefferzone, legs = [Breite, Höhe] der Krakenarme am Boden,
   pose/lean = Höhe (Faktor) und Neigung nach vorn je Haltung, am Bild gemessen; anchorY = Höhe des fliegenden Ankers,
   speed = Gehtempo, comboR = Reichweite der Tentakel, swingWarn = Ankündigung des Ankerschwungs (s),
   swing = Tempo des Ankers (px/s), band = Schwunghöhe über dem Boden [unten, oben] – unten knapp über der Duckhöhe, oben über
   dem Doppelsprung, hook = so lange zerrt er an der verhakten Kette (s), hookMul = Schaden dabei, wreckW/wreckH = Wrackteile
   an den Rändern, muzzle = Abstand der Kanonenmündung vom Arenarand (wreckBit in js/backdrops.js), cannon = Flugzeit des Kanonenschusses (s), blastR = Radius, spitR = Reichweite des Salzwasserspuckens,
   spitSlow = [Tempo, Dauer], flood = Abstand der Flutwellen in Phase 2 (s), bolt = Abstand der Sturmblitze (s),
   boltHit = Anteil seines Lebens, den ein Blitz in die Kette kostet, adds = Abstand der Wrackplünderer (s),
   bodyMul = Schaden, solange er weder verhakt ist noch taumelt, lashLow = Höhe des Fegehiebs am Boden (darüber springen),
   lashHigh = [unten, oben] des hohen Peitschenhiebs (unten knapp über der Duckhöhe) */
const DRAUG = { w: 150, h: 240, hitH: 268, legs: [232, 52],
  pose: { lashLow: 0.93, slam: 0.9, hooked: 0.93, recover: 0.93, stagger: 1.02 }, lean: { lashLow: 14, slam: 18, lashHigh: 10, anchorSwing: 10, recall: 10, hooked: -26, stagger: -18 },
  speed: 70, comboR: 210, lashLow: 40, lashHigh: [60, 200], swingWarn: 1.0, swing: 1150, band: [58, 300], anchorY: 100, hook: 3, hookMul: 1.5, bodyMul: 0.3,
  wreckW: 70, wreckH: 150, muzzle: 78, cannon: 1.2, blastR: 64, spitR: 170, spitSlow: [0.55, 1], flood: 10, bolt: 4.5, boltHit: 0.1, adds: 20 };
// Hand mit dem Anker (Einheiten); muss zu handF der Posen in tools/sprite-generator.js passen
const draugHand = (b) => (b.act === 'hooked' ? [b.x + b.facing * 54, GROUND_Y - 170]
  : b.act === 'anchorSwing' || b.act === 'recall' ? [b.x + b.facing * 100, GROUND_Y - 152]
  : b.act === 'anchorWind' ? [b.x - b.facing * 16, GROUND_Y - 300] : [b.x + b.facing * 70, GROUND_Y - 144]);

function draugmarThink(g, b, dt) {
  const p = g.player, p2 = b.phase > 0;
  const dx = p.x - b.x, dist = Math.abs(dx);
  b.at -= dt;
  b.vx = 0;
  if (p2) draugmarStorm(g, b, dt);
  const a = b.anchor;
  switch (b.act) {
    case 'walk':
      b.facing = dx >= 0 ? 1 : -1;
      b.vx = dist > 150 ? b.facing * DRAUG.speed * (p2 ? 1.2 : 1) : 0;
      b.walkT = (b.walkT || 0) + (b.vx ? dt : 0);
      if (b.at > 0) break;
      b.vx = 0; b.n++;
      if (b.n % 3 === 0) {          // der Ankerschwung: das Herzstück des Kampfs
        b.act = 'anchorWind'; b.at = Math.max(0.8, b.cd(DRAUG.swingWarn));
        Sfx.chain(); Sfx.enemyWindup(true);
        if (!b.duckTold) { b.duckTold = true; fxText(g, p.x, p.y - 130, tr('fx.duckAnchor'), '#ffe0a0', 15, 1.6); }
      } else if (dist < 210) {
        if (b.n % 4 === 1) { b.act = 'spitWind'; b.at = b.cd(0.45); Sfx.enemyWindup(false); }
        else {
          b.act = 'lashLowWind'; b.cN = 0; b.at = b.cd(0.5); Sfx.enemyWindup(false);
          if (!b.lashTold) { b.lashTold = true; fxText(g, clamp(p.x, g.cam.x + 220, g.cam.x + VIEW_W - 220), p.y - 150, tr('fx.lashHint'), '#ffe0a0', 15, 1.8); }
        }
      } else { b.act = 'cannonWind'; b.at = b.cd(0.55); Sfx.enemyWindup(false); }
      break;
    // Tentakel-Kombo: fegt am Boden (springen), peitscht hoch (ducken), schlägt rot von oben (rollen)
    case 'lashLowWind': case 'lashHighWind': case 'slamWind':
      b.tell = { x: b.x, y: GROUND_Y - DRAUG.h - 90, red: b.act === 'slamWind' };
      if (b.at > 0) break;
      b.act = b.act.slice(0, -4); b.at = 0.16; b.hitDone = false;
      b.lunge = b.facing * (b.act === 'slam' ? 140 : 80);
      Sfx.sweep();
      break;
    case 'lashLow': case 'lashHigh': case 'slam': {
      b.vx = b.lunge; b.lunge *= 0.85;
      const r = DRAUG.comboR, act = b.act;
      const [lo, hi] = act === 'lashLow' ? [0, DRAUG.lashLow] : act === 'lashHigh' ? DRAUG.lashHigh : [0, 200];
      const box = { x: b.facing > 0 ? b.x : b.x - r, y: GROUND_Y - hi, w: r, h: hi - lo };
      if (!b.hitDone && aabb(box, p.hurtbox())) {
        b.hitDone = true;
        const red = act === 'slam';
        bossHurt(g, b, red ? 24 : 15, b.x, { unblockable: red, stamina: red ? 0 : 30, push: 380,
          attacker: { dead: false, stagger: () => { b.act = 'stagger'; b.at = 1.0; } } });
      }
      if (b.at > 0 || b.act !== act) break;          // pariert: taumelt
      if (act === 'slam') { addShake(g, 6); dust(g, b.x + b.facing * 170, 8); Sfx.stomp(); bossStomp(g, b.x + b.facing * 170, 48); }
      b.cN++;
      if (b.cN === 1) { b.act = 'lashHighWind'; b.at = b.cd(0.32); Sfx.enemyWindup(false); }
      else if (b.cN === 2) { b.act = 'slamWind'; b.at = b.cd(0.55); Sfx.enemyWindup(true); }
      else { b.act = 'recover'; b.at = b.cd(0.9); }
      break;
    }
    case 'spitWind':
      b.tell = { x: b.x, y: GROUND_Y - DRAUG.h - 90, red: false };
      if (b.at > 0) break;
      {
        const r = DRAUG.spitR, box = { x: b.facing > 0 ? b.x : b.x - r, y: GROUND_Y - 190, w: r, h: 150 };
        fxBurst(g, b.x + b.facing * 62, GROUND_Y - 196, { n: 30, jx: 6, colors: ['#1a1024', '#3a2a4a', '#6a4a7a'], angle: b.facing > 0 ? 0.25 : Math.PI - 0.25, spread: 0.6, speed: [200, 420], life: [0.25, 0.5], size: [1.5, 3], grav: 500 });
        Sfx.splash();
        if (aabb(box, p.hurtbox()) && bossHurt(g, b, 12, b.x, {}) === 'hit') {
          p.mireT = Math.max(p.mireT || 0, DRAUG.spitSlow[1]); p.mireK = DRAUG.spitSlow[0];
          fxText(g, p.x, p.y - 128, tr('fx.brine'), '#c8a8e8', 14, 0.9);
        }
      }
      b.act = 'recover'; b.at = b.cd(0.7); b.tell = null;
      break;
    case 'cannonWind':
      b.tell = { x: b.x, y: GROUND_Y - DRAUG.h - 90, red: false };
      if (b.at > 0) break;
      draugmarCannon(g, b, p.x);
      if (p2) draugmarCannon(g, b, clamp(p.x + (p.vx >= 0 ? 1 : -1) * 140, Arena.l + 60, Arena.r - 60), 0.35);
      b.act = 'recover'; b.at = b.cd(0.8); b.tell = null;
      break;
    case 'anchorWind': {
      b.tell = { x: b.x, y: GROUND_Y - DRAUG.h - 90, red: true };
      const hd = draugHand(b);
      if (Math.random() < dt * 10) fxBurst(g, hd[0], hd[1], { n: 1, colors: ['#ffffff', '#e8f4ff'], spread: Math.PI * 2, speed: [10, 50], life: [0.2, 0.4], size: [1, 2], grav: 0, add: true, ground: false });
      if (b.at > 0) break;
      b.anchor = { x: hd[0], dir: b.facing, pass: 1, hit: false, recall: false };
      b.act = 'anchorSwing'; b.tell = null;
      addShake(g, 4);
      Sfx.sweep();
      break;
    }
    case 'anchorSwing': {
      a.x += a.dir * DRAUG.swing * dt;
      const box = { x: a.x - 26, y: GROUND_Y - DRAUG.band[1], w: 52, h: DRAUG.band[1] - DRAUG.band[0] };
      if (!a.hit && !p.dead && aabb(box, p.hurtbox())) {
        const res = bossHurt(g, b, 26, a.x - a.dir * 80, { stamina: 70, push: 620 });
        if (res !== 'ignored') { a.hit = true; a.recall = true; }
      }
      if (Math.random() < 0.6) fxBurst(g, a.x, GROUND_Y - DRAUG.anchorY, { n: 1, colors: ['#c8d0d8', '#8a949e'], spread: Math.PI * 2, speed: [20, 60], life: [0.15, 0.3], size: [1, 2], grav: 0, ground: false });
      const edge = a.dir > 0 ? Arena.r - DRAUG.wreckW / 2 : Arena.l + DRAUG.wreckW / 2;
      if ((a.dir > 0 && a.x < edge) || (a.dir < 0 && a.x > edge)) break;
      a.x = edge;
      if (a.recall) { b.act = 'recall'; break; }
      // erwacht: der Schwung kommt in Gegenrichtung zurück, verhakt wird erst der zweite
      if (b.awake && a.pass === 1) { a.pass = 2; a.dir = -a.dir; a.hit = false; Sfx.chain(); Sfx.sweep(); break; }
      b.act = 'hooked'; b.at = DRAUG.hook; b.facing = a.x >= b.x ? 1 : -1;
      fxBurst(g, a.x, GROUND_Y - 120, { n: 30, jx: 20, jy: 40, colors: ['#5a4026', '#3a2a18', '#8a929a', '#ffffff'], angle: -Math.PI / 2, spread: 2.4, speed: [80, 300], life: [0.3, 0.7], size: [1.5, 3.5], grav: 700 });
      fxText(g, a.x - a.dir * 80, GROUND_Y - 210, tr('fx.anchorHooked'), '#ffd34a', 16, 1.2);
      addShake(g, 10);
      Sfx.propCrash();
      break;
    }
    case 'hooked':
      b.tell = null;
      // Phase 2: ein Blitz unter der gespannten Kette fährt in den Kapitän
      for (const h of g.hazards) {
        if (h.kind !== 'bolt' || !h.struck || h.chained) continue;
        h.chained = true;
        if ((h.x - b.x) * (h.x - a.x) > 0) continue;
        fxText(g, (b.x + a.x) / 2, GROUND_Y - 230, tr('fx.chainBolt'), '#c8e0ff', 16, 1.2);
        Deeds.on('boss', 'rod');
        bossDamage(g, b, b.maxHp * DRAUG.boltHit, b.x, GROUND_Y - 160, 'bolt');
        if (b.dead || b.mode !== 'fight') return;
      }
      if (b.at > 0) break;
      b.act = 'recall';
      break;
    case 'recall': {      // der Anker fliegt zurück in die Hand
      const hand = draugHand(b), d = hand[0] - a.x;
      a.x += Math.sign(d) * Math.min(Math.abs(d), 1400 * dt);
      if (Math.abs(d) < 24) { b.anchor = null; b.act = 'recover'; b.at = b.cd(0.8); Sfx.clang(); }
      break;
    }
    case 'stagger':
      if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(0.5); }
      break;
    case 'recover':
      if (b.at > 0) break;
      b.act = 'walk'; b.at = b.cd(rand(0.5, 0.9));
      break;
    default: b.act = 'walk'; b.at = 0.5;
  }
  b.x = clamp(b.x + b.vx * dt, Arena.l + DRAUG.wreckW + 20, Arena.r - DRAUG.wreckW - 20);
}

/* ---------------- Hrimgar, der Frostjarl (Frostpass) ----------------
   box = Trefferzone je Haltung [Rücken, Stirn, Höhe] ab dem Fußpunkt (Leib mit Haupt, ohne Keule), w/h = Leibmaß für Effekte, speed = Gehtempo, clubR = Reichweite der Keule, armorMul = Schaden am Eispanzer, nakedMul = ohne Panzer,
   naked = [Phase 1, Phase 2] so lange nackt (s), nakedAwake = dasselbe erwacht, parryRage = Wut für einen perfekten Block
   gegen die Keule, wights = Abstand der Eiswichte (s), wightRage = Wut, wenn einer fällt, breathR = Reichweite des Frostatems,
   spears = Eisspeere nacheinander, rocks = Lawinenbrocken je Keulenschlag in Phase 2, wind = Schneesturm (px/s), windFlip = Richtungswechsel (s),
   leapMin = ab diesem Abstand springt er (Lawinensprung), leapT/leapH = Flugzeit und -höhe, landR = Radius der Landung */
const HRIM = {
  box: { walk: [-84, 138, 250], clubWind: [-88, 124, 268], club: [-74, 150, 236], breathWind: [-88, 130, 276], breath: [-78, 146, 254], spearWind: [-88, 126, 266],
    leapWind: [-84, 128, 220], leap: [-82, 130, 286], recover: [-82, 124, 246], stagger: [-94, 104, 276] },
  w: 220, h: 250, speed: 64, clubR: 230, leapMin: 330, leapT: 0.8, leapH: 140, landR: 130, armorMul: 0.25, nakedMul: 1.25, naked: [6, 5], nakedAwake: [4, 3.5],
  parryRage: 30, wights: 15, wightRage: 22, breathR: 280, spears: 3, rocks: 2, wind: WIND.jarl, windFlip: 7 };

// Treffer auf den Frostjarl: am Panzer kratzen Hiebe nur – jeder Wirbel sprengt ihn; Blutung und Fluchbruch gehen durch
function hrimgarHit(g, b, part, kind, dmg) {
  const cx = part.x + part.w / 2, cy = part.y + part.h * 0.45;
  if (!b.armor) return bossDamage(g, b, dmg * HRIM.nakedMul, cx, cy, kind) ? 'hit' : null;
  if (kind === 'whirl') { hrimgarShatter(g, b); return bossDamage(g, b, dmg, cx, cy, kind) ? 'hit' : null; }
  if (kind === 'bleed' || kind === 'hex') return bossDamage(g, b, dmg, cx, cy, kind) ? 'hit' : null;
  const hit = bossDamage(g, b, dmg * HRIM.armorMul, cx, cy, kind);
  if (hit) {
    bossTough(g, b, cx, cy, 'fx.iceArmor');
    fxBurst(g, cx - b.facing * 20, cy, { n: 6, jx: 20, jy: 30, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], spread: Math.PI * 2, speed: [60, 200], life: [0.2, 0.4], size: [1, 2], grav: 500 });
  }
  return hit ? 'hit' : null;
}
// der Eispanzer zerspringt: nackt, bis er nachwächst
function hrimgarShatter(g, b) {
  if (!b.armor || b.mode !== 'fight') return;
  b.armor = false;
  const T = b.awake ? HRIM.nakedAwake : HRIM.naked;
  b.nakedT = T[b.phase > 0 ? 1 : 0];

  fxBurst(g, b.x, GROUND_Y - HRIM.h * 0.55, { n: 60, jx: HRIM.w * 0.5, jy: HRIM.h * 0.4, colors: ['#ffffff', '#c8ecff', '#7ac0f0', '#4a8ac0'], spread: Math.PI * 2, speed: [100, 380], life: [0.4, 0.9], size: [1.5, 4], grav: 600 });
  fxText(g, b.x, GROUND_Y - HRIM.h - 30, tr('fx.iceShattered'), '#e8f6ff', 20, 1.4);
  g.hitstop = Math.max(g.hitstop, 0.1);
  addShake(g, 10); b.shake = 6;
  Sfx.iceBreak(); Sfx.shieldBreak();
}

// Warnzeichen über der Krone, neben der erhobenen Keule
const hrimgarTell = (b, red) => ({ x: b.x + b.facing * 104, y: GROUND_Y - HRIM.box[b.act][2] - 54, red });
function hrimgarThink(g, b, dt) {
  const p = g.player, p2 = b.phase > 0;
  const dx = p.x - b.x, dist = Math.abs(dx);
  b.at -= dt;
  b.vx = 0;
  // nackt: das Eis wächst knirschend nach
  if (!b.armor) {
    b.nakedT -= dt;
    if (b.nakedT < 1 && Math.random() < dt * 20) fxBurst(g, b.x + rand(-50, 50), GROUND_Y - rand(40, 240), { n: 1, colors: ['#ffffff', '#c8ecff'], spread: Math.PI * 2, speed: [10, 40], life: [0.3, 0.5], size: [1, 2], grav: 0, add: true, ground: false });
    if (b.nakedT <= 0) { b.armor = true; fxText(g, b.x, GROUND_Y - HRIM.h - 20, tr('fx.iceRegrows'), '#a8d8ff', 15, 1.0); Sfx.freeze(); }
  }
  // Eiswichte steigen aus dem Schnee: schwach, aber ihr Tod gibt viel Wut
  if ((b.wightT -= dt) <= 0) {
    b.wightT = HRIM.wights;
    if (addsAlive(g) < 3) for (const s of [-1, 1]) {
      const e = bossSpawnAdd(g, 'icewight', clamp(p.x + s * rand(180, 260), Arena.l + 60, Arena.r - 60), {});
      e.wightRage = HRIM.wightRage;
    }
  }
  // Phase 2: Schneesturm – Wind wechselt die Richtung, enge Sicht
  if (p2) {
    if ((b.windT -= dt) <= 0) { b.windT = HRIM.windFlip; b.windDir = -b.windDir; Sfx.windHowl(); }
    blowWind(g, b.windDir * HRIM.wind, 0.2);
    stormSight(g, 'snow', b.windDir);
  }
  switch (b.act) {
    case 'walk':
      b.facing = dx >= 0 ? 1 : -1;
      b.vx = dist > 170 ? b.facing * HRIM.speed * (p2 ? 1.15 : 1) : 0;
      b.walkT = (b.walkT || 0) + (b.vx ? dt : 0);
      if (b.at > 0) break;
      b.vx = 0; b.n++;
      if (dist < 250 && b.n % 3 !== 0) { b.act = 'clubWind'; b.cN = 0; b.at = b.cd(0.55); Sfx.enemyWindup(false); }
      else if (dist < 300 && b.n % 2) { b.act = 'breathWind'; b.at = b.cd(0.8); Sfx.enemyWindup(true);
        g.hazards.push({ kind: 'frostbreath', x: b.x + b.facing * 110, dir: b.facing, t: 0, warn: b.cd(0.8), dur: 1.0, tick: 0, dmg: Math.round(10 * b.N.dmg) }); }
      else if (dist > HRIM.leapMin && b.n % 2 === 0) {
        b.act = 'leapWind'; b.at = b.cd(0.6); b.leapX = clamp(p.x, Arena.l + 100, Arena.r - 100); Sfx.enemyWindup(true);
        if (!b.leapTold) { b.leapTold = true; fxText(g, p.x, p.y - 130, tr('fx.leapHint'), '#e8f6ff', 15, 1.6); }
      } else { b.act = 'spearWind'; b.at = b.cd(0.6); Sfx.enemyWindup(false); }
      break;
    case 'leapWind':
      b.tell = hrimgarTell(b, true);
      if (b.at > 0) break;
      b.act = 'leap'; b.at = HRIM.leapT; b.leapFrom = b.x; b.tell = null;
      addShake(g, 4);
      Sfx.stomp();
      break;
    case 'leap': {
      // Lawinensprung auf allen vieren zum Barbaren
      const q = clamp(1 - b.at / HRIM.leapT, 0, 1);
      b.x = lerp(b.leapFrom, b.leapX, q);
      b.y = -Math.sin(q * Math.PI) * HRIM.leapH;
      b.facing = b.leapX >= b.leapFrom ? 1 : -1;
      if (b.at > 0) break;
      b.y = 0;
      // Landung: eine Schneewelle – wer im Ring am Boden steht, wird getroffen (springen oder rollen)
      if (!p.dead && Math.abs(p.x - b.x) < HRIM.landR + p.w / 2 && playerLow(p, 80)) bossHurt(g, b, 22, b.x, { unblockable: true, push: 520 });
      fxBurst(g, b.x, GROUND_Y, { n: 40, jx: HRIM.landR, colors: ['#ffffff', '#e8f6ff', '#a8d8ff', '#7ac0f0'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 320], life: [0.3, 0.8], size: [1.5, 4], grav: 700 });
      addShake(g, 12);
      Sfx.stomp(); Sfx.iceBreak(); bossStomp(g, b.x, 88);
      b.act = 'recover'; b.at = b.cd(1.0);
      break;
    }
    case 'clubWind':
      b.tell = hrimgarTell(b, b.cN === 2);
      if (b.at > 0) break;
      b.act = 'club'; b.at = 0.18; b.hitDone = false;
      b.lunge = b.facing * 140;
      Sfx.sweep();
      break;
    case 'club': {
      b.vx = b.lunge; b.lunge *= 0.85;
      const r = HRIM.clubR, box = { x: b.facing > 0 ? b.x : b.x - r, y: GROUND_Y - 220, w: r, h: 220 };
      if (!b.hitDone && aabb(box, p.hurtbox())) {
        b.hitDone = true;
        const red = b.cN === 2;
        // perfekter Block gegen die Keule: er taumelt, und der Barbar gewinnt viel Wut
        bossHurt(g, b, red ? 26 : 16, b.x, { unblockable: red, push: 380,
          attacker: { dead: false, stagger: () => {
            b.act = 'stagger'; b.at = 0.9;
            p.gainEnergy(HRIM.parryRage);
            fxText(g, p.x, p.y - 150, tr('fx.parryRage', { n: fmtInt(HRIM.parryRage) }), '#ffd34a', 14, 1.0);
          } } });
      }
      if (b.at > 0 || b.act !== 'club') break;
      addShake(g, 6);
      dust(g, b.x + b.facing * 210, 8);
      // Phase 2: jeder Keulenschlag löst Lawinenbrocken
      if (p2) for (let i = 0; i < HRIM.rocks; i++) g.hazards.push({ kind: 'rubble', snow: true, x: clamp(p.x + rand(-160, 160), Arena.l + 50, Arena.r - 50), t: -i * 0.3, dmg: Math.round(13 * b.N.dmg) });
      b.cN++;
      if (b.cN < 3) { b.act = 'clubWind'; b.at = b.cd(b.cN === 2 ? 0.6 : 0.32); Sfx.enemyWindup(b.cN === 2); }
      else { b.act = 'recover'; b.at = b.cd(1.0); }
      break;
    }
    case 'breathWind':
      b.tell = hrimgarTell(b, true);
      if (b.at > 0) break;
      b.act = 'breath'; b.at = 1.0; b.tell = null;
      Sfx.frostBreath();
      break;
    case 'breath':
      if (b.at > 0) break;
      b.act = 'recover'; b.at = b.cd(0.8);
      break;
    case 'spearWind':
      b.tell = hrimgarTell(b, false);
      if (b.at > 0) break;
      // drei Eisspeere nacheinander: auf den Barbaren, dann dorthin, wohin er läuft
      for (let i = 0; i < HRIM.spears; i++) {
        const x = clamp(p.x + (p.vx >= 0 ? 1 : -1) * i * 90 * (p2 ? 1.3 : 1), Arena.l + 40, Arena.r - 40);
        g.hazards.push({ kind: 'icespear', x, t: -i * 0.4, warn: 0.85, dmg: Math.round(14 * b.N.dmg) });
      }
      addShake(g, 4);
      Sfx.stomp();
      b.act = 'recover'; b.at = b.cd(0.9); b.tell = null;
      break;
    case 'stagger':
      if (b.at <= 0) { b.act = 'walk'; b.at = b.cd(0.5); }
      break;
    case 'recover':
      if (b.at > 0) break;
      b.act = 'walk'; b.at = b.cd(rand(0.5, 0.9));
      break;
    default: b.act = 'walk'; b.at = 0.5;
  }
  b.x = clamp(b.x + b.vx * dt, Arena.l + 100, Arena.r - 100);
}

/* ---------------- Ignareth, die Aschenschwinge (Drachenhort) ----------------
   x = Höhlenmaul am rechten Rand, wall = so weit davor endet der Weg des Barbaren, headW/headH = Trefferzone des Kopfes
   (headL = so weit reicht sie links vor die Kopfmitte, bis zur Schnauzenspitze),
   kick = Schaden eines getretenen Brockens (Anteil Leben), daze = so viele Treffer betäuben sie, dazeIn/dazeT/dazeOut =
   Niederkrachen, Fenster, Aufrichten (s), cap = höchstens so viel Leben je Fenster, close/closeT = wer so nah an der Wand
   so lange steht, wird gebissen, sweepWarn = Ankündigung der Flammenwalze, sweepSpeed/sweepW/sweepH = Tempo, Breite, Höhe,
   sweepGap = erwacht: zweite Walze so viel später, lobWind/lobT/lobR = Feuerbälle: Ausholen, Flugzeit, Explosionsradius,
   lobs/lobs2 = Anzahl je Phase, floor = Nachglut am Einschlag (s), stompWind/stompWind2 = Pranke heben (s) je Phase,
   rocks/rocks2 = Brocken je Stampfen, rockR = Radius, maxRocks = so viele liegen höchstens, hotT = so lange glüht ein
   Brocken (Phase 2), hotDmg = Brand beim Tritt auf einen glühenden Brocken, pat1/pat2 = Angriffsfolge je Phase */
const IGNA = { x: 1330, wall: 180, headW: 200, headL: 115, headH: 100, kick: 0.045, daze: 3, dazeIn: 0.45, dazeT: 3.2, dazeOut: 0.8, cap: 0.12,
  close: 190, closeT: 0.7, biteWind: 0.55,
  sweepWarn: 1.0, sweepSpeed: 560, sweepW: 70, sweepH: 62, sweepGap: 0.6,
  lobWind: 0.8, lobT: 1.1, lobR: 50, lobs: 2, lobs2: 3, floor: 1.5,
  stompWind: 0.9, stompWind2: 0.75, rocks: 2, rocks2: 3, rockR: 22, maxRocks: 3, hotT: 4, hotDmg: 10,
  pat1: ['sweep', 'stomp', 'lob', 'stomp', 'sweep', 'lob'], pat2: ['stomp', 'sweep', 'lob', 'stomp', 'lob', 'sweep'] };
// Kopfhaltung je Handlung: Versatz der Kopfmitte zu (b.x, Boden)
const IGNA_POSE = { idle: [-130, -180], cave: [170, -215], sweepWind: [-165, -100], sweep: [-185, -98], lobWind: [-70, -275],
  lob: [-150, -215], biteWind: [-70, -195], bite: [-290, -95], biteRec: [-200, -135], stompWind: [-64, -282], stompRec: [-130, -170],
  daze: [-205, -56], dead: [-200, -52] };
const IGNA_OPEN = { sweepWind: 0.6, sweep: 1, lobWind: 0.45, lob: 0.9, biteWind: 0.55, bite: 1, stompWind: 0.7, daze: 0.2, dead: 0.3 };

function ignaPoseFor(b, act) {
  const k = IGNA_POSE[act] || IGNA_POSE.idle;
  return { x: b.x + k[0], y: GROUND_Y + k[1] };
}
// Kopf gleitet zur Haltung der Handlung (Biss und Niederkrachen schnell)
function ignaMove(b, dt, act) {
  if (act === 'dazeIn') act = 'daze';
  else if (act === 'dazeOut') act = 'idle';
  let tg;
  if (act === 'intro') {
    const k = easeOut(clamp(b.introK / 0.8, 0, 1)), a = ignaPoseFor(b, 'cave'), c = ignaPoseFor(b, 'idle');
    tg = { x: lerp(a.x, c.x, k), y: lerp(a.y, c.y, k) };
  } else tg = ignaPoseFor(b, act);
  if (act === 'idle') tg.y += Math.sin(b.anim * 1.6) * 6;
  const rate = act === 'bite' ? 22 : b.act === 'dazeIn' ? 16 : act === 'sweep' || act === 'lob' ? 10 : act === 'dead' ? 2 : 6;
  const q = Math.min(1, dt * rate);
  b.hx += (tg.x - b.hx) * q; b.hy += (tg.y - b.hy) * q;
  b.open += ((IGNA_OPEN[act] || 0) - b.open) * Math.min(1, dt * 12);
}

// liegende Brocken (älteste zuerst)
const ignaRocks = (g) => g.arrows.filter((s) => s.boss && s.mode === 'rest' && !s.dead).sort((a, c) => a.no - c.no);

// ein Brocken bleibt liegen – fällt ein vierter, zerbröckelt der älteste
function ignaRock(g, b, x) {
  const rocks = ignaRocks(g);
  while (rocks.length >= IGNA.maxRocks) {
    const old = rocks.shift();
    shotBreak(g, old);
    dust(g, old.x, 6);
  }
  return bossShot(g, { kind: 'boulder', mode: 'rest', x, y: GROUND_Y - IGNA.rockR, r: IGNA.rockR, kickable: true, harm: false,
    life: 999, dmg: 0, no: ++b.rockN, hot: 0, spin: rand(-0.4, 0.4) });
}

// Phase 2: Feuer bringt einen liegenden Brocken zum Glühen
function ignaHeat(g, s) {
  if (s.dead || s.mode !== 'rest') return;
  const fresh = !(s.hot > 0);
  s.hot = IGNA.hotT;
  fxBurst(g, s.x, s.y, { n: 14, jx: s.r * 0.6, jy: s.r * 0.6, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 1.6, speed: [40, 160], life: [0.3, 0.6], size: [1, 2.6], grav: -60, add: true, ground: false });
  if (fresh) fxText(g, s.x, s.y - 40, tr('fx.boulderGlow'), '#ff9a3a', 13, 0.9);
}

// Flammenwalze: rollt von der Wand über den Boden nach links
function ignaSweep(g, b, delay) {
  g.hazards.push({ kind: 'firesweep', x: b.x - IGNA.wall + 14, dir: -1, t: 0, delay, dmg: Math.round(16 * b.N.dmg), heat: b.phase > 0, hit: false });
}

// Feuerball im Bogen auf tx
function ignaLob(g, b, tx) {
  const s = bossShot(g, { kind: 'fireball', land: 'fireball', x: b.hx - 70, y: b.hy + 10, r: 13, dmg: Math.round(14 * b.N.dmg),
    burn: true, heat: b.phase > 0, life: 4 });
  lobShot(s, tx, GROUND_Y - s.r, IGNA.lobT, 1300);
  b.open = 1;
  Sfx.shoot('fire');
}
function ignaLobTarget(g, b, i) {
  const p = g.player, lo = Arena.l + 50, hi = b.x - IGNA.wall - 20;
  // Phase 2: der zweite Ball sucht einen kalten Brocken
  if (b.phase > 0 && i === 1) {
    const cold = ignaRocks(g).filter((s) => !(s.hot > 0));
    if (cold.length) return cold[Math.floor(Math.random() * cold.length)].x;
  }
  if (i === 0) return clamp(p.x, lo, hi);
  return clamp(p.x + (Math.random() < 0.5 ? -1 : 1) * rand(90, 160), lo, hi);
}

// Pranke stampft: Bodenwelle, dann stürzen Brocken mit Schattenwarnung herab
function ignaStomp(g, b) {
  const p = g.player, lo = Arena.l + 60, hi = b.x - IGNA.wall - 50;
  g.hazards.push({ kind: 'wave', x: b.x - 160, dir: -1, t: 0, dmg: Math.round(14 * b.N.dmg), src: 'lair' });
  const n = b.phase > 0 ? IGNA.rocks2 : IGNA.rocks;
  const taken = ignaRocks(g).map((s) => s.x);
  for (let i = 0; i < n; i++) {
    let x = clamp(p.x + rand(-30, 30), lo, hi);
    for (let k = 0; k < 10 && (i > 0 || taken.some((v) => Math.abs(v - x) < 50)); k++) {
      x = rand(lo, hi);
      if (!taken.some((v) => Math.abs(v - x) < 80)) break;
    }
    taken.push(x);
    g.hazards.push({ kind: 'boulderfall', x, t: -0.25 - i * 0.35, dmg: Math.round(16 * b.N.dmg) });
  }
  const px = b.x - 95;
  fxBurst(g, px, GROUND_Y - 6, { n: 30, jx: 40, colors: ['#3a3040', '#5a4a3a', '#8a7a60', '#ffd34a'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 280], life: [0.4, 0.9], size: [1.5, 3.5], grav: 800 });
  for (let i = 0; i < 14; i++) fxBurst(g, rand(lo, hi), 30, { n: 1, colors: ['#4a4248', '#6a5e60', '#2a2428'], angle: Math.PI / 2, spread: 0.3, speed: [80, 200], life: [0.6, 1.0], size: [1, 2.5], grav: 600, ground: false });
  addShake(g, 12); b.shake = 6;
  Sfx.stomp(); Sfx.quake(); bossStomp(g, px, 72);
}

// Treffer auf den benommenen Kopf: voller Schaden bis zum Deckel des Fensters
function ignaHeadHit(g, b, part, dmg, kind) {
  const before = b.hp;
  if (!bossDamage(g, b, dmg, part.x + part.w * 0.45, part.y + part.h * 0.4, kind)) return null;
  b.dazeDmg += Math.max(0, before - b.hp);
  if (kind !== 'bleed') g.hitstop = Math.max(g.hitstop, 0.05);
  return 'hit';
}

function ignarethThink(g, b, dt) {
  const p = g.player, p2 = b.phase > 0;
  const wall = b.x - IGNA.wall;
  // niemand kommt in die Höhle
  if (p.x > wall) { p.x = wall; if (p.kbVx > 0) p.kbVx = -p.kbVx * 0.4; }
  b.at -= dt;
  b.closeT = p.x > wall - IGNA.close && !p.dead ? b.closeT + dt : 0;
  if (b.paw < 0) b.paw = Math.min(0, b.paw + dt * 1.5);
  const cd = (s) => b.cd(s) * (p2 ? 0.85 : 1);
  switch (b.act) {
    case 'idle': {
      b.tell = null;
      if (b.paw > 0) b.paw = Math.max(0, b.paw - dt * 3);
      if (b.at > 0) break;
      // wer an der Höhle klebt, wird gebissen
      if (b.closeT > IGNA.closeT) { b.act = 'biteWind'; b.at = cd(IGNA.biteWind); Sfx.enemyWindup(true); break; }
      const pat = p2 ? IGNA.pat2 : IGNA.pat1;
      const next = pat[b.n++ % pat.length];
      if (next === 'sweep') { b.act = 'sweepWind'; b.at = cd(IGNA.sweepWarn); Sfx.wyrmInhale(); }
      else if (next === 'lob') { b.act = 'lobWind'; b.at = cd(IGNA.lobWind); b.lobs = p2 ? IGNA.lobs2 : IGNA.lobs; b.lobI = 0; Sfx.wyrmInhale(); }
      else { b.act = 'stompWind'; b.at = cd(p2 ? IGNA.stompWind2 : IGNA.stompWind); b.windT = b.at; Sfx.enemyWindup(true); }
      break;
    }
    case 'sweepWind':         // der Kopf senkt sich, der Rachen glüht
      b.tell = { x: b.hx - 40, y: b.hy - 90, red: true };
      if (Math.random() < dt * 30) fxBurst(g, b.hx - 80, b.hy + 10, { n: 1, colors: ['#ffe080', '#ff9a3a'], angle: Math.PI, spread: 0.8, speed: [20, 80], life: [0.2, 0.4], size: [1, 2], grav: -40, add: true, ground: false });
      if (b.at > 0) break;
      b.tell = null;
      ignaSweep(g, b, 0);
      if (b.awake) ignaSweep(g, b, IGNA.sweepGap);   // erwacht: eine zweite Walze kurz danach
      b.act = 'sweep'; b.at = 0.8 + (b.awake ? IGNA.sweepGap : 0);
      Sfx.wyrmBreath();
      addShake(g, 5);
      break;
    case 'sweep':
      if (Math.random() < dt * 50) fxBurst(g, b.hx - 90, b.hy + 10, { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: Math.PI + 0.2, spread: 0.4, speed: [220, 380], life: [0.2, 0.4], size: [2, 4], grav: 200, add: true, ground: false });
      if (b.at > 0) break;
      b.act = 'idle'; b.at = cd(1.5);
      break;
    case 'lobWind':           // der Kopf reckt sich empor
      b.tell = { x: b.hx, y: b.hy - 100, red: false };
      if (b.at > 0) break;
      b.tell = null;
      b.act = 'lob'; b.at = 0;
      break;
    case 'lob':
      if (b.at > 0) break;
      if (b.lobs <= 0) { b.act = 'idle'; b.at = cd(1.5); break; }
      ignaLob(g, b, ignaLobTarget(g, b, b.lobI++));
      b.lobs--;
      b.at = 0.42;
      break;
    case 'stompWind':         // die Pranke hebt sich
      b.paw = clamp(1 - b.at / (b.windT || 1), 0, 1);
      b.tell = { x: b.hx - 20, y: b.hy - 80, red: true };
      if (b.at > 0) break;
      b.tell = null;
      ignaStomp(g, b);
      b.paw = -1;
      b.act = 'stompRec'; b.at = cd(0.8);
      break;
    case 'stompRec':
      if (b.at > 0) break;
      b.act = 'idle'; b.at = cd(1.3);
      break;
    case 'biteWind':          // zurückweichen oder durchrollen!
      b.tell = { x: b.hx - 20, y: b.hy - 90, red: true };
      if (b.at > 0) break;
      b.tell = null;
      b.act = 'bite'; b.at = 0.32; b.hitDone = false;
      Sfx.sweep();
      break;
    case 'bite': {
      const box = { x: b.hx - 110, y: b.hy - 60, w: 190, h: 120 };
      if (!b.hitDone && b.at < 0.26 && !p.dead && aabb(box, p.hurtbox())) {
        b.hitDone = true;
        bossHurt(g, b, 20, b.hx + 100, { push: 460 });
      }
      if (b.at > 0) break;
      addShake(g, 4);
      b.act = 'biteRec'; b.at = cd(0.6);
      break;
    }
    case 'biteRec':
      if (b.at > 0) break;
      b.closeT = 0;
      b.act = 'idle'; b.at = cd(0.9);
      break;
    case 'dazeIn':            // benommen kracht der Kopf zu Boden
      if (b.at > 0) break;
      b.act = 'daze'; b.at = IGNA.dazeT;
      fxBurst(g, b.hx, GROUND_Y - 6, { n: 34, jx: 70, colors: ['#5a4a3a', '#8a7a60', '#ffd34a', '#3a3040'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 260], life: [0.4, 0.9], size: [1.5, 3.5], grav: 700 });
      addShake(g, 12); b.shake = 8;
      Sfx.wyrmLand();
      break;
    case 'daze':
      if (Math.random() < dt * 10) fxBurst(g, b.hx + rand(-30, 30), b.hy - 50, { n: 1, colors: ['#ffe080', '#fff0a0'], angle: -Math.PI / 2, spread: 2, speed: [20, 60], life: [0.4, 0.7], size: [1.5, 2.5], grav: -30, add: true, ground: false });
      if (b.at > 0 && b.dazeDmg < b.maxHp * IGNA.cap) break;
      fxText(g, b.hx, b.hy - 90, tr('fx.wyrmRecovers'), '#ffb35a', 18, 1.2);
      b.cracks = 0;
      b.act = 'dazeOut'; b.at = IGNA.dazeOut;
      Sfx.wyrmRoar(); addShake(g, 5);
      break;
    case 'dazeOut':
      if (b.at > 0) break;
      b.act = 'idle'; b.at = cd(0.8); b.closeT = 0;
      break;
    default: b.act = 'idle'; b.at = 0.5;
  }
  ignaMove(b, dt, b.act);
}

/* ---------------- Malakar, der Sternenfresser (Sternenturm) ----------------
   box = Trefferzone je Haltung, am Bogen nachgemessen: [hinter ihm, vor ihm, Höhe über dem Saum], h = Körperhöhe für Zeichen und Funken, hover = schwebt so hoch über dem Boden, orbY = Höhe der weißen Kugeln über dem Boden, speed = Tempo der
   ersten Kugel, speedup = schneller je Wechsel (Hieb und Rückspiel), speedMax = Grundtempo höchstens (sonst ist sie ab dem
   vierten Wechsel kaum noch zu treffen), hold = so lange hält er die Kugel am Stab, bevor er sie zurückspielt (s) –
   steckt der Barbar dann noch in seinem Hieb, wartet er dessen Ende ab, höchstens holdMore s länger,
   react = Reaktionszeit nach dem Ausholen: das Zuspiel braucht bis zum Barbaren mindestens react + sein Ausholen (s),
   slowest = langsamer fliegt sie dabei nie (px/s), axeMul = so viel schneller fliegt Grakhuls Rückschlag zu Malakar (nur dieser
   Flug, das nächste Zuspiel kommt wieder im Grundtempo), padRef = Bezugsreichweite für das Hiebfenster,
   rallies = so oft spielt er zurück, bevor er verfehlt [Phase 1, Phase 2] (erwacht einer mehr), open = so lange ist er nach dem
   Barrierebruch verwundbar (s), breakDmg = Anteil des Lebens, den die durchbrechende Kugel kostet, keep = Wunschabstand,
   imageBack = so lange bis ein Trugbild neu entsteht (s), shuffle = [min, max] Abstand der Platztausche in Phase 2 (s),
   shuffleFade = so lange verblassen bzw. erscheinen alle drei beim Tausch (s) */
const MALA = { box: { float: [-70, 74, 248], cast: [-78, 66, 248], rally: [-70, 78, 236], star: [-74, 74, 252], dazed: [-94, 58, 236] }, h: 250, hover: 26, orbY: 56, speed: 420, speedup: 1.12, speedMax: 760, hold: 0.3, holdMore: 0.6, react: 0.4, slowest: 140, axeMul: 1.3, padRef: 80, rallies: [2, 3], open: 4,
  breakDmg: 0.05, keep: 380, imageBack: 6, shuffle: [6, 8], shuffleFade: 0.45 };

// Haltung (auch Bildname): Salve und Kugel sehen gleich aus; die Trugbilder ahmen Ausholen und Zurückspielen nach, benommen ist nur der echte
const malakarPose = (b, image) => {
  switch (b.act) {
    case 'cast': case 'salvoWind': return 'cast';
    case 'rally': return 'rally';
    case 'starWind': return 'star';
    case 'dazed': return image ? 'float' : 'dazed';
  }
  return 'float';
};
// Trefferzone an der Stelle x mit Blick nach dir
function malakarBox(pose, x, dir) {
  const [r, f, h] = MALA.box[pose];
  return { x: dir > 0 ? x + r : x - f, y: GROUND_Y - MALA.hover - h, w: f - r, h };
}

// drei Plätze: der echte zuerst (sein jetziger), dann zwei für die Trugbilder
function malakarSlots(g, b) {
  const p = g.player, side = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
  const far = clamp(p.x + side * MALA.keep, Arena.l + 90, Arena.r - 90);
  const xs = [far, clamp(far - side * 220, Arena.l + 90, Arena.r - 90), clamp(p.x - side * 300, Arena.l + 90, Arena.r - 90)];
  return [b.x, ...xs.filter((x) => Math.abs(x - b.x) > 120).slice(0, 2)];
}

// die weiße Arkankugel werfen (zurückschlagbar) – nur der echte Malakar wirft, die Trugbilder nie
function malakarOrb(g, b) {
  const p = g.player, dir = p.x >= b.x ? 1 : -1;
  const s = bossShot(g, { kind: 'arcane', arcane: true, returnable: true, x: b.x + dir * 40,
    y: GROUND_Y - MALA.orbY, r: 13, vx: dir * MALA.speed, spd: MALA.speed, dmg: Math.round(16 * b.N.dmg), life: 6, rally: 0 });
  arcaneTowardPlayer(g, s);
  Sfx.arcaneCast();
}

// Zuspiel zum Barbaren: Grundtempo s.spd, aber nie schneller, als er nach Ausholen und MALA.react noch treffen kann –
// Grakhul holt lange aus und bekommt mehr Zeit als Rhazka; je näher er steht, desto langsamer kommt sie
function arcaneTowardPlayer(g, s) {
  const p = g.player, dir = p.x >= s.x ? 1 : -1, mx = p.mx || { windup: 1, reach: 0 };
  const a = heroAttack(p.hero, 'slash');
  const way = Math.max(0, Math.abs(p.x - s.x) - (a.reach + (mx.reach || 0)));
  const v = Math.max(MALA.slowest, Math.min(s.spd, way / (MALA.react + a.windup * (mx.windup || 1))));
  s.mode = 'fly'; s.vx = dir * v; s.life = 6;
}

// Warnzeichen beim Ausholen: über dem echten und über jedem Trugbild (sie täuschen den Angriff mit an)
const malakarTell = (b) => ({ x: b.x, y: GROUND_Y - MALA.h - 80, red: false, also: b.images.filter((im) => im.alive).map((im) => im.x) });

// der Scheinzauber der Trugbilder verpufft an der Stabhand, während der echte loslässt
function malakarFizzle(g, b) {
  for (const im of b.images) {
    if (!im.alive) continue;
    const dir = g.player.x >= im.x ? 1 : -1;
    fxBurst(g, im.x + dir * 40, GROUND_Y - MALA.orbY, { n: 12, jx: 6, jy: 6, colors: ['#e0c8ff', '#a070ff', '#5a3a8a'], spread: Math.PI * 2, speed: [30, 140], life: [0.15, 0.35], size: [1, 2.2], grav: 0, add: true, ground: false });
  }
}

// Hütchenspiel: der echte Malakar und die Trugbilder tauschen die Plätze; der echte landet sicher woanders
function malakarShuffle(g, b) {
  const xs = [b.x, ...b.images.map((im) => im.x)];
  // neuer Platz des echten: nie sein alter, möglichst nicht direkt am Barbaren (sonst verriete ihn der Teleport sofort)
  const gap = (i) => Math.abs(xs[i] - g.player.x);
  const opts = xs.map((_, i) => i).slice(1), far = opts.filter((i) => gap(i) >= 200);
  const k = far.length ? far[(Math.random() * far.length) | 0] : opts.reduce((a, i) => (gap(i) > gap(a) ? i : a));
  const rest = xs.filter((_, i) => i !== k);
  if (Math.random() < 0.5) rest.reverse();                    // die Trugbilder verteilen sich zufällig auf den Rest
  b.x = xs[k];
  b.images.forEach((im, i) => { im.x = rest[i]; });
  for (const x of xs) fxBurst(g, x, GROUND_Y - MALA.h * 0.55, { n: 18, jx: 30, jy: 80, colors: ['#c08aff', '#7a4ad8', '#ffffff'], spread: Math.PI * 2, speed: [40, 180], life: [0.25, 0.5], size: [1, 2.4], grav: 0, add: true, ground: false });
  fxText(g, (Arena.l + Arena.r) / 2, GROUND_Y - MALA.h - 60, tr('fx.imagesShift'), '#d8c0ff', 15, 1.0);
}

// Grundtempo der weißen Kugel nach einem Wechsel: schneller, aber höchstens MALA.speedMax
const arcaneSpeedUp = (s) => Math.min(MALA.speedMax, (s.spd || Math.abs(s.vx)) * MALA.speedup);

// eine weiße Kugel fliegt zurück zu Malakar (Hieb des Barbaren oder Spiegelklinge)
function arcaneBack(g, s, mul = 1) {
  const b = g.boss, p = g.player;
  if (!b) return;
  s.mode = 'back'; s.rally++;
  // Grundtempo (spd) getrennt vom Axt-Bonus führen: mul gilt nur für diesen Flug zu Malakar
  s.spd = arcaneSpeedUp(s);
  s.vx = (b.x >= s.x ? 1 : -1) * s.spd * mul;
  g.hitstop = Math.max(g.hitstop, 0.06);
  addShake(g, 4);
  p.gainEnergy(5);
  fxText(g, p.x + p.facing * 30, p.y - 120, tr('fx.rally', { n: fmtInt(s.rally) }), '#e8e0ff', 16, 0.8);
  fxBurst(g, s.x, s.y, { n: 16, colors: ['#ffffff', '#e0c8ff', '#a070ff'], spread: Math.PI * 2, speed: [60, 220], life: [0.15, 0.35], size: [1, 2.4], grav: 0, add: true, ground: false });
  Sfx.rally(s.rally);
}

function updateArcane(g, s, dt) {
  const p = g.player, b = g.boss;
  if (!b || b.dead || s.life <= 0) { shotBreak(g, s); return; }
  s.x += s.vx * dt;
  s.spin = (s.spin || 0) + dt * 12;
  if (s.x < Arena.l - 40 || s.x > Arena.r + 40) { s.dead = true; return; }
  if (s.mode === 'hold') {    // Malakar hält sie am Stab, dann spielt er sie zurück
    s.x = b.x + (p.x >= b.x ? 1 : -1) * 40;
    if ((s.holdT -= dt) > 0 || (p.attack && s.holdT > -MALA.holdMore)) return;
    if (b.mode !== 'fight') { shotBreak(g, s); return; }
    arcaneTowardPlayer(g, s);
    Sfx.rally(s.rally);
    return;
  }
  if (s.mode === 'back') {    // zurückgeschlagen: zu Malakar
    if (Math.abs(s.x - b.x) < 34 || (s.vx > 0 ? s.x > b.x : s.x < b.x)) malakarCatch(g, b, s);
    return;
  }
  if (p.dead) return;
  if (p.whirl && Math.abs(s.x - p.x) < p.whirl.cfg.radius && Math.abs(s.y - (p.y - 40)) < 80) { shotBreak(g, s); Sfx.clang(); return; }
  const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
  if (!aabb(box, p.hurtbox())) return;
  const res = damagePlayer(g, s.dmg, s.vx > 0 ? s.x - 200 : s.x + 200, { src: 'spire', shot: true });
  if (res === 'ignored') return;
  // Spiegelklinge: auch ein perfekter Block schlägt die Kugel zurück
  if (res === 'perfect' && p.mods.mirror && s.returnable) { arcaneBack(g, s); return; }
  shotBreak(g, s);
}

// die Kugel kommt bei Malakar an: er spielt sie zurück – oder verfehlt, und sie zerschlägt seine Barriere
function malakarCatch(g, b, s) {
  if (b.mode !== 'fight') { shotBreak(g, s); return; }
  const need = MALA.rallies[b.phase > 0 ? 1 : 0] + (b.awake ? 1 : 0);
  if (b.barrier && s.rally < need) {
    // erst halten (MALA.hold, so lang wie sein Stabhieb), dann zurückspielen (updateArcane → arcaneTowardPlayer)
    s.mode = 'hold'; s.holdT = MALA.hold; s.vx = 0; s.x = b.x + (g.player.x >= b.x ? 1 : -1) * 40;
    s.spd = arcaneSpeedUp(s);                                    // vom Grundtempo aus, ohne Grakhuls Rückschlag-Bonus
    b.act = 'rally'; b.at = MALA.hold; b.facing = g.player.x >= b.x ? 1 : -1;
    return;
  }
  s.dead = true;
  if (!b.barrier) { bossDamage(g, b, kickDmg(b, MALA.breakDmg), b.x, GROUND_Y - MALA.h * 0.6, 'back'); return; }
  b.barrier = false; b.openT = MALA.open;
  b.act = 'dazed'; b.at = MALA.open;
  g.arrows = g.arrows.filter((a) => !(a.boss && a.arcane && a !== s));
  Stats.add('rallies');   // Ballwechsel gewonnen: die Barriere bricht
  fxText(g, b.x, GROUND_Y - MALA.h - 60, tr('fx.rallyMiss'), '#ffffff', 16, 1.0);
  fxText(g, b.x, GROUND_Y - MALA.h - 30, tr('fx.barrierBroken'), '#e8d8ff', 20, 1.4);
  fxBurst(g, b.x, GROUND_Y - MALA.h * 0.55, { n: 60, jx: 50, jy: 90, colors: ['#ffffff', '#e0c8ff', '#a070ff', '#5a3a8a'], spread: Math.PI * 2, speed: [100, 380], life: [0.4, 0.9], size: [1.5, 3.5], grav: 200, add: true, ground: false });
  g.hitstop = Math.max(g.hitstop, 0.12);
  addShake(g, 10); b.shake = 6;
  Sfx.glassBreak(); Sfx.shieldBreak();
  bossDamage(g, b, kickDmg(b, MALA.breakDmg), b.x, GROUND_Y - MALA.h * 0.6, 'back');
}

// ein Trugbild wird getroffen: es zerstiebt und entsteht nach MALA.imageBack s neu
function malakarImageGone(g, b, im) {
  if (!im.alive) return;
  im.alive = false; im.respawnT = MALA.imageBack;
  fxBurst(g, im.x, GROUND_Y - MALA.h * 0.55, { n: 30, jx: 30, jy: 80, colors: ['#c08aff', '#7a4ad8', '#ffffff'], spread: Math.PI * 2, speed: [60, 240], life: [0.3, 0.7], size: [1, 2.6], grav: 0, add: true, ground: false });
  fxText(g, im.x, GROUND_Y - MALA.h - 30, tr('fx.imageGone'), '#d8c0ff', 14, 1.0);
  Sfx.glassBreak();
}

function malakarThink(g, b, dt) {
  const p = g.player, p2 = b.phase > 0;
  const dx = p.x - b.x, dist = Math.abs(dx);
  b.at -= dt;
  b.hover += dt;
  b.vx = 0;
  if (b.act !== 'rally' && b.act !== 'cast') b.facing = dx >= 0 ? 1 : -1;
  // die Barriere schließt sich wieder
  if (!b.barrier) {
    b.openT -= dt;
    if (b.openT <= 0) {
      b.barrier = true;
      fxText(g, b.x, GROUND_Y - MALA.h - 30, tr('fx.barrierBack'), '#c8b0ff', 15, 1.0);
      Sfx.barrierUp();
      if (b.act === 'dazed') { b.act = 'float'; b.at = b.cd(0.6); }
    }
  }
  // Trugbilder: täuschen nur an (malakarTell, malakarFizzle), entstehen nach einem Treffer neu
  for (const im of b.images) {
    if (!im.alive && (im.respawnT -= dt) <= 0) { im.alive = true; fxText(g, im.x, GROUND_Y - MALA.h - 30, tr('fx.imageBack'), '#c8b0ff', 13, 0.9); Sfx.arcaneCast(); }
  }
  if (b.images.length) b.shuffleT -= dt;
  switch (b.act) {
    case 'float': {
      // Hütchenspiel (Phase 2): alle drei verblassen und tauschen die Plätze – nicht mitten im Ballwechsel
      if (b.images.length && b.shuffleT <= 0 && b.barrier && !g.arrows.some((a) => a.boss && a.arcane)) {
        b.act = 'shuffleOut'; b.at = MALA.shuffleFade;
        Sfx.blink();
        break;
      }
      // hält Abstand: kommt der Barbar zu nah, teleportiert er an den anderen Rand
      const want = clamp(p.x - (dx >= 0 ? 1 : -1) * MALA.keep, Arena.l + 90, Arena.r - 90);
      b.vx = Math.abs(want - b.x) > 30 ? Math.sign(want - b.x) * 70 : 0;
      if (b.at > 0) break;
      b.n++;
      if (dist < 170) { b.act = 'teleOut'; b.at = 0.4; Sfx.blink(); break; }
      if (b.n % 4 === 2) { b.act = 'salvoWind'; b.at = b.cd(0.6); b.salvo = 0; Sfx.enemyWindup(false); break; }
      if (b.n % 4 === 0) { b.act = 'starWind'; b.at = b.cd(0.7); Sfx.enemyWindup(false); break; }
      // die weiße Kugel (nie zwei zugleich)
      if (g.arrows.some((a) => a.boss && a.arcane)) { b.at = 0.4; break; }
      b.act = 'cast'; b.at = b.cd(0.7);
      break;
    }
    case 'cast':
      b.tell = malakarTell(b);
      if (b.at > 0) break;
      b.tell = null;
      malakarOrb(g, b); malakarFizzle(g, b);
      b.act = 'recover'; b.at = b.cd(0.6);
      break;
    case 'rally':             // spielt die Kugel zurück (Stabhieb)
      if (b.at <= 0) { b.act = 'float'; b.at = b.cd(0.5); }
      break;
    case 'salvoWind':
      b.tell = malakarTell(b);
      if (b.at > 0) break;
      // Kugelsalve: drei Kugeln auf Kopfhöhe – ducken
      bossShot(g, { kind: 'voidorb', x: b.x + b.facing * 40, y: GROUND_Y - SICKLE.y, r: 12, vx: b.facing * 480, dmg: Math.round(11 * b.N.dmg), life: 4 });
      malakarFizzle(g, b);
      Sfx.arcaneCast();
      b.salvo++;
      b.at = 0.28;
      if (b.salvo >= 3) { b.tell = null; b.act = 'recover'; b.at = b.cd(0.8); }
      break;
    case 'starWind':
      b.tell = malakarTell(b);
      if (b.at > 0) break;
      b.tell = null;
      // Sternenfall: Warnkreise, einer auf dem Barbaren, die anderen dorthin, wohin er läuft
      for (let i = 0; i < 3; i++) {
        const x = clamp(p.x + (p.vx >= 0 ? 1 : -1) * i * 110 * (p2 ? 1.2 : 1), Arena.l + 40, Arena.r - 40);
        g.hazards.push({ kind: 'starfall', x, t: -i * 0.35, warn: 0.9, dmg: Math.round(14 * b.N.dmg) });
      }
      malakarFizzle(g, b);
      Sfx.arcaneCast();
      b.act = 'recover'; b.at = b.cd(0.9);
      break;
    case 'teleOut':           // verblasst, taucht am anderen Rand wieder auf (Phase 2: die Plätze werden neu verteilt)
      b.fade = clamp(b.at / 0.4, 0, 1);
      if (b.at > 0) break;
      {
        const side = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
        b.x = clamp(p.x + side * MALA.keep, Arena.l + 90, Arena.r - 90);
        if (b.images.length) {
          const slots = malakarSlots(g, b).slice(1);
          b.images.forEach((im, i) => { if (slots[i] !== undefined) im.x = slots[i]; });
        }
      }
      b.act = 'teleIn'; b.at = 0.4;
      Sfx.blink();
      break;
    case 'teleIn':
      b.fade = clamp(1 - b.at / 0.4, 0, 1);
      if (b.at > 0) break;
      b.fade = 1;
      b.act = 'float'; b.at = b.cd(0.5);
      break;
    case 'shuffleOut':        // Hütchenspiel: alle drei verblassen …
      b.fade = clamp(b.at / MALA.shuffleFade, 0, 1);
      if (b.at > 0) break;
      malakarShuffle(g, b);
      b.shuffleT = rand(...MALA.shuffle);
      b.act = 'shuffleIn'; b.at = MALA.shuffleFade;
      Sfx.blink();
      break;
    case 'shuffleIn':         // … und erscheinen vertauscht
      b.fade = clamp(1 - b.at / MALA.shuffleFade, 0, 1);
      if (b.at > 0) break;
      b.fade = 1;
      b.act = 'float'; b.at = b.cd(0.5);
      break;
    case 'dazed':             // die Barriere ist gebrochen: er taumelt in der Luft
      if (Math.random() < dt * 14) fxBurst(g, b.x + rand(-40, 40), GROUND_Y - rand(60, MALA.h), { n: 1, colors: ['#e0c8ff', '#ffffff'], spread: Math.PI * 2, speed: [10, 40], life: [0.3, 0.6], size: [1, 2], grav: 0, add: true, ground: false });
      break;
    case 'recover':
      if (b.at > 0) break;
      b.act = 'float'; b.at = b.cd(rand(0.4, 0.9));
      break;
    default: b.act = 'float'; b.at = 0.5;
  }
  const x0 = b.x;
  b.x = clamp(b.x + b.vx * dt, Arena.l + 80, Arena.r - 80);
  // die Trugbilder schweben mit, damit nicht der einzige bewegte Malakar der echte ist
  for (const im of b.images) im.x = clamp(im.x + b.x - x0, Arena.l + 80, Arena.r - 80);
}

/* ---------------- Der Dünenschlund (Knochenwüste) ----------------
   w/h = Leib über dem Sand (bendH: herabgebeugt), hideMul = Schaden am Panzerleib, listenMul/baitMul = Schaden in den offenen Schlund (lauschend bzw.
   geködert), still = so lange ohne Laufbewegung gilt der Barbar als still (s), listen = [Phase 1, Phase 2] so lange lauscht er,
   listenAwake = dasselbe erwacht, mound = so lange wölbt sich der Hügel vor dem Durchbruch (s), lure = Ködern per Erdspalter (s),
   bait = so lange liegt er geködert offen, burstR = Reichweite des Durchbruchs, arc = Tempo seines Bogens in Phase 2,
   wind = Sandsturm (px/s) */
const MAW = { w: 130, h: 250, bendH: 205, hideMul: 0.3, listenMul: 2, baitMul: 1.5, still: 0.8, listen: [2.5, 2], listenAwake: [1.5, 1.2],
  mound: 1.0, lure: 1.0, bait: 2.0, burstR: 66, arc: 560, wind: 60 };

function maweThink(g, b, dt) {
  const p = g.player, p2 = b.phase > 0;
  b.at -= dt;
  b.vx = 0;
  // Erschütterung: jede Laufbewegung am Boden verrät den Barbaren (Staubringe unter den Füßen). Hiebe und Block sind
  // erlaubt (der Ausfallschritt zählt nicht); Klingensturm und Reißwirbel sind Bewegung, die Schlachtmühle steht
  const w = p.whirl && p.whirl.cfg;
  const stepping = Math.abs(p.vx) > 30 && !(p.attack && p.attack.type === 'slash');
  const moving = p.onGround && (!!p.dodge || (w ? w.style === 'storm' || !!w.drill || (w.move > 0 && stepping) : stepping));
  if (moving) { b.stillT = 0; b.tx = p.x; } else b.stillT += dt;
  if (moving && (b.ringT -= dt) <= 0) { b.ringT = 0.22; g.rings.push({ x: p.x, t: 0, dur: 0.3, r: 34, sand: true }); }
  if (p2) { blowWind(g, b.windDir * MAW.wind, 0.2); stormSight(g, 'sand', b.windDir); }
  const rise = (to, k) => { b.rise = to > b.rise ? Math.min(to, b.rise + dt * k) : Math.max(to, b.rise - dt * k); };
  // Köder: ein Erdspalter lockt ihn an den Aufprallpunkt
  if (b.lure && b.act !== 'listen' && b.act !== 'baited' && b.act !== 'arc') {
    b.lure.t -= dt;
    if (b.lure.t <= 0) {
      b.x = b.lure.x; b.lure = null;
      b.facing = p.x >= b.x ? 1 : -1;
      maweBurst(g, b);
      b.act = 'baited'; b.at = MAW.bait;
      fxText(g, b.x, GROUND_Y - 280, tr('fx.mawBaited'), '#ffd34a', 16, 1.2);
      return;
    }
  }
  switch (b.act) {
    case 'under':        // untergetaucht: er folgt der letzten Erschütterung
      rise(0, 4);
      b.x += clamp(b.tx - b.x, -1, 1) * Math.min(Math.abs(b.tx - b.x), 260 * dt);
      if (Math.random() < dt * 8) sandPuff(g, b.x);
      if (b.at > 0) break;
      b.n++;
      if (p2 && b.n % 4 === 0) {       // Phase 2: ein Bogen quer durch die Arena – darüber springen
        const from = p.x < (Arena.l + Arena.r) / 2 ? 1 : -1;
        b.arc = { x: from > 0 ? Arena.r - 60 : Arena.l + 60, dir: -from, hit: false };
        b.act = 'arcWarn'; b.at = 0.9;
        g.hazards.push({ kind: 'mawmound', x: b.arc.x, t: 0, warn: 0.9 });
        Sfx.rumble();
        break;
      }
      if (b.stillT >= MAW.still || !p.onGround) {
        // nichts zu fühlen: er taucht suchend auf, etwas abseits, und lauscht mit offenem Schlund
        const side = Math.random() < 0.5 ? -1 : 1;
        b.x = clamp(p.x + side * rand(170, 240), Arena.l + 90, Arena.r - 90);
        if (b.x === Arena.l + 90 || b.x === Arena.r - 90) b.x = clamp(p.x - side * rand(170, 240), Arena.l + 90, Arena.r - 90);
        b.facing = p.x >= b.x ? 1 : -1;
        b.act = 'surface'; b.at = 0.5;
        sandPuff(g, b.x, 16);
        Sfx.sandBurst();
        if (!b.listenTold) { b.listenTold = true; fxText(g, b.x, GROUND_Y - 220, tr('fx.mawListens'), '#ffe0a0', 15, 1.6); }
        break;
      }
      b.x = clamp(b.tx, Arena.l + 70, Arena.r - 70);
      b.act = 'mound'; b.at = MAW.mound;
      g.hazards.push({ kind: 'mawmound', x: b.x, t: 0, warn: MAW.mound });
      Sfx.rumble();
      break;
    case 'mound':        // der Hügel wölbt sich – dann bricht er hervor
      rise(0, 4);
      if (b.at > 0) break;
      b.facing = p.x >= b.x ? 1 : -1;
      maweBurst(g, b);
      b.act = 'reared'; b.at = b.cd(1.0);
      break;
    case 'surface':
      rise(1, 3);
      if (b.at > 0) break;
      b.act = 'listen';
      b.at = (b.awake ? MAW.listenAwake : MAW.listen)[p2 ? 1 : 0];
      break;
    case 'listen':       // lauscht mit offenem Schlund: Treffer hinein zählen doppelt
      rise(1, 3);
      b.facing = p.x >= b.x ? 1 : -1;
      if (b.at > 0) break;
      b.act = Math.random() < 0.5 ? 'fountainWind' : 'spitWind'; b.at = b.cd(0.45);
      Sfx.enemyWindup(false);
      break;
    case 'baited':       // geködert: mit offenem Schlund am Aufprallpunkt
      rise(1, 5);
      if (b.at > 0) break;
      b.act = 'dive'; b.at = 0.6;
      break;
    case 'reared':
      rise(1, 6);
      if (b.at > 0) break;
      b.act = b.n % 2 ? 'spitWind' : 'dive'; b.at = b.n % 2 ? b.cd(0.45) : 0.6;
      break;
    case 'fountainWind':
      b.tell = { x: b.x, y: GROUND_Y - MAW.h - 70, red: false };
      if (b.at > 0) break;
      {
        const dir = p.x >= b.x ? 1 : -1;
        for (let i = 0; i < 3; i++) {
          const x = clamp(b.x + dir * (110 + i * 110), Arena.l + 40, Arena.r - 40);
          g.hazards.push({ kind: 'sandjet', x, t: -i * 0.35, warn: 0.7, dmg: Math.round(14 * b.N.dmg) });
        }
      }
      b.act = 'dive'; b.at = 0.9; b.tell = null;
      break;
    case 'spitWind':
      b.tell = { x: b.x, y: GROUND_Y - MAW.h - 70, red: false };
      if (b.at > 0) break;
      for (let i = 0; i < (p2 ? 2 : 1); i++) {
        const s = bossShot(g, { kind: 'mawstone', x: b.x + b.facing * 40, y: GROUND_Y - 200, r: 12, dmg: Math.round(15 * b.N.dmg), life: 4 });
        lobShot(s, clamp(p.x + i * (p.vx >= 0 ? 1 : -1) * 120, Arena.l + 40, Arena.r - 40), GROUND_Y - s.r, 0.9 + i * 0.25, 1300);
      }
      Sfx.shoot('arrow');
      b.act = 'dive'; b.at = 0.8; b.tell = null;
      break;
    case 'dive':
      rise(0, 2.2);
      if (b.at > 0) break;
      b.act = 'under'; b.at = b.cd(rand(1.2, 1.8));
      break;
    case 'arcWarn':
      if (b.at > 0) break;
      b.x = b.arc.x; b.facing = b.arc.dir;
      b.act = 'arc'; b.arcT = 0;
      Sfx.sandBurst();
      break;
    case 'arc': {        // Bogen durch Sand und Luft: der Leib fegt über den Boden – springen
      const A = b.arc;
      b.arcT += dt;
      A.x += A.dir * MAW.arc * dt;
      b.x = A.x; b.rise = 1;
      if (!A.hit && !p.dead && Math.abs(p.x - A.x) < 70 + p.w / 2 && playerLow(p, 80)) {
        if (bossHurt(g, b, 20, A.x - A.dir * 60, { unblockable: true, push: 520 }) !== 'ignored') A.hit = true;
      }
      if (Math.random() < dt * 40) sandPuff(g, A.x - A.dir * 40, 2);
      if ((A.dir > 0 && A.x > Arena.r - 60) || (A.dir < 0 && A.x < Arena.l + 60)) { b.arc = null; b.act = 'dive'; b.at = 0.4; b.rise = 0.8; }
      break;
    }
    case 'stagger':
      if (b.at <= 0) { b.act = 'dive'; b.at = 0.6; }
      break;
    default: b.act = 'under'; b.at = 0.8;
  }
  b.x = clamp(b.x, Arena.l + 60, Arena.r - 60);
}
// Durchbruch: der Schlund schießt aus dem Sand – wer darüber steht (auch im Sprung), wird getroffen
function maweBurst(g, b) {
  const p = g.player;
  b.rise = 0.7;
  if (!p.dead && Math.abs(p.x - b.x) < MAW.burstR + p.w / 2 && p.y > GROUND_Y - 160) {
    const r = bossHurt(g, b, 22, b.x, { unblockable: true, push: 460 });
    if (r === 'hit') { p.vy = -560; p.onGround = false; Deeds.on('boss', 'burst'); }
  }
  sandPuff(g, b.x, 30);
  fxBurst(g, b.x, GROUND_Y - 30, { n: 30, jx: 40, colors: ['#c8a070', '#a88050', '#e0c090', '#6a5030'], angle: -Math.PI / 2, spread: 1, speed: [200, 520], life: [0.4, 0.9], size: [1.5, 4], grav: 800 });
  addShake(g, 10); b.shake = 6;
  Sfx.sandBurst(); Sfx.roar();
}

// Kanonenschuss vom Wrack: im Bogen auf eine Zielmarke, schlägt mit einer Explosion ein
function draugmarCannon(g, b, tx, delay = 0) {
  const fromL = Math.abs(tx - Arena.l) > Math.abs(tx - Arena.r);
  const x0 = fromL ? Arena.l + DRAUG.muzzle : Arena.r - DRAUG.muzzle;
  const s = bossShot(g, { kind: 'cannonball', land: 'blast', x: x0, y: GROUND_Y - 150, r: 12, dmg: Math.round(18 * b.N.dmg), life: 5 });
  lobShot(s, tx, GROUND_Y - s.r, DRAUG.cannon + delay, 1300);
  fxBurst(g, x0, GROUND_Y - 150, { n: 18, jx: 6, colors: ['#ffe080', '#ff9a3a', '#5a5060', '#3a3040'], angle: fromL ? -0.6 : Math.PI + 0.6, spread: 0.8, speed: [60, 220], life: [0.3, 0.7], size: [1.5, 3.5], grav: -40, ground: false });
  addShake(g, 5);
  Sfx.cannon();
}

// Phase 2: der Sturm – Flutwellen von der See, Blitze, Wrackplünderer an Land
function draugmarStorm(g, b, dt) {
  const p = g.player;
  if ((b.floodT -= dt) <= 0) {
    b.floodT = DRAUG.flood;
    const dir = Math.random() < 0.5 ? 1 : -1;
    g.hazards.push({ kind: 'stormsurge', x: dir > 0 ? Arena.l - 40 : Arena.r + 40, dir, t: 0, warn: 1, dmg: Math.round(12 * b.N.dmg), hit: new Set() });
    Sfx.surf();
  }
  if ((b.boltT -= dt) <= 0) {
    b.boltT = DRAUG.bolt * rand(0.8, 1.2);
    g.hazards.push({ kind: 'bolt', x: clamp(p.x + rand(-70, 70), Arena.l + 40, Arena.r - 40), t: 0, dmg: Math.round(14 * b.N.dmg) });
    Sfx.rumble();
  }
  if ((b.addT -= dt) <= 0) {
    b.addT = DRAUG.adds;
    if (addsAlive(g) < 2) bossSpawnAdd(g, 'wrecker', p.x < (Arena.l + Arena.r) / 2 ? Arena.r - 120 : Arena.l + 120, { hpMul: 0.8 });
  }
}

/* ---------------- Ulgroth, der Aasberg (Feld der Gefallenen) ----------------
   top/base = Scheitel und Fuß des Bergs über dem Boden (Kulisse, js/bossart.js), handY = Höhe der Wurfhand,
   burn = Schaden eines verbrannten Kadavers (Anteil Leben; der Kriegstrommler zählt doppelt), soulT = Flugzeit des Seelenfeuers,
   pyreX = Abstand der Scheiterhaufen vom Arenarand, pyreW = Breite, pyreBurn = Brand am Barbaren im brennenden Haufen (s, dps),
   reach = so lange greift er in sich hinein (s), flight = Flugzeit eines Geworfenen, landR = halbe Breite des Einschlags,
   landDmg = Schaden des Einschlags, throws/throws2 = Würfe je Salve, alive/alive2 = höchstens so viele Geworfene leben,
   bodies/bodies2 = höchstens so viele Lebende und Kadaver zusammen, hp/hpHeavy = Leben der Geworfenen (Anteil),
   carcasses = so viele Kadaver liegen höchstens, r/rBig = Radius eines Kadavers, kickW/kickBig = halbe Länge, auf der er sich treten lässt (er liegt quer), rise/rise2 = so lange liegt er (s),
   riseWarn = so lange vorher blinkt er, riseHp = Leben des Wiedererstandenen, slideV = Tempo nach dem Tritt,
   slideFric = Reibung (px/s²; Reichweite = slideV² / 2 / slideFric), flow = Sog in Phase 2 (px/s zur Mitte),
   fistWind = Ausholen, fistWarn = Schatten der Faust (s), fistR = halbe Breite des Einschlags, fistStay = so lange liegt sie,
   fistFoe = Schaden der Faust an seinen eigenen Kriegern (Anteil ihres Lebens),
   pause/pause2 = Pause zwischen den Handlungen, pat1/pat2 = Folge je Phase */
const ULG = { top: 372, base: 112, handY: 300, burn: 0.075, soulT: 0.55,
  pyreX: 62, pyreW: 72, pyreBurn: [1.2, 4],
  reach: 0.9, flight: 1.35, landR: 34, landDmg: 14, throws: 2, throws2: 3, alive: 3, alive2: 4, bodies: 5, bodies2: 7, hp: 0.6, hpHeavy: 0.45,
  // lie: so weit wird der liegende Kadaver je Typ angehoben [Blick rechts, links] – gemessen am Sprite, damit er auf dem Boden liegt
  lie: { berserker: [14, 12], legionnaire: [20, 18], siegearcher: [16, 14], wardrummer: [60, 58] },
  carcasses: 5, r: 16, rBig: 24, kickW: 26, kickBig: 70, rise: 9, rise2: 7, riseWarn: 2.5, riseHp: 0.5,
  slideV: 900, slideFric: 780, flow: 16,
  fistWind: 0.9, fistWarn: 1.1, fistR: 74, fistStay: 0.6, fistFoe: 0.5,
  pause: 3.0, pause2: 2.3, pat1: ['throw', 'throw', 'fist'], pat2: ['throw', 'fist', 'throw', 'throw', 'fist'] };
const ULG_FOES = ['berserker', 'legionnaire', 'siegearcher'];
// Hand des handelnden Arms je Handlung: Versatz zu (b.x, Fuß des Bergs); der andere Arm ruht
const ULG_POSE = { rest: [236, 6], reach: [40, -120], throw: [150, -(ULG.handY - ULG.base)], fistWind: [190, -236], fist: [150, -40] };
function ulgArm(b, dt, act = b.act) {
  const k = ULG_POSE[act] || ULG_POSE.rest;
  const tx = b.x + b.side * k[0], ty = GROUND_Y - ULG.base + k[1];
  const q = Math.min(1, dt * (act === 'throw' || act === 'fist' ? 16 : 7));
  b.handX += (tx - b.handX) * q; b.handY += (ty - b.handY) * q;
}

const ulgPyreX = (i) => (i ? Arena.r - ULG.pyreX : Arena.l + ULG.pyreX);
const ulgAlive = (g) => g.enemies.reduce((n, e) => n + (!e.dead && e.carrion ? 1 : 0), 0);
// liegende und schlitternde Kadaver (älteste zuerst)
const ulgCarcs = (g) => g.arrows.filter((s) => s.boss && s.kind === 'carcass' && !s.dead).sort((a, c) => a.no - c.no);
const ulgFlying = (g) => g.hazards.reduce((n, h) => n + (h.kind === 'corpsethrow' && !h.echo && !h.dead ? 1 : 0), 0);

// brennender Scheiterhaufen wechselt die Seite (key = Schriftzug am neuen Feuer)
function ulgLight(g, b, i, key) {
  if (i === b.lit) return;
  const old = ulgPyreX(b.lit);
  b.lit = i; b.litT = 0;
  fxBurst(g, old, GROUND_Y - 30, { n: 16, jx: 20, jy: 20, colors: ['#3a3438', '#59505a', '#2a2428'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 110], life: [0.5, 1.1], size: [1.5, 3], grav: -50, drag: 1, ground: false });
  fxBurst(g, ulgPyreX(i), GROUND_Y - 30, { n: 24, jx: 20, jy: 20, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 1, speed: [60, 220], life: [0.3, 0.7], size: [1.2, 3], grav: -80, add: true, ground: false });
  fxText(g, ulgPyreX(i), GROUND_Y - 120, tr(key || 'fx.pyreJumps'), '#ffb35a', 15, 1.3);
  Sfx.burn();
}

// ein Geworfener steht auf dem Feld (kein Portal: er kam aus der Tiefe)
function ulgSpawn(g, b, type, x, hpMul) {
  const e = new Enemy(type, clamp(x, Arena.l + 40, Arena.r - 40), g.diff, { elite: false, hpMul });
  e.carrion = true;
  e.facing = g.player.x >= e.x ? 1 : -1;
  e.spawnAlpha = 1;
  e.stagger(0.55);                 // rappelt sich nach dem Aufprall erst auf
  g.enemies.push(e);
  return e;
}

// eine Salve: der erste Wurf zielt neben den Barbaren, die übrigen verteilen sich über das Feld
function ulgVolley(g, b) {
  const p = g.player, p2 = b.phase > 0;
  const lo = Arena.l + ULG.pyreX + 110, hi = Arena.r - ULG.pyreX - 110;
  const room = Math.min((p2 ? ULG.alive2 : ULG.alive) - ulgAlive(g) - ulgFlying(g),
    (p2 ? ULG.bodies2 : ULG.bodies) - ulgAlive(g) - ulgFlying(g) - ulgCarcs(g).length);
  const n = Math.min(p2 ? ULG.throws2 : ULG.throws, room);
  const taken = [];
  for (let i = 0; i < n; i++) {
    let x = clamp(p.x + (Math.random() < 0.5 ? -1 : 1) * rand(70, 150), lo, hi);
    for (let k = 0; k < 12 && (i > 0 || taken.some((v) => Math.abs(v - x) < 110)); k++) {
      x = rand(lo, hi);
      if (!taken.some((v) => Math.abs(v - x) < 110)) break;
    }
    taken.push(x);
    // Phase 2: ab und zu ein Kriegstrommler (höchstens einer zugleich)
    const heavy = p2 && i === 0 && b.n % 3 === 0 && !g.enemies.some((e) => !e.dead && e.type === 'wardrummer')
      && !g.hazards.some((h) => h.kind === 'corpsethrow' && h.type === 'wardrummer');
    const type = heavy ? 'wardrummer' : ULG_FOES[(b.n + i + Math.floor(Math.random() * 2)) % ULG_FOES.length];
    g.hazards.push({ kind: 'corpsethrow', x, t: -i * 0.28, warn: ULG.flight, type, hpMul: heavy ? ULG.hpHeavy : ULG.hp,
      fx: b.x + b.side * ULG_POSE.throw[0], fy: GROUND_Y - ULG.handY, spin: rand(4, 7) * (Math.random() < 0.5 ? -1 : 1),
      dmg: Math.round(ULG.landDmg * b.N.dmg) });
  }
  if (n > 0) { Sfx.catapult(); addShake(g, 4); }
  return n;
}

// ein Kadaver bleibt liegen – liegt schon die Höchstzahl, zerfällt der älteste
function ulgCarcass(g, b, x, type) {
  const list = ulgCarcs(g);
  while (list.length >= ULG.carcasses) {
    const old = list.shift();
    shotBreak(g, old);
    dust(g, old.x, 6);
  }
  const big = type === 'wardrummer', r = big ? ULG.rBig : ULG.r;
  // nicht im Scheiterhaufen selbst: er muss hineingetreten werden
  const edge = ULG.pyreX + ULG.pyreW / 2 + r + 6;
  return bossShot(g, { kind: 'carcass', mode: 'rest', x: clamp(x, Arena.l + edge, Arena.r - edge), y: GROUND_Y - r, r, kickW: big ? ULG.kickBig : ULG.kickW, kickable: true, harm: false,
    life: 999, dmg: 0, no: ++b.carcN, type, big, riseT: b.phase > 0 ? ULG.rise2 : ULG.rise, spin: 0, flip: Math.random() < 0.5 });
}

// Tritt: der Kadaver schlittert in Blickrichtung über den Boden
function ulgKick(g, b, p, s) {
  s.mode = 'slide'; s.vx = p.facing * ULG.slideV * (s.big ? 0.85 : 1);
  g.hitstop = Math.max(g.hitstop, 0.06);
  addShake(g, 4);
  p.gainEnergy(4);
  dust(g, s.x, 6);
  Sfx.kickHit();
}

// liegender Kadaver: wartet auf den Tritt, der Sog zieht ihn zur Mitte, am Ende steht er wieder auf
function ulgCarcassRest(g, b, s, dt) {
  if (b.mode !== 'fight' || g.player.dead) return;
  if (b.phase > 0) {
    const mid = (Arena.l + Arena.r) / 2, d = mid - s.x;
    if (Math.abs(d) > 40) s.x += Math.sign(d) * ULG.flow * dt;
  }
  if ((s.riseT -= dt) > 0) return;
  s.dead = true;
  const e = ulgSpawn(g, b, s.type, s.x, ULG.riseHp);
  Deeds.on('boss', 'risen');
  fxBurst(g, s.x, GROUND_Y - 10, { n: 24, jx: 16, colors: ['#3a2a24', '#6a4a3a', '#ff7a2a', '#ffb35a'], angle: -Math.PI / 2, spread: 0.9, speed: [60, 220], life: [0.4, 0.9], size: [1.5, 3], grav: 200, ground: false });
  fxText(g, s.x, GROUND_Y - e.h - 40, tr('fx.carcassRises'), '#ffb08a', 14, 1.1);
  Sfx.ashRise();
}

// schlitternder Kadaver: Reibung bremst, ein lebender Gegner hält ihn auf, am Scheiterhaufen verbrennt er oder prallt ab
function ulgSlide(g, b, s, dt) {
  const dir = Math.sign(s.vx) || 1;
  const stop = () => { s.mode = 'rest'; s.vx = 0; };
  s.x += s.vx * dt;
  s.vx -= dir * ULG.slideFric * dt;
  s.spin = (s.spin || 0) + s.vx * dt / 30;
  if (Math.random() < dt * 40) dust(g, s.x - dir * s.r, 1);
  // Gegner im Weg
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.y < GROUND_Y - 20 || (e.x - s.x) * dir <= 0) continue;
    if (Math.abs(e.x - s.x) > e.w / 2 + s.r) continue;
    s.x = e.x - dir * (e.w / 2 + s.r);
    if (e.state !== 'stagger') e.stagger(0.4);
    e.kbVx = dir * 260 * e.T.kbResist;
    fxText(g, s.x, GROUND_Y - 70, tr('fx.carcassBlocked'), '#d8c8b0', 13, 0.8);
    Sfx.kickHit();
    stop();
    return;
  }
  // Scheiterhaufen
  for (let i = 0; i < 2; i++) {
    const px = ulgPyreX(i);
    if (Math.abs(s.x - px) > ULG.pyreW / 2 + s.r * 0.4) continue;
    if (i === b.lit && b.mode === 'fight') { ulgBurn(g, b, s, i); return; }
    s.x = px + (i ? -1 : 1) * (ULG.pyreW / 2 + s.r + 4);
    if (b.mode === 'fight') { fxText(g, px, GROUND_Y - 110, tr('fx.pyreCold'), '#9fb4d8', 14, 1.0); Sfx.land(); dust(g, s.x, 5); }
    stop();
    return;
  }
  if (s.vx * dir <= 20) stop();
}

// der Kadaver verbrennt: Seelenfeuer steigt auf und fährt in den Berg, das Feuer sucht sich neu eine Seite
function ulgBurn(g, b, s, i) {
  const p = g.player, px = ulgPyreX(i);
  s.dead = true;
  b.burned++;
  fxBurst(g, px, GROUND_Y - 30, { n: 34, jx: 22, jy: 24, colors: ['#ffe080', '#ff9a3a', '#ff4a1a', '#ffffff'], angle: -Math.PI / 2, spread: 1.2, speed: [80, 300], life: [0.3, 0.8], size: [1.5, 3.5], grav: -120, add: true, ground: false });
  fxText(g, px, GROUND_Y - 140, tr('fx.carcassBurned'), '#ffd34a', 17, 1.3);
  g.hitstop = Math.max(g.hitstop, 0.08);
  addShake(g, 6);
  addScore(g, 100);
  p.gainEnergy(8);
  Sfx.burn(); Sfx.kickBack();
  g.hazards.push({ kind: 'soulfire', x: px, t: 0, dur: ULG.soulT, n: s.big ? 2 : 1, tx: b.x + (i ? 60 : -60), ty: GROUND_Y - ULG.base - 110 });
  ulgLight(g, b, Math.random() < 0.5 ? 0 : 1);
}

// die Faust aus der Tiefe: Schatten am Ziel, dann der Einschlag (js/bosses.js, updateBossHazard)
function ulgFist(g, b) {
  const p = g.player;
  const x = clamp(p.x, Arena.l + ULG.pyreX + 90, Arena.r - ULG.pyreX - 90);
  g.hazards.push({ kind: 'ulgfist', x, t: 0, warn: Math.max(0.8, b.cd(ULG.fistWarn)), dmg: Math.round(26 * b.N.dmg), wave: Math.round(14 * b.N.dmg), done: false,
    sx: b.x + b.side * ULG_POSE.fist[0], sy: GROUND_Y - ULG.base + ULG_POSE.fist[1] });   // sx/sy = Ansatz des Arms am Horizont (Zeichnung)
  Sfx.sweep();
}

function ulgFistLand(g, b, h) {
  const p = g.player;
  if (!p.dead && Math.abs(p.x - h.x) < ULG.fistR + p.w / 2 && playerLow(p, 150)) damagePlayer(g, h.dmg, h.x, { unblockable: true, push: 500, src: 'field' });
  for (const d of [-1, 1]) g.hazards.push({ kind: 'wave', x: h.x + d * ULG.fistR, dir: d, t: 0, dmg: h.wave, src: 'field' });
  // die Faust trifft auch seine eigenen Krieger: wer schon angeschlagen ist, wird zermalmt und hinterlässt einen Kadaver
  for (const e of g.enemies) {
    if (e.dead || !e.carrion || Math.abs(e.x - h.x) > ULG.fistR + e.w / 2) continue;
    const dmg = Math.max(1, Math.round(e.maxHp * ULG.fistFoe));
    fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#ffcf6a', 15, 0.7);
    if (!e.takeHit(dmg, 320, e.x >= h.x ? 1 : -1, 0.8, 'prop')) continue;
    fxText(g, e.x, e.y - e.h - 58, tr('fx.crushed'), '#ffcf6a', 15, 1.2);
    killEnemy(g, e);
  }
  fxBurst(g, h.x, GROUND_Y - 6, { n: 40, jx: ULG.fistR, colors: ['#3a2a24', '#5a4a3a', '#8a6a4a', '#d8c8b0'], angle: -Math.PI / 2, spread: 1.4, speed: [80, 320], life: [0.4, 0.9], size: [1.5, 3.5], grav: 800 });
  addShake(g, 14);
  g.hitstop = Math.max(g.hitstop, 0.05);
  Sfx.stomp(); Sfx.quake(); bossStomp(g, h.x, 88);
  // erwacht: der Schlag erstickt das Feuer – es springt auf die andere Seite
  if (b && b.awake && b.mode === 'fight') ulgLight(g, b, 1 - b.lit, 'fx.pyreSnuffed');
}

// brennender Scheiterhaufen: wer darin steht, fängt Feuer
function ulgPyres(g, b, dt) {
  const p = g.player;
  b.litT += dt;
  if (p.dead || !p.onGround || Math.abs(p.x - ulgPyreX(b.lit)) > ULG.pyreW / 2 - 10) { b.burnTick = 0; return; }
  if ((b.burnTick -= dt) <= 0) { b.burnTick = 0.5; afflict(g, 'fire', ULG.pyreBurn[0], ULG.pyreBurn[1], 'field'); }
}

function ulgrothThink(g, b, dt) {
  const p2 = b.phase > 0;
  b.at -= dt;
  b.roar = Math.max(0, b.roar - dt);
  if (p2) b.flow += dt;
  ulgPyres(g, b, dt);
  ulgArm(b, dt);
  const pause = () => b.cd(p2 ? ULG.pause2 : ULG.pause);
  switch (b.act) {
    case 'idle': {
      // nichts lebt, nichts liegt, nichts fliegt: er wartet nicht
      const empty = ulgAlive(g) + ulgFlying(g) + ulgCarcs(g).length === 0;
      if (b.at > 0.4 && empty) b.at = 0.4;
      if (b.at > 0) break;
      const pat = p2 ? ULG.pat2 : ULG.pat1;
      const next = empty ? 'throw' : pat[b.n % pat.length];
      b.n++;
      b.side = g.player.x < b.x ? -1 : 1;
      if (next === 'fist') { b.act = 'fistWind'; b.at = b.cd(ULG.fistWind); b.fists = p2 ? 2 : 1; Sfx.enemyWindup(true); }
      else { b.act = 'reach'; b.at = b.cd(ULG.reach); Sfx.enemyWindup(false); }
      break;
    }
    case 'reach':         // greift in sich hinein und reißt Krieger heraus
      if (b.at > 0) break;
      ulgVolley(g, b);
      b.act = 'throw'; b.at = 0.5;
      break;
    case 'throw':
      if (b.at > 0) break;
      b.act = 'idle'; b.at = pause();
      break;
    case 'fistWind':
      if (b.at > 0) break;
      ulgFist(g, b);
      b.act = 'fist'; b.at = Math.max(0.8, b.cd(ULG.fistWarn)) + ULG.fistStay;
      break;
    case 'fist':
      if (b.at > 0) break;
      if (--b.fists > 0) { b.act = 'fistWind'; b.at = b.cd(0.35); break; }
      b.act = 'idle'; b.at = pause();
      break;
    default: b.act = 'idle'; b.at = 0.5;
  }
}
