'use strict';

/* =========================================================
   Champion-Affixe (docs/zufalls-wellen.md §2, Blutadel docs/blutadel.md §1): Champions tragen
   zufällige Zusatzregeln, die sich mit Kampfrolle und Eigenheit
   mischen. Wie viele, regelt NG_PLUS[n].waves (affixes, affix2):
   Normal 1, Hart 1 und zu 50 % 2, Albtraum 2 und zu 25 % 3, Abstieg ab Kreis IV 3.
   Wie viele Champions eine Welle mindestens hat, regelt champMin (js/waves.js).

   Jedes Affix hat einen passiven Teil und (seit v0.9.4) eine aktive Fähigkeit.
   Passive Teile nutzen nur ergänzende Hooks – nie die, die einen Schritt
   übernehmen (think, beginAttack, attackTick, state, evade); die
   bleiben der Eigenheit (js/traits.js) vorbehalten:
     setup(e)              → im Konstruktor (Tempo, Panzerung)
     update(e, g, dt)      → jeden Schritt
     onHit(e, g, kind)     → nach einem Treffer (auch Blutung, Brand, Blitz)
     onWound(e, g, n)      → der Champion hat dem Barbaren n Leben genommen (voller Treffer)
     onBlocked(e, g, n)    → der Barbar hat seinen Hieb geblockt und n Leben verloren
     onPerfect(e, g)       → der Barbar hat seinen Hieb perfekt geblockt
     onDeath(e, g)         → beim Tod
   Aktive Fähigkeit act = { cd: [min, max] s, range: [lo, hi] px, tele: s, ready(e, g, dist), begin(e, g), run(e, g),
   chan(e, g, dt, c) }: affixTick wartet die Abklingzeit ab; ist der Barbar in Reichweite und der Champion frei,
   beginnt die Ankündigung (Zustand 'cast': Siegel leuchtet, Glyphe über dem Kopf, eigener Ton), nach tele s folgt run.
   run kann eine Kanalisierung beginnen (Zustand 'channel', chan je Schritt, false beendet sie).
   Konter: Tritt oder Erdspalter während der Ankündigung brechen sie ab (Taumeln, Abklingzeit neu, Stats c.affixBreaks).
   Affix-Token (waves.affixTokens): so viele Ankündigungen und Kanalisierungen laufen höchstens zugleich.
   Normal („mild“): Abklingzeiten × affixCd, Ankündigungen × affixTele.
   Ausschlüsse: notSoul = nicht zu dieser getragenen Eigenheit (soulOf),
   notRole = nicht für diese Kampfrolle, notBolts = nicht in Stufen mit Blitzschlag (NG_PLUS[n].bolts). sig = Siegel (5 × 5) über dem Lebensbalken.
   Texte: affix.<id>, affix.<id>.act, fx.* in js/i18n.js
   ========================================================= */

/* gold/score = Lohn je Affix (Gold +50 %, +100 Punkte),
   breakStagger = Taumeln nach einer unterbrochenen Ankündigung.
   vampiric: heal = Heilung × Schaden (voller Treffer), block = × Restschaden eines geblockten Hiebs,
     drain = Blutsog (dps am Barbaren, mul = Heilung × Entzug, hits = so viele Treffer reißen das Band, snap = Abstand, der es reißt)
   vengeful: Feuertod wie der Feuerimp; ring = Racheglut einmalig unter at des Lebens (Radius, Zündzeit, Schaden × e.dmg)
   swift: Lauftempo und Ausholen; dive = Hechtsprung (air = Flugzeit, stagger = Taumeln nach perfektem Block)
   ironclad: Hiebe, die abprallen, und ihr Schadensanteil; regrow = so lange ohne Tritt/Erdspalter, bis die Platten nachwachsen,
     breakStagger = Taumeln, wenn ein Tritt die Platten bricht
   summoner: bei diesem Lebensanteil zwei Springer im Abstand dist; call = Ruf (höchstens max eigene Beschworene zugleich)
   blazing: Glutspur (Abstand der Glutflecken, Lebensdauer, Breite, Brand), idle = im Stand alle idle s ein Glutfleck;
     toss = Glutwurf (life = Brenndauer des Flecks)
   shrouded: alle every s für dur s fast unsichtbar (Deckkraft alpha); step = Schattenschritt am Ende des Schleiers
     (Reichweite, Ausholen danach)
   commanding: Radius des Rasens (zugleich sichtbarer Ring), guard = Schadensfaktor für Verbündete im Ring,
     rally = Schlachtruf (dur s ein Angriffs-Token mehr), leaderless = Lähmung im Ring bei seinem Tod
   thorned: Schaden je Hieb oder Wirbeltreffer am Barbaren (dmg + pct × sein Schaden); shell = Dornenhülle
     (dur s, Rückwurf dmg und push, stun = Betäubung, wenn ein Tritt sie bricht)
   frostbound: volle Treffer kühlen den Barbaren (slow = Anteil langsamer, slowT s; chillPlayer in js/combat.js);
     nova = Eisnova (Radius r um ihn, kein Schaden, verlangsamt um slow für slowT s; rollen oder springen)
   stormcharged: call = Blitzruf (ein Blitzschlag wie in der Aschenacht auf die Stelle des Barbaren, BOLT); beim Tod ein letzter
   soulbound: share = Anteil des Schadens, der den gebundenen Gegner trifft; seek = so lange, bis er einen neuen bindet */
const AFFIX = {
  gold: 0.5, score: 100, breakStagger: 0.6,
  vampiric: { heal: 2, block: 2, drain: { cd: [7, 9], range: [0, 220], tele: 0.7, dur: 1.2, dps: 4, mul: 3, hits: 2, snap: 260 } },
  vengeful: { r: 80, dmg: 1.2, ring: { at: 0.5, r: 110, fuse: 0.8, dmg: 1 } },
  swift: { speed: 1.3, windup: 0.85, dive: { cd: [5, 7], range: [150, 400], tele: 0.5, air: 0.5, stagger: 1.5 } },
  ironclad: { plates: 3, dmg: 0.3, regrow: 6, tele: 0.8, breakStagger: 0.8 },
  summoner: { at: 0.5, n: 2, dist: 90, call: { cd: [9, 11], range: [0, 700], tele: 1.0, max: 3, dist: 70 } },
  blazing: { gap: 30, life: 2.5, w: 34, burn: 2, dps: 3, idle: 1.6, toss: { cd: [6, 8], range: [0, 520], tele: 0.9, life: 3 } },
  shrouded: { every: 6, dur: 1.5, alpha: 0.12, fade: 0.25, step: { range: 520, windup: 0.5 } },
  commanding: { r: 300, rage: 0.6, guard: 0.85, rally: { cd: [10, 12], range: [0, 800], tele: 0.7, dur: 3 }, leaderless: 1.0 },
  thorned: { dmg: 2, pct: 0.05, shell: { cd: [8, 10], range: [0, 360], tele: 0.5, dur: 2, dmg: 8, push: 260, stun: 1.2 } },
  frostbound: { slow: 0.3, slowT: 2, nova: { cd: [8, 10], range: [0, 140], tele: 0.9, r: 120, slow: 0.6, slowT: 0.8 } },
  stormcharged: { call: { cd: [8, 8], range: [0, 900], tele: 0.5 } },
  soulbound: { share: 0.5, seek: 4 },
};

// Heilung eines vampirischen Champions mit roter Zahl (gedeckelt bei maxHp)
function vampHeal(e, g, n) {
  if (e.dead) return 0;
  const h = Math.min(e.maxHp - e.hp, Math.round(n));
  if (h <= 0) return 0;
  e.hp += h; e.hpShowT = 2.5;
  fxText(g, e.x, e.y - e.h - 24, '+' + fmtInt(h), '#ff4a5a', 15, 1.0);
  fxBurst(g, e.x, e.y - e.h / 2, { n: 14, jx: e.w / 2, jy: e.h / 2, colors: ['#ff2a3a', '#ff7a8a', '#8a0a14'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.4, 0.8], grav: -60, add: true, ground: false });
  Sfx.regen();
  return h;
}

// Schaden ohne Treffer am Barbaren (Stachelhaut, Dornenhülle, Blutsog): kein Taumeln, kein Block; quiet = ohne Zahl
function affixPrick(g, e, n, col, push = 0, quiet = false) {
  const p = g.player;
  if (p.dead || Dev.god || n <= 0) return 0;
  n = Math.min(n, p.hp);
  Stats.hurt(n);
  p.hp -= n;
  p.calmT = 0;
  g.waveDamaged = true;
  Deeds.on('hurt', e);
  if (!quiet) fxText(g, p.x, p.y - 100, '−' + fmtInt(n), col, 15, 0.7);
  if (push) p.kbVx = (p.x >= e.x ? 1 : -1) * push;
  if (p.hp <= 0 && !cheatDeath(g)) { g.lastFoe = e.type; playerDie(g); }
  return n;
}

// Beschwörer: ein Springer seines Reichs durch ein Portal neben ihm
function affixSummon(e, g, x) {
  const type = biomeOfType(e.type).roster.lunger;
  x = clamp(x, Arena.l + 30, Arena.r - 30);
  const m = new Enemy(type, x, g.diff, {});
  m.summoned = true;
  m.summoner = e;
  m.facing = g.player.x >= x ? 1 : -1;
  g.enemies.push(m);
  g.portals.push({ x, t: 0, dur: 1.1, h: m.h });
  return m;
}
const summonedBy = (g, e) => g.enemies.filter((m) => m.summoner === e && !m.dead).length;

// Schattenschritt (Schattenhaft): am Ende des Schleiers hinter den Barbaren, Hieb nach kurzem Ausholen
function shadowStep(e, g) {
  const p = g.player, S = AFFIX.shrouded.step;
  if (e.state !== 'move' || e.special || e.T.ranged || e.bounty || g.stage !== 'wave' || p.dead || !p.onGround) return;
  if (Math.abs(p.x - e.x) > S.range || affixBusy(g) >= runTier().waves.affixTokens) return;
  const behind = e.reach * 0.6 + p.w / 2;
  const x = p.x - (p.facing || 1) * behind;
  if (x < Arena.l + 20 || x > Arena.r - 20) return;   // der Rücken steht an der Wand: kein Platz
  fxBurst(g, e.x, e.y - e.h / 2, { n: 14, jx: e.w / 2, jy: e.h / 2, colors: ['#3a2450', '#6a4a9a', '#1a1028'], angle: -Math.PI / 2, spread: 1.4, speed: [20, 80], life: [0.3, 0.7], grav: -30, drag: 1.5, ground: false });
  e.x = x;
  e.vx = 0; e.kbVx = 0;
  e.facing = p.x >= x ? 1 : -1;
  e.veil = 0;
  fxBurst(g, e.x, e.y - e.h / 2, { n: 18, jx: e.w / 2, jy: e.h / 2, colors: ['#9a6aff', '#3a2450', '#c8a8ff'], angle: -Math.PI / 2, spread: 2, speed: [30, 120], life: [0.3, 0.6], grav: -40, drag: 1.5, add: true, ground: false });
  fxText(g, e.x, e.y - e.h - 30, tr('affix.shrouded.act'), AFFIXES.shrouded.col, 14, 1.0);
  e.stepT = S.windup + 0.2; e.stepId = 'shrouded';   // Glyphe über dem Kopf (drawEnemyOverlay)
  e.hasToken = true;
  e.startWindup(g, { windup: S.windup, unblockable: false });
  Sfx.affixCast('shrouded');
  Sfx.burrow();
}

// Sturmgeladen: ein Blitzschlag mit Warnkreis auf die Stelle des Barbaren (trifft auch Gegner, wie in der Aschenacht)
function stormBolt(g) {
  const p = g.player;
  g.hazards.push({ kind: 'bolt', x: clamp(p.x, Arena.l + 40, Arena.r - 40), t: 0, dmg: Math.round(BOLT.dmg * g.diff.dmg) });
}

// Seelenband: der nächste Gegner ohne Affixe (kein Champion, kein Kopfgeld-Ziel) – oder keiner
function soulTarget(g, e) {
  let best = null, bd = Infinity;
  for (const o of g.enemies) {
    if (o === e || o.dead || o.elite || o.affixes || o.bounty || o.duelist) continue;
    const d = Math.abs(o.x - e.x);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

// Seelenband (hitEnemy): ein Teil des Schadens trifft den Gebundenen; gibt den Rest für den Champion zurück
function soulShare(g, e, dmg) {
  const L = e.soulLink;
  if (!L || L.dead || L.ghost || !(dmg > 0)) return dmg;
  const n = Math.round(dmg * AFFIX.soulbound.share);
  if (n <= 0) return dmg;
  L.hp -= n; L.flash = 0.09; L.hpShowT = 2.5;
  fxText(g, L.x + rand(-8, 8), L.y - L.h - 10, fmtInt(n), AFFIXES.soulbound.col, 14, 0.7);
  fxBurst(g, L.x, L.y - L.h * 0.6, { n: 6, colors: [AFFIXES.soulbound.col, '#c8fff0', '#1a6a50'], spread: Math.PI * 2, speed: [30, 110], life: [0.2, 0.45], size: [1, 2], grav: -40, add: true, ground: false });
  if (L.hp <= 0) killEnemy(g, L);
  return dmg - n;
}

const AFFIXES = {
  // Vampirisch: heilt sich am Schaden, den er am Barbaren anrichtet – auch an geblockten Hieben.
  // Blutsog: ein Blutband entzieht dem Barbaren Leben (zwei Treffer oder Abstand reißen es)
  vampiric: {
    col: '#e8283c', notSoul: ['cultist', 'drakeling'], notRole: 'ranged',   // Geschosse tragen keinen Angreifer; Hortdieb: zu viel Ausgleich
    sig: ['x...x', 'x...x', '.x.x.', '.x.x.', '..x..'],
    onWound(e, g, n) { vampHeal(e, g, n * AFFIX.vampiric.heal); },
    onBlocked(e, g, n) { vampHeal(e, g, n * AFFIX.vampiric.block); },
    act: {
      ...AFFIX.vampiric.drain,
      run(e, g) {
        e.state = 'channel';
        e.chan = { id: 'vampiric', t: AFFIX.vampiric.drain.dur, hits: 0, acc: 0, shown: 0, healed: 0 };
        Sfx.affixCast('vampiric');
      },
      chan(e, g, dt, c) {
        const D = AFFIX.vampiric.drain, p = g.player;
        e.vx = 0; e.facing = p.x >= e.x ? 1 : -1;
        const snapped = p.dead || Math.abs(p.x - e.x) > D.snap || c.hits >= D.hits;
        if (!snapped) {
          c.acc += D.dps * dt;
          if (c.acc >= 1) {
            const n = Math.floor(c.acc);
            c.acc -= n;
            const took = affixPrick(g, e, n, '#ff4a5a', 0, true);
            c.shown += took;
            if (took > 0) {
              const h = Math.min(e.maxHp - e.hp, took * D.mul);
              e.hp += h; e.hpShowT = 2.5; c.healed += h;
            }
            if (Math.random() < 0.7) fxBurst(g, p.x, p.y - 50, { n: 3, jx: 8, jy: 16, colors: ['#ff2a3a', '#8a0a14'], angle: p.x >= e.x ? Math.PI : 0, spread: 0.6, speed: [60, 140], life: [0.2, 0.4], size: [1, 2], grav: 0, add: true, ground: false });
          }
          if (c.t > 0) return true;
        } else if (!p.dead) {
          fxText(g, (e.x + p.x) / 2, e.y - e.h - 10, tr('fx.drainSnap'), '#ff8a9a', 14, 0.9);
          Sfx.thorn();
        }
        if (c.shown > 0) fxText(g, p.x, p.y - 100, '−' + fmtInt(c.shown), '#ff4a5a', 16, 0.8);
        if (c.healed > 0) fxText(g, e.x, e.y - e.h - 24, '+' + fmtInt(c.healed), '#ff4a5a', 15, 1.0);
        e.cooldown = Math.max(e.cooldown, 0.4);
        return false;
      },
    },
  },
  // Rachsüchtig: zerplatzt kurz nach dem Tod wie der Feuerimp (nach dem Todesstoß wegrollen).
  // Racheglut: fällt er unter die Hälfte, glüht ein Feuerring um ihn auf (wegrollen)
  vengeful: {
    col: '#ffd34a', notSoul: ['imp', 'colossus', 'berserker', 'bonecolossus'],   // platzen ohnehin bzw. stürmen nach dem Tod noch einmal
    sig: ['..x..', '.xx..', '.xxx.', 'xx.xx', '.xxx.'],
    onHit(e, g) {
      const R = AFFIX.vengeful.ring;
      if (e.vengeRing || e.dead || e.hp <= 0 || e.hp > e.maxHp * R.at || g.stage !== 'wave') return;
      e.vengeRing = true;
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: R.fuse, r: R.r, dmg: Math.round(e.dmg * R.dmg), src: e.type });
      fxText(g, e.x, e.y - e.h - 44, tr('affix.vengeful.act'), AFFIXES.vengeful.col, 16, 1.1);
      e.stepT = R.fuse; e.stepId = 'vengeful';
      Sfx.affixCast('vengeful');
      Sfx.fuse();
    },
    onDeath(e, g) {
      g.hazards.push({ kind: 'blast', x: e.x, t: 0, fuse: HAZARD.blast.fuse, r: AFFIX.vengeful.r, dmg: Math.round(e.dmg * AFFIX.vengeful.dmg), src: e.type });
      Sfx.fuse();
    },
  },
  // Flink: schneller unterwegs, kürzeres Ausholen. Hechtsprung: setzt aus der Entfernung heran und schlägt bei der
  // Landung mit seinem gewöhnlichen Hieb zu – ein perfekter Block bringt ihn lange aus dem Tritt
  swift: {
    col: '#6ae8ff',
    sig: ['x.x..', '.x.x.', '..x.x', '.x.x.', 'x.x..'],
    setup(e) { e.speed *= AFFIX.swift.speed; e.windupMul *= AFFIX.swift.windup; },
    update(e, g, dt) {
      if (Math.abs(e.vx) > 40 && e.y >= GROUND_Y && Math.random() < dt * 14) {
        fxBurst(g, e.x - Math.sign(e.vx) * e.w * 0.4, GROUND_Y - rand(4, e.h * 0.8), { n: 1, colors: ['#6ae8ff', '#c8f8ff'], angle: e.vx > 0 ? Math.PI : 0, spread: 0.2, speed: [40, 90], life: [0.15, 0.3], size: [1, 2], grav: 0, add: true, ground: false });
      }
    },
    onPerfect(e, g) {
      if (e.dead || !(g.runTime - (e.diveAt ?? -9) < 1)) return;
      e.diveAt = -9;
      e.stagger(AFFIX.swift.dive.stagger);
      fxText(g, e.x, e.y - e.h - 30, tr('fx.diveCaught'), AFFIXES.swift.col, 15, 1.0);
    },
    act: {
      ...AFFIX.swift.dive,
      ready: (e) => !e.T.ranged && e.y >= GROUND_Y - 1,
      run(e, g) {
        const p = g.player, D = AFFIX.swift.dive, dir = p.x >= e.x ? 1 : -1;
        const tx = clamp(p.x - dir * (e.reach * 0.5 + p.w / 2), Arena.l + 20, Arena.r - 20);
        e.facing = dir;
        e.vx = (tx - e.x) / D.air;
        e.vy = -1900 * D.air / 2;
        e.state = 'channel';
        e.chan = { id: 'swift', t: D.air + 0.4, airT: 0 };
        dust(g, e.x, 4);
        Sfx.dodge();
      },
      chan(e, g, dt, c) {
        c.airT += dt;
        if (Math.random() < dt * 20) fxBurst(g, e.x, e.y - e.h / 2, { n: 1, jx: e.w / 3, jy: e.h / 3, colors: ['#6ae8ff', '#c8f8ff'], spread: 0.3, angle: e.vx > 0 ? Math.PI : 0, speed: [20, 60], life: [0.15, 0.3], size: [1, 2], grav: 0, add: true, ground: false });
        if (c.airT > 0.05 && e.y >= GROUND_Y) {
          // Landung: sofort der gewöhnliche Hieb (Angriffsbox wie immer, attackBox)
          e.vx = 0;
          e.facing = g.player.x >= e.x ? 1 : -1;
          e.hasToken = true;
          e.unblockable = false;
          e.diveAt = g.runTime;
          e.beginAttack(g, g.player);
          return false;
        }
        return c.t > 0;
      },
    },
  },
  // Gepanzert: die ersten Hiebe prallen ab (kein Taumeln, wenig Schaden) – ein Tritt bricht die Panzerung und lässt ihn
  // taumeln. Trifft ihn eine Weile kein Tritt und kein Erdspalter, wachsen die Platten nach
  ironclad: {
    col: '#a8bcd8', notSoul: ['reefclaw', 'frostwarden'],   // igelt sich ohnehin ein bzw. friert fest
    sig: ['xxxxx', 'x.x.x', 'xxxxx', '.x.x.', '..x..'],
    setup(e) { e.plates = AFFIX.ironclad.plates; e.plateCalm = 0; },
    update(e, g, dt) { if (!(e.plates > 0)) e.plateCalm = (e.plateCalm || 0) + dt; },
    act: {
      tele: AFFIX.ironclad.tele,
      ready: (e) => !(e.plates > 0) && e.plateCalm >= AFFIX.ironclad.regrow,
      run(e, g) {
        e.plates = AFFIX.ironclad.plates; e.plateCalm = 0;
        fxText(g, e.x, e.y - e.h - 30, tr('affix.ironclad.act'), AFFIXES.ironclad.col, 15, 1.1);
        fxSparks(g, e.x, e.y - e.h * 0.55, e.facing, ['#ffffff', '#c8d8f0', '#7a8aa8'], 12);
        Sfx.clang();
      },
    },
  },
  // Beschwörer: ruft bei halbem Leben zwei Springer seines Reichs durch Portale (ohne Aschehäufchen) – auch, wenn ihn die
  // Blutung dorthin bringt. Ruf: immer wieder ein Springer, höchstens drei eigene zugleich (unterbrechen)
  summoner: {
    col: '#ff7ad0', notSoul: 'bonecolossus',   // setzt sich ohnehin wieder zusammen
    sig: ['.xxx.', 'x...x', 'x.x.x', 'x...x', '.xxx.'],
    onHit(e, g) {
      if (e.called || e.dead || e.hp <= 0 || e.hp > e.maxHp * AFFIX.summoner.at || g.stage !== 'wave') return;
      e.called = true;
      for (let i = 0; i < AFFIX.summoner.n; i++) affixSummon(e, g, e.x + (i % 2 ? 1 : -1) * AFFIX.summoner.dist);
      fxText(g, e.x, e.y - e.h - 44, tr('fx.summon'), AFFIXES.summoner.col, 16, 1.2);
      Sfx.howl();
    },
    act: {
      ...AFFIX.summoner.call,
      ready: (e, g) => g.stage === 'wave' && summonedBy(g, e) < AFFIX.summoner.call.max,
      run(e, g) {
        const side = g.player.x >= e.x ? -1 : 1;   // hinter ihm, nicht zwischen ihm und dem Barbaren
        affixSummon(e, g, e.x + side * AFFIX.summoner.call.dist);
        fxText(g, e.x, e.y - e.h - 30, tr('affix.summoner.act'), AFFIXES.summoner.col, 14, 1.0);
        Sfx.howl();
      },
    },
  },
  // Brennend: hinterlässt beim Laufen eine Glutspur und im Stand einen glühenden Fleck unter sich (springen).
  // Glutwurf: schleudert Glut dorthin, wo der Barbar beim Ausholen steht (ausweichen)
  blazing: {
    col: '#ff8a2a',
    sig: ['x.x.x', '.xxx.', 'xxxxx', '.xxx.', 'x.x.x'],
    update(e, g, dt) {
      if (e.ghost || e.y < GROUND_Y - 1) return;
      if (e.emberX === undefined) e.emberX = e.x;
      const B = AFFIX.blazing;
      if (Math.abs(e.vx) < 10) {
        e.emberIdle = (e.emberIdle || 0) + dt;
        if (e.emberIdle < B.idle) return;
      } else if (Math.abs(e.x - e.emberX) < B.gap) return;
      e.emberIdle = 0;
      e.emberX = e.x;
      g.hazards.push({ kind: 'ember', x: e.x, t: 0, life: B.life, src: e.type });
    },
    act: {
      ...AFFIX.blazing.toss,
      begin(e, g) { e.cast.tx = clamp(g.player.x, Arena.l + 20, Arena.r - 20); },
      run(e, g, c) {
        const x = c.tx;
        g.hazards.push({ kind: 'ember', x, t: 0, life: AFFIX.blazing.toss.life, src: e.type });
        fxBurst(g, x, GROUND_Y - 6, { n: 22, jx: AFFIX.blazing.w / 2, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 1.2, speed: [60, 220], life: [0.3, 0.7], size: [1, 2.6], grav: 500, add: true });
        Sfx.burn();
      },
    },
  },
  // Schattenhaft: wird alle paar Sekunden fast unsichtbar – bleibt aber treffbar.
  // Schattenschritt: am Ende des Schleiers steht er hinter dem Barbaren und schlägt nach kurzem Ausholen zu (umdrehen)
  shrouded: {
    col: '#9a6aff', notSoul: ['drowned', 'phantom', 'dunestalker', 'voidstalker'],   // abgetaucht, körperlos bzw. blinzelt
    sig: ['.xxx.', 'xx...', 'x....', 'xx...', '.xxx.'],
    update(e, g, dt) {
      const S = AFFIX.shrouded;
      if (e.veilCd === undefined) e.veilCd = rand(1.5, S.every);
      if (e.veil > 0) { e.veil -= dt; if (e.veil <= 0) shadowStep(e, g); return; }
      if (e.ghost) return;
      e.veilCd -= dt;
      if (e.veilCd > 0) return;
      e.veilCd = S.every * runTier().waves.affixCd; e.veil = S.dur;
      fxBurst(g, e.x, e.y - e.h / 2, { n: 12, jx: e.w / 2, jy: e.h / 2, colors: ['#3a2450', '#6a4a9a', '#1a1028'], angle: -Math.PI / 2, spread: 1.2, speed: [20, 70], life: [0.4, 0.8], grav: -30, drag: 1.5, ground: false });
      Sfx.burrow();
    },
  },
  // Gebieter: Gegner in seinem Ring sind rasend und nehmen weniger Schaden, solange er lebt.
  // Schlachtruf: kurz ein Angreifer mehr. Sein Tod lähmt alle im Ring („führungslos“)
  commanding: {
    col: '#f0e0b0', notSoul: ['warlord', 'gravehound', 'wyrmspeaker'],   // Kriegsschrei, Rudelheulen bzw. Schuppensegen
    sig: ['x.x.x', 'xxxxx', 'xx.xx', 'xxxxx', 'xxxxx'],
    update(e, g) {
      if (e.ghost) return;
      for (const o of g.enemies) {
        if (o === e || o.dead || o.bounty || o.duelist || Math.abs(o.x - e.x) > AFFIX.commanding.r) continue;
        o.rageT = Math.max(o.rageT, AFFIX.commanding.rage);
      }
    },
    onDeath(e, g) {
      let n = 0;
      for (const o of g.enemies) {
        if (o === e || o.dead || o.bounty || o.duelist || o.ghost || Math.abs(o.x - e.x) > AFFIX.commanding.r) continue;
        o.stagger(AFFIX.commanding.leaderless);
        o.rageT = 0;
        n++;
      }
      if (n) fxText(g, e.x, e.y - e.h - 84, tr('fx.leaderless'), AFFIXES.commanding.col, 15, 1.3);
    },
    act: {
      ...AFFIX.commanding.rally,
      run(e, g) {
        g.rallyT = AFFIX.commanding.rally.dur;
        fxText(g, e.x, e.y - e.h - 30, tr('affix.commanding.act'), AFFIXES.commanding.col, 16, 1.1);
        g.rings.push({ x: e.x, t: 0, dur: 0.35, r: AFFIX.commanding.r });
        Sfx.surge();
      },
    },
  },
  // Stachelhaut: jeder Hieb und jeder Wirbeltreffer auf ihn kostet den Barbaren Leben – Tritte und Erdspalter nicht
  // (der Doppelschnitt der Krallen kostet nur einmal je Angriff, der Wirbel einmal je Wirbel).
  // Dornenhülle: kurz werfen alle Treffer Schaden und Rückstoß zurück – ein Tritt bricht sie und betäubt ihn
  thorned: {
    col: '#9ad84a',
    sig: ['..x..', 'x.x.x', '.xxx.', 'x.x.x', '..x..'],
    onHit(e, g, kind) {
      const p = g.player, a = kind === 'slash' ? p.attack : kind === 'whirl' ? p.whirl : null;
      if ((kind !== 'slash' && kind !== 'whirl') || p.dead || Dev.god) return;
      if (a) { a.thorned = a.thorned || new Set(); if (a.thorned.has(e)) return; a.thorned.add(e); }
      const n = affixPrick(g, e, AFFIX.thorned.dmg + Math.round(e.dmg * AFFIX.thorned.pct), '#b8ff6a');
      if (!n) return;
      fxBurst(g, p.x + p.facing * 20, p.y - 50, { n: 6, colors: ['#9ad84a', '#4a8a2a', '#e8ffb0'], angle: -Math.PI / 2, spread: 2, speed: [40, 140], life: [0.2, 0.4], size: [1, 2], grav: 300 });
      Sfx.thorn();
    },
    act: {
      ...AFFIX.thorned.shell,
      run(e, g) {
        e.thornShell = AFFIX.thorned.shell.dur;
        fxText(g, e.x, e.y - e.h - 30, tr('affix.thorned.act'), AFFIXES.thorned.col, 15, 1.0);
        fxBurst(g, e.x, e.y - e.h / 2, { n: 16, jx: e.w / 2, jy: e.h / 2, colors: ['#9ad84a', '#e8ffb0', '#4a8a2a'], spread: Math.PI * 2, speed: [60, 160], life: [0.2, 0.4], size: [1, 2], grav: 0, add: true, ground: false });
        Sfx.thorn();
      },
    },
    update(e, g, dt) { if (e.thornShell > 0) e.thornShell -= dt; },
  },
  // Eisig: volle Treffer kühlen den Barbaren (langsamer, rollen geht). Eisnova: Frostring um ihn (wegrollen, springen)
  frostbound: {
    col: '#5aa8ff', notSoul: ['frostwarden', 'frostogre'],   // frieren ohnehin
    sig: ['.x.x.', 'x.x.x', '.x.x.', 'x.x.x', '.x.x.'],
    onWound(e, g) { chillPlayer(g, AFFIX.frostbound.slow, AFFIX.frostbound.slowT); },
    act: {
      ...AFFIX.frostbound.nova,
      run(e, g) {
        const N = AFFIX.frostbound.nova, p = g.player;
        g.rings.push({ x: e.x, t: 0, dur: 0.35, r: N.r, steel: true });   // fahlblauer Ring
        fxBurst(g, e.x, GROUND_Y - 10, { n: 30, jx: N.r * 0.8, jy: 6, colors: ['#ffffff', '#c8ecff', '#5aa8ff'], angle: -Math.PI / 2, spread: 1.4, speed: [40, 160], life: [0.3, 0.7], size: [1, 2.4], grav: 120, add: true, ground: false });
        fxText(g, e.x, e.y - e.h - 30, tr('affix.frostbound.act'), AFFIXES.frostbound.col, 15, 1.0);
        Sfx.freeze();
        const free = p.invuln > 0 || p.dodgeInvuln || p.smashInvuln || !p.onGround;   // Rolle, Erdspalter, Sprung
        if (!p.dead && !free && Math.abs(p.x - e.x) < N.r + p.w / 2) chillPlayer(g, N.slow, N.slowT);
      },
    },
  },
  // Sturmgeladen: ruft immer wieder einen Blitz auf die Stelle des Barbaren, beim Tod einen letzten (aus dem Warnkreis gehen).
  // Nicht in Stufen, in denen ohnehin Blitze fallen (notBolts)
  stormcharged: {
    col: '#e0e8ff', notBolts: true,
    sig: ['...xx', '..xx.', '.xxx.', '.xx..', 'xx...'],
    onDeath(e, g) { if (g.stage === 'wave' && !g.player.dead) stormBolt(g); },
    act: {
      ...AFFIX.stormcharged.call,
      run(e, g) {
        stormBolt(g);
        fxText(g, e.x, e.y - e.h - 30, tr('affix.stormcharged.act'), AFFIXES.stormcharged.col, 15, 1.0);
        fxBurst(g, e.x, e.y - e.h, { n: 10, jx: e.w / 3, jy: 6, colors: ['#ffffff', '#c8d8ff', '#7aa0e8'], angle: -Math.PI / 2, spread: 0.6, speed: [80, 200], life: [0.15, 0.35], size: [1, 2], grav: 0, add: true, ground: false });
      },
    },
  },
  // Seelenband: an den nächsten gewöhnlichen Gegner gebunden, der die Hälfte seines Schadens trägt (soulShare).
  // Stirbt der Gebundene, bindet er nach einer Weile den nächsten (zuerst den Gebundenen töten)
  soulbound: {
    col: '#3ae8a8',
    sig: ['xx...', 'xx.xx', '..x..', 'xx.xx', '...xx'],
    update(e, g, dt) {
      const L = e.soulLink;
      if (L && !L.dead) return;
      if (L) {
        e.soulLink = null;
        e.soulSeek = AFFIX.soulbound.seek;
        fxText(g, e.x, e.y - e.h - 30, tr('fx.soulSevered'), AFFIXES.soulbound.col, 14, 1.1);
      }
      if (e.ghost || (e.soulSeek = (e.soulSeek || 0) - dt) > 0) return;
      const o = soulTarget(g, e);
      if (!o) { e.soulSeek = 0.5; return; }
      e.soulLink = o;
      fxBurst(g, o.x, o.y - o.h / 2, { n: 12, jx: o.w / 2, jy: o.h / 2, colors: [AFFIXES.soulbound.col, '#c8fff0'], angle: -Math.PI / 2, spread: 1.2, speed: [20, 80], life: [0.3, 0.6], size: [1, 2], grav: -60, add: true, ground: false });
    },
  },
};
const AFFIX_IDS = Object.keys(AFFIXES);

// darf dieser Gegnertyp das Affix tragen? (Ausschlüsse nach getragener Eigenheit, Kampfrolle und Stufe)
function affixAllowed(id, type, ng) {
  const A = AFFIXES[id];
  const no = A.notSoul ? [].concat(A.notSoul) : [];
  return !no.includes(soulOf(type)) && !(A.notRole && ENEMY_TYPES[type].role === A.notRole) && !(A.notBolts && (tierRow(ng).bolts || hauntOn('stormsky')));   // Gewitterhimmel (Heimsuchung)
}

// Affixe für einen Champion würfeln (zwei gleiche gibt es nicht); ?affix=… legt sie fest
function rollAffixes(type, ng, k) {
  if (START_AFFIX) return START_AFFIX.slice();
  const W = tierRow(ng).waves;
  if (k === undefined) k = W.affixes + (Math.random() < W.affix2 ? 1 : 0);
  const pool = AFFIX_IDS.filter((id) => affixAllowed(id, type, ng));
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, k);
}

// Hook aller Affixe eines Gegners aufrufen
function affixDo(e, hook, g, a) {
  if (!e.affixes) return;
  for (const id of e.affixes) { const h = AFFIXES[id][hook]; if (h) h(e, g, a); }
}

/* ---------- Aktive Fähigkeiten: Ablauf ---------- */
// belegte Affix-Token: Ankündigungen und Kanalisierungen, die gerade laufen
function affixBusy(g) {
  let n = 0;
  for (const e of g.enemies) if (!e.dead && (e.state === 'cast' || e.state === 'channel')) n++;
  return n;
}
// Abklingzeit eines Affixes neu würfeln (mit dem Faktor der Stufe)
function affixCdReset(e, id) {
  const A = AFFIXES[id].act;
  if (!e.acd) e.acd = {};
  e.acd[id] = A && A.cd ? rand(A.cd[0], A.cd[1]) * runTier().waves.affixCd : 0;
}

// je Schritt (Enemy.update): Abklingzeiten, dann vielleicht eine Ankündigung beginnen
function affixTick(e, g, dt) {
  if (e.dead || !e.affixes) return;
  const W = runTier().waves;
  if (!e.acd) {
    // erste Abklingzeit gestreut, damit nicht alle Champions einer Welle zugleich loslegen
    e.acd = {};
    for (const id of e.affixes) { const A = AFFIXES[id].act; e.acd[id] = A && A.cd ? rand(A.cd[0] * 0.4, A.cd[1]) * W.affixCd : 0; }
  }
  if (e.stepT > 0) e.stepT -= dt;   // Glyphe einer Fähigkeit ohne Ankündigung (Racheglut, Schattenschritt)
  const busy = e.state === 'cast' || e.state === 'channel';
  if (!busy) for (const id of e.affixes) if (e.acd[id] > 0) e.acd[id] -= dt;
  const p = g.player;
  if (e.state !== 'move' || e.special || e.bounty || e.duelist || g.stage !== 'wave' || p.dead || !e.onScreen(g)) return;
  const dist = Math.abs(p.x - e.x);
  for (const id of e.affixes) {
    const A = AFFIXES[id].act;
    if (!A || e.acd[id] > 0) continue;
    if (A.range && (dist < A.range[0] || dist > A.range[1])) continue;
    if (A.ready && !A.ready(e, g, dist)) continue;
    if (affixBusy(g) >= W.affixTokens) return;
    const tele = A.tele * W.affixTele;
    e.state = 'cast';
    e.cast = { id, t: tele, dur: tele };
    e.vx = 0; e.hasToken = false; e.blockWait = null;
    if (A.begin) A.begin(e, g);
    Sfx.affixCast(id);
    return;
  }
}

// Zustand 'cast': die Ankündigung läuft ab, dann wirkt die Fähigkeit
function affixCastStep(e, g, dt, dir) {
  const c = e.cast;
  e.vx = 0;
  if (!c) { e.state = 'move'; return; }
  e.facing = dir;
  c.t -= dt;
  if (c.t > 0) return;
  e.cast = null;
  e.state = 'move';
  affixCdReset(e, c.id);
  e.cooldown = Math.max(e.cooldown, 0.4);
  AFFIXES[c.id].act.run(e, g, c);
}

// Zustand 'channel': die Fähigkeit wirkt über Zeit (Blutsog, Hechtsprung)
function affixChanStep(e, g, dt) {
  const c = e.chan;
  if (!c) { e.state = 'move'; return; }
  c.t -= dt;
  if (AFFIXES[c.id].act.chan(e, g, dt, c)) return;
  e.chan = null;
  if (e.state === 'channel') e.state = 'move';
}

// eine Ankündigung oder Kanalisierung endet ohne Wirkung (Taumeln, Betäubung): Abklingzeit beginnt neu
function affixCancel(e) {
  const id = e.cast ? e.cast.id : e.chan ? e.chan.id : null;
  e.cast = null; e.chan = null;
  if (id) affixCdReset(e, id);
}

// Ankündigung durch Tritt oder Erdspalter gebrochen (zählt für die Ruhmestat „Unterbrecher“)
function affixBreak(g, e) {
  const id = e.cast.id;
  e.cast = null;
  e.state = 'move';
  affixCdReset(e, id);
  e.affixBreakT = Math.max(e.affixBreakT || 0, AFFIX.breakStagger);
  Stats.add('affixBreaks');
  fxText(g, e.x, e.y - e.h - 54, tr('fx.affixBroken'), AFFIXES[id].col, 16, 1.0);
  fxBurst(g, e.x, e.y - e.h - 30, { n: 14, jx: 8, jy: 8, colors: [AFFIXES[id].col, '#ffffff', INK_FX], spread: Math.PI * 2, speed: [60, 200], life: [0.2, 0.5], size: [1, 2.4], grav: 300, add: true, ground: false });
  Sfx.affixBreak();
}
const INK_FX = '#1a1218';

// ein Champion ist fertig erschienen: seine Affixnamen steigen kurz über ihm auf
function affixAnnounce(e, g) {
  if (!e.affixes) return;
  e.affixes.forEach((id, i) => fxText(g, e.x, e.y - e.h - 36 - i * 16, tr('affix.' + id), AFFIXES[id].col, 14, 1.6));
}

// Gebieter: Schadensfaktor für einen Verbündeten in seinem Ring (er selbst ist nicht geschützt)
function commandGuard(g, e) {
  for (const o of g.enemies) {
    if (o === e || o.dead || o.ghost || !o.affixes || !o.affixes.includes('commanding')) continue;
    if (Math.abs(o.x - e.x) <= AFFIX.commanding.r) return AFFIX.commanding.guard;
  }
  return 1;
}

// vor dem Treffer (hitEnemy): Unterbrechen, Blutband, Dornenhülle, Ruhe der Platten, Gebieter. Gibt den Schadensfaktor zurück.
function affixPreHit(g, e, kind) {
  e.affixBreakT = 0;
  let mul = commandGuard(g, e);
  if (!e.affixes) return mul;
  const hard = kind === 'kick' || kind === 'smash';
  if (hard) e.plateCalm = 0;
  if (e.state === 'cast' && e.cast && hard) affixBreak(g, e);
  else if (e.state === 'channel' && e.chan && e.chan.hits !== undefined) e.chan.hits++;
  if (e.thornShell > 0) {
    if (kind === 'kick') {
      e.thornShell = 0;
      e.shellStun = AFFIX.thorned.shell.stun;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.shellBroken'), AFFIXES.thorned.col, 15, 1.0);
      fxBurst(g, e.x, e.y - e.h * 0.55, { n: 18, jx: e.w / 2, jy: e.h / 3, colors: ['#9ad84a', '#e8ffb0', '#4a8a2a'], spread: Math.PI * 2, speed: [80, 220], life: [0.2, 0.45], size: [1, 2.4], grav: 300 });
      Sfx.shieldBreak();
    } else if ((kind === 'slash' || kind === 'whirl') && !(g.runTime - (e.shellAt ?? -9) < 0.3)) {
      e.shellAt = g.runTime;
      affixPrick(g, e, AFFIX.thorned.shell.dmg, '#b8ff6a', AFFIX.thorned.shell.push);
      Sfx.thorn();
    }
  }
  return mul;
}

// nach dem Treffer (hitEnemy): Taumeln nach Unterbrechung oder Plattenbruch, Betäubung nach gebrochener Dornenhülle
function affixPostHit(g, e, killed) {
  if (killed || e.dead) { e.affixBreakT = 0; e.shellStun = 0; return; }
  if (e.shellStun > 0) { e.stun(e.shellStun); e.shellStun = 0; }
  else if (e.affixBreakT > 0) e.stagger(Math.max(e.state === 'stagger' ? e.t : 0, e.affixBreakT));
  e.affixBreakT = 0;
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
    e.plateCalm = 0;
    e.affixBreakT = Math.max(e.affixBreakT || 0, AFFIX.ironclad.breakStagger);   // Plattenbruch: er taumelt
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
